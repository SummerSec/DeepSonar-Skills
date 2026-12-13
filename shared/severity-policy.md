# 报告策略（仓库级）

> **漏洞定义与四级定级标准不在本文件。**  
> 唯一语义源：独立插件 **`vuln-definitions`（漏洞定义模块）**  
> 路径：`vuln-definitions/`

## 本仓报告什么（`wb-*` / `bb-*` 默认）

| 定级结果（按 vuln-definitions） | 是否写入正式 finding |
| -------------------------------- | ---------------------- |
| Critical（严重） | ✅ 是 |
| High（高危） | ✅ 是 |
| Medium（中危） | ❌ 否（可记入进度否决）；`report_policy: program_table` 时 ✅ 是 |
| None（无危害） | ❌ 否 |

OpenHarmony / Phone OS 走 `vuln-definitions-oh`、Chrome / Chromium 走 `vuln-definitions-chrome`、数据库（ClickHouse 等 DBMS / 数据库云平台）走 `vuln-definitions-db`、移动端（Android / iOS App）走 `vuln-definitions-mobile` 时见文末例外（官方四档均可报）。

## 口径开关：`report_policy`

| 值 | 行为 |
| --- | ------ |
| `ch_only`（**默认**，未指定时） | 仅 `critical` / `high` 写入正式 finding |
| `program_table` | 目标程序自带官方档位表时，可按该表写入 `medium` / `low` |

- 置 `program_table` 的前提：目标程序规则文件（`vuln-definitions/references/vendor-<program>.md`）或官方项目页给出档位表；模板与约定见 `vuln-definitions/references/web-vendor-rules.md`
- 开关只决定 **是否写入**，不改 `severity`：档位仍由 `vuln-definitions` 条款决定，`none` 始终不写
- 字段位置见 `shared/finding-schema.md`（`report_policy: ch_only | program_table`）
- **执行层一致**：`wb-*` / `bb-*` 必须读本开关；置 `program_table` 时 **不得** 丢弃 medium/low，未置时仍按 `ch_only` 丢弃

## 强制流程

1. 加载 **vuln-definitions** skill  
2. 打开对应 `references/<vuln_type>.md`  
3. 按 Critical → High → Medium → None 匹配  
4. 仅 **可报告档** 且 `confidence` 为 high/medium 时，交给 `wb-*` / `bb-*` 输出；可报告档 = `ch_only` 下的 `critical`/`high`，或 `program_table` 下的 `critical`/`high`/`medium`/`low`  
5. （推荐）加载 **vuln-scoring**，按 **CVSS v3.1（默认）或 v4.0（按需）** 补全 finding 的 `cvss` 向量与分数；评分不得单独把 medium 抬进正式报告
6. 数据面 finding 填 `data_scale` / `data_sensitivity` / `environment`；命中链路终态、修复绕过或复报时按 `severity-levels.md` 的 ADJ-C1 / ADJ-B1 / ADJ-B2 处理
7. `report_policy: program_table` 时 `medium` / `low` 可写入正式 finding；未指定时仍按 `ch_only`  

## 硬性检查（报告前）

1. 是否符合该类 **漏洞定义**？  
2. 攻击者前提与影响是否写清？  
3. 是否命中该类 **可报告档** 条款（写明条款号，如 `injection.md#C1`）？`ch_only` 时为严重/高危条款；`program_table` 时含中危/低危条款  
4. 白盒 source→sink 或黑盒复现是否成立？  
5. 是否误把不达该档的 finding 抬级？  
6. 是否已核对三元组去重键（`dedup_key`）并排除重复建单？开源目标提交前是否已检索上游公开 Issue、PR 与最新主线修复？  

任一否 → 不报告。对外提交报告的脱敏与证据卫生见 `shared/delivery-hygiene.md`。

## 置信度

- 只输出 `confidence: high | medium` 的可报 finding  
- `confidence: low` 不输出  
- 黑盒无回显需 OOB/时间/状态旁证才可达 medium+  

## 例外：OpenHarmony / Phone OS（`vuln-definitions-oh`）

仓级「只报 C/H」**不适用于**本例外。系统类正式 finding 的 `severity` 为官方四档 `critical` / `high` / `medium` / `low`。INV 与 Gate 不过仍不报（`reportable: false`）。`confidence` 仍禁止 `low`（与 `severity: low` 不是同一字段）。字段另填 `mechanism`、`phone_os_class`、`asset_repo`、`asset_scope`（见 `finding-schema.md`）。

## 例外：Chrome / Chromium（`vuln-definitions-chrome`）

仓级「只报 C/H」**不适用于**本例外。浏览器类正式 finding 的 `severity` 为官方四档 `critical` / `high` / `medium` / `low`（S0–S3）。非安全条款与 Gate 不过仍不报（`reportable: false`）。`confidence` 仍禁止 `low`。字段另填 `chrome_class`、`chrome_process`、`chrome_sandbox`、`security_impact`；可选 `vrp_eligible`（见 `finding-schema.md`）。纯 DoS / MiraclePtr PROTECTED / 物理本机 / AI 越狱不是低危，是不报。`vrp_eligible: false` 不阻止对内正式 finding。  

## 例外：数据库（`vuln-definitions-db`）

仓级「只报 C/H」**不适用于**本例外。数据库类（ClickHouse OSS / ClickHouse Cloud / Langfuse Cloud 及后续数据库目标）正式 finding 的 `severity` 为官方四档 `critical` / `high` / `medium` / `low`（Bugcrowd VRT P1–P4；P5 → 不报）。排除条款（DoS / 纯崩溃 / 缺限速 / 缺安全头 / 理论问题 / 实验特性等）与 Gate 不过仍不报（`reportable: false`）。`confidence` 仍禁止 `low`。字段另填 `db_class`、`target_asset`、`vrt_priority`；可选 `bounty_eligible`（见 `finding-schema.md`）。纯 DoS / 纯 crash / 理论影响不是低危，是不报。`bounty_eligible: false` 不阻止对内正式 finding；赏金表不改 `severity`。

## 例外：移动端（`vuln-definitions-mobile`）

仓级「只报 C/H」**不适用于**本例外。移动端（Android App / iOS App 应用层）正式 finding 的 `severity` 为官方四档 `critical` / `high` / `medium` / `low`。排除条款（**本地 DoS** 含本地杀进程 / 本地纯崩溃 / 本地资源耗尽，见 INV1；**不含远程** / **入口面本身** 见 INV26 / self-XSS / 理论问题 / 需越狱前提 / 非发货构建 / 系统层缺陷等）与 Gate 不过仍不报（`reportable: false`）。破坏性远程 DoS 按 H8 报。`confidence` 仍禁止 `low`。字段另填 `mobile_class`、`platform`、`component`、`attacker`、`prereq`；可选 `bounty_eligible`（见 `finding-schema.md`）。本地崩溃 / 入口面本身 / self-XSS / 需越狱前提不是低危，是不报。`bounty_eligible: false` 不阻止对内正式 finding；赏金表不改 `severity`。系统层缺陷（内核 / 系统服务）走 `vuln-definitions-oh`。目标项目为 Google Bug Hunters 的 Android 与 Google 设备项目时，程序规则与资格见 `vuln-definitions-mobile` 的 `google-android-devices-rules.md`。
