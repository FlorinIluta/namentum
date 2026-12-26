                                                                                                                                        
                                                                                                                      
                                                                                                                              
                                                                                                                               
                                                                                                                  
                                                                                                                                 
                                                                                                                                      
                                                                                                                                        
                                                                                                                                         
                                                                                                                                           
import {loadStandardInterpretationLexiconV1, interpretationSensesV1} from './standard_interpretation_lexicon_v1.mjs';
                                                                                                                                 
import {nqr3LexiconsV1} from './nqr3_source_eligibility_v1.mjs';

export const NQR31_INFLECTION_POLICY = Object.freeze({policy_id: 'NQR31_INFLECTION_ATTESTATION_V1', schema_version: '1.0', default_enabled: false,
  scope: 'clone_of_intent_for_nqr3_source_eligibility_only', gap_fill_only: true, min_surface: Object.freeze({ing: 6, ed: 5, s: 4})});
                                                                                                                                        
const IRREG_PLURAL = new Map([['children', 'child'], ['women', 'woman'], ['men', 'man'], ['feet', 'foot'], ['teeth', 'tooth'], ['mice', 'mouse'], ['geese', 'goose'], ['people', 'person'], ['wives', 'wife'], ['knives', 'knife'], ['lives', 'life'], ['leaves', 'leaf'], ['shelves', 'shelf'], ['loaves', 'loaf'], ['halves', 'half'], ['wolves', 'wolf'], ['calves', 'calf']]);
const IRREG_PART = new Map([['made', 'make'], ['built', 'build'], ['grown', 'grow'], ['sold', 'sell'], ['taught', 'teach'], ['brought', 'bring'], ['kept', 'keep'], ['led', 'lead'], ['woven', 'weave'], ['frozen', 'freeze'], ['sewn', 'sew'], ['written', 'write'], ['driven', 'drive'], ['known', 'know'], ['chosen', 'choose'], ['spun', 'spin'], ['ground', 'grind'], ['dug', 'dig'], ['held', 'hold']]);
                                                                                                                         
                                                                                                 
const SIB = new Set(['S', 'Z', 'SH', 'ZH', 'CH', 'JH']), VOICELESS = new Set(['P', 'T', 'K', 'F', 'TH', 'S', 'SH', 'CH']);
const edEnd = last => (last === 'T' || last === 'D') ? ['IH D', 'AH D'] : VOICELESS.has(last) ? ['T'] : ['D'];
const sEnd = last => SIB.has(last) ? ['IH Z', 'AH Z'] : VOICELESS.has(last) ? ['S'] : ['Z'];
const ingEnd = () => ['IH NG'];
const nk = x => String(x || '').toLowerCase().replace(/[^a-z]/g, '');

                                                                                                                  
export function nqr31BaseGuessesV1(surface) {
  const w = nk(surface), P = NQR31_INFLECTION_POLICY.min_surface, out = [];
  if (IRREG_PART.has(w)) out.push({lemma: IRREG_PART.get(w), kind: 'irregular_participle', cls: 'irregular_v'});
  if (IRREG_PLURAL.has(w)) out.push({lemma: IRREG_PLURAL.get(w), kind: 'irregular_plural', cls: 'irregular_n'});
  if (w.endsWith('ing') && w.length >= P.ing) { const b = w.slice(0, -3); out.push({lemma: b, kind: 'inflection_participle', cls: 'ing', rule: 'strip_ing'}, {lemma: b + 'e', kind: 'inflection_participle_e', cls: 'ing', rule: 'e_restoration'}); if (/([b-df-hj-np-tv-z])\1$/.test(b)) out.push({lemma: b.slice(0, -1), kind: 'inflection_participle_double', cls: 'ing', rule: 'consonant_doubling'}); if (/y$/.test(b) && b.length >= 2) out.push({lemma: b.slice(0, -1) + 'ie', kind: 'inflection_participle_e', cls: 'ing', rule: 'ie_to_y'}); }
  if (w.endsWith('ed') && w.length >= P.ed) { if (w.endsWith('ied')) out.push({lemma: w.slice(0, -3) + 'y', kind: 'inflection_past', cls: 'ed', rule: 'y_to_ied'}); out.push({lemma: w.slice(0, -2), kind: 'inflection_past', cls: 'ed', rule: 'strip_ed'}, {lemma: w.slice(0, -1), kind: 'inflection_past_e', cls: 'ed', rule: 'e_restoration'}); if (/([b-df-hj-np-tv-z])\1ed$/.test(w)) out.push({lemma: w.slice(0, -3), kind: 'inflection_past_double', cls: 'ed', rule: 'consonant_doubling'}); }
  if (w.endsWith('s') && !w.endsWith('ss') && w.length >= P.s) { if (w.endsWith('ies') && w.length > 4) out.push({lemma: w.slice(0, -3) + 'y', kind: 'inflection_plural_or_3sg', cls: 's', rule: 'y_to_ies'}); if (/(?:s|x|z|ch|sh|o)es$/.test(w)) out.push({lemma: w.slice(0, -2), kind: 'inflection_plural_or_3sg', cls: 's', rule: 'strip_es'}); out.push({lemma: w.slice(0, -1), kind: 'inflection_plural_or_3sg', cls: 's', rule: 'strip_s'}); }
  const seen = new Set(); return out.filter(g => g.lemma.length >= 3 && !seen.has(g.lemma + '|' + g.cls) && seen.add(g.lemma + '|' + g.cls));
}

