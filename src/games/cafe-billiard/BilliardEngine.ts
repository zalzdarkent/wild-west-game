import type { Difficulty } from '../../data/games';
import type { SkinDefinition } from '../../data/skins';
import { createFixedLoop, setupHiDPICanvas } from '../../engine/gameLoop';
import { ParticlePool } from '../../engine/particles';
import { sfx } from '../../audio/sfx';

export const BILLIARD_WIDTH = 760;
export const BILLIARD_HEIGHT = 420;
const RAIL = 38;
const PLAY_L = RAIL;
const PLAY_R = BILLIARD_WIDTH - RAIL;
const PLAY_T = RAIL;
const PLAY_B = BILLIARD_HEIGHT - RAIL;
const PLAY_W = PLAY_R - PLAY_L;
const PLAY_H = PLAY_B - PLAY_T;

const BALL_R = 11;
const POCKET_R = 19;
const SUBSTEPS = 4;
const MAX_SHOT_SPEED = 980;
const MAX_DRAG = 210;
const DRAG_DEADZONE = 12;
const MIN_SHOT_POWER = 0.08;

export type BallGroup = 'solids' | 'stripes' | null;

interface Ball {
  num: number; // 0 = cue, 1-7 = solids, 8 = eight, 9-15 = stripes
  x: number;
  y: number;
  vx: number;
  vy: number;
  potted: boolean;
  pottingAnim: number; // 0..1 when falling into pocket
  pocketX: number;
  pocketY: number;
}

interface Pocket {
  x: number;
  y: number;
}

export interface BilliardHudState {
  turn: 1 | 2;
  p1Group: BallGroup;
  p2Group: BallGroup;
  p1Remaining: number[];
  p2Remaining: number[];
  ballInHand: boolean;
  aiThinking: boolean;
  powerPct: number;
  status: 'playing' | 'gameover';
  winner: 1 | 2 | null;
  message: string;
}

const BALL_COLORS: Record<number, string> = {
  0: '#FAF7F0',
  1: '#EAB308',
  2: '#2563EB',
  3: '#DC2626',
  4: '#7C3AED',
  5: '#EA580C',
  6: '#16A34A',
  7: '#881337',
  8: '#18181B',
  9: '#EAB308',
  10: '#2563EB',
  11: '#DC2626',
  12: '#7C3AED',
  13: '#EA580C',
  14: '#16A34A',
  15: '#881337',
};

export class BilliardEngine {
  private ctx: CanvasRenderingContext2D;
  private loop: ReturnType<typeof createFixedLoop>;
  private particles = new ParticlePool(64, 12);
  private mode: '1P' | '2P';
  private difficulty: Difficulty;
  private skin: SkinDefinition;
  private lang: 'id' | 'en';
  private onHudChange: (hud: BilliardHudState) => void;

  private pockets: Pocket[] = [
    { x: PLAY_L + 3, y: PLAY_T + 3 },
    { x: BILLIARD_WIDTH / 2, y: PLAY_T - 2 },
    { x: PLAY_R - 3, y: PLAY_T + 3 },
    { x: PLAY_L + 3, y: PLAY_B - 3 },
    { x: BILLIARD_WIDTH / 2, y: PLAY_B + 2 },
    { x: PLAY_R - 3, y: PLAY_B - 3 },
  ];

  private balls: Ball[] = [];
  private turn: 1 | 2 = 1;
  private p1Group: BallGroup = null;
  private p2Group: BallGroup = null;
  private ballInHand = false;
  private status: 'playing' | 'gameover' = 'playing';
  private winner: 1 | 2 | null = null;
  private message = '';

  // Shot & Aiming state
  private shotInProgress = false;
  private pottedThisTurn: number[] = [];
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private aimAngle = 0;
  private targetAimAngle = 0;
  private lockedAimAngle = 0;
  private aimLocked = false;
  private pullPower = 0; // 0..1
  private keyAimDir = 0; // -1 left, 0 none, 1 right
  private keyFineAim = false;

  // AI animation state
  private aiPhase: 'idle' | 'aiming' | 'charging' = 'idle';
  private aiTimer = 0;
  private aiTargetAngle = 0;
  private aiTargetPower = 0.6;

