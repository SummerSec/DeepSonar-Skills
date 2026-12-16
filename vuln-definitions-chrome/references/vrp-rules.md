# Chrome VRP 规则（赏金资格，不定级）

本文件对齐 Chrome Vulnerability Reward Program：**算不算计划资产、能不能投、报告够不够格、怎么申请复核**。  
**不定级。** 档位仍以 `severity-levels.md`（[Severity Guidelines](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/severity-guidelines.md)）为准；投递打包契约见 `repro-contract.md`。

**权威（实时以官网为准，对照日 2026-12-16）**：

| 用途 | URL |
|------|-----|
| 规则与奖金表 | https://bughunters.google.com/about/rules/chrome-friends/chrome-vulnerability-reward-program-rules （短链 https://g.co/chrome/vrp） |
| 投递入口 | https://bughunters.google.com/report/vrp → 选 **Chrome VRP**（直接打 Chromium tracker **已弃用**） |
| 习惯 / FAQ | https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/vrp-faq.md |
| Agent 审计规范 | https://chromium.googlesource.com/chromium/src/+/refs/heads/main/docs/security/security-for-agents.md |
| AI 是否安全洞 | https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/faq.md （AI Features） |
| 2026 规则演进 | 规则页 Summary Changelog（2026-04 移出 S3 并重构奖金表；2026-10 上调内存与非内存安全奖金并宣告全部 4 个 Full Chain 名额已发完） |

**纪律**：不得用奖金表或利用奖金抬 `severity`。金额会改，现场以规则页为准；下表只作资格与量级对照。  
**不写**武器化 exploit；完整链 / MiraclePtr bypass 奖金只记资格条件与名额状态，不写利用步骤。

---

## 1. 与本插件字段的关系

| 事项 | 看哪里 | 字段 |
|------|--------|------|
| 是不是安全漏洞、哪一档 | `severity-levels.md` + ADJ / INV | `severity` / `severity_rule` |
| 算不算 Chrome 浏览器资产 | `asset-scope.md` | `chrome_process` / `chrome_sandbox` |
| 能不能按 **Chrome VRP** 投递领奖 | **本文件** | `vrp_eligible` |
| 报告与复现产物怎么打包过自动门禁 | `repro-contract.md` + `gates.md` Gate R | — |

- **S3（`severity: low`）已自 2026-04 起移出 Chrome VRP 范围**：对内仍可写 `severity: low`、`reportable: true`，但 `vrp_eligible: false`。
- **S2（`severity: medium`）非内存安全漏洞**：自 2026-10 起，带明确修复的 S2 非内存安全漏洞具备 **$2,000 基线奖励** 资格。
- **`Security-Impact_None`**：未默开启 / 部分用户旗标 / 自研五仓暂缺可达证明，**仍定级**且官方写明原则上不压奖金；但若 PoC 依赖补丁模拟从未向用户下发的配置，面板会按理论缓解降奖。

---

## 2. 范围内（资格）

同时满足才标 `vrp_eligible: true`（再叠加 §4 报告质量与 `repro-contract.md`）：

