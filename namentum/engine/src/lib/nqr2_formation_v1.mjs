import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import {normalizeName,clamp,levenshtein} from './text.mjs';
import {estimateSyllables} from './phonetics.mjs';
import {estimatePhoneSyllables} from './cmudict.mjs';
import {orthographicSeamQualityV1,blendFragmentEvidenceV1,blendVariantRoleV1,blendVariantsV3} from './standard_formation_quality_v1.mjs';
import {alignSourceWordV1,supportedInternalCutsV1} from './standard_source_alignment_v1.mjs';

                                                                                                                                 
                                                                                                                             
                                                                                                         
                                                                                                                                   
                                                                                                                                  
                                                                                                                         
                                                                                                                                    
                                                                                                                                    
                                                                                                                               
                                                                                                                                   
                                                                                                                    
                                                                               
                                                                                                                                   
                                                                                       
                                                                                                                                     
                                                                                                                          
                                                                                                                                
                                                                                            
                                                                                                                                   
                                                                                                                                    
                                                                                                                                    
                                                                                                                                     
                                                                                                                                     
                                                                                  
export const NQR2_FORMATION_POLICY=Object.freeze({id:'NQR2_PRODUCTIVE_FORMATION_V1',status:'research_only_default_off',switch:'cfg.nqr2_components.formation',
  derived_from:'NQR1_PRODUCTIVE_FORMATION_V1',clip_cut:'syllable_corroborated_supported_internal_cut',monosyllable:'whole_only',unclippable_without_cmu_or_alignment:true,
  min_fragment_letters:3,fragment_keeps_primary_stress:true,max_overlap_letters:4,max_new_per_ordered_pair:8,cap_stage:'after_admission',
  legacy_edit_distance_exclusion:1,new_near_duplicate_exclusion:1,roles:Object.freeze(['overlap_fusion','destructive_splice']),
  admission:Object.freeze({min_seam:.50,max_residue:.45,min_combined:.58,combined:'.72*surfaceScore+.28*structural',chain:'enumerateAdmitScoreBlendV1_filters_unchanged'}),
  structural:'frozen_enhanced_buildBlendVariants_without_alignment',comparator:'combined desc, seam_quality desc, name asc',legacy_variants_retained:true,
  recipe_status:Object.freeze({whole_plus_fragment:'nqr2_whole_plus_syllable',syllable_splice:'nqr2_syllable_splice'}),
                                                                                                                      
  role_recipes:Object.freeze({overlap_fusion:Object.freeze(['overlap_syl_whole_suffix','overlap_syl_part_whole']),destructive_splice:Object.freeze(['prefix_whole_suffix','prefix_part_whole','prefix_syl'])}),
  stress_rule:'primary_stress_kept_in_every_supported_retained_pronunciation',stress_ambiguous_reason:'stress_ambiguous',short_fragment_max_letters:3,
  lineage_persistence:'nqr2_new_formation and nqr2_* evidence live on the variant object only; persisted rows carry NQR-2 status only through formationEvidence.legacy_recipe_status (nqr2_whole_plus_syllable / nqr2_syllable_splice), written by the frozen generator into the R35-named column r35_alignment_recipe_status',
  cap_binding_disclosure:'max_new_per_ordered_pair is applied after admission; diagnostics.capped and formationStatsNqr2 report whether it ever binds'});
const V=/[aeiouy]/;
const key=x=>normalizeName(String(x||''));
const cmpVariant=(x,y)=>Number(y.combined)-Number(x.combined)||Number(y.seam_quality)-Number(x.seam_quality)||String(x.name).localeCompare(String(y.name));
                                                                                                                           
