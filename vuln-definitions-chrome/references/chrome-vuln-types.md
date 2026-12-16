# Chrome / Chromium 浏览器漏洞类型定义

本文件定义 **浏览器攻击面形态**，用于：

- 审计时明确「漏洞落在哪一类浏览器面」
- 与 `severity-levels.md` 交叉：先定形态，再定档
- 与 `vuln-definitions` 机理类型交叉：本文件偏 **浏览器落点**，机理类型偏 **利用语义**

**纪律**：只写类型与判定规则；**不写**具体 CVE、crbug、历史样板 ID。  
定级以 `severity-levels.md` + `adjustment-and-invalid.md` 为准；本文件不单独抬级。

---

## 0. 怎么用

1. 先读目标目录及祖先目录 `SECURITY.md` 与被测仓 `security-for-agents.md`（若存在）
2. 先定 **攻击者**：网页内容，或合法已沦陷 renderer（web renderer / `chrome-untrusted://`）
3. 先定 **进程与沙箱**（`process-sandbox.md`）
4. 在本文件命中 **形态**（可多选，取危害最高且证据充分的）
5. 用类型表中的 **条款倾向** 打开 `severity-levels.md` 精匹配
6. 过 Gate 与 ADJ / INV
7. 回填 `chrome_class` + `vuln_type`；对照 `vrp-rules.md` 填 `vrp_eligible`；对外投递按 `repro-contract.md` 打包

---

## 1. 进程边界与沙箱（P）

| ID | 类型 | 定义（是什么） | 不是什么 | 路径 | 条款倾向 |
|----|------|----------------|----------|------|----------|
| P1 | **网页直达未沙箱高权进程** | 网页内容不经 renderer 沦陷即可打到 browser / 未沙箱 GPU / 未沙箱 network 的内存破坏 | 必须先 MojoJS / 已沦陷 renderer | 网页 | **C1 / C2** |
| P2 | **沙箱内任意代码 / 共享沙箱服务** | renderer / 已沙箱 GPU / 跨站共享沙箱服务（On-Device Model、Tracing）内 ACE | 出沙箱；仅崩溃；受限 renderer（ADJ11） | 网页 | **H1 / H3 / H15** |
| P3 | **OS 沙箱逃逸** | 合法已沦陷 renderer 触发高权未沙箱进程或内核内存破坏，从而拿到用户权限 | iframe/CSP/V8 沙箱；只削弱沙箱；假定非攻击者进程沦陷 | 已沦陷 renderer | **H4 / H7 / H8** |
| P4 | **沙箱削弱未逃逸** | 降低沙箱有效性，但不能在沙箱外执行 | 完整逃逸 | 网页或已沦陷 renderer | **L9** |
| P5 | **跨用户 / 系统提权** | 标准安装、无前提，打破 OS 用户边界或提到 SYSTEM/root | 已是同用户本机；企业管理员预期能力 | 本地（相对 OS） | 系统提权 **H13**；破用户边界 **M9** |
| P6 | **内核逃逸面** | 内核内存破坏可被已沦陷 renderer 用作逃逸 | 仅 oops 无利用路径 | 已沦陷 renderer | **H7** |

---

## 2. 内存安全与引擎（M）

