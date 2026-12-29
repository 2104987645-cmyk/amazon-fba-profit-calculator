(function(){
  'use strict';
  const byId=id=>document.getElementById(id);
  const form=byId('profit-form');
  const controls=['fbaLength','fbaWidth','fbaHeight','fbaWeight','fbaDays','fbaDate','fbaKind','fbaLowPrice','fbaAuto'];
  let applied=false, manual={fbaFee:0,storageCost:0};
  const today=new Date();
  byId('fbaDate').value=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
  byId('fbaDate').defaultValue=byId('fbaDate').value;
  function parameters(price){
    const val=id=>byId(id).value;
    const low=val('fbaLowPrice');
    return {marketplace:val('marketplace'),date:val('fbaDate'),kind:val('fbaKind'),
      length:val('fbaLength'),width:val('fbaWidth'),height:val('fbaHeight'),weight:val('fbaWeight'),
      days:val('fbaDays'),lowPriceEligible:low===''?undefined:low==='yes',
      price:price===undefined?Number(val('sellingPrice'))*(1-Number(val('discountRate'))/100):price};
  }
  function sync(){
    const auto=byId('fbaAuto').checked, r=window.FbaFeeEngine.estimate(parameters());
    const fee=byId('fbaFee'), storage=byId('storageCost');
    if(auto&&!r.error){
      if(!applied) manual={fbaFee:fee.value,storageCost:storage.value};
      fee.value=r.fulfillment.toFixed(2); storage.value=r.storage.toFixed(2);
      fee.readOnly=storage.readOnly=true; applied=true;
    } else {
      if(applied){fee.value=manual.fbaFee;storage.value=manual.storageCost;applied=false;}
      fee.readOnly=storage.readOnly=false;
    }
    const status=byId('fbaEstimateStatus');
    status.textContent=r.error?r.error:
      r.tier+' · 计费重量约 '+r.billLb.toFixed(3)+' lb · '+(r.peak?'旺季':'非旺季')+
      ' · 配送费 $'+r.fulfillment.toFixed(2)+'（含 '+(r.surcharge*100).toFixed(1)+'% 附加费）'+
      ' · 预计基础仓储费 $'+r.storage.toFixed(2)+(auto?' · 已填入利润计算':' · 仅预览');
    status.classList.toggle('warning',Boolean(r.error));
    return r;
  }
  function solveTarget(base,margin){
    const solver=window.TargetPrice, engine=window.ProfitEngine;
    if(!applied) return solver.solveTargetPrice(base,margin);
    if(byId('fbaLowPrice').value==='') return {price:null,reason:'反推售价前请确认低价 FBA 资格，以检查所有价格档位。'};
    const factor=1-Number(base.discountRate)/100;
    if(!(factor>0)) return {price:null,reason:'折扣后售价必须大于零。'};
    const starts=[0.01,Math.ceil((10/factor)*100-1e-8)/100,(Math.floor((50/factor)*100+1e-8)+1)/100];
    const target=Number(margin);
    if(!Number.isFinite(target)||target<0||target>=100) return solver.solveTargetPrice(base,margin);
    for(let i=0;i<starts.length;i++){
      const lo=starts[i], hi=i<2?starts[i+1]:Infinity;
      const fee=window.FbaFeeEngine.estimate(parameters(lo*factor));
      if(fee.error) continue;
      const adjusted={...base,fbaFee:fee.fulfillment,storageCost:fee.storage};
      const solution=solver.solveTargetPrice(adjusted,margin);
      const candidates=[lo]; if(solution.price!==null) candidates.push(Math.max(lo,solution.price));
      for(const price of [...new Set(candidates)].sort((a,b)=>a-b)){
        if(price>=hi) continue;
        const actual=window.FbaFeeEngine.estimate(parameters(price*factor));
        if(actual.error) continue;
        const r=engine.calculate({...base,sellingPrice:price,fbaFee:actual.fulfillment,storageCost:actual.storage});
        if(r.netRevenue>0 && r.netMargin+1e-8>=target) return {price,netMargin:r.netMargin,netProfit:r.netProfit,reason:''};
      }
    }
    return {price:null,reason:'当前费用档位下无法达到目标净利率。'};
  }
  window.FbaFeeUI={sync,solveTarget};
})();