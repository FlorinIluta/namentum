                                                                                                                                        
                                                                    
  
                                                                                                                                      
                                                                                                                                       
                                                                                                                                       
                                                                                                                                       
                                                                                                                                      
                                                                                                                     
  
                                                                                                                                    
                                                                                                                                     
                                                                                                                                        
                                                                        
  
                                                                                                                                    
                                                                                                   
                         
import {W} from './c4_lexicon_v1.mjs';

export const C57_POLICY = Object.freeze({
  id: 'C57_SOURCE_CORRECTIONS_V1', switch: 'cfg.c57_components',
                                                                                                                                         
                                                                                                                                        
  meaning: Object.freeze({withheld_reasons: Object.freeze(['c53_'])}),
  donor_review: Object.freeze({
    poon: 'vulgar slang to most listeners (the OEWN tree sense is obscure)',
    fart: 'crude bodily word',
    prepuce: 'genital anatomy',
    biddy: 'derogatory word for an older woman',
    coca: 'source plant of cocaine',
    peyote: 'hallucinogenic drug plant',
    bombard: 'an attack (to bombard)',
    scalp: 'violent reading (to scalp) and ticket touting',
  }),
});

const CFG = {meaning_consistency: false, donor_review: false};
export function c57ConfigureV1(sw = {}) { CFG.meaning_consistency = sw?.meaning_consistency === true; CFG.donor_review = sw?.donor_review === true; return {...CFG}; }
export function c57ConfigV1() { return {...CFG}; }

                                                                                                                                   
                                                                                                                                        
                                                                         
export function c57WithheldWordsV1(field = {}, extra = []) {
  const keep = new Set([...(field.concepts || []).flatMap(c => [W(c.key), ...String(c.surface || '').split(' ').map(W)]), ...(field.literal_parts || []).map(x => W(x.term)), ...(field.material || []).map(m => W(m.term)), ...extra.map(W)].filter(Boolean));
  const out = new Map();
  for (const w of field.withheld || []) {
    const k = W(w.term), r = String(w.reason || ''); if (!k || keep.has(k) || out.has(k)) continue;
    if (C57_POLICY.meaning.withheld_reasons.some(p => r.startsWith(p))) out.set(k, r);
  }
  return out;
}
                                                                                                                           
export function c57UserWordsV1(field = {}, extra = []) { return new Set([...(field.concepts || []).flatMap(c => [W(c.key), ...String(c.surface || '').split(' ').map(W)]), ...(field.literal_parts || []).map(x => W(x.term)), ...extra.map(W)].filter(Boolean)); }
                                                                                                                                        
                                                                                                                           
export function c57MeaningVerdictV1(row = {}, withheld = new Map(), userWords = new Set()) {
  if (!withheld.size) return {blocked: false};
  const srcs = [...new Set([row.formation_source_a, row.formation_source_b, row.source_a, row.source_b, ...String(row.formation_components || '').split('|')].map(W).filter(Boolean))];
  if (srcs.some(x => userWords.has(x))) return {blocked: false};
  for (const s of srcs) if (withheld.has(s)) return {blocked: true, word: s, reason: withheld.get(s)};
  return {blocked: false};
}

                                                                                                                                     
export function c57DonorReviewedOutV1(term) { const r = C57_POLICY.donor_review[W(term)]; return r ? {excluded: true, reason: r} : {excluded: false}; }
