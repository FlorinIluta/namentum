#!/usr/bin/env node
import '../runtime/env_names_v1.mjs';
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createStudioHostV1} from '../runtime/studio_host_v1.mjs';
import {localRequestAllowedV1} from './local_http_security.mjs';
import {c51TrialLaunchV1} from '../runtime/c51_trial_launch_v1.mjs';
import {createStudioV1, StudioError} from '../studio/studio_local_v1.mjs';
import {loadAiV1} from '../studio/ai_switch_v1.mjs';
import {createFastClientV1} from '../studio/naming/fast_client.mjs';
import {brandHtmlV1, markSvgV1, TOKENS} from './ui/design_system_v1.mjs';

const appDir=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(appDir,'..');
const explicitPort=String(process.env.NIME_PORT||'').trim();
const preferredPort=Number(explicitPort||41737);
let activePort=preferredPort;
                                                                                                                                             
                                                                                                                 
let trial;try{trial=c51TrialLaunchV1(process.env,{appRoot:root});}catch(e){console.error(`Namentum trial refused to start: ${String(e?.message||e)}`);process.exit(1);}
if(trial.trial)process.env.NIME_DATA_ROOT=trial.dataRoot;
const escHtml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
                                                                                                                                            
                                                                                                                                           
                                                 
const trialNote=()=>`<body>\n<div role="note" data-nime-trial class="trial-note">${escHtml(trial.label)} — separate trial data folder ${escHtml(trial.dataRoot)} — an engineering build, not a release</div>`;
const page=f=>{let h=brandHtmlV1(fs.readFileSync(path.join(appDir,f),'utf8'));if(trial.trial)h=h.replace('<body>',trialNote());return Buffer.from(h);};

                                                                                                                                
                                                                                           
                                                                                                                                        
                                                                                             
let nime;try{nime=await createStudioHostV1({root,...(trial.trial?{dataRoot:trial.dataRoot}:{})});}catch(e){const m=String(e?.message||e);if(!m.startsWith('NAMENTUM_DATA_LOCKED'))throw e;const pid=(m.match(/PID (\d+)/)||[])[1];console.error(`Namentum is already running on this computer${pid?` (process ${pid})`:''}, using the same data folder. Use the Namentum page that is already open in your browser (normally http://127.0.0.1:41737/), or choose Quit there and start Namentum again.`);process.exit(1);}

                                                                                       
const studioHtml=page('studio.html');
                                                                                                                           
const lightHtml=(()=>{let h=studioHtml.toString();for(const [a,b] of [['data-theme="dark">','data-theme="light">'],['name="color-scheme" content="dark"','name="color-scheme" content="light"']]){if(h.split(a).length!==2)throw new Error('studio.html: the light page cannot be made');h=h.replace(a,b);}return Buffer.from(h);})();
const tabIcon=Buffer.from(markSvgV1(32).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace('currentColor',TOKENS.light.brand));
                                                                                                                                                   
                                                                                                                
function changedDataFiles(){try{return fs.readFileSync(path.join(root,'STATIC_MANIFEST_SHA256.txt'),'utf8').split(/\r?\n/).map(l=>l.match(/^([0-9a-f]{64})  (.+)$/)).filter(m=>m&&/\.(json|jsonl|csv|tsv|txt|dic|dict|xml|gz)$/.test(m[2])).filter(m=>{try{return crypto.createHash('sha256').update(fs.readFileSync(path.join(root,m[2]))).digest('hex')!==m[1];}catch{return true;}}).map(m=>m[2]);}catch{return ['STATIC_MANIFEST_SHA256.txt'];}}
const FILES_CHANGED='Some Namentum files were changed or damaged. Download Namentum again.';
const dataDir=nime.defaults()?.lifecycle?.data_root||path.join(root,'engine','state');
const fastClient=createFastClientV1({nimeRoot:root,...(fs.existsSync(dataDir)?{cwd:dataDir}:{})});
                                                                                                                                              
                                                                                                                                          
                                                                                                                                    
                                                                                                                                  
                                                                                                                                                 
                                                                                                                                                
                                                                                                                                   
