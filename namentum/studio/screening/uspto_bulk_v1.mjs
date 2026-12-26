#!/usr/bin/env node
                                                                                                                                       
  
                                                                                                                                           
                                                                                                                                                                                                                                  
                                                                                                                                         
                                                                                                                                              
                                                                                                                                          
                                                                                                                                     
  
                                                                                                                                        
                                                                                                                                           
                                                                                                                                           
                                                                                                                                           
                                                                                                                                            
                                                                                                                      
  
                                                           
                                                                                                                                       
                                                                                       
                                                                                                                                          
                                                                                                  
                                                                                                         
                                                                                                                            
                                                                                                                                        
              
                                                                    
                                                                                          
                                                                                                                                        
                                                                                                                                 
                                                                                                                            
                                                                                                                                 
                                                                                                 
                                                                                                                  
                                                                                                                                      
                                                                                                                                       
                                                   
                                                                                                                                         
                                                                                                                                      
                                                                                                                                         
                                                                                                                                    
                                         
  
                                                                                                                                                          
                                                                                                 
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import {Readable, Transform, pipeline} from 'node:stream';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';

export const USPTO_BULK_POLICY = Object.freeze({
  id: 'NIME_C6S_USPTO_BULK_V3', index_schema: '3',
  source: 'USPTO Trademark Case Files Dataset (bulk CSV)',
  source_page: 'https://www.uspto.gov/ip-policy/economic-research/research-datasets/trademark-case-files-dataset',
  acknowledgement: 'Source: United States Patent and Trademark Office, www.uspto.gov (Trademark Case Files Dataset; Graham, Marco and Miller 2018, doi:10.1111/jems.12035). Namentum is not affiliated with or endorsed by the USPTO.',
                                                                                                                                                                      
  releases: Object.freeze({'2023': Object.freeze({coverage: 'applications and registrations from October 1870 to March 2024', coverage_end: '2024-03', case_file_rows: 12691941, intl_class_rows: 15068365, files: Object.freeze({case_file: 'case_file.csv.zip', intl_class: 'intl_class.csv.zip'})})}),
  search: Object.freeze({max_hits: 12, distance2_min_length: 7, in_batch: 400, read_cap: 20000, close_distance2_min_length: 10}),
                                                                                                                                       
                                                                                                                                               
                                                                                                                                         
                                                                                                  
  status_list: 'USPTO status-code list (Official Gazette notice of December 3, 1990)',
                                                                                                                                    
                                                                                                                                       
                                                                                                                                            
                                                                           
  status_list_daily: 'USPTO Trademarks Application Daily XML documentation, Table 1',
  ended_status: Object.freeze({'600': 'Abandoned-Incomplete', '601': 'Abandoned-Express', '602': 'Abandoned-Failure to Respond', '603': 'Abandoned-After ex parte Appeal', '604': 'Abandoned-After inter partes decision', '605': 'Abandoned-After Publication', '606': 'Abandoned-No Statement of Use filed', '607': 'Abandoned-Defective Statement of use', '608': 'Abandoned-After Petition Decision', '609': 'Abandoned-Defective Divided Application', '614': 'Abandoned-Petition to revive denied', '618': 'Abandoned File-Backfile',
    '710': 'Cancelled-Section 8', '711': 'Cancelled-Section 7(d)', '712': 'Cancelled by court Order under Section 37', '713': 'Cancelled-Section 18', '714': 'Cancelled-Section 24', '716': 'Inadvertently issued registration number-Cancelled', '900': 'Expired (Refers to registration that were not renewed.)',
    '401': 'IR CANCELLED - NO TRANSFORMATION FILED', '402': 'IR CANCELLED--CASE ABANDONED/CANCELLED', '626': 'REGISTERED - BACKFILE CANCELLED OR EXPIRED'}),
  ended_status_daily_table: Object.freeze(['401', '402', '626']),
});

                                                                                                                                  
const FOLD = {'ß': 'ss', 'æ': 'ae', 'œ': 'oe', 'ø': 'o', 'đ': 'd', 'ł': 'l', 'þ': 'th', 'ð': 'd'};
const W = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[ßæœøđłþð]/g, c => FOLD[c]).replace(/[^a-z0-9]/g, '');
                                                      
const V = v => { const t = String(v ?? '').trim(); return /^(\.|na|n\/a|null|nan|none|nat)$/i.test(t) ? '' : t; };
                                                                                                                                    
