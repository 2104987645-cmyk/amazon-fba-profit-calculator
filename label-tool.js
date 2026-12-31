(function(root){
'use strict';
const patterns='212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const clamp=(n,min,max)=>Math.max(min,Math.min(max,Number.isFinite(+n)?+n:min));
const copy=o=>JSON.parse(JSON.stringify(o));
function code128(value){
  if(!value || !/^[\x20-\x7e]+$/.test(value))return null;
  const codes=[104,...Array.from(value,c=>c.charCodeAt(0)-32)];
  let sum=codes[0];for(let i=1;i<codes.length;i++)sum+=codes[i]*i;
  codes.push(sum%103,106);
  return codes.map(n=>patterns[n]).join('');
}
let nextId=0;
const qrCache=new Map();
function qrPath(value){
  if(!value||typeof qrcode!=='function')return null;
  if(qrCache.has(value))return qrCache.get(value);
  try{
    const qr=qrcode(0,'M');qr.addData(String(value),'Byte');qr.make();
    const n=qr.getModuleCount(),parts=[];
    for(let r=0;r<n;r++)for(let c=0;c<n;){
      if(!qr.isDark(r,c)){c++;continue;}
      const start=c;while(c<n&&qr.isDark(r,c))c++;
      parts.push('M'+(start+4)+' '+(r+4)+'h'+(c-start)+'v1h-'+(c-start)+'z');
    }
    const result={size:n+8,path:parts.join('')};if(qrCache.size>80)qrCache.clear();qrCache.set(value,result);return result;
  }catch(_){return null;}
}
function element(type,x,y,w,h,value,size){return {id:++nextId,type,x,y,w,h,value,size:size||3,bold:false};}
function textSideGeometry(original,side,delta,pageWidth){
  if(side==='w'){
    const right=original.x+original.w,x=clamp(original.x+delta,0,right-1);
    return {x,w:right-x};
  }
  const w=clamp(original.w+delta,1,pageWidth);
  return {x:Math.min(original.x,pageWidth-w),w};
}
function preset(kind){
  if(kind==='barcode')return {name:'商品条码标签',w:70,h:20,items:[element('barcode',3,2,64,16,'X001234567',2.3)]};
  if(kind==='manufacturer')return {name:'制造商信息',w:70,h:40,items:[element('text',4,4,62,8,'Manufacturer',3.8),element('text',4,13,62,22,'Company name: \nAddress: \nEmail: ',3)]};
  if(kind==='eu')return {name:'欧盟责任人信息',w:100,h:60,items:[element('text',5,5,90,9,'EU Responsible Person',4),element('text',5,17,90,35,'Name: \nAddress: \nEmail: ',3.4)]};
  return {name:'通用产品标签',w:100,h:100,items:[element('text',6,6,88,12,'Product name',5),element('text',6,22,88,50,'Model: \nManufacturer: \nAddress: \nEmail: \nBatch / Serial: \nMade in China',3.8)]};
}
let ctx;
function wrap(value,width,size,bold){
  if(!ctx && typeof document!=='undefined')ctx=document.createElement('canvas').getContext('2d');
  if(ctx)ctx.font=(bold?'700 ':'400 ')+size+'px Arial, sans-serif';
  const measure=s=>ctx?ctx.measureText(s).width:Array.from(s).length*size*.65;
  const result=[];
  for(const paragraph of String(value).split('\n')){
    let line='';
    const tokens=paragraph.match(/\S+\s*|\s+/gu)||[''];
    for(const token of tokens){
      if(line && measure(line+token)>width){result.push(line.trimEnd());line='';}
      for(const ch of Array.from(token)){
        if(line && measure(line+ch)>width){result.push(line.trimEnd());line='';}
        if(!line && /\s/u.test(ch))continue;
        line+=ch;
      }
    }
    result.push(line.trimEnd());
  }
  return result;
}

const markArt={"ce":{"viewBox":"0 0 280 200","body":"<path xmlns=\"http://www.w3.org/2000/svg\" d=\"M110,199.498744A100,100 0 0 1 100,200A100,100 0 0 1 100,0A100,100 0 0 1 110,0.501256L110,30.501256A70,70 0 0 0 100,30A70,70 0 0 0 100,170A70,70 0 0 0 110,169.498744Z\" fill=\"black\" />\n    <path xmlns=\"http://www.w3.org/2000/svg\" d=\"M280,199.498744A100,100 0 0 1 270,200A100,100 0 0 1 270,0A100,100 0 0 1 280,0.501256L280,30.501256A70,70 0 0 0 270,30A70,70 0 0 0 201.620283,85L260,85L260,115L201.620283,115A70,70 0 0 0 270,170A70,70 0 0 0 280,169.498744Z\" fill=\"black\" />\n"},"ukca":{"viewBox":"0 0 507.63 507.15","body":"<path xmlns=\"http://www.w3.org/2000/svg\" transform=\"matrix(.1,0,0,-.1,0,507.15)\" d=\"M1509.72 2747.03H814.711C365.48 2747.03 0 3107.61 0 3550.83V5071.44H528.281V3557.93C528.281 3402.09 659.957 3275.3 821.809 3275.3H1502.61C1664.46 3275.3 1796.14 3402.09 1796.14 3557.93V5071.44H2324.42V3550.83C2324.42 3107.61 1958.95 2747.03 1509.72 2747.03\" />\n<path xmlns=\"http://www.w3.org/2000/svg\" transform=\"matrix(.1,0,0,-.1,0,507.15)\" d=\"M5076.27 5071.44H4393.13L3275.3 4191.74V5071.45H2747.03V2747.03H3275.3V3632.53L4393.06 2747.03H5073.35L3602.91 3911.94 5076.27 5071.44\" />\n<path xmlns=\"http://www.w3.org/2000/svg\" transform=\"matrix(.1,0,0,-.1,0,507.15)\" d=\"M2324.42-.0117188H803.816C360.594-.0117188 0 372.57 0 821.801V1502.61C0 1951.84 360.594 2324.41 803.816 2324.41H2324.42V1796.14H810.914C655.07 1796.14 528.281 1664.46 528.281 1502.61V821.801C528.281 659.961 655.07 528.281 810.914 528.281H2324.42V-.0117188\" />\n<path xmlns=\"http://www.w3.org/2000/svg\" transform=\"matrix(.1,0,0,-.1,0,507.15)\" d=\"M3275.3 1056.58V1513.53C3275.3 1669.37 3406.98 1796.17 3568.83 1796.17H4249.64C4411.49 1796.17 4543.17 1669.37 4543.17 1513.53V1056.58H3275.3ZM4256.74 2324.44H3561.73C3112.5 2324.44 2747.03 1963.85 2747.03 1520.63V-.0117188H3275.3V528.309H4543.17V-.0117188H5071.44V1520.63C5071.44 1963.85 4705.97 2324.44 4256.74 2324.44\" />\n"},"weee":{"viewBox":"0 0 552 560","body":"<path fill=\"#111\" fill-rule=\"evenodd\" d=\"M527.0,19.7 L530.0,24.0 L526.0,31.3 L432.7,131.0 L429.0,183.2 L403.0,186.5 L395.5,193.0 L378.2,390.0 L382.3,406.0 L488.0,520.0 L498.7,538.0 L492.0,536.7 L419.1,459.0 L407.0,450.4 L403.3,454.0 L401.4,477.0 L396.0,489.2 L383.0,503.2 L368.0,509.9 L340.0,508.5 L307.0,481.6 L227.0,481.1 L216.0,486.0 L211.9,510.0 L193.0,511.3 L182.0,472.0 L176.5,414.0 L171.0,406.8 L156.9,416.0 L40.1,537.0 L32.1,539.0 L33.0,532.8 L69.0,495.0 L172.7,385.0 L157.6,188.0 L151.7,170.0 L25.1,33.0 L22.0,21.3 L33.2,29.0 L148.0,149.3 L152.9,143.0 L151.7,127.0 L146.0,121.4 L131.7,119.0 L130.8,106.0 L144.0,99.5 L153.7,85.0 L176.1,71.0 L186.0,56.1 L220.0,60.8 L243.0,57.5 L257.0,48.5 L313.0,48.2 L328.0,59.3 L369.0,68.9 L391.0,78.4 L417.0,77.2 L428.2,86.0 L430.3,97.0 L416.2,118.0 L402.2,126.0 L402.4,134.0 L409.0,136.8 L527.0,19.7 Z M235.0,69.0 L209.2,76.0 L206.9,90.0 L211.0,100.0 L368.0,102.8 L386.0,101.4 L389.5,93.0 L376.0,82.3 L336.0,71.3 L313.0,76.8 L260.0,76.9 L245.0,69.4 L235.0,69.0 Z M171.0,85.8 L161.8,96.0 L171.0,102.4 L177.5,100.0 L180.2,93.0 L177.0,86.2 L171.0,85.8 Z M169.0,121.0 L161.9,131.0 L167.4,173.0 L264.7,279.0 L271.0,281.1 L278.0,278.1 L318.3,233.0 L317.0,228.3 L311.0,226.0 L254.0,225.4 L248.7,215.0 L250.0,204.5 L256.0,201.1 L350.0,200.5 L380.8,169.0 L389.1,125.0 L378.0,120.7 L169.0,121.0 Z M412.0,152.7 L397.2,169.0 L399.0,174.6 L407.0,176.8 L416.0,175.2 L420.6,169.0 L419.4,155.0 L412.0,152.7 Z M378.0,188.9 L356.0,207.9 L281.3,289.0 L284.7,301.0 L326.0,346.3 L358.0,381.0 L368.0,381.6 L384.8,209.0 L384.5,194.0 L378.0,188.9 Z M173.0,197.8 L168.5,203.0 L168.6,219.0 L183.0,367.3 L193.0,367.2 L222.5,336.0 L257.9,299.0 L260.0,289.0 L192.9,214.0 L173.0,197.8 Z M269.0,302.9 L187.6,386.0 L184.5,408.0 L189.8,462.0 L194.0,469.6 L281.0,472.3 L308.0,469.8 L313.7,448.0 L323.2,433.0 L340.4,421.0 L362.0,416.9 L366.6,407.0 L281.7,310.0 L269.0,302.9 Z M353.0,440.8 L337.0,452.3 L332.6,467.0 L345.7,485.0 L361.0,488.2 L377.0,477.6 L381.4,461.0 L370.1,445.0 L353.0,440.8 Z M349.0,451.8 L363.0,451.7 L369.0,456.2 L370.7,472.0 L364.0,478.6 L350.0,478.8 L344.2,475.0 L342.9,459.0 L349.0,451.8 Z\"/>"},"fcc":{"viewBox":"0 0 1108 844","body":"<path fill=\"#111\" fill-rule=\"evenodd\" d=\"M768.0,22.9 L804.0,26.0 L847.0,38.5 L865.0,39.9 L945.5,82.0 L1003.7,132.0 L1038.0,171.6 L1070.0,228.0 L1070.7,248.0 L1064.0,251.0 L968.0,248.9 L951.6,237.0 L922.0,199.9 L889.5,174.0 L836.2,146.0 L806.0,137.0 L795.0,138.2 L779.0,132.4 L726.0,132.4 L667.0,146.8 L661.0,153.0 L621.1,172.0 L578.8,205.0 L550.0,238.9 L511.8,310.0 L498.0,367.0 L495.5,445.0 L498.4,472.0 L521.3,547.0 L562.7,610.0 L605.6,650.0 L653.0,678.9 L707.0,695.9 L762.0,699.2 L808.0,694.4 L856.5,678.0 L919.0,637.7 L956.0,594.7 L980.0,589.4 L1058.0,589.7 L1066.1,593.0 L1067.9,610.0 L1034.9,665.0 L1001.0,703.7 L976.7,723.0 L972.9,731.0 L908.7,773.0 L850.0,796.9 L767.0,811.6 L738.0,808.0 L729.0,811.0 L669.0,800.3 L603.0,774.2 L522.5,720.0 L471.0,662.8 L464.3,647.0 L446.5,623.0 L418.7,568.0 L408.4,523.0 L395.0,472.2 L386.0,467.7 L180.0,466.2 L152.2,470.0 L148.3,481.0 L147.2,515.0 L148.9,779.0 L144.4,808.0 L140.0,812.1 L94.0,814.6 L31.0,809.1 L26.3,786.0 L28.1,747.0 L24.8,723.0 L27.4,597.0 L25.2,209.0 L26.3,63.0 L34.0,44.6 L62.0,36.7 L336.0,36.8 L387.0,40.9 L393.9,54.0 L395.4,72.0 L393.8,144.0 L387.0,156.4 L360.0,159.2 L167.0,158.1 L157.0,160.7 L151.0,168.5 L148.0,187.0 L150.4,312.0 L147.4,348.0 L152.0,356.7 L167.0,363.9 L185.0,365.0 L217.0,365.7 L226.0,362.7 L264.0,365.7 L292.0,362.2 L374.0,365.2 L397.0,356.4 L417.1,269.0 L424.4,262.0 L430.4,240.0 L436.8,235.0 L457.4,191.0 L465.7,184.0 L470.5,170.0 L488.0,155.1 L498.4,137.0 L523.9,115.0 L527.2,108.0 L564.0,80.4 L583.0,73.5 L606.0,56.0 L645.0,40.3 L707.8,25.0 L768.0,22.9 Z M753.0,194.0 L807.0,199.5 L867.0,229.0 L893.0,252.0 L918.4,283.0 L934.9,310.0 L940.0,331.0 L932.0,341.0 L864.0,340.7 L808.2,295.0 L771.0,283.1 L738.0,282.6 L700.0,295.5 L678.0,311.0 L664.0,329.1 L656.0,333.2 L642.4,359.0 L629.2,407.0 L635.9,461.0 L670.4,516.0 L701.0,537.9 L727.0,547.6 L770.0,549.1 L796.5,544.0 L802.0,536.9 L816.5,533.0 L851.4,499.0 L865.0,491.9 L930.0,491.1 L944.1,500.0 L937.0,509.2 L934.0,523.4 L906.0,567.4 L879.0,593.2 L835.0,623.2 L771.0,640.0 L721.0,639.1 L706.0,631.4 L673.0,623.6 L655.0,612.4 L605.0,570.2 L576.3,530.0 L564.0,504.9 L548.6,443.0 L549.4,389.0 L562.6,335.0 L579.3,299.0 L613.2,254.0 L623.8,249.0 L627.0,239.7 L640.0,234.4 L659.0,217.9 L682.0,209.5 L694.0,200.7 L753.0,194.0 Z\"/>"}};
const markInfo={
 ce:{name:'CE',note:'仅适用于要求 CE 标志的产品。完成适用的符合性评估后使用。',url:'https://europa.eu/youreurope/business/product-rules-compliance/general-product-compliance/ce-marking/index_en.htm'},
 ukca:{name:'UKCA',note:'英国市场标志，适用范围需按产品和销售地区核实。',url:'https://www.gov.uk/guidance/using-the-ukca-marking'},
 weee:{name:'WEEE 垃圾桶',note:'用于需单独收集的电气电子设备。日期标识等要求需另行核实。图形依据英国法规附图描绘。',url:'https://www.legislation.gov.uk/uksi/2006/3289/pdfs/uksi_20063289_en.pdf'},
 fcc:{name:'FCC SDoC',note:'SDoC 图形为自愿使用。认证设备的 FCC ID 需单独填写真实编号。图形依据法规附图描绘。',url:'https://www.govinfo.gov/content/pkg/CFR-2025-title47-vol1/pdf/CFR-2025-title47-vol1-sec2-1074.pdf'}
};
const foodSource='https://eur-lex.europa.eu/eli/reg/2004/1935/oj';
const cosmeticSource='https://eur-lex.europa.eu/eli/reg/2009/1223/oj';
function repArt(code){return '<rect x="2" y="2" width="96" height="36" fill="white" stroke="black" stroke-width="3"/><path d="M50 2v36" stroke="black" stroke-width="3"/><g font-family="Arial,sans-serif" font-size="18" font-weight="700" text-anchor="middle"><text x="26" y="27">'+code+'</text><text x="75" y="27">REP</text></g>';}
function ageArt(age,red=false){return '<g fill="none" stroke="'+(red?'#c71919':'black')+'" stroke-width="6"><circle cx="50" cy="50" r="43"/><path d="M19 19 81 81"/></g><g fill="none" stroke="black" stroke-width="3"><circle cx="61" cy="35" r="16"/><path d="M57 20q-4 7 4 8m-7 12q8 5 14-1"/></g><text x="31" y="70" font-family="Arial,sans-serif" font-size="19" font-weight="700" text-anchor="middle">'+age+'</text>';}
function jarArt(months){return '<g fill="none" stroke="black" stroke-width="4" stroke-linejoin="round"><path d="M19 48v36q31 15 62 0V48M19 48q31 14 62 0-31-14-62 0Z"/><ellipse cx="45" cy="21" rx="32" ry="8" transform="rotate(-20 45 21)"/></g>'+(months?'<text x="50" y="76" font-family="Arial,sans-serif" font-size="20" font-weight="700" text-anchor="middle">'+months+'M</text>':'');}
const citeoSource='https://www.citeo.com/telecharger-info-tri-et-fichiers-graphiques/';
const extraInfo={
 infoTriSingle:{name:'法国 Info-tri · 单一包装',cat:'包装回收',note:'Citeo 图稿。仅用于适用单一包装投放至分类桶的情形，请核对实际包装。',url:citeoSource},
 infoTriMulti:{name:'法国 Info-tri · 多部件',cat:'包装回收',note:'Citeo 图稿。适用于需分离并投入分类桶的包装部件，须核对实际投放方式。',url:citeoSource},
 ecrep:{name:'EC REP',cat:'地区代表',note:'代表信息框示例，须填写实际授权代表资料。'},
 usrep:{name:'US REP',cat:'地区代表',note:'文字框示例，是否适用取决于具体产品要求。'},
 eurep:{name:'EU REP',cat:'地区代表',note:'代表信息框示例，须核对实际适用要求。'},
 ukrep:{name:'UK REP',cat:'地区代表',note:'代表信息框示例，须核对实际适用要求。'},
 turrep:{name:'TUR REP',cat:'地区代表',note:'代表信息框示例，须核对实际适用要求。'},
 alert:{name:'实心警示三角',cat:'安全警示',note:'通用警示图形，结合实际风险和警示文字使用。'},
 outlineAlert:{name:'线框警示三角',cat:'安全警示',note:'通用警示图形，结合实际风险和警示文字使用。'},
 age01:{name:'0–1 岁示意',cat:'安全警示',note:'年龄提示示意，须核实适用标准和正式图稿。'},
 age03:{name:'0–3 岁示意',cat:'安全警示',note:'年龄提示示意，须核实适用标准和正式图稿。'},
 age06:{name:'0–6 岁示意',cat:'安全警示',note:'年龄提示示意，须核实适用标准和正式图稿。'},
 age03red:{name:'0–3 红色示意',cat:'安全警示',note:'年龄提示示意，须核实适用标准和正式图稿。'},
 food:{name:'食品接触图形',cat:'包装回收',note:'依据欧盟法规附件图形绘制，适用性需核实。',url:foodSource},
 recycle:{name:'循环箭头示意',cat:'包装回收',note:'通用示意图形，不代表获准使用注册商标。'},
 triman:{name:'分类投放示意',cat:'包装回收',note:'示意图，正式印刷请使用适用的官方图稿。'},
 bintri:{name:'分类桶示意',cat:'包装回收',note:'示意图，正式印刷请使用适用的官方图稿。'},
 jar:{name:'开盖罐示意',cat:'美妆',note:'开封后期限图形示意。',url:cosmeticSource},
 jar6:{name:'6M 开盖罐',cat:'美妆',note:'月份为示例，请按产品真实资料修改。',url:cosmeticSource},
 jar12:{name:'12M 开盖罐',cat:'美妆',note:'月份为示例，请按产品真实资料修改。',url:cosmeticSource},
 jar24:{name:'24M 开盖罐',cat:'美妆',note:'月份为示例，请按产品真实资料修改。',url:cosmeticSource},
 hourglass:{name:'保质期沙漏示意',cat:'美妆',note:'日期标识示意。',url:cosmeticSource}
};
const citeoImages={"infoTriSingle":[796,237,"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"],"infoTriMulti":[948,237,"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"]};
function citeoArt(key){const [w,h,data]=citeoImages[key];return '<image width="'+w+'" height="'+h+'" href="data:image/png;base64,'+data+'"/>';}
const extraArt={
 infoTriSingle:()=>citeoArt('infoTriSingle'),infoTriMulti:()=>citeoArt('infoTriMulti'),
 usrep:()=>repArt('US'),eurep:()=>repArt('EU'),ukrep:()=>repArt('UK'),turrep:()=>repArt('TUR'),
 outlineAlert:()=>'<path d="M50 4 97 92H3Z" fill="none" stroke="black" stroke-width="5"/><path d="M50 30v27" stroke="black" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="72" r="4"/>',
 age01:()=>ageArt('0–1'),age03:()=>ageArt('0–3'),age06:()=>ageArt('0–6'),age03red:()=>ageArt('0–3',true),
 food:()=>'<g fill="none" stroke="black" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 12h32v25q0 17-16 19-16-2-16-19Zm16 44v27m-13 3q13-5 26 0M62 10v26q0 10 12 10t12-10V10m-12 0v75m-12 0h24"/></g>',
 recycle:()=>'<g fill="none" stroke="black" stroke-width="8" stroke-linejoin="round"><path d="m30 27 12-19q5-8 10 0l13 22m-8-3 9 5 5-11M75 43l16 27q4 8-6 8H64m6-8-8 8 8 8M40 78H15q-10 0-5-9l15-27m-10 2 12-5 2 12"/></g>',
 jar:()=>jarArt(''),jar6:()=>jarArt('6'),jar12:()=>jarArt('12'),jar24:()=>jarArt('24'),
 hourglass:()=>'<path d="M27 9h46v10H27Zm0 72h46v10H27ZM33 19v12l17 19-17 20v11m34-62v12L50 50l17 20v11" fill="none" stroke="black" stroke-width="5"/><path d="m35 79 15-18 15 18Z" fill="black"/>'
};
Object.assign(extraInfo,{
 wash30:{name:'30°C 水洗示意',cat:'纺织洗护',note:'洗护图形示意，请按产品实际洗护资料选择。'},
 noBleach:{name:'不可漂白示意',cat:'纺织洗护',note:'洗护图形示意。'},
 tumble:{name:'滚筒烘干示意',cat:'纺织洗护',note:'洗护图形示意，请核实烘干温度。'},
 ironLow:{name:'低温熨烫示意',cat:'纺织洗护',note:'洗护图形示意。'},
 noDryClean:{name:'不可干洗示意',cat:'纺织洗护',note:'洗护图形示意。'}
});
Object.assign(extraArt,{
 wash30:()=>'<g fill="none" stroke="black" stroke-width="4" stroke-linejoin="round"><path d="m8 27 10 54h64l10-54M12 35q9-7 19 0t19 0 19 0 19 0"/></g><text x="50" y="68" font-family="Arial,sans-serif" font-size="26" text-anchor="middle">30</text>',
 noBleach:()=>'<g fill="none" stroke="black" stroke-width="4"><path d="M50 10 92 84H8Z M15 12 85 90M85 12 15 90"/></g>',
 tumble:()=>'<g fill="none" stroke="black" stroke-width="4"><rect x="12" y="12" width="76" height="76"/><circle cx="50" cy="50" r="29"/></g>',
 ironLow:()=>'<path d="M8 76q13-37 49-42h20l15 42Z" fill="none" stroke="black" stroke-width="4" stroke-linejoin="round"/><circle cx="54" cy="58" r="4"/>',
 noDryClean:()=>'<g fill="none" stroke="black" stroke-width="4"><circle cx="50" cy="50" r="35"/><path d="m17 17 66 66m0-66-66 66"/></g>'
});

Object.assign(extraInfo,{
 dc:{name:'直流 DC ⎓',cat:'认证与电器',note:'直流电源符号，适用于直流额定值。'},
 ac:{name:'交流 AC ~',cat:'认证与电器',note:'交流电源符号，适用于交流额定值。'},
 powerOn:{name:'电源开启 I',cat:'认证与电器',note:'电源接通符号。'},
 powerOff:{name:'电源关闭 O',cat:'认证与电器',note:'电源断开符号。'},
 standby:{name:'待机电源',cat:'认证与电器',note:'待机符号，使用前核实设备开关功能。'}
});
Object.assign(extraArt,{
 dc:()=>'<g fill="none" stroke="black" stroke-width="7"><path d="M12 35H88"/><path d="M12 64H30 M41 64H59 M70 64H88"/></g>',
 ac:()=>'<path d="M8 51 C22 15 38 15 50 51 S78 87 92 51" fill="none" stroke="black" stroke-width="7" stroke-linecap="round"/>',
 powerOn:()=>'<path d="M50 15V85" stroke="black" stroke-width="8"/>',
 powerOff:()=>'<circle cx="50" cy="50" r="32" fill="none" stroke="black" stroke-width="7"/>',
 standby:()=>'<g fill="none" stroke="black" stroke-width="7" stroke-linecap="round"><path d="M32 22 A35 35 0 1 0 68 22"/><path d="M50 10V47"/></g>'
});
function extraMark(key,w,h){
 if(!extraArt[key])return '';
 const vb=citeoImages[key]?'0 0 '+citeoImages[key][0]+' '+citeoImages[key][1]:['usrep','eurep','ukrep','turrep'].includes(key)?'0 0 100 40':'0 0 100 100';
 return '<svg width="'+w+'" height="'+h+'" viewBox="'+vb+'" preserveAspectRatio="xMidYMid meet">'+extraArt[key]()+'</svg>';
}
function customMark(key,w,h){
 const art={
  ecrep:'<rect x="2" y="2" width="96" height="36" fill="white" stroke="black" stroke-width="3"/><path d="M50 2v36" stroke="black" stroke-width="3"/><g font-family="Arial,sans-serif" font-size="19" font-weight="700" text-anchor="middle"><text x="26" y="27">EC</text><text x="75" y="27">REP</text></g>',
  alert:'<path d="M50 2 98 90H2Z" fill="black"/><path d="M50 27v31" stroke="white" stroke-width="10" stroke-linecap="round"/><circle cx="50" cy="73" r="5" fill="white"/>',
  triman:'<path d="M47 8a42 42 0 0 0-34 68l9-7-17 3 3-18M57 92a42 42 0 0 0 32-68l-9 7 17-3-3 18" fill="none" stroke="black" stroke-width="6" stroke-linejoin="round"/><circle cx="51" cy="24" r="9"/><path d="M48 37 37 57l-13 8m25-26 16 13 15-8M47 44l9 23-12 18m12-18 15 15" fill="none" stroke="black" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>',
  bintri:'<path d="M18 24h64l-6 65H24Z M12 17h76M35 17l3-8h24l3 8" fill="none" stroke="black" stroke-width="5" stroke-linejoin="round"/><g font-family="Arial,sans-serif" font-size="14" font-weight="700" text-anchor="middle"><text x="50" y="43">BAC</text><text x="50" y="59">DE</text><text x="50" y="75">TRI</text></g>'
 };
 if(!art[key])return '';
 const vb=key==='ecrep'?'0 0 100 40':key==='alert'?'0 0 100 92':'0 0 100 100';
 return '<svg width="'+w+'" height="'+h+'" viewBox="'+vb+'" preserveAspectRatio="xMidYMid meet">'+art[key]+'</svg>';
}
function markSvg(key,w,h){
 if(extraArt[key])return extraMark(key,w,h);
 if(['ecrep','alert','triman','bintri'].includes(key))return customMark(key,w,h);
 const a=markArt[key];return a?'<svg width="'+w+'" height="'+h+'" viewBox="'+a.viewBox+'" preserveAspectRatio="xMidYMid meet">'+a.body+'</svg>':'';
}
const quickWarnings={
 bag:['包装袋窒息','WARNING: To avoid danger of suffocation, keep this bag away from babies and children. Do not use this bag in cribs, beds, carriages, or playpens. This bag is not a toy.'],
 parts:['小零件','WARNING: CHOKING HAZARD—Small parts. Not for children under 3 yrs.'],
 battery:['纽扣电池','WARNING: Keep button batteries away from children. If swallowed, seek immediate medical attention.'],
 electrical:['用电安全','WARNING: Read the instructions before use. Keep away from water and disconnect power before cleaning.'],
 fragile:['易碎提示','FRAGILE: Handle with care.'],
 dry:['防潮提示','KEEP DRY: Protect from moisture.']
};
function paletteEntries(){
 return [
  ...['ecrep','usrep','eurep','ukrep','turrep'].map(k=>[k,extraInfo[k]]),
  ...Object.entries(markInfo).map(([k,v])=>[k,{...v,cat:'认证与电器'}]),
  ...Object.entries(extraInfo).filter(([k,v])=>!['ecrep','usrep','eurep','ukrep','turrep'].includes(k))
 ];
}
const paletteCats=['常用','地区代表','认证与电器','安全警示','包装回收','纺织洗护','美妆','警示语'];
const commonMarks=['dc','ac','ecrep','ukrep','ce','ukca','fcc','weee','alert','outlineAlert','food','age03','jar12','recycle'];
function paletteContent(cat){
 if(cat==='警示语')return '<div class="lt-preset-grid">'+Object.entries(quickWarnings).map(([k,v])=>'<button data-preset="'+k+'"><strong>'+esc(v[0])+'</strong><small>'+esc(v[1])+'</small></button>').join('')+'</div><p class="lt-palette-note">示例警示语可编辑。多语言组合请使用上方「警示语」。</p>';
 const entries=paletteEntries(),chosen=cat==='常用'?commonMarks.map(k=>entries.find(([id])=>id===k)).filter(Boolean):entries.filter(([,v])=>v.cat===cat);
 return '<div class="lt-palette-grid">'+chosen.map(([k,v])=>'<button data-symbol="'+k+'" title="'+esc(v.note)+'"><span>'+markSvg(k,52,34)+'</span><small>'+esc(v.name)+'</small></button>').join('')+'</div>';
}
function paletteMarkup(cat='常用',mode='inline'){
 return '<div class="lt-palette-tabs">'+paletteCats.map(v=>'<button data-mark-cat="'+v+'" data-palette-mode="'+mode+'" class="'+(v===cat?'is-active':'')+'">'+v+'</button>').join('')+'</div><div class="lt-palette-content">'+paletteContent(cat)+'</div>';
}
const languages={en:'English',de:'Deutsch',fr:'Français',it:'Italiano',es:'Español',pt:'Português',nl:'Nederlands',pl:'Polski',ja:'日本語',zh:'中文'};
const warningTexts={
 electrical:{en:'WARNING: Read the instructions before use. Disconnect power before cleaning. Keep away from water unless the product is rated for such use.'},
 bag:{
 en:'WARNING: To avoid danger of suffocation, keep this bag away from babies and children. This bag is not a toy.',
 de:'WARNUNG: Um Erstickungsgefahr zu vermeiden, diesen Beutel von Babys und Kindern fernhalten. Dieser Beutel ist kein Spielzeug.',
 fr:'AVERTISSEMENT : Pour éviter tout risque de suffocation, tenir ce sac hors de portée des bébés et des enfants. Ce sac n’est pas un jouet.',
 it:'AVVERTENZA: Per evitare il pericolo di soffocamento, tenere questo sacchetto lontano da neonati e bambini. Questo sacchetto non è un giocattolo.',
 es:'ADVERTENCIA: Para evitar el peligro de asfixia, mantenga esta bolsa alejada de bebés y niños. Esta bolsa no es un juguete.',
 pt:'AVISO: Para evitar o risco de asfixia, mantenha este saco longe de bebés e crianças. Este saco não é um brinquedo.',
 nl:'WAARSCHUWING: Houd deze zak uit de buurt van baby’s en kinderen om verstikking te voorkomen. Deze zak is geen speelgoed.',
 pl:'OSTRZEŻENIE: Aby uniknąć niebezpieczeństwa uduszenia, trzymaj tę torbę z dala od niemowląt i dzieci. Ta torba nie jest zabawką.',
 ja:'警告：窒息の危険を避けるため、この袋を乳幼児や子供の手の届かない場所に保管してください。この袋はおもちゃではありません。',
 zh:'警告：为避免窒息危险，请将此袋远离婴幼儿和儿童。本袋不是玩具。'},
 parts:{
 en:'WARNING: CHOKING HAZARD—Small parts. Not for children under 3 yrs.',
 de:'WARNUNG: Erstickungsgefahr durch Kleinteile. Nicht für Kinder unter 3 Jahren geeignet.',
 fr:'ATTENTION : Risque d’étouffement. Petites pièces. Ne convient pas aux enfants de moins de 3 ans.',
 it:'AVVERTENZA: Pericolo di soffocamento. Piccole parti. Non adatto a bambini di età inferiore a 3 anni.',
 es:'ADVERTENCIA: Peligro de asfixia por piezas pequeñas. No apto para menores de 3 años.',
 pt:'AVISO: Perigo de asfixia devido a peças pequenas. Não adequado a crianças com menos de 3 anos.',
 nl:'WAARSCHUWING: Verstikkingsgevaar door kleine onderdelen. Niet geschikt voor kinderen jonger dan 3 jaar.',
 pl:'OSTRZEŻENIE: Ryzyko zadławienia małymi elementami. Nieodpowiednie dla dzieci poniżej 3 lat.',
 ja:'警告：小さな部品による窒息の危険があります。3歳未満の子供には適しません。',
 zh:'警告：小零件可能导致窒息。 不适合3岁以下儿童。'},
 battery:{
 en:'WARNING: Keep button batteries away from children. If swallowed, seek immediate medical attention.',
 de:'WARNUNG: Knopfzellen von Kindern fernhalten. Bei Verschlucken sofort ärztliche Hilfe suchen.',
 fr:'AVERTISSEMENT : Tenir les piles bouton hors de portée des enfants. En cas d’ingestion, consulter immédiatement un médecin.',
 it:'AVVERTENZA: Tenere le pile a bottone lontano dai bambini. In caso di ingestione, consultare immediatamente un medico.',
 es:'ADVERTENCIA: Mantenga las pilas de botón fuera del alcance de los niños. En caso de ingestión, busque atención médica inmediata.',
 pt:'AVISO: Mantenha as pilhas de botão fora do alcance das crianças. Em caso de ingestão, procure assistência médica imediata.',
 nl:'WAARSCHUWING: Houd knoopcellen buiten het bereik van kinderen. Zoek bij inslikken onmiddellijk medische hulp.',
 pl:'OSTRZEŻENIE: Trzymaj baterie guzikowe poza zasięgiem dzieci. W razie połknięcia natychmiast zgłoś się po pomoc medyczną.',
 ja:'警告：ボタン電池を子供の手の届かない場所に保管してください。飲み込んだ場合は直ちに医師の診察を受けてください。',
 zh:'警告：纽扣电池应远离儿童。如误吞，请立即就医。'}
};
const hazardNames={bag:'包装袋窒息提示',parts:'小零件窒息提示',battery:'纽扣电池安全提示'};
function warningBlock(hazard,langs){return langs.filter(k=>warningTexts[hazard]?.[k]).map(k=>warningTexts[hazard][k]).join('\n');}

function renderItem(it,selected,interactive){
  const x=clamp(it.x,0,10000),y=clamp(it.y,0,10000),w=clamp(it.w,.01,10000),h=clamp(it.h,.01,10000);let content='';
  if(it.type==='text'){
    const size=clamp(it.size,1,100), lines=wrap(it.value,w,size,it.bold),lineHeight=size*clamp(it.leading||1.2,.8,3);
    const baseline=(Number.isFinite(it.pdfBaseline)?it.pdfBaseline:size)+(it.vAlign==='middle'?Math.max(0,(h-lines.length*lineHeight)/2):0);
    content='<svg x="0" y="0" width="'+w+'" height="'+h+'" overflow="hidden"><text fill="#111" font-family="Arial, Noto Sans CJK SC, sans-serif" font-size="'+size+'" font-weight="'+(it.bold?700:400)+'" '+(it.role==='special-origin'||it.align==='right'?'text-anchor="end"':it.align==='center'?'text-anchor="middle"':'')+'>'+lines.map((line,i)=>'<tspan x="'+(it.role==='special-origin'||it.align==='right'?w:it.align==='center'?w/2:0)+'" y="'+(baseline+i*lineHeight)+'">'+esc(line)+'</tspan>').join('')+'</text></svg>';
  }else if(it.type==='barcode'){
    const pattern=code128(it.value);
    if(pattern){
      const modules=Array.from(pattern,Number).reduce((a,b)=>a+b,0), unit=w/(modules+20);
      const labelSize=Math.min(clamp(it.size,1,8),h*.28),barHeight=Math.max(1,h-labelSize*1.5);
      let pos=10*unit;
      for(let i=0;i<pattern.length;i++){const bw=Number(pattern[i])*unit;if(i%2===0)content+='<rect x="'+pos+'" y="0" width="'+bw+'" height="'+barHeight+'" fill="#000"/>';pos+=bw;}
      content+='<text x="'+w/2+'" y="'+(h-labelSize*.2)+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="'+labelSize+'" fill="#000">'+esc(it.value)+'</text>';
    }else content='<text x="0" y="3" font-size="2.5" fill="#a33">条码需为非空 ASCII 字符</text>';
  }else if(it.type==='qr'){
    const qr=qrPath(it.value),size=Math.min(w,h);
    content=qr?'<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+qr.size+' '+qr.size+'"><rect width="100%" height="100%" fill="white"/><path d="'+qr.path+'" fill="black" shape-rendering="crispEdges"/></svg>':'<text y="3" font-size="2.5" fill="#a33">二维码内容无效</text>';
  }else if(it.type==='pdfslot'){
    if(interactive)content='<rect width="'+w+'" height="'+h+'" fill="#eef5ff" stroke="#3977b8" stroke-width=".5" stroke-dasharray="1.5 1"/><text x="'+w/2+'" y="'+h/2+'" text-anchor="middle" font-size="3" fill="#275c95">PDF 条码区域</text>';
  }else if(it.type==='image' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(it.value)) {
    content='<image href="'+esc(it.value)+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid meet"/>';
  }else if(it.type==='box')content='<rect x=".25" y=".25" width="'+Math.max(.1,w-.5)+'" height="'+Math.max(.1,h-.5)+'" fill="none" stroke="#111" stroke-width=".5"/>';
  else if(it.type==='line'){
    const end=it.axis==='vertical'?'0 '+h:w+' 0';
    content='<path d="M0 0 L'+end+'" stroke="#111" stroke-width="'+clamp(it.stroke||.45,.05,10)+'"/>';
    if(interactive)content+='<path d="M0 0 L'+end+'" stroke="transparent" stroke-width="2.4" fill="none" pointer-events="stroke"/>';
    if(selected&&interactive)content+='<path d="M0 0 L'+end+'" stroke="#168461" stroke-width=".7" stroke-dasharray="1 1"/>';
  }else if(it.type==='symbol' && (!!extraArt[it.value]||['ecrep','alert','triman','bintri'].includes(it.value))){
    content=extraArt[it.value]?extraMark(it.value,w,h):customMark(it.value,w,h);
  }else if(it.type==='symbol' && markArt[it.value]){content=markSvg(it.value,w,h);
  }else if(it.type==='symbol'){
    const shapes={
      warning:'<path d="M50 7 96 91H4Z" fill="none" stroke="currentColor" stroke-width="7"/><path d="M50 32v27m0 11v8" stroke="currentColor" stroke-width="7"/>',
      up:'<path d="M26 86V26m-16 18 16-18 16 18M74 86V26M58 44l16-18 16 18M8 94h84" fill="none" stroke="currentColor" stroke-width="6"/>',
      dry:'<path d="M8 49Q50 0 92 49Q79 42 66 49Q50 42 34 49Q20 42 8 49ZM50 47v32q0 15 13 10" fill="none" stroke="currentColor" stroke-width="6"/>',
      fragile:'<path d="M28 9h44v25q0 24-22 27Q28 58 28 34ZM50 61v25M30 91h40M53 12l-9 18 12 8-9 15" fill="none" stroke="currentColor" stroke-width="6"/>',
      rep:'<rect x="3" y="19" width="94" height="62" fill="none" stroke="currentColor" stroke-width="5"/><text x="50" y="61" text-anchor="middle" font-family="Arial" font-size="27" font-weight="bold">REP</text>'
    };
    content='<svg width="'+w+'" height="'+h+'" viewBox="0 0 100 100" color="#111">'+(shapes[it.value]||shapes.warning)+'</svg>';
  }
  const border=interactive&&!it.background&&!['line','box'].includes(it.type)?'<rect width="'+w+'" height="'+h+'" fill="transparent" stroke="'+(selected?'#168461':'transparent')+'" stroke-width=".45" stroke-dasharray="1 1"/>':'';
  const boxHit=interactive&&it.type==='box'?'<rect x=".25" y=".25" width="'+Math.max(.1,w-.5)+'" height="'+Math.max(.1,h-.5)+'" fill="none" stroke="transparent" stroke-width="2.4" pointer-events="stroke"/>'+(selected?'<rect width="'+w+'" height="'+h+'" fill="none" stroke="#168461" stroke-width=".65" stroke-dasharray="1 1" pointer-events="none"/>':''):'';

  return '<g '+(interactive&&!it.background?'data-id="'+esc(it.id)+'" ':'')+'transform="translate('+x+' '+y+')">'+content+boxHit+border+'</g>';
}
function resizeOverlay(doc,selected,handle){
  const i=doc.items.find(v=>v.id===selected);if(!i||i.type==='line')return '';
  const r=handle||1,points=[['nw',i.x,i.y],['ne',i.x+i.w,i.y],['sw',i.x,i.y+i.h],['se',i.x+i.w,i.y+i.h]];
  const corners=points.map(([k,x,y])=>'<g data-resize="'+k+'" class="lt-handle lt-handle-'+k+'"><rect x="'+(x-r*1.8)+'" y="'+(y-r*1.8)+'" width="'+(r*3.6)+'" height="'+(r*3.6)+'" fill="transparent"/><rect x="'+(x-r)+'" y="'+(y-r)+'" width="'+(2*r)+'" height="'+(2*r)+'" fill="white" stroke="#168461" stroke-width="'+r*.45+'" pointer-events="none"/></g>').join('');
  return '<g class="lt-resize-overlay">'+corners+'</g>';
}
function svg(doc,selected,interactive,handle){
  return '<svg xmlns="http://www.w3.org/2000/svg" '+(interactive?'class="lt-svg" ':'')+'width="'+doc.w+'mm" height="'+doc.h+'mm" viewBox="0 0 '+doc.w+' '+doc.h+'"><rect width="100%" height="100%" fill="white"/>'+doc.items.map(it=>renderItem(it,it.id===selected,interactive)).join('')+(interactive?resizeOverlay(doc,selected,handle):'')+'</svg>';
}
const fieldNames={
 manufacturerAddress:'制造商地址',manufacturerEmail:'制造商邮箱',euAddress:'欧盟联系人地址',euEmail:'欧盟联系人邮箱',ukAddress:'英国联系人地址',ukEmail:'英国联系人邮箱',importerAddress:'进口商地址',importerEmail:'进口商邮箱',
 title:'标签标题', product:'Product name',model:'Model',brand:'Brand',manufacturer:'Manufacturer',address:'Address',
 email:'Email',phone:'Phone',batch:'Batch / Lot',serial:'Serial number',origin:'Country of origin',
 date:'Production date',eu:'EU responsible person',uk:'UK contact',importer:'Importer',
 material:'Material',size:'Size',care:'Care instructions',warning:'Warning',age:'Age guidance',
 quantity:'Quantity',vol:'Net contents',tur:'Türkiye representative',vat:'VAT number',ingredients:'Ingredients',expiry:'Expiry date',
 fccid:'FCC ID',sku:'SKU',fnsku:'FNSKU',carton:'Carton number',weight:'Gross weight',package:'Packaging instructions',
 voltage:'Rated voltage',power:'Rated power',country:'Market'
};
for(const [key,[label]] of Object.entries(LabelIndustry.fields))if(!fieldNames[key])fieldNames[key]=label;
const examples={product:'Product name here',model:'Model number',brand:'Brand name',manufacturer:'Company name',
 address:'Street, city, postcode, country',email:'contact@example.com',phone:'+00 000 000 000',
 batch:'LOT-001',serial:'SN-001',origin:'China',date:'YYYY-MM-DD',eu:'Company name',
 uk:'Company name',importer:'Company name',material:'Material composition',size:'Size / dimensions',
 care:'Enter care instructions',warning:'Enter applicable warning',age:'Enter age guidance',
 quantity:'1 pc',vol:'100 ml',tur:'Name: Company name\nAddress: Street, city, Türkiye\nEmail: contact@example.com',vat:'Enter VAT number',ingredients:'Enter ingredients',expiry:'YYYY-MM-DD',sku:'SKU-001',
 fccid:'Enter certified ID',fnsku:'X001234567',carton:'1 / 1',weight:'1 kg',package:'Enter packaging instructions',
 voltage:'Enter rating',power:'Enter rating',country:'Enter market'};
const titles=['Product information','Manufacturer information','Product traceability','Brand information','Serial number','EU contact information','UK contact information','Manufacturer and importer','EU and UK contacts','Importer information','Electrical rating','Power adapter','Product traceability','Product warning','Battery information','Textile information','Garment information','Footwear information','Home textile information','Toy information','Toy traceability','Product contact information','Packaging information','Cosmetic information','Personal care information','Responsible person','Packaging information','Carton information','Batch information','Product barcode','SKU barcode','Product information'];
const catalog=[
 ['通用','通用产品信息',100,100,'manufacturer address email product batch serial date origin'],
 ['通用','紧凑制造商标签',70,40,'manufacturer address email'],
 ['通用','产品型号与批次',70,50,'product model batch date origin'],
 ['通用','品牌与产品信息',80,60,'brand product model manufacturer origin'],
 ['通用','序列号追踪',70,40,'product model serial batch'],
 ['责任人','欧盟责任人联系信息',100,60,'eu address email phone'],
 ['责任人','英国联系信息',70,50,'uk address email'],
 ['责任人','制造商与进口商',100,100,'product manufacturer address importer email'],
 ['责任人','欧盟与英国联系信息',100,100,'product eu uk address email'],
 ['责任人','进口商信息',70,40,'importer address email'],
 ['电子电器','电子产品铭牌',100,60,'product model voltage power manufacturer origin'],
 ['电子电器','电源适配器信息',70,50,'product model voltage power manufacturer'],
 ['电子电器','电子产品追踪标签',100,100,'product model serial batch manufacturer address'],
 ['电子电器','电子产品警示信息',100,70,'product model warning manufacturer email'],
 ['电子电器','电池产品信息',100,70,'product model voltage batch manufacturer warning'],
 ['纺织服装','纺织成分标签',70,60,'product material size care origin'],
 ['纺织服装','服装信息标签',100,100,'brand product size material care manufacturer'],
 ['纺织服装','鞋类信息标签',80,60,'product size material origin importer'],
 ['纺织服装','家纺信息标签',100,70,'product material care manufacturer origin'],
 ['玩具与儿童','玩具产品信息',100,100,'product model batch manufacturer address warning'],
 ['玩具与儿童','玩具追踪信息',100,70,'product model batch date manufacturer origin'],
 ['玩具与儿童','儿童产品联系信息',100,100,'product manufacturer address importer email'],
 ['玩具与儿童','玩具包装提示',100,70,'product age warning package importer'],
 ['美妆个护','化妆品基础信息',100,100,'product brand vol ingredients batch expiry'],
 ['美妆个护','个护产品标签',100,100,'product manufacturer address batch warning'],
 ['美妆个护','化妆品责任人信息',100,100,'product eu address email batch'],
 ['包装与物流','包装信息标签',70,50,'product package origin quantity'],
 ['包装与物流','外箱信息标签',100,100,'product sku carton quantity weight'],
 ['包装与物流','批次与日期标签',70,40,'product batch date expiry'],
 ['包装与物流','商品条码标签',70,20,'fnsku'],
 ['包装与物流','SKU 条码标签',70,30,'sku'],
 ['包装与物流','产品名称与条码',100,50,'product sku']
];
const advanced=[
 ['欧盟信息 + CE 示例',100,100,'manufacturer address email product model batch origin',['ce'],'bag',['en','de','fr']],
 ['欧盟电子产品 + WEEE',100,100,'manufacturer address email product model serial eu',['ce','weee'],'bag',['en','de','fr','it','es']],
 ['英国电子产品信息',100,100,'manufacturer address product model serial uk',['ukca','weee'],'bag',['en']],
 ['美国产品信息 + FCC ID',100,100,'manufacturer product model serial fccid origin',[],'bag',['en']],
 ['欧英电子产品组合',100,150,'manufacturer address email product model eu uk',['ce','ukca','weee'],'bag',['en','de','fr','it','es','pt','nl','pl']],
 ['欧盟玩具小零件提示',100,100,'manufacturer address product batch eu',['ce'],'parts',['en','de','fr','it','es']],
 ['美国玩具信息与提示',100,100,'manufacturer address product batch date',[],'parts',['en']],
 ['含纽扣电池产品提示',100,100,'manufacturer product model batch',['ce','weee'],'battery',['en','de','fr','it','es']],
 ['欧盟包装多语言提示',100,150,'manufacturer address email product eu',[],'bag',['en','de','fr','it','es','pt','nl','pl']],
 ['英国产品包装提示',100,100,'manufacturer address product uk',[],'bag',['en']],
 ['日英中包装提示',100,100,'manufacturer product model origin',[],'bag',['ja','en','zh']],
 ['电子产品标志组合',100,100,'manufacturer product model serial',['ce','ukca','weee'],'battery',['en','de','fr']],
 ['美国 SDoC 信息示例',100,100,'manufacturer address product model serial',['fcc'],'bag',['en']],
 ['欧盟进口商与包装提示',100,100,'manufacturer address email importer product',['ce'],'bag',['en','de','fr','it','es']],
 ['美国产品批次与警示',100,100,'manufacturer product model batch serial',[],'parts',['en','es']],
 ['欧盟电子设备追踪',100,150,'manufacturer address email product serial batch date eu',['ce','weee'],'battery',['en','de','fr','it','es','pt']]
];
for(const a of advanced)catalog.push(['多国组合',a[0],a[1],a[2],a[3]]);
const specialIndex=catalog.length;
catalog.push(['包装与物流','速卖通包装标签 · 双列表格',100,100,'manufacturer address email product batch serial eu date warning origin']);
const textileIndex=catalog.length;
catalog.push(['纺织服装','跨境纺织品 · 欧英土多国组合',100,100,'manufacturer address batch email eu tur importer material size care sku origin']);
const rollerIndex=catalog.length;
catalog.push(['电子电器','小标签可编辑',65,40,'manufacturer address batch voltage power CE WEEE']);
const platformPresets=new Map();
for(const [platform,name,base] of [
  ['Temu','Temu · 包装信息与批次',26],
  ['SHEIN','SHEIN · 服装成分与洗护',16],
  ['TikTok Shop','TikTok Shop · 产品与 SKU',31],
  ['速卖通','速卖通 · 制造商与责任人',specialIndex],
  ['Amazon','Amazon · FNSKU 条码',29]
]){
  const index=catalog.length,source=catalog[base];
  catalog.push([source[0],name,source[2],source[3],source[4]]);
  platformPresets.set(index,{platform,base});
}
const industryStart=catalog.length;
for(const t of LabelIndustry.templates)catalog.push([t.category,t.name,t.w,t.h,t.type+' '+t.keys.join(' ')]);
function makeIndustry(index){
  const t=LabelIndustry.templates[index-industryStart],items=[];
  const add=(type,x,y,w,h,value,size,extra={})=>{const i={...element(type,x,y,w,h,value,size),...extra};items.push(i);return i;};
  add('box',1,1,t.w-2,t.h-2,'',1,{role:'industry-frame'});
  add('text',3,3,t.w-6,8,t.name,3.7,{role:'industry-title',bold:true});
  t.keys.forEach((key,row)=>{
    const [label,value]=LabelIndustry.fields[key];
    add('line',0,0,1,.1,'',1,{role:'industry-rule',row,axis:'horizontal'});
    add('text',0,0,1,1,label+':',2.7,{role:'industry-label',row,bold:true});
    add('text',0,0,1,1,value,2.7,{role:'industry-value',row,key,entry:value,prefix:''});
  });
  const doc={templateId:index,name:t.name,category:t.category,w:t.w,h:t.h,industry:true,industryIndex:index-industryStart,productType:t.type,items};
  arrangeIndustry(doc);return doc;
}
function arrangeIndustry(doc){
  const rows=doc.items.filter(i=>i.role==='industry-value').sort((a,b)=>a.row-b.row);
  if(!rows.length)return;
  const t=LabelIndustry.templates[doc.industryIndex],stack=t?.layout==='stack',m=3,top=13,available=doc.h-top-m;
  let size=stack?3:2.8,heights=[],split=doc.w*.34;
  const labelFor=row=>doc.items.find(i=>i.role==='industry-label'&&i.row===row);
  for(let n=0;n<50;n++){
    heights=rows.map(v=>{
      const label=labelFor(v.row)?.value||'';
      if(stack)return (wrap(label,doc.w-2*m-3,size,true).length+wrap(v.value,doc.w-2*m-3,size,false).length)*size*1.2+2.2;
      return Math.max(wrap(label,split-m-3,size,true).length,wrap(v.value,doc.w-split-m-3,size,false).length)*size*1.2+2.2;
    });
    if(heights.reduce((a,b)=>a+b,0)<=available||size<=1.4)break;size-=.04;
  }
  const extra=Math.max(0,(available-heights.reduce((a,b)=>a+b,0))/rows.length);
  let y=top;
  rows.forEach((v,n)=>{
    const h=heights[n]+extra,label=labelFor(v.row),rule=doc.items.find(i=>i.role==='industry-rule'&&i.row===v.row);
    if(rule)Object.assign(rule,{x:m,y,w:doc.w-2*m,h:.1});
    if(stack){
      const lh=Math.min(h-1,wrap(label?.value||'',doc.w-2*m-3,size,true).length*size*1.2+1);
      if(label)Object.assign(label,{x:m+1,y:y+1,w:doc.w-2*m-2,h:lh,size});
      Object.assign(v,{x:m+1,y:y+1+lh,w:doc.w-2*m-2,h:Math.max(1,h-lh-1.5),size});
    }else{
      if(label)Object.assign(label,{x:m+1,y:y+1,w:split-m-2,h:h-1.5,size});
      Object.assign(v,{x:split+1,y:y+1,w:doc.w-m-split-1,h:h-1.5,size});
    }
    y+=h;
  });
}
function arrangeDesigned(doc){
  for(const i of doc.items){
    if(!i.layoutBox)continue;
    const [x,y,w,h]=i.layoutBox,sx=doc.w/100,sy=doc.h/100;
    Object.assign(i,{x:x*sx,y:y*sy,w:w*sx,h:h*sy});
    if(i.type==='text'&&i.layoutFont)fitSpecialText(i,i.layoutFont*(doc.reworked?sx:Math.min(sx,sy)));
  }
}
function makeDesigned(index){
  const [category,name,w,h,keys]=catalog[index]||catalog[0],doc={templateId:index,category,name,w,h,design:true,table:true,reworked:index!==textileIndex,items:[]};
  const fields=keys.split(' '),used=new Set();
  const add=(type,value,x,y,bw,bh,fs=0,opts={})=>{
    const i=element(type,0,0,1,1,value,fs||3);
    i.layoutBox=[x,y,bw,bh];if(fs)i.layoutFont=fs;
    Object.assign(i,opts);doc.items.push(i);return i;
  };
  const t=(value,x,y,bw,bh,fs=2.7,opts={})=>add('text',value,x,y,bw,bh,fs,opts);
  const box=(x,y,bw,bh)=>add('box','',x,y,bw,bh);
  const line=(x,y,bw,bh)=>add('line','',x,y,bw,bh,0,{axis:bh>bw?'vertical':'horizontal',stroke:.3});
  const sym=(key,x,y,bw,bh)=>add('symbol',key,x,y,bw,bh);
  const field=(key,x,y,bw,bh,fs=2.7,opts={})=>{
    used.add(key);const value=(key==='warning'?warningTexts[index===14?'battery':index===19||index===22?'parts':'bag'].en:examples[key])||'Enter '+(fieldNames[key]||key);
    return t(value,x,y,bw,bh,fs,{key,entry:value,prefix:'',...opts});
  };
  const label=(key,x,y,bw,bh,fs=2.5)=>t((fieldNames[key]||key)+':',x,y,bw,bh,fs,{bold:true});
  const title=(value,x=2,y=2,bw=96,bh=8)=>{box(x,y,bw,bh);t(value,x+2,y+.8,bw-4,bh-1.6,3.5,{bold:true});};
  const rows=(list,x,y,bw,bh,split=32,fs=2.7)=>{
    if(!list.length)return;
    box(x,y,bw,bh);line(x+bw*split/100,y,.1,bh);
    const rh=bh/list.length;
    list.forEach((key,n)=>{
      const yy=y+n*rh;if(n)line(x,yy,bw,.1);
      label(key,x+1,yy+.45,bw*split/100-2,rh-.9,fs);
      field(key,x+bw*split/100+1,yy+.45,bw*(100-split)/100-2,rh-.9,fs);
    });
  };
  const tiles=(list,x,y,bw,bh,cols=2,fs=2.6)=>{
    if(!list.length)return;
    const nr=Math.ceil(list.length/cols),cw=bw/cols,rh=bh/nr;
    list.forEach((key,n)=>{
      const xx=x+(n%cols)*cw,yy=y+Math.floor(n/cols)*rh;
      box(xx,yy,cw,rh);
      t((fieldNames[key]||key)+':',xx+1,yy+.5,cw-2,Math.min(3.5,rh*.35),2.1,{bold:true});
      field(key,xx+1,yy+Math.min(3.5,rh*.35)+.7,cw-2,Math.max(1,rh-Math.min(3.5,rh*.35)-1.2),fs);
    });
  };
  const block=(heading,list,x,y,bw,bh,fs=2.55)=>{
    if(!list.length)return;
    box(x,y,bw,bh);const head=Math.min(6,bh*.19);
    line(x,y+head,bw,.1);t(heading,x+1.2,y+.5,bw-2.4,head-1,2.6,{bold:true});
    const each=(bh-head-1.4)/list.length;
    list.forEach((key,n)=>{
      const yy=y+head+.7+n*each;
      t((fieldNames[key]||key)+':',x+1.2,yy,bw-2.4,Math.min(each*.38,3.3),2.15,{bold:true});
      field(key,x+1.2,yy+Math.min(each*.38,3.3),bw-2.4,Math.max(1,each-Math.min(each*.38,3.3)-.2),fs);
    });
  };
  const warning=(hazard,langs,x,y,bw,bh)=>{
    const list=langs.filter(k=>warningTexts[hazard]?.[k]);if(!list.length)return;
    box(x,y,bw,bh);
    const top=4; t('WARNING / 警示',x+1,y+.5,bw-2,top,2.35,{bold:true});line(x,y+top+1,bw,.1);
    const cols=list.length>3?2:1,rows=Math.ceil(list.length/cols),cw=bw/cols,each=(bh-top-2)/rows;
    if(cols===2)line(x+cw,y+top+1,.1,bh-top-1);
    list.forEach((lang,n)=>t(warningTexts[hazard][lang],x+(n%cols)*cw+1,y+top+1.5+Math.floor(n/cols)*each,cw-2,each-.25,2.25,{lang}));
  };
  const marks=(list,x,y,bw,bh)=>{
    const each=bw/Math.max(1,list.length);
    list.forEach((m,n)=>sym(m,x+n*each+.7,y+.5,each-1.4,bh-1));
  };
  if(index===textileIndex){
    const x=1.5,bw=97;box(x,2,bw,39);
    const rowY=[2,8.5,15,21.5,31,41];for(const y of rowY.slice(1,-1))line(x,y,bw,.1);
    line(31.5,2,.1,39);
    t('Manufacturer\nÜretici',2.5,2.5,28,5.5,2.7,{bold:true});field('manufacturer',32.5,2.6,65,5.3,2.6);
    t('Address\nAdres',2.5,9,28,5.5,2.7,{bold:true});field('address',32.5,9,65,5.5,2.5);
    line(53,15,.1,6.5);line(75,15,.1,6.5);
    t('Batch / Parti',2.5,15.5,28,5.5,2.6,{bold:true});field('batch',32.5,15.5,19,5.5,2.5);
    t('E-mail',54,15.5,20,5.5,2.6,{bold:true});field('email',76,15.5,21.5,5.5,2.3);
    sym('ecrep',5,23,22,6.5);t('Name: EU company\nAddress: EU address\nEmail: contact@example.com',32.5,22,65,8.5,2.45,{key:'eu',entry:'Name: EU company\nAddress: EU address\nEmail: contact@example.com',prefix:''});
    sym('turrep',5,32.5,22,6.5);t('Ad: Türkiye company\nAdres: Türkiye address\nEmail: contact@example.com',32.5,31.5,65,9,2.45,{key:'tur',entry:'Ad: Türkiye company\nAdres: Türkiye address\nEmail: contact@example.com',prefix:''});
    box(1.5,41,97,41);line(52,41,.1,41);
    sym('alert',2.5,42,7,7);t(quickWarnings.bag[1],10,41.7,40.5,10,2.15,{bold:true});
    t('UYARI: Boğulma tehlikesini önlemek için bu plastik torbayı bebeklerden ve çocuklardan uzak tutun. Bu torba oyuncak değildir.',2.5,52,48,8.5,2.05,{bold:true});
    t('For EU\nImporter: EU company\nAddress: EU address\nElectronic address: contact@example.com\nFor UK\nImporter: UK company\nAddress: UK address',2.5,61,48,13.5,2.05,{key:'importer',entry:'For EU\nImporter: EU company\nAddress: EU address\nElectronic address: contact@example.com\nFor UK\nImporter: UK company\nAddress: UK address',prefix:''});
    sym('triman',2.5,75,7,6);t('FR · ÉLÉMENTS D’EMBALLAGE À SÉPARER ET À DÉPOSER DANS LE BAC DE TRI',10,75,40,6,1.7,{bold:true});
    t('L',54,42,43,4.5,4.2,{bold:true,align:'center',key:'size',entry:'L',prefix:''});
    marks(['wash30','noBleach','tumble','ironLow','noDryClean'],54,47,43,6);
    t('Wash at 30°C',54,53,43,2,1.7,{key:'care',entry:'Wash at 30°C',prefix:''});
    t('Composition: 88% Polyester, 12% Elastane\nZusammensetzung: 88% Polyester, 12% Elasthan\nComposition : 88% Polyester, 12% Élasthanne\nComposizione: 88% Poliestere, 12% Elastan\nComposición: 88% Poliéster, 12% Elastano\nSammansättning: 88% Polyester, 12% Elastan',54,55.5,43,15.5,2.0,{bold:true,key:'material',entry:'Composition: 88% Polyester, 12% Elastane\nZusammensetzung: 88% Polyester, 12% Elasthan\nComposition : 88% Polyester, 12% Élasthanne\nComposizione: 88% Poliestere, 12% Elastan\nComposición: 88% Poliéster, 12% Elastano\nSammansättning: 88% Polyester, 12% Elastan',prefix:''});
    box(65,72,22,6);t('QR 预留区',66,72.6,20,4.8,2,{align:'center'});
    t('VAT No. / Número de IVA:',54,78.5,29,3,1.9,{bold:true});field('vat',83,78.5,14,3,1.9);
    box(1.5,84,64,14.5);
    t('2 pcs',3,84.5,10,3,2.1);t('条码示例',15,84.5,29,3,1.7);t('Rows 9 mm',48,84.5,16,3,1.8);
    add('barcode','1234567890',3,88,60,9,1.8,{key:'sku',entry:'1234567890',prefix:''});
    sym('triman',68,84.5,8,8);t('分类投放 / FR',77,85,21,6,2.1,{bold:true});
    t('Made in China',69,93,29,5,3.3,{bold:true,align:'right',key:'origin',entry:'Made in China',prefix:''});
    arrangeDesigned(doc);return doc;
  }
  // Product-specific layouts. Each field remains an independent editable object.
  const R=(s,weight=0)=>['rows',s,weight], C=(s,weight=0)=>['contact',s,weight],
    W=(s,weight=0)=>['warning',s,weight], M=(s,weight=0)=>['marks',s,weight],
    T=(s,weight=0)=>['text',s,weight], G=(s,weight=0)=>['grid',s,weight],
    B=(s,weight=0)=>['barcode',s,weight], S=(a,b,weight=0)=>['split',[a,b],weight];
  const plans=[
    ['PRODUCT INFORMATION',R('manufacturer address email'),R('product model batch serial date origin')],
    ['MANUFACTURER',R('manufacturer address email')],
    ['PRODUCT / LOT',R('product model'),R('batch date origin')],
    ['BRAND & PRODUCT',G('brand product'),R('model manufacturer origin')],
    ['SERIAL TRACEABILITY',R('product model'),G('serial batch')],
    ['EU CONTACT',R('product'),C('eu'),R('phone')],
    ['UK CONTACT',R('product'),C('uk')],
    ['MANUFACTURER / IMPORTER',R('product'),C('manufacturer'),C('importer')],
    ['EU / UK CONTACTS',R('product'),C('eu'),C('uk')],
    ['IMPORTER',C('importer')],
    ['ELECTRICAL RATING',R('product model'),G('voltage power'),C('manufacturer'),R('origin')],
    ['POWER ADAPTER',R('product model'),G('voltage power'),C('manufacturer')],
    ['DEVICE TRACEABILITY',R('product model'),G('serial batch'),C('manufacturer'),R('date origin')],
    ['ELECTRICAL SAFETY',R('product model'),W('electrical en'),C('manufacturer')],
    ['BATTERY INFORMATION',R('product model voltage batch'),C('manufacturer'),W('battery en')],
    ['TEXTILE COMPOSITION',R('product size'),T('material'),M('wash30 noBleach ironLow'),R('care origin')],
    ['GARMENT LABEL',G('brand size'),R('product'),T('material'),M('wash30 noBleach tumble ironLow noDryClean'),R('care manufacturer origin')],
    ['FOOTWEAR LABEL',R('product size'),T('material'),C('importer'),R('origin')],
    ['HOME TEXTILE',R('product'),T('material'),M('wash30 noBleach ironLow'),R('care manufacturer origin')],
    ['TOY PRODUCT INFORMATION',R('product model batch'),C('manufacturer'),W('parts en')],
    ['TOY TRACEABILITY',R('product model batch date origin'),C('manufacturer')],
    ['CHILDREN’S PRODUCT CONTACT',R('product'),C('manufacturer'),C('importer')],
    ['TOY PACKAGING',R('product age'),W('parts en'),R('package'),C('importer')],
    ['COSMETIC PRODUCT',G('brand vol'),R('product'),T('ingredients'),G('batch expiry')],
    ['PERSONAL CARE',R('product batch'),C('manufacturer'),W('electrical en')],
    ['COSMETIC RESPONSIBLE PERSON',R('product batch'),C('eu'),T('ingredients'),M('jar12')],
    ['PACKAGE DETAILS',R('product quantity origin'),T('package')],
    ['CARTON LABEL',R('product sku'),G('carton quantity weight'),R('origin'),B('sku')],
    ['BATCH / DATE',R('product batch date expiry')],
    ['PRODUCT BARCODE',B('fnsku')],
    ['SKU BARCODE',B('sku')],
    ['PRODUCT / BARCODE',R('product'),B('sku')],
    ['EU PRODUCT LABEL',R('product model batch'),C('manufacturer'),M('ce'),W('bag en de fr'),R('origin')],
    ['EU ELECTRICAL / WEEE',R('product model serial'),C('manufacturer'),C('eu'),M('ce weee'),W('bag en de fr it es')],
    ['UK ELECTRICAL',R('product model serial'),C('manufacturer'),C('uk'),M('ukca weee'),W('bag en')],
    ['US / FCC ID',R('product model serial fccid origin'),C('manufacturer'),W('bag en')],
    ['EU / UK ELECTRICAL',R('product model'),C('manufacturer'),S(['eu'],['uk']),M('ce ukca weee'),W('bag en de fr it es pt nl pl')],
    ['EU TOY LABEL',R('product batch'),C('manufacturer'),C('eu'),M('ce'),W('parts en de fr it es')],
    ['US TOY LABEL',R('product batch date'),C('manufacturer'),W('parts en')],
    ['BUTTON CELL SAFETY',R('product model batch'),C('manufacturer'),M('ce weee'),W('battery en de fr it es')],
    ['EU PACKAGING / LANGUAGES',R('product'),C('manufacturer'),C('eu'),M('infoTriSingle'),W('bag en de fr it es pt nl pl')],
    ['UK PACKAGING',R('product'),C('manufacturer'),C('uk'),W('bag en')],
    ['JAPAN / EN / CN PACKAGING',R('product model origin'),W('bag ja en zh')],
    ['ELECTRICAL MARKS',R('product model serial'),M('ce ukca weee'),W('battery en de fr')],
    ['US / SDoC INFORMATION',R('product model serial'),C('manufacturer'),C('importer'),W('bag en')],
    ['EU IMPORTER / PACKAGING',R('product'),C('manufacturer'),C('importer'),M('infoTriMulti'),W('bag en de fr it es')],
    ['US TRACEABILITY / WARNING',R('product model batch serial'),C('manufacturer'),W('parts en es')],
    ['EU ELECTRONIC TRACEABILITY',R('product serial batch date'),C('manufacturer'),C('eu'),M('ce weee'),W('battery en de fr it es pt')]
  ];
  // Barcode labels use the full printable width and height.
  if(index===29||index===30){
    const k=index===29?'fnsku':'sku',v=examples[k];
    add('barcode',v,2,5,96,90,5,{key:k,entry:v,prefix:''});
    arrangeDesigned(doc);return doc;
  }
  const plan=plans[index]||plans[0];
  const sample={
    manufacturer:'Manufacturer Co., Ltd.',address:'Street, city, postcode, country',
    eu:'Name: EU company\nAddress: Street, city, postcode, country\nEmail: contact@example.com',
    uk:'Name: UK company\nAddress: Street, city, postcode, United Kingdom\nEmail: contact@example.com',
    importer:'Name: Importer company\nAddress: Street, city, postcode, country\nEmail: contact@example.com',
    material:'Composition: 100% cotton',care:'Wash at 30°C. Follow the care symbols.',
    size:'M',vol:'100 ml',sku:'SKU-001',ingredients:'Enter the full ingredient list in the required order.',
    package:'Material: Paper\nComponent: Outer carton\nFollow local sorting instructions.',
    voltage:'Enter rated voltage',power:'Enter rated power',fccid:'Enter assigned FCC ID'
  };
  const val=(k,x,y,bw,bh,fs=3.1)=>{
    const value=sample[k]||examples[k]||k;
    return t(value,x,y,bw,bh,fs,{key:k,entry:value,prefix:'',vAlign:'middle'});
  };
  const lab=(s,x,y,bw,bh,fs=2.75)=>t(s,x,y,bw,bh,fs,{bold:true,vAlign:'middle'});
  const keyLabel=k=>({manufacturer:'Manufacturer',product:'Product name',model:'Model',batch:'Batch / Lot',serial:'Serial No.',date:'Production date',expiry:'Expiry date',origin:'Origin',voltage:'Voltage',power:'Power',sku:'SKU',fccid:'FCC ID',carton:'Carton',weight:'Gross weight',quantity:'Quantity',age:'Age',care:'Care',phone:'Phone',email:'E-mail'})[k]||fieldNames[k]||k;
  const partsOf=s=>String(s).split(' ').filter(Boolean);
  const weight=(kind,s)=>{
    if(kind==='rows')return partsOf(s).reduce((a,k)=>a+(k==='address'?1.65:1),0);
    if(kind==='contact')return 3.2;
    if(kind==='warning')return 1.8+Math.ceil((partsOf(s).length-1)/2)*1.3;
    if(kind==='marks')return 1.8;
    if(kind==='text')return 3.2;
    if(kind==='grid')return 1.9;
    if(kind==='barcode')return 3;
    if(kind==='split')return 3.5;
    return 1;
  };
  const draw=(kind,s,x,y,bw,bh)=>{
    if(kind==='rows'){
      const list=partsOf(s),unit=bh/list.reduce((a,k)=>a+(k==='address'?1.65:1),0);
      const cut=bw*.32;
      box(x,y,bw,bh);line(x+cut,y,.1,bh);
      let yy=y;
      for(const k of list){
        const h=unit*(k==='address'?1.65:1);
        if(yy>y+.01)line(x,yy,bw,.1);
        lab(keyLabel(k),x+.9,yy+.35,cut-1.8,h-.7,3.05);
        val(k,x+cut+1,yy+.35,bw-cut-2,h-.7,3.05);
        yy+=h;
      }
    }else if(kind==='grid'){
      const list=partsOf(s),cw=bw/list.length;
      list.forEach((k,n)=>{
        const xx=x+n*cw;box(xx,y,cw,bh);
        lab(keyLabel(k),xx+1,y+.45,cw-2,bh*.36,2.6);
        val(k,xx+1,y+bh*.4,cw-2,bh*.56,3.2);
      });
    }else if(kind==='contact'){
      const k=s,mark=k==='eu'?'ecrep':k==='uk'?'ukrep':null;
      box(x,y,bw,bh);
      const split=bw*.24;line(x+split,y,.1,bh);
      if(mark)sym(mark,x+1,y+bh*.28,split-2,bh*.44);
      else lab(k==='importer'?'Importer':'Manufacturer',x+1,y+bh*.12,split-2,bh*.76,3.05);
      const region=k==='eu'?'EU':k==='uk'?'UK':k==='importer'?'Importer':'Manufacturer';
      const nameKey=k==='manufacturer'?'manufacturer':k;
      const contactFields=[
        [nameKey,region+' company name',k==='manufacturer'?'Manufacturer Co., Ltd.':region+' company'],
        [k+'Address',region+' address',k==='uk'?'Street, city, postcode, United Kingdom':'Street, city, postcode, country'],
        [k+'Email',region+' email','contact@example.com']
      ];
      let yy=y;
      contactFields.forEach(([id,caption,value],n)=>{
        const rh=bh*([.26,.45,.29][n]);
        if(n)line(x+split,yy,bw-split,.1);
        const labelW=Math.min((bw-split)*.28,17);
        line(x+split+labelW,yy,.1,rh);
        lab(['Name','Address','E-mail'][n],x+split+.8,yy+.3,labelW-1.6,rh-.6,2.6);
        t(value,x+split+labelW+.8,yy+.3,bw-split-labelW-1.6,rh-.6,2.85,
          {key:id,entry:value,prefix:'',vAlign:'middle'});
        yy+=rh;
      });
    }else if(kind==='warning'){
      const [hazard,...langs]=partsOf(s),list=langs.filter(l=>warningTexts[hazard]?.[l]);
      box(x,y,bw,bh);
      const icon=Math.min(bh*.22,bw*.12),head=Math.min(5,bh*.19);
      sym('alert',x+1,y+.45,icon,head-.6);
      lab('WARNING',x+icon+2,y+.35,bw-icon-3,head-.7,2.6);
      line(x,y+head,bw,.1);
      const cols=list.length>3?2:1,nr=Math.ceil(list.length/cols),cw=bw/cols,rh=(bh-head)/nr;
      if(cols===2)line(x+cw,y+head,.1,bh-head);
      list.forEach((l,n)=>{
        const yy=y+head+Math.floor(n/cols)*rh,xx=x+n%cols*cw;
        if(Math.floor(n/cols))line(xx,yy,cw,.1);
        t(warningTexts[hazard][l],xx+1,yy+.4,cw-2,rh-.8,2.55,{lang:l,bold:true});
      });
    }else if(kind==='marks'){
      box(x,y,bw,bh);const list=partsOf(s),cw=bw/list.length;
      list.forEach((m,n)=>{
        if(n)line(x+n*cw,y,.1,bh);
        const iw=Math.min(cw-3,28),ih=Math.min(bh-1.2,14);
        sym(m,x+n*cw+(cw-iw)/2,y+(bh-ih)/2,iw,ih);
      });
    }else if(kind==='text'){
      const heading=keyLabel(s);box(x,y,bw,bh);
      const head=Math.min(5,bh*.28);lab(heading,x+1,y+.3,bw-2,head-.6,2.65);
      line(x,y+head,bw,.1);val(s,x+1,y+head+.45,bw-2,bh-head-.9,3.1);
    }else if(kind==='barcode'){
      const value=examples[s]||'1234567890';box(x,y,bw,bh);
      const head=bh*.17;lab(keyLabel(s),x+1,y+.2,bw-2,head-.4,2.5);
      add('barcode',value,x+2,y+head+.4,bw-4,bh-head-1,2.5,{key:s,entry:value,prefix:''});
    }else if(kind==='split'){
      const [left,right]=s;
      draw('contact',left[0],x,y,bw/2,bh);
      draw('contact',right[0],x+bw/2,y,bw/2,bh);
    }
  };
  const sectionWeights=plan.slice(1).map(([kind,s,wt])=>wt||weight(kind,s));
  const total=sectionWeights.reduce((a,b)=>a+b,0);
  const margin=1.7,head=Math.min(8,Math.max(4,100*3.8/h)),gap=.9;
  // A narrow title band leaves most of the label for print content.
  box(margin,margin,100-2*margin,head);
  lab(plan[0],margin+1,margin+.35,98-2*margin,head-.7,3.7);
  const start=margin+head+gap,available=100-margin-start-gap*(plan.length-2);
  let yy=start;
  plan.slice(1).forEach(([kind,s],n)=>{
    const bh=available*sectionWeights[n]/total;
    draw(kind,s,margin,yy,100-2*margin,bh);yy+=bh+gap;
  });
  arrangeDesigned(doc);return doc;
}

function makeRollerLabel(){
  const doc={templateId:rollerIndex,category:'电子电器',name:'小标签可编辑',w:65,h:40,design:true,reworked:true,items:[]};
  function add(type,value,x,y,w,h,fs,opts={}){
    const i=element(type,0,0,1,1,value,fs||3);
    i.layoutBox=[x,y,w,h];if(fs)i.layoutFont=fs;
    Object.assign(i,opts);doc.items.push(i);return i;
  }
  const label=(v,x,y,w,h,fs)=>add('text',v,x,y,w,h,fs,{vAlign:'middle'});
  const field=(key,v,x,y,w,h,fs)=>add('text',v,x,y,w,h,fs,{key,entry:v,prefix:'',vAlign:'middle'});
  label('Manufacturer:',2.5,5,28.5,11,3.8);
  field('manufacturer','Company name',32,4,65,14,3.8);
  label('Address:',2.5,31,16.5,10,3.8);
  field('address','Street address\nCity, postcode\nCountry',20,23,54,43,3.8);
  add('symbol','weee',79,20,19,38,0);
  add('symbol','ce',77.5,63,20.5,23,0);
  label('Batch number:',3,74,31,11,3.8);
  field('batch','Batch / lot',36,74,38,11,3.8);
  label('Power Supply:',3,87,25,11,3.8);
  field('voltage','DC 12V–24V',29,87,32,11,3.8);
  // The direct-current sign is composed of editable line elements.
  add('line','',64,90,10,.1,0,{axis:'horizontal',stroke:.45});
  for(let n=0;n<3;n++)add('line','',64+n*3.5,94,2.5,.1,0,{axis:'horizontal',stroke:.45});
  arrangeDesigned(doc);return doc;
}

function makeTemplate(index){
  if(index>=industryStart&&index<industryStart+LabelIndustry.templates.length)return makeIndustry(index);
  if(platformPresets.has(index)){
    const preset=platformPresets.get(index),doc=makeTemplate(preset.base);
    doc.templateId=index;doc.name=catalog[index][1];doc.platform=preset.platform;return doc;
  }
  if(index===rollerIndex)return makeRollerLabel();
  if(index===specialIndex)return makeSpecial();
  return makeDesigned(index>=0&&index<catalog.length?index:0);
}
function makeSpecial(){
  const doc={templateId:specialIndex,category:'包装与物流',name:'速卖通包装标签 · 双列表格',w:100,h:100,special:true,table:true,items:[]};
  const labels=['Manufacturer','Manufacturer Address','Manufacturer E-mail','Product name','Batch Number','Serial Number:','EC REP','Date of production'];
  const keys=['manufacturer','address','email','product','batch','serial','eu','date'];
  const values=['Company name','Street, city, postcode, country','contact@example.com','Product name','LOT-001','SN-001','Name: EU company\nAddress: Street, city, postcode, country\nEmail: contact@example.com','YYYY-MM-DD'];
  const box=element('box',0,0,1,1,'',1);box.role='special-frame';doc.items.push(box);
  const split=element('line',0,0,.1,1,'',1);split.axis='vertical';split.role='special-split';doc.items.push(split);
  labels.forEach((label,row)=>{
    if(row){const line=element('line',0,0,1,.1,'',1);line.axis='horizontal';line.role='special-rule';line.row=row;doc.items.push(line);}
    const l=element(row===6?'symbol':'text',0,0,1,1,row===6?'ecrep':label,3);l.role='special-label';l.row=row;l.bold=true;doc.items.push(l);
    const v=element('text',0,0,1,1,values[row],3);v.role='special-value';v.bold=true;v.row=row;v.key=keys[row];v.entry=values[row];v.prefix='';doc.items.push(v);
  });
  for(const [type,value,role] of [
    ['symbol','alert','special-alert'],['text','WARNING: To avoid danger of suffocation, keep this bag away from babies and children. Do not use this bag in cribs, beds, carriages, or playpens. This bag is not a toy.','special-warning'],
    ['symbol','infoTriSingle','special-info-tri'],
    ['text','MADE IN CHINA','special-origin']
  ]){const i=element(type,0,0,1,1,value,3);i.role=role;i.bold=type==='text';if(role==='special-warning'||role==='special-origin'){i.key=role==='special-warning'?'warning':'origin';i.entry=value;i.prefix='';}doc.items.push(i);}
  arrangeSpecial(doc);return doc;
}
function fitSpecialText(i,size){
  if(i.type!=='text')return;
  let f=size;
  while(f>1&&wrap(i.value,i.w,f,i.bold).length*f*1.2>i.h)f-=.05;
  i.size=Math.max(1,f);i.leading=1.2;
}
function arrangeSpecial(doc){
  const sx=doc.w/100,sy=doc.h/100,scale=Math.min(sx,sy);
  const place=(i,x,y,w,h,font)=>{if(!i)return;Object.assign(i,{x:x*sx,y:y*sy,w:w*sx,h:h*sy});if(font)fitSpecialText(i,font*scale);};
  const find=(role,row)=>doc.items.find(i=>i.role===role&&(row===undefined||i.row===row));
  place(find('special-frame'),1.5,2,96.5,56.8);
  place(find('special-split'),31.4,2,.1,56.8);
  const heights=[5,9,5.2,5.2,5.2,5.2,13.5,8.5];let y=2;
  heights.forEach((h,row)=>{
    if(row)place(find('special-rule',row),1.5,y,96.5,.1);
    const l=find('special-label',row),v=find('special-value',row);
    if(row===6)place(l,4, y+2.5,19,8.5);
    else place(l,2.3,y+.55,28.3,h-1.1,3.05);
    place(v,32.5,y+.55,64.5,h-1.1,row===1||row===6?2.1:2.65);
    y+=h;
  });
  place(find('special-alert'),2.5,61,12,11);
  place(find('special-warning'),18,62,78,11,2.35);
  place(find('special-info-tri'),2,76,48,14.3);
  place(find('special-origin'),51,92,46,7,4.3);
}
function arrangeTable(doc){
  const labels=doc.items.filter(i=>i.role==='cell-label').sort((a,b)=>a.row-b.row);
  if(!labels.length)return;
  const m=Math.min(3,Math.max(1.4,doc.w*.035)),w=doc.w-2*m;
  const splitX=m+w*.35,pad=Math.min(1.4,doc.w*.018),tableBottom=doc.footer?doc.h*.53:doc.h-m,maxH=tableBottom-m;
  let size=Math.min(4,Math.max(2.3,doc.w/25)),heights=[];
  for(let n=0;n<50;n++){
    heights=labels.map(l=>{
      const v=doc.items.find(i=>i.role==='cell-value'&&i.row===l.row);
      return Math.max(size*1.55,wrap(l.value,splitX-m-2*pad,size,true).length*size*1.2+2*pad,
        wrap(v?.value||'',m+w-splitX-2*pad,size,false).length*size*1.2+2*pad);
    });
    if(heights.reduce((a,b)=>a+b,0)<=maxH||size<=1.3)break;
    size-=.05;
  }
  const total=heights.reduce((a,b)=>a+b,0);
  const extra=Math.max(0,Math.min(maxH-total,labels.length*size*.65))/labels.length;
  const bottom=m+total+extra*labels.length;
  const frame=doc.items.find(i=>i.role==='table-frame'),split=doc.items.find(i=>i.role==='table-split');
  if(frame)Object.assign(frame,{x:m,y:m,w,h:bottom-m});
  if(split)Object.assign(split,{x:splitX,y:m,w:.1,h:bottom-m});
  let y=m;
  labels.forEach((l,n)=>{
    const h=heights[n]+extra,v=doc.items.find(i=>i.role==='cell-value'&&i.row===l.row);
    const rule=doc.items.find(i=>i.role==='table-row'&&i.row===l.row);
    if(rule)Object.assign(rule,{x:m,y,w,h:.1});
    Object.assign(l,{x:m+pad,y:y+pad,w:splitX-m-2*pad,h:h-2*pad,size});
    if(v)Object.assign(v,{x:splitX+pad,y:y+pad,w:m+w-splitX-2*pad,h:h-2*pad,size});
    y+=h;
  });
  if(doc.footer){
    const marks=doc.items.filter(i=>i.role==='footer-mark'),texts=doc.items.filter(i=>i.role==='footer-warning');
    const markH=marks.length?Math.min(10,doc.h*.09):0,markY=tableBottom+1.5;
    marks.forEach((i,n)=>Object.assign(i,{x:m+n*(markH*1.25+2),y:markY,w:markH*1.25,h:markH}));
    const top=markY+(markH?markH+2:0),available=doc.h-m-top;
    let fs=Math.min(3,doc.w/36),heights=[];
    for(let n=0;n<60;n++){
      heights=texts.map(t=>wrap(t.value,w,fs,false).length*fs*1.2+.35);
      if(heights.reduce((a,b)=>a+b,0)<=available||fs<=1.1)break;
      fs-=.04;
    }
    let ty=top;
    texts.forEach((t,n)=>{Object.assign(t,{x:m,y:ty,w,h:heights[n],size:fs});ty+=heights[n];});
  }
}
function arrange(doc){if(doc.industry)arrangeIndustry(doc);else if(doc.design)arrangeDesigned(doc);else if(doc.special)arrangeSpecial(doc);else if(doc.table)arrangeTable(doc);else legacyArrange(doc);}
function legacyArrange(doc){
  const margin=Math.max(2,Math.min(5,doc.w*.055)),w=doc.w-margin*2;
  const title=doc.items.find(i=>i.role==='title'),rule=doc.items.find(i=>i.role==='rule');
  const fields=doc.items.filter(i=>i.key&&i.type==='text'&&!i.role);
  if(!title||!fields.length)return;
  const titleSize=Math.min(5,Math.max(3,doc.w/22));
  Object.assign(title,{x:margin,y:margin,w,h:titleSize*1.5,size:titleSize});
  const lineY=margin+titleSize*1.7;
  if(rule)Object.assign(rule,{x:margin,y:lineY,w,h:.1});
  const start=lineY+Math.max(2,margin*.8),available=doc.h-start-margin;
  let size=Math.min(3.8,Math.max(2.5,doc.w/25)),gap=1.3,heights;
  for(let n=0;n<30;n++){
    heights=fields.map(i=>wrap(i.value,w,size,false).length*size*1.2+.3);
    if(heights.reduce((a,b)=>a+b,0)+gap*(fields.length-1)<=available||size<=2)break;
    size-=.06;
  }
  let y=start;
  fields.forEach((i,n)=>{Object.assign(i,{x:margin,y,w,h:heights[n],size});y+=heights[n]+gap;});
}
function warnings(doc){
  const out=[];
  for(const i of doc.items){
    if(i.x<0||i.y<0||i.x+i.w>doc.w+.01||i.y+i.h>doc.h+.01)out.push('元素超出标签边界');
    if(i.type==='text'&&wrap(i.value,i.w,i.size,i.bold).length*i.size*clamp(i.leading||1.2,.8,3)>i.h+.5)out.push('文字框可能裁切，请增加高度或自动排版');
    if(i.type==='qr'&&!qrPath(i.value))out.push('二维码内容为空或过长');
    if(i.type==='barcode'){
      const p=code128(i.value);
      if(!p)out.push('条码必须为非空 ASCII 字符');
      else if(i.w/(Array.from(p,Number).reduce((a,b)=>a+b,0)+20)<.19)out.push('条码模块过窄，建议增宽并实测扫描');
    }
  }
  return [...new Set(out)];
}
// Validate browser-stored templates before reusing their SVG geometry.
function restoreTemplate(raw){
  if(!raw||!Array.isArray(raw.items)||raw.items.length>500)throw Error('模板结构无效');
  const doc=copy(raw),allowed=new Set(['text','barcode','qr','pdfslot','image','box','line','symbol']);
  doc.w=clamp(Number(doc.w)||65,1,1000);doc.h=clamp(Number(doc.h)||40,1,1000);
  doc.name=String(doc.name||'本地模板').slice(0,120);
  doc.items=doc.items.filter(i=>i&&allowed.has(i.type)).map(i=>{
    i.id=++nextId;i.x=clamp(i.x,0,doc.w);i.y=clamp(i.y,0,doc.h);
    i.w=clamp(i.w,.01,Math.max(.01,doc.w-i.x));i.h=clamp(i.h,.01,Math.max(.01,doc.h-i.y));
    i.size=clamp(i.size,1,100);i.stroke=clamp(i.stroke||.45,.05,10);
    i.leading=clamp(i.leading||1.2,.8,3);
    i.value=String(i.value??'').slice(0,i.type==='image'?12000000:20000);
    if(i.type==='image'&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(i.value))i.value='';
    if(i.layoutBox&&(!Array.isArray(i.layoutBox)||i.layoutBox.length!==4||!i.layoutBox.every(Number.isFinite)))delete i.layoutBox;
    if(i.layoutFont!=null)i.layoutFont=clamp(i.layoutFont,1,100);
    return i;
  });
  if(!doc.items.length)throw Error('模板没有可用元素');
  return doc;
}
function mount(host){
  const defaultEditorZoom=()=>window.matchMedia('(max-width: 760px)').matches?100:50;
  let doc=makeTemplate(0),selected=doc.items[0].id,history=[],drag=null,inline=null,lastClick=null,lockRatio=true,zoom=defaultEditorZoom(),fitMode='auto',category='全部',query='',recommendedExpanded=false,localExpanded=false,editing=null;
  let pdfSource=null,pdfBytes=null,pdfName='',pdfLoading=false,tab='props',vendorPromise=null,lastRemovedId=null;
  let saved=[];try{saved=JSON.parse(localStorage.getItem('label-tool-templates')||'[]');if(!Array.isArray(saved))saved=[];}catch(_){}
  let storageMode='indexedDB',platform='全部平台',libraryQueue=Promise.resolve(),importSource=null,excelBook=null,excelMappings=[],excelDocs=[];
  const platforms=['Temu','SHEIN','TikTok Shop','速卖通','Amazon'],libraryCategories=['未分类','通用','电子电器','纺织服装','鞋类','玩具与儿童','美妆个护','食品接触','包装与物流','责任人','多国组合','其他'];
  const libraryReady=LabelWorkflow.readLibrary().then(data=>{if(Array.isArray(data))saved=data;}).catch(()=>{storageMode='localStorage';});
  function changeLibrary(change){
    const task=libraryQueue.then(async()=>{await libraryReady;const next=change(copy(saved));
      try{if(storageMode==='indexedDB')await LabelWorkflow.writeLibrary(next);
        else localStorage.setItem('label-tool-templates',JSON.stringify(next));
      }catch(_){throw Error('本地存储失败或空间不足，请先备份模板');}
      saved=next;locals();return next;
    });libraryQueue=task.catch(()=>{});return task;
  }
  function platformTags(index){
    if(platformPresets.has(index))return [platformPresets.get(index).platform];
    if(index===29)return ['Amazon'];
    return platforms;
  }
  const cats=['全部',...new Set(catalog.map(c=>c[0]))];
  host.innerHTML='<section class="label-tool"><header class="lt-header"><div><p>LABEL STUDIO</p><h1>标签合成工具</h1><span>选择模板，填写信息，按实际尺寸预览与打印</span></div></header>'+
  '<div class="lt-platforms lt-platform-top"></div>'+
  '<section class="lt-gallery lt-local-gallery"><div class="lt-gallery-head"><div><h2>我的本地模板</h2><p>保存在当前浏览器的模板，点击即可编辑。</p></div><div class="lt-library-actions"><button type="button" class="lt-primary" data-act="new">＋ 创建模板</button><button type="button" data-act="import-pdf-template">＋ 导入 PDF 模板</button><button type="button" data-act="manage-templates">模板管理</button><button type="button" data-act="more-local" hidden>展开</button></div></div><div class="lt-local-filter"><input class="lt-local-search" type="search" placeholder="搜索本地模板"><select class="lt-local-category" aria-label="本地模板分类"><option value="">全部分类</option>'+libraryCategories.map(c=>'<option>'+esc(c)+'</option>').join('')+'</select><select class="lt-local-platform" aria-label="本地模板平台"><option value="">全部平台</option>'+['通用',...platforms].map(c=>'<option>'+esc(c)+'</option>').join('')+'</select></div><div class="lt-local-cards"></div></section>'+
  '<section class="lt-gallery"><div class="lt-gallery-head"><div><h2>推荐模板</h2><p>可编辑示例。请替换信息，并按产品与销售市场核实警示语和标志的适用性。</p></div><input class="lt-search" type="search" placeholder="搜索模板、用途或字段" aria-label="搜索模板"></div>'+
  '<div class="lt-product-filter"><label>产品类型 <select class="lt-product-type"><option value="">全部产品</option>'+LabelIndustry.types.map(t=>'<option>'+esc(t)+'</option>').join('')+'</select></label><small>请按销售市场核对适用条件。</small></div><div class="lt-cats"></div><div class="lt-cards"></div><button class="lt-more" type="button" data-act="more">查看更多模板</button></section><dialog class="lt-preview"><div class="lt-preview-head"><strong class="lt-preview-title"></strong><button data-act="close-preview">关闭</button></div><div class="lt-preview-sheet"></div><button data-act="edit-preview">打开并编辑此模板</button><p>矢量模板预览 · 实际打印尺寸以毫米设置为准</p></dialog>'+
  '<div class="lt-focus-head"><button data-act="exit-focus">← 返回模板库</button><input class="lt-name" aria-label="模板名称"><button data-act="save">另存模板</button><button data-act="excel-batch" class="lt-primary">Excel 批量生成</button><button data-act="template-info" hidden>适用与提醒</button><button data-act="svg">SVG</button><button data-act="png">PNG</button><button class="lt-primary" data-act="print">打印 / PDF</button><button data-act="toggle-properties" aria-expanded="true">收起属性栏</button></div>'+
  '<input class="lt-import-pdf" type="file" accept="application/pdf,.pdf" hidden><dialog class="lt-editor-dialog"><input class="lt-import-excel" type="file" accept=".xlsx,.xls,.csv" hidden><input class="lt-import-backup" type="file" accept=".json,application/json" hidden><div class="lt-preview-head"><strong class="lt-dialog-title"></strong><button data-act="close-dialog">关闭</button></div><div class="lt-dialog-body"></div></dialog>'+
  '<div class="lt-layout"><aside class="lt-panel"><h2>标签尺寸</h2><div class="lt-dim"><label>宽 (mm)<input data-dim="w" type="number" min="10" max="300" step=".1"></label><label>高 (mm)<input data-dim="h" type="number" min="10" max="300" step=".1"></label></div>'+
  '<h2>添加元素</h2><div class="lt-tools"><button data-add="text">文字</button><button data-add="barcode">条形码</button><button data-add="box">矩形</button><button data-add="line">线条</button><button data-act="image">图片 / 标志</button></div><input class="lt-image-input" type="file" accept="image/png,image/jpeg,image/webp" hidden>'+
  '<h2>图层</h2><div class="lt-layers"></div><h2>本地模板</h2><div class="lt-local"></div><button data-act="save">保存当前模板</button></aside>'+
  '<main class="lt-stage"><div class="lt-stage-head"><strong>标签预览</strong><span class="lt-size"></span><button data-act="gallery">返回模板库</button></div>' +
  '<div class="lt-toolbar" aria-label="画布工具"><button data-act="undo">↶ 撤回</button><button data-add="line">╱ 线条</button><button data-add="box">▭ 矩形</button><button data-add="text">T 文字</button><button data-act="symbols">◇ 标志</button><button data-act="warning">△ 警示语</button><button data-act="image">▧ 图片</button><button data-act="package">▣ 包装说明</button><button data-add="barcode">▥ 条码</button><button data-act="qr">▦ 二维码</button><button data-act="size">↔ 调整尺寸</button></div>'+
  '<section class="lt-palette"><div class="lt-palette-head"><strong>标志与警示素材</strong><span>点击即可插入画布</span><button data-act="toggle-palette" aria-expanded="true">收起</button><button data-act="symbols">展开素材库</button></div><div class="lt-palette-body">'+paletteMarkup()+'<div class="lt-quick-warnings"><span>常用警示语</span>'+['bag','parts','battery'].map(k=>'<button data-preset="'+k+'">'+quickWarnings[k][0]+'</button>').join('')+'</div></div></section>'+
    '<div class="lt-quick" aria-label="选中元素工具"><span class="lt-selection">未选中元素</span><label>字号<input data-quick="size" type="number" min="1" max="100" step=".5"></label><label>行距<input data-quick="leading" type="number" min=".8" max="3" step=".1"></label><button data-act="quick-bold" aria-pressed="false">加粗</button><button data-act="layer-up">上一层</button><button data-act="layer-down">下一层</button><button data-act="layer-top">置顶</button><button data-act="layer-bottom">置底</button><button data-act="copy">复制</button><button data-act="delete">删除</button></div>'+
  '<div class="lt-zoom"><button data-act="minus" aria-label="缩小">−</button><output class="lt-zoom-value">50%</output><button data-act="plus" aria-label="放大">+</button><input class="lt-zoom-range" type="range" min="25" max="800" step="5" value="50" aria-label="画布缩放比例"><button data-act="fit">适应画布</button><button data-act="fit-width">适应宽度</button><button data-act="fit-page">完整显示</button><button data-act="pan" aria-pressed="false">拖动画布</button><small>Ctrl + 滚轮缩放 · 空格或中键拖动</small></div>'+
  '<div class="lt-canvas" tabindex="0" aria-label="标签画布"></div><p class="lt-hint">点击选中，双击文字直接编辑。拖动四角调整大小，右侧可精确设置毫米和字号。</p><div class="lt-warnings" role="status"></div></main>'+
  '<aside class="lt-panel lt-properties"><div class="lt-tabs" role="tablist"><button data-tab="props">属性</button><button data-tab="pdf">条码合成</button><button data-tab="layers">图层</button><button data-tab="fields">字段</button></div>'+
  '<section data-pane="props"><h2>元素属性</h2><div class="lt-props"></div><div class="lt-actions"><button data-act="undo">撤回</button><button data-act="copy">复制</button><button data-act="delete">删除</button></div></section>'+
  '<section data-pane="pdf" hidden><h2>合成条码 PDF</h2><p>导入本地 PDF，每页条码合成一张标签。文件仅在浏览器内处理。</p><input class="lt-pdf-input" type="file" accept=".pdf,application/pdf" hidden><button class="lt-drop" data-act="pdf-file">＋ 选择或拖入条码 PDF</button><div class="lt-pdf-info" role="status">尚未选择文件</div><button data-act="pdf-slot">定位条码区域</button><label>放置方式<select class="lt-pdf-fit"><option value="contain">等比例适应区域</option><option value="actual">按原始尺寸居中</option></select></label><label>输出格式<select class="lt-pdf-mode"><option value="one">合成一个 PDF</option><option value="zip">每页单独 PDF（ZIP）</option></select></label><button class="lt-primary" data-act="compose">开始合成并下载</button><button data-act="clear-pdf">移除文件</button></section>'+
  '<section data-pane="layers" hidden><h2>图层顺序</h2><div class="lt-layer-actions"><button data-act="layer-top">置顶</button><button data-act="layer-up">上一层</button><button data-act="layer-down">下一层</button><button data-act="layer-bottom">置底</button></div><div class="lt-layers-copy"></div></section>'+
  '<section data-pane="fields" hidden><h2>模板字段</h2><div class="lt-fields"></div><button data-act="arrange">自动排版</button></section></aside></div>'+
  '<section class="lt-output"><div><h2>打印与导出</h2><p>打印选择实际大小 / 100%，关闭页眉页脚。标志和标签内容需按产品及销售地核实。</p></div>'+
  '<div class="lt-actions"><button data-act="svg">导出矢量 SVG</button><button data-act="png">导出 300 DPI PNG</button><button class="lt-primary" data-act="print">打印 / 保存 PDF</button></div></section>'+
  '<section class="lt-output lt-excel-output"><div><h2>Excel 批量生成</h2><p>按模板字段替换内容，预览后导出 PDF。</p></div><div class="lt-actions"><button data-act="excel-batch" class="lt-primary">导入 Excel / CSV</button></div></section><details class="lt-batch"><summary>批量条码打印</summary><p>每行一个条码，替换第一个条形码元素，最多 100 张。</p><textarea class="lt-batch-input" rows="4" placeholder="X001234567&#10;X001234568"></textarea><button data-act="batch">批量打印 / 保存 PDF</button></details><p class="lt-message" role="status" aria-live="polite"></p></section>';
  const q=s=>host.querySelector(s),msg=t=>q('.lt-message').textContent=t;
  const active=()=>doc.items.find(i=>i.id===selected);
  const remember=()=>{history.push(copy(doc));if(history.length>40)history.shift();};
  const galleryCols=()=>window.innerWidth<=650?2:window.innerWidth<=1400?4:6;
  function productTypeFor(index){
    if(index>=industryStart)return LabelIndustry.templates[index-industryStart]?.type||'';
    const name=catalog[index]?.[1]||'',cat=catalog[index]?.[0];
    if(/充电器|电源适配器/.test(name))return '充电器';
    if(/储能|电池产品/.test(name))return '储能设备';
    if(/鞋/.test(name))return '鞋类';
    if(/婴童|母婴/.test(name))return '母婴';
    if(/进口商/.test(name))return '进口商';
    if(/责任人|联系人|联系信息/.test(name))return '责任人';
    return ({'电子电器':'电子电器','纺织服装':'纺织服装','玩具与儿童':'玩具','美妆个护':'化妆品','包装与物流':'包装回收','责任人':'责任人'})[cat]||'';
  }
  function industryInfo(t){
    if(!t)return;
    dialog('适用范围与核查提醒','<p><strong>适用范围</strong> '+esc(t.scope)+'</p><p><strong>使用提醒</strong> '+esc(t.note)+'</p><p>请核查对应市场规则。模板不代表产品已符合要求。</p><ul>'+t.sources.map(([label,url])=>'<li><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a></li>').join('')+'</ul>');
  }
  function gallery(){
    q('.lt-cats').innerHTML=cats.map(c=>'<button data-cat="'+esc(c)+'" class="'+(category===c?'is-active':'')+'">'+esc(c)+'</button>').join('');
    const term=query.trim().toLowerCase();
    q('.lt-platforms').innerHTML='<span>适用平台</span>'+['全部平台',...platforms].map(p=>'<button data-platform="'+esc(p)+'" class="'+(platform===p?'is-active':'')+'">'+esc(p)+'</button>').join('');
    const priority=i=>platform!=='全部平台'&&platformPresets.get(i)?.platform===platform?10:i===rollerIndex?3:i===textileIndex?2:i===specialIndex?1:0;
    const product=q('.lt-product-type').value;
    const matches=catalog.map((c,i)=>({c,i})).filter(({i})=>platform==='全部平台'||platformTags(i).includes(platform)).sort((a,b)=>priority(b.i)-priority(a.i)).filter(({c,i})=>(!product||productTypeFor(i)===product)&&(category==='全部'||c[0]===category)&&(!term||c.join(' ').toLowerCase().includes(term)));
    q('.lt-cards').innerHTML='<div class="lt-card-wrap"><button class="lt-card lt-create" data-act="new"><span class="lt-thumb">＋</span><strong>创建空白模板</strong><small>自定义标签尺寸</small></button></div>'+matches.slice(0,recommendedExpanded?matches.length:galleryCols()*2-1).map(({c,i})=>{
      const d=makeTemplate(i);
      return '<div class="lt-card-wrap"><button class="lt-card '+(doc.templateId===i?'is-active':'')+'" data-template="'+i+'"><span class="lt-thumb">'+svg(d,null,false)+'</span><strong>'+esc(c[1])+'</strong><small>'+esc(c[0])+' · '+c[2]+' × '+c[3]+' mm</small></button><button class="lt-peek" data-peek="'+i+'" aria-label="放大预览 '+esc(c[1])+'">放大</button>'+(i>=industryStart?'<button class="lt-info-button" data-industry-info="'+(i-industryStart)+'">适用与提醒</button>':'')+'</div>';
    }).join('')||'<p class="lt-empty">没有找到匹配的模板</p>';
    const visible=galleryCols()*2-1;
    q('.lt-more').hidden=matches.length<=visible;
    q('.lt-more').textContent=recommendedExpanded?'收起推荐模板':'查看更多模板（'+Math.max(0,matches.length-visible)+'）';
  }
  function canvas(){
    if(inline)return;
    const stage=q('.lt-canvas'),base=3.77952756;
    const aw=Math.max(40,stage.clientWidth-56),ah=Math.max(200,Math.min(1100,window.innerHeight-324));
    stage.classList.toggle('is-zoomed',zoom>100);
    const fw=aw/(doc.w*base),fh=ah/(doc.h*base);
    const fit=fitMode==='width'?fw:fitMode==='page'?Math.min(fw,fh):Math.min(fw,fh*1.8);
    q('.lt-sheet').style.width=(doc.w*base*Math.max(.025,fit)*zoom/100)+'px';
    q('.lt-workspace').style.width='max-content';
    const sheet=q('.lt-sheet');
    const pxPerMm=Math.max(.01,parseFloat(sheet.style.width)/doc.w);
    const art=sheet.querySelector(':scope > svg'),markup=svg(doc,selected,true,5/pxPerMm);
    if(art)art.outerHTML=markup;else sheet.insertAdjacentHTML('afterbegin',markup);
    const item=active(),controls=sheet.querySelector('.lt-side-controls');
    controls.hidden=item?.type!=='text';
    if(item?.type==='text'){
      const narrow=item.w*pxPerMm<48;
      for(const side of controls.querySelectorAll('button')){
        const west=side.dataset.resize==='w',edge=item.x+(west?0:item.w);
        side.style.left=(edge/doc.w*100)+'%';
        side.style.top=((item.y+item.h/2)/doc.h*100)+'%';
        side.style.setProperty('--lt-handle-offset',(narrow?(west?-15:15):0)+'px');
      }
    }
    q('.lt-name').value=doc.name;
    q('.lt-size').textContent=doc.w+' × '+doc.h+' mm';
    q('.lt-zoom-value').textContent=zoom+'%';
    q('.lt-zoom-range').value=zoom;
    for(const [act,mode] of [['fit','auto'],['fit-width','width'],['fit-page','page']]){
      const b=q('[data-act="'+act+'"]');b.classList.toggle('is-active',fitMode===mode&&zoom===100);b.setAttribute('aria-pressed',String(fitMode===mode&&zoom===100));
    }
    const warn=warnings(doc);
    q('.lt-warnings').textContent=warn.join('；');
    q('.lt-warnings').hidden=!warn.length;
  }
  q('.lt-canvas').innerHTML='<div class="lt-workspace"><div class="lt-sheet"><div class="lt-side-controls" hidden><button type="button" data-resize="w" aria-label="调整文字框左边缘"></button><button type="button" data-resize="e" aria-label="调整文字框右边缘"></button></div></div></div>';
  function fields(){
    const items=doc.items.filter(i=>i.key);
    q('.lt-fields').innerHTML=items.map(i=>'<label>'+esc(fieldNames[i.key]||i.key)+'<textarea rows="2" data-field="'+i.id+'">'+esc(i.entry??'')+'</textarea></label>').join('')||'<p>当前标签没有预设字段。</p>';
  }
  function syncQuick(){
    const i=active(),text=i?.type==='text',quick=q('.lt-quick');
    quick.querySelector('.lt-selection').textContent=i?({text:'文字',symbol:'标志',image:'图片',line:'线条',box:'矩形',barcode:'条码',qr:'二维码',pdfslot:'PDF 区域'}[i.type]||i.type):'未选中元素';
    quick.querySelectorAll('[data-quick]').forEach(e=>{e.parentElement.hidden=!text;if(text)e.value=e.dataset.quick==='size'?i.size:(i.leading||1.2);});
    const bold=quick.querySelector('[data-act=quick-bold]');
    bold.hidden=!text;bold.setAttribute('aria-pressed',String(!!i?.bold));
    quick.querySelectorAll('button').forEach(b=>b.disabled=!i);
  }
  function switchTab(name){
    tab=name;host.querySelectorAll('[data-pane]').forEach(e=>e.hidden=e.dataset.pane!==name);
    host.querySelectorAll('[data-tab]').forEach(e=>e.classList.toggle('is-active',e.dataset.tab===name));
  }
  function properties(){
    syncQuick();
    const i=active(),p=q('.lt-props');if(!i){p.innerHTML='<p>请选择元素</p>';return;}
    const number=(key,name,min,max)=>'<label>'+name+'<input data-prop="'+key+'" type="number" value="'+esc(Math.round(i[key]*100)/100)+'" min="'+min+'" max="'+max+'" step=".1"></label>';
    const info=i.type==='symbol'?(markInfo[i.value]||extraInfo[i.value]):null;
    p.innerHTML=(info?'<p><strong>'+esc(info.name)+'</strong> · '+esc(info.note)+(info.url?' <a href="'+info.url+'" target="_blank" rel="noopener noreferrer">查看来源 ↗</a>':'')+'</p>':'')+(['text','barcode','qr'].includes(i.type)?'<label>内容<textarea data-prop="value" rows="3">'+esc(i.value)+'</textarea></label>':'')+
      '<div class="lt-dim">'+number('x','X (mm)',0,doc.w)+number('y','Y (mm)',0,doc.h)+number('w','宽 (mm)',i.type==='line'?.1:1,doc.w)+number('h','高 (mm)',i.type==='line'?.1:1,doc.h)+
      (['text','barcode'].includes(i.type)?number('size','字号 (mm)',1,100):'')+'</div>'+
      (['symbol','image','qr'].includes(i.type)?'<label class="lt-check"><input type="checkbox" data-lock '+(lockRatio?'checked':'')+'> 锁定宽高比</label>':'')+
    (i.type==='text'?'<div class="lt-wrap-tools"><label>左右拖动绿色手柄调整换行宽度</label><label>文字框宽度 <output class="lt-wrap-value">'+Math.round(i.w*10)/10+' mm</output><input type="range" data-wrap-width min="1" max="'+doc.w+'" step=".1" value="'+i.w+'" aria-label="调整文字换行宽度"></label><div class="lt-width-actions"><button data-act="width-minus">变窄</button><button data-act="width-plus">加宽</button><button data-act="width-fit">适应文字</button></div><button data-act="insert-break">在光标处换行</button><small>宽度调整不改变字号。空间不足时自动向左移动文字框。</small></div>':'')+
      (i.type==='text'?'<div class="lt-font-tools"><button data-act="font-minus">字号 −</button><button data-act="font-plus">字号 +</button></div>':'')+
      (['text','barcode','qr'].includes(i.type)?'<label>批量字段名<input data-bind-field value="'+esc(i.key||'')+'" placeholder="留空则不参与文字批量替换"></label>':'')+
      (i.type==='line'?'<label>方向<select data-line-axis><option value="horizontal" '+(i.axis!=='vertical'?'selected':'')+'>水平</option><option value="vertical" '+(i.axis==='vertical'?'selected':'')+'>垂直</option></select></label>':'')+
      (i.type==='text'?'<button data-act="edit-text">单独编辑文字</button><label class="lt-check"><input data-prop="bold" type="checkbox" '+(i.bold?'checked':'')+'> 加粗</label>':'');
  }
  function layers(){
    const names={text:'文字',barcode:'条形码',box:'矩形',line:'线条',image:'图片',symbol:'标志',qr:'二维码',pdfslot:'PDF 区域'};
    const markup=doc.items.filter(i=>!i.background).reverse().map(i=>{
      const label=i.type==='symbol'?(markInfo[i.value]?.name||extraInfo[i.value]?.name||i.value):i.type==='image'?'图片':i.type==='text'?String(i.value||'空文字').slice(0,17):'图形';
      const name=names[i.type]+' · '+label;
      return '<div class="lt-layer-row"><button data-select="'+i.id+'" class="'+(i.id===selected?'is-active':'')+'">'+esc(name)+'</button><button data-remove-id="'+i.id+'" aria-label="删除 '+esc(name)+'" title="删除此图层">×</button></div>';
    }).join('')||'<p>暂无元素</p>';
    q('.lt-layers').innerHTML=markup;q('.lt-layers-copy').innerHTML=markup;
  }
  function removeItem(id){
    const item=doc.items.find(x=>x.id===id);if(!item)return;
    remember();lastRemovedId=id;doc.items=doc.items.filter(x=>x.id!==id);
    if(selected===id)selected=null;
    render();msg('已删除选中元素，可撤回恢复');
  }
  const localThumbCache=new WeakMap();
  function localThumbnail(d){
    if(!d||typeof d!=='object')return '<span class="lt-thumb">无法预览</span>';
    if(!localThumbCache.has(d)){try{localThumbCache.set(d,'<span class="lt-thumb">'+svg(restoreTemplate(d),null,false)+'</span>');}catch(_){localThumbCache.set(d,'<span class="lt-thumb">无法预览</span>');}}
    return localThumbCache.get(d);
  }
  function locals(){
    const count=galleryCols(),term=q('.lt-local-search').value.trim().toLowerCase(),cat=q('.lt-local-category').value,plat=q('.lt-local-platform').value;
    const matches=saved.map((d,n)=>({d,n})).filter(({d})=>(!term||String(d.name||'').toLowerCase().includes(term))&&(!cat||(d.category||'未分类')===cat)&&(!plat||(d.platform||'通用')===plat));
    const shown=localExpanded?matches:matches.slice(0,count);
    q('.lt-local-cards').innerHTML=shown.map(({d,n})=>'<div class="lt-card-wrap"><button type="button" class="lt-card" data-load="'+n+'">'+localThumbnail(d)+'<strong>'+esc(d?.name||'未命名模板')+'</strong><small>'+esc(d.category||'未分类')+' · '+esc(d.platform||'通用')+' · '+esc(String(d?.w||''))+' × '+esc(String(d?.h||''))+' mm</small></button><button type="button" class="lt-peek" data-peek-local="'+n+'">放大</button><button type="button" class="lt-delete-local" data-delete-local="'+n+'">删除</button></div>').join('')||'<p class="lt-empty">没有匹配的本地模板。</p>';
    const toggle=q('[data-act="more-local"]');toggle.hidden=matches.length<=count;toggle.textContent=localExpanded?'收起':'展开更多（'+Math.max(0,matches.length-count)+'）';toggle.setAttribute('aria-expanded',String(localExpanded));
    q('.lt-local').innerHTML=saved.map((d,n)=>'<button data-load="'+n+'">'+esc(d.name)+'</button>').join('')||'<p>保存在当前浏览器</p>';
  }
  function render(){
    q('[data-act="template-info"]').hidden=!doc.industry;
    host.querySelectorAll('[data-dim]').forEach(e=>e.value=doc[e.dataset.dim]);
    canvas();fields();properties();layers();locals();gallery();
  }
  function reflowText(i,shrink=false){
    if(i.type!=='text')return;
    const size=clamp(i.size,1,100),leading=clamp(i.leading||1.2,.8,3);
    const lines=wrap(i.value,i.w,size,i.bold).length;
    const needed=size*Math.max(1,lines)*leading;
    const available=doc.h-i.y;
    i.h=Math.max(1,Math.min(available,shrink?needed:Math.max(i.h,needed)));
  }
  function setTextWidth(i,width){
    i.w=clamp(width,1,doc.w);i.x=clamp(i.x,0,doc.w-i.w);
    i.autoHeight=true;reflowText(i,true);
  }
  function fitTextWidth(i){
    const size=clamp(i.size,1,100);
    wrap('',doc.w,size,i.bold);
    const measure=s=>ctx?ctx.measureText(s).width:Array.from(s).length*size*.65;
    setTextWidth(i,Math.max(1,...String(i.value).split('\n').map(measure))+.5);
  }
  function fitItem(i){const min=i.type==='line'?.1:1;i.w=clamp(i.w,min,doc.w);i.h=clamp(i.h,min,doc.h);i.x=clamp(i.x,0,doc.w-i.w);i.y=clamp(i.y,0,doc.h-i.h);}
  function focusEditor(){q('.label-tool').classList.add('is-focus');fitMode='auto';zoom=defaultEditorZoom();canvas();q('.label-tool').scrollTop=0;canvas();}
  function dialog(title,body){const d=q('.lt-editor-dialog');q('.lt-dialog-title').textContent=title;q('.lt-dialog-body').innerHTML=body;if(!d.open)d.showModal();}
  function addText(value){remember();const i=element('text',doc.w*.1,doc.h*.1,doc.w*.8,Math.min(12,doc.h*.3),value,3);doc.items.push(i);selected=i.id;render();}
  function symbolPicker(){
    dialog('标志与警示素材库','<p>点击标志插入。示意图和代表文字框须按实际要求核对，不能作为认证证明。</p><div class="lt-palette-dialog">'+paletteMarkup('常用','dialog')+'</div><button data-act="warning">组合多语言警示语</button>');
  }
  function insertSymbol(key){
    remember();const wide=['ecrep','usrep','eurep','ukrep','turrep'].includes(key);
    const w=Math.min(wide?22:13,doc.w*.4),h=Math.min(wide?w*.4:13,doc.h*.35);
    const i=element('symbol',doc.w*.1,doc.h*.1,w,h,key,3);doc.items.push(i);selected=i.id;
    const d=q('.lt-editor-dialog');if(d.open)d.close();render();switchTab('props');msg('标志已插入，可拖动或在右侧调整尺寸');
  }
  function insertPreset(key){
    const preset=quickWarnings[key];if(!preset)return;
    remember();const w=doc.w*.88;let size=Math.min(2.8,doc.w/32),h;
    for(let n=0;n<60;n++){h=wrap(preset[1],w,size,true).length*size*1.2+.5;if(h<=doc.h*.3||size<=1.1)break;size-=.04;}
    const i=element('text',doc.w*.06,Math.max(0,doc.h-h-doc.h*.04),w,Math.min(h,doc.h),preset[1],size);i.bold=true;doc.items.push(i);selected=i.id;
    const d=q('.lt-editor-dialog');if(d.open)d.close();render();switchTab('props');msg('警示语已插入，可直接修改');
  }
  function warningPicker(){
    dialog('组合多语言警示语','<label>提示类型<select class="lt-hazard">'+Object.entries(hazardNames).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><div class="lt-lang-head"><strong>选择语言</strong><button data-act="all-langs">全选 / 清空</button></div><div class="lt-lang-grid">'+Object.entries(languages).map(([k,v])=>'<label><input type="checkbox" data-lang="'+k+'" '+(['en','de','fr'].includes(k)?'checked':'')+'> '+v+'</label>').join('')+'</div><div class="lt-warning-preview" aria-live="polite"></div><p>示例译文需结合产品风险、年龄和销售地要求核对。插入后每种语言均可独立编辑。</p><button data-act="insert-warnings">插入所选警示语</button>');
    warningPreview();
  }
  function warningPreview(){
    const box=q('.lt-warning-preview'),hazard=q('.lt-hazard')?.value;if(!box||!hazard)return;
    const langs=Array.from(host.querySelectorAll('[data-lang]:checked'),e=>e.dataset.lang);
    box.innerHTML=langs.map(k=>'<div><strong>'+esc(languages[k])+'</strong><p>'+esc(warningTexts[hazard][k])+'</p></div>').join('')||'<p>请选择语言以预览。</p>';
  }
  function insertWarnings(){
    const hazard=q('.lt-hazard').value,langs=Array.from(host.querySelectorAll('[data-lang]:checked'),e=>e.dataset.lang);
    if(!langs.length){msg('请至少选择一种语言');return;}
    remember();const margin=Math.min(3,doc.w*.04),w=doc.w-2*margin,available=doc.h*.42;
    let size=Math.min(3,doc.w/35),heights=[];
    for(let n=0;n<60;n++){
      heights=langs.map(k=>wrap(warningTexts[hazard][k],w,size,false).length*size*1.2+.4);
      if(heights.reduce((a,b)=>a+b,0)<=available||size<=1.1)break;
      size-=.04;
    }
    let y=Math.max(margin,doc.h-margin-heights.reduce((a,b)=>a+b,0));
    langs.forEach((k,n)=>{const t=element('text',margin,y,w,heights[n],warningTexts[hazard][k],size);t.lang=k;doc.items.push(t);selected=t.id;y+=heights[n];});
    q('.lt-editor-dialog').close();render();msg('警示语已插入画布底部，请调整位置避免与其他元素重叠');
  }
  function setZoom(value,clientX,clientY){
    if(inline)finishInline(true);
    const stage=q('.lt-canvas'),sheet=q('.lt-sheet'),before=sheet.getBoundingClientRect(),r=stage.getBoundingClientRect();
    const x=clientX??(r.left+stage.clientWidth/2),y=clientY??(Math.max(0,r.top)+Math.min(window.innerHeight,r.bottom))/2;
    const fx=before.width?Math.max(0,Math.min(1,(x-before.left)/before.width)):.5;
    const fy=before.height?Math.max(0,Math.min(1,(y-before.top)/before.height)):.5;
    zoom=Math.round(clamp(value,25,800));canvas();
    const after=sheet.getBoundingClientRect();
    stage.scrollLeft+=after.left+fx*after.width-x;
    const dy=after.top+fy*after.height-y;
    const oldTop=stage.scrollTop;stage.scrollTop+=dy;
    q('.label-tool').scrollTop+=dy-(stage.scrollTop-oldTop);
  }

  function useDocument(raw){
    const next=restoreTemplate(raw);remember();doc=next;selected=(doc.items.find(i=>i.type==='text')||doc.items.find(i=>!i.background))?.id;
    q('.lt-editor-dialog').close();render();focusEditor();switchTab('props');
  }
  let pdfDraft=null,pdfRequest=0;
  async function showPdfPage(n){
    if(!importSource)return;const ticket=++pdfRequest;pdfDraft=null;
    const body=q('.lt-dialog-body'),preview=body.querySelector('.lt-import-preview'),button=body.querySelector('[data-act="accept-pdf-template"]');
    button.disabled=true;preview.textContent='正在解析页面…';
    try{
      const result=await LabelWorkflow.importPage(importSource,n);if(ticket!==pdfRequest)return;
      pdfDraft=result.doc;preview.innerHTML=svg(result.doc,null,false);
      body.querySelector('.lt-import-info').textContent='可编辑文字 '+result.count+' 块，保留为背景的文字 '+result.skipped+' 块。扫描件没有可提取文字。';
      button.disabled=false;
    }catch(e){if(ticket===pdfRequest)preview.textContent='解析失败：'+e.message;}
  }
  async function receivePdfTemplate(file){
    if(!file)return;
    try{
      if(importSource){await importSource.pdf.destroy();importSource=null;}
      importSource=await LabelWorkflow.openPdf(file);
      dialog('导入 PDF 模板','<p>提取可识别文字为可编辑元素，其他内容作为位图背景。白底清除可能影响重叠图形，请核对预览。</p><label>选择页面<select class="lt-pdf-page">'+Array.from({length:importSource.pdf.numPages},(_,i)=>'<option value="'+(i+1)+'">第 '+(i+1)+' 页</option>').join('')+'</select></label><div class="lt-import-preview"></div><p class="lt-import-info" role="status"></p><button class="lt-primary" data-act="accept-pdf-template" disabled>打开此页编辑</button>');
      await showPdfPage(1);
    }catch(e){msg('导入失败：'+e.message);}
  }
  function manageLibrary(){
    const rows=saved.map((d,n)=>'<div class="lt-manage-row"><strong>'+esc(d.name||'未命名')+'</strong><select data-library-category="'+n+'" aria-label="模板分类">'+libraryCategories.map(c=>'<option '+((d.category||'未分类')===c?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select><select data-library-platform="'+n+'" aria-label="模板平台">'+['通用',...platforms].map(c=>'<option '+((d.platform||'通用')===c?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select><button data-library-rename="'+n+'">重命名</button><button data-library-copy="'+n+'">复制</button><button data-library-remove="'+n+'">删除</button></div>').join('');
    dialog('模板管理','<p>分类和平台仅用于整理本地模板。备份可在其他浏览器恢复。</p><div class="lt-library-actions"><button data-act="backup-library">导出模板备份</button><button data-act="restore-library">导入备份</button></div><div class="lt-manage-list">'+(rows||'<p>还没有本地模板。</p>')+'</div>');
  }
  async function libraryAction(kind,n,value){
    try{
      if(!saved[n])return;
      await changeLibrary(list=>{
        if(!list[n])return list;
        if(kind==='rename')list[n].name=value.slice(0,80);
        if(kind==='copy'){const d=copy(list[n]);d.name=(d.name+' 副本').slice(0,80);list.push(d);}
        if(kind==='remove')list.splice(n,1);
        if(kind==='category')list[n].category=value;
        if(kind==='platform')list[n].platform=value;
        return list;
      });manageLibrary();msg('模板库已更新');
    }catch(e){msg(e.message);}
  }
  async function restoreLibrary(file){
    if(!file)return;
    try{
      if(file.size>30*1024*1024)throw Error('备份不能超过 30 MB');
      const data=JSON.parse(await file.text()),list=Array.isArray(data)?data:data.templates;
      if(!Array.isArray(list)||list.length>500)throw Error('备份格式不正确');
      const valid=list.map(restoreTemplate);
      await changeLibrary(old=>[...old,...valid]);manageLibrary();msg('已合并 '+valid.length+' 个模板');
    }catch(e){msg('备份导入失败：'+e.message);}
  }
  function excelStart(){
    const fields=LabelWorkflow.excelFields(doc);
    if(!fields.length){msg('请先为文字设置模板字段，或添加条码、二维码。');return;}
    excelBook=null;excelDocs=[];excelMappings=[];
    dialog('Excel 批量生成','<p>当前模板有 '+fields.length+' 个可替换字段。先下载表格填写，再导入 Excel 或 CSV。</p><div class="lt-library-actions"><button data-act="excel-sample">下载 Excel 模板</button><button class="lt-primary" data-act="excel-file">选择表格</button></div><div class="lt-excel-preview"></div>');
  }
  async function receiveExcel(file){
    if(!file)return;
    try{
      excelBook=await LabelWorkflow.readExcel(file);
      dialog('匹配表格字段','<label>工作表<select class="lt-excel-sheet">'+excelBook.SheetNames.map(n=>'<option>'+esc(n)+'</option>').join('')+'</select></label><div class="lt-excel-mapping"></div><div class="lt-batch-settings"><label>每行份数<input class="lt-excel-copies" type="number" min="1" max="20" step="1" value="1"></label><label>导出格式<select class="lt-excel-format"><option value="pdf">合并 PDF</option><option value="pngzip">PNG 压缩包</option><option value="pdfzip">单页 PDF 压缩包</option></select></label></div><div class="lt-excel-preview"></div><div class="lt-library-actions"><button data-act="excel-preview">检查并预览</button><button data-act="excel-export" class="lt-primary" disabled>导出批量文件</button></div>');
      mapExcel();
    }catch(e){msg('读取表格失败：'+e.message);}
  }
  function mapExcel(){
    excelDocs=[];const name=q('.lt-excel-sheet').value,{headers,rows}=LabelWorkflow.rowsFor(excelBook,name);
    const fields=LabelWorkflow.excelFields(doc),norm=s=>String(s).toLowerCase().replace(/[\s_./-]/g,'');
    q('.lt-excel-mapping').innerHTML='<p>共 '+rows.length+' 行。为每个字段选择对应列。</p>'+fields.map((f,n)=>{
      const idx=headers.findIndex(h=>norm(h)===norm(f.label)||norm(h)===norm(f.key));
      return '<label>'+esc(f.label)+'<select data-map-field="'+n+'"><option value="-1">保留模板内容</option>'+headers.map((h,j)=>'<option value="'+j+'" '+(j===idx?'selected':'')+'>'+esc(h||'第 '+(j+1)+' 列')+'</option>').join('')+'</select></label>';
    }).join('');
    q('.lt-excel-preview').textContent='选择列后点击「检查并预览」。';q('[data-act="excel-export"]').disabled=true;
  }
  function checkExcel(){
    try{
      const {rows}=LabelWorkflow.rowsFor(excelBook,q('.lt-excel-sheet').value),fields=LabelWorkflow.excelFields(doc);
      const copies=Number(q('.lt-excel-copies').value);
      if(!Number.isInteger(copies)||copies<1||copies>20)throw Error('每行份数须为 1 至 20 的整数');
      if(!rows.length)throw Error('工作表没有数据行');
      if(rows.length*copies>200)throw Error('含重复份数每次最多生成 200 张，请拆分表格');
      const maps=Array.from(q('.lt-excel-mapping').querySelectorAll('select')).map(el=>+el.value);
      if(!maps.some(n=>n>=0))throw Error('请至少匹配一列');
      const result=rows.map((row,n)=>{
        const d=copy(doc);
        fields.forEach((f,j)=>{
          if(maps[j]<0)return;
          const val=row[maps[j]]??'';
          for(const id of f.items){
            const item=d.items.find(i=>i.id===id);item.value=(item.prefix||'')+val;if(item.key)item.entry=val;
            if(item.type==='barcode'&&!code128(item.value))throw Error('第 '+(n+2)+' 行条码为空或含非 ASCII 字符');
            if(item.type==='qr'&&!qrPath(item.value))throw Error('第 '+(n+2)+' 行二维码内容无效');
          }
        });return d;
      });
      const expanded=result.flatMap(d=>Array.from({length:copies},()=>d));
      excelDocs=expanded;q('.lt-excel-preview').innerHTML='<p>已检查 '+result.length+' 行，共 '+expanded.length+' 张，展示前 '+Math.min(3,result.length)+' 张。请检查文字溢出和条码尺寸。</p><div class="lt-excel-samples">'+result.slice(0,3).map(d=>'<div>'+svg(d,null,false)+'</div>').join('')+'</div>'+([...new Set(result.flatMap(warnings))].length?'<p class="lt-batch-warning">'+esc([...new Set(result.flatMap(warnings))].join('；'))+'</p>':'');
      q('[data-act="excel-export"]').disabled=false;
    }catch(e){excelDocs=[];q('.lt-excel-preview').textContent='检查失败：'+e.message;q('[data-act="excel-export"]').disabled=true;}
  }
  async function exportExcel(){
    if(!excelDocs.length)return;
    const button=q('[data-act="excel-export"]'),out=q('.lt-excel-preview'),docs=excelDocs.slice(),format=q('.lt-excel-format').value;
    button.disabled=true;
    try{
      if(docs[0].w>300||docs[0].h>300)throw Error('批量导出尺寸须不超过 300 × 300 mm');
      const lib=format==='pngzip'?null:await pdfLibrary(),pt=72/25.4;
      const merged=format==='pdf'?await lib.PDFDocument.create():null,entries=[];
      for(let n=0;n<docs.length;n++){
        out.textContent='正在生成 '+(n+1)+' / '+docs.length;
        const d=docs[n],png=await labelPng(d),name='label-'+String(n+1).padStart(3,'0');
        if(format==='pngzip')entries.push({name:name+'.png',data:new Uint8Array(png)});
        else{
          const pdf=merged||await lib.PDFDocument.create(),image=await pdf.embedPng(png),page=pdf.addPage([d.w*pt,d.h*pt]);
          page.drawImage(image,{x:0,y:0,width:d.w*pt,height:d.h*pt});
          if(!merged)entries.push({name:name+'.pdf',data:await pdf.save()});
        }
      }
      if(merged)download(new Blob([await merged.save()],{type:'application/pdf'}),'labels-batch.pdf');
      else download(zipStore(entries),'labels-batch.zip');
      out.textContent='已生成 '+docs.length+' 张标签。';msg('批量文件已生成');
    }catch(e){out.textContent='生成失败：'+e.message;}
    finally{button.disabled=!excelDocs.length;}
  }
  function updateField(i,val){i.entry=val;i.value=(i.prefix||'')+val;}
  host.addEventListener('focusin',e=>{
    if(e.target.matches('[data-field],[data-prop],[data-dim],[data-quick],[data-wrap-width]'))editing={el:e.target,before:copy(doc)};
  });
  host.addEventListener('input',e=>{
    const el=e.target;
    if(el.matches('[data-wrap-width]')&&active()){
      const i=active();setTextWidth(i,+el.value);
      const out=q('.lt-wrap-value');if(out)out.textContent=(Math.round(i.w*10)/10)+' mm';
      const width=q('[data-prop="w"]'),height=q('[data-prop="h"]');
      if(width)width.value=Math.round(i.w*100)/100;if(height)height.value=Math.round(i.h*100)/100;
      canvas();return;
    }
    if(el.matches('[data-prop][type=number]')&&active()){
      const i=active(),k=el.dataset.prop;if(el.value===''||!Number.isFinite(+el.value))return;
      const original=editing?.before.items.find(v=>v.id===i.id)||i;
      if(k==='size')i.size=clamp(el.value,1,100);
      else if(k==='w'||k==='h'){
        const value=clamp(el.value,i.type==='line'?.1:1,k==='w'?doc.w:doc.h);
        i[k]=value;
        if(k==='w'&&i.type==='text'){
          setTextWidth(i,value);const h=q('[data-prop="h"]');if(h)h.value=Math.round(i.h*100)/100;
        }
        if(lockRatio&&['symbol','image','qr'].includes(i.type)){
          const ratio=original.w/original.h;
          if(k==='w'){i.w=Math.min(value,doc.w-i.x,(doc.h-i.y)*ratio);i.h=i.w/ratio;}
          else{i.h=Math.min(value,doc.h-i.y,(doc.w-i.x)/ratio);i.w=i.h*ratio;}
          const other=k==='w'?'h':'w',otherInput=q('[data-prop="'+other+'"]');
          if(otherInput)otherInput.value=Math.round(i[other]*100)/100;
        }
      }else if(k==='x'||k==='y')i[k]=+el.value;
      fitItem(i);canvas();return;
    }
    if(el.dataset.quick&&active()){
      const i=active();if(el.value==='')return;
      i[el.dataset.quick]=el.dataset.quick==='size'?clamp(el.value,1,100):clamp(el.value,.8,3);
      canvas();return;
    }
    if(el.matches('.lt-name')){doc.name=el.value;return;}
    if(el.matches('.lt-zoom-range')){setZoom(+el.value);return;}
    if(el.matches('.lt-local-search')){localExpanded=false;locals();return;}
    if(el.matches('.lt-search')){query=el.value;recommendedExpanded=false;gallery();return;}
    if(el.dataset.field){const i=doc.items.find(x=>x.id===+el.dataset.field);if(!i)return;updateField(i,el.value);if(doc.design)fitSpecialText(i,(i.layoutFont||2.5)*Math.min(doc.w,doc.h)/100);else if(doc.special)fitSpecialText(i,i.size);else if(!doc.table)arrange(doc);canvas();layers();return;}
    if(el.dataset.prop==='value'&&active()){const i=active();i.value=el.value;if(i.autoHeight)reflowText(i,true);else reflowText(i);if(i.key)i.entry=i.value.startsWith(i.prefix||'')?i.value.slice((i.prefix||'').length):i.value;canvas();layers();}
  });
  host.addEventListener('change',e=>{
    const el=e.target;
    if(el.matches('.lt-product-type')){recommendedExpanded=false;gallery();return;}
    if(el.matches('.lt-local-category,.lt-local-platform')){localExpanded=false;locals();return;}
    if(el.matches('.lt-import-pdf')){const f=el.files[0];el.value='';receivePdfTemplate(f);return;}
    if(el.matches('.lt-import-excel')){const f=el.files[0];el.value='';receiveExcel(f);return;}
    if(el.matches('.lt-import-backup')){const f=el.files[0];el.value='';restoreLibrary(f);return;}
    if(el.matches('.lt-pdf-page')){showPdfPage(+el.value);return;}
    if(el.matches('.lt-excel-sheet')){try{mapExcel();}catch(err){q('.lt-excel-preview').textContent=err.message;}return;}
    if(el.matches('[data-map-field],.lt-excel-copies')){excelDocs=[];q('[data-act="excel-export"]').disabled=true;q('.lt-excel-preview').textContent='字段已变更，请重新检查并预览。';return;}
    if(el.matches('[data-library-category],[data-library-platform]')){
      const cat=el.dataset.libraryCategory,plat=el.dataset.libraryPlatform;
      libraryAction(cat!==undefined?'category':'platform',+(cat??plat),el.value);return;
    }
    if(el.matches('[data-bind-field]')&&active()){
      const i=active(),key=el.value.trim().slice(0,60);remember();
      if(key){i.key=key;i.entry=i.value;i.prefix='';}else{delete i.key;delete i.entry;delete i.prefix;}
      fields();return;
    }
    if(el.matches('[data-wrap-width]')){
      if(editing&&JSON.stringify(editing.before)!==JSON.stringify(doc)){history.push(editing.before);if(history.length>40)history.shift();}
      editing=null;properties();layers();return;
    }
    if(el.matches('.lt-hazard,[data-lang]')){warningPreview();return;}
    if(el.dataset.quick&&active()){
      if(editing&&JSON.stringify(editing.before)!==JSON.stringify(doc)){history.push(editing.before);if(history.length>40)history.shift();}
      editing=null;properties();return;
    }
    if(el.matches('.lt-pdf-input')){if(el.files[0])loadPdf(el.files[0]);el.value='';return;}
    if(el.matches('[data-lock]')){lockRatio=el.checked;return;}
    if(el.matches('[data-line-axis]')&&active()){
      remember();const i=active();if(i.axis!==el.value){const length=Math.max(i.w,i.h);i.axis=el.value;i.w=i.axis==='vertical'?.1:length;i.h=i.axis==='vertical'?length:.1;fitItem(i);}canvas();properties();return;
    }
    if(el.matches('.lt-image-input')){
      const f=el.files[0];if(!f)return;
      if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>2*1024*1024){msg('请选择不超过 2 MB 的 PNG、JPEG 或 WebP 图片');el.value='';return;}
      const reader=new FileReader();reader.onload=()=>{remember();const i=element('image',doc.w*.1,doc.h*.1,doc.w*.25,doc.h*.25,String(reader.result),3);doc.items.push(i);selected=i.id;render();msg('图片已加入画布');};reader.readAsDataURL(f);el.value='';return;
    }
    if(!el.matches('[data-field],[data-prop],[data-dim]'))return;
    if(editing?.el===el && JSON.stringify(editing.before)!==JSON.stringify(doc)){history.push(editing.before);if(history.length>40)history.shift();}
    else if(!editing && !el.dataset.field && el.dataset.prop!=='value')remember();
    editing=null;
    if(el.dataset.dim){doc[el.dataset.dim]=Math.round(clamp(el.value,10,300)*10)/10;doc.items.forEach(fitItem);}
    if(el.dataset.prop&&active()){
      const i=active(),key=el.dataset.prop;
      if(key==='bold')i.bold=el.checked;
      else if(key!=='value'&&el.type!=='number')i[key]=+el.value;
      fitItem(i);
    }
    if(el.dataset.field){canvas();properties();layers();return;}
    if(el.dataset.prop==='value'){canvas();fields();layers();return;}
    host.querySelectorAll('[data-dim]').forEach(e=>e.value=doc[e.dataset.dim]);
    canvas();properties();layers();fields();
  });
  host.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b||!host.contains(b))return;
    if(b.dataset.industryInfo!==undefined){industryInfo(LabelIndustry.templates[+b.dataset.industryInfo]);return;}
    if(b.dataset.libraryRename!==undefined){
      const n=+b.dataset.libraryRename,name=window.prompt('模板名称',saved[n]?.name||'');
      if(name?.trim())await libraryAction('rename',n,name.trim());return;
    }
    if(b.dataset.libraryCopy!==undefined){await libraryAction('copy',+b.dataset.libraryCopy);return;}
    if(b.dataset.libraryRemove!==undefined){
      const n=+b.dataset.libraryRemove;if(window.confirm('确定删除此本地模板？'))await libraryAction('remove',n);return;
    }
    if(b.dataset.tab){switchTab(b.dataset.tab);return;}
    if(b.dataset.markCat){
      const scope=b.dataset.paletteMode==='dialog'?q('.lt-palette-dialog'):q('.lt-palette-body');
      if(scope){scope.querySelectorAll('[data-mark-cat]').forEach(x=>x.classList.toggle('is-active',x===b));scope.querySelector('.lt-palette-content').innerHTML=paletteContent(b.dataset.markCat);}return;
    }
    if(b.dataset.removeId!==undefined){removeItem(+b.dataset.removeId);return;}
    if(b.dataset.symbol){insertSymbol(b.dataset.symbol);return;}
    if(b.dataset.preset){insertPreset(b.dataset.preset);return;}
    if(b.dataset.deleteLocal!==undefined){
      const n=Number(b.dataset.deleteLocal),item=saved[n];if(!item)return;
      if(!window.confirm('确定删除本地模板「'+(item.name||'未命名模板')+'」？此操作无法撤销。'))return;
      try{await changeLibrary(list=>list.filter((_,i)=>i!==n));msg('本地模板已删除');}
      catch(e){msg(e.message);}return;
    }
    if(b.dataset.peekLocal!==undefined){
      try{const n=+b.dataset.peekLocal,d=restoreTemplate(saved[n]),dialog=q('.lt-preview');
        delete dialog.dataset.template;dialog.dataset.local=String(n);
        q('.lt-preview-title').textContent=d.name+' · '+d.w+' × '+d.h+' mm';
        q('.lt-preview-sheet').innerHTML=svg(d,null,false);dialog.showModal();
      }catch(_){msg('模板数据无效，无法预览。');}return;
    }
    if(b.dataset.peek!==undefined){
      const d=makeTemplate(+b.dataset.peek),dialog=q('.lt-preview');
      delete q('.lt-preview').dataset.local;q('.lt-preview').dataset.template=String(b.dataset.peek);q('.lt-preview-title').textContent=d.name+' · '+d.w+' × '+d.h+' mm';
      q('.lt-preview-sheet').innerHTML=svg(d,null,false);dialog.showModal();return;
    }
    if(b.dataset.platform){platform=b.dataset.platform;recommendedExpanded=false;gallery();const local=q('.lt-local-platform');if(local){local.value=platform==='全部平台'?'':platform;localExpanded=false;locals();}return;}
    if(b.dataset.cat){category=b.dataset.cat;recommendedExpanded=false;gallery();return;}
    if(b.dataset.template!==undefined){remember();doc=makeTemplate(+b.dataset.template);selected=(doc.items.find(i=>i.type==='text')||doc.items[0]).id;zoom=defaultEditorZoom();render();msg('已载入模板，请填写实际信息');focusEditor();return;}
    if(b.dataset.select){selected=+b.dataset.select;canvas();properties();layers();q('.lt-canvas').focus({preventScroll:true});return;}
    if(b.dataset.load!==undefined){const d=saved[+b.dataset.load];if(!d)return;try{const safe=restoreTemplate(d);remember();doc=safe;selected=(doc.items.find(i=>i.type==='text')||doc.items.find(i=>!i.background))?.id;render();focusEditor();msg('已载入本地模板');}catch(_){msg('模板数据无效，无法载入。');}return;}
    if(b.dataset.add){remember();const t=b.dataset.add,i=element(t,doc.w*.1,doc.h*.1,doc.w*.65,t==='line'?.1:doc.h*.2,t==='text'?'输入文字':t==='barcode'?'X001234567':'',3);if(t==='line')i.axis='horizontal';fitItem(i);doc.items.push(i);selected=i.id;render();return;}
    const act=b.dataset.act,i=active();
    if(act==='template-info'){industryInfo(LabelIndustry.templates[doc.industryIndex]);return;}
    if(act==='import-pdf-template'){q('.lt-import-pdf').click();return;}
    if(act==='accept-pdf-template'&&pdfDraft){const d=pdfDraft;useDocument(d);msg('PDF 页面已导入，请检查文字与背景，完成后另存模板。');return;}
    if(act==='manage-templates'){await libraryReady;manageLibrary();return;}
    if(act==='backup-library'){await libraryReady;download(new Blob([JSON.stringify({version:1,templates:saved})],{type:'application/json'}),'label-templates.json');return;}
    if(act==='restore-library'){q('.lt-import-backup').click();return;}
    if(act==='excel-batch'){excelStart();return;}
    if(act==='excel-file'){q('.lt-import-excel').click();return;}
    if(act==='excel-sample'){
      try{const fields=LabelWorkflow.excelFields(doc).map(f=>({...f,sample:doc.items.find(i=>i.id===f.items[0])?.value||''}));
        download(new Blob([LabelWorkflow.makeWorkbook(fields)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'label-fields.xlsx');
      }catch(err){msg(err.message);}return;
    }
    if(act==='excel-preview'){checkExcel();return;}
    if(act==='excel-export'){await exportExcel();return;}
    if(act==='new'){
      dialog('创建空白模板','<label>模板名称<input id="lt-new-name" value="新标签"></label><div class="lt-dim"><label>宽 (mm)<input id="lt-new-w" type="number" min="10" max="300" value="100"></label><label>高 (mm)<input id="lt-new-h" type="number" min="10" max="300" value="100"></label></div><button data-act="create-blank">创建并编辑</button>');return;
    }
    if(act==='create-blank'){
      remember();doc={name:q('#lt-new-name').value.trim()||'新标签',w:clamp(q('#lt-new-w').value,10,300),h:clamp(q('#lt-new-h').value,10,300),items:[]};
      selected=null;q('.lt-editor-dialog').close();render();focusEditor();switchTab('props');return;
    }
    if(act==='qr'){
      dialog('添加二维码','<label>二维码内容<textarea id="lt-qr-value" rows="3" placeholder="输入网址或文字"></textarea></label><p>二维码将以矢量图形生成，请打印后实测扫描。</p><button data-act="insert-qr">生成并插入</button>');return;
    }
    if(act==='insert-qr'){
      const value=q('#lt-qr-value').value.trim();if(!qrPath(value)){q('.lt-dialog-body p').textContent='请输入有效且长度适当的内容。';return;}
      remember();const side=Math.min(25,doc.w*.4,doc.h*.4),n=element('qr',doc.w*.1,doc.h*.1,side,side,value,3);
      doc.items.push(n);selected=n.id;q('.lt-editor-dialog').close();render();switchTab('props');return;
    }
    if(act==='quick-bold'&&i?.type==='text'){remember();i.bold=!i.bold;reflowText(i,true);canvas();properties();return;}
    if(['layer-up','layer-down','layer-top','layer-bottom'].includes(act)&&i){
      const from=doc.items.indexOf(i),to=act==='layer-up'?Math.min(doc.items.length-1,from+1):act==='layer-down'?Math.max(0,from-1):act==='layer-top'?doc.items.length-1:0;
      if(from!==to){remember();doc.items.splice(from,1);doc.items.splice(to,0,i);canvas();layers();}return;
    }
    if(act==='pdf-file'){q('.lt-pdf-input').click();return;}
    if(act==='pdf-slot'){ensureSlot();return;}
    if(act==='clear-pdf'){if(pdfLoading)return;pdfSource=null;pdfBytes=null;pdfName='';q('.lt-pdf-info').textContent='尚未选择文件';return;}
    if(act==='compose'){composePdf();return;}
    if(act==='exit-focus'){q('.label-tool').classList.remove('is-focus');zoom=100;canvas();q('.lt-gallery').scrollIntoView({block:'start'});return;}
    if(act==='close-dialog'){q('.lt-editor-dialog').close();return;}
    if(act==='toggle-palette'){const body=q('.lt-palette-body');body.hidden=!body.hidden;b.textContent=body.hidden?'展开':'收起';b.setAttribute('aria-expanded',String(!body.hidden));return;}
    if(act==='symbols'){symbolPicker();return;}
    if(act==='warning'){warningPicker();return;}
    if(act==='all-langs'){const list=Array.from(host.querySelectorAll('[data-lang]')),check=list.some(e=>!e.checked);list.forEach(e=>e.checked=check);warningPreview();return;}
    if(act==='insert-warnings'){insertWarnings();return;}
    if(act==='fcc-id'){dialog('填写真实 FCC ID','<label>FCC ID<input id="lt-fcc-id" placeholder="输入产品实际编号" maxlength="40"></label><p>仅用于具有相应认证编号的设备。</p><button data-act="insert-fcc">插入编号</button>');return;}
    if(act==='insert-fcc'){const v=q('#lt-fcc-id').value.trim();if(!v)return;q('.lt-editor-dialog').close();addText('FCC ID: '+v);return;}
    if(act==='package'){addText('Packaging instructions: ');return;}
    if(act==='size'){dialog('标签尺寸（mm）','<div class="lt-dim"><label>宽<input id="lt-new-w" type="number" min="10" max="300" value="'+doc.w+'"></label><label>高<input id="lt-new-h" type="number" min="10" max="300" value="'+doc.h+'"></label></div><button data-act="apply-size">应用尺寸</button>');return;}
    if(act==='apply-size'){remember();doc.w=clamp(q('#lt-new-w').value,10,300);doc.h=clamp(q('#lt-new-h').value,10,300);doc.items.forEach(fitItem);q('.lt-editor-dialog').close();render();return;}
    if((act==='width-plus'||act==='width-minus'||act==='width-fit')&&i?.type==='text'){
      remember();
      if(act==='width-fit')fitTextWidth(i);
      else setTextWidth(i,i.w+(act==='width-plus'?1:-1)*Math.max(1,i.w*.1));
      canvas();properties();return;
    }
    if((act==='font-plus'||act==='font-minus')&&i?.type==='text'){remember();i.size=clamp(i.size+(act==='font-plus'?.5:-.5),1,100);reflowText(i,true);canvas();properties();return;}
    if(act==='insert-break'&&i?.type==='text'){
      const box=q('[data-prop="value"]');if(!box)return;
      const start=box.selectionStart??box.value.length,end=box.selectionEnd??start;
      remember();i.value=box.value.slice(0,start)+'\n'+box.value.slice(end);i.autoHeight=true;reflowText(i,true);
      if(i.key)i.entry=i.value.startsWith(i.prefix||'')?i.value.slice((i.prefix||'').length):i.value;
      box.value=i.value;canvas();layers();box.focus({preventScroll:true});box.setSelectionRange(start+1,start+1);return;
    }
    if(act==='edit-text'&&i?.type==='text'){editInline(i);return;}
    if(act==='apply-text'&&i){remember();i.value=q('#lt-edit-value').value;if(i.key)i.entry=i.value.startsWith(i.prefix||'')?i.value.slice((i.prefix||'').length):i.value;q('.lt-editor-dialog').close();render();return;}
    if(act==='edit-preview'){const d=q('.lt-preview');try{const next=d.dataset.local!==undefined?restoreTemplate(saved[+d.dataset.local]):makeTemplate(+d.dataset.template);remember();doc=next;selected=(doc.items.find(i=>i.type==='text')||doc.items[0]).id;d.close();render();focusEditor();}catch(_){msg('模板数据无效，无法载入。');}return;}
    if(act==='close-preview'){q('.lt-preview').close();return;}
    if(act==='gallery'){q('.label-tool').classList.remove('is-focus');zoom=100;q('.lt-gallery').scrollIntoView({block:'start'});return;}
    if(act==='more'){recommendedExpanded=!recommendedExpanded;gallery();return;}
    if(act==='more-local'){localExpanded=!localExpanded;locals();return;}
    if(['fit','fit-width','fit-page'].includes(act)){
      fitMode=act==='fit-width'?'width':act==='fit-page'?'page':'auto';zoom=100;canvas();q('.lt-canvas').scrollTo(0,0);
    }
    if(act==='plus'||act==='minus')setZoom(zoom+(act==='plus'?25:-25));
    if(act==='toggle-properties'){
      const root=q('.label-tool'),hidden=root.classList.toggle('hide-properties');
      b.textContent=hidden?'展开属性栏':'收起属性栏';b.setAttribute('aria-expanded',String(!hidden));requestAnimationFrame(canvas);
    }
    if(act==='pan'){
      const on=q('.lt-canvas').classList.toggle('pan-mode');b.classList.toggle('is-active',on);b.setAttribute('aria-pressed',String(on));
    }
    if(act==='image')q('.lt-image-input').click();
    if(act==='arrange'){remember();arrange(doc);render();msg('模板文字已重新排版');}
    if(act==='undo'){if(history.length){doc=history.pop();selected=doc.items.some(i=>i.id===lastRemovedId)?lastRemovedId:null;lastRemovedId=null;render();}else msg('没有可撤回的操作');}
    if(act==='copy'&&i){remember();const n=copy(i);n.id=++nextId;delete n.key;delete n.role;delete n.prefix;delete n.entry;n.x+=2;n.y+=2;fitItem(n);doc.items.push(n);selected=n.id;render();}
    if(act==='delete'&&i){removeItem(i.id);return;}
    if(act==='save'){
      const name=window.prompt('本地模板名称',doc.name);if(!name?.trim())return;
      const d=copy(doc);d.name=name.trim().slice(0,80);d.category=libraryCategories.includes(doc.category)?doc.category:'未分类';d.platform=platforms.includes(doc.platform)?doc.platform:'通用';
      try{await changeLibrary(list=>[...list,d]);msg('模板已保存在当前浏览器');}catch(e){msg(e.message);}return;
    }
    if(act==='svg'||act==='png'||act==='print'){
      if(doc.items.some(i=>i.type==='barcode'&&!code128(i.value))){msg('请修正条码内容');return;}
      if(act==='svg')download(new Blob([svg(doc,null,false)],{type:'image/svg+xml'}),'label.svg');
      if(act==='png')png();
      if(act==='print')printDocs([doc]);
    }
    if(act==='batch'){
      const values=q('.lt-batch-input').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
      if(!doc.items.some(i=>i.type==='barcode')){msg('请先添加条形码');return;}
      if(!values.length||values.length>100||values.some(v=>!code128(v))){msg('请输入 1–100 行有效 ASCII 条码');return;}
      printDocs(values.map(v=>{const d=copy(doc);d.items.find(i=>i.type==='barcode').value=v;return d;}));
    }
  });
  function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
  function png(){
    const url=URL.createObjectURL(new Blob([svg(doc,null,false)],{type:'image/svg+xml;charset=utf-8'})),img=new Image();
    img.onload=()=>{try{const c=document.createElement('canvas');c.width=Math.round(doc.w/25.4*300);c.height=Math.round(doc.h/25.4*300);c.getContext('2d').drawImage(img,0,0,c.width,c.height);c.toBlob(b=>{if(b)download(b,'label.png');else msg('PNG 导出失败');},'image/png');}catch(_){msg('PNG 导出失败');}finally{URL.revokeObjectURL(url);}};
    img.onerror=()=>{URL.revokeObjectURL(url);msg('图像生成失败');};img.src=url;
  }
  function printDocs(docs){
    const frame=document.createElement('iframe');frame.className='lt-print-frame';document.body.append(frame);
    const d=frame.contentDocument;d.open();d.write('<!doctype html><html><head><meta charset="utf-8"><style>@page{size:'+doc.w+'mm '+doc.h+'mm;margin:0}html,body{margin:0;padding:0}.page{width:'+doc.w+'mm;height:'+doc.h+'mm;overflow:hidden;break-after:page}.page:last-child{break-after:auto}svg{display:block}</style></head><body>'+docs.map(v=>'<div class="page">'+svg(v,null,false)+'</div>').join('')+'</body></html>');d.close();
    const win=frame.contentWindow;win.addEventListener('afterprint',()=>frame.remove(),{once:true});win.focus();win.print();msg('请在打印窗口选择实际大小');
  }
  function pdfLibrary(){
    if(window.PDFLib)return Promise.resolve(window.PDFLib);
    if(!vendorPromise)vendorPromise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='label-pdf-lib.js?v=1';
      script.onload=()=>window.PDFLib?resolve(window.PDFLib):reject(new Error('PDF 组件不可用'));
      script.onerror=()=>reject(new Error('PDF 组件加载失败'));document.head.append(script);
    }).catch(e=>{vendorPromise=null;throw e;});
    return vendorPromise;
  }
  function ensureSlot(){
    let slot=doc.items.find(i=>i.type==='pdfslot');
    if(!slot){
      remember();
      const barcode=doc.items.find(i=>i.type==='barcode');
      if(barcode){barcode.type='pdfslot';barcode.value='';slot=barcode;}
      else{
        const page=pdfSource?.getPage(0).getSize(),ratio=page?page.width/page.height:3;
        const w=Math.min(doc.w*.8,(doc.h*.35)*ratio),h=w/ratio;
        slot=element('pdfslot',(doc.w-w)/2,Math.max(0,doc.h-h-Math.min(2,doc.h*.03)),w,h,'',3);
        doc.items.push(slot);
      }
    }
    selected=slot.id;render();switchTab('props');
  }
  async function loadPdf(file){
    if(pdfLoading)return;
    const info=q('.lt-pdf-info');
    if(!/\.pdf$/i.test(file.name)||file.size>20*1024*1024){info.textContent='请选择不超过 20 MB 的 PDF 文件。';return;}
    pdfLoading=true;info.textContent='正在读取 PDF…';
    try{
      const lib=await pdfLibrary(),bytes=new Uint8Array(await file.arrayBuffer()),source=await lib.PDFDocument.load(bytes);
      if(source.getPageCount()<1||source.getPageCount()>100)throw new Error('PDF 页数须为 1–100');
      const size=source.getPage(0).getSize();if(!(size.width>0&&size.height>0))throw new Error('PDF 页面尺寸无效');
      pdfSource=source;pdfBytes=bytes;pdfName=file.name;
      info.textContent=pdfName+' · '+source.getPageCount()+' 页 · '+(size.width*25.4/72).toFixed(1)+' × '+(size.height*25.4/72).toFixed(1)+' mm';
      ensureSlot();switchTab('pdf');msg('条码 PDF 已载入，可定位条码区域');
    }catch(e){info.textContent='读取失败，请检查 PDF 是否损坏、加密或超出限制。'+(e.message?' '+e.message:'');}
    finally{pdfLoading=false;}
  }
  async function labelPng(d){
    const clean=copy(d);clean.items=clean.items.filter(i=>i.type!=='pdfslot');
    const url=URL.createObjectURL(new Blob([svg(clean,null,false)],{type:'image/svg+xml;charset=utf-8'}));
    try{
      const img=await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=url;});
      const c=document.createElement('canvas');c.width=Math.round(d.w/25.4*300);c.height=Math.round(d.h/25.4*300);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      return await new Promise((resolve,reject)=>c.toBlob(b=>b?b.arrayBuffer().then(resolve,reject):reject(new Error('图像生成失败')),'image/png'));
    }finally{URL.revokeObjectURL(url);}
  }
  function zipStore(entries){
    const enc=new TextEncoder(),locals=[],central=[];let offset=0,centralSize=0;
    function crc(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
    function header(n){const b=new Uint8Array(n);return [b,new DataView(b.buffer)];}
    for(const entry of entries){
      const name=enc.encode(entry.name),data=entry.data,checksum=crc(data);
      const [l,lv]=header(30);lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);lv.setUint16(12,33,true);lv.setUint32(14,checksum,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,name.length,true);
      const [c,cv]=header(46);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(14,33,true);cv.setUint32(16,checksum,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);
      locals.push(l,name,data);central.push(c,name);offset+=l.length+name.length+data.length;centralSize+=c.length+name.length;
    }
    const [end,v]=header(22);v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);
    return new Blob([...locals,...central,end],{type:'application/zip'});
  }
  async function composePdf(){
    if(pdfLoading)return;
    const slot=doc.items.find(i=>i.type==='pdfslot'),info=q('.lt-pdf-info'),button=q('[data-act=compose]');
    if(!pdfSource||!pdfBytes||!slot){info.textContent='请先选择 PDF 并添加条码区域。';return;}
    const snapshot=copy(doc),region=copy(slot),sourceBytes=pdfBytes.slice(),mode=q('.lt-pdf-mode').value,fit=q('.lt-pdf-fit').value;
    pdfLoading=true;button.disabled=true;
    try{
      const lib=await pdfLibrary(),source=await lib.PDFDocument.load(sourceBytes),count=source.getPageCount(),pt=72/25.4;
      const sizes=source.getPages().map(p=>p.getSize()),rw=region.w*pt,rh=region.h*pt;
      if(fit==='actual'&&sizes.some(s=>s.width>rw+.01||s.height>rh+.01))throw new Error('原始条码尺寸超过放置区域，请放大区域或选择等比例适应');
      info.textContent='正在生成标签…';
      const background=await labelPng(snapshot),entries=[],out=mode==='one'?await lib.PDFDocument.create():null;
      const bg=out?await out.embedPng(background):null;
      for(let n=0;n<count;n++){
        const target=out||await lib.PDFDocument.create(),image=bg||await target.embedPng(background);
        const page=target.addPage([snapshot.w*pt,snapshot.h*pt]);page.drawImage(image,{x:0,y:0,width:snapshot.w*pt,height:snapshot.h*pt});
        const [embedded]=await target.embedPdf(sourceBytes,[n]),s=sizes[n],scale=fit==='actual'?1:Math.min(rw/s.width,rh/s.height),w=s.width*scale,h=s.height*scale;
        page.drawRectangle({x:region.x*pt,y:(snapshot.h-region.y-region.h)*pt,width:rw,height:rh,color:lib.rgb(1,1,1)});
        page.drawPage(embedded,{x:region.x*pt+(rw-w)/2,y:(snapshot.h-region.y-region.h)*pt+(rh-h)/2,width:w,height:h});
        if(!out)entries.push({name:'label-'+String(n+1).padStart(3,'0')+'.pdf',data:await target.save()});
        info.textContent='已处理 '+(n+1)+' / '+count+' 页';
      }
      if(out)download(new Blob([await out.save()],{type:'application/pdf'}),'labels.pdf');
      else download(zipStore(entries),'labels.zip');
      info.textContent='合成完成 · '+count+' 张标签';
    }catch(e){info.textContent='合成失败：'+(e.message||'请检查 PDF');}
    finally{pdfLoading=false;button.disabled=false;}
  }
  switchTab('props');
  const drop=q('.lt-drop');
  for(const event of ['dragenter','dragover'])drop.addEventListener(event,e=>{e.preventDefault();drop.classList.add('is-drag');});
  for(const event of ['dragleave','drop'])drop.addEventListener(event,e=>{e.preventDefault();drop.classList.remove('is-drag');if(event==='drop'&&e.dataTransfer.files[0])loadPdf(e.dataTransfer.files[0]);});
  const stage=q('.lt-canvas');
  let spacePan=false,panDrag=null;
  const stopPan=()=>{panDrag=null;stage.classList.remove('is-panning');};
  window.addEventListener('keydown',e=>{
    if(!host.isConnected)return;
    if(e.code==='Space'&&document.activeElement===stage){e.preventDefault();spacePan=true;stage.classList.add('can-pan');}
  });
  window.addEventListener('keyup',e=>{if(e.code==='Space'){spacePan=false;stage.classList.remove('can-pan');}});
  window.addEventListener('blur',()=>{spacePan=false;stage.classList.remove('can-pan');stopPan();});
  stage.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&!e.metaKey)return;
    e.preventDefault();setZoom(zoom+(e.deltaY<0?10:-10),e.clientX,e.clientY);
  },{passive:false});
  const isTextEntry=el=>!!el?.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]');
  stage.addEventListener('keydown',e=>{
    if(isTextEntry(e.target)||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='+'||e.key==='='){e.preventDefault();setZoom(zoom+25);}
    if(e.key==='-'){e.preventDefault();setZoom(zoom-25);}
  });
  host.addEventListener('keydown',e=>{
    if(isTextEntry(e.target)||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||q('.lt-editor-dialog').open||q('.lt-preview').open)return;
    if(!q('.label-tool').classList.contains('is-focus'))return;
    if((e.key==='Delete'||e.key==='Backspace')&&active()){
      e.preventDefault();removeItem(selected);stage.focus({preventScroll:true});
    }
  });
  function point(e){const s=q('.lt-sheet svg'),p=s.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(s.getScreenCTM().inverse());}
  function finishInline(commit){
    if(!inline)return;
    const {el,id,before,toolbar}=inline;inline=null;
    let i=doc.items.find(v=>v.id===id);
    const original=before.items.find(v=>v.id===id);
    if(i&&original){
      if(commit){
        i.value=el.value;
        const changed=i.value!==original.value||i.size!==original.size||i.bold!==original.bold;
        if(changed){
          history.push(before);if(history.length>40)history.shift();
          if(i.type==='text'){i.autoHeight=true;reflowText(i,true);}
          if(i.key)i.entry=i.value.startsWith(i.prefix||'')?i.value.slice((i.prefix||'').length):i.value;
        }
      }else{
        const n=doc.items.indexOf(i);doc.items[n]=copy(original);i=doc.items[n];
      }
    }
    el.remove();toolbar?.remove();canvas();fields();layers();properties();
  }
  function editInline(i){
    if(!i||!['text','barcode','qr'].includes(i.type))return;
    if(inline)finishInline(true);
    const sheet=q('.lt-sheet'),scale=sheet.getBoundingClientRect().width/doc.w;
    const el=document.createElement('textarea');el.className='lt-inline-editor';el.value=i.value;
    el.setAttribute('aria-label','直接编辑画布文字');
    const position=()=>Object.assign(el.style,{left:i.x*scale+'px',top:i.y*scale+'px',width:Math.max(70,i.w*scale)+'px',
      height:Math.max(34,i.h*scale)+'px',fontSize:Math.max(6,i.size*scale)+'px',fontWeight:i.bold?'700':'400'});
    position();
    const before=copy(doc);
    let toolbar=null;
    if(i.type==='text'){
      toolbar=document.createElement('div');toolbar.className='lt-inline-style';toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','页内文字样式');
      toolbar.innerHTML='<label>字号 (mm)<input class="lt-inline-size" type="number" min="1" max="100" step=".1"></label><button type="button" data-step="-1" aria-label="减小字号">−</button><button type="button" data-step="1" aria-label="增大字号">+</button><input class="lt-inline-range" type="range" min="0" max="100" step="1" aria-label="滑动调整字号"><button type="button" class="lt-inline-bold" aria-pressed="false"><b>加粗</b></button><button type="button" class="lt-inline-finish">完成</button>';
      sheet.append(toolbar);
      const size=toolbar.querySelector('.lt-inline-size'),range=toolbar.querySelector('.lt-inline-range'),bold=toolbar.querySelector('.lt-inline-bold');
      const sync=()=>{size.value=Math.round(i.size*10)/10;range.value=Math.round(Math.log(i.size)/Math.log(100)*100);bold.setAttribute('aria-pressed',String(!!i.bold));};
      const update=(value)=>{if(!Number.isFinite(value))return;i.size=clamp(Math.round(value*10)/10,1,100);i.autoHeight=true;reflowText(i,true);position();canvas();sync();};
      sync();
      size.addEventListener('input',()=>{const n=Number(size.value);if(size.value!==''&&n>=1&&n<=100){i.size=n;i.autoHeight=true;reflowText(i,true);position();canvas();range.value=Math.round(Math.log(n)/Math.log(100)*100);}});
      size.addEventListener('change',()=>update(Number(size.value)||i.size));
      range.addEventListener('input',()=>update(Math.pow(100,Number(range.value)/100)));
      toolbar.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>update(i.size+Number(b.dataset.step)*.1)));
      bold.addEventListener('click',()=>{i.bold=!i.bold;i.autoHeight=true;reflowText(i,true);position();canvas();sync();});
      toolbar.querySelector('.lt-inline-finish').addEventListener('click',()=>finishInline(true));
      const left=Math.max(0,Math.min(i.x*scale,sheet.clientWidth-toolbar.offsetWidth));
      toolbar.style.left=left+'px';
      const top=i.y*scale-toolbar.offsetHeight-5;
      toolbar.style.top=(top>=0?top:Math.min(sheet.clientHeight-toolbar.offsetHeight,(i.y+i.h)*scale+5))+'px';
      toolbar.addEventListener('focusout',e=>{if(e.relatedTarget===el||toolbar.contains(e.relatedTarget))return;setTimeout(()=>{if(inline?.el===el&&document.activeElement!==el&&!toolbar.contains(document.activeElement))finishInline(true);},0);});
    }
    inline={el,id:i.id,before,toolbar};sheet.append(el);
    el.addEventListener('input',()=>{i.value=el.value;if(i.type==='text'){i.autoHeight=true;reflowText(i,true);}canvas();});
    el.addEventListener('blur',e=>{if(inline?.el!==el||e.relatedTarget&&toolbar?.contains(e.relatedTarget))return;finishInline(true);});
    el.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();finishInline(false);}
      if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();finishInline(true);}
    });
    el.focus();el.select();
  }
  stage.addEventListener('pointerdown',e=>{
    if(e.button===1||(e.button===0&&(spacePan||stage.classList.contains('pan-mode')))){
      panDrag={x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop,editorTop:q('.label-tool').scrollTop};
      stage.classList.add('is-panning');stage.setPointerCapture(e.pointerId);e.preventDefault();return;
    }
    if(e.button!==0)return;
    if(inline){if(e.target===inline.el||inline.toolbar?.contains(e.target))return;finishInline(true);}
    stage.focus({preventScroll:true});
    const handle=e.target.closest('[data-resize]'),g=e.target.closest('[data-id]');
    if(handle&&active()){
      const i=active(),p=point(e);
      const matrix=q('.lt-sheet > svg').getScreenCTM();
      drag={mode:'resize',id:i.id,corner:handle.dataset.resize,original:copy(i),px:p.x,py:p.y,
        clientX:e.clientX,clientY:e.clientY,scaleX:Math.hypot(matrix.a,matrix.b),scaleY:Math.hypot(matrix.c,matrix.d),pointerId:e.pointerId,moved:false};
      stage.setPointerCapture(e.pointerId);e.preventDefault();return;
    }
    if(!g){lastClick=null;return;}
    const id=+g.dataset.id,i=doc.items.find(v=>v.id===id);if(!i)return;
    const now=Date.now(),p=point(e);
    if(lastClick&&lastClick.id===id&&now-lastClick.time<400&&Math.abs(p.x-lastClick.x)+Math.abs(p.y-lastClick.y)<2&&['text','barcode','qr'].includes(i.type)){
      selected=id;lastClick=null;canvas();properties();layers();editInline(i);e.preventDefault();return;
    }
    lastClick={id,time:now,x:p.x,y:p.y};selected=id;
    const matrix=q('.lt-sheet > svg').getScreenCTM();
    drag={mode:'move',id,px:p.x,py:p.y,x:i.x,y:i.y,clientX:e.clientX,clientY:e.clientY,
      scaleX:Math.hypot(matrix.a,matrix.b),scaleY:Math.hypot(matrix.c,matrix.d),pointerId:e.pointerId,moved:false};
    stage.setPointerCapture(e.pointerId);canvas();properties();layers();e.preventDefault();
  });
  document.addEventListener('pointermove',onPointerMove);
  function onPointerMove(e){
    if(!host.isConnected){document.removeEventListener('pointermove',onPointerMove);document.removeEventListener('pointerup',end);document.removeEventListener('pointercancel',end);return;}
    if(panDrag){
      stage.scrollLeft=panDrag.left-(e.clientX-panDrag.x);
      const dy=e.clientY-panDrag.y;
      if(stage.scrollHeight>stage.clientHeight+1)stage.scrollTop=panDrag.top-dy;
      else q('.label-tool').scrollTop=panDrag.editorTop-dy;
      return;
    }
    if(!drag||e.pointerId!==drag.pointerId)return;const i=doc.items.find(x=>x.id===drag.id);if(!i)return;
    const dx=(e.clientX-drag.clientX)/drag.scaleX,dy=(e.clientY-drag.clientY)/drag.scaleY;
    if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<.2)return;
    if(!drag.moved){remember();drag.moved=true;lastClick=null;}
    if(drag.mode==='resize'){
      const o=drag.original;
      if(i.type==='text'&&(drag.corner==='w'||drag.corner==='e')){
        Object.assign(i,textSideGeometry(o,drag.corner,dx,doc.w));
        i.size=o.size;i.autoHeight=true;reflowText(i,true);canvas();return;
      }
      const west=drag.corner.includes('w'),north=drag.corner.includes('n');
      const anchorX=west?o.x+o.w:o.x,anchorY=north?o.y+o.h:o.y;
      let w=Math.max(1,o.w+(west?-dx:dx)),h=Math.max(1,o.h+(north?-dy:dy));
      const proportional=['text','symbol','image','barcode','qr'].includes(i.type)&&!e.shiftKey&&(i.type==='text'||i.type==='barcode'||lockRatio);
      if(proportional){
        const scale=Math.max(.1,Math.abs(dx/o.w)>Math.abs(dy/o.h)?w/o.w:h/o.h);
        const maxScale=Math.min((west?anchorX:doc.w-anchorX)/o.w,(north?anchorY:doc.h-anchorY)/o.h,i.type==='text'?100/o.size:Infinity);
        const factor=Math.max(.01,Math.min(scale,maxScale));
        w=o.w*factor;h=o.h*factor;
        if(i.type==='text')i.size=clamp(o.size*factor,1,100);
      }else{
        w=Math.min(w,west?anchorX:doc.w-anchorX);h=Math.min(h,north?anchorY:doc.h-anchorY);
      }
      i.w=w;i.h=h;i.x=west?anchorX-w:anchorX;i.y=north?anchorY-h:anchorY;fitItem(i);
    }else{i.x=drag.x+dx;i.y=drag.y+dy;fitItem(i);}
    canvas();
  }
  function end(e){if(!host.isConnected){document.removeEventListener('pointermove',onPointerMove);document.removeEventListener('pointerup',end);document.removeEventListener('pointercancel',end);return;}if(panDrag)stopPan();if(drag&&e.pointerId===drag.pointerId){drag=null;properties();layers();}}
  document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
  stage.addEventListener('lostpointercapture',end);
  q('.lt-side-controls').addEventListener('click',e=>{
    const button=e.target.closest('[data-resize]'),i=active();
    if(!button||e.detail!==0||i?.type!=='text')return;
    remember();Object.assign(i,textSideGeometry(i,button.dataset.resize,button.dataset.resize==='w'?-1:1,doc.w));
    i.autoHeight=true;reflowText(i,true);canvas();properties();
  });
  q('.lt-editor-dialog').addEventListener('close',()=>{
    ++pdfRequest;pdfDraft=null;if(importSource){const old=importSource;importSource=null;old.pdf.destroy().catch(()=>{});}
  });
  render();libraryReady.then(()=>{if(host.isConnected)locals();});
  let lastCols=galleryCols();
  const updateGallerySize=()=>{if(!host.isConnected){window.removeEventListener('resize',updateGallerySize);return;}const cols=galleryCols();if(cols!==lastCols){lastCols=cols;locals();gallery();}};
  window.addEventListener('resize',updateGallerySize);
  if(typeof ResizeObserver!=='undefined'){
    const observer=new ResizeObserver(()=>{if(!host.isConnected){observer.disconnect();return;}canvas();});observer.observe(stage);
  }
}
root.LabelTool={mount,code128,makeTemplate,catalog,svg,warnings,fieldNames};
if(typeof module==='object'&&module.exports)module.exports=root.LabelTool;
})(typeof window!=='undefined'?window:globalThis);











