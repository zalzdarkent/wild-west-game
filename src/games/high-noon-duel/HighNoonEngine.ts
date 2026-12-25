import type { Difficulty } from '../../data/games';
import type { SkinDefinition } from '../../data/skins';
import { createFixedLoop, setupHiDPICanvas } from '../../engine/gameLoop';
import { isImageReady as ready, loadCachedImage as loadArt } from '../../engine/imageCache';
import { ParticlePool } from '../../engine/particles';
import { sfx } from '../../audio/sfx';
import type { CrowdEvent } from '../../components/SaloonCrowdStage';
import { DUEL_ARENAS, type DuelArenaDef, type DuelCoverDef } from './arenas';

export const DUEL_WIDTH = 800;
export const DUEL_HEIGHT = 450;
const GROUND_Y = 382;
const GRAVITY = 1350;
const MOVE_SPEED = 240;
const JUMP_VEL = -500;
const ROLL_SPEED = 410;
const ROLL_DURATION = 0.36;
const ROLL_COOLDOWN = 1.05;
const RELOAD_TIME = 0.85;
const MAX_AMMO = 6;
const ROUNDS_TO_WIN = 2; // Best of 3

export type DuelPhase = 'staredown' | 'draw' | 'fight' | 'roundEnd' | 'gameover';

export interface HighNoonHudState {
  arenaId: number;
  arenaName: { id: string; en: string };
  rivalName: string;
  phase: DuelPhase;
  round: number;
  p1Wins: number;
  p2Wins: number;
  p1Hp: number;
  p2Hp: number;
  p1Ammo: number;
  p2Ammo: number;
  p1Reloading: boolean;
  p1DeadEye: number; // 0..100
  p1DeadEyeActive: boolean;
  p1RollReady: boolean;
  bannerText: string;
  winner: 0 | 1 | 2;
  score: number;
  crowdEvent?: CrowdEvent | null;
}

interface Fighter {
  id: 1 | 2;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  ammo: number;
  reloading: boolean;
  reloadTimer: number;
  fireCooldown: number;
  crouching: boolean;
  rolling: boolean;
  rollTimer: number;
  rollCooldown: number;
  rollDir: 1 | -1;
  jamTimer: number;
  aimAngle: number;
  recoil: number;
  muzzleFlash: number;
  walkPhase: number;
  stepDustAccum: number;
  moveBlend: number;
  leanBlend: number;
  airBlend: number;
  drawBlend: number; // 0 holstered -> 1 drawn
  reloadBlend: number;
  coatSway: number;
  hurtFlash: number;
  hatOff: boolean;
  crouchBlend: number; // 0 standing -> 1 crouched
  squashX: number;
  squashY: number;
  deadEye: number; // 0..100
  deadEyeTimer: number;
  ghosts: { x: number; y: number; alpha: number; rollAngle: number }[];
  palette: { coat: string; hat: string; bandana: string; vest: string };
}

interface Bullet {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  owner: 1 | 2;
  life: number;
}

interface CoverState extends DuelCoverDef {
  hp: number;
  shake: number;
}

interface FlyingHat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  color: string;
  owner: 1 | 2;
}

interface ShellCasing {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  life: number;
}

export class HighNoonEngine {
  private ctx: CanvasRenderingContext2D;
  private loop: ReturnType<typeof createFixedLoop>;
  private particles = new ParticlePool(120, 18);
  private mode: '1P' | '2P';
  private difficulty: Difficulty;
  private skin: SkinDefinition;
  private arena: DuelArenaDef;
  private onHudChange: (hud: HighNoonHudState) => void;

  private muzzleImg: HTMLImageElement;
  private sprites = {
    hero: loadArt('/assets/ingame/high-noon-duel/hero.png'),
    heroHolsteredUpper: loadArt('/assets/ingame/high-noon-duel/hero-holstered-upper.png'),
    heroUpper: loadArt('/assets/ingame/high-noon-duel/hero-upper.png'),
    heroLegBack: loadArt('/assets/ingame/high-noon-duel/hero-leg-back.png'),
    heroLegFront: loadArt('/assets/ingame/high-noon-duel/hero-leg-front.png'),
    rival: loadArt('/assets/ingame/high-noon-duel/rival.png'),
    rivalHolsteredUpper: loadArt('/assets/ingame/high-noon-duel/rival-holstered-upper.png'),
    rivalUpper: loadArt('/assets/ingame/high-noon-duel/rival-upper.png'),
    rivalLegBack: loadArt('/assets/ingame/high-noon-duel/rival-leg-back.png'),
    rivalLegFront: loadArt('/assets/ingame/high-noon-duel/rival-leg-front.png'),
    gunArm: loadArt('/assets/ingame/high-noon-duel/gun-arm.png'),
    gunArmRival: loadArt('/assets/ingame/high-noon-duel/gun-arm-rival.png'),
    hatHero: loadArt('/assets/ingame/high-noon-duel/hat-hero.png'),
    hatRival: loadArt('/assets/ingame/high-noon-duel/hat-rival.png'),
    barrel: loadArt('/assets/ingame/high-noon-duel/cover-barrel.png'),
    crate: loadArt('/assets/ingame/high-noon-duel/cover-crate.png'),
    boulder: loadArt('/assets/ingame/high-noon-duel/cover-boulder.png'),
    table: loadArt('/assets/ingame/high-noon-duel/cover-table.png'),
  };
  private dustMotes: { x: number; y: number; r: number; vx: number; alpha: number }[] = Array.from(
    { length: 24 },
    () => ({
      x: Math.random() * DUEL_WIDTH,
      y: 60 + Math.random() * (GROUND_Y - 70),
      r: 1.2 + Math.random() * 2.2,
      vx: 14 + Math.random() * 26,
      alpha: 0.16 + Math.random() * 0.28,
    })
  );

  private p1!: Fighter;
  private p2!: Fighter;
  private covers: CoverState[] = [];
  private bullets: Bullet[] = [];
  private flyingHats: FlyingHat[] = [];
  private shells: ShellCasing[] = [];

  private phase: DuelPhase = 'staredown';
  private round = 1;
  private p1Wins = 0;
  private p2Wins = 0;
  private winner: 0 | 1 | 2 = 0;
  private score = 0;
  private bannerText = '';

  private phaseTimer = 0;
  private tickAccum = 0;
  private drawWait = 2.4;
  private quickDrawClaimed = false;
  private hitStop = 0;
  private trauma = 0;
  private camZoom = 1;
  private tumbleX = -40;
  private tumbleRot = 0;
  private crowdSeq = 0;
  private lastCrowdEvent: CrowdEvent | null = null;
  private reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Input states
  private keys = new Set<string>();
  private mouseX = DUEL_WIDTH * 0.72;
  private mouseY = GROUND_Y - 58;
  private virtualInput = { left: false, right: false, crouch: false };

  // AI state
  private aiFireTimer = 0;
  private aiStrafeDir: 1 | -1 = -1;
  private aiStrafeTimer = 0.6;
  private aiBurstLeft = 0;

