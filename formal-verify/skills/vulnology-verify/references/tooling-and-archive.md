# 工具约束、源码 SHA-256 锚定与归档步骤

本文件规定 `vulnology` CLI 的运行前置、源码字节区间摘要计算、有界执行与脱敏归档步骤，以及许可证合规边界。

## 1. 冻结工具基线与禁止行为

- 运行期二进制路径（拟议镜像基线）：`/opt/deepsonar/vulnology/bin/vulnology`（或已加入 `PATH`）
- 预编译 `.olean` 目录：`VULNOLOGY_OLEAN_DIR=/opt/deepsonar/vulnology/lib/lean`（对应 `leanprover/lean4:v4.19.0`）
- 离线运行特性：单次 `verify` 完全离线，无需出网（`allow_egress=false` 可运行），典型耗时 < 100 ms，峰值内存 < 512 MiB。
- **禁止行为**：
  - 禁止执行 `curl | sh` 安装 `elan` 或下载 Lean 工具链；
  - 禁止在沙箱内后台启动常驻 `vulnology serve` 进程或注册 MCP；
  - 禁止修改或伪造 `/workspace/.deepsonar/runtime-manifest.json`。

### 前置检查命令
```bash
# 1. 在 DeepSonar 沙箱中校验 runtime-manifest.json 已冻结 formal.vulnology.cli（缺失即停止）
# 2. 校验 CLI 离线可用并导出支持的 CWE 清单
mkdir -p /workspace/evidence
vulnology list > /workspace/evidence/vulnology-list.json
```

## 2. 源码字节区间 SHA-256 精确锚定

提交 `sources` 前，使用脚本按 UTF-8 原始字节计算文件全文与片段切片的 SHA-256（禁止人工估算字节偏移）：

```python
import hashlib, json
from pathlib import Path

repo = Path("/workspace/repo")
rel_path = "src/api/admin.py"
raw = (repo / rel_path).read_bytes()

# 按 1-based 行号区间 [start_line, end_line] 精确换算字节偏移
lines = raw.splitlines(keepends=True)
start_line, end_line = 12, 28
start_byte = sum(len(x) for x in lines[: start_line - 1])
end_byte = sum(len(x) for x in lines[:end_line])
frag = raw[start_byte:end_byte]

source_entry = {
    "id": "handler-authz",
    "path": rel_path,
    "sha256": hashlib.sha256(raw).hexdigest(),
    "start_byte": start_byte,
    "end_byte": end_byte,
    "fragment_sha256": hashlib.sha256(frag).hexdigest(),
}
print(json.dumps(source_entry, indent=2))
```

## 3. 有界执行与脱敏归档（DeepSonar Control API 对齐）

在沙箱清理前保留原始请求 JSON、原始内核响应 JSON、脱敏 stderr、退出码、超时/截断标记与镜像 digest：

