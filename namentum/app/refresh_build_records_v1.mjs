#!/usr/bin/env node
                                                                                                                             
  
                                                
                                                                                                                                             
                                                                                                                                        
                                                                               
                                                                                                                                     
                                                                                                                                              
                                                                                                                                             
                                                                                                                
                                                                                                                               
                                                                                                   
                                                                                                           
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

export const REFRESH_POLICY = 'NIME_C6V_BUILD_RECORD_REFRESH_V1';
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const importRe = /(?:import\s+(?:[^'"]*?\s+from\s+)?|export\s+[^'"]*?\s+from\s+|import\()\s*['"](\.[^'"]+)['"]/g;
const SKIP_DIR = new Set(['node_modules', '.git']);

export function listNimeFilesV1(nime) {
  const out = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
      const p = path.join(dir, e.name), rel = path.relative(nime, p).replaceAll('\\', '/');
      if (e.isDirectory()) { if (!SKIP_DIR.has(e.name)) walk(p); continue; }
      if (rel === 'STATIC_MANIFEST_SHA256.txt') continue;
      if (/^engine\/(outputs|state)\//.test(rel) && !rel.endsWith('/.gitkeep')) continue;
      out.push(rel);
    }
  })(nime);
  return out.sort();
}

export function staticManifestTextV1(nime) {
  return listNimeFilesV1(nime).map(f => `${sha(fs.readFileSync(path.join(nime, f)))}  ${f}`).join('\n') + '\n';
}

function moduleClosure(engine, start) {
  const seen = new Set(), stack = [...start];
  while (stack.length) {
    const r = stack.pop(); if (seen.has(r)) continue;
    const p = path.join(engine, r); if (!fs.existsSync(p)) continue; seen.add(r);
    for (const m of fs.readFileSync(p, 'utf8').matchAll(importRe)) { const t = path.posix.normalize(path.posix.join(path.posix.dirname(r), m[1])); if (!t.startsWith('..')) stack.push(t); }
  }
  return [...seen].filter(r => !/(^|\/)test_/.test(r)).sort();
}

export function refreshBuildRecordsV1(nime, {write = true, now = new Date().toISOString()} = {}) {
  const engine = path.join(nime, 'engine'), recPath = path.join(engine, 'configs', 'PRODUCT_PREFLIGHT_V1.json');
  if (!fs.existsSync(recPath)) {
    const vpath=path.join(nime,'VERSION.json'), v=fs.existsSync(vpath)?JSON.parse(fs.readFileSync(vpath,'utf8')):{};
    if(v.studio_revision!=='C6E unified Studio') return {ok:false,code:'no_record',message:'This is not a unified Studio package and has no historical verification record. Nothing was changed.'};
    const target=path.join(nime,'STATIC_MANIFEST_SHA256.txt'), fresh=staticManifestTextV1(nime), stale=!fs.existsSync(target)||fs.readFileSync(target,'utf8')!==fresh;
    if(write&&stale)fs.writeFileSync(target,fresh);
    return {ok:true,policy:REFRESH_POLICY,record_stale:false,manifest_stale:stale,module_changes:[],written:write&&stale};
  }
  const raw = fs.readFileSync(recPath), rec = JSON.parse(raw.toString('utf8'));
  const tests = Object.keys(rec.replaced || {});
  if (!tests.length) return {ok: false, code: 'empty_record', message: 'The verification record lists no replaced self-test. Nothing was changed.'};
  const runnable = tests.filter(t => fs.existsSync(path.join(engine, t)));
  if (runnable.length) return {ok: false, code: 'self_tests_present', message: `This tree contains the self-test(s) the record replaces (${runnable.join(', ')}). Run them instead of refreshing the record; remove the record if the tree should run them. Nothing was changed.`};
  const changes = [];
  for (const t of tests) {
    const old = rec.replaced[t].modules || {}, closure = moduleClosure(engine, Object.keys(old)), fresh = {};
    for (const m of closure) fresh[m] = sha(fs.readFileSync(path.join(engine, m)));
    for (const m of Object.keys(old)) if (!(m in fresh)) changes.push({test: t, module: m, change: 'removed (no longer on disk)'});
    for (const [m, h] of Object.entries(fresh)) if (!(m in old)) changes.push({test: t, module: m, change: 'added (new import)'}); else if (old[m] !== h) changes.push({test: t, module: m, change: 'changed'});
    rec.replaced[t].modules = fresh;
  }
  const manPath = path.join(nime, 'STATIC_MANIFEST_SHA256.txt'), manOld = fs.existsSync(manPath) ? fs.readFileSync(manPath, 'utf8') : '', manNew = staticManifestTextV1(nime);
  const manifestStale = manOld !== manNew, recordStale = changes.length > 0;
  const result = {ok: true, policy: REFRESH_POLICY, record_stale: recordStale, manifest_stale: manifestStale, module_changes: changes, written: false};
  if (!write || (!recordStale && !manifestStale)) return result;
  if (recordStale) {
    const prev = Array.isArray(rec.local_refreshes) ? rec.local_refreshes : [];
    rec.local_refreshes = [...prev, {policy: REFRESH_POLICY, at: now, previous_record_sha256: sha(raw), module_changes: changes,
      note: 'Refreshed in a modified copy. The recorded modules now match this copy, not the build the record came with. The self-tests this record replaces were not run on the changed modules; every other Advanced self-test still runs before each search.'}];
    fs.writeFileSync(recPath, JSON.stringify(rec, null, 1) + '\n');
  }
  fs.writeFileSync(manPath, staticManifestTextV1(nime));
  result.written = true;
  return result;
}

const real = p => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2), check = args.includes('--check');
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node ' + path.basename(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')) + '/app/refresh_build_records_v1.mjs [--check]\nRefreshes engine/configs/PRODUCT_PREFLIGHT_V1.json and STATIC_MANIFEST_SHA256.txt after you change Namentum\'s code, so a modified copy runs. --check reports without writing (exit 1 when a record is out of date). See docs/MODIFYING.md.');
    process.exit(0);
  }
  const nime = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), r = refreshBuildRecordsV1(nime, {write: !check});
  if (!r.ok) { console.error(r.message); process.exit(2); }
  for (const c of r.module_changes) console.log(`${c.change}: engine/${c.module} (verified for ${c.test})`);
  if (!r.record_stale && !r.manifest_stale) { console.log('Build records are current: nothing to refresh.'); process.exit(0); }
  if (check) { console.log(`Out of date: ${[r.record_stale && 'the Advanced verification record', r.manifest_stale && 'STATIC_MANIFEST_SHA256.txt'].filter(Boolean).join(' and ')}. Run without --check to refresh.`); process.exit(1); }
  console.log(`Refreshed: ${[r.record_stale && `engine/configs/PRODUCT_PREFLIGHT_V1.json (${r.module_changes.length} module change(s))`, 'STATIC_MANIFEST_SHA256.txt'].filter(Boolean).join(', ')}.`);
  if (r.record_stale) console.log('Note: the replaced self-tests were not run on your changed modules. Run the shipped tests (docs/MODIFYING.md), and mark your copy as modified if you share it (AGPL-3.0 section 5).');
}
