                                                                                                                                         
                                                                                                                                   
  
                                                                                                                                         
                                                                                                                                           
                                                                                        
                                                                                                                                   
                                                                                                              
                                                                                                                                        
                                                                                   
                                                                                                             
                                                                                                                               
         
                                                                                                      
                                                                                                                
                                                                                                                                       
                                                                                                                                        
                                                                                                                                                                                      
                                                                                                                                   
                                                                                                                                       
                                                       
                                                                                                                                     
                                                                                                       
                                                                                                                                      
                                                                                                                                    
                                                                                                                                     
                                                                                                                                       
                                                                                                                                                
                                                                                                                                           
                                                                               
                                                                                                                                        
                                                                                                                                         
                                                                                                                                          
                                                                  
                                                                                                                                         
                                                                                                                                        
                                                                                                                                  
                                                                                                                                        
                                                                                                                                             
                                                                                                                              
                                                                                                                                         
                                                                                                                                        
                                                                                                                                             
                                                                                                     
                                                                                                                                        
                                                                                                                                           
                                                                                                                                           
                                                                                                                                        
                                      
                                                                                                                                   
                                                                                                                                          
                                                                                               
                                                                                                                                         
                                                                                                                                      
                                                                                                                                         
                                                                                                                        
export const C6D_FINISH_POLICY = Object.freeze({
  id: 'NIME_C6D_FINISH_V1',
  sound_max_letters: 7,
  donor_max_letters: 9,
  blend_max_letters: 8,
  variant_margin: .05,
  fragment_min_words: 3, fragment_min_letters: 4,
  g_rows: 10,
  per_formant: 1,
  vowel_final_bonus: .03, mangled_min_name: 6, mangled_min_word: 7, mangled_max_edits: 2,
});

const meaning = x => (x.m?.sources || []).filter(s => s.kind === 'L' || s.kind === 'R');
const meaningKeys = x => new Set(meaning(x).map(s => String(s.from && s.kind === 'R' ? `${s.term}` : s.term).toLowerCase()));

                                                                                            
                                                                                                                                     
export function c6dLongDonorPairingV1(x, P = C6D_FINISH_POLICY, {portmanteau = () => false} = {}) {
  const n = String(x.g?.name || '').length;
  return ((x.m?.sources || []).some(s => s.kind === 'D') && n > P.donor_max_letters) || (x.mech === 'blends' && n > P.blend_max_letters && !portmanteau(x));
}

                                                                                                                                 
export function c6dVariantOrderV1(rows, variantOf, {brandEndings = [], policy: P = C6D_FINISH_POLICY} = {}) {
  const finished = y => { const f = String(y.g?.c41_family || ''); return f.startsWith('end:') && brandEndings.includes(f.slice(4)); };
  const out = [...rows], moved = [];
  for (let i = 0; i < out.length; i++) {
    const x = out[i]; if (x.m?.op !== 'brand_suffix' || meaningKeys(x).size !== 1) continue;
    let best = -1;
    for (let j = i + 1; j < out.length; j++) { const y = out[j]; if (x.score - y.score > P.variant_margin) break; if (meaningKeys(y).size >= 2 && y.m?.op !== 'brand_suffix' && finished(y) && variantOf(x, y)) { best = j; break; } }
    if (best > i) { const [y] = out.splice(best, 1); out.splice(i, 0, y); moved.push([y.g.name, x.g.name]); i++; }
  }
  return {rows: out, moved};
}

                                                                                                       
export function c6dFragmentIndexV1(words, P = C6D_FINISH_POLICY) {
  const tails = new Map(), heads = new Map();
  for (const w of words) { if (!/^[a-z]+$/.test(w)) continue; for (let n = P.fragment_min_letters; n <= Math.min(8, w.length - 2); n++) { const t = w.slice(-n), h = w.slice(0, n); tails.set(t, (tails.get(t) || 0) + 1); heads.set(h, (heads.get(h) || 0) + 1); } }
  return {tails, heads, policy: P};
}
export function c6dWordFragmentV1(name, idx) {
  const n = String(name || '').toLowerCase(), P = idx.policy; if (n.length < P.fragment_min_letters) return '';
  for (const k of [n, ...(n.endsWith('s') && n.length > P.fragment_min_letters ? [n.slice(0, -1)] : [])]) {
    if ((idx.tails.get(k) || 0) >= P.fragment_min_words) return 'word_ending';
    if ((idx.heads.get(k) || 0) >= P.fragment_min_words) return 'word_opening'; }
  return '';
}

     
export function c6dFormantNameV1(x) { return (x.m?.sources || []).some(s => s.kind === 'F'); }

                                                       
export function c6dMangledIndexV1(words, P = C6D_FINISH_POLICY) {
  const byLen = new Map(); for (const w of words) { if (!/^[a-z]+$/.test(w) || w.length < P.mangled_min_word) continue; if (!byLen.has(w.length)) byLen.set(w.length, []); byLen.get(w.length).push(w); }
  return {byLen, policy: P};
}
function levCap(a, b, cap) { const m = a.length, n = b.length; if (Math.abs(m - n) > cap) return cap + 1; let p = Array.from({length: n + 1}, (_, j) => j); for (let i = 1; i <= m; i++) { const c = [i]; let lo = i; for (let j = 1; j <= n; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (c[j] < lo) lo = c[j]; } if (lo > cap) return cap + 1; p = c; } return p[n]; }
                                                                                                                    
const clipPlusVowel = (n, w) => /[aeiouy]$/.test(n) && n.length - 1 >= 4 && w.startsWith(n.slice(0, -1));
export function c6dMangledWordV1(name, idx) {
  const n = String(name || '').toLowerCase(), P = idx.policy; if (n.length < P.mangled_min_name) return '';
  for (let L = Math.max(P.mangled_min_word, n.length - P.mangled_max_edits); L <= n.length + P.mangled_max_edits; L++) for (const w of idx.byLen.get(L) || []) if (w !== n && levCap(n, w, P.mangled_max_edits) <= P.mangled_max_edits && !clipPlusVowel(n, w)) return w;
  return '';
}
export const c6dVowelFinalV1 = name => /[aeiouy]$/i.test(String(name || ''));

     
export function c6dObscureBlendSourceV1(x, isSpoken) { return x.mech === 'blends' && (x.m?.sources || []).some(s => s.kind === 'R' && !isSpoken(String(s.term || '').toLowerCase())); }

                                                                       
export function c6dSevereSoundKeysV1(rows, phonesOf) {
  const keys = [];
  for (const r of rows) { if (!/hate_slur|profanity/.test(String(r.source_categories || '')) || String(r.phonetic_severe_eligible) !== 'true') continue; const ph = phonesOf(String(r.term || '').toLowerCase()); if (!ph?.length) continue;
    let p = [...ph]; if (p.length >= 4 && /^(ER|AH|IY|AA|IH)0$/.test(p.at(-1))) p = p.slice(0, -1); keys.push({term: String(r.term).toLowerCase(), key: p.map(x => String(x).replace(/\d/g, ''))}); }
  return keys;
}
export function c6dSevereSoundOpeningV1(phones, keys) {
  const p = (phones || []).flat(3).map(x => String(x).replace(/\d/g, ''));
  for (const k of keys) if (p.length >= k.key.length && k.key.every((x, i) => p[i] === x)) return k.term;
  return '';
}
