                                                                                                                                      
                                                                                                                                
                                                                                                                                  
                                                                                                                              
                                                                                                                                 
                                                                                                                                 
                                                                                                                                    
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const ORDER_REL = 'data/generic/NQR31_OEWN_SENSE_ORDER_V1.json.gz', ORDER_MANIFEST_REL = 'data/generic/NQR31_OEWN_SENSE_ORDER_V1.manifest.json';
const V1_MANIFEST_REL = 'data/generic/oewn/OEWN_2025_GRAPH_V1.manifest.json', SYNSETS = 'OEWN_2025_SYNSETS_V1.jsonl.gz';
                                                                                                             
const STOP = new Set(['a','an','the','this','that','these','those','my','our','your','their','and','or','but','for','to','from','with','without','of','in','on','at','by','as','is','are','was','were','be','been','being','do','does','did','can','could','would','should','may','might','must','will','have','has','had','them','they','we','us','it','its','who','whom','whose','which','what','where','when','how','between','into','than','not','such','etc','very','more','most','some','any','all','each','also','either','both',
  'software','tool','app','application','business','product','brand','service','engine','generator','system','platform','company',
  'act','acts','process','something','someone','somebody','especially','usually','often','used','use','one','other','another','way','ways','manner','particular','certain','kind','type','state','quality','thing','things','person','people','make','made','making','give','given','having']);
const CONCRETE_LEXFILES = new Set(['noun.artifact','noun.object','noun.body','noun.plant','noun.animal','noun.substance','noun.food','noun.group','noun.location','noun.person']);
const MERONYMY = new Set(['mero_part','holo_part','mero_member','holo_member','mero_substance','holo_substance']);
const FAMILY_RELS = new Set(['hypernym','hyponym','similar','also']);
export const NQR31_SDC_POLICY = Object.freeze({id: 'NQR31_SENSE_CONSISTENCY_V1', switch: 'cfg.nqr31_components.sense', generic_act_hypernym_rule: true, family_max_hops: 2, family_min_shared_words: 2, other_gloss_min_shared_words: 2,
  exempt_authorities: ['owned_function_association', 'nqr2_owned_association', 'nqr3_owned_association'], scores_changed: false});

const nk = x => String(x || '').toLowerCase().replace(/&apos;/g, "'").replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const kk = x => nk(x).replace(/ /g, '');
function variants(w) { const x = kk(w), o = new Set([x]); if (x.endsWith('ies') && x.length > 4) o.add(x.slice(0, -3) + 'y'); if (x.endsWith('es') && x.length > 4) o.add(x.slice(0, -2)); if (x.endsWith('s') && x.length > 3 && !x.endsWith('ss')) o.add(x.slice(0, -1)); return o; }
const baseOf = w => [...variants(w)].sort((a, b) => a.length - b.length || a.localeCompare(b))[0];
function bag(text) { const m = new Map(); for (const w of nk(text).split(' ')) if (w.length >= 3 && !STOP.has(w)) m.set(baseOf(w), w); return m; }
const hits = (m, set) => [...m.keys()].filter(b => [...variants(b)].some(v => set.has(v)) || set.has(m.get(b))).sort();

let CACHE = null, CACHE_ROOT = '';
export function loadNqr31SenseResourcesV1(root) {
  const abs = path.resolve(root); if (CACHE && CACHE_ROOT === abs) return CACHE;
  const om = JSON.parse(fs.readFileSync(path.join(abs, ORDER_MANIFEST_REL), 'utf8')), ob = fs.readFileSync(path.join(abs, ORDER_REL));
  if (om.output?.path !== ORDER_REL || om.output?.sha256 !== sha(ob)) throw new Error('NQR31 sense order: hash/path mismatch (fail closed)');
  const order = JSON.parse(zlib.gunzipSync(ob).toString('utf8'));
  const v1 = JSON.parse(fs.readFileSync(path.join(abs, V1_MANIFEST_REL), 'utf8')), so = v1.outputs?.[SYNSETS]; if (!so) throw new Error('NQR31: V1 synset asset missing');
  const sb = fs.readFileSync(path.join(abs, so.path)); if (sha(sb) !== so.sha256) throw new Error('NQR31: V1 synset hash mismatch (fail closed)');
  if (order.source_sha256 !== JSON.parse(fs.readFileSync(path.join(abs, 'data/generic/oewn/OEWN_2025_GRAPH_V2.manifest.json'), 'utf8')).source?.sha256) throw new Error('NQR31: sense order source differs from the frozen OEWN source');
  const syn = new Map(); for (const l of zlib.gunzipSync(sb).toString('utf8').split('\n')) { if (!l) continue; const r = JSON.parse(l); syn.set(r.id, r); }
  CACHE = {order: order.entries, syn, order_sha256: om.output.sha256, synsets_sha256: so.sha256}; CACHE_ROOT = abs; return CACHE;
}

