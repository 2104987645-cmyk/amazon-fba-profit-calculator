(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ShippingEngine=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const providers=['递四方 4PX','燕文物流','云途物流'];
  const eu=['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE'];
  const countries=['US',...eu,'GB','JP','KR','CA','AU','NZ','SG','MY','TH','VN','PH','AE','SA','MX','BR','CH','NO'];
  const cargo=['普货','带电普货','内置电池','配套电池','纯电池','其他敏感货'];
  const fields={
    provider:'物流商',channel:'渠道名称',country:'目的国家代码',origin:'发货城市',cargo:'货物类型',postal:'邮编前缀',
    min:'档位下限g',max:'档位上限g',mode:'计费方式',firstG:'首重g',firstFee:'首重费CNY',perKg:'每公斤费CNY',
    fixed:'固定附加费CNY',divisor:'体积重除数',minBill:'最低计费重g',step:'计费进位g',minFee:'最低运费CNY',
    fuel:'燃油附加率%',extra:'其他附加费CNY',side:'最长边上限cm',girth:'长加围上限cm',daysMin:'时效下限天',daysMax:'时效上限天',updated:'报价日期',note:'备注'
  };
  const round=n=>Math.round((n+Number.EPSILON)*100)/100;
  const str=v=>String(v??'').trim();
  const num=v=>v==null||str(v)===''?null:Number.isFinite(Number(v))?Number(v):NaN;
  const split=v=>str(v).split(/[,，;；|]/).map(s=>s.trim()).filter(Boolean);
  function validate(raw){
    const r={};for(const k of Object.keys(fields))r[k]=str(raw[k]);
    r.provider=r.provider==='4PX'?'递四方 4PX':r.provider;
    if(!providers.includes(r.provider))throw Error('物流商须为递四方 4PX、燕文物流或云途物流');
    if(!r.channel)throw Error('缺少渠道名称');
    r.country=r.country.toUpperCase();if(!countries.includes(r.country)&&r.country!=='EU'&&r.country!=='*')throw Error('目的国家代码无效');
    if(!split(r.cargo).every(x=>cargo.includes(x))||!r.cargo)throw Error('货物类型须填写支持的类型');
    if(!['按公斤','首续重'].includes(r.mode))throw Error('计费方式须为按公斤或首续重');
    const numeric=['min','max','firstG','firstFee','perKg','fixed','divisor','minBill','step','minFee','fuel','extra','side','girth','daysMin','daysMax'];
    for(const k of numeric){r[k]=num(raw[k]);if(r[k]!=null&&(!Number.isFinite(r[k])||r[k]<0))throw Error(fields[k]+' 必须为非负数字');}
    r.min=r.min??0;r.max=r.max??Infinity;r.minBill=r.minBill??0;r.step=r.step??1;r.divisor=r.divisor??0;
    if(r.max<=r.min||r.step<=0)throw Error('档位上限须大于下限，进位须大于 0');
    if(r.perKg==null)throw Error('请填写每公斤费');
    if(r.mode==='首续重'&&(!(r.firstG>0)||r.firstFee==null))throw Error('首续重须填写首重和首重费');
    if(r.daysMin!=null&&r.daysMax!=null&&r.daysMax<r.daysMin)throw Error('时效范围无效');
    return r;
  }
  function quote(r,p){
    if(r.country!=='*'&&r.country!==p.country&&!(r.country==='EU'&&eu.includes(p.country)))return null;
    if(r.origin&&r.origin!==p.origin)return null;
    if(!split(r.cargo).includes(p.cargo))return null;
    if(r.postal&&!split(r.postal).some(x=>str(p.postal).toUpperCase().startsWith(x.toUpperCase())))return null;
    if(!Number.isFinite(p.weight)||p.weight<=0)return null;
    const dims=[p.length,p.width,p.height].map(Number),valid=dims.every(x=>Number.isFinite(x)&&x>0);
    if((r.divisor>0||r.side>0||r.girth>0)&&!valid)return null;
    if(valid){
      const [l,w,h]=dims.sort((a,b)=>b-a);
      if((r.side>0&&l>r.side)||(r.girth>0&&l+2*(w+h)>r.girth))return null;
    }
    const volumeG=r.divisor>0?dims.reduce((a,b)=>a*b,1)/r.divisor*1000:0;
    const chargeG=Math.ceil(Math.max(p.weight,volumeG,r.minBill)/r.step-1e-9)*r.step;
    if(chargeG<=r.min||chargeG>r.max)return null;
    const transport=r.mode==='按公斤'?chargeG/1000*r.perKg:r.firstFee+Math.ceil(Math.max(0,chargeG-r.firstG)/r.step-1e-9)*r.step/1000*r.perKg;
    const freight=round(Math.max(r.minFee||0,transport)),fuel=round(freight*(r.fuel||0)/100);
    const per=round(freight+fuel+(r.fixed||0)+(r.extra||0));
    const count=Math.max(1,Math.floor(Number(p.count)||1));
    return {provider:r.provider,channel:r.channel,volumeG,chargeG,freight,fuel,fixed:r.fixed||0,extra:r.extra||0,per,total:round(per*count),daysMin:r.daysMin,daysMax:r.daysMax,updated:r.updated,note:r.note};
  }
  function compare(rates,p){
    const results=[];for(const r of rates){const q=quote(r,p);if(q)results.push(q);}
    const counts={};for(const q of results){const k=q.provider+'\0'+q.channel;counts[k]=(counts[k]||0)+1;}
    for(const q of results)q.conflict=counts[q.provider+'\0'+q.channel]>1;
    return results.sort((a,b)=>Number(a.conflict)-Number(b.conflict)||a.total-b.total);
  }
  return {providers,eu,countries,cargo,fields,validate,quote,compare};
});
