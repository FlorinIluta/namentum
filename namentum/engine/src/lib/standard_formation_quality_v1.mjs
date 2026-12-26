import {normalizeName,clamp,levenshtein} from './text.mjs';
import {estimateSyllables,consonantSkeleton} from './phonetics.mjs';
import {estimatePhoneSyllables,isVowelPhone,stripStress} from './cmudict.mjs';
import {alignSourceWordV1,supportedInternalCutsV1} from './standard_source_alignment_v1.mjs';

const V=/[aeiouy]/;
const key=x=>normalizeName(String(x||''));
const title=w=>{w=String(w||'');return w?`${w[0].toUpperCase()}${w.slice(1)}`:'';};
function boundaryCuts(w){
  const out=[];for(let i=2;i<=w.length-2;i++){const l=V.test(w[i-1]),r=V.test(w[i]);if(l!==r)out.push(i);}return out.length?out:[Math.max(2,Math.floor(w.length/2))];
}
function boundaryQuality(w,cut){
  if(cut<1||cut>=w.length)return 0;const l=V.test(w[cut-1]),r=V.test(w[cut]);
  if(l!==r)return .92;
  if(!l&&!r){const tail=(w.slice(0,cut).match(/[^aeiouy]+$/)||[''])[0],head=(w.slice(cut).match(/^[^aeiouy]+/)||[''])[0];return tail.length<=2&&head.length<=2?.76:.44;}
  return .56;
}
function sourceSyllables(word,cmu){const p=cmu?.byWord?.get(key(word))?.[0];return p?.length?estimatePhoneSyllables(p):estimateSyllables(word);}

const R35_ALIGNMENT_CACHE=new Map();
function sourceAlignmentV1(word,cmu,alignmentPolicy,morphologyBoundaries=[]){
  if(!cmu||!alignmentPolicy)return null;word=key(word);const mk=(morphologyBoundaries||[]).map(Number).sort((a,b)=>a-b).join(','),cacheKey=`${alignmentPolicy.mapping_sha256}|${word}|${mk}`;if(R35_ALIGNMENT_CACHE.has(cacheKey))return R35_ALIGNMENT_CACHE.get(cacheKey);const a=alignSourceWordV1(word,cmu,{policy:alignmentPolicy,morphologyBoundaries});R35_ALIGNMENT_CACHE.set(cacheKey,a);return a;
}
function cleanAlignedPhoneJoin(left=[],right=[]){const out=[...left];for(const raw of right){const p=stripStress(raw),last=out.length?stripStress(out.at(-1)):'';if(last&&last===p&&!isVowelPhone(raw)){continue;}out.push(raw);}return out;}
function retainedStressForCut(cut,side='prefix'){
  const xs=cut?.primary_stress_letter_intervals||[];if(!xs.length)return false;return side==='prefix'?xs.every(x=>x[1]<=cut.letter_boundary):xs.every(x=>x[0]>=cut.letter_boundary);
}
function cutBonus(c){return c?.syllable_corroborated||c?.morphology_corroborated?1:.5;}
function phoneOverlapAtCuts(aCut,bCut,max=3){const A=(aCut?.phones||[]).slice(0,aCut.phone_boundary).map(stripStress),B=(bCut?.phones||[]).slice(bCut.phone_boundary).map(stripStress);for(let n=Math.min(max,A.length,B.length);n>=1;n--)if(A.slice(-n).join(' ')===B.slice(0,n).join(' '))return n;return 0;}
function alignedJoinEvidenceV1(prefixSource,suffixSource,prefixCut,suffixCut,{cmu,alignmentPolicy,anchor,targetSyl,morphologyBoundariesByWord={}}={}){
  if(!alignmentPolicy||!cmu)return null;const pa=sourceAlignmentV1(prefixSource,cmu,alignmentPolicy,morphologyBoundariesByWord[prefixSource]||[]),sa=sourceAlignmentV1(suffixSource,cmu,alignmentPolicy,morphologyBoundariesByWord[suffixSource]||[]);if(!pa?.supported||!sa?.supported)return null;
  const pcs=supportedInternalCutsV1(pa).filter(c=>c.letter_boundary===prefixCut),scs=supportedInternalCutsV1(sa).filter(c=>c.letter_boundary===suffixCut);if(!pcs.length||!scs.length)return null;const hypotheses=[];
  for(const pc of pcs)for(const sc of scs){const joined=cleanAlignedPhoneJoin((pc.phones||[]).slice(0,pc.phone_boundary),(sc.phones||[]).slice(sc.phone_boundary));if(!joined.some(isVowelPhone))continue;const cutFit=(cutBonus(pc)+cutBonus(sc))/2,phoneSyl=estimatePhoneSyllables(joined),syllableFit=clamp(1-Math.abs(phoneSyl-targetSyl)/Math.max(2,targetSyl+1)),prefixStress=retainedStressForCut(pc,'prefix'),suffixStress=retainedStressForCut(sc,'suffix'),anchorStress=anchor===prefixSource?prefixStress:anchor===suffixSource?suffixStress:false,otherStress=anchor===prefixSource?suffixStress:anchor===suffixSource?prefixStress:(prefixStress||suffixStress),stressCue=anchorStress?1:otherStress?.5:0;hypotheses.push({prefix_pronunciation_id:pc.pronunciation_id,suffix_pronunciation_id:sc.pronunciation_id,prefix_phone_boundary:pc.phone_boundary,suffix_phone_boundary:sc.phone_boundary,cut_fit:cutFit,phone_syllable_fit:syllableFit,retained_stress_cue:stressCue,phone_overlap:phoneOverlapAtCuts(pc,sc),joined_phones:joined.join(' '),prefix_boundary_evidence:pc.boundary_evidence,suffix_boundary_evidence:sc.boundary_evidence});}
  if(!hypotheses.length)return null;return {cut_fit:Math.min(...hypotheses.map(x=>x.cut_fit)),phone_syllable_fit:Math.min(...hypotheses.map(x=>x.phone_syllable_fit)),retained_stress_cue:Math.min(...hypotheses.map(x=>x.retained_stress_cue)),phone_overlap:Math.max(...hypotheses.map(x=>x.phone_overlap)),hypotheses};
}
function distinctSupportedBoundaries(alignment){const by=new Map();for(const c of supportedInternalCutsV1(alignment||{})){const p=by.get(c.letter_boundary),score=(c.syllable_corroborated?4:0)+(c.morphology_corroborated?3:0)+(retainedStressForCut(c,'prefix')||retainedStressForCut(c,'suffix')?2:0);if(!p||score>p.score)by.set(c.letter_boundary,{cut:c,score});}return [...by.values()].sort((a,b)=>b.score-a.score||a.cut.letter_boundary-b.cut.letter_boundary).map(x=>x.cut);}

   
                                                                                         
                                                                                      
                                                                                        
   
function edgeConsonantRun(fragment,side='start'){
  fragment=key(fragment);if(!fragment)return 0;
  const m=side==='end'?fragment.match(/[^aeiouy]+$/):fragment.match(/^[^aeiouy]+/);
  return m?m[0].length:0;
}

   
                                                                              
                                                                                
                                                                                 
                                                                                  
   
