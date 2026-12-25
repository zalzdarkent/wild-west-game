import type { Difficulty } from '../../data/games';
import type { SkinDefinition } from '../../data/skins';
import { createFixedLoop, setupHiDPICanvas } from '../../engine/gameLoop';
import { isImageReady as ready, loadCachedImage } from '../../engine/imageCache';
import { ParticlePool } from '../../engine/particles';
import { sfx } from '../../audio/sfx';
import type { CrowdEvent } from '../../components/SaloonCrowdStage';

export const ARCHERY_WIDTH = 760;
export const ARCHERY_HEIGHT = 428;
const BOW_X = 96;
const BOW_Y = 264;
const GROUND_Y = 360;
const GRAVITY = 520;
const MAX_ARROWS = 8;
const DISTANCES = [480, 545, 610, 675];

interface Arrow {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  stuck: boolean;
  wobble: number;
}

interface Balloon {
  x: number;
  y: number;
  vy: number;
  swayPhase: number;
  color: string;
}

export interface ArcheryHudState {
  score: number;
  arrowsLeft: number;
  round: number;
  wind: number; // -120..120
  powerPct: number;
  status: 'playing' | 'gameover';
  lastHit: string;
  crowdEvent?: CrowdEvent | null;
}

const loadArt = (file: string) => loadCachedImage(`/assets/ingame/prairie-archery/${file}`);

export class ArcheryEngine {
  private ctx: CanvasRenderingContext2D;
  private loop: ReturnType<typeof createFixedLoop>;
  private particles = new ParticlePool(84, 16);
  private difficulty: Difficulty;
  private skin: SkinDefinition;
  private onHudChange: (hud: ArcheryHudState) => void;

  private art = {
    bg: loadArt('bg.jpg'),
    bow: loadArt('bow.png'),
    target: loadArt('target.png'),
    arrow: loadArt('arrow.png'),
    balloon: loadArt('balloon.png'),
  };

  private targetX = DISTANCES[0];
  private targetY = 258;
  private targetBaseY = 258;
  private targetPhase = 0;
  private targetWobble = 0;

  private score = 0;
  private arrowsLeft = MAX_ARROWS;
  private shotsFired = 0;
  private wind = 0;
  private windTime = 0;
  private stuckArrows: Arrow[] = [];
  private activeArrow: Arrow | null = null;
  private balloon: Balloon | null = null;
  private balloonTimer = 4.2;
  private lastHit = '';

