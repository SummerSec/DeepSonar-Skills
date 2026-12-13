# 级别调整（ADJ）与排除条款（INV）

命中 ADJ → 降档或改非安全；命中 INV → **直接不报**（`reportable: false`）。条款来自 HackerOne 移动端赏金项目公开惯例 + OWASP 移动安全，移动端领域通用条款保留抽象形态。目标项目页有明文的排除项时，以项目页为准并写进 `rationale`。

---

## 1. 级别调整（ADJ，命中即下调）

| # | 条款 | 对本模块含义 |
| --- | ------ | -------------- |
| ADJ1 | 需已越狱 / root 设备 | 降档（本地读取类通常不报；需已 root 才能读的本地存储不构成漏洞） |
| ADJ2 | 仅非最新支持版本可复现 | 降档或按 INV17（环境依赖）/ INV22（非官方渠道）排除；须在目标项目支持的最新版本确认 |
| ADJ3 | 需受害者高度配合的交互链 | 降一档（如多步深链接诱导、需登录态） |
| ADJ4 | 仅理论影响未演示 | 降到 L / 不报（理论问题被排除）。**入口面本身**（exported / 自定义 scheme / 不校验调用方）走 INV26，不要写成 L |
| ADJ5 | 仅本地 OS 管理员 / 已控设备可达 | 不在威胁模型，不报 |
| ADJ6 | 泄露仅为低敏元数据 | 降到 M1 / L |
| ADJ7 | 仅影响自己账号 / 自伤 | 不报 |
| ADJ8 | 利用链上的单环 | 定档看整链，不要每环都标 C 档 |
| ADJ9 | 野外利用 / 已公开 | 只提优先级，不改档 |
| ADJ10 | 影响仅限排除目标（官方测试域、非发货构建等） | 不报 |
| ADJ11 | WebView 历史缺陷（`addJavascriptInterface` 旧版族） | 平台已全局修复 / 默认配置不可达 → 降档或排除；须证明目标当前版本仍暴露 |
| ADJ12 | 目标项目奖金规则缺项（如内存破坏缺补丁方案、占坑 shell 报告、违规披露） | **不改 `severity`**，只把 `bounty_eligible` 置 `false`（见 `google-android-devices-rules.md` §5/§9） |

---

## 2. 排除条款（INV，命中即停）

### 通用排除（移动端赏金惯例）

| # | 条款 |
| --- | --- |
| INV1 | **本地 DoS 不报**（不要写成 M/L）：同设备恶意 App 拉导出组件 / `startForegroundService` 超时杀进程、本地纯崩溃、本地资源耗尽、crash-only 内存破坏。**不含远程。** 破坏性远程 DoS（需恢复出厂、永久删除用户 / Profile、无交互卸载 App、干扰紧急呼叫）按 `severity-levels.md#H8` 报，不落本条 |
| INV2 | 缺限速且无具体安全实害 |
| INV3 | 缺安全头（CSP / X-Frame-Options / cookie flag 等）且无利用展示 |
| INV4 | 版本披露 / 软件指纹（`App-Version` 头、版本号泄露） |
| INV5 | EXIF 地理位置 |
| INV6 | 邮件安全记录缺失（SPF / DKIM / DMARC） |
| INV7 | self-XSS / POST 反射 XSS（无跨用户实害） |
| INV8 | 社工 / 物理攻击 / 需物理设备访问 |
| INV9 | 支付处理（三方处理方职责） |
| INV10 | 第三方系统（目标员工在用的非目标资产） |
| INV11 | 依赖清单（过时依赖列表）；除非有 PoC 证明在目标 App 实现下严重且可利用 |
| INV12 | 静态分析器原始输出，无人工验证 / PoC |
| INV13 | 理论安全问题 |
| INV14 | 已发表 / 他人已报（重复） |

### 移动端领域排除（官方焦点外的杂音）

