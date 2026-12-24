# Design System & Motion Spec: Kafe Arcade

> **Single Source of Truth** for visual design, custom assets, GSAP choreography, and 60fps browser game performance for **Kafe Arcade** (Web Mini-Game Hub — React + Vite + TypeScript).
> Inspired only by the hub/lobby/gacha progression flow of `gamenostalgia.id`; **100% original theme, visual language, assets, and mini-game catalog**.

---

## 1. Visual Theme & Atmosphere

- **Concept:** **"Cozy Retro Diner & Board Cafe"** — a warm, tactile tabletop arcade where every mini-game feels like a printed menu card or thick cardboard drink coaster resting on a sunlit cafe table.
- **Mood:** Inviting, crafted, crisp, and playfully retro without visual clutter. No school-notebook lines, no sterile SaaS gray, no neon cyber-slop.
- **Taste Calibration:**
  - **Density:** `5/10` (Balanced Daily App — generous breathing room around coasters, compact HUD inside games).
  - **Variance:** `6/10` (Asymmetric hero/Gacha banner paired with clean responsive coaster grid).
  - **Motion:** `7/10` (Tactile spring/back easing via GSAP for UI; deterministic 60fps Canvas 2D physics for gameplay).
- **Dual Theme Support:**
  - **Light Mode ("Morning Oat"):** Sunlit oat-cream cafe table with warm espresso ink and terracotta highlights.
  - **Dark Mode ("Midnight Espresso"):** Deep roasted-bean tabletop with warm oat typography and glowing brass/terracotta accents.

---

## 2. Color Palette & Semantic Tokens

All UI components consume CSS custom properties (`--bg-table`, `--surface-coaster`, etc.) — never raw hex values scattered in TSX. Contrast meets **WCAG 2.1 AA** (`>= 4.5:1` for body text, `>= 3:1` for large text and UI controls).

### Light Mode ("Morning Oat")
| Token | Name | Hex | Functional Role |
|---|---|---|---|
| `--bg-table` | Warm Oatmeal | `#F7F1E5` | Primary cafe table background |
| `--bg-table-grain` | Soft Parchment | `#EFE5D3` | Subtle wood/cardboard surface pattern |
| `--surface-coaster` | Coaster Cream | `#FFFBF2` | Game cards, modals, lobby panels |
| `--surface-elevated` | Fresh Milk | `#FFFFFF` | Active inputs, top-layer popovers |
| `--bar-roast` | Dark Roast Coffee | `#2C1E18` | Top navigation bar & footer strip |
| `--ink-primary` | Espresso Ink | `#2A1F1A` | Primary headings & body text |
| `--ink-secondary` | Roasted Muted | `#6B5B53` | Subtitles, metadata, helper copy |
| `--ink-on-dark` | Oat Foam | `#F7F1E5` | Text on Dark Roast bar / primary buttons |
| `--border-coaster` | Caramel Stitch | `#DFD3C0` | Coaster borders, 1px structural dividers |
| `--accent-primary` | Terracotta Diner | `#C85A32` | Primary CTAs, PLAY buttons, active states |
| `--accent-primary-hover` | Burnt Terracotta | `#B04A26` | Hover state for primary CTAs |
| `--accent-secondary` | Matcha Leaf | `#5A7D5B` | Success states, 2P badges, unlocked indicators |
| `--accent-star` | Brass Star Gold | `#D99B26` | Star currency (`★`), high-score crowns, Legendary rarity |
| `--danger` | Cherry Syrup | `#C23B3B` | Validation errors, destructive actions |

### Dark Mode ("Midnight Espresso")
| Token | Name | Hex | Functional Role |
|---|---|---|---|
| `--bg-table` | Midnight Espresso | `#18120F` | Primary dark cafe table (never pure `#000000`) |
| `--bg-table-grain` | Dark Walnut | `#201814` | Subtle tabletop pattern |
| `--surface-coaster` | Dark Coaster | `#261D18` | Game cards, modals, lobby panels |
| `--surface-elevated` | Mocha Card | `#31251F` | Inputs, elevated panels |
| `--bar-roast` | Deep Roast | `#120D0B` | Top navigation bar |
| `--ink-primary` | Warm Oat | `#F5EAD8` | Primary text |
| `--ink-secondary` | Muted Latte | `#B5A599` | Secondary copy & labels |
| `--border-coaster` | Cocoa Stitch | `#3D2F27` | Card borders & dividers |
| `--accent-primary` | Warm Terracotta | `#DF6F46` | Primary CTAs (higher luminance for AA contrast) |
| `--accent-secondary` | Soft Matcha | `#739E74` | Secondary highlights & badges |
| `--accent-star` | Warm Gold | `#EAB344` | Star currency (`★`) & highlights |

