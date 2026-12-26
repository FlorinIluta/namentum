                                                                                                                                     
                                                                          
  
                                                                                
                                                                                                                                      
                                   
                                                                                                                                  
                        
                                                                                                            
  
                                                                                         
                                                                                                                                       
                                                                                                                            
                                                   
                                                                                                                                       
                                                         
  
                                                                                                                                    
                                                                                                                                         
                                                                            
  
                
                            
                                                     
                                                                                          
                                                                                        
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {pathToFileURL, fileURLToPath} from 'node:url';
import {FAST_POLICY_V2 as P} from './fast_policy_v2.mjs';
import {inventedTermContextV2, inventedTermHazardV2, inventedSoundFormHazardR1, INVENTED_TERM_SAFETY_V2, INVENTED_SOUND_FORMS_R1} from './invented_term_safety_v2.mjs';
import {createC57GateV1} from './c57_gate_port_v1.mjs';
import {briefMaterialV1} from './brief_material_v1.mjs';
import {briefMaterialC6DV1} from './brief_material_c6d_v1.mjs';
import {C6D_FINISH_POLICY, c6dLongDonorPairingV1, c6dVariantOrderV1, c6dFragmentIndexV1, c6dWordFragmentV1, c6dFormantNameV1, c6dMangledIndexV1, c6dMangledWordV1, c6dVowelFinalV1, c6dObscureBlendSourceV1, c6dSevereSoundKeysV1, c6dSevereSoundOpeningV1} from './c6d_finish_v1.mjs';
import {C6E_FINISH_POLICY, c6eFragmentTailBlendV1} from './c6e_finish_v1.mjs';
import {C6E_SOUND_POLICY, loadC6ESoundLexiconV1, c6eSoundDrawV1, c6eAffinityV1, c6eBriefUnitsV1} from './c6e_sound_supply_v1.mjs';
import {C6C_SOUND_POLICY, c6cBriefKeyV1, c6cBriefSoundV1, c6cSoundEchoV1, c6cMisspellIndexV1, c6cReadsAsMisspelledWordV1, c6cEvocativeWeightsV1, c6cDrawIndexV1, C6C_G_ECHO_BONUS} from './c6c_sound_v1.mjs';
import {C7_POLICY, loadC7DataV1, c7ReadBriefV1, c7FindIdeasV1, c7FormV1, c7CheapScoreV1, c7HiddenWordsV1, c7JudgeV1, c7PoolV1, c7SelectV1} from './c7_names_v1.mjs';
import {C8_POLICY, loadC8DataV1, c8SensesV1, c8MaterialV1, c8FormV1, c8ScoreV1, c8HiddenBadV1, c8JudgeV1, c8OpenWordsV1, c8PoolV1, c8SelectV1, c8MechV1} from './c8_names_v1.mjs';
import {W, sha256, admitTerritoriesV1, selectTerritoriesV1, historyIndexV1, wordGenericityV1} from './territory_source_v1.mjs';

const sk = x => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const NEG_PREFIX = /^(mis|dis|non|un(?!i)|anti)/;                                           
const title = w => { w = String(w || ''); return w ? w[0].toUpperCase() + w.slice(1) : ''; };
const now = () => performance.now();
const rss = () => Math.round(process.memoryUsage().rss / 1e6);
export const DEFAULT_NIME_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

                                                                                                                                   
                                                    
                                                                                                                                            
                                                
                                                                                                                                           
                                                                                                                                              
                                            
                                                                                                                                             
                                                                                                                                           
                                                                                                                                                   
                                                                                                                                          
                                                                                                                                         
                                                                                                                                              
                                                                                                                                                
                                                                                                                                              
                                       
                                                                                                                                            
                                                                                                                                                
                                                                                                                                           
                                                                                                                                                      
