(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.FbaFlow=api;
})(globalThis,function(){
  'use strict';
  const stages=[
  [
    "准备与选品",
    "确认商品是否适合进入 FBA，先算清成本。",
    [
      "核对目标站点和商品销售、FBA 限制。",
      "记录采购价、包装尺寸重量与头程报价。",
      "估算佣金、配送、仓储和广告成本，检查利润空间。"
    ],
    "#/profit",
    "打开利润模拟器",
    "https://sell.amazon.com/fulfillment-by-amazon"
  ],
  [
    "创建商品",
    "确保商品信息与实物一致。",
    [
      "检查是否已有匹配的商品详情页。",
      "核对类目、商品标识、品牌、规格和图片。",
      "发布后检查页面状态与可售条件。"
    ],
    "queries",
    "浏览站内教程",
    "https://sell.amazon.com/sell"
  ],
  [
    "入仓前准备",
    "按商品和站点要求完成包装与标签。",
    [
      "核查商品是否涉及危险品、有效期或特殊包装要求。",
      "确认单件包装、商品标签与箱内数量。",
      "记录装箱明细、箱规和毛重。"
    ],
    "none",
    "",
    "https://sell.amazon.com/fulfillment-by-amazon"
  ],
  [
    "创建货件",
    "在卖家平台规划发往运营中心的货件。",
    [
      "打开 Send to Amazon，选择 SKU 和发货数量。",
      "按后台提示填写装箱信息与发货地址。",
      "确认配送安排、运输方式和标签，保存货件编号。"
    ],
    "none",
    "",
    "https://sell.amazon.com/blog/send-to-amazon-shipment-creation"
  ],
  [
    "运输与接收",
    "跟踪货件状态，保留物流和接收凭证。",
    [
      "按要求贴箱标，交给承运商并记录运单。",
      "核对发运与签收状态。",
      "检查接收数量和可售库存，异常时按后台指引处理。"
    ],
    "#/inventory",
    "打开库存分析",
    "https://sell.amazon.com/fulfillment-by-amazon"
  ],
  [
    "开售与广告",
    "确认商品可售后再观察流量和转化。",
    [
      "检查价格、页面展示与可售库存。",
      "设定广告测试预算，记录点击和订单。",
      "结合利润与广告数据调整投放。"
    ],
    "#/profitability",
    "打开广告与利润分析",
    "https://advertising.amazon.com/library/guides/sponsored-products-best-practices"
  ],
  [
    "补货与费用",
    "持续观察库存覆盖和实际费用。",
    [
      "记录销量、在途库存和预计可售日期。",
      "结合采购运输周期估算补货时间。",
      "核对结算中的配送、仓储等费用。"
    ],
    "#/tools/restock",
    "打开补货模拟",
    "https://sell.amazon.com/learn/inventory-management"
  ],
  [
    "退货与复盘",
    "根据退货、库存和利润调整下一轮计划。",
    [
      "按 SKU 汇总退货原因和不可售数量。",
      "检查商品描述、包装和质量问题。",
      "评估补货、整改或移除库存的方案。"
    ],
    "#/profit",
    "复核利润",
    "https://sell.amazon.com/blog/fba-fees-guide"
  ]
];
  const guides=[
  {
    "title": "账户与数据选品",
    "items": [
      [
        "开店准备",
        "按站点核对主体、身份、收款和付款资料，确保信息与证明文件一致。记录类目审批、品牌和产品合规要求。不要购买所谓防关联服务或规避平台审核。"
      ],
      [
        "筛选候选",
        "在目标站点记录同类商品价格、评分、评论数量、规格和近期需求信号。抽样比较不同价位，避免用单个热销榜排名推断销量。"
      ],
      [
        "验证货源",
        "向供应商索取样品、报价、起订量、交期和包装数据。将采购、头程、佣金、配送及预计广告费填入利润模拟器，分别测算保守与正常情景。"
      ]
    ]
  },
  {
    "title": "Listing 准备与上架",
    "items": [
      [
        "核对商品身份",
        "先查是否已有完全匹配的 ASIN。核对品牌、型号、规格与变体关系，避免把不同商品合并。"
      ],
      [
        "组织页面",
        "从买家用途整理标题、要点和图片清单。展示尺寸、配件与使用场景，核对类目对图片和属性的要求。"
      ],
      [
        "上架复查",
        "检查前台展示、价格、库存和页面是否可售。记录修改日期，后续结合流量与转化判断效果。"
      ]
    ]
  },
  {
    "title": "备货与包装",
    "items": [
      [
        "首批数量",
        "把需求假设、交期、可承受库存资金和测试周期写下来。需求尚未验证时，控制首批投入并预留补货时间。"
      ],
      [
        "包装实测",
        "测量最终销售包装的长宽高和重量，区分单件与外箱数据。检查液体、电池、易碎品及有效期的特殊要求。"
      ],
      [
        "标签检查",
        "按站点和商品要求确认商品条码、箱标及包装责任。随机抽箱核对 SKU、数量和标签一致。"
      ]
    ]
  },
  {
    "title": "创建与核对货件",
    "items": [
      [
        "准备装箱表",
        "按箱记录 SKU、数量、箱规和毛重，合计数量应与发货计划一致。"
      ],
      [
        "比较运输",
        "核对发货地址、可选运输方式、预计到仓时间及相关费用。以卖家后台实际提供的方案为准。"
      ],
      [
        "保留凭证",
        "下载或保存箱标、货件编号、装箱单与承运信息。交运前复核标签贴在正确箱体上。"
      ]
    ]
  },
  {
    "title": "物流与接收异常",
    "items": [
      [
        "跟踪节点",
        "记录交运、签收、接收和可售时间。承运商签收后仍需关注卖家后台的接收进度。"
      ],
      [
        "核对差异",
        "按 SKU 比较计划量与接收量。出现差异时整理装箱单、物流签收和货件编号，按后台允许的时间和流程核查。"
      ],
      [
        "检查可售",
        "查看是否有预留、不可售或受限库存。逐项排查原因，记录处理结果。"
      ]
    ]
  },
  {
    "title": "广告测款与优化",
    "items": [
      [
        "分开测试",
        "在预算内分别观察自动投放、关键词和商品投放。关键词可按广泛、词组、精准分组，方便比较搜索词与花费。"
      ],
      [
        "计算边界",
        "ACOS＝广告花费÷广告归因销售额。广告前单件贡献利润÷售价可作为简化的盈亏平衡 ACOS；需统一费用口径。例售价 30、广告前贡献利润 9，简化平衡点为 30%。"
      ],
      [
        "调整投放",
        "查看搜索词和投放报告，将有足够数据且表现良好的词或 ASIN 单独测试。对不相关流量考虑否定投放；点击少或归因尚未完成时避免过早下结论。"
      ],
      [
        "检查促销",
        "评估优惠券、折扣、Deal 或 Vine 的适用条件和费用。先测算折后利润，遵守评论政策，不以利益换取好评。"
      ]
    ]
  },
  {
    "title": "补货与费用核算",
    "items": [
      [
        "估算覆盖",
        "可售天数可用可售库存÷日均销量粗估。销量波动大时分别测算高低需求情景，检查在途预计可售日期。"
      ],
      [
        "计算补货",
        "参考补货点＝日均销量×总补货天数＋安全库存。例日销 5、补货 30 天、安全库存 30，补货点约 180 件。实际数量还需考虑在途、采购起订量与资金。"
      ],
      [
        "核对账单",
        "将结算报告中的配送、仓储、广告及退货相关费用与估算对比。按站点、币种和时间段记录差异。"
      ]
    ]
  },
  {
    "title": "退货、促销与复盘",
    "items": [
      [
        "分类退货",
        "按 SKU 统计退货原因，区分质量、描述偏差、运输损坏和其他原因。对照批次与供应商记录。"
      ],
      [
        "处理库存",
        "核查不可售库存状态及后台可用的移除、弃置等选项，比较费用和可回收价值。"
      ],
      [
        "形成复盘",
        "汇总销售额、广告花费、退款和费用。记录本轮假设、改动、结果与下一次验证计划。"
      ]
    ]
  }
];
  const total=stages.reduce((n,s)=>n+s[2].length,0);
  function validState(value){
    return Array.isArray(value)?[...new Set(value.filter(id=>typeof id==='string'&&stages.some((s,i)=>s[2].some((_,j)=>id===i+'-'+j))))]:[];
  }
  function mount(host){
    const key='seller-fba-flow-checklist-v1';
    let checked=[];
    try{checked=validState(JSON.parse(localStorage.getItem(key)||'[]'));}catch(_){}
    function save(){try{localStorage.setItem(key,JSON.stringify(checked));}catch(_){}}
    function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
    function link(label,url,external=false){const a=el('a','fba-flow-link',label);a.href=url;if(external){a.target='_blank';a.rel='noopener noreferrer';}return a;}
    const page=el('section','fba-flow');
    const crumbs=el('nav','fba-flow-breadcrumb');crumbs.setAttribute('aria-label','当前位置');
    crumbs.append(link('工作台','#/'),el('span','','/'),link('运营资料中心','#/knowledge'),el('span','','/'),el('strong','','FBA 运营流程'));
    const hero=el('header','fba-flow-hero');
    hero.append(el('p','fba-flow-kicker','FBA OPERATIONS'),el('h1','','FBA 运营流程导航'),el('p','','按阶段展开任务，勾选已完成事项。进度保存在当前浏览器。'));
    const bar=el('div','fba-flow-progress');
    const progressText=el('strong');progressText.setAttribute('aria-live','polite');
    const meter=el('progress');meter.max=total;meter.setAttribute('aria-label','流程完成进度');
    const reset=el('button','fba-flow-reset','重置勾选');reset.type='button';
    bar.append(progressText,meter,reset);
    const jump=el('nav','fba-flow-jump');jump.setAttribute('aria-label','快速跳转到流程阶段');
    jump.append(el('span','','快速定位'));
    const list=el('div','fba-flow-stages');
    const stageNodes=[];
    function update(){
      progressText.textContent='已完成 '+checked.length+' / '+total+' 项';
      meter.value=checked.length;reset.disabled=!checked.length;
      stageNodes.forEach((n,i)=>{
        const count=stages[i][2].filter((_,j)=>checked.includes(i+'-'+j)).length;
        n.status.textContent=count===stages[i][2].length?'已完成':count+' / '+stages[i][2].length;
        n.details.classList.toggle('is-complete',count===stages[i][2].length);
        n.inputs.forEach((input,j)=>{input.checked=checked.includes(i+'-'+j);});
      });
    }
    stages.forEach(([title,summary,tasks,tool,toolLabel,reference],i)=>{
      const details=el('details','fba-flow-stage');if(i===0)details.open=true;
      const head=el('summary','fba-flow-stage-head');
      const number=el('span','fba-flow-number',String(i+1).padStart(2,'0'));
      const heading=el('span','fba-flow-stage-title',title);
      const status=el('span','fba-flow-stage-status');
      head.append(number,heading,status);
      const body=el('div','fba-flow-body');body.append(el('p','',summary));
      const inputs=[];
      tasks.forEach((task,j)=>{
        const label=el('label','fba-flow-task');const input=el('input');input.type='checkbox';
        const id=i+'-'+j;input.addEventListener('change',()=>{
          checked=checked.filter(x=>x!==id);if(input.checked)checked.push(id);save();update();
        });
        inputs.push(input);label.append(input,el('span','',task));body.append(label);
      });
      const guide=el('details','fba-flow-guide');
      guide.append(el('summary','','实操要点 · '+guides[i].title));
      const guideList=el('dl','fba-flow-guide-list');
      guides[i].items.forEach(([label,description])=>{
        guideList.append(el('dt','',label),el('dd','',description));
      });
      guide.append(guideList);body.append(guide);
      const actions=el('div','fba-flow-actions');
      if(tool!=='none')actions.append(link(toolLabel,tool==='queries'?'#/knowledge':tool));
      actions.append(link('官方参考 ↗',reference,true));body.append(actions);
      details.append(head,body);list.append(details);stageNodes.push({details,status,inputs});
      const shortcut=el('button','fba-flow-jump-button',String(i+1).padStart(2,'0')+' '+title);
      shortcut.type='button';
      shortcut.addEventListener('click',()=>{details.open=true;details.scrollIntoView({behavior:'smooth',block:'start'});head.focus({preventScroll:true});});
      jump.append(shortcut);
    });
    reset.addEventListener('click',()=>{if(!checked.length||!confirm('清除当前浏览器的 FBA 流程勾选进度？'))return;checked=[];save();update();});
    const footer=el('div','fba-flow-footer');
    footer.append(link('返回运营资料中心','#/knowledge'),link('参考流程图（长空频道）↗','https://gitmind.cn/app/docs/mnch5jnt',true));
    page.append(crumbs,hero,bar,jump,list,footer);host.replaceChildren(page);update();
  }
  return {stages,guides,total,validState,mount};
});
