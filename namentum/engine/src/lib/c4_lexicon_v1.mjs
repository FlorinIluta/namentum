                                                                                                                                       
                                                                                                                                        
                                                                                                                                    
                                                                                                                                    
                                                                                                                                  
                                                                      
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

export const C4_LEXICON_POLICY = Object.freeze({id: 'C4_LEXICON_V1', resources: ['data/corpora/cmudict.dict', 'data/corpora/scowl_en_US_hunspell.dic'], char_model: 'letter 4-gram, interpolated (lambda = n/(n+3)), trained on words in both CMUdict and hunspell (lowercase, 3-12 letters)'});

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);
                                                                                                                                    
const isV = (w, i) => VOWELS.has(w[i]) || (w[i] === 'y' && i > 0 && !VOWELS.has(w[i - 1])) || ((w[i] === 'w' || w[i] === 'y') && i > 0 && VOWELS.has(w[i - 1]));
export const W = x => String(x || '').toLowerCase().replace(/[^a-z]/g, '');

                                                                             
const ONSETS = new Set(['b', 'c', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'q', 'r', 's', 't', 'v', 'w', 'x', 'z', 'bl', 'br', 'ch', 'cl', 'cr', 'dr', 'dw', 'fl', 'fr', 'gl', 'gr', 'gn', 'kn', 'kl', 'kr', 'ph', 'pl', 'pr', 'qu', 'sc', 'sh', 'sk', 'sl', 'sm', 'sn', 'sp', 'st', 'sw', 'th', 'tr', 'tw', 'wh', 'wr', 'sch', 'scr', 'shr', 'sph', 'spl', 'spr', 'squ', 'str', 'thr', 'chr', 'phr']);

                                                                                                                                     
                                                                                                                                                
export function syllabifyV1(word) {
  const w = W(word), groups = [];
                                                                                 
  for (let i = 0; i < w.length;) { if (isV(w, i)) { let j = i; while (j < w.length && isV(w, j)) { const closes = (w[j] === 'w' || w[j] === 'y') && j > i; j++; if (closes) break; } groups.push([i, j]); i = j; } else i++; }
  if (!groups.length) return [{text: w, start: 0, end: w.length, nucleus: ''}];
                                                                                                                  
  const last = groups.at(-1);
  if (groups.length > 1 && last[0] === w.length - 1 && w.at(-1) === 'e' && !(w.length >= 3 && w.at(-2) === 'l' && !isV(w, w.length - 3))) groups.pop();
  const bounds = [0];
  for (let g = 1; g < groups.length; g++) {
    const cs = groups[g - 1][1], ce = groups[g][0], cluster = w.slice(cs, ce);
    let split = ce;                                                                    
    for (let k = 0; k <= cluster.length; k++) { const on = cluster.slice(k); if (!on || ONSETS.has(on)) { split = cs + k; break; } }
    if (split === cs && cluster.length) split = cs;                                  
    if (cluster.length === 1) split = cs;        
    bounds.push(split);
  }
  bounds.push(w.length);
  const out = [];
  for (let i = 0; i < bounds.length - 1; i++) { const g = groups[i]; out.push({text: w.slice(bounds[i], bounds[i + 1]), start: bounds[i], end: bounds[i + 1], nucleus: g ? w.slice(g[0], g[1]) : ''}); }
  return out.filter(s => s.text);
}

export function levenshteinV1(a, b, cap = 99) {
  a = W(a); b = W(b); if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let prev = Array.from({length: b.length + 1}, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; let best = i; for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); best = Math.min(best, cur[j]); } if (best > cap) return cap + 1; prev = cur; }
  return prev[b.length];
}

                                                                                                                                       
                                                
let MEMO = null;
export function c4LexiconV1({root, cmu = null, hun = null} = {}) {
  if (MEMO) return MEMO;
  if (!cmu || !hun) throw new Error('c4LexiconV1 needs the loaded CMU and hunspell lexicons');
                                                                                    
  const common = new Set(); for (const w of cmu.byWord.keys()) if (hun.words.has(w)) common.add(w);
  const model = buildCharModelV1(common);
  MEMO = {cmu, hun, common, model, root};
  return MEMO;
}
export function c4ResetLexiconMemoForTests() { MEMO = null; }

