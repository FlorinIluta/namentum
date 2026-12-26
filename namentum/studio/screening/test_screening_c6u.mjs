#!/usr/bin/env node
                                                                                                                                    
                                                                            
import {screenNameV1, domainAdapterV1, packageAdapterV1, registerAdapterV1, isUnreachableV1, UNREACHABLE_SKIP_MS} from './screening_v1.mjs';
import {buildReportV2, plainRecordStateV1, marketRegisterV1, snapshotAgeMonthsV1, REPORT_POLICY} from './report_v2.mjs';
let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok   ' + n); } catch (e) { fail++; console.log('FAIL ' + n + ': ' + String(e?.stack || e).split('\n').slice(0, 2).join(' | ')); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion'); };
const dnsFail = host => { let calls = 0; const f = async () => { calls++; const e = new TypeError('fetch failed'); e.cause = Object.assign(new Error(`getaddrinfo ENOTFOUND ${host}`), {code: 'ENOTFOUND'}); throw e; }; f.calls = () => calls; return f; };
const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');

                                                         
await t('Q7 a lookup this computer cannot reach is UNKNOWN, marked unreachable and says so in plain words (never available)', async () => {
  const s = await screenNameV1('Quorvane', [domainAdapterV1({tlds: ['com'], fetchImpl: dnsFail('rdap.verisign.com'), mock: '', delayMs: 0}), packageAdapterV1({fetchImpl: dnsFail('registry.npmjs.org')})]);
  ok(s.findings.every(f => f.status === 'unknown' && f.network === 'unreachable'), JSON.stringify(s.findings.map(f => [f.status, f.network])));
  ok(s.findings.every(f => /could not reach/.test(f.limitations) && /no internet connection, or the network blocks it/.test(f.limitations)), s.findings[0].limitations);
  ok(/^Nothing was searched: this computer could not reach Domain registration, npm packages, PyPI packages \(offline, or the network blocks them\)\. Nothing is known about this name yet\.$/.test(s.summary.text), s.summary.text);
  ok(!/Nothing found in no source/.test(s.summary.text) && s.summary.level === 'incomplete', 'old wording gone, level incomplete');
  ok(JSON.stringify(s.unreachable_sources) === JSON.stringify(['Domain registration', 'npm packages', 'PyPI packages']), JSON.stringify(s.unreachable_sources));
});
await t('Q7 after one unreachable failure the same registry is not asked again within the window (recorded as not attempted)', async () => {
  const f = dnsFail('rdap.verisign.com'); let clock = 1000; const a = domainAdapterV1({tlds: ['com', 'net'], fetchImpl: f, mock: '', delayMs: 0, now: () => clock});
  const first = await a.check('Alpha'); const callsAfterFirst = f.calls();
  const second = await a.check('Beta');
  ok(f.calls() === callsAfterFirst, `no new request for the second name (${callsAfterFirst} -> ${f.calls()})`);
  ok(second.every(x => x.status === 'unknown' && x.network === 'unreachable' && /^not attempted/.test(x.note)), JSON.stringify(second.map(x => x.note)));
  clock += UNREACHABLE_SKIP_MS + 1; await a.check('Gamma'); ok(f.calls() > callsAfterFirst, 'asked again after the window');
  ok(first.every(x => x.network === 'unreachable'), 'first failures are marked');
});
await t('Q7 a registry answer that is not a network failure keeps the old wording (no false offline claim)', async () => {
  const http500 = async () => ({status: 500, json: async () => null}), http403 = async () => ({status: 403, json: async () => null, headers: {get: () => null}});
  const p = await packageAdapterV1({fetchImpl: http403}).check('Alpha');
  ok(p.every(f => f.status === 'unknown' && !f.network && f.limitations === 'The registry could not be read; nothing is known.'), JSON.stringify(p));
  const p5 = await packageAdapterV1({fetchImpl: http500}).check('Alpha'); ok(p5.every(f => f.status === 'retryable_error' && !f.network), 'HTTP 500 stays retryable');
  ok(isUnreachableV1('network or proxy refusal: getaddrinfo ENOTFOUND x') && isUnreachableV1('timeout') && !isUnreachableV1('HTTP 403') && !isUnreachableV1('rate limited (429)'), 'classifier');
  const slow = async () => { const e = new Error('aborted'); e.name = 'AbortError'; throw e; }, ps = await packageAdapterV1({fetchImpl: slow}).check('Alpha');
  ok(ps.every(f => f.network === 'unreachable' && /or the registry did not answer in time/.test(f.limitations)), 'a timeout also says the registry may not have answered in time');
});
await t('Q7 report: "Nothing was searched" instead of "Nothing found where searched", a banner, "Not reached" chips and a next step', async () => {
  const s = await screenNameV1('Quorvane', [domainAdapterV1({tlds: ['com'], fetchImpl: dnsFail('rdap.verisign.com'), mock: '', delayMs: 0}), packageAdapterV1({fetchImpl: dnsFail('pypi.org')})]);
  const r = buildReportV2({project: {name: 'Offline', brief: 'test'}, names: [], screenings: [s]}), why = r.json.comparison[0].reason, text = strip(r.html);
  ok(!/Nothing found where searched/.test(why) && /^Nothing was searched: Domain registration, npm packages, PyPI packages could not be reached from this computer \(offline, or the network blocks it\)\./.test(why), why);
  ok(/Made without a connection to Domain registration, npm packages, PyPI packages\./.test(text) && /run the checks again when online/.test(text), 'banner');
                                                                                                                                              
  ok((r.html.slice(r.html.indexOf('id="names"')).match(/>Not reached</g) || []).length === 2 && (r.html.slice(r.html.indexOf('id="names"')).match(/>Unknown</g) || []).length === 1, 'two Not reached chips (packages) and one Unknown (the domain)');
  ok(r.json.next_actions.some(x => /Run the checks again when this computer is online/.test(x)) && !r.json.next_actions.some(x => /marked "Try again" or "Unknown"/.test(x)), JSON.stringify(r.json.next_actions));
  ok(JSON.stringify(r.json.coverage.unreachable_sources) === JSON.stringify(['Domain registration', 'npm packages', 'PyPI packages']), 'JSON coverage names unreachable sources');
  ok(r.json.coverage.sources_detail.find(d => d.source === 'domain_rdap').how === 'could not be reached from this computer (offline, or the network blocks it)', 'What was searched says how');
  ok(!/\bclear\b|\bavailable\b/i.test(why), 'never clear or available');
});
await t('Q7 a partly searched name names what was searched and what could not be reached', async () => {
  const s = await screenNameV1('Quorvane', [domainAdapterV1({tlds: ['com'], fetchImpl: dnsFail('rdap.verisign.com'), mock: '', delayMs: 0}), registerAdapterV1({id: 'uspto', label: 'US trademarks (USPTO)', fixture: {}, limitations: 'test data'})]);
  const r = buildReportV2({project: {}, names: [], screenings: [s]}), why = r.json.comparison[0].reason;
  ok(/^Nothing found where searched \(US trademarks \(USPTO\)\), but Domain registration could not be reached from this computer/.test(why), why);
  ok(/Nothing found in US trademarks \(USPTO\); not checked: Domain registration \(unknown\)\./.test(s.summary.text), s.summary.text);
});

                                                       
const rec = (o) => ({type: 'us_trademark_record', mark: 'NIKO', name: 'NIKO', serial: '70000001', registration: '', status_code: '', status_date: '', filing_date: '', registration_date: '', renewal_date: '', abandoned: '', cancellation_date: '', ended_by_status_code: '', ended_in_snapshot: false, classes: ['025'], match: ['same_spelling'], match_kind: 'same_spelling', close: true, link: 'https://tsdr.uspto.gov/#caseNumber=70000001', ...o});
const records = [
  rec({serial: '70000001', registration: '1000001', filing_date: '2010-01-04', registration_date: '2011-02-01', renewal_date: '2021-02-01'}),
  rec({serial: '70000002', filing_date: '2023-05-01'}),
  rec({serial: '70000003', registration: '0900003', filing_date: '1960-03-01', registration_date: '1964-06-23', status_code: '900', status_date: '1984-09-23', ended_by_status_code: 'Expired (Refers to registration that were not renewed.)', ended_in_snapshot: true}),
  rec({serial: '70000004', filing_date: '1999-01-01', abandoned: '2000-02-02', ended_in_snapshot: true}),
  rec({serial: '70000005', registration: '2000005', filing_date: '1990-01-01', registration_date: '1991-01-01', cancellation_date: '1997-07-07', ended_in_snapshot: true}),
  rec({serial: '70000006', filing_date: '2001-01-01', status_code: '602', status_date: '2002-02-02', ended_by_status_code: 'Abandoned-Failure to Respond', ended_in_snapshot: true}),
  rec({serial: '70000007', filing_date: '2015-01-01', registration_date: '2016-01-01'}),
  rec({serial: '70000008', filing_date: '2016-01-01', registration_date: '2017-01-01'}),
];
const usptoFinding = {source: 'uspto', source_label: 'US trademarks (USPTO)', query: 'niko', status: 'found', checked_at: '2026-11-06T10:00:00Z', snapshot: true, data_vintage: '2023 release (TEST RECORDS)', coverage: 'applications and registrations from October 1870 to March 2024', coverage_end: '2024-03', coverage_verified: true, fixture: false, evidence: records,
  totals: {similar: 30, shown: 8, complete: true, read_cap: 20000, close: 30, close_without_end_date: 20, by_match: {same_spelling: 30, spelling_distance_1: 0, spelling_distance_2: 0, same_sound: 0}, without_end_date: 20}};
