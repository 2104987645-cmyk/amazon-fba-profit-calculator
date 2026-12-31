'use strict';
// Optional HTTPS service for the public YunExpress website calculator.
// Enable only after confirming provider terms and authorization for your deployment.
const http = require('node:http');
const cities = {'深圳':2,'深圳市':2,'广州':2,'广州市':2,'杭州':7,'杭州市':7,'上海':7,'上海市':7,'义乌':12,'义乌市':12,'厦门':2,'厦门市':2,'泉州':2,'泉州市':2,'福州':2,'福州市':2,'郑州':17,'郑州市':17,'石家庄':1005,'太原':1025,'成都':8,'成都市':8,'重庆':96,'重庆市':96,'青岛':1026,'长沙':17,'武汉':95};
function build(p) {
  const city=String(p.origin||'深圳').trim();
  if(!Object.hasOwn(cities,city)) throw Error('请选择支持的发货城市');
  if(!/^[A-Z]{2}$/.test(p.country||'')) throw Error('目的国家无效');
  if(!['普货','带电普货'].includes(p.cargo)) throw Error('云途试算仅支持普货或带电普货');
  if(!Number.isFinite(p.weight)||p.weight<1||p.weight>30000) throw Error('重量须为 1–30000 g');
  const dims=[p.length,p.width,p.height];
  if(!dims.every(n=>Number.isFinite(n)&&n>0&&n<=300)) throw Error('请填写有效长宽高');
  if(!Number.isInteger(p.count)||p.count<1||p.count>100000) throw Error('数量无效');
  if(p.postal&&!/^[a-zA-Z0-9 -]{1,32}$/.test(p.postal)) throw Error('邮编格式无效');
  return {SenderCityOgId:String(cities[city]),CountryCode:p.country,PackageType:p.cargo==='普货'?0:1,
    PostCode:p.postal||'',Weight:p.weight/1000,UnitCode:'kg',Length:p.length,Width:p.width,Height:p.height,UnitLength:'cm',page:1,limit:100};
}
async function quote(p,fetcher=fetch){
  const body=build(p);
  const res=await fetcher('https://globalcn.yunexpress.cn/Help/QueryFreight',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
  if(!res.ok)throw Error('云途服务暂不可用');
  const data=await res.json();
  if(data.Code!==200||!Array.isArray(data.Data))throw Error('云途未返回有效报价');
  const type=p.cargo==='普货'?'普货':'带电';
  const rows=data.Data.filter(r=>r.PackageType===type&&r.Currency==='RMB'&&r.TotalFee!=null&&Number.isFinite(Number(r.TotalFee))&&Number(r.TotalFee)>=0).map(r=>({
    provider:'云途物流',channel:String(r.ProductName||r.ServiceCode||''),chargeWeight:String(r.ChargeWeight??''),
    freight:r.FreightFee,registered:r.RegisteredFee,other:r.OtherFee,per:Number(r.TotalFee),
    total:Math.round(Number(r.TotalFee)*p.count*100)/100,time:String(r.Effectiveness||'待确认'),code:String(r.ServiceCode||'')
  })).sort((a,b)=>a.per-b.per);
  return {quotes:rows,source:'yunexpress-public-calculator',queriedAt:new Date().toISOString()};
}
function createServer(env=process.env,fetcher=fetch){
  const origin=env.ALLOWED_ORIGIN;
  if(!origin||env.ENABLE_PUBLIC_YUN_QUOTES!=='true')throw Error('请配置 ALLOWED_ORIGIN 并启用 ENABLE_PUBLIC_YUN_QUOTES');
  let minute=-1,total=0;const hits=new Map(),cache=new Map();
  return http.createServer(async(req,res)=>{
    const send=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin'});res.end(JSON.stringify(obj));};
    if(req.headers.origin!==origin)return send(403,{error:'来源未授权'});
    res.setHeader('Access-Control-Allow-Origin',origin);
    res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers','Content-Type');
    if(req.url!=='/api/yun/quotes')return send(404,{error:'未找到接口'});
    if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
    if(req.method!=='POST')return send(405,{error:'仅支持 POST'});
    const m=Math.floor(Date.now()/60000);
    if(m!==minute){minute=m;total=0;hits.clear();}
    const ip=req.socket.remoteAddress;
    if(total>=60||(hits.get(ip)||0)>=10)return send(429,{error:'请求过于频繁，请稍后重试'});
    total++;hits.set(ip,(hits.get(ip)||0)+1);
    try{
      let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>4096)return send(413,{error:'请求过大'});}
      const p=JSON.parse(raw).parcel||{};const body=build(p);const key=JSON.stringify(body)+':'+p.count;
      const old=cache.get(key);if(old&&Date.now()-old.at<60000)return send(200,old.data);
      const data=await quote(p,fetcher);
      if(cache.size>=200)cache.clear();cache.set(key,{at:Date.now(),data});return send(200,data);
    }catch(e){return send(400,{error:e instanceof SyntaxError?'请求格式错误':String(e.message||'查询失败')});}
  });
}
if(require.main===module){try{createServer().listen(Number(process.env.PORT||8788),process.env.HOST||'127.0.0.1',()=>console.log('Yun quote service listening'));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={build,quote,createServer};