const LEX = new Map();
function lexOf(root) { const k = String(root); if (!LEX.has(k)) { const v = {lexicon: null, cmu: null, hun: null, error: ''}; try { v.lexicon = loadStandardInterpretationLexiconV1(root); } catch (e) { v.error += 'lexicon:' + String(e?.message || e) + ';'; } const L = nqr3LexiconsV1(root); v.cmu = L.cmu; v.hun = L.hun; if (L.error) v.error += L.error; LEX.set(k, v); } return LEX.get(k); }
const phones = (cmu, w) => (cmu?.byWord?.get(nk(w)) || []).map(q => q.map(x => String(x).replace(/\d/g, '')).join(' '));

                                                                                         
export function nqr31ConfirmedBasesV1(surface, {root}) {
  const {lexicon, cmu, hun} = lexOf(root), out = [], surf = phones(cmu, surface);
  if (!lexicon) return out;
  for (const g of nqr31BaseGuessesV1(surface)) {
    const senses = interpretationSensesV1(lexicon, g.lemma), pos = g.cls === 'ing' || g.cls === 'ed' || g.cls === 'irregular_v' ? new Set(['v']) : g.cls === 'irregular_n' ? new Set(['n']) : new Set(['n', 'v']);
    const kept = senses.filter(s => pos.has(String(s.pos))); if (!kept.length) continue;
    const cf = hun?.caseForms?.get(g.lemma); if (cf && !cf.lower && (cf.capitalized || cf.mixed)) { out.push({...g, confirmed: false, refusal: 'base_case_only_proper_name'}); continue; }
    let agree = '';
    if (g.cls.startsWith('irregular')) agree = 'closed_irregular_list';
    else { const ends = b => { const last = b.split(' ').pop(); return g.cls === 'ing' ? ingEnd() : g.cls === 'ed' ? edEnd(last) : sEnd(last); }; for (const b of phones(cmu, g.lemma)) for (const e of ends(b)) if (surf.includes(b + ' ' + e)) { agree = `${b} + ${e}`; break; } }
    if (!agree) { out.push({...g, confirmed: false, refusal: surf.length ? (phones(cmu, g.lemma).length ? 'cmu_allomorph_disagrees' : 'base_not_in_cmu') : 'surface_not_in_cmu'}); continue; }
    out.push({...g, confirmed: true, cmu: agree, sense_ids: [...new Set(kept.map(s => String(s.id)))].sort()});
  }
  return out;
}

                                                                                                                                 
                                                                                                                                 
                                                                                                                                  
                                                                                                                                       
export const NQR31_LIGHT_BASES = new Set(['be', 'do', 'have', 'can', 'will', 'help', 'enable', 'allow', 'suggest', 'give', 'create', 'generate', 'find', 'need', 'want', 'let', 'offer', 'provide', 'supply', 'sell', 'make', 'serve', 'handle', 'keep']);
export function nqr31InflectionIntentV1(root, intent, {frame = null} = {}) {
  const diag = {policy_id: NQR31_INFLECTION_POLICY.policy_id, added: [], refused: [], dropped: []};
  if (!intent || !Array.isArray(intent.spans)) return {intent, diagnostics: diag};
  const {lexicon, hun} = lexOf(root);
  const spans = intent.spans.map(s => {
    if (s.field !== 'brief' || s.span_type !== 'token' || s.polarity !== 'positive') return s;
    { const f = frame?.spans?.[s.id]; if (f && ((f.polarity && f.polarity !== 'positive') || f.hygiene)) return s; }                                          
                                                                                                                                     
                                                                                                                             
    let cands = (s.lemma_candidates || []).filter(c => { if (c.kind !== 'inflection_plural_or_3sg') return true; const cf = hun?.caseForms?.get(nk(c.normalized || c.lemma)); const proper = Boolean(cf && !cf.lower && (cf.capitalized || cf.mixed)); if (proper) diag.dropped.push({span_id: s.id, surface: s.surface, base: nk(c.normalized || c.lemma), reason: 'base_case_only_proper_name'}); return !proper; });
                                                                                                                                 
                                   
    if (lexicon && interpretationSensesV1(lexicon, s.surface).length) return cands.length === (s.lemma_candidates || []).length ? s : {...s, lemma_candidates: cands};
    const have = new Set(cands.map(c => nk(c.normalized || c.lemma))), add = [];
    for (const b of nqr31ConfirmedBasesV1(s.surface, {root})) {
      if (have.has(b.lemma)) continue;
      if (b.confirmed && NQR31_LIGHT_BASES.has(b.lemma)) { diag.refused.push({span_id: s.id, surface: s.surface, base: b.lemma, rule: b.rule || b.kind, reason: 'light_support_verb_base'}); continue; }
      if (!b.confirmed) { diag.refused.push({span_id: s.id, surface: s.surface, base: b.lemma, rule: b.rule || b.kind, reason: b.refusal}); continue; }
      have.add(b.lemma); add.push({lemma: b.lemma, normalized: b.lemma, kind: b.kind, attested: true, sense_ids: b.sense_ids, nqr31_inflection: {rule: b.rule || b.kind, cmu: b.cmu}});
      diag.added.push({span_id: s.id, surface: s.surface, base: b.lemma, kind: b.kind, rule: b.rule || b.kind, cmu: b.cmu, senses: b.sense_ids.length});
    }
    return add.length || cands.length !== (s.lemma_candidates || []).length ? {...s, lemma_candidates: [...cands, ...add]} : s;
  });
  return {intent: {...intent, spans}, diagnostics: diag};
}
