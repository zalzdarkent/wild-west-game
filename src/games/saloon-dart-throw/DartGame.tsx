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
  type DartRuleMode,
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
  const [ruleMode, setRuleMode] = useState<DartRuleMode>('score');

  const [hud, setHud] = useState<DartHudState>({
    ruleMode: 'score',
    p1Score: 0,
    p2Score: 0,
    turn: 1,
    throwsLeft: 6,
    turnNumber: 1,
    phase: 'aimX',
    lastHitLabel: '',
    status: 'playing',
    winner: 0,
  });

  useEffect(() => {
    if (!canvasRef.current) return;
    recordedRef.current = false;

    const engine = new DartEngine(
      canvasRef.current,
      mode,
      difficulty,
      skin,
      (next) => {
        setHud(next);
        if (next.status === 'gameover' && !recordedRef.current) {
          recordedRef.current = true;
          const pts =
            next.ruleMode === '301'
              ? next.winner === 1
                ? 301
                : Math.max(0, 301 - next.p1Score)
              : mode === '1P'
                ? next.p1Score
                : Math.max(next.p1Score, next.p2Score);
          recordGameResult('saloon-dart-throw', pts);
        }
      },
      ruleMode
    );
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
  }, [mode, difficulty, skin, recordGameResult, ruleMode]);

  const handleRestart = () => {
    sfx.tap();
    recordedRef.current = false;
    engineRef.current?.reset();
  };

  const handleSwitchRuleMode = (next: DartRuleMode) => {
    if (next === ruleMode) return;
    sfx.tabSwitch();
    recordedRef.current = false;
    setRuleMode(next);
  };

  const promptText =
    mode === '1P' && hud.turn === 2 && hud.status === 'playing'
      ? state.lang === 'id'
        ? 'Giliran AI membidik…'
        : 'AI is aiming…'
      : hud.phase === 'aimX'
        ? state.lang === 'id'
          ? '1/3 • Tap / Spasi: Kunci HORIZONTAL (X)'
          : '1/3 • Tap / Space: Lock HORIZONTAL (X)'
        : hud.phase === 'aimY'
          ? state.lang === 'id'
            ? '2/3 • Tap / Spasi: Kunci VERTIKAL (Y)'
            : '2/3 • Tap / Space: Lock VERTICAL (Y)'
          : hud.phase === 'power'
            ? state.lang === 'id'
              ? '3/3 • Tap / Spasi di ZONA HIJAU untuk lempar!'
              : '3/3 • Tap / Space in GREEN ZONE to throw!'
            : hud.lastHitLabel;

  return (
    <div
      style={{
        position: 'relative',
        width: '100vw',
        height: '100dvh',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '12px',
        boxSizing: 'border-box',
      }}
    >
      {/* Floating Top HUD */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 16,
          right: 16,
          zIndex: 10,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.5rem',
          flexWrap: 'wrap',
          pointerEvents: 'none',
        }}
      >
        <button
          type="button"
          className="btn btn-outline"
          onClick={onExit}
          style={{
            pointerEvents: 'auto',
            background: 'rgba(28, 20, 15, 0.88)',
            color: '#FFFBF2',
            borderColor: 'rgba(217, 164, 65, 0.45)',
            backdropFilter: 'blur(6px)',
            boxShadow: '0 4px 14px rgba(20, 14, 10, 0.35)',
          }}
        >
          <ArrowLeft size={18} />
          {state.lang === 'id' ? 'Lobi' : 'Lobby'}
        </button>

        <div
          data-tour="dart-hud"
          className="font-mono-num"
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            gap: '0.45rem',
            alignItems: 'center',
            fontWeight: 700,
            background: 'rgba(28, 20, 15, 0.88)',
            backdropFilter: 'blur(6px)',
            padding: '0.4rem 0.7rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(217, 164, 65, 0.45)',
            boxShadow: '0 4px 14px rgba(20, 14, 10, 0.35)',
          }}
        >
          <span
            className="badge"
            style={{
              background: hud.turn === 1 ? 'var(--accent-primary)' : 'var(--surface-muted)',
              color: hud.turn === 1 ? '#FFFBF2' : 'var(--ink-secondary)',
            }}
          >
            P1: {hud.p1Score}
          </span>
          <span
            className="badge"
            style={{
              background: hud.turn === 2 ? 'var(--accent-secondary)' : 'var(--surface-muted)',
              color: hud.turn === 2 ? '#FFFBF2' : 'var(--ink-secondary)',
            }}
          >
            {mode === '1P' ? 'AI' : 'P2'}: {hud.p2Score}
          </span>
          <span className="badge badge-lock">
            <Target size={13} /> {hud.throwsLeft}
          </span>
          {hud.ruleMode === '301' && (
            <span className="badge badge-score">
              R{hud.turnNumber}/10
            </span>
          )}
        </div>

        <div style={{ pointerEvents: 'auto', display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
          <div
            className="filter-group"
            role="group"
            aria-label="Rule Mode"
            style={{
              background: 'rgba(28, 20, 15, 0.88)',
              borderColor: 'rgba(217, 164, 65, 0.45)',
              backdropFilter: 'blur(6px)',
              boxShadow: '0 4px 14px rgba(20, 14, 10, 0.35)',
            }}
          >
            <button
              type="button"
              className="filter-pill"
              aria-pressed={ruleMode === 'score'}
              onClick={() => handleSwitchRuleMode('score')}
              style={{ minHeight: 34, padding: '0.25rem 0.65rem', fontSize: '0.8rem' }}
            >
              {state.lang === 'id' ? 'Skor 6x' : '6-Dart'}
            </button>
            <button
              type="button"
              className="filter-pill"
              aria-pressed={ruleMode === '301'}
              onClick={() => handleSwitchRuleMode('301')}
              style={{ minHeight: 34, padding: '0.25rem 0.65rem', fontSize: '0.8rem' }}
            >
              301
            </button>
          </div>

          <button
            type="button"
            className="btn btn-outline"
            onClick={handleRestart}
            aria-label="Restart"
            style={{
              background: 'rgba(28, 20, 15, 0.88)',
              color: '#FFFBF2',
              borderColor: 'rgba(217, 164, 65, 0.45)',
              backdropFilter: 'blur(6px)',
              boxShadow: '0 4px 14px rgba(20, 14, 10, 0.35)',
            }}
          >
            <RotateCcw size={17} />
          </button>
        </div>
      </div>

      {/* Aspect-ratio-locked full-viewport stage (no stretching) */}
      <div
        className="coaster-surface"
        data-tour="dart-canvas"
        style={{
          width: `min(calc(100vw - 24px), calc((100dvh - 24px) * ${DART_WIDTH / DART_HEIGHT}))`,
          aspectRatio: `${DART_WIDTH} / ${DART_HEIGHT}`,
          padding: 6,
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 18px 48px rgba(15, 10, 6, 0.45)',
        }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={() => engineRef.current?.triggerAction()}
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            borderRadius: 10,
            touchAction: 'none',
            cursor: 'pointer',
          }}
        />

        {hud.status === 'gameover' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(20, 14, 10, 0.82)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.5rem',
              textAlign: 'center',
              color: '#FFFBF2',
              zIndex: 20,
            }}
          >
            <h2 style={{ fontSize: '1.85rem', marginBottom: '0.35rem' }}>
              {hud.winner === 0
                ? state.lang === 'id'
                  ? 'Seri!'
                  : 'Draw!'
                : mode === '1P'
                  ? hud.winner === 1
                    ? state.lang === 'id'
                      ? 'Kamu Menang!'
                      : 'You Win!'
                    : state.lang === 'id'
                      ? 'AI Menang!'
                      : 'AI Wins!'
                  : hud.winner === 1
                    ? state.lang === 'id'
                      ? 'Pemain 1 Menang!'
                      : 'Player 1 Wins!'
                    : state.lang === 'id'
                      ? 'Pemain 2 Menang!'
                      : 'Player 2 Wins!'}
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

      {/* Floating Bottom Action Hint Pill */}
      <div
        className="coaster-surface"
        style={{
          position: 'absolute',
          bottom: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
          padding: '0.45rem 1rem',
          background: 'rgba(28, 20, 15, 0.9)',
          borderColor: 'rgba(217, 164, 65, 0.45)',
          backdropFilter: 'blur(6px)',
          boxShadow: '0 6px 20px rgba(20, 14, 10, 0.35)',
          fontSize: '0.88rem',
          fontWeight: 700,
          color: '#FFFBF2',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
        }}
      >
        {promptText}
      </div>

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
                  title: '1. Kunci X, Y, lalu Tenaga',
                  desc: 'Ketuk 3 kali (atau tekan Spasi): kunci posisi kiri-kanan (X), tinggi (Y), lalu tahan di zona hijau meter tenaga untuk melempar!',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="dart-hud"]',
                  section: 'Saloon Dart Throw',
                  title: '2. Mode Skor 6x & 301',
                  desc: 'Pilih mode Skor 6x atau mode 301 di pojok kanan atas. Incar Bullseye (+50) atau ring Double/Triple!',
                  gesture: 'tap',
                },
              ]
            : [
                {
                  selector: '[data-tour="dart-canvas"]',
                  section: 'Saloon Dart Throw',
                  title: '1. Lock X, Y, then Power',
                  desc: 'Tap 3 times (or press Space): lock horizontal (X), vertical (Y), then hit the green zone on the power meter to throw!',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="dart-hud"]',
                  section: 'Saloon Dart Throw',
                  title: '2. 6-Dart & 301 Modes',
                  desc: 'Switch between 6-Dart score mode or 301 countdown in the top-right. Aim for Bullseye (+50) or Double/Triple rings!',
                  gesture: 'tap',
                },
              ]) satisfies TourStep[]
        }
      />
    </div>
  );
}
