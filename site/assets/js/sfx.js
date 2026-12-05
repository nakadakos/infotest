/* 8-bit sound effects, synthesised with WebAudio — no audio files.
   Sound is OFF until the visitor turns it on with the HUD speaker button. */

const KEY = 'if26.sfx';

class Sfx {
  constructor() {
    this.ctx = null;
    this.on = false;
    try { this.on = localStorage.getItem(KEY) === '1'; } catch { /* storage blocked */ }

    // Browsers only allow audio after a real tap/key press. Until then we drop
    // sounds instead of queueing them (queued notes would all fire at once).
    this.unlocked = false;
    const unlock = () => {
      this.unlocked = true;
      if (this.on) this.ready();
      removeEventListener('pointerdown', unlock, true);
      removeEventListener('keydown', unlock, true);
    };
    addEventListener('pointerdown', unlock, true);
    addEventListener('keydown', unlock, true);
  }

  ready() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0.55;
      this.out.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  set(on) {
    this.on = on;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* ignore */ }
    if (on) { this.ready(); this.start(); }
  }

  tone(freq, dur = 0.08, { type = 'square', vol = 0.1, to = 0, delay = 0 } = {}) {
    if (!this.on || !this.unlocked) return;
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.out);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  seq(notes, step = 0.07, opts = {}) {
    notes.forEach((f, i) => f && this.tone(f, step * 1.6, { ...opts, delay: i * step }));
  }

  blip()   { this.tone(740, 0.045, { vol: 0.05 }); }
  type()   { this.tone(1100 + Math.random() * 300, 0.018, { vol: 0.03 }); }
  select() { this.seq([523, 784], 0.05, { vol: 0.07 }); }
  coin()   { this.seq([1319, 1760], 0.07, { vol: 0.08 }); this.tone(1760, 0.3, { vol: 0.05, delay: 0.14 }); }
  stage()  { this.seq([392, 523, 659], 0.06, { vol: 0.06, type: 'triangle' }); }
  start()  { this.seq([523, 659, 784, 1047], 0.075, { vol: 0.08 }); }
  power()  { this.seq([523, 659, 784, 1047, 1319, 1568, 2093], 0.06, { vol: 0.08 }); }
  paddle() { this.tone(360, 0.055, { to: 520, vol: 0.08 }); }
  wall()   { this.tone(620, 0.03, { type: 'triangle', vol: 0.045 }); }
  brick(streak = 0) {
    const scale = [440, 494, 554, 659, 740, 880, 988, 1109, 1319];
    const f = scale[Math.min(Math.max(0, streak - 1), scale.length - 1)];
    this.tone(f, 0.075, { vol: 0.085, to: f * 1.18 });
  }
  powerup() { this.seq([587, 784, 988, 1175], 0.045, { vol: 0.08 }); }
  life()    { this.seq([659, 784, 1319, 1047, 1175, 1568], 0.055, { vol: 0.075 }); }
  fire()    { this.tone(240, 0.08, { type: 'sawtooth', to: 95, vol: 0.07 }); }
  squash() { this.tone(520, 0.09, { to: 110, vol: 0.09 }); }
  hurt()   { this.tone(180, 0.22, { type: 'sawtooth', to: 70, vol: 0.09 }); }
  error()  { this.tone(150, 0.16, { type: 'sawtooth', vol: 0.07 }); this.tone(110, 0.2, { type: 'sawtooth', vol: 0.07, delay: 0.12 }); }
  win()    { this.seq([523, 659, 784, 659, 784, 1047, 0, 1319], 0.09, { vol: 0.08 }); }
}

export const sfx = new Sfx();

/** Tiny haptic tick on phones that support it. */
export function buzz(ms = 10) {
  // browsers refuse (and log a warning) if the visitor hasn't touched the page yet
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try { navigator.vibrate?.(ms); } catch { /* not allowed */ }
}
