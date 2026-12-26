#!/usr/bin/env node
                                                                                                                                             
                                                                                                                                          
                                                                          
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {ingestUsptoV1, usptoBulkAdapterV1, soundKey} from './uspto_bulk_v1.mjs';
import {screenNameV1, registerAdapterV1, soundKeyV1, domainAdapterV1} from './screening_v1.mjs';
import {buildReportV2} from './report_v2.mjs';
let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok   ' + n); } catch (e) { fail++; console.log('FAIL ' + n + ': ' + String(e?.stack || e).split('\n').slice(0, 2).join(' | ')); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion'); }, eq = (a, b, m = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} expected ${JSON.stringify(b)} got ${JSON.stringify(a)}`); };
const rejects = async (f, re) => { let e = null; try { await f(); } catch (x) { e = x; } ok(e, 'expected an error'); ok(re.test(String(e.message)), `error ${e.message} !~ ${re}`); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nime-c6s-'));
const P = f => path.join(dir, f);

                                                                                                                                       
function makeZip(file, entries) {
  const parts = [], central = []; let off = 0;
  for (const e of entries) {
    const data = Buffer.from(e.data), method = e.method ?? 8, comp = method === 8 ? zlib.deflateRawSync(data) : data, crc = (zlib.crc32(data) ^ (e.badCrc ? 1 : 0)) >>> 0, name = Buffer.from(e.name);
    const z64 = !!e.zip64, dd = !!e.descriptor, flags = (dd ? 8 : 0) | 0x800;
    const lx = z64 ? Buffer.alloc(20) : Buffer.alloc(0); if (z64) { lx.writeUInt16LE(1, 0); lx.writeUInt16LE(16, 2); lx.writeBigUInt64LE(BigInt(dd ? 0 : data.length), 4); lx.writeBigUInt64LE(BigInt(dd ? 0 : comp.length), 12); }
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(z64 ? 45 : 20, 4); lh.writeUInt16LE(flags, 6); lh.writeUInt16LE(method, 8); lh.writeUInt32LE(dd ? 0 : crc, 14);
    lh.writeUInt32LE(z64 ? 0xffffffff : dd ? 0 : comp.length, 18); lh.writeUInt32LE(z64 ? 0xffffffff : dd ? 0 : data.length, 22); lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(lx.length, 28);
    let ddb = Buffer.alloc(0); if (dd) { ddb = Buffer.alloc(z64 ? 24 : 16); ddb.writeUInt32LE(0x08074b50, 0); ddb.writeUInt32LE(crc, 4); if (z64) { ddb.writeBigUInt64LE(BigInt(comp.length), 8); ddb.writeBigUInt64LE(BigInt(data.length), 16); } else { ddb.writeUInt32LE(comp.length, 8); ddb.writeUInt32LE(data.length, 12); } }
    parts.push(lh, name, lx, comp, ddb);
    const cx = z64 ? Buffer.alloc(28) : Buffer.alloc(0); if (z64) { cx.writeUInt16LE(1, 0); cx.writeUInt16LE(24, 2); cx.writeBigUInt64LE(BigInt(data.length), 4); cx.writeBigUInt64LE(BigInt(comp.length), 12); cx.writeBigUInt64LE(BigInt(off), 20); }
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(45, 4); ch.writeUInt16LE(z64 ? 45 : 20, 6); ch.writeUInt16LE(flags, 8); ch.writeUInt16LE(method, 10); ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(z64 ? 0xffffffff : comp.length, 20); ch.writeUInt32LE(z64 ? 0xffffffff : data.length, 24); ch.writeUInt16LE(name.length, 28); ch.writeUInt16LE(cx.length, 30); ch.writeUInt32LE(z64 ? 0xffffffff : off, 42);
    central.push(ch, name, cx); off += lh.length + name.length + lx.length + comp.length + ddb.length;
  }
  const cd = Buffer.concat(central), z64 = entries.some(e => e.zip64), tailParts = [];
  if (z64) { const r = Buffer.alloc(56); r.writeUInt32LE(0x06064b50, 0); r.writeBigUInt64LE(44n, 4); r.writeUInt16LE(45, 12); r.writeUInt16LE(45, 14); r.writeBigUInt64LE(BigInt(entries.length), 24); r.writeBigUInt64LE(BigInt(entries.length), 32); r.writeBigUInt64LE(BigInt(cd.length), 40); r.writeBigUInt64LE(BigInt(off), 48);
    const l = Buffer.alloc(20); l.writeUInt32LE(0x07064b50, 0); l.writeBigUInt64LE(BigInt(off + cd.length), 8); l.writeUInt32LE(1, 16); tailParts.push(r, l); }
  const eo = Buffer.alloc(22); eo.writeUInt32LE(0x06054b50, 0); eo.writeUInt16LE(z64 ? 0xffff : entries.length, 8); eo.writeUInt16LE(z64 ? 0xffff : entries.length, 10); eo.writeUInt32LE(z64 ? 0xffffffff : cd.length, 12); eo.writeUInt32LE(z64 ? 0xffffffff : off, 16);
  fs.writeFileSync(file, Buffer.concat([...parts, cd, ...tailParts, eo])); return file;
}
                                                                                                                                           
const HEAD = 'serial_no,abandon_dt,reg_cancel_cd,reg_cancel_dt,filing_dt,mark_id_char,registration_dt,renewal_dt,cfh_status_cd,cfh_status_dt,registration_no,tad_file_id';
const row = o => [o.s, o.ab || '', o.cc || '', o.cd || '', o.f || '2021-01-04', /[",\n]/.test(o.m) ? `"${o.m.replace(/"/g, '""')}"` : o.m, o.r || '', o.rn || '', o.st || '630', o.sd || '2024-01-01', o.reg || '', '1'].join(',');
const BASE = [{s: '90000001', m: 'GLADEWORKS', r: '2022-02-01', reg: '7000001', st: '800', rn: '2032-02-01'}, {s: '90000002', m: 'GLADE WORKS, INC.', ab: '2024-01-10', st: '602'}, {s: '90000003', m: 'PAWLISH', r: '2020-03-03', reg: '7000003', cd: '2023-06-01', cc: '8', st: '710'}, {s: '90000004', m: 'MULTI\nLINE', st: '630'}];
const caseCsv = (rows, {bom = false, crlf = false} = {}) => (bom ? '﻿' : '') + [HEAD, ...rows.map(row)].join(crlf ? '\r\n' : '\n') + (crlf ? '\r\n' : '\n');
const classCsv = 'intl_class_cd,class_id,serial_no\n042,1,90000001\n009,2,90000001\n042,3,90000001\n044,4,90000003\n';
fs.writeFileSync(P('case_file.csv'), caseCsv(BASE)); fs.writeFileSync(P('intl_class.csv'), classCsv);

