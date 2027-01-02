(function(){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const defaults=()=>({brightness:100,contrast:100,saturation:100});
  const fresh=base=>({base,filter:defaults(),layers:[]});
  // Raster edits replace the base; snapshots can share the old canvas and immutable matrices.
  const snapshot=s=>({...s,filter:{...s.filter},layers:s.layers.map(l=>({...l}))});
  const font=l=>(l.bold?'bold ':'')+l.size+'px '+l.font;
  const measure=canvas(1,1).getContext('2d');
  function metrics(l){
    if(l.piece)return l.piece;
    if(l.badge)return l.badge;
    measure.font=font(l);
    const lines=l.text.split('\n');
    return {width:lines.reduce((w,t)=>Math.max(w,measure.measureText(t).width),1),height:lines.length*l.size*1.25};
  }
  function bounds(l){
    const {width:w,height:h}=metrics(l),[a,b,c,d]=l.matrix;
    return {x:l.x+Math.min(0,a*w)+Math.min(0,c*h),y:l.y+Math.min(0,b*w)+Math.min(0,d*h),
      w:Math.abs(a*w)+Math.abs(c*h),h:Math.abs(b*w)+Math.abs(d*h)};
  }
  function drawPhoto(ctx,s){
    const {brightness,contrast,saturation}=s.filter;
    ctx.save();ctx.imageSmoothingQuality='high';
    if(brightness===100&&contrast===100&&saturation===100)ctx.drawImage(s.base,0,0);
    else if('filter' in ctx){
      ctx.filter='brightness('+brightness+'%) contrast('+contrast+'%) saturate('+saturation+'%)';
      ctx.drawImage(s.base,0,0);
    }else{
      // Browsers without Canvas2D filters use the same pixel adjustments for preview and export.
      ctx.drawImage(s.base,0,0);
      const img=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height),p=img.data;
      const k=brightness*contrast/10000,b=127.5*(1-contrast/100),t=saturation/100;
      for(let i=0;i<p.length;i+=4){
        const gray=p[i]*.213+p[i+1]*.715+p[i+2]*.072;
        for(let c=i;c<i+3;c++)p[c]=(gray+(p[c]-gray)*t)*k+b;
      }
      ctx.putImageData(img,0,0);
    }
    ctx.restore();
    for(const l of s.layers){
      ctx.save();ctx.translate(l.x,l.y);ctx.transform(...l.matrix,0,0);
      if(l.piece){ctx.drawImage(l.piece,0,0);ctx.restore();continue;}
      if(l.badge){
        ctx.globalAlpha=l.opacity/100;ctx.drawImage(l.badge,0,0);
        ctx.font=font(l);ctx.fillStyle=l.color;ctx.textAlign='center';ctx.textBaseline='middle';
        const maxWidth=Math.max(1,l.badge.width*.9),measured=ctx.measureText(l.text).width;
        if(measured>maxWidth)ctx.font=(l.bold?'bold ':'')+Math.max(1,l.size*maxWidth/measured)+'px '+l.font;
        ctx.fillText(l.text,l.badge.width/2,l.badge.height/2);ctx.restore();continue;
      }
      ctx.globalAlpha=l.opacity/100;ctx.fillStyle=l.color;ctx.font=font(l);ctx.textBaseline='top';
      l.text.split('\n').forEach((line,i)=>ctx.fillText(line,0,i*l.size*1.25));ctx.restore();
    }
  }
  function blobOf(c,type,quality){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('图片编码失败')),type,quality));}
  function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
  function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
  async function zip(files){
    const parts=[],central=[];let offset=0,centralSize=0;
    const enc=new TextEncoder();
    for(const f of files){
      const name=enc.encode(f.name),data=new Uint8Array(await f.blob.arrayBuffer()),crc=crc32(data);
      const h=new Uint8Array(30+name.length),v=new DataView(h.buffer);
      v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);
      v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);h.set(name,30);
      const ch=new Uint8Array(46+name.length),cv=new DataView(ch.buffer);
      cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);
      cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);ch.set(name,46);
      parts.push(h,data);central.push(ch);offset+=h.length+data.length;centralSize+=ch.length;
    }
    const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
    return new Blob([...parts,...central,end],{type:'application/zip'});
  }
  const tools=[
    ['erase','消除笔','M4 13 14 3a2 2 0 0 1 3 0l4 4a2 2 0 0 1 0 3L11 20H8l-5-5a2 2 0 0 1 1-2ZM8 9l8 6M9 20h12'],
    ['crop','裁剪旋转','M6 3v15h15M3 6h15v15M10 14l10-11'],
    ['resize','改尺寸','M9 4H4v5M4 4l6 6m5-6h5v5m0-5-6 6M9 20H4v-5m0 5 6-6m5 6h5v-5m0 5-6-6'],
    ['color','调色','M3 6h4m4 0h10M7 4h4v4H7zM3 17h10m4 0h4m-8-2h4v4h-4z'],
    ['text','文字','M5 8V5h14v3M12 5v15m-4 0h8'],
    ['watermark','水印','M12 3q-7 8-7 12a7 7 0 0 0 14 0q0-4-7-12ZM9 15a3 3 0 0 0 3 3']
  ];
  const choices=[['brightness','亮度'],['contrast','对比度'],['saturation','饱和度']];
  // Segment foreground components against the dominant border colour at preview resolution.
  function scanBlocks(src){
    const k=Math.min(1,1000/Math.max(src.width,src.height)),w=Math.round(src.width*k)||1,h=Math.round(src.height*k)||1;
    const ctx=canvas(w,h).getContext('2d');ctx.drawImage(src,0,0,w,h);
    const p=ctx.getImageData(0,0,w,h).data,edge=[];
    for(let i=0;i<w*h;i++)if(i<w||i>=w*(h-1)||i%w===0||i%w===w-1)edge.push(i*4);
    const bg=[0,1,2,3].map(c=>edge.map(i=>p[i+c]).sort((a,b)=>a-b)[edge.length>>1]);
    const mask=new Uint8Array(w*h),queue=new Int32Array(w*h),objects=[],glyphs=[];
    for(let j=0;j<mask.length;j++){
      const i=4*j;
      mask[j]=p[i+3]>24&&(bg[3]<40||Math.max(...[0,1,2].map(c=>Math.abs(p[i+c]-bg[c])))>38)?1:0;
    }
    for(let j=0;j<mask.length;j++)if(mask[j]){
      let x=w,y=h,r=0,b=0,n=1;queue[0]=j;mask[j]=0;
      for(let a=0;a<n;a++){
        const i=queue[a],u=i%w,v=(i/w)|0;
        x=Math.min(x,u);r=Math.max(r,u+1);y=Math.min(y,v);b=Math.max(b,v+1);
        for(let yy=Math.max(0,v-1);yy<=Math.min(h-1,v+1);yy++)
          for(let t=yy*w+Math.max(0,u-1);t<=yy*w+Math.min(w-1,u+1);t++)if(mask[t]){mask[t]=0;queue[n++]=t;}
      }
      if(n<7||b-y<4||r-x<2)continue;
      const box={x,y,r,b};
      if((r-x)*(b-y)>w*h*.95)continue;
      if((b-y>h*.15||r-x>w*.21||(r-x)*(b-y)>w*h*.017)&&n>50)objects.push(box);
      else if(glyphs.length<1500)glyphs.push(box);
    }
    const rows=[];
    for(const g of glyphs.sort((a,b)=>a.x-b.x)){
      let line=rows.find(l=>g.x-l.r<Math.max(g.b-g.y,l.b-l.y)*1.3&&Math.min(l.b,g.b)-Math.max(l.y,g.y)>.45*Math.max(l.b-l.y,g.b-g.y));
      if(!line)rows.push({...g,count:1});
      else{line.r=Math.max(line.r,g.r);line.y=Math.min(line.y,g.y);line.b=Math.max(line.b,g.b);line.count++;}
    }
    function box(l,type){
      const x=Math.max(0,Math.floor(l.x/k)-2),y=Math.max(0,Math.floor(l.y/k)-2);
      return {x,y,w:Math.min(src.width,Math.ceil(l.r/k)+2)-x,h:Math.min(src.height,Math.ceil(l.b/k)+2)-y,type};
    }
    return [...objects.sort((a,b)=>(b.r-b.x)*(b.b-b.y)-(a.r-a.x)*(a.b-a.y)).slice(0,10).map(o=>box(o,'商品')),
      ...rows.filter(l=>l.count>=2&&l.r-l.x>l.b-l.y).slice(0,40).map(o=>box(o,'文字'))];
  }
  // Group separated, centred strokes of small wireless-signal symbols.
  function scanSignalIcons(src){
    const k=Math.min(1,1200/Math.max(src.width,src.height)),w=Math.max(1,Math.round(src.width*k)),h=Math.max(1,Math.round(src.height*k));
    const ctx=canvas(w,h).getContext('2d');ctx.drawImage(src,0,0,w,h);
    const p=ctx.getImageData(0,0,w,h).data,m=new Uint8Array(w*h),q=new Int32Array(w*h),parts=[];
    for(let j=0;j<m.length;j++){
      const a=4*j,hi=Math.max(p[a],p[a+1],p[a+2]),lo=Math.min(p[a],p[a+1],p[a+2]);
      m[j]=p[a+3]>100&&hi-lo>48&&lo<175?1:0;
    }
    for(let j=0;j<m.length;j++)if(m[j]){
      let n=1,x=w,y=h,r=0,b=0,red=0,green=0,blue=0;q[0]=j;m[j]=0;
      for(let z=0;z<n;z++){
        const t=q[z],u=t%w,v=(t/w)|0,a=t*4;
        x=Math.min(x,u);r=Math.max(r,u+1);y=Math.min(y,v);b=Math.max(b,v+1);
        red+=p[a];green+=p[a+1];blue+=p[a+2];
        for(let yy=Math.max(0,v-1);yy<=Math.min(h-1,v+1);yy++)
          for(let t2=yy*w+Math.max(0,u-1);t2<=yy*w+Math.min(w-1,u+1);t2++)if(m[t2]){m[t2]=0;q[n++]=t2;}
      }
      const pw=r-x,ph=b-y;
      if(n>=3&&pw<=Math.max(15,w*.13)&&ph<=Math.max(12,h*.08)&&n/(pw*ph)>.12)
        parts.push({x,y,r,b,w:pw,h:ph,cx:(x+r)/2,rgb:[red/n,green/n,blue/n]});
    }
    const found=[],used=new Set();
    const similar=(a,b)=>Math.max(...a.rgb.map((v,i)=>Math.abs(v-b.rgb[i])))<60;
    for(const top of parts.filter(a=>a.w>=10&&a.w/a.h>=1.5&&a.h/a.w<.65).sort((a,b)=>b.w-a.w)){
      if(used.has(top))continue;
      const group=[top];let prev=top;
      for(let level=0;level<4;level++){
        const next=parts.filter(a=>!used.has(a)&&!group.includes(a)&&a.y>=prev.b-1&&
          a.y-prev.b<=top.w*.32&&a.w<prev.w*.88&&a.w>=top.w*.08&&
          Math.abs(a.cx-top.cx)<=top.w*.19&&similar(a,top))
          .sort((a,b)=>a.y-b.y||b.w-a.w)[0];
        if(!next)break;group.push(next);prev=next;
      }
      if(group.length<3)continue;
      const bottom=group[group.length-1],height=bottom.b-top.y;
      if(height<top.w*.43||height>top.w*1.25||bottom.w>top.w*.46)continue;
      group.forEach(a=>used.add(a));
      const x=Math.max(0,Math.floor(top.x/k)-2),y=Math.max(0,Math.floor(top.y/k)-2);
      found.push({x,y,w:Math.min(src.width,Math.ceil(top.r/k)+2)-x,h:Math.min(src.height,Math.ceil(bottom.b/k)+2)-y,type:'图标'});
    }
    return found.slice(0,24);
  }
  // Group nearby strokes into compact symbol candidates. Text is resolved by OCR below.
  function scanCompactIcons(src){
    const k=Math.min(1,1200/Math.max(src.width,src.height)),w=Math.max(1,Math.round(src.width*k)),h=Math.max(1,Math.round(src.height*k));
    const ctx=canvas(w,h).getContext('2d');ctx.drawImage(src,0,0,w,h);
    const p=ctx.getImageData(0,0,w,h).data,m=new Uint8Array(w*h),q=new Int32Array(w*h),parts=[];
    const edges=[[],[],[]];
    for(let y=0;y<h;y+=Math.max(1,Math.floor(h/100)))for(const x of [0,w-1])
      for(let c=0;c<3;c++)edges[c].push(p[(y*w+x)*4+c]);
    const bg=edges.map(a=>a.sort((a,b)=>a-b)[a.length>>1]);
    for(let j=0;j<m.length;j++){
      const a=j*4;
      m[j]=p[a+3]>60&&Math.max(Math.abs(p[a]-bg[0]),Math.abs(p[a+1]-bg[1]),Math.abs(p[a+2]-bg[2]))>65?1:0;
    }
    for(let j=0;j<m.length;j++)if(m[j]){
      let n=1,x=w,y=h,r=0,b=0;q[0]=j;m[j]=0;
      for(let z=0;z<n;z++){
        const t=q[z],u=t%w,v=(t/w)|0;x=Math.min(x,u);r=Math.max(r,u+1);y=Math.min(y,v);b=Math.max(b,v+1);
        for(let yy=Math.max(0,v-1);yy<=Math.min(h-1,v+1);yy++)
          for(let a=yy*w+Math.max(0,u-1);a<=yy*w+Math.min(w-1,u+1);a++)if(m[a]){m[a]=0;q[n++]=a;}
      }
      if(n>=3&&r-x<=110&&b-y<=110)parts.push({x,y,r,b,n});
      if(parts.length>2500)return [];
    }
    const parent=parts.map((_,i)=>i);
    function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
    for(let a=0;a<parts.length;a++)for(let b=a+1;b<parts.length;b++){
      const u=parts[a],v=parts[b],dx=Math.max(0,u.x-v.r,v.x-u.r),dy=Math.max(0,u.y-v.b,v.y-u.b);
      const gap=Math.min(11,Math.max(5,Math.min(u.r-u.x+u.b-u.y,v.r-v.x+v.b-v.y)*.35));
      if(Math.hypot(dx,dy)<=gap)parent[root(a)]=root(b);
    }
    const groups=new Map();
    parts.forEach((u,i)=>{const id=root(i),g=groups.get(id);
      if(!g)groups.set(id,{...u,count:1});
      else{g.x=Math.min(g.x,u.x);g.y=Math.min(g.y,u.y);g.r=Math.max(g.r,u.r);g.b=Math.max(g.b,u.b);g.n+=u.n;g.count++;}
    });
    const out=[];
    for(const g of groups.values()){
      const a=g.r-g.x,b=g.b-g.y;
      if(Math.min(a,b)<10||Math.max(a,b)>100||a/b<.5||a/b>1.9||g.n/(a*b)<.10||(g.count<2&&(Math.min(a,b)<20||g.n/(a*b)>.55)))continue;
      const x=Math.max(0,Math.floor(g.x/k)-2),y=Math.max(0,Math.floor(g.y/k)-2);
      out.push({x,y,w:Math.min(src.width,Math.ceil(g.r/k)+2)-x,h:Math.min(src.height,Math.ceil(g.b/k)+2)-y,type:'图标'});
    }
    return out.slice(0,40);
  }
  function overlapsRegion(a,b){
    const area=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
    return area/Math.max(1,Math.min(a.w*a.h,b.w*b.h))>.35;
  }
  // Detect solid, saturated label backgrounds independently of OCR.
  function scanBadges(src){
    const k=Math.min(1,1100/Math.max(src.width,src.height)),w=Math.round(src.width*k)||1,h=Math.round(src.height*k)||1;
    const ctx=canvas(w,h).getContext('2d');ctx.drawImage(src,0,0,w,h);
    const p=ctx.getImageData(0,0,w,h).data,mask=new Uint8Array(w*h),queue=new Int32Array(w*h),out=[];
    for(let i=0;i<mask.length;i++){
      const j=i*4,hi=Math.max(p[j],p[j+1],p[j+2]),lo=Math.min(p[j],p[j+1],p[j+2]);
      mask[i]=p[j+3]>100&&hi-lo>48&&lo<175&&hi>55?1:0;
    }
    for(let i=0;i<mask.length;i++)if(mask[i]){
      let n=1,x=w,y=h,r=0,b=0;queue[0]=i;mask[i]=0;
      for(let t=0;t<n;t++){
        const v=queue[t],a=v%w,z=(v/w)|0;
        x=Math.min(x,a);r=Math.max(r,a+1);y=Math.min(y,z);b=Math.max(b,z+1);
        for(let yy=Math.max(0,z-1);yy<=Math.min(h-1,z+1);yy++)
          for(let q=yy*w+Math.max(0,a-1);q<=yy*w+Math.min(w-1,a+1);q++)
            if(mask[q]){mask[q]=0;queue[n++]=q;}
      }
      const bw=r-x,bh=b-y,area=bw*bh;
      if(bw<22||bh<9||bw/bh<1.65||bw/bh>18||area>w*h*.09||n/area<.38)continue;
      let light=0;
      for(let yy=y+2;yy<b-2;yy++)for(let xx=x+2;xx<r-2;xx++){
        const j=(yy*w+xx)*4;if(Math.min(p[j],p[j+1],p[j+2])>195)light++;
      }
      if(light<area*.035||light>area*.5)continue;
      out.push({x:Math.max(0,Math.floor(x/k)-1),y:Math.max(0,Math.floor(y/k)-1),
        w:Math.min(src.width,Math.ceil(r/k)+1)-Math.max(0,Math.floor(x/k)-1),
        h:Math.min(src.height,Math.ceil(b/k)+1)-Math.max(0,Math.floor(y/k)-1),type:'标签'});
    }
    return out.sort((a,b)=>b.w*b.h-a.w*a.h).slice(0,12);
  }
  // Isolate light lettering from the outside of a coloured badge.
  function badgeImages(base,b){
    const w=Math.max(1,Math.round(b.w)),h=Math.max(1,Math.round(b.h));
    const original=canvas(w,h),ctx=original.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(base,b.x,b.y,w,h,0,0,w,h);
    const im=ctx.getImageData(0,0,w,h),p=im.data,seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
    let n=0;
    function visit(i){if(i<0||i>=w*h||seen[i])return;const j=i*4;
      if(Math.min(p[j],p[j+1],p[j+2])<175)return;seen[i]=1;queue[n++]=i;}
    for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x);}
    for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}
    for(let k=0;k<n;k++){const i=queue[k];if(i%w)visit(i-1);if(i%w<w-1)visit(i+1);visit(i-w);visit(i+w);}
    const read=canvas(w,h),rc=read.getContext('2d'),ri=rc.createImageData(w,h);
    const blank=ctx.createImageData(w,h);blank.data.set(p);
    for(let i=0;i<w*h;i++){
      const j=i*4,light=Math.min(p[j],p[j+1],p[j+2])>=175,ink=light&&!seen[i];
      const v=ink?0:255;ri.data.set([v,v,v,255],j);
      if(ink){
        let nearest=-1;
        for(let d=1;d<Math.max(w,h);d++){
          for(const t of [i-d*w,i+d*w,i%w>=d?i-d:-1,i%w+d<w?i+d:-1]){
            if(t<0||t>=w*h)continue;const z=t*4;
            if(Math.max(p[z],p[z+1],p[z+2])-Math.min(p[z],p[z+1],p[z+2])>40){nearest=t;break;}
          }
          if(nearest>=0)break;
        }
        if(nearest>=0)for(let k=0;k<3;k++)blank.data[j+k]=p[nearest*4+k];
      }
    }
    rc.putImageData(ri,0,0);ctx.putImageData(blank,0,0);
    return {blank:original,read};
  }
  // Reconstruct a smooth background from opposite edges. Preserve original glyphs as pixels.
  // Estimate foreground ink against the local background, then bridge only covered strokes.
  function recoverInk(box,p,bg,src){
    const {w,h}=box,n=w*h;
    if(n>800000||h<5||w<6)return;
    const dist=(a,i,b,j)=>Math.max(Math.abs(a[i]-b[j]),Math.abs(a[i+1]-b[j+1]),Math.abs(a[i+2]-b[j+2]));
    const bins=new Map();
    for(let i=0;i<4*n;i+=4){
      const d=dist(p,i,bg,i);if(d<28||p[i+3]<160)continue;
      const key=(p[i]>>4)*256+(p[i+1]>>4)*16+(p[i+2]>>4);
      const bin=bins.get(key)||[0,0,0,0];
      bin[0]+=d*d;for(let c=0;c<3;c++)bin[c+1]+=p[i+c]*d*d;
      bins.set(key,bin);
    }
    const best=[...bins.values()].sort((a,b)=>b[0]-a[0])[0];if(!best)return;
    const rgb=best.slice(1).map(v=>Math.round(v/best[0])),mask=new Uint8Array(n);
    let count=0;
    for(let j=0;j<n;j++){
      const i=j*4,d=dist(bg,i,rgb,0);
      if(d>18&&dist(p,i,rgb,0)<Math.max(14,d*.55)){mask[j]=1;count++;}
    }
    if(count<5||count>n*.72)return;
    const stride=w+2,holes=new Uint8Array(stride*(h+2));
    for(let j=0;j<n;j++)if(mask[j]){
      const k=(1+Math.floor(j/w))*stride+1+j%w;
      for(let v=-stride;v<=stride;v+=stride)for(let u=-1;u<=1;u++){
        const t=k+v+u;if(t>=stride&&t<stride*(h+1)&&t%stride>0&&t%stride<=w)holes[t]=1;
      }
    }
    for(let j=0;j<n;j++){
      const i=j*4,k=(1+Math.floor(j/w))*stride+1+j%w;
      if(!holes[k]){bg.set(p.subarray(i,i+4),i);p[i+3]=0;continue;}
      let score=Infinity;
      for(const step of [1,stride,stride-1,stride+1]){
        let a=1,b=1;
        while(a<64&&holes[k-step*a])a++;
        while(b<64&&holes[k+step*b])b++;
        const l=(k-step*a)*4,r=(k+step*b)*4;
        if(a===64||b===64||!src[l+3]||!src[r+3])continue;
        const loss=dist(src,l,src,r)+2*(a+b);
        if(loss>=score)continue;
        score=loss;
        for(let c=0;c<4;c++)bg[i+c]=(src[l+c]*b+src[r+c]*a)/(a+b);
      }
      let dot=0,len=0;
      for(let c=0;c<3;c++){const v=rgb[c]-bg[i+c];dot+=v*(p[i+c]-bg[i+c]);len+=v*v;}
      const alpha=clamp(dot/Math.max(1,len),0,1);
      p[i+3]=alpha<.055?0:255*alpha;
      for(let c=0;c<3;c++)p[i+c]=rgb[c];
    }
    return '#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
  }
  function matchInk(l,piece,label,color){
    if(color)l.color=color;
    if(label?.length>160)return;
    const w=160,h=48,ctx=canvas(w,h).getContext('2d',{willReadFrequently:true});
    ctx.drawImage(piece,0,0,w,h);
    const target=ctx.getImageData(0,0,w,h).data;
    if(!label){
      if(color){
        let area=0;
        for(let i=3;i<target.length;i+=4)area+=target[i]/255;
        l.bold=area/(w*h)>.285;
        l.size=Math.max(1,Math.round((piece.height-4)*1.34));
      }
      return;
    }
    let best=Infinity;
    for(const family of ['sans-serif','serif','monospace'])for(const bold of [false,true]){
      ctx.font=(bold?'bold ':'')+'100px '+family;
      const m=ctx.measureText(label),height=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
      if(!height||!m.width)continue;
      const size=Math.max(1,Math.round((piece.height-4)*100/height));
      const ratio=m.width*size/100/piece.width;
      ctx.clearRect(0,0,w,h);ctx.save();ctx.scale(w/m.width,h/height);
      ctx.fillText(label,0,m.actualBoundingBoxAscent);ctx.restore();
      const data=ctx.getImageData(0,0,w,h).data;
      let err=0;
      for(let i=3;i<data.length;i+=4)err+=Math.abs(data[i]-target[i]);
      const score=err/(255*w*h)+.55*Math.abs(Math.log(ratio));
      if(score<best){best=score;Object.assign(l,{font:family,bold,size});}
    }
  }
  function liftRegion(base,box,opaque){
    const {x,y,w,h}=box;
    const copy=canvas(base.width,base.height),ctx=copy.getContext('2d');ctx.drawImage(base,0,0);
    const piece=canvas(w,h),pc=piece.getContext('2d'),pixels=ctx.getImageData(x,y,w,h),p=pixels.data,fill=pc.createImageData(w,h);
    const pad=canvas(w+2,h+2).getContext('2d');pad.drawImage(base,1-x,1-y);
    const src=pad.getImageData(0,0,w+2,h+2).data;
    const ink=!opaque&&box.type!=='标签'&&box.type!=='图标'&&(box.type==='文字'||box.label)&&box.type!=='商品';
    const exterior=!opaque&&(box.type==='商品'||box.type==='图标')?new Uint8Array(w*h):null;
    for(let v=0;v<h;v++)for(let u=0;u<w;u++){
      const i=(v*w+u)*4,a=(v+1)*(w+2)*4,b=(u+1)*4;
      const weights=[x?1/(1+u):0,x+w<base.width?1/(w-u):0,y?1/(1+v):0,y+h<base.height?1/(h-v):0];
      const sum=weights.reduce((a,b)=>a+b,0)||1;
      let delta=0;
      for(let c=0;c<4;c++){
        const bg=fill.data[i+c]=(src[a+c]*weights[0]+src[a+4*(w+1)+c]*weights[1]+src[b+c]*weights[2]+src[b+4*(w+2)*(h+1)+c]*weights[3])/sum;
        delta=Math.max(delta,Math.abs(p[i+c]-bg));
      }
      if(!opaque&&!ink&&delta<24){
        if(exterior)exterior[i/4]=1;
        else p[i+3]=Math.round(p[i+3]*clamp((delta-4)/20,0,1));
      }
    }
    // Only remove edge-connected background from a product, keeping pale logos and labels.
    if(exterior){
      const queue=new Int32Array(w*h);let n=0;
      function visit(i){if(exterior[i]){exterior[i]=0;queue[n++]=i;}}
      for(let i=0;i<w;i++){visit(i);visit((h-1)*w+i);}
      for(let i=0;i<h;i++){visit(i*w);visit(i*w+w-1);}
      for(let j=0;j<n;j++){
        const i=queue[j];p[i*4+3]=0;
        if(i%w)visit(i-1);if(i%w<w-1)visit(i+1);visit(i-w);visit(i+w);
      }
    }
    let color;
    if(ink){
      color=recoverInk(box,p,fill.data,src);
      if(!color)for(let i=0;i<p.length;i+=4){
        if(Math.max(...[0,1,2].map(c=>Math.abs(p[i+c]-fill.data[i+c])))<18)p[i+3]=0;
      }
    }
    ctx.putImageData(fill,x,y);pc.putImageData(pixels,0,0);
    return {copy,piece,color};
  }
  function mount(host){
    host.className='route-page photo-editor';
    host.innerHTML=`<header class="photo-header"><div><h1>图片编辑器</h1><p>本地编辑 · 图片不会上传到本站服务器</p></div><a href="https://www.yiketu.com/photo.html" target="_blank" rel="noopener noreferrer">易可图高级工具 ↗</a></header>
    <div class="photo-toolbar">
      <button data-focus aria-pressed="false">⛶ 大图编辑</button><button data-pick class="photo-primary">＋ 添加图片</button><input type="file" data-files accept="image/png,image/jpeg,image/webp,image/gif,image/bmp" multiple hidden>
      <button data-undo title="Ctrl / ⌘ Z">↶ 撤销</button><button data-redo title="Ctrl / ⌘ Shift Z">↷ 重做</button><button data-reset>恢复原图</button>
      <span class="photo-spacer"></span><select data-format aria-label="导出格式"><option value="png">PNG</option><option value="jpeg">JPEG</option><option value="webp">WebP</option></select>
      <button data-export class="photo-primary">导出当前图</button><button data-zip>全部导出 ZIP</button>
    </div>
    <div class="photo-layout">
      <aside class="photo-tools"><div class="photo-tabs" role="group" aria-label="编辑工具">
        ${tools.map(([k,name,d])=>`<button data-tool="${k}" ${k==='erase'?'data-erase-start':''} aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${name}</button>`).join('')}
      </div>
      <div class="photo-buttons" style="flex:none"><button data-tool="blocks" class="block-open" aria-pressed="false">图层编辑</button><button data-tool="cutout" class="block-open" aria-pressed="false">AI 抠图</button></div>
      <div class="photo-panels">
        <div data-panel="cutout" hidden>
          
          <small>在新窗口登录并上传。本站不会自动发送图片。</small>
          <button data-target aria-pressed="false">点选商品 · 多件分离</button>
          <div data-target-panel hidden>
            <small>点商品内部，避开标志。漏选就点“补选”，多选就点“排除”后再点画面。亮区将保留。遮挡部分不会自动生成。</small>
            <div class="photo-buttons"><button data-target-plus>＋ 补选</button><button data-target-minus>− 排除</button>
            <button data-target-back>撤回一点</button><button data-target-clear>重新选</button></div>
            <label class="photo-check"><input type="checkbox" data-separate checked> 沿轮廓排除相邻物体</label>
            <small>在手指、脚踝等误选区域点「排除」。若商品也被擦掉，取消勾选或补选商品。</small>
            <button data-target-next>换选区</button>
            <button data-target-apply class="photo-primary">应用选区</button>
          </div>
          <p>默认透明底，保留原图尺寸和附加图层。首次使用需下载模型，图片在本机处理。</p>
          <label class="photo-check"><input type="checkbox" data-white> 换成纯白背景</label>
          <label class="photo-field">抠图模式<select data-cut-kind><option value="auto">自动识别</option><option value="graphic">白底商品海报 · 保留文字</option><option value="photo">照片主体 · AI 抠图</option></select></label>
          <label class="photo-check"><input type="checkbox" data-fine checked> 精修轮廓（600 万像素以内）</label><button class="photo-primary" data-cut>一键抠图</button>
          <div data-cut-tools hidden>
            <button data-occ aria-pressed="false">遮挡补全</button>
            <div data-occ-panel hidden><small>透明底抠图后，拖框选缺口。生成内容为推测，请核对商品细节。规则缺口优先延伸可见纹理，其他情况使用 AI，首次加载约 208 MB。</small>
            <label class="photo-check"><input type="checkbox" data-occ-ai> 纹理无法延伸时使用 AI（实验功能）</label><button data-occ-run>生成补全</button><button data-occ-cancel>退出补全</button></div>
            <strong>更换背景</strong>
            <div class="photo-buttons"><button data-bg="">透明</button><button data-bg="#ffffff">白底</button><button data-bg="#171923">深色</button><label>自选 <input type="color" aria-label="自选背景色" data-tint value="#ffe3ee"></label></div>
            <small>底色随图片导出，透明底请选 PNG。</small>
            <label class="photo-check"><input type="checkbox" data-ghost> 淡显原图辅助修边（不导出）</label>
            <label class="photo-field">边缘修整<select data-cut-mode><option value="erase">擦除多余背景</option><option value="restore">恢复误删主体</option></select></label>
            <label class="photo-range">笔刷直径<input type="range" data-cut-size value="22" min="2" max="100"></label>
            <small>在图上涂抹，每笔可撤销。放大后可精修细节。</small>
          </div><small>细线、透明材质可能漏选，请放大检查。</small>
          <hr>
          
          <small>需自行上传到第三方。使用条件以第三方页面为准。</small>
        </div>
        <div data-panel="blocks" hidden>
          <p><b style="color:#007cb8">蓝框 · 文字</b>　<b style="color:#b92971">粉框 · 商品候选</b>　<b style="color:#7855bc">紫框 · 图标候选</b></p>
          <small data-block-note></small><label class="photo-check"><input type="checkbox" data-show-boxes> 显示全部识别框</label><small>双击文字编辑，点击空白处保存并取消选中。</small>
          <label class="photo-field">选择模块<select data-block-list></select></label>
          <div class="photo-buttons"><button data-block-manual>手动框选</button><button data-inline>原图改字</button></div>
          <input data-block-label aria-label="校对识别文字" placeholder="校对文字或输入图层名称" hidden>
          <label class="photo-check"><input type="checkbox" data-block-solid>保留框内背景</label>
          <button data-block-lift class="photo-primary">提取为独立图层</button>
          <button data-block-text>匹配字体并编辑</button>
          <label class="photo-range">等比缩放<output data-block-out></output><input type="range" min="5" max="400" value="100" data-block-scale></label>
          <div class="photo-buttons"><button data-center-block>画布居中</button><button data-delete-block>删除图层</button></div>
          <p>点击识别框后拖动移动，拖四角或使用画面上的百分比等比缩放，双击文字改字。方向键移动 1 像素，按住 Shift 移动 10 像素。拖四角缩放。移动文字时自动补绘背景。字体为近似匹配，复杂纹理建议放大检查。</p>
        </div>
        <div data-panel="idle"><h2>编辑工具</h2><p>选好图片后，点选工具开始编辑。拖动文字或水印可调整位置。</p><button data-sample>用示例图试试消除笔</button></div>
        <div data-panel="erase" hidden>${window.PhotoInpaint?.markup||''}</div>
        <div data-panel="crop" hidden>
          <label class="photo-field">裁剪比例<select data-ratio><option value="0">自由裁剪</option><option value="custom" disabled>自定义锁定比例</option><option value="original">原比例</option><option value="0.5625">竖图 9 ∶ 16</option><option value="0.66666667">竖图 2 ∶ 3</option><option value="1.5">横图 3 ∶ 2</option><option value="1">方形 1 ∶ 1</option><option value="0.75">竖图 3 ∶ 4</option><option value="0.8">竖图 4 ∶ 5</option><option value="1.33333333">横图 4 ∶ 3</option><option value="1.77777778">横图 16 ∶ 9</option></select></label>
          <div class="photo-fields crop-size"><label>宽 · px<input data-cw type="number" min="2" step="1"></label>
          <button data-lock-ratio aria-label="锁定宽高比" title="锁定当前宽高比" aria-pressed="false"><svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/></svg></button>
          <label>高 · px<input data-ch type="number" min="2" step="1"></label></div>
          <small data-size-note></small><div class="photo-buttons"><button data-rotate-left>↶ 左转 90°</button><button data-rotate>↷ 右转 90°</button><button data-flip>↔ 水平翻转</button><button data-flip-y>↕ 垂直翻转</button></div>
          <label class="crop-angle">校正角度 °<input type="number" min="-45" max="45" step="0.1" data-angle value="0"><button type="button" data-zero>归零</button></label>
          <div class="photo-buttons"><button data-crop>重新框选</button><button data-cancel-crop>取消</button></div>
          <button data-apply-crop class="photo-primary">应用裁剪</button>
          <p>拖边角调整，拖框内移动。右侧刻度可微调角度，旋转时自动放大避免留白。</p>
        </div>
        <div data-panel="resize" hidden><div class="photo-fields"><label>宽 px<input data-width type="number" min="1" max="8192"></label><label>高 px<input data-height type="number" min="1" max="8192"></label></div>
          <label class="photo-check"><input data-lock type="checkbox">锁定原图比例</label><small>默认宽高独立输入。比例与原图不同会拉伸图片，可用裁剪保留原有形状。</small>
          <h2>长边预设</h2><div class="photo-buttons">${[800,1200,1600,2000].map(v=>'<button data-edge="'+v+'">'+v+' px</button>').join('')}</div>
          <p>选择预设后等比调整。放大图片不会补回原本缺失的细节。</p><button class="photo-primary" data-resize>应用尺寸</button>
        </div>
        <div data-panel="color" hidden>${choices.map(([k,n])=>`<label class="photo-range">${n}<output data-value="${k}">100%</output><input type="range" data-filter="${k}" min="0" max="200" value="100"></label>`).join('')}
          <div class="photo-buttons"><button data-clear-filter>重置调色</button><button data-batch-filter>同步到全部图片</button></div><p>同步只替换各图的调色参数，每张图可独立撤销。</p>
        </div>
        <div data-panel="text" hidden>
          <label class="photo-field">图层<select data-layers aria-label="选择文字图层"></select></label>
          <label class="photo-field">文字内容<textarea data-text rows="2" maxlength="600" placeholder="输入卖点、品牌或说明"></textarea></label>
          <div class="photo-fields"><label>字号 px<input data-size type="number" min="1" max="8192" value="48"></label><label>颜色<input data-color type="color" value="#292230"></label></div>
          <div class="photo-buttons"><select data-font aria-label="字体"><option value="sans-serif">无衬线</option><option value="serif">衬线</option><option value="monospace">等宽</option></select><label class="photo-check"><input data-bold type="checkbox">加粗</label></div>
          <label class="photo-range">不透明度<output data-opacity-value>100%</output><input data-opacity type="range" min="5" max="100" value="100"></label>
          <div class="photo-buttons"><button data-add-text class="photo-primary">添加文字</button><button data-add-watermark class="photo-primary">添加水印</button><button data-update-text>完成编辑</button><button data-delete-text>删除选中</button></div>
          <p>已选图层实时更新。可在画布内拖动，按方向键微调。文字超出画面时会自动缩小。</p>
        </div>
      </div></aside>
      <section class="photo-stage" data-drop>
        <div class="photo-stage-head"><strong data-dim>图片画布</strong><div data-context hidden><button data-quick-edit>改字</button><button data-style>字体</button><button data-quick-center>居中</button><button data-quick-delete>删除</button></div><button data-compare aria-pressed="false">对比原图</button></div>
        <div class="photo-canvas-wrap" data-viewport>
          <button data-empty><svg viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="9" width="38" height="30" rx="5"/><circle cx="17" cy="19" r="3"/><path d="m6 34 11-9 6 5 9-10 11 12"/></svg><strong>拖入商品图或点击添加</strong><span>最多 12 张 · 单张 1600 万像素以内</span></button>
          <div data-ruler hidden><input aria-label="旋转微调" type="range" min="-45" max="45" value="0" step="0.1" data-tilt><span>45°</span><span>30°</span><span>15°</span><span>0°</span><span>−15°</span><span>−30°</span><span>−45°</span></div>
          <div class="photo-surface" hidden><canvas data-canvas aria-label="编辑画布"></canvas><canvas data-overlay aria-hidden="true"></canvas></div>
        </div>
        <div class="photo-stage-bottom">
          <div class="photo-view-actions"><button data-zone aria-pressed="false" title="框选放大，或单击放大两倍">局部放大</button><button data-pan aria-pressed="false">移动画布</button><button data-minus aria-label="缩小预览">−</button><output data-zoom title="相对于原图像素的缩放比例">100%</output><button data-plus aria-label="放大预览">＋</button><button data-native title="按原图像素大小显示">原始大小</button><button data-fit>适应</button></div>
          <div class="photo-info"><p class="photo-status" role="status" aria-live="polite">添加图片后选择编辑工具，支持拖放或粘贴。</p>
            <div class="photo-erase-progress" data-erase-progress hidden><progress max="100" value="0" aria-label="补绘进度"></progress><span data-erase-message role="status"></span><button data-erase-cancel>取消处理</button></div>
          </div>
        </div>
      </section>
      <aside class="photo-list"><h2>图片 <span data-count>0 / 12</span></h2><button type="button" data-remove aria-label="移除当前图片"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 10v8m4-8v8"/></svg>移除当前图</button><div data-thumbs></div></aside>
    </div>
    <section class="photo-external" aria-label="第三方图片与视频工具">
      <strong>第三方图片与视频工具</strong>
      <a href="https://downloadvideo.cc/" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:8px 14px;border:1px solid #c76b98;border-radius:10px;color:#932553;font-weight:600">Download Video 视频下载 ↗</a>
      <a href="https://www.photopea.com/" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:8px 14px;border:1px solid #c76b98;border-radius:10px;color:#932553;font-weight:600">Photopea 图层编辑 ↗</a>
      <a href="https://www.remove.bg/zh/upload" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:8px 14px;border:1px solid #c76b98;border-radius:10px;color:#932553;font-weight:600">remove.bg 抠图 ↗</a>
      <a href="https://www.canva.cn/features/remove-background/" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:8px 14px;border:1px solid #c76b98;border-radius:10px;color:#932553;font-weight:600">Canva 可画抠图 ↗</a>
      <a href="https://www.canva.com/" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:8px 14px;border:1px solid #c76b98;border-radius:10px;color:#932553;font-weight:600">Canva 图层编辑 ↗</a>
      <a href="https://www.tpqxb.com/imageenlarge" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:8px 14px;border:1px solid #c76b98;border-radius:10px;color:#932553;font-weight:600">图片清晰吧 · AI 高清 ↗</a>
      <small>第三方工具在新窗口打开，请自行上传。Canva 图层编辑可在首页选择 Magic Layers。</small>
    </section>`;
    const q=sel=>host.querySelector(sel),qa=sel=>Array.from(host.querySelectorAll(sel));
    const cv=q('[data-canvas]'),overlay=q('[data-overlay]'),view=q('[data-viewport]'),surface=q('.photo-surface');
    const quickSize=document.createElement('div');
    quickSize.style.cssText='position:absolute;z-index:4;display:flex;align-items:center;gap:5px;background:#fff;border:1px solid #bd4380;border-radius:8px;padding:4px;color:#76204b;box-shadow:0 2px 8px #24152b33;white-space:nowrap;font:13px sans-serif';
    quickSize.innerHTML='<button type="button" data-qminus aria-label="缩小图层">−</button><input aria-label="图层大小百分比" type="number" min="5" max="400" style="width:55px"><span>%</span><button type="button" data-qplus aria-label="放大图层">＋</button>';
    quickSize.hidden=true;quickSize.style.display='none';surface.append(quickSize);
    const ctx=cv.getContext('2d'),front=overlay.getContext('2d');
    const items=[],current=()=>items[active],state=()=>current()?.state;
    let active=-1,selected=-1,tool='idle',rect=null,drag=null,panning=false,compare=false,busy=false,disposed=false;
    let zoom=1,fitScale=1,fitMode=true,panX=0,panY=0,unit=1,frame=0,dirty=false,edit=null;
    const status=msg=>{q('.photo-status').textContent=msg;};
    const erase=window.PhotoInpaint?.attach(host,{state,save,overlay:()=>schedule(),status,busy:setBusy,locked:()=>busy,commit,updateButtons});
    const locked=()=>busy||!!drag||disposed;
    let zone=false,turns=0,fx=1,fy=1,angle=0,custom=0;
    const cropSize=()=>turns%2?{width:state().base.height,height:state().base.width}:state().base;
    const currentPhoto=()=>compare?current().original:tool==='crop'?cropSize():state().base;
    function cropMatrix(){
      const {width:w,height:h}=cropSize(),src=state().base,t=angle*Math.PI/180;
      const z=Math.cos(t)+Math.abs(Math.sin(t))*Math.max(w/h,h/w);
      const co=Math.cos(t)*z,si=Math.sin(t)*z,u=[1,0,-1,0][turns],v=[0,1,0,-1][turns];
      const a=co*fx*u-si*fy*v,b=si*fx*u+co*fy*v,c=-co*fx*v-si*fy*u,d=-si*fx*v+co*fy*u;
      return [a,b,c,d,(w-a*src.width-c*src.height)/2,(h-b*src.width-d*src.height)/2];
    }
    function save(before,it=current()){
      it.undo.push(before||snapshot(it.state));if(it.undo.length>10)it.undo.shift();it.redo=[];
    }
    function setBusy(on){
      busy=on;
      for(const sel of ['.photo-tools','.photo-list','.photo-toolbar','.photo-view-actions','.photo-stage-head','.photo-canvas-wrap'])q(sel).inert=on;
      q('.photo-stage').setAttribute('aria-busy',String(on));
    }
    function updateButtons(){
      const it=current();
      q('[data-cut-tools]').hidden=!!pointJob||!mattes.has(state()?.base);
      for(const b of qa('[data-tool],[data-remove],[data-reset],[data-export],[data-zip],[data-compare],[data-zone],[data-pan],[data-fit],[data-native],[data-minus],[data-plus]'))b.disabled=!it;
      q('[data-undo]').disabled=!(it?.undo.length||erase?.pending()||pointJob?.points.length);
      q('[data-redo]').disabled=!it?.redo.length||!!erase?.pending()||!!pointJob?.points.length;
      q('[data-apply-crop]').disabled=!rect||rect.w<2||rect.h<2;
      q('[data-count]').textContent=items.length+' / 12';
      q('[data-empty]').hidden=!!it;surface.hidden=!it;
      q('[data-sample]').hidden=!!it;
      if(!it)q('[data-dim]').textContent='图片画布';
      q('[data-compare]').setAttribute('aria-pressed',String(compare));
      q('[data-zone]').setAttribute('aria-pressed',String(zone));
      q('[data-pan]').setAttribute('aria-pressed',String(panning));
      q('[data-minus]').disabled=!it||fitMode;q('[data-plus]').disabled=!it||zoom>=12;q('[data-native]').setAttribute('aria-pressed',String(!fitMode&&Math.abs(zoom-1)<.001));q('[data-fit]').setAttribute('aria-pressed',String(fitMode));
      cv.style.cursor=zone?'zoom-in':panning?'grab':compare?'default':tool==='erase'||tool==='crop'?'crosshair':'default';
    }
    function syncFields(){
      const s=state();if(!s)return;
      q('[data-width]').value=s.base.width;q('[data-height]').value=s.base.height;
      for(const [k] of choices){q('[data-filter="'+k+'"]').value=s.filter[k];q('[data-value="'+k+'"]').textContent=s.filter[k]+'%';}
      q('[data-batch-filter]').disabled=items.length<2;
    }
    // Both canvases use the same fixed viewport. Pointer movement never resizes the drawing buffer.
    function layout(){
      if(!state()||disposed)return;
      const {width:w,height:h}=currentPhoto(),vw=(view.clientWidth||640)-(tool==="crop"&&!compare?56:0),vh=view.clientHeight||450;
      fitScale=Math.max(.0001,Math.min(1,(vw-20)/w,(vh-20)/h));
      if(fitMode)zoom=fitScale;
      const scale=Math.max(.0001,zoom),dw=scale*w,dh=scale*h;
      const capX=Math.max(0,(dw-vw)/2),capY=Math.max(0,(dh-vh)/2);
      panX=clamp(panX,-capX,capX);panY=clamp(panY,-capY,capY);unit=1/scale;
      Object.assign(surface.style,{width:dw+'px',height:dh+'px',left:((vw-dw)/2+panX)+'px',top:((vh-dh)/2+panY)+'px'});
      const ratio=Math.min(Math.max(1,scale*(window.devicePixelRatio||1)),4096/Math.max(w,h),Math.sqrt(16777216/(w*h)));
      const rw=Math.max(1,Math.round(w*ratio)),rh=Math.max(1,Math.round(h*ratio));
      for(const c of [cv,overlay]){
        if(c.width!==rw){c.width=rw;dirty=true;}
        if(c.height!==rh){c.height=rh;dirty=true;}
      }
      q('[data-zoom]').textContent=Math.round(zoom*100)+'%';
      schedule();
    }
    function schedule(base=false){
      if(disposed)return;
      dirty=dirty||base;
      if(!frame)frame=requestAnimationFrame(draw);
    }
    function draw(){
      frame=0;if(!state()||disposed)return;
      const photo=currentPhoto(),w=photo.width,h=photo.height;
      if(dirty){
        ctx.setTransform(cv.width/w,0,0,cv.height/h,0,0);ctx.clearRect(0,0,w,h);
        if(compare)ctx.drawImage(photo,0,0);
        else{ctx.save();if(tool==='crop')ctx.transform(...cropMatrix());drawPhoto(ctx,state());ctx.restore();}
        dirty=false;
      }
      front.setTransform(cv.width/w,0,0,cv.height/h,0,0);front.clearRect(0,0,w,h);
      const active=state().layers[selected];
      const showQuick=!!active&&!active.badge&&!compare&&!panning&&!zone&&['blocks','text','watermark'].includes(tool);
      quickSize.hidden=!showQuick;quickSize.style.display=showQuick?'flex':'none';
      if(showQuick){
        const b=bounds(active),field=quickSize.querySelector('input');
        quickSize.style.left=clamp(b.x/w*100,0,Math.max(0,100-135*unit/w*100))+'%';
        quickSize.style.top=clamp((b.y-34*unit)/h*100,0,95)+'%';
        if(document.activeElement!==field)field.value=Math.round(Math.hypot(active.matrix[0],active.matrix[1])*100);
      }
      if(drag?.type==='zone'){
        const a=drag.start,b=drag.end;
        front.save();front.fillStyle='#be427833';front.strokeStyle='#fff';front.lineWidth=3*unit;
        front.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);front.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
        front.strokeStyle='#a72a60';front.lineWidth=unit;front.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
        front.restore();return;
      }
      if(compare)return;
      if(tool==='cutout'&&pointJob){drawPoint();return;}
      if(tool==='cutout'&&occlusion&&occBox){front.save();front.strokeStyle='#ed3777';front.lineWidth=2*unit;front.strokeRect(occBox.x,occBox.y,occBox.w,occBox.h);front.restore();}
      if(tool==='cutout'&&mattes.has(state().base)&&q('[data-ghost]').checked){
        front.save();front.globalAlpha=.28;front.drawImage(mattes.get(state().base).source,0,0);front.restore();
      }
      if(tool==='blocks'){drawBlocks();return;}
      if(tool==='erase'){erase.draw(front,unit);return;}
      const crop=tool==='crop',r=crop?rect:selected>=0?bounds(state().layers[selected]):null;
      if(!r)return;
      front.save();
      if(crop){
        front.fillStyle='#1b132678';front.fillRect(0,0,w,h);front.clearRect(r.x,r.y,r.w,r.h);
        front.lineWidth=unit;front.strokeStyle='#ffffff99';front.beginPath();
        for(const t of [1/3,2/3]){
          front.moveTo(r.x+r.w*t,r.y);front.lineTo(r.x+r.w*t,r.y+r.h);
          front.moveTo(r.x,r.y+r.h*t);front.lineTo(r.x+r.w,r.y+r.h*t);
        }
        front.stroke();
      }
      front.lineWidth=3*unit;front.strokeStyle='white';front.strokeRect(r.x,r.y,r.w,r.h);
      front.lineWidth=1.5*unit;front.strokeStyle='#b12169';front.strokeRect(r.x,r.y,r.w,r.h);
      if(!crop&&['text','watermark'].includes(tool)){
        front.fillStyle='white';front.strokeStyle='#b12169';front.lineWidth=2*unit;
        for(const c of corners(r)){front.fillRect(c.x-5*unit,c.y-5*unit,10*unit,10*unit);front.strokeRect(c.x-5*unit,c.y-5*unit,10*unit,10*unit);}
      }
      if(crop){
        front.fillStyle='white';front.shadowColor='#352437aa';front.shadowBlur=3;
        const len=Math.min(20*unit,r.w/4,r.h/4),d=4*unit;
        for(const {x,y} of corners(r)){
          front.fillRect(x,y,x===r.x?len:-len,y===r.y?d:-d);
          front.fillRect(x,y,x===r.x?d:-d,y===r.y?len:-len);
        }
        for(const v of [0,1]){
          front.fillRect(r.x+(r.w-len)/2,r.y+v*(r.h-d),len,d);
          front.fillRect(r.x+v*(r.w-d),r.y+(r.h-len)/2,d,len);
        }
      }
      front.restore();
    }
    function resetView(){zone=false;zoom=1;fitMode=true;panX=panY=0;panning=compare=false;}
    function refresh(){
      updateButtons();syncFields();layout();schedule(true);dimensions();
    }
    function dimensions(editing){
      if(!state())return;
      const c=currentPhoto(),r=rect&&!compare?rect:null;
      q('[data-ruler]').hidden=tool!=='crop'||compare;
      if(tool==='crop'&&!compare){
        for(const k of ['w','h']){
          const input=q('[data-c'+k+']');
          input.max=k==='w'?c.width:c.height;
          if(!editing||(input!==editing&&cropAspect()))input.value=r?Math.round(r[k]):'';
        }
        const lock=q('[data-lock-ratio]');
        const t=cropAspect();
        lock.title=t?'解锁，独立调整宽高':'锁定当前宽高比';
        lock.setAttribute('aria-label',lock.title);
        q('[data-size-note]').textContent=(t?'已锁定 · 修改一边，另一边同步':'未锁定 · 宽高可分别输入')+'（最大 '+Math.round(t?Math.min(c.width,c.height*t):c.width)+' × '+Math.round(t?Math.min(c.height,c.width/t):c.height)+'）';
        lock.setAttribute('aria-pressed',String(!!cropAspect()));
        lock.querySelector('path').setAttribute('d','M7 10V7a5 5 0 0 1 10 0'+(cropAspect()?'v3':''));
      }
      q('[data-dim]').textContent=(compare?'原图 ':r?'选区 ':'')+(r?Math.round(r.w):c.width)+' × '+(r?Math.round(r.h):c.height)+' px';
    }
    function viewZoom(v,anchor,center=false){
      if(locked()||!state())return;
      const next=clamp(v,fitScale,12),factor=next/zoom,img=currentPhoto();
      if(anchor){
        const x=(img.width/2-anchor.x)/unit,y=(img.height/2-anchor.y)/unit;
        panX=center?x*factor:panX+x*(factor-1);
        panY=center?y*factor:panY+y*(factor-1);
      }else{panX*=factor;panY*=factor;}
      zoom=next;fitMode=next<=fitScale*1.001;layout();updateButtons();schedule(true);
    }
    q('[data-zone]').onclick=()=>{
      if(locked())return;
      zone=!zone;panning=false;updateButtons();
      status(zone?'拖框放大指定区域，或单击放大两倍。按 Esc 取消。':'已返回编辑。');
    };
    cv.addEventListener('wheel',e=>{
      if(!state()||busy||!e.deltaY)return;
      if(!host.classList.contains('photo-focus')&&!e.ctrlKey&&!e.metaKey&&!zone)return;
      e.preventDefault();
      if(!drag)viewZoom(zoom*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-200,200)*.002),point(e));
    },{passive:false});
    q('[data-plus]').onclick=()=>viewZoom(zoom*1.4);q('[data-minus]').onclick=()=>viewZoom(zoom/1.4);
    q('[data-fit]').onclick=()=>{if(!locked()){panX=panY=0;zone=panning=false;fitMode=true;layout();updateButtons();schedule(true);}};
    q('[data-native]').onclick=()=>{if(!locked()){panX=panY=0;zone=panning=false;viewZoom(1);}};
    q('[data-pan]').onclick=()=>{if(locked())return;zone=false;panning=!panning;if(panning&&fitMode)viewZoom(zoom*1.5);updateButtons();status(panning?'拖动画布查看细节，再点「移动画布」继续编辑。':'已恢复编辑。');};
    q('[data-compare]').onclick=()=>{if(locked())return;compare=!compare;layout();updateButtons();dimensions();schedule(true);status(compare?'正在查看原图，再点「对比原图」返回编辑。':'已返回编辑效果。');};
    function stopCompare(){if(compare){compare=false;layout();schedule(true);updateButtons();dimensions();}}
    const observer=new ResizeObserver(layout);observer.observe(view);
    // Thumbnail nodes stay mounted, so updating a preview does not reset scroll or keyboard focus.
    function thumbnail(it){
      const {width:w,height:h}=it.state.base,ratio=Math.min(192/w,150/h);
      const c=it.thumb;c.width=Math.max(1,Math.round(w*ratio));c.height=Math.max(1,Math.round(h*ratio));
      const x=c.getContext('2d');x.scale(c.width/w,c.height/h);drawPhoto(x,it.state);
    }
    const analyses=new WeakMap(),blockList=q('[data-block-list]'),blockScale=q('[data-block-scale]');
    let pick=null,manual=false,ocr,ocrReady,ocrQueue=Promise.resolve(),ocrTimer;
    function analyze(base){
      if(analyses.has(base))return analyses.get(base);
      const signals=scanSignalIcons(base);
      const icons=[...signals,...scanCompactIcons(base).filter(b=>!signals.some(s=>overlapsRegion(s,b)))];
      const badges=scanBadges(base).filter(b=>!icons.some(i=>overlapsRegion(i,b)));
      const info={boxes:[...icons,...badges,...scanBlocks(base).filter(b=>!icons.some(i=>overlapsRegion(i,b))).filter(b=>!badges.some(t=>inside({x:b.x+b.w/2,y:b.y+b.h/2},t)&&b.w*b.h<t.w*t.h*1.5))],note:'已定位 '+badges.length+' 个彩色标签、'+icons.length+' 个图标，正在识别中英文…'};
      analyses.set(base,info);
      if(document.head&&window.Worker){
        ocrQueue=ocrQueue.then(async()=>{
          // Let uploads paint and avoid starting OCR for a photo immediately sent to cutout.
          if(!ocr)await new Promise(resolve=>setTimeout(resolve,1100));
          if(disposed)return;
          if(tool!=='blocks'||state()?.base!==base){analyses.delete(base);return;}
          clearTimeout(ocrTimer);
          try{
            if(!window.Tesseract){
              if(!ocrReady)ocrReady=new Promise((ok,fail)=>{
                const el=document.createElement('script');el.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
                el.onload=ok;el.onerror=fail;document.head.appendChild(el);
              });
              await ocrReady;
            }
            if(disposed)return;
            if(!ocr)ocr=await window.Tesseract.createWorker('eng+chi_sim',1,{workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1'});
            if(disposed){ocr.terminate();return;}
            if(tool!=='blocks'||state()?.base!==base){analyses.delete(base);return;}
            await ocr.setParameters({tessedit_pageseg_mode:'11'});
            const k=Math.min(1.6,Math.max(1,1250/Math.max(base.width,base.height)),2000/Math.max(base.width,base.height)),tmp=canvas(Math.max(1,Math.round(base.width*k)),Math.max(1,Math.round(base.height*k)));
            const tx=tmp.getContext('2d');tx.fillStyle='#fff';tx.fillRect(0,0,tmp.width,tmp.height);tx.drawImage(base,0,0,tmp.width,tmp.height);
            const {data}=await ocr.recognize(tmp);
            const lines=[];
            for(const l of data.lines||[]){
              if(!l.text.trim()||l.confidence<60||lines.length>=80)continue;
              const {x0,y0,x1,y1}=l.bbox,x=Math.max(0,Math.floor(x0/k)-2),y=Math.max(0,Math.floor(y0/k)-2);
              lines.push({x,y,w:Math.min(base.width,Math.ceil(x1/k)+2)-x,h:Math.min(base.height,Math.ceil(y1/k)+2)-y,type:'文字',label:l.text.trim()});
            }
            // Read white lettering on coloured badges separately. Keep each badge intact
            // when extracting it, including its coloured background and border.
            const badgesRead=[];
            await ocr.setParameters({tessedit_pageseg_mode:'7'});
            for(const badge of badges){
              if(disposed||tool!=='blocks'||state()?.base!==base)break;
              const same=lines.filter(l=>inside({x:l.x+l.w/2,y:l.y+l.h/2},badge)).sort((a,b)=>b.w*b.h-a.w*a.h)[0];
              if(same){badge.label=same.label;badgesRead.push(badge);continue;}
              const read=badgeImages(base,badge).read,scale=Math.min(4,Math.max(2,48/badge.h)),pad=12;
              const bc=canvas(Math.round(badge.w*scale)+pad*2,Math.round(badge.h*scale)+pad*2);
              const bx=bc.getContext('2d');bx.fillStyle='white';bx.fillRect(0,0,bc.width,bc.height);
              bx.drawImage(read,pad,pad,bc.width-pad*2,bc.height-pad*2);
              const result=await ocr.recognize(bc),label=result.data.text.trim().replace(/\s+/g,' ');
              if(result.data.confidence>=45&&/[\p{L}\p{N}]/u.test(label)&&label.length<=60){
                badge.label=label;badgesRead.push(badge);
                const field=surface.querySelector('[aria-label="原图编辑文字"]');
                if(field&&pick===badge&&!field.value){field.value=label;field.select();}
              }
            }
            await ocr.setParameters({tessedit_pageseg_mode:'11'});
            for(let i=lines.length-1;i>=0;i--){
              const l=lines[i];
              if(badges.some(b=>inside({x:l.x+l.w/2,y:l.y+l.h/2},b)&&l.h<b.h*1.5))lines.splice(i,1);
            }
            // Separate ink from slow lighting changes on product packaging.
            if(tool==='blocks'&&state()?.base===base&&(info.boxes.some(b=>b.type==='商品')||!lines.length)){
              const W=tmp.width,H=tmp.height,img=tx.getImageData(0,0,W,H),p=img.data;
              const gray=new Uint8Array(W*H),sum=new Uint32Array((W+1)*(H+1));
              for(let y=0;y<H;y++){
                let row=0;
                for(let x=0;x<W;x++){
                  const i=y*W+x;
                  gray[i]=(p[i*4]*3+p[i*4+1]*6+p[i*4+2])/10;
                  row+=gray[i];sum[(y+1)*(W+1)+x+1]=row+sum[y*(W+1)+x+1];
                }
              }
              const R=Math.max(10,Math.round(Math.max(W,H)/65));
              for(let y=0;y<H;y++)for(let x=0;x<W;x++){
                const i=y*W+x,a=Math.max(0,x-R),b=Math.min(W,x+R+1),c=Math.max(0,y-R),d=Math.min(H,y+R+1);
                const avg=(sum[d*(W+1)+b]-sum[d*(W+1)+a]-sum[c*(W+1)+b]+sum[c*(W+1)+a])/((b-a)*(d-c));
                p[4*i]=p[4*i+1]=p[4*i+2]=gray[i]<avg-32?0:255;
              }
              tx.putImageData(img,0,0);
              const enhanced=await ocr.recognize(tmp);
              for(const line of enhanced.data.lines||[]){
                if(line.confidence<72||line.text.trim().length<2||lines.length>=80)continue;
                const {x0,y0,x1,y1}=line.bbox;
                const x=Math.max(0,Math.floor(x0/k)-2),y=Math.max(0,Math.floor(y0/k)-2);
                if(lines.some(l=>inside({x:(x0+x1)/(2*k),y:(y0+y1)/(2*k)},l)))continue;
                lines.push({x,y,w:Math.min(base.width,Math.ceil(x1/k)+2)-x,h:Math.min(base.height,Math.ceil(y1/k)+2)-y,type:'文字',label:line.text.trim()});
              }
            }
            if(state()?.base===base&&pick&&!pick.label){
              const match=lines.find(l=>inside({x:pick.x+pick.w/2,y:pick.y+pick.h/2},l)&&pick.h<l.h*1.5);
              if(match)pick.label=match.label;
            }
            for(let i=lines.length-1;i>=0;i--){
              if(signals.some(icon=>overlapsRegion(icon,lines[i])))lines.splice(i,1);
            }
            for(const icon of icons.slice()){
              if(signals.includes(icon))continue;
              let textHit=false;
              for(let j=lines.length-1;j>=0;j--){
                const l=lines[j];if(!overlapsRegion(icon,l))continue;
                const right=icon.x+icon.w,lr=l.x+l.w;
                // OCR may join a leading icon to the adjacent caption.
                if(lr>right+icon.w*.4&&l.x<right&&l.x>=icon.x-icon.w*.5){
                  const words=l.label.split(/\s+/);
                  if(words.length>1)l.label=words.slice(1).join(' ');
                  l.x=right+1;l.w=lr-l.x;
                }else if(l.label.length>=3&&l.w>l.h*1.45){textHit=true;}
                else lines.splice(j,1);
              }
              if(textHit){
                icons.splice(icons.indexOf(icon),1);
                const at=info.boxes.indexOf(icon);if(at>=0)info.boxes.splice(at,1);
              }
            }
            for(let i=lines.length-1;i>=0;i--)if(icons.some(icon=>overlapsRegion(icon,lines[i])))lines.splice(i,1);
            const keep=info.boxes.filter(b=>b.type==='图标'||b.type==='标签'?true:b===pick||!lines.some(l=>inside({x:b.x+b.w/2,y:b.y+b.h/2},l)&&b.h<l.h*1.5));
            info.boxes=keep.concat(lines);info.note='识别到 '+lines.length+' 行文字、'+badgesRead.length+' 个彩色标签、'+icons.length+' 个图标，转换前请校对。';
          }catch{info.note='文字识别暂不可用，可按原样缩放或手动框选。';ocrReady=null;}
          finally{
            if(!disposed&&state()?.base===base&&tool==='blocks'){blockFields();schedule();}
            if(ocr)ocrTimer=setTimeout(()=>{ocr?.terminate();ocr=null;},tool==='cutout'?100:45000);
          }
        });
      }
      return info;
    }
    function blockFields(){
      if(tool!=='blocks'||!state())return;
      const s=state(),info=analyze(s.base),l=s.layers[selected];
      q('[data-context]').hidden=!pick&&!l;
      q('[data-style]').hidden=!l||!!l.piece;
      q('[data-quick-center]').hidden=q('[data-quick-delete]').hidden=!l;
      q('[data-quick-edit]').hidden=false;
      blockList.replaceChildren();
      function add(value,label){const o=document.createElement('option');o.value=value;o.textContent=label;blockList.append(o);}
      add('','点击画面或从这里选择');
      s.layers.forEach((l,i)=>{add('l'+i,'已拆分 · '+l.text);});
      info.boxes.forEach((b,i)=>add('b'+i,(i+1)+' · '+b.type+' '+(b.label||b.w+' × '+b.h)));
      blockList.value=l?'l'+selected:pick&&info.boxes.includes(pick)?'b'+info.boxes.indexOf(pick):'';
      q('[data-block-note]').textContent=info.note;
      q('[data-inline]').disabled=!pick&&!l;q('[data-block-lift]').disabled=!pick;
      q('[data-block-text]').disabled=!pick;
      q('[data-block-manual]').setAttribute('aria-pressed',String(manual));
      q('[data-block-label]').hidden=!pick;
      if(pick&&document.activeElement!==q('[data-block-label]'))q('[data-block-label]').value=pick.label||'';
      q('[data-center-block]').disabled=q('[data-delete-block]').disabled=blockScale.disabled=!l;
      blockScale.value=l?Math.round(Math.hypot(l.matrix[0],l.matrix[1])*100):100;
      const r=l?bounds(l):pick;
      q('[data-block-out]').textContent=r?Math.round(r.w)+' × '+Math.round(r.h)+' px':'未选择';
    }
    function selectBlock(i,b=null){
      finishEdit();selected=i;pick=b;manual=false;blockFields();schedule();
    }
    q('[data-block-label]').oninput=e=>{if(pick)pick.label=e.target.value;};
    blockList.onchange=()=>{
      const v=blockList.value;
      selectBlock(v.startsWith('l')?+v.slice(1):-1,v.startsWith('b')?analyze(state().base).boxes[+v.slice(1)]:null);
    };
    q('[data-block-manual]').onclick=()=>{stopCompare();zone=panning=false;selectBlock(-1);manual=true;blockFields();status('拖框圈住要独立编辑的对象。');};
    function extractBadge(b,label){
      const s=state(),{blank}=badgeImages(s.base,b);
      const {copy}=liftRegion(s.base,{...b,type:'标签'},false);
      const l={x:b.x,y:b.y,size:Math.max(1,Math.round(b.h*.63)),matrix:[1,0,0,1],opacity:100,
        text:label,sourceText:label,font:'sans-serif',color:'#ffffff',bold:true,water:false,badge:blank};
      save();s.base=copy;s.layers.push(l);pick=null;selected=s.layers.length-1;
      fitLayer(l,true);choose('text',selected);commit('标签文字已更新，可继续编辑和移动。');
    }
    function extract(convert){
      if(!pick||locked())return;
      if(pick.type==='商品'){status('请拖动商品内部，先确认商品轮廓。');return;}
      const s=state(),b=pick,label=q('[data-block-label]').value.trim();
      if(convert&&!label){status('请先输入或校对文字。');return;}
      if(b.w*b.h>6000000){status('范围过大，请缩小选区。');return;}
      stopCompare();finishEdit();
      if(convert&&b.type==='标签'){extractBadge(b,label);return;}
      const {copy,piece,color}=liftRegion(s.base,convert?{...b,type:'文字'}:b,q('[data-block-solid]').checked);
      const l={x:b.x,y:b.y,size:Math.max(1,Math.round(b.h*.85)),matrix:[1,0,0,1],opacity:100,text:label||b.type,font:'sans-serif',color:'#20202b',bold:false,water:false};
      l.sourceText=b.label||'';
      matchInk(l,piece,b.label||label,color);
      if(!convert)l.piece=piece;
      else l.size=Math.max(1,Math.floor(l.size*Math.min(1,(s.base.width-b.x)/metrics(l).width)));
      save();s.base=copy;s.layers.push(l);pick=null;selected=s.layers.length-1;
      if(convert){fitLayer(l,true);choose('text',selected);}else blockFields();
      commit(convert?'已转换为可编辑文字，请核对字体与内容。':'已拆分，拖动图层可移动，拖角可缩放。');
    }
    q('[data-block-lift]').onclick=()=>extract(false);
    q('[data-block-text]').onclick=()=>extract(true);
    function scalePiece(l,matrix,factor){
      const r=bounds(l),img=state().base;
      l.matrix=matrix.map(v=>v*factor);
      const next=bounds(l),limit=Math.min(1,img.width/next.w,img.height/next.h);
      if(limit<1)l.matrix=l.matrix.map(v=>v*limit);
      const end=bounds(l);l.x+=r.x+r.w/2-end.x-end.w/2;l.y+=r.y+r.h/2-end.y-end.h/2;
      fitLayer(l);blockFields();schedule(true);
    }
    function quickScale(percent){
      if(locked()||selected<0||!Number.isFinite(percent))return;
      const l=state().layers[selected],old=Math.hypot(l.matrix[0],l.matrix[1]);
      if(!old)return;
      save();scalePiece(l,l.matrix,clamp(percent,5,400)/100/old);
      thumbnail(current());schedule(true);status('图层已等比缩放，可撤销。');
    }
    quickSize.querySelector('[data-qminus]').onclick=()=>quickScale(Math.hypot(...state().layers[selected].matrix.slice(0,2))*100/1.1);
    quickSize.querySelector('[data-qplus]').onclick=()=>quickScale(Math.hypot(...state().layers[selected].matrix.slice(0,2))*110);
    quickSize.querySelector('input').onchange=e=>quickScale(+e.target.value);
    q('[data-center-block]').onclick=()=>{
      if(locked()||selected<0)return;
      stopCompare();finishEdit();save();
      const l=state().layers[selected],r=bounds(l);
      l.x+=(state().base.width-r.w)/2-r.x;l.y+=(state().base.height-r.h)/2-r.y;
      commit('图层已居中。');
    };
    q('[data-delete-block]').onclick=()=>{
      if(locked()||selected<0)return;
      stopCompare();finishEdit();save();state().layers.splice(selected,1);selectBlock(-1);commit('已删除图层，可撤销。');
    };
    blockScale.oninput=()=>{
      if(locked()||selected<0)return;
      beginEdit('block');const l=state().layers[selected];
      scalePiece(l,l.matrix,+blockScale.value/100/Math.hypot(l.matrix[0],l.matrix[1]));
    };
    blockScale.onchange=blockScale.onblur=finishEdit;
    function movable(b){
      if(b.type==='商品')return null;
      const {piece,copy,color}=liftRegion(state().base,b,q('[data-block-solid]').checked);
      const l={piece,x:b.x,y:b.y,matrix:[1,0,0,1],text:b.label||b.type,sourceText:b.label||'',opacity:100,size:b.h*.85,font:'sans-serif',color:'#20202b',bold:false};
      matchInk(l,piece,b.label,color);state().base=copy;state().layers.push(l);selected=state().layers.length-1;pick=null;
      return l;
    }
    q('[data-show-boxes]').onchange=()=>schedule();
    let textRequest=0;
    function usableText(value){
      return typeof value==='string'&&/[\p{L}\p{N}]/u.test(value.trim())&&!['文字','商品','图标','标签','自选区域'].includes(value.trim());
    }
    async function requestInlineEdit(event){
      if(locked()||tool!=='blocks'||compare||zone||panning)return;
      const s=state();if(!s)return;
      if(event?.type==='dblclick'){
        const p=point(event),layer=s.layers.findLastIndex(l=>inside(p,bounds(l)));
        const candidates=analyze(s.base).boxes.filter(b=>inside(p,b)).sort((a,b)=>{
          const rank=t=>t.type==='文字'?0:t.type==='标签'?1:2;
          return rank(a)-rank(b)||a.w*a.h-b.w*b.h;
        });
        const candidate=candidates[0],l=layer>=0?s.layers[layer]:null;
        if(l&&!l.piece)selectBlock(layer);
        else if(candidate&&(!l||candidate.w*candidate.h<bounds(l).w*bounds(l).h*.6)){
          selectBlock(-1,candidate);
        }else if(l)selectBlock(layer);
        else selectBlock(-1,candidate);
        if(pick?.type==='图标'){extract(false);return;}
      }
      const l=s.layers[selected],b=l?bounds(l):pick;
      if(!b||b.w*b.h>6000000)return;
      const initial=l?(l.piece?l.sourceText:l.text):b.label;
      if(!l&&b.type==='商品'&&event?.type==='dblclick'){startProductLayer(b,point(event));return;}
      if(usableText(initial)&&b.type!=='商品'){inlineEdit();return;}
      if((l&&!l.piece)||(!l&&b.type!=='文字'&&b.type!=='标签')||
          (l?.piece&&b.w/b.h<1.2)){
        status('选中的是图形。请双击文字框改字，或拖动图形。');return;
      }
      const id=++textRequest,target=l||pick;
      status('正在读取选区文字…');
      const currentTarget=()=>!disposed&&id===textRequest&&state()===s&&tool==='blocks'&&
        (l?s.layers[selected]===target:pick===target);
      const task=ocrQueue.then(async()=>{
        if(!currentTarget())return '';
        clearTimeout(ocrTimer);
        if(!window.Tesseract){
          if(!ocrReady)ocrReady=new Promise((ok,fail)=>{
            const el=document.createElement('script');el.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
            el.onload=ok;el.onerror=fail;document.head.appendChild(el);
          });
          await ocrReady;
        }
        if(!ocr)ocr=await window.Tesseract.createWorker('eng+chi_sim',1,{workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1'});
        if(!currentTarget())return '';
        const source=l?.piece||s.base,region=l?.piece?{x:0,y:0,w:source.width,h:source.height}:b;
        const raw=(!l&&b.type==='标签')?badgeImages(s.base,b).read:null;
        const scale=Math.min(4,Math.max(1,64/region.h),1600/Math.max(region.w,region.h));
        const w=Math.max(1,Math.round(region.w*scale)),h=Math.max(1,Math.round(region.h*scale)),pad=12;
        const crop=canvas(w+pad*2,h+pad*2),ctx=crop.getContext('2d');
        ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);
        if(raw)ctx.drawImage(raw,pad,pad,w,h);
        else ctx.drawImage(source,region.x,region.y,region.w,region.h,pad,pad,w,h);
        await ocr.setParameters({tessedit_pageseg_mode:'7'});
        try{
          let result=await ocr.recognize(crop);
          if(!usableText(result.data.text)&&region.h>40){
            await ocr.setParameters({tessedit_pageseg_mode:'6'});result=await ocr.recognize(crop);
          }
          return result.data.confidence>=35?result.data.text.trim().replace(/\s+/g,' '):'';
        }finally{
          await ocr.setParameters({tessedit_pageseg_mode:'11'});
          if(ocr)ocrTimer=setTimeout(()=>{ocr?.terminate();ocr=null;},45000);
        }
      });
      ocrQueue=task.catch(()=>{ocrReady=null;});
      try{
        const value=await task;
        if(!currentTarget())return;
        if(!usableText(value)){
          status('未读出可靠文字。可在左侧文字框手动填写，再点击原图改字。');
          if(pick){const field=q('[data-block-label]');field.focus({preventScroll:true});}
          return;
        }
        if(l)l.sourceText=value;else{pick.label=value;blockFields();}
        inlineEdit();
      }catch{
        if(currentTarget()){status('文字识别暂不可用，请在左侧填写原文字后编辑。');if(pick)q('[data-block-label]').focus({preventScroll:true});}
      }
    }
    function inlineEdit(){
      if(locked()||tool!=='blocks'||compare||zone||panning)return;
      const s=state(),l=s.layers[selected],b=l?bounds(l):pick;
      if(!b||b.w*b.h>6000000)return;
      const input=document.createElement('input'),initial=l?(l.piece?l.sourceText:l.text):b.label;
      input.value=initial||'';input.placeholder=b.type==='标签'?'未识别出文字，请输入标签内容':'输入文字';input.setAttribute('aria-label','原图编辑文字');
      const left=Math.min(75,b.x/s.base.width*100),top=b.y/s.base.height*100;
      input.style.cssText='position:absolute;z-index:5;box-sizing:border-box;background:white;color:#281c30;border:2px solid #bb3576;left:'+left+'%;top:'+top+'%;width:'+Math.min(100-left,Math.max(25,b.w/s.base.width*100+3))+'%;font-size:'+clamp(b.h/unit*.8,14,48)+'px;padding:2px;user-select:text';
      surface.append(input);
      function outside(e){
        if(input.contains(e.target))return;
        input.blur();
        if(e.target===cv){
          const p=point(e),s=state();
          if(s&&!s.layers.some(l=>inside(p,bounds(l)))&&!analyze(s.base).boxes.some(b=>inside(p,b))){
            selected=-1;pick=null;quickSize.style.display='none';blockFields();schedule(true);
          }
        }
      }
      document.addEventListener('pointerdown',outside,true);
      input.onkeydown=e=>{
        if(e.key==='Escape'){e.stopPropagation();document.removeEventListener('pointerdown',outside,true);input.onblur=null;input.remove();schedule();}
        if(e.key==='Enter'&&!e.isComposing){e.preventDefault();input.blur();}
      };
      input.onblur=()=>{
        document.removeEventListener('pointerdown',outside,true);
        input.remove();schedule(true);const value=input.value.trim();
        if(!value||value===(initial||'')||s!==state()||locked())return;
        if(!l){q('[data-block-label]').value=value;extract(true);choose('blocks',selected);return;}
        save();
        if(l.piece){const originalHeight=l.piece.height;delete l.piece;l.x=b.x;l.y=b.y;l.matrix=[1,0,0,1];l.size=Math.max(1,Math.round(l.size*b.h/originalHeight));}
        l.text=value;fitLayer(l,true);blockFields();commit('文字已更新，可直接拖动。');
      };
      input.focus({preventScroll:true});input.select();
    }
    q('[data-quick-edit]').onclick=()=>requestInlineEdit();
    q('[data-style]').onclick=()=>choose('text',selected);
    q('[data-quick-center]').onclick=()=>q('[data-center-block]').click();
    q('[data-quick-delete]').onclick=()=>q('[data-delete-block]').click();
    cv.ondblclick=e=>requestInlineEdit(e);
    q('[data-inline]').onclick=()=>requestInlineEdit();
    function blockDown(p){
      const s=state(),l=s.layers[selected];
      if(manual){drag={type:'box',start:p};return;}
      if(l){
        const r=bounds(l),cx=r.x+r.w/2,cy=r.y+r.h/2;
        if(corners(r).some(c=>Math.hypot(p.x-c.x,p.y-c.y)<14*unit)){
          drag={type:'scale',cx,cy,radius:Math.max(1,Math.hypot(p.x-cx,p.y-cy)),before:snapshot(s),matrix:l.matrix};return;
        }
      }
      const i=s.layers.findLastIndex(l=>inside(p,bounds(l)));
      if(i>=0){
        selectBlock(i);const obj=s.layers[i];drag={type:'layer',start:p,x:obj.x,y:obj.y,before:snapshot(s)};
      }else{
        const box=pick&&pick.type==='自选区域'&&inside(p,pick)?pick:analyze(s.base).boxes.filter(b=>inside(p,b)).sort((a,b)=>Number(!!b.label)-Number(!!a.label)||a.w*a.h-b.w*b.h)[0];
        selectBlock(-1,box);drag={type:box?'candidate':'box',start:p,box};
      }
    }
    function drawBlocks(){
      const s=state(),l=s.layers[selected];
      front.save();front.lineWidth=1.6*unit;
      for(const b of q('[data-show-boxes]').checked?analyze(s.base).boxes:[]){
        front.strokeStyle=b.type==='文字'?'#007cb8':b.type==='标签'?'#00877f':b.type==='图标'?'#7855bc':'#b92971';front.strokeRect(b.x,b.y,b.w,b.h);
      }
      const r=l?bounds(l):pick;
      if(r){
        front.fillStyle='#ba32741c';front.fillRect(r.x,r.y,r.w,r.h);
        front.strokeStyle='#922051';front.lineWidth=3*unit;front.strokeRect(r.x,r.y,r.w,r.h);
        if(l)for(const c of corners(r)){front.fillStyle='white';front.fillRect(c.x-5*unit,c.y-5*unit,10*unit,10*unit);front.strokeRect(c.x-5*unit,c.y-5*unit,10*unit,10*unit);}
      }
      front.restore();
    }
    function addItem(file,base){
      const btn=document.createElement('button'),thumb=canvas(1,1),name=document.createElement('span');
      const it={name:file.name,original:base,state:fresh(base),undo:[],redo:[],btn,thumb};
      name.textContent=file.name;btn.title=file.name;btn.className='photo-thumb';btn.append(thumb,name);
      btn.onclick=()=>{if(!locked()&&current()!==it&&!pending())switchImage(items.indexOf(it));};
      items.push(it);analyze(base);q('[data-thumbs]').append(btn);thumbnail(it);
    }
    function pending(){
      if(pointJob?.alpha){status('请先应用选区，或点击重新选。');return true;}
      if(erase?.pending()){status('选区尚未处理，请先补绘或清空选区。');return true;}
      return false;
    }
    function focusEditor(on){
      host.classList.toggle('photo-focus',on);
      const b=q('[data-focus]');
      b.textContent=on?'↙ 返回工作台':'⛶ 大图编辑';
      b.setAttribute('aria-pressed',String(on));
      if(on)host.scrollTop=0;
      layout();
      requestAnimationFrame(()=>{if(!disposed)layout();});
    }
    q('[data-focus]').onclick=()=>focusEditor(!host.classList.contains('photo-focus'));
    function switchImage(index){
      if(index<0)focusEditor(false);
      finishEdit();active=index;selected=-1;rect=null;erase?.clear();resetView();
      items.forEach((it,i)=>it.btn.setAttribute('aria-pressed',String(i===active)));
      choose(index<0?'idle':tool);refresh();
    }
    async function addFiles(files){
      if(locked()||pending()||!files.length)return;
      const start=items.length;setBusy(true);status('正在读取图片…');
      let errors=0;
      try{
        for(const file of files){
          if(disposed)return;
          if(items.length>=12||!/^image\/(png|jpeg|webp|gif|bmp)$/i.test(file.type)){errors++;continue;}
          const url=URL.createObjectURL(file);
          try{
            const img=new Image();img.src=url;await img.decode();if(disposed)return;
            const w=img.naturalWidth,h=img.naturalHeight;
            if(!validSize(w,h))throw Error('图片尺寸不支持');
            const base=canvas(w,h);base.getContext('2d').drawImage(img,0,0);addItem(file,base);
          }catch(_){errors++;}
          finally{URL.revokeObjectURL(url);}
        }
      }finally{setBusy(false);}
      if(items.length>start){switchImage(start);choose('blocks');focusEditor(true);}
      status('已载入 '+items.length+' 张。'+(errors?'跳过 '+errors+' 张，限 12 张，每张 ≤ 1600 万像素、最长边 8192 px。':'选择工具开始处理。'));
    }
    const fileInput=q('[data-files]');
    q('[data-sample]').onclick=()=>{
      if(locked()||items.length)return;
      const base=canvas(1200,900),x=base.getContext('2d');
      const bg=x.createLinearGradient(0,0,1150,900);
      bg.addColorStop(0,'#fff6ec');bg.addColorStop(1,'#efdadd');x.fillStyle=bg;x.fillRect(0,0,1200,900);
      x.save();x.shadowBlur=35;x.shadowOffsetY=24;x.shadowColor='#5f233851';
      x.fillStyle='#d99d94';x.beginPath();x.ellipse(610,743,231,14,0,0,Math.PI*2);x.fill();x.restore();
      function box(left,top,w,h,r,colors){
        const g=x.createLinearGradient(left,0,left+w,0);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
        x.fillStyle=g;x.beginPath();x.roundRect(left,top,w,h,r);x.fill();
      }
      box(522,132,156,140,12,['#6a4343','#ae7b6c','#694649','#4b3238']);
      box(488,239,224,52,9,['#a68059','#fff7c9','#d99d5e','#805742']);
      box(395,278,410,468,65,['#ce8379','#ffe1c9','#f8c4af','#efa899','#b46766']);
      x.fillStyle='#683737';x.textAlign='center';x.font='52px Georgia,serif';x.fillText('YZG',600,469);
      x.font='20px sans-serif';x.fillText('R O S E    /    0 1',600,527);x.fillText('50 ml',600,661);
      for(const [cx,cy,r] of [[236,407,9],[265,413,7],[295,406,8],[963,550,10]]){
        x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.fill();
      }
      addItem({name:'消除笔练习.png'},base);switchImage(0);focusEditor(true);choose('erase');
      status('试着涂掉瓶子左边的三个小点，松手后点击「对比原图」查看。');
    };
    q('[data-pick]').onclick=q('[data-empty]').onclick=()=>{if(!locked()&&!pending())fileInput.click();};
    fileInput.onchange=()=>{addFiles([...fileInput.files]);fileInput.value='';};
    const drop=q('[data-drop]');drop.ondragover=e=>e.preventDefault();
    drop.ondrop=e=>{e.preventDefault();addFiles([...e.dataTransfer.files]);};
    q('[data-remove]').onclick=()=>{
      if(locked()||!state()||pending())return;
      finishEdit();const it=current();
      if(it.undo.length&&!window.confirm('移除当前图片会丢失它的编辑记录，确定移除？'))return;
      it.btn.remove();items.splice(active,1);switchImage(Math.min(active,items.length-1));
      status(items.length?'已移除该图片。':'请选择一张图片。');
    };
    function commit(msg){
      if(current())thumbnail(current());refresh();status(msg);
    }
    function finishEdit(){
      if(!edit)return;
      const {it}=edit;edit=null;thumbnail(it);updateButtons();
      if(it===current()&&selected>=0&&tool!=='blocks')textFields();
    }
    function beginEdit(key){
      stopCompare();
      if(edit?.key!==key){finishEdit();save();edit={key,it:current()};}
    }
    function choose(next,layer=-1){
      if(locked()||next!=='idle'&&!state())return;
      if(tool==='erase'&&next!==tool&&pending())return;
      if(pointJob){pointJob=null;pointUI();}
      finishEdit();stopCompare();zone=panning=false;rect=null;selected=layer;
      if(next!=='erase')erase?.clear();
      if(next==='cutout'&&!cachedCut&&!navigator.connection?.saveData&&!matchMedia('(pointer: coarse)').matches){
        try{startPointWorker();pointWorker.postMessage({warm:true});}catch{releasePoint();}
      }
      pick=null;manual=false;tool=next;q('[data-context]').hidden=true;if(tool==='blocks')blockFields();
      for(const b of qa('[data-tool]'))b.setAttribute('aria-pressed',String(b.dataset.tool===tool));
      for(const el of qa('[data-panel]'))el.hidden=el.dataset.panel!==(tool==='watermark'?'text':tool);
      if(tool==='text'||tool==='watermark')textFields();
      turns=angle=custom=0;fx=fy=1;
      q('[data-angle]').value=q('[data-tilt]').value=0;
      q('[data-ratio]').value='0';
      if(tool==='crop'){resetView();centerCrop();}
      if(tool==='resize'){lock.checked=false;widthLast=true;syncFields();}
      q('[data-ruler]').hidden=tool!=='crop';
      layout();schedule(true);
      q('.photo-panels').scrollTop=0;
      const hints={cutout:'单件可一键抠图，多件请使用点选商品。',blocks:'直接拖动识别框，双击改字。方向键微调，Shift 加速。',idle:'选择工具开始。',erase:'在图片上涂抹或框选，自动补绘会在松手后开始。',crop:'拖动边角调整选区，点击应用保存本次裁剪。',resize:'输入宽高或选择长边尺寸。',color:'拖动滑块预览调色效果。',text:'输入文字并添加，或点选画布上的文字。',watermark:'输入水印文字，默认放在右下角。'};
      status(hints[tool]);updateButtons();dimensions();schedule();
    }
    for(const b of qa('[data-tool]'))b.onclick=()=>choose(b.dataset.tool===tool?'idle':b.dataset.tool);
    function historyStep(redo){
      if(!locked()&&pointJob){if(pointJob.points.length&&!redo){q('[data-target-back]').click();return;}pointJob=null;pointUI();}
      if(locked()||!state())return;
      if(erase?.pending()){
        if(!redo){erase.undoStroke();updateButtons();status('已撤回一笔选区。');}
        return;
      }
      finishEdit();stopCompare();
      const it=current(),from=redo?it.redo:it.undo,to=redo?it.undo:it.redo;
      if(!from.length)return;
      if(tool==='crop')choose('idle');
      to.push(snapshot(it.state));it.state=from.pop();rect=null;selected=-1;
      if(tool==='text'||tool==='watermark')textFields();
      if(tool==='blocks'){manual=false;selectBlock(-1);}
      commit(redo?'已重做。':'已撤销。');
    }
    q('[data-undo]').onclick=()=>historyStep(false);q('[data-redo]').onclick=()=>historyStep(true);
    q('[data-reset]').onclick=()=>{
      if(locked()||!state()||pending())return;
      finishEdit();save();current().state=fresh(current().original);resetView();choose('idle');commit('已恢复原图，可撤销。');
    };

    // Transform the photo and text with the same matrix. Keep the adjustment settings editable.
    function transform(w,h,[a,b,c,d,e,f],message){
      if(locked()||!state()||pending())return;
      finishEdit();
      const s=state(),base=canvas(w,h),x=base.getContext('2d');
      x.imageSmoothingQuality='high';x.setTransform(a,b,c,d,e,f);x.drawImage(s.base,0,0);
      const layers=s.layers.map(l=>{
        const [u,v,r,t]=l.matrix;
        const matrix=[a*u+c*v,b*u+d*v,a*r+c*t,b*r+d*t];
        const size=Math.max(1,Math.min(8192,Math.round(l.size*(Math.hypot(matrix[0],matrix[1])||1))));
        if(l.piece)return {...l,x:a*l.x+c*l.y+e,y:b*l.x+d*l.y+f,matrix};
        return {...l,x:a*l.x+c*l.y+e,y:b*l.x+d*l.y+f,matrix:matrix.map(m=>m*l.size/size),size};
      }).filter(l=>{const p=bounds(l);return p.x<w&&p.y<h&&p.x+p.w>0&&p.y+p.h>0;});
      save();current().state={base,layers,filter:s.filter};rect=null;selected=-1;resetView();commit(message);
    }
    function rotate(right){
      stopCompare();
      const {width:w,height:h}=cropSize();
      if(rect){
        const r=rect;
        rect={x:right?h-r.y-r.h:r.y,y:right?r.x:w-r.x-r.w,w:r.h,h:r.w};
      }
      turns=(turns+(right?1:3))%4;[fx,fy]=[fy,fx];
      if(custom)custom=1/custom;
      else if(+q('[data-ratio]').value>0)centerCrop();
      resetView();refresh();
    }
    function flip(horizontal){
      stopCompare();
      const {width:w,height:h}=cropSize();
      if(horizontal){fx*=-1;if(rect)rect.x=w-rect.x-rect.w;}
      else{fy*=-1;if(rect)rect.y=h-rect.y-rect.h;}
      tilt(-angle);dimensions();
    }
    function tilt(v){
      stopCompare();angle=clamp(Math.round(v*10)/10||0,-45,45);
      q('[data-angle]').value=q('[data-tilt]').value=angle;schedule(true);
    }
    q('[data-tilt]').oninput=e=>tilt(+e.target.value);
    q('[data-angle]').onchange=e=>tilt(+e.target.value);
    q('[data-zero]').onclick=()=>tilt(0);
    q('[data-rotate]').onclick=()=>rotate(true);q('[data-rotate-left]').onclick=()=>rotate(false);
    q('[data-flip]').onclick=()=>flip(true);q('[data-flip-y]').onclick=()=>flip(false);
    const validSize=(w,h)=>Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=8192&&h<=8192&&w*h<=16000000;
    const wi=q('[data-width]'),hi=q('[data-height]'),lock=q('[data-lock]');
    function aspect(widthFirst){
      if(!state()||!lock.checked)return;
      const source=widthFirst?wi:hi;
      if(!Number.isInteger(+source.value)||+source.value<1||+source.value>8192)return;
      const {width:w,height:h}=state().base;
      if(widthFirst)hi.value=Math.max(1,Math.round(+wi.value*h/w));
      else wi.value=Math.max(1,Math.round(+hi.value*w/h));
    }
    let widthLast=true;
    wi.oninput=()=>aspect(widthLast=true);hi.oninput=()=>aspect(widthLast=false);
    lock.onchange=()=>aspect(widthLast);
    for(const f of [wi,hi])f.onfocus=()=>f.select?.();
    for(const b of qa('[data-edge]'))b.onclick=()=>{
      const {width:w,height:h}=state().base;const edge=+b.dataset.edge;
      wi.value=Math.max(1,Math.round(w*edge/Math.max(w,h)));
      hi.value=Math.max(1,Math.round(h*edge/Math.max(w,h)));
    };
    q('[data-resize]').onclick=()=>{
      const w=+wi.value,h=+hi.value;
      if(!validSize(w,h)){status('请输入整数尺寸，最长边 8192 px，总计不超过 1600 万像素。');return;}
      const img=state().base;
      if(w!==img.width||h!==img.height)transform(w,h,[w/img.width,0,0,h/img.height,0,0],'尺寸已更新。');
    };
    for(const el of qa('[data-filter]')){
      const key=el.dataset.filter;
      el.oninput=()=>{
        if(locked()||!state())return;
        beginEdit(key);state().filter[key]=+el.value;q('[data-value="'+key+'"]').textContent=el.value+'%';schedule(true);
      };
      el.onchange=el.onblur=finishEdit;
    }
    q('[data-clear-filter]').onclick=()=>{if(locked()||!state())return;finishEdit();stopCompare();save();state().filter=defaults();commit('已重置调色。');};
    q('[data-batch-filter]').onclick=()=>{
      if(locked()||!state())return;finishEdit();stopCompare();let count=0;
      for(const it of items){
        if(!choices.some(([key])=>it.state.filter[key]!==state().filter[key]))continue;
        save(null,it);it.state.filter={...state().filter};thumbnail(it);count++;
      }
      status('已同步调色到 '+count+' 张图片，可分别撤销。');
    };
    function corners(r){return [{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x,y:r.y+r.h},{x:r.x+r.w,y:r.y+r.h}];}
    function inside(p,r){return p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;}
    function cropAspect(){
      const value=q('[data-ratio]').value,img=cropSize();
      return custom||(value==='original'?img.width/img.height:+value);
    }
    function centerCrop(){
      const {width:w,height:h}=cropSize(),ratio=cropAspect()||w/h,rw=Math.min(w,h*ratio),rh=rw/ratio;
      rect={x:(w-rw)/2,y:(h-rh)/2,w:rw,h:rh};
    }
    q('[data-lock-ratio]').onclick=()=>{
      stopCompare();if(!rect||rect.h<2||rect.w<2)centerCrop();
      custom=cropAspect()?0:rect.w/rect.h;q('[data-ratio]').value=custom?'custom':'0';
      dimensions();updateButtons();schedule();
      status(custom?'已锁定当前宽高比。':'可独立调整宽高。');
    };
    for(const k of ['w','h']){
      const field=q('[data-c'+k+']');
      field.onfocus=()=>field.select?.();
      field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();field.blur();}};
      function editCrop(final){
        const raw=field.value,v=Math.round(+raw);
        if(!Number.isFinite(v)||v<2){
          if(final){field.value=rect?Math.round(rect[k]):'';status('裁剪尺寸至少为 2 像素。');}
          return;
        }
        stopCompare();
        if(!rect){centerCrop();dimensions();field.value=raw;}
        const {width:W,height:H}=cropSize(),t=cropAspect();
        let w=k==='w'?Math.min(v,W):rect.w,h=k==='h'?Math.min(v,H):rect.h;
        if(t){w=Math.min(W,H*t,Math.max(2,2*t,k==='w'?w:h*t));h=w/t;}
        // Keep the centre stable even while the user replaces a number digit by digit.
        const x=clamp(rect.x+(rect.w-w)/2,0,W-w),y=clamp(rect.y+(rect.h-h)/2,0,H-h);
        rect={x,y,w,h};
        dimensions(field);updateButtons();schedule();
        const limited=Math.round(rect[k])!==v;
        if(final&&+field.value!==Math.round(rect[k]))field.value=Math.round(rect[k]);
        status(limited?'已按可裁剪范围限制。放大像素请用「改尺寸」。':'拖动框内可移动选区，点击「应用裁剪」保存。');
      }
      field.oninput=()=>editCrop(false);
      field.onchange=()=>editCrop(true);
      field.onblur=()=>{
        if(tool==='crop'&&state()&&rect&&+field.value!==Math.round(rect[k]))editCrop(true);
      };
    }
    function edgeAt(p){
      if(!rect)return '';
      const {x,y,w,h}=rect,d=12*unit;
      if(p.x<x-d||p.x>x+w+d||p.y<y-d||p.y>y+h+d)return '';
      const dx=Math.min(w*.3,d),dy=Math.min(h*.3,d);
      return (Math.abs(p.y-y)<=dy?'n':Math.abs(p.y-y-h)<=dy?'s':'')+
        (Math.abs(p.x-x)<=dx?'w':Math.abs(p.x-x-w)<=dx?'e':'');
    }
    function cropDrag(p){
      if(!rect)return {type:'crop',start:p};
      const edge=edgeAt(p);
      if(edge)return {type:'crop',start:p,edge};
      if(inside(p,rect))return {type:'moveCrop',start:p,x:rect.x,y:rect.y};
      return {type:'crop',start:p};
    }
    function changeCrop(p){
      const a=drag.start,img=cropSize();
      if(drag.type==='moveCrop'){
        rect.x=clamp(drag.x+p.x-a.x,0,img.width-rect.w);rect.y=clamp(drag.y+p.y-a.y,0,img.height-rect.h);
      }else if(drag.edge){
        const r=drag.old,e=drag.edge,t=cropAspect(),W=img.width,H=img.height;
        const i=e.includes('w')?-1:e.includes('e')?1:0,j=e.includes('n')?-1:e.includes('s')?1:0;
        const x=r.x+r.w*(1-i)/2,y=r.y+r.h*(1-j)/2;
        const maxW=i<0?x:i?W-x:2*Math.min(x,W-x),maxH=j<0?y:j?H-y:2*Math.min(y,H-y);
        let w=clamp(r.w+i*(p.x-a.x),2,maxW),h=clamp(r.h+j*(p.y-a.y),2,maxH);
        if(t){
          w=Math.min(maxW,maxH*t,Math.max(2,2*t,!i?h*t:!j?w:(w+h*t)/2));h=w/t;
        }
        rect={x:x-w*(1-i)/2,y:y-h*(1-j)/2,w,h};
      }else{
        const ratio=cropAspect();
        let w=Math.abs(p.x-a.x),h=Math.abs(p.y-a.y);
        if(ratio){w=Math.min(w,h*ratio);h=w/ratio;}
        rect={x:p.x<a.x?a.x-w:a.x,y:p.y<a.y?a.y-h:a.y,w,h};
      }
      dimensions();schedule();
    }
    q('[data-ratio]').onchange=()=>{stopCompare();custom=0;centerCrop();dimensions();updateButtons();schedule();};
    q('[data-crop]').onclick=()=>{stopCompare();rect=null;panning=false;dimensions();updateButtons();schedule();status('在图上拖动选择裁剪范围。');};
    q('[data-cancel-crop]').onclick=()=>{choose('idle');status('已取消裁剪。');};
    q('[data-apply-crop]').onclick=()=>{
      if(!rect||rect.w<2||rect.h<2)return;
      stopCompare();
      const w=Math.round(rect.w),h=Math.round(rect.h),m=cropMatrix();
      m[4]-=Math.round(rect.x);m[5]-=Math.round(rect.y);
      choose('idle');transform(w,h,m,'已应用裁剪与旋转，可撤销。');
    };
    const text=q('[data-text]'),size=q('[data-size]'),opacity=q('[data-opacity]'),layers=q('[data-layers]');
    function textFields(){
      const s=state(),l=s.layers[selected],water=tool==='watermark';
      layers.replaceChildren();
      const option=(name,value)=>{const o=document.createElement('option');o.textContent=name;o.value=String(value);layers.append(o);};
      option(water?'新增水印':'新增文字',-1);
      for(let i=s.layers.length-1;i>=0;i--)if(!s.layers[i].piece)option((i+1)+' · '+s.layers[i].text.slice(0,28),i);
      layers.value=String(selected);
      text.value=l?.text||'';size.value=l?.size||clamp(Math.round(s.base.width*.055),12,120);
      q('[data-color]').value=l?.color||'#292230';q('[data-font]').value=l?.font||'sans-serif';
      q('[data-bold]').checked=!!l?.bold;opacity.value=l?.opacity??(water?45:100);
      q('[data-opacity-value]').textContent=opacity.value+'%';
      q('[data-add-text]').hidden=!!l||water;q('[data-add-watermark]').hidden=!!l||!water;
      q('[data-delete-text]').hidden=q('[data-update-text]').hidden=!l;
      q('[data-update-text]').classList.add('photo-primary');
    }
    function props(){
      return {text:text.value,size:clamp(Math.round(+size.value||1),1,8192),bold:q('[data-bold]').checked,
        color:q('[data-color]').value,font:q('[data-font]').value,opacity:+opacity.value};
    }
    function fitLayer(l,shrink=false){
      const {width:w,height:h}=state().base;
      let r=bounds(l);
      if(shrink&&(r.w>w||r.h>h)){
        const k=Math.min(w/r.w,h/r.h);l.size=Math.max(1,Math.floor(l.size*k));r=bounds(l);
        if(r.w>w||r.h>h){const f=Math.min(w/r.w,h/r.h);l.matrix=l.matrix.map(m=>m*f);r=bounds(l);}
      }
      l.x+=clamp(r.x,0,Math.max(0,w-r.w))-r.x;l.y+=clamp(r.y,0,Math.max(0,h-r.h))-r.y;
    }
    function addText(water){
      const s=state();if(!s||locked())return;
      const l={...props(),x:0,y:0,matrix:[1,0,0,1],water};
      if(!l.text.trim()){status('请输入文字内容。');return;}
      stopCompare();finishEdit();save();fitLayer(l,true);
      const r=bounds(l),{width:w,height:h}=s.base;
      l.x=water?w*.965-r.w:w*.08;l.y=water?h*.965-r.h:h*.08;fitLayer(l);
      s.layers.push(l);selected=s.layers.length-1;panning=false;textFields();commit('已添加，拖动可调整位置。');
    }
    q('[data-add-text]').onclick=()=>addText(false);q('[data-add-watermark]').onclick=()=>addText(true);
    layers.onchange=()=>{const i=+layers.value;choose(i<0?tool:state().layers[i].water?'watermark':'text',i);};
    q('[data-update-text]').onclick=()=>{finishEdit();selected=-1;textFields();schedule();status('已保存图层，点击文字可再次编辑。');};
    q('[data-delete-text]').onclick=()=>{
      if(selected<0||locked())return;
      finishEdit();stopCompare();save();state().layers.splice(selected,1);selected=-1;textFields();commit('图层已删除，可撤销。');
    };
    for(const key of ['text','size','color','font','bold','opacity']){
      const el=q('[data-'+key+']');
      el.oninput=()=>{
        q('[data-opacity-value]').textContent=opacity.value+'%';
        if(selected<0||locked()||!text.value.trim()||!(+size.value>0))return;
        beginEdit('text');const l=state().layers[selected];Object.assign(l,props());fitLayer(l,true);schedule(true);
      };
      el.onchange=el.onblur=()=>{if(selected>=0&&!locked()){finishEdit();textFields();}};
    }

    // One pointer owner per gesture, including touch. Capture loss must never apply an unwanted edit.
    function point(e){
      const b=cv.getBoundingClientRect(),c=currentPhoto();
      return {x:clamp((e.clientX-b.left)/b.width*c.width,0,c.width),y:clamp((e.clientY-b.top)/b.height*c.height,0,c.height)};
    }
    const mattes=new WeakMap();
    function composeCut(fg,bg){
      if(!bg)return fg;
      const out=canvas(fg.width,fg.height),x=out.getContext('2d');
      x.fillStyle=bg;x.fillRect(0,0,out.width,out.height);x.drawImage(fg,0,0);return out;
    }
    function tint(bg){
      if(locked()||!state()||pointJob)return;
      const info=mattes.get(state().base);
      if(!info||info.bg===bg)return;
      const out=composeCut(info.fg,bg);
      save();mattes.set(out,{...info,bg});state().base=out;
      if(!bg)q('[data-format]').value='png';
      commit(bg?'底色已更新，可撤销。':'已恢复透明背景。');
    }
    for(const b of qa('[data-bg]'))b.onclick=()=>tint(b.dataset.bg);
    q('[data-tint]').onchange=e=>tint(e.target.value);
    q('[data-ghost]').onchange=()=>schedule(true);
    let occlusion=false,occBox=null,occWorker=null;
    function resetOcc(){
      occlusion=false;occBox=null;occWorker?.terminate();occWorker=null;
      q('[data-occ-panel]').hidden=true;q('[data-occ]').setAttribute('aria-pressed','false');
    }
    q('[data-occ]').onclick=()=>{
      if(locked()||!state()||!mattes.has(state().base))return;
      if(occlusion){resetOcc();schedule(true);return;}
      occlusion=true;occBox=null;q('[data-occ-panel]').hidden=false;
      q('[data-occ]').setAttribute('aria-pressed','true');status('拖动框选需要补全的缺口，范围应包含少量可见商品。');schedule(true);
    };
    q('[data-occ-cancel]').onclick=()=>{resetOcc();schedule(true);};
    q('[data-occ-run]').onclick=()=>{
      if(locked()||!occBox||!state())return;
      const base=state().base,info=mattes.get(base);if(!info)return;
      const {width:w,height:h}=base,b=occBox;
      const scale=Math.min(1,1000/Math.max(w,h)),W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
      const input=canvas(W,H),ctx=input.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.drawImage(base,0,0,W,H);
      const raw=ctx.getImageData(0,0,W,H),fg=canvas(W,H),fx=fg.getContext('2d');fx.drawImage(base,0,0,W,H);
      const alpha=fx.getImageData(0,0,W,H).data,mask=new Uint8Array(W*H);
      const l=Math.max(0,Math.floor(b.x*W/w)),r=Math.min(W,Math.ceil((b.x+b.w)*W/w)),t=Math.max(0,Math.floor(b.y*H/h)),d=Math.min(H,Math.ceil((b.y+b.h)*H/h));
      let count=0;
      for(let y=t;y<d;y++){
        let left=W,right=-1;
        for(let x=l;x<r;x++)if(alpha[4*(y*W+x)+3]>=128){left=Math.min(left,x);right=x;}
        if(right<left){
          let above=null,below=null;
          for(let k=1;k<Math.min(320,H);k++){
            for(const [yy,side] of [[y-k,0],[y+k,1]]){
              if(yy<0||yy>=H||(side?below:above))continue;
              let a=W,z=-1;
              for(let x=l;x<r;x++)if(alpha[4*(yy*W+x)+3]>=128){a=Math.min(a,x);z=x;}
              if(z>=a){if(side)below=[a,z];else above=[a,z];}
            }
            if(above&&below)break;
          }
          if(!above||!below)continue;
          left=Math.max(l,Math.round((above[0]+below[0])/2));right=Math.min(r-1,Math.round((above[1]+below[1])/2));
        }
        for(let x=left;x<=right;x++){const i=y*W+x;if(alpha[4*i+3]<128){mask[i]=1;count++;}}
      }
      if(!count){status('选区没有透明缺口，请先使用透明底并框选缺口。');return;}
      // Extend a narrow, vertically aligned visible surface using its own pixels.
      // Reject ambiguous silhouettes and leave those to the model.
      function textureExtension(){
        const rows=[];
        for(let y=Math.max(0,t-80);y<Math.min(H,d+80);y++){
          let a=r,z=-1;
          for(let x=l;x<r;x++)if(alpha[4*(y*W+x)+3]>=220){a=Math.min(a,x);z=Math.max(z,x);}
          if(z>=a)rows.push([y,a,z]);
        }
        let best=null;
        for(let j=1;j<rows.length;j++){
          const top=rows[j-1],first=rows[j],gap=first[0]-top[0]-1;
          if(gap<5||top[0]<t-60||first[0]>d+60)continue;
          const lower=rows.slice(j,j+75).filter(v=>v[0]-first[0]<75);
          if(lower.length<8)continue;
          const bottom=lower[Math.floor(lower.length*.7)],width=bottom[2]-bottom[1]+1;
          const center=(bottom[1]+bottom[2])/2,tc=(top[1]+top[2])/2;
          if(width<8||gap>width*3.5||Math.abs(center-tc)>width*2)continue;
          if(!best||gap>best.gap)best={top,bottom,gap,width,center,tc,lower};
        }
        if(!best)return null;
        const {top,bottom,gap,width,center,tc,lower}=best,patch=canvas(W,H),pc=patch.getContext('2d'),out=pc.createImageData(W,H);
        let tile=null;
        const size=Math.min(16,Math.floor(width/3));
        for(let yy=bottom[0];yy+size<H&&!tile;yy++)for(let xx=Math.max(l,Math.round(center-size/2)-8);xx+size<Math.min(r,W)&&!tile;xx++){
          let valid=true;
          for(let dy=0;dy<size&&valid;dy++)for(let dx=0;dx<size;dx++)if(alpha[4*((yy+dy)*W+xx+dx)+3]<250){valid=false;break;}
          if(valid)tile=[xx,yy];
        }
        if(!tile||size<4)return null;
        const mirror=v=>{const n=((v%(2*size))+2*size)%(2*size);return n<size?n:2*size-1-n;};
        const start=Math.max(t,top[0]+1),end=Math.min(d,bottom[0]+1);
        for(let y=start;y<end;y++){
          const f=(y-top[0])/(bottom[0]-top[0]),cx=(tc+Math.max(-width/2,Math.min(width/2,center-tc)))*(1-f)+center*f;
          for(let x=Math.max(l,Math.ceil(cx-width/2));x<Math.min(r,cx+width/2);x++){
            const k=4*(y*W+x);if(alpha[k+3]>=128)continue;
            const sx=tile[0]+mirror(Math.round(x-cx)+size),sy=tile[1]+mirror(y-start);
            const j=4*(sy*W+sx);
            for(let c=0;c<3;c++)out.data[k+c]=alpha[j+c];
            out.data[k+3]=alpha[j+3];
          }
        }
        pc.putImageData(out,0,0);return patch;
      }
      const extended=textureExtension();
      if(extended){
        const out=canvas(w,h),ox=out.getContext('2d');ox.drawImage(info.fg,0,0);ox.drawImage(extended,0,0,w,h);
        save();mattes.set(out,{source:info.source,fg:out,bg:''});state().base=out;
        resetOcc();q('[data-format]').value='png';commit('已沿可见纹理延伸缺口，请检查边缘，可撤销。');return;
      }
      if(!q('[data-occ-ai]').checked){status('未找到可靠的纹理锚点，请调整框选范围。');return;}
      const bar=q('[data-erase-progress]'),cancel=q('[data-erase-cancel]'),old=cancel.onclick;
      setBusy(true);bar.hidden=false;bar.querySelector('progress').value=1;
      q('[data-erase-message]').textContent='加载 AI 补全模型…';
      function finish(msg){occWorker?.terminate();occWorker=null;bar.hidden=true;cancel.onclick=old;setBusy(false);status(msg);}
      cancel.onclick=()=>finish('已取消补全。');
      try{
        occWorker=new Worker(new URL('lama-worker.js?v=9',document.baseURI));
        occWorker.onerror=()=>finish('补全失败，原图已保留。');
        occWorker.onmessage=({data})=>{
          if(data.error){finish(data.error);return;}
          if(data.progress!=null){bar.querySelector('progress').value=data.progress;q('[data-erase-message]').textContent=data.method||'AI 补全中…';}
          if(!data.pixels)return;
          const result=new Uint8ClampedArray(data.pixels),patch=canvas(W,H),pc=patch.getContext('2d'),im=pc.createImageData(W,H);
          for(let i=0;i<mask.length;i++)if(mask[i]){for(let c=0;c<3;c++)im.data[4*i+c]=result[4*i+c];im.data[4*i+3]=255;}
          pc.putImageData(im,0,0);
          const out=canvas(w,h),ox=out.getContext('2d');ox.drawImage(info.fg,0,0);ox.drawImage(patch,0,0,w,h);
          save();mattes.set(out,{source:info.source,fg:out,bg:''});state().base=out;
          resetOcc();q('[data-format]').value='png';finish('已生成推测表面，可撤销。请核对商品结构。');commit('补全完成，请核对生成区域。');
        };
        occWorker.postMessage({width:W,height:H,pixels:raw.data.buffer,mask:mask.slice().buffer},[raw.data.buffer]);
      }catch{finish('无法启动补全模型。');}
    };

    function strokeCut(p){
      const {base}=state(),{source,fg,bg}=mattes.get(base),ctx=fg.getContext('2d');
      const a=drag.last,r=+q('[data-cut-size]').value*unit/2;
      ctx.save();ctx.beginPath();
      const n=Math.max(1,Math.ceil(Math.hypot(p.x-a.x,p.y-a.y)/r*2));
      for(let i=0;i<=n;i++){
        const x=a.x+(p.x-a.x)*i/n,y=a.y+(p.y-a.y)*i/n;
        ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2);
      }
      ctx.clip();ctx.clearRect(0,0,base.width,base.height);

      if(q('[data-cut-mode]').value==='restore')ctx.drawImage(source,0,0);
      ctx.restore();
      if(bg){
        const x=base.getContext('2d'),left=Math.floor(Math.min(p.x,a.x)-r-2),top=Math.floor(Math.min(p.y,a.y)-r-2);
        x.save();x.beginPath();x.rect(left,top,Math.ceil(Math.abs(p.x-a.x)+2*r+5),Math.ceil(Math.abs(p.y-a.y)+2*r+5));x.clip();
        x.fillStyle=bg;x.fillRect(0,0,base.width,base.height);x.drawImage(fg,0,0);x.restore();
      }
      drag.last=p;schedule(true);
    }
    function pointerDown(e){
      if(locked()||!state()||e.isPrimary===false||e.button>0)return;
      e.preventDefault();finishEdit();
      const p=point(e);
      if(zone){drag={type:'zone',start:p,end:p};schedule();}
      else if(panning){drag={type:'pan',x:panX-e.clientX,y:panY-e.clientY};}
      else if(compare){status('请先退出原图对比。');return;}
      else if(tool==='erase'){drag={type:'erase'};erase.start(p);}
      else if(tool==='cutout'){
        if(occlusion){drag={type:'occ',start:p,id:e.pointerId};occBox={x:p.x,y:p.y,w:0,h:0};return;}
        if(pointJob){
          const job=pointJob;
          requestPoint([...job.points,{x:p.x/job.base.width,y:p.y/job.base.height,label:(job.plus&&!e.altKey)||!job.points.length?1:0}]);return;
        }
        const base=state().base,info=mattes.get(base);
        if(!info)return;
        const fg=canvas(base.width,base.height);fg.getContext('2d').drawImage(info.fg,0,0);
        const copy=composeCut(fg,info.bg);
        mattes.set(copy,{...info,fg});drag={type:'trim',before:snapshot(state()),last:p};
        state().base=copy;strokeCut(p);
      }
      else if(tool==='blocks'){blockDown(p);}
      else if(tool==='crop')drag={...cropDrag(p),old:rect&&{...rect}};
      else{
        const currentLayer=state().layers[selected];
        if(currentLayer&&['text','watermark'].includes(tool)){
          const r=bounds(currentLayer),cx=r.x+r.w/2,cy=r.y+r.h/2;
          if(corners(r).some(c=>Math.hypot(p.x-c.x,p.y-c.y)<14*unit)){
            drag={type:'scale',cx,cy,radius:Math.max(1,Math.hypot(p.x-cx,p.y-cy)),before:snapshot(state()),matrix:currentLayer.matrix};
            drag.id=e.pointerId;cv.setPointerCapture(e.pointerId);return;
          }
        }
        const ls=state().layers,i=ls.findLastIndex(l=>inside(p,bounds(l)));
        if(i<0){if(selected>=0){selected=-1;textFields();schedule();}return;}
        const l=ls[i];choose(l.piece?'blocks':l.water?'watermark':'text',i);
        drag={type:'layer',start:p,x:l.x,y:l.y,before:snapshot(state())};
      }
      drag.id=e.pointerId;cv.setPointerCapture(e.pointerId);
    }
    function pointerMove(e){
      if(!state()||busy||e.isPrimary===false)return;
      if(!drag){
        if(zone)return;
        if(tool==='cutout')cv.style.cursor=pointJob?'crosshair':'default';
        if(tool==='blocks'&&!compare&&!panning){
          const p=point(e);cv.style.cursor=!manual&&(state().layers.some(l=>inside(p,bounds(l)))||analyze(state().base).boxes.some(b=>inside(p,b)))?'move':'crosshair';
        }
        if(tool==='crop'&&!compare&&!panning){
          const p=point(e),edge=edgeAt(p);
          cv.style.cursor=edge?edge+'-resize':rect&&inside(p,rect)?'move':'crosshair';
        }
        if(tool==='erase'&&!compare&&!panning&&e.pointerType!=='touch')erase.move(point(e));return;}
      if(e.pointerId!==drag.id)return;
      e.preventDefault();const p=point(e);
      if(drag.type==='candidate'){
        const b=drag.box;
        if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)<4*unit)return;
        if(b.w*b.h>6000000){status('请手动框选更小区域。');return;}
        if(b.type==='商品'){const start=drag.start;drag=null;startProductLayer(b,start);return;}
        const before=snapshot(state()),l=movable(b);
        Object.assign(drag,{type:'layer',lifted:true,x:l.x,y:l.y,before});
        blockFields();
      }
      if(drag.type==='zone'){drag.end=p;schedule();}
      else if(drag.type==='occ'){const a=drag.start;occBox={x:Math.min(a.x,p.x),y:Math.min(a.y,p.y),w:Math.abs(a.x-p.x),h:Math.abs(a.y-p.y)};schedule(true);}
      else if(drag.type==='trim')strokeCut(p);
      else if(drag.type==='erase')erase.move(p);
      else if(drag.type==='pan'){panX=drag.x+e.clientX;panY=drag.y+e.clientY;layout();}
      else if(drag.type==='box'){
        const a=drag.start,w=Math.abs(a.x-p.x),h=Math.abs(a.y-p.y);
        if(w>3*unit&&h>3*unit){
          const x=Math.floor(Math.min(a.x,p.x)),y=Math.floor(Math.min(a.y,p.y));
          pick={x,y,w:Math.ceil(Math.max(a.x,p.x))-x,h:Math.ceil(Math.max(a.y,p.y))-y,type:'自选区域'};schedule();
        }
      }else if(drag.type==='scale'){
        scalePiece(state().layers[selected],drag.matrix,Math.max(.05,Math.hypot(p.x-drag.cx,p.y-drag.cy)/drag.radius));
      }else if(drag.type==='layer'){
        const l=state().layers[selected];l.x=drag.x+p.x-drag.start.x;l.y=drag.y+p.y-drag.start.y;fitLayer(l);schedule(true);
      }else changeCrop(p);
    }
    function pointerUp(e){
      if(!drag||e.pointerId!==drag.id)return;
      const done=drag;
      if(done.type!=='erase')pointerMove(e);
      drag=null;
      if(done.type==='zone'){
        const a=done.start,b=done.end,w=Math.abs(a.x-b.x)/unit,h=Math.abs(a.y-b.y)/unit;
        const vw=(view.clientWidth||640)-(tool==='crop'&&!compare?56:0),vh=view.clientHeight||450;
        const scale=Math.max(w,h)<7?2:Math.min((vw-24)/Math.max(1,w),(vh-24)/Math.max(1,h));
        zone=false;viewZoom(zoom*Math.max(1,scale),{x:(a.x+b.x)/2,y:(a.y+b.y)/2},true);
        status('已定位到选区。移动画布可查看旁边，点击「适应」返回全图。');
      }
      if(done.type==='erase')erase.finish(point(e));
      if(done.type==='box'){manual=false;blockFields();}
      if(done.type==='scale'||done.type==='trim'){save(done.before);thumbnail(current());}
      if(done.type==='layer'){
        const l=state().layers[selected];
        if(done.lifted||l.x!==done.x||l.y!==done.y){save(done.before);thumbnail(current());}
      }
      updateButtons();
    }
    function cancelGesture(e){
      if(!drag||e&&drag.id!==e.pointerId)return;
      if(drag.type==='erase')erase.cancelStroke();
      if(drag.type==='trim'||drag.type==='layer'||drag.type==='scale')current().state=drag.before;
      if(drag.type==='crop'||drag.type==='moveCrop')rect=drag.old;
      if(drag.lifted)selectBlock(-1,drag.box);drag=null;dimensions();updateButtons();schedule(true);
    }
    cv.onpointerdown=pointerDown;cv.onpointermove=pointerMove;cv.onpointerup=pointerUp;
    cv.onpointercancel=cv.onlostpointercapture=cancelGesture;
    cv.onpointerleave=()=>{if(!drag&&tool==='erase')erase.cancelStroke();};
    function keydown(e){
      if(!state()||busy||e.defaultPrevented||e.target.closest?.('textarea,input,select,[contenteditable],dialog'))return;
      if(e.key==='Escape'){
        if(drag){cancelGesture();return;}
        if(compare||panning||zone){stopCompare();zone=panning=false;updateButtons();return;}
        if(erase?.pending()){erase.clear();updateButtons();return;}
        if(tool==='idle')focusEditor(false);else choose('idle');return;
      }
      if(drag)return;
      if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();historyStep(e.shiftKey||e.key.toLowerCase()==='y');return;}
      if(e.shiftKey&&e.key.toLowerCase()==='e'){e.preventDefault();choose('erase');return;}
      if(compare)return;
      if(tool==='blocks'&&e.target.tagName!=='BUTTON'){
        if(e.key==='Enter'&&(pick||selected>=0)){e.preventDefault();requestInlineEdit();return;}
        if(e.key==='Delete'&&selected>=0){e.preventDefault();q('[data-delete-block]').click();return;}
      }
      const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
      if(d){
        if(selected<0&&(tool!=='blocks'||!pick||pick.w*pick.h>6000000))return;
        if(selected<0&&pick?.type==='商品'){status('请拖动商品内部，先确认商品轮廓。');return;}
        e.preventDefault();save();
        if(selected<0){movable(pick);blockFields();}
        const l=state().layers[selected],step=e.shiftKey?10:1;l.x+=d[0]*step;l.y+=d[1]*step;fitLayer(l);updateButtons();thumbnail(current());schedule(true);}
    }
    function paste(e){
      if(e.defaultPrevented||e.target.closest?.('textarea,input,[contenteditable],dialog'))return;
      const files=[...(e.clipboardData?.files||[])].filter(f=>f.type.startsWith('image/'));
      if(files.length){e.preventDefault();addFiles(files);}
    }
    async function exportImages(all){
      if(locked()||!state()||pending())return;
      if(tool==='crop'){status('请先应用或取消裁剪，再导出。');return;}
      finishEdit();stopCompare();setBusy(true);
      try{
        const fmt=q('[data-format]').value,type='image/'+fmt,files=[],used=new Set(),targets=all?items:[current()];
        for(const it of targets){
          status('正在生成图片 '+(files.length+1)+' / '+targets.length);
          const s=it.state,c=canvas(s.base.width,s.base.height),x=c.getContext('2d');
          drawPhoto(x,s);
          if(fmt==='jpeg'){x.globalCompositeOperation='destination-over';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);}
          const blob=await blobOf(c,type,.92);
          c.width=c.height=1;
          if(disposed)return;
          const ext=blob.type==='image/jpeg'?'jpg':blob.type==='image/webp'?'webp':'png';
          const stem=it.name.replace(/\.[^.]+$/,'').replace(/[\\/]/g,'_')+'_edited';
          let name=stem+'.'+ext,n=2;
          while(used.has(name.toLowerCase()))name=stem+'_'+(n++)+'.'+ext;
          used.add(name.toLowerCase());files.push({name,blob});
        }
        const result=all?await zip(files):files[0].blob;
        if(disposed)return;
        download(result,all?'商品图片.zip':files[0].name);
        status(files.some(f=>f.blob.type!==type)?'浏览器不支持该格式，已按实际编码格式导出。':'已生成下载文件。');
      }catch(e){status('导出失败，'+e.message);}finally{setBusy(false);}
    }
    q('[data-export]').onclick=()=>exportImages(false);q('[data-zip]').onclick=()=>exportImages(true);
    document.addEventListener('keydown',keydown);document.addEventListener('paste',paste);
    // Joint bilateral upsampling: use original RGB edges to guide the low-resolution matte.
