// Works with Cloudflare D1 and the local SQLite adapter.
export async function saveAnalysis(db, userId, report) {
  await db.prepare('INSERT INTO analyses (id,user_id,created_at,data_json) VALUES (?,?,?,?)')
    .bind(report.id, userId, report.createdAt, JSON.stringify(report)).run();
}
export async function listAnalyses(db, userId) {
  const rows = await db.prepare('SELECT data_json FROM analyses WHERE user_id=? ORDER BY created_at DESC LIMIT 100').bind(userId).all();
  return rows.results.map(row => JSON.parse(row.data_json));
}
export async function findAnalysis(db, userId, id) {
  return await db.prepare('SELECT id FROM analyses WHERE id=? AND user_id=?').bind(id, userId).first();
}
export async function deleteAnalysis(db, userId, id) {
  const result = await db.prepare('DELETE FROM analyses WHERE id=? AND user_id=?').bind(id, userId).run();
  return Number(result.meta?.changes ?? result.changes ?? 0) > 0;
}
export async function saveCommunity(db, userId, report) {
  await db.prepare('INSERT INTO community (id,user_id,company,reason,details,analysis_id,status,created_at) VALUES (?,?,?,?,?,?,?,?)')
    .bind(report.id, userId, report.company, report.reason, report.details, report.analysisId, report.status, report.createdAt).run();
}
export async function listCommunity(db, userId) {
  const rows = await db.prepare('SELECT id,company,reason,details,analysis_id,status,created_at FROM community WHERE user_id=? ORDER BY created_at DESC LIMIT 100').bind(userId).all();
  return rows.results.map(({analysis_id,created_at,...row}) => ({...row,analysisId:analysis_id,createdAt:created_at}));
}
