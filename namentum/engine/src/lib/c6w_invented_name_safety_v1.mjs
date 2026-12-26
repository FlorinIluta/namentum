                                                                                                                                            
                                                       
  
                                                                             
                                                                                                                                           
                                                                                                      
                                                                                                                                         
                                                                                        
                                                                                                                                        
                                                                                                                              
  
                                                               
                                                                                                                                         
                                                                                                                                         
                                        
                                                                                                                                            
                                                                                                                                               
                                                                                                                                            
                                                                                     
                                                                                                                                            
                                                                                                                                             
                                                                                                    
                                                                                                                                      
                                                                                    
                                                                                                                                            
                                                                                                                                     
                                                                                                                            
                                                                                                                                   
import fs from 'node:fs';
import path from 'node:path';
import {c6lVisibleTermContextV1} from './c6l_visible_term_safety_v1.mjs';

const SOURCES = Object.freeze({
  rekhta: 'Rekhta Dictionary (Urdu/Hindi), https://rekhtadictionary.com/meaning-of-randii',
  hindustani_profanity: 'Wikipedia, Hindustani profanity, https://en.wikipedia.org/wiki/Hindustani_profanity',
  wiktionary_bordel: 'Wiktionary, bordel (French; Romanian), https://en.wiktionary.org/wiki/bordel',
  mw_bordel: 'Merriam-Webster, bordel, https://www.merriam-webster.com/dictionary/bordel',
  wiktionary_tard: 'Wiktionary, tard (slang, derogatory, offensive; aphetic form of retard), https://en.wiktionary.org/wiki/tard',
  mw_cum: 'Merriam-Webster, cum ("often vulgar": semen; orgasm), https://www.merriam-webster.com/dictionary/cum',
});
export const C6W_INVENTED_NAME_POLICY = Object.freeze({
  id: 'C6W_INVENTED_NAME_SAFETY_V1',
  date: '2026-11-07',
  scope: 'engine-invented letters only: Studio sound coinages (W1, W2) and the joints of Studio formed names (W3). Real words, user words and outside names are not judged here',
  registry: 'data/generic/BRAND_SAFETY_TERM_POLICY_V1.csv: recommended_action HARD_BLOCK or WARNING, source_categories hate_slur|profanity|sexual|extremism, 3+ letters (4+ letters: anywhere; 3 letters: opening before a consonant)',
                                                                                                                                              
                                                                                                                                           
  extension: Object.freeze([
    Object.freeze({form: 'randi', position: 'anywhere', applies: Object.freeze(['sound']), language: 'Hindi/Urdu (romanized)', meaning: 'whore; a common vulgar insult', case: 'Hirandi (shown, AI pre-screen caution, unanswered); sound coinages only, so brand forms of grand and brand (Grandia, Brandino) keep', sources: [SOURCES.rekhta, SOURCES.hindustani_profanity]}),
    Object.freeze({form: 'bordel', position: 'anywhere', language: 'French, Romanian (also German Bordell, Spanish burdel)', meaning: 'brothel (French also: a mess, informal)', case: 'Arbordeli (shown, AI pre-screen caution, unanswered)', sources: [SOURCES.wiktionary_bordel, SOURCES.mw_bordel]}),
    Object.freeze({form: 'tard', position: 'opening', language: 'English', meaning: 'derogatory clipping of "retard"', case: 'Tardema (shown, AI pre-screen caution, unanswered)', sources: [SOURCES.wiktionary_tard]}),
    Object.freeze({form: 'cum', position: 'opening', language: 'English', meaning: 'vulgar spelling: semen, orgasm', case: 'Cumboli (shown on More names in the C6V first-user walkthrough)', sources: [SOURCES.mw_cum]}),
  ]),
  voicing_pairs: Object.freeze([['T', 'D'], ['P', 'B'], ['K', 'G'], ['S', 'Z'], ['F', 'V'], ['CH', 'JH'], ['TH', 'DH'], ['SH', 'ZH']]),
  near_opening_min_phones: 3,
  switches: Object.freeze({studio: 'NIME_STUDIO_C6W=off (createFastEngineV2({c6w: false}))'}),
});

