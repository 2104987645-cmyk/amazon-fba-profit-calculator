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
    for(const ch of Array.from(paragraph)){
      if(line && measure(line+ch)>width){result.push(line);line='';}
      line+=ch;
    }
    result.push(line);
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
  }else if(it.type==='box')content='<rect x=".25" y=".25" width="'+Math.max(.1,w-.5)+'" height="'+Math.max(.1,h-.5)+'" fill="none" stroke="#111" stroke-width=".5"/>';
  else if(it.type==='line')content='<path d="M0 0 L'+w+' '+h+'" stroke="#111" stroke-width=".5"/>';
  const border=interactive?'<rect width="'+w+'" height="'+h+'" fill="transparent" stroke="'+(selected?'#168461':'transparent')+'" stroke-width=".45" stroke-dasharray="1 1"/>':'';
  return '<g '+(interactive?'data-id="'+it.id+'" ':'')+'transform="translate('+x+' '+y+')">'+content+border+'</g>';
}
function svg(doc,selected,interactive){
  return '<svg xmlns="http://www.w3.org/2000/svg" '+(interactive?'class="lt-svg" ':'')+'width="'+doc.w+'mm" height="'+doc.h+'mm" viewBox="0 0 '+doc.w+' '+doc.h+'"><rect width="100%" height="100%" fill="white"/>'+doc.items.map(it=>renderItem(it,it.id===selected,interactive)).join('')+'</svg>';
}
function mount(host){
  let doc=preset('product'), selected=doc.items[0].id, history=[],drag=null, saved=[];
  try{saved=JSON.parse(localStorage.getItem('label-tool-templates')||'[]');if(!Array.isArray(saved))saved=[];}catch(_){}
  const remember=()=>{history.push(copy(doc));if(history.length>40)history.shift();};
  const active=()=>doc.items.find(i=>i.id===selected);
  host.innerHTML='<section class="label-tool"><header class="lt-header"><div><p>LABEL STUDIO</p><h1>标签合成工具</h1><span>按毫米排版，制作产品、责任人及条码标签</span></div></header>'+
  '<div class="lt-presets"><strong>选择模板</strong><div class="lt-preset-buttons">'+[['product','通用产品标签'],['manufacturer','制造商信息'],['eu','欧盟责任人信息'],['barcode','商品条码标签']].map(([k,n])=>'<button type="button" data-preset="'+k+'">'+n+'</button>').join('')+'</div></div>'+
  '<div class="lt-layout"><aside class="lt-panel"><h2>标签设置</h2><div class="lt-dim"><label>宽度 (mm)<input data-dim="w" type="number" min="10" max="300"></label><label>高度 (mm)<input data-dim="h" type="number" min="10" max="300"></label></div>'+
  '<h2>添加元素</h2><div class="lt-tools"><button data-add="text">文字</button><button data-add="barcode">条形码</button><button data-add="box">矩形</button><button data-add="line">线条</button></div>'+
  '<h2>图层</h2><div class="lt-layers"></div><h2>本地模板</h2><div class="lt-local"></div><button type="button" data-act="save">保存当前模板</button></aside>'+
  '<main class="lt-stage"><div class="lt-stage-head"><strong>标签预览</strong><span class="lt-size"></span></div><div class="lt-canvas"></div><p class="lt-hint">点击元素选中，拖动调整位置。右侧可精确输入坐标。</p></main>'+
  '<aside class="lt-panel lt-properties"><h2>元素属性</h2><div class="lt-props"></div><div class="lt-actions"><button data-act="undo">撤回</button><button data-act="copy">复制</button><button data-act="delete">删除</button></div></aside></div>'+
  '<section class="lt-output"><div><h2>打印与导出</h2><p>打印时选择实际大小 / 100%，关闭页眉页脚。合规标志及信息需按产品和销售地核实。</p></div><div class="lt-actions"><button data-act="png">导出 PNG</button><button class="lt-primary" data-act="print">打印 / 保存 PDF</button></div></section>'+
  '<details class="lt-batch"><summary>批量条码打印</summary><p>每行输入一个条码，使用画布中第一个条码元素替换内容，最多 100 张。</p><textarea class="lt-batch-input" rows="4" placeholder="X001234567&#10;X001234568"></textarea><button data-act="batch">批量打印 / 保存 PDF</button></details><p class="lt-message" role="status" aria-live="polite"></p></section>';
  const q=s=>host.querySelector(s),msg=t=>{q('.lt-message').textContent=t;};
  function canvas(){
    q('.lt-canvas').innerHTML=svg(doc,selected,true);
    const el=q('.lt-svg');el.style.width=Math.min(520,Math.max(240,doc.w*4))+'px';el.style.height='auto';
    q('.lt-size').textContent=doc.w+' × '+doc.h+' mm';
  }
  function properties(){
    const it=active(),p=q('.lt-props');
    if(!it){p.innerHTML='<p>选择画布中的元素以编辑。</p>';return;}
    const fld=(label,key,val,min,max,step)=>'<label>'+label+'<input data-prop="'+key+'" type="number" value="'+esc(val)+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>';
    p.innerHTML=(['text','barcode'].includes(it.type)?'<label>'+(it.type==='text'?'文字内容':'条码内容')+'<textarea data-prop="value" rows="5">'+esc(it.value)+'</textarea></label>':'')+
      '<div class="lt-dim">'+fld('X (mm)','x',it.x,0,doc.w,.1)+fld('Y (mm)','y',it.y,0,doc.h,.1)+fld('宽 (mm)','w',it.w,1,doc.w,.1)+fld('高 (mm)','h',it.h,1,doc.h,.1)+(it.type==='text'||it.type==='barcode'?fld('字号 (mm)','size',it.size,1,20,.1):'')+'</div>'+
      (it.type==='text'?'<label class="lt-check"><input type="checkbox" data-prop="bold" '+(it.bold?'checked':'')+'> 加粗</label>':'');
  }
  function layers(){
    const names={text:'文字',barcode:'条形码',box:'矩形',line:'线条'};
    q('.lt-layers').innerHTML=doc.items.slice().reverse().map(it=>'<button data-select="'+it.id+'" class="'+(it.id===selected?'is-active':'')+'">'+names[it.type]+' · '+esc(String(it.value||'图形').slice(0,16))+'</button>').join('')||'<p>暂无元素</p>';
  }
  function local(){
    q('.lt-local').innerHTML=saved.map((s,i)=>'<button data-load="'+i+'">'+esc(s.name)+'</button>').join('')||'<p>保存在当前浏览器</p>';
  }
  function render(){host.querySelectorAll('[data-dim]').forEach(el=>el.value=doc[el.dataset.dim]);canvas();properties();layers();local();}
  function fit(it){it.w=clamp(it.w,1,doc.w);it.h=clamp(it.h,1,doc.h);it.x=clamp(it.x,0,doc.w-it.w);it.y=clamp(it.y,0,doc.h-it.h);}
  host.addEventListener('change',e=>{
    const el=e.target;
    if(el.dataset.dim){remember();const k=el.dataset.dim;doc[k]=Math.round(clamp(el.value,10,300)*10)/10;doc.items.forEach(fit);render();return;}
    if(el.dataset.prop && active()){
      remember();const it=active(),k=el.dataset.prop;
      it[k]=k==='value'?el.value:k==='bold'?el.checked:+el.value;
      if(k==='size')it.size=clamp(it.size,1,20);
      fit(it);canvas();layers();properties();
    }
  });
  host.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b || !host.contains(b))return;
    if(b.dataset.preset){remember();doc=preset(b.dataset.preset);selected=doc.items[0].id;render();msg('已载入模板');return;}
    if(b.dataset.select){selected=+b.dataset.select;canvas();properties();layers();return;}
    if(b.dataset.load!==undefined){const s=saved[+b.dataset.load];if(!s)return;remember();doc=copy(s);doc.items.forEach(i=>i.id=++nextId);selected=doc.items[0]?.id;render();msg('已载入本地模板');return;}
    if(b.dataset.add){
      remember();const type=b.dataset.add,it=element(type,doc.w*.1,doc.h*.1,doc.w*.75,type==='barcode'?doc.h*.35:doc.h*.18,type==='text'?'双击属性输入文字':type==='barcode'?'X001234567':'',3);
      fit(it);doc.items.push(it);selected=it.id;render();return;
    }
    const it=active(),act=b.dataset.act;
    if(act==='undo'){if(history.length){doc=history.pop();selected=doc.items[0]?.id;render();}else msg('没有可撤回的操作');}
    if(act==='copy' && it){remember();const n=copy(it);n.id=++nextId;n.x+=2;n.y+=2;fit(n);doc.items.push(n);selected=n.id;render();}
    if(act==='delete' && it){remember();doc.items=doc.items.filter(i=>i!==it);selected=doc.items[0]?.id;render();}
    if(act==='save'){
      const name=window.prompt('本地模板名称',doc.name);if(!name?.trim())return;
      const item=copy(doc);item.name=name.trim().slice(0,80);saved.push(item);
      try{localStorage.setItem('label-tool-templates',JSON.stringify(saved));local();msg('模板已保存在当前浏览器');}catch(_){saved.pop();msg('浏览器存储不可用或空间不足');}
    }
    if(act==='png')exportPng();
    if(act==='print')printDocs([doc]);
    if(act==='batch'){
      const values=q('.lt-batch-input').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
      if(!doc.items.some(i=>i.type==='barcode')){msg('请先添加条形码元素');return;}
      if(!values.length||values.length>100||values.some(v=>!code128(v))){msg('请输入 1–100 行有效 ASCII 条码');return;}
      printDocs(values.map(v=>{const d=copy(doc);d.items.find(i=>i.type==='barcode').value=v;return d;}));
    }
  });
  function valid(d){return !d.items.some(i=>i.type==='barcode'&&!code128(i.value));}
  function printDocs(docs){
    if(!docs.every(valid)){msg('条码内容无效，请检查后再打印');return;}
    const frame=document.createElement('iframe');frame.className='lt-print-frame';document.body.append(frame);
    const d=frame.contentDocument;
    d.open();d.write('<!doctype html><html><head><meta charset="utf-8"><style>@page{size:'+doc.w+'mm '+doc.h+'mm;margin:0}html,body{margin:0;padding:0}.page{width:'+doc.w+'mm;height:'+doc.h+'mm;overflow:hidden;break-after:page}.page:last-child{break-after:auto}svg{display:block}</style></head><body>'+docs.map(v=>'<div class="page">'+svg(v,null,false)+'</div>').join('')+'</body></html>');d.close();
    const win=frame.contentWindow;win.addEventListener('afterprint',()=>frame.remove(),{once:true});
    win.focus();win.print();msg('已打开打印窗口，请选择纸张实际大小');
  }
  function exportPng(){
    if(!valid(doc)){msg('条码内容无效，请检查后再导出');return;}
    const blob=new Blob([svg(doc,null,false)],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(blob),img=new Image();
    img.onload=()=>{try{const c=document.createElement('canvas');c.width=Math.round(doc.w/25.4*300);c.height=Math.round(doc.h/25.4*300);c.getContext('2d').drawImage(img,0,0,c.width,c.height);c.toBlob(b=>{if(!b)return;const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='label.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);},'image/png');}catch(_){msg('PNG 导出失败');}finally{URL.revokeObjectURL(url);}};
    img.onerror=()=>{URL.revokeObjectURL(url);msg('图像生成失败');};img.src=url;
  }
  const stage=q('.lt-canvas');
  function point(e,svgEl){const p=svgEl.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svgEl.getScreenCTM().inverse());}
  stage.addEventListener('pointerdown',e=>{
    const g=e.target.closest('[data-id]'),s=q('.lt-svg');if(!g||!s)return;
    selected=+g.dataset.id;const it=active();if(!it)return;
    const p=point(e,s);drag={id:it.id,startX:p.x,startY:p.y,x:it.x,y:it.y,moved:false};
    stage.setPointerCapture(e.pointerId);canvas();properties();layers();e.preventDefault();
  });
  stage.addEventListener('pointermove',e=>{
    if(!drag)return;const it=doc.items.find(i=>i.id===drag.id),p=point(e,q('.lt-svg'));if(!it)return;
    if(!drag.moved && Math.abs(p.x-drag.startX)+Math.abs(p.y-drag.startY)<.3)return;
    if(!drag.moved){remember();drag.moved=true;}
    it.x=drag.x+p.x-drag.startX;it.y=drag.y+p.y-drag.startY;fit(it);canvas();
  });
  const finish=()=>{if(drag){drag=null;properties();layers();}};
  stage.addEventListener('pointerup',finish);stage.addEventListener('pointercancel',finish);
  render();
}
root.LabelTool={mount,code128,preset,svg};
if(typeof module==='object'&&module.exports)module.exports=root.LabelTool;
})(typeof window!=='undefined'?window:globalThis);
