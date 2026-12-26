                                                                                                                                       
                                                                                                                                
                                                                                                                                          
                                                                                                                                    
                                                                                                                                       
                                                                                                                                     
                                                                                                                                        
                                                                                                                                        
                                                                                                                                       
                                           
import {stemRestatementNqr2} from './nqr2_formation_v1.mjs';
import {nqr2StemFamilyV1} from './nqr2_supply_v1.mjs';
import {nqr3LexiconsV1} from './nqr3_source_eligibility_v1.mjs';

export const NQR31_FORMATION_QUALITY = Object.freeze({
  id: 'NQR31_FORMATION_QUALITY_V1', switch: 'cfg.nqr31_components.blend', score_effect: 'none (admission only; a vetoed proposal uses its attempt)',
  scope: 'two-source formed names; never real words, island G or invented (phoneme-first) names, initialisms or one-source names',
  rules: Object.freeze({
    same_stem: 'the two sources restate one stem: NQR-2 stem rule or stem family (identical, shared stem, OEWN derivation), one a prefix or compound part of the other, a shared start of all but one letter of the shorter (5+), one base after one prefix and/or suffix (unfair+fairness), or a one-letter internal spelling variant with one pronunciation (cosy+cozy): Laborb, Physerapy, Usaguse, Fairnair, CosyCozy; not look-alikes (plant+planet, pink+ink)',
    shared_part: 'the two sources share a compound part (a lowercase dictionary word whose pronunciation is part of the compound\'s): handsewn+handmade, seaside+seacoast; not a shared suffix (fairness+kindness)',
    description_phrase: 'a two-word phrase whose two words are description words or verified relations of them, a listing rather than a name: "Unjust Foul", "Keyboard Typewriter" (every such phrase of islands C/F/J; unrelated phrases such as "Velvet Bread" stay)',
    overlong_closed_compound: 'two whole words run together into more than 11 letters, or into 10+ letters and 4+ syllables (also through an elided or shared silent e, or a clip that is itself a word of its source): handmadehandwoven, Usexercise, Exercisuse, Recoverill',
    silent_e_hardening: 'a source loses its silent e before a/o/u so a soft c or g turns hard: Practicuse (practice+use)',
    fragment_source: 'a clipped source keeps fewer than 3 letters (a shared seam letter counts for both) or no vowel letter, except an onset substitution (smog, brunch): Rentin, Daise, Repof, Employme, Ripewriter, Woboratory',
    ending_only_source: 'a clipped source contributes only a common ending, or (8+ letters) its own suffix after at most one letter, while the other keeps half of itself: Tailtion, Invoition, Typewriage, Alteralor, Marriadal, Woratory',
    negation_lost: 'a negative-prefix source is clipped to exactly its base word, so the name says the opposite: Unfairjust (unjust -> just)',
    seam_geminate: 'a clip glued to a whole word doubles the seam letter instead of sharing it, in every reading of the seam: Emerroof (Emeroof stays)',
    compound_splinter: 'a clipped compound source is cut 1 letter (or 2 with no vowel) into its second part, in every reading of the seam: Keybiter, Typewroard, billfocase',
    near_whole_clip: 'a clipped head drops only its last (not silent-e) letter, so it reads as a misspelt word, in every reading of the seam: wallecase',
    long_clip_plus_word: 'a one-syllable clip glued to a whole word, 8+ letters when the whole word has 2+ syllables, else 9+ (a clip that is a whole compound part does not count): Mouncabin, Samparcel, Rencabin; walletbook stays',
    pseudo_compound: 'both sources clipped and the seam makes a dictionary word that is neither source nor a part or base of one: Ribbiter (biter), Statemount (mount); not a word inside one contribution (glamping)',
    reads_as_other_word: 'the name is mostly (70%+) another lowercase dictionary word of 6+ letters that is neither source: Unfiction (fiction)',
  }),
});
const W = x => String(x || '').toLowerCase().replace(/[^a-z]/g, '');
const VOWEL = /[aeiouy]/;
const RELATED_REASONS = new Set(['two_sources_same_verified_root', 'two_verified_sources_relation_unknown', 'exact_prose_root', 'oewn_same_synset', 'oewn_hypernym', 'oewn_mero_part', 'oewn_holo_part']);
const SUFFIXES = ['ation', 'ition', 'ution', 'tion', 'sion', 'ion', 'ment', 'ness', 'ance', 'ence', 'ancy', 'ency', 'ality', 'ility', 'ity', 'age', 'ure', 'ism', 'ist',
  'atory', 'ery', 'ary', 'ory', 'ship', 'hood', 'dom', 'eer', 'ee', 'er', 'or', 'ar', 'ics', 'ette', 'ice', 'ical', 'ial', 'ual', 'al', 'ic', 'ative', 'ive', 'ious', 'eous',
  'ous', 'able', 'ible', 'ful', 'less', 'ish', 'ly', 'ize', 'ise', 'ify', 'ate', 'ing', 'ed', 'es'].sort((x, y) => y.length - x.length);
