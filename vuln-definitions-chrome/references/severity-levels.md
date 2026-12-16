# Chrome 四档危害定义

本文件是 Chromium 官方四档的 **可引用条款**。  
口径：[Severity Guidelines](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/severity-guidelines.md)（对照日 2026-12-16）。  
定级前先查目标目录及祖先目录的 `SECURITY.md`（组件级威胁模型与非漏洞条款优先于本文件）。  
定级时从上到下匹配：命中最高且具备定位行号、可复跑输入与符号化观测证据的一级；缺任一项则降级。  
每档给出 CVSS **区间（近似）**（精确分用 `vuln-scoring`，默认 v3.1、可按需 v4.0；不替代本文件定性；对外投递 Chrome VRP 时须剥离 CVSS，见 `repro-contract.md`）。

> 本仓报告模型：官方「Critical S0→critical、High S1→high、Medium S2→medium、Low S3→low」。  
> 对内正式 finding 覆盖官方四档；**Chrome VRP 仅收 Critical / High / Medium**（S3 移出 VRP，不因此写成 `none`）。  
> 非安全漏洞与 Gate 不过不报（`reportable: false`），不得把低危写成 `none`。  
> `severity: low` 是官方低危档；`confidence: low` 仍禁止（两字段勿混）。  
> `Security-Impact_None` **仍按本文件定级**，只是不走常规修复 SLO。

| 档 | 本仓映射 | 官方 | 修复优先级（官方） | CVSS Base 区间（近似） |
|----|----------|------|--------------------|------------------|
| 严重 | `critical` | S0 | P0；目标 30 天内全量；细节 60 天公开，野外部署可 7 天公开 | ≥ 9.0 |
| 高危 | `high` | S1 | P1；目标 60 天内全量 | 7.0 – 8.9 |
| 中危 | `medium` | S2 | P1；当前 Stable，可延到下个 Stable 合并 | 4.0 – 6.9 |
| 低危 | `low` | S3 | 初值 P3；通常不合入 Stable/Beta；满 30 天对 committer 可见 | 0.1 – 3.9 |

**野外已武器化或正在被利用**：不论本档是哪一级，修复优先级按 **P0、7 天或更快** 处理。这只改优先级，不自动改 `severity`。

---

## 1. 严重（Critical / S0）

攻击者能以 **用户完整权限** 读或写底层平台上的任意资源（文件系统、注册表、网络、本地数据）。

| # | 判定条件 |
|---|----------|
| C1 | **浏览器进程**（及该平台上同样未沙箱、持用户完整权限的高权进程，如 Android / Windows / Linux 的 Network）内存破坏，且网页内容可直接或间接到达（无需先沦陷 renderer） |
| C2 | **未沙箱 GPU 进程**内存破坏，网页内容可到达且**不必先沦陷 renderer**（网页可达的 Android GPU 漏洞恒为 S0；Linux X11 上 GPU 未沙箱；其它平台查 `process-sandbox.md`） |
| C3 | **多洞利用链**整体能从网页内容在沙箱外执行代码（链上的单洞各自按较低档） |
| C4 | 网页内容可读 **任意本地文件** |

### 不是严重的情况

- 必须先已沦陷 renderer 才能打到 browser / 未沙箱 Network / 未沙箱 GPU / 内核 → **High**（H4 / H7 / H8），不是 C1 / C2
- 必须关浏览器或毁掉 profile → **降两档，最高 Medium（S2）**（ADJ3）
- 沙箱内（renderer / V8 / 已沙箱 GPU）任意代码 → **High**（H1 / H2 / H3）
- 只影响部分用户（仅 Linux、仅无障碍）→ **不因此降出 Critical**（ADJ8）
- 链上的单洞不得单独标 Critical（ADJ9）

---

## 2. 高危（High / S1）

攻击者能在**其它源的上下文中执行代码**、冒充其它源，或读取跨源数据。  
本应 Critical、但有不寻常缓解的，常落在本档。

