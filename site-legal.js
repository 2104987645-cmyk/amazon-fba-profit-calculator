(function(){
  'use strict';
  const dialog=document.createElement('dialog');
  dialog.className='site-legal-dialog';
  dialog.setAttribute('aria-labelledby','site-legal-title');
  dialog.innerHTML=`
    <div class="site-legal-head"><div><small>原子果 · 跨境电商工作台</small><h2 id="site-legal-title">网站说明</h2></div><button type="button" class="site-legal-close" aria-label="关闭网站说明">×</button></div>
    <div class="site-legal-tabs" aria-label="说明分类">
      <button type="button" data-legal-tab="notice">免责声明</button><button type="button" data-legal-tab="privacy">隐私说明</button><button type="button" data-legal-tab="terms">使用条款</button>
    </div>
    <div class="site-legal-body" tabindex="0">
      <article data-legal-content="notice">
        <h3>服务与经营测算</h3><p>本站提供利润、广告、库存、物流等运营辅助工具及资料。结果取决于输入数据、计算假设和平台政策，仅供参考。定价、投放、采购及发货前，请核实实际费用、汇率、税费与平台规则。本站不保证特定收益。</p>
        <h3>文件与第三方服务</h3><p>请备份原文件并核对导出结果。PDF 编辑和图像修补可能影响画面，覆盖内容不等于彻底删除原始数据。第三方链接由相应网站独立运营，使用前请阅读其条款与隐私说明。</p>
        <h3>责任边界</h3><p>本站将合理维护服务。因网络、设备或第三方故障造成的影响，依法确定责任。本声明不排除依法不得免除的责任，包括造成对方人身损害，或因故意、重大过失造成对方财产损失的责任。</p>
      </article>
      <article data-legal-content="privacy" hidden>
        <h3>浏览器内的数据</h3><p>部分库存、报价、计算设置和进度可保存在当前浏览器。清除网站数据可能删除这些记录，建议自行导出备份。标明本地处理的 PDF 工具在浏览器处理文件；请勿输入不必要的敏感信息。</p>
        <h3>网络请求</h3><p>网站托管服务可能为提供访问及安全保障处理 IP 地址、浏览器信息等日志。自动汇率功能会向 Frankfurter 请求所选币种的汇率。打开外部工具时，将进入第三方网站，其数据处理规则由该网站说明。</p>
        <h3>管理与反馈</h3><p>可在浏览器的网站设置中查看或清除本站本地存储。涉及个人信息处理的咨询，可通过项目仓库的反馈渠道联系维护者，请勿公开发布个人资料。</p>
      </article>
      <article data-legal-content="terms" hidden>
        <h3>合法使用</h3><p>请仅处理您拥有权利或已获授权的文件，不得利用本站侵犯他人著作权、商标权、隐私或商业秘密，不得违法删除权利管理信息或规避受保护的技术措施。</p>
        <h3>服务与更新</h3><p>请勿干扰网站正常运行。功能、数据与外部链接可能调整，涉及用户重大权益的条款变更将以合理方式提示。争议依法处理，适用法律有特别规定的从其规定。</p>
        <p>主要参考《中华人民共和国民法典》第496、497、506条、《个人信息保护法》及《著作权法》。</p>
      </article>
      <p class="site-legal-date">更新于 2026年12月31日 · <a href="https://github.com/2104987645-cmyk/amazon-fba-profit-calculator/issues" target="_blank" rel="noopener noreferrer">项目反馈 ↗</a></p>
    </div>`;
  document.body.append(dialog);
  let opener=null;
  function select(tab){
    if(!['notice','privacy','terms'].includes(tab))tab='notice';
    dialog.querySelectorAll('[data-legal-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.legalTab===tab)));
    dialog.querySelectorAll('[data-legal-content]').forEach(a=>a.hidden=a.dataset.legalContent!==tab);
    dialog.querySelector('.site-legal-body').scrollTop=0;
  }
  document.addEventListener('click',e=>{
    const open=e.target.closest('[data-legal]');
    if(open){e.preventDefault();opener=open;select(open.dataset.legal);if(!dialog.open)dialog.showModal();return;}
    const tab=e.target.closest('[data-legal-tab]');
    if(tab)select(tab.dataset.legalTab);
  });
  dialog.querySelector('.site-legal-close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{opener?.focus();opener=null;});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
})();
