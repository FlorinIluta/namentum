#!/usr/bin/env node
                                                                                                                                                   
                                                                                                                                    
                                                                                                                                 
                                                             
                                                                                                             
                                             
                                    
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), WIN = process.platform === 'win32', START = WIN ? 'Start Namentum.cmd' : process.platform === 'darwin' ? 'Start Namentum.command' : 'start-namentum.sh';
const SRC = fs.existsSync(path.join(APP, '..', START)) ? path.join(APP, '..') : path.join(APP, 'docs', 'public', 'start');                                    
let pass = 0, fail = 0; const t = async (n, f) => { const t0 = Date.now(); try { await f(); pass++; console.log(`ok   ${n} (${((Date.now() - t0) / 1000).toFixed(1)} s)`); } catch (e) { fail++; console.log('FAIL ' + n + ': ' + String(e?.message || e)); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion'); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'Namentum start test ')), data = path.join(T, 'data'), port = await new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const env = {...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(NIME_|NAMENTUM_)/.test(k))), PATH: [path.dirname(process.execPath), process.env.PATH].join(path.delimiter), NAMENTUM_DATA_ROOT: data, NAMENTUM_PORT: String(port), NAMENTUM_OPEN_BROWSER: '0', NAMENTUM_RDAP_MOCK: '1'};
const PRIVATE = /[\\/](docs|desktop|service|history)$/;                                                                                         
function pkg(name, old = false) {
  const d = path.join(T, name), app = path.join(d, 'namentum'); fs.mkdirSync(d); for (const f of process.platform === 'darwin' ? [START, 'start-namentum.sh'] : [START]) { fs.copyFileSync(path.join(SRC, f), path.join(d, f)); fs.chmodSync(path.join(d, f), 0o755); } fs.cpSync(APP, app, {recursive: true, filter: f => !PRIVATE.test(f)});
  if (old) { const v = path.join(app, 'VERSION.json'), s = path.join(app, 'app', 'server.mjs'), code = fs.readFileSync(s, 'utf8'), before = code.replace('app_root:root,', ''); ok(before !== code, 'the old copy could not be made'); fs.writeFileSync(v, JSON.stringify({...JSON.parse(fs.readFileSync(v, 'utf8')), version: '0.0.1'})); fs.writeFileSync(s, before); }                                              
  return d;
}
                                                                                       
const start = dir => new Promise(res => { const p = WIN ? spawn('cmd.exe', ['/d', '/c', path.join(dir, START)], {cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true}) : spawn(path.join(dir, START), [], {cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe']}); let out = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('error', e => res({code: -1, out: String(e)})); p.on('close', code => res({code, out})); });
const call = async (p, body) => (await fetch(`http://127.0.0.1:${port}${p}`, body === undefined ? {signal: AbortSignal.timeout(5000)} : {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)})).json();
const ping = () => call('/api/app/ping').catch(() => null), alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } }, ended = async (pids, ms) => { for (const e = Date.now() + ms; Date.now() < e; await sleep(100)) if (!pids.some(alive)) return true; return false; };
const list = () => call('/api/studio/projects', {ideas: ['momentum', 'name'], domains: ['com', 'ai', 'app', 'dev', 'net', 'org', 'tech', 'xyz', 'store']}), worker = async () => (await call('/api/studio/status')).worker.pid;
                                                                                                                   
async function remove(dir) { let why; for (const e = Date.now() + 5000; Date.now() < e; await sleep(250)) { try { fs.rmSync(dir, {recursive: true}); } catch (x) { why = x; } if (!fs.existsSync(dir)) return; } throw new Error(`the folder cannot be deleted: ${why?.message}`); }
const here = await pkg('My Namentum folder');
try {
  await t('1 the start file opens Namentum; two keywords make a list and its domains get answers; Quit stops it; the folder can be deleted', async () => {
    const d = pkg('To be deleted'), r = await start(d); ok(r.code === 0, `exit ${r.code}: ${r.out}`); const p = await ping(); ok(p?.ok && path.basename(path.dirname(p.app_root)) === 'To be deleted', JSON.stringify(p));
    const {project: made} = await list(); ok(made?.boards?.[0]?.board.length >= 5, JSON.stringify(made).slice(0, 300)); let q = made; for (let i = 0; i < 100 && q.boards[0].domain_check.state !== 'complete'; i++) { await sleep(100); q = (await call(`/api/studio/projects/${made.id}`)).project; } ok(q.boards[0].domain_check.done === q.boards[0].board.length * 9, JSON.stringify(q.boards[0].domain_check));
    console.log('     ' + q.boards[0].board.map(x => x.name).join(', ')); const w = await worker(); ok(w && alive(w), 'no naming worker'); await list(); await call('/api/app/quit', {}); ok(await ended([p.pid, w], 3000), 'still running 3 seconds after Quit'); await remove(d); });
  await t('2 the last page is closed: Namentum stops by itself within a minute; the folder can be deleted', async () => {
    const d = pkg('Closed page'), r = await start(d); ok(r.code === 0, r.out); const p = await ping(); await call('/api/app/heartbeat?page=one', {}); await list(); const w = await worker(); await call('/api/app/closed?page=one', {}); ok(await ended([p.pid, w], 60000), 'still running after a minute'); await remove(d); });
  await t('3 an old copy is running: starting the new copy stops it and opens the new one; the old folder can be deleted', async () => {
    const d = pkg('Old copy', true); let r = await start(d); ok(r.code === 0, r.out); const p = await ping(); ok(p?.version === '0.0.1' && !p.app_root, JSON.stringify(p)); await list(); r = await start(here); const q = await ping(); ok(r.code === 0, `exit ${r.code}: ${r.out}`); ok(q && q.pid !== p.pid && q.version !== '0.0.1' && path.basename(path.dirname(q.app_root)) === 'My Namentum folder', JSON.stringify(q)); ok(!alive(p.pid), 'the old copy is still running');
    await remove(d); ok((await list()).project.boards[0].board.length >= 5, 'the new copy makes no names'); const w = await worker(); await call('/api/app/quit', {}); ok(await ended([q.pid, w], 3000), 'still running after Quit'); await remove(here); });
} finally { if (await ping()) await call('/api/app/quit', {}).catch(() => {}); await sleep(500); fs.rmSync(T, {recursive: true, force: true, maxRetries: 5, retryDelay: 300}); }
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
