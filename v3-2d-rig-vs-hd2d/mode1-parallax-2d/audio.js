// 纯代码 Web Audio API 实时氛围声场引擎（零外部音频文件）
// 支持：海边海浪+远方电车叮当 / 山谷清风+清脆鸟鸣 / 赛博细雨+温暖低频 Pad / 切世界次元风扫频

export class AmbientAudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.currentWorld = 'shinkai';
    this.masterGain = null;
    this.layers = {};
    this.eventTimer = null;
  }

  initContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);

    // 预生成 3 秒无缝循环粉红噪声 Buffer
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 3;
    const pinkBuf = this.ctx.createBuffer(1, length, sampleRate);
    const data = pinkBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
      b6 = white * 0.115926;
    }
    this.pinkBuffer = pinkBuf;

    this.buildShinkaiLayer();
    this.buildGhibliLayer();
    this.buildSpiderverseLayer();
    this.applyWorldMix(this.currentWorld, 0.05);
  }

  createLoopNoise() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    src.loop = true;
    src.start();
    return src;
  }

  // 1. 新海诚海边：缓慢起伏的潮汐海浪
  buildShinkaiLayer() {
    const groupGain = this.ctx.createGain();
    groupGain.gain.value = 0;
    groupGain.connect(this.masterGain);

    const noise = this.createLoopNoise();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.7;

    // 潮汐起伏 LFO（约 7 秒一浪）
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 210;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const waveGain = this.ctx.createGain();
    waveGain.gain.value = 0.65;

    noise.connect(filter);
    filter.connect(waveGain);
    waveGain.connect(groupGain);

    this.layers.shinkai = { gain: groupGain };
  }

  // 2. 宫崎骏山谷：柔缓吹过草坡的清风
  buildGhibliLayer() {
    const groupGain = this.ctx.createGain();
    groupGain.gain.value = 0;
    groupGain.connect(this.masterGain);

    const noise = this.createLoopNoise();
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 680;
    bp.Q.value = 1.4;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.22;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain);
    lfoGain.connect(bp.frequency);
    lfo.start();

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.55;

    noise.connect(bp);
    bp.connect(windGain);
    windGain.connect(groupGain);

    this.layers.ghibli = { gain: groupGain };
  }

  // 3. 赛博异世界：细密夜雨 + 温暖梦幻 Synth Pad（Cmaj9 低频铺底）
  buildSpiderverseLayer() {
    const groupGain = this.ctx.createGain();
    groupGain.gain.value = 0;
    groupGain.connect(this.masterGain);

    // 细雨声
    const noise = this.createLoopNoise();
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 2400;
    hp.Q.value = 0.65;
    const rainGain = this.ctx.createGain();
    rainGain.gain.value = 0.26;
    noise.connect(hp);
    hp.connect(rainGain);
    rainGain.connect(groupGain);

    // 温暖梦幻低频 Synth Pad
    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 520;
    const padGain = this.ctx.createGain();
    padGain.gain.value = 0.09;
    padFilter.connect(padGain);
    padGain.connect(groupGain);

    const freqs = [130.81, 196.0, 246.94, 293.66]; // C3, G3, B3, D4
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      osc.connect(padFilter);
      osc.start();
    }

    this.layers.spiderverse = { gain: groupGain };
  }

  applyWorldMix(worldId, fadeSec = 0.8) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const [id, layer] of Object.entries(this.layers)) {
      const target = id === worldId ? 1.0 : 0.0001;
      layer.gain.gain.cancelScheduledValues(now);
      layer.gain.gain.setTargetAtTime(target, now, fadeSec * 0.35);
    }
  }

  setWorld(worldId) {
    const changed = this.currentWorld !== worldId;
    this.currentWorld = worldId;
    if (!this.enabled || !this.ctx) return;
    this.applyWorldMix(worldId, 0.85);
    if (changed) {
      this.playTransitionWhoosh();
    }
  }

  playTransitionWhoosh() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.6;
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(2100, now + 0.38);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.85);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.45, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.88);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.92);
  }

  playClickChime() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const baseFreqs = {
      shinkai: [659.25, 987.77],
      ghibli: [587.33, 880.0],
      spiderverse: [523.25, 783.99],
    };
    const notes = baseFreqs[this.currentWorld] || baseFreqs.shinkai;
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.065);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + idx * 0.065);
      g.gain.linearRampToValueAtTime(0.09, now + idx * 0.065 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.065 + 0.42);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.45);
    });
  }

  scheduleAmbientAccent() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.currentWorld === 'shinkai') {
      // 偶尔远处海滨电车平交道清脆双叮当
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.38;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1180, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.045, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0006, t + 0.48);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.5);
      }
    } else if (this.currentWorld === 'ghibli') {
      // 偶尔山谷清脆小鸟鸣叫
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2100, now);
      osc.frequency.exponentialRampToValueAtTime(2850, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(2350, now + 0.18);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.04, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 0.24);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.26);
    }
  }

  async toggle() {
    this.initContext();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.32 : 0.0001, now, 0.18);

    if (this.enabled) {
      this.applyWorldMix(this.currentWorld, 0.4);
      if (!this.eventTimer) {
        this.eventTimer = setInterval(() => this.scheduleAmbientAccent(), 5500);
      }
    } else if (this.eventTimer) {
      clearInterval(this.eventTimer);
      this.eventTimer = null;
    }
    return this.enabled;
  }
}
