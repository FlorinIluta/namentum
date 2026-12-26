                                                                                                                 
  
                                                                                                                                         
                                                                                                                                  
                                                    
  
                                                                                           
                                                                                               
                                                                                                                                              
                                                                                                          
                                                                                                        
                                                                                                      
                                                                                                                                       
                                                                                  
                                                                                    

const q = t => `“${t}”`;
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const list = a => a.length <= 1 ? (a[0] || '') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;

                                                   
export function plainSourceV1(s = {}) {
  const t = String(s.term || '');
  switch (s.kind) {
    case 'L': return s.idea ? `your idea ${q(t)}` : s.of ? `${q(t)} (part of your word ${q(s.of)})` : `your word ${q(t)}`;
    case 'R': return s.from ? `${q(t)} (a dictionary association with ${q(s.from)}; it may use a different sense)` : `${q(t)} (a dictionary association; product relevance is uncertain)`;
    case 'I': return s.from ? `${q(t)} (an idea from your word ${q(s.from)})` : `${q(t)} (an idea from your brief)`;
    case 'D': return `${q(t)} (a naming word chosen for its sound)`;
    case 'F': return `${q(t)} (a common naming word)`;
    case 'E': return `the existing word ${q(t)}`;
    case 'G': return `the sound of ${q(t)}`;
    case 'S': return s.territory_label ? `${q(t)} (from the creative direction ${q(s.territory_label)})` : `${q(t)} (from a creative direction)`;
    default: return q(t);
  }
}
                                                                                            
export function plainSourceRoleV1(s = {}) {
  return {L: s.idea ? 'your idea' : s.of ? `part of your word “${s.of}”` : s.unattested ? 'your word (not in Namentum’s dictionaries)' : 'your word', R: s.from ? `dictionary association with “${s.from}”; product relevance is uncertain` : 'a related word',
    I: s.from ? `an idea from your word “${s.from}”` : 'an idea from your brief', D: 'a naming word chosen for its sound', F: 'a common naming word', E: 'an existing word chosen for its sound and imagery', G: 'sound pattern only, no meaning', S: s.territory_label ? `from the creative direction “${s.territory_label}”` : 'from a creative direction'}[s.kind] || String(s.label || '');
}

