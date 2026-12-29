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

test('sourcing directory covers eight procurement categories',()=>{
  const rows=context.CrossBorderResources.entries.filter(e=>e.group===5);
  assert.equal(rows.length,25);
  assert.equal(new Set(rows.map(e=>e.segment)).size,8);
  for(const row of rows)assert.equal(new URL(row.url).protocol,'https:');
});
