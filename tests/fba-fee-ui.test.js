const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const engine=require('../calculator.js');
const fees=require('../fba-fee-engine.js');
const target=require('../target-price.js');
function setup(){
  const values={marketplace:'US',fbaDate:'2026-12-29',fbaKind:'standard',fbaLength:'20',fbaWidth:'15',fbaHeight:'1.5',fbaWeight:'0.1',fbaDays:'30',fbaLowPrice:'yes',sellingPrice:'20',discountRate:'0',fbaFee:'7',storageCost:'2',fbaEstimateStatus:''};
  const nodes=Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value,classList:{toggle(){}},readOnly:false}]));
  nodes.fbaAuto={checked:true};
  const window={FbaFeeEngine:fees,ProfitEngine:engine,TargetPrice:target};
  vm.runInNewContext(fs.readFileSync(require.resolve('../fba-fee-ui.js'),'utf8'),{window,document:{getElementById:id=>nodes[id]},Date,Number,Math});
  nodes.fbaDate.value='2026-12-29';
  return {ui:window.FbaFeeUI,nodes};
}
test('auto applies and restores manual values when unsupported',()=>{
  const {ui,nodes}=setup();
  ui.sync();
  assert.equal(nodes.fbaFee.value,'3.74');
  assert.equal(nodes.fbaFee.readOnly,true);
  nodes.marketplace.value='UK'; ui.sync();
  assert.equal(nodes.fbaFee.value,'7');
  assert.equal(nodes.storageCost.value,'2');
  assert.equal(nodes.fbaFee.readOnly,false);
});
test('target price accounts for changing fee bands',()=>{
  const {ui}=setup(); ui.sync();
  const base={...engine.DEFAULTS,marketplace:'US',currency:'USD',exchangeRate:1,sellingPrice:20,productCost:5,freight:0,duty:0,customsClearance:0,returnRate:0,fbaFee:3.74,storageCost:0};
  for(const cost of [1,5,12,40]){
    const input={...base,productCost:cost};
    const solution=ui.solveTarget(input,20);
    let expected=null;
    for(let cents=1;cents<=15000;cents++){
      const price=cents/100;
      const f=fees.estimate({marketplace:'US',kind:'standard',date:'2026-12-29',length:20,width:15,height:1.5,weight:0.1,days:30,lowPriceEligible:true,price});
      const r=engine.calculate({...input,sellingPrice:price,fbaFee:f.fulfillment,storageCost:f.storage});
      if(r.netRevenue>0 && r.netMargin+1e-8>=20){expected=price;break;}
    }
    assert.equal(solution.price,expected);
  }
});