  constructor(
    canvas: HTMLCanvasElement,
    mode: '1P' | '2P',
    difficulty: Difficulty,
    skin: SkinDefinition,
    lang: 'id' | 'en',
    onHudChange: (hud: BilliardHudState) => void
  ) {
    this.ctx = setupHiDPICanvas(canvas, BILLIARD_WIDTH, BILLIARD_HEIGHT);
    this.mode = mode;
    this.difficulty = difficulty;
    this.skin = skin;
    this.lang = lang;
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
    this.balls = [];
    this.turn = 1;
    this.p1Group = null;
    this.p2Group = null;
    this.ballInHand = false;
    this.status = 'playing';
    this.winner = null;
    this.shotInProgress = false;
    this.pottedThisTurn = [];
    this.isDragging = false;
    this.pullPower = 0;
    this.aiPhase = 'idle';
    this.message = this.lang === 'id' ? 'Pukulan Break! Tarik stik untuk membidik.' : 'Break shot! Drag back to aim & shoot.';

    // Cue ball at head spot
    this.balls.push({
      num: 0,
      x: PLAY_L + PLAY_W * 0.25,
      y: PLAY_T + PLAY_H / 2,
      vx: 0,
      vy: 0,
      potted: false,
      pottingAnim: 0,
      pocketX: 0,
      pocketY: 0,
    });

    // Standard 8-Ball triangle rack (8-ball in center, 1 solid + 1 stripe at back corners)
    const rackOrder = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
    const footX = PLAY_L + PLAY_W * 0.72;
    const footY = PLAY_T + PLAY_H / 2;
    const dx = BALL_R * 2 * 0.875;
    const dy = BALL_R * 2.04;

    let idx = 0;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col <= row; col++) {
        const bx = footX + row * dx;
        const by = footY + (col - row / 2) * dy;
        this.balls.push({
          num: rackOrder[idx++],
          x: bx,
          y: by,
          vx: 0,
          vy: 0,
          potted: false,
          pottingAnim: 0,
          pocketX: 0,
          pocketY: 0,
        });
      }
    }

    this.aimAngle = 0;
    this.targetAimAngle = 0;
    this.lockedAimAngle = 0;
    this.aimLocked = false;
    this.keyAimDir = 0;
    this.emitHud();
  }

  private toCanvasCoords(clientX: number, clientY: number, rect: DOMRect): { x: number; y: number } {
    return {
      x: ((clientX - rect.left) / rect.width) * BILLIARD_WIDTH,
      y: ((clientY - rect.top) / rect.height) * BILLIARD_HEIGHT,
    };
  }

  handlePointerDown(clientX: number, clientY: number, rect: DOMRect): void {
    if (this.status !== 'playing' || this.shotInProgress) return;
    if (this.mode === '1P' && this.turn === 2) return;

    const pt = this.toCanvasCoords(clientX, clientY, rect);

    if (this.ballInHand) {
      const placed = this.findValidCueSpot(pt.x, pt.y);
      const cue = this.balls[0];
      cue.x = placed.x;
      cue.y = placed.y;
      cue.vx = 0;
      cue.vy = 0;
      cue.potted = false;
      this.ballInHand = false;
      sfx.tap();
      this.message = this.lang === 'id' ? 'Bola putih diletakkan! Bidik dan sodok.' : 'Cue ball placed! Aim and strike.';
      this.emitHud();
      return;
    }

    this.isDragging = true;
    this.dragStartX = pt.x;
    this.dragStartY = pt.y;
    const cue = this.balls[0];
    this.targetAimAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x);
    this.aimAngle = this.targetAimAngle;
    this.lockedAimAngle = this.aimAngle;
    this.aimLocked = false;
    this.pullPower = 0;
  }

  handlePointerMove(clientX: number, clientY: number, rect: DOMRect): void {
    const pt = this.toCanvasCoords(clientX, clientY, rect);

    if (this.ballInHand) {
      const cue = this.balls[0];
      const valid = this.findValidCueSpot(pt.x, pt.y);
      cue.x = valid.x;
      cue.y = valid.y;
      return;
    }

    const cue = this.balls[0];
    if (!this.isDragging) {
      if (!this.shotInProgress && this.status === 'playing' && !(this.mode === '1P' && this.turn === 2)) {
        this.targetAimAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x);
      }
      return;
    }

    // Project pointer drag onto the opposite direction of the locked aim axis.
    // Once the player pulls back past DRAG_DEADZONE, the aim angle locks so
    // sideways jitter while charging power never ruins the shot.
    const backX = -Math.cos(this.lockedAimAngle);
    const backY = -Math.sin(this.lockedAimAngle);
    const pullDist = (pt.x - this.dragStartX) * backX + (pt.y - this.dragStartY) * backY;

    if (pullDist > DRAG_DEADZONE) {
      this.aimLocked = true;
      this.aimAngle = this.lockedAimAngle;
      this.targetAimAngle = this.lockedAimAngle;
      const raw = Math.min(1, (pullDist - DRAG_DEADZONE) / MAX_DRAG);
      // Gentle nonlinear curve gives finer control on soft & medium shots
      const nextPower = Math.pow(raw, 1.15);
      if (Math.abs(nextPower - this.pullPower) > 0.01) {
        this.pullPower = nextPower;
        this.emitHud();
      }
      return;
    }

    // If the user returned inside the deadzone, cancel power & allow re-aiming
    if (this.pullPower !== 0) {
      this.pullPower = 0;
      this.emitHud();
    }
    this.aimLocked = false;
    const distFromCue = Math.hypot(pt.x - cue.x, pt.y - cue.y);
    if (distFromCue > 10) {
      this.targetAimAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x);
      this.lockedAimAngle = this.targetAimAngle;
    }
  }

  handlePointerUp(): void {
    if (!this.isDragging) return;
    this.isDragging = false;
    this.aimLocked = false;

    if (this.pullPower >= MIN_SHOT_POWER) {
      this.strikeCueBall(this.lockedAimAngle, this.pullPower);
    }
    this.pullPower = 0;
    this.emitHud();
  }

  cancelAim(): void {
    this.isDragging = false;
    this.aimLocked = false;
    this.pullPower = 0;
    this.emitHud();
  }

  setKeyboardAim(dir: -1 | 0 | 1, fine = false): void {
    this.keyAimDir = dir;
    this.keyFineAim = fine;
  }

  private findValidCueSpot(x: number, y: number): { x: number; y: number } {
    const cx = Math.max(PLAY_L + BALL_R + 4, Math.min(PLAY_R - BALL_R - 4, x));
    const cy = Math.max(PLAY_T + BALL_R + 4, Math.min(PLAY_B - BALL_R - 4, y));

    const overlaps = (tx: number, ty: number) =>
      this.balls.some(
        (b) => b.num !== 0 && !b.potted && Math.hypot(b.x - tx, b.y - ty) < BALL_R * 2 + 3
      );

    if (!overlaps(cx, cy)) return { x: cx, y: cy };

    // Spiral outward slightly to find nearest free spot
    for (let rad = 10; rad <= 120; rad += 10) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
        const tx = Math.max(PLAY_L + BALL_R + 4, Math.min(PLAY_R - BALL_R - 4, cx + Math.cos(a) * rad));
        const ty = Math.max(PLAY_T + BALL_R + 4, Math.min(PLAY_B - BALL_R - 4, cy + Math.sin(a) * rad));
        if (!overlaps(tx, ty)) return { x: tx, y: ty };
      }
    }
    return { x: PLAY_L + PLAY_W * 0.25, y: PLAY_T + PLAY_H / 2 };
  }

  private strikeCueBall(angle: number, power: number): void {
    const cue = this.balls[0];
    const speed = 150 + power * (MAX_SHOT_SPEED - 150);
    cue.vx = Math.cos(angle) * speed;
    cue.vy = Math.sin(angle) * speed;
    this.shotInProgress = true;
    this.pottedThisTurn = [];
    sfx.billiardStrike(power);
    this.particles.burst(
      cue.x - Math.cos(angle) * BALL_R,
      cue.y - Math.sin(angle) * BALL_R,
      '#E2E8F0',
      6,
      70,
      0
    );
  }

  private getGroupOfBall(num: number): BallGroup {
    if (num >= 1 && num <= 7) return 'solids';
    if (num >= 9 && num <= 15) return 'stripes';
    return null;
  }

  private remainingForGroup(group: BallGroup): number[] {
    if (!group) return [];
    return this.balls
      .filter((b) => !b.potted && this.getGroupOfBall(b.num) === group)
      .map((b) => b.num)
      .sort((a, b) => a - b);
  }

  private emitHud(): void {
    this.onHudChange({
      turn: this.turn,
      p1Group: this.p1Group,
      p2Group: this.p2Group,
      p1Remaining: this.remainingForGroup(this.p1Group),
      p2Remaining: this.remainingForGroup(this.p2Group),
      ballInHand: this.ballInHand,
      aiThinking: this.mode === '1P' && this.turn === 2 && this.status === 'playing',
      powerPct: Math.round(this.pullPower * 100),
      status: this.status,
      winner: this.winner,
      message: this.message,
    });
  }

  private update(dt: number): void {
    this.particles.update(dt);

    // Potting shrink animations
    for (const b of this.balls) {
      if (b.potted && b.pottingAnim > 0) {
        b.pottingAnim = Math.max(0, b.pottingAnim - dt * 5);
        b.x += (b.pocketX - b.x) * Math.min(1, dt * 14);
        b.y += (b.pocketY - b.y) * Math.min(1, dt * 14);
      }
    }

    if (this.status !== 'playing') return;

    // Smooth, jitter-free aiming interpolation & fine keyboard nudging for human turn
    if (!this.shotInProgress && !(this.mode === '1P' && this.turn === 2) && !this.ballInHand) {
      if (this.keyAimDir !== 0 && !this.aimLocked) {
        const speed = this.keyFineAim ? 0.16 : 0.6;
        this.targetAimAngle += this.keyAimDir * speed * dt;
        this.lockedAimAngle = this.targetAimAngle;
      }
      if (!this.aimLocked) {
        let diff = this.targetAimAngle - this.aimAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.aimAngle += diff * Math.min(1, dt * 16);
      }
    }

    // AI Turn Choreography
    if (!this.shotInProgress && this.mode === '1P' && this.turn === 2) {
      if (this.ballInHand) {
        const spot = this.findValidCueSpot(PLAY_L + PLAY_W * 0.28, PLAY_T + PLAY_H * (0.35 + Math.random() * 0.3));
        this.balls[0].x = spot.x;
        this.balls[0].y = spot.y;
        this.balls[0].potted = false;
        this.ballInHand = false;
      }

      if (this.aiPhase === 'idle') {
        const plan = this.computeAiShot();
        this.aiTargetAngle = plan.angle;
        this.aiTargetPower = plan.power;
        this.aiPhase = 'aiming';
        this.aiTimer = 0.55;
      } else if (this.aiPhase === 'aiming') {
        // Smoothly rotate cue toward AI target angle
        let diff = this.aiTargetAngle - this.aimAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.aimAngle += diff * Math.min(1, dt * 10);
        this.aiTimer -= dt;
        if (this.aiTimer <= 0) {
          this.aiPhase = 'charging';
          this.aiTimer = 0.42;
        }
      } else if (this.aiPhase === 'charging') {
        this.pullPower += (this.aiTargetPower - this.pullPower) * Math.min(1, dt * 8);
        this.aiTimer -= dt;
        if (this.aiTimer <= 0) {
          this.aiPhase = 'idle';
          const pwr = this.aiTargetPower;
          this.pullPower = 0;
          this.strikeCueBall(this.aiTargetAngle, pwr);
          this.emitHud();
        }
      }
      return;
    }

    if (!this.shotInProgress) return;

    const subDt = dt / SUBSTEPS;
    let anyMoving = false;

    for (let s = 0; s < SUBSTEPS; s++) {
      // Integrate & pocket checks
      for (const b of this.balls) {
        if (b.potted) continue;
        b.x += b.vx * subDt;
        b.y += b.vy * subDt;

        // Check pockets first
        let fell = false;
        for (const p of this.pockets) {
          if (Math.hypot(b.x - p.x, b.y - p.y) < POCKET_R - 1) {
            b.potted = true;
            b.vx = 0;
            b.vy = 0;
            b.pottingAnim = 1;
            b.pocketX = p.x;
            b.pocketY = p.y;
            this.pottedThisTurn.push(b.num);
            sfx.billiardPocket();
            this.particles.burst(p.x, p.y, BALL_COLORS[b.num], 10, 100, 0);
            fell = true;
            break;
          }
        }
        if (fell) continue;

        // Cushion bounces (skip near pocket mouths)
        const nearMidX = Math.abs(b.x - BILLIARD_WIDTH / 2) < POCKET_R + 2;
        const nearTopY = b.y - PLAY_T < POCKET_R + 2;
        const nearBotY = PLAY_B - b.y < POCKET_R + 2;
        const nearLeftX = b.x - PLAY_L < POCKET_R + 2;
        const nearRightX = PLAY_R - b.x < POCKET_R + 2;

        if (b.x - BALL_R < PLAY_L && !nearTopY && !nearBotY) {
          b.x = PLAY_L + BALL_R;
          b.vx = Math.abs(b.vx) * 0.84;
          sfx.billiardCushion(Math.min(1, Math.abs(b.vx) / 500));
        } else if (b.x + BALL_R > PLAY_R && !nearTopY && !nearBotY) {
          b.x = PLAY_R - BALL_R;
          b.vx = -Math.abs(b.vx) * 0.84;
          sfx.billiardCushion(Math.min(1, Math.abs(b.vx) / 500));
        }

        if (b.y - BALL_R < PLAY_T && !nearLeftX && !nearRightX && !nearMidX) {
          b.y = PLAY_T + BALL_R;
          b.vy = Math.abs(b.vy) * 0.84;
          sfx.billiardCushion(Math.min(1, Math.abs(b.vy) / 500));
        } else if (b.y + BALL_R > PLAY_B && !nearLeftX && !nearRightX && !nearMidX) {
          b.y = PLAY_B - BALL_R;
          b.vy = -Math.abs(b.vy) * 0.84;
          sfx.billiardCushion(Math.min(1, Math.abs(b.vy) / 500));
        }
      }

      // Ball-to-ball elastic collisions
      for (let i = 0; i < this.balls.length; i++) {
        const a = this.balls[i];
        if (a.potted) continue;
        for (let j = i + 1; j < this.balls.length; j++) {
          const b = this.balls[j];
          if (b.potted) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = BALL_R * 2;
          if (dist < minDist && dist > 0.0001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const restitution = 0.94;
              const jImp = -(1 + restitution) * velAlongNormal * 0.5;
              a.vx -= jImp * nx;
              a.vy -= jImp * ny;
              b.vx += jImp * nx;
              b.vy += jImp * ny;

              const impact = Math.min(1, Math.abs(velAlongNormal) / 550);
              if (impact > 0.06) {
                sfx.billiardHit(impact);
              }
            }
          }
        }
      }

      // Felt friction (exponential + gentle rolling stop)
      const damping = Math.pow(0.985, subDt * 60);
      for (const b of this.balls) {
        if (b.potted) continue;
        b.vx *= damping;
        b.vy *= damping;
        const spd = Math.hypot(b.vx, b.vy);
        if (spd < 6.5) {
          b.vx = 0;
          b.vy = 0;
        } else {
          // Slight linear rolling drag
          const nextSpd = Math.max(0, spd - 22 * subDt);
          b.vx = (b.vx / spd) * nextSpd;
          b.vy = (b.vy / spd) * nextSpd;
          anyMoving = true;
        }
      }
    }

    if (!anyMoving) {
      this.shotInProgress = false;
      this.resolveTurn();
    }
  }

  private resolveTurn(): void {
    const scratched = this.pottedThisTurn.includes(0);
    const potted8 = this.pottedThisTurn.includes(8);
    const objectPots = this.pottedThisTurn.filter((n) => n !== 0 && n !== 8);

    const activeGroup = this.turn === 1 ? this.p1Group : this.p2Group;
    const otherPlayer: 1 | 2 = this.turn === 1 ? 2 : 1;

    // 1. Check 8-Ball win/loss
    if (potted8) {
      const hadClearedGroup = activeGroup !== null && this.remainingForGroup(activeGroup).length === 0;
      this.status = 'gameover';
      if (hadClearedGroup && !scratched) {
        this.winner = this.turn;
        this.message =
          this.lang === 'id'
            ? `Bola 8 masuk sah! ${this.turn === 1 ? 'Pemain 1' : this.mode === '1P' ? 'AI' : 'Pemain 2'} Menang!`
            : `Clean 8-Ball pot! ${this.turn === 1 ? 'Player 1' : this.mode === '1P' ? 'AI' : 'Player 2'} Wins!`;
        if (this.winner === 1) sfx.victory();
        else sfx.gameOver();
      } else {
        this.winner = otherPlayer;
        this.message =
          this.lang === 'id'
            ? 'Pelanggaran Bola 8! Lawan menang frame ini.'
            : 'Early 8-Ball / Scratch Foul! Opponent wins the frame.';
        if (this.winner === 1) sfx.victory();
        else sfx.gameOver();
      }
      this.emitHud();
      return;
    }

    // 2. Assign Solids / Stripes if table was open and legal pot occurred
    let pottedOwnGroup = false;
    if (this.p1Group === null && objectPots.length > 0 && !scratched) {
      const firstGroup = this.getGroupOfBall(objectPots[0]);
      if (firstGroup) {
        const oppGroup: BallGroup = firstGroup === 'solids' ? 'stripes' : 'solids';
        if (this.turn === 1) {
          this.p1Group = firstGroup;
          this.p2Group = oppGroup;
        } else {
          this.p2Group = firstGroup;
          this.p1Group = oppGroup;
        }
        pottedOwnGroup = true;
      }
    } else if (activeGroup !== null) {
      pottedOwnGroup = objectPots.some((n) => this.getGroupOfBall(n) === activeGroup);
    }

    // 3. Handle Scratch (Cue ball potted) -> Foul + Ball-in-Hand
    if (scratched) {
      const cue = this.balls[0];
      cue.potted = false;
      const spot = this.findValidCueSpot(PLAY_L + PLAY_W * 0.25, PLAY_T + PLAY_H / 2);
      cue.x = spot.x;
      cue.y = spot.y;
      cue.vx = 0;
      cue.vy = 0;
      this.turn = otherPlayer;
      this.ballInHand = true;
      this.message =
        this.lang === 'id'
          ? 'Foul (Bola Putih Masuk)! Lawan dapat Ball-in-Hand.'
          : 'Scratch Foul! Opponent gets Ball-in-Hand.';
      this.emitHud();
      return;
    }

    // 4. Keep turn if own group potted, else switch turn
    if (pottedOwnGroup) {
      this.message =
        this.lang === 'id'
          ? `Masuk! Giliran ${this.turn === 1 ? 'Pemain 1' : this.mode === '1P' ? 'AI' : 'Pemain 2'} berlanjut.`
          : `Nice pot! ${this.turn === 1 ? 'Player 1' : this.mode === '1P' ? 'AI' : 'Player 2'} shoots again.`;
    } else {
      this.turn = otherPlayer;
      this.message =
        this.lang === 'id'
          ? `Giliran ${this.turn === 1 ? 'Pemain 1' : this.mode === '1P' ? 'AI' : 'Pemain 2'}.`
          : `${this.turn === 1 ? 'Player 1' : this.mode === '1P' ? 'AI' : 'Player 2'}'s turn.`;
    }

    this.emitHud();
  }

  private computeAiShot(): { angle: number; power: number } {
    const cue = this.balls[0];
    const aiGroup = this.p2Group;
    let targets = this.balls.filter((b) => {
      if (b.potted || b.num === 0) return false;
      if (aiGroup === null) return b.num !== 8;
      const rem = this.remainingForGroup(aiGroup);
      if (rem.length === 0) return b.num === 8;
      return this.getGroupOfBall(b.num) === aiGroup;
    });

    if (targets.length === 0) {
      targets = this.balls.filter((b) => !b.potted && b.num !== 0);
    }

    let bestScore = -Infinity;
    let bestAngle = Math.atan2(targets[0].y - cue.y, targets[0].x - cue.x);
    let bestPower = 0.65;

    for (const ball of targets) {
      for (const p of this.pockets) {
        const bpX = p.x - ball.x;
        const bpY = p.y - ball.y;
        const bpDist = Math.hypot(bpX, bpY);
        if (bpDist < 1) continue;

        // Ghost ball position directly behind target ball away from pocket
        const ghostX = ball.x - (bpX / bpDist) * (BALL_R * 2);
        const ghostY = ball.y - (bpY / bpDist) * (BALL_R * 2);

        const cgX = ghostX - cue.x;
        const cgY = ghostY - cue.y;
        const cgDist = Math.hypot(cgX, cgY);
        if (cgDist < 1) continue;

        // Alignment dot product (1 = straight shot, <= 0 = impossible back-cut)
        const align = (cgX / cgDist) * (bpX / bpDist) + (cgY / cgDist) * (bpY / bpDist);
        if (align < 0.25) continue;

        // Penalize obstructed path
        let blocked = false;
        for (const other of this.balls) {
          if (other.potted || other.num === 0 || other.num === ball.num) continue;
          const proj = ((other.x - cue.x) * cgX + (other.y - cue.y) * cgY) / (cgDist * cgDist);
          if (proj > 0.05 && proj < 0.98) {
            const perp = Math.hypot(
              other.x - (cue.x + proj * cgX),
              other.y - (cue.y + proj * cgY)
            );
            if (perp < BALL_R * 2.1) {
              blocked = true;
              break;
            }
          }
        }

        const score = align * 120 - (cgDist + bpDist) * 0.12 - (blocked ? 90 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestAngle = Math.atan2(cgY, cgX);
          bestPower = Math.min(0.88, Math.max(0.42, (cgDist + bpDist) / 680));
        }
      }
    }

    const jitter = this.difficulty === 'easy' ? 0.12 : this.difficulty === 'medium' ? 0.05 : 0.015;
    return {
      angle: bestAngle + (Math.random() - 0.5) * jitter,
      power: bestPower,
    };
  }

  private raycastAim(angle: number): {
    hitX: number;
    hitY: number;
    targetBall: Ball | null;
    deflectAngle: number;
  } {
    const cue = this.balls[0];
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);

    let minT = 9999;
    let targetBall: Ball | null = null;

    // Check against walls
    if (dirX < -0.0001) minT = Math.min(minT, (PLAY_L + BALL_R - cue.x) / dirX);
    if (dirX > 0.0001) minT = Math.min(minT, (PLAY_R - BALL_R - cue.x) / dirX);
    if (dirY < -0.0001) minT = Math.min(minT, (PLAY_T + BALL_R - cue.y) / dirY);
    if (dirY > 0.0001) minT = Math.min(minT, (PLAY_B - BALL_R - cue.y) / dirY);

    // Check against object balls (ray vs inflated circle of radius 2 * BALL_R)
    const hitR = BALL_R * 2;
    for (const b of this.balls) {
      if (b.potted || b.num === 0) continue;
      const fx = cue.x - b.x;
      const fy = cue.y - b.y;
      const bCoef = 2 * (fx * dirX + fy * dirY);
      const cCoef = fx * fx + fy * fy - hitR * hitR;
      const disc = bCoef * bCoef - 4 * cCoef;
      if (disc >= 0) {
        const t = (-bCoef - Math.sqrt(disc)) / 2;
        if (t > 0.5 && t < minT) {
          minT = t;
          targetBall = b;
        }
      }
    }

    const hitX = cue.x + dirX * minT;
    const hitY = cue.y + dirY * minT;
    const deflectAngle = targetBall ? Math.atan2(targetBall.y - hitY, targetBall.x - hitX) : 0;
    return { hitX, hitY, targetBall, deflectAngle };
  }

  private drawBall(ctx: CanvasRenderingContext2D, b: Ball): void {
    const scale = b.potted ? b.pottingAnim : 1;
    if (scale <= 0.02) return;
    const r = BALL_R * scale;

    ctx.save();
    ctx.translate(b.x, b.y);

    // Soft felt shadow
    if (!b.potted) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.beginPath();
      ctx.arc(2.5, 3.2, r * 0.98, 0, Math.PI * 2);
      ctx.fill();
    }

    // Clip sphere
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();

    const baseColor = BALL_COLORS[b.num];
    if (b.num >= 9) {
      // Striped ball: ivory base + horizontal color band
      ctx.fillStyle = '#FAF7F0';
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.fillStyle = baseColor;
      ctx.fillRect(-r, -r * 0.55, r * 2, r * 1.1);
    } else {
      ctx.fillStyle = baseColor;
      ctx.fillRect(-r, -r, r * 2, r * 2);
    }

    // Number circle on object balls
    if (b.num > 0 && scale > 0.5) {
      ctx.fillStyle = '#FAF7F0';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#18181B';
      ctx.font = `700 ${Math.round(r * 0.72)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(b.num), 0, 0.5);
    }

    // 3D glossy shading
    const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.08)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
    ctx.fillStyle = grad;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    ctx.restore();
  }

  private render(): void {
    const ctx = this.ctx;
    const pal = this.skin.palette;

    // 1. Wooden outer table frame
    ctx.fillStyle = pal.primary;
    ctx.beginPath();
    ctx.roundRect(0, 0, BILLIARD_WIDTH, BILLIARD_HEIGHT, 20);
    ctx.fill();

    // Inner rail bevel
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.lineWidth = 4;
    ctx.strokeRect(PLAY_L - 2, PLAY_T - 2, PLAY_W + 4, PLAY_H + 4);

    // Brass corner castings
    ctx.fillStyle = pal.secondary;
    const cornerBoxes: [number, number][] = [
      [0, 0],
      [BILLIARD_WIDTH - 46, 0],
      [0, BILLIARD_HEIGHT - 46],
      [BILLIARD_WIDTH - 46, BILLIARD_HEIGHT - 46],
    ];
    for (const [cx, cy] of cornerBoxes) {
      ctx.beginPath();
      ctx.roundRect(cx, cy, 46, 46, 12);
      ctx.fill();
    }

    // Rail diamond sights
    ctx.fillStyle = pal.accent;
    for (const frac of [0.25, 0.375, 0.625, 0.75]) {
      const dx = PLAY_L + PLAY_W * frac;
      ctx.beginPath();
      ctx.arc(dx, RAIL / 2, 2.8, 0, Math.PI * 2);
      ctx.arc(dx, BILLIARD_HEIGHT - RAIL / 2, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const frac of [0.25, 0.5, 0.75]) {
      const dy = PLAY_T + PLAY_H * frac;
      ctx.beginPath();
      ctx.arc(RAIL / 2, dy, 2.8, 0, Math.PI * 2);
      ctx.arc(BILLIARD_WIDTH - RAIL / 2, dy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Felt cloth with warm overhead table lamp radial gradient
    const feltGrad = ctx.createRadialGradient(
      BILLIARD_WIDTH / 2,
      BILLIARD_HEIGHT / 2,
      40,
      BILLIARD_WIDTH / 2,
      BILLIARD_HEIGHT / 2,
      PLAY_W * 0.65
    );
    feltGrad.addColorStop(0, pal.highlight);
    feltGrad.addColorStop(1, pal.surface);
    ctx.fillStyle = feltGrad;
    ctx.fillRect(PLAY_L, PLAY_T, PLAY_W, PLAY_H);

    // Baulk line & head/foot spots
    ctx.strokeStyle = 'rgba(255, 251, 242, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PLAY_L + PLAY_W * 0.25, PLAY_T);
    ctx.lineTo(PLAY_L + PLAY_W * 0.25, PLAY_B);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 251, 242, 0.25)';
    ctx.beginPath();
    ctx.arc(PLAY_L + PLAY_W * 0.72, PLAY_T + PLAY_H / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Inner cushion shadow
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.lineWidth = 6;
    ctx.strokeRect(PLAY_L + 2, PLAY_T + 2, PLAY_W - 4, PLAY_H - 4);

    // 3. Pockets
    for (const p of this.pockets) {
      ctx.fillStyle = '#0D0A08';
      ctx.beginPath();
      ctx.arc(p.x, p.y, POCKET_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 4. Aiming Guide (Ghost Ball + Deflection Line) & Wooden Cue Stick
    const cue = this.balls[0];
    if (this.status === 'playing' && !this.shotInProgress && !cue.potted && !this.ballInHand) {
      const showGuide = !(this.mode === '1P' && this.turn === 2);
      if (showGuide) {
        const ray = this.raycastAim(this.aimAngle);
        ctx.save();
        ctx.strokeStyle = this.aimLocked
          ? 'rgba(245, 211, 126, 0.85)'
          : 'rgba(255, 251, 242, 0.52)';
        ctx.lineWidth = this.aimLocked ? 2 : 1.6;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(cue.x, cue.y);
        ctx.lineTo(ray.hitX, ray.hitY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Ghost ball ring
        ctx.strokeStyle = 'rgba(255, 251, 242, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ray.hitX, ray.hitY, BALL_R, 0, Math.PI * 2);
        ctx.stroke();

        // Object ball deflection vector
        if (ray.targetBall) {
          ctx.strokeStyle = '#F5D37E';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(ray.targetBall.x, ray.targetBall.y);
          ctx.lineTo(
            ray.targetBall.x + Math.cos(ray.deflectAngle) * 65,
            ray.targetBall.y + Math.sin(ray.deflectAngle) * 65
          );
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw tapered wooden cue stick
      const pullback = 16 + this.pullPower * 68;
      ctx.save();
      ctx.translate(cue.x, cue.y);
      ctx.rotate(this.aimAngle + Math.PI);

      // Cue shadow
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pullback + 2, 4);
      ctx.lineTo(pullback + 205, 4);
      ctx.stroke();

      // Maple shaft
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(pullback + 8, 0);
      ctx.lineTo(pullback + 135, 0);
      ctx.stroke();

      // Dark wood butt & wrap
      ctx.strokeStyle = '#3B231A';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(pullback + 135, 0);
      ctx.lineTo(pullback + 205, 0);
      ctx.stroke();

      // White ferrule + blue chalk tip
      ctx.strokeStyle = '#FFFBF2';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(pullback + 3, 0);
      ctx.lineTo(pullback + 9, 0);
      ctx.stroke();

      ctx.strokeStyle = '#3B82F6';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(pullback, 0);
      ctx.lineTo(pullback + 3.5, 0);
      ctx.stroke();

      ctx.restore();
    }

    // 5. Balls
    for (const b of this.balls) {
      this.drawBall(ctx, b);
    }

    // Ball-in-Hand placement ring
    if (this.ballInHand && this.status === 'playing') {
      ctx.strokeStyle = '#F5D37E';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cue.x, cue.y, BALL_R + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    this.particles.render(ctx);
  }
}
