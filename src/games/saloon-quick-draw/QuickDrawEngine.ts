import type { Difficulty } from '../../data/games';
import type { SkinDefinition } from '../../data/skins';
import { createFixedLoop, setupHiDPICanvas } from '../../engine/gameLoop';
import { ParticlePool } from '../../engine/particles';
import { sfx } from '../../audio/sfx';

export const QD_WIDTH = 680;
export const QD_HEIGHT = 420;

type TargetKind = 'bandit' | 'bottle' | 'sheriff';

interface PopTarget {
  id: number;
  x: number;
  y: number;
  r: number;
  kind: TargetKind;
  popProgress: number; // 0 hidden -> 1 up
  life: number;
  maxLife: number;
  hit: boolean;
}

export interface QuickDrawHudState {
  score: number;
  combo: number;
  ammo: number;
  timeLeft: number;
  reloading: boolean;
  status: 'playing' | 'gameover';
}

const SLOTS = [
  // Back shelf
  { x: 140, y: 155 },
  { x: 270, y: 155 },
  { x: 410, y: 155 },
  { x: 540, y: 155 },
  // Front bar counter
  { x: 195, y: 275 },
  { x: 340, y: 275 },
  { x: 485, y: 275 },
];

export class QuickDrawEngine {
  private ctx: CanvasRenderingContext2D;
  private loop: ReturnType<typeof createFixedLoop>;
  private particles = new ParticlePool(84, 16);
  private difficulty: Difficulty;
  private skin: SkinDefinition;
  private onHudChange: (hud: QuickDrawHudState) => void;

  private targets: PopTarget[] = [];
  private nextId = 1;
  private spawnTimer = 0.4;
  private score = 0;
  private combo = 0;
  private ammo = 6;
  private timeLeft = 45;
  private reloading = false;
  private reloadTimer = 0;
  private muzzleFlash = 0;
  private flashX = 0;
  private flashY = 0;
  private crosshairX = QD_WIDTH / 2;
  private crosshairY = QD_HEIGHT / 2;
  private shake = 0;
  private status: 'playing' | 'gameover' = 'playing';

  constructor(
    canvas: HTMLCanvasElement,
    difficulty: Difficulty,
    skin: SkinDefinition,
    onHudChange: (hud: QuickDrawHudState) => void
  ) {
    this.ctx = setupHiDPICanvas(canvas, QD_WIDTH, QD_HEIGHT);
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
    this.targets = [];
    this.score = 0;
    this.combo = 0;
    this.ammo = 6;
    this.timeLeft = 45;
    this.reloading = false;
    this.reloadTimer = 0;
    this.spawnTimer = 0.3;
    this.shake = 0;
    this.muzzleFlash = 0;
    this.status = 'playing';
    this.emitHud();
  }

  reload(): void {
    if (this.status !== 'playing' || this.reloading || this.ammo === 6) return;
    this.reloading = true;
    this.reloadTimer = 0.55;
    sfx.reload();
    this.emitHud();
  }

  handlePointerMove(clientX: number, clientY: number, rect: DOMRect): void {
    this.crosshairX = ((clientX - rect.left) / rect.width) * QD_WIDTH;
    this.crosshairY = ((clientY - rect.top) / rect.height) * QD_HEIGHT;
  }

