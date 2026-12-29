(function(root){
  'use strict';
  // Local illustrations keep navigation available without requesting remote icons.
  const art={
    'Amazon 卖家新闻':['AMZ','#e9a23c','#b85c18','news'],
    'AMZ123 跨境快讯':['123','#198a70','#11604d','news'],
    '英国商品编码与关税':['UK','#4268ab','#293e78','document'],
    '欧盟贸易助手':['EU','#4569c0','#263d88','globe'],
    '欧元参考汇率':['EUR','#16877b','#0e5e56','money'],
    'Google Trends':['GT','#4285dc','#2959a8','chart'],
    '单位换算':['UNIT','#72819d','#47566f','measure'],
    'FBA 费用查询':['FBA','#d48a29','#a85a16','box'],
    '补货模拟':['STK','#2d9270','#1b6249','box'],
    'FBA 利润模拟器':['ROI','#16875c','#0e5b3f','chart'],
    '广告与利润分析':['ADS','#8b63b8','#60418c','chart'],
    'Amazon 卖家入口':['AMZ','#e9a23c','#b85c18','box'],
    'eBay Seller Center':['eB','#3979ca','#235493','shop'],
    'Temu Seller Center':['TEMU','#ee783c','#b84b21','shop'],
    '速卖通商家入口':['AE','#d85050','#9d3037','shop'],
    'SHEIN 美国商家入口':['SH','#556271','#303b47','shop'],
    'TikTok Shop 商家中心':['TT','#337d86','#224a60','shop'],
    'Amazon 运营资料中心':['OPS','#4c8a68','#2c6248','book'],
    'Amazon Seller University':['SU','#557bb0','#345382','book'],
    'AMZ123 跨境百科':['百科','#198a70','#11604d','book'],
    '第三方运营文档中心':['DOC','#668f73','#3c684d','document'],
    'TikTok Shop 学习中心':['TT','#337d86','#224a60','book'],
    'AMZ123 跨境报告':['123','#198a70','#11604d','chart'],
    '美国零售电商统计':['US','#527bb7','#334f86','chart'],
    'UNCTAD 数字经济数据':['UN','#3689a5','#246179','globe']
  };
  Object.assign(art,{"1688":["1688","#27856a","#185744","box"],"义乌购":["YW","#4d79b9","#315486","box"],"多多批发":["DD","#c97932","#995019","box"],"中国制造网":["MIC","#8570ad","#58447c","box"],"世界工厂网":["GC","#39899a","#245b70","box"],"爱采购":["BQ","#27856a","#185744","box"],"网商园":["WSY","#4d79b9","#315486","shop"],"17网":["17","#c97932","#995019","shop"],"货捕头":["HB","#8570ad","#58447c","shop"],"四季星座网":["SJ","#39899a","#245b70","shop"],"搜款网":["SK","#27856a","#185744","shop"],"美美淘":["MM","#4d79b9","#315486","shop"],"生意网":["SY","#c97932","#995019","shop"],"购途网":["GT","#8570ad","#58447c","shop"],"挚爱母婴":["MY","#39899a","#245b70","box"],"玩具巴巴":["WJ","#27856a","#185744","box"],"全球纺织网":["TNC","#4d79b9","#315486","shop"],"91家纺网":["JF","#c97932","#995019","shop"],"NALA美妆网":["NALA","#8570ad","#58447c","box"],"京东工品汇":["MRO","#39899a","#245b70","box"],"西域":["XY","#27856a","#185744","box"],"赛盈":["SYE","#4d79b9","#315486","box"],"大件云仓":["DJ","#c97932","#995019","box"],"SDS定制选品":["SDS","#8570ad","#58447c","box"],"易芽":["EY","#39899a","#245b70","box"]});
  const drawings={
    news:'<rect x="24" y="29" width="28" height="22" rx="3"/><path d="M29 35h18M29 40h8M40 40h7M29 45h18"/>',
    document:'<path d="M29 27h15l7 7v18H29zM44 27v8h7M34 40h12M34 45h12"/>',
    globe:'<circle cx="39" cy="40" r="13"/><path d="M26 40h26M39 27c-9 8-9 18 0 26M39 27c9 8 9 18 0 26"/>',
    money:'<circle cx="39" cy="40" r="13"/><path d="M44 34c-7-5-14 5-5 6s7 10-4 6M39 31v18"/>',
    chart:'<path d="M26 28v24h27M30 45l7-8 6 4 9-12M46 29h6v6"/>',
    measure:'<path d="M26 46l19-19 8 8-19 19zM32 41l4 4M37 36l4 4M42 31l4 4"/>',
    box:'<path d="M26 34l13-7 14 7v14l-14 7-13-7zM26 34l13 7 14-7M39 41v14M32 31l14 7"/>',
    shop:'<path d="M27 36h25l-3-8H30zM29 37v15h21V37M36 52v-9h8v9M27 36c0 5 6 6 8 1 2 5 7 5 9 0 3 5 8 4 8-1"/>',
    book:'<path d="M26 30c5-2 10-1 13 2 4-3 9-4 14-2v20c-5-2-10-1-14 2-3-3-8-4-13-2zM39 32v20"/>'
  };
  function illustration(title,group){
    const [code,light,dark,kind]=art[title]||['WEB','#668f73','#3c684d','document'];
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="'+light+'"/><stop offset="1" stop-color="'+dark+'"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g)"/><circle cx="58" cy="6" r="26" fill="#fff" opacity=".10"/><path d="M0 52Q22 38 64 52v12H0z" fill="#000" opacity=".08"/><text x="9" y="19" font-family="Arial,sans-serif" font-size="12" font-weight="700" fill="#fff">'+code+'</text><g fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" opacity=".95">'+drawings[kind]+'</g></svg>';
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  }
  function mount(host){
    const {groups,entries}=root.CrossBorderResources;
    function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
    const page=el('section','resource-page');
    const header=el('header','resource-header');
    const intro=el('div','resource-intro');
    intro.append(el('p','resource-kicker','SELLER RESOURCE DIRECTORY'),el('h1','','跨境资源导航'),el('p','','按场景查找平台、工具与运营资料。点击卡片即可打开入口。'));
    const search=el('input','resource-search');search.type='search';search.placeholder='搜索平台、工具或关键词';search.setAttribute('aria-label','搜索跨境资源');
    header.append(intro,search);
    const tabs=el('nav','resource-tabs');tabs.setAttribute('aria-label','资源分类');
    const sub=el('div','resource-subfilters');
    const count=el('p','resource-count');count.setAttribute('aria-live','polite');
    const sections=el('div','resource-sections');
    const note=el('p','resource-note','官方、媒体与第三方来源分别标注。外部内容可能需要登录或付费。采购前核对商家资质、样品、起订量和售后条件。部分货源入口的可用性需自行核实。');
    page.append(header,tabs,sub,count,sections,note);host.replaceChildren(page);
    let selected=-1,segment='';const buttons=[];
    for(const [i,label] of [[-1,'全部'],...groups.map((g,i)=>[i,g])]){
      const b=el('button','resource-tab',label);b.type='button';b.addEventListener('click',()=>{selected=i;segment='';render();});
      tabs.append(b);buttons.push([i,b]);
    }
    function card(e){
      const a=el('a','resource-card');a.href=e.url;
      if(!e.url.startsWith('#')){a.target='_blank';a.rel='noopener noreferrer';}
      const img=el('img','resource-illustration');img.src=illustration(e.title,e.group);img.alt='';img.width=60;img.height=60;
      const body=el('div','resource-card-body');
      body.append(el('h3','',e.title),el('span','resource-source',e.segment?e.segment+' · '+e.type:e.source+' · '+e.type));
      const top=el('div','resource-card-top');top.append(img,body,el('span','resource-arrow',e.url.startsWith('#')?'→':'↗'));
      a.append(top,el('p','resource-description',e.description));
      a.setAttribute('aria-label',e.title+(e.url.startsWith('#')?'，打开站内功能':'，在新窗口打开'));
      return a;
    }
    function render(){
      for(const [i,b] of buttons)b.setAttribute('aria-pressed',String(i===selected));
      sub.replaceChildren();sub.hidden=selected!==5;
      if(selected===5){
        const segments=['',...new Set(entries.filter(e=>e.group===5).map(e=>e.segment))];
        for(const name of segments){
          const button=el('button','resource-subtab',name||'全部货源');button.type='button';
          button.setAttribute('aria-pressed',String(segment===name));
          button.addEventListener('click',()=>{segment=name;render();});sub.append(button);
        }
        const ref=el('a','resource-reference','参考货源目录 ↗');
        ref.href='https://www.ckawl.com/source-of-goods/';ref.target='_blank';ref.rel='noopener noreferrer';sub.append(ref);
      }
      const terms=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      const results=entries.filter(e=>(selected===-1||e.group===selected)&&(!segment||e.segment===segment)&&terms.every(t=>[e.title,e.description,e.source,e.type,e.keywords,groups[e.group]].join(' ').toLowerCase().includes(t)));
      count.textContent='找到 '+results.length+' 个入口';
      sections.replaceChildren();
      groups.forEach((group,i)=>{
        const items=results.filter(e=>e.group===i);if(!items.length)return;
        const section=el('section','resource-group');
        const heading=el('div','resource-group-heading');heading.append(el('h2','',group),el('span','',items.length+' 个入口'));
        const grid=el('div','resource-grid');grid.append(...items.map(card));
        section.append(heading,grid);sections.append(section);
      });
      if(!results.length)sections.append(el('p','resource-empty','没有匹配的资源，请调整分类或关键词。'));
    }
    search.addEventListener('input',render);render();
  }
  root.CrossBorderResourcesUI={mount,illustration};
})(globalThis);
