import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {normalizeName} from './text.mjs';
import {interpretationPhraseKeyV1} from './standard_interpretation_lexicon_v1.mjs';

                                                                                                                                   
                                                                                                                
                                                                                       
                                                                                                                                  
                                                                                                                                    
                                                                                                                                  
                                                                                                         
                                                                                                                                     
                                                                                                                                     
                                                                                                                               
                                                                                                                                      
                                                                                                                              
                                                                                                                                 
                                                                                                                                      
                                                                                                                                  
                                                                                                                                    
                                                                                                                                 
                                                 
export const NQR2_OWNED_ASSOCIATION_REL = 'data/generic/OWNED_NAMING_ASSOCIATIONS_NQR1_V1.json';
export const NQR2_OWNED_ASSOCIATION_FILE_SHA256 = 'c5269ad29dbe1a6808474eef2c435ed6dbae1c25981564b11c36ab9771a6dbb4';
export const NQR2_OWNED_ASSOCIATION_POLICY = Object.freeze({schema_version: '2.0', authority: 'owned_naming_association_nqr1', authority_kind: 'nqr2_owned_association', max_records: 12, proposals_per_record: 3, max_active_records: 3,
  structural_relations: Object.freeze(['activity_object', 'modifier_head', 'category_purpose_activity', 'category_audience', 'terse_compound_adjacent', 'for_purpose_pattern']),
                                                                                                                                      
  frame_relation_map: Object.freeze({modifier_head: 'modifier_head', compound_head: 'modifier_head', activity_object: 'activity_object', agent_activity: 'category_purpose_activity', category_purpose_activity: 'category_purpose_activity', category_audience: 'category_audience', category_customer: 'for_purpose_pattern'}),
  frame_role_map: Object.freeze({activity: 'activity', category: 'category', domain: 'domain', object: 'object'}),
                                                                                                                                      
                                                                                                                                 
                                                                                                           
  frame_refused_cue_roles: Object.freeze(['audience', 'customer', 'qualifier', 'setting', 'trait']),
  frame_refused_np_heads: Object.freeze(['audience', 'customer', 'qualifier', 'setting']),
  cue_roles: Object.freeze(['activity', 'category', 'domain', 'object', 'unknown_content']), default_enabled: false, returns_source_rows: false});
const STRUCTURAL = new Set(`a an the this that these those my our your their me us please some any and or nor but also only not without avoid avoiding never rather than instead of with for from to into by as at on in is are was were be been being do does did done can could would should may might must will have has had having help helps helping enable enables enabling allow allows allowing suggest suggests suggesting give gives giving create creates creating generate generates generating find finds finding need needs needing want wants wanting let lets letting`.split(/\s+/));
const GENERIC_CATEGORY = new Set(`app application agency brand business cafe company engine generator marketplace platform product restaurant service shop software store studio system tool`.split(/\s+/));
const stable = v => { if (Array.isArray(v)) return v.map(stable); if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).sort()) o[k] = stable(v[k]); return o; } return v; };
const sha = v => crypto.createHash('sha256').update(Buffer.from(typeof v === 'string' ? v : JSON.stringify(stable(v)))).digest('hex');
const pk = x => interpretationPhraseKeyV1(x);
const nk = x => normalizeName(String(x || ''));
let CACHE = null, CACHE_ROOT = '';
function fail(m) { throw new Error(`OwnedNamingAssociation (NQR-2 v2) invalid: ${m}`); }
const recordSourceHash = r => { const b = {...r}; delete b.source_hash; return sha(b); };
const assetContentHash = d => { const b = {...d}; delete b.content_sha256; return sha(b); };

                                                                                                                                   
                                                                                                
