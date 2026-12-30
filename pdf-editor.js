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
    if (!pdfJsPromise) pdfJsPromise = import('./vendor/pdfjs/pdf.min.mjs').then(lib => {
      lib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.mjs', document.baseURI).href;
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
        ctx.fillStyle=m.color || '#111111'; ctx.font=m.size+'px Arial, "Noto Sans CJK SC", "Microsoft YaHei", sans-serif';
        ctx.textBaseline='top';
        String(m.text).split('\n').forEach((line,i)=>ctx.fillText(line,m.x*width,m.y*height+i*m.size*1.2,Math.max(1,width-m.x*width)));
      } else {
        ctx.fillStyle=m.type==='cover'?'#ffffff':'rgba(255,214,0,0.38)';
        ctx.fillRect(m.x*width,m.y*height,m.w*width,m.h*height);
      }
      ctx.restore();
    }
  }
  function mount(host) {
    host.innerHTML=`<section class="pe-tool">
      <header class="pe-hero"><p>PDF EDITOR</p><h1>PDF 编辑器</h1><span>本地整理页面、添加文字与标注，导出新的 PDF。</span></header>
      <div class="pe-panel pe-upload"><div><h2>导入 PDF</h2><p>支持一次选择多个文件，按导入顺序合并。文件仅在当前浏览器处理。</p></div>
      <label class="pe-primary">＋ 选择 PDF<input type="file" accept="application/pdf,.pdf" multiple hidden></label></div>
      <div class="pe-panel pe-pages"><div class="pe-head"><h2>页面整理</h2><span class="pe-count">尚未导入</span></div>
      <div class="pe-actions"><button data-pe="left">← 前移</button><button data-pe="right">后移 →</button><button data-pe="rotate">↻ 旋转</button><button data-pe="delete">删除页</button><button data-pe="undo">撤回</button><button data-pe="clear">清空</button></div>
      <div class="pe-thumbs"></div></div>
      <div class="pe-panel pe-editor"><div class="pe-head"><h2>页面标注</h2><span class="pe-page-label">请选择页面</span></div>
      <div class="pe-actions"><button data-mode="view" aria-pressed="true">查看</button><button data-mode="text" aria-pressed="false">添加文字</button><button data-mode="highlight" aria-pressed="false">高亮框</button><button data-mode="cover" aria-pressed="false">白色覆盖</button><button data-pe="undo-mark">撤回标注</button></div>
      <div class="pe-settings" hidden><label>文字<textarea class="pe-text" rows="2" placeholder="输入要添加的文字"></textarea></label><label>字号（pt）<input class="pe-size" type="number" min="6" max="72" value="14"></label><label>颜色<input class="pe-color" type="color" value="#111111"></label></div>
      <p class="pe-hint">选择标注工具后，在页面上点击放置文字或拖动绘制方框。白色覆盖仅用于视觉遮挡，原始内容仍可能被提取。</p>
      <div class="pe-stage"><div class="pe-sheet" hidden><canvas class="pe-base"></canvas><canvas class="pe-overlay"></canvas></div><p class="pe-placeholder">导入 PDF 后显示页面预览</p></div></div>
      <div class="pe-panel pe-export"><div><h2>导出 PDF</h2><p>原文件保持不变。导出包含当前页面顺序和标注。</p></div><div class="pe-actions"><button data-pe="export-page">导出当前页</button><button class="pe-primary" data-pe="export">导出全部页面</button></div></div>
      <p class="pe-status" role="status" aria-live="polite"></p>
    </section>`;
    const q=s=>host.querySelector(s), status=t=>q('.pe-status').textContent=t;
    const state={pages:[],sources:[],selected:0,mode:'view',history:[],render:0,thumb:0,busy:false};
    const snapshot=()=>{state.history.push({pages:state.pages.map(p=>({...p,marks:p.marks.map(m=>({...m}))})),selected:state.selected});if(state.history.length>40)state.history.shift();};
    const current=()=>state.pages[state.selected];
    const pageInfo=p=>state.sources[p.source].js.getPage(p.index+1);
    const viewport=(page,p,scale)=>page.getViewport({scale,rotation:angle(page.rotate+p.rotation)});
    let renderTask=null, drag=null;
    function overlay(temp) {
      const canvas=q('.pe-overlay'),ctx=canvas.getContext('2d'),p=current();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      if(!p)return;
      const scale=Number(canvas.dataset.scale)||1;
      ctx.save();ctx.scale(scale,scale);paintMarks(ctx,p.marks,canvas.width/scale,canvas.height/scale);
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
        const vp=viewport(page,p,scale),ctx=base.getContext('2d');
        base.width=over.width=Math.ceil(vp.width);base.height=over.height=Math.ceil(vp.height);
        over.dataset.scale=String(scale);sheet.style.width=vp.width+'px';overlay();
        renderTask=page.render({canvasContext:ctx,viewport:vp});await renderTask.promise;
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
    function refresh(){thumbnails();preview();}
    function mode(m){state.mode=m;drag=null;q('.pe-settings').hidden=m!=='text';q('.pe-overlay').style.cursor=m==='view'?'default':'crosshair';
      host.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));}
    async function addFiles(files){
      if(state.busy)return;state.busy=true;
      let added=0,errors=[];
      try {
        const [lib,writer]=await Promise.all([pdfJs(),pdfLib()]);
        for(const file of files){
          if(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf'){errors.push(file.name+' 不是 PDF');continue;}
          try {
            status('正在读取 '+file.name+'…');const bytes=new Uint8Array(await file.arrayBuffer());
            const doc=await writer.PDFDocument.load(bytes),js=await lib.getDocument({data:bytes.slice()}).promise;
            if(state.pages.length+js.numPages>500)throw Error('当前工作区最多 500 页');
            const source=state.sources.length;state.sources.push({doc,js,name:file.name});
            if(!added)snapshot();
            for(let i=0;i<js.numPages;i++)state.pages.push({source,index:i,rotation:0,marks:[]});
            added++;if(state.pages.length===js.numPages)state.selected=0;
          }catch(e){errors.push(file.name+'：'+(e.message||'无法读取')+'（加密 PDF 请先解密）');}
        }
        refresh();status('已导入 '+added+' 个文件。'+(errors.length?' '+errors.join('；'):''));
      }catch(e){status('组件加载失败：'+e.message);}
      finally{state.busy=false;q('input[type=file]').value='';}
    }
    async function exportPdf(one){
      if(!state.pages.length||state.busy)return;state.busy=true;status('正在生成 PDF…');
      try {
        const lib=await pdfLib(),out=await lib.PDFDocument.create(),pages=one?[current()]:state.pages.slice();
        for(const p of pages){
          const src=state.sources[p.source],copied=(await out.copyPages(src.doc,[p.index]))[0];out.addPage(copied);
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
        link.href=url;link.download=one?'edited-page.pdf':'edited-document.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status('PDF 已生成并开始下载。');
      }catch(e){status('导出失败：'+e.message);}
      finally{state.busy=false;}
    }
    host.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b||state.busy)return;
      if(b.dataset.index!==undefined){state.selected=+b.dataset.index;refresh();return;}
      if(b.dataset.mode){mode(b.dataset.mode);return;}
      const a=b.dataset.pe,p=current(),i=state.selected;if(!a)return;
      if(a==='export'||a==='export-page'){exportPdf(a==='export-page');return;}
      if(a==='undo'){const s=state.history.pop();if(s){state.pages=s.pages;state.selected=s.selected;refresh();status('已撤回。');}return;}
      if(!p)return;
      if(a==='undo-mark'){if(p.marks.length){snapshot();p.marks.pop();overlay();status('已撤回上一条标注。');}return;}
      if(a==='left'||a==='right'){const j=i+(a==='left'?-1:1);if(j<0||j>=state.pages.length)return;snapshot();[state.pages[i],state.pages[j]]=[state.pages[j],state.pages[i]];state.selected=j;}
      if(a==='rotate'){snapshot();p.rotation=angle(p.rotation+90);p.marks=p.marks.map(rotateMark);}
      if(a==='delete'){snapshot();state.pages.splice(i,1);state.selected=Math.max(0,Math.min(i,state.pages.length-1));}
      if(a==='clear'){if(!window.confirm('清空当前工作区？原始文件不会删除。'))return;snapshot();state.pages=[];state.selected=0;}
      refresh();
    });
    q('input[type=file]').addEventListener('change',e=>addFiles(Array.from(e.target.files)));
    const upload=q('.pe-upload');upload.addEventListener('dragover',e=>{e.preventDefault();upload.classList.add('is-drag');});
    upload.addEventListener('dragleave',()=>upload.classList.remove('is-drag'));
    upload.addEventListener('drop',e=>{e.preventDefault();upload.classList.remove('is-drag');addFiles(Array.from(e.dataTransfer.files));});
    const over=q('.pe-overlay');
    const point=e=>{const r=over.getBoundingClientRect();return {x:clamp((e.clientX-r.left)/r.width,0,1),y:clamp((e.clientY-r.top)/r.height,0,1)};};
    over.addEventListener('pointerdown',e=>{
      const p=current();if(!p||state.busy||state.mode==='view')return;
      const at=point(e);
      if(state.mode==='text'){
        const text=q('.pe-text').value.trim(),size=clamp(Number(q('.pe-size').value)||14,6,72);
        if(!text){status('请先输入要添加的文字。');return;}
        snapshot();p.marks.push({type:'text',...at,text,size,color:q('.pe-color').value});overlay();status('文字已放置。');return;
      }
      drag={start:at,type:state.mode};over.setPointerCapture(e.pointerId);
    });
    over.addEventListener('pointermove',e=>{if(drag)overlay({type:drag.type,...rect(drag.start,point(e))});});
    over.addEventListener('pointerup',e=>{if(!drag)return;const m={type:drag.type,...rect(drag.start,point(e))};drag=null;
      if(current()&&m.w>.002&&m.h>.002){snapshot();current().marks.push(m);}overlay();});
    over.addEventListener('pointercancel',()=>{drag=null;overlay();});
    return ()=>{state.render++;state.thumb++;if(renderTask)renderTask.cancel();state.sources.forEach(s=>s.js.destroy().catch(()=>{}));};
  }
  window.PdfEditor={mount};
})();
