                                       
  
                                                                                               
                                                                                                     
                                                                                                     

const clamp=x=>Math.max(0,Math.min(1,Number(x)||0));
const num=(r,k)=>{const v=Number(r?.[k]);return Number.isFinite(v)?v:0;};
const coverageNeutral=r=>String(r?.real_word_epistemic_mode||'')==='coverage_neutral_v1';
const COMMONNESS_NEUTRAL=.45;

export function lexicalCommonnessKnown(r={}){
  const explicit=String(r.lexical_commonness_known??'').trim();
  if(explicit!=='')return Number(explicit)>=1;
  return String(r.lexical_commonness??'').trim()!=='';
}

export function qualityCommonness(r={},unknownDefault=COMMONNESS_NEUTRAL){
  return lexicalCommonnessKnown(r)?clamp(num(r,'lexical_commonness')):clamp(unknownDefault);
}

export function commonnessAxisOrthogonal(r={}){
  return String(r?.lexical_commonness_axis_mode||'')==='orthogonal_ordinaryness_v1';
}

                                                                                               
                                                                                                      
                                                                                                  
export function lexicalOrdinarynessRisk(r={},neutral=COMMONNESS_NEUTRAL){
  const pivot=clamp(neutral);
  if(!lexicalCommonnessKnown(r))return 0;
  const common=qualityCommonness(r,pivot);
  if(common<=pivot)return 0;
  return clamp((common-pivot)/Math.max(.000001,1-pivot));
}

function calibratedOneSidedCommonnessPenalty(r,weight,neutral=COMMONNESS_NEUTRAL){
                                                                                                  
                                                                                                
                                                                             
  const pivot=clamp(neutral),risk=lexicalOrdinarynessRisk(r,pivot);
  return weight*pivot+weight*(1-pivot)*risk;
}

export function lexicalEvidenceUncertainty(r={}){
  const explicit=String(r.lexical_evidence_uncertainty??'').trim();
  if(explicit!=='')return clamp(num(r,'lexical_evidence_uncertainty'));
  const coverage=String(r.lexical_evidence_coverage??'').trim();
  return coverage!==''?clamp(1-num(r,'lexical_evidence_coverage')):.55;
}

export function realWordEvidenceSupport(r={}){
                                                                                                     
                                                                                               
                                                                                                
  const evidence=clamp(num(r,'lexical_evidence_score'));
  if(coverageNeutral(r))return evidence;
  const coverage=clamp(num(r,'lexical_evidence_coverage'));
  const uncertainty=lexicalEvidenceUncertainty(r);
  const sourceTrust=String(r.quality_source_trust??'').trim()!==''?clamp(num(r,'quality_source_trust')):clamp(num(r,'source_trust'));
  return clamp(.48*evidence+.24*coverage+.18*sourceTrust+.10*(1-uncertainty));
}

export function realWordEvidencePenalty(r={}){
  const uncertainty=lexicalEvidenceUncertainty(r);
  const commonPenalty=commonnessAxisOrthogonal(r)
    ?calibratedOneSidedCommonnessPenalty(r,.55)
    :.55*qualityCommonness(r,COMMONNESS_NEUTRAL);
                                                                                           
  return clamp(commonPenalty+(coverageNeutral(r)?0:.45*uncertainty));
}

export function realWordReviewBonus(r={},maxBonus=.08){
  const support=realWordEvidenceSupport(r);
  const rescue=clamp(num(r,'real_word_rescue_score'));
  return Math.min(clamp(maxBonus),.045*rescue+.025*support);
}

export function realWordRescueQualityScore(r={},options={}){
  const n=k=>num(r,k);
  const len=n('length'),pron=n('pronunciation_confidence'),spell=n('hear_to_spell'),sil=n('visual_silhouette'),open=n('opening_strength'),end=n('ending_strength'),nov=n('novelty_score');
  const semantic=Number(r.fragment_specificity||r.semantic_authenticity||0);
  const specificity=n('lexical_specificity'),physical=n('physicality_score'),common=qualityCommonness(r,COMMONNESS_NEUTRAL),uncertainty=lexicalEvidenceUncertainty(r);
  const epistemicMode=String(options.epistemicMode||'legacy_quality_coupled_v1');
  const commonnessMode=String(options.commonnessMode||r.lexical_commonness_axis_mode||'legacy_coupled_v1');
                                                                                               
                                                                                                  
                                                                                             
  const evidenceSupport=epistemicMode==='coverage_neutral_v1'?0:realWordEvidenceSupport(r);
  const uncertaintyPenalty=epistemicMode==='coverage_neutral_v1'?0:.055*uncertainty;
  if(!['legacy_quality_coupled_v1','coverage_neutral_v1'].includes(epistemicMode))throw new Error(`Unknown real-word epistemic mode: ${epistemicMode}`);
  if(!['legacy_coupled_v1','orthogonal_ordinaryness_v1'].includes(commonnessMode))throw new Error(`Unknown commonness axis mode: ${commonnessMode}`);
  const commonPenalty=commonnessMode==='orthogonal_ordinaryness_v1'
    ?calibratedOneSidedCommonnessPenalty(r,.04)
    :.04*common;
  const proper=Math.max(n('proper_name_risk'),n('surname_like_risk'),n('hunspell_case_proper_risk')),place=n('place_name_risk'),category=n('category_generic_risk'),inflection=n('lexical_inflection_risk'),hazard=n('semantic_hazard_risk'),phrasal=n('generic_phrasal_real_risk'),evidence=n('lexical_evidence_score'),noun=n('pos_noun_score'),adj=n('pos_adjective_score'),functionRisk=n('pos_function_word_risk'),abstractRisk=n('semantic_abstract_risk'),confusable=n('unicode_confusable_risk'),exception=n('brand_exception')>=1;
  let score=.095*pron+.085*spell+.075*sil+.055*open+.055*end+.065*n('length_fit')+.075*nov+.045*(String(r.quality_source_trust??'').trim()!==''?n('quality_source_trust'):n('source_trust'))+.12*n('distinctive_name_potential')+.045*n('lexical_shape_distinctiveness')+.045*specificity+.04*physical+.14*evidence+.045*noun+.02*adj+.015*n('syllable_boundary_evidence');
  if(String(r.lexical_status)==='curated_reverse_real')score=.88*score+.12*semantic;
  return clamp(score+.025*evidenceSupport-uncertaintyPenalty-.15*n('whole_name_association_risk')-.08*n('proper_neighbor_risk')-.05*n('place_neighbor_risk')-.19*n('lexical_genericity_risk')-.13*proper-.07*place-.09*category-.10*inflection-.17*hazard-.10*phrasal-.13*functionRisk-.045*abstractRisk-.018*confusable-commonPenalty-.07*n('pharma_fantasy_risk')+(exception?.10:0));
}

export function realWordQdSpecialQuality(r={}){
  return .20*realWordEvidenceSupport(r)+.22*num(r,'distinctive_name_potential')+.18*num(r,'lexical_evidence_score')+.12*num(r,'lexical_specificity')+.08*num(r,'physicality_score')+.07*num(r,'pos_noun_score')+.03*num(r,'syllable_boundary_evidence')+.10*(1-num(r,'lexical_genericity_risk'));
}

export function realWordQdEpistemicPenalty(r={}){
  const commonPenalty=commonnessAxisOrthogonal(r)
    ?calibratedOneSidedCommonnessPenalty(r,.055)
    :.055*qualityCommonness(r,COMMONNESS_NEUTRAL);
  return commonPenalty+(coverageNeutral(r)?0:lexicalEvidenceUncertainty(r)*.045);
}
