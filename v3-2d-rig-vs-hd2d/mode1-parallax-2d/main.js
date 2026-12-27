// V2 剧场版主循环：电影级平滑景别运镜、点击星光互动、纯代码 Web Audio 氛围声场与 60fps 渲染
import { clamp, damp, lerp } from './physics.js';
import { WorldEngine, WORLD_CONFIGS } from './worlds.js';
import { XiaoXiaRig, OUTFIT_CONFIGS } from './rig2d.js';
import { AmbientAudioEngine } from './audio.js';

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d', { alpha: false });

const elWorldTitle = document.getElementById('world-title');
const elWorldDot = document.getElementById('world-dot');
const elFpsPill = document.getElementById('fps-pill');
const elActionLabel = document.getElementById('action-label');
const elBubble = document.getElementById('speech-bubble');
const elBubbleText = document.getElementById('speech-text');
const elAudioBtn = document.getElementById('audio-toggle-btn');

const worldEngine = new WorldEngine();
const rig = new XiaoXiaRig();
const audioEngine = new AmbientAudioEngine();

const ACTION_LABELS = {
  auto: '自动带逛中',
  walk: '悠闲慢步',
  run: '开心小跑',
  wave: '回头招手',
  sit: '坐下歇脚',
};

const isQaMode = new URLSearchParams(window.location.search).has('qa');

const state = {
  width: window.innerWidth,
  height: window.innerHeight,
  dpr: Math.min(window.devicePixelRatio || 1, 2),
  time: 0,
  cameraX: 0,
  speed: 108,
  facing: 1,

  // 电影平滑景别运镜
  cameraZoom: 1.0,
  cameraFocusX: 0.5,
  cameraFocusY: 0.5,

  worldId: 'shinkai',
  actionMode: 'auto',
  outfitId: 'dress',

  transition: {
    active: false,
    fromId: 'shinkai',
    toId: 'ghibli',
    elapsed: 0,
    duration: 0.9,
    frozenProgress: null,
  },

  autoPhaseTime: 0,
  autoSubAction: 'walk',
  quoteIndex: 0,

  bubbleText: '',
  bubbleTimer: 0,

  keys: { left: false, right: false, shift: false },
  manualHoldTime: 0,
  mouseX: 0.66,
  mouseY: 0.44,

  // 点击互动粒子绽放列表
  clickBursts: [],

  fps: 60,
  fpsFrames: 0,
  fpsLastTs: performance.now(),
  pausedForQa: false,
};

function resize() {
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  state.dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(state.width * state.dpr);
  canvas.height = Math.round(state.height * state.dpr);
  canvas.style.width = `${state.width}px`;
  canvas.style.height = `${state.height}px`;
}
window.addEventListener('resize', resize);
resize();

// ==================== 镜头坐标变换工具 ====================
function getCameraTransform(W, H) {
  const z = state.cameraZoom;
  // 将焦点 (fx, fy) 映射到屏幕中稍微偏左黄金分割位 (tx, ty)
  const fx = state.cameraFocusX * W;
  const fy = state.cameraFocusY * H;
  const tx = lerp(fx, W * 0.41, clamp((z - 1) / 0.25, 0, 1));
  const ty = lerp(fy, H * 0.55, clamp((z - 1) / 0.25, 0, 1));
  return { z, fx, fy, tx, ty };
}

function worldToScreen(wx, wy) {
  const { z, fx, fy, tx, ty } = getCameraTransform(state.width, state.height);
  return {
    x: (wx - fx) * z + tx,
    y: (wy - fy) * z + ty,
  };
}

// ==================== UI & 状态同步 ====================
function syncHud() {
  const wCfg = WORLD_CONFIGS[state.worldId];
  elWorldTitle.textContent = wCfg.name;
  elWorldDot.style.background = wCfg.dotColor;
  elWorldDot.style.boxShadow = `0 0 10px ${wCfg.dotColor}`;
  elActionLabel.textContent = ACTION_LABELS[state.actionMode] || '陪伴中';

  document.body.className = `${isQaMode ? 'qa-instant ' : ''}world-${state.worldId}`;
  elBubble.classList.toggle('cyber-theme', state.worldId === 'spiderverse');

  document.querySelectorAll('[data-world]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.world === state.worldId);
  });
  document.querySelectorAll('[data-action]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.action === state.actionMode);
  });
  document.querySelectorAll('[data-outfit]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.outfit === state.outfitId);
  });
}