  constructor(
    canvas: HTMLCanvasElement,
    mode: '1P' | '2P',
    difficulty: Difficulty,
    skin: SkinDefinition,
    arenaId: number,
    onHudChange: (hud: HighNoonHudState) => void
  ) {
    this.ctx = setupHiDPICanvas(canvas, DUEL_WIDTH, DUEL_HEIGHT, 2);
    this.mode = mode;
    this.difficulty = difficulty;
    this.skin = skin;
    this.arena = DUEL_ARENAS.find((a) => a.id === arenaId) ?? DUEL_ARENAS[0];
    this.onHudChange = onHudChange;

    this.muzzleImg = loadArt('/assets/ingame/quick-draw/muzzle-flash.png');

    this.resetMatch();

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

  setArena(arenaId: number): void {
    this.arena = DUEL_ARENAS.find((a) => a.id === arenaId) ?? DUEL_ARENAS[0];
    this.resetMatch();
  }

  resetMatch(): void {
    this.round = 1;
    this.p1Wins = 0;
    this.p2Wins = 0;
    this.winner = 0;
    this.score = 0;
    this.startRound();
  }

  private createFighter(id: 1 | 2): Fighter {
    const isP1 = id === 1;
    return {
      id,
      x: isP1 ? 132 : DUEL_WIDTH - 132,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      facing: isP1 ? 1 : -1,
      hp: 100,
      ammo: MAX_AMMO,
      reloading: false,
      reloadTimer: 0,
      fireCooldown: 0,
      crouching: false,
      rolling: false,
      rollTimer: 0,
      rollCooldown: 0,
      rollDir: isP1 ? 1 : -1,
      jamTimer: 0,
      aimAngle: isP1 ? 0 : Math.PI,
      recoil: 0,
      muzzleFlash: 0,
      walkPhase: 0,
      stepDustAccum: 0,
      moveBlend: 0,
      leanBlend: 0,
      airBlend: 0,
      drawBlend: 0,
      reloadBlend: 0,
      coatSway: 0,
      hurtFlash: 0,
      hatOff: false,
      crouchBlend: 0,
      squashX: 1,
      squashY: 1,
      deadEye: 30,
      deadEyeTimer: 0,
      ghosts: [],
      palette: isP1
        ? {
            coat: '#6E472B',
            hat: '#3B2314',
            bandana: this.skin.palette.primary,
            vest: '#3D2618',
          }
        : this.arena.rivalPalette,
    };
  }

  private startRound(): void {
    this.particles.clear();
    this.bullets = [];
    this.flyingHats = [];
    this.shells = [];
    this.p1 = this.createFighter(1);
    this.p2 = this.createFighter(2);
    this.covers = this.arena.covers.map((c) => ({ ...c, hp: c.maxHp, shake: 0 }));

    this.phase = 'staredown';
    this.phaseTimer = 0;
    this.tickAccum = 0;
    this.drawWait = 1.9 + Math.random() * 1.9;
    this.quickDrawClaimed = false;
    this.bannerText = 'STEADY...';
    this.tumbleX = -45;
    this.aiFireTimer = 0.25;
    this.aiBurstLeft = 0;
    this.emitHud();
  }

  // Keyboard & Pointer Handlers
  handleKeyDown(code: string): void {
    this.keys.add(code);
    if (this.phase === 'gameover') return;

    // P1 actions
    if (code === 'ShiftLeft') this.tryRoll(this.p1);
    if (code === 'KeyR') this.tryReload(this.p1);
    if (code === 'KeyE') this.tryDeadEye(this.p1);
    if (code === 'KeyW' || code === 'Space') this.tryJump(this.p1);
    if (code === 'KeyF') this.tryFire(this.p1);

    // P2 local actions
    if (this.mode === '2P') {
      if (code === 'ShiftRight' || code === 'Slash') this.tryRoll(this.p2);
      if (code === 'KeyP') this.tryReload(this.p2);
      if (code === 'KeyK') this.tryDeadEye(this.p2);
      if (code === 'ArrowUp') this.tryJump(this.p2);
      if (code === 'Enter' || code === 'KeyL') this.tryFire(this.p2);
    }
  }

  handleKeyUp(code: string): void {
    this.keys.delete(code);
  }

  handlePointerMove(clientX: number, clientY: number, rect: DOMRect): void {
    this.mouseX = ((clientX - rect.left) / rect.width) * DUEL_WIDTH;
    this.mouseY = ((clientY - rect.top) / rect.height) * DUEL_HEIGHT;
  }

  handlePointerDown(clientX: number, clientY: number, rect: DOMRect, button: number): void {
    this.handlePointerMove(clientX, clientY, rect);
    if (this.phase === 'gameover') return;
    if (button === 2) {
      this.tryDeadEye(this.p1);
      return;
    }
    this.tryFire(this.p1);
  }

  setVirtualInput(key: 'left' | 'right' | 'crouch', active: boolean): void {
    this.virtualInput[key] = active;
  }

  triggerVirtualAction(action: 'jump' | 'roll' | 'reload' | 'deadEye'): void {
    if (action === 'jump') this.tryJump(this.p1);
    else if (action === 'roll') this.tryRoll(this.p1);
    else if (action === 'reload') this.tryReload(this.p1);
    else if (action === 'deadEye') this.tryDeadEye(this.p1);
  }

  private tryJump(f: Fighter): void {
    if (this.phase !== 'fight' && this.phase !== 'draw') return;
    if (f.y >= GROUND_Y - 1 && !f.rolling) {
      f.vy = JUMP_VEL;
      f.squashX = 0.88;
      f.squashY = 1.14;
      this.particles.burst(f.x, GROUND_Y, '#D7B78E', 5, 65, 180);
    }
  }

  private tryRoll(f: Fighter): void {
    if (this.phase !== 'fight' && this.phase !== 'draw') return;
    if (f.rolling || f.rollCooldown > 0) return;
    f.rolling = true;
    f.rollTimer = ROLL_DURATION;
    f.rollCooldown = ROLL_COOLDOWN;
    f.rollDir = f.vx !== 0 ? (f.vx > 0 ? 1 : -1) : f.facing;
    f.ghosts = [];
    sfx.duelDodge();
    this.particles.burst(f.x, GROUND_Y, '#D7B78E', 8, 95, 160);
    this.emitHud();
  }

  private tryReload(f: Fighter): void {
    if (this.phase !== 'fight' && this.phase !== 'draw') return;
    if (f.reloading || f.ammo >= MAX_AMMO) return;
    const spent = MAX_AMMO - f.ammo;
    for (let i = 0; i < spent; i++) {
      this.shells.push({
        x: f.x + f.facing * 12,
        y: f.y - (82 - f.crouchBlend * 24),
        vx: -f.facing * (35 + Math.random() * 55) + (Math.random() - 0.5) * 25,
        vy: -(110 + Math.random() * 75),
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 18,
        life: 2.2,
      });
    }
    f.reloading = true;
    f.reloadTimer = RELOAD_TIME;
    if (f.id === 1) sfx.reload();
    this.emitHud();
  }

  private tryDeadEye(f: Fighter): void {
    if (this.phase !== 'fight' && this.phase !== 'draw') return;
    if (f.deadEye < 50 || f.deadEyeTimer > 0) return;
    f.deadEye = Math.max(0, f.deadEye - 50);
    f.deadEyeTimer = 1.85;
    sfx.duelDeadEye();
    this.particles.popup(f.x, f.y - 95, 'DEAD-EYE!', '#F5D37E');
    this.emitHud();
  }

  private tryFire(f: Fighter): void {
    if (this.phase === 'roundEnd' || this.phase === 'gameover') return;
    if (f.rolling || f.reloading || f.fireCooldown > 0 || f.jamTimer > 0) return;

    // Early draw before bell -> Gun Jam Foul!
    if (this.phase === 'staredown') {
      f.jamTimer = 0.72;
      sfx.dryFire();
      this.particles.popup(f.x, f.y - 92, 'JAMMED!', '#F87171');
      this.triggerCrowd('miss');
      return;
    }

    if (f.ammo <= 0) {
      sfx.dryFire();
      this.tryReload(f);
      return;
    }

    // First shot right after DRAW! grants quick-draw bonus
    if (this.phase === 'draw' && !this.quickDrawClaimed) {
      this.quickDrawClaimed = true;
      this.phase = 'fight';
      this.bannerText = '';
      f.deadEye = Math.min(100, f.deadEye + 35);
      this.particles.popup(f.x, f.y - 96, 'QUICK DRAW!', '#F5D37E');
      if (f.id === 1) this.score += 150;
    }

    f.ammo -= 1;
    f.fireCooldown = 0.24;
    f.recoil = 1;
    f.muzzleFlash = 0.08;
    sfx.gunshot();
    this.addTrauma(0.32);

    const shoulderY = f.y - (99 - f.crouchBlend * 29);
    const shoulderX = f.x - f.facing * 8 + f.facing * f.crouchBlend * 5;
    const muzzleX = shoulderX + Math.cos(f.aimAngle) * 62;
    const muzzleY = shoulderY + Math.sin(f.aimAngle) * 62;
    const speed = 940;

    this.bullets.push({
      x: muzzleX,
      y: muzzleY,
      prevX: muzzleX,
      prevY: muzzleY,
      vx: Math.cos(f.aimAngle) * speed,
      vy: Math.sin(f.aimAngle) * speed,
      owner: f.id,
      life: 1.2,
    });

    this.particles.burst(muzzleX, muzzleY, 'rgba(238, 228, 210, 0.78)', 6, 48, -95);
    this.emitHud();
  }

  private addTrauma(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  private triggerCrowd(kind: 'hit' | 'big' | 'miss'): void {
    this.lastCrowdEvent = { seq: ++this.crowdSeq, kind };
  }

  private emitHud(): void {
    this.onHudChange({
      arenaId: this.arena.id,
      arenaName: this.arena.name,
      rivalName: this.mode === '1P' ? this.arena.rivalName : 'Player 2',
      phase: this.phase,
      round: this.round,
      p1Wins: this.p1Wins,
      p2Wins: this.p2Wins,
      p1Hp: Math.max(0, Math.ceil(this.p1.hp)),
      p2Hp: Math.max(0, Math.ceil(this.p2.hp)),
      p1Ammo: this.p1.ammo,
      p2Ammo: this.p2.ammo,
      p1Reloading: this.p1.reloading,
      p1DeadEye: Math.round(this.p1.deadEye),
      p1DeadEyeActive: this.p1.deadEyeTimer > 0,
      p1RollReady: this.p1.rollCooldown <= 0,
      bannerText: this.bannerText,
      winner: this.winner,
      score: this.score,
      crowdEvent: this.lastCrowdEvent,
    });
  }

  private updateFighter(f: Fighter, dt: number, opponent: Fighter, moveDir: number, crouch: boolean): void {
    if (f.fireCooldown > 0) f.fireCooldown = Math.max(0, f.fireCooldown - dt);
    if (f.rollCooldown > 0) f.rollCooldown = Math.max(0, f.rollCooldown - dt);
    if (f.jamTimer > 0) f.jamTimer = Math.max(0, f.jamTimer - dt);
    if (f.recoil > 0) f.recoil = Math.max(0, f.recoil - dt * 7);
    if (f.muzzleFlash > 0) f.muzzleFlash = Math.max(0, f.muzzleFlash - dt);
    if (f.hurtFlash > 0) f.hurtFlash = Math.max(0, f.hurtFlash - dt * 4);
    if (f.deadEyeTimer > 0) f.deadEyeTimer = Math.max(0, f.deadEyeTimer - dt);
    const sqBlend = 1 - Math.exp(-dt / 0.08);
    f.squashX += (1 - f.squashX) * sqBlend;
    f.squashY += (1 - f.squashY) * sqBlend;
    const targetCrouch = f.crouching ? 1 : 0;
    f.crouchBlend += (targetCrouch - f.crouchBlend) * (1 - Math.exp(-dt / 0.065));
    const targetReload = f.reloading ? 1 : 0;
    f.reloadBlend += (targetReload - f.reloadBlend) * (1 - Math.exp(-dt / 0.06));
    const targetAir = f.y < GROUND_Y - 2 ? 1 : 0;
    f.airBlend += (targetAir - f.airBlend) * (1 - Math.exp(-dt / 0.055));
    const targetDraw = this.phase === 'staredown' ? 0 : 1;
    f.drawBlend += (targetDraw - f.drawBlend) * (1 - Math.exp(-dt / 0.045));

    // Passive Dead-Eye charge during combat
    if (this.phase === 'fight' && f.deadEyeTimer <= 0) {
      f.deadEye = Math.min(100, f.deadEye + dt * 6);
    }

    // Reload
    if (f.reloading) {
      f.reloadTimer -= dt;
      if (f.reloadTimer <= 0) {
        f.reloading = false;
        f.ammo = MAX_AMMO;
        this.emitHud();
      }
    }

    // Fade dodge ghosts
    for (let i = f.ghosts.length - 1; i >= 0; i--) {
      f.ghosts[i].alpha -= dt * 3.8;
      if (f.ghosts[i].alpha <= 0) f.ghosts.splice(i, 1);
    }

    f.facing = opponent.x >= f.x ? 1 : -1;

    if (this.phase === 'staredown') {
      f.vx = 0;
      f.crouching = false;
      f.moveBlend += (0 - f.moveBlend) * (1 - Math.exp(-dt / 0.08));
      f.leanBlend += (0 - f.leanBlend) * (1 - Math.exp(-dt / 0.08));
      f.aimAngle = f.facing === 1 ? 0 : Math.PI;
      f.coatSway += dt * 2.4;
      return;
    }

    if (f.rolling) {
      f.rollTimer -= dt;
      f.vx = f.rollDir * ROLL_SPEED;
      f.crouching = false;
      const rollProgress = 1 - Math.max(0, f.rollTimer) / ROLL_DURATION;
      if (Math.random() < 0.45) {
        f.ghosts.push({ x: f.x, y: f.y, alpha: 0.45, rollAngle: rollProgress * Math.PI * 2 * f.rollDir });
      }
      if (f.rollTimer <= 0) {
        f.rolling = false;
        f.vx = 0;
      }
    } else {
      f.crouching = crouch && f.y >= GROUND_Y - 1;
      const speed = f.crouching ? MOVE_SPEED * 0.42 : MOVE_SPEED;
      f.vx = moveDir * speed;
    }

    f.x += f.vx * dt;
    // Arena boundaries (each fighter stays on their half + mid-street leeway)
    const minX = f.id === 1 ? 48 : 340;
    const maxX = f.id === 1 ? 460 : DUEL_WIDTH - 48;
    f.x = Math.max(minX, Math.min(maxX, f.x));

    // Jump & gravity
    if (f.y < GROUND_Y || f.vy < 0) {
      f.vy += GRAVITY * dt;
      f.y += f.vy * dt;
      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y;
        f.vy = 0;
        f.squashX = 1.16;
        f.squashY = 0.85;
        this.particles.burst(f.x, GROUND_Y, '#D7B78E', 5, 65, 160);
      }
    }

    // Smooth damped locomotion blend (prevents 1-frame leg/lean snapping on start/stop)
    const isGroundMoving = Math.abs(f.vx) > 10 && f.y >= GROUND_Y - 1 && !f.rolling;
    f.moveBlend += ((isGroundMoving ? 1 : 0) - f.moveBlend) * (1 - Math.exp(-dt / 0.065));
    const targetLean = (!f.rolling ? f.vx * 0.00038 : 0) + (f.hurtFlash > 0 ? -f.facing * f.hurtFlash * 0.14 : 0);
    f.leanBlend += (targetLean - f.leanBlend) * (1 - Math.exp(-dt / 0.075));

    if (isGroundMoving) {
      const dirSign = f.vx * f.facing >= 0 ? 1 : -1;
      const stepDelta = Math.abs(f.vx) * dt * 0.078;
      f.walkPhase += stepDelta * dirSign;
      f.stepDustAccum += stepDelta;
      if (f.stepDustAccum >= Math.PI) {
        f.stepDustAccum = 0;
        this.particles.burst(f.x - Math.sign(f.vx) * 8, GROUND_Y, 'rgba(215, 183, 142, 0.65)', 3, 40, 120);
      }
    }
    if (f.rolling && Math.random() < 0.45) {
      this.particles.burst(f.x, GROUND_Y, 'rgba(215, 183, 142, 0.7)', 2, 55, 130);
    }
    f.coatSway += dt * (2.5 + Math.abs(f.vx) * 0.02);

    // Aiming angle from foreground near shoulder
    if (f.id === 1) {
      const shoulderY = f.y - (99 - f.crouchBlend * 29);
      const shoulderX = f.x - f.facing * 8 + f.facing * f.crouchBlend * 5;
      f.aimAngle = Math.atan2(this.mouseY - shoulderY, this.mouseX - shoulderX);
    } else if (this.mode === '2P') {
      const targetY = opponent.y - (84 - opponent.crouchBlend * 28);
      const shoulderY = f.y - (99 - f.crouchBlend * 29);
      const shoulderX = f.x - f.facing * 8 + f.facing * f.crouchBlend * 5;
      f.aimAngle = Math.atan2(targetY - shoulderY, opponent.x - shoulderX);
    }
  }

  private updateAi(dt: number): { moveDir: number; crouch: boolean } {
    const ai = this.p2;
    const player = this.p1;
    const prof = this.arena.aiProfile;
    const diffMult = this.difficulty === 'easy' ? 1.35 : this.difficulty === 'medium' ? 1 : 0.78;

    if (this.phase === 'staredown') {
      this.aiFireTimer = (prof.reactionMs / 1000) * diffMult;
      return { moveDir: 0, crouch: false };
    }

    // Aim at player with arena-specific spread
    const targetY = player.y - (player.crouching ? 40 : 60);
    const shoulderY = ai.y - (ai.crouching ? 42 : 62);
    const baseAngle = Math.atan2(targetY - shoulderY, player.x - ai.x);
    ai.aimAngle = baseAngle;

    // Dodge incoming bullets
    const dangerBullet = this.bullets.find(
      (b) => b.owner === 1 && b.vx > 0 && ai.x - b.x > 18 && ai.x - b.x < 185 && Math.abs(b.y - (ai.y - 52)) < 48
    );
    if (dangerBullet && ai.rollCooldown <= 0 && Math.random() < prof.dodgeChance) {
      ai.vx = ai.x > DUEL_WIDTH - 120 ? -1 : 1;
      this.tryRoll(ai);
    }

    // Boss Dead-Eye in Arena 4
    if (prof.usesDeadEye && ai.deadEye >= 65 && ai.hp <= 60 && this.phase === 'fight') {
      this.tryDeadEye(ai);
    }

    // Strafe & cover movement
    this.aiStrafeTimer -= dt;
    if (this.aiStrafeTimer <= 0) {
      this.aiStrafeTimer = 0.55 + Math.random() * 0.75;
      this.aiStrafeDir = Math.random() < 0.5 ? -1 : 1;
    }

    // Crouch behind nearest intact cover while reloading
    let crouch = false;
    if (ai.reloading) {
      const myCover = this.covers.find((c) => c.hp > 0 && c.x > 400 && Math.abs(c.x + c.width / 2 - ai.x) < 90);
      if (myCover) {
        const coverRight = myCover.x + myCover.width + 18;
        if (Math.abs(ai.x - coverRight) > 10) {
          return { moveDir: ai.x < coverRight ? 1 : -1, crouch: false };
        }
        crouch = true;
      }
    }

    // Shooting cadence
    this.aiFireTimer -= dt;
    if (this.aiFireTimer <= 0 && !ai.rolling && !ai.reloading) {
      const spread = (Math.random() - 0.5) * 2 * prof.accuracySpread * diffMult;
      ai.aimAngle = baseAngle + spread;
      this.tryFire(ai);

      if (this.aiBurstLeft > 0) {
        this.aiBurstLeft -= 1;
        this.aiFireTimer = 0.28;
      } else {
        if (Math.random() < prof.burstChance) this.aiBurstLeft = 1;
        this.aiFireTimer = (0.7 + Math.random() * 0.65) * diffMult;
      }
    }

    return { moveDir: crouch ? 0 : this.aiStrafeDir, crouch };
  }

  private updateBullets(dt: number): void {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.prevX = b.x;
      b.prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      if (b.life <= 0 || b.x < -30 || b.x > DUEL_WIDTH + 30 || b.y < -30 || b.y > GROUND_Y + 6) {
        if (b.y >= GROUND_Y) {
          this.particles.burst(b.x, GROUND_Y, '#D7B78E', 5, 70, 180);
        }
        this.bullets.splice(i, 1);
        continue;
      }

      // Sub-step sweep along (prevX,prevY) -> (x,y) to prevent bullet tunneling (ga-physics-tuning)
      const steps = 3;
      let resolved = false;
      for (let s = 1; s <= steps && !resolved; s++) {
        const frac = s / steps;
        const sx = b.prevX + (b.x - b.prevX) * frac;
        const sy = b.prevY + (b.y - b.prevY) * frac;

        // 1. Check destructible covers
        for (const c of this.covers) {
          if (c.hp <= 0) continue;
          const top = GROUND_Y - c.height;
          if (sx >= c.x && sx <= c.x + c.width && sy >= top && sy <= GROUND_Y) {
            c.hp -= 1;
            c.shake = 0.14;
            sfx.woodHit();
            this.particles.burst(
              sx,
              sy,
              c.kind === 'boulder' ? '#B99882' : '#C8925A',
              c.hp <= 0 ? 18 : 8,
              c.hp <= 0 ? 175 : 100,
              240
            );
            if (c.hp <= 0) this.addTrauma(0.28);
            this.bullets.splice(i, 1);
            resolved = true;
            break;
          }
        }
        if (resolved) break;

        // 2. Check opponent hit (skipped if opponent is dodge-rolling!)
        const target = b.owner === 1 ? this.p2 : this.p1;
        if (target.rolling) continue;

        const bodyH = target.crouching ? 84 : 122;
        const topY = target.y - bodyH;
        const headBottom = topY + 28;

        if (Math.abs(sx - target.x) <= 22 && sy >= topY && sy <= target.y) {
          const isHeadshot = sy <= headBottom;
          const dmg = isHeadshot ? 40 : 22;
          target.hp = Math.max(0, target.hp - dmg);
          target.hurtFlash = 1;

          const shooter = b.owner === 1 ? this.p1 : this.p2;
          shooter.deadEye = Math.min(100, shooter.deadEye + (isHeadshot ? 30 : 15));

          if (isHeadshot) {
            this.hitStop = 0.075;
            this.addTrauma(0.6);
            if (!target.hatOff) {
              target.hatOff = true;
              this.flyingHats.push({
                x: target.x,
                y: topY,
                vx: (b.vx > 0 ? 1 : -1) * 145,
                vy: -250,
                rot: 0,
                vrot: (b.vx > 0 ? 1 : -1) * 9,
                color: target.palette.hat,
                owner: target.id,
              });
            }
            this.particles.burst(sx, sy, '#F5D37E', 18, 195, 220);
            this.particles.popup(target.x, topY - 12, 'HEADSHOT! -40', '#F5D37E');
            if (b.owner === 1) {
              this.score += 250;
              this.triggerCrowd('big');
            } else {
              this.triggerCrowd('miss');
            }
          } else {
            this.addTrauma(0.35);
            this.particles.burst(sx, sy, '#E05A3E', 10, 130, 200);
            this.particles.popup(target.x, sy - 10, `-${dmg}`, '#FFFBF2');
            if (b.owner === 1) {
              this.score += 100;
              this.triggerCrowd('hit');
            }
          }

          this.bullets.splice(i, 1);
          resolved = true;

          if (target.hp <= 0) {
            this.finishRound(b.owner);
            return;
          }
          this.emitHud();
        }
      }
    }
  }

