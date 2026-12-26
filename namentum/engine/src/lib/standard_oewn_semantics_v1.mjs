import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import {clamp} from './text.mjs';

const MANIFEST_REL='data/generic/oewn/OEWN_2025_GRAPH_V1.manifest.json';
const RUNTIME_NAME='OEWN_2025_STANDARD_RUNTIME_V1.jsonl.gz';
const LEMMA_NAME='OEWN_2025_LEMMA_SENSES_V1.jsonl.gz';
const norm=x=>String(x||'').toLowerCase().trim().replace(/\s+/g,' ');
const surfaceKey=x=>norm(x).replace(/[^a-z0-9]+/g,'');
const phraseKey=x=>norm(x).replace(/[^a-z0-9 ]+/g,'').replace(/\s+/g,' ').trim();
const words=x=>phraseKey(x).split(' ').filter(t=>t.length>=3);
function tokenVariants(x){
  const w=surfaceKey(x),out=new Set();if(!w)return out;out.add(w);
                                                                                        
                                                                                
  if(w.endsWith('ies')&&w.length>5)out.add(w.slice(0,-3)+'y');
  else if(w.endsWith('s')&&w.length>4&&!w.endsWith('ss'))out.add(w.slice(0,-1));
  if(w.endsWith('ied')&&w.length>5)out.add(w.slice(0,-3)+'y');
  else if(w.endsWith('ed')&&w.length>5){const b=w.slice(0,-2);out.add(b);if(!b.endsWith('i'))out.add(b+'e');}
  if(w.endsWith('ing')&&w.length>6){const b=w.slice(0,-3);out.add(b);out.add(b+'e');if(/(.)\1$/.test(b))out.add(b.slice(0,-1));}
  return out;
}
function tokenVariantSet(xs){const out=new Set();for(const x of xs||[])for(const v of tokenVariants(x))out.add(v);return out;}
function briefNgrams(intent,root){
  const toks=words(intent?.brief||''),out=new Set();
  for(const g of intent?.explicit_concepts||[]){const q=phraseKey(g.display||g.key||'');if(q.includes(' '))out.add(q);}
  for(let n=2;n<=4;n++)for(let i=0;i+n<=toks.length;i++){const q=toks.slice(i,i+n).join(' ');if(tokenVariantSet(toks.slice(i,i+n)).has(root))out.add(q);}
  return out;
}
const shaFile=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
let CACHE=null,CACHE_ROOT='';

export const STANDARD_OEWN_SEMANTIC_POLICY_V1=Object.freeze({
  max_depth:1,max_rows_per_root:120,max_rows_per_relation:32,
                                                                                    
                                                                                        
  positive_synset_relations:Object.freeze({hyponym:.82,hypernym:.66,similar:.82,also:.72,attribute:.76,mero_part:.80,holo_part:.76,mero_member:.76,holo_member:.72,mero_substance:.72,holo_substance:.68,entails:.68,is_entailed_by:.64,causes:.68,is_caused_by:.64}),
  positive_sense_relations:Object.freeze({derivation:.84,pertainym:.80,participle:.72,also:.72,similar:.78}),
  same_synset:.94,
  generic_target_terms:Object.freeze(['entity','physicalentity','abstraction','object','whole','thing','unit','matter','act','event','state'])
});

function ambiguityFactor(count){const n=Math.max(1,Number(count||1));return clamp(1/(1+.11*(n-1)),.34,1);}
function projectRelationScore(base,senseCount,depth=1){const a=ambiguityFactor(senseCount),d=depth<=1?1:.76;return clamp(.5+(Number(base)-.5)*a*d);}
function relationBase(rel,kind,policy=STANDARD_OEWN_SEMANTIC_POLICY_V1){if(rel==='same_synset')return policy.same_synset;if(kind==='sense')return policy.positive_sense_relations[rel];return policy.positive_synset_relations[rel];}
                                                                                       
                                                                                      
                                                                                       
                                                                                                
function namingMaterialRelationV1(rel,kind){if(kind==='synset'&&rel==='hyponym')return {eligible:false,reason:'taxonomic_descendant_evidence_only'};return {eligible:true,reason:'direct_semantic_material_relation'};}
function parseRuntime(p){const out=new Map(),text=zlib.gunzipSync(fs.readFileSync(p)).toString('utf8');for(const line of text.split('\n')){if(!line)continue;const r=JSON.parse(line);out.set(r.term,r);}return out;}
function parseLemmaIndex(p){const out=new Map(),text=zlib.gunzipSync(fs.readFileSync(p)).toString('utf8');for(const line of text.split('\n')){if(!line)continue;const r=JSON.parse(line),k=surfaceKey(r.lemma);if(!k)continue;const n=Array.isArray(r.senses)?r.senses.length:0,prev=out.get(k)||0;if(n>prev)out.set(k,n);}return out;}

