/* Shenzhen time and weather forecast for the homepage. */
(function(){
'use strict';
const zone='Asia/Shanghai',cacheKey='yuanziguo-shenzhen-weather-v1';
const endpoint='https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=22.5431&lon=114.0579';
const style=document.createElement('style');
style.textContent=`
.dashboard-intro .home-welcome{min-width:0}
.dashboard-intro .home-welcome-meta{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;margin-top:5px}
.home-welcome-meta #homeBeijingTime{font-size:13px;color:#65546a;white-space:nowrap}
.home-welcome-meta time{font-size:14px;color:#65546a;white-space:nowrap}
.home-welcome-meta .home-weather{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;background:#ffffffa8;border:1px solid #ebdce8;border-radius:20px;padding:4px 10px;color:#54435f}
.dashboard-intro .home-weather span{font-size:14px;color:#54435f}
.home-weather a{font-size:10px;color:#765577;text-decoration:underline;text-underline-offset:2px}
.home-weather button{border:0;background:transparent;color:#872451;font-size:12px;cursor:pointer;padding:0}
.home-weather button[hidden]{display:none}
@media(max-width:700px){.home-welcome-meta time,.dashboard-intro .home-weather span{font-size:12px}.home-welcome-meta{gap:5px!important}.home-welcome-meta .home-weather{padding:3px 7px}}
`;
document.head.append(style);
const dateFormat=new Intl.DateTimeFormat('zh-CN',{timeZone:zone,year:'numeric',month:'long',day:'numeric',weekday:'long'});
function greetingAt(date){
 const hour=new Date(date.getTime()+8*3600000).getUTCHours();
 return hour<5?'晚上好':hour<11?'早上好':hour<13?'中午好':hour<18?'下午好':'晚上好';
}
const timeFormat=new Intl.DateTimeFormat('zh-CN',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function setText(e,s){if(e&&e.textContent!==s)e.textContent=s;}
function updateClock(){
 const greeting=document.querySelector('#homeGreeting');if(!greeting)return;
 const now=new Date(),word=greetingAt(now);
 setText(greeting,word+'，YZG 👋');
 const date=document.querySelector('#homeDate');setText(date,dateFormat.format(now).replace(/日星期/,'日 · 星期').replace(/日 星期/,'日 · 星期'));
 if(date){
  date.dateTime=now.toISOString();
  let clock=document.querySelector('#homeBeijingTime');
  if(!clock){clock=document.createElement('span');clock.id='homeBeijingTime';date.after(clock);}
  setText(clock,'北京时间 '+timeFormat.format(now));
 }
}
const conditions=[
 ['thunder','⛈️','雷雨'],['snow','🌨️','雪'],['sleet','🌨️','雨夹雪'],
 ['rain','🌧️','雨'],['fog','🌫️','雾'],['partlycloudy','⛅','多云'],['cloudy','☁️','阴'],['fair','🌤️','晴间多云'],['clearsky','☀️','晴']
];
function describe(code){
 const base=(code||'').replace(/_(day|night|polartwilight)$/,'');
 const row=conditions.find(x=>base.includes(x[0]));
 return row?{icon:row[1],label:row[2]}:{icon:'☁️',label:'天气预报'};
}
let saved=null,loading=false,lastAttempt=0;
try{saved=JSON.parse(localStorage.getItem(cacheKey)||'null');}catch(_){}
function valid(d){return d&&Number.isFinite(d.temp)&&typeof d.code==='string'&&Number.isFinite(d.fetchedAt);}
function draw(){
 const value=document.querySelector('#homeWeatherValue');if(!value)return;
 const icon=document.querySelector('#homeWeatherIcon'),retry=document.querySelector('#homeWeatherRetry');
 const box=value.closest('.home-weather');
 if(valid(saved)&&Date.now()-saved.fetchedAt<12*3600000){
  const c=describe(saved.code),stale=Date.now()>saved.expiresAt;
  setText(icon,c.icon);setText(value,'深圳 · '+Math.round(saved.temp)+'°C · '+c.label+(stale?' · 缓存':''));
  box.title='MET Norway 天气预报，模型更新 '+timeFormat.format(new Date(saved.updatedAt||saved.fetchedAt));
 }else{
  setText(icon,'☁️');setText(value,loading?'正在获取深圳天气…':'深圳天气暂不可用');box.title='天气预报数据暂不可用';
 }
 if(retry)retry.hidden=loading||!!(valid(saved)&&Date.now()<saved.expiresAt);
}
async function refresh(force=false){
 if(!document.querySelector('#homeWeatherValue')||loading||document.hidden)return;
 const now=Date.now();
 if(valid(saved)&&now<saved.expiresAt){draw();return;}
 if(now-lastAttempt<(force?60000:300000)){draw();return;}
 loading=true;lastAttempt=now;draw();
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch(endpoint,{signal:controller.signal,credentials:'omit'});
  if(!response.ok)throw Error('天气服务暂不可用');
  const data=await response.json(),series=data.properties?.timeseries;
  if(!Array.isArray(series)||!series.length)throw Error('天气数据为空');
  const point=series.find((x,i)=>Date.parse(x.time)<=now&&(!series[i+1]||Date.parse(series[i+1].time)>now))||series[0];
  const temp=point.data?.instant?.details?.air_temperature;
  const code=point.data?.next_1_hours?.summary?.symbol_code||point.data?.next_6_hours?.summary?.symbol_code;
  if(!Number.isFinite(temp)||!code)throw Error('天气数据不完整');
  const expiry=Date.parse(response.headers.get('Expires')||'');
  const expiresAt=Number.isFinite(expiry)&&expiry>now?expiry:now+30*60000;
  const updatedAt=Date.parse(data.properties?.meta?.updated_at||'')||now;
  saved={temp,code,updatedAt,fetchedAt:now,expiresAt};
  try{localStorage.setItem(cacheKey,JSON.stringify(saved));}catch(_){}
 }catch(_){/* Keep the last usable forecast marked as cached. */}
 finally{clearTimeout(timer);loading=false;draw();}
}
function init(){updateClock();draw();refresh();}
document.addEventListener('click',e=>{if(e.target.closest('#homeWeatherRetry'))refresh(true);});
window.addEventListener('hashchange',init);

let clockTimer;
function syncClock(){clearTimeout(clockTimer);init();clockTimer=setTimeout(syncClock,60000-Date.now()%60000+50);}
window.addEventListener('focus',syncClock);
window.addEventListener('pageshow',syncClock);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncClock();});
syncClock();
init();
})();
