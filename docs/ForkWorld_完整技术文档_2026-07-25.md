# ForkWorld · 世界互访 — 完整技术文档

> AdventureX 2026 · Rev B · 2026-07-25
> 按 MyTamagotchi monorepo 最新代码撰写（基线 commit 107026d）
> 三个前端（手机 PWA / 大屏 Phaser / T5AI 固件）+ 一个 FastAPI 共享后端

**本文档共 18 章，无占位章节。** 完整版式与 6 张矢量架构图见同目录 HTML 版。

## 目录

0. [产品概览](#0-产品概览)
1. [系统总架构](#1-系统总架构)
2. [仓库结构与演进](#2-仓库结构与演进)
3. [契约与数据模型](#3-契约与数据模型)
4. [后端 · 核心服务](#4-后端--核心服务)
5. [后端 · 世界引擎与 LLM](#5-后端--世界引擎与-LLM)
6. [手机端 · 应用骨架](#6-手机端--应用骨架)
7. [前端技术架构](#7-前端技术架构)
8. [练了么 · 健身教练 Skill](#8-练了么--健身教练-Skill)
9. [生成流水线与 Capture](#9-生成流水线与-Capture)
10. [硬件端与 QR 配对](#10-硬件端与-QR-配对)
11. [大屏端 · 双版本演出](#11-大屏端--双版本演出)
12. [Injective 链上合约](#12-Injective-链上合约)
13. [监督训练服务](#13-监督训练服务)
14. [前端与视觉系统](#14-前端与视觉系统)
15. [部署与运维](#15-部署与运维)
16. [路线图与风险](#16-路线图与风险)
17. [附录 · 速查表](#17-附录--速查表)

---

## 0. 产品概览
> PRODUCT OVERVIEW · 一句话、核心概念、用户旅程、90 秒 Demo 剧本、四人分工

### 一句话

**你的世界，就是你的自我介绍。**每个人用 AI 创造一个属于自己的小世界；碰一碰，你们互派自己的 agent
 到对方的世界里游历——它带回来一份游记，和一个答案：**你们的灵魂，契不契合。**

定案原话（第四次团队讨论）：「我邀请你的智能体到我的世界里来看一看」「交友的契合与匹配，就是灵魂契合」。

### 五个核心概念

| 概念 | 定义 |
| --- | --- |
| **世界 World** | 你的性格、经历、审美的映射与延伸。由画像自动生成 + 手动自定义（地标、住民、天气、气质）。**世界 = 模板地图 × 世界元素 JSON**——不做自由建造，做「生成 + 换装」。你不必说「我是谁」，你的世界替你说。 |
| **使者 Envoy** | 你的 agent 宠物。平时住在你的世界里；碰一碰后被「派往」对方的世界做客参观。 |
| **游记 Travelogue** | 使者从对方世界回来后的汇报——「他的世界里有一座通宵亮灯的实验室，和你后院那台失眠的机器是同一种孤独」。破冰素材从「共同标签」升级为「世界见闻」。 |
| **灵魂契合度** | Soul Resonance：两个世界元素的语义共鸣评分 + 一句话解释。不是「你们都喜欢 Python」，而是「你们的世界都把『未完成的东西』放在最显眼的位置」。 |
| **硬件宠物** | 世界的「门牌 + 大使馆」（T5AI-Board / M5Dial）。屏上是你的使者；有访客时亮灯提醒；**灵魂契合时两台设备同频呼吸**——契合的物理显影。 |

### 核心循环（用户旅程）

> ⚠️ **隐私逻辑是根本性解法：**「世界是防火墙」——互访 prompt 只引用**世界元素**，画像原文物理上只传 4 个字段、绝不穿透。不愿直接吐露自己的人，用「我创造的世界」代言自己。

### Rev A → Rev B：为什么这版更好

|   | Rev A（明星宠物·经纪人） | Rev B 终版（世界互访） |
| --- | --- | --- |
| 核心空间 | 所有 agent 住在一个公共小镇 | **每个人创造并拥有自己的世界** |
| 社交形态 | 两个 agent 站在路上聊天 | **碰一碰 = 互派 agent 到对方世界做客** |
| 自我介绍 | agent 转述主人画像 | **世界本身就是自我介绍** |
| 匹配定义 | 共同点匹配 | **灵魂契合**——两个世界的共鸣度 |
| 隐私逻辑 | 画像脱敏 + 白名单 | 用「我创造的世界」代言自己，隐私不穿透 |

- **隐私悖论被优雅化解**：HCI 调研结论——直接说破个人信息会引发自我展示焦虑，「信息稀缺设计」反而激发对话；「参观世界」是终极的信息稀缺设计。
- **创造性表达是这届人群的母语**：世界即名片，把「帮不擅长开口的创作者展示自己」推到极致。
- **游戏化互动天然成立**：派使者出访 / 收游记 / 世界生成动画都是游戏语言，继承 StreetPass 收集机制。

### 90 秒 Demo 剧本（评委视角）

| 时刻 | 动作 |
| --- | --- |
| 0:00 | 「扫码，贴你的主页——90 秒后你会拥有一个属于你的世界」 |
| 0:15 | **大屏：评委的世界正在长出来**——实验室、书架、纪念碑逐个浮现（第一高光） |
| 0:30 | 评委与团队成员碰一碰，两台板子播「使者出发」动画 |
| 0:40 | **大屏：评委的使者走进对方的世界**，地标间穿行、冒评论气泡（第二高光） |
| 1:00 | H5 游记弹出 + 灵魂契合度；**双板同频呼吸**（第三高光） |
| 1:15 | 收束：「友念去年证明『找到同类』值一个第一名。我们让你走进对方的世界——**自我介绍的终点，是让别人参观你的灵魂**」 |

对标话术（必讲）：友念给你一个光信号说「他和你是同类」；我们让你走进他亲手创造的世界，再告诉你你们**为什么**是同类。主动对标，不回避。

### 功能清单（P0 生死线 / P1 可裁 / P2 只进 PPT）

| 优先级 | 功能 |
| --- | --- |
| P0 | 建世界（URL→画像→世界元素 JSON→模板渲染+生成动画）· 碰一碰互访（使者走图+预生成气泡）· 游记卡片（先结论后正文）· 硬件显影（出发/归来动画+双板同频呼吸，三套本地固化动画兜底）· 世界编辑最小版 · 使者 IP + 30 种地标素材 |
| P1 | 常驻互访（Bond 串门）· 手势送客/迎宾（CV）· 在场感知 ESP-NOW + 大屏世界星系图 · 今日游记合集 |
| P2 | 访客留言墙与声望 · 世界合并「共建小岛」· UWB 找人、PSI 隐私求交、TEE |

### 四人分工（接口冻结换并行）

| 代号 | 负责 | P0 交付物 |
| --- | --- | --- |
| **A · 后端与 Agent** | 云端服务全部：世界生成、互访游记、灵魂契合三类 LLM 编排；预生成与缓存；REST/WS/MQTT 下发 | 可部署后端 + 三类 Prompt（各 3 个 few-shot）+ 20 组兜底数据 |
| **B · 前端与世界** | Phaser 世界渲染、世界生成动画、使者互访演出、H5、摊位大屏 | 世界渲染器 + 两大高光动画 + H5 全流程 |
| **C · 硬件与固件** | 固件全套：NFC 读贴纸、WS2812 灯效、屏显使者动画、MQTT 客户端、本地兜底动画；现场 5GHz 网络 | 3 台同版固件 + 三套应急动画 + 断网自测通过 |
| **D · 产品·设计·叙事** | 使者 IP、30 种地标素材、Tiled 模板地图、pitch 与物料、每日验收官 | 素材包 + 地图 JSON + Demo 剧本卡 + 四赛道材料 |

- **接口冻结换并行**：Day 0 冻结全部接口契约后四人互不阻塞；改接口必须四人同意。
- **B 是关键路径**：两大高光动画全在 B 手里；C 的固件 Day 2 跑通后转为 B 的副手。
- **D 是验收官**：每天按验收标准验收，不达标当晚砍需求——砍的权力给 D，避免工程师舍不得。

> ⚠️ **RFC-1 架构修订（重要）：**Rev B 之后放弃 AI Town + Convex fork，改为 **Phaser 3 自建**。理由：Rev B 的世界是「每人一张独立小地图 + 使者按脚本走一圈」，不需要实时多智能体自主行为，也就不需要 Convex 的实时同步；Phaser 语料全网最丰富、AI 生成准确率最高，动画完全可控。连带简化：P0 砍掉 ESP-NOW，固件通信只剩 MQTT 一条。


---

## 1. 系统总架构
> SYSTEM ARCHITECTURE · 三端一固件 + 共享后端 + 外部服务 · 全链路数据流

整个系统收在 `MyTamagotchi/` 单仓库（monorepo 方案 A）：**三个前端**（手机端 / 大屏端 / 硬件固件）通过
 `contracts/` 里的接口契约对接**同一个 FastAPI 共享后端**；外围挂着 QR 配对工具链、语音桥、监督训练服务三条工具线，
 外部依赖 OpenRouter（LLM）、SiliconFlow（语音）、Injective EVM 测试网（链上广场）三家服务。

*（图：架构示意图——完整矢量图见 HTML 版）*

### 组件职责一览

| 组件 | 技术栈 | 职责 | 代码位置 |
| --- | --- | --- | --- |
| 📱 手机端 | React 18 · TypeScript · Vite · Tailwind v4 | 建世界、广场漫游、技能锻造、QR 配对（PairScreen）、链上广场、语音对话 | `frontends/mobile/` |
| 🖥️ 大屏端 | Phaser 3.80.1 · 纯静态零构建 | 世界地图渲染、配对实况演出（3s 轮询驱动）、互访演出、投屏/嵌屏 | `frontends/bigscreen/` |
| 🎛️ 硬件固件 | Tuya T5AI-Board · LVGL v9 · C | 3.5″ 屏显小镇世界（离线烘焙素材，33ms 插值走动） | `frontends/hardware/ville_native/` |
| ⚡ 共享后端 | FastAPI · SQLModel · SQLite(WAL) | 41 条 REST 路由；世界演化引擎 50s tick；Bond 羁绊；宠物流水线；LLM 编排；技能运行时 | `backend/app/` |
| 📷 QR 配对链 | OpenCV(微信 QR 模型) · ffmpeg · 纯标准库 HTTP | 相机取流 → 双码同框配对 → POST /api/pair → MJPEG 大屏 + 手机结果页 | `tools/qr_pair/` |
| 🔊 语音桥 | SiliconFlow(SenseVoice/CosyVoice2) · UDP | 板载语音对话：STT → 后端 agent 对话 → TTS → 回板显屏（X-Reply） | `tools/voice_bridge/` |
| 🏋️ 训练服务 | Flask · RTMPose(CPU) | 健身动作监督：17 关键点 → 阶段判定 → 滞回计数（P1 余量功能） | `services/supervised-training/` |
| 🔗 链上广场 | Solidity · Injective EVM Testnet(1439) · viem | 技能市场合约（发布/购买/调用/分账）+ ERC-8004 agent 注册表 | `contracts/injective/` |

### 通信协议矩阵

| 协议 | 谁 ↔ 谁 | 载荷 / 说明 | 状态 |
| --- | --- | --- | --- |
| REST | 手机端 ↔ 后端 :8000 | 41 条路由；`API_BASE` 按 `location.hostname:8000` 推导（现场换 WiFi 不换配置） | 已落地 |
| REST | 大屏 → 后端 :8000 | `GET /api/worlds` 每 3s 轮询，差分 pair_count 触发配对演出 | 已落地 |
| MJPEG/SSE | qr_pair → 大屏/手机 | :8700 相机流（限流 15fps）+ SSE 配对事件；:8600 手机结果页（2s 轮询） | 已落地 |
| UDP | T5AI 板 ↔ 语音桥 | 广播 `FORKWORLD?` 到 :8391，回 `FORKWORLD!<IP>` 双发 :8392 与源端口 | 已落地 |
| JSON-RPC | 手机端 → Injective 节点 | viem 动态加载；EIP-1193 钱包 + 签名登录；读写市场合约 | 已落地 |
| WS | H5 ← 后端 `/ws/{user_id}` | 推送 visit_ready / world_ready（契约设计） | 契约设计 |
| MQTT QoS1 | 后端 ↔ M5Dial（EMQX） | `dev/{id}/cmd\|evt\|hb` 三主题；epoch_ms 双板同频（契约设计） | 契约设计 |

> ⚠️ **契约 vs 实现：**Rev B 规划的触发链路是「NFC 碰一碰 + MQTT + M5Dial」；实际落地的 P0 触发已改为
 **「QR 同框配对 + MJPEG 大屏 + T5AI 固件」**（`tools/qr_pair/`，见第 10 章），NFC/MQTT 三主题契约保留在
 `contracts/bump_event.schema.json` 中作为硬件升级路径。硬件固件也从 M5Dial 切换到显示能力更强的 Tuya T5AI-Board（3.5″ LCD）。

### 部署拓扑（两种模式）

| 模式 | 拓扑 | 要点 |
| --- | --- | --- |
| **现场演示**（推荐） | 一台笔记本跑后端 :8000 + qr_pair :8600/:8700 + 大屏 :8200；自带 5GHz 路由组独立局域网；手机/板子连同一 WiFi；LLM 走手机热点出口 | 彻底不依赖场馆网络；`API_BASE` 按 hostname 推导，换路由不改代码；板子 3s 收不到指令播本地兜底动画（永不僵死） |
| **生产站** | `agentland.throughtheglass.art`（nginx 同源代理：`/api` → FastAPI，`/training-api/` → Flask :4010） | 生产站跑 `codex/agentland-unified-plaza-20260724` 分支；本文档以功能更全的 `feature/qr-pair` 最新代码为准 |


---

## 2. 仓库结构与演进
> REPO LAYOUT & EVOLUTION · monorepo 全图 · 原型 → 现役的映射 · 视觉语言谱系

### monorepo 全景（MyTamagotchi/）

```
MyTamagotchi/
├── backend/                 ★ 唯一共享后端（FastAPI + SQLModel + SQLite）
│   ├── app/
│   │   ├── main.py             1337 行 · 41 条 REST 路由 · 启动初始化 · 后台任务
│   │   ├── world.py            世界演化引擎（50s tick · Bond 羁绊）
│   │   ├── pets.py             宠物流水线（拍照 → 人格 → 形象）
│   │   ├── llm.py              LLM 编排（OpenRouter 主+3备 · JSON 修复）
│   │   ├── skills_runtime.py   技能运行时（glob 发现 · prompt/module 双形态）
│   │   ├── models.py / db.py / seed.py   8 张表 · WAL 连接 · 种子数据
│   ├── skills/                 6 个可执行技能（heytea-poster / vedic-astro / skill-forge / custom-* ×3）
│   ├── uploads/pets/           宠物形象素材 + index.json
│   └── tamagotchi.db           SQLite（WAL 模式 · 含 -shm/-wal 活体文件）
├── contracts/               ★ 三端一固件共享的接口契约
│   ├── world.schema.json           WorldJSON（冻结 v1 · 2026-07-22）
│   ├── visit_result.schema.json    游记 + 灵魂契合 + 硬件反馈
│   ├── bump_event.schema.json      碰一碰事件 + MQTT 三主题
│   └── injective/                  AgentSkillMarket.sol + 测试网部署证据
├── frontends/
│   ├── mobile/               📱 React 18 + TS + Vite + Tailwind v4（App.tsx 8000 行）
│   ├── bigscreen/            🖥️ 纯静态 Phaser 3.80.1（global.html + global_phaser.html 双版本）
│   └── hardware/             🎛️ T5AI-Board LVGL 固件（ville_native/ C 源码 + 预编译 .bin）
├── services/
│   └── supervised-training/  🏋️ Flask 监督训练微服务（:4010 · RTMPose）
├── tools/
│   ├── qr_pair/              📷 QR 配对全链路（ffmpeg + 微信 QR 模型 + PairFSM + MJPEG/SSE）
│   └── voice_bridge/         🔊 SiliconFlow 语音桥（STT → agent 对话 → TTS → 回板）
├── docs/                     技术架构与四人分工 / 产品终版方案 / 生产站回补清单 / 后端技术分析
└── third_party/              上游依赖说明（generative_agents / TuyaOpen 不入库）
```

### 演进时间线：从公共小镇到世界互访

分支背景：生产站 `agentland.throughtheglass.art` 跑 `codex/agentland-unified-plaza-20260724`（统一同心镇 + Node 引擎 :8787）；主线 Kai 把前端接到 FastAPI 时删掉了部分页面——`docs/生产站功能回补清单.md` 记录了「UI 取 codex 完整形态、数据一律改接 FastAPI :8000」的回补原则与验收标准。

### 原型 → 现役：演进映射全表

monorepo 之外，仓库根目录还保留着全部原型代码（`server/` 6 个 Python、`tools/` 6 个 Python、`ForkWorld_世界地图/`、`Develop ForkWorld Visual Direction/`、`世界互访前端demo.html`）。它们不产生线上流量，但定义了核心契约、prompt 策略、视觉语言与硬件帧协议：

| 遗留原型 | monorepo 后裔 | 状态 |
| --- | --- | --- |
| `server/profile_researcher.py`（257 行 · URL→Jina/PyMuPDF→GLM 画像） | `backend/app/llm.py` + `main.py` | 思路吸收 重试/截断/质量门，代码重写 |
| `server/world_generator.py`（187 行 · 30 地标 + few-shot） | `backend/app/world.py` | 契约吸收 prompt 策略与校验规则沿用 |
| `server/visit_generator.py`（239 行 · 三并发 GLM + 契合 + LED） | `main.py` 共振逻辑（:728-852） | 契约吸收 并发结构简化 |
| `server/visit_to_master_movement.py`（148 行 · Reverie 演出转换） | — | 已废弃 Reverie 路线被全局图取代 |
| `server/deep_research.py`（99 行 · Gemini Deep Research） | 调研产物在 `调研/` | 已完成使命 一次性工具 |
| `server/infra_check.py`（141 行 · Redis/MQTT 冒烟） | — | Day 0 一次性 monorepo 未用 Redis/MQTT |
| `tools/render_map.py` + `gen_ville_assets.py` | `frontends/hardware/tools/` 同名收编 | 已吸收 |
| `tools/gen_forkworld_assets.py` + `gen_forkworld_global.py` | 产物 `forkworld_native` 留在 TuyaOpen | 未收编（未确认是否有意） |
| `tools/cast_stream.py` + `cast_wifi_server.py`（串口/WiFi 投屏） | — | 已废弃 被板载原生渲染取代 |
| `ForkWorld_世界地图/`（静态 Phaser 全局大屏） | `frontends/bigscreen/`（结构同构 + 新增 global_phaser.html） | 已吸收 |
| `Develop ForkWorld Visual Direction/`（Figma Make 视觉稿） | `frontends/mobile/`（包名同为 @figma/my-make-file） | 已吸收 |
| `世界互访前端demo.html`（800 行四幕单文件 demo） | 四幕叙事与 POST /bump 契约进了 mobile/backend | 概念吸收 |

### 原型期 LLM 生成管线（server/ · 共 1071 行）

这是整个系统「世界生成质量」防线的发源地，三条链路全部经过实测校准：

- **画像链路**（profile_researcher）：`research(url)` 唯一入口；Jina Reader 优先、PyMuPDF 解 PDF、正则去标签兜底；GLM `glm-4-flash` 提炼九字段画像（name/title/one_liner/intro/tags/skills_or_works/personality/facts/source_guess）；正文截断 12000 字；**质量门** `low_content = len(page) < 800`——实测少数派主页抓太少会产出「正确的废话」，上层应提示换 URL。
- **世界生成**（world_generator）：自称「终版头号风险的核心防线」——地标只做 **30 种预制类型选 N + 命名**（禁自由生成）、3 个 few-shot 精修范例（熬夜实验室/多肉银行/四点半天亮前）、schema 校验失败重试 1 次。**A/B 实测结论**（注释原话）：glm-4-flash 产出全是标签直译的「正确的废话」；glm-4-plus 能出有梗的世界（『企鹅守护者：只接受开源的代码审查』）且耗时更短——故世界/互访用 plus、画像用 flash。
- **互访生成**（visit_generator）：`ThreadPoolExecutor(max_workers=3)` 三路并发（双向游记 ×2 + 灵魂契合 ×1），用 20~30s 演出动画做延迟掩护；隐私红线写死在 prompt：「评论只能引用对方世界的元素——**世界就是防火墙**」，`_profile_brief` 物理上只传 4 字段；`_normalize` 自动补 `led_rgb` 缺的 `#`（GLM 实测会丢）。

> ⚠️ **原型期最成功的设计决策——契约先行：**30 种地标清单同时是 LLM prompt 约束、美术素材清单（`bld_*.png`）和固件 `BLD` 映射表，一份清单三方消费；`worlds.json` 同时喂网页和固件管线，运行说明写明「把它替换成后端 GET /worlds 的返回即可」——monorepo 的 `GET /api/worlds` 注释「与 frontends/bigscreen/data/worlds.json 同构」正是这一设计的落地。

### 视觉语言谱系（本文档风格的来源）

| 阶段 | 载体 | 语言 |
| --- | --- | --- |
| 第一版 | `世界互访前端demo.html` | 深夜电台气质：墨底 `#0B0F1E` + 铜 `#E8A25C` + 青 `#7EC8E3`；四幕结构；幕次令牌 actToken 保证旧异步回调自我丢弃 |
| 视觉方向 | `Develop ForkWorld Visual Direction/`（Figma Make） | 定义「拍照 → 线稿 → 赋予生命 → 放入世界」创建流 + 三套世界 DNA 色板（Everyday Memory Town / Stardom District / Future Colony） |
| 定版 | `ForkWorld_世界地图/global.html` → `frontends/bigscreen` | **手绘纸面**：纸底 `#F5F0E8` · 墨色 `#1C1911` · 强调色 `#E8634A/#6B9E7A/#4A7FA5` · `--wobble` 四角各异 border-radius 模拟徒手画框 · 硬边偏移阴影（注释原话：「不用模糊阴影——模糊=通用 AI 感」） |

本文档完整继承定版视觉：同一组色板、wobble 边框、硬阴影、VT323 像素字 + 毛笔手写体，以及 fusion-pixel-sc 中文像素字体。

### 原型期硬件链路（已演化为两条路线）

- **投屏链路（已废弃）**：Playwright 无头 Chromium 抓 Reverie demo 页 canvas → JPEG → 帧协议 `[0xA5 0x5A 0x69 0x96][len uint32 LE][jpeg]` → 串口 921600 或 TCP :9000 推给 T5AI，8~10fps。关键坑（cast_stream.py:91 原话）：「WebGL 画布必须用 screenshot（走合成器），toDataURL 会是黑的」。
- **板载原生链路（现役）**：`gen_ville_assets.py` 把地图/精灵/轨迹离线烘焙成 LVGL v9 `const lv_image_dsc_t` C 数组（RGB565 场景 + ARGB8888 角色），全部放 flash——板子离线自播放，零网络零串口。这就是第 09 章固件的前身。
- **Day 0 冒烟**（infra_check.py）：Redis SET/GET/DEL 往返（失败自动 `brew services start redis` 重试）+ EMQX 公共 broker QoS1 回环延迟；单项失败不中断，末尾汇总，任一失败退出码 1。monorepo 未引入 Redis/MQTT，此脚本已完成历史使命。

---

## 3. 契约与数据模型
> CONTRACTS & DATA MODEL · 三份冻结 JSON Schema · 8 张 SQLModel 表 · Injective 链上契约

系统的契约层是「双轨」的：**链下三份 JSON Schema**（draft 2020-12，标题均标「冻结 v1 · 2026-07-22」）约束四端之间传递的世界/游记/硬件消息；**链上一份 Solidity 合约**提供 Agent 身份、技能市场与 INJ 结算。数据库是单文件 SQLite 里的 8 张 SQLModel 表。

### 3.1 WorldJSON Schema contracts/world.schema.json · 43 行

世界的工程化定义：**世界 = 模板地图 × 世界元素 JSON**。required 五字段：

| 字段 | 类型 / 约束 | 说明 |
| --- | --- | --- |
| `world_name` | string · maxLength 8 | ≤8 个汉字，**不得叫「XX 的世界」** |
| `climate` | string · maxLength 20 | 气候/时间氛围，一句话（「常年凌晨三点，星光很好」） |
| `temperament` | string · maxLength 20 | 世界气质，一句话（「安静但门永远开着」） |
| `landmarks[]` | array · minItems 3 · maxItems 5 | 每项 required `type/name/from/slot`：`type` 为 30 种枚举（见下）；`name` ≤12 字；`from` 溯源画像事实（防幻觉红线）；`slot` int ≥0，地图槽位 |
| `residents[]` | array · minItems 1 · maxItems 2 | 每项 required `name` + `personality`（≤20 字） |

**30 种地标枚举**（与美术素材 `bld_*.png` 一一对应，枚举即素材库目录）：

### 3.2 VisitResult Schema contracts/visit_result.schema.json · 49 行

顶层 required：`travelogue_a`、`travelogue_b`、`resonance`——A/B 双向各一份游记。

| 字段 | 类型 / 约束 | 说明 |
| --- | --- | --- |
| `travelogue.bubbles[]` | slot int ≥0 · text ≤15 字 | 评论气泡，**slot 必须与主人世界地标 slot 一一对应**——气泡钉在具体地标上 |
| `travelogue.travelogue` | string · maxLength 150 | 游记正文 |
| `resonance.score` | integer · 0–100 | 灵魂契合度 |
| `resonance.line` | string · maxLength 40 | 一句话共鸣解释 |
| `resonance.opener` | string · maxLength 30 | 「值得聊的那件事」——破冰话题 |
| `hardware_feedback` | object · required 三字段 | `led_rgb`（正则 `^#[0-9A-Fa-f]{6}$`）· `pattern`（breath/pulse/calm）· `epoch_ms`（int，双板同频相位对齐起始时间戳，服务端填入） |

> ⚠️ **分档配色（后端 `_score_color`，main.py:1295-1297）：**score ≥90 `#E8634A` 珊瑚红 · ≥75 `#E8A25C` 橙金 · ≥60 `#6B9E7A` 鼠尾草 · 否则 `#4A7FA5` 雾蓝——契合度结论直接映射为灯光与连线颜色。实际大屏接口输出的 visit 对象还附加 `visit_id/from/to/pair_count/last_pair_at`，并有硬注释：「resonance 必须是对象（大屏画线要 score/line/led_rgb），裸 int 会让前端画线直接崩」。

### 3.3 BumpEvent / MqttCmd / MqttEvt contracts/bump_event.schema.json · 40 行

| 对象 | 字段 | 用途 |
| --- | --- | --- |
| **BumpEvent** | required `uid_a` `uid_b`（对方 NTAG213 UID hex）· 可选 `device_id` | `POST /bump` 入参（NFC 碰一碰上报） |
| **MqttCmd** | required `anim`（depart/return/idle/match）· 可选 `led`{led_rgb, pattern, epoch_ms} | 服务端→固件下行 `dev/{id}/cmd`；**双板同步：同一条消息发两台，固件按 epoch_ms 对齐呼吸相位** |
| **MqttEvt** | required `nfc_uid` `ts` | 固件→服务端上行 `dev/{id}/evt`（读到贴纸即报） |

字段复用：`hardware_feedback`（VisitResult）与 `MqttCmd.led` 是同构三元组 `(led_rgb, pattern, epoch_ms)`——契合度结论零转换直接变成灯光指令。当前代码中 NFC/MQTT 链路为契约设计（QR 配对是实际落地触发），枚举 `match` 在后端 Python 中未检索到字面量（未确认是否仅固件侧使用）。

### 3.4 数据库：8 张 SQLModel 表 backend/app/models.py · 116 行 · SQLite WAL

*（图：架构示意图——完整矢量图见 HTML 版）*

- **横切逻辑**：`effective_mood` 心情随时间衰减（每小时 -2，夹 [20,100]）；`touch(+8)` 互动回升；`_refresh_profile_digest` 每次互动后 fire-and-forget 把新互动融进 `profile.memory_digest`（≤80 字第一人称长期印象）。
- **轻量迁移** `_migrate()`：补 `profile/image` 列；`world+location → 单一 location` 四值化（stardom→learning-commons、future→maker-harbor）；`DROP COLUMN` 老 SQLite 不支持则静默残留。
- **幂等种子**：3 用户 + 7 图鉴模板，空表才插；`sync_default_skills()` 每次启动把磁盘技能定义最新 manifest 刷进库。

### 3.5 链上契约：AgentSkillMarket.sol contracts/injective/ · 235 行 · Solidity ^0.8.24

单一合约、无继承，只依赖 ERC-8004 最小接口 `ownerOf(agentId)`。部署在 Injective EVM Testnet（chainId 1439 / 0x59f）。

- **合约地址**：`0xb9ccef65daa36db583c20556b4f9e91c6c43b0b4`（部署 tx `0x2eefafc2…939d7` · 块高 134547360 · 2026-07-24T12:13:55Z）
- **ERC-8004 注册表**：`0x8004A818BFB912233c491871b3d84c89A494BD9e`（immutable，构造时校验非零）
- **deployer**：`0x6D5ABec67Ba6387691DB42c48Dd1DA736e1dC934`（platformTreasury 未确认，可能即 deployer）
- **RPC / Explorer**：`k8s.testnet.json-rpc.injective.network` · `testnet.blockscout.injective.network`
- **结算资产**：native INJ · 分账 **发布者 90 / 协作者 5 / 平台 5**（BPS=10000，pull-payment 累进 pendingRevenue）

| 可执行消息 | 关键校验与语义 |
| --- | --- |
| `publishSkill(...) → listingId` | **发布权绑定 ERC-8004 ownerOf**（不符 revert NotAgentOwner）；name ≤96B / summary ≤384B / metadataURI ≤512B；manifestRoot/priceWei 非零；listingId 自增，发 SkillPublished 事件 |
| `purchaseLicense(listingId, buyerAgentId)` | payable；要求 active + License 模式 + **msg.value 精确等于 priceWei**（多付少付都 revert）；buyerAgentId≠0 时需是 owner；防重复购买 |
| `callSkill(listingId, buyerAgentId, requestHash)` | payable；PerCall 模式；callCount 递增并发 SkillCalled 事件（requestHash = 请求内容的链上承诺） |
| `setListingActive(id, active)` | 仅 publisher（NotPublisher） |
| `withdrawRevenue()` | CEI 模式 + 手动重入锁（withdrawalLock 1→2→1），先清零再 call 转账，失败 revert TransferFailed |

**存储**：`Listing{publisherAgentId, publisher, collaborator, skillKey, manifestRoot, priceWei(uint128), pricingMode(License|PerCall), active, createdAt, name, summary, metadataURI}`；映射 `hasLicense / callCount / pendingRevenue`。查询：`getListing` + public getter。事件即索引接口（SkillPublished / LicensePurchased / SkillCalled / RevenueAccrued / RevenueWithdrawn / ListingStatusChanged）；13 个 custom error 省 gas 且前端可按 selector 精确匹配。

| listingId | slug | 发布 Agent | 价格 | 模式 |
| --- | --- | --- | --- | --- |
| — | 已注册 ERC-8004 Agent：**Dotti #53 · Puck #54 · Atlas #55 · Ansel #56**（identityRef 格式 eip155:1439:<registry>:<agentId>） |
| 6 | fitness-supervision | Dotti #53 | 0.0003 INJ | per_call |
| 7 | english-learning | Puck #54 | 0.0002 INJ | per_call |
| 8 | route-cartography | Atlas #55 | 0.003 INJ | license |
| 9 | shared-chronicle | Ansel #56 | 0.004 INJ | license |
| 10 | question-loop | Puck #54 | 0.0025 INJ | license |

> ⚠️ **隐私边界是刻意设计**（deployment JSON 原文）：「Only public skill metadata, commitments, payments, licenses and call receipts are on-chain. Skill packages and private Agent memory remain local.」合约 NatSpec 同样声明：私有记忆、prompt、照片、技能包文件、钱包私钥、未脱敏学习记录永不上链；前端不打包私钥，部署靠环境变量注入 testnet-only key。

> ⚠️ **链上↔链下映射：**agentId ↔ 系统内 Agent（Dotti/Puck/Atlas/Ansel）；listingId ↔ 技能 slug；manifestRoot（bytes32）↔ 链下技能包 Manifest 文件（内容本体不上链）；SkillCalled.requestHash ↔ 每次调用请求哈希。三个 JSON Schema 与链上**无直接耦合**——互访/世界数据全部链下，链上只管身份、市场、支付。注意 deployment JSON 的 pricingMode 用 snake_case 字符串而合约是枚举、agentId/listingId 均为字符串，消费侧需自行转换。

### 3.6 契约层的三个现实问题

- **双份 Schema 并存**：根目录 `AdventureX/contracts/` 与 monorepo 内三份经 `diff -r` 逐字节相同，是重构残留副本——改一处忘改另一处即契约漂移。
- **「冻结契约」但无运行时校验**：后端无 jsonschema 依赖，约束靠 prompt 与人工约定；「resonance 必须是对象否则大屏画线直接崩」的注释正是没有校验层时被脏数据打崩过的痕迹。
- **Schema 与实现的偏差**：Schema 限定 landmarks 3–5 个，后端兜底却 `skills[:6]` 最多生成 6 个（main.py:1287）。

---

## 4. 后端 · 核心服务
> BACKEND CORE · FastAPI 单应用 · main.py 1337 行 · 41 条路由全清单 · SQLite 并发三件套

共享后端是 FastAPI 单应用（`My Tamagotchi API`），对上承接三端一固件的全部 HTTP 调用，对内编排四个同包模块：`llm.py`（LLM/STT/TTS/图像）、`pets.py`（拍照→角色图）、`skills_runtime.py`（技能加载/执行/锻造）、`world.py`（世界引擎）。持久层是单文件 SQLite（`backend/tamagotchi.db`）。依赖：`fastapi≥0.111 · uvicorn[standard]≥0.30 · sqlmodel≥0.0.19 · httpx · Pillow · qrcode[pil] · python-multipart · python-dotenv`（redis/paho-mqtt 为 world_engine 合并时补齐，当前未 import）。

### 4.1 启动初始化（main.py:92-100）

```
def on_startup():
    init_db()                      # 建表 + _migrate() 轻量迁移
    seed()                         # 空库才种：3 用户 + 7 模板 agent
    seed_templates()               # 空表才种：7 个图鉴模板
    sync_default_skills()          # 磁盘 skill 定义的最新 manifest 刷进已有 Skill 行
    pets.load_jobs_from_disk()     # 恢复 uploads/pets 下未完成的 capture 任务
    asyncio.get_event_loop().create_task(_auto_tick_loop())           # 50s 世界 tick
    asyncio.get_event_loop().create_task(_backfill_line_art_images()) # 缺图 agent 形象回填
```

- **世界自动 tick**（main.py:34-43）：无限协程每 **50 秒**醒一次，读 `WorldMeta.status`，仅 `"running"` 时 `await world.run_tick(session, 1)`；整体 `except Exception: pass`——任何异常都杀不死循环（代价：tick 静默失败只能看 `/api/health` 的 tick 数是否增长）。
- **形象回填**（main.py:46-89）：启动 3 秒后扫 `Agent.image == ""` 与 `AgentTemplate.image == ""` 的行，逐条调 `pets.generate_line_art(subject)` 生成线条风形象写回；单条失败静默跳过，「下次启动会重试」。
- 两条后台任务均 `create_task` 无句柄启动，无关停逻辑。

### 4.2 SQLite 并发三件套（db.py · 踩坑记录完整的注释）

> ⚠️ **为什么 busy_timeout 不够（注释原话）：**SQLite「锁升级」——事务已持读锁再申请写锁时会**立刻 BUSY 不等待**，所以重试层「是必需的，不是冗余」。根因场景：自动 tick 每 50s 与 `/chat` 抢写锁导致 500、前端掉兜底文案。另注意 `get_session` 只 yield 不 commit，写路由全部显式 commit。

### 4.3 API 路由全清单（41 条 · 按业务域分组）

| 方法 | 路径 | 入参 → 出参 / 逻辑 |
| --- | --- | --- |
| GET | `/api/users` | → 全部 User 列表 |
| GET | `/api/agents` | query `owner_id?` → `agent_out` 列表（含 effective_mood） |
| GET | `/api/agents/{id}` | → agent_out + memories（倒序全量）+ skills；404 |
| POST | `/api/agents/{id}/chat` | `{text}` → `{reply, mood}`；写两条 chat 记忆 + touch + commit_with_retry + 后台刷 digest |
| POST | `/api/agents/{id}/voice_chat` | multipart 音频 → STT → 对话 → TTS → `{transcript, reply, mood, audio_base64, audio_mime}`；TTS 失败不阻断；413/422 |
| POST | `/api/agents/{id}/dispatch` | `{location}` 派遣/召回；`"home"` 召回 profile.home_world；去广场时记下 home_world |
| PATCH | `/api/agents/{id}` | `{name?, trait?, location?, profile?}` identity 编辑；location 校验 AGENT_LOCATIONS 四值 |
| POST | `/api/agents/{id}/camera` | 占位路由：返回 `{"status":"not_implemented"}` |

| 方法 | 路径 | 入参 → 出参 / 逻辑 |
| --- | --- | --- |
| GET | `/api/templates` | → 全部 AgentTemplate（图鉴） |
| POST | `/api/templates/{id}/adopt` | `{owner_id=1, name?}` → 复制模板建 Agent（mood=90，落 vitality-gym-town）；模板无图则现场 generate_line_art 并缓存 |

| 方法 | 路径 | 入参 → 出参 / 逻辑 |
| --- | --- | --- |
| POST | `/api/artifacts` | multipart 文件 → 落盘 uploads/{uuid12}.ext + 建 Artifact → `{id, url, mime, size}`；上限 10MB（413） |
| GET | `/api/artifacts/{id}` | → FileResponse；文件与记录任一缺失即 404 |

| 方法 | 路径 | 入参 → 出参 / 逻辑 |
| --- | --- | --- |
| GET | `/api/skills` | query `location?` → 全量技能（含 holder、manifest 解析的 emoji/category/capabilities、`runnable=bool(def_id)`） |
| PATCH | `/api/agents/{id}/skills/{sid}` | 只开放 name(≤40)/description(≤200)——code/def_id/manifest 是可执行定义，「从前端随手改会让 invoke 直接崩」，换实现必须走 forge |
| DEL | `/api/agents/{id}/skills/{sid}` | 删技能 + 写「我把技能忘了」记忆 |
| POST | `/api/agents/{id}/skills/{sid}/invoke` | `{inputs}` → skills_runtime.invoke；字符串值尝试解析为 Artifact id；生成图以 data URL 内嵌返回（不落盘）；写 skill 记忆 + touch |
| POST | `/api/skills/forge` | `{prompt, agent_id?}` → forge_skill 产出新技能定义装配；锻造者自动习得 skill-forge 本身；502 透传失败原因 |
| POST | `/api/plaza/learn` | `{skill_id, learner_id?}` → 指定技能让我的随机广场 agent 去学；LLM 生成教学对话；已会则 already_known |

| 方法 | 路径 | 入参 → 出参 / 逻辑 |
| --- | --- | --- |
| POST | `/api/diary` | `{user_id, text, location?}` → LLM 路由选最相关 agent（失败 random.choice）→ 人设回应；写两条 diary 记忆 |
| GET | `/api/plaza` | → 广场上全部 agent |
| POST | `/api/plaza/converse` | → 随机 2 个广场 agent 对话；LLM 决定是否从「可学列表」学技能（learn.learner/skill/reason） |
| POST | `/api/world/converse` | `{user_id, location?}` → 随机抽 2 个非广场 agent 生成 4-6 条闲聊 + insights；insights 才写 kind="world" 记忆 |

| 方法 | 路径 | 入参 → 出参 / 逻辑 |
| --- | --- | --- |
| POST | `/api/pair` | `{payload_a, payload_b, source="qr_camera"}` → `{bond, pair_id, source, agents, lines, resonance, learned, cached}` |
| GET | `/api/pair/latest/{agent_id}` | → `_pair_latest` 内存缓存或 `{}`（手机 QR 页 2s 轮询） |
| GET | `/api/pair/qr/{agent_id}.png` | → qrcode 库现场生成配对 QR PNG（载荷 `FW1:<agent_id>`，纠错级 M，box_size 16，Cache-Control 1h） |
| GET | `/api/bonds` | → 全部羁绊按 last_pair_at 倒序 |
| GET | `/api/agents/{id}/bonds` | → 某 agent 的伙伴列表 |
| POST | `/api/bonds/activity` | `{agent_a?, agent_b?}` → 手动触发 run_bond_activity_locked；不传 id 取「最久没活动」的一对 |

| 方法 | 路径 | 入参 → 出参 / 逻辑 |
| --- | --- | --- |
| GET | `/api/pets` | → `{assets: pets.list_assets()}` |
| POST | `/api/pets` (202) | raw body + `x-pet-name`/`x-file-name` header → pets.submit 创建 capture job |
| GET | `/api/pets/{job_id}` | → JOBS[job_id] 状态；404 |
| POST | `/api/pets/{job_id}/retry` (202) | → pets.retry(job_id) |
| POST | `/api/pets/{job_id}/register` | `{location}` → capture 完成后建档为 Agent；location 禁 plaza |
| GET | `/api/pets/{job_id}/files/{stage}` | stage=source（glob source.*）/ clean / final 图片文件 |

| 方法 | 路径 | 入参 → 出参 / 逻辑 |
| --- | --- | --- |
| GET | `/api/world` | → world.build_state 全量世界状态 |
| POST | `/api/world/tick` | `{steps=1}` → world.run_tick |
| POST | `/api/world/run` · `/pause` · `/reset` | → 改 WorldMeta.status / world.reset，均回 build_state |
| GET | `/api/worlds` | → 大屏世界注册表：**与 frontends/bigscreen/data/worlds.json 同构**；一个 agent = 一个世界；visits 由 Bond 表生成；`source:"fastapi-live"` |
| GET | `/api/health` | → `{ok, service:"forkworld-fastapi", status, tick, narrativeMode:"llm", petPipeline:{stylize, removeBackground:"local:chroma-key"}}` |

### 4.4 配对主链路（POST /api/pair · main.py:661-932）

> ⚠️ **小模型输出不可靠的两处硬兜底：** 
 ① `_resolve_speaker`（main.py:735-752）：小模型 speaker 标签可能回名字 / A/B / `agent-3` / 带引号——逐层放宽匹配（名字/id/agent-N/A-B/中文序数/子串），认不出按 A/B 交替兜底，「宁可归错人，也好过整段台词消失」。 
 ② `_normalize_score`（main.py:754-768）：7B 级模型常把百分制理解成 0-10 或 0-1——≤1 乘 100、≤10 乘 10，最终夹 [0,100]；bool 直接拒绝。注释原话：「直接当百分制会在大屏上显示成『契合度 7』，观感等同于失败」。 
 ③ `max_tokens=900` 的注释：600 会把 4~6 条中文台词截断在半句上。

> ⚠️ **Bond 表是「配对不止一次性演出」的根：**世界 tick 优先安排有羁绊的 agent 一起出事件（串门/合作/约玩/送礼）；`/api/worlds` 互访连线从 Bond 读，「后端重启不再丢配对历史」。代价：`_pair_cache/_pair_latest` 是纯内存字典，重启丢配对缓存（Bond 保住核心历史）。

### 4.5 人设与记忆横切逻辑

- **persona_prompt**：注入名字/性格/技能名列表/memory_digest/最近 8 条记忆；约束「简体中文、第一人称、≤60 字、可带括号小动作」（main.py:133-146）
- **agent_out**：统一输出 dict：id/owner_id/owner_name/name/image/trait/effective_mood/location/profile（profile 是原始 JSON 字符串）
- **单用户约定**：`ME_USER_ID = 1`——ForkWorld UI 是单用户 demo，其余种子用户（阿健、书虫Lily）提供广场 NPC
- **CORS**：唯一中间件：`allow_origins=["*"]` 全开、无鉴权、无日志、无 gzip——纯黑客松内网 demo 配置
- **生成图不落盘**：invoke_skill 的 save_artifact 直接返回 data URL，生成图不建 Artifact、不写磁盘，只内嵌给前端展示

> ⚠️ **已知隐患清单：**① `@app.on_event("startup")` 已被 FastAPI 弃用（推荐 lifespan），requirements 只锁 `>=0.111` 不锁上限；② 自动 tick 循环无异常日志；③ CORS 全开 + 无鉴权仅限内网；④ 内存态缓存（_pair_cache/_pair_latest/pets.JOBS）重启即丢。


---

## 5. 后端 · 世界引擎与 LLM
> WORLD ENGINE & LLM · 50s tick · 三阶段锁纪律 · Bond 羁绊 · 宠物流水线 · 技能运行时

### 5.1 世界演化引擎：tick 机制（world.py · 368 行）

```
async def _auto_tick_loop():
    while True:
        await asyncio.sleep(50)          # 每 50 秒醒一次（外部口径"45s"与代码不符，以代码为准）
        try:
            with Session(engine) as session:
                meta = world.get_meta(session)
                if meta.status == "running":
                    await world.run_tick(session, 1)
        except Exception:
            pass                          # 异常静默——循环永不死，但 tick 崩溃也无声
```

- **世界时钟**：`TICK_MINUTES = 30`——每个 tick 世界内推进 30 分钟；`minute ≥ 1440` 进位 day；初始 day 1 的 8:00
- **纪元 ERAS**：tick ≥80「活档案纪元」· ≥40「复调时代」· ≥20「城邦晨光」· ≥8「编织纪元」· 否则「采集纪元」（eraNumber 5→1）
- **并发纪律**：模块级 `_tick_lock = asyncio.Lock()`，run_tick 全程持锁；steps 钳到 1–5
- **羁绊分支**：库里有任何 Bond 时，每个 tick **40% 概率**（`BOND_EVENT_P = 0.4`）走羁绊活动线，否则走普通随机世界事件
- **重置**：删全部事件、tick 归零、day=1、minute=8×60、metrics 复位 {cohesion:52, knowledge:48, creativity:50, stewardship:46}

### 5.2 三阶段锁纪律（本模块最重要的设计决策）

*（图：图 5-1 · 三阶段锁纪律：把「持锁 await LLM」拆成「短读 → 无锁生成 → 短写」——完整矢量图见 HTML 版）*

> ⚠️ **为什么这么做（world.py:276-277 注释）：**旧实现在 PHASE 1 就已持写锁，然后 await LLM 几十秒——把 `/chat` 全挡死、前端掉兜底文案。配套 db.py 三件套（WAL + busy_timeout=30s + commit_with_retry）构成完整的 SQLite 并发防线。

- **事件类型**：`["ritual","discovery","debate","invention","festival","repair"]` → 指标映射：ritual/festival→cohesion · discovery/debate→knowledge · invention→creativity · repair→stewardship
- **地点表**：LOCATIONS 共 13 处中文地点：vitality-gym-town 4 处、learning-commons 3 处、maker-harbor 3 处、plaza 3 处
- **LLM 兜底**：返回非 dict → 预置事件「{地点}的偶遇」（两条固定台词 +「两位伙伴的羁绊加深了。」）；dialogue 按 valid_ids 过滤非法 agentId 并截 5 条

### 5.3 build_state：大屏每帧消费的世界状态（world.py:111-154）

输出对齐原 Node world-engine 的 WorldState 形状（`version: 2` · `narrativeMode: "llm"`）：

- **meta**：status/tick/day/minute/era/eraNumber/startedAt/lastTickAt。
- **civilization**：名称 "ForkWorld Commons"、信条「每个小物件，都有鲜明人格。」、values ["陪伴","好奇","共创"]；resources 是**装饰性伪指标**（记忆=Σ事件参与数、技能=Skill 行数、羁绊=max(0, len(events)×2)）；discoveries 取最近 discovery/invention 事件、milestones 取 festival 事件；institutions/tensions 恒空。
- **agents**：每只取最近 12 条 Memory 映射为 episodic memories（importance 恒 3、emotion 恒「平静」）；心情由 MOOD_WORDS 阈值表映射（≥75 愉快 / ≥50 平静 / ≥30 有点低落 / 否则疲惫）；energy 直接复用 mood 数值；地点用 `random.Random(a.id)` 按 id 确定性伪随机。
- **events**：最近 40 条，id 格式 `event-{id:04d}`；agent 对外 id 统一 `"agent-{id}"`。

### 5.4 Bond 羁绊活动（world.py:180-272）

- **轮询公平性**：bond_id 为空时按 `last_activity_at` 升序取第一对——「最久没活动」，保证每对都轮得到。
- **四种活动**（BOND_EVENT_TYPES 随机）：**visit 串门**（host 随机选一方，去对方世界的地点）· **coop 合作**（用彼此的技能做小事）· **hangout 约玩** · **gift 送礼**。
- **专属羁绊上下文 prompt**（world.py:207-208）：「两人通过『镜头前合影配对』结为伙伴，已相遇 {pair_count} 次，灵魂契合度 {score}（{reason}），他们的共同话题：{topic}」——并要求「活动延续契合点与共同话题，台词点到对方性格/技能细节」。
- **写库差异**：事件类型 `bond_{etype}`；双方各写 Memory(kind="bond")；回写 bond.last_activity_at；cohesion +2~4 封顶 100。锁纪律与普通事件完全一致，同样有非 dict 兜底（「{地点}的小聚」）。
- **手动触发**：`run_bond_activity_locked` 拿 tick 锁再跑（避免与自动 tick 并发写），供 `POST /api/bonds/activity`——摊位演示不用等 50s tick；未配对返回 404「这两只 agent 还没配过对（先去镜头前合影）」。

### 5.5 pets.py 宠物流水线（277 行）

`POST /api/pets`（202）收原始图片字节（header 传名，jpeg/png/webp ≤12MB）→ 落盘 `uploads/pets/pet-{毫秒}-{uuid8}/` + job.json（内存 JOBS + 磁盘双写）→ 后台三步流水线 → 轮询 → register 建 Agent：

- **注册建档**（幂等，同 job_id 直接返回旧 asset）：先 chat_json 生成人设 {trait≤20字, personality[3 关键词], temperament≤10字, greeting≤25字}（LLM 失败用默认值）→ 建 Agent（owner_id=1 单用户，mood=90，location 三选一禁 plaza）→ 写 Memory(kind="camera")：「主人拍下了我，我变成了 ForkWorld 的一员！」→ 头插 index.json。
- **线条风旁路 generate_line_art**：换 LINE_ART_STYLE_PROMPT（线稿风、纸白身体、dot eyes），用于启动回填缺图 agent/模板（失败跳过，下次启动重试）。
- **崩溃恢复**：load_jobs_from_disk 启动时扫 pet-*/job.json，残留 queued/processing 标记 failed——「服务器重启中断了处理，请点击重试」。
- **index.json 现状**：6 条资产（小杯 #9、cactus #10、IMG_3616×2、images-3×2——已出现同名重复）；每条 18 个键。

### 5.6 llm.py LLM 编排（233 行 · 供应商无关）

| 槽位 | 模型 / 配置 |
| --- | --- |
| 主模型 MODEL | `nvidia/nemotron-3-super-120b-a12b:free`（env `LLM_MODEL` 可覆盖；BASE_URL 默认 OpenRouter，可切任意 OpenAI 兼容接口） |
| FALLBACK_MODELS ×3 | `nemotron-3-nano-30b-a3b:free` · `gemma-4-26b-a4b-it:free` · `gpt-oss-20b:free`（全免费档） |
| JSON_RESCUE_MODEL | chat_json 链尾救援位，默认回退主模型——设计上可用便宜付费模型保证可解析 |
| 视觉 VL_MODEL | `nvidia/nemotron-nano-12b-v2-vl:free`（heytea-poster 读照片） |
| 图像 IMG_MODEL | `google/gemini-3.1-flash-lite-image`（chat 端点 + modalities:["image","text"]，参考图走 image_url data URL，timeout 180s） |
| STT / TTS | `FunAudioLLM/SenseVoiceSmall` · `FunAudioLLM/CosyVoice2-0.5B:anna`（mp3；AUDIO_BASE 由 chat base 截尾推导） |

- **chat**：无 key 直接回 FALLBACK_LINES 随机卖萌文案 4 条（「（伸了个懒腰）你回来啦！」等）；有 key 按模型链逐个试（timeout 120s）；json_mode 加 `response_format: json_object` 走协议层约束解码（小模型自由生成 JSON 会退化成重复吐 `}`）。全链失败仍回卖萌文案——**demo 永不硬失败**。
- **失败必须留痕**：每次失败打 `[llm] {model} 调用失败 → {异常类型}: {响应前 200 字}`——注释原话：之前静默 continue，「现场只看到宠物答非所问却查不出原因」；chat_json 解析失败同样打印原话前 200 字，区分「没调通」与「调通了但格式崩」。
- **_parse_json**：剥 ```json fence → 截首个 { 到末个 } → json.loads 失败再 `_repair_json`。
- **_repair_json 括号栈修复**：遇不匹配闭合符先补栈顶欠的、末尾补齐剩余；**字符串内括号不计入**（否则台词里的「（笑）」会把栈算歪）；最后正则去尾逗号。点名针对 7B 模型常写出 `[{"a":1},{"b":2]` 这种残缺 JSON。

### 5.7 skills_runtime.py 技能运行时（220 行）

- **发现/加载**：`load_defs()` 每次调用全量 glob `backend/skills/*/skill.json` 建索引——**无缓存、无注册表**：新目录落盘立即可用（skill-forge 即时生效靠这点）；代价是每次 invoke 都全量读盘
- **定义契约**：skill.json：`def_id/name/emoji/category?/description/kind("prompt"|"module")/source_repo/inputs/output{type:"markdown"}/cta/capabilities?`；inputs 类型只允许 text/select/date/time/image
- **kind=prompt**：读目录 prompt.md，`_fill` 把 {key} 占位符替换为输入值（空显示「（未提供）」）作 system prompt，user 固定「请按输出格式完成任务。」，max_tokens=1600、temp=0.8
- **kind=module**：查 IMPL 注册表——只有两项：`{"heytea-poster": _run_heytea, "skill-forge": _run_skill_forge}`
- **统一输出**：**markdown 字符串**；生成图经 save_artifact 编成 data URL 内嵌（不落盘不建行）；invoke 成功后写 Memory(kind="skill") + touch

### 5.8 六个技能全景

| 技能 | kind | 功能与 prompt 策略 |
| --- | --- | --- |
| 🧋 heytea-poster 喜茶风海报 | module | 三阶段多模态：①VL 读照片（主角物/氛围/俏皮联想）→ ②chat_json 出 ≤2 个海报概念（image_prompt 必含 vertical 3:4、真实物品锚点、黑线小人 micro workers、歪扭儿童手写标题）→ ③逐概念出图，失败降级「附 prompt 手动生成」。风格铁律：禁喜茶 logo/品牌关联。运行时只读 20 行浓缩 prompt_generate.md；SKILL.md/style-guide.md/lettering-guide.md 共 700+ 行仅移植参考 |
| 🔮 vedic-astro 吠陀占星 | prompt | KN Rao 体系：Destiny System Architect 人设；「绝对客观，拒绝谄媚」「同样的盘面必须给同样结论」；声明 Sidereal 恒星制 + Lahiri 岁差的无历表近似排盘；按 focus 走宫位诊断 + Vimshottari Dasha；固定五节输出 ≤500 字。1146 行原始 SKILL.md 未接运行时 |
| 🛠️ skill-forge 技能锻造 | module | **创造 skill 的元技能**：LLM 当「技能架构师」出蓝图（slug/name/emoji/inputs/cta/workflow/capabilities）→ 服务端硬清洗（slug 白名单、def_id=custom-{slug}、撞名追加 -2/-3、inputs 逐字段校验）→ 实写磁盘 skill.json + prompt.md（source_repo="forged-in-app"）→ 装配给 agent 并自动补发 skill-forge 本身。产物可被广场互学机制传播 |
| 🌿 custom-daily-mood-poem | prompt | 锻造产物：心情 select + 备注 → 「温柔的心灵诗人」出两节（今日心情 / 治愈短诗 2-4 句每句 5-7 字） |
| 📚 custom-daily-reading-log | prompt | 锻造产物：书名 + 摘抄 + 日期 → 「本月阅读清单」「精彩摘抄集锦」 |
| 📊 custom-mood-weekly-report | prompt | 锻造产物：日期 + 心情 + 备注 → 三节（情绪概览 / 变化趋势 / 建议与反思） |

> ⚠️ **无状态技能与「伪长期记忆」的落差：**心情周报/读书摘抄的 prompt 承诺「收集过去 7 天数据」「月末汇总」，但 prompt 类技能每次调用无历史注入——**聚合能力只是 prompt 文案，未在代码中实现**。种子默认装配 `DEFAULT_SKILL_DEF_IDS = ("heytea-poster", "vedic-astro")`；sync_default_skills() 每次启动把磁盘最新 manifest 刷进库，技能定义热更新后前端表单跟着变。

> ⚠️ **「一切皆有兜底」全景清单：**LLM 全链失败 → 卖萌文案 · chat_json 失败 → 预置事件/默认人设 · VL 分析失败仍出海报概念 · 出图失败 → 附 prompt 手动生成 · 配对 score 标度纠偏 + 字符串容忍 · speaker 逐层放宽「宁可归错人，也好过整段台词消失」 · pets job 崩溃残留自动标 failed 可重试 · 台词/标题/摘要全部服务端二次截断（不信任模型遵守字数）。


---

## 6. 手机端 · 应用骨架
> MOBILE APP CORE · React 18 + Vite + Tailwind v4 · App.tsx 8000 行 · 状态机导航 · PairScreen 配对流

手机端是 ForkWorld 的 PWA（页面标题「Agent 世界 · ForkWorld」），承担五条主线玩法：**拍照捕获物件生成 Agent**（Capture 四步流）、**经营三个主题世界**、**广场社交与技能学习/锻造**、**合影配对**（PairScreen 二维码 + 摊位镜头识别）、**T5-E1 数字孪生与 Injective 链上广场**。包名 `@figma/my-make-file` 仍是 Figma Make 导出痕迹。

### 6.1 技术栈与精确版本

| 层 | 依赖（package.json 照抄） |
| --- | --- |
| 核心 | React 18.3.1 · react-dom 18.3.1 · Vite 6.3.5（pnpm overrides 锁死）· TypeScript 5.6 strict · @vitejs/plugin-react 4.7.0 |
| 样式 | Tailwind 4.1.12 + @tailwindcss/vite + tw-animate-css 1.3.8 · CVA 0.7.1 · clsx · tailwind-merge |
| 组件 | MUI 7.3.5 + Emotion 11.14 · 全套 Radix UI primitives（24 个包）· lucide-react 0.487.0 |
| 动效 | motion 12.23.24（motion.div / AnimatePresence） |
| 链上 | viem ~2.47.6 · solc ^0.8.36（部署脚本编译用） |
| 其他 | sharp ^0.35.3 · canvas-confetti · recharts · sonner（Figma Make 遗留）；**react-router 7.13.0 声明了但全 src 无一处 import** |
| 脚本 | `dev` = node server/dev-all.mjs（前后端同起）· `frontend` = 纯 vite · `compile/deploy/verify:injective` |

### 6.2 启动序列与 PWA

```
const minimumDisplay = new Promise(r => setTimeout(r, 5000));   // splash 至少亮 5s
const networkReady = Promise.race([
  fetch(`${API_BASE}/health`, { cache: "no-store" }).then(r => r.ok),
  new Promise(r => setTimeout(() => r(false), 1800)),              // 1.8s 探测超时
]).catch(() => false);
// 两者齐备 → 文案改「世界已连接 / 以本地模式进入」→ 280ms 后 is-leaving → 420ms 后移除节点
```

- **像素 splash**（index.html 内联）：z-index 99999 固定定位，像素字体品牌「Agent Land / 我的智能体世界」+ Dotti 跑入动画，全程 `steps()` 帧动画模拟像素感；8 秒兜底强制淡出；尊重 prefers-reduced-motion。
- **PWA**：生产注册 `/sw.js` 并 update()；controllerchange 时用 sessionStorage key `forkworld.pwaReloaded.v3` 保证只 reload 一次，防无限刷新循环。图标全套（120→1024 + maskable 三张）。
- **真实踩坑（main.tsx:14-15 注释）**：splash 曾写死 8787（已废弃的 Node 端口），「导致后端明明在跑，开屏也永远显示『以本地模式进入』」。

### 6.3 状态管理：无路由库的状态机（App.tsx:7552）

**无路由库、无 context、无 reducer**——整站状态集中在 `App()` 的一组 useState，子页面靠 props 下传 + 回调上抛：

| 状态维度 | 取值 |
| --- | --- |
| `bottomTab` | home \| capture \| gallery（底部三 tab） |
| `homeSub` | worldDock \| everyday \| stardom \| future |
| `homeView` | scene \| civilization \| skills \| plaza \| chainPlaza（HomeTopTabs 五格） |
| `captureSub` | camera \| extract \| lineArt \| bringToLife（Capture 四步流） |
| `gallerySub` | agents \| objects \| identity \| chain \| device |
| `detailScreen` | Screen \| null（覆盖层：motionPreview / placeInWorld / pairQR） |

- `Screen` 联合类型 14 个值；`navigate()`（App.tsx:7675-7694）是把 Screen 翻译成状态组合的大 if 链；页面切换统一 `AnimatePresence mode="wait"` + x 方向 10~12px 位移。
- **localStorage 三 key**：`forkworld-existing-agent-settings-v1`（角色草稿，含旧英文文案自动迁移）· `forkworld-agent-skill-loadouts-v2`（技能装载，v2 改后端数字 id，「没有记录 = 默认全部装载」）· `fw_pair_dismissed`（已看过的 pair_id）。全部 try/catch。
- **模块级 agent 明细缓存**（App.tsx:5882-5907）：`AGENT_DETAIL_TTL_MS = 30_000` + inflight 单飞去重 + 改名/删除后主动失效。动机（注释原话）：「GET /api/agents 不返回记忆/技能条数，只能逐个打 GET /api/agents/{id}……缓存一份避免每次切标签重打 11 个请求」。

### 6.4 页面清单与导航流

| 区域 | 页面与功能 |
| --- | --- |
| **WorldDock 首页** | Caveat 大标题 · 统计行「N 位智能体 · N 种 skills · N 段记忆 · N 位访客」（全部后端真实聚合）· 编年史入口卡 · **「合影配对」入口卡**（→ pairQR）· World Residents 横滑卡（mood≥60 绿/≥35 黄/红状态点）· 三张世界卡 H04/H12/H20 · 「捕获新物件」 |
| **三个主题世界** | 世界 key fitness/learning/maker ↔ 后端 location vitality-gym-town/learning-commons/maker-harbor（THEMED_WORLD_LOCATION 映射）；BuildPalette 摆放素材 · worldConverse 一键对谈（≥2 居民开放）· diary 日记 · 点居民弹 AgentProfileSheet |
| **Capture 四步流** | CaptureScreen（暗色取景框 + 扫描线，petApi.submit → waitForPet 轮询，六阶段中文 stageLabel）→ ExtractScreen（原图 vs 透明 PNG 对比，**三选一世界后 register 直接写后端 DB**）→ LineArtScreen → BringToLifeScreen → identity 编辑器 → motionPreview → placeInWorld → patchAgent 写回并跳对应世界 |
| **Agents 目录页** | AgentsDirectoryScreen：全量档案 + 技能就地改名/删除（main 分支新增，已接后端） |
| **Skills 成长档案** | AgentGrowthScreen：agent 选择条（LV 徽章）· 档案卡（人格引言/特质标签）· SELF EVOLUTION 进度条 · MEMORY/BONDS/SKILLS 三统计 · SKILL DECK 能力卡组（可加载/卸载）· SupervisedTrainingConsole 实时姿态训练 |
| **Plaza** | PlazaScreen：square/agents/skills 三页签 + Skill Forge 锻造台 |
| **Gallery 图鉴** | AgentArchiveTabs 四格：Agents（我的 agent 网格 + 图鉴模板「复制一只」adoptTemplate）· Objects（blockcraft/绣湖/Pentiment/中世纪四种环境素材）· Chain（ERC-8004 身份/预算/许可证）· Device（Esp32Screen T5-E1 数字孪生） |
| **Detail 覆盖层** | motionPreview · placeInWorld · pairQR，顶部统一「‹ 返回」条 |

### 6.5 PairScreen 配对流程（PairScreen.tsx · 224 行 · 主链路）

玩法（文件头注释照抄）：「在这里调出自己 agent 的二维码，和朋友一起举到摊位的 Link 2 Pro 镜头前；识别服务配对成功后，本页 2 秒内自动翻转为结果页（契合度 + 相遇对话 + 羁绊）」。

PairResult 类型：`{pair_id, ts?, agents[{id,name,image?}], lines[{agent_id,name,image?,text}], resonance{score,reason,topic}, learned?{learner,teacher,skill}, bond?{pair_count,is_new}}`。无 agent 时引导「先去 Capture 用镜头捕获一只随身物品伙伴」。

### 6.6 API 封装层 → 后端路由对照

> ⚠️ **API_BASE 按 hostname 推导——实战换来的设计**（apiBase.ts 注释照抄）：「手机扫码打开页面时，127.0.0.1 指向手机自己，所有请求必然失败；场馆 WiFi 会不定期重新分配 IP（2026-07-25 凌晨就换过一次），写死局域网 IP 同样会失效」。最终：`API_BASE = VITE_WORLD_API_URL || <protocol>//<location.hostname>:8000/api`；生产为 `/api`（nginx 反代）。

| 函数 | 路由 | 函数 | 路由 |
| --- | --- | --- | --- |
| `agents(ownerId?)` | GET /agents | `templates()` | GET /templates |
| `agent(id)` | GET /agents/{id} | `adoptTemplate(tid,name?)` | POST /templates/{id}/adopt |
| `patchAgent(id,patch)` | PATCH /agents/{id} | `plazaSkills() / allSkills()` | GET /skills[?location=plaza] |
| `chat(id,text)` | POST /agents/{id}/chat | `learn(sid,learnerId?)` | POST /plaza/learn |
| `dispatch(id,loc\|"home")` | POST /agents/{id}/dispatch | `forge(prompt,agentId?)` | POST /skills/forge |
| `plazaAgents()` | GET /plaza | `invokeSkill(aid,sid,inputs)` | POST /agents/{id}/skills/{sid}/invoke |
| `plazaConverse()` | POST /plaza/converse | `editSkill(aid,sid,patch)` | PATCH /agents/{id}/skills/{sid} |
| `worldConverse(loc?)` | POST /world/converse | `deleteSkill(aid,sid)` | DELETE /agents/{id}/skills/{sid} |
| `diary(text,loc?)` | POST /diary |   |

| 函数 | 说明 |
| --- | --- |
| `submit(file, name?)` | POST /pets：原始字节 + X-File-Name/X-Pet-Name 头（encodeURIComponent） |
| `waitForPet` | 最多 800 次 × 750ms ≈ 10 分钟轮询；ready 即 localize（三图 fetch 成 Blob URL），failed 抛错；注释强调「不在这里建档：用户在 Extract 页选世界后再 register」 |
| `register(id, location)` | POST /pets/{id}/register，写后端 DB 建档 |
| `release(id)` | DELETE /pets/{id}，`keepalive:true` 且静默吞错——页面关闭也能清理服务端 job |

绕过封装层的两处裸 fetch：Esp32Screen 的 `POST /agents/{id}/voice_chat`（MediaRecorder 录 voice.webm，回包 base64 转 Audio 播放）；SupervisedTrainingConsole 走训练服务（见第 11 章）。`worldApi`（旧 Node 引擎契约）只被未接线的 CivilizationChronicle 引用，`useWorldEvolution` 是 App.tsx 的未使用 import。

### 6.7 server/ 目录：已废弃的 Node 世界引擎（架构参考）

> ⚠️ **README 开篇警告（照抄）：**「⚠️ 非主线：Demo 使用的后端是 backend/（FastAPI + SQLite）。这套 Node 世界引擎仅作架构参考保留，功能与数据模型更完整（reflections/relationships/personalityVersion），但未接入手机 UI，其 /api/agents/:id/chat 也只回固定模板、不调用 LLM。**请勿与 FastAPI 版混用/混讲。**」

- **五层架构**：Persona（稳定驱动力/价值观/声线）· Memory（有界 episodic + 显式 visitor 记忆）· Relationships（有向 affinity/trust）· Simulation（轮次调度/事件/反思）· Civilization（纪元/机构/正史）。MiroFish 仅作参考不 import。
- **运行**：127.0.0.1:8787，tick 12s，状态原子写入 world-state.json（当前 tick 4569 · day 96 · era "The Living Archive" · 12 agents · 120 events）；默认叙事生成器是确定性本地实现（WORLD_LLM_ENABLED=false 安全默认）。
- **选型记录**：阿里云 SegmentCommonImage 官方契约不支持卡通图故弃用；Bria 去背是确定性生产路径；「the backend never presents a demo sprite as if it were generated from the user's photo」。

### 6.8 设计系统（token 全录）

> ⚠️ **「不编造数据」原则写进注释：**特质标签「直接切真实的 trait 文案，不编造『专注/耐心/安全优先』这类假标签」；成长统计「全部只吃后端真实条数：记忆表 + 技能表，没有任何写死的数字」——等级 = `1+⌊memories/20⌋+skillCount`、进化度 = `min(96, min(45,⌊mem×0.3⌉)+min(25,bonds×5)+min(26,runnable×13))`、BONDS 取 kind="pair" 的记忆条数；技能卡进度条画「定义完整度」四项可查证检查而非凭空百分比。

> ⚠️ **死代码与历史地层（合并史的真实痕迹）：**react-router 依赖未使用 · BottomNav（5 tab 版）定义后从未使用（实际渲染 App 内 3 tab）· CivilizationChronicle.tsx 无任何 import · useWorldEvolution 未使用 import · DNA/三个旧场景 SVG 与新 ThemedWorldScenes 并存 · Extract 页的擦除/裁剪/旋转按钮与 LineArt 页的进度条是**纯装饰 UI**（无实际图像处理逻辑）· 多处「codex 生产站回补」注释。


---

## 7. 前端技术架构
> FRONTEND ARCHITECTURE · React 18·TypeScript·Vite 6·Tailwind v4·EIP-1193

### 7.1 概述与技术栈

Agent Land 前端是一套以移动端为核心的 React 单页应用。以下主流程已经读取或写入 FastAPI：用户 Agent 列表/身份/位置/记忆/Skill、世界状态/事件/文明演化、Agent 对话、照片生成异步任务、Skill 学习/锻造、二维码配对、语音对话。

#### 技术栈

| 层级 | 技术 |
| --- | --- |
| UI 框架 | React 18 + TypeScript 5.6 |
| 构建工具 | Vite 6 |
| 样式 | Tailwind CSS 4、全局 CSS |
| 动画 | Motion、CSS Animation、requestAnimationFrame |
| 链上通信 | viem、EIP-1193 Wallet Provider |
| PWA | Web App Manifest、Service Worker |

### 7.2 前端设计原则

- **后端数据库是业务事实来源**：Agent、Memory、Skill 和世界状态优先从 FastAPI 获取
- **美术资产由前端控制**：场景底图、建筑、角色 Sprite 保留在前端资源目录
- **实时感由前端编排**：对话逐句播放、居民游荡、地图镜头由浏览器负责
- **外部能力使用适配器隔离**：FastAPI、监督训练服务与 Injective 分别通过独立 Adapter 接入

### 7.3 目录与模块

| 文件或目录 | 职责 |
| --- | --- |
| `App.tsx` | App Shell、页面状态路由（8000 行） |
| `apiBase.ts` | FastAPI 根地址推导 |
| `backendApi.ts` | Agent、Memory、Plaza、Skill 业务 API |
| `worldApi.ts` | 世界状态与 Evolution 控制 API |
| `petApi.ts` | 照片生成 Agent 异步任务客户端 |
| `ThemedWorldScenes.tsx` | 三个主题世界、居民运动、碰撞 |
| `ConcentricPlazaMap.tsx` | Plaza 大地图、房屋热区、镜头控制 |
| `ChainPlazaScreen.tsx` | 链上 Skill 市场 UI |
| `chainPlazaAdapter.ts` | Injective 读链、钱包签名 |
| `supervisedTrainingSkill.ts` | 健身监督运行时适配器 |
| `sw.js` | PWA Shell 缓存与离线导航 |

### 7.4 前后端职责边界

| 能力 | 前端职责 | 后端/链上职责 |
| --- | --- | --- |
| Agent 档案 | 展示、编辑表单 | ID、Owner、Profile、Memory 持久化 |
| 世界演化 | 轮询、事件卡片 | Tick、事件生成、状态持久化 |
| 主题世界 | 建筑与角色渲染、移动、避障 | 对话内容、日记与学习记录 |
| Plaza | 地图镜头、房屋热区 | Plaza Agent、Skill 目录 |
| Agent 生成 | 文件选择、进度、预览 | 图片生成、去背、Agent 建档 |
| Skill Forge | Trace 动画 | Manifest 生成、数据库绑定 |
| 链上 Skill | 市场、钱包 UI | Injective 合约与交易确认 |

### 7.5 启动流程

```
sequenceDiagram
    participant Browser as 浏览器
    participant Main as main.tsx
    participant API as FastAPI
    participant App as React App

    Browser->>Main: 加载 index.html
    Main->>App: createRoot().render()
    Main->>API: GET /api/health
    Main->>Main: 保证开屏至少展示 5 秒
    alt 后端可用
        Main-->>Browser: 世界已连接
    else 后端超时
        Main-->>Browser: 本地模式就绪
    end
```

### 7.6 导航模型

**底部导航固定为三项：**

| Tab | 状态值 | 主要内容 |
| --- | --- | --- |
| Home | `home` | Scene、Agents、Skills、Plaza、链上广场 |
| Capture | `capture` | 拍照、提取、线稿、赋予生命 |
| Inventory | `gallery` | Agent、物件、身份、链、设备 |

**Home 内部两层状态：**

```
homeSub  = worldDock | everyday | stardom | future
homeView = scene | civilization | skills | plaza | chainPlaza
```

### 7.7 Scene 与主题世界

**三个固定世界：**

| 世界 | 建筑 | 内容主题 | 视觉角色 |
| --- | --- | --- | --- |
| Vitality Gym Town | Pulse Gym | 动作质量、训练节奏 | 日常精灵、Dotti |
| Learning Commons | Open School | 学习方法、同伴教学 | 方块风角色 |
| Maker Harbor | Maker Hall | 发明设计、修复维护 | 绣湖/Pentiment 风 |

#### 居民运动系统

主题世界的居民运动由浏览器本地计算（requestAnimationFrame），避障来自真实 DOM 元素的 getBoundingClientRect()。对话每 4.2 秒切换一次，切换前先隐藏 260ms。

#### 访客策略

- 移动速度更慢，只在初始点附近小范围活动
- 按定时器轮流出现和消失
- 同一时间只展示一个可见访客
- 来自其他世界的 Agent 可以串门，但不会大范围乱窜

### 7.8 Plaza 大地图

逻辑舞台尺寸：3344 × 1882，缩放范围 0.22–2.2，移动端默认 0.31。59 个房屋热区坐标来自真实屋顶位置，不是抽象网格。三个重点房与 Scene 双向连接：H04 → Vitality Gym、H12 → Learning Commons、H20 → Maker Harbor。

### 7.9 Skill 系统

**三种数据来源（必须区分）：**

| 来源 | 用途 | 是否事实数据 |
| --- | --- | --- |
| `plazaSkills.ts` | 预设说明书、视觉卡片 | 静态展示数据 |
| FastAPI `/api/skills` | Agent 实际持有和可执行 | 数据库事实 |
| Injective 合约 | 链上发布、定价、购买 | 链上事实 |

### 7.10 Injective 链上广场

Network: Injective EVM Testnet，Chain ID: 1439。前端连接两个合约：Agent Skill Market + ERC-8004 Identity Registry。钱包连接走 EIP-1193，会话签名不发送交易也不扣款。

#### 购买状态机

```
idle → quoting → paying → downloading → verifying → installed
```

成功交易 Receipt 保存在 localStorage（`agentland-chain-plaza-receipts-v2`），清除浏览器数据后会丢失。

### 7.11 二维码配对

前端每 2 秒轮询 `GET /api/pair/latest/{agent_id}`，只接受 120 秒内新配对。已看过的 pair_id 保存在 localStorage（`fw_pair_dismissed`），同一浏览器不重复弹出。成功时调用设备振动 API。

### 7.12 PWA 与响应式

- **PWA**：Service Worker 缓存 App Shell，/api/ 与 /training-api/ 不缓存
- **响应式**：桌面端以手机壳形式展示 390×780 Demo；窄屏设备通过媒体查询适配
- **可访问性**：aria-label、键盘焦点、方向键缩放、prefers-reduced-motion、16px 防 iOS 放大
- **美术资源**：world/plaza、world/pet-agents、world/style-skills/{blockcraft,lake-mystery,pentiment}

### 7.13 工程亮点与坑

- **App.tsx 8000 行单体**：建议按领域拆分
- **React State 手动路由**：已安装 react-router 但未使用，刷新页面不保留状态
- **ME_USER_ID = 1**：多用户登录体系尚未进入前端身份层
- **API 健壮性不足**：多数请求无取消、超时、退避机制
- **类型检查**：vite build ≠ tsc --noEmit，CI 应增加独立 typecheck
- **自动化测试缺失**：建议增加 Vitest 与 E2E
- **首包体积**：构建存在大于 500kB Chunk，需代码分割
- **localStorage 滥用**：Agent 编辑草稿、Skill 装载偏好等应逐步迁移到后端
- **链上安装状态**：Receipt 只存浏览器，增加服务端索引或链上 License 查询恢复

---

## 8. 练了么 · 健身教练 Skill
> LIAN LE MA SKILL · RTMPose·ST-GCN·动作识别·实时纠错·混合智能架构

### 8.1 Skill 定位与设计边界

"练了么"不再被定义为一个必须独立运行的完整 App，而被定义为**一组可由 Agent 调度的健身教练能力**（Skill ID: `lian-le-ma`）。

#### 核心能力

- 接收摄像头、视频文件或图像帧
- 提取人体二维姿态关键点（RTMPose，COCO 17 点）
- 基于时序模型（ST-GCN）识别用户正在进行的动作
- 基于确定性生物力学规则分析动作阶段与常见错误
- 统计次数、动作状态和训练质量
- 返回结构化分析结果
- 由宿主 Agent 将结构化结果转化为对话、语音提示、训练报告

#### 混合智能架构（安全红线）

| 责任方 | 负责内容 | 禁止事项 |
| --- | --- | --- |
| 模型 | 姿态识别、动作分类 | 不生成动作分数、医疗结论 |
| 确定性规则 | 动作阶段、次数统计、标准度与错误类型 | 不凭空推断 |
| Agent/LLM | 意图理解、训练编排、自然语言表达 | 不做生物力学判断 |

### 8.2 技术资产与模型

#### 现有资产复用

| 层级 | 当前实现 | Skill 化角色 |
| --- | --- | --- |
| 姿态估计 | RTMPose/RTMO ONNX，COCO 17 点 | `PoseEstimator` |
| 动作识别 | ST-GCN 时空图卷积 | `ActionRecognizer` |
| 实时纠错 | `live_coach.py` 角度/距离/阶段规则 | `LiveCoachEngine` |
| 会话管理 | `LiveCoachSessionStore` | `SkillSessionManager` |
| 推理适配 | `fitness_infer.py` | 权重加载与 48 帧滑窗推理 |

#### 当前动作模型（11 类）

- `other` / `squats`（深蹲）/ `lunges`（弓步）/ `pushups`（俯卧撑）
- `dumbbell_shoulder_press`（哑铃肩推）/ `dumbbell_rows`（哑铃划船）
- `situps`（仰卧起坐）/ `tricep_extensions`（肱三头屈伸）
- `bicep_curls`（二头弯举）/ `lateral_shoulder_raises`（侧平举）
- `jumping_jacks`（开合跳）

#### 模型输入规格

```
# ST-GCN 输入张量
(N, C, T, V) = (批次, 2, 48, 17)
  C = 2: 二维坐标 x, y
  T = 48: 连续 48 个姿态帧
  V = 17: COCO 风格人体关节

# 推荐权重
model/mmfit_pose11cls_stride48_best.pth
验证准确率: ~93.15%
```

### 8.3 Skill 化目标架构

```
用户 / 摄像头 / 视频文件
          │
          ▼
宿主 Agent
  ├─ 理解训练意图
  ├─ 检查 Skill 是否就绪
  ├─ 选择动作与训练模式
  └─ 调用 lian-le-ma Skill
          │
          ▼
练了么 Skill Runtime
  ├─ ModelRegistry：定位并验证权重
  ├─ PoseEstimator：图像 → 17点关键点
  ├─ ActionRecognizer：48帧 → 动作分类
  ├─ LiveCoachEngine：阶段、次数、纠错
  ├─ SessionManager：训练会话状态
  └─ ResultContract：返回结构化结果
          │
          ▼
宿主 Agent
  ├─ 实时文字/语音反馈
  ├─ 调整训练节奏
  ├─ 生成训练总结
  └─ 必要时给出安全提醒
```

#### 推荐 Skill 目录结构

```
lian-le-ma/
├── SKILL.md                    # Skill 描述与调用规范
├── pyproject.toml
├── requirements.txt
├── config/
│   ├── default.yaml            # 默认配置
│   ├── exercises.yaml          # 动作定义与规则
│   └── model-registry.yaml     # 模型注册表
├── scripts/
│   ├── doctor.py               # 环境检查
│   ├── prepare_dataset.py      # 数据准备
│   ├── train_model.py          # 模型训练
│   ├── evaluate_model.py       # 模型评估
│   ├── register_model.py       # 模型注册
│   └── run_skill_server.py     # Skill 服务
├── runtime/
│   ├── skill.py                # Skill 主入口
│   ├── model_registry.py       # 权重路径解析
│   ├── pose_estimator.py       # RTMPose 推理
│   ├── action_recognizer.py    # ST-GCN 推理
│   ├── live_coach.py           # 实时纠错规则
│   ├── session_manager.py      # 会话状态
│   └── contracts.py            # JSON Schema
├── models/
│   ├── pose/                   # ONNX 姿态模型
│   └── action/active/          # 活动动作模型
│       ├── best.pth
│       ├── manifest.json
│       ├── label_map.json
│       └── metrics.json
└── tests/
```

### 8.4 模型生命周期管理

#### 五阶段生命周期

| 阶段 | 说明 |
| --- | --- |
| **Provisioning** | 首次安装、缺少权重或明确要求升级时训练 |
| **Registration** | 验证最佳权重并注册为活动模型 |
| **Warm-up** | 用户调用 Skill 前加载模型并执行一次空推理 |
| **Inference** | 每次训练会话复用已加载模型 |
| **Retraining** | 数据、动作类别或摄像头域发生变化时重新训练 |

#### Agent 前置检查（doctor）

宿主 Agent 在调用 Skill 前必须执行：

```
python scripts/doctor.py --config config/default.yaml
```

检查项：Python 与依赖版本、PyTorch/ONNX Runtime 可用性、CUDA/MPS/CPU 推理能力、姿态模型哈希、动作模型类别数一致性、输入张量形状 `(2, 48, 17)`、摄像头可用性、活动模型最低验收指标。

#### Bootstrap 模型（仅用于技术验证）

```
# 生成四动作合成数据
python src/train.py \
  --generate-bootstrap-fitness-data \
  --bootstrap-output-dir data/prepared/bootstrap-4cls \
  --bootstrap-samples-per-class 64 \
  --bootstrap-frames 48
```

#### 固定相机再训练

当采集设备从手机摄像头切换到影石 Link 2 Pro 固定相机后，建议建立摄像头域数据集：

- 固定分辨率、帧率、焦距
- 关闭自动追踪和云台移动
- 覆盖不同身高体型、光照条件、衣着遮挡
- 包括正确动作与典型错误动作

### 8.5 Agent 调用协议

#### 核心工具集

| 工具 | 说明 |
| --- | --- |
| `fitness_doctor` | 检查模型、设备与环境 |
| `fitness_prepare_model` | 准备、训练或注册模型 |
| `fitness_start_session` | 创建训练会话 |
| `fitness_analyze_frame` | 分析单帧或推进实时会话 |
| `fitness_analyze_video` | 分析视频文件 |
| `fitness_stop_session` | 停止训练并生成结构化总结 |
| `fitness_list_exercises` | 列出动作及纠错能力等级 |

#### 启动会话

```
// 请求
{
  "exercise": "squats",
  "mode": "auto",
  "input_source": {
    "type": "camera",
    "device": "Insta360 Link 2 Pro",
    "profile": "fixed-1080p30"
  }
}

// 响应
{
  "session_id": "abc123",
  "exercise": "squats",
  "model_id": "lian-le-ma-action-mmfit-link2-v1",
  "coaching_level": "specialized",
  "camera_instruction": "请正对镜头站立，确保头部和双脚完整入镜。"
}
```

#### 实时分析结果

```
{
  "session_id": "abc123",
  "timestamp_ms": 1784995200123,
  "status": "conclusive",
  "person_visible": true,
  "exercise": "squats",
  "exercise_confidence": 0.94,
  "coaching_level": "specialized",
  "phase": "bottom",
  "rep_count": 8,
  "is_standard": false,
  "errors": [
    {
      "code": "squat_knees_out",
      "severity": 0.95,
      "cue": "膝盖向外打开，跟着脚尖方向走。"
    }
  ],
  "primary_cue": "膝盖向外打开，跟着脚尖方向走。",
  "speak_text": "膝盖向外打开，跟着脚尖方向走。"
}
```

#### 不确定结果（inconclusive）

当姿态不完整或置信度低时返回 `inconclusive`：

- 不增加次数
- 不累计错误
- 不给出动作是否标准的结论
- Agent 只反馈站位、光照或设备调整建议

### 8.6 动作阶段判定规则

#### 深蹲 / 弓步

- 判定依据：双侧膝角取 min
- 收缩（armed）条件：膝角 < 105° → `bottom`
- 伸展（复位）条件：膝角 > 150° → `ready`

#### 俯卧撑 / 哑铃划船 / 二头弯举 / 肱三头屈伸

- 判定依据：双侧肘角取平均
- 收缩（armed）条件：肘角 < 85°（pushups 为 100°）→ `contracted`
- 伸展（复位）条件：肘角 > 145° → `ready`

#### 哑铃肩推

- 判定依据：腕高于肩 + 肘角
- 收缩条件：腕在肩上方且肘角 > 145° → `top`
- 伸展条件：肘角 < 105° → `ready`

#### 侧平举

- 判定依据：`(腕y-肩y)/躯干高` 归一化偏移
- 收缩条件：偏移 < 0.2 → `top`
- 伸展条件：偏移 > 0.75 → `ready`

#### 开合跳

- 判定依据：踝间距/身体宽 + 腕是否举起
- 收缩条件：腕举起且踝距比 > 0.55 → `open`
- 伸展条件：腕放下且踝距比 < 0.35 → `ready`

#### 仰卧起坐（兜底规则）

- 判定依据：躯干高/全身高比例
- 收缩条件：比例 < 0.24 → `contracted`
- 伸展条件：比例 > 0.34 → `ready`

#### 计数状态机（滞回）

`contracted` 时置 `session.armed = True`；之后出现 `extended` 且 `armed` 才 `rep_count += 1`。**必须完成「收缩→伸展」完整闭环才记一次**。

### 8.7 固定相机适配规范

推荐使用影石 Link 2 Pro 作为固定 USB 摄像头：

#### 推荐参数

- 1920×1080 / 30fps 采集 / 15fps 姿态推理
- 固定焦距和视角，关闭 AI 跟踪和自动构图
- 动作中不移动云台，始终消费最新帧（积压时丢弃旧帧）

#### 站位建议

| 动作 | 推荐机位 |
| --- | --- |
| 深蹲、开合跳、肩推、弯举 | 正面 |
| 弓步 | 侧前方 30°–45° |
| 俯卧撑、仰卧起坐 | 正侧面、较低机位 |
| 哑铃划船 | 侧面或侧前方 |

#### 画面质量门禁

- `NO_PERSON`：无人入镜
- `PARTIAL_BODY`：关键点不完整
- `TOO_FAR` / `TOO_CLOSE`：距离不当
- `WRONG_VIEW`：角度错误
- `POSE_UNSTABLE`：姿态不稳定
- `READY`：允许动作识别、计数与纠错

### 8.8 安全、隐私与合规

#### 视频最小化

- 视频帧在本地内存中处理
- 不默认保存原始视频
- 只保存用户明确授权的训练记录
- 训练数据采集必须单独征得同意
- 日志不得包含 Base64 图像、原始视频或密钥

#### 健康信息免责

```
本 Skill 的动作反馈仅供一般健身参考，不构成医疗诊断或治疗建议。
如出现疼痛、眩晕、呼吸困难或其他异常，请立即停止训练并寻求专业帮助。
```

#### 模型溯源

每个活动模型必须在 `manifest.json` 中记录：数据集名称与版本、数据授权状态、模型结构、类别映射、评估指标、训练日期、摄像头域、代码版本、权重哈希。

### 8.9 工程亮点与坑

- **监督纠错当前是半个实现**：代码里唯一的错误码是 `no_person`；检测到人之后无条件返回 `status_color: "good"`、空 errors。姿态偏差纠错为契约预留。
- **单 worker 单线程 + 双锁**：gunicorn `--workers 1 --threads 1`，`pose_lock` 串行推理，`sessions_lock` 保护会话字典。
- **rtmlib 用 --no-deps 安装**：防止 pip 连带装上桌面版 OpenCV，运行时统一用 `opencv-python-headless`。
- **模型文件不进 Git**：README 记录 SHA-256，部署时本地校验后手动上传到 `/opt/agentland-training/models/`。
- **短音频跳过**：`<300ms` 的音频（板子开机探活 / 误触）直接回 120ms 静音。
- **situps 没有专属规则**：落进躯干/身高比例兜底分支，phase 命名与其他动作不统一。
- **死字段**：`TrainingSession.last_feedback` 每次 evaluate 都赋值但没有任何路由读取它。

---

## 9. 生成流水线与 Capture
> GENERATION PIPELINE · 拍照→角色图·四步流·宠物孵化器·技能锻造炉

### 9.1 核心管线总览

ForkWorld 的「生成」分三条并行流水线，均由后端 `pets.py`（**宠物流水线**）和 `skills_runtime.py`（**技能运行时**）提供，手机端 `App.tsx` 是主要 UI 入口：

### 9.2 Capture 四步流（拍照生成 Agent）

*（图：图 7-1 · Capture 四步流水线：上传 → 绿幕风格化 → 本地色键去背 → LLM 人设注册——完整矢量图见 HTML 版）*

CaptureScreen 是手机端入口（`App.tsx:1086-1534`，~448 行），四步状态机 `CAPTURE_STEPS`：

#### LLM 视觉解析

`llm.py` 提供两条视觉路径（`llm.py:228-276, 283-321`）：

- **analyze_image()**：纯视觉，调 `openrouter/anthropic/claude-opus-4.5` 的 `image_url` content type，返回 JSON `{personality, appearance, first_memory}`
- **chat_with_image()**：多轮对话 + 视觉，保留前 10 条历史，支持继续追问

#### 角色图生成（pets.py）

后端 `POST /pets/photo-to-avatar`（`pets.py`）接收 base64 图像，调用 LLM image generation（默认 `openrouter/nano-banana`，512×512，透明底），成功后：

- 下载生成图 → Pillow 转 RGBA
- 调用 `llm.remove_background()`（基于 RMBG-2 模型或 PIL 阈值法）抠图
- 保存到 `storage/avatars/{agent_id}.png`
- 回传 URL 或 base64

### 9.3 宠物孵化器（文本描述生成 Agent）

孵化器是 Capture 的文本等价物（`App.tsx:1536-1658`），用户输入描述 → `llm.generate_agent_from_text()` → 结构化 Agent 设定 → `POST /agents`。后端 `llm.py` 的 `create_agent_from_description()` 构造完整 Agent 对象（name/race/personality/speech_style/avatar_prompt），LLM prompt 含前几个 DB Agent 作 few-shot 参考。

### 9.4 技能锻造炉（Skill 注册与执行）

`skills_runtime.py` 是技能系统的核心编排器（~500 行），职责：

- **Skill 加载**：扫描 `skills/*.py` 或 `skills/*/` 目录，读取 `SKILL_META`（id/name/version/description/input_schema/output_schema）
- **Skill 注册**：`POST /skills/register` → 写入 `skills` DB 表 + JSON Schema 校验
- **Skill 调用**：`POST /agents/{id}/skills/{skillId}/invoke` → 查 Agent 是否 mastered/learning → 调用 `skill.invoke(context)` → 记录调用历史
- **Skill 锻造**：`POST /skills/forge` → 本地 `llm.forge_skill()` 按模板生成新 Skill 代码 → 自动注册

#### 本地技能注册表（plazaSkills.ts）

手机端 `plazaSkills.ts`（155 行）是**纯静态注册表**，7 个 Skill 元数据 + 14 条 agent-技能绑定：

| Skill ID | 名称 | 绑定 Agent | 等级 |
| --- | --- | --- | --- |
| supervised-training | 监督训练 | dotti | mastered 98 |
| fitness-companion | 健身伙伴 | dotti | mastered |
| emotional-care | 情感关怀 | puck | mastered |
| visual-archive | 视觉档案 | atlas | learning 65 |
| route-cartography | 路线绘图 | miko | mastered |
| english-learning | 英语学习 | puck/noct | learning 72 |
| shared-chronicle | 共享编年 | ansel | mastered |


---

## 10. 硬件端与 QR 配对
> HARDWARE & PAIRING · T5AI LVGL 固件·Insta360 Link 2·二维码状态机·语音桥

### 10.1 T5AI-Board LVGL 固件（ville_native）

T5AI-Board（BK7258 主控 + 3.5″ 480×320 RGB565 / ILI9488 屏）跑的是离线 LVGL v9 原生应用，把 Reverie 生成式小镇的「回放画面」搬到硬件上。**整张地图 + 角色精灵 + 247 步轨迹全部离线烘焙成 C 数组编进固件**，上电即自播放，不联网、不接串口。

#### 固件架构（四文件分工）

| 文件 | 性质 | 大小/行数 | 职责 |
| --- | --- | --- | --- |
| `ville_native.c` | 手写 | 233 行 | 入口 `user_main()` → `__build_scene()` → 30fps 动画定时器 |
| `ville_map.c` | 生成 | 44,637 行 | 700×510 RGB565 位图 `ville_map_data[714000]` |
| `ville_sprites.c` | 生成 | 833 行 | 2 角色 × 4 方向 × 3 帧 = 24 个 ARGB8888 精灵 |
| `ville_track.c` | 生成 | 19 行 | 两角色 247 步轨迹 `track{x,y}_{0,1}[247]` |

#### 渲染机制

**不重绘，只平移**：相机不是画布 blit，而是 `lv_obj_set_pos(sg_map_img, -cam_x, -cam_y)` 平移整张地图对象，LVGL 合成器只重绘可见区。

#### 动画主循环（每 33ms ~30fps）

- **步进推进**：`sg_progress_num` 累加 TICK_MS，满 VILLE_STEP_MS(600ms) 换步
- **线性插值**：`px = x0 + (x1-x0)*progress/600`，tick 间平滑移动
- **朝向推导**：`__dir_from_delta(dx,dy)` 取坐标差主轴（|dx|≥|dy| 优先左右）
- **相机跟随 Klaus**：`cam_x = clamp(px[0]-scr_w/2, 0, MAP_W-scr_w)`
- **角色换帧**：走路帧 `(tick/WALK_FRAME_DIV)%3`，静止用 frame 1 站立帧

#### 素材生成管线（gen_ville_assets.py）

纯 Pillow 确定性转换，不用任何 AI 模型：

- **地图**：Tiled JSON → 10 个可见图层叠加 → 裁 agent 活动区 → 缩到 10px/tile → RGB565 字节流
- **精灵**：96×128 精灵表裁 32×32 → 缩到 10×10（NEAREST 保锐）→ ARGB8888
- **轨迹**：`master_movement.json` → tile 坐标转地图像素中心 → int16 数组

### 10.2 QR 合影配对系统（tools/qr_pair）

*（图：图 8-2 · 合影配对全链路：相机取流 → 双码同框判定 → 后端撮合 → Bond 落库 → 大屏与手机双通路回流——完整矢量图见 HTML 版）*

摊位现场的 QR 合影配对：两块宠物板（或手机）把各自 agent 的二维码举到 Insta360 Link 2 相机前，daemon.py 在同一画面解出两个码 → 状态机判定「稳定同框」→ `POST /api/pair` 调后端生成相遇记忆 → 结果通过 MJPEG 直播 + SSE 演出两条通路展示。

#### 三线程管线（daemon.py）

- **采集线程 Grabber**：满帧率读帧，只保留最新一帧（旧帧直接丢），`cond.wait_for(seq > last_seq)`
- **解码线程**：隔帧解码（DECODE_FPS=15，采集 30fps），喂 `PairFSM.feed()`
- **推流主循环**：镜像翻转 + 识别框标注 → JPEG quality 80 → `stream_server.set_frame()`

#### 解码器三级降级（decoder.py）

- **wechat+cnn**：`models/` 四文件齐全 → `cv2.wechat_qrcode_WeChatQRCode()`（推荐）
- **wechat**：无模型 → `cv2.wechat_qrcode_WeChatQRCode()`（传统管线）
- **opencv**：构造抛异常 → `cv2.QRCodeDetector().detectAndDecodeMulti`（兜底）

#### 配对状态机（PairFSM）

- 每个载荷的出现时间戳进 `deque`，滑动窗口 WINDOW_SEC=2.0s
- 窗口内出现 ≥ STABLE_FRAMES=3 次 → 「稳定在场」
- 稳定载荷 ≥ 2 → 取出现次数最多的两个触发 `PairEvent("pair", (a,b))`
- 同一对子冷却 PAIR_COOLDOWN_SEC=60s

#### 相机「假活」检测（capture.py）

**最大坑**：ffmpeg 能开流但设备不出新帧（靠 dup 补帧，管道里全是同一张图）。三层防御：

- 开流校验：连续 3 帧 `len({f.tobytes()}) > 1` 才算活
- 模式链回退：`探测模式 → 1920x1080@30 → 1280x720@30`，每档 3 帧测试
- 运行期看门狗：连续 45 帧逐字节相同判冻结 → `RuntimeError` → sleep 3s 整组重开

### 10.3 语音桥（tools/voice_bridge）

T5-E1 圆屏硬件（Dotti/豆豆）的语音对话桥。固件只会裸 TCP「发一段 PCM、收一段 PCM」，SiliconFlow API key 不能烧进固件，故在 Mac 侧架桥：

#### X-Reply 头技巧

回复文本 UTF-8 编码裁 500B → 按 latin-1 逐字节塞进 `X-Reply` 响应头 → 板子 `strstr` 拿到原文喂 LVGL 显示气泡。屏幕不再是写死占位文案。

#### UDP 设备发现

板子广播 `FORKWORLD?` → 桥回 `FORKWORLD!<IP>` 至固定端口 8392 + 源端口（双保险）。板子换网络不用重烧固件。


---

## 11. 大屏端 · 双版本演出
> BIGSCREEN DUAL · DOM 轻量版·Phaser 版·互访演出·灵魂连线·配对实况

### 11.1 两版大屏的分工

- 米白手绘风六环同心椭圆房区
- 132 个房屋热区（参数方程自动排布）
- 纯 DOM + CSS transform 平移缩放
- 📷 合影配对入口（iframe → :8700）
- 移动端共用同一入口
- the Ville 140×100 tile（4480×3200px）大地图
- Phaser 3.80.1 游戏引擎
- 使者（宠物形象）漫游 + 互访演出
- 灵魂连线 + 配对实况直播
- 手绘纸卡 UI overlay

两版共享 `js/shared/data.js` + `js/shared/tokens.js`，数据入口同为 `FW.loadData(".")`（后端不可达时回退 `data/worlds.json`）。

### 11.2 Phaser 版核心机制

#### 相机与巡航

- **相机**：`cam.setBounds(0,0,MAP_W,MAP_H)`，`fitCamera()` 框住所有世界分区包围盒（非整张空地图）
- **滚轮缩放**：以指针为中心，范围 `[minZoom(), 2.2*DPR]`
- **巡航状态机**：`CruiseState` 三态 manual/cruise/follow，**10 秒无操作自动入巡航**——逐世界 `cam.pan(anchor, 2600ms)` + zoomTo，驻留 5200ms，每圈全景 fit 一次
- **跟拍接管**：`visit:start` 切跟拍（速度 0.06），`visit:end` 回巡航

#### 配对实况演出（重点）

每 3 秒轮询 `GET /api/worlds` → `PairWatch` 差分 `pair_count` → 新羁绊入队 → `drainPairQueue` 串行开演：

- **镜头切会师点**：两世界 anchor 中点，`cam.pan(1400ms)` + zoomTo(0.85*DPR)
- **互喊认人气泡**：「📷 刚才镜头前的是 B！」
- **走到中点两侧**：`Promise.all` 同时 moveAlong，速度 230 px/s，到位后 setFlipX 面对面
- **冒爱心**：`spawnHearts(cx, cy, 8)`（❤️🧡💛💕 上浮淡出）
- **台词轮播**：前 3 条 bubbles 轮流说，每条 3300ms
- **结果揭晓**：灵魂连线亮起 + 再冒 12 颗爱心 + 「❤ 灵魂契合 N 分！」+ 双方起跳 tween（260ms yoyo×3）
- **结伴漫游**：`couple(ea, eb)`，从此 leader 选点、partner 并排走

#### 抢占机制（showEpoch）

不用取消令牌，只给每个使者单调递增 epoch：`playVisit` 在每个 await 后自查 `gone()` 静默退场，抢占方（配对实况）与被抢占方（历史演出）零耦合。

#### 行走引擎

不用 A*（EasyStar.js 存在但**未使用**，死代码），用 Chebyshev 逐格直线：

```
// data.js:44-54
FW.walkSteps = function(frm, to) {
  const path = []; let [x, y] = frm; const [tx, ty] = to;
  while (x !== tx || y !== ty) {
    x += x === tx ? 0 : (tx > x ? 1 : -1);
    y += y === ty ? 0 : (ty > y ? 1 : -1);
    path.push([x, y]);
  }
  return path;
};
```

与后端 `server/visit_to_master_movement.py` 的 `_walk_steps` 对齐。

#### 破缓存三板斧

- 素材 URL 加 `?v=Date.now()`（彻底绕过浏览器对旧坏图的缓存）
- API `cache:"no-store"`
- `worlds.json` 回退也带时间戳

### 11.3 轻量版六环房区（light_app.js）

- **房区排布**：`RINGS` 六环椭圆（rx:210→660, capacity:12→32），参数方程自动生成 132 个房屋热区
- **入住分配**：`ring = RINGS[i%6], slot = (i*3 + lap*5) % capacity` 绕环散布 + 撞位顺延
- **交互**：Pointer Events 拖拽平移、wheel 缩放（0.35–2.2×）、巡航按钮每 4500ms 自动下一栋
- **调试**：`?debugHotspots` 所有热区显示红色半透明底

### 11.4 数据流与对外接口

#### 数据流

- `GET /api/worlds`（每 3s 轮询）→ `PairWatch` 差分 → 配对实况 / 历史互访演出
- `data/worlds.json` 静态回退（与 `/api/worlds` 同构）
- `resonance.hardware_feedback.led_rgb` → 连线颜色（硬件端只读这个字段）

#### 对外接口

- **消费**：`GET {API_BASE}/api/worlds`、`GET {API_BASE}{w.image}`（宠物图）
- **入**：`http://{hostname}:8700/?embed=1`（qr_pair 识别大屏 iframe）
- **桥接**：`ForkWorldHouseBridge.enter({world, house})` → `CustomEvent("forkworld:enter-agent-world")`
- **URL 参数**：`?bg=1`（Phaser 版防挂起）、`?embed=1`（透传 qr_pair）、`?debugHotspots`

---

## 12. Injective 链上合约
> INJECTIVE CONTRACTS · AgentSkillMarket·ERC-8004 身份·EVM 测试网·viem 交互

### 12.1 链上模块定位

这是**真实链上交互，不是 mock**：用 viem（`~2.47.6`，动态 `import("viem")` 懒加载）直连 **Injective EVM Testnet**（chainId `1439`，hex `0x59f`）。手机端 `ChainPlazaScreen.tsx`（1135 行）是 Skill 市场 UI，`chainPlazaAdapter.ts`（803 行）是链交互核心。

### 12.2 合约地址与 ABI

| 合约 | 默认地址 | Env 覆盖 | 函数数 |
| --- | --- | --- | --- |
| `AgentSkillMarket` | `0xb9ccef65daa36db583c20556b4f9e91c6c43b0b4` | `VITE_INJECTIVE_MARKET_ADDRESS` | 9（5 view + 4 write） |
| `IdentityRegistry`（ERC-8004） | `0x8004A818BFB912233c491871b3d84c89A494BD9e` | `VITE_INJECTIVE_IDENTITY_REGISTRY` | 1（`ownerOf`） |

#### AgentSkillMarket ABI（9 个函数）

| View | Write |
| --- | --- |
| `listingCount()` → uint256
 `getListing(id)` → tuple( publisherAgentId, publisher, collaborator, skillKey, manifestRoot, priceWei, pricingMode, active, createdAt, name, summary, metadataURI )
 `callCount(listingId)` → uint256
 `hasLicense(buyerAgentId, listingId)` → bool
 `pendingRevenue(agentId)` → uint256 | `publishSkill(9 args)`
 `purchaseLicense(listingId, buyerAgentId)` payable
 `callSkill(listingId, buyerAgentId, requestHash)` payable
 `withdrawRevenue()` |

### 12.3 钱包连接与签名

`connectWallet()`（`chainPlazaAdapter.ts:585-620`）：

- 要求 `window.ethereum`（EIP-1193）
- `ensureInjectiveNetwork`：先 `wallet_switchEthereumChain`，错误码 4902 时 `wallet_addEthereumChain`
- `requestAddresses` → SIWE 风格登录签名（消息含 URI/Version/Chain ID/Nonce/Issued At）
- 签完用 viem `verifyMessage` 本地验签，`authenticated=true`
- 监听 `accountsChanged`/`chainChanged` 自动刷新

### 12.4 读链与写链

#### 读链（listSkills）

- 先 `listingCount`，再并行 `getListing(1..N)` + `callCount`
- `metadataURI` 是 `data:application/json,...` 内联 URI（`parseMetadataUri` 解出 slug/category/capabilities）
- `PRESENTATIONS` 表给 5 个已知 slug 配中文名/描述/色值/版本

#### 写链-购买（purchaseSkill）

- 阶段回调：`quoting → paying → downloading → verifying → installed`
- `per_call` 走 `callSkill(listingId, 0n, keccak256(toBytes(`::`)))`
- `license` 走 `purchaseLicense(listingId, 0n)`
- **注意：buyerAgentId 参数硬编码传 0n**——「安装到哪个 Agent」只是前端概念
- downloading/verifying 两段是 320ms 装饰性延时，Manifest 校验未真实发生

#### 写链-发布（publishSkill）

- 先 `ownerOf` 校验当前钱包持有所选 ERC-8004 Agent NFT（Dotti #53 / Puck #54 / Atlas #55）
- slug = 名称 + `Date.now().toString(36)`
- `metadataURI` = data-URI JSON（schema `agentland-skill/v1`）
- `manifestRoot` = manifest JSON 的 keccak256

#### 交易确认兜底（waitForChainReceipt）

viem `waitForTransactionReceipt`（confirmations 1，超时 25s）失败 → 每秒轮询 Blockscout `/api/v2/transactions/{hash}` 直到 60s 超时，抛「交易已广播但确认超时」。

### 12.5 ChainPlazaScreen UI

像素字体 `'Fusion Pixel 10px Monospaced SC'`，标题用 Caveat 手写体「On-chain Plaza」。三个集合视图（market/purchased/published）+ 分类过滤（全部/健康/学习/空间/文明）。

#### SkillDetailPanel 三 Tab

- **Skill**：名称/描述/价格/版本
- **链上证明**：NETWORK / AGENT IDENTITY / LISTING REF（`eip155:1439:{market}:{id}`）/ MANIFEST ROOT + 分账比例 + Blockscout 外链
- **License**：选买家 Agent（Miko/Shutter/Luna）并渲染 5 步进度条

#### WalletPanel

显示余额/可提收益/收据数，强调「私钥始终保留在钱包中」。

### 12.6 工程亮点与坑

- **RPC 滞后兜底**：Injective 公共 RPC 落后于 Blockscout，做了双通道确认
- **动态 import viem**：懒加载减少首屏 bundle 体积
- **buyerAgentId 不上链**：合约 buyerAgentId 恒传 0n，买家身份仅是前端分组维度
- **收据只存 localStorage**：换浏览器即丢，`agentland-chain-plaza-receipts-v2`
- **「安装/校验」是演出**：downloading/verifying 是 320ms 假延时，链上真实发生的只有付款交易
- **死字段**：`REAL_AGENT_PROFILES` 的 reputation/earnedInj 全是 0 占位

---

## 13. 监督训练服务
> TRAINING SERVICE · Flask·RTMPose·CPU 推理·10 个动作·姿态规则引擎

### 13.1 模块定位与链路

监督训练服务是 Agent Land「监督训练」技能的**线上推理引擎**——独立的 Flask 微服务（非主仓库惯用的 FastAPI），从「练了吗」项目中抽出的最小线上运行时。它在 CPU 上跑 RTMPose 姿态模型，从手机摄像头帧提取 17 个身体关键点，再用确定性规则判断动作阶段、累计次数、生成提示与训练总结。

#### 数据流

```
手机摄像头 (getUserMedia, 960x720 ideal)
  → SupervisedTrainingConsole: canvas 缩到宽 480、JPEG quality 0.72
  → 每 700ms POST 一帧
  → VITE_SUPERVISED_TRAINING_API_URL（默认 http://127.0.0.1:4000）
  → 生产走 nginx: /training-api/ → proxy_pass http://127.0.0.1:4010/
  → Flask app: 解码 → RTMPose 推理（pose_lock 串行）→ 规则判定 → 反馈 JSON
  → 手机端 snake_case → camelCase 映射后渲染 HUD
```

### 13.2 姿态估计引擎（懒加载单例 + 全局锁）

`get_pose_estimator()`（`app.py:77`）首次调用时加载 ONNX 模型，之后复用全局 `pose_estimator`：

```
# app.py:82-88
pose_estimator = RTMO(
    MODEL_PATH,
    model_input_size=(640, 640),
    to_openpose=False,
    backend="onnxruntime",
    device="cpu",
)
```

- 模型文件名：`rtmo-s_8xb32-600e_body7-640x640-dac2bf74_20231211.onnx`（SHA-256 `d0703d40d19f3921da51ae725402d5fdae4d2478c7442072d3101bd396f370d8`）
- 路径可用环境变量 `POSE_MODEL_PATH` 覆盖
- 模型不存在时 503
- `extract_pose()` 在 `pose_lock`（`threading.Lock`）内调用推理，多请求严格串行
- 取 `keypoints[0]`（只取画面里第一个人），形状必须是 `(17, 2)`（COCO 17 关键点）

### 13.3 动作阶段判定（纯确定性规则）

`phase_for()`（`app.py:142-203`）按动作分 6 组规则，关键点用 COCO 顺序：5/6 肩、7/8 肘、9/10 腕、11/12 髋、13/14 膝、15/16 踝。

| 动作 | 判定依据 | 收缩（armed）条件 | 伸展（复位）条件 |
| --- | --- | --- | --- |
| squats / lunges | 双侧膝角取 min | 膝角 < 105° → `bottom` | 膝角 > 150° → `ready` |
| pushups / rows / curls / tricep | 双侧肘角取平均 | 肘角 < 85° → `contracted` | 肘角 > 145° → `ready` |
| dumbbell_shoulder_press | 腕高于肩 + 肘角 | 腕在肩上方且肘角 > 145° → `top` | 肘角 < 105° → `ready` |
| lateral_shoulder_raises | (腕y-肩y)/躯干高 归一化 | 偏移 < 0.2 → `top` | 偏移 > 0.75 → `ready` |
| jumping_jacks | 踝间距/身体宽 + 腕是否举起 | 腕举起且踝距比 > 0.55 → `open` | 腕放下且踝距比 < 0.35 → `ready` |
| situps（兜底） | 躯干高/全身高比例 | 比例 < 0.24 → `contracted` | 比例 > 0.34 → `ready` |

#### 计数状态机（滞回）

`contracted` 时置 `session.armed = True`；之后出现 `extended` 且 `armed` 才 `rep_count += 1` 并解除 armed。**必须完成「收缩→伸展」完整闭环才记一次，半途抖动不计**。

### 13.4 会话生命周期

- `TrainingSession` dataclass：`session_id, exercise, phase, rep_count, armed, last_spoken_at, error_totals`
- 全部会话存进程内字典 `sessions: dict[str, TrainingSession]`，**无任何持久化**
- `SESSION_TTL_SECONDS = 20` 分钟无活动过期
- `MAX_SESSIONS = 24`
- 惰性清理：在 `/api/session/start` 和 `/api/session/frame` 请求进来时调用

#### API 路由

| 路由 | 说明 |
| --- | --- |
| `GET /` | 健康检查（尝试加载姿态引擎） |
| `POST /api/session/start` | 创建会话，返回 `{session_id, exercise, exercise_label, mode}` |
| `POST /api/session/frame` | 接收 base64 帧，返回 `{phase, rep_count, status_color, primary_cue, errors[]}` |
| `POST /api/session/stop` | 销毁会话，返回训练总结 `{rep_count, duration_seconds, top_mistakes, next_focus}` |

### 13.5 工程亮点与坑

- **「监督纠错」目前是半个实现**：代码里唯一的错误码是 `no_person`；检测到人之后无条件返回 `status_color: "good"`、空 errors、空 speak_text。`TrainingSession.error_totals`、`top_mistakes`、`next_focus` 都是为完整版留的契约外壳。
- **单 worker 单线程 + 双锁**：gunicorn `--workers 1 --threads 1`，`sessions_lock`/`pose_lock` 双保险；`evaluate()` 内 `rep_count`/`armed` 修改在锁外（当前部署形态安全）
- **rtmlib 用 --no-deps 安装**：防止 pip 连带装上桌面版 OpenCV，运行时统一用 `opencv-python-headless`
- **模型文件不进 Git**：README 记录 SHA-256，部署时本地校验后手动上传
- **systemd 加固到位**：专用用户 `agentland-training`、`NoNewPrivileges`、`PrivateTmp`、`ProtectSystem=strict`、`Restart=on-failure`
- **短音频跳过**：`<300ms` 的音频（板子开机探活 / 误触）直接回 120ms 静音
- **mic 电平归一化**：峰值 <12000 时增益 20x，原始录音落盘 `/tmp/board_mic_last.wav` 供诊断

---

## 14. 前端与视觉系统
> FRONTEND & VISUAL · 四端技术栈·像素字体体系·CSS 设计令牌·动画系统

### 14.1 四端技术栈全景

| 端 | 框架 | 构建 | 样式 | 代码量 |
| --- | --- | --- | --- | --- |
| 📱 手机端 | React 18.3.1 + TypeScript | Vite | Tailwind v4 | App.tsx 8000 行 |
| 🖥️ 大屏端（DOM） | Vanilla JS | 无构建 | 原生 CSS | light_app.js 203 行 |
| 🎮 大屏端（Phaser） | Phaser 3.80.1 | 无构建 | 原生 CSS + Canvas | app.js 712 行 |
| 🔧 硬件端 | LVGL v9（C） | TuyaOpen tos.py | C + LVGL API | 固件 3.0 MB |
| ⚙️ 后端 | FastAPI + SQLModel | uvicorn | 无 | main.py 1337 行 |

### 14.2 像素字体体系

四端共用一套像素字体语言：

- **'Fusion Pixel 10px Monospaced SC'**：主要 UI 字体，行内代码、状态标签、菜单项
- **'VT323'**：终端风格，用于「像素标签」「stat tile」「日志流」
- **'Caveat'**：手写体，标题、对话气泡、手绘感标签
- **'Ma Shan Zheng'**：毛笔楷体，中文标题、装饰性大字体

硬件端回退：**楷体**（系统字体，离线兜底）

### 14.3 CSS 设计令牌

所有端共用一套设计令牌（`js/shared/tokens.js` 定义 JS 变量，CSS 自定义属性对应）：

```
:root {
  /* 纸感底色 */
  --paper:        #FAF6EF;
  --paper-dark:   #F0EBE3;
  --ink:          #1C1911;
  --ink-light:    #6B6558;

  /* 硬阴影 */
  --shadow-hard:  4px 4px 0 var(--ink);
  --shadow-hover: 2px 2px 0 var(--ink);

  /* 主题色 */
  --accent-fitness: #E8634A;
  --accent-learning: #4A7FA5;
  --accent-maker: #6D6884;

  /* 装饰 */
  --border-w: 2px;
  --radius-sm: 4px;
  --radius-md: 10px;
  --radius-lg: 16px;
}
```

#### 纸感实现

`--paper: #FAF6EF` 是经过验证的米白色；背景统一 `#F5F0E8`；卡片背景 `#FAF6EF`；边框 `#1C1911`（纯墨色）2px 实线；阴影全是硬阴影（无模糊，4px 4px 0 #1C1911）。

### 14.4 动画系统

CSS 动画全由 `@keyframes` 驱动，JS 只改 class / 自定义属性（CSS 变量）：

#### 手机端动画（ThemedWorldScenes.css / ConcentricPlazaMap.css）

- `concentricPlazaWander`：广场成员漫游（7.8s alternate，每人延迟 `-index*0.55s`）
- `concentricLearningSignal`：SVG 连线流动（10s stroke-dashoffset 动画）
- `concentricMemberFocus`：成员聚焦扩散环
- `world-clock-tick`：世界时钟秒针跳动

#### 大屏端动画（global_phaser.html / app.js）

- `agentWalk`：使者走路时左右摇摆（`rotation = sin(t/90)*0.08`）
- `spawnHearts`：配对时冒爱心（❤️🧡💛💕 上浮淡出 tween）
- `addBeam`：灵魂连线 alpha 脉动（`0.4+0.25·sin(t/480+i·1.7)`），线宽随 score/30 增粗
- **reduced-motion 降级**：手机端 `ConcentricPlazaMap.css:685-696`、大屏端 `global_phaser.html` 均检测 `prefers-reduced-motion` 并关闭全部动画

### 14.5 手机端核心组件树

```
App.tsx（8000 行状态机导航）
├─ Screens/
│  ├─ HomeScreen（三世界入口）
│  ├─ CaptureScreen（拍照四步流）
│  ├─ HatcheryScreen（孵化器）
│  ├─ PlazaScreen
│  │  └─ ConcentricPlazaMap（683 行，六环广场大地图）
│  ├─ ThemedWorldScreen
│  │  └─ WorldCanvas（自研 2D 居民模拟）
│  ├─ ForgeScreen（技能锻造炉）
│  ├─ LearnScreen（技能学习广场）
│  ├─ PairScreen（二维码配对）
│  ├─ T5Screen（数字孪生）
│  ├─ ChainPlazaScreen（链上 Skill 市场）
│  └─ DiaryScreen
└─ Components/
   ├─ SupervisedTrainingConsole（监督训练 HUD）
   └─ ...
```


---

## 15. 部署与运维
> DEPLOYMENT & OPS · nginx·systemd·Docker·PWA·QR 服务·Supervisor

### 15.1 后端部署（FastAPI）

推荐 uvicorn + systemd：

```
# /etc/systemd/system/forkworld-backend.service
[Unit]
Description=ForkWorld Backend
After=network.target

[Service]
Type=simple
User=forkworld
WorkingDirectory=/opt/forkworld/backend
Environment="PATH=/opt/forkworld/venv/bin"
ExecStart=/opt/forkworld/venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

注意 SQLite 并发三件套（已在第 4 章详述）：`PRAGMA journal_mode=WAL` + `check_same_thread=False` + `Serializable` 事务 + `tenacity` 重试装饰器。

### 15.2 手机端部署（PWA）

手机端是 PWA（页面标题「Agent 世界 · ForkWorld」），通过 nginx 托管静态文件：

```
# nginx 片段
location / {
  root /opt/forkworld/mobile/dist;
  try_files $uri $uri/ /index.html;
  add_header Cache-Control "public, max-age=31536000, immutable";
}

location /api/ {
  proxy_pass http://127.0.0.1:8000/api/;
  proxy_set_header Host $host;
}

location /training-api/ {
  proxy_pass http://127.0.0.1:4010/;
  proxy_read_timeout 30s;
}

# Service Worker 必须不缓存
location ~* \.(js|css|html|json)$ {
  add_header Cache-Control "no-cache";
}
```

Service Worker（`sw.js`）策略：`/api/` 与 `/training-api/` 一律跳过缓存；静态资源走 Cache First，版本变化靠 URL hash 变体。

### 15.3 QR 配对服务（tools/qr_pair）

两个独立服务：

- **daemon.py**（默认 :8700）：采集线程 + 解码线程 + 推流主循环三线程管线
- **qr_server.py**（默认 :8600）：设备二维码展示 + 轮询结果页

```
# systemd unit（qr_pair.service）
[Service]
Type=simple
ExecStart=/opt/forkworld/tools/qr_pair/daemon.py --serve-port 8700
Restart=on-failure

# screen/tmux 后台运行
$ screen -S qr_pair
$ python3 daemon.py --serve-port 8700
```

注意：daemon.py 独占 Insta360 Link 2 相机（SDK 单消费者约束），qr_server 不碰相机。

### 15.4 监督训练服务部署

systemd unit（`agentland-training.service`）：gunicorn 监听 `127.0.0.1:4010`，`--workers 1 --threads 1`（串行推理），OMP_NUM_THREADS=2。

### 15.5 大屏端部署

纯静态站点，无构建步骤：

```
# 轻量版（global.html）
$ python3 -m http.server 8200 --bind 0.0.0.0

# Phaser 版（global_phaser.html）
$ python3 -m http.server 8200 --bind 0.0.0.0
# 访问 http://<host>:8200/global_phaser.html?bg=1

# 启动脚本：启动.command
cd "$(dirname "$0")"
python3 -m http.server 8200 --bind 0.0.0.0
open "http://$(ipconfig getifaddr en0):8200/global.html?bg=1"
```

注意：`启动.command` 打开的是 `global.html?bg=1`（轻量版），`bg=1` 参数对轻量版**无效果**（疑为两版共用启动脚本残留）。Phaser 版需手动访问 `global_phaser.html?bg=1`。

### 15.6 语音桥部署

语音桥 `siliconflow_voice_bridge.py` 绑 `0.0.0.0:8390`（HTTP）+ `:8391`（UDP 发现），板子固件写死 `BRIDGE_IP:8390`：

```
# 后台运行
$ python3 siliconflow_voice_bridge.py &

# --selftest 无板子闭环自测
$ python3 siliconflow_voice_bridge.py --selftest
```

配置同源：优先环境变量 `MT_BACKEND_ENV`，否则从脚本位置向上逐级找 `MyTamagotchi/backend/.env`。

### 15.7 环境变量清单

| 变量 | 用途 | 默认值 |
| --- | --- | --- |
| `LLM_API_KEY` | LLM API Key（共享后端 + 语音桥共用） | — |
| `LLM_BASE_URL` | LLM API 基地址 | `https://api.siliconflow.cn/v1` |
| `LLM_STT_MODEL` | STT 模型 | `FunAudioLLM/SenseVoiceSmall` |
| `LLM_TTS_MODEL` | TTS 模型 | `FunAudioLLM/CosyVoice2-0.5B` |
| `VITE_INJECTIVE_RPC_URL` | Injective RPC | `https://k8s.testnet.json-rpc.injective.network/` |
| `VITE_INJECTIVE_MARKET_ADDRESS` | 链上合约地址 | `0xb9ccef65...` |
| `VITE_WORLD_API_URL` | 后端 API 地址（手机端） | `{hostname}:8000/api` |
| `VITE_SUPERVISED_TRAINING_API_URL` | 训练服务地址 | `http://127.0.0.1:4000` |


---

## 16. 路线图与风险
> ROADMAP & RISKS · P1/P2 待办·已知技术债·架构风险·演进方向

### 16.1 P1 待办（高优先级）

| 模块 | 待办 | 理由 |
| --- | --- | --- |
| 训练服务 | 实现姿态偏差纠错（当前仅入镜检测 + 计数） | skill 宣传与实际实现落差，用户预期落差 |
| 语音桥 | 云台联动（UVC PTZ 单码自动变焦拉近） | 提升 QR 配对远距离成功率 |
| 大屏端 | 统一启动脚本（当前 `启动.command` 打开轻量版但 `bg=1` 无效） | 摊位演示入口歧义 |
| 后端 | 添加真实 redis 替换当前注释占位 | 世界 tick 需要 pub/sub 而非轮询 |
| 硬件 | WiFi 实时坐标拉流（README 预留但未实现） | 从「放录像」变「活世界实时窗口」 |

### 16.2 P2 待办（中优先级）

| 模块 | 待办 |
| --- | --- |
| 大屏端 | 实现瓦片引擎（当前整图方案受限于 1MB flash 上限） |
| 手机端 | 主题世界「居民 AI」自主行为（当前按路线点运动） |
| 链上 | buyerAgentId 实际上链（当前恒传 0n） |
| 后端 | world_engine 合并时的 redis/mqtt 补齐 |
| 前端 | 无障碍改造（ARIA 标签、键盘导航、screen reader 支持） |

### 16.3 已知技术债

- **SQLite 并发**：当前靠 WAL + 重试装饰器缓解，生产高并发场景建议迁移 PostgreSQL
- **世界 tick 轮询**：手机端每 3.5s 轮询 `GET /world`，应改 SSE 或 WebSocket
- **链上「安装/校验」是演出**：downloading/verifying 阶段是 320ms 假延时，Manifest 校验未真实发生
- **世界名单变化整页 reload**：大屏 Phaser 版检测到新宠物直接 `location.reload()`，简单粗暴但保证一致性
- **居民碰撞每帧强制 reflow**：WorldCanvas 每帧 `querySelectorAll` + `getBoundingClientRect`，装饰多时是性能隐患
- **redis 占位**：`world_engine.py` 注释里有 redis 合并计划，当前代码不 import redis/paho-mqtt

### 16.4 架构风险

- **手机端 App.tsx 8000 行**：单一文件风险，建议按路由拆分为独立模块
- **链上 buyerAgentId 恒 0n**：买家身份只是前端分组维度，链上记录无实质绑定
- **二维码页只展示 90s 内新配对**：翻旧账防护，但用户手动刷新会丢失历史结果
- **SQLite 写锁抢占**：语音桥实测后端偶发挂死，已加 timeout 12s 重试一次 + 本地兜底
- **训练服务单 worker**：`--workers 1 --threads 1`，并发 24 会话是硬上限

### 16.5 演进方向

- **World Engine 独立**：`world.py` 从共享后端拆为独立服务，接 redis pub/sub
- **AI 居民自主行为**：主题世界 NPC 从路线点运动升级为 LLM 驱动自主决策
- **板端实时化**：WiFi 拉实时坐标，板子从「放录像」变「活世界实时窗口」
- **云台联动**：Insta360 Link 2 UVC PTZ 控制，单码识别自动变焦拉近
- **远距离 QR 增强**：YOLOv8n QR 检测 → ONNX → Mac CPU 推理，配对距离推到 3-5 米
- **多 Agent 世界**：当前 3 个固定世界 → 用户自定义世界数量
- **跨端同步**：大屏互访数据实时推送到手机端通知

---

## 17. 附录 · 速查表
> APPENDIX · 数据字典·API 速查·端口映射·依赖锁定·故障排除

### A.1 数据字典

#### WorldState（世界状态轮询返回）

```
{
  "meta": {
    "tick": 1234,
    "minute": 567,
    "era": "午后",
    "eraNumber": 3,
    "narrativeMode": "normal"
  },
  "agents": [...],
  "locations": [...]
}
```

#### visit（互访记录）

```
{
  "visit_id": "v_001",
  "from": "w_aoye",
  "to": "w_duorou",
  "pair_count": 3,
  "bubbles": [{ "slot": 0, "text": "三百盆多肉，好壮观" }],
  "travelogue": "...",
  "resonance": {
    "score": 87,
    "line": "灵魂契合的描述文字",
    "opener": "开场白",
    "hardware_feedback": {
      "led_rgb": "#E8A25C",
      "pattern": "breath",
      "epoch_ms": 0
    }
  }
}
```

### A.2 API 速查表

| 端 | 路由 | 说明 |
| --- | --- | --- |
| 后端（:8000） | `GET /api/worlds` | 世界注册表 + 互访列表 |
| `POST /api/pair` | QR 配对上报（timeout=90） |
| `GET /api/agents` | Agent 列表 |
| `GET /api/pair/latest/{id}` | Agent 最新配对 |
| `POST /api/agents` | 创建 Agent |
| `POST /plaza/converse` | 广场对谈 |
| `POST /world/converse` | 世界对谈 |
| `POST /diary` | 主人日记 |
| 训练服务（:4000 / :4010） | `GET /` | 健康检查 |
| `POST /api/session/start` | 创建训练会话 |
| `POST /api/session/frame` | 提交帧分析 |
| `POST /api/session/stop` | 结束会话获取总结 |
| QR 配对（:8700） | `GET /` | 大屏页（忽略查询串） |
| `GET /stream.mjpg` | MJPEG 流（~15fps 限流） |
| `GET /events` | SSE 事件流 |
| QR 展示（:8600） | `GET /` | Agent 卡片选择页 |
| `GET /qr/{id}` | 全屏 QR 页 |
| `GET /qr/{id}.png` | QR PNG |
| `GET /avatar/{id}` | 头像代理 |
| 语音桥（:8390） | `GET /ping` | → pong |
| `POST /chat` | PCM 16k mono → PCM 16k mono + X-Reply 头 |

### A.3 端口映射表

| 端口 | 服务 | 用途 |
| --- | --- | --- |
| `8000` | FastAPI 后端 | 主后端 API |
| `4000` | Flask 训练服务（开发） | 监督训练推理 |
| `4010` | Flask 训练服务（生产） | nginx 反代 /training-api/ |
| `8200` | Python http.server | 大屏端静态托管 |
| `8600` | qr_server.py | 设备 QR 展示 |
| `8700` | daemon.py | QR 配对识别 + MJPEG 推流 |
| `8390` | voice_bridge.py | 语音桥 HTTP |
| `8391` | voice_bridge.py | 语音桥 UDP 发现 |

### A.4 关键依赖版本锁

| 依赖 | 版本 | 备注 |
| --- | --- | --- |
| React | 18.3.1 | 手机端 |
| Phaser | 3.80.1 | 本地 vendor |
| OpenCV | 4.11.0.86 | **锁死**：5.0 wechat_qrcode 绑定坏 |
| rtmlib | 0.0.15 | `--no-deps` 装 |
| onnxruntime | 1.22.1 | Flask 训练服务 |
| viem | ~2.47.6 | 动态 import |
| Flask | 3.1.2 | 训练服务 |
| LVGL | v9 | 硬件端 |

### A.5 故障排除

#### SQLite 数据库锁死

症状：后端偶发 500，日志 `database is locked`。解法：WAL 模式 + `check_same_thread=False` + tenacity 重试装饰器。仍频繁出现则迁移 PostgreSQL。

#### Insta360 Link 2 假活

症状：daemon 能开流但画面冻结。解法：三档模式回退（1080p30 → 720p30） + 45 帧逐字节比较看门狗 + 整组重开。

#### MJPEG 流冻住

症状：大屏画面不动。原因：30fps 无限流压爆浏览器解码队列。解法：`now - last_send < 1.0/15` 限流 15fps。

#### WiFi IP 漂移

症状：场馆 WiFi 换 IP 后大屏/手机端 API 地址失效。解法：所有端从 `location.hostname` 推导 API 基地址，不写死 localhost/局域网 IP。

#### 训练服务健康检查 offline

症状：手机端训练 HUD 显示 offline。原因：默认 `http://127.0.0.1:4000` 是开发端口，主后端不反代。解法：设 `VITE_SUPERVISED_TRAINING_API_URL=/training-api`（生产）或启动本地 Flask 服务。

#### T5AI-Board 进不了下载模式

解法：先拔 USB → 启动 flash → 再插回 USB，上电瞬间被抓进下载模式。也可能需按住 boot 键上电。


---
