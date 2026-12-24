/**
 * Pre-allocated GC-free Particle & Floating Score Popup Pool.
 * Zero per-frame heap allocations during intense arcade moments.
 */

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
}

interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export class ParticlePool {
  private particles: Particle[];
  private popups: FloatingText[];

  constructor(maxParticles = 96, maxPopups = 16) {
    this.particles = Array.from({ length: maxParticles }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      life: 0,
      maxLife: 0.5,
      color: '#D99B26',
      gravity: 340,
    }));

    this.popups = Array.from({ length: maxPopups }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -55,
      text: '',
      color: '#FFFBF2',
      life: 0,
      maxLife: 0.8,
    }));
  }

  burst(x: number, y: number, color: string, count = 12, speed = 150, gravity = 320): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        const angle = (Math.PI * 2 * spawned) / count + (Math.random() - 0.5) * 0.45;
        const mag = speed * (0.45 + Math.random() * 0.7);
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(angle) * mag;
        p.vy = Math.sin(angle) * mag - 40;
        p.size = 2.5 + Math.random() * 3.5;
        p.maxLife = 0.35 + Math.random() * 0.3;
        p.life = p.maxLife;
        p.color = color;
        p.gravity = gravity;
        spawned++;
      }
    }
  }

  popup(x: number, y: number, text: string, color = '#FFFBF2'): void {
    for (let i = 0; i < this.popups.length; i++) {
      const t = this.popups[i];
      if (!t.active) {
        t.active = true;
        t.x = x;
        t.y = y;
        t.vy = -52;
        t.text = text;
        t.color = color;
        t.maxLife = 0.85;
        t.life = t.maxLife;
        return;
      }
    }
  }

  update(dt: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = 0; i < this.popups.length; i++) {
      const t = this.popups[i];
      if (!t.active) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        continue;
      }
      t.y += t.vy * dt;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.font = '700 15px "JetBrains Mono", monospace';
    for (let i = 0; i < this.popups.length; i++) {
      const t = this.popups[i];
      if (!t.active) continue;
      const alpha = Math.max(0, t.life / t.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(24, 18, 15, 0.55)';
      ctx.fillText(t.text, t.x + 1, t.y + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }

    ctx.globalAlpha = 1;
  }

  clear(): void {
    for (const p of this.particles) p.active = false;
    for (const t of this.popups) t.active = false;
  }
}