  private finishRound(roundWinner: 1 | 2): void {
    this.hitStop = 0.14;
    this.addTrauma(0.75);
    if (roundWinner === 1) {
      this.p1Wins += 1;
      this.score += 500;
      this.triggerCrowd('big');
    } else {
      this.p2Wins += 1;
      this.triggerCrowd('miss');
    }

    if (this.p1Wins >= ROUNDS_TO_WIN || this.p2Wins >= ROUNDS_TO_WIN) {
      this.phase = 'gameover';
      this.winner = this.p1Wins >= ROUNDS_TO_WIN ? 1 : 2;
      this.bannerText = this.winner === 1 ? 'DUEL WON!' : 'DEFEATED';
      if (this.winner === 1) sfx.victory();
      else sfx.gameOver();
    } else {
      this.phase = 'roundEnd';
      this.phaseTimer = 1.8;
      this.bannerText = roundWinner === 1 ? 'ROUND P1!' : this.mode === '1P' ? 'RIVAL TAKES ROUND' : 'ROUND P2!';
    }
    this.emitHud();
  }

  private update(rawDt: number): void {
    // Exponential trauma decay & camera zoom blend (ga-camera-feel)
    this.trauma = Math.max(0, this.trauma - rawDt * 1.9);
    const targetZoom = this.phase === 'staredown' ? 1.05 : this.p1.deadEyeTimer > 0 || this.p2.deadEyeTimer > 0 ? 1.04 : 1;
    this.camZoom += (targetZoom - this.camZoom) * (1 - Math.exp(-rawDt / 0.18));

    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - rawDt);
      return;
    }

    const slowMo = this.p1.deadEyeTimer > 0 || this.p2.deadEyeTimer > 0 ? 0.34 : 1;
    const dt = rawDt * slowMo;

    this.particles.update(dt);
    for (const m of this.dustMotes) {
      m.x += m.vx * dt;
      if (m.x > DUEL_WIDTH + 10) m.x = -10;
    }
    this.tumbleX += rawDt * 42;
    this.tumbleRot += rawDt * 2.6;
    if (this.tumbleX > DUEL_WIDTH + 50) this.tumbleX = -50;

    for (const c of this.covers) {
      if (c.shake > 0) c.shake = Math.max(0, c.shake - rawDt);
    }

    for (const h of this.flyingHats) {
      h.vy += GRAVITY * 0.65 * dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.rot += h.vrot * dt;
      if (h.y > GROUND_Y - 4) {
        h.y = GROUND_Y - 4;
        h.vy *= -0.35;
        h.vx *= 0.72;
        h.vrot *= 0.65;
      }
    }

    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.shells.splice(i, 1);
        continue;
      }
      s.vy += GRAVITY * 0.72 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.vrot * dt;
      if (s.y > GROUND_Y - 2) {
        s.y = GROUND_Y - 2;
        s.vy *= -0.38;
        s.vx *= 0.65;
        s.vrot *= 0.5;
      }
    }

    if (this.phase === 'gameover') return;

    if (this.phase === 'roundEnd') {
      this.phaseTimer -= rawDt;
      if (this.phaseTimer <= 0) {
        this.round += 1;
        this.startRound();
      }
      return;
    }

    if (this.phase === 'staredown') {
      this.phaseTimer += rawDt;
      this.tickAccum += rawDt;
      if (this.tickAccum >= 0.75) {
        this.tickAccum = 0;
        sfx.duelTick();
      }
      if (this.phaseTimer >= this.drawWait) {
        this.phase = 'draw';
        this.phaseTimer = 0;
        this.bannerText = 'DRAW!';
        sfx.duelBell();
        this.addTrauma(0.35);
        this.emitHud();
      }
    } else if (this.phase === 'draw') {
      this.phaseTimer += rawDt;
      if (this.phaseTimer >= 1.1) {
        this.phase = 'fight';
        this.bannerText = '';
        this.emitHud();
      }
    }

    // Gather P1 input
    const p1Left = this.keys.has('KeyA') || this.virtualInput.left;
    const p1Right = this.keys.has('KeyD') || this.virtualInput.right;
    const p1Move = (p1Right ? 1 : 0) - (p1Left ? 1 : 0);
    const p1Crouch = this.keys.has('KeyS') || this.virtualInput.crouch;
    this.updateFighter(this.p1, dt, this.p2, p1Move, p1Crouch);

    // Gather P2 or AI input
    if (this.mode === '2P') {
      const p2Left = this.keys.has('ArrowLeft');
      const p2Right = this.keys.has('ArrowRight');
      const p2Move = (p2Right ? 1 : 0) - (p2Left ? 1 : 0);
      const p2Crouch = this.keys.has('ArrowDown');
      this.updateFighter(this.p2, dt, this.p1, p2Move, p2Crouch);
    } else {
      const aiIn = this.updateAi(dt);
      this.updateFighter(this.p2, dt, this.p1, aiIn.moveDir, aiIn.crouch);
    }

    this.updateBullets(dt);
  }

  private drawCover(ctx: CanvasRenderingContext2D, c: CoverState): void {
    if (c.hp <= 0) return;
    const ox = c.shake > 0 ? (Math.random() - 0.5) * 6 : 0;
    const x = c.x + ox;
    const y = GROUND_Y - c.height;

    ctx.save();
    // Ground contact shadow
    ctx.fillStyle = 'rgba(18, 10, 5, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x + c.width / 2, GROUND_Y + 3, c.width * 0.62, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Use painted sprite override preserving natural aspect ratio (no stretch)
    const sprite = this.sprites[c.kind];
    if (ready(sprite)) {
      const sh = c.height + 8;
      const sw = (sh * sprite.naturalWidth) / sprite.naturalHeight;
      const cx = x + c.width / 2;
      ctx.drawImage(sprite, cx - sw / 2, GROUND_Y - sh + 2, sw, sh);
      if (c.hp < c.maxHp) {
        ctx.strokeStyle = 'rgba(20, 10, 4, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - sw * 0.12, GROUND_Y - sh * 0.72);
        ctx.lineTo(cx + sw * 0.08, GROUND_Y - sh * 0.45);
        ctx.lineTo(cx - sw * 0.06, GROUND_Y - sh * 0.2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (c.kind === 'boulder') {
      const grad = ctx.createLinearGradient(x, y, x + c.width, GROUND_Y);
      grad.addColorStop(0, '#B87A56');
      grad.addColorStop(0.55, '#8A5236');
      grad.addColorStop(1, '#522E1E');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x + 3, GROUND_Y);
      ctx.lineTo(x - 2, y + 20);
      ctx.lineTo(x + c.width * 0.3, y + 2);
      ctx.lineTo(x + c.width * 0.78, y + 7);
      ctx.lineTo(x + c.width + 2, y + 26);
      ctx.lineTo(x + c.width - 2, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#26140C';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Sunlit rock facet
      ctx.fillStyle = 'rgba(255, 224, 178, 0.25)';
      ctx.beginPath();
      ctx.moveTo(x + c.width * 0.3, y + 3);
      ctx.lineTo(x + c.width * 0.76, y + 8);
      ctx.lineTo(x + c.width * 0.48, y + 24);
      ctx.lineTo(x + 4, y + 20);
      ctx.closePath();
      ctx.fill();
    } else if (c.kind === 'barrel') {
      // Shaded curved wooden oak barrel
      const grad = ctx.createLinearGradient(x, y, x + c.width, y);
      grad.addColorStop(0, '#5A3219');
      grad.addColorStop(0.32, '#A56A3B');
      grad.addColorStop(0.68, '#875229');
      grad.addColorStop(1, '#432412');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x + 5, y);
      ctx.quadraticCurveTo(x - 5, y + c.height * 0.5, x + 5, GROUND_Y);
      ctx.lineTo(x + c.width - 5, GROUND_Y);
      ctx.quadraticCurveTo(x + c.width + 5, y + c.height * 0.5, x + c.width - 5, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#241309';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Vertical stave seams
      ctx.strokeStyle = 'rgba(34, 17, 8, 0.42)';
      ctx.lineWidth = 1.2;
      for (const f of [0.28, 0.5, 0.72]) {
        ctx.beginPath();
        ctx.moveTo(x + c.width * f, y + 2);
        ctx.lineTo(x + c.width * f, GROUND_Y - 2);
        ctx.stroke();
      }

      // Iron hoops with brass rivets
      for (const hy of [y + 11, GROUND_Y - 12]) {
        ctx.fillStyle = '#3B3633';
        ctx.fillRect(x + 1, hy - 3, c.width - 2, 6);
        ctx.strokeStyle = '#1C1816';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1, hy - 3, c.width - 2, 6);
        ctx.fillStyle = '#C99B3B';
        ctx.beginPath();
        ctx.arc(x + 8, hy, 1.5, 0, Math.PI * 2);
        ctx.arc(x + c.width - 8, hy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Wooden cargo crate or upturned saloon table
      const grad = ctx.createLinearGradient(x, y, x, GROUND_Y);
      grad.addColorStop(0, c.kind === 'table' ? '#7E4A29' : '#B57B46');
      grad.addColorStop(1, c.kind === 'table' ? '#492713' : '#734521');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x, y, c.width, c.height, 3);
      ctx.fill();
      ctx.strokeStyle = '#241309';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Recessed inner panel & diagonal brace
      ctx.strokeStyle = '#4A2B16';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 5, y + 5, c.width - 10, c.height - 10);
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 6);
      ctx.lineTo(x + c.width - 6, GROUND_Y - 6);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 232, 185, 0.24)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + 2, y + 2);
      ctx.lineTo(x + c.width - 2, y + 2);
      ctx.stroke();
    }

    // Bullet damage cracks & splinters
    if (c.hp < c.maxHp) {
      ctx.strokeStyle = '#1B0E07';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + c.width * 0.35, y + 10);
      ctx.lineTo(x + c.width * 0.54, y + 24);
      ctx.lineTo(x + c.width * 0.4, y + 40);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawCowboy(ctx: CanvasRenderingContext2D, f: Fighter): void {
    const bodySprite = f.id === 1 ? this.sprites.hero : this.sprites.rival;

    // Dodge-roll afterimage trail (uses painted sprite when available)
    for (const g of f.ghosts) {
      ctx.save();
      ctx.globalAlpha = g.alpha * 0.42;
      ctx.translate(g.x, g.y - 38);
      ctx.rotate(g.rollAngle);
      if (ready(bodySprite)) {
        ctx.scale(0.65, 0.56);
        const gh = 110;
        const gw = (gh * bodySprite.naturalWidth) / bodySprite.naturalHeight;
        ctx.drawImage(bodySprite, -gw / 2, -gh / 2, gw, gh);
      } else {
        ctx.fillStyle = f.palette.coat;
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Ground contact shadow
    const airScale = Math.max(0.45, 1 - (GROUND_Y - f.y) / 180);
    ctx.fillStyle = 'rgba(15, 8, 4, 0.44)';
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 3, 28 * airScale, 7.5 * airScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(f.x, f.y);

    // Dodge-roll 360° curled tuck with smooth entry/exit envelope
    if (f.rolling) {
      const t = 1 - Math.max(0, f.rollTimer) / ROLL_DURATION;
      const tuck = Math.sin(t * Math.PI); // 0 -> 1 -> 0 smooth entry & recovery!
      ctx.translate(0, -18 - tuck * 20);
      ctx.rotate(t * Math.PI * 2 * f.rollDir);
      if (ready(bodySprite)) {
        const sx = 1 - tuck * 0.26;
        const sy = 1 - tuck * 0.38;
        ctx.scale(sx, sy);
        const rh = 122;
        const rw = (rh * bodySprite.naturalWidth) / bodySprite.naturalHeight;
        ctx.drawImage(bodySprite, -rw / 2, -rh * 0.55, rw, rh);
      } else {
        const grad = ctx.createRadialGradient(-4, -4, 3, 0, 0, 26);
        grad.addColorStop(0, f.palette.vest);
        grad.addColorStop(1, f.palette.coat);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 20, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    const crouchY = f.crouching ? 28 : 0;
    const mb = f.moveBlend;
    const stride = Math.sin(f.walkPhase) * 15 * mb;
    const kneeLiftA = Math.max(0, Math.cos(f.walkPhase)) * 8 * mb;
    const kneeLiftB = Math.max(0, -Math.cos(f.walkPhase)) * 8 * mb;
    const bob = Math.abs(Math.cos(f.walkPhase)) * -4.5 * mb;
    const lean = f.leanBlend;
    const breatheY = 1 + Math.sin(f.coatSway) * 0.013;

    // Painted 3-part articulated cutout puppet:
    // - Holstered during STEADY... (right hand hovering tensely over right-hip holster!)
    // - On DRAW!, right (foreground) arm whips revolver out of holster and tracks 360°!
    const holsteredUpper = f.id === 1 ? this.sprites.heroHolsteredUpper : this.sprites.rivalHolsteredUpper;
    const combatUpper = f.id === 1 ? this.sprites.heroUpper : this.sprites.rivalUpper;
    const legBackSprite = f.id === 1 ? this.sprites.heroLegBack : this.sprites.rivalLegBack;
    const legFrontSprite = f.id === 1 ? this.sprites.heroLegFront : this.sprites.rivalLegFront;
    const isHolstered = f.drawBlend < 0.12 && this.phase === 'staredown';
    const upperSprite = isHolstered && ready(holsteredUpper) ? holsteredUpper : combatUpper;
    const hasCutout = ready(upperSprite) && ready(legBackSprite) && ready(legFrontSprite);

    if (hasCutout || ready(bodySprite)) {
      const refSprite = hasCutout ? upperSprite : bodySprite;
      const targetH = 128; // Always full-size! Crouch bends knees & hunches torso instead of shrinking
      const targetW = (targetH * refSprite.naturalWidth) / refSprite.naturalHeight;
      const cb = f.crouchBlend;
      const airTuck = f.airBlend * 0.15;
      const spriteNaturalFacing = f.id === 1 ? 1 : -1;
      const flipX = f.facing !== spriteNaturalFacing ? -1 : 1;
      const dropY = cb * 29;
      const hunchRad = f.facing * (cb * 0.19 + mb * 0.045);

      ctx.save();
      ctx.scale(f.squashX, f.squashY);
      if (f.hurtFlash > 0.25) {
        ctx.filter = 'brightness(1.55) saturate(0.45)';
      }

      if (hasCutout) {
        const strideRad = Math.sin(f.walkPhase) * 0.27 * mb;
        const legScaleY = 1 - cb * 0.35 - airTuck;
        const legScaleX = 1 + cb * 0.14;
        const hipPivotY = -targetH * 0.51 * legScaleY;

        // 1. Back leg (with duster coat tail) swinging smoothly from hip
        ctx.save();
        ctx.translate(-f.facing * cb * 4, 0);
        ctx.translate(0, hipPivotY);
        ctx.rotate(-strideRad - f.facing * (cb * 0.11 + airTuck * 0.45));
        ctx.translate(0, -hipPivotY);
        ctx.scale(flipX * legScaleX, legScaleY);
        ctx.drawImage(legBackSprite, -targetW / 2, -targetH, targetW, targetH);
        ctx.restore();

        // 2. Front leg swinging oppositely from hip
        ctx.save();
        ctx.translate(f.facing * cb * 5, 0);
        ctx.translate(0, hipPivotY);
        ctx.rotate(strideRad + f.facing * (cb * 0.08 + airTuck * 0.38));
        ctx.translate(0, -hipPivotY);
        ctx.scale(flipX * legScaleX, legScaleY);
        ctx.drawImage(legFrontSprite, -targetW / 2, -targetH, targetW, targetH);
        ctx.restore();
      }

      // 3. Upper Torso + Head + Snug Stetson Hat + Foreground Right Gun-Arm (all sharing exact waist hierarchy!)
      const waistLocalY = -targetH * 0.48;
      const bodyRot = hunchRad + lean;
      ctx.save();
      ctx.translate(f.facing * cb * 5, dropY + bob + waistLocalY);
      ctx.rotate(bodyRot);
      ctx.scale(1, breatheY);
      ctx.translate(0, -waistLocalY);

      // Torso (with natural far left arm relaxed, right arm hovering when holstered)
      ctx.save();
      if (flipX === -1) ctx.scale(-1, 1);
      ctx.drawImage(hasCutout ? upperSprite : bodySprite, -targetW / 2, -targetH, targetW, targetH);
      ctx.restore();

      // Snug proportional Stetson Hat locked to head (detaches spinning on Headshot!)
      if (!f.hatOff) {
        const hatSprite = f.id === 1 ? this.sprites.hatHero : this.sprites.hatRival;
        if (ready(hatSprite)) {
          const hatH = 18.5;
          const hatW = (hatH * hatSprite.naturalWidth) / hatSprite.naturalHeight;
          const headOffsetX = f.facing * targetW * 0.17;
          ctx.save();
          ctx.translate(headOffsetX, -targetH * 0.945);
          if (f.facing === -1) ctx.scale(-1, 1);
          ctx.drawImage(hatSprite, -hatW / 2, -hatH * 0.55, hatW, hatH);
          ctx.restore();
        }
      }

      // 4. Foreground NEAR (RIGHT) Gun-Arm: whips out from hip holster on DRAW!, dips & ticks on Reload!
      if (!isHolstered) {
        const armSprite =
          f.id === 2 && ready(this.sprites.gunArmRival) ? this.sprites.gunArmRival : this.sprites.gunArm;
        if (ready(armSprite)) {
          const shX = -f.facing * targetW * 0.12;
          const shY = -targetH * 0.775;
          const holsterAngle = f.facing === 1 ? 1.18 : Math.PI - 1.18;
          const reloadTilt =
            f.facing === 1
              ? 0.65 + Math.sin(f.reloadTimer * 26) * 0.1
              : Math.PI - 0.65 - Math.sin(f.reloadTimer * 26) * 0.1;

          // Blend smoothly from holster whip-draw & reload pose to live aimAngle
          let worldArmAngle = f.aimAngle;
          if (f.drawBlend < 0.99) {
            worldArmAngle = holsterAngle + (worldArmAngle - holsterAngle) * f.drawBlend;
          }
          if (f.reloadBlend > 0.01) {
            worldArmAngle = worldArmAngle + (reloadTilt - worldArmAngle) * f.reloadBlend;
          }

          const kick = f.recoil * 0.28 * (f.facing === 1 ? -1 : 1);
          const localArmAngle = worldArmAngle - bodyRot + kick;

          ctx.save();
          ctx.translate(shX, shY);
          ctx.rotate(localArmAngle);
          if (Math.cos(worldArmAngle) < 0) ctx.scale(1, -1);

          const armH = 21;
          const armW = (armH * armSprite.naturalWidth) / armSprite.naturalHeight;
          ctx.drawImage(armSprite, -10, -armH * 0.54, armW, armH);

          if (f.muzzleFlash > 0) {
            if (ready(this.muzzleImg)) {
              ctx.drawImage(this.muzzleImg, armW - 14, -armH * 1.4, 42, 42);
            } else {
              ctx.fillStyle = 'rgba(255, 224, 130, 0.92)';
              ctx.beginPath();
              ctx.arc(armW - 4, -armH * 0.26, 12, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        }
      }

      ctx.restore();
      ctx.restore();
    } else {
      // High-detail hand-inked shaded articulated cowboy rig
      ctx.save();
      ctx.rotate(lean);

      // 1. Back Coat Cape (behind legs)
      const tailSweep = -f.vx * 0.085 + Math.sin(f.coatSway) * 7 * -f.facing;
      const coatGrad = ctx.createLinearGradient(-16, -78 + crouchY, 14, -14);
      coatGrad.addColorStop(0, f.palette.coat);
      coatGrad.addColorStop(1, '#24160E');
      ctx.fillStyle = coatGrad;
      ctx.beginPath();
      ctx.moveTo(-12 * f.facing, -74 + crouchY + bob);
      ctx.quadraticCurveTo(
        -22 * f.facing + tailSweep * 0.6,
        -42 + crouchY * 0.5,
        -24 * f.facing + tailSweep,
        -12 + crouchY * 0.25
      );
      ctx.lineTo(8 * f.facing + tailSweep * 0.35, -18 + crouchY * 0.25);
      ctx.lineTo(10 * f.facing, -72 + crouchY + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1B100A';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 2. Articulated 2-joint Legs, Leather Chaps & Spurred Cowboy Boots
      const drawLeg = (hipX: number, footX: number, lift: number, shade: string) => {
        const hipY = -44 + crouchY + bob;
        const kneeX = (hipX + footX) / 2 + 5 * f.facing;
        const kneeY = -22 + crouchY * 0.45 - lift * 0.6;
        const footY = -4 - lift;

        // Denim / chaps leg
        ctx.strokeStyle = shade;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        ctx.lineTo(kneeX, kneeY);
        ctx.lineTo(footX, footY - 4);
        ctx.stroke();
        ctx.strokeStyle = '#1A100A';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Cowboy Boot + Heel + Brass Spur
        ctx.fillStyle = '#382113';
        ctx.beginPath();
        ctx.moveTo(footX - 5 * f.facing, footY - 9);
        ctx.lineTo(footX + 5 * f.facing, footY - 9);
        ctx.lineTo(footX + 11 * f.facing, footY + 3);
        ctx.lineTo(footX - 6 * f.facing, footY + 3);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#180E08';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Brass spur glint
        ctx.fillStyle = '#D9A441';
        ctx.beginPath();
        ctx.arc(footX - 6 * f.facing, footY + 1, 2.2, 0, Math.PI * 2);
        ctx.fill();
      };

      drawLeg(-4 * f.facing, -8 * f.facing - stride, kneeLiftB, '#32251E');
      drawLeg(5 * f.facing, 9 * f.facing + stride, kneeLiftA, '#4A3629');

      // 3. Tapered Torso, Frontier Shirt, Buttoned Vest & Gunbelt
      const torsoTop = -84 + crouchY + bob;
      const torsoH = 44 - crouchY * 0.25;
      const vestGrad = ctx.createLinearGradient(-15, torsoTop, 15, torsoTop + torsoH);
      vestGrad.addColorStop(0, f.hurtFlash > 0.3 ? '#FFFBF2' : f.palette.vest);
      vestGrad.addColorStop(1, f.hurtFlash > 0.3 ? '#FFFBF2' : '#26170F');

      // Shirt collar / under-shirt
      ctx.fillStyle = '#EFE3CA';
      ctx.beginPath();
      ctx.roundRect(-13, torsoTop, 26, torsoH, 6);
      ctx.fill();
      ctx.strokeStyle = '#1B100A';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Tailored leather vest
      ctx.fillStyle = vestGrad;
      ctx.beginPath();
      ctx.moveTo(-14, torsoTop + 2);
      ctx.lineTo(14, torsoTop + 2);
      ctx.lineTo(12, torsoTop + torsoH - 4);
      ctx.lineTo(2 * f.facing, torsoTop + torsoH + 1);
      ctx.lineTo(-12, torsoTop + torsoH - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Brass vest buttons
      ctx.fillStyle = '#D9A441';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(3 * f.facing, torsoTop + 14 + i * 8, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gunbelt + Brass Buckle + Hip Holster
      const beltY = torsoTop + torsoH - 5;
      ctx.fillStyle = '#2C190E';
      ctx.fillRect(-14, beltY, 28, 7);
      ctx.fillStyle = '#EAB344';
      ctx.fillRect(3 * f.facing - 3, beltY + 1, 6, 5);
      // Holster
      ctx.fillStyle = '#4B2B17';
      ctx.beginPath();
      ctx.roundRect(-11 * f.facing - 4, beltY + 4, 9, 15, 3);
      ctx.fill();
      ctx.strokeStyle = '#1A0F08';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Bandana Scarf with flowing knot
      ctx.fillStyle = f.palette.bandana;
      ctx.beginPath();
      ctx.moveTo(-12, torsoTop + 1);
      ctx.lineTo(12, torsoTop + 1);
      ctx.lineTo(4 * f.facing, torsoTop + 16);
      ctx.lineTo(-15 * f.facing + tailSweep * 0.25, torsoTop + 13);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1B100A';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // 4. Chiseled Cowboy Head, Stubble & Eyes
      const headY = torsoTop - 11;
      const faceGrad = ctx.createRadialGradient(2 * f.facing, headY - 3, 2, 0, headY, 15);
      faceGrad.addColorStop(0, '#F0C59C');
      faceGrad.addColorStop(1, '#C68C61');
      ctx.fillStyle = faceGrad;
      ctx.beginPath();
      ctx.ellipse(0, headY, 12.5, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1B100A';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Jaw stubble & western mustache
      ctx.fillStyle = 'rgba(58, 34, 18, 0.35)';
      ctx.beginPath();
      ctx.arc(2 * f.facing, headY + 5, 8.5, 0.15, Math.PI - 0.15);
      ctx.fill();
      ctx.fillStyle = '#3D2415';
      ctx.beginPath();
      ctx.ellipse(5 * f.facing, headY + 4, 5.5, 2.2, 0.1 * f.facing, 0, Math.PI * 2);
      ctx.fill();

      // Focused brow & eye
      ctx.strokeStyle = '#24140B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(2 * f.facing, headY - 4);
      ctx.lineTo(8 * f.facing, headY - 3);
      ctx.stroke();
      ctx.fillStyle = '#1A0F09';
      ctx.beginPath();
      ctx.arc(5.5 * f.facing, headY - 1, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // 5. Shaded Curled-Brim Cowboy Hat (unless knocked off by Headshot!)
      if (!f.hatOff) {
        const hatSprite = f.id === 1 ? this.sprites.hatHero : this.sprites.hatRival;
        if (ready(hatSprite)) {
          ctx.drawImage(hatSprite, -24, headY - 29, 48, 26);
        } else {
          ctx.fillStyle = f.palette.hat;
          // Curled brim
          ctx.beginPath();
          ctx.moveTo(-25, headY - 11);
          ctx.quadraticCurveTo(0, headY - 5, 25, headY - 11);
          ctx.quadraticCurveTo(0, headY - 15, -25, headY - 11);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#140C07';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Creased crown
          ctx.beginPath();
          ctx.moveTo(-13, headY - 11);
          ctx.lineTo(-10, headY - 25);
          ctx.quadraticCurveTo(0, headY - 22, 10, headY - 25);
          ctx.lineTo(13, headY - 11);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Gold ribbon band
          ctx.fillStyle = '#EAB344';
          ctx.fillRect(-12, headY - 14.5, 24, 3);
        }
      }
      ctx.restore();
    }

    // 6. Procedural aiming arm fallback (only when painted bodySprite is not loaded)
    if (!ready(bodySprite)) {
      const shoulderY = (f.crouching ? -64 : -90) + bob;
      ctx.save();
      ctx.translate(0, shoulderY);
      const kick = f.recoil * 0.28 * (f.facing === 1 ? -1 : 1);
      ctx.rotate(f.aimAngle + kick);
      if (Math.cos(f.aimAngle) < 0) ctx.scale(1, -1);

      // Coat sleeve + cuff
      ctx.fillStyle = f.palette.coat;
      ctx.beginPath();
      ctx.roundRect(-2, -5.5, 24, 11, 5);
      ctx.fill();
      ctx.strokeStyle = '#1B100A';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Gloved hand
      ctx.fillStyle = '#5E381E';
      ctx.beginPath();
      ctx.arc(23, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Colt Revolver: wooden grip, brass trigger guard, steel cylinder, long barrel
      ctx.fillStyle = '#7A4826';
      ctx.beginPath();
      ctx.moveTo(21, 1);
      ctx.lineTo(26, 1);
      ctx.lineTo(23, 11);
      ctx.lineTo(18, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cylinder & Frame
      ctx.fillStyle = '#6B727A';
      ctx.fillRect(24, -5, 9, 7);
      ctx.strokeRect(24, -5, 9, 7);
      // Barrel + front sight
      ctx.fillStyle = '#8B939C';
      ctx.fillRect(32, -4.5, 14, 4);
      ctx.strokeRect(32, -4.5, 14, 4);
      ctx.fillStyle = '#2B2E32';
      ctx.fillRect(44, -6.5, 2, 2);

      if (f.muzzleFlash > 0) {
        if (ready(this.muzzleImg)) {
          ctx.drawImage(this.muzzleImg, 40, -22, 42, 42);
        } else {
          ctx.fillStyle = 'rgba(255, 224, 130, 0.92)';
          ctx.beginPath();
          ctx.arc(48, -2, 13, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Reloading progress bar above head
    if (f.reloading) {
      const pct = 1 - f.reloadTimer / RELOAD_TIME;
      ctx.fillStyle = 'rgba(20, 12, 6, 0.85)';
      ctx.fillRect(-22, -124 + crouchY, 44, 7);
      ctx.fillStyle = '#EAB344';
      ctx.fillRect(-21, -123 + crouchY, 42 * pct, 5);
    }

    ctx.restore();
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, DUEL_WIDTH, DUEL_HEIGHT);

    // 1. Camera Transform (bounded shake reduced under prefers-reduced-motion + subtle zoom)
    const shakeMag = this.trauma * this.trauma * (this.reducedMotion ? 4 : 14);
    const sx = (Math.random() - 0.5) * 2 * shakeMag;
    const sy = (Math.random() - 0.5) * 2 * shakeMag;

    ctx.save();
    ctx.translate(DUEL_WIDTH / 2 + sx, DUEL_HEIGHT / 2 + sy);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-DUEL_WIDTH / 2, -DUEL_HEIGHT / 2);

    // 2. Completely seamless transparent canvas (no rectangular ground fill or letterbox bars)
    // Warm lantern halos in Arena 4 (Midnight Saloon)
    if (this.arena.id === 4) {
      for (const lx of [120, DUEL_WIDTH - 120]) {
        const glow = ctx.createRadialGradient(lx, 175, 4, lx, 175, 110);
        glow.addColorStop(0, 'rgba(255, 205, 112, 0.35)');
        glow.addColorStop(1, 'rgba(255, 175, 70, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, 175, 110, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Drifting sunlit prairie dust motes
    for (const m of this.dustMotes) {
      ctx.fillStyle = `rgba(255, 238, 198, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Rolling Tumbleweed during staredown
    if (this.phase === 'staredown' || this.phase === 'draw') {
      ctx.save();
      ctx.translate(this.tumbleX, GROUND_Y - 16 - Math.abs(Math.sin(this.tumbleRot)) * 8);
      ctx.rotate(this.tumbleRot);
      ctx.strokeStyle = 'rgba(110, 74, 38, 0.78)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 9, (i * Math.PI) / 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Destructible Covers
    for (const c of this.covers) {
      this.drawCover(ctx, c);
    }

    // 5. Fighters
    this.drawCowboy(ctx, this.p1);
    this.drawCowboy(ctx, this.p2);

    // 6. Knocked-off hats (uses painted hat sprites when ready!)
    for (const h of this.flyingHats) {
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(h.rot);
      const hatSprite = h.owner === 1 ? this.sprites.hatHero : this.sprites.hatRival;
      if (ready(hatSprite)) {
        const hh = 22;
        const hw = (hh * hatSprite.naturalWidth) / hatSprite.naturalHeight;
        ctx.drawImage(hatSprite, -hw / 2, -hh / 2, hw, hh);
      } else {
        ctx.fillStyle = h.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-9, -10, 18, 10);
      }
      ctx.restore();
    }

    // 6.5 Ejected spinning brass shell casings
    for (const s of this.shells) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, s.life * 1.4);
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = '#EAB344';
      ctx.fillRect(-3, -1.3, 6, 2.6);
      ctx.strokeStyle = '#5A3A12';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(-3, -1.3, 6, 2.6);
      ctx.restore();
    }

    // 7. Bullet Tracers
    for (const b of this.bullets) {
      ctx.save();
      ctx.strokeStyle = '#FFF5D4';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.prevX - b.vx * 0.015, b.prevY - b.vy * 0.015);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.fillStyle = '#F5D37E';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. Aim Crosshair (1P mouse)
    if (this.phase === 'draw' || this.phase === 'fight') {
      ctx.save();
      ctx.strokeStyle = 'rgba(20, 10, 4, 0.78)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(this.mouseX, this.mouseY, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = this.p1.deadEyeTimer > 0 ? '#EAB344' : '#FFFBF2';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    this.particles.render(ctx);
    ctx.restore(); // end camera transform
  }
}

