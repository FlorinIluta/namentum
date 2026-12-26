                                                                                                                                     
                                                                                                                                      
                                                                                                                                      
                                                                                                                                  
                                                                                                                        
import os from 'node:os';
import path from 'node:path';
import {DATA_FOLDER, OLD_DATA_FOLDER} from './path_context.mjs';

export const C51_TRIAL_POLICY = Object.freeze({
  id: 'C51_ISOLATED_TRIAL_V1', env: 'NIME_TRIAL_DATA_ROOT', label_env: 'NIME_TRIAL_LABEL', folder: 'NIME_C51_SAFE_TRIAL', default_label: 'Namentum C5.1 SAFE TRIAL',
  refuses: 'a relative folder; a normal data folder (the current one or the one of older versions, in %LOCALAPPDATA% or XDG_DATA_HOME), a folder inside it or containing it; a folder inside or containing the application folder',
});

                                                                                                                                             
                                                                                                                         
export function c51ProductionDataRootsV1(env = process.env, {platform = process.platform, homedir = os.homedir()} = {}) {
  const P = platform === 'win32' ? path.win32 : path.posix, out = [];
  for (const folder of [DATA_FOLDER, OLD_DATA_FOLDER]) {
    if (platform === 'win32') { if (env.LOCALAPPDATA) out.push(P.join(env.LOCALAPPDATA, folder)); out.push(P.join(homedir, folder)); }
    else out.push(P.join(env.XDG_DATA_HOME || P.join(homedir, '.local', 'share'), folder));
  }
  return [...new Set(out.map(x => P.resolve(x)))];
}

                                                                                                                         
export function c51TrialLaunchV1(env = process.env, {platform = process.platform, homedir = os.homedir(), appRoot = ''} = {}) {
  const raw = String(env[C51_TRIAL_POLICY.env] || '').trim(); if (!raw) return {trial: false};
  const P = platform === 'win32' ? path.win32 : path.posix, norm = x => { const r = P.resolve(x); return platform === 'win32' ? r.toLowerCase() : r; };
  if (!P.isAbsolute(raw)) throw new Error(`${C51_TRIAL_POLICY.env} must be an absolute folder, got "${raw}".`);
  const dataRoot = P.resolve(raw), d = norm(dataRoot), within = (a, b) => a === b || a.startsWith(b.endsWith(P.sep) ? b : b + P.sep);
  for (const prod of c51ProductionDataRootsV1(env, {platform, homedir})) {
    const p = norm(prod);
    if (within(d, p) || within(p, d)) throw new Error(`the trial folder ${dataRoot} overlaps the normal Namentum data folder ${prod}; the trial never uses it.`);
  }
  if (appRoot) { const a = norm(appRoot); if (within(d, a) || within(a, d)) throw new Error(`the trial folder ${dataRoot} overlaps the application folder ${appRoot}.`); }
  return {trial: true, label: String(env[C51_TRIAL_POLICY.label_env] || '').trim() || C51_TRIAL_POLICY.default_label, dataRoot};
}