1. **档位**：**Critical（S0）、High（S1）或 Medium（S2）**（S3 低危不在 VRP 范围内）。
2. **产品**：出货 Chrome / Chromium 浏览器（Windows / macOS / Linux / Android / iOS Chrome 自身代码，以及 **ChromeOS 与 Fuchsia 上的 Chrome 浏览器组件**）。**不是** ChromeOS 系统计划、**不是** Extensions VRP。
3. **通道**：影响活跃发布通道 **Stable / Beta / Dev**，且在 **HEAD** 仍可复现；满额奖励要求在最新 64 位 OS 与支持平台上复现。鼓励 bisect。
4. **可达与上游平行上报**：网页内容，或合法已沦陷 renderer（MojoJS）。出货路径上的三方库（PDFium / Skia / libxml / sqlite）与用户态 GPU/媒体驱动（Mesa / Mali / PowerVR / Intel iHD）须证明 **Chrome 走得到**；**属 Google 外部维护的项目/厂商驱动，必须由报告者平行上报上游**（未平行上报上游可能不享全额奖励；iOS 纯 WebKit 漏洞未报 Apple 无奖）。
5. **可复现与安全实害**：能在 Google 基础设施上稳定复现；内存安全须符号化 ASAN / MTE（含 MiraclePtr Status）或 `chrome://crashes` ID；安全实害见 `gates.md` Gate C。
6. **MiraclePtr 状态**：`NOT PROTECTED` 直接合格；`NEEDS MANUAL ANALYSIS` 按待定级安全漏洞跟进（若后续人工判定受保护则转功能缺陷且无奖）；`PROTECTED` 不在普通 UAF 范围内（仅走 §8 MiraclePtr Bypass 专项）。
7. **首次可行动报告**：最小化 PoC、步骤、符号化栈齐备才算「可行动」。内部工具在报告后 **7 天内**扫到 → 视为已知，无奖。
8. **负责任披露**：未向第三方（经纪商 / 非修复目的）私下披露，未在修复推送给用户前提前公开。

也可评、常标 `security_impact: none` 仍可具资格：

- 已推给部分用户的旗标 / 源试用 / 未默认功能（**例外**：V8 `--experimental` 专属）
- Chromium 自研五仓（ANGLE、BoringSSL、Dawn、V8、WebRTC）在满足对应 `SECURITY.md` 时的报告
- WebNN：仅当启用编译 utility 进程与沙箱 LiteRT 运行时（`webnn::IsWebNNUnsafe()` 返回 `false`）

---

## 3. 范围外 / 无奖（常见）

| 情况 | 本插件处理 |
|------|------------|
| **Low 严重度（S3）** | 仍可对内定级 `severity: low`；**`vrp_eligible: false`**（自 2026-04 移出计划） |
| HEAD / Trunk 落地未满约 **7 天** | 可对内定级；`vrp_eligible: false` |
| 只在 Canary / 本地自编译 / 测试二进制上成立 | 范围外或对内 |
| V8 `--experimental` 专属、SwiftShader、6 个关沙箱旗标、`--single-process`、含 `unsafe` 警告旗标、`is_debug=true`、ASAN+DCHECK 混编、`LD_PRELOAD` | `vrp_eligible: false`；禁用配置走 INV25 |
| WebNN 不满足 `webnn::IsWebNNUnsafe() == false`（未启沙箱编译进程与 LiteRT） | `vrp_eligible: false` |
| MiraclePtr `PROTECTED` | **非安全**（INV1）；绕过机制另走 §8，不得把 `PROTECTED` 当普通洞报 |
| 纯理论 / 静态分析无 PoC 演示 | 不可行动，WontFix，不占首报资格 |
| 站点自身 XSS、隐私指纹、物理本机、无安全决策 UI 欺骗（含打印页眉/页脚）、`libc++` 越界、V8 堆沙箱只读 | INV，不是 VRP |
| iOS 上 **仅 WebKit** 且未平行上报 Apple 的漏洞 | 不具 Chrome VRP 资格；应先报 Apple |
| ChromeOS 系统（登录、verified boot、`chronos`→root） | **ChromeOS VRP**（注意区分 ChromeOS 上的 Chrome 浏览器组件） |
| 扩展商店 / 扩展 API 专项 | **Chrome Extensions VRP** |
| 用 unittest / `browser_tests` / 自定义 harness / CDP 包一层当唯一证据 | 无奖；须 `chrome` / `d8` / `pdfium_test` / `inspector-test` + 独立 PoC 附件 |

面板对奖励有最终裁量；低于基线的报告降至 Below baseline（`$1,000`）或零奖，反复低质提交可封号。

---

## 4. 报告质量基线、披露周期与决策规则

