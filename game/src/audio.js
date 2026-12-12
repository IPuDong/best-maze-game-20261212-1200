// Synthesised sound: every effect is an oscillator, so the game ships
// with no audio files and still answers every step, star and scare.

export class LanternAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientNodes = null;
  }

  // Browsers only allow sound after a gesture, so the context is born
  // on the first key press or click rather than at page load.
  wake() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startAmbient();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, seconds, options) {
    if (!this.ctx || this.muted) return;
    const opts = options || {};
    const t0 = this.ctx.currentTime + (opts.delay || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = opts.type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(opts.slideTo, t0 + seconds);
    const peak = opts.volume || 0.16;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  noise(seconds, options) {
    if (!this.ctx || this.muted) return;
    const opts = options || {};
    const t0 = this.ctx.currentTime + (opts.delay || 0);
    const frames = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, frames, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = opts.cutoff || 900;
    const gain = this.ctx.createGain();
    gain.gain.value = opts.volume || 0.12;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t0);
  }

  startAmbient() {
    if (!this.ctx || this.ambientNodes) return;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.035;
    const low = this.ctx.createOscillator();
    low.type = "sine";
    low.frequency.value = 55;
    const fifth = this.ctx.createOscillator();
    fifth.type = "triangle";
    fifth.frequency.value = 82.4;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.016;
    lfo.connect(lfoGain).connect(gain.gain);
    low.connect(gain);
    fifth.connect(gain);
    gain.connect(this.master);
    low.start();
    fifth.start();
    lfo.start();
    this.ambientNodes = { low, fifth, lfo, gain };
  }

  step(sprinting) {
    this.noise(0.05, { cutoff: sprinting ? 1400 : 800, volume: 0.045 });
  }

  bump() {
    this.tone(92, 0.09, { type: "triangle", volume: 0.1, slideTo: 64 });
  }

  star() {
    this.tone(1318, 0.16, { volume: 0.11 });
    this.tone(1760, 0.22, { delay: 0.06, volume: 0.09 });
  }

  oil() {
    this.tone(520, 0.18, { type: "triangle", volume: 0.12, slideTo: 780 });
  }

  key() {
    [784, 988, 1175, 1568].forEach((freq, i) =>
      this.tone(freq, 0.24, { delay: i * 0.07, volume: 0.11 }),
    );
  }

  compass() {
    this.tone(659, 0.3, { volume: 0.1 });
    this.tone(988, 0.42, { delay: 0.1, volume: 0.09 });
  }

  trap() {
    this.noise(0.22, { cutoff: 500, volume: 0.2 });
    this.tone(70, 0.3, { type: "triangle", volume: 0.16, slideTo: 45 });
  }

  portal() {
    this.tone(392, 0.45, { volume: 0.11, slideTo: 1175 });
    this.tone(1175, 0.4, { delay: 0.18, volume: 0.08, slideTo: 587 });
  }

  wardenHit() {
    this.tone(220, 0.4, { type: "sawtooth", volume: 0.1, slideTo: 110 });
    this.noise(0.3, { cutoff: 700, volume: 0.14 });
  }

  lockedGate() {
    this.tone(196, 0.16, { type: "square", volume: 0.05 });
    this.tone(185, 0.2, { delay: 0.12, type: "square", volume: 0.05 });
  }

  gateOpen() {
    [523, 659, 784, 1047].forEach((freq, i) =>
      this.tone(freq, 0.5, { delay: i * 0.11, type: "triangle", volume: 0.12 }),
    );
  }

  levelClear() {
    [587, 740, 880, 1175, 1479].forEach((freq, i) =>
      this.tone(freq, 0.55, { delay: i * 0.12, volume: 0.11 }),
    );
  }

  victory() {
    [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((freq, i) =>
      this.tone(freq, 0.7, { delay: i * 0.16, type: "triangle", volume: 0.12 }),
    );
  }
}
