const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const {webcrypto}=require('node:crypto');
const html=fs.readFileSync(path.join(__dirname,'../tools/notes-vault.html'),'utf8');
const core=html.split('<script id="vault-core">')[1].split('</script>')[0];
const sandbox={crypto:webcrypto};new Function('globalThis',core)(sandbox);const vault=sandbox.NotesVault;
test('encrypts, authenticates and restores file name and bytes',async()=>{
 const data=new TextEncoder().encode('亚马逊运营笔记');const password='test-password-12345';
 const encrypted=await vault.encrypt(data,'笔记.pdf',password);
 assert.notDeepEqual(encrypted,data);assert.ok(!new TextDecoder().decode(encrypted).includes('笔记.pdf'));
 const restored=await vault.decrypt(encrypted,password);assert.equal(restored.name,'笔记.pdf');assert.deepEqual(restored.bytes,data);
 await assert.rejects(vault.decrypt(encrypted,'wrong-password'),/密码错误或文件已损坏/);
 const tampered=encrypted.slice();tampered[tampered.length-1]^=1;
 await assert.rejects(vault.decrypt(tampered,password),/密码错误或文件已损坏/);
});
test('rejects weak passwords and invalid files',async()=>{
 await assert.rejects(vault.encrypt(new Uint8Array(1),'x','short'),/12/);
 await assert.rejects(vault.decrypt(new Uint8Array(8),'any'),/格式/);
});
