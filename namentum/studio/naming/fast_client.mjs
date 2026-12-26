                                                                                                                                
                                                                                              
import {fork} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const WORKER = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fast_worker.mjs');
                                                                                                                                                    
export function createFastClientV1({nimeRoot = '', cwd = undefined, idleMs = 20 * 60 * 1000, timeoutMs = 180000, maxOldSpaceMb = 2200, preload = false} = {}) {
  let child = null, seq = 0, idleTimer = null, queue = Promise.resolve(), state = 'stopped', lastError = '', epoch = 0, queued = 0;
  const hooks = new Set();
  const pending = new Map();
  function start() {
    if (child) return child;
    child = fork(WORKER, [], {cwd, execArgv: [`--max-old-space-size=${maxOldSpaceMb}`], env: {...process.env, ...(nimeRoot ? {NIME_STUDIO_ROOT: nimeRoot} : {}), ...(preload ? {NIME_STUDIO_PRELOAD: '1'} : {})}, stdio: ['ignore', 'pipe', 'pipe', 'ipc'], windowsHide: true});
                                                                                                                                               
                                                                                                                                                 
    child.stdout?.on('data', d => process.stdout.write(d)); child.stderr?.on('data', d => process.stderr.write(d));
    state = 'starting';
    const worker = child;
    child.on('message', m => { const p = pending.get(m?.id); if (!p || p.worker !== worker) return; pending.delete(m.id); clearTimeout(p.timer); if(child===worker)state = 'ready'; touch(); m.ok ? p.resolve(m.result) : p.reject(Object.assign(new Error(m.error || 'worker error'), {code: 'NAMING_FAILED'})); });
    const lost = code => { for (const [id,p] of pending) { if(p.worker!==worker)continue; clearTimeout(p.timer); p.reject(Object.assign(new Error(`naming worker stopped (${code})`), {code: 'WORKER_EXIT'})); pending.delete(id); } if(child===worker){child = null; state = 'stopped'; if (code) lastError = `exit ${code}`;} };
    child.on('exit', lost); child.on('error', e=>lost(e.code||'error'));
    return child;
  }
  function touch() { clearTimeout(idleTimer); idleTimer = setTimeout(() => stop(), idleMs); idleTimer.unref?.(); }
  function call(op, args) {
    const generation=epoch; queued++;
    const run = () => new Promise((resolve, reject) => { if(generation!==epoch)return reject(Object.assign(new Error('Naming cancelled.'),{code:'CANCELLED'})); const c = start(), id = ++seq; clearTimeout(idleTimer); state='busy'; const timer = setTimeout(() => { pending.delete(id); reject(Object.assign(new Error('naming took too long'), {code: 'TIMEOUT'})); if(child===c){child=null;state='stopped';} try { c.kill(); } catch {} }, timeoutMs); pending.set(id, {resolve, reject, timer,worker:c}); c.send({id, op, args},e=>{if(e){clearTimeout(timer);pending.delete(id);reject(Object.assign(e,{code:'WORKER_EXIT'}));}}); });
    const p = queue.then(run, run).finally(()=>{queued--;}); queue = p.catch(() => {});
                                                                                                                                     
    return new Promise((resolve, reject) => { const hook = () => reject(Object.assign(new Error('Naming cancelled. Your saved boards are unchanged.'), {code: 'CANCELLED'})); hooks.add(hook); p.then(resolve, reject).finally(() => hooks.delete(hook)); });
  }
                                                                                                                                                  
                                                                                                                                                
                                                                                                                                
  function cancel() { epoch++; for (const h of [...hooks]) h(); hooks.clear(); }
  function stop() { epoch++; clearTimeout(idleTimer); for(const p of pending.values()){clearTimeout(p.timer);p.reject(Object.assign(new Error('Naming cancelled. Your saved boards are unchanged.'),{code:'CANCELLED'}));}pending.clear(); const c = child; child = null; state = 'stopped';
    if (!c || c.exitCode !== null || c.signalCode !== null) return Promise.resolve(); const gone = new Promise(r => { c.once('exit', r); c.once('error', r); }); try { c.kill(); } catch {} return gone; }                                        
  if (preload) { start(); touch(); }
  return {generate: args => call('generate', args), prime: args => call('prime', args), judgeExternal: args => call('judgeExternal', args), ping: () => call('ping', {}), stop, cancel, status: () => ({state, last_error: lastError, queued, pid:child?.pid||null})};
}