投递打包细则见 [`repro-contract.md`](repro-contract.md)。核心硬规则：

- **Agent 报告规范**：使用 AI / Agent 辅助审计时，必须遵守 `security-for-agents.md` 与组件 `SECURITY.md`，附 **`repro.json`（v1）**，正文 **≤ 8,000 字符**、**剥离 CVSS**，投递前用 `vuln-report-check` 自检（不粘贴 checker 输出）。
- **短、单聚焦、扁平附件**：只写已证明的安全漏洞，不混写 UAF 与安全 CHECK；独立上传 `poc.html` / `index.html` / `poc.js` / `server.py`（仅 Python）/ `poc.mp4`（UI 类必附）；禁 zip/tar、禁外链、禁 Restricted 附件。
- **首报一次性完整**：普通 VRP 裁定**仅基于首次提交至修复完成前**提供的信息。修复关闭或面板裁定后再补普通 PoC / 新信息，不触发重评（仅允许事后补全链 exploit 申请剩余名额）。
- **不可行动单与重复单共享奖励**：早期纯静态 / 缺关键复现材料的占坑单会被后提交的可行动报告反超为 canonical report；若后提交的高质量重复单产物被安全团队或工程师**实际采纳**以推进复现/根因/修复，面板可在两份报告间拆分共享奖励（仅时间接近但未被采纳的不适用）。
- **自动公开周期（已缩短）**：多数安全 bug 在标 Fixed（修复合入 main）后约 **30 天**自动移除访问限制并公开（附件一并公开，勿标 Restricted）。`SecurityEmbargo` 仅用于永不应公开的极少数特例且须书面理由。
- **CVE 与奖励解耦**：拿到 CVE 后若复查确认无安全实害，Chrome 通常不撤销 CVE 但仍不发奖。

---

## 5. 内存安全奖金形态（2026-10 口径摘要，不定级）

2026-10 更新：内存安全基线为 **`$2,000`**（Below baseline 为 `$1,000`），须在 Google 基础设施稳定复现且未缓解；无对应 harness、需重交互、装特定扩展、关浏览器/毁 profile、异常旗标、纯竞态或中度缓解（S2）均封顶基线 `$2,000`。  
**完整乘数与金额以官网实时表格为准。**

| 进程与路径 | Reads / Crashes [1] | Writes / UAF [2] | 受控 Read [3] (`--vrp-flags`) | 受控 Write [3] (`--vrp-flags`) |
|------------|---------------------|------------------|-------------------------------|--------------------------------|
| **Browser / Network / GPU（网页直达）** | x2: `$4,000` | x5: `$10,000` | x5: `$10,000` | x10: `$20,000` |
| **Browser / Network / GPU（MojoJS）** | x1: `$2,000` | x3: `$6,000` | x4: `$8,000` | x5: `$10,000` |
| **Browser / Network / GPU（补丁 renderer）** | x1: `$2,000` | x2: `$4,000` | N/A | N/A |
| **Browser / Network / GPU（中度缓解 S2）** | x1: `$2,000` | x1: `$2,000` | N/A | N/A |

| 其它进程 | Reads / Crashes [1] | Writes & UAF [2] | V8 logic [5] | V8 sbox [6] |
|----------|---------------------|------------------|--------------|-------------|
| **Renderer** | x1: `$2,000` | x2: `$4,000` | x1: `$2,000` | x2: `$4,000` |
| **其它已沙箱进程 & 中度缓解（S2）** | x1: `$2,000` | x1: `$2,000` | x1: `$2,000` | N/A |

关键口径注记：

