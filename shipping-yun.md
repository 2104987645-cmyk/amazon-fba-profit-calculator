# 国际物流成本测算服务
静态页面可使用本地报价和历史账单分析。云途实时查询需要单独部署 Node.js 18+ 服务。GitHub Pages 不执行 Node.js。

## 云途服务
官网公开试算页 https://www.yunexpress.cn/resource/shipping-calculator 使用按包裹条件查询的接口，未发现可公开下载的完整最新费率表。接口并非承诺稳定的开放 API，正式上线前应向云途确认允许第三方调用与展示报价，优先采用其授权接口。官网接口跨域响应仅允许官网来源，不能在 GitHub Pages 直接调用。

确认授权后，在有 HTTPS 的服务器运行：

```sh
ALLOWED_ORIGIN=https://2104987645-cmyk.github.io ENABLE_PUBLIC_YUN_QUOTES=true HOST=127.0.0.1 PORT=8788 node shipping-server-yun.js
```

用 HTTPS 反向代理将 /api/yun/quotes 转发到该服务，然后将 shipping-config.js 中的 SHIPPING_YUN_ENDPOINT 设置为公开 HTTPS 地址。ALLOWED_ORIGIN 只填站点的协议和域名，不含仓库路径。服务未启用时页面明确显示未配置，并提供官网入口。

支持普货、带电普货，其他电池类型需另外取得渠道规则。发货城市使用官方试算页支持的城市映射。响应按包裹类型筛选，金额为人民币，按单件费用乘数量估算。税费、偏远费等以实际下单账单为准。接口失败不生成虚构报价。

服务包含请求长度限制、来源检查、简单限流和短时缓存。来源检查无法代替身份认证。公网部署应在网关增加限流、防滥用监控及访问控制，设置供应商认可的调用量。不要在静态文件中放密钥。

## 其他渠道
4PX 官方开放平台 https://open.4px.com/ 的报价接口需要授权应用凭据，项目已有 shipping-server/quote-server.js。燕文开放平台 https://opendocs.yw56.com.cn/webfile/portal/ 的接口使用须按其权限要求接入。公开产品说明不等于完整有效报价表。未取得授权报价前使用用户导入的真实报价，不展示猜测价格。