export function boundaryQualityNqr2(w,cut){if(cut<1||cut>=w.length)return 0;const l=V.test(w[cut-1]),r=V.test(w[cut]);if(l!==r)return .92;if(!l&&!r){const tail=(w.slice(0,cut).match(/[^aeiouy]+$/)||[''])[0],head=(w.slice(cut).match(/^[^aeiouy]+/)||[''])[0];return tail.length<=2&&head.length<=2?.76:.44;}return .56;}
function sourceSyllables(word,cmu){const p=cmu?.byWord?.get(key(word))?.[0];return p?.length?estimatePhoneSyllables(p):estimateSyllables(word);}

                                                                                                                            
export function structuralRowNqr2(a,b,{name,aChars,bChars,cutA,cutB,recipe,prefixSource,prefixFragment,suffixSource,suffixFragment,anchor=a,cmu=null,recipeStatus=NQR2_FORMATION_POLICY.recipe_status.whole_plus_fragment}){
  const aSyl=sourceSyllables(a,cmu),bSyl=sourceSyllables(b,cmu),targetSyl=Math.max(1,Math.min(3,Math.round((aSyl+bSyl)/2)));
  const anchorChars=anchor===a?aChars:anchor===b?bChars:Math.min(aChars,bChars),balance=1-Math.abs(aChars-bChars)/Math.max(1,aChars+bChars),anchorCoverage=anchor?Math.min(1,anchorChars/anchor.length):balance,candSyl=estimateSyllables(name),syllableFit=clamp(1-Math.abs(candSyl-targetSyl)/Math.max(2,targetSyl+1)),cutFit=(boundaryQualityNqr2(a,cutA)+boundaryQualityNqr2(b,cutB))/2,phonologyEvidence=((cmu?.byWord?.has(a)?1:0)+(cmu?.byWord?.has(b)?1:0))/2;
  const seamQuality=orthographicSeamQualityV1(prefixFragment,suffixFragment),fragment=blendFragmentEvidenceV1(prefixSource,suffixSource,prefixFragment,suffixFragment),structural=clamp(.18*balance+.20*anchorCoverage+.12*cutFit+.24*seamQuality+.14*fragment.fragment_integrity+.08*syllableFit+.04*phonologyEvidence);
  return {name,a_chars:aChars,b_chars:bChars,balance,anchor_coverage:anchorCoverage,cut_fit:cutFit,legacy_cut_fit:cutFit,seam_quality:seamQuality,fragment_integrity:fragment.fragment_integrity,residue_risk:fragment.residue_risk,residue_reasons:fragment.residue_reasons,source_a_coverage:aChars/a.length,source_b_coverage:bChars/b.length,syllable_fit:syllableFit,legacy_syllable_fit:syllableFit,phonology_evidence:phonologyEvidence,legacy_phonology_evidence:phonologyEvidence,structural_score:structural,legacy_structural_score:structural,recipe,legacy_recipe_status:recipeStatus,alignment_supported:false,alignment_hypotheses:[],aligned_phone_overlap:0,seam_letter_collapsed:false};
}

                                                                                                                                       
                                                                                                                                    
                                   
const CLIP_CACHE=new Map();
export function syllableClipsNqr2(word,cmu,alignmentPolicy){
  word=key(word);const ck=`${alignmentPolicy?.mapping_sha256||'none'}|${word}`;if(cmu&&alignmentPolicy&&CLIP_CACHE.has(ck))return CLIP_CACHE.get(ck);
  const out=(reason,extra={})=>({word,clippable:false,reason,heads:[],tails:[],...extra});
  if(!cmu||!alignmentPolicy)return out('no_alignment_policy');
  const prons=[...new Map((cmu.byWord?.get(word)||[]).map(p=>[p.join(' '),p])).values()];let r;
  if(!prons.length)r=out('no_cmu_pronunciation');
  else{
    const minSyl=Math.min(...prons.map(p=>estimatePhoneSyllables(p)));
    if(minSyl<2)r=out('monosyllable',{min_syllables:minSyl});
    else{
      const al=alignSourceWordV1(word,cmu,{policy:alignmentPolicy});
      if(!al.supported)r=out('alignment_unsupported',{min_syllables:minSyl});
      else{
        const heads=new Map(),tails=new Map(),ambiguous=new Map();
                                                                                                                                       
                                                                                                                                        
                                                                                                  
        const supportedProns=(al.pronunciations||[]).filter(p=>p.supported),stressIv=supportedProns.map(p=>Number(p.primary_stress_phone_index)>=0?(p.primary_stress_letter_intervals||[]):[]);
        const allKeep=(side,L)=>stressIv.length>0&&stressIv.every(iv=>iv.length>0&&(side==='head'?iv.every(x=>x[1]<=L):iv.every(x=>x[0]>=L)));
        for(const c of supportedInternalCutsV1(al)){
          if(!c.syllable_corroborated)continue;const L=c.letter_boundary,ps=Number(c.primary_stress_phone_index),iv=c.primary_stress_letter_intervals||[];if(!(ps>=0)||!iv.length)continue;
          const head=word.slice(0,L),tail=word.slice(L),ev={cut:L,phone_boundary:c.phone_boundary,pronunciation_id:c.pronunciation_id,syllable_corroborated:true,stress_retained:true,stress_retained_all_pronunciations:true,supported_pronunciations:supportedProns.length};
          if(ps<c.phone_boundary&&iv.every(x=>x[1]<=L)&&head.length>=NQR2_FORMATION_POLICY.min_fragment_letters&&V.test(head)&&!heads.has(L)){if(allKeep('head',L))heads.set(L,{...ev,side:'head',fragment:head});else ambiguous.set(`head:${L}`,{side:'head',cut:L,fragment:head,pronunciation_id:c.pronunciation_id});}
          if(ps>=c.phone_boundary&&iv.every(x=>x[0]>=L)&&tail.length>=NQR2_FORMATION_POLICY.min_fragment_letters&&V.test(tail)&&!tails.has(L)){if(allKeep('tail',L))tails.set(L,{...ev,side:'tail',fragment:tail});else ambiguous.set(`tail:${L}`,{side:'tail',cut:L,fragment:tail,pronunciation_id:c.pronunciation_id});}
        }
        for(const k of ambiguous.keys()){const [side,L]=k.split(':');if((side==='head'?heads:tails).has(Number(L)))ambiguous.delete(k);}
        const hs=[...heads.values()].sort((x,y)=>x.cut-y.cut),ts=[...tails.values()].sort((x,y)=>x.cut-y.cut),amb=[...ambiguous.values()].sort((x,y)=>x.side.localeCompare(y.side)||x.cut-y.cut),n=hs.length+ts.length;
        r={word,clippable:n>0,reason:n?'':amb.length?NQR2_FORMATION_POLICY.stress_ambiguous_reason:'no_stress_keeping_syllable_cut',min_syllables:minSyl,supported_pronunciations:supportedProns.length,heads:hs,tails:ts,stress_ambiguous_fragments:amb};
      }
    }
  }
  if(CLIP_CACHE.size>50000)CLIP_CACHE.clear();CLIP_CACHE.set(ck,r);return r;
}

                                                                                                                                     
                                                                                                                                      
                                                                                                
                                                                                                                         
                                                                                                                                         
                                                                                               
                                                                                                                          
export function productiveCandidatesNqr2(a,b,{anchor=a,minLength=5,maxLength=10,cmu=null,alignmentPolicy=null,role='any'}={}){
  a=key(a);b=key(b);anchor=key(anchor);if(!/^[a-z]{3,}$/.test(a)||!/^[a-z]{3,}$/.test(b)||a===b)return [];
  const out=new Map(),wantB=role==='any'||role==='overlap_fusion',wantH=role==='any'||role==='destructive_splice',clips={a:syllableClipsNqr2(a,cmu,alignmentPolicy),b:syllableClipsNqr2(b,cmu,alignmentPolicy)},src={a,b};
  const minAnchor=anchor?Math.min(anchor.length,anchor.length<=5?3:Math.max(3,Math.ceil(anchor.length*.42))):0;
                                                                                                                      
  const add=({name,pSrc,pf,sSrc,sf,cutP,cutS,recipe,status,evidence})=>{
    name=key(name);if(!/^[a-z]+$/.test(name)||name.length<minLength||name.length>maxLength||name===a||name===b)return;
    const aIsPrefix=pSrc===a,aChars=aIsPrefix?pf.length:sf.length,bChars=aIsPrefix?sf.length:pf.length,anchorChars=anchor===a?aChars:anchor===b?bChars:Math.min(aChars,bChars);if(anchor&&anchorChars<minAnchor)return;
    if(Math.min(levenshtein(name,a,2),levenshtein(name,b,2))<=1)return;
    const cutA=aIsPrefix?cutP:cutS,cutB=aIsPrefix?cutS:cutP,row=structuralRowNqr2(a,b,{name,aChars,bChars,cutA,cutB,recipe,prefixSource:pSrc,prefixFragment:pf,suffixSource:sSrc,suffixFragment:sf,anchor,cmu,recipeStatus:status});
    const full={...row,nqr2_new_formation:true,nqr2_policy_id:NQR2_FORMATION_POLICY.id,...evidence},prev=out.get(name);if(!prev||full.structural_score>prev.structural_score)out.set(name,full);
  };
  const WP=NQR2_FORMATION_POLICY.recipe_status.whole_plus_fragment,SS=NQR2_FORMATION_POLICY.recipe_status.syllable_splice;
  for(const [w,o] of [['a','b'],['b','a']]){
    const whole=src[w],other=src[o],ev=f=>({nqr2_whole_source:whole,nqr2_clipped_source:other,nqr2_fragments:[{source:other,side:f.side,fragment:f.fragment,cut:f.cut,phone_boundary:f.phone_boundary,pronunciation_id:f.pronunciation_id,syllable_corroborated:true,stress_retained:true}]});
    for(const t of clips[o].tails){
      const T=t.fragment;if(whole.includes(T))continue;
      if(wantB){
                                                                                                                                
        for(let k=Math.min(NQR2_FORMATION_POLICY.max_overlap_letters,whole.length-1,T.length-2);k>=1;k--)if(whole.slice(-k)===T.slice(0,k))add({name:whole+T.slice(k),pSrc:whole,pf:whole,sSrc:other,sf:T.slice(k),cutP:whole.length,cutS:t.cut+k,recipe:`overlap_syl_whole_${w}_suffix_${t.cut}_${k}`,status:WP,evidence:ev(t)});
      }
      if(wantH)add({name:whole+T,pSrc:whole,pf:whole,sSrc:other,sf:T,cutP:whole.length,cutS:t.cut,recipe:`prefix_whole_${w}_suffix_${t.cut}`,status:WP,evidence:ev(t)});
    }
    for(const h of clips[o].heads){
      const H=h.fragment;if(whole.includes(H))continue;
      if(wantB){
                                                                            
        for(let k=Math.min(NQR2_FORMATION_POLICY.max_overlap_letters,whole.length-2,H.length-1);k>=1;k--)if(H.slice(-k)===whole.slice(0,k))add({name:H+whole.slice(k),pSrc:other,pf:H,sSrc:whole,sf:whole.slice(k),cutP:h.cut,cutS:k,recipe:`overlap_syl_part_${h.cut}_whole_${w}_${k}`,status:WP,evidence:ev(h)});
      }
      if(wantH)add({name:H+whole,pSrc:other,pf:H,sSrc:whole,sf:whole,cutP:h.cut,cutS:0,recipe:`prefix_part_${h.cut}_whole_${w}`,status:WP,evidence:ev(h)});
    }
  }
  if(wantH)for(const [p,s] of [['a','b'],['b','a']])for(const h of clips[p].heads)for(const t of clips[s].tails){
    add({name:h.fragment+t.fragment,pSrc:src[p],pf:h.fragment,sSrc:src[s],sf:t.fragment,cutP:h.cut,cutS:t.cut,recipe:`prefix_syl_${p}_${h.cut}_suffix_${s}_${t.cut}`,status:SS,
      evidence:{nqr2_whole_source:'',nqr2_clipped_source:`${src[p]}|${src[s]}`,nqr2_fragments:[h,t].map((f,i)=>({source:i?src[s]:src[p],side:f.side,fragment:f.fragment,cut:f.cut,phone_boundary:f.phone_boundary,pronunciation_id:f.pronunciation_id,syllable_corroborated:true,stress_retained:true}))}});
  }
  return [...out.values()].filter(x=>role==='any'||blendVariantRoleV1(x.recipe)===role).sort((x,y)=>y.structural_score-x.structural_score||y.seam_quality-x.seam_quality||x.name.localeCompare(y.name));
}

                                                                                                                   
export function admitScoreVariantsNqr2(variants,a,b,{knownLexical=()=>false,safeSurface=()=>true,generatedAdmission=()=>true,surfaceScore=()=>0,minSeam=.50,maxResidue=.45,minCombined=.58}={}){
  a=key(a);b=key(b);
  return variants.filter(x=>Number(x.seam_quality)>=minSeam&&Number(x.residue_risk)<=maxResidue).filter(x=>!knownLexical(x.name)).filter(x=>safeSurface(x.name,'splice')).filter(x=>generatedAdmission(x.name,'splice',{components:[a,b],formationQuality:x.structural_score})).map(x=>({...x,combined:.72*Number(surfaceScore(x.name,'splice',{components:[a,b],formationQuality:x.structural_score})||0)+.28*Number(x.structural_score||0)})).filter(x=>x.combined>=minCombined).sort((x,y)=>y.combined-x.combined||Number(y.seam_quality)-Number(x.seam_quality)||x.name.localeCompare(y.name));
}

                                                                                                                                   
                                                                                                
