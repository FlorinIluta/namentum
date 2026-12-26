                                                                               
                                                                                                                 
                                                                                                                                                
                                                                                                                                     
                                                                                                                                 
                                                                                                                                      
                                                                                                                                 
                                                                                                                       
                                                                                                
                                                                                                                                               
                                                                                                                 
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {syllabifyV1, syllableCountV1, spellingNaturalnessV1, levenshteinV1} from '../../engine/src/lib/c4_lexicon_v1.mjs';
import {loadC7DataV1, c7RecogniseV1, C7_POLICY} from './c7_names_v1.mjs';

export const C8_POLICY = Object.freeze({
  id: 'NIME_C8_FAST_BOARD_V1', switch: 'on by default; NIME_STUDIO_C8=off (createFastEngineV2({c8: false})) restores C6E',
  role_weight: C7_POLICY.role_weight, usual: 9, gate_opinion_min: .35, side_cost: .10, coin_share: .25, job_share: .55, one_meaning_share: .12, one_meaning_cost: .5,
  form: Object.freeze({min: 4, max: 11, melt_sources: 44, quality_checks: 520, gate_rows: 200, per_source_pool: 16}),
  board: Object.freeze({target: 12, min: 10, floor: .50, extra_floor: .56, per_user_word: 5, per_idea_word: 2, per_root: 4, lead_floor: .72, side: 2, side_one_core: 4, wait_cap: .66, idea_floor: .38, typed_blend_floor: .42, per_start: 2, sound: 2, general_share: .4,
    caps: Object.freeze({pair: 5, blends: 4, idea: 4, twist: 1, root: 1, forms: 2})}),
});

const sk = x => String(x || '').toLowerCase().replace(/[^a-z]+/g, '');
const VOW = /[aeiouy]/, clamp = x => Math.max(0, Math.min(1, x)), here = path.dirname(fileURLToPath(import.meta.url));
const hash01 = s => parseInt(crypto.createHash('sha256').update(s).digest('hex').slice(0, 8), 16) / 0xffffffff;

export function loadC8DataV1(dir = here) {
  const base = loadC7DataV1(dir), raw = fs.readFileSync(path.join(dir, 'C8_IDEA_MAP_V1.json')), map = JSON.parse(raw), byKey = new Map(), count = new Map();
  map.entries.forEach((e, i) => { e.i = i; e.id = e.k[0].replace('?', ''); for (const k0 of e.k) { const q = k0.endsWith('?'), k = q ? k0.slice(0, -1) : k0; if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push({e, unsure: q}); } for (const w of new Set([...e.t, ...e.q, ...e.a])) count.set(w, (count.get(w) || 0) + 1); });
                                                                                                                     
  const usual = new Map(); for (const e of map.entries) { for (const w of new Set([...e.t, ...e.q, ...e.a, ...e.s])) usual.set(w, (usual.get(w) || 0) + 1); } for (const p of new Set(map.entries.flatMap(e => e.p))) for (const w of p.split('_')) usual.set(w, (usual.get(w) || 0) + 1);
  const inCoins = new Map(); for (const e of map.entries) for (const x of e.m || []) for (const w of [x[1], x[2]]) if (w) inCoins.set(w, (inCoins.get(w) || 0) + 1);
  return {...base, usual8: usual, inCoins8: inCoins, no8: new Set(map.no || []), map8: map, byKey8: byKey, spread8: count, jobs8: map.entries.filter(e => e.j), phrases8: [...byKey.keys()].filter(k => k.includes(' ')), sha256: {...base.sha256, c8_idea_map: crypto.createHash('sha256').update(raw).digest('hex')}};
}

                                                
const JOB_BACKUP = {soft: 'software', data: 'analytics,data', ai: 'ai', sec: 'security,safe', money: 'finance,budgeting', shop: 'online shop,marketplace', work: 'small business,strategy,consulting', media: 'social media,video', learn: 'learning,knowledge', words: 'words,ideas'}, JOB_VIRTUE = ['simple', 'fast', 'clear', 'steady', 'trust', 'exact', 'smart', 'grow', 'help', 'together', 'bright', 'easy'];
const JOB_WHOLE = new Set(['landing', 'docker', 'streamer', 'server', 'router', 'finder']);                                    
const jobStem = w => { let x = String(w).toLowerCase().replace(/[^a-z]/g, ''); if (x.length < 4 || JOB_WHOLE.has(x)) return x; if (JOB_WHOLE.has(x.replace(/s$/, ''))) return x.slice(0, -1); x = x.replace(/ies$/, 'y').replace(/([^s])s$/, '$1'); const m = /^(.{2,}?)(?:ing|ers?|ed)$/.exec(x);
  if (m && m[1].length > 2) { x = m[1]; if (/([^aeiousl])\1$/.test(x)) x = x.slice(0, -1); else if (x.length === 3 && /[aiou][^aeiouwxy]$/.test(x)) x += 'e'; } return x.length > 4 ? x.replace(/e$/, '') : x; };