const PREFIXES = ['anti', 'dis', 'non', 'mis', 'pre', 'sub', 'un', 'in', 'im', 'il', 'ir', 're', 'de', 'ex', 'co'].sort((x, y) => y.length - x.length);
const NEGATIVE = ['dis', 'non', 'un', 'in', 'im', 'il', 'ir'];
                                                                                                                   
export const NQR31_ENDINGS = Object.freeze(['ation', 'ition', 'ution', 'tion', 'sion', 'ion', 'ment', 'ement', 'ness', 'ance', 'ence', 'ancy', 'ency', 'ity', 'ality', 'ility', 'lity', 'age', 'iage', 'ing', 'ous', 'ure', 'ism', 'ist', 'ise', 'ize', 'ive', 'ics', 'ic', 'al', 'er', 'or', 'ly', 'es', 'ed']);
const lcs = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[a.length - 1 - i] === b[b.length - 1 - i]) i++; return i; };
const lcp = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };
const LEXC = new Map();
function lexOf(ctx) { if (ctx.lex) return ctx.lex; const k = String(ctx.root || ''); if (!LEXC.has(k)) { try { LEXC.set(k, nqr3LexiconsV1(ctx.root)); } catch { LEXC.set(k, {cmu: null, hun: null}); } } return LEXC.get(k); }
                                                                                                                       
function isWord(w, lex) { if (w.length < 3 || !lex.hun?.words?.has(w) || !lex.cmu?.byWord?.has(w)) return false; return Boolean(lex.hun.caseForms?.get(w)?.lower); }
                                                                                                                
                                                                                                                      
const strip = p => p.map(x => String(x).replace(/\d/g, '')).join(' ');
const PARTS = new WeakMap(), BASES = new WeakMap(), memo = (m, lex) => { let x = m.get(lex); if (!x) m.set(lex, x = new Map()); return x; };                      
function partsOf(w, lex, ctx) {
  const mp = memo(PARTS, lex); if (mp.has(w)) return mp.get(w);
  const out = []; const pw = lex.cmu?.byWord?.get(w);
  for (let i = 3; i <= w.length - 3; i++) {
    const x = w.slice(0, i), y = w.slice(i); if (!isWord(x, lex, ctx) || !isWord(y, lex, ctx)) continue;
    if (pw?.length) { const whole = new Set(pw.map(strip)); if (!(lex.cmu.byWord.get(x) || []).some(px => (lex.cmu.byWord.get(y) || []).some(py => whole.has(strip([...px, ...py]))))) continue; }
    out.push([x, y]);
  }
  mp.set(w, out); return out;
}
const stemForms = s => [s, s + 'e', s.replace(/(.)\1$/, '$1'), s.replace(/i$/, 'y')];
                                                                                                                          
const isWordX = (w, lex, ctx) => isWord(w, lex, ctx) || (Boolean(lex.cmu?.byWord?.has(w)) && PREFIXES.some(p => w.startsWith(p) && w.length - p.length >= 3 && isWord(w.slice(p.length), lex, ctx)));
                                                                                                        
