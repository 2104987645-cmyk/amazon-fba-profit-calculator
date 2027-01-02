(function(root){
'use strict';
const manifest={"ai-directory":{"scripts":["ai-brand-icons.js?v=1","ai-directory.js?v=4"],"styles":["ai-directory.css?v=2"]},"product-images":{"scripts":["material-handoff.js?v=1","product-images-ui.js?v=3","commerce-media-tools.js?v=2"],"styles":["product-images.css?v=1","commerce-media-tools.css?v=1"]},"profit":{"scripts":["xlsx.bundle.js?v=1.2.0","profit-export.js?v=20261229-4"],"styles":["profit-export.css?v=20261229-4-pink1"]},"inventory":{"scripts":["vendor/papaparse-5.5.3.min.js","vendor/chart-4.4.7.umd.min.js","xlsx.bundle.js?v=1.2.0","inventory-engine.js?v=20260917-1","warehouse-board.js?v=20261230-6","inventory.js?v=20261230-sec1"],"styles":["inventory.css?v=20260917-1-pink1","warehouse-board.css?v=20261230-6-pink1"]},"profitability":{"scripts":["vendor/papaparse-5.5.3.min.js","vendor/chart-4.4.7.umd.min.js","profitability-engine.js?v=20260917-1","profitability.js?v=20260917-1","amazon-report-engine.js?v=20260918-1","profitability-amazon.js?v=20261230-sec1"],"styles":["profitability.css?v=20260917-1-pink1","profitability-amazon.css?v=20260918-1-pink1"]},"promotion":{"scripts":["promotion-engine.js?v=1","promotion-ui.js?v=1"],"styles":["promotion.css?v=1-pink1"]},"ad-reports":{"scripts":["xlsx.bundle.js?v=1.2.0","ad-report-engine.js?v=1","ad-report-ui.js?v=1"],"styles":["ad-report.css?v=1-pink1"]},"watermark":{"scripts":["pdf-smart.js?v=5","pdf-direct.js?v=2","pdf-image-repair-ui.js?v=1","pdf-watermark-ui.js?v=3"],"styles":["pdf-editor.css?v=8-pink1","pdf-watermark.css?v=2-pink1"]},"pdf-editor":{"scripts":["pdf-smart.js?v=5","pdf-direct.js?v=2","pdf-editor.js?v=18-word"],"styles":["pdf-editor.css?v=8-pink1"]},"shipping":{"scripts":["shipping-engine.js?v=1","shipping-rate-import.js?v=1","shipping-config.js?v=2","shipping-adapter.js?v=2","shipping-history.js?v=1","shipping-ui.js?v=14-jtl"],"styles":["shipping.css?v=7-jtl"]},"labels":{"scripts":["xlsx.bundle.js?v=1.2.0","label-qr.js?v=1","label-workflow.js?v=1","label-industry.js?v=1","label-tool.js?v=37"],"styles":["label-tool.css?v=28-pink1"]},"seller-tools":{"scripts":["seller-tools-engine.js?v=20261229-1","seller-translation.js?v=20261229-1","seller-tools-ui.js?v=20261229-2"],"styles":["seller-tools.css?v=20261229-2-pink1"]},"resources":{"scripts":["cross-border-resources.js?v=20261229-4","cross-border-resources-ui.js?v=20261229-3"],"styles":["cross-border-resources.css?v=20261229-3-pink1"]},"experience":{"scripts":["operations-tutorials.js?v=20261229-1","operations-library-data.js?v=20261229-6","operations-experience.js?v=4"],"styles":["operations-library.css?v=20261229-14-pink1"]},"training":{"scripts":["operations-tutorials.js?v=20261229-1","operations-library-data.js?v=20261229-6","knowledge-reader.js?v=20261229-8"],"styles":["knowledge-reader.css?v=20261229-8-pink1"]},"fba-flow":{"scripts":["fba-flow.js?v=20261229-3"],"styles":["fba-flow.css?v=20261229-3-pink1"]},"knowledge":{"scripts":["operations-tutorials.js?v=20261229-1","operations-library-data.js?v=20261229-6","operations-library-ui.js?v=20261229-17"],"styles":["operations-library.css?v=20261229-14-pink1"]},"photo-editor":{"scripts":["image-inpaint-ui.js?v=9-fast","material-handoff.js?v=1","image-editor.js?v=48-names","commerce-media-tools.js?v=2"],"styles":["image-editor.css?v=46-focus","commerce-media-tools.css?v=1"]},"material":{"scripts":["material-handoff.js?v=1","material-extract-ui.js?v=8-names"],"styles":["image-editor.css?v=46-focus"]},"ai-image":{"scripts":["ai-image-pilot-ui.js?v=2"],"styles":["image-editor.css?v=46-focus"]}};
const loadedScripts=new Set(),loadedStyles=new Set(),pending=new Map();
let queue=Promise.resolve();
function script(url){
 if(loadedScripts.has(url))return Promise.resolve();
 if(pending.has(url))return pending.get(url);
 const job=new Promise((resolve,reject)=>{
  const el=document.createElement('script');el.src=url;el.async=false;
  el.onload=()=>{loadedScripts.add(url);resolve();};
  el.onerror=()=>{el.remove();reject(Error('工具脚本加载失败'));};
  document.head.append(el);
 }).finally(()=>pending.delete(url));
 pending.set(url,job);return job;
}
function style(url){
 if(loadedStyles.has(url))return Promise.resolve();
 if(pending.has(url))return pending.get(url);
 const job=new Promise((resolve,reject)=>{
  const el=document.createElement('link');el.rel='stylesheet';el.href=url;
  const key=url.split('?')[0].replace(/\.css$/,'');
  const slot=Array.from(document.querySelectorAll('[data-style-slot]')).find(n=>n.dataset.styleSlot===key);
  el.onload=()=>{loadedStyles.add(url);resolve();};
  el.onerror=()=>{el.remove();reject(Error('工具样式加载失败'));};
  if(slot)slot.before(el);else document.head.append(el);
 }).finally(()=>pending.delete(url));
 pending.set(url,job);return job;
}
function ready(type){
 const g=manifest[type];return !g||(g.scripts.every(s=>loadedScripts.has(s))&&g.styles.every(s=>loadedStyles.has(s)));
}
function ensure(type){
 const g=manifest[type];if(!g)return Promise.resolve();
 const run=async()=>{
  const styles=Promise.all(g.styles.map(style));
  // Preload in parallel, execute in the original dependency order.
  for(const url of g.scripts){
   if(loadedScripts.has(url)||document.querySelector('link[data-workbench-preload="'+url+'"]'))continue;
   const l=document.createElement('link');l.rel='preload';l.as='script';l.href=url;l.dataset.workbenchPreload=url;document.head.append(l);
  }
  const scripts=(async()=>{for(const url of g.scripts)await script(url);})();
  await Promise.all([styles,scripts]);
 };
 const job=queue.catch(()=>{}).then(run);queue=job;return job;
}
root.WorkbenchAssets={ready,ensure};
root.addEventListener('load',()=>{
 const start=()=>script("cinnamon-decor.js?v=5").catch(()=>{});
 if('requestIdleCallback' in root)root.requestIdleCallback(start,{timeout:5000});
 else root.setTimeout(start,1800);
},{once:true});
})(window);
