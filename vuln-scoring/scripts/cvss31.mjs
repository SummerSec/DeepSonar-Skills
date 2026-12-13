#!/usr/bin/env node
// 零依赖 CVSS v3.1 Base Score 确定性计算器（严格遵循 FIRST CVSS v3.1 规范）。
// 用法：
//   node vuln-scoring/scripts/cvss31.mjs "CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:H/I:L/A:N"
//   node vuln-scoring/scripts/cvss31.mjs "CVSS:3.1/..." --verify 8.2
//   node vuln-scoring/scripts/cvss31.mjs --self-test

const WEIGHTS = {
  AV: { N: 0.85, A: 0.62, L: 0.55, P: 0.2 },
  AC: { L: 0.77, H: 0.44 },
  PR_U: { N: 0.85, L: 0.62, H: 0.27 },
  PR_C: { N: 0.85, L: 0.68, H: 0.5 },
  UI: { N: 0.85, R: 0.62 },
  CIA: { N: 0.0, L: 0.22, H: 0.56 },
};

/** FIRST CVSS v3.1 Appendix A 官方 Roundup 函数（防浮点精度漂移）。 */
function roundup(input) {
  const intInput = Math.round(input * 100000);
  if (intInput % 10000 === 0) {
    return intInput / 100000.0;
  }
  return (Math.floor(intInput / 10000) + 1) / 10.0;
}

export function scoreToSeverity(score) {
  if (score === 0) return "none";
  if (score <= 3.9) return "low";
  if (score <= 6.9) return "medium";
  if (score <= 8.9) return "high";
  return "critical";
}

export function calculateCvss31(vector) {
  if (typeof vector !== "string" || !vector.startsWith("CVSS:3.1/")) {
    throw new Error("向量必须以 CVSS:3.1/ 开头");
  }
  const parts = vector.slice("CVSS:3.1/".length).split("/");
  const m = {};
  for (const part of parts) {
    const [k, v] = part.split(":");
    if (!k || !v) throw new Error(`无效指标片段：${part}`);
    if (k in m) throw new Error(`重复指标：${k}`);
    m[k] = v;
  }

  const required = ["AV", "AC", "PR", "UI", "S", "C", "I", "A"];
  for (const k of required) {
    if (!(k in m)) throw new Error(`缺少必填 Base 指标：${k}`);
  }
  if (!(m.AV in WEIGHTS.AV)) throw new Error(`无效 AV：${m.AV}`);
  if (!(m.AC in WEIGHTS.AC)) throw new Error(`无效 AC：${m.AC}`);
  if (m.S !== "U" && m.S !== "C") throw new Error(`无效 S：${m.S}`);
  const prTable = m.S === "C" ? WEIGHTS.PR_C : WEIGHTS.PR_U;
  if (!(m.PR in prTable)) throw new Error(`无效 PR：${m.PR}`);
  if (!(m.UI in WEIGHTS.UI)) throw new Error(`无效 UI：${m.UI}`);
  for (const k of ["C", "I", "A"]) {
    if (!(m[k] in WEIGHTS.CIA)) throw new Error(`无效 ${k}：${m[k]}`);
  }

  const iss = 1 - (1 - WEIGHTS.CIA[m.C]) * (1 - WEIGHTS.CIA[m.I]) * (1 - WEIGHTS.CIA[m.A]);
  const impact =
    m.S === "U"
      ? 6.42 * iss
      : 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15);
  const exploitability = 8.22 * WEIGHTS.AV[m.AV] * WEIGHTS.AC[m.AC] * prTable[m.PR] * WEIGHTS.UI[m.UI];

  let baseScore;
  if (impact <= 0) {
    baseScore = 0.0;
  } else if (m.S === "U") {
    baseScore = roundup(Math.min(impact + exploitability, 10));
  } else {
    baseScore = roundup(Math.min(1.08 * (impact + exploitability), 10));
  }

  return {
    version: "3.1",
    vector,
    base_score: Number(baseScore.toFixed(1)),
    base_severity: scoreToSeverity(baseScore),
    metrics: Object.fromEntries(required.map((k) => [k, m[k]])),
  };
}

function runSelfTest() {
  // 对照 FIRST CVSS v3.1 官方计算器与历史真实案例（含 Afterpay #6 向量）
  const cases = [
    ["CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H", 9.8, "critical"],
    ["CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H", 10.0, "critical"],
    ["CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:H/I:L/A:N", 8.2, "high"],
    ["CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:C/C:H/I:L/A:N", 6.9, "medium"],
    ["CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H", 8.8, "high"],
    ["CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N", 7.5, "high"],
    ["CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N", 6.1, "medium"],
    ["CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H", 7.8, "high"],
    ["CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N", 5.3, "medium"],
    ["CVSS:3.1/AV:P/AC:H/PR:H/UI:R/S:U/C:L/I:N/A:N", 1.6, "low"],
    ["CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N", 0.0, "none"],
  ];
  for (const [vec, expScore, expSev] of cases) {
    const res = calculateCvss31(vec);
    if (res.base_score !== expScore || res.base_severity !== expSev) {
      console.error(`FAIL ${vec}: expected ${expScore}/${expSev}, got ${res.base_score}/${res.base_severity}`);
      process.exit(1);
    }
  }
  console.log(`✓ CVSS v3.1 self-test passed (${cases.length} vectors)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  if (args.includes("--self-test")) {
    runSelfTest();
    process.exit(0);
  }
  const vector = args[0];
  if (!vector) {
    console.error("用法: node vuln-scoring/scripts/cvss31.mjs <CVSS:3.1/...> [--verify <score>] | --self-test");
    process.exit(2);
  }
  const result = calculateCvss31(vector);
  const vIdx = args.indexOf("--verify");
  if (vIdx >= 0) {
    const expected = Number(args[vIdx + 1]);
    if (Number.isNaN(expected)) {
      console.error("错误: --verify 后必须提供数值分数");
      process.exit(2);
    }
    if (result.base_score !== expected) {
      console.error(`MISMATCH: ${vector} 实算 ${result.base_score} (${result.base_severity}) ≠ 宣称 ${expected}`);
      process.exit(1);
    }
  }
  console.log(JSON.stringify(result, null, 2));
}
