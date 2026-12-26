import fs from "node:fs";
import path from "node:path";
import { normalizeName } from "./text.mjs";

const VOWEL_RE = /^(AA|AE|AH|AO|AW|AY|EH|ER|EY|IH|IY|OW|OY|UH|UW)$/;
const PHONE_CLASS = {
  P:"stop",B:"stop",T:"stop",D:"stop",K:"stop",G:"stop",
  F:"fric",V:"fric",TH:"fric",DH:"fric",S:"fric",Z:"fric",SH:"fric",ZH:"fric",HH:"fric",
  CH:"affric",JH:"affric",
  M:"nasal",N:"nasal",NG:"nasal",
  L:"liquid",R:"liquid",W:"glide",Y:"glide"
};
const CLASS_MEMBERS = {
  vowel:["AA","AE","AH","AO","AW","AY","EH","ER","EY","IH","IY","OW","OY","UH","UW"],
  stop:["P","B","T","D","K","G"], fric:["F","V","TH","DH","S","Z","SH","ZH","HH"],
  affric:["CH","JH"], nasal:["M","N","NG"], liquid:["L","R"], glide:["W","Y"]
};
export const SPELLINGS = {
  AA:["a","o"], AE:["a"], AH:["u","a"], AO:["o","aw"], AW:["ow"], AY:["i","ai"],
  EH:["e"], ER:["er","ur"], EY:["a","ai"], IH:["i"], IY:["e","ee"], OW:["o"],
  OY:["oy"], UH:["u"], UW:["u","oo"],
  P:["p"],B:["b"],T:["t"],D:["d"],K:["k","c"],G:["g"],F:["f"],V:["v"],
  TH:["th"],DH:["th"],S:["s"],Z:["z","s"],SH:["sh"],ZH:["zh"],HH:["h"],
  CH:["ch"],JH:["j","g"],M:["m"],N:["n"],NG:["ng"],L:["l"],R:["r"],W:["w"],Y:["y"]
};

export function stripStress(phone) { return String(phone).replace(/[012]$/," ").trim(); }
export function isVowelPhone(phone) { return VOWEL_RE.test(stripStress(phone)); }
export function phoneClass(phone) {
  const p=stripStress(phone); return isVowelPhone(p) ? "vowel" : (PHONE_CLASS[p] || "other");
}
export function estimatePhoneSyllables(phones) { return phones.filter(isVowelPhone).length || 1; }

                                                                                                                                        
                                                                                                                                     
                                                                                 
const CMU_MEMO=new Map();
export function loadCmuDict(root) {
  const p=path.join(root,"data","corpora","cmudict.dict");
  if (!fs.existsSync(p)) return { entries:[], byWord:new Map(), brandPool:[], path:null };
  const st=fs.statSync(p),key=`${path.resolve(p)}|${st.mtimeMs}|${st.size}`;if(CMU_MEMO.has(key))return CMU_MEMO.get(key);
  const out=parseCmuDictFile(p);CMU_MEMO.set(key,out);return out;
}
function parseCmuDictFile(p) {
  const entries=[], byWord=new Map();
  for (const line of fs.readFileSync(p,"utf8").split(/\r?\n/)) {
    if (!line || line.startsWith(";;;")) continue;
    const m=line.match(/^(\S+)\s+(.+)$/); if (!m) continue;
    let raw=m[1].replace(/\(\d+\)$/,""), word=normalizeName(raw);
    if (!/^[a-z]{3,12}$/.test(word)) continue;
    const phones=m[2].trim().split(/\s+/);
    if (!phones.length) continue;
    const e={word,phones}; entries.push(e);
    if (!byWord.has(word)) byWord.set(word,[]);
    byWord.get(word).push(phones);
  }
  const brandPool=entries.filter(e=>e.word.length>=4 && e.word.length<=9 && estimatePhoneSyllables(e.phones)<=3);
  return {entries,byWord,brandPool,path:p};
}

export function mutatePhones(phones,rng,intensity=1) {
  const out=phones.map(stripStress);
  const positions=[...Array(out.length).keys()].filter(i=>phoneClass(out[i])!=="other");
  if (!positions.length) return out;
  const changes=Math.max(1,Math.min(intensity,positions.length));
  const used=new Set();
  for (let c=0;c<changes;c++) {
    let i=positions[Math.floor(rng()*positions.length)], guard=0;
    while (used.has(i) && guard++<20) i=positions[Math.floor(rng()*positions.length)];
    used.add(i);
    const cls=phoneClass(out[i]), members=CLASS_MEMBERS[cls] || [];
    if (!members.length) continue;
    const alt=members.filter(x=>x!==out[i]);
    if (alt.length) out[i]=alt[Math.floor(rng()*alt.length)];
  }
  return out;
}

