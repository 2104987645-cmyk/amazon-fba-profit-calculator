(function(){
  'use strict';
  function save(blob,name){
    const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(u),30000);
  }
  function mount(host){
    host.className='route-page material-page';
    host.innerHTML=`<header class="material-head"><small>图片与设计</small><h1>素材提取</h1><p>识别分享链接，预览和处理有权使用的图片、视频。</p></header>
    <section class="material-card"><h2>分享链接</h2>
      <label>粘贴链接或分享文字<textarea data-link rows="3" placeholder="支持 YouTube、TikTok、抖音、小红书、X、Instagram、B站"></textarea></label>
      <p data-platform role="status">等待输入链接</p>
      <label class="material-check"><input type="checkbox" data-rights> 我拥有该素材或已获得使用及保存授权</label>
      <div data-admin hidden><label>解析服务访问令牌<input type="password" data-token autocomplete="off"></label></div>
      <button data-parse disabled>解析并预览</button>
      <p data-status role="status" aria-live="polite"></p><div data-results class="material-results"></div>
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
      <p>在快捷指令中接收分享的 URL，编码后打开本站。链接会填入上方，解析需手动确认。</p>
      <details><summary>查看设置方法</summary><ol>
        <li>新建快捷指令，开启「在共享表单中显示」，输入类型选 URL 和文本。</li>
        <li>从输入提取 URL，使用「URL 编码」动作编码该链接。</li>
        <li>用「文本」动作填入下方地址，把编码结果插在末尾，再使用「打开 URL」。</li>
      </ol><input data-shortcut readonly aria-label="快捷指令网址前缀"><button data-copy>复制网址前缀</button><p data-copy-status></p></details>
    </section>`;
    const q=s=>host.querySelector(s),link=q('[data-link]'),status=q('[data-status]'),localStatus=q('[data-local-status]');
    const extract=()=>{const match=link.value.match(/https:\/\/[^\s<>"'，。]+/i);return match?MaterialHandoff.identify(match[0]):null;};
    let file=null,objectUrl=null,recording=null;
    const staticSite=location.hostname.endsWith('.github.io');
    function update(){
      const info=extract();
      q('[data-platform]').textContent=info?'已识别 · '+info.platform:'请输入支持平台的 HTTPS 分享链接';
      q('[data-parse]').disabled=!info||!q('[data-rights]').checked||staticSite;
    }
    if(!staticSite)q('[data-admin]').hidden=false;
    else status.textContent='当前为静态页面。链接解析需要配置后端；本地上传和编辑仍可使用。';
    link.oninput=update;q('[data-rights]').onchange=update;
    const query=new URLSearchParams(location.hash.split('?')[1]||'');
    if(query.has('url'))link.value=query.get('url');
    update();
    q('[data-parse]').onclick=async()=>{
      const info=extract(),token=q('[data-token]').value.trim();
      if(!info||!q('[data-rights]').checked||!token){status.textContent='请确认授权并填写访问令牌。';return;}
      if(!confirm('解析会将链接发送给 EasyDown，可能产生费用。继续吗？'))return;
      const button=q('[data-parse]');button.disabled=true;q('[data-results]').replaceChildren();status.textContent='正在解析…';
      try{
        const r=await fetch('api/material/parse',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({url:info.url,authorized:true})});
        if(!r.headers.get('content-type')?.includes('application/json'))throw Error('解析后端未连接。');
        const data=await r.json();if(!r.ok)throw Error(data.error||'解析失败');
        for(const item of data.media||[]){
          let url;try{url=new URL(item.url);if(url.protocol!=='https:'||url.username||url.password)continue;}catch{continue;}
          const card=document.createElement('div'),media=document.createElement(item.type==='video'?'video':'img');
          media.src=url.href;media.referrerPolicy='no-referrer';if(item.type==='video'){media.controls=true;media.preload='metadata';}else media.alt='素材预览';
          const a=document.createElement('a');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='打开素材以保存';
          card.append(media,a);q('[data-results]').append(card);
        }
        status.textContent=q('[data-results]').childElementCount?'预览已返回。打开素材后可按浏览器提示保存。':'未返回可用的图片或视频。';
      }catch(e){status.textContent=e.message+' 请先核对账单再重试。';}
      finally{update();}
    };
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
    const prefix=location.origin+location.pathname+'#/material?url=';
    q('[data-shortcut]').value=prefix;
    q('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(prefix);q('[data-copy-status]').textContent='已复制。';}catch{q('[data-copy-status]').textContent='请手动复制上方地址。';}};
    const cleanup=()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);if(recording&&recording.state!=='inactive')recording.stop();window.removeEventListener('hashchange',cleanup);};
    window.addEventListener('hashchange',cleanup);
  }
  window.MaterialExtractUI={mount};
})();
