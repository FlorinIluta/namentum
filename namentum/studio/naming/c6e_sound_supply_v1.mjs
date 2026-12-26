                                                                                                                                   
                                                                                  
  
                                                                                                                                       
                                                                                                                                        
                                                                                                                                        
                                                                                                                                            
                                                                                                                                       
                                                                                                                                
  
                                                                         
                                                                                                                                          
                                                                                                                                    
                                                                                                                                        
                                                                                                                                 
                                                                                                                                      
                                                                                                                                         
                                                                                                                                                                                                
                                                                                         
                                                                                                                                      
                                                                                                                                  
                                                                                                                                       
                                                                                                                             
                                                                          
                                                                                                                                        
                                                                
                                                                                                                                                                                                                  
                                                                                                                                         
                                                                                                                                      
import crypto from 'node:crypto';
import fs from 'node:fs';

export const C6E_SOUND_POLICY = Object.freeze({
  id: 'NIME_C6E_SOUND_SUPPLY_V1',
  lexicon_file: 'SOUND_LEXICON_C6E_V1.json',
  min_letters: 5, max_letters: 8,                                                                           
  draw: 120,                                                                                              
  g_rows: 10,                                                          
  boost: 2.5,                                            
  syllable_generator: Object.freeze({min_count: 3, flatten: .5, three_syllable_share: .35}),
});

const VOW = new Set(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW']);
const strip = p => String(p).replace(/\d/g, '');
const sk = x => String(x || '').toLowerCase().replace(/[^a-z]+/g, '');

                                                                                                                                        
                                                                                             
export function c6eSyllableTablesV1({words, phonesOf, policy = C6E_SOUND_POLICY}) {
  const G = policy.syllable_generator, sorted = [...words].sort(), onsets = new Set();
  for (const w of sorted) { const p = phonesOf(w); if (!p) continue; const s = p.map(strip); let i = 0; while (i < s.length && !VOW.has(s[i])) i++; if (i <= 3) onsets.add(s.slice(0, i).join(' ')); }
  const syll = p => { const s = p.map(strip), st = p.map(x => (String(x).match(/\d/) || [''])[0]), vi = s.map((x, i) => VOW.has(x) ? i : -1).filter(i => i >= 0); if (!vi.length) return null; const out = []; let start = 0;
    for (let k = 0; k < vi.length; k++) { const v = vi[k]; let end; if (k === vi.length - 1) end = s.length; else { const cons = s.slice(v + 1, vi[k + 1]); let j = 0; while (j < cons.length && !onsets.has(cons.slice(j).join(' '))) j++; end = v + 1 + j; } out.push({on: s.slice(start, v), nu: s[v], co: s.slice(v + 1, end), stress: st[v] === '0' ? 0 : 1}); start = end; }
    return out; };
  const T = {ini: new Map(), mid: new Map(), fin: new Map()}, bump = (m, k) => m.set(k, (m.get(k) || 0) + 1), key = x => [x.on.join(' '), x.nu, x.co.join(' '), x.stress].join('|');
  for (const w of sorted) { if (w.length < 4) continue; const p = phonesOf(w); if (!p) continue; const sy = syll(p); if (!sy || sy.length < 2 || sy.length > 4) continue; bump(T.ini, key(sy[0])); bump(T.fin, key(sy.at(-1))); for (const x of sy.slice(1, -1)) bump(T.mid, key(x)); }
  const table = m => { let tot = 0; const rows = [...m].filter(([, n]) => n >= G.min_count).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, n]) => { tot += Math.pow(n, G.flatten); const [on, nu, co, s] = k.split('|'); return {on: on ? on.split(' ') : [], nu, co: co ? co.split(' ') : [], s: +s, w: tot}; }); return {rows, total: tot}; };
                                                                                                                                         
                                                                    
  const pick = (m, f) => new Map([...m].filter(([k]) => f(k.split('|')[2])));
  return {policy: policy.id, ini: table(T.ini), mid: table(T.mid), fin: table(T.fin), fin_open: table(pick(T.fin, co => co === '' || co === 'N' || co === 'M' || co === 'L')), mid_open: table(pick(T.mid, co => co === ''))};
}
const drawRow = (t, rng) => { const x = rng() * t.total; let lo = 0, hi = t.rows.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (t.rows[m].w > x) hi = m; else lo = m + 1; } return t.rows[lo]; };
export function c6eSyllableProposalV1(tables, rng, policy = C6E_SOUND_POLICY, {open = false, threeShare = null} = {}) {
  const three = rng() < (threeShare ?? policy.syllable_generator.three_syllable_share), parts = [drawRow(tables.ini, rng)];
  if (three) parts.push(drawRow(open ? tables.mid_open : tables.mid, rng)); parts.push(drawRow(open ? tables.fin_open : tables.fin, rng));
  if (!parts[0].s && !(three && parts[1].s)) return null;                                              
  const out = []; for (const x of parts) for (const p of [...x.on, x.nu, ...x.co]) { if (out.length && out.at(-1) === p && !VOW.has(p)) continue; out.push(p); }
  return {phones: out, recipe: parts.map(x => `${x.on.join('') || '0'}/${x.nu}/${x.co.join('') || '0'}${x.s ? "'" : ''}`).join('+'), operator: open ? 'c6e_syllable_position_open' : 'c6e_syllable_position'};
}

                                                                                                                                    
                                                                                                                                      
                                                                                                                                  
                                                                                                                                     
                                                                                                                                                                                                                                             
                                                                                                                               
