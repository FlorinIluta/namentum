                                                                                                                                       
                                                                                                                    
                                                                                                                                         
                                                                                                                                       
                                                                                                                                   
                                                                                                                                         
                                                                                                                                              
                                                                                                                                       
                                                                                      
                                                                                                                                           
                                                                                                                                         
                                                                                                                                       
                                                                                                                                            
                                                                                                                                         
                                                                                                                                            
                                                                                                                           
                                                                                                                                          
                                                                                                                                         
                                                                                   
                                                                                                                                             
                                                                                                                                           
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {readCsv} from './csv.mjs';

export const C5_CREATIVE_POLICY = Object.freeze({
  id: 'C5_CREATIVE_V1', switch: 'cfg.c5_components',
  sense_fit: Object.freeze({
    concrete: '^noun\\.(artifact|object|substance|food|plant|animal|body|location)$',
    abstract: '^noun\\.(act|cognition|communication|attribute|state|process|relation|event|possession|quantity|time|group|phenomenon|feeling|motive|shape|Tops)$',
                                                                                                                                     
    min_abstract: 3, ratio: 3,
    lateral_relations: ['kind', 'part', 'ingredient', 'member', 'whole', 'synonym', 'category', 'action'],
  }),
                                                                                                                                          
                                                                                                            
  ideas: Object.freeze({relations: ['family', 'synonym', 'quality'], formed_bonus: .03, both_bonus: .045, display_bonus: .025, single_source_display_bonus: .01, island_share: .6,
    negators: ['no', 'not', 'non', 'without', 'never', 'zero', 'anti'], min_letters: 3}),
  explore: Object.freeze({band: .025, emphasis: .012, emphasis_share: .5}),
  style: Object.freeze({
                                                                                     
    words: Object.freeze({
      sturdy: ['sturdy', 'solid', 'strong', 'robust', 'technical', 'engineered', 'precise', 'neutral', 'serious', 'industrial', 'crisp', 'rugged', 'durable', 'reliable', 'dependable', 'grounded', 'professional', 'tough'],
      soft: ['elegant', 'soft', 'graceful', 'gentle', 'refined', 'flowing', 'lyrical', 'delicate', 'luxurious', 'luxury', 'warm', 'calm', 'serene', 'smooth'],
      playful: ['playful', 'fun', 'quirky', 'cheerful', 'whimsical', 'bouncy', 'friendly', 'cheeky', 'joyful', 'silly', 'cute'],
      evocative: ['evocative', 'poetic', 'mysterious', 'mythic', 'dreamy', 'imaginative', 'abstract'],
    }),
    frame_words: ['name', 'names', 'naming', 'brand', 'feel', 'feels', 'sound', 'sounds', 'look', 'tone', 'style', 'character'],
    delta: .03,
  }),
});

const K = x => String(x || '').toLowerCase().replace(/[^a-z]/g, '');
const RE_CONCRETE = new RegExp(C5_CREATIVE_POLICY.sense_fit.concrete), RE_ABSTRACT = new RegExp(C5_CREATIVE_POLICY.sense_fit.abstract);
export const c5ReadingClassV1 = lexfile => RE_CONCRETE.test(String(lexfile || '')) ? 'concrete' : RE_ABSTRACT.test(String(lexfile || '')) ? 'abstract' : 'other';

                                                                                                                                                     
export function c5SenseContextV1(classes = [], selfIndex = -1) {
  let abs = 0, conc = 0; classes.forEach((c, i) => { if (i === selfIndex) return; if (c === 'abstract') abs++; else if (c === 'concrete') conc++; });
  const P = C5_CREATIVE_POLICY.sense_fit;
  return {abstract: abs, concrete: conc, abstract_context: abs >= P.min_abstract && abs >= P.ratio * conc};
}

                                                                                                                                                
                                                                                                                             
