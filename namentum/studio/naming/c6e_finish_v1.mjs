                                                                                                                                            
                                                                                                      
  
                                                                                                                                       
                                                                                                                                    
                                                                                                                                        
                                                                                                                                       
                                                                                                                                         
                                                                                                                                          
                                                                                                                                    
                                                                                                                                           
                                                                                                                                          
                   
export const C6E_FINISH_POLICY = Object.freeze({id: 'NIME_C6E_FINISH_V1', fragment_tail_blend: true});

                                                                                       
export function c6eFragmentTailBlendV1(x, tailKind) {
  if (x.mech !== 'blends' || x.m?.op !== 'blend_head_tail') return '';
  const t = (x.m.parts || []).find(p => p.position === 'tail');
  if (!t || t.whole) return '';
  const k = tailKind(String(t.piece || ''), String(t.src || ''));
  if (!k) return '';
  return !k.piece && !k.ending ? `${String(t.src)}>${String(t.piece)}` : '';
}
