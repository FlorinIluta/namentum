import fs from 'node:fs';
import path from 'node:path';

const readJson=p=>JSON.parse(fs.readFileSync(p,'utf8'));
export const R34_COMPONENT_SWITCH_KEYS_V1=Object.freeze(['intent_v2','witness_oewn','function_bridges','contextual_pairs']);
export const R35_COMPONENT_SWITCH_KEYS_V1=Object.freeze(['alignment_construction','pair_productivity_preview']);
export function normalizeR34ComponentSwitchesV1(raw={}){const src=raw&&typeof raw==='object'?raw:{};for(const k of Object.keys(src))if(!R34_COMPONENT_SWITCH_KEYS_V1.includes(k))throw new Error(`Unknown R34 component switch: ${k}`);return Object.fromEntries(R34_COMPONENT_SWITCH_KEYS_V1.map(k=>[k,src[k]===true]));}
export function normalizeR35ComponentSwitchesV1(raw={}){const src=raw&&typeof raw==='object'?raw:{};for(const k of Object.keys(src))if(!R35_COMPONENT_SWITCH_KEYS_V1.includes(k))throw new Error(`Unknown R35 component switch: ${k}`);return Object.fromEntries(R35_COMPONENT_SWITCH_KEYS_V1.map(k=>[k,src[k]===true]));}
function deepMerge(a,b){
  if(Array.isArray(a)||Array.isArray(b))return b===undefined?a:b;
  if(a&&typeof a==='object'&&b&&typeof b==='object'){
    const out={...a};for(const [k,v] of Object.entries(b))out[k in out? k:k]=k in out?deepMerge(out[k],v):v;return out;
  }
  return b===undefined?a:b;
}
function loadExtends(root,rel,seen=new Set()){
  const abs=path.resolve(root,rel);if(seen.has(abs))throw new Error(`Standard config extends cycle: ${rel}`);seen.add(abs);
  const cur=readJson(abs);if(!cur.extends)return cur;
  const base=loadExtends(root,cur.extends,seen),own={...cur};delete own.extends;return deepMerge(base,own);
}
function distribute(total,weights){
  const entries=Object.entries(weights),sum=entries.reduce((n,[,v])=>n+Number(v),0),raw=entries.map(([k,v])=>[k,total*Number(v)/sum]);
  const out=Object.fromEntries(raw.map(([k,v])=>[k,Math.floor(v)]));let left=total-Object.values(out).reduce((a,b)=>a+b,0);
  raw.sort((a,b)=>(b[1]-Math.floor(b[1]))-(a[1]-Math.floor(a[1]))||a[0].localeCompare(b[0]));for(let i=0;i<left;i++)out[raw[i%raw.length][0]]++;return out;
}
export function loadStandardRunConfigV1(root,configPath){
  const rel=path.isAbsolute(configPath)?path.relative(root,configPath):configPath,cfg=loadExtends(root,rel);
  if(String(cfg.engine_mode||'')!=='generic_standard_v1')throw new Error('Standard config requires engine_mode=generic_standard_v1');
  const scales=readJson(path.join(root,'configs','STANDARD_SEARCH_SCALES_V1.json')),scale=String(cfg.search_scale||'native'),preset=scales.presets?.[scale];
  if(!preset)throw new Error(`Unknown standard search_scale: ${scale}`);
  if(scale!=='native'){
    const total=Number(preset.raw_target_total||cfg.raw_target_total||0);if(!total)throw new Error(`Invalid standard search total for ${scale}`);
    cfg.raw_target_total=total;cfg.island_targets=preset.island_targets||distribute(total,scales.base_weights);
  }
  cfg.search_scale=scale;cfg.runtime_profile=cfg.runtime_profile||'laptop_safe_2';
  cfg.historical_taste_weight_max=0;cfg.cross_history_novelty=false;cfg.pairwise_preference_model=false;cfg.light_preference_model=false;
  cfg.personalization_policy={mode:'review_only_no_engine_authority',generation_invariant:true,universal_quality_invariant:true,project_rerank_enabled:false,resettable:true};
  cfg.adaptive_budget_recycling={...(cfg.adaptive_budget_recycling||{}),enabled:false,policy:'disabled_in_generic_standard_v1'};
  if(cfg.r34_components!==undefined){cfg.r34_components=normalizeR34ComponentSwitchesV1(cfg.r34_components);if(cfg.r34_components.witness_oewn&&!cfg.r34_components.intent_v2)throw new Error('R34 witness_oewn requires intent_v2');if(cfg.r34_components.function_bridges&&(!cfg.r34_components.intent_v2||!cfg.r34_components.witness_oewn))throw new Error('R34 function_bridges requires intent_v2 + witness_oewn');if(cfg.r34_components.contextual_pairs&&(!cfg.r34_components.intent_v2||!cfg.r34_components.witness_oewn))throw new Error('R34 contextual_pairs requires intent_v2 + witness_oewn');}
  if(cfg.r35_components!==undefined){cfg.r35_components=normalizeR35ComponentSwitchesV1(cfg.r35_components);if(cfg.r35_components.pair_productivity_preview&&cfg.r34_components?.intent_v2!==true)throw new Error('R35 pair_productivity_preview requires R34 intent_v2 baseline');}
  if(cfg.r34_benchmark?.enabled===true){cfg.r34_benchmark={...cfg.r34_benchmark,schema_version:String(cfg.r34_benchmark.schema_version||'1.0'),enabled:true};cfg.runtime_profile='laptop_safe_2';}
  return cfg;
}
export function standardRuntimeProfileV1(root,cfg){
  const runtime=readJson(path.join(root,'configs','STANDARD_RUNTIME_V1.json')),id=cfg.runtime_profile||runtime.default_profile,p=runtime.profiles?.[id];
  if(!p)throw new Error(`Unknown standard runtime_profile: ${id}`);return {id,...p};
}
export function loadStandardIslandsV1(root){
  const dir=path.join(root,'configs','islands_generic');return fs.readdirSync(dir).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))).sort((a,b)=>a.id.localeCompare(b.id));
}
