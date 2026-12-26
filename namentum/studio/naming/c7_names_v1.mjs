                                                                                      
                                                                                                                                           
                                                                                                     
  
                                                                                                                                       
                                                                                                                                       
                          
                                                                                                                              
                                                                                                                                     
                                                                                     
                                                                                                                                           
                                                                                                                
                                                                                                                                        
                                                                                                                                     
                                                                                                                                    
                                                                                                                         
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {syllabifyV1, syllableCountV1, spellingNaturalnessV1, isWordV1, levenshteinV1} from '../../engine/src/lib/c4_lexicon_v1.mjs';

export const C7_POLICY = Object.freeze({
  id: 'NIME_C7_FAST_BOARD_V1', switch: 'NIME_STUDIO_C7=on (createFastEngineV2({c7: true}))',
                                         
  role_weight: Object.freeze({idea: 1.3, what: 1, made_of: .9, does: .6, who: .55, where: .5, tone: .35}),
  ideas: Object.freeze({per_word: 14, total: 34, min_zipf: 270}),
  form: Object.freeze({min: 4, max: 10, pair_max: 11, quality_checks: 420, gate_rows: 150, per_source_pool: 14, per_pair: 1}),
                                               
  weights: Object.freeze({recognise: .22, join: .15, order: .12, shape: .14, spelling: .11, fit: .18, words: .08}),
  delta: Object.freeze({ending: -.13, idea_word: -.07, joined: 0, one_root: -.13, two_user_words: .01, tied_and_bright: .035, flat_pair: -.05, hidden_word: -.08, bright: .025, plain: -.07, same_root: -.04, same_thing: -.07, user_word: .03, user_first: .015, neutral_single: -.05, jitter: .045, general_jitter: 2}),
  board: Object.freeze({target: 12, min: 10, floor: .56, extra_floor: .82, per_user_word: 4, per_idea_word: 2, per_start: 2, endings: 2, ending_window: .1, general_share: .15, idea_words: 1, joined: 6, joined_max: 8, sound: 2, more: 40}),
});

const sk = x => String(x || '').toLowerCase().replace(/[^a-z]+/g, '');
const VOW = /[aeiouy]/, clamp = x => Math.max(0, Math.min(1, x));
const here = path.dirname(fileURLToPath(import.meta.url));
const hash01 = s => parseInt(crypto.createHash('sha256').update(s).digest('hex').slice(0, 8), 16) / 0xffffffff;

export function loadC7DataV1(dir = here) {
  const rawMap = fs.readFileSync(path.join(dir, 'C7_IDEA_MAP_V1.json')), map = JSON.parse(rawMap), rawF = fs.readFileSync(path.join(dir, 'C7_WORD_FREQUENCY_V1.json.gz')), F = JSON.parse(zlib.gunzipSync(rawF)).words;
  const byKey = new Map(), listed = new Map(), entries = map.entries.map(([k, w], i) => ({i, keys: k.split(','), words: w.split(' ')}));
  for (const e of entries) { for (const k of e.keys) { if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(e); } for (const w of e.words) { if (!listed.has(w)) listed.set(w, []); listed.get(w).push(e); } }
                                                                                                   
  const zipf = w => F[w]?.[0] || 0, mass = w => 10 ** (zipf(w) / 100), pre = new Map(), suf = new Map();
  for (const w of Object.keys(F)) { if (w.length < 3) continue; const m = mass(w); for (let n = 3; n <= w.length; n++) { const a = w.slice(0, n), b = w.slice(-n); pre.set(a, (pre.get(a) || 0) + m); suf.set(b, (suf.get(b) || 0) + m); } }
  const appeal = new Map(); for (const w of map.appeal.bright.split(' ')) appeal.set(w, 1); for (const w of map.appeal.plain.split(' ')) appeal.set(w, -1);
  return {entries, appeal, byKey, listed, F, zipf, mass, pre, suf, sha256: {idea_map: crypto.createHash('sha256').update(rawMap).digest('hex'), frequency: crypto.createHash('sha256').update(rawF).digest('hex')}};
}

                                     
const FUNCTION_WORDS = new Set('a an the and or but nor so yet of in on at by to from for with without within into onto near over under between through across during about around as is are was were be been being am do does did done has have had having it its it\'s this that these those which who whom whose what when where why how i we you they he she me us them my our your their his her can could will would shall should may might must not no than then too very just also more most less least many much some any every each all both few several other another own same such only per via etc if while because until there here up down out off again once ever never always often one two three four five six seven eight nine ten eleven twelve twenty hundred first second third last next previous after before behind beyond above below against along among beside besides despite except inside outside instead since toward towards unless until upon versus whereas whether although though however therefore otherwise anyway already almost altogether basically certainly completely currently especially even eventually exactly extremely fairly finally generally hardly hopefully immediately including indeed largely literally mainly maybe mostly nearly normally obviously occasionally particularly perhaps possibly probably quite rather really recently regularly simply slightly somehow sometimes somewhat soon still suddenly together totally truly typically usually yet anybody anyone anything everybody everyone everything nobody nothing somebody someone something somewhere anywhere everywhere nowhere themselves himself herself itself myself ourselves yourself theirs ours yours hers mine lot lots thing things stuff people person guy guys folks way ways kind kinds sort sorts bit bunch couple yes ok okay please thanks'.split(' '));
                                                                                                         
