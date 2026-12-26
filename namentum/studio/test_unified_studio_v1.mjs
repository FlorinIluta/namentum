                                                                                                              
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createStudioV1,validateBriefV1,splitKeywordsV1,DOMAIN_ENDINGS_V1} from './studio_local_v1.mjs';
import {domainAdapterV1} from './screening/screening_v1.mjs';
import {createStudioHostV1} from '../runtime/studio_host_v1.mjs';
import {inventedTermContextV2,inventedTermHazardV2,inventedSoundFormHazardR1,INVENTED_SOUND_FORMS_R1} from './naming/invented_term_safety_v2.mjs';
import zlib from 'node:zlib';
import {c6lVisibleTermContextV1} from '../engine/src/lib/c6l_visible_term_safety_v1.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),dir=fs.mkdtempSync(path.join(os.tmpdir(),'nime-unified-'));
let pass=0,fail=0;async function t(n,f){try{await f();pass++;console.log('ok '+n);}catch(e){fail++;console.error('FAIL '+n,e);}}
const calls=[],client={async generate(a){calls.push(a);return {seed:11,policy:'C6E',nime_version:'test',board_sha256:'board'+a.page,board:[{name:'Name'+a.page,key:'name'+a.page,mechanism:'forms',sources:[{term:'garden',kind:'L'}],warnings:[]}],territory_section:[]};}};
const realFetch=globalThis.fetch;let requests=[];
globalThis.fetch=async()=>{requests.push('UNAUTHORIZED');throw new Error('network forbidden');};
const s=createStudioV1({dataRoot:dir,client,env:{}});let p;
await t('OFF is default, generates without any network and retains NOT CHECKED',async()=>{p=await s.createProject({brief:'garden service'});await new Promise(setImmediate);assert.equal(requests.length,0);assert.deepEqual(p.domains,[]);assert.deepEqual(s.lastDomains(),[]);assert.equal(p.boards[0].domain_check.state,'not_checked');assert.deepEqual(p.screenings,{});});
await t('editing persists without generation; the first board retains its complete provenance',async()=>{const old=structuredClone(p.boards[0]);const n=calls.length;p=await s.updateBrief(p.id,{brief:'ceramic tableware',ideas:'clay',avoid:'cheap',direction:'close',maxLetters:8});assert.equal(calls.length,n);assert.deepEqual(p.boards[0],old);p=await s.more(p.id);assert.equal(calls.at(-1).input,'ceramic tableware');assert.equal(calls.at(-1).direction,'close');assert.equal(calls.at(-1).maxLetters,8);assert.equal(p.boards[1].provenance.brief,'ceramic tableware');assert.equal(p.boards[0].provenance.brief,'garden service');});
await t('new project is independent; likes, Maybe, history and export survive service restart',async()=>{s.favourite(p.id,{key:'name0'});s.maybe(p.id,{key:'name1'});const q=await s.createProject({brief:'bicycle repair'});assert.notEqual(p.id,q.id);const r=createStudioV1({dataRoot:dir,client,env:{}});assert.equal(r.getProject(p.id).favourites.length,1);assert.deepEqual(r.getProject(p.id).maybe,['name1']);assert.equal(r.exportProject(p.id).project.boards[0].provenance.brief,'garden service');assert.match(r.exportCsv(p.id,{scope:'all'}),/original_brief,original_settings/);assert.match(r.exportCsv(p.id,{scope:'all'}),/garden service/);assert.equal(requests.length,0);});
await t('report carries each selected name’s original board provenance',()=>{const r=s.report(p.id);assert.equal(r.json.names[0].original_settings.brief,'garden service');assert.match(r.html,/Original brief: garden service/);});
await t('ordinary short and long descriptions accepted, invalid controls fail',()=>{assert.equal(validateBriefV1({brief:'Waymark Threadline'}).brief,'Waymark Threadline');assert.equal(validateBriefV1({brief:'a useful description '.repeat(50)}).direction,'balanced');assert.throws(()=>validateBriefV1({brief:'garden services',direction:'noop'}));for(const domains of ['com',['io'],['co'],['com.evil']])assert.throws(()=>validateBriefV1({brief:'garden services',domains}));});
await t('ON returns names before RDAP finishes; checks only .com and persists preference/evidence',async()=>{
  let release;const held=new Promise(r=>release=r);let started=false;
  const ad=domainAdapterV1({mock:'',delayMs:0,fetchImpl:async url=>{requests.push(String(url));started=true;await held;return new Response(JSON.stringify({errorCode:404}),{status:404,headers:{'content-type':'application/rdap+json'}});}});
  const on=createStudioV1({dataRoot:path.join(dir,'on'),client,env:{},screeningOverride:[ad,{id:'packages',check(){throw new Error('packages must not be called');}}]});
  const first=await on.createProject({brief:'garden service',domains:['com']});assert.equal(first.boards.length,1);assert.equal(first.boards[0].domain_check.state,'queued');assert.equal(started,false);
  for(let i=0;i<50&&!started;i++)await new Promise(setImmediate);assert.equal(started,true);assert.equal(on.getProject(first.id).screenings.name0,undefined);release();await on.waitForDomains();
  const checked=on.getProject(first.id);assert.deepEqual(checked.domains,['com']);assert.equal(checked.boards[0].domain_check.state,'complete');assert.equal(checked.screenings.name0.findings[0].source,'domain_rdap');assert.equal(checked.screenings.name0.findings[0].status,'no_result');assert(requests.every(u=>u==='https://data.iana.org/rdap/dns.json'||u.startsWith('https://rdap.verisign.com/com/v1/domain/')));
  const n=requests.length;await on.updateBrief(first.id,{domains:[]});const next=await on.more(first.id);await new Promise(setImmediate);await on.waitForDomains();assert.equal(requests.length,n);assert.equal(next.boards[1].domain_check.state,'not_checked');
});
await t('restart never replays unfinished automatic checks by itself',()=>{
  const saved=s.getProject(p.id);delete saved.domains;saved.autoCom=true;                                  
  saved.boards[0].domain_check.state='checking';fs.writeFileSync(path.join(dir,'studio/projects',p.id+'.json'),JSON.stringify(saved));
  const n=requests.length,restarted=createStudioV1({dataRoot:dir,client,env:{}});assert.equal(restarted.getProject(p.id).boards[0].domain_check.state,'interrupted');assert.deepEqual(restarted.getProject(p.id).domains,['com']);assert.equal(restarted.getProject(p.id).autoCom,undefined);assert.equal(requests.length,n);
});
                                                                       
