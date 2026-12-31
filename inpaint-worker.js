/* Local, mask-guided background completion. No network or model download. */
self.onmessage=({data})=>{
  try {
    const {width:w,height:h,pixels,mask,mode}=data;
    const src=new Uint8ClampedArray(pixels),m=new Uint8Array(mask);
    const n=w*h,out=new Uint8ClampedArray(src),known=new Uint8Array(n);
    // Exclude a narrow halo around the selection from source sampling.
    const originalMask=new Uint8Array(m);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(originalMask[y*w+x]){
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const xx=x+dx,yy=y+dy;if(xx>=0&&xx<w&&yy>=0&&yy<h)m[yy*w+xx]=1;
      }
    }
    let missing=0;
    for(let i=0;i<n;i++){known[i]=m[i]?0:1;if(!known[i])missing++;}
    if(!missing)throw Error('没有选中区域。');
    if(missing>n*.4||n-missing<100)throw Error('选区过大，请分几次处理。');
    const neighbors=(i,fn)=>{const x=i%w,y=(i/w)|0;if(x>0)fn(i-1);if(x+1<w)fn(i+1);if(y>0)fn(i-w);if(y+1<h)fn(i+w);};
    // Distance from the unmasked boundary determines the fill order.
    const dist=new Int32Array(n);dist.fill(-1);
    const queue=new Int32Array(n);let head=0,tail=0;
    for(let i=0;i<n;i++)if(!known[i]){
      let edge=false;neighbors(i,j=>{if(known[j])edge=true;});
      if(edge){dist[i]=0;queue[tail++]=i;}
    }
    if(!tail)throw Error('选区没有可用的背景边界。');
    while(head<tail){const i=queue[head++];neighbors(i,j=>{if(!known[j]&&dist[j]<0){dist[j]=dist[i]+1;queue[tail++]=j;}});}
    const order=queue.subarray(0,tail);
    let variation=0,samples=0;
    for(let k=0;k<Math.min(tail,3000);k++){
      const i=order[k];if(dist[i]!==0)break;
      let v=0,count=0;neighbors(i,j=>{if(known[j]){v+=src[j*4]+src[j*4+1]+src[j*4+2];count++;}});
      if(count){const t=v/count/3;variation+=Math.abs(t-(src[i*4]+src[i*4+1]+src[i*4+2])/3);samples++;}
    }
    // Estimate texture from known pixels on both sides of the mask boundary.
    let texture=0,tc=0;
    for(let k=0;k<Math.min(tail,5000);k++){
      const i=order[k];if(dist[i]>0)break;
      neighbors(i,j=>{if(known[j])neighbors(j,z=>{if(known[z]){for(let c=0;c<3;c++)texture+=Math.abs(src[j*4+c]-src[z*4+c]);tc+=3;}});});
    }
    const useTexture=mode==='texture'||(mode==='auto'&&tc&&texture/tc>7);
    self.postMessage({progress:8,method:useTexture?'纹理补绘':'平滑补绘'});
    if(useTexture){
      const radius=3,side=radius*2+1,integral=new Int32Array((w+1)*(h+1)),stride=w+1;
      for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){row+=m[y*w+x]?1:0;integral[(y+1)*stride+x+1]=integral[y*stride+x+1]+row;}}
      const candidates=[];
      for(let y=radius;y<h-radius;y++)for(let x=radius;x<w-radius;x++){
        const x0=x-radius,y0=y-radius,x1=x+radius+1,y1=y+radius+1;
        if(integral[y1*stride+x1]-integral[y0*stride+x1]-integral[y1*stride+x0]+integral[y0*stride+x0]===0)candidates.push(y*w+x);
      }
      if(!candidates.length)throw Error('背景区域不足，请缩小选区。');
      let seed=1234567;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      const sourceKnown=new Uint8Array(known);
      for(let k=0;k<order.length;k++){
        const i=order[k];if(known[i])continue;
        const x=i%w,y=(i/w)|0;let best=-1,score=Infinity;
        const offsets=[];
        for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
          const xx=x+dx,yy=y+dy,j=yy*w+xx;
          if(xx>=0&&xx<w&&yy>=0&&yy<h&&known[j])offsets.push([dx,dy,j]);
        }
        if(!offsets.length)continue;
        const evaluate=p=>{
          const px=p%w,py=(p/w)|0;let err=0;
          for(const [dx,dy,j] of offsets){const z=((py+dy)*w+px+dx)*4,t=j*4;
            for(let c=0;c<3;c++){const d=out[t+c]-src[z+c];err+=d*d;}
            if(err>=score)break;
          }
          // Prefer nearby texture when the color matches equally well.
          err+=Math.hypot(px-x,py-y)*0.08;
          if(err<score){score=err;best=p;}
        };
        // Sample broadly, then refine around the best patch.
        for(let t=0;t<48;t++)evaluate(candidates[(rand()*candidates.length)|0]);
        if(best>=0){const bx=best%w,by=(best/w)|0;
          for(let dy=-5;dy<=5;dy+=2)for(let dx=-5;dx<=5;dx+=2){
            const xx=bx+dx,yy=by+dy;if(xx<radius||xx>=w-radius||yy<radius||yy>=h-radius)continue;
            const p=yy*w+xx;if(!m[p]){
              let valid=true;for(let v=-radius;v<=radius&&valid;v++)for(let u=-radius;u<=radius;u++)if(m[(yy+v)*w+xx+u]){valid=false;break;}
              if(valid)evaluate(p);
            }
          }
        }
        if(best<0)continue;
        const bx=best%w,by=(best/w)|0;
        for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
          const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;
          const j=yy*w+xx;if(known[j])continue;
          const z=((by+dy)*w+bx+dx)*4;
          for(let c=0;c<4;c++)out[j*4+c]=src[z+c];known[j]=1;
        }
        if(k%1000===0)self.postMessage({progress:Math.min(92,8+Math.round(k/order.length*84))});
      }
    }else{
      // Initialize from the nearest known boundary, then solve a harmonic fill.
      for(let k=0;k<order.length;k++){
        const i=order[k];let count=0;const sum=[0,0,0,0];
        neighbors(i,j=>{if(known[j]){count++;for(let c=0;c<4;c++)sum[c]+=out[j*4+c];}});
        if(count){for(let c=0;c<4;c++)out[i*4+c]=sum[c]/count;known[i]=1;}
      }
      let a=new Float32Array(out),b=new Float32Array(out);
      for(let iter=0;iter<180;iter++){
        for(const i of order){
          const x=i%w,y=(i/w)|0,t=i*4;
          const left=x>0?t-4:-1,right=x+1<w?t+4:-1,up=y>0?t-w*4:-1,down=y+1<h?t+w*4:-1;
          const count=(left>=0)+(right>=0)+(up>=0)+(down>=0);
          for(let c=0;c<4;c++)b[t+c]=((left>=0?a[left+c]:0)+(right>=0?a[right+c]:0)+(up>=0?a[up+c]:0)+(down>=0?a[down+c]:0))/count;
        }
        const t=a;a=b;b=t;
        if(iter%30===0)self.postMessage({progress:10+Math.round(iter/180*80)});
      }
      for(const i of order)for(let c=0;c<4;c++)out[i*4+c]=a[i*4+c];
    }
    self.postMessage({progress:100,pixels:out.buffer,method:useTexture?'纹理补绘':'平滑补绘'},[out.buffer]);
  }catch(e){self.postMessage({error:e.message||'补绘失败'});}
};
