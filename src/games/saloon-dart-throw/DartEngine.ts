import type { Difficulty } from '../../data/games';
import type { SkinDefinition } from '../../data/skins';
import { createFixedLoop, setupHiDPICanvas } from '../../engine/gameLoop';
import { ParticlePool } from '../../engine/particles';
import { sfx } from '../../audio/sfx';

export const DART_WIDTH = 520;
export const DART_HEIGHT = 480;
const CX = DART_WIDTH / 2;
const CY = DART_HEIGHT / 2;
const BOARD_R = 178;

const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const MAX_THROWS_PER_PLAYER = 6;

interface StuckDart {
  x: number;
  y: number;
  owner: 1 | 2;
}

export interface DartHudState {
  p1Score: number;
  p2Score: number;
  turn: 1 | 2;
  throwsLeft: number;
  phase: 'aimX' | 'aimY' | 'flying';
  lastHitLabel: string;
  status: 'playing' | 'gameover';
  winner: 0 | 1 | 2;
}

export class DartEngine {
  private ctx: CanvasRenderingContext2D;
  private loop: ReturnType<typeof createFixedLoop>;
  private particles = new ParticlePool(64, 14);
  private mode: '1P' | '2P';
  private difficulty: Difficulty;
  private skin: SkinDefinition;
  private onHudChange: (hud: DartHudState) => void;

  private darts: StuckDart[] = [];
  private p1Score = 0;
  private p2Score = 0;
  private turn: 1 | 2 = 1;
  private p1Throws = 0;
  private p2Throws = 0;
  private phase: 'aimX' | 'aimY' | 'flying' = 'aimX';
  private oscTime = 0;
  private aimX = CX;
  private aimY = CY;
  private flyProgress = 0;
  private lastHitLabel = '';
  private status: 'playing' | 'gameover' = 'playing';
  private winner: 0 | 1 | 2 = 0;
  private aiTimer = 0;

  constructor(
    canvas: HTMLCanvasElement,
    mode: '1P' | '2P',
    difficulty: Difficulty,
    skin: SkinDefinition,
    onHudChange: (hud: DartHudState) => void
  ) {
    this.ctx = setupHiDPICanvas(canvas, DART_WIDTH, DART_HEIGHT);
    this.mode = mode;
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
    this.darts = [];
    this.p1Score = 0;
    this.p2Score = 0;
    this.turn = 1;
    this.p1Throws = 0;
    this.p2Throws = 0;
    this.phase = 'aimX';
    this.oscTime = 0;
    this.aimX = CX;
    this.aimY = CY;
    this.flyProgress = 0;
    this.lastHitLabel = '';
    this.status = 'playing';
    this.winner = 0;
    this.aiTimer = 0;
    this.emitHud();
  }

  private isAiTurn(): boolean {
    return this.mode === '1P' && this.turn === 2;
  }

  // ponytail: aims at the bull with random scatter, no sector strategy; add if AI feels flat
  private aiThrow(): void {
    const spread = this.difficulty === 'easy' ? 170 : this.difficulty === 'medium' ? 120 : 75;
    const r = Math.random() * spread;
    const a = Math.random() * Math.PI * 2;
    this.aimX = CX + Math.cos(a) * r;
    this.aimY = CY + Math.sin(a) * r;
    this.aiTimer = 0;
    this.phase = 'flying';
    this.flyProgress = 0;
    sfx.arrowRelease();
    this.emitHud();
  }

  triggerAction(): void {
    if (this.status !== 'playing' || this.phase === 'flying' || this.isAiTurn()) return;

    if (this.phase === 'aimX') {
      sfx.tap();
      this.phase = 'aimY';
      this.oscTime = 0;
      this.emitHud();
    } else if (this.phase === 'aimY') {
      sfx.arrowRelease();
      this.phase = 'flying';
      this.flyProgress = 0;
      this.emitHud();
    }
  }

