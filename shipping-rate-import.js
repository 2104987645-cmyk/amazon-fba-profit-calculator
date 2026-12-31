(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ShippingRateImport=api;})(globalThis,function(){
  'use strict';
  const norm=v=>String(v??'').trim().toLowerCase().replace(/[\s_（）()：:¥￥/·-]/g,'');
  const aliases={
    provider:['物流商','物流公司','承运商'],channel:['渠道名称','渠道','线路名称','产品名称','物流产品'],
    country:['目的国家代码','目的国家','目的国','目的地','国家','国家代码'],
    origin:['发货城市','发货地','起运地'],cargo:['货物类型','货品类型','货物性质'],
    mode:['计费方式'],perKg:['每公斤费CNY','公斤费','公斤单价','续重每公斤费','运费元kg','每kg运费','kg费'],
    firstG:['首重g','首重克'],firstFee:['首重费CNY','首重费','首重价格'],
    fixed:['固定附加费CNY','固定附加费','操作费','操作费元票'],divisor:['体积重除数'],
    minBill:['最低计费重g'],step:['计费进位g','进位g'],minFee:['最低运费CNY','最低运费'],
    fuel:['燃油附加率%','燃油附加率'],extra:['其他附加费CNY','其他附加费'],
    min:['档位下限g','重量下限g'],max:['档位上限g','重量上限g'],postal:['邮编前缀'],
    side:['最长边上限cm'],girth:['长加围上限cm'],daysMin:['时效下限天'],daysMax:['时效上限天'],
    updated:['报价日期'],note:['备注']
  };
  const lookup=new Map();for(const [k,labels] of Object.entries(aliases))for(const l of [k,...labels])lookup.set(norm(l),k);
  const regions={'美国':'US','英国':'GB','日本':'JP','韩国':'KR','德国':'DE','法国':'FR','意大利':'IT','西班牙':'ES','加拿大':'CA','澳大利亚':'AU','澳洲':'AU','荷兰':'NL','波兰':'PL','欧盟':'EU','uk':'GB'};
  function parse(sheets,defaults,engine){
    let rows=[],errors=[],recognized=0;
    for(const sheet of sheets){
      const grid=sheet.rows||[];let header=-1,keys=[],best=0;
      for(let i=0;i<Math.min(grid.length,25);i++){
        const k=grid[i].map(v=>lookup.get(norm(v))||'');const score=new Set(k.filter(Boolean)).size;
        if(k.includes('channel')&&k.includes('perKg')&&score>best){header=i;keys=k;best=score;}
      }
      if(header<0)continue;
      recognized++;
      const duplicates=keys.filter((k,i)=>k&&keys.indexOf(k)!==i);
      if(duplicates.length){errors.push(sheet.name+'：重复字段 '+[...new Set(duplicates)].join('、'));continue;}
      for(let i=header+1;i<grid.length;i++){
        const raw={};keys.forEach((k,j)=>{if(k)raw[k]=grid[i][j]??'';});
        if(!String(raw.channel??'').trim())continue;
        raw.provider=raw.provider||defaults.provider;
        let c=String(raw.country||defaults.country||'').trim();raw.country=regions[c.toLowerCase()]||c.toUpperCase();
        raw.cargo=raw.cargo||defaults.cargo;
        raw.mode=raw.mode||(raw.firstG&&raw.firstFee!==''&&raw.firstFee!=null?'首续重':'按公斤');
        try{rows.push(engine.validate(raw));}catch(err){errors.push(sheet.name+' 第 '+(i+1)+' 行：'+err.message);}
      }
    }
    return {rows,errors,recognized};
  }
  return {parse};
});
