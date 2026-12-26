import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

                                                                                                                                    
                                                                                                                                     
                                                                                                                                 
                                                                                                                                     
                                                                                              
export const NQR2_TYPED_RELATIONS_REL = 'data/generic/NQR2_OEWN_TYPED_RELATIONS_V1.json.gz';
export const NQR2_TYPED_RELATIONS_MANIFEST_REL = 'data/generic/NQR2_OEWN_TYPED_RELATIONS_V1.manifest.json';
export const NQR2_TYPED_RELATIONS_SOURCE_SHA256 = '9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe';
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
let CACHE = null, CACHE_ROOT = '';
function fail(m) { throw new Error(`NQR2 typed relations invalid: ${m}`); }

export function loadTypedRelationsNqr2(root) {
  const abs = path.resolve(root); if (CACHE && CACHE_ROOT === abs) return CACHE;
  const mp = path.join(abs, NQR2_TYPED_RELATIONS_MANIFEST_REL), ap = path.join(abs, NQR2_TYPED_RELATIONS_REL);
  if (!fs.existsSync(mp) || !fs.existsSync(ap)) fail(`missing ${NQR2_TYPED_RELATIONS_REL} or its manifest`);
  const manifestBytes = fs.readFileSync(mp), manifest = JSON.parse(manifestBytes.toString('utf8')), bytes = fs.readFileSync(ap), fileSha = sha(bytes);
  if (manifest.status !== 'NQR2_RESEARCH_DEFAULT_OFF' || manifest.default_enabled !== false || manifest.output?.path !== NQR2_TYPED_RELATIONS_REL) fail('manifest status/path mismatch');
  if (manifest.output?.sha256 !== fileSha) fail('output sha256 does not match the manifest');
  if (manifest.source?.sha256 !== NQR2_TYPED_RELATIONS_SOURCE_SHA256 || manifest.source?.licence !== 'CC-BY-4.0') fail('source identity/licence mismatch');
  const d = JSON.parse(zlib.gunzipSync(bytes).toString('utf8'));
  if (d.schema !== 'nqr2.oewn_typed_relations.v1' || d.status !== 'NQR2_RESEARCH_DEFAULT_OFF' || d.source_sha256 !== NQR2_TYPED_RELATIONS_SOURCE_SHA256 || d.bank_sha256 !== manifest.bank?.sha256 || d.policy_sha256 !== manifest.policy?.sha256) fail('content header mismatch');
  const bySense = new Map(), byTopic = new Map(), entry = id => { if (!bySense.has(id)) bySense.set(id, {sense_id: id, topic_synset: '', pertainyms: [], register: []}); return bySense.get(id); };
  for (const t of d.topics || []) { const topic = Object.freeze({...t, members: Object.freeze(t.members.map(m => Object.freeze({...m})))}); byTopic.set(t.synset, topic); for (const sid of t.sense_ids || []) entry(sid).topic_synset = t.synset; }
  for (const [sid, ts] of d.pertainyms || []) entry(sid).pertainyms = ts.map(x => Object.freeze({...x}));
  for (const [sid, tags] of d.register_senses || []) entry(sid).register = [...tags];
  for (const v of bySense.values()) Object.freeze(v);
  const registerBySynset = new Map(d.register_synsets || []), registerByLemma = new Map(d.register_lemmas || []);
  CACHE = Object.freeze({schema_version: '1.0', root: abs, asset_id: d.asset_id, file_sha256: fileSha, manifest_sha256: sha(manifestBytes), bank_sha256: d.bank_sha256, policy_sha256: d.policy_sha256,
    bySense, byTopic, registerBySynset, registerByLemma, register_targets: d.register_targets || {},
    stats: Object.freeze({...d.counts, topics_loaded: byTopic.size, denied_topics_loaded: [...byTopic.values()].filter(t => t.denied).length, senses_indexed: bySense.size})});
  CACHE_ROOT = abs; return CACHE;
}

                                                                                                                    
export function registerTagsNqr2(typed, {lemma = '', synset = '', sense = ''} = {}) {
  return [...new Set([...(lemma ? typed?.registerByLemma?.get(String(lemma)) || [] : []), ...(synset ? typed?.registerBySynset?.get(String(synset)) || [] : []), ...(sense ? typed?.bySense?.get(String(sense))?.register || [] : [])])].sort();
}
