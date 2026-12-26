                                                                                                                                     
                                                                                                                                       
                                                                                                                                    
                                                                                                                                  
                                                                                      
                                                                                                                                        
                                                                          
                                                                                   
                                                                 
                                                                                                                     
                                                                                        
                                                                                                                                            
                                                                                                                                    
                                                        
                                                                                                                                    
                                                              
                                                                            
                                                                            
                                                                                                                                  
                                                                                                                                
                                                                                                                                      
                                                                                                                                                                                                 
                                                                                                                                    
                                                                                                                                          
                                                                                                                
                                                                                                                                      
                                                                                                                                  
                                                                                                                                       
                     
                                                                       
import {W, syllableCountV1, isWordV1} from './c4_lexicon_v1.mjs';
import {C4_BRAND_ENDINGS, C4_FORMANT_HEADS} from './c4_formation_v1.mjs';
import {c41IsAudienceKeyV1} from './c41_roles_v1.mjs';
import {C42_REFINE_POLICY, c42SplitFromPiecesV1, c42SeamFactorV1, c42PiecesOfRowV1} from './c42_refine_v1.mjs';
import {c52VariantKeyV1, c52VariantRepeatsV1} from './c52_variants_v1.mjs';
import {C54_PIECES_POLICY, c54ConfigV1, c54TailKindV1, c54BlendShapeV1} from './c54_pieces_v1.mjs';
import {C55_RHYME_SWAP_POLICY, c55ConfigV1, c55ShapeV1} from './c55_rhyme_swap_v1.mjs';

                                                                                                              
                                                                                                    
export const C41_ENDINGS_ADDED = Object.freeze(['ade', 'ina', 'ola']);
export const C41_BRAND_ENDINGS = Object.freeze([...C4_BRAND_ENDINGS, ...C41_ENDINGS_ADDED]);
                                                                                                  
const FAMILY_ENDINGS = [...new Set([...C41_BRAND_ENDINGS, 'ic', 'ique', 'ible', 'able', 'ent', 'ance', 'ence', 'ant', 'ine', 'ite', 'ure', 'ory', 'ary', 'eum', 'ion', 'ian', 'ean', 'is', 'us', 'um', 'os', 'el', 'et', 'en', 'an', 'on', 'er', 'ar', 'or', 'ee', 'ie', 'i', 'e', 'y'])].sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
const ENDING_SET = new Set(C41_BRAND_ENDINGS);
export const C41_SELECTION_POLICY = Object.freeze({
  id: 'C41_SELECTION_V1', switch: 'cfg.c41_components.selection',
  shape_scores: Object.freeze({root_ending: 1, clip_ending: .88, fused_words: .80, phrase: .74, clip_fragment: .72, word_word: .70, formant_compound: .66, clip_word: .56, coined: .85}),
  root_share_min: .5,
  weights: Object.freeze({shape: .55, ending: .15, rhythm: .15, root: .15, echo_factor: .9}),
  formed: Object.freeze({slope: .35, pivot: .85, min: -.06, max: .045}),
  real: Object.freeze({category_word: -.05, product_word: -.02, category_relations: ['exact_prose_root', 'oewn_hypernym', 'oewn_same_synset', 'oewn_derivation', 'c4_literal_source'], product_relations: ['oewn_mero_part', 'oewn_mero_substance', 'oewn_mero_member', 'oewn_holo_part', 'oewn_holo_substance', 'oewn_holo_member']}),
  roles: Object.freeze({audience_real: -.12, audience_only_formed: -.08, audience_mixed_formed: -.03}),
  display: Object.freeze({repeat_penalty: .06, source_penalty: .03, per_source_free: 2, family_penalty: .04, per_family_free: 2, mechanical_ops: ['short_compound', 'evocative_phrase'], mechanical_free: 1, mechanical_penalty: .06, formula_ops: ['brand_suffix'], formula_free: 3, formula_penalty: .04}),
  island: Object.freeze({per_family: 2}),
});

