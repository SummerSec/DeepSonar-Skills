# Finding 输出格式

所有 skill 的漏洞报告必须使用下列结构（YAML 或等价 JSON）。  
与 DeepSonar SARIF 对齐时，将 `rule_id` → ruleId，`severity` → level，其余进 properties。

```yaml
id: VULN-001
mode: whitebox | blackbox
vuln_type: injection | rce | ssrf | authz | deserialization | file-access | xxe | secrets | client-side | logic-flaw | ai-agent | component | cloud-native | crypto
# 前 8 个为通用机理（跨领域）；后 6 个为 Web 领域类型（仅定义与定级，无 wb-*/bb-* 执行插件）
title: 一句话标题（含组件/接口）
severity: critical | high          # 默认（wb-*/bb-*）：禁止 medium/low/none；report_policy: program_table 时medium/low 可写
# 例外：vuln-definitions-oh / vuln-definitions-chrome / vuln-definitions-db / vuln-definitions-mobile 官方四档为 critical|high|medium|low（低危→low；勿与 confidence: low 混淆）
# 例外：report_policy: program_table 且目标程序自带档位表时，vuln-definitions 路径可写 medium/low（见 shared/severity-policy.md）
severity_rule: "injection.md#C1"  # 必填：vuln-definitions 条款号；OH 用 severity-levels.md#H5 或 openharmony.md#H5；Chrome 用 severity-levels.md#H4 或 chromium.md#H4；数据库用 severity-levels.md#H2 或 database.md#H2；移动端用 severity-levels.md#H5 或 mobile.md#H5
# Web 领域类型示例：ai-agent.md#C1 / client-side.md#H3 / logic-flaw.md#H1 / component.md#H2 / cloud-native.md#C2 / crypto.md#C2
# 定级调整器示例：severity-levels.md#ADJ-C1（链路终态）/ severity-levels.md#ADJ-B1（修复绕过）/ severity-levels.md#ADJ-E1（预发同构）
confidence: high | medium        # 禁止 low（含 OH）
cwe: CWE-xxx
cvss_hint: "9.8"                 # 可选兼容字段：粗估；新报告优先用下方 cvss 块
cvss:                            # 可选但推荐：vuln-scoring 按所选版本填写
  version: "3.1"                 # "3.1" | "4.0"
  vector: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H"
  # v4 例: "CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N"
  base_score: 9.8
  nomenclature: null             # 仅 v4 常用：CVSS-B | CVSS-BT | CVSS-BE | CVSS-BTE
cvss_alt:                        # 可选：另一版本对照
  version: "4.0"
  vector: "CVSS:4.0/..."
  base_score: 9.3
  nomenclature: CVSS-B

# 定级可复现字段（vuln-definitions 路径推荐必填；规模 × 敏感度矩阵见 severity-levels.md §7）
data_scale: full_dump            # none | single | enumerable | full_dump
data_sensitivity: high           # low | medium | high
environment: prod                # prod | preprod | dev（调整条款 ADJ-E1–E3）
chain_terminal_severity: null    # critical | high | medium | null；ADJ-C1 链路终态用

# 台账字段（关联与复报，见 severity-levels.md §8）
dedup_key: "<入口>|<主洞文件:函数:行>|<基线仓@sha>"  # 推荐必填：三元组去重键；三者全同即同一漏洞
related_findings: []             # 同根因 / 打包内的兄弟 finding id
related: null                    # 同源或互补服务端的 id（如 hardcoded key 与其服务端硬编码实现）
duplicate_of: null               # 完全重复（ADJ-B2）；定级修正或补证据优先原地更新，新建条目须填本字段
regression_of: null              # 修复绕过，指向原 finding（ADJ-B1）
activity: null                   # 活动标签（集中活动期项目）
report_policy: ch_only           # ch_only（默认）| program_table（见 shared/severity-policy.md）

# Web 领域（目标为 Web 应用 / 控制台 / API 时推荐；见 vuln-definitions 的 web-asset-scope.md）
web_asset: core_web              # core_web | console | api_gateway | static_frontend | marketing | mobile_webview | self_oss | ci_runner | dev_tool | third_party_hosted | edge_cdn
web_scope: in_scope              # in_scope | in_scope_with_conditions | out_of_scope | unlisted

# 影响
impact: |
  攻击者能做什么；影响范围（用户/租户/数据/主机）

# 前提
preconditions:
  - 网络可达: 公网/内网
  - 认证: 未认证 | 普通用户 | 同租户他人 | 跨租户 | 受限管理角色   # 受限管理角色 = 有管理角色但对目标资源无权限；需证明取得该角色之外的额外能力

# 证据
evidence:
  whitebox:
    source: "文件:行 — 攻击者输入点"
    sink: "文件:行 — 危险调用"
    path: "简要数据流"
    code_refs:
      - path: src/foo.py
        lines: "42-58"
  blackbox:
    requests:
      - step: 1
        method: POST
        url: https://target/api/...
        headers: {}
        body: "..."
        response_summary: "status / 关键差异"
    oob: "可选 DNS/HTTP 回调证据"
    timing_ms: null

# 利用摘要（不要完整攻击武器化 exploit；给验证路径即可）
exploitability: |
  最短利用路径描述

# 修复
remediation:
  short: 一句话修复
  detail: |
    参数化 / 鉴权 / 白名单 等具体建议

# 否决说明：若最终决定不报，写在进度文件，不要进入 findings

# 系统类 / OpenHarmony（用 vuln-definitions-oh 时必填）
mechanism: UAF                     # 公告机理 ID，见 mechanism-types.md（MW/MR/UAF/AUTHZ/…）
phone_os_class: I1                 # Phone OS 形态 ID，如 I1 / K5 / W6 / E5
asset_repo: communication_dsoftbus # 官方 bounty 名单中的仓名（精确匹配）
asset_scope: in_list_first_party   # in_list_first_party | in_list_stale | in_list_third_party | in_list_upstream_kernel | in_list_vendor | in_list_non_runtime | not_in_list
subject_revision: "<仓>@<sha>"     # Job 钉扎；可与现树不同
live_checked: "<后继仓>@<sha> <日期> | not_checked"

# 浏览器类 / Chrome（用 vuln-definitions-chrome 时必填）
chrome_class: P2                   # 浏览器形态 ID，如 P1 / M3a / W2 / I1 / A1
chrome_process: renderer           # browser | renderer | gpu | network | utility | kernel | other
chrome_sandbox: sandboxed          # unsandboxed | sandboxed | platform_dependent
security_impact: stable            # stable | beta | dev | head | none
miracleptr: not_protected          # protected | needs_manual_analysis | not_protected | n/a
vrp_eligible: true                 # 可选：对照 vrp-rules.md；false 仍可 reportable

# 数据库类（用 vuln-definitions-db 时必填）
db_class: H2                       # 数据库形态 ID，如 A1 / P2 / Q3 / X1 / C2 / F1（见 db-vuln-types.md）
target_asset: clickhouse_oss       # clickhouse_oss | clickhouse_cloud | langfuse_cloud | <other-db>
vrt_priority: P2                   # Bugcrowd 项目官方档（P1–P4；非 Bugcrowd 目标可省）
bounty_eligible: true              # 可选：对照 bugcrowd-rules.md；false 仍可 reportable；不改 severity

# 移动端类 / Android · iOS App（用 vuln-definitions-mobile 时必填）
mobile_class: AD2                  # 移动端形态 ID，如 AD1 / AW1 / AP1 / AT4 / IU1（见 mobile-vuln-types.md）
platform: android                  # android | ios
component: exported-activity        # 如 exported-activity | webview | content-provider | url-scheme | permission | …
attacker: remote_link              # remote_link | malicious_app | nearby_mitm | local_rooted
prereq: user_click                 # none | user_click | non_latest_version | rooted | specific_config | multi_step
bounty_eligible: true              # 可选：HackerOne 惯例或 google-android-devices-rules.md；false 仍可 reportable；不改 severity
```

