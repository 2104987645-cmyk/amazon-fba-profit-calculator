(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AdReportEngine=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const aliases={
    term:['customer search term','search term','customer-search-term','客户搜索词','顾客搜索词','买家搜索词','搜索词','搜索词文本','targeting','targeting expression','投放','投放内容','关键词','keyword text','keyword'],
    campaign:['campaign name','campaign name (informational only)','campaign','广告活动名称','广告活动','广告活动名'],
    adgroup:['ad group name','ad group name (informational only)','ad group','广告组名称','广告组'],
    match:['match type','匹配类型','匹配方式'],
    sku:['advertised sku','advertised-sku','sku','advertised product sku','推广商品 SKU','推广的商品 SKU','商品 SKU'],
    asin:['advertised asin','advertised-as in','asin','推广商品 ASIN','推广的商品 ASIN'],
    impressions:['impressions','展示量','展示次数','曝光量','曝光次数','展示'],
    clicks:['clicks','点击量','点击次数','点击'],
    spend:['spend','cost','花费','支出','广告花费','广告支出'],
    sales:['7 day total sales','14 day total sales','30 day total sales','total sales','sales','attributed sales','7 day advertised sku sales','14 day total sales ($)','7 天总销售额','14 天总销售额','7天总销售额','14天总销售额','总销售额','广告销售额','销售额'],
    orders:['7 day total orders (#)','14 day total orders (#)','30 day total orders (#)','total orders (#)','orders','purchases','7 day total purchases (#)','14 day total purchases (#)','总订单数','订单数','购买次数','7天总订单数','14天总订单数','7天总订单','14天总订单','7天总订单数 (#)','14天总订单数 (#)'],
    units:['7 day total units (#)','14 day total units (#)','total units (#)','units','销量','销售件数','总销售件数'],
    bid:['bid','current bid','竞价','当前竞价','出价']
  };
  const norm=s=>String(s??'').replace(/^\uFEFF/,'').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g,'');
  function mapping(headers){
    const ns=headers.map(norm),out={};
    for(const [key,list] of Object.entries(aliases)){
      out[key]=-1;
      for(const alias of list){const i=ns.indexOf(norm(alias));if(i>=0){out[key]=i;break;}}
      if(out[key]<0&&['sales','orders','units'].includes(key)){
        const re={sales:/^(\d+day)?(total)?sales$/,orders:/^(\d+day)?(total)?(orders|purchases)$/,units:/^(\d+day)?(total)?units$/}[key];
        out[key]=ns.findIndex(x=>re.test(x));
      }
    }
    return out;
  }
  function number(v){
    if(v==null||String(v).trim()===''||v==='—'||v==='-')return null;
    const s=String(v).trim().replace(/[$£€¥￥,，\s]/g,'').replace(/^\((.*)\)$/,'-$1');
    const n=Number(s);return Number.isFinite(n)&&n>=0?n:null;
  }
  const text=v=>String(v??'').trim();
  const divide=(a,b)=>a==null||b==null||b<=0?null:a/b;
  function metrics(r){
    return {...r,ctr:divide(r.clicks,r.impressions),cvr:divide(r.orders,r.clicks),cpc:divide(r.spend,r.clicks),acos:divide(r.spend,r.sales),roas:divide(r.sales,r.spend)};
  }
  const numeric=['impressions','clicks','spend','sales','orders','units'];
  function normalize(rows,map){
    const out=[],warnings=[];
    rows.forEach((row,i)=>{
      const r={};for(const key of Object.keys(aliases))r[key]=numeric.includes(key)||key==='bid'?number(map[key]>=0?row[map[key]]:null):text(map[key]>=0?row[map[key]]:'');
      if(numeric.every(k=>r[k]==null))return;
      if(r.spend==null||r.sales==null){warnings.push(i+1);return;}
      r.term=r.term||r.asin||r.sku||r.adgroup||r.campaign||'未命名';
      out.push(r);
    });
    return {rows:out,skipped:warnings.length};
  }
  function aggregate(rows,group=true){
    const groups=new Map();
    for(const r of rows){
      const key=group?JSON.stringify([r.term,r.campaign,r.adgroup,r.match,r.sku,r.asin]):'total';
      if(!groups.has(key))groups.set(key,{term:r.term,campaign:r.campaign,adgroup:r.adgroup,match:r.match,sku:r.sku,asin:r.asin,bid:r.bid,count:0,...Object.fromEntries(numeric.map(k=>[k,null]))});
      const a=groups.get(key);a.count++;
      if(!a.missing)a.missing=new Set();
      for(const k of numeric){if(r[k]==null)a.missing.add(k);else a[k]=(a[k]??0)+r[k];}
      if(a.bid!==r.bid)a.bid=null;
    }
    return Array.from(groups.values(),a=>{
      if(a.missing)for(const k of a.missing)a[k]=null;
      delete a.missing;return metrics(a);
    });
  }
  function diagnose(r,s){
    if(r.spend==null||r.sales==null)return {status:'数据不足',reason:'缺少花费或销售额',change:null};
    if(r.clicks==null||r.clicks<s.minClicks)return {status:'观察',reason:'点击样本不足',change:null};
    if(r.sales===0){
      if(r.spend>=s.minSpend)return {status:'无销售待检查',reason:'有花费无归因销售，检查搜索意图及归因窗口',change:null};
      return {status:'观察',reason:'无销售，花费尚低',change:null};
    }
    const target=s.targetAcos;
    if(r.acos>target)return {status:'高于目标',reason:'ACOS 高于目标，检查降价或流量质量',change:Math.max(-0.2,target/r.acos-1)};
    if(r.acos<target*0.75&&r.orders!=null&&r.orders>=s.minOrders)return {status:'增长候选',reason:'ACOS 较低且订单达到门槛，可小幅测试',change:Math.min(0.2,target/Math.max(r.acos,0.0001)-1)};
    return {status:'维持',reason:'当前表现接近目标或订单样本有限',change:null};
  }
  function profit(r,s){
    const unit=s.price-s.cost-s.fees;
    const margin=s.price>0?unit/s.price:null;
    return {margin,breakEvenAcos:margin,breakEvenCpc:margin==null||!r.clicks||r.sales==null?null:r.sales*margin/r.clicks,
      estimated:r.sales==null||margin==null||r.spend==null?null:r.sales*margin-r.spend,
      targetAcos:margin==null?null:Math.max(0,margin-s.desiredMargin)};
  }
  return {aliases,norm,mapping,number,metrics,normalize,aggregate,diagnose,profit,numeric};
});
