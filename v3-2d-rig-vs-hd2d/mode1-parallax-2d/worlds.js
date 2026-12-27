// V2 剧场版：3 个 7 层电影级视差动态世界 + 实时风场 + 水彩纸纹 + 景深前景 + 坐具 + 0.9s 菱形光幕次元风卷转场
import { clamp, lerp, smoothstep, seededRandom } from './physics.js';

export const WORLD_CONFIGS = {
  shinkai: {
    id: 'shinkai',
    name: '☀️ 夏日海边电车小镇',
    shortName: '海边电车',
    accent: '#63d6ff',
    dotColor: '#63d6ff',
    baseWind: -40,
    windGust: 28,
    light: {
      tint: 'rgba(255, 245, 224, 0.08)',
      rimColor: 'rgba(255, 248, 212, 0.85)',
      rimColorLeft: 'rgba(130, 215, 255, 0.48)',
      shadowColor: 'rgba(30, 66, 124, 0.24)',
      ambientDarken: 0,
      dualNeon: false,
      wetReflection: false,
    },
    quotes: [
      '今天的太平洋风好温柔，海面亮晶晶的，一起多走一会儿吧～',
      '看！红白海滨电车经过了，要不要拍张照纪念一下呀？',
      '和你并肩走在海边石板路上，夏天好像永远不会结束呢。',
      '喝口冰麦茶歇一歇？海风吹过来的时候，烦恼都被吹走啦！',
    ],
  },
  ghibli: {
    id: 'ghibli',
    name: '🌿 风之山谷花海草坡',
    shortName: '风之山谷',
    accent: '#9cf07a',
    dotColor: '#9cf07a',
    baseWind: -102,
    windGust: 64,
    light: {
      tint: 'rgba(255, 250, 210, 0.10)',
      rimColor: 'rgba(255, 252, 216, 0.88)',
      rimColorLeft: 'rgba(182, 245, 165, 0.42)',
      shadowColor: 'rgba(42, 86, 48, 0.26)',
      ambientDarken: 0,
      dualNeon: false,
      wetReflection: false,
    },
    quotes: [
      '风吹起一整片草浪了！你听，远处的风车也在慢慢转动呢。',
      '云海后面那座浮空岛……感觉像藏着古老秘密的天空之城！',
      '有好多蒲公英飘过来了，快来许个愿吧～',
      '在花海草坡上跑起来，连裙摆和头发都变得轻飘飘的！',
    ],
  },
  spiderverse: {
    id: 'spiderverse',
    name: '🌌 霓虹跨次元裂缝城',
    shortName: '霓虹裂缝',
    accent: '#ff42b0',
    dotColor: '#00f2ff',
    baseWind: -64,
    windGust: 38,
    light: {
      tint: 'rgba(44, 16, 98, 0.24)',
      rimColor: '#00f2ff',
      rimColorLeft: '#ff2a9d',
      shadowColor: 'rgba(6, 4, 24, 0.56)',
      ambientDarken: 0.24,
      dualNeon: true,
      wetReflection: true,
    },
    quotes: [
      '哇——头顶的次元裂缝在发光！我们的世界线交汇到异次元了！',
      '霓虹雨夜倒映在地面上好炫酷，小心别踩进发光的水洼哦～',
      '感觉自己像闯进了动画电影里，连发丝都镀上了青红霓虹光！',
      '别走散啦，拉紧我的手，穿过这条霓虹街区去看看那边！',
    ],
  },
};

function wrapPos(x, span) {
  let r = x % span;
  if (r < 0) r += span;
  return r;
}

export class WorldEngine {
  constructor() {
    this.initAssets();
    this.halftonePattern = null;
    this.paperPattern = null;
  }

  initAssets() {
    const rand = seededRandom(20260715);

    // 1. 新海诚世界：多层次立体积雨云
    this.shinkaiClouds = [];
    for (let i = 0; i < 8; i++) {
      const puffs = [];
      const puffCount = 6 + Math.floor(rand() * 4);
      for (let p = 0; p < puffCount; p++) {
        const t = p / (puffCount - 1) - 0.5;
        puffs.push({
          ox: t * (155 + rand() * 82),
          oy: -Math.cos(t * Math.PI) * (32 + rand() * 32) - rand() * 14,
          r: 24 + (1 - Math.abs(t)) * (32 + rand() * 22),
        });
      }
      this.shinkaiClouds.push({
        x: i * 285 + rand() * 80,
        yRatio: 0.13 + (i % 3) * 0.062 + rand() * 0.035,
        scale: 0.62 + rand() * 0.58,
        speed: 4 + rand() * 7,
        layer: i < 4 ? 0 : 1,
        puffs,
      });
    }

    // 远景日式海边山城民居剪影
    this.hillHouses = [];
    for (let i = 0; i < 18; i++) {
      this.hillHouses.push({
        ox: -180 + i * 20 + (rand() - 0.5) * 6,
        oy: -10 - Math.sin((i / 17) * Math.PI) * 28 - rand() * 6,
        w: 11 + rand() * 10,
        h: 8 + rand() * 9,
        roofH: 4 + rand() * 4,
        lit: rand() < 0.35,
      });
    }

    this.shinkaiSparkles = [];
    for (let i = 0; i < 115; i++) {
      this.shinkaiSparkles.push({
        x: rand() * 1800,
        yFrac: rand(),
        w: 8 + rand() * 36,
        phase: rand() * Math.PI * 2,
        freq: 1.8 + rand() * 3.6,
      });
    }

    this.shinkaiPetals = [];
    for (let i = 0; i < 38; i++) {
      this.shinkaiPetals.push({
        x: rand() * 1600,
        y: rand() * 800,
        size: 3 + rand() * 5.8,
        speedX: -35 - rand() * 55,
        speedY: 16 + rand() * 26,
        phase: rand() * Math.PI * 2,
        spin: (rand() - 0.5) * 3.5,
        isBokeh: i < 12,
      });
    }

    // 2. 宫崎骏世界：260+ 株随风波浪草海与野花 + 前景景深虚化大草叶
    this.ghibliGrass = [];
    for (let i = 0; i < 265; i++) {
      this.ghibliGrass.push({
        x: rand() * 2000,
        depth: rand(),
        h: 14 + rand() * 27,
        lean: (rand() - 0.5) * 0.25,
        phase: rand() * Math.PI * 2,
        hasFlower: rand() < 0.36,
        flowerColor: ['#fff8c4', '#ffe159', '#ffffff', '#ffd6e8', '#c6ecff'][Math.floor(rand() * 5)],
        flowerSize: 2.5 + rand() * 3.4,
      });
    }

    // 前景大景深虚化野花草叶
    this.ghibliFgBlades = [];
    for (let i = 0; i < 26; i++) {
      this.ghibliFgBlades.push({
        x: rand() * 1800,
        h: 58 + rand() * 72,
        w: 6 + rand() * 6,
        phase: rand() * Math.PI * 2,
        hasFlower: rand() < 0.45,
        flowerColor: rand() < 0.55 ? '#fff8cc' : '#ffffff',
      });
    }

    this.ghibliDandelions = [];
    for (let i = 0; i < 52; i++) {
      this.ghibliDandelions.push({
        x: rand() * 1600,
        y: rand() * 760,
        r: 2.2 + rand() * 4.2,
        speedX: -48 - rand() * 68,
        speedY: -8 + rand() * 22,
        phase: rand() * Math.PI * 2,
      });
    }

    this.ghibliButterflies = [];
    for (let i = 0; i < 7; i++) {
      this.ghibliButterflies.push({
        baseX: 160 + rand() * 1240,
        baseY: 0.42 + rand() * 0.30,
        color: i % 2 === 0 ? '#fff6a6' : '#ffffff',
        accent: i % 2 === 0 ? '#f7b733' : '#9ee5ff',
        phase: rand() * Math.PI * 2,
        speed: 1.2 + rand() * 1.1,
        size: 6 + rand() * 3.5,
      });
    }

    // 3. 纵横宇宙赛博世界
    this.cyberBuildingsFar = [];
    let bx = 0;
    while (bx < 2200) {
      const w = 52 + rand() * 88;
      const h = 145 + rand() * 265;
      this.cyberBuildingsFar.push({
        x: bx,
        w,
        h,
        antenna: rand() < 0.48 ? 24 + rand() * 50 : 0,
        hue: rand() < 0.5 ? '#00f2ff' : '#ff2a9d',
      });
      bx += w + 8 + rand() * 20;
    }

    const neonWords = ['ネオン', '次元', '2099', '夏', 'SYNC', '未来', '01', 'VIBE', '月'];
    this.cyberBuildingsMid = [];
    bx = 0;
    while (bx < 2400) {
      const w = 78 + rand() * 112;
      const h = 135 + rand() * 235;
      const neonColor = ['#00f2ff', '#ff2a9d', '#a855ff', '#ffe14d'][Math.floor(rand() * 4)];
      const sign = rand() < 0.74
        ? {
            text: neonWords[Math.floor(rand() * neonWords.length)],
            ox: 10 + rand() * Math.max(10, w - 42),
            oy: 24 + rand() * Math.max(20, h * 0.45),
            vertical: rand() < 0.55,
            color: neonColor,
          }
        : null;
      this.cyberBuildingsMid.push({
        x: bx,
        w,
        h,
        neonColor,
        winCols: Math.max(2, Math.floor(w / 18)),
        winRows: Math.max(4, Math.floor(h / 20)),
        seed: Math.floor(rand() * 10000),
        sign,
      });
      bx += w + 14 + rand() * 26;
    }

    this.cyberRain = [];
    for (let i = 0; i < 165; i++) {
      this.cyberRain.push({
        x: rand() * 1600,
        y: rand() * 800,
        len: 16 + rand() * 28,
        speed: 640 + rand() * 340,
        alpha: 0.16 + rand() * 0.34,
        tint: rand() < 0.5 ? 'rgba(130, 240, 255,' : 'rgba(255, 130, 225,',
      });
    }

    this.cyberShards = [];
    for (let i = 0; i < 24; i++) {
      this.cyberShards.push({
        x: rand() * 1700,
        yRatio: 0.12 + rand() * 0.60,
        size: 7 + rand() * 15,
        rot: rand() * Math.PI * 2,
        rotSpeed: (rand() - 0.5) * 1.4,
        phase: rand() * Math.PI * 2,
        sides: rand() < 0.6 ? 3 : 4,
        color: rand() < 0.5 ? '#00f2ff' : '#ff2a9d',
      });
    }
  }

