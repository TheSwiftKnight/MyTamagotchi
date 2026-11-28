/* ============================================
   监督训练 · DOTTI RUNTIME — 大屏控制台
   逻辑移植自 mobile 端 SupervisedTrainingConsole:
   health 探测 → getUserMedia → start → 700ms 抽帧
   → analyze → stop/summary;另加演示模式兜底。
   ============================================ */
"use strict";

/* ---------- 配置 ---------- */
const params = new URLSearchParams(location.search);
const API_BASE = (
  params.get("api") ||
  localStorage.getItem("training_api") ||
  "http://127.0.0.1:4010"
).replace(/\/$/, "");
localStorage.setItem("training_api", API_BASE);
const FORCE_DEMO = params.get("demo") === "1";
const FRAME_INTERVAL = 700; // 与手机端一致

const EXERCISES = [
  { id: "squats", label: "深蹲" },
  { id: "lunges", label: "弓步蹲" },
  { id: "pushups", label: "俯卧撑" },
  { id: "dumbbell_shoulder_press", label: "哑铃肩推" },
  { id: "dumbbell_rows", label: "哑铃划船" },
  { id: "bicep_curls", label: "二头弯举" },
  { id: "situps", label: "仰卧起坐" },
  { id: "tricep_extensions", label: "肱三头屈伸" },
  { id: "lateral_shoulder_raises", label: "侧平举" },
  { id: "jumping_jacks", label: "开合跳" },
];

const PHASE_LABEL = {
  ready: "READY",
  lowering: "LOWERING",
  bottom: "BOTTOM",
  rising: "RISING",
  contracted: "CONTRACTED",
  extended: "EXTENDED",
};

/* ---------- DOM ---------- */
const $ = (id) => document.getElementById(id);
const els = {
  cam: $("cam"), grab: $("grab"),
  idle: $("stage-idle"), idleTitle: $("idle-title"), idleSub: $("idle-sub"),
  scanline: $("scanline"), hudTop: $("hud-top"),
  hudPhase: $("hud-phase"), hudRep: $("hud-rep"),
  cueBubble: $("cue-bubble"), cueText: $("cue-text"),
  summary: $("summary-card"), sumReps: $("sum-reps"), sumMeta: $("sum-meta"),
  sumMistakes: $("sum-mistakes"), sumFocus: $("sum-focus"), btnAgain: $("btn-again"),
  grid: $("exercise-grid"), btnMain: $("btn-main"), btnDemo: $("btn-demo"),
  errorLine: $("error-line"),
  statReps: $("stat-reps"), statTime: $("stat-time"), statPhase: $("stat-phase"),
  statusFill: $("status-fill"), cueLog: $("cue-log"),
  enginePill: $("engine-pill"), modePill: $("mode-pill"), clock: $("clock"),
};

/* ---------- 状态 ---------- */
const state = {
  exercise: "squats",
  engine: "checking", // checking | ready | offline
  sessionId: null,
  demo: false,
  starting: false,
  startAttempt: 0, // 并发启动保护(与手机端 startAttemptRef 同构)
  stream: null,
  tickTimer: 0,
  startedAt: 0,
  clockTimer: 0,
  repCount: 0,
  lastCue: "",
  demoSim: null,
};

/* ---------- 训练引擎 API(与手机端 provider 同构) ---------- */
async function readJson(res) {
  const payload = await res.json();
  if (!res.ok) throw new Error(payload?.error || `监督训练服务返回 ${res.status}`);
  return payload;
}

