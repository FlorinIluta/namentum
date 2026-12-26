                                                                                                                                          
                                                                 
  
                                                                                                                                                
                                                                                                                                             
                                                                                                                                           
                                            
  
                                                                                                                                                     
                                                                                                                                           
                                                                                           
import '../runtime/env_names_v1.mjs';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {defaultDataRoot} from '../runtime/path_context.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FIRST_PORT = 41737, LAST_PORT = 41747, IDLE_EXIT_MIN = '30', LOG_NAME = 'namentum.log';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const VERSION = (() => { try { return String(JSON.parse(fs.readFileSync(path.join(APP, 'VERSION.json'), 'utf8')).version || ''); } catch { return ''; } })();
const same = (a, b) => { const n = p => { const r = path.resolve(String(p)); return process.platform === 'win32' ? r.toLowerCase() : r; }; return n(a) === n(b); };

                                                                                
async function ping(port, root) {
  try { const j = await (await fetch(`http://127.0.0.1:${port}/api/app/ping`, {signal: AbortSignal.timeout(4000)})).json(); return j?.ok && j.app === 'nime' && same(j.data_root, root) ? {port, pid: j.pid, mine: !!j.app_root && same(j.app_root, APP) && String(j.version || '') === VERSION} : null; }
  catch (e) { return e?.cause?.code === 'ECONNREFUSED' ? undefined : null; }                                        
}
                                                                                                              
async function findRunning(root) {
  const lockFile = path.join(root, '.nime-writer.lock'); let lock; try { lock = JSON.parse(fs.readFileSync(lockFile, 'utf8')); } catch { return fs.existsSync(lockFile) ? {starting: true} : null; }
  if (lock.port) {
    const r = await ping(lock.port, root); if (r) return r;
                                                                                                                                                 
                                                                                                                       
    if (r === undefined) { try { fs.rmSync(lockFile, {force: true}); } catch {} return null; }
    return {starting: true};
  }
  const ports = Array.from({length: LAST_PORT - FIRST_PORT + 1}, (_, i) => FIRST_PORT + i), found = (await Promise.all(ports.map(p => ping(p, root)))).find(Boolean);
  if (found) return found;
  let alive = true; try { process.kill(Number(lock.pid), 0); } catch (e) { alive = e.code === 'EPERM'; }
  return alive ? {starting: true} : null;                                                                  
}
const OTHER_OPEN = 'Another copy of Namentum is still open. Choose Quit on its page, then start Namentum again.';
const post = (port, p) => fetch(`http://127.0.0.1:${port}${p}`, {method: 'POST', signal: AbortSignal.timeout(4000)}).then(r => r.ok, () => false);
                                                                                                                                                       
async function replaceOther(run) {
  const alive = () => { try { process.kill(Number(run.pid), 0); return true; } catch (e) { return e.code === 'EPERM'; } };
  const making = async () => { try { return Number((await (await fetch(`http://127.0.0.1:${run.port}/api/studio/status`, {signal: AbortSignal.timeout(4000)})).json()).worker?.queued) > 0; } catch { return false; } };
  for (const until = Date.now() + 180000; await making(); await sleep(500)) if (Date.now() > until) return 'Another copy of Namentum is still making names. Wait until it is done, then start Namentum again.';
  await post(run.port, '/api/app/quit');
  for (const until = Date.now() + 15000; Date.now() < until; await sleep(150)) if (!alive()) return '';
  return OTHER_OPEN;
}
const portFree = port => new Promise(res => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); });

function openBrowser(url, root) {
  if (process.env.NIME_OPEN_BROWSER === '0') { console.log(url); return Promise.resolve(true); }
  const [cmd, args] = process.platform === 'win32' ? [process.env.ComSpec || 'cmd.exe', ['/d', '/c', 'start', '', url]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url]], home = [os.homedir(), root].find(d => { try { return fs.statSync(d).isDirectory(); } catch { return false; } });
                                                                                                                               
  return new Promise(res => { const p = spawn(cmd, args, {cwd: home, stdio: 'ignore', windowsHide: true, detached: process.platform !== 'win32'}); p.on('error', () => res(false)); p.on('exit', c => res(c === 0)); setTimeout(() => { p.unref(); res(true); }, 4000); });
}
async function show(port, root) {
  const url = `http://127.0.0.1:${port}/`; if (await openBrowser(url, root)) return 0;
  console.log('Namentum is running, but your browser did not open by itself.'); console.log(`Open this address in your browser: ${url}`); return 3;
}

