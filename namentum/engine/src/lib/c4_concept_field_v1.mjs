                                                                                                                                
                                                                                                                                         
                                                                                                                             
                                                                                                                                       
                                                                                                                                        
                                                                                                                             
                     
  
                                                                                                                                      
                                                                                                                                     
                                                                                                                                      
                                                                                                                             
                                                                                                                                    
                                                                               
  
                                                                                                                                       
                                                                                                           
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import {C5_CREATIVE_POLICY, c5ReadingClassV1, c5SenseContextV1, c5IdeaSeedsV1} from './c5_creative_v1.mjs';
import {c53NominalContextV1, c53ScopedRelationV1, c53SubSenseSupportV1, c53StressedCompoundV1} from './c53_meaning_v1.mjs';

export const C4_CONCEPT_FIELD_POLICY = Object.freeze({
  id: 'C4_CONCEPT_FIELD_V1', switch: 'cfg.c4_components.supply', hops: 1,
                                                                                                                                    
  relations: Object.freeze({hyponym: 'kind', mero_part: 'part', mero_substance: 'ingredient', mero_member: 'member', holo_part: 'whole', holo_substance: 'whole', holo_member: 'whole', similar: 'quality', attribute: 'quality', derivation: 'family', same_synset: 'synonym', also: 'quality', entails: 'action'}),
  per_relation_cap: Object.freeze({kind: 12, part: 8, ingredient: 8, member: 6, whole: 4, category: 2, quality: 3, family: 6, synonym: 6, action: 3}),
  generic_categories: ['entity', 'object', 'thing', 'whole', 'unit', 'artifact', 'artefact', 'structure', 'construction', 'matter', 'substance', 'act', 'activity', 'action', 'abstraction', 'attribute', 'group', 'state', 'event', 'process', 'location', 'place', 'person', 'organism', 'being', 'instrumentality', 'device', 'container', 'material', 'product', 'food', 'nutrient', 'solid', 'change', 'move', 'make', 'create', 'do', 'have', 'be', 'get', 'work', 'complex', 'plant', 'works', 'establishment', 'facility', 'service', 'business', 'commerce', 'enterprise', 'concern', 'company', 'occupation', 'trade', 'job', 'line', 'job', 'region', 'area', 'quality', 'property', 'content', 'idea', 'measure', 'system', 'way', 'kind', 'sort', 'type', 'form'],
  material_rules: 'single lowercase word, 3-10 letters, attested in hunspell (lowercase) or CMUdict, not noun.person, not capitalised, not the concept itself, not an Avoid/negated word; the related synset is the lemma\'s dominant reading',
  inferred_pairing: 'material is verified-relation material: it may pair with a literal concept or a structural formant, never with other material (no inferred + inferred)',
});

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const K = x => String(x || '').toLowerCase().replace(/[^a-z]/g, '');
const OEWN = 'data/generic/oewn';
const gz = p => zlib.gunzipSync(fs.readFileSync(p)).toString('utf8');

function lemmaFromSenseId(id) { const m = /^oewn-(.+?)__/.exec(String(id || '')); return m ? m[1].replace(/-ap-/g, "'").replace(/_/g, ' ').toLowerCase() : ''; }
function plurals(w) { const out = new Set([w]); if (w.endsWith('ies') && w.length > 4) out.add(w.slice(0, -3) + 'y'); if (w.endsWith('es') && w.length > 4) out.add(w.slice(0, -2)); if (w.endsWith('s') && w.length > 3 && !w.endsWith('ss')) out.add(w.slice(0, -1)); return [...out]; }

                                                                                                                                      
const LEXFILES = ['adj.all', 'adj.pert', 'adv.all', 'noun.Tops', 'noun.act', 'noun.animal', 'noun.artifact', 'noun.attribute', 'noun.body', 'noun.cognition', 'noun.communication', 'noun.event', 'noun.feeling', 'noun.food', 'noun.group', 'noun.location', 'noun.motive', 'noun.object', 'noun.person', 'noun.phenomenon', 'noun.plant', 'noun.possession', 'noun.process', 'noun.quantity', 'noun.relation', 'noun.shape', 'noun.state', 'noun.substance', 'noun.time', 'verb.body', 'verb.change', 'verb.cognition', 'verb.communication', 'verb.competition', 'verb.consumption', 'verb.contact', 'verb.creation', 'verb.emotion', 'verb.motion', 'verb.perception', 'verb.possession', 'verb.social', 'verb.stative', 'verb.weather', 'adj.ppl'];
export function lexfileOfSenseV1(id) { const m = /__(\d)\.(\d\d)\./.exec(String(id || '')); return m ? (LEXFILES[Number(m[2])] || '') : ''; }
                                                                                                                                          
                                                                                                                                      
                                                                                                                                    
                                                                      
const READING_CLASS = l => /^noun\.(process|state|phenomenon|attribute|event|time|feeling|relation|quantity|shape|motive)$/.test(l) ? 1 : 0;
                                                                                                                                       