  handlePointerDown(clientX: number, clientY: number, rect: DOMRect): void {
    if (this.status !== 'playing' || this.reloading) return;
    const x = ((clientX - rect.left) / rect.width) * QD_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * QD_HEIGHT;
    this.crosshairX = x;
    this.crosshairY = y;

    if (this.ammo <= 0) {
      sfx.error();
      this.particles.popup(x, y - 10, 'RELOAD!', '#F5D37E');
      return;
    }

    this.ammo -= 1;
    this.muzzleFlash = 0.1;
    this.flashX = x;
    this.flashY = y;
    this.shake = 0.12;
    sfx.gunshot();

    let hitSomething = false;
    // Check targets front-to-back
    for (let i = this.targets.length - 1; i >= 0; i--) {
      const tgt = this.targets[i];
      if (tgt.hit || tgt.popProgress < 0.35) continue;
      const drawY = tgt.y + (1 - tgt.popProgress) * 48;
      if (Math.hypot(x - tgt.x, y - drawY) <= tgt.r + 6) {
        tgt.hit = true;
        hitSomething = true;
        if (tgt.kind === 'sheriff') {
          this.combo = 0;
          this.score = Math.max(0, this.score - 150);
          sfx.error();
          this.particles.burst(tgt.x, drawY, '#C23B3B', 14, 150, 260);
          this.particles.popup(tgt.x, drawY - 18, '-150 FOUL', '#FF8A80');
        } else {
          this.combo = Math.min(8, this.combo + 1);
          const base = tgt.kind === 'bottle' ? 180 : 100;
          const pts = base + (this.combo - 1) * 25;
          this.score += pts;
          this.particles.burst(
            tgt.x,
            drawY,
            tgt.kind === 'bottle' ? '#F2C14E' : this.skin.palette.particle,
            14,
            180,
            280
          );
          this.particles.popup(
            tgt.x,
            drawY - 18,
            this.combo > 1 ? `+${pts} x${this.combo}` : `+${pts}`,
            '#F5D37E'
          );
        }
        break;
      }
    }

    if (!hitSomething) {
      this.combo = 0;
      this.particles.burst(x, y, '#D9C5B2', 6, 90, 180);
    }

    this.emitHud();
  }

  private emitHud(): void {
    this.onHudChange({
      score: this.score,
      combo: this.combo,
      ammo: this.ammo,
      timeLeft: Math.max(0, Math.ceil(this.timeLeft)),
      reloading: this.reloading,
      status: this.status,
    });
  }

  private spawnTarget(): void {
    const occupied = new Set(this.targets.map((t) => `${t.x},${t.y}`));
    const freeSlots = SLOTS.filter((s) => !occupied.has(`${s.x},${s.y}`));
    if (freeSlots.length === 0) return;

    const slot = freeSlots[Math.floor(Math.random() * freeSlots.length)];
    const roll = Math.random();
    const kind: TargetKind = roll < 0.2 ? 'sheriff' : roll < 0.45 ? 'bottle' : 'bandit';
    const maxLife =
      this.difficulty === 'easy' ? 2.4 : this.difficulty === 'medium' ? 1.85 : 1.4;

    this.targets.push({
      id: this.nextId++,
      x: slot.x,
      y: slot.y,
      r: kind === 'bottle' ? 22 : 28,
      kind,
      popProgress: 0,
      life: maxLife,
      maxLife,
      hit: false,
    });
  }

