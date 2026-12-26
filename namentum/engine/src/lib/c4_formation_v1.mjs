                                                                                                                                       
                                                                                          
                                                                                                          
                                                                                                                     
                                                                                                           
                                                                                                           
                                                                                                                               
                                                                                                                   
  
                                                
                                                                                                                                          
                                                                                          
                                                                                                                         
                                                                                                                             
                                                                                                         
                                                                                                                                
                                                                                                                                  
                                                                                                                            
                         
import {W, syllabifyV1, levenshteinV1, spellingNaturalnessV1, cmuPhonesV1, syllableCountV1, primaryStressV1, isCommonWordV1, isWordV1, misreadingDefectV1, nearCommonWordV1, sourcePartsV1, readsAsOtherWordsV1, misspeltSourceV1} from './c4_lexicon_v1.mjs';

export const C4_FORMATION_POLICY = Object.freeze({
  id: 'C4_FORMATION_V1', switch: 'cfg.c4_components.formation',
  ops: ['blend_head_tail', 'overlap_whole', 'brand_suffix', 'short_compound', 'evocative_phrase'],
  removed: 'rime_pun (development boards: the donor rest was not recognisable: Freeteor, Freenient)',
  pairing: 'L+L, L+R, L+D, L+F, R+F; one-source forms of L or R; never R+R, R+D, D+D',
});
                                                                                                                                     
                                                                                              
export const C4_FORMANT_HEADS = Object.freeze(['house', 'works', 'craft', 'yard', 'lab', 'smith', 'field', 'stone', 'forge', 'loft']);
                                                                                                                    
const SUFFIX_TAILS = /^[^aeiouy]?(ency|ance|ence|ancy|tion|sion|ness|ment|ity|ing|ous|ive|ism|ist|ure|age|ery|ory|ary|ical|ial|ian|ic|al|er|or|ly|y|ent|ant|ine|ess|ice|ate|ite)$/;
                                                                                                         
export const C4_BRAND_ENDINGS = Object.freeze(['a', 'o', 'io', 'ia', 'ora', 'ella', 'ino', 'ly', 'ify', 'ix', 'ery', 'ista', 'ette', 'ana', 'ivo', 'ara']);

const VOW = /[aeiouy]/;
const isVowel = c => 'aeiou'.includes(c);
const cap1 = w => w ? w[0].toUpperCase() + w.slice(1) : '';

                                                                                                                                      
                                                                                                           
export function headsV1(src) {
  const s = W(src), sy = syllabifyV1(s), out = new Set();
  for (let i = 0; i < sy.length - 1; i++) { const end = sy[i].end; out.add(s.slice(0, end)); const nxt = sy[i + 1].text, on = /^[^aeiouy]+/.exec(nxt)?.[0] || ''; if (on) out.add(s.slice(0, end + 1)); }
  return [...out].filter(h => h.length >= 2 && VOW.test(h) && h !== s);
}
export function tailsV1(src) {
  const s = W(src), sy = syllabifyV1(s), out = new Set();
  for (let i = 1; i < sy.length; i++) { out.add(s.slice(sy[i].start)); const on = /^[^aeiouy]+/.exec(sy[i].text)?.[0] || ''; if (on.length >= 1) out.add(s.slice(sy[i].start + on.length)); }
  if (sy.length === 1) { const on = /^[^aeiouy]+/.exec(s)?.[0] || ''; if (on) out.add(s.slice(on.length)); }
  return [...out].filter(t => t.length >= 2 && VOW.test(t) && t !== s);
}

function join(head, tail) {
                                                                               
  if (head && tail && head.at(-1) === tail[0]) return {s: head + tail.slice(1), overlap: 1};
  return {s: head + tail, overlap: 0};
}

                                                                                                                                   
                                            
