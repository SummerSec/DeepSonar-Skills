# DeepSonar-Skills

DeepSonar / Agent 用的 **高危安全技能仓**（单仓库）：

| 维度 | 说明 |
| ------ | ------ |
| **漏洞定义** | 独立插件 **`vuln-definitions`**：每类定义 + 严重/高危/中危/无危害 |
| **领域定义** | 按领域独立插件：`vuln-definitions-oh`（移动 OS）/ `vuln-definitions-chrome`（浏览器）/ `vuln-definitions-db`（数据库）/ `vuln-definitions-mobile`（移动 App） |
| **漏洞评分** | 独立插件 **`vuln-scoring`**：**CVSS v3.1 / v4.0**（按需）+ EPSS/SSVC/KEV 优先级 |
| **Web 白盒** | `web-whitebox-*`：Web 源码审计，source→sink 追踪 |
| **Web 黑盒** | `web-blackbox-*`：已授权 Web 目标上的漏洞验证；**工具预装进 agent 环境** |
| **组织方式** | 定义按 **领域**、审计按 **漏洞类型** 各一个 plugin（白盒、黑盒对称）；另有 **方法论** plugin（如 `mobile-audit`） |
| **移动方法论** | **`mobile-audit`**：APK/IPA 怎么挖/复现/取证；**不定级**（配合 `vuln-definitions` + `vuln-definitions-mobile`） |
| **报告范围** | `wb-*`/`bb-*` 定级后 **只报告 Critical / High**；**OH / Chrome / DB / Mobile 官方四档均可报** |

> 使用前阅读 [DISCLAIMER.md](./DISCLAIMER.md) 与 [shared/authorization.md](./shared/authorization.md)。

---

## 仓库结构

```
DeepSonar-Skills/
├── vuln-definitions/            # 【独立插件】漏洞定义模块（必装）
│   ├── SKILL.md
│   └── references/              # 全局等级（含规模矩阵 / ADJ 调整条款）+ 八类机理 + 六类 Web 领域四级条款
├── vuln-definitions-oh/         # 【独立插件】OH / Phone OS 系统四档
│   ├── SKILL.md
│   └── references/
├── vuln-definitions-chrome/     # 【独立插件】Chrome / Chromium 浏览器四档
│   ├── SKILL.md
│   └── references/
├── vuln-definitions-db/         # 【独立插件】数据库领域四档（ClickHouse 厂商实例）
│   ├── SKILL.md
│   └── references/
├── vuln-definitions-mobile/     # 【独立插件】移动端 App（Android / iOS 应用层）四档
│   ├── SKILL.md
│   └── references/              # 含 google-android-devices-rules.md（项目规则，资格）
├── vuln-scoring/                # 【独立插件】漏洞评分（CVSS v3.1/v4.0 按需）
│   ├── SKILL.md
│   └── references/              # cvss-v3.1 / cvss-v4、映射、优先级、分版示例
├── mobile-audit/                # 【方法论插件】移动 App（APK/IPA）审计（不定级）
│   ├── README.md
│   └── skills/mobile-app-audit/ # SKILL.md + references/（recon…tooling）
├── formal-verify/               # 【核验步骤插件】Vulnology（Lean 4）离线形式化证据核验（不定级）
│   ├── README.md
│   └── skills/vulnology-verify/ # SKILL.md + references/（cwe-evidence-schemas…tooling-and-archive）
├── shared/                      # 报告策略、finding 格式、授权
│   ├── severity-policy.md       # 默认只报 C/H（report_policy 可放开）；OH / Chrome / DB / Mobile 四档例外（细则见对应插件）
│   ├── finding-schema.md
│   └── authorization.md
├── web-whitebox/<type>/         # Web 白盒 plugin ×8
├── web-blackbox/<type>/         # Web 黑盒 plugin ×8（类型对称）
├── agent-env/                   # 黑盒工具内置
├── scripts/check-consistency.mjs # 结构一致性校验（npm run check）
└── .claude-plugin/marketplace.json
```

