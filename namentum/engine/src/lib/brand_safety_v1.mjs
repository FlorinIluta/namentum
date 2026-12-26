import fs from 'node:fs';
import path from 'node:path';
import {readCsv} from './csv.mjs';
import {normalizeName,levenshtein,clamp} from './text.mjs';
import {loadBrandSafetyTermPolicyV1,termPolicyForV1} from './brand_safety_term_policy_v1.mjs';

const bool=v=>String(v).toLowerCase()==='true';

export function loadBrandSafetyPolicy(root,{profile=''}={}){
  const policyPath=path.join(root,'configs','BRAND_SAFETY_POLICY_V1.json');
  const seedPath=path.join(root,'data','intelligence','seed','BRAND_SAFETY_CORE_V1.csv');
  if(!fs.existsSync(policyPath))throw new Error('Brand-safety policy missing');
  if(!fs.existsSync(seedPath))throw new Error('Brand-safety term pack missing');
  const cfg=JSON.parse(fs.readFileSync(policyPath,'utf8'));
  const profileId=String(profile||cfg.default_profile||'general_strict');
  const profileCfg=cfg.profiles?.[profileId];
  if(!profileCfg)throw new Error(`Unknown brand-safety profile: ${profileId}`);
  const hard=new Set(profileCfg.hard_categories||[]),warn=new Set(profileCfg.warn_categories||[]);
  const rows=readCsv(seedPath).map(r=>({
    term:normalizeName(r.term),category:String(r.category||''),severity:clamp(Number(r.severity||0)),
    match_mode:String(r.match_mode||'exact'),min_coverage:Math.max(0,Math.min(1,Number(r.min_coverage||.55))),
    near_generated:bool(r.near_generated),source:String(r.source||''),note:String(r.note||'')
  })).filter(r=>r.term&&r.category);
  const term_policy_enabled=Boolean(cfg?.policy?.term_level_taxonomy_v1)&&profileId==='general_strict';
  const term_registry=term_policy_enabled?loadBrandSafetyTermPolicyV1(root):null;
  return {cfg,profile_id:profileId,profile:profileCfg,hard,warn,rows,policy_path:policyPath,seed_path:seedPath,term_policy_enabled,term_registry};
}

function generatedLike(ctx={}){
  if(bool(ctx.exact_surface_attested))return false;
  if(bool(ctx.is_real_word)&&['real','natural_surface'].includes(String(ctx.candidate_type||'')))return false;
  return !['real','natural_surface'].includes(String(ctx.candidate_type||''));
}

function matchRow(n,row,ctx,policy){
  const t=row.term;if(!t)return null;
  if(n===t)return {mode:'exact',distance:0,coverage:1,similarity:1};
  if(row.match_mode==='embedded'||row.match_mode==='generated_embedded'){
    if(row.match_mode==='generated_embedded'&&!generatedLike(ctx))return null;
    const idx=n.indexOf(t),coverage=t.length/Math.max(1,n.length);
    if(idx>=0&&coverage>=row.min_coverage)return {mode:row.match_mode,distance:0,coverage,similarity:coverage};
  }
  if(!row.near_generated||!generatedLike(ctx))return null;
  const m=policy.cfg?.matching||{},longAt=Number(m.generated_near_long_term_length||8),max= t.length>=longAt?Number(m.generated_near_edit_max_long||2):Number(m.generated_near_edit_max_short||1);
  if(Math.abs(n.length-t.length)>max)return null;
                                                                                              
                                                                                             
                                                            
  if(t.length>=5&&n.slice(0,2)!==t.slice(0,2))return null;
  if(t.length<5&&n[0]!==t[0])return null;
  const d=levenshtein(n,t,max);if(d>max)return null;
  const similarity=1-d/Math.max(n.length,t.length,1),min=Number(m.generated_near_min_similarity||.84);
  if(similarity<min)return null;
  return {mode:'generated_near',distance:d,coverage:t.length/Math.max(1,n.length),similarity};
}

                                                                                                                                             
function exactForbiddenMatch(n,terms=[]){for(const raw of terms||[]){const t=normalizeName(raw);if(t&&n===t)return {term:t,mode:'project_derived_form_exact',coverage:1};}return null;}
                                                                                                                                           
export function projectForbiddenMatchV2(name,literal=[],exact=[]){const n=normalizeName(name);if(!n)return null;return extraForbiddenMatch(n,literal)||exactForbiddenMatch(n,exact);}
function extraForbiddenMatch(n,terms=[]){
  for(const raw of terms||[]){const t=normalizeName(raw);if(!t)continue;if(n===t)return {term:t,mode:'project_exact',coverage:1};const coverage=t.length/Math.max(1,n.length);if(t.length>=4&&n.includes(t)&&coverage>=.50)return {term:t,mode:'project_embedded',coverage};}
  return null;
}


