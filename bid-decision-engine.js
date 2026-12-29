(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  root.BidDecisionEngine=api;
})(globalThis,function(){
  'use strict';
  const floorMoney=(n,unit)=>Math.floor(Math.max(0,n)*unit+1e-8)/unit;
  const valid=n=>typeof n==='number'&&Number.isFinite(n);
  function evaluate(profit,options){
    const {cvr,cpc,targetMargin,safety,placement,dynamic}=options;
    if(![cvr,targetMargin,safety,placement,dynamic,profit.netRevenue,profit.profitBeforeAdvertising].every(valid)
      ||cvr<=0||cvr>100||targetMargin<0||targetMargin>=100||safety<=0||safety>100||placement<0||dynamic<0||profit.netRevenue<=0)
      return {error:'请填写有效的 CVR（大于 0 且不超过 100%）、目标利润率、安全系数和竞价调整比例。'};
    const unit=profit.currency==='JPY'?1:100;
    const before=profit.profitBeforeAdvertising;
    const target=profit.netRevenue*targetMargin/100;
    const allowance=before-target;
    const breakEven=before<0?null:before*cvr/100;
    const ceiling=allowance<0?null:allowance*cvr/100;
    const test=ceiling===null?null:floorMoney(ceiling*safety/100,unit);
    const multiplier=(1+placement/100)*(1+dynamic/100);
    const bid=test===null?null:floorMoney(test/multiplier,unit);
    let status='未输入有效 CPC', expectedProfit=null, expectedMargin=null, acos=null;
    if(valid(cpc)&&cpc>0){
      const cost=cpc/(cvr/100);
      expectedProfit=before-cost;
      expectedMargin=expectedProfit/profit.netRevenue*100;
      acos=profit.advertisingRevenueBase>0?cost/profit.advertisingRevenueBase*100:null;
      status=expectedProfit<0?'预计亏损':expectedMargin+1e-9>=targetMargin?'达到目标':expectedProfit===0?'保本但低于目标':'盈利但低于目标';
    }
    const stress=[0.5,0.75,1,1.25].map(f=>{
      const rate=Math.min(100,cvr*f);
      return {cvr:rate,ceiling:allowance<0?null:allowance*rate/100,
        test:allowance<0?null:floorMoney(allowance*rate/100*safety/100,unit)};
    });
    return {target,allowance,breakEven,ceiling,test,bid,multiplier,status,expectedProfit,expectedMargin,acos,stress,
      targetAcos:profit.advertisingRevenueBase>0&&allowance>=0?allowance/profit.advertisingRevenueBase*100:null,
      floorBreakEven:breakEven===null?null:floorMoney(breakEven,unit),
      floorCeiling:ceiling===null?null:floorMoney(ceiling,unit)};
  }
  return {evaluate};
});
