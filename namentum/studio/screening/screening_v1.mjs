                                                                                                                                
  
                                                                                                            
                                                                                                                                 
                                                                                                                                       
                                                       
                                                                                                                         
                                                                                 
                                                                                                                                
                                                                                                                                     
                                                                      
import crypto from 'node:crypto';
import {c42RdapLookupV1, c42BootstrapV1, c42EndpointForV1, C42_DOMAIN_POLICY} from '../../runtime/c42_domains_v1.mjs';
                                                                                                                                           
                                                                                                                                           
                                                                                                                                          
                                                                                                                           
export const UNREACHABLE_SKIP_MS = 60000;
const UNREACHABLE = /timeout|network or proxy refusal|bootstrap unreachable|fetch failed|ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ECONNRESET|ENETUNREACH|EHOSTUNREACH|ETIMEDOUT|UND_ERR/i;
export const isUnreachableV1 = note => UNREACHABLE.test(String(note || ''));
const REGISTRY_WORDS = {domain_rdap: 'domain registry', npm: 'npm registry', pypi: 'PyPI registry'};

export const SCREENING_POLICY = Object.freeze({id: 'NIME_C6_SCREENING_V1', statuses: ['found', 'no_result', 'unknown', 'retryable_error', 'unsupported'],
  disclaimer: 'Preliminary evidence only. Not a trademark clearance, legal opinion, registrability assessment or guarantee that a domain, package or account can be obtained. UNKNOWN is not available.'});
const nowIso = () => new Date().toISOString();
const W = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
export const SOURCE_LABELS = Object.freeze({domain_rdap: 'Domain registration', npm: 'npm packages', pypi: 'PyPI packages', uspto: 'US trademarks (USPTO)', euipo: 'EU trademarks (EUIPO)', web: 'Web and product search'});
const finding = (source, query, status, extra = {}) => ({source, source_label: SOURCE_LABELS[source] || source, query, status, checked_at: nowIso(), limitations: extra.limitations || '', evidence: extra.evidence || [], http_status: extra.http_status ?? null, note: extra.note || '', fixture: !!extra.fixture, ...(extra.endpoint ? {endpoint: extra.endpoint} : {}), ...(extra.network ? {network: extra.network} : {})});
const sleep = ms => new Promise(r => setTimeout(r, ms));

                                                                                                        
                                                                                                                                       
                                                                                           
                                                                                                                                                    
                                                                                                                                                        
export function domainAdapterV1({tlds = ['com'], fetchImpl = fetch, mock = process.env.NIME_RDAP_MOCK || '', bootCache = '', delayMs = C42_DOMAIN_POLICY.request.delay_ms, skipMs = UNREACHABLE_SKIP_MS, now = Date.now} = {}) {
  let boot = null, bootAgain = 0, bootNow = null; const lines = new Map(), down = new Map();                                                                      
                                                                                                                                      
  const ready = () => { if (!mock && !bootNow && !Object.keys(boot?.services || {}).length && now() >= bootAgain) { bootAgain = now() + skipMs; bootNow = c42BootstrapV1({cacheFile: bootCache, fetchImpl}).then(b => { boot = b; }, () => { boot = {}; }).finally(() => { bootNow = null; }); } return bootNow; };
  const serverOf = t => { if (mock) return t; const base = c42EndpointForV1(t, boot || {}).base; try { return new URL(base).host; } catch { return `none:${t}`; } };
                                                                  
  const inLine = (server, ask) => { const l = lines.get(server) || {last: 0, turn: Promise.resolve()}; lines.set(server, l);
    const mine = l.turn.then(async () => { if (!mock && delayMs > 0) { const wait = l.last + delayMs - Date.now(); if (wait > 0) await sleep(wait); } try { return await ask(); } finally { l.last = Date.now(); } }); l.turn = mine.catch(() => {}); return mine; };
  return {id: 'domain_rdap', label: 'Domain registration (RDAP)', kind: mock ? 'fixture' : 'live', async lane(t) { await ready(); return serverOf(t); }, async check(name, only = null) {
    await ready();
    const out = [];
    for (const t of only ? tlds.filter(x => only.includes(x)) : tlds) { const d = `${W(name)}.${t}`, manual = `https://lookup.icann.org/en/lookup?name=${encodeURIComponent(d)}`;
      if (!mock && (down.get(t) || 0) > now()) { out.push(finding('domain_rdap', d, 'unknown', {network: 'unreachable', note: `not attempted: the .${t} registry could not be reached a moment ago`,
        limitations: `Not checked: this computer could not reach the .${t} registry a moment ago (no internet connection, or the network blocks it), so Namentum did not ask again. Nothing is known about ${d}; check again when online, or look it up at ${manual}.`})); continue; }
      const r = await inLine(serverOf(t), () => c42RdapLookupV1(d, {tld: t, boot: boot || {}, fetchImpl, mock}));
      const st = r.domain_state === 'TAKEN' ? 'found' : r.domain_state === 'AVAILABLE' ? 'no_result' : /429/.test(r.rdap_note) ? 'retryable_error' : 'unknown', off = st === 'unknown' && !mock && isUnreachableV1(r.rdap_note);
      if (off) down.set(t, now() + skipMs);
      out.push(finding('domain_rdap', d, st, {http_status: r.http_status, fixture: !!mock, note: r.rdap_note, endpoint: r.rdap_endpoint, network: off ? 'unreachable' : '', evidence: st === 'found' ? [{type: 'domain_registration', domain: d, endpoint: r.rdap_endpoint}] : [],
        limitations: st === 'no_result' ? 'RDAP 404: appears unregistered at the registry; only a registrar can confirm a purchase (premium, reserved or blocked names exist).' : st === 'found' ? 'Registered; says nothing about use or trademark rights.'
          : off ? `Not checked: this computer could not reach the .${t} registry (${r.rdap_note}): no internet connection, or the network blocks it${/timeout/i.test(r.rdap_note) ? ', or the registry did not answer in time' : ''}. Nothing is known about ${d}; check again when online, or look it up at ${r.manual_check || manual}.`
          : `Not determined (${r.rdap_note}). Check manually: ${r.manual_check || 'https://lookup.icann.org'}`})); }
    return out; }};
}
                                                                                                             
