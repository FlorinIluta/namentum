                                                                                                                                                   
                                                                                                                                           
                                                                                                                                               
                                                                                                  
export function applyEnvNamesV1(env = process.env) {
  for (const k of Object.keys(env)) {
    const m = /^NAMENTUM_([A-Z0-9_]+)$/.exec(k); if (!m) continue;
    if (String(env[k] ?? '') !== '') env[`NIME_${m[1]}`] = env[k];
    delete env[k];
  }
  return env;
}
applyEnvNamesV1();
