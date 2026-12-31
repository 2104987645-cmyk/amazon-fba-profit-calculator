(function(){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const copyState=s=>({...s,layers:s.layers.map(l=>({...l})),filter:{...s.filter}});
  const defaults=()=>({brightness:100,contrast:100,saturation:100});
  const filterString=f=>`brightness(${f.brightness}%) contrast(${f.contrast}%) saturate(${f.saturation}%)`;
  function paint(ctx,s){
    ctx.save();ctx.filter=filterString(s.filter);ctx.drawImage(s.base,0,0);ctx.restore();
    for(const l of s.layers){
      ctx.save();ctx.globalAlpha=l.opacity/100;ctx.fillStyle=l.color;
      ctx.font=`${l.bold?'bold ':''}${l.size}px ${l.font}`;ctx.textBaseline='top';
      l.text.split('\n').forEach((line,i)=>ctx.fillText(line,l.x,l.y+i*l.size*1.2));ctx.restore();
    }
  }
  function flatten(s){const c=canvas(s.base.width,s.base.height);paint(c.getContext('2d'),s);return c;}
  function resetBase(c){return {base:c,filter:defaults(),layers:[]};}
  function blobOf(c,type,quality){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('图片编码失败')),type,quality));}
  function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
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
  function mount(host){
    host.className='route-page photo-editor';
    host.innerHTML=`<header class="photo-header"><div><span>图片与设计 / PHOTO STUDIO</span><h1>跨境图片工作台</h1><p>在浏览器本地编辑商品图，图片不会上传到本站服务器。</p></div><a href="https://www.yiketu.com/photo.html" target="_blank" rel="noopener noreferrer">易可图高级工具 ↗</a></header>
    <div class="photo-toolbar"><label class="photo-upload">添加图片<input type="file" data-files accept="image/png,image/jpeg,image/webp,image/gif,image/bmp" multiple hidden></label><button data-undo>撤销</button><button data-redo>重做</button><button data-reset>恢复原图</button><span class="photo-spacer"></span><select data-format aria-label="导出格式"><option value="png">PNG</option><option value="jpeg">JPEG</option><option value="webp">WebP</option></select><button class="photo-primary" data-export>导出当前图</button><button data-zip>全部导出 ZIP</button></div>
    <p class="photo-status" role="status" aria-live="polite">添加图片开始编辑，支持一次选择最多 12 张。</p>
    <div class="photo-layout"><aside class="photo-tools"><h2>编辑工具</h2>
      <details open><summary>裁剪与旋转</summary><p>点击框选裁剪，在画布上拖动选区。</p><div class="photo-buttons"><button data-crop>框选裁剪</button><button data-apply-crop>应用裁剪</button><button data-cancel-crop>取消</button></div>
      <div class="photo-buttons"><button data-rotate>旋转 90°</button><button data-flip>水平翻转</button></div></details>
      <details><summary>修改尺寸</summary><div class="photo-fields"><label>宽 px<input data-width type="number" min="1" max="8192"></label><label>高 px<input data-height type="number" min="1" max="8192"></label></div><label class="photo-check"><input data-lock type="checkbox" checked>保持比例</label><button data-resize>应用尺寸</button></details>
      <details><summary>图片调色</summary>
      ${[['brightness','亮度'],['contrast','对比度'],['saturation','饱和度']].map(([k,n])=>`<label class="photo-range">${n}<output data-value="${k}">100%</output><input type="range" data-filter="${k}" min="0" max="200" value="100"></label>`).join('')}
      <button data-clear-filter>重置调色</button></details>
      <details><summary>文字与水印</summary><label class="photo-field">文字内容<textarea data-text rows="2" placeholder="输入商品说明或水印"></textarea></label>
      <div class="photo-fields"><label>字号 px<input data-size type="number" min="8" max="1000" value="48"></label><label>颜色<input data-color type="color" value="#222222"></label></div>
      <label class="photo-field">字体<select data-font><option value="sans-serif">无衬线</option><option value="serif">衬线</option><option value="monospace">等宽</option></select></label>
      <label class="photo-check"><input data-bold type="checkbox">加粗</label><label class="photo-range">不透明度<output data-opacity-value>100%</output><input data-opacity type="range" min="10" max="100" value="100"></label>
      <div class="photo-buttons"><button data-add-text>添加文字</button><button data-add-watermark>添加水印</button></div><p>选中文字后可拖动位置，或更新、删除。</p>
      <div class="photo-buttons"><button data-update-text>更新选中</button><button data-delete-text>删除选中</button></div></details>
    </aside>
    <section class="photo-stage" data-drop><div class="photo-stage-head"><strong>图片画布</strong><span data-dim>未选择图片</span></div>
      <div class="photo-canvas-wrap"><div data-empty>拖入商品图片，或点击上方「添加图片」</div><canvas data-canvas hidden></canvas></div>
      <p class="photo-hint">点击文字可选中并拖动。裁剪时在图片上拖出区域。</p></section>
    <aside class="photo-list"><h2>图片列表</h2><div data-thumbs></div></aside></div>`;
    const q=s=>host.querySelector(s),qa=s=>[...host.querySelectorAll(s)];
    const cv=q('[data-canvas]'),ctx=cv.getContext('2d');
    let items=[],active=-1,selected=-1,cropping=false,rect=null,drag=null,sliderBefore=null,busy=false,inpaint=null;
    const current=()=>items[active],state=()=>current()?.state;
    const status=t=>q('.photo-status').textContent=t;
    function save(before){const it=current();if(!it)return;it.undo.push(before||copyState(it.state));if(it.undo.length>10)it.undo.shift();it.redo=[];}
    function refresh(){
      const s=state(),it=current();q('[data-empty]').hidden=!!s;cv.hidden=!s;
      for(const k of ['undo','redo','reset','export','crop','rotate','flip','resize','add-text','add-watermark','clear-filter'])q('[data-'+k+']').disabled=!s;
      q('[data-undo]').disabled=!it?.undo.length;q('[data-redo]').disabled=!it?.redo.length;
      q('[data-zip]').disabled=!items.length||busy;q('[data-export]').disabled=!s||busy;
      q('[data-apply-crop]').disabled=!cropping||!rect||rect.w<2||rect.h<2;
      q('[data-cancel-crop]').disabled=!cropping;
      q('[data-update-text]').disabled=!s||selected<0;q('[data-delete-text]').disabled=!s||selected<0;
      if(!s){q('[data-dim]').textContent='未选择图片';return;}
      const w=s.base.width,h=s.base.height,scale=Math.min(1,1600/Math.max(w,h));
      cv.width=Math.max(1,Math.round(w*scale));cv.height=Math.max(1,Math.round(h*scale));
      ctx.setTransform(cv.width/w,0,0,cv.height/h,0,0);paint(ctx,s);if(inpaint)inpaint.draw(ctx);
      ctx.save();ctx.lineWidth=2/scale;ctx.strokeStyle='#c23683';ctx.setLineDash([6/scale,4/scale]);
      if(cropping&&rect)ctx.strokeRect(rect.x,rect.y,rect.w,rect.h);
      else if(selected>=0&&s.layers[selected]){
        const l=s.layers[selected];ctx.font=`${l.bold?'bold ':''}${l.size}px ${l.font}`;
        const width=Math.max(...l.text.split('\n').map(t=>ctx.measureText(t).width),1);
        ctx.strokeRect(l.x,l.y,width,l.size*1.2*l.text.split('\n').length);
      }
      ctx.restore();q('[data-dim]').textContent=w+' × '+h+' px';
      q('[data-width]').value=w;q('[data-height]').value=h;
      for(const k of Object.keys(s.filter)){q('[data-filter="'+k+'"]').value=s.filter[k];q('[data-value="'+k+'"]').textContent=s.filter[k]+'%';}
    }
    function thumbs(){
      const box=q('[data-thumbs]');box.replaceChildren();
      items.forEach((it,i)=>{const b=document.createElement('button');b.className='photo-thumb'+(i===active?' active':'');
        const img=document.createElement('img');img.src=it.url;img.alt='';const name=document.createElement('span');name.textContent=it.name;
        b.append(img,name);b.onclick=()=>{active=i;selected=-1;cropping=false;rect=null;thumbs();refresh();};box.append(b);});
    }
    async function addFiles(files){
      if(busy)return;busy=true;status('正在读取图片…');
      let errors=0;
      for(const f of [...files]){
        if(items.length>=12){errors++;continue;}
        if(!/^image\/(png|jpeg|webp|gif|bmp)$/i.test(f.type)){errors++;continue;}
        const url=URL.createObjectURL(f);
        try{
          const img=new Image();img.src=url;await img.decode();
          if(img.naturalWidth*img.naturalHeight>16000000||Math.max(img.naturalWidth,img.naturalHeight)>8192)throw Error('尺寸过大');
          const c=canvas(img.naturalWidth,img.naturalHeight);c.getContext('2d').drawImage(img,0,0);
          items.push({name:f.name,url,original:c,state:resetBase(c),undo:[],redo:[]});if(active<0)active=0;
        }catch(_){URL.revokeObjectURL(url);errors++;}
      }
      busy=false;thumbs();refresh();status('已载入 '+items.length+' 张图片。'+(errors?' 跳过 '+errors+' 张，支持常见图片格式，单张最多 1600 万像素、最长边 8192 px。':''));
    }
    q('[data-files]').onchange=e=>{addFiles(e.target.files);e.target.value='';};
    const drop=q('[data-drop]');drop.ondragover=e=>e.preventDefault();drop.ondrop=e=>{e.preventDefault();addFiles(e.dataTransfer.files);};
    function changed(message){selected=-1;cropping=false;rect=null;refresh();status(message);}
    q('[data-undo]').onclick=()=>{const it=current();if(!it?.undo.length)return;it.redo.push(copyState(it.state));it.state=it.undo.pop();changed('已撤销。');};
    q('[data-redo]').onclick=()=>{const it=current();if(!it?.redo.length)return;it.undo.push(copyState(it.state));it.state=it.redo.pop();changed('已重做。');};
    q('[data-reset]').onclick=()=>{if(!state())return;save();current().state=resetBase(current().original);changed('已恢复原图，可撤销。');};
    function transform(fn,message){if(!state())return;try{const result=fn(flatten(state()));save();current().state=resetBase(result);changed(message+'（文字已合并到图像，可撤销）');}catch(e){status(e.message);}}
    q('[data-rotate]').onclick=()=>transform(c=>{const n=canvas(c.height,c.width),x=n.getContext('2d');x.translate(n.width,0);x.rotate(Math.PI/2);x.drawImage(c,0,0);return n;},'已旋转');
    q('[data-flip]').onclick=()=>transform(c=>{const n=canvas(c.width,c.height),x=n.getContext('2d');x.translate(c.width,0);x.scale(-1,1);x.drawImage(c,0,0);return n;},'已翻转');
    const validSize=(w,h)=>Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=8192&&h<=8192&&w*h<=16000000;
    q('[data-width]').oninput=()=>{if(state()&&q('[data-lock]').checked){const c=state().base;q('[data-height]').value=Math.max(1,Math.round(+q('[data-width]').value*c.height/c.width));}};
    q('[data-height]').oninput=()=>{if(state()&&q('[data-lock]').checked){const c=state().base;q('[data-width]').value=Math.max(1,Math.round(+q('[data-height]').value*c.width/c.height));}};
    q('[data-resize]').onclick=()=>{const w=+q('[data-width]').value,h=+q('[data-height]').value;if(!validSize(w,h)){status('尺寸无效，请控制在 1600 万像素以内。');return;}
      transform(c=>{const n=canvas(w,h);n.getContext('2d').drawImage(c,0,0,w,h);return n;},'已调整尺寸');};
    qa('[data-filter]').forEach(el=>{
      el.oninput=()=>{if(!state())return;if(!sliderBefore)sliderBefore=copyState(state());state().filter[el.dataset.filter]=+el.value;refresh();};
      el.onchange=()=>{if(sliderBefore){save(sliderBefore);sliderBefore=null;refresh();}};
    });
    q('[data-clear-filter]').onclick=()=>{if(!state())return;save();state().filter=defaults();refresh();status('已重置调色。');};
    function point(e){const b=cv.getBoundingClientRect(),c=state().base;return {x:clamp((e.clientX-b.left)/b.width*c.width,0,c.width),y:clamp((e.clientY-b.top)/b.height*c.height,0,c.height)};}
    function hit(p){const s=state(),t=canvas(1,1).getContext('2d');for(let i=s.layers.length-1;i>=0;i--){const l=s.layers[i];t.font=`${l.bold?'bold ':''}${l.size}px ${l.font}`;const lines=l.text.split('\n'),w=Math.max(...lines.map(x=>t.measureText(x).width));if(p.x>=l.x&&p.x<=l.x+w&&p.y>=l.y&&p.y<=l.y+l.size*1.2*lines.length)return i;}return -1;}
    q('[data-crop]').onclick=()=>{if(!state())return;if(inpaint)inpaint.stop();cropping=true;rect=null;selected=-1;refresh();status('在画布上拖动框选裁剪区域。');};
    q('[data-cancel-crop]').onclick=()=>{cropping=false;rect=null;refresh();};
    q('[data-apply-crop]').onclick=()=>{if(!rect)return;const r={x:Math.floor(rect.x),y:Math.floor(rect.y),w:Math.floor(rect.w),h:Math.floor(rect.h)};if(r.w<1||r.h<1)return;
      transform(c=>{const n=canvas(r.w,r.h);n.getContext('2d').drawImage(c,r.x,r.y,r.w,r.h,0,0,r.w,r.h);return n;},'已裁剪');};
    cv.onpointerdown=e=>{if(!state())return;const p=point(e);if(cropping){drag={start:p};rect={...p,w:0,h:0};}
      else{selected=hit(p);if(selected>=0){const l=state().layers[selected];
      q('[data-text]').value=l.text;q('[data-size]').value=l.size;q('[data-color]').value=l.color;
      q('[data-font]').value=l.font;q('[data-bold]').checked=l.bold;q('[data-opacity]').value=l.opacity;
      q('[data-opacity-value]').textContent=l.opacity+'%';q('[data-text]').closest('details').open=true;
      drag={start:p,x:l.x,y:l.y,before:copyState(state()),moved:false};}else drag=null;refresh();}
      if(drag)cv.setPointerCapture(e.pointerId);};
    cv.onpointermove=e=>{if(!drag||!state())return;const p=point(e);
      if(cropping){rect={x:Math.min(p.x,drag.start.x),y:Math.min(p.y,drag.start.y),w:Math.abs(p.x-drag.start.x),h:Math.abs(p.y-drag.start.y)};}
      else if(selected>=0){const l=state().layers[selected];l.x=clamp(drag.x+p.x-drag.start.x,0,state().base.width-1);l.y=clamp(drag.y+p.y-drag.start.y,0,state().base.height-1);drag.moved=true;}refresh();};
    const endDrag=()=>{if(drag?.moved)save(drag.before);drag=null;refresh();};cv.onpointerup=endDrag;cv.onpointercancel=endDrag;
    const textProps=()=>({text:q('[data-text]').value.trim(),size:clamp(Math.round(+q('[data-size]').value||48),8,1000),color:q('[data-color]').value,font:q('[data-font]').value,bold:q('[data-bold]').checked,opacity:+q('[data-opacity]').value});
    function addText(watermark){const s=state(),p=textProps();if(!s||!p.text){status('请先选择图片并输入文字。');return;}
      save();const c=s.base;p.x=watermark?c.width*.6:c.width*.1;p.y=watermark?c.height*.85:c.height*.1;
      s.layers.push(p);selected=s.layers.length-1;cropping=false;rect=null;refresh();status('已添加，可在画布上拖动。');}
    q('[data-add-text]').onclick=()=>addText(false);q('[data-add-watermark]').onclick=()=>addText(true);
    q('[data-update-text]').onclick=()=>{if(selected<0||!state())return;const p=textProps();if(!p.text){status('文字不能为空。');return;}save();Object.assign(state().layers[selected],p);refresh();status('已更新选中文字。');};
    q('[data-delete-text]').onclick=()=>{if(selected<0||!state())return;save();state().layers.splice(selected,1);selected=-1;refresh();status('已删除文字。');};
    q('[data-opacity]').oninput=e=>q('[data-opacity-value]').textContent=e.target.value+'%';
    async function exportImages(all){
      if(busy||!state())return;busy=true;refresh();status('正在生成图片…');
      try{const fmt=q('[data-format]').value,type='image/'+fmt,ext=fmt==='jpeg'?'jpg':fmt,files=[];
        for(const it of all?items:[current()]){const c=flatten(it.state);
          if(fmt==='jpeg'){const flat=canvas(c.width,c.height),x=flat.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(c,0,0);files.push({name:it.name.replace(/\.[^.]+$/,'')+'_edited.'+ext,blob:await blobOf(flat,type,.92)});}
          else files.push({name:it.name.replace(/\.[^.]+$/,'')+'_edited.'+ext,blob:await blobOf(c,type,.92)});
        }
        if(all){const used=new Set();for(const f of files){const original=f.name;let n=2;while(used.has(f.name))f.name=original.replace(/(\.[^.]+)$/,'_'+n+++'$1');used.add(f.name);}download(await zip(files),'商品图片.zip');}
        else download(files[0].blob,files[0].name);
        status('已生成下载文件。');
      }catch(e){status('导出失败：'+e.message);}finally{busy=false;refresh();}
    }
    q('[data-export]').onclick=()=>exportImages(false);q('[data-zip]').onclick=()=>exportImages(true);
    if(window.PhotoInpaint)inpaint=window.PhotoInpaint.attach(host,{state,point,save,refresh,status,stopCrop:()=>{cropping=false;rect=null;selected=-1;}});
    thumbs();refresh();
  }
  window.PhotoEditor={mount};
})();
