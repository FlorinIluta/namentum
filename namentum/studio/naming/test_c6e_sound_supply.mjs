#!/usr/bin/env node
                                                                                                                
                                                        
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {fileURLToPath, pathToFileURL} from 'node:url';
const a = process.argv.slice(2), nime = a.includes('--nime') ? path.resolve(a[a.indexOf('--nime') + 1]) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const S = await import(pathToFileURL(path.join(nime, 'studio', 'naming', 'c6e_sound_supply_v1.mjs')).href);
const {makeRng} = await import(pathToFileURL(path.join(nime, 'engine', 'src', 'lib', 'rng.mjs')).href);
let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok   ' + n); } catch (e) { fail++; console.log('FAIL ' + n + ': ' + e.message); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion'); };
const file = path.join(nime, 'studio', 'naming', S.C6E_SOUND_POLICY.lexicon_file), L = S.loadC6ESoundLexiconV1(file);

await t('the sound lexicon loads, is versioned and hashed, and is large (thousands of admitted coinages, not hundreds)', () => {
  ok(L && L.schema === 'nime.c6e_sound_lexicon.v1' && L.policy === S.C6E_SOUND_POLICY.id); ok(L.sha256 === crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
  ok(L.entries.length >= 5000, String(L.entries.length)); for (const g of ['syl', 'inv', 'cross']) ok(L.entries.some(e => e.gen === g), g); });
await t('every entry is a 4-8 letter lowercase coinage with phones (pronunciation first); names are unique and sorted', () => {
  let prev = ''; for (const e of L.entries) { ok(/^[a-z]{4,8}$/.test(e.name), e.name); ok(e.phones.length >= 2 && e.phones.every(p => /^[A-Z]{1,2}$/.test(p)), e.name); ok(e.name > prev, e.name); prev = e.name; } });
await t('crossover entries carry their two template words (sound only); other entries carry none', () => { for (const e of L.entries) ok(e.gen === 'cross' ? e.donors.length === 2 : e.donors.length === 0, e.name); });
await t('C6E post-check P2: every crossover template is an ordinary word (lowercase-attested, never a proper name or brand: no Hyundai, Gandhi, Qantas)', async () => { const lexI = await import(pathToFileURL(path.join(nime, 'engine', 'src', 'lib', 'lexical_intelligence.mjs')).href); const hun = lexI.loadHunspellLexicon(path.join(nime, 'engine'));
  const bad = L.entries.filter(e => e.donors.some(w => !hun.lowercaseAttested?.has(w) || hun.capitalizedOnly?.has(w))).map(e => e.name + '<' + e.donors.join('+')); ok(!bad.length, bad.slice(0, 5).join(' ')); ok(L.entries.filter(e => e.gen === 'cross').length >= 1000); });
await t('every length 5-8 holds hundreds of entries; the draw balances lengths (the lexicon is mostly 8 letters, nominations are not)', () => { const n = {}; for (const e of L.entries) n[e.name.length] = (n[e.name.length] || 0) + 1; for (const k of [5, 6, 7, 8]) ok(n[k] >= 500, JSON.stringify(n));
  const d = {}; let tot = 0; for (let b = 0; b < 40; b++) for (const e of S.c6eSoundDrawV1(L, {rng: makeRng('len' + b), n: 10})) { d[e.name.length] = (d[e.name.length] || 0) + 1; tot++; }
  for (const k of [5, 6, 7]) ok(d[k] / tot >= .15 && d[k] / tot <= .45, JSON.stringify(d)); ok((d[8] || 0) / tot <= .2, JSON.stringify(d)); });
await t('sound reading: open endings read better than plural-like or inflection-like endings and heavy clusters; it never refuses', () => {
  const r = n => S.c6eSoundReadingV1(n).score;
  ok(r('manza') > r('ficals') && r('lunato') > r('isons') && r('amora') > r('krandset') && r('pitino') > r('ursed'));
  for (const n of ['ficals', 'krandset', 'isons', 'justiled']) ok(r(n) > 0, n);
  ok(S.c6eSoundReadingV1('ficals').notes.includes('plural_reading')); ok(S.c6eSoundReadingV1('fermacy').notes.includes('suffix_tail_reading')); });
await t('syllable-position generator: deterministic for a seed; stress on the first or second syllable; 2-3 syllables', () => {
  const words = ['banana', 'calendar', 'motor', 'lemon', 'pilot', 'tomato', 'velvet', 'harbor', 'melody', 'canopy', 'river', 'silver', 'garden', 'paper', 'window'];
  const P = {'banana': ['B', 'AH0', 'N', 'AE1', 'N', 'AH0'], 'calendar': ['K', 'AE1', 'L', 'AH0', 'N', 'D', 'ER0'], 'motor': ['M', 'OW1', 'T', 'ER0'], 'lemon': ['L', 'EH1', 'M', 'AH0', 'N'], 'pilot': ['P', 'AY1', 'L', 'AH0', 'T'], 'tomato': ['T', 'AH0', 'M', 'EY1', 'T', 'OW2'], 'velvet': ['V', 'EH1', 'L', 'V', 'AH0', 'T'], 'harbor': ['HH', 'AA1', 'R', 'B', 'ER0'], 'melody': ['M', 'EH1', 'L', 'AH0', 'D', 'IY0'], 'canopy': ['K', 'AE1', 'N', 'AH0', 'P', 'IY0'], 'river': ['R', 'IH1', 'V', 'ER0'], 'silver': ['S', 'IH1', 'L', 'V', 'ER0'], 'garden': ['G', 'AA1', 'R', 'D', 'AH0', 'N'], 'paper': ['P', 'EY1', 'P', 'ER0'], 'window': ['W', 'IH1', 'N', 'D', 'OW0']};
  const T = S.c6eSyllableTablesV1({words, phonesOf: w => P[w] || null, policy: {...S.C6E_SOUND_POLICY, syllable_generator: {min_count: 1, flatten: .5, three_syllable_share: .35}}});
  const run = () => { const rng = makeRng('t'), o = []; for (let i = 0; i < 50; i++) { const p = S.c6eSyllableProposalV1(T, rng); if (p) o.push(p.phones.join(' ')); } return o; };
  const x = run(), y = run(); ok(x.length > 10 && JSON.stringify(x) === JSON.stringify(y)); for (const p of x) { const v = p.split(' ').filter(z => /^[AEIOU]/.test(z)).length; ok(v >= 2 && v <= 3, p); } });
await t('draw: deterministic for a seed; excluded names never drawn; different briefs draw mostly different names', () => {
  const d = (seed, ex = new Set(), sound = null) => S.c6eSoundDrawV1(L, {rng: makeRng(seed), n: 120, sound, exclude: ex}).map(e => e.name);
  const A = d('a'), A2 = d('a'), B = d('b'); ok(JSON.stringify(A) === JSON.stringify(A2)); ok(A.length === 120);
  const ex = new Set(A.slice(0, 30)), A3 = d('a', ex); ok(!A3.some(n => ex.has(n)));
  const shared = A.filter(n => B.includes(n)).length; ok(shared <= 12, String(shared)); });
await t('C6E post-check: the keyed draw is deterministic, and removing a lexicon entry does not change which other entries are drawn', () => {
  const A = S.c6eSoundDrawV1(L, {key: 'k1', n: 60}).map(e => e.name), A2 = S.c6eSoundDrawV1(L, {key: 'k1', n: 60}).map(e => e.name); ok(JSON.stringify(A) === JSON.stringify(A2));
  const L2 = {...L, entries: L.entries.filter(e => e.name !== A[0])}, B = S.c6eSoundDrawV1(L2, {key: 'k1', n: 59}).map(e => e.name); ok(JSON.stringify(B) === JSON.stringify(A.slice(1)), B.slice(0, 5).join()); ok(S.c6eSoundDrawV1(L, {key: 'k2', n: 60}).filter(e => A.includes(e.name)).length <= 8); });
await t('C6E post-check S2: no lexicon entry contains a severe term of Namentum\'s term policy (hard blocks; hate, extremism, profanity, sexual; 4+ letters)', () => {
  const rows = fs.readFileSync(path.join(nime, 'engine', 'data', 'generic', 'BRAND_SAFETY_TERM_POLICY_V1.csv'), 'utf8').split('\n').slice(1).filter(Boolean).map(l => l.split(','));
  const terms = rows.filter(r => /^[a-z]{4,}$/.test(r[0]) && (r[5] === 'HARD_BLOCK' || /hate_slur|extremism|profanity|sexual/.test(r[1]))).map(r => r[0]); ok(terms.includes('nazi') && terms.length > 50);
  const bad = L.entries.filter(e => terms.some(x => e.name.includes(x))).map(e => e.name); ok(!bad.length, bad.join()); });
await t('brief sound affinity: a brief sharing a coinage\'s opening sound draws such coinages more often (C6C palette scale), others stay reachable', () => {
  const sound = {active: true, units: {onset: ['B'], nucleus: [], coda: [], medial: []}};
  const withB = S.c6eSoundDrawV1(L, {rng: makeRng('s'), n: 200, sound}).filter(e => e.units.onset[0] === 'B').length, base = S.c6eSoundDrawV1(L, {rng: makeRng('s'), n: 200}).filter(e => e.units.onset[0] === 'B').length;
  ok(withB > base, `${withB} vs ${base}`); ok(withB < 200); });
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