const PRIME_BRIEF={input:'coffee shop',ideas:[],avoid:[]};
let primed=null,primedDone=false;
function primeStudio(){if(fastClient.status().state==='stopped'){primed=null;primedDone=false;}if(!primed)primed=fastClient.prime(PRIME_BRIEF).then(()=>{primedDone=true;if(fastClient.status().queued===0)fastClient.generate({...PRIME_BRIEF,page:0,exclude:[],focus:null}).catch(()=>{});},e=>{primed=null;primedDone=false;if(e?.code!=='CANCELLED')console.error(`Namentum: the naming engine did not get ready: ${String(e?.message||e)}`);});return primed;}
const studio=createStudioV1({dataRoot:dataDir,client:fastClient,ai:await loadAiV1()});
                                                                                                                               
const forAi=parts=>parts[0]==='settings'&&['provider','consent'].includes(parts[1])||parts[0]==='projects'&&['territories','outside'].includes(parts[2]);
const MAKES_NAMES=/^\/api\/studio\/projects(\/[^/]+\/(more|like|avoid|territories|outside|own))?$/;
async function studioRoute(req,res,u){
  const m=u.pathname.match(/^\/api\/studio\/(.*)$/);if(!m)return false;const parts=m[1].split('/').filter(Boolean),P=req.method;
  const send=(code,obj)=>json(res,code,obj);
  try{
    if(forAi(parts)&&!studio.providerStatus){send(403,{ok:false,code:'no_ai_provider',message:'Namentum has no AI provider. It makes all names itself.'});return true;}
    if(P==='POST'&&parts[0]==='cancel'){studio.cancelGeneration();send(200,{ok:true});return true;}
    if(P==='GET'&&parts[0]==='history'){if(parts[1]){const h=nime.historicalRun(parts[1]);if(parts[2]==='export.json'){const b=Buffer.from(JSON.stringify(h,null,2));res.writeHead(200,{'content-type':'application/json','content-disposition':'attachment; filename="Namentum_historical_run.json"'});res.end(b);return true;}if(['zip','csv'].includes(parts[2])){const f=nime.historyFile(parts[1],parts[2]);if(!f){send(404,{ok:false,message:'This historical export was not saved. Original evidence remains on disk.'});return true;}res.writeHead(200,{'content-type':'application/octet-stream','content-disposition':`attachment; filename="${path.basename(f).replace(/^NIME_REVIEW_/,"Namentum_review_")}"`});fs.createReadStream(f).pipe(res);return true;}send(200,{ok:true,run:h});return true;}send(200,{ok:true,runs:nime.history()});return true;}
    if(P==='GET'&&parts[0]==='status'){if(u.searchParams.get('warm')==='1')primeStudio();const w=fastClient.status();send(200,{ok:true,worker:{...w,primed:primedDone&&w.state!=='stopped'},...(studio.providerStatus?{provider:studio.providerStatus()}:{}),domains:studio.lastDomains()});return true;}
    if(P==='GET'&&parts[0]==='checks'&&parts[1]==='sources'){send(200,{ok:true,sources:await studio.checkSources({})});return true;}
    if(P==='POST'&&parts[0]==='settings'&&parts[1]==='provider'){send(200,{ok:true,provider:studio.setProvider(await bodyJson(req))});return true;}
    if(P==='POST'&&parts[0]==='settings'&&parts[1]==='domains'){send(200,{ok:true,domains:studio.setDomains(await bodyJson(req))});return true;}
    if(P==='POST'&&parts[0]==='settings'&&parts[1]==='theme'){send(200,{ok:true,theme:studio.setTheme(await bodyJson(req))});return true;}
    if(P==='POST'&&parts[0]==='settings'&&parts[1]==='consent'){send(200,{ok:true,provider:studio.setConsent(await bodyJson(req))});return true;}
    if(parts[0]==='projects'&&parts.length===1){if(P==='GET'){send(200,{ok:true,projects:studio.listProjects()});return true;}if(P==='POST'){send(201,{ok:true,project:studio.present(await studio.createProject(await bodyJson(req)))});return true;}}
    if(parts[0]==='projects'&&parts[1]){const id=parts[1],act=parts[2]||'';
      if(P==='GET'&&!act){send(200,{ok:true,project:studio.present(studio.getProject(id))});return true;}
      if(P==='DELETE'&&!act){send(200,studio.deleteProject(id));return true;}
      if(P==='GET'&&act==='export.json'){const b=Buffer.from(JSON.stringify(studio.exportProject(id),null,2));res.writeHead(200,{'content-type':'application/json','content-disposition':`attachment; filename="Namentum_${id}.json"`});res.end(b);return true;}
      if(P==='GET'&&act==='report'){const r=studio.report(id);const b=Buffer.from(r.html);res.writeHead(200,{'content-type':'text/html; charset=utf-8','content-length':b.length,'cache-control':'no-store','content-disposition':`attachment; filename="Namentum_report_${id}.html"`});res.end(b);return true;}
      if(P==='GET'&&act==='export.csv'){const scope=u.searchParams.get('scope')||'';const b=Buffer.from(studio.exportCsv(id,{scope:['all','shortlist'].includes(scope)?scope:''}));res.writeHead(200,{'content-type':'text/csv; charset=utf-8','content-length':b.length,'cache-control':'no-store','content-disposition':`attachment; filename="Namentum_${scope==='all'?'all_names':scope==='shortlist'?'shortlist':'names'}_${id}.csv"`});res.end(b);return true;}
      if(P==='POST'){const b=await bodyJson(req),fn={brief:studio.updateBrief,more:studio.more,like:studio.moreLike,avoid:studio.avoidWord,favourite:studio.favourite,maybe:studio.maybe,territories:studio.territories,outside:studio.outsideNames,screen:studio.screen,own:studio.ownName}[act];
        if(fn){send(200,{ok:true,project:studio.present(await fn(id,b))});return true;}}
    }
    send(404,{ok:false,code:'not_found',message:'Unknown studio request.'});return true;
  }catch(e){const code=e instanceof StudioError?e.http:e?.code==='TIMEOUT'?504:e?.code==='CANCELLED'?409:e?.code==='WORKER_EXIT'?503:e instanceof SyntaxError?400:500;
    if(code>=500&&!(e instanceof StudioError)){const reason=String(e?.message||e),files=code===504?[]:changedDataFiles();console.error(`Namentum: a request failed (${e?.code||'error'}): ${reason}`);if(files.length)console.error(`Namentum: ${files.length} data file${files.length===1?' does':'s do'} not match the checksum: ${files.slice(0,5).join(', ')}${files.length>5?', ...':''}`);
      if(files.length||/hash mismatch/i.test(reason)){send(500,{ok:false,code:'files_changed',message:FILES_CHANGED});return true;}}
    send(code,{ok:false,code:e?.code||'error',message:e instanceof StudioError||code<500?String(e.message):code===504?'Naming took too long. Try a shorter description.':code===503?'The naming engine restarted. Try again.':'Something went wrong. Your project is saved; try again.'});return true;}
}
function json(res,code,obj){const b=Buffer.from(JSON.stringify(obj));res.writeHead(code,{'content-type':'application/json','content-length':b.length,'cache-control':'no-store'});res.end(b);}
async function bodyJson(req){return await new Promise((resolve,reject)=>{let s='';req.on('data',b=>{s+=b;if(s.length>200000)reject(new Error('request too large'))});req.on('end',()=>{try{resolve(s?JSON.parse(s):{})}catch(e){reject(e)}});});}

                                                                                                              
                                                                                                                    
                                                                                                               
                                                                                          
                                                                                                            
                                                                                                                                                  
                                                                                                                                                  
                                                                                                                                                    
                                                                                                                                                                                                                                                                                         
                                                                 