> **已沦陷 renderer 前提边界**：仅攻击者能合法加载自有内容的进程（如 web renderer 或 `chrome-untrusted://` renderer）可假设已沦陷；**不得假设** spare renderer、error page、`chrome://` WebUI、DevTools、特殊源（如 Chrome Web Store）、component extension 或第三方默认搜索引擎进程已沦陷。

### 内存安全

| # | 判定条件 |
|---|----------|
| H1 | 沙箱内任意代码执行：renderer 内存破坏 |
| H2 | 沙箱内任意代码执行：V8 内存破坏，或复现于 `--run-as-security-poc` 的 V8 DCHECK 正确性失败 |
| H3 | 已沙箱 GPU 进程内的内存破坏 |
| H4 | 已沦陷 renderer 触发的 browser 或其它高权未沙箱进程（该平台上未沙箱的 GPU 或 network）内存破坏 → **沙箱逃逸** |
| H5 | 已沦陷 renderer **受控读取** browser / GPU / network 进程 **≥16 字节** |
| H6 | 网页内容触发的 browser 或其它高权未沙箱进程内存破坏，需要**具体但常见**的用户交互（如授予一项权限） |
| H7 | 内核内存破坏，可被已沦陷 renderer 用作沙箱逃逸 |
| H8 | 用 MojoJS 触发的可利用 browser 崩溃（已沦陷 renderer 前提） |
| H14 | 经 Chrome DevTools Protocol（CDP）以最小用户交互（如打开 DevTools）触发 browser、DevTools renderer 或 V8 Inspector / heap 内存破坏 |
| H15 | 网页内容攻破跨站共享的已沙箱服务进程（承载跨站或敏感数据，如 On-Device Model Service、Tracing Service） |

### Web 平台与 UX

| # | 判定条件 |
|---|----------|
| H9 | **完全绕过同源策略**（含通用 XSS / UXSS：可在任意源上下文执行脚本，不含被 renderer process lock 拦截的 Site Isolation 绕过），或**通用 XSS 绕过**（Universal CSP / Strict CSP / TrustedTypes 绕过：无需超出 parser-insert 元素/iframe 的前提，且允许从任意 URL、任意 HTTP/HTTPS URL、`data:` URL 或任意内联脚本执行任意脚本） |
| H10 | Site Isolation：跨站执行上下文**意外共享同一 renderer**，或提交到隔离不足的进程 |
| H11 | Site Isolation 与权限边界：跨站、跨 `StoragePartition` 或跨 Profile **数据泄露**（含泄露跨源 Blob UUID 或分区 `:visited` link salt） |
| H12 | **完全控制**地址栏（omnibox）所显示的源，且欺骗站点**可接收用户交互** |
| H16 | 已沦陷 renderer 跨源或跨进程注入或拦截输入事件 |
| H17 | 已沦陷 web renderer 获取扩展 API 能力，或已沦陷 `chrome-untrusted://` / `<webview>` guest renderer 获取未授权 `chrome://` WebUI 能力 |
| H18 | 向未授权进程或网页内容暴露 Gaia OAuth2 token |

### 其它

| # | 判定条件 |
|---|----------|
| H13 | 标准安装下、**无额外前提**的系统权限提升 |

### 定级提示

- 沙箱逃逸的**影响**像 Critical，但官方因「已沦陷 renderer」这一前提标 High
- 必须关浏览器 / 毁 profile 的洞：**降两档，最高 Medium（S2）**，还可被其它缓解再降（L4 / L5）
- iframe sandbox / CSP sandbox 绕过走 H9–H11，不走 H4

---

## 3. 中危（Medium / S2）

可读取或修改**有限**信息；单独不致命但可进利用链（给内存利用用的信息泄露、可外带的敏感用户信息）。  
更高档叠加不寻常缓解（降一档）或严重缓解（降两档）时，可落在本档。  
**必须关浏览器或毁掉 profile 的漏洞最高定为 Medium（S2）**，可被其它缓解再降。

### 内存安全

