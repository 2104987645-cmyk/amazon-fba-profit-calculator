(function(){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  let scriptPromise,fontkitPromise,fontBytesPromise;
  function engine(){
    if(window.Tesseract)return Promise.resolve(window.Tesseract);
    if(!scriptPromise)scriptPromise=new Promise((resolve,reject)=>{
      const s=document.createElement('script');s.src=new URL('vendor/ocr/tesseract.min.js',document.baseURI).href;
      s.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(Error('OCR 组件不可用'));
      s.onerror=()=>{s.remove();scriptPromise=null;reject(Error('OCR 组件加载失败'));};document.head.append(s);
    });
    return scriptPromise;
  }
  function enhance(canvas,options){
    if(!options)return;
    const {width:w,height:h}=canvas,ctx=canvas.getContext('2d',{willReadFrequently:true});
    const image=ctx.getImageData(0,0,w,h),d=image.data,contrast=clamp(Number(options.contrast)||0,0,80),sharp=clamp(Number(options.sharp)||0,0,100)/100,denoise=clamp(Number(options.denoise)||0,0,100)/100,gray=!!options.gray;
    const factor=(259*(contrast+255))/(255*(259-contrast)),lum=sharp||denoise?new Uint8Array(w*h):null;
    for(let i=0,j=0;i<d.length;i+=4,j++){
      let r=clamp(factor*(d[i]-128)+128,0,255),g=clamp(factor*(d[i+1]-128)+128,0,255),b=clamp(factor*(d[i+2]-128)+128,0,255);
      const l=.2126*r+.7152*g+.0722*b;if(gray)r=g=b=l;
      d[i]=r;d[i+1]=g;d[i+2]=b;if(lum)lum[j]=l;
    }
    if(lum)for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const j=y*w+x,i=j*4,avg=(lum[j-1]+lum[j+1]+lum[j-w]+lum[j+w])/4;
      const noise=denoise&&Math.max(lum[j-1],lum[j+1],lum[j-w],lum[j+w])-Math.min(lum[j-1],lum[j+1],lum[j-w],lum[j+w])<24&&Math.abs(lum[j]-avg)>24?(avg-lum[j])*denoise:0;
      const delta=noise+sharp*(4*lum[j]-lum[j-1]-lum[j+1]-lum[j-w]-lum[j+w]);
      d[i]=clamp(d[i]+delta,0,255);d[i+1]=clamp(d[i+1]+delta,0,255);d[i+2]=clamp(d[i+2]+delta,0,255);
    }
    ctx.putImageData(image,0,0);
  }
  async function fontAssets(){
    if(!fontkitPromise)fontkitPromise=new Promise((resolve,reject)=>{
      if(window.fontkit){resolve(window.fontkit);return;}
      const s=document.createElement('script');s.src=new URL('vendor/ocr/fontkit.umd.min.js',document.baseURI).href;
      s.onload=()=>window.fontkit?resolve(window.fontkit):reject(Error('字体组件不可用'));
      s.onerror=()=>{s.remove();fontkitPromise=null;reject(Error('字体组件加载失败'));};document.head.append(s);
    });
    if(!fontBytesPromise)fontBytesPromise=fetch(new URL('vendor/ocr/NotoSansSC-Regular.ttf',document.baseURI)).then(r=>{if(!r.ok)throw Error('字体下载失败');return r.arrayBuffer();}).catch(e=>{fontBytesPromise=null;throw e;});
    const [kit,bytes]=await Promise.all([fontkitPromise,fontBytesPromise]);return {kit,bytes};
  }
  let metricsPromise;
  async function textMetrics(){
    if(!metricsPromise)metricsPromise=(async()=>{
      const {kit,bytes}=await fontAssets(),font=kit.create(new Uint8Array(bytes));
      if(typeof FontFace!=='undefined'){
        const face=new FontFace('PdfEditorNoto',bytes);
        await face.load();document.fonts.add(face);
      }
      return {width(text,size){return font.layout(text).glyphs.reduce((sum,g)=>sum+g.advanceWidth,0)/font.unitsPerEm*size;},
        supports(text){return Array.from(text).every(c=>c==='\n'||c==='\r'||font.hasGlyphForCodePoint(c.codePointAt(0)));}};
    })().catch(e=>{metricsPromise=null;throw e;});
    return metricsPromise;
  }
  // Coordinates and sizes are in page points. Use the same font advances for preview and PDF export.
  function fitText({text,size,baseline,source,limitRight=1,limitBottom=1,bold=false},width,height,measure){
    const lines=String(text||'').replace(/\r/g,'').split('\n');
    const available=Math.max(0,(limitRight-source.x)*width-2);
    const availableH=Math.max(0,(limitBottom-source.y)*height-1);
    const widest=Math.max(0,...lines.map(line=>measure(line,size)));
    const extent=Math.max(size,baseline)+(lines.length-1)*size*1.2+size*.25;
    const scale=Math.min(1,widest>0?available/(widest+(bold?size*.025:0)):1,availableH/extent);
    if(!Number.isFinite(scale)||scale<=0||size*scale<1)throw Error('文字区域过小，请缩短内容或扩大框选区域。');
    return {size:size*scale,baseline:baseline*scale,fitScale:scale};
  }
  async function nativeFont(lib,doc){
    const {kit,bytes}=await fontAssets();return embedUnicodeFont(doc,kit,bytes);
  }
  async function embedUnicodeFont(doc,kit,bytes){
    doc.registerFontkit(kit);
    // The bundled fontkit subset encoder drops some CJK glyphs when rendered.
    // Embed the full font once per output document until subsetting is verified.
    const font=await doc.embedFont(bytes,{subset:false});
    return {font,characters:new Set(font.getCharacterSet())};
  }
  function drawNative(lib,page,edits,font,width,height){
    const color=s=>{const n=parseInt((s||'#ffffff').slice(1),16);return lib.rgb((n>>16&255)/255,(n>>8&255)/255,(n&255)/255);};
    for(const e of edits){const r=e.source,x=r.x*width,y=height-(r.y+r.h)*height;
      page.drawRectangle({x,y,width:r.w*width,height:r.h*height,color:color(e.background)});
      if(e.text){
        const options={x:x+(e.insetX||0),y:height-(r.y*height+e.baseline),size:e.size,font,color:color(e.color),lineHeight:e.size*1.2};
        page.drawText(e.text,options);
        if(e.bold)page.drawText(e.text,{...options,x:options.x+e.size*.025});
      }
    }
  }
  async function createRecognizer(language,onProgress){
    const T=await engine(),base=new URL('vendor/ocr/',document.baseURI).href;
    const worker=await T.createWorker(language==='both'?['chi_sim','eng']:language,1,{
      workerPath:base+'worker.min.js',corePath:base+'tesseract-core-lstm.wasm.js',langPath:base.replace(/\/$/,''),
      workerBlobURL:false,cacheMethod:'none',logger:m=>onProgress&&onProgress(m.status,m.progress)
    });
    const sessionId=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
    return {async recognize(canvas){
      const {data}=await worker.recognize(canvas,{}, {blocks:true,text:true});
      const lines=[];
      for(const block of data.blocks||[])for(const para of block.paragraphs||[])for(const line of para.lines||[]){
        const b=line.bbox,text=String(line.text||'').trim();if(!b||!text||b.x1<=b.x0||b.y1<=b.y0)continue;
        lines.push({id:'ocr-'+sessionId+'-'+lines.length,text,confidence:line.confidence,source:{x:clamp(b.x0/canvas.width,0,1),y:clamp(b.y0/canvas.height,0,1),w:clamp((b.x1-b.x0)/canvas.width,0,1),h:clamp((b.y1-b.y0)/canvas.height,0,1)}});
      }
      return lines;
    },close:()=>worker.terminate()};
  }
  function searchLayer(lib,doc,page,lines,width,height,fontInfo){
    if(!lines?.length||!fontInfo)return;
    for(const line of lines){
      const r=line.source,text=String(line.text||'').replace(/[\r\n]+/g,' ');
      if(!r||!text||Array.from(text).some(ch=>!fontInfo.characters.has(ch.codePointAt(0))))continue;
      const size=Math.max(1,r.h*height*.85);
      try{
        page.drawText(text,{x:r.x*width,y:height-(r.y*height+size),size,
          font:fontInfo.font,opacity:0});
      }catch(_){/* Unsupported text must not corrupt the visible page. */}
    }
  }
  window.PdfSmart={enhance,createRecognizer,searchLayer,nativeFont,embedUnicodeFont,drawNative,textMetrics,fitText};
})();
