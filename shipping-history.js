(function(){
  'use strict';
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const normalize=s=>String(s??'').trim().toLowerCase().replace(/[\s_（）()￥¥]/g,'');
  const aliases={
    provider:['物流商','物流公司','承运商','渠道','物流渠道','渠道名称','carrier','provider'],
    country:['目的国家','目的地','国家','国家代码','country','destination'],
    cost:['实际运费','运费','总费用','实际费用','费用','金额','freight','totalfee','cost'],
    currency:['币种','货币','currency'],
    weight:['计费重g','实重g','重量g','weightg']
  };
  function mount(host){
    const panel=document.createElement('details');panel.className='ship-panel';
    panel.innerHTML=`<summary>历史运费分析</summary><p class="ship-note">导入实际物流账单，按渠道、目的地和币种统计。文件仅在当前浏览器处理。</p>
      <div class="ship-actions"><button type="button" data-h-file>选择账单 Excel / CSV</button><input hidden type="file" data-h-input accept=".xlsx,.xls,.csv"><button type="button" data-h-export disabled>导出汇总</button></div>
      <div data-h-map hidden><p class="ship-note">请核对列对应关系。每行费用须为该票实际总费用，退款可填写负数。</p><div class="ship-fields" data-h-fields></div><div class="ship-actions"><button type="button" class="ship-primary" data-h-run>生成汇总</button></div></div>
      <p class="ship-note" data-h-status role="status">尚未导入账单。</p><div class="ship-table" data-h-table hidden><table><thead><tr><th>渠道</th><th>目的地</th><th>币种</th><th>票数</th><th>总费用</th><th>单票均费</th></tr></thead><tbody></tbody></table></div>`;
    host.append(panel);
    const q=s=>panel.querySelector(s);let rows=[],summary=[];
    q('[data-h-file]').onclick=()=>q('[data-h-input]').click();
    q('[data-h-input]').onchange=async e=>{
      const file=e.target.files[0];e.target.value='';if(!file)return;
      summary=[];q('[data-h-export]').disabled=true;q('[data-h-table]').hidden=true;q('[data-h-map]').hidden=true;
      try{
        if(file.size>20*1024*1024)throw Error('文件须小于 20 MB');
        const bytes=new Uint8Array(await file.arrayBuffer());
        let book;if(/\.csv$/i.test(file.name)){let s=new TextDecoder().decode(bytes);if(s.includes('\uFFFD'))s=new TextDecoder('gb18030').decode(bytes);book=XLSX.read(s,{type:'string',raw:true});}
        else book=XLSX.read(bytes,{type:'array',raw:true});
        const ws=book.Sheets[book.SheetNames[0]];if(!ws)throw Error('没有工作表');
        const range=XLSX.utils.decode_range(ws['!ref']||'A1');if(range.e.r>20000||range.e.c>100)throw Error('请拆分至 20,000 行、100 列以内');
        const grid=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',blankrows:false});
        let index=-1,score=0;
        for(let i=0;i<Math.min(20,grid.length);i++){
          const keys=grid[i].map(normalize);const matches=Object.values(aliases).filter(a=>a.some(v=>keys.includes(normalize(v)))).length;
          if(matches>score){score=matches;index=i;}
        }
        if(index<0)index=0;
        const headers=grid[index]||[];rows=grid.slice(index+1);
        if(!headers.length||!rows.length)throw Error('账单没有可读取的数据');
        const labels={provider:'渠道列',country:'目的地列',cost:'实际总费用列（必选）',currency:'币种列'};
        q('[data-h-fields]').innerHTML=Object.entries(labels).map(([k,label])=>{
          const match=headers.findIndex(v=>aliases[k].some(a=>normalize(a)===normalize(v)));
          return `<label>${label}<select data-h-key="${k}"><option value="-1">未指定</option>${headers.map((h,i)=>`<option value="${i}" ${i===match?'selected':''}>${escape(h||'列 '+(i+1))}</option>`).join('')}</select></label>`;
        }).join('')+'<label>无币种列时使用<input data-h-currency value="CNY" maxlength="8"></label>';
        q('[data-h-map]').hidden=false;q('[data-h-status]').textContent='已读取 '+rows.length+' 行，请核对字段。仅分析第一张工作表。';
      }catch(err){q('[data-h-status]').textContent='读取失败：'+err.message;}
    };
    q('[data-h-run]').onclick=()=>{
      const key=k=>Number(q('[data-h-key="'+k+'"]').value), cost=key('cost');
      if(cost<0){q('[data-h-status]').textContent='请选择实际总费用列。';return;}
      const map=new Map();let skipped=0;
      for(const row of rows){
        const raw=String(row[cost]??'').trim().replace(/[,，￥¥$]/g,'');
        const value=Number(raw);if(!raw||!Number.isFinite(value)){skipped++;continue;}
        const read=(k,fallback)=>key(k)<0?fallback:String(row[key(k)]??'').trim()||fallback;
        const group=[read('provider','未填写'),read('country','未填写'),read('currency',q('[data-h-currency]').value.trim().toUpperCase()||'未指定')];
        const id=JSON.stringify(group);if(!map.has(id))map.set(id,{group,count:0,total:0});
        const item=map.get(id);item.count++;item.total+=value;
      }
      summary=[...map.values()].sort((a,b)=>b.count-a.count);
      const fmt=n=>n.toFixed(2);
      q('tbody').innerHTML=summary.map(x=>`<tr>${[...x.group,x.count,fmt(x.total),fmt(x.total/x.count)].map(v=>'<td>'+escape(v)+'</td>').join('')}</tr>`).join('');
      q('[data-h-table]').hidden=!summary.length;q('[data-h-export]').disabled=!summary.length;
      q('[data-h-status]').textContent='已汇总 '+summary.length+' 组，跳过 '+skipped+' 行无有效费用的数据。不同币种分别统计。';
    };
    q('[data-h-export]').onclick=()=>{
      const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet([['渠道','目的地','币种','票数','总费用','单票均费'],...summary.map(x=>[...x.group,x.count,Number(x.total.toFixed(2)),Number((x.total/x.count).toFixed(2))])]),'历史汇总');XLSX.writeFile(book,'历史运费汇总.xlsx');
    };
  }
  window.ShippingHistory={mount};
})();
