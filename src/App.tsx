import { useEffect, useState } from 'react';
import type { Difficulty, GameId } from './data/games';
import { TopBar } from './components/TopBar';
import { HubView } from './components/HubView';
import { GachaView } from './components/GachaView';
import { GameLobby } from './components/GameLobby';
import { TopUpModal } from './components/TopUpModal';
import { OnboardingModal } from './components/OnboardingModal';
import { GuideOverlay } from './components/GuideOverlay';
import { WildWestLoader } from './components/WildWestLoader';
import { WildWestFxCanvas } from './fx/WildWestFxCanvas';
import { WildWestDecor } from './assets/svg/WildWestDecor';
import { FrontierBackdrop } from './assets/svg/FrontierBackdrop';
import { BilliardGame } from './games/cafe-billiard/BilliardGame';
import { HexaGame } from './games/hexa-territory/HexaGame';
import { PinballGame } from './games/bounce-pinball/PinballGame';
import { QuickDrawGame } from './games/saloon-quick-draw/QuickDrawGame';
import { DartGame } from './games/saloon-dart-throw/DartGame';
import { ArcheryGame } from './games/prairie-archery/ArcheryGame';
import { PreviewMiniGame } from './games/preview-mini/PreviewMiniGame';

type Screen =
  | { view: 'hub' }
  | { view: 'gacha' }
  | { view: 'lobby'; gameId: GameId }
  | { view: 'play'; gameId: GameId; mode: '1P' | '2P'; difficulty: Difficulty };

export function App() {
  const [screen, setScreen] = useState<Screen>({ view: 'hub' });
  const [topUpOpen, setTopUpOpen] = useState(false);

  // Pause ambient CSS/SVG animations while an active Canvas game is running
  useEffect(() => {
    document.body.setAttribute('data-game-active', screen.view === 'play' ? 'true' : 'false');
    return () => document.body.setAttribute('data-game-active', 'false');
  }, [screen.view]);

  return (
    <div className="app-shell">
      <FrontierBackdrop />
      <WildWestDecor />
      <TopBar
        onGoHome={() => setScreen({ view: 'hub' })}
        onOpenTopUp={() => setTopUpOpen(true)}
      />

      {screen.view === 'hub' && (
        <HubView
          onSelectGame={(gameId) => setScreen({ view: 'lobby', gameId })}
          onOpenGacha={() => setScreen({ view: 'gacha' })}
        />
      )}

      {screen.view === 'gacha' && (
        <GachaView
          onBack={() => setScreen({ view: 'hub' })}
          onOpenTopUp={() => setTopUpOpen(true)}
          onOpenGameLobby={(gameId) => setScreen({ view: 'lobby', gameId })}
        />
      )}

      {screen.view === 'lobby' && (
        <GameLobby
          gameId={screen.gameId}
          onBack={() => setScreen({ view: 'hub' })}
          onOpenTopUp={() => setTopUpOpen(true)}
          onStartGame={(mode, difficulty) =>
            setScreen({ view: 'play', gameId: screen.gameId, mode, difficulty })
          }
        />
      )}

      {screen.view === 'play' && screen.gameId === 'cafe-billiard' && (
        <BilliardGame
          mode={screen.mode}
          difficulty={screen.difficulty}
          onExit={() => setScreen({ view: 'lobby', gameId: 'cafe-billiard' })}
        />
      )}

      {screen.view === 'play' && screen.gameId === 'hexa-territory' && (
        <HexaGame
          mode={screen.mode}
          difficulty={screen.difficulty}
          onExit={() => setScreen({ view: 'lobby', gameId: 'hexa-territory' })}
        />
      )}

      {screen.view === 'play' && screen.gameId === 'bounce-pinball' && (
        <PinballGame
          difficulty={screen.difficulty}
          onExit={() => setScreen({ view: 'lobby', gameId: 'bounce-pinball' })}
        />
      )}

      {screen.view === 'play' && screen.gameId === 'saloon-quick-draw' && (
        <QuickDrawGame
          difficulty={screen.difficulty}
          onExit={() => setScreen({ view: 'lobby', gameId: 'saloon-quick-draw' })}
        />
      )}

      {screen.view === 'play' && screen.gameId === 'saloon-dart-throw' && (
        <DartGame
          mode={screen.mode}
          difficulty={screen.difficulty}
          onExit={() => setScreen({ view: 'lobby', gameId: 'saloon-dart-throw' })}
        />
      )}

      {screen.view === 'play' && screen.gameId === 'prairie-archery' && (
        <ArcheryGame
          difficulty={screen.difficulty}
          onExit={() => setScreen({ view: 'lobby', gameId: 'prairie-archery' })}
        />
      )}

      {screen.view === 'play' &&
        screen.gameId !== 'cafe-billiard' &&
        screen.gameId !== 'hexa-territory' &&
        screen.gameId !== 'bounce-pinball' &&
        screen.gameId !== 'saloon-quick-draw' &&
        screen.gameId !== 'saloon-dart-throw' &&
        screen.gameId !== 'prairie-archery' && (
          <PreviewMiniGame
            gameId={screen.gameId}
            mode={screen.mode}
            difficulty={screen.difficulty}
            onExit={() => setScreen({ view: 'lobby', gameId: screen.gameId })}
          />
        )}

      <TopUpModal open={topUpOpen} onClose={() => setTopUpOpen(false)} />
      <OnboardingModal />
      <GuideOverlay />
      <WildWestFxCanvas />
      <WildWestLoader />
    </div>
  );
}
