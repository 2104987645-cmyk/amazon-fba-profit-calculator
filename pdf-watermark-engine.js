(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PdfWatermarkEngine=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const fail=m=>{throw Error(m);};
  const white=c=>c===undefined||/[\x00\x09\x0a\x0c\x0d\x20]/.test(c);
  const delim=c=>white(c)||'()<>[]{}/%'.includes(c||' ');
  const hexByte=n=>n.toString(16).padStart(2,'0');
  function binary(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return s;}
  function tokenize(s){
    let i=0;const tokens=[];
    function skip(){while(i<s.length){if(white(s[i]))i++;else if(s[i]==='%'){while(i<s.length&&!/[\r\n]/.test(s[i]))i++;}else break;}}
    function token(depth=0){
      if(depth>30)fail('PDF 内容结构过深');skip();const start=i,c=s[i++];if(c===undefined)return null;
      if(c==='('){const bytes=[];let nesting=1;
        while(i<s.length&&nesting){let ch=s[i++];
          if(ch==='\\'){ch=s[i++];if(ch==='\r'||ch==='\n'){if(ch==='\r'&&s[i]==='\n')i++;continue;}
            if(/[0-7]/.test(ch||'')){let oct=ch;while(oct.length<3&&/[0-7]/.test(s[i]||''))oct+=s[i++];bytes.push(parseInt(oct,8)&255);continue;}
            const escapes={n:10,r:13,t:9,b:8,f:12};bytes.push(escapes[ch]??(ch||'').charCodeAt(0));continue;
          }
          if(ch==='('){nesting++;bytes.push(40);}else if(ch===')'){if(--nesting)bytes.push(41);}else bytes.push(ch.charCodeAt(0));
        }
        if(nesting)fail('PDF 字符串未闭合');return {kind:'str',bytes,start,end:i};
      }
      if(c==='<'&&s[i]!=='<'){let h='';while(i<s.length&&s[i]!=='>'){if(!white(s[i]))h+=s[i];i++;}if(s[i++]!=='>'||!/^[0-9a-f]*$/i.test(h))fail('PDF 十六进制字符串无效');if(h.length%2)h+='0';return {kind:'str',bytes:(h.match(/../g)||[]).map(x=>parseInt(x,16)),start,end:i};}
      if(c==='['||(c==='<'&&s[i]==='<')){
        const dict=c==='<';if(dict)i++;const values=[];
        while(true){skip();if(i>=s.length)fail('PDF 数组未闭合');if((!dict&&s[i]===']')||(dict&&s.slice(i,i+2)==='>>')){i+=dict?2:1;break;}values.push(token(depth+1));}
        return {kind:dict?'dict':'array',values,start,end:i};
      }
      if(c==='/'){let name='';while(i<s.length&&!delim(s[i]))name+=s[i++];name=name.replace(/#([0-9a-f]{2})/gi,(_,h)=>String.fromCharCode(parseInt(h,16)));return {kind:'name',value:name,start,end:i};}
      if(']>){}'.includes(c))fail('PDF 内容语法不受支持');
      let value=c;while(i<s.length&&!delim(s[i]))value+=s[i++];
      return {kind:/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(value)?'num':'word',value,start,end:i};
    }
    while(true){skip();if(i>=s.length)break;tokens.push(token());}return tokens;
  }
  const hint=/watermark|confidential|draft|sample|internal use|仅供|水印|机密|保密|草稿|样本|内部资料|内部使用/i;
  function readable(bytes){
    if(bytes[0]===254&&bytes[1]===255){let s='';for(let i=2;i+1<bytes.length;i+=2)s+=String.fromCharCode(bytes[i]*256+bytes[i+1]);return s;}
    if(bytes.every(b=>b>=32&&b<=126))return binary(Uint8Array.from(bytes));
    return '';
  }
  function inspect(lib,doc){
    const N=lib.PDFName.of,c=doc.context,pages=doc.getPages(),groups=new Map(),warnings=[];
    function add(key,kind,title,page,action,explicit=false){
      if(!groups.has(key))groups.set(key,{kind,title,explicit,actions:[],pages:new Set()});
      const g=groups.get(key);g.actions.push({page,...action});g.pages.add(page);
    }
    function named(dict){
      try{const value=dict?.get(N('Name'));return value?.decodeText?.()||'';}catch(_){return '';}
    }
    function marker(args,source,resources){
      const tag=args[0],property=args[1];
      if(tag?.kind==='name'&&tag.value.toLowerCase()==='watermark')return 'Watermark 标记';
      if(!property)return '';
      const raw=source.slice(property.start,property.end);
      if(/\/Watermark\b/i.test(raw))return 'Watermark 标记';
      if(tag?.value==='OC'&&property.kind==='name'){
        try{const props=resources?.lookup(N('Properties')),obj=props?.lookup(N(property.value)),name=named(obj);
          if(hint.test(property.value+' '+name))return name||property.value;
        }catch(_){}
      }
      return '';
    }
    pages.forEach((page,pi)=>{
      const node=page.node,resources=node.Resources();
      const annots=c.lookup(node.get(N('Annots')));
      if(annots instanceof lib.PDFArray)for(let i=0;i<annots.size();i++){
        try{
          const a=c.lookup(annots.get(i));if(!(a instanceof lib.PDFDict))continue;
          const subtype=a.get(N('Subtype'))?.toString(),contents=a.get(N('Contents'))?.decodeText?.()||'',name=a.get(N('NM'))?.decodeText?.()||'';
          if(subtype==='/Watermark')add('annotation:watermark','批注','Watermark 水印批注',pi,{kind:'annotation',index:i},true);
          else if(subtype==='/Stamp'&&hint.test(contents+' '+name))add('annotation:stamp:'+contents+name,'批注',contents||name||'疑似水印图章',pi,{kind:'annotation',index:i});
        }catch(_){}
      }
      const raw=node.get(N('Contents')),resolved=c.lookup(raw);
      if(!resolved)return;
      const refs=resolved instanceof lib.PDFArray?resolved.asArray():[raw];
      refs.forEach((ref,si)=>{
        try{
          const stream=c.lookup(ref);if(!(stream instanceof lib.PDFRawStream))return;
          const source=binary(lib.decodePDFRawStream(stream).decode()),tokens=tokenize(source);
          if(tokens.some(t=>t.kind==='word'&&t.value==='BI'))throw Error('内嵌图像');
          let args=[],font='',renderMode=0,block=null;const marks=[],graphics=[];
          for(const t of tokens){
            if(t.kind!=='word'||['true','false','null'].includes(t.value)){args.push(t);continue;}
            const op=t.value;
            if(op==='q')graphics.push({font,renderMode});
            if(op==='Q'){const saved=graphics.pop();if(saved){font=saved.font;renderMode=saved.renderMode;}}
            if(op==='Tf')font=args[args.length-2]?.value||'';
            if(op==='Tr')renderMode=Number(args[args.length-1]?.value)||0;
            if(op==='BMC'||op==='BDC')marks.push(marker(args,source,resources)||'');
            if(op==='EMC')marks.pop();
            const marked=marks.find(Boolean)||'';
            if(op==='BT')block={shows:[],unsafe:false};
            if(block&&['Tj','TJ',"'",'"'].includes(op)){
              const arg=args[args.length-1];
              if(!arg||!['Tj','TJ'].includes(op)||renderMode!==0)block.unsafe=true;
              else {
                const parts=arg.kind==='str'?[arg]:arg.kind==='array'?arg.values.filter(x=>x.kind==='str'):[];
                if(!parts.length)block.unsafe=true;
                const bytes=parts.flatMap(x=>x.bytes),text=readable(bytes);
                block.shows.push({start:arg.start,end:t.end,text,raw:bytes.map(hexByte).join(''),font,marked});
              }
            }
            if(op==='ET'&&block){
              if(!block.unsafe&&block.shows.length===1){
                const sh=block.shows[0];
                if(sh.raw)add('text:'+(sh.text?'read:'+sh.text:'encoded:'+sh.font+':'+sh.raw)+':'+sh.marked,'文字',sh.text||'编码文字 · '+(pi+1)+' 页',pi,
                  {kind:'stream',stream:si,start:sh.start,end:sh.end,replacement:'<> Tj'},!!sh.marked);
              }
              block=null;
            }
            if(op==='Do'){
              const arg=args[args.length-1];
              if(arg?.kind==='name'){
                const xobjects=resources?.lookup(N('XObject')),objRef=xobjects?.get(N(arg.value));
                if(objRef){let type='图像 / 表单';try{const obj=c.lookup(objRef);if(obj?.dict?.get(N('Subtype'))?.toString()==='/Image')type='图片';else if(obj?.dict?.get(N('Subtype'))?.toString()==='/Form')type='表单对象';}catch(_){}
                  add('object:'+objRef.toString()+':'+marked,type,(marked?marked+' · ':'')+type+' '+arg.value,pi,
                    {kind:'stream',stream:si,start:arg.start,end:t.end,replacement:' '},!!marked);
                }
              }
            }
            args=[];
          }
        }catch(_){warnings.push('第 '+(pi+1)+' 页有内容流无法安全分析，已跳过该流。');}
      });
    });
    const candidates=[];
    for(const g of groups.values()){
      const repeated=g.pages.size>=Math.max(2,Math.ceil(pages.length*.6));
      const keyword=hint.test(g.title);
      if(!g.explicit&&!repeated&&!keyword)continue;
      candidates.push({...g,id:'wm-'+candidates.length,pages:[...g.pages].sort((a,b)=>a-b),reason:g.explicit?'明确水印标记':keyword?'名称或文字含水印关键词':'跨页重复，需人工确认'});
    }
    return {candidates,warnings,pageCount:pages.length};
  }
  function apply(lib,doc,candidates,selected){
    const ids=new Set(selected),byPage=new Map();
    for(const g of candidates)if(ids.has(g.id))for(const a of g.actions){
      if(!byPage.has(a.page))byPage.set(a.page,[]);byPage.get(a.page).push(a);
    }
    const N=lib.PDFName.of,c=doc.context,pages=doc.getPages();
    for(const [pi,actions] of byPage){
      const node=pages[pi].node,ann=actions.filter(a=>a.kind==='annotation').sort((a,b)=>b.index-a.index);
      if(ann.length){const original=c.lookup(node.get(N('Annots')));if(original instanceof lib.PDFArray){
        const copy=c.obj(original.asArray());for(const a of ann)copy.remove(a.index);node.set(N('Annots'),copy);
      }}
      const changes=actions.filter(a=>a.kind==='stream');if(!changes.length)continue;
      const raw=node.get(N('Contents')),resolved=c.lookup(raw),refs=resolved instanceof lib.PDFArray?resolved.asArray():[raw],next=refs.slice();
      for(const si of new Set(changes.map(a=>a.stream))){
        const stream=c.lookup(refs[si]);if(!(stream instanceof lib.PDFRawStream))fail('内容流不可编辑');
        let source=binary(lib.decodePDFRawStream(stream).decode()),last=source.length;
        for(const a of changes.filter(x=>x.stream===si).sort((a,b)=>b.start-a.start)){
          if(a.start<0||a.end>last||a.start>=a.end)fail('水印范围冲突，请减少选择');
          source=source.slice(0,a.start)+a.replacement+source.slice(a.end);last=a.start;
        }
        next[si]=c.register(c.flateStream(Uint8Array.from(source,ch=>ch.charCodeAt(0)&255)));
      }
      node.set(N('Contents'),next.length===1?next[0]:c.obj(next));
    }
    return doc;
  }
  return {inspect,apply};
});