export function loadStandardOewnGraphV1(root){
  const abs=path.resolve(root);if(CACHE&&CACHE_ROOT===abs)return CACHE;
  const mp=path.join(abs,MANIFEST_REL);if(!fs.existsSync(mp))throw new Error('STANDARD OEWN graph manifest missing; semantic evidence fails closed.');
  const manifest=JSON.parse(fs.readFileSync(mp,'utf8'));if(manifest.status!=='STANDARD_RESEARCH_GRAPH_READY')throw new Error(`STANDARD OEWN graph not ready: ${manifest.status||'UNKNOWN'}`);
                                                                                    
                                                                                      
  for(const o of Object.values(manifest.outputs||{})){const p=path.join(abs,o.path||'');if(!fs.existsSync(p))throw new Error(`STANDARD OEWN graph data missing: ${o.path}`);if(shaFile(p)!==o.sha256)throw new Error(`STANDARD OEWN graph hash mismatch: ${o.path}`);}
  const runtime=manifest.outputs?.[RUNTIME_NAME],lemmaAsset=manifest.outputs?.[LEMMA_NAME];if(!runtime)throw new Error('STANDARD OEWN runtime projection missing from manifest.');if(!lemmaAsset)throw new Error('STANDARD OEWN lemma authority missing from manifest.');
  const byTerm=parseRuntime(path.join(abs,runtime.path)),lemmaIndex=parseLemmaIndex(path.join(abs,lemmaAsset.path));
  CACHE={manifest,byTerm,lemmaIndex,stats:{runtime_terms:byTerm.size,lexical_lemmas:lemmaIndex.size,lemmas:Number(manifest.counts?.lemmas||0),synsets:Number(manifest.counts?.synsets||0),senses:Number(manifest.counts?.senses||0),relations:Number(manifest.counts?.total_relations||0),runtime_edges:Number(manifest.counts?.runtime_edges||0)}};CACHE_ROOT=abs;return CACHE;
}

export function oewnLexicalAttestationV1(graph,term){const k=surfaceKey(term),n=Number(graph?.lemmaIndex?.get(k)||0);return {attested:n>0,lemma:k,sense_count:n,source:n>0?'OEWN_2025_LEMMA_AUTHORITY':''};}
export function oewnLemmaEvidenceV1(graph,term){const k=surfaceKey(term),r=graph?.byTerm?.get(k),lex=oewnLexicalAttestationV1(graph,k);return r?{known:true,semantic_runtime:true,lemma:k,sense_count:Number(r.sense_count||lex.sense_count||0)}:lex.attested?{known:true,semantic_runtime:false,lemma:k,sense_count:lex.sense_count}:{known:false,semantic_runtime:false,lemma:k,sense_count:0};}

function explicitConceptsForRoot(intent,root){return (intent?.explicit_concepts||[]).map(g=>({display:phraseKey(g.display||g.key||''),tokens:(g.tokens||[]).map(surfaceKey).filter(Boolean)})).filter(g=>g.tokens.includes(root));}
function rawUppercaseSupport(intent,root){const u=root.toUpperCase();if(!root||u===root)return false;const source=[String(intent?.brief||''),...(intent?.explicit_concepts||[]).map(x=>String(x.display||''))].join(' ');return new RegExp(`(^|[^A-Za-z0-9])${u.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}([^A-Za-z0-9]|$)`).test(source);}
function senseMeta(seed){return (seed?.sense_meta||[]).map(x=>({id:String(x[0]||''),synset:String(x[1]||''),pos:String(x[2]||''),lexfile:String(x[3]||''),original:String(x[4]||''),definition:String(x[5]||'')}));}
function phraseCueMap(seed){const m=new Map();for(const x of seed?.phrase_cues||[])m.set(String(x[0]||''),new Set(x.slice(1).map(phraseKey).filter(Boolean)));return m;}
function neighborTermsBySense(seed){const m=new Map();for(const x of seed?.neighbors||[]){const id=String(x[3]||'');if(!m.has(id))m.set(id,new Set());m.get(id).add(surfaceKey(x[0]));}return m;}

                                                                                      
                                                                                         
                                                                                      
                                                                               
