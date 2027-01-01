(function(){
'use strict';
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const style=document.createElement('style');
style.textContent=`
@keyframes yzg-welcome-glow{from{opacity:.18}to{opacity:.7}}
@keyframes yzg-welcome-text{from{opacity:.55;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
@keyframes yzg-welcome-peek{from{opacity:.35;transform:translateY(9px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes yzg-welcome-star{0%,100%{opacity:0;transform:scale(.45) rotate(-12deg)}45%{opacity:.9;transform:scale(1) rotate(8deg)}}
@keyframes yzg-welcome-card{from{opacity:.62;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
.yzg-welcome-run .dashboard-intro::before{animation:yzg-flow 24s ease-in-out infinite alternate,yzg-welcome-glow .3s ease-out both}
.yzg-welcome-run .home-welcome h1{animation:yzg-welcome-text .4s .2s ease-out both}
.yzg-welcome-run .home-welcome-meta{animation:yzg-welcome-text .35s .3s ease-out both}
.yzg-welcome-run .dashboard-intro .cinna-blended-art,.yzg-welcome-run .dashboard-artwork{animation:yzg-welcome-peek .5s .5s ease-out both;transform-origin:80% 80%}
.yzg-welcome-run .workspace-quick-card{animation:yzg-welcome-card .3s var(--yzg-enter-delay,.7s) ease-out both}
.yzg-welcome-stars{position:absolute;right:8%;top:16%;width:22%;height:62%;pointer-events:none;z-index:2}
.yzg-welcome-stars i{position:absolute;width:11px;height:15px;background:#e9a8c8;clip-path:polygon(50% 0,62% 36%,100% 50%,62% 64%,50% 100%,38% 64%,0 50%,38% 36%);opacity:0;animation:yzg-welcome-star .52s .52s ease-in-out both}
.yzg-welcome-stars i:nth-child(2){left:45%;top:8%;background:#94bfe9;animation-delay:.62s;width:8px;height:11px}
.yzg-welcome-stars i:nth-child(3){left:86%;top:55%;background:#bca5e1;animation-delay:.7s;width:9px;height:12px}
.yzg-welcome-stars i:first-child{left:5%;top:43%}
@media(max-width:700px){.yzg-welcome-stars{right:5%;width:24%}.yzg-welcome-stars i{width:7px;height:10px}}
@media(prefers-reduced-motion:reduce){.yzg-welcome-run .dashboard-intro::before,.yzg-welcome-run .home-welcome h1,.yzg-welcome-run .home-welcome-meta,.yzg-welcome-run .dashboard-intro .cinna-blended-art,.yzg-welcome-run .dashboard-artwork,.yzg-welcome-run .workspace-quick-card,.yzg-welcome-stars i{animation:none!important}.yzg-welcome-stars{display:none!important}}

/* Task and personal sections participate in the same welcome sequence. */
@keyframes yzg-section-in{from{opacity:.6;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}
@keyframes yzg-chip-in{from{opacity:.6;transform:translateY(3px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
.yzg-welcome-run .yzg-tasks h2{animation:yzg-section-in .3s .48s ease-out both}
.yzg-welcome-run .yzg-task{animation:yzg-section-in .32s var(--yzg-task-delay,.62s) ease-out both}
.yzg-welcome-run .yzg-task:nth-child(2){--yzg-task-delay:.66s}
.yzg-welcome-run .yzg-task:nth-child(3){--yzg-task-delay:.71s}
.yzg-welcome-run .yzg-task:nth-child(4){--yzg-task-delay:.76s}
.yzg-welcome-run .yzg-task:nth-child(5){--yzg-task-delay:.81s}
.yzg-welcome-run .yzg-personal-panel{animation:yzg-section-in .32s .88s ease-out both}
.yzg-welcome-run .yzg-personal-panel:nth-child(2){animation-delay:.96s}
.yzg-welcome-run .yzg-personal-panel .yzg-links a{animation:yzg-chip-in .28s .99s ease-out both}
.yzg-welcome-run .yzg-personal-panel .yzg-links a:nth-child(3n+2){animation-delay:1.04s}
.yzg-welcome-run .yzg-personal-panel .yzg-links a:nth-child(3n){animation-delay:1.09s}
.yzg-task summary:after{display:inline-block;transition:transform .2s ease}
.yzg-task[open] summary:after{transform:rotate(180deg)}
.yzg-task .yzg-task-icon,.yzg-personal .yzg-links a,.yzg-personal .yzg-clear{transition:transform .18s ease,background-color .18s ease,box-shadow .18s ease}
@media(hover:hover) and (pointer:fine){
 .yzg-task summary:hover .yzg-task-icon{transform:scale(1.06);box-shadow:0 0 12px #e9a8c850}
 .yzg-personal .yzg-links a:hover,.yzg-personal .yzg-clear:hover{transform:translateY(-2px);box-shadow:0 3px 9px #a9578030}
}
.yzg-task summary:active .yzg-task-icon,.yzg-personal .yzg-links a:active{transform:scale(.97)}
@media(prefers-reduced-motion:reduce){
 .yzg-welcome-run .yzg-tasks h2,.yzg-welcome-run .yzg-task,.yzg-welcome-run .yzg-personal-panel,.yzg-welcome-run .yzg-personal-panel .yzg-links a{animation:none!important}
 .yzg-task summary:after,.yzg-task .yzg-task-icon,.yzg-personal .yzg-links a,.yzg-personal .yzg-clear{transition:none!important;transform:none!important}
}

/* Extended entrance and responsive dashboard refinements */
.yzg-welcome-run .dashboard-intro::before{animation:yzg-flow 24s ease-in-out infinite alternate,yzg-welcome-glow .55s ease-out both}
.yzg-welcome-run .home-welcome h1{animation-duration:.5s;animation-delay:.25s}
.yzg-welcome-run .home-welcome-meta{animation-duration:.45s;animation-delay:.42s}
.yzg-welcome-run .dashboard-intro .cinna-blended-art,.yzg-welcome-run .dashboard-artwork{animation-duration:.8s;animation-delay:.65s}
.dashboard-intro .cinna-blended-art{filter:contrast(1.06) saturate(1.12)}
.yzg-welcome-stars i{animation-duration:.8s;animation-delay:.85s}
.yzg-welcome-stars i:nth-child(2){animation-delay:1s}
.yzg-welcome-stars i:nth-child(3){animation-delay:1.15s}
.yzg-welcome-run .yzg-tasks h2{animation-duration:.4s;animation-delay:.8s}
.yzg-welcome-run .yzg-task{animation-duration:.42s;--yzg-task-delay:1.08s}
.yzg-welcome-run .yzg-task:nth-child(2){--yzg-task-delay:1.16s}
.yzg-welcome-run .yzg-task:nth-child(3){--yzg-task-delay:1.24s}
.yzg-welcome-run .yzg-task:nth-child(4){--yzg-task-delay:1.32s}
.yzg-welcome-run .yzg-task:nth-child(5){--yzg-task-delay:1.40s}
.yzg-welcome-run .yzg-personal-panel{animation-duration:.42s;animation-delay:1.55s}
.yzg-welcome-run .yzg-personal-panel:nth-child(2){animation-delay:1.65s}
.yzg-welcome-run .yzg-personal-panel .yzg-links a{animation-duration:.32s;animation-delay:1.79s}
.yzg-welcome-run .yzg-personal-panel .yzg-links a:nth-child(3n+2){animation-delay:1.85s}
.yzg-welcome-run .yzg-personal-panel .yzg-links a:nth-child(3n){animation-delay:1.91s}
.yzg-welcome-run .workspace-quick-card{animation-duration:.42s;animation-delay:calc(var(--yzg-enter-delay,.7s) + 1.08s)}
.yzg-task-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr));align-items:stretch}
.yzg-task{min-width:0}
.yzg-task summary{min-height:42px}
.yzg-task summary>span:not(.yzg-task-icon){min-width:0}
.yzg-personal{align-items:start}
.yzg-personal:has(.yzg-favorite-help){grid-template-columns:minmax(190px,.7fr) minmax(0,2fr)}
.yzg-personal-panel{min-width:0;padding:14px 16px}
.yzg-personal .yzg-links{gap:8px;align-items:flex-start}
.yzg-personal .yzg-links a{display:inline-flex;align-items:center;min-height:30px}
.yzg-favorite-help{border:1px solid #e3c9d8;background:#fff8fc;color:#82264e;border-radius:9px;padding:6px 10px;cursor:pointer;font:inherit;font-size:13px}
.workspace-quick-grid,.module-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr))}
.workspace-quick-card,.module-card{min-width:0}
.workspace-quick-card strong,.module-card h3{overflow-wrap:anywhere}
.mc-clock time{font-variant-numeric:tabular-nums;display:inline-block}
.workbench-sidebar .workbench-nav a.active .nav-symbol{box-shadow:0 0 0 1px #db9bbb,0 2px 8px #b9548230}
.workbench-sidebar .workbench-nav a.active{font-weight:750}
@media(max-width:700px){
 .yzg-task-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr))}
 .yzg-personal,.yzg-personal:has(.yzg-favorite-help){grid-template-columns:1fr}
 .workspace-quick-grid,.module-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr))}
}

/* Tool cards share the home entrance timeline. */
.yzg-welcome-run .module-section .module-heading{animation:yzg-section-in .45s .48s ease-out both}
.yzg-welcome-run .module-section .workspace-filters{animation:yzg-section-in .4s .6s ease-out both}
.yzg-welcome-run .module-section .module-card{animation:yzg-welcome-card .52s var(--yzg-tool-delay,.7s) ease-out both}
@media(prefers-reduced-motion:reduce){
 .yzg-welcome-run .module-section .module-heading,
 .yzg-welcome-run .module-section .workspace-filters,
 .yzg-welcome-run .module-section .module-card{animation:none!important}
}
`;
document.head.append(style);
let timer=0,frame=0,secondFrame=0,activePage=null,stars=null;
const home=()=> (location.hash.slice(1)||'/').split('?')[0]==='/';
function clear(){
 clearTimeout(timer);cancelAnimationFrame(frame);cancelAnimationFrame(secondFrame);
 activePage?.classList.remove('yzg-welcome-run');stars?.remove();activePage=null;stars=null;
}
function play(){
 clear();if(!home()||motion.matches)return;
 const page=document.querySelector('.dashboard-page'),hero=page?.querySelector('.dashboard-intro');if(!hero)return;
 // Recreate the decoration and restart CSS animations on every activation.
 activePage=page;
 void hero.offsetWidth;
 frame=requestAnimationFrame(()=>{secondFrame=requestAnimationFrame(()=>{
  if(!home()||motion.matches||!page.isConnected){clear();return;}
  stars=document.createElement('span');stars.className='yzg-welcome-stars';stars.setAttribute('aria-hidden','true');
  for(let i=0;i<3;i++)stars.append(document.createElement('i'));
  hero.append(stars);
  page.querySelectorAll('.workspace-quick-card').forEach((card,i)=>card.style.setProperty('--yzg-enter-delay',(.7+Math.min(i,4)*.045)+'s'));
  page.querySelectorAll('.module-section .module-card').forEach((card,i)=>card.style.setProperty('--yzg-tool-delay',(.68+Math.min(Math.floor(i/4),5)*.075)+'s'));
  page.classList.add('yzg-welcome-run');
  timer=setTimeout(clear,2600);
 });});
}
window.addEventListener('hashchange',()=>{if(!home())clear();});
window.addEventListener('workbench:route-ready',()=>{if(home())play();else clear();});
document.addEventListener('click',e=>{
 const link=e.target.closest?.('a');if(!link||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const href=link.getAttribute('href');
 const isHome=link.dataset.route==='/'||link.classList.contains('rail-home')||href==='#/';
 if(!isHome)return;
 // Same-fragment links do not fire hashchange, including the compact navigation rail.
 if(home())play();
},true);
motion.addEventListener('change',()=>{if(motion.matches)clear();});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',play,{once:true});else play();
})();

(function(){
'use strict';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function enhance(){
 const page=document.querySelector('.dashboard-page');if(!page)return;
 const panel=page.querySelector('.yzg-personal-panel');
 if(panel&&!panel.querySelector('.yzg-links,.yzg-favorite-help')){
  const button=document.createElement('button');button.type='button';button.className='yzg-favorite-help';button.textContent='去工具列表收藏 ☆';
  button.onclick=()=>{const section=page.querySelector('.module-section');if(!section)return;section.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});section.querySelector('.workspace-module-search')?.focus({preventScroll:true});};
  panel.append(button);
 }
 page.querySelectorAll('.mc-clock time').forEach(t=>{
  if(t.dataset.motionClock)return;t.dataset.motionClock='1';
  new MutationObserver(()=>{if(!reduced.matches&&t.animate){t.getAnimations().forEach(a=>a.cancel());t.animate([{opacity:.78},{opacity:1}],{duration:180,easing:'ease-out'});}}).observe(t,{childList:true,characterData:true,subtree:true});
 });
}
let pending=false;
function queue(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;enhance();});}
const view=document.querySelector('#workbenchView');
if(view)new MutationObserver(records=>{
 if(records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches('.yzg-personal-panel,.mc-clock,.dashboard-page')||n.querySelector('.yzg-personal-panel,.mc-clock')))))queue();
}).observe(view,{childList:true,subtree:true});
window.addEventListener('hashchange',queue);queue();
})();