const NEAR = {food: 'drink farm garden', drink: 'food farm', farm: 'food garden nature', garden: 'nature home farm', nature: 'water garden travel', water: 'nature build', energy: 'build home make', build: 'estate home make craft', estate: 'build home money', make: 'build craft energy', craft: 'make wear art home', home: 'build craft estate', health: 'mind care sport', mind: 'health care', sport: 'health nature', beauty: 'wear health', wear: 'beauty craft shop', care: 'health kids', death: 'care', kids: 'learn care', pet: 'health farm', event: 'food music art', soft: 'data ai sec work', data: 'soft ai', ai: 'soft data', sec: 'soft', money: 'work law soft estate', law: 'money work', work: 'soft money learn', learn: 'kids words', media: 'words art music', words: 'media art learn', art: 'media craft', music: 'media event', travel: 'nature move', move: 'travel shop', shop: 'wear move food', gen: ''};
const inflect = w => { const v = []; const add = x => { if (x.length >= 3 && x !== w && !v.includes(x)) v.push(x); }; if (w.endsWith('ies')) add(w.slice(0, -3) + 'y'); if (/(ch|sh|x|ss|z)es$/.test(w)) add(w.slice(0, -2)); if (w.endsWith('s') && !w.endsWith('ss')) add(w.slice(0, -1)); else add(w + 's'); for (const s of ['ing', 'ed', 'er', 'ers', 'ly']) if (w.endsWith(s)) { const b = w.slice(0, -s.length); add(b); add(b + 'e'); if (/([^aeiou])\1$/.test(b)) add(b.slice(0, -1)); } add(w.replace(/e$/, '') + 'ing'); return v; };
export function c8SensesV1({words, raw = '', data}) {
  const text = ' ' + raw.toLowerCase().replace(/[^a-z]+/g, ' ').trim() + ' ', open = [], inPhrase = new Map(), votes = new Map();
  const vote = (f, w, by) => { if (f === 'gen') return; for (const [g, x] of [[f, w], ...(NEAR[f] || '').split(' ').filter(Boolean).map(g => [g, .35 * w])]) { if (!votes.has(g)) votes.set(g, []); votes.get(g).push([by, x]); } };
  const support = (f, not) => (votes.get(f) || []).filter(([by]) => by !== not).reduce((a, x) => a + x[1], 0);
                                                                                     
                                                                                                                                                    
                                                                                                                 
  const inJob = new Map(); { const at = new Map(); for (const u of words) for (const x of [u.surface, u.term]) if (x && !u.of) at.set(jobStem(x), at.get(jobStem(x)) || u); const toks = new Set(text.trim().split(' ').map(jobStem)), found = [];
    for (const e of data.jobs8 || []) { let top = null; for (const key of e.j) { const got = key.map(alts => alts.filter(x => toks.has(jobStem(x)))); if (got.some(x => !x.length)) continue; const all = new Set(got.flat().map(jobStem)); if (all.size < key.length) continue; if (!top || all.size > top.size) top = all; } if (top) found.push({e, all: top, n: e.lic ? 1 : top.size}); }
    found.sort((a, b) => b.n - a.n || a.e.i - b.e.i); const seen = new Set(); let n = 0; for (const {e, all} of found) { if (n >= 2 || (n && e.lic)) break; if (n && ![...all].some(x => !seen.has(x))) continue; const us = [...all].map(x => at.get(x)).filter(Boolean).sort((a, b) => (b.weight || .5) - (a.weight || .5)), from = us[0] || words.find(w => w.role !== 'tone') || words[0]; if (!from) break; n++; open.push({word: from.term, e, s: n > 1 ? 1 : 1.25, via: 'job'}); vote(e.f, .9, 'job'); for (const x of all) seen.add(x); for (const u of us) inJob.set(u.term, e.f); } }
  for (const p of data.phrases8) if (text.includes(` ${p} `)) { const ps = p.split(' '), us = words.filter(w => ps.includes(w.term) || ps.includes(w.surface)); if (!us.length) continue; const from = us[0]; for (const {e} of data.byKey8.get(p)) { open.push({word: from.term, e, s: 1.1, via: p}); vote(e.f, from.weight || .5, p); } for (const u of us) inPhrase.set(u.term, p); }
                                                                                              
  const said = new Set(text.trim().split(' ')), settled = u => {
    for (const k of [u.surface, u.term]) for (const [i, clues] of data.map8.cues?.[k] || []) if (clues.some(c => c !== k && said.has(c))) return {e: data.map8.entries[i] || null};
    for (const k of [u.surface, u.term]) { const a = data.map8.amb?.[k]; if (!a) continue; const n = xs => xs.filter(c => c !== u.surface && c !== u.term && (said.has(c) || said.has(c + 's') || (c.endsWith('s') && said.has(c.slice(0, -1))))).length, o = n(a[1]), m = n(a[2]); return o > m ? {e: null} : {ask: !m && (a[0] === 'E' || !!u.idea)}; }
    return null; };
  const list = words.filter(u => !u.of_customer && !(u.of && (data.byKey8.has(u.of) || inJob.has(u.of)))).map(u => { const cue = settled(u); if (cue && !('ask' in cue) && !(inPhrase.has(u.term) && !cue.e)) return {u, c: cue.e ? [{e: cue.e, unsure: false}] : []}; let c = null, exact = true; for (const k of [u.surface, u.term]) if (k && data.byKey8.has(k)) { c = data.byKey8.get(k); break; }
    if (!c) for (const k of [...new Set([u.surface, u.term].filter(Boolean).flatMap(inflect))]) if (data.byKey8.has(k)) { c = data.byKey8.get(k); exact = !data.byKey8.get(k).some(x => x.unsure); break; }
    return {u, c: (c || []).map(x => ({e: x.e, ask: !!cue?.ask, unsure: x.unsure || !!cue?.ask || !exact || (inPhrase.has(u.term) && x.e.f !== 'gen')}))}; });
  for (const {u, c} of list) { const sure = c.filter(x => !x.unsure); if (sure.length === 1 && c.length === 1) vote(sure[0].e.f, u.weight || .5, u.term); else if (c.length === 1 && c[0].ask) vote(c[0].e.f, .6 * (u.weight || .5), u.term);                                                           }
  const report = [];
  for (const {u, c} of list) {
    if (!c.length) { if (!inPhrase.has(u.term)) report.push({word: u.term, sense: ''}); continue; }
    const scored = c.map(x => ({...x, sup: support(x.e.f, u.term)})).sort((a, b) => (b.sup + (b.unsure ? 0 : .3)) - (a.sup + (a.unsure ? 0 : .3)) || a.e.i - b.e.i); let pick = null, s = 1;
    const best = scored[0];
    if (!best.unsure) pick = best; else if (best.e.f !== 'gen' && best.sup >= .3) { pick = best; s = .9; } else { const g = scored.find(x => x.e.f === 'gen' && !(x.ask && u.idea)); if (g) { pick = g; s = u.idea ? 1 : .7; } else if (list.length === 1) { pick = best; s = .8; } }
    if (pick && !u.idea && inPhrase.has(u.term) && pick.unsure && pick.e.f !== 'gen') { const pf = open.find(o => o.via === inPhrase.get(u.term))?.e.f; if (pf && pick.e.f !== pf) { report.push({word: u.term, sense: 'read_through_the_phrase'}); continue; } }
    if (pick && inJob.has(u.term) && !u.idea) { const jf = inJob.get(u.term); if (pick.e.f !== jf && !(NEAR[jf] || '').split(' ').includes(pick.e.f)) { report.push({word: u.term, sense: 'read_through_the_job'}); continue; } s = Math.min(s, .5); }
    if (pick && open.some(o => o.e === pick.e && o.word === u.term)) continue;
    if (pick) open.push({word: u.term, e: pick.e, s, via: ''}); report.push({word: u.term, sense: pick ? `${pick.e.f}:${pick.e.id}` : 'unsure'});
  }
                                                                                                                                   
  if (inJob.size || open.some(o => o.via === 'job')) { const job = open.find(o => o.via === 'job'), more = open.filter(o => o !== job && o.e.f !== 'gen'); if (more.length < 2) { const turn = xs => xs.filter(k => data.byKey8.has(k)).sort((x, y) => hash01(`${text}|${x}`) - hash01(`${text}|${y}`)); for (const k of [...turn((JOB_BACKUP[job.e.f] || '').split(',')).slice(0, 1), ...turn(JOB_VIRTUE).slice(0, 2)]) for (const {e} of data.byKey8.get(k).slice(0, 1)) if (!open.some(o => o.e === e)) open.push({word: job.word, e, s: .4, via: ''}); } }
                                                                                                                            
  if (!open.some(o => o.e.f !== 'gen')) for (const {u, c} of [...list].filter(x => x.c.length && x.u.role !== 'who' && x.u.role !== 'tone').sort((a, b) => (b.u.weight || .5) - (a.u.weight || .5)).slice(0, 2)) { const e = c.find(x => x.e.f !== 'gen')?.e || c[0].e; if (open.some(o => o.e === e)) continue; open.push({word: u.term, e, s: .8, via: ''}); const r = report.find(x => x.word === u.term); if (r) r.sense = `${e.f}:${e.id}`; }
                                                                                            
  if (!open.some(o => o.e.f !== 'gen')) { const u = [...words].filter(u => u.usable !== false && u.role !== 'tone').sort((a, b) => (b.weight || .5) - (a.weight || .5))[0] || words[0]; if (u) for (const k of ['trust', 'steady', 'exact']) for (const {e} of data.byKey8.get(k) || []) if (e.f === 'gen' && !open.some(o => o.e === e)) open.push({word: u.term, e, s: .7, via: ''}); }
  for (const o of open) if (o.via) report.push({word: o.via, sense: `${o.e.f}:${o.e.id}`});
                                                                                                           
  const F = new Map(), W = new Map(words.map(w => [w.term, w])); for (const o of open) { const u = W.get(o.word), x = (u?.role === 'who' ? .35 : u?.weight || .5) * o.s; F.set(o.e.f, (F.get(o.e.f) || 0) + (o.e.f === 'gen' ? .3 : 1) * x); }
  const fields = [...F].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])), T = new Map();
                                                                                                                                          
  const tender = fields.find(([f, x]) => data.map8.only?.[f] && x >= .5 * fields[0][1]); if (tender) { const yes = new Set(data.map8.only[tender[0]]); for (let i = open.length; i--;) { const o = open[i]; if (o.e.f !== tender[0] && !yes.has(o.e.f) && !yes.has(o.e.id) && !W.get(o.word)?.idea) { open.splice(i, 1); const r = report.find(x => x.word === o.word); if (r) r.sense = 'not_for_this_tone'; } } }
  for (const [f, x] of fields) { const t = data.map8.tones[f]; if (t && t !== 'neutral') T.set(t, (T.get(t) || 0) + (t === 'grave' ? 1.6 : 1) * x); }
                                                                                                                                                 
  const setting = new Set(data.map8.side || []), core = new Set(words.filter(u => !u.of_customer && (u.idea || u.role === 'what' || u.role === 'made_of') && !(open.some(o => o.word === u.term) && open.filter(o => o.word === u.term).every(o => setting.has(o.e.i)))).map(u => u.term));
  return {open, fields, core: [...core].some(w => open.some(o => o.word === w)) ? core : null, tone: [...T].sort((a, b) => b[1] - a[1])[0]?.[0] || 'crisp', report};
}

                                    
const offered = (w, key, data) => { const n = data.usual8.get(w) || 1, m = C8_POLICY.usual; return n <= m || hash01(`${key}|usual|${w}`) < Math.max(.1, m / n); };
                                                                                     
