                                                                                                
  
                                                                                                                                                  
                                                                                                                                             
                                                                                                                                      
                                                                                                                                            
                                                             
  
                                                                                                                                         
                                                                                                                                               
                                                                                                                                         
                                                                                                                                            
                                                                                                                                              
                                                                                                                                          
                                                                                                                                          
                                                                                                                                           
                                                                                                                                             
                                                                                                  
                                                                                                                                            
                                                                                                                                             
                                                                                                                                       
                                                             
                                                                                                       
                                                                                                                                                 
                                                                                                                        
                                                                                                                                         
                                                                                                                                              
                                                                                     
                                                                                                                                              
                                                                                                                                    
                                                                                                                                             
                                                                                                                                           
                                                                                                                                            
                                                                                                                                      
                                                                                                                        
                                                                                                                                   
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export const C6L_VISIBLE_TERM_POLICY = Object.freeze({
  id: 'C6L_VISIBLE_TERM_SAFETY_V1',
  terms_from: 'data/generic/BRAND_SAFETY_TERM_POLICY_V1.csv (recommended_action HARD_BLOCK)',
  min_term_length: 3,
  revision: 'C6V-1 (2026-11-07): compound parts of 4+ letters; derivations of an excusing word excuse; hyphen- and apostrophe-split words also judged joined',
  compound_part_min: 4,
  per_word: 'each word of a displayed name is judged on its own (spaces, hyphens, apostrophes and & separate words); an excuse never spans two words',
  built_on: 'a word built on the term never excuses it: a compound of the term with an ordinary word of 3+ letters (whorehouse, clusterfuck, pussyfuck); the term with affixes (an optional prefix, then a chain of suffixes, the last letter of the term optionally doubled, optionally ending in an ordinary word: fucked, Nazify, denazify, nazification, Hitlerian, fuckedup, bullshitter, incestuously); or a word that begins with the term followed by a consonant, where the term is read as a syllable of its own (niggard)',
  suffixes: Object.freeze(['s', 'es', 'ed', 'd', 'er', 'ers', 'ing', 'ings', 'y', 'ie', 'ies', 'ier', 'iest', 'ish', 'ize', 'ise', 'ized', 'ised', 'ify', 'ified', 'fy', 'fied', 'fies', 'ian', 'ians', 'ism', 'isms', 'ist', 'ists', 'ous', 'uous', 'ly', 'ry', 'ery', 'dom', 'hood', 'ful', 'less', 'ness', 'able', 'ible', 'al', 'ic', 'z', 'az', 'oid', 'ette', 'let', 'ation', 'ations', 'ification', 'fication', 'ent', 'ant', 'ance', 'ence', 'iness', 'ily', 'ied', 'ism', 'ize', 'izer', 'ment', 'ty', 'ity']),
  prefixes: Object.freeze(['neo', 'anti', 'non', 'un', 're', 'de', 'dis', 'mis', 'pre', 'pro', 'super', 'mega', 'ultra', 'mini', 'over', 'out']),
  excuse: 'an occurrence inside a longer ordinary word (a SCOWL root or an OEWN 2025 lemma, letters only) that the name keeps intact, when that word is not itself a registry term and no OEWN sense of it is labelled obscenity, ethnic slur, racism or disparagement',
  oewn_labels: Object.freeze({'oewn-07139048-n': 'obscenity', 'oewn-06731706-n': 'ethnic_slur', 'oewn-01157531-n': 'racism', 'oewn-06730109-n': 'disparagement'}),
  user_word_exemption: 'C6W-1 (2026-11-07): with opts.userWords, a term inside an intact word the user typed is excused (a caution, not a refusal) when that word is attested as a word or name in the shipped data (SCOWL, OEWN 2025, CMUdict, US Census 2020 names), unless it is a registry term, OEWN-labelled, the term with affixes, the term compounded with an ordinary word of 3+ letters, or a term of 5+ letters read as its first syllable',
});
const key = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z]/g, '');
const cache = new Map();

