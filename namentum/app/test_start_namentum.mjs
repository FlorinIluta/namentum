#!/usr/bin/env node
                                                                                                                                             
                                                                                                                         
                                                                                                                                          
                                             
                                     
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import {spawn, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {applyEnvNamesV1} from '../runtime/env_names_v1.mjs';
import {defaultDataRoot} from '../runtime/path_context.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), WIN = process.platform === 'win32', MAC = process.platform === 'darwin';
let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok   ' + n); } catch (e) { fail++; console.log('FAIL ' + n + ': ' + String(e?.message || e)); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion'); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'nmt ü ')), FILES = ['Start Namentum.cmd', 'Start Namentum.command', 'start-namentum.sh'];
                                                                                                                 
const SRC = fs.existsSync(path.join(APP, '..', FILES[0])) ? path.join(APP, '..') : path.join(APP, 'docs', 'public', 'start');
const pkg = (name, {app = true, edit = s => s} = {}) => { const d = path.join(T, name); fs.mkdirSync(d); for (const f of FILES) { fs.writeFileSync(path.join(d, f), edit(fs.readFileSync(path.join(SRC, f), 'latin1')), 'latin1'); fs.chmodSync(path.join(d, f), 0o755); } if (app) fs.symlinkSync(APP, path.join(d, 'namentum'), 'junction'); return d; };
const bin = path.join(T, 'bin'), opened = path.join(T, 'opened.txt'); fs.mkdirSync(bin);
if (!WIN) for (const n of ['xdg-open', 'open']) { fs.writeFileSync(path.join(bin, n), `#!/bin/sh\necho "$1" >> "${opened}"\n`); fs.chmodSync(path.join(bin, n), 0o755); }
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(NIME_|NAMENTUM_)/.test(k) && k !== 'NODE_OPTIONS'));
const envFor = (o = {}) => ({...clean, PATH: [bin, path.dirname(process.execPath), process.env.PATH].join(path.delimiter), NAMENTUM_RDAP_MOCK: '1', NAMENTUM_NO_PRELOAD: '1', ...(WIN ? {NAMENTUM_OPEN_BROWSER: '0'} : {}), ...o});
const start = (dir, env, file = WIN ? FILES[0] : FILES[2]) => new Promise(res => { const p = WIN ? spawn('cmd.exe', ['/d', '/c', path.join(dir, file)], {env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true}) : spawn(path.join(dir, file), [], {env, stdio: ['ignore', 'pipe', 'pipe']});
  let out = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('error', e => res({code: -1, out: String(e)})); p.on('close', code => res({code, out: out.replace(/\r/g, '')})); });
