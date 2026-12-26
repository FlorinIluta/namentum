                                                                                                       
import fs from 'node:fs';
import path from 'node:path';
import {createPathContext,ensureDataLayout} from './path_context.mjs';
import {acquireWriterLock,announceWriterPort,releaseWriterLock,recoverInterruptedLifecycle,lifecycleState,createDataBackup,rollbackDataBackup,importExistingNimeFolder} from './data_lifecycle.mjs';
import {readCsv} from '../engine/src/lib/csv.mjs';
const read=(p,f=null)=>{try{return JSON.parse(fs.readFileSync(p,'utf8'));}catch{return f;}};
const id=s=>{if(!/^[A-Za-z0-9][A-Za-z0-9_-]{0,160}$/.test(String(s)))throw new Error('Invalid historical ID');return String(s);};
export async function createStudioHostV1({root,dataRoot}={}){
  const ctx=createPathContext({appRoot:root,dataRoot});ensureDataLayout(ctx);
  const lock=acquireWriterLock(ctx);let recovery;try{recovery=await recoverInterruptedLifecycle(ctx);}catch(e){releaseWriterLock(lock);throw e;}
  const defaults=()=>({lifecycle:{data_root:ctx.dataRoot,app_version:ctx.appVersion,data_schema_version:'1.0'},scales:[],source_packs:[],generation:'C8 Studio',legacy_generation:'retired'});
  const projects=()=>fs.readdirSync(ctx.projectsRoot).filter(f=>/^[A-Za-z0-9_-]+\.json$/.test(f)).map(f=>read(path.join(ctx.projectsRoot,f))).filter(Boolean);
  function history(){const ps=projects();return fs.readdirSync(ctx.runsRoot,{withFileTypes:true}).filter(d=>d.isDirectory()&&/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(d.name)).map(d=>{
    const base=path.join(ctx.runsRoot,d.name),manifest=read(path.join(base,'review_packet/MANIFEST.json')),profile=read(path.join(base,'review_packet/PROJECT_PROFILE.json'));
    const p=ps.find(p=>(p.run_history||[]).some(r=>r.run_id===d.name));
    return {id:d.name,project:p?.project_name||'',brief:profile?.brief||'',created_at:manifest?.created_at||read(path.join(base,'RUN_WORKSPACE.json'))?.created_at||'',completed:!!manifest,has_zip:fs.existsSync(path.join(ctx.exportsRoot,`NIME_REVIEW_${d.name}.zip`))};
  }).sort((a,b)=>b.created_at.localeCompare(a.created_at));}
  function historicalRun(runId){const k=id(runId),base=path.join(ctx.runsRoot,k);if(!fs.existsSync(base))throw new Error('Historical run not found');
    const packet=path.join(base,'review_packet'), csv=path.join(packet,'CREATIVE_SHORTLIST.csv');
    const persisted=path.join(base,'engine/outputs/app_shortlist',k,'CREATIVE_SHORTLIST.csv');
    const resultPath=fs.existsSync(csv)?csv:fs.existsSync(persisted)?persisted:null;
    return {id:k,historical:true,read_only:true,notice:'Saved Advanced evidence, under its original engine and settings. Not reinterpreted by Studio. Incomplete searches cannot resume here; their original files and contracts remain on disk.',
      manifest:read(path.join(packet,'MANIFEST.json')),profile:read(path.join(packet,'PROJECT_PROFILE.json')),config:read(path.join(packet,'RUN_CONFIG.json')),
      rows:resultPath?readCsv(resultPath):[],projects:projects().filter(p=>(p.run_history||[]).some(r=>r.run_id===k)),workspace:read(path.join(base,'RUN_WORKSPACE.json')),
      has_zip:fs.existsSync(path.join(ctx.exportsRoot,`NIME_REVIEW_${k}.zip`))};
  }
  function historyFile(runId,kind){const k=id(runId),packet=path.join(ctx.runsRoot,k,'review_packet/CREATIVE_SHORTLIST.csv'),p=kind==='zip'?path.join(ctx.exportsRoot,`NIME_REVIEW_${k}.zip`):fs.existsSync(packet)?packet:path.join(ctx.runsRoot,k,'engine/outputs/app_shortlist',k,'CREATIVE_SHORTLIST.csv');
                                                                               
    if(!fs.existsSync(p)||!fs.realpathSync(p).startsWith(fs.realpathSync(ctx.dataRoot)+path.sep))return null;return p;}
  return {defaults,history,historicalRun,historyFile,getStatus:()=>({running:false,status:'READY',results:[],legacy_generation:'retired'}),
    lifecycle:()=>lifecycleState(ctx,{recovery}),createBackup:reason=>createDataBackup(ctx,{reason}),rollbackBackup:id=>rollbackDataBackup(ctx,id),importExistingFolder:p=>importExistingNimeFolder(ctx,p),announcePort:port=>announceWriterPort(lock,port),shutdown:()=>releaseWriterLock(lock)};
}