### Rarity Palette (Gacha & Skin Shop)
- **Common:** Latte Stone (`#8C7B70`)
- **Rare:** Matcha Leaf (`#5A7D5B`)
- **Epic:** Terracotta Diner (`#C85A32`)
- **Legendary:** Brass Star Gold (`#D99B26`) with subtle sheen sweep (no neon outer glow)

---

## 3. Typography Architecture

Loaded cleanly via Google Fonts with `font-display: swap` and system fallbacks.

- **Display / Menu Headings:** `Fraunces` (Variable optical serif, soft vintage diner character).
  - Track-tight (`-0.02em`), weight `700–800`.
  - Responsive scaling via `clamp(1.5rem, 3vw, 2.5rem)`.
- **UI & Body:** `Outfit` (Warm geometric sans-serif).
  - Body size minimum `1rem` (`16px`), relaxed line-height `1.5`, max-width `65ch` for readable descriptions.
- **Numbers, Scores, Currency (`Rp`), Timers:** `JetBrains Mono` with `font-variant-numeric: tabular-nums`.
  - Prevents horizontal jitter during live score ticks, countdowns, and Star odometer animations.
- **Banned Fonts:** `Inter`, `Times New Roman`, `Georgia`, `Garamond`, `Arial`.

---

## 4. Layout & Component Stylings

### Global Layout Rules
- Max-width container `1280px` centered with `clamp(1rem, 3vw, 2rem)` horizontal padding.
- Full-height views use `min-h-[100dvh]` (never `h-screen` to prevent mobile Safari jump).
- Zero horizontal scroll on mobile (`< 768px`). All interactive tap targets minimum `44px × 44px`.
- Clean spatial separation: text never overlaps illustrations.

### Key Components
1. **Top Navigation Bar (`Dark Roast #2C1E18`):**
   - Left: Custom SVG **Kafe Arcade** coaster emblem + player nickname pill.
   - Right: Clickable **Star Balance Pill (`★ 0` + `+ Top Up`)**, Language toggle (`ID / EN`), Sound toggle (`SFX On/Off`), Light/Dark theme toggle, Guide (`?`) button.
2. **Hub Toolbar & Gacha Banner:**
   - Asymmetric 2-part header: Left side has Mode Filter segmented pills (`All` / `1P` / `2P`) + Search input (`min-height: 44px`); Right side features the tactile **Mesin Gacha ("Capsule Spinner")** banner card with animated crank icon and quick CTA.
3. **Cafe Coaster / Menu-Card Game Cards:**
   - Thick cardboard coaster aesthetic: `16px` outer radius, inner dashed/stitched coaster ring (`1px dashed var(--border-coaster)`), subtle warm-tinted drop shadow (`0 4px 12px rgba(44, 30, 24, 0.08)`).
   - Displays: Custom illustrated SVG icon, game title (`Fraunces`), concise 1-line tagline, player badge (`1P` / `1P & 2P`), high score or level badge.
   - **Locked Cards:** Muted parchment tint, subtle diagonal menu-stamp, brass padlock SVG badge, and `"Unlock via Gacha (5★)"` hint.
4. **Top-Up Modal (Strict Pricing Contract):**
   - **Section A — Single Fixed Starter Pack:** ONLY ONE preset card: **`Paket Hemat: 6★ = Rp 10.000`** (`~Rp 1.667 / ★`). No 20k/50k/100k preset buttons.
   - **Section B — Custom Star Top-Up:** Numeric input (`min=6`, steppers `-1` / `+1`) with real-time price calculation:
     ```ts
     export function calculateStarPriceIDR(stars: number): number {
       return Math.ceil((stars * (10000 / 6)) / 100) * 100;
     }
     ```
   - **Section C — Simulated QRIS / E-Wallet Checkout:** Clean modal step showing generated SVG QRIS-style matrix, order summary (`X ★` → `Rp Y`), payment method selector (`QRIS / GoPay / OVO / DANA` mock), and `"Bayar Sekarang"` confirmation that credits Stars, logs to Top-Up History, and triggers the Star Odometer celebration.
5. **Pre-Game Lobby (Uniform per Game):**
   - Header with game coaster artwork, High Score & Level progress bar.
   - Primary actions: **`MAIN (1P vs AI)`** (Terracotta), **`Main Bareng (2P Lokal)`** (Matcha, for 2P-capable games), and **Difficulty Selector (`Easy / Medium / Hard`)**.
   - Three tabs with animated sliding underline: **`LEVEL`** (milestones & stats), **`MODE`** (rules, controls, 1P/2P info), **`TOKO (SHOP)`** (buy skins directly for `2★–12★` and equip immediately).
