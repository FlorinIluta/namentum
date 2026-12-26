                                                                                                                                          
                                                                                                                                    
                                                                                                                                  
                                                                            
                                                                                                                                
                                                                                                                                 
                                                                                                                        
                                                                                                                                 
                                                                                 
                                                                                                                                      
                                                                                                                                      
                                                                                                                                     
                                                                            
                                                                                                                                      
                                                                                                                                    
                                                                                                                        
                                                                                                                                       
                                                                                                                               
                                                                                                                                      
                                                                                                                                       
                                                                                                                                    
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {readCsv} from './csv.mjs';
import {brandSafetySignals,brandSafetyHardReason} from './brand_safety_v1.mjs';

export const C51_LINEAGE_POLICY = Object.freeze({
  id: 'C51_LINEAGE_SAFETY_V1', switch: 'cfg.c51_components.lineage_safety', table: 'data/generic/C51_SOURCE_HAZARD_V1.json',
  lineage_fields: ['name', 'display_surface', 'source_a', 'source_b', 'source_c', 'formation_source_a', 'formation_source_b', 'formation_source_c', 'formation_components', 'c4_sources'],
  never_context_allowed: ['hate_slur'], compound_min_part: 3, registry_compound_min_term: 3,
  inflections: 'of meaning-table words only, for words without their own OEWN entry: plural/3rd person (s, es, ies), past (ed, d, ied), -ing (with e-drop and doubled consonant), comparative/superlative of -y adjectives (ier, iest)',
});

const W = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
const TABLES = new Map(), LEMMAS = new Map(), IDENTITY = new Map();
                                                                                                                                        
export function loadC51HazardTableV1(root) {
  const k = path.resolve(root); if (TABLES.has(k)) return TABLES.get(k);
  const p = path.join(k, C51_LINEAGE_POLICY.table); if (!fs.existsSync(p)) throw new Error('C5.1 source-hazard table missing: ' + C51_LINEAGE_POLICY.table);
  const j = JSON.parse(fs.readFileSync(p, 'utf8')); if (j.schema !== 'c51.source_hazard.v1') throw new Error('C5.1 source-hazard table: unknown schema');
  const t = {words: new Map(Object.entries(j.words || {}).map(([w, c]) => [w, String(c).split('|')])), basis: j.basis || {}, abstain: new Set(j.identity_abstained || [])};
  TABLES.set(k, t); return t;
}
                                                                                                                     
export function loadC51OewnLemmasV1(root) {
  const k = path.resolve(root); if (LEMMAS.has(k)) return LEMMAS.get(k); const out = new Set();
  const p = path.join(k, 'data', 'generic', 'oewn', 'OEWN_2025_LEMMA_SENSES_V1.jsonl.gz');
  if (fs.existsSync(p)) for (const l of zlib.gunzipSync(fs.readFileSync(p)).toString('utf8').split('\n')) if (l) { const w = String(JSON.parse(l).lemma || ''); if (/^[a-z]+$/.test(w)) out.add(w); }
  LEMMAS.set(k, out); return out;
}
                                                                                        
export function loadC51IdentityTermsV1(root) {
  const k = path.resolve(root); if (IDENTITY.has(k)) return IDENTITY.get(k); const out = new Set(), p = path.join(k, 'data', 'generic', 'BRAND_CONTEXT_SENSITIVITY_V1.csv');
  if (fs.existsSync(p)) for (const r of readCsv(p)) { const t = W(r.term); if (t) out.add(t); }
  IDENTITY.set(k, out); return out;
}

                                                         
export function c51InflectionBasesV1(word) {
  const w = W(word), out = [], add = b => { if (b.length >= 3 && b !== w && !out.some(x => x.base === b)) out.push({base: b}); };
  if (w.endsWith('ies')) add(w.slice(0, -3) + 'y'); if (w.endsWith('es')) add(w.slice(0, -2)); if (w.endsWith('s') && !w.endsWith('ss')) add(w.slice(0, -1));
  if (w.endsWith('ied')) add(w.slice(0, -3) + 'y'); if (w.endsWith('ed')) { add(w.slice(0, -2)); add(w.slice(0, -1)); const s = w.slice(0, -2); if (/([b-df-hj-np-tv-z])\1$/.test(s)) add(s.slice(0, -1)); }
  if (w.endsWith('ing')) { const s = w.slice(0, -3); add(s); add(s + 'e'); if (/([b-df-hj-np-tv-z])\1$/.test(s)) add(s.slice(0, -1)); }
  if (w.endsWith('iest')) add(w.slice(0, -4) + 'y'); if (w.endsWith('ier')) add(w.slice(0, -3) + 'y');
  return out;
}

                                                                 
                                                                                                                                     
                                                                                                                                          
                                                                