const appStarted=Date.now();let lastSeen=Date.now(),quitting=false;
                                                                                                                                   
const appMeta=(()=>{const l=nime.defaults()?.lifecycle||{};return {version:String(l.app_version||''),data_root:String(l.data_root||'')};})();
let lastTick=Date.now(),naming=0,stopAt=0;
const CLOSE_GRACE_MS=1000*Number(process.env.NIME_CLOSE_GRACE_S||20),OPENING_MS=60000,pages=new Map(),closed=new Set();                                                                                                          
const openPages=()=>{const old=Date.now()-idleMin*60000;for(const [k,t] of pages)if(t<old)pages.delete(k);return pages.size;};
const idleMin=Number(process.env.NIME_IDLE_EXIT_MIN||0);
const busyNow=()=>{try{const s=nime.getStatus();if(s?.running||['PREPARING','RUNNING','DOMAIN_CHECKING','FINALIZING_PARTIAL'].includes(s?.status))return true;}catch{}return studioBusy>0||studio.domainStatus().pending>0;};
let studioBusy=0;
const legacyRunning=()=>{try{return !!nime.getStatus()?.running;}catch{return false;}};
if(idleMin>0)setInterval(()=>{if(!quitting&&stopAt&&Date.now()>=stopAt&&!naming){console.log('Namentum: its last page was closed; stopping (your projects are saved).');shutdown();}},1000).unref();
if(idleMin>0)setInterval(()=>{if(quitting)return;const t=Date.now();if(t-lastTick>120000)lastSeen=t;lastTick=t;if(naming||legacyRunning()){lastSeen=Date.now();return;}if(Date.now()-lastSeen>idleMin*60000){console.log(`Namentum: no Namentum page open for ${idleMin} minutes; stopping (your projects are saved).`);shutdown();}},Math.min(30000,idleMin*30000)).unref();
const pageId=u=>String(u.searchParams.get('page')||'').slice(0,40);
async function appRoute(req,res,u){
  if(req.method==='GET'&&u.pathname==='/api/app/ping'){json(res,200,{ok:true,app:'nime',name:'Namentum',version:appMeta.version,app_root:root,naming:naming>0,pid:process.pid,port:activePort,started_at:new Date(appStarted).toISOString(),data_root:appMeta.data_root,idle_exit_min:idleMin||0,desktop:process.env.NIME_DESKTOP==='1'});return true;}
  if(req.method==='POST'&&u.pathname==='/api/app/heartbeat'){const id=pageId(u);lastSeen=Date.now();if(closed.has(id)){}else if(id){pages.set(id,Date.now());stopAt=0;}else if(stopAt)stopAt=Math.max(stopAt,Date.now()+OPENING_MS);json(res,200,{ok:true,busy:busyNow()});return true;}                                                           
  if(req.method==='POST'&&u.pathname==='/api/app/closed'){pages.delete(pageId(u));closed.add(pageId(u));if(!openPages())stopAt=Date.now()+CLOSE_GRACE_MS;json(res,200,{ok:true});return true;}
  if(req.method==='POST'&&u.pathname==='/api/app/quit'){json(res,202,{ok:true,stopping:true,busy:busyNow()});quitting=true;console.log('Namentum: Quit was chosen; stopping.');res.once('close',shutdown);setTimeout(shutdown,250);return true;}
  return false;
}

