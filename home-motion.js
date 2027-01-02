(()=>{'use strict';
const selector='.dashboard-intro,.home-fx,.home-fx-item,.mc-clock,.yzg-task,.workspace-quick-card,.module-card,.planned-modules';
const reduce=matchMedia('(prefers-reduced-motion: reduce)'), seen=new WeakSet(), pages=new WeakSet();
let observer, pending=false;
function phase(){return -(performance.now()%12000)+'ms';}
function scan(){
 pending=false;
 const page=document.querySelector('.dashboard-page');if(!page)return;
 if(!pages.has(page)){pages.add(page);page.style.setProperty('--home-phase',phase());}
 if(reduce.matches||!observer)return;
 page.querySelectorAll(selector).forEach(el=>{if(!seen.has(el)){seen.add(el);observer.observe(el);}});
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(scan);}}
if('IntersectionObserver' in window){
 observer=new IntersectionObserver(entries=>entries.forEach(({target:el,isIntersecting})=>{
  if(!isIntersecting||reduce.matches){el.classList.remove('home-motion-visible');return;}
  el.style.setProperty('--home-phase',phase());el.classList.add('home-motion-visible');
  if(!el.dataset.homeEntered&&el.matches('.yzg-task,.workspace-quick-card,.module-card')){
   el.dataset.homeEntered='1';
   if(el.animate)el.animate([{opacity:.8,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:380,easing:'ease-out'});
  }
 }),{threshold:0});
}
function init(){
 scan();
 const root=document.querySelector('#workbenchView')||document.body;
 new MutationObserver(records=>{
  if(records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches(selector+',.dashboard-page')||n.querySelector(selector+',.dashboard-page')))))schedule();
 }).observe(root,{childList:true,subtree:true});
}
reduce.addEventListener('change',()=>{document.querySelectorAll('.home-motion-visible').forEach(el=>el.classList.remove('home-motion-visible'));schedule();});
window.addEventListener('workbench:route-ready',schedule);window.addEventListener('hashchange',schedule);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();