(function(){
'use strict';
const KEY='yzg-workspace-discovery-v1';
let prefs={favorites:[],recent:[]};
try{const p=JSON.parse(localStorage.getItem(KEY)||'{}');for(const k of ['favorites','recent'])if(Array.isArray(p[k]))prefs[k]=p[k].filter(x=>typeof x==='string'&&/^\/[a-z0-9/-]+$/.test(x)).slice(0,30);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch(_){}};
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
const path=()=>((location.hash.slice(1)||'/').split('?')[0]);
const tasks=[
 ['我要上架产品','图片、标签与商品资料',['/photo-editor','/ai-image','/material','/tools/labels','/tools/box-label']],
 ['我要测算利润','售价、成本与物流',['/profit','/roi','/promotion','/shipping']],
 ['我要优化广告','报告与投放诊断',['/ad-reports','/profitability','/profit']],
 ['我要管理库存','库存与补货',['/inventory','/tools/restock']],
 ['我要处理文件','PDF、箱唛和标签',['/tools/pdf','/tools/watermark','/tools/box-label','/tools/labels']]
];
const svgPaths=[
 'M4 7h16v13H4zM8 7V4h8v3M8 12h8',
 'M12 3v18m5-14c-5-4-12 2-5 5s6 9-3 5',
 'M4 20V9m5 11V5m5 15v-7m5 7V7M3 21h18',
 'M3 8l9-5 9 5v10l-9 4-9-4zM3 8l9 5 9-5M12 13v9',
 'M5 3h10l4 4v14H5zM14 3v5h5M8 13h8M8 17h6'
];
function icon(i){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+svgPaths[i]+'"/></svg>';}
function names(){
 const m=new Map();
 document.querySelectorAll('.workbench-nav a[data-route]').forEach(a=>{if(a.querySelector('.available-dot')||a.dataset.route==='/')m.set(a.dataset.route,a.dataset.toolName||a.querySelector('.nav-name')?.textContent||a.textContent.trim());});
 const cards=document.querySelectorAll('[data-module-route]');
 cards.forEach(c=>{if(c.querySelector('.status.available'))m.set(c.dataset.moduleRoute,c.querySelector('h3')?.textContent||'');});
 for(const [p,n] of [['/tools/restock','补货模拟']])if(!m.has(p)&&document.querySelector('.workbench-nav a[data-route="'+p+'"]')?.querySelector('.available-dot'))m.set(p,n);
 return m;
}
function links(paths,map){const box=make('div','yzg-links');for(const p of paths){if(!map.has(p))continue;const a=make('a','',map.get(p));a.href='#'+p;box.append(a);}return box;}
function home(view){
 const page=view.querySelector('.dashboard-page');if(!page)return;
 const map=names();
 if(!page.querySelector('.yzg-tasks')){
  const section=make('section','yzg-tasks');section.append(make('h2','','按任务找工具'));
  const grid=make('div','yzg-task-grid');
  tasks.forEach(([title,desc,paths],i)=>{const d=make('details','yzg-task');const s=make('summary');const art=make('span','yzg-task-icon');art.innerHTML=icon(i);const copy=make('span');copy.append(make('strong','',title),make('small','',desc));s.append(art,copy);d.append(s,links(paths,map));grid.append(d);});section.append(grid);
  const quick=page.querySelector('.workspace-quick');page.insertBefore(section,quick||page.querySelector('.module-section'));
 }
 let recent=page.querySelector('.yzg-personal');
 if(!recent){recent=make('section','yzg-personal');page.querySelector('.yzg-tasks').after(recent);}
 recent.replaceChildren();
 for(const [key,title,empty] of [['favorites','我的收藏','在下方工具卡片点击 ☆ 收藏。'],['recent','最近使用','打开工具后会显示在这里。']]){
  const panel=make('div','yzg-personal-panel');panel.append(make('h3','',title));
  const list=prefs[key].filter(p=>map.has(p)).slice(0,8);
  panel.append(list.length?links(list,map):make('p','',empty));
  if(key==='recent'&&list.length){const b=make('button','yzg-clear','清空记录');b.type='button';b.onclick=()=>{prefs.recent=[];save();home(view);};panel.append(b);}
  recent.append(panel);
 }
 page.querySelectorAll('.module-card[data-module-route]').forEach(c=>{
  let b=c.querySelector('.yzg-star');if(!b){b=make('button','yzg-star');b.type='button';c.querySelector('.module-card-top')?.append(b);}
  const p=c.dataset.moduleRoute,on=prefs.favorites.includes(p);b.textContent=on?'★':'☆';b.title=on?'取消收藏':'收藏工具';b.setAttribute('aria-label',b.title+' '+(map.get(p)||''));b.setAttribute('aria-pressed',String(on));
  b.onclick=()=>{prefs.favorites=on?prefs.favorites.filter(x=>x!==p):[p,...prefs.favorites.filter(x=>x!==p)];save();home(view);};
 });
}
function shipping(view){
 const host=view.querySelector('.ship-page');if(!host||host.querySelector('.yzg-ship-nav'))return;
 const parts=[['官方在线试算','在物流商页面查看报价',host.querySelector('.ship-jtl'),host.querySelector('.ship-jtl')],['本地报价计算','导入报价并试算',host.querySelector('[data-rate-panel]'),host.querySelector('[data-rate-panel]')],['历史账单分析','汇总实际物流费用',Array.from(host.querySelectorAll('details')).find(d=>d.querySelector('[data-h-file]')),null]];
 const nav=make('nav','yzg-ship-nav');nav.setAttribute('aria-label','物流功能导航');
 parts.forEach(([title,desc,target],i)=>{if(!target)return;const b=make('button','',title);b.type='button';b.title=desc;b.onclick=()=>{if(target.tagName==='DETAILS')target.open=true;target.scrollIntoView({behavior:'smooth',block:'start'});};nav.append(b);});
 host.querySelector('.ship-hero')?.after(nav);
}
function groups(root,selector,kind){
 const box=root.querySelector(selector);if(!box||box.dataset.grouped)return;
 const anchors=Array.from(box.querySelectorAll('a'));if(!anchors.length)return;
 box.dataset.grouped='1';const buckets=new Map();
 for(const a of anchors){
  const label=(a.textContent+' '+a.getAttribute('href')).toLowerCase();
  const category=/remove\.bg|抠图/.test(label)?'智能抠图':/高清|enhance|清晰/.test(label)?'图片高清修复':/hitpaw|wink|vmake|watermark|cleanup|消除|修复|clearpix|experte/.test(label)?'画面消除与修复':/下载|求原图|水印君|snaptik|yoink|download/.test(label)?'视频与图片下载':/photopea|图层|编辑/.test(label)?'图片编辑':/作图|生成|canva/.test(label)?'AI 作图':'其他工具';
  if(!buckets.has(category))buckets.set(category,[]);buckets.get(category).push(a);
 }
 const container=make('div','yzg-tool-groups');
 for(const [name,items] of buckets){const group=make('section','yzg-tool-group');group.append(make('h3','',name));const row=make('div',kind==='material'?'material-tool-grid':'yzg-link-grid');items.forEach(a=>row.append(a));group.append(row);container.append(group);}
 if(kind==='material'){box.replaceChildren(container);box.classList.remove('material-tool-grid');}
 else box.append(container);
}
function samples(view){
 const inv=view.querySelector('#inventoryModule');
 if(inv){inv.querySelectorAll('button').forEach(b=>{if(b.textContent.includes('载入示例'))b.title='使用虚构库存体验，操作前请核对是否会替换现有数据';});}
 const ship=view.querySelector('.ship-page');
 if(ship&&!ship.querySelector('.yzg-ship-example')){
  const original=ship.querySelector('[data-demo]');
  if(original){const btn=make('button','yzg-example yzg-ship-example','体验物流报价示例');btn.type='button';
   btn.onclick=()=>{if(!confirm('将用虚构报价替换当前内存报价表，已保存到浏览器的报价不变。继续吗？'))return;original.click();const panel=ship.querySelector('[data-rate-panel]');if(panel)panel.open=true;};ship.querySelector('.ship-hero')?.append(btn);
  }
 }
 const label=view.querySelector('.lt-gallery');
 if(label&&!label.querySelector('.yzg-label-hint')){const hint=make('p','yzg-label-hint','初次使用可选择推荐模板体验。示例字段需替换为真实资料，并核实适用要求。');label.prepend(hint);}
 const profit=view.querySelector('#profitModule:not([hidden])');
 if(profit&&!profit.querySelector('.yzg-profit-example')){
  const fields={sellingPrice:'29.99',productCost:'72',packagingCost:'3',freight:'24',duty:'8',customsClearance:'5',referralRate:'15',vatRate:'20',fbaFee:'3',storageCost:'0.2',acos:'20',returnRate:'3',averageLossPerReturn:'5'};
  const b=make('button','yzg-example','体验利润示例');b.type='button';
  b.onclick=()=>{if(!confirm('将用虚构示例覆盖这些测算字段。继续吗？'))return;for(const [id,value] of Object.entries(fields)){const input=profit.querySelector('#'+id);if(input){input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}}};
  profit.querySelector('#profitToolHeader')?.append(b);
 }
}
function refresh(){
 const view=document.querySelector('#workbenchView');if(!view)return;
 if(path()==='/')home(view);
 if(path()==='/shipping')shipping(view);
 if(path()==='/photo-editor')groups(view,'.photo-external','photo');
 if(path()==='/material')groups(view,'.material-tool-grid','material');
 samples(view);
}
function navigate(){const p=path();if(p!=='/'&&names().has(p)){prefs.recent=[p,...prefs.recent.filter(x=>x!==p)].slice(0,20);save();}refresh();}
const css=make('style');css.textContent=
'.yzg-tasks,.yzg-personal{margin:20px 0}.yzg-tasks h2{font-size:20px;margin:0 0 12px}.yzg-task-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px;align-items:start}.yzg-task,.yzg-personal-panel,.yzg-tool-group{border:1px solid #eadbe5;background:#fffafb;border-radius:14px;padding:12px}.yzg-task summary{display:flex;align-items:center;gap:9px;cursor:pointer;list-style:none}.yzg-task summary::-webkit-details-marker{display:none}.yzg-task summary:after{content:"⌄";margin-left:auto;color:#92516f}.yzg-task summary span small,.yzg-task summary span strong{display:block}.yzg-task small,.yzg-personal-panel p{font-size:12px;color:#725c69}.yzg-task-icon{width:36px;height:36px;flex:none;border-radius:10px;background:#f6ddea;color:#963961;display:grid;place-items:center}.yzg-task-icon svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.yzg-links,.yzg-link-grid{display:flex;flex-wrap:wrap;gap:7px;margin-top:9px}.yzg-links a,.yzg-ship-nav button,.yzg-example,.yzg-clear{border:1px solid #e3c9d8;background:#fff8fc;color:#82264e;border-radius:9px;padding:7px 10px;text-decoration:none;cursor:pointer;font:inherit;font-size:13px}.yzg-links a:hover,.yzg-ship-nav button:hover{background:#f7dfeb}.yzg-personal{display:grid;grid-template-columns:1fr 1fr;gap:10px}.yzg-personal h3,.yzg-tool-group h3{font-size:15px;margin:0}.yzg-star{border:0;background:transparent;color:#9c3565;font-size:22px;cursor:pointer;line-height:1;padding:2px 6px}.yzg-star[aria-pressed=true]{color:#b12e70}.yzg-ship-nav{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.yzg-tool-groups{display:grid;gap:10px;width:100%;margin-top:12px}.yzg-link-grid a{margin:0!important}.yzg-tool-group .material-tool-grid{margin:10px 0 0}.yzg-example{margin:8px}@media(max-width:600px){.yzg-personal{grid-template-columns:1fr}.yzg-task-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.yzg-task{padding:9px}.yzg-task-icon{width:28px;height:28px}}';
css.textContent+=' .photo-external:has(.yzg-tool-groups){display:block}.yzg-link-grid{display:flex;flex-wrap:wrap;gap:8px}.yzg-label-hint{font-size:13px;color:#725c69}';
document.head.append(css);
window.addEventListener('hashchange',navigate);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',navigate,{once:true});else navigate();
})();