| # | 判定条件 |
|---|----------|
| M1 | V8 **正确性**缺陷：不同编译层给出不同结果 |
| M2 | 内存破坏，且必须安装**某个特定扩展** |
| M3 | browser 进程内存破坏，需要**非标准命令行旗标**且要用户交互 |
| M4 | **独立沙箱的 GPU 着色器编译器**（当前：macOS Metal / `MTLCompiler`）上本应 High 的漏洞 |
| M10 | **V8 Heap Sandbox 绕过**：演示沙箱外**写**访问（必须复现于 `--run-as-sandbox-security-poc`）；沙箱外只读访问不是安全漏洞（INV21） |
| M11 | 局限于 Windows 独立沙箱 WebNN 编译进程（`kWebNNModelCompilation`）的漏洞 |

### Web 平台与 UX

| # | 判定条件 |
|---|----------|
| M5 | HSTS 绕过 |
| M6 | 同源策略绕过，但页面必须满足**多项前提** |
| M7 | 任意页面可绕过**安全插页**（interstitial）；**排除 HTTPS-First Mode 插页**（其绕过属功能缺陷，见 INV22） |
| M8 | 攻击者能**稳定读取或推断完整浏览历史** |
| M12 | 利用 IPC 或浏览器特性导航到禁止的特权 URL（如 `chrome://`、`file://`） |
| M13 | 绕过由 Site Isolation 强制执行的 SameSite cookie 保护 |
| M14 | 无已沦陷 renderer 前提下，Web 暴露的跨分区 `:visited` 链接泄露（排除自链接） |
| M15 | **有缓解的 XSS / CSP 绕过**（命中以下任一项）：① 被绕过策略弱于 Strict CSP，但仍提供一定缓解（不含 `*` 或 `unsafe-inline`）；② 允许执行的攻击者脚本非任意脚本；③ 绕过需超出 CSP 威胁模型（parser-insert 元素）的罕见前提 |
| M16 | 已沦陷 renderer **完全控制**地址栏显示 URL，且该 renderer 托管站点可接收用户输入与交互 |
| M17 | Web 应用 / PWA 权限边界绕过或网络层会话凭据绑定越权（如静默授予超出用户同意范围的持久化本地文件写权限，或跨源会话凭据混淆导致重放认证 Cookie，且具明确前提约束） |

### 其它

| # | 判定条件 |
|---|----------|
| M9 | 标准安装、无额外前提，打破操作系统所执行的 **用户/用户边界** |

---

## 4. 低危（Low / S3）

本应更高，但缓解极强或范围极窄。

### 内存安全

| # | 判定条件 |
|---|----------|
| L1 | 任一进程中**不受控的单字节**越界读 |
| L2 | renderer 内**任意**越界读（ASAN READ 除非明确是小尺寸读，否则按 WRITE 处理） |
| L3 | renderer 内存破坏，需要**特定交互**（如拖拽） |
| L4 | browser 内存破坏，由**关浏览器**触发，且触发不可靠或很难 |
| L5 | 已沦陷 renderer 打到的 browser 内存破坏，还**必须关浏览器**才触发 |
| L6 | browser 内存破坏，且必须是带 **debugger 权限**的扩展 |
| L7 | browser / network / GPU 中**不受控的未初始化读**，经 IPC 传给已沦陷 renderer（对照：受控 ≥16 字节是 **H5**） |
| L19 | V8 Inspector / DevTools 漏洞，需 DevTools UI 复杂手动步骤或假设已建立 CDP 连接 |

### Web 平台与 UX