function basesOf(w, lex, ctx) {
  const mb = memo(BASES, lex); if (mb.has(w)) return mb.get(w);
  const out = new Set(), add = s => { for (const t of stemForms(s)) if (t.length >= 3 && t !== w && isWordX(t, lex, ctx)) out.add(t); };
  const unpre = [w]; for (const p of PREFIXES) if (w.startsWith(p) && w.length - p.length >= 3) { unpre.push(w.slice(p.length)); add(w.slice(p.length)); }
                                                                                                                                    
  for (const x of unpre) for (const s of SUFFIXES) if (x.endsWith(s) && x.length - s.length >= 3) add(x.slice(0, -s.length));
  mb.set(w, out); return out;
}
function editDistance1(a, b) { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return e + (a.length - i) + (b.length - j) <= 1; }
function samePronunciation(a, b, lex) { const pa = lex.cmu?.byWord?.get(a), pb = lex.cmu?.byWord?.get(b); if (!pa?.length || !pb?.length) return true; const A = new Set(pa.map(strip)); return pb.some(x => A.has(strip(x))); }
function cmuSyllables(w, lex) { const p = lex.cmu?.byWord?.get(w); if (p?.length) return Math.min(...p.map(x => x.filter(ph => /\d$/.test(ph)).length)); let g = 0, inV = false; for (const ch of w) { const v = VOWEL.test(ch); if (v && !inV) g++; inV = v; } if (/[^aeiouy]e$/.test(w) && g > 1) g--; return Math.max(1, g); }
                                                                                                                       
function wholeFusion(s, a, b, ctx) {
  for (const [x, y] of [[a, b], [b, a]]) {
    if (s === x + y) return {x, y, kind: 'concat'};
    for (let k = Math.min(4, x.length - 1, y.length - 1); k >= 1; k--) if (x.slice(-k) === y.slice(0, k) && s === x + y.slice(k)) return {x, y, kind: 'overlap', k};
    if (/[^aeiou]e$/.test(x) && s === x.slice(0, -1) + y) return {x, y, kind: 'silent_e'};
  }
  return null;
}
                                                                                                                         
function morphSuffix(src, lex, ctx) { for (const s of SUFFIXES) if (src.endsWith(s) && src.length - s.length >= 2 && stemForms(src.slice(0, -s.length)).some(t => isWord(t, lex, ctx))) return s; return ''; }
const firstVowel = w => { const m = w.search(VOWEL); return m < 0 ? w.length : m; };
                                                                                                                                       
                                                              
const onsetSub = (H, T, head, tail) => { const oh = firstVowel(H), ot = firstVowel(T); return oh >= 1 && oh <= 3 && head === H.slice(0, oh) && tail === T.slice(ot) && tail.length >= 2; };


                                                                                                                                    
                                                                                                                             
export function blendSplitV1(surface, a, b) {
  let best = null;
  for (const [H, T] of [[a, b], [b, a]]) {
    const h = lcp(surface, H), t = lcs(surface, T); if (!h || !t || h + t < surface.length) continue;
                                                                                                  
    const head = surface.slice(0, h), tailStart = surface.length - t, tail = surface.slice(Math.max(h, tailStart)), overlap = Math.max(0, h - tailStart);
    const c = {head, tail, H, T, headWhole: h >= H.length, tailWhole: t >= T.length, overlap, cover: h + t};
    if (!best || c.head.length > best.head.length) best = c;
  }
  return best;
}

                                                                                                        
function readingDefectV1(head, tail, H, T, s, lex, ctx) {
  const hWhole = head === H, tWhole = tail === T;
                                                                                                                                   
                                                                                               
  if (!onsetSub(H, T, head, tail) && ((!hWhole && (head.length < 2 || !VOWEL.test(head))) || (!tWhole && (tail.length < 2 || !VOWEL.test(tail))))) return 'fragment_source';
  if (!hWhole && tWhole && head.at(-1) === T[0]) return 'seam_geminate';
  if (hWhole && !tWhole && tail[0] === H.at(-1)) return 'seam_geminate';
  {
    if (!hWhole) for (const [x] of partsOf(H, lex, ctx)) { const into = head.length - x.length; if (into === 1 || (into === 2 && (!VOWEL.test(head.slice(x.length)) || isWord(tail, lex, ctx)))) return 'compound_splinter'; }
    if (!tWhole) for (const [, y] of partsOf(T, lex, ctx)) { const into = tail.length - y.length; if (into === 1 || (into === 2 && !VOWEL.test(tail.slice(0, 2)))) return 'compound_splinter'; }
  }
  if (!hWhole && head.length === H.length - 1 && !/e$/.test(H)) return 'near_whole_clip';
  return '';
}

