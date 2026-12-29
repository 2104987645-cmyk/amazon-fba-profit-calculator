const test=require('node:test');
const assert=require('node:assert/strict');
const lessons=require('../operations-tutorials.js');
const library=require('../operations-library-data.js');
test('each lesson has actionable steps, example, caution and a valid official link',()=>{
  assert.equal(lessons.length,13);
  assert.equal(new Set(lessons.map(x=>x.id)).size,lessons.length);
  for(const lesson of lessons){
    assert.ok(lesson.steps.length>=4 && lesson.example && lesson.caution);
    assert.ok(library.categories.includes(lesson.category));
    const url=new URL(lesson.url);
    assert.equal(url.protocol,'https:');
    assert.ok(['sell.amazon.com','advertising.amazon.com','sellercentral.amazon.com'].includes(url.hostname));
    assert.ok(['#/tools','#/profit','#/inventory'].includes('#'+lesson.tool));
    assert.ok(library.search({query:lesson.title,source:'guide'}).some(x=>x.id===lesson.id));
  }
});
