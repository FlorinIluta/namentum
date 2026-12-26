import {generatedNearDuplicateV1} from './standard_formation_quality_v1.mjs';
import {STANDARD_REAL_WORD_ENTITY_FLOOR_V1,STANDARD_DEANCHORED_REAL_SHARE_V1} from './standard_brand_entity_v1.mjs';

const truthy=x=>['true','1','yes'].includes(String(x??'').toLowerCase());
const num=(x,d=0)=>Number.isFinite(Number(x))?Number(x):d;

export const STANDARD_QD_FAMILIES_V1=['real_word','transform','blend_portmanteau','phoneme_first','multiword_compound','initialism','naturalized_invention','invented'];
export const STANDARD_QD_MAX_SHARE_V1={real_word:.28,multiword_compound:.22,blend_portmanteau:.20,transform:.16,phoneme_first:.16,initialism:.10,naturalized_invention:.16,invented:.16};
                                                                                 
                                                                    


const GENERATED_FRAGMENT_FAMILIES_V1=new Set(['blend_portmanteau','naturalized_invention','invented']);

export function generatedSourceTailFamilyKeysV1(r={}){
  const fam=String(r.formation_family||'');
  if(!GENERATED_FRAGMENT_FAMILIES_V1.has(fam))return [];
  const cand=String(r.surface_key||r.name||'').toLowerCase().replace(/[^a-z]/g,'');
  if(cand.length<5)return [];
  const raw=[String(r.formation_components||'').split('|'),r.source_a,r.source_b,r.source_c,r.formation_source_a,r.formation_source_b]
    .flat().map(x=>String(x||'').toLowerCase().replace(/[^a-z]/g,'')).filter(Boolean);
  const sources=[...new Set(raw)];
  const keys=[];
  for(const src of sources){
                                                                              
                                                                          
                                                                               
                                                                            
    if(src.length<5||cand===src)continue;
    const tail=src.slice(-3);
    if(cand.endsWith(tail))keys.push(`source:${src}|tail3:${tail}`);
  }
  return [...new Set(keys)].sort();
}

export function generatedCompoundComponentKeysV1(r={}){
  if(String(r.formation_family||'')!=='multiword_compound')return [];
  const cand=String(r.surface_key||r.name||'').toLowerCase().replace(/[^a-z]/g,'');
  if(cand.length<6)return [];
  const sources=String(r.formation_components||'').split('|').map(x=>String(x||'').toLowerCase().replace(/[^a-z]/g,'')).filter(x=>x.length>=4);
  if(sources.length<2)return [];
  return [...new Set(sources.filter(src=>cand!==src&&cand.includes(src)).map(src=>`component:${src}`))].sort();
}

export function verifiedSemanticReframeV1(r={}){
  if(String(r.formation_family||'')!=='real_word')return false;
  if(!truthy(r.project_relevance_applicable))return false;
  const reason=String(r.project_relevance_reason||'');
                                                                               
                                                                           
                                                                                  
                                                                               
                                                                         
  const lateral=/^oewn_(?:mero|holo)_(?:part|member|substance)$/.test(reason)||/^oewn_(?:derivation|pertainym|similar)$/.test(reason);
  if(!lateral)return false;
                                                                                
                                                                             
                                                        
  if(truthy(r.current_brief_literal_anchor))return false;
  return num(r.project_relevance_score,.5)>=.64;
}

export function explicitBriefRootQdUtilityV1(r={}){return num(r.universal_quality_score,0);}

