#!/usr/bin/env node
// 仓库一致性校验（零依赖，Node >= 18）。
// 覆盖八类结构与语义契约：
//   1. marketplace.json 条目 version ↔ 各插件 plugin.json；仓库根三处元数据版本一致
//   2. 内部 Markdown 链接目标存在（外链跳过）
//   3. references/*.md 无孤儿（被所属 plugin 的 SKILL.md / README.md 点名）
//   4. 桥接摘要与域插件权威条款的条款 ID 集合一致
//   5. shared/finding-schema.md 中 `X.md#ID` 形式的交叉引用可解析
//   6. finding-schema 的 vuln_type 枚举 ↔ vuln-definitions 的 references/<type>.md ↔ SKILL.md 索引 ↔ classification.md 三处一致
//   7. web_asset / web_scope 枚举 ↔ web-asset-scope 表一致
//   8. 核心指令文件语义门禁（拦截 semantic-rules.md 残留与第 3 层高危宽边界词/否定反转）
// 用法：npm run check   （退出码非 0 表示存在不符合项）

import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, resolve, relative, basename, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKIP_DIRS = new Set([".git", "node_modules"]);
const text = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const rel = (p) => relative(ROOT, p).split(sep).join("/");

/** 解析 JSON；格式错误时返回 null 并记入 failures，避免脚本自身崩溃。 */
function readJson(p) {
  try {
    return JSON.parse(text(p));
  } catch (err) {
    failures.push(`[JSON] ${rel(p)} 解析失败：${err.message}`);
    return null;
  }
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const allFiles = walk(ROOT);
const mdFiles = allFiles.filter((p) => p.endsWith(".md"));
const mdRel = mdFiles.map(rel);
const mdByBase = new Map();
for (const p of mdRel) {
  const b = basename(p);
  if (!mdByBase.has(b)) mdByBase.set(b, []);
  mdByBase.get(b).push(p);
}

const failures = [];
const check = (name, fn) => {
  const found = fn() || [];
  for (const f of found) failures.push(`[${name}] ${f}`);
  console.log(`${found.length ? "✗" : "✓"} ${name}${found.length ? `  (${found.length})` : ""}`);
  for (const f of found) console.log(`    - ${f}`);
};

// ---------- 1. 版本对齐 ----------
check("版本对齐（marketplace ↔ plugin.json ↔ 根元数据）", () => {
  const out = [];
  const mp = readJson(join(ROOT, ".claude-plugin/marketplace.json"));
  for (const entry of mp?.plugins ?? []) {
    const dir = resolve(ROOT, entry.source ?? ".");
    const pj = join(dir, ".claude-plugin/plugin.json");
    if (!existsSync(pj)) {
      out.push(`${entry.name}: 缺少 .claude-plugin/plugin.json（source=${entry.source}）`);
      continue;
    }
    const v = readJson(pj)?.version;
    if (v !== entry.version) out.push(`${entry.name}: plugin.json=${v} ≠ marketplace=${entry.version}`);
  }
  const versions = {};
  for (const p of ["package.json", "plugin.json", ".claude-plugin/plugin.json"]) {
    versions[p] = readJson(join(ROOT, p))?.version;
  }
  const uniq = new Set(Object.values(versions));
  if (uniq.size > 1) {
    out.push(`仓库根版本不一致：${Object.entries(versions).map(([k, v]) => `${k}=${v}`).join(", ")}`);
  }
  return out;
});

// ---------- 2. 内部链接 ----------
check("内部 Markdown 链接可解析", () => {
  const out = [];
  const re = /\]\(([^)\s]+\.md)(#[^)]*)?\)/g;
  for (const file of mdRel) {
    const body = text(join(ROOT, file));
    for (const m of body.matchAll(re)) {
      const target = m[1];
      if (/^(https?:|mailto:)/i.test(target)) continue;
      const asRelative = resolve(ROOT, dirname(file), target);
      const asRooted = resolve(ROOT, target);
      const byBase = mdByBase.has(basename(target));
      if (!existsSync(asRelative) && !existsSync(asRooted) && !byBase) {
        out.push(`${file} → ${target}`);
      }
    }
  }
  return out;
});

// ---------- 3. 孤儿 reference ----------
check("references 无孤儿（被所属 plugin 的 SKILL/README 点名）", () => {
  const out = [];
  const refDirs = allFiles
    .filter((p) => p.endsWith(".md") && basename(dirname(p)) === "references")
    .map((p) => dirname(p));
  for (const dir of new Set(refDirs)) {
    // 索引文本范围：从 references 的父目录向上，直到遇到含 .claude-plugin 的 plugin 根
    const scope = [];
    let cur = dirname(dir);
    for (let i = 0; i < 6; i++) {
      for (const name of readdirSync(cur)) {
        const p = join(cur, name);
        if (statSync(p).isFile() && p.endsWith(".md")) scope.push(p);
      }
      if (existsSync(join(cur, ".claude-plugin"))) break;
      const up = dirname(cur);
      if (up === cur || up.length < ROOT.length) break;
      cur = up;
    }
    const index = scope.map(text).join("\n");
    for (const name of readdirSync(dir)) {
      if (!name.endsWith(".md")) continue;
      if (!index.includes(name)) out.push(`${rel(join(dir, name))} 未被 ${rel(dirname(dir))}/*.md 点名`);
    }
  }
  return out;
});

// ---------- 4. 桥接摘要 ↔ 域插件权威条款 ID ----------
const BRIDGES = {
  "vuln-definitions/references/openharmony.md": "vuln-definitions-oh/references/severity-levels.md",
  "vuln-definitions/references/chromium.md": "vuln-definitions-chrome/references/severity-levels.md",
  "vuln-definitions/references/database.md": "vuln-definitions-db/references/severity-levels.md",
  "vuln-definitions/references/mobile.md": "vuln-definitions-mobile/references/severity-levels.md",
};
check("桥接摘要 ↔ 域插件权威条款 ID 集合一致", () => {
  const out = [];
  const ids = (body) => new Set([...body.matchAll(/\b([CHML]\d{1,2}[a-z]?)\b/g)].map((m) => m[1]));
  for (const [bridge, authority] of Object.entries(BRIDGES)) {
    for (const p of [bridge, authority]) {
      if (!existsSync(join(ROOT, p))) out.push(`缺少文件：${p}`);
    }
    if (!existsSync(join(ROOT, bridge)) || !existsSync(join(ROOT, authority))) continue;
    const b = ids(text(join(ROOT, bridge)));
    const a = ids(text(join(ROOT, authority)));
    const missing = [...a].filter((x) => !b.has(x)).sort();
    const extra = [...b].filter((x) => !a.has(x)).sort();
    if (missing.length) out.push(`${bridge} 缺权威条款：${missing.join(", ")}`);
    if (extra.length) out.push(`${bridge} 多出条款：${extra.join(", ")}`);
  }
  return out;
});

// ---------- 5. finding-schema 交叉引用 ----------
check("finding-schema 的 `X.md#ID` 交叉引用可解析", () => {
  const out = [];
  const schema = "shared/finding-schema.md";
  if (!existsSync(join(ROOT, schema))) return [`缺少 ${schema}`];
  const body = text(join(ROOT, schema));
  const seen = new Set();
  for (const m of body.matchAll(/\b([\w.-]+\.md)#([A-Za-z0-9]+)\b/g)) {
    const [, file, id] = m;
    const key = `${file}#${id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const candidates = mdByBase.get(file) ?? [];
    if (!candidates.length) {
      out.push(`${schema}: 引用的文件不存在 → ${file}`);
      continue;
    }
    const hit = candidates.some((p) => new RegExp(`\\b${id}\\b`).test(text(join(ROOT, p))));
    if (!hit) out.push(`${schema}: ${key} 在 ${file} 中查不到该 ID`);
  }
  return out;
});

// ---------- 6. vuln_type 枚举 ↔ references/<type>.md ↔ SKILL.md ↔ classification.md ----------
check("vuln_type 枚举 ↔ references/<type>.md ↔ SKILL.md ↔ classification.md 一致", () => {
  const out = [];
  const schema = "shared/finding-schema.md";
  const skill = "vuln-definitions/SKILL.md";
  const cls = "vuln-definitions/references/classification.md";
  for (const p of [schema, skill, cls]) {
    if (!existsSync(join(ROOT, p))) out.push(`缺少文件：${p}`);
  }
  if (out.length) return out;
  const enumMatch = text(join(ROOT, schema)).match(/^vuln_type:\s*(.+)$/m);
  if (!enumMatch) return [`${schema}: 未找到 vuln_type 枚举行`];
  const types = enumMatch[1]
    .split("|")
    .map((t) => t.replace(/\(.*?\)/g, "").trim())
    .filter(Boolean);
  const skillBody = text(join(ROOT, skill));
  const clsBody = text(join(ROOT, cls));
  for (const t of types) {
    if (!/^[a-z][a-z0-9-]*$/.test(t)) {
      out.push(`${schema}: vuln_type 枚举项格式异常 → ${t}`);
      continue;
    }
    const ref = `vuln-definitions/references/${t}.md`;
    if (!existsSync(join(ROOT, ref))) out.push(`${schema} 声明了 ${t}，但缺少 ${ref}`);
    const link = `${t}.md`;
    if (!skillBody.includes(link)) out.push(`${t}: ${skill} 索引未点名 ${link}`);
    if (!clsBody.includes(link)) out.push(`${t}: ${cls} 未点名 ${link}`);
  }
  return out;
});

// ---------- 7. Web 资产枚举 ↔ web-asset-scope 表 ----------
check("web_asset / web_scope 枚举 ↔ web-asset-scope 表一致", () => {
  const out = [];
  const schema = join(ROOT, "shared/finding-schema.md");
  const scope = join(ROOT, "vuln-definitions/references/web-asset-scope.md");
  for (const p of [schema, scope]) if (!existsSync(p)) return [`缺少文件：${rel(p)}`];
  const schemaBody = text(schema);
  const scopeBody = text(scope);

  // schema 里的 `field: <默认值>   # a | b | c`（选项走字面量切分，不拼 RegExp）
  const enumOf = (field) => {
    const line = schemaBody.split("\n").find((l) => l.startsWith(`${field}:`));
    if (!line) return null;
    const hash = line.indexOf("#");
    if (hash < 0) return null;
    return line
      .slice(hash + 1)
      .split("|")
      .map((t) => t.replace(/[*`]/g, "").replace(/[\(（].*$/, "").trim())
      .filter((t) => /^[a-z][a-z0-9_]*$/.test(t));
  };

  // web-asset-scope 里某段落表格的首列反引号值
  const rowsOf = (heading) => {
    const idx = scopeBody.indexOf(`## ${heading}`);
    if (idx < 0) return null;
    const rest = scopeBody.slice(idx);
    const next = rest.indexOf("\n## ", 1);
    const block = next < 0 ? rest : rest.slice(0, next);
    return [...block.matchAll(/^\|\s*`([a-z][a-z0-9_]*)`\s*\|/gm)].map((m) => m[1]);
  };

  for (const [field, heading] of [
    ["web_asset", "1. 资产分桶"],
    ["web_scope", "2. 判定结论"],
  ]) {
    const enumVals = enumOf(field);
    const tableVals = rowsOf(heading);
    if (!enumVals?.length) out.push(`${rel(schema)}: 未找到 ${field} 枚举（格式：${field}: <默认>  # a | b`);
    if (!tableVals?.length) out.push(`${rel(scope)}: 未找到「${heading}」表格行`);
    if (!enumVals?.length || !tableVals?.length) continue;
    const a = new Set(enumVals);
    const b = new Set(tableVals);
    const miss = [...b].filter((x) => !a.has(x)).sort();
    const extra = [...a].filter((x) => !b.has(x)).sort();
    if (miss.length) out.push(`${field}: ${rel(schema)} 缺表内值 → ${miss.join(", ")}`);
    if (extra.length) out.push(`${field}: ${rel(scope)} 缺枚举值 → ${extra.join(", ")}`);
  }
  return out;
});

// ---------- 8. 核心指令文件语义门禁 ----------
check("核心指令文件语义门禁（无高危宽边界词与否定反转）", () => {
  const out = [];
  const isTarget = (file) =>
    file.endsWith("SKILL.md") ||
    file.startsWith("shared/") ||
    file.endsWith("/gates.md") ||
    file.endsWith("/web-gates.md") ||
    file.endsWith("/severity-levels.md") ||
    file.endsWith("/adjustment-and-invalid.md") ||
    file.endsWith("/attack-surfaces.md") ||
    file.startsWith("mobile-audit/skills/mobile-app-audit/references/") ||
    file === "vuln-definitions/references/secrets.md" ||
    file === "vuln-definitions/references/classification.md" ||
    file === "vuln-definitions-db/references/bugcrowd-rules.md" ||
    file === "vuln-definitions-db/references/vendor-langfuse.md" ||
    file === "vuln-scoring/references/cvss-v3.1.md";

  const FORBIDDEN = [
    { re: /极可能|高度疑似|滥用可能性/, hint: "替换为已验证有效或同仓同值硬编码条件" },
    { re: /(?:凭据|key|secret)\s*痕迹|\*\*痕迹\*\*/, hint: "替换为含完整凭据字面量与消费调用点的字段" },
    { re: /潜在影响/, hint: "替换为已实测或双端代码闭合的直接影响" },
    { re: /酌情|视情况|视暴露面|视前提/, hint: "替换为显式二元条件表" },
    { re: /符号粗览|混淆初判|SDK\s*(?:盘点|初判)/, hint: "替换为可核验清单动作" },
    { re: /勿漏|不要忽略|不遗漏/, hint: "移除否定反转表述，改为显式检查清单" },
    { re: /发现可疑点|可疑\s*sink/, hint: "替换为命中形态表或 sinks.md 清单的候选点/sink" },
    { re: /安全评估|高价值问题|始终可参考/, hint: "按 semantic-rules.md（T10/T04/T09）收窄" },
  ];

  for (const file of mdRel) {
    if (!isTarget(file)) continue;
    const lines = text(join(ROOT, file)).split("\n");
    let inCode = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      if (trimmed.startsWith("```")) {
        inCode = !inCode;
        continue;
      }
      if (inCode || !trimmed || trimmed.startsWith("#")) continue;
      for (const rule of FORBIDDEN) {
        const m = line.match(rule.re);
        if (m) {
          out.push(`${file}:${i + 1} 命中「${m[0]}」→ ${rule.hint}`);
        }
      }
    }
  }
  return out;
});

console.log(
  failures.length
    ? `\n一致性校验未通过：${failures.length} 项。`
    : `\n一致性校验通过（Markdown ${mdFiles.length} 个文件）。`,
);
process.exit(failures.length ? 1 : 0);
