(function(){
  'use strict';
  const catalog=[
    {id:'coupon',name:'优惠券 Coupon',type:'percent',value:10,group:'coupon'},
    {id:'brandCoupon',name:'品牌定制优惠券',type:'percent',value:15,group:'coupon'},
    {id:'percentage',name:'百分比促销',type:'percent',value:15,group:'promo'},
    {id:'preferred',name:'优先型促销',type:'percent',value:20,group:'promo'},
    {id:'social',name:'社交媒体促销代码',type:'percent',value:10,group:'stack'},
    {id:'brand',name:'品牌定制促销',type:'percent',value:10,group:'stack'},
    {id:'fixed',name:'固定金额优惠',type:'fixed',value:5,group:'stack'},
    {id:'bxgy',name:'同款买赠 BXGY',type:'bxgy',buy:2,get:1,group:'stack'}
  ];
  const bases=['原价','价格折扣','秒杀 Deal','Prime 专享价','B2B 价格','Outlet 清仓价'];
  const money={USD:'$',EUR:'€',GBP:'£',JPY:'¥',CAD:'C$',AUD:'A$'};
  function mount(host){
    host.className='route-page promo-page';
    host.innerHTML=`<header class="promo-hero"><div><span>利润与风险 / PROMOTION CALCULATOR</span><h1>亚马逊促销叠加计算器</h1><p>模拟活动后的成交金额、总折扣与预计回款。</p></div><button type="button" data-reset>重置测算</button></header>
    <div class="promo-layout"><section class="promo-panel"><h2>商品与活动</h2>
    <div class="promo-fields"><label>商品原价<input data-price type="number" min="0" step="0.01" value="100"></label><label>购买数量<input data-qty type="number" min="1" step="1" value="1"></label><label>币种<select data-currency>${Object.keys(money).map(c=>'<option>'+c+'</option>').join('')}</select></label></div>
    <h3>成交基础价</h3><p class="promo-help">价格类活动按一个实际生效的价格方案模拟。</p>
    <div class="promo-fields"><label>价格方案<select data-base>${bases.map(b=>'<option>'+b+'</option>').join('')}</select></label><label>输入方式<select data-base-method><option value="percent">降价百分比</option><option value="price">活动单价</option></select></label><label><span data-base-label>基础降价（%）</span><input data-base-percent type="number" min="0" max="100" step="0.1" value="0"></label><label hidden data-unit-label>活动单价<input data-unit-price type="number" min="0" step="0.01" value="80"></label></div>
    <h3>结账促销</h3><p class="promo-help">勾选活动后设置力度和叠加方式。互斥组内仅计入当前优惠较高的一项。</p>
    <div class="promo-offers">${catalog.map(o=>`<div class="promo-offer" data-id="${o.id}"><label class="promo-check"><input type="checkbox"><strong>${o.name}</strong></label><div class="promo-config" hidden>${o.type==='bxgy'?'<label>购买件数<input data-buy type="number" min="1" step="1" value="2"></label><label>赠送件数<input data-get type="number" min="1" step="1" value="1"></label>':`<label>优惠类型<select data-type><option value="percent" ${o.type==='percent'?'selected':''}>百分比 %</option><option value="fixed" ${o.type==='fixed'?'selected':''}>每单金额</option></select></label><label>优惠力度<input data-value type="number" min="0" step="0.1" value="${o.value}"></label>`}<label>叠加分组<select data-group><option value="stack">独立叠加</option><option value="coupon">互斥组 A</option><option value="promo">互斥组 B</option></select></label></div></div>`).join('')}</div>
    <h3>计算设置</h3><div class="promo-fields"><label>百分比计算方式<select data-mode><option value="sequential">依次折扣</option><option value="additive">同基数相加</option></select></label><label>积分返还（%）<input data-points type="number" min="0" max="100" step="0.1" value="0"></label><label>每单固定费用<input data-fixed-fee type="number" min="0" step="0.01" value="0"></label><label>按成交额收费（%）<input data-percent-fee type="number" min="0" max="100" step="0.1" value="0"></label></div></section>
    <aside class="promo-panel promo-result" aria-live="polite"><h2>测算结果</h2><div class="promo-total"><span>预计成交金额</span><strong data-final></strong><small data-rate></small></div><dl class="promo-summary"><div><dt>原价合计</dt><dd data-original></dd></div><div><dt>优惠合计</dt><dd data-discount></dd></div><div><dt>预计积分价值</dt><dd data-points-result></dd></div><div><dt>估算费用</dt><dd data-fees></dd></div><div><dt>扣费后金额</dt><dd data-net></dd></div></dl><h3>计算明细</h3><div data-lines></div><p class="promo-help" data-empty></p></aside></div>
    <section class="promo-panel promo-notes"><h2>使用提醒</h2><p>本工具按你设置的资格和顺序模拟，无法读取亚马逊实际活动资格。价格方案只选一个，结账优惠按列表顺序处理。积分单独展示，不直接抵扣成交金额。买赠按同款、同价、完整组合计算，固定金额优惠按每单计算。</p><p>优惠券与促销能否叠加，请核对活动设置、站点和适用商品。费用需自行填写，扣费后金额尚未扣除商品成本、税费及物流等未填写项目。</p><a href="https://sellercentral.amazon.com/gp/help/external/G2ZCMMUXK7VP3K6S?locale=en-US" target="_blank" rel="noopener">亚马逊官方叠加说明 ↗</a></section>`;
    const q=s=>host.querySelector(s),num=s=>Number(q(s).value)||0;
    function update(){
      const offers=Array.from(host.querySelectorAll('.promo-offer')).map(el=>{
        const o=catalog.find(c=>c.id===el.dataset.id),enabled=el.querySelector('input[type=checkbox]').checked;
        el.querySelector('.promo-config').hidden=!enabled;el.classList.toggle('selected',enabled);
        const value=s=>Number(el.querySelector(s)?.value)||0;
        return {...o,enabled,type:el.querySelector('[data-type]')?.value||o.type,value:value('[data-value]'),buy:value('[data-buy]'),get:value('[data-get]'),group:el.querySelector('[data-group]').value};
      });
      const baseName=q('[data-base]').value;
      if(baseName==='原价')q('[data-base-percent]').value=0;
      const byPrice=q('[data-base-method]').value==='price'&&baseName!=='原价';
      q('[data-base-percent]').parentElement.hidden=byPrice;
      q('[data-unit-label]').hidden=!byPrice;
      q('[data-base-method]').disabled=baseName==='原价';
      q('[data-base-percent]').disabled=baseName==='原价';
      const r=window.PromotionEngine.calculate({price:num('[data-price]'),qty:num('[data-qty]'),base:{name:baseName,percent:num('[data-base-percent]'),unitPrice:byPrice?num('[data-unit-price]'):null},offers,mode:q('[data-mode]').value,points:num('[data-points]'),feeFixed:num('[data-fixed-fee]'),feePercent:num('[data-percent-fee]')});
      const cur=money[q('[data-currency]').value],fmt=n=>cur+n.toFixed(2);
      const vals={'[data-final]':fmt(r.final),'[data-rate]':'总折扣 '+r.rate.toFixed(2)+'%','[data-original]':fmt(r.original),'[data-discount]':'− '+fmt(r.discount),'[data-points-result]':fmt(r.points),'[data-fees]':fmt(r.fees),'[data-net]':fmt(r.net)};
      Object.entries(vals).forEach(([s,v])=>q(s).textContent=v);
      q('[data-lines]').replaceChildren(...r.lines.map(l=>{const row=document.createElement('div');row.className='promo-line';const name=document.createElement('span'),amount=document.createElement('strong');name.textContent=l.name;amount.textContent=l.amount?'− '+fmt(l.amount):fmt(0);row.append(name,amount);return row;}));
      q('[data-empty]').textContent=offers.some(o=>o.enabled)?'金额按每一步折扣后余额计算，实际结算以后台为准。':'勾选结账促销即可查看叠加明细。';
    }
    host.addEventListener('input',update);host.addEventListener('change',update);
    q('[data-reset]').onclick=()=>{host.querySelectorAll('input,select').forEach(el=>{if(el.type==='checkbox')el.checked=false;else if(el.tagName==='SELECT')el.selectedIndex=0;else el.value=el.defaultValue;});host.querySelectorAll('[data-group]').forEach((el,i)=>el.value=catalog[i].group);host.querySelectorAll('.promo-offer').forEach((el,i)=>{const type=el.querySelector('[data-type]');if(type)type.value=catalog[i].type;});update();};
    host.querySelectorAll('[data-group]').forEach((el,i)=>el.value=catalog[i].group);
    update();
  }
  window.PromotionUI={mount};
})();
