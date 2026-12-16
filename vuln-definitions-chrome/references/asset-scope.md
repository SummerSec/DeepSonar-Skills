# Chrome 资产范围（浏览器 vs 非浏览器）

本文件是 **vuln-definitions-chrome 的资产范围**：落点必须是 **出货 Chrome / Chromium 浏览器（含其在 ChromeOS / Fuchsia 上的浏览器组件）** 的安全边界，才按本插件四档出正式 finding。

**权威口径**（实时以官网 / 源码为准，对照日 2026-12-16，不检入名单快照）：

- 定级：[Severity Guidelines](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/severity-guidelines.md)
- 威胁模型 / 非安全 / AI 边界：[Security FAQ](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/faq.md)
- Agent 审计与非漏洞契约：[Security for Agents](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/security-for-agents.md)
- 沙箱表：[process-sandboxes-by-platform.md](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/process-sandboxes-by-platform.md)
- **VRP 规则与奖金表**（资格，不定级）：[Chrome VRP Rules](https://bughunters.google.com/about/rules/chrome-friends/chrome-vulnerability-reward-program-rules)（短链 https://g.co/chrome/vrp）
- 投递入口（已授权）：[Google Bughunters → Chrome VRP](https://bughunters.google.com/report/vrp)（直接打 Chromium tracker **已弃用**）
- VRP 习惯：[vrp-faq.md](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/security/vrp-faq.md)
- 本插件摘要：[`vrp-rules.md`](vrp-rules.md) 与 [`repro-contract.md`](repro-contract.md)

本插件 **不替代** ChromeOS 系统定级文档，也不覆盖「任意网站自己的 XSS」。  
**赏金 ≠ 定级**：`severity` 只走 Severity Guidelines；`vrp_eligible` 只回答「能不能按 Chrome VRP 投」。

---

## 1. 怎么判「在范围内」

1. 先读 **组件 `SECURITY.md`**（目标目录及祖先目录，优先级高于全局规则）
2. 再定 **产品**：用户安装的 Chrome / Chromium 浏览器（Windows / macOS / Linux / Android / iOS Chrome 自身代码 / **ChromeOS 与 Fuchsia 上的 Chrome 浏览器组件**）
3. 再定 **通道**：Stable / Beta / Dev 优先；Canary / 落地未满 7 天的 HEAD 默认对内；须同时在 HEAD 可复现
4. 再定 **配置**：默认或已推给部分用户；6 个关沙箱旗标、4 个 SwiftShader 旗标、`*unsafe*`、`--single-process` 出局
5. 再定 **进程**：该 OS 上是否沙箱（`process-sandbox.md`）

模块名与产品不一致时：用「用户会不会在出货浏览器里走到」判断，不得凭目录名猜测。

---

## 2. 分桶

| 桶 | 如何认 | 处理 |
|----|--------|------|
| **出货浏览器（默认）** | Chrome / Chromium（含 ChromeOS / Fuchsia 浏览器组件如 Blink、WebCodecs、VAAPI、GPU），Stable 默认配置 | 按本插件类型 + 四档 + Gate |
| **出货但未默认** | 已推给部分用户的旗标 / 源试用 / 未默认功能（非 V8 `--experimental`） | 仍定级；标 `security_impact: none` 或 head/beta；若 PoC 补丁模拟从未下发配置，VRP 面板会按缓解降奖 |
| **Dev 通道** | 官方仍感兴趣 | 可评；修复预期低于 Stable |
| **Canary / 过新 HEAD** | 落地未满约 7 天、trunk-churn | 默认不按可投递（`vrp_eligible: false`）；对内 |
| **Chromium 自研维护五仓** | ANGLE（`//third_party/angle/`）、BoringSSL（`//third_party/boringssl/`）、Dawn（`//third_party/dawn/`）、V8（`//v8/`）、WebRTC（`//third_party/webrtc/`） | 即使暂缺 Chrome 端到端可达证据，仍算有效报告（对 Chromium 标 `security_impact: none`）；须遵循各仓 `SECURITY.md` |
| **外部三方库（出货路径可达）** | libxml / sqlite / PDFium / Skia / 编解码等，Chrome 默认走到 | 按 Chrome 后果定级；外部维护项目**必须平行上报上游**，否则可能丧失全额 VRP 奖励 |
| **外部三方库（Chrome 走不到）** | 仅测试、仅实验、被 ifdef 掉 | INV / 非本资产 |
| **用户态 GPU / 媒体驱动** | Mesa / Mali / PowerVR / Intel iHD 等，从出货 Chrome（WebGL / WebCodecs / VAAPI）可触发 | 须证明 Chrome 走得到（如 ANGLE workaround 绕过或参数校验不一致）；外部驱动须平行上报上游厂商 |
| **WebNN** | `webnn::IsWebNNUnsafe()` 返回 `false` 且启用编译 utility 进程与沙箱 LiteRT 运行时 | **在 VRP 范围内**（Windows 编译进程走 M11）；不满足上述安全配置时 `vrp_eligible: false` |
| **ChromeOS 系统** | 登录、verified boot、`chronos`→root、非浏览器系统服务 | **ChromeOS VRP**（另一计划），不是本插件主模型；注意与「ChromeOS 上的 Chrome 浏览器组件」区分 |
| **iOS Chrome** | 纯 WebKit 引擎漏洞 vs Chrome iOS 壳自身实现 | 纯 WebKit 漏洞须上报 Apple（未报 Apple 无 Chrome VRP 资格），非本插件主模型；Chrome iOS 壳自身实现另论 |
| **Chrome for Testing / headless-shell** | 不自动更新，只应用可信内容 | 打不可信网 → 范围外（INV12） |
| **测试二进制** | `unit_tests`、`browser_tests` | INV12 |
| **嵌入方私有编译** | 不同工具链 / 标准库 / 额外组件 | 以 **出货 Chrome 配置** 是否表现为安全缺陷为准；仅嵌入方能打到 → 非本档 |
| **VRP 明文排除配置** | V8 `--experimental` 专属、SwiftShader、6 个关沙箱旗标、`--single-process`、带警告的 unsafe 旗标、S3 低危 | `vrp_eligible: false`；禁用旗标走 INV25，S3 仍可对内定级 |
| **Chrome 内 AI / Gemini** | ① 提示词面：间接触发未确认动作 / 敏感数据外带 / AI UI XSS（A1–A3）；② 原生 C++ 面：`chrome/browser/ai/` 等（A4） | 越狱 / 幻觉 / 对齐 → INV19；原生内存破坏按进程定级（A4） |
| **Extensions VRP** | 扩展商店 / 扩展 API 专项 | **另一计划**，不是本插件主模型 |

---

## 3. 与类型表的关系

| 核查项 | 看哪里 |
|--------|--------|
| 目标目录是否有组件例外 | 目标目录及祖先目录 `SECURITY.md` |
| 这个目录挖什么形态 | `attack-surfaces.md` → `chrome-vuln-types.md` |
| 这个进程算不算未沙箱 | `process-sandbox.md` |
| 算不算安全漏洞 | `adjustment-and-invalid.md` |
| 定级 | `severity-levels.md` |
| 能不能按 Chrome VRP 投 | `vrp-rules.md`（`vrp_eligible`） |
| 对外投递如何打包与预检 | `repro-contract.md` |

范围只解决 **「算不算 Chrome 浏览器安全资产」**，不解决档位，也不决定奖金。

---

## 4. 审计时怎么用

```
先读组件 SECURITY.md
  → 产品是不是出货 Chrome / Chromium 浏览器（含 ChromeOS / Fuchsia 浏览器组件）或自研五仓
     ├ 否（ChromeOS 系统 / 纯 iOS WebKit / CfT / 测试件 / 扩展商店专项）→ 停或换计划
     ├ 禁用旗标 / SwiftShader / is_debug=true / ASAN+DCHECK 混编 → INV25，停
     ├ 仅过新 HEAD（落地未满约 7 天）/ 仅 Canary / V8 --experimental / WebNN Unsafe → 对内或 Impact_None；vrp_eligible: false
     ├ 外部三方库但出货走不到 → 停
     ├ AI 越狱 / 幻觉 / 仅系统提示词 → INV19，停
     └ 是 → 认进程沙箱 → Gate T/S/P/D/C/R → 四档对内定级 → 对照 vrp-rules.md + repro-contract.md 填 vrp_eligible 与打包
```

Finding 字段模板：

```yaml
chrome_process: renderer
chrome_sandbox: sandboxed
security_impact: stable | beta | dev | head | none
miracleptr: protected | needs_manual_analysis | not_protected | n/a
vrp_eligible: true | false
subject_revision: "chromium@<sha-or-version>"
live_checked: "stable <version> <日期> | not_checked"
```