const truthy = x => ['true', '1', 'yes'].includes(String(x ?? '').toLowerCase());
const num = (x, d = 0) => Number.isFinite(Number(x)) ? Number(x) : d;
                                                                                                                                          
                                                                                                       
export function c41VisibleWordV1(lex, vocab, w) { const k = W(w); return k.length >= 3 && !ENDING_SET.has(k) && !!lex?.hun?.lowercaseAttested?.has(k) && !!vocab?.classes?.[k]; }
export function c41EndingFamilyV1(t) { const k = W(t); return FAMILY_ENDINGS.find(e => k.endsWith(e) && k.length >= e.length) || k.slice(-3); }
                                                                                                                                      
                                                                                                                                  
                                     
export function c41NameLikeTailV1(t) { const k = W(t), fam = FAMILY_ENDINGS.find(e => k.endsWith(e)) || ''; return fam.length >= 2 || (k.length <= 3 && (/[aeiouy]$/.test(k) || /[aeiouy][^aeiouy]$/.test(k))); }

                                                                                                                                       
                                                                                                                                         
export function c41LiteralPartOkV1(lex, vocab, part = {}) {
  const t = W(part.term), of = W(part.of || ''), vis = w => c41VisibleWordV1(lex, vocab, w) || c41VisibleWordV1(lex, vocab, w.replace(/s$/, ''));
  if (!vis(t)) return false; const other = of.startsWith(t) ? of.slice(t.length) : of.endsWith(t) ? of.slice(0, of.length - t.length) : '';
  return !other || vis(other);
}

                                                                                                                                 
function splitOf(s, srcs) {
  let best = null;
  const tryPair = (A, B) => { for (let i = 1; i < s.length; i++) for (let k = 0; k <= 3 && k < i; k++) { const h = s.slice(0, i), t = s.slice(i - k); if (k && h.slice(-k) !== t.slice(0, k)) continue; if (!A.startsWith(h) || !B.endsWith(t) || t.length < 2) continue; const sc = (h === A ? 2 : 0) + (t === B ? 2 : 0) + h.length / 100 - k / 1000; if (!best || sc > best.sc) best = {sc, A, B, h, t, overlap: k}; } };
  if (srcs.length >= 2) { tryPair(srcs[0], srcs[1]); tryPair(srcs[1], srcs[0]); }
  return best;
}

                                                                                                                                
                                                                                              
