// Tiny synthesized sounds: no audio files, every effect is an oscillator.
// The context only starts after the player's first key or click.
const AudioFX = {
  ctx: null,
  muted: false,
  ensure() {
    if (this.ctx) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    } catch (e) {
      this.ctx = null;
    }
  },
  tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },
  pickup() { this.tone(660, 0.09, 'triangle', 0.07, 990); },
  chop() { this.tone(180, 0.08, 'square', 0.05, 90); },
  craft() {
    this.tone(523, 0.1, 'triangle', 0.08);
    setTimeout(() => this.tone(784, 0.14, 'triangle', 0.08), 90);
  },
  eat() { this.tone(440, 0.07, 'sine', 0.06, 620); },
  hit() { this.tone(140, 0.12, 'sawtooth', 0.09, 70); },
  hurt() { this.tone(220, 0.2, 'sawtooth', 0.1, 110); },
  wolfDie() { this.tone(320, 0.25, 'square', 0.06, 60); },
  howl() { this.tone(500, 0.7, 'sine', 0.045, 720); },
  dawn() {
    this.tone(392, 0.25, 'triangle', 0.06);
    setTimeout(() => this.tone(523, 0.3, 'triangle', 0.06), 160);
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.08), i * 140));
  },
};