6. **Onboarding & 4-Step Dismissible Guide:**
   - First visit opens welcome modal: Player Nickname input + Language (`ID` / `EN`) selector.
   - Followed by a clean 4-step dismissible interactive guide: (1) Coaster Game Grid & Filters, (2) Top-Up Bintang Converter, (3) Mesin Gacha, (4) Lobby & Toko Skin.

---

## 5. Custom Asset Production Plan (Zero Broken External Links)

All visual & audio assets are authored locally in the project so the app loads instantaneously offline/online and looks cohesive across Light and Dark modes:

1. **Custom Illustrated SVG Coaster Icons (`src/assets/svg/GameIcons.tsx`):**
   - Hand-crafted multi-layer vector illustrations (viewBox `0 0 120 120`) for all 8 games:
     1. *Stack & Serve* — Layered diner burger & espresso cup balanced on a serving tray.
     2. *Hexa Territory* — Interlocking terracotta & matcha hexagonal tiles with crown crest.
     3. *Bounce Pinball* — Tabletop pinball bumpers, flippers, and chrome steel ball.
     4. *Connect 4* — Wooden cafe grid with terracotta & cream coins.
     5. *Rhythm Barista* — Vinyl coffee cup with musical beat arcs & steam notes.
     6. *Drift Meja Mini* — Top-down retro RC racer curving around a coffee mug.
     7. *Laser Mirror* — Brass prism mirror reflecting a warm amber beam.
     8. *Memory Flip Duel* — Two cafe coasters flipping to reveal matching pastry emblems.
2. **Ambient Cafe Tabletop Props (`src/assets/svg/CafeProps.tsx`):**
   - Subtle watermark-opacity corner props: coffee mug ring stain, wooden die, arcade brass token, croissant silhouette, capsule dome.
3. **In-Game Canvas 2D Procedural Sprites & Skin Palettes (`src/games/*/skins.ts`):**
   - Every skin in the Shop/Gacha visually transforms the Canvas 2D renderer (colors, patterns, highlights, particle shapes):
     - **Stack & Serve Skins:** *Classic Diner Burger* (default), *Matcha Parfait* (Rare), *Espresso Ceramic Tower* (Epic), *Golden Croissant Deluxe* (Legendary).
     - **Hexa Territory Skins:** *Terracotta & Matcha* (default), *Espresso & Oat* (Rare), *Vintage Checker Diner* (Epic), *Royal Brass & Velvet* (Legendary).
     - **Bounce Pinball Skins:** *Classic Chrome & Oak* (default), *Matcha Mint Cabinet* (Rare), *Ruby Jukebox* (Epic), *Golden Roast Master* (Legendary).
4. **Web Audio API Procedural SFX Engine (`src/audio/sfx.ts`):**
   - Zero audio file bloat, instant playback, respects mute toggle & browser autoplay policy:
     - UI: `playTap()`, `playTabSwitch()`, `playCoinTopUp()`, `playError()`.
     - Gacha: `playGachaCrank()`, `playCapsuleDrop()`, `playCapsuleReveal(rarity)`.
     - Games: `playStackDrop(combo)`, `playStackTopple()`, `playHexPlace()`, `playHexCapture(count)`, `playFlipper()`, `playBumper(combo)`, `playGameOver()`, `playVictory()`.

---

## 6. Animation & GSAP Choreography Spec

All DOM/UI animations use **GSAP (`gsap` + `@gsap/react`)** following strict performance & React lifecycle rules:

### Engineering Rules (GSAP + React)
- Always use **`useGSAP()`** with `{ scope: containerRef }` — never raw unscoped selectors.
- Wrap event-triggered animations (hover, click, gacha spin) with **`contextSafe()`** so unmounted components never leak tweens.
- **Compositor-Only Properties:** Animate ONLY `x`, `y`, `scale`, `scaleX`, `scaleY`, `rotation`, `opacity`. **NEVER** animate `width`, `height`, `top`, `left`, `margin`, or `padding`.
- Apply `will-change: transform` only to actively animating elements (coaster hover cards, gacha capsule, modal sheet).
- Respect `window.matchMedia('(prefers-reduced-motion: reduce)')` — collapse durations to `0.01s` and disable ambient loops when enabled.

### Named Animation Timelines
1. **Hub Coaster Waterfall (`HubPage`):**
   - `gsap.from('.coaster-card', { y: 20, opacity: 0, scale: 0.96, duration: 0.42, stagger: 0.045, ease: 'back.out(1.3)', clearProps: 'transform' })`.
2. **Tactile Coaster Interaction (`GameCard`):**
   - Hover lift via `gsap.to(card, { y: -4, scale: 1.015, duration: 0.2, ease: 'power2.out' })`; press feedback `scale: 0.975, duration: 0.08`.
