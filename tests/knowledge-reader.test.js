const test=require('node:test');const assert=require('node:assert/strict');const k=require('../knowledge-reader.js');
test('searches all public topics by category and keyword',()=>{
  assert.equal(k.searchTopics().length,41);
  assert.ok(k.searchTopics('CPC').length>0);
  assert.ok(k.searchTopics('', '广告投放').every(x=>x.group==='广告投放'));
});
test('extracts text and locates whitespace-separated matches',()=>{
  assert.equal(k.textOf([{str:'亚马逊',hasEOL:true},{str:'广告'}]),'亚马逊\n广告');
  const hit=k.matchPage('平均 C P C 成本','cpc');assert.equal(hit.match,'C P C');
  assert.equal(k.matchPage('测试','不存在'),null);
});
test('maps printed contents to physical PDF pages',()=>{
  const pages=['目录\n第一章 广告...... 1\n1 预算...... 2','第一章 广告\n正文','预算正文'];
  const toc=k.parseContents(pages);assert.deepEqual(toc.map(x=>x.page),[2,3]);
  assert.deepEqual(k.parseContents(['没有目录']),[]);
});
