import {normalizeName,clamp} from './text.mjs';

const SUFFIX_RELATIONS=[
  ['free','derivational_compound'],['less','derivational_suffix'],['ful','derivational_suffix'],['like','derivational_suffix'],['wise','derivational_suffix'],['ward','derivational_suffix'],['wards','derivational_suffix']
];

function key(x){return normalizeName(String(x||'')).replace(/[^a-z0-9]+/g,'');}

   
                                                                                
                                                                                    
                                                                                       
                                                                                     
                                              
   
export function transparentLexicalRelationsV1(bank,roots=[]){
  const rootSet=new Set((roots||[]).map(key).filter(r=>r.length>=3&&bank?.byTerm?.has(r))),out=[];
  if(!rootSet.size)return out;
  for(const row of bank.rows||[]){
    const term=key(row.term),lf=String(row.lexfiles||'');if(!term||rootSet.has(term)||term.length>14)continue;
    if(/noun\.(?:act|event|process)/.test(lf)&&!/(?:noun\.(?:artifact|object|attribute|shape|location)|adj\.all)/.test(lf))continue;
    for(const root of rootSet){
      if(!term.startsWith(root)||term.length<=root.length+1)continue;
      const rest=term.slice(root.length);let type='',score=0;
      if(rest.length>=3&&bank.byTerm.has(rest)){type='transparent_compound';score=.88;}
      else {
        const hit=SUFFIX_RELATIONS.find(([s])=>rest===s);
        if(hit){type=hit[1];score=rest==='free'?.86:.74;}
      }
      if(!type)continue;
      out.push({...row,__project_relation_applicable:true,__project_relation_type:type,__project_relation_root:root,__project_relation_score:clamp(score),__project_relation_evidence:`surface=${root}+${rest}`});
      break;
    }
  }
  out.sort((a,b)=>Number(b.__project_relation_score)-Number(a.__project_relation_score)||String(a.term).localeCompare(String(b.term)));
  return out;
}

export function sourceProjectRelevanceV1(row={},roots=[]){
  const term=key(row.term),rootSet=roots instanceof Set?roots:new Set((roots||[]).map(key));
  if(row.__project_relation_applicable===true||String(row.__project_relation_applicable)==='true')return {applicable:true,score:clamp(Number(row.__project_relation_score||.75)),reason:String(row.__project_relation_type||'verified_surface_relation'),root:String(row.__project_relation_root||term||'')};
  if(term&&rootSet.has(term))return {applicable:true,score:.82,reason:'exact_untyped_brief_root',root:term};
  return {applicable:false,score:.5,reason:'relation_unknown',root:''};
}

export function candidateProjectRelevanceV1({candidateType='',method='',sourceA={},sourceB={},pairEvidence=null,roots=[]}={}){
  const a=sourceProjectRelevanceV1(sourceA,roots),b=sourceProjectRelevanceV1(sourceB,roots),pair=pairEvidence||{},hasA=Boolean(key(sourceA.term)),hasB=Boolean(key(sourceB.term)),pairKnown=Boolean(pair.relation_applicable);
  if(String(candidateType)==='real'&&hasA){return a.applicable?{applicable:true,score:a.score,reason:a.reason,source_a_reason:a.reason,source_b_reason:b.reason,root:a.root}:{applicable:false,score:.5,reason:'relation_unknown',source_a_reason:a.reason,source_b_reason:b.reason,root:''};}
  if(pairKnown)return {applicable:true,score:clamp(.92+.08*Number(pair.relation_score||1)),reason:'explicit_pair_relation',source_a_reason:a.reason,source_b_reason:b.reason,root:a.root||b.root||''};
  if(a.applicable&&b.applicable){const sameRoot=a.root&&b.root&&a.root===b.root,mean=(a.score+b.score)/2,base=sameRoot?(.72+.20*(mean-.5)):(.68+.18*(mean-.5));return {applicable:true,score:clamp(base),reason:sameRoot?'two_sources_same_verified_root':'two_verified_sources_relation_unknown',source_a_reason:a.reason,source_b_reason:b.reason,root:a.root||b.root||''};}
  const one=a.applicable?a:b.applicable?b:null;
  if(one){
    const singleSource=!hasA||!hasB,t=String(candidateType||''),m=String(method||'');
    if(singleSource){const inheritance=t==='initialism'?.70:m.includes('clip')||m.includes('alternate')?.90:m.includes('blend')||m.includes('portmanteau')?.82:.84;return {applicable:true,score:clamp(.5+(one.score-.5)*inheritance),reason:'single_verified_source_transform',source_a_reason:a.reason,source_b_reason:b.reason,root:one.root||''};}
                                                                                             
                                                                     
    return {applicable:true,score:clamp(.56+.16*(one.score-.5)),reason:'one_verified_source_pair_relation_unknown',source_a_reason:a.reason,source_b_reason:b.reason,root:one.root||''};
  }
  return {applicable:false,score:.5,reason:'relation_unknown',source_a_reason:a.reason,source_b_reason:b.reason,root:''};
}
