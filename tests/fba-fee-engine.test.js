const test=require('node:test');
const assert=require('node:assert/strict');
const {estimate}=require('../fba-fee-engine.js');
const base={marketplace:'US',kind:'standard',date:'2026-12-29',length:20,width:15,height:1.5,weight:0.1,price:20,days:30,lowPriceEligible:true};
test('US peak fee includes fuel surcharge and crosses storage months',()=>{
  const r=estimate(base);
  assert.equal(r.tier,'小型标准尺寸');
  assert.equal(r.fulfillment,Math.round(3.61*1.035*100)/100);
  assert.ok(r.storage>0 && r.storageExact>=r.storage-0.005);
});
test('nonpeak and pre-surcharge dates',()=>{
  assert.equal(estimate({...base,date:'2026-02-01'}).fulfillment,3.42);
  assert.equal(estimate({...base,date:'2026-06-01'}).fulfillment,3.54);
});
test('large standard uses dimensional weight',()=>{
  const r=estimate({...base,length:40,width:30,height:10,weight:0.2});
  assert.equal(r.tier,'大型标准尺寸');
  assert.ok(r.billLb>0.2/0.45359237);
});
test('price bands and exclusions',()=>{
  assert.equal(estimate({...base,price:9,lowPriceEligible:true}).base,2.68);
  assert.equal(estimate({...base,price:9,lowPriceEligible:false}).base,3.61);
  assert.equal(estimate({...base,price:50}).base,3.61);
  assert.equal(estimate({...base,price:50.01}).base,3.87);
  assert.ok(estimate({...base,price:9,lowPriceEligible:undefined}).error);
});
test('invalid and unsupported inputs fail closed',()=>{
  for(const change of [{marketplace:'CA'},{kind:'special'},{length:0},{weight:-1},{length:100},{date:'2027-01-15'},{date:'2026-02-31'},{days:999},{days:Infinity},{days:2.2},{date:'2027-01-30'},{price:NaN}]){
    assert.ok(estimate({...base,...change}).error,JSON.stringify(change));
  }
});
test('storage prorates each calendar month',()=>{
  const a=estimate({...base,date:'2026-09-30',days:2});
  const expected=a.cubicFeet*(0.78/30+2.40/31);
  assert.ok(Math.abs(a.storageExact-expected)<1e-10);
});

