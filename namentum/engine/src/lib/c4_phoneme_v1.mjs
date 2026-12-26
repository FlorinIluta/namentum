                                                                                                                                          
                                                                                                                   
                                                                                                                                        
                                                                                                                                 
                                                                                                                                       
                                                                                                                                         
                                                                                                                                 
                                                                         
import {W} from './c4_lexicon_v1.mjs';

export const C4_PHONEME_POLICY = Object.freeze({id: 'C4_PHONEME_INVENTORY_V1', switch: 'cfg.c4_components.phoneme', source: 'CMUdict words also in hunspell (3-12 letters)', weighting: 'sqrt(frequency)', syllables: {1: .08, 2: .70, 3: .22}, open_final_share: .34, diversity: 'G picks use a 3-letter start or end at most twice and a letter-level CV skeleton at most three times'});
const VOW = new Set(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW']);
const strip = p => p.replace(/\d/g, '');
let MEMO = null;
export function c4PhonemeInventoryV1(lex) {
  if (MEMO && MEMO.lex === lex) return MEMO.inv;
  const on = new Map(), nu = new Map(), co = new Map(), med = new Map(), bump = (m, k) => m.set(k, (m.get(k) || 0) + 1);
  for (const w of [...lex.common].sort()) {
    const ph = lex.cmu.byWord.get(w)?.[0]; if (!ph) continue; const p = ph.map(strip), vi = p.map((x, i) => VOW.has(x) ? i : -1).filter(i => i >= 0); if (!vi.length) continue;
    const onset = p.slice(0, vi[0]); if (onset.length <= 3) bump(on, onset.join(' '));
    for (const i of vi) bump(nu, p[i]);
    const coda = p.slice(vi.at(-1) + 1); if (coda.length <= 2) bump(co, coda.join(' '));
    for (let k = 1; k < vi.length; k++) { const c = p.slice(vi[k - 1] + 1, vi[k]); if (c.length === 1) bump(med, c[0]); }
  }
  const table = (m, min) => { const xs = [...m].filter(([k, n]) => n >= min).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); let tot = 0; const out = xs.map(([k, n]) => { tot += Math.sqrt(n); return {phones: k ? k.split(' ') : [], w: tot}; }); return {rows: out, total: tot}; };
  const inv = {onset: table(on, 40), nucleus: table(nu, 1), coda: table(co, 40), medial: table(med, 40)};
  MEMO = {lex, inv}; return inv;
}
const draw = (t, rng) => { const x = rng() * t.total; for (const r of t.rows) if (x < r.w) return r.phones; return t.rows.at(-1).phones; };

                                                                                                            
export function c4PhonemeCandidateV1(inv, rng) {
  const q = rng(), syl = q < .08 ? 1 : q < .78 ? 2 : 3, phones = [], recipe = [];
  for (let s = 0; s < syl; s++) {
    const onset = s === 0 ? draw(inv.onset, rng) : draw(inv.medial, rng), nucleus = draw(inv.nucleus, rng);
    phones.push(...onset, nucleus); recipe.push(`${onset.join('')||'0'}/${nucleus}`);
    if (s === syl - 1) { if (rng() >= C4_PHONEME_POLICY.open_final_share) { const c = draw(inv.coda, rng); phones.push(...c); recipe[recipe.length - 1] += `/${c.join('') || '0'}`; } }
  }
  return {phones, recipe: recipe.join('+'), operator: 'c4_phoneme_inventory'};
}

                                                                                                                                     
                                                                                                                                                                                
export function c4PickDiverseV1(sorted, n) {
  const out = [], start = new Map(), end = new Map(), skel = new Map(), rest = [];
  const sk = s => s.replace(/[aeiouy]/g, 'V').replace(/[^V]/g, 'C');
  for (const r of sorted) {
    if (out.length >= n) break; const s = W(r.name), a = s.slice(0, 3), b = s.slice(-3), c = sk(s);
    if ((start.get(a) || 0) >= 2 || (end.get(b) || 0) >= 2 || (skel.get(c) || 0) >= 3) { rest.push(r); continue; }
    out.push(r); start.set(a, (start.get(a) || 0) + 1); end.set(b, (end.get(b) || 0) + 1); skel.set(c, (skel.get(c) || 0) + 1);
  }
  for (const r of rest) { if (out.length >= n) break; out.push(r); }
  return out;
}
