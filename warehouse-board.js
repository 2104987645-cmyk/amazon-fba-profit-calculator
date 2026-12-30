(function(root){
  'use strict';
  const STORAGE='sellerWorkbench.warehouseBoard.v1';
  const types={official:'官方仓',third:'第三方海外仓',own:'自有仓',transit:'在途'};
  const currencies=['USD','EUR','GBP','CNY','JPY','CAD','AUD','MXN','PLN','SEK','AED'];
  const fields=['sku','name','type','warehouse','market','reference','qty','cost','currency','note','price'];
  const headings=['SKU','产品名称','库存类型','仓库/目的仓','站点/国家','批次/运单号','数量','单位成本','币种','备注','单位售价'];
  const aliases={sku:['sku','seller sku','merchant sku','商家sku'],name:['产品名称','商品名称','product name','product-name','title'],type:['库存类型','仓库类型','type','stock type'],warehouse:['仓库/目的仓','仓库','仓库名称','warehouse','location','目的仓'],market:['站点/国家','站点','国家','market','country'],reference:['批次/运单号','批次','运单号','reference','shipment id'],qty:['数量','库存数量','qty','quantity','units','available'],cost:['单位成本','单价','unit cost','cost'],currency:['币种','currency'],note:['备注','note','notes'],price:['单位售价','售价','销售单价','selling price','sale price','unit selling price','price']};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
  const fmt=n=>Number(n).toLocaleString('zh-CN',{maximumFractionDigits:2});
  const norm=v=>String(v??'').replace(/^\uFEFF/,'').trim();
  const key=r=>[r.sku,r.type,r.warehouse,r.market,r.reference,r.currency].map(v=>norm(v).toLowerCase()).join('\u001f');
  function validate(raw){
    const r={id:raw.id||uid()}; for(const f of fields)r[f]=norm(raw[f]);
    if(!r.sku||!r.warehouse||!Object.hasOwn(types,r.type))throw Error('请填写 SKU、仓库和有效库存类型');
    if(!/^\d+$/.test(r.qty)||!Number.isSafeInteger(+r.qty))throw Error('数量必须为非负整数');
    r.qty=+r.qty;
    if(!currencies.includes(r.currency))throw Error('请选择支持的币种');
    if(r.cost==='')r.cost=null;else{r.cost=Number(r.cost);if(!Number.isFinite(r.cost)||r.cost<0)throw Error('单位成本必须为非负数字');}
    if(r.price==='')r.price=null;else{r.price=Number(r.price);if(!Number.isFinite(r.price)||r.price<0)throw Error('单位售价必须为非负数字');}
    return r;
  }
  function summarize(rows){
    const s={onHand:0,transit:0,sku:0,values:{},sales:{},missing:0,missingPrice:0,missingProfit:0,byType:{official:0,third:0,own:0,transit:0}};
    const skus=new Set();
    for(const r of rows){
      skus.add(r.sku);s.byType[r.type]+=r.qty;
      if(r.type==='transit')s.transit+=r.qty;else s.onHand+=r.qty;
      if(r.qty&&r.cost==null)s.missing++;
      if(r.qty&&r.price==null)s.missingPrice++;
      if(r.qty&&(r.price==null||r.cost==null))s.missingProfit++;
      const bucket=r.type==='transit'?'transit':'onHand';
      if(r.cost!=null){
        if(!s.values[r.currency])s.values[r.currency]={onHand:0,transit:0};
        s.values[r.currency][bucket]+=r.qty*r.cost;
      }
      if(r.price!=null){
        if(!s.sales[r.currency])s.sales[r.currency]={onHand:0,transit:0,profitOnHand:0,profitTransit:0,profitRows:0};
        s.sales[r.currency][bucket]+=r.qty*r.price;
        if(r.cost!=null){s.sales[r.currency][bucket==='onHand'?'profitOnHand':'profitTransit']+=r.qty*(r.price-r.cost);if(r.qty)s.sales[r.currency].profitRows++;}
      }
    }
    s.sku=skus.size;return s;
  }
  function mount(host){
    let rows=[],storageOK=true,query='',filter='all',market='all',warehouse='all',view='detail',sort='sku',direction=1,pending=[],dialogMode='',entryOpen=false;
    try{const data=JSON.parse(localStorage.getItem(STORAGE)||'[]');if(Array.isArray(data))rows=data.map(validate);}catch(_){storageOK=false;}
    function save(){try{localStorage.setItem(STORAGE,JSON.stringify(rows));storageOK=true;}catch(_){storageOK=false;}}
    const opt=(v,label,selected)=>`<option value="${esc(v)}" ${v===selected?'selected':''}>${esc(label)}</option>`;
    const opts=(obj,selected)=>Object.entries(obj).map(([v,l])=>opt(v,l,selected)).join('');
    const money=values=>Object.entries(values).map(([c,n])=>c+' '+fmt(n)).join(' · ')||'—';
    function render(){
      const s=summarize(rows),ms=[...new Set(rows.map(r=>r.market).filter(Boolean))].sort(),wh=[...new Set(rows.map(r=>r.warehouse))].sort();
      if(market!=='all'&&!ms.includes(market))market='all';if(warehouse!=='all'&&!wh.includes(warehouse))warehouse='all';
      host.innerHTML=`<section class="wb-board">
        <header class="wb-header"><div><p>WAREHOUSE OVERVIEW</p><h1>多仓库存总览</h1><span>汇总官方仓、第三方海外仓、自有仓与在途货物</span></div><div class="wb-header-action"><div class="wb-header-buttons"><button type="button" data-act="start-entry" class="wb-add-hero"><span aria-hidden="true">＋</span> 新增库存</button><button type="button" data-act="export" class="wb-export-hero" ${rows.length?'':'disabled'}>导出 Excel</button></div><small>填写数量、成本与售价，自动统计</small></div></header>
        <div class="wb-actions"><button data-act="transfer" ${rows.some(r=>r.type!=='transit'&&r.qty>0)?'':'disabled'}>发货 / 调拨</button><button data-act="receive" ${rows.some(r=>r.type==='transit'&&r.qty>0)?'':'disabled'}>在途签收</button><button data-act="import">导入 Excel / CSV</button><button data-act="template">下载导入模板</button></div>
        ${entryOpen?`<section class="wb-entry-panel" id="wbEntryPanel"><div class="wb-entry-heading"><div><h2>新增库存</h2><p>填写数量、单位成本和售价，自动计算货值与预计销售额。</p></div><button type="button" data-act="close-entry">收起</button></div>${quickEntry()}</section>`:''}
        <div class="wb-notice">${storageOK?'数据保存在当前浏览器，建议定期导出备份。':'浏览器存储不可用或原数据读取失败，请导出备份。'} 在途单独登记，避免与入库库存重复计算。</div>
        <div class="wb-stats">${statsMarkup(s)}</div>
        <section class="wb-section"><div class="wb-section-head"><div><h2>库存明细</h2><small id="wb-count"></small></div><div class="wb-switch"><button data-view="detail" class="${view==='detail'?'active':''}">分仓明细</button><button data-view="sku" class="${view==='sku'?'active':''}">按 SKU 汇总</button></div></div>
          <div class="wb-filters"><input data-filter="query" placeholder="搜索 SKU、产品、仓库、运单" value="${esc(query)}"><select data-filter="type">${opt('all','全部库存类型',filter)}${opts(types,filter)}</select><select data-filter="market">${opt('all','全部站点',market)}${ms.map(m=>opt(m,m,market)).join('')}</select><select data-filter="warehouse">${opt('all','全部仓库',warehouse)}${wh.map(w=>opt(w,w,warehouse)).join('')}</select></div>
          <div class="wb-table-wrap"><table><thead id="wb-head"></thead><tbody id="wb-body"></tbody></table></div>
          ${!rows.length?'<div class="wb-empty"><b>还没有库存记录</b><p>手动新增一条，或下载模板填写后导入。</p><button data-act="start-entry" class="wb-primary">新增第一条库存</button> <button data-act="demo">载入示例数据</button></div>':''}
        </section>
        <dialog class="wb-dialog"><div class="wb-dialog-content"></div></dialog>
        <input type="file" class="wb-file" accept=".xlsx,.xls,.csv" hidden><p class="wb-message" role="status"></p>
      </section>`;
      drawTable();
    }
    function statsMarkup(s){return `        <p class="wb-caption">全部库存汇总 · 不受下方筛选影响</p><div class="wb-kpis">
          <article><span>在库总数量</span><strong>${fmt(s.onHand)}</strong><small>不含在途</small></article>
          <article><span>在途数量</span><strong>${fmt(s.transit)}</strong><small>尚未入库</small></article>
          <article><span>在库货值</span><strong class="wb-money">${esc(money(Object.fromEntries(Object.entries(s.values).map(([c,v])=>[c,v.onHand]))))}</strong><small>数量 × 单位成本</small></article>
          <article><span>在途货值</span><strong class="wb-money">${esc(money(Object.fromEntries(Object.entries(s.values).map(([c,v])=>[c,v.transit]))))}</strong><small>按原币种分别统计</small></article>
          <article><span>SKU 数量</span><strong>${fmt(s.sku)}</strong><small>${fmt(rows.length)} 条库存记录</small></article>
        </div>
        <div class="wb-finance">
          <article><span>在库预计销售额</span><strong>${esc(money(Object.fromEntries(Object.entries(s.sales).map(([c,v])=>[c,v.onHand]))))}</strong><small>在库数量 × 单位售价</small></article>
          <article><span>在途预计销售额</span><strong>${esc(money(Object.fromEntries(Object.entries(s.sales).map(([c,v])=>[c,v.transit]))))}</strong><small>在途数量 × 单位售价</small></article>
          <article><span>预计毛利 · 在库及在途</span><strong>${esc(money(Object.fromEntries(Object.entries(s.sales).filter(([,v])=>v.profitRows>0).map(([c,v])=>[c,v.profitOnHand+v.profitTransit]))))}</strong><small>（售价 − 单位成本）× 数量</small></article>
        </div>
        <p class="wb-profit-note">毛利未扣除平台佣金、广告、物流、税费及退货等费用。不同币种分别统计。</p>
        ${s.missingPrice||s.missingProfit?`<p class="wb-warn">有 ${s.missingPrice} 条记录缺售价，${s.missingProfit} 条缺成本或售价。销售额和毛利仅统计资料齐全的对应记录。</p>`:''}
        <div class="wb-distribution">${Object.entries(types).map(([k,l])=>`<div><i class="wb-dot ${k}"></i><span>${l}</span><b>${fmt(s.byType[k])}</b></div>`).join('')}</div>
        ${s.missing?`<p class="wb-warn">${s.missing} 条有数量的记录未填写成本，货值未计入这些记录。</p>`:''}
`;}
    function quickEntry(){
      const input=(name,label,attrs='')=>`<label>${label}<input name="${name}" ${attrs}></label>`;
      return `<form class="wb-quick" data-form="quick">
        ${input('sku','SKU *','required placeholder="如 ABC-001"')}
        ${input('name','产品名称','placeholder="商品名称"')}
        <label>库存类型<select name="type">${opts(types,'official')}</select></label>
        ${input('warehouse','仓库 / 目的仓 *','required placeholder="如 FBA US"')}
        ${input('market','站点','placeholder="US"')}
        ${input('reference','批次 / 运单','placeholder="可选"')}
        ${input('qty','数量 *','type="number" min="0" step="1" required placeholder="0"')}
        ${input('cost','单位成本','type="number" min="0" step="any" placeholder="可留空"')}
        ${input('price','单位售价','type="number" min="0" step="any" placeholder="可留空"')}
        <label>币种<select name="currency">${currencies.map(c=>opt(c,c,'USD')).join('')}</select></label>
        <label>成本货值<output class="wb-preview">—</output></label><label>预计销售额<output class="wb-sales-preview">—</output></label><label>预计毛利<output class="wb-profit-preview">—</output></label>
        <button class="wb-primary">添加库存</button>
        <p class="wb-form-error" role="alert"></p>
      </form>`;
    }
    function refreshStats(){
      host.querySelector('.wb-stats').innerHTML=statsMarkup(summarize(rows));
      const transfer=host.querySelector('[data-act="transfer"]'),receive=host.querySelector('[data-act="receive"]');
      if(transfer)transfer.disabled=!rows.some(r=>r.type!=='transit'&&r.qty>0);
      if(receive)receive.disabled=!rows.some(r=>r.type==='transit'&&r.qty>0);
    }
    function rowValue(r){return r.cost==null?'—':r.currency+' '+fmt(r.qty*r.cost);}
    function filtered(){
      const q=query.toLowerCase();
      return rows.filter(r=>(filter==='all'||r.type===filter)&&(market==='all'||r.market===market)&&(warehouse==='all'||r.warehouse===warehouse)&&(!q||fields.some(f=>String(r[f]??'').toLowerCase().includes(q))));
    }
    function measure(r){
      return {value:r.cost==null?null:r.qty*r.cost,sales:r.price==null?null:r.qty*r.price,
        profit:r.cost==null||r.price==null?null:r.qty*(r.price-r.cost)};
    }
    function calcText(n,currency){return n==null?'—':currency+' '+fmt(n);}
    function drawTable(){
      const data=filtered(),head=host.querySelector('#wb-head'),body=host.querySelector('#wb-body');
      host.querySelector('#wb-count').textContent=`显示 ${data.length} / ${rows.length} 条记录`;
      const cols=view==='detail'?
        [['sku','SKU'],['name','产品'],['type','库存类型'],['warehouse','仓库 / 目的仓'],['market','站点'],['reference','批次 / 运单'],['qty','数量'],['cost','单位成本'],['price','单位售价'],['currency','币种'],['value','成本货值'],['sales','预计销售额'],['profit','预计毛利']]:
        [['sku','SKU'],['name','产品'],['currency','币种'],['official','官方仓'],['third','第三方海外仓'],['own','自有仓'],['transit','在途数量'],['total','合计数量'],['value','成本货值'],['sales','预计销售额'],['profit','预计毛利']];
      head.innerHTML='<tr>'+cols.map(([k,l])=>`<th><button data-sort="${k}">${l} ${sort===k?(direction===1?'↑':'↓'):'↕'}</button></th>`).join('')+(view==='detail'?'<th>操作</th>':'')+'</tr>';
      let list;
      if(view==='detail')list=data.map(r=>({...r,...measure(r)}));
      else{
        const groups=new Map();
        for(const r of data){const k=JSON.stringify([r.sku,r.currency]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
        list=[...groups.values()].map(rs=>{
          const v=summarize(rs),c=rs[0].currency,sales=v.sales[c],cost=v.values[c];
          return {sku:rs[0].sku,name:rs.find(r=>r.name)?.name||'',currency:c,official:v.byType.official,third:v.byType.third,own:v.byType.own,transit:v.transit,total:v.onHand+v.transit,
            value:cost?cost.onHand+cost.transit:null,sales:sales?sales.onHand+sales.transit:null,
            profit:sales&&rs.some(r=>r.qty&&r.price!=null&&r.cost!=null)?sales.profitOnHand+sales.profitTransit:null};
        });
      }
      list.sort((a,b)=>{const x=a[sort]??'',y=b[sort]??'';return direction*(typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),'zh-CN',{numeric:true}));});
      body.innerHTML=list.map(r=>'<tr>'+cols.map(([k])=>{
        if(view==='detail'&&['qty','cost','price'].includes(k)){
          const label={qty:'数量',cost:'单位成本',price:'单位售价'}[k];
          return `<td><input class="wb-inline" aria-label="${label}" data-row="${esc(r.id)}" data-field="${k}" type="number" min="0" step="${k==='qty'?'1':'any'}" value="${esc(r[k]??'')}" placeholder="未填写"></td>`;
        }
        if(['value','sales','profit'].includes(k)){
          const attr=view==='detail'?` data-calc="${k}" data-id="${esc(r.id)}"`:'';
          return `<td${attr}>${esc(calcText(r[k],r.currency))}</td>`;
        }
        return `<td>${esc(k==='type'?types[r.type]:r[k]==null||r[k]===''?'—':typeof r[k]==='number'?fmt(r[k]):r[k])}</td>`;
      }).join('')+(view==='detail'?`<td class="wb-row-actions"><button data-edit="${esc(r.id)}">编辑</button><button data-delete="${esc(r.id)}">删除</button></td>`:'')+'</tr>').join('')||`<tr><td colspan="${cols.length+1}">暂无匹配记录</td></tr>`;
    }
    function message(s){host.querySelector('.wb-message').textContent=s;}
    function showDialog(mode,html){dialogMode=mode;const d=host.querySelector('.wb-dialog');d.querySelector('.wb-dialog-content').innerHTML=html;if(!d.open)d.showModal();}
    function form(r={}){
      const inp=(f,label,extra='')=>`<label>${label}<input name="${f}" value="${esc(r[f]??'')}" ${extra}></label>`;
      showDialog('edit',`<h2>${r.id?'编辑库存':'新增库存'}</h2><form class="wb-form" data-form="edit">
        <input type="hidden" name="id" value="${esc(r.id||'')}">
        ${inp('sku','SKU *','required')}${inp('name','产品名称')}
        <label>库存类型 *<select name="type">${opts(types,r.type||'official')}</select></label>
        ${inp('warehouse','仓库 / 目的仓 *','required placeholder="如 FBA LAX9 / 德国海外仓"')}
        ${inp('market','站点 / 国家','placeholder="如 US、DE、UK"')}${inp('reference','批次 / 运单号')}
        ${inp('qty','数量 *','type="number" min="0" step="1" required')}${inp('cost','单位成本','type="number" min="0" step="any" placeholder="未知可留空"')}${inp('price','单位售价','type="number" min="0" step="any" placeholder="未知可留空"')}
        <label>币种 *<select name="currency">${currencies.map(c=>opt(c,c,r.currency||'USD')).join('')}</select></label>
        ${inp('note','备注')}<div class="wb-dialog-actions"><button type="button" data-act="close">取消</button><button class="wb-primary">保存</button></div>
        <p class="wb-form-error" role="alert"></p></form>`);
    }
    function movementForm(receiving){
      const available=rows.filter(r=>r.qty>0&&(receiving?r.type==='transit':r.type!=='transit'));
      if(!available.length)return;
      showDialog(receiving?'receive':'transfer',`<h2>${receiving?'在途签收':'发货 / 调拨'}</h2>
        <p>${receiving?'签收数量将转入目的仓，剩余数量继续计为在途。':'发出数量将从原仓扣减，并登记为在途。'}</p>
        <form class="wb-form" data-form="${receiving?'receive':'transfer'}">
        <label>${receiving?'选择在途记录':'选择发出库存'}<select name="source" required>${available.map(r=>opt(r.id,r.sku+' · '+r.warehouse+' · '+r.qty+' 件'+(r.reference?' · '+r.reference:''),'')).join('')}</select></label>
        ${receiving?'':`<label>目的仓名称<input name="destination" required></label><label>目的站点 / 国家<input name="market"></label><label>运单号<input name="reference" placeholder="留空自动生成"></label>`}
        <label>本次数量<input name="qty" type="number" min="1" step="1" required></label>
        ${receiving?`<label>签收仓类型<select name="targetType">${opts({official:types.official,third:types.third,own:types.own},'official')}</select></label>`:''}
        <div class="wb-dialog-actions"><button type="button" data-act="close">取消</button><button class="wb-primary">确认</button></div>
        <p class="wb-form-error" role="alert"></p></form>`);
    }
    function moveStock(data,receiving){
      const next=rows.map(r=>({...r})),source=next.find(r=>r.id===data.source),q=Number(data.qty);
      if(!source||!Number.isSafeInteger(q)||q<=0||q>source.qty||(receiving?source.type!=='transit':source.type==='transit'))throw Error('数量超出可用库存或记录无效。');
      let target;
      if(receiving){
        if(!['official','third','own'].includes(data.targetType))throw Error('请选择签收仓类型。');
        target=validate({...source,id:'',type:data.targetType,reference:'',qty:q});
      }else{
        const dest=norm(data.destination);
        if(!dest||dest.toLowerCase()===source.warehouse.toLowerCase())throw Error('目的仓须与发出仓不同。');
        target=validate({...source,id:'',type:'transit',warehouse:dest,market:norm(data.market)||source.market,reference:norm(data.reference)||'TR-'+uid(),qty:q});
      }
      const existing=next.find(r=>key(r)===key(target));
      if(existing){
        if(existing.cost!==target.cost)throw Error('目标记录的单位成本不同，请先核对成本。');
        if(!Number.isSafeInteger(existing.qty+q))throw Error('数量超出范围。');
        if(existing.price!=null&&target.price!=null&&existing.price!==target.price)throw Error('目标记录的售价不同，请先核对售价。');
        if(existing.price==null&&target.price!=null)existing.price=target.price;
        existing.qty+=q;
      }else next.push(target);
      source.qty-=q;
      rows=next;
    }
    function close(){host.querySelector('.wb-dialog').close();pending=[];dialogMode='';}
    function upsert(r){
      const existing=rows.find(x=>key(x)===key(r)&&x.id!==r.id);
      if(existing)throw Error('相同 SKU、仓库、类型、站点、批次和币种的记录已存在，请编辑原记录或填写不同批次。');
      const i=rows.findIndex(x=>x.id===r.id);if(i<0)rows.push(r);else rows[i]=r;
    }
    function exportFile(template=false){
      if(!root.XLSX){message('Excel 组件未加载，请刷新后重试。');return;}
      const data=template?[headings,['SKU-001','示例产品','官方仓','FBA US','US','LOT-001',100,12.5,'USD','请替换示例',20]]:
        [[...headings,'成本货值','预计销售额','预计毛利'],...rows.map(r=>{const m=measure(r);return [r.sku,r.name,types[r.type],r.warehouse,r.market,r.reference,r.qty,r.cost??'',r.currency,r.note,r.price??'',m.value??'',m.sales??'',m.profit??''];})];
      const ws=root.XLSX.utils.aoa_to_sheet(data);ws['!cols']=data[0].map(()=>({wch:18}));
      const wb=root.XLSX.utils.book_new();root.XLSX.utils.book_append_sheet(wb,ws,'库存台账');
      if(!template){
        const groups=new Map();
        for(const r of rows){const k=JSON.stringify([r.sku,r.currency]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
        const summary=[['SKU','产品名称','币种','官方仓数量','第三方海外仓数量','自有仓数量','在途数量','总数量','在库成本货值','在途成本货值','在库预计销售额','在途预计销售额','预计毛利（在库及在途）','缺成本记录数','缺售价记录数','缺毛利数据记录数']];
        for(const rs of groups.values()){
          const v=summarize(rs),c=rs[0].currency,cost=v.values[c],sales=v.sales[c];
          summary.push([rs[0].sku,rs.find(r=>r.name)?.name||'',c,v.byType.official,v.byType.third,v.byType.own,v.transit,v.onHand+v.transit,
            cost?.onHand??'',cost?.transit??'',sales?.onHand??'',sales?.transit??'',sales?.profitRows?sales.profitOnHand+sales.profitTransit:'',v.missing,v.missingPrice,v.missingProfit]);
        }
        const sheet=root.XLSX.utils.aoa_to_sheet(summary);sheet['!cols']=summary[0].map(()=>({wch:20}));
        root.XLSX.utils.book_append_sheet(wb,sheet,'SKU汇总');
      }
      root.XLSX.writeFile(wb,template?'多仓库存导入模板.xlsx':'多仓库存台账.xlsx');
    }
    async function readFile(file){
      if(!file)return;
      if(!root.XLSX){message('Excel 组件未加载。');return;}
      if(file.size>20*1024*1024){message('文件不能超过 20 MB。');return;}
      try{
        const wb=root.XLSX.read(await file.arrayBuffer(),{type:'array'}),data=root.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:'',raw:false});
        if(data.length<2)throw Error('首个工作表没有数据行。');
        if(data.length>10001)throw Error('单次最多导入 10000 行。');
        const normHeader=v=>norm(v).toLowerCase().replace(/[_-]+/g,' ').replace(/\s+/g,' ');
        const header=data[0].map(normHeader),map={};
        for(const f of fields)map[f]=header.findIndex(h=>aliases[f].some(a=>normHeader(a)===h));
        if(map.sku<0||map.qty<0)throw Error('缺少 SKU 或数量列，请使用导入模板。');
        const errors=[];pending=[];
        for(let i=1;i<data.length;i++){
          if(data[i].every(v=>!norm(v)))continue;
          const raw=Object.fromEntries(fields.map(f=>[f,map[f]<0?'':data[i][map[f]]]));
          raw.type=Object.keys(types).find(k=>k===norm(raw.type).toLowerCase()||types[k]===norm(raw.type))||raw.type;
          pending.push({raw,line:i+1});
        }
        if(!pending.length)throw Error('没有可导入的数据。');
        showDialog('import',`<h2>确认导入</h2><p>共 ${pending.length} 行。缺失的类型、仓库和币种使用下方默认值。相同记录将更新数量与成本。</p>
          <form data-form="import" class="wb-form"><label>默认类型<select name="type">${opts(types,'official')}</select></label>
          <label>默认仓库<input name="warehouse" placeholder="如 FBA US"></label>
          <label>默认币种<select name="currency">${currencies.map(c=>opt(c,c,'USD')).join('')}</select></label>
          <label>默认站点<input name="market" placeholder="如 US"></label>
          <div class="wb-import-preview">${pending.slice(0,5).map(p=>`<div>第 ${p.line} 行 · ${esc(p.raw.sku)} · 数量 ${esc(p.raw.qty)}</div>`).join('')}</div>
          <div class="wb-dialog-actions"><button type="button" data-act="close">取消</button><button class="wb-primary">确认导入</button></div><p class="wb-form-error" role="alert"></p></form>`);
      }catch(e){message(e.message||'文件解析失败');}
    }
    host.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      const act=b.dataset.act;
      if(act==='start-entry'){
        entryOpen=true;render();
        const panel=host.querySelector('#wbEntryPanel');
        panel.scrollIntoView({behavior:'smooth',block:'nearest'});
        panel.querySelector('[name="sku"]').focus({preventScroll:true});
      }
      if(act==='close-entry'){entryOpen=false;render();host.querySelector('.wb-add-hero').focus();}
      if(act==='add')form();
      if(act==='transfer'||act==='receive')movementForm(act==='receive');
      if(act==='close')close();
      if(act==='import')host.querySelector('.wb-file').click();
      if(act==='template')exportFile(true);
      if(act==='export')exportFile();
      if(b.dataset.edit){const r=rows.find(x=>x.id===b.dataset.edit);if(r)form(r);}
      if(b.dataset.delete&&confirm('删除这条库存记录？')){rows=rows.filter(r=>r.id!==b.dataset.delete);save();render();message('已删除。');}
      if(act==='demo'&&!rows.length){
        rows=[['SKU-A','产品 A','official','FBA US','US','',120,12,'USD'],['SKU-A','产品 A','third','洛杉矶海外仓','US','',240,12,'USD'],['SKU-A','产品 A','transit','FBA US','US','SHIP-001',80,12,'USD'],['SKU-B','产品 B','third','德国海外仓','DE','',75,9,'EUR']].map(a=>validate(Object.fromEntries(fields.map((f,i)=>[f,a[i]??'']))));
        save();render();message('已载入示例，可逐条编辑或删除。');
      }
      if(b.dataset.view){view=b.dataset.view;sort='sku';direction=1;render();}
      if(b.dataset.sort){const k=b.dataset.sort;direction=sort===k?-direction:1;sort=k;drawTable();}
    };
    host.oninput=e=>{
      const el=e.target;
      if(el.dataset.filter==='query'){query=el.value;drawTable();return;}
      if(el.closest('[data-form="quick"]')){
        const form=el.closest('form'),q=form.elements.qty.value,c=form.elements.cost.value,p=form.elements.price.value,cur=form.elements.currency.value;
        const valid=v=>v!==''&&Number.isFinite(Number(v))&&Number(v)>=0;
        const amount=(v)=>valid(q)&&valid(v)?calcText(Number(q)*Number(v),cur):'—';
        form.querySelector('.wb-preview').textContent=amount(c);
        form.querySelector('.wb-sales-preview').textContent=amount(p);
        form.querySelector('.wb-profit-preview').textContent=valid(q)&&valid(c)&&valid(p)?calcText(Number(q)*(Number(p)-Number(c)),cur):'—';
      }
      if(!el.dataset.row)return;
      const r=rows.find(x=>x.id===el.dataset.row),f=el.dataset.field;
      if(!r||!['qty','cost','price'].includes(f))return;
      const v=el.value===''?null:Number(el.value);
      const valid=f==='qty'?v!==null&&Number.isSafeInteger(v)&&v>=0:v===null||Number.isFinite(v)&&v>=0;
      el.setCustomValidity(valid?'':'请输入有效的非负数，数量须为整数。');
      if(!valid)return;
      r[f]=v;save();refreshStats();
      const values=measure(r);
      for(const cell of host.querySelectorAll('[data-calc]'))if(cell.dataset.id===r.id)cell.textContent=calcText(values[cell.dataset.calc],r.currency);
    };
    host.onfocusout=e=>{
      const el=e.target;if(!el.dataset.row)return;
      const r=rows.find(x=>x.id===el.dataset.row);
      if(r){el.value=r[el.dataset.field]??'';el.setCustomValidity('');}
    };
    host.onchange=e=>{
      if(e.target.closest('[data-form="quick"]'))e.target.dispatchEvent(new Event('input',{bubbles:true}));
      if(e.target.classList.contains('wb-file')){const f=e.target.files[0];e.target.value='';readFile(f);}
      if(e.target.dataset.filter==='type'){filter=e.target.value;drawTable();}
      if(e.target.dataset.filter==='market'){market=e.target.value;drawTable();}
      if(e.target.dataset.filter==='warehouse'){warehouse=e.target.value;drawTable();}
    };
    host.onsubmit=e=>{
      const f=e.target;if(!f.dataset.form)return;e.preventDefault();
      const data=Object.fromEntries(new FormData(f)),err=f.querySelector('.wb-form-error');
      try{
        if(f.dataset.form==='quick'){
          const r=validate({...data,id:''});upsert(r);save();render();message('库存已添加，货值已更新。');host.querySelector('#wbEntryPanel [name="sku"]')?.focus({preventScroll:true});return;
        }
        if(f.dataset.form==='transfer'||f.dataset.form==='receive'){moveStock(data,f.dataset.form==='receive');}
        else if(f.dataset.form==='edit'){upsert(validate(data));}
        else{
          const changes=pending.map(p=>{try{return validate({...p.raw,type:p.raw.type||data.type,warehouse:p.raw.warehouse||data.warehouse,currency:(p.raw.currency||data.currency).toUpperCase(),market:p.raw.market||data.market});}catch(e){throw Error('第 '+p.line+' 行：'+e.message);}});
          const next=rows.map(r=>({...r}));
          for(const r of changes){const i=next.findIndex(x=>key(x)===key(r));if(i<0)next.push(r);else next[i]={...r,id:next[i].id};}
          rows=next;
        }
        close();save();render();message('库存已保存。');
      }catch(e){err.textContent=e.message;}
    };
    render();
  }
  root.WarehouseBoard=Object.freeze({mount,validate,summarize,key});
  if(typeof module==='object'&&module.exports)module.exports=root.WarehouseBoard;
})(typeof globalThis!=='undefined'?globalThis:this);