| ID | 类型 | 定义 | 不是什么 | 路径 | 条款倾向 |
|----|------|------|----------|------|----------|
| M1a | **Browser 内存破坏** | browser 进程 UAF / OOB / 竞态 | MiraclePtr PROTECTED；空指针小固定偏移；`libc++` / `base::span` 中止 | 网页 → C1；已沦陷 renderer → H4；关浏览器封顶 S2（ADJ3） | C1 / H4 / H6 / L4 / L5 |
| M2a | **Renderer / Blink 内存破坏** | 排版、DOM、绑定、Paint 等 renderer 内损坏 | 仅 renderer 自杀式 CHECK / SBXCHECK / 非 V8 DCHECK | 网页 | ACE → **H1**；OOB 读 → L2；特定手势 → L3 |
| M3a | **V8 内存破坏 / 可利用正确性** | 引擎内存破坏，或复现于 `--run-as-security-poc` 且突破 ScopeInfo / 安全不变量的 V8 DCHECK 失败 | 不同编译层结果不一致（M4a）；实验旗标专属；无利用 `_Hole` 泄露；不支持的 `%` 原生语法 | 网页 | **H2** |
| M4a | **V8 分层正确性** | 不同编译层返回不同结果 | 已证 ACE | 网页 | **M1** |
| M5a | **受控跨进程读** | 已沦陷 renderer 从 browser / GPU / network **受控**读 ≥16 字节 | 不受控未初始化、单字节 | 已沦陷 renderer | **H5**；不受控未初始化 → **L7**；单字节 → **L1** |
| M6a | **未初始化 / 小泄露** | 不受控单字节、renderer 任意 OOB 读、未初始化经 IPC | 受控 ≥16B | 按所在进程与路径 | L1 / L2 / L7 |
| M7a | **MiraclePtr 状态 / 悬空指针检测** | ASAN `PROTECTED`（非安全）；`NEEDS MANUAL ANALYSIS`（待定级复核）；仅检出悬空未解引用 | `NOT PROTECTED` 且可证损坏 | — | `PROTECTED` / 仅悬空 → **INV1 / INV2**；`NEEDS MANUAL ANALYSIS` → 按待定级安全漏洞跟进 |
| M8a | **V8 Heap Sandbox 绕过** | 突破引擎内堆沙箱并演示**沙箱外写**（非 OS 沙箱）。必须复现于 `--run-as-sandbox-security-poc`，标题标 `[V8 Sandbox Bypass]` | OS 沙箱逃逸（P3）；**沙箱外只读访问**（INV21）；V8 Experimental 专属 | 网页 | 沙箱外写 → **M10**；只读 → **INV21** |
| M9a | **MiraclePtr / PartitionAlloc 护栏绕过** | 绕过 BRP 引用计数或隔离区护栏，使 `PROTECTED` UAF 在发布版达成二阶原语（受控写或 IP 控制） | 直接把 `PROTECTED` 崩溃当普通 UAF 报；未成二阶原语的纯 DoS 挂起 | 网页或已沦陷 renderer | 按可演示实害定级（常 S1 / S2）；VRP 走 MiraclePtr Bypass 专项（`vrp-rules.md` §8） |

ASAN：renderer 里的 READ 除非明确是小尺寸读，否则按 WRITE 处理。

---

## 3. Web 平台、源与隔离（W）