function showBubble(text, duration = 4.6) {
  state.bubbleText = text;
  state.bubbleTimer = duration;
  elBubbleText.textContent = text;
  elBubble.classList.add('visible');
}

function hideBubble() {
  state.bubbleTimer = 0;
  elBubble.classList.remove('visible');
}

function nextWorldQuote(worldId) {
  const quotes = WORLD_CONFIGS[worldId].quotes;
  const text = quotes[state.quoteIndex % quotes.length];
  state.quoteIndex++;
  return text;
}

function switchWorld(targetId, instant = false) {
  if (!WORLD_CONFIGS[targetId]) return;
  audioEngine.setWorld(targetId);
  if (instant || targetId === state.worldId) {
    state.worldId = targetId;
    state.transition.active = false;
    state.transition.frozenProgress = null;
    syncHud();
    return;
  }
  state.transition.active = true;
  state.transition.fromId = state.worldId;
  state.transition.toId = targetId;
  state.transition.elapsed = 0;
  state.transition.frozenProgress = null;
  state.worldId = targetId;
  syncHud();
  showBubble(nextWorldQuote(targetId), 4.5);
}

function setActionMode(act) {
  if (!ACTION_LABELS[act]) return;
  state.actionMode = act;
  state.autoPhaseTime = 0;
  if (act === 'wave') {
    showBubble(nextWorldQuote(state.worldId), 5.0);
  } else if (act === 'sit') {
    const sitQuotes = {
      shinkai: '坐下来喝口冰麦茶吧～海风吹得好舒服呀。',
      ghibli: '坐在草坡木桩上吹风、喝口冰麦茶，真惬意呢～',
      spiderverse: '在霓虹街头稍微歇会儿脚，冰麦茶居然也带着赛博反光！',
    };
    showBubble(sitQuotes[state.worldId], 5.2);
  } else if (act === 'run') {
    showBubble('跟上我呀～前面风景超美的！', 3.4);
  } else if (act === 'walk') {
    hideBubble();
  }
  syncHud();
}

function setOutfit(id) {
  if (!OUTFIT_CONFIGS[id]) return;
  state.outfitId = id;
  rig.setOutfit(id);
  syncHud();
}

// 点击画面绽放星光/樱花/霓虹粒子并触发小夏开心笑颜与元气小跳
function spawnClickBurst(screenX, screenY) {
  const particles = [];
  const count = 18;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const speed = 55 + Math.random() * 115;
    particles.push({
      x: screenX,
      y: screenY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 18,
      size: 3.5 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 6,
      kind: i % 3 === 0 ? 'star' : 'petal',
    });
  }
  state.clickBursts.push({
    x: screenX,
    y: screenY,
    age: 0,
    maxAge: 0.95,
    worldId: state.worldId,
    particles,
  });

  // 角色开心回应
  const charScreen = worldToScreen(state.width * 0.42, state.height * 0.62);
  rig.triggerHappyReaction(screenX - charScreen.x);
  audioEngine.playClickChime();
}

// 绑定 HUD
document.querySelectorAll('[data-world]').forEach((btn) => {
  btn.addEventListener('click', () => switchWorld(btn.dataset.world, false));
});
document.querySelectorAll('[data-action]').forEach((btn) => {
  btn.addEventListener('click', () => setActionMode(btn.dataset.action));
});
document.querySelectorAll('[data-outfit]').forEach((btn) => {
  btn.addEventListener('click', () => setOutfit(btn.dataset.outfit));
});
if (elAudioBtn) {
  elAudioBtn.addEventListener('click', async () => {
    const on = await audioEngine.toggle();
    elAudioBtn.textContent = on ? '🔊 氛围声' : '🔇 氛围声';
    elAudioBtn.classList.toggle('active', on);
  });
}

