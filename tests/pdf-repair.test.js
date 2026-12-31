const assert=require('node:assert/strict');
const {repair}=require('../pdf-repair-engine.js');
const w=40,h=30,rgba=new Uint8ClampedArray(w*h*4),mask=new Uint8Array(w*h);
for(let i=0;i<w*h;i++){
  rgba.set([235,240,245,255],i*4);
  const x=i%w,y=Math.floor(i/w);
  if(x>=12&&x<28&&y>=10&&y<20){mask[i]=1;rgba.set([20,20,20,255],i*4);}
}
const out=repair(rgba,mask,w,h);
for(let i=0;i<w*h;i++){
  if(mask[i])for(let c=0;c<3;c++)assert.ok(Math.abs(out[i*4+c]-[235,240,245][c])<=1);
  else assert.equal(out[i*4+3],0);
}
assert.throws(()=>repair(rgba,new Uint8Array(w*h),w,h));
console.log('PDF repair tests passed');
