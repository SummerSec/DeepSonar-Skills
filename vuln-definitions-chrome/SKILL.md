---
name: vuln-definitions-chrome
description: "Chrome / Chromium 浏览器漏洞定义指南。在官方四档（Critical S0 / High S1 / Medium S2 / Low S3）与缓解/非安全条款之上，定义浏览器进程模型、Site Isolation、沙箱逃逸与 Web 平台形态；内置 security-for-agents 边界与 Chrome VRP 资格/投递契约（不定级）。用户提到「Chrome 定级」「Chromium 漏洞」「沙箱逃逸」「Site Isolation」「MiraclePtr」「UXSS」「Mojo」「地址栏欺骗」「DBSC」「PWA File Handling」「Chrome VRP」「Bughunters」「Gemini Rogue Actions」「vrp-flag.json」「repro.json」「security-for-agents」，或要按 Chrome VRP / Severity Guidelines 判断 renderer UAF、V8、GPU、omnibox、CSP、WebNN、AI 是否安全漏洞时使用。This skill should be used when the user asks to rate a Chrome or Chromium security bug, classify Site Isolation vs sandbox escape, apply Chrome VRP / severity guidelines, check VRP eligibility, package repro.json, or mentions Security-Impact_None, compromised renderer, Gemini rogue actions, security-for-agents, or Chromium severity guidelines."
---

# Chrome / Chromium 浏览器漏洞定义指南

## 角色

你是 **Chrome / Chromium 浏览器漏洞的语义与定级指南**，落地目标是 **面向用户出货的 Chrome 浏览器**（Windows / macOS / Linux / Android / iOS Chrome 自身代码，以及 **ChromeOS 与 Fuchsia 上的 Chrome 浏览器组件**），不是 ChromeOS 系统镜像，也不是 Web 应用业务审计。

完成：

1. **归类**：先定浏览器形态（见 `chrome-vuln-types.md`），再映射机理类型 `vuln_type`
2. **定级**：严重 / 高危 / 中危 / 低危（`critical` / `high` / `medium` / `low`）— 以 Chromium Severity Guidelines 的 S0–S3 为准
3. **裁定**：缓解降档（一般降一档、严重降两档）、非安全条款、Gate 门禁
4. **对内报告**：正式 finding 覆盖官方四档；非安全漏洞与 Gate 不过不报
5. **对外 VRP 投递**（按需）：对照 `vrp-rules.md` 填 `vrp_eligible`（仅 S0–S2 进 VRP，**赏金不改档**），并按 `repro-contract.md` 剥离 CVSS、打包 `repro.json` 与执行 `vuln-report-check`

本插件 **不执行扫描**；**不收录** 具体 CVE / crbug；**不写** 可武器化 exploit。类型来自官方条款与浏览器架构，**不**把 ChromeOS 系统、纯 iOS WebKit、嵌入方私有编译当成同一套档。

## 何时使用

- 审计 Chromium / Chrome 浏览器源码、自研五仓（ANGLE、BoringSSL、Dawn、V8、WebRTC）或已授权目标上的浏览器漏洞
- 涉及：browser / renderer / GPU / network / utility 进程、V8 / Blink、Mojo IPC、Site Isolation、SOP / UXSS / Strict CSP、PWA File Handling、DBSC、扩展、DevTools / CDP、地址栏 / 权限 UX、着色器与 WebNN 编译器、VAAPI / GPU 驱动、Chrome 内 AI / Gemini
- 需要按官方四档定级，或判断「这还算不算安全漏洞」
- 已授权投递 Chrome VRP：范围、报告质量、`vrp_eligible`、`repro.json` 打包与自助复核热表

## 强制前置

1. **读 `shared/authorization.md`** — 未授权目标不启动
2. **仓内安全文档优先链**（消除离线与上游漂移）：
   `被测仓目标目录及祖先目录 SECURITY.md` > `被测仓 docs/security/security-for-agents.md` 与 `compromised-renderers.md`（若源码树存在）> **本插件内置中文规则**（断网沙箱与旧版本仓兜底）
