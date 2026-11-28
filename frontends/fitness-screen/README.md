# 监督训练 · DOTTI RUNTIME — Demo Day 大屏

从手机端 `SupervisedTrainingConsole` 单独抽出的 PC 大屏前端,用于 Demo Day 现场展示
Dotti 的「监督训练」真实技能:摄像头采集 → RTMPose 姿态引擎 → 实时阶段/次数/纠错 → 训练总结。

原生 HTML/CSS/JS,无构建、无依赖。

## 快速开始

双击 `启动.command` 一键拉起两个服务:

- 姿态引擎 `127.0.0.1:4010`(首次运行自动建 venv 装依赖、下载并校验模型,需要联网)
- 大屏页面 `http://localhost:8300`(自动打开浏览器)

摄像头授权要求安全上下文,`localhost` 直接可用。关闭终端窗口停止页面服务;引擎留在后台,
如需停止:`pkill -f "gunicorn --bind 127.0.0.1:4010"`。

## 两种运行模式

- **真实模式**:本地或服务器跑起姿态引擎后,页面自动探测(每 15s),引擎在线即可开始真实推理。
  引擎启动方式见 `services/supervised-training/README.md`(`install-runtime.sh` 建环境,
  `gunicorn --bind 127.0.0.1:4010 app:app` 启动)。
- **演示模式**:引擎离线时,控制栏会出现「以演示模式启动」按钮,阶段/次数/提示由本地模拟,
  摄像头画面仍是真实的,保证现场演示不冷场。也可用 `http://localhost:8300?demo=1` 强制进入。

## 常用参数

| 参数 | 说明 |
|---|---|
| `?api=http://host:port` | 指定训练引擎地址(默认 `http://127.0.0.1:4010`,会记住上次值) |
| `?demo=1` | 强制演示模式,跳过引擎探测 |

## 与手机端的关系

- 会话协议与手机端完全一致:`GET /`、`POST /api/session/start|frame|stop`,
  抽帧节奏 700ms、JPEG 480px/q0.72 均沿用 `frontends/mobile` 的实现。
- 引擎 `app.py` 已补 CORS 响应头(`@app.after_request`),允许本页跨域调用;
  服务仍只监听 `127.0.0.1`,公网仍走主站 `/training-api/` 反代。

## 目录

```
fitness-screen/
├── index.html        页面结构(舞台 + 控制栏)
├── css/style.css     深咖啡舞台风格样式
├── js/app.js         控制台逻辑 + 演示模式模拟器
├── assets/           Dotti 像素图、像素字体(均拷自 mobile 端)
├── 启动.command      双击启动(Mac)
└── README.md
```