await t('C6S ingest reads the official ZIP downloads directly (deflate); the index equals the one built from the extracted CSV', async () => {
  makeZip(P('case_file.csv.zip'), [{name: 'case_file.csv', data: caseCsv(BASE)}]); makeZip(P('intl_class.csv.zip'), [{name: 'intl_class.csv', data: classCsv}]);
  const a = await ingestUsptoV1({caseFile: P('case_file.csv'), classFile: P('intl_class.csv'), dbFile: P('csv.sqlite')}), b = await ingestUsptoV1({caseFile: P('case_file.csv.zip'), classFile: P('intl_class.csv.zip'), dbFile: P('zip.sqlite')});
  eq(a.marks, '4'); eq(b.marks, '4'); eq(b.source_files[0].zip_entry, 'case_file.csv'); eq(b.source_files[0].zip_method, 8); ok(/^[0-9a-f]{64}$/.test(b.source_files[0].sha256), 'source hash recorded');
  const [fa] = await usptoBulkAdapterV1({dbFile: P('csv.sqlite')}).check('Gladeworks'), [fb] = await usptoBulkAdapterV1({dbFile: P('zip.sqlite')}).check('Gladeworks');
  eq(fb.evidence.map(e => e.serial), fa.evidence.map(e => e.serial)); eq(fb.evidence.find(e => e.serial === '90000001').classes, ['009', '042'], 'classes deduplicated and sorted'); });
await t('C6S ZIP64 records, a data descriptor and stored entries are read; a CRC mismatch or Deflate64 is refused with a clear message', async () => {
  makeZip(P('z64.zip'), [{name: 'case_file.csv', data: caseCsv(BASE), zip64: true, descriptor: true}]); eq((await ingestUsptoV1({caseFile: P('z64.zip'), dbFile: P('z64.sqlite')})).marks, '4');
  makeZip(P('stored.zip'), [{name: 'readme.txt', data: 'x'}, {name: 'case_file.csv', data: caseCsv(BASE), method: 0}]); eq((await ingestUsptoV1({caseFile: P('stored.zip'), dbFile: P('stored.sqlite')})).marks, '4');
  makeZip(P('badcrc.zip'), [{name: 'case_file.csv', data: caseCsv(BASE), badCrc: true}]); await rejects(() => ingestUsptoV1({caseFile: P('badcrc.zip'), dbFile: P('bad.sqlite')}), /CRC-32 mismatch/); ok(!fs.existsSync(P('bad.sqlite')) && !fs.existsSync(P('bad.sqlite.building')), 'nothing left behind');
  makeZip(P('d64.zip'), [{name: 'case_file.csv', data: 'x', method: 9}]); await rejects(() => ingestUsptoV1({caseFile: P('d64.zip'), dbFile: P('d64.sqlite')}), /Deflate64.*extract it/); });
