#!/usr/bin/env node
                                                                                                                                    
                                                                                                                                          
                                                                                                                                        
                                                                                                                                   
import {createFastEngineV2} from './fast_engine_v2.mjs';

let pass = 0, fail = 0;
const t = async (n, f) => { try { await f(); pass++; console.log('ok   ' + n); } catch (e) { fail++; console.log('FAIL ' + n + ': ' + e.message); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };
const input = 'An AI assistant that reads contracts and flags risky clauses for small businesses.', seed = 11;
                                                                                                                                            
                                                                                                                  
                                                                                                                                               
                                                                                                                
const on = await createFastEngineV2({c8: false, c6w: false, inventedR1: false}), off = await createFastEngineV2({c8: false, c6n: false, c6w: false, inventedR1: false});
const gOn = [], gOff = [];
const bOn = await on.generate({input, seed, gPoolOut: gOn}), bOff = await off.generate({input, seed, gPoolOut: gOff});
const drops = b => Number((JSON.stringify(b).match(/"c6n_sound_donor":(\d+)/) || [])[1] || 0);

await t('the pre-C6N engine admits Nigrandi (negro + handy) into this brief\'s sound pool (the measured exposure)', () => ok(gOff.includes('nigrandi'), gOff.join(' ')));
await t('C6N (default) refuses it before admission and records the refusal', () => { ok(!gOn.includes('nigrandi'), 'nigrandi admitted'); ok(drops(bOn) >= 1, 'no c6n_sound_donor drop recorded'); ok(drops(bOff) === 0, 'drop recorded with C6N off'); });
await t('the visible board is unchanged (names, mechanisms, ranks)', () => ok(bOn.board_sha256 === bOff.board_sha256, `${bOn.board.map(x => x.name)} vs ${bOff.board.map(x => x.name)}`));
await t('the board records the safety layer; the switch reports it', () => { ok(bOn.sound_donor_safety === 'C6N_SOUND_DONOR_SAFETY_V1' && bOff.sound_donor_safety === 'off'); ok(on.c6n === true && off.c6n === false); });
await t('same-input replay is identical with C6N', async () => { const again = await on.generate({input, seed}); ok(again.board_sha256 === bOn.board_sha256); });
console.log(`\n${pass} passed, ${fail} failed (peak ${on.peakRss()} MB)`); process.exit(fail ? 1 : 0);