| # | 条款 |
| --- | ------ |
| INV15 | 已越狱 / root 后才能观察到的本地读取、内存分析、文件系统访问 |
| INV16 | 非 release / debug 构建、带 `android:debuggable` 的测试包、模拟器专用行为 |
| INV17 | 环境依赖问题（特定设备型号、特定系统版本行为、特定厂商 ROM） |
| INV18 | 第三方 SDK 在出货路径不可达 / 目标项目不覆盖 SDK 缺陷 |
| INV19 | 系统层缺陷（走 `vuln-definitions-oh`）被投到应用层 |
| INV20 | 对真实用户数据 / 账户的破坏性验证 |
| INV21 | 需要用户先安装恶意 App（若恶意 App 前提本身超范围） |
| INV22 | 非官方渠道（侧载 / 越狱商店）版本才可复现 |
| INV26 | **入口面本身不定漏洞**（无例外，不要写成 M/L）：exported launcher / MainActivity、自定义 scheme（无 host / 无 autoVerify）、不校验调用方是 Android / iOS 深链的**固有入口面**，不是漏洞。自定义 scheme 无系统级所有权校验；隐式 `VIEW`/`BROWSABLE` 上 `getCallingPackage()` 常为 null。须证明未授权方能让 App **做出敏感行为或泄露敏感数据**：① 深链直接执行登录 / 改密 / 支付 / 绑定 / 授权 / 改设置，且无二次确认与登录态检查；② URI / extra 被当可信输入（query `url` 进 WebView、path 读写文件、extra Intent 再 `startActivity`、token/code/session 当凭据）；③ OAuth / Magic Link 回调走自定义 scheme 且可截获一次性码（无 PKCE / 一次性校验不足）；④ 打开的页面带登录态加载攻击者 URL。仅唤起 App、打开公开 / 默认首页、冷启动进官方登录或自家 SSO Custom Tab、敏感操作仍要登录+用户确认、参数有白名单 → `reportable: false`。scheme 抢占须单独证明截获一次性凭据，不得用「本 App 吃掉了 Intent」代替 |

### 目标项目范围排除（Google 与 Google 设备项目口径）

> 仅当目标项目为 Google Bug Hunters 的 Android 与 Google 设备项目时适用；条款口径见 `google-android-devices-rules.md`。命中即 `reportable: false`。

| # | 条款 |
| --- | --- |
| INV23 | 上游 Linux 内核 / 通用 Linux 组件缺陷，未给出在 Android 或 Pixel 维护模块上直接可利用的功能性 PoC |
| INV24 | Google 后端 / 服务端（基础设施、后端 API、与设备交互的服务端服务）——走 Google and Alphabet VRP |
| INV25 | 设备将在 90 天内到达保证安全更新窗口结束（资格判定同此，`bounty_eligible: false`） |

> 编号说明：INV1–INV14 通用排除、INV15–INV22 移动端领域排除、INV23–INV25 为目标项目（Google 与 Google 设备）专属，**INV26 回到通用条款（入口面本身不定漏洞），编号不连续是历史保留**——引用时以条款文字为准，不要按序号推断含义。写 finding 否决理由时引用条款文字，不引用序号。

---

## 3. 常见误判纠正

