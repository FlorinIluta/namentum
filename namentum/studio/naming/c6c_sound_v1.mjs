                                                                                                                                   
  
                                                                                                                                          
                                                                                                                                        
                                                                                                                                  
                                                                                                                                     
                                                                         
  
                                                                                                                                    
                                                                                                                                     
                                                                                                                  
                                                                                                                                      
                                                                                                                                       
                                                                                                              
                                                                                                                                                                                                
                                                                                                                                      
                                                
                                                                                                      
import crypto from 'node:crypto';

export const C6C_SOUND_POLICY = Object.freeze({
  id: 'NIME_C6C_BRIEF_SOUND_V1',
  boost: 2.5,                                                                                  
  relation_weight: .5,
  max_relations: 24,
                                                                                                                                         
                                                                                                                                      
                                                                                                                          
  echo_template_share: 0,
  echo_word_length: [3, 10],
});

const VOW = new Set(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW']);
const strip = p => String(p).replace(/\d/g, '');
const sk = x => String(x || '').toLowerCase().replace(/[^a-z]+/g, '');

                                                                                                                                        
export function c6cBriefKeyV1({input, ideas = [], avoid = []}) {
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return crypto.createHash('sha256').update(JSON.stringify([norm(input), (ideas || []).map(x => norm(typeof x === 'string' ? x : x?.display)), (avoid || []).map(norm)])).digest('hex').slice(0, 16);
}

function unitsOf(phones) {
  const p = phones.flat(2).map(strip), vi = p.map((x, i) => VOW.has(x) ? i : -1).filter(i => i >= 0), u = {onset: [], nucleus: [], coda: [], medial: []};
  if (!vi.length) return u;
  const onset = p.slice(0, vi[0]); if (onset.length <= 3) u.onset.push(onset.join(' '));
  for (const i of vi) u.nucleus.push(p[i]);
  const coda = p.slice(vi.at(-1) + 1); if (coda.length <= 2) u.coda.push(coda.join(' '));
  for (let k = 1; k < vi.length; k++) { const c = p.slice(vi[k - 1] + 1, vi[k]); if (c.length === 1) u.medial.push(c[0]); else if (c.length >= 2) u.medial.push(c.at(-1)); }
  return u;
}

                                                                                                                                
export function c6cBriefSoundV1({inv, words, phonesOf, policy = C6C_SOUND_POLICY}) {
  const tally = {onset: new Map(), nucleus: new Map(), coda: new Map(), medial: new Map()}, used = [], echo = [];
  const [lo, hi] = policy.echo_word_length;
  for (const {term, weight} of words) {
    const t = sk(term), ph = t && phonesOf(t); if (!ph?.length) continue;
    used.push({term: t, weight});
    const u = unitsOf(ph); for (const k of Object.keys(u)) for (const x of u[k]) tally[k].set(x, (tally[k].get(x) || 0) + weight);
    if (t.length >= lo && t.length <= hi && weight >= 1) echo.push({word: t, phones: ph});
  }
  const conditioned = {};
  for (const k of ['onset', 'nucleus', 'coda', 'medial']) {
    const t = inv[k], max = Math.max(1e-9, ...tally[k].values(), 0); let prev = 0, tot = 0; const rows = [];
    for (const r of t.rows) { const w = r.w - prev; prev = r.w; const share = (tally[k].get(r.phones.join(' ')) || 0) / max; tot += w * (1 + policy.boost * Math.min(1, share)); rows.push({phones: r.phones, w: tot}); }
    conditioned[k] = {rows, total: tot};
  }
  const units = Object.fromEntries(Object.entries(tally).map(([k, m]) => [k, [...m.keys()].sort()]));
  return {policy: policy.id, inv: conditioned, echo, words: used.map(x => x.term), units, active: used.length > 0};
}

                                                                                                    
export function c6cSoundEchoV1(phones, sound, phonesOf) {
  if (!sound?.active || !phones?.length) return [];
  const mine = unitsOf(phones), have = new Set([...mine.onset.map(x => 'o:' + x), ...mine.coda.filter(Boolean).map(x => 'c:' + x), ...mine.medial.map(x => 'm:' + x)]), out = [];
  for (const w of sound.words) { const ph = phonesOf(w); if (!ph) continue; const u = unitsOf(ph); const hits = [...u.onset.filter(Boolean).map(x => 'o:' + x), ...u.coda.filter(Boolean).map(x => 'c:' + x), ...u.medial.map(x => 'm:' + x)].filter(x => have.has(x)); if (hits.length) out.push(w); if (out.length >= 3) break; }
  return out;
}

                                                                                                                                       
                                                                                                                                      
                                                                                                                                     
                                                                                                                                 
export const C6C_MISSPELL_POLICY = Object.freeze({id: 'NIME_C6C_SOUND_MISSPELL_V1', min_word: 6, rhyme_swap_max_word: 6, respell_min_name: 6, raw_max_for_respell: 2});
const respell = s => s.replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/c(?=[aou]|$)/g, 'k').replace(/y/g, 'i').replace(/(.)\1/g, '$1');
const dels = s => { const o = [s]; for (let i = 0; i < s.length; i++) o.push(s.slice(0, i) + '\u0000' + s.slice(i + 1), s.slice(0, i) + s.slice(i + 1)); return o; };
export function c6cMisspellIndexV1(words, policy = C6C_MISSPELL_POLICY) {
  const raw = new Map(), res = new Map(), add = (m, k, w) => { const a = m.get(k); if (a) { if (a.length < 8) a.push(w); } else m.set(k, [w]); };
  for (const w of words) { if (!/^[a-z]+$/.test(w) || w.length < policy.min_word) continue; for (const k of dels(w)) add(raw, k, w); for (const k of dels(respell(w))) add(res, k, w); }
  return {raw, res, policy};
}
function lev(a, b) { const m = a.length, n = b.length; let p = Array.from({length: n + 1}, (_, j) => j); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
export function c6cReadsAsMisspelledWordV1(name, idx) {
  const n = sk(name), P = idx.policy; if (n.length < 5) return '';
  const cands = new Set(); for (const k of dels(n)) for (const w of idx.raw.get(k) || []) cands.add(w);
  if (n.length >= P.respell_min_name) for (const k of dels(respell(n))) for (const w of idx.res.get(k) || []) cands.add(w);
  for (const w of [...cands].sort()) {
    if (w === n) continue; const d = lev(n, w), dr = lev(respell(n), respell(w));
    if (d > 1 && !(n.length >= P.respell_min_name && dr <= 1 && d <= P.raw_max_for_respell)) continue;
    if (d === 1 && n.length === w.length && n.slice(1) === w.slice(1) && w.length <= P.rhyme_swap_max_word) continue;                                
    return w;
  }
  return '';
}

                                                                                                                                           
                                                                                                                                         
                                                                                                                               
export function c6cEvocativeWeightsV1(src, sound, phonesOf, {skew = 2.2, boost = C6C_SOUND_POLICY.boost} = {}) {
  const N = src.length, onsets = new Set(); if (!N) return {cum: [], total: 0};
  for (const w of sound?.words || []) { const ph = phonesOf(w); if (ph) { const o = unitsOf(ph).onset[0]; if (o) onsets.add(o); } }
  let tot = 0; const cum = new Array(N);
  for (let i = 0; i < N; i++) { const base = Math.pow((i + 1) / N, 1 / skew) - Math.pow(i / N, 1 / skew), ph = phonesOf(sk(src[i]?.term)), o = ph ? unitsOf(ph).onset[0] : '';
    tot += base * (o && onsets.has(o) ? 1 + boost : 1); cum[i] = tot; }
  return {cum, total: tot, onsets: [...onsets]};
}
export function c6cDrawIndexV1(w, rng) { const x = rng() * w.total; let lo = 0, hi = w.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (w.cum[m] > x) hi = m; else lo = m + 1; } return lo; }
                                                                                                                            
export const C6C_G_ECHO_BONUS = .03;