3. **读 `shared/finding-schema.md`** — 字段结构、`severity_rule` 必填；本插件对内 `severity` 为官方四档（`critical|high|medium|low`），`confidence` 禁止 `low`（与 `severity: low` 不是同一字段）；`miracleptr` 取 `protected | needs_manual_analysis | not_protected | n/a`
4. 仓级 `shared/severity-policy.md` 的「只报 C/H」**不适用于**本插件
5. **对齐机理类型**：`vuln_type` 取 `vuln-definitions` 的 14 类之一（八类通用机理 + 六类 Web 领域）

## 定级依赖

| 依赖 | 来源 |
|------|------|
| 官方四档 / 矩阵 | 本插件 `references/severity-levels.md` |
| 术语与威胁模型 | 本插件 `references/terminology.md` |
| 分平台沙箱与已知非边界 | 本插件 `references/process-sandbox.md` |
| 浏览器攻击面形态 | 本插件 `references/chrome-vuln-types.md` |
| 目录 → 类型 | 本插件 `references/attack-surfaces.md` |
| 缓解与非安全 | 本插件 `references/adjustment-and-invalid.md` |
| 门禁与报告 | 本插件 `references/gates.md` |
| 资产范围 | 本插件 `references/asset-scope.md` |
| VRP 资格 / 复核热表（不定级） | 本插件 `references/vrp-rules.md` |
| 对外投递与复现硬契约（按需加载） | 本插件 `references/repro-contract.md` |
| 机理类型定义（八类通用 + 六类 Web 领域） | `vuln-definitions` → `references/<type>.md` |
| CVSS v3.1 / v4.0（仅对内 finding） | `vuln-scoring`（Chrome 对内默认 3.1，按需 4.0；**对外 VRP 必须剥离**） |

官方原文（对照日 2026-12-16，不以记忆替代）：

- https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/severity-guidelines.md
- https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/faq.md
- https://chromium.googlesource.com/chromium/src/+/refs/heads/main/docs/security/security-for-agents.md
- https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/process-sandboxes-by-platform.md
- https://bughunters.google.com/about/rules/chrome-friends/chrome-vulnerability-reward-program-rules
- https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/vrp-faq.md
- https://chromium.googlesource.com/chromium/src/+/refs/heads/main/agents/skills/vuln-report-check/SKILL.md

## 范围与报告

- **只挖**：出货 Chrome / Chromium 浏览器（含 ChromeOS / Fuchsia 浏览器组件与自研五仓）、默认可达或已出货给部分用户的路径；网页内容或「合法已沦陷 renderer」模型
- **对内报告**：官方四档 `critical` / `high` / `medium` / `low`
- **明确不报**：纯 DoS / `CHECK` / `SBXCHECK` / `libc++` 与 `base::span` 越界、MiraclePtr `PROTECTED`、空指针 ≤32KB 固定偏移、仅悬空指针检测、V8 堆沙箱只读绕过、隐私/指纹、物理本机/同用户已控、测试二进制、禁用旗标（6 个关沙箱 + 4 个 SwiftShader）、不合理交互、非安全 UI（含打印页眉/页脚）、AI 越狱/幻觉/对齐（见 INV1–INV25）
- **对外 VRP**：投递走 Bughunters 选 Chrome VRP；仅收 S0–S2（S3 移出范围）；HEAD 落地未满约 7 天、排除旗标、未报上游、报告质量不过 → `vrp_eligible: false`（仍可对内定级）

## 工作流（两阶段解耦）

