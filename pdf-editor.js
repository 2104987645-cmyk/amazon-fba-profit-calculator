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
    if (!pdfJsPromise) pdfJsPromise = import('./pdf-compat.mjs').then(()=>import('./vendor/pdfjs/pdf.min.mjs')).then(lib => {
      lib.GlobalWorkerOptions.workerSrc = new URL('pdf-editor-worker.mjs?v=1', document.baseURI).href;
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
        ctx.fillStyle=edit.color||'#111111';ctx.font=edit.size+'px '+(edit.family||'Arial, sans-serif');ctx.textBaseline='alphabetic';
        String(edit.text).split('\n').forEach((line,i)=>ctx.fillText(line,r.x*w,r.y*h+edit.baseline+i*edit.size*1.2));
      } else if(edit.type==='graphic'&&edit.image){
        const image=await loadImage(edit.image),d=edit.destination;
        ctx.drawImage(image,d.x*w,d.y*h,d.w*w,d.h*h);
      }
      ctx.restore();
    }
  }
  function textBoxes(content, vp) {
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
      const family=/mono/i.test(style.fontFamily||'')?'monospace':/serif/i.test(style.fontFamily||'')&&!/sans/i.test(style.fontFamily||'')?'Georgia, serif':'Arial, "Noto Sans CJK SC", sans-serif';
      boxes.push({id,text:item.str,size,family,baseline:baseline-y1,source:{x:x1/vp.width,y:y1/vp.height,w:(x2-x1)/vp.width,h:(y2-y1)/vp.height}});
    });
    return boxes;
  }
  function mount(host) {
    host.innerHTML=`<section class="pe-tool">
      <header class="pe-hero"><p>PDF EDITOR</p><h1>PDF 编辑器</h1><span>本地整理页面，编辑原有文字与图案，添加标注并导出。</span></header>
      <div class="pe-panel pe-upload"><div><h2>导入 PDF</h2><p>支持一次选择多个文件，按导入顺序合并。文件仅在当前浏览器处理。</p></div>
      <label class="pe-primary">＋ 选择 PDF<input type="file" accept="application/pdf,.pdf" multiple hidden></label></div>
      <div class="pe-panel pe-pages"><div class="pe-head"><h2>页面整理</h2><span class="pe-count">尚未导入</span></div>
      <div class="pe-actions"><button data-pe="left">← 前移</button><button data-pe="right">后移 →</button><button data-pe="rotate">↻ 旋转</button><button data-pe="delete">删除页</button><button data-pe="undo">撤回</button><button data-pe="clear">清空</button></div>
      <div class="pe-thumbs"></div></div>
      <div class="pe-panel pe-editor"><div class="pe-head"><h2>页面标注</h2><span class="pe-page-label">请选择页面</span></div>
      <div class="pe-actions"><button data-mode="view" aria-pressed="true">查看</button><button data-mode="edit-text" aria-pressed="false">点击改文字</button><button data-mode="region-text" aria-pressed="false">框选改文字</button><button data-mode="edit-graphic" aria-pressed="false">编辑图案</button><button data-mode="text" aria-pressed="false">添加文字</button><button data-mode="highlight" aria-pressed="false">高亮框</button><button data-mode="cover" aria-pressed="false">白色覆盖</button><button data-pe="undo-mark">撤回标注</button><button data-pe="undo">撤回修改</button></div>
      <div class="pe-settings" hidden><label>文字<textarea class="pe-text" rows="2" placeholder="输入要添加的文字"></textarea></label><label>字号（pt）<input class="pe-size" type="number" min="6" max="72" value="14"></label><label>颜色<input class="pe-color" type="color" value="#111111"></label></div>
      <div class="pe-edit-settings" hidden>
        <strong class="pe-edit-title">编辑选中内容</strong>
        <div class="pe-edit-text" hidden><label>替换文字<textarea class="pe-replacement-text" rows="3"></textarea></label><label>字号（pt）<input class="pe-edit-size" type="number" min="1" max="300"></label><label>文字颜色<input class="pe-edit-color" type="color" value="#111111"></label></div>
        <div class="pe-edit-graphic" hidden><label>替换图片（可选）<input class="pe-replacement-image" type="file" accept="image/png,image/jpeg,image/webp"></label>
        <label>左边位置 %<input class="pe-dx" type="number" min="0" max="100" step=".1"></label><label>上边位置 %<input class="pe-dy" type="number" min="0" max="100" step=".1"></label>
        <label>宽度 %<input class="pe-dw" type="number" min=".1" max="100" step=".1"></label><label>高度 %<input class="pe-dh" type="number" min=".1" max="100" step=".1"></label></div>
        <label>原区域底色<input class="pe-bg" type="color" value="#ffffff"></label><button data-pe="apply-edit" class="pe-primary">应用修改</button><button data-pe="delete-content">删除选中内容</button><button data-pe="cancel-edit">取消选择</button>
      </div>
      <p class="pe-hint">点击改文字可选择识别到的文字。扫描件、轮廓字或无法点击时，使用「框选改文字」拖出原文字区域。编辑图案可框选后调整位置、大小或替换。原区域使用所选底色填充。修改页导出为图像，文字无法搜索或复制。白色覆盖不能安全脱敏。</p>
      <div class="pe-stage"><div class="pe-sheet" hidden><canvas class="pe-base"></canvas><canvas class="pe-overlay"></canvas></div><p class="pe-placeholder">导入 PDF 后显示页面预览</p></div></div>
      <div class="pe-panel pe-export"><div><h2>导出 PDF</h2><p>原文件保持不变。导出包含当前页面顺序和标注。</p></div><div class="pe-actions"><button data-pe="export-page">导出当前页</button><button class="pe-primary" data-pe="export">导出全部页面</button></div></div>
      <p class="pe-status" role="status" aria-live="polite"></p>
    </section>`;
    const q=s=>host.querySelector(s), status=t=>q('.pe-status').textContent=t;
    const state={pages:[],sources:[],selected:0,mode:'view',history:[],render:0,thumb:0,busy:false,boxes:[],selection:null};
    const snapshot=()=>{state.history.push({pages:state.pages.map(p=>({...p,marks:p.marks.map(m=>({...m})),edits:(p.edits||[]).slice()})),selected:state.selected});if(state.history.length>40)state.history.shift();};
    const current=()=>state.pages[state.selected];
    const pageInfo=p=>state.sources[p.source].js.getPage(p.index+1);
    const viewport=(page,p,scale)=>page.getViewport({scale,rotation:angle(page.rotate+p.rotation)});
    let renderTask=null, drag=null,manualId=0;
    function overlay(temp) {
      const canvas=q('.pe-overlay'),ctx=canvas.getContext('2d'),p=current();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      if(!p)return;
      const scale=Number(canvas.dataset.scale)||1;
      ctx.save();ctx.scale(scale,scale);paintMarks(ctx,p.marks,canvas.width/scale,canvas.height/scale);
      if(state.mode==='edit-text'){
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
        state.pageHeight=raw.height;
        const vp=viewport(page,p,scale);
        base.width=over.width=Math.ceil(vp.width);base.height=over.height=Math.ceil(vp.height);
        const target=document.createElement('canvas');target.width=base.width;target.height=base.height;
        const ctx=target.getContext('2d');
        over.dataset.scale=String(scale);sheet.style.width=vp.width+'px';overlay();
        renderTask=page.render({canvasContext:ctx,viewport:vp});await renderTask.promise;
        if(token!==state.render)return;
        if(p.edits?.length){ctx.save();ctx.scale(scale,scale);try{await paintEdits(ctx,p.edits,raw.width,raw.height,p.rotation);}finally{ctx.restore();}}
        if(token!==state.render)return;
        base.getContext('2d').drawImage(target,0,0);
        if(state.mode==='edit-text'&&token===state.render){
          const content=await page.getTextContent();if(token!==state.render)return;
          state.boxes=textBoxes(content,raw);overlay();
          if(!state.boxes.length)status('未识别到可点击文字，请使用「框选改文字」。');
        }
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
    function refresh(){state.boxes=[];clearSelection();thumbnails();preview();}
    function clearSelection(){state.selection=null;q('.pe-edit-settings').hidden=true;}
    function mode(m){state.mode=m;drag=null;state.boxes=[];clearSelection();q('.pe-settings').hidden=m!=='text';q('.pe-overlay').style.cursor=m==='view'?'default':'crosshair';
      host.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));preview();}
    function selectContent(selection){
      state.selection=selection;const panel=q('.pe-edit-settings'),text=selection.type==='text';
      panel.hidden=false;q('.pe-edit-text').hidden=!text;q('.pe-edit-graphic').hidden=text;
      q('.pe-bg').value=selection.background||'#ffffff';
      if(text){q('.pe-replacement-text').value=selection.text;q('.pe-edit-size').value=Math.round(selection.size*10)/10;q('.pe-edit-color').value=selection.color||'#111111';}
      else {const r=selection.source;for(const [key,value] of Object.entries({dx:r.x,dy:r.y,dw:r.w,dh:r.h}))q('.pe-'+key).value=Number((value*100).toFixed(4));q('.pe-replacement-image').value='';}
      overlay();
    }
    async function visualPage(p){
      const pg=await pageInfo(p),raw=viewport(pg,p,1),scale=Math.min(2.5,5000/Math.max(raw.width,raw.height)),vp=viewport(pg,p,scale);
      const canvas=document.createElement('canvas');canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
      const ctx=canvas.getContext('2d');await pg.render({canvasContext:ctx,viewport:vp}).promise;
      ctx.save();ctx.scale(scale,scale);try{await paintEdits(ctx,p.edits,raw.width,raw.height,p.rotation);}finally{ctx.restore();}
      return {canvas,raw};
    }
    async function applyContent(remove=false){
      const p=current(),s=state.selection;if(!p||!s||state.busy)return;
      const background=q('.pe-bg').value,edit={type:s.type,source:{...s.source},rotation:p.rotation,background};
      if(s.type==='text'){
        const size=Number(q('.pe-edit-size').value);if(!remove&&(!Number.isFinite(size)||size<1||size>300)){status('字号须在 1–300 pt 之间。');return;}
        Object.assign(edit,{id:s.id,text:remove?'':q('.pe-replacement-text').value,size:remove?s.size:size,family:s.family,baseline:s.baseline,color:q('.pe-edit-color').value});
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
      snapshot();p.edits=p.edits||[];
      if(s.type==='text')p.edits=p.edits.filter(e=>!(e.type==='text'&&e.id===s.id));
      p.edits.push(edit);clearSelection();preview();status('修改已应用。');
    }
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
          if(p.edits?.length){
            const {canvas,raw}=await visualPage(p),ctx=canvas.getContext('2d');
            ctx.save();ctx.scale(canvas.width/raw.width,canvas.height/raw.height);paintMarks(ctx,p.marks,raw.width,raw.height);ctx.restore();
            const png=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('页面转换失败')),'image/png'));
            const image=await out.embedPng(await png.arrayBuffer()),page=out.addPage([raw.width,raw.height]);
            page.drawImage(image,{x:0,y:0,width:raw.width,height:raw.height});continue;
          }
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
      if(a==='apply-edit'||a==='delete-content'){applyContent(a==='delete-content');return;}
      if(a==='cancel-edit'){clearSelection();overlay();return;}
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
    q('.pe-upload input[type=file]').addEventListener('change',e=>addFiles(Array.from(e.target.files)));
    const upload=q('.pe-upload');upload.addEventListener('dragover',e=>{e.preventDefault();upload.classList.add('is-drag');});
    upload.addEventListener('dragleave',()=>upload.classList.remove('is-drag'));
    upload.addEventListener('drop',e=>{e.preventDefault();upload.classList.remove('is-drag');addFiles(Array.from(e.dataTransfer.files));});
    const over=q('.pe-overlay');
    const point=e=>{const r=over.getBoundingClientRect();return {x:clamp((e.clientX-r.left)/r.width,0,1),y:clamp((e.clientY-r.top)/r.height,0,1)};};
    over.addEventListener('pointerdown',e=>{
      const p=current();if(!p||state.busy||state.mode==='view')return;
      const at=point(e);
      if(state.mode==='edit-text'){
        const box=state.boxes.filter(b=>at.x>=b.source.x&&at.x<=b.source.x+b.source.w&&at.y>=b.source.y&&at.y<=b.source.y+b.source.h).sort((a,b)=>a.source.w*a.source.h-b.source.w*b.source.h)[0];
        if(!box){clearSelection();overlay();return;}
        const previous=(p.edits||[]).findLast(e=>e.type==='text'&&e.id===box.id);
        selectContent({...box,type:'text',text:previous?previous.text:box.text,size:previous?previous.size:box.size,color:previous?.color,background:previous?.background});return;
      }
      if(state.mode==='text'){
        const text=q('.pe-text').value.trim(),size=clamp(Number(q('.pe-size').value)||14,6,72);
        if(!text){status('请先输入要添加的文字。');return;}
        snapshot();p.marks.push({type:'text',...at,text,size,color:q('.pe-color').value});overlay();status('文字已放置。');return;
      }
      clearSelection();drag={start:at,type:state.mode};over.setPointerCapture(e.pointerId);
    });
    over.addEventListener('pointermove',e=>{if(drag)overlay({type:['edit-graphic','region-text'].includes(drag.type)?'highlight':drag.type,...rect(drag.start,point(e))});});
    over.addEventListener('pointerup',e=>{if(!drag)return;const m={type:drag.type,...rect(drag.start,point(e))};drag=null;
      if(current()&&m.w>.002&&m.h>.002){
        const source={x:m.x,y:m.y,w:m.w,h:m.h};
        if(m.type==='edit-graphic'){selectContent({type:'graphic',source});return;}
        if(m.type==='region-text'){const size=clamp(m.h*(state.pageHeight||100)*.8,1,300);selectContent({type:'text',id:'region-'+(++manualId),source,text:'',size,baseline:size,family:'Arial, sans-serif'});return;}
        snapshot();current().marks.push(m);
      }overlay();});
    over.addEventListener('pointercancel',()=>{drag=null;overlay();});
    return ()=>{state.render++;state.thumb++;if(renderTask)renderTask.cancel();state.sources.forEach(s=>s.js.destroy().catch(()=>{}));};
  }
  window.PdfEditor={mount};
})();
