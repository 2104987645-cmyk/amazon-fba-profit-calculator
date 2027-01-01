(function () {
  'use strict';
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const angle = n => ((n % 360) + 360) % 360;
  const rect = (a, b) => ({ x: Math.min(a.x,b.x), y: Math.min(a.y,b.y), w: Math.abs(a.x-b.x), h: Math.abs(a.y-b.y) });
  function rotateMark(m) {
    if (m.type === 'text') return {...m, x: 1-m.y, y: m.x};
    return {...m, x: 1-m.y-m.h, y: m.x, w: m.h, h: m.w};
  }
  let pdfJsPromise, pdfLibPromise;
  function pdfJs() {
    if (!pdfJsPromise) pdfJsPromise = import('./pdf-compat.mjs?v=18').then(()=>import('./vendor/pdfjs/pdf.min.mjs')).then(lib => {
      lib.GlobalWorkerOptions.workerSrc = new URL('pdf-editor-worker.mjs?v=18', document.baseURI).href;
      return lib;
    }).catch(e => {pdfJsPromise=null; throw e;});
    return pdfJsPromise;
  }
  function pdfLib() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    if (!pdfLibPromise) pdfLibPromise = new Promise((resolve,reject) => {
      const script=document.createElement('script'); script.src='label-pdf-lib.js?v=1';
      script.onload=()=>window.PDFLib?resolve(window.PDFLib):reject(Error('PDF 组件不可用'));
      script.onerror=()=>{script.remove();pdfLibPromise=null;reject(Error('PDF 组件加载失败'));};
      document.head.append(script);
    });
    return pdfLibPromise;
  }
  function paintMarks(ctx, marks, width, height) {
    for (const m of marks) {
      ctx.save();
      if (m.type === 'text') {
        ctx.fillStyle=m.color || '#111111'; ctx.font=(m.bold?'bold ':'')+m.size+'px Arial, "Noto Sans CJK SC", "Microsoft YaHei", sans-serif';
        ctx.textBaseline='top';
        String(m.text).split('\n').forEach((line,i)=>ctx.fillText(line,m.x*width,m.y*height+i*m.size*1.2,Math.max(1,width-m.x*width)));
      } else {
        ctx.fillStyle=m.type==='cover'?'#ffffff':'rgba(255,214,0,0.38)';
        ctx.fillRect(m.x*width,m.y*height,m.w*width,m.h*height);
      }
      ctx.restore();
    }
  }
  function loadImage(url) {
    return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('图片读取失败'));image.src=url;});
  }
  async function paintEdits(ctx, edits, width, height, rotation) {
    for(const edit of edits||[]) {
      const turn=angle(rotation-edit.rotation),w=turn%180?height:width,h=turn%180?width:height;
      ctx.save();
      if(turn===90){ctx.translate(width,0);ctx.rotate(Math.PI/2);}
      else if(turn===180){ctx.translate(width,height);ctx.rotate(Math.PI);}
      else if(turn===270){ctx.translate(0,height);ctx.rotate(-Math.PI/2);}
      const r=edit.source;
      ctx.fillStyle=edit.background||'#ffffff';ctx.fillRect(r.x*w,r.y*h,r.w*w,r.h*h);
      if(edit.type==='text'&&edit.text){
        ctx.fillStyle=edit.color||'#111111';ctx.font=edit.size+'px '+(edit.family||'PdfEditorNoto, Arial, sans-serif');ctx.fontKerning='none';ctx.textBaseline='alphabetic';
        String(edit.text).split('\n').forEach((line,i)=>{
          const x=r.x*w+(edit.insetX||0),y=r.y*h+edit.baseline+i*edit.size*1.2;
          ctx.fillText(line,x,y);if(edit.bold)ctx.fillText(line,x+edit.size*.025,y);
        });
      } else if(edit.type==='graphic'&&edit.image){
        const image=await loadImage(edit.image),d=edit.destination;
        ctx.drawImage(image,d.x*w,d.y*h,d.w*w,d.h*h);
      }
      ctx.restore();
    }
  }
  function textBoxes(content, vp, page=null) {
    const boxes=[];
    content.items.forEach((item,id)=>{
      if(!item.str||!item.str.trim()||!item.transform)return;
      const t=item.transform,v=vp.transform,ax=v[0]*t[0]+v[2]*t[1],ay=v[1]*t[0]+v[3]*t[1];
      if(Math.abs(ay)>Math.abs(ax)*.08||ax<=0)return;
      const style=content.styles[item.fontName]||{},size=Math.hypot(v[0]*t[2]+v[2]*t[3],v[1]*t[2]+v[3]*t[3]);
      if(!Number.isFinite(size)||size<1)return;
      const [x,baseline]=vp.convertToViewportPoint(t[4],t[5]);
      const ascent=Number.isFinite(style.ascent)?clamp(style.ascent,.5,1.2):.85;
      const top=baseline-size*ascent,bottom=baseline+size*.22;
      const x1=clamp(x-1,0,vp.width),y1=clamp(top-1,0,vp.height);
      const x2=clamp(x+item.width+1,0,vp.width),y2=clamp(bottom+1,0,vp.height);
      if(x2<=x1||y2<=y1)return;
      let fontName=style.fontFamily||'';
      try{if(page?.commonObjs?.has(item.fontName)){const f=page.commonObjs.get(item.fontName);fontName+=' '+(f.name||'');if(f.bold||f.black)fontName+=' bold';}}catch(_){}
      const bold=/bold|black|demi|semibold/i.test(fontName);
      const family=/mono/i.test(style.fontFamily||'')?'monospace':/serif/i.test(style.fontFamily||'')&&!/sans/i.test(style.fontFamily||'')?'Georgia, serif':'Arial, "Noto Sans CJK SC", sans-serif';
      boxes.push({id,text:item.str,size,originalSize:size,insetX:x-x1,nativeX:x/vp.width,nativeY:baseline/vp.height,nativeRight:(x+item.width)/vp.width,family,bold,baseline:baseline-y1,source:{x:x1/vp.width,y:y1/vp.height,w:(x2-x1)/vp.width,h:(y2-y1)/vp.height}});
    });
    // Group by baseline, then bound each item by the next item and next line.
    const lines=[];
    for(const box of boxes.slice().sort((a,b)=>a.nativeY-b.nativeY||a.nativeX-b.nativeX)){
      let line=lines[lines.length-1];
      if(!line||Math.abs(box.nativeY-line.y)>Math.min(box.size,line.size)*.45/vp.height){
        line={y:box.nativeY,size:box.size,boxes:[]};lines.push(line);
      }
      line.boxes.push(box);
    }
    lines.forEach((line,i)=>{
      const row=line.boxes.sort((a,b)=>a.nativeX-b.nativeX);
      const nextTop=i+1<lines.length?Math.min(...lines[i+1].boxes.map(b=>b.source.y)):1;
      row.forEach((box,j)=>{
        const r=box.source,next=row.slice(j+1).find(b=>b.nativeX>box.nativeX+.5/vp.width);
        box.limitRight=Math.max(r.x,Math.min(1,next?next.nativeX-.5/vp.width:1));
        box.limitBottom=Math.max(r.y,Math.min(1,nextTop-.3/vp.height,r.y+Math.max(r.h*2,r.h)));
        r.w=Math.max(0,Math.min(r.x+r.w,box.limitRight)-r.x);
      });
    });
    return boxes;
  }
  const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
  function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
  async function zip(files){
    const parts=[],central=[];let offset=0,centralSize=0;
    const enc=new TextEncoder();
    for(const f of files){
      const name=enc.encode(f.name),data=new Uint8Array(await f.blob.arrayBuffer()),crc=crc32(data);
      const h=new Uint8Array(30+name.length),v=new DataView(h.buffer);
      v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);
      v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);h.set(name,30);
      const ch=new Uint8Array(46+name.length),cv=new DataView(ch.buffer);
      cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);
      cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);ch.set(name,46);
      parts.push(h,data);central.push(ch);offset+=h.length+data.length;centralSize+=ch.length;
    }
    const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
    return new Blob([...parts,...central,end],{type:'application/zip'});
  }
  function mount(host) {
    host.innerHTML=`<section class="pe-tool">
      <dialog class="pe-import-dialog" aria-labelledby="pe-import-title"><div class="pe-import-heading"><span class="pe-spinner"></span><div><h2 id="pe-import-title">正在导入 PDF</h2><p class="pe-import-detail" aria-live="polite">准备读取文件…</p></div></div><div class="pe-import-percent">0%</div><progress class="pe-import-progress" max="100" value="0"></progress><p>文件在当前浏览器内处理，请保持页面打开。</p><button class="pe-stop-import" type="button" hidden>停止后续识别</button></dialog>
      <div class="pe-processing" role="status" aria-live="polite" hidden><span class="pe-spinner"></span><div><strong>系统正在识别或处理，请稍等</strong><p class="pe-processing-detail"></p></div></div><header class="pe-hero"><p>PDF EDITOR</p><h1>PDF 编辑器</h1><span>本地整理页面，编辑原有文字与图案，添加标注并导出。</span></header>
      <div class="pe-panel pe-upload"><div><h2>导入 PDF</h2><p>支持一次选择多个文件，按导入顺序合并。文件仅在当前浏览器处理。</p></div>
      <label class="pe-primary">＋ 选择 PDF<input type="file" accept="application/pdf,.pdf" multiple hidden></label></div>
      <details class="pe-panel pe-smart" open><summary>清晰度增强与 OCR</summary>
        <p>导入后自动读取 PDF 自带文字。扫描页可自动识别中英文，识别结果请校对。</p><label><input class="pe-auto-ocr" type="checkbox" checked> 导入时自动识别无文字的页面</label>
        <div class="pe-smart-fields"><label>对比度 <input class="pe-contrast" type="range" min="0" max="80" value="25"></label><label>锐化 <input class="pe-sharp" type="range" min="0" max="100" value="35"></label><label>降噪 <input class="pe-denoise" type="range" min="0" max="100" value="30"></label><label><input class="pe-gray" type="checkbox"> 灰度</label><label><input class="pe-all" type="checkbox"> 应用于全部页</label></div>
        <div class="pe-actions"><button data-pe="enhance">应用增强</button><button data-pe="reset-enhance">取消增强</button></div>
        <div class="pe-smart-fields"><label>识别语言 <select class="pe-language"><option value="both">简体中文 + 英文</option><option value="chi_sim">简体中文</option><option value="eng">英文</option></select></label></div>
        <div class="pe-actions"><button class="pe-primary" data-pe="ocr">识别文字</button><button data-pe="cancel-ocr" hidden>停止识别</button><button data-mode="ocr-text" aria-pressed="false">校对 OCR 文字</button><button data-pe="rebuild" aria-pressed="false">重建本页文字</button></div>
        <p>重建会用识别结果替换文字区域，导出为可编辑的 PDF 文字。请先校对，复杂背景可能需要调整。</p>
        <details class="pe-ocr-review" hidden><summary>查看识别结果</summary><div class="pe-ocr-lines"></div></details>
      </details>
      <div class="pe-panel pe-pages"><div class="pe-head"><h2>页面整理</h2><span class="pe-count">尚未导入</span></div>
      <div class="pe-actions"><button data-pe="left">← 前移</button><button data-pe="right">后移 →</button><button data-pe="rotate">↻ 旋转</button><button data-pe="delete">删除页</button><button data-pe="undo">撤回</button><button data-pe="clear">清空</button></div>
      <div class="pe-thumbs"></div></div>
      <div class="pe-panel pe-editor"><div class="pe-head"><h2>页面标注</h2><span class="pe-page-label">请选择页面</span></div>
      <div class="pe-actions"><button data-mode="view" aria-pressed="false">查看</button><button class="pe-primary" data-mode="smart-text" aria-pressed="true">点击编辑文字</button><button data-mode="direct-text" aria-pressed="false">严格编辑原文</button><button data-mode="edit-text" aria-pressed="false">重绘改文字</button><button data-mode="region-text" aria-pressed="false">框选改文字</button><button data-mode="edit-graphic" aria-pressed="false">编辑图案</button><button data-mode="text" aria-pressed="false">添加文字</button><button data-mode="highlight" aria-pressed="false">高亮框</button><button data-mode="cover" aria-pressed="false">白色覆盖</button><button data-pe="undo-mark">撤回标注</button><button data-pe="undo">撤回修改</button></div>
      <div class="pe-settings" hidden><label>文字<textarea class="pe-text" rows="2" placeholder="输入要添加的文字"></textarea></label><label>字号（pt）<input class="pe-size" type="number" min="6" max="72" value="14"></label><label>颜色<input class="pe-color" type="color" value="#111111"></label><label><input class="pe-bold" type="checkbox"> 加粗</label></div>
      <div class="pe-edit-settings" hidden>
        <strong class="pe-edit-title">编辑选中内容</strong>
        <div class="pe-edit-text" hidden><label>替换文字<textarea class="pe-replacement-text" rows="3"></textarea></label><div class="pe-text-style"><label>字号（pt）<input class="pe-edit-size" type="number" min="1" max="300"></label><label>文字颜色<input class="pe-edit-color" type="color" value="#111111"></label><label><input class="pe-edit-bold" type="checkbox"> 加粗</label></div><p class="pe-direct-note" hidden>直接修改原文字对象，沿用原字体、字号和颜色。原字体缺少字符或文字块结构复杂时会提示。</p></div>
        <div class="pe-edit-graphic" hidden><label>替换图片（可选）<input class="pe-replacement-image" type="file" accept="image/png,image/jpeg,image/webp"></label>
        <label>左边位置 %<input class="pe-dx" type="number" min="0" max="100" step=".1"></label><label>上边位置 %<input class="pe-dy" type="number" min="0" max="100" step=".1"></label>
        <label>宽度 %<input class="pe-dw" type="number" min=".1" max="100" step=".1"></label><label>高度 %<input class="pe-dh" type="number" min=".1" max="100" step=".1"></label></div>
        <label class="pe-bg-label">原区域底色<input class="pe-bg" type="color" value="#ffffff"></label><button data-pe="apply-edit" class="pe-primary">应用修改</button><button data-pe="delete-content">删除选中内容</button><button data-pe="cancel-edit">取消选择</button>
      </div>
      <p class="pe-hint">点击页面文字即可修改，移开输入框焦点后自动保存。可定位的原文字对象优先直接修改，其他文字使用区域重绘。扫描件需 OCR，轮廓字可框选。重绘可能使页面图像化，底色可调整。白色覆盖不能安全脱敏。</p>
      <div class="pe-stage"><div class="pe-sheet" hidden><canvas class="pe-base"></canvas><canvas class="pe-overlay"></canvas>
        <div class="pe-inline-style" hidden><label>字号（pt）<input class="pe-inline-size" type="number" min="1" max="300" step="0.1"></label><label><input class="pe-inline-bold" type="checkbox"> 加粗</label><button type="button" class="pe-inline-done">完成</button></div></div><p class="pe-placeholder">导入 PDF 后显示页面预览</p></div></div>
      <div class="pe-panel pe-export"><div><h2>导出 PDF</h2><p>原文件保持不变。导出包含当前页面顺序和标注。</p></div><div class="pe-actions"><button data-pe="export-page">导出当前页</button><button class="pe-primary" data-pe="export">导出全部页面</button></div></div>
      <div class="pe-panel pe-export"><div><h2>PDF 转 Word</h2><p>按当前页序导出可编辑文字，扫描页使用 OCR。图片、印章与复杂表格版式不保留。请校对识别结果。</p></div><div class="pe-actions"><button data-pe="word" class="pe-primary">导出 Word（.docx）</button></div></div>
      <p class="pe-status" role="status" aria-live="polite"></p>
    </section>`;
    const q=s=>host.querySelector(s), status=t=>{
      q('.pe-status').textContent=t;
      const busy=/^正在/.test(t);
      q('.pe-processing').hidden=!busy;
      if(busy)q('.pe-processing-detail').textContent=t;
    };
    const importDialog=q('.pe-import-dialog');
    function importProgress(value,detail){
      const n=Math.max(0,Math.min(100,Math.round(value)));
      q('.pe-import-percent').textContent=n+'%';q('.pe-import-progress').value=n;
      q('.pe-import-detail').textContent=detail;
    }
    q('.pe-stop-import').addEventListener('click',()=>{state.cancelOcr=true; q('.pe-stop-import').disabled=true;q('.pe-import-detail').textContent='当前页完成后停止识别。';});
    importDialog.addEventListener('cancel',e=>e.preventDefault());
    function readFileWithProgress(file,onProgress){
      return new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onprogress=e=>{if(e.lengthComputable)onProgress(e.loaded/e.total);};
        reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error||Error('文件读取失败'));
        reader.onabort=()=>reject(Error('文件读取已取消'));reader.readAsArrayBuffer(file);
      });
    }
    const state={pages:[],sources:[],selected:0,mode:'smart-text',history:[],render:0,thumb:0,busy:false,boxes:[],selection:null};
    const snapshot=()=>{state.history.push({pages:state.pages.map(p=>({...p,marks:p.marks.map(m=>({...m})),edits:(p.edits||[]).slice(),ocr:p.ocr?.slice()})),selected:state.selected});if(state.history.length>40)state.history.shift();};
    const current=()=>state.pages[state.selected];
    const pageInfo=p=>state.sources[p.source].js.getPage(p.index+1);
    const viewport=(page,p,scale)=>page.getViewport({scale,rotation:angle(page.rotate+p.rotation)});
    let renderTask=null, drag=null,manualId=0,inlineCommit=null;
    async function flushInline(){
      if(inlineCommit)return await inlineCommit;
      const field=q('.pe-inline-editor');
      if(!field||!state.selection)return;
      const size=q('.pe-inline-size').value,bold=q('.pe-inline-bold').checked;
      if(field.value===field.dataset.original&&size===field.dataset.originalSize&&bold===(field.dataset.originalBold==='true'))return;
      field.disabled=true;
      inlineCommit=applyContent();
      try{await inlineCommit;}finally{inlineCommit=null;if(field.isConnected)field.disabled=false;}
    }
    function ocrBox(line,height){const size=clamp(line.source.h*height*.85,1,300);return {...line,type:'text',size,baseline:size,family:'Arial, "Noto Sans CJK SC", sans-serif'};}
    function rebuildEdits(p,raw){return (p.ocr||[]).map(line=>{
      const prior=(p.edits||[]).findLast(e=>e.type==='text'&&e.id===line.id&&e.rotation===p.rotation),box=ocrBox(line,raw.height);
      return {...box,rotation:p.rotation,background:prior?.background||'#ffffff',color:prior?.color||'#111111',size:prior?.size||box.size,baseline:prior?.baseline||box.baseline};
    });}
    function review(){
      const lines=current()?.ocr||[],details=q('.pe-ocr-review'),list=q('.pe-ocr-lines');details.hidden=!lines.length;list.replaceChildren();
      lines.forEach((line,i)=>{const b=document.createElement('button');b.type='button';b.dataset.ocrIndex=i;b.textContent=(i+1)+'. '+line.text+(Number.isFinite(line.confidence)?' · '+Math.round(line.confidence)+'%':'');list.append(b);});
    }
    function overlay(temp) {
      const canvas=q('.pe-overlay'),ctx=canvas.getContext('2d'),p=current();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      if(!p)return;
      const scale=Number(canvas.dataset.scale)||1;
      ctx.save();ctx.scale(scale,scale);paintMarks(ctx,p.marks,canvas.width/scale,canvas.height/scale);
      if(['smart-text','edit-text','direct-text','ocr-text'].includes(state.mode)){
        for(const box of state.boxes){const r=box.source;ctx.strokeStyle='#29935f';ctx.lineWidth=1;ctx.strokeRect(r.x*canvas.width/scale,r.y*canvas.height/scale,r.w*canvas.width/scale,r.h*canvas.height/scale);}
      }
      if(state.selection){const r=state.selection.source;ctx.strokeStyle='#157cce';ctx.lineWidth=1.5;ctx.setLineDash([4,3]);ctx.strokeRect(r.x*canvas.width/scale,r.y*canvas.height/scale,r.w*canvas.width/scale,r.h*canvas.height/scale);ctx.setLineDash([]);}
      if(temp)paintMarks(ctx,[temp],canvas.width/scale,canvas.height/scale);ctx.restore();
    }
    async function preview() {
      const token=++state.render,p=current(),sheet=q('.pe-sheet'),base=q('.pe-base'),over=q('.pe-overlay');
      const previous=renderTask;renderTask=null;
      if(previous){previous.cancel();try{await previous.promise;}catch(_){}}
      if(token!==state.render)return;
      sheet.hidden=!p;q('.pe-placeholder').hidden=!!p;
      q('.pe-page-label').textContent=p?'第 '+(state.selected+1)+' / '+state.pages.length+' 页':'请选择页面';
      if(!p)return;
      try {
        const page=await pageInfo(p);if(token!==state.render||!host.isConnected)return;
        const raw=viewport(page,p,1),scale=Math.min(2,Math.max(.3,Math.min(1000,Math.max(300,q('.pe-stage').clientWidth-24))/raw.width));
        state.pageHeight=raw.height;state.pageWidth=raw.width;
        const vp=viewport(page,p,scale);
        base.width=over.width=Math.ceil(vp.width);base.height=over.height=Math.ceil(vp.height);
        const target=document.createElement('canvas');target.width=base.width;target.height=base.height;
        const ctx=target.getContext('2d');
        over.dataset.scale=String(scale);sheet.style.width=vp.width+'px';overlay();
        if(p.edits?.some(e=>e.direct)){const result=await directCanvas(p,scale);ctx.drawImage(result,0,0,target.width,target.height);}else{
        renderTask=page.render({canvasContext:ctx,viewport:vp});await renderTask.promise;
        if(token!==state.render)return;
        if(p.enhance)window.PdfSmart.enhance(target,p.enhance);
        if(p.edits?.length){ctx.save();ctx.scale(scale,scale);try{await paintEdits(ctx,p.edits,raw.width,raw.height,p.rotation);}finally{ctx.restore();}}
        if(p.rebuild&&p.ocr?.length){ctx.save();ctx.scale(scale,scale);try{await paintEdits(ctx,rebuildEdits(p,raw),raw.width,raw.height,p.rotation);}finally{ctx.restore();}}
        }
        if(token!==state.render)return;
        base.getContext('2d').drawImage(target,0,0);
        if(['smart-text','edit-text','direct-text'].includes(state.mode)&&token===state.render){
          const content=p.nativeContent||await page.getTextContent();p.nativeContent=content;if(token!==state.render)return;
          state.boxes=textBoxes(content,raw,page);
          const counts=new Map();for(const item of content.items){if(item.str)counts.set(item.str,(counts.get(item.str)||0)+1);}
          for(const box of state.boxes)box.unique=counts.get(box.text)===1;
          if(state.mode==='smart-text'&&!state.boxes.length&&p.ocr?.length)state.boxes=p.ocr.map(line=>ocrBox(line,raw.height));
          overlay();
          
        }
        if(state.mode==='ocr-text'&&token===state.render){state.boxes=(p.ocr||[]).map(line=>ocrBox(line,raw.height));overlay();}
      } catch(e) {if(e.name!=='RenderingCancelledException'&&token===state.render)status('页面预览失败：'+e.message);}
    }
    async function thumbnails() {
      const token=++state.thumb,box=q('.pe-thumbs');box.replaceChildren();
      q('.pe-count').textContent=state.pages.length?state.pages.length+' 页':'尚未导入';
      state.pages.forEach((p,i)=>{
        const b=document.createElement('button');b.type='button';b.className='pe-thumb'+(i===state.selected?' is-active':'');b.dataset.index=i;
        const c=document.createElement('canvas'),label=document.createElement('span');label.textContent='第 '+(i+1)+' 页';b.append(c,label);box.append(b);
      });
      for(let i=0;i<state.pages.length;i++) {
        if(token!==state.thumb||!host.isConnected)return;
        try {
          const p=state.pages[i],page=await pageInfo(p);if(token!==state.thumb)return;
          const raw=viewport(page,p,1),vp=viewport(page,p,Math.min(110/raw.width,140/raw.height));
          const canvas=box.children[i].querySelector('canvas');canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
          await page.render({canvasContext:canvas.getContext('2d'),viewport:vp}).promise;
        }catch(_){}
      }
    }
    function refresh(){state.boxes=[];clearSelection();review();q('[data-pe="rebuild"]').setAttribute('aria-pressed',String(!!current()?.rebuild));thumbnails();preview();}
    function clearSelection(){state.selection=null;q('.pe-edit-settings').hidden=true;q('.pe-inline-style').hidden=true;q('.pe-inline-editor')?.remove();}
    function mode(m){state.mode=m;drag=null;state.boxes=[];clearSelection();q('.pe-settings').hidden=m!=='text';q('.pe-overlay').style.cursor=m==='view'?'default':'crosshair';
      host.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));preview();}
    function selectContent(selection){
      state.selection=selection;const panel=q('.pe-edit-settings'),text=selection.type==='text';
      panel.hidden=text&&state.mode==='smart-text';q('.pe-edit-text').hidden=!text;q('.pe-edit-graphic').hidden=text;
      q('.pe-bg').value=selection.background||'#ffffff';
      q('.pe-text-style').hidden=!!selection.direct;q('.pe-direct-note').hidden=!selection.direct;q('.pe-bg-label').hidden=!!selection.direct;
      if(text){q('.pe-replacement-text').value=selection.text;q('.pe-edit-size').value=Math.round(selection.size*10)/10;q('.pe-edit-color').value=selection.color||'#111111';q('.pe-edit-bold').checked=!!selection.bold;}
      else {const r=selection.source;for(const [key,value] of Object.entries({dx:r.x,dy:r.y,dw:r.w,dh:r.h}))q('.pe-'+key).value=Number((value*100).toFixed(4));q('.pe-replacement-image').value='';}
      q('.pe-inline-editor')?.remove();
      if(text&&state.mode==='smart-text'){
        const r=selection.source,sheet=q('.pe-sheet'),field=document.createElement('textarea');
        field.className='pe-inline-editor';field.setAttribute('aria-label','在页面上编辑文字');
        field.value=selection.text;field.dataset.original=selection.text;field.spellcheck=false;
        const toolbar=q('.pe-inline-style'),size=q('.pe-inline-size'),bold=q('.pe-inline-bold');
        size.value=String(Math.round(selection.size*10)/10);bold.checked=!!selection.bold;
        field.dataset.originalSize=size.value;field.dataset.originalBold=String(bold.checked);
        toolbar.hidden=false;toolbar.style.left=Math.max(0,Math.min(sheet.clientWidth-toolbar.offsetWidth,r.x*sheet.clientWidth))+'px';
        toolbar.style.top=(r.y*100>7?r.y*100-1:Math.min(92,(r.y+r.h)*100+1))+'%';
        toolbar.classList.toggle('is-above',r.y*100>7);
        const styleField=()=>{
          const n=Number(size.value);q('.pe-edit-size').value=size.value;q('.pe-edit-bold').checked=bold.checked;
          if(n>=1&&n<=300)field.style.fontSize=Math.max(1,n*sheet.clientWidth/(state.pageWidth||sheet.clientWidth))+'px';
          field.style.fontWeight=bold.checked?'bold':'normal';
        };
        size.oninput=styleField;bold.onchange=styleField;
        toolbar.querySelector('button').onclick=()=>flushInline().then(()=>{if(q('.pe-inline-editor')===field&&field.value===field.dataset.original&&size.value===field.dataset.originalSize&&bold.checked===(field.dataset.originalBold==='true')){clearSelection();overlay();}});
        toolbar.onfocusout=()=>queueMicrotask(()=>{if(field.isConnected&&document.activeElement!==field&&!toolbar.contains(document.activeElement))flushInline();});
        styleField();
        field.title='输入后移开焦点自动保存，Ctrl / Cmd + Enter 也可保存';
        const editorWidth=Math.min(sheet.clientWidth,Math.max(220,r.w*sheet.clientWidth));
        Object.assign(field.style,{left:Math.max(0,Math.min(r.x*sheet.clientWidth,sheet.clientWidth-editorWidth))+'px',top:(r.y*100)+'%',width:editorWidth+'px',minHeight:'48px',fontSize:Math.max(10,selection.size*sheet.clientWidth/(state.pageWidth||sheet.clientWidth))+'px'});
        field.addEventListener('input',()=>{q('.pe-replacement-text').value=field.value;});
        field.addEventListener('blur',e=>{
          if(e.relatedTarget?.closest('[data-pe="cancel-edit"],.pe-inline-style'))return;
          if(field.isConnected)flushInline();
        });
        field.addEventListener('keydown',e=>{if(e.key==='Escape'){clearSelection();overlay();}else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();flushInline();}});
        sheet.append(field);field.focus();field.select();
      }
      overlay();
    }
    async function directCanvas(p,scale){
      const lib=await pdfLib(),src=state.sources[p.source],doc=await lib.PDFDocument.create();
      const page=(await doc.copyPages(src.doc,[p.index]))[0];doc.addPage(page);
      window.PdfDirect.apply(lib,doc,page,p.edits.filter(e=>e.direct));
      page.setRotation(lib.degrees(angle(page.getRotation().angle+p.rotation)));
      const bytes=await doc.save(),renderer=await pdfJs(),js=await renderer.getDocument({data:bytes,cMapUrl:'https://cdn.jsdelivr.net/npm/pdfjs-dist@'+renderer.version+'/cmaps/',cMapPacked:true,useWorkerFetch:true}).promise;
      try{const pg=await js.getPage(1),vp=pg.getViewport({scale}),canvas=document.createElement('canvas');
        canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
        await pg.render({canvasContext:canvas.getContext('2d'),viewport:vp}).promise;return canvas;
      }finally{await js.destroy();}
    }
    async function visualPage(p,omitText=false,omitRebuild=false){
      const pg=await pageInfo(p),raw=viewport(pg,p,1),scale=Math.min(2.5,5000/Math.max(raw.width,raw.height)),vp=viewport(pg,p,scale);
      if(p.edits?.some(e=>e.direct))return {canvas:await directCanvas(p,scale),raw};
      const canvas=document.createElement('canvas');canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
      const ctx=canvas.getContext('2d');await pg.render({canvasContext:ctx,viewport:vp}).promise;
      if(p.enhance)window.PdfSmart.enhance(canvas,p.enhance);
      ctx.save();ctx.scale(scale,scale);try{await paintEdits(ctx,omitText?(p.edits||[]).filter(e=>e.type!=='text'):p.edits,raw.width,raw.height,p.rotation);}finally{ctx.restore();}
      if(!omitRebuild&&p.rebuild&&p.ocr?.length){ctx.save();ctx.scale(scale,scale);try{await paintEdits(ctx,rebuildEdits(p,raw),raw.width,raw.height,p.rotation);}finally{ctx.restore();}}
      return {canvas,raw};
    }
    async function applyContent(remove=false){
      const p=current(),s=state.selection;if(!p||!s||state.busy)return;
      status('正在保存修改，请稍等…');
      const hasDirect=p.edits?.some(e=>e.direct);
      const mixed=!!(p.enhance||p.rebuild||p.edits?.some(e=>!e.direct));
      let useDirect=!!s.direct&&!mixed,downgrade=false;
      if(s.direct&&mixed&&state.mode!=='smart-text'){status('请先撤回本页重绘或增强修改，再直接编辑原文。');return;}
      if(!useDirect&&hasDirect){if(state.mode!=='smart-text'){status('本页已有原文修改，请先撤回原文修改再使用重绘。');return;}downgrade=true;}
      const background=q('.pe-bg').value,edit={type:s.type,source:{...s.source},rotation:p.rotation,background};
      let fitted=false;
      if(s.type==='text'){
        const size=Number(q('.pe-edit-size').value);if(!remove&&(!Number.isFinite(size)||size<1||size>300)){status('字号须在 1–300 pt 之间。');return;}
        const bold=q('.pe-edit-bold').checked,changedStyle=Math.abs(size-s.size)>.051||bold!==!!s.bold;
        if(changedStyle&&useDirect){useDirect=false;downgrade=!!hasDirect;}
        Object.assign(edit,{id:s.id,text:remove?'':q('.pe-replacement-text').value,size:remove?s.size:size,bold,
          family:'PdfEditorNoto, Arial, sans-serif',insetX:s.insetX||0,limitRight:s.limitRight??(s.source.x+s.source.w),
          limitBottom:s.limitBottom??(s.source.y+s.source.h),baseline:s.baseline*(remove?s.size:size)/(s.originalSize||s.size),color:q('.pe-edit-color').value});
        if(!remove&&edit.text){
          state.busy=true;
          try{
            const metrics=await window.PdfSmart.textMetrics();
            if(!metrics.supports(edit.text))throw Error('字体缺少部分字符，请修改文字后重试。');
            const layout=window.PdfSmart.fitText(edit,state.pageWidth,state.pageHeight,metrics.width);
            const oldText=s.original||s.text||'';
            // A direct PDF text replacement cannot resize or wrap the original text operator.
            if(useDirect&&(layout.fitScale<.999||edit.text.includes('\n')||metrics.width(edit.text,size)>metrics.width(oldText,size)+.01)){
              if(state.mode==='direct-text')throw Error('替换文字可能超出原边界，请使用点击编辑文字或重绘改文字。');
              useDirect=false;downgrade=!!hasDirect;
            }
            fitted=layout.fitScale<.999;Object.assign(edit,layout);
          }catch(err){status('无法保存文字：'+err.message);return;}finally{state.busy=false;}
        }
      } else {
        const values=['dx','dy','dw','dh'].map(k=>Number(q('.pe-'+k).value)/100);
        if(!remove&&(!values.every(Number.isFinite)||values[0]<0||values[1]<0||values[2]<=0||values[3]<=0||values[0]+values[2]>1.00001||values[1]+values[3]>1.00001)){status('图案位置和大小必须在页面范围内。');return;}
        edit.destination={x:values[0],y:values[1],w:values[2],h:values[3]};
        if(!remove){
          state.busy=true;
          try{
            const file=q('.pe-replacement-image').files[0];
            if(file){if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error('请选择不超过 10 MB 的 PNG、JPEG 或 WebP');
              const url=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});
              const img=await loadImage(url),c=document.createElement('canvas'),scale=Math.min(1,3000/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));c.getContext('2d').drawImage(img,0,0,c.width,c.height);edit.image=c.toDataURL('image/png');
            } else {
              const {canvas}=await visualPage(p),r=s.source,c=document.createElement('canvas');
              const x=Math.round(r.x*canvas.width),y=Math.round(r.y*canvas.height),w=Math.max(1,Math.round(r.w*canvas.width)),h=Math.max(1,Math.round(r.h*canvas.height));
              c.width=w;c.height=h;c.getContext('2d').drawImage(canvas,x,y,w,h,0,0,w,h);edit.image=c.toDataURL('image/png');
            }
          }catch(e){status('图案处理失败：'+(e.message||'无法读取图片'));return;}finally{state.busy=false;}
        }
      }
      if(useDirect&&state.mode==='smart-text'&&/[^\x20-\x7E]/.test((s.original||'')+(edit.text||''))) {
        useDirect=false;downgrade=!!hasDirect;
      }
      if(useDirect){
        edit.direct=true;edit.original=s.original;
        const proposed=[...(p.edits||[]).filter(e=>!(e.type==='text'&&e.id===s.id)),edit];
        state.busy=true;
        try{const lib=await pdfLib(),src=state.sources[p.source];window.PdfDirect.validate(lib,src.doc,src.doc.getPage(p.index),proposed);}
        catch(e){
          if(state.mode==='smart-text'){
            delete edit.direct;delete edit.original;downgrade=!!hasDirect;
            status('原文字对象无法安全替换，将使用区域重绘。请核对底色。');
          }else{status('无法直接编辑：'+e.message);return;}
        }finally{state.busy=false;}
      }
      snapshot();p.edits=p.edits||[];
      if(downgrade)p.edits=p.edits.map(e=>{const copy={...e};delete copy.direct;delete copy.original;return copy;});
      if(s.type==='text')p.edits=p.edits.filter(e=>!(e.type==='text'&&e.id===s.id));
      p.edits.push(edit);
      if(p.ocr){if(typeof s.id==='string'&&s.id.startsWith('ocr-'))p.ocr=p.ocr.map(line=>line.id===s.id?{...line,text:edit.text}:line).filter(line=>line.text.trim());else {p.ocr=null;p.rebuild=false;}}
      clearSelection();review();preview();status(fitted?'修改已应用，字号已自动缩小以避免超出页面或覆盖邻近文字。':'修改已应用。');
    }
    async function runOcr(){
      if(!state.pages.length||state.busy)return;
      state.busy=true;state.cancelOcr=false;q('[data-pe="cancel-ocr"]').hidden=false;
      const pages=q('.pe-all').checked?state.pages.slice():[current()];let session,done=0;
      try{
        status('正在加载本地 OCR 引擎和语言模型…');
        session=await window.PdfSmart.createRecognizer(q('.pe-language').value,(phase,progress)=>{if(phase==='recognizing text')status('正在识别 '+(done+1)+' / '+pages.length+' 页 · '+Math.round((progress||0)*100)+'%');});
        for(const p of pages){
          if(state.cancelOcr)break;
          status('正在准备第 '+(done+1)+' / '+pages.length+' 页…');
          const {canvas}=await visualPage(p),lines=await session.recognize(canvas);
          if(!done)snapshot();p.ocr=lines;p.rebuild=false;done++;
        }
        mode('ocr-text');review();q('[data-pe="rebuild"]').setAttribute('aria-pressed','false');q('.pe-ocr-review').open=true;
        status('已识别 '+done+' 页。点击绿色文字框或识别结果进行校对。');
      }catch(e){status('OCR 失败：'+(e.message||String(e)));}
      finally{if(session)await session.close();state.busy=false;q('[data-pe="cancel-ocr"]').hidden=true;}
    }
    async function addFiles(files){
      if(state.busy)return;state.busy=true;state.cancelOcr=false;
      let added=0,errors=[],newPages=[];
      if(!files.length){state.busy=false;return;}
      q('.pe-stop-import').hidden=true;q('.pe-stop-import').disabled=false;
      importProgress(0,'准备读取文件…');
      if(!importDialog.open)importDialog.showModal();
      try {
        const [lib,writer]=await Promise.all([pdfJs(),pdfLib()]);
        for(const [fileIndex,file] of files.entries()){
          if(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf'){errors.push(file.name+' 不是 PDF');continue;}
          try {
            status('正在读取 '+file.name+'…');
            const bytes=new Uint8Array(await readFileWithProgress(file,f=>importProgress(35*(fileIndex+f*.85)/files.length,'读取 '+file.name+' · '+(fileIndex+1)+' / '+files.length)));
            importProgress(35*(fileIndex+.9)/files.length,'解析 '+file.name+'…');
            const doc=await writer.PDFDocument.load(bytes),js=await lib.getDocument({data:bytes.slice(),cMapUrl:'https://cdn.jsdelivr.net/npm/pdfjs-dist@'+lib.version+'/cmaps/',cMapPacked:true,useWorkerFetch:true}).promise;
            if(state.pages.length+js.numPages>500)throw Error('当前工作区最多 500 页');
            const source=state.sources.length;state.sources.push({doc,js,name:file.name});
            if(!added)snapshot();
            for(let i=0;i<js.numPages;i++){
              const p={source,index:i,rotation:0,marks:[]};state.pages.push(p);newPages.push(p);
            }
            added++;if(state.pages.length===js.numPages)state.selected=0;
            importProgress(35*(fileIndex+1)/files.length,'文件解析完成 '+(fileIndex+1)+' / '+files.length);
          }catch(e){errors.push(file.name+'：'+(e.message||'无法读取')+'（加密 PDF 请先解密）');}
        }
        state.mode='smart-text';
        host.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode==='smart-text')));
        refresh();
        const scanned=[];
        for(let n=0;n<newPages.length;n++){
          if(!host.isConnected||state.cancelOcr)break;
          status('正在识别页面文字与字体 '+(n+1)+' / '+newPages.length);
          importProgress(35+30*n/Math.max(1,newPages.length),'识别页面文字与字体 '+(n+1)+' / '+newPages.length);
          const p=newPages[n],pg=await pageInfo(p);p.nativeContent=await pg.getTextContent();
          if(!p.nativeContent.items.some(i=>i.str&&i.str.trim()))scanned.push(p);
        }
        if(q('.pe-auto-ocr').checked&&scanned.length&&host.isConnected){
          let session,done=0;state.cancelOcr=false;q('[data-pe="cancel-ocr"]').hidden=false;
          q('.pe-stop-import').hidden=false;importProgress(65,'加载 OCR 引擎与语言模型…');
          try{
            status('正在加载 OCR 引擎…');
            session=await window.PdfSmart.createRecognizer(q('.pe-language').value,(phase,progress)=>{
              if(phase==='recognizing text'){
                status('正在识别扫描页 '+(done+1)+' / '+scanned.length+' · '+Math.round((progress||0)*100)+'%');
                importProgress(65+34*(done+(progress||0))/scanned.length,'识别扫描页 '+(done+1)+' / '+scanned.length);
              }
            });
            for(const p of scanned){
              if(state.cancelOcr||!host.isConnected)break;
              const {canvas}=await visualPage(p);p.ocr=await session.recognize(canvas);done++;
              importProgress(65+34*done/scanned.length,'扫描页识别完成 '+done+' / '+scanned.length);
              if(p===current()){review();preview();}
            }
            status('自动识别完成 '+done+' / '+scanned.length+' 页。点击文字即可编辑。');
          }catch(e){status('自动识别失败，可手动重试：'+e.message);}
          finally{if(session)await session.close();q('[data-pe="cancel-ocr"]').hidden=true;}
        }else status('已导入 '+added+' 个文件。点击文字即可编辑。'+(scanned.length?' 部分页面需要 OCR。':''));
        if(errors.length)status(q('.pe-status').textContent+' '+errors.join('；'));
        if(!state.cancelOcr)importProgress(100,'导入与识别处理完成');
        preview();
      }catch(e){status('组件加载失败：'+e.message);}
      finally{state.busy=false;q('input[type=file]').value='';if(importDialog.open)importDialog.close();}
    }
    async function searchableLines(p,raw,omitNative){
      const edits=p.edits||[],eligible=edits.filter(e=>e.type==='text'&&e.rotation===p.rotation);
      const original=p.ocr?.length?p.ocr:textBoxes(await (await pageInfo(p)).getTextContent(),raw);
      const overlaps=(a,b)=>{const w=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),h=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));return w*h>Math.max(.000001,a.w*a.h*.25);};
      const lines=original.flatMap(line=>{
        const edit=eligible.find(e=>e.id===line.id);if(edit)return [{...line,text:edit.text,source:edit.source}];
        if(edits.some(e=>e.rotation===p.rotation&&overlaps(line.source,e.source)))return [];
        return [line];
      });
      for(const edit of eligible)if(!lines.some(l=>l.id===edit.id))lines.push({id:edit.id,text:edit.text,source:edit.source});
      return lines.filter(l=>l.text&&!(omitNative&&eligible.some(e=>e.id===l.id)));
    }
    // Use native Word runs so the downloaded text remains editable without a conversion service.
    const xmlText=value=>String(value).replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    function wordParagraphs(items,raw){
      const rows=[];
      for(const item of items.sort((a,b)=>a.source.y-b.source.y)){
        const r=item.source,cy=r.y+r.h/2;
        let row=rows.at(-1);
        if(!row||Math.abs(row.cy-cy)>.48*Math.max(r.h,row.h)){
          row={cy,h:r.h,items:[]};rows.push(row);
        }
        row.items.push(item);
      }
      return rows.map(row=>{
        let prev;
        const runs=row.items.sort((a,b)=>a.source.x-b.source.x).map(l=>{
          const r=l.source,pt=clamp(l.size||r.h*raw.height*.82,6,72);
          const gap=prev?(r.x-prev.x-prev.w)*raw.width:0;prev=r;
          const sep=gap>pt*1.6?'<w:tab/>':gap>pt*.1?'<w:t xml:space="preserve"> </w:t>':'';
          const color=/^#[0-9a-f]{6}$/i.test(l.color)?'<w:color w:val="'+l.color.slice(1)+'"/>':'';
          const value=xmlText(l.text).split(/\r?\n/).map(v=>'<w:t xml:space="preserve">'+v+'</w:t>').join('<w:br/>');
          return '<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Microsoft YaHei"/>'+(l.bold?'<w:b/>':'')+color+'<w:sz w:val="'+Math.round(pt*2)+'"/></w:rPr>'+sep+value+'</w:r>';
        });
        return '<w:p><w:pPr><w:spacing w:after="0"/></w:pPr>'+runs.join('')+'</w:p>';
      }).join('');
    }
    async function exportWord(){
      if(!state.pages.length||state.busy)return;
      state.busy=true;let session;
      const pages=state.pages.slice(),parts=[],empty=[];
      try{
        for(const [i,p] of pages.entries()){
          status('正在转换 Word · 第 '+(i+1)+' / '+pages.length+' 页');
          const page=await pageInfo(p),raw=viewport(page,p,1);
          let lines=await searchableLines(p,raw,false);
          if(!lines.length&&!p.edits?.length&&!p.ocr?.length){
            status('正在识别第 '+(i+1)+' 页，请稍等…');
            session??=await window.PdfSmart.createRecognizer(q('.pe-language').value,()=>{});
            const {canvas}=await visualPage(p);
            try{lines=await session.recognize(canvas);}finally{canvas.width=canvas.height=1;}
          }
          const covers=p.marks.filter(m=>m.type==='cover');
          lines=lines.filter(({source:r})=>!covers.some(m=>r.x<m.x+m.w&&r.x+r.w>m.x&&r.y<m.y+m.h&&r.y+r.h>m.y));
          for(const l of lines){
            const e=p.edits?.findLast(e=>e.type==='text'&&e.id===l.id&&e.rotation===p.rotation);
            if(e)Object.assign(l,{size:e.size,bold:e.bold,color:e.color});
          }
          for(const [j,m] of p.marks.entries())if(m.type==='text'&&!p.marks.slice(j+1).some(c=>c.type==='cover'&&m.x>=c.x&&m.x<=c.x+c.w&&m.y>=c.y&&m.y<=c.y+c.h)){
            lines.push({...m,source:{x:m.x,y:m.y,w:0,h:m.size/raw.height}});
          }
          if(!lines.length)empty.push(i+1);
          parts.push(wordParagraphs(lines,raw)||'<w:p/>');
        }
        if(empty.length===pages.length)throw Error('没有可转换的文字，请检查 OCR 语言或扫描清晰度。');
        const head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
        const files={
          '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
          '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
          'word/document.xml':'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+parts.join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="720" w:bottom="720" w:left="720" w:right="720" w:header="360" w:footer="360" w:gutter="0"/></w:sectPr></w:body></w:document>'
        };
        const data=await zip(Object.entries(files).map(([name,xml])=>({name,blob:new Blob([head,xml])})));
        const url=URL.createObjectURL(new Blob([data],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}));
        const a=document.createElement('a');a.href=url;a.download='可编辑文档.docx';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
        status('Word 已生成，请校对文字和分页。'+(empty.length?'第 '+empty.join('、')+' 页没有提取到文字。':''));
      }catch(e){status('Word 转换失败：'+e.message);}
      finally{state.busy=false;await session?.close();}
    }
    async function exportPdf(one){
      if(!state.pages.length||state.busy)return;state.busy=true;status('正在生成 PDF…');
      try {
        const lib=await pdfLib(),out=await lib.PDFDocument.create(),pages=one?[current()]:state.pages.slice();
        let fontInfo=null,fontFailed=false,fallback=false;
        for(const p of pages){
          if(!p.edits?.some(e=>e.direct)&&(p.edits?.length||p.enhance||p.ocr?.length)){
            if(p.rebuild&&p.ocr?.length){
              const {canvas,raw}=await visualPage(p,false,true),rebuilt=rebuildEdits(p,raw);let supported=false;
              try{if(!fontInfo&&!fontFailed)fontInfo=await window.PdfSmart.nativeFont(lib,out);
                supported=!!fontInfo&&rebuilt.every(e=>Array.from(e.text).every(ch=>fontInfo.characters.has(ch.codePointAt(0))));
              }catch(_){fontFailed=true;}
              if(supported){
                const png=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('页面转换失败')),'image/png'));
                const image=await out.embedPng(await png.arrayBuffer()),page=out.addPage([raw.width,raw.height]);
                page.drawImage(image,{x:0,y:0,width:raw.width,height:raw.height});window.PdfSmart.drawNative(lib,page,rebuilt,fontInfo.font,raw.width,raw.height);
                if(p.marks.length){
                  const layer=document.createElement('canvas'),scale=Math.min(2.5,4096/Math.max(raw.width,raw.height));
                  layer.width=Math.ceil(raw.width*scale);layer.height=Math.ceil(raw.height*scale);
                  const ctx=layer.getContext('2d');ctx.scale(layer.width/raw.width,layer.height/raw.height);paintMarks(ctx,p.marks,raw.width,raw.height);
                  const blob=await new Promise((resolve,reject)=>layer.toBlob(b=>b?resolve(b):reject(Error('标注转换失败')),'image/png'));
                  page.drawImage(await out.embedPng(await blob.arrayBuffer()),{x:0,y:0,width:raw.width,height:raw.height});
                }
                continue;
              }
              if(rebuilt.some(e=>e.text))throw Error('导出字体未加载或缺少识别文字所需字符，请检查网络或修改不支持的字符后重试。');
              fallback=true;
            }
            const edits=p.edits||[],nativeCandidate=!p.rebuild&&edits.some(e=>e.type==='text')&&edits.every(e=>['text','graphic'].includes(e.type)&&e.rotation===p.rotation);
            let native=nativeCandidate;
            if(native&&edits.some(e=>e.text)){
              try{
                if(!fontInfo&&!fontFailed)fontInfo=await window.PdfSmart.nativeFont(lib,out);
                if(!fontInfo||edits.some(e=>Array.from(e.text||'').some(ch=>ch!=='\n'&&ch!=='\r'&&!fontInfo.characters.has(ch.codePointAt(0)))))native=false;
              }catch(_){fontFailed=true;native=false;}
            }
            if(nativeCandidate&&!native&&edits.some(e=>e.text))throw Error('导出字体未加载或缺少所输入的字符。为避免乱码，已停止导出，请检查网络或修改特殊字符后重试。');
            if(nativeCandidate&&!native)fallback=true;
            if(native){
              const {canvas,raw}=await visualPage(p,true);
              const png=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('页面转换失败')),'image/png'));
              const image=await out.embedPng(await png.arrayBuffer()),page=out.addPage([raw.width,raw.height]);
              page.drawImage(image,{x:0,y:0,width:raw.width,height:raw.height});
              window.PdfSmart.drawNative(lib,page,edits.filter(e=>e.type==='text'),fontInfo?.font,raw.width,raw.height);
              if(fontInfo)window.PdfSmart.searchLayer(lib,out,page,await searchableLines(p,raw,true),raw.width,raw.height,fontInfo);
              if(p.marks.length){
                const layer=document.createElement('canvas'),scale=Math.min(2.5,4096/Math.max(raw.width,raw.height));
                layer.width=Math.ceil(raw.width*scale);layer.height=Math.ceil(raw.height*scale);
                const ctx=layer.getContext('2d');ctx.scale(layer.width/raw.width,layer.height/raw.height);paintMarks(ctx,p.marks,raw.width,raw.height);
                const blob=await new Promise((resolve,reject)=>layer.toBlob(b=>b?resolve(b):reject(Error('标注转换失败')),'image/png'));
                page.drawImage(await out.embedPng(await blob.arrayBuffer()),{x:0,y:0,width:raw.width,height:raw.height});
              }
              continue;
            }
            const {canvas,raw}=await visualPage(p),ctx=canvas.getContext('2d');
            ctx.save();ctx.scale(canvas.width/raw.width,canvas.height/raw.height);paintMarks(ctx,p.marks,raw.width,raw.height);ctx.restore();
            const png=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('页面转换失败')),'image/png'));
            const image=await out.embedPng(await png.arrayBuffer()),page=out.addPage([raw.width,raw.height]);
            page.drawImage(image,{x:0,y:0,width:raw.width,height:raw.height});
            try{
              if(!fontInfo&&!fontFailed)fontInfo=await window.PdfSmart.nativeFont(lib,out);
              if(fontInfo)window.PdfSmart.searchLayer(lib,out,page,await searchableLines(p,raw,false),raw.width,raw.height,fontInfo);
            }catch(_){fontFailed=true;fallback=true;}
            continue;
          }
          const src=state.sources[p.source],copied=(await out.copyPages(src.doc,[p.index]))[0];out.addPage(copied);
          if(p.edits?.some(e=>e.direct))window.PdfDirect.apply(lib,out,copied,p.edits.filter(e=>e.direct));
          const pg=await pageInfo(p),rotation=angle(pg.rotate+p.rotation),vp=viewport(pg,p,1);
          copied.setRotation(lib.degrees(rotation));
          if(p.marks.length){
            const scale=Math.min(2.5,4096/Math.max(vp.width,vp.height)),canvas=document.createElement('canvas');
            canvas.width=Math.ceil(vp.width*scale);canvas.height=Math.ceil(vp.height*scale);
            const ctx=canvas.getContext('2d');ctx.scale(canvas.width/vp.width,canvas.height/vp.height);paintMarks(ctx,p.marks,vp.width,vp.height);
            const png=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('标注转换失败')),'image/png'));
            const image=await out.embedPng(await png.arrayBuffer()),origin=vp.convertToPdfPoint(0,vp.height),right=vp.convertToPdfPoint(vp.width,vp.height);
            const rotationDegrees=Math.atan2(right[1]-origin[1],right[0]-origin[0])*180/Math.PI;
            copied.drawImage(image,{x:origin[0],y:origin[1],width:vp.width,height:vp.height,rotate:lib.degrees(rotationDegrees)});
          }
        }
        const blob=new Blob([await out.save()],{type:'application/pdf'}),url=URL.createObjectURL(blob),link=document.createElement('a');
        link.href=url;link.download=one?'edited-page.pdf':'edited-document.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status(fallback?'PDF 已生成。部分文字因字体不可用或编辑组合复杂而以图像呈现。':'PDF 已生成并开始下载。');
      }catch(e){status('导出失败：'+e.message);}
      finally{state.busy=false;}
    }
    q('.pe-replacement-text').addEventListener('input',e=>{const f=q('.pe-inline-editor');if(f&&f.value!==e.target.value)f.value=e.target.value;});
    host.addEventListener('click',async e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.pe!=='cancel-edit')await flushInline();
      if(b.dataset.pe==='cancel-ocr'){state.cancelOcr=true;status('当前页识别完成后停止。');return;}
      if(state.busy)return;
      if(b.dataset.ocrIndex!==undefined){const line=current()?.ocr?.[+b.dataset.ocrIndex];if(line){mode('ocr-text');selectContent(ocrBox(line,state.pageHeight||100));}return;}
      if(b.dataset.index!==undefined){state.selected=+b.dataset.index;refresh();return;}
      if(b.dataset.mode){mode(b.dataset.mode);return;}
      const a=b.dataset.pe,p=current(),i=state.selected;if(!a)return;
      if(a==='word'){exportWord();return;}
      if(a==='ocr'){runOcr();return;}
      if(a==='apply-edit'||a==='delete-content'){applyContent(a==='delete-content');return;}
      if(a==='cancel-edit'){clearSelection();overlay();return;}
      if(a==='export'||a==='export-page'){exportPdf(a==='export-page');return;}
      if(a==='undo'){const s=state.history.pop();if(s){state.pages=s.pages;state.selected=s.selected;refresh();status('已撤回。');}return;}
      if(!p)return;
      if(a==='enhance'||a==='reset-enhance'){
        if(a==='enhance'&&(q('.pe-all').checked?state.pages:[p]).some(page=>page.edits?.some(e=>e.direct))){status('直接编辑原文的页面不能同时应用清晰度增强，请先撤回原文修改。');return;}
        snapshot();const options=a==='enhance'?{contrast:+q('.pe-contrast').value,sharp:+q('.pe-sharp').value,denoise:+q('.pe-denoise').value,gray:q('.pe-gray').checked}:null;
        for(const page of q('.pe-all').checked?state.pages:[p])page.enhance=options?{...options}:null;
        preview();status(options?'清晰度增强已应用。':'已取消增强。');return;
      }
      if(a==='rebuild'){
        if(p.edits?.some(e=>e.direct)){status('请先撤回原文修改再重建文字。');return;}
        if(!p.ocr?.length){status('请先识别并校对本页文字。');return;}
        snapshot();p.rebuild=!p.rebuild;b.setAttribute('aria-pressed',String(p.rebuild));preview();status(p.rebuild?'已重建本页文字，请检查排版后导出。':'已取消本页文字重建。');return;
      }
      if(a==='undo-mark'){if(p.marks.length){snapshot();p.marks.pop();overlay();status('已撤回上一条标注。');}return;}
      if(a==='left'||a==='right'){const j=i+(a==='left'?-1:1);if(j<0||j>=state.pages.length)return;snapshot();[state.pages[i],state.pages[j]]=[state.pages[j],state.pages[i]];state.selected=j;}
      if(a==='rotate'){snapshot();p.rotation=angle(p.rotation+90);p.marks=p.marks.map(rotateMark);if(p.ocr){p.ocr=null;p.rebuild=false;status('页面已旋转，请重新识别文字。');}}
      if(a==='delete'){snapshot();state.pages.splice(i,1);state.selected=Math.max(0,Math.min(i,state.pages.length-1));}
      if(a==='clear'){if(!window.confirm('清空当前工作区？原始文件不会删除。'))return;snapshot();state.pages=[];state.selected=0;}
      refresh();
    });
    q('.pe-upload input[type=file]').addEventListener('change',e=>addFiles(Array.from(e.target.files)));
    const upload=q('.pe-upload');upload.addEventListener('dragover',e=>{e.preventDefault();upload.classList.add('is-drag');});
    upload.addEventListener('dragleave',()=>upload.classList.remove('is-drag'));
    upload.addEventListener('drop',e=>{e.preventDefault();upload.classList.remove('is-drag');addFiles(Array.from(e.dataTransfer.files));});
    const over=q('.pe-overlay');
    const point=e=>{const r=over.getBoundingClientRect();return {x:clamp((e.clientX-r.left)/r.width,0,1),y:clamp((e.clientY-r.top)/r.height,0,1)};};
    over.addEventListener('pointerdown',async e=>{
      await flushInline();
      const p=current();if(!p||state.busy||state.mode==='view')return;
      const at=point(e);
      if(['smart-text','edit-text','direct-text','ocr-text'].includes(state.mode)){
        const box=state.boxes.filter(b=>at.x>=b.source.x&&at.x<=b.source.x+b.source.w&&at.y>=b.source.y&&at.y<=b.source.y+b.source.h).sort((a,b)=>a.source.w*a.source.h-b.source.w*b.source.h)[0];
        if(!box){clearSelection();overlay();return;}
        if(state.mode==='direct-text'&&!box.unique){status('该文字重复出现，无法安全唯一定位，请使用重绘模式。');return;}
        const previous=(p.edits||[]).findLast(e=>e.type==='text'&&e.id===box.id);
        selectContent({...box,type:'text',direct:state.mode==='direct-text'||(state.mode==='smart-text'&&!!box.unique),original:box.text,text:previous?previous.text:box.text,size:previous?previous.size:box.size,color:previous?.color,background:previous?.background,bold:previous?!!previous.bold:!!box.bold});return;
      }
      if(state.mode==='text'){
        const text=q('.pe-text').value.trim(),size=clamp(Number(q('.pe-size').value)||14,6,72);
        if(!text){status('请先输入要添加的文字。');return;}
        snapshot();p.marks.push({type:'text',...at,text,size,bold:q('.pe-bold').checked,color:q('.pe-color').value});overlay();status('文字已放置。');return;
      }
      clearSelection();drag={start:at,type:state.mode};over.setPointerCapture(e.pointerId);
    });
    over.addEventListener('pointermove',e=>{if(drag)overlay({type:['edit-graphic','region-text'].includes(drag.type)?'highlight':drag.type,...rect(drag.start,point(e))});});
    over.addEventListener('pointerup',e=>{if(!drag)return;const m={type:drag.type,...rect(drag.start,point(e))};drag=null;
      if(current()&&m.w>.002&&m.h>.002){
        const source={x:m.x,y:m.y,w:m.w,h:m.h};
        if(m.type==='edit-graphic'){selectContent({type:'graphic',source});return;}
        if(m.type==='region-text'){const size=clamp(m.h*(state.pageHeight||100)*.8,1,300);selectContent({type:'text',id:'region-'+(++manualId),source,text:'',size,originalSize:size,baseline:size,limitRight:source.x+source.w,limitBottom:source.y+source.h,family:'Arial, sans-serif'});return;}
        snapshot();current().marks.push(m);
      }overlay();});
    over.addEventListener('pointercancel',()=>{drag=null;overlay();});
    const pending=window.PdfWatermarkPending;
    if(pending){delete window.PdfWatermarkPending;queueMicrotask(()=>addFiles([pending]));}
    return ()=>{state.render++;state.thumb++;if(renderTask)renderTask.cancel();state.sources.forEach(s=>s.js.destroy().catch(()=>{}));};
  }
  window.PdfEditor={mount};
})();
