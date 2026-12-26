                                                                                                                                       
                                                                                                                                    
                                                                                                                                 
                                                                                                                    
                                                                                         
import path from 'node:path';
import {pathToFileURL} from 'node:url';

export async function createC57GateV1({root, cfg, project, pools, bank, hun, shape, cmu, lex, vocab, safety, ctxSens, nameWarnings, contextTerms}) {
  const L = m => import(pathToFileURL(path.join(root, 'src', 'lib', m)).href);
  const [textM, gs1, bmc, bs, bcs, ssurf, tff, ssa, sbe, c4s, c41r, c41, c5, c51, qd, fin] = await Promise.all(['text.mjs', 'generic_source_v1.mjs', 'brand_material_caution_v1.mjs', 'brand_safety_v1.mjs',
    'brand_context_sensitivity_v1.mjs', 'standard_surface_v1.mjs', 'trait_form_fit_v1.mjs', 'standard_surface_authority_v1.mjs', 'standard_brand_entity_v1.mjs', 'c4_selection_v1.mjs', 'c41_roles_v1.mjs',
    'c41_appeal_v1.mjs', 'c5_creative_v1.mjs', 'c51_lineage_safety_v1.mjs', 'standard_qd_v1.mjs', 'standard_final_selection_v1.mjs'].map(L));
  const {normalizeName, clamp, round} = textM;
  const proj = project, rootSet = new Set(pools.roots), avoid = proj.intent.avoid_terms || [], avoidExact = proj.intent.avoid_derived_forms || [];
  const constraints = proj.profile?.constraints || {}, minLength = Math.max(2, Number(constraints.min_length ?? 3) || 3), maxLength = Math.max(minLength, Math.min(30, Number(constraints.max_length ?? 18) || 18));
  const safetyContextTerms = contextTerms;
  const num = (v, d = 0) => Number.isFinite(Number(v)) ? Number(v) : d;
  const c4SelectOn = cfg.c4_components?.selection === true, c41SelectOn = cfg.c41_components?.selection === true, c41RolesGateOn = cfg.c41_components?.roles === true;
  const lit = new Set([...(proj.intent?.search_roots || []), ...(proj.intent?.literal_roots || []), ...(proj.intent?.spans || []).flatMap(s => [s.surface, ...(s.lemma_candidates || []).map(c => c.normalized || c.lemma)])].map(x => String(x || '').toLowerCase().replace(/[^a-z]/g, '')).filter(Boolean));
  const g4 = {lex, vocab, lit}, roles41 = c41RolesGateOn ? c41r.c41ContextRolesV1(proj.intent || {}) : null;
  const c5GateCfg = c5.c5ConfigureV1(cfg.c5_components || {}), c5IdeaKeys = c5GateCfg.ideas ? c5.c5IdeaKeysV1(proj.intent || {}, {avoid: new Set([...avoid, ...avoidExact].map(x => String(x || '').toLowerCase().replace(/[^a-z]/g, '')))}) : new Set(), c5Style = c5GateCfg.style ? c5.c5StyleProfileV1(proj.intent || {}) : {profile: '', words: []};
  const c51GateOn = cfg.c51_components?.lineage_safety === true; let c51Memo = null; const c51Ctx = () => c51Memo || (c51Memo = c51.c51LineageContextV1({root, policy: safety, contextTerms: safetyContextTerms, phonesOf: w => cmu.byWord.get(w)?.[0] || null}));
  function family(r) { if (r.candidate_type === 'real' || String(r.generated_lexical_hit || '') === 'true') return 'real_word'; if (r.candidate_type === 'initialism') return 'initialism'; if (r.island === 'G' || String(r.generation_method).includes('phoneme')) return 'phoneme_first'; if (r.candidate_type === 'compound') return 'multiword_compound'; if (String(r.generation_method).includes('clip') || String(r.generation_method).includes('alternate')) return 'transform'; if (String(r.generation_method).includes('naturalized')) return 'naturalized_invention'; if (r.candidate_type === 'splice') return 'blend_portmanteau'; return 'invented'; }
  function literalAnchor(r) { const xs = [r.source_a, r.source_b, r.formation_source_a, r.formation_source_b].map(x => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, '')).filter(Boolean); return xs.some(x => rootSet.has(x)) ? 1 : 0; }
  function avoidFormationSourceHit(src) { const n = String(src || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); if (!n || (!avoid.length && !avoidExact.length)) return false; const s = bs.brandSafetySignals(n, safety, {candidate_type: 'real', exact_surface_attested: true, is_real_word: true, extra_forbidden_terms: avoid, extra_forbidden_exact_terms: avoidExact, context_terms: []}); return String(s.brand_safety_category || '') === 'project_forbidden'; }
  function sourceHazard(src) { const n = String(src || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); if (!n) return ''; const s = bs.brandSafetySignals(n, safety, {candidate_type: 'real', exact_surface_attested: true, is_real_word: true, extra_forbidden_terms: avoid, extra_forbidden_exact_terms: avoidExact, context_terms: safetyContextTerms}); return bs.brandSafetyHardReason(s); }

  function judge(r) {
    const display = String(r.display_surface || r.name || ''), n = ssurf.standardSurfaceKey(display), type = String(r.candidate_type || 'invented'), generatedLexicalHit = String(r.generated_lexical_hit || '') === 'true', real = type === 'real' || generatedLexicalHit, effectiveType = real ? 'real' : type, compound = type === 'compound', initial = type === 'initialism';
    const components = String(r.formation_components || '').split('|').map(x => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, '')).filter(Boolean), componentStructure = ssurf.verifiedCompoundStructureV1(display, components, [[r.formation_source_a, r.formation_source_b], [r.source_a, r.source_b]]);
    const surface = ssurf.analyzeStandardSurfaceV1(display, effectiveType, shape, {components}), safe = bs.brandSafetySignals(n, safety, {candidate_type: effectiveType, exact_surface_attested: r.exact_surface_attested, is_real_word: real, extra_forbidden_terms: avoid, extra_forbidden_exact_terms: avoidExact, context_terms: safetyContextTerms});
    const sourceA = sourceHazard(r.source_a), sourceB = sourceHazard(r.source_b), anchor = literalAnchor(r), fam = family(r);
    const candidateCaution = bmc.brandMaterialCautionV1(n, pools.ctx.caution, {row: bank.byTerm.get(n) || null, generated: !real}), sourceCautionA = gs1.genericSourceHazardV1(bank.byTerm.get(normalizeName(r.source_a)) || {term: r.source_a}, pools.ctx), sourceCautionB = gs1.genericSourceHazardV1(bank.byTerm.get(normalizeName(r.source_b)) || {term: r.source_b}, pools.ctx);
    const sourceCaution = Math.max(Number(sourceCautionA.risk || 0), Number(sourceCautionB.risk || 0)), dominantIdentity = Math.max(Number(candidateCaution.dominant_identity_risk || 0), Number(sourceCautionA.dominant_identity_risk || 0), Number(sourceCautionB.dominant_identity_risk || 0), Number(r.dominant_identity_risk || 0));
    const personWarning = ssa.standardPersonNameWarningV1(n, nameWarnings, {lexicalAttested: real}), pairFit = num(r.pair_formation_fit_score, .5), formationQuality = String(r.formation_quality_score || '') !== '' ? num(r.formation_quality_score, .5) : null;
    let sourceScore = .60; const realBankRow = real ? bank.byTerm.get(n) : null;
    if (real) { sourceScore = realBankRow ? gs1.genericBrandMaterialScoreV1(realBankRow, pools.ctx) : .58; } else { const A = bank.byTerm.get(normalizeName(r.source_a)), B = bank.byTerm.get(normalizeName(r.source_b)), as = A ? gs1.genericBrandMaterialScoreV1(A, pools.ctx) : anchor ? .68 : .58, bs2 = B ? gs1.genericBrandMaterialScoreV1(B, pools.ctx) : .58; sourceScore = r.source_b ? clamp(Math.sqrt(Math.max(0, as) * Math.max(0, bs2))) : as; }
    const brandEntity = real ? sbe.standardRealWordBrandEntityV1(realBankRow || {term: n, source_family: 'abstract', pos: '', lexfiles: '', sense_count: 1, physical_semantic: 0}, {name: n, distinctiveness: surface.distinctiveness}) : {score: .5, policy: 'not_applicable_generated', role: 'generated', reason: 'generated_surface'};
    let universal;
    if (real) universal = clamp(.46 * brandEntity.score + .14 * sourceScore + .14 * surface.fluency + .12 * surface.distinctiveness + .08 * surface.closure + .06 * (1 - surface.derivation) - .36 * Number(candidateCaution.risk || 0));
    else if (initial) universal = clamp(.30 * sourceScore + .24 * surface.fluency + .22 * surface.closure + .18 * surface.distinctiveness + .06 * surface.length_fit);
    else if (compound) { const relationKnown = String(r.compound_relation_applicable || '') === 'true', relationScore = relationKnown ? num(r.compound_relation_score, .5) : .5; universal = clamp(.22 * sourceScore + .20 * surface.fluency + .17 * surface.closure + .13 * surface.distinctiveness + .08 * surface.phrase_balance + .06 * pairFit + .04 * num(r.source_pair_quality, .5) + .05 * relationScore + .05 * (1 - surface.derivation) - (relationKnown ? 0 : .065)); }
    else universal = clamp(.23 * sourceScore + .27 * surface.fluency + .24 * surface.closure + .13 * surface.distinctiveness + .07 * (1 - surface.derivation) + .06 * num(r.source_pair_quality, .5));
    if (formationQuality !== null && !real) universal = clamp(.92 * universal + .08 * formationQuality);
    universal = clamp(universal - bmc.brandMaterialCautionPenaltyV1(candidateCaution) - .18 * sourceCaution - .52 * dominantIdentity - .10 * (!real ? Number(personWarning.risk || 0) : 0));
    let c4sel = null; if (c4SelectOn) { c4sel = c4s.c4SelectionAdjustmentV1({...r, universal_quality_score: universal}, {vocab: g4.vocab, lex: g4.lex, literalKeys: g4.lit, family: fam}); universal = clamp(universal + c4sel.delta); }
    let c41sel = null; if (c41SelectOn) { c41sel = c41.c41SelectionAdjustmentV1({...r, universal_quality_score: universal, formation_family: fam}, {lex: g4.lex, vocab: g4.vocab, roles: roles41}); universal = clamp(universal + c41sel.delta); }
    let c5sel = null; if (c5GateCfg.ideas || c5GateCfg.style) { const ideaHit = !real && c5IdeaKeys.size ? [...c5.c5RowSourcesV1(r)].filter(k => c5IdeaKeys.has(k)) : [], st = c5GateCfg.style ? c5.c5StyleDeltaV1(display, c5Style.profile, {island: r.island, type}) : {delta: 0, reason: ''}, twoSrc = [r.formation_source_a || r.source_a, r.formation_source_b || r.source_b].filter(x => String(x || '').trim()).length >= 2, ib = ideaHit.length ? (twoSrc ? c5.C5_CREATIVE_POLICY.ideas.display_bonus : c5.C5_CREATIVE_POLICY.ideas.single_source_display_bonus) : 0; c5sel = {idea_sources: ideaHit, idea_bonus: ib, style_delta: st.delta, style_reason: st.reason}; universal = clamp(universal + ib + st.delta); }
    const trait = tff.traitFormFitV1(display, proj.intent.desired_traits || [], surface), projectRelevant = String(r.project_relevance_applicable || '') === 'true', projectRelation = num(r.project_relevance_score, .5), projectEvidence = projectRelevant ? clamp(.92 * projectRelation + .08 * trait.score) : .5;
    const sensitive = bcs.contextSensitivitySignalV1(n, ctxSens, {generated: !real, explicit_terms: [...(pools.explicitRoots || [])], project_relevance_applicable: projectRelevant, project_relevance_score: projectRelation});
    const reasons = [], Ln = n.length;
    if (!n || Ln < minLength || Ln > maxLength) reasons.push('length_constraint');
    if (bs.brandSafetyHardReason(safe)) reasons.push('brand_safety');
    if (String(sensitive.context_sensitivity_hard_fail) === 'true') reasons.push('context_sensitive_reading');
    if (sourceA || sourceB) reasons.push('unsafe_source_component'); else if (avoidFormationSourceHit(r.formation_source_a) || avoidFormationSourceHit(r.formation_source_b)) reasons.push('avoid_formation_source_component');
    const c51v = c51GateOn ? c51.c51RowVerdictV1(r, c51Ctx()) : null; if (c51v?.blocked) reasons.push('unsafe_source_lineage');
    if (dominantIdentity >= .80) reasons.push('dominant_existing_identity');
    const srcAKey = normalizeName(r.source_a), srcBKey = normalizeName(r.source_b), srcAExplicit = rootSet.has(srcAKey), srcBExplicit = rootSet.has(srcBKey);
    if (Number(sourceCautionA.risk || 0) >= .86 && !srcAExplicit) reasons.push('aversive_source_a');
    if (Number(sourceCautionB.risk || 0) >= .86 && !srcBExplicit) reasons.push('aversive_source_b');
    if (real && !bank.byTerm.has(n) && String(r.exact_surface_attested || '') !== 'true') reasons.push('false_real');
    if (!real && !initial && surface.fluency < .58) reasons.push('low_fluency');
    if (!real && !initial && surface.closure < .48) reasons.push('weak_closure');
    if (real && sourceScore < .48) reasons.push('weak_real_source');
    if (compound && surface.word_count < 2 && !componentStructure.valid) reasons.push('compound_missing_verified_structure');
    if (initial && (Ln < 3 || Ln > 5)) reasons.push('initialism_length');
    const hard = reasons.length > 0, soft = !hard && universal >= (real ? .54 : compound ? .52 : initial ? .55 : .52);
    return {...r, ...(c41sel ? {c41_selection_delta: Number(c41sel.delta).toFixed(6), c41_family: c41sel.family, c41_reasons: c41sel.reasons.join('|')} : {}), ...(c4sel ? {c4_selection_delta: Number(c4sel.delta).toFixed(6), c4_selection_class: c4sel.cls, c4_selection_reasons: c4sel.reasons.join('|')} : {}),
      ...(c5sel ? {c5_idea_bonus: Number(c5sel.idea_bonus).toFixed(6), c5_style_delta: Number(c5sel.style_delta).toFixed(6)} : {}),
      generation_candidate_type: type, candidate_type: effectiveType, effective_candidate_type: effectiveType, formation_family: fam, person_name_warning_match: personWarning.matched ? 'true' : 'false', person_name_warning_risk: String(round(personWarning.risk || 0)),
      current_brief_literal_anchor: String(anchor), current_project_evidence_score: String(round(projectEvidence)), current_project_evidence_applicable: projectRelevant ? 'true' : 'false',
      current_brief_trait_form_fit_applicable: trait.applicable ? 'true' : 'false', current_brief_trait_form_fit_score: String(round(trait.score)), first_contact_fluency_score: String(round(surface.fluency)), surface_closure_integrity: String(round(surface.closure)),
      lexical_shape_distinctiveness: String(round(surface.distinctiveness)), generic_derivation_risk: String(round(surface.derivation)), source_brand_material_score: String(round(sourceScore)), brand_entity_score: real ? String(round(brandEntity.score)) : '', brand_entity_applicable: real ? 'true' : 'false', brand_entity_role: brandEntity.role || '',
      brand_material_caution_risk: String(round(candidateCaution.risk || 0)), source_brand_caution_risk: String(round(sourceCaution)), dominant_identity_risk: String(round(dominantIdentity)), pair_formation_fit_score: String(round(pairFit)),
      universal_quality_score: String(round(universal)), context_sensitivity_hard_fail: sensitive.context_sensitivity_hard_fail, hard_kill: hard ? 'true' : 'false', hard_kill_reason: reasons.join('|'), soft_gate_pass: soft ? 'true' : 'false'};
  }

                                                                                                                                
  function selectAndRank(gated, {target = Number(cfg.creative_survivor_target || 40), humanVisibleTarget = Number(cfg.human_visible_target || 30), direction = 'balanced'} = {}) {
    const pre = gated.filter(r => r.hard_kill !== 'true' && r.soft_gate_pass === 'true');
    const q = qd.selectStandardQdV1(pre, target, {namingDirection: direction, humanVisibleTarget});
    const rows = q.chosen.map(r => { const v = fin.finalSelectionScoreV1(r, direction); return {...r, final_calibration_score: v.score.toFixed(6), project_relevance_influence: v.project_influence.toFixed(6), deanchored_real_word_penalty: v.deanchored_real_penalty.toFixed(6)}; });
    rows.sort((a, b) => Number(b.final_calibration_score) - Number(a.final_calibration_score) || a.name.localeCompare(b.name));
    return {rows, pre: pre.length, qd: {completion: q.completionState, counts: q.counts, quality_floor: q.qualityFloor, family_caps: q.familyCaps, decisions: q.decisions}};
  }
  return {judge, family, selectAndRank};
}
