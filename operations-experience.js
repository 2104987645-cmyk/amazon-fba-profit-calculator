(function(root){
  'use strict';
  const categories={
    selection:'选品研究', ads:'广告投放', listing:'Listing优化',
    keywords:'关键词', fba:'FBA物流', inventory:'库存管理',
    compliance:'合规与绩效', brand:'品牌与评价', promotions:'促销增长',
    finance:'利润与财税', tools:'工具与自动化', review:'运营复盘'
  };
  const normalize=s=>String(s||'').normalize('NFKC').toLowerCase().trim();
  function matches(entry,query){
    const hay=normalize([categories[entry.category],entry.question,entry.answer,entry.action,...(entry.tags||[])].join(' '));
    return normalize(query).split(/\s+/).filter(Boolean).every(word=>hay.includes(word));
  }
  const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  let unlockedRows=null;
  async function decrypt(password){
    if(!root.crypto?.subtle)throw new Error('请在 HTTPS 页面中使用解锁功能。');
    const response=await fetch(new URL('operations-experience-encrypted.json?v=pack1',document.baseURI));
    if(!response.ok)throw new Error('加密内容加载失败，请重试。');
    const payload=await response.json();
    if(payload.version!==1||payload.iterations!==600000)throw new Error('加密内容格式错误。');
    const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:decode(payload.salt),iterations:payload.iterations,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);
    let plain;
    try{plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(payload.iv)},key,decode(payload.ciphertext));}
    catch(e){throw new Error('密码不正确或内容已损坏。');}
    const rows=JSON.parse(new TextDecoder().decode(plain));
    if(!Array.isArray(rows))throw new Error('内容格式错误。');
    if(payload.editorKey||payload.packs){
      const editor=payload.editorKey;
      if(!editor||editor.version!==1||!Array.isArray(payload.packs))throw new Error('扩展内容格式错误。');
      const aad=s=>new TextEncoder().encode(s);
      const privateBytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(editor.iv),additionalData:aad('operations-editor-key-v1')},key,decode(editor.privateCiphertext));
      const privateKey=await crypto.subtle.importKey('pkcs8',privateBytes,{name:'RSA-OAEP',hash:'SHA-256'},false,['decrypt']);
      new Uint8Array(privateBytes).fill(0);
      for(const pack of payload.packs){
        if(pack.version!==1)throw new Error('扩展内容格式错误。');
        const raw=await crypto.subtle.decrypt({name:'RSA-OAEP'},privateKey,decode(pack.wrappedKey));
        const packKey=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
        new Uint8Array(raw).fill(0);
        const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(pack.iv),additionalData:aad('operations-experience-pack-v1')},packKey,decode(pack.ciphertext));
        const extra=JSON.parse(new TextDecoder().decode(bytes));
        if(!Array.isArray(extra))throw new Error('扩展内容格式错误。');
        rows.push(...extra);
      }
    }
    return rows;
  }
  function mount(host){
    const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
    const page=el('section','experience-page');
    const back=el('a','experience-back','← 返回运营资料中心');back.href='#/knowledge';
    const hero=el('header','experience-hero');
    hero.append(el('p','experience-kicker','OPERATIONS Q&A'),el('h1','','运营经验问答库'),el('p','','按运营环节查找问题、判断思路和实践建议。经验适用性需结合站点与实际情况判断。'));
    const content=el('div');page.append(back,hero,content);host.replaceChildren(page);
    function gate(){
      content.replaceChildren();
      const form=el('form','experience-lock');
      form.append(el('h2','','输入访问密码'),el('p','','输入密码后即可查看和搜索问答。刷新页面后需要重新解锁。'));
      const input=el('input','experience-search');input.type='password';input.autocomplete='current-password';input.required=true;input.placeholder='访问密码';input.setAttribute('aria-label','运营经验库访问密码');
      const submit=el('button','','解锁问答');submit.type='submit';
      const status=el('p','experience-count');status.setAttribute('role','status');
      form.append(input,submit,status);content.append(form);
      form.onsubmit=async event=>{
        event.preventDefault();submit.disabled=true;status.textContent='正在解锁…';
        try{unlockedRows=await decrypt(input.value);input.value='';show();}
        catch(e){status.textContent=e.message||'解锁失败，请重试。';submit.disabled=false;}
      };
    }
    function show(){
      content.replaceChildren();
      const lock=el('button','experience-lock-button','锁定问答库');lock.type='button';lock.onclick=()=>{unlockedRows=null;gate();};
      const search=el('input','experience-search');search.type='search';search.placeholder='搜索问题、关键词或实践建议，例如 CPC、仓储';search.setAttribute('aria-label','搜索运营经验问答');
      const filters=el('nav','experience-filters');filters.setAttribute('aria-label','问答分类');
      const count=el('p','experience-count');count.setAttribute('aria-live','polite');
      const list=el('div','experience-list'),pager=el('nav','experience-pager');pager.setAttribute('aria-label','问答分页');
      let category='all',current=1;const size=20,buttons=[];
      function render(){
        if(!unlockedRows)return;
        buttons.forEach(([id,b])=>b.setAttribute('aria-pressed',String(id===category)));
        const found=unlockedRows.filter(e=>(category==='all'||e.category===category)&&matches(e,search.value));
        const pages=Math.max(1,Math.ceil(found.length/size));current=Math.min(current,pages);
        count.textContent='共 '+found.length+' 条问答'+(found.length?' · 第 '+current+' / '+pages+' 页':'');
        list.replaceChildren();pager.replaceChildren();
        for(const e of found.slice((current-1)*size,current*size)){
          const card=el('details','experience-card'),summary=el('summary');
          summary.append(el('span','experience-tag',categories[e.category]||'其他'),el('strong','',e.question));
          const body=el('div','experience-answer');body.append(el('p','',e.answer));
          if(e.action)body.append(el('p','experience-action','实践建议：'+e.action));
          card.append(summary,body);list.append(card);
        }
        if(!found.length)list.append(el('p','experience-count','没有匹配内容，请更换关键词或分类。'));
        if(pages>1){
          const move=(label,disabled,n)=>{const b=el('button','',label);b.type='button';b.disabled=disabled;b.onclick=()=>{current=n;render();page.scrollIntoView({block:'start',behavior:'smooth'});};pager.append(b);};
          move('上一页',current===1,current-1);pager.append(el('span','',current+' / '+pages));move('下一页',current===pages,current+1);
        }
      }
      function addFilter(id,label){const b=el('button','',label);b.type='button';b.onclick=()=>{category=id;current=1;render();};buttons.push([id,b]);filters.append(b);}
      addFilter('all','全部');
      for(const [id,label] of Object.entries(categories)){const n=unlockedRows.filter(e=>e.category===id).length;if(n)addFilter(id,label+' · '+n);}
      search.oninput=()=>{current=1;render();};
      content.append(lock,search,filters,count,list,pager);render();
    }
    if(unlockedRows)show();else gate();
  }
  root.OperationsExperience={mount,matches,categories};
})(globalThis);
