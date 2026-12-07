/* Full-screen pixel-particle layer: tap bursts, cursor trail, confetti.
   The animation loop only runs while particles are alive. */

const COLORS = ['#ff3da6', '#F5E611', '#35c8f0', '#F5A80C', '#F5F2F7'];

export class Fx {
  constructor(canvas) {
    this.c = canvas;
    this.x = canvas.getContext('2d');
    this.p = [];
    this.raf = 0;
    this.tick = this.tick.bind(this);
    this.resize();
    addEventListener('resize', () => this.resize(), { passive: true });
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = innerWidth;
    this.h = innerHeight;
    this.c.width = Math.round(this.w * dpr);
    this.c.height = Math.round(this.h * dpr);
    this.x.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  add(part) {
    if (this.p.length > 900) this.p.shift();
    this.p.push(part);
    if (!this.raf) this.raf = requestAnimationFrame(this.tick);
  }

  burst(x, y, { n = 10, colors = COLORS, speed = 4, size = 5, gravity = 0.28, life = 34 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.add({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4,
        g: gravity, s: Math.max(2, Math.round(size * (0.5 + Math.random() * 0.8))),
        life, max: life, c: colors[(Math.random() * colors.length) | 0],
      });
    }
  }

  trail(x, y) {
    this.add({
      x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 0.6, vy: 0.4 + Math.random() * 0.6, g: 0.02,
      s: Math.random() < 0.3 ? 4 : 2, life: 22, max: 22, c: COLORS[(Math.random() * COLORS.length) | 0],
    });
  }

  confetti(n = 110) {
    for (let i = 0; i < n; i++) {
      this.add({
        x: Math.random() * this.w, y: -20 - Math.random() * this.h * 0.4,
        vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4, g: 0.05,
        s: 4 + ((Math.random() * 3) | 0) * 2, life: 150, max: 150,
        c: COLORS[(Math.random() * COLORS.length) | 0],
      });
    }
  }

  /** A pixel firework: a ring of sparks that hangs in the air and drifts down. */
  firework(x, y, colors = COLORS) {
    const n = 44;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.12;
      const v = 3 + Math.random() * 3.4;
      this.add({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.06, drag: 0.965,
        s: Math.random() < 0.3 ? 5 : 3, life: 52 + ((Math.random() * 22) | 0), max: 74,
        c: colors[i % colors.length],
      });
    }
    this.burst(x, y, { n: 8, colors: ['#ffffff'], speed: 1.6, size: 6, gravity: 0.02, life: 16 });
  }

  tick() {
    const { x: ctx, p } = this;
    ctx.clearRect(0, 0, this.w, this.h);
    for (let i = p.length - 1; i >= 0; i--) {
      const q = p[i];
      if (q.drag) { q.vx *= q.drag; q.vy *= q.drag; }
      q.vy += q.g; q.x += q.vx; q.y += q.vy; q.life--;
      if (q.life <= 0 || q.y > this.h + 30) { p.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, (q.life / q.max) * 1.6);
      ctx.fillStyle = q.c;
      ctx.fillRect(Math.round(q.x), Math.round(q.y), q.s, q.s);
    }
    ctx.globalAlpha = 1;
    this.raf = p.length ? requestAnimationFrame(this.tick) : 0;
  }
}
