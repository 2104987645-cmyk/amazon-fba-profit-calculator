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
    const tasks=root.document.querySelector('.dashboard-page .yzg-tasks');
    if(tasks)tasks.before(el);else intro.after(el);lastDay='';tick();
  }
  function tick() {
    const el=root.document.getElementById('marketCalendar'); if(!el)return;
    const now=new Date();let beijing;
    formatters.forEach((f,i)=>{
      const p=parts(f,now);if(i===0)beijing=p;
      const t=el.querySelector('[data-clock="'+i+'"]');
      const value=p.hour+':'+p.minute+':'+p.second;
      if(t.textContent!==value)t.textContent=value;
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
      item.title=e.date+' · '+e.tip;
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
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount);else mount();
  root.setInterval(tick,1000);
})(typeof window!=='undefined'?window:globalThis);
