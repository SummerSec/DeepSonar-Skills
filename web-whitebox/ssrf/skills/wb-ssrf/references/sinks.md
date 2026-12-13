# SSRF 白盒 Sink 速查

## 高危 sink 模式

- 用户可控 URL: `requests` / `httpx` / `axios` / `HttpClient` / `curl` / `file_get_contents`
- 隐蔽出站解析链: webhook、链接预览、导入抓取、HTML-to-PDF 与无头浏览器渲染、媒体转码（如 FFmpeg HLS 播放列表）、图片代理、第三方告警/客服集成回调
- 防护绕过面: 3xx 重定向跟随绕过域名白名单、校验与连接分两次 DNS 解析（DNS Rebinding）、未限制非标准端口与非 HTTP 协议（`file://`、内网协议）

## 审计提示

- 优先从 **危险 API** 反查，再补入口覆盖。
- 多语言时先锁定实际运行栈（README/lockfile/Dockerfile）。
- 关注二次调用：封装函数、基类 DAO、共享 HTTP client。
- 与鉴权交叉：未授权可达的 sink 优先升级为 Critical。

## 仅 Critical/High 影响

- 可读云 metadata 并拿到临时凭证
- 打到内网管理面导致 RCE/接管
- 可扫内网高危服务并利用

## 排除

- 仅外网回显无内网/metadata 证据
- 严格协议/域名白名单且无绕过
