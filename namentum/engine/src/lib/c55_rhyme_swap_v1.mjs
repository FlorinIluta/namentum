                                                                                                                                         
                      
  
                                                                                                                                         
                                                                                                                                      
                                                                                                                                        
                                                                                   
  
                                                                                                                                    
                                                                                                                                
                                                                                                                                  
                                                                                                                               
  
                                                                                                                                        
                                                                                                                                     
                                                                                                                                        
                                                                                               
                                                                                                                                  
                                                                                                                                        
                                                                                                         
                                                                                                                                   
                                                                                                                                        
                                                                                                                                    
                                                                                                 
                                                                                                                                      
                                                                                                                   
                         
import {W, isWordV1, nearCommonWordV1, readsAsOtherWordsV1, spellingNaturalnessV1} from './c4_lexicon_v1.mjs';
import {c4FormationQualityV1} from './c4_formation_v1.mjs';

export const C55_RHYME_SWAP_POLICY = Object.freeze({
  id: 'C55_RHYME_SWAP_V1', switch: 'cfg.c55_components.rhyme_swap', op: 'rhyme_swap', island_roles: Object.freeze(['blend']),
  host: Object.freeze({min_letters: 6, max_letters: 11, part_min_letters: 3, classes: Object.freeze(['imagery', 'quality', 'abstract', 'artifact', 'food', 'other'])}),
  suffix_halves: Object.freeze(['less', 'ship', 'like', 'ward', 'wards', 'some', 'hood', 'dom', 'man', 'men', 'ness', 'ful', 'wise', 'ling', 'let', 'kin', 'age', 'ism', 'ist', 'ers', 'ing', 'ion', 'ity', 'ess', 'ate', 'ize', 'est', 'able', 'ible', 'ous', 'ery', 'one', 'any', 'ever', 'what', 'self', 'body', 'thing', 'where', 'how']),
                                                                                                              
  prefix_halves: Object.freeze(['over', 'under', 'upper', 'inner', 'outer', 'fore', 'out', 'mid', 'non', 'self', 'ana', 'anti', 'multi', 'semi', 'super']),
                                                                                                                    
  class_prior: Object.freeze({imagery: 1, artifact: .9, food: .9, other: .8, abstract: .75, quality: .7}), class_weight: .06,
                                                                                                 
  situation_lexfiles: Object.freeze(['noun.act', 'noun.event', 'noun.state', 'noun.possession', 'noun.feeling', 'noun.motive']),
  per_literal: 40, familiarity_senses: 4, familiarity_weight: .04, shape_score: .9,
                                                                                                                                         
                                                                                                                                                               
                                                                                                                                   
                                                                                                        
  island_share: .3, display_mechanical: true, per_word_in_island: 1,
});
const CFG = {rhyme_swap: false};
export function c55ConfigureV1(sw = {}) { CFG.rhyme_swap = sw?.rhyme_swap === true; return {...CFG}; }
export function c55ConfigV1() { return {...CFG}; }