function preferredReading(key, senses, order, lexOf = lexfileOfSenseV1, role = '', noConcretePreference = false) {
  const P = s => (s.pos === 's' ? 'a' : s.pos), wantAdj = role === 'modifier' && senses.some(s => P(s) === 'a');
  const pool = wantAdj ? senses.filter(s => P(s) === 'a') : (senses.some(s => P(s) !== 'a') ? senses.filter(s => P(s) !== 'a') : senses);
  const rank = s => { const ord = order[`${K(key)}|${P(s)}`] || [], i = ord.indexOf(s.synset); return i < 0 ? 99 : i; };
                                                                                                                
  return [...pool].sort((a, b) => (noConcretePreference ? 0 : READING_CLASS(lexOf(a.id)) - READING_CLASS(lexOf(b.id))) || rank(a) - rank(b) || String(a.id).localeCompare(String(b.id)))[0];
}
const lexOf = lexfileOfSenseV1;

                                                                               
function lemmaSenses(root, wanted) {
  const out = new Map(); if (!wanted.size) return out;
  for (const line of gz(path.join(root, OEWN, 'OEWN_2025_LEMMA_SENSES_V1.jsonl.gz')).split('\n')) {
    if (!line) continue; const m = /^\{"lemma":"((?:[^"\\]|\\.)*)"/.exec(line); if (!m) continue;
    const l = JSON.parse('"' + m[1] + '"');
    if (wanted.has(l)) out.set(l, JSON.parse(line).senses);
    else if (wanted.has(l.toLowerCase()) && !out.has(l.toLowerCase())) out.set(l.toLowerCase(), JSON.parse(line).senses.map(s => ({...s, capitalised: true})));
  }
  return out;
}
function synsetsById(root, ids) {
  const out = new Map(); if (!ids.size) return out;
  for (const line of gz(path.join(root, OEWN, 'OEWN_2025_SYNSETS_V1.jsonl.gz')).split('\n')) { if (!line) continue; const id = line.slice(7, 22); if (ids.has(id)) out.set(id, JSON.parse(line)); }
  return out;
}
function senseRelations(root, ids) {
  const out = new Map(); if (!ids.size) return out;
  for (const line of gz(path.join(root, OEWN, 'OEWN_2025_SENSE_RELATIONS_V1.jsonl.gz')).split('\n')) { if (!line) continue; const m = /^\{"id":"([^"]+)"/.exec(line); if (m && ids.has(m[1])) out.set(m[1], JSON.parse(line)); }
  return out;
}
let ORDER = null;
function senseOrder(root) {
  if (ORDER) return ORDER; const p = path.join(root, 'data', 'generic', 'NQR31_OEWN_SENSE_ORDER_V1.json.gz');
  ORDER = fs.existsSync(p) ? (JSON.parse(gz(p)).entries || {}) : {}; return ORDER;
}

                                                                                                                                       
                                                                                                                                   