领域 / 评分 plugin 含 `.claude-plugin/plugin.json` + 根目录 `SKILL.md`；Web 白盒 / Web 黑盒 / **mobile-audit** / **formal-verify** plugin 为 `skills/<skill>/SKILL.md`。

---

## Plugin 一览

### 漏洞定义 `vuln-definitions`（必装基线）

| Plugin | Skill | 职责 |
|--------|-------|------|
| **vuln-definitions** | `vuln-definitions` | 八类通用机理 + 六类 Web 领域类型（client-side / logic-flaw / ai-agent / component / cloud-native / crypto）的定义；严重/高危/中危/无危害判定；归类规则 |

凡启用任一审计/挖洞 plugin，**应同时启用本插件**。

### 领域专项（按领域组织，不按项目）

| Plugin | Skill | 职责 |
| -------- | ------- | ------ |
| **vuln-definitions-oh** | `vuln-definitions-oh` | OpenHarmony / Phone OS 官方四档 + 系统形态 |
| **vuln-definitions-chrome** | `vuln-definitions-chrome` | Chrome / Chromium 官方 S0–S3 + 沙箱 / Site Isolation + VRP 资格（不定级） |
| **vuln-definitions-db** | `vuln-definitions-db` | 数据库领域：DBMS 形态 + Bugcrowd VRT P1–P5 → 四档 + ClickHouse 厂商实例 |
| **vuln-definitions-mobile** | `vuln-definitions-mobile` | 移动端（Android / iOS App）领域：应用层形态 + HackerOne 惯例 → 四档 + 历史模式库 + Google 设备项目规则（资格，不定级） |

> 新审计项目落进已有领域时 **只加厂商 reference 文件，不开新 plugin**（见 CLAUDE/AGENTS.md「领域插件框架」）。

### 漏洞评分 `vuln-scoring`（推荐）

| Plugin | Skill | 职责 |
|--------|-------|------|
| **vuln-scoring** | `vuln-scoring` | **CVSS v3.1 / v4.0** 按需评分与向量串；映射 DeepSonar 四级；EPSS/SSVC/KEV 修复优先级 |

在定性定级之后补全 finding 的 `cvss` 块；**不替代** `vuln-definitions` 的报告门槛。

### 方法论与形式化核验 `mobile-audit` / `formal-verify`

| Plugin | Skill | 职责 |
| -------- | ------- | ------ |
| **mobile-audit** | `mobile-app-audit` | Android APK / iOS IPA：静态攻击面、代码流、混合栈/SDK、真机与 PoC、证据包；**NEVER 自产 severity**（须同时启用 vuln-definitions + vuln-definitions-mobile） |
| **formal-verify** | `vulnology-verify` | 基于 Vulnology（Lean 4）的离线 CWE 证据形式化核验（12 组 / 32 个直验 CWE）、源码 SHA-256 锚定、过度断言拦截与脱敏归档；**NEVER 自产 severity**（须同时启用 vuln-definitions；上游工具仅限非商业用途或获授权使用） |

### 白盒 `web-whitebox-*`（Web 安全）

| Plugin | Skill | 只关心 |
| -------- | ------- | -------- |
| web-whitebox-injection | wb-injection | SQL/命令/NoSQL/LDAP 注入 → 泄库/RCE |
| web-whitebox-rce | wb-rce | eval/SSTI/表达式 → RCE |
| web-whitebox-ssrf | wb-ssrf | SSRF → metadata/内网接管 |
| web-whitebox-authz | wb-authz | 认证绕过、提权、大规模越权 |
| web-whitebox-deserialization | wb-deserialization | 反序列化 → RCE |
| web-whitebox-file-access | wb-file-access | 任意文件读写、上传 RCE |
| web-whitebox-xxe | wb-xxe | XXE → 读文件/SSRF |
| web-whitebox-secrets | wb-secrets | 仍有效且可接管的密钥 |

