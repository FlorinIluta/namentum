                                                                                                                                   
                                                                                                                                  
                                                                                                                                     
                                                                                              
                                                                                                                                    
                                                                                                                                  
                                                                       
                                                                                                                                     
                                                                                                                                    
                                                                                             
                                                                                                                                        
                                                                                                            
                                                                                                                                        
                                                                                                                    
                                                                                                                                        
                                                                                                                                   
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import {nqr2SlotRoleV1} from './nqr2_supply_v1.mjs';

export const NQR31_PERSON_POLICY = Object.freeze({
  id: 'NQR31_PERSON_ANCHOR_V1', switch: 'cfg.nqr31_components.people', asset: 'data/generic/oewn/OEWN_2025_SYNSETS_V1.jsonl.gz (sha256 checked against OEWN_2025_GRAPH_V1.manifest.json outputs; fail closed)',
  argument_relations: Object.freeze(['category_audience', 'category_customer', 'activity_object', 'qualifier', 'activity_setting', 'category_purpose_activity', 'agent_activity']),
  customer_classes: Object.freeze({'oewn-10421528-n': 'participant', 'oewn-09649219-n': 'nonworker', 'oewn-09655462-n': 'unskilled_person', 'oewn-10078970-n': 'enrollee', 'oewn-10271476-n': 'learner', 'oewn-10615055-n': 'sick_person', 'oewn-10004189-n': 'customer', 'oewn-09635878-n': 'consumer', 'oewn-10004605-n': 'client', 'oewn-10543112-n': 'resident', 'oewn-09643248-n': 'inhabitant', 'oewn-10429497-n': 'payer', 'oewn-10408623-n': 'owner', 'oewn-10409097-n': 'owner', 'oewn-10761247-n': 'user', 'oewn-09869529-n': 'beneficiary', 'oewn-09651094-n': 'recipient', 'oewn-09636221-n': 'contestant'}),
  identity_classes: Object.freeze({'oewn-09651570-n': 'religious_person', 'oewn-09528285-n': 'spiritual_leader'}),
  demographic_classes: Object.freeze({'oewn-10255246-n': 'relative', 'oewn-09645219-n': 'juvenile', 'oewn-09628463-n': 'adult', 'oewn-09642198-n': 'female', 'oewn-09647338-n': 'male', 'oewn-10396222-n': 'oldster'}),
  provider_classes: Object.freeze(['oewn-09655706-n', 'oewn-10499838-n', 'oewn-10500168-n', 'oewn-09902168-n', 'oewn-09637345-n', 'oewn-09640897-n', 'oewn-10073616-n', 'oewn-10625393-n', 'oewn-10329563-n']),
  max_head_steps: 3,
});
const ARG = new Set(NQR31_PERSON_POLICY.argument_relations), PROVIDER = new Set(NQR31_PERSON_POLICY.provider_classes);

                                                 
export function nqr31BusinessNpPositionV1(frame, spanId) {
  const rels = frame?.relations || [], isCat = id => nqr2SlotRoleV1(frame, id) === 'category';
  const arg = rels.find(r => r.to_span === spanId && r.attachment !== 'ambiguous' && ARG.has(r.type)); if (arg) return {ok: false, reason: 'argument_of:' + arg.type};
  if (isCat(spanId)) return {ok: true, position: 'category_head', depth: 0};
  let cur = spanId;
  for (let depth = 1; depth <= NQR31_PERSON_POLICY.max_head_steps; depth++) {
    const up = rels.filter(r => (r.type === 'modifier_head' || r.type === 'compound_head') && r.to_span === cur && r.polarity === 'positive' && r.authority === 'nqr2_literal_structure'), uq = up.filter(r => r.attachment !== 'ambiguous');
    if (uq.length !== 1) return {ok: false, reason: up.length ? 'ambiguous_or_several_heads' : 'outside_category_np'};
    cur = uq[0].from_span; if (isCat(cur)) return {ok: true, position: 'category_np_modifier', depth};
  }
  return {ok: false, reason: 'outside_category_np'};
}

const CACHE = new Map();
                                                                                                                                       
export function nqr31NounHypernymsV1(root) {
  const k = String(root || ''); if (CACHE.has(k)) return CACHE.get(k);
  let m = null;
  try {
    const dir = path.join(k, 'data', 'generic', 'oewn'), man = JSON.parse(fs.readFileSync(path.join(dir, 'OEWN_2025_GRAPH_V1.manifest.json'), 'utf8')), buf = fs.readFileSync(path.join(dir, 'OEWN_2025_SYNSETS_V1.jsonl.gz'));
    if (crypto.createHash('sha256').update(buf).digest('hex') !== man.outputs?.['OEWN_2025_SYNSETS_V1.jsonl.gz']?.sha256) throw new Error('synset asset hash differs from the manifest');
    m = new Map(); for (const l of zlib.gunzipSync(buf).toString('utf8').split('\n')) if (l) { const r = JSON.parse(l); if (r.pos === 'n') m.set(r.id, (r.relations || []).filter(x => x[0] === 'hypernym').map(x => x[1])); }
  } catch { m = null; }
  CACHE.set(k, m); return m;
}
                                      
export function nqr31PersonClassV1(root, senses) {
  const H = nqr31NounHypernymsV1(root); if (!H) return {refuse: true, kind: 'unavailable', classes: ['synsets_unavailable'], basis: ''};
  const P = NQR31_PERSON_POLICY, cust = new Set(), demo = new Set(), idn = new Set(); let prov = false;
  for (const s of senses || []) {
    if (String(s.lexfile) !== 'noun.person') continue;
    const seen = new Set(), st = [String(s.synset_id || s.synset || '')];
    while (st.length) { const x = st.pop(); if (!x || seen.has(x)) continue; seen.add(x); for (const h of H.get(x) || []) st.push(h); }
    for (const x of seen) { if (P.customer_classes[x]) cust.add(P.customer_classes[x]); if (P.demographic_classes[x]) demo.add(P.demographic_classes[x]); if (PROVIDER.has(x)) prov = true; if (P.identity_classes[x]) idn.add(P.identity_classes[x]); }
  }
  if (idn.size) return {refuse: true, kind: 'identity', classes: [...idn].sort(), basis: ''};
  if (cust.size) return {refuse: true, kind: 'customer', classes: [...cust].sort(), basis: ''};
  if (demo.size && !prov) return {refuse: true, kind: 'demographic', classes: [...demo].sort(), basis: ''};
  return {refuse: false, kind: '', classes: [], basis: prov ? 'provider_class' : 'no_customer_class'};
}
                                                                              
export function nqr31PersonOnlyDecisionV1({root, frame, spanId, senses, properName = false}) {
                                                                                                                            
  if (properName) return {admit: false, reason: 'anchor_case_only_proper_name', rule: 'refused:proper_name'};
  const pos = nqr31BusinessNpPositionV1(frame, spanId);
  if (!pos.ok) return {admit: false, reason: 'person_only_word', rule: 'refused:position:' + pos.reason};
  const cls = nqr31PersonClassV1(root, senses);
  if (cls.refuse) return {admit: false, reason: cls.kind === 'identity' ? 'anchor_identity_religious_role' : 'person_only_word', rule: `refused:person_class:${cls.kind}:${cls.classes.join('|')}`};
  return {admit: true, reason: '', rule: `admitted:${pos.position}:${cls.basis}`};
}
