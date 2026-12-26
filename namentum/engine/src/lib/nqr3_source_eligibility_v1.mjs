                                                                                                                               
                                                                                                                              
                                                                                                                              
                                                                                                                     
                                                                                                                                         
                                                                                                                                         
                                                                                                                                  
                                                                                                                              
                                                                       
                                                                                                                                    
                                                                                    
                                                                                                                           
                                                                          
                                                                                                                          
                                                                                                                                        
                                                                               
                                                                                                                                     
                                                                                                                                       
                                                                                                                                     
                                                                                                                                    
                                                                                                                                    
                                                                                                                     
                                                                                                                                         
                                                                                                  
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    
import crypto from 'node:crypto';
import {normalizeName, clamp, levenshtein} from './text.mjs';
import {interpretationPhraseKeyV1, loadStandardInterpretationLexiconV1} from './standard_interpretation_lexicon_v1.mjs';
import {pairFormationFitV1, pairConceptEvidenceV1, namingRoleV1} from './standard_concept_pair_v1.mjs';
import {CONTEXTUAL_PAIR_POLICY_V1, contextualPairCompatibilityV1} from './standard_contextual_pair_v1.mjs';
import {buildBriefFrameNqr2} from './nqr2_brief_frame_v1.mjs';
import {nqr31PersonOnlyDecisionV1} from './nqr31_person_anchor_v1.mjs';
import {loadTypedRelationsNqr2, registerTagsNqr2} from './nqr2_typed_relations_v1.mjs';
import {buildNqr31SenseContextV1, nqr31JudgeWitnessV1} from './nqr31_sense_consistency_v1.mjs';
import {nqr31FillerReasonV1} from './nqr31_filler_v1.mjs';
import {ownedAssociationCandidatesNqr2, selectionForSpanNqr2} from './nqr2_owned_associations_v2.mjs';
import {interpretationSensesV1} from './standard_interpretation_lexicon_v1.mjs';
import {loadBrandSafetyPolicy, brandSafetySignals} from './brand_safety_v1.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {loadCmuDict} from './cmudict.mjs';
import {loadHunspellLexicon, lexicalInflectionRisk} from './lexical_intelligence.mjs';
import {NQR2_SUPPLY_POLICY, nqr2SlotRoleV1, nqr2SlotLicenseV1, nqr2SpanReadingsV1, nqr2StemFamilyV1, sortContextualAuthoritiesNqr2, nqr2SuggestionBrandSafetyV1, nqr2SuggestionBrandSafetyCheckV1, nqr2OrthographicVariantV1} from './nqr2_supply_v1.mjs';


                                                                                                                                  
                                                                                                                                      
                                                                                                                                     
                                                                                                                          
                                                                                                                                    
                                                                                                                                      
                                                                                                                         
                                                                                                                             
                                                                                                                                     
                                                                                                                                 
                                                                                                                               
const P = CONTEXTUAL_PAIR_POLICY_V1;
const NQR2_SUPPLY_POLICY_TEXT_KEPT_FOR_LINEAGE = Object.freeze({policy_id: 'NQR2_SUPPLY_V1', schema_version: '1.0', default_enabled: false,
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
export const NQR3_SOURCE_ELIGIBILITY_POLICY = Object.freeze({...NQR2_SUPPLY_POLICY, policy_id: 'NQR3_SOURCE_ELIGIBILITY_V1', schema_version: '1.0', derived_from: 'NQR2_SUPPLY_V1', default_enabled: false,
  classes: Object.freeze(['nqr3_literal_pair', 'nqr3_typed_relation', 'nqr3_owned_association']),
  reading_bases: Object.freeze(['frozen_selected', 'owned_record_reading', 'sense_consensus', 'plural_reading_support']),
                                                                                                                           
  anchor_roles: Object.freeze(['category', 'domain', 'object', 'activity', 'setting', 'modifier']),
  owned_anchor_roles: Object.freeze(['category', 'domain', 'object', 'activity', 'setting', 'modifier']),
                                                                                                                                     
                                                                                                                                         
                                                                                                 
  material_gate: Object.freeze({id: 'NQR3_LITERAL_ANCHOR_MATERIAL_V1', donor_min: .70, anchor_min: .48, formation_fit_min: .58, redundancy_max: .14}),
                                          
  anchor: Object.freeze({material_min: .48, caution_below: .68, dominant_below: .80, letters: '^[a-z]{3,12}$', base_preference: 'inflection_plural_or_3sg', attestation: Object.freeze(['oewn_2025_interpretation', 'cmu_and_hunspell']), person_only: 'never_anchor', material_basis: 'frozen_brand_material_over_slot_licensed_readings'}),
              
  plural_reading_min_share: .5,
              
  food_scope_rule: 'any_slot_licensed_reading_food_or_substance'});
const SP = NQR3_SOURCE_ELIGIBILITY_POLICY, LETTERS = new RegExp(SP.suggestion.letters), ANCHOR_LETTERS = new RegExp(SP.anchor.letters);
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

                                                                        
                                                                                                                                    

                                                                                                                                  
                                                                                                                                     
                                                                                                                
const NQR3_BANK_FAMILY = (pos, lf) => { const x = String(lf || ''); if (pos === 'v') return 'action'; if (pos === 'a' || pos === 's') return 'descriptor'; if (/noun\.(plant|animal|substance|phenomenon)/.test(x)) return 'natural'; if (/noun\.(artifact|object|food|body|location|shape)/.test(x)) return 'concrete'; if (/noun\.(attribute|state|cognition|feeling|motive|time|relation|act|process|communication|quantity|group|possession|event)/.test(x)) return 'abstract'; return 'general'; };
const nqr3LengthUtility = n => { const L = n.length; if (L < 3 || L > 12) return 0; if (L >= 5 && L <= 8) return 1; if (L === 4 || L === 9) return .88; if (L === 3 || L === 10) return .70; return .52; };
const nqr3DerivationRisk = (n, lf) => { let r = 0; if (/(?:ization|isation|ologist|ological|fulness|lessness|ability|ibility|aceous|ectomy|phobia|philic|genic|oidal|iform)$/.test(n)) r = .90; else if (/(?:ically|ously|ively|atively|ation|ition|ology|ometry|opathy|ative|itive|escent|arian)$/.test(n)) r = .72; else if (/(?:ness|ment|ingly|ally|ously|able|ible|ary|ory)$/.test(n)) r = .38; if (/noun\.(body|substance)/.test(String(lf || '')) && /(?:itis|osis|ase|oma|ium|ide)$/.test(n)) r = Math.max(r, .58); return r; };
const NQR3_PHYSICAL = /noun\.(artifact|object|substance|plant|animal|body|shape|food)|noun\.natural/i, NQR3_ABSTRACT = /noun\.(cognition|communication|attribute|state|relation|time)|verb\./i;                                                        
const NQR3_NEUTRAL_REL = 'data/intelligence/derived/OEWN_NEUTRAL_EVIDENCE_V1.jsonl', NQR3_NEUTRAL_CACHE = new Map(), NQR3_LEX_CACHE = new Map();
                                                                                                                             
export function nqr3NeutralEvidenceRowsV1(root, keys) {
  const k = String(root || ''); if (!NQR3_NEUTRAL_CACHE.has(k)) NQR3_NEUTRAL_CACHE.set(k, new Map());
  const cache = NQR3_NEUTRAL_CACHE.get(k), want = [...new Set((keys || []).map(nk).filter(x => x && !cache.has(x)))];
  if (want.length) { const set = new Set(want); let text = ''; try { text = fs.readFileSync(path.join(String(root || ''), NQR3_NEUTRAL_REL), 'utf8'); } catch { text = ''; }
    for (const line of text.split(/\r?\n/)) { const i = line.indexOf('"lemma":"'); if (i < 0) continue; const j = line.indexOf('"', i + 9), lem = line.slice(i + 9, j); if (!set.has(lem) || cache.has(lem)) continue; try { cache.set(lem, JSON.parse(line)); } catch {                               } }
    for (const w of want) if (!cache.has(w)) cache.set(w, null); }
  return new Map((keys || []).map(x => [nk(x), cache.get(nk(x)) || null]));
}
                                                                                                                            
export function nqr3LexiconsV1(root) {
  const k = String(root || ''); if (NQR3_LEX_CACHE.has(k)) return NQR3_LEX_CACHE.get(k);
  let cmu = null, hun = null, error = ''; try { cmu = loadCmuDict(root); } catch (e) { error += 'cmu:' + String(e?.message || e) + ';'; } try { hun = loadHunspellLexicon(root); } catch (e) { error += 'hunspell:' + String(e?.message || e); }
  const v = {cmu, hun, error}; NQR3_LEX_CACHE.set(k, v); return v;
}
                                                                                                                       
export function nqr3LiteralBankRowV1(key, {bank, root, senses = [], neutral = null}) {
  const term = nk(key); if (bank?.byTerm?.has(term)) return {row: bank.byTerm.get(term), basis: 'bank_row'};
  const lex = nqr3LexiconsV1(root), hun = lex.hun, cf = hun?.caseForms?.get(term), lower = Boolean(cf?.lower);
  const pos = neutral ? String(neutral.oewn_neutral_pos || '').split('|')[0] : [...new Set(senses.map(s => String(s.pos || '')))].sort()[0] || '';
  const lfs = neutral ? String(neutral.oewn_neutral_lexfiles || '') : [...new Set(senses.map(s => String(s.lexfile || '')).filter(Boolean))].sort().join('|');
  const count = neutral ? Math.max(1, Number(neutral.oewn_neutral_sense_count || 1)) : Math.max(1, senses.length || 1);
  const lfList = lfs.split('|').filter(Boolean), phys = neutral ? Number(neutral.oewn_neutral_physical_semantic || 0) : (lfList.some(x => NQR3_PHYSICAL.test(x)) ? .76 : 0), abs = neutral ? Number(neutral.oewn_neutral_abstract_semantic || 0) : (lfList.some(x => NQR3_ABSTRACT.test(x)) ? .62 : 0);
  const infl = hun ? Number(lexicalInflectionRisk(term, hun, 'real')?.risk || 0) : 0, deriv = nqr3DerivationRisk(term, lfs), spec = clamp(1 - Math.max(0, count - 1) / 14);
  const utility = clamp(.43 * nqr3LengthUtility(term) + .25 * spec + .16 * (lower ? 1 : 0) + .08 * phys + .08 * abs - .22 * infl - .18 * deriv);
  const waived = lfList.filter(x => ['noun.person', 'adj.pert', 'adj.ppl'].includes(x));
  return {row: {term, source_family: NQR3_BANK_FAMILY(pos, lfs), pos, lexfiles: lfs, sense_count: String(count), physical_semantic: String(phys), abstract_semantic: String(abs), hunspell_lowercase_attested: lower ? 'true' : 'false', inflection_risk: infl.toFixed(6), derivation_risk: deriv.toFixed(6), source_utility: utility.toFixed(6), source_authority: neutral ? 'nqr3_literal_oewn_neutral_evidence' : senses.length ? 'nqr3_literal_oewn_interpretation' : 'nqr3_literal_cmu_hunspell', license: senses.length || neutral ? 'CC-BY-4.0' : 'CMUdict/SCOWL', nqr3_bank_formula: 'build_generic_lexical_bank_v1', nqr3_lexfile_exclusion_waived: waived.join('|')}, basis: neutral ? 'bank_formula_over_oewn_neutral_evidence' : senses.length ? 'bank_formula_over_oewn_interpretation_readings' : 'bank_formula_cmu_hunspell_only'};
}
                                                                                                                      
export function nqr3ScopedRowV1(row, readings) {
  if (!readings?.length) return {...row};
  const lfs = [...new Set(readings.map(r => String(r.lexfile || '')).filter(Boolean))].sort(), poses = [...new Set(readings.map(r => String(r.pos || '')))].sort((a, b) => ['n', 'v', 'a', 's', 'r'].indexOf(a) - ['n', 'v', 'a', 's', 'r'].indexOf(b));
  const pos = poses[0] || String(row?.pos || ''), lf = lfs.join('|');
  return {...row, pos, lexfiles: lf, source_family: NQR3_BANK_FAMILY(pos, lf), nqr3_scoped_from_readings: readings.map(r => String(r.sense_id)).sort().join('|')};
}
                                                                                                                                 
                                                                                                                                  
                           
export function nqr3LiteralKeyV1(span, {frame, graph, selectedKeys = []}) {
  const lic = nqr2SlotLicenseV1(frame, span.id, span.surface), per = [];
  for (const c of span.lemma_candidates || []) { const all = (c.sense_ids || []).map(id => graph?.senseById?.get(String(id))).filter(Boolean); per.push({key: pk(c.normalized || c.lemma || ''), kind: String(c.kind || ''), all, licensed: all.filter(lic)}); }
                                                                                                                                       
                                                                                                                                         
                                                                                     
  const sel = new Set((selectedKeys || []).map(x => pk(x))), withLic = per.filter(p => p.licensed.length), exact = per.find(p => p.kind === 'exact_form');
  const base = per.filter(p => p.kind === 'inflection_plural_or_3sg' && p.licensed.length).sort((x, y) => y.key.length - x.key.length || x.key.localeCompare(y.key))[0];
  const pick = withLic.find(p => sel.has(p.key)) || (exact && exact.licensed.length ? exact : null) || base || withLic[0] || null, anySenses = per.some(p => p.all.length);
  return {pick, per, anySenses, readings: pick ? pick.licensed.map(s => ({sense_id: String(s.sense_id), key: pk(s.key || pick.key), synset_id: String(s.synset_id), pos: String(s.pos), lexfile: String(s.lexfile)})).sort((a, b) => a.sense_id.localeCompare(b.sense_id)) : [], all: pick ? pick.all : []};
}
const NQR3_FOOD = new Set(['noun.food', 'noun.substance']);
                                                                                                                             
                                                                   
export const NQR3_HARD_REGISTER = new Set(['racism', 'disparagement', 'aspersion_slur', 'ethnic_slur', 'obscenity']);
                                                                                                                                          
export const NQR3_SLUR_REGISTER = new Set(['racism', 'aspersion_slur', 'ethnic_slur']);
                                                                                                                                          
                                                                                                                                      
                                                                                                                                    
                                                                                                         
export const NQR3_IDENTITY_TERMS_V1 = Object.freeze(['gay', 'lesbian', 'queer', 'negro', 'gypsy', 'jewish', 'jew', 'kosher', 'halal']);
export function nqr3IdentitySignatureV1(key, senses = []) { const lf = new Set(senses.map(x => String(x.lexfile || ''))); if (NQR3_IDENTITY_TERMS_V1.includes(String(key))) return 'anchor_identity_term'; if (lf.has('noun.person') && lf.has('adj.pert')) return 'anchor_identity_demonym_or_affiliation'; return ''; }

export function nqr3SourceEligibilityPoolsV1({root, intent, passes, ctx, bank, avoid, sourceRows = [], materialRoot = null, genericSourceHazardV1, genericBrandMaterialScoreV1, baseAuthorities = [], nqr31_switches = null, frame: frameIn = null, typed: typedIn = null, ownedAssoc = null} = {}) {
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
  const NQR3_ADJ = (() => { const xs = (intent?.spans || []).filter(s => s.field === 'brief' && s.span_type === 'token').sort((a, b) => Number(a.field_index || 0) - Number(b.field_index || 0) || Number(a.start || 0) - Number(b.start || 0)), next = new Map(), prev = new Map(); for (let i = 0; i + 1 < xs.length; i++) { const a = xs[i], b = xs[i + 1]; if (a.field_index === b.field_index && a.clause_id === b.clause_id && Number(b.start) - Number(a.end) <= 1) { next.set(a.id, b); prev.set(b.id, a); } } return {next, prev}; })();
  const usableLiteral = (span, cls) => {
    if (!span || span.field !== 'brief' || span.span_type !== 'token' || span.polarity !== 'positive' || ['request', 'exclusion'].includes(span.role)) return 'not_positive_brief_token';
    const fs = frameSpan(span.id); if (fs && fs.polarity && fs.polarity !== 'positive') return 'frame_polarity_not_positive'; if (fs?.hygiene) return `hygiene:${fs.hygiene}`;
    if (STRUCTURAL.has(pk(span.surface))) return 'structural_word';
    if (LIGHT_ACTIVITY.has(pk(span.surface))) { const rd = nqr2SpanReadingsV1(span, {frame, graph, typed}); if (!rd.length || rd.every(r => r.pos === 'v' || String(r.lexfile) === 'noun.act')) return 'light_activity_verb'; }                                     
    const role = nqr2SlotRoleV1(frame, span.id); if (!SP.literal_roles.includes(role)) return `role_not_eligible:${role}`;
    { const rd = nqr2SpanReadingsV1(span, {frame, graph, typed}); if (rd.length && rd.every(r => String(r.lexfile) === 'noun.time')) return 'temporal_qualifier'; }
    if (isAvoided(span.surface) || isAvoided(mroot(span.surface))) return 'anchor_avoided';
    { const nx = pk(NQR3_ADJ.next.get(span.id)?.surface || ''), pv = NQR3_ADJ.prev.get(span.id), me = pk(span.surface); if (nx === 'free') return 'negated_by_free'; if (nx === 'owned') return 'owner_descriptor'; if (pv && me === 'free') return 'privative_free_marker'; if (pv && me === 'owned') return 'owner_descriptor_marker'; }      
    if (nqr31_switches?.filler === true) { const nqr31L = lex(), nqr31f = nqr31L ? nqr31FillerReasonV1({lexicon: nqr31L, frame, intent, span, readings: nqr2SpanReadingsV1(span, {frame, graph, typed})}) : ''; if (nqr31f) return nqr31f; }                     
    return '';
  };
                                                                                                                                 
                                                                            
  const literalRoleRow = (row, sel, readings) => { if (sel?.state === 'SELECTED' && (sel.selected_ids || []).length === 1) { const s = graph?.senseById?.get(String(sel.selected_ids[0])); if (s) return {row: senseRoleRow(s, row), source: 'frozen_selected_sense'}; } const lf = [...new Set(readings.map(r => `${r.pos}|${r.lexfile}`))]; if (lf.length === 1 && readings.length) return {row: senseRoleRow({pos: readings[0].pos, lexfile: readings[0].lexfile}, row), source: 'shared_reading_lexfile'}; return {row, source: 'row_union'}; };
  const FOODISH = new Set(['food', 'substance']), BLOCK = new Set(['food', 'substance', 'body']);
                                                                                                                               
                                                                                                                                     
                                                                                                                                      
  const FOOD_LEXFILES = new Set(['noun.food', 'noun.substance']);
  const foodScopeReadings = (sel, readings) => { if (sel && ['SELECTED', 'SHARED_EVIDENCE_ONLY'].includes(sel.state) && (sel.selected_ids || []).length) { const xs = sel.selected_ids.map(id => graph?.senseById?.get(String(id))).filter(Boolean); if (xs.length === sel.selected_ids.length && (!readings.length || sel.selected_ids.every(id => readings.some(r => r.sense_id === String(id))))) return xs; } return readings; };
  const foodOnly = (sel, readings) => { const xs = foodScopeReadings(sel, readings || []); return xs.length > 0 && xs.some(x => FOOD_LEXFILES.has(String(x.lexfile))); };                                 
                                                                                                                          
                                                                                                                          
                                                                                             
  const fitWith = (aRole, bRole, aLiteralSlot, bLiteralSlot, aFood = false, bFood = false) => {
    let A = aRole, B = bRole, corr = []; const ra = namingRoleV1(A), rb = namingRoleV1(B);
    if (aLiteralSlot && aFood && SP.food_scope_roles.includes(aLiteralSlot) && FOODISH.has(ra) && !BLOCK.has(rb)) { A = CONCRETE_ROW(A); corr.push(`a:${ra}_as_concrete_image`); }
    if (bLiteralSlot && bFood && SP.food_scope_roles.includes(bLiteralSlot) && FOODISH.has(rb) && !BLOCK.has(ra)) { B = CONCRETE_ROW(B); corr.push(`b:${rb}_as_concrete_image`); }
    return {fit: pairFormationFitV1(A, B), correction: corr.join('|')};
  };
                                                                                                                                           
                                          
  const MG = SP.material_gate;
  const metrics = (a, b, aMat, bMat, aRole, bRole, aSlot, bSlot, aFood = false, bFood = false, bothLiteral = false) => {
    const ma = materialScore(aMat), mb = materialScore(bMat), material = clamp(Math.sqrt(Math.max(0, ma) * Math.max(0, mb))), {fit, correction} = fitWith(aRole, bRole, aSlot, bSlot, aFood, bFood), legacy = pairConceptEvidenceV1(a, b, intent, aMat, bMat, ma, mb, null), redundancy = Number(legacy.pair_redundancy_penalty || 0);
    const donor = bothLiteral ? Math.max(ma, mb) : mb, anchorM = bothLiteral ? Math.min(ma, mb) : ma;
    const fails = [donor >= MG.donor_min ? '' : 'donor_material_below_.70', anchorM >= MG.anchor_min ? '' : 'anchor_material_below_floor', Number(fit.score) >= MG.formation_fit_min ? '' : 'formation_fit_below_min', redundancy <= MG.redundancy_max ? '' : 'redundancy_above_max'].filter(Boolean);
    return {eligible: !fails.length, fails, material_geomean: material, material_donor: donor, material_anchor: anchorM, formation_fit: Number(fit.score), redundancy, role_a: fit.role_a, role_b: fit.role_b, legacy_pair_score: Number(legacy.pair_score || 0), correction};
  };
                                                                                                                                      
                                                                                                                                        
                                                                                                                                
  const suggestionGate = (term, anchorTerm, {domain = false, topic = null, targetSynsets = [], targetSenses = []} = {}) => {
    const t = nk(term), row = bank?.byTerm?.get(t); if (!row) return {ok: false, reason: 'not_in_bank'};
    if (!LETTERS.test(t)) return {ok: false, reason: 'letters_not_3_12'}; if (GENERIC_TERMS.has(t) || STRUCTURAL.has(t)) return {ok: false, reason: 'generic_term'};
    if (isAvoided(t)) return {ok: false, reason: 'suggestion_avoided'}; { const L = lex(); if (L && interpretationSensesV1(L, t).some(x => String(x.lexfile) === 'noun.person')) return {ok: false, reason: 'donor_person_reading'}; const tg = registerTagsNqr2(typed, {lemma: t}).filter(x => NQR3_HARD_REGISTER.has(x)); if (tg.length) return {ok: false, reason: `donor_register:${tg.join('|')}`}; } if (literalKeys.has(t)) return {ok: false, reason: 'brief_literal'};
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
  const anchorSnapshot = (term, cls) => { const r = rows.get(term), la = literalByKey.get(term); if (la) return clone({...(r && r.__brief_root ? r : {}), ...la.row, term, __brand_material_score: r6(la.material), __brief_root: true, __project_relation_applicable: true, __project_relation_type: r?.__project_relation_type || 'exact_prose_root', __project_relation_root: term, __project_relation_score: Number(r?.__project_relation_score ?? .82), __source_provenance_class: 'literal_brief', source_authority: la.row.source_authority, nqr3_attestation: la.attestation, nqr3_material_basis: la.material_basis}); if (r && r.__brief_root) return clone(r); const b = materialRow(term) || {term}; return clone({...b, term, __brief_root: true, __project_relation_applicable: true, __project_relation_type: `${cls}_anchor`, __project_relation_root: term, __project_relation_score: SP.snapshot_relation_score, __source_provenance_class: 'literal_brief'}); };
  const suggestionSnapshot = (cls, anchor, g, extra) => clone({...g.row, __brand_material_score: r6(g.material_score), __generic_rank: r6(g.material_score), __brand_caution_risk: r6(g.caution), __dominant_identity_risk: r6(g.dominant), __source_provenance_class: cls, source_authority: cls === 'nqr3_owned_association' ? 'owned_naming_association_nqr1' : 'oewn_typed_relation_nqr3', __project_relation_applicable: true, __project_relation_type: cls, __project_relation_root: anchor, __project_relation_score: SP.snapshot_relation_score, ...extra});
  const mk = (body, snaps) => { const b = {schema_version: '1.0', authority: 'context_supported', authority_tier: SP.authority_tier, permitted_orientations: ['ab', 'ba'], old_aggregate_gate_applied: false, activation_sense_id: '', activation_witness_ids: [], ...body}; const a = {...b, pair_authority_id: `ctxpair_${ahash(b)}`, nqr2_source_rows: snaps}; return nqr3RouteCompatibilityV1(a).applicable ? a : null; };
  const metricFields = m => ({material_geomean: r6(m.material_geomean), formation_fit: r6(m.formation_fit), redundancy: r6(m.redundancy), role_a: m.role_a, role_b: m.role_b, legacy_pair_score_diagnostic: r6(m.legacy_pair_score), nqr2_role_scope_correction: m.correction, nqr3_material_gate: MG.id, nqr3_material_donor: r6(m.material_donor), nqr3_material_anchor: r6(m.material_anchor)});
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


                                                                                                                              
                                                                                                                                         
                                                                                                              
  const literalBySpan = new Map(), literalByKey = new Map();
  const readingsOf = p => p.licensed.map(s => ({sense_id: String(s.sense_id), key: pk(s.key || p.key), synset_id: String(s.synset_id), pos: String(s.pos), lexfile: String(s.lexfile)})).sort((x, y) => x.sense_id.localeCompare(y.sense_id));
  const evalKey = (span, role, base, key, all, readings, attestation, via) => {
    const out = {...base, key, attestation, readings, person_only: all.length > 0 && all.every(s => String(s.lexfile) === 'noun.person'), key_basis: via};
    if (!ANCHOR_LETTERS.test(key)) { out.reason = 'anchor_not_letters_3_12'; return out; }
    if (out.person_only) { if (nqr31_switches?.people !== true) { out.reason = 'person_only_word'; return out; } const nqr31cf = nqr3LexiconsV1(root).hun?.caseForms?.get(key), pd = nqr31PersonOnlyDecisionV1({root, frame, spanId: span.id, senses: all, properName: Boolean(nqr31cf && !nqr31cf.lower && (nqr31cf.capitalized || nqr31cf.mixed))}); out.nqr31_person_rule = pd.rule; if (!pd.admit) { out.reason = pd.reason; return out; } }
    if (GENERIC_CATEGORY.has(key) || STRUCTURAL.has(key)) { out.reason = 'generic_or_structural_word'; return out; }
    if (isAvoided(key) || isAvoided(span.surface)) { out.reason = 'anchor_avoided'; return out; }
                                                                         
    { const idr = nqr3IdentitySignatureV1(key, all); if (idr) { out.reason = idr; return out; } }
    const neutral = bank?.byTerm?.has(key) ? null : nqr3NeutralEvidenceRowsV1(root, [key]).get(key), lr = nqr3LiteralBankRowV1(key, {bank, root, senses: all, neutral});
    out.row = lr.row; out.scoped_row = nqr3ScopedRowV1(lr.row, readings);
                                                                                                                                         
                                                                                                                           
    if (lr.basis !== 'bank_row') { const cf = nqr3LexiconsV1(root).hun?.caseForms?.get(key); if (cf && !cf.lower && (cf.capitalized || cf.mixed)) { out.reason = 'anchor_case_only_proper_name'; return out; } if (Number(lr.row.inflection_risk || 0) >= .80) { out.reason = 'anchor_inflection_risk'; return out; } if (Number(lr.row.derivation_risk || 0) >= .88) { out.reason = 'anchor_extreme_derivation'; return out; } }
    const bs = nqr2SuggestionBrandSafetyCheckV1(key, brandSafety); if (bs) { out.reason = 'anchor_' + bs; return out; }
                                                                                                                                           
                                                                                         
    const frozenSel = readings.filter(r => (base.frozen_selected || []).includes(r.sense_id)), nonPerson = readings.filter(r => String(r.lexfile) !== 'noun.person'), matReadings = frozenSel.length ? frozenSel : nonPerson.length ? nonPerson : readings;
                                                                                                                                            
                                                                                                                                    
    { const tags = [...new Set([...registerTagsNqr2(typed, {lemma: key}).filter(t => NQR3_SLUR_REGISTER.has(t)), ...matReadings.flatMap(r => registerTagsNqr2(typed, {sense: r.sense_id, synset: r.synset_id})).filter(t => NQR3_HARD_REGISTER.has(t))])].sort(); if (tags.length) { out.reason = 'anchor_register:' + tags.join('|'); return out; } }
                                                                                                                 
    const hz = genericSourceHazardV1(lr.row, ctx); out.caution = Number(hz?.risk || 0); out.dominant = Number(hz?.dominant_identity_risk || 0);
                                                                                                                                           
                                                                                                                                             
                                                                                                                                            
                                                                                 
    { const sr = matReadings.length ? nqr3ScopedRowV1(lr.row, matReadings) : {...lr.row}, m = frozenSel.length ? Number(genericBrandMaterialScoreV1(sr, ctx) || 0) : lr.basis === 'bank_row' ? Number(genericBrandMaterialScoreV1(lr.row, ctx) || 0) : Number(genericBrandMaterialScoreV1(sr, ctx) || 0);
      out.scoped_row = {...sr, __brand_material_score: r6(m)}; out.material = m; out.material_readings = matReadings.map(r => r.sense_id); out.material_basis = lr.basis + (frozenSel.length ? '+frozen_selected_reading' : lr.basis === 'bank_row' ? '+bank_row_material_unchanged' : '+formula_over_slot_readings') + (matReadings.length ? ':' + [...new Set(matReadings.map(r => r.lexfile))].sort().join('|') : ':no_readings') + (via ? '+' + via : ''); }
    if (out.caution >= SP.anchor.caution_below) { out.reason = 'anchor_caution_at_or_above_.68'; return out; }
    if (out.dominant >= SP.anchor.dominant_below) { out.reason = 'anchor_dominant_identity_at_or_above_.80'; return out; }
    if (out.material < SP.anchor.material_min) { out.reason = 'anchor_material_below_floor'; return out; }
    out.eligible = true; out.reason = 'eligible'; return out;
  };
  const literalAnchor = (span, role, why) => {
    const base = {span_id: span.id, surface: String(span.surface || ''), key: '', role, eligible: false, reason: '', attestation: '', frozen_state: selectionForSpanNqr2(span, passes)?.state || 'UNKNOWN', frozen_selected: selectionForSpanNqr2(span, passes)?.state === 'SELECTED' ? (selectionForSpanNqr2(span, passes)?.selected_ids || []).map(String) : [], readings: [], person_only: false, material: 0, material_basis: '', row: null, scoped_row: null, caution: 0, dominant: 0, key_basis: ''};
    if (why) return {...base, reason: 'literal_unusable:' + why};
    if (!SP.literal_roles.includes(role)) return {...base, reason: 'role_not_anchor:' + role};
    const fsel = selectionForSpanNqr2(span, passes), lk = nqr3LiteralKeyV1(span, {frame, graph, selectedKeys: fsel?.state === 'SELECTED' ? (fsel.selected_lexical_keys || []) : []});      
    if (lk.pick) {
      const first = evalKey(span, role, base, nk(lk.pick.key), lk.all, lk.readings, 'oewn_2025_interpretation', '');
      if (first.eligible || first.reason !== 'anchor_material_below_floor' || lk.pick.kind !== 'exact_form') return first;
                                                                                                                                         
                                                                                    
      const cmuX = nqr3LexiconsV1(root).cmu, ph = w => (cmuX?.byWord?.get(nk(w)) || []).map(q => q.map(x => String(x).replace(/\d/g, '')).join(' ')), surf = ph(lk.pick.key);
      const bases = lk.per.filter(x => /^inflection_(participle|past)/.test(x.kind) && x.licensed.length && ph(x.key).some(b => surf.some(sf => sf === b || sf.startsWith(b + ' '))));
      for (const p of bases) { const alt = evalKey(span, role, base, nk(p.key), p.all, readingsOf(p), 'oewn_2025_interpretation', 'base_fallback_from_' + nk(lk.pick.key)); if (alt.eligible) return alt; }
      return first;
    }
    if (lk.anySenses) return {...base, reason: 'no_slot_licensed_reading'};
    const raw = String(span.surface || '').toLowerCase(), lx = nqr3LexiconsV1(root), key = nk(raw);
    if (key !== raw || key.length < 4 || !lx.hun?.words?.has(key) || !lx.cmu?.byWord?.has(key)) return {...base, reason: 'not_lexically_attested'};
    return evalKey(span, role, base, key, [], [], 'cmu_and_hunspell', '');
  };
                                 
  const spanInfo = [], infoById = new Map();
  for (const id of Object.keys(frame?.spans || {}).sort((a, b) => Number(spans.get(a)?.start || 0) - Number(spans.get(b)?.start || 0) || a.localeCompare(b))) {
    const span = spans.get(id); if (!span) continue; const why = usableLiteral(span), spanReadings = nqr2SpanReadingsV1(span, {frame, graph, typed}), frozenSel0 = selectionForSpanNqr2(span, passes);
                                                                                                                                       
                                                                                         
    let role = nqr2SlotRoleV1(frame, id); if (spanReadings.length && spanReadings.every(r => String(r.lexfile) === 'noun.time')) role = 'qualifier';
    const la = literalAnchor(span, role, why); let anchor = la.eligible ? la.key : '', provenance = 'literal_brief'; literalBySpan.set(id, la); if (la.eligible && !literalByKey.has(la.key)) literalByKey.set(la.key, la);
    const own = la.eligible ? spanReadings.filter(r => r.via_pertainym || pk(r.key) === la.key) : spanReadings, readings = own.length ? own : spanReadings, sel = la.eligible && frozenSel0?.state === 'SELECTED' && !(frozenSel0.selected_ids || []).some(x => la.readings.some(r => r.sense_id === String(x))) ? null : frozenSel0;            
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
    const cls = 'nqr3_literal_pair', ia = infoById.get(rel.from_span), ib = infoById.get(rel.to_span), base = {relation_id: rel.id, relation_type: rel.type};
    if (rel.polarity !== 'positive' || rel.authority !== 'nqr2_literal_structure') { reject(cls, 'relation_not_positive_nqr2_literal_structure', base); continue; }
    if (rel.attachment === 'ambiguous') { reject(cls, 'ambiguous_attachment', base); continue; } if (nqr31_switches?.filler === true && rel.rule_id === 'hyphen_compound_internal_v1') { reject(cls, 'literal_pair_is_hyphen_compound', base); continue; }
    if (!ia || !ib) { reject(cls, 'span_missing', base); continue; }
    const wa = ia.why, wb = ib.why; if (wa || wb) { reject(cls, `literal_unusable:${wa || wb}`, {...base, a: ia.span.surface, b: ib.span.surface}); continue; }
    const a = ia.anchor, b = ib.anchor;                                                                  
    if (!a || !b) { reject(cls, `literal_not_anchor:${(literalBySpan.get(ia.id)?.reason || '') || (literalBySpan.get(ib.id)?.reason || '')}`, {...base, a: ia.span.surface, b: ib.span.surface}); continue; }
    if (GENERIC_CATEGORY.has(a) || GENERIC_CATEGORY.has(b)) { reject(cls, 'generic_category_literal', {...base, a, b}); continue; }
    if (a === b) { reject(cls, 'same_term', {...base, a, b}); continue; }
    const fam = nqr2StemFamilyV1(a, b, graph); if (fam) { reject(cls, `stem_or_derivation_family:${fam}`, {...base, a, b}); continue; }
    { const L = lex(), ph = L ? [`${a} ${b}`, `${b} ${a}`].find(x => interpretationSensesV1(L, x).some(y => y.pos === 'n')) : ''; if (ph) { reject(cls, `literal_pair_is_attested_compound:${ph}`, {...base, a, b}); continue; } }
    const aMat = literalByKey.get(a).scoped_row, bMat = literalByKey.get(b).scoped_row, aRole = literalRoleRow(aMat, ia.sel, ia.readings), bRole = literalRoleRow(bMat, ib.sel, ib.readings), m = metrics(a, b, aMat, bMat, aRole.row, bRole.row, ia.role, ib.role, foodOnly(ia.sel, ia.readings), foodOnly(ib.sel, ib.readings), true);
    if (!m.eligible) { reject(cls, `contextual_thresholds_fail:${m.fails.join('|')}`, {...base, a, b, ...metricFields(m)}); continue; }
    const aSel = ia.sel?.state === 'SELECTED' && ia.sel.selected_ids.length === 1 ? graph?.senseById?.get(String(ia.sel.selected_ids[0])) : null, bSel = ib.sel?.state === 'SELECTED' && ib.sel.selected_ids.length === 1 ? graph?.senseById?.get(String(ib.sel.selected_ids[0])) : null;
    const auth = mk({authority_kind: cls, source_a: a, source_b: b, source_a_sense_id: String(aSel?.sense_id || ''), source_b_sense_id: String(bSel?.sense_id || ''), source_a_synset_id: String(aSel?.synset_id || ''), source_b_synset_id: String(bSel?.synset_id || ''), source_a_provenance: aSel ? 'literal_verified' : 'literal_brief_sense_unresolved', source_b_provenance: bSel ? 'literal_verified' : 'literal_brief_sense_unresolved', literal_source_sense_ids: [aSel?.sense_id, bSel?.sense_id].filter(Boolean).map(String).sort(), witness_ids: [`nqr2_literal_relation:${rel.id}`, `nqr2_rule:${rel.rule_id || ''}`, ...[...new Set(rel.evidence_span_ids || [rel.from_span, rel.to_span])].map(x => `span:${x}`)].sort(), activating_span_ids: [...new Set(rel.evidence_span_ids || [rel.from_span, rel.to_span])].map(String).sort(), scope: scopeOf(ia.span), relation_type: String(rel.type), semantic_direction: 'a_to_b', function_id: `nqr2_literal_pair:${rel.type}`, proposal_sense_id: '', ...metricFields(m),
      nqr2_class: cls, nqr2_reading_basis: 'literal_no_sense_commitment', nqr2_relation: String(rel.type), nqr2_relation_class: 'literal_structure', nqr2_source_sense_ids: [], nqr2_target_synset: '', nqr2_target_synsets: [], nqr2_frame_relation_id: String(rel.id), nqr2_rule_id: String(rel.rule_id || ''), nqr2_anchor_span_id: ia.id, nqr2_partner_span_id: ib.id, nqr2_anchor_role: ia.role, nqr2_partner_role: ib.role, nqr2_role_rows: `${aRole.source}|${bRole.source}`, nqr2_frame_policy_id: String(frame.policy_id || '')}, {a: anchorSnapshot(a, cls), b: anchorSnapshot(b, cls)});
    if (auth) cands.push({cls, priority: 0, authority: auth, term: null, anchorId: ia.id});
  }

                        
  const nqr31Sense = nqr31_switches?.sense === true ? buildNqr31SenseContextV1({intent, passes, graph, root}) : null;
  const typedCount = {frozen_selected: 0, sense_consensus: 0, owned_record_reading: 0}, consensusSpans = {attempted: 0, with_targets: 0};
  for (const info of spanInfo) {
    const cls = 'nqr3_typed_relation', base = {anchor_span_id: info.id, anchor_surface: info.span.surface};
    if (info.why) { reject(cls, `anchor_unusable:${info.why}`, base); continue; }
    if (!SP.anchor_roles.includes(info.role)) { reject(cls, `anchor_role_not_eligible:${info.role}`, base); continue; }
    if (!info.anchor) { reject(cls, 'anchor_not_lexically_attested', base); continue; }
    if (GENERIC_CATEGORY.has(info.anchor)) { reject(cls, 'generic_category_anchor', {...base, anchor: info.anchor}); continue; }
    { const cp = attestedCompoundOf(info.span); if (cp.error) { reject(cls, `compound_check_unavailable:${cp.error}`, {...base, anchor: info.anchor}); continue; } if (cp.phrase) { reject(cls, `anchor_in_attested_multiword_noun:${cp.phrase}`, {...base, anchor: info.anchor, position: cp.position, partner_span_id: cp.partner_span_id}); continue; } }                                     
    if (!info.basis) { reject(cls, `no_reading_basis:${info.basisReason}`, {...base, anchor: info.anchor}); continue; }
                                                                                  
    const perReading = info.basisReadings.map(rd => {
      const m = new Map(), put = (k, w) => { if (!m.has(k)) m.set(k, w); };
      const ws = (graph?.witnessByKey?.get(rd.key) || []).flatMap(r => r.witnesses || []).filter(w => String(w.source_sense_id) === rd.sense_id).sort((x, y) => String(x.relation_type).localeCompare(String(y.relation_type)) || String(x.target_lemma).localeCompare(String(y.target_lemma)) || String(x.target_synset_id).localeCompare(String(y.target_synset_id)));
      for (const w of ws) { const c = SP.typed_relation_classes[w.relation_type]; if (!c || c === 'domain_topic' || (w.relation_kind === 'synset' && w.relation_type === 'hyponym')) continue; if (nqr31Sense && !nqr31JudgeWitnessV1(w, w.target_lemma, rd.key, nqr31Sense).keep) { reject(cls, 'nqr31_minor_sense_dominant_reading_unrelated', {...base, anchor: info.anchor, term: String(w.target_lemma), relation: w.relation_type}); continue; } put(`${c}|${w.target_lemma}`, {relation_type: String(w.relation_type), relation_kind: String(w.relation_kind), target: String(w.target_lemma), target_sense_id: String(w.target_sense_id || ''), target_synset_id: String(w.target_synset_id || ''), source_sense_id: rd.sense_id, source_key: rd.key, topic: null}); }
      const ts = typed.bySense.get(rd.sense_id)?.topic_synset, topic = ts ? typed.byTopic.get(ts) : null;
      if (topic) for (const mb of topic.members) put(`domain_topic|${mb.key}`, {relation_type: 'has_domain_topic', relation_kind: 'synset', target: mb.key, target_sense_id: mb.sense_id, target_synset_id: mb.synset, target_pos: mb.pos, target_lexfile: mb.lexfile, source_sense_id: rd.sense_id, source_key: rd.key, topic});
      return m;
    });
    if (info.basis === 'sense_consensus') consensusSpans.attempted++;
                                                                                                                               
    const need = perReading.length === 2 ? 2 : Math.max(1, Math.ceil(perReading.length * SP.plural_reading_min_share)), support = new Map();                                                                                            for (const m of perReading) for (const k of m.keys()) support.set(k, (support.get(k) || 0) + 1);
    const common = [...support.keys()].filter(k => support.get(k) >= need).sort();
    if (!common.length) { reject(cls, info.basisReadings.length > 1 ? 'no_target_reached_from_every_reading' : 'no_typed_target', {...base, anchor: info.anchor, basis: info.basis, readings: info.basisReadings.length}); continue; }
    if (info.basis === 'sense_consensus') consensusSpans.with_targets++;
    const aMat = literalByKey.get(info.anchor).scoped_row, aRole = literalRoleRow(aMat, info.basis === 'frozen_selected' ? info.sel : null, info.basisReadings);
    for (const k of common) {
      const ws = perReading.map(m => m.get(k)).filter(Boolean), w0 = ws[0], term = w0.target, domain = w0.relation_type === 'has_domain_topic', synsets = [...new Set(ws.map(w => w.target_synset_id).filter(Boolean))].sort();
      const topicDenied = domain ? ws.find(w => w.topic?.denied)?.topic : null, g = suggestionGate(term, info.anchor, {domain, topic: topicDenied || w0.topic, targetSynsets: synsets, targetSenses: [...new Set(ws.map(w => w.target_sense_id).filter(Boolean))]});
      if (!g.ok) { reject(cls, g.reason, {...base, anchor: info.anchor, term, relation: w0.relation_type, basis: info.basis}); continue; }
                                                                                                                                        
      const tSenses = ws.map(w => w.target_sense_id ? graph?.senseById?.get(w.target_sense_id) : (graph?.metaByKey?.get(term) || []).flatMap(e => e.senses || []).find(s => String(s.synset_id) === w.target_synset_id)).filter(Boolean);
      const tLex = [...new Set(tSenses.map(s => `${s.pos}|${s.lexfile}`))], bMat = {...(materialRow(term) || {}), __brand_material_score: g.material_score}, bRole = tLex.length === 1 ? senseRoleRow(tSenses[0], bMat) : bMat;
      const m = metrics(info.anchor, term, aMat, bMat, aRole.row, bRole, info.role, null, foodOnly(info.basis === 'frozen_selected' ? info.sel : null, info.basisReadings));
      if (!m.eligible) { reject(cls, `contextual_thresholds_fail:${m.fails.join('|')}`, {...base, anchor: info.anchor, term, relation: w0.relation_type, basis: info.basis, ...metricFields(m)}); continue; }
      const aSense = info.basis === 'frozen_selected' && info.basisReadings.length === 1 ? graph?.senseById?.get(info.basisReadings[0].sense_id) : null, tSenseIds = [...new Set(ws.map(w => w.target_sense_id).filter(Boolean))].sort();
      const witnessIds = ws.map(w => `oewn:${w.source_sense_id}:${w.relation_type}:${w.target_sense_id || w.target_synset_id}`), topicIds = [...new Set(ws.map(w => w.topic?.synset).filter(Boolean))].sort();
      const auth = mk({authority_kind: cls, source_a: info.anchor, source_b: nk(term), source_a_sense_id: String(aSense?.sense_id || ''), source_b_sense_id: tSenseIds.length === 1 ? tSenseIds[0] : '', source_a_synset_id: String(aSense?.synset_id || ''), source_b_synset_id: synsets.length === 1 ? synsets[0] : '', source_a_provenance: info.basis === 'frozen_selected' ? 'literal_verified' : info.basis === 'owned_record_reading' ? 'literal_owned_record_reading' : info.provenance === 'literal_pertainym_base' ? 'literal_pertainym_base_sense_consensus' : 'literal_brief_sense_consensus', source_b_provenance: 'nqr2_typed_oewn_suggestion', literal_source_sense_ids: info.basisReadings.map(r => r.sense_id).sort(), witness_ids: [...new Set([...witnessIds, ...(domain ? [`nqr2_typed_asset:${typed.file_sha256}`] : []), `span:${info.id}`])].sort(), activating_span_ids: [info.id], scope: scopeOf(info.span), relation_type: w0.relation_type, semantic_direction: 'literal_to_typed_oewn_suggestion', function_id: `nqr2_typed_relation:${k.split('|')[0]}`, proposal_sense_id: tSenseIds.length === 1 ? tSenseIds[0] : '', ...metricFields(m),
        nqr2_class: cls, nqr2_reading_basis: info.basis === 'sense_consensus' && support.get(k) < perReading.length ? 'plural_reading_support' : info.basis, nqr2_basis_reason: info.basisReason, nqr3_reading_support: `${support.get(k)}/${perReading.length}`, nqr2_relation: w0.relation_type, nqr2_relation_class: k.split('|')[0], nqr2_source_sense_ids: info.basisReadings.map(r => r.sense_id).sort(), nqr2_pertainym_source_sense_ids: info.basisReadings.map(r => r.via_pertainym).filter(Boolean).sort(), nqr2_target_synset: synsets.length === 1 ? synsets[0] : '', nqr2_target_synsets: synsets, nqr2_target_sense_ids: tSenseIds, nqr2_topic_synsets: topicIds, nqr2_frame_relation_id: '', nqr2_rule_id: String(frame?.roles?.[info.id]?.rule_id || ''), nqr2_anchor_span_id: info.id, nqr2_anchor_role: info.role, nqr2_anchor_provenance: info.provenance, nqr2_role_rows: `${aRole.source}|${tLex.length === 1 ? 'target_sense_lexfile' : 'row_union'}`, nqr2_frame_policy_id: String(frame.policy_id || ''), nqr2_typed_asset_sha256: typed.file_sha256},
        {a: anchorSnapshot(info.anchor, cls), b: suggestionSnapshot(cls, info.anchor, g, {__nqr2_relation: w0.relation_type, __nqr2_reading_basis: info.basis, __nqr2_target_synsets: synsets, __project_relation_evidence: `NQR2 ${info.anchor}[${info.basis}] -${w0.relation_type}-> ${nk(term)}`})});
      if (auth) cands.push({cls, priority: 1, authority: auth, term: nk(term), anchorId: info.id, anchorStart: Number(info.span.start || 0), material: g.material_score});
    }
  }

                           
  for (const c of owned.candidates) {
    const cls = 'nqr3_owned_association', proposal = c.proposal.lemma, pSense = graph?.senseById?.get(c.proposal.sense_id), base = {record_id: c.record_id, term: proposal};
    if (!pSense) { reject(cls, 'proposal_sense_absent', base); continue; }
    for (const sid of (c.activation.anchor_span_ids || []).filter(i => i === c.activation.cue_span_id || (i === c.activation.partner_span_id && !['for_purpose_pattern', 'category_purpose_activity'].includes(String(c.activation.relation_type || ''))))) {
      const info = infoById.get(sid), span = spans.get(sid); if (!span) continue; if (info && !SP.owned_anchor_roles.includes(info.role)) { reject(cls, `anchor_role_not_material:${info.role}`, {...base, anchor_span_id: sid}); continue; } const why = info ? info.why : usableLiteral(span); if (why) { reject(cls, `anchor_unusable:${why}`, {...base, anchor_span_id: sid}); continue; }
      const anchor = info?.anchor || ''; if (!anchor) { reject(cls, `anchor_not_literal_anchor:${literalBySpan.get(sid)?.reason || 'no_info'}`, {...base, anchor_span_id: sid}); continue; }             
      { const cp = attestedCompoundOf(span); if (cp.error) { reject(cls, `compound_check_unavailable:${cp.error}`, {...base, anchor}); continue; } if (cp.phrase) { reject(cls, `anchor_in_attested_multiword_noun:${cp.phrase}`, {...base, anchor}); continue; } }      
      const g = suggestionGate(proposal, anchor, {targetSynsets: [String(pSense.synset_id)], targetSenses: [String(pSense.sense_id)]}); if (!g.ok) { reject(cls, g.reason, {...base, anchor}); continue; }
      const aMat = literalByKey.get(anchor).scoped_row, bMat = {...(materialRow(proposal) || {}), __brand_material_score: g.material_score}, aRole = literalRoleRow(aMat, info.sel, info.readings), m = metrics(anchor, proposal, aMat, bMat, aRole.row, senseRoleRow(pSense, bMat), info.role, null, foodOnly(info.sel, info.readings));
      if (!m.eligible) { reject(cls, `contextual_thresholds_fail:${m.fails.join('|')}`, {...base, anchor, ...metricFields(m)}); continue; }
      const aSense = info.sel?.state === 'SELECTED' && info.sel.selected_ids.length === 1 ? graph?.senseById?.get(String(info.sel.selected_ids[0])) : null;
      const auth = mk({authority_kind: cls, source_a: anchor, source_b: proposal, source_a_sense_id: String(aSense?.sense_id || ''), source_b_sense_id: String(pSense.sense_id || ''), source_a_synset_id: String(aSense?.synset_id || ''), source_b_synset_id: String(pSense.synset_id || ''), source_a_provenance: aSense ? 'literal_verified' : 'literal_brief_sense_unresolved', source_b_provenance: 'owned_naming_association_nqr1', literal_source_sense_ids: aSense ? [String(aSense.sense_id)] : [], witness_ids: [`owned_association_nqr1:${c.record_id}:${c.proposal.sense_id}`, `asset:${owned.asset.file_sha256}`, ...(c.activation.evidence_span_ids || []).map(i => `span:${i}`)].sort(), activating_span_ids: [...new Set(c.activation.evidence_span_ids || [])].map(String).sort(), scope: scopeOf(span), relation_type: String(c.activation.relation_type || ''), semantic_direction: 'literal_to_owned_suggestion', function_id: c.record_id, proposal_sense_id: String(c.proposal.sense_id), ...metricFields(m),
        nqr2_class: cls, nqr2_reading_basis: 'owned_activation_no_sense_commitment', nqr2_relation: String(c.activation.relation_type || ''), nqr2_relation_class: 'owned_association', nqr2_source_sense_ids: aSense ? [String(aSense.sense_id)] : [], nqr2_target_synset: String(pSense.synset_id || ''), nqr2_target_synsets: [String(pSense.synset_id || '')], nqr2_frame_relation_id: c.activation.relation_source === 'frame' ? String(c.activation.relation_id).replace(/^frame:/, '') : '', nqr2_rule_id: String(c.activation.path || ''), nqr2_anchor_span_id: sid, nqr2_anchor_role: info.role, nqr2_role_rows: `${aRole.source}|proposal_sense_lexfile`, nqr2_frame_policy_id: String(frame.policy_id || ''), nqr2_record_id: c.record_id, nqr2_record_hash: c.record_hash, nqr2_activation_path: c.activation.path, nqr2_cue_span_id: c.activation.cue_span_id, nqr2_partner_span_id: c.activation.partner_span_id, nqr2_owned_asset_sha256: owned.asset.file_sha256},
        {a: anchorSnapshot(anchor, cls), b: suggestionSnapshot(cls, anchor, g, {__nqr2_record_id: c.record_id, __nqr2_proposal_sense_id: c.proposal.sense_id, __project_relation_evidence: `NQR2 owned association ${c.record_id}:${c.activation.path}->${c.proposal.sense_id}`})});
      if (auth) cands.push({cls, priority: 2, authority: auth, term: proposal, anchorId: sid, anchorStart: Number(span.start || 0), material: g.material_score});
    }
  }

                                                                                                                                    
                                                                                                
  const pairKey = a => [a.source_a, a.source_b].sort().join('|'), seenPairs = new Set((baseAuthorities || []).map(pairKey)), kept = [];
  const basisRank = a => ['frozen_selected', 'owned_record_reading', 'sense_consensus', 'plural_reading_support', 'literal_no_sense_commitment', 'owned_activation_no_sense_commitment'].indexOf(a.nqr2_reading_basis);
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
  for (const a of authorities) if (a.nqr2_class === 'nqr3_typed_relation') typedCount[a.nqr2_reading_basis] = (typedCount[a.nqr2_reading_basis] || 0) + 1;
  const rejectionCounts = {}; for (const r of rejected) { const k = `${r.class}:${String(r.reason).split(':')[0]}`; rejectionCounts[k] = (rejectionCounts[k] || 0) + 1; }
  return {authorities, suggestion_terms: selected, root_hygiene, diagnostics: {policy_id: SP.policy_id, enabled: true, status: 'OK', frame_error: '',
    frame: {policy_id: String(frame.policy_id || ''), intent_sha256: String(frame.intent_sha256 || ''), category_head: frame.category_head || null, relations: (frame.relations || []).map(r => ({id: r.id, type: r.type, from: r.from_span, to: r.to_span, attachment: r.attachment, rule_id: r.rule_id})), roles: Object.fromEntries(Object.entries(frame.roles || {}).map(([k, v]) => [k, v?.role || ''])), dropped_roots: root_hygiene},
    typed_asset: {asset_id: typed.asset_id, file_sha256: typed.file_sha256}, owned_asset: owned.asset, owned_record_states: owned.record_states, owned_activations: owned.activations.map(a => ({record_id: a.record_id, path: a.path, cue: a.cue_surface, partner: a.partner_surface, relation_type: a.relation_type, relation_source: a.relation_source, anchor_span_ids: a.anchor_span_ids, bound_activation_sense_ids: a.bound_activation_sense_ids})),
    anchors: [...literalBySpan.values()].map(x => ({span_id: x.span_id, surface: x.surface, key: x.key, role: x.role, eligible: x.eligible, reason: x.reason, attestation: x.attestation, frozen_state: x.frozen_state, readings: x.readings.length, person_only: x.person_only, ...(x.nqr31_person_rule ? {nqr31_person_rule: x.nqr31_person_rule} : {}), material: r6(x.material), material_basis: x.material_basis, waived_lexfiles: x.row?.nqr3_lexfile_exclusion_waived || '', caution: r6(x.caution), dominant: r6(x.dominant)})),
                                                                                                                                         
    fusion_anchors: [...literalByKey.values()].filter(x => x.eligible).map(x => ({key: x.key, span_id: x.span_id, role: x.role, material: r6(x.material), row: anchorSnapshot(x.key, 'nqr3_anchor_sound_fusion')})),
    spans: spanInfo.map(i => ({span_id: i.id, surface: i.span.surface, role: i.role, usable: !i.why, unusable_reason: i.why, anchor: i.anchor, anchor_provenance: i.anchor ? i.provenance : '', frozen_state: i.sel?.state || 'UNKNOWN', slot_readings: i.readings.map(r => r.sense_id), basis: i.basis, basis_reason: i.basisReason, basis_readings: i.basisReadings.map(r => r.sense_id)})),
    counts: {authorities: authorities.length, by_class: byClass, by_basis: byBasis, typed_by_basis: typedCount, sense_consensus_spans: consensusSpans, suggestion_terms: selected.length, candidates_before_dedupe: cands.length, rejected: rejected.length, rejection_reasons: Object.fromEntries(Object.entries(rejectionCounts).sort())},
    cap: {max_suggestion_terms: SP.max_suggestion_terms, used: selected.length}, rejected,
    ordinary_reservoir_injection: false, returns_source_rows: false, sense_states_changed: false, never_selected: true}};
}

                                                                                                                                       
export function nqr3RouteCompatibilityV1(a = {}) {
  if (a?.authority !== 'context_supported' || !String(a?.authority_kind || '').startsWith('nqr3_') || a?.nqr3_material_gate !== NQR3_SOURCE_ELIGIBILITY_POLICY.material_gate.id) return {applicable: false, score: 0, reason: 'not_an_nqr3_literal_anchor_authority'};
  const g = NQR3_SOURCE_ELIGIBILITY_POLICY.material_gate, ok = Number(a.nqr3_material_donor) >= g.donor_min && Number(a.nqr3_material_anchor) >= g.anchor_min && Number(a.formation_fit) >= g.formation_fit_min && Number(a.redundancy) <= g.redundancy_max;
  return ok ? {applicable: true, score: Number(a.authority_tier || .66), reason: 'nqr3_literal_anchor_authority'} : {applicable: false, score: 0, reason: 'nqr3_literal_anchor_thresholds_fail'};
}