| ID | 类型 | 定义 | 不是什么 | 路径 | 条款倾向 |
|----|------|------|----------|------|----------|
| W1 | **通用 XSS / 完全 SOP 绕过** | 在任意源上下文执行脚本 | 站点自己的 XSS（站点洞，不是 Chrome）；被 process lock 阻断的绕过 | 网页 | **H9** |
| W2 | **Site Isolation：错进程** | 跨站执行上下文共享同一 renderer 或提交到隔离不足进程 | 同站多页面同进程（预期） | 网页 | **H10** |
| W3 | **Site Isolation：跨站 / 跨分区数据与边界** | 跨站、跨 `StoragePartition` 或跨 Profile 数据泄露（含 Blob UUID / `:visited` salt）、跨源输入注入/拦截、renderer 拿扩展或 WebUI 能力、Gaia OAuth2 token 泄露 | 仅公开资源；隐私指纹；已沦陷 renderer 绕进程内隐私特性（INV23） | 网页或已沦陷 renderer | **H11 / H16 / H17 / H18**；无直接读的侧信道/FrameToken → **L20** |
| W4 | **有前提的 SOP 绕过** | 绕过 SOP 但页面须满足多项前提 | 无前提 UXSS | 网页 | **M6** |
| W5 | **HSTS 绕过** | 绕过 HSTS 升级/锁定 | 预加载列表尚未同步（INV13） | 网页 | **M5** |
| W6 | **安全插页绕过** | 任意页绕过恶意软件/证书插页 | Safe Browsing 尚未收录；**HTTPS-First Mode 插页绕过（INV22）** | 网页 | **M7** |
| W7 | **部分 CSP 绕过** | 极宽松 CSP 绕过，或范围极窄（需前提且非任意脚本）的绕过 | 通用 Strict CSP / TrustedTypes 绕过（W10） | 网页 | **L11** |
| W8 | **用户手势绕过** | 无已沦陷 renderer 下绕过手势门控 | 缺失浏览器进程 user activation 校验（INV22）；复杂连点骗点（L18 / INV8） | 网页 | **L10** |
| W9 | **浏览历史推断** | 稳定读或推断历史，或无已沦陷 renderer 跨分区 `:visited` 泄露 | 指纹 / 隐私侧写；自链接 | 网页 | 完整历史 → **M8**；跨分区 `:visited` → **M14**；有限历史 → **L15** |
| W10 | **通用 / 缓解型 CSP·Strict CSP·TrustedTypes 绕过** | 通用绕过：仅需 parser-insert 元素且执行任意脚本（H9）；缓解型绕过：弱策略但非 `*`/`unsafe-inline`、非任意脚本或罕见前提（M15） | 极宽松或极受限绕过（W7 / L11）；站点自身 XSS | 网页 | 通用 → **H9**；有缓解 → **M15** |

站点自己的存储型/反射型 XSS **不是** Chrome 漏洞。XSSAuditor 已移除，绕过 XSS 过滤器不是安全洞。

---

## 4. Mojo、IPC 与已沦陷 renderer（I）

| ID | 类型 | 定义 | 不是什么 | 路径 | 条款倾向 |
|----|------|------|----------|------|----------|
| I1 | **Browser-side Mojo 可利用损坏** | 合法已沦陷 renderer 经 Mojo 打到 browser 可利用崩溃/损坏 | 仅安全 CHECK / `ReportBadMessage`；须再叠未证明洞；仅破坏 `ipcz` 共享内存（INV22） | 已沦陷 renderer | **H4 / H8** |
| I2 | **高权进程受控读写** | 经官方 `--vrp-flags`（`vrp-flag.json`）证明对 browser / GPU / network 的受控 r/w | 理论「可能读到」；非 `--vrp-flags` 的自定义控制证明不享 VRP 受控读写档 | 已沦陷 renderer | ≥16B 读 → **H5**；完整出沙箱链 → C3 |
| I3 | **错误导出 Mojo / 句柄 / 特权导航** | 把不该给 renderer 的接口、句柄、能力授出，或经 IPC 导航到 `chrome://` / `file://` | 该接口本就对 renderer 开放；未列入 `compromised-renderers.md` 的约束缺失 | 已沦陷 renderer | 拿扩展/WebUI 能力 → **H17**；导航特权 URL → **M12**；半链不报 |
| I4 | **utility / 服务进程 Mojo** | 已沙箱 utility 被打穿 | 未沙箱 utility 且网页直达 | 按该服务 `ServiceSandbox` | 沙箱内 → P2（共享敏感服务 → H15）；未沙箱网页直达 → P1 |

用 MojoJS 模拟已沦陷 renderer 是官方路径。不得用自定义 harness 改 chrome 二进制来「证明」逃逸；特权进程仅允许加 `Sleep()` / `PostDelayedTask` 拉宽已有竞态窗口（见 `repro-contract.md`）。

---

## 5. UX、地址栏与权限表面（U）