await t('C6S a failed rebuild leaves the previous complete index in place; an index without its completion record, or from C6.1, is refused (unknown, nothing searched)', async () => {
  fs.copyFileSync(P('csv.sqlite'), P('keep.sqlite')); await rejects(() => ingestUsptoV1({caseFile: P('badcrc.zip'), dbFile: P('keep.sqlite')}), /CRC/); eq((await usptoBulkAdapterV1({dbFile: P('keep.sqlite')}).check('Gladeworks'))[0].status, 'found');
  fs.copyFileSync(P('csv.sqlite'), P('partial.sqlite')); { const d = new DatabaseSync(P('partial.sqlite')); d.exec("DELETE FROM meta WHERE k = 'complete'"); d.close(); }
  const [p] = await usptoBulkAdapterV1({dbFile: P('partial.sqlite')}).check('Gladeworks'); eq(p.status, 'unknown'); ok(/incomplete or was built by an older/.test(p.limitations));
  { const d = new DatabaseSync(P('c61.sqlite')); d.exec("CREATE TABLE marks(serial TEXT PRIMARY KEY, registration TEXT, mark TEXT, key TEXT, sound TEXT, len INTEGER, filing TEXT, registered TEXT, abandoned TEXT, status_code TEXT, classes TEXT DEFAULT ''); CREATE TABLE meta(k TEXT PRIMARY KEY, v TEXT); INSERT INTO marks VALUES ('1','','GLADEWORKS','gladeworks','gldwrks',10,'','','','800',''); INSERT INTO meta VALUES ('vintage','x'),('marks','1');"); d.close(); }
  eq((await usptoBulkAdapterV1({dbFile: P('c61.sqlite')}).check('Gladeworks'))[0].status, 'unknown', 'C6.1 index refused'); });
await t('C6S near spellings are complete at register scale: a mark one edit away is found among >5,000 rows sharing its first letters, and when the edit is in the first letter', async () => {
  const many = []; for (let i = 0; i < 6200; i++) many.push({s: String(91000000 + i), m: 'CO' + (i.toString(36) + 'qqqqqq').slice(0, 6).toUpperCase()});
  many.push({s: '92000001', m: 'COZMOLUX'}, {s: '92000002', m: 'BOSMOLUX'}); fs.writeFileSync(P('many.csv'), caseCsv(many)); await ingestUsptoV1({caseFile: P('many.csv'), dbFile: P('many.sqlite')});
  const [f] = await usptoBulkAdapterV1({dbFile: P('many.sqlite')}).check('Cosmolux'); const got = Object.fromEntries(f.evidence.map(e => [e.serial, e.match]));
  ok(got['92000001']?.includes('spelling_distance_1'), `COZMOLUX missing: ${JSON.stringify(got)}`); ok(got['92000002']?.includes('spelling_distance_1'), 'BOSMOLUX (first-letter edit, different sound) missing'); });
await t('C6S two-edit spellings for names of 7+ letters are found through the last two letters too; short names stay at one edit; swapped letters count as one edit', async () => {
  fs.writeFileSync(P('far.csv'), caseCsv([{s: '93000001', m: 'ZQIGHTMOSS'}, {s: '93000002', m: 'BRIGHTMSOS'}, {s: '93000003', m: 'GLXDX'}])); await ingestUsptoV1({caseFile: P('far.csv'), dbFile: P('far.sqlite')});
  const a = usptoBulkAdapterV1({dbFile: P('far.sqlite')}), [f] = await a.check('Brightmoss'), m = Object.fromEntries(f.evidence.map(e => [e.serial, e.match]));
  ok(m['93000001']?.includes('spelling_distance_2'), 'two substitutions at the start, found by the tail band'); ok(m['93000002']?.includes('spelling_distance_1'), 'neighbour swap is one edit');
  eq((await a.check('Glade'))[0].status, 'no_result', 'GLXDX is two edits from a 5-letter name: not listed'); });
await t('C6S records carry their recorded dates and facts; a corporate suffix does not lower similarity; the sound key equals the screening module\'s', async () => {
  const s = await screenNameV1('Gladeworks', [usptoBulkAdapterV1({dbFile: P('csv.sqlite')})]), ev = s.findings[0].evidence;
  const inc = ev.find(e => e.serial === '90000002'); eq(inc.name, 'GLADEWORKS', 'the matched key form (re-check note)'); eq(inc.mark, 'GLADE WORKS, INC.'); eq(inc.similarity, 1); ok(inc.ended_in_snapshot && inc.facts.includes('abandonment recorded 2024-01-10'));
  const reg = ev.find(e => e.serial === '90000001'); ok(!reg.ended_in_snapshot && reg.facts.some(x => /^registered 2022-02-01 \(reg\. 7000001\)$/.test(x)) && reg.facts.includes('renewed 2032-02-01'));
  const [p] = await usptoBulkAdapterV1({dbFile: P('csv.sqlite')}).check('Pawlish'); const c = p.evidence[0]; eq(c.cancellation_date, '2023-06-01'); ok(c.facts.some(x => /cancellation recorded 2023-06-01 \(code 8\)/.test(x)));
  for (const w of ['Gladeworks', 'Hearth', 'Phoxa', 'Quill', 'Chronos', 'Xylo', 'Thistle', 'a', 'Bh']) eq(soundKey(w), soundKeyV1(w), w); });
                                                                                                                                