// 键鼠交互
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keys.right = true;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.keys.left = true;
  if (e.key === 'Shift') state.keys.shift = true;
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keys.right = false;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.keys.left = false;
  if (e.key === 'Shift') state.keys.shift = false;
});
window.addEventListener('pointermove', (e) => {
  state.mouseX = clamp(e.clientX / Math.max(1, state.width), 0, 1);
  state.mouseY = clamp(e.clientY / Math.max(1, state.height), 0, 1);
});
canvas.addEventListener('pointerdown', (e) => {
  spawnClickBurst(e.clientX, e.clientY);
});

// ==================== 仿真步进 ====================
function updateSimulation(dt) {
  const safeDt = Math.min(dt, 0.033);
  state.time += safeDt;

  // 1. 转场进度
  let transBoost = 0;
  if (state.transition.active && state.transition.frozenProgress === null) {
    state.transition.elapsed += safeDt;
    const p = state.transition.elapsed / state.transition.duration;
    transBoost = Math.sin(clamp(p, 0, 1) * Math.PI);
    if (p >= 1) {
      state.transition.active = false;
    }
  } else if (state.transition.active && state.transition.frozenProgress !== null) {
    transBoost = Math.sin(state.transition.frozenProgress * Math.PI);
  }

  // 2. 动作与速度决策
  const manualDir = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0);
  let effectiveAction = 'walk';
  let desiredSpeed = 0;

  if (manualDir !== 0) {
    state.manualHoldTime += safeDt;
    const isRunning = state.keys.shift || state.manualHoldTime > 1.35;
    state.facing = manualDir;
    effectiveAction = isRunning ? 'run' : 'walk';
    desiredSpeed = manualDir * (isRunning ? 240 : 112);
  } else {
    state.manualHoldTime = 0;
    if (state.actionMode === 'auto') {
      state.autoPhaseTime = (state.autoPhaseTime + safeDt) % 15.0;
      const t = state.autoPhaseTime;
      state.facing = 1;
      if (t < 6.0) {
        effectiveAction = 'walk';
        desiredSpeed = 108;
      } else if (t < 9.6) {
        if (state.autoSubAction !== 'wave') {
          showBubble(nextWorldQuote(state.worldId), 3.6);
        }
        effectiveAction = 'wave';
        desiredSpeed = 0;
      } else if (t < 12.4) {
        effectiveAction = 'run';
        desiredSpeed = 225;
      } else {
        effectiveAction = 'walk';
        desiredSpeed = 112;
      }
      state.autoSubAction = effectiveAction;
    } else if (state.actionMode === 'walk') {
      effectiveAction = 'walk';
      desiredSpeed = 110 * state.facing;
    } else if (state.actionMode === 'run') {
      effectiveAction = 'run';
      desiredSpeed = 235 * state.facing;
    } else if (state.actionMode === 'wave') {
      effectiveAction = 'wave';
      desiredSpeed = 0;
    } else if (state.actionMode === 'sit') {
      effectiveAction = 'sit';
      desiredSpeed = 0;
    }
  }

  state.speed = damp(state.speed, desiredSpeed, 7.5, safeDt);
  state.cameraX += state.speed * safeDt;

  // 3. 电影景别运镜平滑推进（回头招手 1.24x / 坐下歇脚 1.26x 温馨中近景，走路/小跑丝滑拉回 1.0x 全景！）
  const targetZoom = effectiveAction === 'wave' ? 1.24 : effectiveAction === 'sit' ? 1.26 : 1.0;
  const targetFocusX = effectiveAction === 'wave' || effectiveAction === 'sit' ? 0.42 : 0.5;
  const targetFocusY = effectiveAction === 'sit' ? 0.655 : effectiveAction === 'wave' ? 0.585 : 0.5;

  state.cameraZoom = damp(state.cameraZoom, targetZoom, 4.8, safeDt);
  state.cameraFocusX = damp(state.cameraFocusX, targetFocusX, 4.8, safeDt);
  state.cameraFocusY = damp(state.cameraFocusY, targetFocusY, 4.8, safeDt);

  // 4. 气泡与说话同步
  if (state.bubbleTimer > 0) {
    state.bubbleTimer -= safeDt;
    if (state.bubbleTimer <= 0) {
      hideBubble();
    }
  }
  rig.setTalking(state.bubbleTimer > 0.35);
  rig.setAction(effectiveAction);

  // 5. 更新点击互动绽放粒子
  for (let i = state.clickBursts.length - 1; i >= 0; i--) {
    const b = state.clickBursts[i];
    b.age += safeDt;
    for (const p of b.particles) {
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.vx *= Math.pow(0.92, safeDt * 60);
      p.vy = p.vy * Math.pow(0.92, safeDt * 60) + 42 * safeDt;
      p.rot += p.rotSpeed * safeDt;
    }
    if (b.age >= b.maxAge) {
      state.clickBursts.splice(i, 1);
    }
  }

  // 6. 实时风场与精绘骨骼更新
  const W = state.width;
  const H = state.height;
  const groundY = H * 0.805;
  const charScale = clamp(H / 720, 0.72, 1.32);
  const rootX = W * 0.42;

  const { windX, windY } = worldEngine.getWind(state.worldId, state.time, transBoost);
  rig.update(safeDt, {
    rootX,
    groundY,
    scale: charScale,
    speed: state.speed,
    facing: state.facing,
    windX,
    windY,
    mouseX: state.mouseX,
    mouseY: state.mouseY,
    viewportW: W,
    viewportH: H,
  });

  updateBubblePosition(W, H, charScale);
}

