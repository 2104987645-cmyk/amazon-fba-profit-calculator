(function(root){
  'use strict';
  // Editorial questions and independently written practical guidance.
  const entries=[
    ['选品','怎样判断一个细分市场值得继续研究？','先明确自己能接受的售价、资金占用和利润底线，再观察同用途产品的价格分布、品牌集中度与近期新品表现。找不到清晰需求或可验证的改进点时，先暂停打样。','用同一组关键词记录样本、日期和站点；把排除理由写进候选表。'],
    ['选品','头部销量集中，就一定不能进入吗？','集中度是竞争信号，单靠一个比例无法下结论。还要看头部是否属于同一品牌、评价积累、价格竞争，以及新商品能否进入中段。','分别列出头部和中段样本，核对品牌、上架时间和价格。销量估算本身有误差。'],
    ['选品','利润应该按头部售价还是中段售价测算？','同时做保守、基准和乐观三种情景。中段商品可能依靠规格、品牌或配送条件获得溢价，不能直接假定新品也能卖到同价。','填入三个售价并重算利润；再加入广告、退货和仓储成本，检查最差情景是否可承受。'],
    ['选品','如何找到值得打样的差异化方向？','从同用途商品的低星和高星评论中分别整理使用障碍与购买理由。优先选择能通过样品测试、成本可控且用户确实在意的改进。','把问题、证据、拟改方案和验证方法放在同一行，向供应商确认交期。'],
    ['选品','选品阶段需要先建完整关键词库吗？','初筛时先用少量核心词识别需求和竞争样本。确定候选产品后，再扩展广告投放和页面优化需要的关键词。','记录词与用途的对应关系，避免把不同购买意图混在一个样本里。'],
    ['广告','广告花费突然增加，应该排查什么？','先比较相同时间口径的点击量、平均 CPC、预算与竞价调整，再查看搜索词和广告位。花费变化可能来自流量增加，也可能来自点击变贵。','按活动和广告位拆分变化；小幅调整一个变量并记录观察期。'],
    ['广告','如何估算能承受的点击成本？','在口径一致时，单次订单可用于广告的金额乘以点击转化率，可得到简化的平均 CPC 边界。目标利润、退货和归因差异都应预留空间。','例如每单可用 6 个货币单位、转化率 8%，简化边界为 0.48；实际竞价需结合数据波动调整。'],
    ['广告','展示类广告什么时候值得测试？','先检查品牌资格、商品页面和现有流量表现。展示广告可服务于不同的触达目标，效果会随受众、站点和商品变化。','单设测试预算与复查日期，按目标观察花费、归因销售和整体利润。'],
    ['广告','点击不少却没有订单，先改什么？','核对搜索词是否匹配商品用途，再检查价格、配送承诺、库存和页面信息。点击量很少时，暂时不要把零订单归因于某一个因素。','列出相关性问题和页面问题，分阶段测试并保留调整日期。'],
    ['Listing','变体合并失败时如何排查？','核对商品是否确属同一产品系列、类目允许的变体主题及父子属性。不同商品不应为共享评价而合并。','保存商品属性和报错信息，通过卖家支持核查实际原因；符合规则也不保证即时合并。'],
    ['Listing','主图怎样兼顾展示效果和合规？','按站点与类目要求准备真实、清楚的主图。场景、尺寸和使用方式可放在合适的辅助图片中。','检查实际商品、背景和图中配件是否一致，上线后核查前台显示。'],
    ['Listing','新品上线后如何判断问题在流量还是页面？','先看商品是否可售，再按相同周期比较曝光、点击和订单。曝光不足时检查相关性和投放条件，有点击无订单时检查购买信息与价格。','记录基线并一次调整少量内容，避免同时改图、改价和改广告。'],
    ['FBA','估算配送费时要记录哪些数据？','准备站点、包装后尺寸、重量、商品类别和费率适用日期。尺寸分段、计费重量和特殊商品条件可能影响费用。','将实测包装数据填入站点费用估算工具，再与实际结算核对。'],
    ['FBA','仓储费用为什么会偏离预估？','仓储成本与体积、存放时间、季节及库存状态有关。补货过量或销量低于预期会提高资金和仓储占用。','按不同销量情景估计库存天数，并单独检查适用的附加费用。'],
    ['合规','收到异常评价或订单威胁时怎么处理？','保留站内消息、订单状态和时间记录，通过平台允许的渠道报告异常。不要以退款、赠品或付款交换评价。','将已发生事实与怀疑分开记录，避免向买家索取好评或要求改评。'],
    ['合规','供应商拿不出合规文件还能继续选品吗？','先确定销售站点、产品用途和适用要求，再确认供应商能否提供匹配型号的文件。关键证据缺失时应暂停采购决策。','列出待核实的文件、型号和检测范围，必要时向合格机构咨询。'],
    ['促销','频繁参加促销前要算什么？','同时核算折后利润、活动费用、库存覆盖与价格资格。参考价和活动资格可能随站点与活动变化。','保留价格记录，逐次核对后台资格和活动结束后的恢复价格。'],
    ['复盘','新品没有推起来，怎么区分选品和运营问题？','把笼统判断拆成需求、竞争、到货时机、价格、页面和流量等可观察因素。明确哪些已有证据，哪些还只是猜测。','按问题列出证据、下一次验证方式和负责人，优先处理影响大且能测试的事项。']
  ];
  function mount(host){
    const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
    const page=el('section','experience-page');
    const hero=el('header','experience-hero');hero.append(el('p','experience-kicker','OPERATIONS Q&A'),el('h1','','运营经验问答'),el('p','','按主题查阅运营问题、判断思路和行动清单。内容为编辑整理的经验建议，适用性需结合站点与实际数据判断。'));
    const search=el('input','experience-search');search.type='search';search.placeholder='搜索问题、关键词或操作步骤';search.setAttribute('aria-label','搜索运营经验问答');
    const filters=el('nav','experience-filters');filters.setAttribute('aria-label','问答分类');
    const count=el('p','experience-count');count.setAttribute('aria-live','polite');
    const list=el('div','experience-list');let category='全部';const buttons=[];
    function render(){
      const q=search.value.trim().toLowerCase();
      buttons.forEach(([c,b])=>b.setAttribute('aria-pressed',String(c===category)));
      const found=entries.filter(e=>(category==='全部'||e[0]===category)&&(!q||e.join(' ').toLowerCase().includes(q)));
      count.textContent='共 '+found.length+' 条问答';list.replaceChildren();
      for(const [group,question,answer,action] of found){
        const card=el('details','experience-card'),summary=el('summary');
        summary.append(el('span','experience-tag',group),el('strong','',question));
        const body=el('div','experience-answer');body.append(el('p','',answer),el('p','experience-action','实践建议：'+action));card.append(summary,body);list.append(card);
      }
      if(!found.length)list.append(el('p','experience-count','没有匹配内容，请更换关键词或分类。'));
    }
    for(const c of ['全部','选品','广告','Listing','FBA','合规','促销','复盘']){
      const b=el('button','',c);b.type='button';b.onclick=()=>{category=c;render();};buttons.push([c,b]);filters.append(b);
    }
    search.oninput=render;
    const back=el('a','experience-back','← 返回运营资料中心');back.href='#/knowledge';
    page.append(back,hero,search,filters,count,list);host.replaceChildren(page);render();
  }
  root.OperationsExperience={mount};
})(globalThis);
