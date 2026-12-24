import type { Difficulty } from '../../data/games';
import type { SkinDefinition } from '../../data/skins';
import { createFixedLoop, setupHiDPICanvas } from '../../engine/gameLoop';
import { ParticlePool } from '../../engine/particles';
import { sfx } from '../../audio/sfx';

export const PINBALL_WIDTH = 420;
export const PINBALL_HEIGHT = 600;
const BALL_R = 9.5;
const SUBSTEPS = 4;
const ARCH_CX = 215;
const ARCH_CY = 206;
const ARCH_R = 191;

interface Bumper {
  x: number;
  y: number;
  r: number;
  pts: number;
  flash: number;
}

interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  restitution?: number;
}

export interface PinballHudState {
  score: number;
  combo: number;
  ballsLeft: number;
  inPlunger: boolean;
  status: 'playing' | 'gameover';
}

export class PinballEngine {
  private ctx: CanvasRenderingContext2D;
  private loop: ReturnType<typeof createFixedLoop>;
  private particles = new ParticlePool(96, 16);
  private difficulty: Difficulty;
  private skin: SkinDefinition;
  private onHudChange: (hud: PinballHudState) => void;

  private bx = 392;
  private by = 520;
  private vx = 0;
  private vy = 0;
  private inPlunger = true;
  private plungerPower = 0;
  private chargingPlunger = false;

  private leftPressed = false;
  private rightPressed = false;
  private leftAngle = 0.42;
  private rightAngle = Math.PI - 0.42;
  private prevLeftAngle = 0.42;
  private prevRightAngle = Math.PI - 0.42;

  private score = 0;
  private combo = 1;
  private comboTimer = 0;
  private ballsLeft = 3;
  private status: 'playing' | 'gameover' = 'playing';
  private trail: { x: number; y: number }[] = [];

  private bumpers: Bumper[] = [
    { x: 145, y: 195, r: 24, pts: 120, flash: 0 },
    { x: 245, y: 188, r: 24, pts: 120, flash: 0 },
    { x: 195, y: 268, r: 21, pts: 160, flash: 0 },
    { x: 100, y: 292, r: 16, pts: 100, flash: 0 },
    { x: 290, y: 292, r: 16, pts: 100, flash: 0 },
  ];

  private walls: Segment[] = [
    // Left gutter & rail (connects seamlessly to top arch at ARCH_CY)
    { x1: 24, y1: ARCH_CY, x2: 24, y2: 470, restitution: 0.72 },
    { x1: 24, y1: 470, x2: 112, y2: 525, restitution: 0.72 },
    // Right playfield divider (separates plunger lane)
    { x1: 368, y1: ARCH_CY, x2: 368, y2: 470, restitution: 0.72 },
    { x1: 368, y1: 470, x2: 280, y2: 525, restitution: 0.72 },
    // Plunger outer wall (connects seamlessly to top arch at ARCH_CY)
    { x1: 406, y1: ARCH_CY, x2: 406, y2: 560, restitution: 0.6 },
    // Slingshot bumpers
    { x1: 60, y1: 410, x2: 112, y2: 472, restitution: 1.15 },
    { x1: 332, y1: 410, x2: 280, y2: 472, restitution: 1.15 },
  ];

  // Flipper pivots
  private readonly leftPivot = { x: 114, y: 526, len: 74 };
  private readonly rightPivot = { x: 278, y: 526, len: 74 };

  constructor(
    canvas: HTMLCanvasElement,
    difficulty: Difficulty,
    skin: SkinDefinition,
    onHudChange: (hud: PinballHudState) => void
  ) {
    this.ctx = setupHiDPICanvas(canvas, PINBALL_WIDTH, PINBALL_HEIGHT);
    this.difficulty = difficulty;
    this.skin = skin;
    this.onHudChange = onHudChange;

    this.reset();

    this.loop = createFixedLoop({
      update: (dt) => this.update(dt),
      render: () => this.render(),
    });
  }

  start(): void {
    this.loop.start();
  }

  stop(): void {
    this.loop.stop();
  }

  reset(): void {
    this.particles.clear();
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.ballsLeft = 3;
    this.status = 'playing';
    this.leftPressed = false;
    this.rightPressed = false;
    this.resetBall();
    this.emitHud();
  }

  private resetBall(): void {
    this.bx = 387;
    this.by = 530;
    this.vx = 0;
    this.vy = 0;
    this.inPlunger = true;
    this.plungerPower = 0;
    this.chargingPlunger = false;
    this.trail = [];
  }

  setLeftFlipper(pressed: boolean): void {
    if (pressed && !this.leftPressed) sfx.flipper();
    this.leftPressed = pressed;
  }

  setRightFlipper(pressed: boolean): void {
    if (pressed && !this.rightPressed) sfx.flipper();
    this.rightPressed = pressed;
  }

