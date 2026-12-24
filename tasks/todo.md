# Task Checklist: Kafe Arcade (Prompt Tahap 1)

## Phase 1: Foundation, Tokens, Store & Assets

- [x] **Task 1: Project Scaffold & Design Tokens** (`S`)
  - **Description:** Initialize Vite + React + TypeScript in the workspace, install `gsap`, `@gsap/react`, `lucide-react`, load `Fraunces` / `Outfit` / `JetBrains Mono` in `index.html`, and implement Light/Dark CSS custom properties from `DESIGN.md`.
  - **Acceptance Criteria:**
    - [x] `npm run build` succeeds cleanly.
    - [x] Light ("Morning Oat" `#F7F1E5`) and Dark ("Midnight Espresso" `#18120F`) tokens defined in `src/styles/tokens.css`.
  - **Dependencies:** None
  - **Files:** `package.json`, `index.html`, `src/styles/tokens.css`, `src/main.tsx`

- [x] **Task 2: Data Catalog, Strict Pricing Formula, i18n & Store** (`M`)
  - **Description:** Create the 8-game catalog (3 unlocked + 5 locked), skin catalog (Common/Rare/Epic/Legendary, `2★–12★`), strict `calculateStarPriceIDR` converter, bilingual ID/EN dictionary, and `AppStore` with `localStorage` persistence.
  - **Acceptance Criteria:**
    - [x] `calculateStarPriceIDR(6) === 10000`, `(10) === 16700`, `(12) === 20000`, `(18) === 30000`, `(30) === 50000`.
    - [x] All state (stars, top-up history, unlocked games, skins, scores, theme, lang, nickname) persists in `localStorage`.
  - **Dependencies:** Task 1
  - **Files:** `src/data/pricing.ts`, `src/data/games.ts`, `src/data/skins.ts`, `src/i18n/translations.ts`, `src/store/AppStore.tsx`

- [x] **Task 3: Custom SVG Assets & Web Audio SFX Engine** (`M`)
  - **Description:** Author custom vector coaster illustrations for all 8 games, ambient cafe tabletop props, QRIS SVG mock generator, and a zero-dependency Web Audio API SFX engine.
  - **Acceptance Criteria:**
    - [x] All 8 games have distinct, crisp custom SVG illustrations (`viewBox="0 0 120 120"`).
    - [x] Web Audio SFX plays on UI/Gacha/Game events and respects mute toggle without throwing before user gesture.
  - **Dependencies:** Task 1
  - **Files:** `src/assets/svg/GameIcons.tsx`, `src/assets/svg/CafeProps.tsx`, `src/audio/sfx.ts`

### Checkpoint 1: Foundation
- [x] `npx tsc --noEmit` passes
- [x] `npm run build` succeeds

---

## Phase 2: Hub UI, Onboarding, Top-Up & Gacha

- [x] **Task 4: TopBar, Hub Grid, Coaster Cards & Onboarding/Guide** (`M`)
  - **Description:** Build Dark Roast `TopBar` (Star balance pill, ID/EN toggle, Light/Dark toggle, SFX toggle), Hub toolbar (All/1P/2P filter, Search, Gacha banner), GSAP-animated coaster `GameCard` grid, first-visit `OnboardingModal`, and 4-step dismissible `GuideOverlay`.
  - **Acceptance Criteria:**
    - [x] First visit shows Nickname + ID/EN modal, then 4-step dismissible guide.
    - [x] Filters (`All/1P/2P`) and Search dynamically filter the 8 game cards; GSAP animations use `useGSAP` + compositor-only properties.
  - **Dependencies:** Task 2, Task 3
  - **Files:** `src/components/TopBar.tsx`, `src/components/HubView.tsx`, `src/components/GameCard.tsx`, `src/components/OnboardingModal.tsx`, `src/components/GuideOverlay.tsx`

- [x] **Task 5: Strict Top-Up Converter Modal & QRIS Mock Checkout** (`M`)
  - **Description:** Implement `TopUpModal` with ONLY 1 fixed starter pack (`Paket Hemat: 6★ = Rp 10.000`), Custom Star input (`min 6`), real-time IDR calculation, simulated QRIS/E-Wallet checkout confirmation, Top-Up History tab, and Star odometer animation.
  - **Acceptance Criteria:**
    - [x] No extra fixed tier cards (no 20k/50k/100k preset buttons).
    - [x] Confirming mock QRIS payment immediately credits Stars, appends to history, and persists across reload.
  - **Dependencies:** Task 2, Task 4
  - **Files:** `src/components/TopUpModal.tsx`

- [x] **Task 6: Gacha Machine (GSAP Timeline) & Uniform Pre-Game Lobby** (`M`)
  - **Description:** Build `GachaView` with 2 machines (`Gacha Game Baru 5★` no-dup & `Gacha Skin 3★` with `1★` dup refund) featuring a labeled GSAP capsule reveal timeline, plus `GameLobby` (`1P vs AI`, `2P Local`, `Easy/Medium/Hard`, `LEVEL / MODE / SHOP` tabs).
  - **Acceptance Criteria:**
    - [x] Game Gacha unlocks a locked game without duplicates and disables gracefully when all 8 games are unlocked.
    - [x] Skin Gacha drops skins by rarity and refunds `1★` on duplicates.
    - [x] Lobby `SHOP` tab allows direct skin purchase (`2★–12★`) and instant equip.
  - **Dependencies:** Task 3, Task 4, Task 5
  - **Files:** `src/components/GachaView.tsx`, `src/components/GameLobby.tsx`

