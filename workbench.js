(function () {
  'use strict';

  let disposePdfEditor=null;
  const routes = {
    '/': { type: 'dashboard', title: '工作台' },
    '/research/batch': { title: '批量选品分析', description: '批量导入 Amazon 产品数据，进行清洗、分类、筛选和市场机会分析。' },
    '/research/market': { title: '市场研究', description: '研究市场规模、需求趋势、竞争结构和机会方向。' },
    '/products': { title: '候选产品库', description: '集中管理进入研究流程的候选产品与统一 Product ID / ASIN。' },
    '/products/competitors': { title: '竞品 / ASIN', description: '研究候选 ASIN 的价格、销量、评论、竞争结构和产品表现。' },
    '/products/voc': { title: 'VOC 评论分析', description: '分析竞品评论中的高频痛点、购买动机、差评原因和产品改进机会。' },
    '/products/lifecycle': { title: '生命周期分析', description: '结合历史销量、BSR、关键词趋势等数据判断产品和市场生命周期。' },
    '/profit': { type: 'profit', title: 'FBA真实利润模拟器', topbar: '利润与风险', context: 'FBA Profit Simulator' },
    '/promotion': { type: 'promotion', title: '亚马逊促销叠加计算器', topbar: '利润与风险', context: 'Promotion Calculator' },
    '/roi': { type: 'roi', title: '利润率与 ROI 计算器', topbar: '利润与风险', context: 'Profit & ROI Calculator' },
    '/ad-reports': { type: 'ad-reports', title: '广告报表分析', topbar: '利润与风险', context: 'Advertising Reports' },
    '/profitability': { type: 'profitability', title: '广告与利润分析', topbar: '广告与利润', context: 'Advertising & Profitability' },
    '/inventory': { type: 'inventory', title: '库存与补货分析', topbar: '库存与补货', context: 'Inventory & Restock' },
    '/knowledge/experience': { type: 'experience', title: '运营经验问答', topbar: '运营经验问答', context: 'Operations Q&A' },
    '/knowledge/training': { type: 'training', title: '高阶运营知识库', topbar: '高阶运营知识库', context: 'Operations Knowledge Library' },
    '/knowledge/fba-flow': { type: 'fba-flow', title: 'FBA 运营流程导航', topbar: 'FBA 运营流程', context: 'FBA Operations' },
    '/knowledge': { type: 'knowledge', title: 'Amazon运营资料中心', topbar: 'Amazon运营资料中心', context: 'Operations Library' },
    '/tools/watermark': { type: 'watermark', title: 'PDF 去水印工具', topbar: 'PDF 去水印工具', context: 'PDF Watermark Tool' },
    '/tools/pdf': { type: 'pdf-editor', title: 'PDF 编辑器', topbar: 'PDF 编辑器', context: 'PDF Editor' },
    '/shipping': { type: 'shipping', title: '国际直邮运费试算', topbar: '运营管理', context: 'Shipping Estimator' },
    '/tools/box-label': { type: 'box-label', title: 'Amazon 箱唛归集', context: 'Amazon Box Labels' },
    '/tools/labels': { type: 'labels', title: '标签合成工具', context: 'Label Studio' },
    '/tools': { type: 'seller-tools', tool: 'units', title: '卖家实用工具', context: 'Seller Toolkit' },
    '/tools/fees': { type: 'seller-tools', tool: 'fees', title: 'FBA 费用查询', context: 'FBA Fee Lookup' },
    '/tools/translate': { type: 'seller-tools', tool: 'translate', title: '跨境翻译工具', context: 'Translation Tool' },
    '/tools/restock': { type: 'seller-tools', tool: 'restock', title: '补货模拟', context: 'Restock Simulator' },
    '/resources': { type: 'resources', title: '跨境资源导航', topbar: '跨境资源导航', context: 'Cross-Border Resources' },
    '/product-images': { type:'product-images', title:'商品图片采集', topbar:'商品图片采集', context:'图片与创作' },
    '/ai-directory': { type:'ai-directory', title:'全球 AI 导航', topbar:'全球 AI 导航', context:'图片与创作' },
    '/photo-editor': { type: 'photo-editor', title: '图片编辑器', topbar: '图片编辑器', context: '图片与创作' },
    '/material': { type: 'material', title: '素材处理工具', topbar: '素材处理工具', context: '图片与创作' },
    '/ai-image': { type: 'ai-image', title: 'AI 商品图生成', topbar: 'AI 商品图生成', context: '图片与创作' },
    '/life-guide': { type: 'life-guide', title: '高性价比人生指南', topbar: '高性价比人生指南', context: '生活指南' },
    '/decision': { title: '决策中心', description: '未来汇总市场、竞争、VOC、利润和风险信息，形成统一选品决策。' },
    '/data/import': { title: '数据导入', description: '未来用于导入产品、市场和经营数据，并映射到统一 ProductRecord。' }
  };

  const navigationCategories = {
    '图片与创作':['/photo-editor','/product-images','/ai-image','/material','/ai-directory'],
    '利润与定价':['/profit','/roi','/promotion'],
    '广告分析':['/ad-reports','/profitability'],
    '库存与物流':['/inventory','/shipping'],
    '标签与文件':['/tools/labels','/tools/box-label','/tools/pdf','/tools/watermark'],
    '运营工具':['/tools','/tools/fees','/tools/translate','/tools/restock'],
    '运营知识库':['/knowledge','/knowledge/experience','/knowledge/training','/knowledge/fba-flow','/resources'],
    '选品与市场':['/research/batch','/research/market','/products','/products/competitors','/products/voc','/products/lifecycle'],
    '数据与决策':['/data/import','/decision'],
    '生活指南':['/life-guide']
  };
  for(const [category,paths] of Object.entries(navigationCategories)){
    for(const path of paths)if(routes[path]){routes[path].topbar=routes[path].title;routes[path].category=category;}
  }

  const modules = [
    ['01','FBA真实利润模拟器','FBA Profit Simulator','测算单件利润、目标售价、FBA费用、广告盈亏边界与压力情景。','/profit',true,6],
    ['21','亚马逊促销叠加计算器','Promotion Calculator','模拟优惠券、价格折扣和促销叠加后的成交金额。','/promotion',true,14],
    ['18','利润率与 ROI 计算器','Profit & ROI Calculator','输入成本与售价，即时计算利润、利润率和投资回报率。','/roi',true,14],
    ['22','广告报表分析','Advertising Reports','本地导入广告报表，诊断搜索词、广告效率与利润边界。','/ad-reports',true,8],
    ['02','广告与利润分析','Advertising & Profitability','按 SKU 分析 ACoS、TACoS、利润与可量化的利润流失。','/profitability',true,8],
    ['03','库存与补货分析','Inventory & Restock','合并 FBA 与 AWD 库存报告，识别缺货、补货和积压风险。','/inventory',true,7],
    ['24','PDF 去水印工具','PDF Watermark Tool','识别可移除的 PDF 水印，预览对比并本地导出。','/tools/watermark',true,15],
    ['19','PDF 编辑器','PDF Editor','本地合并、整理 PDF 页面并添加文字和标注。','/tools/pdf',true,15],
    ['23','国际直邮运费试算','Shipping Estimator','导入递四方、燕文、云途报价表，比较渠道运费并批量试算。','/shipping',true,13],
    ['20','Amazon 箱唛归集','Amazon Box Labels','按 SKU 跨仓归集 FBA / AWD / SEND 箱唛，处理并导出 PDF 或 ZIP。','/tools/box-label',true,13],
    ['17','标签合成工具','Label Studio','制作产品、制造商、责任人及条码标签，支持打印和本地模板。','/tools/labels',true,13],
    ['04','卖家实用工具','Seller Toolkit','使用单位换算、FBA费用查询、跨境翻译与补货模拟工具。','/tools',true,3],
    ['05','Amazon运营资料中心','Operations Library','按运营主题查找站内指南、操作清单和第三方文档入口。','/knowledge',true,10],
    ['06','高阶运营知识库','Advanced Training Notes','检索训练笔记，双栏对照原页与清晰正文，按目录同步跳转。','/knowledge/training',true,11],
    ['07','FBA 运营流程导航','FBA Operations Guide','沿运营流程查找各阶段任务、关键检查点与相关工具。','/knowledge/fba-flow',true,12],
    ['08','跨境资源导航','Cross-Border Resources','按类别浏览跨境电商资源与常用平台入口。','/resources',true,9],
    ['16','运营经验问答','Operations Q&A','按选品、广告、FBA等主题查阅经验建议与实践清单。','/knowledge/experience',true,10],
    ['09','批量选品分析','Batch Product Analysis','计划支持产品数据清洗、分类与筛选。','/research/batch',false,0],
    ['10','市场研究','Market Research','计划汇总需求趋势、市场规模与竞争结构。','/research/market',false,1],
    ['11','候选产品库','Product Library','计划集中管理候选产品与 Product ID / ASIN。','/products',false,3],
    ['12','竞品 / ASIN 分析','Competitor & ASIN Analysis','计划整理竞品价格、评论和产品表现。','/products/competitors',false,4],
    ['13','VOC 评论分析','Voice of Customer','计划分析评论中的痛点与购买动机。','/products/voc',false,2],
    ['14','生命周期分析','Lifecycle Analysis','计划结合销量、BSR和趋势观察产品生命周期。','/products/lifecycle',false,5],
    ['ai-directory','全球 AI 导航','AI Directory','按地区和用途打开美国及中国 AI 产品官网。','/ai-directory',true,13],
    ['product-images','商品图片采集','Product Images','识别淘宝、拼多多商品链接，快捷打开采集工具并继续编辑图片。','/product-images',true,13],
    ['28','素材处理工具','Media Extractor','识别分享链接，预览授权素材，处理本地图片和视频。','/material',true,13],
    ['27','AI 商品图生成','AI Product Studio','通过已配置的 AI 接口生成商品场景图。','/ai-image',true,13],
    ['26','图片编辑器','Photo Studio','本地裁剪、调色、添加文字水印及批量导出商品图。','/photo-editor',true,13],
    ['25','高性价比人生指南','Life Guide','浏览生活、健康、时间与金钱相关的指南，按成本和证据等级筛选。','/life-guide',true,10],
    ['15','决策中心','Decision Center','计划汇总市场、竞争、利润和风险信息。','/decision',false,8]
  ];

  const categoryOrder=Object.values(navigationCategories);
  const categoryRank=path=>{const i=categoryOrder.findIndex(paths=>paths.includes(path));return i<0?categoryOrder.length:i;};
  const creativeOrder=['/photo-editor','/product-images','/ai-image','/material','/ai-directory'];
  modules.sort((a,b)=>categoryRank(a[4])-categoryRank(b[4])||(creativeOrder.includes(a[4])&&creativeOrder.includes(b[4])?creativeOrder.indexOf(a[4])-creativeOrder.indexOf(b[4]):0));

  function brandMark() {
    return '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="11" fill="#ef9bc0"/><path d="M9 15.5 20 9l11 6.5v12L20 34 9 27.5z" fill="#673654"/><path d="m9 15.5 11 6.4 11-6.4M20 22v12M14 12.1l11 6.5" fill="none" stroke="#ef9bc0" stroke-width="1.7" stroke-linejoin="round"/></svg>';
  }
  function dashboardArtwork() {
    return `<svg viewBox="0 0 360 220" role="presentation" aria-hidden="true">
      <g fill="none" stroke="#a5bed8" stroke-width="1.1" opacity=".42">
        <circle cx="193" cy="108" r="79"/><ellipse cx="193" cy="108" rx="43" ry="79"/>
        <path d="M114 108h158M127 65h132M127 151h132M193 29v158"/>
        <ellipse cx="193" cy="108" rx="133" ry="40" transform="rotate(-22 193 108)"/>
      </g>
      <g fill="#ef9bc0"><circle cx="95" cy="145" r="4"/><circle cx="251" cy="48" r="4"/><circle cx="279" cy="111" r="3"/></g>
      <g transform="translate(33 35)"><rect width="69" height="51" rx="11" fill="#dbe5ef"/><path d="M13 38V13m0 25h44M19 31l10-10 8 5 15-15" stroke="#244467" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="52" cy="11" r="3" fill="#53789f"/></g>
      <g transform="translate(241 136)"><path d="m0 17 36-17 36 17v34L36 69 0 51z" fill="#82a9d2"/><path d="m0 17 36 18 36-18M36 35v34" fill="none" stroke="#2e4660" stroke-width="2"/><path d="m17 8 36 18v13l-9 4V30L8 13z" fill="#b4d1f0"/></g>
    </svg>`;
  }
  const calculator = document.querySelector('.app-shell');
  const calculatorFooter = document.querySelector('body > footer');
  const shell = document.createElement('div');
  shell.className = 'workbench-shell';
  shell.innerHTML = `
    <aside class="workbench-sidebar" id="workbenchSidebar">
      <div class="workbench-brand"><div class="brand-mark">${brandMark()}</div><div><strong>原子果</strong><span>跨境电商工作台</span></div><button type="button" class="mobile-nav-close" aria-label="关闭导航">×</button></div>
      <nav class="workbench-nav" aria-label="主导航">
        <a href="#/" data-route="/"><b>01</b><span>工作台<small>Dashboard</small></span></a>
        <div class="nav-group"><p>利润与定价</p><a href="#/profit" data-route="/profit">FBA真实利润模拟器<span class="available-dot">可用</span></a><a href="#/roi" data-route="/roi">利润率与 ROI 计算器<span class="available-dot">可用</span></a><a href="#/promotion" data-route="/promotion">亚马逊促销叠加计算器<span class="available-dot">可用</span></a></div>
        <div class="nav-group"><p>广告分析</p><a href="#/ad-reports" data-route="/ad-reports">广告报表分析<span class="available-dot">可用</span></a><a href="#/profitability" data-route="/profitability">广告与利润分析<span class="available-dot">可用</span><small>Advertising &amp; Profitability</small></a></div>
        <div class="nav-group"><p>库存与物流</p><a href="#/inventory" data-route="/inventory">库存与补货分析<span class="available-dot">可用</span><small>Inventory &amp; Restock</small></a><a href="#/shipping" data-route="/shipping">国际直邮运费试算<span class="available-dot">可用</span></a></div>
        <div class="nav-group"><p>标签与文件</p><a href="#/tools/labels" data-route="/tools/labels">标签合成工具<span class="available-dot">可用</span></a><a href="#/tools/box-label" data-route="/tools/box-label">Amazon 箱唛归集<span class="available-dot">可用</span></a><a href="#/tools/pdf" data-route="/tools/pdf">PDF 编辑器<span class="available-dot">可用</span></a><a href="#/tools/watermark" data-route="/tools/watermark">PDF 去水印工具<span class="available-dot">可用</span></a></div>
        <div class="nav-group"><p>运营工具</p><a href="#/tools" data-route="/tools">卖家实用工具<span class="available-dot">可用</span></a></div>
        <div class="nav-group"><p>运营知识库</p><a href="#/knowledge" data-route="/knowledge">Amazon运营资料中心<span class="available-dot">可用</span></a><a class="nav-subitem" href="#/knowledge/experience" data-route="/knowledge/experience">运营经验问答<span class="available-dot">可用</span></a><a class="nav-subitem" href="#/knowledge/training" data-route="/knowledge/training">高阶运营知识库<span class="available-dot">可用</span></a><a class="nav-subitem" href="#/knowledge/fba-flow" data-route="/knowledge/fba-flow">FBA 运营流程导航<span class="available-dot">可用</span></a><a href="#/resources" data-route="/resources">跨境资源导航<span class="available-dot">可用</span></a></div>
        <div class="nav-group" data-planned="true"><p>选品与市场</p><a href="#/research/batch" data-route="/research/batch">批量选品分析<em>待上线</em></a><a href="#/research/market" data-route="/research/market">市场研究<em>待上线</em></a><a href="#/products" data-route="/products">候选产品库<em>待上线</em></a><a href="#/products/competitors" data-route="/products/competitors">竞品 / ASIN<em>待上线</em></a><a href="#/products/voc" data-route="/products/voc">VOC 评论分析<em>待上线</em></a><a href="#/products/lifecycle" data-route="/products/lifecycle">生命周期分析<em>待上线</em></a></div>
        <div class="nav-group" data-planned="true"><p>数据与决策</p><a href="#/data/import" data-route="/data/import">数据导入<em>待上线</em></a><a href="#/decision" data-route="/decision"><b>05</b><span>决策中心</span><em>待上线</em></a></div>
        <div class="nav-group"><p>生活指南</p><a href="#/life-guide" data-route="/life-guide">高性价比人生指南<span class="available-dot">可用</span></a></div>
        <div class="nav-group"><p>图片与创作</p><a href="#/photo-editor" data-route="/photo-editor">图片编辑器<span class="available-dot">可用</span></a><a href="#/product-images" data-route="/product-images">商品图片采集<span class="available-dot">可用</span></a><a href="#/ai-image" data-route="/ai-image">AI 商品图生成<span class="available-dot">试验</span></a><a href="#/material" data-route="/material">素材处理工具<span class="available-dot">可用</span></a><a href="#/ai-directory" data-route="/ai-directory">全球 AI 导航<span class="available-dot">可用</span></a></div>
      </nav>
    </aside>
    <button class="sidebar-overlay" id="sidebarOverlay" aria-label="关闭菜单"></button>
    <section class="workbench-content">
      <header class="workbench-topbar"><button id="menuButton" class="menu-button" aria-label="打开导航" aria-expanded="false"><svg class="menu-panel-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/><path class="panel-chevron" d="m15 9-3 3 3 3"/></svg></button><div><strong id="routeTitle">工作台</strong><span id="routeContext">原子果 · 跨境电商工作台</span></div></header>
      <main id="workbenchView" class="workbench-view"></main><footer class="site-footer"><span>创作者 · 原子果</span><span aria-hidden="true">·</span><button type="button" data-legal="notice">免责声明</button><button type="button" data-legal="privacy">隐私说明</button><button type="button" data-legal="terms">使用条款</button></footer>
    </section>`;
  const mainNav=shell.querySelector('.workbench-nav');
  const rankGroup=group=>categoryRank(group.querySelector('a[data-route]')?.dataset.route);
  [...mainNav.querySelectorAll('.nav-group')].sort((a,b)=>rankGroup(a)-rankGroup(b)).forEach(group=>mainNav.append(group));
  document.body.prepend(shell);

  function createToolHeader({ title, subtitle, description, status, version, actions = [] }) {
    return `<div class="tool-header-main"><div class="tool-header-title"><div><h1>${title}</h1>${subtitle ? `<span>${subtitle}</span>` : ''}</div><div class="tool-header-meta">${version ? `<small>${version}</small>` : ''}${status ? `<b><i></i>${status}</b>` : ''}${actions.join('')}</div></div><p>${description}</p><div class="tool-header-breadcrumb">利润与定价 <span>/</span> ${subtitle}</div></div>`;
  }

  document.querySelector('#profitToolHeader').className = 'tool-header';
  document.querySelector('#profitToolHeader').innerHTML = createToolHeader({
    title: 'FBA真实利润模拟器',
    subtitle: 'FBA Profit Simulator',
    description: '计算真实单件利润、净利润率、ROI、广告盈亏边界与压力情景。',
    status: '实时模拟',
    version: 'V2'
  });

  const view = document.querySelector('#workbenchView');
  const sidebar = document.querySelector('#workbenchSidebar');
  const menuButton = document.querySelector('#menuButton');
  calculator.classList.add('profit-module');
  const profitHost = document.createElement('div');
  profitHost.id = 'profitModule';
  profitHost.className = 'route-page profit-route';
  profitHost.hidden = true;
  calculatorFooter.hidden=true;
  profitHost.append(calculator, calculatorFooter);
  view.append(profitHost);

  const moduleArt = [
    ['#e2f2e7','#247448','M4 19V5M4 19h16M7 15l4-5 3 2 6-7'],
    ['#e2edff','#3864aa','M4 18V6h16v12zM7 14l4-4 3 2 4-5M15 7h3v3'],
    ['#f1e6fb','#8051a2','M4 5h7v7H4zM14 5h6v7h-6zM4 15h7v5H4zM14 15h6v5h-6z'],
    ['#fff0d9','#a46522','M4 5h11l4 4v11H4zM15 5v5h4M7 13h7M7 16h5'],
    ['#def1f0','#24747a','M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM14 14l6 6M7 10h6'],
    ['#fce6ee','#a13c66','M4 19V9M9 19V5M14 19v-7M19 19V7M3 20h18'],
    ['#dff1e3','#28734a','M12 3v18M16 7c-5-4-12 2-5 5s6 9-3 6M3 21h18'],
    ['#ffebdf','#a25532','M3 8l9-5 9 5v10l-9 4-9-4zM3 8l9 5 9-5M12 13v9'],
    ['#e6e8fc','#555daa','M4 19V5M4 19h16M7 15l4-4 3 2 6-7M16 6h4v4'],
    ['#e0f0fa','#31728e','M12 3l8 4v5c0 5-4 8-8 10-4-2-8-5-8-10V7zM8 12l3 3 5-6'],
    ['#e5f1e4','#397650','M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3zM12 7v14'],
    ['#e2f1ed','#277362','M5 3h14v18H5zM8 8h8M8 12h8M8 16h5'],
    ['#f8eadb','#9d6030','M4 6h12l-3-3m3 3-3 3M20 18H8l3-3m-3 3 3 3']
    ,['#e4efff','#3868a5','M3 7l9-4 9 4v10l-9 4-9-4zM7 9v6m3-7v8m4-8v8m3-7v6']
  ];
  function moduleIcon(index) {
    const [bg,fg,path]=moduleArt[index]||moduleArt[0];
    return '<svg viewBox="0 0 48 48" aria-hidden="true" class="module-art"><rect width="48" height="48" rx="13" fill="'+bg+'"/><circle cx="41" cy="5" r="15" fill="'+fg+'" opacity=".09"/><path transform="translate(10 10) scale(1.16)" d="'+path+'" fill="none" stroke="'+fg+'" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function dashboardMarkup() {
    const favorites=['/photo-editor','/profit','/roi','/inventory','/shipping'].map(path=>modules.find(m=>m[4]===path)).filter(Boolean);
    return `<section class="dashboard-page route-page">
      <header class="dashboard-intro"><div class="home-welcome"><p>原子果 · 跨境电商工作台</p><h1 id="homeGreeting">欢迎使用原子果</h1><div class="home-welcome-meta"><time id="homeDate"></time><div class="home-weather" aria-label="深圳天气预报"><span id="homeWeatherIcon" aria-hidden="true">☁️</span><span id="homeWeatherValue" aria-live="polite">正在获取深圳天气…</span><button id="homeWeatherRetry" type="button" hidden>重试</button><a href="https://www.yr.no/" target="_blank" rel="noopener noreferrer" title="天气预报数据来自 MET Norway">MET Norway</a></div></div></div><div class="dashboard-artwork"><img class="homepage-mascot" src="assets/cinnamoroll-banner.svg" alt="玉桂狗插画" width="484" height="285"></div></header>
      <section class="workspace-quick"><div class="module-heading"><h2>常用工具</h2><span>快速进入</span></div><div class="workspace-quick-grid">${favorites.map(m=>`<a class="workspace-quick-card" href="#${m[4]}"><span class="module-icon">${moduleIcon(m[6])}</span><span><strong>${m[1]}</strong><small>${m[3]}</small></span><b aria-hidden="true">→</b></a>`).join('')}</div></section>
      <section class="module-section"><div class="module-heading"><h2>全部工具</h2><input class="workspace-module-search" type="search" placeholder="搜索工具名称" aria-label="搜索工具名称"></div><div class="workspace-filters" aria-label="工具分类"></div><div class="module-grid">${modules.filter(m=>m[5]).map(item => `<article class="module-card is-available" data-module-route="${item[4]}"><div class="module-card-top"><span class="module-icon">${moduleIcon(item[6])}</span><span class="status available">可用</span></div><h3>${item[1]}</h3><p>${item[3]}</p><a href="#${item[4]}">打开工具 →</a></article>`).join('')}</div><p class="workspace-no-results" hidden>没有匹配的工具。</p></section>
      <details class="planned-modules"><summary><strong>规划中的模块</strong><span>${modules.filter(m=>!m[5]).length} 个</span></summary><div class="module-grid">${modules.filter(m=>!m[5]).map(item => `<article class="module-card"><div class="module-card-top"><span class="module-icon">${moduleIcon(item[6])}</span><span class="status soon">规划中</span></div><h3>${item[1]}</h3><p>${item[3]}</p><a href="#${item[4]}">查看规划 →</a></article>`).join('')}</div></details>
      <div id="dashboardIntelligence" class="dashboard-intelligence-host"></div>
    </section>`;
  }

  function placeholderMarkup(route) {
    return `<section class="placeholder-page route-page"><span class="status soon">Coming Soon</span><h1>${route.title}</h1><p>${route.description}</p><dl><div><dt>当前状态</dt><dd>待上线</dd></div><div><dt>数据原则</dt><dd>未来围绕 Product ID / ASIN 使用统一 ProductRecord</dd></div></dl><a class="button primary" href="#/">返回工作台</a></section>`;
  }

  function currentPath() {
    const path = (location.hash.replace(/^#/, '') || '/').split('?')[0];
    if (path === '/news') { history.replaceState(null, '', '#/resources'); return '/resources'; }
    return routes[path] ? path : '/';
  }

  function closeMenu() {
    document.body.classList.remove('sidebar-open');
    menuButton.setAttribute('aria-expanded', 'false');
  }

  function calculateAdBreakEven(price, nonAdCost, adSpend=0) {
    const raw=price-nonAdCost;
    const preAd=Math.abs(raw)<1e-10*Math.max(1,Math.abs(price),Math.abs(nonAdCost))?0:raw;
    return {preAd, budget:preAd>=0?preAd:null,
      roas:price>0&&preAd>0?price/preAd:null,
      currentRoas:adSpend>0?price/adSpend:null};
  }

  function mountRoiCalculator(host) {
    host.innerHTML=`<section class="roi-calculator">
      <header class="roi-hero"><div><p>PROFIT & ROI CALCULATOR</p><h1>利润率与 ROI 计算器</h1><span>输入成本与售价，查看利润、投资回报和广告保本门槛。</span></div></header>
      <div class="roi-mode" role="group" aria-label="测算模式"><button type="button" data-roi-mode="quick" aria-pressed="true">快速计算</button><button type="button" data-roi-mode="detail" aria-pressed="false">详细测算</button></div>
      <div data-roi-quick>
      <div class="roi-grid">
        <section class="roi-panel"><h2>输入数据</h2>
          <form class="roi-form">
            <label>币种<select name="currency"><option value="CNY">CNY 人民币</option><option value="USD">USD 美元</option><option value="EUR">EUR 欧元</option><option value="GBP">GBP 英镑</option><option value="JPY">JPY 日元</option></select></label>
            <label>单件非广告成本<input name="cost" type="number" min="0" step="any" inputmode="decimal" placeholder="例如 100" required><small>填写采购、物流、平台等单件成本，暂不含广告费。</small></label>
            <label>单件售价<input name="price" type="number" min="0" step="any" inputmode="decimal" placeholder="例如 150" required><small>成本与售价使用同一币种，无汇率换算。</small></label>
            <div class="roi-actions"><button type="button" data-roi-example>填入示例</button><button type="reset">清空</button></div>
          </form>
        </section>
        <section class="roi-panel"><h2>计算结果</h2>
          <div class="roi-results" aria-live="polite">
            <div><span>单件广告前利润</span><strong data-roi-profit>—</strong><small>售价 − 成本</small></div>
            <div><span>利润率</span><strong data-roi-margin>—</strong><small>利润 ÷ 售价 × 100%</small></div>
            <div><span>ROI 投资回报率</span><strong data-roi-return>—</strong><small>广告前利润 ÷ 非广告成本 × 100%</small></div>
            <div><span>广告保本 ROI（ROAS）</span><strong data-roi-break>—</strong><small>保本销售额 ÷ 可承受广告费</small></div>
          </div>
          <p class="roi-note" data-roi-note>填写成本和售价后自动计算。</p>
        </section>
      </div>
      <section class="roi-panel roi-formulas"><h2>计算公式与代入</h2>
        <div class="roi-formula-list">
          <div><strong>单件利润</strong><code>利润 = 售价 − 成本</code><span data-formula-profit>例如 150 − 100 = 50</span></div>
          <div><strong>利润率</strong><code>利润率 =（售价 − 成本）÷ 售价 × 100%</code><span data-formula-margin>例如 50 ÷ 150 × 100% ≈ 33.33%</span></div>
          <div><strong>ROI 投资回报率</strong><code>ROI =（售价 − 非广告成本）÷ 非广告成本 × 100%</code><span data-formula-roi>例如 50 ÷ 100 × 100% = 50%</span></div>
          <div><strong>广告保本 ROI（ROAS）</strong><code>保本 ROAS = 售价 ÷（售价 − 非广告成本）</code><span data-formula-break>例如 150 ÷ 50 = 3 倍</span></div>
        </div>
        <p class="roi-note">广告保本 ROAS 假设销售额与成本口径一致，每笔销售承担相应成本。全成本净利润 ROI 在保本时为 0%。</p>
      </section>
      </div>
      <div data-roi-detail hidden></div>
    </section>`;
    const form=host.querySelector('form'),cost=form.elements.cost,price=form.elements.price,currency=form.elements.currency;
    const profit=host.querySelector('[data-roi-profit]'),margin=host.querySelector('[data-roi-margin]'),roi=host.querySelector('[data-roi-return]'),note=host.querySelector('[data-roi-note]');
    const percent=n=>Number.isFinite(n)?n.toLocaleString('zh-CN',{maximumFractionDigits:2})+'%':'—';
    function update(){
      const c=cost.valueAsNumber,p=price.valueAsNumber;
      const fp=host.querySelector('[data-formula-profit]'),fm=host.querySelector('[data-formula-margin]'),fr=host.querySelector('[data-formula-roi]');
      const fmt=n=>n.toLocaleString('zh-CN',{maximumFractionDigits:6,useGrouping:false});
      if(Number.isFinite(c)&&Number.isFinite(p)&&c>=0&&p>=0){
        const g=p-c;
        fp.textContent=fmt(p)+' − '+fmt(c)+' = '+fmt(g);
        fm.textContent=p>0?fmt(g)+' ÷ '+fmt(p)+' × 100% ≈ '+percent(g/p*100):'售价为 0，无法计算利润率。';
        fr.textContent=c>0?fmt(g)+' ÷ '+fmt(c)+' × 100% ≈ '+percent(g/c*100):'成本为 0，无法计算 ROI。';
      }else{
        fp.textContent='例如 150 − 100 = 50';
        fm.textContent='例如 50 ÷ 150 × 100% ≈ 33.33%';
        fr.textContent='例如 50 ÷ 100 × 100% = 50%';
      }
      const breakOut=host.querySelector('[data-roi-break]'),breakFormula=host.querySelector('[data-formula-break]');
      breakOut.textContent='—';breakFormula.textContent='例如 150 ÷ 50 = 3 倍';
      [profit,margin,roi].forEach(el=>{el.textContent='—';el.classList.remove('is-loss','is-gain');});
      if(!Number.isFinite(c)||!Number.isFinite(p)||c<0||p<0){note.textContent='请输入有效的非负成本和售价。';return;}
      const gain=p-c;
      const {roas:multiple}=calculateAdBreakEven(p,c);
      const times=n=>n.toLocaleString('zh-CN',{maximumFractionDigits:3})+' 倍';
      breakOut.textContent=multiple===null?'无法达到':times(multiple);
      breakFormula.textContent=multiple===null?'售价须大于非广告成本，才有正数广告预算。':fmt(p)+' ÷ '+fmt(gain)+' ≈ '+times(multiple);
      profit.textContent=currency.value+' '+gain.toLocaleString('zh-CN',{maximumFractionDigits:4});
      margin.textContent=p>0?percent(gain/p*100):'无法计算';
      roi.textContent=c>0?percent(gain/c*100):'无法计算';
      if(gain<0) [profit,margin,roi].forEach(el=>el.classList.add('is-loss'));
      else if(gain>0) [profit,margin,roi].forEach(el=>el.classList.add('is-gain'));
      note.textContent=c===0?'成本为 0，ROI 无法计算。':p===0?'售价为 0，利润率无法计算。':gain<0?'当前售价低于成本，单件亏损。':gain===0?'当前售价等于成本，达到盈亏平衡。':'当前售价高于成本，按所填成本测算。';
    }
    form.addEventListener('input',update);form.addEventListener('change',update);
    form.addEventListener('submit',e=>e.preventDefault());
    form.addEventListener('reset',()=>setTimeout(update,0));
    host.querySelector('[data-roi-example]').addEventListener('click',()=>{cost.value='100';price.value='150';update();});
    mountDetailedRoi(host);
    host.querySelectorAll('[data-roi-mode]').forEach(button=>button.addEventListener('click',()=>{
      const detail=button.dataset.roiMode==='detail';
      host.querySelector('[data-roi-quick]').hidden=detail;
      host.querySelector('[data-roi-detail]').hidden=!detail;
      host.querySelectorAll('[data-roi-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    }));
  }

  function mountDetailedRoi(host) {
    const area=host.querySelector('[data-roi-detail]');
    const moneyFields=[['purchase','采购成本'],['shipping','头程与物流'],['fulfill','仓储与履约'],['adCost','单件广告费'],['other','其他单件费用']];
    const rateFields=[['platform','平台佣金'],['payment','支付手续费'],['adRate','按售价计广告费']];
    const field=(key,label,suffix='',initial='')=>`<label>${label}${suffix?'（'+suffix+'）':''}<input name="${key}" type="number" min="0" step="${key==='quantity'?'1':'any'}" ${suffix==='%'?'max="100"':''} value="${initial}" placeholder="0" inputmode="decimal"></label>`;
    area.innerHTML=`<div class="roi-grid">
      <section class="roi-panel"><h2>成本与费用</h2><form class="roi-form roi-detail-form">
        <label>币种<select name="currency"><option value="CNY">CNY 人民币</option><option value="USD">USD 美元</option><option value="EUR">EUR 欧元</option><option value="GBP">GBP 英镑</option><option value="JPY">JPY 日元</option></select></label>
        ${field('price','单件售价')}
        <h3>每件固定成本</h3><div class="roi-detail-fields">${moneyFields.map(([k,l])=>field(k,l)).join('')}</div>
        <h3>按售价收取的费用</h3><div class="roi-detail-fields">${rateFields.map(([k,l])=>field(k,l,'%')).join('')}</div>
        <small>广告费可按单件金额或售价比例填写。同一笔费用只填一次。税费按实际承担金额计入其他费用。</small>
        <h3>预测参数</h3><div class="roi-detail-fields">${field('quantity','预计销量','','1')}${field('target','目标利润率','%','20')}</div>
        <div class="roi-actions"><button type="button" data-detail-example>填入示例</button><button type="reset">清空</button></div>
      </form></section>
      <section class="roi-panel"><h2>测算结果</h2><div class="roi-results" aria-live="polite">
        ${[['profit','单件利润'],['margin','利润率'],['roi','ROI 投资回报率'],['adBreak','广告保本 ROI（ROAS）'],['adActual','当前广告 ROAS'],['adBudget','保本广告费上限'],['totalCost','单件总成本'],['breakEven','保本售价'],['targetPrice','目标售价'],['totalProfit','预计总利润']].map(([k,l])=>`<div><span>${l}</span><strong data-detail-result="${k}">—</strong></div>`).join('')}
      </div><p class="roi-note" data-detail-note></p></section>
    </div>
    <section class="roi-panel roi-formulas"><h2>计算口径</h2><div class="roi-formula-list">
      <div><strong>单件总成本</strong><code>固定成本合计 + 售价 × 费用比例合计</code></div>
      <div><strong>利润与利润率</strong><code>利润 = 售价 − 单件总成本</code><code>利润率 = 利润 ÷ 售价 × 100%</code></div>
      <div><strong>ROI</strong><code>ROI = 利润 ÷ 单件总成本 × 100%</code><span>以包含佣金、支付费和广告费的单件总成本为分母。</span></div>
      <div><strong>保本价与目标售价</strong><code>保本价 = 固定成本 ÷（1 − 费用比例合计）</code><code>目标售价 = 固定成本 ÷（1 − 费用比例合计 − 目标利润率）</code><span>分母必须大于 0。售价按两位小数向上取整，日元按整数向上取整。</span></div>
      <div><strong>广告保本 ROI（ROAS）</strong><code>广告前利润 = 售价 − 非广告固定成本 − 售价 × 非广告费用比例</code><code>保本 ROAS = 售价 ÷ 广告前利润</code><code>当前 ROAS = 售价 ÷ 单件广告费</code><span>按单笔广告归因订单测算，销售额与广告费须使用同一归因口径。单件广告费包括固定广告费与按售价计算的广告费。保本广告费上限为广告前利润；若广告前利润不为正，无法获得正数广告预算。</span><span data-detail-ad-formula></span></div>
      <div><strong>销量预测</strong><code>预计总利润 = 单件利润 × 预计销量</code></div>
    </div></section>`;
    const form=area.querySelector('form'),out=key=>area.querySelector('[data-detail-result="'+key+'"]');
    const keys=['profit','margin','roi','adBreak','adActual','adBudget','totalCost','breakEven','targetPrice','totalProfit'];
    function update(){
      const val=k=>{const e=form.elements[k];return e.value===''?0:e.valueAsNumber;};
      const currency=form.elements.currency.value,note=area.querySelector('[data-detail-note]');
      const all=[...moneyFields,...rateFields,['price'],['quantity'],['target']];
      area.querySelector('[data-detail-ad-formula]').textContent='';
      keys.forEach(k=>{out(k).textContent='—';out(k).classList.remove('is-loss','is-gain');});
      if(all.some(([k])=>!Number.isFinite(val(k))||val(k)<0)||rateFields.some(([k])=>val(k)>100)||val('target')>100||!Number.isInteger(val('quantity'))){
        note.textContent='请输入有效的非负数，比例不超过 100%，销量须为整数。';return;
      }
      if(form.elements.price.value===''){note.textContent='输入售价和成本后自动测算。';return;}
      const fixed=moneyFields.reduce((s,[k])=>s+val(k),0),rate=rateFields.reduce((s,[k])=>s+val(k),0)/100;
      const price=val('price'),total=fixed+price*rate,profit=price-total,qty=val('quantity'),target=val('target')/100;
      const money=n=>Number.isFinite(n)?currency+' '+n.toLocaleString('zh-CN',{maximumFractionDigits:4}):'无法计算';
      const percent=n=>Number.isFinite(n)?(n*100).toLocaleString('zh-CN',{maximumFractionDigits:2})+'%':'无法计算';
      const scale=currency==='JPY'?1:100;
      const roundUp=n=>Math.ceil(n*scale-1e-9)/scale;
      out('profit').textContent=money(profit);out('totalCost').textContent=money(total);
      out('margin').textContent=price>0?percent(profit/price):'无法计算';
      out('roi').textContent=total>0?percent(profit/total):'无法计算';
      const adSpend=val('adCost')+price*val('adRate')/100;
      const boundary=calculateAdBreakEven(price, (fixed-val('adCost'))+price*(val('platform')+val('payment'))/100, adSpend);
      const preAd=boundary.preAd;
      const times=n=>n.toLocaleString('zh-CN',{maximumFractionDigits:3})+' 倍';
      out('adBreak').textContent=boundary.roas!==null?times(boundary.roas):'无法达到';
      out('adActual').textContent=boundary.currentRoas!==null?times(boundary.currentRoas):'未投入广告';
      out('adBudget').textContent=price>0?(boundary.budget===null?'无法保本':money(boundary.budget)):'无法计算';
      area.querySelector('[data-detail-ad-formula]').textContent=price>0&&preAd>0
        ? money(price)+' ÷ '+money(preAd)+' ≈ '+times(price/preAd)
        : '广告前利润须大于 0，才有正数广告预算。';
      out('breakEven').textContent=1-rate>0?money(roundUp(fixed/(1-rate))):'无法求得';
      out('targetPrice').textContent=1-rate-target>0?money(roundUp(fixed/(1-rate-target))):'无法达成';
      out('totalProfit').textContent=money(profit*qty);
      ['profit','margin','roi','totalProfit'].forEach(k=>{if(profit!==0)out(k).classList.add(profit<0?'is-loss':'is-gain');});
      note.textContent=1-rate<=0?'费用比例合计达到或超过 100%，无法按该模型求保本价。':1-rate-target<=0?'目标利润率与费用比例之和达到或超过 100%，无法反推目标售价。':profit<0?'当前售价下预计亏损。':'按所填费用与预计销量测算。';
    }
    form.addEventListener('input',update);form.addEventListener('change',update);
    form.addEventListener('submit',e=>e.preventDefault());form.addEventListener('reset',()=>setTimeout(update,0));
    area.querySelector('[data-detail-example]').addEventListener('click',()=>{
      const example={price:150,purchase:60,shipping:10,fulfill:8,adCost:5,other:2,platform:12,payment:2,adRate:3,quantity:100,target:20};
      Object.entries(example).forEach(([k,v])=>form.elements[k].value=v);update();
    });
    update();
  }

  let routeRequest=0, routeStatus=null, routeController=null;
  function statusMessage(message,retry){
    routeStatus?.remove();routeStatus=null;
    if(!message)return;
    const box=document.createElement('div');box.setAttribute('role','status');
    box.style.cssText='position:fixed;top:12px;right:12px;z-index:10000;background:#fff8fc;color:#483047;border:1px solid #dec8d8;border-radius:10px;padding:10px 14px;box-shadow:0 4px 18px #30203722;font-size:14px';
    box.append(document.createTextNode(message));
    if(retry){const b=document.createElement('button');b.type='button';b.textContent='重试';b.style.marginLeft='10px';b.onclick=renderRoute;box.append(b);}
    document.body.append(box);routeStatus=box;
  }
  async function renderRoute(){
    const request=++routeRequest,path=currentPath(),type=routes[path].type;
    routeController?.abort();routeController=new AbortController();
    const signal=routeController.signal;
    const assets=window.WorkbenchAssets;
    if(!assets){renderLoadedRoute();window.dispatchEvent(new Event('workbench:route-ready'));return;}
    try{
      if(!assets.ready(type))statusMessage('正在加载工具…');
      await assets.ensure(type,signal);
      if(request!==routeRequest||path!==currentPath())return;
      statusMessage();renderLoadedRoute();
      window.dispatchEvent(new Event('workbench:route-ready'));
    }catch(error){
      if(signal.aborted)return;
      if(request===routeRequest)statusMessage('工具加载失败，请检查网络。',true);
      console.error(error);
    }
  }
  function renderLoadedRoute() {
    if(disposePdfEditor){disposePdfEditor();disposePdfEditor=null;}
    const path = currentPath();
    const route = routes[path];
    document.querySelector('#routeTitle').textContent = route.topbar || route.title;
    document.querySelector('#routeContext').textContent = route.category || route.context || '原子果 · 跨境电商工作台';
    document.title = path === '/' ? '原子果 · 跨境电商工作台' : `${route.title} · 原子果 · 跨境电商工作台`;
    document.querySelectorAll('[data-route]').forEach(link => link.classList.toggle('active', link.dataset.route === path));
    profitHost.hidden = route.type !== 'profit';
    if (window.InventoryModule) window.InventoryModule.unmount();
    if (window.ProfitabilityModule) window.ProfitabilityModule.unmount();
    view.querySelectorAll('.route-page:not(#profitModule)').forEach(node => node.remove());
    if (route.type === 'dashboard') {
      view.insertAdjacentHTML('afterbegin', dashboardMarkup());
      if (window.DashboardIntelligence) window.DashboardIntelligence.mount(view.querySelector('#dashboardIntelligence'));
    }
    else if (route.type === 'inventory') {
      const inventoryHost = document.createElement('div');
      inventoryHost.id = 'inventoryModule';
      inventoryHost.className = 'route-page';
      view.prepend(inventoryHost);
      window.InventoryModule.mount(inventoryHost);
    }
    else if (route.type === 'promotion') {
      const host=document.createElement('section');host.className='route-page';view.prepend(host);window.PromotionUI.mount(host);
    }
    else if (route.type === 'roi') {
      const host=document.createElement('div');host.className='route-page';view.prepend(host);
      mountRoiCalculator(host);
    }
    else if (route.type === 'ad-reports') {
      const host=document.createElement('section');host.className='route-page';view.prepend(host);window.AdReportUI.mount(host);
    }
    else if (route.type === 'profitability') {
      const profitabilityHost = document.createElement('div');
      profitabilityHost.id = 'profitabilityModule';
      profitabilityHost.className = 'route-page';
      view.prepend(profitabilityHost);
      window.ProfitabilityModule.mount(profitabilityHost);
    }
    else if (route.type === 'watermark') {
      const host=document.createElement('section');host.className='route-page';view.prepend(host);
      disposePdfEditor=window.PdfWatermarkUI.mount(host);
    }
    else if (route.type === 'pdf-editor') {
      const host=document.createElement('div');host.className='route-page';view.prepend(host);
      disposePdfEditor=window.PdfEditor.mount(host);
    }
    else if (route.type === 'shipping') {
      const host=document.createElement('section');host.className='route-page';view.prepend(host);window.ShippingUI.mount(host);
    }
    else if (route.type === 'box-label') {
      const host=document.createElement('section');host.className='route-page box-label-page';
      host.innerHTML='<div class="box-label-head"><div><span class="box-label-kicker">运营管理 / AMAZON BOX LABELS</span><h1>Amazon 箱唛归集</h1><p>按 SKU 归集发货箱唛，支持本地 PDF 处理。</p></div><a href="./box-label-app/index.html?v=4" target="_blank" rel="noopener">独立窗口打开 ↗</a></div><iframe title="Amazon 箱唛归集工具" src="./box-label-app/index.html?v=4" sandbox="allow-scripts allow-same-origin allow-downloads allow-popups"></iframe>';
      view.prepend(host);
    }
    else if (route.type === 'labels') {
      const host=document.createElement('div');host.className='route-page';view.prepend(host);
      window.LabelTool.mount(host);
    }
    else if (route.type === 'seller-tools') {
      const toolsHost = document.createElement('div');
      toolsHost.className = 'route-page';
      view.prepend(toolsHost);
      window.SellerToolsUI.mount(toolsHost, route.tool);
    }
    else if (route.type === 'ai-directory') {
      const host=document.createElement('section');host.className='route-page';view.prepend(host);window.AiDirectoryUI.mount(host);
    }
    else if (route.type === 'product-images') {
      const host=document.createElement('section');host.className='route-page';view.prepend(host);window.ProductImagesUI.mount(host);
    }
    else if (route.type === 'material') {
      const host=document.createElement('section');host.className='route-page';view.prepend(host);window.MaterialExtractUI.mount(host);
    }
    else if (route.type === 'ai-image') {
      const host=document.createElement('section');host.className='route-page ai-image-page';view.prepend(host);
      host.innerHTML='<header class="ai-image-heading"><span>图片与创作 · AI</span><h1>AI 商品图生成</h1><p>选择供应商，描述商品画面，生成商品场景图。</p></header>';
      window.AiImagePilot.attach(host);
    }
    else if (route.type === 'photo-editor') {
      const host=document.createElement('section');host.className='route-page';view.prepend(host);
      window.PhotoEditor.mount(host);
    }
    else if (route.type === 'life-guide') {
      const host=document.createElement('section');host.className='route-page life-guide-page';
      host.innerHTML=`<header class="life-guide-header"><div><span>生活指南 / LIFE GUIDE</span><h1>高性价比人生指南</h1><p>按时间、金钱、精力和证据等级查找生活建议。</p></div>
        <a href="https://eternity4719.github.io/HowToLiveBetter/" target="_blank" rel="noopener noreferrer">独立打开指南 ↗</a></header>
        <div class="life-guide-notice">指南由刘宇航创作，内容按 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> 发布。以下为原站页面，健康、法律及财务建议请结合实际情况核实。加载失败时可独立打开。</div>
        <iframe class="life-guide-frame" title="高性价比人生指南原站" src="https://eternity4719.github.io/HowToLiveBetter/" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"></iframe>`;
      view.prepend(host);
    }
    else if (route.type === 'resources') {
      const resourceHost = document.createElement('div');
      resourceHost.className = 'route-page';
      view.prepend(resourceHost);
      window.CrossBorderResourcesUI.mount(resourceHost);
    }
    else if (route.type === 'experience') {
      const host=document.createElement('div');host.className='route-page';view.prepend(host);
      window.OperationsExperience.mount(host);
    }
    else if (route.type === 'training') {
      const trainingHost = document.createElement('div');
      trainingHost.className = 'route-page';
      view.prepend(trainingHost);
      window.KnowledgeReader.mount(trainingHost);
    }
    else if (route.type === 'fba-flow') {
      const flowHost = document.createElement('div');
      flowHost.className = 'route-page';
      view.prepend(flowHost);
      window.FbaFlow.mount(flowHost);
    }
    else if (route.type === 'knowledge') {
      const knowledgeHost = document.createElement('div');
      knowledgeHost.id = 'knowledgeModule';
      knowledgeHost.className = 'route-page';
      view.prepend(knowledgeHost);
      const libraryHost = document.createElement('div');
      knowledgeHost.append(libraryHost);
      if (window.OperationsLibraryUI) window.OperationsLibraryUI.mount(libraryHost);
    }
    else if (route.type !== 'profit') view.insertAdjacentHTML('afterbegin', placeholderMarkup(route));
    closeMenu();
    window.scrollTo(0, 0);
  }

  const desktopNav=()=>window.matchMedia('(min-width: 1101px)').matches;
  const navPaths={
    '/':'M3 10 12 3l9 7v10h-6v-6H9v6H3z',
    '/research/batch':'M3 4h8v7H3zM14 4h7v7h-7zM3 14h8v7H3zM14 14h7v7h-7z',
    '/research/market':'M3 20h18M5 17l5-7 4 3 6-9M16 4h4v4',
    '/products':'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5',
    '/products/competitors':'M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM15 15l6 6',
    '/products/voc':'M3 5h18v12H9l-5 4v-4H3zM7 9h10M7 13h6',
    '/products/lifecycle':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l4 3',
    '/profit':'M4 20h16M8 5l4 7 4-7M7 13h10M7 16h10M12 12v7',
    '/promotion':'M4 6h16v12H4zM8 10h8M8 14h4',
    '/roi':'M5 19L19 5M7 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM17 13a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    '/ad-reports':'M4 20h16M7 16v-5m5 5V6m5 10V9',
    '/profitability':'M3 20h18M5 16l5-5 4 3 6-9M16 5h4v4',
    '/tools/watermark':'M5 3h10l4 4v14H5zM8 15l3-3 3 3 3-4',
    '/tools/pdf':'M5 3h10l4 4v14H5zM14 3v5h5M8 13h8M8 17h6',
    '/shipping':'M3 6h12v11H3zM15 10h4l3 4v3h-7M7 17a2 2 0 1 0 4 0M17 17a2 2 0 1 0 4 0',
    '/tools/box-label':'M3 5h18v5H3zM5 10v10h14V10M9 14h6',
    '/tools/labels':'M3 7l9-4 9 4v10l-9 4-9-4zM7 9v6m3-7v8m4-8v8m3-7v6',
    '/tools':'M14 5a5 5 0 0 0-6 7l-5 6 3 3 6-6a5 5 0 0 0 7-6l-4 3-3-3z',
    '/inventory':'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9',
    '/ai-directory':'M12 2 3 7v10l9 5 9-5V7zM8 12h8M12 8v8',
    '/product-images':'M3 4h18v16H3zM5 17l5-5 4 4 3-4 4 5M15 8h2',
    '/material':'M4 4h16v12H4zM8 20h8M12 16v4M8 10l3 3 5-6',
    '/ai-image':'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
    '/photo-editor':'M3 5h18v14H3zM5 16l5-5 4 4 3-3 4 4M15 8h2',
    '/life-guide':'M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3zM12 7v14',
    '/resources':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c-6 5-6 13 0 18 6-5 6-13 0-18',
    '/knowledge':'M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3zM12 7v14',
    '/knowledge/experience':'M3 5h18v12H9l-5 4v-4H3zM7 9h10M7 13h6',
    '/knowledge/training':'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5',
    '/knowledge/fba-flow':'M4 6h12l-3-3m3 3-3 3M20 18H8l3-3m-3 3 3 3',
    '/decision':'M12 3l9 9-9 9-9-9zM9 12l2 2 4-5',
    '/data/import':'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4'
  };
  document.querySelectorAll('.workbench-nav a').forEach(a=>{
    const copy=a.cloneNode(true);copy.querySelectorAll('em,small,b,.available-dot').forEach(n=>n.remove());
    const label=copy.textContent.trim();a.dataset.toolName=label;a.title=label;a.setAttribute('aria-label',label);
    for(const node of [...a.childNodes]){
      if(node.nodeType===Node.TEXT_NODE&&node.textContent.trim()){
        const name=document.createElement('span');name.className='nav-name';name.textContent=node.textContent.trim();node.replaceWith(name);
      }
    }
    const name=a.querySelector('span:not(.available-dot)');if(name)name.classList.add('nav-name');
    const symbol=document.createElement('span');symbol.className='nav-symbol';symbol.setAttribute('aria-hidden','true');
    symbol.innerHTML='<svg viewBox="0 0 24 24"><path d="'+(navPaths[a.dataset.route]||navPaths['/'])+'"/></svg>';
    a.prepend(symbol);
  });
  document.querySelectorAll('.nav-group').forEach((group,index)=>{
    const heading=group.querySelector('p');if(!heading)return;
    const button=document.createElement('button');button.type='button';button.className='nav-group-toggle';button.textContent=heading.textContent;
    const links=Array.from(group.querySelectorAll('a'));const key='workbench-group-v3-'+heading.textContent.trim();
    function setOpen(open){button.setAttribute('aria-expanded',String(open));links.forEach(a=>a.hidden=!open);}
    let open=group.dataset.planned!=='true';try{const saved=localStorage.getItem(key);if(saved)open=saved==='open';}catch(_){}
    if(links.some(a=>a.dataset.route===currentPath()))open=true;
    setOpen(open);button.onclick=()=>{const next=button.getAttribute('aria-expanded')!=='true';setOpen(next);try{localStorage.setItem(key,next?'open':'closed');}catch(_){}};
    heading.replaceWith(button);
    group.addEventListener('click',e=>{if(e.target.closest('a'))setOpen(true);});
    window.addEventListener('hashchange',()=>{if(links.some(a=>a.dataset.route===currentPath()))setOpen(true);});
  });
  function syncDesktopMenu(){
    if(desktopNav()){
      const collapsed=document.body.classList.contains('sidebar-collapsed');
      menuButton.setAttribute('aria-expanded',String(!collapsed));
      menuButton.setAttribute('aria-label',collapsed?'展开导航':'收起导航');
      menuButton.title=collapsed?'展开导航':'收起导航';
    }else{menuButton.setAttribute('aria-label','打开导航');menuButton.title='导航';menuButton.setAttribute('aria-expanded',String(document.body.classList.contains('sidebar-open')));}
  }
  document.body.classList.add('sidebar-collapsed');
  syncDesktopMenu();window.addEventListener('resize',syncDesktopMenu);
  menuButton.addEventListener('click', () => {
    if(desktopNav()){
      const collapsed=document.body.classList.toggle('sidebar-collapsed');
      syncDesktopMenu();
    }else{
      const open=document.body.classList.toggle('sidebar-open');
      menuButton.setAttribute('aria-expanded',String(open));
    }
  });
  document.querySelector('#sidebarOverlay').addEventListener('click', closeMenu);
  sidebar.querySelector('.mobile-nav-close').addEventListener('click',()=>{closeMenu();menuButton.focus();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('sidebar-open')){closeMenu();menuButton.focus();}});
  window.addEventListener('resize',()=>{if(desktopNav())closeMenu();});
  // Warm only links the user deliberately points at or focuses.
  let warmTimer, warmPath='';
  function cancelWarm(){clearTimeout(warmTimer);warmPath='';}
  function intentLink(event){
    const link=event.target.closest?.('a[href^="#/"]');if(!link)return;
    const path=link.getAttribute('href').slice(1).split('?')[0];
    if(!routes[path]||path===currentPath()||path===warmPath)return;
    cancelWarm();warmPath=path;
    warmTimer=setTimeout(()=>window.WorkbenchAssets?.warm(routes[path].type),250);
  }
  document.addEventListener('pointerover',intentLink,{passive:true});
  document.addEventListener('focusin',intentLink);
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget?.closest?.('a[href^="#/"]'))cancelWarm();},{passive:true});
  document.addEventListener('focusout',cancelWarm);
  window.addEventListener('hashchange', renderRoute);
  if (!location.hash) history.replaceState(null, '', '#/');
  renderRoute();
})();