- `[1]` Reads / Crashes 含小尺寸读、小 ASAN 读、ASAN use-after-poison、无符号 MTE、纯 Chrome 内 MTE、crash / tombstone / debugger 报告。`CHECK` 与 MiraclePtr `PROTECTED` 不合格。
- `[2]` Writes 仅含指针宽度 ASAN READ、完整符号化 ASAN 写与 UAF（含全部 additional information）；非 Chromium 代码（如用户态 GPU 驱动）中完整符号化的 MTE 写亦按 Writes 计。
- `[3]` **受控读/写排他性**：**严格仅认 `--vrp-flags`（首报附 `vrp-flag.json` + `poc-asan.html` + `poc.html`）**，不认其它形式的寄存器或内存地址控制演示；且仅打已发布 Stable / Beta / Dev，不接受 Canary、本地编译、补丁 renderer、多文件多服务器。
- `[5]` V8 非内存安全、错误值与类型混淆 DCHECK 归入 V8 logic（须带 `--run-as-security-poc`）。
- `[6]` V8 堆沙箱绕过须演示沙箱外写、标题含 `[V8 Sandbox Bypass]`、带 `--run-as-sandbox-security-poc`。
- **`d8` 边界**：高档 RCE / exploit 演示必须在**已发布 Chrome 默认配置**上完成，不认 `d8` 或关闭 `v8_enable_sandbox`。

---

## 6. 非内存安全漏洞类（2026-10 口径摘要，不定级）

须清晰演示对用户的真实危害与可利用路径（**以官网实时表格为准**）：

| 类 | 高影响量级（约） | 本插件条款 |
|----|------------------|------------|
| UXSS / Site Isolation 绕过 | 可至 `$10,000` | H9–H11 |
| **逻辑沙箱逃逸**（非内存安全类，网页直达享满额） | 可至 `$10,000` | H4 / H17 等逻辑出沙箱 |
| 用户信息泄露 / LPE / 可交互 omnibox URL 欺骗 / Web 平台提权 | 可至 `$5,000` | H12 / H13 / M8 / M12 等 |
| **任意带明确修复的 S2（Medium）非内存安全漏洞** | **统一基线 `$2,000`** | M5–M9 / M12–M17 |

- 仅报「可能」而无实证跨源/权限后果 → 不够格。
- **补丁奖与 Bisect 说明**：Patch Reward 要求研究者**亲自在 Gerrit 上传并合入**高质量修复补丁，仅在评论附 `.patch` 不算；2026 新表已无独立固定 bisect 叠加奖（bisect 作为报告完整度综合考量）。
- **Fuzzer 托管奖金**：先用常规流程提交 3 个未与内部工具重复的有效漏洞，接入 ClusterFuzz 托管后每个内存安全洞另加 `$2,000`（须未被内部 fuzzer 在 48 小时内撞车）。

---

## 7. Chrome 内 AI / Gemini

Chrome 把误导、未对齐、不安全的**模型输出本身**不当漏洞（走产品反馈）。

**可评（须无用户确认即发生、能演示）**：

| ID | 类型 | 是 | 不是 |
|----|------|----|------|
| A1 | **Rogue Actions** | 间接触发，改受害者账号/数据，有安全后果（未预期付款、删号、实质性损坏） | 自己会话越狱、让模型说脏话/违法内容 |
| A2 | **敏感数据外带** | 把受害者 SPII/PII/跨站敏感数据送到攻击者可控处，且无有效确认 | 系统提示词套话、无敏感数据的 preamble |
| A3 | **AI 表面 XSS** | 可信 AI UI 上下文执行脚本（须消毒失败的演示） | 用 DevTools 往可信面硬塞代码 |

奖金按影响 × 可扩展/可靠（对照日 Rogue 高影响+可靠可至 `$20,000`，外带可至 `$10,000`；诚实附 ASR 数据可享 `$1,000` 可靠度奖）。须新会话录像 + 附件；有 Gemini 会话则分享会话与模型版本。  
**端侧 AI 原生 C++ 内存安全（A4）** 走 §5 内存安全表，不走本节；若模拟从未下发的模型配置，面板会按理论缓解降奖。

