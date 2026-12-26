                                                                                                                                 
                                                                                                                                         
                                                                                                                                                 
                                                                                                                                                            
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {inventedTermContextV2,inventedTermHazardV2} from './naming/invented_term_safety_v2.mjs';
import {screenNameV1, screeningRecordV1, domainAdapterV1, packageAdapterV1, evidenceSourcesV2} from './screening/screening_v1.mjs';
import {buildReportV2} from './screening/report_v2.mjs';
import {plainExplainV1, plainSourceRoleV1, checkViewV1, checkGroupsV1, checkHeadlineV1, cautionText} from './plain_v1.mjs';
import {fileURLToPath} from 'node:url';
import {c6lVisibleTermContextV1, c6lVisibleTermHazardV1, c6lUserWordCautionsV1} from '../engine/src/lib/c6l_visible_term_safety_v1.mjs';
                                                                                                                                             
                                                                                                                                              
const ENGINE_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'engine');
                                                                                                                                                     
let c6lHostCtx = null; const c6lHost = (n, p = null) => {const ctx=c6lHostCtx||(c6lHostCtx=c6lVisibleTermContextV1({root:ENGINE_ROOT})),opt=p?{userWords:[p.brief,...(p.ideas||[])]}:{};return c6lVisibleTermHazardV1(n,ctx,opt)||inventedTermHazardV2(n,inventedTermContextV2(ENGINE_ROOT,ctx),opt);};

const W = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const nowIso = () => new Date().toISOString();
function writeJsonAtomic(p, obj) { fs.mkdirSync(path.dirname(p), {recursive: true}); const t = `${p}.${process.pid}.tmp`; fs.writeFileSync(t, JSON.stringify(obj, null, 1)); fs.renameSync(t, p); }
const readJson = (p, d = null) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return d; } };
export class StudioError extends Error { constructor(code, message, http = 400) { super(message); this.code = code; this.http = http; } }

                                                                                                                                               
                                                                         
export const MAX_KEYWORDS = 5;
                                                                                                                                                          
                                                                                                                                          
export const DOMAIN_ENDINGS_V1 = Object.freeze(['com', 'ai', 'app', 'dev', 'net', 'org', 'tech', 'xyz', 'store']);
                                                                                                                       
export const titleOfV1 = p => String(p?.brief || '').trim() || (p?.ideas || []).join(' + ');
                                                                                                    
const engineInput = p => p.brief || p.ideas.join(' ');
                                                                                                                          
export const splitKeywordsV1 = t => [...new Set(String(t ?? '').split(/,/.test(String(t ?? '')) ? ',' : /\s+/).map(x => x.replace(/\s+/g, ' ').trim().toLowerCase()).filter(Boolean))];
const endingOf = f => f.source === 'domain_rdap' ? String(f.query || '').split('.').pop().toLowerCase() : '';
const answered = f => f.status === 'found' || f.status === 'no_result';
                                                                                                                               