const coinTurn = (w, key, data, m = 4) => { const n = data.inCoins8.get(w) || 1; return n <= m || hash01(`${key}|coin|${w}`) < Math.max(.15, m / n); };
const JOB = {t: 1, s: .95, q: .85, a: .7};
export function c8MaterialV1({words, senses, data, ok = () => true, key = ''}) {
  const users = new Set(words.map(w => w.term)), W = new Map(words.map(w => [w.term, w])), hits = new Map(), phrases = [], roots = [], coins = [];
  for (const o of senses.open) { const uw = W.get(o.word)?.weight || .5, lift = o.s * (.55 + .45 * Math.min(1, uw));
    for (const job of ['t', 'q', 'a', 's']) for (const w of o.e[job]) { if (users.has(w) || !ok(w) || !(o.e.j || offered(w, key, data))) continue; const h = hits.get(w) || {term: w, froms: new Map(), jobs: new Set(), senses: new Set(), fields: new Set()}; if (o.e.j) h.job = 1; h.froms.set(o.word, Math.max(h.froms.get(o.word) || 0, lift * JOB[job])); if (job === 's') { if (o.e.b?.includes(w)) h.best = 1; if (o.e.z?.includes(w)) h.poor ??= 1; else h.poor = 0; } h.jobs.add(job); h.senses.add(o.e.i); h.fields.add(o.e.f); hits.set(w, h); }
    for (const p of o.e.p) { const ws = p.split('_'); if (ws.every(w => users.has(w) || w.length < 3 || ok(w)) && (o.e.j || offered(ws.reduce((a, w) => (data.usual8.get(w) || 0) > (data.usual8.get(a) || 0) ? w : a), key, data))) phrases.push({words: ws, from: o.word, fit: lift, sense: o.e.i, field: o.e.f, best: +!!o.e.b?.includes(p), poor: +!!o.e.z?.includes(p), job: +!!o.e.j}); }
                                                                                                                    
    for (const [n, a, b, g] of o.e.m || []) if (coinTurn(a, key, data, o.e.j ? 10 : 4) && coinTurn(b, key, data, o.e.j ? 6 : 4) && ok(n) && ok(a) && (!b || ok(b))) coins.push({name: n, a, b, best: +(g > 2), weak: +(g < 2), from: o.word, fit: lift, sense: o.e.i, field: o.e.f, job: +!!o.e.j});
    for (const r of o.e.r) if (data.map8.roots[r]) roots.push({root: r, meaning: data.map8.roots[r][0], origin: data.map8.roots[r][1], from: o.word, fit: lift, field: o.e.f}); }
  const ideas = [...hits.values()].map(h => { const fr = [...h.froms].sort((a, b) => b[1] - a[1]), fit = clamp(fr[0][1] + .15 * (fr.length - 1)), z = data.zipf(h.term), known = z >= 330 ? 1 : z >= 270 ? .8 : z > 0 ? .55 : .5, wide = data.spread8.get(h.term) || 1;
    return {term: h.term, kind: 'I', from: fr[0][0], froms: fr.map(x => x[0]), jobs: [...h.jobs], senses: [...h.senses], fields: [...h.fields], via: 'idea_map', fit: +fit.toFixed(4), value: +known.toFixed(2), wide, best: h.best || 0, poor: h.poor || 0, job: h.job || 0, rank: .12 * (h.job || 0) + fit + .2 * (h.best || 0) - .2 * (h.poor || 0) + .25 * known - .05 * Math.log2(wide) + .25 * (hash01(`${key}|idea|${h.term}`) - .5)}; })
    .sort((a, b) => b.rank - a.rank || a.term.localeCompare(b.term));
  const openWord = new Map(); for (const o of [...senses.open].sort((a, b) => (W.get(b.word)?.weight || .5) - (W.get(a.word)?.weight || .5))) if (!openWord.has(o.e.f)) openWord.set(o.e.f, o.word);
  return {ideas, phrases, roots, openWord, coins};
}

                                 
const DIGRAPH = /(ch|sh|th|ph|wh|gh|ck|ng|qu|ea|ee|oo|ou|ow|ai|ay|oa|oi|oy|au|aw|ie|ei|ey|ew|ue)/g;
const SUFFIXY = /^(ing|ed|er|ers|es|est|ly|al|ial|ic|ical|ion|tion|ation|sion|ment|ness|ity|ty|ive|ous|ful|less|able|ible|ist|ism|ance|ence|ent|ant|ate|ite|ure|ary|ory|ery|age|ish|le|el|en|on|an|in|et|it|y|ey|ie|or|ar|um|us|ee|ess|ling|ring|ting|ning|der|ter|ner|ger|per|ber|ler|ver|mer|ser|ker|gy|ry|cy|ny|ly|my|dy|by|ky|sy|py|ment|mente|tor|sor)$/;
const splitsPair = (w, at) => { DIGRAPH.lastIndex = 0; let m; while ((m = DIGRAPH.exec(w))) { if (at > m.index && at < m.index + m[0].length) return true; DIGRAPH.lastIndex = m.index + 1; } return false; };
const clipMemo = new Map(), LEGAL2 = /^(bl|br|ch|cl|cr|dr|dw|fl|fr|gl|gr|pl|pr|sc|sh|sk|sl|sm|sn|sp|st|sw|th|tr|tw|wh|qu|str|spr|scr|spl|thr|shr|ph)[aeiouy]/;
                                                                                                                              
function build(w, lex) {
  const sy = syllabifyV1(w), ph = lex.cmu.byWord.get(w)?.[0], v = ph?.filter(x => /\d$/.test(x)) || [], known = v.length === sy.length;
  const nuc = sy.map((y, i) => { const o = y.start + Math.max(0, y.text.search(VOW)); return {on: y.start, at: o, end: o + (y.nucleus?.length || 1), sound: known ? v[i].replace(/\d/, '') : '', stress: known ? +v[i].slice(-1) : i === 0 ? 1 : 0}; });
  return {sy, nuc, known, syl: Math.max(1, known ? v.length : syllableCountV1(lex, w)), silentE: /[^aeiouy]e$/.test(w) && !(known && nuc.at(-1).at === w.length - 1)};
}
                                                                                                                              
