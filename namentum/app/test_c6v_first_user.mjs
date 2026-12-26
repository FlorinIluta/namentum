#!/usr/bin/env node
                                                                                                                    
                                                                                                                                       
                                                                                                                                       
                                                       
                                                                               
                                                                                                                   
                                                                                                                       
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok   ' + n); } catch (e) { fail++; console.log('FAIL ' + n + ': ' + String(e?.message || e)); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion'); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'nime-c6v-first-user-')), port = 41000 + Math.floor(Math.random() * 900);
const env = {...process.env, NIME_DATA_ROOT: data, NIME_RDAP_MOCK: '1', NIME_OPEN_BROWSER: '0', NAMENTUM_ANTHROPIC_API_KEY: 'sk-test'};
                                                               
fs.mkdirSync(path.join(data, 'studio'), {recursive: true}); fs.writeFileSync(path.join(data, 'studio', 'settings.json'), JSON.stringify({provider: 'anthropic', consent: {granted: true, provider: 'anthropic', scope: 'naming_brief', granted_at: 'x'}, domains: ['com', 'shop']}));
let first = null;
try {
  await t('1 a second start on the same data folder says Namentum is already running (no stack trace)', async () => {
    first = spawn(process.execPath, [path.join(HERE, 'server.mjs')], {cwd: ROOT, env: {...env, NIME_PORT: String(port)}, stdio: 'ignore'});
    let up = false; for (let i = 0; i < 120 && !up; i++) { try { up = (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch {} if (!up) await sleep(500); }
    ok(up, 'the first server did not start');
    const second = spawn(process.execPath, [path.join(HERE, 'server.mjs')], {cwd: ROOT, env: {...env, NIME_PORT: String(port + 1)}, stdio: ['ignore', 'pipe', 'pipe']});
    let out = ''; second.stdout.on('data', d => out += d); second.stderr.on('data', d => out += d);
    const code = await new Promise(r => { second.on('exit', r); setTimeout(() => { second.kill('SIGTERM'); r('timeout'); }, 60000); });
    ok(code === 1, `exit ${code}`); ok(/Namentum is already running on this computer/.test(out) && /127\.0\.0\.1:41737/.test(out), out.slice(-300));
    ok(!/\n\s+at /.test(out) && !/NAMENTUM_DATA_LOCKED/.test(out), `stack trace or internal code shown: ${out.slice(-300)}`);
  });
  await t('2 a checked favourite shows the reason of its check result', async () => {
    const h = fs.readFileSync(path.join(HERE, 'studio.html'), 'utf8');
                                                                                                                                    
                                                                                                                                             
                                    
    ok(h.includes('<div class="cg" data-checks="${esc(f.key)}">${rowChecks(p,f.key)}</div>'), 'the favourite row does not show its check results');
    ok(/\.cg\{grid-column:1\/-1/.test(h), 'the results cannot wrap under the name');
  });
  await t('2b no AI provider: the requests are refused with an API key and an old consent, and neither the page nor the status has it; .shop is gone', async () => {
    const base = `http://127.0.0.1:${port}`, post = (p, b) => fetch(base + p, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(b)});
    for (const [p, b] of [['settings/provider', {provider: 'anthropic'}], ['settings/consent', {granted: true, provider: 'anthropic'}], ['projects/p_0123456789abcdef/territories', {}], ['projects/p_0123456789abcdef/outside', {}]]) { const r = await post('/api/studio/' + p, b), j = await r.json(); ok(r.status === 403 && j.code === 'no_ai_provider', `${p}: ${r.status} ${JSON.stringify(j)}`); }
    const st = await (await fetch(base + '/api/studio/status')).json(), html = await (await fetch(base + '/')).text(); ok(!('provider' in st) && !/anthropic/i.test(JSON.stringify(st)), JSON.stringify(st)); ok(JSON.stringify(st.domains) === '["com"]', JSON.stringify(st.domains));
    ok(!/AI provider|Test provider|Creative direction|Outside suggestion|anthropic|consent/i.test(html) && html.includes('No account, no AI key'), 'the page still has it'); ok(!/['.]shop\b/.test(html), '.shop'); });
  await t('3 former Advanced navigation opens Studio controls and the old generator is refused', async () => {
    const base=`http://127.0.0.1:${port}`,r=await fetch(base+'/advanced',{redirect:'manual'});
    ok(r.status===302&&r.headers.get('location')==='/?advanced=1');
    const h=await (await fetch(base+'/')).text();ok(h.includes('id="navAdvanced"')&&h.includes("get('advanced')==='1'"));
    for(const route of ['/api/start','/api/run/finalize-partial','/api/project/new']){const x=await fetch(base+route,{method:'POST',headers:{'content-type':'application/json'},body:'{}'});ok(x.status===410,route+' was not retired');}
  });
} finally { if (first) { first.kill('SIGTERM'); await sleep(1500); } fs.rmSync(data, {recursive: true, force: true}); }
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