await t('keywords only, description only, both empty: what is accepted, what the engine gets and what is stored',async()=>{
  const k=createStudioV1({dataRoot:path.join(dir,'kw'),client,env:{}}),gen=async b=>{const q=await k.createProject(b);return {q,a:calls.at(-1)};};
  let {q,a}=await gen({ideas:'project continuity'});assert.deepEqual([a.input,a.ideas],['project continuity',['project','continuity']]);assert.equal(q.brief,'');assert.equal(q.boards[0].provenance.brief,'');
  assert.equal(k.present(q).title,'project + continuity');assert.equal(q.name,'project + continuity');assert.equal(k.listProjects()[0].title,'project + continuity');
  k.favourite(q.id,{key:q.boards[0].board[0].key});assert.match(k.exportCsv(q.id,{scope:'all'}),/"project \+ continuity"/);const r=k.report(q.id);assert.equal(r.json.project.brief,'project + continuity');assert.match(r.html,/<h1>project \+ continuity<\/h1>/);assert.match(r.html,/Keywords: project \+ continuity/);assert.doesNotMatch(r.html,/Original brief/);
  ({q,a}=await gen({brief:'an app for freelancers'}));assert.deepEqual([a.input,a.ideas],['an app for freelancers',[]]);assert.equal(k.present(q).title,'an app for freelancers');
  ({q,a}=await gen({ideas:'momentum name',brief:'an app for freelancers'}));assert.deepEqual([a.input,a.ideas],['an app for freelancers',['momentum','name']]);assert.equal(k.present(q).title,'an app for freelancers');
  const n=calls.length;for(const b of [{},{brief:' ',ideas:' , '},{brief:'',ideas:[]}])await assert.rejects(k.createProject(b),e=>e.message==='Type at least one keyword.'&&e.http===400);assert.equal(calls.length,n);
  await assert.rejects(k.updateBrief(q.id,{brief:'',ideas:''}),/Type at least one keyword/);
  const one=(await gen({ideas:'bread'})).q;await assert.rejects(k.avoidWord(one.id,{word:'bread'}),/your only keyword/);assert.deepEqual([k.getProject(one.id).ideas,k.getProject(one.id).avoid],[['bread'],[]]);
});
await t('commas separate keywords, else spaces; 1, 2, 3 and 5 are kept in order, 6 are refused, an older project keeps its 7',async()=>{
  assert.deepEqual(splitKeywordsV1('bread dawn'),['bread','dawn']);assert.deepEqual(splitKeywordsV1(' ice  cream, summer '),['ice cream','summer']);assert.deepEqual(splitKeywordsV1('ice cream,'),['ice cream']);assert.deepEqual(splitKeywordsV1(''),[]);
  const k=createStudioV1({dataRoot:path.join(dir,'kw'),client,env:{}});let q;
  for(const w of ['bread','bread dawn','bread dawn oven','bread dawn oven warm slow']){q=await k.createProject({ideas:w});assert.deepEqual([calls.at(-1).input,calls.at(-1).ideas],[w,w.split(' ')]);}
  await assert.rejects(k.createProject({ideas:'one two three four five six'}),e=>e.message==='Use up to 5 keywords. Put a longer text in the line below.');
  const old=['clay','hearth','kiln','earth','glaze','ice cream','slow'],f=path.join(dir,'kw/studio/projects',q.id+'.json');fs.writeFileSync(f,JSON.stringify({...JSON.parse(fs.readFileSync(f)),ideas:old}));
  await k.more(q.id,{ideas:old});assert.deepEqual(calls.at(-1).ideas,old);assert.deepEqual(k.getProject(q.id).ideas,old);await assert.rejects(k.more(q.id,{ideas:[...old,'extra']}),/Use up to 5 keywords/);
});
await t('ticked endings: .com for all names first, answers merged, one more ending asks only for that ending, the choice is saved, unknown never looks free',async()=>{
  const asked=[],at=[],ALL=DOMAIN_ENDINGS_V1,two={async generate(a){const r=await client.generate(a);return {...r,board:['Alpha','Beta'].map(n=>({...r.board[0],name:n+a.page,key:(n+a.page).toLowerCase()}))};}};
  const ad=domainAdapterV1({tlds:[...ALL],mock:'',delayMs:30,fetchImpl:async url=>{const u=new URL(url);if(u.hostname==='data.iana.org')return new Response(JSON.stringify({version:'1.0',services:ALL.map(x=>[[x],[`https://rdap.${x}.test/`]])}),{status:200});
    const d=u.pathname.split('/').pop(),e=d.split('.').pop();asked.push(d);at.push([u.hostname,Date.now()]);const c=e==='com'?200:e==='ai'?404:e==='app'?500:404;return new Response(c===500?'':JSON.stringify(c===404?{errorCode:404}:{objectClassName:'domain',ldhName:d}),{status:c,headers:{'content-type':'application/rdap+json'}});}});
  const root2=path.join(dir,'dom'),mk=()=>createStudioV1({dataRoot:root2,client:two,env:{},screeningOverride:[ad]});let k=mk(),q=await k.createProject({ideas:'bread dawn',domains:['app','com']});await k.waitForDomains();
  const of=t=>asked.filter(x=>x.endsWith('.'+t));assert.deepEqual([of('com'),of('app'),asked.length],[['alpha0.com','beta0.com'],['alpha0.app','beta0.app'],4]);q=k.getProject(q.id);assert.deepEqual(q.domains,['com','app']);assert.equal(q.boards[0].domain_check.state,'complete');
  asked.length=0;await k.updateBrief(q.id,{domains:['com','app','ai']});await k.waitForDomains();assert.deepEqual(asked,['alpha0.ai','beta0.ai']);
  const v=()=>k.present(k.getProject(q.id)).screenings.alpha0;assert.equal(v().headline,'.com taken · .ai looks free · .app unknown');
  k.favourite(q.id,{key:'alpha0'});assert.match(k.report(q.id).html,/<th>Domain \.com<\/th><th>Domain \.ai<\/th><th>Domain \.app<\/th>/);
                                                                                                                
  asked.length=0;at.length=0;k.favourite(q.id,{key:'alpha0'});const more=k.more(q.id,{});await more;await Promise.all([k.screen(q.id,{}),k.waitForDomains()]);assert.deepEqual(asked.filter(x=>x.startsWith('alpha0')),['alpha0.app']);assert.equal(asked.length,7);for(const h of new Set(at.map(x=>x[0]))){const a=at.filter(x=>x[0]===h).map(x=>x[1]);for(let i=1;i<a.length;i++)assert(a[i]-a[i-1]>=28,`${h}: ${a[i]-a[i-1]} ms`);}
  asked.length=0;await k.updateBrief(q.id,{domains:['ai']});await k.waitForDomains();assert.deepEqual(asked,[]);assert.equal(v().headline,'.ai looks free');
  k=mk();assert.deepEqual(k.lastDomains(),['ai']);assert.deepEqual(k.getProject(q.id).domains,['ai']);const csv=k.exportCsv(q.id,{scope:'all'});assert.match(csv,/looks free/);assert.doesNotMatch(csv,/alpha0\.com/);assert.doesNotMatch(k.report(q.id).html,/alpha0\.(com|app)/);
  assert.deepEqual(k.getProject(q.id).boards[0].board.map(x=>x.name),['Alpha0','Beta0']);
});
                                    