export function c8ClipsV1(w, {lex, data}) {
  if (clipMemo.has(w)) return clipMemo.get(w);
  const b = build(w, lex), main = b.nuc.find(n => n.stress === 1) || b.nuc[0], second = b.nuc.find(n => n.stress === 2), last = w.length - 1;
  const heads = [{piece: w, whole: true, stress: true, rec: 1, sylEnd: true, openV: VOW.test(w.at(-1)) && !b.silentE, silentE: b.silentE, sound: b.nuc.at(-1).sound, mono: false}], tails = [{piece: w, whole: true, stress: true, full: true, rec: 1, onset: true, vowel: /[aeiou]/.test(w[0]), sound: b.nuc[0].sound, syl: b.syl}], starts = [];
  for (let n = 2; n < w.length; n++) { const p = w.slice(0, n); if (!VOW.test(p) || splitsPair(w, n)) continue; if (/[^aeiouy]{3,}$/.test(p) || (/[^aeiouy]{2}$/.test(p) && !/(ll|ss|ff|tt|nn|nd|nt|st|sk|sp|ct|ft|lt|ld|lk|mp|pt|rt|rd|rk|rm|rn|rb|rg|rs|ch|sh|th|ck|ng|ph|x)$/.test(p))) continue;
    const rec = c7RecogniseV1({src: w, piece: p, position: 'head', whole: false}, data), k = b.nuc.findLastIndex(y => y.at < n), h = {piece: p, whole: false, stress: n >= main.end, rec, sylEnd: b.sy.some(y => y.end === n), openV: VOW.test(p.at(-1)), silentE: false, sound: b.nuc[k]?.sound || '', mono: b.syl === 1, dropE: b.silentE && n === last, end: n};
    heads.push(h); if (n >= 3 && n <= 5 && n >= w.length * .3) starts.push({...h, full: true, onset: true, vowel: /[aeiou]/.test(p[0]), sound: b.nuc[0].sound, syl: k + 1, start: true}); }
  for (let i = 1; i <= w.length - 2; i++) { const p = w.slice(i); if (!VOW.test(p) || splitsPair(w, i)) continue; if (/^[^aeiouy]{2,}/.test(p) && !LEGAL2.test(p)) continue;
    const k = b.nuc.findIndex(y => y.at >= i), full = i <= main.at, stress = full || !!(second && i <= second.at), onset = b.sy.some(y => y.start === i), vowel = VOW.test(p[0]);
    tails.push({piece: p, whole: false, stress, full, rec: c7RecogniseV1({src: w, piece: p, position: 'tail', whole: false}, data), suffix: SUFFIXY.test(p), onset, vowel, nucleus: k >= 0 && b.nuc[k].at === i, sound: k >= 0 ? b.nuc[k].sound : '', syl: k >= 0 ? b.syl - k : 0, mono: b.syl === 1, cut: i}); }
  const r = {heads, tails, starts, syl: b.syl, onset: (/^[^aeiouy]+/.exec(w) || [''])[0]}; clipMemo.set(w, r); if (clipMemo.size > 6000) clipMemo.delete(clipMemo.keys().next().value); return r;
}
const stem = w => sk(w).replace(/(ing|ed|er|es|s|y|ie|e)$/, '').slice(0, 5), related = (a, b) => a === b || stem(a) === stem(b) || a.includes(b) || b.includes(a);
const biz = x => x.kind === 'L' ? x.role !== 'tone' : x.jobs.includes('t') || x.jobs.includes('s');
                                                                             
function meet(h, t, k) {
  const right = t.piece.slice(k);
  if (h.whole && h.silentE && (k > 0 || VOW.test(right[0]))) return k > 0 && /^e/.test(t.piece) ? '' : k > 0 ? 'overlap' : '';                                                 
  if (h.mono && !(h.dropE && /^[eiy]/.test(right)) && !(h.whole)) return ''; if (t.mono && !t.whole) return '';
  if (k === 0) { if (h.openV && t.vowel) return ''; if (!t.vowel) return t.onset || t.whole ? (h.sylEnd || !h.openV ? 'clean' : 'open') : 'loose'; return (t.whole || t.syl >= 2 || t.piece.length >= 4) ? 'swap' : ''; }
                                                                                                                        
  const sharedVowel = /[aeiou]/.test(t.piece.slice(0, k)); if (sharedVowel && k === 1 && !(h.sound && h.sound === t.sound)) return ''; if (sharedVowel && k > 1 && h.sound && t.sound && h.sound !== t.sound && !/^(AH|IH|ER)$/.test(h.sound) && !/^(AH|IH|ER)$/.test(t.sound)) return 'shifted';
  return k >= 2 ? 'overlap' : 'touch';
}
                                                
export function c8MeltV1(a, b, {lex, data, max = C8_POLICY.form.max, loose = false, only = ''}) {
  const A = c8ClipsV1(a.term, {lex, data}), B = c8ClipsV1(b.term, {lex, data}), best = new Map(), CL = data.map8.clips || {}, lh = CL[a.term]?.[0] || [], lt = CL[b.term]?.[1] || [];
  const put = (h, t) => { let k = 0; for (let n = Math.min(4, h.piece.length - 1, t.piece.length - 1); n >= 1; n--) if (h.piece.slice(-n) === t.piece.slice(0, n)) { k = n; break; }
    const s = h.piece + t.piece.slice(k); if (s.length > max || s.length < 4 || s === a.term || s === b.term) return; if (!loose && A.syl < 2 && a.term.at(-1) === b.term[0] && s === a.term + b.term.slice(1)) return; if (h.whole && t.whole && (k === 0 || (k === 1 && !loose && (A.syl < 2 || VOW.test(t.piece[0]))))) return;                                                                                                                                                                                 
    const how = meet(h, t, k); const kh = h.whole || lh.includes(h.piece) || h.piece === only, kt = t.whole || (!t.start && lt.includes(t.piece)), lexed = (kh && kt && !(h.whole && t.whole)); if (!loose && lexed) { if (!how || how === 'shifted' || h.piece.length - k < 2 || t.piece.length - k < 2 || t.piece.length < 3 || (h.whole && !h.sylEnd)) return; } else if (!loose) { if (!how || t.suffix || !h.stress || !t.stress || h.piece.length < 3 || t.piece.length < 3 || h.rec < .3 || t.rec < .3) return; if (h.piece.length - k < 2 || t.piece.length - k < 2) return;
                                                                                                                                         
      const hs = h.piece.length / a.term.length, ts = t.piece.length / b.term.length; if (!h.whole && t.whole && (hs < .4 || h.rec < .36 || B.syl > 2)) return; if (h.whole && !t.whole && (t.rec < .45 || !(t.syl >= 2 || ts >= .6))) return;
      if (!h.whole && !t.whole && (Math.min(h.rec, t.rec) < .45 || hs + ts < 1.05 || !(k >= 1 || (h.sylEnd && t.onset)))) return; }
    const c = {op: h.whole && t.whole ? 'overlap_whole' : 'blend_head_tail', surface: s, a, b, overlap: k, how, h, t, lexed, lexh: kh && !h.whole, lext: kt && !t.whole, frame: [A.syl, B.syl], parts: [{src: a.term, piece: h.piece, whole: h.whole, position: 'head'}, {src: b.term, piece: t.piece, whole: t.whole, position: t.start ? 'head' : 'tail'}]};
    const o = best.get(s), q = h.rec + t.rec + .3 * k + (lexed ? 2 : 0); if (!o || q > o.q) best.set(s, {c, q}); };
  for (const h of A.heads) { if (only && h.piece !== only) continue; for (const t of B.tails) if (!only || t.whole) put(h, t); if (only) continue; for (const t of B.starts) put(h, t); }
                                                                                          
  if (loose && A.onset && A.onset.length < a.term.length) for (const t of B.tails) if (t.nucleus && !t.whole) { const s = A.onset + t.piece; if (s.length >= 4 && s !== a.term && s !== b.term && !best.has(s)) best.set(s, {c: {op: 'blend_head_tail', surface: s, a, b, overlap: 0, how: 'onset', h: {piece: A.onset, whole: false, rec: .2}, t, frame: [A.syl, B.syl], parts: [{src: a.term, piece: A.onset, whole: false, position: 'head'}, {src: b.term, piece: t.piece, whole: false, position: 'tail'}]}, q: 0}); }
  return [...best.values()].map(x => x.c);
}
                                                                            
