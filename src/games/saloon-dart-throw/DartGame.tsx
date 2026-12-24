import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Target } from 'lucide-react';
import type { Difficulty } from '../../data/games';
import { useAppStore } from '../../store/AppStore';
import { sfx } from '../../audio/sfx';
import { SpotlightTour, type TourStep } from '../../components/SpotlightTour';
import {
  DART_HEIGHT,
  DART_WIDTH,
  DartEngine,
  type DartHudState,
} from './DartEngine';

interface DartGameProps {
  mode: '1P' | '2P';
  difficulty: Difficulty;
  onExit: () => void;
}

export function DartGame({ mode, difficulty, onExit }: DartGameProps) {
  const { state, getEquippedSkin, recordGameResult, completeGameTour } = useAppStore();
  const skin = getEquippedSkin('saloon-dart-throw');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<DartEngine | null>(null);
  const recordedRef = useRef(false);

  const [hud, setHud] = useState<DartHudState>({
    p1Score: 0,
    p2Score: 0,
    turn: 1,
    throwsLeft: 6,
    phase: 'aimX',
    lastHitLabel: '',
    status: 'playing',
    winner: 0,
  });

  useEffect(() => {
    if (!canvasRef.current) return;
    recordedRef.current = false;

    const engine = new DartEngine(canvasRef.current, mode, difficulty, skin, (next) => {
      setHud(next);
      if (next.status === 'gameover' && !recordedRef.current) {
        recordedRef.current = true;
        recordGameResult('saloon-dart-throw', mode === '1P' ? next.p1Score : Math.max(next.p1Score, next.p2Score));
      }
    });
    engineRef.current = engine;
    engine.start();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        engine.triggerAction();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-outline" onClick={onExit}>
          <ArrowLeft size={18} />
          {state.lang === 'id' ? 'Lobi' : 'Lobby'}
        </button>

        <div data-tour="dart-hud" className="font-mono-num" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontWeight: 700 }}>
          <span className="badge" style={{ background: hud.turn === 1 ? 'var(--accent-primary)' : 'var(--surface-muted)', color: hud.turn === 1 ? '#FFFBF2' : 'var(--ink-secondary)' }}>
            P1: {hud.p1Score}
          </span>
            <span className="badge" style={{ background: hud.turn === 2 ? 'var(--accent-secondary)' : 'var(--surface-muted)', color: hud.turn === 2 ? '#FFFBF2' : 'var(--ink-secondary)' }}>
              {mode === '1P' ? 'AI' : 'P2'}: {hud.p2Score}
            </span>
          <span className="badge badge-lock">
            <Target size={13} /> {hud.throwsLeft}
          </span>
        </div>

        <button type="button" className="btn btn-outline" onClick={handleRestart} aria-label="Restart">
          <RotateCcw size={17} />
        </button>
      </div>

      <div className="coaster-surface" data-tour="dart-canvas" style={{ padding: '0.75rem', position: 'relative', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          onPointerDown={() => engineRef.current?.triggerAction()}
          style={{
            width: '100%',
            maxWidth: DART_WIDTH,
            aspectRatio: `${DART_WIDTH} / ${DART_HEIGHT}`,
            display: 'block',
            margin: '0 auto',
            borderRadius: 12,
            touchAction: 'none',
            cursor: 'pointer',
          }}
        />

        {hud.status === 'gameover' && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(20, 14, 10, 0.82)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textAlign: 'center', color: '#FFFBF2' }}>
            <h2 style={{ fontSize: '1.85rem', marginBottom: '0.35rem' }}>
              {hud.winner === 0
                ? state.lang === 'id' ? 'Seri!' : 'Draw!'
                : mode === '1P'
                  ? hud.winner === 1
                    ? state.lang === 'id' ? 'Kamu Menang!' : 'You Win!'
                    : state.lang === 'id' ? 'AI Menang!' : 'AI Wins!'
                  : hud.winner === 1
                    ? state.lang === 'id' ? 'Pemain 1 Menang!' : 'Player 1 Wins!'
                    : state.lang === 'id' ? 'Pemain 2 Menang!' : 'Player 2 Wins!'}
            </h2>
            <p className="font-mono-num" style={{ fontSize: '1.3rem', color: '#EAB344', margin: '0 0 1.25rem' }}>
              {`P1 ${hud.p1Score} — ${mode === '1P' ? 'AI' : 'P2'} ${hud.p2Score}`}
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

      <p style={{ textAlign: 'center', fontSize: '0.86rem', color: 'var(--ink-secondary)', marginTop: '0.7rem' }}>
        {mode === '1P' && hud.turn === 2 && hud.status === 'playing'
          ? state.lang === 'id' ? 'Giliran AI…' : 'AI is throwing…'
          : hud.phase === 'aimX'
          ? state.lang === 'id' ? 'Tap / Spasi untuk mengunci garis HORIZONTAL (X)!' : 'Tap / Space to lock HORIZONTAL (X)!'
          : hud.phase === 'aimY'
            ? state.lang === 'id' ? 'Tap / Spasi untuk mengunci VERTIKAL (Y) & lempar arrow!' : 'Tap / Space to lock VERTICAL (Y) & throw!'
            : hud.lastHitLabel}
      </p>

      <SpotlightTour
        active={!state.seenGameTours['saloon-dart-throw']}
        lang={state.lang}
        onFinish={() => completeGameTour('saloon-dart-throw')}
        steps={
          (state.lang === 'id'
            ? [
                {
                  selector: '[data-tour="dart-canvas"]',
                  section: 'Saloon Dart Throw',
                  title: '1. Kunci X lalu Y untuk Lempar',
                  desc: 'Ketuk pertama untuk mengunci garis kiri-kanan, ketuk kedua untuk mengunci atas-bawah dan melempar arrow ke papan!',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="dart-hud"]',
                  section: 'Saloon Dart Throw',
                  title: '2. Skor & Sisa Lemparan',
                  desc: 'Incar Bullseye emas (+50) atau ring Double/Triple di 6 lemparan tiap pemain.',
                  gesture: 'tap',
                },
              ]
            : [
                {
                  selector: '[data-tour="dart-canvas"]',
                  section: 'Saloon Dart Throw',
                  title: '1. Lock X then Y to Throw',
                  desc: 'Tap once to lock the horizontal line, tap again to lock vertical height and throw your arrow!',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="dart-hud"]',
                  section: 'Saloon Dart Throw',
                  title: '2. Score & Remaining Arrows',
                  desc: 'Aim for the Bullseye (+50) or Double/Triple rings across 6 arrows per player.',
                  gesture: 'tap',
                },
              ]) satisfies TourStep[]
        }
      />
    </div>
  );
}
