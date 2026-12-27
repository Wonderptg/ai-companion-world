/**
 * V2 剧场版 60fps 2D 分层骨骼角色「小夏 (Xiaoxia)」
 * 640×960 高清离屏 Canvas，深度融合 7 张新海诚级精绘透明部件（../shared-rig-assets/）：
 * - head_front.png / head_happy.png（100% 像素对齐：自然眨眼 / 招手笑颜 / 说话切帧）
 * - hair_back.png（12 条柔体切片随风与步态飘动）
 * - torso_dress.png / torso_sailor.png / torso_cyber.png（上半身稳固 + 下半百褶裙 8 条柔体飘动）
 * - back_upper.png（超精绘背影，支持水手服 / 赛博外套离屏智能叠色，下接 2-Bone IK 动态双腿！）
 * - 暖桃肤色（#ffeadc → #f5c6ad）+ 细暖棕描边（#6d4538）无缝 2-Bone IK 双臂与双腿
 */

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function solve2BoneIK(rx, ry, tx, ty, l1, l2, bendDir = 1) {
  const dx = tx - rx;
  const dy = ty - ry;
  const maxReach = Math.max(0.001, l1 + l2 - 0.5);
  const minReach = Math.abs(l1 - l2) + 0.5;
  let dist = Math.hypot(dx, dy);
  if (dist < 0.001) dist = 0.001;
  const clamped = clamp(dist, minReach, maxReach);
  const baseAngle = Math.atan2(dy, dx);
  const cosA = clamp((l1 * l1 + clamped * clamped - l2 * l2) / (2 * l1 * clamped), -1, 1);
  const angleA = Math.acos(cosA);
  const jointAngle = baseAngle + bendDir * angleA;
  const jx = rx + Math.cos(jointAngle) * l1;
  const jy = ry + Math.sin(jointAngle) * l1;
  const scale = clamped / dist;
  const ex = rx + dx * scale;
  const ey = ry + dy * scale;
  return { jx, jy, ex, ey };
}

function smoothLimbChainPath(ctx, pts, radii) {
  const left = [];
  const right = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    let tx, ty;
    if (i === 0) {
      tx = pts[1][0] - pts[0][0];
      ty = pts[1][1] - pts[0][1];
    } else if (i === n - 1) {
      tx = pts[n - 1][0] - pts[n - 2][0];
      ty = pts[n - 1][1] - pts[n - 2][1];
    } else {
      const dx1 = pts[i][0] - pts[i - 1][0];
      const dy1 = pts[i][1] - pts[i - 1][1];
      const d1 = Math.hypot(dx1, dy1) || 1;
      const dx2 = pts[i + 1][0] - pts[i][0];
      const dy2 = pts[i + 1][1] - pts[i][1];
      const d2 = Math.hypot(dx2, dy2) || 1;
      tx = dx1 / d1 + dx2 / d2;
      ty = dy1 / d1 + dy2 / d2;
    }
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;
    const r = radii[i];
    left.push([pts[i][0] + nx * r, pts[i][1] + ny * r]);
    right.push([pts[i][0] - nx * r, pts[i][1] - ny * r]);
  }

  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < n; i++) {
    const curr = left[i];
    if (i < n - 1) {
      const next = left[i + 1];
      ctx.quadraticCurveTo(curr[0], curr[1], (curr[0] + next[0]) * 0.5, (curr[1] + next[1]) * 0.5);
    } else {
      ctx.lineTo(curr[0], curr[1]);
    }
  }
  const endA = Math.atan2(right[n - 1][1] - left[n - 1][1], right[n - 1][0] - left[n - 1][0]);
  ctx.quadraticCurveTo(
    pts[n - 1][0] + Math.cos(endA - Math.PI / 2) * radii[n - 1] * 0.45,
    pts[n - 1][1] + Math.sin(endA - Math.PI / 2) * radii[n - 1] * 0.45,
    right[n - 1][0],
    right[n - 1][1]
  );
  for (let i = n - 2; i >= 0; i--) {
    const curr = right[i];
    if (i > 0) {
      const prev = right[i - 1];
      ctx.quadraticCurveTo(curr[0], curr[1], (curr[0] + prev[0]) * 0.5, (curr[1] + prev[1]) * 0.5);
    } else {
      ctx.lineTo(curr[0], curr[1]);
    }
  }
  ctx.closePath();
}

