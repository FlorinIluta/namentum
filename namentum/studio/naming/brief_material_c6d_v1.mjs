                                                                                                                   
                                                                                                                                         
                                                                                                                                    
                                                                                                                                       
  
                                                                                              
                                                                                                                                          
                                                                                                                                             
                                                                                                                                      
                                                                                                                                         
                                                                                                                                         
                                                                                                                                  
                                                                                                                                          
                                                                                                                                        
                                                                                                                                      
                                                                                                                                         
                                                                                                                                    
                                                                               
                                                                                                                                      
                                                                                                                                        
                                                                                                                                        
                                                                                                                                          
                                                                                                                                                                                       
                                                                                                                      
                                                                                                                                
                                                                                                                                      
                                                                                           
                                                                                                                                         
                                                                                                                                       
                                                                                                                                         
                                                
                                                                                                                                        
                                                                                                                                         
                                                                                                                
export const BRIEF_MATERIAL_C6D_POLICY = Object.freeze({
  id: 'NIME_C6D_BRIEF_MATERIAL_V1',
  short_title_revision: 'STUDIO_SHORT_TITLE_WORD_V1_20261120',
                                                                                                                                 
                                                                                                            
  relational_verbs: Object.freeze(['help', 'enable', 'allow', 'let', 'get', 'take', 'make', 'give', 'have', 'do', 'keep', 'put', 'set', 'turn', 'tell', 'show', 'bring', 'go', 'come', 'run', 'hold', 'become', 'use', 'need', 'want', 'try', 'start',
    'own', 'base', 'lead', 'operate', 'manage', 'found', 'locate', 'power', 'drive', 'back', 'fund', 'focus', 'centre', 'center', 'source', 'staff']),
                                                                           
  irregular_participles: Object.freeze({made: 'make', run: 'run', led: 'lead', kept: 'keep', held: 'hold', given: 'give', taken: 'take', done: 'do', got: 'get', gotten: 'get', brought: 'bring', shown: 'show', set: 'set', put: 'put', let: 'let', come: 'come', become: 'become', driven: 'drive', gone: 'go'}),
  unattested: Object.freeze({min: 3, max: 14, roles: Object.freeze(['domain', 'category', 'object', 'activity', 'modifier', 'qualifier', 'multiword']), typo_min_word: 6}),
  family_relations: Object.freeze(['family']),
});

const sk = x => String(x || '').toLowerCase().replace(/[^a-z]+/g, '');

                                                                                       
export function relationalParticipleV1(w, P = BRIEF_MATERIAL_C6D_POLICY) {
  const s = sk(w); if (!s) return '';
  if (P.irregular_participles[s] && P.relational_verbs.includes(P.irregular_participles[s])) return P.irregular_participles[s];
  for (const v of [s.replace(/ed$/, ''), s.replace(/d$/, ''), s.replace(/([^aeiou])\1ed$/, '$1'), s.replace(/ied$/, 'y')]) if (v !== s && P.relational_verbs.includes(v)) return v;
  return '';
}

                                                                                                                      
export function hyphenModifiersV1(raw) {
  const out = [], re = /([A-Za-z]+)-([A-Za-z]+)(?=\s+[A-Za-z])/g; let m;
  while ((m = re.exec(String(raw || '')))) out.push({first: m[1].toLowerCase(), second: m[2].toLowerCase()});
  return out;
}