export function c4EnumerateV1(lex, {role, literals = [], material = [], donors = [], punDonors = [], formants = C4_FORMANT_HEADS, brandEndings = null, limit = 4000}) {
  const out = [], push = c => { if (out.length < limit) out.push(c); };
  const L = literals.map(x => ({...x, kind: 'L'})), R = material.map(x => ({...x, kind: 'R'})), D = donors.map(x => ({...x, kind: 'D'})), F = formants.map(t => ({term: t, kind: 'F'}));
  const short = x => W(x.term).length <= 7 && syllableCountV1(lex, x.term) <= 2;
  const pairsLR = [], sameWord = (x, y) => (x.of && (x.of === y.of || x.of === W(y.term))) || (y.of && y.of === W(x.term));
  for (let i = 0; i < L.length; i++) for (let j = 0; j < L.length; j++) if (i !== j && !sameWord(L[i], L[j])) pairsLR.push([L[i], L[j]]);
                                                                                                                  
  for (const l of L) for (const r of R) if (r.from !== l.key && r.from !== l.of) { pairsLR.push([l, r]); pairsLR.push([r, l]); }
                                                                                                                                      
  if (role === 'blend' || role === 'fusion') {
    for (const [a, b] of pairsLR) {
      const A = W(a.term), B = W(b.term); if (A === B) continue;
      const heads = [...headsV1(A), ...(A.length <= 6 ? [A] : [])], tails = [...tailsV1(B), ...(B.length <= 7 ? [B] : [])];
      for (const h of heads) for (const t of tails) {
        if (h === A && t === B) continue; const j = join(h, t); if (j.s.length < 5 || j.s.length > 10) continue;
        if (t !== B && SUFFIX_TAILS.test(t)) continue;
        if (h === A && t !== B && syllableCountV1(lex, B) === 1) continue;                                                                 
        if (t !== B && syllableCountV1(lex, B) === 1 && h.length < 4) continue;                                                                
        if ((role === 'fusion') !== (h === A || t === B)) continue;
        push({op: 'blend_head_tail', surface: j.s, a, b, parts: [{src: A, piece: h, whole: h === A, position: 'head'}, {src: B, piece: t, whole: t === B, position: 'tail'}], overlap: j.overlap});
      }
    }
  }
  if (role === 'fusion') {
                                                                           
    const partners = pairsLR;
    for (const [a, b] of partners) {
      const A = W(a.term), B = W(b.term); if (A === B || A.length < 3 || B.length < 3) continue;
      for (let k = Math.min(3, A.length - 1, B.length - 1); k >= 1; k--) {
        if (A.slice(-k) !== B.slice(0, k)) continue; const s = A + B.slice(k); if (s.length < 5 || s.length > 11) continue;
        if (k === 1 && (isVowel(B[0]) || B.length < 4 || s.length > 9)) break;
        push({op: 'overlap_whole', surface: s, a, b, parts: [{src: A, piece: A, whole: true, position: 'head'}, {src: B, piece: B, whole: true, position: 'tail'}], overlap: k}); break;
      }
    }
  }
  if (role === 'brand') {
    for (const x of [...L, ...R]) {
      const A = W(x.term), stems = new Set();
      if (A.length <= 7 && syllableCountV1(lex, A) <= 2) stems.add(A);
      for (const h of headsV1(A)) if (h.length >= 3 && h.length <= 6 && h.length >= Math.ceil(A.length * .45)) stems.add(h);
      for (const st0 of stems) for (const e of (brandEndings || C4_BRAND_ENDINGS)) {
        let st = st0; if (isVowel(st.at(-1)) && isVowel(e[0])) { if (st.at(-1) === 'e' && st.length > 3 && e.length >= 3) st = st.slice(0, -1); else continue; }
        if (st.at(-1) === 'y' && isVowel(e[0])) continue;
        const s = st + e; if (s.length < 4 || s.length > 9 || s === A) continue;
        push({op: 'brand_suffix', surface: s, a: x, b: null, ending: e, parts: [{src: A, piece: st, whole: st === A || st + 'e' === A, position: 'head'}]});
      }
    }
  }
  if (role === 'compound') {
    const mods = [...L, ...R].filter(x => short(x) && W(x.term).length >= 3), heads = F;
    for (const m of mods) for (const h of heads) {
      const A = W(m.term), B = W(h.term); if (A === B) continue; if (h.kind === 'D' && m.kind !== 'L') continue;             
      const s = A + B; if (A.at(-1) === B[0] || s.length < 5 || s.length > 10) continue;                                      
      push({op: 'short_compound', surface: s, a: m, b: h, parts: [{src: A, piece: A, whole: true, position: 'head'}, {src: B, piece: B, whole: true, position: 'tail'}], overlap: 0});
    }
  }
  if (role === 'phrase') {
    const nouns = L.filter(l => !l.of && /^noun\./.test(String(l.lexfile || '')) && short(l)), mods = D.filter(d => d.syl <= 2 && W(d.term).length <= 7 && d.field && d.field !== 'flower' && d.cls !== 'food' && !FIELD_HEADS.has(W(d.term)) && !(d.field === 'metallic element' && d.syl < 2));
    for (const n of nouns) for (const m of mods) {
      if (/^noun\.(food|plant)$/.test(String(n.lexfile || '')) && m.lexfile === 'noun.plant') continue;                                     
      const A = W(m.term), B = W(n.term); if (A === B) continue;
      const disp = `${cap1(A)} ${cap1(B)}`; if (disp.length > 15) continue;
      push({op: 'evocative_phrase', surface: A + B, display: disp, a: m, b: n, parts: [{src: A, piece: A, whole: true, position: 'head'}, {src: B, piece: B, whole: true, position: 'tail'}], overlap: 0, phrase: true, modifierField: m.field || ''});
    }
  }
  return out;
}