export function selectNewFormsNqr2(admitted,{maxNew=NQR2_FORMATION_POLICY.max_new_per_ordered_pair}={}){
  const kept=[],near_duplicate_of_new=[],capped=[];
  for(const x of [...(admitted||[])].sort(cmpVariant)){const near=kept.find(k=>levenshtein(x.name,k.name,2)<=1);if(near){near_duplicate_of_new.push(`${x.name}~${near.name}`);continue;}if(kept.length>=maxNew){capped.push(x.name);continue;}kept.push(x);}
  return {kept,near_duplicate_of_new,capped};
}

                                                                                                                                
export const NQR2_FORMATION_CLASSES=Object.freeze(['head_plus_whole','whole_plus_tail','syllable_splice','head_plus_whole_seam_overlap','whole_plus_tail_seam_overlap','other']);
export function formationClassNqr2(recipe){const r=String(recipe||'');return /^prefix_part_\d+_whole_[ab]$/.test(r)?'head_plus_whole':/^prefix_whole_[ab]_suffix_\d+$/.test(r)?'whole_plus_tail':/^prefix_syl_/.test(r)?'syllable_splice':/^overlap_syl_part_/.test(r)?'head_plus_whole_seam_overlap':/^overlap_syl_whole_/.test(r)?'whole_plus_tail_seam_overlap':'other';}
                                                                                                                                   
