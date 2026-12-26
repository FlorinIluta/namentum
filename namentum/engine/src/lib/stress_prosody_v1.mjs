import { stripStress, isVowelPhone, estimatePhoneSyllables } from './cmudict.mjs';

export function stressLevel(phone){
  const m=String(phone||'').match(/([012])$/);return m?Number(m[1]):null;
}
export function stressPattern(phones=[]){return phones.filter(isVowelPhone).map(p=>stressLevel(p)??0);}
export function primaryStressVowelIndex(phones=[]){
  const vs=phones.map((p,i)=>isVowelPhone(p)?i:-1).filter(i=>i>=0);if(!vs.length)return -1;
  const p1=vs.find(i=>stressLevel(phones[i])===1);if(p1!=null)return p1;
  const p2=vs.find(i=>stressLevel(phones[i])===2);return p2!=null?p2:vs[0];
}
function vowelIndices(phones=[]){return phones.map((p,i)=>isVowelPhone(p)?i:-1).filter(i=>i>=0);}
function priorVowelIndex(phones,at){const vs=vowelIndices(phones).filter(i=>i<at);return vs.length?vs.at(-1):-1;}
function followingVowelIndex(phones,at){const vs=vowelIndices(phones).filter(i=>i>at);return vs.length?vs[0]:phones.length;}
function cleanJoin(phones=[]){
  const out=[];for(const raw of phones){if(!raw)continue;const base=stripStress(raw);if(out.length&&stripStress(out.at(-1))===base&&!isVowelPhone(base))continue;out.push(raw);}return out;
}
function normalizeHeadStress(phones=[],headStart=0){
                                                                                         
                                                                              
  const out=phones.map(String);let primary=-1;
  for(let i=headStart;i<out.length;i++)if(isVowelPhone(out[i])&&stressLevel(out[i])===1){primary=i;break;}
  if(primary<0){for(let i=headStart;i<out.length;i++)if(isVowelPhone(out[i])){primary=i;break;}}
  for(let i=0;i<out.length;i++)if(isVowelPhone(out[i])){
    const base=stripStress(out[i]);const level=i===primary?1:(i>=headStart?(stressLevel(out[i])===2?2:0):0);out[i]=`${base}${level}`;
  }
  return out;
}

   
                                                      
  
                                                                                        
                                                                                           
                                                                                           
   
export function stressAwareProsodicVariants(aPhones=[],bPhones=[],{maxSyllables=3,maxPhones=11}={}){
  if(!aPhones.length||!bPhones.length)return [];
  const aStress=primaryStressVowelIndex(aPhones),bStress=primaryStressVowelIndex(bPhones);if(aStress<0||bStress<0)return [];
  const aNextV=followingVowelIndex(aPhones,aStress),bPrevV=priorVowelIndex(bPhones,bStress);
  const aPrefixEnds=new Set([aStress+1,Math.min(aPhones.length,aStress+2),Math.min(aPhones.length,aNextV)]);
  const bSyllableFloor=bPrevV+1;
  const bStarts=new Set([bStress,Math.max(bSyllableFloor,bStress-1),Math.max(bSyllableFloor,bStress-2),bSyllableFloor]);
  const out=[],seen=new Set();
  for(const ae of aPrefixEnds)for(const bs of bStarts){
    const left=aPhones.slice(0,ae),right=bPhones.slice(bs);if(!left.length||!right.length)continue;
    let joined=cleanJoin([...left,...right]);const headStart=Math.max(0,joined.length-right.length);joined=normalizeHeadStress(joined,headStart);
    const bases=joined.map(stripStress);const key=bases.join(' ');if(seen.has(key))continue;seen.add(key);
    const syllables=estimatePhoneSyllables(joined);if(syllables<1||syllables>maxSyllables||joined.length>maxPhones)continue;
    const stress=stressPattern(joined);if(stress.filter(x=>x===1).length!==1)continue;
    out.push({phones:joined,recipe:`a_prefix_to_${ae}|b_head_from_${bs}`,syllables,stress_pattern:stress.join('-'),head_source:'b'});
  }
  return out;
}