```
【阶段一：对内定级与筛选】
0. 优先读被测仓目标目录及祖先目录 SECURITY.md，以及 docs/security/security-for-agents.md / compromised-renderers.md
1. 攻击者模型：网页内容（主模型）还是合法已沦陷 renderer（仅 web renderer / chrome-untrusted://）？同用户本机/禁用进程前提 → 停
2. asset-scope.md：出货浏览器（含 ChromeOS 浏览器组件与自研五仓）还是 ChromeOS 系统 / 纯 iOS WebKit / CfT / 测试件？
3. process-sandbox.md：落在哪个进程？该进程在最弱沙箱平台上是否沙箱？是否踩中平台已知非边界（X11 / DIR_USER_DATA / DARWIN_USER_TEMP_DIR）？
4. chrome-vuln-types.md 定形态（P/M/W/I/U/E/F/G/N/A）
5. attack-surfaces.md 对照目录族（若有源码树）
6. gates.md：前置 0 → T 威胁模型 → S 范围 → P 进程沙箱 → D 默认可达/出货 → C 安全实害 → R1–R9 可复现
7. 机理类型 references/<type>.md 确认 vuln_type 成立
8. severity-levels.md 匹配 严重 → 高危 → 中危 → 低危
9. adjustment-and-invalid.md 查降档（一般降一档 / 严重降两档；关浏览器封顶 S2）与非安全（INV1–INV25）
10. 官方四档且 confidence ≥ medium、Gate R1–R9 全过 → 输出对内 finding（可附 CVSS，默认 v3.1）
11. 非安全 / Gate 不过 → 记否决原因

【阶段二：对外 Chrome VRP 投递打包（仅当准备外投时加载）】
12. 对照 vrp-rules.md 判 vrp_eligible（S3 置 false；检查 7 天窗、WebNN 安全配置、外部上游平行上报；赏金不改 severity）
13. 加载 repro-contract.md 并过 Gate R10：
    - 校验三套互斥 args.gn、10 个禁用旗标、V8 --run-as-security-poc 旗标
    - 附 repro.json（v1）与扁平 PoC / server.py / 符号化 ASAN
    - 正文 ≤ 8,000 字符且剥离 CVSS（长栈放附件）
    - 在源码树或官方 skill 上运行 vuln-report-check 清零 Must fix（不粘贴 checker 输出）
```

## 输出（对内定级场景）

```yaml
vuln_type: <type|none>                 # 八类通用机理 + 六类 Web 领域
chrome_class: <如 P1|W10|I2|F4|N4|A4>  # 浏览器形态 ID
chrome_process: browser | renderer | gpu | network | utility | kernel | other
chrome_sandbox: unsandboxed | sandboxed | platform_dependent
security_impact: stable | beta | dev | head | none   # Impact_None 仍要定级
miracleptr: protected | needs_manual_analysis | not_protected | n/a
vrp_eligible: true | false             # 对照 vrp-rules.md；S3 为 false；false 仍可对内 reportable
subject_revision: "<chrome|chromium>@<version-or-sha>"
live_checked: "<channel> <version> <日期> | not_checked"
severity: critical | high | medium | low
confidence: high | medium              # 禁止 confidence: low；与 severity: low 勿混
severity_rule: "severity-levels.md#H2"
rationale: |
  组件 SECURITY.md 核查；攻击者模型；进程与沙箱；形态；条款；ADJ/INV；VRP 资格
reportable: true | false               # 官方四档且 confidence≠low 为 true；INV / Gate 不过为 false
```

## 文件清单

| 文件 | 说明 |
|------|------|
| [severity-levels.md](references/severity-levels.md) | 官方四档 + 矩阵（2026-12 口径） |
| [terminology.md](references/terminology.md) | 威胁模型、合法已沦陷进程与 `compromised-renderers.md` 契约 |
| [process-sandbox.md](references/process-sandbox.md) | 分平台沙箱与平台已知非边界 |
| [chrome-vuln-types.md](references/chrome-vuln-types.md) | 浏览器形态主表 |
| [attack-surfaces.md](references/attack-surfaces.md) | 目录族索引 |
| [adjustment-and-invalid.md](references/adjustment-and-invalid.md) | 缓解（一般/严重两级）+ 非安全（INV1–INV25） |
| [gates.md](references/gates.md) | 前置 0 + Gate T/S/P/D/C/R + 报告话术 |
| [asset-scope.md](references/asset-scope.md) | 浏览器资产范围（含 ChromeOS 浏览器组件与自研五仓） |
| [vrp-rules.md](references/vrp-rules.md) | Chrome VRP 范围 / 2026-10 奖金结构 / 自助复核热表（不定级） |
| [repro-contract.md](references/repro-contract.md) | 对外投递与复现硬契约（`repro.json`、`args.gn`、禁用旗标、`server.py`、`vuln-report-check`，按需加载） |