export function c41ShapeV1(lex, vocab, {surface, srcs = [], op = '', phrase = false, ending = '', coined = false, pieces = null, overlap = 0}) {
  const s = W(surface), S = srcs.map(W).filter(Boolean), vis = w => c41VisibleWordV1(lex, vocab, w);
  if (coined) return {shape: 'coined', head: '', tail: '', family: `end:${c41EndingFamilyV1(s)}`, root_share: 1};                                
  if (op === C55_RHYME_SWAP_POLICY.op && c55ConfigV1().rhyme_swap) return c55ShapeV1(s, S);                                                                   
  if (phrase) return {shape: 'phrase', head: S[0] || '', tail: S[1] || '', family: `phrase:${S[0] || ''}`, root_share: 1};                                                   
  if (op === 'short_compound' || (S[1] && C4_FORMANT_HEADS.includes(S[1]) && s === S[0] + S[1])) return {shape: 'formant_compound', head: S[0] || '', tail: S[1] || '', family: `tail:${S[1] || s.slice(-4)}`, root_share: 1};
  if (op === 'brand_suffix' || (S.length === 1 && s.startsWith(S[0].slice(0, 3)))) {
    const e = ending || C41_BRAND_ENDINGS.filter(x => s.endsWith(x)).sort((a, b) => b.length - a.length)[0] || c41EndingFamilyV1(s), st = s.slice(0, s.length - e.length), A = S[0] || st;
    const share = st === A || st + 'e' === A || vis(st) ? 1 : st.length / Math.max(1, A.length);
    return {shape: share >= C41_SELECTION_POLICY.root_share_min ? 'root_ending' : 'clip_ending', head: st, tail: e, family: `end:${e}`, root_share: +share.toFixed(3)};
  }
  const sp = c42SplitFromPiecesV1(s, S, {pieces, overlap}) || splitOf(s, S);
  if (sp) {
                                                                                                                                     
                                                   
    let tw = ''; for (let k = s.length - 2; k >= 3; k--) { const t = s.slice(-k); if (sp.B.endsWith(t) && vis(t)) { tw = t; break; } }
                                                                                                                                       
    const headWord = (sp.h === sp.A || sp.h + 'e' === sp.A) && vis(sp.A), share = headWord ? 1 : sp.h.length / Math.max(1, sp.A.length), rootOk = headWord || share >= C41_SELECTION_POLICY.root_share_min;
                                                                                                                                              
    const kind = !tw && c54ConfigV1().pieces ? c54TailKindV1(lex, sp.t, sp.B, FAMILY_ENDINGS) : null;
    if (kind) return {shape: c54BlendShapeV1(kind, rootOk), head: sp.h, tail: sp.t, family: `end:${c41EndingFamilyV1(sp.t)}`, root_share: +share.toFixed(3), overlap: sp.overlap};
    if (!tw) return {shape: !c41NameLikeTailV1(sp.t) ? 'clip_fragment' : rootOk ? 'root_ending' : 'clip_ending', head: sp.h, tail: sp.t, family: `end:${c41EndingFamilyV1(sp.t)}`, root_share: +share.toFixed(3), overlap: sp.overlap};
    const head = s.slice(0, s.length - tw.length + (sp.t === sp.B ? sp.overlap : 0)), wholeHead = headWord && (head === sp.A || head === sp.h);
    const shape = wholeHead ? (sp.overlap > 0 && sp.t === sp.B ? 'fused_words' : 'word_word') : 'clip_word';
    return {shape, head, tail: tw, family: `tail:${tw}`, root_share: +share.toFixed(3), overlap: sp.overlap};
  }
                                                                   
  for (let i = 1; i <= s.length - 3; i++) { const t = s.slice(i); if (i >= 2 && vis(t)) { const h = s.slice(0, i); return {shape: vis(h) ? 'word_word' : 'clip_word', head: h, tail: t, family: `tail:${t}`, root_share: vis(h) ? 1 : .5}; } }
  return {shape: 'coined', head: '', tail: '', family: `end:${c41EndingFamilyV1(s)}`, root_share: 1};
}

                                                                                                                           
let ENDCOUNT = null;
function endingScore(lex, sh) {
  if (!['root_ending', 'clip_ending', 'clip_fragment', 'coined'].includes(sh.shape)) return .9;
  const fam = sh.family.replace(/^end:/, ''); if (FAMILY_ENDINGS.includes(fam)) return 1;
  if (!ENDCOUNT || ENDCOUNT.lex !== lex) { const m = new Map(); for (const w of lex.common) if (w.length >= 5) { const e = w.slice(-3); m.set(e, (m.get(e) || 0) + 1); } ENDCOUNT = {lex, m}; }
  return (ENDCOUNT.m.get(W(sh.tail).slice(-3)) || 0) >= 15 ? .9 : .75;
}
const echoOf = s => { for (let i = 0; i + 3 <= s.length; i++) { const g = s.slice(i, i + 3); if (s.indexOf(g, i + 3) >= 0) return g; } return ''; };

                                      
export function c41AppealV1(lex, vocab, spec) {
  const P = C41_SELECTION_POLICY, sh = c41ShapeV1(lex, vocab, spec), s = W(spec.surface);
  const syl = spec.phrase ? (spec.srcs || []).reduce((a, x) => a + syllableCountV1(lex, x), 0) : syllableCountV1(lex, s);
  const sylFit = spec.phrase ? (syl >= 2 && syl <= 4 ? 1 : .8) : syl === 3 ? 1 : syl === 2 ? .95 : syl === 4 ? .85 : syl === 1 ? .7 : .6;
  const L = s.length, lenFit = spec.phrase ? (L <= 12 ? 1 : .85) : L >= 5 && L <= 9 ? 1 : L === 4 || L === 10 ? .85 : .7;
  const root = sh.root_share >= .6 ? 1 : sh.root_share >= .45 ? .9 : .8, ending = endingScore(lex, sh), echo = spec.phrase ? '' : echoOf(s);
  const appeal = (P.weights.shape * (sh.shape === 'portmanteau' ? C54_PIECES_POLICY.portmanteau_shape_score : sh.shape === 'rhyme_pun' ? C55_RHYME_SWAP_POLICY.shape_score : P.shape_scores[sh.shape] ?? .8) + P.weights.ending * ending + P.weights.rhythm * sylFit * lenFit + P.weights.root * root) * (echo ? P.weights.echo_factor : 1) * c42SeamFactorV1(sh);
  return {appeal: +appeal.toFixed(6), shape: sh.shape, family: sh.family, signals: {head: sh.head, tail: sh.tail, root_share: sh.root_share, ending, syllables: syl, rhythm: +(sylFit * lenFit).toFixed(3), echo, seam: c42SeamFactorV1(sh) < 1}};
}
export function c41FormedDeltaV1(appeal) { const F = C41_SELECTION_POLICY.formed; return Math.max(F.min, Math.min(F.max, F.slope * (appeal - F.pivot))); }

                                                                          
export function c41SpecOfCandidateV1(c) { return {surface: c.surface, srcs: (c.parts || []).map(p => p.src), op: c.op, phrase: !!c.phrase, ending: c.ending || '', pieces: (c.parts || []).map(p => p.piece), overlap: c.overlap || 0}; }
export function c41SpecOfRowV1(r) {
  let src = []; try { src = JSON.parse(String(r.c4_sources || '[]')); } catch {}
  const srcs = src.length ? src.map(x => x.t) : [r.formation_source_a || r.source_a, r.formation_source_b || r.source_b].map(W).filter(Boolean);
  const phrase = String(r.surface_topology || '') === 'multiword_phrase' || /\s/.test(String(r.display_surface || '').trim()) || String(r.c4_op || '') === 'evocative_phrase';
  return {surface: r.surface_key || r.name, srcs, op: String(r.c4_op || '') === 'inherited' ? '' : String(r.c4_op || ''), phrase, ending: '', ...(c42PiecesOfRowV1(r) || {})};
}
                                                                
