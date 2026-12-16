# 挖掘门禁 Gate T、S、P、D、C、R 与报告要求

命中形态表或沙箱边界表的候选点后 **按顺序回答**；任一「否」→ 不进入深度 PoC，最多记对内缺陷。  
形态见 `chrome-vuln-types.md`；沙箱见 `process-sandbox.md`；范围见 `asset-scope.md`；VRP 资格见 `vrp-rules.md`；对外投递打包契约见 `repro-contract.md`。

> **Gate 字母仅在本域内有效**（Chrome 用 `T`、`S`、`P`、`D`、`C`、`R`）。不得套用其它域的字母含义（OH 的 `A`–`D` / `V`，DB 与 Mobile 的 `E`）。

## 前置 0 · 组件与仓内安全文档优先

- [ ] **P0** 已检查被测源码树中**目标目录及其祖先目录的 `SECURITY.md`**（如 `//content/SECURITY.md`、`//v8/SECURITY.md`、`//services/network/public/cpp/orb/SECURITY.md`），以及 `docs/security/security-for-agents.md` 与 `compromised-renderers.md`（若被测仓存在）。组件 `SECURITY.md` 优先级高于全局文档。

## Gate T · 攻击者是谁？（威胁模型）

- [ ] **T1** 攻击者是：**网页内容**（打开页面或默认打开远程文件），或 **合法已沦陷 renderer**（仅攻击者能加载自有内容的 web renderer 或 `chrome-untrusted://`，以 MojoJS 模拟）。**已排除**把 spare renderer、error page、`chrome://` WebUI、DevTools、特殊源（Chrome Web Store）、component extension 或第三方默认搜索引擎进程当作已沦陷前提？
- [ ] **T2** 不依赖：同一 OS 用户已控、投放 DLL、改 PATH、物理接触、已中毒机器、预先在本地落盘文件、或开着远程调试端口？
- [ ] **T3** 交互不是「普通用户不会做、网页也劝不动」的那种？
- [ ] **T4** 不依赖再叠一个**未证明**的第二洞，才让当前洞有安全含义？（已沦陷 web renderer 本身算合法前提）
- [ ] **T5** 若声称「已沦陷 renderer 突破某项约束」：该约束明确列于 `compromised-renderers.md`，且**不是**进程内隐私或生命周期特性（Fenced Frames、Privacy Sandbox 存储分区、3PCB、`:visited` 顶级站点分区、Client Hints、BFCache、Prerender、Safe Browsing，见 INV23）？

## Gate S · 是不是本插件的浏览器资产？

对照 `asset-scope.md`。

- [ ] **S1** 目标是出货 **Chrome / Chromium 浏览器**（含 **ChromeOS / Fuchsia 上的 Chrome 浏览器组件**如 Blink、GPU、WebCodecs、VAAPI），不是 ChromeOS 系统镜像（登录 / verified boot / `chronos`→root）、不是纯 iOS WebKit 当主模型？
- [ ] **S2** 不是 `unit_tests` / `browser_tests` / 其它测试二进制，也没有直接调用内部 C++ 方法或加测试 observer？
- [ ] **S3** 不是只在 Chrome for Testing / `chrome-headless-shell` 上打不可信内容？
- [ ] **S4** 依赖仓归属清晰：① 属 **Chromium 自研五仓**（ANGLE、BoringSSL、Dawn、V8、WebRTC）且符合对应 `SECURITY.md`（暂缺 Chrome 可达证据可标 `security_impact: none`）；或 ② 属**外部三方库 / 用户态 GPU·媒体驱动**，且已证明**出货 Chrome 路径可达**（并记录平行上报上游计划）？
- [ ] **S5** 未触碰明文排除或禁用配置：① 不依赖 6 个关沙箱旗标、4 个 SwiftShader 旗标、`--single-process`、含 `unsafe` 旗标或 `LD_PRELOAD`（INV25）；② 若在 WebNN，满足 `webnn::IsWebNNUnsafe() == false` 且启用沙箱编译进程与 LiteRT；③ 若在 V8 `--experimental` 专属配置，则标 `security_impact: none` 与 `vrp_eligible: false`？
- [ ] **S6** 不是 ChromeOS 系统 VRP、不是 Extensions VRP 专项、不是未报 Apple 的纯 iOS WebKit 洞？
- [ ] **S7** 若落在 Chrome 内 AI / Gemini：① 提示词面仅报未确认 Rogue Action / 敏感数据外带 / AI UI XSS（越狱、幻觉、对齐、仅系统提示词走 INV19）；② 原生 C++ 内存安全面（`chrome/browser/ai/`、`components/optimization_guide/`）按所在进程走内存安全门禁（A4）？