const PART_STOP = new Set(['the', 'and', 'for', 'out', 'off', 'all', 'any', 'can', 'one', 'own', 'way', 'per', 'pro', 'non', 'sub', 'ion', 'ing', 'ers', 'ess', 'ant', 'ent', 'ive', 'ous', 'ure']);
const C4_READMIT = ['anchor_not_letters_3_12', 'anchor_material_below_floor', 'literal_unusable:role_not_eligible:qualifier'];
const singular = w => w.endsWith('ies') && w.length > 4 ? w.slice(0, -3) + 'y' : w.endsWith('s') && !w.endsWith('ss') && w.length > 3 ? w.slice(0, -1) : w;
export function c4LiteralConceptsV1({intent = {}, anchors = []}) {
  const bySpan = new Map((intent.spans || []).map(s => [s.id, s])), dec = new Map((intent.sense_decisions || []).map(d => [d.span_id, d]));
  const out = [];
  for (const a of anchors) {
    const s = bySpan.get(a.span_id) || {}, d = dec.get(a.span_id) || {};
                                                                                                                                
                                                                                                                                   
                                    
    const readmit = !a?.eligible && C4_READMIT.some(r => String(a?.reason || '').startsWith(r)), surfaceKey = K(s.surface || a?.surface);
    if (!(a?.eligible && a.key) && !(readmit && surfaceKey.length >= 3 && surfaceKey.length <= 16)) continue;
    if (readmit && !(d.selected_ids || []).some(id => /__(1|2)\./.test(id))) continue;                        
    if (String(s.polarity || 'positive') !== 'positive') continue;
                                                                                                      
    if (['audience', 'beneficiary', 'customer'].includes(String(a.role || s.role || ''))) continue;
    out.push({key: K(a.key || singular(surfaceKey)), surface: surfaceKey, span_id: a.span_id, start: Number(s.start ?? 0), role: a.role || s.role || '', sense_ids: [...(d.selected_ids || [])], state: d.state || a.frozen_state || 'UNKNOWN', admission: readmit ? `c4_readmitted:${String(a.reason).split(':')[0]}` : 'nqr3_anchor'});
  }
  return out.sort((x, y) => x.start - y.start);
}