export function soundKey(s) { let k = W(s).replace(/qu/g, 'kw').replace(/ph/g, 'f').replace(/ck|q/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/x/g, 'ks').replace(/z/g, 's').replace(/y/g, 'i').replace(/(.)\1+/g, '$1'); return k ? k[0] + k.slice(1).replace(/[aeiouh]/g, '') : ''; }
                                                                                                                                       
export const markCore = m => String(m || '').replace(/[,.]?\s+(inc|llc|ltd|limited|corp|corporation|co|company|gmbh|plc)\.?$/i, '').trim() || String(m || '');
                                                                                                                          
export function osaDistance(a, b, max = Infinity) {
  const m = a.length, n = b.length; if (Math.abs(m - n) > max) return max + 1;
  let p2 = null, p = Array.from({length: n + 1}, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; let lo = c[0];
    for (let j = 1; j <= n; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1); c[j] = v; if (v < lo) lo = v; }
    if (lo > max) return max + 1; p2 = p; p = c; }
  return p[n];
}
const ALPHA = 'abcdefghijklmnopqrstuvwxyz0123456789';
                                                                                                                                   
export function editsOneV1(k) { const out = new Set();
  for (let i = 0; i <= k.length; i++) { for (const c of ALPHA) out.add(k.slice(0, i) + c + k.slice(i));
    if (i < k.length) { out.add(k.slice(0, i) + k.slice(i + 1)); for (const c of ALPHA) if (c !== k[i]) out.add(k.slice(0, i) + c + k.slice(i + 1)); if (i + 1 < k.length) out.add(k.slice(0, i) + k[i + 1] + k[i] + k.slice(i + 2)); } }
  out.delete(k); out.delete(''); return [...out]; }

                                                                                                                      
export function zipEntriesV1(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size, tl = Math.min(size, 65557), tail = Buffer.alloc(tl); fs.readSync(fd, tail, 0, tl, size - tl);
    let e = -1; for (let i = tl - 22; i >= 0; i--) if (tail.readUInt32LE(i) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error(`${path.basename(file)} is not a ZIP file (no end-of-central-directory record)`);
    let count = tail.readUInt16LE(e + 10), cdSize = tail.readUInt32LE(e + 12), cdOff = tail.readUInt32LE(e + 16);
    if (count === 0xffff || cdSize === 0xffffffff || cdOff === 0xffffffff) {
      const loc = e - 20; if (loc < 0 || tail.readUInt32LE(loc) !== 0x07064b50) throw new Error('ZIP64 end-of-central-directory locator missing');
      const rec = Buffer.alloc(56); fs.readSync(fd, rec, 0, 56, Number(tail.readBigUInt64LE(loc + 8))); if (rec.readUInt32LE(0) !== 0x06064b50) throw new Error('ZIP64 end-of-central-directory record missing');
      count = Number(rec.readBigUInt64LE(32)); cdSize = Number(rec.readBigUInt64LE(40)); cdOff = Number(rec.readBigUInt64LE(48));
    }
    const cd = Buffer.alloc(cdSize); fs.readSync(fd, cd, 0, cdSize, cdOff); const entries = []; let p = 0;
    for (let k = 0; k < count; k++) {
      if (cd.readUInt32LE(p) !== 0x02014b50) throw new Error('damaged ZIP central directory');
      const flags = cd.readUInt16LE(p + 8), method = cd.readUInt16LE(p + 10), crc = cd.readUInt32LE(p + 16), nl = cd.readUInt16LE(p + 28), xl = cd.readUInt16LE(p + 30), cl = cd.readUInt16LE(p + 32);
      let comp = cd.readUInt32LE(p + 20), uncomp = cd.readUInt32LE(p + 24), offset = cd.readUInt32LE(p + 42);
      const name = cd.toString(flags & 0x800 ? 'utf8' : 'latin1', p + 46, p + 46 + nl);
      for (let x = p + 46 + nl, xe = x + xl; x + 4 <= xe; x += 4 + cd.readUInt16LE(x + 2)) if (cd.readUInt16LE(x) === 1) {                                
        let q = x + 4; if (uncomp === 0xffffffff) { uncomp = Number(cd.readBigUInt64LE(q)); q += 8; } if (comp === 0xffffffff) { comp = Number(cd.readBigUInt64LE(q)); q += 8; } if (offset === 0xffffffff) offset = Number(cd.readBigUInt64LE(q)); }
      entries.push({name, method, flags, crc, comp, uncomp, offset}); p += 46 + nl + xl + cl;
    }
    return {size, entries};
  } finally { fs.closeSync(fd); }
}
function crcCheck(entry) { let crc = 0, n = 0;
  return new Transform({transform(chunk, _e, cb) { crc = zlib.crc32(chunk, crc); n += chunk.length; cb(null, chunk); },
    flush(cb) { if (n !== entry.uncomp) return cb(new Error(`ZIP entry ${entry.name}: ${n} bytes read, ${entry.uncomp} expected (damaged or truncated download)`)); if ((crc >>> 0) !== (entry.crc >>> 0)) return cb(new Error(`ZIP entry ${entry.name}: CRC-32 mismatch (damaged download)`)); cb(); }}); }
                                                                                                                                              