const OP_FROM_TEXT = [[/with a brand ending\.$/, 'brand_suffix'], [/, blended\.$/, 'blend_head_tail'], [/, overlapped\.$/, 'overlap_whole'], [/, joined\.$/, 'short_compound'], [/, paired\.$/, 'evocative_phrase']];
export function plainExplainV1(x = {}) {
  const src = Array.isArray(x.sources) ? x.sources : [], eng = String(x.explain || '');
  if (['own', 'outside', 'customer'].includes(x.mechanism) || x.check) return eng;
  if (x.mechanism === 'word') return 'An existing word, chosen for its sound and imagery. It says nothing about your product.';
  if (x.mechanism === 'wordplay') {
    const wp = x.wordplay || (() => { const m = /takes the place of “([^”]+)” in “([^”]+)”/.exec(eng); return m ? {swapped: m[1], host: m[2]} : null; })();
    const own = src.find(s => s.kind === 'L') || src[0];
    return wp && own ? `A play on ${q(wp.host)}: your word ${q(own.term)} replaces ${q(wp.swapped)}.` : eng;
  }
  if (x.mechanism === 'sound') {
    const g = src.filter(s => s.kind === 'G');
    if (g.length) return `Invented for its sound, borrowing the sound pattern of ${list(g.map(s => q(s.term)))}. It carries no meaning.`;
    if (x.sound_echo?.length) {
      const rel = new Map((x.sound_echo_related || []).map(r => [r.term, r.from || ''])), ideas = new Set(x.sound_echo_ideas || []), echo = [...new Set(x.sound_echo)];
      const own = echo.filter(t => !rel.has(t) && !ideas.has(t)), idea = echo.filter(t => ideas.has(t) && !rel.has(t)), related = echo.filter(t => rel.has(t)), parts = [];
      if (own.length) parts.push(`your word${own.length > 1 ? 's' : ''} ${list(own.map(q))}`);
      if (idea.length) parts.push(`your idea${idea.length > 1 ? 's' : ''} ${list(idea.map(q))}`);
      for (const t of related) parts.push(rel.get(t) ? `${q(t)} (related to your word ${q(rel.get(t))})` : q(t));
      return `Invented for its sound, echoing ${list(parts)}. It carries no meaning.`;
    }
                                                                                                   
    if (/using sounds from/.test(eng)) return eng.replace(/^Invented for its sound, using sounds from /, 'Invented for its sound, echoing ').replace(/ \(a dictionary relation of your word (“[^”]+”)\)/g, ' (related to your word $1)').replace(/, and from /g, ', and ').replace(/; no meaning carried\.$/, '. It carries no meaning.');
    return 'Invented for its sound. It carries no meaning.';
  }
  if (!src.length) return eng;
  const op = x.op || (OP_FROM_TEXT.find(([re]) => re.test(eng)) || [])[1] || '', P = src.map(plainSourceV1);
  const out = op === 'brand_suffix' && P.length === 1 ? `${P[0]}, with a brand ending.`
    : op === 'blend_head_tail' && P.length === 2 ? `A blend of ${P[0]} and ${P[1]}.`
    : op === 'overlap_whole' && P.length === 2 ? `${P[0]} and ${P[1]}, overlapped where they share letters.`
    : op === 'idea_word' && P.length === 1 ? `The word ${P[0]}.`
    : op === 'twist' && P.length === 1 ? `${P[0]}, with one small change of spelling.`
    : op === 'root_word' && P.length ? `Invented from ${list(P)}.`
    : (op === 'short_compound' || op === 'idea_pair') && P.length === 2 ? `${P[0]} joined with ${P[1]}.`
    : op === 'evocative_phrase' && P.length === 2 ? `${P[0]} paired with ${P[1]}.`
    : `Made from ${list(P)}.`;
  return cap(out);
}

                   
const SHORT = {domain_rdap: 'Domain', npm: 'npm', pypi: 'PyPI', uspto: 'US trademarks', euipo: 'EU trademarks', web: 'Web search'};
const TM = new Set(['uspto', 'euipo']), PKG = new Set(['npm', 'pypi']);
const unreach = f => f.network === 'unreachable';
export function sourceShortV1(f) { if (f.source === 'domain_rdap') { const m = /\.([a-z0-9-]+)$/i.exec(String(f.query || '')); return m ? `.${m[1].toLowerCase()}` : 'Domain'; } return SHORT[f.source] || f.source_label || f.source; }
                                                                                  