## Gate P · 进程与沙箱认清了吗？

- [ ] **P1** 写清落点进程：`browser` / `renderer` / `gpu` / `network` / `utility` / `kernel` / `other`
- [ ] **P2** 按 **最弱沙箱的出货平台** 填写 `chrome_sandbox`（见 `process-sandbox.md`；含 Android 与 Linux X11 上 GPU 未沙箱、Windows `kWebNNModelCompilation` 走 M11）
- [ ] **P3** 没有把「已沙箱 GPU RCE」写成 Critical，也没有把「网页直达 Android 未沙箱 GPU」写成 High；未踩平台已知非边界（Linux X11 GPU→browser、macOS `DIR_USER_DATA` / `DARWIN_USER_TEMP_DIR`，见 INV24）
- [ ] **P4** 没有把 Site Isolation / `<iframe sandbox>` / CSP sandbox / V8 Heap Sandbox（M10）写成 OS 沙箱逃逸

## Gate D · 默认、出货、可达？

- [ ] **D1** 出货通道（Stable / Beta / Dev）或至少已推给部分用户的配置可走到？仅 HEAD 落地未满 7 天 → 对内（`vrp_eligible: false`）
- [ ] **D2** 未使用 6 个关沙箱旗标、4 个 SwiftShader 旗标、`--single-process`、带警告的 unsafe 旗标或仅测试构建
- [ ] **D3** `Security-Impact_None` 已标明，但仍按四档定了级（未默开启 ≠ 非漏洞；若用补丁模拟从未下发配置，注明 VRP 面板会按缓解降奖）
- [ ] **D4** 在当前 **HEAD** 及现网受测通道仍未修复？只在已修旧版本上成立 → 对内

## Gate C · 有没有「安全实害」？

**真漏洞四问硬门禁**（四问缺一则 `reportable: false`）：① 受害者资源标识是什么？② 是否完成端到端数据流演示？③ privilege delta 是否大于攻击者已有能力？④ 是否取得运行时判决（非纯静态或算术推演）？

至少命中一条，且能演示（Chrome FAQ：纯崩溃、`CHECK`、`SBXCHECK`、`libc++` 越界不是安全实害）：

| 实害类型 | 合格例子 | 不合格例子 |
|----------|----------|------------|
| 平台权限 | 网页或以用户权限读写任意本地资源 | 标签页崩溃、`CHECK`、`SBXCHECK`、`libc++` / `base::span` 越界 |
| 沙箱内代码 | renderer / V8 / 已沙箱 GPU / 跨站共享沙箱服务 ACE（ASAN 可利用损坏） | MiraclePtr `PROTECTED`；空指针 ≤32KB 固定偏移；V8 堆沙箱只读绕过 |
| 源 / 隔离 | UXSS、通用或缓解型 Strict CSP 绕过、跨站同进程、跨 `StoragePartition` 数据、DBSC 跨源凭据混淆 | 站点自己的 XSS；已沦陷 renderer 绕进程内隐私特性（INV23） |
| 跨进程原语 | 已沦陷 web renderer 受控 ≥16B 读；可利用 browser 损坏 | 「可能泄露布局」且无受控读；仅破坏 `ipcz` 共享内存 |
| 安全决策 UX / 权限 | 理性用户把可交互地址栏源、权限或安装认错；PWA 静默写权越权（M17） | 骗复制、骗下载、骗导航、**打印页眉/页脚截断（INV11）** |
| 提权 | 标准安装无前提系统提权 | 已用管理员跑 Chrome |
| AI / Gemini | 间接触发未确认有害动作、敏感数据外带、AI 表面 XSS、或端侧 AI 原生 C++ 内存破坏 | 越狱、幻觉、自己会话越狱、仅系统提示词（INV19） |

