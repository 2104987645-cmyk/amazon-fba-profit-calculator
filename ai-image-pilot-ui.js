(function () {
  'use strict';
  window.AiImagePilot = { attach(host) {
    const panel = document.createElement('section');
    panel.className = 'photo-external ai-image-pilot';
    panel.innerHTML = `<details open><summary><strong>接口试验</strong></summary>
      <p>仅用于管理员测试文生图。调用会消耗供应商余额，生成图片请下载后再添加到编辑器。</p>
      <label>试验访问令牌 <input data-token type="password" autocomplete="off" placeholder="输入服务端配置的令牌"></label>
      <button type="button" data-check>检查连接</button>
      <label>供应商 <select data-provider><option value="siliconflow">硅基流动</option><option value="fal">fal.ai</option><option value="bfl">Black Forest Labs</option></select></label>
      <label>画面描述 <textarea data-prompt maxlength="2000" rows="3" placeholder="例如：白色背景上的运动鞋商品摄影，柔和侧光"></textarea></label>
      <button type="button" data-generate>生成一张</button>
      <p data-message role="status" aria-live="polite"></p><img data-result hidden alt="生成的商品图片" style="max-width: min(100%, 480px);height:auto">
      <a data-download hidden target="_blank" rel="noopener noreferrer">打开生成图片</a>
    </details>`;
    host.append(panel);
    const q = s => panel.querySelector(s);
    const message = q('[data-message]'), token = q('[data-token]');
    if (location.hostname.endsWith('.github.io')) {
      token.disabled = true; q('[data-check]').disabled = true; q('[data-generate]').disabled = true;
      message.textContent = 'GitHub Pages 不运行后端。请在本地 Node 服务中测试。';
      return;
    }
    const headers = () => ({Authorization:'Bearer ' + token.value.trim(), 'Content-Type':'application/json'});
    async function request(path, options) {
      const response = await fetch('api/ai-image/' + path, {...options, headers:headers(), cache:'no-store'});
      if (!response.headers.get('content-type')?.includes('application/json')) throw Error('当前页面没有连接试验后端，请使用本地 Node 服务。');
      const data = await response.json();
      if (!response.ok) throw Error(data.error || '请求失败');
      return data;
    }
    q('[data-check]').onclick = async () => {
      try {
        if (!token.value.trim()) throw Error('请输入试验访问令牌。');
        const data = await request('status', {method:'GET'});
        message.textContent = Object.entries(data.providers).map(([k,v]) => k + (v.configured ? ' 已配置' : ' 未配置')).join(' · ');
      } catch (e) { message.textContent = e.message; }
    };
    q('[data-generate]').onclick = async () => {
      const button = q('[data-generate]');
      try {
        if (!token.value.trim()) throw Error('请输入试验访问令牌。');
        const prompt = q('[data-prompt]').value.trim();
        if (!prompt) throw Error('请填写画面描述。');
        if (!confirm('本次生成可能产生 API 费用，继续吗？')) return;
        button.disabled = true; message.textContent = '正在生成，请稍候…';
        const data = await request('generate', {method:'POST', body:JSON.stringify({provider:q('[data-provider]').value,prompt})});
        const img = q('[data-result]'), link = q('[data-download]');
        img.src = data.url; img.hidden = false; link.href = data.url; link.hidden = false;
        message.textContent = '已收到图片。';
      } catch (e) { message.textContent = e.message; }
      finally { button.disabled = false; }
    };
  }};
})();
