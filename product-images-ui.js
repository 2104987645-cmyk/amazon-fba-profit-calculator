(function(root){
  'use strict';
  const tools=[
    {name:'妙手 ERP',type:'跨境 ERP',scope:'支持淘宝商品采集；拼多多采集方式及图片单独导出需在账户内确认。',url:'https://erp.91miaoshou.com/',icon:'images'},
    {name:'店小秘 ERP',type:'跨境 ERP',scope:'提供商品采集和刊登功能；淘宝、拼多多的图片及 SKU 导出能力需实测。',url:'https://www.dianxiaomi.com/',icon:'link'},
    {name:'甩手工具箱 · 图片复制',type:'电脑软件',scope:'淘宝等平台的商品图片导出，拼多多适配请在软件内确认。',url:'https://shuaishou.com/services/Service.aspx?id=39',icon:'download'},
    {name:'鸿思特电商图片下载',type:'电脑软件',scope:'厂商标注支持淘宝、拼多多主图、SKU 图和详情图。',url:'https://niutou.net/down/',icon:'images'},
    {name:'拼多多图片下载 · AiPrice',type:'Chrome 扩展',scope:'扩展介绍标注支持淘宝、拼多多图片及视频下载。',url:'https://chromewebstore.google.com/detail/paohignjnappoilokieoalpjdfmjhdka?hl=zh-CN',icon:'puzzle'},
    {name:'AliPrice 商品图片工具',type:'Chrome 扩展',scope:'在商品页面批量下载图片、导出图片链接。',url:'https://chromewebstore.google.com/detail/dplfimmieenjckcfkmnakdbamgijenmm?hl=zh-CN',icon:'link'}
  ];
  const icons={
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    images:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 4-6 4 6"/>',
    puzzle:'<path d="M4 8h5V5a3 3 0 0 1 6 0v3h5v5h-3a3 3 0 0 0 0 6h3v2H4v-7h3a3 3 0 0 0 0-6H4z"/>',
    link:'<path d="m10 14 4-4m-6 6-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 1 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0"/>'
  };
  function identify(value){
    try{
      const u=new URL(value.trim());
      if(!['https:','http:'].includes(u.protocol)||u.username||u.password||u.port||value.length>4096)return null;
      const h=u.hostname.toLowerCase(),match=domains=>domains.some(d=>h===d||h.endsWith('.'+d));
      if(match(['taobao.com','tb.cn','tmall.com','m.tb.cn']))return {platform:'淘宝 / 天猫',url:u.href};
      if(match(['pinduoduo.com','yangkeduo.com','pdd.cn']))return {platform:'拼多多',url:u.href};
    }catch{}
    return null;
  }
  function mount(host){
    host.className='route-page product-images-page';
    host.innerHTML=`<header class="pi-hero"><span>图片与设计</span><h1>商品图片采集</h1><p>整理淘宝、拼多多商品链接，选择第三方工具下载有授权的商品图片。</p></header>
    <section class="pi-card"><h2>准备商品链接</h2><p>粘贴商品网址，识别平台后可打开商品页或复制链接。</p>
      <form data-form><label for="pi-url">商品链接</label><div class="pi-input"><input id="pi-url" type="url" placeholder="https://item.taobao.com/… 或拼多多商品链接" required><button type="submit">识别链接</button></div></form>
      <div class="pi-result" data-result hidden><strong data-platform></strong><a data-open target="_blank" rel="noopener noreferrer">打开商品页 ↗</a><button type="button" data-copy>复制链接</button></div>
      <p data-status role="status" aria-live="polite"></p>
    </section>
    <section class="pi-card"><h2>第三方采集工具</h2><p>软件和扩展在各自页面使用。扩展安装后打开商品页，再点击扩展下载。</p>
      <div class="pi-grid">${tools.map((t,i)=>`<a class="pi-tool" href="${t.url}" target="_blank" rel="noopener noreferrer"><span class="pi-icon pi-color-${i%4}"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[t.icon]}</svg></span><span class="pi-tool-copy"><small>${t.type}</small><strong>${t.name}</strong><span>${t.scope}</span></span><span class="pi-arrow" aria-hidden="true">↗</span></a>`).join('')}</div>
      <p class="pi-note">工具支持范围、收费和登录要求以第三方页面为准。本站不会自动抓取图片，也不会向第三方发送你粘贴的链接。</p>
    </section>
    <section class="pi-card"><h2>下载后继续编辑</h2><p>选择已保存到本地的图片，直接转入工作台图片编辑器。</p>
      <label class="pi-file">选择图片<input type="file" data-file accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"></label>
      <p data-file-status role="status"></p>
    </section>`;
    const q=s=>host.querySelector(s),input=q('#pi-url'),result=q('[data-result]'),status=q('[data-status]');
    input.addEventListener('input',()=>{result.hidden=true;status.textContent='';});
    q('[data-form]').onsubmit=e=>{
      e.preventDefault();const item=identify(input.value);result.hidden=!item;
      if(!item){status.textContent='请输入淘宝、天猫或拼多多的有效商品网址。';return;}
      q('[data-platform]').textContent=item.platform;q('[data-open]').href=item.url;status.textContent='已识别平台。请确认打开的是目标商品页。';
    };
    q('[data-copy]').onclick=async()=>{
      const item=identify(input.value);if(!item)return;
      try{await navigator.clipboard.writeText(item.url);status.textContent='链接已复制。';}
      catch{input.focus();input.select();status.textContent='无法自动复制，请手动复制选中的链接。';}
    };
    q('[data-file]').onchange=async e=>{
      const file=e.target.files[0],s=q('[data-file-status]');if(!file)return;
      if(!/^image\/(png|jpeg|webp|gif|bmp)$/i.test(file.type)){s.textContent='请选择 PNG、JPEG、WebP、GIF 或 BMP 图片。';return;}
      try{
        if(!root.MaterialHandoff)throw Error('图片编辑连接未就绪');
        await root.MaterialHandoff.put(file);location.hash='#/photo-editor';
      }catch{ s.textContent='无法转入编辑器，请在图片编辑中手动添加。'; }
    };
  }
  root.ProductImagesUI={mount,identify};
})(window);
