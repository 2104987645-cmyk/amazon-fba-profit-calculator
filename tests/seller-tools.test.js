'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../seller-tools-engine');
const fees=require('../fba-fee-engine');

test('unit conversions and packaging',()=>{
  assert.equal(E.convert(1,'length','in','cm'),2.54);
  assert.ok(Math.abs(E.convert(1,'weight','lb','kg')-0.45359237)<1e-10);
  assert.ok(Math.abs(E.convert(1,'volume','ft³','L')-28.316846592)<1e-9);
  assert.equal(E.convert(-1,'length','cm','in'),null);
  assert.equal(E.convert(1,'length','bad','in'),null);
  const p=E.packageToMetric({length:10,width:5,height:2,lengthUnit:'in',weight:1,weightUnit:'lb'});
  assert.equal(p.length,25.4);assert.equal(p.weight,0.45359237);
});

test('restock includes safety once and reports overdue orders',()=>{
  const input={date:'2026-12-29',stock:300,daily:12,growth:20,lead:45,coverage:30,safety:10,inbound:0,inboundDay:0};
  const r=E.restock(input);
  assert.equal(r.quantity,576);assert.equal(r.stockoutDate,'2027-01-18');
  assert.equal(r.orderBy,'2026-12-04');assert.equal(r.overdue,true);
  assert.equal(E.scenarios(input).length,3);
  assert.ok(E.restock({...input,daily:0}).quantity===0);
  assert.ok(E.restock({...input,stock:-1}).error);
  assert.ok(E.restock({...input,date:'2026-02-30'}).error);
});

test('late inbound does not mask an earlier stockout',()=>{
  const r=E.restock({date:'2026-12-29',stock:10,daily:5,growth:0,lead:2,coverage:5,safety:0,inbound:100,inboundDay:6});
  assert.equal(r.stockoutDate,'2026-12-31');assert.equal(r.quantity,20);
});

test('reference rates agree with estimates on supported versions',()=>{
  const us={marketplace:'US',date:'2026-12-29',kind:'standard',length:10,width:10,height:1,weight:0.2,price:25,days:30};
  const u=fees.estimate(us), ur=fees.referenceRows(us);
  assert.equal(ur.rows.find(r=>r.tier==='小型标准尺寸'&&r.limit==='≤ 8 oz').total,u.fulfillment);
  const de={marketplace:'DE',date:'2026-12-29',kind:'standard',length:10,width:10,height:2,weight:0.1,price:25,days:30,germanProgram:'local'};
  const d=fees.estimate(de),dr=fees.referenceRows(de);
  assert.equal(dr.rows.find(r=>r.tier==='信封档 5').total,d.fulfillment);
  assert.ok(fees.referenceRows({...us,date:'2027-01-15'}).error);
  assert.ok(fees.referenceRows({...de,germanProgram:''}).error);
  assert.ok(fees.estimate({...us,kind:'special'}).error);
});