  ensureHalftonePattern(ctx) {
    if (this.halftonePattern) return this.halftonePattern;
    const off = document.createElement('canvas');
    off.width = 14;
    off.height = 14;
    const octx = off.getContext('2d');
    octx.fillStyle = 'rgba(255, 65, 185, 0.17)';
    octx.beginPath();
    octx.arc(3.5, 3.5, 1.65, 0, Math.PI * 2);
    octx.fill();
    octx.fillStyle = 'rgba(0, 242, 255, 0.15)';
    octx.beginPath();
    octx.arc(10.5, 10.5, 1.5, 0, Math.PI * 2);
    octx.fill();
    this.halftonePattern = ctx.createPattern(off, 'repeat');
    return this.halftonePattern;
  }

  ensurePaperPattern(ctx) {
    if (this.paperPattern) return this.paperPattern;
    const off = document.createElement('canvas');
    off.width = 96;
    off.height = 96;
    const octx = off.getContext('2d');
    const rand = seededRandom(9981);
    for (let i = 0; i < 420; i++) {
      const x = rand() * 96;
      const y = rand() * 96;
      const bright = rand() > 0.5;
      octx.fillStyle = bright ? 'rgba(255, 252, 240, 0.032)' : 'rgba(120, 140, 175, 0.025)';
      octx.fillRect(x, y, 2, 1.5);
    }
    this.paperPattern = ctx.createPattern(off, 'repeat');
    return this.paperPattern;
  }

  getWind(worldId, time, transitionBoost = 0) {
    const cfg = WORLD_CONFIGS[worldId] || WORLD_CONFIGS.shinkai;
    const wave =
      Math.sin(time * 1.15) * 0.55 +
      Math.sin(time * 2.7 + 1.3) * 0.30 +
      Math.sin(time * 0.45) * 0.15;
    const gust = Math.max(0, Math.sin(time * 0.62 - 0.8)) ** 2 * cfg.windGust * 1.15;
    const windX = cfg.baseWind - gust + wave * cfg.windGust * 0.45 - transitionBoost * 240;
    const windY = Math.sin(time * 1.9) * 12;
    return { windX, windY };
  }

  renderBackground(ctx, W, H, groundY, worldId, cameraX, time) {
    if (worldId === 'shinkai') {
      this.renderShinkaiBg(ctx, W, H, groundY, cameraX, time);
    } else if (worldId === 'ghibli') {
      this.renderGhibliBg(ctx, W, H, groundY, cameraX, time);
    } else {
      this.renderSpiderverseBg(ctx, W, H, groundY, cameraX, time);
    }
  }

  renderForeground(ctx, W, H, groundY, worldId, cameraX, time) {
    if (worldId === 'shinkai') {
      this.renderShinkaiFg(ctx, W, H, groundY, cameraX, time);
    } else if (worldId === 'ghibli') {
      this.renderGhibliFg(ctx, W, H, groundY, cameraX, time);
    } else {
      this.renderSpiderverseFg(ctx, W, H, groundY, cameraX, time);
    }
  }