| # | 判定条件 |
|---|----------|
| L8 | 网页内容可画到浏览器 UI 之上 |
| L9 | **降低沙箱有效性**但未逃出 |
| L10 | 无已沦陷 renderer 前提下绕过「需要用户手势」要求（缺失浏览器进程 user activation 校验当前不算安全漏洞，见 INV22） |
| L11 | **部分** CSP 绕过：绕过极宽松 CSP，或范围极窄（需前提且不能执行任意脚本）的绕过 |
| L12 | **有限的**扩展权限绕过 |
| L13 | 地址栏欺骗：只能显示某些 URL，或另有缓解 |
| L14 | 非地址栏、非站点信息面板上的 UI 欺骗（含已沦陷 renderer 经 IPC 向次级原生 UI 表面如文件选择器标题注入未校验字符串） |
| L15 | 能稳定读取或推断**有限**浏览历史 |
| L16 | 把重要警告藏在其它明显 UI 下面的欺骗 |
| L17 | 分栏（split-view）对话框混淆 |
| L18 | **任何形式**的 clickjacking / enterjacking（连点、按住键）。复杂手势或多重前提 → 可用性缺陷，不是安全漏洞（INV8） |
| L20 | 无直接数据读取的跨源侧信道或 token 泄露（布局或缓存嗅探、向未授权进程泄露 `RemoteFrameToken` / `LocalFrameToken`） |
| L21 | 无 LNA（Local Network Access）权限而访问本地网络 |
| L22 | FSA（File System Access API）blocklist 校验机制绕过（用户主动点选或未收录的三方 IDE / 项目配置走 INV14） |

### 本仓处理

- 对内定级必须保留低危：`severity: low`，`reportable: true`，`vrp_eligible: false`（S3 已移出 Chrome VRP）
- 非安全（INV）与 Gate 不过另标 `reportable: false`（不是低危，也不是 `none`）

---

## 5. 前提 × 影响 速查矩阵（浏览器向）

| 影响 ↓ \ 路径 → | 网页内容直达 | 已沦陷 renderer | 特定扩展 / 非标准旗标 / 关浏览器 / 受限上下文 |
|------------------|--------------|-----------------|------------------------------------------------|
| 未沙箱高权进程 ACE / 任意本地文件 / 用户完整权限 | **严重** | **高危** | 中危（关浏览器/纯UI 降两档且封顶 S2）或低危（L4–L6） |
| 沙箱内 ACE（renderer / V8 / 已沙箱 GPU / 共享沙箱服务） | **高危** | —（已在沙箱内） | 中危或低危（受限 renderer 降两档；特定手势 L3） |
| 完全 SOP / UXSS / 通用 CSP 绕过 / Site Isolation / 可交互地址栏控源 | **高危** | 高危（地址栏 URL 控源 → M16） | 按 ADJ2 降一档或落 M6 / M15 / L11 |
| V8 堆沙箱写绕过 / WebNN 编译 / 导航特权 URL / SameSite / PWA 权限 / DBSC / 完整历史 / HSTS / 插页 / Metal 编译器 | 中危 | 中危 | 中危或低危 |
| 单字节与 renderer OOB 读 / 部分 CSP / 弱沙箱 / 有限历史 / LNA / FSA blocklist / 侧信道 / 次级 UI 骗 | 低危 | 低危（未初始化经 IPC → L7；≥16B 受控 → H5） | 低危 |
| 纯崩溃 / DoS / MiraclePtr PROTECTED / `libc++` 越界 / V8 堆沙箱只读 / 不合理交互 / 非安全 UI | 非安全 | 非安全 | 非安全 |

> 矩阵按官方条款归纳；具体以条款 # 为准。  
> 「只影响 Linux / 只影响开了无障碍的用户」**不**向右移动一格（ADJ8）。

---

## 6. 影响语 → 条款映射（抽象）

将常见「路径 + 结果」说法对齐到本文件条款。用于定级辅助，**不是**历史漏洞清单。