class SpringValue {
  constructor(initial = 0, stiffness = 88, damping = 10) {
    this.value = initial;
    this.vel = 0;
    this.stiffness = stiffness;
    this.damping = damping;
  }
  step(target, dt) {
    const force = (target - this.value) * this.stiffness;
    this.vel += force * dt;
    this.vel *= Math.exp(-this.damping * dt);
    this.value += this.vel * dt;
    return this.value;
  }
}

export const OUTFITS = {
  summer: {
    id: 'summer',
    label: '☀️ 白色夏日连衣裙',
    shortLabel: '夏日白裙',
    torsoKey: 'torso_dress',
    backKey: 'back_summer',
    line: '#6D4538',
    sock: '#FFFDFB',
    sockTrim: '#78BFEF',
    shoe: '#8A5648',
    shoeDark: '#5E372D',
    cyber: false,
  },
  sailor: {
    id: 'sailor',
    label: '⚓ 蓝白水手服',
    shortLabel: '水手服',
    torsoKey: 'torso_sailor',
    backKey: 'back_sailor',
    line: '#6D4538',
    sock: '#F9FBFF',
    sockTrim: '#2D4170',
    shoe: '#664037',
    shoeDark: '#442822',
    cyber: false,
  },
  neon: {
    id: 'neon',
    label: '⚡ 霓虹异界外套',
    shortLabel: '霓虹外套',
    torsoKey: 'torso_cyber',
    backKey: 'back_neon',
    line: '#5C3B34',
    sock: '#242744',
    sockTrim: '#3CF5FF',
    shoe: '#202340',
    shoeDark: '#121426',
    cyber: true,
  },
};

const ASSET_FILES = {
  head_front: '../shared-rig-assets/head_front.png',
  head_happy: '../shared-rig-assets/head_happy.png',
  hair_back: '../shared-rig-assets/hair_back.png',
  torso_dress: '../shared-rig-assets/torso_dress.png',
  torso_sailor: '../shared-rig-assets/torso_sailor.png',
  torso_cyber: '../shared-rig-assets/torso_cyber.png',
  back_upper: '../shared-rig-assets/back_upper.png',
};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(new Error(`Failed to load rig asset: ${src}`));
    img.src = src;
  });
}

/**
 * 为精绘背影 back_upper.png (271×560) 生成水手服与赛博霓虹外套的协调变体
 * 精准保留栗色长发与暖桃双臂原画，仅对衣裙与丝带区域进行智能重着色与细节叠加！
 */
function buildStyledBackVariant(baseImg, style) {
  const w = baseImg.naturalWidth || 271;
  const h = baseImg.naturalHeight || 560;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.drawImage(baseImg, 0, 0, w, h);

  if (style === 'summer') return c;

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const a = d[idx + 3];
      if (a < 18) continue;

      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];

      // Classify pixel:
      // Hair: warm chestnut brown (r > g > b + 14) mostly in y < 305
      const isHair = y < 308 && r > g + 6 && g > b + 8 && r < 232;
      // Skin (arms on outer left/right flanks below puff sleeves y > 265)
      const dxCenter = Math.abs(x - w * 0.5);
      const isSkin = y > 262 && dxCenter > 68 && r > 185 && g > 135 && r - b > 18;
      if (isHair || isSkin) continue;

      // Blue ribbon detection (hair bow + waist bow & tails)
      const isBlueRibbon = b > r + 18 && b > 125 && g > 95;
      // Skirt region vs upper bodice/sleeves
      const isSkirt = y >= 322;
      const isUpperClothing = y >= 170 && y < 322;

      if (style === 'sailor') {
        if (isBlueRibbon) {
          // Coral red ribbon matching torso_sailor.png
          const lum = (r * 0.25 + g * 0.45 + b * 0.3) / 255;
          d[idx] = clamp(Math.round(lum * 255 * 1.18 + 25), 0, 255);
          d[idx + 1] = clamp(Math.round(lum * 102), 0, 255);
          d[idx + 2] = clamp(Math.round(lum * 116), 0, 255);
        } else if (isSkirt) {
          // Deep navy pleated skirt matching torso_sailor.png
          const lum = (r + g + b) / (3 * 255);
          d[idx] = clamp(Math.round(lum * 64), 0, 255);
          d[idx + 1] = clamp(Math.round(lum * 84), 0, 255);
          d[idx + 2] = clamp(Math.round(lum * 136), 0, 255);
        }
      } else if (style === 'neon') {
        if (isBlueRibbon) {
          // Luminous magenta-violet cyber ribbon
          const lum = (r * 0.25 + g * 0.4 + b * 0.35) / 255;
          d[idx] = clamp(Math.round(lum * 255 * 1.15 + 32), 0, 255);
          d[idx + 1] = clamp(Math.round(lum * 92 + 12), 0, 255);
          d[idx + 2] = clamp(Math.round(lum * 245 + 22), 0, 255);
        } else if (isSkirt) {
          // Sleek dark midnight cyber skirt matching torso_cyber.png
          const lum = (r + g + b) / (3 * 255);
          d[idx] = clamp(Math.round(lum * 54), 0, 255);
          d[idx + 1] = clamp(Math.round(lum * 58), 0, 255);
          d[idx + 2] = clamp(Math.round(lum * 102), 0, 255);
        } else if (isUpperClothing) {
          // Dark techwear jacket back + sleeves
          const lum = (r + g + b) / (3 * 255);
          d[idx] = clamp(Math.round(lum * 50), 0, 255);
          d[idx + 1] = clamp(Math.round(lum * 54), 0, 255);
          d[idx + 2] = clamp(Math.round(lum * 96), 0, 255);
        }
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);

  // Add subtle signature neon piping on cyber back variant (hem stripe + sleeve cuffs)
  if (style === 'neon') {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    // Glowing cyan hem stripe near bottom of skirt
    ctx.strokeStyle = '#3DF5FF';
    ctx.lineWidth = 4.5;
    ctx.shadowColor = '#3DF5FF';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(26, 530);
    ctx.quadraticCurveTo(w * 0.5, 548, w - 26, 530);
    ctx.stroke();

    // Magenta-cyan sleeve cuff piping
    ctx.strokeStyle = '#FF4FD8';
    ctx.lineWidth = 3.2;
    ctx.shadowColor = '#FF4FD8';
    ctx.beginPath();
    ctx.moveTo(35, 260);
    ctx.lineTo(84, 270);
    ctx.moveTo(w - 35, 260);
    ctx.lineTo(w - 84, 270);
    ctx.stroke();
    ctx.restore();
  }

  return c;
}

