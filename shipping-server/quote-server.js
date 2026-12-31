'use strict';
// Run behind HTTPS and a deployment-controlled access policy. No credentials are sent to the browser.
const http=require('node:http');
const crypto=require('node:crypto');
const {URL}=require('node:url');
const METHOD='ds.xms.estimated_cost.get';
function sign(params,body,secret){
  const text=Object.keys(params).sort().map(k=>k+params[k]).join('')+body+secret;
  return crypto.createHash('md5').update(text,'utf8').digest('hex');
}
function buildRequest(parcel,env,now=Date.now()){
  if(!/^[A-Z]{2}$/.test(parcel.country||''))throw Error('目的国家代码无效');
  if(parcel.cargo!=='普货')throw Error('此接口参数未提供带电属性，暂不支持带电或敏感货试算');
  if(!Number.isInteger(parcel.weight)||parcel.weight<1||parcel.weight>=1000000)throw Error('实重须为 1 至 999999 g');
  const body={country_code:parcel.country,weight:String(parcel.weight),cargocode:'P'};
  const dims=[parcel.length,parcel.width,parcel.height].map(Number);
  if(dims.some(x=>!Number.isFinite(x)||x<0||x>=1000))throw Error('尺寸须小于 1000 cm');
  if(dims.some(x=>x>0)){
    if(!dims.every(x=>x>0))throw Error('请完整填写长宽高');
    ['length','width','height'].forEach((k,i)=>body[k]=String(Math.round(dims[i]*100)/100));
  }
  if(parcel.postal){
    if(typeof parcel.postal!=='string'||!/^[a-zA-Z0-9 -]{1,32}$/.test(parcel.postal))throw Error('邮编格式无效');
    body.recipient_post_code=parcel.postal;
  }
  const data=JSON.stringify(body);
  const params={app_key:env.FOURPX_APP_KEY,format:'json',method:METHOD,timestamp:String(now),v:'1.0.0'};
  const query=new URLSearchParams({...params,sign:sign(params,data,env.FOURPX_APP_SECRET),language:'cn'});
  if(env.FOURPX_ACCESS_TOKEN)query.set('access_token',env.FOURPX_ACCESS_TOKEN);
  const base=env.FOURPX_ENV==='sandbox'?'https://open-test.4px.com/router/api/service':'https://open.4px.com/router/api/service';
  return {url:base+'?'+query.toString(),body:data};
}
async function quote(parcel,env,fetcher=fetch){
  const req=buildRequest(parcel,env);
  const res=await fetcher(req.url,{method:'POST',headers:{'Content-Type':'application/json'},body:req.body,signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Error('4PX 服务暂不可用');
  const data=await res.json();
  if(String(data.result)!=='1')throw Error('4PX 未返回成功结果，请检查应用权限和账户状态');
  if(!Array.isArray(data.data))throw Error('4PX 返回格式异常');
  const count=Number(parcel.count||1);
  if(!Number.isInteger(count)||count<1||count>100000)throw Error('包裹数量无效');
  return data.data.filter(x=>x&&x.lump_sum_fee!=null&&Number.isFinite(Number(x.lump_sum_fee))&&Number(x.lump_sum_fee)>=0).map(x=>({
    provider:'递四方 4PX',channel:String(x.logistics_product_code||'4PX 渠道'),
    chargeWeight:String(x.charge_weight||'待确认'),per:Number(x.lump_sum_fee),total:Math.round(Number(x.lump_sum_fee)*count*100)/100,
    time:String(x.estimated_time||'待确认'),note:String(x.remarks||'')
  }));
}
function createServer(env=process.env,fetcher=fetch){
  const origin=env.ALLOWED_ORIGIN;
  if(!origin||!env.FOURPX_APP_KEY||!env.FOURPX_APP_SECRET||env.ENABLE_PUBLIC_4PX_QUOTES!=='true')throw Error('请先配置来源、4PX 应用凭据并明确启用报价服务');
  const hits=new Map();let minute=0,total=0;
  return http.createServer(async(req,res)=>{
    const send=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin'});res.end(JSON.stringify(obj));};
    if(req.headers.origin!==origin)return send(403,{error:'来源未授权'});
    res.setHeader('Access-Control-Allow-Origin',origin);
    res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers','Content-Type');
    if(req.url!=='/api/4px/quotes')return send(404,{error:'未找到接口'});
    if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
    if(req.method!=='POST')return send(405,{error:'仅支持 POST'});
    const m=Math.floor(Date.now()/60000);
    if(m!==minute){minute=m;total=0;hits.clear();}
    const ip=req.socket.remoteAddress;
    if(total>=60||(hits.get(ip)||0)>=10)return send(429,{error:'请求过于频繁，请稍后重试'});
    total++;hits.set(ip,(hits.get(ip)||0)+1);
    let raw='';
    try{
      for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>4096)return send(413,{error:'请求过大'});}
      const body=JSON.parse(raw);
      // Validate before calling the provider. Origin headers are not authentication.
      buildRequest(body.parcel||{},env);
      const quotes=await quote(body.parcel,env,fetcher);
      return send(200,{quotes,source:env.FOURPX_ENV==='sandbox'?'sandbox':'4px'});
    }catch(err){return send(400,{error:err instanceof SyntaxError?'请求格式错误':String(err.message||'查询失败')});}
  });
}
if(require.main===module){
  try{createServer().listen(Number(process.env.PORT||8787),process.env.HOST||'127.0.0.1',()=>console.log('4PX quote service listening'));}catch(err){console.error(err.message);process.exitCode=1;}
}
module.exports={sign,buildRequest,quote,createServer};
