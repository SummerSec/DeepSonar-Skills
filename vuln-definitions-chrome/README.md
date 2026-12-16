# Chrome / Chromium 浏览器漏洞定义指南（vuln-definitions-chrome）

独立 plugin：面向 **Google Chrome / Chromium 浏览器（含 ChromeOS / Fuchsia 浏览器组件）** 的定级语义源。  
以 Chromium 官方 [Severity Guidelines](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/severity-guidelines.md) 的四档（Critical S0 / High S1 / Medium S2 / Low S3）为准，并吸收 [Security for Agents](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/docs/security/security-for-agents.md) 与官方 `vuln-report-check` 的进程边界、非漏洞清单与复现投递契约。  
范围、投递与赏金资格对齐 [Chrome VRP Rules](https://bughunters.google.com/about/rules/chrome-friends/chrome-vulnerability-reward-program-rules)（**赏金不定级**）。

**不是** ChromeOS 系统定级（ChromeOS 系统走 ChromeOS VRP）。**不是** `wb-*`/`bb-*` 的 Web 应用机理细则。

## 安装

```text
/plugin install vuln-definitions-chrome@DeepSonar-Skills
```

## 内容

| 文件 | 说明 |
|------|------|
| `SKILL.md` | 入口：角色、仓内文档优先链、两阶段工作流、输出 |
| `references/severity-levels.md` | 官方四档条款 + 进程 × 攻击者矩阵 |
| `references/terminology.md` | 网页内容 / 合法已沦陷 renderer / `compromised-renderers.md` 契约 / Site Isolation |
| `references/process-sandbox.md` | 分平台沙箱（含 Linux X11 / WebNN）与平台已知非边界 |
| `references/chrome-vuln-types.md` | 浏览器攻击面形态（进程 / 内存 / Web·CSP / Mojo / UX / 扩展·CDP / 文件·PWA / GPU·WebNN / 网络·DBSC / AI） |
| `references/attack-surfaces.md` | Chromium 目录族 → 类型索引 |
| `references/adjustment-and-invalid.md` | 一般/严重两级缓解降档 + 非安全条款（INV1–INV25） |
| `references/gates.md` | 前置 0 + Gate T/S/P/D/C/R + 报告话术 |
| `references/asset-scope.md` | 浏览器资产范围（含 ChromeOS 浏览器组件、自研五仓与 WebNN 条件） |
| `references/vrp-rules.md` | Chrome VRP 范围 / 2026-10 奖金结构 / 30 天公开 / 自助复核热表（不定级） |
| `references/repro-contract.md` | 对外投递与复现硬契约（`repro.json`、三套互斥 `args.gn`、10 禁用旗标、`server.py`、`vuln-report-check`，按需加载） |

## 规则

- **仓内文档优先**：先读被测仓目标目录及祖先目录 `SECURITY.md` 与 `security-for-agents.md` / `compromised-renderers.md`，本插件内置规则为断网与旧仓兜底
- **对内四档 vs 对外 VRP 解耦**：对内 finding 覆盖官方四档（可附 CVSS）；对外 Chrome VRP 仅收 S0–S2（S3 移出 VRP），须剥离 CVSS、正文 ≤ 8,000 字符、附 `repro.json` 并过 `vuln-report-check`
- **无效即停**：MiraclePtr `PROTECTED`（`NEEDS MANUAL ANALYSIS` 须人工复核）、纯 DoS / `SBXCHECK` / `libc++` 与 `base::span` 越界、V8 堆沙箱只读、空指针 ≤32KB 固定偏移、打印页眉/页脚截断、禁用旗标 → `reportable: false`（不得写成低危或 `none`）
- **两级缓解降档**：一般缓解（罕见交互）降一档；严重缓解（非网页可达纯 UI、关浏览器/毁 profile 封顶 Medium S2、受限 renderer 上下文）降两档
- **沙箱改变档位**：网页直达未沙箱高权进程（browser / Android·Linux X11 GPU / Win·Linux·Android network）≠ 沙箱内 RCE ≠ 已沦陷 web renderer 再逃逸
- **Site Isolation / V8 Heap Sandbox ≠ OS 沙箱逃逸**：跨站/跨 `StoragePartition` 按 H9–H11；V8 堆沙箱写绕过按 M10（`--run-as-sandbox-security-poc`），只读按 INV21
- **不收录具体 case**：无 CVE、无 crbug 清单；类型来自官方条款与架构抽象归纳
- **赏金 ≠ 定级**：`vrp_eligible` 只回答能不能按 Chrome VRP 投；金额以官网规则页为准，不抬/压 `severity`

## 与 vuln-definitions 的关系

- **机理**（14 类：八类通用 + 六类 Web 领域）→ `vuln-definitions`
- **Chrome 四档 + 浏览器形态 + 投递契约** → 本插件（`chromium.md` 为精简镜像）

## 语义基线

- 定级口径：[Chromium Severity Guidelines](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/severity-guidelines.md)（对照日 2026-12-16）
- Agent 边界：[Security for Agents](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/docs/security/security-for-agents.md)
- 投递预检：[vuln-report-check](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/agents/skills/vuln-report-check/SKILL.md)
- 威胁模型 / 非安全：[Chrome Security FAQ](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/faq.md)
- 沙箱分平台：[process-sandboxes-by-platform.md](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/process-sandboxes-by-platform.md)
- 标签与 Impact：[security-labels.md](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/security-labels.md)
- VRP 规则与奖金表（资格，不定级）：[Chrome VRP Rules](https://bughunters.google.com/about/rules/chrome-friends/chrome-vulnerability-reward-program-rules)（短链 https://g.co/chrome/vrp）
- 投递入口：[Bughunters → Chrome VRP](https://bughunters.google.com/report/vrp)
- 投递习惯：[VRP FAQ](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/vrp-faq.md)