export function loadOwnedAssociationsNqr2(root, {graph, bank, assetPath = null, expectedFileSha = NQR2_OWNED_ASSOCIATION_FILE_SHA256} = {}) {
  const abs = path.resolve(root), p = assetPath || path.join(abs, NQR2_OWNED_ASSOCIATION_REL); if (!assetPath && CACHE && CACHE_ROOT === abs) return CACHE;
  if (!fs.existsSync(p)) fail(`missing ${NQR2_OWNED_ASSOCIATION_REL}`); const bytes = fs.readFileSync(p), fileSha = crypto.createHash('sha256').update(bytes).digest('hex');
  if (expectedFileSha && fileSha !== expectedFileSha) fail(`asset file sha256 ${fileSha} is not the NQR-1 asset ${expectedFileSha} (content must be unchanged)`);
  const d = JSON.parse(bytes.toString('utf8'));
  if (d.schema_version !== '1.0' || d.authority !== NQR2_OWNED_ASSOCIATION_POLICY.authority || d.status !== 'NQR1_RESEARCH_DEFAULT_OFF') fail('header/status/authority mismatch');
  if (assetContentHash(d) !== String(d.content_sha256 || '')) fail('content_sha256 mismatch');
  if (!d.authorship || String(d.authorship.class || '') !== 'AI_ASSISTED_PROJECT_AUTHORING') fail('authorship disclosure missing');
  const recs = Array.isArray(d.records) ? d.records : []; if (!recs.length || recs.length > NQR2_OWNED_ASSOCIATION_POLICY.max_records) fail(`requires 1..${NQR2_OWNED_ASSOCIATION_POLICY.max_records} records`);
  const ids = new Set(), allCues = new Set(), allProps = new Set(), byId = new Map();
  for (const r of recs) {
    const id = String(r.id || ''); if (!/^[a-z][a-z0-9_]{2,40}$/.test(id) || ids.has(id)) fail(`bad or duplicate id ${id}`); ids.add(id);
    if (recordSourceHash(r) !== String(r.source_hash || '')) fail(`${id} source_hash mismatch`);
    if (r.authority !== NQR2_OWNED_ASSOCIATION_POLICY.authority) fail(`${id} authority`);
    if (!['functional_rule', 'phrase_cue'].includes(String(r.kind || ''))) fail(`${id} kind`);
    if (!String(r.scope || '').trim() || !String(r.rationale || '').trim()) fail(`${id} scope/rationale missing`);
    for (const ph of r.phrase_cues || []) if (pk(ph).split(' ').length < 2) fail(`${id} phrase cue ${ph} is not multiword`);
    if (!Array.isArray(r.positive_fixtures) || r.positive_fixtures.length < 2 || !Array.isArray(r.negative_fixtures) || r.negative_fixtures.length < 2) fail(`${id} needs >=2 positive and >=2 negative fixtures`);
    const cues = (r.cue_lemmas || []).map(pk).filter(Boolean); if (!cues.length) fail(`${id} cue_lemmas empty`); for (const c of cues) { if (STRUCTURAL.has(c) || GENERIC_CATEGORY.has(c)) fail(`${id} cue ${c} is structural/generic`); allCues.add(c); }
    for (const c of r.allowed_cue_roles || []) if (!NQR2_OWNED_ASSOCIATION_POLICY.cue_roles.includes(c)) fail(`${id} cue role ${c}`); if (!(r.allowed_cue_roles || []).length) fail(`${id} allowed_cue_roles empty`);
    const pr = r.partner_requirement || {}; for (const t of pr.relations || []) if (!NQR2_OWNED_ASSOCIATION_POLICY.structural_relations.includes(t)) fail(`${id} relation ${t}`); if (!(pr.relations || []).length && !(r.phrase_cues || []).length) fail(`${id} needs a structural relation or a phrase cue`);
    if (!Array.isArray(r.rival_readings) || !r.rival_readings.length) fail(`${id} needs at least one rival reading`); for (const rv of r.rival_readings) if (!String(rv.reading || '').trim() || !Array.isArray(rv.cue_tokens)) fail(`${id} rival reading malformed`);
    for (const sid of r.activation_sense_ids || []) if (!graph?.senseById?.get(String(sid))) fail(`${id} activation sense absent: ${sid}`);
    const props = r.proposals || []; if (props.length !== NQR2_OWNED_ASSOCIATION_POLICY.proposals_per_record) fail(`${id} requires exactly ${NQR2_OWNED_ASSOCIATION_POLICY.proposals_per_record} proposals`);
    for (const q of props) { const s = graph?.senseById?.get(String(q.sense_id || '')); if (!s) fail(`${id}/${q.lemma} proposal sense absent`); if (pk(s.lemma) !== pk(q.lemma)) fail(`${id}/${q.lemma} sense lemma mismatch (${s.lemma})`); if (!bank?.byTerm?.has(nk(q.lemma))) fail(`${id}/${q.lemma} not in naming material bank`); if (!q.rationale || !q.association_type) fail(`${id}/${q.lemma} missing rationale/type`); if (cues.includes(pk(q.lemma))) fail(`${id}/${q.lemma} proposal equals a cue (self-trigger)`); allProps.add(nk(q.lemma)); }
    byId.set(id, r);
  }
  for (const q of allProps) if (allCues.has(q)) fail(`proposal ${q} is a cue of some record (no bootstrapping)`);
  const out = {schema_version: '2.0', path: p, file_sha256: fileSha, content_sha256: d.content_sha256, asset_id: d.asset_id, records: recs, byId, proposal_terms: allProps, authority: NQR2_OWNED_ASSOCIATION_POLICY.authority};
  if (!assetPath) { CACHE = out; CACHE_ROOT = abs; } return out;
}

