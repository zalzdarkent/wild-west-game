import type { Difficulty } from '../../data/games';
import type { SkinDefinition } from '../../data/skins';
import { createFixedLoop, setupHiDPICanvas } from '../../engine/gameLoop';
import { ParticlePool } from '../../engine/particles';
import { sfx } from '../../audio/sfx';
import type { CrowdEvent } from '../../components/SaloonCrowdStage';

export const DART_WIDTH = 600;
export const DART_HEIGHT = 460;
const CX = 285;
const CY = 230;
const BOARD_R = 148;
const DOUBLE_INNER_R = 132;
const TRIPLE_OUTER_R = 98;
const TRIPLE_INNER_R = 84;
const OUTER_BULL_R = 23;
const INNER_BULL_R = 11;

const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const MAX_THROWS_SCORE_MODE = 6;
const MAX_TURNS_301 = 10;
const DARTS_PER_TURN_301 = 3;

export type DartRuleMode = 'score' | '301';

interface StuckDart {
  x: number;
  y: number;
  owner: 1 | 2;
  angle: number;
  wobble: number;
}

export interface DartHudState {
  ruleMode: DartRuleMode;
  p1Score: number;
  p2Score: number;
  turn: 1 | 2;
  throwsLeft: number;
  turnNumber: number;
  phase: 'aimX' | 'aimY' | 'power' | 'flying';
  lastHitLabel: string;
  status: 'playing' | 'gameover';
  winner: 0 | 1 | 2;
  crowdEvent?: CrowdEvent | null;
}

// Painted art is optional: until files exist in public/assets/ingame/saloon-dart-throw/,
// the procedural saloon wall, brass-riveted frame, hand, and feathered darts are drawn.
function loadArt(file: string): HTMLImageElement {
  const img = new Image();
  img.src = `/assets/ingame/saloon-dart-throw/${file}`;
  return img;
}
const ready = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;

export class DartEngine {
  private ctx: CanvasRenderingContext2D;
  private loop: ReturnType<typeof createFixedLoop>;
  private particles = new ParticlePool(80, 16);
  private mode: '1P' | '2P';
  private ruleMode: DartRuleMode = 'score';
  private difficulty: Difficulty;
  private skin: SkinDefinition;
  private onHudChange: (hud: DartHudState) => void;

  private art = {
    bg: loadArt('bg.jpg'),
    frame: loadArt('frame.png'),
    hand: loadArt('hand.png'),
    dartP1: loadArt('dart-p1.png'),
    dartP2: loadArt('dart-p2.png'),
  };

  private darts: StuckDart[] = [];
  private p1Score = 0;
  private p2Score = 0;
  private turn: 1 | 2 = 1;
  private p1Throws = 0;
  private p2Throws = 0;

  // 301 turn tracking
  private turnDartsLeft = DARTS_PER_TURN_301;
  private turnStartScore = 301;
  private p1Turns = 0;
  private p2Turns = 0;

