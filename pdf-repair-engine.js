(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PdfRepairEngine=api;})(globalThis,function(){
  'use strict';
  function repair(rgba,mask,w,h){
    if(w*h>1000000||rgba.length!==w*h*4||mask.length!==w*h)throw Error('选区过大，请分区域处理');
    let total=0;for(const v of mask)if(v)total++;
    if(!total||total===w*h||total>350000)throw Error('请缩小选区并保留周围参考区域');
    const levels=[{w,h,data:rgba,mask}];
    while(Math.min(levels.at(-1).w,levels.at(-1).h)>12&&levels.length<4){
      const a=levels.at(-1),bw=Math.ceil(a.w/2),bh=Math.ceil(a.h/2),data=new Uint8ClampedArray(bw*bh*4),m=new Uint8Array(bw*bh);
      for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){
        let n=0,r=0,g=0,b=0,hit=0;
        for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
          const xx=x*2+dx,yy=y*2+dy;if(xx>=a.w||yy>=a.h)continue;
          const j=yy*a.w+xx;if(a.mask[j]){hit=1;continue;}
          n++;r+=a.data[j*4];g+=a.data[j*4+1];b+=a.data[j*4+2];
        }
        const k=y*bw+x;m[k]=hit;
        if(n){data[k*4]=r/n;data[k*4+1]=g/n;data[k*4+2]=b/n;}data[k*4+3]=255;
      }
      levels.push({w:bw,h:bh,data,mask:m});
    }
    let previous=null;
    for(let l=levels.length-1;l>=0;l--){
      const a=levels[l],n=a.w*a.h,values=new Float32Array(n*3),indices=[];
      let sums=[0,0,0],known=0;
      for(let i=0;i<n;i++)if(!a.mask[i]){known++;for(let c=0;c<3;c++)sums[c]+=a.data[i*4+c];}
      for(let i=0;i<n;i++){
        if(a.mask[i])indices.push(i);
        for(let c=0;c<3;c++){
          if(!a.mask[i])values[i*3+c]=a.data[i*4+c];
          else if(previous){const x=i%a.w,y=Math.floor(i/a.w),j=Math.min(previous.h-1,Math.floor(y/2))*previous.w+Math.min(previous.w-1,Math.floor(x/2));values[i*3+c]=previous.values[j*3+c];}
          else values[i*3+c]=known?sums[c]/known:255;
        }
      }
      let src=values,dst=values.slice();
      for(let iter=0;iter<70;iter++){
        for(const i of indices){
          const x=i%a.w,y=Math.floor(i/a.w),neighbors=[x?i-1:i,x+1<a.w?i+1:i,y?i-a.w:i,y+1<a.h?i+a.w:i];
          for(let c=0;c<3;c++)dst[i*3+c]=(src[neighbors[0]*3+c]+src[neighbors[1]*3+c]+src[neighbors[2]*3+c]+src[neighbors[3]*3+c])*.25;
        }
        const tmp=src;src=dst;dst=tmp;
      }
      previous={w:a.w,h:a.h,values:src};
    }
    const out=new Uint8ClampedArray(w*h*4);
    for(let i=0;i<w*h;i++)if(mask[i]){for(let c=0;c<3;c++)out[i*4+c]=previous.values[i*3+c];out[i*4+3]=255;}
    return out;
  }
  return {repair};
});
