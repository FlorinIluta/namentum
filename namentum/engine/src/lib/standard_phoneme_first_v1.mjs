import {clamp,normalizeName} from './text.mjs';
import {stripStress,isVowelPhone,orthographicNaturalness} from './cmudict.mjs';
import {firstContactFluencyScore,surfaceClosureIntegrity,lexicalShapeDistinctiveness,orthographicBoundaryRisk,productiveEdgeResidueRisk,hunspellCaseProperRisk,properCadenceRisk,residualProperFantasyTextureRisk,lexicalEdgeResidueRisk,surfaceEchoRisk,pseudoDerivationalTailRisk,lexicalInflectionRisk} from './lexical_intelligence.mjs';

const FRONT_VOWELS=new Set(['IY','IH','EH','EY']);
const VOWELS=new Set(['AA','AE','AH','AO','AW','AY','EH','ER','EY','IH','IY','OW','OY','UH','UW']);
const SIBILANTS=new Set(['S','Z','SH','ZH','CH','JH']);
const add=(m,k)=>m.set(k,(m.get(k)||0)+1);
const lowMean=(xs,f=.35)=>{if(!xs.length)return 0;const a=[...xs].sort((x,y)=>x-y),n=Math.max(1,Math.ceil(a.length*f));return a.slice(0,n).reduce((s,x)=>s+x,0)/n;};
const support=c=>c<=0?0:c===1?.24:c<=4?.44:c<=15?.62:c<=80?.79:c<=400?.91:1;

   
                                                                                     
                                                                                    
                                                                                             
   
export function buildStandardPhoneModelV1(cmu){
  const bigram=new Map(),trigram=new Map(),cluster=new Map();
  for(const e of cmu?.entries||[]){
    const p=(e.phones||[]).map(stripStress).filter(Boolean),s=['^',...p,'$'];
    for(let i=0;i<s.length-1;i++)add(bigram,s.slice(i,i+2).join(' '));
    for(let i=0;i<s.length-2;i++)add(trigram,s.slice(i,i+3).join(' '));
    let run=[];for(const ph of p){if(isVowelPhone(ph)){if(run.length)add(cluster,run.join(' '));run=[];}else run.push(ph);}if(run.length)add(cluster,run.join(' '));
  }
  return {bigram,trigram,cluster,entry_count:Number(cmu?.entries?.length||0)};
}

export function phonologicalTextureRiskV1(phones){
  const p=(phones||[]).map(stripStress).filter(Boolean),cons=p.filter(x=>!isVowelPhone(x));
  if(!p.length)return {risk:1,reasons:['no_phones'],repeated_consonant_pair:false,sibilant_ratio:0,max_phone_repetition:0};
  const reasons=[];let risk=0;const hit=(v,r)=>{risk=Math.max(risk,v);if(!reasons.includes(r))reasons.push(r);};
  const pairCounts=new Map();
  for(let i=0;i<p.length-1;i++)if(!isVowelPhone(p[i])&&!isVowelPhone(p[i+1])){const k=`${p[i]} ${p[i+1]}`;pairCounts.set(k,(pairCounts.get(k)||0)+1);}
  const repeatedConsonantPair=[...pairCounts.values()].some(v=>v>=2);
  if(repeatedConsonantPair)hit(.76,'repeated_consonant_pair');
  const phoneCounts=new Map();for(const x of cons)phoneCounts.set(x,(phoneCounts.get(x)||0)+1);
  const maxPhoneRepetition=Math.max(0,...phoneCounts.values());
  if(maxPhoneRepetition>=3&&cons.length<=7)hit(.62,'repeated_consonant_load');
  const sib=cons.filter(x=>SIBILANTS.has(x)).length,sibilantRatio=cons.length?sib/cons.length:0;
  if(sib>=3&&sibilantRatio>=.50)hit(.70,'sibilant_heavy');
  const vowels=p.filter(isVowelPhone),vowelCounts=new Map();for(const x of vowels)vowelCounts.set(x,(vowelCounts.get(x)||0)+1);
  if(vowels.length>=3&&Math.max(0,...vowelCounts.values())>=3)hit(.48,'monovowel_three_syllable');
  return {risk:clamp(risk),reasons,repeated_consonant_pair:repeatedConsonantPair,sibilant_ratio:sibilantRatio,max_phone_repetition:maxPhoneRepetition};
}

