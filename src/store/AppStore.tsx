import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { DEFAULT_UNLOCKED_GAME_IDS, GAMES, VISIBLE_GAMES, type GameId } from '../data/games';
import {
  DEFAULT_EQUIPPED_SKINS,
  DEFAULT_OWNED_SKIN_IDS,
  GACHA_POOL_SKINS,
  getSkinById,
  getSkinsForGame,
  SKINS,
  type SkinDefinition,
} from '../data/skins';
import {
  calculateStarPriceIDR,
  GACHA_DUPLICATE_REFUND,
  GACHA_GAME_COST,
  GACHA_SKIN_COST,
} from '../data/pricing';
import { TRANSLATIONS, type Language, type TranslationDict } from '../i18n/translations';
import { setSfxEnabled } from '../audio/sfx';

export type ThemeMode = 'light' | 'dark';

export interface TopUpRecord {
  id: string;
  stars: number;
  priceIDR: number;
  method: string;
  timestamp: string;
}

export interface AppState {
  nickname: string;
  lang: Language;
  theme: ThemeMode;
  sfxEnabled: boolean;
  onboardingDone: boolean;
  guideDone: boolean;
  seenGameTours: Partial<Record<GameId, boolean>>;
  stars: number;
  topUpHistory: TopUpRecord[];
  unlockedGameIds: GameId[];
  ownedSkinIds: string[];
  equippedSkins: Record<GameId, string>;
  highScores: Partial<Record<GameId, number>>;
  gamesPlayed: Partial<Record<GameId, number>>;
}

const STORAGE_KEY = 'kafe_arcade_state_v1';

const INITIAL_STATE: AppState = {
  nickname: '',
  lang: 'id',
  theme: 'light',
  sfxEnabled: true,
  onboardingDone: false,
  guideDone: false,
  seenGameTours: {},
  stars: 0,
  topUpHistory: [],
  unlockedGameIds: [...DEFAULT_UNLOCKED_GAME_IDS],
  ownedSkinIds: [...DEFAULT_OWNED_SKIN_IDS],
  equippedSkins: { ...DEFAULT_EQUIPPED_SKINS },
  highScores: {},
  gamesPlayed: {},
};

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const validGameIds = new Set(GAMES.map((g) => g.id));
    const validSkinIds = new Set(SKINS.map((s) => s.id));
    return {
      ...INITIAL_STATE,
      ...parsed,
      unlockedGameIds: Array.isArray(parsed.unlockedGameIds)
        ? Array.from(
            new Set([
              ...DEFAULT_UNLOCKED_GAME_IDS,
              ...parsed.unlockedGameIds.filter((id) => validGameIds.has(id)),
            ])
          )
        : [...DEFAULT_UNLOCKED_GAME_IDS],
      ownedSkinIds: Array.isArray(parsed.ownedSkinIds)
        ? Array.from(
            new Set([
              ...DEFAULT_OWNED_SKIN_IDS,
              ...parsed.ownedSkinIds.filter((id) => validSkinIds.has(id)),
            ])
          )
        : [...DEFAULT_OWNED_SKIN_IDS],
      equippedSkins: {
        ...DEFAULT_EQUIPPED_SKINS,
        ...(parsed.equippedSkins ?? {}),
      },
      topUpHistory: Array.isArray(parsed.topUpHistory) ? parsed.topUpHistory : [],
      seenGameTours: parsed.seenGameTours ?? {},
      highScores: parsed.highScores ?? {},
      gamesPlayed: parsed.gamesPlayed ?? {},
    };
  } catch {
    return INITIAL_STATE;
  }
}

