// V2 剧场版：新海诚级精绘 2D 骨骼透明部件 + 柔体切片网格飘动 + 2-Bone IK 无痕四肢 + 异世界光影融合引擎
import { clamp, lerp, smoothstep, damp, solveTwoBoneIK, Spring1D } from './physics.js';
import { WORLD_CONFIGS } from './worlds.js';

export const OUTFIT_CONFIGS = {
  dress: { id: 'dress', name: '☀️ 白色夏日连衣裙', shortName: '夏日白裙' },
  sailor: { id: 'sailor', name: '⚓ 海风蓝白水手服', shortName: '水手服' },
  cyber: { id: 'cyber', name: '⚡ 赛博霓虹机能外套', shortName: '赛博机能' },
};

const ASSET_BASE = '../shared-rig-assets/';
const ASSET_FILES = {
  headFront: 'head_front.png',
  headHappy: 'head_happy.png',
  hairBack: 'hair_back.png',
  torsoDress: 'torso_dress.png',
  torsoSailor: 'torso_sailor.png',
  torsoCyber: 'torso_cyber.png',
};

export class XiaoXiaRig {
  constructor() {
    this.outfit = 'dress';
    this.facing = 1; // +1 朝右，-1 朝左
    this.visualFacing = 1; // 平滑翻转插值
    this.speed = 0;
    this.walkCycle = 0;
    this.breathTime = 0;

    this.action = 'walk';
    this.weights = { walk: 1, run: 0, wave: 0, sit: 0, idle: 0 };

    // 视线追踪、微倾与表情混合
    this.lookX = 0;
    this.lookY = 0;
    this.headTilt = new Spring1D(0, 120, 14);
    this.headNod = new Spring1D(0, 140, 15);
    this.happyBlend = 0; // 0 = head_front, 1 = head_happy
    this.blinkTimer = 2.8;
    this.blinkAmount = 0;
    this.isTalking = false;
    this.talkTime = 0;

    // 点击互动开心反应（小跳 + 灿烂笑脸）
    this.clickHappyTimer = 0;
    this.hopProgress = 1; // 0 -> 1 播放一次弹性小跳

    // 柔体切片物理弹簧（驱动 hair_back 14 片 + torso 裙摆 10 片丝绸飘动）
    this.hairSway = new Spring1D(0, 72, 9.5);
    this.hairTipLag = new Spring1D(0, 48, 8.0);
    this.skirtSway = new Spring1D(0, 90, 11.0);
    this.skirtFlare = new Spring1D(0, 105, 12.0);

    // 精绘 PNG 部件异步预加载
    this.assets = {};
    this.assetsReady = false;
    this.assetsPromise = this.loadAssets();

    // 复用离屏画布用于异世界霓虹双色 Rim Light 与环境光融色（零每帧分配）
    this.fxCanvas = document.createElement('canvas');
    this.fxCanvas.width = 440;
    this.fxCanvas.height = 460;
    this.fxCtx = this.fxCanvas.getContext('2d');

    this.rimCanvas = document.createElement('canvas');
    this.rimCanvas.width = 440;
    this.rimCanvas.height = 460;
    this.rimCtx = this.rimCanvas.getContext('2d');

    this.lastPose = {
      rootX: 0,
      groundY: 0,
      headX: 0,
      headY: 0,
      lowestFootY: 0,
      sitBlend: 0,
    };
  }

