#!/usr/bin/env node
                                                                                                                                           
                                                                                                                                         
import assert from 'node:assert/strict';
import {euipoAdapterV1, euipoQueryV1, EUIPO_ENDED_STATUSES} from './sources_v2.mjs';
import {screenNameV1} from './screening_v1.mjs';
import {buildReportV2, plainRecordStateV1} from './report_v2.mjs';
let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log('ok  ', n); } catch (e) { fail++; console.log('FAIL', n, '|', String(e.stack || e).split('\n').slice(0, 2).join(' | ')); } };
const rec = (words, status, n, extra = {}) => ({applicationNumber: String(n), wordMarkSpecification: words === null ? undefined : {verbalElement: words}, status, niceClasses: [9, 42], applicationDate: '2021-03-04', ...extra});
function fakeEuipo({total = 37, list = [], searchStatus = 200, retryAfter = null, log = []} = {}) {
  return async (url, opt = {}) => { log.push({url: String(url), method: opt.method || 'GET', headers: opt.headers || {}});
    const headers = {get: k => k.toLowerCase() === 'retry-after' && retryAfter ? String(retryAfter) : null};
    if (/accessToken/.test(url)) return {status: 200, headers, json: async () => ({access_token: 'fixture-token', expires_in: 600})};
    if (searchStatus !== 200) return {status: searchStatus, headers, json: async () => ({})};
    return {status: 200, headers, json: async () => ({trademarks: list, totalElements: total, size: 20, page: 0})}; };
}
const LIST = [rec('LUMETRA', 'REGISTERED', 18000001), rec('LUMETRA LABS', 'EXPIRED', 18000002), rec('LUMETRAX', 'WITHDRAWN', 18000003), rec(null, 'REGISTERED', 18000004, {markFeature: 'FIGURATIVE'}),
  ...Array.from({length: 16}, (_, i) => rec(`LUMETRA ${i}`, i % 4 ? 'REGISTERED' : 'REFUSED', 18000010 + i))];
await t('without approved credentials EUIPO is not connected: nothing is searched', async () => { const a = euipoAdapterV1({clientId: '', clientSecret: ''}); assert.equal(a.kind, 'unsupported'); const [f] = await a.check('Lumetra'); assert.equal(f.status, 'unsupported'); });
await t('a name with spaces is searched with its spaces (quoted RSQL) and as one word', async () => {
  assert.equal(euipoQueryV1('Blue Bird'), 'wordMarkSpecification.verbalElement=="*Blue Bird*",wordMarkSpecification.verbalElement==*bluebird*');
  assert.equal(euipoQueryV1('Lumetra'), 'wordMarkSpecification.verbalElement==*lumetra*');
  const log = []; await euipoAdapterV1({clientId: 'id', clientSecret: 'secret', fetchImpl: fakeEuipo({list: [], total: 0, log})}).check('Blue Bird');
  const q = decodeURIComponent(log[1].url.split('query=')[1].split('&')[0]); assert.ok(q.includes('"*Blue Bird*"'), q); assert.equal(log[1].headers['X-IBM-Client-Id'], 'id'); assert.equal(log[1].headers.authorization, 'Bearer fixture-token'); });
await t('totals come from totalElements; ended register statuses are not counted as possibly live', async () => {
  const [f] = await euipoAdapterV1({clientId: 'id', clientSecret: 's', fetchImpl: fakeEuipo({list: LIST, total: 37})}).check('Lumetra');
  assert.equal(f.status, 'found'); assert.equal(f.totals.similar, 37); assert.equal(f.totals.complete, true, 'totalElements is an exact count'); assert.equal(f.totals.unread, 37 - LIST.length);
  const endedShown = LIST.filter(x => EUIPO_ENDED_STATUSES.includes(x.status)).length; assert.equal(f.totals.without_end_date, LIST.length - endedShown + (37 - LIST.length), JSON.stringify(f.totals));
  const exp = f.evidence.find(e => e.application_number === '18000002'); assert.equal(exp.ended_by_register_status, 'EXPIRED'); assert.equal(plainRecordStateV1(exp).kind, 'ended'); assert.equal(plainRecordStateV1(exp).label, 'Ended in the register');
  const reg = f.evidence.find(e => e.application_number === '18000001'); assert.ok(!reg.ended_by_register_status); });
await t('a figurative mark without words shows its mark feature, never an empty name', async () => {
  const [f] = await euipoAdapterV1({clientId: 'id', clientSecret: 's', fetchImpl: fakeEuipo({list: LIST, total: 37})}).check('Lumetra'); const fig = f.evidence.find(e => e.application_number === '18000004');
  assert.equal(fig.mark, '(figurative mark without words)'); assert.equal(fig.mark_feature, 'FIGURATIVE'); });
await t('a 429 is a temporary failure that keeps EUIPO\'s Retry-After', async () => {
  const [f] = await euipoAdapterV1({clientId: 'id', clientSecret: 's', fetchImpl: fakeEuipo({searchStatus: 429, retryAfter: 30})}).check('Lumetra');
  assert.equal(f.status, 'retryable_error'); assert.match(f.limitations, /wait 30 seconds/); });
await t('the report reads an EUIPO match as a possible trademark conflict, with "at least" counts and no fixture shown as a real search', async () => {
  const s = await screenNameV1('Lumetra', [euipoAdapterV1({clientId: 'id', clientSecret: 's', fetchImpl: fakeEuipo({list: LIST, total: 37})})]);
  const r = buildReportV2({screenings: [s]}); assert.equal(r.json.comparison[0].group, 'Possible trademark conflict');
  assert.ok(r.decision.trademark_register_searched); assert.match(r.decision.names[0].facts[0].text, /^37 similar trademark records in EU trademarks \(EUIPO\)/);
  assert.match(r.html, /Look first: close trademark records/); });
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