export function openCsvSourceV1(file, {expect = '', ext = 'csv'} = {}) {
  if (!file || !fs.existsSync(file)) throw new Error(`source file not found: ${file || '(none given)'}`);
  if (!/\.zip$/i.test(file)) return {stream: fs.createReadStream(file), entry: null};
  const want = new RegExp(`\\.${ext}$`, 'i'), {entries} = zipEntriesV1(file), csvs = entries.filter(x => want.test(x.name) && !x.name.endsWith('/'));
  const entry = csvs.length === 1 ? csvs[0] : csvs.find(x => path.basename(x.name).toLowerCase() === expect.toLowerCase());
  if (!entry) throw new Error(`${path.basename(file)}: expected one .${ext} inside, found ${csvs.map(x => x.name).join(', ') || 'none'}`);
  if (entry.flags & 1) throw new Error(`${entry.name} is encrypted; not supported`);
  if (entry.method !== 0 && entry.method !== 8) throw new Error(`${entry.name} uses ZIP compression method ${entry.method}${entry.method === 9 ? ' (Deflate64)' : ''}, which Namentum does not read; extract it with your system's unzip tool and pass the .csv instead`);
  const h = Buffer.alloc(30), fd = fs.openSync(file, 'r'); try { fs.readSync(fd, h, 0, 30, entry.offset); } finally { fs.closeSync(fd); }
  if (h.readUInt32LE(0) !== 0x04034b50) throw new Error(`${entry.name}: damaged ZIP local header`);
  const start = entry.offset + 30 + h.readUInt16LE(26) + h.readUInt16LE(28);
  const raw = entry.comp ? fs.createReadStream(file, {start, end: start + entry.comp - 1}) : Readable.from([]);
  const parts = [raw, ...(entry.method === 8 ? [zlib.createInflateRaw()] : []), crcCheck(entry)];
  const out = pipeline(...parts, () => {}); return {stream: out, entry};
}
                                                                                                               
function splitCsv(line) { if (!line.includes('"')) return line.split(','); const out = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const ch = line[i]; if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; }
async function* csvRows(stream, stats) {
  const rl = readline.createInterface({input: stream, crlfDelay: Infinity}); let header = null, buf = '', quotes = 0, failure = null;
  stream.on('error', e => { failure = e; rl.close(); });
  for await (const line of rl) {
    buf = buf ? buf + '\n' + line : line; for (let i = line.indexOf('"'); i >= 0; i = line.indexOf('"', i + 1)) quotes++; if (quotes % 2) continue;
    const cells = splitCsv(buf); buf = ''; quotes = 0;
    if (!header) { header = cells.map((h, i) => (i ? h : h.replace(/^﻿/, '')).trim().toLowerCase()); continue; }
    stats.rows++; if (cells.length !== header.length) { stats.malformed = (stats.malformed || 0) + 1; continue; }                                                            
                                                                                                                                        
                                                                                                                       
    if (cells.some(c => c.includes('\n') && /\n\s*\d{8},/.test(c))) stats.suspect_merged = (stats.suspect_merged || 0) + 1;
    yield Object.fromEntries(header.map((h, i) => [h, cells[i] ?? '']));
  }
  if (failure) throw failure;
  if (buf) stats.unterminated++;
  if (!header) throw new Error('the source has no header row');
  stats.header = header;
}
async function fileSha256(file) { const h = crypto.createHash('sha256'); for await (const c of fs.createReadStream(file)) h.update(c); return h.digest('hex'); }

