'use strict';
const { timingSafeEqual } = require('node:crypto');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const providers = {
  siliconflow: { env: 'SILICONFLOW_API_KEY', model: 'Tongyi-MAI/Z-Image-Turbo' },
  fal: { env: 'FAL_API_KEY', model: 'fal-ai/flux/schnell' },
  bfl: { env: 'BFL_API_KEY', model: 'flux-2-pro' }
};
function authorized(req, token) {
  if (!token || token.length < 32) return false;
  const a = Buffer.from(req.headers.authorization || ''), b = Buffer.from('Bearer ' + token);
  return a.length === b.length && timingSafeEqual(a, b);
}
function reply(res, status, body) {
  res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store' });
  res.end(JSON.stringify(body));
}
async function readBody(req) {
  let size = 0; const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 8192) throw Object.assign(Error('请求过大'), { status: 413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(Error('请求格式错误'), { status: 400 }); }
}
function imageUrl(value) {
  if (typeof value !== 'string') throw Error('未返回图片');
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) throw Error('图片地址无效');
  return url.href;
}
async function generate(provider, prompt, env, fetcher = fetch) {
  async function call(url, headers, body) {
    const response = await fetcher(url, { method: body ? 'POST' : 'GET',
      headers: { ...headers, ...(body ? {'Content-Type':'application/json'} : {}) },
      ...(body ? {body:JSON.stringify(body)} : {}), signal: AbortSignal.timeout(120000), redirect:'error' });
    if (!response.ok) throw Error('供应商请求失败 (' + response.status + ')');
    return response.json();
  }
  const key = env[providers[provider].env];
  if (provider === 'siliconflow') {
    const data = await call('https://api.siliconflow.cn/v1/images/generations', {Authorization:'Bearer ' + key},
      {model:providers[provider].model, prompt, image_size:'1024x1024', batch_size:1});
    return imageUrl(data.images?.[0]?.url);
  }
  if (provider === 'fal') {
    const data = await call('https://fal.run/fal-ai/flux/schnell', {Authorization:'Key ' + key},
      {prompt, image_size:'square_hd', num_images:1});
    return imageUrl(data.images?.[0]?.url);
  }
  const headers = {'x-key':key};
  const task = await call('https://api.bfl.ai/v1/flux-2-pro', headers, {prompt, width:1024, height:1024});
  if (!/^[a-zA-Z0-9-]{1,100}$/.test(task.id || '')) throw Error('任务编号无效');
  for (let i=0;i<90;i++) {
    await sleep(1500);
    const result = await call('https://api.bfl.ai/v1/get_result?id=' + encodeURIComponent(task.id), headers);
    if (result.status === 'Ready') return imageUrl(result.result?.sample);
    if (!['Pending','Processing','Task not found'].includes(result.status)) throw Error('图片任务未完成');
  }
  throw Error('等待图片超时');
}
function createAiImageHandler(env = process.env, fetcher = fetch) {
  let count = 0, day = '', running = false;
  const max = Math.max(1, Math.min(100, Number(env.AI_PILOT_DAILY_LIMIT) || 10));
  return async function handle(req, res, pathname) {
    if (!pathname.startsWith('/api/ai-image/')) return false;
    if (!authorized(req, env.AI_PILOT_TOKEN)) { reply(res, 401, {error:'需要配置试验访问令牌'}); return true; }
    if (pathname === '/api/ai-image/status' && req.method === 'GET') {
      reply(res, 200, {providers:Object.fromEntries(Object.entries(providers).map(([k,v])=>[k,{configured:!!env[v.env],model:v.model}]))});
      return true;
    }
    if (pathname !== '/api/ai-image/generate' || req.method !== 'POST') {
      reply(res, 404, {error:'接口不存在'}); return true;
    }
    let body;
    try { body = await readBody(req); } catch (e) { reply(res,e.status || 400,{error:e.message}); return true; }
    if (!body || !Object.hasOwn(providers,body.provider) || typeof body.prompt !== 'string' ||
        !body.prompt.trim() || body.prompt.length > 2000) {
      reply(res,400,{error:'请选择供应商并填写不超过 2000 字的提示词'}); return true;
    }
    if (!env[providers[body.provider].env]) { reply(res,503,{error:'该供应商尚未配置密钥'}); return true; }
    const today = new Date().toISOString().slice(0,10);
    if (today !== day) { day = today; count = 0; }
    if (running || count >= max) { reply(res,429,{error:'试验并发或每日调用上限已达到'}); return true; }
    running = true; count++;
    try { reply(res,200,{url:await generate(body.provider,body.prompt.trim(),env,fetcher)}); }
    catch { reply(res,502,{error:'供应商调用失败或超时，请检查密钥、余额及模型权限'}); }
    finally { running = false; }
    return true;
  };
}
module.exports = {createAiImageHandler, generate};