const server=http.createServer(async(req,res)=>{
  const local=localRequestAllowedV1(req,activePort);if(!local.ok){res.writeHead(403,{'content-type':'text/plain; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end('Forbidden');return;}
  const u=new URL(req.url,'http://127.0.0.1');
  if(!['/api/app/quit','/api/app/ping','/api/app/closed','/api/studio/status'].includes(u.pathname))lastSeen=Date.now();                                                                                   
  if(u.pathname.startsWith('/api/app/')){if(await appRoute(req,res,u))return;}
  if(req.method==='GET'&&u.pathname==='/'){if(stopAt)stopAt=Date.now()+OPENING_MS;const html=studio.theme()==='light'?lightHtml:studioHtml;res.writeHead(200,{'content-type':'text/html; charset=utf-8','content-length':html.length,'cache-control':'no-store','x-content-type-options':'nosniff'});res.end(html);return;}
  if(req.method==='GET'&&['/advanced','/index.html'].includes(u.pathname)){res.writeHead(302,{location:'/?advanced=1','cache-control':'no-store'});res.end();return;}
  if(req.method==='GET'&&u.pathname==='/favicon.ico'){res.writeHead(200,{'content-type':'image/svg+xml','content-length':tabIcon.length,'cache-control':'max-age=86400','x-content-type-options':'nosniff'});res.end(tabIcon);return;}
  if(u.pathname.startsWith('/api/studio/')){const making=req.method==='POST'&&MAKES_NAMES.test(u.pathname)?1:0;studioBusy++;naming+=making;try{await studioRoute(req,res,u);}finally{studioBusy--;naming-=making;}return;}
  if(req.method==='GET'&&u.pathname==='/api/status'){json(res,200,nime.getStatus());return;}
  if(req.method==='GET'&&u.pathname==='/api/defaults'){json(res,200,nime.defaults());return;}
  if(req.method==='GET'&&u.pathname==='/api/lifecycle'){json(res,200,nime.lifecycle());return;}
  if(req.method==='POST'&&u.pathname.startsWith('/api/lifecycle/')&&busyNow()){json(res,409,{ok:false,message:'Wait for naming and checks to finish before backing up or restoring data.'});return;}
  if(req.method==='POST'&&!u.pathname.startsWith('/api/lifecycle/')){json(res,410,{ok:false,code:'legacy_generation_retired',message:'Deep generation is retired. Use Studio. Historical evidence remains in Projects.'});return;}
  if(req.method==='POST'&&u.pathname==='/api/lifecycle/import'){try{const b=await bodyJson(req);json(res,200,await nime.importExistingFolder(String(b.path||'')));}catch(e){json(res,400,{ok:false,message:String(e.message||e)});}return;}
  if(req.method==='POST'&&u.pathname==='/api/lifecycle/backup'){try{const b=await bodyJson(req);json(res,200,await nime.createBackup(String(b.reason||'manual')));}catch(e){json(res,400,{ok:false,message:String(e.message||e)});}return;}
  if(req.method==='POST'&&u.pathname==='/api/lifecycle/rollback'){try{const b=await bodyJson(req);json(res,200,await nime.rollbackBackup(String(b.backup_id||'')));}catch(e){json(res,400,{ok:false,message:String(e.message||e)});}return;}
  if(req.method==='GET'&&u.pathname==='/review.zip'){json(res,410,{ok:false,message:'Choose a saved Advanced run in Projects to download its original review packet.'});return;}
  res.writeHead(404);res.end('Not found');
});

                                                                                                                                          
let stopping=false;
function shutdown(){if(stopping)return;stopping=true;let gone;try{gone=fastClient.stop()}catch{};server.close();const end=()=>{try{nime.shutdown()}catch{};process.exit(0);};Promise.resolve(gone).then(end,end);setTimeout(end,2000);}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
function openWindowsBrowser(url){
                                                                                                                  
  if(process.env.NIME_OPEN_BROWSER==='0')return;
                                                                                                                                             
                                                                                   
  if(process.platform!=='win32'){if(process.env.NIME_OPEN_BROWSER!=='1')return;try{const p=spawn(process.platform==='darwin'?'open':'xdg-open',[url],{detached:true,stdio:'ignore'});p.on('error',()=>{});p.unref();}catch{}return;}
  const candidates=[
    process.env.LOCALAPPDATA&&path.join(process.env.LOCALAPPDATA,'Google','Chrome','Application','chrome.exe'),
    process.env.PROGRAMFILES&&path.join(process.env.PROGRAMFILES,'Google','Chrome','Application','chrome.exe'),
    process.env['PROGRAMFILES(X86)']&&path.join(process.env['PROGRAMFILES(X86)'],'Google','Chrome','Application','chrome.exe')
  ].filter(Boolean);
  for(const exe of candidates){if(fs.existsSync(exe)){spawn(exe,[url],{detached:true,stdio:'ignore'}).unref();return;}}
  spawn('cmd.exe',['/c','start','',url],{detached:true,stdio:'ignore',windowsHide:true}).unref();
}
function onListening(){activePort=Number(server.address()?.port||preferredPort);nime.announcePort(activePort);const url=`http://127.0.0.1:${activePort}/`,appVersion=String(nime.defaults()?.lifecycle?.app_version||'').trim();console.log(`Namentum${appVersion?` ${appVersion}`:''}: ${url}`);if(trial.trial)console.log(`${trial.label}: separate trial data folder ${nime.defaults()?.lifecycle?.data_root||trial.dataRoot} (the normal Namentum data folder is not used).`);console.log(process.env.NIME_DESKTOP==='1'?`Namentum runs in your browser. To stop it, choose Quit in Namentum${idleMin?`; it also stops by itself about a minute after the last Namentum page is closed`:''}.`:`Open ${url} in your browser if it did not open by itself. Keep this window open while you use Namentum; press Ctrl+C here to stop it.`);openWindowsBrowser(url);}
server.on('listening',onListening);
server.on('error',e=>{if(e?.code==='EADDRINUSE'&&!explicitPort&&preferredPort!==0){console.warn(`Port ${preferredPort} is already in use; Namentum is selecting another local port.`);server.listen(0,'127.0.0.1');return;}console.error(`Namentum server failed: ${String(e?.message||e)}`);process.exitCode=1;try{nime.shutdown()}catch{};});
server.listen(preferredPort,'127.0.0.1');
