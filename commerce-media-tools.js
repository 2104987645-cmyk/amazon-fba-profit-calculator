(function(root){
'use strict';
const MAX=16000000, $=(el,s)=>el.querySelector(s);
function safeUrl(value,base){
 try{if(!value||!value.trim())return null;const u=new URL(value,base);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
function extract(html,base){
 const t=document.createElement('template');t.innerHTML=html;
 const found=new Set();
 for(const el of t.content.querySelectorAll('img,meta[property="og:image"],meta[name="twitter:image"]')){
  for(const attr of ['data-original','data-src','src','content','data-ks-lazyload']){
   const value=el.getAttribute(attr);if(!value)continue;
   const url=safeUrl(value,base);if(url)found.add(url);
  }
  for(const part of (el.getAttribute('srcset')||'').split(',')){
   const url=safeUrl(part.trim().split(/\s+/)[0],base);if(url)found.add(url);
  }
  if(found.size>=200)break;
 }
 return [...found].slice(0,200);
}
function save(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function blobOf(canvas,type='image/png'){return new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('图片编码失败')),type));}
async function image(file){
 if(!/^image\/(png|jpeg|webp|bmp|gif)$/i.test(file.type))throw Error('请选择 PNG、JPEG、WebP、BMP 或 GIF 图片');
 const bitmap=await createImageBitmap(file);
 if(bitmap.width*bitmap.height>MAX){bitmap.close();throw Error('图片超过 1600 万像素，请先缩小');}
 return bitmap;
}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
let tesseractLoad;
function loadOCR(){
 if(root.Tesseract)return Promise.resolve(root.Tesseract);
 if(!tesseractLoad)tesseractLoad=new Promise((ok,no)=>{
  const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  s.onload=()=>root.Tesseract?ok(root.Tesseract):no(Error('识别组件加载失败'));
  s.onerror=()=>{s.remove();no(Error('识别组件加载失败'));};document.head.append(s);
 }).catch(e=>{tesseractLoad=null;throw e;});
 return tesseractLoad;
}
function maskFor(bitmap,notify){
 return new Promise((ok,no)=>{
  const sample=canvas(320,320),ctx=sample.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#fff';ctx.fillRect(0,0,320,320);ctx.drawImage(bitmap,0,0,320,320);
  const worker=new Worker(new URL('cutout-worker.js?v=14',document.baseURI));
  const finish=(err,value)=>{clearTimeout(timer);worker.terminate();err?no(err):ok(value);};
  const timer=setTimeout(()=>finish(Error('抠图超时，请检查网络')),120000);
  worker.onerror=()=>finish(Error('抠图组件加载失败'));
  worker.onmessage=({data})=>{
   if(data.progress){notify('AI 抠图 '+data.progress+'%');return;}
   if(!data.mask)return finish(Error('模型处理失败'));
   sample.width=320;sample.height=320;
   const pixels=ctx.createImageData(320,320);
   for(let i=0;i<data.mask.length;i++){pixels.data[4*i]=255;pixels.data[4*i+1]=255;pixels.data[4*i+2]=255;pixels.data[4*i+3]=data.mask[i];}
   ctx.putImageData(pixels,0,0);finish(null,sample);
  };
  worker.postMessage(ctx.getImageData(0,0,320,320).data);
 });
}
function mount(host){
 if($(host,'.commerce-media-suite'))return;
 const suite=document.createElement('div');suite.className='commerce-media-suite';
 suite.innerHTML='<section class="cm-card" id="cm-collect"><h2>授权页面图片整理</h2><p>将有权使用的网页 HTML 或图片地址粘贴到下方，提取图片链接。需要登录的页面请自行保存 HTML 内容。本站不会绕过登录或自动抓取平台。</p><label>原页面地址（用于补全相对路径）<input data-base type="url" placeholder="https://…"></label><label>HTML 或每行一个图片链接<textarea data-html rows="4" placeholder="粘贴 HTML 或图片地址"></textarea></label><div class="cm-actions"><button data-fetch>尝试读取公开页面</button><button data-extract>提取链接</button><button data-list disabled>导出链接 TXT</button></div><p data-collect-status role="status"></p><div data-results class="cm-results"></div></section>'+
 '<section class="cm-card" id="cm-white"><h2>商品白底图工作室</h2><p>本地处理图片。透明图可直接铺白底，普通照片可选 AI 抠图。首次使用 AI 会下载模型，边缘请人工检查。</p><input data-white-files type="file" accept="image/png,image/jpeg,image/webp,image/bmp,image/gif" multiple><label>处理方式<select data-mode><option value="white">直接铺白底（适合透明图）</option><option value="ai">AI 提取主体并铺白底</option></select></label><div class="cm-actions"><button data-white-run>生成白底图</button></div><p data-white-status role="status"></p><div data-white-results class="cm-results"></div></section>'+
 '<section class="cm-card" id="cm-ocr"><h2>图片文字提取</h2><p>识别中文与英文型号、规格和警示语。首次使用需下载识别组件及语言包，图片在浏览器内处理。识别结果请核对。</p><input data-ocr-file type="file" accept="image/png,image/jpeg,image/webp,image/bmp,image/gif"><div class="cm-actions"><button data-ocr-run>识别文字</button><button data-copy disabled>复制</button><button data-text disabled>导出 TXT</button></div><p data-ocr-status role="status"></p><textarea data-ocr-output rows="8" aria-label="识别文字，可修改" placeholder="识别结果会显示在这里"></textarea></section>';
 host.append(suite);
 const q=s=>$(suite,s),cs=q('[data-collect-status]'),results=q('[data-results]');let urls=[],imported=[];
 q('[data-fetch]').onclick=async()=>{
  const value=q('[data-base]').value.trim(),item=root.ProductImagesUI?.identify(value);
  if(!item||!item.url.startsWith('https://')){cs.textContent='请填写有效的 HTTPS 淘宝、天猫或拼多多商品地址。';return;}
  const btn=q('[data-fetch]');btn.disabled=true;cs.textContent='尝试读取公开页面…';
  try{
   const response=await fetch(item.url,{credentials:'omit',signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw Error('HTTP');const html=await response.text();
   if(html.length>5000000)throw Error('页面过大');
   q('[data-html]').value=html; q('[data-extract]').click();
  }catch{cs.textContent='平台可能限制跨域或要求登录。请自行保存授权页面 HTML 后粘贴，或使用上方第三方工具。';}
  finally{btn.disabled=false;}
 };
 q('[data-extract]').onclick=()=>{
  results.replaceChildren();urls=[];q('[data-list]').disabled=true;
  const input=q('[data-html]').value.trim(),base=safeUrl(q('[data-base]').value);
  if(!input){cs.textContent='请粘贴 HTML 或图片地址。';return;}
  try{
   urls=input.includes('<')?extract(input,base||undefined):[...new Set(input.split(/\s+/).map(v=>safeUrl(v,base||undefined)).filter(Boolean))].slice(0,200);
   for(const url of urls){
    const row=document.createElement('div'),a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=url;row.append(a);
    const add=document.createElement('button');add.textContent='导入白底图';add.onclick=async()=>{
     add.disabled=true;try{
      const response=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw Error();const blob=await response.blob();
      if(!/^image\/(png|jpeg|webp|bmp|gif)$/i.test(blob.type)||blob.size>25000000)throw Error();
      if(imported.length>=12){cs.textContent='已导入 12 张，请处理后刷新页面再继续。';return;}
      imported.push(new File([blob],'采集图片-'+(imported.length+1)+'.'+(blob.type.split('/')[1]||'png'),{type:blob.type}));
      add.textContent='已导入';q('[data-white-status]').textContent='已导入 '+imported.length+' 张，可选择处理方式并生成。';
     }catch{add.disabled=false;cs.textContent='图片服务器不允许读取，请打开原图保存后上传。';}
    };row.append(add);results.append(row);
   }
   cs.textContent=urls.length?'找到 '+urls.length+' 个链接。点击查看原图。':'未找到有效图片地址；相对路径需要填写原页面地址。';
   q('[data-list]').disabled=!urls.length;
  }catch{cs.textContent='无法解析，请检查内容。';}
 };
 q('[data-list]').onclick=()=>save(new Blob([urls.join('\n')],{type:'text/plain;charset=utf-8'}),'商品图片链接.txt');
 const ws=q('[data-white-status]'),wr=q('[data-white-results]');
 q('[data-white-run]').onclick=async()=>{
  const files=[...q('[data-white-files]').files,...imported];if(!files.length||files.length>12){ws.textContent='请选择 1 至 12 张图片。';return;}
  const btn=q('[data-white-run]'),mode=q('[data-mode]').value;btn.disabled=true;wr.replaceChildren();let done=0;
  try{
   for(const file of files){
    let bmp;
    try{
     ws.textContent='处理 '+(done+1)+' / '+files.length+' · '+file.name;
     bmp=await image(file);const c=canvas(bmp.width,bmp.height),ctx=c.getContext('2d');
     ctx.drawImage(bmp,0,0);
     if(mode==='ai'){
      const mask=await maskFor(bmp,msg=>{ws.textContent=file.name+' · '+msg;});
      ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0,c.width,c.height);ctx.globalCompositeOperation='source-over';
     }
     ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.globalCompositeOperation='source-over';
     const blob=await blobOf(c),name=file.name.replace(/\.[^.]+$/,'')+'-白底.png';
     const row=document.createElement('div'),b=document.createElement('button');b.textContent='下载 '+name;b.onclick=()=>save(blob,name);row.append(b);
     const edit=document.createElement('button');edit.textContent='继续编辑';edit.onclick=async()=>{
      try{await root.MaterialHandoff.put(new File([blob],name,{type:'image/png'}));location.hash='#/photo-editor';}
      catch{ws.textContent='本地传递失败，请下载后在编辑器添加。';}
     };row.append(edit);wr.append(row);
    }catch(e){const row=document.createElement('p');row.textContent=file.name+' · '+e.message;wr.append(row);}
    finally{bmp?.close();done++;}
   }
   ws.textContent='处理完成，请逐张下载或继续编辑。';
  }finally{btn.disabled=false;}
 };
 const os=q('[data-ocr-status]'),out=q('[data-ocr-output]');
 const update=()=>{q('[data-copy]').disabled=q('[data-text]').disabled=!out.value.trim();};
 out.oninput=update;
 q('[data-ocr-run]').onclick=async()=>{
  const f=q('[data-ocr-file]').files[0];if(!f){os.textContent='请先选择图片。';return;}
  const btn=q('[data-ocr-run]');btn.disabled=true;let worker,bmp;
  try{
   bmp=await image(f);const c=canvas(bmp.width,bmp.height);c.getContext('2d').drawImage(bmp,0,0);
   os.textContent='加载识别组件和语言包…';const T=await loadOCR();
   worker=await T.createWorker('eng+chi_sim',1,{workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1',logger:m=>{if(m.status==='recognizing text')os.textContent='识别中 '+Math.round(m.progress*100)+'%';}});
   const result=await worker.recognize(c);out.value=result.data.text.trim();update();os.textContent=out.value?'识别完成，请核对文字。':'未识别到文字，请尝试更清晰的图片。';
  }catch{os.textContent='识别失败，请检查网络或换用清晰图片重试。';}
  finally{bmp?.close();if(worker)await worker.terminate();btn.disabled=false;}
 };
 q('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(out.value);os.textContent='已复制。';}catch{out.focus();out.select();os.textContent='请手动复制选中的文字。';}};
 q('[data-text]').onclick=()=>save(new Blob([out.value],{type:'text/plain;charset=utf-8'}),'图片文字.txt');
 try{const target=sessionStorage.getItem('cm-focus');sessionStorage.removeItem('cm-focus');if(['cm-collect','cm-white','cm-ocr'].includes(target))requestAnimationFrame(()=>$(suite,'#'+target)?.scrollIntoView({block:'start'}));}catch{}
}
function attach(){
 const product=document.querySelector('.product-images-page');if(product)mount(product);
 const editor=document.querySelector('.photo-editor .photo-toolbar');
 if(editor&&!$(editor,'[data-cm-link]')){
  const a=document.createElement('a');a.dataset.cmLink='';a.className='cm-editor-link';a.href='#/product-images';a.textContent='白底图 / 文字提取';
  a.onclick=()=>{try{sessionStorage.setItem('cm-focus','cm-white');}catch{}};
  editor.append(a);
 }
}
root.addEventListener('workbench:route-ready',attach);
if(document.readyState!=='loading')attach();
})(window);