export function phoneSequenceQualityV1(phones,model){
  const p=(phones||[]).map(stripStress).filter(Boolean),s=['^',...p,'$'];
  if(!p.length)return {applicable:false,score:0,reason:'no_phones',syllables:0,max_consonant_run:0,trigram_floor:0,bigram_floor:0,cluster_floor:0,cluster_risk:1};
  const bs=[],ts=[];for(let i=0;i<s.length-1;i++)bs.push(support(model?.bigram?.get(s.slice(i,i+2).join(' '))||0));for(let i=0;i<s.length-2;i++)ts.push(support(model?.trigram?.get(s.slice(i,i+3).join(' '))||0));
  const runs=[];let run=[];for(const ph of p){if(isVowelPhone(ph)){if(run.length)runs.push(run),run=[];}else run.push(ph);}if(run.length)runs.push(run);
  const maxRun=Math.max(0,...runs.map(x=>x.length)),clusterSupports=runs.filter(x=>x.length>=2).map(x=>support(model?.cluster?.get(x.join(' '))||0)),clusterFloor=clusterSupports.length?lowMean(clusterSupports):1;
  let clusterRisk=0;for(const x of runs){const c=model?.cluster?.get(x.join(' '))||0;if(x.length>=5)clusterRisk=Math.max(clusterRisk,.98);else if(x.length===4)clusterRisk=Math.max(clusterRisk,c>=20?.34:c>=6?.66:.94);else if(x.length===3)clusterRisk=Math.max(clusterRisk,c>=40?.12:c>=15?.30:c>=5?.58:.84);}
  const syllables=p.filter(isVowelPhone).length,syllableFit=syllables===2?1:syllables===1||syllables===3?.82:syllables===4?.35:0,texture=phonologicalTextureRiskV1(p);
  const triFloor=lowMean(ts),biFloor=lowMean(bs),score=clamp(.37*triFloor+.28*biFloor+.14*clusterFloor+.12*syllableFit+.05*(1-clusterRisk)+.04*(1-texture.risk));
  const hard=syllables>=1&&syllables<=3&&maxRun<=4&&clusterRisk<.72&&texture.risk<.62&&triFloor>=.30&&score>=.72;
  return {applicable:true,score,pass:hard,reason:hard?'supported_phone_shape':'weak_phone_shape',syllables,max_consonant_run:maxRun,trigram_floor:triFloor,bigram_floor:biFloor,cluster_floor:clusterFloor,cluster_risk:clusterRisk,texture_risk:texture.risk,texture_reasons:texture.reasons.join('|'),sibilant_ratio:texture.sibilant_ratio,max_phone_repetition:texture.max_phone_repetition};
}

function graphemeOptions(phone,i,phones){
  const p=stripStress(phone),final=i===phones.length-1,next=stripStress(phones[i+1]||'');
  const base={
    AA:[['a',1],['o',.76]],AE:[['a',1]],AH:final?[['a',1],['u',.82]]:[['a',1],['u',.88]],AO:[['o',1],['aw',.70]],AW:[['ow',1],['ou',.84]],AY:final?[['y',1],['ie',.88],['i',.68]]:[['i',1],['ai',.82]],EH:[['e',1]],ER:[['er',1],['ur',.76]],EY:final?[['ay',1],['ai',.78],['a',.60]]:[['a',1],['ai',.88],['ei',.66]],IH:[['i',1]],IY:final?[['y',1],['ee',.86],['i',.72]]:[['e',1],['ee',.90],['i',.70]],OW:final?[['o',1],['ow',.78]]:[['o',1],['oa',.76]],OY:[['oy',1],['oi',.72]],UH:[['u',1],['oo',.62]],UW:[['u',1],['oo',.88]],
    P:[['p',1]],B:[['b',1]],T:[['t',1]],D:[['d',1]],G:[['g',1]],F:[['f',1]],V:[['v',1]],TH:[['th',1]],DH:[['th',.90]],S:[['s',1]],Z:[['z',1],['s',.82]],SH:[['sh',1]],ZH:[['zh',.42]],HH:[['h',1]],CH:[['ch',1]],JH:[['j',1],['g',.72]],M:[['m',1]],N:[['n',1]],NG:[['ng',1]],L:[['l',1]],R:[['r',1]],W:[['w',1]],Y:[['y',1]]
  };
  if(p==='K'){if(final)return [['k',1],['ck',.84]];if(FRONT_VOWELS.has(next))return [['k',1],['c',.34]];return [['c',1],['k',.92]];}
  return base[p]||[['',.08]];
}

