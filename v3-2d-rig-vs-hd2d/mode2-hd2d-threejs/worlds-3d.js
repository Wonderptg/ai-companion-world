import * as THREE from '../vendor/three.module.min.js';

/* ===================== PROCEDURAL TEXTURE GENERATORS ===================== */

function createTatamiTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#DDD09C';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 3) {
    const shade = (Math.sin(y * 0.45) * 6 + ((y * 17) % 9) - 4) | 0;
    ctx.fillStyle = `rgb(${218 + shade}, ${204 + shade}, ${148 + shade})`;
    ctx.fillRect(0, y, 512, 2);
  }
  ctx.fillStyle = 'rgba(255, 250, 226, 0.16)';
  for (let x = 0; x < 512; x += 8) ctx.fillRect(x, 0, 2, 512);

  // Dark brocade heri borders
  ctx.fillStyle = '#2B483C';
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 496, 512, 16);
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(498, 0, 14, 512);

  ctx.fillStyle = 'rgba(224, 198, 128, 0.44)';
  for (let x = 18; x < 494; x += 18) {
    ctx.fillRect(x, 6, 4, 4);
    ctx.fillRect(x, 502, 4, 4);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 4);
  return tex;
}

function createWoodTexture(baseHex = '#9E683B', darkHex = '#744825', plankLines = 6) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 180; i++) {
    const y = (i / 180) * 512;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(60, 28, 10, 0.16)' : 'rgba(255, 228, 188, 0.13)';
    ctx.lineWidth = 1.5 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 64) {
      ctx.lineTo(x, y + Math.sin(x * 0.015 + i * 0.6) * 4);
    }
    ctx.stroke();
  }

  if (plankLines > 0) {
    ctx.fillStyle = darkHex;
    const step = 512 / plankLines;
    for (let i = 1; i < plankLines; i++) {
      ctx.fillRect(0, i * step - 1, 512, 2.5);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createShojiTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#FFFDF5');
  g.addColorStop(0.6, '#FAF1D9');
  g.addColorStop(1, '#EFE0BE');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = '#8F6038';
  for (let i = 0; i <= 4; i++) ctx.fillRect((i * 512) / 4 - 4, 0, 8, 512);
  for (let j = 0; j <= 6; j++) ctx.fillRect(0, (j * 512) / 6 - 4, 512, 8);
  ctx.lineWidth = 22;
  ctx.strokeStyle = '#734A28';
  ctx.strokeRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNorenTexture(symbol = '夏') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#1E345E');
  g.addColorStop(0.65, '#2A487D');
  g.addColorStop(1, '#3D67A2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 0; y < 512; y += 4) ctx.fillRect(0, y, 256, 1);

  ctx.strokeStyle = 'rgba(235, 244, 255, 0.36)';
  ctx.lineWidth = 3;
  for (let r = 0; r < 3; r++) {
    for (let x = -16; x < 280; x += 64) {
      ctx.beginPath();
      ctx.arc(x + (r % 2) * 32, 430 + r * 28, 28, Math.PI, 0);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(248, 250, 255, 0.88)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 220, 54, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(248, 250, 255, 0.92)';
  ctx.font = '600 54px "Hiragino Mincho ProN", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 128, 224);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTanzakuTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 384;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, 384);
  g.addColorStop(0, '#FFFDF9');
  g.addColorStop(0.75, '#FFF5EC');
  g.addColorStop(1, '#FFD4D8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 384);

  ctx.strokeStyle = '#E06472';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 112, 368);

  // Subtle goldfish / wave accent
  ctx.fillStyle = '#3898D8';
  ctx.font = '600 48px "Hiragino Mincho ProN", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('夏', 64, 145);
  ctx.fillText('風', 64, 225);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSketchbookPageTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFDF6';
  ctx.fillRect(0, 0, 256, 256);

  // Delicate sky watercolor sketch inside sketchbook
  const g = ctx.createLinearGradient(24, 30, 232, 160);
  g.addColorStop(0, '#8AD4FA');
  g.addColorStop(1, '#FFD2A8');
  ctx.fillStyle = g;
  ctx.fillRect(28, 32, 200, 118);

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(88, 92, 24, 0, Math.PI * 2);
  ctx.arc(118, 84, 30, 0, Math.PI * 2);
  ctx.arc(152, 95, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#9AA4B2';
  ctx.lineWidth = 2;
  for (let y = 178; y <= 222; y += 14) {
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(220, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStationSignTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#FBF7EE';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#2B6E7D';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = '#2B6E7D';
  ctx.fillRect(10, 164, 492, 18);

  ctx.fillStyle = '#213B47';
  ctx.font = 'bold 58px "Hiragino Sans", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('第六駅 · 海原', 256, 104);

  ctx.fillStyle = '#5D7B87';
  ctx.font = '600 24px sans-serif';
  ctx.fillText('UNABARA SEA RAILWAY', 256, 218);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowParticleTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.35, 'rgba(255, 250, 230, 0.78)');
  g.addColorStop(1, 'rgba(255, 250, 230, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function createPainterlyCloudTexture({
  topColor = '#FFFFFF',
  midColor = '#F3F8FF',
  shadowColor = '#B8D4F0',
  rimColor = '#FFF9E8',
} = {}) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');

  const puffs = [
    [130, 255, 95, 0.92],
    [215, 225, 118, 0.95],
    [310, 235, 112, 0.94],
    [392, 265, 86, 0.9],
    [175, 175, 92, 0.96],
    [258, 132, 108, 0.98],
    [336, 178, 88, 0.95],
    [248, 92, 68, 0.92],
    [110, 282, 72, 0.85],
    [418, 286, 65, 0.85],
  ];

  for (const [x, y, r, a] of puffs) {
    const g = ctx.createRadialGradient(x, y + r * 0.22, r * 0.1, x, y + r * 0.12, r * 1.04);
    g.addColorStop(0, shadowColor);
    g.addColorStop(0.68, shadowColor);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = a * 0.72;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y + r * 0.12, r * 1.04, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const [x, y, r, a] of puffs) {
    const g = ctx.createRadialGradient(x - r * 0.12, y - r * 0.18, r * 0.08, x, y, r * 0.96);
    g.addColorStop(0, topColor);
    g.addColorStop(0.58, midColor);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = a * 0.9;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const [x, y, r] of [
    [252, 86, 62],
    [172, 152, 72],
    [332, 160, 68],
    [212, 198, 76],
  ]) {
    const g = ctx.createRadialGradient(x - 10, y - 14, 4, x, y, r);
    g.addColorStop(0, rimColor);
    g.addColorStop(0.55, topColor);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.84;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createLinearGradient(0, 0, 0, 384);
  mask.addColorStop(0, 'rgba(0,0,0,1)');
  mask.addColorStop(0.76, 'rgba(0,0,0,1)');
  mask.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, 512, 384);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRuneRingTexture(colorA = '#3DF5FF', colorB = '#FF55DC') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const cx = 256, cy = 256;

  ctx.strokeStyle = colorA;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = colorB;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 196, 0, Math.PI * 2);
  ctx.stroke();

  // Sacred geometric star/ticks around perimeter
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? colorA : colorB;
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 198, cy + Math.sin(a) * 198);
    ctx.lineTo(cx + Math.cos(a) * 230, cy + Math.sin(a) * 230);
    ctx.stroke();

    if (i % 4 === 0) {
      ctx.fillStyle = colorA;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 214, cy + Math.sin(a) * 214, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ===================== SHARED CUSTOM SHADERS ===================== */

function createPortalVortexMaterial(colorA, colorB, coreColor) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uCore: { value: new THREE.Color(coreColor) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uCore;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float ang = atan(p.y, p.x);
        float swirl = ang + 5.0 * (1.0 - r) - uTime * 2.2;
        float arms = sin(swirl * 3.0) * 0.5 + 0.5;
        float arms2 = sin(swirl * 5.0 - uTime * 1.4) * 0.5 + 0.5;
        vec2 periodicCoord = vec2(cos(ang + r * 2.8 - uTime * 0.8), sin(ang + r * 2.8 - uTime * 0.8)) * (2.2 + r * 2.6);
        float n = noise(periodicCoord + vec2(uTime * 0.4, -uTime * 0.3));

        vec3 col = mix(uColorA, uColorB, clamp(arms * 0.62 + n * 0.52, 0.0, 1.0));
        float ring = smoothstep(0.98, 0.66, r) * smoothstep(0.12, 0.48, r);
        float coreGlow = exp(-r * 4.2);
        float rimGlow = exp(-abs(r - 0.84) * 14.0) * (0.65 + 0.35 * arms2);

        col = col * (0.58 + 0.62 * arms2) + uCore * (coreGlow * 0.92 + rimGlow * 0.68);
        float alpha = smoothstep(1.0, 0.76, r) * (0.44 + 0.52 * clamp(ring + coreGlow + rimGlow, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/* ===================== WORLD 1: 新海诚夏日和室与次元之门 (V2 剧场版) ===================== */

export function buildSummerRoomWorld() {
  const group = new THREE.Group();
  const glowTex = createGlowParticleTexture();

  // --- Warm Theatrical Summer Lighting ---
  const hemi = new THREE.HemisphereLight('#FFF6E3', '#B88D63', 1.2);
  group.add(hemi);

  const sunLight = new THREE.DirectionalLight('#FFE4A8', 2.25);
  sunLight.position.set(-7.5, 8.2, 3.8);
  group.add(sunLight);

  const portalBounce = new THREE.PointLight('#7DD3FC', 2.6, 15, 1.35);
  portalBounce.position.set(0, 2.2, -7.2);
  group.add(portalBounce);

  // --- Makoto Shinkai Cerulean Summer Sky Dome ---
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vPos;
      void main() {
        vec3 d = normalize(vPos);
        float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 horizon = vec3(0.86, 0.96, 1.0);
        vec3 mid = vec3(0.24, 0.60, 0.96);
        vec3 zenith = vec3(0.06, 0.25, 0.72);
        vec3 col = mix(horizon, mid, smoothstep(0.45, 0.68, h));
        col = mix(col, zenith, smoothstep(0.64, 0.95, h));
        vec3 sunDir = normalize(vec3(-0.75, 0.42, -0.3));
        float sun = pow(max(dot(d, sunDir), 0.0), 16.0);
        col += vec3(1.0, 0.95, 0.76) * sun * 0.72;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  group.add(new THREE.Mesh(new THREE.SphereGeometry(65, 32, 24), skyMat));

  // Painterly Shinkai Cumulus Clouds outside window & beyond Torii
  const summerCloudTex = createPainterlyCloudTexture({
    topColor: '#FFFFFF',
    midColor: '#F4F9FF',
    shadowColor: '#A9CEF2',
    rimColor: '#FFFBEF',
  });
  for (const [cx, cy, cz, sx, sy] of [
    [-22, 6.2, -11, 19, 14],
    [-19, 4.0, -2.5, 15, 11],
    [-8.0, 7.4, -28, 23, 17],
    [9.5, 7.0, -29, 22, 16],
  ]) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: summerCloudTex, transparent: true, depthWrite: false, opacity: 0.96 })
    );
    sp.position.set(cx, cy, cz);
    sp.scale.set(sx, sy, 1);
    group.add(sp);
  }

  // --- Floor: Tatami Mat Room + Wooden Engawa Corridor ---
  const tatamiTex = createTatamiTexture();
  const woodTex = createWoodTexture('#A56F42', '#6E4524', 8);
  const darkWoodTex = createWoodTexture('#724626', '#4A2B14', 4);
  const shojiTex = createShojiTexture();

  const tatamiFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 9.6),
    new THREE.MeshStandardMaterial({ map: tatamiTex, roughness: 0.86 })
  );
  tatamiFloor.rotation.x = -Math.PI / 2;
  tatamiFloor.position.set(0, 0, 0.5);
  group.add(tatamiFloor);

  // Warm sunlit window light patches projected across tatami floor
  const sunPatchMat = new THREE.MeshBasicMaterial({
    color: '#FFF4C4',
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 3; i++) {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.4), sunPatchMat);
    patch.rotation.x = -Math.PI / 2;
    patch.rotation.z = -0.18;
    patch.position.set(-0.85 + i * 0.25, 0.006, 2.2 - i * 1.9);
    group.add(patch);
  }

  const engawaWoodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.58 });
  const verandaFloor = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.14, 7.6), engawaWoodMat);
  verandaFloor.position.set(0, -0.07, -8.1);
  group.add(verandaFloor);

  const rightCorridor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 10.5), engawaWoodMat);
  rightCorridor.position.set(4.8, -0.04, 0.4);
  group.add(rightCorridor);

  // --- Walls, Columns, Ceiling & Right Shoji with Swaying Foliage Shadow! ---
  const pillarMat = new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.58 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: '#F3E9D6', roughness: 0.92 });
  const shojiMat = new THREE.MeshStandardMaterial({
    map: shojiTex,
    emissive: '#FFF5DA',
    emissiveIntensity: 0.3,
    roughness: 0.85,
  });

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 11.2),
    new THREE.MeshStandardMaterial({ color: '#8C5B34', roughness: 0.8 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0.4, 4.4, 0.4);
  group.add(ceiling);

  for (const bz of [3.2, 0.6, -1.9, -4.1]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.22, 0.22), pillarMat);
    beam.position.set(0.2, 4.28, bz);
    group.add(beam);
  }

  for (let i = 0; i < 3; i++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.6, 2.8), shojiMat);
    panel.position.set(3.65, 1.85, 2.4 - i * 2.8);
    group.add(panel);
  }

  // Animated Dappled Garden Foliage Shadow cast across right Shoji screens!
  const foliageShadowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 uv = vUv;
        float sway = sin(uTime * 1.4 + uv.y * 4.0) * 0.035;
        vec2 p = vec2(uv.x + sway, uv.y);
        float leaf1 = smoothstep(0.22, 0.08, length((p - vec2(0.28, 0.72)) * vec2(1.0, 1.5)));
        float leaf2 = smoothstep(0.26, 0.10, length((p - vec2(0.44, 0.62)) * vec2(1.1, 1.4)));
        float leaf3 = smoothstep(0.24, 0.09, length((p - vec2(0.65, 0.76)) * vec2(1.0, 1.6)));
        float leaf4 = smoothstep(0.22, 0.09, length((p - vec2(0.76, 0.56)) * vec2(1.2, 1.3)));
        float branch = smoothstep(0.032, 0.01, abs(p.y - (0.86 - p.x * 0.24 + sin(p.x * 7.0 + uTime * 1.1) * 0.02)));
        float shadow = clamp(leaf1 + leaf2 + leaf3 + leaf4 + branch * 0.7, 0.0, 1.0);
        // Soft sage-olive dappled courtyard tree shadow on backlit rice paper
        gl_FragColor = vec4(0.22, 0.36, 0.24, shadow * 0.28);
      }
    `,
  });
  const foliageOverlay = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 3.4), foliageShadowMat);
  foliageOverlay.rotation.y = -Math.PI / 2;
  foliageOverlay.position.set(3.59, 1.9, -0.35);
  group.add(foliageOverlay);

  const rightTopHeader = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 9.8), plasterMat);
  rightTopHeader.position.set(3.65, 4.0, 0.2);
  group.add(rightTopHeader);

  // Left sunny window frame
  const leftBaseWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 9.6), plasterMat);
  leftBaseWall.position.set(-3.65, 0.36, 0.4);
  group.add(leftBaseWall);

  const leftSill = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 9.6), pillarMat);
  leftSill.position.set(-3.62, 0.76, 0.4);
  group.add(leftSill);

  const leftTopHeader = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 9.6), plasterMat);
  leftTopHeader.position.set(-3.65, 4.0, 0.4);
  group.add(leftTopHeader);

  for (const wz of [3.8, 1.8, -0.2, -2.2, -4.1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.8, 0.2), pillarMat);
    post.position.set(-3.65, 2.2, wz);
    group.add(post);
  }
  const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 9.4), pillarMat);
  midRail.position.set(-3.65, 2.35, 0.4);
  group.add(midRail);

  // --- Swaying 3D Glass Wind Chime (Furin) hanging by the sunny window! ---
  const furinPivot = new THREE.Group();
  furinPivot.position.set(-2.62, 3.55, 1.55);

  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.52, 6),
    new THREE.MeshBasicMaterial({ color: '#E0485A' })
  );
  cord.position.y = -0.26;
  furinPivot.add(cord);

  // Translucent sky-blue glass bell dome
  const bellGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.155, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.72),
    new THREE.MeshPhysicalMaterial({
      color: '#9BE8FF',
      emissive: '#38BDF8',
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.74,
      roughness: 0.06,
      metalness: 0.1,
      side: THREE.DoubleSide,
    })
  );
  bellGlass.position.y = -0.58;
  furinPivot.add(bellGlass);

  // Delicate pink glass rim ring & red striker clapper
  const bellRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.132, 0.012, 8, 24),
    new THREE.MeshBasicMaterial({ color: '#F472B6' })
  );
  bellRim.rotation.x = Math.PI / 2;
  bellRim.position.y = -0.68;
  furinPivot.add(bellRim);

  const clapper = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#E11D48', roughness: 0.3 })
  );
  clapper.position.y = -0.68;
  furinPivot.add(clapper);

  // Fluttering Tanzaku paper strip ("夏風") hanging below the glass bell
  const tanzakuPivot = new THREE.Group();
  tanzakuPivot.position.y = -0.7;
  const tanzakuCord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.22, 6),
    new THREE.MeshBasicMaterial({ color: '#E0485A' })
  );
  tanzakuCord.position.y = -0.11;
  const tanzakuMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.16, 0.46),
    new THREE.MeshStandardMaterial({
      map: createTanzakuTexture(),
      side: THREE.DoubleSide,
      roughness: 0.85,
      emissive: '#FFF5EB',
      emissiveIntensity: 0.14,
    })
  );
  tanzakuMesh.position.y = -0.44;
  tanzakuMesh.rotation.y = 0.35;
  tanzakuPivot.add(tanzakuCord, tanzakuMesh);
  furinPivot.add(tanzakuPivot);
  group.add(furinPivot);

  // --- Back Wall & Doorway Framing ---
  const backLeftWall = new THREE.Mesh(new THREE.BoxGeometry(2.1, 4.4, 0.26), plasterMat);
  backLeftWall.position.set(-2.7, 2.2, -4.2);
  const backRightWall = new THREE.Mesh(new THREE.BoxGeometry(2.1, 4.4, 0.26), plasterMat);
  backRightWall.position.set(2.7, 2.2, -4.2);
  const backLintel = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.15, 0.28), plasterMat);
  backLintel.position.set(0, 3.82, -4.2);
  group.add(backLeftWall, backRightWall, backLintel);

  for (const dx of [-1.68, 1.68]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.4, 0.34), pillarMat);
    jamb.position.set(dx, 2.2, -4.18);
    group.add(jamb);
  }
  const lintelBeam = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 0.34), pillarMat);
  lintelBeam.position.set(0, 3.24, -4.18);
  group.add(lintelBeam);

  // --- 3D Swaying Noren Curtains ---
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.35, 12), pillarMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 3.12, -4.12);
  group.add(rod);

  const norenGeoL = new THREE.PlaneGeometry(1.48, 1.65, 10, 14);
  const norenGeoR = new THREE.PlaneGeometry(1.48, 1.65, 10, 14);
  norenGeoL.translate(0, -0.825, 0);
  norenGeoR.translate(0, -0.825, 0);

  const norenL = new THREE.Mesh(
    norenGeoL,
    new THREE.MeshStandardMaterial({ map: createNorenTexture('夏'), side: THREE.DoubleSide, roughness: 0.88 })
  );
  norenL.position.set(-0.78, 3.12, -4.12);
  const norenR = new THREE.Mesh(
    norenGeoR,
    new THREE.MeshStandardMaterial({ map: createNorenTexture('縁'), side: THREE.DoubleSide, roughness: 0.88 })
  );
  norenR.position.set(0.78, 3.12, -4.12);
  group.add(norenL, norenR);

  const norenBaseL = new Float32Array(norenGeoL.attributes.position.array);
  const norenBaseR = new Float32Array(norenGeoR.attributes.position.array);

  // --- Centerpiece 3D Occluder: Glossy Lacquered Wooden Chabudai Table + Tea + Illustrated Book ---
  const tableGroup = new THREE.Group();
  tableGroup.position.set(0.0, 0, 0.25);

  const tableWoodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#8E552C', '#5C3316', 2),
    roughness: 0.26,
    metalness: 0.08,
  });

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.1, 1.26), tableWoodMat);
  tableTop.position.set(0, 0.67, 0);
  tableGroup.add(tableTop);

  // Soft sunlit window reflection sheen across tabletop
  const sheen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.65, 0.85),
    new THREE.MeshBasicMaterial({
      color: '#FFF6D8',
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sheen.rotation.x = -Math.PI / 2;
  sheen.position.set(-0.12, 0.723, 0.04);
  tableGroup.add(sheen);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 1.08), pillarMat);
  apron.position.set(0, 0.59, 0);
  tableGroup.add(apron);

  for (const [lx, lz] of [
    [-0.85, -0.47],
    [0.85, -0.47],
    [-0.85, 0.47],
    [0.85, 0.47],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.036, 0.64, 10), pillarMat);
    leg.position.set(lx, 0.32, lz);
    tableGroup.add(leg);
  }

  // Chilled Iced Barley Tea Glass + Ice Cubes + Straw
  const coaster = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.014, 20),
    new THREE.MeshStandardMaterial({ color: '#E6D4B8', roughness: 0.85 })
  );
  coaster.position.set(-0.46, 0.728, 0.18);
  tableGroup.add(coaster);

  const glassOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.084, 0.068, 0.25, 20, 1, false),
    new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.38,
      roughness: 0.06,
      metalness: 0.06,
    })
  );
  glassOuter.position.set(-0.46, 0.855, 0.18);
  tableGroup.add(glassOuter);

  const teaLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.074, 0.06, 0.19, 18),
    new THREE.MeshStandardMaterial({
      color: '#CE7D26',
      emissive: '#783B0A',
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.88,
      roughness: 0.14,
    })
  );
  teaLiquid.position.set(-0.46, 0.83, 0.18);
  tableGroup.add(teaLiquid);

  const iceMat = new THREE.MeshStandardMaterial({ color: '#F4FBFF', transparent: true, opacity: 0.86, roughness: 0.08 });
  const ice1 = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.048, 0.048), iceMat);
  ice1.position.set(-0.48, 0.91, 0.17);
  ice1.rotation.set(0.4, 0.5, 0.3);
  const ice2 = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.042), iceMat);
  ice2.position.set(-0.43, 0.9, 0.2);
  ice2.rotation.set(-0.3, 0.8, 0.2);
  tableGroup.add(ice1, ice2);

  // Ceramic summer teapot
  const potMat = new THREE.MeshStandardMaterial({ color: '#39697D', roughness: 0.3 });
  const potBody = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 14), potMat);
  potBody.scale.set(1, 0.78, 1);
  potBody.position.set(-0.7, 0.825, -0.14);
  const potLid = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), potMat);
  potLid.position.set(-0.7, 0.945, -0.14);
  tableGroup.add(potBody, potLid);

  // Illustrated Open Sketchbook + Pencil
  const pageTex = createSketchbookPageTexture();
  const coverMat = new THREE.MeshStandardMaterial({ color: '#4270A0', roughness: 0.72 });
  const pageMat = new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.88 });
  const bookGroup = new THREE.Group();
  bookGroup.position.set(0.32, 0.728, 0.05);
  bookGroup.rotation.y = -0.22;

  const bookCover = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.016, 0.44), coverMat);
  const leftPage = new THREE.Mesh(new THREE.BoxGeometry(0.275, 0.022, 0.4), pageMat);
  leftPage.position.set(-0.145, 0.018, 0);
  leftPage.rotation.z = -0.05;
  const rightPage = new THREE.Mesh(new THREE.BoxGeometry(0.275, 0.022, 0.4), new THREE.MeshStandardMaterial({ color: '#FFFDF6', roughness: 0.9 }));
  rightPage.position.set(0.145, 0.018, 0);
  rightPage.rotation.z = 0.05;

  const pencil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8),
    new THREE.MeshStandardMaterial({ color: '#F2B94B', roughness: 0.5 })
  );
  pencil.rotation.z = Math.PI / 2;
  pencil.rotation.y = 0.35;
  pencil.position.set(0.43, 0.022, 0.12);
  bookGroup.add(bookCover, leftPage, rightPage, pencil);
  tableGroup.add(bookGroup);
  group.add(tableGroup);

  // Zabuton Cushions
  const cushionMat = new THREE.MeshStandardMaterial({ color: '#395C78', roughness: 0.9 });
  const cushionMat2 = new THREE.MeshStandardMaterial({ color: '#B85D56', roughness: 0.9 });
  const cush1 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.76), cushionMat);
  cush1.position.set(-0.48, 0.045, 1.38);
  cush1.rotation.y = 0.08;
  const cush2 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.76), cushionMat2);
  cush2.position.set(-0.32, 0.045, -0.78);
  cush2.rotation.y = -0.1;
  group.add(cush1, cush2);

  // --- Dimensional Torii & Shimmering Portal + Dreamy Petals ---
  const toriiGroup = new THREE.Group();
  toriiGroup.position.set(0, 0, -7.8);

  const vermilionMat = new THREE.MeshStandardMaterial({
    color: '#D93B2B',
    emissive: '#59120A',
    emissiveIntensity: 0.24,
    roughness: 0.45,
  });
  const darkBaseMat = new THREE.MeshStandardMaterial({ color: '#27242A', roughness: 0.7 });

  for (const px of [-1.45, 1.45]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.42, 14), darkBaseMat);
    base.position.set(px, 0.21, 0);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.65, 16), vermilionMat);
    col.position.set(px, 1.9, 0);
    toriiGroup.add(base, col);
  }
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.24, 0.38), vermilionMat);
  kasagi.position.set(0, 3.72, 0);
  const kasagiCap = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.1, 0.42), darkBaseMat);
  kasagiCap.position.set(0, 3.87, 0);
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.18, 0.24), vermilionMat);
  nuki.position.set(0, 3.12, 0);
  const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.16), darkBaseMat);
  tablet.position.set(0, 3.42, 0.06);
  toriiGroup.add(kasagi, kasagiCap, nuki, tablet);

  const roomPortalMat = createPortalVortexMaterial('#22B8F2', '#F59E0B', '#E0F7FF');
  const roomPortal = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 2.95), roomPortalMat);
  roomPortal.position.set(0, 1.62, -0.08);
  toriiGroup.add(roomPortal);
  group.add(toriiGroup);

  // Dreamy drifting petals & starlight around Torii
  const petalCount = 70;
  const petalPos = new Float32Array(petalCount * 3);
  const petalSeed = new Float32Array(petalCount);
  for (let i = 0; i < petalCount; i++) {
    petalPos[i * 3] = (Math.random() - 0.5) * 4.4;
    petalPos[i * 3 + 1] = 0.25 + Math.random() * 3.4;
    petalPos[i * 3 + 2] = -5.4 - Math.random() * 4.2;
    petalSeed[i] = Math.random() * Math.PI * 2;
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  const toriiPetals = new THREE.Points(
    petalGeo,
    new THREE.PointsMaterial({
      map: glowTex,
      color: '#FFD1E8',
      size: 0.18,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  group.add(toriiPetals);

  // --- Multi-Layer Volumetric Tyndall Sunbeams ---
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float edge = pow(sin(vUv.x * 3.14159), 1.35);
        float fade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.06, vUv.y);
        float rays = 0.72 + 0.28 * sin(vUv.x * 20.0 + uTime * 0.85);
        vec3 col = vec3(1.0, 0.91, 0.62);
        gl_FragColor = vec4(col, edge * fade * rays * 0.25);
      }
    `,
  });

  for (const [bx, by, bz] of [
    [-1.4, 2.25, 1.85],
    [-1.2, 2.25, -0.15],
    [-1.3, 2.25, -2.1],
    [-1.1, 2.15, 0.85],
  ]) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 5.4), beamMat);
    beam.position.set(bx, by, bz);
    beam.rotation.z = -0.68;
    beam.rotation.y = 0.25;
    group.add(beam);
  }

  // --- Warm Floating Golden Dust Motes ---
  const moteCount = 190;
  const motePos = new Float32Array(moteCount * 3);
  const moteSeed = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 6.8;
    motePos[i * 3 + 1] = 0.3 + Math.random() * 3.6;
    motePos[i * 3 + 2] = 3.2 - Math.random() * 11.2;
    moteSeed[i] = Math.random() * Math.PI * 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const dustMotes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      map: glowTex,
      color: '#FFEBAA',
      size: 0.14,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  group.add(dustMotes);

  return {
    id: 'room',
    name: '☀️ 夏日和室与次元之门',
    group,
    fogColor: '#D6ECFF',
    fogDensity: 0.012,
    ambientTint: new THREE.Color('#FFF8EC'),
    rimColor: new THREE.Color('#FFD97D'),
    rimStrength: 0.4,
    windStrength: 0.34,
    bounds: { minX: -2.6, maxX: 2.6, minZ: -6.8, maxZ: 3.1 },
    defaultCamera: { yaw: 0.12, pitch: 0.20, dist: 5.4, targetY: 1.15 },
    update(t, dt, charPos) {
      skyMat.uniforms.uTime.value = t;
      beamMat.uniforms.uTime.value = t;
      roomPortalMat.uniforms.uTime.value = t;
      foliageShadowMat.uniforms.uTime.value = t;

      // Gentle breeze swinging 3D glass wind chime & paper tanzaku
      furinPivot.rotation.z = Math.sin(t * 2.1) * 0.12 + Math.sin(t * 4.3) * 0.04;
      furinPivot.rotation.x = Math.cos(t * 1.6) * 0.05;
      tanzakuPivot.rotation.z = Math.sin(t * 2.1 - 0.7) * 0.24 + Math.sin(t * 5.2) * 0.08;
      tanzakuMesh.rotation.y = 0.35 + Math.sin(t * 1.9) * 0.35;

      // Animate Noren Curtains swaying + parting around Xiaoxia
      const proxZ = Math.max(0, 1 - Math.abs(charPos.z - -4.12) / 1.5);
      const proxX = Math.max(0, 1 - Math.abs(charPos.x) / 1.6);
      const partPush = proxZ * proxX;

      const animatePanel = (geo, base, side) => {
        const attr = geo.attributes.position;
        for (let i = 0; i < attr.count; i++) {
          const bx = base[i * 3];
          const by = base[i * 3 + 1];
          const factor = Math.min(1, Math.abs(by) / 1.65);
          const wave = Math.sin(t * 2.4 + bx * 2.2 + by * 1.8 + side) * 0.11 * factor * factor;
          const gust = Math.sin(t * 1.15 + side * 0.7) * 0.08 * factor;
          const pushX = side * partPush * 0.6 * factor;
          const pushZ = -partPush * 0.45 * factor;
          attr.setXYZ(i, bx + pushX, by, wave + gust + pushZ);
        }
        attr.needsUpdate = true;
        geo.computeVertexNormals();
      };
      animatePanel(norenGeoL, norenBaseL, -1);
      animatePanel(norenGeoR, norenBaseR, 1);

      const posArr = moteGeo.attributes.position.array;
      for (let i = 0; i < moteCount; i++) {
        posArr[i * 3] += Math.sin(t * 0.6 + moteSeed[i]) * 0.0025;
        posArr[i * 3 + 1] += Math.cos(t * 0.8 + moteSeed[i]) * 0.002;
      }
      moteGeo.attributes.position.needsUpdate = true;

      const pArr = petalGeo.attributes.position.array;
      for (let i = 0; i < petalCount; i++) {
        pArr[i * 3] += Math.sin(t * 1.1 + petalSeed[i]) * 0.004;
        pArr[i * 3 + 1] += 0.005;
        if (pArr[i * 3 + 1] > 3.7) pArr[i * 3 + 1] = 0.2;
      }
      petalGeo.attributes.position.needsUpdate = true;
    },
  };
}

