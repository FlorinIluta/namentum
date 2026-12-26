                                                                                                                                
                                                                                                                                            
                                                                                                                                   
                           
  
                                                                                           
                                                                                                                                  
                                                  
                                                                                                                                      
                                                     
                                                                                                                                       
                                                                                                                                         
                                                  
                                                                 
                                                                                                                                      
            
                                                                                                                                      
                                                                                                     
                                                                                                                                       
                                                                                                                                    
                                                                                                                                        
                                                                                                                                    
                                                                                                              
                                                                                                                                            
                                                                                                                                             
                                                                                                                                         
                                                                        
                                                                                       
                                                                                                                                         
                                                                                                                                      
                                                                                                                                         
                                                                                                                               
                                                                                                                                        
                                                                                                                                        
                                                            
                                                                                                                                     
                                                                                                                                   
import crypto from 'node:crypto';
import {designCssV1, markSvgV1 as markSvg} from '../../app/ui/design_system_v1.mjs';
import {checkViewV1, plainExplainV1} from '../plain_v1.mjs';

export const REPORT_POLICY = Object.freeze({
  id: 'NIME_C6U_REPORT_V2_4', extends: 'NIME_C61_REPORT_V2', previous: 'NIME_C6S_REPORT_V2_3',
  essential_sources: Object.freeze(['uspto', 'euipo']),                                                                                
  close_similarity: .8,                                                                                                        
  disclaimer: 'Preliminary evidence only. This is not a trademark clearance, legal opinion, registrability assessment or guarantee that a domain, package or account can be obtained. Sources marked "not checked" or "unknown" were not searched or could not be read: they are not evidence that a name is free.',
});
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const STATUS_TEXT = {found: 'Found', no_result: 'No record found', unknown: 'Unknown', retryable_error: 'Try again', unsupported: 'Not checked'};
const TM = ['uspto', 'euipo'];
const recName = e => e.domain || e.mark || e.name || '';
                                                                                                                                    
                                                                                                                                         
function recordState(e) {
  if (e.cancellation_date) return `registration cancellation recorded ${e.cancellation_date}`;
  if (e.abandoned) return `abandonment recorded ${e.abandoned}`;
  if (e.ended_by_status_code) return `status code ${e.status_code}${e.status_date ? ` (${e.status_date})` : ''}: "${e.ended_by_status_code}" in the USPTO's published status-code list`;
  if (e.registration_date) return `registered ${e.registration_date}`;
  if (e.status) return `status ${e.status}${e.filing_date ? `, filed ${e.filing_date}` : ''}`;
  if (e.filing_date) return `filed ${e.filing_date}, no registration recorded`;
  return '';
}
const ended = e => !!(e.ended_in_snapshot || e.abandoned || e.cancellation_date || e.ended_by_status_code || e.ended_by_register_status);
                                                                                                                                        
                                                                                           
const CODE_WORDS = t => /^Expired/i.test(t) ? 'expired (registration not renewed)' : /^Abandoned/i.test(t) ? `abandoned (${t.replace(/^Abandoned[- ]*/i, '').toLowerCase()})` : /^Cancell?ed/i.test(t) ? `cancelled (${t.replace(/^Cancell?ed[- ]*(by )?/i, '').toLowerCase()})` : /cancel/i.test(t) ? `cancelled (${t.toLowerCase()})` : `"${t}"`;
export function plainRecordStateV1(e) {
  if (e.cancellation_date) return {kind: 'ended', how: 'cancelled', label: 'Ended in the snapshot', detail: `registration cancellation recorded ${e.cancellation_date}${e.registration_date ? ` (registered ${e.registration_date})` : ''}`};
  if (e.abandoned) return {kind: 'ended', how: 'abandoned', label: 'Ended in the snapshot', detail: `abandonment recorded ${e.abandoned}${e.filing_date ? ` (filed ${e.filing_date})` : ''}`};
  if (e.ended_by_status_code) { const w = CODE_WORDS(e.ended_by_status_code); return {kind: 'ended', how: w.split(' ')[0].replace(/^"$/, 'ended'), label: 'Ended in the snapshot', detail: `${w}; status code ${e.status_code}${e.status_date ? ` dated ${e.status_date}` : ''}`}; }
                                                                                                                
  if (e.ended_by_register_status) return {kind: 'ended', how: String(e.ended_by_register_status).toLowerCase().replace(/_/g, ' '), label: 'Ended in the register', detail: `register status ${e.ended_by_register_status}${e.filing_date ? `, filed ${e.filing_date}` : ''}`};
  if (e.registration_date) return {kind: 'registered', how: '', label: 'Registered, no end recorded', detail: `registered ${e.registration_date}${e.renewal_date ? `, renewed ${e.renewal_date}` : ''}`};
  if (e.status) return {kind: 'status', how: '', label: `Register status: ${e.status}`, detail: e.filing_date ? `filed ${e.filing_date}` : ''};
  if (e.filing_date) return {kind: 'application', how: '', label: 'Application, no registration or end recorded', detail: `filed ${e.filing_date}`};
  return {kind: 'none', how: '', label: 'No dates recorded', detail: ''};
}
                                                                                                                                       
                                                                                                   
const EU_STATES = ['austria', 'belgium', 'bulgaria', 'croatia', 'cyprus', 'czechia', 'czech republic', 'denmark', 'estonia', 'finland', 'france', 'germany', 'greece', 'hungary', 'ireland', 'italy', 'latvia', 'lithuania', 'luxembourg', 'malta', 'netherlands', 'the netherlands', 'poland', 'portugal', 'romania', 'slovakia', 'slovenia', 'spain', 'sweden'];
export function marketRegisterV1(market) {
  const m = String(market || '').toLowerCase().replace(/[.]/g, '').replace(/\s+/g, ' ').trim();
  if (['us', 'usa', 'united states', 'united states of america', 'america', 'the united states'].includes(m)) return {register: 'uspto', label: 'US trademarks (USPTO)', national_note: 'federal register only; state marks and unregistered use are not covered'};
  if (['eu', 'european union', 'the eu', 'the european union'].includes(m)) return {register: 'euipo', label: 'EU trademarks (EUIPO)', national_note: 'EU trade marks only; the national registers of EU countries are not searched'};
  if (m === 'europe') return {register: 'euipo', label: 'EU trademarks (EUIPO)', national_note: 'Europe is wider than the EU: EU trade marks cover only EU countries (the UK, Switzerland, Norway and others are not covered), and national registers are not searched'};
  if (EU_STATES.includes(m)) return {register: 'euipo', label: 'EU trademarks (EUIPO)', national_note: `EU trade marks cover ${market}; its national register is not searched`};
  return {register: '', label: '', national_note: 'no trademark register for this market is connected'};
}
                                                                                                                                           
                                                                                                                                        
export function snapshotAgeMonthsV1(coverageEnd, at) { const m = /^(\d{4})-(\d{2})/.exec(String(coverageEnd || '')), d = new Date(at); if (!m || isNaN(d)) return null; const n = (d.getUTCFullYear() - Number(m[1])) * 12 + (d.getUTCMonth() + 1) - (Number(m[2]) + 1); return n >= 0 ? n : null; }
                                                                   
const unreachable = f => f.network === 'unreachable';
                                                                                                                                  
const MATCH_ORDER = ['same_spelling', 'spelling_distance_1', 'spelling_distance_2', 'same_sound'];
const MATCH_WORDS = {same_spelling: 'with the same spelling', spelling_distance_1: 'one letter apart', spelling_distance_2: 'two letters apart', same_sound: 'with the same consonant sound pattern (a weaker match)', similar: 'similar in spelling or sound'};
const MATCH_SHORT = {same_spelling: 'same spelling', spelling_distance_1: 'one letter apart', spelling_distance_2: 'two letters apart', same_sound: 'same sound pattern'};
const W = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const matchKind = e => e.match_kind || MATCH_ORDER.find(m => (e.match || []).includes(m)) || (e._query && W(e.name || e.mark) === e._query ? 'same_spelling' : 'similar');
                                                                                                                                       
const strength = e => { const k = matchKind(e); return k === 'similar' ? 2 : MATCH_ORDER.indexOf(k); };

function assess(s) {
  const f = s.findings, found = f.filter(x => x.status === 'found'), searched = f.filter(x => x.status === 'found' || x.status === 'no_result'), notChecked = f.filter(x => x.status === 'unsupported'), failed = f.filter(x => x.status === 'unknown' || x.status === 'retryable_error');
  const close = found.flatMap(x => x.evidence.map(e => ({...e, _query: x.query ? W(x.query) : s.name_key, source: x.source, source_label: x.source_label, coverage_end: x.coverage_end || '', sim: Number(e.similarity?.score ?? e.similarity ?? 0)}))).sort((a, b) => b.sim - a.sim);
                                                                                                                                          
                                               
  const tmClose = close.filter(e => TM.includes(e.source) && (typeof e.close === 'boolean' ? e.close : (e.sim >= REPORT_POLICY.close_similarity || ['same_spelling', 'spelling_distance_1', 'same_sound'].includes(matchKind(e)))));
                                                                                                                                
                                                                                      
  const tmFound = found.filter(x => TM.includes(x.source)), withTotals = tmFound.filter(x => x.totals), allTotalsComplete = tmFound.length > 0 && tmFound.every(x => x.totals && x.totals.complete !== false && x.totals.by_match);
  const openAll = withTotals.reduce((n, x) => n + (x.totals.without_end_date || 0), 0) + tmFound.filter(x => !x.totals).reduce((n, x) => n + x.evidence.filter(e => !ended(e)).length, 0);
  let group, reason;
  if (!tmClose.length && withTotals.some(x => x.totals.close > 0)) for (const x of withTotals) for (const e of x.evidence) tmClose.push({...e, source: x.source, source_label: x.source_label, coverage_end: x.coverage_end || '', sim: Number(e.similarity?.score ?? e.similarity ?? 0)});
  const lead = [...tmClose].sort((a, b) => strength(a) - strength(b) || ended(a) - ended(b) || b.sim - a.sim)[0];
  if (tmClose.length) { group = 3; const st = recordState(lead);
    reason = `A trademark record ${MATCH_WORDS[matchKind(lead)]}: ${lead.mark || lead.name} (${lead.source_label}${lead.serial ? `, serial ${lead.serial}` : lead.application_number ? `, application ${lead.application_number}` : ''}${st ? `; ${st}` : ''}${lead.coverage_end ? `; snapshot to ${lead.coverage_end}` : ''}).`;
    for (const x of withTotals) { const t = x.totals, parts = MATCH_ORDER.filter(m => t.by_match?.[m]).map(m => `${t.by_match[m]} ${MATCH_SHORT[m]}`), more = t.complete === false;
      reason += ` ${x.source_label}: ${more ? 'at least ' : ''}${t.similar} similar record${t.similar === 1 ? '' : 's'}${parts.length ? ` (${parts.join(', ')})` : ''}${t.by_match ? `, ${more ? 'at least ' : ''}${t.without_end_date} with no abandonment, cancellation or expiry recorded` : ''}${more ? ` (the search reads at most ${t.read_cap || 'a fixed number of'} records per match type, so some were not read)` : ''}.`; }
    if (allTotalsComplete && openAll === 0) reason += ' Every similar record has an abandonment, cancellation or expiry recorded in the snapshot; check the current status before treating any as ended.'; }
                                                                                                                                        
                                                                                                                                        
                                         
  else if (found.length) { group = 2; const tmS = searched.filter(x => TM.includes(x.source)).map(x => x.source_label); reason = `Found in ${[...new Set(found.map(x => x.source_label))].join(', ')}${tmS.length ? `; no close trademark record in ${[...new Set(tmS)].join(', ')}` : ''}.`; }
  else if (failed.length) { group = 1; const off = [...new Set(failed.filter(unreachable).map(x => x.source_label))], bad = [...new Set(failed.filter(x => !unreachable(x)).map(x => x.source_label))];
    const why = `${off.length ? `${off.join(', ')} could not be reached from this computer (offline, or the network blocks it)` : ''}${off.length && bad.length ? '; ' : ''}${bad.length ? `${bad.join(', ')} could not be read` : ''}`;
    reason = searched.length ? `Nothing found where searched (${[...new Set(searched.map(x => x.source_label))].join(', ')}), but ${why}.` : `Nothing was searched: ${why}. Nothing is known about this name yet.`; }
                                                                                                                                            
                                                                                                                                           
  else { group = searched.some(x => TM.includes(x.source)) ? 0 : 1; reason = searched.length ? (n => `Nothing found in the ${n === 1 ? 'one source' : `${n} sources`} searched.`)([...new Set(searched.map(x => x.source_label))].length) : 'No source could be searched.'; }
  if (group < 3 && !searched.some(x => TM.includes(x.source))) reason += ' No trademark register was searched.';
  for (const x of f.filter(y => TM.includes(y.source) && (y.status === 'found' || y.status === 'no_result') && y.snapshot && y.coverage_verified === false)) reason += ` ${x.source_label} coverage is UNVERIFIED: the local copy did not pass the official release check, or its release was not stated.`;
  return {group, reason, unreachable: [...new Set(failed.filter(unreachable).map(x => x.source_label))], open_tm: tmClose.length ? openAll : 0, all_ended: tmClose.length > 0 && allTotalsComplete && openAll === 0, lead_strength: lead ? strength(lead) : null, close_tm: tmClose.length, found: [...new Set(found.map(x => x.source_label))], searched: [...new Set(searched.map(x => x.source_label))], not_checked: [...new Set(notChecked.map(x => x.source_label))], failed: [...new Set(failed.map(x => x.source_label))], closest: close[0] || null, fixture_sources: [...new Set(f.filter(x => x.fixture).map(x => x.source_label))]};
}
const GROUP = ['Fewest conflicts found so far', 'Incomplete evidence', 'Existing registrations or uses found', 'Possible trademark conflict'];

                                                                                                                             
function sourcesDetail(screenings) {
  const by = new Map();
  for (const s of screenings) for (const f of s.findings) {
    const k = f.group || f.source, d = by.get(k) || {key: k, source: f.source, label: f.source_label || k, searched: 0, not_checked: 0, failed: 0, fixture: false, snapshot: '', coverage: '', coverage_end: '', first_checked: '', last_checked: ''};
    if (f.status === 'found' || f.status === 'no_result') d.searched++; else if (f.status === 'unsupported') d.not_checked++; else { d.failed++; if (unreachable(f)) d.unreachable = (d.unreachable || 0) + 1; }
    if (f.fixture) d.fixture = true; if (f.snapshot || f.data_vintage) { d.snapshot = f.data_vintage || 'snapshot'; d.coverage = f.coverage || d.coverage; d.coverage_end = f.coverage_end || d.coverage_end; if (f.coverage_verified === false) d.unverified = true; }
    const t = String(f.checked_at || ''); if (t && (!d.first_checked || t < d.first_checked)) d.first_checked = t; if (t > d.last_checked) d.last_checked = t; by.set(k, d);
  }
  return [...by.values()].map(d => ({...d, how: d.fixture ? 'test data (not a real search)' : !d.searched ? (d.failed ? (d.unreachable === d.failed ? 'could not be reached from this computer (offline, or the network blocks it)' : 'could not be read') : 'not checked') : d.snapshot ? `searched in a local ${d.snapshot}${d.coverage ? ` (${d.coverage})` : ''}${d.unverified ? ' — coverage UNVERIFIED' : ''}` : 'searched live'}));
}

export function buildReportV2({project = {}, names = [], screenings: given = [], category = '', markets = [], generatedAt = new Date().toISOString(), title = 'Shortlist report'}) {
                                                                                                                                              
                                         
  const ending = f => `.${String(f.query).split('.').pop()}`, isDomain = f => f.source === 'domain_rdap', onlyCom = given.every(s => s.findings.every(f => !isDomain(f) || ending(f) === '.com'));
  const screenings = onlyCom ? given : given.map(s => ({...s, findings: s.findings.map(f => isDomain(f) ? {...f, group: `domain_rdap${ending(f)}`, source_label: `Domain ${ending(f)}`} : f)}));
  const rows = screenings.map(s => ({s, a: assess(s), n: names.find(n => n.key === s.name_key) || {}})).sort((x, y) => x.a.group - y.a.group || (x.a.group === 3 ? (y.a.all_ended - x.a.all_ended) || (y.a.lead_strength - x.a.lead_strength) : 0) || (x.a.closest?.sim ?? 0) - (y.a.closest?.sim ?? 0) || x.s.name.localeCompare(y.s.name));
  const allSources = [...new Set(screenings.flatMap(s => s.findings.map(f => f.source)))], searchedAny = new Set(screenings.flatMap(s => s.findings.filter(f => ['found', 'no_result'].includes(f.status)).map(f => f.source)));
  const missingEssential = REPORT_POLICY.essential_sources.filter(x => !searchedAny.has(x)), fixtureAny = screenings.some(s => s.findings.some(f => f.fixture));
  const detail = sourcesDetail(screenings), snapshots = detail.filter(d => d.snapshot && d.searched && !d.fixture), unverifiedAny = snapshots.some(d => d.unverified);
                                                                                                               
  const marketCoverage = markets.map(m => { const r = marketRegisterV1(m), d = detail.find(x => x.source === r.register);
    return {market: m, register: r.register || null, register_label: r.label || null, searched: !!(d && d.searched && !d.fixture), how: !r.register ? 'no register connected' : d ? d.how : 'not checked', note: r.national_note}; });
  const marketsSearched = marketCoverage.filter(x => x.searched).map(x => x.market), unreachableAny = detail.filter(d => d.unreachable).map(d => d.label);
  const next = [];
  if (missingEssential.length) next.push(`Before committing to a name, have the ${missingEssential.map(x => x === 'uspto' ? 'US (USPTO)' : 'EU (EUIPO)').join(' and ')} trademark registers searched for your goods and services, ideally by a trademark professional.`);
  for (const d of snapshots) if (d.coverage_end) { const age = snapshotAgeMonthsV1(d.coverage_end, generatedAt); next.push(`${d.label} results come from a snapshot to ${d.coverage_end}${age != null ? `, about ${age} months before this report` : ''}: search applications filed since then, and the current status of every record listed, in the office's own free trademark search before relying on a name.`); }
  if (rows.some(r => r.a.group === 3)) next.push('For names with a close trademark record, open each record\'s current status and compare its goods and services before going further; a lawyer can judge whether the marks conflict.');
  if (unreachableAny.length) next.push(`Run the checks again when this computer is online: ${unreachableAny.join(', ')} could not be reached, so nothing is known from them.`);
  if (rows.some(r => r.a.failed.length > r.a.unreachable.length)) next.push('Re-run the checks marked "Try again" or "Unknown"; they were not searched.');
  if (rows.some(r => r.s.findings.some(f => f.source === 'domain_rdap' && f.status === 'no_result' && !f.fixture))) next.push('A domain that RDAP shows as unregistered can still be premium or reserved; only a registrar can confirm you can buy it.');
  next.push('Say the finalists aloud to a few people in your market and check they can spell them after hearing them once.');
  const data = {schema: 'nime.shortlist_report.v2', policy: REPORT_POLICY.id, generated_at: generatedAt, project: {name: project.name || '', brief: project.brief || '', category: category || '', markets: markets.length ? markets : []},
    coverage: {sources: allSources, searched: [...searchedAny], missing_essential: missingEssential, comprehensive: !missingEssential.length && !fixtureAny && !unverifiedAny, fixture_data_used: fixtureAny, unverified_snapshot: unverifiedAny,
      sources_detail: detail.map(d => ({source: d.source, label: d.label, how: d.how, searched: d.searched, not_checked: d.not_checked, failed: d.failed, coverage: d.coverage, coverage_end: d.coverage_end, first_checked: d.first_checked, last_checked: d.last_checked})),
      snapshot_sources: snapshots.map(d => ({source: d.source, snapshot: d.snapshot, coverage: d.coverage, coverage_end: d.coverage_end})), markets: marketCoverage, unreachable_sources: unreachableAny},
    comparison: rows.map((r, i) => ({position: i + 1, name: r.s.name, group: GROUP[r.a.group], reason: r.a.reason, found_in: r.a.found, searched: r.a.searched, not_checked: r.a.not_checked, failed: r.a.failed, closest_record: r.a.closest ? {name: recName(r.a.closest), source: r.a.closest.source_label, similarity: r.a.closest.sim} : null})),
    names: rows.map(r => ({name: r.s.name, how_made: r.n.explain || '', ...(r.n.provenance_recorded?{original_settings:r.n.original_settings}:{}), summary: r.s.summary, findings: r.s.findings})), next_actions: next, disclaimer: REPORT_POLICY.disclaimer,
    screenings};                                                                                                  
  data.sha256 = crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
  const chip = (st, net) => `<span class="st ${esc(st)}">${esc(net === 'unreachable' ? 'Not reached' : STATUS_TEXT[st] || st)}</span>`;
  const ev = e => [recName(e), e.serial ? `serial ${e.serial}` : '', e.application_number ? `application ${e.application_number}` : '',
    ...(e.facts?.length ? e.facts : [e.registration ? `reg. ${e.registration}` : '', e.abandoned ? `abandonment recorded ${e.abandoned}` : '']),
    e.status_code ? `USPTO status code ${e.status_code}${e.status_date ? ` (${e.status_date})` : ''}` : e.status ? `status ${e.status}` : '', e.classes?.length ? `classes ${e.classes.join(', ')}` : '', e.match_kind && MATCH_SHORT[e.match_kind] ? `match: ${MATCH_SHORT[e.match_kind]}` : '',
    e.similarity && !e.domain ? `similarity ${Number(e.similarity.score ?? e.similarity).toFixed(2)}` : ''].filter(Boolean).map(esc).join(' · ') + (e.link || e.url ? ` · <a href="${esc(e.link || e.url)}">${e.type === 'us_trademark_record' ? 'current status' : 'record'}</a>` : '');
  const snapLine = f => (f.snapshot || f.data_vintage) && f.evidence?.length ? `<br><span class="small">${esc(f.data_vintage || 'snapshot')}${f.coverage ? ` (${esc(f.coverage)})` : ''}${f.coverage_end ? `; applications filed after ${esc(f.coverage_end)} are not included` : ''}${f.coverage_verified === false ? '; coverage UNVERIFIED' : ''}. Not live.</span>` : '';
                                                                                                                     
  const tmCount = f => { const st = f.evidence.map(plainRecordStateV1), endedN = st.filter(x => x.kind === 'ended').length, how = {}; for (const x of st) if (x.kind === 'ended') how[x.how] = (how[x.how] || 0) + 1;
    const t = f.totals, all = t ? `${t.similar}${t.complete === false ? '+' : ''}` : '';
    return `${f.evidence.length} record${f.evidence.length === 1 ? '' : 's'} listed below${t && t.similar > f.evidence.length ? ` of ${all} similar in the source` : ''}: ${f.evidence.length - endedN} with no end recorded, ${endedN} ended in the snapshot${endedN ? ` (${Object.entries(how).map(([k, n]) => `${n} ${k}`).join(', ')})` : ''}.`
      + (t && t.similar > f.evidence.length ? `<br><span class="small">${t.similar - f.evidence.length}${t.complete === false ? '+' : ''} further similar records in the source are not listed (${all} in all${t.by_match ? `; ${t.complete === false ? 'at least ' : ''}${t.without_end_date} with no abandonment, cancellation or expiry recorded` : ''}). The closest records are listed first.</span>` : '') + snapLine(f); };
  const tmTable = f => `<div class="tblwrap"><table class="recs"><thead><tr><th>Record</th><th>Status in the snapshot</th><th>Classes</th><th>Match</th><th></th></tr></thead><tbody>${f.evidence.map(e => { const p = plainRecordStateV1(e);
    return `<tr class="${p.kind === 'ended' ? 'ended' : ''}"><td><strong>${esc(e.mark || e.name || '')}</strong><br><span class="small">${esc([e.serial ? `serial ${e.serial}` : '', e.application_number ? `application ${e.application_number}` : '', e.registration ? `reg. ${e.registration}` : ''].filter(Boolean).join(' · '))}</span></td><td><strong>${esc(p.label)}</strong>${p.detail ? `<br><span class="small">${esc(p.detail)}</span>` : ''}</td><td class="small">${esc(e.classes?.length ? e.classes.join(', ') : '—')}</td><td class="small">${esc(e.match_kind && MATCH_SHORT[e.match_kind] ? MATCH_SHORT[e.match_kind] : e.similarity ? `similarity ${Number(e.similarity.score ?? e.similarity).toFixed(2)}` : '')}</td><td class="small">${e.link || e.url ? `<a href="${esc(e.link || e.url)}">${e.type === 'us_trademark_record' ? 'current status' : 'record'}</a>` : ''}</td></tr>`; }).join('')}</tbody></table></div><p class="small">An ended record can still matter: a mark can be revived, refiled or used without registration. The status above is what the snapshot records, not today's status; the link opens the office's current record.</p>`;
  const banner = [];
  if (!data.coverage.comprehensive) banner.push(`<strong>Not a comprehensive screening.</strong> ${missingEssential.length ? `Not searched: ${esc(missingEssential.map(x => x === 'uspto' ? 'US trademarks (USPTO)' : 'EU trademarks (EUIPO)').join(', '))}. ` : ''}${fixtureAny ? 'Some results come from test data, not real registers. ' : ''}${unverifiedAny ? 'A local register copy has UNVERIFIED coverage. ' : ''}Treat every name as unverified for trademark purposes.`);
  if (unreachableAny.length) banner.push(`<strong>Made without a connection to ${esc(unreachableAny.join(', '))}.</strong> This computer could not reach ${unreachableAny.length === 1 ? 'it' : 'them'} (offline, or the network blocks ${unreachableAny.length === 1 ? 'it' : 'them'}). Those rows say nothing about whether a name is free; run the checks again when online.`);
  for (const d of snapshots) { const age = snapshotAgeMonthsV1(d.coverage_end, generatedAt); banner.push(`${esc(d.label)} results come from a local ${esc(d.snapshot)}${d.coverage ? ` (${esc(d.coverage)})` : ''}${d.coverage_end ? `; applications filed after ${esc(d.coverage_end)} are not included${age != null && age >= 1 ? `, and the snapshot ended about ${age} months before this report, so filings and status changes since then are missing` : ''}` : ''}${d.unverified ? '; its coverage is UNVERIFIED (it did not pass the official release check, or its release was not stated)' : ''}.`); }
                                                                                                                                          
                                                                                                                                          
                                                                                                                                           
                                                                                                                                           
                                                                                                                                         
                          
  const CHIP = (cls, text) => `<span class="chip ${esc(cls)}"><i aria-hidden="true"></i>${esc(text)}</span>`;
  const viewChip = f => { const v = checkViewV1(f); return CHIP(v.cls, v.label); };
  const cell = f => { if (!f) return `<td class="mx">${CHIP('notchecked', 'Not run')}</td>`; const n = f.status === 'found' && f.evidence?.length && TM.includes(f.source) ? '' : f.status === 'found' && f.evidence?.length > 1 ? ` <span class="small">${f.evidence.length}</span>` : '';
    return `<td class="mx">${viewChip(f)}${n}</td>`; };
  const when = d => { if (!d.searched && !d.failed) return '—'; const a = String(d.first_checked || '').slice(0, 16).replace('T', ' '), z = String(d.last_checked || '').slice(0, 16).replace('T', ' '); return a ? (a === z || !z ? `${a} UTC` : `${a} to ${z} UTC`) : '—'; };
  const tmFor = r => r.s.findings.some(f => TM.includes(f.source) && (f.status === 'found' || f.status === 'no_result'));
  const tmSearchedAny = detail.some(d => TM.includes(d.source) && d.searched && !d.fixture);
  const scopeWord = d => d.fixture ? 'test data, not a real search' : d.snapshot ? `a local copy${d.coverage_end ? ` that ends ${d.coverage_end}` : ''}, not live` : 'live';
  const searchedList = detail.filter(d => d.searched).map(d => `${d.label} (${scopeWord(d)})`), notList = detail.filter(d => !d.searched).map(d => d.label);
                                                                                                                                     
                                                                                                       
  const facts = r => {
    const out = [];
    for (const f of r.s.findings.filter(x => x.status === 'found')) {
      if (TM.includes(f.source)) { const recs = f.evidence || [], lead = [...recs].sort((a, b) => strength(a) - strength(b) || ended(a) - ended(b))[0], n = f.totals?.similar ?? recs.length, plus = f.totals?.complete === false ? '+' : '';
        const st = lead ? plainRecordStateV1(lead) : null;
        out.push({tone: 'match', text: `${n}${plus} similar trademark record${n === 1 && !plus ? '' : 's'} in ${f.source_label}${f.snapshot || f.data_vintage ? ` (a local copy${f.coverage_end ? ` to ${f.coverage_end}` : ''}, not live)` : ''}${lead ? `. Closest: ${lead.mark || lead.name}, ${MATCH_WORDS[matchKind({...lead, _query: W(f.query)})] || 'similar'}${st ? `; ${st.label.toLowerCase()}` : ''}` : ''}.`}); }
      else if (f.source === 'domain_rdap') out.push({tone: 'reg', text: `${f.query} is registered: the registry has a record. Whether it is in use was not checked.`});
      else if (f.source === 'npm' || f.source === 'pypi') out.push({tone: 'reg', text: `${f.source === 'npm' ? 'An npm' : 'A PyPI'} package named “${f.query}” exists: it matters if you publish software under this name.`});
      else out.push({tone: 'reg', text: `${f.source_label}: ${f.evidence?.length || 0} result${f.evidence?.length === 1 ? '' : 's'} use the exact word; whether any is a business in your field needs your judgement.`});
    }
    if (r.a.failed.length) out.push({tone: 'unknown', text: `Could not be searched: ${r.a.failed.join(', ')}. Nothing is known from ${r.a.failed.length === 1 ? 'it' : 'them'}.`});
    if (!out.some(x => x.tone === 'match' || x.tone === 'reg') && r.a.searched.length) out.push({tone: 'none', text: `No record found in ${r.a.searched.join(', ')}. That only means nothing was found there.`});
    if (!tmFor(r)) out.push({tone: 'unknown', text: 'No trademark register was searched for this name, so nothing is known about trademarks.'});
    return out;
  };
  const nextFor = r => {
    const f = r.s.findings, out = [];
    if (r.a.group === 3) out.push('Open the current status of each close record and compare its goods and services with yours; a trademark professional can judge whether they conflict.');
    if (!tmFor(r)) out.push('Have the trademark registers for your markets searched before you commit (the office searches below are free).');
    const dom = st => f.filter(x => x.source === 'domain_rdap' && x.status === st && !x.fixture).map(x => `.${String(x.query).split('.').pop()}`), and = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`, taken = dom('found'), free = dom('no_result');
    if (taken.length) out.push(`${taken.length === 1 ? `The ${taken[0]} is` : `${and(taken)} are`} taken: decide whether another ending or a longer form will do.`);
    if (free.length) out.push(`No ${and(free)} registration record was found: confirm with a registrar before you rely on it.`);
    if (f.some(x => (x.source === 'npm' || x.source === 'pypi') && x.status === 'found')) out.push('If you will publish software, pick a different package name.');
    if (r.a.failed.length) out.push('Run the checks again when the sources can be reached.');
    return out;
  };
                                                                                                                                   
                                                           
  const priority = r => r.a.group === 3 ? {k: 'p1', t: 'Look first: close trademark records'} : r.a.failed.length ? {k: 'p2', t: 'Incomplete: re-check'} : r.a.found.length ? {k: 'p3', t: 'Registrations found'} : {k: 'p4', t: tmFor(r) ? 'Nothing found where searched' : 'Nothing found where searched; trademarks unknown'};
  const decision = rows.map(r => ({name: r.s.name, look: priority(r).t, facts: facts(r), next: nextFor(r)}));
                                                                                                                     
  const decisionData = {schema: 'nime.report_decision.v1', trademark_register_searched: tmSearchedAny, searched: searchedList, not_searched: notList, names: decision};
  const unknowns = [], noneSearched = detail.filter(d => !d.searched).map(d => d.label);
  if (noneSearched.length) unknowns.push(`Not searched for any name: ${esc(noneSearched.join(', '))}.`);
  for (const c of data.comparison) { const nc = c.not_checked.filter(x => !noneSearched.includes(x)), fl = c.failed.filter(x => !noneSearched.includes(x)); if (nc.length || fl.length) unknowns.push(`<strong>${esc(c.name)}</strong>: ${[nc.length ? `not checked in ${esc(nc.join(', '))}` : '', fl.length ? `no answer from ${esc(fl.join(', '))}` : ''].filter(Boolean).join('; ')}.`); }
  for (const d of snapshots) unknowns.push(`${esc(d.label)}: only what the local ${esc(d.snapshot)} holds${d.coverage_end ? `; anything filed or changed after ${esc(d.coverage_end)} is unknown here` : ''}.`);
  unknowns.push('Whether a name is free to use or to register for your goods and services: no source in this report answers that. “No record found” only means nothing was found in that source.');
  unknowns.push('Unregistered use, company registers, social handles, app stores and national trademark registers, unless a source above lists them.');
  const officeRows = rows.map(r => `<tr><td class="nm">${esc(r.s.name)}</td><td><a href="https://tmsearch.uspto.gov/">USPTO Trademark Search</a><br><span class="q">CM:"${esc(r.s.name.toUpperCase())}" AND LD:true</span></td><td><a href="https://euipo.europa.eu/eSearch/">EUIPO eSearch plus</a> or <a href="https://www.tmdn.org/tmview/">TMview</a><br><span class="small">type “${esc(r.s.name)}”</span></td></tr>`).join('');
  const html = `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title)}: ${esc(project.name || project.brief || 'Namentum')}</title>
<style>${designCssV1()}
main{max-width:1080px;margin:0 auto;padding:36px 22px 72px}
.kick{font:12px/1.4 var(--font-mono);color:var(--muted);margin:0 0 14px;display:flex;gap:6px 16px;flex-wrap:wrap;align-items:center}.kick .mark{color:var(--brand)}
h1{font:680 clamp(30px,4.2vw,46px)/1.06 var(--font-display);letter-spacing:-.028em;margin:0 0 10px}h2{font:var(--display-weight) 27px/1.15 var(--font-display);letter-spacing:-.018em;margin:0 0 4px}
h3{font:650 12px/1.3 var(--font-ui);letter-spacing:.12em;text-transform:uppercase;margin:44px 0 0;padding-bottom:9px;border-bottom:2px solid var(--ink);display:flex;gap:12px;align-items:baseline}h3 b{font:600 12px var(--font-mono);color:var(--brand-ink);background:var(--brand);border-radius:3px;padding:2px 6px;letter-spacing:0}
h4{font:650 15px/1.3 var(--font-display);margin:26px 0 8px}
.meta{color:var(--ink2);margin:0;max-width:80ch}.toc{font-size:13px;color:var(--muted);margin:16px 0 0;display:flex;flex-wrap:wrap;gap:6px 16px}.toc a{color:inherit}
.banner{border:1px solid var(--rule);border-left:3px solid var(--warn);background:var(--surface);border-radius:6px;padding:12px 16px;margin:22px 0 0}.banner p{margin:4px 0}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:10px;border-bottom:1px solid var(--rule);vertical-align:top;font-size:14px}thead th{color:var(--muted);font:650 11px/1.3 var(--font-ui);letter-spacing:.09em;text-transform:uppercase;border-bottom:1px solid var(--rule2)}
.tblwrap{overflow-x:auto}td.nm{font:var(--display-weight) 19px/1.2 var(--font-display);letter-spacing:-.012em;white-space:nowrap}td.mx{white-space:nowrap}
.legend{display:flex;flex-wrap:wrap;gap:6px 18px;margin:10px 0 0}
.scope{background:var(--surface);border:1px solid var(--rule);border-radius:8px;padding:14px 16px;margin:16px 0 0}.scope p{margin:4px 0}
.scope .warn{color:var(--ink);border-left:3px solid var(--warn);padding-left:10px;margin-top:10px}
ol.ov{list-style:none;margin:16px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:14px}
ol.ov>li{background:var(--surface);border:1px solid var(--rule);border-radius:10px;padding:16px 16px 14px;display:flex;flex-direction:column}
.ov-h{display:flex;justify-content:space-between;gap:10px;align-items:baseline;flex-wrap:wrap}.ov-h .nm{font:var(--display-weight) 24px/1.1 var(--font-display);letter-spacing:-.02em}
.pri{font:600 11px/1.3 var(--font-ui);letter-spacing:.06em;text-transform:uppercase;padding:3px 7px;border-radius:4px;border:1px solid var(--rule2);color:var(--ink2)}
.pri.p1{color:var(--match);border-color:currentColor}.pri.p2{color:var(--warn);border-color:currentColor}
ul.facts{list-style:none;margin:12px 0 0;padding:0;font-size:13.5px}ul.facts li{padding:5px 0 5px 18px;position:relative;border-top:1px solid var(--rule)}
ul.facts li::before{content:"";position:absolute;left:0;top:11px;width:8px;height:8px;border:1.5px solid var(--muted);border-radius:2px}
ul.facts li.match::before{background:var(--match);border-color:var(--match);transform:rotate(45deg) scale(.85)}ul.facts li.reg::before{background:var(--ink);border-color:var(--ink)}ul.facts li.unknown::before{border-style:dashed;border-radius:50%;border-color:var(--warn)}
.ov-next{margin:10px 0 0;padding-top:10px;border-top:1px solid var(--rule);font-size:13.5px;color:var(--ink2)}.ov-next b{color:var(--ink)}
.name{padding:6px 0 10px}.name>h2{margin-top:34px;padding-top:16px;border-top:1px solid var(--rule2)}
a{color:var(--brand)}table.recs{margin:4px 0 6px}table.recs td{font-size:13.5px}tr.ended td{color:var(--muted)}tr.recs>td{border-bottom:0;padding-top:0}
ul.plain{padding-left:18px;margin:12px 0 0}ul.plain li{margin:6px 0;max-width:86ch}.q{font:12.5px var(--font-mono);color:var(--ink2)}
@media (max-width:640px){main{padding:24px 16px 56px}th,td{padding:8px 6px}td.nm{font-size:17px;white-space:normal}ol.ov{grid-template-columns:1fr}.tblwrap.wide td,.tblwrap.wide th{white-space:nowrap}}
@media print{body{background:#fff;color:#000}main{padding:0}.banner,.name,tr,ol.ov>li{break-inside:avoid}a{color:#000}}</style></head><body><main>
<p class="kick">${markSvg()}<span>Namentum · ${esc(title)}</span><span>Evidence ${esc(data.sha256.slice(0, 12))}</span><span>generated ${esc(generatedAt.slice(0, 16).replace('T', ' '))} UTC</span></p>
<h1>${esc(project.name || 'Your shortlist')}</h1><p class="meta">${project.brief && project.brief !== project.name ? `${esc(project.brief)} · ` : ''}${category ? `category: ${esc(category)} · ` : ''}${markets.length ? `markets you named: ${esc(markets.join(', '))} (trademark registers searched for them: ${esc(marketsSearched.length ? marketsSearched.join(', ') : 'none')}; see “What was searched”)` : 'markets: not named'}</p>
<p class="toc"><span>Contents:</span><a href="#overview">1 Decision overview</a><a href="#cmp">2 Comparison of finalists</a><a href="#searched">3 What was searched</a><a href="#unknown">4 What remains unknown</a><a href="#names">5 Each name</a><a href="#next">6 Next steps</a></p>
${banner.length ? `<div class="banner">${banner.map(b => `<p>${b}</p>`).join('')}</div>` : ''}
<h3 id="overview"><b>1</b>Decision overview</h3>
<div class="scope"><p><strong>Searched:</strong> ${esc(searchedList.join('; ') || 'nothing')}.</p><p><strong>Not searched:</strong> ${esc(notList.join(', ') || 'none')}.</p>${tmSearchedAny ? '' : '<p class="warn"><strong>No trademark register was searched for this report.</strong> It cannot tell you whether any name conflicts with a trademark; what it found is about domains, packages and the other sources listed.</p>'}</div>
<ol class="ov">${rows.map((r, i) => { const d = decision[i], p = priority(r); return `<li><div class="ov-h"><span class="nm">${esc(r.s.name)}</span><span class="pri ${p.k}">${esc(p.t)}</span></div><ul class="facts">${d.facts.map(x => `<li class="${x.tone}">${esc(x.text)}</li>`).join('')}</ul>${d.next.length ? `<p class="ov-next"><b>Next:</b> ${esc(d.next.join(' '))}</p>` : ''}</li>`; }).join('')}</ol>
<h4>Side by side</h4><div class="tblwrap wide"><table class="glance"><thead><tr><th>Name</th>${detail.map(d => `<th>${esc(d.label)}</th>`).join('')}</tr></thead><tbody>
${rows.map(r => `<tr><td class="nm">${esc(r.s.name)}</td>${detail.map(d => cell(r.s.findings.find(f => (f.group || f.source) === d.key))).join('')}</tr>`).join('')}</tbody></table></div>
<div class="legend">${CHIP('registered', 'Taken')}${CHIP('norecord', 'Looks free')}${CHIP('norecord', 'No record found')}${CHIP('exists', 'Package exists')}${CHIP('match', 'Similar trademark records')}${CHIP('incomplete', 'Could not complete')}${CHIP('notchecked', 'Not searched')}</div>
<h3 id="cmp"><b>2</b>Comparison of finalists</h3><div class="tblwrap"><table><thead><tr><th>#</th><th>Name</th><th>Where it stands</th><th>Why</th><th>Not checked</th></tr></thead><tbody>
${data.comparison.map(c => `<tr><td class="small">${c.position}</td><td><strong>${esc(c.name)}</strong></td><td>${esc(c.group)}</td><td>${esc(c.reason)}</td><td>${esc([...c.not_checked, ...c.failed].join(', ') || 'none')}</td></tr>`).join('')}</tbody></table></div>
<h3 id="searched"><b>3</b>What was searched</h3><div class="tblwrap"><table><thead><tr><th>Source</th><th>How</th><th>Names</th><th>When</th></tr></thead><tbody>
${detail.map(d => `<tr><td>${esc(d.label)}</td><td>${esc(d.how)}</td><td class="small">${d.searched ? `${d.searched} searched` : ''}${d.not_checked ? `${d.searched ? '; ' : ''}${d.not_checked} not checked` : ''}${d.failed ? `${d.searched || d.not_checked ? '; ' : ''}${d.failed} could not be ${d.unreachable === d.failed ? 'reached' : 'read'}` : ''}</td><td class="small">${esc(when(d))}</td></tr>`).join('')}</tbody></table></div>
${marketCoverage.length ? `<h4>Your markets and the registers searched</h4><div class="tblwrap"><table><thead><tr><th>Market you named</th><th>Trademark register</th><th>Searched here</th></tr></thead><tbody>${marketCoverage.map(m => `<tr><td>${esc(m.market)}</td><td>${esc(m.register_label || '—')}<br><span class="small">${esc(m.note)}</span></td><td>${m.searched ? esc(m.how) : `<strong>Not searched</strong>${m.register ? ` <span class="small">(${esc(m.how)})</span>` : ''}`}</td></tr>`).join('')}</tbody></table></div>` : ''}
<h3 id="unknown"><b>4</b>What remains unknown</h3><ul class="plain">${unknowns.map(x => `<li>${x}</li>`).join('')}</ul>
<h3 id="names"><b>5</b>Each name</h3>
${rows.map(r => `<section class="name"><h2>${esc(r.s.name)}</h2>${r.n.provenance_recorded?`<p class="small">${r.n.original_settings?`${r.n.original_settings.brief?`Original brief: ${esc(r.n.original_settings.brief)}`:`Keywords: ${esc(r.n.original_settings.ideas.join(" + "))}`} · Direction: ${esc(r.n.original_settings.direction)}${r.n.original_settings.brief?` · Keywords: ${esc(r.n.original_settings.ideas.join(", ")||"none")}`:""} · Avoid: ${esc(r.n.original_settings.avoid.join(", ")||"none")} · Maximum length: ${esc(r.n.original_settings.maxLetters||"any")}`:"Original generation brief/settings were not recorded for this name."}</p>`:""}${r.n.explain ? `<p class="small">${esc(plainExplainV1(r.n))}</p>` : ''}<p>${esc(r.a.reason)}</p>
<div class="tblwrap"><table><thead><tr><th>Source</th><th>Searched for</th><th>Result</th><th>Records</th><th>Checked</th></tr></thead><tbody>${r.s.findings.map(f => `<tr><td>${esc(f.source_label || f.source)}${f.fixture ? ' <span class="small">(test data)</span>' : ''}</td><td class="q">${esc(f.query)}</td><td>${viewChip(f)}</td><td>${f.evidence?.length ? (TM.includes(f.source) ? tmCount(f) : f.evidence.map(e => ev(e)).join('<br>') + (f.totals && f.totals.similar > f.evidence.length ? `<br><span class="small">${f.totals.similar - f.evidence.length}${f.totals.complete === false ? '+' : ''} further similar records in the source are not listed (${f.totals.similar}${f.totals.complete === false ? '+' : ''} in all${f.totals.by_match ? `; ${f.totals.complete === false ? 'at least ' : ''}${f.totals.without_end_date} with no abandonment, cancellation or expiry recorded` : ''})</span>` : '') + snapLine(f)) : `<span class="small">${esc(f.status === 'unsupported' ? 'Not searched: this source is not connected in this installation.' : checkViewV1(f).detail || f.limitations || '')}</span>`}</td><td class="small">${esc(f.status === 'unsupported' ? '—' : String(f.checked_at || '').slice(0, 16).replace('T', ' '))}${f.snapshot ? '<br>local snapshot' : ''}</td></tr>${TM.includes(f.source) && f.evidence?.length ? `<tr class="recs"><td colspan="5">${tmTable(f)}</td></tr>` : ''}`).join('')}</tbody></table></div></section>`).join('')}
<h3 id="next"><b>6</b>Next steps</h3><ul class="plain">${next.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
<h4>Search the trademark offices yourself (free)</h4><p class="small">Namentum did not search these; they are the offices' own free search tools. In USPTO Trademark Search, paste the query shown (live marks with this wording). Similar spellings and goods and services still need a professional's judgement.</p>
<div class="tblwrap"><table><thead><tr><th>Name</th><th>United States</th><th>European Union and national offices</th></tr></thead><tbody>${officeRows}</tbody></table></div>
<!--nime:records-csv--><h3>About this report</h3><p class="small">${esc(REPORT_POLICY.disclaimer)}</p>${[...new Set(screenings.flatMap(s => s.findings.map(f => f.acknowledgement).filter(Boolean)))].map(a => `<p class="small">${esc(a)}</p>`).join('')}<p class="small">Evidence fingerprint ${esc(data.sha256.slice(0, 16))} · ${esc(REPORT_POLICY.id)}</p></main></body></html>`;
  const csv = ['position,name,where_it_stands,reason,found_in,not_checked,failed,coverage_notes', ...data.comparison.map(c => [c.position, c.name, c.group, c.reason, c.found_in.join('; '), c.not_checked.join('; '), c.failed.join('; '), snapshots.map(d => `${d.label}: ${d.snapshot}${d.coverage_end ? `, filings after ${d.coverage_end} not included` : ''}`).join('; ')].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n') + '\n';
  return {json: data, html, csv, records_csv: recordsCsvV1(data), decision: decisionData};
}

                                                                                                                                            
                                                                                                                                        
                                                                                                                          
export const RECORDS_CSV_MARKER = '<!--nime:records-csv-->';
export function recordsCsvV1(data) {
                                                                                                                                              
                                                                                                                   
  const q = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; return `"${t.replace(/"/g, '""')}"`; }, rows = [['name', 'source', 'result', 'record', 'record_number', 'status_in_source', 'status_detail', 'classes', 'match', 'similarity', 'link', 'checked_at', 'data_vintage', 'coverage_end', 'limitations']];
  const KIND = {domain_registration: 'Registered', web_result: 'Web page using the name', 'npm package': 'Existing npm package', 'PyPI project': 'Existing PyPI project'};
  for (const s of data.screenings || []) for (const f of s.findings || []) {
    const base = [s.name, f.source_label || f.source, STATUS_TEXT[f.status] || f.status];
    const tail = [f.checked_at || '', f.data_vintage || (f.fixture ? 'test data' : f.snapshot ? 'snapshot' : ''), f.coverage_end || '', f.limitations || ''];
    if (!f.evidence?.length) { rows.push([...base, '', '', f.network === 'unreachable' ? 'Not reached' : '', '', '', '', '', '', ...tail]); continue; }
    for (const e of f.evidence) { const st = TM.includes(f.source) ? plainRecordStateV1(e) : {label: KIND[e.type] || e.type || '', detail: ''};
      rows.push([...base, recName(e), e.serial || e.application_number || e.registration || '', st.label, st.detail, (e.classes || []).join(' '), e.match_kind ? MATCH_SHORT[e.match_kind] || e.match_kind : '', e.similarity != null ? Number(e.similarity.score ?? e.similarity).toFixed(2) : '', e.link || e.url || '', ...tail]); }
  }
                                                                                                               
  return `${q(`Namentum report ${String(data.sha256 || '').slice(0, 16)}, generated ${data.generated_at || ''}. Preliminary evidence, not clearance or legal advice.`)}\n` + rows.map(r => r.map(q).join(',')).join('\n') + '\n';
}