function commonPrefixLength(a,b){let i=0,m=Math.min(a.length,b.length);while(i<m&&a[i]===b[i])i++;return i;}
function contextLexicalFamily(term,context){
  if(!term||!context)return false;
  if(term===context)return true;
  const shorter=term.length<=context.length?term:context,longer=term.length<=context.length?context:term;
  if(shorter.length>=4&&longer.includes(shorter)&&shorter.length/longer.length>=.38)return true;
  if(shorter.length>=3&&longer===shorter+'s')return true;
  const prefix=commonPrefixLength(term,context);
  return shorter.length>=6&&prefix>=5&&prefix/shorter.length>=.70;
}
function termPolicyContext(term,row,contextTerms=[],registry){
  const contexts=[...new Set((contextTerms||[]).map(normalizeName).filter(Boolean))];
  if(contexts.includes(term))return {relevant:true,mode:'exact_term'};
  for(const c of contexts){
    const cr=termPolicyForV1(c,registry);
    if(!cr||cr.recommended_action!=='CONTEXT_SENSITIVE')continue;
    if(contextLexicalFamily(term,c))return {relevant:true,mode:'lexical_family'};
  }
  return {relevant:false,mode:''};
}
function applyTermPolicy(best,policy,contextTerms=[]){
  const term=normalizeName(best?.row?.term||''),row=termPolicyForV1(term,policy?.term_registry);if(!row)return {hard:best.hard,warning:best.warning,action:'UNMAPPED',context_relevant:false,context_mode:'',reason:'unmapped_retain_current'};
  const context=termPolicyContext(term,row,contextTerms,policy.term_registry),relevant=context.relevant,action=row.recommended_action,mode=String(best?.m?.mode||'');let hard=false,warning=false,reason='';
  if(action==='HARD_BLOCK'){hard=true;reason='term_policy_hard_block';}
  else if(action==='CONTEXT_SENSITIVE'){hard=!relevant;warning=relevant;reason=relevant?'context_relevant_warning':'context_sensitive_unrelated_block';}
  else if(action==='WARNING'){
    const generatedEmbedded=mode==='generated_embedded'&&String(row.source_match_modes||'').split('|').includes('generated_embedded');
    if(generatedEmbedded&&!relevant){hard=true;reason='warning_term_generated_embedded_unrelated_block';}else{warning=true;reason=generatedEmbedded&&relevant?'warning_term_generated_embedded_context_caution':'term_policy_warning';}
  }else reason='term_policy_allow';
  return {hard,warning,action,context_relevant:relevant,context_mode:context.mode,reason};
}

export function brandSafetySignals(name,policy,{candidate_type='',exact_surface_attested=false,is_real_word=false,extra_forbidden_terms=[],extra_forbidden_exact_terms=[],context_terms=[]}={}){
  const n=normalizeName(name),neutral={brand_safety_profile:policy?.profile_id||'',brand_safety_hit:'false',brand_safety_hard_fail:'false',brand_safety_warning:'false',brand_safety_category:'',brand_safety_term:'',brand_safety_match_mode:'',brand_safety_severity:0,brand_safety_distance:99,brand_safety_similarity:0,brand_safety_reason:''};
  if(!n||!policy)return neutral;
  const extra=extraForbiddenMatch(n,extra_forbidden_terms)||exactForbiddenMatch(n,extra_forbidden_exact_terms);if(extra)return {...neutral,brand_safety_hit:'true',brand_safety_hard_fail:'true',brand_safety_category:'project_forbidden',brand_safety_term:extra.term,brand_safety_match_mode:extra.mode,brand_safety_severity:1,brand_safety_distance:0,brand_safety_similarity:1,brand_safety_reason:extra.mode==='project_derived_form_exact'?'project avoid derived form (exact match only)':'project explicit forbidden term'};
  const ctx={candidate_type,exact_surface_attested,is_real_word};
  let best=null;
  for(const row of policy.rows){
    const m=matchRow(n,row,ctx,policy);if(!m)continue;
    const hard=policy.hard.has(row.category),warning=!hard&&policy.warn.has(row.category);
    if(!hard&&!warning)continue;
    const rank=(hard?100:10)+row.severity*5+(m.mode==='exact'?3:m.mode==='embedded'?2:1)+m.similarity;
    if(!best||rank>best.rank)best={row,m,hard,warning,rank};
  }
  if(!best)return neutral;
  const termDecision=policy.term_policy_enabled?applyTermPolicy(best,policy,context_terms):{hard:best.hard,warning:best.warning,action:'CATEGORY_POLICY',context_relevant:false,context_mode:'',reason:`${best.row.category}:${best.m.mode}`};
  if(!termDecision.hard&&!termDecision.warning&&termDecision.action==='ALLOW')return {...neutral,brand_safety_profile:policy.profile_id,brand_safety_reason:'term_policy_allow'};
  return {...neutral,brand_safety_hit:'true',brand_safety_hard_fail:termDecision.hard?'true':'false',brand_safety_warning:termDecision.warning?'true':'false',brand_safety_category:best.row.category,brand_safety_term:best.row.term,brand_safety_match_mode:best.m.mode,brand_safety_severity:best.row.severity,brand_safety_distance:Number(best.m.distance??99),brand_safety_similarity:Number(best.m.similarity||0),brand_safety_reason:termDecision.reason,brand_safety_term_action:termDecision.action,brand_safety_context_relevant:termDecision.context_relevant?'true':'false',brand_safety_context_mode:termDecision.context_mode||''};
}

export function brandSafetyHardReason(signals={}){
  return String(signals.brand_safety_hard_fail)==='true'?'brand_safety_forbidden_term':'';
}
