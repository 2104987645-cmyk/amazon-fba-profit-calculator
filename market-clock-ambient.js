(function(){const style=document.createElement('style');style.textContent="\n.market-calendar .mc-world{background:linear-gradient(115deg,#fcf2f8,#f0edfb 55%,#e9f5fd)}\n.market-calendar .mc-clocks{gap:0;background:#f8f3f9;border-color:#dfd2e1}\n.market-calendar .mc-clock{--mc-day-hue:330;--mc-night-hue:255;--mc-hue:var(--mc-day-hue);--mc-sat:65%;--mc-light:94%;position:relative;isolation:isolate;\n background:linear-gradient(120deg,hsl(var(--mc-hue) var(--mc-sat) var(--mc-light)),hsl(calc(var(--mc-hue) + 24) 65% 96%),hsl(calc(var(--mc-hue) + 42) 68% 93%),hsl(var(--mc-hue) var(--mc-sat) var(--mc-light));\n background-size:240% 240%;animation:mc-sky-flow 15s ease-in-out infinite;transition:box-shadow .22s ease;box-shadow:inset 0 0 0 1px transparent}\n.mc-clock:nth-child(2){--mc-day-hue:315;--mc-night-hue:255}\n.mc-clock:nth-child(3){--mc-day-hue:295;--mc-night-hue:245}\n.mc-clock:nth-child(4){--mc-day-hue:255;--mc-night-hue:265}\n.mc-clock:nth-child(5){--mc-day-hue:225;--mc-night-hue:240}\n.mc-clock:nth-child(6){--mc-day-hue:345;--mc-night-hue:260}\n.mc-clock[data-phase=\"night\"]{--mc-hue:var(--mc-night-hue);--mc-sat:55%;--mc-light:90%}\n.mc-clock[data-phase=\"dawn\"],.mc-clock[data-phase=\"dusk\"]{--mc-sat:70%;--mc-light:91%}\n@keyframes mc-sky-flow{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}\n@media(hover:hover) and (pointer:fine){.market-calendar .mc-clock:hover{box-shadow:inset 0 0 0 1px #c989b8,inset 0 0 18px #fff8}}\n.mc-clock time{font-variant-numeric:tabular-nums;letter-spacing:-.045em}\n.mc-clock time .mc-digit,.mc-clock time .mc-separator{display:inline-block}\n.mc-clock time .mc-digit{min-width:.55em;text-align:center}\n.mc-holiday[data-soon=\"true\"]{border-radius:8px;background:#fff1d6;padding:3px 6px;color:#805219;box-shadow:inset 0 0 0 1px #efd4a0}\n.mc-holiday[data-soon=\"true\"] strong{color:#98500b}\n.mc-holiday[data-today=\"true\"]{background:#ffe4a8}\n@media(prefers-reduced-motion:reduce){.market-calendar .mc-clock{animation:none!important;transition:none!important}}\n";document.head.append(style);})();
(function (root) {
  'use strict';
  const zones = [
    ['🇨🇳','北京','Asia/Shanghai'], ['🇺🇸','美东','America/New_York'],
    ['🇺🇸','美西','America/Los_Angeles'], ['🇬🇧','英国','Europe/London'],
    ['🇪🇺','欧洲','Europe/Berlin'], ['🇯🇵','日本','Asia/Tokyo']
  ];
  // Hong Kong Observatory Gregorian–Lunar calendar, 2025–2034.
  const lunarNewYear = {2025:'01-29',2026:'02-17',2027:'02-06',2028:'01-26',
    2029:'02-13',2030:'02-03',2031:'01-23',2032:'02-11',2033:'01-31',2034:'02-19'};
  const dayMs = 86400000;
  const dayNumber = (y,m,d) => Date.UTC(y,m-1,d)/dayMs;
  const dateKey = n => new Date(n*dayMs).toISOString().slice(0,10);
  function nthWeekday(y,m,weekday,n) {
    const first = new Date(Date.UTC(y,m-1,1)).getUTCDay();
    return 1 + (weekday-first+7)%7 + 7*(n-1);
  }
  function isoWeek(y,m,d) {
    const n=dayNumber(y,m,d), weekday=(new Date(n*dayMs).getUTCDay()+6)%7;
    const thursday=n+3-weekday, year=new Date(thursday*dayMs).getUTCFullYear();
    return {year,week:Math.floor((thursday-dayNumber(year,1,1))/7)+1};
  }
  function eventsForYear(y) {
    const thanksgiving=nthWeekday(y,11,4,4);
    return [
      ['元旦',dayNumber(y,1,1),'新年开售与库存检查'],
      ['春节',lunarNewYear[y] ? dayNumber(y,...lunarNewYear[y].split('-').map(Number)) : null,'供应商停工与头程安排'],
      ['情人节',dayNumber(y,2,14),'礼品类备货与配送截止'],
      ['美国感恩节',dayNumber(y,11,thanksgiving),'旺季库存与客服排班'],
      ['黑色星期五',dayNumber(y,11,thanksgiving)+1,'活动报名与库存检查'],
      ['网络星期一',dayNumber(y,11,thanksgiving)+4,'广告预算与库存跟踪'],
      ['圣诞节',dayNumber(y,12,25),'礼品配送时效与售后安排']
    ].filter(e=>e[1]!==null).map(([name,day,tip])=>({name,day,tip}));
  }
  function upcoming(y,m,d) {
    const today=dayNumber(y,m,d), next=new Map();
    for (const year of [y,y+1]) for (const e of eventsForYear(year))
      if (e.day>=today && !next.has(e.name)) next.set(e.name,{...e,remaining:e.day-today,date:dateKey(e.day)});
    return [...next.values()].sort((a,b)=>a.day-b.day);
  }
  const formatters=zones.map(([, ,timeZone])=>new Intl.DateTimeFormat('en-GB',{
    timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
  }));
  function parts(f,now) {
    return Object.fromEntries(f.formatToParts(now).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
  }
  const api={zones,lunarNewYear,dayNumber,nthWeekday,isoWeek,eventsForYear,upcoming,parts};
  if (typeof module==='object' && module.exports) module.exports=api;
  if (!root.document) return;
  let expanded=false,lastDay='';
  function mount() {
    const intro=root.document.querySelector('.dashboard-page .dashboard-intro');
    if (!intro || root.document.getElementById('marketCalendar')) return;
    const el=root.document.createElement('section');
    el.id='marketCalendar'; el.className='market-calendar'; el.setAttribute('aria-label','全球站点时间与节日');
    el.innerHTML='<div class="mc-world"><div class="mc-heading"><div><span class="mc-eyebrow">WORLD CLOCK</span><h2>全球实时钟</h2></div><span class="mc-live"><i aria-hidden="true"></i>实时更新</span></div><div class="mc-clocks" aria-label="全球站点时间"></div><p class="mc-caption">站点当地时间 · 自动适配夏令时</p></div><div class="mc-events"><div class="mc-week"></div><div class="mc-holidays"></div><button type="button" class="mc-toggle" aria-expanded="false">节日详情</button></div><div class="mc-details" hidden></div>';
    const clocks=el.querySelector('.mc-clocks');
    zones.forEach(([flag,name,zone],i)=>{
      const item=root.document.createElement('div');item.className='mc-clock';item.title=zone;
      const cities=['上海 / 北京','纽约','洛杉矶','伦敦','柏林','东京'];
      item.innerHTML='<div class="mc-clock-label"><span class="mc-flag" aria-hidden="true">'+flag+'</span><span class="mc-city">'+name+'</span><span class="mc-location">'+cities[i]+'</span></div><time data-clock="'+i+'"></time><span class="mc-date" data-clock-date="'+i+'"></span>';
      clocks.append(item);
    });
    el.querySelector('.mc-toggle').addEventListener('click',()=>{
      expanded=!expanded; const btn=el.querySelector('.mc-toggle');
      btn.setAttribute('aria-expanded',String(expanded));btn.textContent=expanded?'收起详情':'节日详情';
      el.querySelector('.mc-details').hidden=!expanded;
    });
    const fx=root.document.querySelector('.dashboard-page [data-home-fx]');
    if(fx)fx.after(el);else intro.after(el);lastDay='';tick();
  }
  function renderClockDigits(t,value) {
    t.dataset.motionClock='1';
    if(!t.children.length){
      for(const ch of value){const span=document.createElement('span');span.className=ch===':'?'mc-separator':'mc-digit';span.textContent=ch;t.append(span);}
      return;
    }
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    Array.from(t.children).forEach((span,i)=>{
      if(span.textContent===value[i])return;
      span.textContent=value[i];
      if(!reduce&&span.animate){span.getAnimations().forEach(a=>a.cancel());span.animate([{opacity:.65},{opacity:1}],{duration:220,easing:'ease-out'});}
    });
  }
  function tick() {
    const el=root.document.getElementById('marketCalendar'); if(!el)return;
    const now=new Date();let beijing;
    formatters.forEach((f,i)=>{
      const p=parts(f,now);if(i===0)beijing=p;
      const t=el.querySelector('[data-clock="'+i+'"]');
      const value=p.hour+':'+p.minute+':'+p.second;
      renderClockDigits(t,value);
      const hour=+p.hour,phase=hour<5||hour>=20?'night':hour<8?'dawn':hour<17?'day':'dusk';
      const card=t.closest('.mc-clock');if(card.dataset.phase!==phase)card.dataset.phase=phase;
      t.dateTime=now.toISOString();
      const date=el.querySelector('[data-clock-date="'+i+'"]');
      const weekday=['周日','周一','周二','周三','周四','周五','周六'][new Date(Date.UTC(+p.year,+p.month-1,+p.day)).getUTCDay()];
      const dateText=(+p.month)+'月'+(+p.day)+'日 '+weekday;
      if(date.textContent!==dateText)date.textContent=dateText;
    });
    const key=beijing.year+'-'+beijing.month+'-'+beijing.day;if(key===lastDay)return;lastDay=key;
    const y=+beijing.year,m=+beijing.month,d=+beijing.day,week=isoWeek(y,m,d);
    const yearLeft=dayNumber(y+1,1,1)-dayNumber(y,m,d);
    el.querySelector('.mc-week').textContent=week.year+' 年第 '+week.week+' 周，距 '+(y+1)+' 年 '+yearLeft+' 天';
    const events=upcoming(y,m,d);
    const row=el.querySelector('.mc-holidays');row.replaceChildren();
    events.filter(e=>['春节','情人节','黑色星期五','网络星期一','圣诞节'].includes(e.name)).forEach(e=>{
      const item=root.document.createElement('span');item.className='mc-holiday';
      item.title=e.date+' · '+e.tip;item.dataset.soon=String(e.remaining<=7);item.dataset.today=String(e.remaining===0);
      item.append('距 ',Object.assign(root.document.createElement('b'),{textContent:e.name}),' ');
      const n=root.document.createElement('strong');n.textContent=e.remaining===0?'今日':e.remaining+' 天';
      item.append(n);row.append(item);
    });
    const details=el.querySelector('.mc-details');details.replaceChildren();
    events.forEach(e=>{
      const item=root.document.createElement('div');
      const title=root.document.createElement('b');title.textContent=e.name+' · '+e.date;
      const tip=root.document.createElement('span');tip.textContent=e.tip+' · '+(e.remaining===0?'今日':'还有 '+e.remaining+' 天');
      item.append(title,tip);details.append(item);
    });
    const note=root.document.createElement('p');note.textContent='倒计时按北京时间自然日计算。活动日期和法定调休以平台或当地公告为准。春节日期参考香港天文台，覆盖至 2034 年。';details.append(note);
  }
  root.addEventListener('hashchange',mount);
  root.addEventListener('workbench:route-ready',mount);
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount);else mount();
  root.setInterval(tick,1000);
})(typeof window!=='undefined'?window:globalThis);