export function checkLinkV1(f) {
  const k = String(f.query || '');
  if (f.source === 'domain_rdap') return {href: `https://lookup.icann.org/en/lookup?name=${encodeURIComponent(k)}`, text: 'ICANN lookup'};
  if (f.source === 'npm') return {href: `https://www.npmjs.com/package/${encodeURIComponent(k)}`, text: 'npm'};
  if (f.source === 'pypi') return {href: `https://pypi.org/project/${encodeURIComponent(k)}/`, text: 'PyPI'};
                                                                                                                                         
                                                                                                                                        
  if (f.source === 'uspto') return {href: 'https://tmsearch.uspto.gov/', text: 'USPTO Trademark Search', query: `CM:"${k.toUpperCase()}" AND LD:true`};
  if (f.source === 'euipo') return {href: 'https://www.tmdn.org/tmview/', text: 'TMview (EU and national offices)', query: k};
  return null;
}
export function checkViewV1(f = {}) {
  const src = sourceShortV1(f), test = !!f.fixture, n = (f.totals?.similar ?? f.evidence?.length ?? 0), plus = f.totals?.complete === false ? '+' : '';
  let v;
  if (f.status === 'unsupported') v = TM.has(f.source) ? {cls: 'notchecked', label: 'Not searched', detail: `${f.source_label || src}: not connected in this installation, so nothing was searched. This says nothing about trademarks. You can search the office's free database yourself${f.source === 'uspto' ? ` with the query CM:"${String(f.query || '').toUpperCase()}" AND LD:true` : ''}.`}
    : {cls: 'notchecked', label: 'Not checked', detail: `${f.source_label || src}: not connected in this installation.`};
  else if (f.status === 'unknown' || f.status === 'retryable_error') v = {cls: 'incomplete', label: f.source === 'domain_rdap' ? 'Unknown' : unreach(f) ? 'Not reached' : 'Could not complete', detail: unreach(f) ? `This computer could not reach the ${f.source === 'domain_rdap' ? 'registry' : 'source'} (offline, or the network blocks it). Nothing is known; check again when online.` : f.status === 'retryable_error' ? 'The source was busy or failed for a moment. Nothing is known; check again later.' : 'The source answered in a way Namentum could not read. Nothing is known.'};
  else if (f.source === 'domain_rdap') v = f.status === 'found' ? {cls: 'registered', label: 'Taken', detail: `${f.query} is registered: the registry has a record for it. That says nothing about how it is used or about trademark rights.`}
    : {cls: 'norecord', label: 'Looks free', detail: `No registration record found for ${f.query} in the RDAP pre-check. Availability must be confirmed with a registrar: premium, reserved or blocked names exist.`};
  else if (PKG.has(f.source)) v = f.status === 'found' ? {cls: 'exists', label: 'Package exists', detail: `A ${src} package named “${f.query}” exists: a possible clash for a software product.`} : {cls: 'norecord', label: 'No package', detail: `No ${src} package with this exact name. Similar spellings are not covered.`};
  else if (TM.has(f.source)) v = f.status === 'found' ? {cls: 'match', label: `${n}${plus} similar record${n === 1 && !plus ? '' : 's'}`, detail: `${f.source_label || src}${f.snapshot || f.data_vintage ? `, searched in a local copy${f.coverage_end ? ` that ends ${f.coverage_end}` : ''} (not live)` : ''}: ${n}${plus} similar trademark record${n === 1 && !plus ? '' : 's'}. Their goods, services and current status decide whether any matters.`}
    : {cls: 'norecord', label: 'No similar record', detail: `${f.source_label || src}${f.snapshot || f.data_vintage ? `, searched in a local copy${f.coverage_end ? ` that ends ${f.coverage_end}` : ''} (not live)` : ''}: no similar record found. Not a clearance.`};
  else v = f.status === 'found' ? {cls: 'exists', label: 'Found', detail: f.limitations || ''} : {cls: 'norecord', label: 'Nothing found', detail: f.limitations || ''};
  return {...v, source: f.source, short: src, query: f.query || '', checked_at: f.checked_at || '', test_data: test, link: checkLinkV1(f), ...(test ? {label: `${v.label} (test data)`} : {})};
}
                                                                                                                                         
                                                                
const RANK = {match: 6, exists: 5, registered: 5, incomplete: 4, norecord: 3, notchecked: 1};
export function checkGroupsV1(s) {
  if (!s?.findings?.length) return [];
  const views = s.findings.map(checkViewV1), groups = [];
  const base = v => v.label.replace(/ \(test data\)$/, '');
  for (const v of views.filter(v => v.source === 'domain_rdap')) groups.push({key: v.short, label: v.short, cls: v.cls, text: base(v).toLowerCase(), test_data: v.test_data});
  const g = (key, label, pick, fallback) => { const vs = views.filter(pick); if (!vs.length) return; const top = vs.slice().sort((a, b) => RANK[b.cls] - RANK[a.cls])[0];
    const text = top.cls === 'exists' && key === 'pkg' ? `exists on ${vs.filter(v => v.cls === 'exists').map(v => v.short).join(' and ')}` : top.cls === 'norecord' && key === 'pkg' ? 'none found' : top.cls === 'notchecked' && key === 'tm' ? 'not searched' : base(top).toLowerCase();
    groups.push({key, label, cls: top.cls, text: fallback ? fallback(top, text) : text, test_data: vs.some(v => v.test_data)}); };
  g('pkg', 'Packages', v => PKG.has(v.source));
  g('tm', 'Trademarks', v => TM.has(v.source));
  g('web', 'Web', v => v.source === 'web' && v.cls !== 'notchecked');                                                     
  return groups;
}
export function checkHeadlineV1(s) { return checkGroupsV1(s).map(x => `${x.label} ${x.text}`).join(' · '); }
                                                                                                                    
                                    
export function cautionText(w) {
  const [k, a, b] = String(w).split(':');
  return {person_name_match: 'also a person\u2019s name', close_to_proper_name: `close to the name \u201c${a}\u201d`, visible_term_in_your_word: `your word \u201c${b}\u201d contains the letters \u201c${a}\u201d`,
    own_safety_term: `shows the letters \u201c${a}\u201d, a term on Namentum\u2019s safety list`, own_contains_avoid: 'contains a word you asked to avoid', own_already_shown: 'Namentum also suggested this name',
    not_checked_by_nime: 'Namentum could not run all its checks on this name', not_screened_by_nime: 'Namentum could not run all its checks on this name', held_back_by_nime: 'held back by Namentum'}[k] || String(w).replace(/_/g, ' ');
}
