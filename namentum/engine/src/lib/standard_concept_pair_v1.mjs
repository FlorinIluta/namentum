import {clamp} from './text.mjs';
const norm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,'');
const lexfiles=row=>new Set(String(row?.lexfiles||'').split('|').filter(Boolean));
export function namingRoleV1(row={}){
  const lf=lexfiles(row),pos=String(row?.pos||'');
  if([...lf].some(x=>/noun\.body/.test(x)))return 'body';
  if([...lf].some(x=>/noun\.food/.test(x)))return 'food';
  if([...lf].some(x=>/noun\.substance/.test(x)))return 'substance';
  if([...lf].some(x=>/noun\.(plant|animal|phenomenon)/.test(x)))return 'natural_image';
  if([...lf].some(x=>/noun\.(artifact|object|shape|location)/.test(x)))return 'concrete_image';
  if([...lf].some(x=>/noun\.(attribute|feeling|cognition|state|relation|time)/.test(x)))return 'abstract_quality';
  if([...lf].some(x=>/noun\.(communication|act|event|process)/.test(x)))return 'action_idea';
  if(pos==='a'||pos==='s')return 'descriptor';
  if(pos==='v')return 'action';
  return 'general';
}
const fit={
  descriptor:{concrete_image:.90,natural_image:.86,abstract_quality:.72,action_idea:.72,general:.64,action:.58,descriptor:.45,substance:.42,food:.42,body:.25},
  abstract_quality:{concrete_image:.82,natural_image:.78,abstract_quality:.58,action_idea:.74,general:.66,action:.70,descriptor:.72,substance:.44,food:.38,body:.28},
  action_idea:{concrete_image:.80,natural_image:.68,abstract_quality:.76,action_idea:.55,general:.64,action:.68,descriptor:.72,substance:.40,food:.42,body:.30},
  action:{concrete_image:.78,natural_image:.66,abstract_quality:.72,action_idea:.62,general:.62,action:.50,descriptor:.68,substance:.38,food:.40,body:.28},
  concrete_image:{concrete_image:.68,natural_image:.72,abstract_quality:.82,action_idea:.78,general:.66,action:.74,descriptor:.88,substance:.48,food:.46,body:.32},
  natural_image:{concrete_image:.72,natural_image:.64,abstract_quality:.80,action_idea:.68,general:.66,action:.66,descriptor:.86,substance:.56,food:.48,body:.34},
  general:{concrete_image:.66,natural_image:.66,abstract_quality:.66,action_idea:.64,general:.58,action:.62,descriptor:.70,substance:.44,food:.42,body:.30},
  substance:{concrete_image:.48,natural_image:.56,abstract_quality:.44,action_idea:.40,general:.44,action:.38,descriptor:.48,substance:.36,food:.34,body:.22},
  food:{concrete_image:.46,natural_image:.48,abstract_quality:.38,action_idea:.42,general:.42,action:.40,descriptor:.50,substance:.34,food:.30,body:.20},
  body:{concrete_image:.32,natural_image:.34,abstract_quality:.28,action_idea:.30,general:.30,action:.28,descriptor:.34,substance:.22,food:.20,body:.18}
};
export function pairFormationFitV1(aRow={},bRow={}){const A=namingRoleV1(aRow),B=namingRoleV1(bRow),ab=fit[A]?.[B]??.55,ba=fit[B]?.[A]??.55;return {role_a:A,role_b:B,score:clamp((ab+ba)/2)};}

                                                                                      
                                                                                     
                                                           
export function pairOrderEvidenceV1(a,b,intent={},aRow={},bRow={}){
  const A=norm(a),B=norm(b),groups=intent.explicit_concepts||[];
  for(const g of groups){
    const ts=(g.tokens||[]).map(norm).filter(Boolean),ia=ts.indexOf(A),ib=ts.indexOf(B);
    if(ia>=0&&ib>=0&&ia!==ib)return {preferred:ia<ib?'ab':'ba',confidence:1,reason:'explicit_concept_phrase_order'};
  }
  const ra=namingRoleV1(aRow),rb=namingRoleV1(bRow);
  if(ra==='descriptor'&&rb!=='descriptor')return {preferred:'ab',confidence:.76,reason:'descriptor_before_head'};
  if(rb==='descriptor'&&ra!=='descriptor')return {preferred:'ba',confidence:.76,reason:'descriptor_before_head'};
  if(['concrete_image','natural_image'].includes(ra)&&['action_idea','abstract_quality'].includes(rb))return {preferred:'ab',confidence:.68,reason:'image_before_function_or_quality'};
  if(['concrete_image','natural_image'].includes(rb)&&['action_idea','abstract_quality'].includes(ra))return {preferred:'ba',confidence:.68,reason:'image_before_function_or_quality'};
  if(ra==='action'&&['concrete_image','natural_image'].includes(rb))return {preferred:'ab',confidence:.60,reason:'action_before_object'};
  if(rb==='action'&&['concrete_image','natural_image'].includes(ra))return {preferred:'ba',confidence:.60,reason:'action_before_object'};
  return {preferred:'ab',confidence:.50,reason:'order_unknown'};
}

