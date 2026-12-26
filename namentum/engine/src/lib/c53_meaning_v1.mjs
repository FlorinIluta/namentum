                                                                                                                                        
                                                                                                                                      
                                                                                                                       
                                                                                                                                       
                                                                                                                                       
                                                                                                                                      
                                                                                                                                          
                                                                                                                                         
                                                     
                                                                                                                                           
                                                                                                                                      
                                                                                                                                          
                                                                                                                                       
                                                                                                                                      
                                                                                                                                        
                                                                                                                                 
                                                                                                                                        
                                                                                                                                         
                                                                                                                                       
                                                                                                                                       
                                                                                                                  
                                                                                                                                      
                                                                                                                                    
                                                                                                                                  
                                                                                                                      
                                                                                                                                     
                                                                                                                           
                                       

export const C53_MEANING_POLICY = Object.freeze({
  id: 'C53_MEANING_V1', switch: 'cfg.c53_components',
  components: Object.freeze(['word_class', 'sub_senses', 'compound_parts', 'part_labels']),
                                                                                   
  list_gap: '^\\s*(,|;|,?\\s*(and|or|&))\\s*$',
});

const K = x => String(x || '').toLowerCase().replace(/[^a-z]/g, '');
const RE_LIST = new RegExp(C53_MEANING_POLICY.list_gap, 'i');
export function c53ConfigureV1(sw = {}) { return Object.fromEntries(C53_MEANING_POLICY.components.map(k => [k, sw?.[k] === true])); }

const posOf = s => (s?.pos === 's' ? 'a' : s?.pos);
                                                                                                            
export function c53NominalWordV1(senses = []) { const p = senses.filter(s => !s.capitalised).map(posOf); return p.includes('n') && !p.includes('a'); }

                                                                                                                                         
                                                                                                                                   
                                                                                                                                    
export function c53NominalContextV1(span, {spans = [], text = '', sensesOf = () => [], contentSpan = () => true} = {}) {
  const same = spans.filter(s => s.field === span.field && s.field_index === span.field_index && s.span_type !== 'phrase').sort((x, y) => x.start - y.start);
  const i = same.findIndex(s => s.id === span.id); if (i < 0 || typeof text !== 'string') return {nominal: false, cue: '', neighbour: ''};
  const prev = same[i - 1], next = same[i + 1], gap = (a, b) => text.slice(a.end, b.start);
  const nominal = s => s && s.clause_id === span.clause_id && s.role !== 'activity' && contentSpan(s) && c53NominalWordV1(sensesOf(K(s.surface)));
  if (prev && /^\s+$/.test(gap(prev, span)) && nominal(prev)) return {nominal: true, cue: 'after_noun', neighbour: K(prev.surface)};
  const listed = [prev && RE_LIST.test(gap(prev, span)) ? prev : null, next && RE_LIST.test(gap(span, next)) ? next : null].filter(Boolean);
  if (listed.length && listed.every(nominal)) return {nominal: true, cue: 'noun_list', neighbour: listed.map(s => K(s.surface)).join('|')};
  return {nominal: false, cue: '', neighbour: ''};
}

                                                                                                                                          
                                                              
export function c53ScopedRelationV1(rel, fromSynset, toSynset) {
  const from = String(fromSynset || ''), to = String(toSynset || '');
  if (rel === 'similar' && /-a$/.test(from) && /-s$/.test(to)) return 'sub_sense';
  if (rel === 'also' && /-[as]$/.test(from) && /-[as]$/.test(to)) return 'see_also';
  return '';
}
export const c53IsSubSenseV1 = (rel, fromSynset, toSynset) => c53ScopedRelationV1(rel, fromSynset, toSynset) === 'sub_sense';
                                                                                                                                         
                                                                                                                                  
export function c53SubSenseSupportV1({members = [], derived = [], contextKeys = new Set(), headMembers = [], definition = ''} = {}) {
  for (const w of [...members, ...derived].map(K)) if (w && contextKeys.has(w)) return `context:${w}`;
  const words = new Set(String(definition || '').toLowerCase().split(/[^a-z]+/).filter(Boolean));
  for (const h of headMembers) { const w = String(h || '').toLowerCase(); if (/^[a-z]{3,}$/.test(w) && words.has(w)) return `restates_head:${w}`; }
  return '';
}

                                                                                                                                   
                                                                                              
export function c53StressedCompoundV1(pronsWord = [], pronsA = [], pronsB = []) {
  const bare = p => p.map(x => x.replace(/\d/g, '')).join(' '), stressed = seg => seg.some(x => /[12]$/.test(x));
  for (const w of pronsWord || []) for (const a of pronsA || []) for (const b of pronsB || []) {
    if (bare(w) !== bare([...a, ...b])) continue;
    if (stressed(w.slice(0, a.length)) && stressed(w.slice(a.length))) return true;
  }
  return false;
}

                                    
export const c53LiteralLabelV1 = x => x?.of ? `part of your word “${x.of}”` : x?.idea ? 'your Idea' : 'your word';
