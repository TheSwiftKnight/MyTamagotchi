#!/bin/bash
# 监督训练 · DOTTI RUNTIME 大屏 —— 双击启动(Mac)
# 一键拉起:姿态引擎(127.0.0.1:4010) + 大屏页面(localhost:8300)
# 首次运行会自动创建 Python 环境、安装依赖、下载并校验姿态模型(需要联网)
cd "$(dirname "$0")"
ROOT="$(pwd)"
ENGINE_DIR="$ROOT/../../services/supervised-training"
MODEL_FILE="rtmo-s_8xb32-600e_body7-640x640-dac2bf74_20231211.onnx"
MODEL_SHA="d0703d40d19f3921da51ae725402d5fdae4d2478c7442072d3101bd396f370d8"
MODEL_URL="https://download.openmmlab.com/mmpose/v1/projects/rtmo/onnx_sdk/rtmo-s_8xb32-600e_body7-640x640-dac2bf74_20231211.zip"

echo "======================================"
echo "  监督训练 · DOTTI RUNTIME"
echo "======================================"

# ---------- 1. 姿态引擎 ----------
if [ -d "$ENGINE_DIR" ]; then
  cd "$ENGINE_DIR"

  if [ ! -x .venv/bin/gunicorn ]; then
    echo "[引擎] 首次运行,创建环境并安装依赖(需要联网,约 2-5 分钟)…"
    python3 -m venv .venv || { echo "[引擎] 需要 python3(建议 3.11+),请先安装"; exit 1; }
    .venv/bin/pip install --upgrade pip -q
    .venv/bin/pip install -q -r requirements.txt
    .venv/bin/pip install -q --no-deps rtmlib==0.0.15
  fi

  if [ ! -f "models/$MODEL_FILE" ]; then
    echo "[引擎] 下载姿态模型(约 35MB)…"
    mkdir -p models
    curl -fL --connect-timeout 15 -o /tmp/rtmo-s-dl.zip "$MODEL_URL" || { echo "[引擎] 模型下载失败,检查网络后重试"; exit 1; }
    rm -rf /tmp/rtmo-s-dl && unzip -q -o /tmp/rtmo-s-dl.zip -d /tmp/rtmo-s-dl
    cp /tmp/rtmo-s-dl/end2end.onnx "models/$MODEL_FILE"
  fi

  if ! echo "$MODEL_SHA  models/$MODEL_FILE" | shasum -a 256 -c - >/dev/null 2>&1; then
    echo "[引擎] 模型校验失败,请删除 models/ 后重试"
    exit 1
  fi

  if lsof -nP -iTCP:4010 -sTCP:LISTEN >/dev/null 2>&1; then
    echo "[引擎] 已在运行(127.0.0.1:4010)"
  else
    nohup .venv/bin/gunicorn --bind 127.0.0.1:4010 --workers 1 --timeout 120 app:app >/tmp/agentland-training.log 2>&1 &
    echo "[引擎] 已启动(127.0.0.1:4010,日志 /tmp/agentland-training.log)"
  fi
  cd "$ROOT"
else
  echo "[引擎] 未找到引擎目录,页面将以演示模式运行"
fi

# ---------- 2. 大屏页面 ----------
PORT=8300
while lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; do PORT=$((PORT+1)); done
echo "[页面] http://localhost:$PORT"
echo "  关闭本终端窗口即停止页面服务(引擎留后台运行)"
echo "======================================"
( sleep 1; open "http://localhost:$PORT" ) &
python3 -m http.server $PORT