```bash
mkdir -p /workspace/evidence
set +e
timeout --signal=TERM --kill-after=5s 30s \
  vulnology verify /workspace/evidence/vulnology-request.json --base-dir /workspace/repo \
  > /workspace/evidence/vulnology.stdout \
  2> /workspace/evidence/vulnology.stderr
printf '%s' "$?" > /workspace/evidence/vulnology.exit
set -e

python3 - <<'PYARCHIVE'
import hashlib, json, os
from pathlib import Path

w = Path("/workspace")
manifest_path = w / ".deepsonar/runtime-manifest.json"
m = json.loads(manifest_path.read_text(encoding="utf-8"))
cap_entry = next(x for x in m["cli_capabilities"] if x["id"] == "formal.vulnology.cli")
assert m["job_id"] and m["attempt_id"]
cap = min(cap_entry.get("limits", {}).get("max_output_bytes", 1048576), 1048576)

def capture(p: Path):
    raw = p.read_bytes()
    truncated = len(raw) > cap
    text = raw[:cap].decode("utf-8", errors="replace")
    for env_key in ("DEEPSONAR_API_TOKEN", "DEEPSONAR_GATEWAY_TOKEN"):
        val = os.environ.get(env_key)
        if val:
            text = text.replace(val, "[REDACTED]")
    return text, truncated

req_text, req_cut = capture(w / "evidence/vulnology-request.json")
stdout, out_cut = capture(w / "evidence/vulnology.stdout")
stderr, err_cut = capture(w / "evidence/vulnology.stderr")
code = int((w / "evidence/vulnology.exit").read_text(encoding="utf-8").strip())

try:
    parsed = json.loads(stdout)
except Exception:
    parsed = None

archive = {
    "schema": "deepsonar.vulnology-observation/v1",
    "job_id": m["job_id"],
    "attempt_id": m["attempt_id"],
    "image_digest": m["runtime_image"]["digest"],
    "tool": {"name": "vulnology", "lean_toolchain": "leanprover/lean4:v4.19.0"},
    "argv": ["vulnology", "verify", "/workspace/evidence/vulnology-request.json", "--base-dir", "/workspace/repo"],
    "exit_code": code,
    "timed_out": code == 124,
    "request_sha256": hashlib.sha256((w / "evidence/vulnology-request.json").read_bytes()).hexdigest(),
    "request_json": req_text,
    "request_truncated": req_cut,
    "response_json": stdout,
    "response_parsed": parsed,
    "response_truncated": out_cut,
    "stderr": stderr,
    "stderr_truncated": err_cut,
    "analysis_limits": {
        "timeout_ms": 30000,
        "max_output_bytes": cap,
        "note": "Conditional soundness proof over supplied structured evidence only; does not independently verify source semantics or replace dynamic PoC / independent Verify."
    }
}

obs_path = w / "evidence/vulnology-observation.json"
obs_path.write_text(json.dumps(archive, ensure_ascii=False, indent=2), encoding="utf-8")

key = f"vulnology/{m['job_id']}/observation.json"
(w / "evidence/vulnology-publish.json").write_text(json.dumps({
    "scope": "project",
    "source_path": str(obs_path),
    "key": key,
    "content_type": "application/json"
}, ensure_ascii=False), encoding="utf-8")

verdict = (parsed or {}).get("verdict", "invalid_output")
cwe = (parsed or {}).get("cwe", "unknown")
lifts = (parsed or {}).get("lifted_parents", [])

(w / "evidence/vulnology-fact.json").write_text(json.dumps({
    "title": f"Vulnology formal check ({cwe}: {verdict})",
    "description": (
        f"Lean 4 kernel verdict={verdict}, lifted_parents={lifts}. "
        "Agent-reported formal observation anchored by request/source digests; "
        "premise accuracy and exploitability require independent Verify."
    ),
    "artifact": {
        "extensions": {
            "formal.vulnology-cli": {
                "evidence_key": key,
                "cwe": cwe,
                "verdict": verdict,
                "lifted_parents": lifts
            }
        }
    }
}, ensure_ascii=False), encoding="utf-8")
PYARCHIVE
```

在 DeepSonar 沙箱中随后按 `deepsonar-control` 经 Control API 提交：
1. `POST /operations/publish_shared_asset`（body 为 `evidence/vulnology-publish.json`，确认 `accepted: true`）；
2. `POST /operations/emit_fact`（body 为 `evidence/vulnology-fact.json`，确认 `accepted: true`；失败时读取 `RepairFeedback` 修正，不得绕过控制通道）。

## 4. 许可证与使用边界

- 上游 **[Vulnology](https://github.com/chainreactors/vulnology)** 采用 **PolyForm Noncommercial License 1.0.0**（仅限非商业用途；商业用途须先联系 ChainReactors 获取授权）。
- 本插件的 Markdown 文档与归档脚本遵循本仓 `Apache-2.0` 许可证，且**不包含**任何 `vulnology` 源码或二进制文件；运行 `vulnology` 二进制前须自行确认目标项目符合上游许可证要求。