- [ ] **C1** 危害大于攻击者已有能力（网页本来就能做的事不算）
- [ ] **C2** 不依赖不合理社工；允许一次正常导航或一次打开文件
- [ ] **C3** 能用一句话说清：**攻击者通过什么步骤，在什么出货配置下，越过哪条边界，造成什么外部可观测安全后果**
- [ ] **C4** 静态候选已过双端与算术核验：① 不凭 TODO 注释、策略偏宽或纯缺纵深缓解起单（INV25）；② 上游调用者非硬编码常量/死桩，且下游防线（如底层 `MapAt`、opaque 一票否决）未封死数据流；③ 算术溢出/下溢/窄化已证输入可达触发下限且截断方向偏向危险端（排除 `n mod 2³² ≤ n` 类安全方向截断）

## Gate R · 能否按官方习惯复现与投递？

- [ ] **R1** **构建与内存安全证据合法**：遵循官方三套互斥构建（Release / DCHECK `v8_dcheck_always_on=true` / ASAN，**均设 `dcheck_always_on=false` 且 `is_debug=false`**，禁止 ASAN+DCHECK 混编）。内存安全须附完整符号化 ASAN / MTE（含全部 additional information 与 MiraclePtr Status）：`PROTECTED` → 停（INV1）；`NEEDS MANUAL ANALYSIS` → 标记待人工复核继续；`NOT PROTECTED` → 正常定级。
- [ ] **R2** **PoC 与服务器契约**：PoC 扁平独立附上（`poc.html` / `index.html` / `poc.js`），禁止 zip/tar 与外链站点；需动态服务时附无参 Python `server.py`（监听 `8000`、提供 `/poc.html` 或 `/index.html`、`/gen/` 直读软链且不修改 bindings、不拉起 Chrome）；UI 漏洞必附 `poc.mp4`。
- [ ] **R3** **目标二进制与旗标合规**：用 `chrome` / `d8` / `pdfium_test` / `inspector-test`（V8 Inspector 禁 `d8 --enable-inspector`）；`d8` PoC 必带 `--run-as-security-poc`（堆沙箱写绕过必带 `--run-as-sandbox-security-poc`）；**禁止 6 个关沙箱旗标、4 个 SwiftShader 旗标与 `LD_PRELOAD`**；禁止在 PoC 打印伪造日志。
- [ ] **R4** **已沦陷 renderer 与竞态补丁规则**：优先 MojoJS；必须用 `patch.diff` 时仅改 renderer 代码并加 `--type="renderer"` 守卫，解释为何 MojoJS 不够；特权进程唯一合法改动是加 `Sleep()` / `PostDelayedTask` 拉宽已有竞态窗口。
- [ ] **R5** **版本与状态元数据**：finding 写清 `subject_revision`、`live_checked` 与 `miracleptr`（四值之一）；确认在 HEAD 未修，尽量附 bisect。
- [ ] **R6** **受控读写与 Exploit 证明门槛**：声称 VRP 受控读写时，**首报**即附 `vrp-flag.json` + `poc-asan.html` + `poc.html`（只打已发布 Stable/Beta/Dev，不认其它寄存器/内存控制证明）；声称 RCE / exploit 奖励须在**已发布 Chrome 配置**上演示（不认 `d8` 或关闭 `v8_enable_sandbox`）。
- [ ] **R7** **首报一次性完整与单聚焦**：只写已证明的安全漏洞（禁止把 UAF 与安全 `CHECK` 写在同一份）；首报即给齐可行动证据（非 exploit 材料事后补交不重评，防被后交单反超）；空首评 / 占坑单直接否决。
- [ ] **R8** **反假阳性对照**：① 附阴性/防护对照组（单变量关闭触发条件后 0 复现，排除构建旗标或补丁引入的假阳性与恒真断言）；② 每条危害断言指回符号化 ASAN、MojoJS、NetLog 或运行时观测行。
- [ ] **R9** **去重与上游预检**：① 已填 `dedup_key`（入口 + 主洞位置 + 基线）且无同根因重复建单；② 已检索 Chromium Issue Tracker 与最新 main 提交，未命中已知重复或已修复项。
- [ ] **R10** **对外投递 Chrome VRP 打包预检**（仅对外投递阶段执行，细则见 `repro-contract.md`）：① 附完整 `repro.json`（v1）；② 正文 **≤ 8,000 字符**且**已剥离 CVSS 估算**；③ 确认 `severity` 为 `critical` / `high` / `medium`（S3 不投 Chrome VRP）；④ 若工作区含官方 `agents/skills/vuln-report-check/check.py`，运行预检并清零 `Must fix`（不得将 checker 输出粘贴进报告正文）。

## 决策

