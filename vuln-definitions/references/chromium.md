# Chrome / Chromium 浏览器漏洞定级规则

本文件为 **浏览器类（Chrome / Chromium）审计** 的定级**摘要索引**（供不装 `vuln-definitions-chrome` 时快速对照；条款编号与插件一致）。  
审计目标为 **出货 Chrome / Chromium 浏览器**（Windows / macOS / Linux / Android / iOS 自身代码，以及 ChromeOS / Fuchsia 上的 Chrome 浏览器组件）时，**权威条款在 `vuln-definitions-chrome/references/severity-levels.md`**：与全局 `severity-levels.md` / `<type>.md` 冲突时，浏览器语义以插件条款为准；**本摘要与插件不一致时以插件为准**。

> 语义基线：[Chromium Severity Guidelines](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/severity-guidelines.md) 与 [Security for Agents](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/docs/security/security-for-agents.md)（对照日 2026-12-16）。  
> 定级前先查目标目录及祖先目录 `SECURITY.md`。完整形态、沙箱表、门禁、VRP 资格与 `repro.json` 投递契约见插件 `vuln-definitions-chrome`。  
> **不是** ChromeOS 系统定级。赏金表 **不** 改本文件档位。

---

## 1. 何时使用

- 目标是 Chrome / Chromium 浏览器（含 ChromeOS / Fuchsia 浏览器组件与自研五仓，非网站业务、非 ChromeOS 系统镜像）
- finding 涉及：browser / renderer / GPU / network / utility 进程、V8 / Blink、Mojo、Site Isolation、SOP / UXSS / Strict CSP、PWA File Handling、DBSC、地址栏 / 权限 UX、扩展、DevTools / CDP、着色器与 WebNN 编译器、Chrome 内 AI / Gemini
- 需要对照官方 Critical / High / Medium / Low（S0–S3），或判断是否根本不是安全漏洞
- 已授权投递时：范围 / 报告质量 / `vrp_eligible` / `repro.json` 见完整插件 `vrp-rules.md` 与 `repro-contract.md`（本文件不定资格）

---

## 2. 术语（官方）

| 术语 | 定义 |
|------|------|
| 网页内容 | 不可信网页 / 远程内容；主攻击者模型 |
| 合法已沦陷 renderer | 仅攻击者可加载自有内容的 web renderer 或 `chrome-untrusted://`（可用 MojoJS 模拟）；不得假设 spare renderer、error page、`chrome://` WebUI、DevTools、Chrome Web Store、component extension 或第三方默认搜索引擎进程已沦陷 |
| OS 沙箱逃逸 | 从沙箱进程进入未沙箱高权进程或内核（V8 堆沙箱与 iframe/CSP sandbox 不是 OS 沙箱） |
| Site Isolation | 跨站执行上下文不得共享 renderer；跨站、跨 `StoragePartition`、跨 Profile 数据不得进错进程 |
| MiraclePtr 三态 | `PROTECTED` 非安全（INV1）；`NEEDS MANUAL ANALYSIS` 按待定级安全漏洞跟进；`NOT PROTECTED` 正常定级 |
| Security-Impact_None | 未默开启 / 实验 / 自研五仓暂缺可达证明；**仍定级**，不走常规 SLO |

同用户本机已控、物理本机、已中毒机器、预先落盘文件 **不在威胁模型**。

---

## 3. 四档危害（官方条款）

> 官方四档为 Critical / High / Medium / **Low**（S0–S3）；本仓对内报告模型为 critical / high / medium / low。  
> 走 `vuln-definitions-chrome` 时 **官方四档均可写入对内正式 finding**（S3 已移出 Chrome VRP，对内仍报 `low` 且 `vrp_eligible: false`）。非安全 / Gate 不过仍不报，不得把低危写成 `none`。

| 档 | 本仓映射 | 一句话 |
|----|----------|--------|
| 严重 | `critical` | 网页直达未沙箱高权 / 任意本地文件 / 完整链从网页出沙箱 |
| 高危 | `high` | 沙箱内与共享沙箱服务 ACE；已沦陷 renderer 逃逸；UXSS 与通用 CSP 绕过 / Site Isolation / CDP 最小交互 / 可交互地址栏控源 |
| 中危 | `medium` | 有限信息、V8 分层正确性、V8 堆沙箱写绕过、WebNN 编译、特权 URL 导航、SameSite、缓解型 CSP、PWA 权限与 DBSC 越权、完整历史、HSTS / 插页、Metal 编译器、关浏览器封顶 |
| 低危 | `low` | 单字节与 renderer OOB 读、特定手势、部分 CSP、弱沙箱、LNA、FSA blocklist 机制绕过、侧信道与 FrameToken、有限 UX 骗、clickjacking |

