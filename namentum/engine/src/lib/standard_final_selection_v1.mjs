import {clamp} from './text.mjs';
import {verifiedSemanticReframeV1} from './standard_qd_v1.mjs';
import {STANDARD_DEANCHORED_REAL_PENALTY_V1} from './standard_brand_entity_v1.mjs';

const num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
const truthy=x=>['true','1','yes'].includes(String(x??'').toLowerCase());

export const STANDARD_PROJECT_RELEVANCE_WEIGHT_V1=Object.freeze({close_to_brief:.24,balanced:.14,evocative_wild:.02});
export const STANDARD_UNKNOWN_RELATION_PENALTY_V1=Object.freeze({close_to_brief:.055,balanced:.025,evocative_wild:0});
export const STANDARD_GENERATED_UNKNOWN_PENALTY_V1=Object.freeze({close_to_brief:.055,balanced:.035,evocative_wild:0});
export const STANDARD_PROJECT_RELEVANCE_QUALITY_GATE_V1=Object.freeze({zero_below:.80,full_at:.90});

export function projectRelevanceInfluenceV1(universal,{zeroBelow=.80,fullAt=.90}={}){
  const u=num(universal,0);if(u<=zeroBelow)return 0;if(u>=fullAt)return 1;return clamp((u-zeroBelow)/Math.max(.0001,fullAt-zeroBelow));
}

export function finalSelectionScoreV1(r={},direction='balanced'){
  direction=['balanced','close_to_brief','evocative_wild'].includes(String(direction||''))?String(direction):'balanced';
  const u=num(r.universal_quality_score,0),traitApplicable=truthy(r.current_brief_trait_form_fit_applicable),trait=num(r.current_brief_trait_form_fit_score,.5),relApplicable=truthy(r.project_relevance_applicable),rel=num(r.project_relevance_score,.5),relWeight=num(STANDARD_PROJECT_RELEVANCE_WEIGHT_V1[direction],.14),unknownPenalty=num(STANDARD_UNKNOWN_RELATION_PENALTY_V1[direction],.025),traitDelta=traitApplicable?.035*(trait-.5):0,relCentered=rel-.5,influence=relCentered>0?projectRelevanceInfluenceV1(u):1,projectDelta=relApplicable?relWeight*relCentered*influence:-unknownPenalty;
  const real=String(r.formation_family||'')==='real_word',reframe=real&&verifiedSemanticReframeV1(r),deanchoredPenalty=real&&!reframe?num(STANDARD_DEANCHORED_REAL_PENALTY_V1[direction],0):0,generatedUnknownPenalty=!real&&!relApplicable?num(STANDARD_GENERATED_UNKNOWN_PENALTY_V1[direction],0):0;
  const final=clamp(u+projectDelta+traitDelta-deanchoredPenalty-generatedUnknownPenalty);
  return {score:final,universal:u,project_delta:projectDelta,trait_delta:traitDelta,project_influence:influence,project_relevance_weight:relWeight,unknown_relation_penalty:relApplicable?0:unknownPenalty,generated_unknown_penalty:generatedUnknownPenalty,deanchored_real_penalty:deanchoredPenalty,verified_semantic_reframe:reframe,policy:'standard_final_selection_v1'};
}
