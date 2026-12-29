(function(root,factory){
  const eu=typeof module==='object' && module.exports ? require('./fba-eu-fees.js') : root.FbaEuFees;
  const api=factory(eu);
  if(typeof module==='object' && module.exports) module.exports=api;
  root.FbaFeeEngine=api;
})(globalThis,function(eu){
  'use strict';
  // Amazon US standard-size, non-apparel, non-dangerous goods.
  // Source: https://sellercentral.amazon.com/help/hub/reference/external/GABBX6GZPA8MSZGW
  // Rates before fuel surcharge. Dates refer to shipment date.
  const smallWeights=[2,4,6,8,10,12,14,16];
  const smallNormal=[[2.43,3.32,3.58],[2.49,3.42,3.68],[2.56,3.45,3.71],[2.66,3.54,3.80],[2.77,3.68,3.94],[2.82,3.78,4.04],[2.92,3.91,4.17],[2.95,3.96,4.22]];
  const smallPeak=[[2.62,3.51,3.77],[2.68,3.61,3.87],[2.76,3.65,3.91],[2.86,3.74,4.00],[2.98,3.89,4.15],[3.03,3.99,4.25],[3.14,4.13,4.39],[3.17,4.18,4.44]];
  const largeWeights=[4,8,12,16,20,24,28,32,36,40,44,48];
  const largeNormal=[[2.91,3.73,3.99],[3.13,3.95,4.21],[3.38,4.20,4.46],[3.78,4.60,4.86],[4.22,5.04,5.30],[4.60,5.42,5.68],[4.75,5.57,5.83],[5.00,5.82,6.08],[5.10,5.92,6.18],[5.28,6.10,6.36],[5.44,6.26,6.52],[5.85,6.67,6.93]];
  const largePeak=[[3.15,3.97,4.23],[3.39,4.21,4.47],[3.66,4.48,4.74],[4.07,4.89,5.15],[4.52,5.34,5.60],[4.91,5.73,5.99],[5.07,5.89,6.15],[5.33,6.15,6.41],[5.47,6.29,6.55],[5.67,6.49,6.75],[5.84,6.66,6.92],[6.26,7.08,7.34]];
  const round=x=>Math.round((x+Number.EPSILON)*100)/100;
  function estimate(input){
    if(eu && eu.isEurope(input.marketplace)) return eu.estimate(input);
    const {marketplace,date,kind,lowPriceEligible}=input;
    if(marketplace!=='US') return {error:'当前站点暂不支持自动估算，请手动填写费用。'};
    if(kind!=='standard') return {error:'服装、危险品及特殊商品请手动填写费用。'};
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'') || date<'2026-01-15' || date>'2027-01-14' || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date)
      return {error:'当前费率版本适用 2026-01-15 至 2027-01-14，请手动填写其他日期费用。'};
    if(!Number.isInteger(Number(input.days)) || Number(input.days)<0 || Number(input.days)>365 || input.days==='') return {error:'请输入 0–365 的整数仓储天数。'};
    const end=new Date(date+'T00:00:00Z');
    end.setUTCDate(end.getUTCDate()+Math.max(0,Number(input.days)||0)-1);
    if(end.toISOString().slice(0,10)>'2027-01-31') return {error:'仓储期间超出当前基础费率版本，请缩短天数或手动填写。'};
    const dims=[input.length,input.width,input.height].map(Number).sort((a,b)=>b-a);
    const kg=Number(input.weight), price=Number(input.price), days=Number(input.days);
    if(dims.some(x=>!Number.isFinite(x)||x<=0)||!Number.isFinite(kg)||kg<=0||!Number.isFinite(price)||price<=0||!Number.isFinite(days)||days<0||days>365||!Number.isInteger(days))
      return {error:'请填写有效的包装尺寸、重量、售价及预计仓储天数（0–365）。'};
    if(price<10-1e-9 && typeof lowPriceEligible!=='boolean') return {error:'售价低于 $10，请确认商品是否符合低价 FBA 费率。'};
    const inches=dims.map(x=>x/2.54), lb=kg/0.45359237;
    const small=inches[0]<=15+1e-9 && inches[1]<=12+1e-9 && inches[2]<=0.75+1e-9 && lb<=1+1e-9;
    const large=inches[0]<=18+1e-9 && inches[1]<=14+1e-9 && inches[2]<=8+1e-9 && lb<=20+1e-9;
    if(!small&&!large) return {error:'超出当前支持的标准尺寸，请手动填写费用。'};
    const dimLb=inches.reduce((a,b)=>a*b,1)/139;
    const billLb=small?lb:Math.max(lb,dimLb);
    if(billLb>20+1e-9) return {error:'计费重量超过 20 lb，请手动填写费用。'};
    const peak=date>='2026-10-15';
    const stablePrice=Math.round(price*1e8)/1e8;
    const priceBand=stablePrice<10 && lowPriceEligible===true?0:stablePrice>50?2:1;
    const ounces=billLb*16;
    let base;
    if(small){
      const i=smallWeights.findIndex(w=>ounces<=w+1e-9);
      if(i<0) return {error:'无法匹配重量档位。'};
      base=(peak?smallPeak:smallNormal)[i][priceBand];
    } else if(ounces<=48+1e-9){
      const i=largeWeights.findIndex(w=>ounces<=w+1e-9);
      base=(peak?largePeak:largeNormal)[i][priceBand];
    } else {
      base=(peak?[6.82,7.64,7.90]:[6.15,6.97,7.23])[priceBand]+
        Math.ceil((ounces-48-1e-9)/(peak?8:4))*(peak?0.16:0.08);
    }
    const surcharge=date>='2026-04-17'?0.035:0;
    const fulfillment=round(base*(1+surcharge));
    // Base monthly storage only, non-dangerous standard size. Month-by-month
    // daily volume prorated by the number of days in each calendar month.
    const cubicFeet=inches.reduce((a,b)=>a*b,1)/1728;
    let storage=0;
    const cursor=new Date(date+'T00:00:00Z');
    let remaining=Math.floor(days);
    while(remaining>0){
      const year=cursor.getUTCFullYear(), month=cursor.getUTCMonth();
      const monthDays=new Date(Date.UTC(year,month+1,0)).getUTCDate();
      const count=Math.min(remaining,monthDays-cursor.getUTCDate()+1);
      storage+=cubicFeet*(month>=9?2.40:0.78)*count/monthDays;
      cursor.setUTCDate(cursor.getUTCDate()+count);
      remaining-=count;
    }
    return {fulfillment,storage:round(storage),storageExact:storage,base:round(base),surcharge,
      tier:small?'小型标准尺寸':'大型标准尺寸',billLb,dimLb,peak,cubicFeet,
      band:['低于 $10','$10–$50 标准费率','高于 $50'][priceBand]};
  }
  function referenceRows(input){
    if(eu&&eu.isEurope(input.marketplace)) return eu.referenceRows(input);
    const {marketplace,date,price,lowPriceEligible}=input;
    if(marketplace!=='US') return {error:'该站点暂无费率版本。'};
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||date<'2026-01-15'||date>'2027-01-14'||
      Number.isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)
      return {error:'美国费率版本适用 2026-01-15 至 2027-01-14。'};
    const p=Number(price);
    if(!Number.isFinite(p)||p<=0) return {error:'请输入有效成交价。'};
    if(p<10&&typeof lowPriceEligible!=='boolean') return {error:'请确认美国低价 FBA 资格。'};
    const col=p<10&&lowPriceEligible===true?0:p>50?2:1;
    const peak=date>='2026-10-15', surcharge=date>='2026-04-17'?0.035:0;
    const rows=[];
    function add(tier,limit,base){rows.push({tier,limit,base,total:round(base*(1+surcharge))});}
    smallWeights.forEach((w,i)=>add('小型标准尺寸','≤ '+w+' oz',(peak?smallPeak:smallNormal)[i][col]));
    largeWeights.forEach((w,i)=>add('大型标准尺寸','≤ '+w+' oz',(peak?largePeak:largeNormal)[i][col]));
    return {rows,surcharge,currency:'$',note:'仅列至 48 oz；更高重量按现有估算规则计算。尺寸、体积重与低价资格须同时满足。',
      source:'https://sellercentral.amazon.com/help/hub/reference/external/GABBX6GZPA8MSZGW',version:'2026-01-15 至 2027-01-14'};
  }
  return {estimate,referenceRows};
});