const ping = async port => { try { return await (await fetch(`http://127.0.0.1:${port}/api/app/ping`, {signal: AbortSignal.timeout(3000)})).json(); } catch { return null; } };
const gone = async (port, ms = 15000) => { for (const e = Date.now() + ms; Date.now() < e; await sleep(150)) if (!await ping(port)) return true; return false; };
const post = (port, p) => fetch(`http://127.0.0.1:${port}${p}`, {method: 'POST', headers: {'content-type': 'application/json'}, body: '{}'}).then(r => r.status, () => 0), alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } }, ended = async (pid, ms) => { for (const e = Date.now() + ms; Date.now() < e; await sleep(100)) if (!alive(pid)) return true; return false; };
const quit = async port => { const r = await fetch(`http://127.0.0.1:${port}/api/app/quit`, {method: 'POST'}).catch(() => null); return {status: r?.status, gone: await gone(port)}; };
const lines = s => s.trim().split('\n'), browser = () => { try { return lines(fs.readFileSync(opened, 'utf8')); } catch { return []; } };
const ports = new Set(), P = path.join(T, 'x'); const port1 = await freePort(); ports.add(port1);
const here = pkg('My Names'), data = path.join(T, 'data one'), env = envFor({NAMENTUM_DATA_ROOT: data, NAMENTUM_PORT: String(port1)}); let first = null;
try {
  await t('1 settings: NAMENTUM_ names work and win; the old names keep working', () => {
    const e = {NAMENTUM_PORT: '5', NIME_PORT: '4', NIME_DATA_ROOT: '/old', NAMENTUM_RDAP_MOCK: '1'}; applyEnvNamesV1(e); ok(e.NIME_PORT === '5' && e.NIME_DATA_ROOT === '/old' && e.NIME_RDAP_MOCK === '1', JSON.stringify(e)); });
  await t('2 data folder: new users get Namentum; a lone older folder stays in use and is not changed; Namentum wins when both exist', () => {
    for (const [platform, key] of [['linux', 'XDG_DATA_HOME'], ['darwin', 'XDG_DATA_HOME'], ['win32', 'LOCALAPPDATA']]) { const base = path.join(T, `base ${platform}`), at = () => path.basename(defaultDataRoot({[key]: base}, {platform, homedir: T})); fs.mkdirSync(base);
      ok(at() === 'Namentum', `${platform}: none`); const old = path.join(base, ['NI', 'ME'].join('')); fs.mkdirSync(old); fs.writeFileSync(path.join(old, 'mine.txt'), 'x'); ok(at() === path.basename(old), `${platform}: only the older one`);
      ok(fs.readdirSync(base).length === 1 && fs.readdirSync(old).length === 1, 'nothing moved or created'); fs.mkdirSync(path.join(base, 'Namentum')); ok(at() === 'Namentum', `${platform}: both`); } });
  await t('3 one start: it ends by itself, the server runs in the background, the browser gets the address, no technical text', async () => {
    const r = await start(here, env); first = await ping(port1); ok(r.code === 0, `exit ${r.code}: ${r.out}`); ok(first?.ok && path.resolve(first.data_root) === path.resolve(data), JSON.stringify(first));
    const said = lines(r.out); ok(said[0] === 'Namentum is opening in your browser...' && said.length === (WIN ? 2 : 1), r.out);
    if (!WIN) ok(browser().at(-1) === `http://127.0.0.1:${port1}/`, browser().join());
    const log = fs.readFileSync(path.join(data, 'logs', 'namentum.log'), 'utf8'); ok(!/ExperimentalWarning/.test(r.out + log), 'an SQLite warning'); ok(/Namentum .*127\.0\.0\.1/.test(log), log); });
  await t('4 a second start opens the running page: no error, the same program', async () => {
    const n = browser().length, r = await start(here, env), p = await ping(port1); ok(r.code === 0 && lines(r.out)[0] === 'Namentum is opening in your browser...', r.out); ok(p?.pid === first?.pid, 'another program answered'); if (!WIN) ok(browser().length === n + 1, 'the page was not opened'); });
  await t('5 a second start with other settings of the port still finds the running page', async () => { const other = await freePort(), r = await start(here, {...env, NAMENTUM_PORT: String(other)}); ok(r.code === 0 && !await ping(other), r.out); });
  await t('6 Quit stops it and frees the data folder; three starts at the same moment make one program', async () => {
    const q = await quit(port1); ok(q.status === 202 && q.gone, JSON.stringify(q)); for (let i = 0; i < 40 && fs.existsSync(path.join(data, '.nime-writer.lock')); i++) await sleep(100); ok(!fs.existsSync(path.join(data, '.nime-writer.lock')), 'lock left');
    const rs = await Promise.all([1, 2, 3].map(() => start(here, env))); ok(rs.every(r => r.code === 0), rs.map(r => `${r.code} ${r.out}`).join(' | ')); ok((await ping(port1))?.ok, 'not running'); await quit(port1); });
  await t('7 a computer that was switched off leaves its lock behind: the next start works', async () => {
    const dead = await freePort(); fs.writeFileSync(path.join(data, '.nime-writer.lock'), JSON.stringify({pid: process.pid, port: dead})); const r = await start(here, env); ok(r.code === 0 && (await ping(port1))?.ok, r.out); await quit(port1); });
  await t('8 it stops by itself after the last page is closed (30 minutes; a shorter time here)', async () => {
    ok(/IDLE_EXIT_MIN = '30'/.test(fs.readFileSync(path.join(APP, 'app', 'start_main.mjs'), 'utf8')), 'not 30 minutes'); const r = await start(here, {...env, NAMENTUM_IDLE_EXIT_MIN: '0.02'}); ok(r.code === 0, r.out);
    let up = true; for (let i = 0; i < 80 && up; i++) { await sleep(500); try { process.kill(JSON.parse(fs.readFileSync(path.join(data, '.nime-writer.lock'), 'utf8')).pid, 0); } catch { up = false; } } ok(!up, 'still running'); });
                                                                                                  
  const make = port => fetch(`http://127.0.0.1:${port}/api/studio/projects`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({ideas: ['bread', 'dawn'], domains: ['com', 'ai']})}).then(r => r.json());
  await t('17 the server and the naming worker work in the data folder, never in the application folder; names are made; Quit ends both at once', async () => {
    const r = await start(here, env), p = await ping(port1); ok(r.code === 0 && path.resolve(p.app_root) === fs.realpathSync(APP), `${r.out} ${p?.app_root}`); ok((await make(port1)).project.boards[0].board.length > 0, 'no names'); const w = (await (await fetch(`http://127.0.0.1:${port1}/api/studio/status`)).json()).worker.pid; ok(w && alive(w), 'no worker');
    if (process.platform === 'linux') for (const pid of [p.pid, w]) ok(fs.readlinkSync(`/proc/${pid}/cwd`) === fs.realpathSync(data), fs.readlinkSync(`/proc/${pid}/cwd`)); const t0 = Date.now(); ok(await post(port1, '/api/app/quit') === 202, 'quit'); ok(await ended(p.pid, 3000) && await ended(w, 500), `still running after ${Date.now() - t0} ms`); });
  await t('18 closing the last page stops it (20 seconds to come back; shorter here); a second page, a reload and a list that is being made keep it', async () => {
    ok(/NIME_CLOSE_GRACE_S\|\|20\)/.test(fs.readFileSync(path.join(APP, 'app', 'server.mjs'), 'utf8')), 'not 20 seconds'); await start(here, {...env, NAMENTUM_CLOSE_GRACE_S: '1'}); const {pid} = await ping(port1), page = (n, x = 'heartbeat') => post(port1, `/api/app/${x}?page=${n}`);
    await page('a'); await page('b'); await page('a', 'closed'); await sleep(2500); ok(alive(pid), 'stopped with a page open'); await page('b', 'closed'); await page('b'); await page('c'); await sleep(2500); ok(alive(pid), 'stopped after a reload'); const list = make(port1); await sleep(200); await page('c', 'closed'); const j = await list; ok(j.project?.boards.length === 1, 'the list was not finished'); ok(await ended(pid, 4000), 'still running'); });
  const copy = (name, version, edit = s => s) => { const d = pkg(name, {app: false}); fs.cpSync(APP, path.join(d, 'namentum'), {recursive: true, filter: f => !/[\\/](outputs|state|docs|desktop|history|benchmarks|evidence)$/.test(f) || f === APP}); const f = path.join(d, 'namentum', 'VERSION.json'), v = JSON.parse(fs.readFileSync(f, 'utf8')); fs.writeFileSync(f, JSON.stringify({...v, version})); const m = path.join(d, 'namentum', 'app', 'server.mjs'); fs.writeFileSync(m, edit(fs.readFileSync(m, 'utf8'))); return d; };
  await t('19 a newer copy replaces an older one that is still running, also one that is making names and one that does not say where it is; its folder can be deleted', async () => {
    const old = copy('Old copy', '0.0.1', s => { const x = s.replace('app_root:root,', ''); ok(x !== s, 'app_root'); return x; }); let r = await start(old, env), p = await ping(port1); ok(r.code === 0 && p.version === '0.0.1' && !p.app_root, `${r.out} ${JSON.stringify(p)}`);
    const list = make(port1); await sleep(300); r = await start(here, env); const q = await ping(port1); ok(r.code === 0 && lines(r.out).length === (WIN ? 2 : 1), r.out); ok((await list).project?.boards.length === 1, 'the list of the old copy was cut off'); ok(q && q.pid !== p.pid && path.resolve(q.app_root) === fs.realpathSync(APP), JSON.stringify(q)); ok(!alive(p.pid), 'the old copy is still running'); fs.rmSync(old, {recursive: true}); ok(!fs.existsSync(old), 'not deleted');
    if (!WIN) ok(browser().at(-1) === `http://127.0.0.1:${port1}/`, 'the page'); await quit(port1); });
  await t('20 an older copy that does not stop: one plain sentence that says what to do', async () => {
    const d = copy('Stuck copy', '0.0.2', s => s.replace("res.once('close',shutdown);setTimeout(shutdown,250);", '')); await start(d, env); const p = await ping(port1), r = await start(here, env); ok(r.code !== 0 && /Another copy of Namentum is still open\. Choose Quit on its page, then start Namentum again\./.test(r.out), r.out); ok(!/\n\s+at |Error:/.test(r.out), r.out); process.kill(p.pid); await gone(port1); });
                                                                                                                   
  const plain = (r, ...res) => { ok(r.code !== 0, `exit ${r.code}`); for (const re of res) ok(re.test(r.out), `${re}: ${r.out}`); ok(!/\n\s+at |Error:|node:internal/.test(r.out), r.out); };
  await t('9 error: not extracted from the zip', async () => plain(await start(pkg('Only the file', {app: false}), env), /zip file/i, /extract/i));
  await t('10 error: Node.js is missing', async () => { const none = path.join(T, 'none'); fs.mkdirSync(none); if (!WIN) for (const b of ['dirname', 'sh', 'pwd']) { const f = ['/bin', '/usr/bin'].map(d => path.join(d, b)).find(x => fs.existsSync(x)); if (f) fs.symlinkSync(f, path.join(none, b)); }
    const d = pkg('No node', {edit: s => s.replace('/usr/local/bin/node /opt/homebrew/bin/node', '/nowhere/node').replaceAll('%ProgramFiles%', 'C:\\nowhere')}); plain(await start(d, {...env, PATH: WIN ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32') : none}), /needs Node\.js/, /https:\/\/nodejs\.org/); });
  const preload = (n, code) => { const f = path.join(T, n).replaceAll('\\', '/'); fs.writeFileSync(f, code); return `--require "${f}"`; };
  await t('11 error: Node.js is too old', async () => { const r = await start(here, {...env, NODE_OPTIONS: preload('old.preload', "Object.defineProperty(process, 'versions', {value: {...process.versions, node: '18.20.4'}});")}); plain(r, /has Node\.js 18\.20\.4/, /22\.13 or newer/, /https:\/\/nodejs\.org/); ok(!/could not start/.test(r.out), 'a second message'); });
  await t('11b the version check itself is readable by very old Node.js versions', () => { const s = fs.readFileSync(path.join(APP, 'app', 'start_namentum.cjs'), 'utf8'); ok(!/=>|`|\bconst\b|\blet\b|\?\.|\?\?|async/.test(s.replace(/^\s*\/\/.*$/gm, '')), 'newer syntax'); });
  await t('12 error: the program does not start: the sentence and where the log is', async () => { const d = path.join(T, 'data bad'), r = await start(here, {...env, NAMENTUM_DATA_ROOT: d, NODE_OPTIONS: preload('bad.preload', "if (/server\\.mjs$/.test(process.argv[1] || '')) { console.error('broken on purpose'); process.exit(7); }")});
    plain(r, /Namentum could not start\. Restart your computer/, /namentum\.log/); const log = lines(r.out).at(-1).replace(/^.*?this file: /, ''); ok(/broken on purpose/.test(fs.readFileSync(WIN && !fs.existsSync(log) ? path.join(d, 'logs', 'namentum.log') : log, 'utf8')), log); });
  await t('13 error: the data folder cannot be written', async () => { fs.writeFileSync(P, ''); plain(await start(here, {...env, NAMENTUM_DATA_ROOT: path.join(P, 'data')}), /cannot write in its data folder/, /Check that you may write/); });
  await t('14 error: another program uses the chosen port', async () => { const s = net.createServer().listen(0, '127.0.0.1'); await new Promise(r => s.once('listening', r)); try { plain(await start(here, {...env, NAMENTUM_PORT: String(s.address().port)}), /another program is using port/, /Close the other program/); } finally { s.close(); } });
  await t('15 Windows: the start file uses no PowerShell or script host, and every program the server starts is hidden', () => {
    const c = fs.readFileSync(path.join(SRC, FILES[0]), 'latin1'); ok(/\r\n/.test(c) && !/[^\r]\n/.test(c), 'line endings'); ok(!/powershell|wscript|cscript|mshta|vbs|\/min|hidden/i.test(c), 'a hidden or script-host start'); ok(/pause >nul/.test(c) && /nodejs\.org/.test(c) && /Extract All/.test(c), 'messages');
                                                                                                                   
    const calls = f => fs.readFileSync(path.join(APP, f), 'utf8').split('\n').filter(l => /(?<![.\w])(spawn|fork)\((?!\))/.test(l) && !/^\s*(\/\/|import)/.test(l));
    const main = calls('app/start_main.mjs'), worker = calls('studio/naming/fast_client.mjs'); ok(main.length === 2 && worker.length === 1 && main.every(x => /cwd: ?(root|home)/.test(x)) && /\{cwd,/.test(worker[0]), `${main.length} ${worker.length}`);
    for (const x of [...main, ...worker]) ok(/windowsHide: ?true/.test(x), x); ok(/stdio: ?\['ignore', ?'pipe', ?'pipe', ?'ipc'\]/.test(worker[0]), worker[0]); });
  if (!WIN && !MAC) await t('16 the macOS start file runs the same start', async () => { const r = await start(here, env, FILES[1]); ok(r.code === 0 && (await ping(port1))?.ok, r.out); await quit(port1); });
} finally { for (const p of ports) if (await ping(p)) await quit(p); await sleep(300); fs.rmSync(T, {recursive: true, force: true, maxRetries: 5, retryDelay: 300}); }
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
