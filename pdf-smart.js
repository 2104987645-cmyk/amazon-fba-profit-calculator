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
  async function nativeFont(lib,doc){
    if(!fontkitPromise)fontkitPromise=new Promise((resolve,reject)=>{
      if(window.fontkit){resolve(window.fontkit);return;}
      const s=document.createElement('script');s.src=new URL('vendor/ocr/fontkit.umd.min.js',document.baseURI).href;
      s.onload=()=>window.fontkit?resolve(window.fontkit):reject(Error('字体组件不可用'));
      s.onerror=()=>{s.remove();fontkitPromise=null;reject(Error('字体组件加载失败'));};document.head.append(s);
    });
    if(!fontBytesPromise)fontBytesPromise=fetch(new URL('vendor/ocr/NotoSansSC-Regular.ttf',document.baseURI)).then(r=>{if(!r.ok)throw Error('字体下载失败');return r.arrayBuffer();}).catch(e=>{fontBytesPromise=null;throw e;});
    const [kit,bytes]=await Promise.all([fontkitPromise,fontBytesPromise]);doc.registerFontkit(kit);
    const font=await doc.embedFont(bytes,{subset:true});return {font,characters:new Set(font.getCharacterSet())};
  }
  function drawNative(lib,page,edits,font,width,height){
    const color=s=>{const n=parseInt((s||'#ffffff').slice(1),16);return lib.rgb((n>>16&255)/255,(n>>8&255)/255,(n&255)/255);};
    for(const e of edits){const r=e.source,x=r.x*width,y=height-(r.y+r.h)*height;
      page.drawRectangle({x,y,width:r.w*width,height:r.h*height,color:color(e.background)});
      if(e.text)page.drawText(e.text,{x,y:height-(r.y*height+e.baseline),size:e.size,font,color:color(e.color),lineHeight:e.size*1.2});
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
  function searchLayer(lib,doc,page,lines,width,height){
    if(!lines?.length)return;
    const c=doc.context,chars=new Map(),hex=n=>n.toString(16).padStart(4,'0'),utf16=s=>Array.from({length:s.length},(_,i)=>hex(s.charCodeAt(i))).join('');
    for(const line of lines)for(const ch of String(line.text||''))if(!chars.has(ch)&&chars.size<65534)chars.set(ch,chars.size+1);
    if(!chars.size)return;
    const pairs=Array.from(chars,([ch,id])=>'<'+hex(id)+'> <'+utf16(ch)+'>'),chunks=[];
    for(let i=0;i<pairs.length;i+=100){const group=pairs.slice(i,i+100);chunks.push(group.length+' beginbfchar\n'+group.join('\n')+'\nendbfchar');}
    const cmap='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /OCR-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n'+chunks.join('\n')+'\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
    const descriptor=c.register(c.obj({Type:'FontDescriptor',FontName:'OCRLayer',Flags:4,FontBBox:[0,-200,1000,900],ItalicAngle:0,Ascent:800,Descent:-200,CapHeight:700,StemV:80}));
    const cid=c.register(c.obj({Type:'Font',Subtype:'CIDFontType2',BaseFont:'OCRLayer',CIDSystemInfo:{Registry:lib.PDFString.of('Adobe'),Ordering:lib.PDFString.of('Identity'),Supplement:0},FontDescriptor:descriptor,DW:1000,CIDToGIDMap:'Identity'}));
    const unicode=c.register(c.flateStream(cmap)),font=c.register(c.obj({Type:'Font',Subtype:'Type0',BaseFont:'OCRLayer',Encoding:'Identity-H',DescendantFonts:[cid],ToUnicode:unicode}));
    page.node.normalize();page.node.setFontDictionary(lib.PDFName.of('OCR'),font);
    const ops=[];
    for(const line of lines){const r=line.source,text=String(line.text||'');if(!text||!r)continue;
      const encoded=Array.from(text,ch=>chars.has(ch)?hex(chars.get(ch)):'').join(''),count=Array.from(text).length,size=Math.max(1,r.h*height*.85),x=r.x*width,y=height-(r.y*height+size);
      const stretch=clamp(r.w*width/(count*size)*100,10,1000);
      ops.push('BT /OCR '+size.toFixed(3)+' Tf 3 Tr '+stretch.toFixed(3)+' Tz 1 0 0 1 '+x.toFixed(3)+' '+y.toFixed(3)+' Tm <'+encoded+'> Tj ET');
    }
    if(ops.length)page.node.addContentStream(c.register(c.flateStream(ops.join('\n'))));
  }
  window.PdfSmart={enhance,createRecognizer,searchLayer,nativeFont,drawNative};
})();