type Action =
  | { type: 'COMPLETE_ONBOARDING'; nickname: string; lang: Language }
  | { type: 'COMPLETE_GUIDE' }
  | { type: 'OPEN_GUIDE' }
  | { type: 'COMPLETE_GAME_TOUR'; gameId: GameId }
  | { type: 'OPEN_GAME_TOUR'; gameId: GameId }
  | { type: 'SET_LANG'; lang: Language }
  | { type: 'TOGGLE_THEME' }
  | { type: 'TOGGLE_SFX' }
  | { type: 'TOP_UP_STARS'; stars: number; method: string }
  | { type: 'UNLOCK_GAME_VIA_GACHA'; gameId: GameId }
  | { type: 'CLAIM_SKIN_VIA_GACHA'; skinId: string; isDuplicate: boolean }
  | { type: 'BUY_SKIN'; skinId: string; price: number; gameId: GameId }
  | { type: 'EQUIP_SKIN'; gameId: GameId; skinId: string }
  | { type: 'RECORD_GAME_RESULT'; gameId: GameId; score: number };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'COMPLETE_ONBOARDING':
      return {
        ...state,
        nickname: action.nickname.trim() || 'Guest',
        lang: action.lang,
        onboardingDone: true,
      };
    case 'COMPLETE_GUIDE':
      return { ...state, guideDone: true };
    case 'OPEN_GUIDE':
      return { ...state, guideDone: false };
    case 'COMPLETE_GAME_TOUR':
      return {
        ...state,
        seenGameTours: { ...state.seenGameTours, [action.gameId]: true },
      };
    case 'OPEN_GAME_TOUR':
      return {
        ...state,
        seenGameTours: { ...state.seenGameTours, [action.gameId]: false },
      };
    case 'SET_LANG':
      return { ...state, lang: action.lang };
    case 'TOGGLE_THEME':
      return { ...state, theme: state.theme === 'light' ? 'dark' : 'light' };
    case 'TOGGLE_SFX':
      return { ...state, sfxEnabled: !state.sfxEnabled };
    case 'TOP_UP_STARS': {
      const priceIDR = calculateStarPriceIDR(action.stars);
      const record: TopUpRecord = {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        stars: action.stars,
        priceIDR,
        method: action.method,
        timestamp: new Date().toISOString(),
      };
      return {
        ...state,
        stars: state.stars + action.stars,
        topUpHistory: [record, ...state.topUpHistory].slice(0, 30),
      };
    }
    case 'UNLOCK_GAME_VIA_GACHA': {
      if (state.stars < GACHA_GAME_COST || state.unlockedGameIds.includes(action.gameId)) {
        return state;
      }
      return {
        ...state,
        stars: state.stars - GACHA_GAME_COST,
        unlockedGameIds: [...state.unlockedGameIds, action.gameId],
      };
    }
    case 'CLAIM_SKIN_VIA_GACHA': {
      if (state.stars < GACHA_SKIN_COST) return state;
      const nextStars =
        state.stars - GACHA_SKIN_COST + (action.isDuplicate ? GACHA_DUPLICATE_REFUND : 0);
      return {
        ...state,
        stars: nextStars,
        ownedSkinIds: action.isDuplicate
          ? state.ownedSkinIds
          : [...state.ownedSkinIds, action.skinId],
      };
    }
    case 'BUY_SKIN': {
      if (state.stars < action.price || state.ownedSkinIds.includes(action.skinId)) {
        return state;
      }
      return {
        ...state,
        stars: state.stars - action.price,
        ownedSkinIds: [...state.ownedSkinIds, action.skinId],
        equippedSkins: {
          ...state.equippedSkins,
          [action.gameId]: action.skinId,
        },
      };
    }
    case 'EQUIP_SKIN': {
      if (!state.ownedSkinIds.includes(action.skinId)) return state;
      return {
        ...state,
        equippedSkins: {
          ...state.equippedSkins,
          [action.gameId]: action.skinId,
        },
      };
    }
    case 'RECORD_GAME_RESULT': {
      const prevHigh = state.highScores[action.gameId] ?? 0;
      const prevCount = state.gamesPlayed[action.gameId] ?? 0;
      return {
        ...state,
        highScores: {
          ...state.highScores,
          [action.gameId]: Math.max(prevHigh, Math.floor(action.score)),
        },
        gamesPlayed: {
          ...state.gamesPlayed,
          [action.gameId]: prevCount + 1,
        },
      };
    }
    default:
      return state;
  }
}

export interface GachaGameResult {
  ok: boolean;
  reason?: 'insufficient_stars' | 'all_unlocked';
  gameId?: GameId;
}

export interface GachaSkinResult {
  ok: boolean;
  reason?: 'insufficient_stars';
  skin?: SkinDefinition;
  isDuplicate?: boolean;
}

