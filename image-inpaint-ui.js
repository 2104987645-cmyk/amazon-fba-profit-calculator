(function(){
  'use strict';
  const workerURL = new URL('inpaint-worker.js?v=3', document.baseURI).href;
  const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const markup=`
    <div class="erase-modes" role="group" aria-label="消除模式">
      <button data-method="texture" aria-pressed="false">高级版</button>
      <button data-method="smooth" aria-pressed="false">标准版</button>
      <button data-method="auto" aria-pressed="true">智能消除</button>
    </div>
    <div data-lama-box>
      <label class="photo-check"><input type="checkbox" data-lama>LaMa AI 精修 · 本地运行</label>
      <label class="photo-check" data-fast-row hidden><input type="checkbox" data-fast checked>简单背景快速处理</label>
      <small>简单背景可跳过模型。复杂区域首次加载约 208 MB。关闭快速处理可强制使用 LaMa。关闭松手自动补绘可多笔一起修复。</small>
      <details><summary>模型下载与本地导入</summary>
        <p><a href="https://huggingface.co/Carve/LaMa-ONNX" target="_blank" rel="noopener noreferrer">Carve / LaMa-ONNX</a> · Apache 2.0</p>
        <label>可选用 lama_fp32.onnx<input type="file" accept=".onnx" data-model-file></label>
      </details>
    </div>
    <div class="photo-shapes" role="group" aria-label="选区工具">
      <button data-shape="brush" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h12L3 14q-1 2 2 1l15-6q2 0 0 2L9 19q-1 1 1 1h9"/></svg>涂抹</button>
      <button data-shape="rect" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="2 3"/></svg>框选</button>
      <button data-shape="ellipse" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke-dasharray="2 3"/></svg>圈选</button>
      <button data-shape="lasso" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16 2 5l11 5 8-8-2 16-7 1M6 22c9-2 5-8 2-6s0 5 4 3"/></svg>套索</button>
    </div>
    <label class="photo-range" data-brush-settings>笔刷直径<output data-erase-size-value>48 px</output><input type="range" min="2" max="400" value="48" data-erase-size></label>
    <button data-restore-photo title="恢复当前图片的全部原始内容，可撤销">还原图片</button>
    <p data-method-note>根据选区周围的颜色和纹理，自动选择补绘方式。</p>
    <label class="photo-check"><input type="checkbox" data-erase-auto checked>松手自动补绘</label>
    <div class="photo-buttons"><button data-erase-back>撤回一笔</button><button data-erase-clear>清空选区</button></div>
    <button class="photo-primary" data-erase-apply>补绘选区</button>
    <p>选区略盖过杂物边缘。关闭自动补绘后可分多笔处理。还原图片会重置当前图的全部编辑，可撤销。</p>`;
  function path(ctx,stroke){
    const {points,type,size}=stroke;
    const a=points[0],b=points[points.length-1];
    ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
    if(type==='brush'){
      ctx.lineWidth=size;
      if(points.length===1){ctx.arc(a.x,a.y,size/2,0,2*Math.PI);ctx.fill();}
      else{ctx.moveTo(a.x,a.y);for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);ctx.stroke();}
    }else if(type==='lasso'){
      ctx.moveTo(a.x,a.y);for(const p of points)ctx.lineTo(p.x,p.y);ctx.closePath();ctx.fill();
    }else if(type==='rect')ctx.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);
    else {ctx.ellipse((a.x+b.x)/2,(a.y+b.y)/2,Math.abs(a.x-b.x)/2,Math.abs(a.y-b.y)/2,0,0,Math.PI*2);ctx.fill();}
  }
  // Limit resampling to large selections. Small marks on large photos stay at native resolution.
  function region(strokes,w,h){
    let x=w,y=h,right=0,bottom=0;
    for(const stroke of strokes){
      const r=stroke.type==='brush'?stroke.size/2:0;
      for(const p of stroke.points){
        x=Math.min(x,p.x-r);y=Math.min(y,p.y-r);right=Math.max(right,p.x+r);bottom=Math.max(bottom,p.y+r);
      }
    }
    const pad=Math.max(32,Math.ceil(Math.min(right-x,bottom-y)*.55));
    x=Math.max(0,Math.floor(x)-pad);y=Math.max(0,Math.floor(y)-pad);
    const width=Math.min(w,Math.ceil(right)+pad)-x,height=Math.min(h,Math.ceil(bottom)+pad)-y;
    const ratio=Math.min(1,Math.sqrt(700000/(width*height)));
    return {x,y,width,height,sw:Math.max(1,Math.floor(width*ratio)),sh:Math.max(1,Math.floor(height*ratio))};
  }
  function raster(strokes,r,w,h){
    const mask=make(w,h),ctx=mask.getContext('2d',{willReadFrequently:true});
    ctx.scale(w/r.width,h/r.height);ctx.translate(-r.x,-r.y);
    strokes.forEach(stroke=>path(ctx,stroke));return mask;
  }
  function attach(host,api){
    const q=sel=>host.querySelector(sel);
    const size=q('[data-erase-size]'),auto=q('[data-erase-auto]'),applyBtn=q('[data-erase-apply]');
    const bar=q('[data-erase-progress]'),progress=bar.querySelector('progress'),message=q('[data-erase-message]');
    let strokes=[],stroke=null,hover=null,type='brush',job=null;
    let mode='auto';
    const notes={
      texture:'匹配邻近纹理，适合木纹、布料等重复图案，处理稍慢。',
      smooth:'延续周围颜色和渐变，适合白底商品图和小污点。',
      auto:'根据选区周围的颜色和纹理，自动选择补绘方式。'
    };
    const modes=host.querySelectorAll('[data-method]');
    for(const button of modes)button.onclick=()=>{
      if(job||stroke)return;
      mode=button.dataset.method;q('[data-lama-box]').hidden=mode!=='auto';
      for(const b of modes)b.setAttribute('aria-pressed',String(b===button));
      q('[data-method-note]').textContent=notes[mode];
    };
    q('[data-restore-photo]').onclick=()=>{
      if(job||stroke||api.locked())return;
      clear();q('[data-reset]').click();
      if(q('[data-erase-start]').getAttribute('aria-pressed')!=='true')q('[data-erase-start]').click();
      api.status('已还原当前图片，点击「撤销」可恢复编辑。');
    };
    function buttons(){
      applyBtn.disabled=q('[data-erase-back]').disabled=q('[data-erase-clear]').disabled=!strokes.length;
    }
    function clear(){strokes=[];stroke=hover=null;buttons();api.overlay();}
    function undoStroke(){strokes.pop();buttons();api.overlay();}
    function draw(ctx,unit){
      ctx.save();ctx.globalAlpha=.48;ctx.fillStyle=ctx.strokeStyle='#168aed';
      strokes.forEach(s=>path(ctx,s));if(stroke)path(ctx,stroke);
      if(hover&&type==='brush'&&!job){
        ctx.beginPath();ctx.arc(hover.x,hover.y,+size.value/2,0,Math.PI*2);ctx.globalAlpha=.95;
        ctx.lineWidth=3*unit;ctx.strokeStyle='#fff';ctx.stroke();ctx.lineWidth=1.3*unit;ctx.strokeStyle='#244a6e';ctx.stroke();
      }
      ctx.restore();
    }
    for(const button of host.querySelectorAll('[data-shape]'))button.onclick=()=>{
      type=button.dataset.shape;
      for(const b of host.querySelectorAll('[data-shape]'))b.setAttribute('aria-pressed',String(b===button));
      size.disabled=type!=='brush';q('[data-brush-settings]').hidden=size.disabled;hover=null;api.overlay();
    };
    size.oninput=()=>{q('[data-erase-size-value]').textContent=size.value+' px';api.overlay();};
    function start(p){hover=p;stroke={type,size:+size.value,points:[p]};api.overlay();}
    function move(p){
      hover=p;
      if(stroke){
        const pts=stroke.points,last=pts[pts.length-1];
        if(last.x!==p.x||last.y!==p.y){
          if(type==='rect'||type==='ellipse')pts[1]=p;
          else pts.push(p);
        }
      }
      api.overlay();
    }
    function cancelStroke(){stroke=hover=null;api.overlay();}
    function finish(p){
      if(!stroke)return;
      move(p);const s=stroke;stroke=hover=null;
      const first=s.points[0];
      if((type==='lasso'&&s.points.length<3)||((type==='rect'||type==='ellipse')&&(Math.abs(p.x-first.x)<1||Math.abs(p.y-first.y)<1))){
        api.status('请拖动选出一个区域。');api.overlay();return;
      }
      strokes.push(s);buttons();api.overlay();
      if(auto.checked)apply();else api.status('已选 '+strokes.length+' 笔，可继续选择或点击「补绘选区」。');
    }
    let warm=null,expiry;
    const ai=q('[data-lama]');
    const local=q('[data-model-file]');
    function release(){clearTimeout(expiry);warm?.terminate();warm=null;}
    local.onchange=()=>{release();ai.checked=!!local.files?.length;ai.onchange();};
    ai.onchange=()=>{q('[data-fast-row]').hidden=!ai.checked;if(!ai.checked)release();else api.status('AI 精修已开启，按需加载模型。');};
    function end(keep=false){
      if(!job)return;
      if(keep&&job.useAI){
        warm=job.worker;warm.onmessage=warm.onerror=null;expiry=setTimeout(release,180000);
      }else job.worker.terminate();
      clearTimeout(job.timer);job=null;
      bar.hidden=true;api.busy(false);
    }
    function fail(text){end();api.status(text);api.overlay();}
    function apply(){
      const s=api.state();if(!s||!strokes.length||job||api.locked())return;
      try{
        const started=performance.now(),src=s.base,r=region(strokes,src.width,src.height);
        const {x,y,width,height,sw,sh}=r;
        const small=make(sw,sh),sc=small.getContext('2d',{willReadFrequently:true});
        sc.drawImage(src,x,y,width,height,0,0,sw,sh);
        const pixels=sc.getImageData(0,0,sw,sh).data;
        const mask=raster(strokes,r,sw,sh),rgba=mask.getContext('2d').getImageData(0,0,sw,sh).data;
        const m=new Uint8Array(sw*sh);
        for(let i=0;i<m.length;i++)m[i]=rgba[4*i+3]>0?1:0;
        if(!m.some(Boolean)){api.status('选区为空，请扩大选区。');return;}
        const useAI=mode==='auto'&&ai.checked;
        if(useAI&&local.files?.[0]&&local.files[0].size!==208044816){api.status('请选择 208 MB 的 lama_fp32.onnx 文件。');return;}
        const worker=useAI?(warm||new Worker(new URL('lama-worker.js?v=9',document.baseURI).href)):new Worker(workerURL);
        if(useAI){warm=null;clearTimeout(expiry);}
        job={worker,useAI,timer:setTimeout(()=>fail('补绘超时，请缩小选区后重试。'),useAI?420000:90000)};
        api.busy(true);bar.hidden=false;progress.value=0;message.textContent='分析背景…';
        let method='补绘';
        worker.onmessage=({data})=>{
          if(job?.worker!==worker)return;
          if(data.error){fail('补绘失败，'+data.error);return;}
          method=data.method||method;progress.value=data.progress||0;message.textContent=method+' '+progress.value+'%';
          if(!data.pixels)return;
          try{
            if(api.state()!==s||s.base!==src){fail('图片已改变，补绘已取消。');return;}
            sc.putImageData(new ImageData(new Uint8ClampedArray(data.pixels),sw,sh),0,0);
            // Composite only through the original full-resolution mask, including transparent repairs.
            const stencil=sw===width&&sh===height?mask:raster(strokes,r,width,height);
            const patch=make(width,height),pc=patch.getContext('2d');
            pc.drawImage(small,0,0,width,height);pc.globalCompositeOperation='destination-in';pc.drawImage(stencil,0,0);
            const result=make(src.width,src.height),rc=result.getContext('2d');
            rc.drawImage(src,0,0);rc.globalCompositeOperation='destination-out';rc.drawImage(stencil,x,y);
            rc.globalCompositeOperation='lighter';rc.drawImage(patch,x,y);rc.globalCompositeOperation='source-over';
            api.save();s.base=result;clear();end(true);api.commit(method+'完成'+(useAI?' · '+((performance.now()-started)/1000).toFixed(2)+' 秒':'')+'，可撤销。');
          }catch(e){fail('补绘失败，'+e.message);}
        };
        worker.onerror=()=>{if(job?.worker===worker)fail('补绘暂时无法启动，请刷新后再试。');};
        worker.postMessage({width:sw,height:sh,pixels:pixels.buffer,mask:m.buffer,mode,fast:useAI&&q('[data-fast]').checked&&sw===width&&sh===height,file:useAI?local.files?.[0]:null},[pixels.buffer,m.buffer]);
      }catch(e){fail('补绘失败，'+e.message);}
    }
    applyBtn.onclick=apply;
    q('[data-erase-cancel]').onclick=()=>fail('已取消，选区保留，可调整后重试。');
    q('[data-erase-back]').onclick=()=>{undoStroke();api.updateButtons();};
    q('[data-erase-clear]').onclick=()=>{clear();api.updateButtons();api.status('选区已清空。');};
    buttons();
    return {draw,start,move,finish,clear,cancelStroke,undoStroke,pending:()=>!!strokes.length,dispose:()=>{end();release();}};
  }
  window.PhotoInpaint={markup,attach};
})();
