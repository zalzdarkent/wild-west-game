import type { Difficulty } from '../../data/games';
import type { SkinDefinition } from '../../data/skins';
import { createFixedLoop, setupHiDPICanvas } from '../../engine/gameLoop';
import { ParticlePool } from '../../engine/particles';
import { sfx } from '../../audio/sfx';

export const ARCHERY_WIDTH = 720;
export const ARCHERY_HEIGHT = 400;
const BOW_X = 95;
const BOW_Y = 258;
const GRAVITY = 520;
const MAX_ARROWS = 8;

interface Arrow {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  stuck: boolean;
}

export interface ArcheryHudState {
  score: number;
  arrowsLeft: number;
  wind: number; // -100..100
  powerPct: number;
  status: 'playing' | 'gameover';
  lastHit: string;
}

export class ArcheryEngine {
  private ctx: CanvasRenderingContext2D;
  private loop: ReturnType<typeof createFixedLoop>;
  private particles = new ParticlePool(64, 14);
  private difficulty: Difficulty;
  private skin: SkinDefinition;
  private onHudChange: (hud: ArcheryHudState) => void;

  private targetX = 590;
  private targetY = 250;
  private targetBaseY = 250;
  private targetPhase = 0;

  private score = 0;
  private arrowsLeft = MAX_ARROWS;
  private wind = 0;
  private stuckArrows: Arrow[] = [];
  private activeArrow: Arrow | null = null;
  private lastHit = '';

  private dragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private aimAngle = -0.35;
  private power = 0;
  private status: 'playing' | 'gameover' = 'playing';

  constructor(
    canvas: HTMLCanvasElement,
    difficulty: Difficulty,
    skin: SkinDefinition,
    onHudChange: (hud: ArcheryHudState) => void
  ) {
    this.ctx = setupHiDPICanvas(canvas, ARCHERY_WIDTH, ARCHERY_HEIGHT);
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
    this.arrowsLeft = MAX_ARROWS;
    this.stuckArrows = [];
    this.activeArrow = null;
    this.dragging = false;
    this.power = 0;
    this.aimAngle = -0.32;
    this.lastHit = '';
    this.targetX = this.difficulty === 'hard' ? 615 : 585;
    this.targetBaseY = 248;
    this.targetY = 248;
    this.status = 'playing';
    this.rollWind();
    this.emitHud();
  }

  private rollWind(): void {
    const maxW = this.difficulty === 'easy' ? 40 : this.difficulty === 'medium' ? 80 : 120;
    this.wind = Math.round((Math.random() * 2 - 1) * maxW);
  }

  handlePointerDown(clientX: number, clientY: number, rect: DOMRect): void {
    if (this.status !== 'playing' || this.activeArrow || this.arrowsLeft <= 0) return;
    this.dragging = true;
    this.dragStartX = ((clientX - rect.left) / rect.width) * ARCHERY_WIDTH;
    this.dragStartY = ((clientY - rect.top) / rect.height) * ARCHERY_HEIGHT;
    this.power = 0;
  }

  handlePointerMove(clientX: number, clientY: number, rect: DOMRect): void {
    if (!this.dragging) return;
    const x = ((clientX - rect.left) / rect.width) * ARCHERY_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * ARCHERY_HEIGHT;

    const dx = this.dragStartX - x;
    const dy = this.dragStartY - y;
    const dist = Math.hypot(dx, dy);

    if (dist > 8) {
      let ang = Math.atan2(dy, dx);
      // Clamp aim to forward arc
      ang = Math.max(-1.15, Math.min(0.45, ang));
      this.aimAngle = ang;
      const nextP = Math.min(1, (dist - 8) / 145);
      if (Math.abs(nextP - this.power) > 0.02) {
        this.power = nextP;
        this.emitHud();
      }
    }
  }

