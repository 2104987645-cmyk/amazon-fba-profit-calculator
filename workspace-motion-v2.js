(function(){
'use strict';
const css="\n/* Lightweight motion for the original pink workspace */\n.dashboard-intro{position:relative;isolation:isolate;overflow:hidden}\n.dashboard-intro::before{content:\"\";position:absolute;inset:-45%;z-index:-1;pointer-events:none;background:radial-gradient(ellipse at 24% 45%,#f9dce9 0%,transparent 43%),radial-gradient(ellipse at 73% 48%,#d9efff 0%,transparent 44%),radial-gradient(ellipse at 50% 75%,#eee0fa 0%,transparent 42%);opacity:.64;animation:yzg-welcome 18s ease-in-out infinite alternate}\n@keyframes yzg-welcome{0%{transform:translate(-3%,-2%) rotate(-4deg)}100%{transform:translate(4%,3%) rotate(4deg)}}\n.module-card,.workspace-quick-card,.yzg-task,.material-tool,.ship-provider{transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}\n@media(hover:hover) and (pointer:fine){\n.module-card:hover,.workspace-quick-card:hover,.yzg-task:hover,.material-tool:hover,.ship-provider:hover{transform:translateY(-2px);border-color:#dca5c3;box-shadow:0 5px 15px #9c46741c,0 0 0 1px #f1cada80}\n}\n.module-card:focus-within,.workspace-quick-card:focus-visible,.yzg-task:focus-within{outline:2px solid #ba4b81;outline-offset:2px}\n.yzg-ripple{position:fixed;pointer-events:none;z-index:9999;border-radius:50%;background:currentColor;opacity:0;transform:translate(-50%,-50%) scale(.1);animation:yzg-ripple .42s ease-out forwards}\n@keyframes yzg-ripple{0%{opacity:.22;transform:translate(-50%,-50%) scale(.12)}100%{opacity:0;transform:translate(-50%,-50%) scale(1)}}\nbutton:not(:disabled):active,.photo-primary:active,.ship-primary:active{filter:brightness(.96)}\n.workbench-nav{position:relative}\n.workbench-nav a{transition:background-color .2s ease,color .2s ease}\n.yzg-nav-indicator{position:absolute;left:1px;width:3px;border-radius:5px;background:#bd4c82;pointer-events:none;opacity:0;transition:top .22s ease,height .22s ease,opacity .15s ease;z-index:2}\n.workbench-nav a.active .nav-symbol{animation:yzg-icon .23s ease-out}\n@keyframes yzg-icon{0%{transform:scale(.86)}70%{transform:scale(1.08)}100%{transform:scale(1)}}\n.yzg-task[open]>.yzg-links,.ship-page details[open]>:not(summary),.photo-external .yzg-tool-group{animation:yzg-reveal .2s ease-out}\n@keyframes yzg-reveal{from{opacity:.35;transform:translateY(-3px)}to{opacity:1;transform:translateY(0)}}\n.mc-clock time,.mc-week,.mc-holiday strong{font-variant-numeric:tabular-nums}\n.mc-live i{animation:yzg-live 2.4s ease-in-out infinite}\n@keyframes yzg-live{50%{opacity:.55}}\n.yzg-ai-status{display:inline-flex;align-items:center;gap:9px;margin:8px 0;color:#89436b;font-size:13px}\n.yzg-ai-orb{width:24px;height:24px;border-radius:50%;background:radial-gradient(circle at 30% 25%,#fff 4%,#f6b7d6 32%,#a998e6 60%,#86ccef 85%);box-shadow:0 0 10px #d493ca70;animation:yzg-orb 1.6s ease-in-out infinite alternate}\n@keyframes yzg-orb{to{transform:scale(.84) rotate(35deg);box-shadow:0 0 15px #a998e680}}\n.photo-editor button[data-tool][aria-pressed=true],.photo-editor button[data-zone][aria-pressed=true],.photo-editor button[data-pan][aria-pressed=true]{outline:2px solid #b64b80;outline-offset:1px;box-shadow:0 0 0 3px #f8d7e6}\n.photo-editor .photo-view-actions output,.photo-editor [data-zoom]{font-variant-numeric:tabular-nums;font-weight:650}\n.photo-editor .photo-canvas-wrap:focus-within{outline:2px solid #ca83a8;outline-offset:2px}\n.photo-editor [data-overlay]{touch-action:none}\n:where(button,a,input,select,textarea,summary):focus-visible{outline:2px solid #ae3973;outline-offset:2px}\n@media(prefers-reduced-motion:reduce){\n.dashboard-intro::before,.workbench-nav a.active .nav-symbol,.yzg-task[open]>.yzg-links,.ship-page details[open]>:not(summary),.photo-external .yzg-tool-group,.mc-live i,.yzg-ai-orb,.yzg-ripple{animation:none!important}\n.workbench-nav a,.module-card,.workspace-quick-card,.yzg-task,.material-tool,.ship-provider,.yzg-nav-indicator{transition:none!important;transform:none!important}\n.yzg-ripple{display:none!important}\n}\n";
const style=document.createElement('style');style.textContent=css;document.head.append(style);
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.addEventListener('click',e=>{
 if(reduced())return;
 const b=e.target.closest('button,.photo-primary,.workspace-quick-card,.module-card a');
 if(!b||b.disabled||b.closest('canvas,[data-viewport]')||b.matches('input,select'))return;
 const r=b.getBoundingClientRect();if(!r.width||!r.height)return;
 const dot=document.createElement('span');dot.className='yzg-ripple';dot.setAttribute('aria-hidden','true');
 const size=Math.min(220,Math.max(30,Math.min(r.width,r.height)*1.7));
 Object.assign(dot.style,{width:size+'px',height:size+'px',left:(e.detail?e.clientX:r.left+r.width/2)+'px',top:(e.detail?e.clientY:r.top+r.height/2)+'px',color:getComputedStyle(b).color});
 document.body.append(dot);dot.addEventListener('animationend',()=>dot.remove(),{once:true});setTimeout(()=>dot.remove(),700);
},true);
function initNav(){
 const nav=document.querySelector('.workbench-nav');if(!nav||nav.querySelector('.yzg-nav-indicator'))return;
 const line=document.createElement('span');line.className='yzg-nav-indicator';line.setAttribute('aria-hidden','true');nav.append(line);
 const sync=()=>{const a=nav.querySelector('a.active');if(!a||!a.getClientRects().length){line.style.opacity='0';return;}
 const n=nav.getBoundingClientRect(),r=a.getBoundingClientRect();
 line.style.top=(r.top-n.top+nav.scrollTop+Math.min(8,r.height*.2))+'px';line.style.height=Math.max(8,r.height-Math.min(16,r.height*.4))+'px';line.style.opacity='1';};
 const observer=new MutationObserver(sync);observer.observe(nav,{subtree:true,attributes:true,attributeFilter:['class','hidden']});
 window.addEventListener('resize',sync);window.addEventListener('hashchange',()=>requestAnimationFrame(sync));sync();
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