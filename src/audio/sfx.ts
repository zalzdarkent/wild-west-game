import type { SkinRarity } from '../data/skins';

/**
 * Zero-dependency Web Audio API Procedural SFX Engine.
 * Produces tactile, warm retro-cafe arcade sounds with zero network latency.
 */

let audioCtx: AudioContext | null = null;
let enabled = true;

export function setSfxEnabled(next: boolean): void {
  enabled = next;
}

function getContext(): AudioContext | null {
  if (!enabled || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.12,
  delay = 0,
  endFreq?: number
): void {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const sfx = {
  tap() {
    tone(520, 0.055, 'triangle', 0.09, 0, 380);
  },
  tabSwitch() {
    tone(420, 0.06, 'sine', 0.08, 0, 580);
  },
  error() {
    tone(220, 0.14, 'sawtooth', 0.08, 0, 140);
  },
  coinTopUp() {
    tone(587.33, 0.1, 'triangle', 0.12, 0);
    tone(880, 0.14, 'triangle', 0.13, 0.07);
    tone(1174.66, 0.22, 'sine', 0.12, 0.15);
  },
  gachaCrank() {
    tone(260, 0.08, 'square', 0.06, 0, 320);
    tone(310, 0.08, 'square', 0.06, 0.11, 380);
    tone(360, 0.1, 'square', 0.06, 0.22, 440);
  },
  capsuleDrop() {
    tone(420, 0.09, 'triangle', 0.12, 0, 180);
    tone(290, 0.07, 'triangle', 0.09, 0.11, 160);
  },
  capsuleReveal(rarity: SkinRarity | 'game') {
    if (rarity === 'legendary' || rarity === 'game') {
      tone(523.25, 0.12, 'triangle', 0.13, 0);
      tone(659.25, 0.12, 'triangle', 0.13, 0.09);
      tone(783.99, 0.14, 'triangle', 0.14, 0.18);
      tone(1046.5, 0.34, 'sine', 0.15, 0.28);
    } else if (rarity === 'epic') {
      tone(440, 0.12, 'triangle', 0.12, 0);
      tone(659.25, 0.14, 'triangle', 0.12, 0.09);
      tone(880, 0.24, 'sine', 0.13, 0.18);
    } else {
      tone(440, 0.1, 'triangle', 0.1, 0);
      tone(587.33, 0.18, 'sine', 0.11, 0.08);
    }
  },
  stackDrop(combo: number) {
    const base = 330 + Math.min(combo, 12) * 35;
    tone(base, 0.09, 'triangle', 0.12, 0, base * 1.15);
  },
  stackTopple() {
    tone(280, 0.22, 'sawtooth', 0.1, 0, 95);
  },
  hexPlace() {
    tone(390, 0.07, 'triangle', 0.1, 0, 480);
  },
  hexCapture(count: number) {
    const n = Math.min(count, 4);
    for (let i = 0; i < n; i++) {
      tone(460 + i * 95, 0.1, 'sine', 0.1, i * 0.055);
    }
  },
  flipper() {
    tone(220, 0.055, 'triangle', 0.11, 0, 520);
  },
  bumper(combo: number) {
    const f = 520 + Math.min(combo, 10) * 55;
    tone(f, 0.09, 'sine', 0.13, 0, f * 1.25);
  },
  billiardStrike(power: number) {
    const vol = Math.min(0.18, 0.06 + power * 0.12);
    tone(190 + power * 90, 0.055, 'triangle', vol, 0, 95);
  },
  billiardHit(intensity: number) {
    const vol = Math.min(0.15, 0.03 + intensity * 0.12);
    tone(950 + intensity * 450, 0.032, 'sine', vol, 0, 520);
  },
  billiardCushion(intensity: number) {
    const vol = Math.min(0.1, 0.02 + intensity * 0.08);
    tone(150, 0.045, 'triangle', vol, 0, 90);
  },
  billiardPocket() {
    tone(220, 0.09, 'triangle', 0.13, 0, 120);
    tone(160, 0.12, 'sine', 0.1, 0.06, 95);
  },
  gunshot() {
    tone(190, 0.08, 'sawtooth', 0.14, 0, 52);
    tone(95, 0.11, 'square', 0.09, 0.015, 42);
  },
  reload() {
    tone(420, 0.045, 'square', 0.07, 0, 520);
    tone(620, 0.05, 'triangle', 0.08, 0.08, 720);
  },
  arrowRelease() {
    tone(360, 0.1, 'triangle', 0.1, 0, 150);
  },
  arrowThud(bullseye: boolean) {
    tone(bullseye ? 640 : 180, 0.08, 'triangle', 0.13, 0, bullseye ? 960 : 85);
    if (bullseye) tone(980, 0.16, 'sine', 0.12, 0.07, 1180);
  },
  victory() {
    tone(523.25, 0.12, 'triangle', 0.12, 0);
    tone(659.25, 0.12, 'triangle', 0.12, 0.1);
    tone(783.99, 0.12, 'triangle', 0.12, 0.2);
    tone(1046.5, 0.35, 'triangle', 0.14, 0.3);
  },
  gameOver() {
    tone(360, 0.14, 'triangle', 0.11, 0, 280);
    tone(260, 0.24, 'triangle', 0.11, 0.15, 160);
  },
};
