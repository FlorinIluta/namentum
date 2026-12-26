import crypto from 'node:crypto';
import {interpretationSensesV1,interpretationPhraseKeyV1} from './standard_interpretation_lexicon_v1.mjs';

                                                                                                                                       
                                                                                                                              
                                                                                                                                
  
                                                                                                                                  
                                                                                                                                    
                                                                                                                             
                                                                                                                          
                                                                                                                                  
                                                                                                                              
                                                                                                                                 
                                                                                                                                    
                                                                                                                          
                                                                                         
                                                                                                                                      
                                                                                                                            
                                                                                                                                    
                                                                                        
export const NQR2_FRAME_POLICY_ID='NQR2_BRIEF_FRAME_V1';
export const NQR2_FRAME_SCHEMA='nqr2.brief_frame.v1';
export const NQR2_FRAME_RELATION_TYPES=Object.freeze(['modifier_head','compound_head','activity_object','agent_activity','activity_setting','category_audience','category_customer','category_purpose_activity','qualifier']);

const W=s=>new Set(s.split(/\s+/).filter(Boolean));
const DET=W('a an the this that these those every each another either neither whatever');
const POSS=W('my our your their his her its whose');
const QUANT=W('some any all many few several much more most less lots lot plenty both one two three four five six seven eight nine ten twelve twenty hundred thousand dozen couple etc');
                                                                                                                             
                                                                                                                                     
                                                                                                                                       
const QUANT_DET=W('some any all many few several much more most less both');
const QUANT_NOUN=W('lots lot plenty one two three four five six seven eight nine ten twelve twenty hundred thousand dozen couple');
                                                                                                              
                                                                                                                                      
const INTRO_SUBJ=W("we i"),INTRO_SUBJ_COP=W("we're i'm"),INTRO_LIGHT=W('run own have opened'),INTRO_LIGHT_DET=W('a an the our my');
                                                                                                                       
const COP_NEG_CONTR=W("isn't aren't wasn't weren't");
const FIRST_POSS=W('our my'),FIRST_SUBJ=W("we i we're i'm we've i've we'll i'll we'd i'd");
                                                                                                                                       
const CUSTOMER_ROLE=W('customer customers client clients clientele user users buyer buyers shopper shoppers patron patrons guest guests patient patients visitor visitors member members audience audiences subscriber subscribers reader readers listener listeners');
const PRON=W('i we you he she it they me us him them myself ourselves yourself yourselves themselves itself himself herself someone somebody something anyone anything everyone everything nobody here there which who whom what');
const PRON_COP=W("we're i'm it's that's they're you're he's she's there's here's what's who's");
const PRON_AUX=W("we've i've they've you've we'll i'll they'll you'll it'll we'd i'd they'd");
const NEG_AUX=W("don't doesn't didn't isn't aren't wasn't weren't won't can't cannot shouldn't wouldn't couldn't");
const SUBJ_PRON=W('i we they he she it you this that');
const COP=W('am is are was were be been being');
const AUX=W('do does did can could will would should shall may might must have has had');
const PREP=W('for to in at on from with of by about into onto over under near around across through between among within like via per after before during since until toward towards beside besides inside outside throughout against along behind beyond upon');
const COORD=W('and or nor plus');
const CONTRAST=W('but yet however although though whereas');
const NEG=W('not no never without nothing none nor neither');
const NEG_SCOPE_NP=W('no nothing none neither');
const EXCL_NP=W('except excluding');
const INTENS=W('too very so really quite extremely truly highly incredibly fairly somewhat just even especially mainly mostly primarily mostly also only always often usually particularly genuinely');
const REL=W('that which who whom where');
const SETTING_PREP=W('in at on from near around inside across throughout within');
const STYLE=W('feel feels sound sounds look looks seem seems appear appears');
const INTRO_VERB=W('run runs own owns operate operates manage manages have has opened started launched founded established');
const INTRO_GERUND=W('opening starting launching founding running establishing');
const INTRO_BASE=W('open start launch found run establish');
const DESIRE=W('want wants need needs plan plans hope hopes aim aims like love would going looking trying');
const TOPIC_PART=new Map([['focused','on'],['focusing','on'],['focussed','on'],['centred','on'],['centered','on'],['specializing','in'],['specialising','in'],['specialized','in'],['specialised','in'],['dedicated','to'],['devoted','to'],['committed','to']]);
const PLACE_PART=W('based located situated');
const ACTION_PART=W('offering selling serving making providing delivering supplying producing creating teaching bringing giving renting hiring');
const HELPER=W('help helps helping enable enables enabling allow allows allowing let lets');
const LIGHT_ALWAYS=W('get gets got getting');
const NAME_WORDS=W('name names naming');
const TEMPORAL_MOD=W('last next every each this per');
const FRAME_NOUN=W('goal goals mission aim vision plan idea purpose focus dream ambition passion motto priority');
const NAME_DOMAIN_NEXT=W('generator tool software service engine platform system app application');
const IRREG_PLURAL=new Map([['children','child'],['women','woman'],['men','man'],['feet','foot'],['teeth','tooth'],['mice','mouse'],['geese','goose'],['people','person'],['wives','wife'],['knives','knife'],['lives','life'],['leaves','leaf'],['shelves','shelf'],['loaves','loaf'],['halves','half'],['wolves','wolf'],['calves','calf']]);
const IRREG_PART=new Map([['made','make'],['built','build'],['grown','grow'],['sold','sell'],['taught','teach'],['brought','bring'],['kept','keep'],['led','lead'],['woven','weave'],['frozen','freeze'],['sewn','sew'],['written','write'],['driven','drive'],['known','know'],['chosen','choose'],['spun','spin'],['ground','grind'],['dug','dig'],['held','hold'],['run','run']]);
                                                                                                                                  
                                                                      
const ESTABLISHMENT_DEF=/\b(establishment|establishments|workplace|business|enterprise|institution|organization|organisation|company|firm|facility|restaurant|shop|store|retailer|outlet|agency|plant where|building where|place of business|place where)\b/;
const PLACE_LEX=new Set(['noun.location','noun.artifact','noun.object']);

const pk=x=>interpretationPhraseKeyV1(x);
const sha=v=>crypto.createHash('sha256').update(typeof v==='string'?v:JSON.stringify(v)).digest('hex');
const allSomeNone=(xs,f)=>!xs.length?'none':xs.every(f)?'all':xs.some(f)?'some':'none';
function baseGuesses(w){const out=[];if(IRREG_PLURAL.has(w))out.push({lemma:IRREG_PLURAL.get(w),kind:'irregular_plural'});if(IRREG_PART.has(w))out.push({lemma:IRREG_PART.get(w),kind:'irregular_participle'});
  if(w.endsWith('ves')&&w.length>4){out.push({lemma:w.slice(0,-3)+'f',kind:'inflection_plural_or_3sg'});out.push({lemma:w.slice(0,-3)+'fe',kind:'inflection_plural_or_3sg'});}
  if(w.endsWith('ies')&&w.length>4)out.push({lemma:w.slice(0,-3)+'y',kind:'inflection_plural_or_3sg'});if(w.endsWith('es')&&w.length>4)out.push({lemma:w.slice(0,-2),kind:'inflection_plural_or_3sg'});if(w.endsWith('s')&&w.length>3&&!w.endsWith('ss'))out.push({lemma:w.slice(0,-1),kind:'inflection_plural_or_3sg'});
  if(w.endsWith('ied')&&w.length>4)out.push({lemma:w.slice(0,-3)+'y',kind:'inflection_past'});if(w.endsWith('ed')&&w.length>4){out.push({lemma:w.slice(0,-2),kind:'inflection_past'});out.push({lemma:w.slice(0,-1),kind:'inflection_past_e'});if(/(.)\1ed$/.test(w))out.push({lemma:w.slice(0,-3),kind:'inflection_past_double'});}
  if(w.endsWith('ing')&&w.length>5){const b=w.slice(0,-3);out.push({lemma:b,kind:'inflection_participle'});out.push({lemma:b+'e',kind:'inflection_participle_e'});if(/(.)\1$/.test(b))out.push({lemma:b.slice(0,-1),kind:'inflection_participle_double'});}
  const seen=new Set();return out.filter(g=>{const k=`${g.lemma}|${g.kind}`;if(seen.has(k))return false;seen.add(k);return true;});}

                                                                                                                                          