  handlePointerUp(): void {
    if (!this.dragging) return;
    this.dragging = false;

    if (this.power >= 0.12 && !this.activeArrow && this.arrowsLeft > 0) {
      const speed = 360 + this.power * 520;
      this.activeArrow = {
        x: BOW_X,
        y: BOW_Y,
        vx: Math.cos(this.aimAngle) * speed,
        vy: Math.sin(this.aimAngle) * speed,
        angle: this.aimAngle,
        stuck: false,
      };
      this.arrowsLeft -= 1;
      sfx.arrowRelease();
    }
    this.power = 0;
    this.emitHud();
  }

  private emitHud(): void {
    this.onHudChange({
      score: this.score,
      arrowsLeft: this.arrowsLeft,
      wind: this.wind,
      powerPct: Math.round(this.power * 100),
      status: this.status,
      lastHit: this.lastHit,
    });
  }

  private finishShot(hitLabel: string): void {
    this.lastHit = hitLabel;
    this.activeArrow = null;
    if (this.arrowsLeft <= 0) {
      this.status = 'gameover';
      sfx.victory();
    } else {
      this.rollWind();
    }
    this.emitHud();
  }

  private update(dt: number): void {
    this.particles.update(dt);

    // Subtle target bobbing on Medium / Hard
    if (this.difficulty !== 'easy') {
      this.targetPhase += dt * (this.difficulty === 'hard' ? 2.1 : 1.25);
      this.targetY = this.targetBaseY + Math.sin(this.targetPhase) * (this.difficulty === 'hard' ? 36 : 20);
    }

    if (!this.activeArrow) return;

    const a = this.activeArrow;
    a.vx += this.wind * 0.9 * dt;
    a.vy += GRAVITY * dt;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.angle = Math.atan2(a.vy, a.vx);

    // Check target hit plane
    const tipX = a.x + Math.cos(a.angle) * 20;
    const tipY = a.y + Math.sin(a.angle) * 20;
    if (tipX >= this.targetX - 8 && tipX <= this.targetX + 20) {
      const dy = Math.abs(tipY - this.targetY);
      if (dy <= 54) {
        let pts = 25;
        let label = '+25';
        let bull = false;
        if (dy <= 11) {
          pts = 100;
          label = 'BULLSEYE +100';
          bull = true;
        } else if (dy <= 24) {
          pts = 70;
          label = 'INNER +70';
        } else if (dy <= 38) {
          pts = 45;
          label = '+45';
        }

        this.score += pts;
        sfx.arrowThud(bull);
        this.stuckArrows.push({
          x: this.targetX - 6,
          y: tipY,
          vx: 0,
          vy: 0,
          angle: a.angle,
          stuck: true,
        });
        this.particles.burst(
          this.targetX - 4,
          tipY,
          bull ? '#EAB344' : this.skin.palette.particle,
          bull ? 16 : 9,
          140,
          180
        );
        this.particles.popup(this.targetX - 18, tipY - 18, label, bull ? '#F5D37E' : '#FFFBF2');
        this.finishShot(label);
        return;
      }
    }

    // Ground or off-screen miss
    if (a.y > 350 || a.x > ARCHERY_WIDTH + 50 || a.x < -50) {
      sfx.stackTopple();
      this.particles.popup(Math.min(ARCHERY_WIDTH - 40, a.x), Math.min(330, a.y), 'MISS', '#FFFBF2');
      this.finishShot('MISS');
    }
  }

