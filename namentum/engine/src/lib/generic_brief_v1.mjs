import crypto from 'node:crypto';

                                                                                        
                                                                                 
                                                                                   
const STOP=new Set(`a an and are as at be been being but by can company could create creating for from had has have help helps how i if in into is it its make makes making may me might my name naming need needs needed new no not of on or our ours product service software platform tool system solution brand business app application project should something feel busy everyday mobile the their them this those to too under up us use used user users using very was we want wants wanted were what when where which who why will with would you your
  do does did doing done having he her here hers herself him himself his itself just nor ourselves than that theirs themselves then there these they whatever whenever wherever whether whichever whoever whom whose because although though however whereas therefore else also really much many any some such each either neither both another other same only own able about around like eg etc lets allow allows allowing enable enables enabling provide provides providing offer offers offering designed built based via per across throughout within during before after between among through things thing several multiple different various get gets got getting keep keeps keeping stay stays staying build builds building one full`.split(/\s+/));
const CATEGORY_WORDS=new Set(`app application agency brand business cafe company marketplace platform product restaurant service shop software store studio tool`.split(/\s+/));
const TRAITS=new Set(`bold calm clean clever confident dependable elegant energetic friendly fun human innovative intelligent modern playful premium professional reliable simple sophisticated strong trustworthy warm youthful capable serious precise minimal fast quiet technical scientific refined luxury quirky cheerful credible practical memorable fresh meaningful timeless personal`.split(/\s+/));
const AVOID_MARKERS=new Set(['avoid','avoiding','without','not','never']);
const CONTRAST_MARKERS=new Set(['but','however','yet','instead','rather','whereas']);
const META_STYLE_CUES=new Set(['feel','feels','feeling','sound','sounds','sounding','look','looks','looking','seem','seems','seeming','appear','appears','appearing']);
const HYPHEN_META_SUFFIXES=new Set(['like','style','styled','based','oriented','focused','driven','centric','centered','centred','forward','first','heavy']);
const KEEP_SHORT=new Set(['ai','vr','xr','3d','b2b','b2c']);
const COHERENT_HYPHEN_DESCRIPTORS=new Set(['old-fashioned']);
const AUDIENCE_GENERIC_NOUNS=new Set(['people']);
const uniq=xs=>[...new Set(xs.filter(Boolean))];
const hash=o=>crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex');
const tokenKey=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,'').trim();
function normalizeContractions(text){return String(text||'').toLowerCase().normalize('NFKD').replace(/[’]/g,"'")
  .replace(/\bwon't\b/g,'will not').replace(/\bcan't\b/g,'can not').replace(/\bcannot\b/g,'can not')
  .replace(/\b(should|would|could|must|do|does|did|is|are|was|were|has|have|had)n't\b/g,'$1 not')
  .replace(/\b(i'm)\b/g,'i am').replace(/\b(we|they|you)'re\b/g,'$1 are').replace(/\b(it|that|there)'s\b/g,'$1 is')
  .replace(/\b(i|we|they|you)'ve\b/g,'$1 have').replace(/\b(i|we|they|you)'ll\b/g,'$1 will');}
const phraseTokens=text=>normalizeContractions(text).replace(/[']/g,'').match(/[a-z0-9]+/g)||[];
function validRoot(t,{explicit=false}={}){if(!t||/^[0-9]+$/.test(t))return false;if(t.length<3&&!KEEP_SHORT.has(t))return false;return explicit||!STOP.has(t);}
function conceptObject(raw,index){const display=String(raw||'').trim().replace(/\s+/g,' '),tokens=uniq(phraseTokens(display).map(tokenKey).filter(t=>validRoot(t,{explicit:true})));if(!display||!tokens.length)return null;return {id:`concept_${index+1}`,display,key:tokens.join(' '),tokens};}
function scanProse(text){
  const src=normalizeContractions(text),raw=src.match(/[a-z0-9]+(?:-[a-z0-9]+)*|[.!?;]/g)||[],out=[];
  for(const item of raw){
    if(/^[.!?;]$/.test(item)){out.push({type:'boundary',value:item});continue;}
    if(COHERENT_HYPHEN_DESCRIPTORS.has(item)){out.push({type:'descriptor',value:item});continue;}
    const parts=item.split('-').filter(Boolean);
    if(parts.length>1&&parts[0]==='non')out.push({type:'word',value:'not',synthetic:true});
    const body=(parts.length>1&&parts[0]==='non'?parts.slice(1):parts).filter((x,i,a)=>!(i===a.length-1&&HYPHEN_META_SUFFIXES.has(x)));
    for(const value of body)out.push({type:'word',value,hyphenated:parts.length>1});
  }
  return out;
}

export function interpretGenericBriefV1(text,{explicitRoots=[],avoidTerms=[],maxRoots=24,maxTraits=12,maxAvoid=20}={}){
  const brief=String(text||'').trim(),avoid=[],traits=[],roots=[],category=[],ignored=[];let negBudget=0,negSeen=0,prev='';
  const phraseTraits=[];
  const scanBrief=brief.replace(/\beasy\s+to\s+(?:remember|recall)\b/gi,'memorable');
  if(scanBrief!==brief)phraseTraits.push('memorable');
  for(const piece of scanProse(scanBrief)){
    if(piece.type==='boundary'){negBudget=0;negSeen=0;prev='';continue;}
    if(piece.type==='descriptor'){const d=String(piece.value||'').toLowerCase();if(negBudget>0){avoid.push(d);negSeen++;negBudget--;}else ignored.push(d);prev=d;continue;}
    const t=tokenKey(piece.value);if(!t)continue;
    if(CONTRAST_MARKERS.has(t)){negBudget=0;negSeen=0;prev=t;continue;}
    if(AVOID_MARKERS.has(t)){negBudget=6;negSeen=0;prev=t;continue;}
                                                                                              
    if(negBudget>0&&negSeen>0&&t==='with'&&prev==='and'){negBudget=0;negSeen=0;prev=t;continue;}
                                                                                                   
    if(negBudget>0&&negSeen>0&&['should','want','wants','wanted','need','needs','needed'].includes(t)){negBudget=0;negSeen=0;prev=t;continue;}
    const isNeg=negBudget>0;
                                                                                               
                                                                                                 
                                                                            
    if(META_STYLE_CUES.has(t)&&((isNeg&&negSeen===0)||['should','must','want','wants','wanted','need','needs','needed'].includes(prev))){ignored.push(t);prev=t;continue;}
    if(CATEGORY_WORDS.has(t)){
      if(isNeg){avoid.push(t);negSeen++;negBudget--;}else category.push(t);
      prev=t;continue;
    }
    if(AUDIENCE_GENERIC_NOUNS.has(t)&&['for','helps','help'].includes(prev)){ignored.push(t);prev=t;continue;}
    if(t==='overly'){ignored.push(t);prev=t;continue;}
    if(TRAITS.has(t)){
      (isNeg?avoid:traits).push(t);if(isNeg){negSeen++;negBudget--;}
      prev=t;continue;
    }
    if(!validRoot(t)){ignored.push(t);prev=t;continue;}
    (isNeg?avoid:roots).push(t);if(isNeg){negSeen++;negBudget--;}
    prev=t;
  }
  for(const t of phraseTraits)traits.push(t);
  const proseRoots=uniq(roots);
  const explicitConcepts=uniq((explicitRoots||[]).map(x=>String(x||'').trim()).filter(Boolean)).map(conceptObject).filter(Boolean);
  const explicitRootTokens=uniq(explicitConcepts.flatMap(c=>c.tokens));
  for(const c of explicitConcepts)for(const t of c.tokens)roots.push(t);
                                                                                                      
  for(const x of avoidTerms||[])for(const t of phraseTokens(x).map(tokenKey))if(t)avoid.push(t);
  const avoidSet=new Set(avoid),cleanRoots=uniq([...explicitRootTokens,...proseRoots]).filter(x=>!avoidSet.has(x)).slice(0,maxRoots),cleanTraits=uniq(traits).filter(x=>!avoidSet.has(x)).slice(0,maxTraits),cleanAvoid=uniq(avoid).slice(0,maxAvoid);
  const out={schema_version:'1.5',interpreter_id:'generic_brief_v1',extraction_status:brief||explicitConcepts.length?'EXTRACTED':'EMPTY',brief,search_roots:cleanRoots,prose_roots:proseRoots.filter(x=>!avoidSet.has(x)).slice(0,maxRoots),explicit_root_tokens:explicitRootTokens.filter(x=>!avoidSet.has(x)).slice(0,maxRoots),explicit_concepts:explicitConcepts,desired_traits:cleanTraits,avoid_terms:cleanAvoid,category_hints:uniq(category).slice(0,8),relations:[],diagnostics:{ignored_prose_tokens:uniq(ignored).slice(0,40)},policy:{semantic_inference:'literal_bounded_only',multiword_concepts:'preserved_as_groups_and_component_tokens',alphanumeric_concepts:'preserved',explicit_concepts:'higher_source_priority_than_prose_roots',prose_noise_filter:'function_words_audience_noise_hyphen_meta_suffixes_v3',negative_scope:'bounded_clause_v2',project_history:'not_used',taste_history:'not_used',p2_relations:'not_used',llm_used:false}};
  out.intent_sha256=hash({interpreter_id:out.interpreter_id,schema_version:out.schema_version,brief:out.brief,search_roots:out.search_roots,prose_roots:out.prose_roots,explicit_root_tokens:out.explicit_root_tokens,explicit_concepts:out.explicit_concepts,desired_traits:out.desired_traits,avoid_terms:out.avoid_terms,category_hints:out.category_hints});return out;
}
export function summarizeGenericBriefV1(intent){return {status:intent?.extraction_status||'EMPTY',roots:(intent?.search_roots||[]).slice(0,10),concepts:(intent?.explicit_concepts||[]).map(x=>x.display).slice(0,8),traits:(intent?.desired_traits||[]).slice(0,8),avoids:(intent?.avoid_terms||[]).slice(0,8),message:(intent?.brief||(intent?.explicit_concepts||[]).length)?'Brief interpreted for generic naming search.':'Describe what you are naming to start.'};}