const VOWELS = new Set(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW']);
const strip = p => String(p).replace(/\d/g, '');
const prons = (lex, w) => lex.cmu.byWord.get(W(w)) || [];
                                                                                    
function monoV1(lex, w) {
  const p = prons(lex, w)[0]; if (!p) return null; const ph = p.map(strip), vi = ph.map((x, i) => VOWELS.has(x) ? i : -1).filter(i => i >= 0);
  return vi.length === 1 ? {onset: ph.slice(0, vi[0]).join(' '), rime: ph.slice(vi[0]).join(' ')} : null;
}
const plainWord = (lex, w) => lex.common.has(w) && !!lex.hun.lowercaseAttested?.has(w);

                                                                                                                              
                                                                           
let MEMO = null;
export function c55CompoundTableV1(lex, vocab, {senseOf = () => 1, cautious = () => false, isNoun = () => true, isThing = () => true} = {}) {
  if (MEMO && MEMO.lex === lex && MEMO.vocab === vocab) return MEMO.table;
  const P = C55_RHYME_SWAP_POLICY, cls = vocab?.classes || {}, suffix = new Set([...P.suffix_halves, ...P.prefix_halves]), okClass = new Set(P.host.classes);
  const clean = w => plainWord(lex, w) && !(cls[w]?.[1]) && !cautious(w), half = w => clean(w) && cls[w]?.[0] !== 'body';
  const compounds = [], byRime = new Map();
  for (const h of [...lex.common].sort()) {
    if (h.length < P.host.min_letters || h.length > P.host.max_letters || !clean(h) || !okClass.has(cls[h]?.[0]) || !isNoun(h) || !isThing(h)) continue;
    const hp = prons(lex, h).map(p => p.map(strip).join(' '));
    for (let k = P.host.part_min_letters; k <= h.length - P.host.part_min_letters; k++) {
      const x = h.slice(0, k), y = h.slice(k); if (!plainWord(lex, x) || !plainWord(lex, y) || suffix.has(x) || suffix.has(y)) continue;
                                                                                                                                         
                                           
      if (!half(x) || !half(y)) break;
      const joined = prons(lex, x).flatMap(a => prons(lex, y).map(b => [...a, ...b].map(strip).join(' ')));
      if (!joined.some(j => hp.includes(j))) continue;
      compounds.push({host: h, head: x, tail: y, senses: Math.max(1, Number(senseOf(h)) || 1), cls: cls[h][0]}); break;
    }
  }
  for (const c of compounds) for (const [part, keep, pos] of [[c.head, c.tail, 'head'], [c.tail, c.head, 'tail']]) {
    const m = monoV1(lex, part); if (!m || !cls[keep] || cls[keep][1]) continue;                                                        
    if (!byRime.has(m.rime)) byRime.set(m.rime, []); byRime.get(m.rime).push({...c, swapped: part, keep, pos, onset: m.onset});
  }
  for (const xs of byRime.values()) xs.sort((a, b) => b.senses - a.senses || (a.host < b.host ? -1 : a.host > b.host ? 1 : a.pos < b.pos ? -1 : 1));
  const table = {compounds: compounds.length, byRime};
  MEMO = {lex, vocab, table}; return table;
}
export function c55ResetMemoForTestsV1() { MEMO = null; }

                                                                                                                                        
                                                                                                                         
export function c55RhymeSwapCandidatesV1(lex, table, literals = [], {unsafe = () => false, perLiteral = C55_RHYME_SWAP_POLICY.per_literal} = {}) {
  const out = [], seen = new Set();
  for (const l of literals) {
    if (l.of) continue;                                                                                       
    const s = W(l.term), m = s.length >= 3 ? monoV1(lex, s) : null; if (!m) continue; let n = 0;
    for (const e of table.byRime.get(m.rime) || []) {
      if (n >= perLiteral) break;
      if (e.onset === m.onset || e.swapped === s || e.keep === s || e.host.includes(s) || s.includes(e.keep) || e.keep.slice(0, 3) === s.slice(0, 3)) continue;
      if (unsafe(e.host) || unsafe(e.swapped) || unsafe(e.keep)) continue;
      const surface = e.pos === 'head' ? s + e.keep : e.keep + s; if (seen.has(surface)) continue; seen.add(surface);
      const a = {...l, kind: 'L'}, b = {term: e.keep, kind: 'D', relation: 'rhyme_swap', from: e.host, swapped: e.swapped};
      const mine = {src: s, piece: s, whole: true, position: e.pos}, kept = {src: e.keep, piece: e.keep, whole: true, position: e.pos === 'head' ? 'tail' : 'head'};
      out.push({op: 'rhyme_swap', surface, a, b, parts: e.pos === 'head' ? [mine, kept] : [kept, mine], overlap: 0, host: e.host, swapped: e.swapped, host_senses: e.senses, host_class: e.cls});
      n++;
    }
  }
  return out;
}

                                                                                                                                  
                                                                                                                                         
                                                                                                                                     
                                                                                                                               
export function c55RhymeSwapQualityV1(lex, c, {vocab = null, avoid = new Set()} = {}) {
  const P = C55_RHYME_SWAP_POLICY, s = W(c.surface), q = c4FormationQualityV1(lex, {...c, op: 'short_compound'}, {vocab, avoid});
  const sig = {...(q.signals || {}), host: c.host, swapped: c.swapped}, fail = d => ({score: 0, defect: d, signals: sig});
  if (q.defect) return {...q, signals: sig};
  const [h, t] = c.parts.map(p => W(p.src)); if (h.at(-1) === t[0]) return fail('doubled_seam');
  if (isWordV1(lex, s)) return fail('is_existing_word');
  const near = nearCommonWordV1(lex, s, {exclude: [h, t, c.host]}); if (near) return fail(`near_word:${near}`);
  if (readsAsOtherWordsV1(lex, s, [h, t])) return fail('reads_as_other_words');
  if (spellingNaturalnessV1(lex, s).mean < -4.3) return fail('unnatural_spelling');
  const fam = Math.min(1, (Number(c.host_senses) || 1) / P.familiarity_senses), prior = P.class_prior[c.host_class] ?? .75;
                                                                                                                                       
                                                                                                                                  
  const score = Math.max(0, Math.min(1, q.score / .92 - P.familiarity_weight * (1 - fam) - P.class_weight * (1 - prior)));
  return {score: +score.toFixed(6), defect: '', signals: {...sig, familiarity: +fam.toFixed(3), host_class: c.host_class || ''}};
}

                                                                                                                                        
export function c55ShapeV1(surface, srcs = []) {
  const s = W(surface), S = srcs.map(W).filter(Boolean), keep = S.find((x, i) => i > 0 && (s.startsWith(x) || s.endsWith(x))) || S[1] || '';
  const head = s.startsWith(keep) ? keep : s.slice(0, s.length - keep.length), tail = s.startsWith(keep) ? s.slice(keep.length) : keep;
  return {shape: 'rhyme_pun', head, tail, family: `word:${keep}`, root_share: 1};
}