const FILLER = new Set('app apps application applications tool tools platform platforms online software website websites site webapp service services company companies business businesses brand brands shop shops store stores startup startups system systems solution solutions product products provider providers agency firm firms digital offer offers based specialist specialists'.split(' '));
const SUPPORT_VERBS = new Set('help helps helping keep keeps keeping let lets letting make makes making made use uses using used turn turns turning give gives giving get gets getting sell sells selling provide provides providing want wants need needs run runs allow allows enable enables offer offering bring brings show shows put puts take takes find finds go goes come comes know tell tells see work works working stay stays become becomes look looking like likes love loves includes including start starts called named'.split(' '));
const TONE = new Set('small big large new best good great simple easy busy fast quick calm fresh local modern friendly affordable cheap high low top real perfect amazing better nice little young old tiny whole full different right early late fun happy healthy natural safe strong quiet warm cozy bold smart'.split(' '));
                                                                                                                                  
const PAINFUL = new Set('accident addict addiction alcoholic anxiety arrears bankrupt bankruptcy burial cancer crime cremation damage death debt debts dementia depression disability disabled disaster disease divorce dying eviction funeral funerals garbage grave homeless illness injury injuries lawsuit lice mold mould mourning pain pest pests poverty prison refugee refugees rubbish sewage sewer sick sickness stress suicide toilet toilets trash trauma victim victims violence vomit widow widows wound wounds'.split(' '));
const VERBISH = /^(sell|mak|offer|provid|bak(e|es|ing)$|produc|serv(e|es|ing)$|build|creat|design|craft|roast|brew|grow|teach|rent|repair)/;
const BREAKS = [[/^(for)$/, 'who'], [/^(from|with|using|made|of)$/, 'made_of'], [/^(in|at|near|by|on|around|across)$/, 'where'], [/^(that|which|who|to|while|when)$/, 'does']];

                                                                                                                                            
export function c7ReadBriefV1({raw = '', spans = [], ideas = [], literals = [], isWord = () => true, ok = () => true, sensitive = () => false, data}) {
  const out = [], seen = new Set(), skipped = [];
  const push = (term, role, extra = {}) => { const k = sk(term); if (k.length < 2 || seen.has(k)) return; seen.add(k);                                                                                                                                       
    const hurt = !extra.idea && (PAINFUL.has(k) || PAINFUL.has(extra.surface) || sensitive(k) || sensitive(extra.surface || k)), usable = k.length >= 3 && k.length <= 12 && !hurt && ok(k); if (!usable) skipped.push({term: k, reason: k.length < 3 || k.length > 12 ? 'length' : hurt ? 'sensitive_word' : 'source_check'}); out.push({term: k, role, weight: C7_POLICY.role_weight[role], usable, ...extra}); };
  for (const i of ideas) for (const w of String(i).split(/[^A-Za-z]+/)) if (w && !FUNCTION_WORDS.has(w.toLowerCase())) push(singular(w.toLowerCase(), isWord, data), 'idea', {idea: true, surface: w});
  const single = spans.filter(s => /^[A-Za-z']+$/.test(String(s.surface || ''))).sort((a, b) => a.start - b.start), filler = [];
  let role = 'what';
  for (const s of single) {
    const w = String(s.surface).toLowerCase().replace(/'s$/, ''), contraction = w.includes("'"),                                               
       next = raw.slice(s.end, s.end + 5).toLowerCase();
    const br = BREAKS.find(([re]) => re.test(w)); if (br) role = br[1];
    if (s.polarity === 'negative' || s.role === 'exclusion' || contraction || FUNCTION_WORDS.has(w)) continue;
    if (/^[- ]free\b/.test(next) || (w === 'free' && raw[s.start - 1] === '-')) { skipped.push({term: w, reason: 'excluded_by_free'}); continue; }
                                                                                             
    if (s.start > 0 && /^[A-Z][a-z]/.test(s.surface) && !/[.!?]\s*$/.test(raw.slice(0, s.start)) && !titleCased(raw)) { skipped.push({term: w, reason: 'proper_name'}); continue; }
    const t = singular(w, isWord, data), rec = {surface: w, start: s.start};
    if (role === 'does' && /^(sell|make|offer|provid|bak|produc|serv|build|creat|design|craft|roast|brew|grow|teach|rent|repair)/.test(w)) role = 'object';                                                             
    if (FILLER.has(w) || SUPPORT_VERBS.has(w)) { if (FILLER.has(w)) filler.push([t, rec]); skipped.push({term: w, reason: FILLER.has(w) ? 'filler' : 'support_verb'}); continue; }
    push(t, TONE.has(w) ? 'tone' : role === 'object' ? (VERBISH.test(w) ? 'does' : 'what') : role, {...rec, ...(TONE.has(w) && role === 'who' ? {of_customer: true} : {})});                                                          
  }
                                                                                                                       
  for (const l of literals) if (!FILLER.has(l.term) && !SUPPORT_VERBS.has(l.term) && (l.idea || !FUNCTION_WORDS.has(l.term)) && !out.some(x => x.term !== l.term && !l.of && (x.surface === l.term || singular(l.term, isWord, data) === x.term))) push(l.term, l.idea ? 'idea' : l.of ? 'made_of' : 'does', l.of ? {of: l.of} : {});
  if (!out.some(x => x.role !== 'tone')) for (const [t, rec] of filler) push(t, 'what', rec);
  return {words: out, skipped};
}
const titleCased = raw => { const w = raw.trim().split(/\s+/); return w.length <= 5 && w.filter(x => /^[A-Z]/.test(x)).length >= Math.max(2, w.length - 1); };
function singular(w, isWord, data) {
  if (w.length < 4 || !w.endsWith('s') || /(ss|us|is|ous)$/.test(w)) return w;
  for (const c of [w.endsWith('ies') ? w.slice(0, -3) + 'y' : '', /(ch|sh|x|ss|z)es$/.test(w) ? w.slice(0, -2) : '', w.slice(0, -1)]) if (c.length >= 3 && (isWord(c) || data?.byKey.has(c))) return c;
  return w;
}

                                 
const variants = w => { const v = [w]; const add = x => { if (x.length >= 3 && !v.includes(x)) v.push(x); }; if (w.endsWith('ies')) add(w.slice(0, -3) + 'y'); if (w.endsWith('s')) add(w.slice(0, -1)); for (const s of ['ing', 'ed', 'er', 'or', 'ist', 'ery', 'y']) if (w.endsWith(s)) { const b = w.slice(0, -s.length); add(b); add(b + 'e'); if (/([^aeiou])\1$/.test(b)) add(b.slice(0, -1)); } add(w + 's'); add(w + 'ing'); add(w.replace(/e$/, '') + 'ing'); return v; };
export const concreteV1 = row => { const lf = String(row?.lexfiles || ''); return /noun\.(plant|food|object|phenomenon|animal|artifact|substance)/.test(lf) ? 1 : /noun\.(shape|time|location|event|feeling)/.test(lf) ? .8 : /noun\./.test(lf) ? .6 : /adj/.test(lf) ? .7 : .55; };

                                                                                            
const familiar = z => z >= 520 ? .85 : z >= 360 ? 1 : z >= 270 ? .55 + .45 * (z - 270) / 90 : Math.max(0, .55 * (z - 180) / 90);
export function c7WordValueV1(w, {data, bankRow = null}) {
  const z = data.zipf(w), L = w.length, len = L <= 2 ? 0 : L <= 6 ? 1 : L === 7 ? .85 : L === 8 ? .65 : .4;
  return .45 * familiar(z) + .30 * concreteV1(bankRow) + .25 * len;
}

export function c7FindIdeasV1({words, raw = '', relations = [], bankRow = () => null, ok = () => true, data, key = ''}) {
  const text = ' ' + raw.toLowerCase().replace(/[^a-z]+/g, ' ') + ' ', hits = new Map(), users = new Set(words.map(w => w.term)), used = [];
  const add = (w, from, s, via) => { if (users.has(w) || [...users].some(u => stem(u) === stem(w))) return; const h = hits.get(w) || {term: w, froms: new Map(), same: new Set(), via}; if (via === 'dictionary') h.same.add(from); if ((h.froms.get(from) || 0) < s) h.froms.set(from, s); if (via === 'idea_map') h.via = via; hits.set(w, h); };
  const lookup = (term, from, s) => { for (const v of variants(term)) { const es = data.byKey.get(v); if (!es) continue; used.push({word: from, idea: es[0].keys[0]}); es.forEach((e, n) => e.words.forEach(w => add(w, from, s * (n ? .85 : 1), 'idea_map'))); return true; } return false; };
                                                                                                            
  for (const [k, es] of data.byKey) if (k.includes(' ') && text.includes(` ${k} `)) { const from = words.find(w => k.split(' ').includes(w.term) || k.split(' ').includes(w.surface)); if (from) { used.push({word: from.term, idea: k}); for (const e of es) for (const w of e.words) add(w, from.term, 1.1, 'idea_map'); } }
  for (const u of words) {
    if (u.of_customer) continue;
    let found = lookup(u.term, u.term, 1) || (u.surface && lookup(u.surface, u.term, 1));
    const rel = relations.filter(r => r.from === u.term || (u.surface && r.from === u.surface));
                                                                                    
    if (!found) for (const r of rel) if (data.byKey.has(r.term) && !found) found = lookup(r.term, u.term, .8);
                                                                                          
    if (!found) { const es = (data.listed.get(u.term) || []).slice(0, 3); if (es.length) { found = true; for (const e of es) { used.push({word: u.term, idea: e.keys[0]}); for (const w of e.words) add(w, u.term, .6, 'idea_map'); } } }
    for (const r of rel) add(r.term, u.term, found ? .45 : .7, 'dictionary');
  }
  const W = new Map(words.map(w => [w.term, w.weight])), out = [];
  for (const h of hits.values()) {
    const z = data.zipf(h.term); if (h.term.length < 3 || h.term.length > 9 || (h.via === 'dictionary' && z < C7_POLICY.ideas.min_zipf) || !ok(h.term)) continue;
    const parts = [...h.froms].map(([f, s]) => [f, s * (W.get(f) || .3)]).sort((a, b) => b[1] - a[1]), top = parts[0][1], more = parts.slice(1).reduce((a, x) => a + x[1], 0);
                                                                                                                     
    const spread = data.listed.get(h.term)?.length || 1, fit = clamp((top + .35 * more) * (1.12 - .11 * Math.log2(spread)));
    const value = c7WordValueV1(h.term, {data, bankRow: bankRow(h.term)});
    out.push({term: h.term, appeal: data.appeal.get(h.term) || 0, from: parts[0][0], froms: parts.map(x => x[0]), same: [...h.same], via: h.via, fit: +fit.toFixed(4), value: +value.toFixed(4), rank: .6 * fit + .4 * value + (data.appeal.get(h.term) || 0) * .09 + .10 * (hash01(`${key}|idea|${h.term}`) - .5)});
  }
  out.sort((a, b) => b.rank - a.rank || a.term.localeCompare(b.term));
  const n = new Map(), kept = []; for (const x of out) { if (kept.length >= C7_POLICY.ideas.total) break; const c = n.get(x.from) || 0; if (c >= C7_POLICY.ideas.per_word) continue; n.set(x.from, c + 1); kept.push(x); }
  return {ideas: kept, found: out.length, used};
}
const stem = w => sk(w).replace(/(ing|ed|er|es|s|y|ie|e)$/, '').slice(0, 5);

                                     
const SUFFIX_TAIL = /^[^aeiouy]{0,2}(ency|ance|ence|ancy|tion|sion|ness|ment|ity|ing|ings|ous|ive|ism|ist|ure|age|ical|ial|ian|ic|al|er|ers|or|ly|ent|ant|ed|es|ate|ite|ary|ory|ery|able|ible|ful|less|y|ey|le|en|on|e)$/;
export const C7_ENDINGS = Object.freeze(['ly', 'io', 'ora', 'ella', 'ia', 'ery', 'ina']);
const okHead = (w, p) => p === w || (p.length >= 3 && VOW.test(p) && p.length >= w.length * .45);
const okTail = (w, p) => p === w || (p.length >= 3 && VOW.test(p.slice(0, -1)) && !SUFFIX_TAIL.test(p) && p.length >= w.length * .5);

export function c7FormV1({users, ideas}) {
  const U = users.map(u => ({...u, kind: 'L', fit: Math.min(1, u.weight)})), I = ideas.map(i => ({...i, kind: 'I'})), all = [...U, ...I], out = [], P = C7_POLICY.form;
  const push = c => { if (c.surface.length >= P.min && c.surface.length <= P.pair_max && c.surface !== c.a.term && c.surface !== c.b?.term) out.push(c); };
  for (const a of all) for (const b of all) {
    if (a === b || a.of === b.term || b.of === a.term || (a.of && a.of === b.of)) continue; const A = a.term, B = b.term; if (stem(A) === stem(B) || A.includes(B) || B.includes(A)) continue;
    const best = new Map(), keep = c => { const o = best.get(c.surface); if (!o || c.overlap > o.overlap) best.set(c.surface, c); };
                                                                                          
    for (let i = 1; i < A.length; i++) for (let j = 0; j < B.length - 1; j++) {
      if (A[i] !== B[j] || (A[i - 1] === B[j - 1] && j > 0)) continue; let k = 1; while (i + k < A.length && j + k < B.length && A[i + k] === B[j + k] && k < 4) k++;
      const head = A.slice(0, i + k), tail = B.slice(j); if (!okHead(A, head) || !okTail(B, tail)) continue;
      const wholeA = head === A, wholeB = tail === B, s = head + B.slice(j + k); if (s.length > P.max || s.length < 5) continue;
      if (k === 1 && !(wholeA && wholeB) && !(wholeB && head.length === A.length - 1 && /[ey]$/.test(A))) continue;                                                                                                 
      if (!wholeA && !wholeB && ( head.length < 4 || tail.length < 4)) continue;                                                                     
      keep({op: wholeA && wholeB ? 'overlap_whole' : 'blend_head_tail', surface: s, a, b, overlap: k, parts: [{src: A, piece: head, whole: wholeA, position: 'head'}, {src: B, piece: tail, whole: wholeB, position: 'tail'}]});
    }
    if (A.at(-1) !== B[0] && A.length <= 6 && B.length <= 6 && A.length + B.length <= P.pair_max - 1) keep({op: 'idea_pair', surface: A + B, a, b, overlap: 0, parts: [{src: A, piece: A, whole: true, position: 'head'}, {src: B, piece: B, whole: true, position: 'tail'}]});
    for (const c of best.values()) push(c);
  }
  for (const x of all) { const A = x.term; if (A.length > 7 || /(ing|ly|er)$/.test(A)) continue;
    for (const e of C7_ENDINGS) { let st = A; if (VOW.test(st.at(-1)) && VOW.test(e[0])) { if (st.at(-1) !== 'e') continue; st = st.slice(0, -1); } if (st.at(-1) === e[0]) continue; const s = st + e; if (s.length <= 9) push({op: 'brand_suffix', surface: s, a: x, b: null, ending: e, overlap: 0, parts: [{src: A, piece: st, whole: true, position: 'head'}]}); } }
  for (const x of I) if (x.term.length >= 4) out.push({op: 'idea_word', surface: x.term, a: x, b: null, overlap: 0, parts: [{src: x.term, piece: x.term, whole: true, position: 'head'}]});
  return out;
}

                                             
                                                                                                                                           
                                                                      
export function c7RecogniseV1(p, data) {
  if (p.whole) return 1; if (data.zipf(p.piece) >= 380) return .35;                                                        const m = data.mass(p.src) || 1, all = (p.position === 'head' ? data.pre : data.suf).get(p.piece) || m, share = 3 * m / (3 * m + Math.max(0, all - m));
  return clamp(.55 * Math.sqrt(share) + .45 * Math.min(1, 1.15 * p.piece.length / p.src.length));
}
                                                                                                                                          
                                                                                                                                   
                                                                                  
                                                                                                                                                
const DIGRAPH = /(ch|sh|th|ph|wh|gh|ck|ng|qu)/g, SILENT = /^(kn|gn|wr|ps|wh)/;
function vowelSound(lex, w, at) { const p = lex.cmu.byWord.get(w)?.[0]; if (!p) return ''; const v = p.filter(x => /\d$/.test(x)), sy = syllabifyV1(w); if (v.length !== sy.length) return ''; const i = sy.findIndex(x => at >= x.start && at < x.end), y = sy[i]; if (i < 0) return ''; const off = y.text.search(VOW); return off >= 0 && at >= y.start + off && at < y.start + off + y.nucleus.length ? v[i] : ''; }
                                                                                                                                            
function losesStress(p, lex) {
  if (p.whole) return false; const sy = syllabifyV1(p.src), ph = lex.cmu.byWord.get(p.src)?.[0], from = p.position === 'head' ? 0 : p.src.length - p.piece.length, to = from + p.piece.length;
  if (sy.length === 1) return p.position === 'tail' || p.piece.length < p.src.length - 1; if (!ph) return false; const v = ph.filter(x => /\d$/.test(x)); if (v.length !== sy.length) return false;
  const y = sy[v.findIndex(x => x.endsWith('1'))]; if (!y) return false; const n = y.start + y.text.search(VOW); return !(n >= from && n < to);
}
export function c7JoinSoundV1(c, lex) {
  if (!c.b) return ''; const A = c.parts[0], B = c.parts[1], k = c.overlap, cutA = A.piece.length, cutB = B.src.length - B.piece.length;
  const splits = (w, at) => { DIGRAPH.lastIndex = 0; let m; while ((m = DIGRAPH.exec(w))) if (at > m.index && at < m.index + 2) return true; return false; };
  if (splits(A.src, cutA) || splits(B.src, cutB) || (k && (splits(A.src, cutA - k) || splits(B.src, cutB + k)))) return 'broken';
  if (losesStress(A, lex) || losesStress(B, lex)) return 'broken';
  if (cutB > 0 && cutB < 3 && SILENT.test(B.src)) return 'broken';
                                                                                                                              
  const at = cutA - k, seamPair = c.surface.slice(cutA - 1, cutA + 1); if (!k && /^(ch|sh|th|ph|gh)$/.test(seamPair)) return 'shifted';
  for (let i = 0; i < k; i++) if (/[aeiou]/.test(c.surface[at + i])) { const x = vowelSound(lex, A.src, at + i), y = vowelSound(lex, B.src, cutB + i); if (x && y && x.replace(/\d/, '') !== y.replace(/\d/, '') && !/0$/.test(x) && !/0$/.test(y)) return 'shifted'; }
  if (k === 1 && A.whole && !VOW.test(A.src.at(-1)) && /(^|[^aeiouy])[aeiouy][^aeiouywxr]$/.test(A.src) && VOW.test(B.piece[1] || '') && (syllabifyV1(A.src).length === 1)) return 'shifted';
  return '';
}
const CLUSTER = /[bcdfghjklmnpqrstvwxz]{4,}|[aeiou]{3,}/;
                                                                                                                                              
export function c7OrderV1(c, data) {
  if (!c.b) return .7; const f = w => data.F[w] || [0, 70, 15, 15], [, na, va, ja] = f(c.a.term), [, nb, vb, jb] = f(c.b.term);
  const last = nb >= 75 ? 1 : nb >= 50 ? .8 : vb > nb && vb >= jb ? .45 : .2, first = ja >= 40 ? 1 : na >= 60 ? .85 : va >= 50 ? .7 : .8; return last * (.4 + .6 * first);
}
                                                                                                                                            
                                                       
export function c7VisibleV1(c) {
  if (!c.b || !c.overlap) return 1; const a = c.parts[0].piece.length - c.overlap, tail = c.parts[1].piece.slice(c.overlap), own = Math.min(a, tail.length);
  let v = own >= 3 ? 1 : own === 2 ? (c.overlap >= 3 ? .7 : .5) : (c.overlap >= 3 ? .7 : .3); if (/^(ist|ing|ed|er|ers|ess|ness|less|ish|ine|ent|ant|ate|ion|ism|ive|ous|al|ic|en|an|on|et|it|ax|ox|y|e|ie)$/.test(tail)) v = Math.min(v, .35); return v;
}
export function c7CheapScoreV1(c, {lex, data}) {
  const D = C7_POLICY.delta, w = C7_POLICY.weights, s = c.surface, n = s.length, syl = c.op === 'idea_pair' || c.op === 'overlap_whole' && c.overlap === 1 ? c.parts.reduce((a, p) => a + syllableCountV1(lex, p.src), 0) : syllableCountV1(lex, s);
  const visible = c7VisibleV1(c), order = c7OrderV1(c, data), rec = c.parts.map(p => c7RecogniseV1(p, data) * visible), recognise = c.b ? .7 * Math.min(...rec) + .3 * Math.max(...rec) : 1;
  const both = c.parts.length === 2 && c.parts.every(p => p.whole), join = !c.b ? .6 : c.overlap >= 2 ? 1 : c.overlap === 1 ? (both ? .75 : .35) : both ? .72 : .3;
  const heard = c7JoinSoundV1(c, lex); if (heard === 'broken') return null;
  const shape = .5 * (n >= 5 && n <= 8 ? 1 : n === 9 ? .82 : n === 10 ? .6 : n === 4 ? .8 : .35) + .5 * (syl === 2 ? 1 : syl === 3 ? .95 : syl === 1 ? .5 : syl === 4 ? .45 : .2);
  const whole = spellingNaturalnessV1(lex, s); let spelling = whole.score;
  if (c.b) { const cut = c.parts[0].piece.length, x = spellingNaturalnessV1(lex, s.slice(0, cut)), y = spellingNaturalnessV1(lex, s.slice(Math.max(1, cut - c.overlap))); if (both) spelling = Math.max(spelling, .5 * x.score + .5 * y.score); }
  if (CLUSTER.test(s)) spelling *= .55;
  const src = [c.a, c.b].filter(Boolean), fits = src.map(x => x.kind === 'L' ? Math.max(.55, x.fit) : x.fit), fit = .55 * Math.max(...fits) + .45 * Math.min(...fits), words = src.reduce((a, x) => a + (x.value ?? .7), 0) / src.length;
  let score = w.recognise * recognise + w.join * (heard === 'shifted' ? join * .35 : join) + w.order * order + w.shape * shape + w.spelling * spelling + w.fit * fit + w.words * words;
  if (c.op === 'brand_suffix') score += D.ending; if (c.op === 'idea_word') score += D.idea_word; if (c.op === 'idea_pair') score += D.joined;
  return {score, sig: {recognise: +recognise.toFixed(3), join, ...(heard ? {heard} : {}), shape: +shape.toFixed(3), order: +order.toFixed(2), visible, spelling: +spelling.toFixed(3), fit: +fit.toFixed(3), words: +words.toFixed(3), syl}};
}
                                                                                                             
export const c7RootsV1 = c => { const r = [c.a, c.b].filter(Boolean).map(x => x.kind === 'L' ? [x.term] : x.froms); return r; };
                                                                                                                     
export function c7HiddenWordsV1(c, {data, isBad, isWord}) {
  if (!c.b || c.surface.length < 5) return {bad: '', neutral: ''}; const s = c.surface, cut = c.parts[0].piece.length; let neutral = '';
  for (let i = 0; i < s.length - 2; i++) for (let j = i + 3; j <= s.length; j++) { const x = s.slice(i, j); if (x === s || c.parts.some(p => p.src.includes(x))) continue; if (!(i < cut && j > cut - c.overlap)) continue;
    const edge = i === 0 || j === s.length; if ((x.length >= 4 || edge) && isBad(x)) return {bad: x, neutral}; if (x.length >= 4 && edge && isWord(x) && data.zipf(x) >= 380) neutral = neutral || x; }
                                            
  if (!neutral && c.op === 'idea_pair') for (let i = 3; i <= s.length - 3; i++) if (i !== cut) { const x = s.slice(0, i), y = s.slice(i); const common = w => isWord(w) && (data.F[w] ? data.zipf(w) >= 330 : w.length >= 5); if (common(x) && common(y)) { neutral = `${x}+${y}`; break; } }
  return {bad: '', neutral};
}
export function c7JudgeV1(c, {base, hidden, briefWords, key}) {
  if (!base) return null; const D = C7_POLICY.delta; let score = base.score; const roots = c7RootsV1(c), distinct = c.b ? roots[0].some(x => roots[1].some(y => x !== y)) : false, why = [];
  if (hidden.neutral) { score += D.hidden_word; why.push('hidden:' + hidden.neutral); }
                                                                                                                                             
  const general = briefWords >= 2 && !distinct; if (general) { score += D.one_root; why.push('one_root'); }
  if (c.b && c.a.kind === 'L' && c.b.kind === 'L') { score += D.two_user_words; why.push('two_of_your_words'); }
  if (c.b && (c.a.kind === 'L') !== (c.b.kind === 'L')) { const u = c.a.kind === 'L' ? 0 : 1; if (c.parts[u].whole && c.parts[u].src === c.surface.slice(u ? -c.parts[u].src.length : 0, u ? undefined : c.parts[u].src.length)) { score += D.user_word + (u ? 0 : D.user_first); why.push('your_word_readable'); } }
  if (c.b && c.a.kind === 'I' && c.b.kind === 'I' && c.a.from === c.b.from) { score += D.same_root; why.push('same_root'); }
                                                                                                                                            
  if (c.b) { const tied = x => x.kind === 'L' ? x.role !== 'tone' : x.fit >= .8, lit = x => x.kind === 'I' && x.appeal > 0; if ((distinct || briefWords < 2) && ((tied(c.a) && lit(c.b)) || (tied(c.b) && lit(c.a)))) { score += D.tied_and_bright; why.push('tied_and_bright'); } }
  if (c.op === 'idea_pair') { const [u, i] = c.a.kind === 'L' ? [c.a, c.b] : [c.b, c.a]; if (u.kind === 'L' && i.kind === 'I' && i.froms.includes(u.term)) { score += D.flat_pair; why.push('flat_pair'); } }
                                                         
  if (c.b && ((c.a.same || []).includes(c.b.term) || (c.b.same || []).includes(c.a.term))) { score += D.same_thing; why.push('same_thing'); }
  for (const x of [c.a, c.b]) if (x?.kind === 'I') score += x.appeal > 0 ? D.bright : x.appeal < 0 ? D.plain : 0;
  if (c.op === 'idea_word' && !(c.a.appeal > 0)) score += D.neutral_single;
  score += D.jitter * (general ? D.general_jitter : 1) * 2 * (hash01(`${key}|name|${c.surface}`) - .5);                                                                                  
  return {...c, score: +score.toFixed(6), sig: {...base.sig, why}};
}

                                                                                 
export function c7PoolV1(cands, n, perSource) {
  const xs = [...cands].sort((a, b) => b.score - a.score || a.surface.localeCompare(b.surface)), use = new Map(), seen = new Set(), pairs = new Map(), out = [], joinedMax = Math.round(n * .5); let joined = 0;
  for (const x of xs) { if (out.length >= n) break; if (seen.has(x.surface)) continue; const ks = [x.a.term, x.b?.term].filter(Boolean), pk = [...ks].sort().join('+') + (x.b ? '' : ':' + x.op); if (ks.some(k => (use.get(k) || 0) >= perSource) || (pairs.get(pk) || 0) >= 2 || (x.op === 'idea_pair' && joined >= joinedMax)) continue; if (x.op === 'idea_pair') joined++; seen.add(x.surface); pairs.set(pk, (pairs.get(pk) || 0) + 1); ks.forEach(k => use.set(k, (use.get(k) || 0) + 1)); out.push(x); }
  return out;
}

                                     
                                                                                                                               
export function c7SelectV1(rows, {focus = false, sound = () => []} = {}) {
  const B = C7_POLICY.board, xs = [...rows].sort((a, b) => b.score - a.score || a.key.localeCompare(b.key)), shown = [], reasons = new Map();
  const cnt = f => shown.filter(f).length;
  const blocked = (x, relax) => {
    for (const y of shown) if (y.key === x.key || levenshteinV1(y.key, x.key, 1) <= 1 || (Math.min(y.key.length, x.key.length) >= 4 && (y.key.startsWith(x.key) || x.key.startsWith(y.key))) || (x.key.length > 5 && y.key.slice(0, 5) === x.key.slice(0, 5))) return `too_similar_to_shown:${y.key}`;
    if (x.sources.length === 2 && shown.some(y => y.sources.length === 2 && x.sources.every(s => y.sources.some(z => z.term === s.term)))) return 'same_two_words_already_shown';
    if (focus) return '';
                                                                                                                                                      
                                                                                                            
    if (relax < 3 && x.general && (x.draw ?? 0) >= B.general_share) return 'would_suit_any_brief_with_this_word';
    if (cnt(y => y.key.slice(0, 3) === x.key.slice(0, 3)) >= B.per_start) return `same_opening_as_two_shown:${x.key.slice(0, 3)}`;
    for (const s of x.sources) if (cnt(y => y.sources.some(z => z.term === s.term)) >= (s.kind === 'L' ? B.per_user_word : B.per_idea_word) + Math.min(relax, 2)) return `word_already_used:${s.term}`;
    if (x.mech === 'forms' && cnt(y => y.mech === 'forms') >= B.endings) return 'enough_word_plus_ending_names';
    if (x.mech === 'forms' && cnt(y => y.mech === 'forms' && y.ending === x.ending)) return `ending_already_used:${x.ending}`;
    if (x.mech === 'idea' && cnt(y => y.mech === 'idea') >= B.idea_words) return 'enough_single_words';
    if (x.mech === 'pair' && cnt(y => y.mech === 'pair') >= (relax ? relax > 1 ? B.joined_max : B.joined + 1 : B.joined)) return 'enough_joined_pairs';
    return '';
  };
                                                                                                                           
                                                                                                  
  const endings = focus ? [] : xs.filter(x => x.mech === 'forms' && x.score >= B.floor && x.sources.some(s => s.kind === 'L') && !blocked(x, 0)), ending = endings.filter(x => x.score >= endings[0].score - B.ending_window).sort((a, b) => (a.draw ?? 0) - (b.draw ?? 0) || b.score - a.score)[0]; if (ending) shown.push(ending);
                                                                           
  if (!focus) for (const id of [...new Set(xs.flatMap(x => x.sources.filter(s => s.idea).map(s => s.term)))].slice(0, 4)) for (const x of xs) { if (cnt(y => y.sources.some(s => s.term === id)) >= 2) break; if (!shown.includes(x) && x.score >= B.floor && x.sources.some(s => s.term === id) && !blocked(x, 0)) shown.push(x); }
  for (const relax of [0, 1, 2, 3]) for (const x of xs) { if (shown.length >= B.target) break; if (shown.includes(x) || x.score < (shown.length >= B.min ? B.extra_floor : B.floor)) continue; if (relax && shown.length >= B.min) break; if (!blocked(x, relax)) shown.push(x); }
  let soundUsed = 0; if (shown.length < B.min) for (const x of sound()) { if (soundUsed >= B.sound || shown.length >= B.target) break; if (!blocked(x, 3)) { shown.push(x); soundUsed++; } }
  const related = shown.filter(x => x.mech !== 'sound').sort((a, b) => b.score - a.score || a.key.localeCompare(b.key)), board = [...related, ...shown.filter(x => x.mech === 'sound')];
  for (const x of xs) if (!shown.includes(x)) reasons.set(x.key, x.score < B.floor ? `below_quality_floor:${B.floor}` : blocked(x, 2) || blocked(x, 0) || (x.score < B.extra_floor ? 'board_has_ten_better_names' : 'board_full_of_better_names'));
  return {board, reasons, sound_used: soundUsed};
}
