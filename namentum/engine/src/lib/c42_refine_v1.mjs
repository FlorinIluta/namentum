                                                                                                                                    
                                      
                                                                                                                                        
                                                                                                                                        
                                                                                                                                     
                                                                                                                                     
                                                                                                                                        
                                                                                                                                     
                                                                                                                                      
                                                                                                                                          
                                                                                                                                   
                                                                                                                                      
                                                                                                                                        
                                                     
                                                                                                                              
                                                                                                                                         
                                                                              
                                                                                                                                        
                                                                                                                                       
                                                                                                                                             
                                                                                                                              
                                                                                                                                        
                                                                                                                                   
                                                                                                                                    
                                                                                                                                       
                                                                                                                                      
                                                                                         
                                                                                                                              
                                         
import fs from 'node:fs';
import path from 'node:path';
import {readCsv} from './csv.mjs';

export const C42_REFINE_POLICY = Object.freeze({
  id: 'C42_REFINE_V1', switch: 'cfg.c42_components',
  source_safety: Object.freeze({registry: 'data/generic/BRAND_SAFETY_TERM_POLICY_V1.csv', actions: ['WARNING', 'HARD_BLOCK'], categories: 'profanity_obscenity|sexual_explicit|hate_slur|abusive_insult|body_disgust', min_letters: 4}),
  merging_vowel_pairs: Object.freeze(['ea', 'ee', 'ei', 'eu', 'ie', 'oa', 'oe', 'oi', 'oo', 'ou', 'ai', 'au', 'ue', 'ui']),
  seam_factor: .88,
  display: Object.freeze({formula_family_penalty: .03}),
});
const MERGING = new Set(C42_REFINE_POLICY.merging_vowel_pairs);
const UNSAFE_CATEGORIES = /profanity_obscenity|sexual_explicit|hate_slur|abusive_insult|body_disgust/, DERIVATIVE = /^(?:er|ers|y|ie|ies|s|es|ed|ing|ish)$/;
const W = x => String(x || '').toLowerCase().replace(/[^a-z]/g, '');
const CFG = {seams: false, pieces: false, variety: false, source_safety: false};
export function c42ConfigureV1(sw = {}) { CFG.seams = sw?.seams === true; CFG.pieces = sw?.pieces === true; CFG.variety = sw?.variety === true; CFG.source_safety = sw?.source_safety === true; return {...CFG}; }
export function c42ConfigV1() { return {...CFG}; }

                                                                                                                                    
export function c42SeamV1(head, tail, overlap = 0) {
  const h = W(head), t = W(tail), ov = Number(overlap) || 0; if (h.length < 2 || !t) return null;
  if (ov) { if (t.length <= ov) return null; const pair = h.at(-1) + t[ov]; return MERGING.has(pair) ? {pair, elided: '', repairable: false, overlapped: true} : null; }
  const pair = h.at(-1) + t[0]; if (!MERGING.has(pair)) return null;
  const elided = h.slice(0, -1), repairable = elided.length >= 3 && /[aeiouy]/.test(elided) && !/[aeiouy]$/.test(elided);
  return {pair, elided: repairable ? elided : '', repairable};
}

                                                                                                         
export function c42RepairSeamsV1(cands = []) {
  const out = {repaired: [], unrepaired: []}; if (!CFG.seams) return out;
  for (const c of cands) {
    if (c.op !== 'blend_head_tail' || c.phrase || (c.parts || []).length !== 2) continue;
    const [hp, tp] = c.parts, s = c42SeamV1(hp.piece, tp.piece, c.overlap || 0); if (!s) continue;
    if (s.repairable) { const from = c.surface; c.surface = s.elided + W(tp.piece); c.parts = [{...hp, piece: s.elided, whole: false}, tp]; c.overlap = 0; c.c42_repair = `${W(hp.piece)}|${W(tp.piece)}->${s.elided}|${W(tp.piece)}`; out.repaired.push({from, to: c.surface}); }
    else { c.c42_seam = s.pair; out.unrepaired.push(c.surface); }
  }
  return out;
}

                                                                                                 
export function c42PiecesOfRowV1(r = {}) { try { const s = JSON.parse(String(r.c4_signals || '{}')); return Array.isArray(s.pieces) && s.pieces.length ? {pieces: s.pieces.map(W), overlap: Number(s.overlap) || 0} : null; } catch { return null; } }
                                                                                                                           
export function c42SplitFromPiecesV1(surface, srcs = [], spec = {}) {
  if (!CFG.pieces || !Array.isArray(spec.pieces) || spec.pieces.length !== 2) return null;
  const s = W(surface), h = W(spec.pieces[0]), t = W(spec.pieces[1]), ov = Number(spec.overlap) || 0;
  if (!h || !t || h + t.slice(ov) !== s) return null;
  return {sc: 0, A: W(srcs[0]) || h, B: W(srcs[1]) || t, h, t, overlap: ov};
}
                                                                                                  
export function c42SeamFactorV1(sh = {}) {
  if (!CFG.seams || !sh.head || !sh.tail || ['phrase', 'formant_compound', 'coined'].includes(sh.shape)) return 1;
  return c42SeamV1(sh.head, sh.tail, sh.overlap || 0) ? C42_REFINE_POLICY.seam_factor : 1;
}

                                                                                             
const TERMS = new Map();
export function c42UnsafeTermsV1(root) {
  if (TERMS.has(root)) return TERMS.get(root); const p = path.join(root, C42_REFINE_POLICY.source_safety.registry), out = new Set();
  if (fs.existsSync(p)) for (const r of readCsv(p)) { const t = W(r.term); if (t.length >= C42_REFINE_POLICY.source_safety.min_letters && C42_REFINE_POLICY.source_safety.actions.includes(String(r.recommended_action)) && UNSAFE_CATEGORIES.test(String(r.source_categories || ''))) out.add(t); }
  TERMS.set(root, out); return out;
}
                                                                                            
export function c42SourceUnsafeV1(word, terms) {
  if (!CFG.source_safety || !terms?.size) return false; const w = W(word); if (terms.has(w)) return true;
  for (const t of terms) { if (!w.startsWith(t) || w === t) continue; let rest = w.slice(t.length); if (rest[0] === t.at(-1)) rest = rest.slice(1); if (DERIVATIVE.test(rest)) return true; }
  return false;
}
                                                                                                                              
export function c42DropUnsafeHeadsV1(cands = [], terms) {
  if (!CFG.source_safety || !terms?.size) return [];
  const dropped = []; for (let i = cands.length - 1; i >= 0; i--) { const c = cands[i], hp = (c.parts || [])[0], kind = c.a?.kind || ''; if (hp && kind !== 'L' && terms.has(W(hp.piece))) { dropped.push(c.surface); cands.splice(i, 1); } }
  return dropped.reverse();
}