export class XiaoxiaRig2D {
  constructor(width = 640, height = 960) {
    this.width = width;
    this.height = height;
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d');

    this.assets = null;
    this.ready = false;
    this.readyPromise = this._preloadAssets();

    this.outfitId = 'summer';
    this.facing = 'front'; // 'front' | 'left' | 'right' | 'back'
    this.action = 'wave';  // 'idle' | 'walk' | 'wave' | 'sit' | 'reach'
    this.speaking = false;
    this.moveSpeed = 0;
    this.windStrength = 0.35;

    this.time = 0;
    this.walkPhase = 0;
    this.blinkTimer = 2.8;
    this.isBlinking = false;

    this.sitBlend = 0;
    this.waveBlend = 1;
    this.reachBlend = 0;
    this.walkBlend = 0;

    this.hairSwayMain = new SpringValue(0, 58, 7.2);
    this.skirtSpring = new SpringValue(0, 76, 8.6);
    this.bodyBobSpring = new SpringValue(0, 130, 13);
    this.headTiltSpring = new SpringValue(0, 82, 10);
  }

  async _preloadAssets() {
    const entries = Object.entries(ASSET_FILES);
    const loaded = await Promise.all(entries.map(async ([k, src]) => [k, await loadImage(src)]));
    const map = Object.fromEntries(loaded);

    // Pre-build back view outfit variants
    map.back_summer = buildStyledBackVariant(map.back_upper, 'summer');
    map.back_sailor = buildStyledBackVariant(map.back_upper, 'sailor');
    map.back_neon = buildStyledBackVariant(map.back_upper, 'neon');

    this.assets = map;
    this.ready = true;
    this.render();
    return map;
  }

  setOutfit(id) {
    if (OUTFITS[id]) this.outfitId = id;
  }

  setState({ facing, action, moveSpeed, windStrength, speaking } = {}) {
    if (facing) this.facing = facing;
    if (action) this.action = action;
    if (typeof moveSpeed === 'number') this.moveSpeed = moveSpeed;
    if (typeof windStrength === 'number') this.windStrength = windStrength;
    if (typeof speaking === 'boolean') this.speaking = speaking;
  }

  snapActionBlends() {
    this.sitBlend = this.action === 'sit' ? 1 : 0;
    this.waveBlend = this.action === 'wave' ? 1 : 0;
    this.reachBlend = this.action === 'reach' ? 1 : 0;
    this.walkBlend = this.action === 'walk' ? 1 : 0;
    this.isBlinking = false;
    if (this.action === 'walk') {
      this.walkPhase = 0.88;
    }
  }