export function openUsptoIndexV1(dbFile) {
  fs.mkdirSync(path.dirname(dbFile), {recursive: true}); const db = new DatabaseSync(dbFile);
  db.exec(`CREATE TABLE IF NOT EXISTS marks(serial TEXT, registration TEXT, mark TEXT, key TEXT, key2 TEXT, sound TEXT, len INTEGER, head TEXT, tail TEXT, filing TEXT, registered TEXT,
      renewed TEXT, abandoned TEXT, cancelled TEXT, cancel_code TEXT, status_code TEXT, status_date TEXT);
    CREATE TABLE IF NOT EXISTS intl(serial TEXT, cls TEXT); CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);`);
  return db;
}
const INDEXES = `CREATE INDEX marks_serial ON marks(serial); CREATE INDEX marks_key ON marks(key); CREATE INDEX marks_key2 ON marks(key2) WHERE key2 <> ''; CREATE INDEX marks_sound ON marks(sound);
  CREATE INDEX marks_head ON marks(head, len); CREATE INDEX marks_tail ON marks(tail, len); CREATE INDEX intl_serial ON intl(serial);`;
const rmDb = f => { for (const x of [f, f + '-wal', f + '-shm', f + '-journal']) fs.rmSync(x, {force: true}); };

                                                                                                                                         
                                                                                                                              
