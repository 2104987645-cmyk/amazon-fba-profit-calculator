const test=require('node:test');
const assert=require('node:assert/strict');
const training=require('../training.js');
test('training lessons have unique ids, steps and official references',()=>{
  assert.equal(training.lessons.length,9);
  assert.equal(new Set(training.lessons.map(x=>x.id)).size,9);
  for(const x of training.lessons){assert.ok(x.steps.length>=3);assert.ok(x.example&&x.caution);assert.equal(new URL(x.url).protocol,'https:');assert.ok(x.tool.startsWith('#/'));}
});
test('search respects category and finds lesson content',()=>{
  assert.ok(training.search('ACOS').length>=1);
  assert.ok(training.search('', '广告运营').every(x=>x.category==='广告运营'));
  assert.equal(training.search('无匹配课程xyz').length,0);
});
