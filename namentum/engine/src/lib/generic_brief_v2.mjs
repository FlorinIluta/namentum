import crypto from 'node:crypto';
import {loadStandardInterpretationLexiconV1,interpretationEntriesV1,interpretationSensesV1,longestInterpretationPhraseAtV1,interpretationPhraseKeyV1} from './standard_interpretation_lexicon_v1.mjs';
import {buildStandardIntentCacheContractV2,normalizeRawNamingInputV2,rawNamingInputShaV2} from './standard_intent_contract_v1.mjs';

export const GENERIC_BRIEF_V2_POLICY=Object.freeze({
  schema_version:'2.0',interpreter_id:'generic_brief_v2',language:'en',
  role_ids:Object.freeze(['request','category','domain','activity','object','audience','benefit','trait','exclusion','unknown_content']),
  relation_authorities:Object.freeze(['literal_structure','explicit_idea_group']),
  sense_states:Object.freeze(['SELECTED','SHARED_EVIDENCE_ONLY','AMBIGUOUS','UNKNOWN','REQUEST_ONLY']),
  phrase_policy:'longest_attested_oewn_multiword_first_components_retained',
  polarity_policy:'clause_scoped_structural_no_token_counter',
  inference_policy:'unknown_reduces_authority_literal_content_retained',
  category_policy:'context_not_universal_stopword',
  ideas_policy:'explicit_user_authority_higher_priority_than_brief_literal',
  comma_policy:'brief_items_literal_only_no_automatic_idea_group_or_pair_authority',
  avoid_policy:'avoid_match_provenance_v2_literal_terms_keep_existing_project_forbidden_rule_derived_singular_plural_exact_surface_or_source_only_no_synonym_or_association_expansion',
  models_used:false
});

const stable=v=>{if(Array.isArray(v))return v.map(stable);if(v&&typeof v==='object'){const o={};for(const k of Object.keys(v).sort())o[k]=stable(v[k]);return o;}return v;};
const sha=v=>crypto.createHash('sha256').update(typeof v==='string'?v:JSON.stringify(stable(v))).digest('hex');
const STRUCTURAL_WORDS=new Set(`a an the this that these those my our your their me us please some any and or nor but also only not without avoid avoiding never rather than instead of with for from to into by as at on in is are was were be been being do does did done can could would should may might must will have has had having help helps helping enable enables enabling allow allows allowing suggest suggests suggesting give gives giving create creates creating generate generates generating find finds finding need needs needing want wants wanting let lets letting`.split(/\s+/));
const CLOSED_CLASS_WORDS=new Set(`a an the this that these those my our your their me us please some any and or nor but also only not without never rather than instead of with for from to into by as at on in is are was were be been being do does did done can could would should may might must will have has had having`.split(/\s+/));
const GENERIC_CATEGORY=new Set(`app application agency brand business cafe company engine generator marketplace platform product restaurant service shop software store studio system tool`.split(/\s+/));
const STYLE_PREDICATES=new Set(['feel','feels','sound','sounds','look','looks','seem','seems','appear','appears']);
const COMPATIBILITY_PROJECTION_NOISE=new Set(['it','like',...STYLE_PREDICATES]);
const HELPER_ACTIVITY=new Set(['help','helps','enable','enables','allow','allows','let','lets']);
const BENEFIT_VERBS=new Set(['reduce','reduces','save','saves','improve','improves','protect','protects','prevent','prevents','simplify','simplifies']);
const POS_NOUN=new Set(['n']),POS_VERB=new Set(['v']),POS_ADJ=new Set(['a','s']);
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const norm=x=>interpretationPhraseKeyV1(x);
const uniqBy=(xs,key)=>{const out=[],seen=new Set();for(const x of xs){const k=key(x);if(seen.has(k))continue;seen.add(k);out.push(x);}return out;};

