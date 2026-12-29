(function(root){
  'use strict';
  function mount(host){
    const {groups,entries}=root.CrossBorderResources;
    function el(tag,cls,text){
      const n=document.createElement(tag);
      if(cls) n.className=cls;
      if(text!==undefined) n.textContent=text;
      return n;
    }
    const page=el('section','resource-page');
    const header=el('header','resource-header');
    header.append(el('p','resource-kicker','CROSS-BORDER RESOURCES'),
      el('h1','','跨境资源导航'),el('p','','集中查找平台资讯、实用工具、运营知识和行业报告。'));
    const filters=el('div','resource-filters');
    const tabs=el('div','resource-tabs');tabs.setAttribute('aria-label','资源分类');
    const search=el('input','resource-search');search.type='search';search.placeholder='搜索平台、工具或关键词';search.setAttribute('aria-label','搜索跨境资源');
    filters.append(tabs,search);
    const count=el('p','resource-count');count.setAttribute('aria-live','polite');
    const grid=el('div','resource-grid');
    const note=el('p','resource-note','官方、媒体与第三方来源分别标注。外部内容可能需要登录或付费，政策和费用以对应站点官方公告为准。此处提供入口，不自动同步新闻或报告。');
    page.append(header,filters,count,grid,note);host.replaceChildren(page);
    let selected=-1;
    const buttons=[];
    for(const [i,label] of [[-1,'全部'],...groups.map((g,i)=>[i,g])]){
      const b=el('button','resource-tab',label);b.type='button';
      b.addEventListener('click',()=>{selected=i;render();});
      tabs.append(b);buttons.push([i,b]);
    }
    function render(){
      for(const [i,b] of buttons) b.setAttribute('aria-pressed',String(i===selected));
      const terms=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      const results=entries.filter(e=>(selected===-1||e.group===selected)&&
        terms.every(t=>[e.title,e.description,e.source,e.type,e.keywords,groups[e.group]].join(' ').toLowerCase().includes(t)));
      count.textContent='找到 '+results.length+' 个入口';
      grid.replaceChildren(...results.map(e=>{
        const card=el('article','resource-card');
        const meta=el('div','resource-meta');
        meta.append(el('span','resource-badge',groups[e.group]),el('span','resource-source',e.source+' · '+e.type));
        const link=el('a','resource-open',e.url.startsWith('#')?'打开站内功能 →':'访问来源 ↗');
        link.href=e.url;
        if(!e.url.startsWith('#')){link.target='_blank';link.rel='noopener noreferrer';}
        link.setAttribute('aria-label',e.title+'，'+link.textContent);
        card.append(meta,el('h2','',e.title),el('p','',e.description),link);
        return card;
      }));
      if(!results.length) grid.append(el('p','resource-empty','没有匹配的资源，请调整分类或关键词。'));
    }
    search.addEventListener('input',render);render();
  }
  root.CrossBorderResourcesUI={mount};
})(globalThis);
