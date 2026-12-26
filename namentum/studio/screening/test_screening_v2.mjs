#!/usr/bin/env node
                                                                                                                                 
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ingestUsptoV1, usptoBulkAdapterV1, soundKey} from './uspto_bulk_v1.mjs';
import {webSearchAdapterV1, euipoAdapterV1} from './sources_v2.mjs';
import {screenNameV1, registerAdapterV1} from './screening_v1.mjs';
import {buildReportV2} from './report_v2.mjs';
let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok   ' + n); } catch (e) { fail++; console.log('FAIL ' + n + ': ' + String(e?.stack || e).split('\n').slice(0, 2).join(' | ')); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion'); }, eq = (a, b, m = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} expected ${JSON.stringify(b)} got ${JSON.stringify(a)}`); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nime-scr-'));
                                                                                                             
fs.writeFileSync(path.join(dir, 'case_file.csv'), 'serial_no,registration_no,filing_dt,registration_dt,abandon_dt,mark_id_char,cfh_status_cd\n90000001,7000001,2021-01-04,2022-02-01,,GLADEWORKS,800\n90000002,,2023-05-02,,2024-01-10,"GLADE WORKS, INC.",602\n90000003,7000003,2019-03-03,2020-03-03,,PAWLISH,800\n90000004,,2024-06-01,,,"MULTI\nLINE",630\n');
fs.writeFileSync(path.join(dir, 'intl_class.csv'), 'serial_no,intl_class_cd\n90000001,042\n90000001,009\n90000003,044\n');
const db = path.join(dir, 'uspto.sqlite');
await t('USPTO bulk ingestion: rows, classes, multi-line quoted fields, vintage recorded', async () => { const m = await ingestUsptoV1({caseFile: path.join(dir, 'case_file.csv'), classFile: path.join(dir, 'intl_class.csv'), dbFile: db, vintage: 'SYNTHETIC-TEST'}); eq(m.marks, '4'); eq(m.vintage, 'SYNTHETIC-TEST'); });
await t('USPTO search: exact spelling, same sound and near spelling are found with serial, status code, classes and a TSDR link', async () => { const a = usptoBulkAdapterV1({dbFile: db}); eq(a.kind, 'fixture', 'C6S re-check: an index built from SYNTHETIC/FIXTURE data reports kind fixture (the shop then says test data only)'); const [f] = await a.check('Gladeworks'); eq(f.status, 'found');
  const ex = f.evidence.find(e => e.serial === '90000001'); ok(ex && ex.match.includes('same_spelling') && ex.classes.includes('042') && /tsdr\.uspto\.gov/.test(ex.link)); ok(f.evidence.some(e => e.serial === '90000002' && e.abandoned === '2024-01-10'), 'abandoned record listed, not judged'); ok(/not live/.test(f.limitations));
  const [p] = await a.check('Pawlysh'); ok(p.status === 'found' && p.evidence[0].serial === '90000003', 'sound/near spelling'); const [n] = await a.check('Zentraquil'); eq(n.status, 'no_result'); ok(/Not clearance/.test(n.limitations)); });
await t('USPTO without an index is UNSUPPORTED (nothing searched)', async () => { const [f] = await usptoBulkAdapterV1({dbFile: path.join(dir, 'none.sqlite')}).check('Glade'); eq(f.status, 'unsupported'); });
await t('sound key: qu/kw, c/k/s, ph/f', () => { eq(soundKey('Quill'), soundKey('Kwill')); eq(soundKey('Phoxa'), soundKey('Foksa')); });
const mock = routes => async (url, opt = {}) => { for (const [re, h] of routes) if (re.test(url)) { const r = h(url, opt); return {status: r.status, async json() { if (r.json === undefined) throw new Error('no json'); return r.json; }}; } throw new Error('network refused'); };
await t('web search: no key -> unsupported; exact-word hits -> found with URLs; none -> no_result; 429 -> retryable; garbage -> unknown; key never in findings', async () => {
  eq((await webSearchAdapterV1({apiKey: ''}).check('Glade'))[0].status, 'unsupported');
  const w = webSearchAdapterV1({apiKey: 'SECRET-KEY-123', fetchImpl: mock([[/q=%22Gladeworks%22/, () => ({status: 200, json: {web: {results: [{title: 'Gladeworks | Landscape design', url: 'https://gladeworks.example', description: 'x'}, {title: 'Everglades works', url: 'https://e.example'}]}}})], [/q=%22Nopehit%22/, () => ({status: 200, json: {web: {results: [{title: 'Unrelated', url: 'https://u.example'}]}}})], [/q=%22Busy%22/, () => ({status: 429})], [/q=%22Odd%22/, () => ({status: 200, json: {web: 5}})]])});
  const [f] = await w.check('Gladeworks'); eq(f.status, 'found'); eq(f.evidence.length, 1); eq((await w.check('Nopehit'))[0].status, 'no_result'); eq((await w.check('Busy'))[0].status, 'retryable_error'); eq((await w.check('Odd'))[0].status, 'unknown'); ok(!JSON.stringify(f).includes('SECRET-KEY-123')); });
await t('EUIPO: no credentials -> unsupported; auth failure -> unknown; records mapped with application number and link', async () => {
  eq((await euipoAdapterV1({clientId: '', clientSecret: ''}).check('Glade'))[0].status, 'unsupported');
  eq((await euipoAdapterV1({clientId: 'id', clientSecret: 's', fetchImpl: mock([[/accessToken/, () => ({status: 401, json: {}})]])}).check('Glade'))[0].status, 'unknown');
  const e = euipoAdapterV1({clientId: 'id', clientSecret: 's', tokenUrl: 'https://t.example/accessToken', searchUrl: 'https://s.example/tm', fetchImpl: mock([[/accessToken/, () => ({status: 200, json: {access_token: 'tok', expires_in: 600}})], [/s\.example/, () => ({status: 200, json: {trademarks: [{applicationNumber: '018000001', wordMarkSpecification: {verbalElement: 'GLADEWORK'}, status: 'REGISTERED', niceClasses: [42]}]}})]])});
  const [f] = await e.check('Gladeworks'); eq(f.status, 'found'); eq(f.evidence[0].application_number, '018000001'); ok(/eSearch/.test(f.evidence[0].link)); });
await t('report v2: missing trademark sources -> "not a comprehensive screening"; conflict ranks last with its reason; never "clear"', async () => {
  const ads = [usptoBulkAdapterV1({dbFile: db}), registerAdapterV1({id: 'euipo', label: 'EU trademarks (EUIPO)', limitations: 'not connected'})];
  const s1 = await screenNameV1('Gladeworks', ads), s2 = await screenNameV1('Zentraquil', ads), s3 = await screenNameV1('Brightmoss', [registerAdapterV1({id: 'euipo', label: 'EU trademarks (EUIPO)', limitations: 'not connected'})]);
  const r = buildReportV2({project: {name: 'Groomers', brief: 'Online booking for dog groomers'}, names: [], screenings: [s1, s2, s3], markets: ['United States']});
  ok(!r.json.coverage.comprehensive && r.json.coverage.missing_essential.includes('euipo')); eq(r.json.comparison.at(-1).name, 'Gladeworks'); ok(/A trademark record (with the same spelling|one letter apart)/.test(r.json.comparison.at(-1).reason), 'C6S review: the reason names the match type');
  ok(r.html.includes('Not a comprehensive screening') && r.html.includes('United States')); ok(!/\bis (clear|available)\b/i.test(r.html)); ok(r.csv.split('\n')[0].startsWith('position,name')); ok(r.json.next_actions.some(x => /trademark registers/.test(x)));
  const only = buildReportV2({screenings: [s3]}); ok(only.json.comparison[0].group !== 'Fewest conflicts found so far' || only.json.comparison[0].searched.length === 0, 'unsupported never becomes a positive result'); });
fs.rmSync(dir, {recursive: true, force: true});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
