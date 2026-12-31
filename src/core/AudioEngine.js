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

  /**
   * Heartbreaking cinematic elegy played during the Act III Ultimate Sacrifice:
   * - Brief ear-ringing post-impact tinnitus
   * - Slow, fading muffled heartbeat
   * - Mournful D-minor string pad progression (Dm9 -> BbMaj7 -> Gm7 -> D2 drone)
   * - Lonely weeping solo piano/bell melody notes
   */
  playTragicElegy() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. Soft cinematic ear-ringing after the fatal swat
    const ring = this.ctx.createOscillator();
    const ringGain = this.ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(2480, now);
    ringGain.gain.setValueAtTime(0.055, now);
    ringGain.gain.exponentialRampToValueAtTime(0.0008, now + 3.4);
    ring.connect(ringGain);
    ringGain.connect(this.ctx.destination);
    ring.start(now);
    ring.stop(now + 3.5);

    // 2. Mournful low-pass filtered D-minor string chords
    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(680, now);
    padFilter.frequency.linearRampToValueAtTime(340, now + 10.5);
    padFilter.connect(this.ctx.destination);

    const chords = [
      { t: 0.4, dur: 3.4, notes: [73.42, 146.83, 174.61, 220.0, 329.63] },  // Dm9
      { t: 3.5, dur: 3.4, notes: [58.27, 116.54, 174.61, 220.0, 293.66] },  // BbMaj7
      { t: 6.6, dur: 4.2, notes: [49.00, 98.00, 146.83, 174.61, 233.08] }   // Gm7 -> fading into silence
    ];

    for (const ch of chords) {
      for (const freq of ch.notes) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + ch.t);
        osc.detune.setValueAtTime((Math.random() - 0.5) * 12, now + ch.t);
        g.gain.setValueAtTime(0.0001, now + ch.t);
        g.gain.linearRampToValueAtTime(0.022, now + ch.t + 1.1);
        g.gain.exponentialRampToValueAtTime(0.0005, now + ch.t + ch.dur);
        osc.connect(g);
        g.connect(padFilter);
        osc.start(now + ch.t);
        osc.stop(now + ch.t + ch.dur + 0.15);
      }
    }

    // 3. Lonely weeping solo piano/bell melody (D natural minor)
    const melody = [
      { t: 1.0, f: 440.0, d: 2.2 },  // A4
      { t: 2.4, f: 349.23, d: 2.0 }, // F4
      { t: 3.7, f: 329.63, d: 2.1 }, // E4
      { t: 5.0, f: 293.66, d: 2.6 }, // D4
      { t: 6.8, f: 261.63, d: 2.0 }, // C4
      { t: 8.1, f: 293.66, d: 3.4 }  // D4 (final lingering note)
    ];

    for (const note of melody) {
      const osc = this.ctx.createOscillator();
      const harm = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      harm.type = 'triangle';
      osc.frequency.setValueAtTime(note.f, now + note.t);
      harm.frequency.setValueAtTime(note.f * 2.0, now + note.t);

      g.gain.setValueAtTime(0.0001, now + note.t);
      g.gain.linearRampToValueAtTime(0.068, now + note.t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0006, now + note.t + note.d);

      osc.connect(g);
      harm.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now + note.t);
      harm.start(now + note.t);
      osc.stop(now + note.t + note.d + 0.1);
      harm.stop(now + note.t + note.d + 0.1);
    }

    // 4. Two final fading heartbeats
    [0.5, 1.9].forEach((offset, idx) => {
      const hb = this.ctx.createOscillator();
      const hg = this.ctx.createGain();
      hb.type = 'sine';
      hb.frequency.setValueAtTime(58, now + offset);
      hb.frequency.exponentialRampToValueAtTime(28, now + offset + 0.25);
      hg.gain.setValueAtTime(idx === 0 ? 0.18 : 0.09, now + offset);
      hg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.3);
      hb.connect(hg);
      hg.connect(this.ctx.destination);
      hb.start(now + offset);
      hb.stop(now + offset + 0.32);
    });
  }
}
