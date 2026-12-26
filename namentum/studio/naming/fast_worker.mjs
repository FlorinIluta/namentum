#!/usr/bin/env node
                                                                                                                                           
                                                                                                                                            
                                                                                                                                     
import {createFastEngineV2} from './fast_engine_v2.mjs';
let engine = null, starting = null;
const create = createFastEngineV2;                                                               
async function ready() { if (engine) return engine; if (!starting) starting = create({nimeRoot: process.env.NIME_STUDIO_ROOT || undefined}).then(e => (engine = e)); return starting; }
process.on('message', async m => {
  const reply = x => { try { process.send({id: m?.id, ...x}); } catch {} };
  try {
    if (m?.op === 'ping') { const e = await ready(); reply({ok: true, result: {init: e.init, version: e.version, peak_rss_mb: e.peakRss()}}); return; }
    if (m?.op === 'prime') { const e = await ready(); reply({ok: true, result: await e.prime(m.args || {})}); return; }
    if (m?.op === 'generate') { const e = await ready(); reply({ok: true, result: await e.generate(m.args || {})}); return; }
    if (m?.op === 'judgeExternal') { const e = await ready(); if (!e.judgeExternal) { reply({ok: false, error: 'not_supported_by_engine'}); return; } reply({ok: true, result: await e.judgeExternal(m.args || {})}); return; }
    reply({ok: false, error: 'unknown_op'});
  } catch (err) { reply({ok: false, error: String(err?.message || err).slice(0, 500)}); }
});
if (process.env.NIME_STUDIO_PRELOAD === '1') ready().catch(() => {});
