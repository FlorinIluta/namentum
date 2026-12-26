import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const stable=v=>{if(Array.isArray(v))return v.map(stable);if(v&&typeof v==='object'){const o={};for(const k of Object.keys(v).sort())o[k]=stable(v[k]);return o;}return v;};
const sha=v=>crypto.createHash('sha256').update(Buffer.isBuffer(v)?v:Buffer.from(typeof v==='string'?v:JSON.stringify(stable(v)))).digest('hex');
const fileSha=p=>sha(fs.readFileSync(p));
const relKey=(root,p)=>path.relative(root,path.resolve(root,p)).replaceAll('\\','/');
function fileMap(root,files=[]){const out={};for(const rel of [...new Set(files)].sort()){const abs=path.resolve(root,rel);if(!fs.existsSync(abs))throw new Error(`Intent contract missing file: ${rel}`);out[relKey(root,abs)]=fileSha(abs);}return out;}
export function normalizeRawNamingInputV1({brief='',concepts=[],avoid_terms=[],direction='balanced'}={}){return {brief:String(brief??''),concepts:Array.isArray(concepts)?concepts.map(x=>String(x??'')):[],avoid_terms:Array.isArray(avoid_terms)?avoid_terms.map(x=>String(x??'')):[],direction:String(direction||'balanced')};}
export function rawNamingInputShaV1(input={}){return sha(normalizeRawNamingInputV1(input));}
export function buildStandardIntentCacheContractV1(root,input={},opts={}){
  const interpreter_id=String(opts.interpreter_id||'generic_brief_v1'),intent_schema_version=String(opts.intent_schema_version||'1.5'),policy_files=opts.policy_files||['src/lib/generic_brief_v1.mjs'],lexical_data_files=opts.lexical_data_files||[];
  const policy_hashes=fileMap(root,policy_files),lexical_data_hashes=fileMap(root,lexical_data_files),raw_input_sha256=rawNamingInputShaV1(input),policy_sha256=sha(policy_hashes),lexical_data_sha256=sha(lexical_data_hashes);
  const base={schema_version:'1.0',interpreter_id,intent_schema_version,raw_input_sha256,policy_sha256,lexical_data_sha256,policy_hashes,lexical_data_hashes};
  return {...base,contract_sha256:sha(base)};
}
export function attachStandardIntentCacheContractV1(intent,contract){return {...intent,cache_contract:{...contract}};}
export function standardIntentCacheMatchesV1(intent,expected){const got=intent?.cache_contract;if(!got||!expected)return false;for(const k of ['schema_version','interpreter_id','intent_schema_version','raw_input_sha256','policy_sha256','lexical_data_sha256','contract_sha256'])if(String(got[k]??'')!==String(expected[k]??''))return false;return String(intent?.interpreter_id||'')===String(expected.interpreter_id||'')&&String(intent?.schema_version||'')===String(expected.intent_schema_version||'');}

                                                                                                   
export function normalizeRawNamingInputV2({brief='',ideas=[],concepts,avoid_terms=[],direction='balanced'}={}){const sourceIdeas=Array.isArray(ideas)?ideas:(Array.isArray(concepts)?concepts:[]);return {brief:String(brief??''),ideas:sourceIdeas.map(x=>String(x??'')),avoid_terms:Array.isArray(avoid_terms)?avoid_terms.map(x=>String(x??'')):[],direction:String(direction||'balanced')};}
export function rawNamingInputShaV2(input={}){return sha(normalizeRawNamingInputV2(input));}
export function buildStandardIntentCacheContractV2(root,input={},opts={}){
  const interpreter_id=String(opts.interpreter_id||'generic_brief_v2'),intent_schema_version=String(opts.intent_schema_version||'2.0'),policy_files=opts.policy_files||['src/lib/generic_brief_v2.mjs','src/lib/standard_interpretation_lexicon_v1.mjs'],lexical_data_files=opts.lexical_data_files||['data/generic/oewn/OEWN_2025_GRAPH_V1.manifest.json','data/generic/oewn/OEWN_2025_LEMMA_SENSES_V1.jsonl.gz','data/generic/oewn/OEWN_2025_SYNSETS_V1.jsonl.gz'];
  const policy_hashes=fileMap(root,policy_files),lexical_data_hashes=fileMap(root,lexical_data_files),raw_input_sha256=rawNamingInputShaV2(input),policy_sha256=sha(policy_hashes),lexical_data_sha256=sha(lexical_data_hashes);
  const base={schema_version:'1.0',interpreter_id,intent_schema_version,raw_input_sha256,policy_sha256,lexical_data_sha256,policy_hashes,lexical_data_hashes};return {...base,contract_sha256:sha(base)};
}
