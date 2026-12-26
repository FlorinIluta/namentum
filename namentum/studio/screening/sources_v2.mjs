                                                                                                                                  
                                                                                                                                          
                                                                                                                                   
                                                                 

const W = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const at = () => new Date().toISOString();
const F = (source, label, query, status, extra = {}) => ({source, source_label: label, query, status, checked_at: at(), evidence: extra.evidence || [], limitations: extra.limitations || '', http_status: extra.http_status ?? null, note: extra.note || '', fixture: !!extra.fixture});
async function getJson(fetchImpl, url, {headers = {}, timeoutMs = 9000, method = 'GET', body} = {}) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), timeoutMs);
  try { const r = await fetchImpl(url, {method, headers, body, signal: ac.signal}); let json = null; try { json = await r.json(); } catch {} const ra = Number(r.headers?.get?.('retry-after')); return {status: r.status, json, ...(Number.isFinite(ra) && ra > 0 ? {retryAfter: ra} : {})}; }
  catch (e) { return {status: 0, error: String(e?.name === 'AbortError' ? 'timeout' : e?.message || e)}; } finally { clearTimeout(t); }
}
const transient = s => s === 429 || s >= 500 || s === 0;

                                                                                                                                       
                                                                                                                                      
                                                                                                    
export function webSearchAdapterV1({apiKey = process.env.NIME_BRAVE_SEARCH_KEY || '', fetchImpl = fetch, endpoint = 'https://api.search.brave.com/res/v1/web/search', count = 10} = {}) {
  const label = 'Web and product search';
  if (!apiKey) return {id: 'web', label, kind: 'unsupported', async check(name) { return [F('web', label, W(name), 'unsupported', {limitations: 'Not connected in this installation: needs a web-search subscription whose terms permit automated queries (NAMENTUM_BRAVE_SEARCH_KEY).'})]; }};
  return {id: 'web', label, kind: 'live', async check(name) {
    const q = `"${String(name).trim()}"`, r = await getJson(fetchImpl, `${endpoint}?q=${encodeURIComponent(q)}&count=${count}`, {headers: {accept: 'application/json', 'X-Subscription-Token': apiKey}});
    if (transient(r.status)) return [F('web', label, q, 'retryable_error', {http_status: r.status, note: r.error || '', limitations: 'Temporary failure; retry later.'})];
    if (r.status !== 200 || !r.json || typeof r.json !== 'object' || (r.json.web !== undefined && !Array.isArray(r.json.web?.results))) return [F('web', label, q, 'unknown', {http_status: r.status, limitations: 'The search provider answered unexpectedly; nothing is known.'})];
    const k = W(name), word = new RegExp(`(^|[^a-z0-9])${k}([^a-z0-9]|$)`, 'i');
    const hits = (r.json?.web?.results || []).filter(x => word.test(String(x.title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ')) || word.test(String(x.url || '').toLowerCase().replace(/[^a-z0-9]+/g, ' '))).slice(0, 8).map(x => ({type: 'web_result', name: String(x.title || '').slice(0, 120), url: String(x.url || ''), snippet: String(x.description || '').replace(/<[^>]+>/g, '').slice(0, 200)}));
    return [F('web', label, q, hits.length ? 'found' : 'no_result', {http_status: 200, evidence: hits, limitations: hits.length ? 'Pages using this exact word; whether any is a business in your field needs your judgement.' : 'Nothing in the first page of results for the exact name; other spellings, app stores and social accounts are not covered. Not clearance.'})];
  }};
}

                                                                                                                               
                                                                                                                        
                                                                                                                                         
                                                                                                                                          
                                                     
                                                                                                                                    
                                                                                                                                         
                                                                                                                                  
                                                                                                                                    
                                                                                                                          
                                                                                                                            
export const EUIPO_ENDED_STATUSES = Object.freeze(['WITHDRAWN', 'REFUSED', 'CANCELLED', 'CANCELED', 'SURRENDERED', 'EXPIRED', 'REMOVED_FROM_REGISTER', 'APPLICATION_REFUSED', 'REGISTRATION_CANCELLED']);
export function euipoQueryV1(name) {
  const k = W(name), spaced = String(name || '').trim().replace(/\s+/g, ' ').replace(/["\\]/g, '');
  return /\s/.test(spaced) ? `wordMarkSpecification.verbalElement=="*${spaced}*",wordMarkSpecification.verbalElement==*${k}*` : `wordMarkSpecification.verbalElement==*${k}*`;
}
export function euipoAdapterV1({clientId = process.env.NIME_EUIPO_CLIENT_ID || '', clientSecret = process.env.NIME_EUIPO_CLIENT_SECRET || '', fetchImpl = fetch,
  tokenUrl = process.env.NIME_EUIPO_TOKEN_URL || 'https://euipo.europa.eu/cas-server-webapp/oidc/accessToken', searchUrl = process.env.NIME_EUIPO_SEARCH_URL || 'https://api.euipo.europa.eu/trademark-search/trademarks', size = 20} = {}) {
  const label = 'EU trademarks (EUIPO)';
  if (!clientId || !clientSecret) return {id: 'euipo', label, kind: 'unsupported', async check(name) { return [F('euipo', label, W(name), 'unsupported', {limitations: 'Not connected in this installation: EUIPO API access requires an application approved in the EUIPO API portal (NAMENTUM_EUIPO_CLIENT_ID / NAMENTUM_EUIPO_CLIENT_SECRET).'})]; }};
  let token = null, until = 0;
  const auth = async () => { if (token && Date.now() < until) return token; const r = await getJson(fetchImpl, tokenUrl, {method: 'POST', headers: {'content-type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams({grant_type: 'client_credentials', client_id: clientId, client_secret: clientSecret, scope: 'uid'}).toString()}); if (r.status !== 200 || !r.json?.access_token) throw Object.assign(new Error('EUIPO authorisation failed'), {http_status: r.status}); token = r.json.access_token; until = Date.now() + 1000 * Math.max(60, Number(r.json.expires_in || 600) - 60); return token; };
  return {id: 'euipo', label, kind: 'live', async check(name) {
    const k = W(name); let tok; try { tok = await auth(); } catch (e) { return [F('euipo', label, k, transient(e.http_status ?? 0) ? 'retryable_error' : 'unknown', {http_status: e.http_status ?? null, limitations: 'EUIPO could not be reached with the configured credentials; nothing is known.'})]; }
    const query = euipoQueryV1(name), r = await getJson(fetchImpl, `${searchUrl}?query=${encodeURIComponent(query)}&size=${size}`, {headers: {accept: 'application/json', authorization: `Bearer ${tok}`, 'X-IBM-Client-Id': clientId}});
    if (transient(r.status)) return [F('euipo', label, k, 'retryable_error', {http_status: r.status, note: r.retryAfter ? `retry after ${r.retryAfter} s` : '', limitations: `Temporary failure; retry later${r.retryAfter ? ` (EUIPO asked to wait ${r.retryAfter} seconds)` : ''}.`})];
    const list = r.json?.trademarks; if (r.status !== 200 || !Array.isArray(list)) return [F('euipo', label, k, 'unknown', {http_status: r.status, limitations: 'EUIPO answered unexpectedly; nothing is known.'})];
    const ev = list.slice(0, 12).map(t => { const words = String(t.wordMarkSpecification?.verbalElement || ''), st = String(t.status || ''), endedSt = EUIPO_ENDED_STATUSES.includes(st.toUpperCase());
      return {type: 'eu_trademark_record', mark: words || (t.markFeature ? `(${String(t.markFeature).toLowerCase().replace(/_/g, ' ')} mark without words)` : ''), name: words, application_number: String(t.applicationNumber || ''), status: st, classes: (t.niceClasses || []).map(String), filing_date: String(t.applicationDate || ''), ...(t.markFeature ? {mark_feature: String(t.markFeature)} : {}), ...(endedSt ? {ended_by_register_status: st} : {}),
        link: t.applicationNumber ? `https://euipo.europa.eu/eSearch/#details/trademarks/${encodeURIComponent(t.applicationNumber)}` : ''}; });
                                                                                                                                        
                                                                  
    const exact = Number.isFinite(Number(r.json?.totalElements)), total = exact ? Number(r.json.totalElements) : list.length;
    const out = F('euipo', label, k, ev.length ? 'found' : 'no_result', {http_status: 200, evidence: ev, limitations: 'EUIPO register (EU trade marks) only; national EU registers and the Madrid system beyond EU designations are separate. Not clearance.'});
    out.query_rsql = query;
    out.totals = {similar: total, shown: ev.length, complete: exact || list.length < size, unread: Math.max(0, total - list.length), without_end_date: list.filter(t => !EUIPO_ENDED_STATUSES.includes(String(t.status || '').toUpperCase())).length + Math.max(0, total - list.length)}; return [out];
  }};
}
