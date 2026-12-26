import fs from 'node:fs';
import path from 'node:path';
import {readCsv} from './csv.mjs';
import {normalizeName} from './text.mjs';

export const BRAND_SAFETY_TERM_POLICY_V1={
  policy_id:'NIME_BRAND_SAFETY_TERM_POLICY_V1',
  actions:new Set(['HARD_BLOCK','CONTEXT_SENSITIVE','WARNING','ALLOW'])
};

export function loadBrandSafetyTermPolicyV1(root){
  const registryPath=path.join(root,'data','generic','BRAND_SAFETY_TERM_POLICY_V1.csv');
  if(!fs.existsSync(registryPath))throw new Error('Brand-safety term-policy registry missing');
  const rows=readCsv(registryPath).map(r=>({
    term:normalizeName(r.term),
    source_categories:String(r.source_categories||''),
    source_match_modes:String(r.source_match_modes||''),
    source_severity_max:Number(r.source_severity_max||0),
    recommended_action:String(r.recommended_action||''),
    phonetic_severe_eligible:String(r.phonetic_severe_eligible||'').toLowerCase()==='true',
    explicit_relevant_context_exception:String(r.explicit_relevant_context_exception||''),
    policy_basis:String(r.policy_basis||''),
    provenance:String(r.provenance||''),
    review_status:String(r.review_status||'')
  })).filter(r=>r.term&&BRAND_SAFETY_TERM_POLICY_V1.actions.has(r.recommended_action));
  const byTerm=new Map(rows.map(r=>[r.term,r]));
  return {policy_id:BRAND_SAFETY_TERM_POLICY_V1.policy_id,registry_path:registryPath,rows,byTerm};
}

export function termPolicyForV1(term,registry){
  return registry?.byTerm?.get(normalizeName(term))||null;
}

export function phoneticSevereTermsFromPolicyV1(registry){
  return (registry?.rows||[]).filter(r=>r.recommended_action==='HARD_BLOCK'&&r.phonetic_severe_eligible);
}
