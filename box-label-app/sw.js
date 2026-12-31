// Serve the bundled, user-supplied web app inside this tool's own scope.
const root=new URL('./',self.location.href);
const prefix=new URL('site/',root).pathname;
let archivePromise;
async function archive(){
 if(!archivePromise)archivePromise=(async()=>{
  const response=await fetch(new URL('bundle.zip?v=2',root),{cache:'force-cache'});
  if(!response.ok)throw Error('工具资源加载失败');
  const bytes=new Uint8Array(await response.arrayBuffer()),view=new DataView(bytes.buffer);
  let end=-1;
  for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){
   if(view.getUint32(i,true)===0x06054b50){end=i;break;}
  }
  if(end<0)throw Error('工具资源格式错误');
  let pos=view.getUint32(end+16,true),count=view.getUint16(end+10,true);
  const files=new Map(),decode=new TextDecoder();
  for(let n=0;n<count;n++){
   if(view.getUint32(pos,true)!==0x02014b50)throw Error('资源目录损坏');
   const method=view.getUint16(pos+10,true),size=view.getUint32(pos+20,true);
   const len=view.getUint16(pos+28,true),extra=view.getUint16(pos+30,true),comment=view.getUint16(pos+32,true),local=view.getUint32(pos+42,true);
   const name=decode.decode(bytes.subarray(pos+46,pos+46+len));
   const start=local+30+view.getUint16(local+26,true)+view.getUint16(local+28,true);
   files.set(name,{method,start,size});pos+=46+len+extra+comment;
  }
  return {bytes,files};
 })().catch(e=>{archivePromise=null;throw e;});
 return archivePromise;
}
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(url.origin!==root.origin||!url.pathname.startsWith(prefix))return;
 event.respondWith((async()=>{
  try{
   const {bytes,files}=await archive(),name='site/'+decodeURIComponent(url.pathname.slice(prefix.length));
   const entry=files.get(name);
   if(!entry)return new Response('资源不存在',{status:404});
   const compressed=bytes.slice(entry.start,entry.start+entry.size);
   const body=entry.method===0?compressed:entry.method===8?new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw')):null;
   if(!body)throw Error('不支持的压缩格式');
   if(name==='site/index.html'){
    const html=await new Response(body).text();
    return new Response(html.replace('</head>','<link rel="stylesheet" href="../theme.css?v=4"></head>'),{headers:{'Content-Type':'text/html; charset=utf-8'}});
   }
   const ext=name.split('.').pop().toLowerCase();
   const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',jpg:'image/jpeg',png:'image/png'}[ext]||'application/octet-stream';
   return new Response(body,{headers:{'Content-Type':mime,'X-Content-Type-Options':'nosniff'}});
  }catch(e){return new Response('工具资源加载失败：'+e.message,{status:500});}
 })());
});