export function buildCharModelV1(words) {
  const counts = [new Map(), new Map(), new Map(), new Map()], ctx = [new Map(), new Map(), new Map(), new Map()];
  for (const w of [...words].sort()) {
    const s = '^^^' + w + '$';
    for (let i = 3; i < s.length; i++) for (let n = 0; n <= 3; n++) { const c = s.slice(i - n, i), k = c + '|' + s[i]; counts[n].set(k, (counts[n].get(k) || 0) + 1); ctx[n].set(c, (ctx[n].get(c) || 0) + 1); }
  }
  const p = (c, ch) => { let pr = 1 / 27; for (let n = 0; n <= 3; n++) { const cc = c.slice(c.length - n), tot = ctx[n].get(cc) || 0; if (!tot) continue; const k = counts[n].get(cc + '|' + ch) || 0, lam = tot / (tot + 3); pr = lam * (k / tot) + (1 - lam) * pr; } return pr; };
                                                                                     
  const trace = w => { const s = '^^^' + W(w) + '$', out = []; for (let i = 3; i < s.length; i++) out.push(Math.log2(p(s.slice(i - 3, i), s[i]))); return out; };
  return {trace};
}

                                                                                                                                 
                                                                                              
export function spellingNaturalnessV1(lex, word, {from = 0, to = null} = {}) {
  const t = lex.model.trace(word), seg = t.slice(from, to === null ? t.length : to);
  if (!seg.length) return {mean: 0, min: 0, score: 0};
  const mean = seg.reduce((a, b) => a + b, 0) / seg.length, min = Math.min(...seg);
  const ms = Math.max(0, Math.min(1, (mean + 4.4) / 1.8)), mn = Math.max(0, Math.min(1, (min + 12) / 7));
  return {mean, min, score: .6 * ms + .4 * mn};
}

export function cmuPhonesV1(lex, w) { return lex.cmu.byWord.get(W(w))?.[0] || null; }
export function cmuSyllableCountV1(lex, w) { const p = cmuPhonesV1(lex, w); return p ? p.filter(x => /\d$/.test(x)).length : syllabifyV1(w).length; }
export function syllableCountV1(lex, w) { const k = W(w); return lex.cmu.byWord.has(k) ? cmuSyllableCountV1(lex, k) : syllabifyV1(k).length; }
                                                                                  
export function primaryStressV1(lex, w) { const p = cmuPhonesV1(lex, w); if (!p) return 0; let s = 0; for (const x of p) if (/\d$/.test(x)) { if (x.endsWith('1')) return s; s++; } return 0; }
export function isCommonWordV1(lex, w) { return lex.common.has(W(w)); }
export function isWordV1(lex, w) { const k = W(w); return lex.common.has(k) || lex.hun.words.has(k); }

                                                                                                                                       
export function sourcePartsV1(lex, src) {
  const s = W(src), out = new Set([s]);
  for (const suf of ['ery', 'ary', 'ory', 'ing', 'ings', 'er', 'ers', 'ed', 'es', 's', 'ness', 'ment', 'ist', 'ism', 'ic', 'ical', 'al', 'ly', 'y', 'ie', 'ies', 'ware', 'house', 'shop']) if (s.endsWith(suf) && s.length - suf.length >= 3) { const b = s.slice(0, -suf.length); if (isWordV1(lex, b)) out.add(b); if (isWordV1(lex, b + 'e')) out.add(b + 'e'); }
  for (let k = 3; k <= s.length - 3; k++) { const x = s.slice(0, k), y = s.slice(k); if (isCommonWordV1(lex, x) && isCommonWordV1(lex, y)) { out.add(x); out.add(y); } }
  return out;
}

                                                                                                               
export function wordSegmentationsV1(lex, word, maxParts = 3) {
  const w = W(word), out = [];
  const rec = (i, acc) => { if (i === w.length) { if (acc.length >= 2) out.push([...acc]); return; } if (acc.length >= maxParts) return; for (let j = i + 3; j <= w.length; j++) { const part = w.slice(i, j); if (isCommonWordV1(lex, part)) { acc.push(part); rec(j, acc); acc.pop(); } } };
  rec(0, []); return out;
}

                                                                                                                                       
                                                                                                                                         
                                                                                                
export function readsAsOtherWordsV1(lex, s, srcs) {
  const allowed = new Set(); for (const x of srcs) for (const p of sourcePartsV1(lex, x)) allowed.add(p);
  for (const seg of wordSegmentationsV1(lex, s)) { let ok = true; for (let i = 0; i < seg.length; i++) { const x = seg[i]; if (allowed.has(x)) continue; if (i === 0 && srcs.some(src => src.length > x.length && src.startsWith(x))) continue; ok = false; break; } if (!ok) return true; }
  return false;
}
                                                                                                                                 
                                                                                                                                         
                                 