export function c8CoinV1(name, a, b, {data}) {
  let i = 0; while (i < a.length && i < name.length && a[i] === name[i]) i++; const left = name.length - i, part = (src, piece, position) => ({src, piece, whole: piece === src, position});
  if (!b) return i >= 3 ? {op: 'brand_suffix', surface: name, ending: name.slice(i), overlap: 0, parts: [part(a, a.slice(0, i), 'head')]} : null;
  let j = 0; while (j < b.length && j < name.length && b.at(-1 - j) === name.at(-1 - j)) j++; let start = false, k = j;
  if (k < left) { const rest = name.slice(i); if (b.startsWith(rest)) { start = true; k = left; } else return null; }
  k = Math.min(k, name.length - 1); const hp = name.slice(0, i), tp = start ? name.slice(i) : name.slice(name.length - k); if (hp.length < 2 || tp.length < 2) return null;
  const rec = (src, piece, position) => piece === src ? 1 : c7RecogniseV1({src, piece, position, whole: false}, data);
  return {op: hp === a && tp === b ? 'overlap_whole' : 'blend_head_tail', surface: name, overlap: Math.max(0, i + tp.length - name.length), how: 'overlap', h: {piece: hp, whole: hp === a, rec: rec(a, hp, 'head')}, t: {piece: tp, whole: tp === b, start, full: true, rec: rec(b, tp, 'tail')}, frame: [1, 1], parts: [part(a, hp, 'head'), {...part(b, tp, start ? 'head' : 'tail')}]};
}
export const C8_ENDINGS = Object.freeze({crisp: ['ly', 'io', 'ify', 'wise', 'iq', 'ora'], warm: ['ery', 'ella', 'ly', 'ora', 'ina'], calm: ['ora', 'ia', 'elle', 'ly', 'ena'], bold: ['ix', 'ex', 'io', 'ium', 'on'], grave: ['a', 'an', 'ia', 'ora'], playful: ['oo', 'ie', 'y', 'eroo', 'ly'], elegant: ['elle', 'ora', 'ette', 'ina', 'ique']});
const ROOT_END = {crisp: ['a', 'io', 'ix', 'ora', 'eo', 'um', 'is', 'iva', 'ent'], warm: ['a', 'ella', 'ora', 'ano', 'ina', 'etta', 'io', 'eva'], calm: ['a', 'ia', 'ora', 'ena', 'ea', 'elle', 'une', 'ora'], bold: ['a', 'ix', 'on', 'or', 'ex', 'ium', 'ano', 'ero'], grave: ['a', 'an', 'ora', 'ent', 'us', 'ia', 'um'], playful: ['o', 'oo', 'ino', 'ita', 'io', 'ella'], elegant: ['a', 'ora', 'elle', 'ine', 'ina', 'era', 'ia']};

                                                                                 
const ENDING_SHARE = {wise: .2, ify: .3, io: .4, ly: .6}, endingOn = (e, key) => hash01(`${key}|ending|${e}`) <= (ENDING_SHARE[e] ?? .6);
export function c8FormV1({users, ideas = [], phrases = [], roots = [], coins = [], tone = 'crisp', fields = [], openWord = new Map(), lex, data, key = '', loose = false}) {
  const U = users.map(u => ({...u, kind: 'L', jobs: u.role === 'tone' ? ['q'] : ['t'], fit: Math.min(1, u.weight || 1), senses: []})), out = [], P = C8_POLICY.form, push = c => { if (!data.no8.has(c.surface) && c.surface.length >= P.min && c.surface.length <= P.max + (c.op === 'idea_pair' ? 1 : 0)) out.push(c); };
                                                                      
  const M = [...U, ...ideas.slice(0, Math.max(8, P.melt_sources - U.length))];
  for (const a of M) for (const b of M) { if (a === b || related(a.term, b.term) || (!biz(a) && !biz(b)) || a.of === b.term || b.of === a.term || (a.of && a.of === b.of)) continue; for (const c of c8MeltV1(a, b, {lex, data, loose})) push(c); }
                                                                                     
  const fs8 = fields.filter(x => x[0] !== 'gen').slice(0, 3), top = fs8[0]?.[1] || 1, headsNow = Object.entries(data.map8.heads).map(([h, hf]) => { const f = fs8.find(x => hf.includes(x[0]) && x[1] >= .45 * top); return f && hash01(`${key}|head|${h}`) <= .3 ? {term: h, kind: 'I', jobs: ['h'], from: '', froms: [], senses: [], fields: [f[0]], fit: .75 * Math.min(1, f[1] / top), value: 1, head: true, via: 'building_word'} : null; }).filter(Boolean);
  for (const a of M.filter(biz)) if (a.term.length >= 5 && (a.kind === 'L' || a.fit >= .7)) for (const h of headsNow) if (!related(a.term, h.term)) for (const c of c8MeltV1(a, {...h, from: a.kind === 'L' ? a.term : a.from, froms: a.kind === 'L' ? [a.term] : a.froms}, {lex, data, loose})) push({...c, onHead: true});
                                                                                                               
  const short = [...U.filter(biz), ...ideas.filter(x => x.jobs.includes('t') || x.jobs.includes('s')).slice(0, 26), ...headsNow].filter(x => x.term.length >= 3 && x.term.length <= 7 && !/(ing|ed|ly)$/.test(x.term));
  for (const [f, fw] of fs8) if (fw >= .4 * top) for (const [piece, w] of data.map8.openings?.[f] || []) { const by = openWord.get(f); if (!by || U.some(u => u.term === w) || hash01(`${key}|opening|${piece}`) > .4) continue; const o = {term: w, kind: 'I', jobs: ['t'], from: by, froms: [by], senses: [], fields: [f], fit: .8 * Math.min(1, fw / top), value: 1, wide: 2, via: 'field_opening', opening: true}; for (const b of short) if (!related(w, b.term) && !b.term.startsWith(piece)) for (const c of c8MeltV1(o, b, {lex, data, loose, only: piece})) push({...c, fieldOpening: true, onHead: !!b.head}); }
                     
  const pair = (x, y, pattern) => { const A = x.term, B = y.term; if (related(A, B) || A.at(-1) === B[0] || A.length + B.length > P.max || A.length + B.length < 6 || A.length > 7 || B.length > 7) return; push({op: 'idea_pair', surface: A + B, a: x, b: y, overlap: 0, pattern, parts: [{src: A, piece: A, whole: true, position: 'head'}, {src: B, piece: B, whole: true, position: 'tail'}]}); };
  const T = [...U.filter(biz), ...ideas.filter(biz)].slice(0, 40), Q = [...U.filter(u => u.role === 'tone'), ...ideas.filter(x => x.jobs.includes('q'))].slice(0, 26), share = (x, y) => x.kind === 'L' || y.kind === 'L' || x.senses.some(s => y.senses.includes(s));
  const things = T.filter(x => x.kind === 'L' ? !/(ing|ed|ly)$/.test(x.term) : x.jobs.includes('t'));
  for (const q of Q) for (const t of things) if (!/(ing|er|est)$/.test(q.term)) pair(q, t, share(q, t) ? 'quality_thing' : 'quality_thing_far');
  for (const H of headsNow) for (const t of things) if (t.kind === 'L' || t.fields.includes(H.fields[0])) pair(t, {...H, from: t.kind === 'L' ? t.term : t.from, froms: t.kind === 'L' ? [t.term] : t.froms}, 'thing_place');
  for (let i = 0; i < things.length; i++) for (let j = 0; j < things.length; j++) { const x = things[i], y = things[j]; if (i === j) continue; if (x.kind === 'I' && y.kind === 'I' && x.from === y.from) continue; if (x.kind === 'I' && y.kind === 'I' && Math.min(x.fit, y.fit) < .5) continue; pair(x, y, 'two_things'); }
  for (const p of phrases) { const [x, y] = p.words, s = x + y; if (s.length > P.max + 1 || x.at(-1) === y[0] && s.length > 10) continue; const mk = w => ({term: w, kind: 'I', jobs: ['s'], from: p.from, froms: [p.from], senses: [p.sense], fields: [p.field], fit: p.fit, value: 1, via: 'idea_map'}); push({op: 'idea_pair', surface: s, a: mk(x), b: mk(y), overlap: 0, best: p.best, poor: p.poor, job: p.job, pattern: 'phrase', parts: [{src: x, piece: x, whole: true, position: 'head'}, {src: y, piece: y, whole: true, position: 'tail'}]}); }
                                       
  for (const m of coins) { const mk = w => { const u = U.find(x => x.term === w); return u || {term: w, kind: 'I', jobs: ['t', 's'], from: m.from, froms: [m.from], senses: [m.sense], fields: [m.field], fit: m.fit, value: 1, wide: 1, via: 'idea_map'}; }, c = c8CoinV1(m.name, m.a, m.b, {data}); if (c && (!c.ending || endingOn(c.ending.replace(/^i?fy$/, 'ify'), key))) push({...c, a: mk(m.a), b: m.b ? mk(m.b) : null, best: m.best, weak: m.weak, job: m.job, screened: true}); }
                  
  for (const x of ideas) if (x.term.length >= 4 && x.term.length <= 10 && (x.jobs.includes('s') || (x.jobs.includes('t') && x.fit >= .8 && x.wide <= 2))) push({op: 'idea_word', surface: x.term, a: x, b: null, overlap: 0, stands: x.jobs.includes('s'), best: x.best, poor: x.poor, job: x.job, parts: [{src: x.term, piece: x.term, whole: true, position: 'head'}]});
                                                                       
  for (const x of [...ideas.filter(i => i.jobs.includes('s') || i.jobs.includes('t')), ...U.filter(biz)]) { const w = x.term; if (w.length < 4 || w.length > 9) continue; const v = []; if (/[bcdgkmnpt]er$/.test(w)) v.push(w.slice(0, -2) + 'r'); if (/[^aeiou]y$/.test(w)) v.push(w.slice(0, -1) + 'i'); if (/^c[aoulr]/.test(w)) v.push('k' + w.slice(1)); if (/cks$/.test(w)) v.push(w.slice(0, -3) + 'x'); if (/ight$/.test(w)) v.push(w.slice(0, -4) + 'ite'); if (/[^aeiou]le$/.test(w)) v.push(w.slice(0, -2) + 'l'); if (/[aeiou][^aeiou]$/.test(w) && w.length >= 5 && !/[wxyrh]$/.test(w)) v.push(w + 'o', w + 'a'); if (/ence$|ance$/.test(w)) v.push(w.slice(0, -2) + 'za');
    for (const y of v) if (y.length >= 4 && y.length <= 9) push({op: 'twist', surface: y, a: x, b: null, overlap: 0, change: w.length > y.length ? 'dropped' : y[0] !== w[0] ? 'k' : y.length > w.length ? 'added' : 'swapped', parts: [{src: w, piece: y, whole: true, position: 'head'}]}); }
                                                                
  const join = (st, e) => { if (VOW.test(st.at(-1)) && VOW.test(e[0])) { if (!/[ey]$/.test(st)) return ''; st = st.slice(0, -1); } if (st.at(-1) === e[0] || st.length < 2) return ''; return st + e; };
  for (const x of [...U.filter(u => biz(u)), ...ideas.filter(i => i.jobs.includes('s') || i.jobs.includes('t'))].slice(0, 24)) { const A = x.term; if (A.length > 8 || /(ing|ly|er|ed)$/.test(A)) continue; for (const e of C8_ENDINGS[tone] || C8_ENDINGS.crisp) { if (!endingOn(e, key)) continue; const s = join(A, e); if (s && s.length <= 9 && s !== A) push({op: 'brand_suffix', surface: s, a: x, b: null, ending: e, overlap: 0, parts: [{src: A, piece: s.slice(0, s.length - e.length), whole: true, position: 'head'}]}); } }
  const seen = new Set(), R = roots.filter(r => !seen.has(r.root) && seen.add(r.root)).map(r => ({term: r.root, kind: 'I', jobs: ['r'], root: {meaning: r.meaning, origin: r.origin}, from: r.from, froms: [r.from], senses: [], fields: [r.field], fit: r.fit, value: 1, via: 'root'}));
  for (const r of R) { for (const e of ROOT_END[tone] || ROOT_END.crisp) { const s = join(r.term, e); if (s && s.length >= 4 && s.length <= 8) push({op: 'root_word', surface: s, a: r, b: null, ending: e, overlap: 0, parts: [{src: r.term, piece: r.term, whole: true, position: 'head'}]}); }
    for (const q of R) if (q !== r && q.from !== r.from) for (const link of ['', 'i', 'a', 'o']) for (const e of ['', 'a', 'o', 'is']) { if (link && VOW.test(r.term.at(-1))) continue; if (!link && r.term.at(-1) === q.term[0]) continue; if (e && VOW.test(q.term.at(-1))) continue; const s = r.term + link + q.term + e; if (s.length >= 6 && s.length <= 9) push({op: 'root_word', surface: s, a: r, b: q, ending: e, overlap: 0, parts: [{src: r.term, piece: r.term, whole: true, position: 'head'}, {src: q.term, piece: q.term, whole: true, position: 'tail'}]}); } }
  return out;
}
export const c8MechV1 = op => ({brand_suffix: 'forms', idea_pair: 'pair', idea_word: 'idea', root_word: 'root', twist: 'twist'})[op] || 'blends';

                                             
                                                                                                                        
