(function(root){
  'use strict';
  const groups=['跨境资讯','工具导航','平台导航','运营知识','行业报告','货源采购'];
  // Curated links. External pages may require an account or payment.
  const entries=[
    [0,'Amazon 卖家新闻','查询卖家公告，核对站点与生效日期。','Amazon','官方','https://sellercentral.amazon.com/','政策 费用 卖家后台'],
    [0,'AMZ123 跨境快讯','浏览跨平台行业快讯，重要政策请核对原始公告。','AMZ123','媒体','https://www.amz123.com/kx','新闻 早报 平台'],
    [1,'英国商品编码与关税','按商品查询英国税则、关税及相关要求。','GOV.UK','官方','https://www.gov.uk/trade-tariff','HS VAT 英国'],
    [1,'欧盟贸易助手','查询欧盟进出口关税、原产地和产品要求。','欧盟委员会','官方','https://trade.ec.europa.eu/access-to-markets/en/home','HS 德国 法国 欧盟'],
    [1,'欧元参考汇率','查看欧洲央行公布的欧元外汇参考汇率。','欧洲央行','官方','https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html','汇率 换算 EUR'],
    [1,'Google Trends','比较关键词搜索兴趣及地区趋势。','Google','官方','https://trends.google.com/trends/','选品 热搜 趋势'],
    [1,'单位换算','换算包装尺寸、重量和体积，并带入费用查询。','站内','内部工具','#/tools','英寸 磅 千克 cm'],
    [1,'FBA 费用查询','查询支持站点的费率档位并试算配送与仓储费。','站内','内部工具','#/tools/fees','FBA 运费 费用'],
    [1,'补货模拟','结合交期、在途和销量增长情景估算补货数量。','站内','内部工具','#/tools/restock','库存 采购 补货'],
    [1,'FBA 利润模拟器','测算单件利润、目标售价和广告空间。','站内','内部工具','#/profit','成本 ROI 费用'],
    [1,'广告与利润分析','结合广告数据检查利润和投放表现。','站内','内部工具','#/profitability','CPC ACoS TACoS'],
    [2,'Amazon 卖家入口','访问 Amazon 全球开店与卖家资源。','Amazon','官方','https://sell.amazon.com/','亚马逊 FBA'],
    [2,'eBay Seller Center','查看 eBay 卖家资源与运营信息。','eBay','官方','https://www.ebay.com/sellercenter','易贝'],
    [2,'Temu Seller Center','访问 Temu 商家中心，入驻资格按地区核对。','Temu','官方','https://seller.temu.com/','全托管 半托管'],
    [2,'速卖通商家入口','访问 AliExpress 商家平台。','AliExpress','官方','https://seller.aliexpress.com/','速卖通 阿里'],
    [2,'SHEIN 美国商家入口','查看美国站商家注册信息。','SHEIN','官方','https://seller-us.shein.com/signup','希音 美国'],
    [2,'TikTok Shop 商家中心','访问跨境卖家学习与管理入口。','TikTok Shop','官方','https://seller.tiktokglobalshop.com/','短视频 电商'],
    [3,'Amazon 运营资料中心','查看站内指南及第三方文档入口。','站内','内部整理','#/knowledge','选品 广告 FBA'],
    [3,'Amazon Seller University','学习商品发布、定价和履约等官方课程。','Amazon','官方','https://sell.amazon.com/learn/seller-university/','课程 教程'],
    [3,'AMZ123 跨境百科','浏览跨境运营知识和实操文章。','AMZ123','媒体','https://www.amz123.com/b/','知识 运营 教程'],
    [3,'第三方运营文档中心','按分类浏览原站资料，下载条件以原站为准。','amzlink.top','第三方','https://amzlink.top/documents','文档 资料'],
    [3,'TikTok Shop 学习中心','查看商家操作与运营学习资料。','TikTok Shop','官方','https://seller.tiktokglobalshop.com/university','课程 教程'],
    [4,'AMZ123 跨境报告','按市场和类目浏览第三方报告，核对发布机构与下载条件。','AMZ123','媒体','https://www.amz123.com/report','行业 报告 市场'],
    [4,'美国零售电商统计','查看美国人口普查局发布的季度零售电商数据。','U.S. Census Bureau','官方','https://www.census.gov/retail/ecommerce.html','美国 数据 季度'],
    [4,'UNCTAD 数字经济数据','浏览国际贸易与数字经济相关统计和研究。','UNCTAD','官方','https://unctadstat.unctad.org/','全球 数据 贸易']
  ].concat([[5,"1688","适合寻找国内批发报价与工厂，询价时核对起订量和规格。","1688","采购平台","https://www.1688.com/","综合批发 货源 采购 批发","综合批发"],[5,"义乌购","可按义乌小商品市场的品类寻找商户和货源。","义乌购","采购平台","https://www.yiwugo.com/","综合批发 货源 采购 批发","综合批发"],[5,"多多批发","可比较日用商品的批量采购与供货条件。","多多批发","采购平台","https://pifa.pinduoduo.com/","综合批发 货源 采购 批发","综合批发"],[5,"中国制造网","适合查找工业、电子及外贸供应商，按规格询价。","中国制造网","采购平台","https://cn.made-in-china.com/","工业采购 货源 采购 批发","工业采购"],[5,"世界工厂网","可按工业品类别查找企业和供应信息。","世界工厂网","采购平台","https://www.gongchang.com/","工业采购 货源 采购 批发","工业采购"],[5,"爱采购","可搜索企业商品信息，作为多渠道询价的补充。","爱采购","采购平台","https://b2b.baidu.com/","综合批发 货源 采购 批发","综合批发"],[5,"网商园","查找服装供货线索，需向商家确认分销条件。","网商园","采购平台","https://www.wsy.com/","服饰鞋包 货源 采购 批发","服饰鞋包"],[5,"17网","可浏览服饰批发货源，核对尺码和补单周期。","17网","采购平台","https://gz.17zwd.com/","服饰鞋包 货源 采购 批发","服饰鞋包"],[5,"货捕头","面向服装采购，可用于比较款式与供货商。","货捕头","采购平台","https://www.hznzcn.com/","服饰鞋包 货源 采购 批发","服饰鞋包"],[5,"四季星座网","可寻找杭州服装市场相关的批发线索。","四季星座网","采购平台","https://www.571xz.com/","服饰鞋包 货源 采购 批发","服饰鞋包"],[5,"搜款网","用于浏览服饰款式和批发供应信息。","搜款网","采购平台","https://www.vvic.com/","服饰鞋包 货源 采购 批发","服饰鞋包"],[5,"美美淘","可作为女鞋货源线索，需核对库存和尺码。","美美淘","采购平台","https://www.mmgg.com/","服饰鞋包 货源 采购 批发","服饰鞋包"],[5,"生意网","可查找童装、童鞋批发信息。","生意网","采购平台","https://www.3e3e.cn/","服饰鞋包 货源 采购 批发","服饰鞋包"],[5,"购途网","可了解女鞋供货信息并联系商家核实。","购途网","采购平台","https://www.go2.cn/","服饰鞋包 货源 采购 批发","服饰鞋包"],[5,"挚爱母婴","用于查找母婴类商品供货线索，采购前核对安全资料。","挚爱母婴","采购平台","https://www.babyzhiai.net/","母婴玩具 货源 采购 批发","母婴玩具"],[5,"玩具巴巴","可寻找玩具产业链供应商，确认适用年龄和检测资料。","玩具巴巴","采购平台","https://www.toybaba.com/","母婴玩具 货源 采购 批发","母婴玩具"],[5,"全球纺织网","可寻找面料与纺织供应信息，询样时确认成分。","全球纺织网","采购平台","https://www.tnc.com.cn/","家纺面料 货源 采购 批发","家纺面料"],[5,"91家纺网","可查找家纺床品相关供货信息。","91家纺网","采购平台","https://www.91jf.com/","家纺面料 货源 采购 批发","家纺面料"],[5,"NALA美妆网","可作为美妆个护采购线索，核对资质与目标市场要求。","NALA美妆网","采购平台","https://www.nala.com.cn/","美妆个护 货源 采购 批发","美妆个护"],[5,"京东工品汇","可查询工业工具、劳保和设备配件。","京东工品汇","采购平台","https://www.vipmro.com/","工业采购 货源 采购 批发","工业采购"],[5,"西域","适合查询工业品和维修耗材的规格与供货信息。","西域","采购平台","https://www.ehsy.com/","工业采购 货源 采购 批发","工业采购"],[5,"赛盈","可了解海外仓商品与分销安排，核对服务站点和费用。","赛盈","采购平台","https://www.saleyee.com/","海外仓分销 货源 采购 批发","海外仓分销"],[5,"大件云仓","可了解家具等大件商品的跨境供货与仓配安排。","大件云仓","采购平台","https://www.gigacloudtech.cn/","海外仓分销 货源 采购 批发","海外仓分销"],[5,"SDS定制选品","可了解按需定制商品，核对打样、交期与印制要求。","SDS定制选品","采购平台","https://www.sdsdiy.com/","定制选品 货源 采购 批发","定制选品"],[5,"易芽","可了解定制供应链匹配，核实起订量与生产条件。","易芽","采购平台","https://sell.easyya.com/","定制选品 货源 采购 批发","定制选品"]]).map(([group,title,description,source,type,url,keywords,segment])=>({group,title,description,source,type,url,keywords,segment}));
  root.CrossBorderResources={groups,entries};
})(globalThis);
