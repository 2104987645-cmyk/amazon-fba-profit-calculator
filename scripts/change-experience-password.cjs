'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const readline=require('node:readline');
const {Writable}=require('node:stream');
const file=path.join(__dirname,'..','operations-experience-encrypted.json');
async function main(){
  if(!process.stdin.isTTY||!process.stdout.isTTY)throw Error('请在交互式终端中运行。');
  const silent=new Writable({write(_chunk,_encoding,done){done();}});
  const rl=readline.createInterface({input:process.stdin,output:silent,terminal:true});
  const ask=label=>new Promise(resolve=>{
    process.stdout.write(label);
    rl.question('',answer=>{process.stdout.write('\n');resolve(answer);});
  });
  try{
    const old=await ask('当前访问密码（输入隐藏）');
    const p=JSON.parse(fs.readFileSync(file,'utf8'));
    if(p.version!==1||p.iterations!==600000)throw Error('不支持的加密格式。');
    const key=crypto.pbkdf2Sync(old,Buffer.from(p.salt,'base64'),p.iterations,32,'sha256');
    const bytes=Buffer.from(p.ciphertext,'base64');
    let plain;
    try{
      const d=crypto.createDecipheriv('aes-256-gcm',key,Buffer.from(p.iv,'base64'));
      d.setAuthTag(bytes.subarray(-16));
      plain=Buffer.concat([d.update(bytes.subarray(0,-16)),d.final()]);
    }catch{throw Error('当前密码错误，文件未修改。');}
    if(!Array.isArray(JSON.parse(plain.toString('utf8'))))throw Error('内容格式错误。');
    const next=await ask('新密码（至少 12 位）');
    if(next.length<12)throw Error('新密码至少需要 12 位。');
    if(next!==await ask('再次输入新密码'))throw Error('两次密码不一致，文件未修改。');
    const salt=crypto.randomBytes(16),iv=crypto.randomBytes(12),iterations=600000;
    const nextKey=crypto.pbkdf2Sync(next,salt,iterations,32,'sha256');
    const c=crypto.createCipheriv('aes-256-gcm',nextKey,iv);
    const ciphertext=Buffer.concat([c.update(plain),c.final(),c.getAuthTag()]);
    const result={version:1,iterations,salt:salt.toString('base64'),iv:iv.toString('base64'),ciphertext:ciphertext.toString('base64')};
    if(p.editorKey){
      const e=p.editorKey, b=Buffer.from(e.privateCiphertext,'base64');
      const u=crypto.createDecipheriv('aes-256-gcm',key,Buffer.from(e.iv,'base64'));
      u.setAAD(Buffer.from('operations-editor-key-v1'));u.setAuthTag(b.subarray(-16));
      const privateKey=Buffer.concat([u.update(b.subarray(0,-16)),u.final()]);
      const wrapIv=crypto.randomBytes(12),w=crypto.createCipheriv('aes-256-gcm',nextKey,wrapIv);
      w.setAAD(Buffer.from('operations-editor-key-v1'));
      const wrapped=Buffer.concat([w.update(privateKey),w.final(),w.getAuthTag()]);
      result.editorKey={...e,iv:wrapIv.toString('base64'),privateCiphertext:wrapped.toString('base64')};
      result.packs=p.packs;privateKey.fill(0);
    }else if(p.packs)throw Error('扩展密钥缺失，文件未修改。');
    const tmp=file+'.tmp-'+crypto.randomBytes(8).toString('hex');
    try{fs.writeFileSync(tmp,JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600});fs.renameSync(tmp,file);}
    finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp);}
    plain.fill(0);key.fill(0);nextKey.fill(0);
    console.log('密码已更换。请提交并推送加密文件以发布新密码。');
  }finally{rl.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
