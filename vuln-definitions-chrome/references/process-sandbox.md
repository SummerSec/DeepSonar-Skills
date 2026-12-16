# 分平台进程沙箱

定级按 **该缺陷出现的、沙箱最弱的出货平台**。  
某进程「含重要凭据或跨源数据」但已沙箱时，本表仍按**已沙箱**计（注：若为跨站共享沙箱服务进程如 On-Device Model / Tracing，网页攻破按 `severity-levels.md#H15` 定 High）。

上游对照：[process-sandboxes-by-platform.md](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/process-sandboxes-by-platform.md)（对照日 2026-12-16；上游基线表标注更新至 M128 并持续追加平台注记；现场审计以当时 Stable 默认配置为准）。

utility 进程的沙箱看其主 mojo 服务上的 `ServiceSandbox` 属性，不得一律当 browser。

---

## 1. 部分平台未沙箱（定级最敏感）

| 进程 / 服务 | 未沙箱的平台 | 定级含义 |
|-------------|--------------|----------|
| **Browser** | 全部 | 永远未沙箱。网页直达内存破坏 / 任意本地文件 → **Critical（C1 / C4）** |
| **Network** | Android、Windows、Linux | 这些平台上，网页直达其内存破坏 → **Critical（C1）**；仅已沦陷 renderer 触发 → **High（H4）**。Fuchsia / macOS 上已沙箱（见 §4 macOS 注记） |
| **GPU** | Android、**Linux（X11）** | Android 上网页直达 GPU 内存破坏（无需先沦陷 renderer）恒为 **Critical（C2）**；Linux 使用 X11 时无客户端隔离，GPU 视为未沙箱。Fuchsia / macOS / Windows / ChromeOS / Linux（非 X11，如 Wayland）上 GPU 已沙箱 → 其内 RCE 为 **High（H3）** |
| **On Device Model Execution** | Android、非 ChromeOS 的 Linux | 这些平台未沙箱，按高权进程；已沙箱平台跨站共享 → 网页攻破走 **H15** |
| **Video Capture** | 非 Fuchsia | 多数桌面 / Android 未沙箱 |
| **kNoSandbox** | 全部 | 未沙箱 |
| **kNoSandboxAndElevatedPrivileges** | Windows | **提升权限**；标准安装下无前提的系统提权 → **High（H13）** |

现场不得背死上表：先查当前 Stable 该进程在目标 OS 是否沙箱，再定档。

---

## 2. 已沙箱（常见）

以下在官方表中视为沙箱（或仅在括号平台沙箱）：

- `kRenderer`（renderer、扩展页、PDF renderer）
- `kUtility` / `kService` / `kServiceWithJit`
- `kAudio` / `kCdm` / `kPrintCompositor` / `kSpeechRecognition` / `kScreenAI` / `kPrintBackend`
- `kOnDeviceModelExecution`（已沙箱的平台）
- `kWebNNModelCompilation`（Windows、macOS；Windows 独立编译进程内漏洞走 **M11**，macOS 见 §4 注记）
- Windows：`kIconReader`、`kMediaFoundationCdm`、`kPdfConversion`、`kXrCompositing`、`kProxyResolver`
- Linux & Ash：`kHardwareVideoDecoding`、`kHardwareVideoEncoding`
- Ash：`kIme`、`kTts`、`kLibassistant`、`kNearby`
- macOS：`kMirroring`
- Fuchsia：`kVideoCapture`；以及 Network / GPU 在该 OS 上的沙箱形态

**已沙箱进程内的任意代码执行 = High**（H1 / H3 / H15），不是 Critical。  
**削弱沙箱但未逃出 = Low**（L9）。

---

## 3. 着色器与模型编译器特例

若 GPU **着色器编译器**跑在 GPU 进程外的独立沙箱进程里：

- 它能打回 GPU 进程的 IPC 面远小于 renderer→browser
- 其内代码执行大致等于「能写任意着色器」，威胁低于 GPU 进程本体 RCE

**当前**：

- **Metal 着色器编译器（macOS）**：本应 High、且**只存在于 `MTLCompiler`** 的漏洞 → **Medium（M4）**。堆栈通常出现 `MTLCompiler`，PoC 只在 macOS 上复现。
- **WebNN 编译进程（Windows `kWebNNModelCompilation`）**：局限于该独立沙箱编译进程的漏洞 → **Medium（M11）**。

其它着色器编译器仍按其所在 GPU 进程的沙箱状态定级。

---

## 4. 平台已知非隔离边界（不得报沙箱逃逸）

以下目录或协议在官方架构中明确不构成对应进程的安全边界（见 `security-for-agents.md` 与 `INV24`）：

1. **Linux X11（GPU → Browser）**：X11 协议不隔离客户端，已沦陷且持 X11 连接的进程（如 GPU）经 X11（如 XSETTINGS）攻击浏览器不构成额外权限跃迁 → **INV24**。
2. **macOS `kNetwork`（迁出前）→ `DIR_USER_DATA`**：在 `kTriggerNetworkDataMigration` 默认在 Stable 启用前，macOS `kNetwork` 沙箱允许访问用户数据目录；依赖已沦陷 network 进程改写 `Local State` 或在 `DIR_USER_DATA` 放软链/FIFO 来颠覆 browser 文件操作 → **INV24**。
3. **macOS `kWebNNModelCompilation` → `DARWIN_USER_TEMP_DIR`**：`sandbox/policy/mac/webnn_model_compilation.sb` 因 CoreML 编译需求放开用户临时目录；依赖已沦陷 WebNN 编译进程在 `DARWIN_USER_TEMP_DIR` 改写或放软链/FIFO → **INV24**。

---

## 5. 怎么填 finding

```yaml
chrome_process: browser | renderer | gpu | network | utility | kernel | other
chrome_sandbox: unsandboxed | sandboxed | platform_dependent
```

- 多平台都中、且至少一平台未沙箱 → `platform_dependent`，**按未沙箱平台**定档，rationale 写清 OS
- 内核内存破坏且可作逃逸 → `chrome_process: kernel`，条款走 High（H7，已沦陷 renderer 前提）
