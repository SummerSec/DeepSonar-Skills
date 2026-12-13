# File Access 白盒 Sink 速查

## 高危 sink 模式

- 路径拼接: `open` / `readFile` / `sendfile` / `include` / `require` 接收用户文件名或路径段
- 解压与导入管线: zip slip、tar 符号链接恢复、项目批量导入（BulkImport）与附件/工单迁移重写（UploadsRewriter）未校验符号链接或绝对路径、本地 Git 仓库导入未限制协议与目录
- 上传与配置覆盖: 上传文件名含路径穿越覆盖目录外文件、可执行后缀或双后缀绕过、上传服务配置文件（如 `web.config`、`.htaccess`）改变解析规则
- 临时文件与解析窗口: 上传临时文件落盘后、校验删除前存在可访问竞争窗口（TOCTOU）；图片二次处理与元数据解析器处理不可信文件
- 文件包含与可控落盘: 本地文件包含接入可控 PHP Session 文件、上传目录或可控日志路径

## 审计提示

- 优先从 **危险 API** 反查，再补入口覆盖。
- 多语言时先锁定实际运行栈（README/lockfile/Dockerfile）。
- 关注二次调用：封装函数、基类 DAO、共享 HTTP client。
- 与鉴权交叉：未授权可达的 sink 优先升级为 Critical。

## 仅 Critical/High 影响

- 任意文件读到密钥/代码/云凭证
- 任意文件写导致 RCE
- 上传 webshell 或可执行内容

## 排除

- 仅读到公开静态资源
- 上传仅存对象存储且不可执行、不可覆盖关键配置