const FUNCTION = new Set(['and', 'the', 'for', 'with', 'from', 'into', 'onto', 'that', 'this', 'our', 'your', 'its', 'their', 'very', 'more', 'most', 'less', 'least', 'of', 'to', 'in', 'on', 'at', 'by', 'or', 'an', 'a']);
export function c5IdeaSeedsV1(intent = {}, {avoid = new Set()} = {}) {
  const P = C5_CREATIVE_POLICY.ideas, spans = new Map((intent.spans || []).map(s => [s.id, s])), out = [], seen = new Set(), skipped = [];
  for (const idea of intent.explicit_concepts || []) {
    if (String(idea.authority || '') !== 'explicit_user_idea') continue;
    const ids = idea.span_ids || [];
    for (let i = 0; i < ids.length; i++) {
      const s = spans.get(ids[i]); if (!s || s.span_type === 'lexical_phrase' || s.span_type === 'phrase') continue;
      const k = K(s.surface), prev = i > 0 ? K(spans.get(ids[i - 1])?.surface) : '';
      if (P.negators.includes(k) || FUNCTION.has(k)) continue;
      if (P.negators.includes(prev)) { skipped.push({term: k, idea: idea.display, reason: `negated_in_idea:${prev}`}); continue; }
      if (String(s.polarity || 'positive') !== 'positive') { skipped.push({term: k, idea: idea.display, reason: 'negated'}); continue; }
      if (k.length < P.min_letters) { skipped.push({term: k, idea: idea.display, reason: 'too_short'}); continue; }
      if (avoid.has(k)) { skipped.push({term: k, idea: idea.display, reason: 'avoid'}); continue; }
      if (seen.has(k)) continue; seen.add(k);
      out.push({key: k, surface: k, span_id: s.id, idea_id: String(idea.id || ''), idea_display: String(idea.display || k)});
    }
  }
  return {seeds: out, skipped};
}
                                                                                                      
export function c5IdeaKeysV1(intent = {}, opts = {}) { return new Set(c5IdeaSeedsV1(intent, opts).seeds.map(x => x.key)); }

                                                                          
export function c5RowSourcesV1(r = {}) {
  const out = new Set([r.formation_source_a, r.formation_source_b, r.source_a, r.source_b].map(K).filter(Boolean));
  try { for (const x of JSON.parse(String(r.c4_sources || '[]'))) if (x?.t) out.add(K(x.t)); } catch {}
  return out;
}
                                                                
