                                                                                                                                     
                                                                                                                                             
                                                                                                                                            
                                                                                                                 
  
                                                                                                                                             
                                                                                                                                          
                                                                                                                                       
                                                               
  
                                                                                                                                        
                                                                                                                                          

export const BRAND = Object.freeze({
  name: 'Namentum',                                                                                
  studio: 'Studio',                                                   
  advanced: 'Advanced search',                                      
  evidence: 'Shortlist evidence',                               
  version: 'nime.design_system.v1',
});

                                                                                                                                             
                                                                  
export const TOKENS = Object.freeze({
  light: Object.freeze({
    canvas: '#f6f7f9', surface: '#ffffff', sunken: '#eef0f4', ink: '#0f1219', ink2: '#343a46', muted: '#5d6472', rule: '#e1e4ea', rule2: '#c7ccd6',
    hover: '#eceff4', field: '#8a909c', brand: '#2338c6', brandInk: '#ffffff', brandSoft: '#e8ebfd', brandLine: '#a9b3ee', focus: '#2338c6',
    match: '#b0361a', matchSoft: '#fbe9e4', warn: '#8a5300', warnSoft: '#fbf1dc', scrim: 'rgba(15,18,25,.48)',
  }),
  dark: Object.freeze({
    canvas: '#0d1016', surface: '#151922', sunken: '#10131a', ink: '#eceff5', ink2: '#c9cfda', muted: '#98a0af', rule: '#242a36', rule2: '#363d4b',
    hover: '#1c212c', field: '#6c7484', brand: '#8c9bff', brandInk: '#0d1016', brandSoft: '#1d2446', brandLine: '#4a57a8', focus: '#a9b5ff',
    match: '#ff8f73', matchSoft: '#3a1d16', warn: '#e3b45c', warnSoft: '#33270f', scrim: 'rgba(0,0,0,.6)',
  }),
  type: Object.freeze({
    ui: '"Segoe UI Variable Text","Segoe UI",system-ui,-apple-system,"Helvetica Neue",Roboto,"Noto Sans",Arial,sans-serif',
    display: '"Segoe UI Variable Display","Segoe UI",system-ui,-apple-system,"Helvetica Neue",Roboto,"Noto Sans",Arial,sans-serif',
    mono: 'ui-monospace,"Cascadia Mono","SF Mono",Menlo,Consolas,"Liberation Mono",monospace',
    displayWeight: '620', displayTracking: '-0.022em',
  }),
  shape: Object.freeze({radius: '8px', radiusSm: '6px', radiusLg: '12px', max: '1280px'}),
});

const VAR = {canvas: 'canvas', surface: 'surface', sunken: 'sunken', ink: 'ink', ink2: 'ink2', muted: 'muted', rule: 'rule', rule2: 'rule2', hover: 'hover', field: 'field',
  brand: 'brand', brandInk: 'brand-ink', brandSoft: 'brand-soft', brandLine: 'brand-line', focus: 'focus', match: 'match', matchSoft: 'match-soft', warn: 'warn', warnSoft: 'warn-soft', scrim: 'scrim'};
const vars = t => Object.entries(VAR).map(([k, v]) => `--${v}:${t[k]}`).join(';');

                                                                                                    
export function tokensCssV1(T = TOKENS) {
  const ty = T.type, sh = T.shape;
  const common = `--font-ui:${ty.ui};--font-display:${ty.display};--font-mono:${ty.mono};--display-weight:${ty.displayWeight};--display-tracking:${ty.displayTracking};--radius:${sh.radius};--radius-sm:${sh.radiusSm};--radius-lg:${sh.radiusLg};--max:${sh.max};--gutter:clamp(16px,3.2vw,40px)`;
  return `:root{${common};${vars(T.light)};color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${vars(T.dark)};color-scheme:dark}}
:root[data-theme="dark"]{${vars(T.dark)};color-scheme:dark}`;
}

                                                                                                                              
export function markSvgV1(size = 20) {
  return `<svg class="mark" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 6.5A3.5 3.5 0 0 1 6.5 3h7.6c.9 0 1.8.4 2.5 1l4.4 4.4a3.5 3.5 0 0 1 0 5l-6.3 6.3a3.5 3.5 0 0 1-5 0L5 15.5c-.6-.7-1-1.6-1-2.5zm4.6 3.2a1.7 1.7 0 1 0 0-.01z" fill-rule="evenodd"/></svg>`;
}

                                                                                                                                               
                                                                                                    