| ID | 类型 | 定义 | 不是什么 | 路径 | 条款倾向 |
|----|------|------|----------|------|----------|
| U1 | **地址栏源完全可控** | 攻击者完全控制 omnibox 显示的源，且欺骗页**可交互** | 只能显示某些 URL；用户自输入未提交 URL；不可交互页 | 网页 / 已沦陷 renderer | 网页直达 → **H12**；已沦陷 renderer → **M16** |
| U2 | **有限地址栏欺骗** | 只能显示部分 URL，或另有明显缓解 | 完全控制源 | 网页 | **L13** |
| U3 | **权限/安装源欺骗** | 让理性用户把安全决策归错源（权限、装扩展） | 骗复制、骗下载、骗点无安全后果的控件、**打印页眉/页脚截断** | 网页 | 能证安全决策错误 → High 向（H12 同类）或按实害；否则 **INV11** |
| U4 | **画到浏览器 UI 上** | 网页内容覆盖浏览器铬（chrome UI） | 仅页内画布 | 网页 | **L8** |
| U5 | **其它表面 UI 欺骗** | 非 omnibox、非站点信息面板（含已沦陷 renderer 经 IPC 改次级原生 UI 字符串如文件选择器标题） | 无安全决策；打印页眉/页脚（INV11） | 网页或已沦陷 renderer | **L14**；警告被挡住 → **L16**；分栏对话框 → **L17** |
| U6 | **Clickjacking / enterjacking** | 连点、按住键骗过浏览器安全控件 | 复杂手势 / 多重前提 | 网页 | **L18**；复杂手势 → **INV8** |
| U7 | **历史 / 有限信息 UX** | 见 W9 | 指纹 | 网页 | M8 / M14 / L15 |

FAQ：UI 欺骗只有「野外已用来骗人」或「能让理性用户做错**安全决策**」才算安全洞。骗复制、骗下载（下载本身非安全决策）、骗导航、打印页眉/页脚截断，默认不是（INV11）。

---

## 6. 扩展、企业与本地组件（E）

| ID | 类型 | 定义 | 不是什么 | 路径 | 条款倾向 |
|----|------|------|----------|------|----------|
| E1 | **特定扩展才触发的内存破坏** | 必须安装某一扩展 | 所有用户默认可达 | 扩展 | **M2** |
| E2 | **debugger 权限扩展触发 browser 损坏** | 扩展已有 debugger 权限 | 普通扩展 | 扩展 | **L6** |
| E3 | **有限扩展权限绕过** | 扩展拿到略超授权的能力，未到任意代码/任意源 | UXSS、出沙箱 | 扩展 / 网页 | **L12** |
| E4 | **企业策略对终端用户可绕** | 桌面端用户绕过已托管策略 | ChromeOS 本机绕策略；策略实现把本机提到 SYSTEM | 本机用户 | 桌面 **INV15**；ChromeOS 另判 |
| E5 | **更新器 / 提升权限组件提权** | Chrome 组件在标准安装下无前提系统提权 | 已用管理员跑 Chrome | 本地 | **H13** |
| E6 | **DevTools / CDP 内存破坏** | 经 CDP 最小交互（如开 DevTools）触发 browser / DevTools renderer / V8 Inspector 损坏 | 复杂手动 UI 步骤或假设已连 CDP（L19）；对自己文档执行脚本（INV16） | 网页 + 最小交互 | **H14**；复杂步骤/已连 CDP → **L19** |

---

## 7. 文件、下载与 Web 应用权限（F）