## 命名约定

- `rule_id` / `vuln_type` 使用 plugin 目录名：`injection`、`rce`、`ssrf`、`authz`、`deserialization`、`file-access`、`xxe`、`secrets`（通用机理八类）与 `client-side`、`logic-flaw`、`ai-agent`、`component`、`cloud-native`、`crypto`（Web 领域六类，定义见 `vuln-definitions/references/<type>.md`）
- 白盒 skill 名：`wb-<type>`；黑盒：`bb-<type>`（当前仅通用机理八类有成对插件；Web 领域六类只有定义与定级，`severity_rule` 直接填 `<type>.md#<等级>`）
- 严重度语义：`vuln-definitions`；数值评分：`vuln-scoring`（**CVSS v3.1 或 v4.0**）
- 系统类（OH / Phone OS）另填 `mechanism`、`phone_os_class`、`asset_repo`、`asset_scope`；名单与分桶见 `vuln-definitions-oh` 的 `asset-scope.md`。`asset_scope` 不是 `in_list_first_party` 时默认不进正式报告（三方/上游内核仅默认路径独立 e2e 可例外）
- 浏览器类（Chrome / Chromium）另填 `chrome_class`、`chrome_process`、`chrome_sandbox`、`security_impact`；可选 `vrp_eligible`。沙箱、分桶与 VRP 资格见 `vuln-definitions-chrome` 的 `process-sandbox.md` / `asset-scope.md` / `vrp-rules.md`
- 数据库类（ClickHouse 等 DBMS / 数据库云平台）另填 `db_class`、`target_asset`、`vrt_priority`；可选 `bounty_eligible`。形态表、资产范围与 Bugcrowd 纪律见 `vuln-definitions-db` 的 `db-vuln-types.md` / `asset-scope.md` / `bugcrowd-rules.md`
- 移动端类（Android / iOS App 应用层）另填 `mobile_class`、`platform`、`component`、`attacker`、`prereq`；可选 `bounty_eligible`。形态表、攻击面与项目规则见 `vuln-definitions-mobile` 的 `mobile-vuln-types.md` / `attack-surfaces.md` / `google-android-devices-rules.md`
- **报告门槛**：`wb-*` / `bb-*` 只写 `critical|high`；`vuln-definitions-oh`、`vuln-definitions-chrome`、`vuln-definitions-db` 与 `vuln-definitions-mobile` 写官方四档 `critical|high|medium|low`。四种路径 `confidence` 均禁止 `low`（官方 `severity: low` 是低危档，不是置信度）
- **口径开关**：默认 `report_policy: ch_only`（仅 critical/high 进正式 finding）；目标程序自带官方档位表时可置 `program_table`，此时 `vuln-definitions` 路径的 `medium`/`low` 可写入正式 finding（`none` 仍不写）。开关只决定「是否写入」，不改 `severity`；见 `shared/severity-policy.md`
- **定级可追溯**：数据面 finding 另填 `data_scale` / `data_sensitivity` / `environment`；链路类填 `chain_terminal_severity`；复报与绕过填 `dedup_key` / `related_findings` / `duplicate_of` / `regression_of`；活动期项目填 `activity`
- **去重与修订纪律**：入口 + 主洞（文件、函数、行号）+ 基线（仓@commit）三者全同为同一漏洞，只允许 1 条主 `finding` 计数；修订定级或补充证据必须原地更新或填写 `duplicate_of`，不得新建重复有效条目。对外交付脱敏与证据卫生见 `shared/delivery-hygiene.md`

