#!/usr/bin/env node
                                                                                       
                                                                                                                                       
                                                                       
                                                                                                                                   
                                                                                                                             
                                                             
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createStudioV1} from './studio_local_v1.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok   ' + n); } catch (e) { fail++; console.log('FAIL ' + n + ': ' + String(e?.message || e)); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion'); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nime-studio-c6l-'));
const stub = {async generate(a) { return {seed: 1, board_sha256: 'x', timings_ms: {total_ms: 1}, notes: [], board: Array.from({length: 10}, (_, i) => `Forma${a.page}x${i}`).map(n => ({name: n, key: n.toLowerCase(), mechanism: 'formation', sources: [], warnings: []})), territory_section: []}; }};
const S = createStudioV1({dataRoot: dir, client: stub, env: {NIME_RDAP_MOCK: 'unknown'}, liveScreening: false, screeningOverride: []});
const reports = () => fs.existsSync(path.join(dir, 'studio', 'reports')) ? fs.readdirSync(path.join(dir, 'studio', 'reports')).sort() : [];
try {
  let A, Bp;
  await t('1 delete removes the project and every report saved for it', async () => {
    A = await S.createProject({brief: 'a bakery that takes pre-orders'}); Bp = await S.createProject({brief: 'bicycle repair by appointment'});
    S.report(A.id); S.report(A.id); S.report(Bp.id);
    ok(reports().filter(f => f.startsWith(A.id + '_')).length >= 2, `reports of A: ${reports().join(', ')}`);
    const r = S.deleteProject(A.id); ok(r.ok && r.reports_deleted >= 2, JSON.stringify(r));
    ok(!fs.existsSync(path.join(dir, 'studio', 'projects', `${A.id}.json`)), 'project file gone');
    ok(!reports().some(f => f.startsWith(A.id + '_')), `no report of A left: ${reports().join(', ')}`);
    ok(!fs.readdirSync(path.join(dir, 'studio', 'reports')).some(f => fs.readFileSync(path.join(dir, 'studio', 'reports', f), 'utf8').includes('pre-orders')), 'the deleted brief is nowhere in the reports folder');
  });
  await t('2 other projects keep their reports; bad ids are refused', async () => {
    ok(reports().some(f => f.startsWith(Bp.id + '_')), 'B report kept'); ok(S.listProjects().length === 1, 'one project left');
    for (const bad of ['../../etc', 'p_zz', `${Bp.id}/..`, '']) { let e = null; try { S.deleteProject(bad); } catch (x) { e = x; } ok(e?.http === 404 && e?.code === 'not_found', `refused ${bad}: ${e?.http}`); }
    ok(reports().some(f => f.startsWith(Bp.id + '_')), 'B report still kept');
  });
  await t('3 the Studio page offers Delete with a confirmation and calls DELETE', async () => {
    const html = fs.readFileSync(path.join(HERE, '..', 'app', 'studio.html'), 'utf8');
    ok(/data-del="\$\{esc\(p\.id\)\}"/.test(html), 'a Delete button per project'); ok(/confirmBox\('Delete this project\?',[^;]*and its saved reports will be deleted/.test(html), 'a confirmation (C6W: an in-page dialog)'); ok(/method:'DELETE'/.test(html), 'DELETE request');
  });
  await t('4 the local server routes DELETE /api/studio/projects/<id> to the Studio service', async () => {
    const src = fs.readFileSync(path.join(HERE, '..', 'app', 'server.mjs'), 'utf8'); ok(/P==='DELETE'&&!act\)\{send\(200,studio\.deleteProject\(id\)\)/.test(src), 'route');
  });
} finally { fs.rmSync(dir, {recursive: true, force: true}); }
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
