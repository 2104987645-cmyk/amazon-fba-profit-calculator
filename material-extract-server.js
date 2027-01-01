'use strict';
const {timingSafeEqual}=require('node:crypto');
function platformOf(input){
  let u;try{u=new URL(input);}catch{return null;}
  if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
  const h=u.hostname.toLowerCase();
  const match=(...domains)=>domains.some(d=>h===d||h.endsWith('.'+d));
  if(match('youtube.com','youtu.be'))return 'YouTube';
  if(match('tiktok.com'))return 'TikTok';
  if(match('douyin.com','iesdouyin.com'))return '抖音';
  if(match('xiaohongshu.com','xhslink.com'))return '小红书';
  if(match('x.com','twitter.com'))return 'X';
  if(match('instagram.com'))return 'Instagram';
  if(match('bilibili.com','b23.tv'))return 'B站';
  return null;
}
function cleanUrl(s){
  try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
function isAuthorized(req,token){
  if(!token||token.length<32)return false;
  const a=Buffer.from(req.headers.authorization||''),b=Buffer.from('Bearer '+token);
  return a.length===b.length&&timingSafeEqual(a,b);
}
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
function createMaterialHandler(env=process.env,fetcher=fetch){
  let used=0,day='',running=false;
  return async (req,res,path)=>{
    if(!path.startsWith('/api/material/'))return false;
    if(path!=='/api/material/parse'||req.method!=='POST'){send(res,404,{error:'接口不存在'});return true;}
    if(!isAuthorized(req,env.MATERIAL_ADMIN_TOKEN)||!env.EASYDOWN_API_TOKEN){send(res,503,{error:'解析服务尚未配置或访问令牌无效'});return true;}
    let body;
    try{let n=0;const chunks=[];for await(const c of req){n+=c.length;if(n>8192)throw Error();chunks.push(c);}body=JSON.parse(Buffer.concat(chunks).toString());}
    catch{send(res,400,{error:'请求格式错误'});return true;}
    const url=typeof body?.url==='string'?body.url.trim():'';
    const platform=platformOf(url);
    if(!platform||url.length>2048||body.authorized!==true){send(res,400,{error:'请填写支持的 HTTPS 链接并确认有权使用'});return true;}
    const today=new Date().toISOString().slice(0,10);if(day!==today){day=today;used=0;}
    const limit=Math.max(1,Math.min(100,Number(env.MATERIAL_DAILY_LIMIT)||10));
    if(running||used>=limit){send(res,429,{error:'已达到试验调用上限'});return true;}
    used++;running=true;
    try{
      const r=await fetcher('https://api.easydown.org/api/v1/parse',{method:'POST',redirect:'error',
        headers:{Authorization:'Bearer '+env.EASYDOWN_API_TOKEN,'Content-Type':'application/json'},
        body:JSON.stringify({url}),signal:AbortSignal.timeout(35000)});
      const charged=r.headers.get('X-Credits-Charged');
      if(!r.ok)throw Error();
      const payload=await r.json();const data=payload.data;
      if(payload.status!==200||!data)throw Error();
      const media=[];
      for(const [key,type] of [['images','image'],['videos','video']]){
        for(const item of (Array.isArray(data[key])?data[key]:[]).slice(0,30)){
          const url=cleanUrl(typeof item==='string'?item:item?.url);
          if(url&&!media.some(m=>m.url===url))media.push({type,url});
        }
      }
      send(res,200,{platform,media,charged});
    }catch{send(res,502,{error:'解析失败，可能已产生费用，请先核对供应商账单后再重试'});}
    finally{running=false;}
    return true;
  };
}
module.exports={platformOf,cleanUrl,createMaterialHandler};
