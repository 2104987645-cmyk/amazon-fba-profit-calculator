const assert=require('node:assert/strict');
const lib=require('../label-pdf-lib.js');
const engine=require('../pdf-watermark-engine.js');
(async()=>{
 const doc=await lib.PDFDocument.create();
 const font=await doc.embedFont(lib.StandardFonts.Helvetica);
 for(let i=0;i<3;i++){const p=doc.addPage([400,300]);p.drawText('Body '+i,{x:30,y:220,font});p.drawText('DRAFT',{x:100,y:100,font});}
 const original=await doc.save(),loaded=await lib.PDFDocument.load(original);
 const scan=engine.inspect(lib,loaded);
 const draft=scan.candidates.find(c=>c.title==='DRAFT');
 assert.ok(draft,JSON.stringify(scan));assert.deepEqual(draft.pages,[0,1,2]);
 assert.ok(!scan.candidates.some(c=>c.title==='Body 0'));
 engine.apply(lib,loaded,scan.candidates,[draft.id]);
 const bytes=await loaded.save(),again=await lib.PDFDocument.load(bytes);
 assert.ok(!engine.inspect(lib,again).candidates.some(c=>c.title==='DRAFT'));
 require('node:fs').writeFileSync('/tmp/wm-test-output.pdf',bytes);
 const ctx=doc.context,N=lib.PDFName.of,p=doc.getPage(0);
 const annotation=ctx.register(ctx.obj({Type:'Annot',Subtype:'Watermark',Rect:[10,10,100,40]}));
 p.node.set(N('Annots'),ctx.obj([annotation]));
 const a=engine.inspect(lib,doc).candidates.find(c=>c.kind==='批注');
 assert.ok(a&&a.explicit);engine.apply(lib,doc,[a],[a.id]);
 assert.equal(p.node.lookup(N('Annots')).size(),0);
 const stream=ctx.register(ctx.flateStream('/Artifact << /Type /Pagination /Subtype /Watermark >> BDC BT /F1 12 Tf (MARKED) Tj ET EMC'));
 p.node.set(N('Contents'),stream);
 const marked=engine.inspect(lib,doc).candidates.find(c=>c.title==='MARKED');
 assert.ok(marked&&marked.explicit);
 console.log('PDF watermark engine tests passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
