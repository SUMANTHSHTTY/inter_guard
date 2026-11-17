import { readFileSync, mkdirSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
function inlineModule(source,exports){
  const clean=source.replace(/^import\s[^;]+;\s*$/gm,'').replace(/\bexport\s+(?=(?:async\s+)?(?:function|const|let|class)\b)/g,'').replace(/^export\s*\{[^}]+\};?\s*$/gm,'');
  if(/^\s*(?:import|export)\b/m.test(clean))throw new Error('Unsupported module syntax in dependency-free build.');
  return `(()=>{\n${clean}\nreturn {${exports.join(',')}};\n})()`;
}
const analysis=inlineModule(read('src/analysis.js'),['analyzeOffer']);
const storageNames=['saveAnalysis','listAnalyses','findAnalysis','deleteAnalysis','saveCommunity','listCommunity'];
const storage=inlineModule(read('src/storage.js'),storageNames);
const api=inlineModule(read('src/api.js'),['handleRequest']);
const types={'index.html':'text/html; charset=utf-8','styles.css':'text/css; charset=utf-8','app.js':'application/javascript; charset=utf-8'};
const assets=Object.fromEntries(Object.entries(types).map(([name,type])=>['/'+name,{body:read('public/'+name),type}]));
const bundle=`// Generated from authored source. Run npm run build to regenerate.\nconst {analyzeOffer}=${analysis};\nconst {${storageNames.join(',')}}=${storage};\nconst {handleRequest}=${api};\nconst assets=${JSON.stringify(assets)};\nexport default {fetch(request,env){return handleRequest(request,env,assets);}};\n`;
const manifest=JSON.parse(read('.openai/hosting.json'));
if(!manifest.project_id)throw new Error('Hosting manifest needs a project_id before building.');
rmSync(resolve(root,'dist'),{recursive:true,force:true});
mkdirSync(resolve(root,'dist/server'),{recursive:true});
mkdirSync(resolve(root,'dist/.openai'),{recursive:true});
writeFileSync(resolve(root,'dist/server/index.js'),bundle);
writeFileSync(resolve(root,'dist/.openai/hosting.json'),JSON.stringify(manifest,null,2)+'\n');
cpSync(resolve(root,'drizzle'),resolve(root,'dist/drizzle'),{recursive:true});
console.log('Built dependency-free Worker: dist/server/index.js');
