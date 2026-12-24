import type { Difficulty } from '../../data/games';
import type { SkinDefinition } from '../../data/skins';
import { createFixedLoop, setupHiDPICanvas } from '../../engine/gameLoop';
import { ParticlePool } from '../../engine/particles';
import { sfx } from '../../audio/sfx';
import type { CrowdEvent } from '../../components/SaloonCrowdStage';

export const QD_WIDTH = 740;
export const QD_HEIGHT = 416;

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
  crowdEvent?: CrowdEvent | null;
}

const SLOTS = [
  // Back shelf (aligned to 16:9 saloon bg)
  { x: 185, y: 150 },
  { x: 295, y: 150 },
  { x: 420, y: 150 },
  { x: 535, y: 150 },
  // Front bar counter (kept left of the revolver)
  { x: 195, y: 288 },
  { x: 345, y: 288 },
  { x: 490, y: 288 },
];

// Painted art is optional: until a file exists, the flat shapes below are drawn instead.
function loadArt(file: string): HTMLImageElement {
  const img = new Image();
  img.src = `/assets/ingame/quick-draw/${file}`;
  return img;
}
const ready = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;

// Drawn height of each sprite in canvas px; bottom edge sits SPRITE_BASE below the slot centre.
const SPRITE_H: Record<TargetKind, number> = { bandit: 78, bottle: 68, sheriff: 66 };
const SPRITE_BASE = 18;