function synPos(id) { const p = String(id).slice(-1); return p === 's' ? 'a' : p; }
function rankOf(res, T, S) { const list = res.order[`${T}|${synPos(S)}`]; if (!list) return {rank: 1, n: 1, D: S}; const i = list.indexOf(S); return i < 0 ? {rank: 0, n: list.length, D: list[0]} : {rank: i + 1, n: list.length, D: list[0]}; }
const members = (res, S, T) => (res.syn.get(S)?.members || []).map(nk).filter(m => m.replace(/ /g, '') !== T);
const domains = (res, S) => new Set((res.syn.get(S)?.relations || []).filter(r => r[0] === 'domain_topic').map(r => r[1]));
function sig(res, S, T) { const m = bag(res.syn.get(S)?.definition || ''); for (const x of members(res, S, T)) for (const [b, w] of bag(x)) m.set(b, w); for (const v of variants(T)) m.delete(v); return m; }
function hops(res, a, b, max) { if (a === b) return 0; let f = new Set([a]); const seen = new Set([a]); for (let d = 1; d <= max; d++) { const nx = new Set(); for (const s of f) for (const [t, x] of (res.syn.get(s)?.relations || [])) if (FAMILY_RELS.has(t) && !seen.has(x)) { if (x === b) return d; seen.add(x); nx.add(x); } f = nx; } return Infinity; }

                                                                                                                             
                                                                                