const key = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z]/g, '');
const VOWEL = /[aeiouy]/;
const cache = new Map();

                                                                                                                                
export function c6wContextV1({root, c6lCtx = null}) {
  const ck = path.resolve(root); if (cache.has(ck)) return cache.get(ck);
  c6lCtx = c6lCtx || c6lVisibleTermContextV1({root});                                                                              
  const p = path.join(root, 'data', 'generic', 'BRAND_SAFETY_TERM_POLICY_V1.csv');
  if (!fs.existsSync(p)) throw new Error(`C6W invented-name safety: term registry missing (${p})`);
  const [head, ...lines] = fs.readFileSync(p, 'utf8').split(/\r?\n/).filter(Boolean), cols = head.split(','), ti = cols.indexOf('term'), ai = cols.indexOf('recommended_action'), ci = cols.indexOf('source_categories');
  if (ti < 0 || ai < 0 || ci < 0) throw new Error('C6W invented-name safety: unexpected term registry header');
  const forms = new Map();
  for (const l of lines) { const c = l.split(','), t = key(c[ti]); if (t.length < 3 || !/^(HARD_BLOCK|WARNING)$/.test(c[ai]) || !/hate_slur|profanity|sexual|extremism/.test(c[ci])) continue;
    forms.set(t, {form: t, position: t.length >= 4 ? 'anywhere' : 'opening', origin: 'registry', action: c[ai]}); }
  for (const x of C6W_INVENTED_NAME_POLICY.extension) if (!forms.has(x.form)) forms.set(x.form, {form: x.form, position: x.position, origin: 'c6w_extension', language: x.language, applies: x.applies || ['sound', 'seam']});
                                                             
  const list = [...forms.values()].sort((a, b) => b.form.length - a.form.length || (a.form < b.form ? -1 : 1));
  const ctx = {policy: C6W_INVENTED_NAME_POLICY.id, forms: list, formSet: new Set(forms.keys()), isWord: w => !!c6lCtx?.isWord(w)};
  cache.set(ck, ctx); return ctx;
}

                                                                                                                                              
                                                                     
function excusedByWord(n, at, len, ctx) {
  for (let s = 0; s <= at; s++) for (let e = at + len; e <= n.length; e++) { const w = n.slice(s, e); if (w.length > len && !ctx.formSet.has(w) && ctx.isWord(w)) return w; }
  return '';
}
function occurrences(n, f) { const out = []; for (let at = n.indexOf(f.form); at >= 0; at = n.indexOf(f.form, at + 1)) out.push(at); return out; }
function positioned(n, f, at) {
  if (f.position === 'anywhere') return true;
  if (at !== 0) return false;
  return f.form.length >= 4 || (n.length > f.form.length && !VOWEL.test(n[f.form.length]));                                  
}

                                                                                             
export function c6wInventedVisibleV1(name, ctx) {
  const n = key(name); if (n.length < 3) return null;
  for (const f of ctx.forms) for (const at of occurrences(n, f)) if (positioned(n, f, at) && !excusedByWord(n, at, f.form.length, ctx)) return {rule: 'W2', form: f.form, at, origin: f.origin};
  return null;
}

                                                                                                                                        
                                                                                                                                      
                                                                                                                                           
                                                                                                                         
export function c6wSeamHazardV1(name, sourceWords, ctx, {pieces = null} = {}) {
  const n = key(name), src = (sourceWords || []).map(key).filter(Boolean); if (n.length < 4) return null;
  const spans = (pieces || []).map(x => ({p: key(x.piece), pos: x.position})).filter(x => x.p)
    .map(x => x.pos === 'tail' ? (n.endsWith(x.p) ? [n.length - x.p.length, n.length] : null) : (n.startsWith(x.p) ? [0, x.p.length] : null)).filter(Boolean);
  const inPiece = (at, len) => spans.some(([a, b]) => at >= a && at + len <= b);
  for (const f of ctx.forms) {
    if (f.form.length < 4 || !(f.applies || ['sound', 'seam']).includes('seam')) continue;                                                                                    
    if (!spans.length && src.some(w => w.includes(f.form))) continue;
    for (const at of occurrences(n, f)) if (positioned(n, f, at) && !(spans.length && inPiece(at, f.form.length)) && !excusedByWord(n, at, f.form.length, ctx)) return {rule: 'W3', form: f.form, at, origin: f.origin};
  }
  return null;
}

                                                                                                                                
                                                                                                                               
export function c6wSevereWholeKeysV1(rows, phonesOf) {
  const keys = [], seen = new Set();
  for (const r of rows || []) { if (!/hate_slur|profanity/.test(String(r.source_categories || '')) || String(r.phonetic_severe_eligible) !== 'true') continue;
    const term = String(r.term || '').toLowerCase(), ph = phonesOf(term); if (!ph?.length) continue;
    const k = ph.map(x => String(x).replace(/\d/g, '')), id = k.join(' '); if (seen.has(id)) continue; seen.add(id); keys.push({term, key: k}); }
  return keys;
}
                                                                                                                                      
                                                                                                                                           
                                                                                        
const VOICE = new Map(C6W_INVENTED_NAME_POLICY.voicing_pairs.flatMap(([a, b]) => [[a, b], [b, a]]));
export function c6wNearSevereOpeningV1(phones, keys) {
  const p = (phones || []).flat(3).map(x => String(x).replace(/\d/g, '')).filter(Boolean);
  for (const k of keys || []) {
    const n = k.key.length; if (n < C6W_INVENTED_NAME_POLICY.near_opening_min_phones || p.length < n) continue;
    if (k.key.slice(0, -1).every((x, i) => p[i] === x) && VOICE.get(p[n - 1]) === k.key[n - 1]) return k.term;
  }
  return '';
}