export function c41AudienceLineageV1(roles, sources) {
  if (!roles?.applies) return ''; const meaning = sources.filter(x => x.k === 'L' || x.k === 'R'); if (!meaning.length) return '';
  const aud = meaning.filter(x => c41IsAudienceKeyV1(roles, x.k === 'R' ? x.from : x.t, {of: x.of || ''}));
  return aud.length === 0 ? '' : aud.length === meaning.length ? 'only' : 'mixed';
}

                                                                                                                         
export function c41SelectionAdjustmentV1(r = {}, {lex, vocab, roles = null} = {}) {
  const P = C41_SELECTION_POLICY, fam = String(r.formation_family || ''), isReal = fam === 'real_word' || String(r.candidate_type) === 'real', reasons = [];
  if (fam === 'initialism' || String(r.candidate_type) === 'initialism') return {delta: 0, appeal: '', shape: 'initialism', family: '', role: '', reasons: ['initialism_not_adjusted']};
  if (String(r.island) === 'G' || fam === 'phoneme_first') { const a = c41AppealV1(lex, vocab, {surface: r.surface_key || r.name, coined: true}); return {delta: c41FormedDeltaV1(a.appeal), appeal: a.appeal, shape: 'abstract', family: a.family, role: '', reasons: ['shape:coined_abstract'], signals: a.signals}; }
  if (isReal) {
    let delta = 0, role = ''; const related = truthy(r.project_relevance_applicable), why = String(r.project_relevance_reason || ''), rootKey = W(r.project_relevance_root || '');
    if (roles?.applies && (c41IsAudienceKeyV1(roles, W(r.name)) || (related && rootKey && c41IsAudienceKeyV1(roles, rootKey)))) { delta += P.roles.audience_real; role = 'audience'; reasons.push(`audience_relation:${rootKey || W(r.name)}`); }
    else if (related && P.real.category_relations.includes(why)) { delta += P.real.category_word; reasons.push(`category_word:${why}`); }
    else if (related && P.real.product_relations.includes(why)) { delta += P.real.product_word; reasons.push(`product_word:${why}`); }
    return {delta, appeal: '', shape: 'real', family: '', role, reasons};
  }
  const spec = c41SpecOfRowV1(r), a = c41AppealV1(lex, vocab, spec); let delta = c41FormedDeltaV1(a.appeal); reasons.push(`shape:${a.shape}`);
  let src = []; try { src = JSON.parse(String(r.c4_sources || '[]')); } catch {}
  if (!src.length) src = [r.formation_source_a, r.formation_source_b].map(W).filter(Boolean).map(t => ({t, k: 'L'}));
  const aud = c41AudienceLineageV1(roles, src);
  if (aud === 'only') { delta += P.roles.audience_only_formed; reasons.push('audience_only_sources'); }
  else if (aud === 'mixed') { delta += P.roles.audience_mixed_formed; reasons.push('audience_and_business_sources'); }
  return {delta, appeal: a.appeal, shape: a.shape, family: a.family, role: aud ? `audience_${aud}` : '', reasons, signals: a.signals};
}

                                                                                                                   
                                                                                                                                    
                                                                                                                                          
                                                                                                                                       
                                                                                                                                       
                                                                                                                             
                                                                                                                                      
                                                                                                                              
