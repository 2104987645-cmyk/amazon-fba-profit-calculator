(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.AmazonTraining=api;
})(globalThis,function(){
  return (function trainingFactory(lessons){
  'use strict';
  const categories=[...new Set(lessons.map(x=>x.category))];
  function search(query='',category=''){
    const q=query.trim().toLowerCase();
    return lessons.filter(x=>(!category||x.category===category)&&(!q||[x.title,x.category,x.intro,...x.steps,x.example,x.caution].join(' ').toLowerCase().includes(q)));
  }
  function mount(host){
    const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
    const a=(label,url,external=false)=>{const n=el('a','training-link',label);n.href=url;if(external){n.target='_blank';n.rel='noopener noreferrer';}return n;};
    const page=el('section','training-page');
    const crumbs=el('nav','training-crumbs');crumbs.setAttribute('aria-label','当前位置');
    crumbs.append(a('运营资料中心','#/knowledge'),el('span','','/'),el('strong','','高阶运营训练营'));
    const hero=el('header','training-hero');
    hero.append(el('p','training-kicker','AMAZON OPERATIONS TRAINING'),el('h1','','Amazon 高阶运营训练营'),
      el('p','','按问题学习搜索、Listing、广告与售后。每节包含操作步骤、示例和合规提醒。'));
    const searchBox=el('input','training-search');searchBox.type='search';searchBox.placeholder='搜索 ACOS、竞品、售后等';searchBox.setAttribute('aria-label','搜索训练课程');
    hero.append(searchBox);
    const tabs=el('nav','training-tabs');tabs.setAttribute('aria-label','课程分类');
    const count=el('p','training-count');count.setAttribute('aria-live','polite');
    const grid=el('div','training-grid');
    const note=el('p','training-note','根据提供的训练笔记主题整理，内容为重新编写的实操指南。规则以对应站点的 Amazon 当前说明为准。');
    let category='',checked={};
    try{const value=JSON.parse(localStorage.getItem('seller-training-progress-v1')||'{}');if(value&&typeof value==='object'&&!Array.isArray(value))checked=value;}catch(_){}
    const buttons=[];
    for(const cat of ['',...categories]){
      const b=el('button','training-tab',cat||'全部课程');b.type='button';
      b.addEventListener('click',()=>{category=cat;render();});tabs.append(b);buttons.push([cat,b]);
    }
    function save(){try{localStorage.setItem('seller-training-progress-v1',JSON.stringify(checked));}catch(_){}}
    function render(){
      buttons.forEach(([cat,b])=>b.setAttribute('aria-pressed',String(cat===category)));
      const results=search(searchBox.value,category);
      count.textContent='共 '+results.length+' 节课程';
      grid.replaceChildren();
      for(const lesson of results){
        const card=el('article','training-card');
        const details=el('details','training-details');
        const summary=el('summary','training-summary');
        const title=el('div','training-heading');
        title.append(el('span','training-tag',lesson.category),el('h2','',lesson.title));
        const progress=el('span','training-progress');
        const inputs=[];
        function update(){progress.textContent=lesson.steps.filter((_,i)=>checked[lesson.id+'-'+i]===true).length+'/'+lesson.steps.length+' 步';}
        update();summary.append(title,progress);details.append(summary);
        const body=el('div','training-body');body.append(el('p','',lesson.intro),el('h3','','操作步骤'));
        lesson.steps.forEach((step,i)=>{
          const label=el('label','training-step'),input=el('input');input.type='checkbox';
          const key=lesson.id+'-'+i;input.checked=checked[key]===true;
          input.addEventListener('change',()=>{checked[key]=input.checked;save();update();});
          inputs.push(input);label.append(input,el('span','',step));body.append(label);
        });
        body.append(el('h3','','应用示例'),el('p','training-example',lesson.example),el('h3','','注意事项'),el('p','training-caution',lesson.caution));
        const links=el('div','training-links');links.append(a(lesson.toolLabel+' →',lesson.tool),a('官方参考 ↗',lesson.url,true));
        body.append(links);details.append(body);card.append(details);grid.append(card);
      }
      if(!results.length)grid.append(el('p','training-note','没有找到匹配课程，请换一个关键词或分类。'));
    }
    searchBox.addEventListener('input',render);
    page.append(crumbs,hero,tabs,count,grid,note);host.replaceChildren(page);render();
  }
  return {lessons,categories,search,mount};
})([
  {
    "id": "search",
    "category": "搜索与诊断",
    "title": "搜索曝光与关键词诊断",
    "intro": "把搜索不到、有人点击但不下单分开排查，避免猜测算法权重。",
    "steps": [
      "检查商品是否可售、是否受限，核对类目与关键属性。",
      "整理买家使用的搜索词，将相关词自然放入适当字段，检查内容是否符合类目要求。",
      "结合可获得的搜索或广告报表，比较曝光、点击和订单；记录修改前后的时间范围。"
    ],
    "example": "某收纳盒有广告曝光但点击少，先核对主图和搜索词是否匹配，再测试单项修改。",
    "caution": "搜索结果会因站点和买家场景变化。算法细节与固定权重无法从笔记确认。",
    "tool": "#/knowledge/fba-flow",
    "toolLabel": "查看 FBA 流程",
    "url": "https://sell.amazon.com/blog/amazon-seo"
  },
  {
    "id": "browse",
    "category": "Listing 优化",
    "title": "类目与竞品页面研究",
    "intro": "从前台筛选、类目和竞品页面收集可核对的商品信息。",
    "steps": [
      "用核心词搜索，记录站点、日期、筛选条件和相关商品。",
      "对比类目、规格、价格、图片和评论主题，区分直接竞品与替代品。",
      "核对自身商品实际属性与类目要求，必要时通过卖家后台的正式流程申请更正。"
    ],
    "example": "研究露营灯时，将充电方式和使用场景相同的商品单独比较。",
    "caution": "搜索结果数量不是市场规模；不能通过不实关键词或错误变体争取类目曝光。",
    "tool": "#/profit",
    "toolLabel": "测算产品利润",
    "url": "https://sell.amazon.com/sell"
  },
  {
    "id": "listing",
    "category": "Listing 优化",
    "title": "Listing 转化诊断与素材准备",
    "intro": "把页面信息按买家决策顺序整理，建立修改记录。",
    "steps": [
      "收集产品规格、实拍图、使用说明和售后问题，验证每项卖点。",
      "检查标题、要点、图片和描述是否回答尺寸、用途、兼容性等问题。",
      "有品牌资格时评估 A+ 和品牌旗舰店，修改后记录流量与转化变化。"
    ],
    "example": "工具盒退货集中在尺寸不符，可补充带标尺的图片并观察后续退货原因。",
    "caution": "避免无依据的性能承诺、盗用图片和堆砌关键词。",
    "tool": "#/knowledge/fba-flow",
    "toolLabel": "查看上架流程",
    "url": "https://sell.amazon.com/sell"
  },
  {
    "id": "research",
    "category": "产品研究",
    "title": "竞品拆解与新品机会验证",
    "intro": "用需求、竞争、成本和供应链共同检验产品机会。",
    "steps": [
      "选择同一站点和用途的竞品样本，记录价格、评论主题、规格及采样日期。",
      "比较成熟商品与新品，识别重复痛点并核实供应商能否改进。",
      "估算采购、物流、平台费和广告成本，设置保守销量情景与停止投入条件。"
    ],
    "example": "若多款收纳盒评论提到卡扣易断，可先做样品耐用测试，再重新核算加固成本。",
    "caution": "BSR 是相对排名，无法直接证明销量或未来增长。",
    "tool": "#/profit",
    "toolLabel": "打开利润模拟器",
    "url": "https://sell.amazon.com/tools/product-opportunity-explorer"
  },
  {
    "id": "ad-goals",
    "category": "广告运营",
    "title": "广告目标与利润边界",
    "intro": "在测试前明确目标、预算和可接受的获客成本。",
    "steps": [
      "区分新品获取数据、利润控制和品牌曝光等目标。",
      "计算广告前单件贡献利润，并统一售价与费用口径。",
      "用广告前贡献利润除以售价估算简化盈亏平衡 ACOS，设定预算和复查日期。"
    ],
    "example": "售价 40、广告前贡献利润 12，简化平衡 ACOS 为 30%。若希望保留 4 的单件利润，可用于广告的空间约为 8。",
    "caution": "该估算假定归因销售与单件费用口径一致，退货、税费和多件订单可能改变结果。",
    "tool": "#/profitability",
    "toolLabel": "打开广告与利润分析",
    "url": "https://advertising.amazon.com/library/guides/advertising-budget"
  },
  {
    "id": "targeting",
    "category": "广告运营",
    "title": "自动、关键词与商品投放",
    "intro": "用可比较的测试结构收集搜索词和 ASIN 数据。",
    "steps": [
      "按目标划分广告活动，给自动投放、手动关键词和商品投放设置可追踪的预算。",
      "按需求选择广泛、词组或精准匹配，定期下载搜索词与投放报告。",
      "对相关且已有足够表现数据的词或商品单独测试；对明显不相关的流量考虑否定投放。"
    ],
    "example": "自动广告发现一个相关长尾词产生订单，可单独建精准投放并比较花费和转化。",
    "caution": "调整前考虑归因延迟和样本量。广告投放不保证自然排名提升。",
    "tool": "#/profitability",
    "toolLabel": "查看广告利润",
    "url": "https://advertising.amazon.com/library/guides/targeting-with-sponsored-products"
  },
  {
    "id": "reports",
    "category": "广告运营",
    "title": "广告报表与竞价调整",
    "intro": "从展示、点击、转化和花费定位问题，逐项调整。",
    "steps": [
      "按统一周期计算 CTR、CPC、CVR 和 ACOS，区分广告归因销售与总销售。",
      "展示少时检查投放资格和相关性，点击多订单少时检查搜索词、价格与详情页。",
      "结合目标利润和数据量调整竞价、预算或否定词，记录改动并在下一周期复查。"
    ],
    "example": "100 次点击花费 50，获得 5 单，平均 CPC 为 0.5，按订单计转化率为 5%。",
    "caution": "少量点击不能证明产品失败。不同广告类型和归因窗口的数据可能不可直接比较。",
    "tool": "#/profitability",
    "toolLabel": "打开广告与利润分析",
    "url": "https://advertising.amazon.com/library/guides/sponsored-products-best-practices"
  },
  {
    "id": "service",
    "category": "售后合规",
    "title": "售后处理与评论合规",
    "intro": "用售后问题改进产品，并遵守买家沟通与评论规则。",
    "steps": [
      "按问题类型记录订单、商品批次和解决状态，避免保存无关个人资料。",
      "通过平台允许的渠道处理必要的售后沟通，使用中性、清晰的回复。",
      "汇总质量和描述问题，反馈给产品与 Listing 负责人；如需请求评论，核对当前政策并使用合规方式。"
    ],
    "example": "重复出现配件缺失时，检查装箱批次并更新包装检验清单。",
    "caution": "禁止用退款、赠品等换取好评，禁止只向满意买家索评或要求修改差评。",
    "tool": "#/knowledge/fba-flow",
    "toolLabel": "查看退货复盘流程",
    "url": "https://sellercentral.amazon.com/help/hub/reference/external/G201972160"
  },
  {
    "id": "product",
    "category": "产品研究",
    "title": "差异化设计与开发决策",
    "intro": "把买家痛点转成可测试的产品改进方案。",
    "steps": [
      "按价格、材质、功能、尺寸和使用场景比较现有产品。",
      "将候选改进写成具体假设，评估采购成本、知识产权和合规风险。",
      "用样品、报价和利润情景验证，设定继续开发或停止的条件。"
    ],
    "example": "为常见的携带不便设计可折叠结构，先验证耐用性与包装尺寸变化带来的费用。",
    "caution": "差异化不等于需求已被证实，需通过样品和市场证据持续验证。",
    "tool": "#/profit",
    "toolLabel": "测算开发利润",
    "url": "https://sell.amazon.com/tools/product-opportunity-explorer"
  }
]);
});