### Checkpoint 2: Hub & Economy
- [x] `npx tsc --noEmit` & `npm run build` succeed
- [x] Onboarding → Top-Up → Gacha → Lobby → Shop flow verified end-to-end

---

## Phase 3: 60FPS Canvas Engine & Mini-Games

- [x] **Task 7: Shared 60FPS Canvas Engine & Object Pool** (`S`)
  - **Description:** Create fixed-timestep `requestAnimationFrame` runner with clamped delta (`<= 50ms`), capped `2x` DPR canvas scaling helper, and GC-free `ParticlePool`.
  - **Acceptance Criteria:**
    - [x] Loop pauses cleanly on `document.hidden` and cleans up on unmount.
    - [x] Particle pool allocates fixed array once with zero per-frame object allocations.
  - **Dependencies:** Task 1
  - **Files:** `src/engine/gameLoop.ts`, `src/engine/particles.ts`

- [x] **Task 8: Mini-Game 1 — Stack & Serve (1P & 2P + Skins)** (`M`)
  - **Description:** Build Canvas 2D timing & physics stacking game: moving cafe tray, swaying drop arm, overlap trimming/balance wobble physics, perfect-drop combo streaks, 1P high-score and 2P alternating duel, plus equippable food/cup skins.
  - **Acceptance Criteria:**
    - [x] Smooth 60fps gameplay with zero React per-frame re-renders.
    - [x] Equipped skin visibly changes stacked items (Burger, Matcha Parfait, Espresso Tower, Golden Croissant).
  - **Dependencies:** Task 3, Task 6, Task 7
  - **Files:** `src/games/stack-serve/StackServeEngine.ts`, `src/games/stack-serve/StackServeGame.tsx`

- [x] **Task 9: Mini-Game 2 — Hexa Territory (1P vs AI & 2P + Skins)** (`M`)
  - **Description:** Build Canvas 2D hexagonal strategy game: axial hex grid, place/jump tile moves that capture adjacent opponent tiles, Easy/Medium/Hard AI opponent, 2P pass-and-play, smooth flip/capture animations, and equippable board/tile skins.
  - **Acceptance Criteria:**
    - [x] 1P vs AI adapts strength by difficulty; 2P pass-and-play alternates cleanly until board full or no moves.
    - [x] Equipped skin visibly changes hex board and tile appearance.
  - **Dependencies:** Task 3, Task 6, Task 7
  - **Files:** `src/games/hexa-territory/HexaEngine.ts`, `src/games/hexa-territory/HexaGame.tsx`

- [x] **Task 10: Mini-Game 3 — Bounce Pinball (1P + Skins)** (`M`)
  - **Description:** Build Canvas 2D retro tabletop pinball with 4x sub-stepped physics, plunger charge/launch, responsive Left/Right flippers (keyboard + touch buttons), bumpers, drop targets, combo multipliers, 3 balls per round, and equippable ball & table skins.
  - **Acceptance Criteria:**
    - [x] No ball tunneling through walls or flippers; responsive keyboard (`A/D`, `Left/Right`, `Space`) & touch controls.
    - [x] Equipped skin visibly changes table surface, bumpers, and steel ball.
  - **Dependencies:** Task 3, Task 6, Task 7
  - **Files:** `src/games/bounce-pinball/PinballEngine.ts`, `src/games/bounce-pinball/PinballGame.tsx`

- [x] **Task 11: Playable Mini-Preview for 5 Gacha-Unlockable Games** (`S`)
  - **Description:** Build a clean, interactive mini-preview mode for *Connect 4*, *Rhythm Barista*, *Drift Meja Mini*, *Laser Mirror*, and *Memory Flip Duel* when unlocked via Gacha (ready to be expanded in Tahap 2).
  - **Acceptance Criteria:**
    - [x] Unlocking any of the 5 games via Gacha opens its Lobby and launches a clean interactive preview without dead ends.
  - **Dependencies:** Task 6, Task 7
  - **Files:** `src/games/preview-mini/PreviewMiniGame.tsx`

### Checkpoint 3: Gameplay Complete
- [x] All 3 core games + 5 unlocked previews playable, responsive, and saving high scores

---

## Phase 4: Verification & Polish

- [x] **Task 12: End-to-End Verification & Performance Audit** (`S`)
  - **Description:** Run `npx tsc --noEmit`, `npm run build`, start Vite preview/dev server, verify zero console errors, responsive desktop/mobile layout, Light/Dark mode, strict Top-Up pricing, Gacha, and smooth 60fps gameplay.
  - **Acceptance Criteria:**
    - [x] Zero TypeScript or build errors.
    - [x] All 8 bespoke gouache-and-ink game cover artworks installed in `public/assets/games/`.
    - [x] Confirmed smooth 60fps Canvas loop architecture and `localStorage` persistence.
  - **Dependencies:** Task 8, Task 9, Task 10, Task 11
  - **Files:** Verification only