| 误判 | 纠正 |
| ------ | ------ |
| 「WebView 可加载任意 URL = critical」 | 无会话 / 无 UXSS 实害时按 H3 / M；只有能打会话、读本地文件或 JS bridge 反射才抬档 |
| 「深链接路径遍历 = critical」 | 写 `.so` / 覆盖代码文件才 C1；仅写非执行文件 → H2（普通文件读写）；需多前提才可达 → H1 |
| 「URL Scheme 劫持 = critical」 | 需用户点击（远程诱导）时按「远程」列；能偷授权码换完整账户才 C2 |
| 「证书验证缺失 = critical」 | MITM 前提，窃取可接管级会话才 H5；无实际可窃取数据 → M2 或排除 |
| 「不安全数据存储 = high」 | 本地未提权访问，默认 M3；只有含可接管级凭据（API key / token 直接接管）才 H4 |
| 「StrandHogg / Task Hijacking = high」 | 历史型漏洞，多数大厂已修；须确认目标最新版本仍受影响（K7），否则排除 |
| 「addJavascriptInterface RCE = critical」 | 平台已修复旧版；须证明目标当前版本 + 当前 WebView 配置仍可达（K3），否则 ADJ11 |
| 「导出 Activity / 自定义 scheme / 不校验调用方 = 漏洞」 | **不是。** 这是平台固有入口面 → INV26 不报（不要写成 M/L）。未授权敏感 sink（越权进认证后界面 / 特权操作 / 任意 URL / 凭据当输入 / 带登录态加载攻击者 URL）才按 AE1 / AD / H3 / H6 / C2 定档 |
| 「深链打开后出现官方登录 Custom Tab = 钓鱼 / 已利用」 | 冷启动未登录默认进自家 SSO ≠ 攻击者 `redirect` / `token` / 未知 path 被当可信输入（INV26） |
| 「scheme 无 host / 无调用方校验 = medium」 | 入口条件，不是实害；自定义 scheme 上调用方校验经常做不到。真正该做的是不信任深链数据、不让它单独完成特权操作 |
| 「总线收到伪造 URI（如 RN `emitNewIntentReceived`）= 已利用」 | 投递到总线 ≠ 敏感 sink；须证明 JS / native 按攻击者 path/query 改变状态、加载攻击者 URL 或对外发请求 |
| 「本地杀进程 / 本地崩溃还能报」 | **不能。** INV1 只管本地可用性（杀进程 / 纯崩溃 / 资源耗尽）；同一入口若另有机密性 / 完整性实害，按那条定档，**不得**用本地崩溃撑档 |
| 「远程 DoS 一律不报」 | **不是。** 破坏性远程 DoS 按 H8 / AP4 报；仅远程纯崩溃、未达恢复出厂 / 永久删除 / 无交互卸载 / 干扰紧急呼叫门槛 → 不够 H8，按项目页或 ADJ4，不要写成 INV1 |
| 「Tapjacking / 覆盖界面 = low」 | 能覆盖敏感界面并捕获凭据或安全确认 → H10；无可演示捕获才 M8 |
| 「能截屏 / `FLAG_SECURE` 失效 = 无危害」 | 敏感界面可截屏且内容可外流 → H10；仅演示截屏无外流 → M8 |
| 「拿不到系统权限就不算提权」 | WIU / 一次性权限跨进程死亡或重启保留、Special App Access 未授权取得均算：取得敏感数据 → H9，有限面 → M9 |
| 「系统层缺陷没处报」 | INV19 只管 **档位来源**；Google 设备项目里系统层目标在范围内，定级走 `vuln-definitions-oh`（`google-android-devices-rules.md` §10） |
| 「用了 ECB / 固定 IV / 弱随机 = high」 | 算法弱本身不定档（单纯“弱”属理论，INV13）：须证明密文或密钥**可恢复且能接管**才 H4（AS5 / ID5），否则 M3 或排除 |
| 「申请了无障碍 / 通知监听权限 = 漏洞」 | 声明本身不是实害：须证明**未授权取得或滥用**后能读屏窃取凭据 / 自动化特权操作（AP6 → H9 / H4），否则 M9 或排除（INV13） |
| 「导出 Receiver 监听受保护广播（如 `APPWIDGET_UPDATE`）= 漏洞」 | **不是。** Android Framework 禁止第三方发送受保护广播并抛 `SecurityException`，须核实广播动作是否受系统保护，不可发送 → 排除（INV13） |
| 「`FileProvider` 声明 `exported` 或 `<paths>` 宽泛 = 任意文件读」 | **不是。** `FileProvider` 受 URI 临时授权机制约束，单独声明无法跨应用直读；须证明存在 Intent 重定向或授权泄露链才定档，否则排除（INV26 / INV13） |
| 「DEX 字符串见类名 / 键名 / HTTP URL / 无 `FLAG_IMMUTABLE` 字样 = 漏洞」 | **不是。** 仅凭字符串池或编译产物存在不构成可控调用链（如已编入未启用的 `HttpLoggingInterceptor`、仅键名无密钥值、未知存储状态）→ 排除（INV12 / INV13） |
| 「API 26 已移除接口（`setSavePassword` / `setSaveFormData`）或 `PreviewActivity` 导出 = 漏洞」 | **不是。** 已移除平台接口在受支持版本无运行期效果；无敏感业务逻辑的框架工具组件导出不构成安全实害 → 排除（INV13 / INV26） |
| 「非密码学 MD5 / 公开客户端 SDK 标识（如 Firebase API Key） / 纯隐私合规埋点 = 安全漏洞」 | **不是。** 缓存或文件校验 MD5、设计公开的客户端标识（无服务端越权调用证明）与纯合规采集不构成安全实害 → 排除（INV13） |
