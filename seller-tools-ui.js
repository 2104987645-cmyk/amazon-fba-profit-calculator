(function(root){
  'use strict';
  function mount(host,tab){
    const E=root.SellerToolsEngine;
    const labels={units:'单位换算',fees:'FBA 费用查询',restock:'补货模拟',translate:'翻译工具'};
    const paths={units:'#/tools',fees:'#/tools/fees',restock:'#/tools/restock',translate:'#/tools/translate'};
    const markets={US:'美国 · USD',UK:'英国 · GBP',DE:'德国 · EUR',FR:'法国 · EUR',IT:'意大利 · EUR',ES:'西班牙 · EUR'};
    const now=new Date();
    const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const opts=obj=>Object.entries(obj).map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('');
    const unitOpts=kind=>opts(Object.fromEntries(Object.keys(E.units[kind]).map(x=>[x,x])));
    function field(label,name,value='',type='number',extra=''){
      return '<label class="st-field"><span>'+label+'</span><input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+(type==='number'?((extra.includes('min=')?'':'min="0" ')+(extra.includes('step=')?'':'step="any" ')):'')+extra+'></label>';
    }
    function select(label,name,options){return '<label class="st-field"><span>'+label+'</span><select name="'+name+'">'+options+'</select></label>';}
    const content=tab==='translate'?'':tab==='fees'?feesMarkup():tab==='restock'?restockMarkup():unitsMarkup();
    host.innerHTML='<section class="seller-tools"><header class="st-header"><p>SELLER TOOLKIT</p><h1>卖家实用工具</h1><span>包装换算、费用试算、补货预测与跨境翻译</span></header>'+
      '<nav class="st-tabs" aria-label="工具分类">'+Object.keys(labels).map(k=>'<a href="'+paths[k]+'" '+(k===tab?'aria-current="page"':'')+'>'+labels[k]+'</a>').join('')+'</nav>'+
      '<form class="st-content" novalidate>'+content+'</form></section>';
    if(tab==='translate'){const area=host.querySelector('.st-content');area.outerHTML='<div class="st-content"></div>';root.SellerTranslation.mount(host.querySelector('.st-content'));return;}
    const form=host.querySelector('form');
    if(tab!=='fees') form.addEventListener('submit',e=>e.preventDefault());
    const get=name=>form.elements.namedItem(name);
    const val=name=>get(name).value;
    const put=(name,v)=>{get(name).value=String(v);};
    const text=(selector,value)=>{host.querySelector(selector).textContent=value;};
    const fmt=n=>n===null||n===undefined?'—':Number(n).toLocaleString('zh-CN',{maximumSignificantDigits:9});
    function unitsMarkup(){
      return '<div class="st-panel"><h2>单位换算</h2><p>即时换算包装尺寸、重量和体积。</p><div class="st-fields">'+
        select('换算类型','kind',opts({length:'长度',weight:'重量',volume:'体积'}))+
        field('数值','amount','1')+select('原单位','from',unitOpts('length'))+select('目标单位','to',unitOpts('length'))+
        '</div><div class="st-result" aria-live="polite"><span>换算结果</span><strong class="st-converted"></strong></div></div>'+
        '<div class="st-panel st-package"><h2>包装尺寸换算</h2><p>输入包装数据，换算为费用估算所需的厘米和千克。</p><div class="st-fields">'+
        field('长','length','20')+field('宽','width','15')+field('高','height','5')+
        select('长度单位','lengthUnit',unitOpts('length'))+field('重量','weight','0.5')+select('重量单位','weightUnit',unitOpts('weight'))+
        '</div><p class="st-package-result" aria-live="polite"></p><button type="button" class="st-primary st-to-fees">带入费用查询 →</button></div>';
    }
    function feesMarkup(){
      return '<div class="st-panel"><h2>FBA 费用查询</h2><p>基于仓库内置费率版本试算。尺寸使用含包装数据，价格使用折后成交价。</p><div class="st-fields">'+
        select('站点','marketplace',opts(markets))+field('配送日期','date',today,'date')+
        field('包装长（cm）','length','20')+field('包装宽（cm）','width','15')+field('包装高（cm）','height','5')+
        field('包装重量（kg）','weight','0.5')+field('折后成交价（站点币种，欧洲含税）','price','25')+
        field('预计仓储天数','days','30','number','max="365" step="1"')+
        '<div class="st-us">'+select('美国低价 FBA 资格','lowPriceEligible',opts({'':'请选择（低于 $10 时必选）',yes:'符合',no:'不符合'}))+'</div>'+
        '<div class="st-eu" hidden>'+select('欧洲低价商品类别','euLowCategory',opts({'':'请选择（涉及低价时必选）',general:'一般类别',restricted:'指定类别'}))+'</div>'+
        '<div class="st-de" hidden>'+select('德国仓储计划','germanProgram',opts({'':'请选择',cep:'CEP',local:'仅德国仓'}))+'</div>'+
        '</div><div class="st-actions"><button class="st-primary" type="submit">计算费用</button><button class="st-secondary st-to-profit" type="button" disabled>带包装参数到利润表 →</button></div>'+
        '<div class="st-result st-fee-result" aria-live="polite">填写参数后计算费用。</div>'+
        '<p class="st-muted">仅适用于已支持的普通标准商品。未计库龄、利用率、入库配置等额外费用。实际费用以 Amazon 账单与官方费率为准。带入利润表只复制包装和站点等参数，售价与折扣沿用利润表。</p></div>'+
        '<details class="st-panel st-rate-details"><summary>查看当前版本费率表</summary><p class="st-rate-note"></p><div class="st-table-wrap"><table><thead><tr><th>尺寸档</th><th>重量上限</th><th>基础配送费</th><th>含附加费</th></tr></thead><tbody class="st-rate-body"></tbody></table></div><p><a class="st-source" target="_blank" rel="noopener noreferrer">查看 Amazon 官方费率来源 ↗</a></p></details>';
    }
    function restockMarkup(){
      return '<div class="st-panel"><h2>补货模拟</h2><p>按预计日销量、交期和安全库存，比较三种增长情景。</p><div class="st-fields">'+
        field('预测起始日期','date',today,'date')+field('当前可售库存（件）','stock','300','number','step="1"')+
        field('基准日销量（件）','daily','12')+field('预计销量变化（%）','growth','20','number','min="-100" max="300"')+
        field('采购生产天数','production','15','number','max="180" step="1"')+field('运输与入仓天数','transit','30','number','max="185" step="1"')+
        field('补货到仓后覆盖天数','coverage','30','number','max="180" step="1"')+field('安全库存天数','safety','10','number','max="90" step="1"')+
        field('已确认在途数量（件）','inbound','0','number','step="1"')+field('在途距今到仓天数','inboundDay','0','number','max="730" step="1"')+
        '</div><div class="st-restock-result" aria-live="polite"></div><p class="st-muted">保守与增长情景在基准变化率上分别减、加 20 个百分点。按每日均匀销量、到仓当天可售且缺货需求流失估算；在途仅支持一批。建议量覆盖交期后的目标天数和安全库存。</p></div>';
    }
    if(tab==='units'){
      put('to','cm');put('lengthUnit','cm');put('weightUnit','kg');
      function update(){
        const result=E.convert(val('amount'),val('kind'),val('from'),val('to'));
        text('.st-converted',result===null?'请输入有效数值':fmt(result)+' '+val('to'));
        const p=E.packageToMetric(Object.fromEntries(['length','width','height','lengthUnit','weight','weightUnit'].map(k=>[k,val(k)])));
        text('.st-package-result',p?'换算结果　'+fmt(p.length)+' × '+fmt(p.width)+' × '+fmt(p.height)+' cm · '+fmt(p.weight)+' kg · '+fmt(p.volumeCm3)+' cm³':'请输入大于零的包装尺寸和重量。');
        host.querySelector('.st-to-fees').disabled=!p;
      }
      get('kind').addEventListener('change',()=>{
        const k=val('kind');get('from').innerHTML=unitOpts(k);get('to').innerHTML=unitOpts(k);
        get('to').selectedIndex=Math.min(1,get('to').options.length-1);update();
      });
      host.querySelector('.st-to-fees').addEventListener('click',()=>{
        const p=E.packageToMetric(Object.fromEntries(['length','width','height','lengthUnit','weight','weightUnit'].map(k=>[k,val(k)])));
        if(p){root.SellerToolsUI.pendingPackage=p;location.hash='#/tools/fees';}
      });
      host.querySelector('.st-content').addEventListener('input',update);
      host.querySelector('.st-content').addEventListener('change',update);update();
    } else if(tab==='fees'){
      if(root.SellerToolsUI.pendingPackage){
        const p=root.SellerToolsUI.pendingPackage;
        for(const k of ['length','width','height','weight']) put(k,p[k]);
        root.SellerToolsUI.pendingPackage=null;
      }
      let last=null;
      function params(){
        return {marketplace:val('marketplace'),date:val('date'),kind:'standard',length:val('length'),width:val('width'),height:val('height'),
          weight:val('weight'),price:val('price'),days:val('days'),lowPriceEligible:val('lowPriceEligible')===''?undefined:val('lowPriceEligible')==='yes',
          euLowCategory:val('euLowCategory'),germanProgram:val('germanProgram')};
      }
      function visibility(){
        const m=val('marketplace');
        host.querySelector('.st-us').hidden=m!=='US';
        host.querySelector('.st-eu').hidden=m==='US';
        host.querySelector('.st-de').hidden=m!=='DE';
      }
      function rates(){
        const r=root.FbaFeeEngine.referenceRows(params()), body=host.querySelector('.st-rate-body');
        body.replaceChildren();
        text('.st-rate-note',r.error||('费率版本 '+r.version+' · 附加费 '+fmt(r.surcharge*100)+'%。'+r.note));
        const source=host.querySelector('.st-source');
        if(r.source){source.href=r.source;source.hidden=false;}else source.hidden=true;
        for(const row of r.rows||[]){
          const tr=document.createElement('tr');
          for(const v of [row.tier,row.limit,r.currency+row.base.toFixed(2),r.currency+row.total.toFixed(2)]){
            const td=document.createElement('td');td.textContent=v;tr.append(td);
          }body.append(tr);
        }
      }
      function invalidate(){
        last=null;host.querySelector('.st-to-profit').disabled=true;
        text('.st-fee-result','参数已更新，请重新计算费用。');visibility();rates();
      }
      form.addEventListener('input',invalidate);form.addEventListener('change',invalidate);
      form.addEventListener('submit',e=>{
        e.preventDefault();const p=params(),r=root.FbaFeeEngine.estimate(p);
        last=r.error?null:p;host.querySelector('.st-to-profit').disabled=!last;
        const c=r.currency||(p.marketplace==='US'?'$':p.marketplace==='UK'?'£':'€');
        text('.st-fee-result',r.error||(
          r.tier+' · '+r.band+'　配送费 '+c+r.fulfillment.toFixed(2)+'（基础 '+c+r.base.toFixed(2)+'，附加费 '+fmt(r.surcharge*100)+'%）　基础仓储 '+c+r.storage.toFixed(2)));
      });
      host.querySelector('.st-to-profit').addEventListener('click',()=>{
        if(!last) return;
        const assign=(id,value)=>{const el=document.getElementById(id);if(el&&value!==undefined) el.value=String(value);return el;};
        const market=assign('marketplace',last.marketplace);
        if(market) market.dispatchEvent(new Event('change',{bubbles:true}));
        for(const [id,k] of [['fbaLength','length'],['fbaWidth','width'],['fbaHeight','height'],['fbaWeight','weight'],['fbaDate','date'],['fbaDays','days']]) assign(id,last[k]);
        assign('fbaKind','standard');assign('fbaLowPrice',last.lowPriceEligible===undefined?'':last.lowPriceEligible?'yes':'no');
        assign('fbaEuLowCategory',last.euLowCategory);assign('fbaGermanProgram',last.germanProgram);
        const auto=document.getElementById('fbaAuto');if(auto) auto.checked=true;
        const field=document.getElementById('fbaLength');if(field) field.dispatchEvent(new Event('input',{bubbles:true}));
        location.hash='#/profit';
      });
      visibility();rates();
    } else {
      function update(){
        const n=k=>val(k)===''?NaN:Number(val(k));
        const input={date:val('date'),stock:n('stock'),daily:n('daily'),growth:n('growth'),lead:n('production')+n('transit'),
          coverage:n('coverage'),safety:n('safety'),inbound:n('inbound'),inboundDay:n('inboundDay')};
        const out=host.querySelector('.st-restock-result');out.replaceChildren();
        if(!form.checkValidity()||E.restock(input).error){out.textContent=E.restock(input).error||'请检查输入范围。';return;}
        const table=document.createElement('table');
        const head=document.createElement('thead'),hr=document.createElement('tr');
        for(const title of ['情景','日销量','建议补货','预计缺货','最晚下单']){const th=document.createElement('th');th.textContent=title;hr.append(th);}
        head.append(hr);table.append(head);
        const body=document.createElement('tbody');
        for(const r of E.scenarios(input)){
          const tr=document.createElement('tr');
          for(const v of [r.label+'（'+fmt(r.growth)+'%）',fmt(r.dailyDemand),fmt(r.quantity)+' 件',r.stockoutDate||'730 天内未预测到缺货',r.orderBy?(r.overdue?r.orderBy+'（已晚于建议下单时间）':r.orderBy):'—']){
            const td=document.createElement('td');td.textContent=v;tr.append(td);
          }body.append(tr);
        }
        table.append(body);const wrap=document.createElement('div');wrap.className='st-table-wrap';wrap.append(table);out.append(wrap);
      }
      form.addEventListener('input',update);form.addEventListener('change',update);update();
    }
  }
  root.SellerToolsUI={mount,pendingPackage:null};
})(globalThis);