function tokenizeField(text,field,fieldIndex=0){
  const src=String(text??''),tokens=[];let clause=0,list=0,lastEnd=0;const rx=/[A-Za-z0-9]+(?:[’'][A-Za-z0-9]+)*|[,;.!?]/g;let m;
  while((m=rx.exec(src))){const raw=m[0],start=m.index,end=start+raw.length;if(raw===','){list++;lastEnd=end;continue;}if(/[;.!?]/.test(raw)){clause++;list=0;lastEnd=end;continue;}tokens.push({token_index:tokens.length,field,field_index:fieldIndex,start,end,surface:src.slice(start,end),norm:norm(raw),clause_id:`${field}:${fieldIndex}:c${clause}`,list_item_id:`${field}:${fieldIndex}:c${clause}:i${list}`,gap_before:src.slice(lastEnd,start)});lastEnd=end;}
  return tokens;
}
function spanText(text,tokens,a,b){return String(text??'').slice(tokens[a].start,tokens[b-1].end);}
function hasPos(senses,set){return (senses||[]).some(s=>set.has(String(s.pos||'')));}
function nounLike(senses){return hasPos(senses,POS_NOUN);}
function verbLike(senses){return hasPos(senses,POS_VERB);}
function adjectiveLike(senses){return hasPos(senses,POS_ADJ);}
function personGroupLike(senses){return (senses||[]).some(s=>String(s.lexfile||'').includes('noun.person')||String(s.lexfile||'').includes('noun.group'));}
function nounActLike(senses){return (senses||[]).some(s=>String(s.lexfile||'').includes('noun.act'));}
function baseGuesses(surface){const w=norm(surface).replace(/ /g,'');const out=[];if(w.endsWith('ies')&&w.length>4)out.push({lemma:w.slice(0,-3)+'y',kind:'inflection_plural_or_3sg'});if(w.endsWith('es')&&w.length>4)out.push({lemma:w.slice(0,-2),kind:'inflection_plural_or_3sg'});if(w.endsWith('s')&&w.length>3&&!w.endsWith('ss'))out.push({lemma:w.slice(0,-1),kind:'inflection_plural_or_3sg'});if(w.endsWith('ied')&&w.length>4)out.push({lemma:w.slice(0,-3)+'y',kind:'inflection_past'});if(w.endsWith('ed')&&w.length>4){out.push({lemma:w.slice(0,-2),kind:'inflection_past'});out.push({lemma:w.slice(0,-1),kind:'inflection_past_e'});}if(w.endsWith('ing')&&w.length>5){const b=w.slice(0,-3);out.push({lemma:b,kind:'inflection_participle'});out.push({lemma:b+'e',kind:'inflection_participle_e'});if(/(.)\1$/.test(b))out.push({lemma:b.slice(0,-1),kind:'inflection_participle_double'});}return uniqBy(out,x=>`${x.lemma}|${x.kind}`);}
function morphologyCandidates(lexicon,surface,role,{namingMode=''}={}){
  const exactEntries=interpretationEntriesV1(lexicon,surface),out=[{lemma:String(surface),normalized: norm(surface),kind:'exact_form',attested:exactEntries.length>0,senses:exactEntries.flatMap(e=>e.senses.map(s=>({...s,lemma:e.lemma})))}];
  const allowVerbMorph=role==='activity';const allowNounMorph=['category','domain','object','audience','unknown_content','exclusion'].includes(role)||namingMode==='naming_domain';
  for(const g of baseGuesses(surface)){const senses=interpretationSensesV1(lexicon,g.lemma);if(!senses.length)continue;const noun=hasPos(senses,POS_NOUN),verb=hasPos(senses,POS_VERB);let kept=[];if(g.kind==='inflection_plural_or_3sg'){if(role==='activity')kept=senses.filter(x=>x.pos==='v');else if(allowNounMorph&&!allowVerbMorph)kept=senses.filter(x=>x.pos==='n');else if(allowNounMorph&&allowVerbMorph)kept=senses.filter(x=>x.pos==='n'||x.pos==='v');}else if(allowVerbMorph)kept=senses.filter(x=>x.pos==='v');if(kept.length)out.push({lemma:g.lemma,normalized:norm(g.lemma),kind:g.kind,attested:true,senses:kept});}
  return uniqBy(out,x=>`${x.normalized}|${x.kind}`);
}
function namingModeAt(tokens,i,requestSet){
  const t=tokens[i]?.norm;if(!['name','names','naming'].includes(t))return '';
  if(requestSet.has(i))return 'request_instruction';
  const prev=tokens[i-1]?.norm||'',p2=tokens[i-2]?.norm||'',next=tokens[i+1]?.norm||'',n2=tokens[i+2]?.norm||'';
  if((['call','calling','called'].includes(prev)||['call','calling','called'].includes(p2)||next==='calling')&&t!=='naming')return 'abuse';
  if(['business','product','brand'].includes(prev)||['business','product','brand'].includes(p2)||['generator','tool','software','service','engine','platform','system','app','application'].includes(next)||['generator','tool','software','service','engine'].includes(n2)||t==='naming')return 'naming_domain';
  return 'ambiguous';
}
function namingSenseCompatible(s,mode){const d=String(s.definition||'').toLowerCase(),id=String(s.id||'');if(mode==='abuse')return d.includes('verbal abuse')||id.includes('names__1.10.00');if(mode==='naming_domain')return d.includes('give the name')||d.includes('giving of names')||d.includes('verbal act of naming')||d.includes('language unit by which')||d.includes('serving for the giving of names');return true;}
function rolePosCompatible(s,role){const p=String(s.pos||'');if(role==='activity')return p==='v'||String(s.lexfile||'').includes('noun.act');if(['category','domain','object'].includes(role))return p==='n';if(role==='audience')return p==='n'&&(String(s.lexfile||'').includes('noun.person')||String(s.lexfile||'').includes('noun.group'));if(role==='trait')return p==='a'||p==='s';return true;}
function requestTokenSet(text,tokens){
  const src=String(text||''),set=new Set(),matches=[];const patterns=[/^\s*(?:please\s+)?name\s+(?:my|our|this|the)\s+/i,/^\s*(?:a|the)?\s*name\s+for\s+/i,/^\s*(?:suggest|give\s+me|find|create|generate)\s+(?:some\s+)?names?\s+for\s+/i,/^\s*help\s+me\s+name\s+/i];
  for(const rx of patterns){const m=rx.exec(src);if(!m)continue;const start=m.index,end=start+m[0].length;for(const t of tokens)if(t.start<end&&t.end>start)set.add(t.token_index);matches.push({start,end,surface:src.slice(start,end),rule_id:`request_wrapper:${rx.source}`});break;}return {set,matches};
}
function tokenPolarity(tokens,{allNegative=false}={}){
  const p=new Map();let neg=allNegative,negOrigin='',notOnly=false,lastClause='';
  for(let i=0;i<tokens.length;i++){const t=tokens[i],w=t.norm;if(t.clause_id!==lastClause){if(!allNegative){neg=false;negOrigin='';notOnly=false;}lastClause=t.clause_id;}
    if(allNegative){p.set(i,'negative');continue;}
    if(w==='not'&&tokens[i+1]?.norm==='only'){notOnly=true;p.set(i,'positive');continue;}if(notOnly&&w==='only'){p.set(i,'positive');notOnly=false;continue;}
    if(w==='not'||w==='without'||w==='avoid'||w==='avoiding'||w==='never'){neg=true;negOrigin=w;p.set(i,'negative');continue;}
    if(w==='rather'&&tokens[i+1]?.norm==='than'){p.set(i,neg?'negative':'positive');continue;}if(w==='than'&&tokens[i-1]?.norm==='rather'){neg=true;negOrigin='rather_than';p.set(i,'negative');continue;}
    if(w==='but'){neg=false;negOrigin='';p.set(i,'positive');continue;}
    if(w==='with'&&neg&&tokens[i-1]?.norm==='and'&&negOrigin==='without'){neg=false;negOrigin='';p.set(i,'positive');continue;}
    p.set(i,neg?'negative':'positive');
  }return p;
}
function inferRoles(text,tokens,lexicon,request){
  const role=new Map(),ev=new Map();const setRole=(i,r,e,force=false)=>{if(i<0||i>=tokens.length)return;if(force||!role.has(i)||role.get(i)==='unknown_content'){role.set(i,r);ev.set(i,e);}};
  for(const i of request.set)setRole(i,'request','request_wrapper_v1',true);
  const senses=i=>interpretationSensesV1(lexicon,tokens[i]?.surface||'');const nounPossible=i=>{const exact=senses(i);if(nounLike(exact))return true;return baseGuesses(tokens[i]?.surface||'').some(g=>nounLike(interpretationSensesV1(lexicon,g.lemma)));};const personGroupPossible=i=>{const exact=senses(i);if(personGroupLike(exact))return true;return baseGuesses(tokens[i]?.surface||'').some(g=>personGroupLike(interpretationSensesV1(lexicon,g.lemma)));};
                                                                 
  for(let i=0;i<tokens.length;i++)if(!request.set.has(i)&&GENERIC_CATEGORY.has(tokens[i].norm))setRole(i,'category','generic_category_context_v1');
                                                                                              
  const byItem=new Map();for(let i=0;i<tokens.length;i++){const k=tokens[i].list_item_id;if(!byItem.has(k))byItem.set(k,[]);byItem.get(k).push(i);}for(const ids of byItem.values()){
    const content=ids.filter(i=>!request.set.has(i)&&!STRUCTURAL_WORDS.has(tokens[i].norm));const hasFinite=content.some((i,k)=>{const w=tokens[i].norm,prevToken=tokens[i-1]?.norm||'',prev=k>0?tokens[content[k-1]]?.norm:'';if(prevToken==='to'&&verbLike(senses(i)))return true;return /(?:s|ed)$/.test(w)&&baseGuesses(w).some(g=>verbLike(interpretationSensesV1(lexicon,g.lemma)))&&(['that','which','who','it','they','we','he','she'].includes(prev)||GENERIC_CATEGORY.has(prev));});
    if(content.length>=2&&content.length<=6&&!hasFinite){for(let k=content.length-1;k>=0;k--){const i=content[k];if(nounLike(senses(i))||GENERIC_CATEGORY.has(tokens[i].norm)){setRole(i,'category','terse_rightmost_noun_head_v1');for(const j of content.slice(0,k))setRole(j,'domain','terse_nominal_modifier_context_v1',true);break;}}}
  }
                                                                                                   
  for(const ids of byItem.values()){const content=ids.filter(i=>!request.set.has(i)&&!STRUCTURAL_WORDS.has(tokens[i].norm));if(content.length<2||content.length>6)continue;let headPos=-1;for(let k=content.length-1;k>=0;k--){const i=content[k];if(nounLike(senses(i))||GENERIC_CATEGORY.has(tokens[i].norm)){headPos=k;break;}}if(headPos<=0)continue;for(let k=1;k<headPos;k++){const i=content[k],ss=senses(i),concreteAlternative=ss.some(x=>['noun.artifact','noun.object'].includes(String(x.lexfile||'')));if(nounActLike(ss)&&!concreteAlternative&&(verbLike(ss)||tokens[i].norm.endsWith('ing'))&&!['name','names','naming'].includes(tokens[i].norm))setRole(i,'activity','attested_activity_noun_modifier_v1',true);}}
                                                                                           
  for(let i=0;i<tokens.length;i++){const mode=namingModeAt(tokens,i,request.set);if(mode==='request_instruction')setRole(i,'request','naming_language_request_v1',true);else if(mode==='naming_domain')setRole(i,['for','to'].includes(tokens[i-1]?.norm)?'activity':'domain','naming_language_domain_v1',true);}
                                                                                                                       
  for(let i=0;i<tokens.length;i++)if(STYLE_PREDICATES.has(tokens[i].norm)&&(tokens[i-1]?.norm==='should'||tokens[i-2]?.norm==='should'||tokens[i-1]?.norm==='to')){for(let j=i+1;j<tokens.length&&tokens[j].clause_id===tokens[i].clause_id;j++){if(['but','rather','without'].includes(tokens[j].norm))break;if(adjectiveLike(senses(j))&&!GENERIC_CATEGORY.has(tokens[j].norm))setRole(j,'trait','style_predicate_trait_v1',true);}}
                                                                                     
  for(let i=0;i<tokens.length;i++){
    const namingMode=namingModeAt(tokens,i,request.set);if(request.set.has(i)||HELPER_ACTIVITY.has(tokens[i].norm)||(namingMode==='naming_domain'&&!['for','to'].includes(tokens[i-1]?.norm)))continue;const exact=senses(i),guesses=baseGuesses(tokens[i].surface),verbBase=guesses.find(g=>verbLike(interpretationSensesV1(lexicon,g.lemma))),afterTo=tokens[i-1]?.norm==='to',finiteCue=tokens[i-1]?.norm==='that'||tokens[i-1]?.norm==='software'||tokens[i-1]?.norm==='service'||tokens[i-1]?.norm==='app';
    const subjectCue=finiteCue||['it','they','we','he','she'].includes(tokens[i-1]?.norm)||GENERIC_CATEGORY.has(tokens[i-1]?.norm);if((afterTo&&verbLike(exact))||verbBase&&subjectCue&&(/s$/.test(tokens[i].norm)||/ed$/.test(tokens[i].norm)))setRole(i,'activity','explicit_or_inflected_verb_v1',true);
    else if(/ing$/.test(tokens[i].norm)&&verbBase&&(i===0||['for','by','while'].includes(tokens[i-1]?.norm)))setRole(i,'activity','gerund_activity_position_v1',true);
  }
                                                  
  for(let i=0;i<tokens.length;i++)if(HELPER_ACTIVITY.has(tokens[i].norm)){let to=-1;for(let j=i+1;j<Math.min(tokens.length,i+8)&&tokens[j].clause_id===tokens[i].clause_id;j++)if(tokens[j].norm==='to'){to=j;break;}if(to>i+1){for(let j=i+1;j<to;j++)if(personGroupLike(senses(j)))setRole(j,'audience','helper_audience_v1',true);if(to+1<tokens.length)setRole(to+1,'activity','helper_to_activity_v1',true);}}
                                                                                                                
  for(let i=0;i<tokens.length-1;i++)if(tokens[i].norm==='for'){
    const j=i+1,verbMorph=baseGuesses(tokens[j]?.surface||'').some(g=>verbLike(interpretationSensesV1(lexicon,g.lemma)));if((/ing$/.test(tokens[j]?.norm||'')&&verbMorph)||verbLike(senses(j)))setRole(j,'activity','for_activity_purpose_v1',true);else if(personGroupPossible(j))setRole(j,'audience','for_person_group_v1',true);
  }
                                                                                                       
                                                                                                                             
  for(let i=0;i<tokens.length;i++)if(role.get(i)==='activity'){
    let candidate=-1;for(let j=i+1;j<tokens.length&&tokens[j].clause_id===tokens[i].clause_id;j++){if(tokens[j].list_item_id!==tokens[i].list_item_id&&tokens[j-1]?.norm!== 'and')break;if(['but','without','rather'].includes(tokens[j].norm))break;if(CLOSED_CLASS_WORDS.has(tokens[j].norm)||role.get(j)==='category')continue;if(nounPossible(j)&&!GENERIC_CATEGORY.has(tokens[j].norm)){candidate=j;}}
    if(candidate>=0){setRole(candidate,'object','activity_object_head_v1',true);for(let j=i+1;j<candidate;j++){if(STRUCTURAL_WORDS.has(tokens[j].norm))continue;if(GENERIC_CATEGORY.has(tokens[j].norm))setRole(j,'domain','activity_object_domain_modifier_v1',true);else if(!role.has(j)&&(nounLike(senses(j))||adjectiveLike(senses(j))))setRole(j,adjectiveLike(senses(j))?'trait':'domain','activity_object_modifier_v1');}}
  }
                                                                                                        
  for(let i=0;i<tokens.length;i++)if(role.get(i)==='object'&&['name','names'].includes(tokens[i].norm)){for(let j=Math.max(0,i-4);j<i;j++)if(adjectiveLike(senses(j)))setRole(j,'trait','name_object_modifier_trait_v1',true);}
                                                                             
  for(let i=0;i<tokens.length;i++)if(BENEFIT_VERBS.has(tokens[i].norm)){setRole(i,'benefit','benefit_predicate_v1',true);for(let j=i+1;j<tokens.length&&tokens[j].clause_id===tokens[i].clause_id;j++){if(nounLike(senses(j))&&!GENERIC_CATEGORY.has(tokens[j].norm)){setRole(j,'benefit','benefit_object_v1',true);break;}}}
  for(let i=0;i<tokens.length;i++)if(!role.has(i)&&!STRUCTURAL_WORDS.has(tokens[i].norm))setRole(i,'unknown_content','literal_content_unresolved_v1');
  return {role,ev};
}
function phraseSpans(text,tokens,lexicon){const out=[];for(let i=0;i<tokens.length;){const hit=longestInterpretationPhraseAtV1(lexicon,tokens,i,{maxWords:8});if(!hit){i++;continue;}out.push({a:i,b:hit.end,surface:spanText(text,tokens,i,hit.end),key:hit.key,entries:hit.entries});i=hit.end;}return out;}
const NQR2_POS2_MODIFIER_RULES=new Set(['terse_nominal_modifier_context_v1','activity_object_modifier_v1','activity_object_domain_modifier_v1']);
                                                                                                                                      
                                                                                                                                      
                                                                                                                                                                    
function nqr2Pos2Slot(span,role){const rules=(span?.role_evidence||[]).map(e=>String(e.rule_id||''));if(rules.some(r=>NQR2_POS2_MODIFIER_RULES.has(r)))return 'prenominal_modifier';if(role==='trait')return 'trait';if(role==='audience')return 'audience';if(['category','domain','object'].includes(role))return 'noun';return '';}
function nqr2Pos2SlotLicensed(span,role,all){const slot=nqr2Pos2Slot(span,role),p=s=>String(s.pos||''),part=/(?:ing|ed)$/i.test(String(span?.surface||''));if(!slot)return {slot,licensed:null};const ok=s=>slot==='prenominal_modifier'?(p(s)==='n'||POS_ADJ.has(p(s))||(part&&p(s)==='v')):slot==='trait'?(POS_ADJ.has(p(s))||(part&&p(s)==='v')):slot==='noun'?p(s)==='n':slot==='audience'?(p(s)==='n'&&/noun\.(person|group)/.test(String(s.lexfile||''))):false;return {slot,licensed:all.filter(ok)};}
function senseDecisionForSpan(span,candidates,role,namingMode){
  const all=uniqBy(candidates.flatMap(c=>c.senses||[]),s=>s.id),activityRules=new Set((span.role_evidence||[]).map(e=>e.rule_id)),nominalActivity=role==='activity'&&activityRules.has('attested_activity_noun_modifier_v1'),syntacticActivity=role==='activity'&&[...activityRules].some(x=>['explicit_or_inflected_verb_v1','helper_to_activity_v1','for_activity_purpose_v1','gerund_activity_position_v1','naming_language_domain_v1'].includes(x)),posFiltered=all.filter(s=>nominalActivity?String(s.lexfile||'').includes('noun.act'):syntacticActivity?(String(s.pos||'')==='v'||(/ing$/i.test(String(span.surface||''))&&String(s.lexfile||'').includes('noun.act'))):rolePosCompatible(s,role)),base=posFiltered.length?posFiltered:all;let selected=base,state='UNKNOWN',evidence=[],rejected=[];
  if(namingMode==='request_instruction')return {span_id:span.id,candidates:all.map(s=>s.id),selected_ids:[],state:'REQUEST_ONLY',evidence:['naming_language_request_wrapper'],rejected_reasons:all.map(s=>({sense_id:s.id,reason:'instruction_language_not_semantic_content'}))};
  if(namingMode==='naming_domain'||namingMode==='abuse'){const q=base.filter(s=>namingSenseCompatible(s,namingMode));if(q.length){selected=q;state='SELECTED';evidence.push(namingMode==='abuse'?'explicit_name_calling_context':'local_naming_domain_context');rejected=all.filter(s=>!q.some(x=>x.id===s.id)).map(s=>({sense_id:s.id,reason:'incompatible_with_local_naming_language_context'}));}else{selected=[];state='UNKNOWN';evidence.push('naming_context_without_bound_sense');}}
  else if(!all.length){selected=[];state='UNKNOWN';evidence.push('no_oewn_sense_attested');}
  else if(base.length===1&&(()=>{const x=nqr2Pos2SlotLicensed(span,role,all);return Boolean(x.licensed&&x.licensed.length>1);})()){const x=nqr2Pos2SlotLicensed(span,role,all);selected=x.licensed;state='AMBIGUOUS';evidence.push(`nqr2_pos2_slot_licensed_not_unique:${role}:${x.slot}`);rejected=all.filter(s=>!x.licensed.some(y=>y.id===s.id)).map(s=>({sense_id:s.id,reason:`nqr2_pos2_slot_unlicensed:${x.slot}`}));}
  else if(base.length===1){selected=base;state='SELECTED';evidence.push(`role_pos_unique:${role}`);rejected=all.filter(s=>s.id!==base[0].id).map(s=>({sense_id:s.id,reason:`role_pos_incompatible:${role}`}));}
  else {selected=base;state='AMBIGUOUS';evidence.push(base.length!==all.length?`role_pos_narrows_but_not_unique:${role}`:'insufficient_context_for_sense_choice');rejected=all.filter(s=>!base.some(x=>x.id===s.id)).map(s=>({sense_id:s.id,reason:`role_pos_incompatible:${role}`}));}
  return {span_id:span.id,candidates:all.map(s=>s.id),selected_ids:selected.map(s=>s.id),state,evidence,rejected_reasons:rejected};
}
function buildFieldSpans({text,field,fieldIndex,lexicon,allNegative=false}){
  const tokens=tokenizeField(text,field,fieldIndex),request=field==='brief'?requestTokenSet(text,tokens):{set:new Set(),matches:[]},pol=tokenPolarity(tokens,{allNegative}),roles=field==='brief'?inferRoles(text,tokens,lexicon,request):{role:new Map(tokens.map((_,i)=>[i,field==='avoid'?'exclusion':'unknown_content'])),ev:new Map(tokens.map((_,i)=>[i,field==='avoid'?'explicit_avoid_field':'explicit_idea_field']))},spans=[],tokenSpanByIndex=new Map();let seq=0;
  const add=(o)=>{const id=`${field}_${fieldIndex}_s${seq++}`;const s={id,field,field_index:fieldIndex,start:o.start,end:o.end,surface:o.surface,clause_id:o.clause_id,list_item_id:o.list_item_id,role:o.role,polarity:o.polarity,role_evidence:o.role_evidence,lemma_candidates:o.lemma_candidates||[],span_type:o.span_type||'token'};if(o.component_span_ids)s.component_span_ids=o.component_span_ids;if(o.parent_phrase_ids)s.parent_phrase_ids=o.parent_phrase_ids;spans.push(s);return s;};
  for(let i=0;i<tokens.length;i++){const t=tokens[i],mode=field==='brief'?namingModeAt(tokens,i,request.set):'',role=pol.get(i)==='negative'||field==='avoid'?'exclusion':roles.role.get(i)||'unknown_content',cands=morphologyCandidates(lexicon,t.surface,role,{namingMode:mode}),s=add({...t,role,polarity:field==='avoid'?'negative':pol.get(i)||'positive',role_evidence:[{rule_id:roles.ev.get(i)||'literal_token_v1',evidence_span_ids:[]}],lemma_candidates:cands.map(c=>({lemma:c.lemma,normalized:c.normalized,kind:c.kind,attested:c.attested,sense_ids:(c.senses||[]).map(x=>x.id)})),span_type:'token'});s.__candidates=cands;s.__naming_mode=mode;tokenSpanByIndex.set(i,s);}
  const phrases=phraseSpans(text,tokens,lexicon);for(const p of phrases){const comps=[];for(let i=p.a;i<p.b;i++)comps.push(tokenSpanByIndex.get(i)?.id);const head=tokenSpanByIndex.get(p.b-1),role=head?.role||'unknown_content',surface=p.surface,cands=[{lemma:surface,normalized:norm(surface),kind:'exact_attested_phrase',attested:true,senses:p.entries.flatMap(e=>e.senses.map(s=>({...s,lemma:e.lemma})))}],s=add({start:tokens[p.a].start,end:tokens[p.b-1].end,surface,clause_id:tokens[p.a].clause_id,list_item_id:tokens[p.a].list_item_id,role,polarity:tokens.slice(p.a,p.b).some((_,k)=>pol.get(p.a+k)==='negative')?'negative':'positive',role_evidence:[{rule_id:'longest_attested_oewn_phrase_v1',evidence_span_ids:comps}],lemma_candidates:cands.map(c=>({lemma:c.lemma,normalized:c.normalized,kind:c.kind,attested:true,sense_ids:c.senses.map(x=>x.id)})),component_span_ids:comps,span_type:'lexical_phrase'});s.__candidates=cands;s.__naming_mode='';for(let i=p.a;i<p.b;i++){const c=tokenSpanByIndex.get(i);c.parent_phrase_ids=[...(c.parent_phrase_ids||[]),s.id];}}
  for(const m of request.matches){const ids=[...tokenSpanByIndex.entries()].filter(([,s])=>s.start<m.end&&s.end>m.start).map(([,s])=>s.id);add({start:m.start,end:m.end,surface:m.surface,clause_id:tokens[0]?.clause_id||`${field}:${fieldIndex}:c0`,list_item_id:tokens[0]?.list_item_id||`${field}:${fieldIndex}:c0:i0`,role:'request',polarity:'positive',role_evidence:[{rule_id:m.rule_id,evidence_span_ids:ids}],lemma_candidates:[],component_span_ids:ids,span_type:'request_wrapper'});}
  return {tokens,spans,tokenSpanByIndex};
}
function relation(id,type,from,to,polarity,evidence,authority='literal_structure'){return {id,type,from_span:from,to_span:to,polarity,evidence_span_ids:[...new Set(evidence.filter(Boolean))],authority};}
function buildRelations(briefPack,ideaPacks){const rel=[];let n=0;const toks=briefPack.tokens,by=briefPack.tokenSpanByIndex;
  for(let i=0;i<toks.length;i++){const a=by.get(i),nominalActivity=(a?.role_evidence||[]).some(e=>e.rule_id==='attested_activity_noun_modifier_v1');if((a?.role!=='activity'&&!nominalActivity)||a.polarity!=='positive')continue;let object=null;for(let j=i+1;j<toks.length&&toks[j].clause_id===toks[i].clause_id;j++){const s=by.get(j);if(s?.role==='object'&&s.polarity==='positive')object=s;}if(!object&&nominalActivity){for(let j=i-1;j>=0&&toks[j].clause_id===toks[i].clause_id&&toks[j].list_item_id===toks[i].list_item_id;j--){const s=by.get(j);if(s?.polarity==='positive'&&['domain','object','unknown_content'].includes(s?.role)&&!STRUCTURAL_WORDS.has(toks[j].norm)){object=s;break;}}}if(object)rel.push(relation(`rel_${++n}`,'activity_object',a.id,object.id,'positive',[a.id,object.id]));}
                                                                                                                                                     
  const itemTokens=new Map();for(let i=0;i<toks.length;i++){const k=toks[i].list_item_id;if(!itemTokens.has(k))itemTokens.set(k,[]);itemTokens.get(k).push(i);}for(const ids of itemTokens.values()){const content=ids.filter(i=>!STRUCTURAL_WORDS.has(toks[i].norm)),heads=content.filter(i=>by.get(i)?.role==='category'&&by.get(i)?.polarity==='positive');if(heads.length!==1)continue;const hi=heads[0],before=content.filter(i=>i<hi&&by.get(i)?.polarity==='positive');if(!before.length)continue;const mi=before[before.length-1],head=by.get(hi),modifier=by.get(mi);if(head&&modifier&&!GENERIC_CATEGORY.has(toks[hi].norm)&&head.clause_id===modifier.clause_id&&head.list_item_id===modifier.list_item_id)rel.push(relation(`rel_${++n}`,'modifier_head',head.id,modifier.id,'positive',[head.id,modifier.id]));}
  for(let i=0;i<toks.length;i++)if(toks[i].norm==='for'){const target=by.get(i+1),head=[...by.values()].find(s=>s.role==='category'&&s.clause_id===toks[i].clause_id);if(target?.role==='audience'&&head)rel.push(relation(`rel_${++n}`,'category_audience',head.id,target.id,'positive',[head.id,target.id]));else if(target?.role==='activity'&&head)rel.push(relation(`rel_${++n}`,'category_purpose_activity',head.id,target.id,'positive',[head.id,target.id]));}
  for(const pack of ideaPacks){const content=pack.spans.filter(s=>s.span_type==='token'&&s.role!=='request');if(content.length>1){const first=content[0];for(const s of content.slice(1))rel.push(relation(`rel_${++n}`,'explicit_idea_group_member',first.id,s.id,'positive',content.map(x=>x.id),'explicit_idea_group'));}}
  return rel;
}
                                                                                                              
                                                                                                                                     
                                                                                                                                        
                                                                                                                                                                       
                                                                                               
                                                                                                                                            
                                                                                                                                       
                                                                                                                                       
const AVOID_FORM_MIN_LENGTH=3;
function regularPluralV1(w){if(/(?:s|x|z|ch|sh)$/.test(w))return w+'es';if(/[^aeiou]y$/.test(w))return w.slice(0,-1)+'ies';return w+'s';}
function avoidFormsForSpanV1(span){
  const surface=norm(span.surface),out=[{form:surface,kind:'literal'}];
  if(!/^[a-z]+$/.test(surface)||surface.length<AVOID_FORM_MIN_LENGTH)return out;
  const cands=span.__candidates||[],exact=cands.find(c=>c.kind==='exact_form'),exactNoun=Boolean(exact&&(exact.senses||[]).some(x=>String(x.pos||'')==='n'));
  if(!exact?.attested)for(const c of cands){if(c.kind!=='inflection_plural_or_3sg'||!(c.senses||[]).some(x=>String(x.pos||'')==='n'))continue;const k=norm(c.normalized||c.lemma);if(/^[a-z]+$/.test(k)&&k.length>=AVOID_FORM_MIN_LENGTH&&k!==surface)out.push({form:k,kind:'attested_singular'});}
                                                                                                                                                    
  const alreadyInflected=cands.some(c=>c.kind==='inflection_plural_or_3sg');
  if(exactNoun&&!alreadyInflected){const pl=regularPluralV1(surface);if(pl!==surface)out.push({form:pl,kind:'regular_plural'});}
  return out;
}
export const AVOID_MATCH_RULES_V2=Object.freeze({literal:'project_exact_or_embedded_ge4_letters_ge50pct',derived:'exact_surface_or_exact_source_component_only'});
                                                                                                                                                  
                                                                                                                              
export function avoidMatchListsV2(x={}){const c=x?.compatibility_projection||x||{},literal=[...new Set((c.avoid_terms||[]).map(String).filter(Boolean))],lit=new Set(literal),derivedSrc=Array.isArray(c.avoid_derived_forms)?c.avoid_derived_forms:Array.isArray(c.avoid_forms)?c.avoid_forms:[],derived=[...new Set(derivedSrc.map(String).filter(f=>f&&!lit.has(f)))];return {literal,derived,all:[...literal,...derived],semantics:Array.isArray(c.avoid_derived_forms)?'avoid_match_provenance_v2':Array.isArray(c.avoid_forms)?'experimental_avoid_forms_v1_read_as_exact':'historical_literal_only'};}
export function avoidFormsV1(literalForms=[],derivedForms=[]){const seen=new Set(),out=[];for(const f of [...literalForms,...derivedForms]){const k=String(f||'');if(!k||seen.has(k))continue;seen.add(k);out.push(k);}return out;}
                                                                                                                                         
export const GENERIC_BRIEF_V2_INTENT_BASE_KEYS=Object.freeze(['interpreter_id','schema_version','raw_input_sha256','policy_sha256','lexical_data_sha256','cache_contract','raw_input','spans','roles','relations','sense_decisions','explicit_concepts','literal_roots','inferred_concepts','compatibility_projection','diagnostics','policy']);
export function genericBriefV2IntentShaV1(intent={}){const base={};for(const k of GENERIC_BRIEF_V2_INTENT_BASE_KEYS)if(intent&&Object.prototype.hasOwnProperty.call(intent,k))base[k]=intent[k];return sha(base);}
export function genericBriefV2IntentContentVerifiedV1(intent){return Boolean(intent&&typeof intent==='object'&&typeof intent.intent_sha256==='string'&&intent.intent_sha256.length===64&&genericBriefV2IntentShaV1(intent)===intent.intent_sha256);}
                                                                                                                                          
                                                                                                                                                  
                                                                                                                                             
const stableV2=v=>{if(Array.isArray(v))return v.map(stableV2);if(v&&typeof v==='object'){const o={};for(const k of Object.keys(v).sort())o[k]=stableV2(v[k]);return o;}return v;};
const stableShaV2=v=>crypto.createHash('sha256').update(JSON.stringify(stableV2(v))).digest('hex');
export function genericBriefV2CacheBindingV2(intent,{raw=null,expectedContract=null,fileSha=null,runIntentSha='',runContractSha=''}={}){
  const reasons=[];if(!intent||typeof intent!=='object')return {bound:false,reasons:['missing']};
  if(!genericBriefV2IntentContentVerifiedV1(intent))reasons.push('content_hash_mismatch');
  if(String(intent.interpreter_id||'')!==GENERIC_BRIEF_V2_POLICY.interpreter_id||String(intent.schema_version||'')!==GENERIC_BRIEF_V2_POLICY.schema_version)reasons.push('interpreter_mismatch');
  const cc=intent.cache_contract||{},base={schema_version:cc.schema_version,interpreter_id:cc.interpreter_id,intent_schema_version:cc.intent_schema_version,raw_input_sha256:cc.raw_input_sha256,policy_sha256:cc.policy_sha256,lexical_data_sha256:cc.lexical_data_sha256,policy_hashes:cc.policy_hashes,lexical_data_hashes:cc.lexical_data_hashes};
  if(!cc.contract_sha256||stableShaV2(base)!==cc.contract_sha256||stableShaV2(cc.policy_hashes||{})!==cc.policy_sha256||stableShaV2(cc.lexical_data_hashes||{})!==cc.lexical_data_sha256||String(cc.interpreter_id||'')!==String(intent.interpreter_id||'')||String(cc.intent_schema_version||'')!==String(intent.schema_version||'')||String(intent.policy_sha256||'')!==String(cc.policy_sha256||'')||String(intent.lexical_data_sha256||'')!==String(cc.lexical_data_sha256||''))reasons.push('contract_not_self_consistent');
  if(raw){const nr=normalizeRawNamingInputV2(raw),want={brief:nr.brief,ideas:nr.ideas,avoid_terms:nr.avoid_terms,direction:nr.direction},rs=rawNamingInputShaV2(nr);if(JSON.stringify(stableV2(intent.raw_input||null))!==JSON.stringify(stableV2(want)))reasons.push('raw_input_mismatch');if(String(intent.raw_input_sha256||'')!==rs||String(cc.raw_input_sha256||'')!==rs)reasons.push('raw_input_sha_mismatch');}
  if(expectedContract){for(const k of ['schema_version','interpreter_id','intent_schema_version','raw_input_sha256','policy_sha256','lexical_data_sha256','contract_sha256'])if(String(cc[k]??'')!==String(expectedContract[k]??'')){reasons.push('expected_contract_mismatch');break;}}
  if(typeof fileSha==='function'){for(const [rel,h] of [...Object.entries(cc.policy_hashes||{}),...Object.entries(cc.lexical_data_hashes||{})]){let got='';try{got=fileSha(rel);}catch{got='';}if(got!==h){reasons.push(`snapshot_file_mismatch:${rel}`);break;}}if(!Object.keys(cc.policy_hashes||{}).length)reasons.push('snapshot_policy_files_missing_from_contract');}
  if(runIntentSha&&String(intent.intent_sha256||'')!==String(runIntentSha))reasons.push('run_intent_sha_mismatch');
  if(runContractSha&&String(cc.contract_sha256||'')!==String(runContractSha))reasons.push('run_contract_sha_mismatch');
  return {bound:reasons.length===0,reasons};
}
function stripPrivate(span){const o={...span};delete o.__candidates;delete o.__naming_mode;return o;}

export function interpretGenericBriefV2(root,{brief='',ideas=[],avoid_terms=[],direction='balanced'}={}){
  const lexicon=loadStandardInterpretationLexiconV1(root),raw={brief:String(brief??''),ideas:Array.isArray(ideas)?ideas.map(x=>String(x??'')):[],avoid_terms:Array.isArray(avoid_terms)?avoid_terms.map(x=>String(x??'')):[],direction:String(direction||'balanced')},briefPack=buildFieldSpans({text:raw.brief,field:'brief',fieldIndex:0,lexicon}),ideaPacks=raw.ideas.map((x,i)=>buildFieldSpans({text:x,field:'ideas',fieldIndex:i,lexicon})),avoidPacks=raw.avoid_terms.map((x,i)=>buildFieldSpans({text:x,field:'avoid',fieldIndex:i,lexicon,allNegative:true})),allPacks=[briefPack,...ideaPacks,...avoidPacks],allSpans=allPacks.flatMap(p=>p.spans),relations=buildRelations(briefPack,ideaPacks),senseDecisions=[];
  for(const s of allSpans){if(s.span_type==='request_wrapper')continue;senseDecisions.push(senseDecisionForSpan(s,s.__candidates||[],s.role,s.__naming_mode||''));}
  const explicit_concepts=ideaPacks.map((p,i)=>({id:`idea_${i+1}`,display:raw.ideas[i],authority:'explicit_user_idea',span_ids:p.spans.filter(s=>s.span_type==='token').map(s=>s.id),tokens:p.tokens.map(t=>t.norm)}));
  const explicitAvoidSpans=avoidPacks.flatMap(p=>p.spans.filter(s=>s.span_type==='token')),explicitAvoidFormRecords=explicitAvoidSpans.flatMap(s=>avoidFormsForSpanV1(s).map(f=>({...f,from:norm(s.surface),scope:'explicit_avoid'}))),avoidNorm=new Set([...avoidPacks.flatMap(p=>p.tokens.map(t=>t.norm)),...explicitAvoidFormRecords.map(f=>f.form)]),literalBrief=briefPack.spans.filter(s=>s.span_type==='token'&&s.polarity==='positive'&&!['request','exclusion'].includes(s.role)&&!STRUCTURAL_WORDS.has(norm(s.surface))&&!COMPATIBILITY_PROJECTION_NOISE.has(norm(s.surface))).map(s=>norm(s.surface)).filter(Boolean),literalIdeas=ideaPacks.flatMap(p=>p.tokens.map(t=>t.norm)).filter(Boolean),literal_roots=[...new Set([...literalIdeas,...literalBrief])].filter(x=>!avoidNorm.has(x));
  const desired_traits=[...new Set(briefPack.spans.filter(s=>s.span_type==='token'&&s.role==='trait'&&s.polarity==='positive').map(s=>norm(s.surface)).filter(Boolean))],explicitAvoidTokens=[...new Set(avoidPacks.flatMap(p=>p.tokens.map(t=>t.norm)).filter(Boolean))],positiveBriefSet=new Set(literalBrief),briefNegative=briefPack.spans.filter(s=>s.span_type==='token'&&s.polarity==='negative'&&!STRUCTURAL_WORDS.has(norm(s.surface))&&!COMPATIBILITY_PROJECTION_NOISE.has(norm(s.surface))).map(s=>norm(s.surface)).filter(Boolean),avoids=[...new Set([...explicitAvoidTokens,...briefNegative.filter(x=>!positiveBriefSet.has(x))])],positiveBriefForms=new Set(briefPack.spans.filter(s=>s.span_type==='token'&&s.polarity==='positive').flatMap(s=>[norm(s.surface),...(s.lemma_candidates||[]).map(c=>norm(c.normalized||c.lemma))])),negativeAvoidFormRecords=briefPack.spans.filter(s=>s.span_type==='token'&&s.polarity==='negative'&&avoids.includes(norm(s.surface))).flatMap(s=>avoidFormsForSpanV1(s).filter(f=>f.kind!=='literal'&&!positiveBriefForms.has(f.form)).map(f=>({...f,from:norm(s.surface),scope:'brief_negative'}))),derivedAvoidForms=[...explicitAvoidFormRecords,...negativeAvoidFormRecords].filter(f=>f.kind!=='literal'),avoidForms=avoidFormsV1(avoids,derivedAvoidForms.map(f=>f.form)),avoidDerivedForms=avoidForms.filter(f=>!avoids.includes(f)),avoidPositiveConflicts=explicitAvoidFormRecords.filter(f=>f.kind!=='literal'&&positiveBriefForms.has(f.form)).map(f=>({form:f.form,from:f.from,kind:f.kind})),category=[...new Set(briefPack.spans.filter(s=>s.span_type==='token'&&s.role==='category'&&s.polarity==='positive'&&!COMPATIBILITY_PROJECTION_NOISE.has(norm(s.surface))).map(s=>norm(s.surface)).filter(Boolean))];
  const roles=Object.fromEntries(GENERIC_BRIEF_V2_POLICY.role_ids.map(r=>[r,allSpans.filter(s=>s.role===r).map(s=>s.id)])),ambiguous=senseDecisions.filter(x=>x.state==='AMBIGUOUS').map(x=>x.span_id),unknown=senseDecisions.filter(x=>x.state==='UNKNOWN').map(x=>x.span_id),cacheContract=buildStandardIntentCacheContractV2(root,raw),raw_input_sha256=cacheContract.raw_input_sha256,lexical_data_sha256=cacheContract.lexical_data_sha256;
  const out={interpreter_id:GENERIC_BRIEF_V2_POLICY.interpreter_id,schema_version:GENERIC_BRIEF_V2_POLICY.schema_version,raw_input_sha256,policy_sha256:cacheContract.policy_sha256,lexical_data_sha256,cache_contract:cacheContract,raw_input:raw,spans:allSpans.map(stripPrivate),roles,relations,sense_decisions:senseDecisions,explicit_concepts,literal_roots,inferred_concepts:[],compatibility_projection:{search_roots:literal_roots,prose_roots:[...new Set(literalBrief)],explicit_root_tokens:[...new Set(literalIdeas)],explicit_concepts,desired_traits,avoid_terms:avoids,avoid_forms:avoidForms,avoid_derived_forms:avoidDerivedForms,category_hints:category,direction:raw.direction},diagnostics:{ambiguous_spans:ambiguous,unknown_spans:unknown,unresolved_scope:[],dropped_by_budget:[],lexicon_stats:lexicon.stats,avoid_normalization:{policy:'avoid_match_provenance_v2',match_rules:AVOID_MATCH_RULES_V2,literal_terms:avoids,added_forms:derivedAvoidForms.filter(f=>avoidDerivedForms.includes(f.form)).filter((f,i,a)=>a.findIndex(g=>g.form===f.form)===i).map(f=>({form:f.form,from:f.from,kind:f.kind,scope:f.scope,match:'exact_only'})),explicit_avoid_forms_matching_positive_brief_words:avoidPositiveConflicts},phrase_span_count:allSpans.filter(s=>s.span_type==='lexical_phrase').length,model_used:false},policy:GENERIC_BRIEF_V2_POLICY};
  for(const k of Object.keys(out))if(!GENERIC_BRIEF_V2_INTENT_BASE_KEYS.includes(k))throw new Error(`generic_brief_v2 intent key not covered by content hash: ${k}`);
  out.intent_sha256=genericBriefV2IntentShaV1(out);return out;
}

export function summarizeGenericBriefV2(intent){const byId=new Map((intent?.spans||[]).map(s=>[s.id,s]));return {status:(intent?.spans||[]).length?'EXTRACTED':'EMPTY',roots:(intent?.literal_roots||[]).slice(0,12),traits:(intent?.compatibility_projection?.desired_traits||[]).slice(0,8),avoids:(intent?.compatibility_projection?.avoid_terms||[]).slice(0,8),categories:(intent?.compatibility_projection?.category_hints||[]).slice(0,8),ambiguous:(intent?.diagnostics?.ambiguous_spans||[]).slice(0,8).map(id=>byId.get(id)?.surface||id),unknown:(intent?.diagnostics?.unknown_spans||[]).slice(0,8).map(id=>byId.get(id)?.surface||id),intent_sha256:String(intent?.intent_sha256||'')};}