export function oewnContextualSenseSelectionV1(seed,rootTerm,intent={}){
  const root=surfaceKey(rootTerm),meta=senseMeta(seed);if(!seed||!meta.length)return {applicable:false,reason:'sense_metadata_unavailable',selected_ids:[],selected_synsets:[],original_sense_count:Number(seed?.sense_count||0),effective_sense_count:Number(seed?.sense_count||0),confidence:0,evidence:[]};
  const phrases=phraseCueMap(seed),near=neighborTermsBySense(seed),concepts=explicitConceptsForRoot(intent,root),explicitPhraseSet=new Set(concepts.map(x=>x.display).filter(x=>x.includes(' '))),briefPhraseSet=briefNgrams(intent,root),otherBriefRoots=(intent?.search_roots||[]).filter(x=>!tokenVariants(x).has(root)),contextRoots=tokenVariantSet(otherBriefRoots),upperSupported=rawUppercaseSupport(intent,root),scored=[];
  let nounHead=false,nounModifier=false;for(const g of concepts){const ts=(g.tokens||[]).map(surfaceKey).filter(Boolean);const i=ts.indexOf(root);if(i===ts.length-1&&ts.length>1)nounHead=true;else if(i>=0&&ts.length>1)nounModifier=true;}
  for(const m of meta){
    const cues=phrases.get(m.id)||new Set(),neighbors=near.get(m.id)||new Set(),def=tokenVariantSet(words(m.definition)),cueTokens=new Set();for(const q of cues)for(const v of tokenVariantSet(words(q)))cueTokens.add(v);
    const isUpper=m.original.length>=2&&m.original===m.original.toUpperCase()&&/[A-Z]/.test(m.original),unsupportedUpper=isUpper&&!upperSupported;let score=.50;const evidence=[];let exactPhrase=false,directMatches=0,definitionMatches=0,cueMatches=0;
    for(const q of new Set([...explicitPhraseSet,...briefPhraseSet]))if(cues.has(q)){exactPhrase=true;score+=.52;evidence.push(`exact_phrase:${q}`);}
    for(const t of contextRoots)if(cueTokens.has(t)){cueMatches++;if(cueMatches===1)score+=.28;else if(cueMatches<=3)score+=.10;evidence.push(`phrase_context:${t}`);}
    for(const t of contextRoots)if(neighbors.has(t)){directMatches++;if(directMatches===1)score+=.14;else if(directMatches<=3)score+=.06;evidence.push(`brief_root_neighbor:${t}`);}
    for(const t of contextRoots)if(def.has(t)){definitionMatches++;if(definitionMatches===1)score+=.10;else if(definitionMatches<=2)score+=.05;evidence.push(`definition_overlap:${t}`);}
    if(nounHead){if(m.pos==='n'){score+=.10;evidence.push('explicit_phrase_head_noun');}else if(m.pos==='v'){score-=.05;}}
    else if(nounModifier){if(m.pos==='n'||m.pos==='a'){score+=.06;evidence.push('explicit_phrase_modifier_nominal');}else if(m.pos==='v'){score-=.03;}}
    if(unsupportedUpper){score-=.45;evidence.push(`case_mismatch:${m.original}`);}scored.push({...m,score:clamp(score),exactPhrase,directMatches,definitionMatches,cueMatches,unsupportedUpper,evidence});
  }
  const viable=scored.filter(x=>!x.unsupportedUpper||scored.every(y=>y.unsupportedUpper)),sorted=[...viable].sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)),best=sorted[0],second=sorted[1],margin=best?best.score-Number(second?.score??.5):0;let selected=viable,reason='sense_ambiguous_preserved',confidence=0,applicable=false;
  if(viable.length===1&&viable.length<meta.length){selected=viable;reason='lexical_case_disambiguation';confidence=.92;applicable=true;}
  else if(best?.exactPhrase){selected=sorted.filter(x=>x.exactPhrase||x.score>=best.score-.04);reason='explicit_multiword_oewn_context';confidence=.96;applicable=true;}
  else if(best&&(best.cueMatches>0||best.directMatches>0||best.definitionMatches>0)&&best.score>=.72&&margin>=.10){selected=sorted.filter(x=>x.score>=best.score-.04);reason='brief_oewn_context';confidence=clamp(.64+margin);applicable=true;}
  else if(viable.length<meta.length){selected=viable;reason='lexical_case_filter_only';confidence=viable.length===1?.92:.42;applicable=viable.length===1;}
  const evidence=[...new Set(selected.flatMap(x=>x.evidence))].slice(0,12);return {applicable,reason,selected_ids:selected.map(x=>x.id),selected_synsets:[...new Set(selected.map(x=>x.synset))],original_sense_count:meta.length,effective_sense_count:selected.length,confidence,evidence,scored:sorted.map(x=>({id:x.id,synset:x.synset,pos:x.pos,lexfile:x.lexfile,score:Number(x.score.toFixed(6)),evidence:x.evidence}))};
}

