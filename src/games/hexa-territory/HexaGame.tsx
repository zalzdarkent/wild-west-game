import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import type { Difficulty } from '../../data/games';
import { useAppStore } from '../../store/AppStore';
import { sfx } from '../../audio/sfx';
import { SpotlightTour, type TourStep } from '../../components/SpotlightTour';
import {
  HEXA_HEIGHT,
  HEXA_WIDTH,
  HexaEngine,
  type HexaHudState,
} from './HexaEngine';

interface HexaGameProps {
  mode: '1P' | '2P';
  difficulty: Difficulty;
  onExit: () => void;
}

export function HexaGame({ mode, difficulty, onExit }: HexaGameProps) {
  const { state, getEquippedSkin, recordGameResult, completeGameTour } = useAppStore();
  const skin = getEquippedSkin('hexa-territory');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<HexaEngine | null>(null);
  const recordedRef = useRef(false);

  const [hud, setHud] = useState<HexaHudState>({
    p1Count: 3,
    p2Count: 3,
    turn: 1,
    status: 'playing',
    winner: 0,
    aiThinking: false,
  });

  useEffect(() => {
    if (!canvasRef.current) return;
    recordedRef.current = false;

    const engine = new HexaEngine(canvasRef.current, mode, difficulty, skin, (nextHud) => {
      setHud(nextHud);
      if (nextHud.status === 'gameover' && !recordedRef.current) {
        recordedRef.current = true;
        const pts = nextHud.p1Count * 25 + (nextHud.winner === 1 ? 200 : 0);
        recordGameResult('hexa-territory', pts);
      }
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.stop();
      engineRef.current = null;
    };
  }, [mode, difficulty, skin, recordGameResult]);

  const handleRestart = () => {
    sfx.tap();
    recordedRef.current = false;
    engineRef.current?.reset();
  };

  return (
    <div className="container main-content" style={{ maxWidth: 640 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', gap: '0.5rem' }}>
        <button type="button" className="btn btn-outline" onClick={onExit}>
          <ArrowLeft size={18} />
          {state.lang === 'id' ? 'Lobi' : 'Lobby'}
        </button>

        <div data-tour="hexa-hud" className="font-mono-num" style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', fontWeight: 700 }}>
          <span
            className="badge"
            style={{
              background: hud.turn === 1 ? skin.palette.primary : 'var(--surface-muted)',
              color: hud.turn === 1 ? '#FFFBF2' : 'var(--ink-secondary)',
            }}
          >
            P1: {hud.p1Count}
          </span>
          <span
            className="badge"
            style={{
              background: hud.turn === 2 ? skin.palette.secondary : 'var(--surface-muted)',
              color: hud.turn === 2 ? '#FFFBF2' : 'var(--ink-secondary)',
            }}
          >
            {mode === '1P' ? 'AI' : 'P2'}: {hud.p2Count}
          </span>
        </div>

        <button type="button" className="btn btn-outline" onClick={handleRestart} aria-label="Restart">
          <RotateCcw size={17} />
        </button>
      </div>

      <div className="coaster-surface" data-tour="hexa-canvas" style={{ padding: '0.75rem', position: 'relative', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          onPointerMove={(e) => {
            if (!canvasRef.current) return;
            engineRef.current?.handlePointerMove(
              e.clientX,
              e.clientY,
              canvasRef.current.getBoundingClientRect()
            );
          }}
          onPointerDown={(e) => {
            if (!canvasRef.current) return;
            engineRef.current?.handlePointerDown(
              e.clientX,
              e.clientY,
              canvasRef.current.getBoundingClientRect()
            );
          }}
          style={{
            width: '100%',
            maxWidth: HEXA_WIDTH,
            aspectRatio: `${HEXA_WIDTH} / ${HEXA_HEIGHT}`,
            display: 'block',
            margin: '0 auto',
            borderRadius: 12,
            touchAction: 'none',
            cursor: hud.aiThinking ? 'wait' : 'pointer',
          }}
        />

        {hud.status === 'gameover' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(24, 18, 15, 0.8)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.5rem',
              textAlign: 'center',
              color: '#FFFBF2',
            }}
          >
            <h2 style={{ fontSize: '1.85rem', marginBottom: '0.35rem' }}>
              {hud.winner === 0
                ? state.lang === 'id'
                  ? 'Seri!'
                  : 'Draw!'
                : hud.winner === 1
                  ? state.lang === 'id'
                    ? 'Pemain 1 Menang!'
                    : 'Player 1 Wins!'
                  : mode === '1P'
                    ? 'AI Wins!'
                    : state.lang === 'id'
                      ? 'Pemain 2 Menang!'
                      : 'Player 2 Wins!'}
            </h2>
            <p className="font-mono-num" style={{ fontSize: '1.2rem', color: '#EAB344', margin: '0 0 1.25rem' }}>
              P1 {hud.p1Count} — {mode === '1P' ? 'AI' : 'P2'} {hud.p2Count}
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="button" className="btn btn-primary" onClick={handleRestart}>
                <RotateCcw size={17} />
                {state.lang === 'id' ? 'Main Lagi' : 'Play Again'}
              </button>
              <button type="button" className="btn btn-outline" onClick={onExit}>
                {state.lang === 'id' ? 'Kembali' : 'Back'}
              </button>
            </div>
          </div>
        )}
      </div>

      <p style={{ textAlign: 'center', fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: '0.7rem' }}>
        {state.lang === 'id'
          ? 'Klik ubin milikmu → pilih petak hijau (ganda) atau kuning (lompat) untuk merebut ubin lawan di sekitarnya.'
          : 'Select your tile → click a green hex (clone) or gold hex (jump) to convert adjacent enemy tiles.'}
      </p>

      <SpotlightTour
        active={!state.seenGameTours['hexa-territory']}
        lang={state.lang}
        onFinish={() => completeGameTour('hexa-territory')}
        steps={
          (state.lang === 'id'
            ? [
                {
                  selector: '[data-tour="hexa-canvas"]',
                  section: 'Hexa Territory',
                  title: '1. Ganda (Hijau) & Lompat (Emas)',
                  desc: 'Klik ubin milikmu lalu pilih petak hijau untuk menggandakan atau emas untuk melompat. Semua ubin lawan di sebelahnya ikut berubah jadi milikmu!',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="hexa-hud"]',
                  section: 'Hexa Territory',
                  title: '2. Skor Wilayah & Giliran',
                  desc: 'Pemain dengan jumlah ubin terbanyak saat papan penuh memenangkan permainan.',
                  gesture: 'tap',
                },
              ]
            : [
                {
                  selector: '[data-tour="hexa-canvas"]',
                  section: 'Hexa Territory',
                  title: '1. Clone (Green) & Jump (Gold)',
                  desc: 'Select your tile and tap a green hex to clone or gold hex to jump. All adjacent enemy tiles flip to your color!',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="hexa-hud"]',
                  section: 'Hexa Territory',
                  title: '2. Territory Score & Turn',
                  desc: 'Hold the most hex tiles when the board fills up to claim victory.',
                  gesture: 'tap',
                },
              ]) satisfies TourStep[]
        }
      />
    </div>
  );
}