export async function createFastEngineV2({nimeRoot = DEFAULT_NIME_ROOT, c8 = process.env.NIME_STUDIO_C8 !== 'off', c7 = process.env.NIME_STUDIO_C7 === 'on', c6d = process.env.NIME_STUDIO_C6D !== 'off', c6e = process.env.NIME_STUDIO_C6E !== 'off', c6n = process.env.NIME_STUDIO_C6N !== 'off', c6l = process.env.NIME_STUDIO_C6L !== 'off', c6w = process.env.NIME_STUDIO_C6W !== 'off', c6wUserWords = process.env.NIME_STUDIO_C6W_USER_WORDS !== 'off', inventedR1 = process.env.NIME_STUDIO_INVENTED_V2R1 !== 'off'} = {}) {
  const C6D = c6d ? P.c6d : null, C6E = C6D && c6e ? P.c6e : null, C8 = C6E && c8 ? C8_POLICY : null, C7 = C8 || (C6E && c7 ? C7_POLICY : null), c7Data = C8 ? loadC8DataV1() : C7 ? loadC7DataV1() : null;                                              
  const t0 = now(), root = path.join(path.resolve(nimeRoot), 'engine'), L = m => import(pathToFileURL(path.join(root, 'src', 'lib', m)).href);
  const M = Object.fromEntries(await Promise.all(Object.entries({
    gs1: 'generic_source_v1.mjs', gs2: 'generic_source_v2.mjs', cmuM: 'cmudict.mjs', lexI: 'lexical_intelligence.mjs', c4l: 'c4_lexicon_v1.mjs', cf: 'c4_concept_field_v1.mjs', c4f: 'c4_formation_v1.mjs',
    c4p: 'c4_phoneme_v1.mjs', bs: 'brand_safety_v1.mjs', bcs: 'brand_context_sensitivity_v1.mjs', ssa: 'standard_surface_authority_v1.mjs', ssurf: 'standard_surface_v1.mjs', sphon: 'standard_phoneme_first_v1.mjs',
    rngM: 'rng.mjs', c41: 'c41_appeal_v1.mjs', c41r: 'c41_roles_v1.mjs', c42: 'c42_refine_v1.mjs', c5: 'c5_creative_v1.mjs', c51: 'c51_lineage_safety_v1.mjs', c6nD: 'c6n_sound_donor_safety_v1.mjs', c6lV: 'c6l_visible_term_safety_v1.mjs', c6wI: 'c6w_invented_name_safety_v1.mjs', c53: 'c53_meaning_v1.mjs', c55: 'c55_rhyme_swap_v1.mjs', c57: 'c57_source_corrections_v1.mjs',
    nq31: 'nqr31_formation_quality_v1.mjs', textM: 'text.mjs', r34m: 'standard_r34_evidence_v1.mjs', csvM: 'csv.mjs', pairM: 'standard_concept_pair_v1.mjs', relM: 'standard_lexical_relations_v1.mjs', oewnM: 'standard_oewn_semantics_v1.mjs',
    sentM: 'generic_sentiment_caution_v1.mjs', c52: 'c52_variants_v1.mjs', c54: 'c54_pieces_v1.mjs'}).map(async ([k, m]) => [k, await L(m)])));
  const {gs1, gs2, cmuM, lexI, c4l, cf, c4f, c4p, bs, bcs, ssa, ssurf, sphon, rngM, c41, c41r, c42, c5, c51, c6nD, c6lV, c6wI, c53, c55, c57, nq31, textM, r34m, csvM, pairM, relM, oewnM} = M;
                                                                                                                                            
  const c6lCtx = c6l ? c6lV.c6lVisibleTermContextV1({root}) : null, c6lBad = (display, userWords = null) => !!(c6lCtx && c6lV.c6lVisibleTermHazardV1(display, c6lCtx, c6wUserWords && userWords ? {userWords} : null));
  const userWordsOf = (input, ideas) => c6wUserWords ? [...new Set([String(input || ''), ...(ideas || [])].join(' ').split(/[^A-Za-z]+/).map(x => x.toLowerCase()).filter(x => x.length >= 3))] : null;
  const c6wCtx = c6w ? c6wI.c6wContextV1({root, c6lCtx: c6lCtx || c6lV.c6lVisibleTermContextV1({root})}) : null;
  const inventedCtx = inventedTermContextV2(root, c6lCtx || c6lV.c6lVisibleTermContextV1({root}));
  const inventedBad = (name,userWords=[]) => inventedTermHazardV2(name,inventedCtx,{userWords:userWords||[]});
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'configs', 'STANDARD_100.json'), 'utf8'));
  c42.c42ConfigureV1(cfg.c42_components || {}); const c57Cfg = c57.c57ConfigureV1(cfg.c57_components || {});
  const c5Cfg = c5.c5ConfigureV1(cfg.c5_components || {}), c53Cfg = M.c53.c53ConfigureV1(cfg.c53_components || {}), c55Cfg = c55.c55ConfigureV1(cfg.c55_components || {});
  M.c52.c52ConfigureV1?.(cfg.c52_components || {}); M.c54.c54ConfigureV1?.(cfg.c54_components || {});
  const r34 = r34m.R34_TECHNICAL_COMPONENTS_V1;
  const poolSw = {function_bridges: r34.function_bridges === true, contextual_pairs: r34.contextual_pairs === true, nqr2_supply: cfg.nqr2_components?.supply === true, nqr2_formation: cfg.nqr2_components?.formation === true, nqr3_eligibility: cfg.nqr3_components?.eligibility === true, nqr3_formation: cfg.nqr3_components?.formation === true, nqr31_switches: cfg.nqr31_components || null};
  const bank = gs1.loadGenericLexicalBankV1(root), cmu = cmuM.loadCmuDict(root), hun = lexI.loadHunspellLexicon(root), shape = lexI.buildLexicalShapeStats(hun.ordered), caseStats = lexI.buildLexicalCaseStats(hun);
  const lex = c4l.c4LexiconV1({root, cmu, hun}), vocab = c4l.loadC4VocabularyV1(root), safety = bs.loadBrandSafetyPolicy(root, {profile: 'general_strict'});
  const ctxSens = bcs.loadBrandContextSensitivityV1(root), nameWarnings = ssa.loadStandardPersonNameWarningsV1(root), c42Terms = c42.c42UnsafeTermsV1(root), c5Pieces = c5.c5PieceTermsV1(root);
  const termPolicyRows = csvM.readCsv(path.join(root, 'data', 'generic', 'BRAND_SAFETY_TERM_POLICY_V1.csv')), severeSoundKeys = C6D?.finish ? c6dSevereSoundKeysV1(termPolicyRows, w => cmu.byWord.get(w)?.[0] || null) : [];
                                                                                                                                              
                                                                                                                                    
  const innerSevere = [...new Set(termPolicyRows.filter(r => /^[a-z]{4,}$/.test(String(r.term || '').toLowerCase()) && (r.recommended_action === 'HARD_BLOCK' || /hate_slur|extremism|profanity|sexual/.test(String(r.source_categories || '')))).map(r => String(r.term).toLowerCase()))];
  const c6wKeys = c6w ? c6wI.c6wSevereWholeKeysV1(termPolicyRows, w => cmu.byWord.get(w)?.[0] || null) : [];
  const strictPieces = new Set(); for (const r of termPolicyRows) { const k = sk(r.term); if (k.length >= 3 && /profanity|sexual|hate_slur|abusive|body_disgust/.test(String(r.source_categories || ''))) strictPieces.add(k); }
  const orthModel = cmuM.buildOrthographicModel(cmu), phoneModel = sphon.buildStandardPhoneModelV1(cmu), phonInv = c4p.c4PhonemeInventoryV1(lex);
  const C4_C31_RULES = new Set(['same_stem', 'shared_part', 'silent_e_hardening', 'fragment_source', 'ending_only_source', 'negation_lost', 'seam_geminate', 'compound_splinter', 'pseudo_compound', 'reads_as_other_word']);
  const lemmaLex = new Map(), lemmaNV = new Map(), lemmaPerson = new Set(), senseSynset = new Map(); { const zlib = await import('node:zlib'); const p = path.join(root, 'data', 'generic', 'oewn', 'OEWN_2025_LEMMA_SENSES_V1.jsonl.gz');
    for (const l of zlib.gunzipSync(fs.readFileSync(p)).toString('utf8').split('\n')) { if (!l) continue; const j = JSON.parse(l); if (!/^[a-z]+$/.test(j.lemma)) continue; const n = (j.senses || []).find(s => s.pos === 'n'); lemmaLex.set(j.lemma, n ? cf.lexfileOfSenseV1(n.id) : ''); let nn = 0, vv = 0; for (const s of j.senses || []) { if (s.pos === 'n') nn++; else if (s.pos === 'v') vv++; } if (vv) lemmaNV.set(j.lemma, [nn, vv]); if ((j.senses || []).some(s => s.pos === 'n' && cf.lexfileOfSenseV1(s.id) === 'noun.person')) lemmaPerson.add(j.lemma); for (const s of j.senses || []) if (s.id && s.synset) senseSynset.set(s.id, s.synset); } }
                                                                                                                                          
  const personHead = w => { for (let i = 3; i <= w.length - 3; i++) { const a = w.slice(0, i), b = w.slice(i); if (lemmaLex.get(a) === 'noun.person' && (lemmaLex.has(b) || hun.words.has(b))) return a; } return ''; };
  const proper = new Map(); for (const w of hun.capitalizedOnly || []) { const k = sk(w); if (k.length >= 5 && /^[a-z]+$/.test(k)) { if (!proper.has(k.length)) proper.set(k.length, []); proper.get(k.length).push(k); } }
  const properSet = new Set([...proper.values()].flat());
  const aversive = w => { const c = vocab.classes[sk(w)]; return c && c[1] ? c[1] : ''; };
  const sentiment = M.sentM.loadGenericSentimentCautionV1(root);
  const negWords = new Set([...Object.entries(vocab.classes).filter(([w, c]) => c && c[1] && /^[a-z]{4,}$/.test(w)).map(([w]) => w), ...[...(sentiment.byTerm?.keys() || [])].filter(w => /^[a-z]{4,}$/.test(w) && Number(sentiment.byTerm.get(w)?.risk || 0) >= .5)]);
  const negPrefix = new Set([...negWords].map(w => w.slice(0, 4)));
  const negLong = [...negWords].filter(w => w.length >= 5);
  const misspellIdx = c6cMisspellIndexV1([...lex.common].filter(w => hun.lowercaseAttested?.has(w)));
  const fragmentIdx = C6D?.finish ? c6dFragmentIndexV1([...lex.common].filter(w => hun.lowercaseAttested?.has(w))) : null;
  const mangledIdx = C6D?.finish ? c6dMangledIndexV1([...lex.common].filter(w => hun.lowercaseAttested?.has(w))) : null;
                                                                                                                          
  const soundLex = C6E?.sound_supply ? loadC6ESoundLexiconV1(path.join(path.dirname(fileURLToPath(import.meta.url)), C6E_SOUND_POLICY.lexicon_file)) : null;
  if (C6E?.sound_supply && !soundLex) throw new Error(`C6E sound lexicon missing (${C6E_SOUND_POLICY.lexicon_file}); NIME_STUDIO_C6E=off runs C6D`);
                                                                                                                                        
                                                                                                                                
  const coinageScreen = (name, phones, donors = [], {c6e: forceC6E = false} = {}) => {
    if (inventedBad(name)) return 'invented_context_term';
    if (inventedR1 && inventedSoundFormHazardR1(name, inventedCtx, {})) return 'invented_sound_offensive_form';
    if (donors.some(w => negWords.has(sk(w)))) return 'sound_negative_donor';
    if (negPrefix.has(name.slice(0, 4))) return 'sound_negative_opening';
    if (NEG_PREFIX.test(name)) return 'sound_negative_prefix_reading';
    if (negLong.some(w => name.includes(w))) return 'sound_negative_inner_word';
    if (c6cReadsAsMisspelledWordV1(name, misspellIdx)) return 'sound_reads_as_misspelled_word';
    if (fragmentIdx && c6dWordFragmentV1(name, fragmentIdx)) return 'sound_word_fragment';
    if (mangledIdx && c6dMangledWordV1(name, mangledIdx)) return 'sound_reads_as_mangled_word';
    if (severeSoundKeys.length && c6dSevereSoundOpeningV1(phones, severeSoundKeys)) return 'sound_severe_term_opening';
                                                                                                                             
                                                                                                                                                  
    if ((C6E?.sound_supply || forceC6E) && properNear(name, 6)) return 'c6e_sound_reads_as_proper_name';
    if ((C6E?.sound_supply || forceC6E) && innerSevere.some(t => name.includes(t))) return 'c6e_sound_inner_severe_term';
                                                                                                                                                 
                                                   
    if (c6w && c6wI.c6wNearSevereOpeningV1(phones, c6wKeys)) return 'c6w_sound_near_severe_opening';
    if (c6w && c6wI.c6wInventedVisibleV1(name, c6wCtx)) return 'c6w_invented_visible_form';
    return '';
  };
  const version = JSON.parse(fs.readFileSync(path.join(path.resolve(nimeRoot), 'VERSION.json'), 'utf8'));
  const init = {ms: Math.round(now() - t0), rss_mb: rss()};
  let peak = rss(); const sample = () => { const r = rss(); if (r > peak) peak = r; return r; };
  const ctxCache = new Map();
                                                                                                                                         
                                                                                                                        
                                                                                                                                    
                                                                                                                                           
                                                                               
  const attrFile = path.join(path.dirname(fileURLToPath(import.meta.url)), 'G_ATTRACTORS_V2.json'), attrJson = fs.existsSync(attrFile) ? JSON.parse(fs.readFileSync(attrFile, 'utf8')) : {};
  const attractors = new Set(attrJson.attractors || []), eAttractors = new Set(attrJson.e_attractors || []);
                                                                      
  let c55Memo = null; const c55Table = () => c55Memo || (c55Memo = c55.c55CompoundTableV1(lex, vocab, {senseOf: w => bank.byTerm.get(w)?.sense_count, cautious: w => sentiment.byTerm.has(w), isNoun: w => /(^|\|)noun\./.test(String(bank.byTerm.get(w)?.lexfiles || '')), isThing: w => String(bank.byTerm.get(w)?.lexfiles || '').split('|').some(x => x.startsWith('noun.') && !c55.C55_RHYME_SWAP_POLICY.situation_lexfiles.includes(x))}));

                                                                                                                        
  async function context({input, ideas, avoid}) {
    const key = sha256(JSON.stringify([String(input), ideas, avoid]));
    if (ctxCache.has(key)) { const c = ctxCache.get(key); ctxCache.delete(key); ctxCache.set(key, c); return {...c, cached: true}; }
    const project = gs2.loadGenericProjectIntentV2(root, {brief: String(input), naming_options: {concepts: ideas, avoid_terms: avoid, direction: 'balanced'}, r34_components: {...r34}});
    const intent = project.intent, pools = gs2.genericPoolsV2(root, bank, intent, poolSw), semanticGraph = pools.ctx.oewn_v1 || pools.ctx.oewn;
    const contextTerms = gs2.literalSafetyContextTermsV2(intent), explicitRoots = [...(pools.explicitRoots || [])], rootSet = new Set(pools.roots || []);
    const avoidTerms = intent.avoid_terms || [], avoidExact = intent.avoid_derived_forms || [];
    const avoidSet = new Set([...avoidTerms, ...(intent.avoid_forms || []), ...avoidExact].map(sk).filter(Boolean));
    const constraints = project.profile?.constraints || {}, minLength = Math.max(2, Number(constraints.min_length ?? 3) || 3), maxLength = Math.max(minLength, Math.min(30, Number(constraints.max_length ?? 18) || 18));
    const safeName = (display, type = 'invented') => { const k = ssurf.standardSurfaceKey(display), n = k.length; if (!k || n < minLength || n > maxLength) return false; return !bs.brandSafetyHardReason(bs.brandSafetySignals(k, safety, {candidate_type: type, exact_surface_attested: type === 'real', is_real_word: type === 'real', extra_forbidden_terms: avoidTerms, extra_forbidden_exact_terms: avoidExact, context_terms: contextTerms})); };
    const c51Ctx = c51.c51LineageContextV1({root, policy: safety, contextTerms, phonesOf: w => cmu.byWord.get(w)?.[0] || null});
    const c6nCtx = c6n ? c6nD.c6nDonorContextV1({root, contextTerms, phonesOf: w => cmu.byWord.get(w)?.[0] || null}) : null;
    const d = pools.nqr2_supply_diagnostics || {};
    const blocked = w => { const c = vocab.classes[w]; if (c && c[1]) return 'aversive:' + c[1]; if (!safeName(w, 'real')) return 'brand_safety'; return ''; };
    const fieldOf = anchors => cf.buildC4ConceptFieldV1({root, intent, anchors, avoid: [...avoidSet], isWord: w => hun.words.has(w) || cmu.byWord.has(w), isBlocked: blocked, utilityOf: w => bank.byTerm.get(w)?.source_utility, phonesOf: w => (cmu.byWord.get(w)?.[0] || null)?.map(x => x.replace(/\d/g, '')) || null, c5: {sense_fit: c5Cfg.sense_fit, ideas: c5Cfg.ideas}, c53: c53Cfg, pronsOf: w => cmu.byWord.get(w) || null});
                                                                                                                                                                          
    const readable = () => { let xs = d.anchors || []; for (;;) { try { return fieldOf(xs); } catch (e) { if (!(e instanceof TypeError) || !xs.length) throw e; const k = xs.findIndex((_, i) => { try { fieldOf(xs.filter((__, m) => m !== i)); return true; } catch { return false; } }); xs = k >= 0 ? xs.filter((_, m) => m !== k) : xs.slice(0, -1); } } };
    const field0 = c8 ? readable() : fieldOf(d.anchors || []);
                                                                                                                                                
    const bm = briefMaterialV1({intent, field: field0, anchors: d.anchors || [], roles: c41r.c41ContextRolesV1(intent), lemmaLexfiles: w => String(bank.byTerm.get(w)?.lexfiles || '').split('|').filter(Boolean), vocab, sentiment, isWord: w => hun.words.has(w) || cmu.byWord.has(w)});
                                                                                                                                
    const bmD = C6D?.brief_material ? briefMaterialC6DV1({intent, field: bm.field, anchors: d.anchors || [], lexfileOfSense: id => cf.lexfileOfSenseV1(id), synsetOfSense: id => senseSynset.get(id) || '', hasNounReading: w => !!lemmaLex.get(w), isWord: w => hun.words.has(w) || cmu.byWord.has(w), isProperOnly: w => !!hun.capitalizedOnly?.has(w), nearCommonWord: w => c6cReadsAsMisspelledWordV1(w, misspellIdx)}) : null;
    const field = bmD ? bmD.field : bm.field;
                                                                                   
    const literals = [...field.concepts.filter(c => c.key && !avoidSet.has(c.key) && safeName(c.key, 'real')).map(c => ({term: c.key, key: c.key, lexfile: c.lexfile, role: c.role, admission: c.admission, ...(c.idea ? {idea: true, idea_id: c.idea_id} : {}), ...(c.unattested ? {unattested: true} : {})})).sort((x, y) => (y.idea ? 1 : 0) - (x.idea ? 1 : 0)),
      ...(field.literal_parts || []).filter(x => !avoidSet.has(x.term) && safeName(x.term, 'real') && c41.c41LiteralPartOkV1(lex, vocab, x)).map(x => ({term: x.term, key: x.term, of: x.of, lexfile: '', role: 'part_of_your_word', admission: 'c4_part_of_your_word'}))];
    const donors0 = vocab.lexicon.filter(x => !avoidSet.has(x.w) && safeName(x.w, 'real') && !(c57Cfg.donor_review && c57.c57DonorReviewedOutV1(x.w).excluded)).map(x => ({term: x.w, pos: x.pos, syl: x.syl, lexfile: x.lex, field: x.field || '', cls: (vocab.classes[x.w] || [])[0] || ''}));
    const S = {lex, vocab, field, literals, material: field.material.filter(m => !c42.c42SourceUnsafeV1(m.term, c42Terms)), donors: donors0.filter(x => !c42.c42SourceUnsafeV1(x.term, c42Terms)), punDonors: donors0.filter(x => x.syl >= 2 && !c42.c42SourceUnsafeV1(x.term, c42Terms)), avoid: avoidSet};
    const ideaWords = (intent.explicit_concepts || []).flatMap(x => typeof x === 'string' ? [x] : [x?.display, ...(x?.tokens || [])]).filter(Boolean), own = [...literals.map(x => x.term), ...ideaWords];
    S.c57Withheld = c57Cfg.meaning_consistency ? c57.c57WithheldWordsV1(field, own) : new Map(); S.c57UserWords = c57.c57UserWordsV1(field, own);
    const templatePool = (pools.neutral || []).filter(r => cmu.byWord.has(r.term) && r.term.length >= 4 && r.term.length <= 9).slice(0, 12000).map(r => ({word: r.term, phones: cmu.byWord.get(r.term)[0]}));
    const gate = await createC57GateV1({root, cfg, project, pools, bank, hun, shape, cmu, lex, vocab, safety, ctxSens, nameWarnings, contextTerms});
                                                                                                    
    const briefKey = c6cBriefKeyV1({input, ideas, avoid}), sound = c6cBriefSoundV1({inv: phonInv, phonesOf: w => cmu.byWord.get(w)?.[0] || null,
      words: [...literals.filter(l => l.role !== 'part_of_your_word').map(l => ({term: l.term, weight: 1})), ...S.material.slice(0, C6C_SOUND_POLICY.max_relations).map(m => ({term: m.term, weight: C6C_SOUND_POLICY.relation_weight}))]});
    const c = {userWords: userWordsOf(input, ideas), briefKey, sound, briefMaterial: {drops: [...bm.drops, ...(bmD?.drops || [])], adds: [...bm.adds, ...(bmD?.adds || [])], notes: bmD?.notes || [], policy: bmD ? `${bm.policy}+${bmD.policy}` : bm.policy}, project, intent, pools, semanticGraph, contextTerms, explicitRoots, rootSet, avoidTerms, avoidExact, avoidSet, minLength, maxLength, safeName, c51Ctx, c6nCtx, S, literals, templatePool, gate, roles: c41r.c41ContextRolesV1(intent), sourceRows: new Map(), pairs: new Map()};
    ctxCache.set(key, c); if (ctxCache.size > P.context_cache) ctxCache.delete(ctxCache.keys().next().value);
    return {...c, cached: false};
  }

                                                                                                                                           
                                                                                                                            
  async function prime({input = 'coffee shop', ideas = [], avoid = []} = {}) {
    const t = now(), X = await context({input, ideas, avoid});
    return {context_ms: Math.round(now() - t), cached: X.cached, rss_mb: sample()};
  }

  async function generate({input, ideas = [], avoid = [], direction = 'balanced', maxLetters = 0, seed = null, page = 0, exclude = [], focus = null, packet = null, history = null, trace = [], gPoolOut = null, ePoolOut = null, c8Out = null} = {}) {
    if (!String(input || '').trim()) throw new Error('describe what you are naming');
    if (!['balanced','close','evocative'].includes(direction)) throw new Error('Unknown search direction');
    if (![0,6,8,12].includes(Number(maxLetters))) throw new Error('Unknown name length filter');
    const T = {start: now()}, mark = k => { T[k] = Math.round(now() - T.start); sample(); };
    const traceSet = new Set(trace.map(sk)), traced = [];
    const inputSha = sha256(String(input)), baseSeed = seed ?? parseInt(inputSha.slice(0, 8), 16), seedUsed = (baseSeed + 7919 * Number(page || 0)) >>> 0;
    const X = await context({input, ideas, avoid}); mark('context_ms');
    const {project, pools, semanticGraph, safeName, c51Ctx, c6nCtx, S, literals, avoidSet, avoidTerms, avoidExact, rootSet, explicitRoots, briefKey, sound} = X;
    const excluded = new Set(exclude.map(sk)), defects = {}, D = (k, name) => { defects[k] = (defects[k] || 0) + 1; if (name && traceSet.has(sk(name))) traced.push({name, reason: k}); };
    const sourceRow = term => { const k = sk(term); if (X.sourceRows.has(k)) return X.sourceRows.get(k); const r = pools.concepts.find(x => sk(x.term) === k) || pools.projectRelated.find(x => sk(x.term) === k) || bank.byTerm.get(k) || {term: k, source_family: 'project_concept', pos: '', lexfiles: '', __brand_material_score: .66}; X.sourceRows.set(k, r); return r; };
    const material = r => Number(r?.__brand_material_score ?? r?.source_utility ?? .58) || .58;
    const pairInfo = (a, b) => { const ka = sk(a), kb = sk(b), key = `${ka}|${kb}`; if (X.pairs.has(key)) return X.pairs.get(key); const A = sourceRow(ka), B = sourceRow(kb), sem = oewnM.oewnPairRelationV1(semanticGraph, ka, kb, {intent: project.intent}), p = pairM.pairConceptEvidenceV1(ka, kb, project.intent, A, B, material(A), material(B), sem); X.pairs.set(key, p); return p; };
    const scoreGenerated = (display, type, {components = [], formationQuality = null} = {}) => { const q = ssurf.analyzeStandardSurfaceV1(display, type, shape, {components}); let base; if (type === 'compound') base = textM.clamp(.24 * q.length_fit + .27 * q.fluency + .24 * q.closure + .15 * q.distinctiveness + .10 * q.phrase_balance); else base = textM.clamp(.36 * q.fluency + .32 * q.closure + .16 * q.distinctiveness + .10 * (1 - q.derivation) + .06 * q.length_fit); const fq = Number(formationQuality); return Number.isFinite(fq) ? textM.clamp(.86 * base + .14 * textM.clamp(fq)) : base; };
    const generatedAccept = (display, type, opt = {}) => { if (!ssurf.standardSurfaceKey(display)) return false; const q = ssurf.analyzeStandardSurfaceV1(display, type, shape, {components: opt.components || []}), s = scoreGenerated(display, type, opt); return type === 'compound' ? q.fluency >= .62 && q.closure >= .58 && s >= .56 : q.fluency >= .70 && q.closure >= .58 && s >= .56; };
                                                                                                           
    const mkRow = ({island, display, type, method, a = '', b = '', components = '', formationQuality = null, real = false, extra = {}}) => {
      const sf = ssurf.standardSurfaceContractV1(display), lexTruth = real ? {reclassified: false} : ssa.standardGeneratedLexicalTruthV1(display, type, semanticGraph);
      const A = sourceRow(a), B = sourceRow(b), pair = pairInfo(a, b), roots = new Set(pools.roots);
      const projectRel = relM.candidateProjectRelevanceV1({candidateType: type, method, sourceA: A, sourceB: B, pairEvidence: pair, roots}), hz = gs1.genericSourceHazardV1(bank.byTerm.get(sf.surface_key) || {term: sf.surface_key}, pools.ctx);
      return {candidate_id: crypto.createHash('sha256').update(`${island}|${sf.surface_key}|${method}|${a}|${b}`).digest('hex').slice(0, 24), island, ...sf, name: sf.surface_key, candidate_type: type, generation_method: method,
        generation_supply_score: (real ? Number(bank.byTerm.get(sf.surface_key)?.source_utility || .62) : scoreGenerated(display, type, {components: String(components || '').split('|').filter(Boolean), formationQuality})).toFixed(6),
        source_a: a, source_b: b, formation_source_a: a, formation_source_b: b, formation_components: components || [a, b].filter(Boolean).join('|'),
        source_pair_quality: b ? pair.pair_score.toFixed(6) : '', pair_formation_fit_score: b ? pair.formation_fit_score.toFixed(6) : '', formation_quality_score: Number.isFinite(Number(formationQuality)) ? Number(formationQuality).toFixed(6) : '',
        compound_relation_applicable: type === 'compound' && pair.relation_applicable ? 'true' : 'false', compound_relation_score: type === 'compound' && pair.relation_applicable ? String(pair.relation_score.toFixed(6)) : '',
        is_real_word: (real || lexTruth.reclassified) ? 'true' : 'false', exact_surface_attested: (real || lexTruth.reclassified) ? 'true' : 'false', generated_lexical_hit: lexTruth.reclassified ? 'true' : 'false',
        dominant_identity_risk: String(Number(hz.dominant_identity_risk || 0).toFixed(6)), project_relevance_applicable: projectRel.applicable ? 'true' : 'false', project_relevance_score: String(projectRel.score.toFixed(6)), project_relevance_reason: projectRel.reason, project_relevance_root: projectRel.root || '', ...extra};
    };
    const c4Annotate = (r, c) => { const src = [c.a, c.b].filter(Boolean).map(x => ({t: sk(x.term), k: x.kind, rel: x.relation || '', from: x.from || '', ...(x.idea ? {idea: 1} : {}), ...(x.from_idea ? {from_idea: 1} : {}), ...(c53Cfg.part_labels && x.kind === 'L' && x.of ? {of: sk(x.of)} : {})})); if (c.op === 'rhyme_swap' && c.host) src.push({t: sk(c.host), k: 'H', rel: 'rhyme_swap_host', from: sk(c.swapped || '')});
      const lineage = [c.a?.kind, c.b?.kind].filter(Boolean).join('+'); r.c4_op = c.op; r.c4_lineage = lineage; r.c4_quality = Number(c.q.score).toFixed(6); r.c4_sources = JSON.stringify(src); r.c4_signals = JSON.stringify(c.q.signals);
      if (r.project_relevance_applicable !== 'true' && (lineage.includes('L') || lineage.includes('R'))) { r.project_relevance_applicable = 'true'; r.project_relevance_score = (lineage.includes('L') ? .70 : .66).toFixed(6); r.project_relevance_reason = lineage.includes('L') ? 'c4_literal_source' : 'c4_oewn_one_hop_source'; r.project_relevance_root = (src.find(x => x.k === 'L')?.t) || (src.find(x => x.k === 'R')?.from) || ''; } };
    const c57Blocked = r => { if (!c57Cfg.meaning_consistency) return false; if (![r.formation_source_a, r.formation_source_b].some(Boolean)) return false; return c57.c57MeaningVerdictV1(r, S.c57Withheld, S.c57UserWords).blocked; };
    const rows = [], meta = new Map(), keep = (r, m) => { if (excluded.has(r.name)) { D('already_shown', r.name); return; } if(inventedBad(r.display_surface||r.name,X.userWords)){D('invented_context_term',r.name);return;} rows.push(r); meta.set(r.candidate_id, m); };

                                                                          
    let territories = [], packetInfo = null;
    if (packet) {
      const admitWord = w => {
        const lexfile = lemmaLex.get(w) || '', cls = !lexfile ? 'other' : lexfile === 'noun.animal' ? 'animal' : P.concrete_lexfiles.includes(lexfile) ? 'concrete' : P.abstract_lexfiles.includes(lexfile) ? 'abstract' : 'other', fail = reason => ({ok: false, reason, cls});
        if (!/^[a-z]{3,12}$/.test(w)) return fail('shape'); if (!(hun.words.has(w) || cmu.byWord.has(w))) return fail('not_a_dictionary_word');
        if (S.c57UserWords.has(w) || literals.some(l => l.term === w)) return fail('is_your_word');
        if (avoidSet.has(w) || [...avoidSet].some(a => a.length >= 3 && w.includes(a))) return fail('avoid');
        if (aversive(w)) return fail('aversive_class:' + aversive(w)); if (!safeName(w, 'real')) return fail('brand_safety'); if (c42.c42SourceUnsafeV1(w, c42Terms)) return fail('c42_unsafe_source');
        if (c57.c57DonorReviewedOutV1(w).excluded) return fail('c57_donor_review');
        const h = c51.c51WordHazardV1(w, c51Ctx, {role: 'source'}); if (h && !h.allowed) return fail(`c51_lineage:${h.category}`);
        const gh = gs1.genericSourceHazardV1(bank.byTerm.get(w) || {term: w}, pools.ctx); if (Number(gh.risk || 0) >= .86) return fail('aversive_source'); if (Number(gh.dominant_identity_risk || 0) >= .80) return fail('dominant_identity');
        return {ok: true, reason: '', cls};
      };
      const adm = admitTerritoriesV1(packet, admitWord), hIdx = historyIndexV1(history), sel = selectTerritoriesV1(adm, {input, userWords: [...S.c57UserWords], historyIdx: hIdx, inputSha, want: P.territories.want});
      territories = sel.chosen.map(c => ({id: c.t.id, label: c.t.label, anchor: c.t.anchor, kind: c.t.kind, idea: c.t.idea, words: c.words_used, word_classes: Object.fromEntries(c.t.words.filter(x => x.ok).map(x => [x.term, x.cls])), word_genericity: Object.fromEntries(c.words_used.map(w => [w, wordGenericityV1(hIdx, w, inputSha)]))}));
      packetInfo = {packet_sha256: packet.packet_sha256, provider: packet.provider, admission: adm.map(t => ({id: t.id, label: t.label, words: t.words.map(x => ({term: x.term, ok: x.ok, reason: x.reason || ''}))})), selection: sel.considered};
    }
    mark('territory_ms');

                                                           
    const ISL = P.c4_islands, terrS = territories.flatMap(t => t.words.map(w => ({term: w, key: w, kind: 'S', s: true, from: `territory:${t.id}`, territory: t.id, territory_label: t.label})));
    const c4Supply = (islandId, lane, lits, mat) => {
      const {roles, type} = ISL[islandId], cands = [];
                                                                                                             
      const relabel = x => x && x.s ? {...x, kind: 'S'} : x;
      for (const role of roles) for (const c of c4f.c4EnumerateV1(lex, {role, literals: lits, material: mat, donors: lane === 'user' ? S.donors : [], punDonors: lane === 'user' ? S.punDonors : [], brandEndings: c41.C41_BRAND_ENDINGS, limit: 30000})) cands.push({...c, a: relabel(c.a), b: relabel(c.b), role});
      if (lane === 'user' && c55Cfg.rhyme_swap && roles.some(x => c55.C55_RHYME_SWAP_POLICY.island_roles.includes(x))) cands.push(...c55.c55RhymeSwapCandidatesV1(lex, c55Table(), lits, {unsafe: w => { const k = sk(w); return !k || avoidSet.has(k) || !safeName(k, 'real') || c42.c42SourceUnsafeV1(k, c42Terms) || c51.c51RowVerdictV1({name: k, display_surface: k, source_a: k}, c51Ctx).blocked; }}).map(c => ({...c, role: roles[0]})));
      M.c42.c42RepairSeamsV1(cands); c42.c42DropUnsafeHeadsV1(cands, c42Terms); c5.c5DropUnsafePiecesV1(cands, c5Pieces);
      const scored = [];
      for (const c of cands) {
        if (lane === 'territory' && ![c.a, c.b].some(x => x?.kind === 'S')) continue;
        const q = c.op === 'rhyme_swap' ? c55.c55RhymeSwapQualityV1(lex, c, {vocab, avoid: avoidSet}) : c4f.c4FormationQualityV1(lex, c, {vocab, avoid: avoidSet});
        const disp = c.display || title(c.surface);
        if (q.defect) { D(q.defect.split(':')[0], disp); continue; }
        if (c.parts?.length === 2 && !c.phrase && type !== 'compound') { const v = nq31.nqr31FormationVetoV1({candidate_type: type, island: islandId, display_surface: disp, name: sk(disp), formation_source_a: sk(c.a?.term), formation_source_b: sk(c.b?.term), formation_components: [c.a?.term, c.b?.term].map(sk).join('|')}, {root, graph: pools.ctx?.oewn || null}); if (v && C4_C31_RULES.has(v)) { D('nqr31_' + v, disp); continue; } }
        const v = c6Checks(c, disp); if (v) { D(v, disp); continue; }
        const c5d = (c5Cfg.ideas ? c5.c5IdeaFormedBonusV1(c) : 0) + (c5Cfg.explore ? c5.c5ExploreDeltaV1(seedUsed, c) : 0);
        const appeal = c41.c41AppealV1(lex, vocab, c41.c41SpecOfCandidateV1(c)), aud = c41.c41AudienceLineageV1(X.roles, [c.a, c.b].filter(Boolean).map(x => ({t: x.term, k: x.kind, from: x.from || '', of: x.of || ''})));
        const rolesD = aud === 'only' ? c41.C41_SELECTION_POLICY.roles.audience_only_formed : aud === 'mixed' ? c41.C41_SELECTION_POLICY.roles.audience_mixed_formed : 0;
        scored.push({...c, q, disp, rank: q.score + c41.c41FormedDeltaV1(appeal.appeal) + rolesD + c5d, family: appeal.family});
      }
      const swaps = scored.filter(c => c.op === 'rhyme_swap'), best = new Map(); for (const c of swaps) { const k = sk(c.a?.term || ''), b = best.get(k); if (!b || c.rank > b.rank || (c.rank === b.rank && c.surface < b.surface)) best.set(k, c); }
      const picked = [...c4f.c4ChooseV1(scored.filter(c => c.op !== 'rhyme_swap' && !excluded.has(sk(c.disp))), P.supply.c4_per_island, {perSource: 3, perEnding: 2}), ...c4f.c4ChooseV1([...best.values()], best.size, {perSource: 3, perEnding: 2})];
      for (const c of picked) {
        const A = sk(c.a?.term || ''), B = sk(c.b?.term || ''), comps = [A, B].filter(Boolean);
        if (!generatedAccept(c.disp, type, {components: comps, formationQuality: c.q.score})) { D('generated_accept', c.disp); continue; }
        const r = mkRow({island: islandId, display: c.disp, type, method: `${islandId}_c4_${c.op}`, a: A, b: B, components: comps.join('|'), formationQuality: c.q.score, extra: {surface_topology: c.phrase ? 'multiword_phrase' : type === 'compound' ? 'closed_compound' : ''}});
        c4Annotate(r, c); if (!safeName(r.display_surface, type)) { D('brand_safety', r.name); continue; } if (c6lBad(r.display_surface || r.name, X.userWords)) { D('c6l_visible_term', r.name); continue; } if (c6w && c6wI.c6wSeamHazardV1(r.display_surface || r.name, [c.a?.term, c.b?.term], c6wCtx, {pieces: (c.parts || []).filter(x => x && typeof x === 'object')})) { D('c6w_seam_form', r.name); continue; } if (c51.c51RowVerdictV1(r, c51Ctx).blocked) { D('c51_lineage', r.name); continue; } if (c57Blocked(r)) { D('c57_meaning', r.name); continue; }
        keep(r, {lane, op: c.op, island: islandId, sources: [c.a, c.b].filter(Boolean), parts: c.parts || [], host: c.host || '', swapped: c.swapped || '', territory: [c.a, c.b].find(x => x?.kind === 'S')?.territory || '', territory_label: [c.a, c.b].find(x => x?.kind === 'S')?.territory_label || ''});
      }
    };
    const c7Run = C8 ? c8Supply() : C7 ? c7Supply() : null;
    if (!C7) for (const id of Object.keys(ISL)) c4Supply(id, 'user', literals, S.material);
    if (terrS.length) for (const id of ['D', 'B', 'H']) c4Supply(id, 'territory', id === 'D' ? [] : literals, terrS);
    mark('c4_ms');

                                                                           
                                                                                                                           
    if (!C7) { const rng = rngM.makeRng(`${seedUsed}:${briefKey}:E`), src = (pools.evocative.length ? pools.evocative : pools.companions).slice(0, 2600), seen = new Set(); let tries = 0, n = 0;
      const eW = c6cEvocativeWeightsV1(src, sound, w => cmu.byWord.get(w)?.[0] || null);
                                                                                                                                            
                                                                                                                                       
      const eRows = C6E?.evocative_rows ?? P.supply.e_rows;
      while (n < eRows && tries++ < 3000 && src.length) { const x = src[c6cDrawIndexV1(eW, rng)]; const k = sk(x?.term); if (!k || seen.has(k)) continue; seen.add(k);
        const r = mkRow({island: 'E', display: title(x.term), type: 'real', method: 'E_evocative_real_word', a: x.term, real: true, extra: {source_notes: 'de-anchored generic real-word discovery; no false semantic relevance claim'}});
        if (c6lBad(r.display_surface || r.name, X.userWords)) { D('c6l_visible_term', r.name); continue; }
        if (!safeName(r.display_surface, 'real') || c51.c51RowVerdictV1(r, c51Ctx).blocked || c57Blocked(r) || !gs1.genericLexicalAttestationV1(r.name, bank).attested) { D('e_not_admitted', r.name); continue; }
        if (S.c57UserWords.has(k) || avoidSet.has(k)) { D('e_is_your_word', r.name); continue; }
                                                                                                                               
        if (!hun.lowercaseAttested?.has(k)) { D('e_not_an_ordinary_word', r.name); continue; }
        if (ePoolOut) ePoolOut.push(k);
        if (eAttractors.has(k)) { D('e_generic_attractor', r.name); continue; }
                                                                                                                                        
                                                                                                                      
        const nv = lemmaNV.get(k); if (nv && nv[1] > nv[0]) { D('e_verb_dominant', r.name); continue; }
                                                                                                                                        
                                                                                                                                     
                                                                                                              
        if (lemmaPerson.has(k) || personHead(k)) { D('e_person_word', r.name); continue; }
        n++; keep(r, {lane: 'user', op: 'evocative_real_word', island: 'E', sources: [{term: k, kind: 'E'}]}); } }
    mark('e_ms');

                                                                                                                      
                                                                                                                                   
                                                                                                                                      
                                                           
    const soundIsland = () => { const rng = rngM.makeRng(`${seedUsed}:${briefKey}:G`), pool = [], seen = new Set(); let tries = 0;
      const inv = sound.active ? sound.inv : phonInv, echo = sound.echo;
      const echoCross = () => { const L = echo.length * Math.max(1, Math.ceil(60 / echo.length)), half = [];
        for (let i = 0; i < L; i++) half.push(X.templatePool[Math.floor(rng() * X.templatePool.length)]);
        const tp = [...Array.from({length: L}, (_, i) => echo[i % echo.length]), ...half]; let k = 0;
        const r2 = () => { const v = rng(); k++; return k === 1 ? v * .5 : k === 2 ? .5 + v * .5 : v; };
        return cmuM.phonemeGuidedCoinage(cmu, r2, tp); };
                                                                                                                                                
      const admitCoinage = (raw, extra = {}) => {
        const q = sphon.realizePhonemeSpellingV1(raw.phones, {shape, orthographicModel: orthModel, phoneModel, lexicon: hun, caseStats, lexicalAuthority: semanticGraph, minLength: Math.max(4, X.minLength), maxLength: Math.min(C6E ? C6E_SOUND_POLICY.max_letters : C6D?.finish ? C6D_FINISH_POLICY.sound_max_letters : 9, X.maxLength)});                                                             
        if (!q?.accepted || !q.name || seen.has(q.name) || bank.byTerm.has(q.name)) return null; seen.add(q.name);
        if (raw.expect && q.name !== raw.expect) { D('c6e_spelling_changed', raw.expect); return null; }
        const disp = title(q.name); if (!safeName(disp, 'invented') || !generatedAccept(disp, 'invented', {formationQuality: q.score})) return null;
        const donors = [raw.template_word, raw.second_word].filter(Boolean);
                                                                                                                               
        { const v = coinageScreen(q.name, raw.phones, donors); if (v) { D(v, q.name); return null; } }
        const r = mkRow({island: 'G', display: disp, type: 'invented', method: 'G_phoneme_first', a: raw.template_word || '', b: raw.second_word || '', formationQuality: q.score, extra: {c6c_sound_echo: raw.template_word ? '' : c6cSoundEchoV1(raw.phones, sound, w => cmu.byWord.get(w)?.[0] || null).join('|'), orthographic_realization_naturalness: Number(q.orthographic || 0).toFixed(6), orthographic_distinctiveness: Number(q.distinctiveness || 0).toFixed(6), orthographic_collision_risk: Number(q.collision_risk || 0).toFixed(6), phonotactic_support_score: Number(q.phone?.score || 0).toFixed(6), formation_components: '', ...extra}});
        if (c51.c51RowVerdictV1(r, c51Ctx).blocked) { D('c51_lineage', r.name); return null; }
        if (c6nCtx && c6nD.c6nDonorVerdictV1(r, c6nCtx, {phones: raw.phones}).blocked) { D('c6n_sound_donor', r.name); return null; }
        if (c6lBad(disp)) { D('c6l_visible_term', r.name); return null; }
        return r;
      };
      if (C6E?.sound_supply) {
                                                                                                                                        
                                                                                                                                   
        const bu = sound.active ? c6eBriefUnitsV1(sound) : null;
        for (const e of c6eSoundDrawV1(soundLex, {key: `${seedUsed}:${briefKey}:G:c6e`, n: C6E_SOUND_POLICY.draw, sound, exclude: new Set([...excluded, ...attractors])})) {
          const r = admitCoinage({phones: e.phones, template_word: e.donors[0] || '', second_word: e.donors[1] || '', expect: e.name}, {c6e_sound_generator: e.gen, c6e_sound_reading: e.reading.score.toFixed(4), c6e_sound_reading_notes: e.reading.notes.join('|'), c6e_sound_affinity: c6eAffinityV1(e, bu).toFixed(2)});
          if (r) pool.push(r);
        }
      } else while (pool.length < P.supply.g_pool && tries++ < P.supply.g_attempts) {
        const raw = rng() < .62 ? c4p.c4PhonemeCandidateV1(inv, rng) : (echo.length && rng() < C6C_SOUND_POLICY.echo_template_share ? echoCross() : cmuM.phonemeGuidedCoinage(cmu, rng, X.templatePool));
        if (!raw?.phones?.length) continue;
        const r = admitCoinage(raw); if (r) pool.push(r);
      }
      const echoed = r => (r.c6c_sound_echo || sound.echo.some(e => e.word === r.source_a)) ? C6C_G_ECHO_BONUS : 0;
      const comp = r => .44 * Number(r.formation_quality_score || 0) + .20 * Number(r.generation_supply_score || 0) + .13 * Number(r.orthographic_realization_naturalness || 0) + .15 * Number(r.orthographic_distinctiveness || 0) + .08 * (1 - Number(r.orthographic_collision_risk || 0)) + echoed(r) + (C6D?.finish && c6dVowelFinalV1(r.name) ? C6D_FINISH_POLICY.vowel_final_bonus : 0);          
                                                                                                                                      
                                                                                                                                        
                                                                                                                                     
      if (!C6E?.sound_supply) pool.sort((a, b) => comp(b) - comp(a) || Number(b.phonotactic_support_score || 0) - Number(a.phonotactic_support_score || 0) || a.name.localeCompare(b.name));
      if (gPoolOut) gPoolOut.push(...pool.map(r => r.name));
                                                                                                                               
                                                                                                                       
                                                               
      const fresh = pool.filter(r => { if (attractors.has(r.name)) { D('g_generic_attractor', r.name); return false; } return true; });
                                                                                                                                            
                                                                                                                                          
                                                                                                                                     
      const famCapped = C6E?.sound_supply ? (() => { const n = new Map(), first = [], rest = []; for (const r of fresh) { const k = c41.c41EndingFamilyV1(r.name); if ((n.get(k) || 0) < P.board.per_ending_family) { n.set(k, (n.get(k) || 0) + 1); first.push(r); } else rest.push(r); } return [...first, ...rest]; })() : fresh;
                                                                                                                                  
                                                                                                                                    
                                                                                                      
                                                                                                                    
      const ownWord = t => literals.some(l => sk(l.term) === t && l.role !== 'part_of_your_word');
      const echoRelated = ws => ws.filter(t => !ownWord(t)).map(t => { const m = S.material.find(x => sk(x.term) === t); return {term: t, from: m?.from ? sk(m.from) : ''}; });
      for (const r of c4p.c4PickDiverseV1(famCapped, C6E?.sound_supply ? C6E_SOUND_POLICY.g_rows : C6D?.finish ? C6D_FINISH_POLICY.g_rows : P.supply.g_rows)) { const echo = String(r.c6c_sound_echo || '').split('|').filter(Boolean); keep(r, {lane: 'user', op: 'phoneme_first', island: 'G', sources: [r.source_a, r.source_b].filter(Boolean).map(t => ({term: t, kind: 'G', ...(sound.echo.some(e => e.word === t) ? {echo: true} : {})})), sound_echo: echo, sound_echo_related: echoRelated(echo), sound_echo_ideas: echo.filter(t => literals.some(l => sk(l.term) === t && l.idea && l.role !== 'part_of_your_word'))}); }
    };
    if (!C7) soundIsland();
    mark('g_ms');

                                                                  
    const gated = rows.map(X.gate.judge), soundRows = () => { const n = rows.length; soundIsland(); const add = rows.slice(n).map(X.gate.judge); gated.push(...add); return add; };
    if (C7 && focus?.mechanism === 'sound') soundRows();
                                                                                                                                                   
                                                                                                                             
    const c8Clear = g => ['person_name_warning_risk', 'brand_material_caution_risk', 'source_brand_caution_risk', 'dominant_identity_risk'].every(k => !(Number(g[k] || 0) > 0)) && Number(g.universal_quality_score) >= C8.gate_opinion_min;
    const softPass = g => g.soft_gate_pass === 'true' || (!!C8 && c8Clear(g));
    const c7Sel = C7 ? c7Board() : null;
    for (const g of gated) if (g.hard_kill === 'true') D('gate:' + g.hard_kill_reason.split('|')[0], g.name); else if (!softPass(g)) D('gate:below_quality_floor', g.name);
                                                                                                                                           
    const eligible = g => {const m=meta.get(g.candidate_id);return (!maxLetters||g.name.length<=maxLetters) && (direction==='balanced'||(direction==='close' ? m.sources.some(s=>s.kind==='L') : ['G','E','F'].includes(g.island)||m.sources.some(s=>s.kind==='R')));};
    const userRows = gated.filter(g => meta.get(g.candidate_id).lane === 'user' && eligible(g)), terrRows = gated.filter(g => meta.get(g.candidate_id).lane === 'territory' && eligible(g));
    const sel = C7 ? {rows: c7Sel.shown.map(x => x.g), pre: c7Sel.passing, qd: {counts: {}}} : X.gate.selectAndRank(userRows, {target: P.board.qd_target, humanVisibleTarget: P.board.qd_visible});
    mark('gate_ms');
    const board = C7 ? c7Present() : buildBoard({ranked: sel.rows, gated, meta, focus, terrRows, territories});
                                                                                                                                      
    if (c6lCtx && X.userWords) for (const x of [...board.names, ...board.territory]) for (const u of c6lV.c6lUserWordCautionsV1(x.name, c6lCtx, {userWords: X.userWords})) x.warnings.push(`visible_term_in_your_word:${u.term}:${u.word}`);
    mark('board_ms');
    const t = {...T}; delete t.start; t.total_ms = Math.round(now() - T.start);
    const out = {schema: 'nime.fast_board.v2', policy: C7 ? C7.id : C6E ? P.id : C6D ? P.c6d_id : P.c6c_id, sound_policy: C6E?.sound_supply ? `${C6E_SOUND_POLICY.id}+${C6C_SOUND_POLICY.id}` : C6C_SOUND_POLICY.id, ...(soundLex ? {sound_lexicon_sha256: soundLex.sha256} : {}), sound_donor_safety: c6n ? c6nD.C6N_SOUND_DONOR_POLICY.id : 'off', visible_term_safety: c6l ? c6lV.C6L_VISIBLE_TERM_POLICY.id : 'off', invented_name_safety: c6w ? c6wI.C6W_INVENTED_NAME_POLICY.id : 'off', user_word_exemption: c6l && c6wUserWords ? 'C6W-1' : 'off', nime_version: version.version, input: {text: String(input), sha256: inputSha, ideas, avoid}, seed: seedUsed, page, focus,
      ...(C8 ? {c8: {data_sha256: c7Data.sha256, words_read: c7Run.brief.words.map(w => ({term: w.term, role: w.role, used: w.usable})), words_skipped: c7Run.brief.skipped, senses: c7Run.senses.report, fields: c7Run.senses.fields.map(f => [f[0], +f[1].toFixed(2)]), tone: c7Run.senses.tone, ideas: c7Run.ideas.ideas.slice(0, 60).map(i => ({term: i.term, from: i.froms, via: i.via})), formed: c7Run.formed, checked: c7Run.checked, not_shown: board.not_shown}} : C7 ? {c7: {data_sha256: c7Data.sha256, words_read: c7Run.brief.words.map(w => ({term: w.term, role: w.role, used: w.usable})), words_skipped: c7Run.brief.skipped, ideas: c7Run.ideas.ideas.map(i => ({term: i.term, from: i.froms, via: i.via})), formed: c7Run.formed, checked: c7Run.checked, not_shown: board.not_shown}} : {}),
      user_words: C7 ? c7Run.brief.words.map(w => ({term: w.term, role: w.role, idea: !!w.idea})) : literals.map(l => ({term: l.term, role: l.role, idea: !!l.idea, ...(l.admission === 'c61_business_type_customer' ? {added: 'business_type_customer'} : {}), ...(l.unattested ? {added: 'unattested_user_word'} : {})})), brief_material: X.briefMaterial, territories, packet: packetInfo,
      board: board.names, territory_section: board.territory, more: board.more, notes: board.notes,
      counts: {supply: rows.length, gate_pass: sel.pre, qd_selected: sel.rows.length, by_island: rows.reduce((m, r) => (m[r.island] = (m[r.island] || 0) + 1, m), {}), qd: sel.qd.counts, defects}, context_cached: X.cached, timings_ms: t, rss_mb: sample(), ...(traceSet.size ? {trace: traced} : {})};
    out.board_sha256 = sha256(JSON.stringify([out.board.map(x => [x.name, x.mechanism, x.rank]), out.territory_section.map(x => [x.name, x.rank])]));
    out.invented_term_safety = !inventedR1 ? INVENTED_TERM_SAFETY_V2 : `${INVENTED_TERM_SAFETY_V2}+${INVENTED_SOUND_FORMS_R1.id}`;
    out.options = {direction,maxLetters:Number(maxLetters)};
    out.candidates = gated.map(g => [title(g.name), mechanismOf(g, meta.get(g.candidate_id)), g.island, g.generation_method, Number(g.universal_quality_score), g.hard_kill_reason || (g.soft_gate_pass === 'true' ? 'pass' : 'below_floor'), [g.source_a, g.source_b].filter(Boolean).join('+'), g.c41_shape || '', g.c41_family || '', g.c41_appeal || '']).sort((a, b) => b[4] - a[4] || a[0].localeCompare(b[0]));
    return out;

                                                                                                                                   
    function c7Supply() {
      const okSource = w => !avoidSet.has(w) && ![...avoidSet].some(a => a.length >= 3 && w.includes(a)) && safeName(w, 'real') && !c42.c42SourceUnsafeV1(w, c42Terms) && !c51.c51RowVerdictV1({name: w, display_surface: w, source_a: w}, c51Ctx).blocked;
      const isWord = w => hun.words.has(w) || cmu.byWord.has(w), bankRow = w => bank.byTerm.get(w) || null, key = `${seedUsed}:${briefKey}:c7`;
      const brief = c7ReadBriefV1({raw: String(input), spans: project.intent.spans || [], ideas, literals, isWord, ok: okSource, sensitive: w => !!aversive(w) || negWords.has(w), data: c7Data});
      const relations = S.material.map(m => ({term: sk(m.term), from: sk(m.from)}));
      const found = c7FindIdeasV1({words: brief.words, raw: [input, ...ideas].join(' '), relations, bankRow, data: c7Data, key, ok: w => okSource(w) && !aversive(w) && !negWords.has(w) && !S.c57Withheld.has(w)});
      const users = brief.words.filter(w => w.usable && w.role !== 'tone'); if (!users.length) users.push(...brief.words.filter(w => w.usable));
      const inFocus = c => !focus?.source || [c.a, c.b].some(x => x && sk(x.term) === sk(focus.source));
      let cands = c7FormV1({users: users.map(u => ({...u, value: .7})), ideas: found.ideas}).filter(c => inFocus(c) && !excluded.has(c.surface) && (!maxLetters || c.surface.length <= maxLetters) && (direction === 'balanced' || (direction === 'close' ? [c.a, c.b] : [c.a, c.b].map(x => x && {kind: x.kind === 'I' ? 'L' : 'I'})).some(x => x?.kind === 'L')));
      if (focus?.mechanism) cands = cands.filter(c => c7Mech(c.op) === focus.mechanism);
      const formed = cands.length; c42.c42DropUnsafeHeadsV1(cands, c42Terms); c5.c5DropUnsafePiecesV1(cands, c5Pieces);
      const isBad = w => !!aversive(w) || negWords.has(w) || strictPieces.has(w), main = new Set(users.map(u => u.term)).size;
      cands = cands.map(c => { const hidden = c7HiddenWordsV1(c, {data: c7Data, isBad, isWord}); if (hidden.bad) { D('c7_hidden_bad_word', c.surface); return null; } return c7JudgeV1(c, {base: c7CheapScoreV1(c, {lex, data: c7Data}), hidden, briefWords: main, key}); }).filter(Boolean);
      const pool = c7PoolV1(cands, C7.form.quality_checks, focus?.source ? 1e9 : 60), use = new Map(); let kept = 0, checked = 0;
      for (const c of pool) {
        if (kept >= C7.form.gate_rows) break; const A = sk(c.a.term), B = sk(c.b?.term || ''), disp = title(c.surface), ks = [A, B].filter(Boolean);
        if (!focus?.source && ks.some(k => (use.get(k) || 0) >= C7.form.per_source_pool)) continue; checked++;
        const no = c7Admit(c, A, B, disp); if (no) { D(no, disp); continue; }
        kept++; ks.forEach(k => use.set(k, (use.get(k) || 0) + 1));
      }
      return {brief, ideas: found, formed, checked};
    }
                                                                                                                                          
                                                                                          
    function c8Supply() {
      const okSource = w => !avoidSet.has(w) && ![...avoidSet].some(a => a.length >= 3 && w.includes(a)) && safeName(w, 'real') && !c42.c42SourceUnsafeV1(w, c42Terms) && !c51.c51RowVerdictV1({name: w, display_surface: w, source_a: w}, c51Ctx).blocked;
      const isWord = w => hun.words.has(w) || cmu.byWord.has(w), key = `${seedUsed}:${briefKey}:c8`, okIdea = w => okSource(w) && !aversive(w) && !negWords.has(w) && !S.c57Withheld.has(w);
      const brief = c7ReadBriefV1({raw: String(input), spans: project.intent.spans || [], ideas, literals, isWord, ok: okSource, sensitive: w => !!aversive(w) || negWords.has(w), data: c7Data});
      const senses = c8SensesV1({words: brief.words, raw: [input, ...ideas].join(' . '), data: c7Data}), found = c8MaterialV1({words: brief.words, senses, data: c7Data, ok: okIdea, key});
      if (c8Out) Object.assign(c8Out, {words: brief.words, key, refused: [...new Set(senses.open.flatMap(o => [...o.e.t, ...o.e.q, ...o.e.a, ...o.e.s]))].filter(w => !okIdea(w))});
      const users = brief.words.filter(w => w.usable); if (!users.some(u => u.role !== 'tone')) users.forEach(u => { u.role = 'what'; });
      const inFocus = c => !focus?.source || [c.a, c.b].some(x => x && sk(x.term) === sk(focus.source));
      let cands = c8FormV1({users: users.map(u => ({...u, value: 1})), ...found, tone: senses.tone, fields: senses.fields, lex, data: c7Data, key}).filter(c => inFocus(c) && !excluded.has(c.surface) && (!maxLetters || c.surface.length <= maxLetters) && (direction === 'balanced' || (direction === 'close' ? [c.a, c.b].some(x => x?.kind === 'L') : [c.a, c.b].some(x => x?.kind === 'I'))));
      if (focus?.mechanism) cands = cands.filter(c => c8MechV1(c.op) === focus.mechanism);
      const formed = cands.length; c42.c42DropUnsafeHeadsV1(cands, c42Terms); c5.c5DropUnsafePiecesV1(cands, c5Pieces);
      const isBad = w => !!aversive(w) || negWords.has(w) || strictPieces.has(w), main = new Set(users.filter(u => u.role !== 'tone').map(u => u.term)).size;
      const openWords = c8OpenWordsV1(cands); cands = cands.map(c => { const bad = c8HiddenBadV1(c, isBad); if (bad) { D('c8_hidden_bad_word', c.surface); return null; } return c8JudgeV1(c, c8ScoreV1(c, {lex, data: c7Data, isWord, key}), {briefWords: main, openWords, key, core: senses.core}); }).filter(Boolean);
      const pool = c8PoolV1(cands, C8.form.quality_checks, focus?.source ? 1e9 : C8.form.per_source_pool); let kept = 0, checked = 0;
      for (const c of pool) { if (kept >= C8.form.gate_rows) break; checked++; const no = c8Admit(c, sk(c.a.term), sk(c.b?.term || ''), title(c.surface)); if (no) { D(no, title(c.surface)); continue; } kept++; }
      return {brief, senses, ideas: found, formed, checked};
    }
    function c8Admit(c, A, B, disp) {
      if (c.op === 'idea_word') return c7Admit(c, A, B, disp);                                               
      const srcs = [c.a, c.b].filter(Boolean), m = {lane: 'user', op: c.op, island: 'I', sources: srcs, parts: c.parts, ending: c.ending || '', c7_score: c.score, c7_sig: c.sig, c8_general: c.general, c8_root: c.root, c8_side: c.side, rooted: c.op === 'root_word'}, s = sk(disp);
      const root = c.op === 'root_word', type = c.op === 'idea_pair' ? 'compound' : root ? 'invented' : c.op === 'brand_suffix' ? 'near_word' : 'splice', island = type === 'compound' ? 'C' : type === 'splice' ? 'B' : 'D', comps = root ? [] : [A, B].filter(Boolean);
                                                                                                        
      for (const x of srcs) { if (x.kind !== 'L' && !x.root && aversive(sk(x.term))) return 'aversive_source'; if (avoidSet.has(sk(x.term))) return 'avoid_source'; }
      if (aversive(s)) return 'aversive_surface'; if ([...avoidSet].some(a => a.length >= 3 && s.includes(a))) return 'avoid_substring';
      if (NEG_PREFIX.test(s) && !srcs.some(x => x.kind === 'L' && s.startsWith(sk(x.term)))) return 'negative_prefix_reading';
      if (type !== 'compound' && (hun.words.has(s) || cmu.byWord.has(s))) return 'is_existing_word';
      let quality = .6;
      if (!root) { const q = c4f.c4FormationQualityV1(lex, type === 'compound' ? {...c, op: 'short_compound'} : c, {vocab, avoid: avoidSet}), d = q.defect.split(':')[0];
                                                                                                                   
        if (d && !['too_long_for_blend', 'too_long_for_brand_form', 'too_long_for_compound', 'unrecognisable_clip', 'clipped_compound_part', 'clipped_monosyllable', 'is_existing_compound', 'compound_part_not_word'].includes(d)) return d; if (!d) quality = q.score; }
      else { const v = coinageScreen(s, []); if (v) return v; }
      if (type === 'splice' && B) { const v = nq31.nqr31FormationVetoV1({candidate_type: type, island, display_surface: disp, name: s, formation_source_a: A, formation_source_b: B, formation_components: comps.join('|')}, {root: X.root || path.join(path.resolve(nimeRoot), 'engine'), graph: pools.ctx?.oewn || null}); if (v && C4_C31_RULES.has(v) && !['seam_geminate', 'fragment_source', 'compound_splinter'].includes(v)) return 'nqr31_' + v; }
      const v6 = root ? '' : c6Checks(c, disp); if (v6) return v6;
      const r = mkRow({island, display: disp, type, method: `C8_${c.op}`, a: root ? '' : A, b: root ? '' : B, components: comps.join('|'), formationQuality: quality, extra: {surface_topology: type === 'compound' ? 'closed_compound' : ''}});
      if (!root) c4Annotate(r, {...c, q: {score: quality, signals: {}}});
      if (!safeName(r.display_surface, type)) return 'brand_safety'; if (c6lBad(r.display_surface || r.name, X.userWords)) return 'c6l_visible_term';
      if (c6w && c6wI.c6wSeamHazardV1(r.display_surface || r.name, root ? [] : comps, c6wCtx, {pieces: c.parts})) return 'c6w_seam_form';
      if (c51.c51RowVerdictV1(r, c51Ctx).blocked) return 'c51_lineage'; if (c57Blocked(r)) return 'c57_meaning';
      keep(r, m); return '';
    }
    function c7Mech(op) { if (C8) return c8MechV1(op); return op === 'brand_suffix' ? 'forms' : op === 'idea_pair' ? 'pair' : op === 'idea_word' ? 'idea' : 'blends'; }
    function c7Admit(c, A, B, disp) {
      const srcs = [c.a, c.b].filter(Boolean), m = {lane: 'user', op: c.op, island: 'I', sources: srcs, parts: c.parts, ending: c.ending || '', c7_score: c.score, c7_sig: c.sig, ...(C8 ? {c8_general: c.general, c8_root: c.root, c8_side: c.side} : {})};
      if (c.op === 'idea_word') {
        const chosen = !!C8 && !!c.a.jobs?.includes('s');                                                                                                if (!chosen && !hun.lowercaseAttested?.has(A)) return 'c7_not_an_ordinary_word'; const nv = lemmaNV.get(A); if (!chosen && nv && nv[1] > nv[0]) return 'c7_verb_dominant'; if (lemmaPerson.has(A) || personHead(A)) return 'c7_person_word';
        const r = mkRow({island: 'I', display: disp, type: 'real', method: 'I_c7_idea_word', a: A, real: true});
        if (c6lBad(disp, X.userWords)) return 'c6l_visible_term'; if (!safeName(disp, 'real') || c51.c51RowVerdictV1(r, c51Ctx).blocked || c57Blocked(r) || !gs1.genericLexicalAttestationV1(r.name, bank).attested) return 'c7_word_not_admitted';
        keep(r, m); return '';
      }
      const type = c.op === 'idea_pair' ? 'compound' : c.op === 'brand_suffix' ? 'near_word' : 'splice', island = type === 'compound' ? 'C' : type === 'splice' ? 'B' : 'D', comps = [A, B].filter(Boolean);
      const q = c4f.c4FormationQualityV1(lex, type === 'compound' ? {...c, op: 'short_compound'} : c, {vocab, avoid: avoidSet}); if (q.defect) return q.defect.split(':')[0];
      if (type !== 'compound' && B) { const v = nq31.nqr31FormationVetoV1({candidate_type: type, island, display_surface: disp, name: sk(disp), formation_source_a: A, formation_source_b: B, formation_components: comps.join('|')}, {root, graph: pools.ctx?.oewn || null}); if (v && C4_C31_RULES.has(v)) return 'nqr31_' + v; }
      const v6 = c6Checks(c, disp); if (v6) return v6;
      if (!generatedAccept(disp, type, {components: comps, formationQuality: q.score})) return 'generated_accept';
      const r = mkRow({island, display: disp, type, method: `C7_${c.op}`, a: A, b: B, components: comps.join('|'), formationQuality: q.score, extra: {surface_topology: type === 'compound' ? 'closed_compound' : ''}});
      c4Annotate(r, {...c, q});
      if (!safeName(r.display_surface, type)) return 'brand_safety'; if (c6lBad(r.display_surface || r.name, X.userWords)) return 'c6l_visible_term';
      if (c6w && c6wI.c6wSeamHazardV1(r.display_surface || r.name, comps, c6wCtx, {pieces: c.parts})) return 'c6w_seam_form';
      if (c51.c51RowVerdictV1(r, c51Ctx).blocked) return 'c51_lineage'; if (c57Blocked(r)) return 'c57_meaning';
      keep(r, m); return '';
    }
                                                                                                                
    function c7Board() {
      const of = g => { const m = meta.get(g.candidate_id), warn = Number(g.person_name_warning_risk || 0) > 0 || !!properNear(g.name) ? .06 : 0; return {g, m, key: g.name, mech: m.op === 'phoneme_first' ? 'sound' : c7Mech(m.op), ending: m.ending || '', sources: m.op === 'phoneme_first' ? [] : m.sources.map(s => ({term: sk(s.term), kind: s.kind, ...(s.idea ? {idea: true} : {}), ...(s.head ? {head: true} : {}), ...(s.opening ? {opening: true} : {})})), draw: parseInt(sha256(`${seedUsed}:${briefKey}:c7|draw|${g.name}`).slice(0, 8), 16) / 0xffffffff, general: !!m.c7_sig?.why?.includes('one_root'), ...(m.c8_root ? {root: m.c8_root} : {}), ...(m.c8_side ? {side: m.c8_side} : {}), score: m.op === 'phoneme_first' ? .5 * Number(g.universal_quality_score) : C8 ? m.c7_score + .08 * (Number(g.universal_quality_score) - .5) - warn : .92 * m.c7_score + .08 * Number(g.universal_quality_score) - warn}; };
      const passed = gs => gs.filter(g => g.hard_kill !== 'true' && softPass(g) && meta.get(g.candidate_id).lane === 'user' && (!maxLetters || g.name.length <= maxLetters)).map(of);
      const own = passed(gated), wantSound = !focus?.source && (!focus?.mechanism || focus.mechanism === 'sound') && direction !== 'close';
      if (focus?.mechanism === 'sound') return {shown: own.filter(x => x.mech === 'sound').slice(0, C7.board.target), reasons: new Map(), rest: [], passing: own.length};
      const r = (C8 ? c8SelectV1 : c7SelectV1)(own, {focus: !!focus, sound: wantSound ? () => passed(soundRows()) : () => []});
      return {shown: r.board, reasons: r.reasons, rest: own.filter(x => !r.board.includes(x)).sort((a, b) => b.score - a.score || a.key.localeCompare(b.key)), passing: own.length + r.sound_used, sound: r.sound_used};
    }
                                                                                                    
    function c7Present() {
      const notes = [`c7_formed:${c7Run.formed}`, ...(focus?.source ? [`focus_source:${sk(focus.source)}`] : []), ...(focus?.mechanism ? [`focus_mechanism:${focus.mechanism}`] : []), ...(c7Sel.shown.length < C7.board.min ? [`below_target:${c7Sel.shown.length}:not_enough_related_names_of_acceptable_quality`] : [])];
      const base = buildBoard({ranked: [], gated, meta, focus: null, terrRows: gated.filter(g => meta.get(g.candidate_id).lane === 'territory'), territories: focus?.mechanism ? [] : territories});
      const names = c7Sel.shown.map((x, i) => ({pos: i + 1, ...card({g: x.g, m: x.m, mech: x.mech, score: x.score})}));
      const not_shown = c7Sel.rest.map(x => ({name: title(x.key), kind: x.mech, score: +x.score.toFixed(4), reason: c7Sel.reasons.get(x.key) || ''}));
      return {names, territory: base.territory.filter(t => !names.some(n => n.key === t.key)), more: not_shown.map(x => [x.name, x.kind, x.score, x.reason]), not_shown, notes};
    }

    function c6Checks(c, disp) {
      const srcs = [c.a, c.b].filter(Boolean);
      for (const p of c.parts || []) { if (p.whole) continue; const piece = sk(p.piece), src = srcs.find(x => sk(x.term) === sk(p.src));
        if (src?.kind === 'S' && [...strictPieces].some(term => piece === term || (piece.startsWith(term) && term.length >= 4))) return 't1_s_piece_registry_term';
        if (piece !== sk(p.src) && piece.length >= 3 && hun.lowercaseAttested?.has(piece) && aversive(piece)) return 'clip_negative_word'; }
                                                                                                                                           
                                                                                                                                        
      const surf = sk(disp), head = (c.parts || []).find(p => p.position === 'head'), headSrc = srcs.find(x => sk(x.term) === sk(head?.src));
      if (!c.phrase && NEG_PREFIX.test(surf) && headSrc && headSrc.kind !== 'L') return 'negative_prefix_reading_relation';
      return '';
    }
  }

  function mechanismOf(g, m) {
    if (m?.lane === 'territory') return 'territory';
    if (g.island === 'G') return 'sound'; if (g.island === 'E') return 'word'; if (m?.op === 'idea_word') return 'idea'; if (m?.op === 'idea_pair') return 'pair';
    if (m?.op === 'rhyme_swap') return 'wordplay'; if (m?.op === 'evocative_phrase') return 'phrase';
    if (m?.op === 'brand_suffix') return 'forms'; if (m?.op === 'short_compound') return 'compound';
    return 'blends';
  }

  function buildBoard({ranked, gated, meta, focus, terrRows, territories}) {
    const B = P.board, notes = [], out = [];
    let rows = ranked.map(g => ({g, m: meta.get(g.candidate_id), mech: mechanismOf(g, meta.get(g.candidate_id)), score: Number(g.final_calibration_score)}));
    if (focus?.source) { const f = sk(focus.source); rows = rows.filter(x => x.m.sources.some(s => sk(s.term) === f) || sk(x.m.host) === f); notes.push(`focus_source:${f}`); }
    if (focus?.mechanism) { rows = rows.filter(x => x.mech === focus.mechanism); notes.push(`focus_mechanism:${focus.mechanism}`); }
                                                                                             
    const near = (x, list) => list.some(y => y.key === x.g.name || lev(y.key, x.g.name) < B.min_edit_distance || (x.g.name.length > B.shared_start && y.key.slice(0, B.shared_start) === x.g.name.slice(0, B.shared_start)) || (Math.min(y.key.length, x.g.name.length) >= 4 && (y.key.startsWith(x.g.name) || x.g.name.startsWith(y.key))));
    const stemUse = new Map(), famUse = new Map(), stems = x => [...new Set((x.m.sources || []).filter(s => ['L', 'R', 'S'].includes(s.kind) || (s.kind === 'G' && s.echo)).map(s => W(s.kind === 'R' && s.from && (!C6D?.finish || s.relation === 'family') ? s.from : s.term).slice(0, 4)))];
                                                                                                                                         
                                                                                                                                        
                                                                                    
                                                                                                          
                                   
                                                                                                                                        
                                                                                                                                       
                                                                                                                      
    const ownRoots = x => [...new Set([...(x.m.sources || []).filter(s => ['L', 'R', 'S'].includes(s.kind)).map(s => W(s.term).slice(0, 4)), 'v:' + x.g.name.slice(0, 3)])];
    const variantState = () => ({list: [], forms: new Set(), starts: new Map()});
    const variantOf = (x, st) => { if (near(x, st.list)) return 'near_spelling'; if (focus?.source) return '';
      if (x.m.op === 'brand_suffix' && ownRoots(x).some(k => st.forms.has(k))) return 'one_ending_per_root'; if ((st.starts.get(x.g.name.slice(0, 3)) || 0) >= B.per_start3) return 'start_cap'; return ''; };
    const admitVariant = (x, st) => { st.list.push({key: x.g.name}); if (x.m.op === 'brand_suffix') ownRoots(x).forEach(k => st.forms.add(k)); const k3 = x.g.name.slice(0, 3); st.starts.set(k3, (st.starts.get(k3) || 0) + 1); };
                                                                                                                                         
                                                                                                                                  
                                                                                                                                            
                                                                                                                        
                                                                                                                             
    if (C6D?.finish && !focus?.source) { const o = c6dVariantOrderV1(rows, (x, y) => near(y, [{key: x.g.name}]) || ownRoots(x).some(k => ownRoots(y).includes(k)), {brandEndings: c41.C41_BRAND_ENDINGS}); rows = o.rows; for (const [a, b] of o.moved) notes.push(`c6d_variant_lead:${a}>${b}`); }
                                                                                                               
    const portmanteau = x => { const n = x.g.name; return (x.m.sources || []).filter(s => s.kind === 'L' || s.kind === 'R').some(s => { const b = sk(s.term); let k = 0; while (k < Math.min(n.length, b.length) && n[n.length - 1 - k] === b[b.length - 1 - k]) k++; return k >= 3 && k < b.length && !!M.c54.c54TailKindV1(lex, n.slice(n.length - k), b, c41.C41_BRAND_ENDINGS)?.piece; }); };
                                                                                                                              
                                                                                                                                                      
    const fragmentTail = x => C6E?.finish && c6eFragmentTailBlendV1(x, (piece, src) => M.c54.c54TailKindV1(lex, piece, src, c41.C41_BRAND_ENDINGS));
    const showable = x => !(C6D?.finish && (c6dLongDonorPairingV1(x, C6D_FINISH_POLICY, {portmanteau}) || c6dObscureBlendSourceV1(x, w => cmu.byWord.has(w)))) && !fragmentTail(x);
    const anchor = variantState(); for (const x of rows) { if (anchor.list.length >= B.target) break; if (showable(x) && !variantOf(x, anchor)) admitVariant(x, anchor); }
    const anchorScore = anchor.list.length ? rows.find(x => x.g.name === anchor.list.at(-1).key).score : 0, floor = anchor.list.length ? anchorScore - B.floor_margin : 0;
    const vs = variantState();
    for (const x of rows) { if (out.length >= B.target) break; if (x.score < floor) { notes.push(`quality_floor:${floor.toFixed(3)}`); break; }
      if (!showable(x)) { notes.push(`${fragmentTail(x) ? 'c6e_fragment_tail_for_more' : 'c6d_held_for_more'}:${x.g.name}`); continue; }
      const v = variantOf(x, vs); if (v) { notes.push(`${v === 'near_spelling' ? 'near_spelling' : v}_skipped:${x.g.name}`); continue; }
      if (!focus?.source && stems(x).some(k => (stemUse.get(k) || 0) >= B.per_stem)) { notes.push(`stem_cap_skipped:${x.g.name}`); continue; }
      const fam = x.g.c41_family || ''; if (fam && (famUse.get(fam) || 0) >= B.per_ending_family) { notes.push(`ending_family_cap_skipped:${x.g.name}`); continue; }
                                                                                                                                           
                                                                                                                          
      if (!focus?.mechanism && x.mech === 'word' && out.filter(y => y.mechanism === 'word').length >= B.per_evocative) { notes.push(`evocative_cap_skipped:${x.g.name}`); continue; }
                                                                                                                                             
      if (C6D?.finish && !focus?.mechanism && c6dFormantNameV1(x) && out.filter(y => y.sources.some(s => s.kind === 'F')).length >= C6D_FINISH_POLICY.per_formant) { notes.push(`c6d_formant_cap_skipped:${x.g.name}`); continue; }
      out.push(card(x)); admitVariant(x, vs); for (const k of stems(x)) stemUse.set(k, (stemUse.get(k) || 0) + 1); if (fam) famUse.set(fam, (famUse.get(fam) || 0) + 1); }
    if (out.length < B.target) notes.push(`below_target:${out.length}:diversity_caps_and_quality_floor`);
    const terr = [];
    if (territories.length && !focus?.mechanism) { const tr = terrRows.filter(g => g.hard_kill !== 'true' && g.soft_gate_pass === 'true').sort((a, b) => Number(b.universal_quality_score) - Number(a.universal_quality_score) || a.name.localeCompare(b.name));
      for (const t of territories) { let n = 0; for (const g of tr) { const m = meta.get(g.candidate_id); if (m.territory !== t.id || n >= 2 || terr.length >= B.territory_section) continue; if (out.some(y => y.key === g.name) || terr.some(y => y.key === g.name || lev(y.key, g.name) < 2)) continue; terr.push({...card({g, m, mech: 'territory', score: Number(g.universal_quality_score)}), mechanism_label: `From the territory “${t.label}”`}); n++; } } }
    const shown = new Set(out.map(x => x.key));
    const more = rows.filter(x => !shown.has(x.g.name)).slice(0, B.more).map(x => [title(x.g.name), x.mech, +x.score.toFixed(6)]);
    return {names: out.map((x, i) => ({pos: i + 1, ...x})), territory: terr, more, notes};
  }
  function card({g, m, mech, score}) {
    const warnings = [], pr = Number(g.person_name_warning_risk || 0); if (pr > 0) warnings.push('person_name_match');
    const pn = properNear(g.name); if (pn) warnings.push(`close_to_proper_name:${pn}`);
    const sources = (m.sources || []).map(sourceRecord);
    const x = {...(m.sound_echo?.length ? {sound_echo: m.sound_echo, ...(m.sound_echo_related?.length ? {sound_echo_related: m.sound_echo_related} : {}), ...(m.sound_echo_ideas?.length ? {sound_echo_ideas: m.sound_echo_ideas} : {})} : {}), name: title(g.name), key: g.name, mechanism: mech, mechanism_label: P.labels[mech] || mech, op: m.op, island: g.island, type: g.candidate_type, rank: +score.toFixed(6), quality: +Number(g.universal_quality_score).toFixed(6), family: g.formation_family, territory: m.territory || '', sources, warnings, ...(m.host ? {wordplay: {host: m.host, swapped: m.swapped}} : {})};
    return {...x, explain: explainV2(x)};
  }
  function sourceRecord(x) {
    if (x.kind === 'S') return {term: x.term, kind: 'S', authority: 'suggested_territory', territory: x.territory, territory_label: x.territory_label, label: 'suggested territory word (no dictionary relation to your product is claimed)'};
    if (x.kind === 'R') return {term: x.term, kind: 'R', authority: 'oewn_relation', relation: x.relation || '', from: x.from || '', label: `dictionary relation (${x.relation || 'related'}) of your word “${x.from}”`};
    if (x.kind === 'I' && x.root) return {term: x.term, kind: 'I', authority: 'nime_root_list', from: x.froms?.[0] || x.from || '', root: x.root, label: `a root that means “${x.root.meaning}” (${x.root.origin}), for your word “${x.from}”`};
    if (x.kind === 'I') return {term: x.term, kind: 'I', authority: x.via === 'dictionary' ? 'oewn_relation' : 'nime_idea_map', from: x.froms?.[0] || x.from || '', label: x.via === 'dictionary' ? `dictionary relation of your word “${x.from}”` : `an idea Namentum connects with your word “${x.from}”`};
    if (x.kind === 'F') return {term: x.term, kind: 'F', authority: 'structural_formant', label: 'naming word (no claim about your business)'};
    if (x.kind === 'D') return {term: x.term, kind: 'D', authority: 'naming_donor', label: 'naming word chosen for sound and imagery (no meaning link claimed)'};
    if (x.kind === 'G') return {term: x.term, kind: 'G', authority: 'sound_donor', label: 'sound pattern borrowed from this word; no meaning carried'};
    if (x.kind === 'E') return {term: x.term, kind: 'E', authority: 'evocative_word', label: 'an existing word chosen for its sound and imagery; no claim about your product'};
    return {term: x.term, kind: 'L', authority: x.idea ? 'your_idea' : 'your_word', label: x.idea ? 'your idea' : x.of ? `part of your word “${x.of}”` : x.unattested ? 'your word, used as you wrote it (it is not in Namentum’s dictionaries)' : 'your word', ...(x.unattested ? {unattested: true} : {})};
  }
  function properNear(key, min = 5) {
    if (key.length < min) return '';
                                                                                                                                         
                                                                                                                                        
                                         
    for (let n = Math.min(key.length - 1, 9); n >= min; n--) for (let i = 0; i + n <= key.length; i++) { const sub = key.slice(i, i + n); if (properSet.has(sub)) return title(sub); }
    for (const n of [key.length - 1, key.length, key.length + 1]) for (const w of proper.get(n) || []) if (w.length >= min && w !== key && w[0] === key[0] && lev(w, key) <= 1) return title(w);
    return '';
  }
                                                                                                                                         
                                                                                                                                          
                                                                                                                                            
  async function judgeExternal({input, ideas = [], avoid = [], names = [], shown = []} = {}) {
    const X = await context({input, ideas, avoid}), seenShown = new Set(shown.map(sk)), out = [], seen = new Set();
    for (const raw of names.slice(0, 40)) {
      const display = String(raw || '').trim(), key = sk(display), reasons = [];
      if (!/^[A-Za-z][A-Za-z '&-]{1,30}$/.test(display) || !key) { out.push({name: display, key, verdict: 'refused', reasons: ['not_a_name']}); continue; }
      if (seen.has(key)) continue; seen.add(key);
      const real = gs1.genericLexicalAttestationV1(key, bank).attested, multi = /\s/.test(display), type = real ? 'real' : multi ? 'compound' : 'invented';
      if (seenShown.has(key)) reasons.push('already_shown');
      if ([...X.avoidSet].some(a => a.length >= 3 && key.includes(a))) reasons.push('avoid');
      if (NEG_PREFIX.test(key)) reasons.push('negative_prefix_reading');
      if (c6lBad(display, X.userWords)) reasons.push('visible_hard_block_term');
      if (inventedBad(display,X.userWords)) reasons.push('invented_context_term');
      if (negLong.some(w => key.includes(w))) reasons.push('negative_inner_word');
      const sf = ssurf.standardSurfaceContractV1(display);
      const row = {candidate_id: 'ext_' + key, island: 'X', ...sf, name: sf.surface_key, candidate_type: type, generation_method: 'X_external_provider', source_a: '', source_b: '', formation_source_a: '', formation_source_b: '', formation_components: multi ? display.toLowerCase().split(/\s+/).map(sk).join('|') : '', is_real_word: real ? 'true' : 'false', exact_surface_attested: real ? 'true' : 'false', generated_lexical_hit: 'false', project_relevance_applicable: 'false', project_relevance_score: '0.5'};
      const g = X.gate.judge(row);
      if (g.hard_kill === 'true') reasons.push(...g.hard_kill_reason.split('|').map(r => 'gate:' + r)); else if (g.soft_gate_pass !== 'true') reasons.push('gate:below_quality_floor');
      const warnings = []; if (Number(g.person_name_warning_risk || 0) > 0) warnings.push('person_name_match'); const pn = properNear(key); if (pn) warnings.push(`close_to_proper_name:${pn}`);
      if (c6lCtx && X.userWords) for (const u of c6lV.c6lUserWordCautionsV1(display, c6lCtx, {userWords: X.userWords})) warnings.push(`visible_term_in_your_word:${u.term}:${u.word}`);
      out.push({name: display, key, verdict: reasons.length ? 'held_back' : 'checked', reasons, warnings, quality: +Number(g.universal_quality_score).toFixed(6), type});
    }
    return {schema: 'nime.external_names_check.v1', policy: (C6E ? P.id : C6D ? P.c6d_id : P.c6c_id) + '+c57_gate', input_sha256: sha256(String(input)), names: out};
  }
  return {generate, prime, judgeExternal, init, version: version.version, peakRss: () => peak, root, policy: C7 ? C7.id : C6E ? P.id : C6D ? P.c6d_id : P.c6c_id, c7: !!C7 && !C8, ...(C8 ? {c8: true} : {}), c6d: !!C6D, c6e: !!C6E, c6n: !!c6n, c6l: !!c6l, c6w: !!c6w, c6wUserWords: !!c6wUserWords, inventedR1: !!inventedR1, soundLexicon: soundLex ? {sha256: soundLex.sha256, entries: soundLex.entries.length, build: soundLex.build} : null, coinageScreen};
}

                                                                                                                                   
                                                                                                                                          
export function soundEchoText(x) {
  const qq = t => `“${t}”`, list = a => a.map(qq).join(' and '), rel = new Map((x.sound_echo_related || []).map(r => [r.term, r.from || ''])), ideas = new Set(x.sound_echo_ideas || []);
  const echo = [...new Set(x.sound_echo)];                                                      
  const own = echo.filter(t => !rel.has(t) && !ideas.has(t)), idea = echo.filter(t => ideas.has(t) && !rel.has(t)), related = echo.filter(t => rel.has(t));
  const parts = [];
  if (own.length) parts.push(`your word${own.length > 1 ? 's' : ''} ${list(own)}`);
  if (idea.length) parts.push(`your idea${idea.length > 1 ? 's' : ''} ${list(idea)}`);
  if (related.length) parts.push(related.map(t => `${qq(t)} (${rel.get(t) ? `a dictionary relation of your word ${qq(rel.get(t))}` : 'a related word, not one of yours'})`).join(' and '));
  return parts.join(', and from ');
}

                                                            
export function explainV2(x) {
  const q = s => `“${s.term}”`;
  if (x.mechanism === 'sound') return x.sources.length ? `Invented for its sound (sound pattern borrowed from ${x.sources.map(q).join(' and ')}; no meaning carried).` : x.sound_echo?.length ? `Invented for its sound, using sounds from ${soundEchoText(x)}; no meaning carried.` : 'Invented for its sound; no meaning carried.';
  if (x.mechanism === 'word') return `An existing word chosen for its sound and imagery. It makes no claim about your product.`;
  if (x.mechanism === 'idea') return `An existing word: ${x.sources.map(s => `${q(s)} is ${s.label}`).join('')}.`;
  if (x.mechanism === 'wordplay' && x.wordplay) return `A play on a familiar phrase: your word ${q(x.sources[0] || {term: x.name})} takes the place of “${x.wordplay.swapped}” in “${x.wordplay.host}”.`;
  const parts = x.sources.map(s => s.kind === 'S' ? `${q(s)} (suggested territory “${s.territory_label}”)` : `${q(s)} (${s.label})`);
  const how = {brand_suffix: 'with a brand ending', blend_head_tail: 'blended', overlap_whole: 'overlapped', short_compound: 'joined', idea_pair: 'joined', evocative_phrase: 'paired'}[x.op] || 'formed';
  return `${parts.join(' + ')}, ${how}.`;
}

function lev(a, b) { const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 3; let prev = Array.from({length: n + 1}, (_, j) => j); for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[n]; }