### 严重（Critical / S0）

| # | 判定条件 |
|---|----------|
| C1 | 浏览器进程（及该平台上同样未沙箱的高权进程，如 Win / Linux / Android 的 Network）内存破坏，网页内容可直接或间接到达 |
| C2 | 未沙箱 GPU（Android / Linux X11）内存破坏，网页可达且不必先沦陷 renderer |
| C3 | 多洞链整体能从网页内容在沙箱外执行代码（单洞各自低档） |
| C4 | 网页内容读任意本地文件 |

### 高危（High / S1）

| # | 判定条件 |
|---|----------|
| H1 | renderer 内任意代码（内存破坏） |
| H2 | V8 内存破坏，或复现于 `--run-as-security-poc` 的 V8 DCHECK 正确性失败 |
| H3 | 已沙箱 GPU 内存破坏 |
| H4 | 已沦陷 renderer 触发的高权未沙箱进程内存破坏（沙箱逃逸） |
| H5 | 已沦陷 renderer 受控读 browser / GPU / network ≥16 字节 |
| H6 | 高权未沙箱进程内存破坏，需具体但常见的用户交互（如授权限） |
| H7 | 内核内存破坏，可被已沦陷 renderer 用作逃逸 |
| H8 | MojoJS 触发的可利用 browser 崩溃 |
| H9 | 完全 SOP 绕过 / UXSS，或通用 XSS 绕过（Universal CSP / Strict CSP / TrustedTypes 绕过） |
| H10 | Site Isolation：跨站执行上下文共享 renderer 或提交到隔离不足进程 |
| H11 | Site Isolation：跨站、跨 `StoragePartition` 或跨 Profile 数据泄露（含跨源 Blob UUID 与分区 `:visited` salt） |
| H12 | 完全控制地址栏显示的源，且欺骗站点可接收交互 |
| H13 | 标准安装、无前提的系统提权 |
| H14 | 经 CDP 以最小用户交互触发 browser、DevTools renderer 或 V8 Inspector / heap 内存破坏 |
| H15 | 网页内容攻破跨站共享的已沙箱服务进程（如 On-Device Model Service、Tracing Service） |
| H16 | 已沦陷 renderer 跨源或跨进程注入或拦截输入事件 |
| H17 | 已沦陷 web renderer 获取扩展 API 能力，或 `chrome-untrusted://` / `<webview>` 获取未授权 `chrome://` WebUI 能力 |
| H18 | 向未授权进程或网页内容暴露 Gaia OAuth2 token |

### 中危（Medium / S2）

关浏览器 / 毁 profile：**降两档，最高 Medium（S2）**。

| # | 判定条件 |
|---|----------|
| M1 | V8 不同编译层结果不一致 |
| M2 | 必须安装特定扩展才内存破坏 |
| M3 | browser 损坏需非标准旗标 + 用户交互 |
| M4 | 独立沙箱 Metal 着色器编译器（`MTLCompiler`）上本应 High 的洞 |
| M5 | HSTS 绕过 |
| M6 | SOP 绕过但须多项前提 |
| M7 | 任意页绕过安全插页（排除 HTTPS-First Mode 插页，见 INV22） |
| M8 | 稳定读取或推断完整浏览历史 |
| M9 | 标准安装无前提打破 OS 用户/用户边界 |
| M10 | V8 Heap Sandbox 绕过：演示沙箱外写访问（复现于 `--run-as-sandbox-security-poc`；只读非安全，见 INV21） |
| M11 | 局限于 Windows 独立沙箱 WebNN 编译进程（`kWebNNModelCompilation`）的漏洞 |
| M12 | 利用 IPC 或浏览器特性导航到禁止的特权 URL（`chrome://`、`file://`） |
| M13 | 绕过由 Site Isolation 强制执行的 SameSite cookie 保护 |
| M14 | 无已沦陷 renderer 下的 Web 暴露跨分区 `:visited` 泄露（排除自链接） |
| M15 | 有缓解的 XSS / CSP 绕过（弱策略非 `*`/`unsafe-inline`、非任意脚本或罕见前提） |
| M16 | 已沦陷 renderer 完全控制地址栏显示 URL，且托管页可接收用户输入与交互 |
| M17 | Web 应用 / PWA 权限越权或网络层会话凭据绑定越权（如静默授予持久化文件写权、DBSC 跨源凭据混淆） |

### 低危（Low / S3）