export async function ingestUsptoV1({caseFile, classFile = '', dbFile, vintage = '', release = '', acceptCountMismatch = false, releases = USPTO_BULK_POLICY.releases, log = () => {}}) {
  if (!caseFile || !dbFile) throw new Error('ingest needs --case-file and --db');
  const rel = release ? releases[release] : null; if (release && !rel) throw new Error(`unknown release ${release}; known: ${Object.keys(releases).join(', ')}`);
  const started = Date.now(), tmp = dbFile + '.building'; rmDb(tmp); const db = openUsptoIndexV1(tmp);
  db.exec('PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF; PRAGMA temp_store=MEMORY; PRAGMA cache_size=-200000;');
  const files = []; let built = false;
  try {
    if (!fs.existsSync(caseFile)) throw new Error(`source file not found: ${caseFile}`);
    const caseSha = await fileSha256(caseFile), cs = {rows: 0, unterminated: 0, malformed: 0, suspect_merged: 0}, src = openCsvSourceV1(caseFile, {expect: 'case_file.csv'}); files.push({role: 'case_file', file: path.basename(caseFile), bytes: fs.statSync(caseFile).size, sha256: caseSha, zip_entry: src.entry?.name || '', zip_method: src.entry?.method ?? null, zip_uncompressed_bytes: src.entry?.uncomp ?? null});
    const ins = db.prepare('INSERT INTO marks VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'); let indexed = 0, noMark = 0, noSerial = 0; db.exec('BEGIN');
    for await (const r of csvRows(src.stream, cs)) {
      const serial = V(r.serial_no), mark = String(r.mark_id_char || '').trim(), core = markCore(mark), key = W(core), full = W(mark);
      if (!serial) { noSerial++; continue; } if (!key) { noMark++; continue; }
      ins.run(serial, V(r.registration_no).replace(/^0+$/, ''), mark, key, full !== key ? full : '', soundKey(core), key.length, key.slice(0, 2), key.slice(-2), V(r.filing_dt), V(r.registration_dt),
        V(r.renewal_dt), V(r.abandon_dt), V(r.reg_cancel_dt), V(r.reg_cancel_cd), V(r.cfh_status_cd), V(r.cfh_status_dt));
      if (++indexed % 250000 === 0) { db.exec('COMMIT'); db.exec('BEGIN'); log(`${indexed} marks`); }
    }
    db.exec('COMMIT'); if (!cs.header.includes('serial_no') || !cs.header.includes('mark_id_char')) throw new Error(`${path.basename(caseFile)} lacks serial_no or mark_id_char: not the case_file table`);
    const ks = {rows: 0, unterminated: 0, malformed: 0, suspect_merged: 0}; let classRows = 0;
    if (classFile) {
      if (!fs.existsSync(classFile)) throw new Error(`source file not found: ${classFile}`);
      const classSha = await fileSha256(classFile), s2 = openCsvSourceV1(classFile, {expect: 'intl_class.csv'}); files.push({role: 'intl_class', file: path.basename(classFile), bytes: fs.statSync(classFile).size, sha256: classSha, zip_entry: s2.entry?.name || '', zip_method: s2.entry?.method ?? null, zip_uncompressed_bytes: s2.entry?.uncomp ?? null});
      const ic = db.prepare('INSERT INTO intl VALUES (?, ?)'); db.exec('BEGIN');
      for await (const r of csvRows(s2.stream, ks)) { const c = String(r.intl_class_cd || '').trim(), s = String(r.serial_no || '').trim(); if (s && c) { ic.run(s, c); if (++classRows % 500000 === 0) { db.exec('COMMIT'); db.exec('BEGIN'); } } }
      db.exec('COMMIT'); if (!ks.header.includes('intl_class_cd')) throw new Error(`${path.basename(classFile)} lacks intl_class_cd: not the intl_class table`);
    }
    if (!indexed) throw new Error(`${path.basename(caseFile)}: no marks read (${cs.rows} records, ${cs.malformed} malformed); nothing installed`);
    log('building search indexes'); db.exec(INDEXES); db.exec('ANALYZE');
    const official = rel ? {release, case_file_rows_expected: rel.case_file_rows, case_file_rows_read: cs.rows, case_file_rows_match: cs.rows === rel.case_file_rows,
      intl_class_rows_expected: classFile ? rel.intl_class_rows : null, intl_class_rows_read: classFile ? ks.rows : null, intl_class_rows_match: classFile ? ks.rows === rel.intl_class_rows : null} : null;
    const structure = {malformed_records: cs.malformed + ks.malformed, unterminated_records: cs.unterminated + ks.unterminated, suspect_merged_records: cs.suspect_merged + ks.suspect_merged};
    const problems = [...(official && !official.case_file_rows_match ? [`case_file rows ${cs.rows} != official ${rel.case_file_rows}`] : []), ...(official && official.intl_class_rows_match === false ? [`intl_class rows ${ks.rows} != official ${rel.intl_class_rows}`] : []),
      ...(structure.malformed_records ? [`${structure.malformed_records} records with a wrong number of fields (skipped)`] : []), ...(structure.unterminated_records ? [`${structure.unterminated_records} unterminated quoted records (lost)`] : []),
      ...(structure.suspect_merged_records ? [`${structure.suspect_merged_records} records that look like several lines merged by an unescaped quote`] : [])];
    const verified = !!rel && !problems.length;
    const meta = {policy: USPTO_BULK_POLICY.id, index_schema: USPTO_BULK_POLICY.index_schema, source: USPTO_BULK_POLICY.source, source_page: USPTO_BULK_POLICY.source_page, release: release || '',
      release_verified: verified ? '1' : '0', count_mismatch_accepted: rel && problems.length && acceptCountMismatch ? '1' : '0', integrity_problems: problems.join('; '),
      coverage: verified ? rel.coverage : '', coverage_end: verified ? rel.coverage_end : '', vintage: vintage || (rel ? (verified ? `${release} release` : `${release} release, unverified build`) : ''), ingested_at: new Date().toISOString(),
      case_file_rows: String(cs.rows), marks: String(indexed), skipped_no_mark_text: String(noMark), skipped_no_serial: String(noSerial), malformed_records: String(structure.malformed_records), unterminated_records: String(structure.unterminated_records), suspect_merged_records: String(structure.suspect_merged_records),
      intl_class_rows: classFile ? String(ks.rows) : '', class_rows_indexed: String(classRows), classes_loaded: classFile ? '1' : '0', source_files: JSON.stringify(files), official_counts: official ? JSON.stringify(official) : '',
      build_seconds: String(Math.round((Date.now() - started) / 1000)), acknowledgement: USPTO_BULK_POLICY.acknowledgement, complete: '1'};
    const put = db.prepare('INSERT OR REPLACE INTO meta(k, v) VALUES (?, ?)'); db.exec('BEGIN'); for (const [k, v] of Object.entries(meta)) put.run(k, String(v)); db.exec('COMMIT'); db.close();
    const record = {...meta, source_files: files, official_counts: official, problems};
    if (rel && problems.length && !acceptCountMismatch) { rmDb(tmp); throw Object.assign(new Error(`release ${release} check failed: ${problems.join('; ')}. Nothing was installed; the previous index (if any) is unchanged. Re-download the files, or rebuild with --accept-count-mismatch to install it with its coverage marked unverified.`), {record, code: 'RELEASE_CHECK_FAILED'}); }
    built = true;
                                                                                                                                     
                                                                                                                           
    try { for (const x of [dbFile + '-wal', dbFile + '-shm', dbFile + '-journal']) fs.rmSync(x, {force: true}); fs.renameSync(tmp, dbFile); }
    catch (e) { throw Object.assign(new Error(`the new index is complete at ${tmp}, but it could not replace ${dbFile} (${e.code || e.message}); close Namentum (Studio and service) and rename it, or run the build again`), {record, code: 'INSTALL_FAILED'}); }
    return {...record, index_bytes: fs.statSync(dbFile).size};
  } catch (e) { if (!built) { try { db.close(); } catch {} if (e.code !== 'RELEASE_CHECK_FAILED') rmDb(tmp); } throw e; }
}

                                                                                                                                            
                                                                                                              
