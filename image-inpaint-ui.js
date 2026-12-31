(function(){
  'use strict';
  function attach(host,api){
    const q=s=>host.querySelector(s);
    const tools=q('.photo-tools');
    tools.insertAdjacentHTML('afterbegin',`<details open class="photo-erase"><summary>消除笔 · 背景补绘</summary>
      <p>涂抹或框选要移除的区域，使用周围像素补绘。</p>
      <button type="button" data-erase-start aria-pressed="false">开启消除笔</button>
      <div data-erase-options hidden>
        <label class="photo-field">选区工具<select data-erase-shape><option value="brush">涂抹</option><option value="rect">矩形</option><option value="ellipse">圆形</option><option value="lasso">套索</option></select></label>
        <label class="photo-range">笔刷直径（原图 px）<output data-erase-size-value>48</output><input type="range" min="4" max="400" value="48" data-erase-size></label>
        <label class="photo-field">补绘方式<select data-erase-mode><option value="auto">自动判断纹理</option><option value="smooth">平滑背景</option><option value="texture">纹理背景</option></select></label>
        <label class="photo-check"><input type="checkbox" data-erase-auto checked>松手自动补绘</label>
        <div class="photo-buttons"><button type="button" data-erase-apply>补绘选区</button><button type="button" data-erase-clear>清空选区</button></div>
        <p>选区略盖住目标边缘。适合小污点、文字及简单纹理，复杂人物或结构无法保证还原。</p>
      </div></details>`);
    q('.photo-status').insertAdjacentHTML('afterend',`<div class="photo-erase-progress" data-erase-progress hidden><progress max="100" value="0"></progress><span data-erase-message></span><button type="button" data-erase-cancel>取消处理</button></div>`);
    const cv=q('[data-canvas]');
    let enabled=false,mask=null,owner=null,stroke=null,worker=null,timer=null;
    const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
    function clear(){mask=null;stroke=null;}
    function stop(){enabled=false;clear();q('[data-erase-start]').setAttribute('aria-pressed','false');
      q('[data-erase-start]').textContent='开启消除笔';q('[data-erase-options]').hidden=true;}
    function ensure(){
      const s=api.state();if(!s)return null;
      if(owner!==s){clear();owner=s;}
      if(!mask)mask=make(s.base.width,s.base.height);
      return mask.getContext('2d');
    }
    function shape(ctx,points,type,size){
      if(!points.length)return;
      const a=points[0],b=points[points.length-1];
      ctx.save();ctx.fillStyle='#36a8ff';ctx.strokeStyle='#36a8ff';ctx.lineCap='round';ctx.lineJoin='round';
      if(type==='brush'){
        ctx.lineWidth=size;ctx.beginPath();ctx.moveTo(a.x,a.y);
        if(points.length===1){ctx.arc(a.x,a.y,size/2,0,Math.PI*2);ctx.fill();}
        else{for(const p of points.slice(1))ctx.lineTo(p.x,p.y);ctx.stroke();}
      }else if(type==='lasso'){
        if(points.length>2){ctx.beginPath();ctx.moveTo(a.x,a.y);for(const p of points.slice(1))ctx.lineTo(p.x,p.y);ctx.closePath();ctx.fill();}
      }else{
        const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),w=Math.abs(b.x-a.x),h=Math.abs(b.y-a.y);
        if(type==='rect')ctx.fillRect(x,y,w,h);
        else if(w&&h){ctx.beginPath();ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);ctx.fill();}
      }
      ctx.restore();
    }
    function draw(ctx){
      const s=api.state();if(owner!==s){clear();owner=s;if(!s)stop();}
      if(!enabled||!s)return;
      ctx.save();ctx.globalAlpha=.48;if(mask)ctx.drawImage(mask,0,0);
      if(stroke)shape(ctx,stroke.points,stroke.type,stroke.size);ctx.restore();
    }
    q('[data-erase-start]').onclick=()=>{
      if(!api.state()){api.status('请先添加图片。');return;}
      if(enabled){stop();api.refresh();return;}
      api.stopCrop();enabled=true;owner=api.state();clear();
      q('[data-erase-start]').setAttribute('aria-pressed','true');q('[data-erase-start]').textContent='退出消除笔';
      q('[data-erase-options]').hidden=false;api.refresh();api.status('消除笔已开启，请在图片上涂抹或框选。');
    };
    q('[data-erase-size]').oninput=e=>q('[data-erase-size-value]').textContent=e.target.value;
    q('[data-erase-clear]').onclick=()=>{clear();api.refresh();};
    function consume(e){e.preventDefault();e.stopImmediatePropagation();}
    cv.addEventListener('pointerdown',e=>{
      if(!enabled||worker||!api.state())return;
      consume(e);ensure();stroke={points:[api.point(e)],type:q('[data-erase-shape]').value,size:+q('[data-erase-size]').value,id:e.pointerId};
      cv.setPointerCapture(e.pointerId);api.refresh();
    },true);
    cv.addEventListener('pointermove',e=>{
      if(!enabled||!stroke||stroke.id!==e.pointerId)return;
      consume(e);const p=api.point(e);
      if(stroke.type==='rect'||stroke.type==='ellipse')stroke.points=[stroke.points[0],p];
      else stroke.points.push(p);
      api.refresh();
    },true);
    function finish(e){
      if(!enabled||!stroke||stroke.id!==e.pointerId)return;
      consume(e);const current=stroke;stroke=null;
      const ctx=ensure();if(!ctx)return;
      shape(ctx,current.points,current.type,current.size);api.refresh();
      if(q('[data-erase-auto]').checked)apply();
    }
    cv.addEventListener('pointerup',finish,true);
    cv.addEventListener('pointercancel',e=>{if(stroke){consume(e);stroke=null;api.refresh();}},true);
    function processing(on){
      q('[data-erase-progress]').hidden=!on;
      q('.photo-toolbar').inert=on;q('.photo-layout').inert=on;
    }
    function end(){
      if(worker){worker.terminate();worker=null;}clearTimeout(timer);processing(false);
    }
    function fail(message){end();api.status(message);api.refresh();}
    function apply(){
      const s=api.state();if(!enabled||!s||!mask||worker){api.status('请先涂抹或框选区域。');return;}
      try{
        const w=s.base.width,h=s.base.height,scale=Math.min(1,1024/Math.max(w,h),Math.sqrt(700000/(w*h)));
        const sw=Math.max(1,Math.round(w*scale)),sh=Math.max(1,Math.round(h*scale));
        const small=make(sw,sh),sc=small.getContext('2d',{willReadFrequently:true});sc.drawImage(s.base,0,0,sw,sh);
        const pixels=sc.getImageData(0,0,sw,sh).data;
        const ms=make(sw,sh),mc=ms.getContext('2d',{willReadFrequently:true});mc.drawImage(mask,0,0,sw,sh);
        const rgba=mc.getImageData(0,0,sw,sh).data,m=new Uint8Array(sw*sh);
        for(let i=0;i<m.length;i++)m[i]=rgba[i*4+3]>0?1:0;
        if(!m.some(Boolean)){api.status('选区为空，请重新选择。');return;}
        worker=new Worker(new URL('inpaint-worker.js',document.baseURI));
        processing(true);q('[data-erase-progress] progress').value=0;q('[data-erase-message]').textContent='正在分析周围背景…';
        worker.onmessage=({data})=>{
          if(data.error){fail('补绘失败：'+data.error);return;}
          q('[data-erase-progress] progress').value=data.progress||0;
          q('[data-erase-message]').textContent=(data.method||'背景补绘')+' '+(data.progress||0)+'%';
          if(!data.pixels)return;
          try{
            if(api.state()!==s){fail('图片已切换，补绘已取消。');return;}
            sc.putImageData(new ImageData(new Uint8ClampedArray(data.pixels),sw,sh),0,0);
            const patch=make(w,h),pc=patch.getContext('2d');pc.drawImage(small,0,0,w,h);
            pc.globalCompositeOperation='destination-in';pc.drawImage(mask,0,0);pc.globalCompositeOperation='source-over';
            const result=make(w,h),rc=result.getContext('2d');rc.drawImage(s.base,0,0);rc.drawImage(patch,0,0);
            api.save();s.base=result;clear();end();api.refresh();api.status('背景补绘完成，可撤销或导出。');
          }catch(e){fail('补绘失败：'+e.message);}
        };
        worker.onerror=()=>fail('无法启动补绘，请刷新页面重试。');
        timer=setTimeout(()=>fail('补绘超时，请缩小选区后重试。'),120000);
        worker.postMessage({width:sw,height:sh,pixels:pixels.buffer,mask:m.buffer,mode:q('[data-erase-mode]').value},[pixels.buffer,m.buffer]);
      }catch(e){fail('补绘失败：'+e.message);}
    }
    q('[data-erase-apply]').onclick=apply;
    q('[data-erase-cancel]').onclick=()=>fail('已取消补绘，原图未修改。');
    return {draw,stop};
  }
  window.PhotoInpaint={attach};
})();