  private phase: 'aimX' | 'aimY' | 'power' | 'flying' = 'aimX';
  private oscTime = 0;
  private aimX = CX;
  private aimY = CY;
  private power = 0.75; // 0..1; sweet spot 0.62..0.88
  private targetX = CX;
  private targetY = CY;
  private flyStartX = DART_WIDTH - 125;
  private flyStartY = DART_HEIGHT - 125;
  private flyProgress = 0;
  private handSwing = 0;
  private boardShake = 0;
  private lastHitLabel = '';
  private status: 'playing' | 'gameover' = 'playing';
  private winner: 0 | 1 | 2 = 0;
  private aiTimer = 0;
  private crowdSeq = 0;
  private lastCrowdEvent: CrowdEvent | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    mode: '1P' | '2P',
    difficulty: Difficulty,
    skin: SkinDefinition,
    onHudChange: (hud: DartHudState) => void,
    ruleMode: DartRuleMode = 'score'
  ) {
    this.ctx = setupHiDPICanvas(canvas, DART_WIDTH, DART_HEIGHT, 2);
    this.mode = mode;
    this.ruleMode = ruleMode;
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

  setRuleMode(next: DartRuleMode): void {
    if (this.ruleMode === next) return;
    this.ruleMode = next;
    this.reset();
  }

  reset(): void {
    this.particles.clear();
    this.darts = [];
    const startScore = this.ruleMode === '301' ? 301 : 0;
    this.p1Score = startScore;
    this.p2Score = startScore;
    this.turn = 1;
    this.p1Throws = 0;
    this.p2Throws = 0;
    this.turnDartsLeft = DARTS_PER_TURN_301;
    this.turnStartScore = startScore;
    this.p1Turns = 0;
    this.p2Turns = 0;
    this.phase = 'aimX';
    this.oscTime = 0;
    this.aimX = CX;
    this.aimY = CY;
    this.power = 0.75;
    this.targetX = CX;
    this.targetY = CY;
    this.flyProgress = 0;
    this.handSwing = 0;
    this.boardShake = 0;
    this.lastHitLabel = '';
    this.status = 'playing';
    this.winner = 0;
    this.aiTimer = 0;
    this.emitHud();
  }

  private isAiTurn(): boolean {
    return this.mode === '1P' && this.turn === 2;
  }

  private sectorAngle(sectorVal: number): number {
    const idx = SECTORS.indexOf(sectorVal);
    return ((idx * 18 - 90) * Math.PI) / 180;
  }

  private pickAiTarget(): { x: number; y: number } {
    if (this.ruleMode === '301') {
      const rem = this.p2Score;
      // Check if an exact double-out or single-out is available
      if (rem === 50) return { x: CX, y: CY };
      if (rem <= 40 && rem % 2 === 0) {
        const a = this.sectorAngle(rem / 2);
        const r = (DOUBLE_INNER_R + BOARD_R) / 2;
        return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r };
      }
      if (this.difficulty === 'easy' && rem <= 20) {
        const a = this.sectorAngle(rem);
        const r = (TRIPLE_OUTER_R + DOUBLE_INNER_R) / 2;
        return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r };
      }
      if (rem > 60) {
        // Aim for Triple 20
        const a = this.sectorAngle(20);
        const r = (TRIPLE_INNER_R + TRIPLE_OUTER_R) / 2;
        return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r };
      }
      // Aim to leave 32 or 40
      const goal = rem > 40 ? rem - 40 : rem > 32 ? rem - 32 : 16;
      const clamped = Math.max(1, Math.min(20, goal));
      const a = this.sectorAngle(clamped);
      const r = (TRIPLE_OUTER_R + DOUBLE_INNER_R) / 2;
      return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r };
    }

    // Score mode: aim for Triple 20 or Bullseye
    if (Math.random() < 0.65) {
      const a = this.sectorAngle(20);
      const r = (TRIPLE_INNER_R + TRIPLE_OUTER_R) / 2;
      return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r };
    }
    return { x: CX, y: CY };
  }

  private aiThrow(): void {
    const target = this.pickAiTarget();
    const spread = this.difficulty === 'easy' ? 145 : this.difficulty === 'medium' ? 88 : 48;
    const r = Math.random() * spread;
    const a = Math.random() * Math.PI * 2;
    this.targetX = target.x + Math.cos(a) * r;
    this.targetY = target.y + Math.sin(a) * r;
    this.aimX = this.targetX;
    this.aimY = this.targetY;
    this.aiTimer = 0;
    this.flyStartX = 110;
    this.flyStartY = DART_HEIGHT - 60;
    this.phase = 'flying';
    this.flyProgress = 0;
    this.handSwing = 0;
    sfx.dartThrow();
    this.emitHud();
  }

  triggerAction(): void {
    if (this.status !== 'playing' || this.phase === 'flying' || this.isAiTurn()) return;

    if (this.phase === 'aimX') {
      sfx.dartLock(1);
      this.phase = 'aimY';
      this.oscTime = 0;
      this.emitHud();
    } else if (this.phase === 'aimY') {
      sfx.dartLock(2);
      this.phase = 'power';
      this.oscTime = 0;
      this.emitHud();
    } else if (this.phase === 'power') {
      sfx.dartLock(3);
      sfx.dartThrow();
      // Sweet spot: 0.62..0.88 -> 0 drop; outside adds 0..38 px drop
      const distFromSweet =
        this.power >= 0.62 && this.power <= 0.88
          ? 0
          : this.power < 0.62
            ? 0.62 - this.power
            : this.power - 0.88;
      const drop = Math.min(38, distFromSweet * 62);
      this.targetX = this.aimX;
      this.targetY = this.aimY + drop;
      const swayX = (this.aimX - CX) * 0.14;
      this.flyStartX = DART_WIDTH - 118 + swayX;
      this.flyStartY = DART_HEIGHT - 128;
      this.phase = 'flying';
      this.flyProgress = 0;
      this.handSwing = 1;
      this.emitHud();
    }
  }

  private scoreDart(x: number, y: number): {
    pts: number;
    label: string;
    kind: 'normal' | 'double' | 'triple' | 'bullseye' | 'miss';
    isDoubleOut: boolean;
    nearWire: boolean;
  } {
    const dx = x - CX;
    const dy = y - CY;
    const dist = Math.hypot(dx, dy);

    const ringEdges = [INNER_BULL_R, OUTER_BULL_R, TRIPLE_INNER_R, TRIPLE_OUTER_R, DOUBLE_INNER_R, BOARD_R];
    const nearRing = ringEdges.some((r) => Math.abs(dist - r) <= 1.8);

    if (dist <= INNER_BULL_R) {
      return { pts: 50, label: 'BULLSEYE +50', kind: 'bullseye', isDoubleOut: true, nearWire: nearRing };
    }
    if (dist <= OUTER_BULL_R) {
      return { pts: 25, label: 'BULL +25', kind: 'bullseye', isDoubleOut: false, nearWire: nearRing };
    }
    if (dist > BOARD_R) {
      return { pts: 0, label: 'MISS', kind: 'miss', isDoubleOut: false, nearWire: false };
    }

    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90 + 9;
    if (deg < 0) deg += 360;
    const sectorIdx = Math.floor(deg / 18) % 20;
    const base = SECTORS[sectorIdx];
    const nearSpoke = deg % 18 <= 0.9 || deg % 18 >= 17.1;
    const nearWire = nearRing || nearSpoke;

    if (dist >= TRIPLE_INNER_R && dist <= TRIPLE_OUTER_R) {
      return {
        pts: base * 3,
        label: `TRIPLE ${base} (+${base * 3})`,
        kind: 'triple',
        isDoubleOut: false,
        nearWire,
      };
    }
    if (dist >= DOUBLE_INNER_R && dist <= BOARD_R) {
      return {
        pts: base * 2,
        label: `DOUBLE ${base} (+${base * 2})`,
        kind: 'double',
        isDoubleOut: true,
        nearWire,
      };
    }
    return { pts: base, label: `+${base}`, kind: 'normal', isDoubleOut: false, nearWire };
  }

  private resolveLanding(): void {
    const res = this.scoreDart(this.targetX, this.targetY);
    if (res.nearWire && res.kind !== 'miss') {
      sfx.dartStick('wire');
    }
    sfx.dartStick(res.kind);

    this.darts.push({
      x: this.targetX,
      y: this.targetY,
      owner: this.turn,
      angle: (Math.random() - 0.5) * 0.14,
      wobble: res.kind === 'miss' ? 0.35 : 1,
    });
    this.boardShake = res.kind === 'miss' ? 0.04 : res.kind === 'bullseye' || res.kind === 'triple' ? 0.14 : 0.08;
    this.lastHitLabel = res.label;

    const isBig = res.kind === 'bullseye' || res.kind === 'triple' || res.kind === 'double';
    this.lastCrowdEvent = {
      seq: ++this.crowdSeq,
      kind: res.kind === 'miss' ? 'miss' : isBig ? 'big' : 'hit',
    };
    this.particles.burst(
      this.targetX,
      this.targetY,
      res.kind === 'bullseye' ? '#F5D37E' : res.kind === 'triple' ? '#E8734A' : this.skin.palette.particle,
      isBig ? 20 : 8,
      isBig ? 185 : 95,
      120
    );

    if (this.ruleMode === '301') {
      this.resolve301Turn(res);
      return;
    }

    // Score mode (6 throws per player)
    this.particles.popup(
      this.targetX,
      this.targetY - 14,
      res.label,
      res.kind === 'bullseye' || res.kind === 'triple' ? '#F5D37E' : '#FFFBF2'
    );

    if (this.turn === 1) {
      this.p1Score += res.pts;
      this.p1Throws += 1;
    } else {
      this.p2Score += res.pts;
      this.p2Throws += 1;
    }

    if (this.p1Throws >= MAX_THROWS_SCORE_MODE && this.p2Throws >= MAX_THROWS_SCORE_MODE) {
      this.status = 'gameover';
      this.winner = this.p1Score > this.p2Score ? 1 : this.p2Score > this.p1Score ? 2 : 0;
      sfx.victory();
      this.emitHud();
      return;
    }

    this.turn = this.turn === 1 ? 2 : 1;
    this.phase = 'aimX';
    this.oscTime = 0;
    this.emitHud();
  }

  private resolve301Turn(res: ReturnType<DartEngine['scoreDart']>): void {
    const current = this.turn === 1 ? this.p1Score : this.p2Score;
    const next = current - res.pts;
    const requireDouble = this.difficulty !== 'easy';
    const isBust =
      next < 0 ||
      (requireDouble && next === 1) ||
      (next === 0 && requireDouble && !res.isDoubleOut);

    if (isBust) {
      sfx.dartBust();
      this.lastHitLabel = 'BUST!';
      this.lastCrowdEvent = { seq: ++this.crowdSeq, kind: 'miss' };
      this.particles.popup(this.targetX, this.targetY - 16, 'BUST!', '#F87171');
      if (this.turn === 1) {
        this.p1Score = this.turnStartScore;
        this.p1Turns += 1;
      } else {
        this.p2Score = this.turnStartScore;
        this.p2Turns += 1;
      }
      this.advance301Turn();
      return;
    }

    if (this.turn === 1) this.p1Score = next;
    else this.p2Score = next;

    this.particles.popup(
      this.targetX,
      this.targetY - 14,
      res.pts > 0 ? `-${res.pts} (${next})` : 'MISS',
      res.kind === 'bullseye' || res.kind === 'triple' ? '#F5D37E' : '#FFFBF2'
    );

    if (next === 0) {
      this.status = 'gameover';
      this.winner = this.turn;
      sfx.victory();
      this.emitHud();
      return;
    }

    this.turnDartsLeft -= 1;
    if (this.turnDartsLeft <= 0) {
      if (this.turn === 1) this.p1Turns += 1;
      else this.p2Turns += 1;
      this.advance301Turn();
      return;
    }

    this.phase = 'aimX';
    this.oscTime = 0;
    this.emitHud();
  }

  private advance301Turn(): void {
    if (this.p1Turns >= MAX_TURNS_301 && this.p2Turns >= MAX_TURNS_301) {
      this.status = 'gameover';
      // Lowest remaining score wins in 301
      this.winner = this.p1Score < this.p2Score ? 1 : this.p2Score < this.p1Score ? 2 : 0;
      sfx.victory();
      this.emitHud();
      return;
    }

    this.turn = this.turn === 1 ? 2 : 1;
    this.turnDartsLeft = DARTS_PER_TURN_301;
    this.turnStartScore = this.turn === 1 ? this.p1Score : this.p2Score;
    // Clear board between turns in 301 so it stays readable
    this.darts = [];
    this.phase = 'aimX';
    this.oscTime = 0;
    this.emitHud();
  }

  private emitHud(): void {
    const throwsLeft =
      this.ruleMode === '301'
        ? this.turnDartsLeft
        : MAX_THROWS_SCORE_MODE - (this.turn === 1 ? this.p1Throws : this.p2Throws);

    const turnNumber =
      this.ruleMode === '301'
        ? (this.turn === 1 ? this.p1Turns : this.p2Turns) + 1
        : (this.turn === 1 ? this.p1Throws : this.p2Throws) + 1;

    this.onHudChange({
      ruleMode: this.ruleMode,
      p1Score: this.p1Score,
      p2Score: this.p2Score,
      turn: this.turn,
      throwsLeft,
      turnNumber,
      phase: this.phase,
      lastHitLabel: this.lastHitLabel,
      status: this.status,
      winner: this.winner,
      crowdEvent: this.lastCrowdEvent,
    });
  }

  private update(dt: number): void {
    this.particles.update(dt);
    if (this.boardShake > 0) this.boardShake = Math.max(0, this.boardShake - dt);
    if (this.handSwing > 0) this.handSwing = Math.max(0, this.handSwing - dt * 3.2);
    for (const d of this.darts) {
      if (d.wobble > 0) d.wobble = Math.max(0, d.wobble - dt * 2.8);
    }
    if (this.status !== 'playing') return;

    const speed = this.difficulty === 'easy' ? 1.8 : this.difficulty === 'medium' ? 2.5 : 3.35;

    if (this.isAiTurn() && this.phase !== 'flying') {
      this.aiTimer += dt;
      if (this.aiTimer >= 0.72) this.aiThrow();
    } else if (this.phase === 'aimX') {
      this.oscTime += dt * speed;
      this.aimX = CX + Math.sin(this.oscTime) * (BOARD_R - 6);
    } else if (this.phase === 'aimY') {
      this.oscTime += dt * speed;
      this.aimY = CY + Math.sin(this.oscTime) * (BOARD_R - 6);
    } else if (this.phase === 'power') {
      this.oscTime += dt * (speed * 1.15);
      this.power = (Math.sin(this.oscTime) + 1) / 2;
    } else if (this.phase === 'flying') {
      this.flyProgress += dt * 3.4;
      if (this.flyProgress >= 1) {
        this.flyProgress = 1;
        this.resolveLanding();
      }
    }
  }

  private drawFeatheredDart(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    owner: 1 | 2,
    stuckAngle = 0,
    wobble = 0,
    isFlying = false
  ): void {
    const sprite = owner === 1 ? this.art.dartP1 : this.art.dartP2;
    if (ready(sprite)) {
      const h = isFlying ? 52 : 34;
      const w = (h * sprite.naturalWidth) / sprite.naturalHeight;
      const vib = wobble > 0 ? Math.sin(wobble * 36) * wobble * 0.14 : 0;

      ctx.save();
      ctx.translate(x, y);

      if (!isFlying) {
        // Puncture mark on the sisal board
        ctx.fillStyle = 'rgba(12, 8, 5, 0.85)';
        ctx.beginPath();
        ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
        ctx.fill();

        // Cast shadow on the board angled down-right to give 3D depth
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(16, 12);
        ctx.stroke();
        ctx.restore();

        // Foreshorten slightly so the dart looks embedded into the board, not lying flat
        ctx.rotate(stuckAngle + vib);
        ctx.scale(0.76, 0.82);
      } else {
        ctx.rotate(stuckAngle);
      }

      // Needle tip sits at the top-left of the trimmed sprite
      ctx.drawImage(sprite, -w * 0.04, -h * 0.04, w, h);
      ctx.restore();
      return;
    }

    const pal = this.skin.palette;
    ctx.save();
    ctx.translate(x, y);

    // Shadow on board
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(18, -14);
    ctx.stroke();

    // Brass barrel
    ctx.strokeStyle = '#C99B3B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(12, -16);
    ctx.stroke();

    // Tip ring
    ctx.fillStyle = owner === 1 ? '#F2C14E' : '#85C49E';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#18120F';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Fletching feathers
    ctx.fillStyle = owner === 1 ? pal.primary : pal.secondary;
    ctx.beginPath();
    ctx.moveTo(10, -13);
    ctx.lineTo(24, -29);
    ctx.lineTo(15, -24);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(10, -13);
    ctx.lineTo(18, -32);
    ctx.lineTo(11, -21);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  private drawHand(ctx: CanvasRenderingContext2D): void {
    const baseX = DART_WIDTH - 108;
    const baseY = DART_HEIGHT - 12;
    const swayX = this.phase === 'aimX' || this.phase === 'aimY' ? (this.aimX - CX) * 0.14 : 0;

    // Throw arm motion: quick snap forward & up, then dip slightly out of frame on release
    let swingY = 0;
    let swingRot = 0;
    let handAlpha = 1;
    if (this.phase === 'flying') {
      const t = this.flyProgress;
      if (t < 0.25) {
        const snap = t / 0.25;
        swingY = -36 * Math.sin(snap * Math.PI * 0.5);
        swingRot = -0.14 * snap;
      } else {
        const follow = (t - 0.25) / 0.75;
        swingY = -36 + follow * 72;
        swingRot = -0.14 + follow * 0.22;
        handAlpha = Math.max(0.25, 1 - follow * 0.75);
      }
    }

    ctx.save();
    ctx.globalAlpha = handAlpha;
    ctx.translate(baseX + swayX, baseY + swingY);
    ctx.rotate(swingRot);

    if (ready(this.art.hand)) {
      const h = 155;
      const w = (h * this.art.hand.naturalWidth) / this.art.hand.naturalHeight;
      ctx.drawImage(this.art.hand, -w * 0.5, -h + 18, w, h);
      ctx.restore();
      return;
    }

    // Procedural cowboy sleeve & hand pinching a dart
    ctx.fillStyle = '#5A3A24';
    ctx.beginPath();
    ctx.roundRect(-24, -46, 52, 72, 10);
    ctx.fill();
    ctx.fillStyle = '#8C5B38';
    ctx.fillRect(-24, -52, 52, 10);

    // Hand
    ctx.fillStyle = '#D9A77C';
    ctx.beginPath();
    ctx.ellipse(-2, -64, 20, 22, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3B2516';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Dart held before release
    if (this.phase !== 'flying' && !this.isAiTurn()) {
      ctx.strokeStyle = '#C99B3B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-4, -72);
      ctx.lineTo(-14, -108);
      ctx.stroke();
      ctx.fillStyle = this.turn === 1 ? this.skin.palette.primary : this.skin.palette.secondary;
      ctx.beginPath();
      ctx.moveTo(-4, -72);
      ctx.lineTo(4, -58);
      ctx.lineTo(-8, -60);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  private drawPowerMeter(ctx: CanvasRenderingContext2D): void {
    const mx = DART_WIDTH - 46;
    const my = 86;
    const mw = 20;
    const mh = 230;

    ctx.save();
    ctx.fillStyle = 'rgba(24, 18, 15, 0.85)';
    ctx.beginPath();
    ctx.roundRect(mx - 6, my - 24, mw + 12, mh + 36, 10);
    ctx.fill();
    ctx.strokeStyle = '#C99B3B';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#F7F1E5';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PWR', mx + mw / 2, my - 9);

    // Track
    ctx.fillStyle = '#33261E';
    ctx.beginPath();
    ctx.roundRect(mx, my, mw, mh, 6);
    ctx.fill();

    // Sweet spot zone (0.62 .. 0.88 from bottom -> y = mh*(1-0.88) .. mh*(1-0.62))
    const sweetTop = my + mh * (1 - 0.88);
    const sweetH = mh * (0.88 - 0.62);
    ctx.fillStyle = 'rgba(90, 168, 105, 0.65)';
    ctx.fillRect(mx + 2, sweetTop, mw - 4, sweetH);

    // Indicator bar
    const indY = my + mh * (1 - this.power);
    const inSweet = this.power >= 0.62 && this.power <= 0.88;
    ctx.fillStyle = inSweet ? '#85E89D' : '#F5D37E';
    ctx.beginPath();
    ctx.roundRect(mx - 3, indY - 3, mw + 6, 6, 3);
    ctx.fill();

    ctx.restore();
  }

  private render(): void {
    const ctx = this.ctx;
    const pal = this.skin.palette;
    ctx.imageSmoothingQuality = 'high';

    // 1. Transparent when bg.jpg is rendered as unified full-page saloon wall
    ctx.clearRect(0, 0, DART_WIDTH, DART_HEIGHT);
    if (!ready(this.art.bg)) {
      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, DART_WIDTH, DART_HEIGHT);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.lineWidth = 2;
      for (let x = 0; x < DART_WIDTH; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, DART_HEIGHT);
        ctx.stroke();
      }
    }

    ctx.save();
    if (this.boardShake > 0) {
      const m = this.boardShake * 26;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }

    // 2. Outer wooden dartboard surround (or painted frame)
    ctx.fillStyle = '#18120F';
    ctx.beginPath();
    ctx.arc(CX, CY, BOARD_R + 26, 0, Math.PI * 2);
    ctx.fill();

    if (ready(this.art.frame)) {
      const size = 456;
      ctx.drawImage(this.art.frame, CX - size / 2, CY - size / 2, size, size);
    } else {
      ctx.lineWidth = 5;
      ctx.strokeStyle = pal.accent;
      ctx.stroke();

      // Brass rivets around wooden ring
      ctx.fillStyle = '#D9A441';
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.arc(CX + Math.cos(a) * (BOARD_R + 19), CY + Math.sin(a) * (BOARD_R + 19), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. 20 sectors (always code-drawn so hitboxes match scoring)
    for (let i = 0; i < 20; i++) {
      const a0 = ((i * 18 - 99) * Math.PI) / 180;
      const a1 = (((i + 1) * 18 - 99) * Math.PI) / 180;
      const isEven = i % 2 === 0;

      // Single outer
      ctx.beginPath();
      ctx.moveTo(CX, CY);
      ctx.arc(CX, CY, DOUBLE_INNER_R, a0, a1);
      ctx.closePath();
      ctx.fillStyle = isEven ? '#1E1815' : pal.highlight;
      ctx.fill();

      // Double ring
      ctx.beginPath();
      ctx.arc(CX, CY, BOARD_R, a0, a1);
      ctx.arc(CX, CY, DOUBLE_INNER_R, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = isEven ? pal.primary : pal.secondary;
      ctx.fill();

      // Triple ring
      ctx.beginPath();
      ctx.arc(CX, CY, TRIPLE_OUTER_R, a0, a1);
      ctx.arc(CX, CY, TRIPLE_INNER_R, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = isEven ? pal.primary : pal.secondary;
      ctx.fill();

      // Brass divider wire
      ctx.strokeStyle = 'rgba(247, 241, 229, 0.42)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(CX, CY);
      ctx.lineTo(CX + Math.cos(a0) * BOARD_R, CY + Math.sin(a0) * BOARD_R);
      ctx.stroke();

      // Sector number
      const midA = (a0 + a1) / 2;
      const tx = CX + Math.cos(midA) * (BOARD_R + 12);
      const ty = CY + Math.sin(midA) * (BOARD_R + 12);
      ctx.fillStyle = '#F7F1E5';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(SECTORS[i]), tx, ty);
    }

    // Ring wires
    ctx.strokeStyle = 'rgba(247, 241, 229, 0.42)';
    ctx.lineWidth = 1.15;
    for (const r of [TRIPLE_INNER_R, TRIPLE_OUTER_R, DOUBLE_INNER_R, BOARD_R]) {
      ctx.beginPath();
      ctx.arc(CX, CY, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Bullseye
    ctx.beginPath();
    ctx.arc(CX, CY, OUTER_BULL_R, 0, Math.PI * 2);
    ctx.fillStyle = pal.secondary;
    ctx.fill();
    ctx.strokeStyle = '#F7F1E5';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(CX, CY, INNER_BULL_R, 0, Math.PI * 2);
    ctx.fillStyle = pal.primary;
    ctx.fill();
    ctx.stroke();

    // 4. Stuck darts
    for (const d of this.darts) {
      this.drawFeatheredDart(ctx, d.x, d.y, d.owner, d.angle, d.wobble, false);
    }

    // 5. Aiming crosshair guides
    if (this.status === 'playing' && this.phase !== 'flying' && !this.isAiTurn()) {
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 211, 126, 0.88)';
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

    // 6. Flying dart parabolic 3D arc animation from hand to target
    if (this.phase === 'flying') {
      const t = this.flyProgress;
      const easeOut = 1 - Math.pow(1 - t, 2.2);
      const curX = this.flyStartX + (this.targetX - this.flyStartX) * easeOut;
      const arcLift = Math.sin(t * Math.PI) * 58;
      const curY = this.flyStartY + (this.targetY - this.flyStartY) * easeOut - arcLift;
      const s = 1.95 - easeOut * 0.95;

      // Converging shadow on the board as the dart approaches
      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${0.12 + easeOut * 0.25})`;
      ctx.beginPath();
      ctx.ellipse(
        this.targetX + (1 - easeOut) * 28,
        this.targetY + (1 - easeOut) * 24,
        4 + (1 - easeOut) * 8,
        2.5 + (1 - easeOut) * 5,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      const flyAngle = -0.32 * (1 - easeOut);
      ctx.save();
      ctx.translate(curX, curY);
      ctx.scale(s, s);
      this.drawFeatheredDart(ctx, 0, 0, this.turn, flyAngle, 0, true);
      ctx.restore();
    }

    ctx.restore(); // end boardShake

    // 7. Power meter & cowboy hand
    if (this.status === 'playing' && !this.isAiTurn()) {
      this.drawPowerMeter(ctx);
    }
    this.drawHand(ctx);

    this.particles.render(ctx);
  }
}
