                                                                                                                                
                                                                      
                                                                                                                                     
                                                     
                                                                                                                                    
                                                                                                     
                                                                                                                                   
                                                                                                                                     
                             
                                                                                                                                       
                                                                                                                                      
                                                                                                               
                                                                               
                                                     
                                                                                                                   
                                                                                                                                      
                                                                                                                                                                                   
                                                                                                                                        
                                                                                     
import {W, isWordV1} from './c4_lexicon_v1.mjs';
import {c4ScoreInheritedRowV1} from './c4_formation_v1.mjs';

export const C4_SELECTION_POLICY = Object.freeze({
  id: 'C4_SELECTION_V1', switch: 'cfg.c4_components.selection',
  deltas: Object.freeze({aversive_real: -.30, blind_plain_real: -.08, literal_description_real: -.05, related_real_bonus: .02, inherited_misreading: -.12, formed_c4_weight: .45, formed_c4_max_lift: .04}),
  plain_classes: ['implement', 'artifact', 'body', 'abstract', 'other', 'quality'],
  display: Object.freeze({repeat_penalty: .06, per_source_free: 2, stem_letters: 4, per_op_free: 2}),
});

const truthy = x => ['true', '1', 'yes'].includes(String(x ?? '').toLowerCase());
const num = (x, d = 0) => Number.isFinite(Number(x)) ? Number(x) : d;

                                             
export function c4SelectionAdjustmentV1(r = {}, {vocab = null, lex = null, literalKeys = new Set(), family = ''} = {}) {
  const D = C4_SELECTION_POLICY.deltas, s = W(r.surface_key || r.name), classes = vocab?.classes || {}, reasons = [];
  const fam = family || String(r.formation_family || ''), isReal = fam === 'real_word' || String(r.candidate_type) === 'real';
  if (String(r.island) === 'G' || fam === 'phoneme_first' || fam === 'initialism') return {delta: 0, cls: 'not_adjusted', reasons: ['island_g_or_initialism'], c4_quality: ''};
  if (isReal) {
    const c = classes[s] || ['unknown'], cls = c[0], aversive = c[1] || '', literal = literalKeys.has(s), related = truthy(r.project_relevance_applicable);
    let delta = 0;
    if (aversive && !literal) { delta += D.aversive_real; reasons.push(`aversive:${aversive}`); }
    else if (literal) { delta += D.literal_description_real; reasons.push('literal_description_word'); }
    else if (!related && C4_SELECTION_POLICY.plain_classes.includes(cls)) { delta += D.blind_plain_real; reasons.push(`blind_plain:${cls}`); }
    else if (related && ['imagery', 'food', 'artifact'].includes(cls) && !aversive) { delta += D.related_real_bonus; reasons.push(`related_${cls}`); }
    return {delta, cls: `real:${cls}`, reasons, c4_quality: ''};
  }
                 
  let q = r.c4_quality !== undefined && r.c4_quality !== '' ? num(r.c4_quality, NaN) : NaN, defect = '';
  try { if (r.c4_signals) defect = JSON.parse(r.c4_signals).defect || ''; } catch {}
  if (!Number.isFinite(q) && lex) { const x = c4ScoreInheritedRowV1(lex, r, {vocab}); q = x.score; defect = x.defect; }
  if (!Number.isFinite(q)) return {delta: 0, cls: 'formed:unscored', reasons: [], c4_quality: ''};
  const u = num(r.universal_quality_score, NaN);
  if (defect) return {delta: D.inherited_misreading, cls: 'formed:defect', reasons: [`c4_defect:${defect}`], c4_quality: q};
  return {delta: Number.isFinite(u) ? Math.min(D.formed_c4_max_lift, D.formed_c4_weight * (q - u)) : 0, cls: String(r.c4_op || '') && r.c4_op !== 'inherited' ? `formed:c4_${r.c4_op}` : 'formed:inherited', reasons: ['c4_whole_name_quality'], c4_quality: q};
}

                                                                                                                               
                                                            
export function c4DisplayOrderV1(rows = [], {limit = 30, familyCap = null, score = r => num(r.visible_quality_score)} = {}) {
  const P = C4_SELECTION_POLICY.display, famCap = Math.max(1, Number(familyCap) || Math.max(2, Math.ceil(limit * .34)));
  const pool = [...rows].sort((a, b) => score(b) - score(a) || String(a.name).localeCompare(String(b.name))), out = [], fam = new Map(), src = new Map(), stems = new Map(), ops = new Map();
                                                                                                                                        
  const srcOf = r => [r.formation_source_a, r.formation_source_b, r.source_a, r.source_b].map(W).filter(x => x.length >= 3).map(x => x.slice(0, 3)).filter((x, i, a) => a.indexOf(x) === i);
  const eff = r => { let p = 0; for (const k of srcOf(r)) p += Math.max(0, (src.get(k) || 0) - (P.per_source_free - 1)); const st = W(r.name).slice(0, P.stem_letters); if (st.length === P.stem_letters && !srcOf(r).some(k => st.startsWith(k))) p += Math.max(0, (stems.get(st) || 0) - (P.per_source_free - 1)); const op = String(r.generation_method || ''); if (/_c4_/.test(op)) p += Math.max(0, (ops.get(op) || 0) - (P.per_op_free - 1)); return score(r) - P.repeat_penalty * p; };
  while (out.length < limit && pool.length) {
    let bi = -1, bs = -Infinity;
    for (let i = 0; i < pool.length; i++) { const r = pool[i], k = String(r.formation_family || r.candidate_type || 'other'); if ((fam.get(k) || 0) >= famCap) continue; const e = eff(r); if (e > bs + 1e-12 || (Math.abs(e - bs) <= 1e-12 && bi >= 0 && String(r.name).localeCompare(String(pool[bi].name)) < 0)) { bs = e; bi = i; } }
    if (bi < 0) break;
    const r = pool.splice(bi, 1)[0], k = String(r.formation_family || r.candidate_type || 'other'); fam.set(k, (fam.get(k) || 0) + 1);
    for (const x of srcOf(r)) src.set(x, (src.get(x) || 0) + 1); const opk = String(r.generation_method || ''); ops.set(opk, (ops.get(opk) || 0) + 1); const st = W(r.name).slice(0, P.stem_letters); if (st.length === P.stem_letters) stems.set(st, (stems.get(st) || 0) + 1);
    out.push({...r, c4_display_score: bs.toFixed(6)});
  }
  return out;
}
