#!/usr/bin/env node
                                                                                                                         
                                                                                           
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createStudioV1, DOMAIN_ENDINGS_V1} from './studio_local_v1.mjs';
import {loadAiV1} from './ai_switch_v1.mjs';
import {screenNameV1, domainAdapterV1, defaultRegisterAdaptersV1, buildReportV1, similarityV1, registerAdapterV1} from './screening/screening_v1.mjs';

let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok   ' + n); } catch (e) { fail++; console.log('FAIL ' + n + ': ' + String(e?.stack || e).split('\n').slice(0, 2).join(' | ')); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion'); }, eq = (a, b, m = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} expected ${JSON.stringify(b)} got ${JSON.stringify(a)}`); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nime-studio-'));
const stub = {calls: [], async generate(a) { this.calls.push(a); const base = a.focus?.mechanism === 'sound' ? 'Sono' : 'Forma'; return {seed: 1, board_sha256: 'x', timings_ms: {total_ms: 3}, notes: [], territories: a.packet ? [{id: 'T1', label: 'Fixture Workshop'}] : [],
  board: Array.from({length: 12}, (_, i) => `${base}${a.page}x${i}`).filter(n => !a.exclude.includes(n.toLowerCase())).map(n => ({name: n, key: n.toLowerCase(), mechanism: base === 'Sono' ? 'sound' : 'forms', mechanism_label: 'Made from your words', explain: 'x', sources: [{term: 'ledger', kind: 'L', label: 'your word'}], warnings: []})),
  territory_section: a.packet ? [{name: 'Anvilia', key: 'anvilia', mechanism: 'territory', mechanism_label: 'From the territory “Fixture Workshop”', explain: 'x', sources: [{term: 'anvil', kind: 'S', authority: 'suggested_territory', provider: 'fixture'}], warnings: []}] : [], user_words: []}; }};
const env = {NIME_RDAP_MOCK: 'unknown'};
const S = createStudioV1({dataRoot: dir, client: stub, env, liveScreening: false});

await t('brief validation: too short, too long, bad ideas filtered', async () => { for (const b of ['', 'ab', 'x'.repeat(2001)]) { let e = null; try { await S.createProject({brief: b}); } catch (x) { e = x; } ok(e && e.http === 400, b.slice(0, 5)); } });
let P;
await t('create project -> first board; more excludes shown names; avoid adds a word', async () => {
  P = await S.createProject({brief: 'expense tracking for freelancers', ideas: 'ledger, <b>, coin', avoid: 'cheap'}); eq(P.ideas, ['ledger', 'coin']); eq(P.avoid, ['cheap']); eq(P.boards.length, 1);
  P = await S.more(P.id); eq(stub.calls.at(-1).exclude.length, 12); P = await S.avoidWord(P.id, {word: 'Fast'}); ok(P.avoid.includes('fast'));
  let e; try { await S.avoidWord(P.id, {word: 'two words!'}); } catch (x) { e = x; } eq(e?.code, 'bad_word');
});
await t('more like this focuses on the name\'s source word', async () => { const k = P.boards[0].board[0].key; await S.moreLike(P.id, {key: k}); eq(stub.calls.at(-1).focus, {source: 'ledger'}); });
await t('favourites: add, remove, unknown name 404', async () => { const k = P.boards[0].board[1].key; P = S.favourite(P.id, {key: k}); eq(P.favourites.length, 1); P = S.favourite(P.id, {key: k, on: false}); eq(P.favourites.length, 0); let e; try { S.favourite(P.id, {key: 'nope'}); } catch (x) { e = x; } eq(e?.http, 404); });
await t('project ids cannot traverse paths', async () => { for (const id of ['../../etc/passwd', 'p_..', 'p_0123456789abcdeg']) { let e; try { S.getProject(id); } catch (x) { e = x; } eq(e?.http, 404, id); } });
await t('the AI provider is off: no provider method, also with an API key, a choice and a consent saved by an earlier version; nothing it stored is shown', async () => {
  eq(await loadAiV1(), null); const d = path.join(dir, 'ai off'), T = createStudioV1({dataRoot: d, client: stub, env: {...env, NIME_ANTHROPIC_API_KEY: 'sk-test'}, ai: await loadAiV1(), liveScreening: false});
  fs.writeFileSync(path.join(d, 'studio', 'settings.json'), JSON.stringify({provider: 'anthropic', consent: {granted: true, provider: 'anthropic', scope: 'naming_brief', granted_at: 'x'}, domains: ['com', 'shop']}));
  for (const m of ['providerStatus', 'setProvider', 'setConsent', 'territories', 'outsideNames']) eq(typeof T[m], 'undefined', m);
  const q = await T.createProject({brief: 'expense tracking'}), f = path.join(d, 'studio', 'projects', `${q.id}.json`), old = JSON.parse(fs.readFileSync(f)); old.outside = [{name: 'Alienname', key: 'alienname', mechanism: 'outside', check: 'checked', sources: [], warnings: []}]; old.boards[0].territory_section = [{name: 'Anvilia', key: 'anvilia', mechanism: 'territory', sources: [], warnings: []}]; fs.writeFileSync(f, JSON.stringify(old));
  ok(!/Alienname|Anvilia/.test(JSON.stringify(T.present(T.getProject(q.id)))), 'shown'); await T.more(q.id); eq(stub.calls.at(-1).packet, null); eq(stub.calls.at(-1).history, null); eq(JSON.parse(fs.readFileSync(f)).outside.length, 1, 'the saved file lost something');
});
await t('.shop is not offered; an older project that has it opens, works, and does not show, check or export it', async () => {
  let e; try { await S.createProject({ideas: ['bread', 'dawn'], domains: ['com', 'shop']}); } catch (x) { e = x; } eq(e?.code, 'bad_options'); ok(!DOMAIN_ENDINGS_V1.includes('shop') && DOMAIN_ENDINGS_V1.length === 9, DOMAIN_ENDINGS_V1.join());
  const d = path.join(dir, 'shop'), asked = [], T = createStudioV1({dataRoot: d, client: stub, env, liveScreening: false, screeningOverride: [{id: 'domain_rdap', label: 'x', kind: 'fixture', async check(n, only) { asked.push(...only); return only.map(x => ({source: 'domain_rdap', query: `${n.toLowerCase()}.${x}`, status: 'found', evidence: []})); }}]});
  for (const [name, domains] of [['with .com', ['com', 'shop']], ['only .shop', ['shop']], ['nothing ticked', []]]) {
    const q = await T.createProject({ideas: ['bread', 'dawn'], domains: ['com']}); await T.waitForDomains(); const f = path.join(d, 'studio', 'projects', `${q.id}.json`), old = JSON.parse(fs.readFileSync(f)), k = old.boards[0].board[0]; old.domains = domains; old.boards[0].provenance.domains = domains;
    for (const x of old.boards[0].board) old.screenings[x.key].findings.push({source: 'domain_rdap', query: `${x.key}.shop`, status: 'unknown', evidence: []}); old.boards[0].domain_check.state = 'interrupted'; fs.writeFileSync(f, JSON.stringify(old)); asked.length = 0;
    let p = T.getProject(q.id); eq(p.domains, domains.filter(x => x !== 'shop'), name); T.favourite(q.id, {key: k.key}); await T.updateBrief(q.id, {domains: p.domains}); await T.more(q.id, {ideas: ['bread', 'dawn']}); await T.screen(q.id, {again: true}); await T.waitForDomains(); p = T.getProject(q.id);
    ok(!asked.includes('shop'), `${name}: asked`); const r = T.report(q.id); for (const [w, x] of Object.entries({page: JSON.stringify(T.present(p)), csv: T.exportCsv(q.id, {scope: 'all'}), report: r.html, 'report data': JSON.stringify(r.json)})) ok(!/\bshop\b/.test(x), `${name}: .shop in the ${w}`); ok(JSON.stringify(T.present(p)).includes(`${k.key}.com`), `${name}: .com is gone`); }
});
await t('screening: UNKNOWN domains and unconnected registers never summarise as clear', async () => {
  const s = await screenNameV1('Forma0x1', [domainAdapterV1({mock: 'unknown'}), ...defaultRegisterAdaptersV1()]); eq(s.summary.level, 'incomplete'); ok(s.findings.every(f => ['unknown', 'unsupported'].includes(f.status)));
  ok(!/\b(clear|available)\b/i.test(s.summary.text)); ok(s.findings.every(f => f.source && f.query && f.checked_at && f.limitations));
});
await t('screening: fixture register data is marked as fixture everywhere it appears', async () => {
  const ad = registerAdapterV1({id: 'uspto', label: 'US', fixture: {forma: [{mark: 'FORMA', serial: '00000000'}]}, limitations: 'x'}); const s = await screenNameV1('Forma', [ad]); eq(s.findings[0].status, 'found'); ok(s.findings[0].fixture); eq(s.fixture_sources, ['uspto']);
  const r = buildReportV1({project: {name: 'p', brief: 'b'}, names: [{name: 'Forma', key: 'forma', explain: 'e'}], screenings: [s]}); ok(/\(test data\)/.test(r.html) && /not a trademark clearance/i.test(r.html) && r.json.sha256);
});
await t('similarity is deterministic and sound-aware', async () => { ok(similarityV1('Kwikly', 'Quickly') > .8); ok(similarityV1('Forma', 'Zephyr') < .4); eq(similarityV1('Lexa', 'Lexa'), 1); });
await t('screen + report + CSV through the studio (UNKNOWN kept, CSV escapes quotes)', async () => {
  P = S.favourite(P.id, {key: P.boards[0].board[2].key}); P = await S.screen(P.id, {}); const s = Object.values(P.screenings)[0]; eq(s.summary.level, 'incomplete');
  const r = S.report(P.id); ok(/Shortlist report/.test(r.html) && /Unknown|Not checked/.test(r.html)); const csv = S.exportCsv(P.id); ok(csv.startsWith('name,how_it_was_made') && /incomplete|Nothing found|not checked/i.test(csv));
});
                                                                                                 
const like = async ({rows, ideas = 'bread, dawn', brief = '', key = 'knead', change = null, ...o}) => {
  const row = (name, mechanism, ...from) => ({name, key: name.toLowerCase(), mechanism, mechanism_label: 'x', explain: 'x', warnings: [], sources: from.map(f => f[0] === '=' ? {term: f.slice(1), kind: 'L', authority: 'your_idea'} : f === '~' ? {term: 'z', kind: 'G'} : {term: 't', kind: 'I', from: f})});
  const calls = [], c = {async generate(a) { calls.push(a); const list = calls.length === 1 ? [['Knead', 'idea', 'bread'], ['Breadlark', 'pair', '=bread', 'dawn'], ['Zuvo', 'sound', '~']] : rows(a); return {seed: 1, board_sha256: `h${calls.length}`, timings_ms: {total_ms: 2}, notes: [], territories: [], territory_section: [], user_words: [], board: list.map(x => row(...x)).filter(x => !a.exclude.includes(x.key))}; }};
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'nime-like-')), s = createStudioV1({dataRoot: d, client: c, env, liveScreening: false}); let p = await s.createProject({brief, ideas, ...o}); if (change) await s.updateBrief(p.id, change); calls.length = 1; p = await s.moreLike(p.id, {key}); fs.rmSync(d, {recursive: true, force: true}); const b = p.boards.at(-1); return {b, names: b.board.map(x => x.name), asked: calls.slice(1)}; };
const many = (w, from, kind = 'idea', n = 12) => Array.from({length: n}, (_, i) => [`${w}${'abcdefghijkl'[i]}`, kind, from]);
await t('more like this: first the names of the same source word, then names of the keyword behind it, the same kind first; other names are left out; the title has the name', async () => {
  const r = await like({avoid: 'cheap', direction: 'close', maxLetters: 8, rows: a => a.focus ? [['Kneadery', 'forms', 'bread']] : a.ideas.join() === 'bread' ? [['Crustpan', 'pair', 'bread'], ['Sunup', 'idea', 'dawn'], ['Kneadery', 'forms', 'bread'], ['Granary', 'idea', 'bread'], ['Millstone', 'idea', '=bread']] : []});
  eq(r.names, ['Kneadery', 'Granary', 'Millstone', 'Crustpan']); eq(r.asked.length, 2); const a = r.asked[1]; eq([a.input, a.ideas, a.focus, a.page, a.avoid, a.direction, a.maxLetters], ['bread', ['bread'], null, 1, ['cheap'], 'close', 8]); ok(['knead', 'breadlark', 'zuvo', 'kneadery'].every(k => a.exclude.includes(k)), 'names already shown'); eq([r.b.kind, r.b.focus.like], ['more_like', 'Knead']);
  const w = await like({brief: 'a small bakery', rows: () => []}); eq(w.asked[1].input, 'a small bakery', 'the description'); });
await t('more like this: a name of two keywords uses both, one after the other; at most ten names', async () => {
  const r = await like({key: 'breadlark', rows: a => a.focus ? [] : a.ideas[0] === 'bread' ? many('Loaf', 'bread') : many('Sun', 'dawn')}); eq(r.asked.slice(1).map(a => a.ideas), [['bread'], ['dawn']]); eq([r.names.length, r.names.filter(n => n.startsWith('Loaf')).length], [10, 5]);
  const s = await like({key: 'breadlark', rows: a => a.focus ? [] : a.ideas[0] === 'bread' ? many('Loaf', 'bread') : many('Sun', 'dawn', 'idea', 2)}); eq([s.names.length, s.names.filter(n => n.startsWith('Loaf')).length], [10, 8], 'the first keyword fills what the second leaves'); });
await t('more like this: a word to avoid is not used as the keyword; a sound name keeps its own method; fewer than 4 names are filled like More names', async () => {
  const r = await like({change: {ideas: 'dawn', avoid: 'bread'}, rows: a => a.focus ? [] : many('Sun', 'dawn')}); ok(r.asked.every(a => a.ideas.join() === 'dawn' && a.avoid.includes('bread')), 'asked for the word to avoid'); eq(r.names.length, 10);
  const s = await like({key: 'zuvo', rows: a => a.focus ? [['Zuvi', 'sound', '~']] : many('Loaf', 'bread')}); eq(s.asked.map(a => a.focus), [{mechanism: 'sound'}, null]); eq([s.names[0], s.names.length, s.asked[1].ideas], ['Zuvi', 10, ['bread', 'dawn']]);
  const u = await like({key: 'zuvo', rows: a => a.focus ? many('Zuv', '~', 'sound', 4) : []}); eq(u.asked.length, 1, 'four sound names are enough'); });
fs.rmSync(dir, {recursive: true, force: true});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
