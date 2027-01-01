// SlimSAM-77-uniform (Apache-2.0), ONNX export by Xenova.
'use strict';
const root='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
const repo='https://huggingface.co/Xenova/slimsam-77-uniform/resolve/main/onnx/';
let encoder,decoder,features;
// Fetch the losslessly compressed site copies in parallel. Only verified bytes enter the cache.
async function asset(key,count,url,hash){
  let cache;
  try{cache=await caches.open('yzg-slimsam-18');}catch{}
  async function checked(bytes){
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    if(Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')!==hash)throw Error('Invalid model version');
    return bytes;
  }
  try{
    const cached=await cache?.match(url);
    if(cached)return await checked(await cached.arrayBuffer());
  }catch{}
  async function get(path){
    const r=await fetch(path,{cache:'force-cache'});
    if(!r.ok)throw Error('Asset unavailable');
    return r.arrayBuffer();
  }
  let bytes;
  try{
    if(!self.DecompressionStream)throw Error('No gzip support');
    const chunks=await Promise.all(Array.from({length:count},(_,i)=>get('vendor/point18/'+key+'.gz.0'+i)));
    const stream=new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes=await checked(await new Response(stream).arrayBuffer());
  }catch{bytes=await checked(await get(url));}
  if(cache)cache.put(url,new Response(bytes)).catch(()=>{});
  return bytes;
}
async function model(name,hash){
  return new Uint8Array(await asset(name.replace('_quantized',''),name==='vision_encoder_quantized'?4:2,repo+name+'.onnx',hash));
}
async function init(){
  const files=[model('vision_encoder_quantized','cce23c7b2e5d4f330932738fb67ba518e04b0d99ccdd1cccd22a7da4e01f2971'),
    model('prompt_encoder_mask_decoder_quantized','cb90b279f549d2cab7fd6e20c38522438c65d84bdcca3d2a764cff7d857fdce2'),
    asset('ort',2,root+'ort-wasm-simd-threaded.wasm','71aef04959c5c1b6de461b6538e2058e306610034a85aad2742d0c7fd4533fe4')];
  files.forEach(f=>f.catch(()=>{}));
  importScripts(root+'ort.wasm.min.js');
  const wasmBinary=await files[2];
  Object.assign(ort.env.wasm,{numThreads:1,wasmPaths:root,wasmBinary});
  postMessage({progress:35});
  const opts={executionProviders:['wasm'],enableCpuMemArena:false};
  const ready=ort.InferenceSession.create(await files[0],opts);
  encoder=await ready;
  decoder=await ort.InferenceSession.create(await files[1],opts);
}
async function encode(rgba,w,h){
  if(features)Object.values(features).forEach(t=>t.dispose());
  const n=1024*1024,p=new Float32Array(3*n);
  for(let c=0;c<3;c++){
    const m=[.485,.456,.406][c],s=[.229,.224,.225][c];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)p[c*n+y*1024+x]=(rgba[4*(y*w+x)+c]/255-m)/s;
  }
  postMessage({progress:52});
  features=await encoder.run({pixel_values:new ort.Tensor('float32',p,[1,3,1024,1024])});
}
// Retain components containing positive clicks. Fill only small enclosed gaps.
function clean(mask,w,h,clicks){
  const seen=new Uint8Array(mask.length),queue=new Int32Array(mask.length);
  for(let i=0;i<mask.length;i++){
    if(seen[i])continue;
    const fg=mask[i]>127;
    let size=1,border=false,keep=false;
    queue[0]=i;seen[i]=1;
    for(let j=0;j<size;j++){
      const k=queue[j],x=k%w,y=Math.floor(k/w);
      if(!x||!y||x===w-1||y===h-1)border=true;
      if(clicks[k]===(fg?1:2))keep=true;
      for(const t of [x?k-1:-1,x<w-1?k+1:-1,k-w,k+w]){
        if(t>=0&&t<mask.length&&!seen[t]&&(mask[t]>127)===fg){queue[size++]=t;seen[t]=1;}
      }
    }
    if(!keep&&(fg||(!border&&size<100)))for(let j=0;j<size;j++)mask[queue[j]]=fg?0:255;
  }
}
let queue=Promise.resolve();
self.onmessage=({data})=>{queue=queue.then(()=>run(data));};
async function run({rgba,w,h,points,warm}){
  try{
    if(!encoder||!decoder)await init();
    if(warm)return;
    if(rgba)await encode(rgba,w,h);
    if(!points)return postMessage({prepared:true});
    postMessage({progress:88});
    const n=points.length;
    const out=await decoder.run({...features,
      input_points:new ort.Tensor('float32',Float32Array.from(points.flatMap(p=>[p.x*w,p.y*h])),[1,1,n,2]),
      input_labels:new ort.Tensor('int64',BigInt64Array.from(points.map(p=>BigInt(p.label))),[1,1,n])});
    const W=Math.round(w/4)||1,H=Math.round(h/4)||1;
    const ids=points.map(p=>Math.min(H-1,Math.floor(p.y*H))*W+Math.min(W-1,Math.floor(p.x*W)));
    const clicks=new Uint8Array(W*H);ids.forEach((i,j)=>clicks[i]=points[j].label?1:2);
    const choices=[];
    for(let j=0;j<3;j++){
      const mask=new Uint8ClampedArray(W*H);
      let score=out.iou_scores.data[j];
      for(let y=0;y<H;y++)for(let x=0;x<W;x++)mask[y*W+x]=128+out.pred_masks.data[j*65536+y*256+x]*110;
      const raw=mask.slice();
      // Suppress isolated predictions before connected-component filtering.
      for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
        const i=y*W+x;if(clicks[i])continue;
        let n=0;
        for(let r=-W;r<=W;r+=W)for(let c=-1;c<=1;c++)if(raw[i+r+c]>127)n++;
        if(n<=2)mask[i]=0;else if(n>=7)mask[i]=255;
      }
      clean(mask,W,H,clicks);
      let area=0;
      for(const v of mask)if(v>127)area++;
      if(area<6)continue;
      ids.forEach((id,k)=>{if((mask[id]>127)!==!!points[k].label)score-=2;});
      choices.push({mask,score:score+Math.min(.18,area/mask.length*1.5),area,raw});
    }
    choices.sort((a,b)=>b.score-a.score);
    Object.values(out).forEach(t=>t.dispose());
    if(!choices.length)return postMessage({empty:true});
    const masks=choices.map(c=>c.mask);
    masks.push(choices[0].raw);
    // Combine the labelled parts when separate visible pieces are split by an occluder.
    if(points.length>1){
      const merged=masks[0].slice();
      ids.forEach((id,k)=>{
        if(!points[k].label||merged[id]>127)return;
        const part=choices.find(c=>c.mask[id]>127&&c.area<merged.length*.55);
        if(!part)return;
        const queue=[id];merged[id]=255;
        for(let r=0;r<queue.length;r++){
          const j=queue[r];
          for(const a of [j-W,j+W,j%W?j-1:-1,j%W<W-1?j+1:-1]){
            if(part.mask[a]>127&&merged[a]<=127){merged[a]=255;queue.push(a);}
          }
        }
      });
      if(merged.some((v,i)=>v!==masks[0][i]))masks.unshift(merged);
    }
    postMessage({masks,W,H,uncertain:ids.some((id,k)=>(masks[0][id]>127)!==!!points[k].label)},masks.map(m=>m.buffer));
  }catch(e){postMessage({error:String(e.message)});}
};
