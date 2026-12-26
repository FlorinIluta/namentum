import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

export const NIME_DATA_SCHEMA_VERSION='1.0';
export const NIME_DATA_MIN_READER='1.0';
export const NIME_DATA_MIN_WRITER='1.0';

function sha256File(p){return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');}
function readJson(p,fallback={}){try{return JSON.parse(fs.readFileSync(p,'utf8'))}catch{return fallback}}

                                                                                                                                               
                                                                                                                
export const DATA_FOLDER='Namentum',OLD_DATA_FOLDER='NIME';
const isFolder=p=>{try{return fs.statSync(p).isDirectory();}catch{return false;}};
export function defaultDataRoot(env=process.env,{platform=process.platform,homedir=os.homedir()}={}){
  const set=env.NAMENTUM_DATA_ROOT||env.NIME_DATA_ROOT;if(set)return path.resolve(set);
  const base=platform==='win32'?(env.LOCALAPPDATA||homedir):(env.XDG_DATA_HOME||path.join(homedir,'.local','share'));
  const now=path.join(base,DATA_FOLDER),old=path.join(base,OLD_DATA_FOLDER);
  return !isFolder(now)&&isFolder(old)?old:now;
}

export function createPathContext({appRoot,dataRoot}={}){
  appRoot=path.resolve(appRoot||path.resolve('.'));
  dataRoot=path.resolve(dataRoot||defaultDataRoot());
  const version=readJson(path.join(appRoot,'VERSION.json'),{});
  const manifestPath=path.join(appRoot,'STATIC_MANIFEST_SHA256.txt');
  const manifestSha256=fs.existsSync(manifestPath)?sha256File(manifestPath):'';
  return {
    schema_version:'1.0',
    appRoot,
    engineRoot:path.join(appRoot,'engine'),
    dataRoot,
    projectsRoot:path.join(dataRoot,'projects'),
    proposalsRoot:path.join(dataRoot,'proposals'),
    runsRoot:path.join(dataRoot,'runs'),
    universeRoot:path.join(dataRoot,'universe'),
    packsRoot:path.join(dataRoot,'packs'),
    backupsRoot:path.join(dataRoot,'backups'),
    logsRoot:path.join(dataRoot,'logs'),
    exportsRoot:path.join(dataRoot,'exports'),
    stagingRoot:path.join(dataRoot,'staging'),
    settingsPath:path.join(dataRoot,'settings.json'),
    currentRunPath:path.join(dataRoot,'current_run.json'),
    statusPath:path.join(dataRoot,'app_status.json'),
    projectIndexPath:path.join(dataRoot,'projects_index.json'),
    lockPath:path.join(dataRoot,'.nime-writer.lock'),
    migrationJournalPath:path.join(dataRoot,'migration_journal.json'),
    appVersion:String(version.version||'unknown'),
    appLabel:String(version.label||''),
    appManifestSha256:manifestSha256,
    nodeVersion:process.versions.node
  };
}

export function ensureDataLayout(ctx){
  for(const p of [ctx.dataRoot,ctx.projectsRoot,ctx.proposalsRoot,ctx.runsRoot,ctx.universeRoot,ctx.packsRoot,ctx.backupsRoot,ctx.logsRoot,ctx.exportsRoot,ctx.stagingRoot])fs.mkdirSync(p,{recursive:true});
  const current=readJson(ctx.settingsPath,null);
  if(current){
    const schema=String(current.data_schema_version||'0');
    if(schema!==NIME_DATA_SCHEMA_VERSION)throw new Error(`NAMENTUM_DATA_SCHEMA_UNSUPPORTED: found ${schema}, this build writes ${NIME_DATA_SCHEMA_VERSION}. Use a compatible Namentum version or migration.`);
    const minWriter=String(current.minimum_writer_version||NIME_DATA_MIN_WRITER);
    if(minWriter!==NIME_DATA_MIN_WRITER)throw new Error(`NAMENTUM_DATA_WRITER_INCOMPATIBLE: data requires writer ${minWriter}, this build supports ${NIME_DATA_MIN_WRITER}.`);
    if(String(current.last_opened_app_version||'')!==String(ctx.appVersion||'')){
      const next={...current,last_opened_app_version:ctx.appVersion,last_opened_at:new Date().toISOString()};
      const tmp=ctx.settingsPath+'.tmp';fs.writeFileSync(tmp,JSON.stringify(next,null,2)+'\n');fs.renameSync(tmp,ctx.settingsPath);return next;
    }
    return current;
  }
  const settings={
    schema_version:'1.0',
    data_schema_version:NIME_DATA_SCHEMA_VERSION,
    minimum_reader_version:NIME_DATA_MIN_READER,
    minimum_writer_version:NIME_DATA_MIN_WRITER,
    created_at:new Date().toISOString(),
    last_opened_app_version:ctx.appVersion,
    data_root:ctx.dataRoot
  };
  const tmp=ctx.settingsPath+'.tmp';fs.writeFileSync(tmp,JSON.stringify(settings,null,2)+'\n');fs.renameSync(tmp,ctx.settingsPath);return settings;
}

export function updateDataSettings(ctx,patch={}){
  const cur=ensureDataLayout(ctx);const next={...cur,...patch,data_schema_version:NIME_DATA_SCHEMA_VERSION,last_opened_app_version:ctx.appVersion,updated_at:new Date().toISOString()};
  const tmp=ctx.settingsPath+'.tmp';fs.writeFileSync(tmp,JSON.stringify(next,null,2)+'\n');fs.renameSync(tmp,ctx.settingsPath);return next;
}

export function runRoot(ctx,runId){return path.join(ctx.runsRoot,String(runId));}
export function runEngineRoot(ctx,runId){return path.join(runRoot(ctx,runId),'engine');}
