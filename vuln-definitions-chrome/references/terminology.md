# 术语与威胁模型（官方口径）

本文件对齐 Chromium [Severity Guidelines](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/severity-guidelines.md)、[Security FAQ](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/faq.md) 与 [Security for Agents](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/security-for-agents.md)（对照日 2026-12-16）。  
定级时先核组件 `SECURITY.md`，再认清 **攻击者是谁** 和 **越过哪条边界**，随后打开 `severity-levels.md`。

| 术语 | 定义 | 挖掘时的含义 |
|------|------|--------------|
| **网页内容（web content）** | 不可信网页 / 远程内容，用户浏览即可触达 | 主攻击者模型；能从网页直达未沙箱高权进程 → 严重向 |
| **已沦陷 renderer** | 攻击者已在**可加载攻击者自有内容的渲染进程**（web renderer 或 `chrome-untrusted://`）内执行任意代码（可用 MojoJS 模拟） | 沙箱逃逸、跨进程受控读写的合法**前提**；不得假设 spare renderer、error page、`chrome://` WebUI、DevTools、特殊源（Chrome Web Store）、component extension 或第三方默认搜索引擎进程已沦陷 |
| **浏览器进程（browser process）** | 未沙箱、持用户完整权限的主进程 | 网页直达的内存破坏 / 任意本地文件读 → Critical |
| **渲染进程（renderer）** | 沙箱内处理网页；含扩展页、PDF renderer | 其内任意代码执行是 High，不是 Critical；无敏感站点数据的受限上下文（sandboxed frames、PDF、MHTML subframe、error page）降两档（ADJ11） |
| **OS 沙箱逃逸** | 从 renderer（或其它沙箱）进入未沙箱高权进程或内核，拿到用户完整权限 | 单洞通常 High（前提是已沦陷 renderer）；完整利用链从网页出沙箱可以是 Critical（C3） |
| **Site Isolation** | 不同站点的执行上下文不得共享同一 renderer；跨站、跨 `StoragePartition`、跨 Profile 数据不得进错进程 | 违背 = High；**不是** OS 沙箱逃逸 |
| **同源策略（SOP）** | 网页只能以本源身份行事 | 完全绕过 / UXSS / 通用 CSP·Strict CSP·TrustedTypes 绕过 = High（H9） |
| **未沙箱 GPU / Network** | 该进程在**至少一种**出货平台上未沙箱（见 `process-sandbox.md`） | 网页直达其内存破坏按 Critical；仅从已沦陷 renderer 触发按 High |
| **MiraclePtr 三态** | ASAN 输出 `PROTECTED`（非安全，INV1）、`NEEDS MANUAL ANALYSIS`（按待定级安全漏洞跟进）、`NOT PROTECTED`（正常定级） | 须附完整 ASAN Status 段；不得将 `NEEDS MANUAL ANALYSIS` 提前判 INV1 |
| **Security-Impact_None** | 实验 / 未默开启 / 部分用户旗标 / 自研五仓暂缺 Chrome 可达证明 | **仍按本指南定级**，不走常规修复 SLO；官方写明不压 VRP 奖金，但补丁模拟未下发配置会被面板按缓解降奖 |
| **vrp_eligible** | 按 Chrome VRP 规则可投递领奖 | **不改** `severity`。S3、HEAD 落地未满约 7 天、排除旗标、报告质量不过 → `false` |
| **不合理交互** | 普通用户不会做、网页也很难说服其去做的操作 | 降成功能缺陷，不算安全漏洞（INV8） |
| **罕见但可能的交互** | 偶尔会发生，但非平均用户使用该功能的典型路径（如请求桌面版站点、拖拽文件到目标源、跨会话恢复） | 一般缓解：**降一档**（ADJ2） |
| **严重缓解（降两档）** | 非网页可达纯 UI（ADJ1）、必须关浏览器或毁 profile（ADJ3，**最高 Medium / S2**）、受限 renderer 上下文（ADJ11） | **降两档**；关浏览器 / 毁 profile 封顶 Medium（S2） |

## 攻击者模型（易混点）

