import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {normalizeName} from './text.mjs';
import {SPELLINGS,stripStress,isVowelPhone} from './cmudict.mjs';
import {primaryStressVowelIndex} from './stress_prosody_v1.mjs';

const VOWEL_LETTERS=/^[aeiouy]+$/;
const CONSONANT_LETTER=/^[bcdfghjklmnpqrstvwxyz]$/;
const stateKey=(i,j)=>`${i}:${j}`;
const edgeKey=e=>`${e.i}:${e.j}>${e.ni}:${e.nj}|${e.grapheme}|${e.phones.join(' ')}|${e.cost}|${e.kind}`;
function sha256File(p){return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');}

export function loadSourceAlignmentPolicyV1(engineRoot){
  const mappingPath=path.join(engineRoot,'data','generic','R35_ALIGNMENT_MAPPING_V1.json');
  const mapping=JSON.parse(fs.readFileSync(mappingPath,'utf8'));
  if(mapping.schema_version!=='r35_alignment_mapping_v1')throw new Error(`Unsupported R35 alignment mapping schema ${mapping.schema_version}`);
  const byKey=new Map();
  const add=(grapheme,phones,cost,kind,authority)=>{
    const g=String(grapheme).toLowerCase(),ps=phones.map(stripStress),k=`${g}|${ps.join(' ')}`;
    const row={grapheme:g,phones:ps,cost:Number(cost),kind,authority};
    const prev=byKey.get(k);if(!prev||row.cost<prev.cost)byKey.set(k,row);
  };
  for(const [phone,spellings] of Object.entries(SPELLINGS))for(const grapheme of spellings)add(grapheme,[phone],0,'cmu_spelling_reverse','existing_cmudict_spelling_table_reverse');
  for(const x of mapping.direct_mappings||[])add(x.grapheme,x.phones,x.cost,x.kind,x.authority);
  return {schema_version:'standard_source_alignment_v1',mapping,mapping_path:mappingPath,mapping_sha256:sha256File(mappingPath),mapping_by_key:byKey,allowed_vowel_groups:new Set(mapping.allowed_vowel_groups||[]),max_normalized_cost:Number(mapping.limits?.max_normalized_cost??.25),retain_cost_slack:Number(mapping.limits?.retain_cost_slack??1),max_pronunciations:Number(mapping.limits?.max_distinct_cmu_pronunciations??3)};
}

function contextualSilence(word,i){
  const ch=word[i];
  if(ch==='e'&&i===word.length-1)return {cost:1,kind:'silent_final_e'};
  if(ch==='k'&&i===0&&word[1]==='n')return {cost:1,kind:'silent_initial_k_before_n'};
  if(ch==='w'&&i===0&&word[1]==='r')return {cost:1,kind:'silent_initial_w_before_r'};
  if(ch==='b'&&i===word.length-1&&word[i-1]==='m')return {cost:1,kind:'silent_final_b_after_m'};
  return null;
}

function transitionCandidates(word,phones,i,j,policy){
  const out=new Map(),n=word.length,m=phones.length;
  const add=(letters,phoneCount,cost,kind,authority='project_policy')=>{
    if(letters<1||letters>4||phoneCount<0||phoneCount>2||i+letters>n||j+phoneCount>m)return;
    const grapheme=word.slice(i,i+letters),ps=phones.slice(j,j+phoneCount).map(stripStress),e={i,j,ni:i+letters,nj:j+phoneCount,letters,phone_count:phoneCount,grapheme,phones:ps,cost:Number(cost),kind,authority};
    const k=`${e.ni}:${e.nj}|${grapheme}|${ps.join(' ')}`;const prev=out.get(k);if(!prev||e.cost<prev.cost)out.set(k,e);
  };
  for(let letters=1;letters<=4&&i+letters<=n;letters++){
    const grapheme=word.slice(i,i+letters);
    for(let pc=1;pc<=2&&j+pc<=m;pc++){
      const ps=phones.slice(j,j+pc).map(stripStress),mapped=policy.mapping_by_key.get(`${grapheme}|${ps.join(' ')}`);
      if(mapped)add(letters,pc,mapped.cost,mapped.kind,mapped.authority);
    }
    if(letters===2&&grapheme[0]===grapheme[1]&&CONSONANT_LETTER.test(grapheme[0])&&j<m){
      const p=stripStress(phones[j]),single=policy.mapping_by_key.get(`${grapheme[0]}|${p}`);
      if(single&&single.cost===0)add(2,1,Number(policy.mapping.doubled_consonant_rule?.cost??1),'doubled_consonant','project_authored_contextual_rule');
    }
    if(policy.allowed_vowel_groups.has(grapheme)&&VOWEL_LETTERS.test(grapheme)&&j<m&&isVowelPhone(phones[j])){
      const explicit=policy.mapping_by_key.get(`${grapheme}|${stripStress(phones[j])}`);
      if(!explicit)add(letters,1,Number(policy.mapping.generic_vowel_fallback?.cost??2),'bounded_vowel_fallback','bounded_project_policy');
    }
  }
  if(j<=m){const silent=contextualSilence(word,i);if(silent)add(1,0,silent.cost,silent.kind,'project_authored_contextual_rule');}
  return [...out.values()];
}

function forwardCosts(word,phones,policy){
  const n=word.length,m=phones.length,costs=Array.from({length:n+1},()=>Array(m+1).fill(Infinity)),edges=new Map();costs[0][0]=0;
  for(let i=0;i<n;i++)for(let j=0;j<=m;j++){
    if(!Number.isFinite(costs[i][j]))continue;
    const es=transitionCandidates(word,phones,i,j,policy);edges.set(stateKey(i,j),es);
    for(const e of es){const c=costs[i][j]+e.cost;if(c<costs[e.ni][e.nj])costs[e.ni][e.nj]=c;}
  }
  return {costs,edges,best:costs[n][m]};
}
function backwardCosts(word,phones,policy,edgeMap){
  const n=word.length,m=phones.length,costs=Array.from({length:n+1},()=>Array(m+1).fill(Infinity));costs[n][m]=0;
  for(let i=n-1;i>=0;i--)for(let j=m;j>=0;j--){
    const es=edgeMap.get(stateKey(i,j))||transitionCandidates(word,phones,i,j,policy);edgeMap.set(stateKey(i,j),es);
    let best=Infinity;for(const e of es){const tail=costs[e.ni][e.nj];if(Number.isFinite(tail))best=Math.min(best,e.cost+tail);}costs[i][j]=best;
  }
  return costs;
}
function retainedLattice(word,phones,policy,fwd){
  const n=word.length,m=phones.length,bwd=backwardCosts(word,phones,policy,fwd.edges),limit=fwd.best+policy.retain_cost_slack,nodes=[],edges=[];
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)if(Number.isFinite(fwd.costs[i][j])&&Number.isFinite(bwd[i][j])&&fwd.costs[i][j]+bwd[i][j]<=limit){nodes.push({letter_index:i,phone_index:j,best_prefix_cost:fwd.costs[i][j],best_suffix_cost:bwd[i][j]});}
  const nodeSet=new Set(nodes.map(x=>stateKey(x.letter_index,x.phone_index))),seen=new Set();
  for(const node of nodes){const i=node.letter_index,j=node.phone_index;for(const e of fwd.edges.get(stateKey(i,j))||[]){if(!nodeSet.has(stateKey(e.ni,e.nj)))continue;if(fwd.costs[i][j]+e.cost+bwd[e.ni][e.nj]>limit)continue;const k=edgeKey(e);if(seen.has(k))continue;seen.add(k);edges.push(e);}}
  edges.sort((a,b)=>a.i-b.i||a.j-b.j||a.ni-b.ni||a.nj-b.nj||a.cost-b.cost||a.grapheme.localeCompare(b.grapheme));
  return {cost_limit:limit,nodes,edges};
}
function supportedCuts(word,lattice,morphologyBoundaries=[]){
  const morph=new Set((morphologyBoundaries||[]).map(Number)),cuts=[];
  for(let cut=1;cut<word.length;cut++){
    const split=lattice.edges.some(e=>e.i<cut&&e.ni>cut);const js=[...new Set(lattice.nodes.filter(n=>n.letter_index===cut).map(n=>n.phone_index))].sort((a,b)=>a-b);
    if(!split&&js.length===1)cuts.push({letter_boundary:cut,phone_boundary:js[0],agreed_alignment_boundary:true,morphology_corroborated:morph.has(cut)});
  }
  return cuts;
}
function onsetInventory(cmu){
  if(cmu.__r35_onset_inventory)return cmu.__r35_onset_inventory;const set=new Set();
  for(const e of cmu.entries||[]){const ps=e.phones.map(stripStress),v=ps.findIndex(p=>isVowelPhone(p));if(v>0)set.add(ps.slice(0,v).join(' '));}
  Object.defineProperty(cmu,'__r35_onset_inventory',{value:set,enumerable:false,configurable:true});return set;
}
function approximatePhoneSyllableBoundaries(phones,onsets){
  const ps=phones.map(stripStress),vs=ps.map((p,i)=>isVowelPhone(p)?i:-1).filter(i=>i>=0),out=[];
  for(let z=0;z<vs.length-1;z++){
    const left=vs[z],right=vs[z+1],cluster=ps.slice(left+1,right);let onsetLen=0;
    for(let len=cluster.length;len>=1;len--){if(onsets.has(cluster.slice(cluster.length-len).join(' '))){onsetLen=len;break;}}
    out.push(right-onsetLen);
  }
  return out;
}
function stressEvidence(phones,lattice){
  const primary=primaryStressVowelIndex(phones);if(primary<0)return {primary_stress_phone_index:-1,primary_stress_letter_intervals:[]};
  const intervals=[];for(const e of lattice.edges){if(e.j<=primary&&e.nj>primary)intervals.push([e.i,e.ni]);}
  const uniq=[...new Map(intervals.map(x=>[x.join(':'),x])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);return {primary_stress_phone_index:primary,primary_stress_letter_intervals:uniq};
}

export function alignSpellingToPronunciationV1(word,phones,{policy,morphologyBoundaries=[]}={}){
  word=normalizeName(word);const originalPhones=(phones||[]).map(String),stripped=originalPhones.map(stripStress);
  if(!policy)throw new Error('alignment policy required');
  if(!/^[a-z]{3,12}$/.test(word)||!stripped.length)return {schema_version:'source_alignment_pronunciation_v1',word,phones:originalPhones,status:'unsupported_input',supported:false,supported_cuts:[]};
  const fwd=forwardCosts(word,originalPhones,policy);if(!Number.isFinite(fwd.best))return {schema_version:'source_alignment_pronunciation_v1',word,phones:originalPhones,status:'no_alignment',supported:false,min_cost:null,normalized_cost:null,supported_cuts:[],lattice:{cost_limit:null,nodes:[],edges:[]}};
  const lattice=retainedLattice(word,originalPhones,policy,fwd),normalized=fwd.best/word.length,cuts=supportedCuts(word,lattice,morphologyBoundaries),supported=normalized<=policy.max_normalized_cost;
  const out={schema_version:'source_alignment_pronunciation_v1',word,phones:originalPhones,status:supported?'supported':'unsupported_cost',supported,min_cost:fwd.best,normalized_cost:Number(normalized.toFixed(6)),threshold:policy.max_normalized_cost,lattice,supported_cuts:supported?cuts:[],unknown_cuts:supported?Math.max(0,word.length-1-cuts.length):word.length-1,...stressEvidence(originalPhones,lattice)};
  return out;
}

export function alignSourceWordV1(word,cmu,{policy,morphologyBoundaries=[]}={}){
  word=normalizeName(word);if(!policy)throw new Error('alignment policy required');const rows=cmu?.byWord?.get(word)||[];
  const distinct=[],seen=new Set();for(const p of rows){const k=p.join(' ');if(seen.has(k))continue;seen.add(k);distinct.push(p);}
  if(!distinct.length)return {schema_version:'standard_source_alignment_v1',word,status:'unknown_no_cmu',supported:false,pronunciation_count:0,retained_pronunciation_count:0,truncated_pronunciation_count:0,pronunciations:[],mapping_sha256:policy.mapping_sha256};
  const retained=distinct.slice(0,policy.max_pronunciations),onsets=onsetInventory(cmu),pronunciations=retained.map((phones,index)=>{
    const a=alignSpellingToPronunciationV1(word,phones,{policy,morphologyBoundaries});const phoneSyllableBoundaries=approximatePhoneSyllableBoundaries(phones,onsets),syllableCueCuts=a.supported?a.supported_cuts.filter(c=>phoneSyllableBoundaries.includes(c.phone_boundary)).map(c=>c.letter_boundary):[];
    const supportedCuts=a.supported?a.supported_cuts.map(c=>({...c,syllable_corroborated:syllableCueCuts.includes(c.letter_boundary),boundary_evidence:c.morphology_corroborated||syllableCueCuts.includes(c.letter_boundary)?'agreed_alignment_plus_corroboration':'agreed_phone_boundary'})):[];
    return {...a,pronunciation_id:`${word}#${index+1}`,phone_syllable_boundaries:phoneSyllableBoundaries,syllable_cue_cuts:syllableCueCuts,supported_cuts:supportedCuts};
  });
  return {schema_version:'standard_source_alignment_v1',word,status:pronunciations.some(x=>x.supported)?'partial_supported':'unknown_unsupported',supported:pronunciations.some(x=>x.supported),pronunciation_count:distinct.length,retained_pronunciation_count:retained.length,truncated_pronunciation_count:Math.max(0,distinct.length-retained.length),pronunciations,mapping_sha256:policy.mapping_sha256,cmu_alternatives_preserved:true};
}

export function supportedInternalCutsV1(alignment,{minFragmentLetters=2}={}){
  const word=alignment?.word||'',out=[];
  for(const p of alignment?.pronunciations||[])if(p.supported)for(const c of p.supported_cuts||[]){if(c.letter_boundary<minFragmentLetters||word.length-c.letter_boundary<minFragmentLetters)continue;out.push({...c,pronunciation_id:p.pronunciation_id,phones:p.phones,primary_stress_phone_index:p.primary_stress_phone_index,primary_stress_letter_intervals:p.primary_stress_letter_intervals});}
  const seen=new Map();for(const x of out){const k=`${x.pronunciation_id}|${x.letter_boundary}|${x.phone_boundary}`;if(!seen.has(k))seen.set(k,x);}return [...seen.values()].sort((a,b)=>a.letter_boundary-b.letter_boundary||a.phone_boundary-b.phone_boundary||a.pronunciation_id.localeCompare(b.pronunciation_id));
}
