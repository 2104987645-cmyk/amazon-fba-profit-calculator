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
    "https://advertising.amazon.com/help/G3XAU5G7C2JTNQTM"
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
      const actions=el('div','fba-flow-actions');
      if(tool!=='none')actions.append(link(toolLabel,tool==='queries'?'#/knowledge':tool));
      actions.append(link('官方参考 ↗',reference,true));body.append(actions);
      details.append(head,body);list.append(details);stageNodes.push({details,status,inputs});
    });
    reset.addEventListener('click',()=>{if(!checked.length||!confirm('清除当前浏览器的 FBA 流程勾选进度？'))return;checked=[];save();update();});
    const footer=el('div','fba-flow-footer');
    footer.append(link('返回运营资料中心','#/knowledge'),link('参考流程图 ↗','https://gitmind.cn/app/docs/mnch5jnt',true));
    page.append(crumbs,hero,bar,list,footer);host.replaceChildren(page);update();
  }
  return {stages,total,validState,mount};
});
