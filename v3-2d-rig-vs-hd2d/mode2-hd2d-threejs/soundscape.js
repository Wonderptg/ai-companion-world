/**
 * 纯代码 Web Audio 空间声场引擎（零外部音频文件）
 * - room: 柔和夏日蝉鸣底噪 + 周期性清脆玻璃风铃泛音
 * - sea: 温柔海浪拍岸滤噪 + 远方柔和电车低鸣
 * - bridge: 空灵星海合成器铺底 + 踩亮悬浮石阶触发五声音阶水晶和弦音符
 */

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export class SpatialSoundscape {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.worldId = 'room';
    this.chimeTimer = 1.8;
    this.nodes = {};
  }

  _init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0;
    this.master.connect(this.ctx.destination);

    // Shared pink-ish noise buffer (3 seconds loop)
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, sr * 3, sr);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.02) * 0.85;
    }

    // 1. Room bed: soft summer cicada chorus (bandpass ~4.4kHz + slow shimmer)
    const roomGain = this.ctx.createGain();
    roomGain.gain.value = 0;
    roomGain.connect(this.master);

    const cicadaSrc = this.ctx.createBufferSource();
    cicadaSrc.buffer = buf;
    cicadaSrc.loop = true;
    const cicadaBP = this.ctx.createBiquadFilter();
    cicadaBP.type = 'bandpass';
    cicadaBP.frequency.value = 4350;
    cicadaBP.Q.value = 4.2;
    const cicadaAmp = this.ctx.createGain();
    cicadaAmp.gain.value = 0.045;
    const cicadaLFO = this.ctx.createOscillator();
    cicadaLFO.frequency.value = 6.5;
    const cicadaLFOGain = this.ctx.createGain();
    cicadaLFOGain.gain.value = 0.015;
    cicadaLFO.connect(cicadaLFOGain);
    cicadaLFOGain.connect(cicadaAmp.gain);
    cicadaSrc.connect(cicadaBP);
    cicadaBP.connect(cicadaAmp);
    cicadaAmp.connect(roomGain);
    cicadaSrc.start();
    cicadaLFO.start();

    // 2. Sea bed: gentle rolling shallow waves + soft distant train hum
    const seaGain = this.ctx.createGain();
    seaGain.gain.value = 0;
    seaGain.connect(this.master);

    const waveSrc = this.ctx.createBufferSource();
    waveSrc.buffer = buf;
    waveSrc.loop = true;
    const waveLP = this.ctx.createBiquadFilter();
    waveLP.type = 'lowpass';
    waveLP.frequency.value = 420;
    const waveLFO = this.ctx.createOscillator();
    waveLFO.frequency.value = 0.14;
    const waveLFOGain = this.ctx.createGain();
    waveLFOGain.gain.value = 240;
    waveLFO.connect(waveLFOGain);
    waveLFOGain.connect(waveLP.frequency);
    const waveAmp = this.ctx.createGain();
    waveAmp.gain.value = 0.22;
    waveSrc.connect(waveLP);
    waveLP.connect(waveAmp);
    waveAmp.connect(seaGain);
    waveSrc.start();
    waveLFO.start();

    // Soft nostalgic train low hum
    for (const freq of [110, 164.8]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 280;
      const g = this.ctx.createGain();
      g.gain.value = 0.022;
      osc.connect(lp);
      lp.connect(g);
      g.connect(seaGain);
      osc.start();
    }

    // 3. Bridge bed: ethereal cosmic pad (Cmaj9 gentle drone)
    const bridgeGain = this.ctx.createGain();
    bridgeGain.gain.value = 0;
    bridgeGain.connect(this.master);

    const padLP = this.ctx.createBiquadFilter();
    padLP.type = 'lowpass';
    padLP.frequency.value = 950;
    padLP.connect(bridgeGain);

    for (const freq of [261.63, 392.0, 493.88, 587.33]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.value = 0.032;
      osc.connect(g);
      g.connect(padLP);
      osc.start();
    }

    this.nodes = { roomGain, seaGain, bridgeGain };
  }

  toggle() {
    if (!this.ctx) this._init();
    if (!this.ctx) return false;
    this.enabled = !this.enabled;
    if (this.enabled && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.enabled ? 0.55 : 0.0, now, 0.18);
    this._syncWorldMix();
    if (this.enabled && this.worldId === 'room') {
      this.playWindChime();
    }
    return this.enabled;
  }

  setWorld(id) {
    this.worldId = id;
    if (this.ctx) this._syncWorldMix();
  }

  _syncWorldMix() {
    if (!this.ctx || !this.nodes.roomGain) return;
    const now = this.ctx.currentTime;
    this.nodes.roomGain.gain.setTargetAtTime(this.worldId === 'room' ? 1.0 : 0.0, now, 0.35);
    this.nodes.seaGain.gain.setTargetAtTime(this.worldId === 'sea' ? 1.0 : 0.0, now, 0.35);
    this.nodes.bridgeGain.gain.setTargetAtTime(this.worldId === 'bridge' ? 1.0 : 0.0, now, 0.35);
  }

  playWindChime() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const base = 1860 + Math.random() * 480;
    const partials = [1.0, 1.49, 2.38];
    partials.forEach((ratio, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * ratio, now);
      const amp = 0.085 / (idx + 1);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(amp, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.65 - idx * 0.35);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.8);
    });
  }

  playStepNote(stepIndex) {
    if (!this.enabled || !this.ctx || this.worldId !== 'bridge') return;
    const now = this.ctx.currentTime;
    const freq = PENTATONIC_HZ[Math.abs(stepIndex) % PENTATONIC_HZ.length];
    for (const [mult, amp, dur] of [
      [1.0, 0.11, 1.35],
      [2.0, 0.045, 0.85],
    ]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = mult === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * mult, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(amp, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
  }

  update(dt) {
    if (!this.enabled || !this.ctx) return;
    if (this.worldId === 'room') {
      this.chimeTimer -= dt;
      if (this.chimeTimer <= 0) {
        this.playWindChime();
        this.chimeTimer = 3.2 + Math.random() * 2.6;
      }
    }
  }
}