3. **Star Odometer & Top-Up Celebration (`TopBar`):**
   - When `stars` increases, tween a numeric proxy with `snap: { value: 1 }`, pulse the star badge (`scale: 1.12 -> 1`, `back.out(2)`), and burst 6–8 lightweight SVG star sparks via `gsap.to` transform/opacity.
4. **Gacha Capsule Machine (`GachaPage` — `gsap.timeline` with labels):**
   - `defaults: { ease: 'power2.out' }`
   - `"crank"` (`0s`): Knob rotates `360deg`, machine body shakes (`x: [-3, 3, -2, 2, 0]`, `0.45s`).
   - `"drop"` (`+=0.05`): Capsule spawns from chute and bounces into tray (`y: -90 -> 0`, `ease: 'bounce.out'`, `0.55s`).
   - `"crack"` (`+=0.15`): Capsule scales up (`1.15`), top & bottom shells split apart (`y: -48, rotation: -18` / `y: 48, rotation: 14`, `opacity: 0`), rarity starburst scales `0.2 -> 1.4` and fades.
   - `"reveal"` (`<0.1`): Unlocked Game or Skin card pops in (`scale: 0.6 -> 1, opacity: 0 -> 1`, `ease: 'back.out(1.7)'`).
5. **Modal Sheet & Coach Marks (`Modal` / `GuideOverlay`):**
   - Backdrop fades `opacity: 0 -> 1` (`0.2s`), sheet enters `y: 16, scale: 0.96, opacity: 0 -> y: 0, scale: 1, opacity: 1` (`0.28s`, `power3.out`).
6. **Lobby Tab Indicator:**
   - Single indicator bar slides horizontally via `x` transform (calculated once on tab change, never animating `left`).

---

## 7. 60FPS Smooth Browser Gameplay Architecture (Anti-Lag Guarantee)

To guarantee zero stuttering or frame drops across desktop and mobile browsers:

1. **Decoupled Simulation Engine (Zero React Re-renders Per Frame):**
   - Each mini-game (`Stack & Serve`, `Hexa Territory`, `Bounce Pinball`) isolates its physics/AI/rendering in a pure TypeScript class (`*Engine.ts`) mounted on a `<canvas ref={canvasRef} />`.
   - React renders only the static shell and discrete HUD (`score`, `combo`, `ballsLeft`, `turn`, `status`). The engine pushes HUD updates via a callback **only when a value actually changes** (never 60 times/sec).
2. **Fixed-Timestep Physics with Clamped Delta:**
   - `requestAnimationFrame` loop clamps `dt = Math.min((now - lastTime) / 1000, 0.05)` and steps physics at fixed `1 / 60` increments (with sub-stepping in Bounce Pinball for fast ball collisions so the ball never tunnels through flippers or walls).
3. **HiDPI Canvas Scaling (Capped at 2x):**
   - `const dpr = Math.min(window.devicePixelRatio || 1, 2);` — razor sharp on Retina/mobile without blowing GPU fill-rate on 3x/4x screens.
4. **Pre-Allocated Particle & Text Pools:**
   - A shared `ParticlePool` (`max 96 particles`, `max 16 floating score popups`) recycles objects in-place so zero garbage collection pauses occur mid-game.
5. **Offscreen Static Layer Caching:**
   - Static table woodgrain, hex grid outlines, and pinball playfield artwork are drawn once onto an offscreen canvas (regenerated only on resize or skin change) and blitted with a single `ctx.drawImage()` call per frame.
6. **Input Responsiveness:**
   - Keyboard (`Space`, `ArrowLeft/Right`, `A/D`, `Enter`) and pointer/touch (`pointerdown` / `pointerup` with `touch-action: none` on canvas & game buttons) read directly by the engine with zero React event lag.
7. **Lifecycle & Tab Visibility Safety:**
   - `document.visibilitychange` auto-pauses active gameplay and ambient GSAP timelines; `cancelAnimationFrame` runs strictly on unmount.

---

## 8. Anti-Patterns (Strictly Banned)

- No emojis as UI icons (use custom SVGs or `lucide-react` icons exclusively).
- No `Inter` font, no generic serif fonts, no pure `#000000` black.
- No purple/blue AI neon glows, no excessive rainbow gradients.
- No school-notebook aesthetics or any of the 24 games from `gamenostalgia.id`.
- No extra fixed Top-Up price tiers (`20k`, `50k`, `100k` buttons are strictly forbidden — only `6★ = Rp 10.000` + custom input `>= 6★`).
- No `setState` inside `requestAnimationFrame`.
- No animating layout properties (`top`, `left`, `width`, `height`) with GSAP.
- No broken external image URLs (`unsplash`, etc.) — 100% self-contained SVG & Canvas assets.
