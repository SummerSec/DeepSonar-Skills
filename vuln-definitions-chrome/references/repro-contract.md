# Chrome VRP 复现与投递硬契约（按需加载）

本文件仅在**准备对外投递 Chrome VRP 报告或打包自动化复现产物**时加载；对内定级与筛选阶段无需加载。  
权威来源（对照日 2026-12-16）：

- [Security for Agents](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/docs/security/security-for-agents.md)
- [vuln-report-check SKILL.md](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/agents/skills/vuln-report-check/SKILL.md)
- [repro_config.md](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/agents/skills/vuln-report-check/references/repro_config.md)

> **对内定级 vs 对外投递边界**：
> - 对内 finding 遵循 `shared/finding-schema.md`（允许附 `cvss` 块、保留 `severity: low`、写全架构背景）。
> - **对外投递 Chrome VRP 时**：必须剥离所有 CVSS 估算（Chromium 明确忽略报告者 CVSS）、正文上限 **8,000 字符**、长日志与栈放入独立附件、必附 `repro.json`、S3 低危不投递。

---

## 1. 三套合法构建与互斥规则（`args.gn`）

仅接受下列三种安全构建配置；**非 official 构建默认 `dcheck_always_on=true`，必须显式关闭**：

| 构建名（`repro.json` 的 `build`） | 必填 `args.gn` | 用途 |
|----------------------------------|----------------|------|
| `release` | `is_asan=false is_debug=false dcheck_always_on=false` | 发布版逻辑漏洞、受控写、全链演示 |
| `dcheck` | `is_asan=false is_debug=false dcheck_always_on=false v8_dcheck_always_on=true` | V8 DCHECK 崩溃（须配合 `--run-as-security-poc`） |
| `asan` | `is_asan=true is_debug=false dcheck_always_on=false` | 内存破坏与符号化 ASAN 栈（含 MiraclePtr Status） |

**硬禁止**：

- 禁止 `is_debug=true`（`chrome` 与 `d8` 均不支持，报告质量检查直接失败）
- 禁止 `is_asan=true` 与 `dcheck_always_on=true` 或 `v8_dcheck_always_on=true` 混开（ASAN 构建下仅报 V8 DCHECK 无法自动复现）
- `msan` / `ubsan` / `hwasan` / `official` 构建路由给人工复现（`auto_repro: MANUAL`）
- `release` / `official` / `dcheck` 构建下 `crash_log` 不得附 sanitizer 栈

---

## 2. 禁用命令行旗标与运行方式

复现或投递中出现任一下列旗标，报告质量检查直接失败并归属 `INV25`：

### 6 个禁用关沙箱旗标

- `--no-sandbox`
- `--disable-gpu-sandbox`
- `--no-zygote-sandbox`
- `--disable-seccomp-filter-sandbox`
- `--disable-namespace-sandbox`
- `--disable-setuid-sandbox`

### 4 个禁用 SwiftShader 旗标

- `--use-angle=swiftshader`
- `--use-angle=swiftshader-webgl`
- `--use-vulkan=swiftshader`
- `--enable-unsafe-swiftshader`

### 其它禁用运行项

- `--single-process`、任意含 `unsafe` 的旗标（如 `--enable-unsafe-webgpu`）、泛用 `--enable-experimental-web-platform-features`（须替换为精确功能旗标）
- `LD_PRELOAD` 模拟已沦陷 renderer
- 用 `unit_tests` / `browser_tests` / 自定义 harness / CDP / 调试器包一层运行 Chrome
- 在 PoC 中打印伪造的 sanitizer 横幅、崩溃栈或 `LOG(INFO) << "EXPLOIT SUCCEEDED"` 类误导日志（官方忽略日志，只认外部可观测结果）

---

## 3. V8 / `d8` 复现铁律

1. 任何使用 `d8` 的 PoC **必须**将 `--run-as-security-poc`（普通 V8 洞）或 `--run-as-sandbox-security-poc`（V8 Heap Sandbox 沙箱外**写**绕过）置于 `flags` 首位；不复现即非安全漏洞（`INV21`）。
2. V8 Heap Sandbox 绕过必须演示**发布版沙箱外写**；沙箱外只读访问不是安全漏洞（`INV21`）；DCHECK 失败本身不证明堆沙箱绕过。
3. V8 Inspector 漏洞必须在 `inspector-test` 复现，不得用 `d8 --enable-inspector`。
4. **Exploit / 受控写高档奖励门槛**：必须在**已发布 Chrome 默认配置**上演示，不得以 `d8` 或关闭 `v8_enable_sandbox` 的构建申领 Chrome RCE / 受控写高档奖励。

---

## 4. `repro.json`（version 1）必填契约

每份报告必须附带 `repro.json`；全部 15 个键均必填（无值填 JSON `null`）：

```json
{
  "version": 1,
  "environment": "chrome-desktop",
  "binary": "chrome",
  "build": "asan",
  "flags": ["--enable-blink-features=MojoJS"],
  "poc": "poc.html",
  "server": null,
  "patch": null,
  "proposed_fix": null,
  "operating_system": ["Linux"],
  "arch": "x64",
  "chrome_version": "156.0.8078.93",
  "crash_log": "asan.txt",
  "preconditions": null,
  "user_interaction": null
}
```

