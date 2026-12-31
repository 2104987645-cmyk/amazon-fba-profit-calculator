(function(){
  'use strict';
  function mount(host){
    host.innerHTML=`
    <section class="wm-card wm-repair">
      <h2>扫描图像局部修补</h2>
      <p>上传 PDF 后，用画笔沿水印涂选，或拖动矩形框选。系统根据周围像素补全，适合浅色背景和页边水印。</p>
      <label class="wm-drop"><strong>选择或拖放 PDF</strong><span>最多 40 MB、250 页</span><input type="file" accept=".pdf,application/pdf"></label>
      <p class="wm-r-status" role="status" aria-live="polite">仅处理您有权修改的文件。</p>
      <div class="wm-r-work" hidden>
        <div class="wm-pages"><button class="wm-r-prev">上一页</button><span class="wm-r-page"></span><button class="wm-r-next">下一页</button>
        <label>选区方式 <select class="wm-r-mode"><option value="brush">画笔</option><option value="rect">矩形</option></select></label>
        <label>画笔大小 <input class="wm-r-size" type="range" min="3" max="80" value="18"></label></div>
        <div class="wm-r-stage"><canvas class="wm-r-base"></canvas><canvas class="wm-r-mask"></canvas></div>
        <div class="wm-actions"><button class="wm-r-undo">撤回选区</button><button class="wm-r-clear">清除本页</button><button class="wm-r-apply">生成本页修补预览</button>
        <label><input class="wm-r-original" type="checkbox"> 显示原图</label></div>
        <div class="wm-actions"><button class="wm-r-download" disabled>下载修补后的 PDF</button></div>
      </div>
      <p class="wm-note">修补会覆盖选区内可见内容。覆盖正文、表格或图案时无法还原真实内容。原始图像仍在 PDF 内，不能用于安全脱敏。</p>
    </section>`;
    const q=s=>host.querySelector(s),status=t=>q('.wm-r-status').textContent=t;
    let pdf=null,worker=null,serial=0,requests=new Map(),page=1,count=0,viewport=null,base=null,strokes=new Map(),patches=new Map(),drag=null,busy=false,disposed=false,epoch=0,name='',renderId=0,repairWorker=null;
    function setBusy(v){busy=v;for(const el of host.querySelectorAll('button,select,input'))if(el.type!=='file')el.disabled=v;updateButtons();}
    function updateButtons(){
      if(!q('.wm-r-work'))return;
      q('.wm-r-prev').disabled=busy||page<=1;q('.wm-r-next').disabled=busy||page>=count;
      q('.wm-r-apply').disabled=busy||!(strokes.get(page)||[]).length;
      q('.wm-r-undo').disabled=busy||!(strokes.get(page)||[]).length;
      q('.wm-r-clear').disabled=busy||(!(strokes.get(page)||[]).length&&!patches.has(page));
      q('.wm-r-download').disabled=busy||!patches.size||[...strokes.keys()].some(k=>(strokes.get(k)||[]).length&&!patches.has(k));
    }
    function stop(){
      worker?.terminate();worker=null;repairWorker?.terminate();repairWorker=null;
      for(const r of requests.values())r.reject(Error('操作已取消'));requests.clear();
      if(pdf){pdf.destroy().catch(()=>{});pdf=null;}
      for(const p of patches.values())p.bitmap?.close();patches.clear();strokes.clear();
    }
    function rpc(type,data,transfer=[]){
      if(!worker){
        worker=new Worker('pdf-watermark-worker.js?v=2');
        worker.onmessage=({data:m})=>{const r=requests.get(m.id);if(!r)return;requests.delete(m.id);m.error?r.reject(Error(m.error)):r.resolve(m.result);};
        worker.onerror=()=>{for(const r of requests.values())r.reject(Error('PDF 组件加载失败'));requests.clear();worker?.terminate();worker=null;};
      }
      return new Promise((resolve,reject)=>{const id=++serial;requests.set(id,{resolve,reject});worker.postMessage({id,type,...data},transfer);});
    }
    function drawStroke(ctx,s,w,h,color){
      ctx.fillStyle=ctx.strokeStyle=color;
      if(s.type==='rect'){const a=s.points[0],b=s.points.at(-1);ctx.fillRect(Math.min(a.x,b.x)*w,Math.min(a.y,b.y)*h,Math.abs(a.x-b.x)*w,Math.abs(a.y-b.y)*h);return;}
      ctx.lineWidth=s.size*Math.max(w,h);ctx.lineCap='round';ctx.lineJoin='round';
      const pts=s.points;if(!pts.length)return;
      ctx.beginPath();ctx.arc(pts[0].x*w,pts[0].y*h,ctx.lineWidth/2,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.moveTo(pts[0].x*w,pts[0].y*h);for(const p of pts.slice(1))ctx.lineTo(p.x*w,p.y*h);ctx.stroke();
    }
    function overlay(){
      if(!base)return;
      const canvas=q('.wm-r-mask'),ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
      if(q('.wm-r-original').checked)return;
      if(!patches.has(page))for(const s of [...(strokes.get(page)||[]),...(drag?[drag]:[])])drawStroke(ctx,s,canvas.width,canvas.height,'rgba(32,152,90,.38)');
    }
    function paint(){
      if(!base)return;
      const canvas=q('.wm-r-base'),ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(base,0,0);
      const p=patches.get(page);if(p&&!q('.wm-r-original').checked)ctx.drawImage(p.bitmap,p.x,p.y,p.w,p.h);
      overlay();
    }
    async function render(){
      const token=++renderId;base=null;updateButtons();q('.wm-r-page').textContent=page+' / '+count;
      const p=await pdf.getPage(page);if(disposed||token!==renderId)return;
      const unit=p.getViewport({scale:1}),scale=Math.min(2.5,1600/Math.max(unit.width,unit.height));
      const vp=p.getViewport({scale}),c=document.createElement('canvas');c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);
      await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
      if(disposed||token!==renderId)return;
      viewport=vp;base=c;
      for(const el of [q('.wm-r-base'),q('.wm-r-mask')]){el.width=c.width;el.height=c.height;}
      paint();
    }
    function invalidate(){
      const patch=patches.get(page);patch?.bitmap?.close();patches.delete(page);q('.wm-r-original').checked=false;paint();updateButtons();
    }
    function point(e){const r=q('.wm-r-mask').getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))};}
    const maskCanvas=q('.wm-r-mask');
    maskCanvas.onpointerdown=e=>{if(busy||!base)return;e.preventDefault();q('.wm-r-original').checked=false;invalidate();drag={type:q('.wm-r-mode').value,size:Number(q('.wm-r-size').value)/Math.max(base.width,base.height),points:[point(e)]};maskCanvas.setPointerCapture(e.pointerId);overlay();};
    maskCanvas.onpointermove=e=>{if(!drag)return;const p=point(e);if(drag.type==='rect')drag.points=[drag.points[0],p];else drag.points.push(p);overlay();};
    function finish(){if(!drag)return;const arr=strokes.get(page)||[];arr.push(drag);strokes.set(page,arr);drag=null;overlay();updateButtons();}
    maskCanvas.onpointerup=finish;maskCanvas.onpointercancel=finish;
    function pngBlob(c){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('生成图片失败')),'image/png'));}
    function runRepair(data,mask,w,h){
      return new Promise((resolve,reject)=>{
        repairWorker=new Worker('pdf-repair-worker.js?v=1');
        const done=()=>{repairWorker?.terminate();repairWorker=null;};
        repairWorker.onmessage=({data:m})=>{done();m.error?reject(Error(m.error)):resolve(new Uint8ClampedArray(m.pixels));};
        repairWorker.onerror=()=>{done();reject(Error('图像修补组件加载失败'));};
        repairWorker.postMessage({rgba:data.buffer,mask:mask.buffer,w,h},[data.buffer,mask.buffer]);
      });
    }
    async function apply(){
      if(!base||busy)return;
      const selected=strokes.get(page)||[];if(!selected.length)return;
      setBusy(true);status('正在计算局部修补，请稍等…');
      try{
        const m=document.createElement('canvas');m.width=base.width;m.height=base.height;
        const ctx=m.getContext('2d',{willReadFrequently:true});for(const s of selected)drawStroke(ctx,s,m.width,m.height,'white');
        const alpha=ctx.getImageData(0,0,m.width,m.height).data;
        let x0=m.width,y0=m.height,x1=-1,y1=-1;
        for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++)if(alpha[(y*m.width+x)*4+3]){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
        if(x1<0)throw Error('请先框选水印');
        x0=Math.max(0,x0-16);y0=Math.max(0,y0-16);x1=Math.min(m.width-1,x1+16);y1=Math.min(m.height-1,y1+16);
        const w=x1-x0+1,h=y1-y0+1;if(w*h>1000000)throw Error('选区范围过大，请分次缩小选区');
        const rgba=base.getContext('2d').getImageData(x0,y0,w,h).data,sel=new Uint8Array(w*h);
        for(let y=0;y<h;y++)for(let x=0;x<w;x++)sel[y*w+x]=alpha[((y+y0)*m.width+x+x0)*4+3]?1:0;
        const pixels=await runRepair(rgba,sel,w,h);if(disposed)return;
        const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(pixels,w,h),0,0);
        const blob=await pngBlob(c),png=await blob.arrayBuffer(),bitmap=await createImageBitmap(blob);
        if(disposed){bitmap.close();return;}
        const tl=viewport.convertToPdfPoint(x0,y0),bl=viewport.convertToPdfPoint(x0,y0+h),br=viewport.convertToPdfPoint(x0+w,y0+h);
        const matrix=[br[0]-bl[0],br[1]-bl[1],tl[0]-bl[0],tl[1]-bl[1],bl[0],bl[1]];
        patches.get(page)?.bitmap?.close();patches.set(page,{x:x0,y:y0,w,h,png,bitmap,matrix});
        paint();status('本页预览已生成。勾选“显示原图”可对比。');
      }catch(e){status('修补失败：'+e.message);}finally{if(!disposed)setBusy(false);}
    }
    async function load(file){
      if(!file)return;const token=++epoch;renderId++;stop();base=null;viewport=null;drag=null;page=1;count=0;busy=false;q('.wm-r-work').hidden=true;
      if(file.size>40*1024*1024||(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf')){status('请选择不超过 40 MB 的 PDF。');return;}
      name=file.name.replace(/\.pdf$/i,'');status('正在读取 PDF…');setBusy(true);
      try{
        const bytes=await file.arrayBuffer();if(token!==epoch)return;
        const n=await rpc('open',{bytes:bytes.slice(0)});if(token!==epoch)return;count=n;
        await import('./pdf-compat.mjs');const lib=await import('./vendor/pdfjs/pdf.min.mjs');
        lib.GlobalWorkerOptions.workerSrc=new URL('pdf-editor-worker.mjs?v=1',document.baseURI).href;
        const loaded=await lib.getDocument({data:new Uint8Array(bytes)}).promise;
        if(token!==epoch||disposed){loaded.destroy();return;}pdf=loaded;q('.wm-r-work').hidden=false;q('.wm-r-original').checked=false;
        await render();status('用画笔或矩形选中水印后生成预览。');
      }catch(e){if(token===epoch&&!disposed)status('无法处理：'+e.message);}finally{if(token===epoch&&!disposed)setBusy(false);}
    }
    const input=q('input[type=file]');input.onchange=()=>{load(input.files[0]);input.value='';};
    const drop=q('.wm-drop');drop.ondragover=e=>e.preventDefault();drop.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0]);};
    q('.wm-r-prev').onclick=()=>{if(!busy&&page>1){page--;q('.wm-r-original').checked=false;render().catch(e=>status(e.message));}};
    q('.wm-r-next').onclick=()=>{if(!busy&&page<count){page++;q('.wm-r-original').checked=false;render().catch(e=>status(e.message));}};
    q('.wm-r-undo').onclick=()=>{strokes.get(page)?.pop();invalidate();};
    q('.wm-r-clear').onclick=()=>{strokes.delete(page);invalidate();};
    q('.wm-r-original').onchange=paint;q('.wm-r-apply').onclick=apply;
    q('.wm-r-download').onclick=async()=>{
      if(busy||!patches.size)return;setBusy(true);status('正在导出 PDF…');
      try{
        const list=[...patches].map(([p,v])=>({page:p-1,matrix:v.matrix,png:v.png}));
        const bytes=await rpc('repair',{patches:list});
        const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download=name+'-图像修补.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status('PDF 已生成。');
      }catch(e){status('导出失败：'+e.message);}finally{if(!disposed)setBusy(false);}
    };
    return ()=>{disposed=true;epoch++;renderId++;stop();};
  }
  window.PdfImageRepairUI={mount};
})();