| ID | 类型 | 定义 | 不是什么 | 路径 | 条款倾向 |
|----|------|------|----------|------|----------|
| F1 | **网页读任意本地文件** | 网页内容读到任意本地路径 | 用户主动点选敏感路径（INV14） | 网页 | **C4** |
| F2 | **危险文件类型策略 / 来源标记缺口** | 无需任何用户打开文件即可沦陷的新类型未进策略，或下载绕过 Mark of the Web / 创建符号链接 | 「下了个 exe 没标红」本身 | 网页 | 能证零交互沦陷或绕过下载保护再评；否则非安全 |
| F3 | **手势劫持骗授权/下载** | 夺用户手势骗过权限或下载确认 | 单纯下载 | 网页 | 看是否构成安全决策；复杂手势 → INV8 |
| F4 | **Web 应用 / PWA 权限能力升级与 FSA 机制绕过** | 已安装 PWA / File Handling 静默授予超出用户同意范围的持久化读写权限（如「打开」授权直接落成可写且跳过 `ConfirmSensitive`），或绕过 FSA blocklist 校验机制本身 | 用户在文件选择器中明确选中敏感路径或未收录三方 IDE/项目配置（INV14） | 已安装 PWA / 网页 | 静默写权越权 → **M17**；FSA blocklist 机制绕过 → **L22** |

---

## 8. GPU、着色器、WebNN 与媒体（G）

| ID | 类型 | 定义 | 不是什么 | 路径 | 条款倾向 |
|----|------|------|----------|------|----------|
| G1 | **未沙箱 GPU（网页直达）** | 网页不经 renderer 沦陷打到未沙箱 GPU（Android / Linux X11） | 已沙箱 GPU | 网页 | **C2** |
| G2 | **已沙箱 GPU ACE** | GPU 进程已沙箱时的内存破坏（含 ChromeOS / 桌面硬件编解码） | 仅 Metal 编译器 | 网页 | **H3** |
| G3 | **独立沙箱 Metal 着色器编译器** | 只存在于 `MTLCompiler`、仅 macOS | GPU 进程本体 | 网页 | **M4** |
| G4 | **tint ICE** | tint 主动 Internal Compiler Error 并退出 | 后续内存破坏 | 网页 | **INV6** |
| G5 | **媒体 / 捕获进程** | 未沙箱 Video Capture | 已沙箱 utility | 网页或已沦陷 renderer | 按该平台沙箱：直达未沙箱 → P1；已沙箱 → P2 / P3 |
| G6 | **GPU / 媒体驱动规避补丁绕过与传参不一致** | 既有 ANGLE / GPU workaround 遗漏新 API 入口，或 Chromium（如 WebCodecs / VAAPI）构造参数违反驱动不变量导致用户态 GPU / 媒体驱动内存破坏 | 纯上游驱动漏洞且出货 Chrome 不可达 | 网页 | 按所在平台 GPU 沙箱定 **C2（未沙箱）** 或 **H3（已沙箱）**；外部驱动须平行上报上游厂商（`vrp-rules.md` §2） |
| G7 | **WebNN 编译进程漏洞** | 局限于 Windows 独立沙箱 `kWebNNModelCompilation` 编译进程，且 `webnn::IsWebNNUnsafe()` 为 `false` | macOS `DARWIN_USER_TEMP_DIR` 文件操作（INV24）；未启用沙箱编译进程配置 | 网页 | **M11**（资格见 `asset-scope.md`） |

SwiftShader 已弃用、仅测试（4 个旗标均禁，走 INV25）。

---

## 9. 网络栈、会话绑定与导航（N）

| ID | 类型 | 定义 | 不是什么 | 路径 | 条款倾向 |
|----|------|------|----------|------|----------|
| N1 | **未沙箱 Network 进程损坏** | Android / Windows / Linux 上 network 未沙箱 | macOS / Fuchsia 已沙箱（注：macOS 迁出前 `DIR_USER_DATA` 非边界，INV24） | 网页直达 → **C1**；已沦陷 renderer → **H4** | **C1** / **H4** |
| N2 | **HSTS / 插页 / 导航安全** | 见 W5 / W6，及绕过 LNA 访问本地网络 | 列表未同步（INV13）；HTTPS-First Mode 插页（INV22） | 网页 | M5 / M7 / **L21** |
| N3 | **观察到 NTLMv2 响应本身** | 仅捕获 NTLMv2 认证响应 | 绕过 `AuthServerAllowlist` 或源边界 | 网页 | 仅捕获 → **INV18** |
| N4 | **网络层会话凭据绑定边界（DBSC / SameSite）** | DBSC 异步密钥恢复 TOCTOU 或跨源会话键冲突导致受害者设备绑定密钥签出攻击者可重放凭证；绕过 Site Isolation 的 SameSite cookie 保护 | 纯隐私 Cookie 阻塞或 3PCB（INV23） | 网页 / 同站异源 | SameSite 绕过 → **M13**；DBSC 凭据越权 → **M17**（无额外链前提且跨源直读 → H11） |

