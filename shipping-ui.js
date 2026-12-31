(function(){
  'use strict';
  const E=window.ShippingEngine,A=window.ShippingAdapters;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const n=(v,d=2)=>v==null?'—':Number(v).toLocaleString('zh-CN',{maximumFractionDigits:d});
  const cny=v=>'¥'+Number(v).toFixed(2);
  const storage='atomicfruit.shipping.rates.v1';
  const names=new Intl.DisplayNames(['zh-CN'],{type:'region'});
  const countryName=c=>names.of(c)||c;
  const options=(a,fn=x=>x)=>a.map(x=>`<option value="${esc(x)}">${esc(fn(x))}</option>`).join('');
  const examples=[
    {provider:'递四方 4PX',channel:'演示渠道 A',country:'US',cargo:'普货',mode:'按公斤',perKg:65,fixed:8,divisor:6000,minBill:100,step:100,minFee:15,fuel:0,extra:0,daysMin:8,daysMax:15,note:'虚构演示，请勿作为实际报价'},
    {provider:'燕文物流',channel:'演示渠道 B',country:'US',cargo:'普货',mode:'首续重',firstG:100,firstFee:18,perKg:55,fixed:5,divisor:0,minBill:100,step:10,minFee:0,fuel:0,extra:0,daysMin:10,daysMax:20,note:'虚构演示，请勿作为实际报价'},
    {provider:'云途物流',channel:'演示渠道 C',country:'US',cargo:'普货',mode:'按公斤',perKg:72,fixed:6,divisor:6000,minBill:100,step:100,minFee:18,fuel:0,extra:0,daysMin:7,daysMax:14,note:'虚构演示，请勿作为实际报价'}
  ];
  function mount(host){
    host.className='route-page ship-page';
    host.innerHTML=`<header class="ship-hero"><div><span>运营管理 / SHIPPING ESTIMATOR</span><h1>国际物流成本测算</h1><p>填写包裹信息，比较可用渠道费用。实时价格需连接已授权的物流服务。</p></div><b>本地计算 · 渠道对比</b></header>
    <section class="ship-panel ship-local"><div class="ship-head"><div><h2>快速运费测算</h2><p>填写包裹信息，匹配已保存报价或查询已接入的实时渠道。</p></div><span class="ship-local-badge" data-local-count>暂无报价</span></div><div class="ship-fields">
    <label>发货城市<input data-origin value="深圳" placeholder="例如 深圳"></label>
    <label>目的国家 / 地区<select data-country>${options(E.countries,c=>countryName(c)+' · '+c)}</select></label>
    <label>目的邮编<input data-postal placeholder="选填，部分渠道需要"></label>
    <label>货物类型<select data-cargo>${options(E.cargo)}</select></label>
    <label>单件实重（g）<input type="number" min="1" step="1" data-weight value="500"></label>
    <label>包裹数量<input type="number" min="1" step="1" data-count value="1"></label>
    <label>长（cm）<input type="number" min="0" step=".1" data-length value="20"></label>
    <label>宽（cm）<input type="number" min="0" step=".1" data-width value="15"></label>
    <label>高（cm）<input type="number" min="0" step=".1" data-height value="8"></label></div>
    <div class="ship-quick" data-quick-panel><label class="ship-quick-enable"><input type="checkbox" data-use-quick> 使用 4PX 自填报价（无需登录）</label>
    <p>按当前目的地和货物类型试算。切换国家或货物类型后需重新填写费率。请核对体积重、进位和附加费。</p>
    <div class="ship-fields"><label>每公斤费（元）<input type="number" min="0" step="any" data-quick-kg placeholder="填写实际费率"></label>
    <label>每件固定费（元）<input type="number" min="0" step="any" data-quick-fixed value="0"></label>
    <label>最低运费（元）<input type="number" min="0" step="any" data-quick-min value="0"></label>
    <label>体积重除数<input type="number" min="0" step="any" data-quick-div value="0"><small>0 为不计体积重</small></label>
    <label>计费进位（g）<input type="number" min="1" step="1" data-quick-step value="1"></label></div></div>
    <div class="ship-actions"><button class="ship-primary" data-quote>查询本地运费</button><button type="button" data-open-rates>导入 / 管理报价</button><button type="button" data-yun-query>查询云途实时费用</button></div></section>
    <section class="ship-panel"><div class="ship-head"><div><h2>4PX 官方预估费用</h2><p>通过已授权的服务端查询。仅支持普货包裹，发货地按账户配置。</p></div><button type="button" data-query-4px>查询 4PX 官方报价</button></div>
    <p class="ship-note" data-4px-status role="status"></p><div class="ship-table"><table><thead><tr><th>产品代码</th><th>计费重</th><th>单件预估</th><th>总计</th><th>时效</th><th>备注</th></tr></thead><tbody data-4px-results></tbody></table></div></section>
    <section class="ship-panel" data-yun-panel hidden><div class="ship-head"><div><h2>云途实时查询</h2><p data-yun-status role="status"></p></div></div><div class="ship-table"><table><thead><tr><th>渠道</th><th>计费重 kg</th><th>运费</th><th>挂号费</th><th>其他费</th><th>单件</th><th>总计</th><th>时效</th></tr></thead><tbody data-yun-results></tbody></table></div></section>
    <section class="ship-panel"><div class="ship-head"><div><h2>多渠道成本对比</h2><p data-result-note role="status">请先导入报价表并填写包裹信息。</p></div><button data-result-export disabled>导出结果</button></div><div class="ship-table"><table><thead><tr><th>物流商 / 渠道</th><th>计费重</th><th>基础运费</th><th>附加费</th><th>单件合计</th><th>总计</th><th>时效</th></tr></thead><tbody data-results></tbody></table></div></section>
    <details class="ship-panel" data-rate-panel><summary>报价维护与导入</summary><div class="ship-head"><div><h2>渠道报价表</h2><p>导入自己的物流报价，或手动维护。报价仅在当前浏览器处理。</p></div><div class="ship-actions"><button data-template>下载报价模板</button><button data-import>导入 Excel / CSV</button><input type="file" accept=".xlsx,.xls,.csv" data-file hidden></div></div>
    <div class="ship-import-assist"><strong>智能识别报价表</strong><p>上传物流商 Excel / CSV，自动识别常见中文列名与多张工作表。缺少的物流商、国家和货物类型使用下方选择的默认值。</p>
    <div class="ship-fields"><label>默认物流商<select data-default-provider>${options(E.providers)}</select></label><label>默认目的地<select data-default-country><option value="">不指定</option>${options(E.countries,c=>countryName(c)+' · '+c)}<option value="EU">欧盟</option></select></label><label>默认货物类型<select data-default-cargo>${options(E.cargo)}</select></label></div>
    <div class="ship-fields"><label>公开报价文件链接<input type="url" data-rate-url placeholder="https://…/rates.xlsx"></label></div><p>支持允许跨域读取的公开 Excel / CSV 直链，需手动刷新。官方试算网页不能直接当作报价文件。</p><div class="ship-actions"><button data-load-url>读取链接</button><button data-smart-import>选择原始报价表</button><input type="file" data-smart-file accept=".xlsx,.xls,.csv" hidden></div>
    <div data-preview hidden><p data-preview-note role="status"></p><div class="ship-table"><table><thead><tr><th>物流商</th><th>渠道</th><th>国家</th><th>货物</th><th>计费方式</th><th>每公斤费 ¥</th></tr></thead><tbody data-preview-rows></tbody></table></div><div class="ship-actions"><label><input type="checkbox" data-confirm-units> 已核对人民币、克及每公斤费和附加费</label><button class="ship-primary" data-confirm-import disabled>确认导入</button><button data-cancel-import>取消</button></div></div></div>
    <div class="ship-actions"><label class="ship-import-mode">导入方式 <select data-import-mode><option value="append">追加到当前报价</option><option value="replace">替换当前报价</option></select></label><button data-add>新增渠道</button><button data-demo>载入演示（替换当前表）</button><button data-save>保存到此浏览器</button><button data-forget>清除已保存报价</button><button data-rate-export>导出报价表</button></div>
    <p class="ship-note" data-rate-status role="status"></p><div class="ship-table"><table><thead><tr><th>物流商 / 渠道</th><th>目的地</th><th>货物</th><th>重量档</th><th>计费方式</th><th>操作</th></tr></thead><tbody data-rates></tbody></table></div>
    <p class="ship-note">报价单位统一为人民币。保存为当前浏览器本地数据，同一浏览器用户可读取。公开网站不会自动获取物流商实时价格。</p>
    <div class="ship-editor" data-editor hidden><h3 data-editor-title>新增渠道</h3><form data-rate-form><div class="ship-fields" data-rate-fields></div><div class="ship-actions"><button class="ship-primary" type="submit">保存渠道</button><button type="button" data-cancel>取消</button></div></form></div></details>
    <details class="ship-panel ship-official"><summary>官方在线试算</summary><div class="ship-head"><div><h2>物流商官方页面</h2><p>直接使用物流商的试算页面，填写资料后查看官方结果。</p></div></div>
    <div class="ship-actions ship-official-tabs" role="group" aria-label="选择官方试算页面"><button type="button" data-official="yun" aria-pressed="false">云途物流</button><a href="https://b.4px.com/site" target="_blank" rel="noopener noreferrer">递四方商家中心（需登录）↗</a></div>
    <div data-official-panel hidden><div class="ship-actions"><a data-official-link target="_blank" rel="noopener noreferrer">在官方网页打开 ↗</a><a data-px-backup href="https://open.4px.com/" target="_blank" rel="noopener noreferrer" hidden>递四方开放平台 ↗</a><button type="button" data-official-close>收起页面</button></div>
    <p class="ship-note" data-official-note></p>
    <div class="ship-official-frame" data-official-frame></div></div></details>
    <section class="ship-panel"><div class="ship-head"><div><h2>批量试算</h2><p>使用批量模板填写包裹，导入后逐件比较并导出所有可匹配渠道。</p></div><div class="ship-actions"><button data-batch-template>下载批量模板</button><button data-batch>导入批量包裹</button><input type="file" accept=".xlsx,.xls,.csv" data-batch-file hidden><button data-batch-export disabled>导出批量结果</button></div></div><p class="ship-note" data-batch-note role="status">批量试算使用当前渠道报价表。</p></section>
    <section class="ship-panel ship-notes"><h2>计费说明</h2><p>按实重、体积重和最低计费重取最大值，再按渠道进位。体积重（kg）= 长 × 宽 × 高（cm）÷ 体积重除数。除数填 0 表示不计体积重。</p><p>档位采用下限不含、上限包含，空上限表示不限。按公斤费 = 计费重 × 每公斤费。首续重 = 首重费 + 超出首重部分按进位进整后的续重费。最低运费先于燃油费计算，固定及其他附加费按件加收。</p><p>欧盟需选择具体国家。EU 报价档可匹配欧盟成员国，国家专属档与 EU 档同时匹配时会提示冲突。税费、偏远费、旺季费等仅在报价表已填写时计入。带电及敏感货需核对物流商实际收寄规则。</p>
    <div class="ship-actions"><a href="https://open.4px.com/" target="_blank" rel="noopener">递四方开放平台 ↗</a><a href="https://opendocs.yw56.com.cn/webfile/portal/" target="_blank" rel="noopener">燕文开放平台 ↗</a><a href="https://www.yunexpress.cn/resource/shipping-calculator" target="_blank" rel="noopener">云途官方试算 ↗</a></div></section>`;
    const q=s=>host.querySelector(s);
    const official={
      yun:{name:'云途物流价格试算',url:'https://www.yunexpress.cn/resource/shipping-calculator'},
    };
    let activeOfficial='';
    function closeOfficial(){
      activeOfficial='';q('[data-official-panel]').hidden=true;
      q('[data-official-frame]').replaceChildren();
      host.querySelectorAll('[data-official]').forEach(b=>b.setAttribute('aria-pressed','false'));
    }
    host.querySelectorAll('[data-official]').forEach(button=>button.onclick=()=>{
      const key=button.dataset.official;if(key===activeOfficial){closeOfficial();return;}
      const item=official[key];if(!item)return;
      closeOfficial();activeOfficial=key;button.setAttribute('aria-pressed','true');
      const link=q('[data-official-link]');link.href=item.url;
      q('[data-px-backup]').hidden=key!=='px';
      q('[data-official-note]').textContent=(key==='px'?'此处使用递四方商家中心的产品查询页面，部分操作可能需要登录。':'')+'页面由物流商提供。若显示空白、登录失败或禁止嵌入，请使用官方链接。官方页面与本地试算独立，数据不会自动同步。';
      const frame=document.createElement('iframe');frame.title=item.name;
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads');
      frame.src=item.url;q('[data-official-frame]').append(frame);
      q('[data-official-panel]').hidden=false;
    });
    q('[data-official-close]').onclick=closeOfficial;
    let rates=[],results=[],batch=[],editing=-1,demo=false,seq=0,quoteTimer;
    const status=s=>q('[data-rate-status]').textContent=s;
    try{const saved=JSON.parse(localStorage.getItem(storage)||'[]');if(Array.isArray(saved)){rates=saved.map(E.validate);if(rates.length)status('已载入此浏览器保存的报价。');}}catch(_){status('本地保存的报价无法读取，请重新导入。');}
    const dest=c=>c==='EU'?'欧盟':c==='*'?'全部支持国家':countryName(c);
    const empty=(el,cols,msg)=>{el.innerHTML=`<tr><td colspan="${cols}">${esc(msg)}</td></tr>`;};
    function drawRates(){
      q('[data-local-count]').textContent=rates.length?'已载入 '+rates.length+' 条报价':'暂无报价';
      const body=q('[data-rates]');
      if(!rates.length)empty(body,6,'暂无报价，请导入报价表或新增渠道。');
      else body.innerHTML=rates.map((r,i)=>`<tr><td><strong>${esc(r.provider)}</strong><small>${esc(r.channel)}</small></td><td>${esc(dest(r.country))}</td><td>${esc(r.cargo)}</td><td>${n(r.min,0)} – ${Number.isFinite(r.max)?n(r.max,0):'不限'} g</td><td>${esc(r.mode)}</td><td><button data-edit="${i}">编辑</button> <button data-delete="${i}">删除</button></td></tr>`).join('');
      q('[data-rate-export]').disabled=!rates.length;
    }
    function invalidate(){
      clearTimeout(quoteTimer);
      if(rates.length||q('[data-use-quick]').checked)quoteTimer=setTimeout(()=>q('[data-quote]').click(),250);
      results=[];batch=[];q('[data-result-export]').disabled=true;q('[data-batch-export]').disabled=true;
      empty(q('[data-results]'),7,'等待试算');q('[data-result-note]').textContent=rates.length?'正在更新试算结果。':'暂无可用报价。请先导入报价表或手动添加渠道；无需登录物流商。';q('[data-batch-note]').textContent='批量试算使用当前渠道报价表。';
    }
    const defaults={provider:E.providers[0],country:'US',cargo:'普货',mode:'按公斤',min:0,perKg:'',divisor:0,minBill:0,step:1,fixed:0,minFee:0,fuel:0,extra:0};
    function openEditor(i){
      editing=i;const r=i>=0?rates[i]:defaults;
      q('[data-editor-title]').textContent=i>=0?'编辑渠道':'新增渠道';
      q('[data-rate-fields]').innerHTML=Object.entries(E.fields).map(([k,label])=>{
        const vals=k==='provider'?E.providers:k==='mode'?['按公斤','首续重']:null;
        const value=r[k]===Infinity?'':r[k]??'';
        const numeric=['min','max','firstG','firstFee','perKg','fixed','divisor','minBill','step','minFee','fuel','extra','side','girth','daysMin','daysMax'].includes(k);
        return `<label>${label}${vals?`<select name="${k}">${vals.map(v=>`<option ${v===value?'selected':''}>${esc(v)}</option>`).join('')}</select>`:`<input name="${k}" ${numeric?'type="number" min="0" step="any"':'type="text"'} value="${esc(value)}" placeholder="${k==='max'?'留空不限':k==='cargo'?'多种用逗号分隔':''}">`}</label>`;
      }).join('');
      q('[data-editor]').hidden=false;q('[data-editor]').scrollIntoView({block:'nearest',behavior:'smooth'});
    }
    q('[data-open-rates]').onclick=()=>{const panel=q('[data-rate-panel]');panel.open=true;panel.scrollIntoView({block:'start',behavior:'smooth'});};
    q('[data-add]').onclick=()=>openEditor(-1);q('[data-cancel]').onclick=()=>q('[data-editor]').hidden=true;
    q('[data-rate-form]').onsubmit=e=>{
      e.preventDefault();try{const r=E.validate(Object.fromEntries(new FormData(e.target)));if(editing>=0)rates[editing]=r;else rates.push(r);q('[data-editor]').hidden=true;drawRates();invalidate();status('渠道已保存到当前报价表。');}catch(err){status(err.message);q('[data-editor-title]').textContent='请修正报价字段 · '+err.message;}
    };
    q('[data-rates]').onclick=e=>{
      const edit=e.target.closest('[data-edit]'),del=e.target.closest('[data-delete]');
      if(edit)openEditor(Number(edit.dataset.edit));
      if(del){rates.splice(Number(del.dataset.delete),1);q('[data-editor]').hidden=true;drawRates();invalidate();status('已删除该渠道。');}
    };
    function workbook(rows,name,sheet='报价表',notes=null){
      const book=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet(rows);
      ws['!cols']=rows[0].map(()=>({wch:18}));XLSX.utils.book_append_sheet(book,ws,sheet);
      if(notes)XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(notes),'填写说明');
      XLSX.writeFile(book,name);
    }
    const rateRows=()=>[Object.values(E.fields),...rates.map(r=>Object.keys(E.fields).map(k=>r[k]===Infinity?null:r[k]??null))];
    const notes=[
      ['字段','填写说明'],['物流商',E.providers.join(' / ')],['目的国家代码','US、GB、JP、KR、DE 等；EU 表示欧盟，* 表示所有支持国家'],
      ['货物类型',E.cargo.join(' / ')+'，多个用逗号分隔'],['发货城市','留空表示不限城市，填写时需与包裹城市一致'],
      ['邮编前缀','留空不限，多个前缀用逗号分隔'],['档位','下限不含，上限包含，单位 g；空上限不限'],
      ['计费方式','按公斤 / 首续重'],['首重费、每公斤费','人民币；首续重需填写首重 g、首重费及续重每公斤费'],
      ['体积重除数','例如 6000，具体以报价为准；0 表示不计体积重'],['计费进位','单位 g，须大于 0'],
      ['燃油附加率%','填写 5 表示 5%，基于基础运费'],['固定附加费、其他附加费','按件人民币；税费需自行确认是否包含'],
      ['时效','预计天数，选填'],['报价日期','建议填写 YYYY-MM-DD'],['注意','首张工作表填写真实报价，不要合并单元格。模板不含真实费率。']
    ];
    q('[data-template]').onclick=()=>workbook([Object.values(E.fields)],'国际直邮报价模板.xlsx','报价表',notes);
    q('[data-rate-export]').onclick=()=>workbook(rateRows(),'国际直邮报价表.xlsx','报价表',notes);
    q('[data-demo]').onclick=()=>{rates=examples.map(E.validate);demo=true;drawRates();invalidate();status('已用虚构演示报价替换当前报价表。请勿用于实际发货。');};
    q('[data-save]').onclick=()=>{if(demo){status('演示报价不能保存，请导入真实报价后保存。');return;}try{localStorage.setItem(storage,JSON.stringify(rates));status('已保存到当前浏览器。'+(demo?' 当前为虚构演示报价。':''));}catch(_){status('浏览器无法保存，请导出报价表备份。');}};
    q('[data-forget]').onclick=()=>{try{localStorage.removeItem(storage);status('已清除浏览器保存的报价，当前页面报价仍保留。');}catch(_){status('无法清除浏览器保存的数据。');}};
    async function readFile(file){
      if(!file||! /\.(xlsx?|csv)$/i.test(file.name))throw Error('请选择 XLSX、XLS 或 CSV 文件。');
      if(file.size>20*1024*1024)throw Error('文件超过 20 MB，请拆分。');
      const bytes=new Uint8Array(await file.arrayBuffer());
      if(/\.csv$/i.test(file.name)){
        let text=new TextDecoder('utf-8').decode(bytes);if(text.includes('\uFFFD'))text=new TextDecoder('gb18030').decode(bytes);
        return XLSX.read(text,{type:'string',raw:true});
      }
      return XLSX.read(bytes,{type:'array',raw:true});
    }
    function grid(book){
      const ws=book.Sheets[book.SheetNames[0]];
      if(!ws)throw Error('没有工作表。');
      if(ws['!ref']){const r=XLSX.utils.decode_range(ws['!ref']);if(r.e.r-r.s.r>20000||r.e.c-r.s.c>100)throw Error('请将表格拆分到 20,000 行、100 列以内。');}
      return XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:'',blankrows:false});
    }
    let pendingImport=null;
    q('[data-smart-import]').onclick=()=>q('[data-smart-file]').click();
    q('[data-cancel-import]').onclick=()=>{pendingImport=null;q('[data-preview]').hidden=true;};
    q('[data-smart-file]').onchange=e=>{
      const file=e.target.files[0];e.target.value='';if(file)processSmartFile(file);
    };
    q('[data-load-url]').onclick=async()=>{
      const button=q('[data-load-url]');let url;
      try{
        url=new URL(q('[data-rate-url]').value.trim());
        if(url.protocol!=='https:'||url.username||url.password||!/\.(xlsx?|csv)$/i.test(url.pathname))throw Error('请输入 HTTPS 的 Excel / CSV 文件直链。');
        button.disabled=true;status('正在读取公开报价文件…');
        const response=await fetch(url.href,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});
        if(!response.ok)throw Error('文件请求失败：HTTP '+response.status);
        if(Number(response.headers.get('content-length'))>20*1024*1024)throw Error('文件超过 20 MB。');
        const blob=await response.blob();if(blob.size>20*1024*1024)throw Error('文件超过 20 MB。');
        await processSmartFile(new File([blob],url.pathname.split('/').pop()));
      }catch(err){status('链接读取失败：'+(err instanceof TypeError?'网站可能禁止跨域读取，请下载后上传。':err.message));}
      finally{button.disabled=false;}
    };
    async function processSmartFile(file){
      const id=++seq;
      pendingImport=null;q('[data-preview]').hidden=true;
      q('[data-confirm-units]').checked=false;q('[data-confirm-import]').disabled=true;
      try{
        status('正在识别报价表…');
        const book=await readFile(file);
        const sheets=book.SheetNames.map(name=>{
          const ws=book.Sheets[name];if(ws['!ref']){const r=XLSX.utils.decode_range(ws['!ref']);if(r.e.r-r.s.r>20000||r.e.c-r.s.c>100)throw Error('请拆分过大的工作表。');}
          return {name,rows:XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:'',blankrows:false})};
        });
        const parsed=window.ShippingRateImport.parse(sheets,{provider:q('[data-default-provider]').value,country:q('[data-default-country]').value,cargo:q('[data-default-cargo]').value},E);
        if(id!==seq)return;
        if(!parsed.recognized)throw Error('未识别到渠道名称和每公斤费列。请将原表列名改为标准模板列名。');
        if(!parsed.rows.length)throw Error(parsed.errors.slice(0,3).join('；')||'未发现有效报价行。');
        pendingImport=parsed;
        q('[data-preview-note]').textContent='识别到 '+parsed.rows.length+' 条有效报价，'+parsed.errors.length+' 条问题。'+(parsed.errors.length?parsed.errors.slice(0,3).join('；')+'。':'')+' 仅预览前 10 条，请核对人民币币种、重量单位及附加费。';
        q('[data-preview-rows]').innerHTML=parsed.rows.slice(0,10).map(r=>'<tr>'+[r.provider,r.channel,r.country,r.cargo,r.mode,r.perKg].map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('');
        q('[data-preview]').hidden=false;status('识别完成，请核对预览。');
      }catch(err){if(id===seq)status('识别失败：'+err.message);}
    }
    q('[data-confirm-units]').onchange=e=>q('[data-confirm-import]').disabled=!e.target.checked;
    q('[data-confirm-import]').onclick=()=>{
      if(!pendingImport||!q('[data-confirm-units]').checked)return;
      const replace=demo||q('[data-import-mode]').value==='replace';
      rates=replace?pendingImport.rows:rates.concat(pendingImport.rows);
      const count=pendingImport.rows.length;pendingImport=null;demo=false;
      q('[data-preview]').hidden=true;drawRates();invalidate();status('已导入 '+count+' 条报价。请核对后试算，或保存到此浏览器。');
    };
    q('[data-import]').onclick=()=>q('[data-file]').click();
    q('[data-file]').onchange=async e=>{
      const file=e.target.files[0],id=++seq;e.target.value='';if(!file)return;
      try{status('正在读取报价表…');const rows=grid(await readFile(file));if(id!==seq)return;
        const h=rows.shift()||[],keys=Object.keys(E.fields),map=Object.fromEntries(keys.map(k=>[k,h.findIndex(x=>String(x).trim()===E.fields[k]||String(x).trim()===k)]));
        for(const k of ['provider','channel','country','cargo','mode','perKg'])if(map[k]<0)throw Error('缺少列：'+E.fields[k]+'，请使用模板。');
        const valid=[],errors=[];
        rows.forEach((row,i)=>{try{valid.push(E.validate(Object.fromEntries(keys.map(k=>[k,map[k]>=0?row[map[k]]:'']))));}catch(err){errors.push('第 '+(i+2)+' 行 '+err.message);}});
        if(errors.length)throw Error(errors.slice(0,3).join('；')+(errors.length>3?' 等 '+errors.length+' 处错误':''));
        if(!valid.length)throw Error('没有可导入的报价行。');
        const replace=demo||q('[data-import-mode]').value==='replace';
        rates=replace?valid:rates.concat(valid);demo=false;drawRates();invalidate();status('已导入 '+valid.length+' 条报价。'+(replace?' 已替换当前表。':' 已追加到当前表，请检查重复档位。'));
      }catch(err){if(id===seq)status('导入失败：'+err.message);}
    };
    function parcel(){
      return {origin:q('[data-origin]').value.trim(),country:q('[data-country]').value,cargo:q('[data-cargo]').value,postal:q('[data-postal]').value.trim(),
        weight:Number(q('[data-weight]').value),count:Number(q('[data-count]').value),length:Number(q('[data-length]').value),width:Number(q('[data-width]').value),height:Number(q('[data-height]').value)};
    }
    const pxStatus=q('[data-4px-status]'),pxButton=q('[data-query-4px]');
    const pxReady=!!window.SHIPPING_4PX_ENDPOINT;
    pxButton.disabled=!pxReady;
    pxStatus.textContent=pxReady?'查询将向已授权的 4PX 服务发送目的地及包裹信息。':'官方接口尚未配置，请继续使用上方本地试算。';
    pxButton.onclick=async()=>{
      const p=parcel();
      try{
        checkParcel(p);
        if(p.cargo!=='普货')throw Error('官方接口暂不支持带电或敏感货属性，请使用本地报价。');
        pxButton.disabled=true;pxStatus.textContent='正在查询 4PX…';
        const data=await A.fourpx.quote(p);
        const body=q('[data-4px-results]');
        body.innerHTML=data.quotes.length?data.quotes.map(r=>'<tr>'+[r.channel,r.chargeWeight,cny(r.per),cny(r.total),r.time,r.note].map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="6">没有返回可用报价</td></tr>';
        pxStatus.textContent=(data.source==='sandbox'?'沙箱测试结果。':'4PX 官方预估。')+' 共 '+data.quotes.length+' 条，实际费用以账单为准。';
      }catch(err){pxStatus.textContent=err.message;empty(q('[data-4px-results]'),6,'查询未完成');}
      finally{pxButton.disabled=!pxReady;}
    };
    function checkParcel(p){
      if(!(p.weight>0)||!Number.isInteger(p.count)||p.count<1||p.count>100000)throw Error('请填写有效实重和数量。');
      if([p.length,p.width,p.height].some(x=>x<0||!Number.isFinite(x)))throw Error('尺寸必须为非负数字。');
      if([p.length,p.width,p.height].some(x=>x>0)&&![p.length,p.width,p.height].every(x=>x>0))throw Error('请完整填写长宽高，或全部留空。');
    }
    function resultRow(r){
      return [r.provider,r.channel,r.chargeG,r.freight,r.fuel+r.fixed+r.extra,r.per,r.total,r.daysMin!=null&&r.daysMax!=null?r.daysMin+'–'+r.daysMax+' 天':'待确认',r.conflict?'档位冲突，需核对':'',r.updated,r.note];
    }
    q('[data-quote]').onclick=async()=>{
      try{
        const p=parcel();checkParcel(p);
        const active=rates.slice();
        if(q('[data-use-quick]').checked){
          if(q('[data-quick-kg]').value.trim()==='')throw Error('请填写 4PX 每公斤费。');
          const v=k=>q('[data-quick-'+k+']').value;
          active.push(E.validate({provider:'递四方 4PX',channel:'自填参考报价',country:p.country,cargo:p.cargo,origin:p.origin,mode:'按公斤',perKg:v('kg'),fixed:v('fixed'),minFee:v('min'),divisor:v('div'),step:v('step'),note:'用户自填，非官方实时报价'}));
        }
        if(!active.length)throw Error('暂无报价，请勾选自填报价或导入报价表。');
        results=await A.local.quote({rates:active,parcel:p});const body=q('[data-results]');
        if(!results.length)empty(body,7,'没有匹配渠道，请检查国家、货物类型、尺寸、邮编及报价档位。');
        else body.innerHTML=results.map(r=>`<tr><td><strong>${esc(r.provider)}</strong><small>${esc(r.channel)}${r.conflict?' · 档位冲突':''} · ${esc(r.updated||'未填报价日期')}</small></td><td>${n(r.chargeG,1)} g</td><td>${cny(r.freight)}</td><td>${cny(r.fuel+r.fixed+r.extra)}</td><td>${cny(r.per)}</td><td><strong>${cny(r.total)}</strong></td><td>${r.daysMin!=null&&r.daysMax!=null?esc(r.daysMin+'–'+r.daysMax+' 天'):'待确认'}</td></tr>`).join('');
        q('[data-result-note]').textContent='匹配 '+results.length+' 条报价，按总价排序。'+(demo?' 当前为虚构演示数据。':'')+(results.some(r=>r.conflict)?' 存在同渠道多档匹配，请核对后选择。':'');
        q('[data-result-export]').disabled=!results.length;
      }catch(err){q('[data-result-note]').textContent=err.message;empty(q('[data-results]'),7,'未计算');results=[];q('[data-result-export]').disabled=true;}
    };
    const resultHeaders=['物流商','渠道','计费重g','基础运费CNY','附加费CNY','单件CNY','总计CNY','时效','提示','报价日期','备注'];
    q('[data-result-export]').onclick=()=>workbook([resultHeaders,...results.map(resultRow)],'直邮运费试算.xlsx','试算结果');
    host.querySelectorAll('[data-origin],[data-country],[data-postal],[data-cargo],[data-weight],[data-count],[data-length],[data-width],[data-height]').forEach(el=>el.addEventListener('input',invalidate));
    host.querySelectorAll('[data-country],[data-cargo],[data-origin],[data-postal]').forEach(el=>el.addEventListener('change',()=>{
      q('[data-use-quick]').checked=false;q('[data-quick-kg]').value='';invalidate();
    }));
    host.querySelectorAll('[data-use-quick],[data-quick-kg],[data-quick-fixed],[data-quick-min],[data-quick-div],[data-quick-step]').forEach(el=>el.addEventListener('input',()=>{
      if(el.hasAttribute('data-quick-kg')&&el.value!=='')q('[data-use-quick]').checked=true;
      invalidate();
    }));
    const parcelHeaders=['发货城市','目的国家代码','目的邮编','货物类型','实重g','数量','长cm','宽cm','高cm'];
    q('[data-batch-template]').onclick=()=>workbook([parcelHeaders], '直邮批量包裹模板.xlsx','包裹',[['字段','说明'],['目的国家代码','US / GB / JP / KR / DE 等'],['货物类型',E.cargo.join(' / ')],['尺寸','有体积重或尺寸限制的渠道须填写完整长宽高']]);
    q('[data-batch]').onclick=()=>q('[data-batch-file]').click();
    q('[data-batch-file]').onchange=async e=>{
      const file=e.target.files[0];e.target.value='';if(!file)return;
      batch=[];q('[data-batch-export]').disabled=true;
      try{
        if(!rates.length)throw Error('请先导入渠道报价。');
        const rows=grid(await readFile(file)),h=rows.shift()||[],idx=parcelHeaders.map(k=>h.indexOf(k));
        if([1,3,4,5].some(i=>idx[i]<0))throw Error('缺少批量模板必填列。');
        if(rows.length>2000)throw Error('单次最多 2,000 条包裹。');
        rows.forEach((row,i)=>{
          const v=j=>idx[j]<0?'':row[idx[j]];const p={origin:String(v(0)||'').trim(),country:String(v(1)).trim().toUpperCase(),postal:String(v(2)||''),cargo:String(v(3)).trim(),weight:Number(v(4)),count:Number(v(5)),length:Number(v(6)),width:Number(v(7)),height:Number(v(8))};
          try{checkParcel(p);if(!E.countries.includes(p.country)||!E.cargo.includes(p.cargo))throw Error('国家代码或货物类型无效');const quotes=E.compare(rates,p);
            if(!quotes.length)batch.push([i+2,p.country,p.cargo,p.weight,...Array(8).fill(''), '无匹配渠道','','']);
            else quotes.forEach(r=>batch.push([i+2,p.country,p.cargo,p.weight,...resultRow(r)]));
          }catch(err){batch.push([i+2,p.country,p.cargo,p.weight,...Array(8).fill(''),err.message,'','']);}
        });
        q('[data-batch-note]').textContent='已处理 '+rows.length+' 条包裹，结果 '+batch.length+' 行。'+(demo?' 当前为虚构演示数据。':'');q('[data-batch-export]').disabled=!batch.length;
      }catch(err){q('[data-batch-note]').textContent='批量导入失败：'+err.message;}
    };
    q('[data-batch-export]').onclick=()=>workbook([['包裹行号','目的国家','货物类型','实重g',...resultHeaders],...batch],'直邮批量试算.xlsx','批量结果');
    const yunButton=q('[data-yun-query]');
    yunButton.onclick=async()=>{
      const panel=q('[data-yun-panel]'),status=q('[data-yun-status]'),body=q('[data-yun-results]');
      panel.hidden=false;body.replaceChildren();
      const endpoint=window.SHIPPING_YUN_ENDPOINT;
      if(!endpoint){
        status.innerHTML='实时服务尚未配置。可在 <a href="https://www.yunexpress.cn/resource/shipping-calculator" target="_blank" rel="noopener noreferrer">云途官方试算 ↗</a> 查询。';
        panel.scrollIntoView({block:'nearest',behavior:'smooth'});return;
      }
      try{
        const p=parcel();checkParcel(p);
        if(!['普货','带电普货'].includes(p.cargo))throw Error('云途接口仅支持普货或带电普货。');
        if(![p.length,p.width,p.height].every(x=>x>0))throw Error('云途查询需要完整长宽高。');
        yunButton.disabled=true;status.textContent='正在查询云途，请稍候…';
        const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({parcel:p}),signal:AbortSignal.timeout(25000)});
        const data=await res.json();if(!res.ok)throw Error(data.error||'云途查询失败');
        const quotes=Array.isArray(data.quotes)?data.quotes:[];
        body.innerHTML=quotes.map(r=>'<tr>'+[r.channel,r.chargeWeight,r.freight,r.registered,r.other,cny(r.per),cny(r.total),r.time].map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('');
        status.textContent='云途返回 '+quotes.length+' 条，按单件费用排序。费用以实际订单为准。';
      }catch(err){status.textContent=err.message||'查询失败，请稍后重试。';}
      finally{yunButton.disabled=false;}
    };
    if(window.ShippingHistory)window.ShippingHistory.mount(host);
    drawRates();invalidate();
  }
  window.ShippingUI={mount};
})();