  renderSeatProp(ctx, x, groundY, worldId, sitBlend, time) {
    if (sitBlend <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = smoothstep(0.02, 0.45, sitBlend);

    const seatHeight = 46;
    const seatY = groundY - seatHeight;

    if (worldId === 'shinkai') {
      ctx.fillStyle = 'rgba(28, 62, 108, 0.24)';
      ctx.beginPath();
      ctx.ellipse(x - 4, groundY + 2, 60, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#334c66';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 42, seatY + 4);
      ctx.lineTo(x - 46, groundY);
      ctx.moveTo(x + 34, seatY + 4);
      ctx.lineTo(x + 38, groundY);
      ctx.moveTo(x - 42, seatY + 4);
      ctx.lineTo(x - 48, seatY - 38);
      ctx.moveTo(x + 34, seatY + 4);
      ctx.lineTo(x + 28, seatY - 38);
      ctx.stroke();

      const woodGrad = ctx.createLinearGradient(x - 50, seatY - 36, x + 40, seatY - 12);
      woodGrad.addColorStop(0, '#e8bc8c');
      woodGrad.addColorStop(1, '#c28a56');
      ctx.fillStyle = woodGrad;
      ctx.strokeStyle = '#6f482b';
      ctx.lineWidth = 1.4;
      this.roundRect(ctx, x - 54, seatY - 36, 90, 11, 3);
      ctx.fill();
      ctx.stroke();
      this.roundRect(ctx, x - 52, seatY - 21, 88, 10, 3);
      ctx.fill();
      ctx.stroke();

      const seatGrad = ctx.createLinearGradient(x, seatY - 4, x, seatY + 12);
      seatGrad.addColorStop(0, '#f4d0a3');
      seatGrad.addColorStop(1, '#bd834d');
      ctx.fillStyle = seatGrad;
      this.roundRect(ctx, x - 54, seatY - 3, 98, 11, 4);
      ctx.fill();
      ctx.stroke();
    } else if (worldId === 'ghibli') {
      ctx.fillStyle = 'rgba(38, 76, 40, 0.28)';
      ctx.beginPath();
      ctx.ellipse(x - 4, groundY + 2, 56, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      const barkGrad = ctx.createLinearGradient(x - 42, seatY, x + 36, seatY);
      barkGrad.addColorStop(0, '#785035');
      barkGrad.addColorStop(0.5, '#a1714c');
      barkGrad.addColorStop(1, '#613d26');
      ctx.fillStyle = barkGrad;
      ctx.strokeStyle = '#4a2e1b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - 36, seatY);
      ctx.quadraticCurveTo(x - 34, groundY - 18, x - 44, groundY);
      ctx.lineTo(x + 38, groundY);
      ctx.quadraticCurveTo(x + 28, groundY - 18, x + 30, seatY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ebd0a2';
      ctx.beginPath();
      ctx.ellipse(x - 3, seatY, 35, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff5e6';
      ctx.beginPath();
      ctx.ellipse(x - 3, seatY - 1, 29, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(222, 92, 82, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 24, seatY - 1);
      ctx.lineTo(x + 18, seatY - 1);
      ctx.moveTo(x - 12, seatY - 6);
      ctx.lineTo(x - 12, seatY + 4);
      ctx.moveTo(x + 6, seatY - 6);
      ctx.lineTo(x + 6, seatY + 4);
      ctx.stroke();

      for (const fx of [x - 48, x + 42]) {
        ctx.strokeStyle = '#4e8a3e';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(fx, groundY);
        ctx.quadraticCurveTo(fx - 3, groundY - 10, fx + Math.sin(time * 2 + fx) * 2, groundY - 18);
        ctx.stroke();
        ctx.fillStyle = '#ffec7a';
        ctx.beginPath();
        ctx.arc(fx + Math.sin(time * 2 + fx) * 2, groundY - 19, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const pulse = 0.75 + 0.25 * Math.sin(time * 4.5);
      const glow = ctx.createRadialGradient(x - 4, groundY, 4, x - 4, groundY, 64);
      glow.addColorStop(0, `rgba(0, 242, 255, ${0.44 * pulse})`);
      glow.addColorStop(0.6, `rgba(255, 42, 157, ${0.20 * pulse})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(x - 4, groundY + 2, 64, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      const bodyGrad = ctx.createLinearGradient(x - 44, seatY, x + 38, groundY);
      bodyGrad.addColorStop(0, '#1f193b');
      bodyGrad.addColorStop(1, '#0e0a22');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#00f2ff';
      ctx.lineWidth = 1.8;
      this.roundRect(ctx, x - 44, seatY - 2, 82, seatHeight + 2, 6);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#ff2a9d';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x - 36, seatY + 12);
      ctx.lineTo(x + 30, seatY + 12);
      ctx.stroke();

      ctx.fillStyle = `rgba(0, 242, 255, ${0.65 * pulse})`;
      ctx.fillRect(x - 34, seatY + 22, 18, 4);
      ctx.fillStyle = `rgba(255, 42, 157, ${0.65 * pulse})`;
      ctx.fillRect(x + 8, seatY + 22, 22, 4);
    }

    ctx.restore();
  }

  // ==================== 世界 1：夏日海边电车小镇（新海诚剧场版） ====================
  renderShinkaiBg(ctx, W, H, groundY, cameraX, time) {
    const horizonY = H * 0.545;

    // Layer 0: 新海诚清透剧场版蓝天
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, '#114eb8');
    sky.addColorStop(0.32, '#2d86ec');
    sky.addColorStop(0.68, '#7cc9fc');
    sky.addColorStop(0.92, '#d5f3ff');
    sky.addColorStop(1, '#fff8ea');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, horizonY + 4);

    // 柔和太阳辉光 + 电影六边形光学炫光（Hexagonal Lens Flare）
    const sunX = W * 0.78 - ((cameraX * 0.015) % 120);
    const sunY = H * 0.175;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, H * 0.44);
    sunGlow.addColorStop(0, 'rgba(255, 255, 248, 0.98)');
    sunGlow.addColorStop(0.11, 'rgba(255, 246, 210, 0.72)');
    sunGlow.addColorStop(0.35, 'rgba(170, 226, 255, 0.24)');
    sunGlow.addColorStop(1, 'rgba(170, 226, 255, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, W, H * 0.72);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const flareDx = W * 0.32 - sunX;
    const flareDy = H * 0.54 - sunY;
    const hexFlares = [
      { t: 0.28, r: 22, c: 'rgba(255, 232, 180, 0.20)' },
      { t: 0.48, r: 38, c: 'rgba(140, 226, 255, 0.16)' },
      { t: 0.72, r: 19, c: 'rgba(255, 200, 175, 0.19)' },
      { t: 0.96, r: 54, c: 'rgba(195, 182, 255, 0.12)' },
    ];
    for (const f of hexFlares) {
      const fx = sunX + flareDx * f.t;
      const fy = sunY + flareDy * f.t;
      this.drawHexFlare(ctx, fx, fy, f.r, f.c);
    }
    ctx.restore();

    // Layer 1: 剧场版四层立体积雨云（含暖金受光顶缘 + 柔蓝紫云底影）
    const cloudSpan = 2200;
    for (const c of this.shinkaiClouds) {
      const para = c.layer === 0 ? 0.04 : 0.085;
      const cx = wrapPos(c.x - cameraX * para - time * c.speed, cloudSpan) - 260;
      const cy = H * c.yRatio;
      this.drawTheaterCloud(
        ctx, cx, cy, c.scale, c.puffs,
        c.layer === 0 ? '#e6f3ff' : '#ffffff',
        c.layer === 0 ? '#a9c7ea' : '#bdd6f7',
        c.layer === 0 ? '#87acd9' : '#96b5df',
        'rgba(255, 248, 222, 0.85)'
      );
    }

    // Layer 2: 远方海岛 + 日式海边山城民居剪影 + 红白闪烁灯塔
    const islandSpan = 1900;
    const islandX = wrapPos(1080 - cameraX * 0.14, islandSpan) - 320;
    ctx.save();
    const islGrad = ctx.createLinearGradient(0, horizonY - 78, 0, horizonY);
    islGrad.addColorStop(0, '#5d8dc4');
    islGrad.addColorStop(0.65, '#82b2df');
    islGrad.addColorStop(1, '#acd3f0');
    ctx.fillStyle = islGrad;
    ctx.beginPath();
    ctx.moveTo(islandX - 255, horizonY + 2);
    ctx.bezierCurveTo(islandX - 160, horizonY - 40, islandX - 75, horizonY - 68, islandX + 10, horizonY - 56);
    ctx.bezierCurveTo(islandX + 95, horizonY - 44, islandX + 175, horizonY - 18, islandX + 260, horizonY + 2);
    ctx.closePath();
    ctx.fill();

    // 山坡日式民居剪影群
    for (const h of this.hillHouses) {
      const hx = islandX + h.ox;
      const hy = horizonY + h.oy;
      ctx.fillStyle = '#537bb0';
      ctx.fillRect(hx, hy - h.h, h.w, h.h);
      ctx.fillStyle = '#416596';
      ctx.beginPath();
      ctx.moveTo(hx - 2, hy - h.h);
      ctx.lineTo(hx + h.w * 0.5, hy - h.h - h.roofH);
      ctx.lineTo(hx + h.w + 2, hy - h.h);
      ctx.closePath();
      ctx.fill();
      if (h.lit) {
        ctx.fillStyle = 'rgba(255, 246, 200, 0.72)';
        ctx.fillRect(hx + h.w * 0.35, hy - h.h * 0.65, 2.5, 2.5);
      }
    }

    // 海岬红白灯塔
    const lhX = islandX + 82;
    const lhBaseY = horizonY - 26;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(lhX - 6.5, lhBaseY + 6);
    ctx.lineTo(lhX - 3.6, lhBaseY - 36);
    ctx.lineTo(lhX + 3.6, lhBaseY - 36);
    ctx.lineTo(lhX + 6.5, lhBaseY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e55451';
    ctx.fillRect(lhX - 4.8, lhBaseY - 24, 9.6, 8);
    ctx.fillRect(lhX - 5.6, lhBaseY - 10, 11.2, 7);
    ctx.fillStyle = '#334e6e';
    ctx.fillRect(lhX - 4.5, lhBaseY - 41, 9, 5);
    const beaconPulse = 0.48 + 0.52 * Math.sin(time * 2.4);
    const beaconGlow = ctx.createRadialGradient(lhX, lhBaseY - 39, 1, lhX, lhBaseY - 39, 28);
    beaconGlow.addColorStop(0, `rgba(255, 250, 202, ${0.88 * beaconPulse})`);
    beaconGlow.addColorStop(1, 'rgba(255, 250, 202, 0)');
    ctx.fillStyle = beaconGlow;
    ctx.beginPath();
    ctx.arc(lhX, lhBaseY - 39, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 碧蓝闪光大海
    const seaBottom = groundY;
    const seaGrad = ctx.createLinearGradient(0, horizonY, 0, H * 0.72);
    seaGrad.addColorStop(0, '#1e6ec9');
    seaGrad.addColorStop(0.28, '#1b92de');
    seaGrad.addColorStop(0.7, '#34bce8');
    seaGrad.addColorStop(1, '#7ce2ef');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, horizonY, W, seaBottom - horizonY);

    ctx.save();
    const sunReflG = ctx.createRadialGradient(sunX, horizonY + 18, 12, sunX, horizonY + 50, 250);
    sunReflG.addColorStop(0, 'rgba(255, 254, 232, 0.52)');
    sunReflG.addColorStop(0.55, 'rgba(255, 252, 224, 0.18)');
    sunReflG.addColorStop(1, 'rgba(255, 252, 224, 0)');
    ctx.fillStyle = sunReflG;
    ctx.fillRect(0, horizonY, W, H * 0.70 - horizonY);

    const seaVisualH = H * 0.67 - horizonY;
    for (const sp of this.shinkaiSparkles) {
      const sx = wrapPos(sp.x - cameraX * (0.16 + sp.yFrac * 0.14), 1800) - 80;
      const sy = horizonY + 4 + sp.yFrac * (seaVisualH - 10);
      const twinkle = 0.35 + 0.65 * Math.max(0, Math.sin(time * sp.freq + sp.phase));
      const nearSun = Math.exp(-Math.pow((sx - sunX) / 230, 2));
      const alpha = (0.24 + nearSun * 0.74) * twinkle;
      ctx.fillStyle = `rgba(255, 255, 246, ${alpha.toFixed(3)})`;
      const bw = sp.w * (0.45 + sp.yFrac * 0.88);
      const bh = 1.4 + sp.yFrac * 1.6;
      ctx.fillRect(sx - bw * 0.5, sy, bw, bh);
    }
    ctx.restore();

    // Layer 3: 海堤、铁道与剧场版精绘江之电复古红白电车
    const railY = H * 0.668;
    ctx.fillStyle = '#e0eaf5';
    ctx.fillRect(0, railY + 6, W, groundY - railY);
    ctx.fillStyle = '#b4c6dc';
    ctx.fillRect(0, railY + 16, W, groundY - railY);
    ctx.fillStyle = '#8fa6c2';
    ctx.fillRect(0, railY + 34, W, groundY - railY);

    // 铁轨双轨高光
    ctx.fillStyle = '#4e5d70';
    ctx.fillRect(0, railY + 2, W, 5);
    ctx.fillStyle = '#f2f7ff';
    ctx.fillRect(0, railY + 2, W, 1.5);

    const trainCycle = 3200;
    const trainX = W + 240 - ((time * 205 + cameraX * 0.36) % trainCycle);
    this.drawSeasideTrain(ctx, trainX, railY + 2, time);

    // 沿岸绿灌木丛
    const bushBaseY = groundY - 26;
    const bushGrad = ctx.createLinearGradient(0, bushBaseY - 36, 0, groundY);
    bushGrad.addColorStop(0, '#55b062');
    bushGrad.addColorStop(1, '#2f7245');
    ctx.fillStyle = bushGrad;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let x = -40; x <= W + 60; x += 28) {
      const worldX = x + cameraX * 0.66;
      const bump = Math.sin(worldX * 0.025) * 10 + Math.cos(worldX * 0.068) * 6;
      ctx.lineTo(x, bushBaseY - 12 - Math.abs(bump));
    }
    ctx.lineTo(W + 60, groundY);
    ctx.closePath();
    ctx.fill();

    // Layer 4: 电线杆、微微晃动电线与绣球花
    const poleSpacing = 460;
    const poleShift = wrapPos(cameraX * 0.68, poleSpacing);
    const poleTopY = H * 0.24;
    const sway = Math.sin(time * 1.6) * 5;

    ctx.strokeStyle = 'rgba(38, 56, 82, 0.52)';
    ctx.lineWidth = 1.35;
    for (let px = -poleShift - poleSpacing; px < W + poleSpacing; px += poleSpacing) {
      const nextPx = px + poleSpacing;
      for (const dy of [12, 28, 44]) {
        ctx.beginPath();
        ctx.moveTo(px, poleTopY + dy);
        ctx.quadraticCurveTo((px + nextPx) * 0.5, poleTopY + dy + 42 + sway * 0.7, nextPx, poleTopY + dy);
        ctx.stroke();
      }
    }
    for (let px = -poleShift; px < W + poleSpacing; px += poleSpacing) {
      ctx.fillStyle = '#536273';
      ctx.fillRect(px - 4.5, poleTopY, 9, groundY - poleTopY - 16);
      ctx.fillStyle = '#7c8fa6';
      ctx.fillRect(px - 4.5, poleTopY, 3, groundY - poleTopY - 16);
      ctx.fillStyle = '#435163';
      ctx.fillRect(px - 22, poleTopY + 10, 44, 4);
      ctx.fillRect(px - 18, poleTopY + 26, 36, 3.5);
      this.drawHydrangea(ctx, px + 56, bushBaseY - 4, '#7cc6ff', '#b2e4ff');
      this.drawHydrangea(ctx, px + 88, bushBaseY + 2, '#b69eff', '#ded2ff');
    }

    // Layer 5: 海岸木栏杆 + 石板步道
    const railPostSpacing = 120;
    const railShift = wrapPos(cameraX * 1.0, railPostSpacing);
    const fenceY = groundY - 40;
    ctx.fillStyle = '#c89b6d';
    ctx.fillRect(0, fenceY, W, 6);
    ctx.fillStyle = '#f0d7b9';
    ctx.fillRect(0, fenceY, W, 2);
    ctx.fillStyle = '#b4875a';
    ctx.fillRect(0, fenceY + 18, W, 5);
    for (let rx = -railShift; rx < W + railPostSpacing; rx += railPostSpacing) {
      ctx.fillStyle = '#b8895b';
      ctx.fillRect(rx - 4, fenceY - 4, 8, 44);
      ctx.fillStyle = '#e7c8a2';
      ctx.fillRect(rx - 4, fenceY - 4, 2.5, 44);
    }

    const roadGrad = ctx.createLinearGradient(0, groundY - 16, 0, H);
    roadGrad.addColorStop(0, '#f6efe2');
    roadGrad.addColorStop(0.24, '#e7dece');
    roadGrad.addColorStop(0.75, '#d0c4b2');
    roadGrad.addColorStop(1, '#b8ab99');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, groundY - 16, W, H - groundY + 16);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, groundY - 16, W, 3);
    ctx.fillStyle = 'rgba(130, 120, 108, 0.34)';
    ctx.fillRect(0, groundY - 13, W, 2);

    const tileW = 84;
    const tileShift = wrapPos(cameraX * 1.0, tileW);
    ctx.strokeStyle = 'rgba(148, 136, 120, 0.32)';
    ctx.lineWidth = 1.5;
    for (let tx = -tileShift; tx < W + tileW; tx += tileW) {
      ctx.beginPath();
      ctx.moveTo(tx, groundY - 12);
      ctx.lineTo(tx - 26, H);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, groundY + 26);
    ctx.lineTo(W, groundY + 26);
    ctx.stroke();

    const tuftSpacing = 96;
    const tuftShift = wrapPos(cameraX * 1.0, tuftSpacing);
    for (let gx = -tuftShift; gx < W + tuftSpacing; gx += tuftSpacing) {
      const swayG = Math.sin(time * 2.6 + gx * 0.04) * 4;
      ctx.strokeStyle = '#539e4c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx, groundY - 14);
      ctx.quadraticCurveTo(gx - 3, groundY - 24, gx - 5 + swayG, groundY - 30);
      ctx.moveTo(gx + 4, groundY - 14);
      ctx.quadraticCurveTo(gx + 6, groundY - 22, gx + 8 + swayG, groundY - 27);
      ctx.stroke();
      ctx.fillStyle = '#fffef2';
      ctx.beginPath();
      ctx.arc(gx - 5 + swayG, groundY - 31, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  renderShinkaiFg(ctx, W, H, groundY, cameraX, time) {
    // 柔和斜射体积丁达尔光柱
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rays = [
      { x: W * 0.72, w: 135, a: 0.105 },
      { x: W * 0.89, w: 105, a: 0.085 },
      { x: W * 0.46, w: 85, a: 0.060 },
    ];
    for (const r of rays) {
      const shift = Math.sin(time * 0.4 + r.x) * 18;
      const g = ctx.createLinearGradient(r.x + shift, 0, r.x - 250 + shift, H);
      g.addColorStop(0, `rgba(255, 250, 222, ${r.a})`);
      g.addColorStop(0.65, `rgba(205, 238, 255, ${r.a * 0.45})`);
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(r.x + shift, 0);
      ctx.lineTo(r.x + r.w + shift, 0);
      ctx.lineTo(r.x + r.w - 320 + shift, H);
      ctx.lineTo(r.x - 320 + shift, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 随风飘过的白瓣与大光斑虚化
    for (const p of this.shinkaiPetals) {
      const px = wrapPos(p.x + time * p.speedX - cameraX * (p.isBokeh ? 1.38 : 1.18), W + 160) - 80;
      const py = wrapPos(p.y + time * p.speedY + Math.sin(time * 1.8 + p.phase) * 18, H + 80) - 40;
      ctx.save();
      ctx.translate(px, py);
      if (p.isBokeh) {
        const bg = ctx.createRadialGradient(0, 0, 1, 0, 0, p.size * 3.4);
        bg.addColorStop(0, 'rgba(255, 252, 232, 0.36)');
        bg.addColorStop(1, 'rgba(255, 252, 232, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 3.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(time * p.spin + p.phase);
        ctx.fillStyle = 'rgba(255, 253, 250, 0.88)';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 极轻温暖水彩纸纹叠加
    const paper = this.ensurePaperPattern(ctx);
    if (paper) {
      ctx.save();
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  drawHexFlare(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawTheaterCloud(ctx, x, y, scale, puffs, lightCol, midShadow, deepShadow, goldRim) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // 1. 最底层暗蓝紫影
    ctx.fillStyle = deepShadow;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.ox - 2, p.oy + 12, p.r * 0.96, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillRect(-132, -8, 264, 28);

    // 2. 中层柔蓝过影
    ctx.fillStyle = midShadow;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.ox - 1, p.oy + 6, p.r * 0.96, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. 受光洁白云团主体
    ctx.fillStyle = lightCol;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.ox + 2, p.oy - 2, p.r * 0.94, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. 顶缘暖金阳光辉边
    ctx.fillStyle = goldRim;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.ox + 6, p.oy - p.r * 0.28, p.r * 0.58, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawSeasideTrain(ctx, startX, railY, time) {
    const carW = 144;
    const carH = 42;
    const gap = 8;
    for (let c = 0; c < 3; c++) {
      const cx = startX + c * (carW + gap);
      if (cx > 1920 || cx + carW < -220) continue;
      const cy = railY - carH - 4 + Math.sin(time * 24 + c) * 0.35;

      // 转向架与车轮
      ctx.fillStyle = '#2d3744';
      ctx.fillRect(cx + 12, railY - 6, 30, 6);
      ctx.fillRect(cx + carW - 42, railY - 6, 30, 6);
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx + 8, railY - 8, carW - 16, 3);

      // 奶油白 + 复古红车体 + 金腰线
      ctx.fillStyle = '#fdfbf4';
      this.roundRect(ctx, cx, cy, carW, carH, 6);
      ctx.fill();
      ctx.fillStyle = '#d64444';
      ctx.fillRect(cx, cy + carH * 0.56, carW, carH * 0.44);
      ctx.fillStyle = '#f5c54d';
      ctx.fillRect(cx, cy + carH * 0.51, carW, 3.5);
      ctx.strokeStyle = 'rgba(70, 50, 48, 0.38)';
      ctx.lineWidth = 1;
      this.roundRect(ctx, cx, cy, carW, carH, 6);
      ctx.stroke();

      // 车顶空调箱与受电弓
      ctx.fillStyle = '#9aa8b8';
      ctx.fillRect(cx + 4, cy - 3, carW - 8, 4);
      ctx.fillStyle = '#c4d0dd';
      ctx.fillRect(cx + 24, cy - 6, 26, 3.5);
      ctx.fillRect(cx + carW - 50, cy - 6, 26, 3.5);
      if (c === 1) {
        ctx.strokeStyle = '#435163';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx + carW * 0.5 - 10, cy - 3);
        ctx.lineTo(cx + carW * 0.5, cy - 16);
        ctx.lineTo(cx + carW * 0.5 + 10, cy - 3);
        ctx.moveTo(cx + carW * 0.5 - 13, cy - 16);
        ctx.lineTo(cx + carW * 0.5 + 13, cy - 16);
        ctx.stroke();
      }

      // 精致车窗（暖黄内光 + 斜向蓝天玻璃反光）
      for (let w = 0; w < 5; w++) {
        const wx = cx + 12 + w * 25;
        ctx.fillStyle = '#2f5073';
        this.roundRect(ctx, wx, cy + 7, 18, 13.5, 2.5);
        ctx.fill();
        // 车厢暖光
        ctx.fillStyle = 'rgba(255, 238, 178, 0.55)';
        ctx.fillRect(wx + 2, cy + 12, 14, 6.5);
        // 玻璃斜向反光高光
        ctx.fillStyle = 'rgba(180, 235, 255, 0.45)';
        ctx.beginPath();
        ctx.moveTo(wx + 3, cy + 7.5);
        ctx.lineTo(wx + 9, cy + 7.5);
        ctx.lineTo(wx + 5, cy + 20);
        ctx.lineTo(wx + 1, cy + 20);
        ctx.closePath();
        ctx.fill();
      }

      if (c === 0) {
        ctx.fillStyle = '#fff5b5';
        ctx.beginPath();
        ctx.arc(cx + 3.5, cy + carH - 10, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawHydrangea(ctx, x, y, c1, c2) {
    ctx.save();
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.arc(x, y, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 5, 4.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ==================== 世界 2：风之山谷花海草坡（宫崎骏剧场版） ====================
  renderGhibliBg(ctx, W, H, groundY, cameraX, time) {
    const horizonY = H * 0.54;

    // Layer 0: 水彩晴空
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 30);
    sky.addColorStop(0, '#3a8fd9');
    sky.addColorStop(0.44, '#80c9f2');
    sky.addColorStop(0.80, '#d7f2e5');
    sky.addColorStop(1, '#fff6d4');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, horizonY + 30);

    const sunX = W * 0.22;
    const sunY = H * 0.155;
    const sunG = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, H * 0.38);
    sunG.addColorStop(0, 'rgba(255, 253, 232, 0.94)');
    sunG.addColorStop(0.32, 'rgba(255, 245, 200, 0.32)');
    sunG.addColorStop(1, 'rgba(255, 245, 200, 0)');
    ctx.fillStyle = sunG;
    ctx.fillRect(0, 0, W, H * 0.62);

    // Layer 1: 宫崎骏棉絮云海 + 精雕拉普达悬浮天空之城
    const cloudSpan = 2200;
    for (const c of this.shinkaiClouds) {
      const cx = wrapPos(c.x * 1.08 - cameraX * 0.065 - time * (c.speed * 1.15), cloudSpan) - 260;
      const cy = H * (c.yRatio + 0.02);
      this.drawTheaterCloud(ctx, cx, cy, c.scale * 0.96, c.puffs, '#fffef7', '#cde4f2', '#b2d0e6', 'rgba(255, 254, 235, 0.9)');
    }

    const laputaX = wrapPos(W * 0.80 - cameraX * 0.028, 1900) - 90;
    const laputaY = H * 0.21 + Math.sin(time * 0.75) * 6;
    this.drawSkyCity(ctx, laputaX, laputaY, time);

    // Layer 2: 远景起伏青绿山脉 + 扎根山脊的旋转木质风车群
    const getFarRidgeY = (wx) => H * 0.525 + Math.sin(wx * 0.0042) * 30 + Math.cos(wx * 0.009) * 12;
    const farHillGrad = ctx.createLinearGradient(0, H * 0.46, 0, groundY);
    farHillGrad.addColorStop(0, '#82c2ae');
    farHillGrad.addColorStop(1, '#5d9c92');
    ctx.fillStyle = farHillGrad;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let x = 0; x <= W + 40; x += 20) {
      const wx = x + cameraX * 0.16;
      ctx.lineTo(x, getFarRidgeY(wx));
    }
    ctx.lineTo(W, groundY);
    ctx.closePath();
    ctx.fill();

    const wmSpan = 1600;
    const windmills = [
      { ox: 340, scale: 0.82 },
      { ox: 1210, scale: 0.96 },
      { ox: 1520, scale: 0.72 },
    ];
    for (const wm of windmills) {
      const screenX = wrapPos(wm.ox - cameraX * 0.16, wmSpan) - 120;
      const ridgeY = getFarRidgeY(screenX + cameraX * 0.16) + 12;
      this.drawWindmill(ctx, screenX, ridgeY, wm.scale, time);
    }

    // Layer 3: 中景水彩笔触大绿坡 + 暖阳山脊高光 + 流动云影
    const hill2Grad = ctx.createLinearGradient(0, H * 0.52, 0, groundY);
    hill2Grad.addColorStop(0, '#8ad45b');
    hill2Grad.addColorStop(0.45, '#5eb848');
    hill2Grad.addColorStop(1, '#3b8c38');
    ctx.fillStyle = hill2Grad;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let x = 0; x <= W + 30; x += 20) {
      const wx = x + cameraX * 0.34;
      const y = H * 0.58 + Math.sin(wx * 0.0052 + 1.1) * 34 + Math.cos(wx * 0.012) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, groundY);
    ctx.closePath();
    ctx.fill();

    // 暖阳山脊柔光笔触线
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 255, 170, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= W + 30; x += 20) {
      const wx = x + cameraX * 0.34;
      const y = H * 0.58 + Math.sin(wx * 0.0052 + 1.1) * 34 + Math.cos(wx * 0.012) * 12 + 2;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // 动态漂移云影
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#1b5936';
    for (let i = 0; i < 4; i++) {
      const sx = wrapPos(i * 420 - cameraX * 0.34 - time * 32, 1800) - 220;
      const sy = H * (0.64 + (i % 2) * 0.06);
      ctx.beginPath();
      ctx.ellipse(sx, sy, 165, 28, -0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Layer 4: 近景波浪花海草坡
    const nearHillGrad = ctx.createLinearGradient(0, H * 0.66, 0, groundY + 12);
    nearHillGrad.addColorStop(0, '#90df5f');
    nearHillGrad.addColorStop(1, '#4b9e3f');
    ctx.fillStyle = nearHillGrad;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 10);
    for (let x = 0; x <= W + 24; x += 18) {
      const wx = x + cameraX * 0.65;
      const y = H * 0.695 + Math.sin(wx * 0.007 + 2.4) * 18;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, groundY + 10);
    ctx.closePath();
    ctx.fill();

    for (const g of this.ghibliGrass) {
      const para = lerp(0.58, 0.94, g.depth);
      const gx = wrapPos(g.x - cameraX * para, 1900) - 80;
      if (gx < -30 || gx > W + 30) continue;
      const baseHillY = lerp(H * 0.70, groundY - 14, g.depth);
      const gy = baseHillY + Math.sin(g.x * 0.008) * (12 * (1 - g.depth));
      const windWave = Math.sin(gx * 0.012 + time * 3.8 + g.phase * 0.4) * 0.55 + Math.sin(time * 1.9 + gx * 0.005) * 0.45;
      const bend = -12 - windWave * 15;
      const h = g.h * (0.65 + g.depth * 0.55);

      ctx.strokeStyle = g.depth < 0.45 ? '#55ad43' : '#3a8b34';
      ctx.lineWidth = 1.45 + g.depth * 1.1;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + bend * 0.35, gy - h * 0.55, gx + bend, gy - h);
      ctx.stroke();

      if (g.hasFlower) {
        ctx.fillStyle = g.flowerColor;
        ctx.beginPath();
        ctx.arc(gx + bend, gy - h - 1, g.flowerSize * (0.7 + g.depth * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Layer 5: 温暖乡间土石小径与木栅栏
    const fenceSpace = 150;
    const fShift = wrapPos(cameraX * 1.0, fenceSpace);
    const fy = groundY - 34;
    ctx.strokeStyle = '#9e734e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, fy + 6);
    ctx.lineTo(W, fy + 6);
    ctx.moveTo(0, fy + 18);
    ctx.lineTo(W, fy + 18);
    ctx.stroke();
    for (let fx = -fShift; fx < W + fenceSpace; fx += fenceSpace) {
      ctx.fillStyle = '#8b613f';
      ctx.fillRect(fx - 4, fy - 4, 8, 36);
      ctx.fillStyle = '#ba8f68';
      ctx.fillRect(fx - 4, fy - 4, 2.5, 36);
    }

    const pathGrad = ctx.createLinearGradient(0, groundY - 14, 0, H);
    pathGrad.addColorStop(0, '#ebd7ab');
    pathGrad.addColorStop(0.28, '#dbc28f');
    pathGrad.addColorStop(0.62, '#73b84d');
    pathGrad.addColorStop(1, '#417e31');
    ctx.fillStyle = pathGrad;
    ctx.fillRect(0, groundY - 14, W, H - groundY + 14);

    const pebbleSpace = 72;
    const pShift = wrapPos(cameraX * 1.0, pebbleSpace);
    ctx.fillStyle = 'rgba(166, 134, 86, 0.45)';
    for (let px = -pShift; px < W + pebbleSpace; px += pebbleSpace) {
      ctx.beginPath();
      ctx.ellipse(px + 14, groundY + 4, 9, 3.2, 0.1, 0, Math.PI * 2);
      ctx.ellipse(px + 48, groundY + 14, 6, 2.5, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  renderGhibliFg(ctx, W, H, groundY, cameraX, time) {
    // 暖风流线拖尾
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const wx = wrapPos(i * 420 - time * 240 - cameraX * 0.45, W + 480) - 240;
      const wy = H * (0.24 + i * 0.15) + Math.sin(time * 1.6 + i) * 18;
      const g = ctx.createLinearGradient(wx - 140, wy, wx + 140, wy);
      g.addColorStop(0, 'rgba(255, 255, 245, 0)');
      g.addColorStop(0.5, 'rgba(255, 255, 245, 0.36)');
      g.addColorStop(1, 'rgba(255, 255, 245, 0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(wx - 140, wy);
      ctx.bezierCurveTo(wx - 40, wy - 18, wx + 50, wy + 18, wx + 140, wy - 6);
      ctx.stroke();
    }
    ctx.restore();

    // 漫天漂浮的蒲公英绒毛
    for (const d of this.ghibliDandelions) {
      const dx = wrapPos(d.x + time * d.speedX - cameraX * 1.18, W + 120) - 60;
      const dy = wrapPos(d.y + time * d.speedY + Math.sin(time * 2.2 + d.phase) * 24, H + 80) - 40;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.fillStyle = 'rgba(255, 255, 248, 0.88)';
      ctx.beginPath();
      ctx.arc(0, 0, d.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 248, 0.58)';
      ctx.lineWidth = 0.9;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + time * 0.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * d.r * 1.5, Math.sin(a) * d.r * 1.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 翩跹飞舞的小蝴蝶
    for (const b of this.ghibliButterflies) {
      const bx = wrapPos(b.baseX - cameraX * 0.95 + Math.sin(time * b.speed + b.phase) * 70, W + 160) - 80;
      const by = H * b.baseY + Math.cos(time * b.speed * 1.4 + b.phase) * 32;
      const flap = Math.abs(Math.sin(time * 13 + b.phase));
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.sin(time * 2 + b.phase) * 0.25);
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.ellipse(-b.size * 0.4, -b.size * 0.2, b.size * (0.3 + flap * 0.7), b.size * 0.58, -0.35, 0, Math.PI * 2);
      ctx.ellipse(b.size * 0.4, -b.size * 0.2, b.size * (0.3 + flap * 0.7), b.size * 0.58, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b.accent;
      ctx.beginPath();
      ctx.arc(-b.size * 0.3, -b.size * 0.2, b.size * 0.18, 0, Math.PI * 2);
      ctx.arc(b.size * 0.3, -b.size * 0.2, b.size * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 新增：前景大景深虚化摇曳野花草叶层（1.45x 视差，贴底边增加强烈电影景深！）
    ctx.save();
    for (const b of this.ghibliFgBlades) {
      const bx = wrapPos(b.x - cameraX * 1.45, 1800) - 100;
      if (bx < -40 || bx > W + 40) continue;
      const sway = Math.sin(time * 3.1 + b.phase + bx * 0.01) * 18 - 14;
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = '#245c26';
      ctx.beginPath();
      ctx.moveTo(bx - b.w, H + 8);
      ctx.quadraticCurveTo(bx + sway * 0.4, H - b.h * 0.55, bx + sway, H - b.h);
      ctx.quadraticCurveTo(bx + sway * 0.4 + b.w * 0.8, H - b.h * 0.55, bx + b.w, H + 8);
      ctx.closePath();
      ctx.fill();
      if (b.hasFlower) {
        const fg = ctx.createRadialGradient(bx + sway, H - b.h, 1, bx + sway, H - b.h, 11);
        fg.addColorStop(0, b.flowerColor);
        fg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.globalAlpha = 0.48;
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(bx + sway, H - b.h, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    const paper = this.ensurePaperPattern(ctx);
    if (paper) {
      ctx.save();
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  drawSkyCity(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = 0.78;
    // 浮游能量光环
    ctx.strokeStyle = 'rgba(255, 255, 240, 0.52)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 18, 96, 15, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 底部倒悬石砌穹顶 + 悬垂藤蔓剪影
    ctx.fillStyle = '#79a8c8';
    ctx.beginPath();
    ctx.arc(0, 6, 56, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5c8f99';
    ctx.lineWidth = 1.4;
    for (const vx of [-28, -8, 12, 30]) {
      ctx.beginPath();
      ctx.moveTo(vx, 42);
      ctx.quadraticCurveTo(vx - 3, 58, vx + Math.sin(time * 2 + vx) * 3, 68);
      ctx.stroke();
    }

    ctx.fillStyle = '#6897b8';
    ctx.fillRect(-52, -10, 104, 17);
    ctx.fillRect(-34, -24, 18, 16);
    ctx.fillRect(14, -29, 14, 21);

    ctx.fillStyle = '#589396';
    ctx.beginPath();
    ctx.arc(0, -34, 29, 0, Math.PI * 2);
    ctx.arc(-21, -24, 20, 0, Math.PI * 2);
    ctx.arc(22, -24, 21, 0, Math.PI * 2);
    ctx.fill();

    // 环绕飞翔白鸟群
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      const bx = -82 + i * 26 + Math.sin(time * 1.4 + i) * 14;
      const by = -44 + Math.cos(time * 2.1 + i * 1.3) * 9;
      const wing = Math.sin(time * 9 + i * 2) * 3;
      ctx.beginPath();
      ctx.moveTo(bx - 5, by + wing);
      ctx.quadraticCurveTo(bx - 2, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 2, by - 3, bx + 5, by + wing);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawWindmill(ctx, x, baseY, scale, time) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#f2e8d2';
    ctx.strokeStyle = '#6a5b4a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-9, -56);
    ctx.lineTo(9, -56);
    ctx.lineTo(14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#c45b48';
    ctx.beginPath();
    ctx.arc(0, -56, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.translate(0, -54);
    ctx.rotate(time * 0.65);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI * 0.5);
      ctx.strokeStyle = '#6b472b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -44);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 248, 232, 0.90)';
      ctx.fillRect(2, -42, 10, 32);
      ctx.strokeStyle = 'rgba(130, 96, 65, 0.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(2, -42, 10, 32);
    }
    ctx.fillStyle = '#4f331d';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // ==================== 世界 3：霓虹跨次元裂缝城（《纵横宇宙》剧场版） ====================
  renderSpiderverseBg(ctx, W, H, groundY, cameraX, time) {
    const horizonY = H * 0.68;

    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, '#08041a');
    sky.addColorStop(0.45, '#190b3d');
    sky.addColorStop(0.82, '#3d125c');
    sky.addColorStop(1, '#611973');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, horizonY + 10);

    // 漫画 Ben-Day 半调网点叠加层
    const pat = this.ensureHalftonePattern(ctx);
    if (pat) {
      ctx.save();
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W, horizonY);
      ctx.restore();
    }

    // 偶尔的极微弱 RGB 色差脉冲偏移
    const glitchPulse = Math.pow(Math.max(0, Math.sin(time * 1.9) * Math.sin(time * 7.3)), 10) * 4;

    // 巨型双色色差异世界圆月
    const moonX = W * 0.76 - ((cameraX * 0.018) % 90);
    const moonY = H * 0.22;
    const moonR = Math.min(W, H) * 0.11;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, moonR * 0.5, moonX, moonY, moonR * 2.9);
    moonGlow.addColorStop(0, 'rgba(255, 80, 195, 0.44)');
    moonGlow.addColorStop(0.5, 'rgba(0, 242, 255, 0.20)');
    moonGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 2.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0, 242, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(moonX - 4.5 - glitchPulse, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 42, 157, 0.72)';
    ctx.beginPath();
    ctx.arc(moonX + 4.5 + glitchPulse, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
    const moonCore = ctx.createLinearGradient(moonX - moonR, moonY - moonR, moonX + moonR, moonY + moonR);
    moonCore.addColorStop(0, '#fff7fe');
    moonCore.addColorStop(1, '#c8f5ff');
    ctx.fillStyle = moonCore;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 0.96, 0, Math.PI * 2);
    ctx.fill();

    // 动态电流闪烁的青/品红次元裂缝 + 闪电分支
    this.drawDimensionalRift(ctx, W * 0.54, H * 0.20, W * 0.36, time);

    // 远景赛博摩天楼群
    const farSpan = 2200;
    for (const b of this.cyberBuildingsFar) {
      const bx = wrapPos(b.x - cameraX * 0.12, farSpan) - 140;
      if (bx > W + 40 || bx + b.w < -40) continue;
      const by = horizonY - b.h;
      ctx.fillStyle = '#130a2e';
      ctx.fillRect(bx, by, b.w, b.h + 20);
      ctx.fillStyle = b.hue;
      ctx.globalAlpha = 0.48;
      ctx.fillRect(bx, by, b.w, 2.5);
      ctx.globalAlpha = 1;
      if (b.antenna > 0) {
        ctx.strokeStyle = '#33205e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx + b.w * 0.5, by);
        ctx.lineTo(bx + b.w * 0.5, by - b.antenna);
        ctx.stroke();
        ctx.fillStyle = '#ff2a85';
        ctx.beginPath();
        ctx.arc(bx + b.w * 0.5, by - b.antenna, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 高空悬浮磁轨列车光束
    const monoY = H * 0.52;
    ctx.strokeStyle = 'rgba(0, 242, 255, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, monoY);
    ctx.lineTo(W, monoY);
    ctx.stroke();
    const beamX = wrapPos(time * 460 - cameraX * 0.24, W + 620) - 310;
    const beamG = ctx.createLinearGradient(beamX - 180, monoY, beamX + 80, monoY);
    beamG.addColorStop(0, 'rgba(0, 242, 255, 0)');
    beamG.addColorStop(0.75, 'rgba(0, 242, 255, 0.95)');
    beamG.addColorStop(1, '#ffffff');
    ctx.fillStyle = beamG;
    this.roundRect(ctx, beamX - 180, monoY - 5, 260, 8, 4);
    ctx.fill();

    // 中景霓虹都市大厦与发光灯牌
    const midSpan = 2400;
    for (const b of this.cyberBuildingsMid) {
      const bx = wrapPos(b.x - cameraX * 0.34, midSpan) - 180;
      if (bx > W + 80 || bx + b.w < -80) continue;
      const by = groundY - 22 - b.h;

      const bGrad = ctx.createLinearGradient(bx, by, bx, groundY);
      bGrad.addColorStop(0, '#1e1042');
      bGrad.addColorStop(1, '#0d0720');
      ctx.fillStyle = bGrad;
      ctx.fillRect(bx, by, b.w, b.h + 24);

      ctx.fillStyle = b.neonColor;
      ctx.fillRect(bx, by, 3, b.h);

      for (let r = 0; r < b.winRows; r++) {
        for (let c = 0; c < b.winCols; c++) {
          const hash = (b.seed + r * 31 + c * 17) % 13;
          if (hash > 4) continue;
          ctx.fillStyle = hash === 0 ? b.neonColor : hash === 1 ? 'rgba(255, 224, 110, 0.76)' : 'rgba(130, 220, 255, 0.44)';
          ctx.fillRect(bx + 10 + c * 16, by + 12 + r * 18, 9, 8);
        }
      }

      if (b.sign) {
        const sx = bx + b.sign.ox;
        const sy = by + b.sign.oy;
        const flicker = Math.sin(time * 9 + b.seed) > -0.88 ? 1 : 0.45;
        ctx.save();
        ctx.globalAlpha = flicker;
        const bw = b.sign.vertical ? 26 : 56;
        const bh = b.sign.vertical ? 64 : 26;
        ctx.fillStyle = 'rgba(12, 6, 30, 0.90)';
        ctx.strokeStyle = b.sign.color;
        ctx.lineWidth = 2;
        ctx.shadowColor = b.sign.color;
        ctx.shadowBlur = 14;
        this.roundRect(ctx, sx, sy, bw, bh, 4);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (b.sign.vertical) {
          const chars = Array.from(b.sign.text).slice(0, 3);
          chars.forEach((ch, idx) => {
            ctx.fillText(ch, sx + bw * 0.5, sy + 14 + idx * 18);
          });
        } else {
          ctx.fillText(b.sign.text, sx + bw * 0.5, sy + bh * 0.5 + 1);
        }
        ctx.restore();
      }
    }

    // 近景漂浮次元几何碎块
    for (const s of this.cyberShards) {
      const sx = wrapPos(s.x - cameraX * 0.62, 1700) - 80;
      const sy = H * s.yRatio + Math.sin(time * 2.1 + s.phase) * 12;
      const rot = s.rot + time * s.rotSpeed;
      this.drawGlitchPoly(ctx, sx, sy, s.size, s.sides, rot, s.color, glitchPulse);
    }

    // 梦幻湿润反光霓虹路面
    const roadGrad = ctx.createLinearGradient(0, groundY - 22, 0, H);
    roadGrad.addColorStop(0, '#130b2a');
    roadGrad.addColorStop(0.22, '#1c103d');
    roadGrad.addColorStop(1, '#090517');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, groundY - 22, W, H - groundY + 22);

    ctx.fillStyle = '#00f2ff';
    ctx.fillRect(0, groundY - 22, W, 2.5);
    ctx.fillStyle = 'rgba(255, 42, 157, 0.52)';
    ctx.fillRect(0, groundY - 19, W, 3.5);

    ctx.save();
    for (let i = 0; i < 18; i++) {
      const rx = wrapPos(i * 125 - cameraX * 0.55, W + 240) - 120;
      const col = i % 3 === 0 ? 'rgba(0, 242, 255, 0.28)' : i % 3 === 1 ? 'rgba(255, 42, 157, 0.26)' : 'rgba(170, 90, 255, 0.22)';
      const rg = ctx.createLinearGradient(rx, groundY - 16, rx, H);
      rg.addColorStop(0, col);
      rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rg;
      const rw = 28 + (i % 4) * 15;
      ctx.fillRect(rx - rw * 0.5, groundY - 16, rw, H - groundY + 16);
    }
    ctx.restore();

    const laneSpace = 110;
    const laneShift = wrapPos(cameraX * 1.0, laneSpace);
    ctx.strokeStyle = 'rgba(0, 242, 255, 0.28)';
    ctx.lineWidth = 1.6;
    for (let lx = -laneShift; lx < W + laneSpace; lx += laneSpace) {
      ctx.beginPath();
      ctx.moveTo(lx, groundY - 16);
      ctx.lineTo(lx - 42, H);
      ctx.stroke();
    }

    // 路面水洼双色涟漪 + 雨滴落点细碎水花
    for (let i = 0; i < 14; i++) {
      const phase = (time * 1.45 + i * 0.31) % 1;
      const px = wrapPos(i * 163 - cameraX * 1.0, W + 120) - 60;
      const py = groundY + 5 + (i % 4) * 18;
      const colPrefix = i % 2 === 0 ? 'rgba(0, 242, 255,' : 'rgba(255, 60, 170,';
      ctx.strokeStyle = `${colPrefix}${((1 - phase) * 0.62).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(px, py, 6 + phase * 28, 2 + phase * 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      // 刚落地时溅起的小水花微粒
      if (phase < 0.28) {
        const sp = phase / 0.28;
        ctx.fillStyle = `${colPrefix}${(1 - sp).toFixed(2)})`;
        ctx.fillRect(px - 4 - sp * 7, py - 2 - sp * 9, 2, 2);
        ctx.fillRect(px + 3 + sp * 7, py - 2 - sp * 8, 2, 2);
      }
    }
  }

  renderSpiderverseFg(ctx, W, H, groundY, cameraX, time) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const r of this.cyberRain) {
      const rx = wrapPos(r.x - time * r.speed * 0.24 - cameraX * 1.15, W + 160) - 80;
      const ry = wrapPos(r.y + time * r.speed, H + 80) - 40;
      ctx.strokeStyle = `${r.tint}${r.alpha.toFixed(2)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - r.len * 0.24, ry + r.len);
      ctx.stroke();
    }
    ctx.restore();

    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.35, W * 0.5, H * 0.5, W * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(10, 4, 28, 0.44)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  drawDimensionalRift(ctx, cx, cy, spanW, time) {
    ctx.save();
    const pts = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = cx - spanW * 0.5 + t * spanW;
      const jag = Math.sin(i * 2.5 + time * 5.2) * 15 * Math.sin(t * Math.PI);
      const y = cy + (t - 0.5) * 60 + jag;
      pts.push({ x, y });
    }

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255, 42, 157, 0.55)';
    ctx.lineWidth = 24;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0, 242, 255, 0.84)';
    ctx.lineWidth = 9.5;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x - 3, p.y - 2) : ctx.lineTo(p.x - 3, p.y - 2)));
    ctx.stroke();

    // 跳跃分叉电流闪电
    ctx.strokeStyle = 'rgba(190, 252, 255, 0.85)';
    ctx.lineWidth = 1.6;
    for (const idx of [4, 8, 12]) {
      const p = pts[idx];
      const dir = idx % 8 === 0 ? 1 : -1;
      const flick = Math.sin(time * 18 + idx * 3);
      if (flick > -0.3) {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + 14 * dir, p.y + 18 * dir + flick * 6);
        ctx.lineTo(p.x + 28 * dir, p.y + 34 * dir);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.restore();
  }

  drawGlitchPoly(ctx, x, y, r, sides, rot, color, extraShift = 0) {
    const drawShape = (ox, oy, col, alpha) => {
      ctx.save();
      ctx.translate(x + ox, y + oy);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    };
    drawShape(-3 - extraShift, 0, '#00f2ff', 0.58);
    drawShape(3 + extraShift, 0, '#ff2a9d', 0.58);
    drawShape(0, 0, color, 0.88);
  }

  // ==================== 0.9s 电影级双世界切屏转场 ====================
  renderTransitionScene(ctx, W, H, groundY, fromWorldId, toWorldId, progress, cameraX, time, drawCharacterFn) {
    const p = clamp(progress, 0, 1);
    const eased = smoothstep(0, 1, p);
    const sweepX = lerp(W + 240, -240, eased);
    const slant = 160;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(sweepX + slant * 0.5, 0);
    ctx.lineTo(sweepX - slant * 0.5, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.clip();
    this.renderBackground(ctx, W, H, groundY, fromWorldId, cameraX, time);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sweepX + slant * 0.5, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H);
    ctx.lineTo(sweepX - slant * 0.5, H);
    ctx.closePath();
    ctx.clip();
    this.renderBackground(ctx, W, H, groundY, toWorldId, cameraX, time);
    ctx.restore();

    const activeWorldForChar = sweepX < W * 0.44 ? toWorldId : fromWorldId;
    drawCharacterFn(activeWorldForChar);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(sweepX + slant * 0.5, 0);
    ctx.lineTo(sweepX - slant * 0.5, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.clip();
    this.renderForeground(ctx, W, H, groundY, fromWorldId, cameraX, time);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sweepX + slant * 0.5, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H);
    ctx.lineTo(sweepX - slant * 0.5, H);
    ctx.closePath();
    ctx.clip();
    this.renderForeground(ctx, W, H, groundY, toWorldId, cameraX, time);
    ctx.restore();

    const toCfg = WORLD_CONFIGS[toWorldId];
    const fromCfg = WORLD_CONFIGS[fromWorldId];
    const intensity = Math.sin(p * Math.PI);

    ctx.save();
    const bandGrad = ctx.createLinearGradient(sweepX - 135, 0, sweepX + 135, 0);
    bandGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    bandGrad.addColorStop(0.38, `${fromCfg.accent}55`);
    bandGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.94)');
    bandGrad.addColorStop(0.64, `${toCfg.accent}88`);
    bandGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = bandGrad;
    ctx.beginPath();
    ctx.moveTo(sweepX + slant * 0.5 - 125, 0);
    ctx.lineTo(sweepX + slant * 0.5 + 125, 0);
    ctx.lineTo(sweepX - slant * 0.5 + 125, H);
    ctx.lineTo(sweepX - slant * 0.5 - 125, H);
    ctx.closePath();
    ctx.fill();

    const rows = 9;
    const cellH = H / rows;
    for (let r = -1; r <= rows; r++) {
      const cy = (r + 0.5) * cellH;
      const lineX = lerp(sweepX + slant * 0.5, sweepX - slant * 0.5, cy / H);
      for (let col = -1; col <= 1; col++) {
        const dx = lineX + col * 58 + (r % 2 === 0 ? 18 : -18);
        const size = (28 + (col === 0 ? 18 : 4)) * (0.65 + 0.55 * intensity);
        ctx.save();
        ctx.translate(dx, cy);
        ctx.rotate(Math.PI * 0.25 + (p - 0.5) * 0.4);
        ctx.fillStyle = col === 0
          ? 'rgba(255, 255, 255, 0.88)'
          : col < 0
            ? `${fromCfg.accent}88`
            : `${toCfg.accent}99`;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-size * 0.5, -size * 0.5, size, size);
        ctx.strokeRect(-size * 0.5, -size * 0.5, size, size);
        ctx.restore();
      }
    }

    for (let i = 0; i < 18; i++) {
      const ry = (i * 73) % H;
      const lineX = lerp(sweepX + slant * 0.5, sweepX - slant * 0.5, ry / H);
      const offset = Math.sin(i * 1.9 + p * 8) * 95;
      const len = 72 + (i % 4) * 38;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.88)' : toCfg.accent;
      ctx.lineWidth = 2 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(lineX + offset - len, ry + 8);
      ctx.quadraticCurveTo(lineX + offset - len * 0.4, ry - 12, lineX + offset + len * 0.5, ry - 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
