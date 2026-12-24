# Implementation Plan: Kafe Arcade (Prompt Tahap 1)

## Overview
Build **Kafe Arcade**, an original browser mini-game hub using **React + Vite + TypeScript**, styled with a warm **"Cozy Retro Diner & Board Cafe"** design system ([DESIGN.md](file:///mnt/dbc3da04-6d5b-4871-bf03-95ab72048fc3/Projects/game/DESIGN.md)). The app features bilingual onboarding (ID/EN), a strict Star (`★`) Top-Up converter, two GSAP-animated Gacha machines, a uniform Pre-Game Lobby with Skin Shop, **3 fully playable 60fps Canvas mini-games** (*Stack & Serve*, *Hexa Territory*, *Bounce Pinball*), and **5 locked upcoming games** unlockable via Gacha with clean playable mini-previews.

## Architecture Decisions
1. **Stack:** Vite + React 19 + TypeScript + Tailwind CSS v4 (or clean CSS tokens + Tailwind utilities) + `gsap` + `@gsap/react` + `lucide-react`.
2. **State & Persistence:** Single typed `AppStoreContext` (`useReducer` + `localStorage` auto-sync under key `kafe_arcade_v1`) holding profile (`nickname`, `lang`, `theme`, `sfxEnabled`, `onboardingDone`, `guideDone`), economy (`stars`, `topUpHistory`), progression (`unlockedGameIds`, `highScores`, `levels`, `ownedSkinIds`, `equippedSkins`).
3. **Zero-Jank 60fps Game Architecture:**
   - Every playable game splits into `engine.ts` (pure TS simulation, fixed-timestep loop, Canvas 2D renderer, offscreen static cache, pooled particles) and `GameView.tsx` (thin React shell for HUD, touch controls, pause/game-over overlay).
   - Zero `useState` updates inside `requestAnimationFrame`.
4. **Custom Assets:**
   - Local SVG artwork in `src/assets/svg/` for all 8 game coasters, cafe props, and QRIS mock matrix.
   - Procedural Web Audio API SFX synthesizer in `src/audio/sfx.ts` (zero external MP3 dependencies, instant response).
5. **Strict Pricing Contract:**
   - Single shared pure function `calculateStarPriceIDR(stars)` (`Math.ceil((stars * (10000 / 6)) / 100) * 100`) with unit verification for `6★ = 10000`, `10★ = 16700`, `12★ = 20000`, `18★ = 30000`, `30★ = 50000`.

## Dependency Graph
```text
Foundation (Vite + TS + Design Tokens + GSAP + Store + i18n)
    ├── Custom Assets (SVG Game Icons + Cafe Props + Web Audio SFX)
    │       ├── Core Hub UI (TopBar + Filter/Search + Coaster Grid + Onboarding/Guide)
    │       ├── Economy & Gacha (Top-Up Converter + QRIS Mock + 2 Gacha Machines)
    │       └── Pre-Game Lobby (LEVEL / MODE / SHOP + Skin Equip)
    └── 60fps Canvas Engine Core (Loop + DPR + ParticlePool)
            ├── Game 1: Stack & Serve (1P + 2P + Skins)
            ├── Game 2: Hexa Territory (1P vs AI + 2P + Skins)
            ├── Game 3: Bounce Pinball (Physics + Flippers + 3 Balls + Skins)
            └── Unlocked Preview Mini-Modes for 5 Gacha Games
```

## Directory Layout (Target)
```text
/mnt/dbc3da04-6d5b-4871-bf03-95ab72048fc3/Projects/game/
├── DESIGN.md
├── tasks/
│   ├── plan.md
│   └── todo.md
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── styles/tokens.css
    ├── i18n/translations.ts
    ├── data/
    │   ├── games.ts          # 8 games metadata (3 unlocked + 5 locked)
    │   ├── skins.ts          # Skins catalog (Common/Rare/Epic/Legendary, 2★–12★)
    │   └── pricing.ts        # Strict Top-Up formula + IDR formatter
    ├── store/AppStore.tsx    # State + localStorage persistence
    ├── audio/sfx.ts          # Web Audio API retro cafe SFX
    ├── assets/svg/
    │   ├── GameIcons.tsx     # 8 custom illustrated coaster SVGs
    │   └── CafeProps.tsx     # Tabletop props & QRIS SVG generator
    ├── engine/
    │   ├── gameLoop.ts       # Fixed-timestep rAF + DPR canvas helper
    │   └── particles.ts      # Pre-allocated GC-free particle & popup pool
    ├── components/
    │   ├── TopBar.tsx
    │   ├── OnboardingModal.tsx
    │   ├── GuideOverlay.tsx
    │   ├── TopUpModal.tsx
    │   ├── GachaView.tsx
    │   ├── HubView.tsx
    │   ├── GameCard.tsx
    │   └── GameLobby.tsx
    └── games/
        ├── stack-serve/      # StackServeEngine.ts + StackServeGame.tsx
        ├── hexa-territory/   # HexaEngine.ts + HexaGame.tsx
        ├── bounce-pinball/   # PinballEngine.ts + PinballGame.tsx
        └── preview-mini/     # Clean playable mini-version for 5 unlockable games
```

## Phased Delivery & Checkpoints

### Phase 1: Foundation, Tokens, Store & Assets
- **Task 1:** Scaffold Vite + React + TypeScript project, install `gsap`, `@gsap/react`, `lucide-react`, configure Google Fonts (`Fraunces`, `Outfit`, `JetBrains Mono`) and `DESIGN.md` Light/Dark CSS tokens.
- **Task 2:** Implement `pricing.ts`, `games.ts`, `skins.ts`, `translations.ts` (ID/EN), and `AppStore.tsx` with `localStorage` persistence.
- **Task 3:** Craft custom SVG assets (`GameIcons.tsx` for all 8 games, `CafeProps.tsx`) and `sfx.ts` (Web Audio synthesizer).
- **Checkpoint 1:** `npm run build` passes with zero TS errors; pricing formula verified.

### Phase 2: Hub UI, Onboarding, Top-Up & Gacha
- **Task 4:** Build `TopBar`, `HubView`, `GameCard` (coaster style + GSAP waterfall & hover), Mode Filter (`All/1P/2P`), Search bar, and `OnboardingModal` + 4-step `GuideOverlay`.
- **Task 5:** Build `TopUpModal` (strictly 1 fixed `6★ = Rp 10.000` pack + custom `>= 6★` live converter + simulated QRIS checkout + Top-Up History) and Star Odometer animation.
- **Task 6:** Build `GachaView` (5★ Game Gacha no-dup + 3★ Skin Gacha with 1★ dup refund + GSAP capsule dispenser timeline) and uniform `GameLobby` (`LEVEL` / `MODE` / `SHOP` tabs + skin buy/equip).
- **Checkpoint 2:** Full hub flow works end-to-end (onboarding → top-up → gacha unlock → lobby → buy/equip skin → persists across reload).

### Phase 3: 60FPS Canvas Engine & 3 Playable Mini-Games
- **Task 7:** Build shared 60fps Canvas engine utilities (`gameLoop.ts` with clamped fixed-timestep & capped 2x DPR, `particles.ts` object pool).
- **Task 8:** Implement **Stack & Serve** (1P high-score & 2P duel, swinging/moving tray timing physics, wobble/topple mechanics, equippable food/cup skins).
- **Task 9:** Implement **Hexa Territory** (hexagonal axial grid, tile placement & adjacent capture, 1P vs Smart AI with Easy/Medium/Hard depth, 2P pass-and-play, equippable board/tile skins).
- **Task 10:** Implement **Bounce Pinball** (sub-stepped ball physics, left/right flippers via keyboard & touch, plunger launch, bumpers, combo multiplier, 3 balls per round, equippable ball & table skins).
- **Task 11:** Implement clean playable mini-preview for the 5 Gacha-unlockable games (*Connect 4*, *Rhythm Barista*, *Drift Meja Mini*, *Laser Mirror*, *Memory Flip Duel*) so unlocking any game immediately rewards the player.
- **Checkpoint 3:** All 3 main games + 5 unlocked previews run at smooth 60fps with equipped skins visibly applied.

### Phase 4: Verification & Polish
- **Task 12:** Final TypeScript check, production build, browser verification (console error check, responsive mobile/desktop check, Light/Dark mode check, `localStorage` persistence check, FPS smoothness check).

## Risks & Mitigations
- **Pinball ball tunneling at high velocity:** Mitigated with 4x physics sub-stepping per fixed 60Hz tick and continuous circle-segment collision for flippers/walls.
- **GSAP memory leaks on view switch:** Mitigated by strictly using `useGSAP` with `scope` and `contextSafe` for all event callbacks.
- **Mobile touch lag on arcade controls:** Mitigated by `touch-action: none` and direct `onPointerDown`/`onPointerUp` bindings into the game engine refs.
