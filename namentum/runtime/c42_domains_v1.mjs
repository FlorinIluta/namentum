                                                                                                                                     
                                                                                                                                                                                               
                                                                                                                                  
  
                                                                            
                                                                                                                                        
                                                                                                                                          
                                                                                                                                         
                                                                                                                                
              
                                                                                                                                    
                                                             
                                                                                                                          
                                                                                                                                 
                                                                                                                                    
                                                                                                                                  
                                                                                                                  
                                                                                                                                   
                                                                                                                                      
                                                                                                        
                                                                                                                                     
                                                                                                                                   
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {readCsv, writeCsv} from '../engine/src/lib/csv.mjs';

export const C42_DOMAIN_POLICY = Object.freeze({
  id: 'C5_DOMAINS_V1', extends: 'C42_DOMAINS_V1', switch: 'cfg.c42_components.domains',
                                                                                                    
  tlds: Object.freeze(['com', 'ai', 'net', 'dev', 'app', 'io', 'co', 'tech', 'xyz', 'org', 'store']), optional_tlds: Object.freeze(['ai', 'net', 'dev', 'app', 'io', 'co', 'tech', 'xyz', 'org', 'store']),
  bootstrap_url: 'https://data.iana.org/rdap/dns.json', bootstrap_max_age_ms: 24 * 3600 * 1000,
  registry_service: Object.freeze({com: 'https://rdap.verisign.com/com/v1/', net: 'https://rdap.verisign.com/net/v1/'}),
                                                                                                                           
  unconfirmed_fallback: Object.freeze({ai: 'https://rdap.identitydigital.services/rdap/', io: 'https://rdap.identitydigital.services/rdap/', dev: 'https://pubapi.registry.google/rdap/', app: 'https://pubapi.registry.google/rdap/', org: 'https://rdap.publicinterestregistry.org/rdap/', xyz: 'https://rdap.centralnic.com/xyz/', tech: 'https://rdap.centralnic.com/tech/', co: 'https://rdap.registry.co/co/', shop: 'https://rdap.gmoregistry.net/rdap/', store: 'https://rdap.radix.host/rdap/'}),
  labels: Object.freeze({TAKEN: 'registered', AVAILABLE: 'appears unregistered, pending registrar confirmation', UNKNOWN: 'unknown'}),
  request: Object.freeze({timeout_ms: 10000, attempts: 2, concurrency: 2, delay_ms: 400, retry_after_max_ms: 5000}),
});
export const C42_TLD_EXPORT_FILES = Object.freeze(C42_DOMAIN_POLICY.optional_tlds.flatMap(t => [`TLD_${t.toUpperCase()}_ALL.csv`, `TLD_${t.toUpperCase()}_SUMMARY.json`]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const nowIso = () => new Date().toISOString();
const label = s => C42_DOMAIN_POLICY.labels[s] || 'unknown';

                                                                                                                                     
                                          
export function c42NormalizeTldsV1(tlds) { const want = new Set((Array.isArray(tlds) ? tlds : []).map(t => String(t || '').toLowerCase().replace(/^\./, ''))); return ['com', ...C42_DOMAIN_POLICY.optional_tlds.filter(t => want.has(t))]; }
export function c42ManualLinksV1(domain) { const d = encodeURIComponent(domain); return {icann_lookup: `https://lookup.icann.org/en/lookup?name=${d}`}; }

                                                                          
export async function c42BootstrapV1({cacheFile = '', fetchImpl = fetch, now = Date.now} = {}) {
  try { if (cacheFile && fs.existsSync(cacheFile)) { const c = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); if (c.services && now() - Date.parse(c.fetched_at) < C42_DOMAIN_POLICY.bootstrap_max_age_ms) return {...c, source: 'iana_bootstrap_cached'}; } } catch {}
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), C42_DOMAIN_POLICY.request.timeout_ms);
  try {
    const res = await fetchImpl(C42_DOMAIN_POLICY.bootstrap_url, {headers: {accept: 'application/json'}, signal: ctl.signal}); clearTimeout(timer);
    if (res.status !== 200) return {services: {}, source: 'none', fetched_at: nowIso(), error: `bootstrap HTTP ${res.status}`};
    const j = await res.json(), services = {};
    for (const [tlds, urls] of j.services || []) { const https = (urls || []).find(u => /^https:\/\//.test(u)); if (!https) continue; for (const t of tlds) if (C42_DOMAIN_POLICY.tlds.includes(String(t).toLowerCase())) services[String(t).toLowerCase()] = https.endsWith('/') ? https : https + '/'; }
    const out = {services, source: 'iana_bootstrap', fetched_at: nowIso(), publication: j.publication || ''};
    if (cacheFile) { try { fs.mkdirSync(path.dirname(cacheFile), {recursive: true}); fs.writeFileSync(cacheFile + '.tmp', JSON.stringify(out) + '\n'); fs.renameSync(cacheFile + '.tmp', cacheFile); } catch {} }
    return out;
  } catch (e) { clearTimeout(timer); return {services: {}, source: 'none', fetched_at: nowIso(), error: `bootstrap unreachable: ${e?.name === 'AbortError' ? 'timeout' : String(e?.cause?.message || e?.message || e)}`}; }
}
                                      
export function c42EndpointForV1(tld, boot = {}) {
  const t = String(tld || '').toLowerCase();
  if (boot.services?.[t]) return {base: boot.services[t], discovery: boot.source || 'iana_bootstrap', authoritative: true};
  if (C42_DOMAIN_POLICY.registry_service[t]) return {base: C42_DOMAIN_POLICY.registry_service[t], discovery: 'registry_rdap_service', authoritative: true};
  if (C42_DOMAIN_POLICY.unconfirmed_fallback[t]) return {base: C42_DOMAIN_POLICY.unconfirmed_fallback[t], discovery: 'unconfirmed_fallback', authoritative: false};
  return {base: '', discovery: 'none', authoritative: false};
}

                                                                                                                                                      
export async function c42RdapLookupV1(domain, {tld, boot = {}, fetchImpl = fetch, mock = '', userAgent = 'Namentum'} = {}) {
  const d = String(domain || '').toLowerCase(), t = String(tld || d.split('.').pop()).toLowerCase(), ep = c42EndpointForV1(t, boot), url = ep.base ? `${ep.base}domain/${encodeURIComponent(d)}` : '';
  const done = (state, http, note) => ({domain: d, tld: t, domain_state: state, status_label: label(state), http_status: http, rdap_endpoint: url, discovery: ep.discovery, authoritative: ep.authoritative, rdap_note: note, checked_at: nowIso(), manual_check: state === 'UNKNOWN' ? c42ManualLinksV1(d).icann_lookup : ''});
  if (mock === 'unknown') return done('UNKNOWN', 0, 'mock network failure');
  if (mock === '1') { const x = crypto.createHash('sha256').update(d).digest().readUInt32BE(0) % 100; return x < 30 ? done('AVAILABLE', 404, 'mock 404') : done('TAKEN', 200, 'mock 200'); }
  if (!url) return done('UNKNOWN', 0, `no RDAP endpoint known for .${t}`);
  let last = '';
  for (let attempt = 0; attempt < C42_DOMAIN_POLICY.request.attempts; attempt++) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), C42_DOMAIN_POLICY.request.timeout_ms);
    try {
      const res = await fetchImpl(url, {headers: {accept: 'application/rdap+json, application/json', 'user-agent': userAgent}, signal: ctl.signal}); clearTimeout(timer);
      if (res.status === 404) return ep.authoritative ? done('AVAILABLE', 404, `RDAP 404 from ${ep.discovery}`) : done('UNKNOWN', 404, 'RDAP 404 from an endpoint not confirmed by the IANA bootstrap; not read as unregistered');
      if (res.status === 200) {
        let j = null; try { j = await res.json(); } catch {} const ldh = String(j?.ldhName || '').toLowerCase().replace(/\.$/, ''), isDomain = String(j?.objectClassName || '').toLowerCase() === 'domain';
        if (!j || !(ldh === d || (!ldh && isDomain))) return done('UNKNOWN', 200, !j ? 'HTTP 200 without a readable RDAP object' : `RDAP answered for ${ldh || 'an object that is not a domain'}, not ${d}`);
        return ep.authoritative ? done('TAKEN', 200, `RDAP domain object (${ep.discovery})`) : done('UNKNOWN', 200, 'registration data seen from an endpoint not confirmed by the IANA bootstrap; not decisive');
      }
      last = `HTTP ${res.status}`; if (res.status === 429 && attempt + 1 < C42_DOMAIN_POLICY.request.attempts) { const ra = Number(res.headers?.get?.('retry-after')); await sleep(Math.min(C42_DOMAIN_POLICY.request.retry_after_max_ms, Number.isFinite(ra) && ra > 0 ? ra * 1000 : 1500)); continue; }
      return done('UNKNOWN', res.status, res.status === 429 ? 'rate limited (429)' : last);
    } catch (e) { clearTimeout(timer); last = e?.name === 'AbortError' ? 'timeout' : `network or proxy refusal: ${String(e?.cause?.message || e?.message || e)}`; if (attempt + 1 < C42_DOMAIN_POLICY.request.attempts) { await sleep(900); continue; } }
  }
  return done('UNKNOWN', 0, last || 'unknown');
}

                                                                                                                                        
                                                                                 
