#!/usr/bin/env node
                                                                                                                                                 
                                                                         
                                                                                         
                                                                                                                                              
                                                                                                                                                    
                                                                                                                                             
import '../runtime/env_names_v1.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import {fileURLToPath} from 'node:url';

const {stdout, stderr} = process, write = stdout.write.bind(stdout);
stdout.write = (...a) => stderr.write(...a);                                         
const tell = s => new Promise(r => stderr.write(s + '\n', r));                                                                     
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) { await tell(`Namentum needs Node.js 22.13 or newer. This is ${process.versions.node}. Install the newest one from https://nodejs.org.`); process.exit(1); }
const {validateBriefV1, noKeywordV1, DOMAIN_ENDINGS_V1, MAX_KEYWORDS} = await import('../studio/studio_local_v1.mjs'), {plainExplainV1, cautionText} = await import('../studio/plain_v1.mjs');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'VERSION.json'), 'utf8')).version;
const PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'], ENDINGS = [...DOMAIN_ENDINGS_V1], USUAL = ['com', 'ai', 'app', 'dev'], LETTERS = [6, 8, 12];
const NOTE = '"Looks free" means that the registry has no record of the domain; only a registrar can confirm it. "Unknown" means that there was no clear answer; it is never "free". This is not a trademark check.', TEST = 'These are test answers, not real checks.';

const words = {type: 'array', items: {type: 'string', maxLength: 40}}, endings = {type: 'array', items: {type: 'string', enum: ENDINGS}, uniqueItems: true}, annotations = {readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true};
const TOOLS = [
  {name: 'suggest_names', title: 'Suggest names', description: 'Make names for a product, company, app, package or project from one or two short keywords. Runs on this computer; nothing is sent anywhere unless check_domains is given. Every name says how it was made. Two short, concrete words work best: what it is and how it should feel, for example ["bread","dawn"]. For more names, call again with other keywords, or with the names already seen in exclude. The first list takes about 15 seconds, later ones a few seconds.',
    inputSchema: {type: 'object', additionalProperties: false, required: ['keywords'], properties: {
      keywords: {...words, minItems: 1, maxItems: MAX_KEYWORDS, description: 'One to five words with the letters a to z. The first two count most.'},
      what_is_it: {type: 'string', maxLength: 300, description: 'Optional: what is being named, in a few words. It helps to pick the right meaning.'},
      avoid: {...words, maxItems: 20, description: 'Words that must not appear in the names.'},
      exclude: {...words, maxItems: 200, description: 'Names already seen.'},
      max_letters: {type: 'integer', enum: LETTERS, description: 'Longest allowed name.'},
      check_domains: {...endings, description: 'Optional: look these endings up for every name. Uses the internet and takes longer.'}}}, annotations},
  {name: 'check_names', title: 'Check names', description: 'Look up whether domains and npm and PyPI packages with these exact names exist. Uses the internet: the names are sent to the registries. ' + NOTE,
    inputSchema: {type: 'object', additionalProperties: false, required: ['names'], properties: {
      names: {...words, minItems: 1, maxItems: 10}, endings: {...endings, description: `Domain endings. Default: ${USUAL.join(', ')}.`},
      packages: {type: 'boolean', description: 'Also check npm and PyPI. Default: true.'}}}, annotations},
];

class Bad extends Error {}                                                                   
const W = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const known = (a, tool) => { if (typeof a !== 'object' || a === null || Array.isArray(a)) throw new Bad('The input must be an object.'); const ok = Object.keys(TOOLS.find(t => t.name === tool).inputSchema.properties), no = Object.keys(a).find(k => !ok.includes(k)); if (no) throw new Bad(`Unknown input "${no.slice(0, 40)}". Use: ${ok.join(', ')}.`); };
function list(v, what, max, need = 0) {
  if (v === undefined) v = [];
  if (!Array.isArray(v) || v.some(x => typeof x !== 'string' || x.length > 40)) throw new Bad(`${what} must be a list of texts of up to 40 characters.`);
  v = [...new Set(v.map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean))];
  if (v.length < need || v.length > max) throw new Bad(`${what}: give ${need} to ${max}.`); return v;
}
                                                                                
