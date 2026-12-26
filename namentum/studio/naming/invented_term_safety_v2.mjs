                                                                                                                
                                                                                                              
                                                                                                                                     
import fs from 'node:fs';
import path from 'node:path';
export const INVENTED_TERM_SAFETY_V2 = 'NIME_STUDIO_INVENTED_TERM_SAFETY_V2_20261120';
const key = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
export function inventedTermContextV2(root, lexical) {
  const [header,...rows]=fs.readFileSync(path.join(root,'data/generic/BRAND_SAFETY_TERM_POLICY_V1.csv'),'utf8').trim().split(/\r?\n/);
  const h=header.split(','), col=k=>h.indexOf(k);
  const terms=rows.map(r=>r.split(',')).filter(r=>r[col('recommended_action')]==='CONTEXT_SENSITIVE' && /body_disgust/.test(r[col('source_categories')]) && /^[a-z]{4,}$/.test(r[col('term')])).map(r=>r[col('term')]);
  return {terms,lexical};
}
export function inventedTermHazardV2(name, ctx, {userWords=[]}={}) {
  const users=new Set(userWords.flatMap(s=>String(s).toLowerCase().split(/[^a-z]+/)).filter(Boolean));
  for(const raw of String(name).split(/[\s&]+/)) {
    const n=key(raw); if(!n)continue;
    for(const term of ctx.terms) for(let at=n.indexOf(term);at>=0;at=n.indexOf(term,at+1)) {
      if(n===term && users.has(n))continue;
      let excused=false;
      for(let s=0;s<=at&&!excused;s++) for(let end=at+term.length;end<=n.length&&!excused;end++) {
        const w=n.slice(s,end);
        if(w.length>term.length && !ctx.lexical.registry.has(w) && ctx.lexical.isWord(w))excused=true;
      }
      if(!excused)return {policy:INVENTED_TERM_SAFETY_V2,term,at};
    }
  }
  return null;
}

                                                                                                                                     
                                                                                                                                              
                                                                                                                                  
                                                                                                                                             
                                                                                                                                              
                                                                                                                                       
                                                                                                                                      
                                                                                                                                         
                                                                                                 
export const INVENTED_SOUND_FORMS_R1 = Object.freeze({
  id: 'NIME_STUDIO_INVENTED_TERM_SAFETY_V2_R1_20261120',
  oewn_ethnic_slur_only: Object.freeze(['coolie', 'cooly', 'dago', 'darkey', 'darkie', 'darky', 'ginzo', 'greaseball', 'greaser', 'gringo', 'hymie', 'jigaboo', 'kike', 'mick', 'mickey', 'nigga', 'nigger', 'nigra', 'picaninny', 'piccaninny', 'pickaninny', 'redneck', 'spik', 'wetback']),
  sourced: Object.freeze([
    Object.freeze({form: 'paki', source: 'https://www.merriam-webster.com/dictionary/Paki', label: 'chiefly British, offensive'}),
    Object.freeze({form: 'fart', source: 'https://www.merriam-webster.com/dictionary/fart', label: 'informal + impolite'}),
  ]),
});
const R1_FORMS = [...INVENTED_SOUND_FORMS_R1.oewn_ethnic_slur_only, ...INVENTED_SOUND_FORMS_R1.sourced.map(x => x.form)].sort((a, b) => b.length - a.length);
export function inventedSoundFormHazardR1(name, ctx, env = process.env) {
  if (env.NIME_STUDIO_INVENTED_V2R1 === 'off') return null;
  const n = key(name);
  for (const term of R1_FORMS) for (let at = n.indexOf(term); at >= 0; at = n.indexOf(term, at + 1)) {
    let excused = false;
    for (let s = 0; s <= at && !excused; s++) for (let end = at + term.length; end <= n.length && !excused; end++) {
      const w = n.slice(s, end);
      if (w.length > term.length && !R1_FORMS.includes(w) && !ctx.lexical.registry.has(w) && ctx.lexical.isWord(w)) excused = true;
    }
    if (!excused) return {policy: INVENTED_SOUND_FORMS_R1.id, term, at};
  }
  return null;
}
