(function(root){
  'use strict';
  const groups=['跨境资讯','工具导航','平台导航','运营知识','行业报告'];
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
  ].map(([group,title,description,source,type,url,keywords])=>({group,title,description,source,type,url,keywords}));
  root.CrossBorderResources={groups,entries};
})(globalThis);
