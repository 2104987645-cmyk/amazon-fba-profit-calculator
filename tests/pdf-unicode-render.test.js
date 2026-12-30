const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync, spawnSync} = require('node:child_process');

test('Chinese replacement text renders every glyph in exported PDF', async t => {
  if (spawnSync('pdftoppm', ['-v']).error) return t.skip('Poppler not installed');
  const root = path.resolve(__dirname, '..');
  const lib = require(path.join(root, 'label-pdf-lib.js'));
  const kit = require(path.join(root, 'vendor/ocr/fontkit.umd.min.js'));
  global.window = global;
  require(path.join(root, 'pdf-smart.js'));
  const doc = await lib.PDFDocument.create();
  const bytes = fs.readFileSync(path.join(root, 'vendor/ocr/NotoSansSC-Regular.ttf'));
  const {font} = await global.PdfSmart.embedUnicodeFont(doc, kit, bytes);
  const page = doc.addPage([400,150]);
  page.drawText('客户修改中文地址与电话', {x:20,y:80,size:24,font});
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'pdf-unicode-'));
  try {
    const file = path.join(dir,'test.pdf');
    fs.writeFileSync(file, await doc.save());
    const pgm = execFileSync('pdftoppm',['-gray','-r','72','-singlefile',file]);
    const header = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(pgm.subarray(0,80).toString('latin1'));
    assert.ok(header, 'Expected grayscale PGM');
    const width = +header[1], height = +header[2], offset = header[0].length;
    let runs = 0, inInk = false;
    for (let x=0; x<width; x++) {
      let ink = false;
      for (let y=0; y<height; y++) if (pgm[offset+y*width+x]<180) {ink=true;break;}
      if (ink && !inInk) runs++;
      inInk = ink;
    }
    assert.ok(runs >= 9, 'Expected visible Chinese glyphs, found '+runs+' ink runs');
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
