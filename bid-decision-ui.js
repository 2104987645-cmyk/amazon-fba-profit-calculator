(function(){
  'use strict';
  const el=id=>document.getElementById(id);
  function render(profit,base,format,percent){
    const put=(id,value)=>{el(id).textContent=value;};
    const read=id=>el(id).value.trim()===''?NaN:Number(el(id).value);
    const strategy=el('bidStrategy').value;
    el('bidDynamic').disabled=strategy!=='updown';
    const r=window.BidDecisionEngine.evaluate(profit,{
      cvr:base.cvr,cpc:read('cpc'),targetMargin:read('targetMargin'),
      safety:read('bidSafety'),placement:read('bidPlacement'),
      dynamic:strategy==='updown'?read('bidDynamic'):0
    });
    const money=n=>n===null?'不可行':format(n,profit);
    const ids=['bidCeiling','bidBreakEven','bidTest','bidBase','bidAcos','bidExpected'];
    if(r.error){
      ids.forEach(id=>put(id,'—')); put('bidStatus',r.error);
      el('bidStressRows').replaceChildren(); return;
    }
    put('bidCeiling',money(r.floorCeiling));
    put('bidBreakEven',money(r.floorBreakEven));
    put('bidTest',money(r.test)); put('bidBase',money(r.bid));
    put('bidAcos',r.targetAcos===null?'不可行':percent(r.targetAcos));
    put('bidExpected',r.expectedMargin===null?'—':percent(r.expectedMargin)+' · '+money(r.expectedProfit));
    put('bidStatus',r.allowance<0?'广告前利润已不足以达到目标，当前条件下没有可行的正 CPC。':r.status+'。基础竞价按所填最高加价倍数 '+r.multiplier.toFixed(2)+' 倍保守估算。');
    const rows=el('bidStressRows');
    rows.replaceChildren(...r.stress.map(item=>{
      const tr=document.createElement('tr');
      for(const value of [percent(item.cvr),money(item.ceiling===null?null:Math.floor(item.ceiling*(profit.currency==='JPY'?1:100)+1e-8)/(profit.currency==='JPY'?1:100)),money(item.test)]){
        const td=document.createElement('td');td.textContent=value;tr.appendChild(td);
      }
      return tr;
    }));
  }
  window.BidDecisionUI={render};
})();
