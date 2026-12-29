(function(root,factory){
  const tutorials=typeof module==='object'&&module.exports?require('./operations-tutorials.js'):root.OperationsTutorials;
  const api=factory(tutorials||[]);
  if(typeof module==='object'&&module.exports) module.exports=api;
  root.OperationsLibraryData=api;
})(globalThis,function(tutorials){
  'use strict';
  const categories=['选品研究','Listing 优化','广告运营','FBA 物流','账户运营','品牌与合规','促销增长','实操模板','税务与跨境','运营工具','其他平台'];
  const official={
    research:'https://sell.amazon.com/tools/product-opportunity-explorer',
    listing:'https://sell.amazon.com/blog/amazon-product-listings',
    aplus:'https://sell.amazon.com/tools/a-content',
    ads:'https://advertising.amazon.com/library/guides/targeting-with-sponsored-products',
    acos:'https://advertising.amazon.com/library/guides/acos-advertising-cost-of-sales',
    bidding:'https://advertising.amazon.com/library/guides/dynamic-bidding-sponsored-products',
    fba:'https://sell.amazon.com/fulfillment-by-amazon',
    fees:'https://sell.amazon.com/pricing',
    euFees:'https://m.media-amazon.com/images/G/02/sell/images/260630-FBA-Rate-Card-EN1.pdf',
    inventory:'https://sell.amazon.com/blog/fba-inventory',
    returns:'https://sell.amazon.com/blog/manage-customer-returns',
    health:'https://sellercentral.amazon.com/gp/help/external/200285250',
    brand:'https://sell.amazon.com/brand-registry/',
    compliance:'https://sell.amazon.com/global-selling/',
    gpsr:'https://trade.ec.europa.eu/access-to-markets/en/content/trade-regime-and-general-product-safety',
    vat:'https://europa.eu/youreurope/business/finance-and-tax/vat/one-stop-shop/indexamp_en.htm',
    ukVat:'https://www.gov.uk/government/collections/selling-goods-using-an-online-marketplace-or-direct-to-customers-in-the-uk',
    vine:'https://sell.amazon.com/programs/vine',
    promo:'https://sell.amazon.com/blog/create-promo-codes',
    global:'https://sell.amazon.com/global-selling/'
  };
  // Original editorial checklists. Links are reading references, not copied source documents.
  const rows=[
    [0,'细分市场需求验证','research','先按关键词查看需求趋势、价格区间与评论痛点。抽样比较同一细分市场的头部和新上架商品。','需求趋势、竞品样本、差异化假设'],
    [0,'新品利润预筛','fees','用含税成交价、采购运费、佣金和履约成本估算单件利润，再用不同转化率检验广告空间。','利润率、盈亏平衡 CPC、成本缺口'],
    [0,'竞品评论与产品改进','research','抽样记录评论中重复出现的使用场景和问题。区分产品缺陷、物流问题与个别偏好，再核验改进成本。','痛点频次、证据样本、改进优先级'],
    [1,'创建商品详情页','listing','准备产品标识、品牌、类目和必要属性。标题、图片及描述应准确反映实际商品，发布前核对类目要求。','标题、属性、图片、描述'],
    [1,'A+ 内容规划','aplus','按购买决策顺序组织产品用途、规格和比较信息。核查账号资格及内容审核要求。','品牌故事、图文模块、比较表'],
    [1,'关键词与页面检查','listing','记录买家常用表达并检查其与商品的相关性。优先保证标题和属性清晰，避免堆砌不相关词。','主关键词、属性词、检查记录'],
    [2,'广告投放匹配方式','ads','自动投放可用于发现搜索词，手动投放可选择关键词或商品。检查搜索词报告后再调整匹配和否定词。','搜索词、匹配方式、否定词'],
    [2,'ACoS 与利润核算','acos','ACoS 为广告花费除以广告归因销售额。结合广告前利润和销售额口径计算可承受上限，另看整体销售表现。','广告花费、归因销售额、目标 ACoS'],
    [2,'CPC 竞价上限','bidding','用广告前利润减目标利润得到每单广告预算，再乘转化率估算 CPC 上限。检查广告位与动态竞价调整。','CVR、目标利润、最高加价'],
    [2,'广告搜索词复盘','ads','按搜索词记录点击、花费、订单和归因销售额。样本不足时延长观察，核对归因窗口后再决定否定或加价。','点击、订单、花费、归因窗口'],
    [3,'FBA 履约流程','fba','确认商品适用性后准备包装、标签和货件。跟踪接收状态，核对可售库存及实际履约费用。','货件、包装、接收、费用'],
    [3,'库存与补货检查','inventory','结合销售速度、补货提前期和可售库存估算覆盖天数。检查在途数量与仓储费用，防止重复补货。','日均销量、在途、提前期'],
    [3,'FBA 费用核对','euFees','按站点、包装尺寸、重量和生效日期匹配费率。欧洲跨境履约、特殊品类和附加费需要单独核对。','站点、尺寸、重量、费率日期'],
    [4,'账户状况巡检','health','定期查看账户状况页面和绩效通知。记录问题、处理期限及证据要求，按通知的实际事项处理。','通知日期、违规事项、处理期限'],
    [4,'退货原因复盘','returns','按退货原因和 SKU 聚合记录，区分质量、描述与配送问题。对高频原因核查商品页面和实物。','SKU、原因、批次、改善动作'],
    [4,'申诉材料准备','health','阅读具体通知，整理事实、根因和已采取的纠正措施。提交真实证据并保留记录，避免套用虚构案例。','通知、事实证据、整改记录'],
    [5,'品牌备案资料准备','brand','核对商标及品牌资料是否满足目标站点要求。准备真实的品牌与商品证明，按官方流程提交。','商标信息、品牌资料、授权'],
    [5,'跨境合规检查','compliance','按销售国家与商品类型列出适用要求。核对标签、测试及责任主体资料，并向主管机构确认。','站点、产品类型、合规文件'],
    [5,'欧盟产品安全信息','gpsr','识别适用法规、产品风险和经营者角色。核对线上销售所需的产品识别、警示及联系信息。具体义务按产品核实。','产品识别、风险、责任主体'],
    [6,'Vine 资格检查','vine','先核对品牌和商品资格，再评估库存与费用。评价由参与者自行决定，避免干预评价内容。','资格、库存、费用'],
    [6,'优惠促销核算','promo','区分优惠券、折扣和促销的适用条件。将折后价格及可能的活动费用带入利润计算，检查叠加影响。','折扣、活动费用、到手价'],
    [6,'新品推广检查','ads','上线前核对页面、库存和广告目标。设置小规模测试，记录点击与转化并按实际数据调整。','可售库存、预算、测试周期'],
    [7,'产品调研记录表','research','建议记录站点、关键词、样本日期、价格、评论数和差异化假设。每个判断附来源，标记待验证项。','站点、样本、来源、假设'],
    [7,'货件差异记录表','fba','按货件和 SKU 记录发货、签收及接收数量。保留装箱清单与物流凭证，按后台要求核对差异。','货件编号、数量、凭证'],
    [7,'广告复盘记录表','acos','按周期记录投放对象、点击、花费、订单和销售额。计算 CPC、CVR 和 ACoS，并保留调整日期。','投放对象、指标、调整记录'],
    [8,'欧盟 VAT 一站式申报入门','vat','先确认销售流向、库存所在地和交易类型，再判断 OSS 适用范围。当地注册及其他义务需单独核实。','交易类型、库存所在地、税务登记'],
    [8,'英国线上销售税务核对','ukVat','区分通过平台和直接销售，核对货物所在地及卖家身份。依英国官方指引确认申报责任。','销售渠道、货物所在地、主体'],
    [9,'产品机会探索工具','research','使用细分市场和搜索数据寻找需求线索。将趋势与利润、竞争和合规成本一起核验。','细分市场、趋势、评论'],
    [9,'站点费用核算工具','fees','在利润计算器选择站点，输入售价、采购与履约费用。核对平台实际费率，避免混用站点币种。','站点、币种、成本'],
    [10,'跨站点销售准备','global','比较各站点的商品要求、税务和履约安排。扩展前逐项核实目标市场的适用条件。','目标市场、费用、合规清单']
  ];
  // Titles observed in the public catalog only. No source file contents or download URLs are copied.
  const catalog=[
    ['广告类','亚马逊广告·品类运营手册.pdf'],['广告类','亚马逊全流域广告活动攻略.pdf'],
    ['模板类','年度销售目标和运营计划表.xlsx'],['模板类','货件差异索赔装箱单.xlsx'],['模板类','亚马逊美国站_2027_FBA配送费与利润测算表.xlsx'],
    ['运营辅助工具','亚马逊发货标签编辑器.zip'],['运营辅助工具','Amazon箱唛按SKU归集工具.zip'],
    ['选品类','2026-亚马逊选品元素迁移+矩阵布局.pdf'],['选品类','10年开发产品开发调研SOP.xlsx'],
    ['推广类','卖家精灵词库搭建30分钟.xlsx'],['推广类','亚马逊新品上架前7天高频错误反向检查表.xlsx'],
    ['综合干货类','亚马逊站外引流带动站内排名的原理与运营策略-2026年12月27日-来自【得到大脑】.pdf'],
    ['综合干货类','产品差异化策略：从能力匹配到用户价值与体验设计-2026年12月27日-来自【得到大脑】.pdf'],
    ['申诉类','变体违规申诉POA _.pdf'],['申诉类','买家投诉售假POA.doc'],
    ['税务相关','9810报关方式.pdf'],['税务相关','亚马逊9810出口免退税操作指引.docx'],
    ['SKILLS','amazon-product-analysis-v2.zip'],['SKILLS','dcm-keyword-rank-tracker.zip'],
    ['其他平台','量子阅读_设计思维手册：斯坦福创新方法论.docx']
  ];
  const catalogMap={'广告类':2,'模板类':7,'运营辅助工具':9,'选品类':0,'推广类':6,'综合干货类':7,'申诉类':4,'税务相关':8,'SKILLS':9,'其他平台':10};
  const catalogUrl='https://amzlink.top/documents';
  const checklists={
    '选品研究':['确定站点、类目和研究关键词。','抽样记录价格、评论和需求证据，注明采集日期。','将机会假设与成本、合规风险一并验证。'],
    'Listing 优化':['核对品牌、商品标识和类目属性。','逐项检查标题、图片和描述与实物的一致性。','发布后检查前台展示并记录修改日期。'],
    '广告运营':['记录站点、投放对象和归因时间范围。','核对点击、花费、订单与销售额的统计口径。','用目标利润核算预算，记录调整动作和复查日期。'],
    'FBA 物流':['核对 SKU、包装尺寸、重量与站点。','记录可售、在途和预计到货时间。','对照实际费用与接收记录，跟踪异常。'],
    '账户运营':['读取后台通知和具体处理期限。','保存真实订单、商品或货件证据。','记录整改动作并跟踪处理结果。'],
    '品牌与合规':['确认销售地区和产品类别。','列出适用要求及需要核实的文件。','核对责任主体、标签与证明材料的有效性。'],
    '促销增长':['核对活动资格、费用和起止时间。','计算折后售价与库存覆盖天数。','记录活动结果并与基准周期比较。'],
    '实操模板':['先确定记录对象和时间范围。','按字段填写实际数据，并附来源或凭证。','标注异常、责任人及下次复查时间。'],
    '税务与跨境':['确认主体、库存所在地和交易流向。','查阅对应税务机关的最新指引。','对不确定的申报事项向合资格专业人士核实。'],
    '运营工具':['确定工具用途和所需输入。','核对数据站点、币种和时间范围。','保存结果及假设，复核关键数字。'],
    '其他平台':['核对目标平台及市场。','比较费用、履约和商品要求。','记录来源与生效日期，制定小规模测试。']
  };
  const guides=rows.map(([category,title,key,summary,check],i)=>({
    id:'guide-'+i,category:categories[category],title,summary,check,steps:checklists[categories[category]],source:'guide',url:official[key],
    markets:['euFees','gpsr','vat'].includes(key)?['EU']:key==='ukVat'?['UK']:['GLOBAL'],
    reference:key==='gpsr'||key==='vat'||key==='ukVat'?'政府资料':'Amazon 官方资料'
  }));
  const references=catalog.map(([group,title],i)=>({
    id:'catalog-'+i,category:categories[catalogMap[group]],title,source:'catalog',url:catalogUrl,
    markets:['UNKNOWN'],reference:'跨境乐趣园目录',group,
    summary:'仅收录公开目录中的标题与分类，未读取或转载文件。请在原站按标题查找并核对内容与授权。'
  }));
  const lessonTitles=new Set(tutorials.map(e=>e.title));
  const entries=tutorials.concat(guides.filter(e=>!lessonTitles.has(e.title)),references);
  function search({query='',category='',market='',source=''}={}){
    const terms=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return entries.filter(e=>(!category||e.category===category)&&(!market||e.markets.includes(market)||e.markets.includes('GLOBAL')||(['DE','FR','IT','ES'].includes(market)&&e.markets.includes('EU')))&&
      (!source||e.source===source)&&terms.every(t=>[e.title,e.category,e.summary,e.check,e.group,e.reference,e.example,e.caution].filter(Boolean).join(' ').toLowerCase().includes(t)));
  }
  function addFiles(manifest){
    if(!manifest||!/^operations-docs-[0-9]+-[0-9]+$/.test(manifest.tag||'')||!Array.isArray(manifest.files)) return 0;
    let added=0;
    for(const f of manifest.files){
      if(!f||!/^\d+$/.test(String(f.id))||!/^operations-\d{4,}\.zip$/.test(f.archive||'')||
        typeof f.title!=='string'||typeof f.member!=='string') continue;
      const id='file-'+f.id;
      if(entries.some(e=>e.id===id)) continue;
      const category=categories[catalogMap[f.group]]||'运营工具';
      const url='https://github.com/2104987645-cmyk/amazon-fba-profit-calculator/releases/download/'+manifest.tag+'/'+f.archive;
      entries.push({id,category,title:f.title,source:'file',url,markets:['UNKNOWN'],reference:'已授权迁移',group:f.group,
        summary:'原文件位于所属 ZIP 分包中。解压后查找对应文件。',member:f.member,size:f.size});
      added++;
    }
    return added;
  }
  return {categories,entries,search,catalogUrl,addFiles};
});