export function nqr31FormationVetoV1(row = {}, ctx = {}) {
  const type = String(row.candidate_type || '').toLowerCase(), island = String(row.island || '').toUpperCase();
  if (island === 'G' || type === 'real' || type === 'invented' || type === 'initialism') return '';
  const comps = String(row.formation_components || '').split('|').map(W).filter(Boolean), a = W(row.formation_source_a || row.source_a || comps[0]), b = W(row.formation_source_b || row.source_b || comps[1]);
  if (!a || !b || a.length < 3 || b.length < 3) return '';
  const disp = String(row.display_surface || row.name || '').trim(), multi = /\s/.test(disp), s = W(disp); if (!s) return '';
  const lex = lexOf(ctx);
                                                                         
                                                                                                                                         
                                                                             
  let restate = false, fam = ''; try { restate = Boolean(stemRestatementNqr2(a, b)); fam = nqr2StemFamilyV1(a, b, ctx.graph || null); } catch { restate = false; fam = ''; }
  if (restate || a === b || ['identical', 'shared_stem', 'oewn_derivation'].includes(fam)) return 'same_stem';
                                                                                                                                    
                                                                                                                                      
  { const [sh, lo] = a.length <= b.length ? [a, b] : [b, a]; if (lo.startsWith(sh) || partsOf(lo, lex, ctx).some(p => p.includes(sh)) || lcp(a, b) >= Math.max(5, sh.length - 1)) return 'same_stem'; }
                                                                                                                                     
                                                                                                                 
  if (Math.min(a.length, b.length) >= 4 && a[0] === b[0] && a.at(-1) === b.at(-1) && editDistance1(a, b) && samePronunciation(a, b, lex)) return 'same_stem';
  { const ba = new Set([a, ...basesOf(a, lex, ctx)]); for (const x of [b, ...basesOf(b, lex, ctx)]) if (ba.has(x)) return 'same_stem'; }
  { const pa = new Set(partsOf(a, lex, ctx).flat()), pb = new Set(partsOf(b, lex, ctx).flat()); for (const p of pa) if (pb.has(p) || p === b) return 'shared_part'; for (const p of pb) if (p === a) return 'shared_part'; }
                                                                                                                                        
                             
  if (multi) {
    const related = RELATED_REASONS.has(String(row.project_relevance_reason || '')) || String(row.contextual_pair_authority_kind || '').startsWith('nqr');
    return related ? 'description_phrase' : '';
  }
                                                                              
  const f = wholeFusion(s, a, b, ctx);
  if (f && f.kind === 'concat' && s.length > 11) return 'overlong_closed_compound';
  if (f && f.kind === 'silent_e' && /[cg]e$/.test(f.x) && /^[aou]/.test(f.y)) return 'silent_e_hardening';
                                                                                                                                  
                                                                                                                           
  if (f && s.length >= 10 && (f.kind !== 'overlap' || (f.k === 1 && /[^aeiou]e$/.test(f.x))) && cmuSyllables(f.x, lex) + cmuSyllables(f.y, lex) >= 4) return 'overlong_closed_compound';
  if (f && f.kind === 'concat') return '';
  const sp = blendSplitV1(s, a, b); if (!sp) return '';
  const headShare = sp.head.length / sp.H.length;
                                                                                                             
  {
    const tailC = sp.tail.length + sp.overlap, tailFrag = s.slice(s.length - tailC), onset = onsetSub(sp.H, sp.T, sp.head, sp.tail) || onsetSub(sp.H, sp.T, s.slice(0, s.length - tailC), tailFrag);
    const weak = (c, frag, whole) => !whole && !onset && (c < 3 || !VOWEL.test(frag));
    if (weak(sp.head.length, sp.head, sp.headWhole) || weak(tailC, tailFrag, sp.tailWhole)) return 'fragment_source';
  }
                                                                                                               
  if (!sp.tailWhole && NQR31_ENDINGS.includes(sp.tail) && headShare >= .5) return 'ending_only_source';
  if (!sp.tailWhole && s.length >= 8 && headShare >= .5) { const suf = morphSuffix(sp.T, lex, ctx); if (suf && sp.tail.endsWith(suf) && sp.tail.length - suf.length <= 1) return 'ending_only_source'; }
                                                               
  for (const [frag, src, whole] of [[sp.head, sp.H, sp.headWhole], [sp.tail, sp.T, sp.tailWhole]]) if (!whole) for (const p of NEGATIVE) if (src.startsWith(p) && src.slice(p.length) === frag && isWord(frag, lex, ctx)) return 'negation_lost';
                                                                                                                                        
                                                                                                                                      
                                                                                              
  { const hMax = sp.head.length, hMin = Math.max(1, s.length - (sp.tail.length + sp.overlap)), found = [];
    for (let k = hMax; k >= hMin; k--) { const head = s.slice(0, k), tail = s.slice(k); if (!tail) continue; const d = readingDefectV1(head, tail, sp.H, sp.T, s, lex, ctx); found.push(d); if (!d) break; }
    if (found.length && found.every(Boolean)) return found[0]; }
                                                                                                                           
  const isPart = (frag, src) => partsOf(src, lex, ctx).some(([x, y]) => x === frag || y === frag);
  const tailPart = !sp.tailWhole && (isPart(sp.tail, sp.T) || isPart(s.slice(s.length - sp.tail.length - sp.overlap), sp.T));
  const headPart = !sp.headWhole && isPart(sp.head, sp.H);
  const minLen = w => cmuSyllables(w, lex) >= 2 ? 8 : 9, eFusion = f?.kind === 'silent_e';                                                     
  if (!eFusion && sp.tailWhole && !sp.headWhole && !headPart && cmuSyllables(sp.head, lex) === 1 && s.length >= minLen(sp.T)) return 'long_clip_plus_word';
  if (!eFusion && sp.headWhole && !sp.tailWhole && !tailPart && cmuSyllables(sp.tail, lex) === 1 && s.length >= minLen(sp.H) && sp.tail.length < sp.T.length * .6) return 'long_clip_plus_word';
                                                                                                                                   
                                                                                                                            
  if (sp.headWhole !== sp.tailWhole) {
    const tie = (w, src) => w === src || (isWordX(w, lex, ctx) && (basesOf(src, lex, ctx).has(w) || partsOf(src, lex, ctx).some(p => p.includes(w))));
                                                                                                                                         
    const head = sp.tailWhole ? s.slice(0, s.length - sp.T.length) : sp.H, tail = sp.tailWhole ? sp.T : s.slice(sp.H.length);
    if (head && tail && tie(head, sp.H) && tie(tail, sp.T) && (s.length > 11 || (s.length >= 10 && cmuSyllables(head, lex) + cmuSyllables(tail, lex) >= 4))) return 'overlong_closed_compound';
  }
                                                                                                                               
                                                                                                                                
                                                       
  if (!sp.headWhole && !sp.tailWhole) {
    const rel = w => [a, b].some(src => w === src || partsOf(src, lex, ctx).some(p => p.includes(w)) || basesOf(src, lex, ctx).has(w));
    const hEnd = sp.head.length, tStart = s.length - (sp.tail.length + sp.overlap);
    for (let i = 3; i <= s.length - 3; i++) { const x = s.slice(0, i), y = s.slice(i); if (!isWord(x, lex, ctx) || !isWord(y, lex, ctx)) continue; if ((i > hEnd && !rel(x)) || (i < tStart && !rel(y))) return 'pseudo_compound'; }
  }
  for (let i = 0; i < s.length; i++) for (let j = s.length; j - i >= 6; j--) { const w = s.slice(i, j); if ((j - i) / s.length >= .7 && w !== a && w !== b && !a.includes(w) && !b.includes(w) && isWord(w, lex, ctx)) return 'reads_as_other_word'; }
  return '';
}