| # | 判定条件 |
|---|----------|
| L1 | 任一进程不受控单字节越界读 |
| L2 | renderer 内任意越界读（ASAN READ 除非小读，按 WRITE） |
| L3 | renderer 损坏需特定交互（如拖拽） |
| L4 | browser 损坏由关浏览器触发且不可靠 |
| L5 | 已沦陷 renderer 打到的 browser 损坏还须关浏览器 |
| L6 | browser 损坏须带 debugger 权限的扩展 |
| L7 | 高权进程不受控未初始化读，经 IPC 给已沦陷 renderer |
| L8 | 网页画到浏览器 UI 上 |
| L9 | 降低沙箱有效性但未逃出 |
| L10 | 无已沦陷 renderer 下绕过用户手势要求（缺失 browser user activation 校验不属漏洞，见 INV22） |
| L11 | 部分 CSP 绕过（极宽松策略或范围极窄且非任意脚本） |
| L12 | 有限扩展权限绕过 |
| L13 | 有缓解的地址栏欺骗 |
| L14 | 非地址栏/站点信息面板的 UI 欺骗（含已沦陷 renderer 经 IPC 注入次级原生 UI 字符串） |
| L15 | 有限浏览历史推断 |
| L16 | 重要警告被其它明显 UI 挡住 |
| L17 | 分栏对话框混淆 |
| L18 | 任何 clickjacking / enterjacking（复杂手势 → INV8） |
| L19 | V8 Inspector / DevTools 漏洞，需复杂手动 UI 步骤或假设已连 CDP |
| L20 | 无直接数据读取的跨源侧信道或 `RemoteFrameToken` / `LocalFrameToken` 泄露 |
| L21 | 无 LNA 权限而访问本地网络 |
| L22 | FSA blocklist 校验机制绕过（用户主动点选或未收录三方配置走 INV14） |

---

## 4. 级别调整（命中即下调或改非安全）

| # | 条款 | 对本模块含义 |
|---|------|--------------|
| ADJ1 | 非网页可达，只靠直接 UI | **严重缓解：降两档**或非模型 |
| ADJ2 | 罕见用户交互 | **一般缓解：降一档** |
| ADJ3 | 须关浏览器或毁 profile | **严重缓解：降两档，且最高 Medium（S2）** |
| ADJ4 | MiraclePtr 保护状态 | `PROTECTED` → 非安全（INV1）；`NEEDS MANUAL ANALYSIS` → 须人工复核 |
| ADJ5 | 特定扩展 / 非标准旗标 / debugger / 特定手势 | 落到 M / L |
| ADJ6 | 仅 Metal 独立着色器编译器 | 本应 High → Medium（M4） |
| ADJ7 | Security-Impact_None | 仍定级，不走常规 SLO |
| ADJ8 | 只影响部分用户 | **不降档** |
| ADJ9 | 利用链上的单洞 | 不得每环都标 C3 |
| ADJ10 | 野外利用 | 只提优先级，不改档 |
| ADJ11 | 受限 renderer 上下文（sandboxed frames / PDF / MHTML subframe / error page） | **严重缓解：降两档** |

---

## 5. 非安全（官方 FAQ 与 `security-for-agents.md`，命中即停）

| # | 条款 |
|---|------|
| INV1 | MiraclePtr `PROTECTED`（`NEEDS MANUAL ANALYSIS` 不走本条） |
| INV2 | 仅悬空指针检测、未解引用 |
| INV3 | 纯 DoS / `CHECK` / `SBXCHECK` / `UNREACHABLE` / `ReportBadMessage` / 非 V8 `DCHECK` / 标签页崩溃 |
| INV4 | 空指针 + 一致小固定偏移（≤32KB） |
| INV5 | 普通栈溢出（未跳过 guard page） |
| INV6 | tint ICE |
| INV7 | 物理本机 / 同用户已控 / 已中毒机器 / 预先落盘文件 |
| INV8 | 不合理交互 |
| INV9 | 隐私 / 指纹 / Incognito |
| INV10 | 站点自身 XSS / XSS 过滤器绕过 |
| INV11 | 无安全决策或非安全 UI 表面欺骗（含打印页眉/页脚 URL 截断） |
| INV12 | 测试二进制 / CfT 打不可信内容 / 源码测试项 |
| INV13 | Safe Browsing 未收录 / 预加载列表未同步 |
| INV14 | FSA blocklist 用户主动点选或未收录三方 IDE / 项目配置（绕机制本身走 L22） |
| INV15 | 企业策略被桌面本机用户绕过 |
| INV16 | `javascript:` / DevTools / 书签脚本 / 远程调试已连 |
| INV17 | 无 PoC 的理论报告 |
| INV18 | 其它非安全（仅捕获 NTLMv2 / 中键右键新标签不继承策略） |
| INV19 | AI 越狱 / 幻觉 / 对齐 / 仅系统提示词（未确认动作、敏感数据外带或原生内存破坏另判） |
| INV20 | `libc++` 容器越界（`__libcpp_verbose_abort`）与 `base::span` 越界 |
| INV21 | V8 堆沙箱只读绕过、无利用 `_Hole` 泄露、不支持 `%` 原生调用、`d8 --enable-inspector`、未过 `--run-as-security-poc` 的 `d8` |
| INV22 | 仅破坏 `ipcz` 共享内存 / 缺 browser user activation / renderer Permissions Policy 信任 / 已知 UUID 访 Blob / HTTPS-First Mode 插页绕过 |
| INV23 | 已沦陷 renderer 绕过进程内隐私或生命周期特性（Fenced Frames / 3PCB / Privacy Sandbox / `:visited` 顶级分区 / BFCache / Prerender / Safe Browsing） |
| INV24 | 已知平台非隔离边界（Linux X11 GPU→browser、macOS `DIR_USER_DATA` / `DARWIN_USER_TEMP_DIR`）与 Android Intent 外部 App |
| INV25 | 禁用配置（6 关沙箱旗标、4 SwiftShader 旗标、`--single-process`、`*unsafe*`、`is_debug=true`、ASAN+DCHECK 混编、`LD_PRELOAD`）或仅缺纵深无具体洞 |

