(function(){
  'use strict';
  function save(blob,name){
    const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(u),30000);
  }
  function mount(host){
    host.className='route-page material-page';
    host.innerHTML=`<header class="material-head"><small>图片与创作</small><h1>素材处理工具</h1><p>识别分享链接，预览和处理有权使用的图片、视频。</p></header>
    <section class="material-card"><h2>第三方快捷工具</h2>
      <p>点击卡片在新窗口打开。链接下载与画面消除的用途不同，请仅处理有权使用的素材。</p>
      <style>
      .material-tool-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(205px,1fr));gap:12px;margin:14px 0}
      .material-tool-grid .material-tool{display:flex;align-items:center;gap:12px;padding:14px;border:1px solid #eadce5;border-radius:14px;text-decoration:none;color:inherit;background:#fffafb;transition:box-shadow .15s,transform .15s}
      .material-tool-grid .material-tool:hover,.material-tool-grid .material-tool:focus-visible{box-shadow:0 4px 16px #a33b6626;transform:translateY(-2px);outline:2px solid #b85080}
      .material-tool-icon{width:42px;height:42px;flex:none;display:grid;place-items:center;border-radius:12px;background:var(--tool-bg);color:var(--tool-fg)}
      .material-tool-icon svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
      .material-tool-copy{display:grid;gap:3px;min-width:0}.material-tool-copy strong{font-size:15px}.material-tool-copy small{font-size:12px;opacity:.8}.material-tool-arrow{margin-left:auto;opacity:.65}
      @media(prefers-reduced-motion:reduce){.material-tool-grid .material-tool{transition:none}}
      </style>
      <div class="material-tool-grid">
      ${[
        ['求原图','多平台图片与视频','https://ynvan.com/','#e3f3ff','#2477b5','<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.5"/><path d="m4 17 5-5 3 3 4-5 5 7"/>'],
        ['水印君','抖音 / 小红书等链接','https://www.mytoolset.cc/','#fce5f0','#b53570','<path d="M12 3c-2 4-7 8-7 12a7 7 0 0 0 14 0c0-4-5-8-7-12Z"/><path d="M8 15a4 4 0 0 0 4 4"/>'],
        ['Download Video','多平台视频下载','https://downloadvideo.cc/','#e9e5ff','#6854bc','<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>'],
        ['SnapTik','TikTok 视频下载','https://snaptik.app/en3','#dff8f3','#087e72','<path d="M14 3v12a4 4 0 1 1-4-4m4-8c0 4 3 6 6 6"/>'],
        ['HitPaw','视频画面水印消除','https://online.hitpaw.com/watermark-remover-online.html','#ffecd9','#b35c19','<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3Z"/>'],
        ['Yoink','多平台音视频下载','https://yoink.tools/','#e1f1ff','#226ab3','<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>'],
        ['Wink AI','视频水印消除','https://wink.ai/video-watermark-remover','#fce2f0','#ad3475','<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3Z M18 3v4m-2-2h4"/>'],
        ['Vmake','视频消除与画质增强','https://vmake.ai/video-watermark-remover','#e7e5ff','#6451bc','<path d="m3 6 6 13 6-13M16 4v6m-3-3h6M16 14l4 4"/>'],
        ['EXPERTE','图片局部修复','https://www.experte.com/image-cleaner/watermark-remover','#e3f6e9','#28794c','<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m4 17 5-5 4 4 4-6 4 6M16 4v5m-2-2h5"/>'],
        ['ClearPix','图片水印消除','https://clearpix.org/remove-watermark/','#dff5f5','#217b82','<path d="m4 14 9-10 8 7-8 9H9Z M8 10l8 7M13 20h8"/>'],
        ['Cleanup','图片局部消除','https://cleanup.photo/magic-eraser/','#f3e4ff','#8550ae','<path d="m4 14 9-10 8 7-8 9H9Z M8 10l8 7M13 20h8"/>']
      ].map(([name,desc,url,bg,fg,icon])=>`<a class="material-tool" href="${url}" target="_blank" rel="noopener noreferrer"><span class="material-tool-icon" style="--tool-bg:${bg};--tool-fg:${fg}" aria-hidden="true"><svg viewBox="0 0 24 24">${icon}</svg></span><span class="material-tool-copy"><strong>${name}</strong><small>${desc}</small></span><span class="material-tool-arrow" aria-hidden="true">↗</span></a>`).join('')}
      </div><small>支持范围、收费及下载限制以第三方页面为准。</small>
    </section>
    <section class="material-card"><h2>上传本地素材</h2>
      <label class="material-upload">选择图片或视频<input type="file" data-file accept="image/*,video/*"></label>
      <div data-local hidden><div data-preview></div><p data-name></p>
        <div class="material-actions"><button data-save>保存原文件</button><button data-edit hidden>在图片编辑器中打开</button></div>
        <div data-trim hidden><h3>视频裁剪</h3><div class="material-actions">
          <label>开始（秒）<input type="number" data-start min="0" step="0.1" value="0"></label>
          <label>结束（秒）<input type="number" data-end min="0" step="0.1"></label>
          <button data-clip>导出片段</button></div><small>支持录制的视频浏览器按播放时长导出 WebM，音轨取决于浏览器支持。</small></div>
      </div>
      <p data-local-status role="status"></p>
    </section>
    <section class="material-card"><h2>iPhone 快捷指令</h2>
      <p>在快捷指令中接收分享的 URL，编码后打开本站。链接会填入本站，可复制后粘贴到第三方工具。</p>
      <details><summary>查看设置方法</summary><ol>
        <li>新建快捷指令，开启「在共享表单中显示」，输入类型选 URL 和文本。</li>
        <li>从输入提取 URL，使用「URL 编码」动作编码该链接。</li>
        <li>用「文本」动作填入下方地址，把编码结果插在末尾，再使用「打开 URL」。</li>
      </ol><input data-shortcut readonly aria-label="快捷指令网址前缀"><button data-copy>复制网址前缀</button><p data-copy-status></p></details>
    </section>`;
    const q=s=>host.querySelector(s),localStatus=q('[data-local-status]');
    let file=null,objectUrl=null,recording=null;
    q('[data-file]').onchange=()=>{
      const next=q('[data-file]').files[0];if(!next)return;
      if(!/^(image|video)\//.test(next.type)){localStatus.textContent='请选择图片或视频。';return;}
      if(recording){localStatus.textContent='请等待裁剪结束。';return;}
      if(objectUrl)URL.revokeObjectURL(objectUrl);
      file=next;objectUrl=URL.createObjectURL(file);
      const preview=q('[data-preview]');preview.replaceChildren();
      const media=document.createElement(file.type.startsWith('video/')?'video':'img');media.src=objectUrl;
      if(media.tagName==='VIDEO'){
        media.controls=true;media.onloadedmetadata=()=>{q('[data-end]').value=Number.isFinite(media.duration)?media.duration.toFixed(1):'';};
      }else media.alt=file.name;
      preview.append(media);q('[data-name]').textContent=file.name;q('[data-local]').hidden=false;
      q('[data-edit]').hidden=!file.type.startsWith('image/');q('[data-trim]').hidden=!file.type.startsWith('video/');
      q('[data-start]').value=0;localStatus.textContent='素材仅在本机预览。';
    };
    q('[data-save]').onclick=()=>{if(file)save(file,file.name);};
    q('[data-edit]').onclick=async()=>{
      if(!file)return;
      try{await MaterialHandoff.put(file);location.hash='#/photo-editor';}
      catch{localStatus.textContent='本地交接失败，请在图片编辑器中手动添加。';}
    };
    q('[data-clip]').onclick=async()=>{
      const video=q('[data-preview] video'),start=Number(q('[data-start]').value),end=Number(q('[data-end]').value);
      if(!video||!Number.isFinite(video.duration)||start<0||end<=start||end>video.duration+.05){localStatus.textContent='请填写有效的起止时间。';return;}
      if(!video.captureStream||typeof MediaRecorder==='undefined'){localStatus.textContent='当前浏览器不支持本地视频录制裁剪，请使用支持该功能的桌面 Chrome。';return;}
      const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
      if(!mime){localStatus.textContent='当前浏览器不支持 WebM 导出。';return;}
      const button=q('[data-clip]');button.disabled=true;
      let stream,timer;
      try{
        video.pause();video.currentTime=start;
        await new Promise((resolve,reject)=>{if(Math.abs(video.currentTime-start)<.02&&!video.seeking)return resolve();
          const timeout=setTimeout(()=>reject(Error('定位超时')),10000);
          video.addEventListener('seeked',()=>{clearTimeout(timeout);resolve();},{once:true});});
        stream=video.captureStream();const recorder=new MediaRecorder(stream,{mimeType:mime});recording=recorder;const chunks=[];
        recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
        const finished=new Promise((resolve,reject)=>{recorder.onstop=resolve;recorder.onerror=()=>reject(Error('录制失败'));});
        recorder.start();await video.play();localStatus.textContent='正在裁剪，请保持页面打开…';
        timer=setInterval(()=>{if(video.currentTime>=end||video.ended){clearInterval(timer);video.pause();if(recorder.state!=='inactive')recorder.stop();}},50);
        await finished;
        save(new Blob(chunks,{type:'video/webm'}),file.name.replace(/\.[^.]+$/,'')+'-clip.webm');localStatus.textContent='片段已导出。';
      }catch(e){localStatus.textContent='裁剪失败：'+e.message;}
      finally{clearInterval(timer);video.pause();if(recording&&recording.state!=='inactive')recording.stop();recording=null;stream?.getTracks().forEach(t=>t.stop());button.disabled=false;}
    };
    const shared=new URLSearchParams(location.hash.split('?')[1]||'').get('url');
    if(shared&&MaterialHandoff.identify(shared)){
      const box=document.createElement('div');box.className='material-card';
      const p=document.createElement('p');p.textContent='收到分享链接，可复制到上方工具。';
      const button=document.createElement('button');button.textContent='复制分享链接';
      button.onclick=async()=>{try{await navigator.clipboard.writeText(shared);button.textContent='已复制';}catch{button.textContent='复制失败，请手动复制';}};
      const input=document.createElement('input');input.readOnly=true;input.value=shared;
      box.append(p,input,button);host.querySelector('.material-head').after(box);
    }
    const prefix=location.origin+location.pathname+'#/material?url=';
    q('[data-shortcut]').value=prefix;
    q('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(prefix);q('[data-copy-status]').textContent='已复制。';}catch{q('[data-copy-status]').textContent='请手动复制上方地址。';}};
    const cleanup=()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);if(recording&&recording.state!=='inactive')recording.stop();window.removeEventListener('hashchange',cleanup);};
    window.addEventListener('hashchange',cleanup);
  }
  window.MaterialExtractUI={mount};
})();
