# 4PX 预估费用服务

GitHub Pages 只托管静态文件。此服务需单独部署至支持 Node.js 18+ 的 HTTPS 主机，不能把 AppSecret 放到网页、GitHub 或发给访客。

1. 在 https://open.4px.com/ 申请应用并开通全球直发的预估费用查询权限。面向其他商家提供服务时，按 4PX 要求申请软件服务商接入及客户 OAuth 授权。单个商家凭据不代表所有访客均可使用该商家的价格。
2. 在服务端密钥管理中配置 FOURPX_APP_KEY、FOURPX_APP_SECRET，必要时配置 FOURPX_ACCESS_TOKEN。设置 ALLOWED_ORIGIN 为网站源，例如 https://2104987645-cmyk.github.io。沙箱设置 FOURPX_ENV=sandbox；生产不设置。仅在确认授权允许公开查询后设置 ENABLE_PUBLIC_4PX_QUOTES=true。
3. 运行 node shipping-server/quote-server.js。默认监听 127.0.0.1:8787，使用 HTTPS 反向代理转发 /api/4px/quotes。容器可按平台需要设置 HOST、PORT。公开服务须在网关增加访问控制、速率及费用配额、监控与防滥用措施。内存限流仅单实例有效，Origin 校验不能替代身份认证。
4. 将 shipping-config.js 的 SHIPPING_4PX_ENDPOINT 设置为已部署的 HTTPS 完整接口地址并发布。未配置时网页不会发起官方请求。
5. 先使用沙箱验证签名、权限和返回字段，再切生产。仅支持普通包裹。官方接口未提供电池属性或发货城市参数，不能保证带电货或指定发货地的报价。费用为单件预估价乘数量，实际以账单为准。

接口依据：4PX 官方开放平台 API 文档中 ds.xms.estimated_cost.get v1.0.0，签名参见商户接入文档。当前实现尚需使用真实授权账户联调。
