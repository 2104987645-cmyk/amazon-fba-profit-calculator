(function(root){
  'use strict';
  const domains=[
    ['YouTube','youtube.com','youtu.be'],['TikTok','tiktok.com'],['抖音','douyin.com','iesdouyin.com'],
    ['小红书','xiaohongshu.com','xhslink.com'],['X','x.com','twitter.com'],['Instagram','instagram.com'],['B站','bilibili.com','b23.tv']
  ];
  function identify(value){
    try{
      const u=new URL(value);
      if(u.protocol!=='https:'||u.username||u.password||u.port||value.length>2048)return null;
      const host=u.hostname.toLowerCase();
      const row=domains.find(([, ...names])=>names.some(n=>host===n||host.endsWith('.'+n)));
      return row?{platform:row[0],url:u.href}:null;
    }catch{return null;}
  }
  function database(){return new Promise((resolve,reject)=>{
    const req=indexedDB.open('yzg-material-handoff',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('files');
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });}
  async function transaction(action){
    const db=await database();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('files','readwrite'),store=tx.objectStore('files');
      let result;
      try{action(store,v=>{result=v;});}catch(e){db.close();reject(e);return;}
      tx.oncomplete=()=>{db.close();resolve(result);};
      tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error('本地存储失败'));};
    });
  }
  const handoff={
    identify,
    put:file=>transaction(store=>store.put({file,time:Date.now()},'pending')),
    take:()=>transaction((store,done)=>{
      const r=store.get('pending');
      r.onsuccess=()=>{const item=r.result;store.delete('pending');done(item&&Date.now()-item.time<300000?item.file:null);};
    })
  };
  root.MaterialHandoff=handoff;
})(window);