export function c41DisplayOrderV1(rows = [], {limit = 30, familyCap = null, score = r => num(r.visible_quality_score)} = {}) {
  const P = C41_SELECTION_POLICY.display, famCap = Math.max(1, Number(familyCap) || Math.max(2, Math.ceil(limit * .34)));
  const pool = [...rows].sort((a, b) => score(b) - score(a) || String(a.name).localeCompare(String(b.name))), out = [], fam = new Map(), src = new Map(), opens = new Map(), ops = new Map(), ends = new Map(), variants = new Map();
  const openOf = r => W(r.name).slice(0, 3);
  const srcOf = r => [r.formation_source_a, r.formation_source_b, r.source_a, r.source_b].map(W).filter(x => x.length >= 3).map(x => x.slice(0, 3)).filter((x, i, a) => a.indexOf(x) === i && x !== openOf(r));
  const opOf = r => { const m = /_c4_([a-z_]+)$/.exec(String(r.generation_method || '')); return m ? m[1] : ''; };
  const eff = r => {
    let p = P.repeat_penalty * Math.max(0, (opens.get(openOf(r)) || 0) - (P.per_source_free - 1));
    for (const k of srcOf(r)) p += P.source_penalty * Math.max(0, (src.get(k) || 0) + (opens.get(k) || 0) - (P.per_source_free - 1));
    const f = String(r.c41_family || ''); if (f) p += String(r.c42_variety || '') === '1' && P.formula_ops.includes(opOf(r)) ? C42_REFINE_POLICY.display.formula_family_penalty * (ends.get(f) || 0) : P.family_penalty * Math.max(0, (ends.get(f) || 0) - (P.per_family_free - 1));
    const op = opOf(r); if (P.mechanical_ops.includes(op) || (op === C55_RHYME_SWAP_POLICY.op && C55_RHYME_SWAP_POLICY.display_mechanical)) p += P.mechanical_penalty * Math.max(0, (ops.get(op) || 0) - (P.mechanical_free - 1));                                         
    else if (P.formula_ops.includes(op)) p += P.formula_penalty * Math.max(0, (ops.get(op) || 0) - (P.formula_free - 1));
    p += P.repeat_penalty * c52VariantRepeatsV1(r, variants);                                                                        
    return score(r) - p;
  };
  while (out.length < limit && pool.length) {
    let bi = -1, bs = -Infinity;
    for (let i = 0; i < pool.length; i++) { const r = pool[i], k = String(r.formation_family || r.candidate_type || 'other'); if ((fam.get(k) || 0) >= famCap) continue; const e = eff(r); if (e > bs + 1e-12 || (Math.abs(e - bs) <= 1e-12 && bi >= 0 && String(r.name).localeCompare(String(pool[bi].name)) < 0)) { bs = e; bi = i; } }
    if (bi < 0) break;
    const r = pool.splice(bi, 1)[0], k = String(r.formation_family || r.candidate_type || 'other'); fam.set(k, (fam.get(k) || 0) + 1);
    opens.set(openOf(r), (opens.get(openOf(r)) || 0) + 1); for (const x of srcOf(r)) src.set(x, (src.get(x) || 0) + 1);
    const op = opOf(r); if (op) ops.set(op, (ops.get(op) || 0) + 1); const f = String(r.c41_family || ''); if (f) ends.set(f, (ends.get(f) || 0) + 1);
    const vk = c52VariantKeyV1(r); if (vk) variants.set(vk, (variants.get(vk) || 0) + 1);
    out.push({...r, c41_display_score: bs.toFixed(6)});
  }
  return out;
}