export function c5IdeaFormedBonusV1(c = {}) { const P = C5_CREATIVE_POLICY.ideas, n = [c.a, c.b].filter(x => x?.idea).length; return n >= 2 ? P.both_bonus : n === 1 ? P.formed_bonus : 0; }

                                                                                                                                        
                                                                                                                                    
                                                                                                                                        
export function c5StyleProfileV1(intent = {}) {
  const P = C5_CREATIVE_POLICY.style, byWord = new Map(); for (const [p, ws] of Object.entries(P.words)) for (const w of ws) byWord.set(w, p);
  const votes = new Map(), words = [], note = (w, how) => { const p = byWord.get(w); if (!p) return; votes.set(p, (votes.get(p) || 0) + 1); words.push({word: w, profile: p, how}); };
  for (const t of intent.desired_traits || []) note(K(t), 'interpreter_trait');
  const text = String(intent.raw_input?.brief ?? '').toLowerCase();
  for (const clause of text.split(/[.;!?\n]+/)) {
    const toks = clause.split(/[^a-z]+/).filter(Boolean); if (!toks.some(t => P.frame_words.includes(t))) continue;
    toks.forEach((t, i) => { if (!byWord.has(t) || words.some(x => x.word === t)) return; const back = toks.slice(Math.max(0, i - 3), i); if (back.some(b => ['not', 'without', 'never', 'no', 'avoid', 'nor', 'less'].includes(b))) return; note(t, 'brief_style_clause'); });
  }
  const ranked = [...votes.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const profile = ranked.length && (ranked.length === 1 || ranked[0][1] > ranked[1][1]) ? ranked[0][0] : '';
  return {profile, words, evidence: ranked.length > 1 && !profile ? 'tied_style_words_no_profile' : profile ? 'user_words' : 'none'};
}
                                                                                         
const SOFT_END = /(ia|ella|ina|ette|elle|ara|ora|ana|ea|ie|ly|lia|na|la|ise|esse)$/, CLOSED_END = /[^aeiouy]$/;
const PLAYFUL_END = /(y|ie|o|oo|ee|zy|py|bo|po|ko)$/;
export function c5StyleDeltaV1(name, profile = '', {island = '', type = ''} = {}) {
  const d = C5_CREATIVE_POLICY.style.delta, n = K(name); if (!profile || !n) return {delta: 0, reason: ''};
  if (profile === 'sturdy') { if (CLOSED_END.test(n) && n.length <= 9) return {delta: d, reason: 'sturdy:closed_ending'}; if (SOFT_END.test(n)) return {delta: -d, reason: 'sturdy:soft_ending'}; return {delta: 0, reason: ''}; }
  if (profile === 'soft') { if (SOFT_END.test(n) || /[aeiou]$/.test(n)) return {delta: d, reason: 'soft:open_ending'}; if (/[kgtdpbqxz]$/.test(n)) return {delta: -d / 2, reason: 'soft:hard_stop'}; return {delta: 0, reason: ''}; }
  if (profile === 'playful') { if (PLAYFUL_END.test(n) || /(.)\1/.test(n)) return {delta: d, reason: 'playful:bouncy_ending'}; return {delta: 0, reason: ''}; }
  if (profile === 'evocative') { if (island === 'G' || type === 'compound') return {delta: d / 2, reason: 'evocative:coined_or_phrase'}; return {delta: 0, reason: ''}; }
  return {delta: 0, reason: ''};
}

                                                                        
export function c5SeedUnitV1(seed, key) { const h = crypto.createHash('sha256').update(`c5explore|${seed}|${key}`).digest(); return (h.readUInt32BE(0) / 0xffffffff) * 2 - 1; }
                                                                                                                       
export function c5SourceEmphasisV1(seed, key) { const P = C5_CREATIVE_POLICY.explore, u = c5SeedUnitV1(seed, `src:${K(key)}`); return u > 1 - 2 * P.emphasis_share ? P.emphasis : 0; }
                                                                                                           
export function c5ExploreDeltaV1(seed, c = {}) {
  if (seed === undefined || seed === null || seed === '') return 0; const P = C5_CREATIVE_POLICY.explore, srcs = [c.a, c.b].filter(Boolean).map(x => x.term);
  return P.band / 2 * c5SeedUnitV1(seed, `cand:${K(c.surface)}`) + Math.max(0, ...srcs.map(s => c5SourceEmphasisV1(seed, s)));
}
export function c5ConfigureV1(sw = {}) { return {sense_fit: sw.sense_fit === true, ideas: sw.ideas === true, explore: sw.explore === true, style: sw.style === true, pieces: sw.pieces === true}; }

                                                                                                  
const PIECE_TERMS = new Map(), PIECE_CATEGORIES = /profanity_obscenity|sexual_explicit|hate_slur|abusive_insult|body_disgust/;
export function c5PieceTermsV1(root) {
  if (PIECE_TERMS.has(root)) return PIECE_TERMS.get(root); const p = path.join(root, 'data', 'generic', 'BRAND_SAFETY_TERM_POLICY_V1.csv'), out = new Set();
  if (fs.existsSync(p)) for (const r of readCsv(p)) { const t = K(r.term); if (t.length >= 3 && ['WARNING', 'HARD_BLOCK'].includes(String(r.recommended_action)) && PIECE_CATEGORIES.test(String(r.source_categories || ''))) out.add(t); }
  PIECE_TERMS.set(root, out); return out;
}
                                                                                                                          
export function c5DropUnsafePiecesV1(cands = [], terms) {
  if (!terms?.size) return []; const dropped = [];
  for (let i = cands.length - 1; i >= 0; i--) { const c = cands[i], bad = (c.parts || []).find(p => !p.whole && terms.has(K(p.piece))); if (bad) { dropped.push({surface: c.surface, piece: K(bad.piece)}); cands.splice(i, 1); } }
  return dropped.reverse();
}
