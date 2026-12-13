# RCE 白盒 Sink 速查

## 高危 sink 模式

- 直接动态执行: `eval` / `exec` / `Function` / `compile` / `ScriptEngine`
- SSTI 与多语言模板: `render_template_string`（Jinja2）、Velocity、Freemarker、Thymeleaf、Handlebars、Mustache、HubL/EL 接收用户模板
- 表达式与规则引擎: SpEL、OGNL、MVEL、JEXL、工作流引擎表达式、受限代码编辑器沙箱逃逸
- 富媒体与文档服务端渲染: LaTeX 编译渲染、ImageMagick 委托解析、ExifTool 元数据清理/解析工具链、图片二次编码与插件扩展
- 项目导入与供应链边界: Git/项目批量导入（归档解压校验或命令参数拼接）、内部私有包名在公共包仓库（npm/PyPI）被拉取执行（根因在包配置归 `component.md`，按终态定档）
- 间接执行链: 低权限后台开关/工作流配置、未认证计算/Notebook 面板（如 Zeppelin/K8s API）、异常调试端点、上传路径穿越或临时文件竞态写可执行文件（按 `terminal-harm.md` 仅报终态一条）
- 反序列化入口见 deserialization plugin（`yaml.load` / `pickle` / `unserialize` 直接执行归对应类型）

## 审计提示

- 优先从 **危险 API** 反查，再补入口覆盖。
- 多语言时先锁定实际运行栈（README/lockfile/Dockerfile）。
- 关注二次调用：封装函数、基类 DAO、共享 HTTP client。
- 与鉴权交叉：未授权可达的 sink 优先升级为 Critical。

## 仅 Critical/High 影响

- 可执行任意命令或等价代码
- 可写 webshell / 反弹 shell 路径明确
- 云环境可拿实例权限

## 排除

- 仅报错含类名无执行面
- SSTI 只数学运算无 RCE 链且无敏感读