  private update(dt: number): void {
    this.particles.update(dt);
    if (this.muzzleFlash > 0) this.muzzleFlash = Math.max(0, this.muzzleFlash - dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);

    if (this.status !== 'playing') return;

    const prevSec = Math.ceil(this.timeLeft);
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.status = 'gameover';
      sfx.victory();
      this.emitHud();
      return;
    }
    if (Math.ceil(this.timeLeft) !== prevSec) {
      this.emitHud();
    }

    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloading = false;
        this.ammo = 6;
        this.emitHud();
      }
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTarget();
      this.spawnTimer =
        this.difficulty === 'easy' ? 0.95 : this.difficulty === 'medium' ? 0.72 : 0.52;
    }

    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      if (t.hit) {
        t.popProgress -= dt * 7;
        if (t.popProgress <= 0) this.targets.splice(i, 1);
      } else {
        t.life -= dt;
        if (t.life > 0.25) {
          t.popProgress = Math.min(1, t.popProgress + dt * 6);
        } else {
          t.popProgress = Math.max(0, t.popProgress - dt * 5);
        }
        if (t.life <= 0) this.targets.splice(i, 1);
      }
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const pal = this.skin.palette;

    // Saloon back wall wood planks
    ctx.fillStyle = pal.surface;
    ctx.fillRect(0, 0, QD_WIDTH, QD_HEIGHT);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let x = 0; x < QD_WIDTH; x += 68) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, QD_HEIGHT);
      ctx.stroke();
    }

    ctx.save();
    if (this.shake > 0) {
      const m = this.shake * 35;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }

    // Back shelf ledge
    const drawTargetsLayer = (back: boolean) => {
      for (const t of this.targets) {
        const isBack = t.y < 200;
        if (isBack !== back) continue;
        const y = t.y + (1 - t.popProgress) * 48;

        ctx.save();
        ctx.translate(t.x, y);
        if (t.kind === 'bandit') {
          // Wooden bandit cutout with cowboy hat
          ctx.fillStyle = '#E8CFA8';
          ctx.beginPath();
          ctx.arc(0, 0, t.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = pal.primary;
          ctx.stroke();
          // Hat brim & crown
          ctx.fillStyle = '#2C1E18';
          ctx.fillRect(-26, -24, 52, 7);
          ctx.fillRect(-16, -40, 32, 18);
          // Bullseye chest mark
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.arc(0, 4, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFBF2';
          ctx.beginPath();
          ctx.arc(0, 4, 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (t.kind === 'bottle') {
          // Golden saloon bottle
          ctx.fillStyle = '#D99B26';
          ctx.beginPath();
          ctx.roundRect(-12, -16, 24, 42, 6);
          ctx.fill();
          ctx.fillRect(-6, -30, 12, 16);
          ctx.strokeStyle = '#FFF3C4';
          ctx.lineWidth = 2;
          ctx.strokeRect(-9, -2, 18, 14);
        } else {
          // Sheriff Badge (DO NOT SHOOT)
          ctx.fillStyle = '#F2C14E';
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const ang = (Math.PI / 5) * i - Math.PI / 2;
            const rad = i % 2 === 0 ? 26 : 12;
            const px = Math.cos(ang) * rad;
            const py = Math.sin(ang) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#5C3D12';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#C23B3B';
          ctx.font = '800 12px "Outfit", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('NO!', 0, 1);
        }
        ctx.restore();
      }
    };

    // Draw back targets then shelf
    drawTargetsLayer(true);
    ctx.fillStyle = pal.primary;
    ctx.fillRect(0, 185, QD_WIDTH, 22);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, 207, QD_WIDTH, 12);

    // Draw front targets then bar counter
    drawTargetsLayer(false);
    ctx.fillStyle = '#4A2B1D';
    ctx.fillRect(0, 308, QD_WIDTH, QD_HEIGHT - 308);
    ctx.fillStyle = pal.secondary;
    ctx.fillRect(0, 304, QD_WIDTH, 6);

    // Muzzle flash burst
    if (this.muzzleFlash > 0) {
      ctx.fillStyle = 'rgba(255, 228, 158, 0.72)';
      ctx.beginPath();
      ctx.arc(this.flashX, this.flashY, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crosshair sight
    if (this.status === 'playing') {
      ctx.strokeStyle = pal.highlight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.crosshairX, this.crosshairY, 16, 0, Math.PI * 2);
      ctx.moveTo(this.crosshairX - 24, this.crosshairY);
      ctx.lineTo(this.crosshairX - 9, this.crosshairY);
      ctx.moveTo(this.crosshairX + 9, this.crosshairY);
      ctx.lineTo(this.crosshairX + 24, this.crosshairY);
      ctx.moveTo(this.crosshairX, this.crosshairY - 24);
      ctx.lineTo(this.crosshairX, this.crosshairY - 9);
      ctx.moveTo(this.crosshairX, this.crosshairY + 9);
      ctx.lineTo(this.crosshairX, this.crosshairY + 24);
      ctx.stroke();
    }

    this.particles.render(ctx);
    ctx.restore();
  }
}
