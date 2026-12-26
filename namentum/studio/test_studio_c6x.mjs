#!/usr/bin/env node
                                                                                                                                        
                                                                               
                                                                                                                                         
                                                                                                                                              
                                                                                                                                            
                                                                                                                      
                                                                                                            
                                                                                                                                         
                                                                                                   
                                                                                                  
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createStudioV1} from './studio_local_v1.mjs';
import {plainExplainV1, checkViewV1, checkGroupsV1} from './plain_v1.mjs';
import {TOKENS, brandHtmlV1, designCssV1, DESIGN_SLOT, MARK_SLOT} from '../app/ui/design_system_v1.mjs';
import {buildReportV2} from './screening/report_v2.mjs';
import {screenNameV1, domainAdapterV1, registerAdapterV1} from './screening/screening_v1.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok   ' + n); } catch (e) { fail++; console.log('FAIL ' + n + ': ' + String(e?.stack || e).split('\n').slice(0, 2).join(' | ')); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion'); };
const depth = s => { let d = 0, m = 0; for (const c of s) { if (c === '(') m = Math.max(m, ++d); else if (c === ')') d--; } return m; };

await t('1 plain explanations: from recorded sources, at most one bracket level, no developer words', async () => {
  const cases = [
    [{mechanism: 'phrase', op: 'evocative_phrase', sources: [{term: 'iron', kind: 'D'}, {term: 'agent', kind: 'L'}]}, '“iron” (a naming word chosen for its sound) paired with your word “agent”.'],
    [{mechanism: 'forms', op: 'brand_suffix', sources: [{term: 'motorbike', kind: 'R', from: 'bike'}]}, '“motorbike” (a dictionary association with “bike”; it may use a different sense), with a brand ending.'],
    [{mechanism: 'blends', op: 'blend_head_tail', sources: [{term: 'bakery', kind: 'L'}, {term: 'bike', kind: 'L'}]}, 'A blend of your word “bakery” and your word “bike”.'],
    [{mechanism: 'sound', sources: [{term: 'aurum', kind: 'G'}, {term: 'ninja', kind: 'G'}]}, 'Invented for its sound, borrowing the sound pattern of “aurum” and “ninja”. It carries no meaning.'],
    [{mechanism: 'sound', sources: [], sound_echo: ['control', 'context', 'contextual'], sound_echo_related: [{term: 'contextual', from: 'context'}]}, 'Invented for its sound, echoing your words “control” and “context” and “contextual” (related to your word “context”). It carries no meaning.'],
    [{mechanism: 'wordplay', sources: [{term: 'bike', kind: 'L'}], wordplay: {host: 'turnpike', swapped: 'pike'}}, 'A play on “turnpike”: your word “bike” replaces “pike”.'],
  ];
  for (const [x, want] of cases) { const got = plainExplainV1(x); ok(got === want, `${got} != ${want}`); ok(depth(got) <= 1, got); }
                                                                                  
  const old = plainExplainV1({mechanism: 'phrase', sources: [{term: 'iron', kind: 'D'}, {term: 'agent', kind: 'L'}], explain: '“iron” (naming word chosen for sound and imagery (no meaning link claimed)) + “agent” (your word), paired.'});
  ok(old === '“iron” (a naming word chosen for its sound) paired with your word “agent”.' && depth(old) === 1, old);
  const oldSound = plainExplainV1({mechanism: 'sound', sources: [], explain: 'Invented for its sound, using sounds from your words “control” and “context”, and from “contextual” (a dictionary relation of your word “context”); no meaning carried.'});
  ok(depth(oldSound) <= 1 && !/dictionary relation/.test(oldSound) && /It carries no meaning\.$/.test(oldSound), oldSound);
  for (const [x] of cases) ok(!/island|OEWN|formant|lineage|no meaning link claimed/.test(plainExplainV1(x)), 'developer words');
});
await t('2 check statuses: the six kinds, plain, never "available"', async () => {
  const V = (source, status, extra = {}) => checkViewV1({source, source_label: {domain_rdap: 'Domain registration', npm: 'npm packages', uspto: 'US trademarks (USPTO)'}[source], query: source === 'domain_rdap' ? 'bikella.com' : 'bikella', status, evidence: status === 'found' ? [{name: 'x'}] : [], ...extra});
  const reg = V('domain_rdap', 'found'), none = V('domain_rdap', 'no_result'), off = V('domain_rdap', 'unknown', {network: 'unreachable'}), bad = V('domain_rdap', 'unknown'), pkg = V('npm', 'found'), tmOff = V('uspto', 'unsupported'), tm = V('uspto', 'found'), test = V('domain_rdap', 'found', {fixture: true});
  ok(reg.cls === 'registered' && reg.label === 'Taken', JSON.stringify(reg));
  ok(none.cls === 'norecord' && none.label === 'Looks free' && /confirmed with a registrar/.test(none.detail), JSON.stringify(none));
  ok(off.cls === 'incomplete' && off.label === 'Unknown' && bad.label === 'Unknown' && V('npm', 'unknown', {network: 'unreachable'}).label === 'Not reached' && V('npm', 'unknown').label === 'Could not complete', `${off.label} ${bad.label}`);
  ok(pkg.cls === 'exists' && pkg.label === 'Package exists', pkg.label);
  ok(tmOff.cls === 'notchecked' && tmOff.label === 'Not searched' && /says nothing about trademarks/.test(tmOff.detail) && tmOff.link?.href === 'https://tmsearch.uspto.gov/' && tmOff.link.query === 'CM:"BIKELLA" AND LD:true', JSON.stringify(tmOff));
  ok(tm.cls === 'match' && /similar record/.test(tm.label), tm.label);
  ok(test.test_data && /\(test data\)$/.test(test.label), test.label);
  for (const v of [reg, none, off, bad, pkg, tmOff, tm, test]) ok(!/\bavailable\b/i.test(`${v.label} ${v.detail}`), `${v.label}: ${v.detail}`);
  const g = checkGroupsV1({findings: [{source: 'domain_rdap', query: 'x.com', status: 'found'}, {source: 'npm', query: 'x', status: 'no_result'}, {source: 'pypi', query: 'x', status: 'found', evidence: [{}]}, {source: 'uspto', query: 'x', status: 'unsupported'}, {source: 'web', query: 'x', status: 'unsupported'}]});
  ok(JSON.stringify(g.map(x => [x.label, x.text])) === JSON.stringify([['.com', 'taken'], ['Packages', 'exists on PyPI'], ['Trademarks', 'not searched']]), JSON.stringify(g));
});
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nime-studio-c6x-'));
const client = {async generate(a) { return {seed: 1, board_sha256: 'b' + a.page, timings_ms: {total_ms: 1}, notes: [], territories: [], territory_section: [], user_words: [],
  board: [{name: 'Bikella', key: 'bikella', mechanism: 'forms', mechanism_label: 'From your words', op: 'brand_suffix', explain: '“bike” (your word), with a brand ending.', sources: [{term: 'bike', kind: 'L', label: 'your word'}], warnings: [], rank: .9},
    {name: 'Oringa', key: 'oringa', mechanism: 'sound', mechanism_label: 'Invented', explain: 'Invented for its sound (sound pattern borrowed from “aurum” and “ninja”; no meaning carried).', sources: [{term: 'aurum', kind: 'G'}, {term: 'ninja', kind: 'G'}], warnings: [], rank: .8}].map(x => ({...x, key: x.key + (a.page || '')}))}; }};
const S = createStudioV1({dataRoot: dir, client, env: {NIME_RDAP_MOCK: '1'}, liveScreening: false});
let P = await S.createProject({brief: 'A bike bakery', domains: ['com']});
await t('3 the API sends a presented copy; the stored project keeps the engine\'s fields only', async () => {
  const pr = S.present(S.getProject(P.id)); ok(pr.boards[0].board[0].plain === 'Your word “bike”, with a brand ending.', pr.boards[0].board[0].plain);
  ok(!('plain' in S.getProject(P.id).boards[0].board[0]), 'plain stored'); ok(S.getProject(P.id).boards[0].board[0].op === 'brand_suffix', 'op kept for the plain sentence');
  S.favourite(P.id, {key: 'bikella', on: true}); const q = S.present(await S.screen(P.id, {keys: ['bikella']}));
  const s = q.screenings.bikella; ok(s && s.findings.every(f => f.view && f.view.label) && s.groups.length >= 2 && s.headline.includes('.com'), JSON.stringify(s.groups));
  ok(!('view' in S.getProject(P.id).screenings.bikella.findings[0]), 'view stored');
});
await t('4 exports: the shortlist and all names are distinct; the engine sentence keeps its own column', async () => {
  await S.more(P.id); const sl = S.exportCsv(P.id, {scope: 'shortlist'}), all = S.exportCsv(P.id, {scope: 'all'}), lines = c => c.trim().split('\r\n');
  ok(lines(sl).length === 2 && lines(all).length === 5, `${lines(sl).length} ${lines(all).length}`);
  ok(lines(sl)[0] === 'name,how_it_was_made,sources,warnings,screening_summary,domain_check,package_check,trademark_check,checked_at,shortlisted,engine_explanation,original_brief,original_settings,board_id,maybe', lines(sl)[0]);
  ok(lines(sl)[1].includes('"Your word “bike”, with a brand ending."') && lines(sl)[1].includes('"“bike” (your word), with a brand ending."') && /"trademarks? not searched|not searched"/i.test(lines(sl)[1]), lines(sl)[1]);
  ok(/,"no","/.test(lines(all)[2]), 'an unshortlisted name is marked'); ok(!/\(test data\) \(test data\)/.test(sl), 'test data said once');
  const src = await S.checkSources({}); ok(src.find(x => x.id === 'domain_rdap')?.state === 'test_data' && src.find(x => x.id === 'uspto')?.state === 'not_connected' && src.find(x => x.id === 'euipo')?.state === 'not_connected', JSON.stringify(src));
});
await t('5 design system: contrast in light and dark, element slots, brand rename limited to the brand', async () => {
  const L = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const C = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => p - q); return (y + .05) / (x + .05); };
  for (const m of ['light', 'dark']) { const T = TOKENS[m];
    for (const [fg, bg, min] of [['ink', 'canvas', 7], ['ink2', 'canvas', 7], ['muted', 'canvas', 4.5], ['muted', 'surface', 4.5], ['brand', 'surface', 4.5], ['brand', 'canvas', 4.5], ['brandInk', 'brand', 4.5], ['match', 'surface', 4.5], ['warn', 'surface', 4.5]])
      ok(C(T[fg], T[bg]) >= min, `${m} ${fg} on ${bg}: ${C(T[fg], T[bg]).toFixed(2)} < ${min}`); }
  for (const f of ['studio.html']) { const h = fs.readFileSync(path.join(HERE, '..', 'app', f), 'utf8'); ok(h.includes(DESIGN_SLOT) && h.includes(MARK_SLOT) && !/<!--[A-Z]+:/.test(h), `${f}: the slots must be elements`);
    const b = brandHtmlV1(h); ok(b.includes('id="design">:root{') && b.includes('<svg class="mark"'), f);
    const r = brandHtmlV1(h, {brand: {name: 'Quorvane'}}); ok(/<title>(Quorvane Studio|Advanced search · Namentum)<\/title>/.test(r) && r.includes('data-brand>Quorvane<'), `${f}: brand rename`); }
  ok(!/#2c6644|#2d6744|#86cf9d|#88cfa0/i.test(designCssV1()), 'no green in the design system');
});
await t('6 the report opens with a decision overview and says when no trademark register was searched', async () => {
  const s = await screenNameV1('Bikella', [domainAdapterV1({mock: '1'}), registerAdapterV1({id: 'uspto', label: 'US trademarks (USPTO)', limitations: 'x'}), registerAdapterV1({id: 'euipo', label: 'EU trademarks (EUIPO)', limitations: 'x'})]);
  const r = buildReportV2({project: {name: 'p', brief: 'b'}, names: [{name: 'Bikella', key: 'bikella', explain: '“bike” (your word), with a brand ending.', sources: [{term: 'bike', kind: 'L'}], op: 'brand_suffix', mechanism: 'forms'}], screenings: [s]});
  const i = k => r.html.indexOf(k); ok(i('id="overview"') > 0 && i('id="overview"') < i('id="cmp"') && i('id="cmp"') < i('id="names"'), 'overview first');
  ok(r.html.includes('No trademark register was searched for this report') && r.decision.trademark_register_searched === false, 'says no register was searched');
  ok(!r.json.comparison[0].reason.includes('no close trademark record in the sources searched'), r.json.comparison[0].reason);
  ok(r.html.includes('CM:&quot;BIKELLA&quot; AND LD:true') || r.html.includes('CM:"BIKELLA" AND LD:true'), 'the USPTO query to paste'); ok(!/>Nothing found</.test(r.html), 'old wording');
});
fs.rmSync(dir, {recursive: true, force: true});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