export function orthographicSeamQualityV1(prefixFragment,suffixFragment){
  const left=key(prefixFragment),right=key(suffixFragment);if(!left||!right)return 0;
  const lV=V.test(left.at(-1)),rV=V.test(right[0]);
  if(lV!==rV)return .94;
  if(lV&&rV)return .46;
  const run=edgeConsonantRun(left,'end')+edgeConsonantRun(right,'start');
  if(run>=4)return .22;if(run===3)return .40;if(run===2)return .72;return .62;
}

   
                                                                          
                                                                    
                                                                   
                                                                 
                                                            
                                                                           
   
export function blendFragmentEvidenceV1(prefixSource,suffixSource,prefixFragment,suffixFragment){
  prefixSource=key(prefixSource);suffixSource=key(suffixSource);prefixFragment=key(prefixFragment);suffixFragment=key(suffixFragment);
  const prefixCoverage=prefixSource?prefixFragment.length/prefixSource.length:0,suffixCoverage=suffixSource?suffixFragment.length/suffixSource.length:0;
  let risk=0;const reasons=[];
  if(prefixFragment.length<prefixSource.length){
    const run=edgeConsonantRun(prefixFragment,'end');
    if(run>=3){risk=Math.max(risk,.68);reasons.push('truncated_prefix_heavy_coda');}
    else if(run===2){risk=Math.max(risk,.38);reasons.push('truncated_prefix_cluster_coda');}
    if(prefixSource.length>=7&&prefixFragment.length<=3){risk=Math.max(risk,.52);reasons.push('long_source_tiny_prefix_splinter');}
  }
  if(suffixFragment.length<suffixSource.length){
    const run=edgeConsonantRun(suffixFragment,'start');
    if(run>=3){risk=Math.max(risk,.72);reasons.push('truncated_suffix_heavy_onset');}
    else if(run===2){risk=Math.max(risk,.48);reasons.push('truncated_suffix_cluster_onset');}
    if(suffixSource.length>=7&&suffixFragment.length<=3){risk=Math.max(risk,.52);reasons.push('long_source_tiny_suffix_splinter');}
  }
  const integrity=clamp(1-risk);
  return {prefix_coverage:clamp(prefixCoverage),suffix_coverage:clamp(suffixCoverage),fragment_integrity:integrity,residue_risk:clamp(risk),residue_reasons:reasons.join('|')};
}

