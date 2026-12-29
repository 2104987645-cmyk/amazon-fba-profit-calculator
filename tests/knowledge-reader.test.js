const test=require('node:test');const assert=require('node:assert/strict');const k=require('../knowledge-reader.js');
test('candidate pages intersect all normalized bigrams',()=>{
 const index={'ab':[1,2,3],'bc':[2,3],'c':[1,2],'广告':[1,4],'告词':[4]};
 assert.deepEqual(k.candidatePages(index,'A B C',4),[2,3]);
 assert.deepEqual(k.candidatePages(index,'广告词',4),[4]);
 assert.deepEqual(k.candidatePages(index,'不存在',4),[]);
 assert.deepEqual(k.candidatePages(index,'c',4),[1,2]);
});
test('page verification avoids false positives',()=>{assert.equal(k.matchPage('ab xx bc','abc'),null);assert.equal(k.matchPage('A B C','abc').match,'A B C');});
