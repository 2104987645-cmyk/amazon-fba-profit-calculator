(function(root){
  'use strict';
  const categories={
    selection:'选品研究', ads:'广告投放', listing:'Listing优化',
    keywords:'关键词', fba:'FBA物流', inventory:'库存管理',
    compliance:'合规与绩效', brand:'品牌与评价', promotions:'促销增长',
    finance:'利润与财税', tools:'工具与自动化', review:'运营复盘'
  };
  const normalize=s=>String(s||'').normalize('NFKC').toLowerCase().trim();
  function matches(entry,query){
    const hay=normalize([categories[entry.category],entry.question,entry.answer,entry.action,...(entry.tags||[])].join(' '));
    return normalize(query).split(/\s+/).filter(Boolean).every(word=>hay.includes(word));
  }
  let pending;
  function load(){
    if(!pending) pending=fetch(new URL('operations-experience-data.json?v=2',document.baseURI))
      .then(r=>{if(!r.ok)throw new Error('load');return r.json();})
      .then(rows=>{if(!Array.isArray(rows))throw new Error('format');return rows;})
      .catch(e=>{pending=null;throw e;});
    return pending;
  }
  function mount(host){
    const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
    const page=el('section','experience-page');
    const back=el('a','experience-back','← 返回运营资料中心');back.href='#/knowledge';
    const hero=el('header','experience-hero');
    hero.append(el('p','experience-kicker','OPERATIONS Q&A'),el('h1','','运营经验问答库'),el('p','','按运营环节查找问题、判断思路和实践建议。经验适用性需结合站点与实际情况判断。'));
    const search=el('input','experience-search');search.type='search';search.placeholder='搜索问题、关键词或实践建议，例如 CPC、仓储';search.setAttribute('aria-label','搜索运营经验问答');
    const filters=el('nav','experience-filters');filters.setAttribute('aria-label','问答分类');
    const count=el('p','experience-count');count.setAttribute('aria-live','polite');
    const list=el('div','experience-list'), pager=el('nav','experience-pager');pager.setAttribute('aria-label','问答分页');
    const backTop=()=>page.scrollIntoView({block:'start',behavior:'smooth'});
    let rows=[],category='all',current=1;const size=20,buttons=[];
    function render(){
      const query=search.value;
      buttons.forEach(([id,b])=>b.setAttribute('aria-pressed',String(id===category)));
      const found=rows.filter(e=>(category==='all'||e.category===category)&&matches(e,query));
      const pages=Math.max(1,Math.ceil(found.length/size));current=Math.min(current,pages);
      count.textContent='共 '+found.length+' 条问答'+(found.length?' · 第 '+current+' / '+pages+' 页':'');
      list.replaceChildren();pager.replaceChildren();
      for(const e of found.slice((current-1)*size,current*size)){
        const card=el('details','experience-card'),summary=el('summary');
        summary.append(el('span','experience-tag',categories[e.category]||'其他'),el('strong','',e.question));
        const body=el('div','experience-answer');body.append(el('p','',e.answer));
        if(e.action)body.append(el('p','experience-action','实践建议：'+e.action));
        card.append(summary,body);list.append(card);
      }
      if(!found.length)list.append(el('p','experience-count','没有匹配内容，请更换关键词或分类。'));
      if(pages>1){
        const move=(label,disabled,n)=>{const b=el('button','',label);b.type='button';b.disabled=disabled;b.onclick=()=>{current=n;render();backTop();};pager.append(b);};
        move('上一页',current===1,current-1);pager.append(el('span','',current+' / '+pages));move('下一页',current===pages,current+1);
      }
    }
    function addFilter(id,label){
      const b=el('button','',label);b.type='button';b.onclick=()=>{category=id;current=1;render();};buttons.push([id,b]);filters.append(b);
    }
    page.append(back,hero,search,filters,count,list,pager);host.replaceChildren(page);
    count.textContent='正在加载问答…';
    function start(){
      load().then(data=>{
        rows=data;filters.replaceChildren();buttons.length=0;
        addFilter('all','全部');
        for(const [id,label] of Object.entries(categories)){
          const n=rows.filter(e=>e.category===id).length;
          if(n)addFilter(id,label+' · '+n);
        }
        search.oninput=()=>{current=1;render();};render();
      }).catch(()=>{
        count.textContent='问答加载失败，请重试。';
        const b=el('button','','重新加载');b.type='button';b.onclick=start;list.replaceChildren(b);
      });
    }
    start();
  }
  root.OperationsExperience={mount,matches,categories};
})(globalThis);
