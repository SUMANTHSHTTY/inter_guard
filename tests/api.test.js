import test from 'node:test';
import assert from 'node:assert/strict';
import { handleRequest } from '../src/api.js';
import { createDatabase } from '../scripts/sqlite.mjs';

const sample={text:'Company: Test Labs. Software engineering intern. Pay a registration fee of Rs 999 to secure your internship. Guaranteed selection, no interview. Apply immediately within 2 hours.'};
function request(path,{user='alice',method='GET',data,headers={}}={}){
  const h={'oai-authenticated-user-id':user,...headers};
  if(!user)delete h['oai-authenticated-user-id'];
  if(data!==undefined)h['content-type']='application/json';
  return new Request('https://internguard.test'+path,{method,headers:h,...(data!==undefined?{body:JSON.stringify(data)}:{})});
}
async function createAnalysis(db,user='alice'){
  const response=await handleRequest(request('/api/analyze',{method:'POST',data:sample,user}),{DB:db});
  assert.equal(response.status,201);return response.json();
}

test('analysis persists and only its owner can list or delete it',async()=>{
  const db=createDatabase();
  try{
    const report=await createAnalysis(db);
    assert.ok(report.score>0);
    assert.ok(report.signals.length>0);
    const mine=await (await handleRequest(request('/api/reports'),{DB:db})).json();
    assert.equal(mine.reports.length,1);assert.equal(mine.reports[0].id,report.id);
    const other=await (await handleRequest(request('/api/reports',{user:'bob'}),{DB:db})).json();
    assert.deepEqual(other.reports,[]);
    const forbidden=await handleRequest(request('/api/reports/'+report.id,{method:'DELETE',user:'bob'}),{DB:db});
    assert.equal(forbidden.status,404);
    const removed=await handleRequest(request('/api/reports/'+report.id,{method:'DELETE'}),{DB:db});
    assert.equal(removed.status,200);
    assert.deepEqual((await (await handleRequest(request('/api/reports'),{DB:db})).json()).reports,[]);
  }finally{db.close();}
});

test('community reports remain private and pending, with analysis ownership checked',async()=>{
  const db=createDatabase();
  try{
    const analysis=await createAnalysis(db);
    const data={company:'<script>alert(1)</script>',reason:'Payment request',details:'The sender requested money before an interview.',analysisId:analysis.id};
    const wrongOwner=await handleRequest(request('/api/community',{method:'POST',data,user:'bob'}),{DB:db});
    assert.equal(wrongOwner.status,404);
    const saved=await handleRequest(request('/api/community',{method:'POST',data}),{DB:db});
    assert.equal(saved.status,201);const report=await saved.json();
    assert.equal(report.status,'pending');assert.equal(report.company,data.company);
    assert.match(saved.headers.get('content-type'),/^application\/json/);
    assert.equal(saved.headers.get('x-content-type-options'),'nosniff');
    const other=await (await handleRequest(request('/api/community',{user:'bob'}),{DB:db})).json();
    assert.deepEqual(other.reports,[]);
    const mine=await (await handleRequest(request('/api/community'),{DB:db})).json();
    assert.equal(mine.reports[0].analysisId,analysis.id);
  }finally{db.close();}
});

test('authentication and cross-origin mutations are enforced',async()=>{
  const db=createDatabase();
  try{
    for(const path of ['/api/reports','/api/community'])assert.equal((await handleRequest(request(path,{user:null}),{DB:db})).status,401);
    assert.equal((await handleRequest(request('/api/analyze',{method:'POST',data:sample,user:null}),{DB:db})).status,401);
    assert.equal((await handleRequest(request('/api/analyze',{method:'POST',data:sample,headers:{origin:'https://attacker.test'}}),{DB:db})).status,403);
    assert.equal((await handleRequest(request('/api/analyze',{method:'POST',data:sample,headers:{'sec-fetch-site':'cross-site'}}),{DB:db})).status,403);
    assert.equal((await handleRequest(request('/api/reports'),{})).status,503);
  }finally{db.close();}
});

test('malformed, oversized, and invalid submissions return clear errors without saving',async()=>{
  const db=createDatabase();
  try{
    const invalid=await handleRequest(request('/api/analyze',{method:'POST',data:{text:'too short'}}),{DB:db});
    assert.equal(invalid.status,400);assert.ok((await invalid.json()).error);
    const invalidUrl=await handleRequest(request('/api/analyze',{method:'POST',data:{...sample,applicationUrl:'javascript:alert(1)'}}),{DB:db});
    assert.equal(invalidUrl.status,400);
    const malformed=new Request('https://internguard.test/api/analyze',{method:'POST',headers:{'content-type':'application/json','oai-authenticated-user-id':'alice'},body:'{broken'});
    assert.equal((await handleRequest(malformed,{DB:db})).status,400);
    const wrongType=new Request('https://internguard.test/api/analyze',{method:'POST',headers:{'content-type':'text/plain','oai-authenticated-user-id':'alice'},body:'hello'});
    assert.equal((await handleRequest(wrongType,{DB:db})).status,415);
    assert.equal((await handleRequest(request('/api/analyze',{method:'POST',data:{text:'x'.repeat(40000)}}),{DB:db})).status,413);
    assert.equal((await handleRequest(request('/api/community',{method:'POST',data:{company:'A',reason:'x',details:'short'}}),{DB:db})).status,400);
    assert.deepEqual((await (await handleRequest(request('/api/reports'),{DB:db})).json()).reports,[]);
  }finally{db.close();}
});

test('directory is explicitly fictional and static assets receive security headers',async()=>{
  const directory=await (await handleRequest(request('/api/opportunities',{user:null}),{})).json();
  assert.ok(directory.opportunities.length>0);
  assert.ok(directory.opportunities.every(item=>item.reviewStatus==='demo' && item.url===null && item.checkedAt===null));
  const page=await handleRequest(request('/',{user:null}),{}, {'/index.html':{body:'<!doctype html><title>InternGuard</title>',type:'text/html; charset=utf-8'}});
  assert.equal(page.status,200);assert.match(page.headers.get('content-security-policy'),/script-src 'self'/);
  assert.match(await page.text(),/InternGuard/);
  assert.equal((await handleRequest(request('/missing'),{})).status,404);
});