export async function c42CheckTldsV1(rows = [], {tlds = [], dir, dataRoot = '', fetchImpl = fetch, mock = '', userAgent = 'Namentum', shouldStop = () => false, onProgress = () => {}} = {}) {
  const extra = tlds.filter(t => C42_DOMAIN_POLICY.optional_tlds.includes(t)); if (!extra.length) return {};
  const boot = mock ? {services: {}, source: 'mock'} : await c42BootstrapV1({cacheFile: dataRoot ? path.join(dataRoot, 'state', 'c42_rdap_bootstrap.json') : '', fetchImpl});
  fs.mkdirSync(dir, {recursive: true}); const out = {};
  for (const t of extra) {
    const queue = rows.map(r => ({candidate_id: String(r.candidate_id || ''), name: String(r.name || ''), shortlist_rank: String(r.shortlist_rank || r.rank || ''), domain: `${String(r.domain_label || r.name || '').trim().toLowerCase()}.${t}`})), results = new Array(queue.length);
    let idx = 0; const worker = async () => { while (!shouldStop()) { const i = idx++; if (i >= queue.length) return; results[i] = {...queue[i], ...(await c42RdapLookupV1(queue[i].domain, {tld: t, boot, fetchImpl, mock, userAgent}))}; onProgress(t, results.filter(Boolean).length, queue.length); await sleep(mock ? 0 : C42_DOMAIN_POLICY.request.delay_ms); } };
    await Promise.all(Array.from({length: C42_DOMAIN_POLICY.request.concurrency}, worker));
    const full = results.filter(Boolean), cols = ['candidate_id', 'name', 'shortlist_rank', 'domain', 'tld', 'domain_state', 'status_label', 'http_status', 'rdap_endpoint', 'discovery', 'authoritative', 'rdap_note', 'checked_at', 'manual_check'];
    writeCsv(path.join(dir, `TLD_${t.toUpperCase()}_ALL.csv`), full, cols);
    const count = s => full.filter(x => x.domain_state === s).length, summary = {tld: t, total: full.length, registered: count('TAKEN'), appears_unregistered: count('AVAILABLE'), unknown: count('UNKNOWN'), checked_at: nowIso(), bootstrap: {source: boot.source, fetched_at: boot.fetched_at || '', error: boot.error || ''}, policy: C42_DOMAIN_POLICY.id, law: 'annotation only: creative rank unchanged; not trademark clearance; "appears unregistered" needs registrar confirmation'};
    fs.writeFileSync(path.join(dir, `TLD_${t.toUpperCase()}_SUMMARY.json`), JSON.stringify(summary, null, 1) + '\n'); out[t] = summary;
  }
  return out;
}

                                                                                                                                
export function c42MergeTldsV1(rows = [], dir = '') {
  let merged = rows;
  for (const t of C42_DOMAIN_POLICY.optional_tlds) {
    const f = path.join(dir || '', `TLD_${t.toUpperCase()}_ALL.csv`); if (!dir || !fs.existsSync(f)) continue;
    const by = new Map(readCsv(f).map(r => [String(r.candidate_id || ''), r]));
    merged = merged.map(r => { const d = by.get(String(r.candidate_id || '')), want = `${String(r.domain_label || r.name || '').trim().toLowerCase()}.${t}`; return d && String(d.domain || '') === want ? {...r, [`domain_${t}_state`]: d.domain_state || 'UNKNOWN', [`domain_${t}_label`]: d.status_label || label(d.domain_state), [`domain_${t}_checked_at`]: d.checked_at || '', [`domain_${t}_note`]: d.rdap_note || ''} : r; });
  }
  return merged;
}