  loadAssets() {
    const entries = Object.entries(ASSET_FILES);
    return Promise.all(
      entries.map(
        ([key, filename]) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
              this.assets[key] = img;
              resolve(true);
            };
            img.onerror = () => {
              this.assets[key] = null;
              resolve(false);
            };
            img.src = ASSET_BASE + filename;
          })
      )
    ).then(() => {
      this.assetsReady = true;
    });
  }

  setOutfit(id) {
    if (OUTFIT_CONFIGS[id]) this.outfit = id;
  }

  setAction(act) {
    this.action = act;
  }

  setTalking(talking) {
    this.isTalking = talking;
  }

  triggerHappyReaction(lookDirX = null) {
    this.clickHappyTimer = 1.25;
    if (this.weights.sit < 0.3) {
      this.hopProgress = 0;
    }
    if (lookDirX !== null && Math.abs(lookDirX) > 40) {
      this.facing = lookDirX >= 0 ? 1 : -1;
    }
  }

  update(dt, { rootX, groundY, scale = 1, speed = 0, facing = 1, windX = -35, windY = 0, mouseX = 0.65, mouseY = 0.45, viewportW = 1280, viewportH = 720 }) {
    const safeDt = Math.min(dt, 0.033);
    this.breathTime += safeDt;
    this.speed = speed;
    this.facing = facing;
    this.visualFacing = damp(this.visualFacing, facing, 14, safeDt);
    if (Math.abs(this.visualFacing) < 0.15) {
      this.visualFacing = facing * 0.15;
    }

    // 动作混合权重
    const targets = {
      walk: this.action === 'walk' ? 1 : 0,
      run: this.action === 'run' ? 1 : 0,
      wave: this.action === 'wave' ? 1 : 0,
      sit: this.action === 'sit' ? 1 : 0,
      idle: this.action === 'idle' ? 1 : 0,
    };
    for (const k of Object.keys(this.weights)) {
      this.weights[k] = damp(this.weights[k], targets[k], 8.5, safeDt);
    }

    // 步态相位（严格绑定真实位移速度，杜绝滑步）
    const moveFactor = this.weights.walk + this.weights.run;
    if (moveFactor > 0.02) {
      const absSpeed = Math.abs(speed);
      const strideLen = lerp(146, 204, this.weights.run) * scale;
      const cycleRate = Math.max(0.8, (absSpeed / strideLen) * Math.PI * 2);
      this.walkCycle += cycleRate * safeDt;
    } else {
      const targetPhase = Math.round(this.walkCycle / Math.PI) * Math.PI;
      this.walkCycle = damp(this.walkCycle, targetPhase, 5.5, safeDt);
    }

    // 点击小跳与开心笑颜倒计时
    if (this.clickHappyTimer > 0) {
      this.clickHappyTimer = Math.max(0, this.clickHappyTimer - safeDt);
    }
    if (this.hopProgress < 1) {
      this.hopProgress = Math.min(1, this.hopProgress + safeDt * 2.45);
    }

    // 鼠标眼神/头部微转追踪
    const approxHeadX = rootX;
    const approxHeadY = groundY - lerp(268, 206, this.weights.sit) * scale;
    const dx = mouseX * viewportW - approxHeadX;
    const dy = mouseY * viewportH - approxHeadY;
    this.lookX = damp(this.lookX, clamp((dx / 360) * this.facing, -1, 1), 10, safeDt);
    this.lookY = damp(this.lookY, clamp(dy / 280, -0.8, 0.8), 10, safeDt);

    // 头部柔和微倾与说话韵律微点
    const talkNod = this.isTalking ? Math.sin(this.talkTime * 8.5) * 0.028 : 0;
    const walkSwayTilt = Math.sin(this.walkCycle) * (this.weights.walk * 0.024 + this.weights.run * 0.04);
    const targetTilt =
      this.weights.wave * 0.105 +
      this.weights.sit * -0.055 +
      this.weights.run * -0.035 +
      this.lookX * 0.055 +
      walkSwayTilt +
      Math.sin(this.breathTime * 1.4) * 0.018;
    this.headTilt.update(targetTilt, safeDt);
    this.headNod.update(this.lookY * 2.8 + talkNod * 22, safeDt);

    // 自然眨眼
    this.blinkTimer -= safeDt;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = 3.0 + ((Math.sin(this.breathTime * 17.7) * 0.5 + 0.5) * 2.8);
      this.blinkAmount = 1.0;
    }
    if (this.blinkAmount > 0) {
      this.blinkAmount = Math.max(0, this.blinkAmount - safeDt * 7.2);
    }

    if (this.isTalking) {
      this.talkTime += safeDt;
    } else {
      this.talkTime = 0;
    }

    // 精绘头脸（head_front <-> head_happy）平滑融合权重：
    // 招手 / 点击互动 / 开心小跑开心瞬间 / 眨眼瞬间平滑过渡到弯月笑眼！
    const wantHappy =
      this.weights.wave > 0.48 ||
      this.clickHappyTimer > 0 ||
      (this.weights.run > 0.55 && Math.sin(this.breathTime * 1.8) > 0.15) ||
      (this.weights.sit > 0.7 && this.isTalking && Math.sin(this.talkTime * 1.4) > 0.45);
    const blinkPulse = Math.sin(this.blinkAmount * Math.PI);
    const targetHappy = wantHappy ? 1.0 : blinkPulse * 0.88;
    this.happyBlend = damp(this.happyBlend, targetHappy, wantHappy ? 10 : 18, safeDt);

    // 柔体切片弹簧更新（驱动长发与裙摆在 60fps 下真丝绸般飞扬！）
    const relWind = windX - speed * 0.92;
    const hairTarget = clamp(relWind * 0.24, -46, 46);
    this.hairSway.update(hairTarget, safeDt);
    this.hairTipLag.update(this.hairSway.value * 1.32, safeDt);

    const stepKick = Math.sin(this.walkCycle) * (this.weights.walk * 5.5 + this.weights.run * 12.0) * this.facing;
    const skirtTarget = clamp(relWind * 0.155 + stepKick * 0.45, -34, 34);
    this.skirtSway.update(skirtTarget, safeDt);
    this.skirtFlare.update(
      clamp(Math.abs(relWind) * 0.0014 + this.weights.run * 0.16 + this.weights.walk * 0.06, 0, 0.30),
      safeDt
    );

    const pose = this.computeSkeleton(rootX, groundY, scale);
    this.lastPose = {
      rootX,
      groundY,
      headX: pose.headCenter.x,
      headY: pose.headCenter.y - pose.headH * 0.46,
      lowestFootY: Math.max(pose.leftFoot.soleY, pose.rightFoot.soleY),
      sitBlend: this.weights.sit,
    };
  }

  computeSkeleton(rootX, groundY, scale) {
    const f = this.facing;
    const wWalk = this.weights.walk;
    const wRun = this.weights.run;
    const wWave = this.weights.wave;
    const wSit = this.weights.sit;
    const wMove = clamp(wWalk + wRun, 0, 1);

    // 点击元气小跳高度
    const hopY = this.hopProgress < 1 ? -Math.sin(this.hopProgress * Math.PI) * 18 * scale : 0;

    // 精绘部件严格剧场版黄金尺寸（头身比 1 : 5.3~5.5）
    const torsoH = 140 * scale;
    const torsoW = torsoH * (421 / 560); // 105.25 * scale
    const headH = 77 * scale;
    const headW = headH * (553 / 560); // 76.0 * scale
    const backHairH = 156 * scale;
    const backHairW = backHairH * (380 / 560); // 105.86 * scale

    // 行走时身体略微收窄呈现自然 3/4 轻盈侧身感，招手/坐下时舒展面向镜头
    const bodyTurnScaleX = lerp(0.92, 1.0, clamp(wWave + wSit * 0.85, 0, 1));

    const breath = Math.sin(this.breathTime * 2.15) * 1.6 * scale;
    const walkBob = -Math.abs(Math.sin(this.walkCycle)) * 4.4 * scale * wWalk;
    const runBob = (-Math.abs(Math.sin(this.walkCycle)) * 9.5 - 3.0) * scale * wRun;

    // 躯干垂直锚点（站立裙底在 groundY - 99*s，坐下稳坐木桩/长椅/赛博台）
    const standTorsoBottomY = groundY - 99 * scale + walkBob + runBob + breath * 0.4 + hopY;
    const sitTorsoBottomY = groundY - 38 * scale + breath * 0.3;
    const torsoBottomY = lerp(standTorsoBottomY, sitTorsoBottomY, wSit);
    const torsoTopY = torsoBottomY - torsoH;
    const torsoX = rootX + (wRun * 5 - wSit * 7) * f * scale;

    const torsoLean = (
      0.025 * wWalk +
      0.115 * wRun -
      0.028 * wWave +
      0.035 * wSit +
      Math.sin(this.breathTime * 1.5) * 0.008
    ) * f;

    // 旋转辅助（绕躯干腰心旋转，保证所有锚点与精绘 PNG 100% 同步！）
    const pivotX = torsoX;
    const pivotY = torsoTopY + torsoH * 0.42;
    const toWorld = (lx, ly) => {
      const c = Math.cos(torsoLean);
      const sn = Math.sin(torsoLean);
      return {
        x: pivotX + lx * c - ly * sn,
        y: pivotY + lx * sn + ly * c,
      };
    };

    // 颈部底部（精绘领口内部）与颈部顶端（下巴衔接处）
    const neckBase = toWorld(0, -torsoH * 0.30);
    const neckTop = toWorld(0, -torsoH * 0.455);
    const headCenter = {
      x: neckTop.x + this.lookX * 1.8 * f * scale,
      y: neckTop.y - headH * 0.39 + this.headNod.value * 0.25 * scale,
    };

    // 左右袖口内部肩锚点（像素测量：torso x = ±0.248*W, y = 0.255*H）
    const sleeveOffsetX = torsoW * 0.246 * bodyTurnScaleX;
    const sleeveLocalY = -torsoH * 0.165;
    const shoulderFar = toWorld(sleeveOffsetX * f, sleeveLocalY);
    const shoulderNear = toWorld(-sleeveOffsetX * f, sleeveLocalY);

    // 髋部双腿根锚点（深藏百褶裙内部 y = 0.65*H）
    const hipOffsetX = torsoW * 0.115 * bodyTurnScaleX;
    const hipLocalY = torsoH * 0.23;
    const hipFar = toWorld(hipOffsetX * f, hipLocalY);
    const hipNear = toWorld(-hipOffsetX * f, hipLocalY);

    // ========== 双腿 2-Bone IK ==========
    const thighLen = 58 * scale;
    const shinLen = 58 * scale;
    const footH = 14 * scale;

    const computeLeg = (hipPt, phaseOffset, isNear) => {
      const ph = this.walkCycle + phaseOffset;
      const strideX = (wWalk * 31 + wRun * 49) * scale;
      const liftY = (wWalk * 17 + wRun * 33) * scale;

      const swingSin = Math.sin(ph);
      const strideCos = Math.cos(ph);
      const moveAnkleX = rootX - strideCos * strideX * f + (isNear ? -4 : 5) * f * scale;
      const lift = swingSin > 0 ? Math.pow(swingSin, 0.88) * liftY : 0;
      const moveAnkleY = groundY - footH - lift + hopY;
      const moveFootAngle = swingSin > 0
        ? (-0.15 + strideCos * 0.24) * f
        : clamp(strideCos * 0.14, -0.12, 0.18) * f;

      // 招手/站立：优雅淑女一前一后微斜站姿（严格踩实 groundY！）
      const standAnkleX = rootX + (isNear ? -12 : 14) * f * scale;
      const standAnkleY = groundY - footH + hopY;
      const standFootAngle = (isNear ? -0.02 : 0.05) * f;

      // 坐姿：双腿从百褶裙摆下自然前伸并悠闲轻晃脚尖
      const dangle = Math.sin(this.breathTime * 2.3 + (isNear ? 0 : 1.0)) * 5.0 * scale;
      const sitAnkleX = torsoX + (isNear ? 28 : 42) * f * scale + dangle * f;
      const sitAnkleY = groundY - footH - (isNear ? 5 : 9) * scale - Math.abs(dangle) * 0.16;
      const sitFootAngle = (0.28 + Math.sin(this.breathTime * 2.3 + (isNear ? 0 : 1.0)) * 0.09) * f;

      const baseAnkleX = lerp(standAnkleX, moveAnkleX, wMove);
      const baseAnkleY = lerp(standAnkleY, moveAnkleY, wMove);
      const baseFootAngle = lerp(standFootAngle, moveFootAngle, wMove);

      const ankleX = lerp(baseAnkleX, sitAnkleX, wSit);
      const ankleY = lerp(baseAnkleY, sitAnkleY, wSit);
      const footAngle = lerp(baseFootAngle, sitFootAngle, wSit);

      const ik = solveTwoBoneIK(hipPt.x, hipPt.y, ankleX, ankleY, thighLen, shinLen, -f);
      return { ik, footAngle, soleY: ik.ey + footH };
    };

    const farLeg = computeLeg(hipFar, Math.PI, false);
    const nearLeg = computeLeg(hipNear, 0, true);

    // ========== 双臂 2-Bone IK（从泡泡袖口内部自然无缝伸出！） ==========
    const upperArmLen = 35 * scale;
    const foreArmLen = 34 * scale;

    const cupPos = toWorld(18 * f * scale, -torsoH * 0.05);

    const computeArm = (sh, isNear) => {
      const ph = this.walkCycle + (isNear ? Math.PI : 0);

      // 1. 漫步与小跑自然摆臂（手臂微往外舒展，绝不藏在裙子后面消失！）
      const swingAmt = (wWalk * 25 + wRun * 38) * scale;
      const swingX = Math.cos(ph) * swingAmt * f;
      const swingLift = Math.max(0, Math.cos(ph)) * (wWalk * 12 + wRun * 24) * scale;
      const sideSpread = (isNear ? -8 : 10) * f * scale;
      const walkHandX = sh.x + sideSpread + swingX + (wRun * 11 * f * scale);
      const walkHandY = sh.y + (56 - wRun * 15) * scale - swingLift;

      // 2. 站立优雅微垂
      const idleHandX = sh.x + (isNear ? -12 : 14) * f * scale;
      const idleHandY = sh.y + 56 * scale + breath * 0.5;

      // 3. 回头招手：远侧手（右前手）在身侧外上方舒展举高挥手，近侧手自然轻扶裙侧
      const waveOsc = Math.sin(this.breathTime * 7.2);
      const waveHandX = isNear
        ? sh.x - 16 * f * scale
        : sh.x + (36 + waveOsc * 11) * f * scale;
      const waveHandY = isNear
        ? sh.y + 50 * scale
        : sh.y - (34 + Math.cos(this.breathTime * 7.2) * 5) * scale;

      // 4. 坐下捧冰麦茶杯（双手自然合拢托住胸前玻璃杯！）
      const sitHandX = cupPos.x + (isNear ? -6 : 6) * f * scale;
      const sitHandY = cupPos.y + (isNear ? 4 : 0) * scale;

      let hx = lerp(idleHandX, walkHandX, wMove);
      let hy = lerp(idleHandY, walkHandY, wMove);
      hx = lerp(hx, waveHandX, wWave);
      hy = lerp(hy, waveHandY, wWave);
      hx = lerp(hx, sitHandX, wSit);
      hy = lerp(hy, sitHandY, wSit);

      // 肘部向自然外/下侧弯曲
      const bend = isNear ? +f : (!isNear && wWave > 0.35 ? +f : +f);
      const ik = solveTwoBoneIK(sh.x, sh.y, hx, hy, upperArmLen, foreArmLen, bend);
      return { ik };
    };

    const farArm = computeArm(shoulderFar, false);
    const nearArm = computeArm(shoulderNear, true);

    return {
      torsoX,
      torsoTopY,
      torsoBottomY,
      torsoW,
      torsoH,
      bodyTurnScaleX,
      pivotX,
      pivotY,
      torsoLean,
      neckBase,
      neckTop,
      headCenter,
      headW,
      headH,
      headAngle: this.headTilt.value * f,
      backHairW,
      backHairH,
      farLeg,
      nearLeg,
      farArm,
      nearArm,
      leftFoot: farLeg,
      rightFoot: nearLeg,
      cup: cupPos,
      scale,
    };
  }

  getPalette(worldCfg) {
    const isCyberWorld = worldCfg.light.dualNeon;
    const base = {
      skinLight: '#ffeadc',
      skinMid: '#fce0ce',
      skinShadow: '#f5c6ad',
      outline: '#6d4538', // 纤细柔和暖棕色描边，完美匹配精绘原画！
      rimRight: worldCfg.light.rimColor,
      rimLeft: worldCfg.light.rimColorLeft,
      isCyberWorld,
    };
    if (this.outfit === 'dress') {
      return {
        ...base,
        sock: '#fffefc',
        sockShadow: '#e4eaf5',
        shoe: '#8c5a44',
        shoeLight: '#ad785e',
        shoeSole: '#523225',
      };
    }
    if (this.outfit === 'sailor') {
      return {
        ...base,
        sock: '#ffffff',
        sockShadow: '#dde5f2',
        shoe: '#633c2e',
        shoeLight: '#855644',
        shoeSole: '#361f17',
      };
    }
    return {
      ...base,
      sock: '#1f1a33',
      sockShadow: '#120e21',
      neonA: '#00f2ff',
      neonB: '#ff2a9d',
      shoe: '#201c38',
      shoeLight: '#36305c',
      shoeSole: '#00f2ff',
    };
  }

  /**
   * 渲染完整剧场版角色（含地面阴影、雨夜倒影、异世界霓虹双色 Rim Light 合成）
   */
  render(ctx, rootX, groundY, scale, worldId, time) {
    const worldCfg = WORLD_CONFIGS[worldId] || WORLD_CONFIGS.shinkai;
    const pose = this.computeSkeleton(rootX, groundY, scale);

    // 1. 地面柔和接触阴影
    ctx.save();
    ctx.fillStyle = worldCfg.light.shadowColor;
    const shadowW = lerp(38, 48, this.weights.sit) * scale;
    const shadowH = 8.5 * scale;
    ctx.beginPath();
    ctx.ellipse(rootX + this.weights.sit * 4 * this.facing * scale, groundY + 1, shadowW, shadowH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. 在离屏 fxCanvas 中绘制干净的角色本体，方便做雨夜倒影 + 异世界霓虹 Rim Light 零瑕疵合成！
    const fxW = this.fxCanvas.width;
    const fxH = this.fxCanvas.height;
    const originX = fxW * 0.5;
    const originY = fxH - 42; // 留出底部裕量

    this.fxCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.fxCtx.clearRect(0, 0, fxW, fxH);
    this.fxCtx.save();
    this.fxCtx.translate(originX - rootX, originY - groundY);
    this.drawCharacterLayers(this.fxCtx, pose, worldCfg, time);
    this.fxCtx.restore();

    const destX = rootX - originX;
    const destY = groundY - originY;

    // 3. 赛博异世界：潮湿街道拉丝倒影
    if (worldCfg.light.wetReflection) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(rootX - 180 * scale, groundY - 2, 360 * scale, 190 * scale);
      ctx.clip();
      ctx.translate(0, groundY * 2 + 2);
      ctx.scale(1, -0.56);
      ctx.globalAlpha = 0.24;
      ctx.drawImage(this.fxCanvas, destX, destY);
      ctx.restore();
    }

    // 4. 异世界 / 日光 Rim Light 边缘高光合成
    if (worldCfg.light.dualNeon) {
      // 给角色叠加 16% 暗紫蓝夜色环境光融色
      this.fxCtx.save();
      this.fxCtx.globalCompositeOperation = 'source-atop';
      this.fxCtx.fillStyle = 'rgba(34, 18, 78, 0.22)';
      this.fxCtx.fillRect(0, 0, fxW, fxH);
      this.fxCtx.restore();

      // 生成左品红 + 右电光青双色霓虹剪影边缘光（Rim Light）
      this.drawTintedSilhouette(ctx, destX - 2.6 * scale, destY - 0.8 * scale, '#ff2a9d', 0.72, 10);
      this.drawTintedSilhouette(ctx, destX + 2.6 * scale, destY - 0.8 * scale, '#00f2ff', 0.78, 10);
      ctx.drawImage(this.fxCanvas, destX, destY);
    } else {
      // 阳光暖金柔和 Rim Light（向阳右侧极微暖辉）
      this.drawTintedSilhouette(ctx, destX + 1.8 * scale, destY - 1.2 * scale, '#fff7cc', 0.34, 6);
      ctx.drawImage(this.fxCanvas, destX, destY);
    }
  }

  drawTintedSilhouette(ctx, dx, dy, color, alpha, blurPx) {
    const rw = this.rimCanvas.width;
    const rh = this.rimCanvas.height;
    this.rimCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.rimCtx.clearRect(0, 0, rw, rh);
    this.rimCtx.drawImage(this.fxCanvas, 0, 0);
    this.rimCtx.globalCompositeOperation = 'source-in';
    this.rimCtx.fillStyle = color;
    this.rimCtx.fillRect(0, 0, rw, rh);
    this.rimCtx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.globalAlpha = alpha;
    if (blurPx > 0) {
      ctx.shadowColor = color;
      ctx.shadowBlur = blurPx;
    }
    ctx.drawImage(this.rimCanvas, dx, dy);
    ctx.restore();
  }

  drawCharacterLayers(ctx, pose, worldCfg, time) {
    const s = pose.scale;
    const pal = this.getPalette(worldCfg);
    const isSittingCupFront = this.weights.sit > 0.32;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Layer 1: 精绘飘逸长发后层（14 条水平薄片丝绸波浪变形！）
    this.drawDeformedBackHair(ctx, pose, time);

    // Layer 2: 远侧腿与鞋（深藏百褶裙下自然伸出）
    this.drawLeg(ctx, pose.farLeg, s, pal, false);

    // Layer 3: 近侧腿与鞋（同样压在精绘百褶裙后方，零断缝！）
    this.drawLeg(ctx, pose.nearLeg, s, pal, true);

    // Layer 4: 双臂（平时从泡泡袖口内部自然伸出，层级压在 torso 后方，零穿帮！）
    if (!isSittingCupFront) {
      this.drawArm(ctx, pose.farArm.ik, s, pal, false, false);
      this.drawArm(ctx, pose.nearArm.ik, s, pal, true, false);
    } else {
      // 坐下捧茶时：上臂藏在泡泡袖口之后，前臂与手+茶杯在前侧！
      this.drawArmUpperOnly(ctx, pose.farArm.ik, s, pal, false);
      this.drawArmUpperOnly(ctx, pose.nearArm.ik, s, pal, true);
    }

    // Layer 5: 柔美天鹅颈 + 下巴柔和三角阴影（无缝衔接精绘领口与头脸）
    this.drawNeck(ctx, pose, pal);

    // Layer 6: 精绘服装躯干 + 10 片柔体飘动百褶裙摆（3 套像素级对齐一键切换！）
    this.drawDeformedTorso(ctx, pose, time);

    // Layer 7: 坐下捧冰麦茶（前臂 + 玻璃茶杯 + 小手在胸前清晰自然呈现！）
    if (isSittingCupFront) {
      this.drawArmForeOnly(ctx, pose.farArm.ik, s, pal, false);
      this.drawIcedTeaCup(ctx, pose.cup.x, pose.cup.y, s, this.weights.sit, time);
      this.drawArmForeOnly(ctx, pose.nearArm.ik, s, pal, true);
    }

    // Layer 8: 精绘剧场版头脸（head_front <-> head_happy 平滑混合 + 眨眼 + 说话微动）
    this.drawHeadSprite(ctx, pose, pal);

    ctx.restore();
  }

  // ==================== 1. 精绘后发 14 条柔体切片波浪飘动 ====================
  drawDeformedBackHair(ctx, pose, time) {
    const img = this.assets.hairBack;
    if (!img) return;
    const s = pose.scale;
    const fSign = this.visualFacing >= 0 ? 1 : -1;
    const flipX = Math.abs(this.visualFacing) * fSign;

    const w = pose.backHairW;
    const h = pose.backHairH;
    const topX = pose.headCenter.x - 1.5 * this.facing * s;
    const topY = pose.headCenter.y - pose.headH * 0.50;

    ctx.save();
    ctx.translate(topX, topY);
    ctx.rotate(pose.headAngle * 0.72);
    ctx.scale(flipX, 1);

    const slices = 14;
    const srcW = img.naturalWidth;
    const srcH = img.naturalHeight;
    const overlap = 1.4; // 微量重叠消除高 DPI 切片细缝

    const baseSwayLocal = this.hairSway.value * fSign * s;
    const tipLagLocal = this.hairTipLag.value * fSign * s;
    const flutterAmp = (2.8 + Math.abs(this.speed) * 0.015 + this.weights.run * 4.5) * s;

    for (let i = 0; i < slices; i++) {
      const t0 = i / slices;
      const t1 = (i + 1) / slices;
      const tMid = (t0 + t1) * 0.5;

      // 顶部 20% 紧贴后脑勺，向下按幂函数递增丝绸飘扬
      const bendT = clamp((tMid - 0.18) / 0.82, 0, 1);
      const sway =
        lerp(baseSwayLocal, tipLagLocal, bendT) * Math.pow(bendT, 1.55) +
        Math.sin(time * 5.2 - bendT * 4.2) * flutterAmp * Math.pow(bendT, 1.25);

      const widthStretch = 1 + bendT * Math.min(0.14, Math.abs(baseSwayLocal) * 0.0028);
      const sy = Math.floor(t0 * srcH);
      const sh = Math.min(srcH - sy, Math.ceil((t1 - t0) * srcH) + 2);
      const dy = t0 * h;
      const dh = (t1 - t0) * h + (i < slices - 1 ? overlap : 0);
      const dw = w * widthStretch;

      ctx.drawImage(img, 0, sy, srcW, sh, -dw * 0.5 + sway, dy, dw, dh);
    }
    ctx.restore();
  }

  // ==================== 2. 精绘躯干 + 下半百褶裙 10 片丝绸波浪变形 ====================
  drawDeformedTorso(ctx, pose, time) {
    const key =
      this.outfit === 'sailor'
        ? 'torsoSailor'
        : this.outfit === 'cyber'
          ? 'torsoCyber'
          : 'torsoDress';
    const img = this.assets[key];
    if (!img) return;

    const s = pose.scale;
    const fSign = this.visualFacing >= 0 ? 1 : -1;
    const flipX = Math.abs(this.visualFacing) * pose.bodyTurnScaleX * fSign;

    const w = pose.torsoW;
    const h = pose.torsoH;
    const srcW = img.naturalWidth;
    const srcH = img.naturalHeight;

    ctx.save();
    ctx.translate(pose.pivotX, pose.pivotY);
    ctx.rotate(pose.torsoLean);
    ctx.scale(flipX, 1);

    const localTopY = pose.torsoTopY - pose.pivotY;
    const splitRatio = 0.43; // 腰线以上保持绝对锐利清晰，腰线以下百褶裙柔体飘动！
    const splitSrcY = Math.floor(srcH * splitRatio);
    const splitDstH = h * splitRatio;

    // 1. 上半身（领口、泡泡袖、领结、机能夹克）整块无失真精绘渲染
    ctx.drawImage(img, 0, 0, srcW, splitSrcY + 2, -w * 0.5, localTopY, w, splitDstH + 1.2);

    // 2. 下半百褶裙（43% ~ 100%）：10 条水平薄片丝绸波浪变形
    const slices = 10;
    const skirtSrcH = srcH - splitSrcY;
    const skirtDstH = h * (1 - splitRatio);
    const overlap = 1.4;

    const swayLocal = this.skirtSway.value * fSign * s;
    const sitForwardLocal = this.weights.sit * 15 * s; // 坐下时百褶裙底优雅向前铺展！
    const flareAmt = this.skirtFlare.value + this.weights.sit * 0.08;
    const flutterAmp = (1.6 + Math.abs(this.speed) * 0.012 + this.weights.run * 3.0) * s;

    for (let i = 0; i < slices; i++) {
      const u0 = i / slices;
      const u1 = (i + 1) / slices;
      const uMid = (u0 + u1) * 0.5;

      const shiftX =
        swayLocal * Math.pow(uMid, 1.45) +
        sitForwardLocal * Math.pow(uMid, 1.15) +
        Math.sin(time * 6.0 - uMid * 3.6) * flutterAmp * Math.pow(uMid, 1.2);

      const widthScale = 1 + flareAmt * Math.pow(uMid, 1.15);
      const sy = splitSrcY + Math.floor(u0 * skirtSrcH);
      const sh = Math.min(srcH - sy, Math.ceil((u1 - u0) * skirtSrcH) + 2);
      const dy = localTopY + splitDstH + u0 * skirtDstH;
      const dh = (u1 - u0) * skirtDstH + (i < slices - 1 ? overlap : 0);
      const dw = w * widthScale;

      ctx.drawImage(img, 0, sy, srcW, sh, -dw * 0.5 + shiftX, dy, dw, dh);
    }
    ctx.restore();
  }

  // ==================== 3. 精绘头脸（head_front <-> head_happy 像素级平滑融合） ====================
  drawHeadSprite(ctx, pose, pal) {
    const front = this.assets.headFront;
    const happy = this.assets.headHappy;
    if (!front) return;

    const s = pose.scale;
    const fSign = this.visualFacing >= 0 ? 1 : -1;
    const flipX = Math.abs(this.visualFacing) * fSign;

    const w = pose.headW;
    const h = pose.headH;

    // 说话时极轻柔的呼吸微缩弹性
    const talkScaleY = this.isTalking ? 1 + Math.sin(this.talkTime * 14) * 0.008 : 1;

    ctx.save();
    ctx.translate(pose.headCenter.x, pose.headCenter.y);
    ctx.rotate(pose.headAngle);
    ctx.scale(flipX, talkScaleY);

    // 像素 100% 对齐的双表情平滑混合
    const hb = clamp(this.happyBlend, 0, 1);
    if (hb < 0.98) {
      ctx.globalAlpha = 1;
      ctx.drawImage(front, -w * 0.5, -h * 0.5, w, h);
    }
    if (happy && hb > 0.02) {
      ctx.globalAlpha = hb;
      ctx.drawImage(happy, -w * 0.5, -h * 0.5, w, h);
    }

    // 说话但处于开眼微笑态时，在嘴巴位置叠加极柔和的开口说话小韵律，让台词活灵活现！
    if (this.isTalking && hb < 0.45) {
      const syll = Math.sin(this.talkTime * 15.5) * 0.5 + Math.sin(this.talkTime * 9.5 + 1.2) * 0.5;
      const openH = clamp((syll + 0.42) * 3.1, 0, 3.8) * s;
      if (openH > 0.9 * s) {
        ctx.globalAlpha = (1 - hb * 2) * 0.88;
        const mx = 0;
        const my = h * 0.295; // 精确对准 head_front.png y=0.795 的小嘴中心！
        ctx.fillStyle = '#d96e76';
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 1.0 * s;
        ctx.beginPath();
        ctx.ellipse(mx, my + openH * 0.25, 3.2 * s, openH * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8a8ae';
        ctx.beginPath();
        ctx.ellipse(mx, my + openH * 0.48, 1.9 * s, openH * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // ==================== 4. 颈部与精致 2-Bone IK 四肢（匹配精绘暖桃肤色与纤细暖棕描边） ====================
  drawNeck(ctx, pose, pal) {
    const s = pose.scale;
    const b = pose.neckBase;
    const t = pose.neckTop;

    ctx.save();
    const grad = ctx.createLinearGradient(t.x, t.y, b.x, b.y);
    grad.addColorStop(0, pal.skinShadow);
    grad.addColorStop(0.45, pal.skinLight);
    grad.addColorStop(1, pal.skinMid);

    ctx.fillStyle = grad;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.35 * s;
    ctx.beginPath();
    ctx.moveTo(b.x - 6.8 * s, b.y + 4 * s);
    ctx.lineTo(t.x - 5.2 * s, t.y - 4 * s);
    ctx.lineTo(t.x + 5.2 * s, t.y - 4 * s);
    ctx.lineTo(b.x + 6.8 * s, b.y + 4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 下巴投射的温柔柔和三角阴影
    ctx.fillStyle = 'rgba(218, 152, 128, 0.45)';
    ctx.beginPath();
    ctx.moveTo(t.x - 5.2 * s, t.y - 2 * s);
    ctx.lineTo(t.x + 5.2 * s, t.y - 2 * s);
    ctx.lineTo(t.x, t.y + 8.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawSmoothCapsule(ctx, x1, y1, x2, y2, r1, r2, fill, stroke, lineW, bulge = 0.06) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 0.001;
    const angle = Math.atan2(dy, dx);
    const rMid = (r1 + r2) * 0.5 * (1 + bulge);

    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -r1);
    ctx.quadraticCurveTo(len * 0.5, -rMid, len, -r2);
    ctx.arc(len, 0, r2, -Math.PI * 0.5, Math.PI * 0.5, false);
    ctx.quadraticCurveTo(len * 0.5, rMid, 0, r1);
    ctx.arc(0, 0, r1, Math.PI * 0.5, -Math.PI * 0.5, false);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke && lineW > 0) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineW;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSeamlessTwoBoneLimb(ctx, ax, ay, jx, jy, ex, ey, rA, rJ, rE, fill, outline, lineW, bulge1 = 0.06, bulge2 = 0.14) {
    if (outline && lineW > 0) {
      this.drawSmoothCapsule(ctx, ax, ay, jx, jy, rA + lineW, rJ + lineW, outline, null, 0, bulge1);
      this.drawSmoothCapsule(ctx, jx, jy, ex, ey, rJ + lineW, rE + lineW, outline, null, 0, bulge2);
    }
    this.drawSmoothCapsule(ctx, ax, ay, jx, jy, rA, rJ, fill, null, 0, bulge1);
    this.drawSmoothCapsule(ctx, jx, jy, ex, ey, rJ, rE, fill, null, 0, bulge2);
  }

  drawLeg(ctx, leg, s, pal, isNear) {
    const { ik, footAngle } = leg;
    const f = this.facing;

    // 柔和暖桃色皮肤立体渐变（完美匹配精绘头脸的柔和赛璐璐明暗！）
    const skinGrad = ctx.createLinearGradient(ik.ax - 8 * s, ik.ay, ik.ex + 8 * s, ik.ey);
    if (isNear) {
      skinGrad.addColorStop(0, pal.skinLight);
      skinGrad.addColorStop(0.55, pal.skinMid);
      skinGrad.addColorStop(1, pal.skinShadow);
    } else {
      skinGrad.addColorStop(0, pal.skinMid);
      skinGrad.addColorStop(1, pal.skinShadow);
    }

    this.drawSeamlessTwoBoneLimb(
      ctx,
      ik.ax, ik.ay,
      ik.jx, ik.jy,
      ik.ex, ik.ey,
      10.2 * s, 6.8 * s, 4.5 * s,
      skinGrad, pal.outline, 1.35 * s,
      0.06, 0.22
    );

    // 柔和膝盖微红高光与阴影（日系原画立体感细节）
    ctx.fillStyle = 'rgba(242, 152, 138, 0.26)';
    ctx.beginPath();
    ctx.ellipse(ik.jx + 1.2 * f * s, ik.jy, 3.4 * s, 4.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 250, 244, 0.45)';
    ctx.beginPath();
    ctx.arc(ik.jx + 2.4 * f * s, ik.jy - 1.5 * s, 1.6 * s, 0, Math.PI * 2);
    ctx.fill();

    // 袜子：白色中筒袜（夏日裙/水手服）或赛博过膝黑袜
    const sockStartT = this.outfit === 'dress' ? 0.56 : this.outfit === 'sailor' ? 0.36 : (isNear ? 0.0 : 0.38);
    if (this.outfit === 'cyber' && isNear) {
      const thighStartX = lerp(ik.ax, ik.jx, 0.65);
      const thighStartY = lerp(ik.ay, ik.jy, 0.65);
      this.drawSeamlessTwoBoneLimb(
        ctx,
        thighStartX, thighStartY,
        ik.jx, ik.jy,
        ik.ex, ik.ey,
        8.2 * s, 7.1 * s, 4.8 * s,
        pal.sock, pal.outline, 1.3 * s,
        0.04, 0.18
      );
      ctx.strokeStyle = pal.neonA;
      ctx.lineWidth = 2.2 * s;
      const dx = ik.jx - thighStartX;
      const dy = ik.jy - thighStartY;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 8.0 * s;
      const ny = (dx / len) * 8.0 * s;
      ctx.beginPath();
      ctx.moveTo(thighStartX - nx, thighStartY - ny);
      ctx.lineTo(thighStartX + nx, thighStartY + ny);
      ctx.stroke();
    } else {
      const sx = lerp(ik.jx, ik.ex, sockStartT);
      const sy = lerp(ik.jy, ik.ey, sockStartT);
      const topR = lerp(7.2, 5.1, sockStartT) * s;
      const sockGrad = ctx.createLinearGradient(sx - 6 * s, sy, ik.ex + 6 * s, ik.ey);
      sockGrad.addColorStop(0, pal.sock);
      sockGrad.addColorStop(1, pal.sockShadow);
      this.drawSmoothCapsule(ctx, sx, sy, ik.ex, ik.ey, topR, 4.8 * s, sockGrad, pal.outline, 1.25 * s, 0.10);
    }

    // 精致日系乐福鞋 / 赛博厚底靴
    ctx.save();
    ctx.translate(ik.ex, ik.ey);
    ctx.rotate(footAngle);
    const shoeLen = 22.5 * s;
    const footH = 14 * s;

    ctx.fillStyle = pal.shoeSole;
    ctx.beginPath();
    ctx.moveTo(-7.5 * f * s, footH - 2.6 * s);
    ctx.lineTo((shoeLen - 4) * f * s, footH - 2.6 * s);
    ctx.quadraticCurveTo(shoeLen * f * s, footH, (shoeLen - 3) * f * s, footH);
    ctx.lineTo(-7.5 * f * s, footH);
    ctx.closePath();
    ctx.fill();

    const shoeGrad = ctx.createLinearGradient(0, 0, 0, footH);
    shoeGrad.addColorStop(0, pal.shoeLight);
    shoeGrad.addColorStop(1, pal.shoe);
    ctx.fillStyle = shoeGrad;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    ctx.moveTo(-7.2 * f * s, 0);
    ctx.lineTo(-7.5 * f * s, footH - 2 * s);
    ctx.lineTo((shoeLen - 2) * f * s, footH - 2 * s);
    ctx.quadraticCurveTo((shoeLen + 1.5) * f * s, footH - 8 * s, (shoeLen - 7) * f * s, footH - 10 * s);
    ctx.quadraticCurveTo(4 * f * s, 2 * s, 4 * f * s, -1 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 鞋面柔光高光点
    ctx.fillStyle = 'rgba(255, 245, 238, 0.35)';
    ctx.beginPath();
    ctx.ellipse(9 * f * s, footH - 7.5 * s, 3.8 * s, 1.5 * s, 0.2 * f, 0, Math.PI * 2);
    ctx.fill();

    if (this.outfit === 'dress') {
      ctx.strokeStyle = pal.shoe;
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.moveTo(-4 * f * s, 3 * s);
      ctx.lineTo(6 * f * s, 4 * s);
      ctx.stroke();
    } else if (this.outfit === 'cyber') {
      ctx.strokeStyle = isNear ? pal.neonA : pal.neonB;
      ctx.lineWidth = 2.1 * s;
      ctx.beginPath();
      ctx.moveTo(-5 * f * s, footH - 3 * s);
      ctx.lineTo((shoeLen - 5) * f * s, footH - 3 * s);
      ctx.stroke();
    }
    ctx.restore();
  }

  getArmSkinGrad(ctx, ik, pal, isNear) {
    const g = ctx.createLinearGradient(ik.ax, ik.ay, ik.ex, ik.ey);
    g.addColorStop(0, isNear ? pal.skinLight : pal.skinMid);
    g.addColorStop(1, pal.skinShadow);
    return g;
  }

  drawArm(ctx, ik, s, pal, isNear) {
    const skinCol = this.getArmSkinGrad(ctx, ik, pal, isNear);
    this.drawSeamlessTwoBoneLimb(
      ctx,
      ik.ax, ik.ay,
      ik.jx, ik.jy,
      ik.ex, ik.ey,
      5.2 * s, 4.3 * s, 3.3 * s,
      skinCol, pal.outline, 1.3 * s,
      0.04, 0.04
    );
    this.drawHand(ctx, ik, s, pal, isNear);
  }

  drawArmUpperOnly(ctx, ik, s, pal, isNear) {
    const skinCol = this.getArmSkinGrad(ctx, ik, pal, isNear);
    this.drawSmoothCapsule(ctx, ik.ax, ik.ay, ik.jx, ik.jy, 5.2 * s, 4.3 * s, skinCol, pal.outline, 1.3 * s, 0.04);
  }

  drawArmForeOnly(ctx, ik, s, pal, isNear) {
    const skinCol = this.getArmSkinGrad(ctx, ik, pal, isNear);
    this.drawSmoothCapsule(ctx, ik.jx, ik.jy, ik.ex, ik.ey, 4.3 * s, 3.3 * s, skinCol, pal.outline, 1.3 * s, 0.04);
    this.drawHand(ctx, ik, s, pal, isNear);
  }

  drawHand(ctx, ik, s, pal, isNear) {
    const skinCol = isNear ? pal.skinLight : pal.skinMid;
    ctx.save();
    ctx.translate(ik.ex, ik.ey);
    ctx.rotate(ik.angle2);
    ctx.fillStyle = skinCol;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.15 * s;
    const isWavingHand = !isNear && this.weights.wave > 0.35;
    if (isWavingHand) {
      ctx.beginPath();
      ctx.ellipse(4.5 * s, 0, 5.6 * s, 4.6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const a of [-0.52, -0.18, 0.16, 0.48]) {
        ctx.beginPath();
        ctx.moveTo(6.5 * s, Math.sin(a) * 3.6 * s);
        ctx.lineTo(12.6 * s, Math.sin(a) * 7.0 * s);
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 3.0 * s;
        ctx.stroke();
        ctx.strokeStyle = skinCol;
        ctx.lineWidth = 1.7 * s;
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.ellipse(3.6 * s, 0, 4.8 * s, 3.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== 5. 精致冰麦茶玻璃杯 ====================
  drawIcedTeaCup(ctx, x, y, s, alpha, time) {
    ctx.save();
    ctx.globalAlpha = smoothstep(0.15, 0.6, alpha);
    ctx.translate(x, y);

    ctx.fillStyle = 'rgba(238, 250, 255, 0.54)';
    ctx.strokeStyle = 'rgba(88, 106, 128, 0.85)';
    ctx.lineWidth = 1.35 * s;
    ctx.beginPath();
    ctx.moveTo(-8.4 * s, -13.5 * s);
    ctx.lineTo(-6.3 * s, 11.2 * s);
    ctx.quadraticCurveTo(0, 13.8 * s, 6.3 * s, 11.2 * s);
    ctx.lineTo(8.4 * s, -13.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const teaGrad = ctx.createLinearGradient(0, -6 * s, 0, 11 * s);
    teaGrad.addColorStop(0, '#f0a242');
    teaGrad.addColorStop(1, '#9e4b16');
    ctx.fillStyle = teaGrad;
    ctx.beginPath();
    ctx.moveTo(-7.3 * s, -5 * s);
    ctx.lineTo(-5.8 * s, 10 * s);
    ctx.quadraticCurveTo(0, 12.4 * s, 5.8 * s, 10 * s);
    ctx.lineTo(7.3 * s, -5 * s);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 252, 240, 0.80)';
    ctx.fillRect(-4.2 * s, -4.5 * s, 4.2 * s, 4.0 * s);
    ctx.fillRect(0.6 * s, -2.5 * s, 3.8 * s, 3.8 * s);

    ctx.strokeStyle = '#ff7285';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(1.5 * s, 6 * s);
    ctx.lineTo(3.8 * s, -18.5 * s);
    ctx.lineTo(-3.4 * s * this.facing, -21.5 * s);
    ctx.stroke();

    const tw = 0.5 + 0.5 * Math.sin(time * 5);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * tw})`;
    ctx.beginPath();
    ctx.arc(-3.6 * s, -8.5 * s, 1.6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
