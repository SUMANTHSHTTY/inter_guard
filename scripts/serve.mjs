import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleRequest } from '../src/api.js';
import { createDatabase } from './sqlite.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const databasePath=process.env.INTERNGUARD_DB || resolve(root,'.data/internguard.sqlite');
mkdirSync(dirname(databasePath),{recursive:true});
const db=createDatabase(databasePath);
const portFlag=process.argv.indexOf('--port');
const hostFlag=process.argv.indexOf('--host');
const port=Number(portFlag>=0?process.argv[portFlag+1]:process.env.PORT||3000);
const host=hostFlag>=0?process.argv[hostFlag+1]:'127.0.0.1';
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('PORT must be between 1 and 65535.');
const assetTypes={'index.html':'text/html; charset=utf-8','styles.css':'text/css; charset=utf-8','app.js':'application/javascript; charset=utf-8'};
const server=createServer(async(req,res)=>{
  try{
    const headers=new Headers();
    for(const [name,value] of Object.entries(req.headers))if(value!==undefined && !name.toLowerCase().startsWith('oai-'))headers.set(name,Array.isArray(value)?value.join(', '):value);
    // This explicit single-user identity is confined to the local demonstration server.
    headers.set('oai-authenticated-user-id','local-demo-user');
    const request=new Request(`http://${req.headers.host || `localhost:${port}`}${req.url}`,{method:req.method,headers,...(!['GET','HEAD'].includes(req.method)?{body:req,duplex:'half'}:{})});
    const assets=Object.fromEntries(Object.entries(assetTypes).map(([name,type])=>['/'+name,{body:readFileSync(resolve(root,'public',name),'utf8'),type}]));
    const response=await handleRequest(request,{DB:db},assets);
    res.writeHead(response.status,Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  }catch{res.writeHead(500,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'The local server could not handle this request.'}));}
});
server.listen(port,host,()=>console.log(`InternGuard running at http://${host}:${port}\nLocal demo mode: all visitors use one local account. Do not expose this development server publicly.`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>{db.close();process.exit(0);}));
