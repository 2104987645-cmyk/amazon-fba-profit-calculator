(function(){
'use strict';
const currencies=[['USD','美元'],['EUR','欧元'],['GBP','英镑'],['JPY','日元'],['CAD','加元'],['MYR','马来西亚林吉特'],['SGD','新加坡元'],['THB','泰铢'],['MXN','墨西哥比索'],['BRL','巴西雷亚尔']];
const key='workbench.home.fx.v1',ttl=30*60*1000,endpoint='https://api.frankfurter.dev/v2/rates?base=CNY&quotes='+currencies.map(c=>c[0]).join(',');
let cache=null,pending=null;
function read(){
 if(cache)return cache;
 try{const v=JSON.parse(localStorage.getItem(key)||'null');if(valid(v))cache=v;}catch{}
 return cache;
}
function valid(v){return !!v&&Number.isFinite(v.time)&&v.time<=Date.now()+60000&&Array.isArray(v.rows)&&currencies.every(([code])=>v.rows.some(r=>r.code===code&&Number.isFinite(r.rate)&&r.rate>0&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)));}
function stamp(t){return new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date(t));}
function draw(message){
 const host=document.querySelector('[data-home-fx]');if(!host)return;
 const data=read(),list=host.querySelector('.home-fx-list'),info=host.querySelector('[data-fx-info]');
 if(data){
  for(const [code] of currencies){
   const row=data.rows.find(r=>r.code===code),el=list.querySelector('[data-code="'+code+'"]');
   el.querySelector('strong').textContent=row.rate.toFixed(4);
   el.title='参考汇率日期 '+row.date+'，1 '+code+' = '+row.rate.toFixed(6)+' CNY';
  }
  const dates=[...new Set(data.rows.map(r=>r.date))].sort();
  info.textContent='获取于 '+stamp(data.time)+' · 数据日期 '+(dates.length===1?dates[0]:dates[0]+' 至 '+dates[dates.length-1])+(message?' · '+message:'');
 }else{
  info.textContent=message||'正在获取参考汇率…';
  list.querySelectorAll('strong').forEach(e=>e.textContent='—');
 }
 const btn=host.querySelector('[data-fx-refresh]');btn.disabled=!!pending;btn.textContent=pending?'更新中…':'刷新';
}
async function refresh(force=false){
 const data=read();
 if(pending){draw();return pending;}
 if(!force&&data&&Date.now()-data.time<ttl){draw();return;}
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 pending=(async()=>{
  const response=await fetch(endpoint,{signal:controller.signal,cache:'no-cache'});
  if(!response.ok)throw Error('HTTP '+response.status);
  const raw=await response.json();
  if(!Array.isArray(raw))throw Error('Invalid data');
  const rows=raw.filter(r=>r.base==='CNY'&&currencies.some(([c])=>c===r.quote)).map(r=>({code:r.quote,rate:1/Number(r.rate),date:r.date}));
  const next={time:Date.now(),rows};if(!valid(next))throw Error('Incomplete data');
  cache=next;try{localStorage.setItem(key,JSON.stringify(next));}catch{}
 })();
 draw();
 try{await pending;pending=null;draw();}
 catch{pending=null;draw(read()?'更新失败，显示上次数据':'获取失败，请刷新重试');}
 finally{clearTimeout(timer);}
}
function mount(){
 const page=document.querySelector('.dashboard-page'),intro=page?.querySelector('.dashboard-intro');
 if(!intro||page.querySelector('[data-home-fx]'))return;
 const host=document.createElement('section');host.className='home-fx';host.dataset.homeFx='';host.setAttribute('aria-label','人民币参考汇率');
 host.innerHTML='<div class="home-fx-head"><div><h2>实时汇率</h2><span data-fx-info role="status"></span></div><div class="home-fx-actions"><a href="https://frankfurter.dev/" target="_blank" rel="noopener noreferrer" title="各央行公布的参考汇率，非实时成交价">参考汇率 · Frankfurter ↗</a><button type="button" data-fx-refresh>刷新</button></div></div><div class="home-fx-list"></div>';
 const list=host.querySelector('.home-fx-list');
 for(const [code,name] of currencies){
  const item=document.createElement('div');item.className='home-fx-item';item.dataset.code=code;
  const label=document.createElement('span');label.textContent=name+' '+code;
  const value=document.createElement('div'),number=document.createElement('strong');number.textContent='—';value.append('1 '+code+' = ',number,' CNY');item.append(label,value);list.append(item);
 }
 const clock=page.querySelector('#marketCalendar');if(clock)clock.before(host);else intro.after(host);host.querySelector('[data-fx-refresh]').onclick=()=>refresh(true);refresh();
}
window.addEventListener('workbench:route-ready',mount);
window.addEventListener('hashchange',mount);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.querySelector('[data-home-fx]'))refresh();});
setInterval(()=>{if(!document.hidden&&document.querySelector('[data-home-fx]'))refresh();},ttl);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