function buildBlendVariants(a,b,{cmu=null,anchor=a,minLength=5,maxLength=10,enhanced=false,alignmentPolicy=null,morphologyBoundariesByWord={}}={}){
  a=key(a);b=key(b);anchor=key(anchor);if(!/^[a-z]{3,}$/.test(a)||!/^[a-z]{3,}$/.test(b)||a===b)return [];
  const out=new Map(),aSyl=sourceSyllables(a,cmu),bSyl=sourceSyllables(b,cmu),targetSyl=Math.max(1,Math.min(3,Math.round((aSyl+bSyl)/2)));
  const add=(n,aChars,bChars,cutA,cutB,recipe,prefixSource,prefixFragment,suffixSource,suffixFragment,{legacyRecipeStatus='legacy',alignmentEvidenceOverride=null,seamLetterCollapsed=false}={})=>{
    n=key(n);if(!/^[a-z]+$/.test(n)||n.length<minLength||n.length>maxLength||n===a||n===b)return;
    const anchorChars=anchor===a?aChars:anchor===b?bChars:Math.min(aChars,bChars),minAnchor=anchor?Math.min(anchor.length,anchor.length<=5?3:Math.max(3,Math.ceil(anchor.length*.42))):0;if(anchor&&anchorChars<minAnchor)return;
    if(Math.min(levenshtein(n,a,2),levenshtein(n,b,2))<=1)return;
    const balance=1-Math.abs(aChars-bChars)/Math.max(1,aChars+bChars),anchorCoverage=anchor?Math.min(1,anchorChars/anchor.length):balance,candSyl=estimateSyllables(n),syllableFit=clamp(1-Math.abs(candSyl-targetSyl)/Math.max(2,targetSyl+1)),cutFit=(boundaryQuality(a,cutA)+boundaryQuality(b,cutB))/2,phoneEvidence=(cmu?.byWord?.has(a)?1:0)+(cmu?.byWord?.has(b)?1:0),phonologyEvidence=phoneEvidence/2;
    const seamQuality=orthographicSeamQualityV1(prefixFragment,suffixFragment),fragment=blendFragmentEvidenceV1(prefixSource,suffixSource,prefixFragment,suffixFragment),legacyStructural=enhanced?clamp(.18*balance+.20*anchorCoverage+.12*cutFit+.24*seamQuality+.14*fragment.fragment_integrity+.08*syllableFit+.04*phonologyEvidence):clamp(.28*balance+.28*anchorCoverage+.20*cutFit+.16*syllableFit+.08*phonologyEvidence);
    const prefixCut=prefixFragment.length,suffixCut=Math.max(0,suffixSource.length-suffixFragment.length),aligned=enhanced&&alignmentPolicy?(alignmentEvidenceOverride||alignedJoinEvidenceV1(prefixSource,suffixSource,prefixCut,suffixCut,{cmu,alignmentPolicy,anchor,targetSyl,morphologyBoundariesByWord})):null,effectiveCutFit=aligned?.cut_fit??cutFit,effectiveSyllableFit=aligned?.phone_syllable_fit??syllableFit,effectivePhonology=aligned?.retained_stress_cue??phonologyEvidence;
    const structural=enhanced?clamp(.18*balance+.20*anchorCoverage+.12*effectiveCutFit+.24*seamQuality+.14*fragment.fragment_integrity+.08*effectiveSyllableFit+.04*effectivePhonology):legacyStructural;
    const prev=out.get(n),row={name:n,a_chars:aChars,b_chars:bChars,balance,anchor_coverage:anchorCoverage,cut_fit:effectiveCutFit,legacy_cut_fit:cutFit,seam_quality:seamQuality,fragment_integrity:fragment.fragment_integrity,residue_risk:fragment.residue_risk,residue_reasons:fragment.residue_reasons,source_a_coverage:aChars/a.length,source_b_coverage:bChars/b.length,syllable_fit:effectiveSyllableFit,legacy_syllable_fit:syllableFit,phonology_evidence:effectivePhonology,legacy_phonology_evidence:phonologyEvidence,structural_score:structural,legacy_structural_score:legacyStructural,recipe,legacy_recipe_status:legacyRecipeStatus,alignment_supported:Boolean(aligned),alignment_hypotheses:aligned?.hypotheses||[],aligned_phone_overlap:Number(aligned?.phone_overlap||0),seam_letter_collapsed:seamLetterCollapsed};if(!prev||row.structural_score>prev.structural_score)out.set(n,row);
  };
  for(let overlap=4;overlap>=1;overlap--){
    if(a.slice(-overlap)===b.slice(0,overlap)){
      const pf=a,sf=b.slice(overlap);add(a+sf,a.length,b.length-overlap,a.length,overlap,`overlap_a_b_${overlap}`,a,pf,b,sf);
    }
    if(b.slice(-overlap)===a.slice(0,overlap)){
      const pf=b,sf=a.slice(overlap);add(b+sf,a.length-overlap,b.length,a.length-overlap,b.length,`overlap_b_a_${overlap}`,b,pf,a,sf);
    }
  }
  const ac=boundaryCuts(a).slice(0,6),bc=boundaryCuts(b).slice(-6);
  for(const ca of ac)for(const cb of bc){
    const pA=a.slice(0,ca),sB=b.slice(cb);add(pA+sB,ca,b.length-cb,ca,cb,`prefix_a_${ca}_suffix_b_${cb}`,a,pA,b,sB);
    const pB=b.slice(0,cb),sA=a.slice(ca);add(pB+sA,a.length-ca,cb,ca,cb,`prefix_b_${cb}_suffix_a_${ca}`,b,pB,a,sA);
  }
  if(enhanced&&alignmentPolicy&&cmu){
    const orientations=[[a,b],[b,a]];
    for(const [prefixSource,suffixSource] of orientations){
      const pa=sourceAlignmentV1(prefixSource,cmu,alignmentPolicy,morphologyBoundariesByWord[prefixSource]||[]),sa=sourceAlignmentV1(suffixSource,cmu,alignmentPolicy,morphologyBoundariesByWord[suffixSource]||[]);if(!pa?.supported||!sa?.supported)continue;const pcuts=distinctSupportedBoundaries(pa),scuts=distinctSupportedBoundaries(sa),proposals=[];
      for(const pc of pcuts)for(const sc of scuts){const pf=prefixSource.slice(0,pc.letter_boundary),sf=suffixSource.slice(sc.letter_boundary);if(pf.length<2||sf.length<2)continue;const aligned=alignedJoinEvidenceV1(prefixSource,suffixSource,pc.letter_boundary,sc.letter_boundary,{cmu,alignmentPolicy,anchor,targetSyl,morphologyBoundariesByWord});if(!aligned)continue;const base={prefixSource,suffixSource,prefixCut:pc.letter_boundary,suffixCut:sc.letter_boundary,pf,sf,aligned,priority:(pc.syllable_corroborated?8:0)+(sc.syllable_corroborated?8:0)+(pc.morphology_corroborated?5:0)+(sc.morphology_corroborated?5:0)+4*aligned.retained_stress_cue+2*aligned.phone_overlap+aligned.cut_fit};proposals.push({...base,name:pf+sf,overlap:false});if(pf.at(-1)===sf[0])proposals.push({...base,name:pf+sf.slice(1),overlap:true});}
      proposals.sort((u,v)=>v.priority-u.priority||v.aligned.phone_syllable_fit-u.aligned.phone_syllable_fit||u.name.localeCompare(v.name));let added=0;for(const p of proposals){if(added>=24||out.has(key(p.name)))continue;const aChars=prefixSource===a?p.pf.length:a.length-p.suffixCut,bChars=prefixSource===b?p.pf.length:b.length-p.suffixCut,recipe=`${p.overlap?'aligned_overlap':'aligned_prefix'}_${prefixSource}_${p.prefixCut}_${suffixSource}_${p.suffixCut}${p.overlap?'_collapse1':''}`,before=out.size;add(p.name,aChars,bChars,prefixSource===a?p.prefixCut:p.suffixCut,prefixSource===b?p.prefixCut:p.suffixCut,recipe,prefixSource,p.pf,suffixSource,p.overlap?p.sf.slice(1):p.sf,{legacyRecipeStatus:'aligned_new',alignmentEvidenceOverride:p.aligned,seamLetterCollapsed:p.overlap});if(out.size>before)added++;}
    }
  }
  return [...out.values()].sort((x,y)=>y.structural_score-x.structural_score||y.seam_quality-x.seam_quality||x.name.localeCompare(y.name));
}

