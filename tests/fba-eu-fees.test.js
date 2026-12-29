const test=require('node:test');
const assert=require('node:assert/strict');
const {estimate}=require('../fba-fee-engine.js');
const base={marketplace:'UK',date:'2026-12-29',kind:'standard',length:10,width:8,height:7,weight:0.12,price:30,days:30,euLowCategory:'general',germanProgram:'cep'};
test('local rates, holiday peak and fuel surcharge',()=>{
  for(const [marketplace,program,rate] of [['UK','cep',3.02],['DE','cep',3.33],['DE','local',3.59],['FR','cep',4.56],['IT','cep',4.13],['ES','cep',3.52]]){
    const r=estimate({...base,marketplace,germanProgram:program});
    assert.equal(r.base,rate,marketplace);
    assert.equal(r.fulfillment,Math.round(rate*1.02*100)/100);
  }
  assert.equal(estimate({...base,date:'2026-09-01'}).base,2.91);
  assert.equal(estimate({...base,date:'2026-09-01'}).surcharge,0.015);
  assert.equal(estimate({...base,date:'2026-08-01'}).base,2.91);
});
test('low-price thresholds include VAT and use unit weight',()=>{
  assert.equal(estimate({...base,price:20}).base,2.67);
  assert.equal(estimate({...base,price:20.01}).base,3.02);
  assert.equal(estimate({...base,price:10,euLowCategory:'restricted'}).base,2.67);
  assert.equal(estimate({...base,marketplace:'DE',price:11,euLowCategory:'restricted'}).base,2.78);
  assert.equal(estimate({...base,marketplace:'FR',price:12,euLowCategory:'restricted'}).base,4.31);
  assert.ok(estimate({...base,price:15,euLowCategory:''}).error);
});
test('envelopes, dimensional weight and storage calendar',()=>{
  const env=estimate({...base,length:30,width:20,height:3,weight:0.5});
  assert.equal(env.base,2.79);
  const r=estimate({...base,length:40,width:30,height:10,weight:0.1,date:'2026-09-30',days:2});
  assert.equal(r.billKg,2.4);
  assert.ok(Math.abs(r.storageExact-(12000/28316.846592)*(0.76/30+1.51/31))<1e-10);
  const de=estimate({...base,marketplace:'DE',date:'2026-09-30',days:2});
  assert.ok(Math.abs(de.storageExact-(560/1000000)*(27.54/30+52.20/31))<1e-10);
});
test('unsupported dates, programs, categories and sizes fail closed',()=>{
  for(const change of [{date:'2026-06-30'},{date:'2027-01-15'},{date:'2026-02-31'},{days:365},{kind:'special'},{marketplace:'DE',germanProgram:''},{length:100},{weight:0},{price:NaN}]){
    assert.ok(estimate({...base,...change}).error,JSON.stringify(change));
  }
});