export function spellPhones(phones,rng) {
  let s="";
  for (const raw of phones) {
    const p=stripStress(raw), opts=SPELLINGS[p] || [];
    if (!opts.length) continue;
    s += opts[Math.floor(rng()*opts.length)];
  }
                                                                             
  s=s.replace(/yy/g,"y").replace(/ww/g,"w").replace(/kk/g,"ck").replace(/sssh/g,"sh");
  s=s.replace(/([aeiou])\1\1+/g,"$1$1").replace(/ccc/g,"c");
  return normalizeName(s);
}

function cleanPhoneJoin(phones) {
  const out=[];
  for (const p0 of phones.map(stripStress)) {
    const p=stripStress(p0); if (!p) continue;
    if (out.length && out[out.length-1]===p && !isVowelPhone(p)) continue;
    out.push(p);
  }
  return out;
}

export function phonemeTemplateCandidate(cmu,rng,poolOverride=null) {
  const pool=(poolOverride?.length ? poolOverride : (cmu.brandPool || cmu.entries.filter(e=>e.word.length>=4 && e.word.length<=9 && estimatePhoneSyllables(e.phones)<=3)));
  if (!pool.length) return null;
  const e=pool[Math.floor(rng()*pool.length)];
  const intensity=rng()<0.78 ? 1 : 2;
  const phones=mutatePhones(e.phones,rng,intensity);
  let spelling=spellPhones(phones,rng);
  if (spelling===e.word || spelling.length<4 || spelling.length>9) {
    const phones2=mutatePhones(phones,rng,1);
    spelling=spellPhones(phones2,rng);
    return {spelling,phones:phones2,template_word:e.word,operator:"phoneme_template_mutation"};
  }
  return {spelling,phones,template_word:e.word,operator:"phoneme_template_mutation"};
}


function smoothCoinageHiatus(phones,rng) {
  const weak=new Set(['AH','ER','IH','EH','UH']);
  const out=[];
  for (const raw of phones.map(stripStress)) {
    const p=stripStress(raw); if(!p) continue;
    if(out.length && isVowelPhone(out[out.length-1]) && isVowelPhone(p)) {
      const prev=out[out.length-1],pw=weak.has(prev),cw=weak.has(p);
      if(pw&&!cw){out[out.length-1]=p;continue;}
      if(cw&&!pw)continue;
                                                                                              
                                                                                                    
      if(rng()<.5)out[out.length-1]=p;
      continue;
    }
    out.push(p);
  }
  return out;
}

                                                                                 
                                                                        
export function phonemeGuidedCoinage(cmu,rng,poolOverride=null) {
  const pool=(poolOverride?.length ? poolOverride : (cmu.brandPool || [])); if (!pool.length) return null;
  const a=pool[Math.floor(rng()*pool.length)], b=pool[Math.floor(rng()*pool.length)];
  if (!a || !b || a.word===b.word) return null;
  const pa=a.phones.map(stripStress), pb=b.phones.map(stripStress);
  const av=pa.map((p,i)=>isVowelPhone(p)?i:-1).filter(i=>i>=0);
  const bv=pb.map((p,i)=>isVowelPhone(p)?i:-1).filter(i=>i>=0);
  if (!av.length || !bv.length) return null;
  const cutA=Math.min(pa.length-1, av[Math.min(av.length-1, Math.floor(av.length*0.55))]+1);
  const cutB=Math.max(1, bv[Math.min(bv.length-1, Math.floor(bv.length*0.45))]);
  let phones=smoothCoinageHiatus(cleanPhoneJoin([...pa.slice(0,cutA),...pb.slice(cutB)]),rng);
  if (estimatePhoneSyllables(phones)>3 || phones.length>11) phones=smoothCoinageHiatus(cleanPhoneJoin([...pa.slice(0,Math.max(2,cutA-1)),...pb.slice(Math.min(pb.length-1,cutB+1))]),rng);
  if (rng()<0.22) phones=mutatePhones(phones,rng,1);
  phones=smoothCoinageHiatus(phones,rng);
  const spelling=spellPhones(phones,rng);
  return {spelling,phones,template_word:a.word,second_word:b.word,operator:"phoneme_guided_crossover"};
}

function parseBitPhones(row,rng) {
  const variants=String(row.phones||"").split("|").map(s=>s.trim()).filter(Boolean);
  if (!variants.length) return [];
  return variants[Math.floor(rng()*variants.length)].split(/\s+/).map(stripStress).filter(Boolean);
}

                                                                                      
                                                                       
