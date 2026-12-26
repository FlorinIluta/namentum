                                                                                                                                         
                                                                                                                                    
                                                            
                                                                                                                          
import {interpretationSensesV1, interpretationPhraseKeyV1} from './standard_interpretation_lexicon_v1.mjs';
import {nqr2SlotRoleV1} from './nqr2_supply_v1.mjs';

const W = s => new Set(s.split(/\s+/).filter(Boolean));
const pk = x => interpretationPhraseKeyV1(x);
                                                                                                                               
                                                                                             
const FRAME_DET = W('a an the this that these those every each another either neither whatever');
const FRAME_QUANT = W('some any all many few several much more most less lots lot plenty both one two three four five six seven eight nine ten twelve twenty hundred thousand dozen couple');
const FRAME_TEMPORAL_MOD = W('last next every each this per');
                                                                                                                                 
                                                                                                        
const SEMI_DET = W('same other another own such certain various several sundry respective numerous former latter first further next last very mere selfsame aforementioned aforesaid');
                                                                                                                             
const NUMERAL_SAT = /__5\.\d\d\.\d\d\.(?:cardinal|ordinal)\.\d\d$/;

export function nqr31FunctionalWordV1(lexicon, word) {
  const w = pk(word); if (!w) return '';
  if (/^\d+(?:st|nd|rd|th|s)?$/.test(w)) return 'numeral';
  if (interpretationSensesV1(lexicon, w).some(s => NUMERAL_SAT.test(String(s.id)))) return 'numeral';
  if (SEMI_DET.has(w)) return 'semi_determiner';
  if (FRAME_DET.has(w) || FRAME_QUANT.has(w) || FRAME_TEMPORAL_MOD.has(w)) return 'closed_determiner';
  return '';
}

                                                                                                                                 
                                                                                                                                         
export function nqr31GlossMentionsV1(definition, word, phrase) {
  const w = pk(word); let d = ' ' + pk(definition) + ' '; const p = pk(phrase);
  if (p) d = d.split(' ' + p + ' ').join(' ').split(' ' + p + 's ').join(' ');
  return d.split(' ').filter(Boolean).some(t => t === w || (t.length >= 3 && w.length >= 3 && (t.startsWith(w) || w.startsWith(t)) && Math.abs(t.length - w.length) <= 3));
}

                                                                                                                                        
export function nqr31FillerReasonV1({lexicon, frame, intent, span, readings = []}) {
  if (!lexicon || !frame || !span) return '';
  const f = frame.spans?.[span.id] || {}, w = pk(span.surface), role = nqr2SlotRoleV1(frame, span.id), hy = f.hyphen_group || '';
  const prenominal = role === 'modifier' || Boolean(hy);
                                                                                                                                
  if (prenominal) { const fx = nqr31FunctionalWordV1(lexicon, w); if (fx) return `hygiene:${fx}`; }
                                                                                                                                     
                                
  if (hy) {
    const grp = Object.entries(frame.spans || {}).filter(([, s]) => s.hyphen_group === hy).sort((a, b) => Number(a[1].start) - Number(b[1].start));
    if (grp.length > 1 && grp.some(([id, s]) => id !== span.id && nqr31FunctionalWordV1(lexicon, s.norm || s.surface))) return `fixed_expression_part:${grp.map(([, s]) => pk(s.surface)).join('-')}`;
  }
                                                                                                                                        
                                                                                                                                    
  for (const rel of frame.relations || []) {
    if (rel.to_span !== span.id || rel.type !== 'modifier_head' || rel.rule_id !== 'lexical_phrase_internal_v1') continue;
    const ph = (f.phrase_span_ids || []).map(id => (intent?.spans || []).find(s => s.id === id)).filter(Boolean).map(s => pk(s.surface)).find(p => p.split(' ').includes(w)) || `${w} ${pk(frame.spans?.[rel.from_span]?.surface || '')}`;
    const ns = interpretationSensesV1(lexicon, ph).filter(s => s.pos === 'n'); if (!ns.length) continue;
    if (!ns.some(s => nqr31GlossMentionsV1(s.definition, w, ph))) return `fixed_expression_part:${ph}`;
  }
                                                                                                                                      
                                                   
  if (role === 'modifier' && readings.length && readings.every(r => r.pos === 'a' || r.pos === 's')) {
    const heads = (frame.relations || []).filter(r => r.to_span === span.id && (r.type === 'modifier_head' || r.type === 'compound_head')).map(r => r.from_span);
    if (heads.length && heads.every(h => ['audience', 'customer'].includes(nqr2SlotRoleV1(frame, h)))) return 'audience_modifier';
  }
  return '';
}
