# 五态核验结论与门禁规则

本文件规定 `vulnology` 返回结果的强制处置矩阵、公理审计检查、条件可靠性边界，以及移交 `vuln-definitions` 定级的规则。

## 1. 五态 `verdict` 处置矩阵

| `verdict` | 内核含义 | 必须执行动作 | 禁止动作 |
| --- | --- | --- | --- |
| `proved` | 在给定 `evidence` 前提下，Lean 4 内核证成漏洞命题成立 | 1. 核对 `axioms` 仅含标准内核公理（`propext` / `Quot.sound` / `Classical.choice`）<br>2. 核对 `verified_sources` 非空（若请求带 `sources`）<br>3. 归档观察包，携带 `cwe` 与 `lifted_parents` 移交 `vuln-definitions` 定级与独立 Verify | 禁止直接填 `severity`；禁止自行标记 `verified` / `confirmed_vuln`；禁止跳过动态 PoC 或终态门槛检查 |
| `safe` | 仅限 `decidable` 模式且 `expect: "safe"`，内核证成给定前提满足安全边界 | 归档为条件安全观察，在说明中逐条列出所依赖的 `evidence` 前提与源码摘要 | 禁止将局部条件安全外推为“整个服务或模块无漏洞” |
| `refuted` | 给定前提下漏洞不成立，内核已证明其否命题 | 拦截该线索作为漏洞上报；重新核对源码行，确认无误后在进度记录中写入排除依据 | 禁止为强行得出 `proved` 而修改 `evidence` 布尔字段 |
| `overclaim_rejected` | 请求宣称（如 `expect: "safe"`）与内核形式化事实冲突 | 立即撤回冲突宣称，重新检查前提与结论方向，并归档本次拒绝记录 | 禁止忽略 `overclaim_rejected` 仍输出安全结论 |
| `rejected` | 缺失字段、JSON 格式错误、`sources` SHA-256/字节区间不匹配、未构成有效轨迹见证，或对 `witness` 模式提交 `expect: "safe"` | 读取 `error` 字段分类处理：<br>- 若为 `sources` 偏移/哈希计算错误或字段遗漏，按真实源码重新计算复验<br>- 若为 `witness` 轨迹未触发（如未发生 UAF/竞态），保持“未证成”状态并补充动态观测 | 禁止删除 `sources` 逃避摘要核验；禁止伪造未观测到的轨迹事件；禁止把 `rejected` 写成“已验证安全” |

## 2. 公理足迹硬检查

每次收到 `proved`、`safe` 或 `refuted` 后，检查响应中的 `axioms` 列表：
- **仅允许**：`propext`、`Quot.sound`、`Classical.choice`（或其子集）。
- 若出现任何非标准公理、`sorryAx` 或空响应错误：立即将该次核验记为失效，不得作为支持性证据移交。

## 3. 条件可靠性边界（必须随报告保留）

`vulnology` 核验满足**条件可靠性（Conditional Soundness）**：

1. **已证明部分**：从结构化 `evidence` 到目标 CWE（及 `lifted_parents`）的推导链经 Lean 4 C++ 内核检验无逻辑跳跃；且 `sources` 中声明的源码片段与仓库当前字节内容 SHA-256 一致。
2. **未证明部分**：
   - 上游 Agent 提取的布尔前提（如 `preserves_intended_meaning: false`、`required: true`）是否忠实反映真实代码与运行环境；
   - 漏洞在目标部署环境中是否网络可达、是否满足终态危害门槛与授权范围。

因此，本 skill 的输出仅作为**强化证据链与过滤逻辑误报的门禁**，不能替代：
- `vuln-definitions`（及域定义插件）的定级与排除条款（INV / Gate）；
- 沙箱动态复现、PoC 与平台独立 Verify。

## 4. 移交定级与 Finding 骨架约束

移交给定级插件前，核验摘要必须保留：
- `cwe`（直接核验编号）与 `lifted_parents`（父级 CWE 链，便于 SARIF / 归类对齐）
- `verdict`、`axioms`、`verified_sources`、`elapsed_ms`
- 匹配代码位置（相对路径 + 行号 + 字节区间 `[start_byte, end_byte)`）
- `formal_only: true` 与 `severity: null`（明确标注尚未定级）
- 最终 finding 字段格式遵守 `../../../shared/finding-schema.md`，报告策略遵守 `../../../shared/severity-policy.md`。
