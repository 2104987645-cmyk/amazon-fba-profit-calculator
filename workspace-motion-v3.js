(function(){
'use strict';
const css="\n.dashboard-intro{position:relative;isolation:isolate;overflow:hidden}\n.dashboard-intro::before{content:\"\";position:absolute;inset:-60%;z-index:-1;pointer-events:none;background:radial-gradient(ellipse at 27% 45%,#f8d5e7 0%,transparent 39%),radial-gradient(ellipse at 70% 49%,#cfeafa 0%,transparent 39%),radial-gradient(ellipse at 50% 75%,#e8dafa 0%,transparent 40%);opacity:.7;animation:yzg-flow 24s ease-in-out infinite alternate;will-change:transform}\n@keyframes yzg-flow{0%{transform:translate(-5%,-3%) rotate(-7deg)}50%{transform:translate(2%,4%) rotate(4deg)}100%{transform:translate(6%,-2%) rotate(9deg)}}\n.module-card,.workspace-quick-card,.yzg-task,.material-tool,.ship-provider{position:relative;isolation:isolate;transition:transform .22s cubic-bezier(.2,.7,.2,1),box-shadow .25s ease,border-color .22s ease}\n.module-card::after,.workspace-quick-card::after,.yzg-task::after,.material-tool::after,.ship-provider::after{content:\"\";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:-1;opacity:0;background:radial-gradient(180px circle at var(--yzg-x,50%) var(--yzg-y,0%),#f5d4e9a0,transparent 75%);transition:opacity .25s ease}\n@media(hover:hover) and (pointer:fine){\n.module-card:hover,.workspace-quick-card:hover,.yzg-task:hover,.material-tool:hover,.ship-provider:hover{transform:translateY(-3px);border-color:#d995b9;box-shadow:0 8px 20px #90426720,0 0 0 1px #edb8d450}\n.module-card:hover::after,.workspace-quick-card:hover::after,.yzg-task:hover::after,.material-tool:hover::after,.ship-provider:hover::after{opacity:1}\n}\n.yzg-wave-clip{position:fixed;pointer-events:none;overflow:hidden;z-index:9999;contain:strict}\n.yzg-wave{position:absolute;border-radius:50%;background:var(--yzg-wave-color,#be5b91);opacity:0;transform:translate(-50%,-50%) scale(.1);animation:yzg-wave .48s cubic-bezier(.15,.65,.3,1) forwards}\n@keyframes yzg-wave{0%{opacity:.25;transform:translate(-50%,-50%) scale(.08)}30%{opacity:.18}100%{opacity:0;transform:translate(-50%,-50%) scale(1)}}\nbutton:not(:disabled){transition:filter .15s ease,box-shadow .2s ease,background-color .2s ease}\nbutton:not(:disabled):active{filter:brightness(.95)}\n.workbench-nav{position:relative;isolation:isolate}\n.workbench-nav.yzg-nav-ready a{position:relative;z-index:1;transition:color .2s ease,background-color .2s ease!important}\n.workbench-nav.yzg-nav-ready a.active{background:transparent!important;border-left-color:transparent!important}\n.yzg-nav-pill{position:absolute;pointer-events:none;z-index:0;left:0;top:0;border-radius:10px;background:linear-gradient(105deg,#f4cde0,#f6dce9 75%,#efe2f6);box-shadow:inset 3px 0 #ba4b80;opacity:0;transition:transform .28s cubic-bezier(.22,1,.36,1),width .25s ease,height .25s ease,opacity .15s ease;will-change:transform}\n.workbench-nav a.active .nav-symbol{animation:yzg-icon .26s ease-out}\n@keyframes yzg-icon{0%{transform:scale(.88)}65%{transform:scale(1.09)}100%{transform:scale(1)}}\n\n.module-card:focus-within,.workspace-quick-card:focus-visible,.yzg-task:focus-within{outline:2px solid #ba4b81;outline-offset:2px}\n.yzg-task[open]>.yzg-links,.ship-page details[open]>:not(summary),.photo-external .yzg-tool-group{animation:yzg-reveal .2s ease-out}\n@keyframes yzg-reveal{from{opacity:.35;transform:translateY(-3px)}to{opacity:1;transform:translateY(0)}}\n.mc-clock time,.mc-week,.mc-holiday strong{font-variant-numeric:tabular-nums}\n.mc-live i{animation:yzg-live 2.4s ease-in-out infinite}\n@keyframes yzg-live{50%{opacity:.55}}\n.yzg-ai-status{display:inline-flex;align-items:center;gap:9px;margin:8px 0;color:#89436b;font-size:13px}\n.yzg-ai-orb{width:24px;height:24px;border-radius:50%;background:radial-gradient(circle at 30% 25%,#fff 4%,#f6b7d6 32%,#a998e6 60%,#86ccef 85%);box-shadow:0 0 10px #d493ca70;animation:yzg-orb 1.6s ease-in-out infinite alternate}\n@keyframes yzg-orb{to{transform:scale(.84) rotate(35deg);box-shadow:0 0 15px #a998e680}}\n.photo-editor button[data-tool][aria-pressed=true],.photo-editor button[data-zone][aria-pressed=true],.photo-editor button[data-pan][aria-pressed=true]{outline:2px solid #b64b80;outline-offset:1px;box-shadow:0 0 0 3px #f8d7e6}\n.photo-editor .photo-view-actions output,.photo-editor [data-zoom]{font-variant-numeric:tabular-nums;font-weight:650}\n.photo-editor .photo-canvas-wrap:focus-within{outline:2px solid #ca83a8;outline-offset:2px}\n.photo-editor [data-overlay]{touch-action:none}\n:where(button,a,input,select,textarea,summary):focus-visible{outline:2px solid #ae3973;outline-offset:2px}\n@media(prefers-reduced-motion:reduce){\n.dashboard-intro::before,.workbench-nav a.active .nav-symbol,.yzg-task[open]>.yzg-links,.ship-page details[open]>:not(summary),.photo-external .yzg-tool-group,.mc-live i,.yzg-ai-orb,.yzg-ripple{animation:none!important}\n.workbench-nav a,.module-card,.workspace-quick-card,.yzg-task,.material-tool,.ship-provider,.yzg-nav-indicator{transition:none!important;transform:none!important}\n.yzg-ripple{display:none!important}\n}\n\n@media(prefers-reduced-motion:reduce){\n.yzg-wave-clip{display:none!important}\n.workbench-nav.yzg-nav-ready a{transition:none!important}\n.yzg-nav-pill{transition:none!important}\n.module-card::after,.workspace-quick-card::after,.yzg-task::after,.material-tool::after,.ship-provider::after{transition:none!important}\n}\n";
const style=document.createElement('style');style.textContent=css;document.head.append(style);
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const cardSelector='.module-card,.workspace-quick-card,.yzg-task,.material-tool,.ship-provider';
document.addEventListener('pointermove',e=>{
 if(reduced()||e.pointerType!=='mouse')return;
 const card=e.target.closest?.(cardSelector);if(!card)return;
 const r=card.getBoundingClientRect();card.style.setProperty('--yzg-x',(e.clientX-r.left)+'px');card.style.setProperty('--yzg-y',(e.clientY-r.top)+'px');
},{passive:true});
function wave(e){
 if(reduced())return;
 const b=e.target.closest?.('button,.photo-primary,.workspace-quick-card,.module-card a');if(!b||b.disabled||b.closest('canvas,[data-viewport]'))return;
 const r=b.getBoundingClientRect();if(!r.width||!r.height)return;
 const x=e.type==='keydown'?r.width/2:e.clientX-r.left,y=e.type==='keydown'?r.height/2:e.clientY-r.top;
 const clip=document.createElement('span');clip.className='yzg-wave-clip';clip.setAttribute('aria-hidden','true');
 Object.assign(clip.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:getComputedStyle(b).borderRadius});
 const dot=document.createElement('span');dot.className='yzg-wave';
 const size=2*Math.hypot(Math.max(x,r.width-x),Math.max(y,r.height-y));
 Object.assign(dot.style,{width:size+'px',height:size+'px',left:x+'px',top:y+'px'});
 clip.append(dot);document.body.append(clip);dot.addEventListener('animationend',()=>clip.remove(),{once:true});setTimeout(()=>clip.remove(),750);
}
document.addEventListener('pointerdown',e=>{if(e.button===0)wave(e)},true);
document.addEventListener('keydown',e=>{if(!e.repeat&&(e.key==='Enter'||e.key===' '))wave(e)},true);
function initNav(){
 const nav=document.querySelector('.workbench-nav');if(!nav||nav.querySelector('.yzg-nav-pill'))return;
 const pill=document.createElement('span');pill.className='yzg-nav-pill';pill.setAttribute('aria-hidden','true');nav.prepend(pill);
 const sync=()=>{const a=nav.querySelector('a.active');if(!a||!a.getClientRects().length){pill.style.opacity='0';return;}
 const n=nav.getBoundingClientRect(),r=a.getBoundingClientRect();
 pill.style.transform='translate('+(r.left-n.left+nav.scrollLeft)+'px,'+(r.top-n.top+nav.scrollTop)+'px)';
 pill.style.width=r.width+'px';pill.style.height=r.height+'px';pill.style.opacity='1';};
 nav.classList.add('yzg-nav-ready');sync();
 const observer=new MutationObserver(()=>requestAnimationFrame(sync));observer.observe(nav,{subtree:true,attributes:true,attributeFilter:['class','hidden','open'],childList:true});
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(sync).observe(nav);
 window.addEventListener('resize',sync);window.addEventListener('hashchange',()=>requestAnimationFrame(sync));
}
function initAi(){
 const scan=()=>document.querySelectorAll('.ai-image-pilot [data-message]').forEach(msg=>{
  if(msg.dataset.motionReady)return;msg.dataset.motionReady='1';
  const status=document.createElement('div');status.className='yzg-ai-status';status.hidden=true;
  const orb=document.createElement('span');orb.className='yzg-ai-orb';orb.setAttribute('aria-hidden','true');
  const label=document.createElement('span');label.textContent='正在等待模型返回图片…';status.append(orb,label);msg.before(status);
  const update=()=>{status.hidden=!msg.textContent.includes('正在生成');};
  new MutationObserver(update).observe(msg,{childList:true,characterData:true,subtree:true});update();
 });
 scan();window.addEventListener('hashchange',()=>requestAnimationFrame(scan));
}
function start(){initNav();initAi();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();