const VOWEL_END = /[aeiou]$/;
                                                                                                                  
const FIELD_HEADS = new Set(['metal', 'wood', 'tree', 'flower', 'bird', 'gem', 'jewel', 'bullion']);
const srcs0 = c => c.parts.map(p => W(p.src));
                                                                                                                                      
                                                                                                                                  
const CODA3 = /(rks|nts|rts|nds|rds|lts|sts|cks|ngs|rns|rms|mps|lds|nks|fts|pts|cts)$/;
const endingScore = s => /[^aeiouy]{3}$/.test(s) && !CODA3.test(s) ? .7 : /[jqv]$/.test(s) ? .75 : 1;

                                                                                                                          
export function c4FormationQualityV1(lex, c, {vocab = null, avoid = new Set()} = {}) {
  const s = W(c.surface), sig = {}, classes = vocab?.classes || {};
  const avers = w => classes[W(w)]?.[1] || '';
  const fail = d => ({score: 0, defect: d, signals: sig});
  if (!s || s.length < 4) return fail('too_short');
                                                                                                                                     
  const literalSrc = new Set([c.a, c.b].filter(x => x?.kind === 'L').map(x => W(x.term)));
  for (const p of c.parts) { const r = avers(p.src); if (r && !literalSrc.has(W(p.src))) return fail(`aversive_source:${p.src}:${r}`); if (avoid.has(W(p.src))) return fail('avoid_source'); }
                                                                                                                                    
                                                                                                                              
  for (const p of c.parts) if (!p.whole && !p.pun && c.op !== 'brand_suffix' && p.position === 'head') {
    const src = W(p.src), piece = W(p.piece), sy = syllabifyV1(src), st = sy[Math.min(sy.length - 1, primaryStressV1(lex, src))];
    const keepsStress = st && (p.position === 'head' ? piece.length > st.start + (/^[^aeiouy]*/.exec(st.text)?.[0].length || 0) : piece.length >= src.length - (st.end - (/^[^aeiouy]*/.exec(st.text)?.[0].length || 0) - st.start) );
    if (!keepsStress && !(piece.length >= 4 && piece.length >= src.length * .5) && !isWordV1(lex, piece)) return fail('unrecognisable_clip');                                       
  }
  if (avers(s)) return fail(`aversive_surface:${avers(s)}`);
                                                                                                      
  if (!c.phrase && /^(mis|dis|non|un(?!i)|anti)/.test(s) && !c.parts.some(p => p.whole && p.position === 'head' && /^(mis|dis|non|un|anti)/.test(W(p.src)))) return fail('negative_prefix_reading');
  for (const p of c.parts) for (const av of avoid) if (av.length >= 3 && s.includes(av)) return fail('avoid_substring');
  const srcs = c.parts.map(p => W(p.src));
                                                  
  if (srcs.length === 2) {
    const [x, y] = srcs; if (x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x))) || x.startsWith(y) || y.startsWith(x) || (x.length >= 5 && y.length >= 5 && x.slice(0, 4) === y.slice(0, 4))) return fail('same_stem');
    const px = sourcePartsV1(lex, x), py = sourcePartsV1(lex, y); for (const q of px) if (q.length >= 3 && py.has(q)) return fail('shared_part');
  }
                                                                                                                    
  if (!c.phrase && c.op !== 'short_compound' && isWordV1(lex, s)) return fail('is_existing_word');
  if (c.op === 'short_compound' && isWordV1(lex, s)) return fail('is_existing_compound');
  const syl = c.phrase ? syllableCountV1(lex, srcs[0]) + syllableCountV1(lex, srcs[1]) : syllableCountV1(lex, s);
  sig.syllables = syl;
                        
  if (c.op === 'blend_head_tail' || c.op === 'overlap_whole' || c.op === 'rime_pun') { if (syl > 3 && s.length > 8) return fail('too_long_for_blend'); if (s.length > 10) return fail('too_long_for_blend'); }
  if (c.op === 'brand_suffix' && syl > 3) return fail('too_long_for_brand_form');
  if (c.op === 'short_compound' && (syl > 3 || s.length > 10)) return fail('too_long_for_compound');
                                                                                                                                
                                                                                                                                     
  for (const p of c.parts) if (!p.whole && p.position === 'tail') {
    const src = W(p.src), piece = W(p.piece);
    for (const part of sourcePartsV1(lex, src)) if (part !== src && part.length >= 5 && src.endsWith(part) && part.endsWith(piece) && piece.length < part.length) {
      const sy = syllabifyV1(part), st = sy[Math.min(sy.length - 1, primaryStressV1(lex, part))], nucleusAt = st ? st.start + (/^[^aeiouy]*/.exec(st.text)?.[0].length || 0) : 0;
      if (piece.length < part.length - nucleusAt) return fail('clipped_compound_part');
    }
  }
                                                                                                    
  if (!c.phrase && c.op !== 'short_compound') {
    const parts = c.parts.map(p => ({...p}));
    const md = misreadingDefectV1(lex, s, parts, {sources: srcs}); if (md && !(md === 'clipped_monosyllable' && c.op === 'rime_pun')) return fail(md);
    const near = nearCommonWordV1(lex, s, {exclude: srcs}); if (near) return fail(`near_word:${near}`);
  } else {
    for (const p of c.parts) if (!isWordV1(lex, p.src)) return fail('compound_part_not_word');
  }
               
                                                                                                                                           
  let nat = spellingNaturalnessV1(lex, s);
  if (c.parts.length === 2 && !c.phrase && c.op !== 'short_compound') { const cut = c.parts[0].piece.length - (c.overlap || 0), a = spellingNaturalnessV1(lex, s.slice(0, cut)), b = spellingNaturalnessV1(lex, s.slice(cut)); if (cut >= 2 && s.length - cut >= 2 && (a.mean + b.mean) / 2 > nat.mean) nat = {mean: (a.mean + b.mean) / 2, min: Math.min(a.min, b.min), score: (a.score + b.score) / 2}; }
  sig.naturalness = +nat.score.toFixed(4); sig.char_mean = +nat.mean.toFixed(3); sig.char_min = +nat.min.toFixed(3);
  let seam = 1;
  if (!c.phrase && c.op !== 'short_compound' && c.parts.length === 2) {
    const cut = c.parts[0].piece.length - (c.overlap || 0), t = lex.model.trace(s), win = t.slice(Math.max(0, cut - 1), Math.min(t.length, cut + 2));
    const mn = Math.min(...win); seam = Math.max(0, Math.min(1, (mn + 11) / 6)); if (mn < -12.5) return fail('unpronounceable_seam');
  }
  if (c.op === 'short_compound') { const a = spellingNaturalnessV1(lex, srcs[0]), b = spellingNaturalnessV1(lex, srcs[1]); sig.naturalness = +(.5 * a.score + .5 * b.score).toFixed(4); }
  if (!c.phrase && c.op !== 'short_compound' && nat.mean < -4.3) return fail('unnatural_spelling');
  sig.seam = +seam.toFixed(4);
  const L = s.length, lenFit = c.phrase ? (L <= 12 ? 1 : .7) : c.op === 'short_compound' ? (L <= 8 ? 1 : L <= 9 ? .85 : .65) : (L >= 5 && L <= 8 ? 1 : L === 9 ? .8 : L === 4 ? .75 : .55);
  const sylFit = c.phrase ? (syl >= 2 && syl <= 4 ? 1 : .7) : (syl === 2 || syl === 3 ? 1 : syl === 1 ? .7 : .4);
                                                                                            
  let recog = 1; for (const p of c.parts) { const share = p.whole ? 1 : Math.min(1, W(p.piece).length / Math.max(1, W(p.src).length) * 1.5); recog = Math.min(recog, share); }
  const ending = c.phrase || c.op === 'short_compound' ? .9 : endingScore(s);
                                        
  let prosody = .8; if (c.phrase) { const [x, y] = srcs; prosody = x[0] === y[0] ? 1 : .75; }
  const kindBonus = (c.parts.length === 2 ? ({L: .04, R: .02, D: 0, F: 0}[c.b?.kind || 'D'] || 0) : 0) + (c.op === 'blend_head_tail' && c.overlap ? .04 : 0);                                                   
                                                                                                                
                                                                                                                               
  const FIELD_W = {'precious metal': 1, 'metallic element': 1, gem: 1, jewel: 1, wood: .95, tree: .95, bird: .85};
  const formScale = c.phrase ? .9 * (FIELD_W[c.modifierField] ?? .85) : c.op === 'short_compound' ? .92 : 1;
  const score = Math.max(0, Math.min(1, formScale * (.30 * sig.naturalness + .14 * seam + .14 * lenFit + .12 * sylFit + .14 * recog + .10 * ending + .06 * prosody + kindBonus)));
  Object.assign(sig, {len_fit: lenFit, syl_fit: sylFit, recognisability: +recog.toFixed(4), ending, prosody});
  return {score: +score.toFixed(6), defect: '', signals: sig};
}

                                                                                                                                         
                                                                                           