  private scoreDart(x: number, y: number): { pts: number; label: string; bullseye: boolean } {
    const dx = x - CX;
    const dy = y - CY;
    const dist = Math.hypot(dx, dy);

    if (dist <= 13) return { pts: 50, label: 'BULLSEYE +50', bullseye: true };
    if (dist <= 28) return { pts: 25, label: 'BULL +25', bullseye: true };
    if (dist > BOARD_R) return { pts: 0, label: 'MISS', bullseye: false };

    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90 + 9;
    if (deg < 0) deg += 360;
    const sectorIdx = Math.floor(deg / 18) % 20;
    const base = SECTORS[sectorIdx];

    if (dist >= 102 && dist <= 118) {
      return { pts: base * 3, label: `TRIPLE ${base} (+${base * 3})`, bullseye: false };
    }
    if (dist >= 160 && dist <= 178) {
      return { pts: base * 2, label: `DOUBLE ${base} (+${base * 2})`, bullseye: false };
    }
    return { pts: base, label: `+${base}`, bullseye: false };
  }

  private resolveLanding(): void {
    const res = this.scoreDart(this.aimX, this.aimY);
    sfx.arrowThud(res.bullseye);
    this.darts.push({ x: this.aimX, y: this.aimY, owner: this.turn });
    this.lastHitLabel = res.label;

    if (this.turn === 1) {
      this.p1Score += res.pts;
      this.p1Throws += 1;
    } else {
      this.p2Score += res.pts;
      this.p2Throws += 1;
    }

    this.particles.burst(
      this.aimX,
      this.aimY,
      res.bullseye ? '#EAB344' : this.skin.palette.particle,
      res.bullseye ? 18 : 9,
      res.bullseye ? 170 : 100,
      120
    );
    this.particles.popup(this.aimX, this.aimY - 14, res.label, res.bullseye ? '#F5D37E' : '#FFFBF2');

    // Check game end
    if (this.p1Throws >= MAX_THROWS_PER_PLAYER && this.p2Throws >= MAX_THROWS_PER_PLAYER) {
      this.status = 'gameover';
      this.winner =
        this.p1Score > this.p2Score
            ? 1
            : this.p2Score > this.p1Score
              ? 2
              : 0;
      sfx.victory();
      this.emitHud();
      return;
    }

    this.turn = this.turn === 1 ? 2 : 1;
    this.phase = 'aimX';
    this.oscTime = 0;
    this.emitHud();
  }

  private emitHud(): void {
    const used = this.turn === 1 ? this.p1Throws : this.p2Throws;
    this.onHudChange({
      p1Score: this.p1Score,
      p2Score: this.p2Score,
      turn: this.turn,
      throwsLeft: MAX_THROWS_PER_PLAYER - used,
      phase: this.phase,
      lastHitLabel: this.lastHitLabel,
      status: this.status,
      winner: this.winner,
    });
  }