export function shortestClippedFragmentNqr2(x){const ls=(x?.nqr2_fragments||[]).map(f=>String(f.fragment||'').length).filter(n=>n>0);return ls.length?Math.min(...ls):null;}
function classTally(xs){const out=Object.fromEntries(NQR2_FORMATION_CLASSES.map(c=>[c,0]));for(const x of xs)out[formationClassNqr2(x.recipe)]++;return out;}

                                                                                                                           
                                                                                                                                   
                                                                                                                
export function productiveBlendReportNqr2(legacy,a,b,{role='any',formationOptions={},knownLexical,safeSurface,generatedAdmission,surfaceScore,alignmentPolicy=null}={}){
  legacy=Array.isArray(legacy)?legacy:[];const ka=key(a),kb=key(b),diagnostics={policy_id:NQR2_FORMATION_POLICY.id,pair:`${ka}|${kb}`,role,alignment_policy:Boolean(alignmentPolicy),clips:{},raw:0,within_edit1_of_legacy:[],admission_rejected:0,admitted:0,near_duplicate_of_new:[],capped:[],added:0,legacy:legacy.length,raw_by_class:classTally([]),added_by_class:classTally([]),added_short_fragment:0,cap_binding:false};
  const merged=added=>[...legacy,...added].sort(cmpVariant);
  if(!ka||!kb||ka===kb||!alignmentPolicy||!formationOptions.cmu)return {variants:merged([]),added:[],diagnostics:{...diagnostics,inert_reason:!alignmentPolicy?'no_alignment_policy':!formationOptions.cmu?'no_cmu':'invalid_pair'}};
  const cmu=formationOptions.cmu,anchor=formationOptions.anchor??a,minLength=formationOptions.minLength??5,maxLength=formationOptions.maxLength??10;
  for(const w of [ka,kb]){const c=syllableClipsNqr2(w,cmu,alignmentPolicy);diagnostics.clips[w]={clippable:c.clippable,reason:c.reason,heads:c.heads.map(x=>x.fragment),tails:c.tails.map(x=>x.fragment),stress_ambiguous:(c.stress_ambiguous_fragments||[]).map(x=>`${x.side}:${x.fragment}`)};}
                                                                                                                        
  const legacySurfaces=[...new Set([...blendVariantsV3(ka,kb,formationOptions).map(x=>x.name),...legacy.map(x=>key(x.name))])];
  const raw=productiveCandidatesNqr2(ka,kb,{anchor,minLength,maxLength,cmu,alignmentPolicy,role});diagnostics.raw=raw.length;diagnostics.raw_by_class=classTally(raw);
  const fresh=raw.filter(x=>{const near=legacySurfaces.find(l=>levenshtein(x.name,l,2)<=1);if(near!==undefined){diagnostics.within_edit1_of_legacy.push(`${x.name}~${near}`);return false;}return true;});
  const admitted=admitScoreVariantsNqr2(fresh,ka,kb,{knownLexical,safeSurface,generatedAdmission,surfaceScore});diagnostics.admitted=admitted.length;diagnostics.admission_rejected=fresh.length-admitted.length;
  const sel=selectNewFormsNqr2(admitted);diagnostics.near_duplicate_of_new=sel.near_duplicate_of_new;diagnostics.capped=sel.capped;
  diagnostics.added=sel.kept.length;diagnostics.added_by_class=classTally(sel.kept);diagnostics.cap_binding=sel.capped.length>0;
  diagnostics.added_short_fragment=sel.kept.filter(x=>{const n=shortestClippedFragmentNqr2(x);return n!==null&&n<=NQR2_FORMATION_POLICY.short_fragment_max_letters;}).length;
  return {variants:merged(sel.kept),added:sel.kept,diagnostics};
}

                                                                                                                                   
                                                                                                                                  
                                                                                                                                    
export function formationStatsNqr2(reports){
  const st={policy_id:NQR2_FORMATION_POLICY.id,reports:0,reports_with_new:0,raw_total:0,raw_max:0,added_total:0,added_max:0,admitted_total:0,admission_rejected_total:0,within_edit1_of_legacy_total:0,near_duplicate_of_new_total:0,capped_total:0,cap_binding_reports:0,max_new_per_ordered_pair:NQR2_FORMATION_POLICY.max_new_per_ordered_pair,
    raw_by_class:classTally([]),added_by_class:classTally([]),added_short_fragment:0,added_short_fragment_share:0,short_fragment_max_letters:NQR2_FORMATION_POLICY.short_fragment_max_letters,added_by_shortest_fragment_letters:{},stress_ambiguous_words:[],lineage_persistence:NQR2_FORMATION_POLICY.lineage_persistence};
  const amb=new Set();
  for(const r of reports||[]){
    const d=r?.diagnostics||{},added=Array.isArray(r?.added)?r.added:[];st.reports++;if(added.length)st.reports_with_new++;
    st.raw_total+=Number(d.raw||0);st.raw_max=Math.max(st.raw_max,Number(d.raw||0));st.added_total+=added.length;st.added_max=Math.max(st.added_max,added.length);st.admitted_total+=Number(d.admitted||0);st.admission_rejected_total+=Number(d.admission_rejected||0);
    st.within_edit1_of_legacy_total+=(d.within_edit1_of_legacy||[]).length;st.near_duplicate_of_new_total+=(d.near_duplicate_of_new||[]).length;st.capped_total+=(d.capped||[]).length;if((d.capped||[]).length)st.cap_binding_reports++;
    for(const c of NQR2_FORMATION_CLASSES)st.raw_by_class[c]+=Number(d.raw_by_class?.[c]||0);
    for(const x of added){st.added_by_class[formationClassNqr2(x.recipe)]++;const n=shortestClippedFragmentNqr2(x);if(n!==null){st.added_by_shortest_fragment_letters[n]=(st.added_by_shortest_fragment_letters[n]||0)+1;if(n<=st.short_fragment_max_letters)st.added_short_fragment++;}}
    for(const [w,c] of Object.entries(d.clips||{}))if(c?.reason===NQR2_FORMATION_POLICY.stress_ambiguous_reason)amb.add(w);
  }
  st.added_short_fragment_share=st.added_total?Number((st.added_short_fragment/st.added_total).toFixed(6)):0;st.stress_ambiguous_words=[...amb].sort();
  st.added_class_share=Object.fromEntries(Object.entries(st.added_by_class).map(([k,v])=>[k,st.added_total?Number((v/st.added_total).toFixed(6)):0]));
  return st;
}

                                                                                                                                   
                                                                                                                                  
                                                                                                                                 
                                                                                         