export function c4ChooseV1(scored, n, {perSource = 3, perEnding = 2, perOp = null} = {}) {
                                                           
  const famSkip = [], xs = scored.filter(x => !x.q.defect).sort((u, v) => (v.rank ?? v.q.score) - (u.rank ?? u.q.score) || u.surface.localeCompare(v.surface)), out = [], src = new Map(), end = new Map(), ops = new Map();
  for (const x of xs) {
    if (out.length >= n) break; const s = W(x.surface);
    if (out.some(y => W(y.surface) === s || levenshteinV1(W(y.surface), s, 1) <= 1 || (s.length >= 6 && W(y.surface).slice(0, 5) === s.slice(0, 5)))) continue;
    const keys = x.parts.map(p => W(p.src).slice(0, 3)); if (keys.some(k => (src.get(k) || 0) >= perSource)) continue;
    const ek = x.family || x.ending; if (ek && (end.get(ek) || 0) >= perEnding) { if (x.family) famSkip.push(x); continue; }
    if (perOp && (ops.get(x.op) || 0) >= (perOp[x.op] ?? n)) continue;
    out.push(x); for (const k of keys) src.set(k, (src.get(k) || 0) + 1); if (ek) end.set(ek, (end.get(ek) || 0) + 1); ops.set(x.op, (ops.get(x.op) || 0) + 1);
  }
  for (const x of famSkip) { if (out.length >= n) break; const s = W(x.surface); if (out.some(y => W(y.surface) === s || levenshteinV1(W(y.surface), s, 1) <= 1)) continue; out.push(x); }
  return out;
}

                                                                                                                                        
                                                                                                                                       
                                                                                                                                  
                                                                                                                  
