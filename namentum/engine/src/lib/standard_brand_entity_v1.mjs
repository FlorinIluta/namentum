import {clamp} from './text.mjs';
import {namingRoleV1} from './standard_concept_pair_v1.mjs';

const num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
const lexfiles=row=>String(row?.lexfiles||'').split('|').filter(Boolean);

function familyPrior(row={}){
  const f=String(row.source_family||'');
  return f==='concrete'?.88:f==='natural'?.86:f==='descriptor'?.42:f==='action'?.42:f==='abstract'?.18:.40;
}

function lexfileEntityPrior(row={}){
  const xs=lexfiles(row); let best=.38;
  const lift=(re,v)=>{if(xs.some(x=>re.test(x)))best=Math.max(best,v);};
  lift(/noun\.(shape|artifact|object|location)/,.86);
  lift(/noun\.(plant|animal)/,.88);
  lift(/noun\.phenomenon/,.82);
  lift(/noun\.event/,.55);
  lift(/noun\.communication/,.32);
  lift(/noun\.feeling/,.32);
  lift(/noun\.(act|process)/,.30);
  lift(/noun\.group/,.30);
  lift(/noun\.(cognition|relation|time|possession|quantity)/,.28);
  lift(/noun\.state/,.24);
  lift(/noun\.attribute/,.22);
  if(xs.some(x=>/noun\.(body|food|substance)/.test(x)))best=Math.min(best,.32);
  return best;
}

function lengthFit(w=''){
  const n=w.length;
  return n>=4&&n<=8?1:n===3||n===9?.82:n===10?.62:.42;
}
function senseFit(v){const n=Math.max(1,num(v,1));return n===1?.70:n<=3?.95:n<=6?1:n<=10?.80:.58;}
function distinctFit(v){const x=clamp(num(v,.5));return clamp(1-Math.abs(x-.78)/.36);}

   
                                                                            
                                                                             
                                                              
  
                                                                         
                                                                             
                                                             
   
export function standardRealWordBrandEntityV1(row={},surface={}){
  const w=String(row.term||surface.name||'').toLowerCase().replace(/[^a-z]/g,'');
  if(!w)return {score:0,policy:'standard_real_word_brand_entity_v1',role:'unknown',reason:'missing_surface'};
  const role=namingRoleV1(row),family=familyPrior(row),lex=lexfileEntityPrior(row),distinct=distinctFit(surface.distinctiveness),length=lengthFit(w),senses=senseFit(row.sense_count),physical=clamp(num(row.physical_semantic,0));
  let score=.30*family+.30*lex+.16*distinct+.10*length+.08*senses+.06*physical;

  const imageLex=lexfiles(row).some(x=>/noun\.(shape|artifact|object|location|plant|animal|phenomenon)/.test(x));
  const dynamicLex=lexfiles(row).some(x=>/noun\.event/.test(x));
  if(!imageLex){
    if(role==='abstract_quality')score-=dynamicLex?.12:.48;
    else if(role==='action_idea')score-=.34;
    else if(String(row.source_family||'')==='descriptor')score-=.22;
    else if(String(row.source_family||'')==='abstract')score-=.26;
  }
  if(/(?:ology|graphy|cracy|ocracy)$/.test(w))score-=.14;
  else if(/(?:tion|sion|ment|ness|ity|ism|ance|ence|acy|ship|hood|ics)$/.test(w))score-=.10;
  if(/(?:ing|ed)$/.test(w))score-=.06;
  if(String(row.pos||'')==='v'&&!lexfiles(row).some(x=>x.startsWith('noun.')))score-=.06;

  return {score:clamp(score),policy:'standard_real_word_brand_entity_v1',role,reason:'project_neutral_whole_word_entity_evidence'};
}

export const STANDARD_REAL_WORD_ENTITY_FLOOR_V1=Object.freeze({close_to_brief:.34,balanced:.28,evocative_wild:.15});
export const STANDARD_DEANCHORED_REAL_SHARE_V1=Object.freeze({close_to_brief:0,balanced:.10,evocative_wild:.25});
export const STANDARD_DEANCHORED_REAL_PENALTY_V1=Object.freeze({close_to_brief:.14,balanced:.10,evocative_wild:.02});