interface Debris {
  img: HTMLImageElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  w: number;
  h: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  life: number;
}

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
  private crosshairX = QD_WIDTH / 2;
  private crosshairY = QD_HEIGHT / 2;
  private shake = 0;
  private recoil = 0;
  private holes: { x: number; y: number }[] = [];
  private debris: Debris[] = [];
  private crowdSeq = 0;
  private lastCrowdEvent: CrowdEvent | null = null;
  private art = {
    bg: loadArt('bg.jpg'),
    revolver: loadArt('revolver.png'),
    muzzleFlash: loadArt('muzzle-flash.png'),
    bandit: loadArt('bandit.png'),
    bottle: loadArt('bottle.png'),
    sheriff: loadArt('sheriff.png'),
  };
  private status: 'playing' | 'gameover' = 'playing';

  constructor(
    canvas: HTMLCanvasElement,
    difficulty: Difficulty,
    skin: SkinDefinition,
    onHudChange: (hud: QuickDrawHudState) => void
  ) {
    this.ctx = setupHiDPICanvas(canvas, QD_WIDTH, QD_HEIGHT, 2);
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
    this.recoil = 0;
    this.holes = [];
    this.debris = [];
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
      sfx.dryFire();
      this.particles.popup(x, y - 10, 'RELOAD!', '#F5D37E');
      return;
    }

    this.ammo -= 1;
    this.muzzleFlash = 0.095;
    this.shake = 0.12;
    this.recoil = 1;
    const muzzle = this.getMuzzlePos();
    // Gunsmoke drifts up from the revolver barrel tip
    this.particles.burst(muzzle.x, muzzle.y, 'rgba(235, 226, 212, 0.72)', 9, 46, -110);
    sfx.gunshot();

    let hitSomething = false;
    // Check targets front-to-back
    for (let i = this.targets.length - 1; i >= 0; i--) {
      const tgt = this.targets[i];
      if (tgt.hit || tgt.popProgress < 0.35) continue;
      const drawY = tgt.y + (1 - tgt.popProgress) * 48;
      const img = this.art[tgt.kind];
      const h = SPRITE_H[tgt.kind];
      const inside = ready(img)
        ? Math.abs(x - tgt.x) <= ((h * img.naturalWidth) / img.naturalHeight) * 0.46 &&
          y <= drawY + SPRITE_BASE &&
          y >= drawY + SPRITE_BASE - h
        : Math.hypot(x - tgt.x, y - drawY) <= tgt.r;
      if (inside) {
        if (ready(img)) this.shatter(img, tgt.x, drawY + SPRITE_BASE - h / 2, h);
        tgt.hit = true;
        hitSomething = true;
        if (tgt.kind === 'sheriff') {
          this.combo = 0;
          this.score = Math.max(0, this.score - 150);
          sfx.badgeDing();
          sfx.error();
          this.particles.burst(tgt.x, drawY, '#C23B3B', 14, 150, 260);
          this.particles.popup(tgt.x, drawY - 18, '-150 FOUL', '#FF8A80');
          this.lastCrowdEvent = { seq: ++this.crowdSeq, kind: 'miss' };
        } else {
          if (tgt.kind === 'bottle') sfx.glassBreak();
          else sfx.woodHit();
          this.combo = Math.min(8, this.combo + 1);
          this.lastCrowdEvent = {
            seq: ++this.crowdSeq,
            kind: tgt.kind === 'bottle' || this.combo >= 4 ? 'big' : 'hit',
          };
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
      this.holes.push({ x, y });
      if (this.holes.length > 12) this.holes.shift();
      this.combo = 0;
      this.particles.burst(x, y, '#D9C5B2', 6, 90, 180);
      this.lastCrowdEvent = { seq: ++this.crowdSeq, kind: 'miss' };
    }

    this.emitHud();
  }

  // Break a hit sprite into 3x3 pieces that fly apart
  private shatter(img: HTMLImageElement, cx: number, cy: number, h: number): void {
    const w = (h * img.naturalWidth) / img.naturalHeight;
    for (let i = 0; i < 9; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      this.debris.push({
        img,
        sx: (col * img.naturalWidth) / 3,
        sy: (row * img.naturalHeight) / 3,
        sw: img.naturalWidth / 3,
        sh: img.naturalHeight / 3,
        w: w / 3,
        h: h / 3,
        x: cx + (col - 1) * (w / 3),
        y: cy + (row - 1) * (h / 3),
        vx: (col - 1) * 140 + (Math.random() - 0.5) * 90,
        vy: (row - 2) * 110 - Math.random() * 90,
        rot: 0,
        spin: (Math.random() - 0.5) * 14,
        life: 0.7,
      });
    }
  }

  private emitHud(): void {
    this.onHudChange({
      score: this.score,
      combo: this.combo,
      ammo: this.ammo,
      timeLeft: Math.max(0, Math.ceil(this.timeLeft)),
      reloading: this.reloading,
      status: this.status,
      crowdEvent: this.lastCrowdEvent,
    });
  }

  private getRevolverTransform(): { x: number; y: number; rot: number; w: number; h: number } {
    const gun = this.art.revolver;
    const h = 152;
    const w = ready(gun) ? (h * gun.naturalWidth) / gun.naturalHeight : 112;
    const x = QD_WIDTH * 0.8 + (this.crosshairX - QD_WIDTH / 2) * 0.2;
    const y = QD_HEIGHT + 22 + this.recoil * 16 + (this.reloading ? 54 : 0);
    const rot = (this.crosshairX / QD_WIDTH - 0.5) * 0.25 + this.recoil * 0.16;
    return { x, y, rot, w, h };
  }

  private getMuzzlePos(): { x: number; y: number; rot: number } {
    const { x, y, rot, w, h } = this.getRevolverTransform();
    // Barrel tip in local revolver coordinates before rotation
    const lx = -w * 0.42;
    const ly = -h * 0.86;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    return {
      x: x + lx * cos - ly * sin,
      y: y + lx * sin + ly * cos,
      rot,
    };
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
    this.recoil = Math.max(0, this.recoil - dt * 6);
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      d.vy += 700 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rot += d.spin * dt;
      if (d.life <= 0) this.debris.splice(i, 1);
    }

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
        t.popProgress -= ready(this.art[t.kind]) ? 1 : dt * 7;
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

    ctx.imageSmoothingQuality = 'high'; // sprites are drawn well below source size
    ctx.clearRect(0, 0, QD_WIDTH, QD_HEIGHT);
    const painted = ready(this.art.bg);
    if (painted) {
      if (!this.skin.isDefault) {
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';
        ctx.fillStyle = pal.surface;
        ctx.fillRect(0, 0, QD_WIDTH, QD_HEIGHT);
        ctx.restore();
      }
    } else {
      // Saloon back wall wood planks (fallback if bg.jpg is missing)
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

        const img = this.art[t.kind];
        if (ready(img)) {
          const h = SPRITE_H[t.kind];
          const w = (h * img.naturalWidth) / img.naturalHeight;
          const base = t.y + SPRITE_BASE;
          if (!t.hit) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(t.x - w, 0, w * 2, base); // rise from behind the ledge
            ctx.clip();
            ctx.drawImage(img, t.x - w / 2, base - h * t.popProgress, w, h);
            if (t.kind === 'sheriff') {
              // the painted badge needs a clear "don't shoot" cue
              ctx.fillStyle = '#A3221F';
              ctx.font = '800 12px "Outfit", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('NO!', t.x, base - h * t.popProgress + h * 0.43);
            }
            ctx.restore();
          }
          continue;
        }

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

    // Bullet holes sit on the wall, behind targets
    ctx.fillStyle = 'rgba(22, 12, 6, 0.75)';
    for (const hole of this.holes) {
      ctx.beginPath();
      ctx.arc(hole.x, hole.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Back targets, shelf, front targets, counter (a painted background already has both ledges)
    drawTargetsLayer(true);
    if (!painted) {
      ctx.fillStyle = pal.primary;
      ctx.fillRect(0, 185, QD_WIDTH, 22);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(0, 207, QD_WIDTH, 12);
    }
    drawTargetsLayer(false);
    if (!painted) {
      ctx.fillStyle = '#4A2B1D';
      ctx.fillRect(0, 308, QD_WIDTH, QD_HEIGHT - 308);
      ctx.fillStyle = pal.secondary;
      ctx.fillRect(0, 304, QD_WIDTH, 6);
    }

    for (const d of this.debris) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, d.life * 2.5);
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.drawImage(d.img, d.sx, d.sy, d.sw, d.sh, -d.w / 2, -d.h / 2, d.w, d.h);
      ctx.restore();
    }

    // Revolver in hand: follows the aim, kicks on fire, dips while reloading
    const gun = this.art.revolver;
    const rev = this.getRevolverTransform();
    if (ready(gun)) {
      ctx.save();
      ctx.translate(rev.x, rev.y);
      ctx.rotate(rev.rot);
      ctx.drawImage(gun, -rev.w / 2, -rev.h, rev.w, rev.h);
      ctx.restore();
    }

    // Muzzle flash at revolver barrel tip
    if (this.muzzleFlash > 0) {
      const muzzle = this.getMuzzlePos();
      const flashAlpha = Math.min(1, this.muzzleFlash / 0.095);
      const flash = this.art.muzzleFlash;

      ctx.save();
      ctx.globalAlpha = flashAlpha;
      if (ready(flash)) {
        const fh = 76;
        const fw = (fh * flash.naturalWidth) / flash.naturalHeight;
        ctx.translate(muzzle.x, muzzle.y);
        ctx.rotate(muzzle.rot);
        ctx.drawImage(flash, -fw * 0.78, -fh * 0.74, fw, fh);
      } else {
        ctx.fillStyle = 'rgba(255, 228, 158, 0.82)';
        ctx.beginPath();
        ctx.arc(muzzle.x, muzzle.y, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Crosshair sight
    if (this.status === 'playing') {
      ctx.beginPath();
      ctx.arc(this.crosshairX, this.crosshairY, 9, 0, Math.PI * 2);
      ctx.moveTo(this.crosshairX - 14, this.crosshairY);
      ctx.lineTo(this.crosshairX - 5, this.crosshairY);
      ctx.moveTo(this.crosshairX + 5, this.crosshairY);
      ctx.lineTo(this.crosshairX + 14, this.crosshairY);
      ctx.moveTo(this.crosshairX, this.crosshairY - 14);
      ctx.lineTo(this.crosshairX, this.crosshairY - 5);
      ctx.moveTo(this.crosshairX, this.crosshairY + 5);
      ctx.lineTo(this.crosshairX, this.crosshairY + 14);
      // dark rim first so the sight reads on light wood
      ctx.strokeStyle = 'rgba(20, 10, 4, 0.82)';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.strokeStyle = '#FFF3D6';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    this.particles.render(ctx);
    ctx.restore();
  }
}