---

## 10. Chrome 内 AI / Gemini（A）

必须将 **提示词与代理安全面（A1–A3）** 与 **端侧 AI 原生 C++ 内存安全面（A4）** 拆开处理。Chrome 不把误导、未对齐、不安全的**模型输出本身**当漏洞；细则见 `vrp-rules.md` §7。

| ID | 类型 | 定义 | 不是什么 | 路径 | 条款倾向 |
|----|------|------|----------|------|----------|
| A1 | **Rogue Actions** | 间接触发，未确认即改受害者账号/数据，有安全后果（未预期付款、删号、实质性损坏） | 自己会话越狱、让模型说脏话/违法内容 | 网页 → AI 表面 | 按可演示实害定级（常 High 向）；`vrp_eligible` 另判 |
| A2 | **敏感数据外带** | 把受害者 SPII/PII/跨站敏感数据送到攻击者可控处，且无有效确认 | 系统提示词套话、无敏感数据的 preamble | 网页 → AI 表面 | 按数据边界（常 High / Medium）；仅套话 → **INV19** |
| A3 | **AI 表面 XSS** | 可信 AI UI 上下文执行脚本（须消毒失败的演示） | 用 DevTools 往可信面硬塞代码 | 网页 | 按 W1 / H9；DevTools 硬塞 → INV16 |
| A4 | **端侧 AI / Prompt API 原生内存安全** | `chrome/browser/ai/`、`components/optimization_guide/` 或 On-Device Model Execution 进程中的 UAF / OOB / 同步回调析构内存破坏 | 提示词越狱/幻觉（INV19） | 网页 / 旗标功能 | 落 browser → **M1a / C1 / H6**；落跨站共享沙箱服务 → **H15**；落未沙箱端侧模型进程 → **C1**。注意：若 PoC 补丁模拟从未下发的模型配置，VRP 面板会按缓解降奖（ADJ7） |

越狱、幻觉、对齐、拷贝粘贴提示词、仅控制输出措辞、不可见页面内容仅影响输出、点了才泄露的链接 → **INV19**。后端滥用走 Google Abuse / Google VRP。  
A1 / A2 不得自造条款号：`severity_rule` 填最接近的已有实害条款（跨源/账号 → `H9` / `H11` 向；有限敏感数据 → `M17` 向），并写 `chrome_class: A1|A2`。

---

## 11. 与机理类型的映射

| Chrome 类型（例） | 优先 `vuln_type` |
|-------------------|------------------|
| P1–P3、P6、M1a–M3a、M8a–M9a、G1–G2、G6–G7、I1–I2、E6、A4 的内存破坏 / ACE | `rce` |
| W1–W4、W7、W10、U1 源冒充、F4 权限越权、N4 会话凭据混淆 | `authz` |
| F1、任意本地文件 | `file-access` |
| 受控跨进程读、历史、未初始化泄露 | `secrets` 少见；多仍 `rce`（利用原语）或 `authz`（跨源数据） |
| Mojo 反序列化 / 句柄 | `deserialization` 或 `rce` / `authz` 按实害 |
| 命令/表达式进引擎 | `injection` 或 `rce` |
| 扩展密钥、同步令牌、Gaia OAuth2 token 外带 | `secrets` |
| A1 Rogue Actions / A2 敏感数据外带 | `ai-agent`（或按实害写 `authz` / `secrets`） |
| A3 AI 表面 XSS | `authz`（同 W1） |