function realizationRiskV1(name){
  const w=normalizeName(name);let risk=0;const reasons=[];const hit=(r,why)=>{if(r>risk)risk=r;if(!reasons.includes(why))reasons.push(why);};
  if(/zh/.test(w))hit(.88,'opaque_zh');
  if(/(?:sci|sce)/.test(w))hit(.70,'ambiguous_sc_front_vowel');
  if(/[bcdfghjklmnpqrstvwxyz]{4,}/.test(w))hit(.94,'orthographic_cluster_4plus');
  if(/[aeiou]{3,}/.test(w))hit(.82,'vowel_run_3plus');
  if(/(?:ai|ei)$/.test(w))hit(.58,'weak_final_vowel_digraph');
  if(/(?:ee|oo)$/.test(w)&&w.length>=7)hit(.50,'long_final_vowel_tail');
  if(/^[bcdfghjklmnpqrstvwxyz]{3}/.test(w))hit(.54,'heavy_initial_cluster');
  if(/[bcdfghjklmnpqrstvwxyz]{3}$/.test(w))hit(.58,'heavy_final_cluster');
  if(/(?:sc|sk)[bcdfghjklmnpqrstvwxyz]/.test(w))hit(.60,'stacked_s_cluster');
  if(/(?:ck|ng|sh|ch|th)[bcdfghjklmnpqrstvwxyz]{2,}/.test(w))hit(.62,'heavy_post_digraph_cluster');
  if(/(?:ee|oo)[bcdfghjklmnpqrstvwxyz]$/.test(w))hit(.34,'long_vowel_plus_single_coda');
  if(/(.)\1\1/.test(w))hit(.86,'triple_letter');
  return {risk:clamp(risk),reasons};
}

function spellingBeamV1(phones,{beamWidth=128,maxLetters=10}={}){
  const p=(phones||[]).map(stripStress).filter(Boolean);let beam=[{surface:'',mapping_weight:1}];
  for(let i=0;i<p.length;i++){
    const next=[];for(const b of beam)for(const [g,w] of graphemeOptions(p[i],i,p)){let surface=`${b.surface}${g}`.replace(/yy/g,'y').replace(/ww/g,'w').replace(/ccc/g,'c');if(surface.length<=maxLetters)next.push({surface,mapping_weight:b.mapping_weight*w});}
    const uniq=new Map();for(const x of next){const old=uniq.get(x.surface);if(!old||x.mapping_weight>old.mapping_weight)uniq.set(x.surface,x);}beam=[...uniq.values()].sort((a,b)=>b.mapping_weight-a.mapping_weight||a.surface.localeCompare(b.surface)).slice(0,beamWidth);
  }
  return beam;
}