  private dragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private aimAngle = -0.34;
  private power = 0;
  private hitStop = 0;
  private bullseyeFlash = 0;
  private status: 'playing' | 'gameover' = 'playing';
  private crowdSeq = 0;
  private lastCrowdEvent: CrowdEvent | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    difficulty: Difficulty,
    skin: SkinDefinition,
    onHudChange: (hud: ArcheryHudState) => void
  ) {
    this.ctx = setupHiDPICanvas(canvas, ARCHERY_WIDTH, ARCHERY_HEIGHT, 2);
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
    this.shotsFired = 0;
    this.stuckArrows = [];
    this.activeArrow = null;
    this.balloon = null;
    this.balloonTimer = 4.2;
    this.dragging = false;
    this.power = 0;
    this.aimAngle = -0.34;
    this.lastHit = '';
    this.targetX = DISTANCES[0];
    this.targetBaseY = 258;
    this.targetY = 258;
    this.targetWobble = 0;
    this.hitStop = 0;
    this.bullseyeFlash = 0;
    this.status = 'playing';
    this.rollWind();
    this.emitHud();
  }

  private currentRound(): number {
    return Math.min(4, Math.floor(this.shotsFired / 2) + 1);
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
        x: BOW_X + Math.cos(this.aimAngle) * 18,
        y: BOW_Y + Math.sin(this.aimAngle) * 18,
        vx: Math.cos(this.aimAngle) * speed,
        vy: Math.sin(this.aimAngle) * speed,
        angle: this.aimAngle,
        stuck: false,
        wobble: 0,
      };
      this.arrowsLeft -= 1;
      this.shotsFired += 1;
      sfx.arrowRelease();
      this.power = 0;
      this.emitHud();
    } else {
      this.power = 0;
      this.emitHud();
    }
  }

  private advanceAfterShot(): void {
    const nextDist = DISTANCES[this.currentRound() - 1];
    if (nextDist !== this.targetX) {
      // Clear stuck arrows when target moves to a farther distance
      this.stuckArrows = [];
      this.targetX = nextDist;
    }

    if (this.arrowsLeft <= 0) {
      this.status = 'gameover';
      sfx.victory();
      this.emitHud();
      return;
    }
    this.rollWind();
    this.emitHud();
  }

  private emitHud(): void {
    this.onHudChange({
      score: this.score,
      arrowsLeft: this.arrowsLeft,
      round: this.currentRound(),
      wind: this.wind,
      powerPct: Math.round(this.power * 100),
      status: this.status,
      lastHit: this.lastHit,
      crowdEvent: this.lastCrowdEvent,
    });
  }

  private update(dt: number): void {
    this.particles.update(dt);
    this.windTime += dt;
    if (this.bullseyeFlash > 0) this.bullseyeFlash = Math.max(0, this.bullseyeFlash - dt * 3.5);
    if (this.targetWobble > 0) this.targetWobble = Math.max(0, this.targetWobble - dt * 3.2);
    for (const a of this.stuckArrows) {
      if (a.wobble > 0) a.wobble = Math.max(0, a.wobble - dt * 2.8);
    }

    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt);
      return;
    }

    if (this.status !== 'playing') return;

    // Gentle target bob on medium/hard
    if (this.difficulty !== 'easy') {
      this.targetPhase += dt * (this.difficulty === 'medium' ? 1.5 : 2.3);
      const amp = this.difficulty === 'medium' ? 20 : 34;
      this.targetY = this.targetBaseY + Math.sin(this.targetPhase) * amp;
    }

    // Bonus balloon spawning & drift
    if (!this.balloon) {
      this.balloonTimer -= dt;
      if (this.balloonTimer <= 0) {
        this.balloonTimer = 5.8 + Math.random() * 2.5;
        const colors = ['#D9534F', '#EAB344', '#5A8F69'];
        this.balloon = {
          x: 320 + Math.random() * 140,
          y: GROUND_Y - 10,
          vy: -(38 + Math.random() * 18),
          swayPhase: Math.random() * Math.PI * 2,
          color: colors[Math.floor(Math.random() * colors.length)],
        };
      }
    } else {
      this.balloon.swayPhase += dt * 2.2;
      this.balloon.y += this.balloon.vy * dt;
      this.balloon.x += (Math.sin(this.balloon.swayPhase) * 18 + this.wind * 0.12) * dt;
      if (this.balloon.y < -45) this.balloon = null;
    }

    if (this.activeArrow) {
      const a = this.activeArrow;
      a.vx += this.wind * 1.45 * dt;
      a.vy += GRAVITY * dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.angle = Math.atan2(a.vy, a.vx);

      // Check bonus balloon hit
      if (this.balloon) {
        const bx = this.balloon.x;
        const by = this.balloon.y;
        if (Math.hypot(a.x - bx, a.y - by) <= 22) {
          sfx.balloonPop();
          this.score += 50;
          this.arrowsLeft += 1;
          this.lastHit = 'BALLOON +50 (+1 ARROW)';
          this.lastCrowdEvent = { seq: ++this.crowdSeq, kind: 'big' };
          this.particles.burst(bx, by, this.balloon.color, 18, 175, 180);
          this.particles.popup(bx, by - 14, '+50 +1 PANAH', '#F5D37E');
          this.balloon = null;
          this.emitHud();
        }
      }

      // Check target hit
      const dx = a.x - this.targetX;
      const dy = a.y - this.targetY;
      if (Math.abs(dx) <= 18 && Math.abs(dy) <= 54) {
        const dist = Math.abs(dy);
        let pts = 25;
        let label = '+25';
        let bullseye = false;
        if (dist <= 11) {
          pts = 100;
          label = 'BULLSEYE +100';
          bullseye = true;
        } else if (dist <= 24) {
          pts = 70;
          label = '+70';
        } else if (dist <= 38) {
          pts = 45;
          label = '+45';
        }

        sfx.arrowThud(bullseye);
        this.score += pts;
        this.lastHit = label;
        this.targetWobble = 1;
        a.stuck = true;
        a.wobble = 1;
        // Store offset relative to target center so stuck arrows move 1:1 with bobbing target
        const impactY = a.y;
        a.x = Math.max(-6, Math.min(8, dx + 10));
        a.y = dy;
        this.stuckArrows.push(a);
        this.activeArrow = null;

        if (bullseye) {
          this.hitStop = 0.08;
          this.bullseyeFlash = 1;
          this.lastCrowdEvent = { seq: ++this.crowdSeq, kind: 'big' };
        } else {
          this.lastCrowdEvent = { seq: ++this.crowdSeq, kind: 'hit' };
        }

        // Straw & gold burst
        this.particles.burst(
          this.targetX,
          impactY,
          bullseye ? '#F5D37E' : '#E3B96A',
          bullseye ? 24 : 11,
          bullseye ? 195 : 115,
          170
        );
        this.particles.popup(this.targetX - 18, impactY - 16, label, bullseye ? '#F5D37E' : '#FFFBF2');
        this.advanceAfterShot();
        return;
      }

      // Ground or out-of-bounds miss
      if (a.y >= GROUND_Y || a.x > ARCHERY_WIDTH + 30 || a.x < -30) {
        if (a.y >= GROUND_Y) {
          sfx.arrowMissGround();
          this.particles.burst(Math.min(ARCHERY_WIDTH - 20, Math.max(20, a.x)), GROUND_Y, '#C99A6B', 8, 85, 160);
        }
        this.activeArrow = null;
        this.lastHit = 'MISS';
        this.lastCrowdEvent = { seq: ++this.crowdSeq, kind: 'miss' };
        this.particles.popup(Math.min(ARCHERY_WIDTH - 40, Math.max(40, a.x)), Math.min(GROUND_Y - 12, a.y), 'MISS', '#F87171');
        this.advanceAfterShot();
      }
    }
  }

  private drawArrowSprite(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, wobble = 0): void {
    const vib = wobble > 0 ? Math.sin(wobble * 40) * wobble * 0.09 : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + vib);

    if (ready(this.art.arrow)) {
      const w = 44;
      const h = (w * this.art.arrow.naturalHeight) / this.art.arrow.naturalWidth;
      ctx.drawImage(this.art.arrow, -w * 0.92, -h / 2, w, h);
    } else {
      ctx.strokeStyle = '#3B2314';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.lineTo(8, 0);
      ctx.stroke();
      // Broadhead tip
      ctx.fillStyle = '#D5D7DC';
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(2, -4);
      ctx.lineTo(2, 4);
      ctx.closePath();
      ctx.fill();
      // Fletching
      ctx.fillStyle = this.skin.palette.accent;
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(-33, -5);
      ctx.lineTo(-29, 0);
      ctx.lineTo(-33, 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawWindFlag(ctx: CanvasRenderingContext2D): void {
    const fx = 340;
    const fy = GROUND_Y;
    const poleH = 68;
    const strength = Math.min(1, Math.abs(this.wind) / 110);
    const dir = this.wind >= 0 ? 1 : -1;
    const flagLen = 14 + strength * 28;
    const flutter = Math.sin(this.windTime * (4 + strength * 8)) * (2.5 + strength * 4);

    ctx.save();
    // Wooden post
    ctx.strokeStyle = '#4A2E1B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx, fy - poleH);
    ctx.stroke();

    // Pennant
    ctx.fillStyle = this.skin.palette.primary;
    ctx.beginPath();
    ctx.moveTo(fx, fy - poleH + 3);
    ctx.quadraticCurveTo(
      fx + dir * flagLen * 0.55,
      fy - poleH + 6 + flutter,
      fx + dir * flagLen,
      fy - poleH + 9 - flutter * 0.7
    );
    ctx.lineTo(fx, fy - poleH + 17);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2A180D';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  private render(): void {
    const ctx = this.ctx;
    const pal = this.skin.palette;
    ctx.imageSmoothingQuality = 'high';

    // 1. Transparent when unified bg.jpg is present on page; fallback desert panorama otherwise
    ctx.clearRect(0, 0, ARCHERY_WIDTH, ARCHERY_HEIGHT);
    if (!ready(this.art.bg)) {
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, '#D4B082');
      sky.addColorStop(1, '#F6DFB6');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, ARCHERY_WIDTH, GROUND_Y);

      ctx.fillStyle = '#B87A4E';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(130, 260);
      ctx.lineTo(250, 260);
      ctx.lineTo(350, GROUND_Y);
      ctx.lineTo(480, 250);
      ctx.lineTo(620, 250);
      ctx.lineTo(ARCHERY_WIDTH, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#C99B6B';
      ctx.fillRect(0, GROUND_Y, ARCHERY_WIDTH, ARCHERY_HEIGHT - GROUND_Y);
    }

    // 2. Wind flag on the range
    this.drawWindFlag(ctx);

    // 3. Bonus Balloon
    if (this.balloon) {
      const b = this.balloon;
      ctx.save();
      ctx.translate(b.x, b.y);
      if (ready(this.art.balloon)) {
        const h = 48;
        const w = (h * this.art.balloon.naturalWidth) / this.art.balloon.naturalHeight;
        ctx.drawImage(this.art.balloon, -w / 2, -h / 2, w, h);
      } else {
        ctx.strokeStyle = '#3B2314';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 18);
        ctx.lineTo(0, 34);
        ctx.stroke();

        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 19, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2A180D';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.ellipse(-5, -6, 4, 7, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. Target wooden tripod & straw target
    const wobX = this.targetWobble > 0 ? Math.sin(this.targetWobble * 32) * this.targetWobble * 4 : 0;
    ctx.save();
    ctx.translate(wobX, 0);

    ctx.strokeStyle = '#5A3A24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(this.targetX - 10, this.targetY + 40);
    ctx.lineTo(this.targetX - 24, GROUND_Y + 2);
    ctx.moveTo(this.targetX + 10, this.targetY + 40);
    ctx.lineTo(this.targetX + 24, GROUND_Y + 2);
    ctx.stroke();

    if (ready(this.art.target)) {
      const h = 108;
      const w = (h * this.art.target.naturalWidth) / this.art.target.naturalHeight;
      ctx.save();
      ctx.translate(this.targetX, this.targetY);
      ctx.scale(-1, 1); // Flip horizontally so the target face points left toward the archer
      ctx.drawImage(this.art.target, -w / 2, -h / 2, w, h);
      ctx.restore();
    } else {
      const rings = [
        { rx: 18, ry: 54, color: pal.highlight },
        { rx: 14, ry: 40, color: pal.secondary },
        { rx: 9, ry: 26, color: pal.primary },
        { rx: 4.5, ry: 12, color: '#F2C14E' },
      ];
      for (const r of rings) {
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.ellipse(this.targetX, this.targetY, r.rx, r.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2A180D';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
    ctx.restore();

    // 5. Stuck arrows (follow targetX, targetY, and targetWobble)
    for (const a of this.stuckArrows) {
      this.drawArrowSprite(ctx, this.targetX + a.x + wobX, this.targetY + a.y, a.angle, a.wobble);
    }

    // 6. Active flying arrow
    if (this.activeArrow) {
      this.drawArrowSprite(ctx, this.activeArrow.x, this.activeArrow.y, this.activeArrow.angle);
    }

    // 7. Bow, bowstring & trajectory preview
    const pullPx = this.dragging ? this.power * 18 : 0;
    ctx.save();
    ctx.translate(BOW_X, BOW_Y);
    ctx.rotate(this.aimAngle);

    // Bowstring (aligned to bow tips)
    ctx.strokeStyle = '#F7F1E5';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-7, -51);
    ctx.lineTo(-9 - pullPx, 0);
    ctx.lineTo(-7, 51);
    ctx.stroke();

    if (ready(this.art.bow)) {
      const h = 118;
      const w = (h * this.art.bow.naturalWidth) / this.art.bow.naturalHeight;
      ctx.drawImage(this.art.bow, -w * 0.45, -h / 2, w, h);
    } else {
      ctx.strokeStyle = '#6E472B';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(-8, 0, 48, -1.25, 1.25);
      ctx.stroke();
    }

    // Nocked arrow while pulling
    if (this.dragging && this.power > 0.05) {
      ctx.restore();
      this.drawArrowSprite(
        ctx,
        BOW_X + Math.cos(this.aimAngle) * (24 - pullPx),
        BOW_Y + Math.sin(this.aimAngle) * (24 - pullPx),
        this.aimAngle
      );
    } else {
      ctx.restore();
    }

    // Trajectory dots
    if (this.dragging && this.power >= 0.12) {
      const speed = 360 + this.power * 520;
      const vx = Math.cos(this.aimAngle) * speed;
      const vy = Math.sin(this.aimAngle) * speed;
      const maxSteps = this.difficulty === 'easy' ? 14 : this.difficulty === 'medium' ? 8 : 5;
      ctx.fillStyle = 'rgba(255, 251, 240, 0.88)';
      for (let i = 1; i <= maxSteps; i++) {
        const t = i * 0.045;
        const px = BOW_X + vx * t + 0.5 * this.wind * 1.45 * t * t;
        const py = BOW_Y + vy * t + 0.5 * GRAVITY * t * t;
        if (py > GROUND_Y) break;
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Bullseye soft radial golden glow (no rectangular canvas edge)
    if (this.bullseyeFlash > 0) {
      const glow = ctx.createRadialGradient(this.targetX, this.targetY, 4, this.targetX, this.targetY, 120);
      glow.addColorStop(0, `rgba(245, 211, 126, ${this.bullseyeFlash * 0.55})`);
      glow.addColorStop(1, 'rgba(245, 211, 126, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(this.targetX, this.targetY, 120, 0, Math.PI * 2);
      ctx.fill();
    }

    this.particles.render(ctx);
  }
}
