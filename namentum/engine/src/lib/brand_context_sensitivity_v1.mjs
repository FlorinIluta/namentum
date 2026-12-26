import fs from 'node:fs';
import path from 'node:path';
import {readCsv} from './csv.mjs';
import {normalizeName,clamp} from './text.mjs';

const bool=v=>String(v).toLowerCase()==='true';
const num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;

export function loadBrandContextSensitivityV1(root){
  const p=path.join(root,'data','generic','BRAND_CONTEXT_SENSITIVITY_V1.csv');
  if(!fs.existsSync(p))throw new Error('BRAND_CONTEXT_SENSITIVITY_V1 missing');
  const rows=readCsv(p).map(r=>({
    term:normalizeName(r.term),category:String(r.category||''),risk:clamp(num(r.risk)),
    generated_min_coverage:Math.max(0,Math.min(1,num(r.generated_min_coverage,.55))),
    allow_if_explicit:bool(r.allow_if_explicit),allow_if_verified_relation:bool(r.allow_if_verified_relation),
    hard_generated:bool(r.hard_generated),hard_unrelated_real:bool(r.hard_unrelated_real),
    source:String(r.source||''),note:String(r.note||'')
  })).filter(r=>r.term&&r.category&&r.risk>0);
  return {path:p,rows};
}

export function contextSensitivitySignalV1(name,policy,{generated=false,explicit_terms=[],project_relevance_applicable=false,project_relevance_score=.5}={}){
  const n=normalizeName(name),neutral={context_sensitivity_hit:'false',context_sensitivity_hard_fail:'false',context_sensitivity_category:'',context_sensitivity_term:'',context_sensitivity_match_mode:'',context_sensitivity_risk:0,context_sensitivity_reason:''};
  if(!n||!policy)return neutral;
  const explicit=new Set((explicit_terms||[]).map(normalizeName).filter(Boolean));
  let best=null;
  for(const row of policy.rows){
    const exact=n===row.term,coverage=row.term.length/Math.max(1,n.length),embedded=Boolean(generated&&n.includes(row.term)&&coverage>=row.generated_min_coverage);
    if(!exact&&!embedded)continue;
    const explicitAllowed=row.allow_if_explicit&&explicit.has(row.term);
    const relatedAllowed=exact&&!generated&&row.allow_if_verified_relation&&String(project_relevance_applicable)==='true'&&num(project_relevance_score,.5)>=.70;
    const allowed=explicitAllowed||relatedAllowed;
    const risk=allowed?0:clamp(row.risk*(embedded?Math.max(.72,coverage):1));
    const hard=!allowed&&((generated&&row.hard_generated)||(!generated&&exact&&row.hard_unrelated_real));
    const rank=(hard?100:10)+risk*10+(exact?2:1);
    if(!best||rank>best.rank)best={row,exact,embedded,allowed,risk,hard,rank,explicitAllowed,relatedAllowed};
  }
  if(!best)return neutral;
  const mode=best.exact?'exact':best.embedded?'generated_embedded':'';
  return {...neutral,context_sensitivity_hit:'true',context_sensitivity_hard_fail:best.hard?'true':'false',context_sensitivity_category:best.row.category,context_sensitivity_term:best.row.term,context_sensitivity_match_mode:mode,context_sensitivity_risk:best.risk,context_sensitivity_reason:best.allowed?(best.explicitAllowed?'explicit_context_allowed':'verified_context_allowed'):`${best.row.category}:${mode}`};
}
