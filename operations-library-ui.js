(function(root,factory){
  const api=factory(root.OperationsLibraryData);
  if(typeof module==='object'&&module.exports) module.exports=api;
  root.OperationsLibraryUI=api;
})(globalThis,function(data){
  'use strict';
  function mount(host){
    function el(tag,cls,text){
      const node=document.createElement(tag);
      if(cls) node.className=cls;
      if(text!==undefined) node.textContent=text;
      return node;
    }
    function external(label,url,cls){
      const a=el('a',cls,label);
      a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
    }
    const banner=el('section','ol-compact-banner');
    const icon=el('span','ol-book-icon','▤');icon.setAttribute('aria-hidden','true');
    const intro=el('div','ol-compact-intro');
    intro.append(el('p','ol-kicker','OPERATIONS LIBRARY'),
      el('h2','','Amazon 运营文档'),
      el('p','','选品、广告、FBA、税务等资料，前往第三方文档中心浏览。'));
    const action=el('div','ol-compact-action');
    action.append(external('打开文档中心 ↗',data.catalogUrl,'ol-primary-link'),
      el('small','','amzlink.top · 下载规则以原站为准'));
    banner.append(icon,intro,action);
    const details=el('details','ol-compact-details');
    details.append(el('summary','','站内运营指南与检索'));
    const body=el('div','ol-compact-body');
    const filters=el('div','ol-compact-filters');
    const search=el('input');search.type='search';search.placeholder='搜索运营指南';search.setAttribute('aria-label','搜索运营指南');
    const category=el('select');category.setAttribute('aria-label','指南分类');
    for(const [value,label] of [['','全部分类'],...data.categories.map(x=>[x,x])]){
      const option=el('option','',label);option.value=value;category.append(option);
    }
    filters.append(search,category);
    const count=el('p','ol-count');count.setAttribute('aria-live','polite');
    const grid=el('div','ol-grid');
    const more=el('button','ol-more','显示更多');more.type='button';
    body.append(filters,count,grid,more);details.append(body);
    host.classList.add('operations-library');host.replaceChildren(banner,details);
    let limit=6;
    function render(){
      const results=data.search({query:search.value,category:category.value,source:'guide'});
      count.textContent='共 '+results.length+' 篇指南';
      grid.replaceChildren(...results.slice(0,limit).map(entry=>{
        const card=el('article','ol-card');
        card.append(el('div','ol-tag',entry.category),el('h3','',entry.title),el('p','',entry.summary));
        if(entry.check) card.append(el('p','ol-check','检查项：'+entry.check));
        card.append(external('查看参考来源 ↗',entry.url,'ol-reference-link'));
        return card;
      }));
      if(!results.length) grid.append(el('p','ol-note','没有匹配的指南，请调整搜索条件。'));
      more.hidden=limit>=results.length;
    }
    for(const control of [search,category]) control.addEventListener(control===search?'input':'change',()=>{limit=6;render();});
    more.addEventListener('click',()=>{limit+=6;render();});
    let initialized=false;
    details.addEventListener('toggle',()=>{if(details.open&&!initialized){initialized=true;render();}});
  }
  return {mount};
});
