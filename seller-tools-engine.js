(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  root.SellerToolsEngine=api;
})(globalThis,function(){
  'use strict';
  const units={
    length:{mm:0.001,cm:0.01,m:1,in:0.0254,ft:0.3048},
    weight:{g:0.001,kg:1,oz:0.028349523125,lb:0.45359237},
    volume:{'cm³':0.000001,L:0.001,'m³':1,'in³':0.000016387064,'ft³':0.028316846592}
  };
  function convert(value,kind,from,to){
    const table=units[kind], n=Number(value);
    if(value===''||!Number.isFinite(n)||n<0||!table||!Object.hasOwn(table,from)||!Object.hasOwn(table,to)) return null;
    return n*table[from]/table[to];
  }
  function packageToMetric(input){
    const dims=[input.length,input.width,input.height].map(x=>convert(x,'length',input.lengthUnit,'cm'));
    const weight=convert(input.weight,'weight',input.weightUnit,'kg');
    if(dims.some(x=>x===null||x<=0)||weight===null||weight<=0) return null;
    return {length:dims[0],width:dims[1],height:dims[2],weight,volumeCm3:dims.reduce((a,b)=>a*b,1)};
  }
  function validDate(s){
    return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
  }
  function addDays(s,n){
    if(!validDate(s)||!Number.isInteger(n)) return null;
    return new Date(Date.parse(s+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
  }
  function restock(input){
    const fields=['stock','daily','growth','lead','coverage','safety','inbound','inboundDay'];
    if(fields.some(k=>input[k]===''||input[k]===null||input[k]===undefined||!Number.isFinite(Number(input[k])))) return {error:'请填写所有预测参数。'};
    const x=Object.fromEntries(fields.map(k=>[k,Number(input[k])]));
    if(!validDate(input.date)||x.stock<0||x.daily<0||x.inbound<0||x.growth< -100||x.growth>300||
      ![x.stock,x.inbound,x.lead,x.coverage,x.safety,x.inboundDay].every(Number.isInteger)||
      x.lead<0||x.lead>365||x.coverage<1||x.coverage>180||x.safety<0||x.safety>90||x.inboundDay<0||x.inboundDay>730||
      x.stock>1e9||x.inbound>1e9||x.daily>1e8) return {error:'参数超出范围，请检查库存、增长率和天数。'};
    const demand=x.daily*(1+x.growth/100);
    let stock=x.stock, firstStockout=null, atArrival=0, balance=0, maxDeficit=0;
    const end=x.lead+x.coverage+x.safety;
    for(let day=0;day<Math.max(731,end);day++){
      if(day===x.lead) atArrival=stock;
      const inbound=day===x.inboundDay?x.inbound:0;
      if(day>=x.lead&&day<end){
        balance+=demand-inbound;
        maxDeficit=Math.max(maxDeficit,balance);
      }
      stock+=inbound;
      if(demand>stock+1e-9&&firstStockout===null) firstStockout=day;
      stock=Math.max(0,stock-demand);
    }
    const safetyUnits=demand*x.safety;
    // The horizon already includes safety days. Count their demand only once.
    const quantity=Math.max(0,Math.ceil(maxDeficit-atArrival-1e-9));
    return {dailyDemand:demand,quantity,safetyUnits,stockAtArrival:atArrival,
      stockoutDate:firstStockout===null?null:addDays(input.date,firstStockout),
      orderBy:firstStockout===null?null:addDays(input.date,firstStockout-x.lead),
      arrivalDate:addDays(input.date,x.lead),coverageEnd:addDays(input.date,end-1),
      overdue:firstStockout!==null&&firstStockout<x.lead};
  }
  function scenarios(input){
    return [-20,0,20].map((offset,i)=>({label:['保守','基准','增长'][i],growth:Math.max(-100,Math.min(300,Number(input.growth)+offset)),...restock({...input,growth:Math.max(-100,Math.min(300,Number(input.growth)+offset))})}));
  }
  return {units,convert,packageToMetric,validDate,addDays,restock,scenarios};
});
