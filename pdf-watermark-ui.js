(function(){
  'use strict';
  function mount(host){
    host.classList.add('wm-tool');
    host.innerHTML=`
      <header class="wm-hero"><div><small>PDF WATERMARK TOOL</small><h1>PDF 去水印工具</h1><p>识别水印对象，或框选扫描图像局部修补。</p></div><span>本地处理 · 文件不上传</span></header>
      <div class="wm-modes"><button type="button" class="wm-mode-structure" aria-pressed="true">PDF 对象去水印</button><button type="button" class="wm-mode-repair" aria-pressed="false">扫描图像修补</button></div>
      <div class="wm-structure">
      <section class="wm-card"><h2>01　导入 PDF</h2><label class="wm-drop"><strong>选择 PDF 或拖放到这里</strong><span>最多 40 MB、250 页</span><input type="file" accept=".pdf,application/pdf"></label><p class="wm-status" role="status" aria-live="polite">仅处理您有权编辑的文件。</p></section>
      <section class="wm-card wm-results" hidden><h2>02　选择要移除的对象</h2><p>跨页重复的文字或图像也可能是页眉、标志。请核对后勾选。</p><div class="wm-warnings"></div><div class="wm-list"></div></section>
      <section class="wm-card wm-preview" hidden><h2>03　预览与导出</h2><div class="wm-pages"><button type="button" class="wm-prev">上一页</button><span class="wm-page"></span><button type="button" class="wm-next">下一页</button></div>
      <div class="wm-compare"><figure><figcaption>原文件</figcaption><div class="wm-canvas-a"></div></figure><figure><figcaption>处理后</figcaption><div class="wm-canvas-b"></div></figure></div>
      <div class="wm-actions"><button type="button" class="wm-download" disabled>下载处理后的 PDF</button><button type="button" class="wm-editor" disabled>在 PDF 编辑器中打开</button></div></section>
      <p class="wm-note">扫描图片中已合并的水印、复杂表单内部水印可能无法单独移除。本工具不提供安全脱敏保证，请勿用它删除敏感信息。<button type="button" class="legal-inline" data-legal="terms">使用条款</button></p></div>
      <div class="wm-repair-panel" hidden></div>
      <section class="wm-card wm-external"><h2>祈灵工具箱 · 外部工具入口</h2><p>在新标签页打开第三方网站。文件不会由本站转交，请在目标页面自行选择文件。</p><div class="wm-links"></div><details><summary>更多工具分类</summary><div class="wm-categories"></div></details></section>`;
    const q=s=>host.querySelector(s),status=t=>q('.wm-status').textContent=t;
    const related=[['PDF 去水印','/zh/pdf/remove-watermark'],['PDF 加水印','/zh/pdf/watermark'],['查找替换','/zh/pdf/find-replace'],['无损优化','/zh/pdf/optimize'],['PDF 修复','/zh/pdf/repair'],['字体查看','/zh/pdf/fonts'],['转 SVG','/zh/pdf/to-svg'],['PDF 合并','/zh/pdf/merge'],['PDF 拆分','/zh/pdf/split'],['PDF 旋转','/zh/pdf/rotate'],['全部 PDF 工具','/zh/pdf'],['PDF 编辑器','https://pdf.qilingtools.com/']];
    const categories=[['全部工具','/zh/tools'],['图片','/zh/image'],['办公','/zh/office'],['音频','/zh/audio'],['视频','/zh/video'],['开发','/zh/dev']];
    function links(target,items){for(const [title,path] of items){const a=document.createElement('a');a.textContent=title+' ↗';a.href=path.startsWith('https:')?path:'https://qilingtools.com'+path;a.target='_blank';a.rel='noopener noreferrer';target.append(a);}}
    links(q('.wm-links'),related);links(q('.wm-categories'),categories);
    let disposeRepair=null;
    function mode(repair){
      q('.wm-structure').hidden=repair;q('.wm-repair-panel').hidden=!repair;
      q('.wm-mode-structure').setAttribute('aria-pressed',String(!repair));q('.wm-mode-repair').setAttribute('aria-pressed',String(repair));
      if(repair&&!disposeRepair)disposeRepair=window.PdfImageRepairUI.mount(q('.wm-repair-panel'));
    }
    q('.wm-mode-structure').onclick=()=>mode(false);q('.wm-mode-repair').onclick=()=>mode(true);

    let worker,serial=0,pending=new Map(),generation=0,version=0,disposed=false,source=null,output=null,filename='',count=0,page=1,originalPdf=null,editedPdf=null,timer;
    function makeWorker(){
      if(worker)return;
      worker=new Worker('pdf-watermark-worker.js?v=1');
      worker.onmessage=({data:m})=>{const p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(m.error)):p.resolve(m.result);};
      worker.onerror=()=>{for(const p of pending.values())p.reject(Error('本地 PDF 处理组件加载失败，请刷新重试。'));pending.clear();worker?.terminate();worker=null;};
    }
    function call(type,data={},transfer=[]){makeWorker();return new Promise((resolve,reject)=>{const id=++serial;pending.set(id,{resolve,reject});worker.postMessage({id,type,...data},transfer);});}
    function stopWorker(){worker?.terminate();worker=null;for(const p of pending.values())p.reject(Error('操作已取消'));pending.clear();}
    function destroyPdf(pdf){if(pdf)pdf.destroy().catch(()=>{});}
    async function pdfjs(){
      await import('./pdf-compat.mjs');
      const lib=await import('./vendor/pdfjs/pdf.min.mjs');
      lib.GlobalWorkerOptions.workerSrc=new URL('pdf-editor-worker.mjs?v=1',document.baseURI).href;
      return lib;
    }
    async function render(){
      const token=++render.seq,pg=page;
      q('.wm-page').textContent=pg+' / '+count;
      q('.wm-prev').disabled=pg<=1;q('.wm-next').disabled=pg>=count;
      async function draw(pdf,where){
        if(!pdf)return;
        const p=await pdf.getPage(pg);
        if(disposed||token!==render.seq)return;
        const base=p.getViewport({scale:1}),width=Math.min(700,Math.max(220,q(where).clientWidth||480));
        const viewport=p.getViewport({scale:Math.min(2,width/base.width)*Math.min(2,window.devicePixelRatio||1)});
        const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
        await p.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
        if(!disposed&&token===render.seq)q(where).replaceChildren(canvas);
      }
      try{await Promise.all([draw(originalPdf,'.wm-canvas-a'),draw(editedPdf,'.wm-canvas-b')]);}
      catch(e){if(!disposed&&token===render.seq)status('预览失败，仍可检查文件或重新导入。');}
    }
    render.seq=0;
    function buttons(enabled){q('.wm-download').disabled=!enabled;q('.wm-editor').disabled=!enabled;}
    function selections(){return [...q('.wm-list').querySelectorAll('input:checked')].map(x=>x.value);}
    async function rebuild(){
      const v=++version,g=generation,selected=selections();output=null;buttons(false);
      status('正在生成对比预览…');
      try{
        const buffer=selected.length?await call('build',{selected}):source.slice(0);
        if(disposed||g!==generation||v!==version)return;
        const lib=await pdfjs();
        const pdf=await lib.getDocument({data:new Uint8Array(buffer.slice(0))}).promise;
        if(disposed||g!==generation||v!==version){destroyPdf(pdf);return;}
        destroyPdf(editedPdf);editedPdf=pdf;output=buffer;buttons(selected.length>0);
        status(selected.length?'预览已更新，请核对后下载。':'未选择移除对象，当前显示原文件。');
        render();
      }catch(e){if(!disposed&&g===generation&&v===version)status('处理失败：'+e.message);}
    }
    function list(items){
      const box=q('.wm-list');box.replaceChildren();
      if(!items.length){box.textContent='未发现可安全列出的水印对象。水印可能已合并进图片或复杂表单。';return;}
      for(const item of items){
        const label=document.createElement('label'),input=document.createElement('input'),body=document.createElement('span'),title=document.createElement('strong'),detail=document.createElement('small');
        input.type='checkbox';input.value=item.id;input.checked=item.explicit;
        title.textContent=item.kind+' · '+item.title.slice(0,90);
        detail.textContent=item.reason+' · 第 '+item.pages.slice(0,12).map(n=>n+1).join('、')+(item.pages.length>12?' 等':'')+' 页';
        body.append(title,detail);label.append(input,body);box.append(label);
      }
    }
    async function load(file){
      if(!file)return;
      const g=++generation;version++;render.seq++;clearTimeout(timer);stopWorker();destroyPdf(originalPdf);destroyPdf(editedPdf);
      originalPdf=editedPdf=source=output=null;buttons(false);q('.wm-results').hidden=true;q('.wm-preview').hidden=true;
      q('.wm-canvas-a').replaceChildren();q('.wm-canvas-b').replaceChildren();
      if(file.size>40*1024*1024){status('文件超过 40 MB。');return;}
      if(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf'){status('请选择 PDF 文件。');return;}
      filename=file.name.replace(/\.pdf$/i,'');status('正在读取并分析 '+file.name+'…');
      try{
        const bytes=await file.arrayBuffer();if(g!==generation)return;source=bytes;
        const result=await call('scan',{bytes:bytes.slice(0)},[]);
        if(disposed||g!==generation)return;
        count=result.pageCount;page=1;list(result.candidates);
        const warn=q('.wm-warnings');warn.textContent=result.warnings.length?result.warnings.slice(0,4).join(' '):'';
        q('.wm-results').hidden=false;q('.wm-preview').hidden=false;
        const lib=await pdfjs();const pdf=await lib.getDocument({data:new Uint8Array(bytes.slice(0))}).promise;
        if(disposed||g!==generation){destroyPdf(pdf);return;}originalPdf=pdf;
        render();await rebuild();
      }catch(e){if(!disposed&&g===generation)status('无法处理：'+e.message);}
    }
    const input=q('input[type=file]');input.addEventListener('change',()=>{load(input.files[0]);input.value='';});
    const drop=q('.wm-drop');drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('wm-drag');});
    drop.addEventListener('dragleave',()=>drop.classList.remove('wm-drag'));
    drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('wm-drag');load(e.dataTransfer.files[0]);});
    q('.wm-list').addEventListener('change',()=>{version++;output=null;buttons(false);status('等待更新预览…');clearTimeout(timer);timer=setTimeout(rebuild,250);});
    q('.wm-prev').onclick=()=>{if(page>1){page--;render();}};
    q('.wm-next').onclick=()=>{if(page<count){page++;render();}};
    q('.wm-download').onclick=()=>{if(!output)return;const url=URL.createObjectURL(new Blob([output],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download=filename+'-去水印.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);};
    q('.wm-editor').onclick=()=>{if(!output)return;window.PdfWatermarkPending=new File([output],filename+'-去水印.pdf',{type:'application/pdf'});location.hash='#/tools/pdf';};
    return ()=>{disposed=true;generation++;render.seq++;clearTimeout(timer);disposeRepair?.();stopWorker();destroyPdf(originalPdf);destroyPdf(editedPdf);};
  }
  window.PdfWatermarkUI={mount};
})();
