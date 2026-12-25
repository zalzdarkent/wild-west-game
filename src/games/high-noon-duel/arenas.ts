export interface DuelCoverDef {
  x: number;
  width: number;
  height: number;
  maxHp: number;
  kind: 'barrel' | 'crate' | 'boulder' | 'table';
}

export interface DuelArenaDef {
  id: number;
  bgFile: string;
  fallbackBgUrl: string;
  bgFilter: string;
  name: { id: string; en: string };
  rivalName: string;
  rivalTitle: { id: string; en: string };
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  accentColor: string;
  rivalPalette: {
    coat: string;
    hat: string;
    bandana: string;
    vest: string;
  };
  aiProfile: {
    reactionMs: number;
    dodgeChance: number;
    burstChance: number;
    usesDeadEye: boolean;
    accuracySpread: number;
  };
  covers: DuelCoverDef[];
}

export const DUEL_ARENAS: DuelArenaDef[] = [
  {
    id: 1,
    bgFile: 'arena-1.jpg',
    fallbackBgUrl: '/assets/bg-wild-west.jpg',
    bgFilter: 'brightness(0.96) saturate(1.06)',
    name: { id: 'Dusty Main Street', en: 'Dusty Main Street' },
    rivalName: 'Billy "Quick-Hand"',
    rivalTitle: { id: 'Penembak Jalanan', en: 'Street Gunslinger' },
    skyTop: '#C98A54',
    skyBottom: '#F5D6A3',
    groundColor: '#A96B3E',
    accentColor: '#EAB344',
    rivalPalette: { coat: '#4A3122', hat: '#2C1D14', bandana: '#A82E26', vest: '#6D472F' },
    aiProfile: {
      reactionMs: 360,
      dodgeChance: 0.28,
      burstChance: 0.12,
      usesDeadEye: false,
      accuracySpread: 0.14,
    },
    covers: [
      { x: 255, width: 42, height: 52, maxHp: 3, kind: 'barrel' },
      { x: 505, width: 42, height: 52, maxHp: 3, kind: 'barrel' },
    ],
  },
  {
    id: 2,
    bgFile: 'arena-2.jpg',
    fallbackBgUrl: '/assets/ingame/saloon-dart-throw/bg.jpg',
    bgFilter: 'brightness(0.92) contrast(1.04)',
    name: { id: 'Old Train Depot', en: 'Old Train Depot' },
    rivalName: 'Calamity Jane',
    rivalTitle: { id: 'Pelari Stasiun', en: 'Depot Acrobat' },
    skyTop: '#9A6C4F',
    skyBottom: '#E9C28E',
    groundColor: '#7D5137',
    accentColor: '#D9822B',
    rivalPalette: { coat: '#3E5341', hat: '#4F3522', bandana: '#EAB344', vest: '#2A382C' },
    aiProfile: {
      reactionMs: 280,
      dodgeChance: 0.55,
      burstChance: 0.25,
      usesDeadEye: false,
      accuracySpread: 0.1,
    },
    covers: [
      { x: 235, width: 52, height: 60, maxHp: 4, kind: 'crate' },
      { x: 398, width: 46, height: 46, maxHp: 3, kind: 'barrel' },
      { x: 555, width: 52, height: 60, maxHp: 4, kind: 'crate' },
    ],
  },
  {
    id: 3,
    bgFile: 'arena-3.jpg',
    fallbackBgUrl: '/assets/ingame/prairie-archery/bg.jpg',
    bgFilter: 'brightness(0.86) saturate(1.25) hue-rotate(-14deg) contrast(1.08)',
    name: { id: 'Red-Rock Canyon', en: 'Red-Rock Canyon' },
    rivalName: 'Black-Hat Vance',
    rivalTitle: { id: 'Pemburu Ngarai', en: 'Canyon Outlaw' },
    skyTop: '#8C3F2B',
    skyBottom: '#E89B62',
    groundColor: '#8B462A',
    accentColor: '#E05A3E',
    rivalPalette: { coat: '#1D1816', hat: '#110E0D', bandana: '#8C1F1A', vest: '#3B2520' },
    aiProfile: {
      reactionMs: 225,
      dodgeChance: 0.5,
      burstChance: 0.55,
      usesDeadEye: false,
      accuracySpread: 0.075,
    },
    covers: [
      { x: 270, width: 58, height: 56, maxHp: 6, kind: 'boulder' },
      { x: 525, width: 58, height: 56, maxHp: 6, kind: 'boulder' },
    ],
  },
  {
    id: 4,
    bgFile: 'arena-4.jpg',
    fallbackBgUrl: '/assets/bg-wild-west.jpg',
    bgFilter: 'brightness(0.42) saturate(0.85) hue-rotate(195deg) contrast(1.2)',
    name: { id: 'Midnight Saloon', en: 'Midnight Saloon' },
    rivalName: 'Sheriff "Dead-Eye" Harlan',
    rivalTitle: { id: 'Legenda Wild West', en: 'Frontier Legend' },
    skyTop: '#16141F',
    skyBottom: '#402721',
    groundColor: '#3B2418',
    accentColor: '#F5D37E',
    rivalPalette: { coat: '#26212B', hat: '#17141A', bandana: '#D9A441', vest: '#5E1F1B' },
    aiProfile: {
      reactionMs: 185,
      dodgeChance: 0.65,
      burstChance: 0.62,
      usesDeadEye: true,
      accuracySpread: 0.055,
    },
    covers: [
      { x: 230, width: 52, height: 50, maxHp: 4, kind: 'table' },
      { x: 398, width: 44, height: 54, maxHp: 4, kind: 'barrel' },
      { x: 565, width: 52, height: 50, maxHp: 4, kind: 'table' },
    ],
  },
];

const UNLOCK_STORAGE_KEY = 'ww_high_noon_unlocked_arena';

export function getUnlockedArenaLevel(): number {
  try {
    const raw = localStorage.getItem(UNLOCK_STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 1;
    return Number.isFinite(parsed) ? Math.max(1, Math.min(DUEL_ARENAS.length, parsed)) : 1;
  } catch {
    return 1;
  }
}

export function saveUnlockedArenaLevel(level: number): number {
  const clamped = Math.max(1, Math.min(DUEL_ARENAS.length, level));
  try {
    localStorage.setItem(UNLOCK_STORAGE_KEY, String(clamped));
  } catch {
    // ignore storage errors
  }
  return clamped;
}