export function pairConceptEvidenceV1(a,b,intent={},aRow={},bRow={},materialA=.5,materialB=.5,semanticPair=null){
  const A=norm(a),B=norm(b),roots=new Set((intent.search_roots||[]).map(norm)),proseRoots=new Set((intent.prose_roots||[]).map(norm)),groups=intent.explicit_concepts||[],briefOnlyMode=groups.length===0&&!(intent.explicit_root_tokens||[]).length;let relationApplicable=false,relationScore=null,reason='relation_unknown',briefPairEvidence=0;
  for(const g of groups){const ts=new Set((g.tokens||[]).map(norm));if(ts.has(A)&&ts.has(B)&&A!==B){relationApplicable=true;relationScore=1;reason='same_explicit_concept_phrase';briefPairEvidence=1;break;}}
  if(!relationApplicable&&roots.has(A)&&roots.has(B)&&A!==B){reason='both_current_brief_roots_relation_unknown';briefPairEvidence=.82;}else if(!relationApplicable&&(roots.has(A)||roots.has(B))){reason='one_current_brief_root_relation_unknown';briefPairEvidence=.60;}
                                                                                                
                                                                                           
                                                              
  const semanticApplicable=Boolean(semanticPair?.applicable&&Number.isFinite(Number(semanticPair?.score))),semanticScore=semanticApplicable?clamp(Number(semanticPair.score)):null,semanticEvidence=semanticApplicable?semanticScore:.35;
  const formation=pairFormationFitV1(aRow,bRow),order=pairOrderEvidenceV1(a,b,intent,aRow,bRow),pairMaterial=clamp(Math.sqrt(Math.max(0,materialA)*Math.max(0,materialB))),ra=String(aRow?.__project_relation_root||''),rb=String(bRow?.__project_relation_root||''),contains=Boolean(A&&B&&(A.includes(B)||B.includes(A))),sameVerifiedRoot=Boolean(ra&&rb&&ra===rb),groupA=new Set(aRow?.__concept_group_ids||[]),groupB=new Set(bRow?.__concept_group_ids||[]),sharedConceptGroups=[...groupA].filter(x=>groupB.has(x)).sort(),sharedConceptGroup=sharedConceptGroups.length>0,bothExplicitUserConcepts=Boolean(aRow?.__explicit_user_concept&&bRow?.__explicit_user_concept),bothProseBriefRoots=Boolean(briefOnlyMode&&A!==B&&proseRoots.has(A)&&proseRoots.has(B)),lexicallyAttested=row=>Boolean(String(row?.source_authority||'')&&!String(row?.source_authority||'').startsWith('current_project_')),bothLexicallyAttested=lexicallyAttested(aRow)&&lexicallyAttested(bRow),edgeEcho=Boolean(A.length>=4&&B.length>=4&&(A.slice(0,3)===B.slice(0,3)||A.slice(-3)===B.slice(-3))),redundancyPenalty=(contains?.20:0)+(sameVerifiedRoot?.14:0)+(edgeEcho?.06:0),pairScore=clamp(.48*pairMaterial+.24*formation.score+.12*(briefPairEvidence||.35)+.16*semanticEvidence-redundancyPenalty);
  return {relation_applicable:relationApplicable,relation_score:relationScore,reason,brief_pair_evidence:briefPairEvidence,semantic_relation_applicable:semanticApplicable,semantic_relation_score:semanticScore,semantic_relation_type:semanticApplicable?String(semanticPair?.relation||''):'',semantic_relation_reason:semanticApplicable?String(semanticPair?.reason||'oewn_direct_semantic_relation'):'oewn_pair_relation_unknown',semantic_relation_evidence:semanticApplicable?String(semanticPair?.evidence||''):'',shared_verified_project_root:sameVerifiedRoot,shared_concept_group:sharedConceptGroup,shared_concept_group_ids:sharedConceptGroups,both_explicit_user_concepts:bothExplicitUserConcepts,brief_only_mode:briefOnlyMode,both_prose_brief_roots:bothProseBriefRoots,both_lexically_attested:bothLexicallyAttested,pair_material_score:pairMaterial,formation_fit_score:formation.score,pair_redundancy_penalty:clamp(redundancyPenalty),pair_score:pairScore,role_a:formation.role_a,role_b:formation.role_b,preferred_order:order.preferred,order_confidence:order.confidence,order_reason:order.reason};
}