export function phonemeBitsCandidate(bitRows,rng) {
  const groups={onset:[],vowel:[],coda:[]};
  for (const r of bitRows) if (groups[r.domain]) groups[r.domain].push(r);
  if (!groups.onset.length || !groups.vowel.length || !groups.coda.length) return null;
  const syllables=rng()<0.15?1:rng()<0.86?2:3;
  const phones=[], recipe=[];
  for (let s=0;s<syllables;s++) {
    const on=groups.onset[Math.floor(rng()*groups.onset.length)];
    const vo=groups.vowel[Math.floor(rng()*groups.vowel.length)];
    phones.push(...parseBitPhones(on,rng),...parseBitPhones(vo,rng));
    recipe.push(`${on.term}/${vo.term}`);
    const needCoda=s===syllables-1 ? rng()<0.86 : rng()<0.30;
    if (needCoda) {
      const co=groups.coda[Math.floor(rng()*groups.coda.length)];
      phones.push(...parseBitPhones(co,rng)); recipe[recipe.length-1]+=`/${co.term}`;
    }
  }
  const cleaned=cleanPhoneJoin(phones);
  const spelling=spellPhones(cleaned,rng);
  return {spelling,phones:cleaned,recipe:recipe.join("+"),operator:"phoneme_bits_template"};
}

export function phoneBoundaryTransplant(cmu,aWord,bWord,rng) {
  const pa=cmu.byWord.get(normalizeName(aWord))?.[0]?.map(stripStress);
  const pb=cmu.byWord.get(normalizeName(bWord))?.[0]?.map(stripStress);
  const template=cmu.brandPool?.[Math.floor(rng()*(cmu.brandPool?.length||1))];
  if (!pa?.length || !pb?.length || !template) return null;
  const pt=template.phones.map(stripStress);
  const firstV=pa.findIndex(isVowelPhone), lastVb=[...pb].map((p,i)=>isVowelPhone(p)?i:-1).filter(i=>i>=0).pop();
  const tv=pt.map((p,i)=>isVowelPhone(p)?i:-1).filter(i=>i>=0);
  if (firstV<0 || lastVb==null || !tv.length) return null;
  const onset=pa.slice(0,Math.max(1,firstV));
  const nucleusIndex=tv[Math.floor(rng()*tv.length)];
  const nucleus=[pt[nucleusIndex]];
  const coda=pb.slice(lastVb+1);
  let phones=cleanPhoneJoin([...onset,...nucleus,...(coda.length?coda:pb.slice(-1))]);
  if (rng()<0.35 && phones.length<7) phones=cleanPhoneJoin([...phones,...pt.slice(-1)]);
  return {spelling:spellPhones(phones,rng),phones,template_word:template.word,operator:"phone_boundary_transplant"};
}

export function buildOrthographicModelFromWords(words=[]) {
  const counts={2:new Map(),3:new Map(),4:new Map(),5:new Map(),6:new Map()};
  const seen=new Set();
  for (const raw of words) {
    const word=normalizeName(typeof raw === "string" ? raw : (raw?.word || raw?.term || ""));
    if (!word || seen.has(word)) continue;
    seen.add(word);
    const w=`^${word}$`;
    for (const n of [2,3,4,5,6]) {
      for (let i=0;i<=w.length-n;i++) {
        const g=w.slice(i,i+n); counts[n].set(g,(counts[n].get(g)||0)+1);
      }
    }
  }
  return counts;
}

                                                                                   
                                                                                    
                                                  
export function buildOrthographicModel(cmu) {
  return buildOrthographicModelFromWords((cmu?.entries || []).map(e=>e.word));
}

export function orthographicNaturalness(name, model) {
  const word=normalizeName(name); if (!word) return 0;
  const s=`^${word}$`, baseWeights={3:0.15,4:0.25,5:0.40,6:0.20};
  let score=0, usedWeight=0;
  for (const n of [3,4,5,6]) {
    const grams=[]; for (let i=0;i<=s.length-n;i++) grams.push(s.slice(i,i+n));
    if (!grams.length) continue;
    let weighted=0;
    for (const g of grams) {
      const c=model[n].get(g)||0;
      weighted += c>=10?1:c>=3?0.82:c>=1?0.45:0;
    }
    const cov=weighted/grams.length,w=baseWeights[n];score+=w*cov;usedWeight+=w;
  }
  return Math.max(0,Math.min(1,usedWeight?score/usedWeight:0));
}