function lexInfo(lexicon,surface,cache){
  const n0=pk(surface);if(cache.has(n0))return cache.get(n0);
  const possessive=/'s$/.test(n0)&&n0.length>2,stem=possessive?n0.slice(0,-2):n0,exact=interpretationSensesV1(lexicon,stem);
  const nounS=exact.filter(s=>s.pos==='n'),verbS=exact.filter(s=>s.pos==='v'),adjS=exact.filter(s=>s.pos==='a'||s.pos==='s'),advS=exact.filter(s=>s.pos==='r');let base=exact.length?{lemma:stem,kind:possessive?'possessive_exact':'exact_form'}:null,plural=false,verbInfl='';
  for(const g of baseGuesses(stem)){const ss=interpretationSensesV1(lexicon,g.lemma);if(!ss.length)continue;
    if(g.kind==='irregular_plural'||g.kind==='inflection_plural_or_3sg'){const n=ss.filter(s=>s.pos==='n');if(n.length&&!nounS.length){nounS.push(...n);plural=true;}else if(n.length&&g.kind==='irregular_plural'){nounS.push(...n);plural=true;}}
    if(g.kind!=='irregular_plural'){const v=ss.filter(s=>s.pos==='v');if(v.length){verbS.push(...v);if(!verbInfl)verbInfl=g.kind==='inflection_plural_or_3sg'?'s':/participle/.test(g.kind)&&g.kind!=='irregular_participle'?'ing':'ed';}}
    if(!base&&ss.length)base={lemma:g.lemma,kind:g.kind};}
  const uniq=xs=>{const seen=new Set();return xs.filter(s=>{if(seen.has(s.id))return false;seen.add(s.id);return true;});};
  const nouns=uniq(nounS),verbs=uniq(verbS),lexfiles=[...new Set(nouns.map(s=>String(s.lexfile||'')))].sort();
  const est=s=>['noun.artifact','noun.group'].includes(String(s.lexfile||''))&&ESTABLISHMENT_DEF.test(String(s.definition||'').toLowerCase()),per=s=>/noun\.(person|group)/.test(String(s.lexfile||''));
  const o={norm:n0,stem,possessive,pos:{n:nouns.length,v:verbs.length,a:adjS.length,r:advS.length},base,noun_lexfiles:lexfiles,plural,verb_inflection:verbInfl,
    person_group:allSomeNone(nouns,per),person_nonest:allSomeNone(nouns,s=>per(s)&&!est(s)),person_reading:nouns.some(s=>s.lexfile==='noun.person'&&!est(s)),establishment:allSomeNone(nouns,est),place:allSomeNone(nouns,s=>PLACE_LEX.has(String(s.lexfile||''))),time:nouns.some(s=>s.lexfile==='noun.time'),unknown:!exact.length&&!nouns.length&&!verbs.length};
  cache.set(n0,o);return o;}