/* ===================== WORLD 2: 宫崎骏海上浅滩铁道 (V2 剧场版) ===================== */

export function buildSeaRailwayWorld() {
  const group = new THREE.Group();
  const glowTex = createGlowParticleTexture();

  const hemi = new THREE.HemisphereLight('#FFD6BC', '#4B5E92', 1.25);
  group.add(hemi);

  const sunLight = new THREE.DirectionalLight('#FFAA6B', 2.25);
  sunLight.position.set(12, 6.5, -24);
  group.add(sunLight);

  const lampLight = new THREE.PointLight('#FFD178', 3.6, 12, 1.45);
  lampLight.position.set(-1.72, 3.15, -1.2);
  group.add(lampLight);

  // --- Miyazaki Golden-Rose-Lavender Sunset Sky Dome ---
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);

        vec3 horizon = vec3(1.0, 0.74, 0.46);
        vec3 rose = vec3(0.96, 0.52, 0.64);
        vec3 twilight = vec3(0.32, 0.40, 0.78);
        vec3 zenith = vec3(0.12, 0.19, 0.50);

        vec3 col = mix(horizon, rose, smoothstep(0.0, 0.22, h));
        col = mix(col, twilight, smoothstep(0.18, 0.52, h));
        col = mix(col, zenith, smoothstep(0.48, 0.92, h));

        vec3 sunDir = normalize(vec3(0.24, 0.125, -0.96));
        float sunCos = max(dot(d, sunDir), 0.0);
        float sunDisc = smoothstep(0.996, 0.9985, sunCos);
        float sunHalo = pow(sunCos, 14.0) * 0.78 + pow(sunCos, 4.0) * 0.28;
        col += vec3(1.0, 0.88, 0.60) * sunHalo + vec3(1.0, 0.99, 0.92) * sunDisc * 1.6;

        float streak = sin(d.x * 16.0 + uTime * 0.12) * sin(d.y * 54.0);
        col += vec3(1.0, 0.76, 0.64) * smoothstep(0.02, 0.16, h) * smoothstep(0.28, 0.1, h) * (0.14 + 0.08 * streak);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  group.add(new THREE.Mesh(new THREE.SphereGeometry(95, 32, 24), skyMat));

  // --- Upgraded V2 Dual-Layer Normal Shallow Ocean Mirror GLSL Shader ---
  const waterMat = new THREE.ShaderMaterial({
    transparent: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float w = sin(wp.x * 0.85 + uTime * 1.4) * 0.014 + cos(wp.z * 0.75 - uTime * 1.15) * 0.014;
        wp.y += w;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vWorldPos;

      float waveLayerA(vec2 p, float t) {
        float h = 0.0;
        h += sin(p.x * 1.85 + t * 1.65) * 0.32;
        h += sin(p.y * 2.5 - t * 1.35 + p.x * 0.55) * 0.28;
        h += sin((p.x - p.y) * 4.4 + t * 2.2) * 0.14;
        return h;
      }

      float waveLayerB(vec2 p, float t) {
        float h = 0.0;
        h += cos((p.x * 1.3 + p.y) * 7.8 - t * 2.9) * 0.09;
        h += sin((p.x * 2.1 - p.y * 1.7) * 11.5 + t * 3.4) * 0.05;
        return h;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float eps = 0.065;
        float h0 = waveLayerA(p, uTime) + waveLayerB(p, uTime);
        float hx = waveLayerA(p + vec2(eps, 0.0), uTime) + waveLayerB(p + vec2(eps, 0.0), uTime);
        float hz = waveLayerA(p + vec2(0.0, eps), uTime) + waveLayerB(p + vec2(0.0, eps), uTime);
        vec3 N = normalize(vec3((h0 - hx) * 0.34, 1.0, (h0 - hz) * 0.34));

        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 R = reflect(-V, N);

        // Luminous sunset & pastel lavender cloud mirror reflection
        float rh = clamp(R.y, 0.0, 1.0);
        vec3 skyRef = mix(vec3(1.0, 0.74, 0.50), vec3(0.92, 0.54, 0.68), smoothstep(0.0, 0.25, rh));
        skyRef = mix(skyRef, vec3(0.32, 0.44, 0.78), smoothstep(0.24, 0.72, rh));

        // Shallow translucent turquoise water base + gentle caustics shimmer
        float caustic = pow(max(0.0, sin(p.x * 5.2 + uTime * 2.0) * cos(p.y * 4.8 - uTime * 1.7)), 2.0);
        vec3 shallowBase = vec3(0.16, 0.44, 0.58) + vec3(0.12, 0.22, 0.24) * caustic;

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);
        vec3 col = mix(shallowBase, skyRef, clamp(0.48 + fresnel * 0.52, 0.0, 1.0));

        // Dazzling Miyazaki golden sun specular path across water!
        vec3 sunDir = normalize(vec3(0.24, 0.15, -0.96));
        vec3 H = normalize(sunDir + V);
        float specBroad = pow(max(dot(N, H), 0.0), 22.0) * 0.62;
        float specSharp = pow(max(dot(N, H), 0.0), 240.0) * 2.25;
        col += vec3(1.0, 0.88, 0.54) * (specBroad + specSharp);

        float dist = length(vWorldPos.xz);
        float fogAmt = smoothstep(26.0, 82.0, dist);
        col = mix(col, vec3(0.99, 0.73, 0.52), fogAmt);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(160, 160, 84, 84), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = -0.02;
  group.add(waterPlane);

  // --- 3D Submerged Railway Tracks ---
  const railMat = new THREE.MeshStandardMaterial({ color: '#6E7480', metalness: 0.78, roughness: 0.32 });
  const sleeperMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#644835', '#3D2A1E', 2),
    roughness: 0.84,
  });

  for (const rx of [-0.68, 0.68]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.08, 86), railMat);
    rail.position.set(rx, 0.02, -33);
    group.add(rail);
  }
  const sleeperGeo = new THREE.BoxGeometry(1.95, 0.06, 0.22);
  for (let z = 8; z >= -64; z -= 0.85) {
    const tie = new THREE.Mesh(sleeperGeo, sleeperMat);
    tie.position.set(0, -0.015, z);
    group.add(tie);
  }

  // --- 3D Wooden Sea Platform, Vintage Glowing Lamppost + Halo, Sign & Bench ---
  const platformGroup = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#8E6547', '#5E402B', 10),
    roughness: 0.78,
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 9.2), deckMat);
  deck.position.set(-2.95, 0.42, -2.2);
  platformGroup.add(deck);

  const pilingGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.9, 10);
  for (const pz of [2.0, -0.2, -2.4, -4.6, -6.5]) {
    for (const px of [-1.85, -4.05]) {
      const pile = new THREE.Mesh(pilingGeo, sleeperMat);
      pile.position.set(px, 0.05, pz);
      platformGroup.add(pile);
    }
  }

  const signPostMat = new THREE.MeshStandardMaterial({ color: '#394D56', metalness: 0.42, roughness: 0.48 });
  for (const sx of [-2.4, -3.5]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 10), signPostMat);
    post.position.set(sx, 1.55, -3.5);
    platformGroup.add(post);
  }
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.82, 0.08),
    new THREE.MeshStandardMaterial({ map: createStationSignTexture(), roughness: 0.45 })
  );
  signBoard.position.set(-2.95, 2.22, -3.5);
  signBoard.rotation.y = 0.22;
  platformGroup.add(signBoard);

  // Vintage Streetlamp with Warm Additive Halo Glow Sprite
  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 3.15, 12), signPostMat);
  lampPole.position.set(-2.15, 1.98, -1.2);
  const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.06), signPostMat);
  lampArm.position.set(-1.92, 3.45, -1.2);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 14), signPostMat);
  lampShade.position.set(-1.72, 3.35, -1.2);
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 14, 12),
    new THREE.MeshBasicMaterial({ color: '#FFF4C4' })
  );
  lampBulb.position.set(-1.72, 3.2, -1.2);
  const lampHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#FFD57A',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  lampHalo.position.set(-1.72, 3.18, -1.2);
  lampHalo.scale.set(1.9, 1.9, 1);
  platformGroup.add(lampPole, lampArm, lampShade, lampBulb, lampHalo);

  // Bench
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 1.75), deckMat);
  benchSeat.position.set(-2.65, 0.92, 0.5);
  const benchBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 1.75), deckMat);
  benchBack.position.set(-2.92, 1.24, 0.5);
  for (const bz of [-0.15, 1.15]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 0.08), signPostMat);
    leg.position.set(-2.65, 0.68, bz);
    platformGroup.add(leg);
  }
  platformGroup.add(benchSeat, benchBack);
  group.add(platformGroup);

  // --- Rich Multi-Layered Painterly Miyazaki Cumulus Clouds ---
  const sunsetCloudTex = createPainterlyCloudTexture({
    topColor: '#FFF7E6',
    midColor: '#FFC8A0',
    shadowColor: '#D47B94',
    rimColor: '#FFFDF0',
  });
  const pastelCloudTex = createPainterlyCloudTexture({
    topColor: '#FFE5D8',
    midColor: '#E59CB2',
    shadowColor: '#8B79B0',
    rimColor: '#FFF4E0',
  });
  for (const [cx, cy, cz, sx, sy, tex] of [
    [-28, 11.2, -56, 38, 27, sunsetCloudTex],
    [-8, 8.5, -62, 30, 21, pastelCloudTex],
    [23, 11.5, -58, 39, 28, sunsetCloudTex],
    [43, 8.2, -55, 28, 19, pastelCloudTex],
    [-46, 7.2, -50, 26, 18, pastelCloudTex],
  ]) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.94 })
    );
    sp.position.set(cx, cy, cz);
    sp.scale.set(sx, sy, 1);
    group.add(sp);
  }

  // --- Upgraded V2 Multi-Car Glowing Sea Train + Shimmering Water Reflection! ---
  const trainGroup = new THREE.Group();
  const trainRed = new THREE.MeshStandardMaterial({ color: '#BC3B3E', roughness: 0.42 });
  const trainCream = new THREE.MeshStandardMaterial({ color: '#F7EBD4', roughness: 0.48 });
  const trainWin = new THREE.MeshBasicMaterial({ color: '#FFE794' });
  const trainReflWin = new THREE.MeshBasicMaterial({
    color: '#FFD978',
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (let car = 0; car < 4; car++) {
    const cg = new THREE.Group();
    cg.position.x = car * 4.35;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.72, 1.15), trainRed);
    lower.position.y = 0.55;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.76, 1.12), trainCream);
    upper.position.y = 1.26;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.08, 0.16, 1.18), signPostMat);
    roof.position.y = 1.72;
    cg.add(lower, upper, roof);

    for (let w = -1.42; w <= 1.43; w += 0.71) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.44), trainWin);
      win.position.set(w, 1.25, 0.58);
      cg.add(win);

      // Warm shimmering water reflection ribbon below each glowing car window!
      const refl = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 1.35), trainReflWin);
      refl.rotation.x = -Math.PI / 2;
      refl.position.set(w, 0.025, 1.35);
      cg.add(refl);
    }

    // Soft glowing window aura sprite per car
    const carGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: '#FFD77A',
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    carGlow.position.set(0, 1.2, 0.7);
    carGlow.scale.set(4.5, 1.6, 1);
    cg.add(carGlow);

    trainGroup.add(cg);
  }
  trainGroup.position.set(-14, 0.02, -29);
  group.add(trainGroup);

  // --- Dual-Layer 3D Water Ripples + Sparkling Water Splash Droplets ---
  const ripplePool = [];
  const rippleGeoOuter = new THREE.RingGeometry(0.18, 0.25, 40);
  rippleGeoOuter.rotateX(-Math.PI / 2);
  const rippleGeoInner = new THREE.RingGeometry(0.09, 0.13, 32);
  rippleGeoInner.rotateX(-Math.PI / 2);

  for (let i = 0; i < 18; i++) {
    const matO = new THREE.MeshBasicMaterial({
      color: '#FFF9EC',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const matI = new THREE.MeshBasicMaterial({
      color: '#B8F2FF',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const gRipple = new THREE.Group();
    const mO = new THREE.Mesh(rippleGeoOuter, matO);
    const mI = new THREE.Mesh(rippleGeoInner, matI);
    gRipple.add(mO, mI);
    gRipple.position.y = 0.026;
    gRipple.visible = false;
    group.add(gRipple);
    ripplePool.push({ group: gRipple, matO, matI, age: 99, maxAge: 1.6, active: false });
  }

  // Sparkling water droplet splash pool around footsteps
  const dropCount = 36;
  const dropPos = new Float32Array(dropCount * 3);
  const dropVel = [];
  const dropAge = new Float32Array(dropCount);
  for (let i = 0; i < dropCount; i++) {
    dropPos[i * 3 + 1] = -10;
    dropVel.push(new THREE.Vector3());
    dropAge[i] = 99;
  }
  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
  const dropPoints = new THREE.Points(
    dropGeo,
    new THREE.PointsMaterial({
      map: glowTex,
      color: '#FFFFFF',
      size: 0.14,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  group.add(dropPoints);

  let rippleIdx = 0;
  let dropIdx = 0;
  let rippleSpawnTimer = 0;
  let lastCharX = 0;
  let lastCharZ = 0;

  function spawnSplash(x, z, count = 6) {
    for (let i = 0; i < count; i++) {
      const idx = dropIdx++ % dropCount;
      const a = Math.random() * Math.PI * 2;
      const spd = 0.45 + Math.random() * 0.75;
      dropPos[idx * 3] = x + Math.cos(a) * 0.12;
      dropPos[idx * 3 + 1] = 0.05;
      dropPos[idx * 3 + 2] = z + Math.sin(a) * 0.12;
      dropVel[idx].set(Math.cos(a) * spd, 1.3 + Math.random() * 0.9, Math.sin(a) * spd);
      dropAge[idx] = 0;
    }
  }

  function spawnRipple(x, z, scaleBoost = 1.0) {
    const r = ripplePool[rippleIdx++ % ripplePool.length];
    r.active = true;
    r.age = 0;
    r.maxAge = 1.6;
    r.scaleBoost = scaleBoost;
    r.group.position.set(x, 0.026, z);
    r.group.scale.setScalar(0.5);
    r.group.visible = true;
    r.matO.opacity = 0.78;
    r.matI.opacity = 0.62;
  }

  // Sunset fireflies / golden sea sparkles
  const sparkCount = 100;
  const sparkPos = new Float32Array(sparkCount * 3);
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3] = (Math.random() - 0.5) * 14;
    sparkPos[i * 3 + 1] = 0.4 + Math.random() * 4.2;
    sparkPos[i * 3 + 2] = 4 - Math.random() * 22;
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparks = new THREE.Points(
    sparkGeo,
    new THREE.PointsMaterial({
      map: glowTex,
      color: '#FFDD94',
      size: 0.16,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  group.add(sparks);

  return {
    id: 'sea',
    name: '🌅 宫崎骏海上浅滩铁道',
    group,
    fogColor: '#F6B18A',
    fogDensity: 0.01,
    ambientTint: new THREE.Color('#FFE4CF'),
    rimColor: new THREE.Color('#FFA25C'),
    rimStrength: 0.52,
    windStrength: 0.65,
    bounds: { minX: -1.45, maxX: 3.4, minZ: -12.0, maxZ: 4.5 },
    defaultCamera: { yaw: 0.24, pitch: 0.19, dist: 5.7, targetY: 1.15 },
    seedRipplesAt(x, z) {
      for (let i = 0; i < 3; i++) {
        const r = ripplePool[rippleIdx++ % ripplePool.length];
        r.active = true;
        r.age = 0.22 + i * 0.42;
        r.maxAge = 1.65;
        r.scaleBoost = 1.18;
        r.group.position.set(x, 0.026, z);
        const p = r.age / r.maxAge;
        r.group.scale.setScalar((0.6 + p * 4.8) * r.scaleBoost);
        r.matO.opacity = (1 - p) * 0.82;
        r.matI.opacity = (1 - p) * 0.65;
        r.group.visible = true;
      }
      spawnSplash(x, z, 10);
      // Pre-step droplets slightly upward for crisp sparkle visibility
      for (let i = 0; i < dropCount; i++) {
        if (dropAge[i] < 0.5) {
          dropPos[i * 3] += dropVel[i].x * 0.16;
          dropPos[i * 3 + 1] += dropVel[i].y * 0.16;
          dropPos[i * 3 + 2] += dropVel[i].z * 0.16;
        }
      }
      dropGeo.attributes.position.needsUpdate = true;
      // Place sea train in picturesque right-mid horizon for deterministic shots
      trainGroup.position.x = -8.5;
    },
    update(t, dt, charPos) {
      skyMat.uniforms.uTime.value = t;
      waterMat.uniforms.uTime.value = t;

      // Gently pulse lamp halo
      const haloScale = 1.85 + Math.sin(t * 3.1) * 0.14;
      lampHalo.scale.set(haloScale, haloScale, 1);

      // Glide sea train smoothly across horizon
      trainGroup.position.x = -16 + ((t * 1.15) % 44);

      const moved = Math.hypot(charPos.x - lastCharX, charPos.z - lastCharZ);
      lastCharX = charPos.x;
      lastCharZ = charPos.z;
      rippleSpawnTimer -= dt;
      const interval = moved > 0.01 ? 0.22 : 0.72;
      if (rippleSpawnTimer <= 0) {
        spawnRipple(charPos.x, charPos.z, moved > 0.01 ? 1.25 : 0.95);
        if (moved > 0.01) spawnSplash(charPos.x, charPos.z, 5);
        rippleSpawnTimer = interval;
      }

      for (const r of ripplePool) {
        if (!r.active) continue;
        r.age += dt;
        const p = r.age / r.maxAge;
        if (p >= 1) {
          r.active = false;
          r.group.visible = false;
        } else {
          r.group.scale.setScalar((0.55 + p * 5.2) * (r.scaleBoost || 1));
          const fade = (1 - p) * (1 - p);
          r.matO.opacity = fade * 0.82;
          r.matI.opacity = fade * 0.65;
        }
      }

      // Physics step for water splash droplets
      for (let i = 0; i < dropCount; i++) {
        if (dropAge[i] > 1.0) continue;
        dropAge[i] += dt;
        dropVel[i].y -= 4.8 * dt;
        dropPos[i * 3] += dropVel[i].x * dt;
        dropPos[i * 3 + 1] += dropVel[i].y * dt;
        dropPos[i * 3 + 2] += dropVel[i].z * dt;
        if (dropPos[i * 3 + 1] < 0.01) {
          dropPos[i * 3 + 1] = -10;
          dropAge[i] = 99;
        }
      }
      dropGeo.attributes.position.needsUpdate = true;

      sparks.position.y = Math.sin(t * 0.7) * 0.16;
    },
  };
}

/* ===================== WORLD 3: 《双影奇境》异世界浮空星桥 (V2 剧场版) ===================== */

export function buildSplitFictionBridgeWorld({ onStepActivate } = {}) {
  const group = new THREE.Group();
  const glowTex = createGlowParticleTexture();

  const hemi = new THREE.HemisphereLight('#78ECFF', '#4C1B66', 1.22);
  group.add(hemi);

  const cyanLight = new THREE.DirectionalLight('#38F5FF', 1.7);
  cyanLight.position.set(-8, 9, 4);
  group.add(cyanLight);

  const magentaLight = new THREE.DirectionalLight('#FF4FD8', 1.5);
  magentaLight.position.set(8, 6, -12);
  group.add(magentaLight);

  const portalLight = new THREE.PointLight('#6DF7FF', 5.0, 24, 1.15);
  portalLight.position.set(0, 3.2, -14.8);
  group.add(portalLight);

  // --- Rich Layered Cosmic Nebula & Pinpoint Starfield Sky Dome ---
  const nebulaMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      void main() {
        vec3 d = normalize(vDir);
        vec3 col = mix(vec3(0.02, 0.025, 0.10), vec3(0.09, 0.05, 0.24), clamp(d.y * 0.5 + 0.5, 0.0, 1.0));

        // Layered cosmic nebula ribbons
        float n1 = noise(d * 3.0 + vec3(uTime * 0.02, 0.0, -uTime * 0.02));
        float n2 = noise(d * 6.2 - vec3(0.0, uTime * 0.025, uTime * 0.015));
        float n3 = noise(d * 11.0 + vec3(uTime * 0.01, -uTime * 0.01, 0.0));
        float band = exp(-abs(d.y - 0.12 + sin(d.x * 2.5) * 0.24) * 3.1);

        col += vec3(0.06, 0.66, 0.94) * band * (n1 * 0.65 + n3 * 0.35) * 0.82;
        col += vec3(0.88, 0.18, 0.78) * band * (n2 * 0.65 + n3 * 0.35) * 0.76;

        // Crisp circular pinpoint stars (zero square pixels!)
        vec2 sph = vec2(atan(d.z, d.x) * 40.0, asin(clamp(d.y, -1.0, 1.0)) * 40.0);
        vec2 gid = floor(sph);
        vec2 gfv = fract(sph) - 0.5;
        float rSeed = hash(vec3(gid, 1.0));
        vec2 starOff = (vec2(hash(vec3(gid, 2.3)), hash(vec3(gid, 5.7))) - 0.5) * 0.6;
        float starDist = length(gfv - starOff);
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.8 + rSeed * 50.0);
        if (rSeed > 0.83) {
          float starCore = exp(-starDist * 26.0) * twinkle;
          vec3 starCol = mix(vec3(0.75, 0.96, 1.0), vec3(1.0, 0.82, 0.98), hash(vec3(gid, 9.1)));
          col += starCol * starCore * 1.55;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  group.add(new THREE.Mesh(new THREE.SphereGeometry(110, 32, 24), nebulaMat));

  // Ringed Astral Planet on upper-left cosmic horizon
  const planetGroup = new THREE.Group();
  planetGroup.position.set(-22, 15, -52);
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(6.2, 28, 24),
    new THREE.MeshStandardMaterial({
      color: '#4E398A',
      emissive: '#2B5B9E',
      emissiveIntensity: 0.5,
      roughness: 0.58,
    })
  );
  const planetRing = new THREE.Mesh(
    new THREE.RingGeometry(8.0, 12.4, 48),
    new THREE.MeshBasicMaterial({ color: '#7CEEFF', transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  planetRing.rotation.x = 1.2;
  planetRing.rotation.y = 0.35;
  planetGroup.add(planet, planetRing);
  group.add(planetGroup);

  // --- 3D Floating Luminous Stone Step Bridge + Expanding Energy Pulse Rings! ---
  const steps = [];
  const stepCount = 15;
  const pulseRingGeo = new THREE.RingGeometry(0.95, 1.15, 36);
  pulseRingGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < stepCount; i++) {
    const z = 3.6 - i * 1.28;
    const width = i === 0 || i === stepCount - 1 ? 3.5 : 2.68 + Math.sin(i * 0.7) * 0.25;
    const slabGroup = new THREE.Group();
    slabGroup.position.set(0, -0.16, z);

    const isCyan = i % 2 === 0;
    const trimColor = isCyan ? '#38F5FF' : '#FF55DC';

    const bodyMat = new THREE.MeshStandardMaterial({
      color: '#202446',
      emissive: isCyan ? '#0B4E6B' : '#58155B',
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.56,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, 0.32, 1.06), bodyMat);
    slabGroup.add(body);

    const trimMat = new THREE.MeshBasicMaterial({ color: trimColor, transparent: true, opacity: 0.55 });
    const trim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.048, 1.1), trimMat);
    trim.position.y = 0.146;
    slabGroup.add(trim);

    const underCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color: trimColor })
    );
    underCore.position.y = -0.35;
    slabGroup.add(underCore);

    // Expanding Cyan/Magenta Energy Pulse Ring around each floating stone step!
    const pulseMat = new THREE.MeshBasicMaterial({
      color: trimColor,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pulseRing = new THREE.Mesh(pulseRingGeo, pulseMat);
    pulseRing.position.y = 0.19;
    slabGroup.add(pulseRing);

    group.add(slabGroup);
    steps.push({
      idx: i,
      group: slabGroup,
      baseY: -0.16,
      z,
      phase: i * 0.55,
      bodyMat,
      trimMat,
      underCore,
      pulseRing,
      pulseMat,
      pulseAge: 99,
      energy: 0,
      isCyan,
    });
  }

  let activeStepIdx = -1;

  // --- Colossal Rotating Sacred Geometric Rune Rings & Floating Crystal Monoliths ---
  const runeTex = createRuneRingTexture('#38F5FF', '#FF55DC');
  const sacredRings = [];
  for (const [rx, ry, rz, size, rotSpeed] of [
    [-7.8, 4.4, -7.5, 5.4, 0.25],
    [8.2, 4.8, -10.5, 6.0, -0.22],
    [-6.2, 6.2, -15.5, 4.8, 0.32],
  ]) {
    const rMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({
        map: runeTex,
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    rMesh.position.set(rx, ry, rz);
    rMesh.rotation.y = rx < 0 ? 0.55 : -0.55;
    group.add(rMesh);
    sacredRings.push({ mesh: rMesh, speed: rotSpeed });
  }

  const crystals = [];
  const crystalConfigs = [
    [-5.6, 2.4, 0.2, 0.85, '#38F5FF'],
    [5.8, 3.2, -1.6, 0.92, '#FF4FD8'],
    [-6.0, 3.8, -5.6, 1.2, '#64F0FF'],
    [6.6, 2.4, -7.2, 0.95, '#FF6CE0'],
    [-5.4, 1.9, -10.8, 0.92, '#4CEBFF'],
    [6.4, 4.4, -12.0, 1.32, '#FF4FD8'],
    [-7.4, 5.2, -14.8, 1.45, '#38F5FF'],
    [7.2, 2.8, -15.6, 1.15, '#FF5EE0'],
  ];

  for (let i = 0; i < crystalConfigs.length; i++) {
    const [cx, cy, cz, scale, col] = crystalConfigs[i];
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);

    const coreMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(scale, 0),
      new THREE.MeshStandardMaterial({
        color: '#1A1C3A',
        emissive: col,
        emissiveIntensity: 0.72,
        roughness: 0.16,
        metalness: 0.72,
        transparent: true,
        opacity: 0.9,
      })
    );
    coreMesh.scale.set(0.68, 1.5, 0.68);
    cg.add(coreMesh);

    const wire = new THREE.Mesh(
      new THREE.OctahedronGeometry(scale * 1.14, 0),
      new THREE.MeshBasicMaterial({ color: col, wireframe: true, transparent: true, opacity: 0.6 })
    );
    wire.scale.set(0.72, 1.56, 0.72);
    cg.add(wire);

    group.add(cg);
    crystals.push({ group: cg, baseY: cy, phase: i * 1.1, speed: 0.45 + (i % 3) * 0.22 });
  }

  // Hovering ancient geometric arch ribs
  const archMat = new THREE.MeshStandardMaterial({
    color: '#2B2B54',
    emissive: '#3D277A',
    emissiveIntensity: 0.34,
    roughness: 0.38,
    metalness: 0.68,
  });
  for (const az of [-3.2, -9.6]) {
    const archRing = new THREE.Mesh(new THREE.TorusGeometry(4.35, 0.14, 10, 48, Math.PI), archMat);
    archRing.position.set(0, 0.4, az);
    const glowArc = new THREE.Mesh(
      new THREE.TorusGeometry(4.16, 0.045, 8, 48, Math.PI),
      new THREE.MeshBasicMaterial({ color: az < -6 ? '#FF55DC' : '#38F5FF' })
    );
    glowArc.position.set(0, 0.4, az);
    group.add(archRing, glowArc);
  }

  // --- Colossal Rotating GLSL Energy Vortex Portal + Outer Particle Stream ---
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, 3.1, -16.8);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.85, 0.24, 14, 64),
    new THREE.MeshStandardMaterial({
      color: '#292A52',
      emissive: '#38F5FF',
      emissiveIntensity: 0.48,
      metalness: 0.8,
      roughness: 0.24,
    })
  );
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.35, 0.11, 12, 64),
    new THREE.MeshBasicMaterial({ color: '#FF5CE0' })
  );
  const astrolabeRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.48, 0.065, 8, 64),
    new THREE.MeshBasicMaterial({ color: '#7DF7FF', transparent: true, opacity: 0.72 })
  );
  portalGroup.add(outerRing, innerRing, astrolabeRing);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const node = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.64, 0.26),
      new THREE.MeshStandardMaterial({
        color: '#23244A',
        emissive: i % 2 === 0 ? '#38F5FF' : '#FF4FD8',
        emissiveIntensity: 0.9,
      })
    );
    node.position.set(Math.cos(a) * 3.85, Math.sin(a) * 3.85, 0);
    node.rotation.z = a + Math.PI / 2;
    outerRing.add(node);
  }

  const vortexMat = createPortalVortexMaterial('#1EF0FF', '#FF38D4', '#FFFFFF');
  const vortexPlane = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), vortexMat);
  portalGroup.add(vortexPlane);

  // Orbiting outer portal halo particle stream
  const pStreamCount = 120;
  const pStreamPos = new Float32Array(pStreamCount * 3);
  const pStreamCol = new Float32Array(pStreamCount * 3);
  const cCyan = new THREE.Color('#4CF7FF');
  const cMag = new THREE.Color('#FF64E1');
  for (let i = 0; i < pStreamCount; i++) {
    const a = (i / pStreamCount) * Math.PI * 2;
    const rad = 3.7 + (i % 7) * 0.24;
    pStreamPos[i * 3] = Math.cos(a) * rad;
    pStreamPos[i * 3 + 1] = Math.sin(a) * rad;
    pStreamPos[i * 3 + 2] = ((i % 5) - 2) * 0.32;
    const c = i % 2 === 0 ? cCyan : cMag;
    pStreamCol[i * 3] = c.r;
    pStreamCol[i * 3 + 1] = c.g;
    pStreamCol[i * 3 + 2] = c.b;
  }
  const pStreamGeo = new THREE.BufferGeometry();
  pStreamGeo.setAttribute('position', new THREE.BufferAttribute(pStreamPos, 3));
  pStreamGeo.setAttribute('color', new THREE.BufferAttribute(pStreamCol, 3));
  const portalParticles = new THREE.Points(
    pStreamGeo,
    new THREE.PointsMaterial({
      map: glowTex,
      vertexColors: true,
      size: 0.28,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  portalGroup.add(portalParticles);
  group.add(portalGroup);

  // --- Rising Cosmic Stardust Particles ---
  const starCount = 240;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 16;
    starPos[i * 3 + 1] = -2.0 + Math.random() * 11;
    starPos[i * 3 + 2] = 5 - Math.random() * 24;
    const c = i % 2 === 0 ? cCyan : cMag;
    starCol[i * 3] = c.r;
    starCol[i * 3 + 1] = c.g;
    starCol[i * 3 + 2] = c.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const stardust = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      map: glowTex,
      vertexColors: true,
      size: 0.22,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  group.add(stardust);

  return {
    id: 'bridge',
    name: '🌀 《双影奇境》浮空星桥',
    group,
    fogColor: '#0E0B29',
    fogDensity: 0.014,
    ambientTint: new THREE.Color('#E2EEFF'),
    rimColor: new THREE.Color('#42F6FF'),
    rimStrength: 0.62,
    windStrength: 0.82,
    bounds: { minX: -1.15, maxX: 1.15, minZ: -14.0, maxZ: 3.6 },
    defaultCamera: { yaw: 0.16, pitch: 0.2, dist: 6.1, targetY: 1.35 },
    seedStepPulseAt(z) {
      let best = steps[0];
      let bestD = Infinity;
      for (const s of steps) {
        const d = Math.abs(s.z - z);
        if (d < bestD) {
          bestD = d;
          best = s;
        }
      }
      best.energy = 1.0;
      best.pulseAge = 0.28;
      best.pulseRing.scale.setScalar(1.45);
      best.pulseMat.opacity = 0.85;
    },
    update(t, dt, charPos) {
      nebulaMat.uniforms.uTime.value = t;
      vortexMat.uniforms.uTime.value = t;

      outerRing.rotation.z = t * 0.34;
      innerRing.rotation.z = -t * 0.6;
      astrolabeRing.rotation.x = Math.sin(t * 0.45) * 0.45;
      astrolabeRing.rotation.y = t * 0.28;
      portalParticles.rotation.z = -t * 0.48;

      for (const sr of sacredRings) {
        sr.mesh.rotation.z = t * sr.speed;
      }

      for (const cr of crystals) {
        cr.group.position.y = cr.baseY + Math.sin(t * 1.1 + cr.phase) * 0.35;
        cr.group.rotation.y = t * cr.speed;
      }

      // Detect closest step under Xiaoxia's feet -> trigger expanding pulse ring + pentatonic chime!
      let closestIdx = -1;
      let closestDist = Infinity;
      for (const s of steps) {
        const distZ = Math.abs(charPos.z - s.z);
        if (distZ < closestDist) {
          closestDist = distZ;
          closestIdx = s.idx;
        }
        const targetEnergy = Math.max(0, 1 - distZ / 2.2);
        s.energy += (targetEnergy - s.energy) * Math.min(1, dt * 8.0);

        const floatY = Math.sin(t * 1.4 + s.phase) * 0.035;
        s.group.position.y = s.baseY + floatY - s.energy * 0.045;
        s.bodyMat.emissiveIntensity = 0.28 + s.energy * 1.75;
        s.trimMat.opacity = 0.42 + s.energy * 0.58;
        s.underCore.rotation.y = t * (1.2 + s.energy * 2.5);
        s.underCore.scale.setScalar(1 + s.energy * 0.58);

        // Animate expanding pulse ring
        if (s.pulseAge < 1.2) {
          s.pulseAge += dt;
          const p = s.pulseAge / 1.2;
          s.pulseRing.scale.setScalar(0.95 + p * 1.85);
          s.pulseMat.opacity = (1 - p) * (1 - p) * 0.88;
        } else {
          s.pulseMat.opacity = 0;
        }
      }

      if (closestIdx !== -1 && closestDist < 0.72 && closestIdx !== activeStepIdx) {
        activeStepIdx = closestIdx;
        steps[closestIdx].pulseAge = 0;
        if (typeof onStepActivate === 'function') {
          onStepActivate(closestIdx);
        }
      }

      const arr = starGeo.attributes.position.array;
      for (let i = 0; i < starCount; i++) {
        arr[i * 3 + 1] += dt * 0.38;
        if (arr[i * 3 + 1] > 9.5) arr[i * 3 + 1] = -2.0;
      }
      starGeo.attributes.position.needsUpdate = true;
    },
  };
}
