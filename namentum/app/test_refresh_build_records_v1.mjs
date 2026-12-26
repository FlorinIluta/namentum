                                                                                                                                        
                                                                   
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {refreshBuildRecordsV1, staticManifestTextV1, listNimeFilesV1, REFRESH_POLICY} from './refresh_build_records_v1.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), TOOL = path.join(HERE, 'refresh_build_records_v1.mjs');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
let passed = 0, failed = 0;
                                                                                                                                         
const imp = (names, from) => 'imp' + 'ort {' + names + '} fr' + "om '" + from + "';\n", rel = n => './' + n + '.mjs';
const ok = (name, fn) => { try { fn(); passed++; console.log(`ok - ${name}`); } catch (e) { failed++; console.log(`not ok - ${name}\n  ${e.stack || e}`); } };

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nime refresh ')), nime = path.join(root, 'nime'), w = (rel, s) => { fs.mkdirSync(path.dirname(path.join(nime, rel)), {recursive: true}); fs.writeFileSync(path.join(nime, rel), s); };
  w('engine/src/lib/a.mjs', imp('b', rel('b')) + 'export const a = () => b + 1;\n');
  w('engine/src/lib/b.mjs', 'export const b = 1;\n');
  w('engine/src/lib/unrelated.mjs', 'export const u = 0;\n');
  w('engine/outputs/.gitkeep', ''); w('engine/state/.gitkeep', '');
  w('app/refresh_build_records_v1.mjs', fs.readFileSync(TOOL));
  const rec = {schema: 'nime.product_preflight.v1', private_build_commit: 'f'.repeat(40), replaced: {'src/test_a.mjs': {test_sha256: '0'.repeat(64), modules: {'src/lib/a.mjs': sha(fs.readFileSync(path.join(nime, 'engine/src/lib/a.mjs'))), 'src/lib/b.mjs': sha(fs.readFileSync(path.join(nime, 'engine/src/lib/b.mjs')))}}}};
  w('engine/configs/PRODUCT_PREFLIGHT_V1.json', JSON.stringify(rec, null, 1) + '\n');
  fs.writeFileSync(path.join(nime, 'STATIC_MANIFEST_SHA256.txt'), staticManifestTextV1(nime));
  return {root, nime, rec: () => JSON.parse(fs.readFileSync(path.join(nime, 'engine/configs/PRODUCT_PREFLIGHT_V1.json'), 'utf8'))};
}
const cli = (nime, ...args) => spawnSync(process.execPath, [path.join(nime, 'app', 'refresh_build_records_v1.mjs'), ...args], {encoding: 'utf8'});
                                                                                                                                             
const runtimeAccepts = (nime, rec) => Object.values(rec.replaced).every(r => Object.keys(r.modules).length && Object.entries(r.modules).every(([m, h]) => { try { return sha(fs.readFileSync(path.join(nime, 'engine', m))) === h; } catch { return false; } }));

ok('a pristine copy is current; --check exits 0 and writes nothing', () => {
  const f = fixture(), before = fs.readFileSync(path.join(f.nime, 'engine/configs/PRODUCT_PREFLIGHT_V1.json'));
  const r = refreshBuildRecordsV1(f.nime, {write: false}); assert.equal(r.ok, true); assert.equal(r.record_stale, false); assert.equal(r.manifest_stale, false);
  const c = cli(f.nime, '--check'); assert.equal(c.status, 0, c.stdout + c.stderr); assert.match(c.stdout, /current/);
  assert.deepEqual(fs.readFileSync(path.join(f.nime, 'engine/configs/PRODUCT_PREFLIGHT_V1.json')), before);
});

ok('a changed module is refused by the runtime check, reported by --check (exit 1), and accepted after the refresh', () => {
  const f = fixture(); fs.appendFileSync(path.join(f.nime, 'engine/src/lib/b.mjs'), 'export const probe = 2;\n');
  assert.equal(runtimeAccepts(f.nime, f.rec()), false);
  const c = cli(f.nime, '--check'); assert.equal(c.status, 1); assert.match(c.stdout, /changed: engine\/src\/lib\/b\.mjs/); assert.match(c.stdout, /Out of date/);
  const w = cli(f.nime); assert.equal(w.status, 0, w.stderr); assert.match(w.stdout, /Refreshed/); assert.match(w.stdout, /not run/);
  const rec = f.rec(); assert.equal(runtimeAccepts(f.nime, rec), true);
  assert.equal(rec.local_refreshes.length, 1); assert.equal(rec.local_refreshes[0].policy, REFRESH_POLICY);
  assert.deepEqual(rec.local_refreshes[0].module_changes.map(x => [x.module, x.change]), [['src/lib/b.mjs', 'changed']]);
  assert.match(rec.local_refreshes[0].note, /not run/); assert.equal(rec.private_build_commit, 'f'.repeat(40));
  assert.equal(fs.readFileSync(path.join(f.nime, 'STATIC_MANIFEST_SHA256.txt'), 'utf8'), staticManifestTextV1(f.nime));
  assert.equal(cli(f.nime, '--check').status, 0);
});