function refine(mask,rgba,w,h){
  const result=new Uint8ClampedArray(w*h);
  const radius=Math.max(2,Math.round(Math.max(w,h)/210));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,k=4*i,a=mask[i];
    if(a===0||a===255){result[i]=a;continue;}
    let sum=a,weights=1;
    for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
      if(!u&&!v)continue;
      const xx=x+radius*u,yy=y+radius*v;
      if(xx<0||yy<0||xx>=w||yy>=h)continue;
      const j=yy*w+xx,t=4*j;
      const dr=rgba[k]-rgba[t],dg=rgba[k+1]-rgba[t+1],db=rgba[k+2]-rgba[t+2];
      const weight=1/(1+(dr*dr+dg*dg+db*db)/900);
      sum+=mask[j]*weight;weights+=weight;
    }
    // Estimate foreground and background colours separately across the contour.
    let fg=0,bg=0;
    for(const scale of [1,2])for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const u=x+dx*radius*scale,v=y+dy*radius*scale;
      if(u<0||v<0||u>=w||v>=h)continue;
      const j=v*w+u,t=j*4;
      if(mask[j]>40&&mask[j]<215)continue;
      const d=Math.abs(rgba[k]-rgba[t])+Math.abs(rgba[k+1]-rgba[t+1])+Math.abs(rgba[k+2]-rgba[t+2]);
      const similarity=1/(1+d*d/1024)/scale;
      if(mask[j]>=215)fg+=similarity;else bg+=similarity;
    }
    const prior=(.7*sum/weights+.3*a)/255;
    const confidence=Math.min(.78,Math.abs(fg-bg)/(fg+bg+.5))*4*prior*(1-prior);
    const alpha=prior+confidence*(fg/(fg+bg+.001)-prior);
    result[i]=(alpha*255-22)*255/211;

  }
  return result;
}

    let pointJob=null,pointWorker=null,encoded=null,pointIdle,stopPoint,preparing=null;
    function startPointWorker(){
      clearTimeout(pointIdle);
      if(!pointWorker)pointWorker=new Worker(new URL('point-worker.js?v=19',document.baseURI));
      pointWorker.onerror=releasePoint;
      pointWorker.onmessage=({data})=>{
        if(data.error)releasePoint();
        else if(data.prepared){encoded=preparing;preparing=null;if(pointJob)status('已就绪，点选要保留的商品。');}
      };
      pointIdle=setTimeout(releasePoint,90000);
    }
    function pointPixels(base,w,h){
      const x=canvas(w,h).getContext('2d');x.fillStyle='white';x.fillRect(0,0,w,h);x.drawImage(base,0,0,w,h);
      return x.getImageData(0,0,w,h).data;
    }
    function preparePoint(base){
      if(encoded===base||preparing===base)return;
      if(preparing)releasePoint();
      try{
        startPointWorker();preparing=base;encoded=null;
        const k=1024/Math.max(base.width,base.height),w=Math.max(1,Math.round(base.width*k)),h=Math.max(1,Math.round(base.height*k));
        const rgba=pointPixels(base,w,h);
        pointWorker.postMessage({rgba,w,h},[rgba.buffer]);
        status('正在准备商品轮廓，可直接点击目标。');
      }catch{releasePoint();}
    }
    function releasePoint(){
      clearTimeout(pointIdle);pointWorker?.terminate();pointWorker=encoded=preparing=null;
    }
    function pointUI(){
      const p=pointJob;updateButtons();
      q('[data-target-panel]').hidden=!p;
      q('[data-target]').setAttribute('aria-pressed',String(!!p));
      q('[data-cut]').hidden=!!p;
      q('[data-cut-tools]').hidden=!!p||!mattes.has(state()?.base);
      if(p){
        q('[data-target-apply]').disabled=!p.alpha;
        q('[data-target-minus]').disabled=q('[data-target-back]').disabled=!p.points.length;
        q('[data-target-next]').disabled=!p.masks?.length;
        q('[data-target-next]').textContent=p.masks?'换选区 '+(p.index+1)+' / '+p.masks.length:'换选区';
        q('[data-target-minus]').setAttribute('aria-pressed',String(!p.plus));
        q('[data-target-plus]').setAttribute('aria-pressed',String(p.plus));
      }
      schedule();
    }
    // Grow exclusion strokes over continuous colour, stopping at texture and object boundaries.
    function separate(p,mask){
      const {W,H,points}=p;
      if(!points.some(t=>!t.label))return mask;
      const w=W*3,h=H*3,n=w*h,r=Math.max(w,h)*.19;
      const rgb=p.guide??=pointPixels(p.base,w,h);
      const seen=new Uint8Array(n),queue=new Int32Array(n),hits=new Uint8Array(W*H);
      const index=t=>Math.min(h-1,Math.floor(t.y*h))*w+Math.min(w-1,Math.floor(t.x*w));
      const keep=points.filter(t=>t.label);
      for(const t of points){
        if(t.label)continue;
        const start=index(t),cx=start%w,cy=Math.floor(start/w);
        const radius=Math.min(r,...keep.map(k=>Math.hypot((k.x-t.x)*w,(k.y-t.y)*h)*.76));
        let count=1;queue[0]=start;
        if(seen[start])continue;
        seen[start]=1;
        for(let a=0;a<count;a++){
          const i=queue[a],x=i%w,y=Math.floor(i/w);
          hits[Math.floor(y/3)*W+Math.floor(x/3)]++;
          for(const j of [i-w,i+w,x?i-1:-1,x<w-1?i+1:-1]){
            if(j<0||j>=n||seen[j]||(j%w-cx)**2+(Math.floor(j/w)-cy)**2>radius*radius)continue;
            let d=0,lo=255,hi=-255;
            for(let c=0;c<3;c++){
              const v=rgb[j*4+c],delta=v-rgb[start*4+c];
              d=Math.max(d,Math.abs(v-rgb[i*4+c]));
              lo=Math.min(lo,delta);hi=Math.max(hi,delta);
            }
            if(j>w&&j<n-w-1&&Math.abs(rgb[4*j-4]-rgb[4*j+4])+Math.abs(rgb[4*(j-w)]-rgb[4*(j+w)])>32)continue;
            if(d>13||hi-lo>39||hi>105||lo< -86)continue;
            seen[j]=1;queue[count++]=j;
          }
        }
      }
      const result=mask.map((v,i)=>v*Math.max(0,1-hits[i]/5));
      const marked=new Uint8Array(mask.length);
      for(const k of keep)marked[Math.min(H-1,Math.floor(k.y*H))*W+Math.min(W-1,Math.floor(k.x*W))]=1;
      seen.fill(0);
      // Only remove small fragments adjacent to an exclusion. Keep every positively marked part.
      for(let i=0;i<result.length;i++){
        if(seen[i]||result[i]<8)continue;
        let count=1,protectedPart=false,touched=false;
        seen[i]=1;queue[0]=i;
        for(let a=0;a<count;a++){
          const j=queue[a];
          if(marked[j])protectedPart=true;
          for(const k of [j-W,j+W,j%W?j-1:-1,j%W<W-1?j+1:-1]){
            if(hits[k])touched=true;
            if(result[k]>=8&&!seen[k]){seen[k]=1;queue[count++]=k;}
          }
        }
        if(touched&&!protectedPart&&count<result.length*.012)for(let a=0;a<count;a++)result[queue[a]]=0;
      }
      return result;
    }

    q('[data-separate]').onchange=()=>{if(pointJob?.masks)previewPoint();};
    function previewPoint(){
      const p=pointJob,{W,H}=p,mask=q('[data-separate]').checked?separate(p,p.masks[p.index]):p.masks[p.index];
      const alpha=canvas(W,H),x=alpha.getContext('2d'),img=x.createImageData(W,H);
      for(let i=0;i<mask.length;i++)img.data[i*4+3]=mask[i];
      if(p.layerRegion){
        const r=p.layerRegion,b=p.base;
        for(let y=0;y<H;y++)for(let x=0;x<W;x++){
          const u=(x+.5)/W*b.width,v=(y+.5)/H*b.height;
          if(u<r.x||u>=r.x+r.w||v<r.y||v>=r.y+r.h)img.data[(y*W+x)*4+3]=0;
        }
      }
      x.putImageData(img,0,0);p.alpha=alpha;pointUI();
    }
    function drawPoint(){
      const p=pointJob,{width:w,height:h}=p.base;
      front.save();
      if(p.alpha){
        front.fillStyle='rgba(22,14,39,.68)';front.fillRect(0,0,w,h);
        front.globalCompositeOperation='destination-out';front.drawImage(p.alpha,0,0,w,h);
        front.globalCompositeOperation='source-over';
      }
      front.lineWidth=2*unit;front.strokeStyle='white';
      for(const pt of p.points){
        const x=pt.x*w,y=pt.y*h;
        front.fillStyle=pt.label?'#008876':'#c42455';
        front.beginPath();front.arc(x,y,8*unit,0,Math.PI*2);front.fill();front.stroke();
        front.beginPath();front.moveTo(x-4*unit,y);front.lineTo(x+4*unit,y);
        if(pt.label){front.moveTo(x,y-4*unit);front.lineTo(x,y+4*unit);}front.stroke();
      }
      front.restore();
    }
    function resetPoints(){
      Object.assign(pointJob,{points:[],plus:true,masks:null,alpha:null});pointUI();
      status('点一下要保留的商品，避开重叠处。');
    }
    q('[data-target]').onclick=()=>{
      if(locked()||!state())return;
      stopCompare();zone=panning=false;
      if(pointJob){pointJob=null;pointUI();status('已退出点选。');return;}
      releaseCut();pointJob={base:state().base};resetPoints();preparePoint(pointJob.base);
    };
    q('[data-target-clear]').onclick=resetPoints;
    q('[data-target-plus]').onclick=()=>{pointJob.plus=true;pointUI();};
    q('[data-target-minus]').onclick=()=>{pointJob.plus=false;pointUI();};
    q('[data-target-next]').onclick=()=>{const p=pointJob;p.index=(p.index+1)%p.masks.length;previewPoint();};
    q('[data-target-back]').onclick=()=>requestPoint(pointJob.points.slice(0,-1));
    // Build a movable layer from the reviewed matte, keeping pixels outside it in place.
    function applyProductLayer(p){
      const s=state(),base=p.base,W=base.width,H=base.height,roi=p.layerRegion;
      const mx=canvas(W,H).getContext('2d',{willReadFrequently:true});
      mx.drawImage(p.alpha,0,0,W,H);
      const mask=mx.getImageData(0,0,W,H),m=mask.data;
      const x0=Math.max(0,Math.floor(roi.x)),y0=Math.max(0,Math.floor(roi.y));
      const x1=Math.min(W,Math.ceil(roi.x+roi.w)),y1=Math.min(H,Math.ceil(roi.y+roi.h));
      for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(x<x0||y<y0||x>=x1||y>=y1)m[(y*W+x)*4+3]=0;
      // Protect OCR text that the model only partially covers.
      const boxes=analyze(base).boxes;
      for(const t of boxes.filter(t=>t.type==='文字'||t.type==='标签')){
        const x=Math.max(0,Math.floor(t.x)),y=Math.max(0,Math.floor(t.y));
        const r=Math.min(W,Math.ceil(t.x+t.w)),b=Math.min(H,Math.ceil(t.y+t.h));
        let covered=0,total=0;
        for(let v=y;v<b;v++)for(let u=x;u<r;u++){total++;if(m[(v*W+u)*4+3]>128)covered++;}
        if(total&&covered/total<.75)for(let v=y;v<b;v++)for(let u=x;u<r;u++)m[(v*W+u)*4+3]=0;
      }
      let x=W,y=H,r=0,b=0,count=0;
      for(let v=y0;v<y1;v++)for(let u=x0;u<x1;u++)if(m[(v*W+u)*4+3]>24){
        x=Math.min(x,u);y=Math.min(y,v);r=Math.max(r,u+1);b=Math.max(b,v+1);count++;
      }
      if(!count||count>W*H*.85){status('轮廓范围异常，请调整选点后重试。');return false;}
      x=Math.max(0,x-2);y=Math.max(0,y-2);r=Math.min(W,r+2);b=Math.min(H,b+2);
      const w=r-x,h=b-y;
      if(w*h>6000000){status('选区过大，请缩小图片后重试。');return false;}
      mx.putImageData(mask,0,0);
      const matte=canvas(w,h),mc=matte.getContext('2d');mc.drawImage(mx.canvas,x,y,w,h,0,0,w,h);
      const piece=canvas(w,h),pc=piece.getContext('2d');pc.drawImage(base,x,y,w,h,0,0,w,h);
      pc.globalCompositeOperation='destination-in';pc.drawImage(matte,0,0);pc.globalCompositeOperation='source-over';
      const {copy}=liftRegion(base,{x,y,w,h,type:'商品'},false);
      const cc=copy.getContext('2d'),patch=canvas(w,h),px=patch.getContext('2d');
      px.drawImage(copy,x,y,w,h,0,0,w,h);px.globalCompositeOperation='destination-in';px.drawImage(matte,0,0);
      cc.clearRect(x,y,w,h);cc.drawImage(base,x,y,w,h,x,y,w,h);
      cc.globalCompositeOperation='destination-out';cc.drawImage(matte,x,y);
      cc.globalCompositeOperation='source-over';cc.drawImage(patch,x,y);
      save();s.base=copy;s.layers.push({piece,x,y,matrix:[1,0,0,1],text:'商品',sourceText:'',opacity:100,size:Math.max(1,h*.85),font:'sans-serif',color:'#20202b',bold:false});
      return true;
    }
    function startProductLayer(region,p){
      if(locked()||!state())return;
      const base=state().base;
      choose('cutout');q('[data-target]').click();
      if(!pointJob)return;
      pointJob.layerRegion={x:region.x,y:region.y,w:region.w,h:region.h};
      requestPoint([{x:clamp(p.x/base.width,0,.9999),y:clamp(p.y/base.height,0,.9999),label:1}]);
    }
    q('[data-target-apply]').onclick=()=>{
      const p=pointJob;if(!p?.alpha||p.base!==state().base||locked())return;
      stopCompare();
      if(p.layerRegion){
        if(!applyProductLayer(p))return;
        pointJob=null;pointUI();choose('blocks',state().layers.length-1);
        commit('商品轮廓已拆分为图层，拖动即可移动。');return;
      }
      const out=makeCut(p.base,p.alpha,q('[data-white]').checked);
      save();state().base=out;pointJob=null;pointUI();q('[data-format]').value='png';
      commit('已提取选中商品，可用修边笔调整。');
    };
    function requestPoint(points){
      if(!points.length){resetPoints();return;}
      if(points.length>24){status('最多 24 个点，请撤回或重新选择。');return;}
      stopCompare();const p=pointJob,base=p.base,k=1024/Math.max(base.width,base.height);
      const w=Math.max(1,Math.round(base.width*k)),h=Math.max(1,Math.round(base.height*k));
      const bar=q('[data-erase-progress]'),cancel=q('[data-erase-cancel]'),prev=cancel.onclick;
      clearTimeout(pointIdle);setBusy(true);bar.hidden=false;
      const progress=bar.querySelector('progress');progress.value=5;
      q('[data-erase-message]').textContent=!pointWorker?'加载点选模型…':encoded===base?'更新选区…':'分析图片…';
      const timer=setTimeout(()=>finish('点选超时，已保留原图。',true),180000);
      function finish(msg,abort=false){
        clearTimeout(timer);stopPoint=null;bar.hidden=true;cancel.onclick=prev;setBusy(false);
        if(abort)releasePoint();
        else{pointWorker.onmessage=pointWorker.onerror=null;pointIdle=setTimeout(releasePoint,90000);}
        status(msg);pointUI();
      }
      cancel.onclick=stopPoint=()=>finish('已取消，未修改图片。',true);
      try{
        startPointWorker();clearTimeout(pointIdle);
        pointWorker.onerror=()=>finish('模型启动失败，请重试或使用一键抠图。',true);
        pointWorker.onmessage=({data})=>{
          if(data.prepared){encoded=base;preparing=null;return;}
          if(data.progress){progress.value=data.progress;q('[data-erase-message]').textContent=data.progress<88?'分析商品轮廓…':'生成选区…';return;}
          if(data.error){finish('点选模型不可用，请检查网络或使用一键抠图。',true);return;}
          encoded=base;preparing=null;
          if(!data.masks){finish('未找到商品，请点在商品内部。');return;}
          Object.assign(p,{points,index:0,masks:data.masks,W:data.W,H:data.H});previewPoint();
          finish(data.uncertain?'部分点不匹配，请换选区或重新选点。':'亮区为保留范围，可补选、排除或应用。');
        };
        let rgba;
        if(encoded!==base&&preparing!==base)rgba=pointPixels(base,w,h);
        pointWorker.postMessage({points,w,h,rgba},rgba?[rgba.buffer]:[]);
      }catch{finish('无法启动点选，原图已保留。',true);}
    }
    function makeCut(base,sample,white){
            const {width:w,height:h}=base,out=canvas(w,h),x=out.getContext('2d');
            const fine=w*h<=6000000&&q('[data-fine]').checked;
            x.imageSmoothingQuality='high';x.drawImage(sample,0,0,w,h);
            if(fine){
              const matte=x.getImageData(0,0,w,h),alpha=new Uint8ClampedArray(w*h);
              for(let i=0;i<alpha.length;i++)alpha[i]=matte.data[i*4+3];
              const fixed=refine(alpha,base.getContext('2d').getImageData(0,0,w,h).data,w,h);
              for(let i=0;i<alpha.length;i++)matte.data[i*4+3]=fixed[i];
              x.putImageData(matte,0,0);
            }
            x.globalCompositeOperation='source-in';x.drawImage(base,0,0);
            x.globalCompositeOperation='source-over';
            // Reduce colour spill only on translucent edges with nearby opaque foreground.
            if(fine){
              const pixels=x.getImageData(0,0,w,h),d=pixels.data;
              for(let i=0;i<w*h;i++){
                const k=i*4,a=d[k+3];if(!a||a>240)continue;
                let best=180,src=-1;
                for(const r of [1,2,4])for(const j of [i-w*r,i+w*r,i%w>=r?i-r:-1,i%w+r<w?i+r:-1]){
                  const t=j*4;if(d[t+3]!==255)continue;
                  const delta=Math.abs(d[t]-d[k])+Math.abs(d[t+1]-d[k+1])+Math.abs(d[t+2]-d[k+2])+r*5;
                  if(delta<best){best=delta;src=t;}
                }
                if(src>=0)for(let c=0;c<3;c++)d[k+c]+=(d[src+c]-d[k+c])*.65*(1-a/255);
              }
              x.putImageData(pixels,0,0);
            }
            const bg=white?'#ffffff':'',result=composeCut(out,bg);
            mattes.set(result,{source:base,fg:out,bg});return result;
    }
    let cancelCut=null,cachedCut,cutIdle;
    function releaseCut(){clearTimeout(cutIdle);cachedCut?.terminate();cachedCut=null;}
    // Preserve typography and product artwork in light-background catalogue images.
    function graphicBackground(base,force=false){
      const w=base.width,h=base.height,n=w*h;
      if(n>16000000||n<100)return null;
      const out=canvas(w,h),ctx=out.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(base,0,0);
      const im=ctx.getImageData(0,0,w,h),p=im.data;
      const near=i=>{const k=i*4,r=p[k],g=p[k+1],b=p[k+2];return p[k+3]===255&&Math.min(r,g,b)>=248&&Math.max(r,g,b)-Math.min(r,g,b)<=5;};
      let edge=0,white=0,contrast=0;
      function check(i){edge++;if(near(i))white++;}
      for(let x=0;x<w;x++){check(x);check((h-1)*w+x);}
      for(let y=1;y<h-1;y++){check(y*w);check(y*w+w-1);}
      for(let y=1;y<h;y+=Math.max(1,Math.floor(h/100)))for(let x=1;x<w;x+=Math.max(1,Math.floor(w/100))){
        const k=4*(y*w+x),j=k-4;
        if(Math.abs(p[k]-p[j])+Math.abs(p[k+1]-p[j+1])+Math.abs(p[k+2]-p[j+2])>90)contrast++;
      }
      if(!force&&(white/edge<.72||contrast<35))return null;
      const seen=new Uint8Array(n),queue=new Int32Array(n);let head=0,tail=0;
      function add(i){if(i>=0&&i<n&&!seen[i]&&near(i)){seen[i]=1;queue[tail++]=i;}}
      for(let x=0;x<w;x++){add(x);add((h-1)*w+x);}
      for(let y=1;y<h-1;y++){add(y*w);add(y*w+w-1);}
      while(head<tail){const i=queue[head++],x=i%w;if(x)add(i-1);if(x<w-1)add(i+1);add(i-w);add(i+w);}
      if(tail<n*.03)return null;
      for(let j=0;j<tail;j++)p[4*queue[j]+3]=0;
      ctx.putImageData(im,0,0);return out;
    }
    function applyGraphic(base,white,force){
      const fg=graphicBackground(base,force);if(!fg)return false;
      const bg=white?'#ffffff':'',out=composeCut(fg,bg);
      save();mattes.set(out,{source:base,fg,bg});state().base=out;
      q('[data-format]').value='png';commit('已保留文字和商品细节，清除连通的浅色背景。请检查边缘。');return true;
    }
    q('[data-cut]').onclick=()=>{
      if(locked()||!state())return;
      releasePoint();const base=state().base,white=q('[data-white]').checked,kind=q('[data-cut-kind]').value;
      if(kind!=='photo'){
        try{if(applyGraphic(base,white,kind==='graphic'))return;}catch{status('海报处理失败，原图已保留。');return;}
        if(kind==='graphic'){status('未检测到连通的浅色背景，请调整模式。');return;}
      }
      const sample=canvas(320,320),ctx=sample.getContext('2d');
      ctx.fillStyle='#fff';ctx.fillRect(0,0,320,320);ctx.drawImage(base,0,0,320,320);
      const pixels=ctx.getImageData(0,0,320,320);
      const bar=q('[data-erase-progress]'),cancel=q('[data-erase-cancel]'),previous=cancel.onclick;
      let worker,timer;
      function finish(msg){
        clearTimeout(timer);
        if(msg)releaseCut();
        else {worker.onmessage=worker.onerror=null;cutIdle=setTimeout(releaseCut,120000);}
        cancelCut=null;
        cancel.onclick=previous;bar.hidden=true;setBusy(false);status(msg);
      }
      const fail=()=>finish('抠图未完成，原图已保留。请检查网络后重试。');
      cancel.onclick=cancelCut=()=>finish('已取消抠图');
      setBusy(true);bar.hidden=false;bar.querySelector('progress').value=8;
      q('[data-erase-message]').textContent='加载抠图模型…';
      try{
        clearTimeout(cutIdle);
        worker=cachedCut??=new Worker(new URL('cutout-worker.js?v=14',document.baseURI));
        timer=setTimeout(fail,90000);
        worker.onerror=fail;
        worker.onmessage=({data})=>{
          if(data.progress){
            bar.querySelector('progress').value=data.progress;
            q('[data-erase-message]').textContent='正在提取主体…';return;
          }
          if(!data.mask||disposed||state()?.base!==base)return fail();
          try{
            for(let i=0;i<data.mask.length;i++)pixels.data[4*i+3]=data.mask[i];
            ctx.putImageData(pixels,0,0);
            const out=makeCut(base,sample,white);save();state().base=out;q('[data-format]').value='png';
            finish('');commit((white?'白底':'透明底')+'已生成，可撤销或导出 PNG。');
          }catch{fail();}
        };
        worker.postMessage(pixels.data);
      }catch{fail();}
    };
    function dispose(){
      if(disposed)return;stopPoint?.();releasePoint();cancelCut?.();releaseCut();host.classList.remove("photo-focus");disposed=true;clearTimeout(ocrTimer);ocr?.terminate();observer.disconnect();erase?.dispose();
      document.removeEventListener('keydown',keydown);document.removeEventListener('paste',paste);
      window.removeEventListener('hashchange',dispose);cancelAnimationFrame(frame);
    }
    if(!navigator.connection?.saveData&&!matchMedia('(pointer: coarse)').matches){try{startPointWorker();}catch{releasePoint();}}
    window.addEventListener('hashchange',dispose);updateButtons();
    if(window.MaterialHandoff)MaterialHandoff.take().then(file=>{if(file&&!disposed)addFiles([file]);}).catch(()=>{});
    return dispose;
  }
  window.PhotoEditor={mount};
})();
