import {clamp} from './text.mjs';
const vowelBalance=s=>{const x=String(s||'').toLowerCase().replace(/[^a-z]/g,''),v=(x.match(/[aeiouy]/g)||[]).length/Math.max(1,x.length);return clamp(1-Math.abs(v-.43)/.43);};
export function traitFormFitV1(display,traits=[],surface={}){
  const ts=[...new Set((traits||[]).map(x=>String(x||'').toLowerCase()))],key=String(display||'').toLowerCase().replace(/[^a-z0-9]/g,''),scores=[];
  const compact=key.length>=4&&key.length<=8?1:key.length<=10?.75:.5,clarity=clamp(.5*Number(surface.fluency??.5)+.5*Number(surface.closure??.5)),smooth=vowelBalance(display);
  for(const t of ts){if(['simple','minimal','clean'].includes(t))scores.push(.55*compact+.45*clarity);else if(['precise','dependable','reliable','credible','professional'].includes(t))scores.push(clarity);else if(['warm','friendly','human','calm','quiet'].includes(t))scores.push(.55*smooth+.45*clarity);else if(['bold','strong','confident'].includes(t))scores.push(.55*compact+.45*Number(surface.distinctiveness??.5));}
  return scores.length?{applicable:true,score:clamp(scores.reduce((a,b)=>a+b,0)/scores.length),supported_count:scores.length,total_traits:ts.length,policy:'bounded_form_proxy_only'}:{applicable:false,score:.5,supported_count:0,total_traits:ts.length,policy:'no_truthful_form_proxy'};
}
