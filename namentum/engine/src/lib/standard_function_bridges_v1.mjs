import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {interpretationPhraseKeyV1} from './standard_interpretation_lexicon_v1.mjs';
import {oewnContextualSenseSelectionV2,oewnSelectedFunctionalDerivationsV2} from './standard_oewn_semantics_v2.mjs';

const REL='data/generic/FUNCTION_BRIDGES_V1.json';
const EXPECTED=Object.freeze({
  identify:['identity','signature','mark'],discover:['quest','seek','path'],learn:['practice','skill','insight'],monitor:['trace','signal','gauge'],plan:['map','order','route'],repair:['mend','renew','restore'],preserve:['memory','record','archive'],verify:['proof','check','truth'],connect:['link','relay','bridge'],care:['care','shelter','comfort']
});
const stable=v=>{if(Array.isArray(v))return v.map(stable);if(v&&typeof v==='object'){const o={};for(const k of Object.keys(v).sort())o[k]=stable(v[k]);return o;}return v;};
const sha=v=>crypto.createHash('sha256').update(Buffer.from(typeof v==='string'?v:JSON.stringify(stable(v)))).digest('hex');
const norm=x=>interpretationPhraseKeyV1(x);
let CACHE=null,CACHE_ROOT='';
function fail(msg){throw new Error(`FunctionBridgeV1 invalid: ${msg}`);}
export function loadFunctionBridgesV1(root,{graph,bank}={}){
  const abs=path.resolve(root);if(CACHE&&CACHE_ROOT===abs)return CACHE;
  const p=path.join(abs,REL);if(!fs.existsSync(p))fail(`missing ${REL}`);const d=JSON.parse(fs.readFileSync(p,'utf8'));
  if(d.schema_version!=='1.0'||d.status!=='R34_FUNCTION_BRIDGES_FROZEN'||d.authority!=='owned_function_association')fail('header/status/authority mismatch');
  const body={...d};delete body.content_sha256;if(sha(body)!==String(d.content_sha256||''))fail('content_sha256 mismatch');
  const ids=(d.functions||[]).map(x=>String(x.id||''));if(ids.length!==10||new Set(ids).size!==10)fail('requires exactly 10 unique functions');
  for(const id of Object.keys(EXPECTED))if(!ids.includes(id))fail(`missing function ${id}`);for(const id of ids)if(!EXPECTED[id])fail(`unexpected function ${id}`);
  const allProps=[];const byId=new Map(),activationSenseToFunctions=new Map();
  for(const r of d.functions){const base={...r};delete base.source_hash;if(sha(base)!==String(r.source_hash||''))fail(`${r.id} source_hash mismatch`);if(r.authority!=='owned_function_association')fail(`${r.id} authority`);if(!Array.isArray(r.positive_fixtures)||r.positive_fixtures.length!==2||!Array.isArray(r.negative_fixtures)||r.negative_fixtures.length!==2)fail(`${r.id} requires 2 positive + 2 counterexamples`);if(!Array.isArray(r.activation_sense_ids)||!r.activation_sense_ids.length)fail(`${r.id} no activation senses`);
    const props=(r.proposals||[]);if(props.length!==3||JSON.stringify(props.map(x=>x.lemma))!==JSON.stringify(EXPECTED[r.id]))fail(`${r.id} proposal vocabulary mismatch`);
    for(const sid of r.activation_sense_ids){const s=graph?.senseById?.get(String(sid));if(!s)fail(`${r.id} activation sense absent: ${sid}`);if(!activationSenseToFunctions.has(String(sid)))activationSenseToFunctions.set(String(sid),[]);activationSenseToFunctions.get(String(sid)).push(r.id);}
    for(const q of props){const s=graph?.senseById?.get(String(q.sense_id||''));if(!s)fail(`${r.id}/${q.lemma} proposal sense absent`);if(norm(s.lemma)!==norm(q.lemma))fail(`${r.id}/${q.lemma} sense lemma mismatch (${s.lemma})`);if(!bank?.byTerm?.has(norm(q.lemma)))fail(`${r.id}/${q.lemma} not in naming material bank`);if(!q.rationale||!q.association_type)fail(`${r.id}/${q.lemma} missing authored rationale/type`);allProps.push(norm(q.lemma));}
    byId.set(r.id,r);
  }
  if(allProps.length!==30||new Set(allProps).size!==30)fail('requires exactly 30 distinct proposal terms');
  CACHE={schema_version:'1.0',path:p,file_sha256:crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),content_sha256:d.content_sha256,functions:d.functions,byId,activationSenseToFunctions,proposal_terms:new Set(allProps),authority:'owned_function_association'};CACHE_ROOT=abs;return CACHE;
}
function semanticSelection(span,passes,graph,intent){const keys=[norm(span?.surface),...(span?.lemma_candidates||[]).map(c=>norm(c.normalized||c.lemma))].filter(Boolean);for(const k of [...new Set(keys)]){let s=passes?.second_pass?.get(k)||passes?.first_pass?.get(k);if(!s&&graph&&span?.span_type==='lexical_phrase')s=oewnContextualSenseSelectionV2(graph,k,intent,{pass:2});if(['SELECTED','SHARED_EVIDENCE_ONLY'].includes(s?.state)&&Array.isArray(s.selected_ids)&&s.selected_ids.length)return {selection:s,key:String(s.lexical_key||k)};}return null;}
const ACTIVATION_LEXICAL_RELATIONS=new Set(['derivation','participle','same_synset','hypernym']);
function sourceWitnesses(graph,key){return (graph?.witnessByKey?.get(norm(key))||[]).flatMap(r=>r.witnesses||[]);}
function activationSenseForWitness(w,bridges,graph){if(!w||!ACTIVATION_LEXICAL_RELATIONS.has(String(w.relation_type||'')))return [];const exact=String(w.target_sense_id||'');if(exact&&bridges?.activationSenseToFunctions?.has(exact))return [{sense_id:exact,witness:w}];const out=[];for(const sid of bridges?.activationSenseToFunctions?.keys?.()||[]){const s=graph?.senseById?.get(String(sid));if(!s)continue;if(norm(s.key||s.lemma)===norm(w.target_lemma)&&String(s.synset_id||'')===String(w.target_synset_id||''))out.push({sense_id:String(sid),witness:w});}return out;}
function activationCandidatesForSelection(sem,bridges,graph){const sel=sem?.selection;if(!sel)return [];const out=[];if(sel.state==='SELECTED'&&sel.selected_ids?.length===1){const sid=String(sel.selected_ids[0]);if(bridges?.activationSenseToFunctions?.has(sid))out.push({sense_id:sid,authority:'selected_literal_sense',witness:null,verified_term:norm(graph?.senseById?.get(sid)?.key||sem.key)});}
  const witnesses=sel.state==='SHARED_EVIDENCE_ONLY'?(sel.shared_witnesses||[]):sourceWitnesses(graph,sem.key).filter(w=>(sel.selected_ids||[]).map(String).includes(String(w.source_sense_id||'')));for(const w of witnesses)for(const a of activationSenseForWitness(w,bridges,graph)){const target=graph?.senseById?.get(a.sense_id);out.push({sense_id:a.sense_id,authority:'oewn_selected_witness',witness:a.witness,verified_term:norm(target?.key||target?.lemma||a.witness?.target_lemma)});}
                                                                                        
                                                                                  
                                                                                            
  for(const w of oewnSelectedFunctionalDerivationsV2(graph,sel))for(const a of activationSenseForWitness(w,bridges,graph)){const target=graph?.senseById?.get(a.sense_id);out.push({sense_id:a.sense_id,authority:'oewn_selected_witness',witness:a.witness,verified_term:norm(target?.key||target?.lemma||a.witness?.target_lemma)});}
  const seen=new Set();return out.filter(x=>{const k=`${x.sense_id}|${x.authority}|${x.witness?.source_sense_id||''}|${x.witness?.target_synset_id||''}`;if(seen.has(k))return false;seen.add(k);return true;});}