export function baseCssV1() {
  return `*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--canvas);color:var(--ink);font:15px/1.55 var(--font-ui);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
button,input,textarea,select{font:inherit;color:inherit}a{color:var(--brand);text-underline-offset:3px}
:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
.skip{position:absolute;left:-999px;top:8px;background:var(--brand);color:var(--brand-ink);padding:8px 12px;z-index:30;border-radius:var(--radius-sm)}.skip:focus{left:8px}
.mono{font-family:var(--font-mono)}.muted{color:var(--muted)}.small{font-size:13px}
.eyebrow{font:600 11px/1.3 var(--font-ui);letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
header.bar{background:var(--surface);border-bottom:1px solid var(--rule);position:relative;z-index:6}
.bar-in{max-width:var(--max);margin:0 auto;padding:0 var(--gutter);height:60px;display:flex;align-items:center;gap:18px}
.wordmark{display:inline-flex;align-items:center;gap:9px;text-decoration:none;color:var(--ink)}
.wordmark .mark{color:var(--brand);flex:none}
.wm{font:750 19px/1 var(--font-display);letter-spacing:.04em}
.wm-sub{font:600 11px/1 var(--font-ui);letter-spacing:.14em;text-transform:uppercase;color:var(--muted);padding-left:9px;border-left:1px solid var(--rule2)}
.where{font:12px/1 var(--font-mono);color:var(--muted);display:inline-flex;align-items:center;gap:7px}
.where i{width:7px;height:7px;border-radius:2px;background:var(--brand);display:inline-block}
.where.off i{background:var(--warn)}.where.down i{background:var(--match)}
nav.nav{margin-left:auto;display:flex;gap:2px;align-items:center}
.nav-l{background:none;border:0;padding:8px 11px;color:var(--ink2);cursor:pointer;text-decoration:none;font-size:14px;font-weight:500;border-radius:var(--radius-sm);display:inline-flex;align-items:center;gap:7px;min-height:36px}
.nav-l:hover{background:var(--hover);color:var(--ink)}
.nav-l[aria-current="page"]{color:var(--ink);box-shadow:inset 0 -2px 0 var(--brand);border-radius:0}
.nav-sep{width:1px;height:20px;background:var(--rule);margin:0 6px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;border:1px solid var(--rule2);background:var(--surface);color:var(--ink);padding:8px 15px;border-radius:var(--radius-sm);cursor:pointer;font-weight:600;font-size:14px;white-space:nowrap;text-decoration:none;line-height:1.2}
.btn:hover{border-color:var(--ink2);background:var(--hover)}
.btn[disabled],.btn[aria-disabled="true"]{opacity:.45;cursor:not-allowed}
.btn.brand{background:var(--brand);color:var(--brand-ink);border-color:var(--brand)}.btn.brand:hover{filter:brightness(1.08);background:var(--brand)}
.btn.quiet{background:transparent}
.btn.text{border-color:transparent;background:transparent;padding:6px 9px;min-height:34px;color:var(--ink2);font-weight:550}.btn.text:hover{background:var(--hover);color:var(--ink)}
.btn.sm{min-height:32px;padding:5px 11px;font-size:13px}
.btn.block{width:100%}
kbd{font:11px/1 var(--font-mono);border:1px solid var(--rule2);border-bottom-width:2px;border-radius:4px;padding:2px 5px;color:var(--ink2);background:var(--surface)}
input[type=text],input[type=email],input:not([type]),textarea,select{border:1px solid var(--field);background:var(--surface);border-radius:var(--radius-sm);padding:9px 11px;width:100%;color:var(--ink)}
input:focus,textarea:focus,select:focus{outline:2px solid var(--focus);outline-offset:0;border-color:transparent}
[aria-invalid=true]{border-color:var(--match)!important;border-width:2px!important}
label.lbl{display:block;font-size:13px;font-weight:600;color:var(--ink2);margin-bottom:5px}
.hint{font-size:12.5px;color:var(--muted);margin-top:5px;line-height:1.45}
.note{border:1px solid var(--rule);border-left:3px solid var(--brand-line);background:var(--surface);border-radius:var(--radius-sm);padding:11px 14px;margin:14px 0;font-size:14px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.note.err{border-left-color:var(--match)}.note.err strong{color:var(--match)}
.note.warn,.note.off{border-left-color:var(--warn)}
dialog{border:1px solid var(--rule2);background:var(--surface);color:var(--ink);border-radius:var(--radius-lg);padding:0;width:min(1040px,96vw);max-height:90vh}
dialog::backdrop{background:var(--scrim)}
.dlg-h{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;border-bottom:1px solid var(--rule)}
.dlg-h h2{font:var(--display-weight) 21px/1.2 var(--font-display);letter-spacing:-.01em;margin:0}
.dlg-b{padding:18px 20px 22px;max-height:calc(90vh - 64px);overflow:auto}
dialog.narrow{width:min(580px,96vw)}
.dlg-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:18px}
.chip{display:inline-flex;align-items:center;gap:6px;font:500 12px/1.3 var(--font-mono);color:var(--ink2);white-space:nowrap}
.chip i{font-style:normal;display:inline-flex;width:11px;height:11px;border:1.5px solid currentColor;border-radius:2px;flex:none}
.chip.registered i,.chip.exists i{background:currentColor}
.chip.registered,.chip.exists{color:var(--ink)}
.chip.norecord{color:var(--ink2)}
.chip.match{color:var(--match)}.chip.match i{background:currentColor;transform:rotate(45deg) scale(.85)}
.chip.incomplete{color:var(--warn)}.chip.incomplete i{border-radius:50%;border-style:dashed}
.chip.notchecked{color:var(--muted)}.chip.notchecked i{border-style:dotted}
.chip.testdata{color:var(--warn)}
.dots{display:inline-flex;gap:4px}.dots i{width:5px;height:5px;border-radius:1px;background:var(--brand);animation:dotpulse 1.2s infinite ease-in-out}.dots i:nth-child(2){animation-delay:.15s}.dots i:nth-child(3){animation-delay:.3s}
@keyframes dotpulse{0%,80%,100%{opacity:.25}40%{opacity:1}}
.bar-progress{height:4px;background:var(--sunken);border-radius:2px;overflow:hidden}.bar-progress>i{display:block;height:100%;background:var(--brand);width:0;transition:width .3s}
@media (prefers-reduced-motion:reduce){.dots i{animation:none;opacity:.7}.bar-progress>i{transition:none}}
@media (max-width:640px){.bar-in{height:56px;gap:10px;padding:0 16px}.where{display:none}.nav-l{padding:7px 8px;font-size:13.5px;min-height:44px}.nav-l .lbl-long{display:none}.btn{min-height:44px}.btn.sm,.btn.text{min-height:40px}.wm-sub{display:none}}`;
}

                                                             
export function designCssV1() { return `${tokensCssV1()}\n${baseCssV1()}`; }

                                                                                                                               
                                                                                                                                         
                                                          
export const DESIGN_SLOT = '<style id="design"></style>', MARK_SLOT = '<i data-mark></i>';
export function brandHtmlV1(html, {brand = BRAND} = {}) {
  let h = String(html).replace(DESIGN_SLOT, `<style id="design">${designCssV1()}</style>`).replaceAll(MARK_SLOT, markSvgV1(20));
  if (brand.name !== 'Namentum') h = h.replace(/<title>Namentum/g, `<title>${brand.name}`).replace(/(<[^>]*\bdata-brand\b[^>]*>)Namentum(?=[\s<])/g, `$1${brand.name}`);
  return h;
}