export function c4ScoreInheritedRowV1(lex, r, {vocab = null, avoid = new Set()} = {}) {
  const disp = String(r.display_surface || r.name || ''), s = W(disp), multi = /\s/.test(disp.trim()), classes = vocab?.classes || {};
  const srcs = [r.formation_source_a || r.source_a, r.formation_source_b || r.source_b].map(W).filter(Boolean);
  const sig = {}, fail = d => ({score: 0, defect: d, signals: sig});
  if (!s) return fail('empty');
  if (classes[s]?.[1]) return fail(`aversive_surface:${classes[s][1]}`);
  if (multi || String(r.candidate_type) === 'compound') {
    const nat = spellingNaturalnessV1(lex, srcs[0] || s), nat2 = srcs[1] ? spellingNaturalnessV1(lex, srcs[1]) : nat;
    sig.naturalness = +(.5 * nat.score + .5 * nat2.score).toFixed(4);
    const syl = srcs.reduce((a, x) => a + syllableCountV1(lex, x), 0) || syllableCountV1(lex, s);
    const fit = (s.length <= 12 ? 1 : s.length <= 14 ? .75 : .5) * (syl <= 4 ? 1 : .6);
    return {score: +Math.max(0, Math.min(1, .55 * sig.naturalness + .45 * fit - .08)).toFixed(6), defect: '', signals: {...sig, len_syl_fit: fit, inherited: true}};
  }
                                                                                                                                      
  if (srcs.length === 2) {
    let best = null;
    for (const [A, B] of [srcs, [...srcs].reverse()]) for (let i = 2; i <= s.length - 2; i++) { const h = s.slice(0, i), t = s.slice(i); if (!A.startsWith(h) || !B.endsWith(t)) continue; const k = (h === A ? 2 : 0) + (t === B ? 2 : 0) + h.length / 100; if (!best || k > best.k) best = {k, A, B, h, t}; }
    if (best) { const q = c4FormationQualityV1(lex, {op: 'blend_head_tail', surface: s, a: {term: best.A, kind: 'L'}, b: {term: best.B, kind: 'L'}, parts: [{src: best.A, piece: best.h, whole: best.h === best.A, position: 'head'}, {src: best.B, piece: best.t, whole: best.t === best.B, position: 'tail'}], overlap: 0}, {vocab, avoid}); return {...q, signals: {...q.signals, inherited: true, judged_as: 'c4_blend'}}; }
  }
  if (srcs.length === 2) {
    if (readsAsOtherWordsV1(lex, s, srcs)) return fail('reads_as_other_words');
    if (misspeltSourceV1(s, srcs)) return fail('misspelt_source');
    const near = nearCommonWordV1(lex, s, {exclude: srcs}); if (near) return fail(`near_word:${near}`);
  }
                                                                                                                                     
                                                                           
  let nat = spellingNaturalnessV1(lex, s); const syl = syllableCountV1(lex, s);
  if (srcs.length === 2) for (const [A, B] of [srcs, [...srcs].reverse()]) for (let i = 3; i <= s.length - 3; i++) { const h = s.slice(0, i), t = s.slice(i); if (A.startsWith(h) && B.endsWith(t)) { const a = spellingNaturalnessV1(lex, h), b = spellingNaturalnessV1(lex, t), m = {mean: (a.mean + b.mean) / 2, score: (a.score + b.score) / 2}; if (m.mean > nat.mean) nat = m; } }
  if (nat.mean < -4.3) return fail('unnatural_spelling');
  const L = s.length, lenFit = L >= 5 && L <= 8 ? 1 : L === 9 ? .8 : L === 4 ? .75 : .55, sylFit = syl === 2 || syl === 3 ? 1 : syl === 1 ? .7 : .4;
  const ending = endingScore(s);
  const score = .36 * nat.score + .2 * lenFit + .16 * sylFit + .12 * ending + .16 * .7;                                       
  Object.assign(sig, {naturalness: +nat.score.toFixed(4), len_fit: lenFit, syl_fit: sylFit, ending, inherited: true});
  return {score: +Math.max(0, Math.min(1, score)).toFixed(6), defect: '', signals: sig};
}
