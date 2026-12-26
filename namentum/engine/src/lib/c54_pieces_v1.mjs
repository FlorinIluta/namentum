                                                                                                                                     
                      
  
                                                                                                                                         
                                                                                                                                        
                                                                                                                                         
                                                                                                                                
                                                                                                                                     
                                                                                                                                     
                                                                                                                                          
                                                                       
  
                                                                                                    
                                                                                                                                        
                                                                                      
                                                                                                                                    
                                                        
                                                                                                                                    
                                          
                                                                                                                                      
                                                                                                                                            
                                                
import {W, syllabifyV1, primaryStressV1} from './c4_lexicon_v1.mjs';

export const C54_PIECES_POLICY = Object.freeze({
  id: 'C54_PIECES_V1', switch: 'cfg.c54_components.pieces',
  portmanteau_shape_score: .9,
  ending_onset_max: 2, ending_min_letters: 2,
});
const CFG = {pieces: false};
export function c54ConfigureV1(sw = {}) { CFG.pieces = sw?.pieces === true; return {...CFG}; }
export function c54ConfigV1() { return {...CFG}; }

                                                                                                                                   
                                                                                                                                 
export function c54TailKindV1(lex, tail, src, families = []) {
  const t = W(tail), s = W(src); if (!t || !s || t === s || !s.endsWith(t)) return null;
  const sy = syllabifyV1(s), st = sy[Math.min(sy.length - 1, primaryStressV1(lex, s))], piece = Boolean(st && s.length - t.length <= st.start);
  const fam = families.find(e => e.length >= C54_PIECES_POLICY.ending_min_letters && t.endsWith(e)), onset = fam ? t.slice(0, t.length - fam.length) : '';
  const ending = Boolean(fam && onset.length <= C54_PIECES_POLICY.ending_onset_max && !/[aeiouy]/.test(onset));
  return {ending, piece};
}
                                                                                                                                     
                                                                                                               
export function c54BlendShapeV1(kind, rootOk) {
  if (!kind) return '';
  if (kind.ending && rootOk) return 'root_ending';
  if (kind.piece) return 'portmanteau';
  return kind.ending ? 'clip_ending' : 'clip_fragment';
}
