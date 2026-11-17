import { analyzeOffer } from './analysis.js';
import { saveAnalysis, listAnalyses, findAnalysis, deleteAnalysis, saveCommunity, listCommunity } from './storage.js';

const MAX_BODY_BYTES = 32768;
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; object-src 'none'",
};
const DEMO_OPPORTUNITIES = [
  { id:'demo-1', company:'Northstar Studio', role:'Frontend Developer Intern', location:'Remote', type:'Engineering', url:null, description:'Practice reviewing a fictional opportunity: build accessible interfaces with a mentor, attend weekly code reviews, and work on a scoped 12-week project.', reviewStatus:'demo', checkedAt:null, checks:[] },
  { id:'demo-2', company:'Greenleaf Labs', role:'Data Analyst Intern', location:'Bengaluru', type:'Data', url:null, description:'Fictional listing for exploring the directory. Work with sample datasets, prepare dashboards, and document findings during a 10-week internship.', reviewStatus:'demo', checkedAt:null, checks:[] },
  { id:'demo-3', company:'Orbit Design Co.', role:'Product Design Intern', location:'Hybrid', type:'Design', url:null, description:'Fictional listing for demonstration. Join user research sessions and develop prototypes with a design mentor over 12 weeks.', reviewStatus:'demo', checkedAt:null, checks:[] },
];
class HttpError extends Error { constructor(status,message) { super(message); this.status=status; } }
function responseJson(data,status=200) {
  return new Response(JSON.stringify(data),{status,headers:{...SECURITY_HEADERS,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
}
async function readJson(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) throw new HttpError(415,'Send the request as application/json.');
  const declaredLength = Number(request.headers.get('content-length'));
  if (declaredLength > MAX_BODY_BYTES) throw new HttpError(413,'This submission is too large. Use fewer than 32 KB.');
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400,'A JSON request body is required.');
  const chunks=[]; let total=0;
  try {
    while (true) { const {done,value}=await reader.read(); if(done) break; total+=value.length; if(total>MAX_BODY_BYTES) { await reader.cancel(); throw new HttpError(413,'This submission is too large. Use fewer than 32 KB.'); } chunks.push(value); }
  } finally { reader.releaseLock(); }
  const bytes=new Uint8Array(total); let offset=0; for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  let body;
  try { body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)); } catch { throw new HttpError(400,'The request contains invalid JSON.'); }
  if(!body || typeof body!=='object' || Array.isArray(body)) throw new HttpError(400,'Send a JSON object.');
  return body;
}
function cleanString(value,label,{required=false,min=0,max=1000}={}) {
  if(value===undefined || value===null){if(required)throw new HttpError(400,`${label} is required.`);return '';}
  if(typeof value!=='string')throw new HttpError(400,`${label} must be text.`);
  const text=value.trim();
  if((required && !text)||text.length<min)throw new HttpError(400,`${label} must contain at least ${Math.max(1,min)} characters.`);
  if(text.length>max)throw new HttpError(400,`${label} must be ${max} characters or fewer.`);
  return text;
}
function requireUser(request,env){
  const user=request.headers.get('oai-authenticated-user-id');
  if(!user)throw new HttpError(401,'Please sign in to save or view your reports.');
  if(!env?.DB)throw new HttpError(503,'Report storage is temporarily unavailable. Please try again later.');
  return user;
}
function guardMutation(request,url){
  const origin=request.headers.get('origin');
  if(origin && origin!==url.origin)throw new HttpError(403,'This request must come from InternGuard.');
  if(request.headers.get('sec-fetch-site')==='cross-site')throw new HttpError(403,'Cross-site submissions are not accepted.');
}
export async function handleRequest(request,env={},assets={}) {
  const url=new URL(request.url);
  const path=url.pathname.replace(/\/$/,'')||'/';
  try {
    if(['POST','PUT','PATCH','DELETE'].includes(request.method))guardMutation(request,url);
    if(path==='/api/health' && request.method==='GET')return responseJson({ok:true,service:'InternGuard',storage:env.DB?'configured':'unavailable'});
    if(path==='/api/opportunities' && request.method==='GET')return responseJson({opportunities:DEMO_OPPORTUNITIES,notice:'These are fictional demo entries. No live internships have been verified.'});
    if(path==='/api/analyze' && request.method==='POST'){
      const userId=requireUser(request,env);
      const input=await readJson(request);
      let report;
      try{report=analyzeOffer(input);}catch(error){throw new HttpError(400,error.message || 'Please check your offer details.');}
      await saveAnalysis(env.DB,userId,report);
      return responseJson(report,201);
    }
    if(path==='/api/reports' && request.method==='GET')return responseJson({reports:await listAnalyses(env.DB,requireUser(request,env))});
    if(path.startsWith('/api/reports/') && request.method==='DELETE'){
      const userId=requireUser(request,env);
      const id=path.slice('/api/reports/'.length);
      if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id))throw new HttpError(400,'Invalid report identifier.');
      if(!await deleteAnalysis(env.DB,userId,id))throw new HttpError(404,'Report not found.');
      return responseJson({deleted:true});
    }
    if(path==='/api/community' && request.method==='GET')return responseJson({reports:await listCommunity(env.DB,requireUser(request,env))});
    if(path==='/api/community' && request.method==='POST'){
      const userId=requireUser(request,env);
      const input=await readJson(request);
      const company=cleanString(input.company,'Company',{required:true,max:160});
      const reason=cleanString(input.reason,'Reason',{required:true,min:3,max:200});
      const details=cleanString(input.details,'Details',{required:true,min:10,max:4000});
      const analysisId=cleanString(input.analysisId,'Analysis ID',{max:100})||null;
      if(analysisId && !await findAnalysis(env.DB,userId,analysisId))throw new HttpError(404,'The linked analysis was not found in your reports.');
      const report={id:crypto.randomUUID(),company,reason,details,analysisId,status:'pending',createdAt:new Date().toISOString()};
      await saveCommunity(env.DB,userId,report);
      return responseJson({...report,message:'Saved privately as pending review. This report has not been published.'},201);
    }
    if(path.startsWith('/api/'))throw new HttpError(404,'API endpoint not found.');
    if(request.method!=='GET' && request.method!=='HEAD')throw new HttpError(405,'Method not allowed.');
    const asset=assets[path==='/'?'/index.html':path];
    if(!asset)return new Response('Page not found',{status:404,headers:SECURITY_HEADERS});
    return new Response(request.method==='HEAD'?null:asset.body,{headers:{...SECURITY_HEADERS,'Content-Type':asset.type,'Cache-Control':'no-cache'}});
  }catch(error){
    if(error instanceof HttpError)return responseJson({error:error.message},error.status);
    // Never disclose database messages, request content, or internal errors to visitors.
    console.error('InternGuard request failed:',error?.name || 'UnknownError');
    return responseJson({error:'Something went wrong while saving or loading your data. Please try again.'},500);
  }
}
