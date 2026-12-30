(function(){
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
  function unicode(hex){let out='';for(let i=0;i+3<hex.length;i+=4)out+=String.fromCharCode(parseInt(hex.slice(i,i+4),16));return out;}
  function fontCodec(lib,context,resources,name){
    if(!name||!resources)return null;
    try{
      const N=lib.PDFName.of,fonts=resources.lookup(N('Font')),font=fonts?.lookup(N(name));if(!(font instanceof lib.PDFDict))return null;
      const subtype=font.get(N('Subtype'))?.toString(),encoding=font.get(N('Encoding'))?.toString(),width=subtype==='/Type0'?2:1;
      // ToUnicode describes extraction, not necessarily the glyph encoding.
      // Only rewrite standard, non-embedded fonts whose encoding is known.
      const base=font.get(N('BaseFont'))?.toString()||'';
      if(subtype!=='/Type1'||!/^\/(?:Helvetica(?:-Bold|-Oblique|-BoldOblique)?|Times-(?:Roman|Bold|Italic|BoldItalic)|Courier(?:-Bold|-Oblique|-BoldOblique)?)$/.test(base)||
        ![undefined,'/WinAnsiEncoding','/StandardEncoding'].includes(encoding)||font.has(N('ToUnicode'))||font.has(N('FontDescriptor')))return null;
      if(width===2&&encoding!=='/Identity-H')return null;
      const map=new Map(),toUnicode=font.lookupMaybe(N('ToUnicode'),lib.PDFRawStream);
      function put(code,uni){if(code.length===width*2&&uni.length&&map.size<65536)map.set(code.toUpperCase(),uni);}
      if(toUnicode){
        const cmap=binary(lib.decodePDFRawStream(toUnicode).decode());
        for(const section of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g))for(const m of section[1].matchAll(/<([0-9a-f\s]+)>\s*<([0-9a-f\s]+)>/gi))put(m[1].replace(/\s/g,''),unicode(m[2].replace(/\s/g,'')));
        for(const section of cmap.matchAll(/beginbfrange([\s\S]*?)endbfrange/g))for(const m of section[1].matchAll(/<([0-9a-f]+)>\s*<([0-9a-f]+)>\s*(<([0-9a-f]+)>|\[([^\]]*)\])/gi)){
          const first=parseInt(m[1],16),last=parseInt(m[2],16);if(last-first>65535)continue;
          const list=m[5]?[...m[5].matchAll(/<([0-9a-f]+)>/gi)].map(x=>x[1]):null;
          for(let n=first;n<=last;n++){const dest=list?list[n-first]:(BigInt('0x'+m[4])+BigInt(n-first)).toString(16).padStart(m[4].length,'0');if(dest)put(n.toString(16).padStart(m[1].length,'0'),unicode(dest));}
        }
      } else if(width===1&&['/Type1','/TrueType'].includes(subtype)&&(!encoding||['/WinAnsiEncoding','/StandardEncoding'].includes(encoding))&&/^\/(?:[A-Z]{6}\+)?(?:Helvetica|Times|Courier)(?:[-A-Za-z]*)$/.test(font.get(N('BaseFont'))?.toString()||'')){
        for(let n=32;n<=126;n++)put(hexByte(n),String.fromCharCode(n));
      }
      if(!map.size)return null;
      const reverse=new Map(),ambiguous=new Set();for(const [code,ch] of map){if(Array.from(ch).length!==1)continue;if(reverse.has(ch)&&reverse.get(ch)!==code)ambiguous.add(ch);else reverse.set(ch,code);}
      for(const ch of ambiguous)reverse.delete(ch);
      return {decode(bytes){let result='';if(bytes.length%width)return null;for(let i=0;i<bytes.length;i+=width){const code=bytes.slice(i,i+width).map(hexByte).join('').toUpperCase();if(!map.has(code))return null;result+=map.get(code);}return result;},
        encode(str){let result='';for(const ch of str){const code=reverse.get(ch);if(!code)return null;result+=code;}return result;}};
    }catch(_){return null;}
  }
  function candidates(lib,doc,page){
    const N=lib.PDFName.of,context=doc.context,raw=page.node.get(N('Contents')),resolved=context.lookup(raw);
    if(!resolved)return {refs:[],streams:[],items:[]};
    const refs=resolved instanceof lib.PDFArray?resolved.asArray():[raw],streams=[],items=[],codecs=new Map(),resources=page.node.Resources();
    const codec=name=>{if(!codecs.has(name))codecs.set(name,fontCodec(lib,context,resources,name));return codecs.get(name);};
    for(let index=0;index<refs.length;index++){
      const stream=context.lookup(refs[index]);if(!(stream instanceof lib.PDFRawStream))fail('页面内容流不受支持');
      const source=binary(lib.decodePDFRawStream(stream).decode()),tokens=tokenize(source);streams.push(source);
      let operands=[],font=null,renderMode=0,block=null;const stack=[];
      for(const t of tokens){
        if(t.kind!=='word'||['true','false','null'].includes(t.value)){operands.push(t);continue;}
        const op=t.value;if(op==='BI')fail('包含内嵌图像的内容流暂不支持直接改原文');
        if(op==='q')stack.push({font,renderMode});
        if(op==='Q'){const saved=stack.pop();if(saved){font=saved.font;renderMode=saved.renderMode;}}
        if(op==='Tf'&&operands.length>=2&&operands[operands.length-2].kind==='name')font=operands[operands.length-2].value;
        if(op==='Tr'&&operands.length)renderMode=Number(operands[operands.length-1].value);
        if(op==='BT'){if(block)fail('PDF 文字块结构不受支持');block={shows:[]};}
        if(block&&['Tj','TJ',"'",'"'].includes(op)){
          const arg=operands[operands.length-1],parts=op==='Tj'&&arg?.kind==='str'?[arg]:op==='TJ'&&arg?.kind==='array'?arg.values.filter(v=>v.kind==='str'):null;
          const coding=codec(font);let text=null;
          if(parts&&coding&&renderMode===0){const decoded=parts.map(p=>coding.decode(p.bytes));if(decoded.every(s=>s!==null))text=decoded.join('');}
          block.shows.push({text,coding,start:arg?.start,end:t.end});
        }
        if(op==='ET'&&block){if(block.shows.length===1&&block.shows[0].text!==null)items.push({...block.shows[0],index});block=null;}
        operands=[];
      }
      if(block)fail('文字块跨内容流，暂不支持直接编辑');
    }
    return {refs,streams,items};
  }
  function plan(lib,doc,page,edits){
    const data=candidates(lib,doc,page),used=new Set(),changes=new Map();
    for(const edit of edits){
      const matches=data.items.filter(x=>x.text===edit.original);
      if(matches.length!==1)fail('无法唯一定位原文字块。文字可能被拆分、重复或位于图形对象内。');
      const item=matches[0],key=item.index+':'+item.start;if(used.has(key))fail('同一文字块被重复修改');used.add(key);
      const encoded=item.coding.encode(edit.text||'');if(encoded===null)fail('原字体缺少替换所需的字符，请改用 OCR 重建模式。');
      if(!changes.has(item.index))changes.set(item.index,[]);changes.get(item.index).push({start:item.start,end:item.end,value:'<'+encoded+'> Tj'});
    }
    return {...data,changes};
  }
  function apply(lib,doc,page,edits){
    const {refs,streams,changes}=plan(lib,doc,page,edits),c=doc.context,newRefs=refs.slice();
    for(const [index,patches] of changes){
      let source=streams[index];for(const p of patches.sort((a,b)=>b.start-a.start))source=source.slice(0,p.start)+p.value+source.slice(p.end);
      const bytes=Uint8Array.from(source,ch=>ch.charCodeAt(0)&255);newRefs[index]=c.register(c.flateStream(bytes));
    }
    page.node.set(lib.PDFName.of('Contents'),newRefs.length===1?newRefs[0]:c.obj(newRefs));
  }
  window.PdfDirect={validate:plan,apply};
})();
