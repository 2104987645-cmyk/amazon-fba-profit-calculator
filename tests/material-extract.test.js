'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {platformOf,cleanUrl}=require('../material-extract-server');
const {createAppServer}=require('../server');
test('recognizes supported HTTPS hosts without accepting lookalikes',()=>{
  for(const [url,platform] of [['https://youtu.be/abc','YouTube'],['https://v.douyin.com/abc','抖音'],
    ['https://xhslink.com/abc','小红书'],['https://x.com/a/status/1','X'],['https://www.tiktok.com/@a/video/1','TikTok']])
    assert.equal(platformOf(url),platform);
  for(const url of ['https://youtube.com.evil.test/a','https://youtube.com@evil.test/a','http://youtube.com/a','file:///etc/passwd'])
    assert.equal(platformOf(url),null);
  assert.equal(cleanUrl('javascript:alert(1)'),null);
});
test('protected parser requires confirmation and normalizes image/video results',async()=>{
  const token='t'.repeat(32);let calls=0;
  const app=createAppServer({port:0,host:'127.0.0.1',env:{MATERIAL_ADMIN_TOKEN:token,EASYDOWN_API_TOKEN:'test'},fetcher:async()=>{
    calls++;return {ok:true,headers:new Headers({'X-Credits-Charged':'1'}),json:async()=>({status:200,data:{images:[{url:'https://cdn.example/a.jpg'}],videos:[{url:'https://cdn.example/a.mp4'}]}})};
  }});
  const addr=await app.start();
  try{
    const url='http://127.0.0.1:'+addr.port+'/api/material/parse';
    const post=(authorized,auth)=>fetch(url,{method:'POST',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},body:JSON.stringify({url:'https://x.com/a/status/1',authorized})});
    assert.equal((await post(true,'wrong')).status,503);
    assert.equal((await post(false,token)).status,400);
    const response=await post(true,token);assert.equal(response.status,200);
    assert.equal((await response.json()).media.length,2);assert.equal(calls,1);
  }finally{await app.close();}
});
