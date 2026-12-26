export function hashSeed(input) {
  let h = 2166136261 >>> 0;
  const s = String(input);
  for (let i=0;i<s.length;i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

                                                               
                                                                            
                                                               
export function makeRng(seed, restoredState=null) {
  let a = restoredState==null ? hashSeed(seed) : (Number(restoredState) >>> 0);
  const rng = function() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  rng.getState = () => a >>> 0;
  rng.setState = state => { a = Number(state) >>> 0; return rng; };
  return rng;
}

export function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}
export function int(min,max,rng) {
  return min + Math.floor(rng() * (max-min+1));
}
export function chance(p,rng) { return rng() < p; }

export function shuffle(arr, rng) {
  const a=[...arr];
  for (let i=a.length-1;i>0;i--) {
    const j=Math.floor(rng()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
