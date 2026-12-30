# 国际直邮报价接口预留

当前页面只调用本地报价引擎，不请求物流商。shipping-adapter.js 中 apiEnabled 默认关闭。启用前须部署独立服务端，并取得物流商接口及对外提供报价的授权。

建议服务端提供 POST /api/shipping/quotes，接收 JSON：

```json
{"parcel":{"origin":"深圳","country":"US","postal":"10001","cargo":"普货","weight":500,"count":1,"length":20,"width":15,"height":8}}
```

返回 `{"quotes":[...]}`。每条报价使用 shipping-engine.js 的 quote 返回结构，金额为人民币，重量为克，时效为天。无法报价时返回空数组及服务端可审计的原因。真实报价应包含渠道、报价时间、有效期和费用范围。

服务端负责按租户授权、密钥保管、签名、请求校验、限流、超时、审计及供应商响应转换。不得将密钥写入静态文件。页面启用远程模式前，还需实现用户可见的切换、响应校验与错误处理。GitHub Pages 本身不能运行该服务端路由。
