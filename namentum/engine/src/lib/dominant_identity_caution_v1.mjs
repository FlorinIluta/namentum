import fs from 'node:fs';
import path from 'node:path';
import {readCsv} from './csv.mjs';
import {normalizeName,clamp} from './text.mjs';
const num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
export function loadDominantIdentityCautionV1(root){
  const p=path.join(root,'data','generic','DOMINANT_IDENTITY_CAUTION_V1.csv');
  if(!fs.existsSync(p))throw new Error('DOMINANT_IDENTITY_CAUTION_V1 missing');
  const rows=readCsv(p).map(r=>({term:normalizeName(r.term),risk:clamp(num(r.risk)),kind:String(r.kind||'dominant_identity'),source:String(r.source||''),note:String(r.note||'')})).filter(r=>r.term&&r.risk>0);
  return {path:p,rows,byTerm:new Map(rows.map(r=>[r.term,r]))};
}
export function dominantIdentitySignalV1(name,index){
  const n=normalizeName(name),hit=index?.byTerm?.get(n);return hit?{hit:true,term:hit.term,risk:hit.risk,kind:hit.kind,note:hit.note}:{hit:false,term:'',risk:0,kind:'',note:''};
}
