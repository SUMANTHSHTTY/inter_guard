import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleRequest } from '../src/api.js';
import { createDatabase } from '../scripts/sqlite.mjs';

const offer = {
  company: 'Example Labs', role: 'Software engineering intern',
  senderEmail: 'careers@example.com', companyWebsite: 'https://example.com',
  applicationUrl: 'https://example.com/careers',
  text: 'Build accessible interfaces with a mentor for three months. Selection includes an interview. No application fees are required.',
};
function request(path, method = 'GET', body) {
  return new Request(`https://internguard.test${path}`, {
    method,
    headers: {
      'oai-authenticated-user-id': 'durability-test-user',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

test('analysis and pending community reports survive SQLite close and reopen', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'internguard-durability-'));
  const databasePath = join(directory, 'reports.sqlite');
  let db = createDatabase(databasePath);
  try {
    const analysisResponse = await handleRequest(request('/api/analyze', 'POST', offer), { DB: db });
    assert.equal(analysisResponse.status, 201);
    const analysis = await analysisResponse.json();
    const communityResponse = await handleRequest(request('/api/community', 'POST', {
      company: offer.company, reason: 'Unconfirmed recruiter',
      details: 'Please review whether the sender is connected to the company.',
      analysisId: analysis.id,
    }), { DB: db });
    assert.equal(communityResponse.status, 201);
    const submission = await communityResponse.json();

    db.close();
    db = createDatabase(databasePath);

    const savedAnalyses = await (await handleRequest(request('/api/reports'), { DB: db })).json();
    assert.deepEqual(savedAnalyses.reports, [analysis]);
    const savedCommunity = await (await handleRequest(request('/api/community'), { DB: db })).json();
    assert.equal(savedCommunity.reports.length, 1);
    assert.equal(savedCommunity.reports[0].id, submission.id);
    assert.equal(savedCommunity.reports[0].analysisId, analysis.id);
    assert.equal(savedCommunity.reports[0].status, 'pending');
  } finally {
    db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

const workerUrl = new URL('../dist/server/index.js', import.meta.url);
test('built Worker serves current assets and saves a real analysis through its fetch entrypoint', {
  skip: existsSync(workerUrl) ? false : 'Run npm run build first to verify the deployment bundle.',
}, async () => {
  const { default: worker } = await import(workerUrl.href);
  assert.equal(typeof worker.fetch, 'function');
  const db = createDatabase();
  try {
    for (const [path, source, type] of [
      ['/', 'index.html', 'text/html'],
      ['/styles.css', 'styles.css', 'text/css'],
      ['/app.js', 'app.js', 'application/javascript'],
    ]) {
      const response = await worker.fetch(request(path), { DB: db });
      assert.equal(response.status, 200, path);
      assert.ok(response.headers.get('content-type').startsWith(type), path);
      const currentSource = readFileSync(fileURLToPath(new URL(`../public/${source}`, import.meta.url)), 'utf8');
      assert.equal(await response.text(), currentSource, `${source} must be rebuilt after source changes`);
    }
    const response = await worker.fetch(request('/api/analyze', 'POST', offer), { DB: db });
    assert.equal(response.status, 201);
    const result = await response.json();
    assert.equal(result.company, offer.company);
    assert.equal(result.level, 'Low');
    assert.ok(Array.isArray(result.checks));
    assert.ok(Array.isArray(result.signals));
    assert.ok(result.coverage && result.disclaimer);
    const persisted = await (await worker.fetch(request('/api/reports'), { DB: db })).json();
    assert.equal(persisted.reports[0].id, result.id);
  } finally {
    db.close();
  }
});
