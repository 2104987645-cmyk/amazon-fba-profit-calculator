(function(root){
  'use strict';
  const languages={auto:'自动识别',zh:'中文',en:'英语',de:'德语',fr:'法语',es:'西班牙语',ja:'日语',it:'意大利语',pt:'葡萄牙语'};
  const providers={google:{name:'Google 翻译',url:'https://translate.google.com/'},youdao:{name:'有道翻译',url:'https://fanyi.youdao.com/'},baidu:{name:'百度翻译',url:'https://fanyi.baidu.com/'}};
  function destination(provider,text,source,target){
    if(!providers[provider]||!Object.hasOwn(languages,source)||!Object.hasOwn(languages,target)||target==='auto') throw Error('无效选项');
    const url=new URL(providers[provider].url);
    if(provider==='google'&&text.trim()){
      url.searchParams.set('sl',source==='zh'?'zh-CN':source);
      url.searchParams.set('tl',target==='zh'?'zh-CN':target);
      url.searchParams.set('text',text);
      url.searchParams.set('op','translate');
    }
    return url.href;
  }
  function mount(host){
    host.innerHTML='<section class="st-panel st-translation"><h2>跨境翻译工具</h2><p>翻译商品标题、五点描述和客户沟通文字。选择平台后在其网站查看译文。</p>'+
      '<div class="st-fields"><label class="st-field"><span>原文语言</span><select class="st-lang-from"></select></label>'+
      '<label class="st-field"><span>目标语言</span><select class="st-lang-to"></select></label>'+
      '<label class="st-field"><span>翻译平台</span><select class="st-provider"></select></label></div>'+
      '<label class="st-field st-translation-text"><span>待翻译文字</span><textarea rows="7" placeholder="粘贴商品文案或客户消息"></textarea></label>'+
      '<div class="st-actions"><button class="st-secondary st-copy" type="button">复制原文</button>'+
      '<a class="st-primary st-open" target="_blank" rel="noopener noreferrer">打开翻译平台 ↗</a></div>'+
      '<p class="st-translation-status" role="status"></p><p class="st-muted">Google 可带入文字和语言。使用有道或百度时，请复制原文并在平台选择语言。打开平台会将输入内容交给所选服务处理，请勿填写敏感信息。</p></section>';
    const q=s=>host.querySelector(s);
    const from=q('.st-lang-from'),to=q('.st-lang-to'),provider=q('.st-provider'),input=q('textarea'),open=q('.st-open'),copy=q('.st-copy'),status=q('.st-translation-status');
    function options(el,items){for(const [value,label] of Object.entries(items)){const opt=document.createElement('option');opt.value=value;opt.textContent=label;el.append(opt);}}
    options(from,languages);options(to,Object.fromEntries(Object.entries(languages).filter(([k])=>k!=='auto')));
    options(provider,Object.fromEntries(Object.entries(providers).map(([k,v])=>[k,v.name])));
    to.value='en';
    function update(){
      const p=provider.value;
      from.disabled=to.disabled=p!=='google';
      open.href=destination(p,input.value,from.value,to.value);
      open.textContent='打开 '+providers[p].name+' ↗';
      status.textContent=p==='google'?'文字将带入 Google 翻译。':'请复制原文，打开平台后粘贴。';
    }
    for(const el of [from,to,provider,input]) el.addEventListener('input',update);
    for(const el of [from,to,provider]) el.addEventListener('change',update);
    copy.addEventListener('click',async()=>{
      if(!input.value.trim()){status.textContent='请先输入文字。';input.focus();return;}
      try{await navigator.clipboard.writeText(input.value);status.textContent='原文已复制。';}
      catch(_){input.focus();input.select();status.textContent='请按 Ctrl+C 或 Command+C 复制选中的文字。';}
    });
    update();
  }
  const api={destination,mount};
  if(typeof module==='object'&&module.exports) module.exports=api;
  root.SellerTranslation=api;
})(globalThis);
