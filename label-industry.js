(function(root){
'use strict';
const sources={
  gpsr:['欧盟产品安全与经营者义务','https://ec.europa.eu/safety-gate/screen/pages/obligationsForBusinesses'],
  ce:['欧盟 CE 标志适用条件','https://europa.eu/youreurope/business/product-rules-compliance/general-product-compliance/ce-marking/index_en.htm'],
  battery:['欧盟电池法规框架','https://environment.ec.europa.eu/topics/waste-and-recycling/batteries_en'],
  weee:['欧盟 WEEE 标签说明','https://europa.eu/youreurope/business/product-rules-compliance/recycling-waste-management/weee-label/'],
  textile:['欧盟纺织品标签','https://europa.eu/youreurope/business/product-rules-compliance/textiles-and-footwear/textile-label/index_en.htm'],
  footwear:['欧盟鞋类标签','https://europa.eu/youreurope/business/product-rules-compliance/textiles-and-footwear/footwear-label/index_en.htm'],
  nickel:['ECHA 镍限制说明','https://qnapublic.echa.europa.eu/?ids=935'],
  toy:['欧盟玩具安全','https://single-market-economy.ec.europa.eu/sectors/toys/toy-safety_en'],
  food:['欧盟食品接触材料法规说明','https://food.ec.europa.eu/food-safety/chemical-safety/food-contact-materials/legislation_en'],
  cosmetic:['欧盟化妆品法规说明','https://single-market-economy.ec.europa.eu/sectors/cosmetics/legislation_en'],
  packaging:['欧盟包装与标签规则概览','https://trade.ec.europa.eu/access-to-markets/en/content/labelling-and-packaging']
  ,uk:['英国制造商与进口商产品安全指引','https://www.gov.uk/guidance/product-safety-law-compliance-advice-for-manufacturers-and-importers']
};
const fields={
  product:['Product name','Product name here'],model:['Model','Model number'],brand:['Brand','Brand name'],
  manufacturer:['Manufacturer','Company name'],address:['Address','Street, city, postcode, country'],
  email:['Email','contact@example.com'],phone:['Phone','Enter phone'],batch:['Batch / Lot','LOT-001'],
  serial:['Serial number','SN-001'],date:['Date of manufacture','YYYY-MM-DD'],origin:['Country of origin','Enter country'],
  input:['Rated input','Enter rated input'],output:['Rated output','Enter rated output'],power:['Rated power','Enter rated power'],
  voltage:['Rated voltage','Enter rated voltage'],capacity:['Rated capacity','Enter rated capacity'],
  chemistry:['Battery chemistry','Enter chemistry'],energy:['Rated energy','Enter rated energy'],
  material:['Material / composition','Enter material composition'],size:['Size','Enter size'],
  care:['Care instructions','Enter verified care instructions'],upper:['Upper material','Enter material'],
  lining:['Lining / sock','Enter material'],sole:['Outer sole','Enter material'],finish:['Finish / coating','Enter finish'],
  age:['Age guidance','Enter verified age guidance'],warning:['Safety instructions','Enter applicable safety instructions'],
  species:['Intended animal','Enter intended species'],foodUse:['Food contact use','Enter intended use'],
  temperature:['Temperature / conditions','Enter verified limits'],ingredients:['Ingredients','Enter verified ingredient list'],
  volume:['Net contents','Enter net contents'],expiry:['Expiry / durability','Enter applicable date or period'],
  storage:['Storage instructions','Enter verified storage conditions'],packMaterial:['Packaging material','Enter material'],
  component:['Component','Enter packaging component'],disposal:['Disposal instructions','Enter verified local instructions'],
  importer:['Importer','Company name'],eu:['EU responsible contact','Company name'],uk:['UK contact','Company name'],
  contactAddress:['Contact address','Street, city, postcode, country'],contactEmail:['Contact email','contact@example.com'],
  sku:['SKU','SKU-001']
};
// Scope and checks are editorial guidance for the cited EU sources, not a compliance determination.
const definitions=[
  ['电子电器','电子电器','设备铭牌','设备追踪','product model input power manufacturer batch','product model serial manufacturer address email','适用于有额定参数的电子电器。','先核对产品是否落入 CE 相关法规及 WEEE 范围；标志须有依据。',['ce','weee','gpsr']],
  ['储能设备','电子电器','储能设备参数','储能电池追踪','product model voltage capacity energy manufacturer serial','product chemistry capacity energy batch date manufacturer','适用于储能设备或电池的参数记录。','区分电池与整机、容量单位和投放市场；电池标签要求随类别及实施日期变化。',['battery','ce','weee']],
  ['充电器','电子电器','充电器输入输出','充电器追踪','product model input output power manufacturer','product model serial input output manufacturer address','适用于充电器、电源适配器。','核对实际输入输出、供电方式及适用法规；CE 仅在相关法规要求时使用。',['ce','weee']],
  ['纺织服装','纺织服装','纺织成分','服装洗护','product size material origin manufacturer','brand product size material care batch','适用于纺织品成分或服装信息。','欧盟纤维成分标识需核对纤维名称、适用例外和销售地语言；洗护信息另行核实。',['textile']],
  ['鞋类','纺织服装','鞋材质信息','鞋款追踪','product size upper lining sole','brand model size material importer batch','适用于鞋面、衬里和鞋底材质记录。','欧盟鞋类标签需按部位和适用材质规则填写；核对产品是否属于适用鞋类。',['footwear']],
  ['饰品','通用','饰品材质','饰品批次','product model material finish manufacturer','product batch material finish importer contactEmail','适用于首饰、饰品材质和批次记录。','欧盟长期接触皮肤的部分饰品可能涉及镍释放限制，须核查具体材料和接触情形。',['nickel','gpsr']],
  ['玩具','玩具与儿童','玩具追踪','玩具警示','product model batch date manufacturer address','product age warning manufacturer contactEmail','适用于玩具产品信息与经核实的警示语。','核对玩具分类、年龄分级和具体危险；警示语不能代替安全设计或评估。',['toy','ce']],
  ['母婴','玩具与儿童','婴童产品信息','婴童追踪','product model size material manufacturer batch','product model age warning date importer','适用于婴童用品的产品追踪。','婴童用品类别差异大，先区分玩具、纺织品及其他用品，再核查对应规则。',['gpsr','toy','textile']],
  ['宠物用品','通用','宠物用品信息','宠物用品批次','product species material size manufacturer','product species batch warning importer contactEmail','适用于非食品类宠物用品。','宠物用品与宠物食品、兽药等适用规则不同；按实际用途核查，不套用儿童玩具标志。',['gpsr']],
  ['食品接触','通用','食品接触用途','食品接触追踪','product material foodUse temperature manufacturer','product batch material foodUse importer contactAddress','适用于拟与食品接触的材料或物品。','核对接触食品类型、温度、时间及材料专项规则；标志不能替代适用性验证。',['food']],
  ['化妆品','美妆个护','化妆品基础信息','化妆品批次与成分','product volume ingredients batch expiry','product ingredients batch storage eu contactAddress','适用于化妆品信息的排版草稿。','欧盟化妆品需核对责任人、安全评估、通知和标签条件；成分与期限须用真实资料。',['cosmetic']],
  ['包装回收','包装与物流','包装材质信息','包装分件说明','product component packMaterial disposal','product batch component packMaterial disposal','适用于包装部件和分类投放信息。','按销售国、包装材质和实施日期核查回收标识及生产者责任要求，勿自动套用标志。',['packaging']],
  ['进口商','责任人','进口商联系','制造商与进口商','product importer contactAddress contactEmail','product manufacturer address importer contactAddress contactEmail','适用于实际进口商的联系信息。','填写实际承担角色的经营者；核对产品类别和市场要求，进口商与授权代表角色不能随意互换。',['gpsr']],
  ['责任人','责任人','欧盟联系信息','欧盟追踪信息','product eu contactAddress contactEmail','product model batch eu contactAddress contactEmail','适用于需要欧盟经营者联系信息的场景。','先确认产品适用法规、欧盟境内经营者身份及授权；不同法规下责任人定义可能不同。',['gpsr','cosmetic']],
  ['英国联系人','责任人','英国联系信息','英国追踪信息','product uk contactAddress contactEmail','product model batch uk contactAddress contactEmail','适用于需要英国联系信息的标签草稿。','英国各地区及产品类别要求可能不同，须核查对应市场规则与实际经营者身份。',['uk']]
];
const templates=[];
for(const [type,category,a,b,keysA,keysB,scope,note,refs] of definitions){
  for(const [variant,keys,layout] of [[a,keysA,'table'],[b,keysB,'stack']]){
    templates.push({type,category,name:variant,keys:keys.split(' '),layout,w:100,h:layout==='table'?100:120,
      scope,note,sources:refs.map(k=>sources[k]),market:'通用草稿'});
  }
}
root.LabelIndustry={fields,templates,types:definitions.map(d=>d[0])};
})(window);