const T4 = {T4: {coverage: 'synthetic test release (4 rows)', coverage_end: '2024-03', case_file_rows: 4, intl_class_rows: 4, files: {}}};
await t('C6S build record: source hashes; a release whose official row counts do not match installs nothing (review F2); --accept-count-mismatch installs it as UNVERIFIED; a matching release shows its coverage', async () => {
  const e = await ingestUsptoV1({caseFile: P('case_file.csv'), classFile: P('intl_class.csv'), dbFile: P('rel2023.sqlite'), release: '2023'}).then(() => null, x => x);
  ok(e && e.code === 'RELEASE_CHECK_FAILED' && /case_file rows 4 != official 12691941/.test(e.message), 'refused'); ok(!fs.existsSync(P('rel2023.sqlite')) && !fs.existsSync(P('rel2023.sqlite.building')), 'nothing installed or left'); eq(e.record.official_counts.case_file_rows_expected, 12691941); eq(e.record.official_counts.intl_class_rows_expected, 15068365);
  const u = await ingestUsptoV1({caseFile: P('case_file.csv'), classFile: P('intl_class.csv'), dbFile: P('unv.sqlite'), release: '2023', acceptCountMismatch: true}); eq(u.release_verified, '0'); eq(u.coverage_end, '');
  const [fu] = await usptoBulkAdapterV1({dbFile: P('unv.sqlite')}).check('Gladeworks'); eq(fu.coverage_verified, false); ok(/Coverage UNVERIFIED/.test(fu.limitations) && !/March 2024/.test(fu.coverage)); ok(/coverage is UNVERIFIED/.test(buildReportV2({screenings: [await screenNameV1('Gladeworks', [usptoBulkAdapterV1({dbFile: P('unv.sqlite')})])]}).json.comparison[0].reason));
  const m = await ingestUsptoV1({caseFile: P('case_file.csv'), classFile: P('intl_class.csv'), dbFile: P('rel.sqlite'), release: 'T4', releases: T4}); eq(m.release_verified, '1'); eq(m.coverage_end, '2024-03'); ok(/^[0-9a-f]{64}$/.test(m.source_files[1].sha256));
  const [f] = await usptoBulkAdapterV1({dbFile: P('rel.sqlite')}).check('Zentraquil'); eq(f.status, 'no_result'); ok(/applications filed after 2024-03 are not included/.test(f.limitations) && /not live/.test(f.limitations) && /Not clearance/.test(f.limitations) && !/UNVERIFIED/.test(f.limitations));
  const [g] = await usptoBulkAdapterV1({dbFile: P('rel.sqlite')}).check('Gladeworks'); eq(g.coverage_end, '2024-03'); ok(/United States Patent and Trademark Office/.test(g.acknowledgement));
  await rejects(() => ingestUsptoV1({caseFile: P('case_file.csv'), dbFile: P('x.sqlite'), release: '1999'}), /unknown release/);
  fs.writeFileSync(P('notcase.csv'), 'serial_no,intl_class_cd\n1,042\n'); await rejects(() => ingestUsptoV1({caseFile: P('notcase.csv'), dbFile: P('nc.sqlite')}), /no marks read|not the case_file table/);
  fs.writeFileSync(P('empty.csv'), HEAD + '\n'); await rejects(() => ingestUsptoV1({caseFile: P('empty.csv'), dbFile: P('empty.sqlite')}), /no marks read/); ok(!fs.existsSync(P('empty.sqlite')), 'an empty build is never installed'); });
await t('C6S a byte-order mark and Windows line ends in the official CSV are read', async () => {
  fs.writeFileSync(P('bom.csv'), caseCsv(BASE, {bom: true, crlf: true})); const m = await ingestUsptoV1({caseFile: P('bom.csv'), dbFile: P('bom.sqlite')}); eq(m.marks, '4');
  eq((await usptoBulkAdapterV1({dbFile: P('bom.sqlite')}).check('Multi line'))[0].evidence[0]?.serial, '90000004', 'multi-line mark with CRLF'); });

                            
const rel = usptoBulkAdapterV1({dbFile: P('rel.sqlite')}), euipoOff = registerAdapterV1({id: 'euipo', label: 'EU trademarks (EUIPO)', limitations: 'not connected'});
const domFix = registerAdapterV1({id: 'domain_rdap', label: 'Domain registration', fixture: {gladeworks: [{type: 'domain_registration', domain: 'gladeworks.com'}], brightmoss: [{type: 'domain_registration', domain: 'brightmoss.com'}]}, limitations: 'test data'});
await t('C6S report: a found USPTO record shows its snapshot coverage, its recorded dates and a current-status link; "What was searched" lists every source and how', async () => {
  const s1 = await screenNameV1('Gladeworks', [rel, euipoOff]), r = buildReportV2({project: {name: 'P', brief: 'b'}, screenings: [s1]});
  ok(r.html.includes('applications filed after 2024-03 are not included'), 'coverage shown with found records'); ok(r.html.includes('abandonment recorded 2024-01-10') && r.html.includes('registered 2022-02-01'), 'dates shown'); ok(/current status<\/a>/.test(r.html));
  ok(r.html.includes('What was searched') && /searched in a local snapshot/.test(r.html) && /not checked/.test(r.html)); eq(r.json.coverage.snapshot_sources[0].coverage_end, '2024-03');
  ok(r.json.coverage.sources_detail.some(d => d.source === 'euipo' && d.how === 'not checked')); ok(r.json.next_actions.some(x => /snapshot to 2024-03/.test(x))); ok(r.csv.split('\n')[0].endsWith(',coverage_notes') && r.csv.includes('filings after 2024-03 not included'));
  ok(r.html.includes('Source: United States Patent and Trademark Office'), 'acknowledgement'); ok(!/\b(clear|available)\b/i.test(r.html.replace(/not .{0,40}(clear|available)/gi, ''))); });