const DIGRAPH = /(th|sh|ch|ng|ck|ph|qu|wh)/g;
const SUFFIX_TAIL = /(ics|ical|icals|als|ers|ings?|ed|ful|ment|ness|ish|est|ity|cy|ous|less|able|ible|tion|sion|ism|ist)$/;
export function c6eSoundReadingV1(name, phones = null) {
  const n = sk(name), s = n.replace(DIGRAPH, 'D'), notes = [];
  let f = 1; const mul = (x, why) => { f *= x; notes.push(why); };
  const tail = (s.match(/[bcdfghjklmnpqrstvwxzD]+$/) || [''])[0];
  const final = /[aeiouy]$/.test(n) ? 'open' : tail.length >= 2 ? 'cluster' : /[mnlr]$/.test(n) ? 'sonorant' : 'obstruent';
  if (final === 'sonorant') mul(.8, 'sonorant_final'); else if (final === 'obstruent') mul(.6, 'consonant_final'); else if (final === 'cluster') mul(.35, 'final_cluster');
                                                                                                                                                  
  if (/[^aeiouys]s$/.test(n) || /(als|ons|ars|ets|ins|ens|ats|its)$/.test(n)) mul(.35, 'plural_reading');
  else if (SUFFIX_TAIL.test(n)) mul(.35, 'suffix_tail_reading');
  const runs = (s.match(/[bcdfghjklmnpqrstvwxzD]{2,}/g) || []).filter(r => r !== 'D').length;
  if (runs >= 3) mul(.4, 'three_clusters'); else if (runs === 2) mul(.7, 'two_clusters');
                                                                                                                                            
                                                                                                                 
                                                                                                                                       
                                                                                                                           
  const L = n.length; if (L === 8) mul(final === 'open' ? .55 : .15, final === 'open' ? 'eight_letters' : 'eight_letters_closed'); else if (L === 7 && final !== 'open') mul(.5, 'seven_letters_closed'); else if (L <= 4) mul(.6, 'four_letters');
  const ph = (phones || []).map(strip), syl = ph.length ? ph.filter(x => VOW.has(x)).length : (n.match(/[aeiouy]+/g) || []).length;
  if (syl <= 1) mul(.5, 'one_syllable');
  if (ph.length) { const v = ph.filter(x => VOW.has(x)); if (v.length >= 2 && new Set(v).size === 1 && v[0] !== 'AH') mul(.85, 'one_vowel_colour'); if (v.filter(x => x === 'AH' || x === 'ER').length >= 2) mul(.8, 'reduced_vowels'); }
  if (/(.)\1/.test(n.replace(/(ee|oo|ll|ss|tt|nn|rr|mm)/g, ''))) mul(.8, 'odd_double_letter');
  return {score: +f.toFixed(4), final, clusters: runs, syllables: syl, letters: L, notes};
}

                                                                                                                                      
                                                                                                   