function structuralSupport(intent,span,record,selection){const rel=(intent?.relations||[]).filter(r=>r.authority==='literal_structure'&&r.polarity!=='negative'&&(r.from_span===span.id||r.to_span===span.id));const allowed=new Set(record.required_relation_types||[]),hit=rel.find(r=>allowed.has(r.type));if(hit)return {kind:'literal_structure',relation:hit,priority:0};
  const phraseEvidence=(selection?.evidence||[]).filter(x=>String(x).startsWith('phrase_context:')).map(x=>norm(String(x).slice('phrase_context:'.length))).filter(Boolean);
  if(phraseEvidence.length){const peers=(intent?.spans||[]).filter(s=>s.span_type==='token'&&s.polarity==='positive'&&s.id!==span.id&&s.clause_id===span.clause_id&&s.list_item_id===span.list_item_id&&phraseEvidence.includes(norm(s.surface)));if(peers.length){const peer=peers.sort((a,b)=>Number(a.start||0)-Number(b.start||0))[0];return {kind:'attested_lexical_phrase',relation:{type:'attested_lexical_phrase',evidence_span_ids:[span.id,peer.id]},priority:1};}}
  if(record.id==='identify'){const k=norm(span.surface),sid=(span.__selected_id||''),clause=String(span.clause_id||''),briefTokens=(intent?.spans||[]).filter(s=>s.field==='brief'&&s.span_type==='token'&&s.polarity==='positive'&&(!clause||s.clause_id===clause)).map(s=>norm(s.surface)),namingSense=['oewn-name__1.10.00..','oewn-name__2.32.03..','oewn-naming__1.10.00..'].includes(sid),categoryCue=briefTokens.some(x=>['software','tool','service','engine','generator','platform','system','app','application'].includes(x));if(namingSense&&['name','names','naming'].includes(k)&&categoryCue)return {kind:'naming_domain_cue',relation:{type:'naming_domain_cue',evidence_span_ids:[span.id]},priority:1};}
  return null;
}
export function activateFunctionBridgesV1({intent,passes,bridges,graph,maxFunctions=3}={}){
  const activations=[];const spans=(intent?.spans||[]).filter(s=>['token','lexical_phrase'].includes(s.span_type)&&s.polarity==='positive'&&!['request','exclusion','trait','audience'].includes(s.role));
  for(const span0 of spans){const sem=semanticSelection(span0,passes,graph,intent);if(!sem)continue;for(const ac of activationCandidatesForSelection(sem,bridges,graph)){const sid=String(ac.sense_id),fids=bridges?.activationSenseToFunctions?.get(sid)||[];for(const fid of fids){const r=bridges.byId.get(fid);if(!(r.allowed_input_roles||[]).includes(span0.role))continue;const span={...span0,__selected_id:sid};const support=structuralSupport(intent,span,r,sem.selection);if(!support)continue;const witness=ac.witness||null,wid=witness?`oewn:${witness.source_sense_id}:${witness.relation_type}:${witness.target_sense_id||witness.target_synset_id}`:'';activations.push({function_id:fid,activation_sense_id:sid,activation_lexical_key:String(ac.verified_term||sem.selection.lexical_key||sem.key),activation_span_id:span.id,activation_surface:span.surface,activation_authority:ac.authority,activation_source_state:sem.selection.state,activation_source_sense_ids:[...(sem.selection.selected_ids||[])].map(String),activation_witness:witness,activation_witness_id:wid,role:span.role,support_kind:support.kind,relation_type:support.relation.type,evidence_span_ids:[...new Set([span.id,...(support.relation.evidence_span_ids||[])])],text_order:Number(span.start||0),support_priority:support.priority});}}}
  const best=new Map();for(const a of activations){const p=best.get(a.function_id);if(!p||a.support_priority<p.support_priority||(a.support_priority===p.support_priority&&a.text_order<p.text_order))best.set(a.function_id,a);}
  return [...best.values()].sort((a,b)=>a.support_priority-b.support_priority||a.text_order-b.text_order||a.function_id.localeCompare(b.function_id)).slice(0,Math.max(0,Math.min(3,Number(maxFunctions)||3)));
}
export function selectFunctionBridgeProposalsV1({activations,bridges,scoreProposal,maxTerms=8}={}){
  const groups=[];for(const a of activations||[]){const r=bridges.byId.get(a.function_id);const qs=(r?.proposals||[]).map(q=>({record:r,activation:a,proposal:q,...(scoreProposal?scoreProposal(q,r,a):{})})).filter(x=>x.eligible!==false).sort((x,y)=>Number(y.material_score||0)-Number(x.material_score||0)||x.proposal.lemma.localeCompare(y.proposal.lemma));groups.push(qs);}
  const out=[];let round=0;while(out.length<Math.min(8,Number(maxTerms)||8)){let added=false;for(const g of groups){if(round<g.length&&out.length<Math.min(8,Number(maxTerms)||8)){out.push(g[round]);added=true;}}if(!added)break;round++;}return out;
}
export const FUNCTION_BRIDGE_V1_EXPECTED=EXPECTED;
