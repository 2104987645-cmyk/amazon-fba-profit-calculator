(function(){
  'use strict';
  const sidebar=document.querySelector('#workbenchSidebar'),nav=sidebar?.querySelector('.workbench-nav'),bar=document.querySelector('.workbench-topbar');
  if(!nav||!bar)return;
  const desktop=()=>matchMedia('(min-width:1101px)').matches;
  const label=a=>a.dataset.toolName||a.getAttribute('aria-label')||a.textContent.trim();
  const available=a=>a.dataset.route==='/'||!!a.querySelector('.available-dot');
  const all=[...nav.querySelectorAll('a')],groups=[...nav.querySelectorAll('.nav-group')];
  const groupNames=groups.map(g=>g.querySelector('.nav-group-toggle')?.textContent.trim()||'工具');
  const paths={
    '图片与创作':'M3 4h18v16H3zM5 17l5-5 4 4 3-4 4 5M15 8h2',
    '利润与定价':'M12 3v18M16 7c-5-4-12 2-5 5s6 9-3 6M3 21h18',
    '广告分析':'M4 20h16M7 16v-5m5 5V6m5 10V9',
    '库存与物流':'M3 6h12v11H3zM15 10h4l3 4v3h-7M7 17a2 2 0 1 0 4 0M17 17a2 2 0 1 0 4 0',
    '标签与文件':'M5 3h10l4 4v14H5zM14 3v5h5M8 13h8M8 17h6',
    '运营工具':'M14 5a5 5 0 0 0-6 7l-5 6 3 3 6-6a5 5 0 0 0 7-6l-4 3-3-3z',
    '运营知识库':'M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3zM12 7v14',
    '选品与市场':'M4 19V5m0 14h16M7 15l4-5 3 2 6-7',
    '数据与决策':'M12 3l9 9-9 9-9-9zM9 12l2 2 4-5'
  };
  const rail=document.createElement('nav');rail.className='workspace-rail';rail.setAttribute('aria-label','快捷分类导航');
  const fly=document.createElement('div');fly.className='workspace-flyout';fly.hidden=true;
  sidebar.append(rail);document.body.append(fly);
  let activeButton=null;
  function closeFly(){fly.hidden=true;activeButton?.setAttribute('aria-expanded','false');activeButton=null;}
  function linkCopy(a){
    const link=document.createElement('a');link.href=a.getAttribute('href');link.dataset.route=a.dataset.route;
    const icon=a.querySelector('.nav-symbol')?.cloneNode(true);if(icon)link.append(icon);
    const text=document.createElement('span');text.textContent=label(a);link.append(text);
    const state=document.createElement('em');state.className='workspace-link-status '+(available(a)?'is-ready':'is-planned');state.textContent=available(a)?'可用':'待上线';link.append(state);
    if(a.dataset.route===location.hash.slice(1))link.classList.add('active');
    link.onclick=closeFly;return link;
  }
  const home=document.createElement('a');home.href='#/';home.className='rail-home';home.title='工作台';home.setAttribute('aria-label','工作台');
  home.innerHTML=nav.querySelector('a .nav-symbol')?.innerHTML||'⌂';rail.append(home);home.onclick=closeFly;
  groups.forEach((g,i)=>{
    const button=document.createElement('button');button.type='button';button.title=groupNames[i];button.className='rail-group';
    button.setAttribute('aria-expanded','false');button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[groupNames[i]]||paths['运营工具'])+'"/></svg><span></span>';
    button.querySelector('span').textContent=groupNames[i];rail.append(button);
    button.onclick=()=>{
      if(activeButton===button){closeFly();return;}closeFly();activeButton=button;button.setAttribute('aria-expanded','true');
      fly.replaceChildren();const heading=document.createElement('strong');heading.textContent=groupNames[i];fly.append(heading);
      for(const a of g.querySelectorAll('a'))fly.append(linkCopy(a));
      const r=button.getBoundingClientRect();fly.hidden=false;fly.style.left=(sidebar.getBoundingClientRect().right+8)+'px';
      fly.style.top=Math.max(8,Math.min(r.top,innerHeight-fly.offsetHeight-8))+'px';
    };
  });
  document.addEventListener('click',e=>{if(!fly.contains(e.target)&&!rail.contains(e.target))closeFly();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activeButton){const b=activeButton;closeFly();b.focus();}});
  window.addEventListener('hashchange',closeFly);window.addEventListener('resize',closeFly);
  const observer=new MutationObserver(()=>{if(!document.body.classList.contains('sidebar-collapsed'))closeFly();});
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  const trigger=document.createElement('button');trigger.type='button';trigger.className='workspace-search-trigger';trigger.innerHTML='<span aria-hidden="true">⌕</span><span>搜索工具</span><kbd>Ctrl K</kbd>';bar.append(trigger);
  const dialog=document.createElement('dialog');dialog.className='workspace-search-dialog';dialog.setAttribute('aria-label','搜索工具');
  dialog.innerHTML='<div class="workspace-search-head"><input type="search" placeholder="输入工具名称或分类" aria-label="搜索工具"><button type="button" aria-label="关闭搜索">×</button></div><div class="workspace-search-results"></div>';
  document.body.append(dialog);const input=dialog.querySelector('input'),results=dialog.querySelector('.workspace-search-results');
  function search(){
    const term=input.value.trim().toLowerCase();results.replaceChildren();
    for(const a of all){const group=a.closest('.nav-group'),idx=groups.indexOf(group),category=groupNames[idx]||'工作台';
      if(term&&!(label(a)+' '+category+' '+a.dataset.route).toLowerCase().includes(term))continue;
      const link=linkCopy(a),sub=document.createElement('small');sub.textContent=category;link.append(sub);link.onclick=()=>dialog.close();results.append(link);
    }
    if(!results.children.length)results.textContent='没有匹配的工具。';
    results.scrollTop=0;
  }
  function open(){closeFly();input.value='';search();if(!dialog.open)dialog.showModal();input.focus();}
  trigger.onclick=open;dialog.querySelector('button').onclick=()=>dialog.close();input.oninput=search;
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open();}});
  dialog.addEventListener('close',()=>trigger.focus());
  let filter='全部';
  function dashboard(){
    const host=document.querySelector('.workspace-filters');if(!host)return;
    filter='全部';host.replaceChildren();
    for(const name of ['全部',...groupNames]){
      const b=document.createElement('button');b.type='button';b.textContent=name;b.dataset.filter=name;b.setAttribute('aria-pressed',String(name===filter));host.append(b);
    }
    update();
  }
  function update(){
    const section=document.querySelector('.module-section'),search=section?.querySelector('.workspace-module-search');if(!section||!search)return;
    const term=search.value.trim().toLowerCase();let count=0;
    for(const card of section.querySelectorAll('[data-module-route]')){
      const a=all.find(x=>x.dataset.route===card.dataset.moduleRoute),idx=groups.indexOf(a?.closest('.nav-group'));
      const category=groupNames[idx]||'工作台';const show=(filter==='全部'||category===filter)&&(!term||card.textContent.toLowerCase().includes(term));
      card.hidden=!show;if(show)count++;
    }
    const empty=section.querySelector('.workspace-no-results')||document.querySelector('.workspace-no-results');if(empty)empty.hidden=count>0;
  }
  document.addEventListener('input',e=>{if(e.target.matches('.workspace-module-search'))update();});
  document.addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(!b||!b.closest('.workspace-filters'))return;
    filter=b.dataset.filter;b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));update();
  });
  window.addEventListener('hashchange',dashboard);dashboard();
})();
