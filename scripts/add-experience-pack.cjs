'use strict';
// Usage: node scripts/add-experience-pack.cjs <private-draft.json> <encrypted-library.json> <output.json>
const fs=require('node:fs'),crypto=require('node:crypto');
const [draftFile,libraryFile,outFile]=process.argv.slice(2);
if(!draftFile||!libraryFile||!outFile)throw Error('需要草稿、加密库和输出文件路径。');
const rows=JSON.parse(fs.readFileSync(draftFile,'utf8'));
const p=JSON.parse(fs.readFileSync(libraryFile,'utf8'));
if(!Array.isArray(rows)||!rows.length||!rows.every(r=>r.id&&r.category&&r.question&&r.answer&&r.action))throw Error('问答格式错误。');
if(new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('本批 ID 重复。');
if(!p.editorKey||p.editorKey.version!==1||!Array.isArray(p.packs))throw Error('尚未初始化扩展密钥。');
const key=crypto.randomBytes(32),iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv);
c.setAAD(Buffer.from('operations-experience-pack-v1'));
const ciphertext=Buffer.concat([c.update(JSON.stringify(rows),'utf8'),c.final(),c.getAuthTag()]);
const wrapped=crypto.publicEncrypt({key:crypto.createPublicKey({key:Buffer.from(p.editorKey.publicKey,'base64'),type:'spki',format:'der'}),padding:crypto.constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},key);
p.packs.push({version:1,wrappedKey:wrapped.toString('base64'),iv:iv.toString('base64'),ciphertext:ciphertext.toString('base64')});
fs.writeFileSync(outFile,JSON.stringify(p,null,2)+'\n',{flag:'wx',mode:0o600});key.fill(0);
console.log('已生成加密更新文件。请检查全库 ID 与问题不重复。');