function updateBubblePosition(W, H, charScale) {
  if (!elBubble.classList.contains('visible')) return;
  const rawHeadX = rig.lastPose.headX || W * 0.42;
  const rawHeadY = rig.lastPose.headY || H * 0.42;
  const scr = worldToScreen(rawHeadX, rawHeadY);
  const bw = elBubble.offsetWidth || 240;
  const bh = elBubble.offsetHeight || 64;

  const bx = clamp(scr.x + 54 * charScale * state.cameraZoom, 20, W - bw - 22);
  const by = clamp(scr.y - bh + 18 * charScale, 74, H - bh - 110);
  elBubble.style.left = `${Math.round(bx)}px`;
  elBubble.style.top = `${Math.round(by)}px`;
}

// ==================== 主渲染 ====================
function renderClickBursts(ctx) {
  for (const b of state.clickBursts) {
    const t = clamp(b.age / b.maxAge, 0, 1);
    const alpha = 1 - t * t;
    const isCyber = b.worldId === 'spiderverse';
    const isGhibli = b.worldId === 'ghibli';

    // 柔和扩散光环
    ctx.save();
    ctx.globalAlpha = alpha * 0.65;
    ctx.strokeStyle = isCyber ? '#00f2ff' : isGhibli ? '#fff49c' : '#ffe6f2';
    ctx.lineWidth = 2.2 * (1 - t * 0.5);
    ctx.beginPath();
    ctx.arc(b.x, b.y, 10 + t * 58, 0, Math.PI * 2);
    ctx.stroke();

    // 粒子星芒 / 花瓣 / 棱镜碎块
    for (const p of b.particles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = alpha;
      if (isCyber) {
        ctx.fillStyle = p.kind === 'star' ? '#00f2ff' : '#ff2a9d';
        ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
      } else if (p.kind === 'star') {
        ctx.fillStyle = isGhibli ? '#fff5a0' : '#fffdf0';
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2;
          ctx.lineTo(Math.cos(a) * p.size, Math.sin(a) * p.size);
          ctx.lineTo(Math.cos(a + Math.PI / 4) * p.size * 0.35, Math.sin(a + Math.PI / 4) * p.size * 0.35);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = isGhibli ? '#ffffff' : '#ffd2e4';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

function renderFrame() {
  const W = state.width;
  const H = state.height;
  const groundY = H * 0.805;
  const charScale = clamp(H / 720, 0.72, 1.32);
  const rootX = W * 0.42;

  ctx.save();
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

  // 应用平滑电影景别镜头变换（中近景推镜 / 全景拉回）
  const cam = getCameraTransform(W, H);
  ctx.save();
  ctx.translate(cam.tx, cam.ty);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.fx, -cam.fy);

  const drawCharWithProp = (worldIdForLighting) => {
    worldEngine.renderSeatProp(ctx, rootX, groundY, worldIdForLighting, rig.weights.sit, state.time);
    rig.render(ctx, rootX, groundY, charScale, worldIdForLighting, state.time);
  };

  if (state.transition.active) {
    const p = state.transition.frozenProgress !== null
      ? state.transition.frozenProgress
      : clamp(state.transition.elapsed / state.transition.duration, 0, 1);
    worldEngine.renderTransitionScene(
      ctx,
      W,
      H,
      groundY,
      state.transition.fromId,
      state.transition.toId,
      p,
      state.cameraX,
      state.time,
      drawCharWithProp
    );
  } else {
    worldEngine.renderBackground(ctx, W, H, groundY, state.worldId, state.cameraX, state.time);
    drawCharWithProp(state.worldId);
    worldEngine.renderForeground(ctx, W, H, groundY, state.worldId, state.cameraX, state.time);
  }

  ctx.restore();

  // 屏幕空间点击互动绽放特效
  renderClickBursts(ctx);

  ctx.restore();
}

// ==================== 60fps 主循环 ====================
let lastTs = performance.now();
function loop(now) {
  const dt = Math.min((now - lastTs) / 1000, 0.05);
  lastTs = now;

  if (!state.pausedForQa) {
    updateSimulation(dt);
    renderFrame();
    state.fpsFrames++;
    if (now - state.fpsLastTs >= 500) {
      state.fps = Math.round((state.fpsFrames * 1000) / (now - state.fpsLastTs));
      state.fpsFrames = 0;
      state.fpsLastTs = now;
      elFpsPill.textContent = `${state.fps} FPS`;
    }
  } else {
    state.fpsFrames = 0;
    state.fpsLastTs = now;
  }

  requestAnimationFrame(loop);
}

syncHud();
for (let i = 0; i < 72; i++) {
  updateSimulation(1 / 60);
}
if (!isQaMode) {
  showBubble('海风好舒服呀～走吧，今天我带你逛逛这三个世界！', 4.6);
}
requestAnimationFrame(loop);

// ==================== QA 与外部精确控制钩子 ====================
window.__DEMO__ = {
  whenReady() {
    return rig.assetsPromise;
  },
  setWorld(id, instant = true) {
    switchWorld(id, instant);
    renderFrame();
  },
  startTransition(fromId, toId, progress = 0.45) {
    state.transition.active = true;
    state.transition.fromId = fromId;
    state.transition.toId = toId;
    state.transition.frozenProgress = progress;
    state.worldId = toId;
    syncHud();
    renderFrame();
  },
  clearTransition() {
    state.transition.active = false;
    state.transition.frozenProgress = null;
    renderFrame();
  },
  setAction(act) {
    setActionMode(act);
    renderFrame();
  },
  setOutfit(id) {
    setOutfit(id);
    renderFrame();
  },
  setBubble(text) {
    if (!text) hideBubble();
    else showBubble(text, 8.0);
    updateBubblePosition(state.width, state.height, clamp(state.height / 720, 0.72, 1.32));
  },
  setMouse(nx, ny) {
    state.mouseX = clamp(nx, 0, 1);
    state.mouseY = clamp(ny, 0, 1);
  },
  triggerClick(nx, ny) {
    spawnClickBurst(nx * state.width, ny * state.height);
  },
  stepTo(sec) {
    const dt = 1 / 60;
    const steps = Math.max(1, Math.round(sec / dt));
    for (let i = 0; i < steps; i++) {
      updateSimulation(dt);
    }
    renderFrame();
  },
  setPaused(p) {
    state.pausedForQa = !!p;
  },
  getState() {
    return {
      assetsReady: rig.assetsReady,
      worldId: state.worldId,
      actionMode: state.actionMode,
      outfitId: state.outfitId,
      fps: state.fps,
      cameraZoom: state.cameraZoom,
      happyBlend: rig.happyBlend,
      groundY: state.height * 0.805,
      lowestFootY: rig.lastPose.lowestFootY,
      footGroundDelta: rig.lastPose.lowestFootY - state.height * 0.805,
      sitBlend: rig.weights.sit,
    };
  },
};