export function productiveBlendEnumerationNqr2(legacy,a,b,opts={}){return productiveBlendReportNqr2(legacy,a,b,opts).variants;}

                                                                                                                                   
                                                                                                                                      
                                                                                                                                     
                                                                                                                                      
                                                                                                                                     
                                                                                                                                     
                                                                                                   
export const NQR2_WHOLE_COMPOUND_METHODS=Object.freeze(['C_closed_compound','C_root_plus_generic_compound','F_closed_compound','F_descriptive_phrase','J_two_word_phrase','J_alliterative_pair']);
const COMPOUND_TOPOLOGIES=new Set(['closed_compound','multiword_phrase']);
                                                                                                                                   
                                                                                                                              
                                                                                                                                 
                                                                                                                           
                                                                                                                                
export const NQR2_STEM_SUFFIXES=Object.freeze(['s','es','er','ers','ing','ed','ly','ness','ion','ery','ry']);
const VOWEL_SUFFIX=x=>/^[aeiouy]/.test(x);
function stemVariantsNqr2(s){
  const out=new Set();
  for(const suf of NQR2_STEM_SUFFIXES){
    out.add(s+suf);
    if(VOWEL_SUFFIX(suf)&&/e$/.test(s)&&s.length>=4)out.add(s.slice(0,-1)+suf);
    if(VOWEL_SUFFIX(suf)&&/[^aeiou][aeiou][bdfgklmnprtvz]$/.test(s))out.add(s+s.at(-1)+suf);
    if(/[^aeiou]y$/.test(s)&&suf!=='ing'&&suf!=='s')out.add(s.slice(0,-1)+'i'+suf);
  }
  return out;
}
export function stemRestatementNqr2(x,y){x=key(x).replace(/[^a-z]/g,'');y=key(y).replace(/[^a-z]/g,'');if(!x||!y)return false;if(x===y)return true;const [s,l]=x.length<=y.length?[x,y]:[y,x];if(s.length<3)return false;return stemVariantsNqr2(s).has(l);}
export function wholeCompoundDisciplineNqr2(rows,{derivationallyRelated=null,lexicallyRestated=null}={}){
  const kept=[],removed=[],pairs=new Map();
  for(const r of rows||[]){
    const method=String(r.generation_method||''),topology=String(r.surface_topology||''),parts=String(r.formation_components||'').split('|').map(key).filter(Boolean);
    if(String(r.candidate_type||'')!=='compound'||!(NQR2_WHOLE_COMPOUND_METHODS.includes(method)||COMPOUND_TOPOLOGIES.has(topology))||parts.length!==2){kept.push(r);continue;}
    const base={name:r.name,island:r.island,method,topology,components:parts.join('|')};
    if(stemRestatementNqr2(parts[0],parts[1])){removed.push({...base,reason:'stem_restatement'});continue;}
    if(typeof derivationallyRelated==='function'&&derivationallyRelated(parts[0],parts[1])){removed.push({...base,reason:'derivational_restatement'});continue;}
                                                                                                                                   
                                                                                                                
                                                                                                                                
                                                                                                                                      
    if(typeof lexicallyRestated==='function'&&lexicallyRestated(parts[0],parts[1])){removed.push({...base,reason:'lexical_restatement_synonym_or_hypernym'});continue;}
    const k=[...parts].sort().join('|'),prev=pairs.get(k);
    if(prev){removed.push({...base,reason:prev.topology===topology?'unordered_pair_twin':'cross_topology_twin',twin_of:prev.name});continue;}
    pairs.set(k,{name:r.name,topology});kept.push(r);
  }
  return {rows:kept,removed};
}

                                                                                                                                   
                                                                                                                                 
                                                                                                                                   
                                                                                                                          