export function buildBriefFrameNqr2({intent,lexicon}={}){
  if(!intent||!Array.isArray(intent.spans))throw new Error('buildBriefFrameNqr2: intent with spans required');if(!lexicon)throw new Error('buildBriefFrameNqr2: lexicon required');
  const text=String(intent.raw_input?.brief??''),cache=new Map(),rulesFired={},unresolved=[],boundaries=[],relations=[],chunks=[],roles={};
  const fire=r=>{rulesFired[r]=(rulesFired[r]||0)+1;};
  const spanList=intent.spans.filter(s=>s.field==='brief'&&s.span_type==='token').slice().sort((a,b)=>a.start-b.start||a.end-b.end||String(a.id).localeCompare(String(b.id)));
  const phraseList=intent.spans.filter(s=>s.field==='brief'&&s.span_type==='lexical_phrase');
  const proj=intent.compatibility_projection||{},avoidSet=new Set([...(proj.avoid_terms||[]),...(proj.avoid_forms||[]),...(proj.avoid_derived_forms||[]),...intent.spans.filter(s=>s.field==='avoid'&&s.span_type==='token').map(s=>pk(s.surface))].map(x=>pk(x)).filter(Boolean));
  const T=spanList.map((s,k)=>{const lex=lexInfo(lexicon,s.surface,cache);return {k,s,id:s.id,surface:String(s.surface),norm:lex.norm,lex,start:s.start,end:s.end,clause:0,item:0,hy:-1,excl:'',hyg:null,wrap:false};});
                                                                                                                  
  let clause=0,item=0,hy=0;const gapKind=[];
  for(let k=0;k<T.length;k++){if(k>0){const g=text.slice(T[k-1].end,T[k].start);let kind='';
      if(/[.;:!?()[\]{}—–\n\r]/.test(g)||/\s-{1,2}\s/.test(g))kind='clause';else if(/,/.test(g))kind='list';else if(/[&/+]/.test(g))kind='coord';else if(/^[-‐‑]$/.test(g))kind='hyphen';
      gapKind[k]=kind;if(kind==='clause'){clause++;item=0;}else if(kind==='list')item++;if(kind)boundaries.push({kind,before_span:T[k].id,after_span:T[k-1].id,text:g});
      if(kind==='hyphen'){if(T[k-1].hy<0)T[k-1].hy=hy++;T[k].hy=T[k-1].hy;}}
    T[k].clause=clause;T[k].item=item;}
  const clauseOf=t=>`fc${t.clause}`,itemOf=t=>`fc${t.clause}:i${t.item}`;
  const cls=t=>{const w=t.norm;if(t.hy>=0&&!(w==='non'||w==='no'))return '';if(PRON_COP.has(w))return 'PRON_COP';if(PRON_AUX.has(w))return 'PRON_AUX';if(NEG_AUX.has(w))return 'NEG';
    if(w==='it'&&t.surface==='IT')return '';if(NEG.has(w))return 'NEG';if(POSS.has(w))return 'POSS';if(REL.has(w)&&w!=='that')return 'REL';if(w==='that')return 'THAT';if(DET.has(w))return 'DET';if(PRON.has(w))return 'PRON';
    if(COP.has(w))return 'COP';if(AUX.has(w))return 'AUX';if(COORD.has(w))return 'COORD';if(CONTRAST.has(w))return 'CONTRAST';if(w==='rather'&&T[t.k+1]?.norm==='than')return 'PREP2';if(w==='instead'&&T[t.k+1]?.norm==='of')return 'PREP2';if(w==='other'&&T[t.k+1]?.norm==='than')return 'PREP2';
    if(EXCL_NP.has(w))return 'EXCL';if(PREP.has(w))return 'PREP';if(INTENS.has(w))return 'INTENS';
                                                                                                                                                           
    if((QUANT_NOUN.has(w)||/^\d+$/.test(w))&&!quantBefore(t.k))return '';
    if(QUANT.has(w)||/^\d+$/.test(w))return 'QUANT';if(w==='please')return 'INTENS';return '';};
                                                                                                                               
  const FUNC_STOP=new Set([...PREP,...COORD,...CONTRAST,...COP,...AUX,...REL,...NEG,...PRON,...PRON_COP,...PRON_AUX,...NEG_AUX,...INTENS]);
  function quantBefore(k){const nx=T[k+1];if(!nx||gapKind[k+1]||nx.clause!==T[k].clause)return false;if(nx.norm==='of')return true;return !FUNC_STOP.has(nx.norm)&&!/^[.,;:!?]$/.test(nx.norm);}
  for(const t of T)t.cls=cls(t);
  const sameClause=(a,b)=>a&&b&&a.clause===b.clause;
                                                                                           
  const exclude=(t,r)=>{if(t&&!t.excl)t.excl=r;};
  for(const t of T){if(t.s.polarity==='negative'||t.s.role==='exclusion')exclude(t,'negative_polarity');else if(avoidSet.has(t.norm)||avoidSet.has(t.lex.stem)||(t.lex.base&&avoidSet.has(pk(t.lex.base.lemma))))exclude(t,'avoid_match');}
  for(let k=0;k<T.length;k++){const t=T[k],w=t.norm;
    if(NEG_AUX.has(w)||w==='never'){for(let j=k+1;j<T.length&&sameClause(T[j],t)&&!CONTRAST.has(T[j].norm);j++)exclude(T[j],`frame_negation:${w}`);fire('frame_negation_clause_v1');}
    else if(NEG_SCOPE_NP.has(w)||EXCL_NP.has(w)||t.cls==='PREP2'){let j=k+(t.cls==='PREP2'?2:1);if(EXCL_NP.has(w)&&T[j]?.norm==='for')j++;let n=0;
      for(;j<T.length&&sameClause(T[j],t);j++){const u=T[j];if(gapKind[j]==='list'&&n)break;if(u.cls&&!['DET','POSS','INTENS','QUANT'].includes(u.cls)&&!(u.cls==='COORD'&&['or','nor'].includes(u.norm)))break;if(u.cls==='COORD')continue;exclude(u,`frame_negation:${t.cls==='PREP2'?`${w}_${T[k+1].norm}`:w}`);n++;}if(n)fire('frame_negation_np_v1');}
    if(t.hy>=0){const grp=T.filter(u=>u.hy===t.hy);if(grp[0]===t){if(grp.length>1&&['free','less'].includes(grp.at(-1).norm)){for(const u of grp.slice(0,-1))exclude(u,'frame_negation:privative_hyphen');grp.at(-1).priv=true;fire('privative_hyphen_v1');}if(['non','no','anti'].includes(grp[0].norm)&&grp.length>1){for(const u of grp)exclude(u,'frame_negation:privative_hyphen');fire('privative_hyphen_v1');}}}}
                                                                                                                               
                                                                                                                               
                                                                                                                                   
                                                                                                                                      
                                                                                                                                        
                                           
  {const pureVerb=u=>u.lex.pos.v>0&&!u.lex.pos.n&&!u.lex.pos.a&&!(/ing$/.test(u.norm)&&u.lex.verb_inflection==='ing');
    const nominal=u=>u&&(['DET','QUANT','POSS'].includes(u.cls)||['what','something','anything'].includes(u.norm)||(!u.cls&&(u.lex.pos.n>0||u.lex.unknown)&&!u.lex.pos.a));
    const scopePred=(j,c)=>{const P=T[j];if(!P||P.clause!==c||gapKind[j])return '';
      for(let m=j;m<=j+2&&T[m]&&T[m].clause===c&&(m===j||!gapKind[m]);m++){if(FIRST_POSS.has(T[m].norm))return m===j||T[m-1].cls==='PREP'?'first_person_possessive':'';if(!(T[m].cls==='PREP'||(m===j&&!T[m].cls&&T[m].lex.pos.n>0&&!T[m].lex.pos.a)))break;}
      if(!nominal(P))return '';for(let m=j+1;m<=j+5&&T[m]&&T[m].clause===c&&!gapKind[m];m++){if(FIRST_SUBJ.has(T[m].norm))return 'first_person_clause';if(T[m].cls&&!['DET','QUANT','INTENS','PREP'].includes(T[m].cls))break;}return '';};
                                                                                                                        
    const verbStop=s=>{const u=T[s],nx=T[s+1],pv=T[s-1];return Boolean(u&&!u.cls&&u.hy<0&&u.lex.pos.v>0&&['s','ed'].includes(u.lex.verb_inflection)&&nx&&!gapKind[s+1]&&(!nx.cls||['DET','POSS','QUANT'].includes(nx.cls))&&pv&&!gapKind[s]&&!pv.cls&&pv.lex.pos.n>0);};
    for(let k=0;k<T.length;k++){const t=T[k];let j=-1;
      if(t.cls==='COP'&&['is','are','was','were'].includes(t.norm)&&T[k+1]&&T[k+1].clause===t.clause&&!gapKind[k+1]&&['not','never'].includes(T[k+1].norm))j=k+2;else if(COP_NEG_CONTR.has(t.norm))j=k+1;
      if(j<0)continue;while(T[j]&&T[j].clause===t.clause&&!gapKind[j]&&T[j].cls==='INTENS')j++;
      const why=scopePred(j,t.clause);if(!why)continue;
      const seg=[];let cut=-1,stopped=false;
      for(let s=k-1;s>=0&&T[s].clause===t.clause;s--){const u=T[s];
        if(['PRON','PRON_COP','PRON_AUX','COP','AUX','NEG','REL','THAT','CONTRAST','EXCL','PREP2'].includes(u.cls)||u.wrap||pureVerb(u)||verbStop(s)){stopped=true;break;}
        if(u.cls==='COORD'&&seg.length)cut=s;seg.push(u);if(gapKind[s]==='list')cut=s-0.5;}
      const subj=stopped&&cut>=0?seg.filter(u=>u.k>cut):seg;let n=0;
      for(const u of subj)if(!u.excl&&!u.cls){exclude(u,'frame_negation:copular_subject');n++;}
      if(n)fire(`copular_subject_negation_${why}_v1`);}}
                                                                                                                                       
  for(const t of T)if(t.s.role==='request')t.wrap=true;
  for(let c=0;c<=clause;c++){const C=T.filter(t=>t.clause===c);const ni=C.findIndex(t=>NAME_WORDS.has(t.norm)&&!t.excl&&!NAME_DOMAIN_NEXT.has(C[C.indexOf(t)+1]?.norm||''));if(ni<0)continue;
    const before=C.slice(0,ni),okPrefix=before.every(t=>t.cls||t.wrap||DESIRE.has(t.norm)||HELPER.has(t.norm)||['suggest','give','find','create','generate','come','up','brainstorm','choose','pick','some','good','great','brand','business','company','product','domain'].includes(t.norm)||t.lex.pos.a>0);
    if(!okPrefix)continue;let e=ni+1;while(C[e]&&['ideas','idea','suggestions','options'].includes(C[e].norm))e++;const hasFor=C[e]&&['for','to'].includes(C[e].norm);if(!hasFor&&!(C[e]&&['my','our','the','this','a','an'].includes(C[e].norm)))continue;
    for(const t of before)if(!(t.lex.pos.a>0&&!t.cls&&!DESIRE.has(t.norm)))t.wrap=true;else if(!t.wrap){setRole(t,'trait','name_wrapper_trait_v1',[]);t.nameTrait=true;}
    for(let j=ni;j<(hasFor?e+1:e);j++)C[j].wrap=true;fire('naming_request_wrapper_v1');}
  function setRole(t,role,rule,alternatives=[],force=false){if(!t)return;const cur=roles[t.id];if(cur&&!force)return;roles[t.id]={role,rule_id:rule,alternatives:[...new Set(alternatives)].filter(a=>a!==role).sort()};fire(rule);}
                                                                                            
  for(const t of T){const w=t.norm;if(t.wrap&&NAME_WORDS.has(w))t.hyg='request_wrapper';else if(t.cls==='PRON'||t.cls==='PRON_COP'||t.cls==='PRON_AUX'||(t.cls==='REL'&&w!=='where'))t.hyg='pronoun';else if(t.cls==='DET'||t.cls==='POSS'||t.cls==='THAT'||(t.cls==='NEG'&&w==='no'))t.hyg='determiner';else if(t.cls==='QUANT')t.hyg='quantity';else if(t.cls==='INTENS')t.hyg='intensifier';else if(t.cls==='COP'||(t.cls==='AUX'&&!['have','has','had'].includes(w))||LIGHT_ALWAYS.has(w))t.hyg='light_verb';}
  const relKey=new Set();let ag=0;
  function rel(type,from,to,rule,{attachment='unique',evidence=[],group=''}={}){if(!from||!to||from===to||from.excl||to.excl||from.clause!==to.clause)return null;const key=`${type}|${from.id}|${to.id}`;if(relKey.has(key))return null;relKey.add(key);
    const r={id:'',type,from_span:from.id,to_span:to.id,rule_id:rule,attachment,evidence_span_ids:[...new Set([from.id,...evidence.map(e=>e.id||e),to.id])],polarity:'positive',authority:'nqr2_literal_structure'};if(group)r.attachment_group=group;relations.push(r);fire(rule);return r;}
  const isPriv=t=>Boolean(t&&(t.priv||t.excl==='frame_negation:privative_hyphen'));
  const isContent=t=>t&&!t.cls&&!t.wrap;
  const canN=t=>t&&(t.lex.pos.n>0||t.lex.unknown),canA=t=>t&&t.lex.pos.a>0,canV=t=>t&&t.lex.pos.v>0;
  const isIng=t=>t&&/ing$/.test(t.norm)&&t.lex.verb_inflection==='ing',isEd=t=>t&&((/ed$/.test(t.norm)&&t.lex.verb_inflection==='ed')||IRREG_PART.has(t.norm)&&t.lex.pos.v>0);
  const finiteForm=t=>t&&canV(t)&&(t.lex.verb_inflection==='s'||t.lex.verb_inflection==='ed'||(IRREG_PART.has(t.norm)&&t.norm!=='run'));
  const baseVerb=t=>t&&interpretationSensesV1(lexicon,t.lex.stem).some(s=>s.pos==='v');
                                                                                                                                         
                                                                                                                                            
  const nounPhraseAttested=(a,b)=>Boolean(a&&b&&[b.lex.stem,b.lex.base?.lemma].filter(Boolean).some(x=>interpretationSensesV1(lexicon,`${a.lex.stem} ${x}`).some(s=>s.pos==='n')));
                                                                                                                                
                                                                                                                                  
                                                                                                                                 
  const phraseFinal=(C,i)=>{const nx=C[i+1];return !nx||Boolean(gapKind[nx.k])||['PREP','COORD','CONTRAST','REL','THAT','INTENS','PREP2','EXCL','NEG'].includes(nx.cls)||Boolean(nx.excl);};
  const postAdv=(C,i)=>{const t=C[i];return Boolean(t&&isContent(t)&&!t.excl&&t.lex.pos.r>0&&t.hy<0&&!t.lex.plural&&!t.lex.possessive&&phraseFinal(C,i));};
  const verbOnly=t=>Boolean(t&&((isEd(t)&&!canN(t))||(isIng(t)&&!t.lex.pos.n)||(canV(t)&&!canN(t)&&!canA(t))));
                                                                                                                                      
                                                                                                                                    
                                                                                                                                 
                                                                                                                                           
  const gerundCompoundHead=(C,q)=>{const nx=C[q+1];return Boolean(nx&&isContent(nx)&&!nx.excl&&nx.hy<0&&!gapKind[nx.k]&&canN(nx)&&!nx.lex.unknown&&!nx.lex.plural&&!nx.lex.possessive&&nx.lex.establishment!=='none'&&phraseFinal(C,q+1));};
  const npStart=t=>{while(isPriv(t))t=T[t.k+1];return Boolean(t&&!t.excl&&(['DET','POSS','QUANT','THAT'].includes(t.cls)||isContent(t)));};

                                                                                                                                     
  function parseNP(C,p,{verbExpected=false,stopBeforeVerb=false,dry=false}={}){
    let q=p,det=false;while(isPriv(C[q]))q++;while(C[q]&&!C[q].excl&&['DET','POSS','QUANT','THAT','INTENS'].includes(C[q].cls)){if(C[q].cls!=='INTENS')det=true;else if(canA(C[q+1]))C[q+1].intensified=true;q++;if(C[q]&&gapKind[C[q].k]==='list')break;}
    const toks=[];
    for(;q<C.length;q++){const t=C[q];if(toks.length&&gapKind[t.k]&&gapKind[t.k]!=='hyphen'&&!(gapKind[t.k]==='list'&&isContent(t)&&toks.every(x=>x.hy<0&&(canA(x)||isEd(x)))&&C.slice(q).some(x=>canN(x)&&!canA(x)&&!gapKind[x.k]||x===t&&false)))break;if(isPriv(t)||t.excl==='avoid_match')continue;if(t.excl||t.wrap)break;
      if(t.cls){if(t.cls==='INTENS'&&isContent(C[q+1])){if(canA(C[q+1]))C[q+1].intensified=true;continue;}break;}
      if(t.lex.pos.r>0&&!t.lex.pos.n&&!t.lex.pos.a&&t.hy<0&&isContent(C[q+1])&&!gapKind[C[q+1].k]){unresolved.push({span_id:t.id,surface:t.surface,reason:'adverb_in_np'});continue;}
                                                                                                                         
      if(toks.length&&verbOnly(toks.at(-1))&&!gapKind[t.k]&&postAdv(C,q))break;
                                                                                                                                
                                                                           
      if(toks.length&&toks.at(-1).lex.plural&&canN(toks.at(-1))&&toks.at(-1).hy<0&&!gapKind[t.k]&&postAdv(C,q)){unresolved.push({span_id:t.id,surface:t.surface,reason:'postverbal_adverb'});fire('postverbal_adverb_v1');q++;break;}
      const inHy=t.hy>=0&&toks.length&&toks.at(-1).hy===t.hy;
      if(toks.length&&!inHy){const hasN=toks.some(canN),nx=C[q+1];
        if(TOPIC_PART.has(t.norm)&&nx?.norm===TOPIC_PART.get(t.norm))break;if(PLACE_PART.has(t.norm)&&nx&&SETTING_PREP.has(nx.norm))break;
        if(hasN&&isIng(t)&&(ACTION_PART.has(t.norm)||!t.lex.pos.n)&&npStart(nx)&&!gapKind[nx.k]&&!gerundCompoundHead(C,q))break;
        if(verbExpected&&hasN&&finiteForm(t))break;
        if(hasN&&isEd(t)&&!canN(t)&&(!nx||gapKind[nx.k]||nx.cls==='PREP'||nx.cls==='INTENS'||nx.lex.pos.r>0||!isContent(nx)))break;
        if(stopBeforeVerb&&hasN&&baseVerb(t)&&!t.lex.plural&&(t.lex.pos.v>0))break;
        if(t.lex.pos.r>0&&!t.lex.pos.n&&!t.lex.pos.a&&t.hy<0)break;}
      toks.push(t);}
    if(!toks.length)return {chunk:null,end:q,adjOnly:[]};
                                                                                    
    const units=[];for(let i=0;i<toks.length;){const t=toks[i];if(t.hy>=0){const g=[];while(i<toks.length&&toks[i].hy===t.hy)g.push(toks[i++]);units.push({toks:g,kind:'hyphen'});continue;}
      const ph=phraseList.filter(ps=>ps.start===t.start&&(ps.component_span_ids||[]).length>1).map(ps=>({ps,ids:ps.component_span_ids})).find(x=>{const n=x.ids.length,sl=toks.slice(i,i+n);return sl.length===n&&sl.every((u,m)=>u.id===x.ids[m]&&u.hy<0);});
      if(ph){units.push({toks:toks.slice(i,i+ph.ids.length),kind:'phrase',phrase_id:ph.ps.id});i+=ph.ids.length;continue;}units.push({toks:[t],kind:'token'});i++;}
    for(const u of units){u.head=u.toks.at(-1);u.n=(canN(u.head)||u.kind==='phrase'||isIng(u.head))&&!(u.kind==='token'&&u.head.intensified);u.a=u.kind==='hyphen'||(u.kind==='token'&&(canA(u.head)||isEd(u.head)||(isIng(u.head)&&!u.head.lex.pos.n)));u.poss=u.kind==='token'&&u.head.lex.possessive;}
    let h=-1;for(let i=units.length-1;i>=0;i--){if(units[i].n&&!units[i].poss&&!(units[i].kind==='hyphen'&&i<units.length-1)){h=i;break;}}
    if(h<0)return {chunk:null,end:q,adjOnly:toks.filter(t=>canA(t)||isEd(t)||isIng(t)||t.hy>=0)};
    const trailing=units.slice(h+1);for(const u of trailing)for(const t of u.toks)unresolved.push({span_id:t.id,surface:t.surface,reason:'postnominal_unattached'});
    const ch={id:'',kind:'NP',head:units[h].head.id,modifiers:units.slice(0,h).flatMap(u=>u.toks.map(t=>t.id)),coordinated_with:[],rule_id:'np_rightmost_noun_head_v1',_units:units.slice(0,h+1),_h:h,_det:det,_head:units[h].head,_start:toks[0]};
    if(!dry){chunks.push(ch);fire('np_rightmost_noun_head_v1');}return {chunk:ch,end:q,adjOnly:[]};}
  function emitNP(ch,headRole,headRule,headAlts=[]){
    const U=ch._units,h=ch._h,H=U[h].head;if(headRole)setRole(H,headRole,headRule,headAlts);
    for(const u of U){if(u.toks.length<2)continue;for(let m=1;m<u.toks.length;m++){const a=u.toks[m-1],last=u.toks.at(-1);const nt=canN(a)&&!canA(a);if(u.kind==='phrase')rel(nt?'compound_head':'modifier_head',u.toks[m],a,'lexical_phrase_internal_v1');else rel(nt?'compound_head':'modifier_head',last,a,'hyphen_compound_internal_v1');setRole(a,nt?'domain':'modifier',u.kind==='phrase'?'lexical_phrase_internal_v1':'hyphen_compound_internal_v1',canN(a)&&!nt?['domain']:[]);}}
    for(let k=0;k<h;k++){const u=U[k],M=u.head;
      if(u.poss){rel('modifier_head',H,M,'possessive_modifier_v1');setRole(M,'modifier','possessive_modifier_v1',M.lex.person_group!=='none'?['audience']:['domain']);continue;}
      const nounType=u.n&&!u.a;
      if(nounType){const nx=U[k+1],tgt=nx&&nx.n&&!nx.poss?nx.head:H,sV=x=>x.lex.verb_inflection==='s'&&canV(x)&&x.lex.plural&&!ch._det,amb=(sV(M)&&k>0)||(sV(tgt)&&tgt!==H);if(amb){const g=`ag${++ag}`;rel('compound_head',tgt,M,'np_internal_verb_form_ambiguous_v1',{attachment:'ambiguous',group:g});setRole(M,'domain','np_internal_verb_form_ambiguous_v1',sV(M)?['activity']:['subject']);continue;}rel('compound_head',tgt,M,'np_compound_adjacent_v1');setRole(M,'domain','np_compound_adjacent_v1',isIng(M)?['activity']:M.lex.unknown?['modifier']:[]);continue;}
      const cands=[];for(let j=k+1;j<=h;j++){const v=U[j];if(v.poss)continue;if(j===h||(v.n&&!v.a))cands.push(v.head);}
      if(cands.length<=1){rel('modifier_head',H,M,'np_prenominal_modifier_v1');}
      else{const g=`ag${++ag}`;for(const c of [cands[0],H].filter((x,i,a)=>a.indexOf(x)===i))rel('modifier_head',c,M,'np_prenominal_modifier_ambiguous_v1',{attachment:'ambiguous',group:g});}
      const alts=[];if(u.n)alts.push('domain');if(isIng(M))alts.push('activity');setRole(M,'modifier',cands.length<=1?'np_prenominal_modifier_v1':'np_prenominal_modifier_ambiguous_v1',alts);}}
  function parseNPList(C,p,opts={}){
    const first=parseNP(C,p,opts);if(!first.chunk)return {list:[],end:first.end,adjOnly:first.adjOnly};const list=[first.chunk];let q=first.end;
    for(;;){const t=C[q];if(!t)break;let r=q,viaComma=false;
      if(gapKind[t.k]==='coord'&&npStart(t)){}else if(t.cls==='COORD'&&!gapKind[t.k]){r=q+1;}else if(gapKind[t.k]==='list'&&npStart(t)&&(opts.objectList||C.slice(q).some(u=>u.cls==='COORD'&&['and','or'].includes(u.norm)))){viaComma=true;}else break;
      const nt=C[r];if(!nt||!npStart(nt))break;if(gapKind[nt.k]==='clause')break;
      if(opts.verbCoord&&opts.verbCoord(C,r))break;
      if(opts.sentence&&t.cls==='COORD'&&finiteForm(nt)&&npStart(C[r+1])&&!gapKind[C[r+1].k])break;
      if(t.cls==='COORD'&&C[r+1]&&gapKind[nt.k]==='list')break;
      const nx=parseNP(C,r,opts);if(!nx.chunk)break;list.push(nx.chunk);q=nx.end;}
    if(list.length>1){for(const c of list)c.coordinated_with=list.filter(x=>x!==c).map(x=>x);fire('np_coordination_v1');}
    return {list,end:q,adjOnly:[]};}

                                                                                                                                     
  const clauseHeads=[];
  function classifyForTo(N){const L=N.lex;if(L.unknown)return null;if(L.person_nonest==='all')return {type:'category_audience',attachment:'unique',alts:[]};if(L.establishment==='all')return {type:'category_customer',attachment:'unique',alts:[]};
    if(L.person_reading)return {type:'category_audience',attachment:'ambiguous',alts:L.establishment==='some'?['customer']:['other']};if(L.establishment==='some')return {type:'category_customer',attachment:'ambiguous',alts:['other']};return null;}
  function classifySetting(N){const L=N.lex;if(L.unknown)return /^[A-Z]/.test(N.surface)?'ambiguous':null;if(L.place==='none')return null;if(L.time)return 'ambiguous';return 'unique';}
  const verbCoordAt=(C,r,vtok)=>{const t=C[r],nx=C[r+1];if(!t||!canV(t)||!isContent(t))return false;const infl=vtok.lex.verb_inflection||'base',ti=t.lex.verb_inflection||(baseVerb(t)?'base':'');if(infl!==ti&&!(infl==='base'&&!ti))return false;
    if(canN(t)&&(!nx||!sameClause(nx,t)||gapKind[nx.k]||nx.cls==='PREP'||nx.cls==='COORD'))return false;return Boolean(nx&&sameClause(nx,t)&&(['DET','POSS','PRON','QUANT','THAT'].includes(nx.cls)||isContent(nx)));};
  function handlePP(C,q,ctx){
    const P=C[q],prep=P.norm;let r=q+1;
    const vc=(CC,rr)=>Boolean(ctx.vtok&&verbCoordAt(CC,rr,ctx.vtok));
    if((prep==='for'||prep==='to')){const v=C[r];
      const ingNP=prep==='for'&&v&&isIng(v)?parseNP(C,r,{dry:true}).chunk:null,ingIsNP=Boolean(ingNP&&ingNP._head!==v&&classifyForTo(ingNP._head));
      if(v&&isContent(v)&&((prep==='for'&&isIng(v)&&!ingIsNP&&!gapKind[v.k])||(prep==='to'&&baseVerb(v)&&!v.lex.plural&&(!canN(v)||npStart(C[r+1])&&!gapKind[C[r+1]?.k]&&!nounPhraseAttested(v,C[r+1]))))){
        const head=ctx.np||ctx.head;if(head)rel('category_purpose_activity',head,v,prep==='for'?'for_gerund_purpose_v1':'to_infinitive_purpose_v1');setRole(v,'activity',prep==='for'?'for_gerund_purpose_v1':'to_infinitive_purpose_v1');return parseVP(C,r,{...ctx,agent:null});}
      const L=parseNPList(C,r,{objectList:true,sentence:ctx.sentence,verbCoord:vc});if(!L.list.length){unresolved.push({span_id:P.id,surface:P.surface,reason:`pp_${prep}_without_np`});return Math.max(L.end,r);}
      for(const ch of L.list){const N=ch._head,c=classifyForTo(N),gov=ctx.act||ctx.np||ctx.head;
        if(!c){emitNP(ch,'qualifier','pp_for_to_np_unclassified_v1',['audience','customer']);unresolved.push({span_id:N.id,surface:N.surface,reason:'for_to_np_not_person_or_establishment'});continue;}
        const rule=`pp_${prep}_${c.type==='category_audience'?'audience':'customer'}_v1`;emitNP(ch,c.type==='category_audience'?'audience':'customer',rule,c.alts.map(a=>a==='other'?'qualifier':a));if(gov)rel(c.type,gov,N,rule,{attachment:c.attachment,evidence:[P]});}
      ctx.low=L.list.at(-1)._head;return L.end;}
    if(SETTING_PREP.has(prep)){const L=parseNPList(C,r,{objectList:true,sentence:ctx.sentence,verbCoord:vc});if(!L.list.length){unresolved.push({span_id:P.id,surface:P.surface,reason:`pp_${prep}_without_np`});return Math.max(L.end,r);}
      for(const ch of L.list){const N=ch._head,c=classifySetting(N),gov=ctx.act||ctx.np||ctx.head;if(!c){emitNP(ch,'qualifier','pp_non_place_np_v1',['setting']);unresolved.push({span_id:N.id,surface:N.surface,reason:N.lex.time?'pp_temporal_not_setting':'pp_non_place_np'});continue;}
        emitNP(ch,'setting','pp_setting_v1',c==='ambiguous'?['qualifier']:[]);if(gov)rel('activity_setting',gov,N,'pp_setting_v1',{attachment:c,evidence:[P]});}
      ctx.low=L.list.at(-1)._head;return L.end;}
    if(prep==='by'&&ctx.passive&&ctx.act){const L=parseNPList(C,r,{objectList:true});for(const ch of L.list){emitNP(ch,'subject','passive_by_agent_v1',['audience']);rel('agent_activity',ch._head,ctx.act,'passive_by_agent_v1',{evidence:[P]});}if(L.list.length)ctx.low=L.list.at(-1)._head;return Math.max(L.end,r);}
    if(prep==='with'||prep==='of'||prep==='about'){const L=parseNPList(C,r,{objectList:true,sentence:ctx.sentence,verbCoord:vc});const gov=ctx.low||ctx.np||ctx.act||ctx.head,att=prep==='of'?'unique':(ctx.act&&(ctx.np||ctx.low))||(ctx.low&&(ctx.np||ctx.head))?'ambiguous':'unique';
      for(const ch of L.list){emitNP(ch,'qualifier',`pp_${prep}_qualifier_v1`);if(gov)rel('qualifier',gov,ch._head,`pp_${prep}_qualifier_v1`,{attachment:att,evidence:[P]});}
      if(!L.list.length)unresolved.push({span_id:P.id,surface:P.surface,reason:`pp_${prep}_without_np`});else ctx.low=L.list.at(-1)._head;return Math.max(L.end,r);}
    const L=parseNPList(C,r,{});for(const ch of L.list){emitNP(ch,'qualifier','pp_unhandled_np_v1');unresolved.push({span_id:ch._head.id,surface:ch._head.surface,reason:`pp_${prep}_unhandled`});}return Math.max(L.end,r);}
                                                                                                                                      
                                                                             
  const hyVerbEnd=(C,v)=>{const t=C[v];if(!t||t.hy<0)return v;let e=v;while(C[e+1]&&C[e+1].hy===t.hy)e++;return e>v&&baseVerb(C[e])?e:v;};
  function parseVP(C,v,ctx){
    {const e=hyVerbEnd(C,v);if(e>v){for(let m=v;m<e;m++)setRole(C[m],'modifier','hyphen_verb_compound_v1');v=e;}}
    const V=C[v];setRole(V,'activity',ctx.vrule||'verb_activity_v1');if(ctx.agent)rel('agent_activity',ctx.agent,V,ctx.vrule||'verb_activity_v1',{attachment:ctx.agentAtt||'unique'});
    let q=v+1;while(C[q]&&(C[q].cls==='INTENS')&&!gapKind[C[q].k])q++;
                                                                                                                          
    if(C[q]&&!gapKind[C[q].k]&&postAdv(C,q)){unresolved.push({span_id:C[q].id,surface:C[q].surface,reason:'postverbal_adverb'});fire('postverbal_adverb_v1');q++;}
    let np=null;
    if(C[q]&&!gapKind[C[q].k]&&(C[q].cls==='PRON'||C[q].cls==='REL'&&C[q].norm==='what')){q++;}
    else if(C[q]&&!gapKind[C[q].k]&&npStart(C[q])&&!(C[q].cls==='THAT')){const L=parseNPList(C,q,{objectList:true,verbCoord:(CC,r)=>verbCoordAt(CC,r,V)});
      L.list.forEach((ch,i)=>{const H=ch._head;if(H.lex.noun_lexfiles.length&&(H.lex.noun_lexfiles.every(f=>f==='noun.time')||H.lex.time&&ch.modifiers.some(id=>TEMPORAL_MOD.has(T.find(x=>x.id===id)?.norm)))){emitNP(ch,'qualifier','temporal_np_not_object_v1');unresolved.push({span_id:H.id,surface:H.surface,reason:'temporal_np_not_object'});return;}emitNP(ch,'object',i?'verb_object_coordinated_v1':'verb_object_nearest_v1');rel('activity_object',V,H,i?'verb_object_coordinated_v1':'verb_object_nearest_v1');});np=L.list.find(ch=>roles[ch._head.id]?.role==='object')?._head||null;q=L.end;}
    return postHead(C,q,{...ctx,act:V,np,vtok:V,agentAtt:'unique',low:null});}
  function postHead(C,q,ctx){
    while(q<C.length){const t=C[q];
      if(t.excl||t.wrap||t.nameTrait){q++;continue;}
      if(t.cls==='CONTRAST'){let r=q+1;while(C[r]&&C[r].cls==='INTENS')r++;
                                                                                                                                    
                                                                                                                                 
                                      
        {const nv=negatedVerbBefore(C,q);if(nv&&verbCoordAt(C,r,nv)){q=parseVP(C,r,{...ctx,agent:ctx.np||ctx.head,agentAtt:'unique',vrule:'contrast_verb_coordination_v1',np:null,act:null,low:null});continue;}}if(!ctx.act&&npStart(C[r])&&!C[r].excl){const L=parseNPList(C,r,{});for(const ch of L.list)emitNP(ch,ctx.listRole||'domain','np_contrast_list_item_v1',['category','object']);if(L.list.length){q=L.end;continue;}}q++;continue;}
      if(t.cls==='REL'||t.cls==='THAT'){let r=q+1;while(C[r]&&['INTENS','AUX'].includes(C[r].cls))r++;const v=C[r];const lowOk=ctx.low&&t.norm==='who'&&ctx.low.lex.person_group!=='none',gov=lowOk?ctx.low:ctx.np||ctx.head,att=ctx.low&&!lowOk?'ambiguous':'unique';
        if(v&&v.cls==='COP'){q=r+1;continue;}
        if(v&&isContent(v)&&HELPER.has(v.norm)&&!gapKind[v.k]){v.hyg='light_verb';q=helper(C,r,{...ctx,np:gov,head:gov});continue;}
        if(v&&isContent(v)&&canV(v)&&!gapKind[v.k]){if(gapKind[t.k]==='list'){let e=r+1;while(C[e]&&!gapKind[C[e].k])e++;parseVP(C.slice(0,e),r,{...ctx,agent:gov,agentAtt:att,vrule:'relative_clause_verb_v1',np:null,act:null,low:null});fire('nonrestrictive_relative_v1');q=e;continue;}
          q=parseVP(C,r,{...ctx,agent:gov,agentAtt:att,vrule:'relative_clause_verb_v1',np:null,act:null,low:null});continue;}
        q++;continue;}
                                                                                                                                   
                                                                                                                                          
      if(gapKind[t.k]==='list'&&isContent(t)&&isEd(t)&&!canN(t)&&!ctx.act&&(ctx.np||ctx.head)&&C[q-1]&&isContent(C[q-1])&&!C[q-1].excl&&(phraseFinal(C,q)||postAdv(C,q+1))){const O=ctx.np||ctx.head;setRole(t,'activity','nonrestrictive_participial_passive_v1');rel('activity_object',t,O,'nonrestrictive_participial_passive_v1');ctx={...ctx,act:t,vtok:null,passive:true};q++;continue;}
      if(ctx.act&&postAdv(C,q)&&C[q-1]===ctx.act){unresolved.push({span_id:t.id,surface:t.surface,reason:'postverbal_adverb'});fire('postverbal_adverb_v1');q++;continue;}
      if(t.cls==='COORD'||gapKind[t.k]==='coord'||(gapKind[t.k]==='list')){const r=t.cls==='COORD'?q+1:q;if(ctx.vtok&&verbCoordAt(C,r,ctx.vtok)){q=parseVP(C,r,{...ctx,vrule:'verb_coordination_v1'});continue;}
        if(!ctx.vtok&&ctx.sentence&&ctx.head&&C[r]&&isContent(C[r])&&finiteForm(C[r])&&npStart(C[r+1])&&!gapKind[C[r+1].k]){q=parseVP(C,r,{...ctx,agent:ctx.head,vrule:'predicate_coordination_v1'});continue;}
        const nt=C[r];if(nt&&(nt.cls==='REL'||nt.cls==='THAT')&&r>q){q=r;continue;}
        if(nt&&!ctx.act&&npStart(nt)){const L=parseNPList(C,r,{});for(const ch of L.list){emitNP(ch,ctx.listRole||'domain','np_list_item_v1',['category','object']);}q=Math.max(L.end,r+1);continue;}
        if(nt&&ctx.act&&npStart(nt)&&gapKind[t.k]==='list'){const L=parseNPList(C,r,{});for(const ch of L.list){emitNP(ch,'domain','np_list_item_v1',['object']);}q=Math.max(L.end,r+1);continue;}
        q=r>q?r:q+1;continue;}
      if(TOPIC_PART.has(t.norm)&&C[q+1]?.norm===TOPIC_PART.get(t.norm)){t.hyg='light_verb';const gov=ctx.np||ctx.head,r=q+2,v=C[r];
        if(v&&isContent(v)&&isIng(v)&&npStart(C[r+1])&&!gapKind[C[r+1]?.k]){if(gov)rel('category_purpose_activity',gov,v,'participial_topic_gerund_v1',{evidence:[t]});setRole(v,'activity','participial_topic_gerund_v1');q=parseVP(C,r,{...ctx,agent:null,act:null,np:null});continue;}
        const L=parseNPList(C,r,{objectList:true});for(const ch of L.list){emitNP(ch,'domain','participial_topic_v1',['object']);if(gov)rel('qualifier',gov,ch._head,'participial_topic_v1',{evidence:[t,C[q+1]]});}q=Math.max(L.end,r);continue;}
      if(PLACE_PART.has(t.norm)&&C[q+1]&&SETTING_PREP.has(C[q+1].norm)){t.hyg='light_verb';q=handlePP(C,q+1,{...ctx,act:null});continue;}
      if(isContent(t)&&isIng(t)&&(ACTION_PART.has(t.norm)||!t.lex.pos.n)&&C[q+1]&&npStart(C[q+1])&&!gapKind[C[q+1].k]&&(ctx.np||ctx.head)){q=parseVP(C,q,{...ctx,agent:ctx.np||ctx.head,vrule:'participial_postmodifier_v1',np:null,act:null});continue;}
      if(isContent(t)&&isEd(t)&&(!canN(t)||C[q+1]?.norm==='by')&&!ctx.act&&(ctx.np||ctx.head)&&!gapKind[t.k]&&C[q-1]&&isContent(C[q-1])){const O=ctx.np||ctx.head;setRole(t,'activity','participial_passive_postmodifier_v1');rel('activity_object',t,O,'participial_passive_postmodifier_v1');ctx={...ctx,act:t,vtok:null,passive:true};q++;continue;}
      if(t.cls==='PREP'){q=handlePP(C,q,ctx);continue;}
      if(t.cls==='PREP2'||t.cls==='EXCL'){q+=t.cls==='PREP2'?2:1;continue;}
      if(isContent(t)&&HELPER.has(t.norm)){q=helper(C,q,ctx);continue;}
      if(isContent(t))unresolved.push({span_id:t.id,surface:t.surface,reason:'unattached_content'});
      q++;}
    return q;}
                                                                                                                                              
  function negatedVerbBefore(C,q){for(let i=q-1;i>=0&&(C[i].excl||C[i].cls==='NEG');i--){const u=C[i];if(u.cls!=='NEG'&&canV(u)&&C[i-1]&&C[i-1].cls==='NEG')return u;}return null;}
  function helper(C,q,ctx){const H=C[q],gov=ctx.np||ctx.head;let r=q+1;if(C[r]&&C[r].cls==='PRON'){r++;}
    let aud=null;if(C[r]&&npStart(C[r])&&!baseVerb(C[r])||C[r]&&C[r].cls&&npStart(C[r])){const L=parseNP(C,r,{stopBeforeVerb:true});if(L.chunk){aud=L.chunk;r=L.end;}}
    if(C[r]?.norm==='to')r++;const v=C[r];
    if(aud){const N=aud._head,c=classifyForTo(N);if(c){emitNP(aud,c.type==='category_audience'?'audience':'customer','helper_audience_v1',c.alts.map(a=>a==='other'?'qualifier':a));if(gov)rel(c.type,gov,N,'helper_audience_v1',{attachment:c.attachment,evidence:[H]});}else emitNP(aud,'qualifier','helper_np_unclassified_v1',['audience']);}
    if(v&&isContent(v)&&baseVerb(v)&&!v.lex.plural){if(gov)rel('category_purpose_activity',gov,v,'helper_purpose_activity_v1',{evidence:[H]});setRole(v,'activity','helper_purpose_activity_v1');return parseVP(C,r,{...ctx,agent:null,act:null,np:null});}
    return r>q?r:q+1;}
  function parseClause(c){
    const C=T.filter(t=>t.clause===c);let p=0;const ctx={head:null,np:null,act:null,clause:c};
    while(C[p]&&((C[p].norm==='not'&&C[p+1]?.norm==='only'&&!C[p].excl)||C[p].wrap||C[p].nameTrait||(C[p].excl&&C[p].excl!=='avoid_match')||['CONTRAST','COORD','INTENS'].includes(C[p].cls))){if(C[p].cls==='INTENS'&&canA(C[p+1]))C[p+1].intensified=true;p++;}
    if(!C[p])return;
                                                                                                                
    const sty=C.findIndex(t=>STYLE.has(t.norm)&&!t.excl);
    if(sty>=0&&(['should','to','must','will','would','could'].includes(C[sty-1]?.norm)||['it','they','names','name'].includes(C[sty-1]?.norm)||['should','must'].includes(C[sty-2]?.norm))){C[sty].hyg='light_verb';for(const t of C)if(NAME_WORDS.has(t.norm)&&!t.excl)t.hyg='request_wrapper';for(const t of C.slice(sty+1))if(isContent(t)&&!t.excl&&(canA(t)||isEd(t)))setRole(t,'trait','name_style_trait_v1');fire('name_style_clause_v1');return;}
    const t=C[p];let q;
    const subjPron=t.cls==='PRON_COP'||t.cls==='PRON_AUX'||(t.cls==='PRON'&&SUBJ_PRON.has(t.norm))||(['DET','THAT'].includes(t.cls)&&['this','that'].includes(t.norm)&&(C[p+1]?.cls==='COP'));
    if(subjPron){ctx.sentence=true;q=p+1;let cop=t.cls==='PRON_COP';if(['DET','THAT'].includes(t.cls))t.hyg='pronoun';
      while(C[q]&&(C[q].cls==='INTENS'||C[q].cls==='AUX'&&!cop&&!['have','has','had'].includes(C[q].norm)))q++;
      if(C[q]?.cls==='COP'){cop=true;if(C[q].norm==='am')C[q].hyg='light_verb';q++;}
      const q0=q;while(C[q]&&(C[q].cls==='INTENS'||C[q].excl||C[q].cls==='CONTRAST'))q++;
                                                                                                                                         
                                                                                                                                 
      if(!cop){const ci=C.findIndex((x,i)=>i>=q0&&i<q&&x.cls==='CONTRAST'),nv=ci>=0?negatedVerbBefore(C,ci):null;
        if(nv){if(verbCoordAt(C,q,nv)){parseVP(C,q,{...ctx,vrule:'contrast_verb_coordination_v1'});return;}postHead(C,ci,ctx);return;}}
      if(cop){const u=C[q];if(!u)return;
                                                                                                                                                      
        if(INTRO_GERUND.has(u.norm)&&npStart(C[q+1])){u.hyg='light_verb';u.introLight=u.norm==='opening'&&INTRO_LIGHT_DET.has(C[q+1].norm)&&(INTRO_SUBJ_COP.has(t.norm)||(t.norm==='we'&&C.slice(p+1,q).some(x=>x.norm==='are'))||(t.norm==='i'&&C.slice(p+1,q).some(x=>x.norm==='am')))&&C.slice(p+1,q).every(x=>x.cls==='INTENS'||['are','am'].includes(x.norm));return introNP(C,q+1,'introducer_gerund_v1',ctx);}
        if(TOPIC_PART.has(u.norm)||PLACE_PART.has(u.norm)){postHead(C,q,ctx);return;}
        if(isIng(u)&&isContent(u)&&npStart(C[q+1])){parseVP(C,q,{...ctx,vrule:'pronoun_subject_progressive_v1'});return;}
        if(npStart(u))return introNP(C,q,'introducer_copula_v1',ctx);
        postHead(C,q,ctx);return;}
      const u=C[q];if(!u)return;
                                                                                                                                            
                                                                                                   
      if(isContent(u)&&INTRO_VERB.has(u.norm)&&C[q+1]&&['DET','POSS'].includes(C[q+1].cls)){u.hyg='light_verb';u.introLight=INTRO_SUBJ.has(t.norm)&&INTRO_LIGHT.has(u.norm)&&INTRO_LIGHT_DET.has(C[q+1].norm)&&C.slice(p+1,q).every(x=>x.cls==='INTENS');return introNP(C,q+1,'introducer_verb_v1',ctx);}
      if(isContent(u)&&DESIRE.has(u.norm)||['want','wants','need','needs','would','going'].includes(u.norm)){let r=q+1;while(C[r]&&['like','to','be'].includes(C[r].norm)&&!C[r].excl)r++;const w=C[r];
        if(w&&INTRO_BASE.has(w.norm)&&C[r+1]&&npStart(C[r+1])){w.hyg='light_verb';if(isContent(u))u.hyg='light_verb';return introNP(C,r+1,'introducer_desire_verb_v1',ctx);}
        if(w&&isContent(w)&&baseVerb(w)&&r>q+1){if(isContent(u))u.hyg='light_verb';parseVP(C,r,{...ctx,vrule:'pronoun_subject_finite_verb_v1'});return;}
        postHead(C,q+1,ctx);return;}
      if(isContent(u)&&HELPER.has(u.norm)){helper(C,q,ctx);return;}
      if(isContent(u)&&(canV(u)||hyVerbEnd(C,q)>q)){if(u.norm==='make'&&['PRON'].includes(C[q+1]?.cls))u.hyg='light_verb';parseVP(C,q,{...ctx,vrule:'pronoun_subject_finite_verb_v1'});return;}
      postHead(C,q,ctx);return;}
                                                                                                              
    const detSubj=['POSS','DET','THAT'].includes(t.cls);
    if(isContent(t)&&isIng(t)&&C[p+1]&&['DET','POSS'].includes(C[p+1].cls)&&!gapKind[C[p+1].k]){parseVP(C,p,{...ctx,vrule:'clause_gerund_activity_v1'});return;}
    if(detSubj)ctx.sentence=true;
    const L=parseNPList(C,p,{verbExpected:detSubj});
    if(!L.list.length){for(const a of L.adjOnly)setRole(a,'modifier','adjective_only_clause_v1');postHead(C,Math.max(L.end,p+1),ctx);return;}
    const lead=L.list,headCh=sharedHeadPick(lead);q=L.end;
    const hd=headCh._head;ctx.head=hd;ctx.np=hd;
    const next=C[q];
                                                                                                                                           
                                                                                                                                         
    if(next&&!gapKind[next.k]&&next.cls==='COP'&&CUSTOMER_ROLE.has(hd.norm)&&lead.length===1){let r=q+1;while(C[r]&&(C[r].cls==='INTENS'||C[r].cls==='CONTRAST')&&!C[r].excl)r++;
      if(C[r]&&!C[r].excl&&npStart(C[r])){const P=parseNPList(C,r,{objectList:true});if(P.list.length){setRole(hd,'qualifier','customer_role_subject_v1',['audience']);emitNP(headCh,null);
        for(const ch of P.list){const c=classifyForTo(ch._head);if(c)emitNP(ch,c.type==='category_audience'?'audience':'customer','customer_role_subject_v1',c.alts.map(a=>a==='other'?'qualifier':a));else{emitNP(ch,'qualifier','customer_role_subject_unclassified_v1',['audience','customer']);unresolved.push({span_id:ch._head.id,surface:ch._head.surface,reason:'customer_role_np_not_person_or_establishment'});}}
        postHead(C,P.end,{...ctx,head:null,np:null});return;}
        if(P.adjOnly.length){setRole(hd,'qualifier','customer_role_subject_v1',['audience']);emitNP(headCh,null);for(const a of P.adjOnly){rel('modifier_head',hd,a,'copular_predicate_adjective_v1');setRole(a,'modifier','copular_predicate_adjective_v1');}postHead(C,Math.max(P.end,r),{...ctx,head:null,np:null});return;}}}
    if(next&&!gapKind[next.k]&&next.cls==='COP'&&FRAME_NOUN.has(hd.norm)&&lead.length===1){setRole(hd,'qualifier','frame_noun_subject_v1');emitNP(headCh,null);fire('frame_noun_subject_v1');postHead(C,q+1,{...ctx,head:null,np:null});return;}
    if(next&&!gapKind[next.k]&&next.cls==='COP'){let r=q+1;while(C[r]&&(C[r].cls==='INTENS'||C[r].excl||C[r].cls==='CONTRAST'))r++;const u=C[r];
      if(u&&npStart(u)&&!(isEd(u)&&!canN(u))&&!(TOPIC_PART.has(u.norm)||PLACE_PART.has(u.norm))){const P=predicateNP(C,r);if(P.list.length){emitLead(lead,headCh,'subject','possessive_copula_subject_v1',['category']);clauseHeads.push({c,kind:'introducer',chunk:P.list[0],list:P.list,rule:'possessive_copula_v1'});emitIntro(P.list,'possessive_copula_v1');postHead(C,P.end,{...ctx,head:P.list[0]._head,np:P.list[0]._head});return;}
        for(const a of P.adjOnly){rel('modifier_head',hd,a,'copular_predicate_adjective_v1');setRole(a,'modifier','copular_predicate_adjective_v1');}}
      emitLead(lead,headCh,null);clauseHeads.push({c,kind:'np',chunk:headCh,list:lead,rule:'clause_initial_np_v1'});
      if(u&&!npStart(u)||u&&(isEd(u)||canA(u))&&!canN(u)){if(u&&(canA(u)||isEd(u))&&!(TOPIC_PART.has(u.norm)||PLACE_PART.has(u.norm))){rel('modifier_head',hd,u,'copular_predicate_adjective_v1');setRole(u,'modifier','copular_predicate_adjective_v1');r++;}}
      postHead(C,r,ctx);return;}
    if(next&&!gapKind[next.k]&&detSubj&&finiteForm(next)&&isContent(next)&&!(TOPIC_PART.has(next.norm)&&C[q+1]?.norm===TOPIC_PART.get(next.norm))&&!(PLACE_PART.has(next.norm)&&C[q+1]&&SETTING_PREP.has(C[q+1].norm))&&!(isEd(next)&&C[q+1]?.norm==='by')){emitLead(lead,headCh,null);clauseHeads.push({c,kind:'np',chunk:headCh,list:lead,rule:'clause_initial_np_v1'});parseVP(C,q,{...ctx,agent:hd,vrule:'np_subject_finite_verb_v1'});return;}
                                                                                                   
    const g=lead[0]._units[0];if(lead.length===1&&!lead[0]._det&&g&&g.kind==='token'&&isIng(g.head)&&lead[0]._h>0&&lead[0]._units.length>=2){const G=g.head,ch=lead[0];const grp=`ag${++ag}`;
      rel('activity_object',G,ch._head,'clause_gerund_or_modifier_ambiguous_v1',{attachment:'ambiguous',group:grp});
      emitLead(lead,headCh,null);const r0=relations.find(r=>r.to_span===G.id&&r.from_span!==G.id&&r.attachment==='unique'&&['modifier_head','compound_head'].includes(r.type));if(r0){r0.attachment='ambiguous';r0.attachment_group=grp;}
      setRole(G,'modifier','clause_gerund_or_modifier_ambiguous_v1',['activity'],true);clauseHeads.push({c,kind:'np',chunk:headCh,list:lead,rule:'clause_initial_np_v1',gerundAmbiguous:true});postHead(C,q,{...ctx});return;}
    emitLead(lead,headCh,null);clauseHeads.push({c,kind:'np',chunk:headCh,list:lead,rule:'clause_initial_np_v1'});postHead(C,q,ctx);}
                                                                                                                                           
  function sharedHeadPick(list){if(list.length<2)return list[0];const last=list.at(-1),early=list.slice(0,-1);if(last._units.length>=2&&!last._det&&early.every(c=>c._units.length===1&&!c._det&&c._head.lex.establishment==='none')){list._shared=true;return last;}return list[0];}
  function emitLead(list,headCh,role,rule,alts){if(list._shared){const g=`ag${++ag}`;for(const c of list.slice(0,-1))rel('compound_head',headCh._head,c._head,'np_shared_head_coordination_ambiguous_v1',{attachment:'ambiguous',group:g});}
    for(const ch of list)emitNP(ch,role,rule,alts);}
                                                                                                                                 
  function predicateNP(C,q){const L=parseNPList(C,q,{dry:false});if(L.list.length&&L.list.every(ch=>!ch._det&&ch._units.every(u=>u.a||canA(u.head)))){for(const ch of L.list){chunks.splice(chunks.indexOf(ch),1);rulesFired.np_rightmost_noun_head_v1--;for(const u of ch._units)for(const t of u.toks)if(canA(t)||isEd(t))L.adjOnly.push(t);}fire('copular_bare_adjective_predicate_v1');return {list:[],end:L.end,adjOnly:L.adjOnly};}return L;}
  function emitIntro(list,rule){for(const ch of list)emitNP(ch,null);}
  function introNP(C,q,rule,ctx){const L=predicateNP(C,q);if(!L.list.length){for(const a of L.adjOnly)setRole(a,'modifier','copular_predicate_adjective_v1');postHead(C,Math.max(L.end,q),ctx);return;}
    const hc=sharedHeadPick(L.list);clauseHeads.push({c:ctx.clause,kind:'introducer',chunk:hc,list:L.list,rule});emitLead(L.list,hc,null);postHead(C,L.end,{...ctx,head:hc._head,np:hc._head});}
  for(let c=0;c<=clause;c++)parseClause(c);

                                                                                                           
  const firstContent=T.find(t=>isContent(t)&&!t.excl&&!t.hyg&&!t.nameTrait)?.clause??-1;
  const pick=clauseHeads.find(x=>x.kind==='introducer')||clauseHeads.find(x=>x.kind==='np'&&x.c===firstContent)||null;let category_head=null;
  for(const x of clauseHeads){const isCat=x===pick||(x.kind==='introducer');const heads=(x.list||[x.chunk]).map(ch=>ch._head),catSet=x.list?._shared?[x.chunk._head]:heads;
    for(const H of heads){const rule=x.rule;if(isCat&&catSet.includes(H))setRole(H,'category',rule,x.gerundAmbiguous?['object']:[],true);else if(!roles[H.id]||roles[H.id].role!=='subject')setRole(H,'domain','clause_np_head_v1',x.list?._shared?['category']:['category','object'],true);}}
  if(pick)category_head=pick.chunk._head.id;
  for(const t of T)if(t.excl&&roles[t.id])delete roles[t.id];

            
  relations.sort((a,b)=>{const sa=T.find(t=>t.id===a.from_span),sb=T.find(t=>t.id===b.from_span),ta=T.find(t=>t.id===a.to_span),tb=T.find(t=>t.id===b.to_span);return Math.min(sa.start,ta.start)-Math.min(sb.start,tb.start)||sa.start-sb.start||ta.start-tb.start||a.type.localeCompare(b.type)||a.rule_id.localeCompare(b.rule_id);});
  relations.forEach((r,i)=>{r.id=`fr_${i+1}`;});
  chunks.sort((a,b)=>a._start.start-b._start.start||a._head.start-b._head.start);chunks.forEach((c,i)=>{c.id=`ch_${i+1}`;});
  const outChunks=chunks.map(c=>({id:c.id,kind:c.kind,head:c.head,modifiers:c.modifiers,coordinated_with:c.coordinated_with.map(x=>x.id).sort(),rule_id:c.rule_id}));
  const spans={};for(const t of T){spans[t.id]={surface:t.surface,norm:t.norm,clause_id:clauseOf(t),list_item_id:itemOf(t),start:t.start,end:t.end,polarity:t.excl?'negative':'positive',intent_polarity:t.s.polarity,excluded_reason:t.excl||null,
    pos:{...t.lex.pos},base:t.lex.base,noun_lexfiles:t.lex.noun_lexfiles,person_group:t.lex.person_group,establishment:t.lex.establishment,hygiene:t.hyg,request_wrapper:t.wrap,hyphen_group:t.hy>=0?`hy${t.hy}`:null,phrase_span_ids:(t.s.parent_phrase_ids||[]).slice()};}
  const prose=new Set((proj.prose_roots||[]).map(x=>pk(x))),contentNorms=new Set(T.filter(t=>!t.hyg&&!t.excl).map(t=>t.norm));
                                                                                                                                       
                                                                                                                                        
                                                                                                                                  
                                                                                                                             
  const dropsRoot=t=>{const h=t.hyg,w=t.norm;if(['pronoun','determiner','intensifier','request_wrapper'].includes(h))return true;if(h==='quantity')return QUANT_DET.has(w);
    if(h==='light_verb')return t.introLight===true||((t.cls==='COP'||t.cls==='AUX')&&!['have','has','had'].includes(w));return false;};
  const dropped_roots=T.filter(t=>t.hyg&&dropsRoot(t)&&!t.excl&&prose.has(t.norm)&&!contentNorms.has(t.norm)).map(t=>({span_id:t.id,surface:t.surface,reason:t.hyg}));
  for(const t of T)if(isContent(t)&&!t.excl&&!isPriv(t)&&!roles[t.id]&&!t.hyg&&!unresolved.some(u=>u.span_id===t.id))unresolved.push({span_id:t.id,surface:t.surface,reason:'no_structural_role'});
  unresolved.sort((a,b)=>(spans[a.span_id]?.start??0)-(spans[b.span_id]?.start??0)||a.reason.localeCompare(b.reason));
  const rolesOut={};for(const id of Object.keys(roles).sort((a,b)=>spans[a].start-spans[b].start))rolesOut[id]=roles[id];
  const rf={};for(const k of Object.keys(rulesFired).sort())rf[k]=rulesFired[k];
  return {schema:NQR2_FRAME_SCHEMA,policy_id:NQR2_FRAME_POLICY_ID,intent_sha256:String(intent.intent_sha256||''),spans,chunks:outChunks,relations,roles:rolesOut,category_head,dropped_roots,
    diagnostics:{rules_fired:rf,unresolved,boundaries,clause_count:clause+1,excluded:T.filter(t=>t.excl).map(t=>({span_id:t.id,surface:t.surface,reason:t.excl})),model_used:false,senses_selected:0}};
}

                                                                                
export function briefFrameShaNqr2(frame){const st=v=>Array.isArray(v)?v.map(st):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,st(v[k])])):v;return sha(JSON.stringify(st(frame)));}