export async function startNamentumV1({waitMs = 90000} = {}) {
  console.log('Namentum is opening in your browser...');
  const root = defaultDataRoot(), logs = path.join(root, 'logs'), log = path.join(logs, LOG_NAME);
  const failed = () => { console.log('Namentum could not start. Restart your computer and try again.'); console.log(`If it happens again, the reason is in this file: ${log}`); return 3; };
  let out;
  try { fs.mkdirSync(logs, {recursive: true}); if (fs.existsSync(log) && fs.statSync(log).size > 2 << 20) fs.renameSync(log, `${log}.old`); out = fs.openSync(log, 'a', 0o600); }
  catch (e) { console.log(`Namentum could not start: it cannot write in its data folder (${e.code || e.message}).`); console.log(`Check that you may write in this folder: ${root}`); return 3; }
  let until = Date.now() + waitMs; const explicit = String(process.env.NIME_PORT || '').trim();
  let run = await findRunning(root), child = null, ended = null, port = 0, busySince = 0, replaced = 0;
  while (Date.now() < until) {
    if (run?.port && !run.mine && run.pid !== child?.pid) {                                                    
      const problem = ++replaced > 3 ? OTHER_OPEN : await replaceOther(run); if (problem) { console.log(problem); return 3; }
      child = null; ended = null; until = Date.now() + waitMs; run = await findRunning(root); continue;
    }
                                                                                                                                                         
    if (run?.port) { if (await post(run.port, '/api/app/heartbeat')) { if (child && ended === null) child.unref(); return show(run.port, root); } await sleep(300); run = await findRunning(root); continue; }
    if (!run && !child) {
      for (const p of explicit ? [Number(explicit)] : Array.from({length: LAST_PORT - FIRST_PORT + 1}, (_, i) => FIRST_PORT + i)) if (await portFree(p)) { port = p; break; }
                                                                                                                                       
      if (!port && Date.now() - (busySince ||= Date.now()) < 3000) { await sleep(200); run = await findRunning(root); continue; }
      if (!port) { console.log(explicit ? `Namentum could not start: another program is using port ${explicit}.` : 'Namentum could not start: other programs are using all the ports it can use (41737 to 41747).'); console.log('Close the other program or restart your computer, then try again.'); return 3; }
      const heap = /max-old-space-size/.test(process.env.NODE_OPTIONS || '') ? {} : {NODE_OPTIONS: `${process.env.NODE_OPTIONS || ''} --max-old-space-size=4096`.trim()};
      fs.writeSync(out, `\n--- ${new Date().toISOString()} starting Namentum on port ${port} (Node.js ${process.versions.node}, ${process.platform})\n`);
      child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(APP, 'app', 'server.mjs')], {cwd: root, detached: true, windowsHide: true, stdio: ['ignore', out, out],
        env: {...process.env, ...heap, NIME_DATA_ROOT: root, NIME_DESKTOP: '1', NIME_OPEN_BROWSER: '0', NIME_PORT: String(port), NIME_IDLE_EXIT_MIN: process.env.NIME_IDLE_EXIT_MIN || IDLE_EXIT_MIN}});
      child.on('error', () => { ended = 1; }); child.on('exit', c => { ended = c ?? 1; });
    }
    await sleep(200);
    run = await findRunning(root);
                                                                                                                                                  
    if (ended !== null && !run) return failed();
  }
  if (child && ended === null) { try { child.kill(); } catch {} return failed(); }
  console.log('Namentum seems to be open already, but it does not answer.'); console.log('Restart your computer, then start Namentum again.'); return 3;
}
