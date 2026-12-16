# 攻击面索引（Chrome 类型 × Chromium 目录）

**形态**见 [`chrome-vuln-types.md`](chrome-vuln-types.md)。  
**进程沙箱**见 [`process-sandbox.md`](process-sandbox.md)。  
**范围**见 [`asset-scope.md`](asset-scope.md)。  
本文件只做 **Chromium 源码目录落点索引**，便于选模块；不收录 CVE / crbug。

> **组件级文档优先**：开始审计任一目录前，必须先检查该目录及其祖先目录是否存在 `SECURITY.md`；组件 `SECURITY.md` 的威胁模型、缓解与非漏洞规则优先于全局文档。

定级：`severity-levels.md` + `adjustment-and-invalid.md`。  
VRP 资格：`vrp-rules.md`；对外投递契约：`repro-contract.md`。

---

## 1. 目录族 → 类型

| 目录 / 组件族（示意） | 优先对照类型 ID | 审计要点 |
|----------------------|-----------------|----------|
| `chrome/browser`、`content/browser` | P1、M1a、I1、F1、U* | 未沙箱主进程；网页直达 vs 仅 Mojo；任意本地文件；先读 `//content/SECURITY.md` |
| `content/renderer`、`third_party/blink` | P2、M2a、W1–W4、W10 | renderer ACE、绑定、SOP、CSP/Strict CSP/TrustedTypes；ASAN READ 默认当 WRITE |
| `v8` | M3a、M4a、M8a | 读 `//v8/SECURITY.md`；`d8` 须带 `--run-as-security-poc`；V8 堆沙箱写绕过 → M10（`--run-as-sandbox-security-poc`），只读 → INV21；`--experimental` 专属常 Impact_None / VRP 排除 |
| `gpu/`、`components/viz`、`third_party/angle` | G1–G3、G6、P1 / P2 | 先查该 OS GPU 是否沙箱（Android / Linux X11 未沙箱 → C2）；核对既有 ANGLE driver workaround 覆盖是否遗漏新 API 入口（G6）；ANGLE 属 Chromium 自研五仓 |
| Metal 着色器 / `MTLCompiler` | G3 | 仅 macOS → M4 |
| `third_party/dawn`、tint | G4、G2 | tint ICE → INV6；Dawn 属 Chromium 自研五仓 |
| `services/webnn/` | G7、M11 | 仅在 `webnn::IsWebNNUnsafe()` 为 `false` 且启用沙箱编译进程与 LiteRT 时进 VRP；Windows `kWebNNModelCompilation` → M11；macOS `DARWIN_USER_TEMP_DIR` 非边界（INV24） |
| `net/`、`services/network` | N1、N2、W5 | Win / Linux / Android 常未沙箱；HSTS / LNA；先读 `//services/network/public/cpp/orb/SECURITY.md`；macOS 迁出前 `DIR_USER_DATA` 非边界（INV24） |
| `net/device_bound_sessions/` | N4 | DBSC 异步密钥恢复 TOCTOU 与跨源会话键绑定越权（M17 / H11） |
| `mojo/`、`*.mojom`、`content/browser/*host*` | I1–I4、P3 | 先核 `compromised-renderers.md` 与合法已沦陷进程清单；不得用自定义 harness；仅破坏 `ipcz` 共享内存 → INV22 |
| `components/site_isolation`、`content/browser/site_instance*` | W2、W3 | 跨站同进程 / 跨站·跨 `StoragePartition`·跨 Profile 数据 / SameSite 保护绕过（M13） |
| `chrome/browser/ui`、omnibox、permission prompts、printing | U1–U7 | 安全决策欺骗才报；地址栏控源须欺骗页可交互（H12 / M16）；clickjacking 再严也是 L18；打印页眉/页脚非安全 UI（INV11） |
| `chrome/browser/ai/`、`components/optimization_guide/`、浏览器 AI 表面 | A1–A4、M1a、H15 | 拆分两面：① 提示词面仅报未确认 Rogue Action / 敏感数据外带 / AI UI XSS（越狱幻觉 → INV19）；② 原生 C++ 内存安全面（Prompt API 回调 UAF、On-Device Model Service）按进程定级（A4） |
| `components/webapps/`、`content/browser/file_system_access/` | F1、F4、L22 | PWA File Handling 静默写权升级（M17）；FSA blocklist 机制绕过（L22）vs 用户点选或未收录三方配置（INV14） |
| `chrome/browser/extensions`、`extensions/` | E1–E3、H17 | 特定扩展 → M2；debugger → L6；已沦陷 web renderer 拿扩展 API → H17 |
| `chrome/browser/devtools`、`third_party/inspector_protocol` | E6、H14、L19 | CDP 最小交互内存破坏 → H14；复杂手动步骤或已连 CDP → L19；V8 Inspector 用 `inspector-test` |
| `chrome/updater`、elevation / installer | E5、P5 | 无前提系统提权 → H13；同用户本机 → INV7 |
| `chrome/browser/download`、Safe Browsing 文件策略 | F2、F3 | 零交互沦陷新类型、绕过 Mark of the Web 或建符号链接才定级 |
| `base/allocator/partition_allocator/` | M7a、M9a | BRP / MiraclePtr 引用计数与隔离区护栏绕过（M9a）；先核 ASAN `PROTECTED` 与发布版二阶原语 |
| PDF renderer、`pdf/`、`pdfium` | P2、M2a、ADJ11 | 已沙箱 renderer 类；受限 PDF 上下文适用 ADJ11 缓解核验 |
| `media/`、`media/gpu/vaapi/`、`capture` | G2、G5、G6 | Video Capture 多数平台未沙箱；WebCodecs / VAAPI 硬件编码参数校验不一致触发驱动越界写（含 ChromeOS 浏览器路径，G6） |
| `third_party/boringssl/`、`third_party/webrtc/` | M2a / N1 / G5 | 属 Chromium 自研五仓（连同 ANGLE、Dawn、V8）：须读对应仓 `SECURITY.md`，暂缺 Chrome 可达证据仍可作有效报告（标 `Security_Impact-None`） |
| `third_party/libxml`、`sqlite`、其它外部三方库 | M2a / G5 | 必须证 Chrome 出货路径可达；外部库与用户态驱动须平行上报上游厂商 |
| iOS `ios/`（WebKit 壳） | — | WebKit 本体不是本插件主模型；Chrome iOS 壳自身代码另论（见 `asset-scope.md`） |
| ChromeOS 系统 `ash/`（登录 / verified boot / `chronos`→root） | P5 边缘 | 系统层归 ChromeOS VRP；**ChromeOS 上运行的 Chrome 浏览器组件**（Blink / GPU / Media / VAAPI）仍属本插件主模型 |
| `*_tests`、`browser_tests`、`unit_tests` | — | 测试二进制 → INV12 |
| `chrome-headless-shell`、Chrome for Testing | — | 测试发行版，不可信内容不在模型内 → INV12 |

---

## 2. 使用关系

```
读组件 SECURITY.md 与 security-for-agents.md
  → 选目录（本文件）→ 选进程沙箱（process-sandbox.md）
  → 选形态（chrome-vuln-types.md）→ 条款（severity-levels.md）
  → Gate / ADJ·INV → 官方四档对内定级
  → 对外投 Chrome VRP：按 vrp-rules.md + repro-contract.md 核验打包
```

不得因为「某目录历史上出过洞」就预设有洞；按 **当前出货默认配置 + 可演示安全实害** 判定。
