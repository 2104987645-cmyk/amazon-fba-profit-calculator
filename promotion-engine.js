(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PromotionEngine=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const round=n=>Math.round((n+Number.EPSILON)*100)/100;
  const nonneg=n=>Math.max(0,Number(n)||0);
  const pct=n=>Math.min(100,nonneg(n))/100;
  function calculate(input){
    const price=nonneg(input.price),qty=Math.max(1,Math.min(100000,Math.floor(nonneg(input.qty))));
    const original=round(price*qty),base=input.base||{};
    const baseUnit=round(Math.min(price,Math.max(0,base.unitPrice==null?price*(1-pct(base.percent)):nonneg(base.unitPrice))));
    const subtotal=round(baseUnit*qty);
    let current=subtotal, percentTotal=0, fixedTotal=0;
    const lines=[{name:base.name||'商品原价',amount:round(original-subtotal),remaining:subtotal}];
    const active=(input.offers||[]).filter(o=>o.enabled).sort((a,b)=>Number(b.type==='bxgy')-Number(a.type==='bxgy'));
    const reduction=(o,amount)=>{
      if(o.type==='percent')return round(amount*pct(o.value));
      if(o.type==='bxgy'){
        const buy=Math.max(1,Math.floor(nonneg(o.buy))),get=Math.max(1,Math.floor(nonneg(o.get)));
        return round(Math.min(amount,Math.floor(qty/(buy+get))*get*baseUnit));
      }
      return Math.min(amount,round(nonneg(o.value)));
    };
    const groups=new Set();
    for(const offer of active){
      if(offer.group&&offer.group!=='stack'&&groups.has(offer.group))continue;
      let chosen=offer;
      if(offer.group&&offer.group!=='stack'){
        const peers=active.filter(o=>o.group===offer.group);
        chosen=peers.reduce((best,o)=>reduction(o,current)>reduction(best,current)?o:best,offer);
        groups.add(offer.group);
      }
      let discount;
      if(input.mode==='additive'&&chosen.type==='percent'){
        const rate=Math.min(pct(chosen.value),Math.max(0,1-percentTotal));
        discount=Math.min(current,round(subtotal*rate));percentTotal+=rate;
      }else{
        discount=reduction(chosen,current);
        if(chosen.type==='fixed')fixedTotal+=discount;
      }
      current=round(Math.max(0,current-discount));
      lines.push({name:chosen.name,amount:discount,remaining:current});
      if(offer.group&&offer.group!=='stack')for(const other of active.filter(o=>o.group===offer.group&&o!==chosen))lines.push({name:other.name+'（互斥未计入）',amount:0,remaining:current});
    }
    const points=round(current*pct(input.points));
    const fees=round(nonneg(input.feeFixed)+current*pct(input.feePercent));
    return {original,subtotal,final:current,discount:round(original-current),rate:original?round((original-current)/original*100):0,points,fees,net:round(current-fees),lines};
  }
  return {calculate};
});