const briefSpans = intent => (intent?.spans || []).filter(s => s.field === 'brief' && ['token', 'lexical_phrase'].includes(s.span_type));
const spanKeys = s => [...new Set([pk(s?.surface), ...(s?.lemma_candidates || []).map(c => pk(c.normalized || c.lemma))].filter(Boolean))];
export function selectionForSpanNqr2(span, passes) { for (const k of spanKeys(span)) { const s = passes?.second_pass?.get(k) || passes?.second_pass?.get(nk(k)) || passes?.first_pass?.get(k); if (s) return s; } return null; }
function partnerEvidenceOk(span, graph, lexAny) { if (!lexAny.size || !span || span.role === 'trait') return false; const senses = [...new Set((span.lemma_candidates || []).flatMap(c => c.sense_ids || []))].map(id => graph?.senseById?.get(String(id))).filter(Boolean), nouns = senses.filter(s => s.pos === 'n'), adjs = senses.filter(s => s.pos === 'a' || s.pos === 's'); return nouns.length >= adjs.length && nouns.some(s => lexAny.has(String(s.lexfile || ''))); }
const TERSE_RULES = new Set(['terse_nominal_modifier_context_v1', 'terse_rightmost_noun_head_v1', 'attested_activity_noun_modifier_v1']);
const framePositive = (s, frame) => { const p = frame?.spans?.[s?.id]?.polarity; return !p || p === 'positive'; };
const contentSpan = (s, frame) => s && s.span_type === 'token' && s.polarity === 'positive' && framePositive(s, frame) && !['request', 'exclusion'].includes(s.role) && !STRUCTURAL.has(pk(s.surface)) && !GENERIC_CATEGORY.has(pk(s.surface)) && !frame?.spans?.[s.id]?.hygiene;

                                                                                                                                    
                                                                                                                                  
                                                                                                                                      
                                          
export function resolverRelationsNqr2(intent, frame) {
  const out = [], seen = new Set(), push = r => { const k = `${r.type}|${r.from_span}|${r.to_span}`; if (seen.has(k)) return; seen.add(k); out.push(r); };
  if (!frame) for (const r of intent?.relations || []) if (r.authority === 'literal_structure' && r.polarity !== 'negative') push({id: r.id, type: r.type, from_span: r.from_span, to_span: r.to_span, source: 'intent'});
  for (const r of frame?.relations || []) { const t = NQR2_OWNED_ASSOCIATION_POLICY.frame_relation_map[r.type]; if (!t || r.polarity !== 'positive' || r.authority !== 'nqr2_literal_structure') continue; push({id: `frame:${r.id}`, type: t, frame_type: r.type, from_span: r.from_span, to_span: r.to_span, source: 'frame', rule_id: r.rule_id || ''}); }
  return out;
}

                                                                                                                                       
                                                                                 
