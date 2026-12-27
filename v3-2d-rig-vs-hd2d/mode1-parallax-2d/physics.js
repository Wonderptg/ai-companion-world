// 数学、解析 2-Bone IK、二阶弹簧物理链与平滑工具

export const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
export const damp = (current, target, lambda, dt) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

export function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * 解析 2-Bone IK 求解器（肩-肘-手，髋-膝-踝）
 * @param {number} ax 根节点 X
 * @param {number} ay 根节点 Y
 * @param {number} tx 目标点 X
 * @param {number} ty 目标点 Y
 * @param {number} l1 上段骨骼长度
 * @param {number} l2 下段骨骼长度
 * @param {number} bendDir 弯曲方向 (+1 或 -1)
 */
export function solveTwoBoneIK(ax, ay, tx, ty, l1, l2, bendDir = 1) {
  const dx = tx - ax;
  const dy = ty - ay;
  const maxReach = (l1 + l2) * 0.996;
  const minReach = Math.abs(l1 - l2) + 0.5;
  let dist = Math.hypot(dx, dy);
  if (dist < 1e-4) dist = 1e-4;
  const clampedDist = clamp(dist, minReach, maxReach);

  const baseAngle = Math.atan2(dy, dx);
  const cosA = clamp(
    (l1 * l1 + clampedDist * clampedDist - l2 * l2) / (2 * l1 * clampedDist),
    -1,
    1
  );
  const angleA = Math.acos(cosA);
  const jointAngle = baseAngle + bendDir * angleA;

  const jx = ax + Math.cos(jointAngle) * l1;
  const jy = ay + Math.sin(jointAngle) * l1;

  // 若目标超出极限伸展，让末端落在极限圆上
  const endAngle = Math.atan2(ty - jy, tx - jx);
  const ex = jx + Math.cos(endAngle) * l2;
  const ey = jy + Math.sin(endAngle) * l2;

  return {
    ax,
    ay,
    jx,
    jy,
    ex,
    ey,
    angle1: jointAngle,
    angle2: endAngle,
  };
}

/**
 * 二阶阻尼单值弹簧（用于头部倾角、裙摆、刘海微摆）
 */
export class Spring1D {
  constructor(value = 0, stiffness = 120, damping = 12) {
    this.value = value;
    this.velocity = 0;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  update(target, dt, extraAccel = 0) {
    const safeDt = Math.min(dt, 0.033);
    const force = (target - this.value) * this.stiffness - this.velocity * this.damping + extraAccel;
    this.velocity += force * safeDt;
    this.value += this.velocity * safeDt;
    return this.value;
  }

  reset(value = 0) {
    this.value = value;
    this.velocity = 0;
  }
}

/**
 * 多节点 2D 弹簧柔体链（用于长发缕、发带、丝带、裙摆边缘）
 * 使用位置+速度+距离约束，保证在 60fps 和急停/强风下依然丝滑不炸链
 */
export class SpringChain {
  constructor(count, segLen, options = {}) {
    this.count = count;
    this.segLen = segLen;
    this.gravity = options.gravity ?? 420;
    this.damping = options.damping ?? 0.90;
    this.stiffness = options.stiffness ?? 18;
    this.windScale = options.windScale ?? 1.0;
    this.restAngles = options.restAngles ?? null; // 可选每节自然垂落偏角

    this.nodes = [];
    for (let i = 0; i < count; i++) {
      this.nodes.push({ x: 0, y: i * segLen, vx: 0, vy: 0 });
    }
    this.initialized = false;
  }

  reset(rootX, rootY, dirX = -0.25, dirY = 1) {
    const len = Math.hypot(dirX, dirY) || 1;
    const nx = dirX / len;
    const ny = dirY / len;
    for (let i = 0; i < this.count; i++) {
      this.nodes[i].x = rootX + nx * this.segLen * i;
      this.nodes[i].y = rootY + ny * this.segLen * i;
      this.nodes[i].vx = 0;
      this.nodes[i].vy = 0;
    }
    this.initialized = true;
  }

  update(rootX, rootY, dt, windX = 0, windY = 0, rootVelX = 0, facing = 1) {
    if (!this.initialized) {
      this.reset(rootX, rootY, -0.2 * facing, 1);
    }
    const safeDt = Math.min(dt, 0.033);
    const prevRootX = this.nodes[0].x;
    const prevRootY = this.nodes[0].y;
    const moveDx = rootX - prevRootX;
    const moveDy = rootY - prevRootY;

    // 如果瞬移（例如切换状态/窗口resize），平滑整体平移防止甩飞
    if (Math.hypot(moveDx, moveDy) > 120) {
      for (let i = 0; i < this.count; i++) {
        this.nodes[i].x += moveDx;
        this.nodes[i].y += moveDy;
        this.nodes[i].vx *= 0.2;
        this.nodes[i].vy *= 0.2;
      }
    }

    this.nodes[0].x = rootX;
    this.nodes[0].y = rootY;
    this.nodes[0].vx = 0;
    this.nodes[0].vy = 0;

    const dampFactor = Math.pow(this.damping, safeDt * 60);

    for (let i = 1; i < this.count; i++) {
      const n = this.nodes[i];
      const prev = this.nodes[i - 1];
      const weight = 0.65 + (i / this.count) * 0.65;

      // 外力：重力 + 世界风场 + 角色移动带来的空气相对阻力
      const ax = (windX * this.windScale * weight - rootVelX * 2.1 * weight);
      const ay = this.gravity + windY * this.windScale * 0.5;

      // 轻微朝自然垂角回弹的弹性力，保持二次元轮廓美感
      const restAngle = this.restAngles
        ? this.restAngles[Math.min(i - 1, this.restAngles.length - 1)]
        : Math.PI * 0.5 + 0.16 * facing;
      const targetX = prev.x + Math.cos(restAngle) * this.segLen;
      const targetY = prev.y + Math.sin(restAngle) * this.segLen;

      n.vx = (n.vx + (ax + (targetX - n.x) * this.stiffness) * safeDt) * dampFactor;
      n.vy = (n.vy + (ay + (targetY - n.y) * this.stiffness) * safeDt) * dampFactor;

      n.x += n.vx * safeDt;
      n.y += n.vy * safeDt;
    }

    // 多次距离约束松弛，保证发丝/丝带不拉伸断裂
    for (let iter = 0; iter < 4; iter++) {
      for (let i = 1; i < this.count; i++) {
        const prev = this.nodes[i - 1];
        const curr = this.nodes[i];
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        const diff = (d - this.segLen) / d;
        curr.x -= dx * diff;
        curr.y -= dy * diff;
      }
    }
  }
}