export function blendVariantsV2(a,b,opts={}){return buildBlendVariants(a,b,{...opts,enhanced:false});}
export function blendVariantsV3(a,b,opts={}){return buildBlendVariants(a,b,{...opts,enhanced:true});}

                                                                                          
                                                                                            
export function blendVariantRoleV1(recipe=''){
  const r=String(recipe||'');
  if(r.startsWith('overlap_')||r.startsWith('aligned_overlap_'))return 'overlap_fusion';
  if(r.startsWith('prefix_')||r.startsWith('aligned_prefix_'))return 'destructive_splice';
  return 'unknown';
}

export function blendVariantsForRoleV1(a,b,role,opts={}){
  const xs=blendVariantsV3(a,b,opts);
  if(role==='any'||!role)return xs;
  return xs.filter(x=>blendVariantRoleV1(x.recipe)===role);
}

export function closedCompoundVariantsV1(a,b,{preferredOrder='ab',maxLength=14}={}){
  a=key(a);b=key(b);if(!a||!b||a===b)return [];
  const pairs=preferredOrder==='ba'?[[b,a],[a,b]]:[[a,b],[b,a]],out=[];
  for(const [l,r] of pairs){
    let fused=l+r;if(l.at(-1)===r[0]&&l.length>=4&&r.length>=4)fused=l+r.slice(1);
    if(fused.length<5||fused.length>maxLength||!/^[a-z]+$/.test(fused))continue;
    const balance=clamp(Math.min(l.length,r.length)/Math.max(l.length,r.length));
    const boundary=boundaryQuality(`${l}${r}`,l.length),score=clamp(.55*balance+.45*boundary);
    out.push({display:`${title(l)}${title(r)}`,name:fused,left:l,right:r,structural_score:score,recipe:l.at(-1)===r[0]?'shared_boundary_fusion':'closed_compound'});
  }
  return out.sort((x,y)=>y.structural_score-x.structural_score||x.name.localeCompare(y.name));
}


