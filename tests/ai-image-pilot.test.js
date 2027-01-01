'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {createAppServer} = require('../server');
const {generate} = require('../ai-image-pilot-server');
test('provider adapters build requests and return image URLs', async () => {
  for (const provider of ['siliconflow','fal','bfl']) {
    const calls = [];
    const mock = async (url, options) => {
      calls.push({url,options});
      const data = url.includes('get_result') ? {status:'Ready',result:{sample:'https://example.com/a.png'}} :
        provider === 'bfl' ? {id:'123-abc'} : {images:[{url:'https://example.com/a.png'}]};
      return {ok:true,json:async()=>data};
    };
    assert.equal(await generate(provider,'shoe',{SILICONFLOW_API_KEY:'s',FAL_API_KEY:'f',BFL_API_KEY:'b'},mock),'https://example.com/a.png');
    assert.equal(calls[0].options.method,'POST');
  }
});
test('pilot is disabled without token and rejects unconfigured providers', async () => {
  const token = 'a'.repeat(32);
  const app = createAppServer({port:0,host:'127.0.0.1',env:{AI_PILOT_TOKEN:token}});
  const addr = await app.start();
  try {
    const base = 'http://127.0.0.1:' + addr.port + '/api/ai-image/';
    assert.equal((await fetch(base+'status')).status,401);
    const response = await fetch(base+'generate',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({provider:'fal',prompt:'shoe'})});
    assert.equal(response.status,503);
  } finally { await app.close(); }
});