export function structuredSynonymRestatementWitnessV1(intent={},aRow={},bRow={}){
  const briefOnly=(intent.explicit_concepts||[]).length===0&&!(intent.explicit_root_tokens||[]).length;
  if(!briefOnly)return {applicable:false,witness_id:'',reason:'not_brief_only'};
  if(aRow?.__brief_root===true||bRow?.__brief_root===true||aRow?.__explicit_user_concept===true||bRow?.__explicit_user_concept===true)return {applicable:false,witness_id:'',reason:'literal_or_explicit_source'};
  const relA=Boolean(aRow?.__project_relation_applicable)&&String(aRow?.__project_relation_type||'').startsWith('oewn_'),relB=Boolean(bRow?.__project_relation_applicable)&&String(bRow?.__project_relation_type||'').startsWith('oewn_');
  if(!relA||!relB)return {applicable:false,witness_id:'',reason:'source_not_verified_semantic_neighbor'};
  const rootA=norm(aRow?.__project_relation_root||''),rootB=norm(bRow?.__project_relation_root||'');
  if(!rootA||rootA!==rootB)return {applicable:false,witness_id:'',reason:'different_or_missing_project_root'};
  const synA=String(aRow?.__oewn_target_synset||''),synB=String(bRow?.__oewn_target_synset||'');
  if(!synA||synA!==synB)return {applicable:false,witness_id:'',reason:'different_or_missing_target_synset'};
  return {applicable:true,witness_id:synA,reason:'brief_only_verified_same_target_synset',relation_type:'same_synset',project_root:rootA};
}

   
                                                                                                
                                                                                                
                                                                                                 
                                                                                                
   
export function generatedPairCompatibilityV1(pair={}, {minSemantic=.60,allowBriefOnlyProseFallback=false}={}){
  if(pair?.relation_applicable)return {applicable:true,score:1,reason:'explicit_brief_pair'};
  if(pair?.shared_concept_group)return {applicable:true,score:.92,reason:'shared_explicit_concept_group'};
  if(pair?.shared_verified_project_root)return {applicable:true,score:.88,reason:'shared_verified_project_root'};
  if(pair?.both_explicit_user_concepts&&Number(pair?.pair_score||0)>=.52)return {applicable:true,score:.78,reason:'co_brief_explicit_exploration'};
                                                                                             
                                                                                           
                                                                                                 
                                                                                             
  const proseMaterial=Number(pair?.pair_material_score),proseFit=Number(pair?.formation_fit_score),proseScore=Number(pair?.pair_score),proseRedundancy=Number(pair?.pair_redundancy_penalty||0);
  if(allowBriefOnlyProseFallback&&pair?.brief_only_mode&&pair?.both_prose_brief_roots&&pair?.both_lexically_attested&&Number.isFinite(proseMaterial)&&Number.isFinite(proseFit)&&Number.isFinite(proseScore)&&proseMaterial>=.70&&proseFit>=.58&&proseScore>=.68&&proseRedundancy<=.14)return {applicable:true,score:.66,reason:'co_brief_prose_exploration'};
  const s=Number(pair?.semantic_relation_score);if(pair?.semantic_relation_applicable&&Number.isFinite(s)&&s>=minSemantic)return {applicable:true,score:clamp(.72+.22*(s-.5)),reason:`oewn_${String(pair?.semantic_relation_type||'direct_relation')}`};
  return {applicable:false,score:0,reason:'source_pair_compatibility_unknown'};
}
