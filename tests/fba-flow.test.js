const test=require('node:test');
const assert=require('node:assert/strict');
const flow=require('../fba-flow.js');
test('FBA stages have actionable tasks and valid references',()=>{
  assert.equal(flow.stages.length,8);
  assert.equal(flow.total,24);
  for(const stage of flow.stages){assert.ok(stage[2].length);assert.equal(new URL(stage[5]).protocol,'https:');}
});
test('stored checklist rejects invalid and duplicate entries',()=>{
  assert.deepEqual(flow.validState(['0-0','0-0','7-2','9-9',null]),['0-0','7-2']);
  assert.deepEqual(flow.validState({}),[]);
});

test('each stage includes practical guidance',()=>{
  assert.equal(flow.guides.length,flow.stages.length);
  for(const guide of flow.guides){
    assert.ok(guide.title);
    assert.ok(guide.items.length>=3);
    for(const [title,description] of guide.items){assert.ok(title);assert.ok(description);}
  }
});