const tmScreening = {schema: 'nime.screening.v1', name: 'Niko', name_key: 'niko', findings: [usptoFinding], summary: {level: 'possible_conflicts', text: 'x'}};
await t('Q2 plain status from each record\'s own fields (facts only, never live or dead)', async () => {
  const st = records.map(plainRecordStateV1);
  ok(st[0].label === 'Registered, no end recorded' && st[0].detail === 'registered 2011-02-01, renewed 2021-02-01', JSON.stringify(st[0]));
  ok(st[1].label === 'Application, no registration or end recorded' && st[1].detail === 'filed 2023-05-01', JSON.stringify(st[1]));
  ok(st[2].kind === 'ended' && st[2].how === 'expired' && st[2].detail === 'expired (registration not renewed); status code 900 dated 1984-09-23', JSON.stringify(st[2]));
  ok(st[3].how === 'abandoned' && st[3].detail === 'abandonment recorded 2000-02-02 (filed 1999-01-01)', JSON.stringify(st[3]));
  ok(st[4].how === 'cancelled' && st[4].detail === 'registration cancellation recorded 1997-07-07 (registered 1991-01-01)', JSON.stringify(st[4]));
  ok(st[5].how === 'abandoned' && /^abandoned \(failure to respond\); status code 602/.test(st[5].detail), JSON.stringify(st[5]));
  ok(!st.some(x => /\blive\b|\bdead\b/i.test(x.label + x.detail)), 'no live/dead claims');
  ok(plainRecordStateV1({mark: 'NIKO', status: 'Registered', filing_date: '2020-01-01'}).label === 'Register status: Registered', 'an EU register status is stated');
});
await t('Q2 report lists every returned record with its plain status, counts ended records by kind, keeps current-status links', async () => {
  const r = buildReportV2({project: {name: 'Records'}, names: [], screenings: [tmScreening]}), text = strip(r.html);
  ok(!/more listed in the JSON report/.test(text), 'no records hidden in the JSON report');
  for (const x of records) ok(text.includes(`serial ${x.serial}`), `record ${x.serial} listed`);
  ok(/8 records listed below of 30 similar in the source: 4 with no end recorded, 4 ended in the snapshot \(1 expired, 2 abandoned, 1 cancelled\)\./.test(text), text.slice(text.indexOf('records listed') - 20, text.indexOf('records listed') + 160));
  ok(/22 further similar records in the source are not listed \(30 in all; 20 with no abandonment, cancellation or expiry recorded\)\. The closest records are listed first\./.test(text), 'totals over all similar records');
  ok((text.match(/further similar records in the source are not listed/g) || []).length === 1 && (text.match(/applications filed after 2024-03 are not included\. Not live\./g) || []).length === 1, 'the totals and the snapshot line appear once per source');
  ok((r.html.match(/>current status<\/a>/g) || []).length === 8, 'a current-status link on every record');
  ok(/Status in the snapshot/.test(text) && /An ended record can still matter: a mark can be revived, refiled or used without registration/.test(text), 'the table header and the caution');
  ok((r.html.match(/<tr class="ended">/g) || []).length === 4, 'ended rows are marked');
  ok(r.json.policy === 'NIME_C6U_REPORT_V2_4' && REPORT_POLICY.previous === 'NIME_C6S_REPORT_V2_3', 'policy versioned');
  ok(r.json.screenings[0].findings[0].evidence.length === 8 && r.json.comparison[0].group === 'Possible trademark conflict', 'JSON contract kept');
});

                                                 
await t('Q4 markets are shown as named by the customer, with the register searched for each (never a promise)', async () => {
  ok(marketRegisterV1('United States').register === 'uspto' && marketRegisterV1('U.S.A.').register === 'uspto' && marketRegisterV1('EU').register === 'euipo', 'US and EU');
  ok(marketRegisterV1('Germany').register === 'euipo' && /national register is not searched/.test(marketRegisterV1('Germany').national_note), 'an EU member state: EU trade marks only');
  ok(marketRegisterV1('United Kingdom').register === '' && marketRegisterV1('Canada').register === '', 'no register connected for other markets');
  ok(marketRegisterV1('Europe').register === 'euipo' && /wider than the EU/.test(marketRegisterV1('Europe').national_note) && /the UK, Switzerland, Norway/.test(marketRegisterV1('Europe').national_note), '"Europe" is not read as the EU alone');
  const r = buildReportV2({project: {name: 'Markets'}, names: [], screenings: [tmScreening], markets: ['United States', 'European Union', 'Germany', 'United Kingdom']}), text = strip(r.html);
  ok(/markets you named: United States, European Union, Germany, United Kingdom \(trademark registers searched for them: United States; see “What was searched”\)/.test(text), text.slice(0, 600));
  ok(!/ · markets: United States/.test(text), 'the old header that read as a promise is gone');
  ok(/Your markets and the registers searched/.test(text) && /European Union EU trademarks \(EUIPO\) EU trade marks only; the national registers of EU countries are not searched Not searched/.test(text), 'EU row says not searched');
  ok(/United Kingdom — no trademark register for this market is connected Not searched/.test(text), 'UK row');
  const m = r.json.coverage.markets; ok(m.length === 4 && m[0].searched === true && m[1].searched === false && m[2].register === 'euipo' && m[3].register === null, JSON.stringify(m));
  const none = strip(buildReportV2({project: {}, names: [], screenings: [tmScreening], markets: []}).html); ok(/markets: not named/.test(none), 'no markets named');
  const eu = strip(buildReportV2({project: {}, names: [], screenings: [{...tmScreening, findings: []}], markets: ['European Union']}).html); ok(/trademark registers searched for them: none/.test(eu), 'nothing searched for the named markets');
});
                                                                     
await t('the report states how old a register snapshot is (months after it ends), in the banner and the next steps', async () => {
  ok(snapshotAgeMonthsV1('2024-03', '2026-11-06T10:00:00Z') === 31 && snapshotAgeMonthsV1('2024-03', '2024-04-15T00:00:00Z') === 0 && snapshotAgeMonthsV1('', '2026-11-06') === null && snapshotAgeMonthsV1('2027-01', '2026-11-06') === null, 'month arithmetic');
  const r = buildReportV2({project: {}, names: [], screenings: [tmScreening], generatedAt: '2026-11-06T10:00:00.000Z'}), text = strip(r.html);
  ok(/applications filed after 2024-03 are not included, and the snapshot ended about 31 months before this report, so filings and status changes since then are missing\./.test(text), 'banner');
  ok(r.json.next_actions.some(x => /snapshot to 2024-03, about 31 months before this report: search applications filed since then, and the current status of every record listed, in the office's own free trademark search/.test(x)), JSON.stringify(r.json.next_actions));
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