const ACRONYM_ONSETS=new Set(['bl','br','ch','cl','cr','dr','fl','fr','gl','gr','pl','pr','sc','sh','sk','sl','sm','sn','sp','st','sw','th','tr','tw','wh','wr']);
const ACRONYM_CODAS=new Set(['ch','ct','ft','ld','lk','lm','lp','lt','mp','nd','ng','nk','nt','pt','rd','rk','rm','rn','rp','rt','sh','sk','sp','st','th','xt']);
function acronymWordlikePatternV2(letters){
  const s=key(letters);if(s.length<3||s.length>5)return false;
  const chars=[...s],isV=ch=>V.test(ch),v=chars.filter(isV).length;if(v===0||v===s.length)return false;
  if(/(.)\1/.test(s))return false;
  if(s.length===3){
    const pat=chars.map(ch=>isV(ch)?'V':'C').join('');
    if(pat==='CVC'||pat==='VCV')return true;
    if(pat==='CCV')return ACRONYM_ONSETS.has(s.slice(0,2));
    if(pat==='VCC')return ACRONYM_CODAS.has(s.slice(1));
    return false;
  }
  let run=0,maxRun=0;for(const ch of chars){if(isV(ch))run=0;else{run++;maxRun=Math.max(maxRun,run);}}
  if(maxRun>=3)return false;
  const first2=s.slice(0,2),last2=s.slice(-2);
  if(!isV(chars[0])&&!isV(chars[1])&&!ACRONYM_ONSETS.has(first2))return false;
  if(!isV(chars.at(-1))&&!isV(chars.at(-2))&&!ACRONYM_CODAS.has(last2))return false;
  return true;
}

   
                                                                                   
                                                                                           
                                                                                              
                                                                                             
   
