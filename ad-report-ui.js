(function(){
  'use strict';
  const E=window.AdReportEngine;
  const fields={term:'搜索词 / 投放',campaign:'广告活动',adgroup:'广告组',match:'匹配类型',sku:'推广 SKU',asin:'推广 ASIN',impressions:'曝光量',clicks:'点击量',spend:'花费',sales:'广告销售额',orders:'订单数',units:'销售件数',bid:'当前竞价'};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=(n,d=2)=>n==null?'—':Number(n).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});
  const percent=n=>n==null?'—':fmt(n*100)+'%';
  const key=r=>JSON.stringify([r.term,r.campaign,r.adgroup,r.match,r.sku,r.asin]);
  const sample=[
    ['customer search term','campaign name','ad group name','match type','advertised sku','impressions','clicks','spend','7 day total sales','7 day total orders (#)','bid'],
    ['battery management system','核心词','精准组','EXACT','BMS-01',4200,110,55,330,11,0.65],
    ['smart battery monitor','核心词','精准组','EXACT','BMS-01',1800,50,30,210,7,0.7],
    ['battery tester','拓展词','广泛组','BROAD','BMS-01',3000,70,49,65,2,0.8],
    ['lithium battery case','拓展词','广泛组','BROAD','BMS-01',2400,45,31.5,0,0,0.75],
    ['bms bluetooth','拓展词','广泛组','PHRASE','BMS-01',400,8,4,35,1,0.55]
  ];
  function mount(host){
    host.className='route-page ad-report-page';
    host.innerHTML=`<header class="ar-hero"><div><span>利润与风险 / ADVERTISING REPORTS</span><h1>广告报表分析</h1><p>导入广告报告，检查投放效率、搜索词表现与利润边界。</p></div><button type="button" data-reset>清空数据</button></header>
    <section class="ar-panel"><div class="ar-heading"><div><h2>导入报表</h2><p>支持 Amazon Ads 搜索词、投放及活动报告的 XLSX、XLS、CSV。数据仅在当前浏览器处理。</p></div><button type="button" data-demo>载入示例</button></div>
    <div class="ar-upload" tabindex="0" role="button" aria-label="选择或拖入广告报表"><strong>拖放报表到这里</strong><span>或点击选择文件</span><input type="file" accept=".xlsx,.xls,.csv,.tsv" hidden data-file></div>
    <div class="ar-fileinfo" data-fileinfo>尚未导入报表</div><p class="ar-error" data-error role="status" hidden></p>
    <div data-mapping hidden><div class="ar-controls"><label>工作表<select data-sheet></select></label><button type="button" data-map-toggle aria-expanded="false">核对字段映射</button></div><div class="ar-mapping" data-map-fields hidden></div></div></section>
    <section class="ar-panel"><h2>分析设置</h2><div class="ar-fields"><label>目标 ACOS（%）<input data-target type="number" min="0" max="1000" step=".1" value="25"></label><label>最低点击数<input data-clicks type="number" min="1" step="1" value="20"></label><label>无销售花费门槛<input data-spend type="number" min="0" step=".01" value="10"></label><label>增长候选最低订单<input data-orders type="number" min="1" step="1" value="3"></label><label>报表币种<select data-currency><option>USD</option><option>GBP</option><option>EUR</option><option>JPY</option><option>CAD</option><option>AUD</option></select></label></div>
    <label class="ar-toggle"><input type="checkbox" data-profit> 使用单品利润参数估算</label>
    <div data-profit-fields hidden><div class="ar-fields"><label>单件售价<input data-price type="number" min=".01" step=".01" value="50"></label><label>单件采购及头程成本<input data-cost type="number" min="0" step=".01" value="20"></label><label>单件平台及履约等费用<input data-fees type="number" min="0" step=".01" value="15"></label><label>目标广告后利润率（%）<input data-margin type="number" min="0" max="100" step=".1" value="10"></label></div><p class="ar-note" data-profit-note></p><p class="ar-note">按同一产品的利润率估算。多 SKU 或不同站点请分开分析，费用需自行填写。</p></div></section>
    <section class="ar-panel"><h2>整体表现</h2><div class="ar-kpis" data-kpis></div><div class="ar-statuses" data-statuses></div></section>
    <section class="ar-panel"><div class="ar-heading"><div><h2>搜索词与投放诊断</h2><p>按搜索词、活动、广告组、匹配方式和 SKU 分组。建议需人工审核。</p></div><button type="button" data-export disabled>导出 Excel</button></div>
    <div class="ar-controls"><label>搜索<input data-query type="search" placeholder="搜索词、活动或 SKU"></label><label>诊断状态<select data-filter><option>全部</option><option>增长候选</option><option>高于目标</option><option>无销售待检查</option><option>观察</option><option>维持</option><option>数据不足</option></select></label><label>排序<select data-sort><option value="spend">花费从高到低</option><option value="sales">销售额从高到低</option><option value="acos">ACOS 从高到低</option><option value="clicks">点击从高到低</option></select></label></div>
    <div class="ar-table-wrap"><table><thead><tr><th>搜索词 / 投放</th><th>花费</th><th>销售额</th><th>点击</th><th>订单</th><th>ACOS</th><th>CPC</th><th>诊断与建议</th></tr></thead><tbody data-body></tbody></table></div>
    <div class="ar-pagination"><button type="button" data-prev>上一页</button><span data-page></span><button type="button" data-next>下一页</button></div></section>
    <section class="ar-panel ar-notes"><h2>计算与使用提醒</h2><p>ACOS = 花费 ÷ 广告销售额，ROAS = 广告销售额 ÷ 花费，CPC = 花费 ÷ 点击，CTR = 点击 ÷ 曝光，CVR = 订单 ÷ 点击。分母为零或字段缺失时显示横线。</p><p>无销售和高 ACOS 仅是排查候选。广告归因可能延迟，检查报告日期、归因窗口和搜索意图后再调整。不同报表可能包含重复数据，请一次分析同一口径的报表。不会自动修改广告账户。</p></section>`;
    const q=s=>host.querySelector(s),v=s=>Math.max(0,Number(q(s).value)||0);
    const state={book:null,headers:[],rows:[],map:{},data:[],page:1,name:'',token:0,filtered:[]};
    const error=msg=>{q('[data-error]').textContent=msg;q('[data-error]').hidden=!msg;};
    function parseSheet(index){
      const sheet=state.book.Sheets[state.book.SheetNames[index]];
      if(sheet['!ref']){
        const range=XLSX.utils.decode_range(sheet['!ref']);
        if(range.e.r-range.s.r>100000||range.e.c-range.s.c>300)throw Error('工作表过大，请拆分到 100,000 行、300 列以内。');
      }
      const grid=XLSX.utils.sheet_to_json(sheet,{header:1,raw:true,defval:null,blankrows:false});
      if(grid.length>100001)throw Error('报表超过 100,000 行，请拆分后导入。');
      if(!grid.length)throw Error('工作表为空。');
      let best=0,score=-1;
      for(let i=0;i<Math.min(20,grid.length);i++){
        const m=E.mapping(grid[i]),n=Object.values(m).filter(x=>x>=0).length+(m.spend>=0?3:0)+(m.sales>=0?3:0);
        if(n>score){score=n;best=i;}
      }
      state.headers=grid[best].map(x=>String(x??''));state.rows=grid.slice(best+1);state.map=E.mapping(state.headers);
      drawMapping();applyMapping();
    }
    function drawMapping(){
      q('[data-map-fields]').innerHTML=Object.entries(fields).map(([k,label])=>`<label>${label}<select data-field="${k}"><option value="-1">未映射</option>${state.headers.map((h,i)=>h?`<option value="${i}" ${state.map[k]===i?'selected':''}>${esc(h)} · ${i+1}</option>`:'').join('')}</select></label>`).join('');
    }
    function applyMapping(){
      if(state.map.spend<0||state.map.sales<0){state.data=[];error('请核对字段映射，至少选择花费和广告销售额。');q('[data-map-fields]').hidden=false;q('[data-map-toggle]').setAttribute('aria-expanded','true');render();return;}
      const r=E.normalize(state.rows,state.map);state.data=E.aggregate(r.rows);state.page=1;
      error(r.skipped?`有 ${r.skipped} 行缺少有效花费或销售额，已跳过，请核对原报告。`:'');
      render();
    }
    async function load(file){
      if(!file)return;
      const token=++state.token;
      try{
        if(!/\.(xlsx?|csv|tsv)$/i.test(file.name))throw Error('请选择 XLSX、XLS、CSV 或 TSV 文件。');
        if(file.size>50*1024*1024)throw Error('文件超过 50 MB，请拆分后导入。');
        q('[data-fileinfo]').textContent='正在读取 '+file.name+'…';error('');
        const bytes=new Uint8Array(await file.arrayBuffer());if(token!==state.token)return;
        let book;
        if(/\.(csv|tsv)$/i.test(file.name)){
          let str=new TextDecoder('utf-8').decode(bytes);
          if(str.includes('\uFFFD'))str=new TextDecoder('gb18030').decode(bytes);
          book=XLSX.read(str,{type:'string',raw:true});
        }else book=XLSX.read(bytes,{type:'array',raw:true});
        if(!book.SheetNames.length)throw Error('文件中没有工作表。');
        state.book=book;state.name=file.name;
        q('[data-sheet]').innerHTML=book.SheetNames.map((n,i)=>`<option value="${i}">${esc(n)}</option>`).join('');
        q('[data-mapping]').hidden=false;parseSheet(0);q('[data-fileinfo]').textContent=file.name+' · '+book.SheetNames.length+' 个工作表';
      }catch(e){if(token===state.token){error('读取失败：'+e.message);q('[data-fileinfo]').textContent='读取失败，请重新选择报表。';state.data=[];render();}}
    }
    function settings(){
      const price=v('[data-price]'),cost=v('[data-cost]'),fees=v('[data-fees]'),desiredMargin=Math.min(100,v('[data-margin]'))/100;
      const profit=q('[data-profit]').checked&&price>0;
      const margin=profit?(price-cost-fees)/price:null;
      const targetAcos=profit?Math.max(0,margin-desiredMargin):v('[data-target]')/100;
      return {price,cost,fees,desiredMargin,profit,margin,targetAcos,minClicks:Math.max(1,Math.floor(v('[data-clicks]'))),minSpend:v('[data-spend]'),minOrders:Math.max(1,Math.floor(v('[data-orders]')))};
    }
    const currency=n=>n==null?'—':q('[data-currency]').value+' '+fmt(n);
    function render(){
      const s=settings(),rows=state.data,tot=E.aggregate(rows,false)[0];
      q('[data-profit-fields]').hidden=!q('[data-profit]').checked;
      q('[data-target]').disabled=s.profit;
      q('[data-profit-note]').textContent=s.profit?`保本 ACOS ${percent(s.margin)} · 按目标利润率计算的目标 ACOS ${percent(s.targetAcos)}${s.margin<0?' · 广告前已亏损':''}`:'请填写大于零的单件售价。';
      const kpis=[['广告花费',currency(tot?.spend)],['广告销售额',currency(tot?.sales)],['ACOS',percent(tot?.acos)],['ROAS',tot?.roas==null?'—':fmt(tot.roas)+'×'],['点击量',fmt(tot?.clicks,0)],['订单数',fmt(tot?.orders,0)],['CTR',percent(tot?.ctr)],['CVR',percent(tot?.cvr)],['平均 CPC',currency(tot?.cpc)]];
      if(s.profit)kpis.push(['估算广告后利润',currency(tot?E.profit(tot,s).estimated:null)],['估算保本 CPC',currency(tot?E.profit(tot,s).breakEvenCpc:null)]);
      q('[data-kpis]').innerHTML=kpis.map(([l,n])=>`<div><span>${l}</span><strong>${esc(n)}</strong></div>`).join('');
      const counts={};rows.forEach(r=>{const st=E.diagnose(r,s).status;counts[st]=(counts[st]||0)+1;});
      q('[data-statuses]').innerHTML=Object.entries(counts).map(([k,n])=>`<span>${esc(k)} · ${n}</span>`).join('');
      renderTable(s);
    }
    function renderTable(s=settings()){
      const query=q('[data-query]').value.trim().toLowerCase(),filter=q('[data-filter]').value,sort=q('[data-sort]').value;
      const rows=state.data.map(r=>({...r,diagnosis:E.diagnose(r,s)})).filter(r=>(filter==='全部'||r.diagnosis.status===filter)&&[r.term,r.campaign,r.adgroup,r.sku,r.asin].join(' ').toLowerCase().includes(query)).sort((a,b)=>(b[sort]??-Infinity)-(a[sort]??-Infinity));
      state.filtered=rows;const pages=Math.max(1,Math.ceil(rows.length/50));state.page=Math.min(pages,Math.max(1,state.page));
      q('[data-body]').innerHTML=rows.slice((state.page-1)*50,state.page*50).map(r=>`<tr><td><strong>${esc(r.term)}</strong><small>${esc([r.campaign,r.adgroup,r.match,r.sku||r.asin].filter(Boolean).join(' · '))}</small></td><td>${esc(currency(r.spend))}</td><td>${esc(currency(r.sales))}</td><td>${fmt(r.clicks,0)}</td><td>${fmt(r.orders,0)}</td><td>${percent(r.acos)}</td><td>${esc(currency(r.cpc))}</td><td><b class="ar-tag">${esc(r.diagnosis.status)}</b><small>${esc(r.diagnosis.reason)}</small>${r.diagnosis.change==null?'':`<small>试调幅度 ${r.diagnosis.change>0?'+':''}${percent(r.diagnosis.change)}</small>`}${r.diagnosis.change!=null&&r.bid!=null?`<small>参考竞价 ${esc(currency(r.bid*(1+r.diagnosis.change)))}</small>`:''}</td></tr>`).join('')||'<tr><td colspan="8">暂无数据，请导入报表或调整筛选。</td></tr>';
      q('[data-page]').textContent=`${state.page} / ${pages} 页 · ${rows.length} 条`;
      q('[data-prev]').disabled=state.page<=1;q('[data-next]').disabled=state.page>=pages;q('[data-export]').disabled=!rows.length;
    }
    q('[data-file]').onchange=e=>{load(e.target.files[0]);e.target.value='';};
    const drop=q('.ar-upload');drop.onclick=e=>{if(e.target!==q('[data-file]'))q('[data-file]').click();};drop.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();q('[data-file]').click();}};
    drop.ondragover=e=>{e.preventDefault();drop.classList.add('dragging');};drop.ondragleave=()=>drop.classList.remove('dragging');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('dragging');load(e.dataTransfer.files[0]);};
    q('[data-demo]').onclick=()=>{state.token++;state.book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(state.book,XLSX.utils.aoa_to_sheet(sample),'示例');q('[data-sheet]').innerHTML='<option value="0">示例</option>';q('[data-mapping]').hidden=false;q('[data-fileinfo]').textContent='示例搜索词报告';parseSheet(0);};
    q('[data-sheet]').onchange=e=>{try{parseSheet(Number(e.target.value));}catch(err){error(err.message);}};
    q('[data-map-toggle]').onclick=()=>{const m=q('[data-map-fields]');m.hidden=!m.hidden;q('[data-map-toggle]').setAttribute('aria-expanded',String(!m.hidden));};
    q('[data-map-fields]').onchange=e=>{if(e.target.dataset.field){state.map[e.target.dataset.field]=Number(e.target.value);applyMapping();}};
    host.addEventListener('input',e=>{if(e.target.matches('[data-field], [data-file]'))return;state.page=1;render();});
    host.addEventListener('change',e=>{if(e.target.matches('[data-field], [data-file], [data-sheet]'))return;state.page=1;render();});
    q('[data-prev]').onclick=()=>{state.page--;renderTable();};q('[data-next]').onclick=()=>{state.page++;renderTable();};
    q('[data-reset]').onclick=()=>{state.token++;state.book=null;state.rows=[];state.data=[];state.page=1;q('[data-mapping]').hidden=true;q('[data-map-fields]').hidden=true;q('[data-map-toggle]').setAttribute('aria-expanded','false');q('[data-fileinfo]').textContent='尚未导入报表';q('[data-query]').value='';q('[data-filter]').selectedIndex=0;q('[data-sort]').selectedIndex=0;error('');render();};
    q('[data-export]').onclick=()=>{
      const s=settings();
      const rows=state.filtered.map(r=>[r.term,r.campaign,r.adgroup,r.match,r.sku,r.asin,r.impressions,r.clicks,r.spend,r.sales,r.orders,r.ctr==null?null:r.ctr*100,r.cvr==null?null:r.cvr*100,r.cpc,r.acos==null?null:r.acos*100,r.roas,r.diagnosis.status,r.diagnosis.reason,r.diagnosis.change==null?null:r.diagnosis.change*100,r.bid,r.diagnosis.change==null||r.bid==null?null:r.bid*(1+r.diagnosis.change),s.profit?E.profit(r,s).estimated:null,s.profit?E.profit(r,s).breakEvenCpc:null]);
      const sheet=XLSX.utils.aoa_to_sheet([['搜索词','广告活动','广告组','匹配类型','SKU','ASIN','曝光','点击','花费','销售额','订单','CTR (%)','CVR (%)','CPC','ACOS (%)','ROAS','诊断','原因','建议试调 (%)','当前竞价','参考竞价','估算广告后利润','估算保本 CPC'],...rows]);
      const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,sheet,'广告诊断');XLSX.writeFile(book,'广告诊断.xlsx');
    };
    render();
  }
  window.AdReportUI={mount};
})();