const STRENGTH = Object.freeze({same_spelling: 0, spelling_distance_1: 1, spelling_distance_2: 2, same_sound: 3});
export const MATCH_KINDS = Object.freeze(['same_spelling', 'spelling_distance_1', 'spelling_distance_2', 'same_sound']);
export function usptoBulkAdapterV1({dbFile, maxHits = USPTO_BULK_POLICY.search.max_hits, readCap = USPTO_BULK_POLICY.search.read_cap} = {}) {
  const base = {id: 'uspto', label: 'US trademarks (USPTO bulk data, local index)'}, at = () => new Date().toISOString();
  const single = (status, limitations, kind = 'unsupported') => ({...base, kind, async check(name) { return [{source: 'uspto', source_label: 'US trademarks (USPTO)', query: W(name), status, checked_at: at(), evidence: [], limitations}]; }});
  if (!dbFile || !fs.existsSync(dbFile)) return single('unsupported', 'Not connected in this installation: no USPTO index. Build one from the official Trademark Case Files bulk data with studio/screening/uspto_bulk_v1.mjs ingest.');
  const open = () => new DatabaseSync(dbFile, {readOnly: true});
  let meta;
  try { const db = open(); try { meta = Object.fromEntries(db.prepare('SELECT k, v FROM meta').all().map(r => [r.k, r.v])); } finally { db.close(); } }
  catch (e) { return single('unknown', `The local USPTO index could not be read (${String(e?.message || e).slice(0, 120)}); nothing is known. Rebuild it with studio/screening/uspto_bulk_v1.mjs ingest.`, 'unavailable'); }
  if (meta.complete !== '1' || meta.index_schema !== USPTO_BULK_POLICY.index_schema) return single('unknown', 'The local USPTO index is incomplete or was built by an older Namentum version; nothing is known. Rebuild it with studio/screening/uspto_bulk_v1.mjs ingest.', 'unavailable');
  if (meta.release && meta.release_verified !== '1' && meta.count_mismatch_accepted !== '1') return single('unknown', `The local USPTO index failed its release check (${meta.integrity_problems || 'unknown'}); nothing is known. Rebuild it.`, 'unavailable');
  const fixture = /^FIXTURE|SYNTHETIC/i.test(meta.vintage || '') || /^FIXTURE/.test(meta.source || '');
                                                                                                                                          
  const daily = meta.daily_last ? {n: Number(meta.daily_files_applied || 0), last: meta.daily_last, gaps: Number(meta.daily_gap_count || 0), firstGap: meta.daily_first_gap || ''} : null;
  const vint = (meta.vintage ? `snapshot ${meta.vintage}` : `snapshot ingested ${String(meta.ingested_at || '').slice(0, 10)}`) + (daily ? `, updated with ${daily.n} USPTO daily application file${daily.n === 1 ? '' : 's'} to ${daily.last}` : '');
  const dailyNote = daily && daily.gaps ? ` ${daily.gaps} day${daily.gaps === 1 ? '' : 's'} between the snapshot and ${daily.last} ha${daily.gaps === 1 ? 's' : 've'} no daily file applied (first ${daily.firstGap}), so coverage is stated only to ${meta.coverage_end}; changes on the missing days may be absent.` : '';
  const coverNote = meta.release_verified === '1' ? '' : meta.release ? ` Coverage UNVERIFIED: the build did not pass the official ${meta.release} release check (${meta.integrity_problems}).` : ' Coverage unknown: the release was not stated when the index was built.';
                                                                                                                                   
  const regNo = r => (/^0+$/.test(String(r.registration || '')) ? '' : r.registration || ''), endedByCode = r => USPTO_BULK_POLICY.ended_status[String(r.status_code || '').trim()] || '';
  const facts = r => [r.filing && `filed ${r.filing}`, r.registered && `registered ${r.registered}${regNo(r) ? ` (reg. ${regNo(r)})` : ''}`, r.renewed && `renewed ${r.renewed}`, r.abandoned && `abandonment recorded ${r.abandoned}`, r.cancelled && `registration cancellation recorded ${r.cancelled}${r.cancel_code ? ` (code ${r.cancel_code})` : ''}`,
    !r.abandoned && !r.cancelled && endedByCode(r) && `status code ${r.status_code}${r.status_date ? ` (${r.status_date})` : ''}: "${endedByCode(r)}" in the ${USPTO_BULK_POLICY.ended_status_daily_table.includes(String(r.status_code).trim()) ? USPTO_BULK_POLICY.status_list_daily : USPTO_BULK_POLICY.status_list}`].filter(Boolean);
  return {...base, kind: fixture ? 'fixture' : 'local_index', meta, async check(name) {
    const db = open();
    try {
                                                                                                              
      const q = {exact: db.prepare("SELECT * FROM marks WHERE key = ? OR (key2 <> '' AND key2 = ?) LIMIT ?"), sound: db.prepare('SELECT * FROM marks WHERE sound = ? LIMIT ?'), serial: db.prepare('SELECT * FROM marks WHERE serial = ?'),
        head: db.prepare('SELECT serial, key FROM marks WHERE head = ? AND len BETWEEN ? AND ?'), tail: db.prepare('SELECT serial, key FROM marks WHERE tail = ? AND len BETWEEN ? AND ?'), cls: db.prepare('SELECT DISTINCT cls FROM intl WHERE serial = ? ORDER BY cls')};
      const inStmt = new Map(), byKeys = keys => { const out = []; for (let i = 0; i < keys.length; i += USPTO_BULK_POLICY.search.in_batch) { const part = keys.slice(i, i + USPTO_BULK_POLICY.search.in_batch), n = part.length; if (!inStmt.has(n)) { const ph = part.map(() => '?').join(','); inStmt.set(n, db.prepare(`SELECT * FROM marks WHERE key IN (${ph}) OR (key2 <> '' AND key2 IN (${ph}))`)); } out.push(...inStmt.get(n).all(...part, ...part)); } return out; };
      const k = W(name), sk = soundKey(name), seen = new Map(), capped = []; let scanned = 0;
      const add = (r, why) => { if (!seen.has(r.serial)) seen.set(r.serial, {r, why: new Set()}); seen.get(r.serial).why.add(why); };
      if (k) { const ex = q.exact.all(k, k, readCap); if (ex.length >= readCap) capped.push('same-spelling'); for (const r of ex) add(r, 'same_spelling');
        if (sk) { const so = q.sound.all(sk, readCap); if (so.length >= readCap) capped.push('same-sound'); for (const r of so) add(r, 'same_sound'); }
        for (const r of byKeys(editsOneV1(k))) if (r.key !== k && r.key2 !== k) add(r, 'spelling_distance_1');
        if (k.length >= USPTO_BULK_POLICY.search.distance2_min_length) { const far = new Set();
          for (const [stmt, part] of [[q.head, k.slice(0, 2)], [q.tail, k.slice(-2)]]) for (const r of stmt.iterate(part, k.length - 2, k.length + 2)) { scanned++; if (!far.has(r.serial) && osaDistance(k, r.key, 2) === 2) far.add(r.serial); }
          for (const s of far) for (const r of q.serial.all(s)) add(r, 'spelling_distance_2'); } }
                                                                                                                                   
                                                                                             
      const strength = x => Math.min(...[...x.why].map(w => STRENGTH[w] ?? 9)), endedR = r => !!(r.abandoned || r.cancelled || endedByCode(r));
                                                                                                                                               
                                                                                                                                         
      const isClose = x => x.why.has('same_spelling') || x.why.has('spelling_distance_1') || x.why.has('same_sound') || (x.why.has('spelling_distance_2') && k.length >= USPTO_BULK_POLICY.search.close_distance2_min_length);
      const hits = [...seen.values()].sort((a, b) => isClose(b) - isClose(a) || strength(a) - strength(b) || endedR(a.r) - endedR(b.r) || String(b.r.filing).localeCompare(String(a.r.filing)) || osaDistance(k, a.r.key, 9) - osaDistance(k, b.r.key, 9) || b.r.serial.localeCompare(a.r.serial));
      const shown = hits.slice(0, maxHits), kindOf = x => MATCH_KINDS[strength(x)] || 'other';
      const totals = {similar: hits.length, shown: shown.length, complete: !capped.length, read_cap: readCap, close: hits.filter(isClose).length, close_without_end_date: hits.filter(x => isClose(x) && !endedR(x.r)).length,
        by_match: Object.fromEntries(MATCH_KINDS.map(m => [m, hits.filter(x => kindOf(x) === m).length])),
        without_end_date: hits.filter(x => !endedR(x.r)).length, without_end_date_by_match: Object.fromEntries(MATCH_KINDS.map(m => [m, hits.filter(x => kindOf(x) === m && !endedR(x.r)).length]))};
      const cover = meta.coverage ? `${meta.coverage}` : '', after = meta.coverage_end ? `applications filed after ${meta.coverage_end}` : 'applications filed after the snapshot';
      return [{source: 'uspto', source_label: 'US trademarks (USPTO)', query: k, status: shown.length ? 'found' : 'no_result', checked_at: at(), data_vintage: vint, coverage: cover, coverage_end: meta.coverage_end || '', ...(daily ? {daily_files: daily.n, daily_last: daily.last, daily_gap_count: daily.gaps} : {}), coverage_verified: meta.release_verified === '1', snapshot: true, fixture, totals,
        note: `${hits.length} similar record(s), ${shown.length} shown; ${scanned} records compared for two-edit spellings${capped.length ? `; ${capped.join(' and ')} matches read up to ${readCap} records (more exist)` : ''}`, acknowledgement: meta.acknowledgement || USPTO_BULK_POLICY.acknowledgement,
                                                                                                                                             
        evidence: shown.map(x => { const r = x.r, viaFull = r.key2 && osaDistance(k, r.key2, 9) < osaDistance(k, r.key, 9); return {type: 'us_trademark_record', mark: r.mark, name: (viaFull ? r.key2 : r.key).toUpperCase(), serial: r.serial, registration: regNo(r), status_code: r.status_code, status_date: r.status_date || '',
          filing_date: r.filing, registration_date: r.registered, renewal_date: r.renewed || '', abandoned: r.abandoned || '', cancellation_date: r.cancelled || '', cancellation_code: r.cancel_code || '',
          ended_in_snapshot: endedR(r), ended_by_status_code: endedByCode(r), facts: facts(r), classes: q.cls.all(r.serial).map(c => c.cls), match: [...x.why], match_kind: kindOf(x), close: isClose(x),
          link: `https://tsdr.uspto.gov/#caseNumber=${encodeURIComponent(r.serial)}&caseType=SERIAL_NO&searchType=statusSearch`}; }),
        limitations: `${fixture ? 'FIXTURE DATA (not a real register). ' : ''}USPTO bulk data, ${vint}${cover ? ` (${cover})` : ''}: not live; ${after} are not included.${coverNote}${dailyNote} Matches by spelling (same, including the mark with its corporate word; one edit; two edits for names of 7+ letters sharing the first or last two letters) and by consonant sound pattern; same-spelling and same-sound matches are read up to ${readCap} records each. Dates and status codes are as recorded in the snapshot; end-state codes (abandoned, cancelled, expired) are named from the ${USPTO_BULK_POLICY.status_list} and the ${USPTO_BULK_POLICY.status_list_daily}, other codes are not translated (Namentum does not decide whether a mark is live; the TSDR link shows the current status). ${meta.classes_loaded === '1' ? 'Classes are listed, goods not judged.' : 'Classes were not loaded into this index.'} Not clearance; state marks and common-law use are not covered.`}];
    } finally { db.close(); }
  }};
}