  private update(dt: number): void {
    this.particles.update(dt);
    if (this.status !== 'playing') return;

    const speed = this.difficulty === 'easy' ? 1.8 : this.difficulty === 'medium' ? 2.5 : 3.35;

    if (this.isAiTurn() && this.phase !== 'flying') {
      this.aiTimer += dt;
      if (this.aiTimer >= 0.8) this.aiThrow();
    } else if (this.phase === 'aimX') {
      this.oscTime += dt * speed;
      this.aimX = CX + Math.sin(this.oscTime) * (BOARD_R - 8);
    } else if (this.phase === 'aimY') {
      this.oscTime += dt * speed;
      this.aimY = CY + Math.sin(this.oscTime) * (BOARD_R - 8);
    } else if (this.phase === 'flying') {
      this.flyProgress += dt * 4.5;
      if (this.flyProgress >= 1) {
        this.flyProgress = 1;
        this.resolveLanding();
      }
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const pal = this.skin.palette;

    // Saloon wall backdrop
    ctx.fillStyle = pal.surface;
    ctx.fillRect(0, 0, DART_WIDTH, DART_HEIGHT);

    // Outer wooden dartboard surround
    ctx.fillStyle = '#18120F';
    ctx.beginPath();
    ctx.arc(CX, CY, BOARD_R + 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.accent;
    ctx.stroke();

    // 20 sectors
    for (let i = 0; i < 20; i++) {
      const a0 = ((i * 18 - 99) * Math.PI) / 180;
      const a1 = (((i + 1) * 18 - 99) * Math.PI) / 180;
      const isEven = i % 2 === 0;

      // Single outer
      ctx.beginPath();
      ctx.moveTo(CX, CY);
      ctx.arc(CX, CY, 160, a0, a1);
      ctx.closePath();
      ctx.fillStyle = isEven ? '#1E1815' : pal.highlight;
      ctx.fill();

      // Double ring (160..178)
      ctx.beginPath();
      ctx.arc(CX, CY, 178, a0, a1);
      ctx.arc(CX, CY, 160, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = isEven ? pal.primary : pal.secondary;
      ctx.fill();

      // Triple ring (102..118)
      ctx.beginPath();
      ctx.arc(CX, CY, 118, a0, a1);
      ctx.arc(CX, CY, 102, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = isEven ? pal.primary : pal.secondary;
      ctx.fill();

      // Divider wire
      ctx.strokeStyle = 'rgba(247, 241, 229, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(CX, CY);
      ctx.lineTo(CX + Math.cos(a0) * BOARD_R, CY + Math.sin(a0) * BOARD_R);
      ctx.stroke();

      // Sector number on outer ring
      const midA = (a0 + a1) / 2;
      const tx = CX + Math.cos(midA) * (BOARD_R + 15);
      const ty = CY + Math.sin(midA) * (BOARD_R + 15);
      ctx.fillStyle = '#F7F1E5';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(SECTORS[i]), tx, ty);
    }

    // Bullseye (outer green 25, inner crimson/gold 50)
    ctx.beginPath();
    ctx.arc(CX, CY, 28, 0, Math.PI * 2);
    ctx.fillStyle = pal.secondary;
    ctx.fill();
    ctx.strokeStyle = '#F7F1E5';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(CX, CY, 13, 0, Math.PI * 2);
    ctx.fillStyle = pal.primary;
    ctx.fill();
    ctx.stroke();

    // Stuck darts
    for (const d of this.darts) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(14, -14);
      ctx.stroke();

      ctx.fillStyle = d.owner === 1 ? '#F2C14E' : '#85C49E';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#18120F';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Feather fletching
      ctx.fillStyle = d.owner === 1 ? pal.primary : pal.secondary;
      ctx.beginPath();
      ctx.moveTo(10, -10);
      ctx.lineTo(22, -26);
      ctx.lineTo(14, -22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Aiming crosshair guides
    if (this.status === 'playing' && this.phase !== 'flying' && !this.isAiTurn()) {
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 211, 126, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      if (this.phase === 'aimX') {
        ctx.beginPath();
        ctx.moveTo(this.aimX, CY - BOARD_R - 8);
        ctx.lineTo(this.aimX, CY + BOARD_R + 8);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(this.aimX, CY - BOARD_R - 8);
        ctx.lineTo(this.aimX, CY + BOARD_R + 8);
        ctx.moveTo(CX - BOARD_R - 8, this.aimY);
        ctx.lineTo(CX + BOARD_R + 8, this.aimY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(this.aimX, this.aimY, 10, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Flying arrow zoom animation
    if (this.phase === 'flying') {
      const s = 2.6 - this.flyProgress * 1.6;
      ctx.save();
      ctx.translate(this.aimX, this.aimY + (1 - this.flyProgress) * 40);
      ctx.scale(s, s);
      ctx.fillStyle = '#F2C14E';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    this.particles.render(ctx);
  }
}
