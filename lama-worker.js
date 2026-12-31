// LaMa by Samsung AI Center, Carve ONNX export (Apache-2.0).
// https://huggingface.co/Carve/LaMa-ONNX — model downloaded on explicit opt-in.
'use strict';
const root='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
const url='https://huggingface.co/Carve/LaMa-ONNX/resolve/main/lama_fp32.onnx';
const hash='1faef5301d78db7dda502fe59966957ec4b79dd64e16f03ed96913c7a4eb68d6';
let session;
const report=(method,progress)=>self.postMessage({method,progress});
async function loadModel(file){
  report('加载 AI 引擎',1);
  if(!self.ort)importScripts(root+'ort.wasm.min.js');
  ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=root;
  const cache=await self.caches?.open('yzg-lama-v1').catch(()=>null);
  const saved=await cache?.match(url);
  let buf;
  if(file)buf=await file.arrayBuffer();
  else if(saved)buf=await saved.arrayBuffer();
  else{
    const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});
    if(!res.ok)throw Error('模型下载失败');
    buf=new ArrayBuffer(208044816);
    const bytes=new Uint8Array(buf),reader=res.body.getReader();let n=0,last=0;
    while(true){
      const {done,value}=await reader.read();if(done)break;
      bytes.set(value,n);n+=value.length;
      const pct=Math.floor(n*65/bytes.length);
      if(pct>last){last=pct;report('下载模型 '+Math.round(n/1e6)+' MB',pct);}
    }
  }
  report('校验模型',66);
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),b=>b.toString(16).padStart(2,'0')).join('');
  if(digest!==hash){if(saved&&!file)await cache.delete(url);throw Error('模型文件校验失败');}
  if(cache&&!saved)await cache.put(url,new Response(buf)).catch(()=>{});
  report('启动 LaMa',70);
  session=await ort.InferenceSession.create(new Uint8Array(buf),{executionProviders:['wasm']});
}
// Fit each RGB channel to a plane outside the mask. Reject even a single
// incompatible pixel, clipped selections and downscaled source regions.
function planar(w,h,p,m){
  if(w*h>300000)return false;
  let n=0,sx=0,sy=0,xx=0,yy=0,xy=0;
  const channels=Array.from({length:3},()=>[0,0,0]);
  for(let i=0;i<m.length;i++){
    const x=i%w,y=Math.floor(i/w);
    if(m[i]){
      if(x<6||y<6||x>=w-6||y>=h-6)return false;
      continue;
    }
    n++;sx+=x;sy+=y;xx+=x*x;yy+=y*y;xy+=x*y;
    for(let c=0;c<3;c++){
      const k=channels[c],v=p[i*4+c];
      k[0]+=v;k[1]+=v*x;k[2]+=v*y;
    }
  }
  if(n<m.length*.45)return false;
  xx-=sx*sx/n;yy-=sy*sy/n;xy-=sx*sy/n;
  const det=xx*yy-xy*xy;
  if(det<=0)return false;
  for(const k of channels){
    const a=k[1]-sx*k[0]/n,b=k[2]-sy*k[0]/n;
    k[1]=(a*yy-b*xy)/det;k[2]=(b*xx-a*xy)/det;
    k[0]=(k[0]-sx*k[1]-sy*k[2])/n;
    if(Math.hypot(k[1],k[2])>0.6)return false;
  }
  let error=0;
  for(let i=0;i<m.length;i++)if(!m[i]){
    for(let c=0;c<3;c++){
      const k=channels[c],d=p[4*i+c]-k[0]-k[1]*(i%w)-k[2]*Math.floor(i/w);
      if(Math.abs(d)>1.6)return false;
      error+=d*d;
    }
  }
  if(error>3*n*.35)return false;
  for(let i=0;i<m.length;i++)if(m[i]){
    for(let c=0;c<3;c++){
      const k=channels[c];p[4*i+c]=k[0]+k[1]*(i%w)+k[2]*Math.floor(i/w);
    }
  }
  return true;
}
async function repair(data){
  const {width:w,height:h}=data,p=new Uint8ClampedArray(data.pixels),m=new Uint8Array(data.mask);
  let count=0;
  for(let i=0;i<m.length;i++){
    count+=m[i];if(p[4*i+3]!==255)throw Error('透明区域请用普通补绘');
  }
  if(!count||count>w*h*.85)throw Error('请调整选区大小');
  if(data.fast&&planar(w,h,p,m)){
    self.postMessage({progress:100,method:'平滑背景快速修复',pixels:p.buffer},[p.buffer]);return;
  }
  if(!session)await loadModel(data.file);
  const N=512,L=N*N,image=new Float32Array(3*L),mask=new Float32Array(L);
  const scale=N/Math.max(w,h),dx=(N-w*scale)/2,dy=(N-h*scale)/2;
  const clip=(n,max)=>Math.max(0,Math.min(max-1,n));
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=y*N+x,j=clip(Math.floor((y-dy)/scale),h)*w+clip(Math.floor((x-dx)/scale),w);
    mask[i]=m[j];for(let c=0;c<3;c++)image[i+c*L]=p[4*j+c]/255;
  }
  // Slightly extend the inference mask to exclude edge contamination. Composite only the user's selection.
  const expanded=mask.slice();
  for(let i=0;i<m.length;i++)if(m[i]){
    const x=Math.floor(dx+(i%w+.5)*scale),y=Math.floor(dy+(Math.floor(i/w)+.5)*scale);
    for(let j=Math.max(0,y-2);j<=Math.min(511,y+2);j++)
      expanded.fill(1,j*N+Math.max(0,x-2),j*N+Math.min(N,x+3));
  }
  report('AI 补绘中，请稍候',80);
  const {output}=await session.run({image:new ort.Tensor('float32',image,[1,3,N,N]),mask:new ort.Tensor('float32',expanded,[1,1,N,N])});
  const result=output.data;
  for(let i=0;i<m.length;i++)if(m[i]){
    const x=clip(dx+(i%w+.5)*scale-.5,N),y=clip(dy+(Math.floor(i/w)+.5)*scale-.5,N);
    const u=Math.min(510,Math.floor(x)),v=Math.min(510,Math.floor(y)),a=x-u,b=y-v;
    for(let c=0;c<3;c++){
      const j=c*L+v*N+u;
      const val=(1-b)*((1-a)*result[j]+a*result[j+1])+b*((1-a)*result[j+N]+a*result[j+N+1]);
      if(!Number.isFinite(val))throw Error('模型输出异常');
      p[i*4+c]=val;
    }
  }
  output.dispose?.();
  self.postMessage({progress:100,method:'LaMa AI 修复',pixels:p.buffer},[p.buffer]);
}
self.onmessage=({data})=>repair(data).catch(e=>self.postMessage({error:e.message.slice(0,70)+'。选区已保留，可关闭 AI 后点击补绘。'}));
