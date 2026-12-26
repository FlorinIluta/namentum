import { normalizeName, clamp } from "./text.mjs";

const VOWELS = new Set(["a","e","i","o","u","y"]);
const COMMON_BAD = [
  /[bcdfghjklmnpqrstvwxyz]{5,}/,
  /[aeiouy]{4,}/,
  /(q(?!u))/,
  /(jj|qq|xx|zz){1,}/
];
const AMBIG = [
  /c[ei]/, /g[ei]/, /ph/, /gh/, /ough/, /eigh/, /[aeiou]y/, /ie/, /ei/
];
const EASY_CODAS = new Set(["l","m","n","r","s","t","d","k","nd","nt","rd","rk","rn","st","lt","ld","rt","sk","ng","mp"]);

export function estimateSyllables(name) {
  const s=normalizeName(name);
  if (!s) return 0;
  let groups=0, inV=false;
  for (const ch of s) {
    const v=VOWELS.has(ch);
    if (v && !inV) groups++;
    inV=v;
  }
  if (s.endsWith("e") && groups>1 && !/(le|re|se|ce)$/.test(s)) groups--;
  return Math.max(1, groups);
}

export function consonantSkeleton(name) {
  const s=normalizeName(name);
  let out="", prev="";
  for (const ch of s) {
    if (!VOWELS.has(ch) && ch!==prev) out += ch.toUpperCase();
    prev=ch;
  }
  return out || "V";
}

export function onset(name) {
  const s=normalizeName(name); let o="";
  for (const ch of s) { if (VOWELS.has(ch)) break; o+=ch; }
  return o || s.slice(0,1);
}
export function coda(name) {
  const s=normalizeName(name); let c="";
  for (let i=s.length-1;i>=0;i--) { if (VOWELS.has(s[i])) break; c=s[i]+c; }
  return c || s.slice(-1);
}

export function morphologyFamily(name) {
  const s=normalizeName(name);
  if (!s) return "";
  const sk=consonantSkeleton(s).toLowerCase();
  const suffix=s.slice(-Math.min(3,s.length));
  const prefix=s.slice(0,Math.min(2,s.length));
  return `${prefix}:${suffix}:${sk.slice(0,5)}`;
}

export function phoneticHardness(name) {
  const s=normalizeName(name);
  const hard=(s.match(/[kgtpdbrc]/g)||[]).length;
  const soft=(s.match(/[lmnrsvfhwy]/g)||[]).length;
  const ratio=hard/(hard+soft+1e-9);
  return ratio>0.55 ? "hard" : ratio<0.3 ? "soft" : "balanced";
}

export function analyzeSurface(name, candidateType="invented", isRealWord=false) {
  const s=normalizeName(name);
  const len=s.length, syll=estimateSyllables(s), o=onset(s), c=coda(s);
  let pronounce=1.0;
  for (const re of COMMON_BAD) if (re.test(s)) pronounce-=0.28;
  if (len<3) pronounce-=0.2;
  if (syll>4) pronounce-=0.18;
  if (o.length>3) pronounce-=0.15;
  if (c.length>3 && !EASY_CODAS.has(c)) pronounce-=0.12;
  if (/^[^aeiouy]{3}/.test(s)) pronounce-=0.08;
  if (isRealWord) pronounce+=0.08;
  pronounce=clamp(pronounce);

  let spell=0.95;
  for (const re of AMBIG) if (re.test(s)) spell-=0.06;
  if (/(.)\1/.test(s)) spell-=0.06;
  if (/[qxz]/.test(s)) spell-= candidateType==="real" ? 0.02 : 0.06;
  if (len>9) spell-=0.06;
  spell=clamp(spell);

  let wordlike=0.52 + 0.28*pronounce + 0.12*spell;
  if (isRealWord) wordlike+=0.16;
  if (candidateType==="compound") wordlike+=0.04;
  wordlike=clamp(wordlike);

  let silhouette=0.82;
  if (len<4) silhouette-=0.08;
  if (len>9) silhouette-=0.12;
  if (len>=5 && len<=7) silhouette+=0.08;
  if (/[qxz]{2}/.test(s)) silhouette-=0.15;
  silhouette=clamp(silhouette);

  let memorability=0.38 + 0.2*silhouette + 0.15*pronounce + 0.12*(1-Math.abs(len-6)/8);
  if (isRealWord) memorability+=0.08;
  memorability=clamp(memorability);

  let established=0.28 + 0.34*wordlike + 0.12*spell;
  if (isRealWord) established+=0.2;
  established=clamp(established);

  let startupRisk=0;
  if (/(ify|lyze|ora|ify|ium|ius|io|ai|labs?|stack|flow|verse|ity)$/.test(s)) startupRisk+=0.45;
  if (/[xzq]/.test(s) && !isRealWord) startupRisk+=0.12;
  if (/(nova|nexa|vexa|zora|lyra|astra)/.test(s) && !isRealWord) startupRisk+=0.22;
  startupRisk=clamp(startupRisk);

  return {
    length:len, syllables:syll, phonetic_skeleton:consonantSkeleton(s),
    onset:o, coda:c, morphology_family:morphologyFamily(s),
    phonetic_hardness:phoneticHardness(s),
    pronunciation_confidence:pronounce, hear_to_spell:spell,
    visual_silhouette:silhouette, word_likeness:wordlike,
    memorability, establishedness:established,
    startup_smell_risk:startupRisk
  };
}
