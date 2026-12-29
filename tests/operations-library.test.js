const test=require('node:test');
const assert=require('node:assert/strict');
const d=require('../operations-library-data.js');
test('catalog covers observed categories and has unique IDs and valid links',()=>{
  assert.equal(new Set(d.entries.map(e=>e.id)).size,d.entries.length);
  assert.equal(d.categories.length,11);
  assert.equal(new Set(d.entries.filter(e=>e.source==='catalog').map(e=>e.group)).size,10);
  for(const e of d.entries){assert.ok(d.categories.includes(e.category));assert.equal(new URL(e.url).protocol,'https:');}
});
test('search combines source, category, market and keywords',()=>{
  assert.ok(d.search({query:'CPC'}).length>0);
  assert.ok(d.search({category:'广告运营',source:'guide'}).every(e=>e.category==='广告运营'&&e.source==='guide'));
  assert.ok(d.search({market:'DE',query:'VAT'}).some(e=>e.title.includes('欧盟')));
  assert.equal(d.search({query:'no-such-document-xyz'}).length,0);
  assert.ok(!d.search({market:'US'}).some(e=>e.source==='catalog'));
});