interface AppStoreContextValue {
  state: AppState;
  t: TranslationDict;
  completeOnboarding: (nickname: string, lang: Language) => void;
  completeGuide: () => void;
  openGuide: () => void;
  completeGameTour: (gameId: GameId) => void;
  openGameTour: (gameId: GameId) => void;
  setLang: (lang: Language) => void;
  toggleTheme: () => void;
  toggleSfx: () => void;
  topUpStars: (stars: number, method: string) => void;
  spinGameGacha: () => GachaGameResult;
  spinSkinGacha: () => GachaSkinResult;
  buySkin: (skinId: string) => boolean;
  equipSkin: (gameId: GameId, skinId: string) => void;
  recordGameResult: (gameId: GameId, score: number) => void;
  getEquippedSkin: (gameId: GameId) => SkinDefinition;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

function pickWeightedSkin(): SkinDefinition {
  // Weighted rarity roll: Common/Rare 60%, Epic 28%, Legendary 12%
  const roll = Math.random();
  let targetRarities: SkinDefinition['rarity'][];
  if (roll < 0.12) targetRarities = ['legendary'];
  else if (roll < 0.4) targetRarities = ['epic'];
  else targetRarities = ['rare', 'common'];

  const bucket = GACHA_POOL_SKINS.filter((s) => targetRarities.includes(s.rarity));
  const source = bucket.length > 0 ? bucket : GACHA_POOL_SKINS;
  return source[Math.floor(Math.random() * source.length)];
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.setAttribute('lang', state.lang);
  }, [state.theme, state.lang]);

  useEffect(() => {
    setSfxEnabled(state.sfxEnabled);
  }, [state.sfxEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues in private browsing
    }
  }, [state]);

  const recordGameResult = useCallback(
    (gameId: GameId, score: number) => dispatch({ type: 'RECORD_GAME_RESULT', gameId, score }),
    []
  );

  const value = useMemo<AppStoreContextValue>(() => {
    const t = TRANSLATIONS[state.lang];

    return {
      state,
      t,
      completeOnboarding: (nickname, lang) =>
        dispatch({ type: 'COMPLETE_ONBOARDING', nickname, lang }),
      completeGuide: () => dispatch({ type: 'COMPLETE_GUIDE' }),
      openGuide: () => dispatch({ type: 'OPEN_GUIDE' }),
      completeGameTour: (gameId) => dispatch({ type: 'COMPLETE_GAME_TOUR', gameId }),
      openGameTour: (gameId) => dispatch({ type: 'OPEN_GAME_TOUR', gameId }),
      setLang: (lang) => dispatch({ type: 'SET_LANG', lang }),
      toggleTheme: () => dispatch({ type: 'TOGGLE_THEME' }),
      toggleSfx: () => dispatch({ type: 'TOGGLE_SFX' }),
      topUpStars: (stars, method) => dispatch({ type: 'TOP_UP_STARS', stars, method }),
      spinGameGacha: () => {
        const lockedGames = VISIBLE_GAMES.filter((g) => g.isFullPlayable && !state.unlockedGameIds.includes(g.id));
        if (lockedGames.length === 0) return { ok: false, reason: 'all_unlocked' };
        if (state.stars < GACHA_GAME_COST) return { ok: false, reason: 'insufficient_stars' };
        const chosen = lockedGames[Math.floor(Math.random() * lockedGames.length)];
        dispatch({ type: 'UNLOCK_GAME_VIA_GACHA', gameId: chosen.id });
        return { ok: true, gameId: chosen.id };
      },
      spinSkinGacha: () => {
        if (state.stars < GACHA_SKIN_COST) return { ok: false, reason: 'insufficient_stars' };
        const skin = pickWeightedSkin();
        const isDuplicate = state.ownedSkinIds.includes(skin.id);
        dispatch({ type: 'CLAIM_SKIN_VIA_GACHA', skinId: skin.id, isDuplicate });
        return { ok: true, skin, isDuplicate };
      },
      buySkin: (skinId) => {
        const skin = getSkinById(skinId);
        if (!skin) return false;
        if (state.ownedSkinIds.includes(skinId)) return false;
        if (state.stars < skin.priceStars) return false;
        dispatch({
          type: 'BUY_SKIN',
          skinId: skin.id,
          price: skin.priceStars,
          gameId: skin.gameId,
        });
        return true;
      },
      equipSkin: (gameId, skinId) => dispatch({ type: 'EQUIP_SKIN', gameId, skinId }),
      recordGameResult,
      getEquippedSkin: (gameId) => {
        const skinId = state.equippedSkins[gameId] ?? DEFAULT_EQUIPPED_SKINS[gameId];
        return (
          getSkinById(skinId) ??
          getSkinById(DEFAULT_EQUIPPED_SKINS[gameId]) ??
          getSkinsForGame(gameId)[0] ??
          SKINS[0]
        );
      },
    };
  }, [state, recordGameResult]);

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore must be used within AppStoreProvider');
  }
  return ctx;
}
