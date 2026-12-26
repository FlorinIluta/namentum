export function normalizeName(s) {
  return String(s ?? "").toLowerCase().normalize("NFKD").replace(/[^a-z]/g,"");
}

export function charNgrams(s, n=2) {
  const x=`^${normalizeName(s)}$`;
  const out=new Set();
  for (let i=0;i<=x.length-n;i++) out.add(x.slice(i,i+n));
  return out;
}
export function jaccard(a,b) {
  if (!a.size && !b.size) return 1;
  let inter=0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size+b.size-inter || 1);
}
export function levenshtein(a,b,maxCutoff=99) {
  a=normalizeName(a); b=normalizeName(b);
  if (Math.abs(a.length-b.length)>maxCutoff) return maxCutoff+1;
  if (a===b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev=Array.from({length:b.length+1},(_,i)=>i);
  for (let i=1;i<=a.length;i++) {
    const cur=[i]; let rowMin=i;
    for (let j=1;j<=b.length;j++) {
      const v=Math.min(cur[j-1]+1, prev[j]+1, prev[j-1]+(a[i-1]===b[j-1]?0:1));
      cur.push(v); if (v<rowMin) rowMin=v;
    }
    if (rowMin>maxCutoff) return maxCutoff+1;
    prev=cur;
  }
  return prev[b.length];
}
export function clamp(x,a=0,b=1){ return Math.max(a,Math.min(b,x)); }
export function mean(xs){ return xs.length ? xs.reduce((a,b)=>a+b,0)/xs.length : 0; }
export function round(x,n=4){ const p=10**n; return Math.round(x*p)/p; }