  private drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    // Shaft
    ctx.strokeStyle = '#3B231A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(18, 0);
    ctx.stroke();
    // Arrowhead
    ctx.fillStyle = '#C85A32';
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(12, -4.5);
    ctx.lineTo(12, 4.5);
    ctx.closePath();
    ctx.fill();
    // Feather fletching
    ctx.fillStyle = '#F7F1E5';
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-27, -5.5);
    ctx.lineTo(-23, 0);
    ctx.lineTo(-27, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private render(): void {
    const ctx = this.ctx;
    const pal = this.skin.palette;

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, ARCHERY_HEIGHT);
    sky.addColorStop(0, pal.surface);
    sky.addColorStop(0.75, pal.highlight);
    sky.addColorStop(1, '#B87A4B');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, ARCHERY_WIDTH, ARCHERY_HEIGHT);

    // Warm sun
    ctx.fillStyle = 'rgba(255, 240, 194, 0.72)';
    ctx.beginPath();
    ctx.arc(430, 86, 38, 0, Math.PI * 2);
    ctx.fill();

    // Distant mesas
    ctx.fillStyle = 'rgba(138, 86, 54, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, 340);
    ctx.lineTo(90, 260);
    ctx.lineTo(185, 260);
    ctx.lineTo(240, 340);
    ctx.lineTo(350, 245);
    ctx.lineTo(485, 245);
    ctx.lineTo(545, 340);
    ctx.lineTo(720, 340);
    ctx.lineTo(720, 400);
    ctx.lineTo(0, 400);
    ctx.closePath();
    ctx.fill();

    // Ground prairie dirt
    ctx.fillStyle = '#7A4E2D';
    ctx.fillRect(0, 340, ARCHERY_WIDTH, 60);

    // Cactus props
    ctx.fillStyle = pal.secondary;
    ctx.beginPath();
    ctx.roundRect(265, 294, 12, 48, 6);
    ctx.roundRect(253, 308, 12, 7, 3);
    ctx.roundRect(253, 298, 7, 16, 3);
    ctx.fill();

    // Wind Flag near center
    ctx.strokeStyle = '#3B231A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(360, 340);
    ctx.lineTo(360, 275);
    ctx.stroke();
    const flagLen = (this.wind / 100) * 34;
    ctx.fillStyle = '#C85A32';
    ctx.beginPath();
    ctx.moveTo(360, 276);
    ctx.lineTo(360 + (flagLen === 0 ? 10 : flagLen), 284);
    ctx.lineTo(360, 293);
    ctx.closePath();
    ctx.fill();

    // Straw Target Stand
    ctx.strokeStyle = '#4A2C1D';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(this.targetX + 4, this.targetY + 46);
    ctx.lineTo(this.targetX + 24, 346);
    ctx.moveTo(this.targetX - 4, this.targetY + 46);
    ctx.lineTo(this.targetX - 18, 346);
    ctx.stroke();

    // Side-profile Target Disc (stacked rings)
    const rings: [number, string][] = [
      [54, '#E6CFA8'],
      [38, '#5A7D5B'],
      [24, '#C85A32'],
      [11, '#EAB344'],
    ];
    for (const [ry, col] of rings) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(this.targetX, this.targetY, 12, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2C1E18';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Stuck arrows
    for (const a of this.stuckArrows) {
      this.drawArrow(ctx, a.x, a.y, a.angle);
    }

    // Aiming trajectory preview while dragging
    if (this.dragging && this.power > 0.08) {
      const speed = 360 + this.power * 520;
      let px = BOW_X;
      let py = BOW_Y;
      let vx = Math.cos(this.aimAngle) * speed;
      let vy = Math.sin(this.aimAngle) * speed;
      ctx.fillStyle = 'rgba(255, 251, 242, 0.7)';
      for (let i = 0; i < 14; i++) {
        vx += this.wind * 0.9 * 0.045;
        vy += GRAVITY * 0.045;
        px += vx * 0.045;
        py += vy * 0.045;
        if (py > 345) break;
        ctx.beginPath();
        ctx.arc(px, py, 3.2 - i * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Wooden Bow & flexing string
    ctx.save();
    ctx.translate(BOW_X, BOW_Y);
    ctx.rotate(this.aimAngle);
    const pull = this.dragging ? this.power * 24 : 0;

    // Bowstring
    ctx.strokeStyle = '#FFFBF2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(-pull, 0);
    ctx.lineTo(0, 34);
    ctx.stroke();

    // Bow limb
    ctx.strokeStyle = '#4A2C1D';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(22, 0, 0, 34);
    ctx.stroke();

    if (!this.activeArrow && this.arrowsLeft > 0) {
      this.drawArrow(ctx, -pull + 6, 0, 0);
    }
    ctx.restore();

    // Active flying arrow
    if (this.activeArrow) {
      this.drawArrow(ctx, this.activeArrow.x, this.activeArrow.y, this.activeArrow.angle);
    }

    this.particles.render(ctx);
  }
}
