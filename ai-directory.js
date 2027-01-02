(function(root){
'use strict';
const services=[
 ['US','ChatGPT','OpenAI','https://chatgpt.com/','通用对话','对话、文档分析、图片创作与编程辅助。','CG','#187a61'],
 ['US','Claude','Anthropic','https://claude.ai/','通用对话','长文阅读、写作与代码协作。','CL','#a45432'],
 ['US','Gemini','Google','https://gemini.google.com/','通用对话','多模态问答及 Google 生态相关任务。','GE','#446cc5'],
 ['US','Grok','xAI','https://grok.com/','通用对话','联网问答与信息探索。','GK','#424653'],
 ['US','Muse','Meta','https://muse.ai/','智能体','Meta 的个人 AI 智能体，可协助研究与执行多步骤任务。','MU','#4767ba'],
 ['US','Midjourney','Midjourney','https://www.midjourney.com/','图片设计','生成视觉概念、商品场景与风格图。','MJ','#6756aa'],
 ['US','Adobe Firefly','Adobe','https://firefly.adobe.com/','图片设计','生成与编辑图像，也提供视频创作功能。','AF','#a7415e'],
 ['US','Runway','Runway','https://app.runwayml.com/','视频创作','视频生成、镜头编辑与广告素材创作。','RW','#397092'],
 ['CN','DeepSeek','深度求索','https://chat.deepseek.com/','通用对话','推理问答、文本与代码辅助。','DS','#4169bc'],
 ['CN','豆包','字节跳动','https://www.doubao.com/chat/','通用对话','日常问答、文案与多模态辅助。','豆','#5069bc'],
 ['CN','千问','阿里巴巴','https://www.qianwen.com/','通用对话','写作、资料整理及多模态问答。','千','#a14bb2'],
 ['CN','Kimi','月之暗面','https://www.kimi.com/','通用对话','长文档阅读、搜索与资料整理。','KI','#3c597b'],
 ['CN','智谱清言','智谱 AI','https://chatglm.cn/','通用对话','对话、文档处理与代码辅助。','智','#5659a9'],
 ['CN','腾讯元宝','腾讯','https://yuanbao.tencent.com/','通用对话','问答、资料总结与搜索。','元','#177f7e'],
 ['CN','即梦 AI','字节跳动','https://jimeng.jianying.com/','图片设计','图片、视频生成及画面编辑。','即','#a44279'],
 ['CN','可灵 AI','快手','https://klingai.kuaishou.com/','视频创作','文生视频、图生视频与图片生成。','可','#326e94'],
 ['CN','海螺 AI','MiniMax','https://hailuoai.com/create','视频创作','根据文本和参考素材生成视频。','海','#277f85']
];
function mount(host){
 host.className='route-page ai-directory';
 host.innerHTML='<header class="aid-hero"><span>图片与创作</span><h1>全球 AI 导航</h1><p>按地区和用途打开 AI 产品官网，用于商品图片、视频、文案与资料研究。</p></header><div class="aid-controls"><div class="aid-tabs" role="group" aria-label="地区"><button data-region="all" aria-pressed="true">全部</button><button data-region="US" aria-pressed="false">美国 AI</button><button data-region="CN" aria-pressed="false">中国 AI</button></div><label>用途 <select data-purpose><option value="all">全部用途</option><option>通用对话</option><option>搜索研究</option><option>图片设计</option><option>视频创作</option><option>智能体</option></select></label><input data-search type="search" placeholder="搜索 AI 名称或用途" aria-label="搜索 AI"></div><div data-results></div><p class="aid-note">快捷入口打开第三方官网。登录、地区限制、价格和可用功能以各产品页面为准。此列表为代表性产品，未作能力排名。</p>';
 const q=s=>host.querySelector(s),buttons=[...host.querySelectorAll('[data-region]')];let region='all';
 function render(){
  const purpose=q('[data-purpose]').value,term=q('[data-search]').value.trim().toLowerCase(),out=q('[data-results]');out.replaceChildren();
  for(const [key,title] of [['US','美国 AI'],['CN','中国 AI']]){
   if(region!=='all'&&region!==key)continue;
   const rows=services.filter(s=>s[0]===key&&(purpose==='all'||s[4]===purpose)&&(!term||s.slice(1,3).concat(s.slice(4,6)).join(' ').toLowerCase().includes(term)));
   if(!rows.length)continue;
   const section=document.createElement('section');section.className='aid-section';
   const heading=document.createElement('h2');heading.textContent=title+' · '+rows.length;section.append(heading);
   const grid=document.createElement('div');grid.className='aid-grid';
   for(const [,name,company,url,tag,desc,mark,color] of rows){
    const a=document.createElement('a');a.className='aid-card';a.href=url;a.target='_blank';a.rel='noopener noreferrer';
    const icon=document.createElement('span');icon.className='aid-icon';icon.style.setProperty('--aid-color',color);icon.setAttribute('aria-hidden','true');
    const logo=root.AiBrandIcons?.[name];
    if(logo){const img=document.createElement('img');img.src=logo;img.alt='';img.decoding='async';icon.append(img);}
    else{icon.classList.add('aid-icon-fallback');icon.textContent=mark;}
    const copy=document.createElement('span');copy.className='aid-copy';
    for(const [cls,value] of [['aid-tag',tag],['aid-name',name],['aid-company',company],['aid-desc',desc]]){const el=document.createElement('span');el.className=cls;el.textContent=value;copy.append(el);}
    const arrow=document.createElement('span');arrow.textContent='↗';arrow.className='aid-arrow';arrow.setAttribute('aria-hidden','true');a.append(icon,copy,arrow);grid.append(a);
   }
   section.append(grid);out.append(section);
  }
  if(!out.children.length){const p=document.createElement('p');p.textContent='没有匹配的产品，请调整搜索或用途。';out.append(p);}
 }
 buttons.forEach(b=>b.onclick=()=>{region=b.dataset.region;buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();});
 q('[data-purpose]').onchange=render;q('[data-search]').oninput=render;render();
}
root.AiDirectoryUI={mount};
})(window);
