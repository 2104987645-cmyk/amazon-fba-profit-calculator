const test=require('node:test');
const assert=require('node:assert/strict');
const data=require('../operations-library-data.js');
test('authorized files require a valid release and archive',()=>{
  assert.equal(data.addFiles({tag:'bad',files:[]}),0);
  const file={id:'123',title:'广告指南.pdf',group:'广告类',archive:'operations-0001.zip',member:'123_广告指南.pdf',size:100};
  const manifest={tag:'operations-docs-123-1',files:[file,{...file,id:'124',archive:'../bad.zip'}]};
  assert.equal(data.addFiles(manifest),1);
  assert.equal(data.addFiles(manifest),0);
  const found=data.search({source:'file',query:'广告指南'});
  assert.equal(found.length,1);
  assert.ok(found[0].url.endsWith('/operations-0001.zip'));
});