export function c8SplitV1(s, {data, isWord}) {
  const cuts = []; for (let i = 2; i <= s.length - 2; i++) { const x = s.slice(0, i), y = s.slice(i); if (!isWord(x) || !isWord(y)) continue; const zx = data.zipf(x), zy = data.zipf(y); if ((x.length <= 3 && zx < 400) || (y.length <= 3 && zy < 400) || Math.min(zx, zy) < 200) continue; cuts.push({at: i, words: [x, y], z: zx + zy + 25 * Math.min(x.length, y.length)}); }
  return cuts.sort((a, b) => b.z - a.z);
}
const CLUSTER = /[bcdfghjklmnpqrstvwxz]{4,}|[aeiou]{3,}|(.)\1\1/;
                                                                                                                                              
export function c8FeaturesV1(c, {lex, data, isWord}) {
  const s = c.surface, n = s.length, kind = c8MechV1(c.op), src = [c.a, c.b].filter(Boolean), fits = src.map(x => x.fit ?? .7), f = {bias: 1, best: c.best || 0, screened: +!!c.screened, weak: +!!c.weak, poor: +!!c.poor, unread: +!c.screened, unread_ideas: +(!c.screened && !src.some(x => x.kind === 'L'))}, cut = c.parts[0].piece.length, users = src.filter(y => y.kind === 'L').length;
  const nat = spellingNaturalnessV1(lex, s).score, syl = kind === 'pair' ? c.parts.reduce((a, p) => a + syllableCountV1(lex, p.src), 0) : syllableCountV1(lex, s);
  f.fit = src.length ? fits.reduce((a, x) => a + x, 0) / src.length : .7; f.fitmin = Math.min(...fits); f.user = +(users > 0); f.user2 = +(users > 1); f.wide = Math.log2(Math.max(...src.map(x => x.head ? 1 : x.wide || 1))); f.known = Math.min(...src.map(x => x.value ?? 1));
  f.syl1 = +(syl === 1); f.syl3 = +(syl === 3); f.syl4 = +(syl === 4); f.syl5 = +(syl > 4); f.long = Math.max(0, n - 8); f.short = +(n < 5); f.nat = nat; f.cluster = +CLUSTER.test(s); let read = '';
  for (const x of src) for (const j of ['t', 'q', 'a', 's']) if (x.jobs?.includes(j)) f['job_' + j] = 1;
  if (kind === 'pair') { const splits = c8SplitV1(s, {data, isWord}), mine = splits.find(y => y.at === cut), other = splits.find(y => y.at !== cut), seam = s.slice(cut - 1, cut + 1); f.amb = other ? clamp(.5 + (other.z - (mine?.z || 300)) / 200) : 0; if (f.amb > .5) read = other.words.join('+');
    f['p_' + c.pattern] = 1; f.made = +(c.pattern !== 'phrase'); f.own_two = +(users > 1); f.digraph = +/^(sh|th|ph|ch|gh)$/.test(seam); f.seam3 = +/[^aeiouy]{4}/.test(s.slice(Math.max(0, cut - 3), cut + 3)); f.vv = +/[aeiou]{2}/.test(seam); f.allit = +(c.a.term[0] === c.b.term[0]); const [, , vb, jb] = data.F[c.b.term] || [0, 70, 15, 15]; f.last_not_noun = Math.min(1, (vb + jb) / 100); f.even = +(syllableCountV1(lex, c.a.term) === 1 && syllableCountV1(lex, c.b.term) === 1); }
  else if (kind === 'blends') { const {h, t} = c, longest = Math.max(...c.frame), splits = c8SplitV1(s, {data, isWord}), mis = splits.length && !splits[0].words.every(w => src.some(y => y.term.startsWith(w) || y.term.endsWith(w))); f.mis = +!!mis; if (mis) read = splits[0].words.join('+');
    f.recmin = Math.min(h.rec, t.rec); f.recmax = Math.max(h.rec, t.rec); f['j_' + (c.how || 'loose')] = 1; f.ov3 = +(c.overlap >= 3); f.hwhole = +h.whole; f.twhole = +t.whole; f.both = +(h.whole && t.whole); f.start = +!!t.start; f.frame = +(syl === longest); f.longer = Math.max(0, syl - longest); f.main = +(t.full !== false); f.hshare = h.piece.length / c.a.term.length; f.tshare = t.piece.length / c.b.term.length; f.own = Math.min(3, h.piece.length - c.overlap, t.piece.length - c.overlap); f.onhead = +!!c.onHead; f.lexed = +!!c.lexed; f.fopen = +!!c.fieldOpening; f.lexh = +!!c.lexh; f.lext = +!!c.lext; f.lexboth = +!!(c.lexh && c.lext); f.lexW = +!!(c.lexed && (h.whole || t.whole)); f['w_' + (h.whole ? 'W' : 'c') + (t.whole ? 'W' : 'c')] = 1; f.tsyl = t.syl || 1; f.hsylN = c.frame[0]; f.hopen = +!!h.openV; f.hsyl = +!!h.sylEnd; f.tcommon = +(!t.whole && data.zipf(t.piece) >= 330); f.hcommon = +(!h.whole && data.zipf(h.piece) >= 330); }
  else if (kind === 'idea') { f.stands = +!!c.stands; f.common = +(data.zipf(s) > 460); f.rare = +(data.zipf(s) < 270); const [, no] = data.F[s] || [0, 70]; f.noun = no / 100; }
  else if (kind === 'twist') { f['c_' + c.change] = 1; f.stands = +!!c.a.jobs?.includes('s'); f.common = +(data.zipf(c.a.term) > 460); }
  else if (kind === 'forms') { f['e_' + c.ending] = 1; f.vowelend = +VOW.test(s.at(-1)); }
  else if (kind === 'root') { f['r_' + c.ending] = 1; f.two = +!!c.b; f.vowelend = +VOW.test(s.at(-1)); f.rlen = c.a.term.length; }
  return {kind, f, syl, read};
}
                                                                                                                                                  
                                                                                        
export const C8_WEIGHTS = {
  pair: {bias: 0.374, allit: 0.017, cluster: 0.066, digraph: -0.074, even: -0.005, fit: 0.257, fitmin: -0.087, job_a: 0.016, job_q: 0.02, job_s: 0.097, job_t: -0.038, known: 0.018, last_not_noun: 0.033, long: -0.014, nat: 0.044, p_phrase: 0.038, p_quality_thing: 0.019, p_quality_thing_far: 0.014, p_thing_place: 0.004, p_two_things: -0.068, seam3: -0.071, syl3: 0.015, syl4: -0.05, user2: 0.034, wide: -0.012, syl5: -0.2, amb: -0.1, vv: -0.05, best: 0.14, made: -0.13, own_two: -0.12, poor: -0.16},
  blends: {bias: -0.027, both: -0.022, cluster: -0.12, fit: 0.161, fitmin: 0.005, fopen: -0.037, frame: -0.009, hcommon: 0.024, hopen: 0.033, hshare: 0.03, hsyl: 0.006, hsylN: -0.014, hwhole: 0.057, j_clean: -0.014, j_loose: 0.077, j_open: -0.041, j_overlap: 0.031, j_shifted: 0.114, j_swap: -0.029, j_touch: 0.052, job_a: 0.033, job_q: 0.005, job_s: 0.02, job_t: 0.012, lexW: 0.095, lexed: 0.045, lexh: 0.016, lext: -0.096, long: -0.015, longer: -0.026, main: 0.004, nat: 0.045, onhead: 0.019, ov3: 0.148, own: 0.008, recmax: 0.012, recmin: 0.009, start: -0.039, syl3: 0.039, syl4: 0.061, tcommon: 0.069, tshare: -0.092, tsyl: 0.004, twhole: 0.077, user: 0.045, user2: 0.056, w_WW: 0.112, w_Wc: 0.045, w_cW: 0.063, w_cc: 0.042, wide: 0.004, mis: -0.12, syl5: -0.2, syl1: -0.08, screened: 0.36, best: 0.22, unread: -0.05, unread_ideas: -0.12},
  twist: {bias: -0.185, c_added: -0.045, c_dropped: -0.006, c_k: 0.054, c_swapped: 0.064, common: -0.077, fit: 0.165, fitmin: 0.165, job_s: 0.026, job_t: -0.016, long: -0.093, nat: 0.054, short: -0.006, stands: 0.026, syl1: -0.012, syl3: 0.016, syl4: 0.005, user: 0.026, wide: 0.006},
  idea: {bias: 0.313, cluster: 0.068, common: -0.038, fit: 0.206, fitmin: 0.206, job_a: 0.058, job_s: 0.085, job_t: 0.005, known: -0.244, long: -0.034, noun: 0.013, rare: -0.026, short: 0.026, stands: 0.085, syl1: 0.009, syl3: -0.01, wide: -0.033, best: 0.14, poor: -0.16},
  forms: {bias: 0.028, e_a: 0.124, e_an: -0.093, e_ella: -0.03, e_elle: 0.076, e_ena: -0.028, e_eroo: 0.218, e_ery: 0.069, e_ex: 0.047, e_ia: 0.058, e_ie: 0.063, e_ify: 0.139, e_ina: -0.008, e_io: -0.08, e_iq: 0.058, e_ique: -0.011, e_ium: -0.007, e_ix: 0.061, e_ly: 0.097, e_on: -0.045, e_oo: 0.068, e_ora: -0.1, e_wise: 0.248, fit: 0.115, fitmin: 0.115, job_a: 0.076, job_s: 0.113, job_t: 0.017, known: 0.008, long: -0.013, nat: 0.077, syl3: 0.005, syl4: -0.06, user: 0.046, vowelend: -0.015, wide: -0.022, screened: 0.28, best: 0.22, unread: -0.02, unread_ideas: -0.06},
  root: {bias: 0.076, fit: 0.487, fitmin: -0.35, long: -0.004, nat: 0.109, r_: 0.042, r_a: -0.034, r_ano: -0.056, r_ella: 0.112, r_ent: -0.039, r_io: -0.063, r_is: 0.028, r_ix: 0.066, r_o: -0.022, r_ora: 0.039, rlen: 0.006, short: 0.099, syl3: -0.041, syl4: -0.062, two: -0.073, vowelend: 0.094, syl5: -0.15, cluster: -0.1}};