  update(dt) {
    const safeDt = clamp(dt, 0.001, 0.05);
    this.time += safeDt;

    const rate = 8.5 * safeDt;
    this.sitBlend = lerp(this.sitBlend, this.action === 'sit' ? 1 : 0, clamp(rate, 0, 1));
    this.waveBlend = lerp(this.waveBlend, this.action === 'wave' ? 1 : 0, clamp(rate, 0, 1));
    this.reachBlend = lerp(this.reachBlend, this.action === 'reach' ? 1 : 0, clamp(rate, 0, 1));
    const walking = this.action === 'walk' || this.moveSpeed > 0.08;
    this.walkBlend = lerp(this.walkBlend, walking ? 1 : 0, clamp(rate * 1.2, 0, 1));

    if (walking) {
      const freq = 6.0 + clamp(this.moveSpeed, 0, 2.5) * 1.4;
      this.walkPhase += safeDt * freq;
    } else {
      this.walkPhase += safeDt * 0.35;
    }

    // Natural quick blink cycle
    this.blinkTimer -= safeDt;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = 3.1 + Math.sin(this.time * 1.9) * 1.0 + 1.2;
    }
    this.isBlinking = this.blinkTimer < 0.13;

    const gust = Math.sin(this.time * 2.0) * 0.65 + Math.sin(this.time * 4.5) * 0.35;
    const windForce = this.windStrength * (0.95 + gust * 0.65);
    const walkSway = Math.sin(this.walkPhase) * this.walkBlend;
    const stepBounce = Math.abs(Math.sin(this.walkPhase)) * this.walkBlend;

    this.hairSwayMain.step(windForce * 18 + walkSway * 12, safeDt);
    this.skirtSpring.step(windForce * 13 + walkSway * 14, safeDt);
    this.bodyBobSpring.step(-stepBounce * 12 + Math.sin(this.time * 2.2) * 2.4, safeDt);