### 字段校验要点

- `environment`：自动化环境填 `chrome-desktop` 或 `d8`；人工环境填 `content_shell`、`chrome-android`、`android-webview`、`chrome-ios`、`chromeos`、`chrome-extension` 或 `fuzzer`（人工环境置 `binary: null` 并补对应扩展键，如 Android 的 `device`/`os_version`/`package`/`apk`/`command_line`/`poc_delivery`，ChromeOS 的 `device`/`os_version`/`channel`/`device_mode`/`account`/`entry_point`，扩展的 `manifest_version`/`install_method`/`permissions`）。
- `user_interaction`：无需人工输入时填 `null`（不得写 `"None"`）；需点击/按键/授权/安装时逐项列出，桌面 Chrome 非 `null` 自动转 `MANUAL`，`d8` 非 `null` 直接判失败。
- `preconditions`：需策略/profile/`chrome://flags`/`/etc/hosts`/特定硬件时写简短说明，不得与报告步骤矛盾而错填 `null`。
- `patch` vs `proposed_fix`：`patch` 仅填复现辅助补丁 `"patch.diff"`（永不为修复补丁）；拟议修复补丁须命名含完整词 `fix`（如 `proposed_fix.diff`）并填进 `proposed_fix`。

---

## 5. 标准附件命名与 `server.py` 硬契约

所有附件扁平独立上传；**禁止 zip / gzip / tar 打包，禁止仅给外链网址或外链视频**。

| 用途 | 规范文件名 |
|------|------------|
| HTML 入口 | `poc.html` 或 `index.html` |
| `d8` 入口 | `poc.js` |
| Python HTTP 服务 | `server.py` |
| 复现辅助补丁 | `patch.diff`（非修复补丁） |
| 拟议修复补丁 | 文件名含完整词 `fix` 的 `.diff` / `.patch` |
| 受控读写证明 | `vrp-flag.json` + `poc-asan.html` + `poc.html`（`params.poc` 与 `params.chrome_version` 须与 `repro.json` 一致） |
| 演示视频 | 单个 `poc.mp4`（UI 安全缺陷必填；精简无冗余加载画面） |
| 扩展 PoC | 逐个独立上传扩展内全部文件，同时附打包 `.crx` |

### `server.py` 硬契约

复现环境将 `poc.html` 与 `server.py` 置于含 `gen` 软链（指向构建目录 `out/<dir>/gen`）的目录中，按序执行 `python3 server.py` 与 `chrome http://localhost:8000/poc.html`：

1. **只许 Python**（拒绝 Node / PHP / Go 等），无命令行参数即可运行，不要求 root。
2. 固定监听 **`8000` 端口**，提供 `http://localhost:8000/poc.html` 或 `/index.html`（自动复现不访问 `/`）。
3. Mojo bindings 通过 `./gen/` 相对路径直读并在 `/gen/` 下原样提供；**禁止复制、vendor 或修改 Mojo bindings 文件**。
4. 仅作被动 HTTP 服务器（输出载荷与设置响应头如 COOP/COEP）；**禁止在 `server.py` 内拉起 Chrome 或改动本地文件**。

---

## 6. 已沦陷 Renderer 补丁与竞态例外

1. 优先用 `--enable-blink-features=MojoJS` / `--enable-features=MojoJS`，无需打补丁。
2. 若 MojoJS 确实不足以复现，必须在步骤中解释原因，且 `patch.diff` 满足：
   - 仅修改在 renderer 中执行的代码，并带进程守卫（检查命令行 `--type="renderer"`），避免在多进程误触发。
   - **禁止**修改 browser 进程业务代码、添加测试专用 observer / delegate、或用 `base::RunLoop` 伪造原生 OS 嵌套循环。
   - **唯一特权进程合法例外**：仅添加 `Sleep()` 或 `PostDelayedTask` 拉宽已有竞态窗口，在未改动的生产路径上稳定触发既有竞态。

---

## 7. 报告正文结构与提交前预检

### 正文硬约束

- 总长度 **≤ 8,000 字符**；长栈与日志全部放独立附件。
- 一句话遵循官方格式：「攻击者可以通过 `[攻击步骤]` 使 Chromium 产生 `[对用户的具体安全后果]`。」
- 必须包含：清晰编号的复现步骤、受影响 Chrome 版本与通道（且确认在 HEAD 仍未修）、`args.gn` 与最小化命令行旗标、符号化 ASAN / MTE / DCHECK 栈（或 `chrome://crashes` ID）、外部可观测安全后果（含边界声明，不夸大影响）。
- **必须剥离 CVSS**（对内 finding 的 `cvss` 块不得带入 Chrome VRP 投递文本）。

### 提交前运行官方 `vuln-report-check`

若工作区有 Chromium 源码树（或已下载 `agents/skills/vuln-report-check`），投递前执行：

```bash
python3 agents/skills/vuln-report-check/check.py --report report.md \
    repro.json poc.html
```

- 逐条清零全部 `Must fix` 项，核对 `Report quality: OK`。
- **禁止将 checker 输出粘贴进提交的报告正文**。