export function c8ScoreV1(c, ctx) { const {kind, f, syl, read} = c8FeaturesV1(c, ctx), W = ctx.weights?.[kind] || C8_WEIGHTS[kind] || {}; let x = 0; for (const k in f) x += (W[k] || 0) * f[k]; return {score: x, f, sig: {kind, syl, why: read ? ['split:' + read] : []}}; }
                                                                                                    
export function c8HiddenBadV1(c, isBad) { const s = c.surface, cut = c.b ? c.parts[0].piece.length : 0; for (let i = 0; i < s.length - 2; i++) for (let j = i + 3; j <= s.length; j++) { const x = s.slice(i, j); if (x === s || c.parts.some(p => p.src.includes(x))) continue; if (c.b && !(i < cut && j > cut - c.overlap)) continue; if ((x.length >= 4 || i === 0 || j === s.length) && isBad(x)) return x; } return ''; }
export const c8RootsV1 = c => new Set([c.a, c.b].filter(Boolean).flatMap(x => x.kind === 'L' ? [x.term] : x.froms));
                                                                                                                                        
const turnCost = (h, [share, cost]) => h <= share ? 0 : cost * (.6 + .6 * h);
export const c8OpenWordsV1 = cands => new Set(cands.map(c => c8RootsV1(c)).filter(r => r.size === 1).map(r => [...r][0])).size;
export function c8JudgeV1(c, base, {briefWords, openWords = 2, key, core = null, turn = [C8_POLICY.one_meaning_share, C8_POLICY.one_meaning_cost]}) {
  const one = c8RootsV1(c).size < 2, general = briefWords >= 2 && one, B = C8_POLICY.board, small = .06 * (hash01(`${key}|name|${c.surface}`) - .5), side = !!core && ![...c8RootsV1(c)].some(r => core.has(r)) && (core.size > 1 ? 1 : 2)                                                                                     ; let x = base.score - (side === 1 ? C8_POLICY.side_cost : side ? .04 : 0);
                                                                                                                                                  
  if (one && openWords > 1 && !c.fieldOpening) { const h = hash01(`${key}|share|${c.surface}`); const t = turnCost(h, c.job ? [C8_POLICY.job_share, turn[1]] : c.screened ? [C8_POLICY.coin_share, turn[1]] : turn); if (t) x = Math.max(Math.min(x - t, B.wait_cap - .1 * h), Math.min(x, x >= B.extra_floor + .08 ? B.extra_floor + .08 * (1 - h) : x >= B.extra_floor ? B.floor + .05 * (1 - h) : B.floor - .001)); }
  return {...c, general, side, root: one ? [...c8RootsV1(c)][0] || '' : '', score: +(x + (x < B.extra_floor + .08 && base.score >= B.extra_floor ? 0 : small)).toFixed(6), sig: {...base.sig, why: [...base.sig.why, ...(general ? ['one_root'] : [])]}}; }

                                                                                                                         