**非安全 / 非本计划（INV19）**：越狱、幻觉、对齐、自己输入不当输出、拷贝粘贴提示词、仅控制输出措辞、不可见页面内容仅影响输出、点了才泄露的链接、合规/IP。后端滥用走 Google Abuse / Google VRP。

---

## 8. 利用奖金与 MiraclePtr 绕过专项（不改档）

以下专项**只改奖金，不改 `severity`**；本插件不写武器化利用链或绕过步骤：

1. **Full Chain Exploit Bonus（当前名额已发完）**：
   - 2026-04 起的 4 个名额（网页直达 `$250,000` / MojoJS `$200,000`）**已于 2026-10-16 全部发完**，新提交目前不享全链奖（待官网另行开放）。
   - **隐性硬前提**：即使后续重开，**全链中的每一个组件都必须是 Google 此前未知的新漏洞**；绕过既有 GPU/ANGLE 规避补丁去打已知底层驱动漏洞，仅按新规避绕过单洞给基础奖，不享全链奖。
   - **提交方式**：先逐个独立提交链中每个单洞，再新建汇总单串联全链并附视频/日志与精确硬件/OS/Chrome 版本，加 `Security-Request-Exploit-Assessment` 热表。
2. **MiraclePtr Bypass Reward（上限 4 名额）**：
   - 完整新颖绕过手法奖金 **`$250,128`**（附带新颖非 renderer UAF 与功能 exploit 可叠加）。
   - 必备 4 项材料：① 原受保护 UAF 链接或新 UAF 完整报告；② BRP-ASAN 输出 `MiraclePtr Status: PROTECTED` 证明；③ Release 构建二阶原语（受控写或指令指针控制）PoC；④ 完整绕过技术文档。
   - 直接复用已知 zapped `\xef` 字节值不算新颖绕过手法，但首次构造新颖二阶原语 PoC 另有 `$70,000–$90,000` 档（带功能 exploit `$85,000–$250,000`）。
   - 注意：依赖合成放大器（synthetic amplifier）或辅助 DoS（如 Crashpad 管道阻塞）时，须在报告中明确区分「已修复的 BRP 护栏绕过本身」与「辅助 DoS」，避免被面板误判为纯 DoS（`bug`）。

---

## 9. 官方自助复核与状态推进热表

对定级、赏金、关闭状态或利用补交有异议时，先在 issue 评论给出具体技术/规则依据，再添加对应官方热表（无权限时请 Chromium 团队成员代加）：

| 热表名 | 热表 ID | 用途 |
|--------|---------|------|
| `Security-Severity-Reassessment-Request` | `8059196` | 对 S0–S3 定级提出复核（安全团队每周审核） |
| `Security-VRP-Reassessment-Request` | `8186354` | 对 `reward-ineligible` 或赏金档位提出复核（VRP 面板定期审核；重评基于初报材料） |
| `Security-Fixed-Issue-Request` | `8059017` | 修复合入超过 1 周仍未标 Fixed 时催办关闭（须附定位修复 CL 的 bisect 证据） |
| `Security-Request-Exploit-Assessment` | `8186895` | 事后补交全链 exploit 演示请求评估（须打已发布构建） |

---

## 10. 现场怎么填

```
过前置 0 + Gate T/S/P/D/C/R1–R9 且非 INV
  ├ 对内定级 → severity + severity_rule + miracleptr
  ├ 对照本文件 §2–§4
  │    ├ S3 / 通道不符 / HEAD 未满 7 天 / 排除旗标 / WebNN Unsafe / 未平行报上游 / 质量不过 → vrp_eligible: false（仍可对内 reportable）
  │    └ 全过 → vrp_eligible: true
  ├ 对外投递 → 按 repro-contract.md（Gate R10）打包 repro.json、剥离 CVSS、正文 ≤ 8,000 字符、跑 vuln-report-check
  └ 金额：打开规则页核实时表格，不得背本文件数字
```