| 影响语（抽象） | 倾向条款 | 备注 |
|----------------|----------|------|
| 网页 → browser / 未沙箱 Network 内存破坏 | C1 | 须默认可达，非先毁 profile；Mac / Fuchsia 上 Network 已沙箱则不走 C1 |
| 网页 → 未沙箱 GPU（Android / Linux X11）内存破坏 | C2 | 先要 renderer 沦陷则走 H4 |
| 网页 → 任意本地文件 | C4 | |
| 完整链从网页出沙箱拿到用户权限 | C3 | 单洞各自低档 |
| 网页 → renderer / Blink 内存破坏 → ACE | H1 | |
| 网页 → V8 ACE / `--run-as-security-poc` DCHECK 失败 | H2 | 不同编译层结果不一致 → M1；堆沙箱写绕过 → M10；只读 → INV21 |
| 网页 → 已沙箱 GPU ACE | H3 | 仅 Metal 编译器 → M4；Windows WebNN 编译 → M11 |
| 网页 → 跨站共享沙箱服务（On-Device Model / Tracing） | H15 | |
| 最小交互经 CDP / DevTools 内存破坏 | H14 | 复杂手动步骤或已有 CDP 连接 → L19 |
| 已沦陷 renderer → browser / 未沙箱高权内存破坏 | H4 / H8 | MojoJS 可利用崩溃常在此；须先核合法已沦陷进程 |
| 已沦陷 renderer 受控读高权进程 ≥16 字节 | H5 | 不受控未初始化 → L7 |
| 授一项常见权限后 browser 内存破坏 | H6 | |
| 已沦陷 renderer → 内核内存破坏可逃逸 | H7 | |
| UXSS / 通用 CSP·Strict CSP·TrustedTypes 绕过 | H9 | 有缓解 → M15；极宽松或受限 → L11 |
| 跨站进同一 renderer / 隔离不足进程 | H10 | |
| 跨站 / 跨 StoragePartition / 跨 Profile 数据泄露 | H11 | 含 Blob UUID / 分区 `:visited` salt |
| 地址栏源完全伪造且可交互 | H12 | 已沦陷 renderer 控可交互 URL → M16；只能骗部分 URL → L13 |
| 已沦陷 renderer 跨源注/截输入、拿扩展或 WebUI 能力 | H16 / H17 | |
| Gaia OAuth2 token 暴露 | H18 | |
| 标准安装无前提系统提权 | H13 | 已是同用户本机 → INV7 |
| 必须装某扩展才内存破坏 | M2 | debugger 权限 → L6 |
| 非标准旗标 + 交互才打到 browser | M3 | |
| 导航至禁止特权 URL（`chrome://`、`file://`） | M12 | |
| 绕过 Site Isolation 的 SameSite cookie 保护 | M13 | |
| 无已沦陷 renderer 跨分区 `:visited` 泄露 | M14 | |
| PWA 权限升级 / DBSC 跨源凭据混淆 | M17 | 按实害核验前提约束 |
| 完整浏览历史可稳定推断 | M8 | 有限历史 → L15 |
| renderer 任意 OOB 读 | L2 | ASAN READ 默认当 WRITE，除非小尺寸读 |
| 拖拽等特定手势才 renderer 内存破坏 | L3 | |
| 网页画到浏览器 UI 上 | L8 | 打印页眉/页脚非安全 UI → INV11 |
| 沙箱变松但没逃出去 | L9 | |
| 跨源侧信道 / `RemoteFrameToken` 泄露 / 绕 LNA / 绕 FSA blocklist | L20 / L21 / L22 | 用户主动点选 FSA 或未收录三方配置 → INV14 |
| clickjacking / enterjacking | L18 | 复杂手势 → INV8 |
| MiraclePtr PROTECTED UAF | INV1 | 功能缺陷；`NEEDS MANUAL ANALYSIS` 须按待定级安全漏洞跟进 |
| 标签页崩溃 / CHECK / SBXCHECK / `libc++` 越界 / 纯 DoS | INV3 / INV20 | FAQ：不属安全漏洞 |
| 空指针且固定小偏移（≤32KB） | INV4 | 大于 32KB 或偏移可控 → 仍定级 |

**纪律**：不得为贴近某份 VRP 奖金表或历史报告数量而抬级或压级。  
只影响部分用户不降档；罕见交互降一档；严重缓解（纯 UI、关浏览器/毁 profile、受限 renderer）降两档。
