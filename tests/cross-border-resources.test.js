const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context={encodeURIComponent};
vm.createContext(context);
for(const file of ['cross-border-resources.js','cross-border-resources-ui.js'])
  vm.runInContext(fs.readFileSync(require.resolve('../'+file),'utf8'),context);
test('every resource has a distinct local SVG illustration',()=>{
  const images=context.CrossBorderResources.entries.map(e=>context.CrossBorderResourcesUI.illustration(e.title,e.group));
  assert.equal(new Set(images).size,images.length);
  for(const image of images){
    assert.ok(image.startsWith('data:image/svg+xml;charset=utf-8,'));
    assert.ok(decodeURIComponent(image).includes('<svg'));
  }
});
