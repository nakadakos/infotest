/* 8-bit sound effects, synthesised with WebAudio, plus the odd recorded clip
   (assets/sounds/). Sound is ON by default: the HUD speaker button turns it
   off, and that choice is remembered. Browsers keep a page silent until the
   visitor's first tap or key press, so nothing plays before that. */

const KEY = 'if26.sfx';
/** MIDI note number -> frequency in Hz (69 = A4 = 440 Hz). */
const note = m => 440 * 2 ** ((m - 69) / 12);

class Sfx {
  constructor() {
    this.ctx = null;
    this.on = false;
    /* '1' or '0' once the visitor has chosen, null while they never have */
    this.pref = null;
    try { this.pref = localStorage.getItem(KEY); } catch { /* storage blocked */ }
    this.on = this.pref !== '0';          // on unless the visitor switched it off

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

  /** Switch sound on or off and remember it. `quiet` skips the little jingle. */
  set(on, { quiet = false } = {}) {
    this.on = on;
    this.pref = on ? '1' : '0';
    try { localStorage.setItem(KEY, this.pref); } catch { /* ignore */ }
    if (on) { this.ready(); if (!quiet) this.start(); }
  }

  /** May a sound play right now? Not before the first tap or key press, and
      never once the visitor has switched sound off. */
  can(force = false) {
    return this.unlocked && (this.on || (force && this.pref !== '0'));
  }

  /* An NES-style pulse wave (12.5%, 25% or 50% duty), built once per context. */
  wave(duty) {
    this.waves ??= new Map();
    if (!this.waves.has(duty)) {
      const n = 48, re = new Float32Array(n), im = new Float32Array(n);
      for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
      this.waves.set(duty, this.ctx.createPeriodicWave(re, im));
    }
    return this.waves.get(duty);
  }

  /**
   * One note. `type` is an oscillator type or 'pulse12' / 'pulse25' / 'pulse50'.
   * `hold` keeps the note ringing instead of letting it decay straight away,
   * `vib` adds vibrato (as a fraction of the pitch) that eases in.
   */
  tone(freq, dur = 0.08, { type = 'square', vol = 0.1, to = 0, delay = 0, force = false, hold = false, vib = 0 } = {}) {
    if (!this.can(force)) return;
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (type.startsWith('pulse')) osc.setPeriodicWave(this.wave((+type.slice(5) || 25) / 100));
    else osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    if (vib) {
      const lfo = ctx.createOscillator(), depth = ctx.createGain();
      lfo.frequency.value = 6.5;
      depth.gain.setValueAtTime(0, t);
      depth.gain.linearRampToValueAtTime(freq * vib, t + Math.min(0.3, dur * 0.45));
      lfo.connect(depth).connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.05);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    if (hold) {
      gain.gain.setValueAtTime(vol, t + Math.min(0.04, dur * 0.3));
      gain.gain.linearRampToValueAtTime(vol * 0.62, t + dur * 0.8);
    }
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.out);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  /** A burst of white noise through a high-pass filter: snares, cymbals, rattles. */
  noise(dur = 0.1, { delay = 0, vol = 0.06, hp = 1000, force = false } = {}) {
    if (!this.can(force)) return;
    const ctx = this.ready();
    if (!ctx) return;
    if (!this.noiseBuf) {
      const len = ctx.sampleRate;
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = hp;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(this.out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  /**
   * A recorded sound: an audio file, played from the start (a second play
   * restarts it). Call load() early so the file is there by the first play.
   * Recordings are mixed much louder than the synthesised sounds, hence the
   * low default volume. Returns false if it stayed silent.
   */
  clip(url, { vol = 0.45, force = false } = {}) {
    const audio = this.load(url);
    if (!this.can(force)) return false;
    audio.volume = vol;
    audio.currentTime = 0;
    audio.play().catch(() => {});
    return true;
  }
  load(url) {
    this.clips ??= new Map();
    if (!this.clips.has(url)) {
      const audio = new Audio(url);
      audio.preload = 'auto';
      this.clips.set(url, audio);
    }
    return this.clips.get(url);
  }

  seq(notes, step = 0.07, opts = {}) {
    notes.forEach((f, i) => f && this.tone(f, step * 1.6, { ...opts, delay: (opts.delay || 0) + i * step }));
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
  /* a tough brick that cracks instead of breaking */
  clank()   { this.tone(300, 0.06, { type: 'pulse12', vol: 0.07, to: 240 }); this.noise(0.04, { hp: 3000, vol: 0.03 }); }
  powerup() { this.seq([587, 784, 988, 1175], 0.045, { vol: 0.08 }); }
  life()    { this.seq([659, 784, 1319, 1047, 1175, 1568], 0.055, { vol: 0.075 }); }
  fire()    { this.tone(240, 0.08, { type: 'sawtooth', to: 95, vol: 0.07 }); }
  squash() { this.tone(520, 0.09, { to: 110, vol: 0.09 }); }
  /* a golden bug: a bright little run up */
  gold()   { this.seq([1047, 1319, 1568, 2093], 0.04, { vol: 0.07, type: 'pulse25' }); }
  /* tapped thin air: a soft dull thud, so a miss is felt but not punished */
  miss()   { this.tone(140, 0.05, { type: 'triangle', vol: 0.05, to: 90 }); }
  /* the rubber duck: quack quack, then the "debug everything" sweep */
  quack() {
    this.tone(440, 0.11, { type: 'sawtooth', to: 300, vol: 0.06 });
    this.tone(400, 0.1, { type: 'sawtooth', to: 270, vol: 0.055, delay: 0.13 });
    this.tone(220, 0.45, { type: 'pulse25', to: 1760, vol: 0.05, delay: 0.24 });
  }
  hurt()   { this.tone(180, 0.22, { type: 'sawtooth', to: 70, vol: 0.09 }); }
  error()  { this.tone(150, 0.16, { type: 'sawtooth', vol: 0.07 }); this.tone(110, 0.2, { type: 'sawtooth', vol: 0.07, delay: 0.12 }); }
  win()    { this.seq([523, 659, 784, 659, 784, 1047, 0, 1319], 0.09, { vol: 0.08 }); }
  /* the clock in the last five seconds */
  tick()   { this.tone(1568, 0.03, { type: 'pulse12', vol: 0.045 }); }
  /* 3, 2, 1 ... GO */
  count(n) {
    if (n > 0) this.tone(523, 0.12, { type: 'pulse25', vol: 0.075 });
    else this.tone(1047, 0.36, { type: 'pulse25', vol: 0.085, hold: true });
  }
  pause()  { this.seq([784, 523], 0.06, { vol: 0.06, type: 'pulse25' }); }
  resume() { this.seq([523, 784], 0.06, { vol: 0.06, type: 'pulse25' }); }
  /* a coin dropping into a cabinet's slot: a bright clink and a rattle */
  clink(delay = 0, force = false) {
    this.tone(2093, 0.05, { type: 'triangle', vol: 0.08, delay, force });
    this.tone(2794, 0.09, { type: 'triangle', vol: 0.05, delay: delay + 0.045, force });
    this.noise(0.06, { hp: 5000, vol: 0.035, delay: delay + 0.02, force });
  }
  /* a cartridge seating in the Hall of Fame console: a soft thock and a
     faint latch tick, then the console's two-note hello. All triangle waves,
     so nothing buzzes */
  cartIn() {
    this.tone(300, 0.09, { type: 'triangle', to: 110, vol: 0.16 });
    this.tone(1800, 0.014, { type: 'triangle', vol: 0.025 });
    this.seq([784, 1175], 0.08, { type: 'triangle', vol: 0.035, delay: 0.16 });
  }
  /* the cabinet waking up once every coin is in */
  boot(delay = 0, force = false) {
    this.tone(110, 0.5, { type: 'pulse50', to: 880, vol: 0.05, delay, force });
    this.seq([523, 659, 784, 1047, 1568], 0.055, { vol: 0.07, type: 'pulse25', delay: delay + 0.42, force });
  }
  /* between Brick Blast levels */
  clear()  { this.seq([659, 784, 1047, 1319, 0, 1568], 0.075, { vol: 0.08, type: 'pulse25' }); }

  /**
   * The victory fanfare, for collecting every coin on the site (and for beating
   * Brick Blast). An original tune in the old 8-bit "course clear" style: a
   * rising C major run up to a held high C, then an answer that steps down
   * over F and G and lands back on C with vibrato and a cymbal.
   * About three seconds. Notes are scheduled on the audio clock, so call it
   * straight from the tap that earned it. Returns false if it stayed silent.
   */
  fanfare({ delay = 0.08, force = true } = {}) {
    if (!this.can(force)) return false;
    const ctx = this.ready();
    if (!ctx) return false;
    const S = 0.11;                                   // one sixteenth note, ~136 bpm
    const at = beat => delay + beat * S;
    const voice = (part, opts) => part.forEach(([beat, midi, len, vib = 0]) =>
      this.tone(note(midi), len * S * 0.96, { ...opts, vib, delay: at(beat), force }));

    // [beat, MIDI note, length in sixteenths, vibrato]
    voice([
      [0, 67, 1], [1, 72, 1], [2, 76, 1], [3, 79, 2], [5, 76, 1], [6, 79, 1], [7, 84, 4.5],
      [12, 81, 1], [13, 79, 1], [14, 77, 1], [15, 76, 1], [16, 74, 1], [17, 76, 1], [18, 79, 1],
      [19, 84, 9, 0.018],
    ], { type: 'pulse25', vol: 0.085, hold: true });
    voice([[7, 76, 4.5], [12, 72, 4], [16, 71, 3], [19, 76, 9], [19, 79, 9]],
      { type: 'pulse50', vol: 0.032, hold: true });
    voice([[0, 48, 3], [3, 55, 4], [7, 48, 4.5], [12, 53, 4], [16, 55, 3], [19, 48, 9], [19, 36, 9]],
      { type: 'triangle', vol: 0.15, hold: true });

    // drums: a sine "kick" that drops in pitch, noise snares, a cymbal on the last chord
    for (const b of [0, 7, 12, 16, 19]) this.tone(150, 0.13, { type: 'sine', to: 42, vol: 0.2, delay: at(b), force });
    for (const b of [3, 10, 14, 18]) this.noise(0.09, { hp: 1800, vol: 0.05, delay: at(b), force });
    this.noise(0.8, { hp: 6000, vol: 0.04, delay: at(19), force });
    // and a little sparkle as it rings out
    [84, 88, 91, 96].forEach((m, i) => this.tone(note(m), 0.12, { type: 'triangle', vol: 0.045, delay: at(25 + i * 0.5), force }));
    return true;
  }
}

export const sfx = new Sfx();

/** Tiny haptic tick on phones that support it. */
export function buzz(ms = 10) {
  // browsers refuse (and log a warning) if the visitor hasn't touched the page yet
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try { navigator.vibrate?.(ms); } catch { /* not allowed */ }
}
