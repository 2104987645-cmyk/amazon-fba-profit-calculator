importScripts('pdf-repair-engine.js');
self.onmessage=({data:m})=>{
  try{
    const result=PdfRepairEngine.repair(new Uint8ClampedArray(m.rgba),new Uint8Array(m.mask),m.w,m.h);
    self.postMessage({pixels:result.buffer},[result.buffer]);
  }catch(e){self.postMessage({error:e.message});}
};