export function briefMaterialC6DV1({intent, field, anchors = [], lexfileOfSense = () => '', synsetOfSense = () => '', hasNounReading = () => true, isWord = () => true, isProperOnly = () => false, nearCommonWord = () => '', ideaKeys = null, policy = BRIEF_MATERIAL_C6D_POLICY}) {
  const P = policy, spans = intent?.spans || [], drops = [], adds = [], notes = [];
  const ideas = ideaKeys || new Set((intent?.explicit_concepts || []).flatMap(x => typeof x === 'string' ? [x] : [x?.display, ...(x?.tokens || [])]).map(sk).filter(Boolean));
  const anchorBySpan = new Map(anchors.map(a => [a.span_id, a]));
  let concepts = [...field.concepts], material = [...field.material], literal_parts = [...(field.literal_parts || [])];

                                                                                
  const decisionBySpan = new Map((intent?.sense_decisions || []).map(d => [d.span_id, d]));
                                                                                                                
  const rejectedOf = c => { const ids = new Set(); for (const sid of c.span_ids || []) for (const r of decisionBySpan.get(sid)?.rejected_reasons || []) if (/^role_pos_incompatible/.test(String(r.reason || ''))) { const y = synsetOfSense(r.sense_id); if (y) ids.add(y); } return ids; };
  const keptOf = c => (c.span_ids || []).flatMap(sid => decisionBySpan.get(sid)?.selected_ids || []);
  const withdrawn = new Set();
  concepts = concepts.map(c => {
    if (c.idea) return c;
    const rej = rejectedOf(c), ids = c.synsets || [];
    if (!ids.length || !rej.size || !ids.every(id => rej.has(id))) return c;
    withdrawn.add(c.key);
    const kept = keptOf(c).find(id => lexfileOfSense(id)), lexfile = kept ? lexfileOfSense(kept) : '';
    notes.push({term: c.key, rule: 'R7_rejected_reading_withdrawn', reading: c.reading, lexfile_was: c.lexfile, lexfile});
    return {...c, lexfile, reading: 'c6d_rejected_reading_withdrawn', synsets: [], sense_ids: []};
  });
  material = material.filter(m => { if (withdrawn.has(sk(m.from)) && !ideas.has(sk(m.term))) { drops.push({term: m.term, rule: 'R7_rejected_sense_relation', from: m.from}); return false; } return true; });

                                                                                                                   
  const raw = intent?.raw_input, hy = hyphenModifiersV1(typeof raw === 'string' ? raw : raw?.brief ?? '');
  const participleKeys = new Set();
  for (const {first, second} of hy) { const v = relationalParticipleV1(second, P); if (v && !ideas.has(second) && !ideas.has(v)) { participleKeys.add(second); participleKeys.add(v); notes.push({term: second, rule: 'R8_hyphen_relational_participle', of: `${first}-${second}`, verb: v}); } }
  concepts = concepts.filter(c => { if (participleKeys.has(c.key)) { drops.push({term: c.key, rule: 'R8_relational_participle'}); return false; } return true; });
  material = material.filter(m => { if (participleKeys.has(sk(m.from))) { drops.push({term: m.term, rule: 'R8_relational_participle_relation', from: m.from}); return false; } return true; });
  literal_parts = literal_parts.filter(x => { const t = sk(x.term); if (ideas.has(t)) return true;
    const v = relationalParticipleV1(t, P); if (v && sk(x.of).endsWith(t)) { drops.push({term: x.term, rule: 'R8_relational_participle_part', of: x.of}); return false; }
    if (P.relational_verbs.includes(t) || !hasNounReading(t)) { drops.push({term: x.term, rule: 'R8b_part_names_nothing', of: x.of}); return false; } return true; });
                                                                                    
  const qualifiedHeads = new Set(); { const r = typeof raw === 'string' ? raw : raw?.brief ?? '', re = /[A-Za-z]+-[A-Za-z]+\s+([A-Za-z]+)/g; let m; while ((m = re.exec(r))) qualifiedHeads.add(sk(m[1]).replace(/s$/, '')); }
  material = material.filter(m => { const f = sk(m.from); if ((qualifiedHeads.has(f) || qualifiedHeads.has(f.replace(/s$/, ''))) && ['kind', 'whole'].includes(m.relation) && !ideas.has(sk(m.term))) { drops.push({term: m.term, rule: 'R4b_qualified_head_sibling', from: m.from}); return false; } return true; });

                                                                  
  const have = new Set(concepts.map(c => c.key)), lower = s => /^[a-z]+$/.test(s);
  spans.forEach((s, i) => {
    const a = anchorBySpan.get(s.id), surf = String(s.surface || ''), key = sk(surf), role = a?.role && a.role !== 'unassigned' ? a.role : s.role;
    if (!key || have.has(key) || (a?.key && sk(a.key))) return;                                    
    if ((s.lemma_candidates || []).some(c => c.attested)) return;
    if (!/^[A-Za-z]+$/.test(surf) || key.length < P.unattested.min || key.length > P.unattested.max) return;
    if (!P.unattested.roles.includes(role)) return;
    if (participleKeys.has(key)) return;
    const titleWords = String(typeof raw === 'string' ? raw : raw?.brief || '').trim().split(/\s+/);
    const shortTitledInput = titleWords.length >= 2 && titleWords.length <= 5 && titleWords.every(w => /^[A-Z][a-z]+$/.test(w)) && /^[A-Z][a-z]+$/.test(surf);
    const capitalised = /^[A-Z]/.test(surf), sentenceStart = i === 0 || /[.!?]\s*$/.test(String(spans[i - 1]?.surface || ''));
    if ((capitalised && !sentenceStart && !shortTitledInput) || /[A-Z]/.test(surf.slice(1))) { notes.push({term: key, rule: 'R9_not_admitted_proper_name'}); return; }
    if (isProperOnly(key)) { notes.push({term: key, rule: 'R9_not_admitted_proper_name'}); return; }
    if (isWord(key)) return;                                                     
    const typo = key.length >= P.unattested.typo_min_word ? nearCommonWord(key) : '';
    if (typo && !shortTitledInput) { notes.push({term: key, rule: 'R9_not_admitted_possible_typo', of: typo}); return; }
    if (!lower(key)) return;
    if(shortTitledInput)notes.push({term:key,rule:'STUDIO_SHORT_TITLE_WORD_V1',meaning:'user text only; no lexical meaning inferred'});
    adds.push({key, surface: surf, span_ids: [s.id], role, state: 'UNATTESTED', synsets: [], sense_ids: [], reading: 'c6d_as_written', admission: 'c6d_unattested_user_word', lexfile: '', unattested: true});
    have.add(key);
  });
  concepts = [...concepts, ...adds];

                                                                                   
  const r9Spans = new Set(adds.flatMap(c => c.span_ids));
  const unsupported = new Set(concepts.filter(c => c.reading === 'preferred_of_ambiguous' && (c.span_ids || []).some(sid => { const i = spans.findIndex(s => s.id === sid); return i > 0 && r9Spans.has(spans[i - 1].id); })).map(c => c.key));
  material = material.filter(m => { if (unsupported.has(sk(m.from)) && !P.family_relations.includes(m.relation) && !ideas.has(sk(m.term))) { drops.push({term: m.term, rule: 'R10_reading_without_context', from: m.from}); return false; } return true; });

  return {field: {...field, concepts, material, literal_parts}, drops, adds: adds.map(c => ({key: c.key, role: c.role, admission: c.admission})), notes, policy: P.id};
}
