(function(root,factory){
  const api=factory(root.OperationsLibraryData);
  if(typeof module==='object'&&module.exports) module.exports=api;
  root.OperationsLibraryUI=api;
})(globalThis,function(data){
  'use strict';
  const icons={
    search:'M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15ZM16 16l5 5',
    book:'M4 5.5c3-1 5.5-.5 8 1.5 2.5-2 5-2.5 8-1.5v13c-3-1-5.5-.5-8 1.5-2.5-2-5-2.5-8-1.5zM12 7v13',
    '选品研究':'M4 19V5M4 19h16M7 15l4-5 3 2 5-7',
    'Listing 优化':'M5 4h11l3 3v13H5zM8 10h8M8 14h8',
    '广告运营':'M4 10v4h4l8 4V6l-8 4zM8 14l2 5',
    'FBA 物流':'M3 8l9-4 9 4v9l-9 4-9-4zM3 8l9 4 9-4M12 12v9',
    '账户运营':'M12 3l8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6zM9 12l2 2 4-5',
    '品牌与合规':'M12 3l3 5 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z',
    '促销增长':'M4 11l8-8h7l2 2v7l-8 8zM16 8h1',
    '实操模板':'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
    '税务与跨境':'M3 8h18M5 8v11M10 8v11M14 8v11M19 8v11M3 20h18M12 3l9 5H3z',
    '运营工具':'M14 5a5 5 0 0 0-6 6l-5 6 3 3 6-5a5 5 0 0 0 6-6l-3 3-3-3z',
    '其他平台':'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'
  };
  const palette={
    '选品研究':['#e1f1e7','#27734e'], 'Listing 优化':['#e4edff','#365fa7'],
    '广告运营':['#f5e7fa','#854ca2'], 'FBA 物流':['#fff0d9','#a65d19'],
    '账户运营':['#e1f2f2','#227479'], '品牌与合规':['#fce8df','#a04b2f'],
    '促销增长':['#fce7ef','#a13b68'], '实操模板':['#e8eafd','#5358a7'],
    '税务与跨境':['#e3eef5','#376780'], '运营工具':['#e6efe2','#4c7142'],
    '其他平台':['#f0e9dc','#806133']
  };
  const detailIcons={
    register:'M5 4h14v16H5zM8 8h8M8 12h4M14 16l2 2 4-5',
    content:'M4 5h16v14H4zM7 9h10M7 13h6M7 16h9',
    cpc:'M4 18l5-5 4 2 7-9M15 6h5v5M4 21h16',
    inventory:'M3 8l9-4 9 4v10l-9 4-9-4zM3 8l9 4 9-4M12 12v10',
    fee:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h4',
    brand:'M12 3l7 3v6c0 5-4 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-5'
  };
  function mount(host){
    function el(tag,cls,text){
      const n=document.createElement(tag);
      if(cls) n.className=cls;
      if(text!==undefined) n.textContent=text;
      return n;
    }
    function icon(name){
      const ns='http://www.w3.org/2000/svg';
      const svg=document.createElementNS(ns,'svg');
      svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
      svg.setAttribute('class','ol-line-icon');
      const path=document.createElementNS(ns,'path');
      path.setAttribute('d',icons[name]||icons.book);
      path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');
      path.setAttribute('stroke-width','1.7');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
      svg.append(path);return svg;
    }
    function badge(category,title='',small=false){
      const ns='http://www.w3.org/2000/svg';
      const [bg,fg]=palette[category]||['#e5f0e8','#39634a'];
      const svg=document.createElementNS(ns,'svg');
      svg.setAttribute('viewBox','0 0 40 40');svg.setAttribute('aria-hidden','true');
      svg.setAttribute('class',small?'ol-topic-art ol-topic-art-small':'ol-topic-art');
      const rect=document.createElementNS(ns,'rect');
      rect.setAttribute('width','40');rect.setAttribute('height','40');rect.setAttribute('rx','11');rect.setAttribute('fill',bg);
      const circle=document.createElementNS(ns,'circle');
      circle.setAttribute('cx','34');circle.setAttribute('cy','5');circle.setAttribute('r','13');circle.setAttribute('fill',fg);circle.setAttribute('opacity','.10');
      const path=document.createElementNS(ns,'path');
      const specific=/注册/.test(title)?'register':/CPC|竞价/.test(title)?'cpc':(title.includes('A+')||title.includes('详情页'))?'content':/补货|库存/.test(title)?'inventory':/费用|利润|ACoS/.test(title)?'fee':/备案|账户状况/.test(title)?'brand':'';
      path.setAttribute('d',detailIcons[specific]||icons[category]||icons.book);
      path.setAttribute('transform','translate(8 8)');path.setAttribute('fill','none');path.setAttribute('stroke',fg);
      path.setAttribute('stroke-width','1.8');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
      svg.append(rect,circle,path);return svg;
    }
    function external(label,url,cls){
      const a=el('a',cls,label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
    }
    const page=el('section','ol-library-page');
    const hero=el('header','ol-hero');
    const copy=el('div','ol-hero-copy');
    copy.append(el('p','ol-eyebrow','SELLER KNOWLEDGE BASE'),el('h1','','Amazon 运营教程库'),
      el('p','ol-hero-description','从选品到履约，在站内阅读操作步骤、案例与注意事项。'));
    const searchWrap=el('label','ol-search');
    const search=el('input');search.type='search';search.placeholder='搜索广告、FBA、税务等主题';
    search.setAttribute('aria-label','搜索站内运营指南');
    searchWrap.append(icon('search'),search);copy.append(searchWrap);
    const side=el('div','ol-hero-side');
    const catalog=external('',''+data.catalogUrl,'ol-catalog-button');
    const catalogArt=document.createElementNS('http://www.w3.org/2000/svg','svg');
    catalogArt.setAttribute('viewBox','0 0 40 40');catalogArt.setAttribute('class','ol-catalog-art');catalogArt.setAttribute('aria-hidden','true');
    catalogArt.innerHTML='<rect x="2" y="2" width="36" height="36" rx="9" fill="#214f3b"/><rect x="8" y="9" width="19" height="24" rx="3" fill="#77b6d9" transform="rotate(-9 17 21)"/><path d="M15 7h11l6 6v18a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" fill="#fff0ad"/><path d="M26 7v7h6" fill="#e6a548"/><path d="M17 19h11M17 23h11M17 27h7" fill="none" stroke="#526c4b" stroke-width="1.8" stroke-linecap="round"/>';
    catalog.append(catalogArt,el('span','','浏览第三方文档'),el('span','ol-catalog-arrow','↗'));
    catalog.setAttribute('aria-label','浏览第三方文档（在新窗口打开 amzlink.top）');
    const flow=el('a','ol-flow-entry','FBA 运营流程导航 →');flow.href='#/knowledge/fba-flow';
    const training=el('a','ol-flow-entry','高阶运营知识库 →');training.href='#/knowledge/training';
    const experience=el('a','ol-flow-entry','运营经验问答 →');experience.href='#/knowledge/experience';
    side.append(experience,training,flow,catalog,el('p','ol-catalog-note','第三方目录将在新窗口打开'));
    hero.append(copy,side);
    const categories=el('section','ol-category-section');
    const categoryHeader=el('div','ol-section-heading');categoryHeader.append(el('h2','','按主题浏览'),el('span','','选择一个运营领域'));
    const chips=el('div','ol-category-list');categories.append(categoryHeader,chips);
    const section=el('section','ol-guide-section');
    const heading=el('div','ol-section-heading');
    const title=el('h2','','精选指南');
    const all=el('button','ol-view-all','查看全部指南 →');all.type='button';
    heading.append(title,all);
    const count=el('p','ol-result-count');count.setAttribute('aria-live','polite');
    const grid=el('div','ol-guide-grid');
    section.append(heading,count,grid);
    page.append(hero,categories,section);
    host.classList.add('operations-library');host.replaceChildren(page);
    let selected='',showAll=false;
    const buttons=[];
    const guides=data.search({source:'guide'});
    for(const category of ['',...data.categories]){
      const b=el('button','ol-category-chip');b.type='button';
      b.append(badge(category,'',true),el('span','',category||'全部主题'));
      b.addEventListener('click',()=>{selected=category;showAll=true;search.value='';render();});
      chips.append(b);buttons.push([category,b]);
    }
    function render(){
      const query=search.value.trim();
      for(const [category,b] of buttons) b.setAttribute('aria-pressed',String(category===selected));
      const results=data.search({query,category:selected,source:'guide'});
      let visible=results;
      if(!showAll&&!selected&&!query){
        const seen=new Set();
        visible=results.filter(item=>{if(seen.has(item.category)) return false;seen.add(item.category);return true;}).slice(0,6);
      }
      title.textContent=query?'搜索结果':selected|| (showAll?'全部指南':'精选指南');
      count.textContent=query||selected||showAll?'共 '+results.length+' 篇指南':'覆盖选品、广告、履约等常见运营任务';
      all.textContent=showAll&&!selected&&!query?'收起为精选 ↑':'展开全部指南 ↓';
      all.hidden=Boolean(selected||query);
      grid.replaceChildren(...visible.map(entry=>{
        const card=el('article','ol-guide-card');
        const head=el('div','ol-guide-head');
        const heading=el('div','ol-guide-heading');
        heading.append(el('div','ol-guide-tag',entry.category),el('h3','',entry.title));
        head.append(badge(entry.category,entry.title),heading);
        card.append(head,el('p','ol-guide-summary',entry.summary));
        const footer=el('div','ol-guide-footer');
        if(entry.steps){
          const details=el('details','ol-guide-steps');
          details.append(el('summary','',entry.example?'阅读教程':'查看操作清单'));
          const body=el('div','ol-reading-body');
          if(entry.example) body.append(el('h4','','操作步骤'));
          const list=el('ol');for(const step of entry.steps) list.append(el('li','',step));body.append(list);
          if(entry.example) {
            body.append(el('h4','','实操示例'),el('p','ol-example',entry.example),
              el('h4','','注意事项'),el('p','ol-caution',entry.caution));
            const tool=el('a','ol-related-tool','打开关联工具 →');tool.href='#'+entry.tool;body.append(tool);
          }
          details.append(body);
          card.append(details);
          
        }
        footer.append(external('官方参考 ↗',entry.url,'ol-guide-source'));card.append(footer);
        return card;
      }));
      if(!visible.length) grid.append(el('p','ol-empty','没有找到匹配的指南，请尝试其他关键词或主题。'));
    }
    search.addEventListener('input',()=>{selected='';showAll=true;render();});
    search.addEventListener('keydown',event=>{if(event.key==='Escape'){search.value='';selected='';showAll=true;render();}});
    all.addEventListener('click',()=>{selected='';showAll=!showAll;render();});
    render();
  }
  return {mount};
});

