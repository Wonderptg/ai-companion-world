import * as THREE from '../vendor/three.module.min.js';
import { XiaoxiaRig2D, OUTFITS } from './rig2d-sprite.js';
import { SpatialSoundscape } from './soundscape.js';
import {
  buildSummerRoomWorld,
  buildSeaRailwayWorld,
  buildSplitFictionBridgeWorld,
} from './worlds-3d.js';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/* ===================== SCENE, RENDERER & AUDIO SETUP ===================== */

const container = document.getElementById('viewport');
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 220);
const soundscape = new SpatialSoundscape();

/* ===================== BUILD 3 PURE-CODE V2 3D WORLDS ===================== */

const worlds = {
  room: buildSummerRoomWorld(),
  sea: buildSeaRailwayWorld(),
  bridge: buildSplitFictionBridgeWorld({
    onStepActivate(stepIdx) {
      soundscape.playStepNote(stepIdx);
    },
  }),
};

for (const w of Object.values(worlds)) {
  w.group.visible = false;
  scene.add(w.group);
}

/* ===================== 2.5D THEATRICAL RIG IN 3D SPACE ===================== */

const rig2d = new XiaoxiaRig2D(640, 960);

const charTexture = new THREE.CanvasTexture(rig2d.canvas);
charTexture.colorSpace = THREE.SRGBColorSpace;
charTexture.minFilter = THREE.LinearFilter;
charTexture.magFilter = THREE.LinearFilter;
charTexture.generateMipmaps = false;

