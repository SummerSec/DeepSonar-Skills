# CWE 证据 Schema 与适配器清单（12 组 / 32 个直验 CWE）

本文件列出 `vulnology` 原生验证器（锁定 `leanprover/lean4:v4.19.0`）当前支持的全部 32 个直验 CWE 适配器、核验模式、父级自动提升链（`lifted_parents`）以及强类型 `evidence` 字段要求。

## 1. 请求体顶层 Schema

```json
{
  "cwe": "CWE-862",
  "expect": "vulnerable",
  "sources": [
    {
      "id": "handler-authz",
      "path": "src/api/admin.py",
      "sha256": "<全文 64 位小写 hex SHA-256>",
      "start_byte": 120,
      "end_byte": 480,
      "fragment_sha256": "<[start_byte, end_byte) 字节切片的 SHA-256>"
    }
  ],
  "evidence": {}
}
```

字段规则：
- `cwe`（必填）：精确匹配下方 32 个 `CWE-*` 编号之一。
- `expect`（可选，默认 `"vulnerable"`）：仅允许 `"vulnerable"` 或 `"safe"`。当目标 CWE 模式为 `witness` 时，提交 `"safe"` 会被内核直接拒绝（`rejected`）。
- `sources`（强制推荐）：绑定目标仓库文件相对路径（相对于 `--base-dir`）、全文 `sha256` 及可选字节切片 `start_byte` / `end_byte` / `fragment_sha256`；任意哈希或越界不匹配都会导致内核返回 `rejected`。
- `evidence`（必填）：严格按目标 CWE 所属组的强类型字段填写，缺字段或类型不匹配返回 `rejected`。

---

## 2. 12 组 / 32 个直验 CWE 字段明细

### 组 1：访问控制（`decidable`）
- 支持：`CWE-862`（提升 `CWE-285`、`CWE-284`）、`CWE-863`（提升 `CWE-285`、`CWE-284`）、`CWE-285`、`CWE-284`
- 必填字段：
  - `in_scope` (`bool`)、`required` (`bool`)、`intended` (`bool`)、`specified` (`bool`)、`effective` (`bool`)
  - `check` (`bool | null`)：`null` 表示缺失授权检查，`true`/`false` 表示检查放行/拒绝结果

### 组 2：缓冲区边界（`decidable`）
- 支持：`CWE-125`（提升 `CWE-119`）、`CWE-787`（提升 `CWE-119`）、`CWE-119`
- 必填字段：
  - `in_scope` (`bool`)、`extent` (`Nat`，非负整数缓冲区长度)、`offset` (`Int`，可为负的访问偏移)、`op` (`"read" | "write"`)

### 组 3：SQL 注入（`decidable`）
- 支持：`CWE-89`（提升 `CWE-943`、`CWE-74`、`CWE-138`）
- 必填字段：
  - `in_scope`, `received`, `externally_influenced`, `constructed`, `contains_special_element`, `accesses_data_store`, `is_sql`, `preserves_intended_meaning`（全为 `bool`）

### 组 4：命令注入（`decidable`）
- 支持：`CWE-78`（提升 `CWE-77`、`CWE-74`、`CWE-138`）、`CWE-77`（提升 `CWE-74`、`CWE-138`）
- 必填字段：
  - `in_scope`, `received`, `externally_influenced`, `constructed`, `contains_special_element`, `is_os_command`, `preserves_intended_meaning`（全为 `bool`）

### 组 5：整数溢出与下溢（`decidable`）
- 支持：`CWE-190`（提升 `CWE-682`）、`CWE-191`（提升 `CWE-682`）
- 必填字段：
  - `in_scope` (`bool`)、`lower` (`Int`)、`upper` (`Int`)、`produced` (`Int | null`)、`approved_result` (`bool`)、`consumed_for_security` (`bool`)
  - 可选字段：`left` (`Int`，默认 `0`)、`right` (`Int`，默认 `0`)、`exact` (`Int`，默认 `left - right`)

### 组 6：路径穿越（`decidable`）
- 支持：`CWE-23`（提升 `CWE-22`、`CWE-706`）、`CWE-36`（提升 `CWE-22`、`CWE-706`）、`CWE-22`（提升 `CWE-706`）
- 必填字段：
  - `in_scope`, `supplied`, `externally_constructed`, `special_resolution`, `resolves`, `beneath_root`, `parent_traversal`, `base_redirection`, `used_resource`（全为 `bool`）