```
前置 0 命中组件 SECURITY.md 非漏洞 → 停
Gate T 不过     → 非威胁模型，停
Gate S 不过     → 非本插件资产 / 测试件 / 禁用配置，停
Gate P 不过     → 进程/沙箱没认清，不定档
Gate D 不过     → 仅 HEAD 过新（未满 7 天）/ 仅旧版 → 对内或 Impact_None
Gate C / R1–R9 不过 → 无安全实害或不可复现，停
R1–R9 全过      → 四档对内定级（可写正式 finding）
对外投 Chrome VRP → 对照 vrp-rules.md 判 vrp_eligible，过 Gate R10 + repro-contract.md 打包
```

---

## 报告要求（对齐 Chrome VRP，供已授权投递）

投递走 [Bughunters](https://bughunters.google.com/report/vrp) 选 **Chrome VRP**。资格见 `vrp-rules.md`，打包契约见 `repro-contract.md`。

1. **人工核验 + 首报可行动**：空描述 / 纯静态猜想会被关且失首报资格；空首评可导致封号
2. **版本、通道与 OS**：Chrome / Chromium 版本、通道、OS / 架构、确认 HEAD 可复现；提供 bisect
3. **必附 `repro.json` + 扁平 PoC 附件**：`poc.html` / `index.html` / `poc.js` / `server.py` 独立上传；禁止 zip；禁止外链站点或外链视频当唯一 PoC
4. **正文精简 ≤ 8,000 字符且不含 CVSS**：长栈与日志放附件；不夸大影响；运行 `vuln-report-check` 但不粘贴其输出
5. **内存安全构建合规**：符号化 ASAN / MTE（`dcheck_always_on=false`、`is_debug=false`）+ 全部 additional information + MiraclePtr Status
6. **已沦陷 renderer 与受控读写**：优先 MojoJS；受控读写首报附 `vrp-flag.json`（`--vrp-flags`）
7. **外部上游平行上报**：外部三方库与用户态 GPU / 媒体驱动漏洞须平行上报上游厂商
8. **AI 辅助报告纪律**：遵守 `security-for-agents.md`，人工核验威胁模型、可达与复现证据；批量低质提交按刷屏封号

**禁止**：未授权目标、对真实用户数据破坏性验证、上报前公开利用细节。

---

## 实害话术模板

```text
【攻击者】网页内容 / 合法已沦陷 web renderer（MojoJS）…
【前提】出货 Stable/Beta/Dev（HEAD 未修）；默认沙箱；args.gn 与最小旗标 …
【进程】browser | renderer | gpu | network | utility …；该 OS 上 sandboxed/unsandboxed
【步骤】1 … 2 … 3 …（附阴性对照结果）
【可观测危害】
  - 平台：以用户权限读/写 …
  - 源/隔离：在 origin B 执行 / 读到跨站或跨 StoragePartition …
  - 原语：--vrp-flags 受控读 ≥16B / ASAN 可利用损坏 …
【边界】不能 …（主动写清，避免按过高档驳回）
【对照条款】severity-levels.md#H4（已沦陷 renderer → browser 内存破坏）…
【MiraclePtr】NOT PROTECTED | NEEDS MANUAL ANALYSIS | n/a
```

### 合格 vs 不合格表述

| 不合格 | 合格 |
|--------|------|
| “renderer 崩了所以是 RCE” | “ASAN use-after-free NOT PROTECTED（`dcheck_always_on=false`），网页可达，按 H1” |
| “GPU 洞一律 Critical” | “Android / Linux X11 上 GPU 未沙箱且网页直达 → C2；Windows / ChromeOS 已沙箱 → H3” |
| “iframe sandbox / V8 堆沙箱逃逸 = 出 OS 沙箱” | “iframe sandbox 走 H9 / H10；V8 堆沙箱写绕过走 M10（`--run-as-sandbox-security-poc`），只读走 INV21” |
| “可能读到 browser 内存” | “已沦陷 renderer 经 `--vrp-flags` 受控读 ≥16 字节（H5）或仅未初始化 IPC（L7）” |
| “MiraclePtr PROTECTED 也报高危” | **不投递**；功能缺陷（INV1）；仅 `NEEDS MANUAL ANALYSIS` 与 `NOT PROTECTED` 继续 |
| “把 CVSS 9.8 和 20KB 日志直接贴进 Chrome VRP 正文” | 剥离 CVSS，日志转独立附件，正文 ≤ 8,000 字符并附 `repro.json`（`repro-contract.md`） |