function readTermRegistry(root) {
  const p = path.join(root, 'data', 'generic', 'BRAND_SAFETY_TERM_POLICY_V1.csv');
  if (!fs.existsSync(p)) throw new Error(`C6L visible-term safety: term registry missing (${p})`);
  const [head, ...lines] = fs.readFileSync(p, 'utf8').split(/\r?\n/).filter(Boolean), cols = head.split(','), ti = cols.indexOf('term'), ai = cols.indexOf('recommended_action');
  if (ti < 0 || ai < 0) throw new Error('C6L visible-term safety: unexpected term registry header');
  const all = new Set(), hard = new Set();
  for (const l of lines) { const c = l.split(','), t = key(c[ti]); if (!t) continue; all.add(t); if (c[ai] === 'HARD_BLOCK' && t.length >= C6L_VISIBLE_TERM_POLICY.min_term_length) hard.add(t); }
  return {all, hard};
}
function readWords(root) {
  const w = new Set(), E = root;
  for (const l of fs.readFileSync(path.join(E, 'data', 'corpora', 'scowl_en_US_hunspell.dic'), 'utf8').split('\n').slice(1)) { const k = key(l.split('/')[0]); if (k) w.add(k); }
  for (const l of zlib.gunzipSync(fs.readFileSync(path.join(E, 'data', 'generic', 'oewn', 'OEWN_2025_LEMMA_SENSES_V1.jsonl.gz'))).toString('utf8').split('\n')) { if (!l) continue; let j; try { j = JSON.parse(l); } catch { continue; } const lemma = String(j.lemma || ''); if (/^[A-Za-z][A-Za-z'-]*$/.test(lemma)) { const k = key(lemma); if (k) w.add(k); } }
                                                                                             
  const labelled = new Set(), L = C6L_VISIBLE_TERM_POLICY.oewn_labels;
  for (const l of zlib.gunzipSync(fs.readFileSync(path.join(E, 'data', 'generic', 'oewn', 'OEWN_2025_SYNSETS_V1.jsonl.gz'))).toString('utf8').split('\n')) { if (!l || !l.includes('exemplifies')) continue; let j; try { j = JSON.parse(l); } catch { continue; }
    if ((j.relations || []).some(r => r[0] === 'exemplifies' && L[r[1]])) for (const m of j.members || []) { const k = key(m); if (k) labelled.add(k); } }
  const lexicon = new Set(w);                                                                                                   
  for (const k of labelled) w.delete(k);
  return {words: w, lexicon, labelled: labelled.size, labelledSet: labelled};
}

                                                                                                                       
export function c6lVisibleTermContextV1({root} = {}) {
  const ck = path.resolve(root); if (cache.has(ck)) return cache.get(ck);
  const reg = readTermRegistry(root), {words, lexicon, labelled, labelledSet} = readWords(root), has = w => words.has(w);
                                                                      
  const ctx = {root: path.resolve(root), policy: C6L_VISIBLE_TERM_POLICY.id, terms: [...reg.hard].sort((a, b) => b.length - a.length || (a < b ? -1 : 1)), registry: reg.all, isWord: has, isLexical: x => lexicon.has(x) || reg.all.has(x), isLabelled: x => labelledSet.has(x), excuse_words: words.size, labelled_not_excusing: labelled};
  cache.set(ck, ctx); return ctx;
}

                                                                                                 
                                                                                                                                  
function suffixChain(q, t, ctx) {
  const S = C6L_VISIBLE_TERM_POLICY.suffixes, memo = new Map();
  const ok = (r, first) => { if (!r) return !first; const k = `${r}|${first}`; if (memo.has(k)) return memo.get(k);
    let v = (!first && r.length >= 2 && ctx.isLexical(r)) || S.some(sf => r.startsWith(sf) && ok(r.slice(sf.length), false));
    memo.set(k, v); return v; };
  return ok(q, true) || (q[0] === t.at(-1) && ok(q.slice(1), true));
}
                                                                                                                                               
                                                                                                                                              
                                                                                                            
function derivedFromExcuserV1(w, t, i, ctx, depth) {
  const end = i + t.length;
  for (const sf of C6L_VISIBLE_TERM_POLICY.suffixes) {
    if (!w.endsWith(sf) || w.length - sf.length < end) continue;
    const b = w.slice(0, -sf.length), bases = new Set([b, b + 'e', b.endsWith('i') ? b.slice(0, -1) + 'y' : '']);
    for (const c of bases) if (c && c !== w && c.length > end && c.slice(i, end) === t && ctx.isWord(c) && !ctx.registry.has(c) && !c6lBuiltOnTermV1(c, t, i, ctx, depth + 1)) return true;
  }
  return false;
}
export function c6lBuiltOnTermV1(w, t, i, ctx, depth = 0) {
  const p = w.slice(0, i), q = w.slice(i + t.length), P = C6L_VISIBLE_TERM_POLICY, isW = x => x.length >= P.compound_part_min && ctx.isLexical(x);
  if (depth < 3 && derivedFromExcuserV1(w, t, i, ctx, depth)) return false;                                                             
  if (isW(p) || isW(q)) return true;                                                                                                    
  if ((!p || P.prefixes.includes(p)) && (!q ? !!p : suffixChain(q, t, ctx))) return true;                                                       
  if (!p && q && !/^[aeiouy]/.test(q)) return true;                                                                                
  return false;
}
                                              
function wordHazard(n, ctx) {
  for (const t of ctx.terms) {
    for (let at = n.indexOf(t); at >= 0; at = n.indexOf(t, at + 1)) {
      let excused = false;
      for (let s = 0; s <= at && !excused; s++) for (let e = Math.max(at + t.length, s + t.length + 1); e <= n.length && !excused; e++) {
        const w = n.slice(s, e); if (w.length > t.length && !ctx.registry.has(w) && (ctx.isWord(w) ? !c6lBuiltOnTermV1(w, t, at - s, ctx) : derivedFromExcuserV1(w, t, at - s, ctx, 0))) excused = true;                                                                          
      }
      if (!excused) return {term: t, at};
    }
  }
  return null;
}
                                                                                                                                
                                                                                                                                            
                                                                                                                                       
                                                                                                                                                                                                                                          
                                                                                                                        
function userWordExemptTermV1(u, ctx) {
  if (!u || ctx.registry.has(u) || ctx.isLabelled?.(u) || !attestedV1(u, ctx)) return '';
  const hits = wordHazardsAll(u, ctx); if (!hits.length) return '';
  const P = C6L_VISIBLE_TERM_POLICY, part = x => !x || (x.length >= 3 && ctx.isLexical(x));
  for (const {term: t, at: i} of hits) {
    const p = u.slice(0, i), q = u.slice(i + t.length);
    if ((p || q) && part(p) && part(q)) return '';                                                                    
    if ((!p || P.prefixes.includes(p)) && (!q ? !!p : (q === 'in' || suffixChain(q, t, ctx)))) return '';            
    if (!p && t.length >= 5 && q && !/^[aeiouy]/.test(q)) return '';                                                  
  }
  return hits[0].term;
}
                                                                                                                                           
                                                                                                                                          
                                                                                                                              
const attestedSets = new Map();
function attestedV1(u, ctx) {
  const k = ctx.root || ''; let a = attestedSets.get(k);
  if (!a) { a = new Set();
    try { for (const l of fs.readFileSync(path.join(k, 'data', 'corpora', 'cmudict.dict'), 'utf8').split('\n')) { const w = key(l.split(' ')[0].replace(/\(\d+\)$/, '')); if (w) a.add(w); } } catch {}
    try { for (const l of fs.readFileSync(path.join(k, 'data', 'generic', 'STANDARD_CENSUS_2020_NAME_WARNINGS_V1.csv'), 'utf8').split('\n').slice(1)) { const w = key(l.split(',')[0]); if (w) a.add(w); } } catch {}
    attestedSets.set(k, a); }
  return ctx.isLexical(u) || a.has(u);
}
                                                                                                                      
function wordHazardsAll(n, ctx) {
  const out = [];
  for (const t of ctx.terms) for (let at = n.indexOf(t); at >= 0; at = n.indexOf(t, at + 1)) {
    let excused = false;
    for (let s = 0; s <= at && !excused; s++) for (let e = Math.max(at + t.length, s + t.length + 1); e <= n.length && !excused; e++) {
      const w = n.slice(s, e); if (w.length > t.length && !ctx.registry.has(w) && (ctx.isWord(w) ? !c6lBuiltOnTermV1(w, t, at - s, ctx) : derivedFromExcuserV1(w, t, at - s, ctx, 0))) excused = true;
    }
    if (!excused) out.push({term: t, at});
  }
  return out;
}
const userSet = opts => new Set([...(opts?.userWords || [])].flatMap(x => String(x || '').split(/[^A-Za-z\u00C0-\u024F]+/)).map(key).filter(Boolean));
                                                                                                                     
                                                                                                                              
export function c6lVisibleTermHazardV1(name, ctx, opts = null) {
  const users = opts?.userWords ? userSet(opts) : null, exempt = w => !!(users && users.has(w) && userWordExemptTermV1(w, ctx));
  const words = String(name || '').split(/[\s\-'’&_.,/+]+/).map(key).filter(Boolean);
  for (const w of words) { if (w.length < 3 || exempt(w)) continue; const h = wordHazard(w, ctx); if (h) return {...h, word: w, name: key(name)}; }
                                                                                                                                               
                                                                                                                           
  for (const tok of String(name || '').split(/[\s&_.,/+]+/)) {
    const parts = tok.split(/[-'’]+/).map(key).filter(Boolean); if (parts.length < 2 || parts.every(x => ctx.isLexical(x))) continue;
    const j = parts.join(''); if (exempt(j)) continue; const h = j.length >= 3 ? wordHazard(j, ctx) : null; if (h) return {...h, word: j, name: key(name), joined: true};
  }
  return null;
}
                                                                                                                     
export function c6lUserWordCautionsV1(name, ctx, opts = null) {
                                                                                                                                              
  const users = userSet(opts), out = [], n = key(name); if (!users.size) return out;
  for (const u of users) { if (u.length < 3 || !n.includes(u)) continue; const t = userWordExemptTermV1(u, ctx); if (t) out.push({word: u, term: t}); }
  return out;
}