const real = p => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) {
  const a = process.argv.slice(3), arg = k => a.includes(k) ? a[a.indexOf(k) + 1] : '';
  if (process.argv[2] === 'ingest') {
    let m; try { m = await ingestUsptoV1({caseFile: arg('--case-file'), classFile: arg('--classes'), dbFile: arg('--db'), vintage: arg('--vintage'), release: arg('--release'), acceptCountMismatch: a.includes('--accept-count-mismatch'), log: x => console.error(x)}); }
    catch (e) { if (e.record) console.log(JSON.stringify(e.record, null, 1)); console.error(`ERROR: ${e.message}`); process.exit(2); }
    console.log(JSON.stringify(m, null, 1));
    if (m.problems.length) { console.error(arg('--release') ? `WARNING: installed with --accept-count-mismatch; coverage marked unverified: ${m.problems.join('; ')}` : `WARNING: integrity problems (no --release, so results say the coverage is unknown): ${m.problems.join('; ')}`); process.exitCode = 2; }
    if (!arg('--release')) console.error('NOTE: no --release given, so results say the coverage is unknown');
    if (!arg('--classes')) console.error('NOTE: no --classes given, so results carry no classes');
  } else if (process.argv[2] === 'check') {
    const ad = usptoBulkAdapterV1({dbFile: arg('--db')}), [f] = await ad.check(arg('--name')); console.log(JSON.stringify(f, null, 1));
  } else { console.error('usage: uspto_bulk_v1.mjs ingest --case-file <case_file.csv[.zip]> [--classes <intl_class.csv[.zip]>] [--release 2023 [--accept-count-mismatch]] --db <file> | check --db <file> --name <name>'); process.exitCode = 1; }
}