const provider = {
  async health() {
    try {
      const res = await fetch(`${API_BASE}/`);
      return res.ok;
    } catch {
      return false;
    }
  },
  async start(exercise) {
    const payload = await readJson(await fetch(`${API_BASE}/api/session/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exercise, mode: "manual" }),
    }));
    return { sessionId: payload.session_id };
  },
  async analyze(frame) {
    const p = await readJson(await fetch(`${API_BASE}/api/session/frame`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: frame.sessionId,
        exercise: frame.exercise,
        image_data: frame.imageData,
        mode: "manual",
      }),
    }));
    return {
      phase: p.phase,
      repCount: p.rep_count,
      statusColor: p.status_color,
      primaryCue: p.primary_cue,
      secondaryCue: p.secondary_cue,
      errors: p.errors || [],
    };
  },
  async stop(sessionId) {
    const p = await readJson(await fetch(`${API_BASE}/api/session/stop`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId }),
    }));
    return {
      exercise: p.summary.exercise,
      repCount: p.summary.rep_count,
      durationSeconds: p.summary.duration_seconds,
      topMistakes: p.summary.top_mistakes,
      nextFocus: p.summary.next_focus,
    };
  },
};

/* ---------- 演示模式模拟器 ---------- */
const DEMO_CUES = {
  squats: ["膝盖跟随脚尖方向,保持稳定节奏。", "下蹲再深一点,髋部低于膝盖。", "起身时收紧核心,不要弓背。"],
  pushups: ["肩、髋和脚踝尽量保持在一条线上。", "下放再慢一些,胸部贴近地面。", "手肘不要外张太多。"],
  _default: ["保持均匀呼吸,节奏稳定。", "动作幅度再完整一些。", "核心收紧,躯干保持稳定。"],
};
const DEMO_MISTAKES = {
  squats: [{ code: "depth", label: "下蹲深度不足" }, { code: "knee", label: "膝盖内扣" }],
  pushups: [{ code: "line", label: "身体未成直线" }, { code: "tempo", label: "下放节奏过快" }],
  _default: [{ code: "tempo", label: "节奏不稳定" }, { code: "range", label: "动作幅度不足" }],
};

function createDemoSim(exercise) {
  const seq = ["ready", "lowering", "bottom", "rising"];
  return { exercise, seq, idx: 0, repCount: 0, ticks: 0, cuePool: DEMO_CUES[exercise] || DEMO_CUES._default };
}

function demoAnalyze(sim) {
  sim.ticks += 1;
  sim.idx = (sim.idx + 1) % sim.seq.length;
  if (sim.idx === 0) sim.repCount += 1; // 完整闭环记一次
  const phase = sim.seq[sim.idx];
  const warn = sim.ticks % 9 === 0;
  return {
    phase,
    repCount: sim.repCount,
    statusColor: warn ? "warn" : "good",
    primaryCue: warn || sim.ticks % 4 === 0
      ? sim.cuePool[Math.floor(Math.random() * sim.cuePool.length)]
      : "",
    errors: [],
  };
}

function demoSummary(sim, durationSeconds) {
  const pool = DEMO_MISTAKES[sim.exercise] || DEMO_MISTAKES._default;
  const topMistakes = pool.map((m, i) => ({
    code: m.code,
    label: m.label,
    count: Math.max(1, Math.round(sim.repCount / (i + 2))),
  }));
  return {
    exercise: sim.exercise,
    repCount: sim.repCount,
    durationSeconds,
    topMistakes,
    nextFocus: topMistakes[0]?.label || "保持当前节奏",
  };
}

/* ---------- UI 渲染 ---------- */
function setEnginePill() {
  const p = els.enginePill;
  p.className = "pill";
  if (state.engine === "ready") { p.classList.add("pill-ready"); p.textContent = "引擎在线"; }
  else if (state.engine === "offline") { p.classList.add("pill-idle"); p.textContent = "引擎离线"; }
  else { p.classList.add("pill-idle"); p.textContent = "引擎检测中…"; }
}

function setModePill(text, cls) {
  els.modePill.className = `pill ${cls}`;
  els.modePill.textContent = text;
}

function renderExerciseGrid() {
  els.grid.innerHTML = "";
  const busy = Boolean(state.sessionId) || state.starting;
  for (const ex of EXERCISES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ex-chip" + (ex.id === state.exercise ? " active" : "");
    btn.textContent = ex.label;
    btn.disabled = busy;
    btn.addEventListener("click", () => { state.exercise = ex.id; renderExerciseGrid(); });
    els.grid.appendChild(btn);
  }
}

function renderMainButton() {
  const b = els.btnMain;
  b.disabled = state.starting;
  if (state.sessionId) {
    b.textContent = "结束并总结";
    b.classList.add("running");
  } else {
    b.textContent = state.starting ? "等待授权…" : "启动监督训练";
    b.classList.remove("running");
  }
  // 引擎离线且非演示态 → 提供演示入口
  els.btnDemo.hidden = Boolean(state.sessionId) || state.starting || state.engine !== "offline";
}

function showError(msg) {
  els.errorLine.hidden = !msg;
  els.errorLine.textContent = msg || "";
}

function logCue(text, color) {
  const empty = els.cueLog.querySelector(".cue-log-empty");
  if (empty) empty.remove();
  const li = document.createElement("li");
  if (color === "warn" || color === "alert") li.classList.add(color);
  const t = new Date();
  const hh = String(t.getMinutes()).padStart(2, "0");
  const ss = String(t.getSeconds()).padStart(2, "0");
  li.innerHTML = `<span class="t">${hh}:${ss}</span>Dotti:${text}`;
  els.cueLog.prepend(li);
  while (els.cueLog.children.length > 5) els.cueLog.lastChild.remove();
}

function fmtTime(sec) {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

function applyFeedback(fb) {
  const phase = PHASE_LABEL[fb.phase] || String(fb.phase || "READY").toUpperCase();
  els.hudPhase.textContent = phase;
  els.statPhase.textContent = phase;
  if (fb.repCount !== state.repCount) {
    state.repCount = fb.repCount;
    els.hudRep.textContent = `REP ${fb.repCount}`;
    els.statReps.textContent = fb.repCount;
    els.hudRep.classList.remove("pop");
    els.statReps.classList.remove("bump");
    void els.hudRep.offsetWidth; // 重启动画
    els.hudRep.classList.add("pop");
    els.statReps.classList.add("bump");
  }
  const fill = { good: 92, warn: 58, alert: 30, idle: 8 }[fb.statusColor] ?? 50;
  els.statusFill.style.width = `${fill}%`;
  els.statusFill.className = fb.statusColor === "warn" ? "warn" : fb.statusColor === "alert" ? "alert" : "";
  if (fb.primaryCue && fb.primaryCue !== state.lastCue) {
    state.lastCue = fb.primaryCue;
    els.cueText.textContent = `Dotti:${fb.primaryCue}`;
    els.cueBubble.hidden = false;
    logCue(fb.primaryCue, fb.statusColor);
  }
}

function showSummary(s) {
  els.sumReps.textContent = s.repCount;
  els.sumMeta.textContent = `时长 ${s.durationSeconds}s · 动作 ${EXERCISES.find(e => e.id === s.exercise)?.label || s.exercise}`;
  els.sumMistakes.innerHTML = "";
  for (const m of (s.topMistakes || []).slice(0, 3)) {
    const li = document.createElement("li");
    li.innerHTML = `<span>${m.label}</span><span>${m.count} 次</span>`;
    els.sumMistakes.appendChild(li);
  }
  els.sumFocus.innerHTML = `下一组重点:<strong>${s.nextFocus || "保持节奏"}</strong>`;
  els.summary.hidden = false;
}

/* ---------- 摄像头 ---------- */
function stopCamera() {
  state.stream?.getTracks().forEach((t) => t.stop());
  state.stream = null;
  els.cam.srcObject = null;
  els.cam.classList.remove("on");
}

async function openCamera() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("当前环境无法访问摄像头");
  let abandoned = false;
  let timer = 0;
  const request = navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
    audio: false,
  });
  request.then((s) => { if (abandoned) s.getTracks().forEach((t) => t.stop()); }).catch(() => undefined);
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => { abandoned = true; reject(new Error("等待摄像头授权超时,请允许摄像头后重试")); }, 15000);
  });
  const stream = await Promise.race([request, timeout]).finally(() => clearTimeout(timer));
  state.stream = stream;
  els.cam.srcObject = stream;
  els.cam.classList.add("on");
  // play() 在部分环境(无头/虚拟摄像头)可能一直挂起:最多等 6s,
  // 超时也继续走会话——演示模式不依赖视频帧,真实模式帧就绪后 tick 自动生效。
  await Promise.race([
    els.cam.play().catch(() => undefined),
    new Promise((resolve) => setTimeout(resolve, 6000)),
  ]);
}

/* ---------- 会话循环 ---------- */
function tickLoop() {
  const tick = async () => {
    if (!state.sessionId) return;
    try {
      let fb;
      if (state.demo) {
        fb = demoAnalyze(state.demoSim);
      } else if (els.cam.readyState >= 2) {
        const w = 480;
        const h = Math.max(270, Math.round(w * (els.cam.videoHeight || 360) / (els.cam.videoWidth || 480)));
        els.grab.width = w;
        els.grab.height = h;
        els.grab.getContext("2d").drawImage(els.cam, 0, 0, w, h);
        fb = await provider.analyze({
          sessionId: state.sessionId,
          exercise: state.exercise,
          imageData: els.grab.toDataURL("image/jpeg", 0.72),
        });
      }
      if (fb && state.sessionId) { applyFeedback(fb); showError(""); }
    } catch (err) {
      if (state.sessionId) showError(err instanceof Error ? err.message : "训练帧分析失败");
    }
    if (state.sessionId) state.tickTimer = setTimeout(tick, FRAME_INTERVAL);
  };
  state.tickTimer = setTimeout(tick, 300);
}

async function startTraining(demo) {
  const attempt = state.startAttempt + 1;
  state.startAttempt = attempt;
  state.starting = true;
  showError("");
  els.summary.hidden = true;
  state.lastCue = "";
  renderMainButton();
  renderExerciseGrid();
  setModePill("等待授权", "pill-idle");
  els.idleTitle.textContent = "请允许浏览器使用摄像头,Dotti 正在准备训练…";
  try {
    await openCamera();
    if (attempt !== state.startAttempt) { stopCamera(); return; }
    if (demo) {
      state.demo = true;
      state.demoSim = createDemoSim(state.exercise);
      state.sessionId = `demo-${Date.now()}`;
    } else {
      state.demo = false;
      const session = await provider.start(state.exercise);
      if (attempt !== state.startAttempt) {
        await provider.stop(session.sessionId).catch(() => undefined);
        stopCamera();
        return;
      }
      state.sessionId = session.sessionId;
    }
    state.startedAt = Date.now();
    state.repCount = 0;
    els.idle.classList.add("hidden");
    els.hudTop.hidden = false;
    els.scanline.classList.add("on");
    els.hudRep.textContent = "REP 0";
    els.hudPhase.textContent = "READY";
    els.statReps.textContent = "0";
    els.statPhase.textContent = "READY";
    setModePill(demo ? "演示模式 · LIVE" : "LIVE", "pill-live");
    logCue(demo ? "演示模式:数据为本地模拟,引擎在线时会自动使用真实推理。" : "训练开始,保持身体完整入镜。", "warn");
    tickLoop();
  } catch (err) {
    if (attempt === state.startAttempt) {
      stopCamera();
      showError(err instanceof Error ? err.message : "无法启动监督训练");
      els.idleTitle.textContent = "选择动作,启动监督训练";
      setModePill(state.engine === "ready" ? "就绪" : "待机", "pill-idle");
    }
  } finally {
    if (attempt === state.startAttempt) {
      state.starting = false;
      renderMainButton();
      renderExerciseGrid();
    }
  }
}

async function stopTraining() {
  state.startAttempt += 1; // 取消仍在进行中的启动
  const active = state.sessionId;
  const wasDemo = state.demo;
  const sim = state.demoSim;
  state.sessionId = null;
  state.demo = false;
  state.demoSim = null;
  clearTimeout(state.tickTimer);
  stopCamera();
  els.scanline.classList.remove("on");
  els.hudTop.hidden = true;
  els.cueBubble.hidden = true;
  els.idle.classList.remove("hidden");
  els.idleTitle.textContent = "本组训练完成";
  els.idleSub.textContent = "查看训练总结,或再来一组";
  setModePill("已结束", "pill-idle");
  renderMainButton();
  renderExerciseGrid();
  if (!active) return;
  try {
    const summary = wasDemo
      ? demoSummary(sim, Math.max(1, Math.round((Date.now() - state.startedAt) / 1000)))
      : await provider.stop(active);
    showSummary(summary);
  } catch (err) {
    showError(err instanceof Error ? err.message : "无法生成训练总结");
  }
}

/* ---------- 引擎探测 ---------- */
async function checkEngine() {
  if (FORCE_DEMO) {
    state.engine = "offline";
  } else {
    state.engine = "checking";
    setEnginePill();
    state.engine = (await provider.health()) ? "ready" : "offline";
  }
  setEnginePill();
  if (!state.sessionId && !state.starting) {
    setModePill(state.engine === "ready" ? "就绪" : FORCE_DEMO ? "演示模式" : "待机", "pill-idle");
    renderMainButton();
  }
}

/* ---------- 启动按钮 ---------- */
els.btnMain.addEventListener("click", () => {
  if (state.sessionId) { stopTraining(); return; }
  if (state.engine === "offline" && !FORCE_DEMO) {
    showError("监督训练引擎离线,可点击下方「演示模式」按钮体验完整流程。");
    return;
  }
  startTraining(FORCE_DEMO);
});
els.btnDemo.addEventListener("click", () => startTraining(true));
els.btnAgain.addEventListener("click", () => {
  els.summary.hidden = true;
  els.idleTitle.textContent = "选择动作,启动监督训练";
  els.idleSub.textContent = "Dotti 将通过姿态引擎实时判断阶段、次数与最需要修正的问题";
});

/* ---------- 时钟 & 训练计时 ---------- */
setInterval(() => {
  const d = new Date();
  els.clock.textContent = [d.getHours(), d.getMinutes(), d.getSeconds()]
    .map((n) => String(n).padStart(2, "0")).join(":");
  if (state.sessionId) {
    els.statTime.textContent = fmtTime(Math.floor((Date.now() - state.startedAt) / 1000));
  } else {
    els.statTime.textContent = "0:00";
  }
}, 500);

/* ---------- 卸载清理 ---------- */
window.addEventListener("pagehide", () => {
  stopCamera();
  if (state.sessionId && !state.demo) {
    navigator.sendBeacon?.(`${API_BASE}/api/session/stop`, JSON.stringify({ session_id: state.sessionId }));
  }
});

/* ---------- 初始化 ---------- */
renderExerciseGrid();
renderMainButton();
checkEngine();
setInterval(() => { if (!state.sessionId) checkEngine(); }, 15000);

// ?autostart=1:加载后自动开训(配合 ?demo=1 可用于无人值守演示)
if (params.get("autostart") === "1") {
  setTimeout(() => {
    if (!state.sessionId && !state.starting) {
      startTraining(FORCE_DEMO || state.engine !== "ready");
    }
  }, 1500);
}
