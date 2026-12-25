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

let noiseBuffer: AudioBuffer | null = null;
let bus: AudioNode | null = null;

const GUNSHOT_SAMPLE_URL = '/assets/games/sound/gunshot-revolver.mp3';
const RELOAD_SAMPLE_URL = '/assets/games/sound/revolver-reload.mp3';

const rawSampleCache = new Map<string, Promise<ArrayBuffer | null>>();
const decodedSampleCache = new Map<string, AudioBuffer>();
const decodingInFlight = new Set<string>();

function fetchSampleBytes(url: string): Promise<ArrayBuffer | null> {
  const existing = rawSampleCache.get(url);
  if (existing) return existing;
  if (typeof fetch === 'undefined') return Promise.resolve(null);

  const req = fetch(url)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .catch(() => null);
  rawSampleCache.set(url, req);
  return req;
}

function ensureSampleDecoded(url: string, ctx: AudioContext): void {
  if (decodedSampleCache.has(url) || decodingInFlight.has(url)) return;
  decodingInFlight.add(url);

  void fetchSampleBytes(url)
    .then((bytes) => {
      if (!bytes) return null;
      return ctx.decodeAudioData(bytes.slice(0));
    })
    .then((buffer) => {
      if (buffer) decodedSampleCache.set(url, buffer);
    })
    .catch(() => {})
    .finally(() => {
      decodingInFlight.delete(url);
    });
}

function playSample(url: string, volume: number, fallback: () => void): void {
  const ctx = getContext();
  if (!ctx) return;

  const buffer = decodedSampleCache.get(url);
  if (!buffer) {
    ensureSampleDecoded(url, ctx);
    fallback();
    return;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  src.connect(gain);
  gain.connect(ctx.destination);
  src.start(0);
}

export function preloadQuickDrawSfx(): void {
  if (typeof window === 'undefined') return;
  const urls = [GUNSHOT_SAMPLE_URL, RELOAD_SAMPLE_URL];
  for (const url of urls) {
    void fetchSampleBytes(url);
    if (audioCtx) {
      ensureSampleDecoded(url, audioCtx);
    }
  }
}

// Filtered white-noise burst: the raw material for gunshots, clicks and breaking things.
// Goes through a compressor so layered bursts stay loud without clipping.
function noise(
  duration: number,
  type: BiquadFilterType,
  freq: number,
  volume: number,
  delay = 0,
  endFreq = freq
): void {
  const ctx = getContext();
  if (!ctx) return;
  if (!noiseBuffer || noiseBuffer.sampleRate !== ctx.sampleRate) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (!bus || bus.context !== ctx) {
    bus = ctx.createDynamicsCompressor();
    bus.connect(ctx.destination);
  }

  const now = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, now);
  filter.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  src.connect(filter).connect(gain).connect(bus);
  src.start(now, Math.random() * 0.4);
  src.stop(now + duration);
}