    const targetTilt =
      Math.sin(this.time * 1.3) * 0.025 +
      this.waveBlend * (0.065 + Math.sin(this.time * 3.8) * 0.02) -
      this.reachBlend * 0.035;
    this.headTiltSpring.step(targetTilt, safeDt);
  }

  /**
   * 柔体横向切片绘制：让精绘 PNG 长发与百褶裙随风/呼吸/步态产生 60fps 自然波浪形变！
   */
  _drawSoftSlicedImage(ctx, img, dx, dy, dw, dh, {
    slices = 10,
    startRatio = 0.0,
    endRatio = 1.0,
    swayAmp = 14,
    waveFreq = 3.2,
    wavePhase = 0,
  } = {}) {
    const sw = img.naturalWidth || img.width;
    const sh = img.naturalHeight || img.height;

    // Draw rigid top portion above startRatio without distortion
    if (startRatio > 0.001) {
      const rigidSH = sh * startRatio;
      const rigidDH = dh * startRatio;
      ctx.drawImage(img, 0, 0, sw, rigidSH + 1, dx, dy, dw, rigidDH + 1);
    }

    const spanRatio = endRatio - startRatio;
    const sliceSH = (sh * spanRatio) / slices;
    const sliceDH = (dh * spanRatio) / slices;

    for (let i = 0; i < slices; i++) {
      const p = (i + 0.5) / slices; // 0 at anchor -> 1 at flowing tip
      const quad = p * p;
      const offsetX =
        swayAmp * quad + Math.sin(this.time * 2.8 - p * waveFreq + wavePhase) * (Math.abs(swayAmp) * 0.24 + 2.5) * quad;
      const sy = sh * startRatio + i * sliceSH;
      const targetY = dy + dh * startRatio + i * sliceDH;
      // 1.2px vertical overlap avoids hairline seams between strips
      ctx.drawImage(img, 0, sy, sw, sliceSH + 1.2, dx + offsetX, targetY, dw, sliceDH + 1.2);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    if (!this.ready || !this.assets) return this.canvas;

    const outfit = OUTFITS[this.outfitId] || OUTFITS.summer;
    const facing = this.facing;

    ctx.save();
    if (facing === 'left') {
      ctx.translate(this.width, 0);
      ctx.scale(-1, 1);
    }

    if (facing === 'back') {
      this._drawBackView(ctx, outfit);
    } else if (facing === 'left' || facing === 'right') {
      this._drawFrontOrSideView(ctx, outfit, true);
    } else {
      this._drawFrontOrSideView(ctx, outfit, false);
    }

    ctx.restore();
    return this.canvas;
  }

  /* ===================== FRONT & 3/4 SIDE VIEW (精绘分层骨骼) ===================== */
  _drawFrontOrSideView(ctx, o, isSide = false) {
    const cx = 320;
    const groundY = 934;
    const bob = this.bodyBobSpring.value;
    const breath = Math.sin(this.time * 2.2) * 2.5;
    const sitDrop = this.sitBlend * 142;

    const hipX = cx + Math.sin(this.walkPhase) * 5 * this.walkBlend;
    const hipY = 562 + bob * 0.8 + sitDrop;
    const torsoTopY = 266 + bob * 0.72 + breath * 0.45 + sitDrop;
    const shoulderY = torsoTopY + 76;

    const hairSway = this.hairSwayMain.value + (isSide ? -10 : 0);
    const skirtSway = this.skirtSpring.value + (isSide ? -7 : 0);
    const headTilt = this.headTiltSpring.value + (isSide ? 0.04 : 0);

    // 3/4 Side perspective elegance (gentle lean & compact width without looking squished)
    ctx.save();
    if (isSide) {
      ctx.translate(cx, groundY);
      ctx.scale(0.93, 1.0);
      ctx.rotate(0.028 * this.walkBlend);
      ctx.translate(-cx, -groundY);
    }

    // 1. Hair Back Layer (12-slice soft-body swaying!)
    const hairW = 248;
    const hairH = Math.round(hairW * (560 / 380)); // ~365
    this._drawSoftSlicedImage(
      ctx,
      this.assets.hair_back,
      hipX - hairW * 0.5,
      torsoTopY - 218,
      hairW,
      hairH,
      {
        slices: 12,
        startRatio: 0.14,
        endRatio: 1.0,
        swayAmp: hairSway,
        waveFreq: 3.6,
        wavePhase: 0.4,
      }
    );

    // 2. Seamless 2-Bone IK Legs (behind pleated skirt hem!)
    const walkS = Math.sin(this.walkPhase);
    const walkC = Math.cos(this.walkPhase);
    const lHipX = hipX - (isSide ? 16 : 32);
    const rHipX = hipX + (isSide ? 16 : 32);

    const strideX = isSide ? 84 * this.walkBlend : 14 * this.walkBlend;
    const lWalkLift = Math.max(0, walkS) * 42 * this.walkBlend;
    const rWalkLift = Math.max(0, -walkS) * 42 * this.walkBlend;

    const lFootX = lerp(lHipX - 4 - walkC * strideX, hipX - 48, this.sitBlend);
    const lFootY = lerp(groundY - lWalkLift, groundY - 20, this.sitBlend);
    const rFootX = lerp(rHipX + 4 + walkC * strideX, hipX + 48, this.sitBlend);
    const rFootY = lerp(groundY - rWalkLift, groundY - 20, this.sitBlend);

    const legL = solve2BoneIK(lHipX, hipY, lFootX, lFootY, 186, 188, isSide ? -1 : -1);
    const legR = solve2BoneIK(rHipX, hipY, rFootX, rFootY, 186, 188, isSide ? -1 : 1);

    this._drawSeamlessLeg(ctx, o, lHipX, hipY, legL, -1, this.sitBlend, false);
    this._drawSeamlessLeg(ctx, o, rHipX, hipY, legR, 1, this.sitBlend, false);

    // 3. Seamless 2-Bone IK Arms (drawn BEHIND torso so they emerge cleanly from puff sleeves!)
    const lShoulderX = hipX - 68;
    const rShoulderX = hipX + 68;
    const armSwing = Math.sin(this.walkPhase) * (isSide ? 64 : 32) * this.walkBlend;

    // Left Arm target
    let lHandX = lShoulderX - 28 - Math.sin(this.time * 1.7) * 4 - Math.abs(armSwing) * 0.22;
    let lHandY = shoulderY + 194 - armSwing * 0.58;
    if (this.sitBlend > 0.01) {
      lHandX = lerp(lHandX, hipX - 36, this.sitBlend);
      lHandY = lerp(lHandY, hipY + 16, this.sitBlend);
    }
    if (this.waveBlend > 0.01) {
      lHandX = lerp(lHandX, lShoulderX - 34, this.waveBlend);
      lHandY = lerp(lHandY, shoulderY + 198, this.waveBlend);
    }
    if (this.reachBlend > 0.01) {
      lHandX = lerp(lHandX, lShoulderX - 44, this.reachBlend);
      lHandY = lerp(lHandY, shoulderY + 184, this.reachBlend);
    }
    const armL = solve2BoneIK(lShoulderX, shoulderY, lHandX, lHandY, 100, 100, 1);
    this._drawSeamlessArm(ctx, o, lShoulderX, shoulderY, armL, -1, false);

    // Right Arm target (graceful anime wave / inviting reach / relaxed natural swing)
    let rHandX = rShoulderX + 28 + Math.sin(this.time * 1.7) * 4 + Math.abs(armSwing) * 0.22;
    let rHandY = shoulderY + 194 + armSwing * 0.58;
    let rBend = -1;

    if (this.sitBlend > 0.01) {
      rHandX = lerp(rHandX, hipX + 36, this.sitBlend);
      rHandY = lerp(rHandY, hipY + 16, this.sitBlend);
    }
    if (this.waveBlend > 0.01) {
      const waveOsc = Math.sin(this.time * 6.8);
      const wx = rShoulderX + 102 + waveOsc * 26;
      const wy = shoulderY - 94 + Math.cos(this.time * 6.8) * 10;
      rHandX = lerp(rHandX, wx, this.waveBlend);
      rHandY = lerp(rHandY, wy, this.waveBlend);
      rBend = 1;
    }
    if (this.reachBlend > 0.01) {
      const rx = rShoulderX + 114 + Math.sin(this.time * 2.4) * 7;
      const ry = shoulderY - 18 + Math.cos(this.time * 2.1) * 6;
      rHandX = lerp(rHandX, rx, this.reachBlend);
      rHandY = lerp(rHandY, ry, this.reachBlend);
      rBend = 1;
    }
    const armR = solve2BoneIK(rShoulderX, shoulderY, rHandX, rHandY, 102, 102, rBend);
    this._drawSeamlessArm(ctx, o, rShoulderX, shoulderY, armR, 1, this.waveBlend > 0.4 || this.reachBlend > 0.4);

    // 4. Painted Torso + 8-Slice Soft-Body Pleated Skirt
    const torsoImg = this.assets[o.torsoKey] || this.assets.torso_dress;
    const torsoW = 282;
    const torsoH = Math.round(torsoW * (560 / 421)); // ~375
    this._drawSoftSlicedImage(ctx, torsoImg, hipX - torsoW * 0.5, torsoTopY, torsoW, torsoH, {
      slices: 8,
      startRatio: 0.42,
      endRatio: 1.0,
      swayAmp: skirtSway,
      waveFreq: 2.6,
      wavePhase: 1.1,
    });

    // 5. Warm Peach Neck seamlessly bridging torso collar and painted chin
    this._drawNeck(ctx, o, hipX, torsoTopY + 34, torsoTopY - 28);

    // 6. Painted Theatrical Head (pixel-aligned head_front.png <-> head_happy.png!)
    const headW = 224;
    const headH = Math.round(headW * (560 / 553)); // ~227
    const headPivotX = hipX + (isSide ? 5 : 0);
    const headPivotY = torsoTopY - 22; // chin pivot right above neck

    // Use joyful crescent-smile head_happy.png when waving, reaching cheerfully, or during quick blinks!
    const useHappy = this.waveBlend > 0.45 || this.isBlinking || (this.reachBlend > 0.65 && Math.sin(this.time * 1.5) > 0.4);
    const headImg = useHappy ? this.assets.head_happy : this.assets.head_front;

    ctx.save();
    ctx.translate(headPivotX, headPivotY);
    ctx.rotate(headTilt);
    // Subtle breathing / talking micro-pulse
    const talkBounce = this.speaking ? Math.sin(this.time * 14) * 1.2 : 0;
    ctx.drawImage(headImg, -headW * 0.5, -headH * 0.91 + talkBounce, headW, headH);
    ctx.restore();

    ctx.restore();
  }

  /* ===================== BACK VIEW (精绘背影 back_upper + 动态 2-Bone IK 双腿!) ===================== */
  _drawBackView(ctx, o) {
    const cx = 320;
    const groundY = 934;
    const bob = this.bodyBobSpring.value;
    const breath = Math.sin(this.time * 2.2) * 2.2;
    const sitDrop = this.sitBlend * 140;

    const hipX = cx + Math.sin(this.walkPhase) * 5 * this.walkBlend;
    const hipY = 562 + bob * 0.8 + sitDrop;

    const walkS = Math.sin(this.walkPhase);
    const walkC = Math.cos(this.walkPhase);
    const lHipX = hipX - 30;
    const rHipX = hipX + 30;

    const lLift = Math.max(0, walkS) * 46 * this.walkBlend;
    const rLift = Math.max(0, -walkS) * 46 * this.walkBlend;
    const lFootX = lerp(lHipX - 3 - walkC * 9 * this.walkBlend, hipX - 42, this.sitBlend);
    const lFootY = lerp(groundY - lLift, groundY - 18, this.sitBlend);
    const rFootX = lerp(rHipX + 3 + walkC * 9 * this.walkBlend, hipX + 42, this.sitBlend);
    const rFootY = lerp(groundY - rLift, groundY - 18, this.sitBlend);

    const legL = solve2BoneIK(lHipX, hipY, lFootX, lFootY, 186, 188, -1);
    const legR = solve2BoneIK(rHipX, hipY, rFootX, rFootY, 186, 188, 1);

    // 1. Dynamic 2-Bone IK Walking Legs behind back_upper skirt hem!
    this._drawSeamlessLeg(ctx, o, lHipX, hipY, legL, -1, this.sitBlend, true);
    this._drawSeamlessLeg(ctx, o, rHipX, hipY, legR, 1, this.sitBlend, true);

    // 2. Gorgeous Theatrical Painted Back Upper (with outfit variant + subtle skirt soft-body sway!)
    const backImg = this.assets[o.backKey] || this.assets.back_summer;
    const backH = 594;
    const backW = Math.round(backH * (271 / 560)); // ~288
    const backTopY = 44 + bob * 0.72 + breath * 0.5 + sitDrop;

    ctx.save();
    // Subtle natural shoulder rock while walking away
    const walkRock = Math.sin(this.walkPhase) * 0.022 * this.walkBlend;
    ctx.translate(hipX, backTopY + backH * 0.55);
    ctx.rotate(walkRock);
    ctx.translate(-hipX, -(backTopY + backH * 0.55));

    this._drawSoftSlicedImage(ctx, backImg, hipX - backW * 0.5, backTopY, backW, backH, {
      slices: 6,
      startRatio: 0.62,
      endRatio: 1.0,
      swayAmp: this.skirtSpring.value * 0.78,
      waveFreq: 2.8,
      wavePhase: 0.6,
    });
    ctx.restore();
  }

  /* ===================== SEAMLESS WARM-PEACH ANIME LIMBS ===================== */

  _drawNeck(ctx, o, x, bottomY, topY) {
    ctx.save();
    const grad = ctx.createLinearGradient(x, topY, x, bottomY);
    grad.addColorStop(0, '#F5C6AD');
    grad.addColorStop(0.32, '#FFEADC');
    grad.addColorStop(1, '#FCE0CE');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - 16, topY);
    ctx.lineTo(x + 16, topY);
    ctx.quadraticCurveTo(x + 18, bottomY - 6, x + 28, bottomY + 12);
    ctx.lineTo(x - 28, bottomY + 12);
    ctx.quadraticCurveTo(x - 18, bottomY - 6, x - 16, topY);
    ctx.closePath();
    ctx.fill();

    // Soft delicate warm-brown neck side contours only (matches painted anime lineart!)
    ctx.strokeStyle = o.line;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 16, topY + 6);
    ctx.quadraticCurveTo(x - 16, bottomY - 8, x - 20, bottomY + 4);
    ctx.moveTo(x + 16, topY + 6);
    ctx.quadraticCurveTo(x + 16, bottomY - 8, x + 20, bottomY + 4);
    ctx.stroke();

    // Soft cast shadow beneath chin
    ctx.fillStyle = 'rgba(205, 130, 105, 0.32)';
    ctx.beginPath();
    ctx.ellipse(x, topY + 12, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawSeamlessLeg(ctx, o, hx, hy, ik, side = 1, sitBlend = 0, isBack = false) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const { jx, jy, ex, ey } = ik;

    const sockRatio = o.cyber ? 0.3 : 0.47;
    const sx = lerp(jx, ex, sockRatio);
    const sy = lerp(jy, ey, sockRatio);
    const ankleX = lerp(jx, ex, 0.94);
    const ankleY = lerp(jy, ey, 0.94);

    const pts = [
      [hx, hy],
      [jx, jy],
      [sx, sy],
      [ankleX, ankleY],
    ];
    const radii = [20.5, 14.5, 12.6, 10.2];

    // Warm peach skin gradient matching head_front.png & back_upper.png!
    const skinGrad = ctx.createLinearGradient(hx - 20, hy, hx + 20, ankleY);
    skinGrad.addColorStop(0, '#F5C6AD');
    skinGrad.addColorStop(0.22, '#FFEADC');
    skinGrad.addColorStop(0.75, '#FDE2D2');
    skinGrad.addColorStop(1, '#F5C6AD');

    smoothLimbChainPath(ctx, pts, radii);
    ctx.fillStyle = skinGrad;
    ctx.fill();

    // Clip inside leg to paint soft knee tint & socks cleanly
    ctx.save();
    ctx.clip();

    // Soft upper skirt cast shadow on thighs
    const skirtShade = ctx.createLinearGradient(0, hy, 0, hy + 90);
    skirtShade.addColorStop(0, 'rgba(175, 110, 92, 0.36)');
    skirtShade.addColorStop(1, 'rgba(175, 110, 92, 0)');
    ctx.fillStyle = skirtShade;
    ctx.fillRect(hx - 40, hy - 10, 80, 105);

    // Subtle rosy anime knee blush
    if (!isBack && sitBlend < 0.7) {
      const kg = ctx.createRadialGradient(jx, jy + 4, 2, jx, jy + 4, 15);
      kg.addColorStop(0, 'rgba(235, 148, 132, 0.32)');
      kg.addColorStop(1, 'rgba(235, 148, 132, 0)');
      ctx.fillStyle = kg;
      ctx.beginPath();
      ctx.arc(jx, jy + 4, 15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Socks
    const sockAng = Math.atan2(ankleY - jy, ankleX - jx);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(sockAng - Math.PI / 2);
    ctx.fillStyle = o.sock;
    ctx.fillRect(-32, 0, 64, 210);
    // Subtle inner cylindrical shading on sock
    const sGrad = ctx.createLinearGradient(-16, 0, 16, 0);
    sGrad.addColorStop(0, 'rgba(120, 135, 170, 0.16)');
    sGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
    sGrad.addColorStop(1, 'rgba(120, 135, 170, 0.18)');
    ctx.fillStyle = sGrad;
    ctx.fillRect(-32, 0, 64, 210);

    // Sock top stripe
    ctx.fillStyle = o.sockTrim;
    ctx.fillRect(-32, 3, 64, o.cyber ? 6 : 4);
    ctx.restore();

    ctx.restore();

    // Fine warm-brown anime contour
    smoothLimbChainPath(ctx, pts, radii);
    ctx.strokeStyle = o.line;
    ctx.lineWidth = 2.3;
    ctx.stroke();

    // Styled Loafer / Mary Jane / Cyber Boot
    ctx.fillStyle = o.shoe;
    ctx.strokeStyle = o.line;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    if (isBack) {
      ctx.roundRect(ex - 15, ey - 24, 30, 26, [9, 9, 7, 7]);
    } else {
      ctx.ellipse(ex + side * 4, ey - 8, 20, 12.5, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();

    if (o.cyber) {
      ctx.strokeStyle = '#3DF5FF';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(ex - 12, ey - 2);
      ctx.lineTo(ex + 16, ey - 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = o.shoeDark;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ex - 12, ey - 14);
      ctx.lineTo(ex + 14, ey - 14);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawSeamlessArm(ctx, o, sx, sy, ik, side = 1, openPalm = false) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const { jx, jy, ex, ey } = ik;

    const pts = [
      [sx, sy],
      [jx, jy],
      [ex, ey],
    ];
    const radii = [12.8, 10.4, 8.2];

    const armGrad = ctx.createLinearGradient(sx, sy, ex, ey);
    armGrad.addColorStop(0, '#F6CAB2');
    armGrad.addColorStop(0.25, '#FFEADC');
    armGrad.addColorStop(1, '#FDE2D2');

    smoothLimbChainPath(ctx, pts, radii);
    ctx.fillStyle = armGrad;
    ctx.fill();

    // Soft elbow tint inside clip
    ctx.save();
    ctx.clip();
    const eg = ctx.createRadialGradient(jx, jy, 1, jx, jy, 12);
    eg.addColorStop(0, 'rgba(230, 145, 130, 0.28)');
    eg.addColorStop(1, 'rgba(230, 145, 130, 0)');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(jx, jy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    smoothLimbChainPath(ctx, pts, radii);
    ctx.strokeStyle = o.line;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Delicate anime hand
    ctx.fillStyle = '#FFEADC';
    ctx.strokeStyle = o.line;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    if (openPalm) {
      ctx.ellipse(ex, ey, 11.5, 14, side * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(ex - side * 8.5, ey + 2.5, 4.8, 7.0, -side * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.ellipse(ex, ey, 9.2, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}
