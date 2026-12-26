                                                                                                                                        
                                                                                                                           
                                                                                                                                        
                                                                                                                                       
                                                                                                                      
                                                                                
                                                                                                                                      
                                                                                                                                         
                                                                                                                                  
                                                                  
                                                                                                                                       
                                                                                                                                       
                                                                                
                                                                                                                               
                                               
export const C41_ROLES_POLICY = Object.freeze({
  id: 'C41_CONTEXT_ROLES_V1', switch: 'cfg.c41_components.roles',
  interpreter_roles: ['audience', 'beneficiary', 'customer'],
  frame_markers: ['for', 'serving', 'serves', 'helping', 'helps', 'supporting', 'supports', 'among'],
  head_lexfiles: {'18': 'noun.person', '14': 'noun.group'},
  head_rule: 'at least half of the head lemma\'s OEWN noun readings (sense keys of its lemma candidates) are noun.person or noun.group',
});

const K = x => String(x || '').toLowerCase().replace(/[^a-z]/g, '');
const DETERMINERS = new Set(['the', 'a', 'an', 'our', 'your', 'their', 'its', 'all', 'every', 'each', 'any', 'some', 'many', 'other', 'those', 'these', 'such']);
const COORD = new Set(['and', 'or', 'plus', 'nor']);
const singular = w => w.endsWith('ies') && w.length > 4 ? w.slice(0, -3) + 'y' : w.endsWith('s') && !w.endsWith('ss') && w.length > 3 ? w.slice(0, -1) : w;
                                                                      
const senseIds = s => (s.lemma_candidates || []).flatMap(c => c.sense_ids || []);
const nounLex = s => senseIds(s).map(id => /__1\.(\d\d)\./.exec(String(id))?.[1]).filter(Boolean);
const hasNoun = s => nounLex(s).length > 0;
const hasAdj = s => senseIds(s).some(id => /__(3|5)\./.test(String(id)));
                                                                                  
export function c41AudienceHeadV1(span) { const n = nounLex(span); if (!n.length) return ''; const hit = n.filter(x => C41_ROLES_POLICY.head_lexfiles[x]); return hit.length * 2 >= n.length ? C41_ROLES_POLICY.head_lexfiles[hit[0]] : ''; }
const keysOf = s => [...new Set([K(s.surface), singular(K(s.surface)), ...(s.lemma_candidates || []).map(c => K(c.normalized || c.lemma))].filter(x => x.length >= 2))];

                                                                                                                                                     
export function c41ContextRolesV1(intent = {}) {
  const spans = (intent.spans || []).filter(s => s.span_type !== 'phrase' && s.span_type !== 'lexical_phrase' && String(s.surface || '').trim()).sort((a, b) => Number(a.start) - Number(b.start));
  const out = new Map(), add = (s, kind, evidence) => { if (!out.has(s.id)) out.set(s.id, {span_id: s.id, surface: String(s.surface), keys: keysOf(s), kind, evidence}); };
  for (const s of spans) if (C41_ROLES_POLICY.interpreter_roles.includes(String(s.role || ''))) add(s, 'interpreter', `interpreter_role:${s.role}`);
  for (let i = 0; i < spans.length; i++) {
    const m = K(spans[i].surface); if (!C41_ROLES_POLICY.frame_markers.includes(m)) continue;
                                                                                                        
    let j = i + 1, mods = [];
    while (j < spans.length) {
      const s = spans[j], w = K(s.surface);
      if (DETERMINERS.has(w)) { j++; continue; }
      if (!hasNoun(s) && !hasAdj(s)) break;                                                             
      const next = spans[j + 1], nextContinues = next && !COORD.has(K(next.surface)) && !DETERMINERS.has(K(next.surface)) && hasNoun(next) && (hasAdj(s) || hasNoun(s));
      if (nextContinues) { mods.push(s); j++; continue; }                                                      
      if (!hasNoun(s)) break;
      const head = c41AudienceHeadV1(s);
      if (head) { add(s, 'head', `frame:${m}:${head}`); for (const x of mods) add(x, 'modifier', `frame:${m}:modifier_of:${K(s.surface)}`); }
      mods = []; j++;
      if (j < spans.length && COORD.has(K(spans[j].surface))) { j++; continue; }
      break;
    }
  }
  const audience = [...out.values()], aset = new Set(audience.map(a => a.span_id));
                                                                                                                                        
  const content = spans.filter(s => !aset.has(s.id) && senseIds(s).length > 0 && !DETERMINERS.has(K(s.surface)) && !COORD.has(K(s.surface)) && !C41_ROLES_POLICY.frame_markers.includes(K(s.surface)) && K(s.surface).length >= 3);
  const audienceKeys = [...new Set(audience.flatMap(a => a.keys))].sort(), coreKeys = [...new Set(content.flatMap(keysOf))].filter(k => !audienceKeys.includes(k)).sort();
  return {policy_id: C41_ROLES_POLICY.id, applies: audience.length > 0 && content.length > 0, audience, audience_keys: audienceKeys, core_keys: coreKeys};
}

                                                                                                                                      
                                                                                               
export function c41IsAudienceKeyV1(roles, key, {of = ''} = {}) {
  if (!roles?.applies) return false; const k = K(key), set = new Set(roles.audience_keys);
  if (set.has(k) || set.has(singular(k)) || (of && set.has(K(of)))) return true;
  if (k.length < 3) return false; const edge = w => w.length >= k.length + 2 && (w.startsWith(k) || w.endsWith(k));
  return roles.audience_keys.some(edge) && !roles.core_keys.some(w => w === k || edge(w));
}