function edgeAllowedBySelection(edge,selection){if(!selection?.applicable)return true;return selection.selected_ids.includes(String(edge?.[3]||''));}
export function oewnSemanticNeighborhoodV1(graph,rootTerm,bank,{policy=STANDARD_OEWN_SEMANTIC_POLICY_V1,intent={}}={}){
  const root=surfaceKey(rootTerm),seed=graph?.byTerm?.get(root);if(!seed)return {root,known:false,sense_count:0,effective_sense_count:0,sense_selection:{applicable:false,reason:'lemma_unknown'},rows:[],contrasts:[]};
  const selection=oewnContextualSenseSelectionV1(seed,rootTerm,intent),originalSenseCount=Math.max(1,Number(seed.sense_count||1)),semanticExpansionAllowed=selection.applicable||originalSenseCount<=2,senseCount=Math.max(1,Number(selection.effective_sense_count||seed.sense_count||1)),out=[],perRelation=new Map();for(const x of semanticExpansionAllowed?(seed.neighbors||[]):[]){if(!edgeAllowedBySelection(x,selection))continue;const [term,relation,kind,sourceSense,sourceSynset,targetSynset]=x,key=surfaceKey(term),base=relationBase(relation,kind,policy);if(base===undefined||!key||key===root||policy.generic_target_terms.includes(key)||!bank?.byTerm?.has(key))continue;const rk=`${kind}:${relation}`,count=perRelation.get(rk)||0;if(count>=policy.max_rows_per_relation)continue;perRelation.set(rk,count+1);const score=projectRelationScore(base,senseCount,relation==='same_synset'?0:1),material=namingMaterialRelationV1(relation,kind);out.push({...bank.byTerm.get(key),__project_relation_applicable:true,__project_relation_type:`oewn_${relation}`,__project_relation_root:root,__project_relation_score:score,__project_relation_evidence:`${root}[${sourceSense||sourceSynset}] -${relation}-> ${key}[${targetSynset||''}]`,__semantic_material_eligible:material.eligible,__semantic_material_reason:material.reason,__oewn_relation_kind:kind,__oewn_relation_depth:relation==='same_synset'?0:1,__oewn_source_sense:sourceSense||'',__oewn_source_synset:sourceSynset||'',__oewn_target_synset:targetSynset||'',__oewn_root_sense_count:Number(seed.sense_count||1),__oewn_effective_sense_count:senseCount,__oewn_sense_selection_reason:selection.reason,__oewn_sense_selection_confidence:Number(selection.confidence||0),__oewn_ambiguity_factor:ambiguityFactor(senseCount)});}
  out.sort((a,b)=>Number(b.__project_relation_score)-Number(a.__project_relation_score)||a.term.localeCompare(b.term));const contrasts=(semanticExpansionAllowed?(seed.contrasts||[]):[]).filter(x=>!selection.applicable||selection.selected_ids.includes(String(x[2]||''))).map(x=>({term:surfaceKey(x[0]),relation:x[1],source_sense:x[2],target_sense:x[3]}));const rows=out.slice(0,policy.max_rows_per_root),material_rows=rows.filter(x=>x.__semantic_material_eligible!==false);return {root,known:true,sense_count:Number(seed.sense_count||1),effective_sense_count:senseCount,sense_selection:selection,semantic_expansion_allowed:semanticExpansionAllowed,semantic_expansion_reason:semanticExpansionAllowed?(selection.applicable?'contextual_sense_selected':'bounded_low_polysemy'):'ambiguous_polysemy_fail_closed',rows,material_rows,contrasts};
}

export function oewnSemanticNeighborhoodForRootsV1(graph,roots,bank,options={}){const all=[],materialAll=[],diagnostics=[];for(const r of [...new Set((roots||[]).map(surfaceKey).filter(Boolean))]){const q=oewnSemanticNeighborhoodV1(graph,r,bank,options);diagnostics.push({root:q.root,known:q.known,sense_count:q.sense_count,effective_sense_count:q.effective_sense_count,row_count:q.rows.length,material_row_count:(q.material_rows||[]).length,contrast_count:q.contrasts.length,sense_selection_reason:q.sense_selection?.reason||'',sense_selection_confidence:Number(q.sense_selection?.confidence||0),sense_selection_evidence:q.sense_selection?.evidence||[],semantic_expansion_allowed:q.semantic_expansion_allowed===true,semantic_expansion_reason:q.semantic_expansion_reason||''});all.push(...q.rows);materialAll.push(...(q.material_rows||[]));}const bestRows=xs=>{const best=new Map();for(const r of xs){const p=best.get(r.term);if(!p||Number(r.__project_relation_score)>Number(p.__project_relation_score))best.set(r.term,r);}return [...best.values()].sort((a,b)=>Number(b.__project_relation_score)-Number(a.__project_relation_score)||a.term.localeCompare(b.term));};return {rows:bestRows(all),material_rows:bestRows(materialAll),diagnostics};}

