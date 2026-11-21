/* The hero backdrop: pixel stars, a neon skyline and an endless synthwave
   grid rushing toward the player. Plain Canvas 2D, tuned for phones. */

const PINK = [255, 61, 166];
const STAR_TINTS = ['#F5F2F7', '#F5F2F7', '#F5F2F7', '#9fe8ff', '#ffb3e0', '#F5E611'];
const DUST_TINTS = ['#ff3da6', '#F5E611', '#35c8f0', '#b78bff', '#F5A80C'];
const rand = (a, b) => a + Math.random() * (b - a);

export class HeroScene {
  constructor(canvas, { reduced = false } = {}) {
    this.c = canvas;
    this.x = canvas.getContext('2d');
    this.reduced = reduced;
    this.t = 0; this.last = 0; this.phase = 0;
    this.px = 0; this.py = 0; this.tx = 0; this.ty = 0;   // pointer / tilt parallax
    this.scroll = 0;                                       // 0..1 as the hero scrolls away
    this.power = false;                                    // star-power easter egg
    this.visible = true;
    this.raf = 0;
    this.comet = null; this.nextComet = 2.5;
    this.loop = this.loop.bind(this);

    new ResizeObserver(() => this.resize()).observe(canvas);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.toggle(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => this.toggle());
    this.resize();
  }

  pointer(nx, ny) { this.tx = nx; this.ty = ny; }

  /** Pin the horizon to a y position (CSS px from the top of the canvas),
      so the page can line it up with the hero copy. */
  setHorizon(y) {
    if (Math.abs((this.pin ?? -1) - y) < 1) return;
    this.pin = y;
    if (this.w) { this.build(); if (!this.raf) this.draw(0); }
  }

