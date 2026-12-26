import fs from 'node:fs';
import path from 'node:path';
import { normalizeName, clamp } from './text.mjs';
import { qualityCommonness } from './real_word_evidence_policy.mjs';

function decileRisk(rank, n){
  if(rank==null || n<=1) return 0;
  const q=rank/(n-1);
                                                                                 
  return clamp(1-q);
}

                                                                                                                                       
                                                                                                             
const HUN_MEMO=new Map(),SHAPE_MEMO=new WeakMap();
export function loadHunspellLexicon(root){
  const p=path.join(root,'data','corpora','scowl_en_US_hunspell.dic');
  if(fs.existsSync(p)){const st=fs.statSync(p),key=`${path.resolve(p)}|${st.mtimeMs}|${st.size}`;if(HUN_MEMO.has(key))return HUN_MEMO.get(key);const out=parseHunspellLexiconFile(p);HUN_MEMO.set(key,out);return out;}
  return parseHunspellLexiconFile(p);
}
function parseHunspellLexiconFile(p){
  const words=new Map(),caseForms=new Map();
  if(!fs.existsSync(p)) return {path:null,words,ordered:[],size:0,caseForms,capitalizedOnly:new Set(),lowercaseAttested:new Set()};
  const lines=fs.readFileSync(p,'utf8').split(/\r?\n/);
  for(let i=1;i<lines.length;i++){
    const raw=lines[i].trim(); if(!raw) continue;
    const slash=raw.indexOf('/');
    const surface=(slash>=0?raw.slice(0,slash):raw).replace(/\\\//g,'/');
    const flags=slash>=0?raw.slice(slash+1):'';
    const w=normalizeName(surface);
    if(!/^[a-z]{3,18}$/.test(w)) continue;
    if(!caseForms.has(w))caseForms.set(w,{lower:false,capitalized:false,mixed:false,forms:[]});
    const cf=caseForms.get(w);if(cf.forms.length<4&&!cf.forms.includes(surface))cf.forms.push(surface);
    if(surface===surface.toLowerCase())cf.lower=true;
    else if(/^[A-Z][a-z]+$/.test(surface))cf.capitalized=true;
    else cf.mixed=true;
                                                                                              
                                                                          
    const prev=words.get(w);
    if(!prev||surface===surface.toLowerCase())words.set(w,{word:w,flags,raw:surface});
  }
  const capitalizedOnly=new Set(),lowercaseAttested=new Set();
  for(const [w,cf] of caseForms){if(cf.lower)lowercaseAttested.add(w);else if(cf.capitalized||cf.mixed)capitalizedOnly.add(w);}
  const ordered=[...words.keys()];
  return {path:p,words,ordered,size:ordered.length,caseForms,capitalizedOnly,lowercaseAttested};
}

export function hunspellCaseProperRisk(name,lexicon){
  const w=normalizeName(name);if(!w||!lexicon?.caseForms)return 0;
  const cf=lexicon.caseForms.get(w);if(!cf)return 0;
                                                                                             
                                                                               
  if(cf.lower)return 0;
  if(cf.mixed)return .96;
  if(cf.capitalized)return .90;
  return 0;
}

export function lexicalInflectionRisk(name,lexicon,candidateType='real'){
  const w=normalizeName(name);if(!w||!lexicon?.words)return 0;
  const known=x=>x&&x.length>=3&&lexicon.words.has(x);
  let risk=0,base='';
  const hit=(x,r)=>{if(known(x)&&r>risk){risk=r;base=x;}};
  if(w.length>=5&&w.endsWith('ies'))hit(w.slice(0,-3)+'y',.82);
  if(w.length>=5&&w.endsWith('ves')){hit(w.slice(0,-3)+'f',.76);hit(w.slice(0,-3)+'fe',.76);}
  if(w.length>=5&&w.endsWith('es')){hit(w.slice(0,-2),.72);hit(w.slice(0,-1),.60);}
  if(w.length>=4&&w.endsWith('s')&&!/(ss|us|is)$/.test(w))hit(w.slice(0,-1),.74);
  if(w.length>=6&&w.endsWith('ing')){const stem=w.slice(0,-3);hit(stem,.66);hit(stem+'e',.70);if(stem.length>=3&&stem.at(-1)===stem.at(-2))hit(stem.slice(0,-1),.70);}
  if(w.length>=5&&w.endsWith('ed')){const stem=w.slice(0,-2);hit(stem,.62);hit(stem+'e',.66);}
                                                                                   
  const irregular={nuclei:'nucleus',cacti:'cactus',fungi:'fungus',alumni:'alumnus',stimuli:'stimulus',radii:'radius',bacilli:'bacillus',foci:'focus',indices:'index',matrices:'matrix',vertices:'vertex',appendices:'appendix'};
  if(irregular[w]&&known(irregular[w])){risk=Math.max(risk,.88);base=irregular[w];}
                                                                                           
  if(!['real','natural_surface'].includes(String(candidateType||'')))risk*=.42;
  return {risk:clamp(risk),base};
}

export function buildLexicalShapeStats(words=[]){
  if(Array.isArray(words)&&words.length&&SHAPE_MEMO.has(words))return SHAPE_MEMO.get(words);const out=buildLexicalShapeStatsUncached(words);if(Array.isArray(words)&&words.length)SHAPE_MEMO.set(words,out);return out;
}
function buildLexicalShapeStatsUncached(words=[]){
  const prefix2=new Map(),prefix3=new Map(),prefix4=new Map(),suffix2=new Map(),suffix3=new Map(),suffix4=new Map(),suffix5=new Map(),skeleton=new Map(),lengths=new Map(),onsets=new Map(),codas=new Map(),internal2=new Map(),internal3=new Map(),clusters=new Map();
  const add=(m,k)=>m.set(k,(m.get(k)||0)+1);
  const vowels=/[aeiouy]/g;
  for(const raw of words){
    const w=normalizeName(raw); if(!/^[a-z]{3,12}$/.test(w)) continue;
    add(prefix2,w.slice(0,2)); add(prefix3,w.slice(0,3)); if(w.length>=4)add(prefix4,w.slice(0,4)); add(suffix2,w.slice(-2)); add(suffix3,w.slice(-3)); if(w.length>=4)add(suffix4,w.slice(-4)); if(w.length>=5)add(suffix5,w.slice(-5)); add(lengths,String(w.length));
    const sk=w.replace(vowels,'').replace(/(.)\1+/g,'$1').slice(0,6); add(skeleton,sk);
    const on=(w.match(/^[^aeiouy]+/)||[''])[0],co=(w.match(/[^aeiouy]+$/)||[''])[0];if(on)add(onsets,on);if(co)add(codas,co);
    for(let i=0;i<w.length-1;i++)add(internal2,w.slice(i,i+2));
    for(let i=0;i<w.length-2;i++)add(internal3,w.slice(i,i+3));
    for(const m of w.matchAll(/[bcdfghjklmnpqrstvwxyz]{2,}/g))if(m[0].length<=4)add(clusters,m[0]);
  }
  return {prefix2,prefix3,prefix4,suffix2,suffix3,suffix4,suffix5,skeleton,lengths,onsets,codas,internal2,internal3,clusters,size:words.length};
}

function fluencyGramSupport(count,n=3){
  if(count<=0)return n===3?.10:.18;
  if(count===1)return n===3?.34:.42;
  if(count<=4)return n===3?.54:.61;
  if(count<=15)return .74;
  if(count<=80)return .89;
  return .86;
}

export function firstContactFluencyScore(name,stats,candidateType='invented',options={}){
  const w=normalizeName(name),type=String(candidateType||'invented');if(!w)return 0;if(['real','natural_surface'].includes(type)&&options?.evaluateReal!==true)return 1;if(!stats?.size)return .5;
  const tri=[],bi=[];for(let i=0;i<w.length-2;i++)tri.push(fluencyGramSupport(stats.internal3?.get(w.slice(i,i+3))||0,3));for(let i=0;i<w.length-1;i++)bi.push(fluencyGramSupport(stats.internal2?.get(w.slice(i,i+2))||0,2));
  const lowerQuartile=xs=>{if(!xs.length)return .5;const a=[...xs].sort((x,y)=>x-y),k=Math.max(1,Math.ceil(a.length*.35));return a.slice(0,k).reduce((s,x)=>s+x,0)/k;};
  const triFloor=lowerQuartile(tri),biFloor=lowerQuartile(bi);
  const clusters=[...w.matchAll(/[bcdfghjklmnpqrstvwxyz]{2,}/g)].map(m=>m[0]).filter(x=>x.length<=4),clusterSupport=clusters.length?lowerQuartile(clusters.map(c=>fluencyGramSupport(stats.clusters?.get(c)||0,Math.min(3,c.length)))):.82;
  const vowelRuns=(w.match(/[aeiouy]+/g)||[]),syllableLike=vowelRuns.length;
  let rhythm=.74;if(syllableLike===2)rhythm=.96;else if(syllableLike===1||syllableLike===3)rhythm=.84;else if(syllableLike===0||syllableLike>=5)rhythm=.28;else rhythm=.62;
  if(vowelRuns.some(x=>x.length>=3))rhythm-=.18;if(/[bcdfghjklmnpqrstvwxyz]{4,}/.test(w))rhythm-=.22;if(/(.)\1\1/.test(w))rhythm-=.18;
  const closure=surfaceClosureIntegrity(w,stats,type,options),on=generatedOnsetRarityRisk(w,stats,type).risk,bound=orthographicBoundaryRisk(w,stats).risk;
  const len=w.length>=5&&w.length<=8?.96:w.length===4||w.length===9?.78:.54;
                                                                                                
                                                                                                                      
  const ambiguityHits=(w.match(/(?:eau|sci|sch|ei|ie|oi|au|ch|gue|dge)/g)||[]).length;
  const ambiguityPenalty=Math.min(.16,.045*ambiguityHits+(ambiguityHits>=2?.035:0))*(.72+.28*(1-triFloor));
  return clamp(.24*triFloor+.13*biFloor+.14*clusterSupport+.16*rhythm+.13*closure+.08*(1-on)+.06*(1-bound)+.06*len-ambiguityPenalty);
}

export function generatedOnsetRarityRisk(name,stats,candidateType='invented'){
  const w=normalizeName(name),type=String(candidateType||'invented');
  if(!w||['real','natural_surface','compound'].includes(type)||!stats?.size)return {risk:0,onset:'',count:0};
  const on=(w.match(/^[^aeiouy]+/)||[''])[0];if(on.length<2)return {risk:0,onset:on,count:on?(stats.onsets?.get(on)||0):0};
  const c=stats.onsets?.get(on)||0;let risk=0;
  if(on.length===2){
    if(c===0)risk=.97;else if(c===1)risk=.90;else if(c<=5)risk=.78;else if(c<=12)risk=.62;else if(c<=30)risk=.42;else if(c<=60)risk=.22;
  }else{
    if(c===0)risk=.98;else if(c===1)risk=.94;else if(c<=3)risk=.84;else if(c<=8)risk=.68;else if(c<=20)risk=.48;else if(c<=45)risk=.28;
  }
  return {risk:clamp(risk),onset:on,count:c};
}

export function orthographicBoundaryRisk(name,stats){
  const w=normalizeName(name);if(!w||!stats?.size)return {risk:0,onset:'',coda:'',onset_count:0,coda_count:0};
  const on=(w.match(/^[^aeiouy]+/)||[''])[0],co=(w.match(/[^aeiouy]+$/)||[''])[0];
  const oc=on?(stats.onsets?.get(on)||0):0,cc=co?(stats.codas?.get(co)||0):0;
  let r=0;
  if(on.length>=2){if(oc===0)r=Math.max(r,.96);else if(oc===1)r=Math.max(r,.72);else if(oc<=3)r=Math.max(r,.42);}
  if(co.length>=3){if(cc===0)r=Math.max(r,.90);else if(cc===1)r=Math.max(r,.62);else if(cc<=3)r=Math.max(r,.36);}
  if(on.length>=3&&oc<4)r=Math.max(r,.82);
  return {risk:clamp(r),onset:on,coda:co,onset_count:oc,coda_count:cc};
}

function inverseFrequency(count,total,pivot=0.01){
  if(!total) return .5;
  const p=count/total;
                                                                             
  return clamp(1/(1+p/pivot));
}


function supportBand(count,{zero=.18,one=.46,low=.66,mid=.88,high=.82}={}){
  if(count<=0)return zero;if(count===1)return one;if(count<=5)return low;if(count<=120)return mid;return high;
}

export function lexicalEndingIntegrity(name,stats){
  const w=normalizeName(name);if(!w||!stats?.size)return .5;
  const c3=stats.suffix3?.get(w.slice(-3))||0,c4=stats.suffix4?.get(w.slice(-4))||0,c5=w.length>=5?(stats.suffix5?.get(w.slice(-5))||0):0;
  const coda=(w.match(/[^aeiouy]+$/)||[''])[0],cc=coda?(stats.codas?.get(coda)||0):0;
  const s3=supportBand(c3,{zero:.12,one:.40,low:.66,mid:.90,high:.83});
  const s4=supportBand(c4,{zero:.20,one:.52,low:.75,mid:.94,high:.86});
  const s5=w.length>=6?supportBand(c5,{zero:.30,one:.62,low:.82,mid:.96,high:.90}):.70;
  const cs=coda?supportBand(cc,{zero:.16,one:.46,low:.69,mid:.91,high:.84}):.74;
  let q=.31*s3+.34*s4+.20*s5+.15*cs;
  if(/[bcdfghjklmnpqrstvwxyz]{4}$/.test(w))q-=.24;
  if(/[aeiouy]{3}$/.test(w))q-=.18;
  if(/(?:ii|uu|yy)$/.test(w))q-=.16;
  return clamp(q);
}


function gramCounts(words=[]){
  const maps={prefix3:new Map(),prefix4:new Map(),suffix3:new Map(),suffix4:new Map()},add=(m,k)=>m.set(k,(m.get(k)||0)+1),seen=new Set();
  for(const raw of words){const w=normalizeName(raw);if(!/^[a-z]{4,12}$/.test(w)||seen.has(w))continue;seen.add(w);add(maps.prefix3,w.slice(0,3));add(maps.suffix3,w.slice(-3));add(maps.prefix4,w.slice(0,4));add(maps.suffix4,w.slice(-4));}
  return {...maps,size:seen.size};
}

export function buildScientificTextureModel(scientificWords=[],embodiedWords=[]){
  return {scientific:gramCounts(scientificWords),embodied:gramCounts(embodiedWords)};
}

function scientificGramEnrichment(fragment,edge,n,model){
  if(!fragment||!model?.scientific?.size||!model?.embodied?.size)return {risk:0,science_count:0,embodied_count:0,enrichment:1};
  const key=`${edge}${n}`,sm=model.scientific[key],em=model.embodied[key],sc=sm?.get(fragment)||0,ec=em?.get(fragment)||0;
  const sr=(sc+.5)/(model.scientific.size+20),er=(ec+.5)/(model.embodied.size+20),ratio=sr/er;
  let risk=0;if(sc>=2&&ratio>=2){const support=Math.min(1,sc/3);risk=clamp(.70*Math.min(1,Math.log2(ratio)/4)+.30*support);}
  return {risk,science_count:sc,embodied_count:ec,enrichment:ratio};
}

export function scientificSurfaceTextureRisk(name,model,candidateType='invented'){
  const w=normalizeName(name),type=String(candidateType||'invented');if(!w||['real','natural_surface','compound'].includes(type)||w.length<5)return {risk:0,edge:'',fragment:'',science_count:0,embodied_count:0,enrichment:1};
  const probes=[['prefix',4,w.slice(0,4)],['suffix',4,w.slice(-4)],['prefix',3,w.slice(0,3)],['suffix',3,w.slice(-3)]];
  let best={risk:0,edge:'',fragment:'',science_count:0,embodied_count:0,enrichment:1};
  for(const [edge,n,frag] of probes){const x=scientificGramEnrichment(frag,edge,n,model);if(x.risk>best.risk)best={...x,edge,fragment:frag};}
  return best;
}

export function scientificCombiningFormRisk(name,candidateType='invented'){
  const w=normalizeName(name),type=String(candidateType||'invented');if(!w||['real','natural_surface','compound'].includes(type))return 0;
  let r=0;
  const prefixes=['tele','hydro','pyro','bio','geo','chrono','astro','neuro','cyto','holo','iso','nano','micro','macro','poly','mono','proto','pseudo','crypto'];
  const suffixes=['ome','some','ite','lith','pod','oid','ase','osis','itis','ium','ius','tron','gram','meter','morph','phyte','genic','genome'];
  for(const x of prefixes)if(w.startsWith(x)&&w.length>x.length+2){r=Math.max(r,x.length>=5?.34:.29);break;}
  for(const x of suffixes)if(w.endsWith(x)&&w.length>x.length+2){r=Math.max(r,x.length>=5?.34:.24);break;}
  if(/(?:ph|rh|th).*(?:ium|ite|ome|oid|pod|lith)$/.test(w))r=Math.max(r,.42);
  if(/^(?:pyro|hydro|cyto|neuro).*(?:pod|ome|ite|oid|lith)$/.test(w))r=Math.max(r,.62);
  return clamp(r);
}

export function pseudoLexicalEndingRisk(name,stats,candidateType='invented'){
  const w=normalizeName(name),type=String(candidateType||'invented');if(!w||['real','natural_surface','compound'].includes(type))return 0;
  const integrity=lexicalEndingIntegrity(w,stats),scientific=scientificCombiningFormRisk(w,type);
  let r=.78*(1-integrity)+.34*scientific;
  if(/(?:acle|icle|ecle|ocle|ucel|ial|ian|eon)$/.test(w)&&w.length>=6)r+=.10;
  if(/(?:amp|act|ome|ite)$/.test(w)&&w.length>=7)r+=.05;
  return clamp(r);
}


export function buildLexicalCaseStats(lexicon){
  const lower={prefix3:new Map(),prefix4:new Map(),suffix3:new Map(),suffix4:new Map()},proper={prefix3:new Map(),prefix4:new Map(),suffix3:new Map(),suffix4:new Map()};
  const add=(m,k)=>{if(k)m.set(k,(m.get(k)||0)+1);};
  const feed=(w,bucket)=>{if(!/^[a-z]{3,12}$/.test(w))return;add(bucket.prefix3,w.slice(0,3));add(bucket.suffix3,w.slice(-3));if(w.length>=4){add(bucket.prefix4,w.slice(0,4));add(bucket.suffix4,w.slice(-4));}};
  for(const w of lexicon?.lowercaseAttested||[])feed(w,lower);
                                                                                                         
  for(const [w,cf] of lexicon?.caseForms||[]){if(!cf?.lower&&cf?.capitalized)feed(w,proper);}
  return {lower,proper,lower_size:lexicon?.lowercaseAttested?.size||0,proper_size:[...(lexicon?.caseForms||[])].filter(([,cf])=>!cf?.lower&&cf?.capitalized).length};
}

export function productiveEdgeResidueRisk(name,stats,candidateType='invented'){
  const w=normalizeName(name),type=String(candidateType||'invented');if(!w||['real','natural_surface','compound'].includes(type)||w.length<6)return {risk:0,edge:'',fragment:'',count4:0,count3:0};
  const sides=[
    {edge:'prefix',fragment:w.slice(0,4),count4:stats?.prefix4?.get(w.slice(0,4))||0,count3:stats?.prefix3?.get(w.slice(0,3))||0},
    {edge:'suffix',fragment:w.slice(-4),count4:stats?.suffix4?.get(w.slice(-4))||0,count3:stats?.suffix3?.get(w.slice(-3))||0}
  ];
  let best={risk:0,edge:'',fragment:'',count4:0,count3:0};
  for(const x of sides){let r=0;if(x.count4>=80)r=.72;else if(x.count4>=40)r=.58;else if(x.count4>=20)r=.42;else if(x.count4>=10&&x.count3>=100)r=.30;else if(x.count4>=5&&x.count3>=200)r=.22;if(r>best.risk)best={risk:r,...x};}
  return best;
}

export function properCadenceRisk(name,caseStats,candidateType='invented'){
  const w=normalizeName(name),type=String(candidateType||'invented');if(!w||['real','natural_surface','compound'].includes(type)||!caseStats)return {risk:0,edge:'',fragment:'',proper_count:0,lower_count:0};
  const candidates=[];
  for(const [edge,frag,pmap,lmap] of [
    ['prefix4',w.slice(0,4),caseStats.proper?.prefix4,caseStats.lower?.prefix4],['suffix4',w.slice(-4),caseStats.proper?.suffix4,caseStats.lower?.suffix4],
    ['prefix3',w.slice(0,3),caseStats.proper?.prefix3,caseStats.lower?.prefix3],['suffix3',w.slice(-3),caseStats.proper?.suffix3,caseStats.lower?.suffix3]
  ]){
    const pc=pmap?.get(frag)||0,lc=lmap?.get(frag)||0,total=pc+lc,ratio=total?pc/total:0;let r=0;
    if(frag.length===4&&pc>=5)r=Math.min(1,.45*Math.min(1,pc/10)+.55*ratio);
    else if(frag.length===3&&pc>=12&&pc>lc*.60)r=Math.min(1,.30+.50*ratio);
    if(r>0)candidates.push({risk:r,edge,fragment:frag,proper_count:pc,lower_count:lc});
  }
                                                                                                   
  const tail=(w.match(/(?:issa|essa|ona|omon|ara|eria|enia)$/)||[''])[0];if(tail)candidates.push({risk:.36,edge:'tail',fragment:tail,proper_count:0,lower_count:0});
  return candidates.sort((a,b)=>b.risk-a.risk)[0]||{risk:0,edge:'',fragment:'',proper_count:0,lower_count:0};
}

export function lexicalEdgeResidueRisk(name,lexicon,candidateType='invented'){
  const w=normalizeName(name),type=String(candidateType||'invented');if(!w||['real','natural_surface','compound'].includes(type)||!lexicon?.lowercaseAttested||w.length<6)return {risk:0,fragment:'',edge:'',coverage:0};
  let best={risk:0,fragment:'',edge:'',coverage:0};
  for(let k=4;k<w.length;k++)for(const [frag,edge] of [[w.slice(0,k),'prefix'],[w.slice(-k),'suffix']]){
    if(!lexicon.lowercaseAttested.has(frag))continue;const coverage=k/w.length;let r=coverage>=.70?.70:coverage>=.55?.52:coverage>=.45?.36:0;
    if(r>best.risk)best={risk:r,fragment:frag,edge,coverage:clamp(coverage)};
  }
  return best;
}

export function surfaceEchoRisk(name,candidateType='invented'){
  const w=normalizeName(name),type=String(candidateType||'invented');if(!w||['real','natural_surface','compound'].includes(type))return 0;
  const count=(n)=>{const m=new Map();for(let i=0;i<=w.length-n;i++){const g=w.slice(i,i+n);m.set(g,(m.get(g)||0)+1);}return Math.max(0,...m.values());};
  let r=0;if(count(3)>=2)r=.72;else if(count(2)>=2)r=.48;if(/(.)\1/.test(w))r=Math.max(r,.18);return clamp(r);
}

export function pseudoDerivationalTailRisk(name,candidateType='invented'){
  const w=normalizeName(name),type=String(candidateType||'invented');if(!w||['real','natural_surface','compound'].includes(type))return 0;
  let r=0;
  if(/(?:ttal|ital|atal|etal)$/.test(w)&&w.length>=6)r=Math.max(r,.46);
  if(/(?:ctor|tor)$/.test(w)&&w.length>=6)r=Math.max(r,.34);
  if(/(?:phere|plex|glion)$/.test(w)&&w.length>=6)r=Math.max(r,.48);
  return clamp(r);
}



export function surfaceClosureIntegrity(name,stats,candidateType='invented',options={}){
  const w=normalizeName(name),type=String(candidateType||'invented');if(!w)return 0;if(['real','natural_surface'].includes(type)&&options?.evaluateReal!==true)return 1;if(!stats?.size)return .5;
  const ending=lexicalEndingIntegrity(w,stats),generatedOn=generatedOnsetRarityRisk(w,stats,type),rawOn=(w.match(/^[^aeiouy]+/)||[''])[0],on=(options?.evaluateReal===true&&['real','natural_surface'].includes(type))?{risk:0,onset:rawOn,count:rawOn?(stats.onsets?.get(rawOn)||0):0}:generatedOn,b=orthographicBoundaryRisk(w,stats);
  const p3=stats.prefix3?.get(w.slice(0,3))||0,p4=w.length>=4?(stats.prefix4?.get(w.slice(0,4))||0):0,s3=stats.suffix3?.get(w.slice(-3))||0,s4=w.length>=4?(stats.suffix4?.get(w.slice(-4))||0):0;
  const edgeSupport=(c3,c4)=>clamp(.35*supportBand(c3,{zero:.18,one:.44,low:.68,mid:.91,high:.84})+.65*supportBand(c4,{zero:.24,one:.55,low:.76,mid:.94,high:.87}));
  let q=.36*ending+.18*(1-on.risk)+.18*(1-b.risk)+.14*edgeSupport(p3,p4)+.14*edgeSupport(s3,s4);
  if(/[bcdfghjklmnpqrstvwxyz]{4,}$/.test(w))q-=.18;if(/[aeiouy]{3,}$/.test(w))q-=.14;if(/^(?:[bcdfghjklmnpqrstvwxyz]{3,})/.test(w)&&on.count<8)q-=.10;
  if(w.length>=5&&w.length<=8)q+=.035;return clamp(q);
}

export function residualProperFantasyTextureRisk(name,caseStats,candidateType='invented'){
  const w=normalizeName(name),type=String(candidateType||'invented');if(!w||['real','natural_surface','compound'].includes(type))return 0;
  const proper=properCadenceRisk(w,caseStats,type).risk;let tail=0;
  if(/(?:issa|essa|amon|emon|imon|omon|eria|oria|enia|iel|ael|eron|orin|aris|enna|enya)$/.test(w))tail=.52;
  else if(/(?:ara|ora|ian|ion|eth|ath|oth)$/.test(w)&&w.length>=6)tail=.30;
  let r=.62*proper+.38*tail;if(proper>=.58&&tail>=.30)r+=.16;if(proper>=.76)r+=.08;return clamp(r);
}

export function lexicalShapeDistinctiveness(name,stats){
  const w=normalizeName(name); if(!w||!stats?.size) return .5;
  const total=stats.size;
  const p2=inverseFrequency(stats.prefix2.get(w.slice(0,2))||0,total,.013);
  const p3=inverseFrequency(stats.prefix3.get(w.slice(0,3))||0,total,.0035);
  const s2=inverseFrequency(stats.suffix2.get(w.slice(-2))||0,total,.013);
  const s3=inverseFrequency(stats.suffix3.get(w.slice(-3))||0,total,.0035);
  const sk=w.replace(/[aeiouy]/g,'').replace(/(.)\1+/g,'$1').slice(0,6);
  const ks=inverseFrequency(stats.skeleton.get(sk)||0,total,.0015);
                                                                                 
  const rarity=.18*p2+.25*p3+.18*s2+.25*s3+.14*ks;
  return clamp(.18+.82*rarity);
}

export function genericDerivationRisk(name,candidateType='real'){
  const w=normalizeName(name); if(!w) return 1;
  let r=0;
                                                                                                        
  if(/(ing|ings)$/.test(w)) r+=.55;
  if(/(ness|ments?|ations?|itions?|ology|ologies|isms?)$/.test(w)) r+=.48;
  if(/(ers?|ors?)$/.test(w) && w.length>=6) r+= candidateType==='real'?.24:.16;
  if(/(able|ible|ally|ically|lessly|fully)$/.test(w)) r+=.30;
  if(/(ed|ly)$/.test(w) && w.length>=6) r+=.22;
  if(/^(super|micro|macro|meta|hyper|inter|multi|auto)[a-z]{3,}$/.test(w)) r+=.18;
  return clamp(r);
}

export function lexicalGenericityRisk(name,meta={},signals={}){
  const w=normalizeName(name); if(!w) return 1;
  const type=String(meta.candidate_type||'invented');
  const real=['real','natural_surface'].includes(type) || String(meta.lexical_status||'').startsWith('curated') || String(meta.lexical_status||'').includes('real');
  const n=k=>Number(signals[k]||0);
  const orthogonalCommonness=String(signals.lexical_commonness_axis_mode||'')==='orthogonal_ordinaryness_v1';
  let r=.08;
  if(real) r+=.28*genericDerivationRisk(w,type);
  const shape=n('lexical_shape_distinctiveness')||.5;
  if(real) r+=.18*(1-shape);
                                                                                                   
                                                                                                         
                                                                                           
                                                                                                     
                                                                                                 
                                       
  if(real) r+=.34*(orthogonalCommonness?.45:qualityCommonness(signals,.45));
  if(real) r+=.46*n('explicit_generic_real_risk');
  r+=.42*n('category_generic_risk');
  r+=.16*n('proper_name_risk')+.13*n('place_name_risk');
  const domain=String(meta.source_domain||'');
  if(real && /^(ui|runtime|compiler|systems|editor|protocol|data|software)$/i.test(domain)) r+=.07;
  if(real && w.length<=4) r-=.04;
  if(n('brand_exception')>=1) r-=.34;
  return clamp(r);
}


export function danglingFragmentRisk(name,lexicon,candidateType='invented'){
  const w=normalizeName(name);if(!w||!lexicon?.words||['real','natural_surface','compound'].includes(String(candidateType)))return 0;
  const known=x=>x.length>=4&&lexicon.words.has(x);
  let risk=0;
                                                                                          
                                                                               
  for(const k of [1,2]){
    if(w.length-k>=4){if(known(w.slice(0,-k)))risk=Math.max(risk,k===1?.92:.70);if(known(w.slice(k)))risk=Math.max(risk,k===1?.92:.70);}
  }
  for(let i=3;i<=w.length-3;i++)if(known(w.slice(0,i))&&known(w.slice(i)))risk=Math.max(risk,.58);
  return clamp(risk);
}

export function distinctiveNamePotential(name,features={},meta={}){
  const n=k=>Number(features[k]||0), w=normalizeName(name), type=String(meta.candidate_type||'invented');
  const shape=n('lexical_shape_distinctiveness')||.5;
  const entity=n('entityhood_score')||.5;
  const morph=n('morphology_integrity')||.5;
  const spelling=n('hear_to_spell')||.5;
  const pron=n('pronunciation_confidence')||.5;
  const novelty=n('novelty_score')||.5;
  const generic=n('lexical_genericity_risk');
  const pharma=n('pharma_fantasy_risk');
  const surname=Math.max(n('surname_like_risk'),n('proper_name_risk'));
  const place=n('place_name_risk'),category=n('category_generic_risk');
  const specificity=n('lexical_specificity'),physical=n('physicality_score');
  let v=.17*shape+.16*entity+.12*morph+.12*spelling+.11*pron+.12*novelty+.08*n('visual_silhouette')+.07*specificity+.05*physical;
  if(['splice','invented'].includes(type)) v+=.05*n('balanced_source_contribution');
  if(type==='compound') v+=.04*n('compound_relation_score');
  v-=.27*generic+.09*pharma+.08*surname+.06*place+.08*category;
  if(/^[a-z]{5,8}$/.test(w)) v+=.025;
  if(n('brand_exception')>=1) v+=.08;
  return clamp(v);
}

export function loadRankedWordList(filePath){
  if(!filePath || !fs.existsSync(filePath)) return {rank:new Map(),size:0,path:null};
  const lines=fs.readFileSync(filePath,'utf8').split(/\r?\n/).map(normalizeName).filter(w=>/^[a-z]{2,20}$/.test(w));
  const rank=new Map(); lines.forEach((w,i)=>{if(!rank.has(w))rank.set(w,i);});
  return {rank,size:rank.size,path:filePath};
}

export function rankedCommonnessRisk(name,ranked){
  const w=normalizeName(name),r=ranked?.rank?.get(w);
  if(r==null) return 0;
  return decileRisk(r,ranked.size);
}

function lexicalEditDistance(a,b){
  a=normalizeName(a);b=normalizeName(b);if(!a)return b.length;if(!b)return a.length;
  let prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const cur=[i];
    for(let j=1;j<=b.length;j++)cur[j]=Math.min(cur[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    prev=cur;
  }
  return prev[b.length];
}

export function buildLexicalConfusionIndex(words=[]){
                                                                                              
                                                                                                    
                                                                       
  const p2Len=new Map(),s2Len=new Map(),p1Len=new Map(),s1Len=new Map(),all=new Set();
  const add=(m,k,w)=>{if(!k)return;if(!m.has(k))m.set(k,[]);m.get(k).push(w);};
  for(const raw of words){
    const w=normalizeName(raw);if(!/^[a-z]{3,12}$/.test(w)||all.has(w))continue;all.add(w);
    const L=w.length;
    add(p2Len,`${L}|${w.slice(0,2)}`,w);add(s2Len,`${L}|${w.slice(-2)}`,w);
    add(p1Len,`${L}|${w[0]}`,w);add(s1Len,`${L}|${w.at(-1)}`,w);
  }
  return {p2Len,s2Len,p1Len,s1Len,words:all,size:all.size};
}

function addLengthWindow(pool,map,token,len,radius=2,cap=Infinity){
  if(!map||!token)return;
  for(let L=Math.max(3,len-radius);L<=Math.min(12,len+radius);L++){
    const xs=map.get(`${L}|${token}`)||[];
    for(const x of xs){pool.add(x);if(pool.size>=cap)return;}
  }
}

export function lexicalShadowRisk(name,index,meta={}){
  const w=normalizeName(name);if(!w||!index?.size)return {risk:0,nearest:'',edit:99,nearest_unrelated:'',unrelated_edit:99};
  if(index.words.has(w))return {risk:1,nearest:w,edit:0,nearest_unrelated:w,unrelated_edit:0};
  const pool=new Set(),L=w.length;
  addLengthWindow(pool,index.p2Len,w.slice(0,2),L,2);
  addLengthWindow(pool,index.s2Len,w.slice(-2),L,2);
  if(pool.size<80){
    addLengthWindow(pool,index.p1Len,w[0],L,2,900);
    if(pool.size<900)addLengthWindow(pool,index.s1Len,w.at(-1),L,2,900);
  }
  const A=normalizeName(meta.source_a||meta.formation_source_a||''),B=normalizeName(meta.source_b||meta.formation_source_b||'');
  let best=99,nearest='',bestUnrelated=99,nearestUnrelated='';
  for(const x of pool){
    const d=lexicalEditDistance(w,x);
    if(d<best){best=d;nearest=x;}
    if(x!==A&&x!==B&&d<bestUnrelated){bestUnrelated=d;nearestUnrelated=x;if(d<=1)break;}
  }
  const baseRisk=(d)=>d===1?.88:d===2?(w.length>=6?.54:.62):d===3?.18:0;
  const related=nearest&&(nearest===A||nearest===B);
  let risk=baseRisk(bestUnrelated<99?bestUnrelated:best);
                                                                                               
                                                                                                     
  if(bestUnrelated===99&&related)risk*=.28;
  const bal=Number(meta.balanced_source_contribution||0),pair=Number(meta.source_pair_quality||0);
  if(bestUnrelated>1&&bal>=.46&&pair>=.62)risk*=.76;
  if(String(meta.candidate_type||'')==='near_word')risk=Math.max(risk,bestUnrelated===1?.82:bestUnrelated===2?.46:0);
  return {risk:clamp(risk),nearest,edit:best,nearest_unrelated:nearestUnrelated,unrelated_edit:bestUnrelated};
}

export function generatedGrammaticalTailRisk(name,candidateType='invented'){
  const w=normalizeName(name),type=String(candidateType||'invented');if(!w||['real','natural_surface','compound'].includes(type))return 0;
  let r=0;
  if(w.length>=5&&/s$/.test(w)&&!/(ss|is|us)$/.test(w))r+=.16;
  if(/(?:ical|iac)$/.test(w))r+=.42;
  if(/(?:esis|osis|itis)$/.test(w))r+=.34;
  if(/(?:ially|ial)$/.test(w)&&w.length>=6)r+=.22;
  if(/(?:ative|itive|atory)$/.test(w))r+=.24;
  if(/(?:ators?|itors?)$/.test(w))r+=.32;
  if(/(?:ized|izer|izers)$/.test(w))r+=.34;
  return clamp(r);
}
