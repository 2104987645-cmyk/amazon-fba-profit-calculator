const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
global.window=global;
require('../pdf-smart.js');
const lib=require('../label-pdf-lib.js');
const kit=require('../vendor/ocr/fontkit.umd.min.js');

test('replacement fits within the right boundary and the next line',async()=>{
  const doc=await lib.PDFDocument.create();
  const bytes=fs.readFileSync(path.join(__dirname,'../vendor/ocr/NotoSansSC-Regular.ttf'));
  const {font}=await PdfSmart.embedUnicodeFont(doc,kit,bytes);
  const input={text:'Manufacturer: Electronic Technology Co., Limited International',size:18,baseline:15,source:{x:.02,y:.1,w:.97,h:.12},limitRight:.995,limitBottom:.35,insetX:1};
  const measure=(t,s)=>font.widthOfTextAtSize(t,s);
  const fit=PdfSmart.fitText(input,400,180,measure);
  assert.ok(fit.size<18);
  assert.ok(measure(input.text,fit.size)+1<=((input.limitRight-input.source.x)*400));
  assert.ok(fit.baseline<=15);
  const page=doc.addPage([400,180]);
  PdfSmart.drawNative(lib,page,[{...input,...fit,type:'text'}],font,400,180);
  assert.ok((await doc.save()).length>0);
});
test('short text keeps its requested size',()=>{
  const fit=PdfSmart.fitText({text:'Co., Ltd',size:12,baseline:10,source:{x:.7,y:.1},limitRight:1,limitBottom:.3},400,180,(t,s)=>t.length*s*.5);
  assert.equal(fit.size,12);
});