### 组 7：HTTP GET 敏感查询参数（`decidable`）
- 支持：`CWE-598`
- 必填字段：
  - `method` (`string | null`)、`units` (`string[]`，查询参数单元列表)、`sensitive` (`string[]`，敏感字段列表)

### 组 8：Web 安全 — XSS / SSRF / CSRF（`decidable`）
- **`CWE-79`**（提升 `CWE-74`、`CWE-138`）：`in_scope`, `received`, `externally_influenced`, `constructed`, `contains_special_element`, `preserves_intended_meaning`, `cross_principal`, `browser_active_control`（全为 `bool`）
- **`CWE-918`**：`is_server`, `received_url`, `fetched_destination`, `destination_expected`, `admits_unintended_destination`（全为 `bool`）
- **`CWE-352`**：`is_web`, `in_scope`, `received`, `must_validate`, `user_intended`, `unauthorized_initiator`（全为 `bool`）、`csrf_check` (`bool | null`)

### 组 9：认证、硬编码凭据与证书校验（`decidable`）
- **`CWE-287`**、**`CWE-306`**（提升 `CWE-287`）：`in_scope`, `reached`（必填 `bool`）、`check` (`bool | null`)；可选 `required` (`true`)、`has_claimed_identity` (`true`)、`evidence_supports_claim` (`false`)、`requires_provable_identity` (`false`)、`significant_resources` (`false`)
- **`CWE-798`**：`in_scope`, `reached`, `has_credential`, `used`, `embedded`, `can_replace`（全为 `bool`）
- **`CWE-295`**：`in_scope`, `received`, `must_validate`, `certificate_valid`（全为 `bool`）、`check` (`bool | null`)

### 组 10：反序列化与代码注入（`decidable`）
- **`CWE-502`**：`origin_trusted`, `admissible`, `decoded`, `ensures_valid`（全为 `bool`）
- **`CWE-94`**（提升 `CWE-74`、`CWE-138`）：`in_scope`, `received`, `externally_influenced`, `constructed`, `contains_special_element`, `reaches_code_use`, `preserves_intended_meaning`（全为 `bool`）

### 组 11：内存与资源生命周期
- **`CWE-476`**（`decidable`）：`in_scope`, `dereferences`, `expected_valid`, `is_null`（全为 `bool`）
- **`CWE-416`**（**`witness`**，提升 `CWE-672`）、**`CWE-415`**（**`witness`**）：`in_scope` (`bool`)、`events` (`string[]`，合法值仅 `"alloc"` | `"use"` | `"free"`)
- **`CWE-772`**（`decidable`，提升 `CWE-404`）、**`CWE-404`**（`decidable`）：`in_scope` (`bool`)、`release_due` (`bool`)、`events` (`string[]`，合法值仅 `"acquire"` | `"end_lifetime"` | `"release"` | `"corrupt_release"`)

### 组 12：并发竞态与 TOCTOU（`witness`）
- **`CWE-362`**（**`witness`**，提升 `CWE-662`）：`in_scope`, `shared`, `requires_exclusive`（全为 `bool`）、`events` (`[{"op": "enter_exclusive"|"exit_exclusive"|"modify", "actor": <Nat>}, ...]`)
- **`CWE-367`**（**`witness`**）：`in_scope` (`bool`)、`events` (`string[]`，合法值仅 `"check"` | `"invalidate"` | `"restore"` | `"use"`)

---

## 3. 与 `vuln-definitions` `vuln_type` 映射速查

仅用于路由到对应定级文件；最终 `vuln_type` 与 `severity_rule` 仍由 `vuln-definitions` 裁定：

| Vulnology CWE 组 | 常见映射 `vuln_type` |
| --- | --- |
| `CWE-862` / `863` / `285` / `284` / `287` / `306` | `authz` |
| `CWE-89` / `78` / `77` | `injection` |
| `CWE-94` | `rce` |
| `CWE-918` | `ssrf` |
| `CWE-502` | `deserialization` |
| `CWE-23` / `36` / `22` | `file-access` |
| `CWE-798` / `598` | `secrets` |
| `CWE-79` / `352` | `client-side` |
| `CWE-295` | `crypto` |
| `CWE-125` / `787` / `119` / `190` / `191` / `476` / `416` / `415` / `772` / `404` / `362` / `367` | 按目标领域路由（`vuln-definitions-oh` / `vuln-definitions-chrome` / `vuln-definitions-db` / `vuln-definitions-mobile` 或 `vuln-definitions`） |
