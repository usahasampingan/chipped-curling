// Tiny WebAudio rink sounds, all synthesized: granite clack scaled by
// impact, broom scrub while sweeping, a soft chime when a stone stops in
// the house. No audio files, starts on first input, M mutes.
export class RinkSound {
  constructor() { this.ctx = null; this.muted = false; this.sweepNode = null; }
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
  }
  toggleMute() { this.muted = !this.muted; if (this.muted) this.sweep(false); return this.muted; }
  clack(impact) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620 + Math.min(500, impact * 2), t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.09);
    gain.gain.setValueAtTime(Math.min(0.5, 0.08 + impact / 500), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.16);
  }
  chime() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [880, 1318].forEach((f, i) => {
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = f;
      gain.gain.setValueAtTime(0.12, t + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.35);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t + i * 0.09); osc.stop(t + i * 0.09 + 0.4);
    });
  }
  sweep(on) {
    if (!this.ctx || this.muted) on = false;
    if (on && !this.sweepNode) {
      const len = this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.35;
      const src = this.ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
      const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 2400;
      const gain = this.ctx.createGain(); gain.gain.value = 0.05;
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start();
      this.sweepNode = { src, gain };
    } else if (!on && this.sweepNode) {
      try { this.sweepNode.src.stop(); } catch { /* already stopped */ }
      this.sweepNode = null;
    }
  }
}
