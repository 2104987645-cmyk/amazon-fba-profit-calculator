importScripts('label-pdf-lib.js','pdf-watermark-engine.js');
let original=null,inspection=null;
self.onmessage=async ({data:m})=>{
  try{
    const lib=self.PDFLib,engine=self.PdfWatermarkEngine;
    if(!lib||!engine)throw Error('PDF 组件加载失败');
    if(m.type==='scan'){
      original=null;inspection=null;
      const bytes=new Uint8Array(m.bytes);
      if(bytes.length>40*1024*1024)throw Error('文件不能超过 40 MB');
      const doc=await lib.PDFDocument.load(bytes);
      if(doc.getPageCount()>250)throw Error('单次最多处理 250 页');
      const result=engine.inspect(lib,doc);
      original=bytes;inspection=result;
      self.postMessage({id:m.id,result});
    }else if(m.type==='build'){
      if(!original||!inspection)throw Error('请先导入 PDF');
      const doc=await lib.PDFDocument.load(original);
      engine.apply(lib,doc,inspection.candidates,m.selected||[]);
      const bytes=await doc.save();
      self.postMessage({id:m.id,result:bytes.buffer},[bytes.buffer]);
    }
  }catch(e){self.postMessage({id:m.id,error:/encrypt/i.test(String(e))?'加密 PDF 请先使用有权限的方式解锁后再导入。':String(e.message||e)});}
};
