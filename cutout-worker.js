'use strict';
const dist='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
const url='https://huggingface.co/BritishWerewolf/U-2-Netp/resolve/main/onnx/model.onnx?download=true';
let session;
async function segment(data){
  if(!session){
  const runtime=fetch(dist+'ort-wasm-simd-threaded.wasm',{cache:'force-cache'}).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  importScripts(dist+'ort.wasm.min.js');
  ort.env.wasm.numThreads=1;
  ort.env.wasm.wasmPaths=dist;
  const res=await fetch(url,{cache:'force-cache'});
  if(!res.ok)throw Error('model');
  const bytes=await res.arrayBuffer();
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if(Array.from(hash,v=>v.toString(16).padStart(2,'0')).join('')!=='309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8')throw Error('version');
  postMessage({progress:45});
  const binary=await runtime;
  if(binary)ort.env.wasm.wasmBinary=binary;
  session=await ort.InferenceSession.create(new Uint8Array(bytes),{executionProviders:['wasm']});
  }
  const n=320*320,input=new Float32Array(n*3);
  for(let c=0;c<3;c++){
    const mean=[.485,.456,.406][c],sd=[.229,.224,.225][c];
    for(let i=0;i<n;i++)input[c*n+i]=(data[i*4+c]/255-mean)/sd;
  }
  postMessage({progress:75});
  const outputs=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',input,[1,3,320,320])});
  const scores=outputs[session.outputNames[0]].data.slice();
  for(const tensor of Object.values(outputs))tensor.dispose();
  let min=Infinity,max=-Infinity;
  for(const v of scores){min=Math.min(min,v);max=Math.max(max,v);}
  if(!(max-min>.1))throw Error('empty');
  const mask=new Uint8ClampedArray(n);
  for(let i=0;i<n;i++)mask[i]=255*((scores[i]-min)/(max-min)-.12)/.76;
  return mask;
}
self.onmessage=async({data})=>{
  try{const mask=await segment(data);postMessage({mask},[mask.buffer]);}
  catch(e){postMessage({error:e.message});}
};
