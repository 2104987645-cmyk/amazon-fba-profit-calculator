(function(root,factory){
  const api=factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  root.FbaEuFees=api;
})(globalThis,function(){
  'use strict';
  // Amazon Europe rate card, effective 1 July 2026, pp. 5–7 and 21.
  // https://m.media-amazon.com/images/G/02/sell/images/260630-FBA-Rate-Card-EN1.pdf
  const markets=['UK','CEP','DE','FR','IT','ES'];
  const envelope=[
    [1.83,2.07,2.33,2.75,3.23,2.77],[1.87,2.11,2.37,2.76,3.26,2.84],
    [1.89,2.13,2.39,2.78,3.28,2.87],[2.07,2.26,2.52,3.30,3.39,3.21],
    [2.08,2.28,2.54,3.32,3.41,3.23],[2.10,2.31,2.57,3.33,3.45,3.26],
    [2.16,2.42,2.68,3.77,3.64,3.45],[2.72,2.78,3.04,4.39,3.94,3.60],
    [2.94,3.16,3.42,4.72,4.17,3.85]
  ];
  const low=[
    [1.46,1.61,1.87,2.24,2.64,2.15],[1.50,1.64,1.90,2.26,2.65,2.21],
    [1.52,1.66,1.92,2.27,2.67,2.23],[1.67,1.80,2.06,2.79,2.79,2.55],
    [1.70,1.83,2.09,2.81,2.81,2.59],[1.73,1.86,2.12,2.81,2.81,2.61],
    [1.87,2.02,2.28,3.31,3.04,2.85],[2.42,2.39,2.65,3.96,3.35,3.00],
    [2.65,2.78,3.04,4.31,3.59,3.23],
    [2.67,2.78,3.04,4.31,3.59,3.23],[2.70,2.99,3.25,4.71,3.91,3.46]
  ];
  const smallRates=[
    [2.91,3.12,3.38,4.56,4.13,3.52],[3.00,3.13,3.39,5.07,4.54,3.74],
    [3.04,3.14,3.40,5.79,4.95,3.95],[3.05,3.15,3.41,5.87,5.11,4.21],
    [3.25,3.17,3.43,6.10,5.14,4.27],[3.27,4.28,4.54,7.80,5.16,5.50]
  ];
  const standard=[
    [2.94,3.13,3.39,4.58,4.29,3.55],[3.01,3.16,3.42,5.22,4.70,3.77],
    [3.06,3.18,3.44,6.01,5.15,3.99],[3.26,3.67,3.93,6.41,5.26,4.85],
    [3.48,3.69,3.95,6.44,5.29,4.94],[3.49,4.29,4.55,7.08,5.30,4.98],
    [3.54,4.83,5.09,7.81,5.35,5.53],[3.56,4.96,5.22,8.22,5.38,5.96],
    [3.57,5.77,6.03,8.84,5.41,7.24],[3.58,6.39,6.65,9.38,6.25,7.85]
  ];
  const peakSmall=[[3.02,3.33,3.59],[3.11,3.34,3.60],[3.15,3.35,3.61],[3.16,3.37,3.63],[3.37,3.39,3.65],[3.39,4.57,4.83]];
  const peakStandard=[[3.05,3.34,3.60],[3.12,3.38,3.64],[3.18,3.40,3.66],[3.38,3.92,4.18],[3.61,3.94,4.20],[3.62,4.58,4.84],[3.67,5.16,5.42],[3.69,5.30,5.56],[3.70,6.16,6.42],[3.71,6.83,7.09]];
  const round=x=>Math.round((x+Number.EPSILON)*100)/100;
  const isEurope=market=>['UK','DE','FR','IT','ES'].includes(market);
  const threshold=(market,restricted)=>restricted?(market==='UK'?10:market==='DE'?11:12):20;
  function estimate(input){
    const {marketplace,date,kind}=input;
    if(!isEurope(marketplace)) return {error:'不支持该站点自动估算。'};
    if(kind!=='standard') return {error:'特殊品类、服装、危险品请手动填写费用。'};
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||date<'2026-07-01'||date>'2027-01-14'||Number.isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)
      return {error:'欧洲费率版本适用 2026-07-01 至 2027-01-14，请手动填写其他日期费用。'};
    const dims=[input.length,input.width,input.height].map(Number).sort((a,b)=>b-a);
    const kg=Number(input.weight), price=Number(input.price), days=Number(input.days);
    if(dims.some(x=>!Number.isFinite(x)||x<=0)||!Number.isFinite(kg)||kg<=0||!Number.isFinite(price)||price<=0||input.days===''||!Number.isInteger(days)||days<0||days>365)
      return {error:'请填写有效的包装尺寸、重量、售价及预计仓储天数（0–365）。'};
    const end=new Date(date+'T00:00:00Z'); end.setUTCDate(end.getUTCDate()+Math.max(0,days)-1);
    if(end.toISOString().slice(0,10)>'2027-01-31') return {error:'仓储期间超出费率版本，请缩短天数或手动填写。'};
    if(marketplace==='DE'&&!['cep','local'].includes(input.germanProgram)) return {error:'请选择德国仓储计划（CEP 或仅德国仓）。'};
    const col=marketplace==='DE'?(input.germanProgram==='cep'?1:2):markets.indexOf(marketplace);
    const [a,b,c]=dims, volume=a*b*c, dimKg=volume/5000;
    const fits=(x,y,z)=>a<=x+1e-9&&b<=y+1e-9&&c<=z+1e-9;
    const lowShape=fits(35,25,12)&&kg<=0.4+1e-9;
    if(lowShape&&price<=20&&!['general','restricted'].includes(input.euLowCategory))
      return {error:'请确认欧洲低价 FBA 商品类别，以匹配含税售价门槛。'};
    const lowPrice=lowShape&&price<=threshold(marketplace,input.euLowCategory==='restricted')+1e-9;
    const peak=date>='2026-10-15', surcharge=date>='2026-11-02'?0.02:date>='2026-04-17'?0.015:0;
    let base,tier,billKg;
    const weights=[0.02,0.04,0.06,0.08,0.1,0.21,0.46,0.96,0.96];
    let index=-1;
    if(fits(33,23,2.5)&&kg<=0.46+1e-9) index=weights.slice(0,7).findIndex(w=>kg<=w+1e-9);
    else if(fits(33,23,4)&&kg<=0.96+1e-9) index=7;
    else if(fits(33,23,6)&&kg<=0.96+1e-9) index=8;
    if(index>=0){
      tier=index<5?'轻型信封':index<7?'标准信封':index===7?'大信封':'特大信封';
      billKg=kg; base=(lowPrice?low:envelope)[index][col];
      if(!lowPrice&&peak&&col===0&&index>=7) base=index===7?2.79:3.01;
    } else if(lowPrice){
      billKg=kg; tier='小包'; base=low[kg<=0.15+1e-9?9:10][col];
    } else {
      const small=fits(35,25,12)&&kg<=3.9+1e-9&&dimKg<=2.1+1e-9;
      const regular=fits(45,34,26)&&kg<=11.9+1e-9&&dimKg<=7.96+1e-9;
      if(!small&&!regular) return {error:'超出支持的标准包裹尺寸或重量，请手动填写费用。'};
      billKg=Math.max(kg,dimKg); tier=small?'小包':'标准包裹';
      const limits=small?[0.15,0.4,0.9,1.4,1.9,3.9]:[0.15,0.4,0.9,1.4,1.9,2.9,3.9,5.9,8.9,11.9];
      const i=limits.findIndex(w=>billKg<=w+1e-9);
      if(i<0) return {error:'计费重量超出支持范围。'};
      base=peak&&col<3?(small?peakSmall:peakStandard)[i][col]:(small?smallRates:standard)[i][col];
    }
    const fulfillment=round(base*(1+surcharge));
    let storage=0,remaining=days; const cursor=new Date(date+'T00:00:00Z');
    const volumeUnit=marketplace==='UK'?volume/28316.846592:volume/1000000;
    while(remaining>0){
      const y=cursor.getUTCFullYear(),m=cursor.getUTCMonth(),monthDays=new Date(Date.UTC(y,m+1,0)).getUTCDate();
      const count=Math.min(remaining,monthDays-cursor.getUTCDate()+1);
      const rate=marketplace==='UK'?(m>=9?1.51:0.76):(m>=9?52.20:27.54);
      storage+=volumeUnit*rate*count/monthDays;
      cursor.setUTCDate(cursor.getUTCDate()+count); remaining-=count;
    }
    return {fulfillment,storage:round(storage),storageExact:storage,base:round(base),surcharge,tier,billKg,dimKg,peak:peak&&['UK','DE'].includes(marketplace)&&!lowPrice&&(index<0||(marketplace==='UK'&&index>=7)),
      currency:marketplace==='UK'?'£':'€',band:lowPrice?'低价 FBA':'标准 FBA'};
  }
  function referenceRows(input){
    const {marketplace,date}=input;
    if(!isEurope(marketplace)) return {error:'该站点暂无费率版本。'};
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||date<'2026-07-01'||date>'2027-01-14'||
      Number.isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)
      return {error:'欧洲费率版本适用 2026-07-01 至 2027-01-14。'};
    if(marketplace==='DE'&&!['cep','local'].includes(input.germanProgram)) return {error:'请选择德国仓储计划。'};
    const col=marketplace==='DE'?(input.germanProgram==='cep'?1:2):markets.indexOf(marketplace);
    const peak=date>='2026-10-15', surcharge=date>='2026-11-02'?0.02:date>='2026-04-17'?0.015:0;
    const rows=[];
    function add(tier,limit,base){rows.push({tier,limit,base,total:round(base*(1+surcharge))});}
    const envelopeWeights=[0.02,0.04,0.06,0.08,0.1,0.21,0.46,0.96,0.96];
    envelopeWeights.forEach((w,i)=>{
      let base=envelope[i][col];
      if(peak&&col===0&&i>=7) base=i===7?2.79:3.01;
      add('信封档 '+(i+1),'≤ '+w+' kg',base);
    });
    const smallLimits=[0.15,0.4,0.9,1.4,1.9,3.9], standardLimits=[0.15,0.4,0.9,1.4,1.9,2.9,3.9,5.9,8.9,11.9];
    smallLimits.forEach((w,i)=>add('小包','≤ '+w+' kg',(peak&&col<3?peakSmall:smallRates)[i][col]));
    standardLimits.forEach((w,i)=>add('标准包裹','≤ '+w+' kg',(peak&&col<3?peakStandard:standard)[i][col]));
    low.forEach((row,i)=>add('低价 FBA · '+(i<9?'信封档 '+(i+1):'小包'),i<9?'≤ '+envelopeWeights[i]+' kg':i===9?'≤ 0.15 kg':'≤ 0.4 kg',row[col]));
    return {rows,surcharge,currency:marketplace==='UK'?'£':'€',note:'同重量可能对应不同尺寸档。低价费率须满足商品类别、含税价格和包装尺寸条件。',
      source:'https://m.media-amazon.com/images/G/02/sell/images/260630-FBA-Rate-Card-EN1.pdf',version:'2026-07-01 至 2027-01-14'};
  }
  return {estimate,isEurope,threshold,referenceRows};
});
