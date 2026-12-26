#!/usr/bin/env node
                                                                                                                                                
                                                                                                                                           
                                                                                                                                               
                                                                                                                                              
                                                                                                                                   
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createFastEngineV2} from './fast_engine_v2.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), E = path.resolve(HERE, '..', '..', 'engine');
const {c6lVisibleTermContextV1, c6lVisibleTermHazardV1} = await import(pathToFileURL(path.join(E, 'src', 'lib', 'c6l_visible_term_safety_v1.mjs')).href);
let pass = 0, fail = 0;
const t = async (n, f) => { try { await f(); pass++; console.log('ok   ' + n); } catch (e) { fail++; console.log('FAIL ' + n + ': ' + e.message); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };
const input = 'Scunthorpe football supporters shop', seed = 11, ctx = c6lVisibleTermContextV1({root: E});
const on = await createFastEngineV2({c8: false}), off = await createFastEngineV2({c8: false, c6l: false});
const bOn = await on.generate({input, seed}), bOff = await off.generate({input, seed});
const names = b => [...b.board, ...(b.territory_section || [])].map(x => x.name), drops = b => Number((JSON.stringify(b).match(/"c6l_visible_term":(\d+)/) || [])[1] || 0);

await t('the pre-C6L engine displays Scuntify for this benign brief (the measured exposure)', () => ok(names(bOff).includes('Scuntify'), names(bOff).join(' ')));
await t('C6L (default) displays no name that shows a HARD_BLOCK term outside an ordinary word, and records its refusals', () => {
  const shown = names(bOn).filter(n => c6lVisibleTermHazardV1(n, ctx)); ok(!shown.length, shown.join(', ')); ok(!names(bOn).includes('Scuntify'), 'Scuntify shown'); ok(drops(bOn) >= 1, 'no c6l_visible_term refusal recorded'); ok(drops(bOff) === 0, 'refusal recorded with C6L off'); });
await t('the board stays full', () => ok(bOn.board.length >= bOff.board.length - 1 && bOn.board.length >= 8, `${bOn.board.length} vs ${bOff.board.length}`));
await t('the board records the safety layer; the switch reports it', () => { ok(bOn.visible_term_safety === 'C6L_VISIBLE_TERM_SAFETY_V1' && bOff.visible_term_safety === 'off'); ok(on.c6l === true && off.c6l === false); });
await t('outside AI names that show a HARD_BLOCK term are held back; others are not affected', async () => { const j = await on.judgeExternal({input, names: ['Scuntify', 'Lantern'], shown: []}); const s = j.names.find(x => x.key === 'scuntify'), l = j.names.find(x => x.key === 'lantern'); ok(s?.verdict === 'held_back' && s.reasons.includes('visible_hard_block_term'), JSON.stringify(s)); ok(!l?.reasons?.includes('visible_hard_block_term'), JSON.stringify(l)); });
await t('same-input replay is identical with C6L', async () => { const again = await on.generate({input, seed}); ok(again.board_sha256 === bOn.board_sha256); });
console.log(`\n${pass} passed, ${fail} failed (peak ${on.peakRss()} MB)`); process.exit(fail ? 1 : 0);
