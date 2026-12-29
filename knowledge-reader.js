(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.KnowledgeReader=api;
})(globalThis,function(){return (function readerFactory(groups){
  'use strict';
  const compact=s=>String(s||'').replace(/\s+/g,'').toLowerCase();
  function textOf(items){return items.map(x=>(x.str||'')+(x.hasEOL?'\n':'')).join('');}
  function parseContents(pages){
    const entries=[];let last=0;
    for(let p=0;p<Math.min(25,pages.length);p++){
      const found=[];
      for(const line of pages[p].split('\n')){
        const m=line.match(/^\s*(.+?)\.{3,}\s*(\d+)\s*$/);
        if(m&&m[1].trim().length>1)found.push({title:m[1].trim(),printed:Number(m[2])});
      }
      if(found.length>=2){entries.push(...found);last=p+1;}
      else if(entries.length)break;
    }
    if(!entries.length)return [];
    const first=entries.find(x=>/第[一二三四五六七八九十\d]+章/.test(x.title));
    if(!first)return [];
    const start=pages.findIndex((s,i)=>i>=last&&compact(s).includes(compact(first.title)));
    if(start<0)return [];
    const offset=start+1-first.printed;
    return entries.map(x=>({...x,page:x.printed+offset})).filter(x=>x.page>=1&&x.page<=pages.length);
  }
  function matchPage(text,query){
    const q=compact(query);if(!q)return null;
    let normalized='',positions=[];
    for(let i=0;i<text.length;i++)if(!/\s/.test(text[i])){normalized+=text[i].toLowerCase();positions.push(i);}
    const at=normalized.indexOf(q);if(at<0)return null;
    const start=positions[at],end=positions[Math.min(positions.length-1,at+q.length-1)]+1;
    return {before:text.slice(Math.max(0,start-36),start).replace(/\s+/g,' '),match:text.slice(start,end).replace(/\s+/g,' '),after:text.slice(end,end+55).replace(/\s+/g,' ')};
  }
  function candidatePages(index,query,total){
    const chars=Array.from(compact(query));if(!chars.length)return [];
    const keys=chars.length===1?chars:[...new Set(chars.slice(0,-1).map((c,i)=>c+chars[i+1]))];
    const lists=keys.map(k=>Object.prototype.hasOwnProperty.call(index,k)?index[k]:[]).sort((a,b)=>a.length-b.length);
    if(!lists.length||!lists[0].length)return [];
    const rest=lists.slice(1).map(a=>new Set(a));
    return lists[0].filter(n=>n>=1&&n<=total&&rest.every(set=>set.has(n)));
  }
  function searchTopics(query='',category=''){
    const q=compact(query);
    return groups.flatMap(([group,items])=>items.map(([title,principle,steps,caution])=>({group,title,principle,steps:steps.split('|'),caution})))
      .filter(x=>(!category||x.group===category)&&(!q||compact([x.group,x.title,x.principle,...x.steps,x.caution].join(' ')).includes(q)));
  }
  function mount(host){
    const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
    const link=(label,href)=>{const n=el('a','kr-link',label);n.href=href;return n;};
    const page=el('section','kr-page'),crumb=el('nav','kr-crumb');
    crumb.setAttribute('aria-label','当前位置');crumb.append(link('运营资料中心','#/knowledge'),el('span','',' / 高阶运营知识库'));
    const hero=el('header','kr-hero');hero.append(el('p','kr-kicker','AMAZON KNOWLEDGE LIBRARY'),el('h1','','高阶运营知识库'),el('p','','查阅站内专题，或搜索训练笔记并逐页阅读。'));
    const tabs=el('nav','kr-tabs');tabs.setAttribute('aria-label','知识库视图');
    const topicsTab=el('button','kr-tab','站内专题'),localTab=el('button','kr-tab','完整笔记');
    topicsTab.type=localTab.type='button';tabs.append(topicsTab,localTab);
    const topics=el('section','kr-panel'),local=el('section','kr-panel');
    let current='topics';
    function switchTab(which){current=which;topics.hidden=which!=='topics';local.hidden=which!=='local';topicsTab.setAttribute('aria-pressed',String(which==='topics'));localTab.setAttribute('aria-pressed',String(which==='local'));}
    topicsTab.onclick=()=>switchTab('topics');localTab.onclick=()=>switchTab('local');
    const importShortcut=el('button','kr-hero-action','查看在线笔记');importShortcut.type='button';importShortcut.onclick=()=>switchTab('local');hero.append(importShortcut);
    const topicSearch=el('input','kr-search');topicSearch.type='search';topicSearch.placeholder='搜索 CPC、关键词、售后等';topicSearch.setAttribute('aria-label','搜索站内专题');
    const cats=el('nav','kr-cats');cats.setAttribute('aria-label','专题分类');
    const count=el('p','kr-muted');count.setAttribute('aria-live','polite');
    const topicGrid=el('div','kr-topic-grid');topics.append(topicSearch,cats,count,topicGrid);
    let category='';const catButtons=[];
    for(const group of ['',...groups.map(x=>x[0])]){
      const b=el('button','kr-chip',group||'全部专题');b.type='button';b.onclick=()=>{category=group;renderTopics();};cats.append(b);catButtons.push([group,b]);
    }
    function renderTopics(){
      catButtons.forEach(([g,b])=>b.setAttribute('aria-pressed',String(g===category)));
      const found=searchTopics(topicSearch.value,category);count.textContent='共 '+found.length+' 个知识点';topicGrid.replaceChildren();
      for(const item of found){
        const card=el('details','kr-card'),summary=el('summary','kr-summary');
        summary.append(el('span','kr-tag',item.group),el('strong','',item.title));card.append(summary);
        const body=el('div','kr-body');body.append(el('p','',item.principle));
        const steps=el('ol');item.steps.forEach(s=>steps.append(el('li','',s)));
        body.append(steps,el('p','kr-caution',item.caution));card.append(body);topicGrid.append(card);
      }
      if(!found.length)topicGrid.append(el('p','kr-muted','没有匹配的专题，请换一个关键词。'));
    }
    topicSearch.oninput=renderTopics;
    const intro=el('div','kr-import');
    intro.append(el('h2','','亚马逊高阶训练营笔记'),el('p','','原页与清晰正文按页对照。通过目录、搜索或页码跳转时，两栏同步切换。'));
    const status=el('p','kr-muted');status.setAttribute('aria-live','polite');intro.append(status);local.append(intro);
    const reader=el('div','kr-reader');reader.hidden=true;local.append(reader);
    const side=el('aside','kr-side'),docArea=el('section','kr-doc');reader.append(side,docArea);
    const docTitle=el('h2','kr-doc-title'),pageControls=el('div','kr-controls');
    const prev=el('button','kr-secondary','上一页'),next=el('button','kr-secondary','下一页');
    const pageInput=el('input','kr-page-input');pageInput.type='number';pageInput.min='1';pageInput.setAttribute('aria-label','阅读页码');
    const pageLabel=el('span','kr-muted');[prev,next].forEach(b=>b.type='button');pageControls.append(prev,pageInput,pageLabel,next);
    const readingTools=el('div','kr-reading-tools');
    const splitMode=el('button','kr-secondary','双栏对照'),textMode=el('button','kr-secondary','仅正文'),imageMode=el('button','kr-secondary','仅原页');
    const smaller=el('button','kr-secondary','A−'),larger=el('button','kr-secondary','A+');
    const sizeLabel=el('span','kr-muted');[splitMode,textMode,imageMode,smaller,larger].forEach(b=>b.type='button');
    smaller.setAttribute('aria-label','缩小正文字号');larger.setAttribute('aria-label','放大正文字号');
    readingTools.append(splitMode,textMode,imageMode,smaller,larger,sizeLabel);
    const textBody=el('article','kr-reflow');textBody.setAttribute('aria-label','本页正文');
    const imageWrap=el('div','kr-image-wrap');imageWrap.hidden=true;
    const picture=el('img','kr-page-image');picture.alt='笔记原页';picture.hidden=true;
    const zoom=el('button','kr-secondary','放大原页 ↗');zoom.type='button';imageWrap.append(zoom,picture);
    picture.tabIndex=0;picture.setAttribute('role','button');picture.setAttribute('aria-label','打开原页大图');
    const expand=el('button','kr-secondary','展开阅读'),outline=el('button','kr-secondary','收起目录');
    expand.type=outline.type='button';readingTools.append(expand,outline);
    const ratioLabel=el('label','kr-ratio','原页宽度 '),ratio=el('input');ratio.type='range';ratio.min='30';ratio.max='70';ratio.value='50';ratio.setAttribute('aria-label','调整原页栏宽度');ratioLabel.append(ratio);readingTools.append(ratioLabel);
    const dialog=el('dialog','kr-original-dialog'),dialogBar=el('div','kr-dialog-bar'),dialogTitle=el('strong'),dialogImageArea=el('div','kr-dialog-image-area'),dialogImage=el('img','kr-dialog-image');
    const dialogPrev=el('button','kr-secondary','上一页'),dialogNext=el('button','kr-secondary','下一页'),minus=el('button','kr-secondary','−'),plus=el('button','kr-secondary','＋'),fit=el('button','kr-secondary','适应宽度'),close=el('button','kr-secondary','关闭');
    [dialogPrev,dialogNext,minus,plus,fit,close].forEach(b=>b.type='button');
    minus.setAttribute('aria-label','缩小原页');plus.setAttribute('aria-label','放大原页');
    const zoomLabel=el('span','kr-muted');dialogBar.append(dialogTitle,dialogPrev,dialogNext,minus,zoomLabel,plus,fit,close);dialogImageArea.append(dialogImage);dialog.append(dialogBar,dialogImageArea);page.append(dialog);
    let dialogZoom=100,dialogSeq=0;
    function setDialogZoom(v){dialogZoom=Math.max(50,Math.min(400,v));dialogImage.style.width=dialogZoom+'%';zoomLabel.textContent=dialogZoom+'%';}
    async function showOriginal(){
      const p=pageNumber,seq=++dialogSeq;dialogTitle.textContent='原始笔记 · 第 '+p+' 页';dialogPrev.disabled=p<=1;dialogNext.disabled=p>=meta.pages;dialogImage.removeAttribute('src');dialogImage.alt='原始笔记第 '+p+' 页';dialogImageArea.scrollTo(0,0);
      try{const encoded=await fetchJson('pages/'+pageId(p)+'-image.json');if(seq===dialogSeq)dialogImage.src='data:image/webp;base64,'+encoded;}catch(_){dialogTitle.textContent+=' · 加载失败，请重试';}
    }
    function openOriginal(){if(!meta)return;setDialogZoom(100);dialog.showModal();showOriginal();}
    zoom.onclick=openOriginal;picture.onclick=openOriginal;picture.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openOriginal();}};
    close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{dialogSeq++;});
    minus.onclick=()=>setDialogZoom(dialogZoom-25);plus.onclick=()=>setDialogZoom(dialogZoom+25);fit.onclick=()=>setDialogZoom(100);
    dialogPrev.onclick=()=>{jump(pageNumber-1);showOriginal();};dialogNext.onclick=()=>{jump(pageNumber+1);showOriginal();};
    ratio.oninput=()=>{panes.style.setProperty('--original-width',ratio.value+'fr');panes.style.setProperty('--text-width',(100-Number(ratio.value))+'fr');};
    expand.onclick=()=>{const on=reader.classList.toggle('kr-expanded');document.body.classList.toggle('kr-reading-open',on);expand.textContent=on?'退出展开':'展开阅读';};
    outline.onclick=()=>{const hidden=reader.classList.toggle('kr-no-outline');outline.textContent=hidden?'展开目录':'收起目录';};
    const escapeReader=e=>{if(e.key==='Escape'&&!dialog.open&&reader.classList.contains('kr-expanded'))expand.click();};
    document.addEventListener('keydown',escapeReader);
    const cleanup=new MutationObserver(()=>{if(!reader.isConnected){document.body.classList.remove('kr-reading-open');document.removeEventListener('keydown',escapeReader);cleanup.disconnect();}});
    cleanup.observe(document.body,{childList:true,subtree:true});
    const panes=el('div','kr-compare'),originalPane=el('section','kr-pane kr-original-pane'),textPane=el('section','kr-pane kr-text-pane');
    const originalHeading=el('h3','kr-pane-heading','原始笔记'),textHeading=el('h3','kr-pane-heading','清晰正文');
    originalPane.append(originalHeading,imageWrap);textPane.append(textHeading,textBody);panes.append(originalPane,textPane);
    docArea.append(docTitle,pageControls,readingTools,panes);
    const localSearch=el('input','kr-search');localSearch.type='search';localSearch.placeholder='搜索笔记全文';localSearch.setAttribute('aria-label','搜索笔记全文');
    const results=el('div','kr-results'),toc=el('div','kr-toc'),resultCount=el('p','kr-muted');
    side.append(localSearch,resultCount,results,el('h3','','文档目录'),toc);
    let meta=null,grams=null,pageNumber=1,viewSeq=0,searchSeq=0,timer=null,resultLimit=100;
    const textCache=new Map();
    let viewMode='split',fontSize=18,zoomed=false;
    try{const n=Number(localStorage.getItem('seller-notes-font-size'));if(n>=16&&n<=34&&n%2===0)fontSize=n;}catch(_){}
    function applySize(){
      textBody.style.fontSize=fontSize+'px';sizeLabel.textContent=fontSize+' px';
      smaller.disabled=fontSize<=16;larger.disabled=fontSize>=34;
      try{localStorage.setItem('seller-notes-font-size',String(fontSize));}catch(_){}
    }
    smaller.onclick=()=>{fontSize=Math.max(16,fontSize-2);applySize();};
    larger.onclick=()=>{fontSize=Math.min(34,fontSize+2);applySize();};
    function applyMode(){
      originalPane.hidden=viewMode==='text';textPane.hidden=viewMode==='image';
      imageWrap.hidden=viewMode==='text';panes.classList.toggle('kr-single',viewMode!=='split');
      [splitMode,textMode,imageMode].forEach((b,i)=>b.setAttribute('aria-pressed',String(viewMode===['split','text','image'][i])));
      smaller.hidden=larger.hidden=sizeLabel.hidden=viewMode==='image';ratioLabel.hidden=viewMode!=='split';
    }
    function setMode(mode){
      viewMode=mode;applyMode();
      if(mode!=='text'&&meta)loadImage(pageNumber,viewSeq);
    }
    splitMode.onclick=()=>setMode('split');
    textMode.onclick=()=>setMode('text');
    imageMode.onclick=()=>setMode('image');
    applySize();applyMode();
    const asset=name=>new URL('./assets/notes/'+name,document.baseURI).href;
    const pageId=n=>String(n).padStart(3,'0');
    async function fetchJson(name){const r=await fetch(asset(name));if(!r.ok)throw Error('加载失败');return r.json();}
    async function pageData(n){
      if(!textCache.has(n)){
        const pending=fetchJson('pages/'+pageId(n)+'-text.json').catch(e=>{textCache.delete(n);throw e;});
        textCache.set(n,pending);
      }
      return textCache.get(n);
    }
    async function pageText(n){return (await pageData(n)).text;}
    function renderText(data){
      textBody.replaceChildren();
      const blocks=Array.isArray(data.blocks)&&data.blocks.length?data.blocks:
        String(data.text||'').split(String.fromCharCode(10)).filter(x=>x.trim()).map(text=>({type:'paragraph',text}));
      for(const block of blocks){
        const tag=block.type==='heading'?'h3':'p';
        textBody.append(el(tag,'kr-reflow-'+(block.type==='item'?'item':tag==='h3'?'heading':'paragraph'),block.text));
      }
      if(!blocks.length)textBody.append(el('p','','本页暂无可提取文字，请查看原页图表。'));
    }
    async function loadImage(p,seq){
      picture.hidden=true;picture.removeAttribute('src');
      try{
        const encoded=await fetchJson('pages/'+pageId(p)+'-image.json');
        if(seq!==viewSeq||viewMode==='text')return;
        picture.src='data:image/webp;base64,'+encoded;picture.alt='笔记第 '+p+' 页';picture.hidden=false;
      }catch(_){if(seq===viewSeq)status.textContent='原页加载失败，请重新选择页码。';}
    }
    async function jump(n,fromNavigation=false){
      if(!meta)return;const seq=++viewSeq;pageNumber=Math.max(1,Math.min(meta.pages,Math.floor(Number(n)||1)));
      const p=pageNumber;if(fromNavigation&&window.matchMedia('(max-width: 760px)').matches)docArea.scrollIntoView({behavior:'smooth',block:'start'});pageInput.value=p;pageLabel.textContent='/ '+meta.pages+' 页';
      prev.disabled=p===1;next.disabled=p===meta.pages;picture.hidden=true;picture.removeAttribute('src');textBody.textContent='正在加载本页…';
      originalHeading.textContent='原始笔记 · 第 '+p+' 页';textHeading.textContent='清晰正文 · 第 '+p+' 页';
      originalPane.scrollTop=0;textPane.scrollTop=0;
      if(viewMode!=='text')loadImage(p,seq);
      try{
        const data=await pageData(p);if(seq!==viewSeq)return;renderText(data);
      }catch(_){if(seq===viewSeq){textBody.textContent='本页加载失败，请重试。';status.textContent='页面加载失败，请检查网络后重新选择页码。';}}
    }
    function showToc(){
      toc.replaceChildren();let section=null;
      for(const item of meta.contents){
        if(/第[一二三四五六七八九十\d]+章/.test(item.title)){
          section=el('details','kr-toc-section');const chapter=el('summary','',item.title);chapter.onclick=()=>jump(item.page,true);section.append(chapter);
          const b=el('button','kr-toc-item','跳到本章 · '+item.page);b.type='button';b.onclick=()=>jump(item.page,true);section.append(b);toc.append(section);
        }else{
          const b=el('button','kr-toc-item',item.title+' · '+item.page);b.type='button';b.onclick=()=>jump(item.page,true);(section||toc).append(b);
        }
      }
    }
    async function searchPages(){
      const seq=++searchSeq,q=localSearch.value.trim();results.replaceChildren();
      if(!q){resultCount.textContent='共 '+meta.pages+' 页';return;}
      resultCount.textContent='正在检索…';
      const candidates=candidatePages(grams,q,meta.pages),matches=[];let cursor=0;
      async function worker(){
        while(cursor<candidates.length&&seq===searchSeq){
          const n=candidates[cursor++];
          try{const t=await pageText(n),m=matchPage(t,q);if(m)matches.push([n,m]);}catch(_){}
        }
      }
      await Promise.all(Array.from({length:Math.min(8,candidates.length)},worker));
      if(seq!==searchSeq)return;matches.sort((a,b)=>a[0]-b[0]);
      function display(){
        results.replaceChildren();resultCount.textContent='找到 '+matches.length+' 页，显示 '+Math.min(matches.length,resultLimit)+' 页';
        for(const [n,m] of matches.slice(0,resultLimit)){
          const b=el('button','kr-result');b.type='button';const snippet=el('span','',m.before);
          snippet.append(el('mark','',m.match),document.createTextNode(m.after));b.append(el('strong','','第 '+n+' 页'),snippet);
          b.onclick=()=>jump(n,true);results.append(b);
        }
        if(matches.length>resultLimit){const more=el('button','kr-secondary','显示更多结果');more.type='button';more.onclick=()=>{resultLimit+=100;display();};results.append(more);}
      }
      display();
    }
    async function ensureIndex(){
      status.textContent='正在加载目录与搜索索引…';
      try{
        [meta,grams]=await Promise.all([fetchJson('meta.json'),fetchJson('search.json')]);
        reader.hidden=false;docTitle.textContent=meta.title;showToc();searchPages();jump(meta.contents[0]?.page||1);
        status.textContent='已加载 '+meta.pages+' 页、'+meta.contents.length+' 条目录。';
      }catch(_){status.textContent='知识库加载失败，请刷新页面重试。';}
    }
    prev.onclick=()=>jump(pageNumber-1);next.onclick=()=>jump(pageNumber+1);pageInput.onchange=()=>jump(pageInput.value);
    localSearch.oninput=()=>{resultLimit=100;searchSeq++;clearTimeout(timer);timer=setTimeout(searchPages,250);};
    const vaultLink=link('本地文件加密工具 ↗',new URL('./tools/notes-vault.html',document.baseURI).href);vaultLink.target='_blank';vaultLink.rel='noopener noreferrer';
    const footer=el('footer','kr-muted');footer.append(vaultLink);
    page.append(crumb,hero,tabs,topics,local,footer);host.replaceChildren(page);switchTab('local');renderTopics();ensureIndex().catch(()=>{});
  }
  return {textOf,parseContents,matchPage,candidatePages,searchTopics,mount};
})([
  [
    "搜索与发现",
    [
      [
        "搜索曝光诊断",
        "把曝光不足拆成商品可售、相关性和需求三个方向。",
        "检查库存、商品状态与类目属性|核对核心词是否准确描述商品|对照同周期曝光和点击，记录调整前数据",
        "搜索词与实际用途不符时先修正页面信息。"
      ],
      [
        "关键词收集",
        "关键词应来自真实购物意图，按用途和规格分类。",
        "记录前台搜索建议和相关搜索词|从有权限的报表提取产生订单的词|去重并标注品牌词、用途词和规格词",
        "不要将竞争品牌词直接塞入后台搜索词。"
      ],
      [
        "流量入口分析",
        "搜索、广告、推荐和站外访问的意图可能不同。",
        "记录可获得的流量来源与统计口径|比较各来源的点击和转化|对无法归因的流量保留未知类别",
        "来源数据不全时不要推断平台内部推荐权重。"
      ],
      [
        "销量突然下降",
        "先排查经营状态，再判断需求变化。",
        "检查可售库存、价格和页面状态|核对广告预算、流量与转化变化|对照季节、竞争和历史同期，列出待验证原因",
        "一次只调整少量变量，避免无法判断效果。"
      ],
      [
        "排名与相关性",
        "自然排名与广告展示受多种因素影响，不能用固定公式保证。",
        "用同站点同词记录观察条件|检查标题、属性与商品用途一致性|结合长期流量和订单判断变化",
        "个人搜索结果受位置等因素影响，单次截图证据有限。"
      ]
    ]
  ],
  [
    "Listing 页面",
    [
      [
        "类目与浏览节点",
        "类目决定属性填写和买家浏览路径。",
        "核对商品真实用途和类目要求|对照同类商品属性并检查后台类目|错误分类通过正式支持流程申请更正",
        "不要合并不符合变体规则的商品。"
      ],
      [
        "标题与卖点",
        "标题帮助识别商品，卖点解释购买理由。",
        "列出品牌、品名、规格和关键用途|按站点类目规则精简标题|将可验证的优势写入要点并核对参数",
        "避免夸大功效或重复堆词。"
      ],
      [
        "图片与尺寸",
        "图片应帮助买家判断实物、尺寸和使用方式。",
        "准备清晰的主图及真实细节图|补充尺寸、配件和使用场景图|检查移动端显示和图片规则",
        "图片须有使用权，避免展示不随货配件而造成误解。"
      ],
      [
        "后台搜索词",
        "后台字段可补充前台未覆盖的相关表达。",
        "整理同义词和常见缩写|检查站点字段限制及禁用内容|保存后核查商品状态和可见数据",
        "不保证添加关键词后立即获得曝光。"
      ],
      [
        "价格与促销展示",
        "不同价格字段和促销形式有不同资格与展示要求。",
        "记录日常售价和实际成交价|检查优惠券、折扣及费用资格|用折后收入重新测算利润",
        "参考价须符合对应站点规则。"
      ]
    ]
  ],
  [
    "Listing 诊断",
    [
      [
        "转化漏斗排查",
        "用曝光、点击、订单定位可能的问题环节。",
        "按相同周期整理曝光、点击与订单|点击不足时核对主图和搜索意图|点击有量但订单少时检查价格、库存和页面",
        "分母不同的指标不可直接比较。"
      ],
      [
        "竞品页面拆解",
        "选用途相近的样本，记录可观察信息。",
        "记录价格、规格、评分和采样日期|整理图片、要点与评论中的常见疑问|将可验证的改进机会列入素材计划",
        "学习信息组织方式，避免复制文案和图片。"
      ],
      [
        "A+ 内容规划",
        "有资格的品牌可用 A+ 解释产品细节和使用场景。",
        "列出买家购买前常问问题|选择适合的模块展示结构和用途|核对资格与内容要求后发布并记录版本",
        "A+ 的效果取决于产品与流量，不能保证转化提升。"
      ],
      [
        "变体与品牌页面",
        "变体应符合站点类目允许的关系。",
        "核对父子商品的品牌与真实差异|检查允许的变体主题|在具备资格时规划品牌店铺的分类和导航",
        "不要为共享评论合并无关商品。"
      ],
      [
        "页面改版复盘",
        "改版前保留基线，避免将促销影响误归因于图片。",
        "记录当前价格、流量和转化|优先修改一个主要问题并保存日期|在可比较的周期复查结果",
        "流量不足时延长观察，不强行下结论。"
      ]
    ]
  ],
  [
    "上架准备",
    [
      [
        "素材与参数清单",
        "上架资料应与实际商品和包装一致。",
        "收集型号、尺寸、重量和材质|核对商品标识、类目及审批要求|整理图片授权和合规证明",
        "不同站点要求可能不同。"
      ],
      [
        "竞争样本选择",
        "榜单和搜索结果提供不同的观察视角。",
        "分别抽取同用途畅销商品和新品|记录价格区间、评论主题与样本量|补充供应链报价和成本测算",
        "榜单排名无法直接等同于销量。"
      ],
      [
        "新品上线检查",
        "发布后检查买家能否正常购买。",
        "检查页面状态与前台展示|核对价格、库存和配送方式|建立上线日期、调整记录和复查计划",
        "页面未可售时先排查资格与库存。"
      ],
      [
        "素材测试计划",
        "将改进假设写成可以观察的指标。",
        "选择一个具体问题如尺寸不清|准备不同素材并确认可用测试方式|按可比较周期观察转化与退货",
        "同时改变价格和图片会干扰判断。"
      ]
    ]
  ],
  [
    "广告目标与预算",
    [
      [
        "广告目标设定",
        "广告可以用于发现需求、获取订单或提升品牌曝光。",
        "为每个活动写明目标和复查日期|根据利润与可承受损失设预算|为测试设停止条件并记录结果",
        "不同目标不宜只用同一个 ACOS 阈值衡量。"
      ],
      [
        "盈亏平衡 ACOS",
        "简化平衡 ACOS 等于广告前贡献利润除以售价。",
        "按统一税费口径算广告前单件贡献利润|用贡献利润除以售价得到平衡比例|为目标利润预留空间后设置测试边界",
        "售价 40、广告前贡献利润 12 时，简化平衡点为 30%。"
      ],
      [
        "测试是否继续",
        "新品测试需结合相关性、数据量和成本。",
        "核查搜索词与商品用途是否匹配|检查点击量、订单与归因窗口|根据预算上限决定继续、修改页面或暂停",
        "少量点击无订单不能单独证明产品失败。"
      ],
      [
        "预算分配",
        "把预算分给不同目标，便于观察花费。",
        "为探索与稳定投放设置独立预算|记录预算耗尽时间和有效订单|按利润和数据量调整下一周期分配",
        "预算不是实际花费，需同时核对投放数据。"
      ]
    ]
  ],
  [
    "广告投放",
    [
      [
        "自动投放",
        "自动投放可用于探索相关搜索和商品流量。",
        "按商品目标设置初始竞价|查看搜索词和投放报告|将表现稳定的相关词或商品纳入手动测试",
        "自动与手动活动可能覆盖相同流量，需分开记录。"
      ],
      [
        "广泛词组精准",
        "匹配方式影响关键词可覆盖的搜索范围。",
        "用相关词建立不同匹配方式测试|比较实际搜索词、点击和订单|对不相关词考虑否定匹配",
        "实际匹配规则以广告平台当前说明为准。"
      ],
      [
        "ASIN 商品投放",
        "商品定向可用于测试相关商品或类目流量。",
        "选择用途相近且可比较的商品|核对价格、规格与评价差异|单独观察目标表现并调整竞价",
        "竞品流量并不保证转化。"
      ],
      [
        "广告位调整",
        "展示位置与竞价调整会影响花费分布。",
        "查看广告位报告中的花费和订单|结合目标利润估计可接受竞价|小幅调整并记录下一周期表现",
        "样本不足时避免仅凭单笔订单提高竞价。"
      ],
      [
        "否定关键词",
        "排除明显不相关的搜索可以减少无效点击。",
        "从搜索词报告识别不相关意图|选择合适的否定范围|复查否定后流量和订单变化",
        "过宽的否定词可能挡住有效流量。"
      ]
    ]
  ],
  [
    "广告报表与优化",
    [
      [
        "CTR 与 CVR",
        "点击率反映曝光到点击，转化率反映点击后的订单表现。",
        "计算点击量除以曝光量|按一致口径计算订单数除以点击量|分别排查图片与意图、页面与价格",
        "报表中的订单与销量可能采用不同口径。"
      ],
      [
        "CPC 与最高可承受竞价",
        "平均 CPC 是花费除以点击数，可结合目标转化率估算边界。",
        "计算单次订单允许广告成本|用允许成本乘以预估点击转化率|结合实际竞价策略和数据波动设测试值",
        "每单可花 8、转化率 5% 时，简化平均 CPC 上限约 0.4。"
      ],
      [
        "ACOS 与 TACOS",
        "ACOS 用广告归因销售额作分母，TACOS 用总销售额。",
        "统一花费、销售额和周期口径|同时观察两项指标和总利润|拆分广告销售与自然销售变化",
        "不同归因窗口可能导致短期偏差。"
      ],
      [
        "品牌与展示广告",
        "不同广告类型有不同目标、素材和资格要求。",
        "核对账户和站点可用的广告类型|按目标准备素材与落地页|结合适用的归因指标复盘",
        "不要直接比较不同广告类型的单一指标。"
      ],
      [
        "无展示排查",
        "没有展示可能与资格、预算或投放条件有关。",
        "检查活动状态、预算及商品可售性|核对关键词或商品目标相关性|检查竞价和报告延迟后逐项测试",
        "无法仅从零展示判定某一具体原因。"
      ]
    ]
  ],
  [
    "售后与合规",
    [
      [
        "客服处理流程",
        "将售后问题分类，保留必要的处理记录。",
        "确认订单与问题类型|通过平台允许的渠道提供解决方案|记录处理结果并反馈给产品团队",
        "避免收集无关个人资料或引导站外联系。"
      ],
      [
        "评论与邀评边界",
        "评论请求须遵守站点沟通及评论政策。",
        "使用允许的中性请求方式|避免只向满意买家索评|定期检查模板是否含有不当激励",
        "不得用退款或赠品换取好评，也不得要求修改差评。"
      ],
      [
        "退货原因分析",
        "退货数据可帮助区分质量、预期和物流问题。",
        "按 SKU 和批次汇总原因|核对实物、页面描述与包装|对重复问题制定整改与复查计划",
        "不要把少量退货直接归因于某一因素。"
      ],
      [
        "售后模板",
        "模板应清楚说明处理步骤，保留人工核查。",
        "按常见问题整理中性回复|核对平台沟通政策和订单信息|定期更新模板并删除不适用内容",
        "避免营销信息及诱导评价。"
      ]
    ]
  ],
  [
    "产品开发",
    [
      [
        "需求与差异化",
        "从重复出现的购买需求和使用障碍寻找改进。",
        "记录同用途商品评论中的重复问题|向供应商验证改进可行性|用样品测试并估算新增成本",
        "评论样本可能有偏差，需结合其他证据。"
      ],
      [
        "价格与成本情景",
        "产品可行性要同时考虑售价、费用和需求变化。",
        "整理采购、头程、平台费及广告估算|分别测算正常与保守售价|设置最低利润与资金占用边界",
        "汇率、退货和仓储费用都可能改变结果。"
      ],
      [
        "供应商与样品",
        "在下单前核对样品、交期和质量要求。",
        "获取报价、起订量与交付周期|记录样品规格和测试结果|核查知识产权、合规与包装成本",
        "样品通过不代表批量质量一致。"
      ],
      [
        "产品淘汰与复盘",
        "持续记录经营表现，确定补货或退出条件。",
        "核对销量、利润和库存覆盖|区分需求变化、页面问题和供应问题|比较整改、补货或退出的成本",
        "避免仅凭单日销量决定淘汰。"
      ]
    ]
  ]
]);});


