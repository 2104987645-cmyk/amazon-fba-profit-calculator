(function(){
  'use strict';
  function save(blob,name){
    const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(u),30000);
  }
  function mount(host){
    host.className='route-page material-page';
    host.innerHTML=`<header class="material-head"><small>图片与设计</small><h1>素材提取</h1><p>识别分享链接，预览和处理有权使用的图片、视频。</p></header>
    <section class="material-card"><h2>在线素材工具</h2>
      <p>第三方嵌入工具支持 YouTube、TikTok、Instagram、Facebook。请仅处理拥有使用权的素材。</p>
      <div style="padding:12px 14px;margin:12px 0;background:#fff1f7;border-radius:10px;color:#57384c">
        <strong>中文操作提示</strong>
        <p style="margin:6px 0">Paste video URL = 粘贴视频链接　·　Quality = 清晰度　·　Best = 最佳画质</p>
        <p style="margin:6px 0">Start download = 开始下载　·　Download = 下载</p>
        <small>组件由第三方提供，目前未发现中文界面选项。请在下方英文框内操作。</small>
      </div>
      <iframe class="material-widget" title="第三方视频工具 Download Video" src="https://downloadvideo.cc"
        loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-forms allow-same-origin allow-downloads allow-popups allow-popups-to-escape-sandbox"></iframe>
      <p>工具由第三方提供，链接会提交给该服务。<a href="https://downloadvideo.cc/" target="_blank" rel="noopener noreferrer">在新窗口打开</a></p>
    </section>
    <section class="material-card"><h2>国内平台与 X</h2>
      <p>以下入口由第三方提供，点击后在新窗口使用。站点声明支持的平台和实际可用性以其页面为准。</p>
      <div class="material-actions"><a href="https://dyxhsdownloader.com/" target="_blank" rel="noopener noreferrer">抖音 / 小红书 / X 工具</a></div>
      <small>该站禁止网页嵌入，无法在本站内显示。</small>
    </section>
    <section class="material-card"><h2>上传本地素材</h2>
      <label class="material-upload">选择图片或视频<input type="file" data-file accept="image/*,video/*"></label>
      <div data-local hidden><div data-preview></div><p data-name></p>
        <div class="material-actions"><button data-save>保存原文件</button><button data-edit hidden>在图片编辑中打开</button></div>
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
      catch{localStatus.textContent='本地交接失败，请在图片编辑中手动添加。';}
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
