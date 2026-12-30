(function(root){
'use strict';
const mm=25.4/72;
const fail=m=>{throw Error(m);};
const blobOf=(canvas,type,quality)=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('图像生成失败')),type,quality));
let pdfModule;
async function pdfJs(){
  if(!pdfModule)pdfModule=import('./pdf-compat.mjs').then(()=>import('./vendor/pdfjs/pdf.min.mjs')).then(lib=>{
    lib.GlobalWorkerOptions.workerSrc=new URL('./pdf-editor-worker.mjs?v=1',document.baseURI).href;return lib;
  }).catch(e=>{pdfModule=null;throw e;});
  return pdfModule;
}
async function openPdf(file){
  if(!/\.pdf$/i.test(file.name)||file.size>20*1024*1024)fail('请选择不超过 20 MB 的 PDF');
  const lib=await pdfJs(),task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer())});
  const pdf=await task.promise;
  if(pdf.numPages>50){await pdf.destroy();fail('最多导入 50 页，请先拆分 PDF');}
  return {pdf,lib,name:file.name.replace(/\.pdf$/i,'')};
}
async function importPage(source,n){
  const page=await source.pdf.getPage(n),base=page.getViewport({scale:mm});
  if(base.width>1000||base.height>1000||base.width<1||base.height<1)fail('页面尺寸超出标签工具支持范围');
  const scale=Math.min(300/25.4,2400/Math.max(base.width,base.height));
  const vp=page.getViewport({scale:mm*scale}),canvas=document.createElement('canvas');
  canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
  const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  await page.render({canvasContext:ctx,viewport:vp}).promise;
  const content=await page.getTextContent(),texts=[];let skipped=0;
  for(const item of content.items){
    if(!item.str?.trim()||!item.transform)continue;
    const t=source.lib.Util.transform(base.transform,item.transform);
    if(t[0]<=0||Math.abs(t[1])>Math.abs(t[0])*.03||item.dir==='rtl'){skipped++;continue;}
    const style=content.styles[item.fontName]||{},size=Math.hypot(t[2],t[3]);
    const ascent=Number.isFinite(style.ascent)?style.ascent:.82,descent=Number.isFinite(style.descent)?style.descent:-.22;
    const x=Math.max(0,t[4]),y=Math.max(0,t[5]-size*ascent),w=Math.min(base.width-x,Math.max(.1,item.width*mm)),h=Math.min(base.height-y,Math.max(.1,size*(ascent-descent)));
    if(size<1||size>100||w<=0||h<=0||texts.length>=450){skipped++;continue;}
    texts.push({type:'text',x,y,w:Math.min(base.width-x,w+size*.15),h:Math.min(base.height-y,h+size*.12),size,
      pdfBaseline:Math.max(.1,t[5]-y),value:item.str,key:'pdf_'+(texts.length+1),entry:item.str,prefix:'',bold:/bold|black|demi/i.test(item.fontName),leading:1.2});
    // Raster background is cleared only where editable text has been extracted.
    ctx.fillStyle='white';ctx.fillRect(Math.max(0,Math.floor(x*scale)-1),Math.max(0,Math.floor(y*scale)-1),Math.ceil(w*scale)+3,Math.ceil(h*scale)+3);
  }
  const blob=await blobOf(canvas,'image/jpeg',.9);
  const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});
  return {doc:{name:source.name+' · 第'+n+'页',w:base.width,h:base.height,items:[{type:'image',x:0,y:0,w:base.width,h:base.height,value:data,background:true},...texts]},count:texts.length,skipped};
}
function excelFields(doc){
  const fields=new Map();
  for(const i of doc.items){
    if(!['text','barcode','qr'].includes(i.type))continue;
    const key=i.key||(i.type==='barcode'?'barcode_'+i.id:i.type==='qr'?'qr_'+i.id:null);
    if(!key)continue;
    if(!fields.has(key))fields.set(key,{key,label:root.LabelTool?.fieldNames?.[key]||key,items:[]});
    fields.get(key).items.push(i.id);
  }
  return [...fields.values()];
}
async function readExcel(file){
  if(file.size>10*1024*1024)fail('表格不能超过 10 MB');
  if(!root.XLSX)fail('Excel 组件未加载');
  const book=root.XLSX.read(await file.arrayBuffer(),{type:'array',cellText:true,cellDates:false,raw:/\.csv$/i.test(file.name)});
  if(!book.SheetNames.length)fail('表格没有工作表');
  return book;
}
function rowsFor(book,name){
  const rows=root.XLSX.utils.sheet_to_json(book.Sheets[name],{header:1,raw:false,defval:'',blankrows:false});
  if(rows.length<2)fail('需要表头和至少一行数据');
  if(rows.length>501||rows[0].length>100)fail('最多支持 500 行数据和 100 列');
  return {headers:rows[0].map(v=>String(v).trim()),rows:rows.slice(1).filter(row=>row.some(v=>String(v).trim())).map(row=>row.map(v=>String(v??'')))};
}
function makeWorkbook(fields){
  const x=root.XLSX;if(!x)fail('Excel 组件未加载');
  const sheet=x.utils.aoa_to_sheet([fields.map(f=>f.label),fields.map(f=>f.sample||'')]);
  const book=x.utils.book_new();x.utils.book_append_sheet(book,sheet,'标签数据');
  return x.write(book,{bookType:'xlsx',type:'array'});
}
let dbPromise;
function database(){
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
    if(!root.indexedDB){reject(Error('浏览器不支持本地数据库'));return;}
    const r=indexedDB.open('yuanziguo-label-library',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('library');
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  }).catch(e=>{dbPromise=null;throw e;});
  return dbPromise;
}
async function readLibrary(){
  const db=await database();return await new Promise((resolve,reject)=>{
    const tx=db.transaction('library','readonly'),r=tx.objectStore('library').get('templates');
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  });
}
async function writeLibrary(items){
  const db=await database();await new Promise((resolve,reject)=>{
    const tx=db.transaction('library','readwrite');tx.objectStore('library').put(items,'templates');
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('保存失败'));
  });
}
root.LabelWorkflow={openPdf,importPage,excelFields,readExcel,rowsFor,makeWorkbook,readLibrary,writeLibrary};
})(window);
