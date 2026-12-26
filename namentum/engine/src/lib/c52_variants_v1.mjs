                                                                                                                                  
                                                                                                              
  
                                                                                                                                      
                                                                                                                                          
                                                                                                                                     
                                                                                                                              
                                                                                                                                        
                                                                                                                                      
                                                                                                                                       
                                                                                                                                   
                                                                                                                                       
                                                                                                                                   
                               

export const C52_VARIANTS_POLICY = Object.freeze({
  id: 'C52_NEAR_VARIANTS_V1', switch: 'cfg.c52_components.near_variants',
  brand_ops: Object.freeze(['brand_suffix']),
  key_letters: 4, min_root: 3,
});

const W = x => String(x || '').toLowerCase().replace(/[^a-z]/g, '');
export function c52ConfigureV1(sw = {}) { return {near_variants: sw?.near_variants === true}; }

                                                                                                                                            
export function c52VariantKeyV1(r = {}) {
  const m = /_c4_([a-z_]+)$/.exec(String(r.generation_method || '')), op = m ? m[1] : '', s = W(r.name);
  if (!C52_VARIANTS_POLICY.brand_ops.includes(op)) return '';
  const fam = /^end:([a-z]+)$/.exec(String(r.c41_family || '')), end = fam ? fam[1] : '';
  const root = end && s.endsWith(end) && s.length > end.length ? s.slice(0, -end.length) : s;
  return root.length >= C52_VARIANTS_POLICY.min_root ? root.slice(0, C52_VARIANTS_POLICY.key_letters) : '';
}
const sameRoot = (x, y) => x.startsWith(y) || y.startsWith(x);
                                                                                                                                     
                                                                  
export function c52VariantRepeatsV1(r = {}, shown = new Map()) {
  if (String(r.c52_near_variants || '') !== '1') return 0;
  const k = c52VariantKeyV1(r); if (!k) return 0;
  let n = 0; for (const [s, c] of shown) if (sameRoot(k, s)) n += c; return n;
}
