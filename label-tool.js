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
function element(type,x,y,w,h,value,size){return {id:++nextId,type,x,y,w,h,value,size:size||3,bold:false};}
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
function renderItem(it,selected,interactive){
  const {x,y,w,h}=it;let content='';
  if(it.type==='text'){
    const size=clamp(it.size,1,20), lines=wrap(it.value,w,size,it.bold),lineHeight=size*1.2;
    content='<svg x="0" y="0" width="'+w+'" height="'+h+'" overflow="hidden"><text fill="#111" font-family="Arial, Noto Sans CJK SC, sans-serif" font-size="'+size+'" font-weight="'+(it.bold?700:400)+'">'+lines.map((line,i)=>'<tspan x="0" y="'+(size+i*lineHeight)+'">'+esc(line)+'</tspan>').join('')+'</text></svg>';
  }else if(it.type==='barcode'){
    const pattern=code128(it.value);
    if(pattern){
      const modules=Array.from(pattern,Number).reduce((a,b)=>a+b,0), unit=w/(modules+20);
      const labelSize=Math.min(clamp(it.size,1,8),h*.28),barHeight=Math.max(1,h-labelSize*1.5);
      let pos=10*unit;
      for(let i=0;i<pattern.length;i++){const bw=Number(pattern[i])*unit;if(i%2===0)content+='<rect x="'+pos+'" y="0" width="'+bw+'" height="'+barHeight+'" fill="#000"/>';pos+=bw;}
      content+='<text x="'+w/2+'" y="'+(h-labelSize*.2)+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="'+labelSize+'" fill="#000">'+esc(it.value)+'</text>';
    }else content='<text x="0" y="3" font-size="2.5" fill="#a33">条码需为非空 ASCII 字符</text>';
  }else if(it.type==='image' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(it.value)) {
    content='<image href="'+esc(it.value)+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid meet"/>';
  }else if(it.type==='box')content='<rect x=".25" y=".25" width="'+Math.max(.1,w-.5)+'" height="'+Math.max(.1,h-.5)+'" fill="none" stroke="#111" stroke-width=".5"/>';
  else if(it.type==='line'){
    const end=it.axis==='vertical'?'0 '+h:w+' 0';
    content='<path d="M0 0 L'+end+'" stroke="#111" stroke-width="'+(it.stroke||.45)+'"/>';
    if(interactive)content+='<path d="M0 0 L'+end+'" stroke="transparent" stroke-width="2.4" fill="none" pointer-events="stroke"/>';
    if(selected&&interactive)content+='<path d="M0 0 L'+end+'" stroke="#168461" stroke-width=".7" stroke-dasharray="1 1"/>';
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
  const border=interactive&&!['line','box'].includes(it.type)?'<rect width="'+w+'" height="'+h+'" fill="transparent" stroke="'+(selected?'#168461':'transparent')+'" stroke-width=".45" stroke-dasharray="1 1"/>':'';
  const boxHit=interactive&&it.type==='box'?'<rect x=".25" y=".25" width="'+Math.max(.1,w-.5)+'" height="'+Math.max(.1,h-.5)+'" fill="none" stroke="transparent" stroke-width="2.4" pointer-events="stroke"/>'+(selected?'<rect width="'+w+'" height="'+h+'" fill="none" stroke="#168461" stroke-width=".65" stroke-dasharray="1 1" pointer-events="none"/>':''):'';

  return '<g '+(interactive?'data-id="'+it.id+'" ':'')+'transform="translate('+x+' '+y+')">'+content+boxHit+border+'</g>';
}
function svg(doc,selected,interactive){
  return '<svg xmlns="http://www.w3.org/2000/svg" '+(interactive?'class="lt-svg" ':'')+'width="'+doc.w+'mm" height="'+doc.h+'mm" viewBox="0 0 '+doc.w+' '+doc.h+'"><rect width="100%" height="100%" fill="white"/>'+doc.items.map(it=>renderItem(it,it.id===selected,interactive)).join('')+'</svg>';
}
const fieldNames={
 title:'标签标题', product:'Product name',model:'Model',brand:'Brand',manufacturer:'Manufacturer',address:'Address',
 email:'Email',phone:'Phone',batch:'Batch / Lot',serial:'Serial number',origin:'Country of origin',
 date:'Production date',eu:'EU responsible person',uk:'UK contact',importer:'Importer',
 material:'Material',size:'Size',care:'Care instructions',warning:'Warning',age:'Age guidance',
 quantity:'Quantity',vol:'Net contents',ingredients:'Ingredients',expiry:'Expiry date',
 sku:'SKU',fnsku:'FNSKU',carton:'Carton number',weight:'Gross weight',package:'Packaging instructions',
 voltage:'Rated voltage',power:'Rated power',country:'Market'
};
const examples={product:'Product name here',model:'Model number',brand:'Brand name',manufacturer:'Company name',
 address:'Street, city, postcode, country',email:'contact@example.com',phone:'+00 000 000 000',
 batch:'LOT-001',serial:'SN-001',origin:'China',date:'YYYY-MM-DD',eu:'Company name',
 uk:'Company name',importer:'Company name',material:'Material composition',size:'Size / dimensions',
 care:'Enter care instructions',warning:'Enter applicable warning',age:'Enter age guidance',
 quantity:'1 pc',vol:'100 ml',ingredients:'Enter ingredients',expiry:'YYYY-MM-DD',sku:'SKU-001',
 fnsku:'X001234567',carton:'1 / 1',weight:'1 kg',package:'Enter packaging instructions',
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
function makeTemplate(index){
  const [category,name,w,h,keys]=catalog[index]||catalog[0];
  const doc={templateId:index,category,name,w,h,items:[]};
  const list=keys.split(' '), barcode=list.includes('fnsku')||(category==='包装与物流'&&list.includes('sku')&&index!==27);
  if(barcode){
    const key=list.find(k=>k==='fnsku'||k==='sku');
    if(list.length>1){const t=element('text',3,2,w-6,6,examples.product,3);t.key='product';t.prefix='';t.entry=examples.product;doc.items.push(t);}
    const b=element('barcode',3,list.length>1?10:2,w-6,list.length>1?h-12:h-4,examples[key],2.3);
    b.key=key;b.prefix='';b.entry=examples[key];doc.items.push(b);return doc;
  }
  doc.table=true;
  const frame=element('box',0,0,w,h,'',1);frame.role='table-frame';doc.items.push(frame);
  const split=element('line',0,0,.1,h,'',1);split.role='table-split';split.axis='vertical';doc.items.push(split);
  list.slice(1).forEach((_,n)=>{const line=element('line',0,0,w,.1,'',1);line.axis='horizontal';line.role='table-row';line.row=n+1;doc.items.push(line);});
  list.forEach((key,row)=>{
    const label=element('text',0,0,w,h,fieldNames[key]+':',3);label.bold=true;label.role='cell-label';label.row=row;doc.items.push(label);
    const value=element('text',0,0,w,h,examples[key],3);value.key=key;value.prefix='';value.entry=examples[key];value.role='cell-value';value.row=row;doc.items.push(value);
  });
  arrange(doc);return doc;
}
function arrangeTable(doc){
  const labels=doc.items.filter(i=>i.role==='cell-label').sort((a,b)=>a.row-b.row);
  if(!labels.length)return;
  const m=Math.min(3,Math.max(1.4,doc.w*.035)),w=doc.w-2*m;
  const splitX=m+w*.35,pad=Math.min(1.4,doc.w*.018),maxH=doc.h-2*m;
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
}
function arrange(doc){if(doc.table)arrangeTable(doc);else legacyArrange(doc);}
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
    if(i.type==='text'&&wrap(i.value,i.w,i.size,i.bold).length*i.size*1.2>i.h+.5)out.push('文字框可能裁切，请增加高度或自动排版');
    if(i.type==='barcode'){
      const p=code128(i.value);
      if(!p)out.push('条码必须为非空 ASCII 字符');
      else if(i.w/(Array.from(p,Number).reduce((a,b)=>a+b,0)+20)<.19)out.push('条码模块过窄，建议增宽并实测扫描');
    }
  }
  return [...new Set(out)];
}
function mount(host){
  let doc=makeTemplate(0),selected=doc.items[0].id,history=[],drag=null,zoom=100,category='全部',query='',limit=6,editing=null;
  let saved=[];try{saved=JSON.parse(localStorage.getItem('label-tool-templates')||'[]');if(!Array.isArray(saved))saved=[];}catch(_){}
  const cats=['全部',...new Set(catalog.map(c=>c[0]))];
  host.innerHTML='<section class="label-tool"><header class="lt-header"><div><p>LABEL STUDIO</p><h1>标签合成工具</h1><span>选择模板，填写信息，按实际尺寸预览与打印</span></div></header>'+
  '<section class="lt-gallery"><div class="lt-gallery-head"><div><h2>推荐模板</h2><p>原创可编辑示例，使用前请替换示例信息。</p></div><input class="lt-search" type="search" placeholder="搜索模板、用途或字段" aria-label="搜索模板"></div>'+
  '<div class="lt-cats"></div><div class="lt-cards"></div><button class="lt-more" type="button" data-act="more">查看更多模板</button></section><dialog class="lt-preview"><div class="lt-preview-head"><strong class="lt-preview-title"></strong><button data-act="close-preview">关闭</button></div><div class="lt-preview-sheet"></div><button data-act="edit-preview">打开并编辑此模板</button><p>矢量模板预览 · 实际打印尺寸以毫米设置为准</p></dialog>'+
  '<div class="lt-focus-head"><button data-act="exit-focus">← 返回模板库</button><input class="lt-name" aria-label="模板名称"><button data-act="save">另存模板</button><button data-act="svg">SVG</button><button data-act="png">PNG</button><button class="lt-primary" data-act="print">打印 / PDF</button></div>'+
  '<dialog class="lt-editor-dialog"><div class="lt-preview-head"><strong class="lt-dialog-title"></strong><button data-act="close-dialog">关闭</button></div><div class="lt-dialog-body"></div></dialog>'+
  '<div class="lt-layout"><aside class="lt-panel"><h2>标签尺寸</h2><div class="lt-dim"><label>宽 (mm)<input data-dim="w" type="number" min="10" max="300" step=".1"></label><label>高 (mm)<input data-dim="h" type="number" min="10" max="300" step=".1"></label></div>'+
  '<h2>添加元素</h2><div class="lt-tools"><button data-add="text">文字</button><button data-add="barcode">条形码</button><button data-add="box">矩形</button><button data-add="line">线条</button><button data-act="image">图片 / 标志</button></div><input class="lt-image-input" type="file" accept="image/png,image/jpeg,image/webp" hidden>'+
  '<h2>图层</h2><div class="lt-layers"></div><h2>本地模板</h2><div class="lt-local"></div><button data-act="save">保存当前模板</button></aside>'+
  '<main class="lt-stage"><div class="lt-stage-head"><strong>标签预览</strong><span class="lt-size"></span><button data-act="gallery">返回模板库</button></div>' +
  '<div class="lt-toolbar" aria-label="画布工具"><button data-act="undo">↶ 撤回</button><button data-add="line">╱ 线条</button><button data-add="box">▭ 矩形</button><button data-add="text">T 文字</button><button data-act="symbols">◇ 标志</button><button data-act="warning">△ 警示语</button><button data-act="image">▧ 图片</button><button data-act="package">▣ 包装说明</button><button data-add="barcode">▥ 条码</button><button data-act="size">↔ 调整尺寸</button></div>'+
  '<div class="lt-zoom"><button data-act="minus" aria-label="缩小">−</button><span class="lt-zoom-value">100%</span><button data-act="plus" aria-label="放大">+</button><button data-act="fit">适应画布</button></div>'+
  '<div class="lt-canvas"></div><p class="lt-hint">点击元素选中并拖动。放大仅影响预览，不改变打印尺寸。</p><div class="lt-warnings" role="status"></div></main>'+
  '<aside class="lt-panel lt-properties"><h2>填写模板信息</h2><div class="lt-fields"></div><button data-act="arrange">自动排版</button><h2>元素属性</h2><div class="lt-props"></div>'+
  '<div class="lt-actions"><button data-act="undo">撤回</button><button data-act="copy">复制</button><button data-act="delete">删除</button></div><div class="lt-focus-layers"><h2>图层</h2><div class="lt-layers-copy"></div></div></aside></div>'+
  '<section class="lt-output"><div><h2>打印与导出</h2><p>打印选择实际大小 / 100%，关闭页眉页脚。标志和标签内容需按产品及销售地核实。</p></div>'+
  '<div class="lt-actions"><button data-act="svg">导出矢量 SVG</button><button data-act="png">导出 300 DPI PNG</button><button class="lt-primary" data-act="print">打印 / 保存 PDF</button></div></section>'+
  '<details class="lt-batch"><summary>批量条码打印</summary><p>每行一个条码，替换第一个条形码元素，最多 100 张。</p><textarea class="lt-batch-input" rows="4" placeholder="X001234567&#10;X001234568"></textarea><button data-act="batch">批量打印 / 保存 PDF</button></details><p class="lt-message" role="status" aria-live="polite"></p></section>';
  const q=s=>host.querySelector(s),msg=t=>q('.lt-message').textContent=t;
  const active=()=>doc.items.find(i=>i.id===selected);
  const remember=()=>{history.push(copy(doc));if(history.length>40)history.shift();};
  function gallery(){
    q('.lt-cats').innerHTML=cats.map(c=>'<button data-cat="'+esc(c)+'" class="'+(category===c?'is-active':'')+'">'+esc(c)+'</button>').join('');
    const term=query.trim().toLowerCase();
    const matches=catalog.map((c,i)=>({c,i})).filter(({c})=>(category==='全部'||c[0]===category)&&(!term||c.join(' ').toLowerCase().includes(term)));
    q('.lt-cards').innerHTML=matches.slice(0,limit).map(({c,i})=>{
      const d=makeTemplate(i);
      return '<div class="lt-card-wrap"><button class="lt-card '+(doc.templateId===i?'is-active':'')+'" data-template="'+i+'"><span class="lt-thumb">'+svg(d,null,false)+'</span><strong>'+esc(c[1])+'</strong><small>'+esc(c[0])+' · '+c[2]+' × '+c[3]+' mm</small></button><button class="lt-peek" data-peek="'+i+'" aria-label="放大预览 '+esc(c[1])+'">放大</button></div>';
    }).join('')||'<p class="lt-empty">没有找到匹配的模板</p>';
    q('.lt-more').hidden=matches.length<=limit;
    q('.lt-more').textContent='查看更多模板（'+Math.max(0,matches.length-limit)+'）';
  }
  function canvas(){
    const stage=q('.lt-canvas'),base=3.77952756;
    const fit=Math.max(.1,Math.min(3,(stage.clientWidth-36)/(doc.w*base),Math.max(200,stage.clientHeight-36)/(doc.h*base)));
    q('.lt-sheet').style.width=(doc.w*base*fit*zoom/100)+'px';
    q('.lt-sheet').innerHTML=svg(doc,selected,true);
    q('.lt-name').value=doc.name;
    q('.lt-size').textContent=doc.w+' × '+doc.h+' mm';
    q('.lt-zoom-value').textContent=zoom+'%';
    const warn=warnings(doc);
    q('.lt-warnings').textContent=warn.join('；');
    q('.lt-warnings').hidden=!warn.length;
  }
  q('.lt-canvas').innerHTML='<div class="lt-sheet"></div>';
  function fields(){
    const items=doc.items.filter(i=>i.key);
    q('.lt-fields').innerHTML=items.map(i=>'<label>'+esc(fieldNames[i.key]||i.key)+'<textarea rows="2" data-field="'+i.id+'">'+esc(i.entry??'')+'</textarea></label>').join('')||'<p>当前标签没有预设字段。</p>';
  }
  function properties(){
    const i=active(),p=q('.lt-props');if(!i){p.innerHTML='<p>请选择元素</p>';return;}
    const number=(key,name,min,max)=>'<label>'+name+'<input data-prop="'+key+'" type="number" value="'+esc(Math.round(i[key]*100)/100)+'" min="'+min+'" max="'+max+'" step=".1"></label>';
    p.innerHTML=(['text','barcode'].includes(i.type)?'<label>内容<textarea data-prop="value" rows="3">'+esc(i.value)+'</textarea></label>':'')+
      '<div class="lt-dim">'+number('x','X (mm)',0,doc.w)+number('y','Y (mm)',0,doc.h)+number('w','宽 (mm)',i.type==='line'?.1:1,doc.w)+number('h','高 (mm)',i.type==='line'?.1:1,doc.h)+
      (['text','barcode'].includes(i.type)?number('size','字号 (mm)',1,20):'')+'</div>'+
      (i.type==='line'?'<label>方向<select data-line-axis><option value="horizontal" '+(i.axis!=='vertical'?'selected':'')+'>水平</option><option value="vertical" '+(i.axis==='vertical'?'selected':'')+'>垂直</option></select></label>':'')+
      (i.type==='text'?'<button data-act="edit-text">单独编辑文字</button><label class="lt-check"><input data-prop="bold" type="checkbox" '+(i.bold?'checked':'')+'> 加粗</label>':'');
  }
  function layers(){
    const names={text:'文字',barcode:'条形码',box:'矩形',line:'线条',image:'图片',symbol:'标志'};
    const markup=doc.items.slice().reverse().map(i=>'<button data-select="'+i.id+'" class="'+(i.id===selected?'is-active':'')+'">'+names[i.type]+' · '+esc(i.type==='image'?'图片':String(i.value||'图形').slice(0,17))+'</button>').join('')||'<p>暂无元素</p>';
    q('.lt-layers').innerHTML=markup;q('.lt-layers-copy').innerHTML=markup;
  }
  function locals(){
    q('.lt-local').innerHTML=saved.map((d,n)=>'<button data-load="'+n+'">'+esc(d.name)+'</button>').join('')||'<p>保存在当前浏览器</p>';
  }
  function render(){
    host.querySelectorAll('[data-dim]').forEach(e=>e.value=doc[e.dataset.dim]);
    canvas();fields();properties();layers();locals();gallery();
  }
  function fitItem(i){const min=i.type==='line'?.1:1;i.w=clamp(i.w,min,doc.w);i.h=clamp(i.h,min,doc.h);i.x=clamp(i.x,0,doc.w-i.w);i.y=clamp(i.y,0,doc.h-i.h);}
  function focusEditor(){q('.label-tool').classList.add('is-focus');zoom=100;canvas();q('.label-tool').scrollTop=0;canvas();}
  function dialog(title,body){const d=q('.lt-editor-dialog');q('.lt-dialog-title').textContent=title;q('.lt-dialog-body').innerHTML=body;d.showModal();}
  function addText(value){remember();const i=element('text',doc.w*.1,doc.h*.1,doc.w*.8,Math.min(12,doc.h*.3),value,3);doc.items.push(i);selected=i.id;render();}
  function symbolPicker(){dialog('选择包装或提示标志','<div class="lt-symbol-picker">'+[['warning','警示'],['up','向上'],['dry','防潮'],['fragile','易碎'],['rep','REP 字样']].map(([k,v])=>'<button data-symbol="'+k+'">'+v+'</button>').join('')+'</div><p>标志为示意图。正式合规标志请使用经核实的图片。</p>');}

  function updateField(i,val){i.entry=val;i.value=(i.prefix||'')+val;}
  host.addEventListener('focusin',e=>{
    if(e.target.matches('[data-field],[data-prop],[data-dim]'))editing={el:e.target,before:copy(doc)};
  });
  host.addEventListener('input',e=>{
    const el=e.target;
    if(el.matches('.lt-name')){doc.name=el.value;return;}
    if(el.matches('.lt-search')){query=el.value;limit=6;gallery();return;}
    if(el.dataset.field){const i=doc.items.find(x=>x.id===+el.dataset.field);if(!i)return;updateField(i,el.value);if(!doc.table)arrange(doc);canvas();layers();return;}
    if(el.dataset.prop==='value'&&active()){const i=active();i.value=el.value;if(i.key)i.entry=i.value.startsWith(i.prefix||'')?i.value.slice((i.prefix||'').length):i.value;canvas();layers();}
  });
  host.addEventListener('change',e=>{
    const el=e.target;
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
      else if(key!=='value')i[key]=key==='size'?clamp(el.value,1,20):+el.value;
      fitItem(i);
    }
    if(el.dataset.field){canvas();properties();layers();return;}
    if(el.dataset.prop==='value'){canvas();fields();layers();return;}
    host.querySelectorAll('[data-dim]').forEach(e=>e.value=doc[e.dataset.dim]);
    canvas();properties();layers();fields();
  });
  host.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||!host.contains(b))return;
    if(b.dataset.symbol){remember();const i=element('symbol',doc.w*.1,doc.h*.1,Math.min(12,doc.w*.3),Math.min(12,doc.h*.3),b.dataset.symbol,3);doc.items.push(i);selected=i.id;q('.lt-editor-dialog').close();render();return;}
    if(b.dataset.peek!==undefined){
      const d=makeTemplate(+b.dataset.peek),dialog=q('.lt-preview');
      q('.lt-preview').dataset.template=String(b.dataset.peek);q('.lt-preview-title').textContent=d.name+' · '+d.w+' × '+d.h+' mm';
      q('.lt-preview-sheet').innerHTML=svg(d,null,false);dialog.showModal();return;
    }
    if(b.dataset.cat){category=b.dataset.cat;limit=6;gallery();return;}
    if(b.dataset.template!==undefined){remember();doc=makeTemplate(+b.dataset.template);selected=(doc.items.find(i=>i.type==='text')||doc.items[0]).id;zoom=100;render();msg('已载入模板，请填写实际信息');focusEditor();return;}
    if(b.dataset.select){selected=+b.dataset.select;canvas();properties();layers();return;}
    if(b.dataset.load!==undefined){const d=saved[+b.dataset.load];if(!d)return;remember();doc=copy(d);doc.items.forEach(i=>i.id=++nextId);selected=doc.items[0]?.id;render();focusEditor();msg('已载入本地模板');return;}
    if(b.dataset.add){remember();const t=b.dataset.add,i=element(t,doc.w*.1,doc.h*.1,doc.w*.65,t==='line'?.1:doc.h*.2,t==='text'?'输入文字':t==='barcode'?'X001234567':'',3);if(t==='line')i.axis='horizontal';fitItem(i);doc.items.push(i);selected=i.id;render();return;}
    const act=b.dataset.act,i=active();
    if(act==='exit-focus'){q('.label-tool').classList.remove('is-focus');zoom=100;canvas();q('.lt-gallery').scrollIntoView({block:'start'});return;}
    if(act==='close-dialog'){q('.lt-editor-dialog').close();return;}
    if(act==='symbols'){symbolPicker();return;}
    if(act==='warning'){addText('WARNING: Keep this packaging away from children.');return;}
    if(act==='package'){addText('Packaging instructions: ');return;}
    if(act==='size'){dialog('标签尺寸（mm）','<div class="lt-dim"><label>宽<input id="lt-new-w" type="number" min="10" max="300" value="'+doc.w+'"></label><label>高<input id="lt-new-h" type="number" min="10" max="300" value="'+doc.h+'"></label></div><button data-act="apply-size">应用尺寸</button>');return;}
    if(act==='apply-size'){remember();doc.w=clamp(q('#lt-new-w').value,10,300);doc.h=clamp(q('#lt-new-h').value,10,300);doc.items.forEach(fitItem);q('.lt-editor-dialog').close();render();return;}
    if(act==='edit-text'&&i?.type==='text'){dialog('编辑文字','<textarea id="lt-edit-value" rows="5">'+esc(i.value)+'</textarea><button data-act="apply-text">应用文字</button>');return;}
    if(act==='apply-text'&&i){remember();i.value=q('#lt-edit-value').value;if(i.key)i.entry=i.value.startsWith(i.prefix||'')?i.value.slice((i.prefix||'').length):i.value;q('.lt-editor-dialog').close();render();return;}
    if(act==='edit-preview'){const d=q('.lt-preview');remember();doc=makeTemplate(+d.dataset.template);selected=(doc.items.find(i=>i.type==='text')||doc.items[0]).id;d.close();render();focusEditor();return;}
    if(act==='close-preview'){q('.lt-preview').close();return;}
    if(act==='gallery'){q('.lt-gallery').scrollIntoView({behavior:'smooth',block:'start'});return;}
    if(act==='more'){limit+=6;gallery();}
    if(act==='plus'||act==='minus'||act==='fit'){zoom=act==='fit'?100:clamp(zoom+(act==='plus'?25:-25),50,250);canvas();}
    if(act==='image')q('.lt-image-input').click();
    if(act==='arrange'){remember();arrange(doc);render();msg('模板文字已重新排版');}
    if(act==='undo'){if(history.length){doc=history.pop();selected=doc.items[0]?.id;render();}else msg('没有可撤回的操作');}
    if(act==='copy'&&i){remember();const n=copy(i);n.id=++nextId;delete n.key;delete n.role;delete n.prefix;delete n.entry;n.x+=2;n.y+=2;fitItem(n);doc.items.push(n);selected=n.id;render();}
    if(act==='delete'&&i){remember();doc.items=doc.items.filter(x=>x!==i);selected=doc.items[0]?.id;render();}
    if(act==='save'){
      const name=window.prompt('本地模板名称',doc.name);if(!name?.trim())return;
      const d=copy(doc);d.name=name.trim().slice(0,80);saved.push(d);
      try{localStorage.setItem('label-tool-templates',JSON.stringify(saved));locals();msg('模板已保存在当前浏览器');}catch(_){saved.pop();msg('本地存储空间不足');}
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
  const stage=q('.lt-canvas');
  function point(e){const s=q('.lt-sheet svg'),p=s.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(s.getScreenCTM().inverse());}
  stage.addEventListener('dblclick',e=>{
    const i=active();if(!i||i.type!=='text')return;
    dialog('编辑文字','<textarea id="lt-edit-value" rows="5">'+esc(i.value)+'</textarea><button data-act="apply-text">应用文字</button>');
  });
  stage.addEventListener('pointerdown',e=>{
    const g=e.target.closest('[data-id]');if(!g)return;
    selected=+g.dataset.id;const i=active();if(!i)return;
    const p=point(e);drag={id:i.id,px:p.x,py:p.y,x:i.x,y:i.y,moved:false};stage.setPointerCapture(e.pointerId);canvas();properties();layers();e.preventDefault();
  });
  stage.addEventListener('pointermove',e=>{
    if(!drag)return;const i=doc.items.find(x=>x.id===drag.id),p=point(e);if(!i)return;
    if(!drag.moved&&Math.abs(p.x-drag.px)+Math.abs(p.y-drag.py)<.3)return;
    if(!drag.moved){remember();drag.moved=true;}
    i.x=drag.x+p.x-drag.px;i.y=drag.y+p.y-drag.py;fitItem(i);canvas();
  });
  const end=()=>{if(drag){drag=null;properties();layers();}};
  stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);
  render();
  if(typeof ResizeObserver!=='undefined'){
    const observer=new ResizeObserver(()=>{if(!host.isConnected){observer.disconnect();return;}canvas();});observer.observe(stage);
  }
}
root.LabelTool={mount,code128,makeTemplate,catalog,svg,warnings};
if(typeof module==='object'&&module.exports)module.exports=root.LabelTool;
})(typeof window!=='undefined'?window:globalThis);