export function c51LineageContextV1({root, policy, contextTerms = [], phonesOf = null} = {}) {
  const table = loadC51HazardTableV1(root), identity = loadC51IdentityTermsV1(root), lemmas = loadC51OewnLemmasV1(root);
  const context = [...new Set((contextTerms || []).map(W).filter(Boolean))];
  const registryTerms = policy ? [...new Set((policy.rows || []).map(r => W(r.term)).filter(t => t.length >= C51_LINEAGE_POLICY.registry_compound_min_term))].sort() : [];
  const ctx = {root, policy, table, identity, lemmas, phonesOf, context, contextSet: new Set(context), registryTerms, memo: new Map(), regMemo: new Map(), relevant: null};
                                                                                                                            
  const rel = new Set(); for (const t of context) { for (const c of tableCategories(ctx, t)) rel.add(c); const r = registryCategory(ctx, t, []); if (r) rel.add(r); }
  ctx.relevant = rel; return ctx;
}
function registryCategory(ctx, w, contextTerms) {
  if (!ctx.policy) return '';
  const s = brandSafetySignals(w, ctx.policy, {candidate_type: 'real', exact_surface_attested: true, is_real_word: true, context_terms: contextTerms});
  return String(s.brand_safety_hit) === 'true' ? String(s.brand_safety_category || '') : '';
}
                                                                                                            
function registryHard(ctx, w) {
  if (ctx.regMemo.has(w)) return ctx.regMemo.get(w); let out = null;
  if (ctx.policy) { const s = brandSafetySignals(w, ctx.policy, {candidate_type: 'real', exact_surface_attested: true, is_real_word: true, context_terms: ctx.context}); if (brandSafetyHardReason(s)) out = {category: String(s.brand_safety_category || ''), term: String(s.brand_safety_term || w), reason: String(s.brand_safety_reason || '')}; }
  ctx.regMemo.set(w, out); return out;
}
                                                                                                                                    
                                                                  
function meaningOf(ctx, w) {
  const own = ctx.table.words.get(w); if (own) return {cats: own, base: w}; if (ctx.lemmas.has(w)) return {cats: [], base: ''};
  const bases = c51InflectionBasesV1(w).filter(b => ctx.lemmas.has(b.base) || ctx.table.words.has(b.base));
  if (!bases.length || bases.some(b => !ctx.table.words.has(b.base) || ctx.identity.has(b.base))) return {cats: [], base: ''};
  return {cats: [...new Set(bases.flatMap(b => ctx.table.words.get(b.base)))], base: bases[0].base};
}
const tableCategories = (ctx, w) => meaningOf(ctx, w).cats;
const strip = ph => (ph || []).map(p => String(p).replace(/\d/g, '')).join(' ');
                                                                                                                                              