export function buildC4ConceptFieldV1({root, intent = {}, anchors = [], avoid = [], isWord = () => true, isBlocked = () => false, utilityOf = () => 0, phonesOf = () => null, c5 = {}, c53 = {}, pronsOf = null}) {
  const lits = c4LiteralConceptsV1({intent, anchors}), avoidSet = new Set(avoid.map(K).filter(Boolean)), withheld = [];
                                                                                          
  const ideaSeeds = c5.ideas === true ? c5IdeaSeedsV1(intent, {avoid: avoidSet}) : {seeds: [], skipped: []};
  for (const x of ideaSeeds.skipped) withheld.push({term: x.term, reason: `idea_${x.reason}`});
  const allSpans = (intent.spans || []).filter(s => s.span_type !== 'phrase').sort((x, y) => x.start - y.start);
                                                                                                                
  const wantedLemmas = new Set(), pairs = [];
  for (let i = 0; i + 1 < allSpans.length; i++) {
    const x = allSpans[i], y = allSpans[i + 1]; if (!x?.surface || !y?.surface) continue;
    for (const yy of plurals(K(y.surface))) { const l = `${K(x.surface)} ${yy}`; wantedLemmas.add(l); pairs.push({l, x, y, head: yy}); }
  }
  for (const c of lits) { wantedLemmas.add(c.surface); wantedLemmas.add(c.key); }
                                                                                              
  const briefText = intent.raw_input?.brief, anchorBySpan = new Map(anchors.map(a => [a.span_id, a])), sensesOf = w => (ls.get(w) || []).length ? ls.get(w) : (ls.get(singular(w)) || []);
  if (c53.word_class === true) for (const s of allSpans) if (s.field === 'brief') { const w = K(s.surface); if (w) { wantedLemmas.add(w); wantedLemmas.add(singular(w)); } }
  for (const x of ideaSeeds.seeds) for (const v of plurals(x.key)) wantedLemmas.add(v);
  const ls = lemmaSenses(root, wantedLemmas), order = senseOrder(root);
  const multi = [], partOf = new Map();
  for (const p of pairs) { const senses = (ls.get(p.l) || []).filter(s => s.pos === 'n' && !s.capitalised); if (!senses.length) continue; if (!lits.some(c => c.span_id === p.y.id || c.span_id === p.x.id)) continue; multi.push({lemma: p.l, head: p.head, span_ids: [p.x.id, p.y.id], senses}); partOf.set(p.x.id, p.l); partOf.set(p.y.id, p.l); }
                                                                                                                                        
                                                                                         
  const domClass = (key, surface) => { const sen = (ls.get(surface) || []).length ? ls.get(surface) : (ls.get(key) || []); const nouns = sen.filter(x => x.pos === 'n' && !x.capitalised); const pick = nouns.length ? preferredReading(key, nouns, order, lexOf, '', true) : sen[0]; return pick ? c5ReadingClassV1(lexOf(pick.id)) : 'other'; };
  const ctxItems = [...multi.map(m => ({id: `m:${m.lemma}`, cls: c5ReadingClassV1(lexOf(m.senses[0].id))})), ...lits.filter(c => !partOf.has(c.span_id)).map(c => ({id: `l:${c.span_id}`, cls: domClass(c.key, c.surface)})), ...ideaSeeds.seeds.filter(x => !lits.some(c => c.key === x.key)).map(x => ({id: `i:${x.span_id}`, cls: domClass(x.key, x.surface)}))];
  const ctxOf = id => c5.sense_fit === true ? c5SenseContextV1(ctxItems.map(x => x.cls), ctxItems.findIndex(x => x.id === id)) : null;
                                                       
  const concepts = [];
  for (const m of multi) concepts.push({key: K(m.head), surface: m.lemma, span_ids: m.span_ids, role: 'multiword', state: 'MULTIWORD', synsets: [m.senses[0].synset], sense_ids: [m.senses[0].id], reading: 'multiword_lemma', admission: 'multiword_lemma', lexfile: lexOf(m.senses[0].id)});
  for (const c of lits) {
    if (partOf.has(c.span_id)) { withheld.push({term: c.key, reason: `read_as_multiword:${partOf.get(c.span_id)}`}); continue; }
                                                                                          
    const surfSenses = ls.get(c.surface) || [], keySenses = ls.get(c.key) || [], useSurface = surfSenses.length && c.surface !== c.key;
    const lemmaSen = useSurface ? surfSenses : keySenses, selected = new Set(c.sense_ids), fitCtx = ctxOf(`l:${c.span_id}`), noPref = Boolean(fitCtx?.abstract_context);
    let chosen = useSurface ? surfSenses.filter(s => s.pos === 'n' || s.pos === 'v').slice(0, 1) : lemmaSen.filter(s => selected.has(s.id));
    if (!chosen.length && !useSurface && lemmaSen.length) chosen = lemmaSen.filter(s => s.pos === 'n').slice(0, 1);
    let reading = useSurface ? 'surface_lemma' : 'selected';
                                                                                                                          
    const span = allSpans.find(x => x.id === c.span_id), nctx = c53.word_class === true && c.role === 'modifier' && span ? c53NominalContextV1(span, {spans: allSpans, text: briefText, sensesOf, contentSpan: x => !['unassigned', 'activity'].includes(String(anchorBySpan.get(x.id)?.role || 'unassigned'))}) : null;
    const nounPool = nctx?.nominal ? (chosen.some(x => x.pos === 'n') ? chosen.filter(x => x.pos === 'n') : lemmaSen.filter(x => x.pos === 'n' && !x.capitalised)) : [];
    if (nounPool.length) chosen = [preferredReading(c.key, nounPool, order, lexOf, '', noPref)], reading = `c53_noun_in_context:${nctx.cue}`;
    else if (c.role === 'modifier' && !useSurface && !chosen.some(x => x.pos === 'a' || x.pos === 's') && lemmaSen.some(x => x.pos === 'a' || x.pos === 's')) chosen = [preferredReading(c.key, lemmaSen, order, lexOf, 'modifier')], reading = 'modifier_adjective_reading';
    else if (c.state !== 'SELECTED' && chosen.length > 1) chosen = [preferredReading(c.key, chosen, order, lexOf, c.role, noPref)], reading = 'preferred_of_ambiguous';
    else if (useSurface && surfSenses.length > 1) chosen = [preferredReading(c.surface, surfSenses.filter(s => s.pos === 'n' || s.pos === 'v'), order, lexOf, c.role, noPref)];
    if (!chosen.length) { withheld.push({term: c.key, reason: 'no_reading'}); continue; }
                                                                                                                            
    const prev = allSpans[allSpans.findIndex(x => x.id === c.span_id) - 1], prevWord = K(prev?.surface || '');
    if (lexOf(chosen[0].id) === 'noun.person' && (!['domain', 'category'].includes(c.role) || ['for', 'to', 'with', 'by', 'among', 'serving', 'helping', 'help', 'helps'].includes(prevWord))) { withheld.push({term: c.key, reason: 'person_reading_not_business'}); continue; }
                                                                                                              
    if (String(c.admission || '').startsWith('c4_readmitted') && isBlocked(c.key)) { withheld.push({term: c.key, reason: `readmitted_but_blocked:${isBlocked(c.key)}`}); continue; }
    const idea = ideaSeeds.seeds.find(x => x.key === c.key), fit = fitCtx ? {...fitCtx, reading_class: c5ReadingClassV1(lexOf(chosen[0].id)), concrete_preference: noPref ? 'not_applied' : 'applied'} : null;
    if (fit) fit.status = fit.reading_class === 'concrete' && fit.abstract_context ? 'lateral_withheld' : 'supported';
    concepts.push({key: c.key, surface: c.surface, span_ids: [c.span_id], role: c.role, state: c.state, synsets: chosen.map(s => s.synset), sense_ids: chosen.map(s => s.id), reading, admission: idea ? 'brief_and_explicit_idea' : c.admission, lexfile: lexOf(chosen[0].id), ...(idea ? {idea: true, idea_id: idea.idea_id} : {}), ...(fit ? {sense_fit: fit} : {})});
  }
                                                                                                                                     
  for (const x of ideaSeeds.seeds) {
    if (concepts.some(c => c.key === x.key)) continue;
    const sen = [...new Set(plurals(x.key))].map(v => ls.get(v) || []).find(v => v.length) || [], usable = sen.filter(s => !s.capitalised && (s.pos === 'n' || s.pos === 'v' || s.pos === 'a' || s.pos === 's'));
    const pool = usable.some(s => s.pos === 'n') ? usable.filter(s => s.pos === 'n') : usable, chosen = pool.length ? [preferredReading(x.key, pool, order, lexOf, 'idea', true)] : [];
    concepts.push({key: x.key, surface: x.surface, span_ids: [x.span_id], role: 'idea', state: 'EXPLICIT_IDEA', synsets: chosen.map(s => s.synset), sense_ids: chosen.map(s => s.id), reading: chosen.length ? 'idea_dominant_reading' : 'idea_no_reading', admission: 'explicit_idea', lexfile: chosen.length ? lexOf(chosen[0].id) : '', idea: true, idea_id: x.idea_id});
  }
                                                     
  const conceptSyn = new Set(concepts.flatMap(c => c.synsets)), syn = synsetsById(root, conceptSyn);
  const senseRel = senseRelations(root, new Set(concepts.flatMap(c => c.sense_ids)));
  const targetSyn = new Set(), edges = [];
  for (const c of concepts) for (const sid of c.synsets) {
    const s = syn.get(sid); if (!s) continue;
    for (const m of s.members) edges.push({concept: c, rel: 'same_synset', lemma: m, synset: sid, lexfile: s.lexfile});
    for (const [t, x] of s.relations || []) if (C4_CONCEPT_FIELD_POLICY.relations[t]) { edges.push({concept: c, rel: t, synset: x, src: sid}); targetSyn.add(x); }
  }
  for (const c of concepts) for (const id of c.sense_ids) for (const [t, x] of senseRel.get(id)?.relations || []) if (t === 'derivation' || t === 'pertainym') edges.push({concept: c, rel: 'derivation', lemma: lemmaFromSenseId(x), sense: x});
  const tsyn = synsetsById(root, targetSyn);
                                                            
  const cand = [];
  for (const e of edges) {
    if (e.lemma !== undefined) { cand.push({...e, lemmas: [e.lemma]}); continue; }
    const s = tsyn.get(e.synset); if (!s) continue; cand.push({...e, lemmas: s.members, lexfile: s.lexfile});
  }
  const tl = lemmaSenses(root, new Set(cand.flatMap(e => e.lemmas.map(x => x.toLowerCase()).filter(x => /^[a-z]+$/.test(x)))));
  const conceptKeys = new Set(concepts.flatMap(c => [c.key, ...c.surface.split(' ').map(K)])), pool = [];
                                                                                                                                       
                                                                          
  const subSense = e => c53.sub_senses === true ? c53ScopedRelationV1(e.rel, e.src, e.synset) : '', subIds = new Map();
  for (const e of cand) if (subSense(e)) for (const l of e.lemmas) for (const x of tl.get(K(l)) || []) if (x.synset === e.synset) subIds.set(x.id, e.synset);
  const subRel = senseRelations(root, new Set(subIds.keys())), contextKeys = new Set((intent.spans || []).filter(s => s.span_type !== 'phrase').flatMap(s => [K(s.surface), singular(K(s.surface))]).filter(w => w.length >= 3));
  const derivedOf = syn => [...subIds].filter(([, y]) => y === syn).flatMap(([id]) => (subRel.get(id)?.relations || []).filter(([t]) => t === 'derivation' || t === 'pertainym').map(([, x]) => lemmaFromSenseId(x)));
  const subMemo = new Map(), subSupport = e => { const key = `${e.concept.key}|${e.synset}`; if (!subMemo.has(key)) { const ctx = new Set([...contextKeys].filter(w => w !== e.concept.key && w !== K(e.concept.surface))); subMemo.set(key, c53SubSenseSupportV1({members: e.lemmas, derived: derivedOf(e.synset), contextKeys: ctx, headMembers: syn.get(e.src)?.members || [], definition: tsyn.get(e.synset)?.definition || ''})); } return subMemo.get(key); };
  for (const e of cand) {
    const label = C4_CONCEPT_FIELD_POLICY.relations[e.rel]; if (!label) continue;
    for (const raw of e.lemmas) {
      const term = String(raw), k = K(term);
      if (!/^[a-z]+$/.test(term)) { if (/^[A-Z]/.test(term)) withheld.push({term, reason: 'capitalised_or_multiword'}); continue; }
      if (k.length < 3 || k.length > 10 || conceptKeys.has(k)) continue;
      if (/ing$/.test(k) && k.length > 5) { withheld.push({term: k, reason: 'gerund'}); continue; }                                                 
      if (avoidSet.has(k)) { withheld.push({term: k, reason: 'avoid'}); continue; }
      if (label === 'category' && C4_CONCEPT_FIELD_POLICY.generic_categories.includes(k)) { withheld.push({term: k, reason: 'generic_category'}); continue; }
      const senses = (tl.get(k) || []).filter(x => !x.capitalised); if (!senses.length) continue;
      let targetSyn = e.synset || '', targetSense = '';
      if (e.sense) { const ss = senses.find(x => x.id === e.sense); targetSyn = ss?.synset || ''; targetSense = ss?.id || ''; }
      else targetSense = senses.find(x => x.synset === targetSyn)?.id || '';
      if (!targetSyn || !targetSense) continue;
      const scoped = subSense(e), sub = scoped ? subSupport(e) : null; if (sub === '') { withheld.push({term: k, reason: `c53_${scoped}_unsupported:${e.concept.key}`}); continue; }
      const targetLex = lexOf(targetSense), pos = (targetSyn.slice(-1) === 's' ? 'a' : targetSyn.slice(-1)), samePos = senses.filter(x => (x.pos === 's' ? 'a' : x.pos) === pos);
                                                                                                                                      
                                                                                                                             
      if (samePos.length > 1) {
        const ord = order[`${k}|${pos}`]; if (!ord) { withheld.push({term: k, reason: `order_unknown:${e.rel}:${e.concept.key}`}); continue; }
        const domSense = samePos.find(x => x.synset === ord[0]);
        if (ord[0] !== targetSyn && lexOf(domSense?.id) !== targetLex) { withheld.push({term: k, reason: `minor_reading:${e.rel}:${e.concept.key}`}); continue; }
      }
      if (targetLex === 'noun.person') { withheld.push({term: k, reason: 'person'}); continue; }
      if (!isWord(k)) { withheld.push({term: k, reason: 'not_attested_lowercase'}); continue; }
      const blocked = isBlocked(k); if (blocked) { withheld.push({term: k, reason: `blocked:${blocked}`}); continue; }
      pool.push({term: k, relation: label, oewn_relation: e.rel, from: e.concept.key, from_surface: e.concept.surface, synset: targetSyn, lexfile: targetLex, reading: e.concept.reading, verified: 'oewn_2025_one_hop', utility: Number(utilityOf(k) || 0), ...(sub ? {c53_sub_sense: sub, c53_relation: scoped} : {})});
    }
  }
                                                                                                                                      
  pool.sort((x, y) => x.from.localeCompare(y.from) || x.relation.localeCompare(y.relation) || y.utility - x.utility || x.term.length - y.term.length || x.term.localeCompare(y.term));
  const material = [], seen = new Set(), perRel = new Map(), conceptBy = new Map(concepts.map(c => [c.key, c])), conceptLex = new Map(concepts.map(c => [c.key, c.lexfile || lexOf(c.sense_ids?.[0])])), CONCRETE = /^noun\.(food|artifact|plant|animal|substance|object|location)$/;
  for (const m of pool) {
    const key = `${m.from}|${m.term}`; if (seen.has(key)) continue; const rk = `${m.from}|${m.relation}`, n = perRel.get(rk) || 0;
                                                                                                                                     
                                                                                                                                     
                                                                               
    if (!['family', 'quality'].includes(m.relation) && !CONCRETE.test(conceptLex.get(m.from) || '')) { withheld.push({term: m.term, reason: `${m.relation}_of_abstract_concept:${m.from}`}); continue; }
                                                                                                                                      
    const fromC = conceptBy.get(m.from);
    if (fromC?.sense_fit?.status === 'lateral_withheld' && C5_CREATIVE_POLICY.sense_fit.lateral_relations.includes(m.relation) && !fromC.idea) { withheld.push({term: m.term, reason: `sense_fit_unsupported:${m.relation}:${m.from}`}); continue; }
                                                                                                                                 
    if (fromC?.admission === 'explicit_idea' && !C5_CREATIVE_POLICY.ideas.relations.includes(m.relation)) { withheld.push({term: m.term, reason: `idea_relation_not_used:${m.relation}:${m.from}`}); continue; }
    if (n >= (C4_CONCEPT_FIELD_POLICY.per_relation_cap[m.relation] || 4)) continue; perRel.set(rk, n + 1); seen.add(key); material.push(fromC?.idea ? {...m, from_idea: true} : m);
  }
                                                                                                                                         
                                                                                                                                     
                   
  const parts = [], partSeen = new Set(concepts.map(c => c.key));
  for (const c of concepts) { const w = K(c.surface).replace(/s$/, ''), k = c.key; if (w.includes(' ')) continue;
    for (let i = 3; i <= k.length - 3; i++) { const x = k.slice(0, i), y = k.slice(i), yb = y.replace(/ing$/, '').replace(/s$/, ''); const xs = [x], ys = [...new Set([y, yb, yb + 'e'])].filter(z => z.length >= 3);
      if (!isWord(x) || PART_STOP.has(x)) continue; const yy = ys.find(z => isWord(z) && !PART_STOP.has(z) && !/ing$/.test(z)); if (!yy) continue;
                                                                                                                      
      const pw = phonesOf(k), px = phonesOf(x), py = phonesOf(y); if (!pw || !px || !py || pw.join(' ') !== [...px, ...py].join(' ')) continue;
                                                                                                                       
      if (c53.compound_parts === true && typeof pronsOf === 'function' && !c53StressedCompoundV1(pronsOf(k), pronsOf(x), pronsOf(y))) { withheld.push({term: `${x}|${y}`, reason: `c53_unstressed_part:${k}`}); continue; }
      for (const p of [x, yy]) if (!partSeen.has(p) && !avoidSet.has(p) && !isBlocked(p)) { partSeen.add(p); parts.push({term: p, of: k}); }
      break; } }
  const field = {policy_id: C4_CONCEPT_FIELD_POLICY.id, literal_parts: parts, concepts: concepts.map(({key, surface, span_ids, role, state, synsets, reading, admission, lexfile, idea, idea_id, sense_fit}) => ({key, surface, span_ids, role, state, synsets, reading, admission: admission || 'multiword_lemma', lexfile, ...(idea ? {idea: true, idea_id} : {}), ...(sense_fit ? {sense_fit} : {})})), material, withheld};
  field.sha256 = sha(JSON.stringify([field.concepts, field.material]));
  return field;
}