export function c8PoolV1(cands, n, perSource) {
  const by = new Map(); for (const c of [...cands].sort((a, b) => b.score - a.score || a.surface.localeCompare(b.surface))) { const k = c8MechV1(c.op); if (!by.has(k)) by.set(k, []); by.get(k).push(c); }
  const share = {blends: .40, pair: .26, idea: .10, forms: .08, root: .12, twist: .04}, out = [], seen = new Set(); for (const [k, xs] of by) { const use = new Map(), pairs = new Map(); let m = 0; for (const x of xs) { if (m >= n * (share[k] || .1)) break; if (seen.has(x.surface)) continue; const ks = [x.a.term, x.b?.term].filter(Boolean), pk = [...ks].sort().join('+'); if (ks.some(t => (use.get(t) || 0) >= perSource) || (pairs.get(pk) || 0) >= 2) continue; seen.add(x.surface); pairs.set(pk, (pairs.get(pk) || 0) + 1); ks.forEach(t => use.set(t, (use.get(t) || 0) + 1)); out.push(x); m++; } }
  return out.sort((a, b) => b.score - a.score || a.surface.localeCompare(b.surface));
}

                                     
export function c8SelectV1(rows, {focus = false, sound = () => []} = {}) {
  const B = C8_POLICY.board, xs = [...rows].sort((a, b) => b.score - a.score || a.key.localeCompare(b.key)), shown = [], reasons = new Map(), cnt = f => shown.filter(f).length;
  const blocked = (x, relax) => {
    for (const y of shown) if (y.key === x.key || levenshteinV1(y.key, x.key, 1) <= 1 || (Math.min(y.key.length, x.key.length) >= 4 && (y.key.startsWith(x.key) || x.key.startsWith(y.key))) || (x.key.length > 5 && y.key.slice(0, 5) === x.key.slice(0, 5))) return `too_similar_to_shown:${y.key}`;
    if (x.sources.length === 2 && shown.some(y => y.sources.length === 2 && x.sources.every(s => y.sources.some(z => z.term === s.term)))) return 'same_two_words_already_shown';
    if (focus) return '';
    if (relax < 3 && x.general && (x.draw ?? 0) >= B.general_share) return 'would_suit_any_brief_with_this_word';
    if (cnt(y => y.key.slice(0, 3) === x.key.slice(0, 3)) >= B.per_start) return `same_opening_as_two_shown:${x.key.slice(0, 3)}`;
    if (x.general && relax < 2 && cnt(y => y.general && y.root === x.root) >= B.per_root) return `enough_names_from_this_word:${x.root}`;
    for (const s of x.sources) if (cnt(y => y.sources.some(z => z.term === s.term)) >= (s.kind === 'L' ? B.per_user_word : s.head || s.opening ? 1 : B.per_idea_word) + (relax > 1 ? 1 : 0)) return `word_already_used:${s.term}`;
    if (cnt(y => y.mech === x.mech) >= (B.caps[x.mech] ?? 2) + (relax > 2 && x.mech !== 'pair' ? 2 : relax > 1 && (x.mech === 'blends' || x.mech === 'idea') ? 1 : 0)) return `enough_of_this_kind:${x.mech}`;
    if (x.side && cnt(y => y.side) >= (x.side > 1 ? B.side_one_core : B.side) + (relax > 1 ? 1 : 0)) return 'enough_names_from_time_place_or_customers';
    if (x.ending && cnt(y => y.mech === x.mech && y.ending === x.ending)) return `ending_already_used:${x.ending}`;
    return ''; };
                                                                                                                                   
  const typedBlend = x => x.mech === 'blends' && x.sources.length === 2 && x.sources.every(s => s.idea) && x.score >= B.typed_blend_floor;
  if (!focus) { const x = xs.find(typedBlend); if (x) shown.push(x); }
                                                                
  if (!focus) for (const id of [...new Set(xs.flatMap(x => x.sources.filter(s => s.idea).map(s => s.term)))].slice(0, 4)) for (const x of xs) { if (cnt(y => y.sources.some(s => s.term === id)) >= 2) break; if (!shown.includes(x) && x.score >= B.floor && x.sources.some(s => s.term === id) && !blocked(x, 0)) shown.push(x); }
                                                                                                                  
  if (!focus) for (const id of new Set(xs.flatMap(x => x.sources.filter(s => s.idea).map(s => s.term)))) { if (shown.some(y => y.sources.some(s => s.term === id))) continue; const x = xs.find(x => x.score >= B.idea_floor && x.sources.some(s => s.term === id) && !blocked(x, 0)); if (x) shown.push(x); }
  for (const relax of [0, 1, 2, 3]) for (const x of xs) { if (shown.length >= B.target) break; if (shown.includes(x) || x.score < (shown.length >= B.min ? B.extra_floor : B.floor)) continue; if (relax > 2 && shown.length >= B.min) break; if (!blocked(x, relax)) shown.push(x); }
  let soundUsed = 0; if (shown.length < B.min) for (const x of sound()) { if (soundUsed >= B.sound || shown.length >= B.target) break; if (!blocked(x, 3)) { shown.push(x); soundUsed++; } }
  const board = [...shown.filter(x => x.mech !== 'sound').sort((a, b) => b.score - a.score || a.key.localeCompare(b.key)), ...shown.filter(x => x.mech === 'sound')];
                                                                                                                               
  if (!focus) for (let i = 1; i < 3 && i < board.length; i++) { const had = new Set(board.slice(0, i).map(x => x.mech)); if (!had.has(board[i].mech)) continue; const j = board.findIndex((x, k) => k > i && !had.has(x.mech) && x.mech !== 'sound' && x.score >= B.lead_floor); if (j > 0) board.splice(i, 0, board.splice(j, 1)[0]); }
  if (!focus) { const j = board.findIndex(typedBlend); if (j > 2) board.splice(2, 0, board.splice(j, 1)[0]); }
  for (const x of xs) if (!shown.includes(x)) reasons.set(x.key, x.score < B.floor ? `below_quality_floor:${B.floor}` : blocked(x, 2) || blocked(x, 0) || (x.score < B.extra_floor ? 'board_has_ten_better_names' : 'board_full_of_better_names'));
  return {board, reasons, sound_used: soundUsed};
}