export function misspeltSourceV1(s, srcs) {
  for (const x of srcs) { if (x.length < 5 || s === x || s.includes(x) || levenshteinV1(s, x, 2) > 2) continue; let k = 0; while (k < Math.min(s.length, x.length) && s[s.length - 1 - k] === x[x.length - 1 - k]) k++; let j = 0; while (j < Math.min(s.length, x.length) && s[j] === x[j]) j++; if (Math.max(k, j) >= Math.max(4, Math.ceil(x.length * .6))) continue; return true; }
  return false;
}

                                                                                                                              
                                                                                                                                 
                                                                                                                                         
                                                                                                                              
                                                                                                                            
                                                                                                                                    
                                                                   
export function misreadingDefectV1(lex, surface, parts, {sources = []} = {}) {
  const s = W(surface), srcs = (sources.length ? sources : parts.map(p => p.src)).map(W).filter(Boolean);
  if (readsAsOtherWordsV1(lex, s, srcs)) return 'reads_as_other_words';
  if (misspeltSourceV1(s, srcs)) return 'misspelt_source';
  for (const p of parts) {
    const src = W(p.src), piece = W(p.piece); if (!src || !piece) continue;
    if (!p.whole && (piece.length < 3 || ![...piece].some((c, i) => isV(piece, i)))) return 'fragment';
    if (!p.whole && syllableCountV1(lex, src) === 1) {
      const sy = syllabifyV1(src)[0], rimeStart = src.search(/[aeiouy]/), rime = rimeStart >= 0 ? src.slice(rimeStart).replace(/e$/, '') : src;
      const keepsRime = piece.endsWith(rime) || piece.endsWith(src.slice(rimeStart));
      if (!(p.position === 'tail' && keepsRime) && sy) return 'clipped_monosyllable';
    }
  }
  return '';
}

                                                                                                                                   
                                                          
let NEAR_INDEX = null;
export function nearCommonWordV1(lex, surface, {exclude = []} = {}) {
  const s = W(surface); if (s.length < 5) return '';
  if (!NEAR_INDEX || NEAR_INDEX.lex !== lex) { const by = new Map(); for (const w of lex.common) if (w.length >= 5) { const k = w.length; if (!by.has(k)) by.set(k, []); by.get(k).push(w); } NEAR_INDEX = {lex, by}; }
  const ex = new Set(exclude.map(W));
  for (const L of [s.length - 1, s.length, s.length + 1]) for (const w of NEAR_INDEX.by.get(L) || []) { if (ex.has(w) || w === s) continue; if (w[0] !== s[0] && w.at(-1) !== s.at(-1)) continue; if (levenshteinV1(s, w, 1) <= 1) return w; }
  return '';
}

                                                                                                                                         
                                                                  
let VOCAB = null;
export function loadC4VocabularyV1(engineRoot) {
  if (VOCAB && VOCAB.root === engineRoot) return VOCAB.v;
  const mp = JSON.parse(fs.readFileSync(path.join(engineRoot, 'data', 'generic', 'C4_VOCABULARY_V1.manifest.json'), 'utf8')), buf = fs.readFileSync(path.join(engineRoot, 'data', 'generic', 'C4_VOCABULARY_V1.json.gz'));
  if (crypto.createHash('sha256').update(buf).digest('hex') !== mp.output.sha256) throw new Error('C4_VOCABULARY_V1 hash mismatch; C4 fails closed');
  const v = JSON.parse(zlib.gunzipSync(buf).toString('utf8')); VOCAB = {root: engineRoot, v}; return v;
}