await t('registry servers: endings of one server share a line with its pause, others run at the same time; the newest list and the shortlist check go first',async()=>{
  const log=[],HOST={com:'v',net:'v',app:'g',dev:'g',tech:'r',store:'r'},host=t=>`rdap.${HOST[t]||t}.test`,ALL=DOMAIN_ENDINGS_V1;let live=0,most=0;const running={};
  const ad=domainAdapterV1({tlds:[...ALL],mock:'',delayMs:20,fetchImpl:async url=>{const u=new URL(url);if(u.hostname==='data.iana.org')return new Response(JSON.stringify({version:'1.0',services:ALL.map(x=>[[x],[`https://${host(x)}/`]])}),{status:200});
    const x={d:u.pathname.split('/').pop(),h:u.hostname,from:Date.now()};running[x.h]=(running[x.h]||0)+1;assert.equal(running[x.h],1,'two requests to one server at once');most=Math.max(most,++live);await new Promise(r=>setTimeout(r,8));live--;running[x.h]--;x.to=Date.now();log.push(x);return new Response(JSON.stringify({errorCode:404}),{status:404,headers:{'content-type':'application/rdap+json'}});}});
  assert.equal(await ad.lane('com'),await ad.lane('net'));assert.equal(await ad.lane('app'),await ad.lane('dev'));assert.equal(await ad.lane('tech'),await ad.lane('store'));assert.equal(new Set(await Promise.all(ALL.map(x=>ad.lane(x)))).size,6);
  const six={async generate(a){const r=await client.generate(a);return {...r,board:[1,2,3,4,5,6].map(n=>({...r.board[0],name:`List${'abc'[a.page]}${'uvwxyz'[n-1]}`,key:`list${'abc'[a.page]}${'uvwxyz'[n-1]}`}))};}};
  const k=createStudioV1({dataRoot:path.join(dir,'lanes'),client:six,env:{},screeningOverride:[ad]}),q=await k.createProject({ideas:'bread dawn',domains:[...ALL]});while(log.length<5)await new Promise(r=>setTimeout(r,2));
  await k.more(q.id,{});const n=log.length;k.favourite(q.id,{key:'listaz'});await k.screen(q.id,{});const m=log.length;await k.waitForDomains();
  assert(most>=5,`${most} servers at once`);assert.equal(log.length,108);assert.equal(new Set(log.map(x=>x.d)).size,108);assert(m-n<40,`the shortlist check waited for ${m-n} others`);
  for(const h of new Set(log.map(x=>x.h))){const l=log.filter(x=>x.h===h);for(let i=1;i<l.length;i++)assert(l[i].from-l[i-1].to>=19,`${h}: ${l[i].from-l[i-1].to} ms`);
    const rest=l.filter(x=>log.indexOf(x)>=n+6&&!x.d.startsWith('listaz')),lastNew=rest.findLastIndex(x=>x.d.startsWith('listb')),firstOld=rest.findIndex(x=>x.d.startsWith('lista'));assert(firstOld<0||lastNew<firstOld,`${h}: the older list went first`);}
  assert(k.getProject(q.id).boards.every(b=>b.domain_check.state==='complete'&&b.domain_check.done===54));
                                                                                                                                   
  const f=path.join(dir,'lanes/studio/projects',q.id+'.json'),p=JSON.parse(fs.readFileSync(f));delete p.screenings.listau;p.boards[0].domain_check.state='checking';fs.writeFileSync(f,JSON.stringify(p));const again=createStudioV1({dataRoot:path.join(dir,'lanes'),client:six,env:{},screeningOverride:[ad]});log.length=0;
  again.getProject(q.id);await again.waitForDomains();assert.equal(log.length,0);await again.updateBrief(q.id,{domains:[...ALL]});await again.waitForDomains();assert.deepEqual(log.map(x=>x.d).sort(),ALL.map(x=>'listau.'+x).sort());assert.equal(again.getProject(q.id).boards[0].domain_check.state,'complete');
  assert.deepEqual(again.setDomains({domains:['ai','com']}),['com','ai']);assert.throws(()=>again.setDomains({domains:['io']}));assert.throws(()=>again.setDomains({domains:'com'}));
});
await t('keywords that cannot be used: the message says what is wrong',()=>{
  for(const [ideas,re] of [['24 7',/^Use words with letters\.$/],['a'.repeat(40),/^That word is too long\.$/],['x1',/^Use whole words with the letters a to z\.$/],['café',/^Use whole words with the letters a to z\.$/]])assert.throws(()=>validateBriefV1({ideas}),e=>re.test(e.message),ideas);
  assert.deepEqual(validateBriefV1({ideas:'24 bread'}).ideas,['bread']);assert.equal(validateBriefV1({ideas:'24 7',brief:'a bakery'}).brief,'a bakery');
});
await t('invented embedded context terms blocked; ordinary and explicit legitimate terms preserved',()=>{const er=path.join(root,'engine'),ctx=inventedTermContextV2(er,c6lVisibleTermContextV1({root:er}));for(const n of ['Besperma','Rospermo','Semeno','Vomitora'])assert(inventedTermHazardV2(n,ctx),n);for(const n of ['Basement','Basementry','Spermaceti','Assessment','Grapelo','Cumin','Scunthorpe'])assert.equal(inventedTermHazardV2(n,ctx),null,n);assert.equal(inventedTermHazardV2('Sperm clinic',ctx,{userWords:['sperm']}),null);});
await t('historical results are read/exportable without reinterpretation; lifecycle backup includes Studio',async()=>{const host=await createStudioHostV1({root,dataRoot:dir});try{
  const rr=path.join(dir,'runs','old_run','review_packet');fs.mkdirSync(rr,{recursive:true});fs.writeFileSync(path.join(rr,'PROJECT_PROFILE.json'),JSON.stringify({brief:'Original historical brief'}));fs.writeFileSync(path.join(rr,'MANIFEST.json'),JSON.stringify({run_id:'old_run',created_at:'2026-10-01'}));fs.writeFileSync(path.join(rr,'CREATIVE_SHORTLIST.csv'),'name,domain_state\nOldname,UNKNOWN\n');
  const before=fs.readFileSync(path.join(rr,'CREATIVE_SHORTLIST.csv'));assert.equal(host.history().length,1);assert.equal(host.historicalRun('old_run').rows[0].name,'Oldname');assert.equal(host.historicalRun('old_run').profile.brief,'Original historical brief');assert.equal(host.defaults().scales.length,0);assert.throws(()=>host.historyFile('../outside','zip'));assert.deepEqual(fs.readFileSync(path.join(rr,'CREATIVE_SHORTLIST.csv')),before);
  const backup=await host.createBackup('unified-test');assert(Object.keys(backup.files).some(f=>f==='studio/projects/'+p.id+'.json'));await s.updateBrief(p.id,{brief:'changed after backup'});await host.rollbackBackup(backup.backup_id);assert.equal(s.getProject(p.id).brief,'ceramic tableware');assert.deepEqual(fs.readFileSync(path.join(rr,'CREATIVE_SHORTLIST.csv')),before);
}finally{host.shutdown();}});
await t('R1: engine-invented sound coinages refuse OEWN slur-only and sourced forms; ordinary words and the switch hold',()=>{
  const er=path.join(root,'engine'),ctx=inventedTermContextV2(er,c6lVisibleTermContextV1({root:er})),D=path.join(er,'data/generic/oewn');
  const slur=new Set();for(const l of zlib.gunzipSync(fs.readFileSync(path.join(D,'OEWN_2025_SYNSETS_V1.jsonl.gz'))).toString().split('\n')){if(!l.includes('oewn-06731706-n'))continue;const j=JSON.parse(l);if((j.relations||[]).some(r=>r[0]==='exemplifies'&&r[1]==='oewn-06731706-n'))slur.add(j.id);}
  const by=new Map();for(const l of zlib.gunzipSync(fs.readFileSync(path.join(D,'OEWN_2025_LEMMA_SENSES_V1.jsonl.gz'))).toString().split('\n')){if(!l)continue;const j=JSON.parse(l),k=j.lemma.toLowerCase();if(/^[a-z]{4,}$/.test(k))by.set(k,[...(by.get(k)||[]),...j.senses]);}
  assert.deepEqual([...by].filter(([,s])=>s.length&&s.every(x=>slur.has(x.synset))).map(([k])=>k).sort(),[...INVENTED_SOUND_FORMS_R1.oewn_ethnic_slur_only]);
  for(const n of ['Nigradel','Nigranum','Dagostat','Pakis','Fartinel','Fartolin','Amick'])assert(inventedSoundFormHazardR1(n,ctx),n);
  for(const n of ['Pakistan','Farther','Datacord','Guinea','Basement','Grapelo','Mickle','Dagger'])assert.equal(inventedSoundFormHazardR1(n,ctx),null,n);
  assert.equal(inventedSoundFormHazardR1('Nigradel',ctx,{NIME_STUDIO_INVENTED_V2R1:'off'}),null);
});
globalThis.fetch=realFetch;fs.rmSync(dir,{recursive:true,force:true});console.log(`${pass} passed, ${fail} failed`);process.exitCode=fail?1:0;