export function acronymShapeQualityV2(parts=[],opts={}){
  const xs=parts.map(key).filter(Boolean),letters=xs.map(x=>x[0]).join('').slice(0,5),L=letters.length;
  if(L<3)return {letters:'',score:0,mode:'insufficient_parts',admissible:false,reasons:['insufficient_parts'],generic_sequence_risk:1,component_uniqueness:0,initial_uniqueness:0,trusted_edges:0};
  const componentUniqueness=new Set(xs).size/Math.max(1,xs.length),initialUniqueness=new Set(letters).size/L,vowelCount=[...letters].filter(x=>V.test(x)).length,vowelRatio=vowelCount/L,pattern=letters.replace(/[aeiouy]/g,'V').replace(/[^V]/g,'C'),wordlike=acronymWordlikePatternV2(letters),mode=wordlike?'acronym_like':'letter_name_initialism',trustedEdges=Math.max(0,Number(opts.trustedEdges||0)),requiredEdges=Math.max(2,L-1),directExplicitCount=Math.max(0,Number(opts.directExplicitCount||0)),lexicalAttested=opts.lexicalAttested===true,spellingAttested=opts.spellingAttested===true,palindrome=letters===letters.split('').reverse().join('');
  let risk=L===3?.54:L===4?.40:.32;if(initialUniqueness<1)risk+=.24;if(componentUniqueness<1)risk+=.32;if(palindrome)risk+=.10;if(lexicalAttested)risk+=.36;if(spellingAttested)risk+=.08;if(L===3&&!wordlike)risk+=.18;risk=clamp(risk);
  const lenFit=L===3||L===4?1:L===5?.78:.35,coherence=clamp(trustedEdges/Math.max(1,requiredEdges)),shape=clamp(.30*lenFit+.22*initialUniqueness+.18*componentUniqueness+.16*(wordlike?1:.58)+.14*(vowelRatio>0&&vowelRatio<.67?1:.50)),score=clamp(.48*shape+.28*coherence+.24*(1-risk));
  const reasons=[];if(componentUniqueness<1)reasons.push('repeated_source_component');if(initialUniqueness<1)reasons.push('repeated_initial_letter');if(trustedEdges<requiredEdges)reasons.push('insufficient_source_coherence');if(lexicalAttested)reasons.push('oewn_lexical_collision');if(L===3&&!wordlike)reasons.push('generic_three_letter_letter_sequence');if(L===3&&directExplicitCount<L)reasons.push('three_letter_requires_direct_explicit_sources');if(risk>.66)reasons.push('generic_sequence_collision_risk');if(score<.68)reasons.push('weak_initialism_quality');
  const admissible=reasons.length===0;
  return {letters:letters.toUpperCase(),score,shape_score:shape,mode,vowel_ratio:vowelRatio,component_uniqueness:componentUniqueness,initial_uniqueness:initialUniqueness,pattern,wordlike_pattern:wordlike,trusted_edges:trustedEdges,required_trusted_edges:requiredEdges,direct_explicit_count:directExplicitCount,generic_sequence_risk:risk,lexical_collision:lexicalAttested,spelling_collision:spellingAttested,palindrome,admissible,reasons};
}

   
                                                                                           
                                                                                               
                                                                                
   
export function structuredPhraseAdmissionV1({pairCompatibility=null,pairScore=.5,formationFit=.5,redundancyPenalty=0,semanticRelationType='',semanticWitnessId='',prosody=null,exactConceptRestatement=false,alliterative=false,closedCompound=false}={}){
  const pc=pairCompatibility||{applicable:false,score:0,reason:'source_pair_compatibility_unknown'},ps=clamp(Number(pairScore)||0),fit=clamp(Number(formationFit)||0),red=clamp(Number(redundancyPenalty)||0),pro=prosody||{score:.5,alliteration:0,phone_alliteration:0,total_syllables:4};
  const pscore=clamp(Number(pro.score)||.5),trusted=pc.applicable===true,semantic=String(semanticRelationType||'').toLowerCase(),taxonomic=/^(?:hypernym|hyponym)$/.test(semantic),descriptiveRedundancy=taxonomic&&red>=.10,phoneticAlliteration=Number(pro.phone_alliteration ?? pro.alliteration ?? 0)===1;
  const score=clamp(.46*clamp(Number(pc.score)||0)+.18*pscore+.16*fit+.10*ps+.10*(1-red));
  const reasons=[],compatReason=String(pc.reason||''),sameSynset=semantic==='same_synset',taxonomicOnly=/^oewn_(?:hypernym|hyponym)$/.test(compatReason);if(!trusted)reasons.push('source_pair_compatibility_unknown');if(exactConceptRestatement)reasons.push('exact_brief_concept_restatement');if(descriptiveRedundancy)reasons.push('taxonomic_descriptive_redundancy');if(sameSynset)reasons.push('semantic_synonym_restatement');if(taxonomicOnly)reasons.push('taxonomic_relation_not_sufficient_for_structured_name');if(compatReason==='co_brief_explicit_exploration'&&(fit<.78||pscore<.58))reasons.push('weak_co_brief_phrase_fit');if(compatReason==='shared_explicit_concept_group'&&(ps<.52||red>=.12))reasons.push('weak_shared_group_pair_evidence');if(compatReason==='shared_explicit_concept_group'&&(fit<.68||pscore<.55))reasons.push('weak_shared_group_phrase_fit');if(alliterative&&!phoneticAlliteration)reasons.push('alliteration_not_phonetically_supported');if(!closedCompound&&pscore<.42)reasons.push('weak_phrase_cadence');if(score<(alliterative?.68:closedCompound?.63:.64))reasons.push('weak_structured_phrase_quality');
  return {admissible:reasons.length===0,score,reasons,source_compatibility_score:clamp(Number(pc.score)||0),source_compatibility_reason:String(pc.reason||''),prosody_score:pscore,phonetic_alliteration:phoneticAlliteration,exact_concept_restatement:Boolean(exactConceptRestatement),taxonomic_descriptive_redundancy:descriptiveRedundancy,semantic_synonym_witness_id:sameSynset?String(semanticWitnessId||''):'',closed_compound:Boolean(closedCompound)};
}

