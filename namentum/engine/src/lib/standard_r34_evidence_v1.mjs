import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {normalizeR34ComponentSwitchesV1} from './standard_config_v1.mjs';

const stable=v=>{if(Array.isArray(v))return v.map(stable);if(v&&typeof v==='object'){const o={};for(const k of Object.keys(v).sort())o[k]=stable(v[k]);return o;}return v;};
const sha=v=>crypto.createHash('sha256').update(Buffer.isBuffer(v)?v:Buffer.from(typeof v==='string'?v:JSON.stringify(stable(v)))).digest('hex');
const fileSha=p=>sha(fs.readFileSync(p));
const rel=(root,p)=>path.relative(root,path.resolve(root,p)).replaceAll('\\','/');
function hashedFile(root,relative){const abs=path.resolve(root,relative);if(!fs.existsSync(abs))throw new Error(`R34 evidence contract missing file: ${relative}`);return {path:rel(root,abs),sha256:fileSha(abs)};}

export const R34_TECHNICAL_COMPONENTS_V1=Object.freeze({intent_v2:true,witness_oewn:true,function_bridges:true,contextual_pairs:true});

export function buildR34EvidenceContractV1(root,{cfg={},intent={}}={}){
  const components=normalizeR34ComponentSwitchesV1(cfg.r34_components||{}),enabled=Object.values(components).some(Boolean),intentContract=intent?.cache_contract||{};
  const files={};
  if(components.intent_v2){
    files.intent_policy=hashedFile(root,'src/lib/generic_brief_v2.mjs');
    files.interpretation_policy=hashedFile(root,'src/lib/standard_interpretation_lexicon_v1.mjs');
  }
  if(components.witness_oewn){
    files.oewn_graph_manifest=hashedFile(root,'data/generic/oewn/OEWN_2025_GRAPH_V2.manifest.json');
    files.oewn_interpretation_lemmas=hashedFile(root,'data/generic/oewn/OEWN_2025_INTERPRETATION_LEMMAS_V2.jsonl.gz');
    files.oewn_material_witnesses=hashedFile(root,'data/generic/oewn/OEWN_2025_MATERIAL_WITNESSES_V2.jsonl.gz');
    files.oewn_semantic_policy=hashedFile(root,'src/lib/standard_oewn_semantics_v2.mjs');
  }
  if(components.function_bridges){
    files.function_bridges=hashedFile(root,'data/generic/FUNCTION_BRIDGES_V1.json');
    files.function_bridge_policy=hashedFile(root,'src/lib/standard_function_bridges_v1.mjs');
  }
  if(components.contextual_pairs){
    files.contextual_pair_policy=hashedFile(root,'src/lib/standard_contextual_pair_v1.mjs');
  }
  const base={schema_version:'1.0',authority:'R34_TECHNICAL_EVIDENCE_CONTRACT',enabled,components,
    intent:{interpreter_id:String(intentContract.interpreter_id||intent?.interpreter_id||''),schema_version:String(intentContract.intent_schema_version||intent?.schema_version||''),raw_input_sha256:String(intentContract.raw_input_sha256||intent?.raw_input_sha256||''),policy_sha256:String(intentContract.policy_sha256||intent?.policy_sha256||''),lexical_data_sha256:String(intentContract.lexical_data_sha256||intent?.lexical_data_sha256||''),cache_contract_sha256:String(intentContract.contract_sha256||''),intent_sha256:String(intent?.intent_sha256||'')},files};
  return {...base,contract_sha256:sha(base)};
}

export function validateR34EvidenceContractV1(root,contract,{cfg={},intent={}}={}){
  let expected;try{expected=buildR34EvidenceContractV1(root,{cfg,intent});}catch(e){return {valid:false,reason:'contract_build_failed',message:String(e?.message||e)}}
  if(!contract||typeof contract!=='object')return {valid:false,reason:'missing_contract',expected};
  for(const k of ['schema_version','authority','enabled','contract_sha256'])if(String(contract[k]??'')!==String(expected[k]??''))return {valid:false,reason:`${k}_mismatch`,expected,got:contract};
  if(JSON.stringify(stable(contract.components||{}))!==JSON.stringify(stable(expected.components||{})))return {valid:false,reason:'components_mismatch',expected,got:contract};
  if(JSON.stringify(stable(contract.intent||{}))!==JSON.stringify(stable(expected.intent||{})))return {valid:false,reason:'intent_identity_mismatch',expected,got:contract};
  if(JSON.stringify(stable(contract.files||{}))!==JSON.stringify(stable(expected.files||{})))return {valid:false,reason:'evidence_file_hash_mismatch',expected,got:contract};
  return {valid:true,expected};
}

export function r34EvidenceReceiptFieldsV1(contract={}){
  const f=contract.files||{};return {
    r34_evidence_contract_sha256:String(contract.contract_sha256||''),
    r34_components_json:JSON.stringify(stable(contract.components||{})),
    r34_oewn_graph_v2_sha256:String(f.oewn_graph_manifest?.sha256||''),
    r34_oewn_witnesses_sha256:String(f.oewn_material_witnesses?.sha256||''),
    r34_function_bridges_sha256:String(f.function_bridges?.sha256||''),
    r34_function_bridge_policy_sha256:String(f.function_bridge_policy?.sha256||''),
    r34_contextual_pair_policy_sha256:String(f.contextual_pair_policy?.sha256||'')
  };
}