// Custom HD-2D Character Shader: crisp alpha cutout + true Z-buffer depth + environmental tint & Rim Light
const charMat = new THREE.ShaderMaterial({
  transparent: true,
  depthTest: true,
  depthWrite: true,
  side: THREE.DoubleSide,
  uniforms: {
    uMap: { value: charTexture },
    uAmbientTint: { value: new THREE.Color('#FFF8EC') },
    uRimColor: { value: new THREE.Color('#FFD97D') },
    uRimStrength: { value: 0.4 },
    uTexel: { value: new THREE.Vector2(1 / 640, 1 / 960) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D uMap;
    uniform vec3 uAmbientTint;
    uniform vec3 uRimColor;
    uniform float uRimStrength;
    uniform vec2 uTexel;
    varying vec2 vUv;

    void main() {
      vec4 tex = texture2D(uMap, vUv);
      if (tex.a < 0.16) discard;

      // Subtle silhouette rim light computed from alpha gradient (zero white/green halo!)
      float aL = texture2D(uMap, vUv + vec2(-uTexel.x * 6.0, 0.0)).a;
      float aR = texture2D(uMap, vUv + vec2(uTexel.x * 6.0, 0.0)).a;
      float aU = texture2D(uMap, vUv + vec2(0.0, uTexel.y * 6.0)).a;
      float rimEdge = clamp((1.0 - aL) * 0.8 + (1.0 - aU) * 0.72 + (1.0 - aR) * 0.3, 0.0, 1.0);

      // Gentle environmental color grading preserving theatrical skin & hair fidelity
      vec3 col = tex.rgb * mix(vec3(1.0), uAmbientTint, 0.36);
      col += uRimColor * rimEdge * uRimStrength * 0.62;
      col *= mix(0.96, 1.03, vUv.y);

      // Clean smooth alpha edge without dark fringe
      float smoothA = smoothstep(0.16, 0.42, tex.a);
      gl_FragColor = vec4(col, smoothA);
    }
  `,
});

const charHeight = 2.12;
const charWidth = charHeight * (640 / 960);
const charGeo = new THREE.PlaneGeometry(charWidth, charHeight);
// Align feet soles (canvas y = 934/960 -> bottom 2.7%) precisely onto 3D ground y = 0.0!
charGeo.translate(0, charHeight * 0.5 - charHeight * 0.027, 0);

const charMesh = new THREE.Mesh(charGeo, charMat);
charMesh.renderOrder = 2;

function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, 'rgba(18, 12, 24, 0.54)');
  g.addColorStop(0.55, 'rgba(18, 12, 24, 0.24)');
  g.addColorStop(1, 'rgba(18, 12, 24, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const shadowMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(1.16, 0.64),
  new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
  })
);
shadowMesh.rotation.x = -Math.PI / 2;
shadowMesh.position.y = 0.015;

const charPivot = new THREE.Group();
charPivot.add(charMesh);
charPivot.add(shadowMesh);
scene.add(charPivot);

/* ===================== STATE & CAMERA CONTROLLER ===================== */

const state = {
  worldId: 'room',
  mode: 'tour',
  outfitId: 'summer',
  userLockedOutfit: false,
  pos: new THREE.Vector3(0.88, 0, 1.48),
  facing: 'front',
  action: 'wave',
  speech: '',
  camYaw: 0.12,
  camPitch: 0.2,
  camDist: 5.4,
  targetCamYaw: 0.12,
  targetCamPitch: 0.2,
  targetCamDist: 5.4,
  camTarget: new THREE.Vector3(0.3, 1.15, 0.6),
  tourTime: 0,
  warpAlpha: 0,
  warpCooldown: 0,
};

const keys = new Set();
const warpOverlay = document.getElementById('warp-overlay');
const speechBubble = document.getElementById('speech-bubble');
const speechText = document.getElementById('speech-text');
const fpsBadge = document.getElementById('fps-badge');
const worldTitleEl = document.getElementById('world-title');
const outfitBtnLabel = document.getElementById('outfit-label');
const audioBtn = document.getElementById('btn-audio');

function setSpeech(text) {
  if (state.speech === text) return;
  state.speech = text;
  if (text) {
    speechText.textContent = text;
    speechBubble.classList.add('visible');
    rig2d.setState({ speaking: true });
  } else {
    speechBubble.classList.remove('visible');
    rig2d.setState({ speaking: false });
  }
}

function triggerWarpFlash() {
  state.warpAlpha = 1.0;
}

function switchWorld(id, { keepCamera = false, withFlash = false } = {}) {
  if (!worlds[id]) return;
  if (withFlash) triggerWarpFlash();

  for (const [wid, w] of Object.entries(worlds)) {
    w.group.visible = wid === id;
  }
  state.worldId = id;
  soundscape.setWorld(id);
  const active = worlds[id];

  scene.fog = new THREE.FogExp2(active.fogColor, active.fogDensity);
  scene.background = new THREE.Color(active.fogColor);

  charMat.uniforms.uAmbientTint.value.copy(active.ambientTint);
  charMat.uniforms.uRimColor.value.copy(active.rimColor);
  charMat.uniforms.uRimStrength.value = active.rimStrength;
  rig2d.setState({ windStrength: active.windStrength });

  if (!keepCamera) {
    state.targetCamYaw = active.defaultCamera.yaw;
    state.targetCamPitch = active.defaultCamera.pitch;
    state.targetCamDist = active.defaultCamera.dist;
    state.camYaw = active.defaultCamera.yaw;
    state.camPitch = active.defaultCamera.pitch;
    state.camDist = active.defaultCamera.dist;
  }

  if (state.mode === 'free') {
    if (id === 'room') {
      state.pos.set(0.88, 0, 1.46);
      state.facing = 'front';
      state.action = 'wave';
    } else if (id === 'sea') {
      state.pos.set(0.08, 0, 1.2);
      state.facing = 'front';
      state.action = 'idle';
      active.seedRipplesAt?.(0.08, 1.2);
    } else if (id === 'bridge') {
      state.pos.set(0.0, 0, 1.2);
      state.facing = 'front';
      state.action = 'reach';
    }
  }

  worldTitleEl.textContent = active.name;
  document.querySelectorAll('[data-world]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.world === id);
  });
}

function setOutfit(id, userTriggered = false) {
  if (!OUTFITS[id]) return;
  state.outfitId = id;
  if (userTriggered) state.userLockedOutfit = true;
  rig2d.setOutfit(id);
  outfitBtnLabel.textContent = OUTFITS[id].shortLabel;
}

function setMode(m) {
  state.mode = m === 'free' ? 'free' : 'tour';
  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === state.mode);
  });
  if (state.mode === 'free') {
    setSpeech('自由漫游模式：用 WASD / 方向键控制我走动，拖拽鼠标可旋转 3D 镜头哦！');
  }
}

/* ===================== V2 CINEMATIC GUIDED TOUR TIMELINE ===================== */

const TOUR_DURATION = 44.0;

function evaluateTour(t) {
  const ct = t % TOUR_DURATION;

  // Phase 1: Summer Room (0 .. 21.0s)
  if (ct < 21.0) {
    if (state.worldId !== 'room') {
      switchWorld('room', { withFlash: ct < 1.0 && t > 2.0 });
      if (!state.userLockedOutfit) setOutfit('summer', false);
    }

    if (ct < 5.8) {
      state.pos.set(0.88, 0, 1.48);
      state.facing = 'front';
      state.action = 'wave';
      rig2d.setState({ moveSpeed: 0 });
      state.targetCamYaw = 0.14 + Math.sin(ct * 0.45) * 0.06;
      state.targetCamPitch = 0.2;
      state.targetCamDist = 5.25;
      setSpeech('听，窗边的玻璃风铃响了呢～要不要跟我一起去门那边的世界看看？');
    } else if (ct < 14.0) {
      const p = (ct - 5.8) / 8.2;
      let x, z;
      if (p < 0.34) {
        const u = smoothstep(0, 0.34, p);
        x = lerp(0.88, 1.56, u);
        z = lerp(1.48, 0.35, u);
        state.facing = 'right';
      } else if (p < 0.72) {
        const u = smoothstep(0.34, 0.72, p);
        x = lerp(1.56, 0.12, u);
        z = lerp(0.35, -1.35, u);
        state.facing = 'back';
      } else {
        const u = smoothstep(0.72, 1.0, p);
        x = lerp(0.12, 0.0, u);
        z = lerp(-1.35, -2.6, u);
        state.facing = 'back';
      }
      state.pos.set(x, 0, z);
      state.action = 'walk';
      rig2d.setState({ moveSpeed: 1.2 });
      state.targetCamYaw = lerp(0.16, -0.05, p);
      state.targetCamPitch = lerp(0.21, 0.16, p);
      state.targetCamDist = lerp(5.35, 4.95, p);
      setSpeech('绕过矮木桌往里面走啦，小心别碰洒桌上的冰麦茶哦～');
    } else {
      const p = (ct - 14.0) / 7.0;
      const z = lerp(-2.6, -6.45, smoothstep(0, 1, p));
      state.pos.set(0.0, 0, z);
      state.facing = 'back';
      state.action = 'walk';
      rig2d.setState({ moveSpeed: 1.25 });
      state.targetCamYaw = Math.sin(p * Math.PI) * 0.08;
      state.targetCamPitch = 0.14;
      state.targetCamDist = 4.75;
      setSpeech('拨开随风轻摆的暖帘，跨过次元鸟居，前面就是海上的铁道啦！');
    }
    return;
  }

  // Phase 2: Miyazaki Sea Railway (21.0 .. 32.0s)
  if (ct < 32.0) {
    if (state.worldId !== 'sea') {
      switchWorld('sea', { withFlash: true });
      if (!state.userLockedOutfit) setOutfit('sailor', false);
    }
    const localT = ct - 21.0;
    if (localT < 5.4) {
      const p = smoothstep(0, 5.4, localT);
      state.pos.set(0.12, 0, lerp(2.6, -1.6, p));
      state.facing = 'back';
      state.action = 'walk';
      rig2d.setState({ moveSpeed: 1.15 });
      state.targetCamYaw = lerp(0.28, 0.18, p);
      state.targetCamPitch = 0.18;
      state.targetCamDist = 5.55;
      setSpeech('夕阳把浅海染成了金色镜子，踩下去会溅起晶莹的水花与涟漪呢～');
    } else if (localT < 8.4) {
      state.pos.set(0.12, 0, -1.6);
      state.facing = 'front';
      state.action = 'wave';
      rig2d.setState({ moveSpeed: 0 });
      state.targetCamYaw = 0.24;
      state.targetCamPitch = 0.16;
      state.targetCamDist = 5.0;
      setSpeech('看远处那列亮着暖黄车窗的海上列车！再往前走就是异世界星桥啦！');
    } else {
      const p = smoothstep(8.4, 11.0, localT);
      state.pos.set(0.12, 0, lerp(-1.6, -6.2, p));
      state.facing = 'back';
      state.action = 'walk';
      rig2d.setState({ moveSpeed: 1.3 });
      state.targetCamYaw = 0.08;
      state.targetCamPitch = 0.15;
      state.targetCamDist = 5.2;
    }
    return;
  }

  // Phase 3: Split Fiction Floating Star Bridge (32.0 .. 44.0s)
  if (state.worldId !== 'bridge') {
    switchWorld('bridge', { withFlash: true });
    if (!state.userLockedOutfit) setOutfit('neon', false);
  }
  const localT = ct - 32.0;
  if (localT < 6.4) {
    const p = smoothstep(0, 6.4, localT);
    state.pos.set(0.0, 0, lerp(2.8, -8.5, p));
    state.facing = 'back';
    state.action = 'walk';
    rig2d.setState({ moveSpeed: 1.35 });
    state.targetCamYaw = lerp(-0.24, 0.3, p);
    state.targetCamPitch = 0.21;
    state.targetCamDist = 6.0;
    setSpeech('每踏上一级悬浮石阶，就会点亮能量光环与治愈音符哦！');
  } else {
    const p = smoothstep(6.4, 12.0, localT);
    state.pos.set(0.0, 0, -8.5);
    state.facing = 'front';
    state.action = 'reach';
    rig2d.setState({ moveSpeed: 0 });
    state.targetCamYaw = lerp(0.3, -0.36, p);
    state.targetCamPitch = 0.18;
    state.targetCamDist = 5.3;
    setSpeech('前方就是旋转的星海传送门啦，拉住我的手一起跃迁吧！');
  }
}

/* ===================== FREE ROAM MOVEMENT & COLLISION ===================== */

let wasFreeMoving = false;

function updateFreeRoam(dt) {
  let mx = 0;
  let mz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;

  const moving = mx !== 0 || mz !== 0;
  if (moving) {
    wasFreeMoving = true;
    const len = Math.hypot(mx, mz);
    mx /= len;
    mz /= len;

    const cosY = Math.cos(state.camYaw);
    const sinY = Math.sin(state.camYaw);
    const wx = mx * cosY + mz * sinY;
    const wz = -mx * sinY + mz * cosY;

    const speed = 2.65;
    let nextX = state.pos.x + wx * speed * dt;
    let nextZ = state.pos.z + wz * speed * dt;

    const b = worlds[state.worldId].bounds;
    nextX = clamp(nextX, b.minX, b.maxX);
    nextZ = clamp(nextZ, b.minZ, b.maxZ);

    if (state.worldId === 'room') {
      const txMin = -1.16, txMax = 1.16, tzMin = -0.52, tzMax = 0.98;
      if (nextX > txMin && nextX < txMax && nextZ > tzMin && nextZ < tzMax) {
        const dxL = Math.abs(nextX - txMin);
        const dxR = Math.abs(txMax - nextX);
        const dzF = Math.abs(tzMax - nextZ);
        const dzB = Math.abs(nextZ - tzMin);
        const m = Math.min(dxL, dxR, dzF, dzB);
        if (m === dxL) nextX = txMin;
        else if (m === dxR) nextX = txMax;
        else if (m === dzF) nextZ = tzMax;
        else nextZ = tzMin;
      }
    }

    state.pos.x = nextX;
    state.pos.z = nextZ;

    if (Math.abs(mz) >= Math.abs(mx) * 0.85) {
      state.facing = mz < 0 ? 'back' : 'front';
    } else {
      state.facing = mx < 0 ? 'left' : 'right';
    }
    state.action = 'walk';
    rig2d.setState({ moveSpeed: 1.4 });

    if (state.warpCooldown <= 0) {
      if (state.worldId === 'room' && state.pos.z < -6.3) {
        state.warpCooldown = 2.0;
        switchWorld('sea', { withFlash: true });
      } else if (state.worldId === 'sea' && state.pos.z < -11.4) {
        state.warpCooldown = 2.0;
        switchWorld('bridge', { withFlash: true });
      } else if (state.worldId === 'bridge' && state.pos.z < -13.5) {
        state.warpCooldown = 2.0;
        switchWorld('room', { withFlash: true });
      }
    }
  } else {
    if (wasFreeMoving) {
      wasFreeMoving = false;
      rig2d.setState({ moveSpeed: 0 });
      if (state.action === 'walk') {
        state.action = 'idle';
      }
    }
  }
}

/* ===================== CAMERA UPDATE + PORTAL FOV TENSION ===================== */

function updateCamera(dt, snap = false) {
  const smooth = snap ? 1 : clamp(dt * 5.8, 0, 1);
  state.camYaw = lerp(state.camYaw, state.targetCamYaw, smooth);
  state.camPitch = lerp(state.camPitch, state.targetCamPitch, smooth);
  state.camDist = lerp(state.camDist, state.targetCamDist, smooth);

  // Subtle immersive cinematic FOV widening when approaching the colossal vortex portal in World 3!
  let targetFov = 42;
  if (state.worldId === 'bridge') {
    const portalProx = clamp((-state.pos.z - 2.0) / 11.0, 0, 1);
    targetFov = 42 + portalProx * 6.5;
  }
  if (Math.abs(camera.fov - targetFov) > 0.02) {
    camera.fov = snap ? targetFov : lerp(camera.fov, targetFov, clamp(dt * 4.0, 0, 1));
    camera.updateProjectionMatrix();
  }

  const active = worlds[state.worldId];
  const focusY = active.defaultCamera.targetY;
  const focusX = state.worldId === 'room' ? lerp(0, state.pos.x, 0.45) : state.pos.x * 0.65;
  const focusZ = state.worldId === 'room' ? clamp(state.pos.z + 0.15, -5.2, 1.3) : state.pos.z;

  if (snap) {
    state.camTarget.set(focusX, focusY, focusZ);
  } else {
    state.camTarget.x = lerp(state.camTarget.x, focusX, clamp(dt * 4.5, 0, 1));
    state.camTarget.y = lerp(state.camTarget.y, focusY, clamp(dt * 4.5, 0, 1));
    state.camTarget.z = lerp(state.camTarget.z, focusZ, clamp(dt * 4.5, 0, 1));
  }

  const cp = Math.cos(state.camPitch);
  const sp = Math.sin(state.camPitch);
  const sy = Math.sin(state.camYaw);
  const cy = Math.cos(state.camYaw);

  camera.position.set(
    state.camTarget.x + sy * cp * state.camDist,
    Math.max(0.45, state.camTarget.y + sp * state.camDist),
    state.camTarget.z + cy * cp * state.camDist
  );
  camera.lookAt(state.camTarget);
}

/* ===================== INPUT & UI BINDINGS ===================== */

window.addEventListener('keydown', (e) => {
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    keys.add(e.code);
    if (state.mode === 'tour') setMode('free');
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

let isDragging = false;
let dragLastX = 0;
let dragLastY = 0;

renderer.domElement.addEventListener('pointerdown', (e) => {
  isDragging = true;
  dragLastX = e.clientX;
  dragLastY = e.clientY;
});
window.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  const dx = e.clientX - dragLastX;
  const dy = e.clientY - dragLastY;
  dragLastX = e.clientX;
  dragLastY = e.clientY;
  state.targetCamYaw = clamp(state.targetCamYaw - dx * 0.006, -1.35, 1.35);
  state.targetCamPitch = clamp(state.targetCamPitch + dy * 0.0045, 0.04, 0.65);
});
window.addEventListener('pointerup', () => {
  isDragging = false;
});
renderer.domElement.addEventListener(
  'wheel',
  (e) => {
    state.targetCamDist = clamp(state.targetCamDist + e.deltaY * 0.004, 3.3, 9.2);
  },
  { passive: true }
);

document.querySelectorAll('[data-world]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setMode('free');
    switchWorld(btn.dataset.world, { withFlash: true });
    if (btn.dataset.world === 'room') setSpeech('欢迎回到夏日和室！听风铃声，试试用 WASD 绕到矮桌后方吧～');
    if (btn.dataset.world === 'sea') setSpeech('海上浅滩铁道的夕阳好美呀，踩下去会溅起水花和涟漪哦！');
    if (btn.dataset.world === 'bridge') setSpeech('欢迎来到异世界浮空星桥！开启氛围声，走一步就能弹出水晶音符～');
  });
});

document.querySelectorAll('[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setMode(btn.dataset.mode);
    if (state.mode === 'tour') state.tourTime = 0;
  });
});

document.getElementById('btn-wave').addEventListener('click', () => {
  setMode('free');
  state.facing = 'front';
  state.action = 'wave';
  setSpeech('嗨～我在 3D 剧场世界里向你微笑挥手呢！');
});

document.getElementById('btn-sit').addEventListener('click', () => {
  setMode('free');
  state.facing = 'front';
  state.action = 'sit';
  if (state.worldId === 'room') {
    state.pos.set(-0.48, 0, 1.38);
    setSpeech('坐在榻榻米坐垫上听着玻璃风铃喝冰麦茶，真惬意呀～');
  } else {
    setSpeech('稍微坐下来吹吹风休息一下吧～');
  }
});

const outfitOrder = ['summer', 'sailor', 'neon'];
document.getElementById('btn-outfit').addEventListener('click', () => {
  const next = outfitOrder[(outfitOrder.indexOf(state.outfitId) + 1) % outfitOrder.length];
  setOutfit(next, true);
  setSpeech(`换上「${OUTFITS[next].label}」啦，好不好看？`);
});

audioBtn.addEventListener('click', () => {
  const on = soundscape.toggle();
  audioBtn.textContent = on ? '🔊 氛围声' : '🔇 氛围声';
  audioBtn.classList.toggle('active', on);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ===================== DEBUG & QA HOOK: window.__DEMO3D__ ===================== */

let fpsSmooth = 60;

window.__DEMO3D__ = {
  async ready() {
    await rig2d.readyPromise;
    renderFrame(0.016);
    return true;
  },
  isReady() {
    return rig2d.ready;
  },
  setWorld(id) {
    switchWorld(id, { keepCamera: false, withFlash: false });
    state.warpAlpha = 0;
    warpOverlay.style.opacity = '0';
    worlds[state.worldId].update(clockElapsed, 0.016, state.pos);
    updateCamera(0.016, true);
    renderFrame(0.016);
  },
  setMode(m) {
    setMode(m);
  },
  setPose(x, z, facing = 'front', action = 'idle') {
    state.mode = 'free';
    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === 'free');
    });
    state.pos.set(x, 0, z);
    state.facing = facing;
    state.action = action;
    rig2d.setState({ facing, action, moveSpeed: action === 'walk' ? 1.2 : 0 });
    rig2d.snapActionBlends();
    rig2d.update(0.016);
    if (state.worldId === 'sea') {
      worlds.sea.seedRipplesAt(x, z);
    }
    if (state.worldId === 'bridge') {
      worlds.bridge.seedStepPulseAt(z);
    }
    for (let i = 0; i < 12; i++) {
      worlds[state.worldId].update(clockElapsed + i * 0.04, 0.05, state.pos);
    }
    if (state.worldId === 'sea') {
      worlds.sea.seedRipplesAt(x, z);
    }
    if (state.worldId === 'bridge') {
      worlds.bridge.seedStepPulseAt(z);
    }
    updateCamera(0.016, true);
    renderFrame(0.016);
  },
  setOutfit(id) {
    setOutfit(id, true);
    renderFrame(0.016);
  },
  setCamera(yaw, pitch, dist) {
    if (typeof yaw === 'number') {
      state.targetCamYaw = yaw;
      state.camYaw = yaw;
    }
    if (typeof pitch === 'number') {
      state.targetCamPitch = pitch;
      state.camPitch = pitch;
    }
    if (typeof dist === 'number') {
      state.targetCamDist = dist;
      state.camDist = dist;
    }
    updateCamera(0.016, true);
    renderFrame(0.016);
  },
  setSpeech(text) {
    setSpeech(text);
  },
  getStats() {
    return {
      ready: rig2d.ready,
      fps: Math.round(fpsSmooth),
      world: state.worldId,
      mode: state.mode,
      outfit: state.outfitId,
      pos: { x: +state.pos.x.toFixed(2), z: +state.pos.z.toFixed(2) },
      facing: state.facing,
      action: state.action,
    };
  },
};

/* ===================== MAIN 60FPS ANIMATION LOOP ===================== */

let clockElapsed = 0;
let lastTime = performance.now();
let fpsFrameCount = 0;
let fpsAccum = 0;

function renderFrame(dt) {
  rig2d.setState({
    facing: state.facing,
    action: state.action,
    windStrength: worlds[state.worldId].windStrength,
  });
  rig2d.update(dt);
  rig2d.render();
  charTexture.needsUpdate = true;

  charPivot.position.copy(state.pos);
  const dx = camera.position.x - charPivot.position.x;
  const dz = camera.position.z - charPivot.position.z;
  charMesh.rotation.y = Math.atan2(dx, dz);

  const shadowScale = 1.0 + rig2d.sitBlend * 0.24 - Math.abs(rig2d.bodyBobSpring.value) * 0.006;
  shadowMesh.scale.set(shadowScale, shadowScale, 1);

  renderer.render(scene, camera);
}

function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = (now - lastTime) / 1000;
  lastTime = now;
  const dt = clamp(rawDt, 0.001, 0.05);
  clockElapsed += dt;

  fpsFrameCount++;
  fpsAccum += rawDt;
  if (fpsAccum >= 0.4) {
    const cur = fpsFrameCount / fpsAccum;
    fpsSmooth = lerp(fpsSmooth, cur, 0.45);
    fpsBadge.textContent = `${Math.round(fpsSmooth)} FPS`;
    fpsFrameCount = 0;
    fpsAccum = 0;
  }

  if (state.warpCooldown > 0) state.warpCooldown -= dt;

  if (state.mode === 'tour') {
    state.tourTime += dt;
    evaluateTour(state.tourTime);
  } else {
    updateFreeRoam(dt);
  }

  if (state.warpAlpha > 0.005) {
    state.warpAlpha = Math.max(0, state.warpAlpha - dt * 1.45);
    warpOverlay.style.opacity = state.warpAlpha.toFixed(3);
  } else if (warpOverlay.style.opacity !== '0') {
    warpOverlay.style.opacity = '0';
  }

  soundscape.update(dt);
  worlds[state.worldId].update(clockElapsed, dt, state.pos);
  updateCamera(dt, false);
  renderFrame(dt);
}

switchWorld('room', { keepCamera: false, withFlash: false });
setOutfit('summer', false);
setMode('tour');
updateCamera(0.016, true);
requestAnimationFrame(animate);