### 黑盒 `web-blackbox-*`（Web 安全）

与上表 **type 一一对应**，skill 名为 `bb-<type>`。  
运行依赖 `agent-env` 预装工具（httpx、ffuf、nuclei、sqlmap、interactsh-client 等）。

> **命名约定**：`web-whitebox-<type>` / `web-blackbox-<type>` 中 `web-` 前缀表示 **Web 安全领域**（源码审计 / 动态挖掘）；`<type>` 与 `vuln-definitions` 的通用机理八类一致，skill 名仍为 `wb-<type>` / `bb-<type>`。
>
> **无执行插件的定义类型**：`client-side` / `logic-flaw` / `ai-agent` / `component` / `cloud-native` / `crypto` 定义在同一 `vuln-definitions` 内，当前 **只有定义与定级**，按项目需要再补 `web-whitebox/<type>` + `web-blackbox/<type>`。

---

## 安装

### Claude Code marketplace

```text
/plugin marketplace add <your-org>/DeepSonar-Skills
/plugin install vuln-definitions@DeepSonar-Skills   # 必装：定级基线
/plugin install vuln-scoring@DeepSonar-Skills       # 推荐：CVSS v3.1/v4.0 评分
/plugin install vuln-definitions-oh@DeepSonar-Skills      # OpenHarmony / Phone OS
/plugin install vuln-definitions-chrome@DeepSonar-Skills  # Chrome / Chromium
/plugin install vuln-definitions-db@DeepSonar-Skills      # 数据库（ClickHouse 等）
/plugin install vuln-definitions-mobile@DeepSonar-Skills  # 移动端（Android / iOS App）定级
/plugin install mobile-audit@DeepSonar-Skills             # 移动 App（APK/IPA）审计方法论
/plugin install formal-verify@DeepSonar-Skills            # Vulnology（Lean 4）离线形式化证据核验
/plugin install web-whitebox-injection@DeepSonar-Skills
/plugin install web-blackbox-injection@DeepSonar-Skills
# 按需安装其他 type
```

### DeepSonar skill_sources

```http
POST /skill-sources
{
  "name": "DeepSonar-Skills",
  "repo_url": "https://github.com/<org>/DeepSonar-Skills.git",
  "branch": "main"
}
```

然后 `POST /skill-sources/:id/sync`，在 Agent Profile 中勾选模块，例如：

- 审计角色：`web-whitebox-injection`、`web-whitebox-rce`、…  
- 黑盒角色：`web-blackbox-ssrf`、`web-blackbox-authz`、…  
- 移动 App：`mobile-audit` + `vuln-definitions` + `vuln-definitions-mobile`  

### 本地 skills CLI

```bash
npx skills add <org>/DeepSonar-Skills --skill wb-injection
```

---

## 严重度纪律（摘要）

**完整定义与条款**：插件 [`vuln-definitions`](./vuln-definitions/)（`references/severity-levels.md` + 各 `references/<type>.md`）。  
**定量评分**：插件 [`vuln-scoring`](./vuln-scoring/)（**CVSS v3.1 默认 / v4.0 按需**；可选 EPSS/SSVC/KEV）。  
**报告策略**：[`shared/severity-policy.md`](./shared/severity-policy.md)（默认只报严重/高危）。

| 等级 | 是否报告（wb/bb） | 含义（全局） |
| ------ | ---------- | -------------- |
| 严重 Critical | ✅ | 沦陷级：RCE/整库/身份或租户接管/云凭证等 |
| 高危 High | ✅ | 重大数据/权限/子系统沦陷，未达一键全系统 |
| 中危 Medium | ❌ | 真实弱点但影响有限或利用受限 |
| 无危害 None | ❌ | 不可达、已防护、误报、非安全问题 |