const DERIV_CACHE=new Map();
export function loadDerivationFamilyNqr2(engineRoot){
  const root=path.resolve(engineRoot);if(DERIV_CACHE.has(root))return DERIV_CACHE.get(root);
  const dir=path.join(root,'data','generic','oewn'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'OEWN_2025_GRAPH_V1.manifest.json'),'utf8'));
  const read=name=>{const p=path.join(dir,name),buf=fs.readFileSync(p),want=manifest.outputs?.[name]?.sha256,got=crypto.createHash('sha256').update(buf).digest('hex');if(!want||want!==got)throw new Error(`NQR2 derivation family: ${name} sha256 ${got} does not match manifest ${want}`);return zlib.gunzipSync(buf).toString('utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l));};
  const lemmaOf=new Map();for(const r of read('OEWN_2025_LEMMA_SENSES_V1.jsonl.gz'))for(const s of r.senses||[])lemmaOf.set(String(s.id),String(r.lemma||'').toLowerCase());
  const adj=new Map(),link=(x,y)=>{if(!/^[a-z]+$/.test(x)||!/^[a-z]+$/.test(y)||x===y)return;for(const [u,v] of [[x,y],[y,x]]){if(!adj.has(u))adj.set(u,new Set());adj.get(u).add(v);}};
  for(const r of read('OEWN_2025_SENSE_RELATIONS_V1.jsonl.gz')){const x=String(r.lemma||lemmaOf.get(String(r.id))||'').toLowerCase();for(const rel of r.relations||[])if(rel?.[0]==='derivation'||rel?.[0]==='participle')link(x,lemmaOf.get(String(rel[1]))||'');}
  let links=0;for(const s of adj.values())links+=s.size;
  const related=(x,y)=>{x=key(x);y=key(y);if(!x||!y||x===y)return false;const ax=adj.get(x),ay=adj.get(y);if(!ax||!ay)return false;if(ax.has(y))return true;for(const z of ax)if(ay.has(z))return true;return false;};
                                                                                                                                 
                                                                                                                                       
                                                                                                                                   
                                                                                                                                     
                                                                                                                
  const synOf=new Map();for(const r of read('OEWN_2025_LEMMA_SENSES_V1.jsonl.gz')){const l=String(r.lemma||'').toLowerCase();if(!/^[a-z]+$/.test(l))continue;for(const s of r.senses||[]){if(String(s.pos||'')!=='n')continue;if(!synOf.has(l))synOf.set(l,new Set());synOf.get(l).add(String(s.synset));}}
  const hyper=new Map(),synInfo=new Map();for(const r of read('OEWN_2025_SYNSETS_V1.jsonl.gz')){if(String(r.pos||'')!=='n')continue;const id=String(r.id),hs=(r.relations||[]).filter(x=>x?.[0]==='hypernym'||x?.[0]==='instance_hypernym').map(x=>String(x[1]));if(hs.length)hyper.set(id,new Set(hs));synInfo.set(id,{members:(r.members||[]).map(m=>String(m).toLowerCase()),definition:String(r.definition||'').toLowerCase()});}
  const compoundForms=(x,y)=>[x+y,y+x,`${x} ${y}`,`${y} ${x}`,`${x}-${y}`,`${y}-${x}`];
  const namesCompound=(id,forms)=>{const s=synInfo.get(id);if(!s)return false;if(s.members.some(m=>forms.includes(m)))return true;return forms.some(f=>{let i=s.definition.indexOf(f);while(i>=0){if(i===0||!/[a-z]/.test(s.definition[i-1]))return true;i=s.definition.indexOf(f,i+1);}return false;});};
  const restatementLinks=(x,y,{all=false}={})=>{x=key(x);y=key(y);const links=[];if(!x||!y||x===y)return links;const sx=synOf.get(x),sy=synOf.get(y);if(!sx||!sy)return links;const forms=compoundForms(x,y),ok=id=>!namesCompound(id,forms);
    const push=l=>{links.push(l);return !all;};
    for(const a of sx){if(sy.has(a)&&ok(a)&&push({relation:'same_synset',x_synset:a,y_synset:a}))return links;const ha=hyper.get(a);if(ha&&ok(a))for(const b of sy)if(ha.has(b)&&ok(b)&&push({relation:'x_hyponym_of_y',x_synset:a,y_synset:b}))return links;}
    for(const b of sy){const hb=hyper.get(b);if(hb&&ok(b))for(const a of sx)if(hb.has(a)&&ok(a)&&push({relation:'y_hyponym_of_x',x_synset:a,y_synset:b}))return links;}
    return links;};
  const restated=(x,y)=>restatementLinks(x,y).length>0;
  const fam={related,restated,restatementLinks:(x,y)=>restatementLinks(x,y,{all:true}),stats:{lemmas:adj.size,directed_links:links,relation_types:['derivation','participle'],depth:2,restatement_lemmas:synOf.size,restatement_pos:'n',restatement_relations:['same_synset','hypernym','instance_hypernym'],restatement_depth:1,restatement_ignores:'synsets naming the compound x+y, y+x, x y, y x, x-y, y-x as a member or in the definition'}};DERIV_CACHE.set(root,fam);return fam;
}
