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
  root.ShippingAdapters={local,remote,config};
})(window);