  resize() {
    const w = this.c.clientWidth, h = this.c.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, w * h > 900000 ? 1.5 : 2);
    this.w = w; this.h = h;
    this.c.width = Math.round(w * dpr);
    this.c.height = Math.round(h * dpr);
    this.x.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.build();
    if (this.reduced || !this.raf) this.draw(0);
    this.toggle();
  }

  build() {
    const { w, h } = this;
    const portrait = w < h;
    this.hy = Math.round(this.pin ? Math.min(h * 0.86, Math.max(h * 0.3, this.pin)) : h * (portrait ? 0.62 : 0.68));

    const n = Math.max(50, Math.min(230, Math.round((w * this.hy) / 4300)));
    this.stars = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * this.hy * 0.97,
      s: Math.random() < 0.8 ? 1 : 2, big: Math.random() < 0.07,
      ph: Math.random() * 6.28, sp: rand(0.6, 2.6), z: rand(0.2, 1),
      c: STAR_TINTS[(Math.random() * STAR_TINTS.length) | 0],
    }));

    // The skyline dips in the middle, so the towers frame the tagline instead of crowding it.
    const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const skyline = (minH, maxH, minW, maxW) => {
      const out = [];
      for (let x = -20; x < w + 20;) {
        const bw = Math.round(rand(minW, maxW) / 2) * 2;
        const dip = 0.28 + 0.72 * smooth(0.12, 0.4, Math.abs(x + bw / 2 - w / 2) / w);
        const bh = Math.max(4, Math.round((rand(minH, maxH) * dip) / 2) * 2);
        const lights = [];
        for (let i = 0; i < (bw * bh) / 150; i++) {
          lights.push({ x: 2 + Math.floor(rand(0, (bw - 4) / 4)) * 4, y: 3 + Math.floor(rand(0, (bh - 4) / 5)) * 5, ph: rand(0, 6.28), sp: rand(0.2, 1.2), c: Math.random() < 0.6 ? '#F5E611' : '#35c8f0' });
        }
        out.push({ x, w: bw, h: bh, lights });
        x += bw + (Math.random() < 0.25 ? Math.round(rand(2, 10)) : 0);
      }
      return out;
    };
    // phones get a low skyline so it never crowds the copy sitting on the horizon
    const k = portrait ? 0.62 : 1.5;
    this.back = skyline(10 * k, 46 * k, 12, 30);
    this.front = skyline(4 * k, 24 * k, 14, 40);

    this.dust = Array.from({ length: portrait ? 16 : 28 }, () => this.newDust(true));
  }

  newDust(anywhere) {
    const { w, h, hy } = this;
    return {
      x: Math.random() * w,
      y: anywhere ? rand(hy * 0.3, h) : h + 10,
      s: 2 + ((Math.random() * 4) | 0) * 2,
      vy: -rand(8, 26), a: rand(0.12, 0.5),
      c: DUST_TINTS[(Math.random() * DUST_TINTS.length) | 0],
    };
  }

  toggle() {
    const run = this.visible && !document.hidden && !this.reduced && !!this.stars;
    if (run && !this.raf) { this.last = 0; this.raf = requestAnimationFrame(this.loop); }
    if (!run && this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
  }

  loop(now) {
    this.raf = requestAnimationFrame(this.loop);     // queue first: one bad frame can't stall the scene
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0.016;
    this.last = now;
    this.draw(dt);
  }

  draw(dt) {
    if (!this.stars) return;                          // not laid out yet
    const { x: ctx, w, h } = this;
    this.t += dt;
    const t = this.t;
    this.px += (this.tx - this.px) * Math.min(1, dt * 4);
    this.py += (this.ty - this.py) * Math.min(1, dt * 4);
    const speed = 1 + this.scroll * 2.5 + (this.power ? 5 : 0);
    const hy = this.hy + this.py * 6;
    const vx = w / 2 + this.px * w * 0.06;
    const line = this.power ? hsl((t * 260) % 360) : PINK;
    const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

    ctx.clearRect(0, 0, w, h);

    /* stars */
    for (const s of this.stars) {
      const a = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      ctx.globalAlpha = a * (s.y > hy * 0.8 ? 0.45 : 1);
      ctx.fillStyle = s.c;
      const sx = Math.round(s.x - this.px * 14 * s.z), sy = Math.round(s.y - this.py * 6 * s.z);
      ctx.fillRect(sx, sy, s.s, s.s);
      if (s.big) { ctx.fillRect(sx - 2, sy, s.s + 4, s.s); ctx.fillRect(sx, sy - 2, s.s, s.s + 4); }
    }
    ctx.globalAlpha = 1;

    /* comet */
    this.nextComet -= dt;
    if (!this.comet && this.nextComet <= 0) {
      this.comet = { x: rand(w * 0.1, w * 0.9), y: rand(0, hy * 0.35), vx: rand(160, 260) * (Math.random() < 0.5 ? -1 : 1), vy: rand(60, 110), life: 1 };
      this.nextComet = rand(4, 9);
    }
    if (this.comet) {
      const c = this.comet;
      c.x += c.vx * dt; c.y += c.vy * dt; c.life -= dt * 0.9;
      for (let i = 0; i < 9; i++) {
        ctx.globalAlpha = Math.max(0, c.life) * (1 - i / 9);
        ctx.fillStyle = i < 2 ? '#ffffff' : '#9fe8ff';
        ctx.fillRect(Math.round(c.x - c.vx * 0.012 * i), Math.round(c.y - c.vy * 0.012 * i), i < 2 ? 3 : 2, i < 2 ? 3 : 2);
      }
      ctx.globalAlpha = 1;
      if (c.life <= 0 || c.y > hy) this.comet = null;
    }

    /* horizon glow (a squashed radial gradient) */
    const R = Math.max(w, h) * 0.8;
    const glow = ctx.createRadialGradient(vx, hy, 0, vx, hy, R);
    glow.addColorStop(0, rgba(line, 0.62));
    glow.addColorStop(0.3, 'rgba(120,32,140,.26)');
    glow.addColorStop(1, 'rgba(23,6,48,0)');
    ctx.save();
    ctx.translate(0, hy); ctx.scale(1, 0.5); ctx.translate(0, -hy);
    ctx.fillStyle = glow;
    ctx.fillRect(0, hy - hy / 0.5, w, hy / 0.5);
    ctx.restore();

    /* skyline */
    const city = (blocks, fill, edge, shift, lit) => {
      for (const b of blocks) {
        const bx = Math.round(b.x - this.px * shift), by = Math.round(hy - b.h);
        ctx.fillStyle = fill;
        ctx.fillRect(bx, by, b.w, b.h + 2);
        ctx.fillStyle = edge;
        ctx.fillRect(bx, by, b.w, 1);
        if (!lit) continue;
        for (const l of b.lights) {
          if (Math.sin(t * l.sp + l.ph) < -0.25) continue;
          ctx.globalAlpha = 0.75;
          ctx.fillStyle = l.c;
          ctx.fillRect(bx + l.x, by + l.y, 2, 2);
        }
        ctx.globalAlpha = 1;
      }
    };
    city(this.back, '#30115a', rgba(line, 0.55), 10, false);
    city(this.front, '#1b0838', rgba(line, 0.35), 22, true);

    /* floor */
    const floor = ctx.createLinearGradient(0, hy, 0, h);
    floor.addColorStop(0, '#2a0b4a');
    floor.addColorStop(0.5, '#1b0738');
    floor.addColorStop(1, '#170630');
    ctx.fillStyle = floor;
    ctx.fillRect(0, hy, w, h - hy);

    const fade = ctx.createLinearGradient(0, hy, 0, h);
    fade.addColorStop(0, rgba(line, 0));
    fade.addColorStop(0.18, rgba(line, 0.5));
    fade.addColorStop(1, rgba(line, 0.9));

    const portrait = w < h;
    const cols = portrait ? 9 : 16;
    const spread = w / (portrait ? 3.6 : 8.5);
    const pass = (lw, alpha) => {
      ctx.lineWidth = lw; ctx.globalAlpha = alpha; ctx.strokeStyle = fade;
      ctx.beginPath();
      for (let i = -cols; i <= cols; i++) {
        ctx.moveTo(vx + i * spread * 0.05, hy);
        ctx.lineTo(vx + i * spread, h);
      }
      ctx.stroke();
    };
    pass(4, 0.14); pass(1.2, 0.9);

    this.phase = (this.phase + dt * 0.5 * speed) % 1;
    const rows = 18;
    for (let k = 1; k <= rows; k++) {
      const d = k - this.phase;
      if (d < 1) continue;
      const y = hy + (h - hy) / d;
      const a = Math.max(0.06, Math.min(1, 1.25 - d / rows)) ** 1.6;
      ctx.globalAlpha = a * 0.16; ctx.fillStyle = rgba(line, 1);
      ctx.fillRect(0, Math.round(y) - 2, w, 5);
      ctx.globalAlpha = a;
      ctx.fillRect(0, Math.round(y), w, d < 3 ? 2 : 1);
    }
    ctx.globalAlpha = 1;

    /* horizon line */
    const hl = ctx.createLinearGradient(0, 0, w, 0);
    hl.addColorStop(0, rgba(line, 0));
    hl.addColorStop(0.25, rgba(line, 0.9));
    hl.addColorStop(0.5, 'rgba(245,230,17,1)');
    hl.addColorStop(0.75, rgba(line, 0.9));
    hl.addColorStop(1, rgba(line, 0));
    ctx.fillStyle = hl;
    ctx.globalAlpha = 0.25; ctx.fillRect(0, hy - 3, w, 7);
    ctx.globalAlpha = 1; ctx.fillRect(0, hy - 1, w, 2);

    /* drifting pixel dust */
    for (let i = 0; i < this.dust.length; i++) {
      const p = this.dust[i];
      p.y += p.vy * dt * (0.6 + speed * 0.4);
      if (p.y < hy * 0.25) this.dust[i] = this.newDust(false);
      ctx.globalAlpha = p.a * Math.min(1, (p.y - hy * 0.25) / 80);
      ctx.fillStyle = p.c;
      ctx.fillRect(Math.round(p.x - this.px * 26), Math.round(p.y), p.s, p.s);
    }
    ctx.globalAlpha = 1;
  }
}

function hsl(hDeg) {
  // hsl(h, 100%, 62%) -> rgb triplet, for the rainbow star-power mode
  const h = hDeg / 60, c = 0.76, x = c * (1 - Math.abs((h % 2) - 1)), m = 0.24;
  const [r, g, b] = h < 1 ? [c, x, 0] : h < 2 ? [x, c, 0] : h < 3 ? [0, c, x] : h < 4 ? [0, x, c] : h < 5 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}