const usable = (v, what) => { for (const x of v) if (!/^[a-z][a-z' -]{1,30}$/i.test(x)) throw new Bad(`${what}, “${x}”: ${noKeywordV1([x])}`); return v; };
const ends = (v, d) => { if (v === undefined) return d; if (!Array.isArray(v) || v.some(x => !ENDINGS.includes(x))) throw new Bad(`Domain endings: choose from ${ENDINGS.join(', ')}.`); return ENDINGS.filter(t => v.includes(t)); };

let client = null, screening = null, registry = null, packages = null;
async function engine() { const {createFastClientV1} = await import('../studio/naming/fast_client.mjs'); return client ||= createFastClientV1({nimeRoot: ROOT, cwd: os.tmpdir(), idleMs: 10 * 60 * 1000}); }
const WORDS = {found: 'taken', no_result: 'looks free'}, PACKAGE = {found: 'exists', no_result: 'not found'};
                                                                                                                                               
async function domains(names, tlds, gone) {
  screening ||= await import('../studio/screening/screening_v1.mjs'); registry ||= screening.domainAdapterV1({tlds: ENDINGS, mock: process.env.NIME_RDAP_MOCK || ''});
  const out = new Map(names.map(n => [n, Object.fromEntries(tlds.map(t => ['.' + t, 'unknown']))])), servers = new Map(); let test = false;
  for (const t of tlds) { const k = await registry.lane(t); servers.set(k, [...(servers.get(k) || []), t]); }
  await Promise.all([...servers.values()].map(async ts => { for (const t of ts) for (const n of names) { if (gone()) return; const [f] = await registry.check(n, [t]).catch(() => []); test ||= !!f?.fixture; out.get(n)['.' + t] = WORDS[f?.status] || 'unknown'; } }));
  return {of: n => out.get(n), test};
}
async function packagesOf(names, gone) {
  screening ||= await import('../studio/screening/screening_v1.mjs'); packages ||= screening.packageAdapterV1(); const out = new Map();
  for (const n of names) { if (gone()) break; const found = await packages.check(W(n)).catch(() => []); out.set(n, Object.fromEntries([['npm', 'npm'], ['PyPI', 'pypi']].map(([label, id]) => [label, PACKAGE[found.find(f => f.source === id)?.status] || 'unknown']))); }
  return out;
}
const say = d => { const of = s => Object.entries(d).filter(x => x[1] === s).map(x => x[0]).join(' '); return ['looks free', 'taken', 'exists', 'not found', 'unknown'].filter(of).map(s => `${s[0].toUpperCase()}${s.slice(1)}: ${of(s)}.`).join(' '); };

async function suggest(a, gone) {
  known(a, 'suggest_names');
  const keywords = usable(list(a.keywords, 'Keywords', MAX_KEYWORDS, 1), 'Keyword'), avoid = usable(list(a.avoid, 'Words to avoid', 20), 'Word to avoid'), exclude = list(a.exclude, 'Names to exclude', 200).map(W).filter(Boolean), tlds = ends(a.check_domains, []);
  if (a.what_is_it !== undefined && (typeof a.what_is_it !== 'string' || a.what_is_it.length > 300)) throw new Bad('what_is_it must be a text of up to 300 characters.');
  if (a.max_letters !== undefined && !LETTERS.includes(a.max_letters)) throw new Bad(`max_letters must be ${LETTERS.join(', ')}.`);
  const b = validateBriefV1({brief: a.what_is_it, ideas: keywords, avoid, maxLetters: a.max_letters || 0});
  const r = await (await engine()).generate({input: b.brief || b.ideas.join(' '), ideas: b.ideas, avoid: b.avoid, exclude, page: exclude.length ? 1 : 0, direction: b.direction, maxLetters: b.maxLetters});
  const names = r.board.map(x => ({name: x.name, how: plainExplainV1(x), ...(x.warnings?.length ? {cautions: x.warnings.map(cautionText)} : {})})), d = tlds.length && names.length && !gone() ? await domains(names.map(x => x.name), tlds, gone) : null;
  if (d) for (const x of names) x.domains = d.of(x.name);
  const text = names.length ? names.map((x, i) => `${i + 1}. ${x.name}: ${x.how}${x.domains ? ' ' + say(x.domains) : ''}${x.cautions ? ` Caution: ${x.cautions.join('; ')}.` : ''}`).join('\n') : 'No names fit. Try other keywords, a longer name or fewer words to avoid.';
  return {text: [text, ...(d ? [NOTE] : []), ...(d?.test ? [TEST] : [])].join('\n\n'), data: {names, ...(d?.test ? {test_answers: true} : {})}};
}
async function check(a, gone) {
  known(a, 'check_names');
  const names = list(a.names, 'Names', 10, 1), tlds = ends(a.endings, USUAL); if (names.some(n => !W(n))) throw new Bad('A name must have letters from a to z or digits.');
  if (a.packages !== undefined && typeof a.packages !== 'boolean') throw new Bad('packages must be true or false.');
  if (!tlds.length && a.packages === false) throw new Bad('Give at least one domain ending, or check the packages.');
  const [d, p] = await Promise.all([tlds.length ? domains(names, tlds, gone) : null, a.packages === false ? null : packagesOf(names, gone)]);
  const rows = names.map(name => ({name, ...(d ? {domains: d.of(name)} : {}), ...(p?.get(name) ? {packages: p.get(name)} : {})}));
  return {text: [rows.map(x => `${x.name}.${x.domains ? ` Domains: ${say(x.domains)}` : ''}${x.packages ? ` Packages: ${say(x.packages)}` : ''}`).join('\n'), NOTE, ...(d?.test ? [TEST] : [])].join('\n\n'), data: {names: rows, ...(d?.test ? {test_answers: true} : {})}};
}
const RUN = {suggest_names: suggest, check_names: check};
const problem = e => { if (e instanceof Bad || e?.http === 400) return e.message; stderr.write(`Namentum: ${e?.stack || e}\n`); return /hash mismatch/i.test(e?.message) ? 'Some Namentum files were changed or damaged. Install Namentum again.' : 'Namentum could not finish this. Try again.'; };

let closing = null;
const end = (code = 0) => closing ||= (async () => { setTimeout(() => process.exit(code), 3000).unref(); try { await client?.stop(); } catch {} process.exit(code); })();
const send = m => { if (!closing) write(JSON.stringify({jsonrpc: '2.0', ...m}) + '\n'); };
const cancelled = new Set(), open = new Set();
async function handle(m) {
  if (Array.isArray(m)) { await Promise.all(m.map(handle)); return; }
  const id = m?.id, reply = result => { if (id !== undefined && !cancelled.has(id)) send({id, result}); }, fail = (code, message) => { if (id !== undefined) send({id, error: {code, message}}); };
  if (m?.jsonrpc !== '2.0' || typeof m.method !== 'string') { if (!(m && ('result' in Object(m) || 'error' in Object(m)))) send({id: id ?? null, error: {code: -32600, message: 'Not a valid request.'}}); return; }
  switch (m.method) {
    case 'initialize': { const v = m.params?.protocolVersion; return reply({protocolVersion: PROTOCOLS.includes(v) ? v : PROTOCOLS[0], capabilities: {tools: {}}, serverInfo: {name: 'namentum', title: 'Namentum', version: VERSION}, instructions: 'Namentum makes names from one or two short keywords and says how each was made. Use suggest_names first, then check_names for the few best. ' + NOTE}); }
    case 'ping': return reply({});
    case 'tools/list': return reply({tools: TOOLS});
    case 'notifications/cancelled': if (open.has(m.params?.requestId)) cancelled.add(m.params.requestId); return;
    case 'tools/call': { const run = Object.hasOwn(RUN, m.params?.name) ? RUN[m.params.name] : null; if (!run) return fail(-32602, `There is no tool called ${String(m.params?.name).slice(0, 60)}.`);
      open.add(id); try { const r = await run(m.params.arguments ?? {}, () => !!closing || cancelled.has(id)); reply({content: [{type: 'text', text: r.text}], structuredContent: r.data}); } catch (e) { if (!closing) reply({isError: true, content: [{type: 'text', text: problem(e)}]}); } finally { open.delete(id); cancelled.delete(id); } return; }
    default: if (!m.method.startsWith('notifications/')) fail(-32601, 'Not supported.');
  }
}

if (process.argv[2] === '--try') {
  let code = 0; try { const keywords = process.argv.slice(3); await tell((await suggest({keywords: keywords.length ? keywords : ['bread', 'dawn']}, () => false)).text); } catch (e) { await tell(problem(e)); code = 1; }
  await end(code);
} else {
  readline.createInterface({input: process.stdin}).on('line', l => { if (!l.trim()) return; let m; try { m = JSON.parse(l); } catch { return send({id: null, error: {code: -32700, message: 'Not valid JSON.'}}); } handle(m); }).on('close', () => end());
  stdout.on('error', () => end()); stderr.on('error', () => {}); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => end());
}