export function buildNqr31SenseContextV1({intent = {}, passes = null, graph = null, root}) {
  const res = loadNqr31SenseResourcesV1(root), literals = new Set(), literalsAll = new Set(), tokens = new Set(), rootVariants = new Map();
  for (const s of intent.spans || []) { if (s.span_type !== 'token' || s.polarity !== 'positive') continue; const all = [s.surface, ...(s.lemma_candidates || []).map(c => c.normalized)].map(kk).filter(k => k.length >= 3); for (const k of all) literalsAll.add(k); const ks = all.filter(k => !STOP.has(k)); const vs = new Set(ks.flatMap(k => [...variants(k)])); for (const k of ks) { literals.add(k); rootVariants.set(k, vs); } for (const v of vs) tokens.add(v); }
  const selGloss = new Map(), doms = new Set();
  for (const [k, sel] of passes?.second_pass || []) { if (!['SELECTED', 'SHARED_EVIDENCE_ONLY'].includes(String(sel?.state || ''))) continue; const t = new Set(); for (const id of sel.selected_ids || []) for (const [b] of bag(graph?.senseById?.get(String(id))?.definition || '')) for (const v of variants(b)) t.add(v); selGloss.set(kk(k), t); for (const sy of sel.selected_synsets || []) for (const d of domains(res, sy)) doms.add(d); }
  return {res, literals, literalsAll, tokens, rootVariants, selGloss, domains: doms};
}
function otherGloss(ctx, R) { const Rv = ctx.rootVariants.get(R) || variants(R), o = new Set(); for (const [k, t] of ctx.selGloss) { if ([...variants(k)].some(v => Rv.has(v))) continue; for (const x of t) o.add(x); } return o; }

                                                                                                                              
export function nqr31JudgeWitnessV1(w, T0, R0, ctx) {
  const res = ctx.res, T = kk(T0), R = kk(R0), S = String(w?.target_synset_id || ''), rel = String(w?.relation_type || '');
  if (!S) return {keep: true, reason: 'K_no_target_synset_fail_open'};
  const {rank, n, D} = rankOf(res, T, S), ev = {rank, n, relation: rel};
                                                                                                                                  
  if ((ctx.literalsAll || ctx.literals).has(T)) return {keep: true, reason: 'K0_target_is_brief_literal', evidence: ev};
  if (rel === 'same_synset') return {keep: true, reason: 'K0_same_synset_synonym', evidence: ev};
                                                                                                                                  
                                                                                                                            
  { const sd = res.syn.get(S); if (rel === 'hypernym' && sd?.lexfile === 'noun.act' && /^the (?:act|activity|process) of \w+ing(?: \w+)?$/.test(nk(sd.definition || ''))) return {keep: false, reason: 'DROP_generic_act_hypernym', evidence: {...ev, S, S_def: sd.definition || ''}}; }
  if (rank === 1) return {keep: true, reason: 'K1_relation_sense_is_dominant_reading', evidence: ev};
  if (rank === 0) return {keep: true, reason: 'K_target_synset_not_in_order_fail_open', evidence: ev};
  const Rv = ctx.rootVariants.get(R) || variants(R), ctxNoR = new Set([...ctx.tokens].filter(t => !Rv.has(t)));
  const memHit = members(res, S, T).filter(m => ctx.literals.has(m.replace(/ /g, '')) || [...variants(m)].some(v => ctx.literals.has(v)));
  const gS = bag(res.syn.get(S)?.definition || ''); for (const v of variants(T)) gS.delete(v);
  const glHit = hits(gS, ctxNoR), glOther = hits(gS, otherGloss(ctx, R)), domS = [...domains(res, S)].filter(d => ctx.domains.has(d));
  if (memHit.length || glHit.length || glOther.length >= NQR31_SDC_POLICY.other_gloss_min_shared_words || domS.length) return {keep: true, reason: 'K2_brief_context_supports_relation_sense', evidence: {...ev, memHit, glHit, glOther, domS}};
  const lexS = res.syn.get(S)?.lexfile || '', lexD = res.syn.get(D)?.lexfile || '';
  if (MERONYMY.has(rel) && CONCRETE_LEXFILES.has(lexS)) return {keep: true, reason: 'K3_part_whole_bridging_concrete', evidence: {...ev, lexS}};
  const mS = new Set(members(res, S, T)), sharedMem = members(res, D, T).filter(m => mS.has(m)), bS = sig(res, S, T), bD = sig(res, D, T), shared = [...bD.keys()].filter(b => [...variants(b)].some(v => bS.has(v))).sort(), dist = hops(res, D, S, NQR31_SDC_POLICY.family_max_hops);
  if (sharedMem.length || dist <= NQR31_SDC_POLICY.family_max_hops || shared.length >= NQR31_SDC_POLICY.family_min_shared_words || (shared.length >= 1 && lexS === lexD)) return {keep: true, reason: 'K4_dominant_reading_same_meaning_family', evidence: {...ev, sharedMem, dist: Number.isFinite(dist) ? dist : null, shared, sameLexfile: lexS === lexD}};
  const dHit = hits(sig(res, D, T), ctx.tokens), domD = [...domains(res, D)].filter(d => ctx.domains.has(d));
  if (dHit.length || domD.length) return {keep: true, reason: 'K5_dominant_reading_on_brief', evidence: {...ev, dHit, domD}};
  return {keep: false, reason: 'DROP_minor_sense_dominant_reading_unrelated', evidence: {...ev, S, D, S_def: res.syn.get(S)?.definition || '', D_def: res.syn.get(D)?.definition || ''}};
}

                                                                                                                                
                                                                                                                
export function nqr31SenseConsistentRowsV1(rows, ctx, rootTerm) {
  const kept = [], rejected = [];
  for (const r of rows || []) { const ws = r.witnesses || []; if (!ws.length) { kept.push(r); continue; } const v = ws.map(w => nqr31JudgeWitnessV1(w, r.term, r.__project_relation_root || rootTerm, ctx)); if (v.some(x => x.keep)) kept.push(r); else rejected.push({root: kk(r.__project_relation_root || rootTerm), term: kk(r.term), relation_type: String(r.__project_relation_type || ''), verdicts: v}); }
  return {rows: kept, rejected};
}
