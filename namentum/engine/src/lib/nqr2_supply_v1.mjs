import crypto from 'node:crypto';
import {normalizeName, clamp, levenshtein} from './text.mjs';
import {interpretationPhraseKeyV1, loadStandardInterpretationLexiconV1} from './standard_interpretation_lexicon_v1.mjs';
import {pairFormationFitV1, pairConceptEvidenceV1, namingRoleV1} from './standard_concept_pair_v1.mjs';
import {CONTEXTUAL_PAIR_POLICY_V1, contextualPairCompatibilityV1} from './standard_contextual_pair_v1.mjs';
import {buildBriefFrameNqr2} from './nqr2_brief_frame_v1.mjs';
import {loadTypedRelationsNqr2, registerTagsNqr2} from './nqr2_typed_relations_v1.mjs';
import {ownedAssociationCandidatesNqr2, selectionForSpanNqr2} from './nqr2_owned_associations_v2.mjs';
import {interpretationSensesV1} from './standard_interpretation_lexicon_v1.mjs';
import {loadBrandSafetyPolicy, brandSafetySignals} from './brand_safety_v1.mjs';

                                                                                                                                  
                                                                                                                                      
                                                                                                                                     
                                                                                                                          
                                                                                                                                    
                                                                                                                                      
                                                                                                                         
                                                                                                                             
                                                                                                                                     
                                                                                                                                 
                                                                                                                               
const P = CONTEXTUAL_PAIR_POLICY_V1;
export const NQR2_SUPPLY_POLICY = Object.freeze({policy_id: 'NQR2_SUPPLY_V1', schema_version: '1.0', default_enabled: false,
  material_min: P.material_min, formation_fit_min: P.formation_fit_min, redundancy_max: P.redundancy_max, authority_tier: P.authority_tier,
  suggestion: Object.freeze({material_min: .54, caution_below: .68, dominant_below: .80, domain_member_caution_below: .34, letters: '^[a-z]{3,12}$'}),
  max_suggestion_terms: 8, snapshot_relation_score: .66,
  classes: Object.freeze(['nqr2_literal_pair', 'nqr2_typed_relation', 'nqr2_owned_association']),
  reading_bases: Object.freeze(['frozen_selected', 'sense_consensus', 'owned_record_reading']),
                                                                                                                                    
                                                                                                                                  
                                                                                                 
  anchor_roles: Object.freeze(['category', 'domain', 'object', 'activity', 'setting']),
  literal_roles: Object.freeze(['category', 'domain', 'object', 'activity', 'setting', 'modifier']),
  food_scope_roles: Object.freeze(['domain', 'object', 'category']),
                                                                                                                                    
                                                                                                                                        
                                                                                                                                    
                               
  typed_relation_classes: Object.freeze({similar: 'similarity', attribute: 'attribute', mero_part: 'part_whole', holo_part: 'part_whole', mero_member: 'part_whole', holo_member: 'part_whole', mero_substance: 'part_whole', holo_substance: 'part_whole', has_domain_topic: 'domain_topic'}),
                                                                                                                    
                                                                                                             
  owned_anchor_roles: Object.freeze(['category', 'domain', 'object', 'activity', 'setting']),
                                                                                                                              
  pre_freeze_corrections: Object.freeze({L2_05: 'typed anchors inside an attested OEWN multiword noun with an adjacent Frame token are refused', L2_06: 'food/substance scope correction only when every slot-compatible reading (or the frozen selection) is noun.food/noun.substance', L2_08: 'brand-safety embedded/generated_embedded and exact policy terms refused as suggestions; orthographic variants deduped before the cap', L2_10: 'nqr2SlotLicenseV1 is the single slot licence (also used by the frame-slot withdrawal)', L2_11: 'light activity verbs extended to sell/make/serve/handle/do (all inflections) in their verb/event use'})});
const SP = NQR2_SUPPLY_POLICY, LETTERS = new RegExp(SP.suggestion.letters);
const STRUCTURAL = new Set(`a an the this that these those my our your their me us we i it they he she you please some any and or nor but also only not no without avoid avoiding never rather than instead of with for from to into by as at on in is are was were be been being do does did done can could would should may might must will have has had having help helps helping enable enables enabling allow allows allowing suggest suggests suggesting give gives giving create creates creating generate generates generating find finds finding need needs needing want wants wanting let lets letting`.split(/\s+/));
                                                                                                                                
                                                                                                                                      
                                                                                                                                   
                                                                                                               
const LIGHT_ACTIVITY = new Set(`offer offers offered offering provide provides provided providing supply supplies supplied supplying sell sells sold selling make makes made making serve serves served serving handle handles handled handling do does did done doing`.split(/\s+/));
const GENERIC_CATEGORY = new Set(`app application agency brand business cafe company engine generator marketplace platform product restaurant service shop software store studio system tool`.split(/\s+/));
const GENERIC_TERMS = new Set([...GENERIC_CATEGORY, 'entity', 'physicalentity', 'abstraction', 'object', 'whole', 'thing', 'unit', 'matter', 'act', 'event', 'state', 'name', 'names', 'naming']);
const ROLE_ALIAS = Object.freeze({head: 'category', topic: 'object'});
const ENDPOINT_ROLE = Object.freeze({modifier_head: ['category', 'domain'], compound_head: ['category', 'domain'], activity_object: ['activity', 'object'], agent_activity: ['category', 'activity'], activity_setting: [null, 'setting'], category_audience: [null, 'audience'], category_customer: [null, 'customer'], category_purpose_activity: [null, 'activity'], qualifier: [null, 'qualifier']});
const MODIFIER_RELS = new Set(['modifier_head', 'compound_head']);
const pk = x => interpretationPhraseKeyV1(x);
const nk = x => normalizeName(String(x || ''));
const stable = v => { if (Array.isArray(v)) return v.map(stable); if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).sort()) o[k] = stable(v[k]); return o; } return v; };
const ahash = v => crypto.createHash('sha256').update(JSON.stringify(stable(v))).digest('hex').slice(0, 20);
const r6 = x => Number(Number(x || 0).toFixed(6));
const clone = x => JSON.parse(JSON.stringify(x));
const materialScore = row => Number(row?.__brand_material_score ?? row?.source_utility ?? 0);
const senseRoleRow = (sense, row = {}) => ({...row, pos: String(sense?.pos || row?.pos || ''), lexfiles: String(sense?.lexfile || row?.lexfiles || '')});
const CONCRETE_ROW = row => ({...row, pos: 'n', lexfiles: 'noun.artifact'});

                                                                                                                                   
export function nqr2SlotRoleV1(frame, spanId) {
  const r = frame?.roles?.[spanId]?.role; if (r) return ROLE_ALIAS[r] || r;
  if (frame?.category_head === spanId) return 'category';
  for (const rel of frame?.relations || []) { const e = ENDPOINT_ROLE[rel.type]; if (!e) continue; if (rel.from_span === spanId && e[0]) return e[0]; if (rel.to_span === spanId && e[1]) return e[1]; }
  return 'unassigned';
}
const inModifierSlot = (frame, spanId) => (frame?.relations || []).some(r => MODIFIER_RELS.has(r.type) && r.to_span === spanId);
const participle = s => /(?:ing|ed)$/.test(nk(s));
                                                                                                                                 
                                                                                                                      
                                                                           
                                                                                                     
                                                               
                                                                                         
                                                                                                                                    
                                                                                                                                       
                                                                                                                  
                                                                                                                    
                                                                                                                                                  
                                                                                          
                                                                                                                                          
                                                                                                          
                                                                                                                       
                                                                                                                      
const LEXNAMES = Object.freeze({'00': 'adj.all', '01': 'adj.pert', '02': 'adv.all', '03': 'noun.Tops', '04': 'noun.act', '05': 'noun.animal', '06': 'noun.artifact', '07': 'noun.attribute', '08': 'noun.body', '09': 'noun.cognition', '10': 'noun.communication', '11': 'noun.event', '12': 'noun.feeling', '13': 'noun.food', '14': 'noun.group', '15': 'noun.location', '16': 'noun.motive', '17': 'noun.object', '18': 'noun.person', '19': 'noun.phenomenon', '20': 'noun.plant', '21': 'noun.possession', '22': 'noun.process', '23': 'noun.quantity', '24': 'noun.relation', '25': 'noun.shape', '26': 'noun.state', '27': 'noun.substance', '28': 'noun.time', '29': 'verb.body', '30': 'verb.change', '31': 'verb.cognition', '32': 'verb.communication', '33': 'verb.competition', '34': 'verb.consumption', '35': 'verb.contact', '36': 'verb.creation', '37': 'verb.emotion', '38': 'verb.motion', '39': 'verb.perception', '40': 'verb.possession', '41': 'verb.social', '42': 'verb.stative', '43': 'verb.weather', '44': 'adj.ppl'});
const SS_POS = Object.freeze({1: 'n', 2: 'v', 3: 'a', 4: 'r', 5: 's'});
export function nqr2SenseShapeV1(x) {
  if (x && typeof x === 'object') return {pos: String(x.pos || ''), lexfile: String(x.lexfile || '')};
  const m = /__(\d)\.(\d\d)\./.exec(String(x || '')); return m ? {pos: SS_POS[m[1]] || '', lexfile: LEXNAMES[m[2]] || ''} : {pos: '', lexfile: ''};
}
const NOUN_SLOTS = new Set(['category', 'object', 'setting', 'customer', 'qualifier', 'subject', 'domain']);
export function nqr2SlotLicenseV1(frame, spanId, surface) {
  const role = nqr2SlotRoleV1(frame, spanId), part = participle(surface), shape = nqr2SenseShapeV1;
  if (inModifierSlot(frame, spanId) || role === 'modifier') return x => { const s = shape(x); return s.pos === 'n' || s.pos === 'a' || s.pos === 's' || (s.pos === 'v' && part); };
  if (role === 'activity') return x => { const s = shape(x); return s.pos === 'v' || s.lexfile === 'noun.act'; };
  if (role === 'trait') return x => { const s = shape(x); return s.pos === 'a' || s.pos === 's' || (s.pos === 'v' && part); };
  if (role === 'audience') return x => { const s = shape(x); return s.pos === 'n' && (s.lexfile === 'noun.person' || s.lexfile === 'noun.group'); };
  if (NOUN_SLOTS.has(role)) return x => shape(x).pos === 'n';
  return () => true;
}

                                                                                                                                  
                                                           
