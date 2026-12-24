import type { Difficulty } from '../../data/games';
import type { SkinDefinition } from '../../data/skins';
import { createFixedLoop, setupHiDPICanvas } from '../../engine/gameLoop';
import { ParticlePool } from '../../engine/particles';
import { sfx } from '../../audio/sfx';

export const HEXA_WIDTH = 520;
export const HEXA_HEIGHT = 500;
const BOARD_RADIUS = 3;
const HEX_SIZE = 34;

type Owner = 0 | 1 | 2;

interface HexCell {
  q: number;
  r: number;
  x: number;
  y: number;
  owner: Owner;
  popAnim: number; // 0..1 scale bounce on place/capture
}

export interface HexaHudState {
  p1Count: number;
  p2Count: number;
  turn: 1 | 2;
  status: 'playing' | 'gameover';
  winner: 0 | 1 | 2; // 0 = draw
  aiThinking: boolean;
}

interface HexMove {
  fromIdx: number;
  toIdx: number;
  dist: 1 | 2;
}

function hexDistance(q1: number, r1: number, q2: number, r2: number): number {
  const dq = q1 - q2;
  const dr = r1 - r2;
  return (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
}

export class HexaEngine {
  private ctx: CanvasRenderingContext2D;
  private loop: ReturnType<typeof createFixedLoop>;
  private particles = new ParticlePool(84, 12);
  private mode: '1P' | '2P';
  private difficulty: Difficulty;
  private skin: SkinDefinition;
  private onHudChange: (hud: HexaHudState) => void;

  private cells: HexCell[] = [];
  private selectedIdx: number | null = null;
  private hoverIdx: number | null = null;
  private turn: 1 | 2 = 1;
  private status: 'playing' | 'gameover' = 'playing';
  private winner: 0 | 1 | 2 = 0;
  private aiTimer = 0;
  private pulseTime = 0;

  constructor(
    canvas: HTMLCanvasElement,
    mode: '1P' | '2P',
    difficulty: Difficulty,
    skin: SkinDefinition,
    onHudChange: (hud: HexaHudState) => void
  ) {
    this.ctx = setupHiDPICanvas(canvas, HEXA_WIDTH, HEXA_HEIGHT);
    this.mode = mode;
    this.difficulty = difficulty;
    this.skin = skin;
    this.onHudChange = onHudChange;

    this.buildBoard();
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

  private buildBoard(): void {
    this.cells = [];
    const cx = HEXA_WIDTH / 2;
    const cy = HEXA_HEIGHT / 2;
    for (let q = -BOARD_RADIUS; q <= BOARD_RADIUS; q++) {
      const r1 = Math.max(-BOARD_RADIUS, -q - BOARD_RADIUS);
      const r2 = Math.min(BOARD_RADIUS, -q + BOARD_RADIUS);
      for (let r = r1; r <= r2; r++) {
        const x = cx + HEX_SIZE * Math.sqrt(3) * (q + r / 2);
        const y = cy + HEX_SIZE * 1.5 * r;
        this.cells.push({ q, r, x, y, owner: 0, popAnim: 0 });
      }
    }
  }

  reset(): void {
    this.particles.clear();
    for (const c of this.cells) {
      c.owner = 0;
      c.popAnim = 0;
    }

    // Alternating 6 outer corners
    const p1Starts: [number, number][] = [
      [0, -BOARD_RADIUS],
      [BOARD_RADIUS, 0],
      [-BOARD_RADIUS, BOARD_RADIUS],
    ];
    const p2Starts: [number, number][] = [
      [0, BOARD_RADIUS],
      [-BOARD_RADIUS, 0],
      [BOARD_RADIUS, -BOARD_RADIUS],
    ];

    for (const [q, r] of p1Starts) {
      const cell = this.cells.find((c) => c.q === q && c.r === r);
      if (cell) cell.owner = 1;
    }
    for (const [q, r] of p2Starts) {
      const cell = this.cells.find((c) => c.q === q && c.r === r);
      if (cell) cell.owner = 2;
    }

    this.selectedIdx = null;
    this.turn = 1;
    this.status = 'playing';
    this.winner = 0;
    this.aiTimer = 0;
    this.emitHud();
  }

  handlePointerMove(clientX: number, clientY: number, rect: DOMRect): void {
    const x = ((clientX - rect.left) / rect.width) * HEXA_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * HEXA_HEIGHT;
    this.hoverIdx = this.findCellAt(x, y);
  }

  handlePointerDown(clientX: number, clientY: number, rect: DOMRect): void {
    if (this.status !== 'playing') return;
    if (this.mode === '1P' && this.turn === 2) return;

    const x = ((clientX - rect.left) / rect.width) * HEXA_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * HEXA_HEIGHT;
    const idx = this.findCellAt(x, y);
    if (idx === null) {
      this.selectedIdx = null;
      return;
    }

    const clicked = this.cells[idx];
    if (clicked.owner === this.turn) {
      sfx.tap();
      this.selectedIdx = this.selectedIdx === idx ? null : idx;
      return;
    }

    if (this.selectedIdx !== null && clicked.owner === 0) {
      const from = this.cells[this.selectedIdx];
      const dist = hexDistance(from.q, from.r, clicked.q, clicked.r);
      if (dist === 1 || dist === 2) {
        this.applyMove({ fromIdx: this.selectedIdx, toIdx: idx, dist });
      }
    }
  }

  private findCellAt(x: number, y: number): number | null {
    let bestIdx: number | null = null;
    let bestDistSq = (HEX_SIZE * 0.92) ** 2;
    for (let i = 0; i < this.cells.length; i++) {
      const dx = x - this.cells[i].x;
      const dy = y - this.cells[i].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  private getValidMoves(player: 1 | 2, owners: Owner[]): HexMove[] {
    const moves: HexMove[] = [];
    for (let i = 0; i < this.cells.length; i++) {
      if (owners[i] !== player) continue;
      const a = this.cells[i];
      for (let j = 0; j < this.cells.length; j++) {
        if (owners[j] !== 0) continue;
        const b = this.cells[j];
        const d = hexDistance(a.q, a.r, b.q, b.r);
        if (d === 1 || d === 2) {
          moves.push({ fromIdx: i, toIdx: j, dist: d });
        }
      }
    }
    return moves;
  }

  private applyMove(move: HexMove): void {
    const player = this.turn;
    const enemy: 1 | 2 = player === 1 ? 2 : 1;
    const from = this.cells[move.fromIdx];
    const to = this.cells[move.toIdx];

    if (move.dist === 2) {
      from.owner = 0;
    }
    to.owner = player;
    to.popAnim = 1;

    // Capture all adjacent enemy tiles
    let captured = 0;
    for (const c of this.cells) {
      if (c.owner === enemy && hexDistance(to.q, to.r, c.q, c.r) === 1) {
        c.owner = player;
        c.popAnim = 1;
        captured++;
        this.particles.burst(
          c.x,
          c.y,
          player === 1 ? this.skin.palette.primary : this.skin.palette.secondary,
          10,
          130,
          90
        );
      }
    }

    if (captured > 0) {
      sfx.hexCapture(captured);
      this.particles.popup(to.x, to.y - 18, `+${captured + (move.dist === 1 ? 1 : 0)}`, '#FFFBF2');
    } else {
      sfx.hexPlace();
    }

    this.selectedIdx = null;
    this.advanceTurn();
  }

  private advanceTurn(): void {
    const nextPlayer: 1 | 2 = this.turn === 1 ? 2 : 1;
    const owners = this.cells.map((c) => c.owner);
    const nextMoves = this.getValidMoves(nextPlayer, owners);
    const currMoves = this.getValidMoves(this.turn, owners);

    if (nextMoves.length > 0) {
      this.turn = nextPlayer;
      if (this.mode === '1P' && this.turn === 2) {
        this.aiTimer = 0.45;
      }
      this.emitHud();
      return;
    }

    if (currMoves.length > 0) {
      // Opponent has no moves -> award remaining empty cells if board is effectively locked, or let current player continue
      this.emitHud();
      if (this.mode === '1P' && this.turn === 2) {
        this.aiTimer = 0.45;
      }
      return;
    }

    // Game Over
    this.status = 'gameover';
    const { p1, p2 } = this.countTiles();
    this.winner = p1 > p2 ? 1 : p2 > p1 ? 2 : 0;
    if (this.winner === 1) sfx.victory();
    else sfx.gameOver();
    this.emitHud();
  }

  private runAiMove(): void {
    const owners = this.cells.map((c) => c.owner);
    const moves = this.getValidMoves(2, owners);
    if (moves.length === 0) {
      this.advanceTurn();
      return;
    }

    const evalMove = (m: HexMove, state: Owner[], player: 1 | 2): number => {
      const enemy: 1 | 2 = player === 1 ? 2 : 1;
      const to = this.cells[m.toIdx];
      let captures = 0;
      for (let i = 0; i < this.cells.length; i++) {
        if (state[i] === enemy && hexDistance(to.q, to.r, this.cells[i].q, this.cells[i].r) === 1) {
          captures++;
        }
      }
      return (m.dist === 1 ? 1.35 : 0) + captures * 2;
    };

    let chosen = moves[0];

    if (this.difficulty === 'easy') {
      // 45% random, 55% greedy
      if (Math.random() < 0.45) {
        chosen = moves[Math.floor(Math.random() * moves.length)];
      } else {
        chosen = moves.reduce((best, m) =>
          evalMove(m, owners, 2) > evalMove(best, owners, 2) ? m : best
        );
      }
    } else if (this.difficulty === 'medium') {
      let bestScore = -Infinity;
      for (const m of moves) {
        const s = evalMove(m, owners, 2) + Math.random() * 0.25;
        if (s > bestScore) {
          bestScore = s;
          chosen = m;
        }
      }
    } else {
      // Hard: 1-ply minimax (account for Player 1's strongest counter-capture)
      let bestScore = -Infinity;
      for (const m of moves) {
        const sim = [...owners];
        if (m.dist === 2) sim[m.fromIdx] = 0;
        sim[m.toIdx] = 2;
        const to = this.cells[m.toIdx];
        for (let i = 0; i < this.cells.length; i++) {
          if (sim[i] === 1 && hexDistance(to.q, to.r, this.cells[i].q, this.cells[i].r) === 1) {
            sim[i] = 2;
          }
        }
        const p1Replies = this.getValidMoves(1, sim);
        let maxReply = 0;
        for (const r of p1Replies) {
          const rs = evalMove(r, sim, 1);
          if (rs > maxReply) maxReply = rs;
        }
        const score = evalMove(m, owners, 2) - maxReply * 0.65 + Math.random() * 0.1;
        if (score > bestScore) {
          bestScore = score;
          chosen = m;
        }
      }
    }

    this.applyMove(chosen);
  }

  private countTiles(): { p1: number; p2: number } {
    let p1 = 0;
    let p2 = 0;
    for (const c of this.cells) {
      if (c.owner === 1) p1++;
      else if (c.owner === 2) p2++;
    }
    return { p1, p2 };
  }

  private emitHud(): void {
    const { p1, p2 } = this.countTiles();
    this.onHudChange({
      p1Count: p1,
      p2Count: p2,
      turn: this.turn,
      status: this.status,
      winner: this.winner,
      aiThinking: this.mode === '1P' && this.turn === 2 && this.status === 'playing',
    });
  }

  private update(dt: number): void {
    this.pulseTime += dt * 4;
    this.particles.update(dt);

    for (const c of this.cells) {
      if (c.popAnim > 0) {
        c.popAnim = Math.max(0, c.popAnim - dt * 3.8);
      }
    }

    if (this.status === 'playing' && this.mode === '1P' && this.turn === 2 && this.aiTimer > 0) {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        this.runAiMove();
      }
    }
  }

  private drawHexPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number): void {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 180) * (60 * i - 30);
      const px = cx + radius * Math.cos(angle);
      const py = cy + radius * Math.sin(angle);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  private render(): void {
    const ctx = this.ctx;
    const pal = this.skin.palette;

    // Cafe board surface
    ctx.fillStyle = pal.surface;
    ctx.fillRect(0, 0, HEXA_WIDTH, HEXA_HEIGHT);

    // Subtle board coaster frame
    ctx.strokeStyle = 'rgba(44, 30, 24, 0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, HEXA_WIDTH - 20, HEXA_HEIGHT - 20);

    const selected = this.selectedIdx !== null ? this.cells[this.selectedIdx] : null;

    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[i];
      let moveType: 0 | 1 | 2 = 0;
      if (selected && c.owner === 0) {
        const d = hexDistance(selected.q, selected.r, c.q, c.r);
        if (d === 1) moveType = 1;
        else if (d === 2) moveType = 2;
      }

      // Base hex slot
      this.drawHexPath(ctx, c.x, c.y, HEX_SIZE - 2.5);
      if (moveType === 1) {
        ctx.fillStyle = 'rgba(90, 125, 91, 0.28)';
      } else if (moveType === 2) {
        ctx.fillStyle = 'rgba(217, 155, 38, 0.25)';
      } else {
        ctx.fillStyle = i === this.hoverIdx ? 'rgba(44, 30, 24, 0.1)' : 'rgba(44, 30, 24, 0.055)';
      }
      ctx.fill();

      ctx.lineWidth = moveType > 0 ? 2.2 : 1.4;
      ctx.strokeStyle =
        moveType === 1
          ? '#5A7D5B'
          : moveType === 2
            ? '#D99B26'
            : 'rgba(44, 30, 24, 0.18)';
      ctx.stroke();

      // Tile piece
      if (c.owner !== 0) {
        const bounce = c.popAnim > 0 ? 1 + Math.sin(c.popAnim * Math.PI) * 0.18 : 1;
        const isSel = i === this.selectedIdx;
        const selScale = isSel ? 1 + Math.sin(this.pulseTime) * 0.05 : 1;
        const r = (HEX_SIZE - 7.5) * bounce * selScale;

        this.drawHexPath(ctx, c.x, c.y, r);
        ctx.fillStyle = c.owner === 1 ? pal.primary : pal.secondary;
        ctx.fill();

        ctx.lineWidth = isSel ? 3 : 1.8;
        ctx.strokeStyle = isSel ? pal.accent : pal.highlight;
        ctx.stroke();

        // Inner emblem dot
        ctx.beginPath();
        ctx.arc(c.x, c.y, r * 0.26, 0, Math.PI * 2);
        ctx.fillStyle = pal.highlight;
        ctx.globalAlpha = 0.72;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    this.particles.render(ctx);
  }
}
