(function(root){
  'use strict';
  // A future authenticated server may implement this contract. Never put provider secrets in the browser.
  // Enable only after a server, authorization, rate limits and provider agreements are in place.
  const config=Object.freeze({apiEnabled:false,endpoint:'/api/shipping/quotes'});
  const local={id:'local',async quote({rates,parcel}){return root.ShippingEngine.compare(rates,parcel);}};
  const remote={id:'api',async quote({parcel}){
    if(!config.apiEnabled)throw Error('实时接口尚未启用');
    const response=await fetch(config.endpoint,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({parcel})});
    if(!response.ok)throw Error('报价服务请求失败');
    const body=await response.json();if(!Array.isArray(body.quotes))throw Error('报价响应格式错误');
    return body.quotes;
  }};
  const fourpx={async quote(parcel){
    const endpoint=root.SHIPPING_4PX_ENDPOINT;
    if(!endpoint)throw Error('4PX 官方接口尚未部署，需先申请授权并配置服务端。');
    const url=new URL(endpoint);
    if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))throw Error('接口须使用 HTTPS。');
    const response=await fetch(url.href,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({parcel}),signal:AbortSignal.timeout(20000)});
    const data=await response.json();
    if(!response.ok||!Array.isArray(data.quotes))throw Error(data.error||'4PX 查询失败');
    return data;
  }};
  root.ShippingAdapters={local,remote,config,fourpx};
})(window);
