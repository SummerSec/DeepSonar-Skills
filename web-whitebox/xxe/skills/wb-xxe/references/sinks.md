# XXE 白盒 Sink 速查

## 高危 sink 模式

- XML 解析器配置: `DocumentBuilder` / `SAXParser` / `XMLInputFactory` / `lxml` / `XMLReader` 未禁用外部实体与 DTD
- 协议与业务接口: SOAP、SAML、WebDAV（`PROPFIND` / `PROPPATCH`）、邮件 Autodiscover、站点抓取/SEO 解析器、语音/工作流 XML 处理器
- 嵌入式与文档载体: SVG 图像、JPEG/PNG 的 XMP 元数据、Office 归档（DOCX / PPTX / XLSX / ODT）内部 XML 文件
- 链式与盲注面: 外部实体、参数实体、XInclude、反序列化对象内部触发 XML 解析；无回显时须通过带外通道或报错证实文件读取或内网访问

## 审计提示

- 优先从 **危险 API** 反查，再补入口覆盖。
- 多语言时先锁定实际运行栈（README/lockfile/Dockerfile）。
- 关注二次调用：封装函数、基类 DAO、共享 HTTP client。
- 与鉴权交叉：未授权可达的 sink 优先升级为 Critical。

## 仅 Critical/High 影响

- 可读服务器敏感文件
- SSRF 到 metadata/内网
- 可导致 DoS 以外的代码执行（少见但需报）

## 排除

- 解析器已完全禁用外部实体且无旁路
- 仅 billion laughs 无授权扩大测试