  setPlungerCharge(charging: boolean): void {
    if (this.status !== 'playing' || !this.inPlunger) return;
    if (charging) {
      this.chargingPlunger = true;
    } else if (this.chargingPlunger) {
      this.launchBall();
    }
  }

  launchBall(): void {
    if (this.status !== 'playing' || !this.inPlunger) return;
    const power = Math.max(0.55, this.plungerPower);
    this.inPlunger = false;
    this.chargingPlunger = false;
    this.plungerPower = 0;
    this.vy = -(780 + power * 420);
    this.vx = -22 - Math.random() * 25;
    sfx.flipper();
    this.emitHud();
  }

  private emitHud(): void {
    this.onHudChange({
      score: this.score,
      combo: this.combo,
      ballsLeft: this.ballsLeft,
      inPlunger: this.inPlunger,
      status: this.status,
    });
  }

  private update(dt: number): void {
    this.particles.update(dt);

    for (const b of this.bumpers) {
      if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 5);
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0 && this.combo > 1) {
        this.combo = 1;
        this.emitHud();
      }
    }

    if (this.status !== 'playing') return;

    if (this.inPlunger) {
      if (this.chargingPlunger) {
        this.plungerPower = Math.min(1, this.plungerPower + dt * 1.45);
      }
      return;
    }

    const gravity = this.difficulty === 'easy' ? 620 : this.difficulty === 'medium' ? 740 : 860;
    const subDt = dt / SUBSTEPS;

    for (let step = 0; step < SUBSTEPS; step++) {
      // Smoothly swing flippers
      this.prevLeftAngle = this.leftAngle;
      this.prevRightAngle = this.rightAngle;
      const targetLeft = this.leftPressed ? -0.48 : 0.42;
      const targetRight = this.rightPressed ? Math.PI + 0.48 : Math.PI - 0.42;
      this.leftAngle += (targetLeft - this.leftAngle) * Math.min(1, subDt * 34);
      this.rightAngle += (targetRight - this.rightAngle) * Math.min(1, subDt * 34);

      this.vy += gravity * subDt;
      // Gentle air drag
      this.vx *= 0.9995;
      this.vy *= 0.9995;

      // Clamp max velocity
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > 1200) {
        this.vx = (this.vx / speed) * 1200;
        this.vy = (this.vy / speed) * 1200;
      }

      this.bx += this.vx * subDt;
      this.by += this.vy * subDt;

      // Top semicircular arch collision
      if (this.by < ARCH_CY) {
        const innerR = ARCH_R - BALL_R;
        const dx = this.bx - ARCH_CX;
        const dy = this.by - ARCH_CY;
        const dist = Math.hypot(dx, dy);
        if (dist > innerR && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          this.bx = ARCH_CX + nx * innerR;
          this.by = ARCH_CY + ny * innerR;
          const dot = this.vx * nx + this.vy * ny;
          if (dot > 0) {
            this.vx -= 1.78 * dot * nx;
            this.vy -= 1.78 * dot * ny;
          }
        }
      }

      // One-way gate keeping ball out of plunger lane once it enters main playfield
      if (this.bx < 368 && this.by < ARCH_CY + 5 && this.vx > 0 && this.bx + BALL_R > 368) {
        this.bx = 368 - BALL_R;
        this.vx = -Math.abs(this.vx) * 0.7;
      }

      // Static walls
      for (const seg of this.walls) {
        this.collideSegment(seg.x1, seg.y1, seg.x2, seg.y2, seg.restitution ?? 0.75, 0);
      }

      // Bumpers
      for (const bmp of this.bumpers) {
        const dx = this.bx - bmp.x;
        const dy = this.by - bmp.y;
        const dist = Math.hypot(dx, dy);
        const minD = bmp.r + BALL_R;
        if (dist < minD && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          this.bx = bmp.x + nx * minD;
          this.by = bmp.y + ny * minD;
          const kick = 460 + this.combo * 24;
          this.vx = nx * kick;
          this.vy = ny * kick;
          bmp.flash = 1;

          const gained = bmp.pts * this.combo;
          this.score += gained;
          this.combo = Math.min(5, this.combo + 1);
          this.comboTimer = 2.6;

          sfx.bumper(this.combo);
          this.particles.burst(bmp.x + nx * bmp.r, bmp.y + ny * bmp.r, this.skin.palette.particle, 10, 160, 120);
          this.particles.popup(bmp.x, bmp.y - bmp.r - 6, `+${gained}`, '#F5D37E');
          this.emitHud();
        }
      }

      // Flippers
      const lTipX = this.leftPivot.x + Math.cos(this.leftAngle) * this.leftPivot.len;
      const lTipY = this.leftPivot.y + Math.sin(this.leftAngle) * this.leftPivot.len;
      const lAngVel = (this.leftAngle - this.prevLeftAngle) / subDt;
      this.collideSegment(this.leftPivot.x, this.leftPivot.y, lTipX, lTipY, 0.85, lAngVel < -0.5 ? 520 : 0);

      const rTipX = this.rightPivot.x + Math.cos(this.rightAngle) * this.rightPivot.len;
      const rTipY = this.rightPivot.y + Math.sin(this.rightAngle) * this.rightPivot.len;
      const rAngVel = (this.rightAngle - this.prevRightAngle) / subDt;
      this.collideSegment(this.rightPivot.x, this.rightPivot.y, rTipX, rTipY, 0.85, rAngVel > 0.5 ? 520 : 0);
    }

    // Ball trail
    this.trail.push({ x: this.bx, y: this.by });
    if (this.trail.length > 9) this.trail.shift();

    // Drain check
    if (this.by > PINBALL_HEIGHT + 24) {
      this.ballsLeft -= 1;
      this.combo = 1;
      if (this.ballsLeft <= 0) {
        this.status = 'gameover';
        sfx.gameOver();
      } else {
        sfx.stackTopple();
        this.resetBall();
      }
      this.emitHud();
    }
  }

  private collideSegment(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    restitution: number,
    flipperBoost: number
  ): void {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 0.0001) return;
    const t = Math.max(0, Math.min(1, ((this.bx - x1) * dx + (this.by - y1) * dy) / lenSq));
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;

    const distX = this.bx - cx;
    const distY = this.by - cy;
    const dist = Math.hypot(distX, distY);
    const minD = BALL_R + 3;

    if (dist < minD && dist > 0.0001) {
      const nx = distX / dist;
      const ny = distY / dist;
      this.bx = cx + nx * minD;
      this.by = cy + ny * minD;

      const vn = this.vx * nx + this.vy * ny;
      if (vn < 0) {
        this.vx -= (1 + restitution) * vn * nx;
        this.vy -= (1 + restitution) * vn * ny;
      }
      if (flipperBoost > 0) {
        this.vx += nx * flipperBoost * (0.4 + 0.6 * t);
        this.vy += ny * flipperBoost * (0.4 + 0.6 * t) - 180;
      }
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const pal = this.skin.palette;

    // Playfield background
    ctx.fillStyle = pal.surface;
    ctx.fillRect(0, 0, PINBALL_WIDTH, PINBALL_HEIGHT);

    // Arch outline & playfield wood trim
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ARCH_CX, ARCH_CY, ARCH_R, Math.PI, 0);
    ctx.stroke();

    // Decorative cafe emblem in center
    ctx.save();
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = pal.highlight;
    ctx.beginPath();
    ctx.arc(195, 340, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Walls & Slingshots
    ctx.lineCap = 'round';
    for (let i = 0; i < this.walls.length; i++) {
      const w = this.walls[i];
      ctx.strokeStyle = i >= 5 ? pal.primary : pal.accent;
      ctx.lineWidth = i >= 5 ? 7 : 4.5;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();
    }

    // Plunger spring bar
    const springH = 26 - this.plungerPower * 16;
    ctx.fillStyle = pal.accent;
    ctx.fillRect(378, 542 + (26 - springH), 18, springH);

    // Bumpers
    for (const bmp of this.bumpers) {
      const scale = 1 + bmp.flash * 0.16;
      ctx.save();
      ctx.translate(bmp.x, bmp.y);
      ctx.scale(scale, scale);

      ctx.beginPath();
      ctx.arc(0, 0, bmp.r, 0, Math.PI * 2);
      ctx.fillStyle = bmp.flash > 0.1 ? pal.highlight : pal.primary;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = pal.accent;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, bmp.r * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = pal.secondary;
      ctx.fill();
      ctx.restore();
    }

    // Flippers
    const drawFlipper = (px: number, py: number, angle: number, len: number) => {
      const tx = px + Math.cos(angle) * len;
      const ty = py + Math.sin(angle) * len;
      ctx.strokeStyle = pal.highlight;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.fillStyle = pal.primary;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
    };
    drawFlipper(this.leftPivot.x, this.leftPivot.y, this.leftAngle, this.leftPivot.len);
    drawFlipper(this.rightPivot.x, this.rightPivot.y, this.rightAngle, this.rightPivot.len);

    // Ball trail
    for (let i = 0; i < this.trail.length; i++) {
      const pt = this.trail[i];
      ctx.globalAlpha = (i / this.trail.length) * 0.35;
      ctx.fillStyle = pal.particle;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, BALL_R * (0.4 + (i / this.trail.length) * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Chrome / Skin Pinball
    const ballGrad = ctx.createRadialGradient(
      this.bx - 3,
      this.by - 3,
      1.5,
      this.bx,
      this.by,
      BALL_R
    );
    ballGrad.addColorStop(0, '#FFFFFF');
    ballGrad.addColorStop(0.55, pal.highlight);
    ballGrad.addColorStop(1, '#58626B');
    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(this.bx, this.by, BALL_R, 0, Math.PI * 2);
    ctx.fill();

    this.particles.render(ctx);
  }
}