export function selectStandardQdV1(inputRows=[],target=150,opts={}){
  const universalScore=r=>num(r.universal_quality_score,0),selectionScore=r=>universalScore(r),qualityFloor=num(opts.qualityFloor,.55),semanticRealFloor=num(opts.semanticRealFloor,.80),families=opts.families||STANDARD_QD_FAMILIES_V1,maxShare=opts.maxShare||STANDARD_QD_MAX_SHARE_V1,namingDirection=['balanced','close_to_brief','evocative_wild'].includes(String(opts.namingDirection||''))?String(opts.namingDirection):'balanced',humanVisibleTarget=Math.max(1,Number(opts.humanVisibleTarget||30)),realEntityFloor=num((opts.realEntityFloors||STANDARD_REAL_WORD_ENTITY_FLOOR_V1)[namingDirection],.28),deanchoredRealShare=num((opts.deanchoredRealShares||STANDARD_DEANCHORED_REAL_SHARE_V1)[namingDirection],.10);
  target=Math.max(1,Number(target)||1);
  const rows0=(inputRows||[]).map(r=>({...r,qd_tie_utility:selectionScore(r).toFixed(6)}));
  const decisions=new Map(),candidateKey=r=>String(r.candidate_id||`${String(r.surface_key||r.name||'').toLowerCase()}|${String(r.formation_family||'')}`),note=(r,reason,detail='')=>{const k=candidateKey(r);if(k&&!decisions.has(k))decisions.set(k,{candidate_id:String(r.candidate_id||''),surface:String(r.surface_key||r.name||''),formation_family:String(r.formation_family||''),reason,detail});};
  const bestBySurface=new Map();
  for(const r of rows0){const k=String(r.surface_key||r.name||'').toLowerCase(),old=bestBySurface.get(k);if(!k){note(r,'missing_surface');continue;}if(!old||universalScore(r)>universalScore(old)){if(old)note(old,'surface_deduped_lower_universal',`kept=${String(r.candidate_id||r.name||'')}`);bestBySurface.set(k,r);}else note(r,'surface_deduped_lower_universal',`kept=${String(old.candidate_id||old.name||'')}`);}
  const rows=[...bestBySurface.values()].sort((a,b)=>selectionScore(b)-selectionScore(a)||universalScore(b)-universalScore(a)||String(a.name||'').localeCompare(String(b.name||'')));
  const chosen=[],used=new Set(),nearDuplicateSkips={total:0,by_family:{}},semanticReserve={eligible:0,selected:0,names:[],quality_floor:semanticRealFloor},fragmentFamilyCap=Math.max(2,Math.ceil(target*.02)),fragmentFamilyCounts=new Map(),fragmentFamilySkips={total:0,cap:fragmentFamilyCap,by_key:{}},compoundComponentCap=Math.max(3,Math.ceil(target*.03)),compoundComponentCounts=new Map(),compoundComponentSkips={total:0,cap:compoundComponentCap,by_key:{}};
  const isGenerated=r=>String(r.formation_family||'')!=='real_word';
  const hasVerifiedProjectRelation=r=>truthy(r.project_relevance_applicable);
  const hasCurrentBriefAnchor=r=>truthy(r.current_brief_literal_anchor);
  const closeGeneratedAnchored=r=>hasVerifiedProjectRelation(r)||hasCurrentBriefAnchor(r);
  const tooNear=r=>isGenerated(r)&&chosen.some(x=>isGenerated(x)&&generatedNearDuplicateV1(r.surface_key||r.name,x.surface_key||x.name));
  const noteSkip=r=>{nearDuplicateSkips.total++;nearDuplicateSkips.by_family[r.formation_family]=(nearDuplicateSkips.by_family[r.formation_family]||0)+1;};
  const fragmentKeys=r=>generatedSourceTailFamilyKeysV1(r);
  const fragmentBlocked=r=>fragmentKeys(r).find(k=>(fragmentFamilyCounts.get(k)||0)>=fragmentFamilyCap)||'';
  const noteFragmentSkip=k=>{fragmentFamilySkips.total++;fragmentFamilySkips.by_key[k]=(fragmentFamilySkips.by_key[k]||0)+1;};
  const componentKeys=r=>generatedCompoundComponentKeysV1(r);
  const componentBlocked=r=>componentKeys(r).find(k=>(compoundComponentCounts.get(k)||0)>=compoundComponentCap)||'';
  const noteComponentSkip=k=>{compoundComponentSkips.total++;compoundComponentSkips.by_key[k]=(compoundComponentSkips.by_key[k]||0)+1;};
  const add=(r,phase='main')=>{if(!r)return false;if(used.has(r.candidate_id))return false;if(tooNear(r)){noteSkip(r);note(r,'generated_near_duplicate',phase);return false;}const blocked=fragmentBlocked(r);if(blocked){noteFragmentSkip(blocked);note(r,'generated_source_tail_cap',blocked);return false;}const component=componentBlocked(r);if(component){noteComponentSkip(component);note(r,'compound_component_cap',component);return false;}used.add(r.candidate_id);chosen.push(r);decisions.set(candidateKey(r),{candidate_id:String(r.candidate_id||''),surface:String(r.surface_key||r.name||''),formation_family:String(r.formation_family||''),reason:'selected',detail:phase});for(const k of fragmentKeys(r))fragmentFamilyCounts.set(k,(fragmentFamilyCounts.get(k)||0)+1);for(const k of componentKeys(r))compoundComponentCounts.set(k,(compoundComponentCounts.get(k)||0)+1);return true;};
                                                                           
                                                                             
                                                                             
                                                                       
  const familyFloor=0;

                                                                                 
                                                                              
                                                                                
                                                                                   
  const semanticReserveCap=Math.min(4,Math.max(1,Math.ceil(target*.025)));
  const semanticRows=rows.filter(r=>verifiedSemanticReframeV1(r)&&num(r.brand_entity_score,0)>=realEntityFloor&&universalScore(r)>=semanticRealFloor)
    .sort((a,b)=>universalScore(b)-universalScore(a)||num(b.project_relevance_score,.5)-num(a.project_relevance_score,.5)||String(a.name||'').localeCompare(String(b.name||'')));
  semanticReserve.eligible=semanticRows.length;
  for(const r of semanticRows.slice(0,semanticReserveCap))if(add(r,'semantic_reserve')){semanticReserve.selected++;semanticReserve.names.push(String(r.name||''));}
  for(const r of semanticRows.slice(semanticReserveCap))note(r,'semantic_reserve_cap','reserve_full');

  const countFam=()=>{const c={};for(const x of chosen)c[x.formation_family]=(c[x.formation_family]||0)+1;return c;};
  const familyCaps=Object.fromEntries(families.map(fam=>[fam,Math.max(1,Math.ceil(target*(maxShare[fam]??.18)))]));
                                                                           
                                                                              
                                                                              
                                                                              
                                                                           
                                                                             
                                                                           
                     
  const neutralRealMaxShare=deanchoredRealShare,neutralRealCap=Math.max(0,Math.ceil(humanVisibleTarget*neutralRealMaxShare)),projectRealFloor=num(opts.projectRealFloor,semanticRealFloor);
  const isProjectReal=r=>String(r.formation_family||'')==='real_word'&&verifiedSemanticReframeV1(r);
  const isNeutralReal=r=>String(r.formation_family||'')==='real_word'&&!isProjectReal(r);
  let neutralRealSelected=chosen.filter(isNeutralReal).length,neutralRealSkips=0,projectRealQualitySkips=0,closeUnanchoredGeneratedSkips=0;
  let counts=countFam();
  for(const r of rows){
    if(chosen.length>=target){note(r,'target_filled_higher_order');continue;}
    if(used.has(r.candidate_id))continue;
    if(universalScore(r)<qualityFloor){note(r,'below_qd_quality_floor',`score=${universalScore(r).toFixed(6)} floor=${qualityFloor.toFixed(6)}`);continue;}
    const fam=String(r.formation_family||'');
                                                                               
                                                                             
                                                                                 
                                                                                 
                                                                                
                                                                           
    if(namingDirection==='close_to_brief'&&isGenerated(r)&&!closeGeneratedAnchored(r)){closeUnanchoredGeneratedSkips++;note(r,'close_unanchored_generated',`family=${fam}`);continue;}
    if(fam==='real_word'&&num(r.brand_entity_score,0)<realEntityFloor){note(r,'real_word_brand_entity_floor',`score=${num(r.brand_entity_score,0).toFixed(6)} floor=${realEntityFloor.toFixed(6)}`);continue;}
    const cap=familyCaps[fam]??Math.max(1,Math.ceil(target*.18));
    if((counts[fam]||0)>=cap){note(r,'formation_family_cap',`family=${fam} cap=${cap}`);continue;}
    if(isProjectReal(r)&&universalScore(r)<projectRealFloor){projectRealQualitySkips++;note(r,'project_real_quality_floor',`score=${universalScore(r).toFixed(6)} floor=${projectRealFloor.toFixed(6)}`);continue;}
    if(isNeutralReal(r)&&neutralRealSelected>=neutralRealCap){neutralRealSkips++;note(r,'deanchored_real_cap',`selected=${neutralRealSelected} cap=${neutralRealCap}`);continue;}
    if(add(r,'main')){counts[fam]=(counts[fam]||0)+1;if(isNeutralReal(r))neutralRealSelected++;}
  }
  chosen.sort((a,b)=>selectionScore(b)-selectionScore(a)||universalScore(b)-universalScore(a)||String(a.name||'').localeCompare(String(b.name||'')));
  counts=countFam();
  for(const r of rows0)if(!decisions.has(candidateKey(r)))note(r,'not_selected_unclassified');
  const completionState=chosen.length>=target?'COMPLETE':'QUALITY_SATURATED';
  return {chosen,rows,decisions:[...decisions.values()],familyFloor,qualityFloor,maxShare,familyCaps,neutralRealMaxShare,neutralRealCap,neutralRealSelected,neutralRealSkips,projectRealFloor,projectRealQualitySkips,closeUnanchoredGeneratedSkips,counts,completionState,nearDuplicateSkips,fragmentFamilySkips,compoundComponentSkips,semanticReserve,namingDirection,humanVisibleTarget,realEntityFloor,deanchoredRealShare,explicitRootOrdering:'retired_r20'};
}
