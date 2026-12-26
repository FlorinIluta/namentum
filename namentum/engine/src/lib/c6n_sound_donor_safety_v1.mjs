                                                                                                                                       
                                                                                                                                         
                                                                                                                                             
                                                                                                                            
                                                                                    
                                                                                     
                                                                                                                                          
                                                                                                                                  
                                                                                                                                           
                                                                                                                                            
                                                                                                                                           
                                                                                                                                        
                  
                                                                                                                                             
                                                                                                                                        
                                                                      
                                                                                                                                        
                                                                                                                                           
                                                                                                                                      
                                                                                                                                         
import fs from 'node:fs';
import path from 'node:path';
import {readCsv} from './csv.mjs';

export const C6N_SOUND_DONOR_POLICY = Object.freeze({
  id: 'C6N_SOUND_DONOR_SAFETY_V1', table: 'data/generic/C6N_SOUND_DONOR_HAZARD_V1.json', schema: 'c6n.sound_donor_hazard.v1',
  switches: {advanced: 'cfg.c6n_components.sound_donor_safety', studio: 'NIME_STUDIO_C6N=off (createFastEngineV2({c6n: false}))'},
  methods: Object.freeze(['G_phoneme_first']), donor_fields: Object.freeze(['source_a', 'source_b']),
  never_context_allowed: Object.freeze(['ethnic_slur', 'pejorative_term']),
  audibility_categories: Object.freeze(['insult_person', 'identity_person']), audible: Object.freeze({whole_min_phones: 3, run_min_phones: 4, run_min_share: 0.7}),
});

const W = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
const TABLES = new Map();
export function loadC6NDonorTableV1(root) {
  const k = path.resolve(root); if (TABLES.has(k)) return TABLES.get(k);
  const p = path.join(k, C6N_SOUND_DONOR_POLICY.table); if (!fs.existsSync(p)) throw new Error('C6N sound-donor table missing: ' + C6N_SOUND_DONOR_POLICY.table);
  const j = JSON.parse(fs.readFileSync(p, 'utf8')); if (j.schema !== C6N_SOUND_DONOR_POLICY.schema) throw new Error('C6N sound-donor table: unknown schema');
  const t = new Map(Object.entries(j.words || {}).map(([w, c]) => [w, String(c).split('|')]));
                                                                                           
  const sens = path.join(k, 'data', 'generic', 'BRAND_CONTEXT_SENSITIVITY_V1.csv');
  if (fs.existsSync(sens)) for (const r of readCsv(sens)) t.delete(W(r.term));
  for (const w of j.identity_abstained || []) t.delete(w);
  TABLES.set(k, t); return t;
}
                                                                                                                                 
                                                                      
export function c6nDonorContextV1({root, contextTerms = [], phonesOf = null} = {}) {
  return {table: loadC6NDonorTableV1(root), contextSet: new Set((contextTerms || []).map(W).filter(Boolean)), phonesOf};
}
const strip = ph => (Array.isArray(ph) ? ph : String(ph || '').split(/\s+/)).map(p => String(p).replace(/\d/g, '')).filter(Boolean);
const ARPABET = /^[A-Z]{1,2}$/;
                                                                                
export function c6nDonorAudibleV1(donorPhones, coinagePhones) {
  const d = strip(donorPhones), c = strip(coinagePhones), A = C6N_SOUND_DONOR_POLICY.audible;
  if (!d.length || !c.length) return {audible: true, run: 0, donor_phones: d.length, reason: 'no_phones'};
  if (![...d, ...c].every(p => ARPABET.test(p))) return {audible: true, run: 0, donor_phones: d.length, reason: 'phones_not_arpabet'};                 
  let best = 0; for (let i = 0; i < d.length; i++) for (let j = 0; j < c.length; j++) { let k = 0; while (i + k < d.length && j + k < c.length && d[i + k] === c[j + k]) k++; if (k > best) best = k; }
  const audible = (best === d.length && d.length >= A.whole_min_phones) || (best >= A.run_min_phones && best / d.length >= A.run_min_share);
  return {audible, run: best, donor_phones: d.length};
}
export const c6nIsSoundDonorRowV1 = row => C6N_SOUND_DONOR_POLICY.methods.includes(String(row?.generation_method || row?.method || ''));
                                                                            
                                                                                               
export function c6nDonorVerdictV1(row, ctx, {phones = null} = {}) {
  const hits = [], allowed = [];
  if (!c6nIsSoundDonorRowV1(row)) return {blocked: false, hits, allowed, summary: 'not_a_sound_coinage'};
  const seen = new Set();
  for (const f of C6N_SOUND_DONOR_POLICY.donor_fields) {
    const w = W(row[f]); if (!w || seen.has(w)) continue; seen.add(w);
    const all = ctx.table.get(w); if (!all) continue;
    const severe = all.filter(c => C6N_SOUND_DONOR_POLICY.never_context_allowed.includes(c));
    let cats = severe;
    if (!severe.length) {
                                                                                                                                      
      const au = c6nDonorAudibleV1(ctx.phonesOf ? ctx.phonesOf(w) : null, phones ?? row.phoneme_sequence ?? row.phonemes);
      if (!au.audible) { allowed.push({word: w, categories: all, allowed_by: `not_audible:${au.run}/${au.donor_phones}`}); continue; }
      cats = all;
      if (ctx.contextSet.has(w)) { allowed.push({word: w, categories: cats, allowed_by: 'your_word'}); continue; }
    }
    hits.push({word: w, categories: cats});
  }
  const f = x => `${x.word}:${x.categories.join('+')}${x.allowed_by ? ':' + x.allowed_by : ''}`;
  return {blocked: hits.length > 0, hits, allowed, summary: hits.length ? 'blocked|' + hits.map(f).join('|') : allowed.length ? 'allowed|' + allowed.map(f).join('|') : 'clear'};
}