export function loadC6ESoundLexiconV1(file) {
  if (!fs.existsSync(file)) return null;
  const buf = fs.readFileSync(file), j = JSON.parse(buf.toString('utf8'));
  const entries = j.entries.map(([name, phones, gen, score, donors]) => { const ph = String(phones).split(' '); return {name, phones: ph, gen, score: Number(score), donors: donors ? String(donors).split('+') : [], reading: c6eSoundReadingV1(name, ph), units: unitsOf(ph)}; });
                                                                                                                                           
                                                                                                                                    
                                                                                                          
  const band = e => Math.max(5, e.name.length), byLen = new Map(); for (const e of entries) byLen.set(band(e), (byLen.get(band(e)) || 0) + 1);                                                           
  for (const e of entries) e.length_weight = entries.length / (byLen.size * byLen.get(band(e)));
  return {schema: j.schema, policy: j.policy, sha256: crypto.createHash('sha256').update(buf).digest('hex'), build: j.build || null, entries, lengths: Object.fromEntries([...byLen].sort((x, y) => x[0] - y[0]))};
}
function unitsOf(p) {
  const vi = p.map((x, i) => VOW.has(x) ? i : -1).filter(i => i >= 0), u = {onset: [], nucleus: [], coda: [], medial: []}; if (!vi.length) return u;
  const onset = p.slice(0, vi[0]); if (onset.length <= 3) u.onset.push(onset.join(' '));
  for (const i of vi) u.nucleus.push(p[i]);
  const coda = p.slice(vi.at(-1) + 1); if (coda.length <= 2 && coda.length) u.coda.push(coda.join(' '));
  for (let k = 1; k < vi.length; k++) { const c = p.slice(vi[k - 1] + 1, vi[k]); if (c.length === 1) u.medial.push(c[0]); else if (c.length >= 2) u.medial.push(c.at(-1)); }
  return u;
}
                                                                                                                               
export function c6eBriefUnitsV1(sound) { const U = sound?.units || {}; return {onset: new Set((U.onset || []).filter(Boolean)), nucleus: new Set(U.nucleus || []), coda: new Set((U.coda || []).filter(Boolean)), medial: new Set(U.medial || [])}; }
export function c6eAffinityV1(e, bu) {
  if (!bu) return 0; let a = 0;
  if (e.units.onset[0] && bu.onset.has(e.units.onset[0])) a += .5;
  let k = 0; for (const x of e.units.medial) if (bu.medial.has(x)) k++; for (const x of e.units.coda) if (bu.coda.has(x)) k++; a += Math.min(.5, .25 * k);
  return a;
}
                                                                                                          
                                                                                                                                        
                                                                                                                         
const unitOf = (key, name) => { const h = crypto.createHash('sha256').update(key + '\u0000' + name).digest(); return (h.readUInt32BE(0) * 2 ** 21 + (h.readUInt32BE(4) >>> 11)) / 2 ** 53; };
export function c6eSoundDrawV1(lexicon, {rng = null, key = null, n, sound = null, exclude = new Set(), policy = C6E_SOUND_POLICY}) {
  const bu = sound?.active ? c6eBriefUnitsV1(sound) : null, keyed = [];
  for (const e of lexicon.entries) { const u = key != null ? unitOf(key, e.name) : rng(); if (exclude.has(e.name)) continue; const w = e.reading.score * (e.length_weight ?? 1) * (1 + policy.boost * c6eAffinityV1(e, bu)); if (w <= 0) continue; keyed.push([Math.log(Math.max(u, 1e-12)) / w, e]); }
  keyed.sort((a, b) => b[0] - a[0] || (a[1].name < b[1].name ? -1 : 1));
  return keyed.slice(0, n).map(x => x[1]);
}