await t('C6S report: names whose close trademark records all carry an end date are listed before names with an open record, both as possible conflicts, with the reason saying so', async () => {
  fs.writeFileSync(P('end.csv'), caseCsv([{s: '94000001', m: 'LUMENTRA', ab: '2001-05-05', st: '602'}, {s: '94000002', m: 'VORANTIS', r: '2019-01-01', reg: '7100002', st: '800'}])); await ingestUsptoV1({caseFile: P('end.csv'), dbFile: P('end.sqlite')});
  const a = usptoBulkAdapterV1({dbFile: P('end.sqlite')}), r = buildReportV2({screenings: [await screenNameV1('Vorantis', [a]), await screenNameV1('Lumentra', [a])]});
  eq(r.json.comparison.map(c => [c.name, c.group]), [['Lumentra', 'Possible trademark conflict'], ['Vorantis', 'Possible trademark conflict']]);
  ok(/abandonment recorded 2001-05-05/.test(r.json.comparison[0].reason) && /Every similar record has an abandonment, cancellation or expiry recorded/.test(r.json.comparison[0].reason)); ok(/registered 2019-01-01/.test(r.json.comparison[1].reason) && !/Every similar record/.test(r.json.comparison[1].reason)); });
await t('C6S report: a registered domain is an existing registration (not a "use") and a name\'s own .com reads as identical, not 0.77 similar', async () => {
  const s = await screenNameV1('Brightmoss', [domFix, euipoOff]), r = buildReportV2({screenings: [s]});
  eq(r.json.comparison[0].group, 'Existing registrations or uses found'); eq(s.findings[0].evidence[0].similarity, 1); eq(r.json.comparison[0].closest_record.name, 'brightmoss.com');
  ok(/No trademark register was searched\.$/.test(r.json.comparison[0].reason), 'the reason says no trademark register was searched');
  const s2 = await screenNameV1('Zentraquil', [rel]); ok(!/No trademark register/.test(buildReportV2({screenings: [s2]}).json.comparison[0].reason), 'not said when USPTO was searched'); });
await t('C6S report: a one-edit trademark record counts as close even for a short name', async () => {
  fs.writeFileSync(P('short.csv'), caseCsv([{s: '95000001', m: 'BOXA', r: '2018-01-01', reg: '7200001'}])); await ingestUsptoV1({caseFile: P('short.csv'), dbFile: P('short.sqlite')});
  const s = await screenNameV1('Voxa', [usptoBulkAdapterV1({dbFile: P('short.sqlite')})]); ok(s.findings[0].evidence[0].similarity < .8, 'similarity under the old threshold'); eq(buildReportV2({screenings: [s]}).json.comparison[0].group, 'Possible trademark conflict'); });

                                                                         