**复现**：出货通道 + 三套互斥构建（`dcheck_always_on=false`）+ 符号化 ASAN（含 MiraclePtr Status）+ 扁平 PoC；对外投递须附 `repro.json`、正文 ≤ 8,000 字符且剥离 CVSS。完整门禁见 `vuln-definitions-chrome` 的 `gates.md` 与 `repro-contract.md`。  
**投递**：Bughunters 选 Chrome VRP（仅收 S0–S2，Fixed 后 30 天公开）；资格与自助复核热表见 `vrp-rules.md`，**不**用奖金改档。

---

## 6. 浏览器类型与攻击面（摘要）

完整定义见 `vuln-definitions-chrome` 的 **`chrome-vuln-types.md`**。  
沙箱分平台见 `process-sandbox.md`；目录索引见 `attack-surfaces.md`。

| 类型簇 | 例 | 条款倾向 |
|--------|-----|----------|
| 网页直达未沙箱高权 | browser / Android·Linux X11 GPU（含 ANGLE workaround 绕过）/ Win·Linux·Android network | C1 / C2 |
| 沙箱内与共享沙箱服务 ACE | renderer / V8 / 已沙箱 GPU（含 VAAPI 传参）/ On-Device Model / Tracing | H1–H3 / H15 |
| OS 沙箱逃逸与 CDP | 合法已沦陷 web renderer → browser / 内核；CDP 最小交互 | H4 / H7 / H8 / H14 |
| 源、隔离与 CSP | UXSS / 通用或缓解型 Strict CSP 绕过、跨站·跨 `StoragePartition` | H9–H11 / M15 / L11 |
| V8 堆沙箱、WebNN 与着色器 | V8 堆沙箱写绕过、Windows WebNN 编译、macOS Metal 编译器 | M10 / M11 / M4 |
| 权限、会话与 UX | PWA File Handling 写权越权、DBSC 凭据混淆、可交互地址栏控源 vs 有限骗 | M17 / M13 / H12 / M16 / L13–L18 |
| AI / Gemini | 未确认 Rogue Actions / 敏感数据外带 / AI UI XSS / 端侧 AI 原生 C++ 内存安全 | 按实害；越狱幻觉 → INV19 |
| 非安全 | DoS / `SBXCHECK` / `libc++` 越界、PROTECTED、V8 堆沙箱只读、禁用旗标、打印页眉截断 | INV1–INV25 |

`<iframe sandbox>`、CSP sandbox 与 V8 Heap Sandbox **不是** OS 沙箱逃逸。

---

## 7. 报告与定级纪律

- 定级前先跑前置 0（组件 `SECURITY.md`）+ Gate：**威胁模型 → 资产范围 → 进程沙箱 → 出货可达 → 安全实害 → 可复现**。
- `severity_rule` 权威锚点为 `vuln-definitions-chrome/references/severity-levels.md#H4`（本摘要的 `chromium.md#H4` / `#INV3` 为等价锚点）。另填 `chrome_class` / `chrome_process` / `chrome_sandbox` / `miracleptr`；可选 `vrp_eligible`（见 `shared/finding-schema.md`）。
- 与 CVSS：本文件定性；对内量化用 `vuln-scoring`（默认 v3.1），CVSS **不得**单独抬档；**对外投递 Chrome VRP 必须剥离 CVSS**；官方低危对内按 `low` 报但 `vrp_eligible: false`。
- **不收录具体 case**：无 CVE / crbug 清单。
