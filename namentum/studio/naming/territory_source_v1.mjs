                                                                                                                                                    
  
                                                                                                                                        
                                                                                                                                     
                                                                                                               
  
             
                                                                                                                                   
                                                                                                                                
import crypto from 'node:crypto';
import fs from 'node:fs';
import {FAST_POLICY as T1_POLICY} from './fast_policy_v1.mjs';

export const sha256 = x => crypto.createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex');
export const W = x => String(x || '').toLowerCase().replace(/[^a-z]/g, '');

export function fillPromptV1(template, input) { return String(template).replace('{INPUT}', String(input)); }

                                                                                              
export function textTokensV1(text) {
  const out = new Set();
  for (const t of String(text || '').toLowerCase().split(/[^a-z]+/)) if (t.length >= 3) { out.add(t); if (t.endsWith('s') && t.length > 4) out.add(t.slice(0, -1)); }
  return out;
}
const prefixMatch = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && a.slice(0, 4) === b.slice(0, 4));

                                                                                                                                
export function packetFromReplyV1({input, reply, provider}) {
  const text = String(reply || '').trim(), m = text.match(/\{[\s\S]*\}/); if (!m) throw new Error('reply holds no JSON object');
  const j = JSON.parse(m[0]); if (!Array.isArray(j.territories) || !j.territories.length) throw new Error('reply holds no territories');
  const territories = j.territories.map((t, i) => ({
    id: `T${i + 1}`, label: String(t.label || '').slice(0, 60), anchor: String(t.anchor || ''), idea: String(t.idea || '').slice(0, 400),
    kind: String(t.kind || ''), words: (Array.isArray(t.words) ? t.words : []).map(w => String(w)).slice(0, 8),
  }));
  const body = {schema: T1_POLICY.packet_schema, provider: {kind: 'llm', id: String(provider?.id || ''), model: String(provider?.model || ''), prompt_id: String(provider?.prompt_id || ''), prompt_sha256: String(provider?.prompt_sha256 || ''), call: String(provider?.call || '')},
    input: {text: String(input), sha256: sha256(String(input))}, raw_reply_sha256: sha256(text), territories};
  return {...body, packet_sha256: sha256(JSON.stringify(body))};
}

                                                                                                                                   
export function localPacketV1({input, userWords, assetPath}) {
  const raw = fs.readFileSync(assetPath, 'utf8'), asset = JSON.parse(raw), words = new Set([...userWords].map(W).filter(Boolean)), territories = [];
  for (const f of asset.functions || []) {
                                                                                                                                                   
    const hit = (f.activators || []).filter(a => [...words].some(w => { const x = W(a); return x === w || x + 's' === w || x === w + 's' || (w.endsWith('ies') && x === w.slice(0, -3) + 'y'); }));
    if (!hit.length) continue;
    territories.push({id: `L-${f.id}`, label: String(f.image || f.id), anchor: hit.join(' '), idea: `activated by your word(s): ${hit.join(', ')}`, kind: 'imagery', words: (f.donors || []).map(d => d.lemma)});
  }
  const body = {schema: T1_POLICY.packet_schema, provider: {kind: 'local', id: 'local:c57_imagery_v1', model: 'none (deterministic)', prompt_id: '', prompt_sha256: '', asset_sha256: sha256(raw)},
    input: {text: String(input), sha256: sha256(String(input))}, raw_reply_sha256: '', territories};
  return {...body, packet_sha256: sha256(JSON.stringify(body))};
}

                                                                                     
export function verifyPacketV1(p) {
  if (!p || p.schema !== T1_POLICY.packet_schema) return 'unknown_schema';
  const {packet_sha256, ...body} = p; return sha256(JSON.stringify(body)) === packet_sha256 ? '' : 'packet_hash_mismatch';
}

                                                                                                                                    
export function historyIndexV1(history = null) {
  const idx = new Map();
  for (const e of history?.entries || []) for (const w of new Set((e.words || []).map(W))) { if (!idx.has(w)) idx.set(w, new Set()); idx.get(w).add(e.input_sha256); }
  return idx;
}
export function wordGenericityV1(idx, word, inputSha) { const s = idx.get(W(word)); if (!s) return 0; const n = [...s].filter(x => x !== inputSha).length; return Math.min(1, n / T1_POLICY.territories.genericity.saturate); }

                                                                                                                                    
export function admitTerritoriesV1(packet, admitWord) {
  return packet.territories.map(t => {
    const seen = new Set(), words = [];
    for (const raw of t.words) {
      const w = W(raw); if (!w || seen.has(w)) { words.push({raw, term: w, ok: false, reason: w ? 'duplicate_in_territory' : 'empty'}); continue; } seen.add(w);
      words.push({raw, term: w, ...admitWord(w)});
    }
    return {...t, words, admitted: words.filter(x => x.ok).map(x => x.term)};
  });
}

                                                                                                                           
export function selectTerritoriesV1(territories, {input, userWords = [], historyIdx = new Map(), inputSha = '', want = T1_POLICY.territories.want} = {}) {
  const P = T1_POLICY.territories, inTok = new Set([...textTokensV1(input), ...[...userWords].map(W)]);
  const scored = territories.map((t, order) => {
    if (t.admitted.length < P.min_words) return {t, order, eligible: false, reason: `too_few_words:${t.admitted.length}`};
    const anchorTok = [...textTokensV1(t.anchor)];
    const relevance = !t.anchor ? P.relevance.unknown : anchorTok.some(a => [...inTok].some(b => prefixMatch(a, b))) ? P.relevance.anchored : P.relevance.unanchored;
    const gen = t.admitted.reduce((s, w) => s + wordGenericityV1(historyIdx, w, inputSha), 0) / t.admitted.length;
    const base = relevance + .5 * t.admitted.length / 6 - P.genericity.weight * gen;
    return {t, order, eligible: true, relevance, genericity: +gen.toFixed(4), base: +base.toFixed(4)};
  });
  const chosen = [], pool = scored.filter(x => x.eligible);
  while (chosen.length < want && pool.length) {
    let best = null;
    for (const x of pool) {
      let pen = 0; const stems = new Set(x.t.admitted.map(w => w.slice(0, 4)));
      for (const c of chosen) { const shared = c.t.admitted.filter(w => stems.has(w.slice(0, 4))).length; pen += P.diversity.shared_word * shared; if (x.t.kind && x.t.kind === c.t.kind) pen += P.diversity.same_kind; }
      const s = x.base - pen; if (!best || s > best.s + 1e-9 || (Math.abs(s - best.s) <= 1e-9 && x.order < best.x.order)) best = {x, s};
    }
    chosen.push({...best.x, final: +best.s.toFixed(4)}); pool.splice(pool.indexOf(best.x), 1);
  }
                                                                                                                              
  const used = new Set();
  for (const c of chosen) { c.words_used = c.t.admitted.filter(w => !used.has(w)); for (const w of c.words_used) used.add(w); }
  return {chosen, considered: scored.map(x => ({id: x.t.id, label: x.t.label, eligible: x.eligible, reason: x.reason || '', relevance: x.relevance, genericity: x.genericity, base: x.base, admitted: x.t.admitted.length, chosen: chosen.some(c => c.t.id === x.t.id)}))};
}