export function acronymShapeQualityV1(parts=[]){
  const xs=parts.map(key).filter(Boolean),letters=xs.map(x=>x[0]).join('').slice(0,5);if(letters.length<3)return {letters:'',score:0,mode:'insufficient_parts',vowel_ratio:0,uniqueness:0};
  const vowelCount=[...letters].filter(x=>V.test(x)).length,vowelRatio=vowelCount/letters.length,uniqueness=new Set(letters).size/letters.length,lenFit=letters.length===3||letters.length===4?1:letters.length===5?.78:.35,hasVowel=vowelCount>0&&vowelCount<letters.length,pattern=letters.replace(/[aeiouy]/g,'V').replace(/[^V]/g,'C'),pronounceable=hasVowel&&!/(CCC|VVV)/.test(pattern)&&!/^[^aeiouy]{3,}$/.test(letters),mode=pronounceable?'acronym_like':'letter_name_initialism',score=clamp(.36*lenFit+.30*uniqueness+.20*(pronounceable?1:.62)+.14*(vowelRatio>0&&vowelRatio<.67?1:.55));return {letters:letters.toUpperCase(),score,mode,vowel_ratio:vowelRatio,uniqueness,pattern};
}

export function phraseProsodyV1(a,b,cmu=null){
  a=key(a);b=key(b);if(!a||!b)return {applicable:false,score:.5,reason:'missing_component'};
  const pa=cmu?.byWord?.get(a)?.[0]||null,pb=cmu?.byWord?.get(b)?.[0]||null,sa=pa?estimatePhoneSyllables(pa):estimateSyllables(a),sb=pb?estimatePhoneSyllables(pb):estimateSyllables(b),balance=clamp(Math.min(sa,sb)/Math.max(sa,sb)),alliteration=a[0]===b[0]?1:0,rhyme=(a.slice(-2)===b.slice(-2)&&a!==b)?1:0,phoneKnown=pa&&pb?1:pa||pb?.length?.5:0;
  const cadence=clamp(.58*balance+.22*alliteration+.08*rhyme+.12*phoneKnown);return {applicable:Boolean(pa||pb),score:cadence,syllables_a:sa,syllables_b:sb,alliteration,rhyme_hint:rhyme,phone_evidence:phoneKnown,reason:alliteration?'alliterative_cadence':'syllable_balance'};
}

export function phraseProsodyV2(a,b,cmu=null){
  a=key(a);b=key(b);if(!a||!b)return {applicable:false,score:.5,reason:'missing_component',phone_alliteration:0,total_syllables:0};
  const pa=cmu?.byWord?.get(a)?.[0]||null,pb=cmu?.byWord?.get(b)?.[0]||null,sa=pa?estimatePhoneSyllables(pa):estimateSyllables(a),sb=pb?estimatePhoneSyllables(pb):estimateSyllables(b),total=sa+sb,balance=clamp(Math.min(sa,sb)/Math.max(sa,sb));
  const firstPhone=p=>{if(!p?.length)return '';for(const x of p){const z=stripStress(x);if(z)return z;}return '';},lastRime=p=>{if(!p?.length)return '';let i=-1;for(let j=p.length-1;j>=0;j--)if(isVowelPhone(p[j])){i=j;break;}return i>=0?p.slice(i).map(stripStress).join('-'):'';};
  const fa=firstPhone(pa),fb=firstPhone(pb),phoneAlliteration=fa&&fb&&fa===fb?1:0,orthographicAlliteration=a[0]===b[0]?1:0,ra=lastRime(pa),rb=lastRime(pb),phoneRhyme=ra&&rb&&ra===rb&&a!==b?1:0,phoneKnown=pa&&pb?1:pa||pb?.length?.5:0,compactness=total<=4?1:total===5?.72:total===6?.48:.28;
  const cadence=clamp(.42*balance+.22*compactness+.18*phoneAlliteration+.06*phoneRhyme+.12*phoneKnown);
  return {applicable:Boolean(pa||pb),score:cadence,syllables_a:sa,syllables_b:sb,total_syllables:total,balance,alliteration:orthographicAlliteration,phone_alliteration:phoneAlliteration,rhyme_hint:phoneRhyme,phone_evidence:phoneKnown,compactness,reason:phoneAlliteration?'phonetic_alliterative_cadence':'syllable_balance_compactness'};
}

   
                                                                                    
                                                                                    
                                                                                          
   
export function threeSourceCompressionV1(a,b,c,{maxLength=10}={}){
  a=key(a);b=key(b);c=key(c);if(!/^[a-z]{3,}$/.test(a)||!/^[a-z]{3,}$/.test(b)||!/^[a-z]{3,}$/.test(c)||new Set([a,b,c]).size<3)return [];
  const out=new Map();
  for(const pa of [2,3,4])for(const mb of [1,2])for(const sc of [2,3,4]){
    if(pa>=a.length||mb>=b.length||sc>=c.length)continue;const n=key(a.slice(0,pa)+b.slice(Math.max(1,Math.floor((b.length-mb)/2)),Math.max(1,Math.floor((b.length-mb)/2))+mb)+c.slice(-sc));if(n.length<6||n.length>maxLength)continue;
    const parts=[pa,mb,sc],balance=clamp(Math.min(...parts)/Math.max(...parts)),syllableFit=estimateSyllables(n)<=3?1:.55,score=clamp(.54*balance+.46*syllableFit),old=out.get(n),row={name:n,structural_score:score,recipe:`a${pa}+bmid${mb}+c${sc}`,components:[a,b,c]};if(!old||score>old.structural_score)out.set(n,row);
  }
  return [...out.values()].sort((x,y)=>y.structural_score-x.structural_score||x.name.localeCompare(y.name));
}


   
                                                                             
                                                                                
                                                                                 
                                                                                
   
