import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const MANIFEST_REL='data/generic/oewn/OEWN_2025_GRAPH_V1.manifest.json';
const LEMMA_NAME='OEWN_2025_LEMMA_SENSES_V1.jsonl.gz';
const SYNSET_NAME='OEWN_2025_SYNSETS_V1.jsonl.gz';
const shaFile=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const normSpace=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[’]/g,"'").replace(/[_-]+/g,' ').replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ').trim();
export const interpretationPhraseKeyV1=normSpace;

let CACHE=null,CACHE_ROOT='';
function parseJsonlGz(p,fn){const text=zlib.gunzipSync(fs.readFileSync(p)).toString('utf8');for(const line of text.split('\n'))if(line)fn(JSON.parse(line));}
function verifyAsset(root,manifest,name){const row=manifest.outputs?.[name];if(!row)throw new Error(`Interpretation lexicon asset missing from manifest: ${name}`);const p=path.join(root,row.path||'');if(!fs.existsSync(p))throw new Error(`Interpretation lexicon asset missing: ${row.path}`);const got=shaFile(p);if(got!==row.sha256)throw new Error(`Interpretation lexicon hash mismatch: ${row.path}`);return {path:p,sha256:got,manifest:row};}

export function loadStandardInterpretationLexiconV1(root){
  const abs=path.resolve(root);if(CACHE&&CACHE_ROOT===abs)return CACHE;
  const mp=path.join(abs,MANIFEST_REL);if(!fs.existsSync(mp))throw new Error('Interpretation lexicon OEWN manifest missing.');
  const manifest=JSON.parse(fs.readFileSync(mp,'utf8'));if(manifest.status!=='STANDARD_RESEARCH_GRAPH_READY')throw new Error(`Interpretation lexicon OEWN graph not ready: ${manifest.status||'UNKNOWN'}`);
  const lemmaAsset=verifyAsset(abs,manifest,LEMMA_NAME),synsetAsset=verifyAsset(abs,manifest,SYNSET_NAME),synsets=new Map();
  parseJsonlGz(synsetAsset.path,r=>synsets.set(String(r.id||''),{id:String(r.id||''),pos:String(r.pos||''),lexfile:String(r.lexfile||''),members:Array.isArray(r.members)?r.members.map(String):[],definition:String(r.definition||'')}));
  const byPhrase=new Map(),byFirst=new Map();let maxPhraseTokens=1,rows=0,senses=0;
  parseJsonlGz(lemmaAsset.path,r=>{
    const lemma=String(r.lemma||''),key=normSpace(lemma);if(!key)return;rows++;
    const enriched=(r.senses||[]).map(s=>{const syn=synsets.get(String(s.synset||''));senses++;return {id:String(s.id||''),synset:String(s.synset||''),pos:String(s.pos||syn?.pos||''),lexfile:String(syn?.lexfile||''),definition:String(syn?.definition||'')};});
    const rec={lemma,key,senses:enriched};if(!byPhrase.has(key))byPhrase.set(key,[]);byPhrase.get(key).push(rec);
    const toks=key.split(' ').filter(Boolean);maxPhraseTokens=Math.max(maxPhraseTokens,toks.length);const first=toks[0];if(!byFirst.has(first))byFirst.set(first,new Set());byFirst.get(first).add(toks.length);
  });
  CACHE={schema_version:'1.0',source:'OEWN_2025_FULL_LEMMA_SENSE_INVENTORY',manifest_sha256:shaFile(mp),lemma_asset_sha256:lemmaAsset.sha256,synset_asset_sha256:synsetAsset.sha256,byPhrase,byFirst,maxPhraseTokens,stats:{lemma_rows:rows,unique_phrase_keys:byPhrase.size,senses,synsets:synsets.size,manifest_lemmas:Number(manifest.counts?.lemmas||0),manifest_senses:Number(manifest.counts?.senses||0)}};CACHE_ROOT=abs;return CACHE;
}

export function interpretationEntriesV1(lexicon,surface){return lexicon?.byPhrase?.get(normSpace(surface))||[];}
export function interpretationSensesV1(lexicon,surface){const out=[];for(const e of interpretationEntriesV1(lexicon,surface))for(const s of e.senses||[])out.push({...s,lemma:e.lemma,key:e.key});return out;}
export function interpretationAttestationV1(lexicon,surface){const entries=interpretationEntriesV1(lexicon,surface),senses=entries.flatMap(e=>e.senses||[]);return {attested:entries.length>0,key:normSpace(surface),lemmas:entries.map(e=>e.lemma),sense_count:senses.length,senses};}

export function longestInterpretationPhraseAtV1(lexicon,tokens,start,{maxWords=8}={}){
  const first=String(tokens?.[start]?.norm||'');if(!first)return null;const lengths=[...(lexicon?.byFirst?.get(first)||[])].filter(n=>n>=2&&n<=maxWords).sort((a,b)=>b-a);
  for(const n of lengths){if(start+n>tokens.length)continue;const slice=tokens.slice(start,start+n);if(slice.some((t,i)=>i>0&&(t.clause_id!==slice[0].clause_id||t.list_item_id!==slice[0].list_item_id)))continue;const key=slice.map(t=>t.norm).join(' '),entries=lexicon.byPhrase.get(key);if(entries?.length)return {key,entries,tokens:slice,start,end:start+n};}
  return null;
}

export function interpretationLexiconFingerprintV1(root){const x=loadStandardInterpretationLexiconV1(root);return {manifest_sha256:x.manifest_sha256,lemma_asset_sha256:x.lemma_asset_sha256,synset_asset_sha256:x.synset_asset_sha256,stats:x.stats};}
