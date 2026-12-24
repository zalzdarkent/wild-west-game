import { useAppStore } from '../store/AppStore';
import { SpotlightTour, type TourStep } from './SpotlightTour';

export function GuideOverlay() {
  const { state, completeGuide } = useAppStore();

  const steps: TourStep[] =
    state.lang === 'id'
      ? [
          {
            selector: '[data-tour="first-game-card"]',
            section: 'Menu Utama',
            title: '1. Cara Buka & Mainkan Game',
            desc: 'Ketuk kartu coaster game mana saja untuk masuk ke lobinya. Di sana kamu bisa pilih 1P vs AI, 2P Lokal, atau ganti skin!',
            gesture: 'tap',
          },
          {
            selector: '[data-tour="hub-toolbar"]',
            section: 'Menu Utama',
            title: '2. Filter 1P/2P & Pencarian',
            desc: 'Gunakan filter Semua / 1P / 2P atau kotak pencarian untuk langsung menemukan mini-game favoritmu.',
            gesture: 'tap',
          },
          {
            selector: '[data-tour="gacha-banner"]',
            section: 'Menu Utama',
            title: '3. Mesin Kapsul Gacha',
            desc: 'Putar Gacha Game (5★) untuk membuka 5 game terkunci tanpa duplikat, atau Gacha Skin (3★) untuk koleksi eksklusif!',
            gesture: 'tap',
          },
          {
            selector: '[data-tour="star-pill"]',
            section: 'Menu Utama',
            title: '4. Dompet Bintang ★ & Top-Up',
            desc: 'Ketuk saldo Bintang di pojok kanan atas untuk Paket Hemat (6★ = Rp 10.000) atau input jumlah bintang bebas (min 6★).',
            gesture: 'tap',
          },
        ]
      : [
          {
            selector: '[data-tour="first-game-card"]',
            section: 'Main Menu',
            title: '1. Open & Play Any Game',
            desc: 'Tap any game coaster card to enter its lobby. Pick 1P vs AI, 2P Local, difficulty, or swap skins!',
            gesture: 'tap',
          },
          {
            selector: '[data-tour="hub-toolbar"]',
            section: 'Main Menu',
            title: '2. Mode Filter & Search',
            desc: 'Filter by All / 1P / 2P or search by title to jump straight into your favorite mini-game.',
            gesture: 'tap',
          },
          {
            selector: '[data-tour="gacha-banner"]',
            section: 'Main Menu',
            title: '3. Capsule Gacha Machine',
            desc: 'Spin Game Gacha (5★) to unlock 5 hidden games with no duplicates, or Skin Gacha (3★) for rare styles!',
            gesture: 'tap',
          },
          {
            selector: '[data-tour="star-pill"]',
            section: 'Main Menu',
            title: '4. Star Wallet ★ & Top-Up',
            desc: 'Tap your Star balance anytime for the 6★ = Rp 10.000 Starter Pack or custom Star amount (min 6★).',
            gesture: 'tap',
          },
        ];

  return (
    <SpotlightTour
      active={state.onboardingDone && !state.guideDone}
      steps={steps}
      lang={state.lang}
      onFinish={completeGuide}
    />
  );
}
