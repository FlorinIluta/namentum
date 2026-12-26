import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {DatabaseSync,backup as sqliteBackup} from 'node:sqlite';
import {runRoot,runEngineRoot,ensureDataLayout,updateDataSettings} from './path_context.mjs';

function now(){return new Date().toISOString();}
function stamp(){return new Date().toISOString().replace(/[-:TZ.]/g,'').slice(0,14);}
function readJson(p,fallback=null){try{return JSON.parse(fs.readFileSync(p,'utf8'))}catch{return fallback}}
function writeJson(p,obj){fs.mkdirSync(path.dirname(p),{recursive:true});const t=p+'.tmp';fs.writeFileSync(t,JSON.stringify(obj,null,2)+'\n');fs.renameSync(t,p);}
function sha256File(p){return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');}
function pidAlive(pid){if(!Number.isInteger(pid)||pid<=0)return false;try{process.kill(pid,0);return true}catch{return false}}

export function acquireWriterLock(ctx){
  ensureDataLayout(ctx);
  const payload={schema_version:'1.0',pid:process.pid,started_at:now(),app_version:ctx.appVersion};
  for(let attempt=0;attempt<2;attempt++){
    try{const fd=fs.openSync(ctx.lockPath,'wx');fs.writeFileSync(fd,JSON.stringify(payload,null,2)+'\n');return {fd,path:ctx.lockPath,payload};}
    catch(e){if(e.code!=='EEXIST')throw e;const old=readJson(ctx.lockPath,{});if(!pidAlive(Number(old?.pid))){try{fs.rmSync(ctx.lockPath,{force:true});continue}catch{}}throw new Error(`NAMENTUM_DATA_LOCKED: another Namentum writer is active${old?.pid?` (PID ${old.pid})`:''}. Close it before starting another writer.`);}
  }
  throw new Error('NAMENTUM_DATA_LOCK_FAILED');
}
                                                                                                                                                  
export function announceWriterPort(lock,port){try{const b=Buffer.from(JSON.stringify({...lock.payload,port},null,2)+'\n');fs.writeSync(lock.fd,b,0,b.length,0);}catch{}}
export function releaseWriterLock(lock){if(!lock)return;try{fs.closeSync(lock.fd)}catch{};try{fs.rmSync(lock.path,{force:true})}catch{}}

function copyTree(src,dst,{exclude=[]}={}){
  if(!fs.existsSync(src))return;
  const st=fs.statSync(src);if(st.isDirectory()){
    fs.mkdirSync(dst,{recursive:true});
    for(const name of fs.readdirSync(src)){const rel=name;if(exclude.includes(rel))continue;copyTree(path.join(src,name),path.join(dst,name),{exclude:[]});}
  }else{fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync(src,dst);}
}

export const RUN_ENGINE_SNAPSHOT_CONTRACT_FILE='ENGINE_SNAPSHOT_CONTRACT.json';
export const RUN_EXECUTION_INPUTS_CONTRACT_FILE='RUN_EXECUTION_INPUTS.json';
const RUN_ENGINE_MUTABLE_PREFIXES=['outputs/','state/','configs/runtime/','configs/projects/runtime/','data/universe/'];
function normRel(rel){return String(rel||'').replaceAll('\\','/').replace(/^\.\//,'');}
function isMutableRunEngineRel(rel){const r=normRel(rel);return RUN_ENGINE_MUTABLE_PREFIXES.some(prefix=>r===prefix.slice(0,-1)||r.startsWith(prefix));}
function immutableRunEngineFiles(engineRoot){
  const out=[];if(!fs.existsSync(engineRoot))return out;
  const walk=(dir)=>{for(const ent of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const abs=path.join(dir,ent.name),rel=normRel(path.relative(engineRoot,abs));if(isMutableRunEngineRel(rel))continue;if(ent.isDirectory())walk(abs);else if(ent.isFile())out.push(rel);}};walk(engineRoot);return out;
}
function snapshotHash(files){return crypto.createHash('sha256').update(Object.entries(files).sort(([a],[b])=>a.localeCompare(b)).map(([rel,v])=>`${rel}\0${v.sha256}\0${v.bytes}`).join('\n')).digest('hex');}
function fileRows(root,rels){const files={};for(const rel of [...new Set(rels.map(normRel))].sort()){const abs=path.join(root,rel);if(!fs.existsSync(abs)||!fs.statSync(abs).isFile())throw new Error(`RUN_CONTRACT_INPUT_MISSING: ${rel}`);files[rel]={sha256:sha256File(abs),bytes:fs.statSync(abs).size};}return files;}

export function writeRunEngineSnapshotContract(ctx,runId,{engineRoot=runEngineRoot(ctx,runId),sourceKind='current_app_copy',sourceAppVersion=ctx.appVersion,sourceAppManifestSha256=ctx.appManifestSha256}={}){
  const rr=runRoot(ctx,runId),rels=immutableRunEngineFiles(engineRoot),files=fileRows(engineRoot,rels);
  const contract={schema_version:'1.0',contract_type:'nime_run_engine_snapshot_v1',run_id:String(runId),created_at:now(),source_kind:sourceKind,source_app_version:String(sourceAppVersion||''),source_app_manifest_sha256:String(sourceAppManifestSha256||''),mutable_prefixes:[...RUN_ENGINE_MUTABLE_PREFIXES],file_count:rels.length,files,snapshot_sha256:snapshotHash(files)};
  writeJson(path.join(rr,RUN_ENGINE_SNAPSHOT_CONTRACT_FILE),contract);return contract;
}

export function verifyRunEngineSnapshotContract(ctx,runId,{engineRoot=runEngineRoot(ctx,runId)}={}){
  const p=path.join(runRoot(ctx,runId),RUN_ENGINE_SNAPSHOT_CONTRACT_FILE),contract=readJson(p,null);if(!contract)throw new Error(`RUN_ENGINE_SNAPSHOT_CONTRACT_MISSING: ${runId}`);
  if(String(contract.contract_type||'')!=='nime_run_engine_snapshot_v1')throw new Error(`RUN_ENGINE_SNAPSHOT_CONTRACT_INVALID: ${runId}`);
  const expected=contract.files&&typeof contract.files==='object'?contract.files:{},problems=[];
  for(const [rel,meta] of Object.entries(expected)){if(isMutableRunEngineRel(rel)){problems.push(`${rel}:mutable_path_in_contract`);continue;}const abs=path.join(engineRoot,rel);if(!fs.existsSync(abs)){problems.push(`${rel}:missing`);continue;}const st=fs.statSync(abs);if(!st.isFile()){problems.push(`${rel}:not_file`);continue;}if(Number(meta.bytes)!==st.size)problems.push(`${rel}:bytes_changed`);else if(String(meta.sha256)!==sha256File(abs))problems.push(`${rel}:hash_changed`);}
  const current=new Set(immutableRunEngineFiles(engineRoot)),known=new Set(Object.keys(expected).map(normRel));for(const rel of current)if(!known.has(rel))problems.push(`${rel}:unexpected_immutable_file`);for(const rel of known)if(!current.has(rel)&&!problems.some(x=>x.startsWith(`${rel}:`)))problems.push(`${rel}:missing`);
  const calculated=snapshotHash(expected);if(calculated!==String(contract.snapshot_sha256||''))problems.push('contract_snapshot_sha256_invalid');
  if(problems.length)throw new Error(`RUN_ENGINE_SNAPSHOT_MISMATCH: ${runId}: ${problems.slice(0,12).join(', ')}${problems.length>12?` (+${problems.length-12} more)`:''}`);
  return {ok:true,run_id:String(runId),snapshot_sha256:contract.snapshot_sha256,file_count:Object.keys(expected).length,source_kind:contract.source_kind||''};
}

export function writeRunExecutionInputsContract(ctx,runId,{engineRoot=runEngineRoot(ctx,runId),rels=[]}={}){
  const normalized=[...new Set((rels||[]).map(normRel).filter(Boolean))].sort();for(const rel of normalized)if(!isMutableRunEngineRel(rel))throw new Error(`RUN_EXECUTION_INPUT_NOT_RUNTIME_SCOPED: ${rel}`);
  const files=fileRows(engineRoot,normalized),contract={schema_version:'1.0',contract_type:'nime_run_execution_inputs_v1',run_id:String(runId),created_at:now(),file_count:normalized.length,files,inputs_sha256:snapshotHash(files)};writeJson(path.join(runRoot(ctx,runId),RUN_EXECUTION_INPUTS_CONTRACT_FILE),contract);return contract;
}

export function verifyRunExecutionInputsContract(ctx,runId,{engineRoot=runEngineRoot(ctx,runId),required=false}={}){
  const p=path.join(runRoot(ctx,runId),RUN_EXECUTION_INPUTS_CONTRACT_FILE),contract=readJson(p,null);if(!contract){if(required)throw new Error(`RUN_EXECUTION_INPUTS_CONTRACT_MISSING: ${runId}`);return {ok:true,missing:true,run_id:String(runId)};}
  if(String(contract.contract_type||'')!=='nime_run_execution_inputs_v1')throw new Error(`RUN_EXECUTION_INPUTS_CONTRACT_INVALID: ${runId}`);const problems=[];
  for(const [rel,meta] of Object.entries(contract.files||{})){const abs=path.join(engineRoot,rel);if(!fs.existsSync(abs)){problems.push(`${rel}:missing`);continue;}const st=fs.statSync(abs);if(!st.isFile()){problems.push(`${rel}:not_file`);continue;}if(Number(meta.bytes)!==st.size)problems.push(`${rel}:bytes_changed`);else if(String(meta.sha256)!==sha256File(abs))problems.push(`${rel}:hash_changed`);}
  if(snapshotHash(contract.files||{})!==String(contract.inputs_sha256||''))problems.push('contract_inputs_sha256_invalid');if(problems.length)throw new Error(`RUN_EXECUTION_INPUTS_MISMATCH: ${runId}: ${problems.slice(0,12).join(', ')}${problems.length>12?` (+${problems.length-12} more)`:''}`);return {ok:true,run_id:String(runId),inputs_sha256:contract.inputs_sha256,file_count:Object.keys(contract.files||{}).length};
}

export function ensureRunWorkspace(ctx,runId,{sourceEngineRoot=ctx.engineRoot}={}){
  const rr=runRoot(ctx,runId),er=runEngineRoot(ctx,runId),metaPath=path.join(rr,'RUN_WORKSPACE.json'),snapshotPath=path.join(rr,RUN_ENGINE_SNAPSHOT_CONTRACT_FILE);
  if(fs.existsSync(metaPath)&&fs.existsSync(er)){
    const meta=readJson(metaPath,{}),legacy=String(meta.engine_snapshot||'').includes('imported_legacy');
    if(!legacy&&meta.app_manifest_sha256&&ctx.appManifestSha256&&meta.app_manifest_sha256!==ctx.appManifestSha256)throw new Error(`RUN_ENGINE_CONTRACT_MISMATCH: ${runId} belongs to app manifest ${meta.app_manifest_sha256}, current app is ${ctx.appManifestSha256}. Resume with the compatible Namentum build.`);
    if(!fs.existsSync(snapshotPath))writeRunEngineSnapshotContract(ctx,runId,{engineRoot:er,sourceKind:legacy?'adopted_imported_legacy_snapshot':'adopted_existing_snapshot',sourceAppVersion:meta.app_version||'',sourceAppManifestSha256:meta.app_manifest_sha256||''});
    verifyRunEngineSnapshotContract(ctx,runId,{engineRoot:er});
    return {runRoot:rr,engineRoot:er,meta};
  }
  fs.mkdirSync(rr,{recursive:true});const stage=er+'.staging-'+process.pid;fs.rmSync(stage,{recursive:true,force:true});
  copyTree(sourceEngineRoot,stage);
  fs.renameSync(stage,er);
  const snapshot=writeRunEngineSnapshotContract(ctx,runId,{engineRoot:er,sourceKind:'current_app_copy',sourceAppVersion:ctx.appVersion,sourceAppManifestSha256:ctx.appManifestSha256});
  const meta={schema_version:'1.1',run_id:runId,created_at:now(),app_version:ctx.appVersion,app_manifest_sha256:ctx.appManifestSha256,node_version:ctx.nodeVersion,engine_snapshot:'complete_cumulative_copy',engine_snapshot_contract:RUN_ENGINE_SNAPSHOT_CONTRACT_FILE,engine_snapshot_sha256:snapshot.snapshot_sha256,source_engine_root:path.resolve(sourceEngineRoot)};
  writeJson(metaPath,meta);return {runRoot:rr,engineRoot:er,meta};
}

async function backupSqliteConsistent(src,dst){
  if(!fs.existsSync(src))return null;fs.mkdirSync(path.dirname(dst),{recursive:true});
  const db=new DatabaseSync(src,{readOnly:true});try{await sqliteBackup(db,dst);}finally{db.close();}
  const verify=new DatabaseSync(dst,{readOnly:true});try{const row=verify.prepare('PRAGMA integrity_check').get();const value=Object.values(row||{})[0];if(String(value).toLowerCase()!=='ok')throw new Error(`SQLite integrity_check failed: ${value}`);}finally{verify.close();}
  return {path:dst,sha256:sha256File(dst),bytes:fs.statSync(dst).size};
}

function fileManifest(root){const files={};if(!fs.existsSync(root))return files;const walk=(dir)=>{for(const n of fs.readdirSync(dir)){const p=path.join(dir,n),st=fs.statSync(p);if(st.isDirectory())walk(p);else files[path.relative(root,p).replaceAll('\\','/')]={sha256:sha256File(p),bytes:st.size};}};walk(root);return files;}

export async function createDataBackup(ctx,{reason='manual'}={}){
  ensureDataLayout(ctx);const id=`backup_${stamp()}_${crypto.randomBytes(3).toString('hex')}`,dest=path.join(ctx.backupsRoot,id),stage=dest+'.staging';fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage,{recursive:true});
  for(const [name,src] of [['projects',ctx.projectsRoot],['runs',ctx.runsRoot],['packs',ctx.packsRoot],['exports',ctx.exportsRoot],['studio',path.join(ctx.dataRoot,'studio')]])if(fs.existsSync(src))copyTree(src,path.join(stage,name));
  for(const [name,src] of [['settings.json',ctx.settingsPath],['projects_index.json',ctx.projectIndexPath],['current_run.json',ctx.currentRunPath],['app_status.json',ctx.statusPath],['newsletter_optins.json',path.join(ctx.dataRoot,'newsletter_optins.json')]])if(fs.existsSync(src))fs.copyFileSync(src,path.join(stage,name));
  const liveDb=path.join(ctx.universeRoot,'NIME_CURRENT.sqlite');const dbMeta=await backupSqliteConsistent(liveDb,path.join(stage,'universe','NIME_CURRENT.sqlite'));
  const manifest={schema_version:'1.0',backup_id:id,created_at:now(),reason,app_version:ctx.appVersion,app_manifest_sha256:ctx.appManifestSha256,data_schema_version:'1.0',sqlite:dbMeta,files:fileManifest(stage)};writeJson(path.join(stage,'BACKUP_MANIFEST.json'),manifest);fs.renameSync(stage,dest);return {...manifest,path:dest};
}

export async function rollbackDataBackup(ctx,backupId,{preserveCurrent=true}={}){
  if(!/^backup_[A-Za-z0-9_]+$/.test(String(backupId)))throw new Error('Invalid backup ID');
  ensureDataLayout(ctx);const src=path.join(ctx.backupsRoot,backupId);if(!fs.existsSync(path.join(src,'BACKUP_MANIFEST.json')))throw new Error(`Unknown backup ${backupId}`);
  const safety=preserveCurrent?await createDataBackup(ctx,{reason:`pre_rollback_${backupId}`}):null;
  writeJson(ctx.migrationJournalPath,{schema_version:'1.0',state:'ROLLBACK_STARTED',backup_id:backupId,safety_backup_id:safety?.backup_id||'',started_at:now()});
  const stage=path.join(ctx.stagingRoot,`rollback_${stamp()}_${process.pid}`);fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage,{recursive:true});copyTree(src,stage,{exclude:['BACKUP_MANIFEST.json']});
  for(const name of ['projects','runs','packs','exports']){const live=path.join(ctx.dataRoot,name),incoming=path.join(stage,name);if(fs.existsSync(incoming)){fs.rmSync(live,{recursive:true,force:true});fs.renameSync(incoming,live);}else fs.mkdirSync(live,{recursive:true});}
                                                                            
  if(fs.existsSync(path.join(stage,'studio'))){fs.rmSync(path.join(ctx.dataRoot,'studio'),{recursive:true,force:true});fs.renameSync(path.join(stage,'studio'),path.join(ctx.dataRoot,'studio'));}
  for(const name of ['settings.json','projects_index.json','current_run.json','app_status.json','newsletter_optins.json']){const incoming=path.join(stage,name),live=path.join(ctx.dataRoot,name);if(fs.existsSync(incoming)){fs.rmSync(live,{force:true});fs.renameSync(incoming,live);}else fs.rmSync(live,{force:true});}
  const incomingDb=path.join(stage,'universe','NIME_CURRENT.sqlite'),liveDb=path.join(ctx.universeRoot,'NIME_CURRENT.sqlite');if(fs.existsSync(incomingDb)){fs.mkdirSync(ctx.universeRoot,{recursive:true});fs.rmSync(liveDb,{force:true});fs.renameSync(incomingDb,liveDb);}
  fs.rmSync(stage,{recursive:true,force:true});writeJson(ctx.migrationJournalPath,{schema_version:'1.0',state:'ROLLBACK_COMPLETE',backup_id:backupId,safety_backup_id:safety?.backup_id||'',completed_at:now()});updateDataSettings(ctx,{last_rollback_backup_id:backupId});return {ok:true,backup_id:backupId,safety_backup_id:safety?.backup_id||''};
}

export function listDataBackups(ctx){
  ensureDataLayout(ctx);
  const out=[];
  for(const name of fs.readdirSync(ctx.backupsRoot,{withFileTypes:true})){
    if(!name.isDirectory())continue;
    const manifest=readJson(path.join(ctx.backupsRoot,name.name,'BACKUP_MANIFEST.json'),null);
    if(manifest)out.push({backup_id:manifest.backup_id||name.name,created_at:manifest.created_at||'',reason:manifest.reason||'',app_version:manifest.app_version||'',path:path.join(ctx.backupsRoot,name.name)});
  }
  return out.sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
}

export function lifecycleState(ctx,{recovery=null}={}){
  ensureDataLayout(ctx);
  return {
    schema_version:'1.0',
    app_version:ctx.appVersion,
    app_manifest_sha256:ctx.appManifestSha256,
    node_version:ctx.nodeVersion,
    data_root:ctx.dataRoot,
    data_schema_version:'1.0',
    settings:readJson(ctx.settingsPath,{}),
    migration_journal:readJson(ctx.migrationJournalPath,null),
    backups:listDataBackups(ctx),
    recovery:recovery||{recovered:false}
  };
}

export async function recoverInterruptedLifecycle(ctx){
  ensureDataLayout(ctx);
  const journal=readJson(ctx.migrationJournalPath,null);
  if(!journal||!String(journal.state||'').endsWith('_STARTED'))return {recovered:false};
  let restoreId='';
  if(journal.state==='ROLLBACK_STARTED')restoreId=String(journal.safety_backup_id||journal.backup_id||'');
  else restoreId=String(journal.backup_id||'');
  if(!restoreId||!fs.existsSync(path.join(ctx.backupsRoot,restoreId,'BACKUP_MANIFEST.json'))){
    throw new Error(`NAMENTUM_LIFECYCLE_RECOVERY_REQUIRED: interrupted ${journal.state} has no usable backup. Data was not reset. Inspect ${ctx.migrationJournalPath}.`);
  }
  await rollbackDataBackup(ctx,restoreId,{preserveCurrent:false});
  writeJson(ctx.migrationJournalPath,{schema_version:'1.0',state:'AUTO_RECOVERY_COMPLETE',recovered_from_state:journal.state,restored_backup_id:restoreId,recovered_at:now()});
  updateDataSettings(ctx,{last_auto_recovery:{from_state:journal.state,backup_id:restoreId,recovered_at:now()}});
  return {recovered:true,from_state:journal.state,backup_id:restoreId};
}

function detectLegacyUniverse(oldRoot){const candidates=[path.join(oldRoot,'engine','data','universe','NIME_CURRENT.sqlite'),path.join(oldRoot,'data','universe','NIME_CURRENT.sqlite')];return candidates.find(fs.existsSync);}
function detectVersion(oldRoot){return readJson(path.join(oldRoot,'VERSION.json'),{});}

export async function importExistingNimeFolder(ctx,sourceRoot){
  ensureDataLayout(ctx);sourceRoot=path.resolve(String(sourceRoot||''));if(!sourceRoot||!fs.existsSync(sourceRoot))throw new Error('Import folder does not exist.');
  if(path.resolve(sourceRoot)===path.resolve(ctx.appRoot))throw new Error('Choose the previous Namentum folder, not the current application folder.');
  const oldVersion=detectVersion(sourceRoot);if(!oldVersion?.version||!fs.existsSync(path.join(sourceRoot,'engine')))throw new Error('Selected folder is not a recognizable Namentum installation.');
  const backup=await createDataBackup(ctx,{reason:`before_import_${oldVersion.version}`});
  const importId=`import_${String(oldVersion.version).replace(/[^0-9A-Za-z._-]/g,'_')}_${stamp()}`,stage=path.join(ctx.stagingRoot,importId);fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage,{recursive:true});
  writeJson(ctx.migrationJournalPath,{schema_version:'1.0',state:'IMPORT_STARTED',import_id:importId,source_root:sourceRoot,backup_id:backup.backup_id,started_at:now()});
  const oldState=path.join(sourceRoot,'state');
  if(fs.existsSync(path.join(oldState,'projects')))copyTree(path.join(oldState,'projects'),path.join(stage,'projects'));
  for(const n of ['projects_index.json','current_run.json','app_status.json','newsletter_optins.json'])if(fs.existsSync(path.join(oldState,n)))fs.copyFileSync(path.join(oldState,n),path.join(stage,n));
  if(fs.existsSync(path.join(sourceRoot,'exports')))copyTree(path.join(sourceRoot,'exports'),path.join(stage,'exports'));
  const oldDb=detectLegacyUniverse(sourceRoot);if(oldDb)await backupSqliteConsistent(oldDb,path.join(stage,'universe','NIME_CURRENT.sqlite'));
                                                                                                                      
  const legacyManifest=fs.existsSync(path.join(sourceRoot,'STATIC_MANIFEST_SHA256.txt'))?sha256File(path.join(sourceRoot,'STATIC_MANIFEST_SHA256.txt')):'no_manifest';
  const legacyId=`${oldVersion.version}_${legacyManifest.slice(0,12)}`;const legacyDest=path.join(ctx.packsRoot,'legacy-app-engines',legacyId);
  if(!fs.existsSync(legacyDest)){fs.mkdirSync(path.dirname(legacyDest),{recursive:true});copyTree(path.join(sourceRoot,'engine'),path.join(legacyDest,'engine'));writeJson(path.join(legacyDest,'LEGACY_ENGINE.json'),{schema_version:'1.0',version:oldVersion.version,label:oldVersion.label||'',manifest_sha256:legacyManifest,source_root:sourceRoot,imported_at:now(),purpose:'compatible replay/resume evidence; original source folder retained'});}
                                            
  const stagedProjects=path.join(stage,'projects');if(fs.existsSync(stagedProjects))for(const n of fs.readdirSync(stagedProjects)){if(n.endsWith('.json'))JSON.parse(fs.readFileSync(path.join(stagedProjects,n),'utf8'));}
                                                                                                           
  if(fs.existsSync(stagedProjects)){fs.mkdirSync(ctx.projectsRoot,{recursive:true});for(const n of fs.readdirSync(stagedProjects))fs.copyFileSync(path.join(stagedProjects,n),path.join(ctx.projectsRoot,n));}
  const idx=path.join(stage,'projects_index.json');if(fs.existsSync(idx))fs.copyFileSync(idx,ctx.projectIndexPath);
  for(const n of ['app_status.json','newsletter_optins.json']){const src=path.join(stage,n);if(fs.existsSync(src))fs.copyFileSync(src,path.join(ctx.dataRoot,n));}
  const oldExports=path.join(stage,'exports');if(fs.existsSync(oldExports)){fs.mkdirSync(ctx.exportsRoot,{recursive:true});for(const n of fs.readdirSync(oldExports)){const s=path.join(oldExports,n),d=path.join(ctx.exportsRoot,n);if(fs.statSync(s).isDirectory())copyTree(s,d);else fs.copyFileSync(s,d);}}
  const stagedDb=path.join(stage,'universe','NIME_CURRENT.sqlite');if(fs.existsSync(stagedDb)){fs.mkdirSync(ctx.universeRoot,{recursive:true});const target=path.join(ctx.universeRoot,'NIME_CURRENT.sqlite');if(!fs.existsSync(target))fs.copyFileSync(stagedDb,target);}
  const oldRun=readJson(path.join(stage,'current_run.json'),null);if(oldRun?.run_id){
    const rr=runRoot(ctx,oldRun.run_id),er=path.join(rr,'engine');if(!fs.existsSync(rr)){fs.mkdirSync(rr,{recursive:true});copyTree(path.join(sourceRoot,'engine'),er);const snapshot=writeRunEngineSnapshotContract(ctx,oldRun.run_id,{engineRoot:er,sourceKind:'imported_legacy_complete_copy',sourceAppVersion:String(oldVersion.version),sourceAppManifestSha256:legacyManifest});writeJson(path.join(rr,'RUN_WORKSPACE.json'),{schema_version:'1.1',run_id:oldRun.run_id,created_at:now(),app_version:String(oldVersion.version),app_manifest_sha256:legacyManifest,node_version:'unknown_imported',engine_snapshot:'imported_legacy_complete_copy',engine_snapshot_contract:RUN_ENGINE_SNAPSHOT_CONTRACT_FILE,engine_snapshot_sha256:snapshot.snapshot_sha256,source_engine_root:path.join(sourceRoot,'engine')});
      const inputs=[oldRun.config_rel,oldRun.project_profile_rel].map(normRel).filter(rel=>rel&&fs.existsSync(path.join(er,rel))&&isMutableRunEngineRel(rel));if(inputs.length)writeRunExecutionInputsContract(ctx,oldRun.run_id,{engineRoot:er,rels:inputs});}
    else if(!fs.existsSync(path.join(rr,RUN_ENGINE_SNAPSHOT_CONTRACT_FILE)))writeRunEngineSnapshotContract(ctx,oldRun.run_id,{engineRoot:er,sourceKind:'adopted_imported_legacy_snapshot',sourceAppVersion:String(oldVersion.version),sourceAppManifestSha256:legacyManifest});
    writeJson(ctx.currentRunPath,{...oldRun,run_root:rr,engine_root:er,imported_from_version:String(oldVersion.version)});
  }
  fs.rmSync(stage,{recursive:true,force:true});writeJson(ctx.migrationJournalPath,{schema_version:'1.0',state:'IMPORT_COMPLETE',import_id:importId,source_root:sourceRoot,backup_id:backup.backup_id,legacy_engine_id:legacyId,completed_at:now()});updateDataSettings(ctx,{last_import:{source_root:sourceRoot,version:String(oldVersion.version),imported_at:now(),legacy_engine_id:legacyId}});return {ok:true,import_id:importId,source_version:String(oldVersion.version),backup_id:backup.backup_id,legacy_engine_id:legacyId,source_untouched:true};
}