// One piece of metal clacking against another
function click(delay: number, freq: number, volume: number): void {
  noise(0.022, 'bandpass', freq, volume, delay);
  tone(freq * 0.62, 0.03, 'square', volume * 0.07, delay);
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
    playSample(GUNSHOT_SAMPLE_URL, 0.85, () => {
      noise(0.05, 'highpass', 1800, 0.45); // crack
      noise(0.32, 'lowpass', 3800, 0.42, 0, 260); // blast
      tone(150, 0.2, 'sine', 0.24, 0, 42); // chest thump
      noise(0.3, 'lowpass', 1100, 0.12, 0.12, 240); // slap off the saloon wall
      noise(0.34, 'lowpass', 700, 0.06, 0.27, 180);
    });
  },
  // Spans the 0.55 s reload: gate opens, six rounds drop in, hammer cocks
  reload() {
    playSample(RELOAD_SAMPLE_URL, 0.85, () => {
      click(0, 1900, 0.5);
      for (let i = 0; i < 6; i++) click(0.08 + i * 0.052, 3200 + (i % 2) * 500, 0.28);
      click(0.43, 1500, 0.55);
      click(0.5, 2300, 0.65);
    });
  },
  dryFire() {
    click(0, 2600, 0.4);
  },
  glassBreak() {
    // Initial crisp glass impact + shatter burst (delayed slightly so it cuts through the gunshot)
    noise(0.08, 'highpass', 2400, 1.15, 0.015, 5200);
    noise(0.32, 'highpass', 3800, 0.95, 0.03, 6200);
    noise(0.16, 'bandpass', 4600, 0.85, 0.06, 2800);

    // Dense crystalline shard pings (main shatter)
    const mainShards = [2650, 3420, 4180, 4890, 5620, 6350, 7100, 3890, 5240];
    mainShards.forEach((baseFreq, i) => {
      const jitter = (Math.random() - 0.5) * 420;
      const delay = 0.02 + i * 0.018 + Math.random() * 0.012;
      tone(baseFreq + jitter, 0.11 + Math.random() * 0.06, 'sine', 0.14, delay, baseFreq * 0.92);
      tone((baseFreq + jitter) * 1.48, 0.06, 'triangle', 0.06, delay);
    });

    // Trailing falling glass tinkles hitting the wooden shelf
    for (let i = 0; i < 7; i++) {
      const delay = 0.16 + i * 0.042 + Math.random() * 0.025;
      const freq = 3300 + Math.random() * 4200;
      tone(freq, 0.075, 'sine', 0.095 - i * 0.008, delay, freq * 0.96);
      noise(0.025, 'highpass', 4500, 0.35, delay);
    }
  },
  woodHit() {
    noise(0.1, 'bandpass', 650, 0.9, 0, 300);
    tone(180, 0.09, 'triangle', 0.16, 0, 90);
  },
  badgeDing() {
    tone(1318, 0.5, 'sine', 0.12);
    tone(1975, 0.38, 'sine', 0.07);
  },
  arrowRelease() {
    // Bowstring twang + air whoosh
    tone(220, 0.18, 'triangle', 0.13, 0, 90);
    noise(0.06, 'highpass', 2000, 0.45);
    noise(0.32, 'bandpass', 1800, 0.18, 0.04, 700);
  },
  arrowThud(bullseye: boolean) {
    // Straw target impact thud
    noise(0.12, 'lowpass', 900, 0.75, 0, 250);
    tone(125, 0.09, 'triangle', 0.15, 0, 60);
    if (bullseye) {
      tone(1318, 0.45, 'sine', 0.13, 0.02);
      tone(1975, 0.35, 'sine', 0.09, 0.06);
    }
  },
  arrowMissGround() {
    noise(0.15, 'lowpass', 400, 0.65, 0, 140);
    tone(95, 0.1, 'triangle', 0.1, 0, 50);
  },
  balloonPop() {
    noise(0.05, 'highpass', 1500, 0.85, 0, 3200);
    tone(520, 0.08, 'sine', 0.12, 0.02, 880);
    tone(880, 0.14, 'sine', 0.11, 0.07, 1180);
  },
  dartLock(step: 1 | 2 | 3) {
    const freq = step === 1 ? 2400 : step === 2 ? 3000 : 3600;
    click(0, freq, 0.45);
  },
  dartThrow() {
    noise(0.14, 'bandpass', 1200, 0.35, 0, 2600);
    tone(320, 0.08, 'triangle', 0.07, 0, 160);
  },
  dartStick(kind: 'normal' | 'double' | 'triple' | 'bullseye' | 'miss' | 'wire') {
    if (kind === 'miss') {
      noise(0.08, 'bandpass', 550, 0.6, 0, 260);
      tone(130, 0.07, 'triangle', 0.12, 0, 70);
      return;
    }
    if (kind === 'wire') {
      click(0, 4200, 0.55);
      tone(2600, 0.14, 'sine', 0.09, 0.01, 2100);
      return;
    }
    // Crisp sisal-board thud
    noise(0.04, 'bandpass', 1400, 0.55, 0, 900);
    tone(145, 0.075, 'triangle', 0.16, 0, 75);
    if (kind === 'double') {
      tone(660, 0.14, 'sine', 0.11, 0.04, 880);
    } else if (kind === 'triple') {
      tone(660, 0.12, 'sine', 0.11, 0.04, 880);
      tone(990, 0.16, 'sine', 0.12, 0.11, 1180);
    } else if (kind === 'bullseye') {
      tone(880, 0.22, 'sine', 0.14, 0.03);
      tone(1320, 0.28, 'sine', 0.13, 0.08);
    }
  },
  dartBust() {
    tone(210, 0.22, 'sawtooth', 0.11, 0, 90);
    tone(150, 0.24, 'triangle', 0.1, 0.08, 70);
  },
  duelTick() {
    click(0, 1400, 0.28);
  },
  duelBell() {
    // High-noon church bell toll
    tone(587.33, 0.9, 'sine', 0.18, 0);
    tone(880, 0.75, 'sine', 0.12, 0.01);
    tone(1174.66, 0.5, 'triangle', 0.08, 0.02);
    noise(0.04, 'bandpass', 2600, 0.35);
  },
  duelDodge() {
    noise(0.18, 'bandpass', 720, 0.42, 0, 320);
    tone(160, 0.12, 'triangle', 0.09, 0, 95);
  },
  duelDeadEye() {
    tone(130, 0.45, 'sine', 0.22, 0, 52);
    tone(260, 0.38, 'triangle', 0.09, 0.03, 110);
    noise(0.28, 'lowpass', 600, 0.28, 0, 180);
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