export function noKeywordV1(typed) {
  const w = typed.map(x => String(x).trim()).filter(Boolean);
  return !w.length ? 'Type at least one keyword.' : w.every(x => !/\p{L}/u.test(x)) ? 'Use words with letters.' : w.some(x => x.length > 31) ? 'That word is too long.' : 'Use whole words with the letters a to z.';
}
export function validateBriefV1(b = {}, {had = 0} = {}) {
  const brief = String(b.brief ?? '').replace(/\s+/g, ' ').trim();
  if (brief.length > 2000) throw new StudioError('brief_too_long', 'Keep the description under 2,000 characters.');
  const list = (x, n) => (Array.isArray(x) ? x : String(x || '').split(',')).map(s => String(s).trim().toLowerCase()).filter(s => /^[a-z][a-z' -]{1,30}$/.test(s)).slice(0, n);
  const direction=b.direction??'balanced', maxLetters=Number(b.maxLetters??0);
  if(!['balanced','close','evocative'].includes(direction)||![0,6,8,12].includes(maxLetters))throw new StudioError('bad_options','Choose one of the offered naming options.');
  const domains=b.domains??[];
  if(!Array.isArray(domains)||domains.some(t=>!DOMAIN_ENDINGS_V1.includes(t)))throw new StudioError('bad_options','Choose from the domain endings offered.');
  const ideas = list(Array.isArray(b.ideas) ? b.ideas : splitKeywordsV1(b.ideas), 60);
  if (ideas.length > Math.max(MAX_KEYWORDS, had)) throw new StudioError('too_many_keywords', `Use up to ${MAX_KEYWORDS} keywords. Put a longer text in the line below.`);
  if (!ideas.length && !brief) throw new StudioError('brief_too_short', noKeywordV1(Array.isArray(b.ideas) ? b.ideas : splitKeywordsV1(b.ideas)));
  if (!ideas.length && brief.length < 3) throw new StudioError('brief_too_short', 'Type at least one keyword, or a longer description.');
  return {brief, ideas, avoid: list(b.avoid, 20), direction,maxLetters,domains:DOMAIN_ENDINGS_V1.filter(t=>domains.includes(t)), name: String(b.name || '').trim().slice(0, 80) || titleOfV1({brief, ideas}).slice(0, 48)};
}

export function createStudioV1({dataRoot, client, env = process.env, ai = null, providerOverride = null, screeningOverride = null, liveScreening = true}) {
  const dir = path.join(dataRoot, 'studio'), pdir = path.join(dir, 'projects'), rdir = path.join(dir, 'reports');
  fs.mkdirSync(pdir, {recursive: true});
  const settingsPath = path.join(dir, 'settings.json');
  let cancelEpoch=0;const assertActive=epoch=>{if(epoch!==cancelEpoch)throw new StudioError('CANCELLED','Naming cancelled. Your saved boards are unchanged.',409);};
  const userWordsOn = env.NIME_STUDIO_C6W_USER_WORDS !== 'off';                                                                                
  const settings = () => readJson(settingsPath, {});
  const pPath = id => { if (!/^p_[a-f0-9]{16}$/.test(String(id))) throw new StudioError('not_found', 'No such project.', 404); return path.join(pdir, `${id}.json`); };
  const load = id => { const p = readJson(pPath(id)); if (!p) throw new StudioError('not_found', 'No such project.', 404);
    if (!Array.isArray(p.domains)) p.domains = p.autoCom === true ? ['com'] : [];                                                       
    delete p.autoCom; p.domains = offered(p.domains); for (const b of p.boards || []) if (b.provenance?.domains) b.provenance.domains = offered(b.provenance.domains); return p; };
  const offered = d => DOMAIN_ENDINGS_V1.filter(t => d.includes(t));
                                                                                                                                         
  const change = (p, body) => { const before = p.domains; Object.assign(p, validateBriefV1({...p, name: '', ...body}, {had: p.ideas.length})); const added = p.domains.filter(t => !before.includes(t));
    if (body.domains && (added.length || p.domains.length !== before.length)) rememberDomains(p.domains); return added; };
                                                                                                                            
  for(const file of fs.readdirSync(pdir).filter(f=>/^p_[a-f0-9]{16}\.json$/.test(f))){const p=readJson(path.join(pdir,file));let changed=false;for(const b of p?.boards||[])if(['queued','checking'].includes(b.domain_check?.state)){b.domain_check.state='interrupted';changed=true;}if(changed)writeJsonAtomic(path.join(pdir,file),p);}
  const rememberDomains = domains => { const s = settings(); if ((s.domains || []).join() !== domains.join()) writeJsonAtomic(settingsPath, {...s, domains}); };                                                  
  const save = p => { p.updated_at = nowIso(); writeJsonAtomic(pPath(p.id), p); return p; };

  const summary = p => ({id: p.id, name: p.name, title: titleOfV1(p), brief: p.brief, updated_at: p.updated_at, favourites: p.favourites.length, boards: p.boards.length});
  const shownKeys = p => [...new Set(p.boards.flatMap(b => [...b.board, ...(b.territory_section || [])].map(x => x.key)))];
  const otherSoundKeys = id => { const out = new Set(); try { for (const f of fs.readdirSync(path.join(dir, 'projects')).filter(f => f.endsWith('.json') && f !== `${id}.json`).slice(-200)) { const q = readJson(path.join(dir, 'projects', f), null); for (const b of q?.boards || []) for (const x of b.board || []) if (x.mechanism === 'sound') out.add(x.key); } } catch {} return [...out]; };

                                                                                                                                                  
                                                                                                                                           
                                                                                                                                                  
  const LIKE_NAMES = 10, LIKE_MIN = 4;
  const wordsBehind = x => [...new Set((x.sources || []).map(s => s.from || (s.kind === 'L' ? s.term : '')).filter(Boolean).map(t => t.toLowerCase()))];
  async function likeBoard(p, liked, first, ask) {
    const board = [...first.board], parts = [first], has = x => board.some(y => y.key === x.key), keys = () => board.map(x => x.key), add = (rows, n) => { for (const x of rows) if (n > 0 && !has(x)) { board.push(x); n--; } };
    const words = wordsBehind(liked).filter(w => !p.avoid.some(a => W(a) === W(w))).slice(0, 2), more = [];
    for (const [i, w] of words.entries()) { if (board.length >= LIKE_NAMES) break;
      const r = await ask({input: p.brief || w, ideas: [w]}, keys()), rows = r.board.filter(x => wordsBehind(x).some(y => W(y) === W(w))); parts.push(r); more.push(...rows);
      const same = x => x.mechanism === liked.mechanism ? 0 : 1; rows.sort((a, b) => same(a) - same(b)); add(rows, Math.ceil((LIKE_NAMES - board.length) / (words.length - i))); }
    add(more, LIKE_NAMES - board.length);
    if (board.length < LIKE_MIN) { const r = await ask({}, keys()); parts.push(r); add(r.board, LIKE_NAMES - board.length); }
    if (parts.length === 1) return first;
    const timings = {...first.timings_ms, total_ms: parts.reduce((n, r) => n + (r.timings_ms?.total_ms || 0), 0)};
    return {...first, board, timings_ms: timings, board_sha256: crypto.createHash('sha256').update(JSON.stringify([parts.map(r => r.board_sha256), keys()])).digest('hex')};
  }

  async function runBoard(p, {focus = null, packet = null, like = null} = {}) {
    const page = p.boards.length;
                                                                                                                                      
                                                                                                                                  
    const provenance={brief:p.brief,ideas:[...p.ideas],avoid:[...p.avoid],direction:p.direction||'balanced',maxLetters:p.maxLetters||0,domains:[...p.domains]};
    const generation = cancelEpoch;
    const seen = [...shownKeys(p), ...otherSoundKeys(p.id)], history = ai ? readJson(path.join(dir, 'provider_history.json'), null) : null;
    const ask = async (what, also = []) => { const r = await client.generate({input: engineInput(p), ideas: p.ideas, avoid: p.avoid, direction:provenance.direction,maxLetters:provenance.maxLetters, page, exclude: [...seen, ...also], focus: null, packet: null, history, ...what});
      assertActive(generation); return r; };                                                
    let r = await ask({focus, packet}); if (like) r = await likeBoard(p, like, r, ask);
    const board = {id: `b${page + 1}`, created_at: nowIso(), kind: like ? 'more_like' : packet ? 'territories' : page ? 'more' : 'first', focus: like ? {...focus, like: like.name} : focus, seed: r.seed, board_sha256: r.board_sha256, timings_ms: r.timings_ms, notes: r.notes,
      provenance, engine:{policy:r.policy,version:r.nime_version,safety:r.invented_term_safety||r.invented_name_safety},
      domain_check:{state:'not_checked',done:0,total:0},
      board: r.board.map(slim), territory_section: (r.territory_section || []).map(slim), territories: r.territories || [], user_words: r.user_words};
                                                                                                                                            
                                                                                                            
    const q = load(p.id); q.boards.push(board); save(q); Object.assign(p, q);
    scheduleDomains(p.id,q.domains,[board.id]);
    return board;
  }
                                                                                                                                         
                                                                                                                            
  const slim = x => ({name: x.name, key: x.key, mechanism: x.mechanism, label: x.mechanism_label, explain: x.explain, sources: x.sources, warnings: x.warnings, rank: x.rank,
    ...(x.op ? {op: x.op} : {}), ...(x.sound_echo?.length ? {sound_echo: x.sound_echo, sound_echo_related: x.sound_echo_related || [], sound_echo_ideas: x.sound_echo_ideas || []} : {}), ...(x.wordplay ? {wordplay: x.wordplay} : {})});
                                                                                                                                            
                            
  const withPlain = x => ({...x, plain: plainExplainV1(x)});
  function present(p) {
    if (!p || !Array.isArray(p.boards)) return p;
    const screenings = {}; for (const [k, s0] of Object.entries(p.screenings || {})) { const s = ticked(p, s0); screenings[k] = {...s, findings: (s.findings || []).map(f => ({...f, view: checkViewV1(f)})), groups: checkGroupsV1(s), headline: checkHeadlineV1(s)}; }
    return {...p, title: titleOfV1(p), boards: p.boards.map(b => ({...b, board: (b.board || []).map(withPlain), territory_section: ai ? (b.territory_section || []).map(withPlain) : []})), favourites: (p.favourites || []).map(withPlain), own: (p.own || []).map(withPlain), outside: ai ? (p.outside || []).map(withPlain) : [], screenings};
  }
                                                                                                                                            
                                                                                                                                         
                                                                   
  let adapterCache = null;
  async function adapters() {
    if (screeningOverride) return screeningOverride.filter(a => a.id !== 'domain_rdap');
    const now = Date.now();
    if (!adapterCache || now - adapterCache.at > 5 * 60 * 1000) adapterCache = {at: now, list: [...(liveScreening ? [packageAdapterV1()] : []), ...await evidenceSourcesV2({dataRoot, env})]};
    adapterCache.at = now; return adapterCache.list;
  }
  const SOURCE_WORDS = {domain_rdap: 'Whether the domain is registered, for the endings ticked under Check domains, asked of each registry itself (RDAP). Only a registrar can confirm that a domain can be bought.', packages: 'Whether a software package of the same name exists on npm and PyPI.',
    uspto: 'US trademark records (USPTO).', euipo: 'EU trademark records (EUIPO).', web: 'Web pages that use the exact name.'};

                                                                                                                            
  let domainOne = null;
  const domainAdapter = () => domainOne ||= screeningOverride ? screeningOverride.find(a => a.id === 'domain_rdap') : domainAdapterV1({tlds: [...DOMAIN_ENDINGS_V1], mock: env.NIME_RDAP_MOCK || ''});
                                                                                                                                  
  function addFindings(p, n, fresh) {
    if (!fresh.length) return; const id = f => `${f.source}|${f.query}`, now = new Set(fresh.map(id)), at = f => f.source === 'domain_rdap' ? DOMAIN_ENDINGS_V1.indexOf(endingOf(f)) : DOMAIN_ENDINGS_V1.length;
    const all = [...(p.screenings?.[n.key]?.findings || []).filter(f => !now.has(id(f))), ...fresh].map((f, i) => [f, i]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map(x => x[0]);
    p.screenings = {...(p.screenings || {}), [n.key]: screeningRecordV1(n.name, all)};
  }
  const hasAnswer = (p, key, t) => (p.screenings?.[key]?.findings || []).some(f => endingOf(f) === t && answered(f));
                                                                                                                                               
                              
  function ticked(p, s) {
    if (!s) return s; const show = p.domains?.length ? p.domains : DOMAIN_ENDINGS_V1, f = (s.findings || []).filter(x => x.source !== 'domain_rdap' || show.includes(endingOf(x)));
    return f.length === (s.findings || []).length ? s : screeningRecordV1(s.name, f, s.checked_at);
  }

                                                                                                                                                  
                                                                                                                                                   
                                                                                                                       
  const lines = new Map(); let openQuestions = 0, whenIdle = [];
  const earlier = (x, y) => (y.first - x.first) || (x.made < y.made ? 1 : x.made > y.made ? -1 : 0) || x.no - y.no;
  let questionNo = 0;
  function question(q) { openQuestions++; q.no = questionNo++; const a = domainAdapter();
                                                                                                                        
    new Promise(setImmediate).then(() => a?.lane ? a.lane(q.t) : 'one').catch(() => 'one').then(server => { if (!lines.has(server)) lines.set(server, {todo: [], running: false}); const l = lines.get(server); l.todo.push(q); runLine(l); }); }
  async function runLine(l) {
    if (l.running) return; l.running = true;
    while (l.todo.length) {
      await new Promise(setImmediate);
      let at = 0; for (let i = 1; i < l.todo.length; i++) if (earlier(l.todo[i], l.todo[at]) < 0) at = i;
      const q = l.todo.splice(at, 1)[0], a = domainAdapter();
      try { q.done(a && q.wanted() ? (await screenNameV1(q.name, [{id: a.id, check: n => a.check(n, [q.t])}])).findings : []); } catch { q.failed(); }
      if (!--openQuestions) { const w = whenIdle; whenIdle = []; for (const f of w) f(); }
    }
    l.running = false;
  }
                                                                                      
  const domainFindings = async (id, n, endings, again) => (await Promise.all(endings.map(t => new Promise(res => question({t, name: n.name, first: 1, made: '', wanted: () => again || !hasAnswer(load(id), n.key, t), done: res, failed: () => res([])}))))).flat();

                                                                                                                                              
                          
  const unfinished = b => ['queued', 'checking'].includes(b.domain_check?.state);
  function scheduleDomains(id,endings,boardIds=null){
    if(!endings.length)return;
    const p=load(id),boards=p.boards.filter(b=>!boardIds||boardIds.includes(b.id)),names=b=>[...b.board,...(ai&&b.territory_section||[])],todo=boards.filter(b=>names(b).length);
    if(!todo.length)return;
    for(const b of todo)b.domain_check={state:'queued',done:unfinished(b)?b.domain_check.done:0,total:(unfinished(b)?b.domain_check.total:0)+names(b).length*endings.length};
    save(p);
    for(const b of todo)for(const t of endings)for(const n of names(b))question({t,name:n.name,first:0,made:b.created_at,wanted:()=>{const now=load(id);return now.domains.includes(t)&&!hasAnswer(now,n.key,t);},
      done(fresh){const q=load(id),x=q.boards.find(x=>x.id===b.id);addFindings(q,n,fresh);if(x?.domain_check){const d=x.domain_check;d.done++;d.state=d.done>=d.total?'complete':'checking';}save(q);},
      failed(){try{const q=load(id),x=q.boards.find(x=>x.id===b.id);if(x&&unfinished(x)){x.domain_check.state='interrupted';save(q);}}catch{}}});
  }

  const api = {
    lastDomains() { const d = settings().domains; return DOMAIN_ENDINGS_V1.filter(t => Array.isArray(d) && d.includes(t)); },
                                                                                                                          
    setDomains({domains = []} = {}) { if (!Array.isArray(domains) || domains.some(t => !DOMAIN_ENDINGS_V1.includes(t))) throw new StudioError('bad_options', 'Choose from the domain endings offered.'); rememberDomains(DOMAIN_ENDINGS_V1.filter(t => domains.includes(t))); return this.lastDomains(); },
                                                                         
    theme() { return settings().theme === 'light' ? 'light' : 'dark'; },
    setTheme({theme} = {}) { if (!['dark', 'light'].includes(theme)) throw new StudioError('bad_options', 'Choose dark or light.'); writeJsonAtomic(settingsPath, {...settings(), theme}); return theme; },
    listProjects() { return fs.readdirSync(pdir).filter(f => /^p_[a-f0-9]{16}\.json$/.test(f)).map(f => readJson(path.join(pdir, f))).filter(Boolean).sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at))).map(summary); },
    getProject(id) { return load(id); },
    async createProject(body) { const v = validateBriefV1(body); const p = {id: `p_${crypto.randomBytes(8).toString('hex')}`, ...v, created_at: nowIso(), boards: [], favourites: [], outside: [], screenings: {}, reports: []}; if (body.domains) rememberDomains(p.domains); save(p); await runBoard(p); return load(p.id); },
                                                                                                                                              
                                                                                                        
    async updateBrief(id, body = {}) { const p = load(id), added = change(p, body), cut = body.domains ? p.boards.filter(b => b.domain_check?.state === 'interrupted').map(b => b.id) : []; save(p);
      if (cut.length) scheduleDomains(id, p.domains, cut); scheduleDomains(id, added, p.boards.map(b => b.id).filter(b => !cut.includes(b))); return load(id); },
    async more(id, body = {}) { const p = load(id), added = change(p, body), shown = p.boards.map(b => b.id); save(p); try { await runBoard(p); } finally { scheduleDomains(id, added, shown); } return load(id); },
    async moreLike(id, {key, mechanism}) { const p = load(id), item = p.boards.flatMap(b => [...b.board, ...b.territory_section]).find(x => x.key === W(key)); if (!item) throw new StudioError('not_found', 'That name is not on this project.', 404);
      const src = item.sources.find(s => s.kind === 'L' || s.kind === 'R' || s.kind === 'I' || s.kind === 'S'); await runBoard(p, {like: item, focus: src && mechanism !== 'sound' && item.mechanism !== 'sound' ? {source: src.term} : {mechanism: item.mechanism === 'territory' ? 'forms' : item.mechanism}}); return load(id); },
    async avoidWord(id, {word}) { const p = load(id); const w = String(word || '').toLowerCase().trim(); if (!/^[a-z][a-z'-]{1,30}$/.test(w)) throw new StudioError('bad_word', 'Give one word to avoid.'); p.avoid = [...new Set([...p.avoid, w])]; p.ideas = p.ideas.filter(i => !i.split(/[\s-]+/).includes(w));
      if (!p.brief && !p.ideas.length) throw new StudioError('last_keyword', `“${w}” is your only keyword. Type another keyword first, then avoid this one.`, 409);
      p.name = titleOfV1(p).slice(0, 48); save(p); await runBoard(p); return load(id); },                                         
    favourite(id, {key, on = true}) { const p = load(id), k = W(key), all = [...p.boards.flatMap(b => [...b.board, ...b.territory_section]), ...p.outside, ...(p.own || [])]; const item = all.find(x => x.key === k); if (!item) throw new StudioError('not_found', 'That name is not on this project.', 404);
      if (on && item.check === 'held_back') throw new StudioError('held_back', 'Namentum held this name back, so it cannot be a favourite.', 409);
      p.favourites = p.favourites.filter(f => f.key !== k); if (on) p.favourites.push({...item, favourited_at: nowIso()}); save(p); return load(id); },
    maybe(id,{key,on=true}) {const p=load(id),k=W(key);if(!p.boards.some(b=>b.board.some(x=>x.key===k)))throw new StudioError('not_found','That name is not on this project.',404);p.maybe=(p.maybe||[]).filter(x=>x!==k);if(on)p.maybe.push(k);save(p);return p;},
    exportProject(id) {return {schema:'nime.studio.project.v2',project:load(id)};},
    domainStatus:()=>({pending:openQuestions}),
    waitForDomains:()=>openQuestions?new Promise(r=>whenIdle.push(r)):Promise.resolve(),
                                                                                                                                          
                                                                                                                                             
                                                                                                                              
    async ownName(id, body = {}) {
      const generation=cancelEpoch;const p = load(id), n = String(body?.name ?? '').replace(/\s+/g, ' ').trim(), k = W(n);
      if (!/^[A-Za-z][A-Za-z0-9 &'.-]{0,39}$/.test(n) || !k) throw new StudioError('bad_name', 'Give a name of up to 40 characters that starts with a letter (letters, digits, spaces, &, apostrophes, dots and hyphens).');
      p.own = p.own || [];
                                                                                                                      
      const suggested = [...p.boards.flatMap(b => [...b.board, ...(b.territory_section || [])]), ...(p.outside || [])].find(x => x.key === k);
      if (suggested) return this.favourite(id, {key: k, on: true});
      if (!p.own.some(x => x.key === k)) {
        const warnings = [];
        let v = null; try { v = client.judgeExternal ? (await client.judgeExternal({input: engineInput(p), ideas: p.ideas, avoid: p.avoid, names: [n], shown: shownKeys(p)})).names.find(x => x.key === k) : null; } catch { v = null; }
        assertActive(generation);
                                                                                                                         
        if (v && v.verdict === 'refused') v = null;
        if (v) for (const w of v.warnings || []) if (!w.startsWith('visible_term_in_your_word:')) warnings.push(w);
                                                                     
        if (p.avoid.some(a => a.length >= 3 && k.includes(W(a)))) warnings.push('own_contains_avoid');
        const ctx = c6lHostCtx || (c6lHostCtx = c6lVisibleTermContextV1({root: ENGINE_ROOT})), uw = userWordsOn ? {userWords: [n]} : null, h = c6lVisibleTermHazardV1(n, ctx, uw)||inventedTermHazardV2(n,inventedTermContextV2(ENGINE_ROOT,ctx),{userWords:[n]});
        if (h) warnings.push(`own_safety_term:${h.term}`);
        if (uw) for (const u of c6lUserWordCautionsV1(n, ctx, uw)) warnings.push(`visible_term_in_your_word:${u.term}:${u.word}`);
        if (!v) warnings.push('not_checked_by_nime');
        const q = load(id); q.own = q.own || []; if (!q.own.some(x => x.key === k)) q.own.push({name: n, key: k, mechanism: 'own', label: 'Your own name', explain: 'Your own name. Namentum did not make it, so no sources are claimed; it noted any cautions it found.', sources: [], warnings, check: v ? 'checked' : 'not_checked', added_at: nowIso()}); save(q);
      }
      const q = load(id), item = q.own.find(x => x.key === k); q.favourites = q.favourites.filter(f => f.key !== k); q.favourites.push({...item, favourited_at: nowIso()});
      save(q); return load(id);
    },
                                                                                                                                  
    async screen(id, {keys = null, again = false} = {}) {
      const p = load(id), want = (keys || p.favourites.map(f => f.key)).map(W).slice(0, 12); if (!want.length) throw new StudioError('nothing_to_check', 'Add favourites first, then check them.');
      const list = await adapters();
      const names = p.favourites.concat(p.boards.flatMap(b => b.board)).filter((x, i, a) => want.includes(x.key) && a.findIndex(y => y.key === x.key) === i);
      for (const n of names) {
        const others = again || !(p.screenings?.[n.key]?.findings || []).some(f => f.source !== 'domain_rdap'), fresh = [...await domainFindings(id, n, p.domains.filter(t => again || !hasAnswer(load(id), n.key, t)), again), ...(others ? (await screenNameV1(n.name, list)).findings : [])];
        const q = load(id); addFindings(q, n, fresh); save(q);
      }
      return load(id);
    },
    report(id) {
      const p = load(id), names = p.favourites.length ? p.favourites : p.boards.at(-1)?.board || [];
      const r = buildReportV2({project: {name: p.name || '', brief: titleOfV1(p)}, names:names.map(n=>({...n,original_settings:p.boards.find(b=>b.board.some(x=>x.key===n.key))?.provenance||null,provenance_recorded:true})), screenings: names.map(n => ticked(p, p.screenings[n.key])||{name:n.name,name_key:n.key,checked_at:null,findings:[],summary:{level:'incomplete',text:'Not checked. No sources were searched.'}}), category: p.category || '', markets: p.markets || []});
      fs.mkdirSync(rdir, {recursive: true}); const base = path.join(rdir, `${p.id}_${r.json.sha256.slice(0, 12)}`); fs.writeFileSync(base + '.html', r.html); writeJsonAtomic(base + '.json', r.json);
      p.reports.push({sha256: r.json.sha256, created_at: r.json.generated_at, html: path.basename(base + '.html')}); save(p); return {html: r.html, json: r.json};
    },
                                                                                                                                          
                                                                                                                                         
    exportCsv(id, {scope = ''} = {}) {
      const p = load(id), all = p.boards.flatMap(b => b.board).filter((x, i, a) => a.findIndex(y => y.key === x.key) === i);
      const rows = scope === 'all' ? all : scope === 'shortlist' ? p.favourites : (p.favourites.length ? p.favourites : all);
      const q = s => { let t = String(s ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; return `"${t.replace(/"/g, '""')}"`; };
      const grp = (s, k) => { const g = checkGroupsV1(s).filter(x => k === 'dom' ? x.key.startsWith('.') : x.key === k); return s ? (g.length ? g.map(x => `${k === 'dom' ? x.label + ' ' : ''}${x.text}${x.test_data ? ' (test data)' : ''}`).join('; ') : 'not checked') : 'not checked'; };
      const head = 'name,how_it_was_made,sources,warnings,screening_summary,domain_check,package_check,trademark_check,checked_at,shortlisted,engine_explanation,original_brief,original_settings,board_id,maybe';
      const fav = new Set(p.favourites.map(f => f.key));
      return [head, ...rows.map(r => { const s = ticked(p, p.screenings?.[r.key]), made = p.boards.find(b=>b.board.some(x=>x.key===r.key)); return [r.name, plainExplainV1(r), (r.sources || []).map(x => `${x.term}: ${plainSourceRoleV1(x)}`).join('; '), (r.warnings || []).map(cautionText).join('; '),
        s ? checkHeadlineV1(s) : 'not checked', grp(s, 'dom'), grp(s, 'pkg'), grp(s, 'tm'), s?.checked_at || '', fav.has(r.key) ? 'yes' : 'no', r.explain || '',
        titleOfV1(made?.provenance)||'Historical brief not recorded',JSON.stringify(made?.provenance||null),made?.id||'',(p.maybe||[]).includes(r.key)?'yes':'no'].map(q).join(','); })].join('\r\n') + '\r\n';
    },
                                                                                 
    async checkSources() {
      const list = [domainAdapter(), ...await adapters()].filter(Boolean);
      return list.map(a => ({id: a.id, label: a.label, state: a.kind === 'local_index' ? 'snapshot' : a.kind === 'unsupported' ? 'not_connected' : a.kind === 'fixture' ? 'test_data' : 'live',
        words: SOURCE_WORDS[a.id] || a.label, ...(a.kind === 'local_index' && a.meta ? {coverage_end: a.meta.coverage_end || '', release_verified: a.meta.release_verified === '1'} : {})}));
    },
    present,
                                                                                                                                            
                                                                                                                                                
                                                                                                                                            
    deleteProject(id) { const f = pPath(id); if (fs.existsSync(f)) fs.rmSync(f); let reports = 0;
      if (fs.existsSync(rdir)) for (const e of fs.readdirSync(rdir)) if (e.startsWith(`${id}_`) && /\.(html|json)$/.test(e)) { fs.rmSync(path.join(rdir, e)); reports++; }
      return {ok: true, reports_deleted: reports}; },
  };
  if (ai) Object.assign(api, ai({dir, dataRoot, env, client, providerOverride, settings, settingsPath, writeJsonAtomic, readJson, nowIso, load, save, engineInput, shownKeys, runBoard, StudioError, W, assertActive, epoch: () => cancelEpoch, unsafe: (n, p) => c6lHost(n, userWordsOn ? p : null)}));
                                                                                                                                            
                                                                                                                                        
                                          
  const queue = new Map();
  api.cancelGeneration=()=>{cancelEpoch++;if(client.cancel)client.cancel();else client.stop?.();};
  for (const m of ['updateBrief', 'more', 'moreLike', 'avoidWord', 'territories', 'outsideNames', 'screen', 'ownName'].filter(m => api[m])) {
    const f = api[m].bind(api);
    api[m] = (id, ...a) => { const k = String(id), epoch=cancelEpoch, run = (queue.get(k) || Promise.resolve()).then(() => {if(epoch!==cancelEpoch&&['more','moreLike','avoidWord','territories','outsideNames'].includes(m))throw new StudioError('CANCELLED','Naming cancelled. Your saved boards are unchanged.',409);return f(id, ...a);}); const tail=run.catch(() => {}); queue.set(k,tail);tail.finally(()=>{if(queue.get(k)===tail)queue.delete(k);}); return run; };
  }
  return api;
}