await t('C6S review F1: totals cover every similar record, a recent live record is shown before old abandoned ones, and "every record ended" is never claimed when one is not', async () => {
  const rows = Array.from({length: 14}, (_, i) => ({s: String(71000000 + i), m: `LUMENTRA${'ABCDEFGHIJKLMN'[i]}`, f: `199${i % 10}-01-01`, ab: '2001-05-05', st: '602'})); rows.push({s: '97123456', m: 'LUMENTRO', f: '2022-01-01', r: '2023-06-06', reg: '7999999', st: '800'});
  fs.writeFileSync(P('trunc.csv'), caseCsv(rows)); await ingestUsptoV1({caseFile: P('trunc.csv'), dbFile: P('trunc.sqlite')});
  const [f] = await usptoBulkAdapterV1({dbFile: P('trunc.sqlite')}).check('Lumentra'); eq(f.totals.similar, 15); eq(f.totals.without_end_date, 1); eq(f.evidence.length, 12); eq(f.evidence[0].serial, '97123456', 'the live record leads its match kind');
  const r = buildReportV2({screenings: [await screenNameV1('Lumentra', [usptoBulkAdapterV1({dbFile: P('trunc.sqlite')})])]}), why = r.json.comparison[0].reason;
  ok(!/Every similar record/.test(why) && /15 similar records \(15 one letter apart\), 1 with no abandonment, cancellation or expiry recorded/.test(why), why); ok(/LUMENTRO/.test(why) && /registered 2023-06-06/.test(why)); ok(/3 further similar records in the source are not listed \(15 in all; 1 with no abandonment, cancellation or expiry/.test(r.html)); });
await t('C6S review F3/F9: a mark with a corporate word matches the name written together (LUMA CO = Lumaco, PEPSI CO. = Pepsico); accents are folded (ÉTOILÉ = Etoile)', async () => {
  fs.writeFileSync(P('core.csv'), caseCsv([{s: '96000001', m: 'LUMA CO', r: '2010-01-01', reg: '7300001'}, {s: '96000002', m: 'PEPSI CO.', r: '1990-01-01', reg: '7300002'}, {s: '96000003', m: 'ÉTOILÉ', r: '2015-01-01', reg: '7300003'}])); await ingestUsptoV1({caseFile: P('core.csv'), dbFile: P('core.sqlite')});
  const a = usptoBulkAdapterV1({dbFile: P('core.sqlite')});
  for (const [n, serial] of [['Lumaco', '96000001'], ['Pepsico', '96000002'], ['Etoile', '96000003'], ['Luma', '96000001']]) { const [f] = await a.check(n); const e = f.evidence.find(x => x.serial === serial); ok(e && e.match_kind === 'same_spelling', `${n}: ${JSON.stringify(f.evidence.map(x => [x.serial, x.match_kind]))}`); }
  eq(buildReportV2({screenings: [await screenNameV1('Pepsico', [a])]}).json.comparison[0].group, 'Possible trademark conflict'); });
await t('C6S review F4: a registered EU mark is described by its register status, never as "no registration recorded"', async () => {
  const eu = registerAdapterV1({id: 'euipo', label: 'EU trademarks (EUIPO)', fixture: {brightmoss: [{type: 'eu_trademark_record', mark: 'BRIGHTMOSS', name: 'BRIGHTMOSS', application_number: '018123456', status: 'REGISTERED', filing_date: '2019-10-01'}]}, limitations: 'test data'});
  const why = buildReportV2({screenings: [await screenNameV1('Brightmoss', [eu])]}).json.comparison[0].reason; ok(/status REGISTERED, filed 2019-10-01/.test(why) && !/no registration recorded/.test(why), why); });
await t('C6S review F5/N1: records with a wrong number of fields or an unterminated quote are counted and refused for a release; placeholder dates are empty', async () => {
  const bad = HEAD + '\n' + [row({s: '98000001', m: 'GOODMARK'}), '98000002,,,,2021-01-04,SMITH, JONES,,,630,2024-01-01,,1', row({s: '98000003', m: 'OTHERMARK', ab: 'NA'})].join('\n') + '\n';
  fs.writeFileSync(P('bad.csv'), bad); const m = await ingestUsptoV1({caseFile: P('bad.csv'), dbFile: P('badrows.sqlite')}); eq(m.malformed_records, '1'); eq(m.marks, '2');
  const [o] = await usptoBulkAdapterV1({dbFile: P('badrows.sqlite')}).check('Othermark'); eq(o.evidence[0].abandoned, ''); eq(o.evidence[0].ended_in_snapshot, false);
  const R3 = {R3: {coverage: 'x', coverage_end: '2024-03', case_file_rows: 3, intl_class_rows: 0, files: {}}}, e = await ingestUsptoV1({caseFile: P('bad.csv'), dbFile: P('badrel.sqlite'), release: 'R3', releases: R3}).then(() => null, x => x);
  ok(e && /1 records with a wrong number of fields/.test(e.message), 'row count matches, but a malformed record still fails the release check');
  fs.writeFileSync(P('open.csv'), HEAD + '\n' + row({s: '98000005', m: 'FINEMARK'}) + '\n98000006,,,,2021-01-04,"UNCLOSED MARK,,,630,2024-01-01,,1\n'); const u = await ingestUsptoV1({caseFile: P('open.csv'), dbFile: P('open.sqlite')}); eq(u.unterminated_records, '1'); eq(u.marks, '1');
  ok(/1 unterminated quoted records/.test(String((await ingestUsptoV1({caseFile: P('open.csv'), dbFile: P('openrel.sqlite'), release: 'R1', releases: {R1: {coverage: 'x', coverage_end: 'x', case_file_rows: 1, intl_class_rows: 0, files: {}}}}).then(() => null, x => x))?.message)), 'unterminated record fails the release check'); });
await t('C6S review F6/F7/F8: a finished build that cannot be moved into place is kept; an unusable index is "unavailable"; a build without classes says so', async () => {
  fs.mkdirSync(P('blocked.sqlite')); fs.writeFileSync(path.join(P('blocked.sqlite'), 'x'), 'x');
  const e = await ingestUsptoV1({caseFile: P('case_file.csv'), dbFile: P('blocked.sqlite')}).then(() => null, x => x); ok(e && e.code === 'INSTALL_FAILED', String(e?.message)); ok(fs.existsSync(P('blocked.sqlite.building')), 'the finished build is kept');
  fs.writeFileSync(P('garbage.sqlite'), 'not a database'); eq(usptoBulkAdapterV1({dbFile: P('garbage.sqlite')}).kind, 'unavailable'); eq(usptoBulkAdapterV1({dbFile: P('c61.sqlite')}).kind, 'unavailable');
  const [f] = await usptoBulkAdapterV1({dbFile: P('csv.sqlite')}).check('Gladeworks'); ok(/Classes are listed/.test(f.limitations)); const [g] = await usptoBulkAdapterV1({dbFile: P('z64.sqlite')}).check('Gladeworks'); ok(/Classes were not loaded into this index/.test(g.limitations)); });
await t('C6S match type: the reason says how the leading record matched; a name whose strongest match is only a sound pattern is listed before one with a spelling match', async () => {
  fs.writeFileSync(P('snd.csv'), caseCsv([{s: '99000001', m: 'MOVAIRYTE', r: '2000-01-01', reg: '7400001'}, {s: '99000002', m: 'SALTPIN', r: '2001-01-01', reg: '7400002'}])); await ingestUsptoV1({caseFile: P('snd.csv'), dbFile: P('snd.sqlite')});
  const a = usptoBulkAdapterV1({dbFile: P('snd.sqlite')}), r = buildReportV2({screenings: [await screenNameV1('Saltpine', [a]), await screenNameV1('Mivaret', [a])]});
  eq(r.json.comparison.map(c => c.name), ['Mivaret', 'Saltpine']); ok(/with the same consonant sound pattern \(a weaker match\): MOVAIRYTE/.test(r.json.comparison[0].reason)); ok(/one letter apart: SALTPIN/.test(r.json.comparison[1].reason)); ok(/>same sound pattern</.test(r.html));                                                                                               });

                                                                       
await t('C6S re-check F1: a close sound-alike record is never hidden behind non-close two-letter matches; group and lead come from the index\'s own closeness', async () => {
  const rows = ['AB', 'AC', 'AD', 'BB', 'BC', 'BD', 'CB', 'CC', 'CD', 'DB', 'DC', 'DD', 'EB'].map((x, i) => ({s: String(88000000 + i), m: `LUMENT${x}`, ab: '2001-01-01', st: '602'})); rows.push({s: '88100000', m: 'LOOMENTERA', r: '2021-01-01', reg: '7500001', st: '800'});
  fs.writeFileSync(P('hid.csv'), caseCsv(rows)); await ingestUsptoV1({caseFile: P('hid.csv'), dbFile: P('hid.sqlite')});
  const [f] = await usptoBulkAdapterV1({dbFile: P('hid.sqlite')}).check('Lumentra'); eq(f.totals.close, 1); eq(f.evidence[0].serial, '88100000', 'the close record is listed first');
  const c = buildReportV2({screenings: [await screenNameV1('Lumentra', [usptoBulkAdapterV1({dbFile: P('hid.sqlite')})])]}).json.comparison[0]; eq(c.group, 'Possible trademark conflict'); ok(/LOOMENTERA/.test(c.reason), c.reason); });
await t('C6S re-check F1: when a lookup reaches its read cap the counts are lower bounds and no "every record" statement is made', async () => {
  const rows = Array.from({length: 30}, (_, i) => ({s: String(87000000 + i), m: 'VORANTIS', ab: '2001-01-01', st: '602'})); rows.push({s: '87100000', m: 'VOORANTEES', r: '2022-01-01', reg: '7600001'}); fs.writeFileSync(P('cap.csv'), caseCsv(rows)); await ingestUsptoV1({caseFile: P('cap.csv'), dbFile: P('cap.sqlite')});
  const full = (await usptoBulkAdapterV1({dbFile: P('cap.sqlite')}).check('Vorantis'))[0]; eq(full.totals.complete, true); eq(full.totals.without_end_date, 1, 'the live sound-alike is read under the default cap');
  const a = usptoBulkAdapterV1({dbFile: P('cap.sqlite'), readCap: 20}), [f] = await a.check('Vorantis'); eq(f.totals.complete, false); ok(/read up to 20 records \(more exist\)/.test(f.note));
  const why = buildReportV2({screenings: [await screenNameV1('Vorantis', [a])]}).json.comparison[0].reason; ok(/at least \d+ similar records/.test(why) && /at least \d+ with no abandonment/.test(why) && /some were not read/.test(why) && !/Every similar record/.test(why), why); });
await t('C6S re-check F2: a snapshot installed with --accept-count-mismatch makes the report non-comprehensive and says UNVERIFIED in the banner, "What was searched" and the reason', async () => {
  const eu = registerAdapterV1({id: 'euipo', label: 'EU trademarks (EUIPO)', fixture: {}, limitations: 'test data'}); eu.kind = 'live';
  const euLive = {...eu, async check(n) { const [x] = await eu.check(n); return [{...x, fixture: false}]; }};
  const r = buildReportV2({screenings: [await screenNameV1('Gladeworks', [usptoBulkAdapterV1({dbFile: P('unv.sqlite')}), euLive])]});
  eq(r.json.coverage.comprehensive, false); eq(r.json.coverage.unverified_snapshot, true); ok(/UNVERIFIED/.test(r.json.coverage.sources_detail.find(d => d.source === 'uspto').how));
  ok(r.html.includes('Not a comprehensive screening') && /coverage is UNVERIFIED/.test(r.html) && /coverage UNVERIFIED\. Not live/.test(r.html)); ok(/unverified build/.test(usptoBulkAdapterV1({dbFile: P('unv.sqlite')}).meta.vintage)); });
await t('C6S re-check F5: an unescaped quote that merges lines with the field count intact is counted and fails a release check', async () => {
                                                                                                                       
  const raw = (sn, m) => `${sn},,,,2021-01-04,${m},,,630,2024-01-01,,1`, lines = [HEAD, raw('89000001', '6" SUBMARINE'), raw('89000002', 'ZENTRAQUIL'), raw('89000003', 'THE 12" CLUB'), raw('89000004', 'FINEMARK')].join('\n') + '\n';
  fs.writeFileSync(P('merge.csv'), lines); const m = await ingestUsptoV1({caseFile: P('merge.csv'), dbFile: P('merge.sqlite')}); ok(Number(m.suspect_merged_records) >= 1, JSON.stringify(m.problems)); ok(m.problems.some(x => /merged by an unescaped quote/.test(x)));
  const e = await ingestUsptoV1({caseFile: P('merge.csv'), dbFile: P('mergerel.sqlite'), release: 'R2', releases: {R2: {coverage: 'x', coverage_end: 'x', case_file_rows: Number(m.case_file_rows), intl_class_rows: 0, files: {}}}}).then(() => null, x => x);
  ok(e && /merged by an unescaped quote/.test(e.message), 'refused even when the row count matches'); });
await t('C6S re-check: an EU record spelled exactly like the name is a same-spelling match and leads the reason; a synthetic index reports kind fixture; similarity follows the matched key', async () => {
  const eu = registerAdapterV1({id: 'euipo', label: 'EU trademarks (EUIPO)', fixture: {lumentra: [{type: 'eu_trademark_record', mark: 'LUMENTRA', name: 'LUMENTRA', application_number: '018000777', status: 'REGISTERED', filing_date: '2020-01-01'}], vorantis: []}, limitations: 'test data'});
  const r = buildReportV2({screenings: [await screenNameV1('Lumentra', [usptoBulkAdapterV1({dbFile: P('hid.sqlite')}), eu]), await screenNameV1('Vorantis', [usptoBulkAdapterV1({dbFile: P('end.sqlite')}), eu])]});
  const lum = r.json.comparison.find(c => c.name === 'Lumentra'); ok(/A trademark record with the same spelling: LUMENTRA \(EU trademarks \(EUIPO\), application 018000777; status REGISTERED/.test(lum.reason), lum.reason);
  await ingestUsptoV1({caseFile: P('case_file.csv'), dbFile: P('synth.sqlite'), vintage: 'SYNTHETIC-TEST'}); eq(usptoBulkAdapterV1({dbFile: P('synth.sqlite')}).kind, 'fixture'); eq(usptoBulkAdapterV1({dbFile: P('csv.sqlite')}).kind, 'local_index'); const [c] = (await screenNameV1('Lumaco', [usptoBulkAdapterV1({dbFile: P('core.sqlite')})])).findings; eq(c.evidence.find(e => e.serial === '96000001').similarity, 1); });

                                                                                                                 
await t('C6S real-data patterns: status code 900 (expired) ends a record without an end date; the 0000000 registration placeholder is empty', async () => {
  fs.writeFileSync(P('real.csv'), caseCsv([{s: '72160545', m: 'NIKEO', r: '1964-06-23', reg: '0771978', st: '900', sd: '1984-09-23'}, {s: '73288768', m: 'NIKEO', ab: '1983-03-30', reg: '0000000', st: '602', sd: '1983-04-22'}, {s: '72034404', m: 'NIKEO', r: '1958-10-14', reg: '0668306', rn: '2018-10-14', st: '800', sd: '2018-02-22'}]));
  await ingestUsptoV1({caseFile: P('real.csv'), dbFile: P('real.sqlite')}); const [f] = await usptoBulkAdapterV1({dbFile: P('real.sqlite')}).check('Nikeo');
  const exp = f.evidence.find(e => e.serial === '72160545'), ab = f.evidence.find(e => e.serial === '73288768');
  ok(exp.ended_in_snapshot && /Expired/.test(exp.ended_by_status_code) && exp.facts.some(x => /status code 900 \(1984-09-23\): "Expired/.test(x)), JSON.stringify(exp.facts)); eq(ab.registration, ''); eq(f.totals.without_end_date, 1, 'only the renewed registration has no end');
  const why = buildReportV2({screenings: [await screenNameV1('Nikeo', [usptoBulkAdapterV1({dbFile: P('real.sqlite')})])]}).json.comparison[0].reason; ok(/1 with no abandonment, cancellation or expiry recorded/.test(why), why); ok(/serial 72034404; registered 1958-10-14/.test(why), 'the open registration leads'); });

                          
await t('C6S domain checks are paced (policy delay between RDAP requests) and each finding names the endpoint asked', async () => {
  const times = [], fetchImpl = async url => { times.push(Date.now()); if (/dns\.json/.test(url)) return {status: 200, async json() { return {services: [[['com'], ['https://rdap.example.test/com/v1/']]]}; }};
    const d = url.split('/').pop(); return d.startsWith('taken') ? {status: 200, async json() { return {objectClassName: 'domain', ldhName: d.toUpperCase()}; }} : {status: 404, async json() { return {}; }}; };
  const ad = domainAdapterV1({tlds: ['com'], fetchImpl, mock: '', delayMs: 120}); const [a] = await ad.check('Takenone'), [b] = await ad.check('Freeone');
  eq([a.status, b.status], ['found', 'no_result']); ok(times.length === 3 && times[2] - times[1] >= 110, `paced: ${times.map((x, i) => i ? x - times[i - 1] : 0)}`); eq(a.endpoint, 'https://rdap.example.test/com/v1/domain/takenone.com'); });

fs.rmSync(dir, {recursive: true, force: true});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
