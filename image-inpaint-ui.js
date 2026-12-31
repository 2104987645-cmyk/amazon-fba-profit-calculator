(function(){
  'use strict';
  const workerURL = new URL('inpaint-worker.js?v=3', document.baseURI).href;
  const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const markup=`
    <div class="photo-buttons photo-shapes" role="group" aria-label="选区工具">
      <button data-shape="brush" aria-pressed="true">涂抹</button><button data-shape="rect" aria-pressed="false">矩形</button>
      <button data-shape="ellipse" aria-pressed="false">椭圆</button><button data-shape="lasso" aria-pressed="false">套索</button>
    </div>
    <label class="photo-range">笔刷直径<output data-erase-size-value>48 px</output><input type="range" min="2" max="400" value="48" data-erase-size></label>
    <label class="photo-field">背景补绘<select data-erase-mode><option value="auto">自动判断</option><option value="smooth">纯色与渐变</option><option value="texture">纹理背景</option></select></label>
    <label class="photo-check"><input type="checkbox" data-erase-auto checked>松手自动补绘</label>
    <div class="photo-buttons"><button data-erase-back>撤回一笔</button><button data-erase-clear>清空选区</button></div>
    <button class="photo-primary" data-erase-apply>补绘选区</button>
    <p>涂抹时略盖住目标边缘。关掉自动补绘，可分几笔选完再处理。适合清理小杂物，复杂图案可能留下痕迹。</p>`;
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
      size.disabled=type!=='brush';hover=null;api.overlay();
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
    function end(){
      if(!job)return;
      job.worker.terminate();clearTimeout(job.timer);job=null;
      bar.hidden=true;api.busy(false);
    }
    function fail(text){end();api.status(text);api.overlay();}
    function apply(){
      const s=api.state();if(!s||!strokes.length||job||api.locked())return;
      try{
        const src=s.base,r=region(strokes,src.width,src.height);
        const {x,y,width,height,sw,sh}=r;
        const small=make(sw,sh),sc=small.getContext('2d',{willReadFrequently:true});
        sc.drawImage(src,x,y,width,height,0,0,sw,sh);
        const pixels=sc.getImageData(0,0,sw,sh).data;
        const mask=raster(strokes,r,sw,sh),rgba=mask.getContext('2d').getImageData(0,0,sw,sh).data;
        const m=new Uint8Array(sw*sh);
        for(let i=0;i<m.length;i++)m[i]=rgba[4*i+3]>0?1:0;
        if(!m.some(Boolean)){api.status('选区为空，请扩大选区。');return;}
        const worker=new Worker(workerURL);
        job={worker,timer:setTimeout(()=>fail('补绘超时，请缩小选区后重试。'),90000)};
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
            api.save();s.base=result;clear();end();api.commit(method+'完成，可撤销。');
          }catch(e){fail('补绘失败，'+e.message);}
        };
        worker.onerror=()=>{if(job?.worker===worker)fail('补绘暂时无法启动，请刷新后再试。');};
        worker.postMessage({width:sw,height:sh,pixels:pixels.buffer,mask:m.buffer,mode:q('[data-erase-mode]').value},[pixels.buffer,m.buffer]);
      }catch(e){fail('补绘失败，'+e.message);}
    }
    applyBtn.onclick=apply;
    q('[data-erase-cancel]').onclick=()=>fail('已取消，选区保留，可调整后重试。');
    q('[data-erase-back]').onclick=()=>{undoStroke();api.updateButtons();};
    q('[data-erase-clear]').onclick=()=>{clear();api.updateButtons();api.status('选区已清空。');};
    buttons();
    return {draw,start,move,finish,clear,cancelStroke,undoStroke,pending:()=>!!strokes.length,dispose:end};
  }
  window.PhotoInpaint={markup,attach};
})();