OpenHarmony / Phone OS 走 `vuln-definitions-oh`、Chrome / Chromium 走 `vuln-definitions-chrome`、数据库走 `vuln-definitions-db`、移动端走 `vuln-definitions-mobile` 时例外：官方四档 `critical` / `high` / `medium` / `low` 均可报；INV / Gate 不过仍不报。不要把官方低危写成 `none`。Chrome 的纯 DoS / MiraclePtr PROTECTED、DB 的纯 crash / 理论问题、Mobile 的**本地 DoS**（杀进程 / 纯崩溃 / 资源耗尽，INV1；破坏性远程 DoS 按 H8）与入口面本身（INV26）/ self-XSS / 需越狱前提是 **不报**，不是低危。

| CVSS Base（v3.1/v4.0 共用档） | 常见 DeepSonar 映射 |
| ------------------------------- | --------------------- |
| 9.0 – 10.0 | critical |
| 7.0 – 8.9 | high |
| 4.0 – 6.9 | medium（默认不报） |
| 0.0 – 3.9 | none / medium（OH / Chrome / DB / Mobile 官方低危为 `low`） |

---

## 黑盒工具环境

```bash
# 查看清单
cat agent-env/tools-manifest.json

# 构建示例镜像（请在 CI 中 pin 版本并校验）
docker build -f agent-env/Dockerfile.blackbox -t deepsonar-blackbox-agent:0.1 .
```

白盒审计可继续使用 **断网** 沙箱；黑盒必须使用带工具且可访问目标的镜像。

---

## 扩展新漏洞类型 / 新领域 / 新厂商

**新漏洞类型**（audit 手法维度）：

1. 在 `web-whitebox/<new-type>/` 与 `web-blackbox/<new-type>/` 各建 plugin（复制现有 type）。  
2. 更新 `.claude-plugin/marketplace.json`。  
3. 若黑盒需要新工具 → 写入 `agent-env/tools-manifest.json` 并重建镜像。  
4. 确认行为与 `shared/severity-policy.md` 的 `report_policy` 一致（默认 Critical/High；`program_table` 时含中低档）。  

**新领域**（如 Web 框架、IoT）：建新 `vuln-definitions-<domain>` plugin + `vuln-definitions` 桥接 `references/<domain>.md`。

**新厂商项目**（如 MySQL、MongoDB 进数据库领域）：**只在对应领域 plugin 内加厂商 reference 文件**（资产范围 / 赏金 / 排除项），复用领域形态表与条款，不开新 plugin。

---

## 一致性校验

```bash
npm run check          # node scripts/check-consistency.mjs
```

零依赖（Node ≥ 18），退出码非 0 即存在不符合项。覆盖七类结构契约：

| 检查 | 内容 |
|------|------|
| 版本对齐 | marketplace 条目 ↔ 各插件 `.claude-plugin/plugin.json`；仓库根 `package.json` / `plugin.json` / `.claude-plugin/plugin.json` 三处一致 |
| 内部链接 | 所有 Markdown 的仓库内相对链接目标存在（外链跳过） |
| 孤儿文件 | 每个 `references/*.md` 都被所属 plugin 的 `SKILL.md` / `README.md` 点名 |
| 桥接条款 ID | `vuln-definitions/references/{openharmony,chromium,database,mobile}.md` 与对应域插件 `severity-levels.md` 的条款 ID 集合一致 |
| 交叉引用 | `shared/finding-schema.md` 中 `X.md#ID` 形式的条款引用可解析 |
| 类型枚举 | `finding-schema` 的 `vuln_type` 枚举 ↔ `vuln-definitions/references/<type>.md` ↔ `vuln-definitions/SKILL.md` 索引 ↔ `classification.md` 四处一致（新增类型必须四处同步） |
| 资产枚举 | `finding-schema` 的 `web_asset` / `web_scope` 枚举 ↔ `vuln-definitions/references/web-asset-scope.md` 的资产分桶表与判定结论表一致（新增资产类型必须两处同步） |

改动 skill / 定义 / 版本后建议跑一次；本仓无构建与 lint 流程，该脚本是唯一的自动化门禁。

---

## 许可证

Apache-2.0。见 [LICENSE](./LICENSE)。