export function nqr2SpanReadingsV1(span, {frame, graph, typed}) {
  const lic = nqr2SlotLicenseV1(frame, span.id, span.surface), out = new Map();
  for (const c of span.lemma_candidates || []) {
    const key = pk(c.normalized || c.lemma || '');
    for (const id of c.sense_ids || []) {
      const s = graph?.senseById?.get(String(id)); if (!s || !lic(s)) continue;
      const pert = (s.pos === 'a' || s.pos === 's') ? (typed?.bySense?.get(String(id))?.pertainyms || []) : [];
      if (pert.length) { for (const t of pert) { const ts = graph?.senseById?.get(String(t.sense_id)); if (ts) out.set(String(t.sense_id), {sense_id: String(t.sense_id), key: pk(ts.key || t.key), synset_id: String(ts.synset_id), pos: String(ts.pos), lexfile: String(ts.lexfile), via_pertainym: String(id)}); } continue; }
      out.set(String(id), {sense_id: String(id), key: pk(s.key || key), synset_id: String(s.synset_id), pos: String(s.pos), lexfile: String(s.lexfile), via_pertainym: ''});
    }
  }
  return [...out.values()].sort((a, b) => a.sense_id.localeCompare(b.sense_id));
}

                                                                                                                                     
                                                              
                                                                            
const SUFFIXES = ['ations', 'ation', 'ments', 'ment', 'ness', 'ings', 'ing', 'eries', 'ery', 'ers', 'er', 'ists', 'ist', 'isms', 'ism', 'ions', 'ion', 'ically', 'ical', 'ics', 'ic', 'ally', 'al', 'ly', 'ities', 'ity', 'ives', 'ive', 'ous', 'ful', 'less', 'able', 'ible', 'ies', 'es', 'ed', 'ry', 's', 'y'];
function stem(w) { let x = nk(w); for (const s of SUFFIXES) if (x.endsWith(s) && x.length - s.length >= 3) { x = x.slice(0, -s.length); break; } if (x.endsWith('e') && x.length > 3) x = x.slice(0, -1); if (/([b-df-hj-np-tv-z])\1$/.test(x)) x = x.slice(0, -1); return x; }
export function nqr2StemFamilyV1(a, b, graph = null) {
  const A = nk(a), B = nk(b); if (!A || !B) return 'empty'; if (A === B) return 'identical';
  if (A.length >= 3 && B.length >= 3 && (A.includes(B) || B.includes(A))) return 'containment';
  if (Math.min(A.length, B.length) >= 5 && A.slice(0, 2) === B.slice(0, 2) && levenshtein(A, B) <= 2) return 'orthographic_variant';
  const sa = stem(A), sb = stem(B); if (sa === sb || (Math.min(sa.length, sb.length) >= 4 && (sa.startsWith(sb) || sb.startsWith(sa)))) return 'shared_stem';
  const derived = (x, y) => (graph?.witnessByKey?.get(x) || []).some(r => (r.witnesses || []).some(w => ['derivation', 'participle', 'pertainym'].includes(String(w.relation_type)) && w.target_lemma === y));
  if (derived(pk(A), pk(B)) || derived(pk(B), pk(A))) return 'oewn_derivation';
  return '';
}

export function sortContextualAuthoritiesNqr2(xs) { return [...xs].sort((a, b) => Number(b.material_geomean) - Number(a.material_geomean) || Number(b.formation_fit) - Number(a.formation_fit) || a.source_a.localeCompare(b.source_a) || a.source_b.localeCompare(b.source_b) || a.pair_authority_id.localeCompare(b.pair_authority_id)); }

                                                                                                                                       
                                                                                                                                       
                                                                                                                                        
                                                                                                                                
