export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.wingOsc1 = null;
    this.wingOsc2 = null;
    this.wingGain = null;
    this.shrineOsc = null;
    this.shrineGain = null;
    this.heartbeatTimer = 0;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.initialized = true;

      // Mosquito wing-buzz synth (dual detuned sawtooth/triangle through bandpass)
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 620;
      filter.Q.value = 2.6;

      this.wingGain = this.ctx.createGain();
      this.wingGain.gain.value = 0.0;

      this.wingOsc1 = this.ctx.createOscillator();
      this.wingOsc1.type = 'sawtooth';
      this.wingOsc1.frequency.value = 460;

      this.wingOsc2 = this.ctx.createOscillator();
      this.wingOsc2.type = 'triangle';
      this.wingOsc2.frequency.value = 924;

      this.wingOsc1.connect(filter);
      this.wingOsc2.connect(filter);
      filter.connect(this.wingGain);
      this.wingGain.connect(this.ctx.destination);

      this.wingOsc1.start();
      this.wingOsc2.start();

      // Atmospheric shrine / dark drone
      this.shrineGain = this.ctx.createGain();
      this.shrineGain.gain.value = 0.0;

      this.shrineOsc = this.ctx.createOscillator();
      this.shrineOsc.type = 'sine';
      this.shrineOsc.frequency.value = 73.4; // D2 ominous drone
      this.shrineOsc.connect(this.shrineGain);
      this.shrineGain.connect(this.ctx.destination);
      this.shrineOsc.start();
    } catch {
      this.initialized = false;
    }
  }

  update(dt, { speed, isDashing, isLanded, timeScale, act, alertLevel }) {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const targetGain = isLanded ? 0.003 : (0.018 + Math.min(speed * 0.005, 0.025) + (isDashing ? 0.015 : 0));
    const baseFreq = (430 + speed * 26 + (isDashing ? 110 : 0)) * (0.45 + 0.55 * timeScale);

    this.wingGain.gain.setTargetAtTime(targetGain, now, 0.06);
    this.wingOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.wingOsc2.frequency.setTargetAtTime(baseFreq * 2.01, now, 0.05);

    const droneLevel = act === 2 ? 0.045 : (act === 3 ? 0.032 + alertLevel * 0.025 : 0.012);
    this.shrineGain.gain.setTargetAtTime(droneLevel, now, 0.35);

    // Slow-motion or high-alert heartbeat pulse
    if (timeScale < 0.6 || alertLevel > 0.65) {
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        this.playHeartbeat();
        this.heartbeatTimer = timeScale < 0.6 ? 0.9 : 0.58;
      }
    }
  }

  playHeartbeat() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(64, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playSwatImpact() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.22;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.exp(-i / (bufferSize * 0.16));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.2);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  playPathogenChime() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    [220, 329.63, 440, 659.25].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.08, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 1.1);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 1.2);
    });
  }
}