const MODIFIER_REL_TYPES = new Set(['modifier_head', 'compound_head']);
export function frameEnclosingHeadsNqr2(frame, spanId) {
  const heads = new Set(), todo = [String(spanId)];
  while (todo.length) { const id = todo.pop(); for (const ch of frame?.chunks || []) if ((ch.modifiers || []).includes(id) && ch.head && !heads.has(ch.head)) { heads.add(ch.head); todo.push(ch.head); } for (const r of frame?.relations || []) if (MODIFIER_REL_TYPES.has(r.type) && r.to_span === id && r.from_span && !heads.has(r.from_span) && r.from_span !== String(spanId)) { heads.add(r.from_span); todo.push(r.from_span); } }
  heads.delete(String(spanId)); return [...heads].sort();
}
export function frameCueDecisionNqr2(frame, spanId) {
  const P = NQR2_OWNED_ASSOCIATION_POLICY;
  for (const h of frameEnclosingHeadsNqr2(frame, spanId)) { const hr = frame?.roles?.[h]?.role || ''; if (P.frame_refused_np_heads.includes(hr)) return {role: null, refused: `cue_inside_${hr}_np`}; }
  const fr = frame?.roles?.[spanId]; if (!fr || !fr.role) return {role: null, refused: ''};
  if (P.frame_refused_cue_roles.includes(fr.role)) return {role: null, refused: `cue_frame_role_${fr.role}`};
  if (P.frame_role_map[fr.role]) return {role: P.frame_role_map[fr.role], refused: ''};
  if (fr.role === 'modifier') return {role: 'domain', refused: ''};
  if (fr.role === 'subject') { const alt = (fr.alternatives || []).map(a => P.frame_role_map[a]).find(Boolean); return alt ? {role: alt, refused: ''} : {role: null, refused: 'cue_frame_role_subject'}; }
  return {role: null, refused: `cue_frame_role_${fr.role}`};
}

                                                                                                                     
export function resolveOwnedAssociationsNqr2({intent, passes, assoc, graph, avoid = null, frame = null} = {}) {
  const spans = briefSpans(intent), byId = new Map((intent?.spans || []).map(s => [s.id, s])), tokens = spans.filter(s => s.span_type === 'token'), avoided = x => Boolean(avoid && typeof avoid.has === 'function' && avoid.has(nk(x)));
                                                                                                                                   
  const positiveTokens = new Set(tokens.filter(s => s.polarity === 'positive' && framePositive(s, frame)).flatMap(spanKeys)), negativeTokens = new Set(tokens.filter(s => s.polarity === 'negative' || s.role === 'exclusion' || !framePositive(s, frame)).flatMap(spanKeys));
  const avoidKeys = new Set([...(intent?.compatibility_projection?.avoid_terms || intent?.avoid_terms || [])].map(pk).filter(Boolean));
  const rels = resolverRelationsNqr2(intent, frame), frameRole = s => NQR2_OWNED_ASSOCIATION_POLICY.frame_role_map[frame?.roles?.[s.id]?.role || ''] || '';
                                                                                                                                        
                                                                                                                       
  const fUnit = t => { const f = frame?.spans?.[t?.id]; return f ? `${f.clause_id}|${f.list_item_id}` : null; };
  const sameUnitNqr2 = (a, b) => Boolean(a && b && a.clause_id === b.clause_id && a.list_item_id === b.list_item_id && (!frame || (fUnit(a) !== null && fUnit(a) === fUnit(b))));
  const boundaryBetween = (left, right) => Boolean(frame && (frame.diagnostics?.boundaries || []).some(b => b.before_span === right.id && b.after_span === left.id && b.kind !== 'hyphen'));
  const tokOf = s => s?.span_type === 'token' ? s : byId.get((s?.component_span_ids || []).at(-1));
  const cueRoleOk = (s, roles) => { if (!frame) return roles.includes(s.role) || roles.includes(frameRole(s)); const t = tokOf(s); if (!t) return false; const d = frameCueDecisionNqr2(frame, t.id); if (d.refused) return false; return roles.includes(d.role || s.role); };
  const activations = [], states = [];
  for (const r of assoc?.records || []) {
    const cues = new Set((r.cue_lemmas || []).map(pk)), st = {record_id: r.id, state: 'ABSTAIN', reason: '', activations: 0}; states.push(st);
    const roles = r.allowed_cue_roles || [], cueLike = spans.filter(s => s.polarity === 'positive' && framePositive(s, frame) && !frame?.spans?.[s.id]?.hygiene && spanKeys(s).some(k => cues.has(k))), cueSpans = cueLike.filter(s => cueRoleOk(s, roles));
    const rival = (r.rival_readings || []).find(rv => (rv.cue_tokens || []).map(pk).some(t => positiveTokens.has(t) || negativeTokens.has(t)));
    if ([...cues].some(c => negativeTokens.has(c))) { st.reason = 'cue_negated'; continue; }
    if ([...cues].some(c => avoidKeys.has(c) || avoided(c))) { st.reason = 'cue_avoided'; continue; }
    if (rival) { st.reason = `rival_reading_cue:${rival.reading}`; continue; }
    if (!cueSpans.length) { const why = frame ? [...new Set(cueLike.map(s => frameCueDecisionNqr2(frame, tokOf(s)?.id).refused).filter(Boolean))].sort() : []; st.reason = why.length ? `cue_refused_by_frame:${why.join('|')}` : 'no_cue'; continue; }
    const req = r.partner_requirement || {}, lexAny = new Set(req.partner_lexfiles_any || []), relTypes = new Set(req.relations || []), found = [];
    for (const cue of cueSpans) {
      const cueTok = cue.span_type === 'token' ? cue : byId.get((cue.component_span_ids || []).at(-1)); if (!cueTok) continue;
      const sel = selectionForSpanNqr2(cueTok, passes), resolved = Boolean(sel && ['SELECTED', 'SHARED_EVIDENCE_ONLY'].includes(sel.state) && (sel.selected_ids || []).some(id => (r.activation_sense_ids || []).includes(String(id))));
      for (const rel of rels) {
        if (!relTypes.has(rel.type)) continue; const other = rel.from_span === cueTok.id ? rel.to_span : rel.to_span === cueTok.id ? rel.from_span : null; if (!other) continue; const partner = byId.get(other);
        if (!contentSpan(partner, frame) || partner.id === cueTok.id || !sameUnitNqr2(partner, cueTok)) continue;
        if (!partnerEvidenceOk(partner, graph, lexAny) && !resolved) continue;
        found.push({path: resolved ? 'resolved_reading' : 'structural_cue', cue: cueTok, partner, relation_type: rel.type, relation_id: rel.id, relation_source: rel.source, priority: resolved ? 0 : 1});
      }
    }
    const lexOk = p => partnerEvidenceOk(p, graph, lexAny);
    for (const cue of cueSpans) {
      const cueTok = cue.span_type === 'token' ? cue : byId.get((cue.component_span_ids || []).at(-1)), i = tokens.findIndex(t => t.id === cueTok?.id); if (i < 0) continue;
      const sameUnit = t => sameUnitNqr2(t, cueTok), item = tokens.filter(sameUnit), terse = item.some(t => (t.role_evidence || []).some(e => TERSE_RULES.has(String(e.rule_id || ''))));
      if (relTypes.has('terse_compound_adjacent') && terse) for (const j of [i - 1, i + 1]) { const p = tokens[j]; if (sameUnit(p) && !(j < i ? boundaryBetween(p, cueTok) : boundaryBetween(cueTok, p)) && contentSpan(p, frame) && p.id !== cueTok.id && lexOk(p)) found.push({path: 'structural_cue', cue: cueTok, partner: p, relation_type: 'terse_compound_adjacent', relation_id: `adjacent:${cueTok.id}:${p.id}`, relation_source: 'resolver', priority: 1}); }
      if (relTypes.has('for_purpose_pattern') && pk(tokens[i + 1]?.surface) === 'for' && sameUnit(tokens[i + 1])) for (let j = i + 2; j <= Math.min(tokens.length - 1, i + 4); j++) { const p = tokens[j]; if (!sameUnit(p)) break; if (contentSpan(p, frame) && lexOk(p)) { found.push({path: 'structural_cue', cue: cueTok, partner: p, relation_type: 'for_purpose_pattern', relation_id: `for:${cueTok.id}:${p.id}`, relation_source: 'resolver', priority: 1}); break; } }
    }
    for (const ph of r.phrase_cues || []) {
      const words = pk(ph).split(' '); for (let i = 0; i + words.length <= tokens.length; i++) { const run = tokens.slice(i, i + words.length); if (run.some((t, k) => t.polarity !== 'positive' || !framePositive(t, frame) || !sameUnitNqr2(t, run[0]) || (k > 0 && boundaryBetween(run[k - 1], t)))) continue; if (run.every((t, k) => spanKeys(t).includes(words[k]))) found.push({path: 'phrase_cue', cue: run.at(-1), partner: run[0], relation_type: 'authored_phrase_cue', relation_id: `phrase:${pk(ph)}`, relation_source: 'resolver', priority: 1}); }
    }
    if (!found.length) { st.reason = 'no_structural_partner_or_partner_evidence'; continue; }
    found.sort((x, y) => x.priority - y.priority || Number(x.cue.start || 0) - Number(y.cue.start || 0) || Number(x.partner.start || 0) - Number(y.partner.start || 0));                                                                                            
    const best = found[0]; st.state = 'ACTIVE'; st.reason = best.path; st.activations = found.length;
    const linked = rels.filter(rel => relTypes.has(rel.type) && (rel.from_span === best.cue.id || rel.to_span === best.cue.id)).map(rel => byId.get(rel.from_span === best.cue.id ? rel.to_span : rel.from_span)).filter(s => contentSpan(s, frame) && sameUnitNqr2(s, best.cue));
    const anchorIds = [...new Set([best.cue.id, best.partner.id, ...linked.map(s => s.id)])];
    const cueSel = selectionForSpanNqr2(best.cue, passes), cueCandidateIds = new Set((best.cue.lemma_candidates || []).flatMap(c => c.sense_ids || []).map(String)), boundSenses = (r.activation_sense_ids || []).map(String).filter(id => cueCandidateIds.has(id)).sort();
    activations.push({record_id: r.id, record_hash: r.source_hash, path: best.path, cue_span_id: best.cue.id, cue_surface: best.cue.surface, partner_span_id: best.partner.id, partner_surface: best.partner.surface, relation_type: best.relation_type, relation_id: best.relation_id, relation_source: best.relation_source, evidence_span_ids: [best.cue.id, best.partner.id], anchor_span_ids: anchorIds, text_order: Number(best.cue.start || 0), priority: best.priority, cue_sense_state: cueSel?.state || 'UNKNOWN', partner_sense_state: selectionForSpanNqr2(best.partner, passes)?.state || 'UNKNOWN', bound_activation_sense_ids: boundSenses});
  }
  activations.sort((a, b) => a.priority - b.priority || a.text_order - b.text_order || a.record_id.localeCompare(b.record_id));
  const kept = activations.slice(0, NQR2_OWNED_ASSOCIATION_POLICY.max_active_records); for (const a of activations.slice(NQR2_OWNED_ASSOCIATION_POLICY.max_active_records)) { const s = states.find(x => x.record_id === a.record_id); s.state = 'ABSTAIN'; s.reason = 'max_active_records'; }
  return {activations: kept, record_states: states};
}

                                                                                                                                   
                                                                                             