function allowedSynsets(selection){return selection?.applicable?new Set(selection.selected_synsets||[]):null;}
function directPairHit(fromSeed,toTerm,fromSelection,toSelection){const target=surfaceKey(toTerm),targetSynsets=allowedSynsets(toSelection);for(const x of fromSeed?.neighbors||[]){if(surfaceKey(x[0])!==target||!edgeAllowedBySelection(x,fromSelection))continue;const targetSynset=String(x[5]||'');if(targetSynsets&&targetSynset&&!targetSynsets.has(targetSynset))continue;return x;}return null;}
export function oewnPairRelationV1(graph,a,b,{policy=STANDARD_OEWN_SEMANTIC_POLICY_V1,intent={}}={}){
  const A=surfaceKey(a),B=surfaceKey(b),ra=graph?.byTerm?.get(A),rb=graph?.byTerm?.get(B);if(!ra||!rb||A===B)return {applicable:false,score:null,reason:'oewn_pair_relation_unknown',relation:'',evidence:'',sense_count_a:Number(ra?.sense_count||0),sense_count_b:Number(rb?.sense_count||0)};
  const sa=oewnContextualSenseSelectionV1(ra,a,intent),sb=oewnContextualSenseSelectionV1(rb,b,intent),aTrusted=sa.applicable||Number(ra.sense_count||0)<=2,bTrusted=sb.applicable||Number(rb.sense_count||0)<=2;
                                                                                              
                                                                                               
                                                                                               
                                                                                               
                                                                          
  const briefRoots=tokenVariantSet(intent?.search_roots||[]),aBriefRoot=briefRoots.has(A),bBriefRoot=briefRoots.has(B);
  const forward=aTrusted&&(!bBriefRoot||bTrusted)?directPairHit(ra,B,sa,sb):null,reverse=bTrusted&&(!aBriefRoot||aTrusted)?directPairHit(rb,A,sb,sa):null,hit=forward||reverse;
  if(!hit){const ambiguousBriefTarget=(aBriefRoot&&!aTrusted&&bTrusted)||(bBriefRoot&&!bTrusted&&aTrusted),reason=ambiguousBriefTarget?'oewn_pair_ambiguous_brief_target_unknown':(!aTrusted&&!bTrusted)?'oewn_pair_ambiguous_source_unknown':'oewn_pair_relation_unknown';return {applicable:false,score:null,reason,relation:'',evidence:'',sense_count_a:Number(ra.sense_count||0),sense_count_b:Number(rb.sense_count||0),effective_sense_count_a:Number(sa.effective_sense_count||ra.sense_count||0),effective_sense_count_b:Number(sb.effective_sense_count||rb.sense_count||0),sense_selection_a:sa.reason,sense_selection_b:sb.reason};}
  const from=forward?A:B,to=forward?B:A,[term,relation,kind,sourceSense,sourceSynset,targetSynset]=hit,base=relationBase(relation,kind,policy);if(base===undefined)return {applicable:false,score:null,reason:'oewn_pair_relation_unknown',relation:'',evidence:'',sense_count_a:Number(ra.sense_count||0),sense_count_b:Number(rb.sense_count||0)};
  const ca=Math.max(1,Number(sa.effective_sense_count||ra.sense_count||1)),cb=Math.max(1,Number(sb.effective_sense_count||rb.sense_count||1)),amb=Math.sqrt(ambiguityFactor(ca)*ambiguityFactor(cb)),score=clamp(.5+(base-.5)*amb);return {applicable:true,score,reason:'oewn_direct_semantic_relation',relation,evidence:`${from}[${sourceSense||sourceSynset}] -${relation}-> ${to}[${targetSynset||''}]`,direction:forward?'a_to_b':'b_to_a',sense_count_a:Number(ra.sense_count||0),sense_count_b:Number(rb.sense_count||0),effective_sense_count_a:ca,effective_sense_count_b:cb,sense_selection_a:sa.reason,sense_selection_b:sb.reason};
}

                                                                                        
export {loadStandardOewnGraphV2,oewnContextualSenseSelectionV2,oewnContextualSensePassesV2,oewnSemanticNeighborhoodV2,oewnPairRelationV2,STANDARD_OEWN_SEMANTIC_POLICY_V2} from './standard_oewn_semantics_v2.mjs';
