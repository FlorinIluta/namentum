import fs from 'node:fs';
import path from 'node:path';
import {readCsv} from './csv.mjs';
import {clamp} from './text.mjs';
import {standardDisplayTokens,standardSurfaceKey} from './standard_surface_v1.mjs';
import {oewnLexicalAttestationV1} from './standard_oewn_semantics_v1.mjs';

const WARNING_REL=path.join('data','generic','STANDARD_CENSUS_2020_NAME_WARNINGS_V1.csv');
const LEXICAL_HOMOGRAPH_SOFT_CAP=.58;
export const STANDARD_PERSON_NAME_WARNING_POLICY_V1='STANDARD_CENSUS_2020_WARNING_V1';

export function standardGeneratedLexicalTruthV1(display,candidateType,graph){
  const type=String(candidateType||'invented'),tokens=standardDisplayTokens(display),single=tokens.length===1,key=standardSurfaceKey(display),lex=single?oewnLexicalAttestationV1(graph,key):{attested:false,lemma:key,sense_count:0,source:''};
                                                                                                      
                                                                                                  
                                                                                                   
  const eligible=type!=='real'&&single&&!['initialism','compound'].includes(type),reclassified=eligible&&lex.attested;
  return {applicable:eligible,reclassified,lexical_attested:Boolean(lex.attested),lemma:String(lex.lemma||key),sense_count:Number(lex.sense_count||0),source:String(lex.source||''),effective_candidate_type:reclassified?'real':type,reason:reclassified?'generated_surface_hits_full_oewn_lexical_authority':eligible?'generated_surface_unattested_in_full_oewn':'lexical_reclassification_not_applicable'};
}

let CACHE=null,CACHE_ROOT='';
export function loadStandardPersonNameWarningsV1(root){
  const abs=path.resolve(root);if(CACHE&&CACHE_ROOT===abs)return CACHE;
  const p=path.join(abs,WARNING_REL),map=new Map();
  if(!fs.existsSync(p))return {path:null,map,ready:false,size:0,policy_id:STANDARD_PERSON_NAME_WARNING_POLICY_V1};
  for(const r of readCsv(p)){
    const n=standardSurfaceKey(r.name||r.term||'');if(!n)continue;
    map.set(n,{first_count:Number(r.first_count||0),last_count:Number(r.last_count||0),first_rank:Number(r.first_rank||0),last_rank:Number(r.last_rank||0),score:clamp(Number(r.person_name_score||0)),source:String(r.source||'US_CENSUS_2020')});
  }
  CACHE={path:p,map,ready:map.size>0,size:map.size,policy_id:STANDARD_PERSON_NAME_WARNING_POLICY_V1};CACHE_ROOT=abs;return CACHE;
}

export function standardPersonNameWarningV1(name,index,{lexicalAttested=false}={}){
  const n=standardSurfaceKey(name),r=index?.map?.get(n);
  if(!r)return {matched:false,risk:0,raw_risk:0,lexical_homograph:Boolean(lexicalAttested),source:'',first_count:0,last_count:0,first_rank:0,last_rank:0,policy_id:index?.policy_id||STANDARD_PERSON_NAME_WARNING_POLICY_V1};
  const rawRisk=clamp(r.score),lexicalHomograph=Boolean(lexicalAttested),risk=lexicalHomograph?Math.min(rawRisk,LEXICAL_HOMOGRAPH_SOFT_CAP):rawRisk;
  return {matched:true,risk:clamp(risk),raw_risk:rawRisk,lexical_homograph:lexicalHomograph,source:r.source,first_count:r.first_count,last_count:r.last_count,first_rank:r.first_rank,last_rank:r.last_rank,policy_id:index?.policy_id||STANDARD_PERSON_NAME_WARNING_POLICY_V1};
}
