(function(root,factory){
  const api=factory(root.OperationsLibraryData);
  if(typeof module==='object'&&module.exports) module.exports=api;
  root.OperationsLibraryUI=api;
})(globalThis,function(data){
  'use strict';
  const marketNames={UNKNOWN:'站点未标注',GLOBAL:'通用参考',EU:'欧盟',UK:'英国',US:'美国',DE:'德国',FR:'法国',IT:'意大利',ES:'西班牙'};
  const toolLinks={'选品研究':'#/profit','广告运营':'#/profitability','FBA 物流':'#/inventory','实操模板':'#/profit','运营工具':'#/profit','税务与跨境':'#/knowledge'};
  function mount(host){
    const el=(tag,cls,text)=>{
      const node=document.createElement(tag);
      if(cls) node.className=cls;
      if(text!==undefined) node.textContent=text;
      return node;
    };
    const header=el('header','ol-header');
    header.append(el('p','ol-kicker','OPERATIONS LIBRARY'),el('h1','','Amazon 运营资料中心'),
      el('p','','按业务主题查找运营指南、官方来源与第三方目录索引。'));
    const note=el('p','ol-note','','');
    note.textContent='目录索引提供原站入口。经授权导入的文件以 ZIP 分包提供，解压后按卡片所示文件名查找。独立指南的具体规则请核对适用站点的最新官方信息。';
    const filters=el('div','ol-filters');
    const search=el('input');search.type='search';search.placeholder='搜索标题、主题或关键词';search.setAttribute('aria-label','搜索资料');
    function select(label,items){
      const s=el('select');s.setAttribute('aria-label',label);
      for(const [value,name] of items){const o=el('option','',name);o.value=value;s.append(o);}
      return s;
    }
    const category=select('资料分类',[['','全部分类'],...data.categories.map(x=>[x,x])]);
    const market=select('适用站点',[['','全部站点'],...Object.entries(marketNames).filter(([k])=>!['GLOBAL','UNKNOWN'].includes(k))]);
    const source=select('资料来源',[['','全部来源'],['guide','独立指南'],['catalog','第三方目录'],['file','已授权文件']]);
    filters.append(search,category,market,source);
    const count=el('p','ol-count');count.setAttribute('aria-live','polite');
    const grid=el('div','ol-grid');
    const more=el('button','ol-more','显示更多');more.type='button';
    const catalogLink=el('a','ol-catalog-link','打开跨境乐趣园原始目录');
    catalogLink.href=data.catalogUrl;catalogLink.target='_blank';catalogLink.rel='noopener noreferrer';
    host.classList.add('operations-library');host.replaceChildren(header,note,filters,count,grid,more,catalogLink);
    let limit=12;
    function render(){
      const results=data.search({query:search.value,category:category.value,market:market.value,source:source.value});
      count.textContent='找到 '+results.length+' 条，当前显示 '+Math.min(limit,results.length)+' 条';
      grid.replaceChildren(...results.slice(0,limit).map(entry=>{
        const card=el('article','ol-card');
        card.append(el('div','ol-tag',entry.category+' · '+(entry.source==='guide'?'独立指南':entry.source==='file'?'授权文件':'目录索引')),
          el('h2','',entry.title),el('p','',entry.summary));
        if(entry.check) card.append(el('p','ol-check','检查项：'+entry.check));
        if(entry.steps){
          const details=el('details','ol-steps');
          details.append(el('summary','','展开操作清单'));
          const list=el('ol');
          for(const step of entry.steps) list.append(el('li','',step));
          details.append(list);card.append(details);
        }
        card.append(el('small','',entry.reference+' · '+entry.markets.map(m=>marketNames[m]||m).join('、')));
        const actions=el('div','ol-actions');
        const link=el('a','',entry.source==='guide'?'查看参考来源':entry.source==='file'?'下载所属 ZIP 分包':'打开原站目录');
        link.href=entry.url;link.target='_blank';link.rel='noopener noreferrer';actions.append(link);
        if(entry.source==='file') card.append(el('small','ol-check','分包内文件：'+entry.member));
        if(entry.source==='catalog'){
          const copy=el('button','','复制检索标题');copy.type='button';
          copy.addEventListener('click',async()=>{
            try{await navigator.clipboard.writeText(entry.title);copy.textContent='已复制标题';}
            catch(_){copy.textContent='复制失败，请手动选择标题';}
          });
          actions.append(copy);
        } else if(toolLinks[entry.category]){
          const tool=el('a','','打开相关工具');tool.href=toolLinks[entry.category];actions.append(tool);
        }
        card.append(actions);return card;
      }));
      if(!results.length) grid.append(el('p','ol-note','没有匹配资料，请调整搜索或筛选条件。'));
      more.hidden=limit>=results.length;
    }
    for(const control of [search,category,market,source]) control.addEventListener(control===search?'input':'change',()=>{limit=12;render();});
    more.addEventListener('click',()=>{limit+=12;render();});
    render();
    if(typeof fetch==='function'){
      fetch('https://raw.githubusercontent.com/2104987645-cmyk/amazon-fba-profit-calculator/v3-core-rebuild/operations-library-files.json?t='+Date.now()).then(r=>r.ok?r.json():null)
        .then(manifest=>{if(data.addFiles(manifest)) render();}).catch(()=>{});
    }
  }
  return {mount};
});