| 场景 | 归类 | 说明 |
|------|------|------|
| 打开恶意网页 / 恶意广告 / 被 XSS 的站点 | **网页内容** | 主模型；0-click 或一次正常导航都算 |
| 恶意文件被 Chrome 默认处理器打开（PDF、媒体、PWA File Handling） | **网页内容（或等价远程内容）** | 用户一次打开文件在威胁模型内；静默超出同意范围的持久化写权属边界绕过（M17） |
| MojoJS / renderer 补丁模拟已控 web renderer 或 `chrome-untrusted://` | **已沦陷 renderer** | 官方承认的逃逸前提；**不得**假设 spare renderer、error page、`chrome://` WebUI、DevTools、Chrome Web Store、component extension、3P 默认搜索引擎进程已沦陷 |
| 已安装的恶意扩展（普通用户可装的商店扩展） | **扩展前提** | 常降档（M2）；带 debugger 权限更低（L6） |
| 本机已登录的同一 OS 用户、投放 DLL、改 PATH、预先落盘文件 | **物理本机 / 同用户已控** | **不在威胁模型**（INV7） |
| 企业策略管理员在已托管设备上 | **特权本机** | 桌面端用户绕过企业策略通常非安全洞（INV15）；ChromeOS 本机绕策略另判 |
| Chrome for Testing / `chrome-headless-shell` | **测试发行版** | 不自动更新；只应用可信内容，不当生产浏览器（INV12） |

> 「已沦陷 web renderer」是官方写进 High 档的**合法前提**。  
> 「再叠一个未证明的第二个洞才能出沙箱」则是链不完整，按已证明的单洞定级。

## `compromised-renderers.md` 契约与进程隔离边界

1. **`compromised-renderers.md` 为权威边界清单**：文档明确禁止已沦陷 renderer 执行的行为（如伪造 `Sec-Fetch-Site` 或 `Origin` 请求头），绕过即属安全漏洞。文档未禁止的行为（如允许任意 `Referer`），不得当作安全漏洞；文档本身是否漏记属于人工架构决策，Agent **不得**为此起单。
2. **安全边界 vs 隐私特性**：`content::StoragePartition` 是浏览器强制执行的安全边界（跨分区泄露走 H11）。Privacy Sandbox 存储分区、Fenced Frames、Third-Party Cookie Blocking、`:visited` 顶级站点分区、Client Hints、BFCache、Prerender、Safe Browsing 对已沦陷 renderer **不是**进程隔离边界（走 INV23）。

## 两条边界（不要混）

| 边界 | 破了通常是 | 不是 |
|------|------------|------|
| **站点隔离 / 源** | High（UXSS、通用 CSP 绕过、跨站同进程、跨站/跨 StoragePartition 数据） | 不是出沙箱、不是读任意本地文件 |
| **OS 进程沙箱** | 网页直达未沙箱高权 → Critical；已沦陷 renderer 再逃 → High | `<iframe sandbox>`、CSP sandbox、V8 Heap Sandbox（M10）不是 OS 进程沙箱 |

`//content` 口径：逃出 `<iframe sandbox>` 或 CSP sandbox 是 **源 / Site Isolation** 问题，不是 host OS 沙箱逃逸。

## 常见判定速记

- **网页内容 + 未沙箱高权进程（browser / Android·Linux X11 GPU / Win·Linux·Android network）内存破坏 / 任意本地文件** → 严重（S0）
- **沙箱内（renderer / V8 / 已沙箱 GPU / 跨站共享沙箱服务）任意代码** → 高危（S1）
- **已沦陷 web renderer + 高权进程内存破坏或 ≥16 字节受控读** → 高危（S1）
- **Site Isolation / UXSS / 通用 CSP·TrustedTypes 绕过 / 可交互地址栏源完全可控** → 高危（S1）
- **V8 堆沙箱写绕过 / 关浏览器封顶 / 有缓解 CSP 绕过 / PWA 写权越权 / DBSC 凭据混淆 / 完整历史** → 中危（S2）
- **MiraclePtr PROTECTED / `libc++` 越界 / V8 堆沙箱只读 / 纯 DoS / 打印页眉截断 / 不合理交互** → 非安全（INV）
- **只影响部分用户（仅 Linux、仅开了无障碍）** → **不降档**（ADJ8）
