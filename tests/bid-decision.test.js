const test=require('node:test');
const assert=require('node:assert/strict');
const {evaluate}=require('../bid-decision-engine.js');
const profit={currency:'GBP',netRevenue:20,profitBeforeAdvertising:8,advertisingRevenueBase:25};
const options={cvr:10,cpc:0.55,targetMargin:20,safety:80,placement:0,dynamic:0};
test('target, break-even and current CPC decision',()=>{
  const r=evaluate(profit,options);
  assert.equal(r.ceiling,0.4); assert.equal(r.breakEven,0.8);
  assert.equal(r.test,0.32); assert.equal(r.bid,0.32);
  assert.equal(r.targetAcos,16); assert.equal(r.status,'盈利但低于目标');
  assert.ok(Math.abs(r.expectedProfit-2.5)<1e-9);
  assert.equal(evaluate(profit,{...options,cpc:0.3}).status,'达到目标');
  assert.equal(evaluate(profit,{...options,cpc:0.9}).status,'预计亏损');
});
test('placement and dynamic adjustments use conservative rounding',()=>{
  const r=evaluate(profit,{...options,placement:50,dynamic:100});
  assert.equal(r.multiplier,3); assert.equal(r.bid,0.10);
  assert.ok(r.bid*r.multiplier<=r.test);
});
test('stress tests and impossible targets',()=>{
  const r=evaluate(profit,options);
  assert.deepEqual(r.stress.map(x=>x.cvr),[5,7.5,10,12.5]);
  assert.deepEqual(r.stress.map(x=>x.test),[0.16,0.24,0.32,0.4]);
  const impossible=evaluate({...profit,profitBeforeAdvertising:3},options);
  assert.equal(impossible.ceiling,null);assert.equal(impossible.bid,null);
  const loss=evaluate({...profit,profitBeforeAdvertising:-1},options);
  assert.equal(loss.breakEven,null);
});
test('invalid inputs and absent CPC',()=>{
  for(const change of [{cvr:0},{cvr:101},{targetMargin:100},{safety:0},{placement:-1},{dynamic:NaN}]){
    assert.ok(evaluate(profit,{...options,...change}).error);
  }
  assert.ok(evaluate({...profit,netRevenue:0},options).error);
  assert.equal(evaluate(profit,{...options,cpc:0}).status,'未输入有效 CPC');
});
test('currency precision and conversion rate cap',()=>{
  const r=evaluate({...profit,currency:'JPY'},{...options,cvr:90});
  assert.equal(r.stress[3].cvr,100);assert.equal(r.test,2);
});