export function ownedAssociationCandidatesNqr2({root, intent, passes, graph, bank, avoid = null, frame = null, scoreProposal = null, assoc = null} = {}) {
  const a = assoc || loadOwnedAssociationsNqr2(root, {graph, bank}), res = resolveOwnedAssociationsNqr2({intent, passes, assoc: a, graph, avoid, frame}), candidates = [], rejected = [];
  for (const act of res.activations) {
    const r = a.byId.get(act.record_id);
    for (const q of r?.proposals || []) { const s = scoreProposal ? scoreProposal(q, r, act) : {eligible: true, material_score: 0}; if (s.eligible === false) { rejected.push({record_id: r.id, lemma: nk(q.lemma), reason: s.reason || 'ineligible'}); continue; } candidates.push({record_id: r.id, record_hash: r.source_hash, activation: act, proposal: {lemma: nk(q.lemma), sense_id: String(q.sense_id), association_type: String(q.association_type || '')}, material_score: Number(s.material_score || 0), caution: s.caution || null}); }
  }
  candidates.sort((x, y) => x.activation.priority - y.activation.priority || x.activation.text_order - y.activation.text_order || x.record_id.localeCompare(y.record_id) || y.material_score - x.material_score || x.proposal.lemma.localeCompare(y.proposal.lemma));
  return {asset: {asset_id: a.asset_id, file_sha256: a.file_sha256, content_sha256: a.content_sha256}, activations: res.activations, record_states: res.record_states, candidates, rejected};
}