ok('a module newly imported by a recorded module is added to the record; an unrelated module is not', () => {
  const f = fixture(); fs.writeFileSync(path.join(f.nime, 'engine/src/lib/c.mjs'), 'export const c = 3;\n');
  fs.writeFileSync(path.join(f.nime, 'engine/src/lib/a.mjs'), imp('b', rel('b')) + imp('c', rel('c')) + 'export const a = () => b + c;\n');
  const r = refreshBuildRecordsV1(f.nime); assert.equal(r.written, true);
  const mods = Object.keys(f.rec().replaced['src/test_a.mjs'].modules).sort(); assert.deepEqual(mods, ['src/lib/a.mjs', 'src/lib/b.mjs', 'src/lib/c.mjs']);
  assert.deepEqual(r.module_changes.map(x => x.change).sort(), ['added (new import)', 'changed']);
});

ok('refuses, writing nothing, where the replaced self-test can run or no record exists', () => {
  const f = fixture(); fs.writeFileSync(path.join(f.nime, 'engine/src/test_a.mjs'), '// a runnable self-test\n'); fs.appendFileSync(path.join(f.nime, 'engine/src/lib/b.mjs'), '// changed\n');
  const before = fs.readFileSync(path.join(f.nime, 'engine/configs/PRODUCT_PREFLIGHT_V1.json')), man = fs.readFileSync(path.join(f.nime, 'STATIC_MANIFEST_SHA256.txt'));
  const r = refreshBuildRecordsV1(f.nime); assert.equal(r.ok, false); assert.equal(r.code, 'self_tests_present');
  const c = cli(f.nime); assert.equal(c.status, 2); assert.match(c.stderr, /Run them instead/);
  assert.deepEqual(fs.readFileSync(path.join(f.nime, 'engine/configs/PRODUCT_PREFLIGHT_V1.json')), before); assert.deepEqual(fs.readFileSync(path.join(f.nime, 'STATIC_MANIFEST_SHA256.txt')), man);
  const g = fixture(); fs.rmSync(path.join(g.nime, 'engine/configs/PRODUCT_PREFLIGHT_V1.json')); const m2 = fs.readFileSync(path.join(g.nime, 'STATIC_MANIFEST_SHA256.txt'));
  assert.equal(refreshBuildRecordsV1(g.nime).code, 'no_record'); assert.equal(cli(g.nime).status, 2); assert.deepEqual(fs.readFileSync(path.join(g.nime, 'STATIC_MANIFEST_SHA256.txt')), m2);
});

ok('unified Studio refreshes its manifest without a retired preflight record',()=>{
  const f=fixture();fs.rmSync(path.join(f.nime,'engine/configs/PRODUCT_PREFLIGHT_V1.json'));fs.writeFileSync(path.join(f.nime,'VERSION.json'),JSON.stringify({studio_revision:'C6E unified Studio'}));
  const r=refreshBuildRecordsV1(f.nime);assert.equal(r.ok,true);assert.equal(r.written,true);assert.equal(refreshBuildRecordsV1(f.nime,{write:false}).manifest_stale,false);
});

ok('the manifest lists the copy like the package builder (sorted, itself and run outputs left out)', () => {
  const f = fixture(); fs.writeFileSync(path.join(f.nime, 'engine/outputs/run.csv'), 'x\n'); fs.mkdirSync(path.join(f.nime, '.git')); fs.writeFileSync(path.join(f.nime, '.git/HEAD'), 'ref\n');
  const l = listNimeFilesV1(f.nime); assert.deepEqual(l, [...l].sort()); assert.ok(!l.includes('STATIC_MANIFEST_SHA256.txt')); assert.ok(!l.some(x => x.startsWith('engine/outputs/run') || x.startsWith('.git/')));
  assert.ok(l.includes('engine/outputs/.gitkeep') && l.includes('engine/state/.gitkeep') && l.includes('engine/configs/PRODUCT_PREFLIGHT_V1.json'));
  for (const line of staticManifestTextV1(f.nime).trim().split('\n')) assert.match(line, /^[0-9a-f]{64} {2}\S/);
});

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