function scorePhonemeSpellingsV1(phones,{shape,orthographicModel,phoneModel,lexicon=null,caseStats=null,lexicalAuthority=null,minLength=4,maxLength=9}={}){
  const phone=phoneSequenceQualityV1(phones,phoneModel);if(!phone.pass)return {phone,candidates:[]};
  const candidates=[];for(const x of spellingBeamV1(phones,{maxLetters:maxLength+1})){
    const name=normalizeName(x.surface);if(!new RegExp(`^[a-z]{${minLength},${maxLength}}$`).test(name))continue;
    const orthographic=orthographicNaturalness(name,orthographicModel),fluency=firstContactFluencyScore(name,shape,'invented'),closure=surfaceClosureIntegrity(name,shape,'invented'),distinctiveness=lexicalShapeDistinctiveness(name,shape),boundary=orthographicBoundaryRisk(name,shape).risk,productive=productiveEdgeResidueRisk(name,shape,'invented').risk,realization=realizationRiskV1(name),mapping=Math.max(.18,Math.pow(Math.max(.0001,x.mapping_weight),1/Math.max(2,phones.length))),properCase=hunspellCaseProperRisk(name,lexicon),properCadence=properCadenceRisk(name,caseStats,'invented').risk,properTexture=residualProperFantasyTextureRisk(name,caseStats,'invented'),edgeResidue=lexicalEdgeResidueRisk(name,lexicon,'invented').risk,echo=surfaceEchoRisk(name,'invented'),pseudoTail=pseudoDerivationalTailRisk(name,'invented'),lexicalHit=Boolean(lexicalAuthority?.lemmaIndex?.has?.(name)||lexicalAuthority?.byTerm?.has?.(name)),spellingCollision=Boolean(lexicon?.words?.has?.(name)),inflection=lexicalInflectionRisk(name,lexicon,'invented'),inflectionCollision=Boolean(inflection?.base&&Number(inflection?.risk||0)>=.25);
    const lengthFit=name.length>=5&&name.length<=8?1:name.length===4||name.length===9?.78:.54,collisionRisk=Math.max(properCase,properTexture,.72*properCadence,.86*edgeResidue,.70*echo,.78*pseudoTail);
    const score=clamp(.20*orthographic+.18*fluency+.16*closure+.16*phone.score+.08*distinctiveness+.05*(1-boundary)+.04*(1-productive)+.07*mapping+.03*lengthFit+.03*(1-collisionRisk)-.18*realization.risk-.08*phone.texture_risk);
    const realizationOrthoFloor=phone.syllables===1?.62:phone.syllables===3?.68:.60,realizationScoreFloor=phone.syllables===1?.82:phone.syllables===3?.85:.83,admissionOrthoFloor=phone.syllables===3?.75:.74,admissionScoreFloor=phone.syllables===3?.88:.87,exceptionalCompact=name.length===4&&orthographic>=.82&&distinctiveness>=.85&&phone.score>=.94&&mapping>=.93,admissibleLength=(name.length>=5&&name.length<=8)||exceptionalCompact;
    const realizationPass=orthographic>=realizationOrthoFloor&&fluency>=.85&&closure>=.80&&boundary<=.58&&productive<=.44&&mapping>=.88&&realization.risk<.48&&phone.texture_risk<.62&&score>=realizationScoreFloor;
    const admissionPass=realizationPass&&admissibleLength&&!lexicalHit&&!spellingCollision&&!inflectionCollision&&orthographic>=admissionOrthoFloor&&fluency>=.88&&closure>=.86&&distinctiveness>=.79&&boundary<=.52&&productive<=.40&&mapping>=.90&&realization.risk<.40&&phone.texture_risk<.58&&phone.score>=.82&&score>=admissionScoreFloor&&collisionRisk<.36&&properCase<.86&&properTexture<.50&&properCadence<.60&&edgeResidue<.42&&echo<.45&&pseudoTail<.48;
    candidates.push({name,score,realization_pass:realizationPass,admission_pass:admissionPass,admissible_length:admissibleLength,exceptional_compact:exceptionalCompact,orthographic,fluency,closure,distinctiveness,boundary_risk:boundary,productive_edge_risk:productive,mapping_weight:mapping,realization_risk:realization.risk,realization_reasons:realization.reasons.join('|'),lexical_hit:lexicalHit,spelling_collision:spellingCollision,inflection_collision:inflectionCollision,inflection_base:String(inflection?.base||''),inflection_risk:Number(inflection?.risk||0),proper_case_risk:properCase,proper_cadence_risk:properCadence,proper_texture_risk:properTexture,lexical_edge_residue_risk:edgeResidue,surface_echo_risk:echo,pseudo_tail_risk:pseudoTail,collision_risk:collisionRisk});
  }
  return {phone,candidates};
}

   
                                                                                        
                                                                                         
                                                                                      
                                                                   
   
export function bestReadablePhonemeSpellingV1(phones,ctx={}){
  const {phone,candidates}=scorePhonemeSpellingsV1(phones,ctx);if(!phone.pass)return {accepted:false,phone,reason:phone.reason,candidates_considered:0};
  candidates.sort((a,b)=>Number(b.realization_pass)-Number(a.realization_pass)||b.score-a.score||b.orthographic-a.orthographic||a.name.localeCompare(b.name));const best=candidates.find(x=>x.realization_pass)||candidates[0]||null;
  if(!best||!best.realization_pass)return {accepted:false,phone,reason:'weak_spelling_realization',candidates_considered:candidates.length,best};
  return {accepted:true,phone,reason:'supported_phone_spelling_realization',candidates_considered:candidates.length,...best};
}

   
                                                                                      
                                                                                          
                                                                                            
   
export function realizePhonemeSpellingV1(phones,ctx={}){
  const {phone,candidates}=scorePhonemeSpellingsV1(phones,ctx);if(!phone.pass)return {accepted:false,phone,reason:phone.reason,candidates_considered:0};
  candidates.sort((a,b)=>Number(b.admission_pass)-Number(a.admission_pass)||b.score-a.score||b.distinctiveness-a.distinctiveness||a.name.localeCompare(b.name));const best=candidates.find(x=>x.admission_pass)||candidates[0]||null;
  if(!best||!best.admission_pass)return {accepted:false,phone,reason:'phoneme_surface_not_admissible_as_invention',candidates_considered:candidates.length,best};
  return {accepted:true,phone,reason:'supported_phone_and_novel_spelling',candidates_considered:candidates.length,...best};
}

export function phonemeFirstQualityV1(phones,name,ctx={}){
  const chosen=realizePhonemeSpellingV1(phones,ctx);if(!chosen.accepted)return chosen;return {...chosen,requested_surface:normalizeName(name),surface_matches:normalizeName(name)===chosen.name};
}