const BRAND_SAFETY_CACHE = new Map();
export function nqr2SuggestionBrandSafetyV1(root) {
  const k = String(root || ''); if (BRAND_SAFETY_CACHE.has(k)) return BRAND_SAFETY_CACHE.get(k);
  let v; try {
    const policy = loadBrandSafetyPolicy(root), counted = c => policy.hard.has(c) || policy.warn.has(c), terms = new Set();
    for (const r of policy.rows) if (['embedded', 'generated_embedded'].includes(r.match_mode) && counted(r.category) && r.term.length >= 3) terms.add(r.term);
    for (const r of policy.term_registry?.rows || []) if (/(?:^|\|)(?:generated_)?embedded(?:\||$)/.test(r.source_match_modes) && r.recommended_action !== 'ALLOW' && r.term.length >= 3) terms.add(r.term);
    v = {policy, embedded_terms: [...terms].sort(), error: ''};
  } catch (e) { v = {policy: null, embedded_terms: [], error: String(e?.message || e)}; }
  BRAND_SAFETY_CACHE.set(k, v); return v;
}
export function nqr2SuggestionBrandSafetyCheckV1(term, bs) {
  if (!bs?.policy) return `brand_safety_policy_unavailable`;
  const t = nk(term), sig = brandSafetySignals(t, bs.policy, {candidate_type: 'real', is_real_word: true, exact_surface_attested: true});
  if (String(sig.brand_safety_hit) === 'true') return `brand_safety_term:${sig.brand_safety_term || t}`;
  const e = bs.embedded_terms.find(x => x !== t && t.includes(x)); return e ? `brand_safety_generated_embedded:${e}` : '';
}
                                                                                                                                      
                                                                                                                        
export const nqr2OrthographicVariantV1 = (a, b) => { const A = nk(a), B = nk(b); return Boolean(A && B && A !== B && Math.min(A.length, B.length) >= 5 && A.slice(0, 2) === B.slice(0, 2) && levenshtein(A, B) <= 2); };

                                                                                                                                    
export function nqr2SupplyPoolsV1({root, intent, passes, ctx, bank, avoid, sourceRows = [], materialRoot = null, genericSourceHazardV1, genericBrandMaterialScoreV1, baseAuthorities = [], frame: frameIn = null, typed: typedIn = null, ownedAssoc = null} = {}) {
  const graph = ctx?.oewn, typed = typedIn || loadTypedRelationsNqr2(root), rejected = [], reject = (cls, reason, x = {}) => rejected.push({class: cls, reason, ...x});
  const brandSafety = nqr2SuggestionBrandSafetyV1(root);                                     
  let frame = frameIn, frameError = '';
  if (!frame) { try { frame = buildBriefFrameNqr2({intent, lexicon: loadStandardInterpretationLexiconV1(root)}); } catch (e) { frameError = String(e?.message || e); frame = null; } }
  const empty = {authorities: [], suggestion_terms: [], root_hygiene: [], diagnostics: {policy_id: SP.policy_id, enabled: true, status: 'FRAME_ERROR', frame_error: frameError, counts: {}, rejected: [], ordinary_reservoir_injection: false, returns_source_rows: false, sense_states_changed: false}};
  if (!frame) return empty;
  const spans = new Map((intent?.spans || []).map(s => [s.id, s])), isAvoided = x => Boolean(avoid && typeof avoid.has === 'function' && nk(x) && avoid.has(nk(x)));
  const rows = new Map(); for (const r of sourceRows || []) { const k = nk(r?.term); if (k && !rows.has(k)) rows.set(k, r); }
  const materialRow = t => rows.get(nk(t)) || bank?.byTerm?.get(nk(t)) || null, mroot = s => nk(materialRoot ? materialRoot(s) : s);
  const literalKeys = new Set(); for (const s of intent?.spans || []) { for (const k of [pk(s.surface), nk(s.surface), mroot(s.surface), ...(s.lemma_candidates || []).map(c => nk(c.normalized || c.lemma))]) if (k) literalKeys.add(k); }
  const frameSpan = id => frame?.spans?.[id] || null;
  const usableLiteral = (span, cls) => {
    if (!span || span.field !== 'brief' || span.span_type !== 'token' || span.polarity !== 'positive' || ['request', 'exclusion'].includes(span.role)) return 'not_positive_brief_token';
    const fs = frameSpan(span.id); if (fs && fs.polarity && fs.polarity !== 'positive') return 'frame_polarity_not_positive'; if (fs?.hygiene) return `hygiene:${fs.hygiene}`;
    if (STRUCTURAL.has(pk(span.surface))) return 'structural_word';
    if (LIGHT_ACTIVITY.has(pk(span.surface))) { const rd = nqr2SpanReadingsV1(span, {frame, graph, typed}); if (!rd.length || rd.every(r => r.pos === 'v' || String(r.lexfile) === 'noun.act')) return 'light_activity_verb'; }                                     
    const role = nqr2SlotRoleV1(frame, span.id); if (!SP.literal_roles.includes(role)) return `role_not_eligible:${role}`;
    { const rd = nqr2SpanReadingsV1(span, {frame, graph, typed}); if (rd.length && rd.every(r => String(r.lexfile) === 'noun.time')) return 'temporal_qualifier'; }
    if (isAvoided(span.surface) || isAvoided(mroot(span.surface))) return 'anchor_avoided';
    return '';
  };
                                                                                                                                 
                                                                            
  const literalRoleRow = (row, sel, readings) => { if (sel?.state === 'SELECTED' && (sel.selected_ids || []).length === 1) { const s = graph?.senseById?.get(String(sel.selected_ids[0])); if (s) return {row: senseRoleRow(s, row), source: 'frozen_selected_sense'}; } const lf = [...new Set(readings.map(r => `${r.pos}|${r.lexfile}`))]; if (lf.length === 1 && readings.length) return {row: senseRoleRow({pos: readings[0].pos, lexfile: readings[0].lexfile}, row), source: 'shared_reading_lexfile'}; return {row, source: 'row_union'}; };
  const FOODISH = new Set(['food', 'substance']), BLOCK = new Set(['food', 'substance', 'body']);
                                                                                                                               
                                                                                                                                     
                                                                                                                                      
  const FOOD_LEXFILES = new Set(['noun.food', 'noun.substance']);
  const foodScopeReadings = (sel, readings) => { if (sel && ['SELECTED', 'SHARED_EVIDENCE_ONLY'].includes(sel.state) && (sel.selected_ids || []).length) { const xs = sel.selected_ids.map(id => graph?.senseById?.get(String(id))).filter(Boolean); if (xs.length === sel.selected_ids.length && (!readings.length || sel.selected_ids.every(id => readings.some(r => r.sense_id === String(id))))) return xs; } return readings; };
  const foodOnly = (sel, readings) => { const xs = foodScopeReadings(sel, readings || []); return xs.length > 0 && xs.every(x => FOOD_LEXFILES.has(String(x.lexfile))); };
                                                                                                                          
                                                                                                                          
                                                                                             
  const fitWith = (aRole, bRole, aLiteralSlot, bLiteralSlot, aFood = false, bFood = false) => {
    let A = aRole, B = bRole, corr = []; const ra = namingRoleV1(A), rb = namingRoleV1(B);
    if (aLiteralSlot && aFood && SP.food_scope_roles.includes(aLiteralSlot) && FOODISH.has(ra) && !BLOCK.has(rb)) { A = CONCRETE_ROW(A); corr.push(`a:${ra}_as_concrete_image`); }
    if (bLiteralSlot && bFood && SP.food_scope_roles.includes(bLiteralSlot) && FOODISH.has(rb) && !BLOCK.has(ra)) { B = CONCRETE_ROW(B); corr.push(`b:${rb}_as_concrete_image`); }
    return {fit: pairFormationFitV1(A, B), correction: corr.join('|')};
  };
  const metrics = (a, b, aMat, bMat, aRole, bRole, aSlot, bSlot, aFood = false, bFood = false) => {
    const ma = materialScore(aMat), mb = materialScore(bMat), material = clamp(Math.sqrt(Math.max(0, ma) * Math.max(0, mb))), {fit, correction} = fitWith(aRole, bRole, aSlot, bSlot, aFood, bFood), legacy = pairConceptEvidenceV1(a, b, intent, aMat, bMat, ma, mb, null), redundancy = Number(legacy.pair_redundancy_penalty || 0);
    const fails = [material >= SP.material_min ? '' : 'material_below_min', Number(fit.score) >= SP.formation_fit_min ? '' : 'formation_fit_below_min', redundancy <= SP.redundancy_max ? '' : 'redundancy_above_max'].filter(Boolean);
    return {eligible: !fails.length, fails, material_geomean: material, formation_fit: Number(fit.score), redundancy, role_a: fit.role_a, role_b: fit.role_b, legacy_pair_score: Number(legacy.pair_score || 0), correction};
  };
                                                                                                                                      
                                                                                                                                        
                                                                                                                                
  const suggestionGate = (term, anchorTerm, {domain = false, topic = null, targetSynsets = [], targetSenses = []} = {}) => {
    const t = nk(term), row = bank?.byTerm?.get(t); if (!row) return {ok: false, reason: 'not_in_bank'};
    if (!LETTERS.test(t)) return {ok: false, reason: 'letters_not_3_12'}; if (GENERIC_TERMS.has(t) || STRUCTURAL.has(t)) return {ok: false, reason: 'generic_term'};
    if (isAvoided(t)) return {ok: false, reason: 'suggestion_avoided'}; if (literalKeys.has(t)) return {ok: false, reason: 'brief_literal'};
    if (domain && topic?.denied) return {ok: false, reason: `domain_topic_denied:${topic.denied}`};
    const fam = anchorTerm ? nqr2StemFamilyV1(anchorTerm, t, graph) : ''; if (fam) return {ok: false, reason: `stem_or_derivation_of_anchor:${fam}`};
    const tags = [...new Set([...(domain ? registerTagsNqr2(typed, {lemma: t}) : []), ...targetSynsets.flatMap(s => registerTagsNqr2(typed, {synset: s})), ...targetSenses.flatMap(s => registerTagsNqr2(typed, {sense: s}))])].sort(); if (tags.length) return {ok: false, reason: `register_tagged:${tags.join('|')}`};
    { const why = nqr2SuggestionBrandSafetyCheckV1(t, brandSafety); if (why) return {ok: false, reason: why}; }                                     
    const score = genericBrandMaterialScoreV1(row, ctx), caution = genericSourceHazardV1(row, ctx), risk = Number(caution?.risk || 0), dom = Number(caution?.dominant_identity_risk || 0);
    if (score < SP.suggestion.material_min) return {ok: false, reason: 'material_below_.54', material_score: r6(score)};
    if (risk >= SP.suggestion.caution_below) return {ok: false, reason: 'caution_at_or_above_.68', caution: r6(risk)};
    if (dom >= SP.suggestion.dominant_below) return {ok: false, reason: 'dominant_identity_at_or_above_.80', dominant: r6(dom)};
    if (domain && risk >= SP.suggestion.domain_member_caution_below) return {ok: false, reason: 'domain_member_caution_at_or_above_.34', caution: r6(risk)};
    return {ok: true, row, material_score: score, caution: risk, caution_category: String(caution?.category || ''), dominant: dom};
  };
  const anchorSnapshot = (term, cls) => { const r = rows.get(term); if (r && r.__brief_root) return clone(r); const b = materialRow(term) || {term}; return clone({...b, term, __brief_root: true, __project_relation_applicable: true, __project_relation_type: `${cls}_anchor`, __project_relation_root: term, __project_relation_score: SP.snapshot_relation_score, __source_provenance_class: 'literal_brief'}); };
  const suggestionSnapshot = (cls, anchor, g, extra) => clone({...g.row, __brand_material_score: r6(g.material_score), __generic_rank: r6(g.material_score), __brand_caution_risk: r6(g.caution), __dominant_identity_risk: r6(g.dominant), __source_provenance_class: cls, source_authority: cls === 'nqr2_owned_association' ? 'owned_naming_association_nqr1' : 'oewn_typed_relation_nqr2', __project_relation_applicable: true, __project_relation_type: cls, __project_relation_root: anchor, __project_relation_score: SP.snapshot_relation_score, ...extra});
  const mk = (body, snaps) => { const b = {schema_version: '1.0', authority: 'context_supported', authority_tier: SP.authority_tier, permitted_orientations: ['ab', 'ba'], old_aggregate_gate_applied: false, activation_sense_id: '', activation_witness_ids: [], ...body}; const a = {...b, pair_authority_id: `ctxpair_${ahash(b)}`, nqr2_source_rows: snaps}; return contextualPairCompatibilityV1(a).applicable ? a : null; };
  const metricFields = m => ({material_geomean: r6(m.material_geomean), formation_fit: r6(m.formation_fit), redundancy: r6(m.redundancy), role_a: m.role_a, role_b: m.role_b, legacy_pair_score_diagnostic: r6(m.legacy_pair_score), nqr2_role_scope_correction: m.correction});
  const scopeOf = s => `${s?.clause_id || ''}:${s?.list_item_id || ''}`;
                                                                                                                                   
                                                                                                                                     
                                                                                                                                      
                                                                                                                               
                                                                                                                    
  let lexicon = null, lexiconError = '';
  const lex = () => { if (!lexicon && !lexiconError) { try { lexicon = loadStandardInterpretationLexiconV1(root); } catch (e) { lexiconError = String(e?.message || e); } } return lexicon; };
  const briefTokens = (intent?.spans || []).filter(s => s.field === 'brief' && s.span_type === 'token').sort((a, b) => Number(a.start || 0) - Number(b.start || 0) || String(a.id).localeCompare(String(b.id)));
  const frameUnit = s => { const f = frameSpan(s.id); return f ? `${f.clause_id}|${f.list_item_id}` : `${s.clause_id}|${s.list_item_id}`; };
  const boundaryBetween = (left, right) => (frame?.diagnostics?.boundaries || []).some(b => b.before_span === right.id && b.after_span === left.id && b.kind !== 'hyphen');
  const formsOf = s => [...new Set([pk(s.surface), ...(s.lemma_candidates || []).map(c => pk(c.normalized || c.lemma || ''))].filter(Boolean))];
  const attestedCompoundOf = span => {
    const L = lex(); if (!L) return {phrase: '', error: `lexicon_unavailable:${lexiconError}`};
    const i = briefTokens.findIndex(t => t.id === span.id); if (i < 0) return {phrase: ''};
    for (const [left, right] of [[briefTokens[i - 1], span], [span, briefTokens[i + 1]]]) {
      if (!left || !right) continue; const other = left === span ? right : left, fo = frameSpan(other.id);
      if (other.polarity !== 'positive' || (fo && fo.polarity && fo.polarity !== 'positive') || fo?.hygiene || STRUCTURAL.has(pk(other.surface))) continue;
      if (frameUnit(left) !== frameUnit(right) || left.clause_id !== right.clause_id || left.list_item_id !== right.list_item_id || boundaryBetween(left, right)) continue;
      for (const a of formsOf(left)) for (const b of formsOf(right)) { const ph = `${a} ${b}`; if (interpretationSensesV1(L, ph).some(x => x.pos === 'n')) return {phrase: ph, partner_span_id: other.id, position: other === left ? 'head' : 'modifier'}; }
    }
    return {phrase: ''};
  };

                                                                                              
  const owned = ownedAssociationCandidatesNqr2({root, intent, passes, graph, bank, avoid, frame, assoc: ownedAssoc, scoreProposal: q => { const ps = graph?.senseById?.get(String(q.sense_id)), g = suggestionGate(q.lemma, '', {targetSynsets: ps ? [String(ps.synset_id)] : [], targetSenses: [String(q.sense_id)]}); return g.ok ? {eligible: true, material_score: g.material_score, caution: g.caution} : {eligible: false, reason: g.reason}; }});
  for (const r of owned.rejected) reject('nqr2_owned_association', `proposal_${r.reason}`, {term: r.lemma, record_id: r.record_id});
  const boundBySpan = new Map(); for (const a of owned.activations) if ((a.bound_activation_sense_ids || []).length && !boundBySpan.has(a.cue_span_id)) boundBySpan.set(a.cue_span_id, a);

                                 
  const spanInfo = [], infoById = new Map();
  for (const id of Object.keys(frame?.spans || {}).sort((a, b) => Number(spans.get(a)?.start || 0) - Number(spans.get(b)?.start || 0) || a.localeCompare(b))) {
    const span = spans.get(id); if (!span) continue; const why = usableLiteral(span), readings = nqr2SpanReadingsV1(span, {frame, graph, typed}), sel = selectionForSpanNqr2(span, passes);
                                                                                                                                       
                                                                                         
    let role = nqr2SlotRoleV1(frame, id); if (readings.length && readings.every(r => String(r.lexfile) === 'noun.time')) role = 'qualifier';
    let anchor = mroot(span.surface), provenance = 'literal_brief';
    if (!bank?.byTerm?.has(anchor)) { const keys = [...new Set(readings.filter(r => r.via_pertainym).map(r => nk(r.key)))]; if (readings.length && readings.every(r => r.via_pertainym) && keys.length === 1 && bank?.byTerm?.has(keys[0]) && !isAvoided(keys[0])) { anchor = keys[0]; provenance = 'literal_pertainym_base'; } else anchor = ''; }
    let basis = '', basisReadings = [], basisReason = '';
                                                                                                                                     
                                                                                                                                    
                                
    const frozenSlotConflict = sel && (sel.state === 'SELECTED' || sel.state === 'SHARED_EVIDENCE_ONLY') && readings.length > 0 && !(sel.selected_ids || []).some(sid => readings.some(r => r.sense_id === String(sid)));
    if (frozenSlotConflict) basisReason = 'frozen_reading_conflicts_frame_slot';
    if (!frozenSlotConflict && (sel?.state === 'SELECTED' && (sel.selected_ids || []).length === 1 || sel?.state === 'SHARED_EVIDENCE_ONLY')) { basis = 'frozen_selected'; basisReadings = (sel.selected_ids || []).map(sid => { const s = graph?.senseById?.get(String(sid)); return s ? {sense_id: String(sid), key: pk(sel.lexical_key || s.key), synset_id: String(s.synset_id), pos: String(s.pos), lexfile: String(s.lexfile), via_pertainym: ''} : null; }).filter(Boolean); basisReason = `frozen_${sel.state.toLowerCase()}`; }
    else if (boundBySpan.has(id)) { const act = boundBySpan.get(id); basis = 'owned_record_reading'; basisReadings = act.bound_activation_sense_ids.map(sid => { const s = graph?.senseById?.get(sid); return s ? {sense_id: sid, key: pk(s.key), synset_id: String(s.synset_id), pos: String(s.pos), lexfile: String(s.lexfile), via_pertainym: ''} : null; }).filter(Boolean); basisReason = `owned_record:${act.record_id}`; }
    else if (readings.length) { basis = 'sense_consensus'; basisReadings = readings; basisReason = (frozenSlotConflict ? 'frozen_reading_conflicts_frame_slot;' : '') + (readings.length === 1 ? 'single_slot_compatible_reading' : `consensus_over_${readings.length}_slot_compatible_readings`); }
    else basisReason = 'no_slot_compatible_reading';
    const info = {span, id, role, why, anchor, provenance, readings, sel, basis, basisReadings, basisReason}; spanInfo.push(info); infoById.set(id, info);
  }

  const cands = [];                                                   
                      
  for (const rel of frame?.relations || []) {
    const cls = 'nqr2_literal_pair', ia = infoById.get(rel.from_span), ib = infoById.get(rel.to_span), base = {relation_id: rel.id, relation_type: rel.type};
    if (rel.polarity !== 'positive' || rel.authority !== 'nqr2_literal_structure') { reject(cls, 'relation_not_positive_nqr2_literal_structure', base); continue; }
    if (rel.attachment === 'ambiguous') { reject(cls, 'ambiguous_attachment', base); continue; }
    if (!ia || !ib) { reject(cls, 'span_missing', base); continue; }
    const wa = ia.why, wb = ib.why; if (wa || wb) { reject(cls, `literal_unusable:${wa || wb}`, {...base, a: ia.span.surface, b: ib.span.surface}); continue; }
    const a = mroot(ia.span.surface), b = mroot(ib.span.surface);
    if (!bank?.byTerm?.has(a) || !bank?.byTerm?.has(b)) { reject(cls, 'literal_not_lexically_attested', {...base, a, b}); continue; }
    if (GENERIC_CATEGORY.has(a) || GENERIC_CATEGORY.has(b)) { reject(cls, 'generic_category_literal', {...base, a, b}); continue; }
    if (a === b) { reject(cls, 'same_term', {...base, a, b}); continue; }
    const fam = nqr2StemFamilyV1(a, b, graph); if (fam) { reject(cls, `stem_or_derivation_family:${fam}`, {...base, a, b}); continue; }
    const aMat = materialRow(a), bMat = materialRow(b), aRole = literalRoleRow(aMat, ia.sel, ia.readings), bRole = literalRoleRow(bMat, ib.sel, ib.readings), m = metrics(a, b, aMat, bMat, aRole.row, bRole.row, ia.role, ib.role, foodOnly(ia.sel, ia.readings), foodOnly(ib.sel, ib.readings));
    if (!m.eligible) { reject(cls, `contextual_thresholds_fail:${m.fails.join('|')}`, {...base, a, b, ...metricFields(m)}); continue; }
    const aSel = ia.sel?.state === 'SELECTED' && ia.sel.selected_ids.length === 1 ? graph?.senseById?.get(String(ia.sel.selected_ids[0])) : null, bSel = ib.sel?.state === 'SELECTED' && ib.sel.selected_ids.length === 1 ? graph?.senseById?.get(String(ib.sel.selected_ids[0])) : null;
    const auth = mk({authority_kind: cls, source_a: a, source_b: b, source_a_sense_id: String(aSel?.sense_id || ''), source_b_sense_id: String(bSel?.sense_id || ''), source_a_synset_id: String(aSel?.synset_id || ''), source_b_synset_id: String(bSel?.synset_id || ''), source_a_provenance: aSel ? 'literal_verified' : 'literal_brief_sense_unresolved', source_b_provenance: bSel ? 'literal_verified' : 'literal_brief_sense_unresolved', literal_source_sense_ids: [aSel?.sense_id, bSel?.sense_id].filter(Boolean).map(String).sort(), witness_ids: [`nqr2_literal_relation:${rel.id}`, `nqr2_rule:${rel.rule_id || ''}`, ...[...new Set(rel.evidence_span_ids || [rel.from_span, rel.to_span])].map(x => `span:${x}`)].sort(), activating_span_ids: [...new Set(rel.evidence_span_ids || [rel.from_span, rel.to_span])].map(String).sort(), scope: scopeOf(ia.span), relation_type: String(rel.type), semantic_direction: 'a_to_b', function_id: `nqr2_literal_pair:${rel.type}`, proposal_sense_id: '', ...metricFields(m),
      nqr2_class: cls, nqr2_reading_basis: 'literal_no_sense_commitment', nqr2_relation: String(rel.type), nqr2_relation_class: 'literal_structure', nqr2_source_sense_ids: [], nqr2_target_synset: '', nqr2_target_synsets: [], nqr2_frame_relation_id: String(rel.id), nqr2_rule_id: String(rel.rule_id || ''), nqr2_anchor_span_id: ia.id, nqr2_partner_span_id: ib.id, nqr2_anchor_role: ia.role, nqr2_partner_role: ib.role, nqr2_role_rows: `${aRole.source}|${bRole.source}`, nqr2_frame_policy_id: String(frame.policy_id || '')}, {a: anchorSnapshot(a, cls), b: anchorSnapshot(b, cls)});
    if (auth) cands.push({cls, priority: 0, authority: auth, term: null, anchorId: ia.id});
  }

                        
  const typedCount = {frozen_selected: 0, sense_consensus: 0, owned_record_reading: 0}, consensusSpans = {attempted: 0, with_targets: 0};
  for (const info of spanInfo) {
    const cls = 'nqr2_typed_relation', base = {anchor_span_id: info.id, anchor_surface: info.span.surface};
    if (info.why) { reject(cls, `anchor_unusable:${info.why}`, base); continue; }
    if (!SP.anchor_roles.includes(info.role)) { reject(cls, `anchor_role_not_eligible:${info.role}`, base); continue; }
    if (!info.anchor) { reject(cls, 'anchor_not_lexically_attested', base); continue; }
    if (GENERIC_CATEGORY.has(info.anchor)) { reject(cls, 'generic_category_anchor', {...base, anchor: info.anchor}); continue; }
    { const cp = attestedCompoundOf(info.span); if (cp.error) { reject(cls, `compound_check_unavailable:${cp.error}`, {...base, anchor: info.anchor}); continue; } if (cp.phrase) { reject(cls, `anchor_in_attested_multiword_noun:${cp.phrase}`, {...base, anchor: info.anchor, position: cp.position, partner_span_id: cp.partner_span_id}); continue; } }                                     
    if (!info.basis) { reject(cls, `no_reading_basis:${info.basisReason}`, {...base, anchor: info.anchor}); continue; }
                                                                                  
    const perReading = info.basisReadings.map(rd => {
      const m = new Map(), put = (k, w) => { if (!m.has(k)) m.set(k, w); };
      const ws = (graph?.witnessByKey?.get(rd.key) || []).flatMap(r => r.witnesses || []).filter(w => String(w.source_sense_id) === rd.sense_id).sort((x, y) => String(x.relation_type).localeCompare(String(y.relation_type)) || String(x.target_lemma).localeCompare(String(y.target_lemma)) || String(x.target_synset_id).localeCompare(String(y.target_synset_id)));
      for (const w of ws) { const c = SP.typed_relation_classes[w.relation_type]; if (!c || c === 'domain_topic' || (w.relation_kind === 'synset' && w.relation_type === 'hyponym')) continue; put(`${c}|${w.target_lemma}`, {relation_type: String(w.relation_type), relation_kind: String(w.relation_kind), target: String(w.target_lemma), target_sense_id: String(w.target_sense_id || ''), target_synset_id: String(w.target_synset_id || ''), source_sense_id: rd.sense_id, source_key: rd.key, topic: null}); }
      const ts = typed.bySense.get(rd.sense_id)?.topic_synset, topic = ts ? typed.byTopic.get(ts) : null;
      if (topic) for (const mb of topic.members) put(`domain_topic|${mb.key}`, {relation_type: 'has_domain_topic', relation_kind: 'synset', target: mb.key, target_sense_id: mb.sense_id, target_synset_id: mb.synset, target_pos: mb.pos, target_lexfile: mb.lexfile, source_sense_id: rd.sense_id, source_key: rd.key, topic});
      return m;
    });
    if (info.basis === 'sense_consensus') consensusSpans.attempted++;
    const common = perReading.length ? [...perReading[0].keys()].filter(k => perReading.every(m => m.has(k))).sort() : [];
    if (!common.length) { reject(cls, info.basisReadings.length > 1 ? 'no_target_reached_from_every_reading' : 'no_typed_target', {...base, anchor: info.anchor, basis: info.basis, readings: info.basisReadings.length}); continue; }
    if (info.basis === 'sense_consensus') consensusSpans.with_targets++;
    const aMat = materialRow(info.anchor), aRole = literalRoleRow(aMat, info.basis === 'frozen_selected' ? info.sel : null, info.basisReadings);
    for (const k of common) {
      const ws = perReading.map(m => m.get(k)), w0 = ws[0], term = w0.target, domain = w0.relation_type === 'has_domain_topic', synsets = [...new Set(ws.map(w => w.target_synset_id).filter(Boolean))].sort();
      const topicDenied = domain ? ws.find(w => w.topic?.denied)?.topic : null, g = suggestionGate(term, info.anchor, {domain, topic: topicDenied || w0.topic, targetSynsets: synsets, targetSenses: [...new Set(ws.map(w => w.target_sense_id).filter(Boolean))]});
      if (!g.ok) { reject(cls, g.reason, {...base, anchor: info.anchor, term, relation: w0.relation_type, basis: info.basis}); continue; }
                                                                                                                                        
      const tSenses = ws.map(w => w.target_sense_id ? graph?.senseById?.get(w.target_sense_id) : (graph?.metaByKey?.get(term) || []).flatMap(e => e.senses || []).find(s => String(s.synset_id) === w.target_synset_id)).filter(Boolean);
      const tLex = [...new Set(tSenses.map(s => `${s.pos}|${s.lexfile}`))], bMat = materialRow(term), bRole = tLex.length === 1 ? senseRoleRow(tSenses[0], bMat) : bMat;
      const m = metrics(info.anchor, term, aMat, bMat, aRole.row, bRole, info.role, null, foodOnly(info.basis === 'frozen_selected' ? info.sel : null, info.basisReadings));
      if (!m.eligible) { reject(cls, `contextual_thresholds_fail:${m.fails.join('|')}`, {...base, anchor: info.anchor, term, relation: w0.relation_type, basis: info.basis, ...metricFields(m)}); continue; }
      const aSense = info.basis === 'frozen_selected' && info.basisReadings.length === 1 ? graph?.senseById?.get(info.basisReadings[0].sense_id) : null, tSenseIds = [...new Set(ws.map(w => w.target_sense_id).filter(Boolean))].sort();
      const witnessIds = ws.map(w => `oewn:${w.source_sense_id}:${w.relation_type}:${w.target_sense_id || w.target_synset_id}`), topicIds = [...new Set(ws.map(w => w.topic?.synset).filter(Boolean))].sort();
      const auth = mk({authority_kind: cls, source_a: info.anchor, source_b: nk(term), source_a_sense_id: String(aSense?.sense_id || ''), source_b_sense_id: tSenseIds.length === 1 ? tSenseIds[0] : '', source_a_synset_id: String(aSense?.synset_id || ''), source_b_synset_id: synsets.length === 1 ? synsets[0] : '', source_a_provenance: info.basis === 'frozen_selected' ? 'literal_verified' : info.basis === 'owned_record_reading' ? 'literal_owned_record_reading' : info.provenance === 'literal_pertainym_base' ? 'literal_pertainym_base_sense_consensus' : 'literal_brief_sense_consensus', source_b_provenance: 'nqr2_typed_oewn_suggestion', literal_source_sense_ids: info.basisReadings.map(r => r.sense_id).sort(), witness_ids: [...new Set([...witnessIds, ...(domain ? [`nqr2_typed_asset:${typed.file_sha256}`] : []), `span:${info.id}`])].sort(), activating_span_ids: [info.id], scope: scopeOf(info.span), relation_type: w0.relation_type, semantic_direction: 'literal_to_typed_oewn_suggestion', function_id: `nqr2_typed_relation:${k.split('|')[0]}`, proposal_sense_id: tSenseIds.length === 1 ? tSenseIds[0] : '', ...metricFields(m),
        nqr2_class: cls, nqr2_reading_basis: info.basis, nqr2_basis_reason: info.basisReason, nqr2_relation: w0.relation_type, nqr2_relation_class: k.split('|')[0], nqr2_source_sense_ids: info.basisReadings.map(r => r.sense_id).sort(), nqr2_pertainym_source_sense_ids: info.basisReadings.map(r => r.via_pertainym).filter(Boolean).sort(), nqr2_target_synset: synsets.length === 1 ? synsets[0] : '', nqr2_target_synsets: synsets, nqr2_target_sense_ids: tSenseIds, nqr2_topic_synsets: topicIds, nqr2_frame_relation_id: '', nqr2_rule_id: String(frame?.roles?.[info.id]?.rule_id || ''), nqr2_anchor_span_id: info.id, nqr2_anchor_role: info.role, nqr2_anchor_provenance: info.provenance, nqr2_role_rows: `${aRole.source}|${tLex.length === 1 ? 'target_sense_lexfile' : 'row_union'}`, nqr2_frame_policy_id: String(frame.policy_id || ''), nqr2_typed_asset_sha256: typed.file_sha256},
        {a: anchorSnapshot(info.anchor, cls), b: suggestionSnapshot(cls, info.anchor, g, {__nqr2_relation: w0.relation_type, __nqr2_reading_basis: info.basis, __nqr2_target_synsets: synsets, __project_relation_evidence: `NQR2 ${info.anchor}[${info.basis}] -${w0.relation_type}-> ${nk(term)}`})});
      if (auth) cands.push({cls, priority: 1, authority: auth, term: nk(term), anchorId: info.id, anchorStart: Number(info.span.start || 0), material: g.material_score});
    }
  }

                           
  for (const c of owned.candidates) {
    const cls = 'nqr2_owned_association', proposal = c.proposal.lemma, pSense = graph?.senseById?.get(c.proposal.sense_id), base = {record_id: c.record_id, term: proposal};
    if (!pSense) { reject(cls, 'proposal_sense_absent', base); continue; }
    for (const sid of (c.activation.anchor_span_ids || []).filter(i => i === c.activation.cue_span_id || i === c.activation.partner_span_id)) {
      const info = infoById.get(sid), span = spans.get(sid); if (!span) continue; if (info && !SP.owned_anchor_roles.includes(info.role)) { reject(cls, `anchor_role_not_material:${info.role}`, {...base, anchor_span_id: sid}); continue; } const why = info ? info.why : usableLiteral(span); if (why) { reject(cls, `anchor_unusable:${why}`, {...base, anchor_span_id: sid}); continue; }
      const anchor = info?.anchor || ''; if (!anchor || !bank?.byTerm?.has(anchor)) { reject(cls, 'anchor_not_lexically_attested', {...base, anchor_span_id: sid}); continue; }
      const g = suggestionGate(proposal, anchor, {targetSynsets: [String(pSense.synset_id)], targetSenses: [String(pSense.sense_id)]}); if (!g.ok) { reject(cls, g.reason, {...base, anchor}); continue; }
      const aMat = materialRow(anchor), bMat = materialRow(proposal), aRole = literalRoleRow(aMat, info.sel, info.readings), m = metrics(anchor, proposal, aMat, bMat, aRole.row, senseRoleRow(pSense, bMat), info.role, null, foodOnly(info.sel, info.readings));
      if (!m.eligible) { reject(cls, `contextual_thresholds_fail:${m.fails.join('|')}`, {...base, anchor, ...metricFields(m)}); continue; }
      const aSense = info.sel?.state === 'SELECTED' && info.sel.selected_ids.length === 1 ? graph?.senseById?.get(String(info.sel.selected_ids[0])) : null;
      const auth = mk({authority_kind: cls, source_a: anchor, source_b: proposal, source_a_sense_id: String(aSense?.sense_id || ''), source_b_sense_id: String(pSense.sense_id || ''), source_a_synset_id: String(aSense?.synset_id || ''), source_b_synset_id: String(pSense.synset_id || ''), source_a_provenance: aSense ? 'literal_verified' : 'literal_brief_sense_unresolved', source_b_provenance: 'owned_naming_association_nqr1', literal_source_sense_ids: aSense ? [String(aSense.sense_id)] : [], witness_ids: [`owned_association_nqr1:${c.record_id}:${c.proposal.sense_id}`, `asset:${owned.asset.file_sha256}`, ...(c.activation.evidence_span_ids || []).map(i => `span:${i}`)].sort(), activating_span_ids: [...new Set(c.activation.evidence_span_ids || [])].map(String).sort(), scope: scopeOf(span), relation_type: String(c.activation.relation_type || ''), semantic_direction: 'literal_to_owned_suggestion', function_id: c.record_id, proposal_sense_id: String(c.proposal.sense_id), ...metricFields(m),
        nqr2_class: cls, nqr2_reading_basis: 'owned_activation_no_sense_commitment', nqr2_relation: String(c.activation.relation_type || ''), nqr2_relation_class: 'owned_association', nqr2_source_sense_ids: aSense ? [String(aSense.sense_id)] : [], nqr2_target_synset: String(pSense.synset_id || ''), nqr2_target_synsets: [String(pSense.synset_id || '')], nqr2_frame_relation_id: c.activation.relation_source === 'frame' ? String(c.activation.relation_id).replace(/^frame:/, '') : '', nqr2_rule_id: String(c.activation.path || ''), nqr2_anchor_span_id: sid, nqr2_anchor_role: info.role, nqr2_role_rows: `${aRole.source}|proposal_sense_lexfile`, nqr2_frame_policy_id: String(frame.policy_id || ''), nqr2_record_id: c.record_id, nqr2_record_hash: c.record_hash, nqr2_activation_path: c.activation.path, nqr2_cue_span_id: c.activation.cue_span_id, nqr2_partner_span_id: c.activation.partner_span_id, nqr2_owned_asset_sha256: owned.asset.file_sha256},
        {a: anchorSnapshot(anchor, cls), b: suggestionSnapshot(cls, anchor, g, {__nqr2_record_id: c.record_id, __nqr2_proposal_sense_id: c.proposal.sense_id, __project_relation_evidence: `NQR2 owned association ${c.record_id}:${c.activation.path}->${c.proposal.sense_id}`})});
      if (auth) cands.push({cls, priority: 2, authority: auth, term: proposal, anchorId: sid, anchorStart: Number(span.start || 0), material: g.material_score});
    }
  }

                                                                                                                                    
                                                                                                
  const pairKey = a => [a.source_a, a.source_b].sort().join('|'), seenPairs = new Set((baseAuthorities || []).map(pairKey)), kept = [];
  const basisRank = a => ['frozen_selected', 'owned_record_reading', 'sense_consensus'].indexOf(a.nqr2_reading_basis);
  cands.sort((x, y) => x.priority - y.priority || basisRank(x.authority) - basisRank(y.authority) || Number(y.authority.material_geomean) - Number(x.authority.material_geomean) || Number(y.authority.formation_fit) - Number(x.authority.formation_fit) || x.authority.source_a.localeCompare(y.authority.source_a) || x.authority.source_b.localeCompare(y.authority.source_b) || x.authority.pair_authority_id.localeCompare(y.authority.pair_authority_id));
  for (const c of cands) { const k = pairKey(c.authority); if (seenPairs.has(k)) { reject(c.cls, 'pair_already_authorized', {anchor: c.authority.source_a, term: c.authority.source_b}); continue; } seenPairs.add(k); kept.push(c); }
                                                                                                                                  
                                                                                       
  { const reps = [], variantOf = new Map(); for (const c of kept) { if (!c.term || variantOf.has(c.term) || reps.includes(c.term)) continue; const r = reps.find(x => nqr2OrthographicVariantV1(x, c.term)); if (r) variantOf.set(c.term, r); else reps.push(c.term); }
    for (let i = kept.length - 1; i >= 0; i--) { const c = kept[i]; if (c.term && variantOf.has(c.term)) { reject(c.cls, `orthographic_variant_of_suggestion:${variantOf.get(c.term)}`, {anchor: c.authority.source_a, term: c.term}); kept.splice(i, 1); } } }
  const groups = new Map(); for (const c of kept.filter(x => x.term)) { const g = `${String(c.anchorStart).padStart(8, '0')}|${c.anchorId}|${c.priority}`; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(c); }
  const gl = [...groups.keys()].sort().map(k => [...new Set(groups.get(k).sort((x, y) => y.material - x.material || x.term.localeCompare(y.term)).map(x => x.term))]), selected = [];
  for (let round = 0, more = true; more && selected.length < SP.max_suggestion_terms; round++) { more = false; for (const g of gl) { if (round < g.length) { more = true; if (selected.length < SP.max_suggestion_terms && !selected.includes(g[round])) selected.push(g[round]); } } }
  const sel = new Set(selected), final = [];
  for (const c of kept) { if (c.term && !sel.has(c.term)) { reject(c.cls, 'suggestion_term_cap', {anchor: c.authority.source_a, term: c.term}); continue; } final.push(c.authority); }
  const authorities = sortContextualAuthoritiesNqr2(final);
  const root_hygiene = (frame?.dropped_roots || []).map(d => ({span_id: String(d.span_id || ''), surface: String(d.surface || ''), term: nk(d.surface), reason: String(d.reason || '')})).filter(d => d.term).sort((a, b) => a.term.localeCompare(b.term) || a.span_id.localeCompare(b.span_id));
  const byClass = Object.fromEntries(SP.classes.map(c => [c, authorities.filter(a => a.nqr2_class === c).length])), byBasis = {}; for (const a of authorities) byBasis[a.nqr2_reading_basis] = (byBasis[a.nqr2_reading_basis] || 0) + 1;
  for (const a of authorities) if (a.nqr2_class === 'nqr2_typed_relation') typedCount[a.nqr2_reading_basis]++;
  const rejectionCounts = {}; for (const r of rejected) { const k = `${r.class}:${String(r.reason).split(':')[0]}`; rejectionCounts[k] = (rejectionCounts[k] || 0) + 1; }
  return {authorities, suggestion_terms: selected, root_hygiene, diagnostics: {policy_id: SP.policy_id, enabled: true, status: 'OK', frame_error: '',
    frame: {policy_id: String(frame.policy_id || ''), intent_sha256: String(frame.intent_sha256 || ''), category_head: frame.category_head || null, relations: (frame.relations || []).map(r => ({id: r.id, type: r.type, from: r.from_span, to: r.to_span, attachment: r.attachment, rule_id: r.rule_id})), roles: Object.fromEntries(Object.entries(frame.roles || {}).map(([k, v]) => [k, v?.role || ''])), dropped_roots: root_hygiene},
    typed_asset: {asset_id: typed.asset_id, file_sha256: typed.file_sha256}, owned_asset: owned.asset, owned_record_states: owned.record_states, owned_activations: owned.activations.map(a => ({record_id: a.record_id, path: a.path, cue: a.cue_surface, partner: a.partner_surface, relation_type: a.relation_type, relation_source: a.relation_source, anchor_span_ids: a.anchor_span_ids, bound_activation_sense_ids: a.bound_activation_sense_ids})),
    spans: spanInfo.map(i => ({span_id: i.id, surface: i.span.surface, role: i.role, usable: !i.why, unusable_reason: i.why, anchor: i.anchor, anchor_provenance: i.anchor ? i.provenance : '', frozen_state: i.sel?.state || 'UNKNOWN', slot_readings: i.readings.map(r => r.sense_id), basis: i.basis, basis_reason: i.basisReason, basis_readings: i.basisReadings.map(r => r.sense_id)})),
    counts: {authorities: authorities.length, by_class: byClass, by_basis: byBasis, typed_by_basis: typedCount, sense_consensus_spans: consensusSpans, suggestion_terms: selected.length, candidates_before_dedupe: cands.length, rejected: rejected.length, rejection_reasons: Object.fromEntries(Object.entries(rejectionCounts).sort())},
    cap: {max_suggestion_terms: SP.max_suggestion_terms, used: selected.length}, rejected,
    ordinary_reservoir_injection: false, returns_source_rows: false, sense_states_changed: false, never_selected: true}};
}