export function threeSourceCompressionV2(a,b,c,{maxLength=10}={}){
  a=key(a);b=key(b);c=key(c);if(!/^[a-z]{3,}$/.test(a)||!/^[a-z]{3,}$/.test(b)||!/^[a-z]{3,}$/.test(c)||new Set([a,b,c]).size<3)return [];
  const out=new Map();
  for(const pa of [2,3,4])for(const mb of [1,2])for(const sc of [2,3,4]){
    if(pa>=a.length||mb>=b.length||sc>=c.length)continue;
    const midStart=Math.max(1,Math.floor((b.length-mb)/2)),p=a.slice(0,pa),m=b.slice(midStart,midStart+mb),z=c.slice(-sc),n=key(p+m+z);if(n.length<6||n.length>maxLength)continue;
    const parts=[pa,mb,sc],balance=clamp(Math.min(...parts)/Math.max(...parts)),syllableFit=estimateSyllables(n)<=3?1:.55,seam1=orthographicSeamQualityV1(p,m),seam2=orthographicSeamQualityV1(m,z),minSeam=Math.min(seam1,seam2),seamAverage=(seam1+seam2)/2,middleIntegrity=mb>=2?.78:.34;
    const outerA=pa/a.length,outerC=sc/c.length,outerCoverage=clamp((outerA+outerC)/2),prefixEvidence=blendFragmentEvidenceV1(a,b,p,m),suffixEvidence=blendFragmentEvidenceV1(b,c,m,z),residueRisk=Math.max(prefixEvidence.residue_risk,suffixEvidence.residue_risk,mb===1?.58:0),fragmentIntegrity=clamp(1-residueRisk);
    const score=clamp(.20*balance+.24*seamAverage+.16*middleIntegrity+.12*outerCoverage+.16*fragmentIntegrity+.12*syllableFit),oldRow=out.get(n),row={name:n,structural_score:score,seam_quality:minSeam,seam_average:seamAverage,fragment_integrity:fragmentIntegrity,residue_risk:residueRisk,residue_reasons:[prefixEvidence.residue_reasons,suffixEvidence.residue_reasons,mb===1?'single_character_middle_splinter':''].filter(Boolean).join('|'),source_a_coverage:outerA,source_b_coverage:mb/b.length,source_c_coverage:outerC,recipe:`a${pa}+bmid${mb}+c${sc}`,components:[a,b,c]};if(!oldRow||score>oldRow.structural_score)out.set(n,row);
  }
  return [...out.values()].sort((x,y)=>y.structural_score-x.structural_score||y.seam_quality-x.seam_quality||x.name.localeCompare(y.name));
}

export function generatedNearDuplicateV1(a,b){
  const A=key(a),B=key(b);if(!A||!B||A===B)return A===B;if(Math.abs(A.length-B.length)>2)return false;const min=Math.min(A.length,B.length),max=Math.max(A.length,B.length),d=levenshtein(A,B,3);if(min>=5&&d<=1)return true;if(min>=6&&d===2&&1-d/max>=.72&&A[0]===B[0]&&A.at(-1)===B.at(-1))return true;const sa=consonantSkeleton(A),sb=consonantSkeleton(B);if(min>=5&&sa===sb&&d<=2)return true;if(min/max>=.86&&(A.includes(B)||B.includes(A)))return true;return false;
}
