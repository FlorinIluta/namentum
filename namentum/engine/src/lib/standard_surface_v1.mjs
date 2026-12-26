import {clamp} from './text.mjs';
import {firstContactFluencyScore,surfaceClosureIntegrity,lexicalShapeDistinctiveness,genericDerivationRisk} from './lexical_intelligence.mjs';

export const standardSurfaceKey=x=>String(x||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'');
export const standardDomainLabel=x=>standardSurfaceKey(x);
export const standardDisplayTokens=x=>String(x||'').normalize('NFKD').match(/[A-Za-z0-9]+/g)||[];
export function verifiedCompoundStructureV1(display,components=[],evidencePairs=[]){
  const surface=standardSurfaceKey(display),parts=(components||[]).map(x=>String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,'')).filter(x=>x.length>=2);
  if(!surface||parts.length!==2||parts[0]===parts[1])return {valid:false,reason:'missing_or_invalid_components',parts};
  if(parts.join('')!==surface)return {valid:false,reason:'components_do_not_reconstruct_surface',parts};
  const normalizedPairs=(evidencePairs||[]).map(pair=>(pair||[]).map(x=>String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,'')).filter(Boolean)).filter(pair=>pair.length===2);
  if(normalizedPairs.length&&!normalizedPairs.some(pair=>pair[0]===parts[0]&&pair[1]===parts[1]))return {valid:false,reason:'components_not_backed_by_recorded_sources',parts};
  return {valid:true,reason:'recorded_components_reconstruct_surface',parts};
}
const alpha=x=>String(x||'').toLowerCase().replace(/[^a-z]+/g,'');
const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:.5;
const balance=xs=>{if(xs.length<2)return 1;const lens=xs.map(x=>x.length),hi=Math.max(...lens),lo=Math.min(...lens);return clamp(lo/Math.max(1,hi));};
export function standardSurfaceContractV1(display){const display_surface=String(display||'').trim().replace(/\s+/g,' '),surface_key=standardSurfaceKey(display_surface);return {display_surface,surface_key,domain_label:standardDomainLabel(display_surface),surface_word_count:String(standardDisplayTokens(display_surface).length)};}
export function analyzeStandardSurfaceV1(display,type,shape,{components=[]}={}){
  const toks=standardDisplayTokens(display),key=standardSurfaceKey(display),initial=type==='initialism',componentWords=(components||[]).map(alpha).filter(x=>x.length>=2),useComponents=type==='compound'&&componentWords.length>=2,words=useComponents?componentWords:toks.map(alpha).filter(x=>x.length>=2),multi=words.length>1;
  if(initial){const L=key.length,unique=new Set(key).size/Math.max(1,L),vowels=([...key].filter(x=>/[aeiouy]/.test(x)).length)/Math.max(1,L),lengthFit=L>=3&&L<=4?1:L===2||L===5?.76:.35,pronounceable=vowels>0&&vowels<.67&&!/^[^aeiouy]{3,}$/.test(key);return {fluency:clamp(.54+.18*lengthFit+.08*(pronounceable?1:.35)),closure:clamp(.58+.18*lengthFit+.08*unique),distinctiveness:clamp(.48+.22*unique),derivation:0,length_fit:lengthFit,phrase_balance:1,word_count:toks.length||1,analysis_mode:'initialism_structure',initialism_pronounceable_shape:pronounceable?1:0};}
  const scoreWords=words.length?words:[alpha(display)].filter(Boolean),flu=scoreWords.map(w=>firstContactFluencyScore(w,shape,multi?'real':type)),close=scoreWords.map(w=>surfaceClosureIntegrity(w,shape,multi?'real':type)),dist=scoreWords.map(w=>lexicalShapeDistinctiveness(w,shape)),deriv=scoreWords.map(w=>genericDerivationRisk(w,multi?'real':type));
  const len=key.length,lengthFit=multi?(len>=6&&len<=16?1:len<=20?.72:.42):(len>=4&&len<=9?1:len===3||len===10?.78:.55),phraseBalance=balance(scoreWords);
  return {fluency:clamp(mean(flu)),closure:clamp(mean(close)),distinctiveness:clamp(mean(dist)),derivation:clamp(mean(deriv)),length_fit:lengthFit,phrase_balance:phraseBalance,word_count:toks.length||1,analysis_mode:useComponents?'component_words_closed_compound':multi?'constituent_words':'single_token'};
}