现象跨类时：按 **最终可演示影响** 选一类主类型，rationale 注明次要类。

---

## 12. 挖掘优先级（浏览器通用）

```
P0 网页直达未沙箱高权：browser、Android/Linux X11 GPU（含 ANGLE workaround 绕过）、Win/Linux/Android network、任意本地文件
P1 沙箱内 ACE 与源边界：V8 / Blink / 已沙箱 GPU（含 VAAPI/WebCodecs 传参校验）/ 跨站共享沙箱服务；UXSS / 通用 Strict CSP 绕过 / Site Isolation / CDP 最小交互
P2 已沦陷 web renderer → 逃逸 / ≥16B 受控读 / 内核；MiraclePtr 护栏绕过
P3 V8 堆沙箱写绕过；AI Rogue Actions / 敏感数据外带 / 端侧 AI 原生内存安全；PWA 写权越权 / DBSC 凭据混淆 / 缓解型 CSP 绕过 / 完整历史 / HSTS / 插页 / Metal·WebNN 编译器
P4 低危原语：OOB 读、部分 CSP、弱沙箱、LNA、FSA blocklist 机制绕过、有限 UX 骗（对内可报，不进 Chrome VRP）
P5 非安全：DoS / CHECK / SBXCHECK / libc++ 越界、MiraclePtr PROTECTED、V8 堆沙箱只读、物理本机、隐私指纹、打印页眉截断、测试二进制、禁用旗标、AI 越狱/幻觉
```

---

## 13. 一票否决（浏览器向速查）

| 情况 | 处理 |
|------|------|
| MiraclePtr Status: `PROTECTED`（`NEEDS MANUAL ANALYSIS` 须人工复核） | INV1 |
| 仅悬空指针检测、未解引用 | INV2 |
| 标签页崩溃 / `CHECK` / `SBXCHECK` / `UNREACHABLE` / `ReportBadMessage` / 非 V8 `DCHECK` / 纯 DoS | INV3 |
| 空指针且固定偏移 ≤32KB | INV4 |
| 普通栈溢出（没跳过 guard page） | INV5 |
| `libc++` 容器越界（`__libcpp_verbose_abort`）或 `base::span` 越界 | INV20 |
| V8 堆沙箱只读绕过、无利用 `_Hole` 泄露、不支持 `%` 原生调用、未过 `--run-as-security-poc` 的 `d8` | INV21 |
| 仅破坏 `ipcz` 共享内存 / 缺 browser user activation / HTTPS-First Mode 插页 / 已知 UUID 访 Blob | INV22 |
| 已沦陷 renderer 绕 Fenced Frames / 3PCB / Privacy Sandbox / BFCache / Prerender | INV23 |
| Linux X11 GPU→browser / macOS `DIR_USER_DATA` 或 `DARWIN_USER_TEMP_DIR` 已知非边界 | INV24 |
| 6 个关沙箱旗标 / 4 个 SwiftShader 旗标 / `is_debug=true` / ASAN+DCHECK 混编 / `LD_PRELOAD` / 纯缺纵深无具体洞 | INV25 |
| 物理本机 / 同用户已控 / 预先落盘文件 / 不合理交互 / 假定非攻击者进程沦陷 | INV7 / INV8 |
| 站点自己的 XSS / 打印页眉页脚截断 / 隐私指纹 / 测试二进制 / AI 越狱幻觉 | INV9–INV12 / INV19 |
| 必须再叠一个未证明洞 | 按已证单洞；链不完整不抬 C3 |
| V8 Experimental / 未满 7 天 HEAD / S3 低危 当 VRP 赏金项 | `vrp_eligible: false`；仍可对内定级 |