## CVSS 字段纪律

- 支持 **v3.1** 与 **v4.0**；`version` 与 `vector` 前缀必须一致  
  - `3.1` → `CVSS:3.1/` + Base 8 项（AV/AC/PR/UI/S/C/I/A）  
  - `4.0` → `CVSS:4.0/` + Base 11 项（含 AT 与 VC/VI/VA/SC/SI/SA）  
- **默认**主版本 `3.1`；用户/数据源指定或需 FIRST v4 时用 `4.0`；对照时主块 + `cvss_alt`  
- `base_score` 须与向量一致；不确定时宁可省略分数并说明，勿编造  
- `severity` 仍以 `severity_rule` 定性为准；CVSS 不能单独把 medium 抬进 `wb-*`/`bb-*` 正式报告（OH / Chrome / DB / Mobile 四档由定性条款决定，不靠分数抬档）  
- 完整流程与按需加载见 `vuln-scoring` 插件  

## 形式化验证证据块（`vulnology`，可选 / 调度器自动核验）

当目标运行在启用 [DeepSonar-Vulnology](https://github.com/SummerSec/DeepSonar-Vulnology) 的 DeepSonar 调度器上时，可在支持 Fact（`body_json.vulnology`）或 Finding（`raw_json.vulnology`）中附加结构化 `vulnology` 块。**Agent 无需在沙箱内运行 Lean**，由 DeepSonar 调度器自动提交 Lean 4 内核校验：试用阶段默认观察兼容模式，向 Hub 与 Agent 透传 `formal_verified`、`reason`、`failed_gates` 与 `correction_hint` 便于决定返工，不阻断原有流程；开启硬门后不通过即打回 `rework`。

```yaml
vulnology:
  rule: "finding.gate"   # 或 "claim.gates" | "severity.matrix" | "CWE-125" | "CWE-787" | "CWE-190" | "CWE-362" | "CWE-416" | "CWE-415" | "mech.logic-replay" | "mech.<vuln_type>"
  expect: "vulnerable"   # 轨迹见证类规则（CWE-362/367/416/415、mech.logic-replay）禁止传 "safe"
  evidence: {}           # 按所选规则填写结构化前提；缺证据时不得虚构布尔值
```

- **高频选用**：整条 Finding 门禁与定级复核用 `finding.gate`；数据面规模×敏感度矩阵与 ADJ 调整用 `severity.matrix`；缓冲区越界/算术区间用 `CWE-125`/`CWE-787`/`CWE-190`；并发竞态/UAF/Double-Free/配额重放用 `CWE-362`/`CWE-416`/`CWE-415`/`mech.logic-replay`
- **前提诚实**：仅填已有真实证据支撑的字段；被调度器拒绝时按返回的 `failed_gates` 与 `correction_hint` 补齐实证或调整档位/分类后重提
- 完整 34 条规则字段清单见 `DeepSonar-Vulnology` 的 `deepsonar-vulnology list` 与 `DESIGN.md`
