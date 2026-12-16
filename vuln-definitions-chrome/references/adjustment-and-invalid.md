# 级别调整与非安全条款

定级后必须过本文件：命中调整条款 → 下调；命中无效条款 → 直接停。  
口径：Severity Guidelines 文首缓解规则 + Security FAQ + `security-for-agents.md` + [Chrome VRP Rules](https://bughunters.google.com/about/rules/chrome-friends/chrome-vulnerability-reward-program-rules) / VRP FAQ 的范围排除（对照日 2026-12-16）。  
赏金资格细则见 `vrp-rules.md`，不得用奖金表改档。

---

## 一、级别调整（官方缓解）

官方将缓解分为 **一般缓解（降一档）** 与 **严重缓解（降两档）**；下列 ADJ 条款按档位方向标明：

| # | 条款 | 降档幅度与语义 | 实战处理 |
|---|------|----------------|----------|
| ADJ1 | **非网页可达，只靠直接 UI 操作触发** | **严重缓解：降两档**（无网页或远程内容路径） | 降两档；纯本机点击且无网页入口 → 常出威胁模型 |
| ADJ2 | **罕见或不太可能的用户交互** | **一般缓解：降一档**（非平均用户典型路径，如点「请求桌面版站点」、拖拽文件到受害源、跨会话恢复） | **默认降一档** |
| ADJ3 | **必须毁掉 profile 或关掉浏览器** | **严重缓解：降两档，且最高 Medium（S2）** | 以此为前提的漏洞 **封顶 Medium（S2）**；叠加其它缓解再降至 L4 / L5 |
| ADJ4 | **MiraclePtr 保护状态** | `PROTECTED` → **直接非安全（INV1）**；`NEEDS MANUAL ANALYSIS` → **不降档，按待定级安全漏洞跟进** | ASAN 必须附完整 MiraclePtr Status 段；若复核确认受保护则转功能缺陷 |
| ADJ5 | **本应更高，但前提极端** | 特定扩展、非标准旗标、debugger 权限、特定手势 | 落到 M2 / M3 / L3 / L6，不得留在 C / H |
| ADJ6 | **独立沙箱 Metal 着色器编译器** | 只打到 macOS `MTLCompiler` | 本应 High → **Medium（M4）** |
| ADJ7 | **Security-Impact_None** | 实验、原型、未默开启、部分用户旗标、或 Chromium 自研五仓暂缺 Chrome 可达证明 | **仍定级**；不走 30/60 天 SLO；出货前须修；若 PoC 补丁模拟从未下发配置，VRP 面板会按缓解降奖 |
| ADJ8 | **只影响部分用户** | 仅 Linux、仅开了无障碍 | **不降档**（官方反例：不是缓解） |
| ADJ9 | **链上的单洞** | 完整出沙箱链可以是 Critical（C3） | 单洞按自身档；不得每环都标 C3 |
| ADJ10 | **野外利用 / 武器化** | 正在被打 | **不改档**，只把修复优先级提到 P0 / 7 天 |
| ADJ11 | **受限 renderer 上下文** | **严重缓解：降两档**（sandboxed frames、PDF 进程、MHTML subframe、error page 进程，本身无敏感站点数据） | 降两档；若原为跨源/信息泄露类则先核是否存在真实 privilege delta |

**命中判定**：新发现先自查是否踩中缓解；踩中 → 降档或改 INV，写明条款号。

### 交互：常见 vs 罕见 vs 不合理

| 交互 | 处理 |
|------|------|
| 授予一项常见权限、普通点击导航 | **常见**，可支撑 H6 / C1 |
| 偶尔会发生、但非该功能典型路径（如请求桌面版站点、拖文件到目标源、跨会话恢复） | **罕见** → ADJ2 降一档 |
| 普通用户不会做、网页也劝不动 | **不合理** → INV8，功能缺陷 |
| 必须先关浏览器 / 毁掉 profile | **严重缓解** → ADJ3，降两档且封顶 Medium（S2） |
| 连点、按住键的 clickjacking | 仍是 L18；再复杂 → INV8 |

---

## 二、无效 / 非安全（命中即停）

| # | 条款 | 实战处理 |
|---|------|----------|
| INV1 | **MiraclePtr PROTECTED** | 转功能缺陷；ASAN 须带完整 Status 段（`NEEDS MANUAL ANALYSIS` 不走本条，须人工复核） |
| INV2 | **仅检出悬空指针、未解引用损坏** | 须在关闭 `enable_dangling_raw_ptr_checks` / `PartitionAllocDanglingPtr` 专用旗标的 ASAN 下崩溃才算漏洞 |
| INV3 | **纯 DoS / 安全崩溃 / 稳定性** | 标签页崩、`CHECK`、`SBXCHECK`、`UNREACHABLE`、`mojo::ReportBadMessage()`、非 V8 `DCHECK`、Crashpad 管道阻塞挂起、资源耗尽 → 滥用/稳定性缺陷，不是安全漏洞 |
| INV4 | **空指针 + 一致的小固定偏移** | ≤32KB（官方「NULL page」）不当漏洞；大于 32KB 或偏移可控 → 仍定级 |
| INV5 | **普通栈溢出** | guard page 视为不可利用（=DoS）；能跳过 guard（超大帧 / 可控 `alloca` / VLA）才定级 |
| INV6 | **tint ICE** | 编译器主动失败并退出、无着色器输出 → 非安全 |
| INV7 | **物理本机 / 同 OS 用户已控 / 已中毒机器 / 预先落盘文件** | 投放 DLL、hook、改 PATH、调试端口敞开、需攻击者先在本地落盘文件 → 不在威胁模型 |
| INV8 | **不合理交互** | 见上表；复杂 clickjacking 手势也走这里 |
| INV9 | **隐私 / 指纹 / Incognito** | 隐私组当功能缺陷；不是安全 VRP |
| INV10 | **站点自身 XSS / XSS 过滤器绕过** | XSSAuditor 已删；站点洞不是 Chrome 洞 |
| INV11 | **无安全决策或非安全 UI 表面的欺骗** | 骗复制、骗下载（下载本身非安全决策）、骗导航、**打印页眉/页脚 URL 截断**；理性用户不会做错安全决策 |
| INV12 | **测试二进制 / 测试发行版 / 源码测试项** | `unit_tests` / `browser_tests`；CfT / `chrome-headless-shell` 打不可信网；直接调用内部 C++ 方法或加测试 observer 的 PoC |
| INV13 | **Safe Browsing 尚未收录 / 预加载列表未同步** | 功能延迟，不是漏洞；插页被绕过才走 M7 |
| INV14 | **FSA blocklist 用户主动点选或未收录三方配置** | 用户在文件选择器中主动选中敏感路径，或目标为未列入黑名单的第三方 IDE / 构建工具 / 项目配置（如 `.vscode`、`.idea`、`.envrc`、`.cargo`、`.mvn`）→ 非安全；若真实绕过 FSA blocklist 校验机制本身则走 **L22** |
| INV15 | **企业策略被本机用户绕过** | FAQ：桌面默认不构成安全漏洞（ChromeOS 本机绕策略、或策略实现把本机提到 SYSTEM 时另判） |
| INV16 | **javascript: / DevTools / 书签脚本 / 远程调试已连** | 用户对自己文档执行脚本，或假设已连远程调试协议，不是漏洞 |
| INV17 | **仅理论、无 PoC** | VRP：静态分析猜想且无演示 → 不可复现 / WontFix |
| INV18 | **其它应属非安全** | 兜底：时序侧信道多数走隐私；仅观察到 NTLMv2 响应本身（除非绕过 AuthServerAllowlist 或源边界）；中键/右键新标签页不继承 CSP/Sandbox |
| INV19 | **AI 越狱 / 幻觉 / 对齐 / 仅系统提示词** | 模型输出不当、自己会话越狱、拷贝粘贴提示词、仅 preamble 泄露、不可见内容仅改输出措辞、点了才泄露的链接 → 产品反馈或 Google Abuse/VRP，不是 Chrome 安全洞。间接触发未确认有害动作或敏感数据外带才定级（A1 / A2）；原生 C++ 内存破坏走 A4，不走本条 |
| INV20 | **`libc++` 容器越界与 `base::span` 越界** | 命中 `__libcpp_verbose_abort` 或 `base::span` 发布版边界中止均为安全崩溃 → 功能缺陷 |
| INV21 | **V8 非安全形态与不合规 `d8` 复现** | V8 堆沙箱只读绕过、无利用的 `_Hole` 哨兵泄露、不支持的 `%` 原生语法调用、`d8 --enable-inspector`（须改用 `inspector-test`）、以及加 `--run-as-security-poc`（或 `--run-as-sandbox-security-poc`）后不复现的 `d8` 报告 |
| INV22 | **非安全边界缺失与功能豁免** | 仅破坏或 ASAN-poison `ipcz` 共享内存（`NodeLinkMemory`）未影响对端私有内存；缺失浏览器进程 user activation 校验；renderer 侧 Permissions Policy 信任与 worker 校验缺失；已知 UUID 访问 Blob；HTTPS-First Mode 插页绕过 |
| INV23 | **已沦陷 renderer 绕过进程内隐私或生命周期特性** | 绕过 Fenced Frames、Privacy Sandbox 存储分区、Third-Party Cookie Blocking、`:visited` 顶级站点分区、Client Hints、BFCache、Prerender 或 Safe Browsing（非进程隔离边界） |
| INV24 | **已知平台非隔离边界与外部 App 缺陷** | Linux X11 下已沦陷 GPU 经 X11 攻击浏览器；macOS `kNetwork`（`kTriggerNetworkDataMigration` 默开前）写 `DIR_USER_DATA`；macOS `kWebNNModelCompilation` 写 `DARWIN_USER_TEMP_DIR`；网页经 Android Intent 唤起外部 App 或外部 App 自身漏洞 |
| INV25 | **禁用构建/运行旗标或纯纵深缺口** | 复现依赖 6 个关沙箱旗标、4 个 SwiftShader 旗标、`--single-process`、`*unsafe*` 旗标、`is_debug=true`、ASAN 混开 `dcheck_always_on=true`、`LD_PRELOAD` 模拟已沦陷 renderer，或仅指出缺少纵深缓解但无具体触发漏洞 |

**复现硬门槛**：出货通道（Stable / Beta / Dev）+ 默认可达或已出货给部分用户的配置；内存安全须 **符号化 ASAN**（含 MiraclePtr Status，关闭 `dcheck_always_on`）。  
只在 Canary / 落地未满约 7 天的 HEAD 新代码上成立 → `vrp_eligible: false`，定级可记但对内。

---

## 三、强前提迁出清单

以下任一成立，视为「强前提」，不进可报队列，按非安全或降到已证影响：

| 类型 | 例子 |
|------|------|
| 身份前提 | 必须已是同一 OS 用户、已 root、已装恶意 DLL、或假设了不得沦陷的进程（spare renderer / `chrome://` WebUI / DevTools / 扩展商店 / component extension / 3P 搜索引擎） |
| 链式前提 | 必须再叠一个未证明的 renderer RCE 才谈 C3（已沦陷 web renderer 本身是合法前提） |
| 环境前提 | 6 个关沙箱旗标、4 个 SwiftShader 旗标、`--single-process`、unsafe 警告旗标、`is_debug=true`、ASAN+DCHECK 混编、仅测试二进制 |
| 场景过窄 | 不合理交互、必须毁掉 profile 且还很难触发（L4）、仅在模拟从未下发配置下触发 |
| 缓解后不可利用 | MiraclePtr `PROTECTED`、`libc++` / `base::span` 安全中止 |
| 证据未闭合 | 无符号化 ASAN；只写「可能损坏」；仅 `d8` 或关 `v8_enable_sandbox` 宣称 Chrome RCE |
| 版本前提 | 仅未出货 HEAD（未满 7 天）、现网 Stable 已修 |
| 公知测试资产 | 公开测试私钥（如 AOSP 测试钥）或 Chromium 公开 `debug.keystore` 约定（仅卫生备忘，非安全漏洞） |
| 纵深与对称性备忘 | 仅 TODO 注释、seccomp 策略偏宽、或缺失未列于 `compromised-renderers.md` 的约束，无可达输入或下游防线已阻断（`reportable: false`） |
| 算术数学封死 | 算术溢出/下溢/窄化触发下限超出内存或数量上界，或截断方向恒偏向安全端（`n mod 2³² ≤ n`） |

---

## 四、与 OH 插件条款的差异（避免串台）

| 点 | Chrome | OpenHarmony |
|----|--------|-------------|
| 第四档 | 低危 `low`（S3，不进 Chrome VRP） | 低危 `low` |
| 纯 DoS | **非安全**（INV3） | 远程临时 DoS 可高危；本地临时可低危 |
| 「本地 App」模型 | **不是**主模型（同用户本机走 INV7） | 普通三方 HAP 是合法本地模型 |
| 已沦陷 renderer | 合法 High 前提（限可加载攻击者内容的进程） | 无对应概念；二次洞常 ADJ4 |
| 只影响部分用户 | **不降档**（ADJ8） | 特定版本/非核心可 ADJ2 |
