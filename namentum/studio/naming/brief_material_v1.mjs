                                                                                                                                        
                                                                                                                                    
                                                                                                                                          
                       
  
                                                   
                                                                                                                                             
                                                                                                                                           
                                                                                                                                    
                                                                                                 
                                                                                                                                    
                                  
                                                                                                                                       
                                                                                          
                                                                                                                            
                                                                                                             
                                                                                                                                        
                                                                                                                                            
                                             
export const BRIEF_MATERIAL_POLICY = Object.freeze({
  id: 'NIME_C61_BRIEF_MATERIAL_V1',
                                                                                                                               
  support_verbs: Object.freeze(['help', 'enable', 'allow', 'let', 'get', 'take', 'make', 'give', 'have', 'do', 'keep', 'put', 'set', 'turn', 'tell', 'show', 'bring', 'go', 'come', 'run', 'hold', 'become', 'use', 'need', 'want', 'try', 'start']),
  person_lexfiles: Object.freeze(['noun.person', 'noun.group']),
  negative_sentiment_risk: .5,
});

export function briefMaterialV1({intent, field, anchors = [], roles = null, lemmaLexfiles = () => [], vocab, sentiment, isWord = () => true}) {
  const P = BRIEF_MATERIAL_POLICY, sk = x => String(x || '').toLowerCase().replace(/[^a-z]+/g, ''), spans = intent?.spans || [], drops = [], adds = [];
  const lemmaOf = s => sk((s.lemma_candidates || []).find(c => c.attested)?.normalized || s.surface);
  const negative = w => { const c = vocab?.classes?.[sk(w)]; return !!(c && c[1]) || Number(sentiment?.byTerm?.get?.(sk(w))?.risk || 0) >= P.negative_sentiment_risk; };
  const ideaKeys = new Set((intent?.explicit_concepts || []).flatMap(x => typeof x === 'string' ? [x] : [x?.display, ...(x?.tokens || [])]).map(sk).filter(Boolean));
  const anchorBySpan = new Map(anchors.map(a => [a.span_id, a]));
  const remove = new Map();
       
  for (const s of spans) { const a = anchorBySpan.get(s.id), key = a?.key || lemmaOf(s), surf = sk(s.surface); if (!key || ideaKeys.has(key)) continue;
    const role = a?.role || s.role; if (role !== 'activity' && role !== 'category') continue; if (/ing$/.test(surf)) continue;
    if (P.support_verbs.includes(key)) remove.set(key, 'R1_support_verb'); }
                                                                                                                                    
  const audienceKeys = new Set(roles?.audience_keys || []);
  for (let i = 0; i < spans.length; i++) { const s = spans[i], a = anchorBySpan.get(s.id), key = a?.key || lemmaOf(s); if (!key || ideaKeys.has(key)) continue;
    if ((a?.role || s.role) !== 'modifier' && !(a?.role === 'modifier')) { if (!(audienceKeys.has(key) && (roles?.audience || []).some(x => x.kind === 'modifier' && x.keys?.includes(key)))) continue; }
    const next = spans.slice(i + 1).find(x => anchorBySpan.get(x.id)?.role !== 'unassigned' && sk(x.surface));
    const nextRole = next ? (anchorBySpan.get(next.id)?.role || next.role) : '';
    if (['customer', 'audience'].includes(nextRole) || (roles?.audience || []).some(x => x.kind === 'modifier' && x.keys?.includes(key))) remove.set(key, 'R2_audience_modifier'); }
                                     
  const have = new Set(field.concepts.map(c => c.key));
  for (const s of spans) { const a = anchorBySpan.get(s.id); if (!a || !['customer', 'audience'].includes(a.role)) continue; const key = lemmaOf(s); if (!key || have.has(key) || remove.has(key) || !isWord(key)) continue;
    const lex = lemmaLexfiles(key).filter(x => x.startsWith('noun.')); if (!lex.length || lex.some(x => P.person_lexfiles.includes(x))) continue;
    adds.push({key, lexfile: lex[0], role: 'domain', admission: 'c61_business_type_customer'}); have.add(key); }
                                                                        
  const mweHeads = new Set(spans.filter(s => /\s/.test(String(s.surface || ''))).map(s => sk(String(s.surface).trim().split(/\s+/).at(-1))));
          
  const concepts = [...field.concepts.filter(c => { const why = remove.get(c.key); if (why) drops.push({term: c.key, rule: why}); return !why; }), ...adds];
  const material = field.material.filter(m => { const from = sk(m.from);
    if (remove.has(from)) { drops.push({term: m.term, rule: `${remove.get(from)}_relation`, from}); return false; }
    if (m.relation === 'kind' && mweHeads.has(from)) { drops.push({term: m.term, rule: 'R4_sibling_kind', from}); return false; }
    if (negative(m.term) && !ideaKeys.has(sk(m.term))) { drops.push({term: m.term, rule: 'R5_negative_relation', from}); return false; }
    return true; });
  const literal_parts = (field.literal_parts || []).filter(x => !remove.has(sk(x.of)));
  return {field: {...field, concepts, material, literal_parts}, drops, adds, policy: P.id};
}

                                                                                                                            
export function negativeWholeMeaningV1(sources, {vocab, sentiment, ideaKeys = new Set()}) {
  const sk = x => String(x || '').toLowerCase().replace(/[^a-z]+/g, '');
  const meaning = sources.filter(s => ['L', 'R'].includes(s.kind) && !s.idea && !ideaKeys.has(sk(s.term)));
  if (!meaning.length || meaning.length < sources.filter(s => s.kind !== 'F' && s.kind !== 'D').length) return false;
  return meaning.every(s => { const c = vocab?.classes?.[sk(s.term)]; return !!(c && c[1]) || Number(sentiment?.byTerm?.get?.(sk(s.term))?.risk || 0) >= BRIEF_MATERIAL_POLICY.negative_sentiment_risk; });
}
