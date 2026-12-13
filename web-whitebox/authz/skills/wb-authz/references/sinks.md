# AuthZ 白盒 Sink 速查

## 高危 sink 模式

- 路由中间件缺失: admin API 无 auth、302 重定向鉴权后未提前 `return` 导致后续逻辑继续执行
- IDOR 与细粒度越权: 资源 ID 无 ownership 校验；只读/分析员角色读私有详情；协作/共管/邀请接口未校验关系与黑名单；项目模板复制、工单迁移与批量导入（BulkImport）未校验源对象权限
- GraphQL 授权面: 按全局节点 ID（如 `gid://`）反查缺租户归属校验；嵌套子字段（私密评论、账单明细、私有成员）缺字段级鉴权；未公开 Mutation 缺角色校验；Scoped Token 权限范围未在 Resolver 收敛；Mutation Aliasing 绕过验证限流
- JWT / SAML / OAuth / SSO: `none` 算法、客户端生成 SSO JWT、SAML XML 签名包装（XSW）与断言重放（Response Reuse）、SSO/OAuth 未验证邮箱自动绑定已有账号、禁用开关关闭后 OIDC 端点仍可达、OAuth `redirect_uri` 路径前缀/IDN 同形域/字符串替换误用绕过、`Referer` 泄露授权码、子域落入 SSO 信任域
- 2FA / MFA 生命周期: 校验缺限流、HTTP 头或方法覆盖绕过二次验证、账号重激活或找回流程跳过 MFA、改密后旧会话与 MFA 状态未失效
- 跨站与跨域信任: JSON 接口未强制校验 `Content-Type`、支持 `X-HTTP-Method-Override` 绕过 CSRF 防护、GraphQL 变更与 WebSocket 握手缺 Origin/Token 校验、CORS 前缀/后缀通配匹配或错误页反射任意 `Origin` 且带凭据
- 强制浏览: 角色校验只在前端
- 密码重置/OTP 可绕过（含无用户交互重置链与邮箱变更竞态）

## 审计提示

- 优先从 **危险 API** 反查，再补入口覆盖。
- 多语言时先锁定实际运行栈（README/lockfile/Dockerfile）。
- 关注二次调用：封装函数、基类 DAO、共享 HTTP client。
- 与鉴权交叉：未授权可达的 sink 优先升级为 Critical。

## 仅 Critical/High 影响

- 未认证访问管理功能
- 普通用户提升到管理员
- 可批量读取/修改他人敏感数据或资金操作
- 可接管任意账户

## 排除

- 仅看到自己非敏感字段差异
- 无敏感数据的信息性 IDOR
- 需已是管理员才能复现的配置问题