export function packageAdapterV1({fetchImpl = fetch, timeoutMs = 8000, skipMs = UNREACHABLE_SKIP_MS, now = Date.now} = {}) {
  const down = new Map();                                                                          
  const get = async url => { const ac = new AbortController(), t = setTimeout(() => ac.abort(), timeoutMs); try { const r = await fetchImpl(url, {signal: ac.signal, headers: {accept: 'application/json', 'user-agent': 'Namentum'}}); return {status: r.status, json: r.status === 200 ? await r.json().catch(() => null) : null}; } catch (e) { return {status: 0, error: e?.name === 'AbortError' ? 'timeout' : String(e?.cause?.code || e?.message || e)}; } finally { clearTimeout(t); } };
  const one = async (source, url, name, desc) => {
    if ((down.get(source) || 0) > now()) return finding(source, name, 'unknown', {network: 'unreachable', note: `not attempted: the ${REGISTRY_WORDS[source]} could not be reached a moment ago`, limitations: `Not checked: this computer could not reach the ${REGISTRY_WORDS[source]} a moment ago (no internet connection, or the network blocks it), so Namentum did not ask again. Nothing is known; check again when online.`});
    const r = await get(url);
    if (r.status === 404) return finding(source, name, 'no_result', {http_status: 404, limitations: `No ${desc} with this exact name. Similar spellings and other registries are not covered.`});
    if (r.status === 200) return finding(source, name, 'found', {http_status: 200, evidence: [{type: desc, name, summary: String(r.json?.description || r.json?.info?.summary || '').slice(0, 160)}], limitations: 'An existing package of this exact name; a possible collision for software products.'});
    if (r.status === 429 || r.status >= 500) return finding(source, name, 'retryable_error', {http_status: r.status, limitations: 'Temporary failure; retry later.'});
    if (!r.status && isUnreachableV1(r.error)) { down.set(source, now() + skipMs); return finding(source, name, 'unknown', {http_status: 0, note: r.error, network: 'unreachable', limitations: `Not checked: this computer could not reach the ${REGISTRY_WORDS[source]} (${r.error}): no internet connection, or the network blocks it${/timeout/i.test(r.error) ? ', or the registry did not answer in time' : ''}. Nothing is known; check again when online.`}); }
    return finding(source, name, 'unknown', {http_status: r.status, note: r.error || `HTTP ${r.status}`, limitations: 'The registry could not be read; nothing is known.'}); };
  return {id: 'packages', label: 'Software packages (npm, PyPI)', kind: 'live', sources: ['npm', 'pypi'], async check(name) { const k = W(name); return [await one('npm', `https://registry.npmjs.org/${encodeURIComponent(k)}`, k, 'npm package'), await one('pypi', `https://pypi.org/pypi/${encodeURIComponent(k)}/json`, k, 'PyPI project')]; }};
}
                                                                                                                                        
                                                                                                
export function registerAdapterV1({id, label, configured = false, fixture = null, limitations}) {
  return {id, label, kind: fixture ? 'fixture' : configured ? 'live' : 'unsupported', async check(name) {
    if (fixture) { const hits = (fixture[W(name)] || []); return [finding(id, W(name), hits.length ? 'found' : 'no_result', {fixture: true, evidence: hits, limitations: `FIXTURE DATA (not a real search). ${limitations}`})]; }
    return [finding(id, W(name), 'unsupported', {limitations: `Not connected in this installation: ${limitations}`})]; }};
}
                                                                                                                                           
                                                                                                                                    
export async function evidenceSourcesV2({dataRoot = '', env = process.env, fixtures = {}} = {}) {
  const path = await import('node:path'), {usptoBulkAdapterV1} = await import('./uspto_bulk_v1.mjs'), {webSearchAdapterV1, euipoAdapterV1} = await import('./sources_v2.mjs');
  const dbFile = env.NIME_USPTO_INDEX || (dataRoot ? path.join(dataRoot, 'screening', 'uspto_case_files.sqlite') : '');
  return [fixtures.uspto ? registerAdapterV1({id: 'uspto', label: 'US trademarks (USPTO)', fixture: fixtures.uspto, limitations: 'test data'}) : usptoBulkAdapterV1({dbFile}),
    fixtures.euipo ? registerAdapterV1({id: 'euipo', label: 'EU trademarks (EUIPO)', fixture: fixtures.euipo, limitations: 'test data'}) : euipoAdapterV1({clientId: env.NIME_EUIPO_CLIENT_ID || '', clientSecret: env.NIME_EUIPO_CLIENT_SECRET || ''}),
    fixtures.web ? registerAdapterV1({id: 'web', label: 'Web and product search', fixture: fixtures.web, limitations: 'test data'}) : webSearchAdapterV1({apiKey: env.NIME_BRAVE_SEARCH_KEY || ''})];
}
export function defaultRegisterAdaptersV1({fixtures = {}} = {}) {
  return [
    registerAdapterV1({id: 'uspto', label: 'US trademarks (USPTO)', fixture: fixtures.uspto || null, limitations: 'USPTO data needs a local index of the official Trademark Case Files bulk data (studio/screening/uspto_bulk_v1.mjs ingest; docs/USPTO_INDEX_RUNBOOK.md); a register search is not clearance (classes, common-law use, similar marks).'}),
    registerAdapterV1({id: 'euipo', label: 'EU trademarks (EUIPO)', fixture: fixtures.euipo || null, limitations: 'EUIPO API access requires registration and approval in the EUIPO API portal; national EU registers are separate.'}),
    registerAdapterV1({id: 'web', label: 'Web and product search', fixture: fixtures.web || null, limitations: 'Needs a search provider whose terms permit automated queries; app stores and social handles are not covered.'}),
  ];
}

                                                                                                                 
function lev(a, b) { const m = a.length, n = b.length; let p = Array.from({length: n + 1}, (_, j) => j); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
export function soundKeyV1(s) { let k = W(s).replace(/qu/g, 'kw').replace(/ph/g, 'f').replace(/ck|q/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/x/g, 'ks').replace(/z/g, 's').replace(/y/g, 'i').replace(/(.)\1+/g, '$1'); return k[0] + k.slice(1).replace(/[aeiouh]/g, ''); }
export function similarityV1(a, b) { const x = W(a), y = W(b); if (!x || !y) return 0; const spell = 1 - lev(x, y) / Math.max(x.length, y.length), sa = soundKeyV1(x), sb = soundKeyV1(y), sound = 1 - lev(sa, sb) / Math.max(sa.length, sb.length, 1); return +Math.max(spell, .9 * sound).toFixed(3); }

export async function screenNameV1(name, adapters) {
  const findings = []; for (const a of adapters) { try { findings.push(...await a.check(name)); } catch (e) { findings.push(finding(a.id, W(name), 'unknown', {note: String(e?.message || e), limitations: 'The check failed; nothing is known.'})); } }
  return screeningRecordV1(name, findings);
}
                                                                                                                                        
export function screeningRecordV1(name, findings, checkedAt = nowIso()) {
                                                                                                                                        
  for (const f of findings) for (const e of f.evidence) e.similarity = similarityV1(name, e.name || (e.domain ? String(e.domain).replace(/\.[a-z0-9-]+$/i, '') : '') || e.mark || f.query);
  const lbl = f => f.source_label || f.source, stx = {unknown: 'unknown', retryable_error: 'try again', unsupported: 'not connected'};
  const by = s => findings.filter(f => f.status === s), searched = findings.filter(f => f.status === 'found' || f.status === 'no_result').map(lbl), notSearched = [...new Set(findings.filter(f => !['found', 'no_result'].includes(f.status)).map(f => `${lbl(f)} (${stx[f.status] || f.status})`))];
                                                                                                                      
  const unreachable = [...new Set(findings.filter(f => f.network === 'unreachable').map(lbl))], others = notSearched.filter(x => !unreachable.some(u => x.startsWith(`${u} (`)));
  const summary = by('found').length ? {level: 'possible_conflicts', text: `Possible conflicts found: ${[...new Set(by('found').map(lbl))].join(', ')}.`}
    : !searched.length && notSearched.length ? {level: 'incomplete', text: `Nothing was searched${unreachable.length ? `: this computer could not reach ${unreachable.join(', ')} (offline, or the network blocks them)` : ''}${others.length ? `${unreachable.length ? '; ' : ': '}not checked: ${others.join(', ')}` : ''}. Nothing is known about this name yet.`}
    : notSearched.length ? {level: 'incomplete', text: `Nothing found in ${[...new Set(searched)].join(', ')}; not checked: ${notSearched.join(', ')}.`}
    : {level: 'nothing_found_in_checked_sources', text: `Nothing found in the sources searched (${[...new Set(searched)].join(', ')}). This is not clearance.`};
  return {schema: 'nime.screening.v1', policy: SCREENING_POLICY.id, name, name_key: W(name), checked_at: checkedAt, findings, summary, disclaimer: SCREENING_POLICY.disclaimer, fixture_sources: [...new Set(findings.filter(f => f.fixture).map(f => f.source))], ...(unreachable.length ? {unreachable_sources: unreachable} : {})};
}

                                                           
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
export function buildReportV1({project, names, screenings, generatedAt = nowIso()}) {
  const data = {schema: 'nime.shortlist_report.v1', generated_at: generatedAt, project: {name: project?.name || '', brief: project?.brief || ''}, names, screenings, disclaimer: SCREENING_POLICY.disclaimer};
  data.sha256 = crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
  const label = {found: 'Found', no_result: 'Nothing found', unknown: 'Unknown', retryable_error: 'Try again', unsupported: 'Not checked'};
  const rows = screenings.map(s => `<section class="name"><h2>${esc(s.name)}</h2><p class="sum ${esc(s.summary.level)}">${esc(s.summary.text)}</p>${(names.find(n => n.key === s.name_key)?.explain) ? `<p class="how">${esc(names.find(n => n.key === s.name_key).explain)}</p>` : ''}<table><thead><tr><th>Source</th><th>Query</th><th>Result</th><th>Checked</th><th>Limits</th></tr></thead><tbody>${s.findings.map(f => `<tr><td>${esc(f.source_label || f.source)}${f.fixture ? ' <b>(test data)</b>' : ''}</td><td>${esc(f.query)}</td><td class="st ${esc(f.status)}">${esc(label[f.status] || f.status)}${f.evidence.length ? `<br><small>${esc(f.evidence.map(e => `${e.name || e.domain || e.mark || ''}${e.similarity != null ? ` (similarity ${e.similarity})` : ''}`).join('; '))}</small>` : ''}</td><td>${esc(f.checked_at.slice(0, 16).replace('T', ' '))}</td><td><small>${esc(f.limitations)}</small></td></tr>`).join('')}</tbody></table></section>`).join('');
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Namentum shortlist report</title><style>body{font:15px/1.5 Georgia,serif;color:#1d1b18;background:#faf8f4;max-width:980px;margin:0 auto;padding:32px 20px}h1{font:600 28px/1.2 system-ui,sans-serif;margin:0 0 4px}h2{font:600 22px system-ui,sans-serif;margin:28px 0 6px}.meta,.how{color:#5a554d}table{width:100%;border-collapse:collapse;font:13px/1.4 system-ui,sans-serif}th,td{border-top:1px solid #e3ddd2;padding:7px 6px;text-align:left;vertical-align:top}.sum{font:600 14px system-ui,sans-serif;padding:8px 10px;border-radius:6px;background:#eef0f4}.sum.possible_conflicts{background:#fbe9e5;color:#8a2a17}.sum.incomplete{background:#fbf3df;color:#6b4e09}.st.found{color:#8a2a17}.st.unknown,.st.unsupported,.st.retryable_error{color:#6b4e09}.disc{margin-top:36px;padding:12px;border:1px solid #d9d2c5;font:13px system-ui,sans-serif}</style><h1>Shortlist report</h1><p class="meta">${esc(data.project.name)} · ${esc(data.project.brief)} · generated ${esc(generatedAt.slice(0, 16).replace('T', ' '))} UTC · report ${data.sha256.slice(0, 12)}</p>${rows}<p class="disc">${esc(SCREENING_POLICY.disclaimer)}</p></html>`;
  return {json: data, html};
}