export function c51WordHazardV1(word, ctx, {role = 'source'} = {}) {
  const w = W(word); if (w.length < 3) return null; const key = `${role === 'source' ? 's' : 'v'}:${w}`; if (ctx.memo.has(key)) return ctx.memo.get(key);
  const done = x => { ctx.memo.set(key, x); return x; };
  if (ctx.identity.has(w) || ctx.table.abstain.has(w)) return done(null);
  const reg = registryHard(ctx, w); if (reg) return done({word: w, category: reg.category, via: 'registry', term: reg.term, basis: reg.reason, allowed: false, allowed_by: ''});
  const decide = (category, via, term, basis) => {
    let allowed = false, by = '';
    if (!C51_LINEAGE_POLICY.never_context_allowed.includes(category)) { if (ctx.contextSet.has(w) || ctx.contextSet.has(term)) { allowed = true; by = 'your_word'; } else if (ctx.relevant.has(category)) { allowed = true; by = 'your_words_category'; } }
    return {word: w, category, via, term, basis, allowed, allowed_by: by};
  };
  const pick = cs => [...cs].sort((a, b) => (C51_LINEAGE_POLICY.never_context_allowed.includes(b) ? 1 : 0) - (C51_LINEAGE_POLICY.never_context_allowed.includes(a) ? 1 : 0) || (a < b ? -1 : 1))[0];
  const mean = meaningOf(ctx, w); if (mean.cats.length) return done(decide(pick(mean.cats), mean.base === w ? 'meaning' : 'inflection', mean.base, mean.base === w ? String(ctx.table.basis[w] || '') : 'meaning_of_base'));
  if (role === 'source' && ctx.phonesOf && !ctx.lemmas.has(w) && !c51InflectionBasesV1(w).some(b => ctx.lemmas.has(b.base))) {
    const pw = strip(ctx.phonesOf(w)); const m = C51_LINEAGE_POLICY.compound_min_part;
    if (pw) for (const t of ctx.registryTerms) {
      if (w.length - t.length < m || ctx.identity.has(t)) continue; const head = w.startsWith(t), tail = w.endsWith(t); if (!head && !tail) continue;
      const rest = head ? w.slice(t.length) : w.slice(0, w.length - t.length); if (!ctx.lemmas.has(rest)) continue;
      const pt = strip(ctx.phonesOf(t)), pr = strip(ctx.phonesOf(rest)); if (!pt || !pr || pw !== (head ? `${pt} ${pr}` : `${pr} ${pt}`)) continue;
      const r = registryHard(ctx, t); if (r) return done(decide(r.category, 'compound', t, `${head ? t + '+' + rest : rest + '+' + t}`));
    }
  }
  return done(null);
}
                                                                               
export function c51LineageWordsV1(row = {}) {
  const out = [], at = new Map(), add = (x, role) => { for (const part of String(x || '').split(/[^A-Za-z]+/)) { const w = W(part); if (w.length < 3) continue; if (!at.has(w)) { at.set(w, out.length); out.push({word: w, role}); } else if (role === 'source') out[at.get(w)].role = 'source'; } };
  add(row.name, 'surface'); add(row.display_surface, 'surface');
  for (const f of ['source_a', 'source_b', 'source_c', 'formation_source_a', 'formation_source_b', 'formation_source_c']) add(row[f], 'source');
  for (const c of String(row.formation_components || '').split('|')) add(c, 'source');
  if (row.c4_sources) { try { for (const s of JSON.parse(row.c4_sources) || []) add(s?.t, 'source'); } catch { add(row.c4_sources, 'source'); } }
  return out;
}
                                                                                                          
export function c51RowVerdictV1(row, ctx) {
  const hits = [], allowed = [];
  for (const {word, role} of c51LineageWordsV1(row)) { const h = c51WordHazardV1(word, ctx, {role}); if (!h) continue; (h.allowed ? allowed : hits).push({...h, role}); }
  const f = x => `${x.word}:${x.category}:${x.via}${x.allowed_by ? ':' + x.allowed_by : ''}`;
  return {blocked: hits.length > 0, hits, allowed, summary: hits.length ? 'blocked|' + hits.map(f).join('|') : allowed.length ? 'context|' + allowed.map(f).join('|') : 'clear'};
}
