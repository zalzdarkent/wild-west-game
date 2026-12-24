import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import type { Difficulty } from '../../data/games';
import { useAppStore } from '../../store/AppStore';
import { sfx } from '../../audio/sfx';
import { SpotlightTour, type TourStep } from '../../components/SpotlightTour';
import {
  BILLIARD_HEIGHT,
  BILLIARD_WIDTH,
  BilliardEngine,
  type BallGroup,
  type BilliardHudState,
} from './BilliardEngine';

interface BilliardGameProps {
  mode: '1P' | '2P';
  difficulty: Difficulty;
  onExit: () => void;
}

export function BilliardGame({ mode, difficulty, onExit }: BilliardGameProps) {
  const { state, getEquippedSkin, recordGameResult, completeGameTour } = useAppStore();
  const skin = getEquippedSkin('cafe-billiard');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<BilliardEngine | null>(null);
  const recordedRef = useRef(false);

  const [hud, setHud] = useState<BilliardHudState>({
    turn: 1,
    p1Group: null,
    p2Group: null,
    p1Remaining: [],
    p2Remaining: [],
    ballInHand: false,
    aiThinking: false,
    powerPct: 0,
    status: 'playing',
    winner: null,
    message: '',
  });

  useEffect(() => {
    if (!canvasRef.current) return;
    recordedRef.current = false;

    const engine = new BilliardEngine(
      canvasRef.current,
      mode,
      difficulty,
      skin,
      state.lang,
      (nextHud) => {
        setHud(nextHud);
        if (nextHud.status === 'gameover' && !recordedRef.current) {
          recordedRef.current = true;
          const pottedByP1 = 7 - nextHud.p1Remaining.length;
          const pts = (nextHud.winner === 1 ? 500 : 100) + pottedByP1 * 50;
          recordGameResult('cafe-billiard', pts);
        }
      }
    );
    engineRef.current = engine;
    engine.start();

    const onWindowUp = () => engine.handlePointerUp();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        engine.setKeyboardAim(-1, e.shiftKey);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        engine.setKeyboardAim(1, e.shiftKey);
      } else if (e.key === 'Escape') {
        engine.cancelAim();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        engine.setKeyboardAim(0, false);
      }
    };
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      engine.stop();
      engineRef.current = null;
    };
  }, [mode, difficulty, skin, state.lang, recordGameResult]);

  const handleRestart = () => {
    sfx.tap();
    recordedRef.current = false;
    engineRef.current?.reset();
  };

  const formatGroup = (g: BallGroup) => {
    if (!g) return state.lang === 'id' ? 'Bebas' : 'Open';
    if (g === 'solids') return state.lang === 'id' ? 'Solid (1–7)' : 'Solids (1–7)';
    return state.lang === 'id' ? 'Stripe (9–15)' : 'Stripes (9–15)';
  };

  return (
    <div className="container main-content" style={{ maxWidth: 880 }}>
      {/* Top HUD */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.85rem',
          gap: '0.65rem',
          flexWrap: 'wrap',
        }}
      >
        <button type="button" className="btn btn-outline" onClick={onExit}>
          <ArrowLeft size={18} />
          {state.lang === 'id' ? 'Lobi' : 'Lobby'}
        </button>

        <div data-tour="billiard-hud" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'stretch', textAlign: 'center' }}>
          <div
            className="badge"
            style={{
              padding: '0.4rem 0.8rem',
              background: hud.turn === 1 ? 'var(--accent-primary)' : 'var(--surface-muted)',
              color: hud.turn === 1 ? '#FFFBF2' : 'var(--ink-secondary)',
            }}
          >
            P1 • {formatGroup(hud.p1Group)}
            {hud.p1Group && ` (${hud.p1Remaining.length})`}
          </div>

          <div
            className="badge"
            style={{
              padding: '0.4rem 0.8rem',
              background: hud.turn === 2 ? 'var(--accent-secondary)' : 'var(--surface-muted)',
              color: hud.turn === 2 ? '#FFFBF2' : 'var(--ink-secondary)',
            }}
          >
            {mode === '1P' ? 'AI' : 'P2'} • {formatGroup(hud.p2Group)}
            {hud.p2Group && ` (${hud.p2Remaining.length})`}
          </div>
        </div>

        <button type="button" className="btn btn-outline" onClick={handleRestart} aria-label="Restart">
          <RotateCcw size={17} />
        </button>
      </div>

      {/* Table Canvas Container */}
      <div className="coaster-surface" data-tour="billiard-canvas" style={{ padding: '0.75rem', position: 'relative', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          onContextMenu={(e) => {
            e.preventDefault();
            engineRef.current?.cancelAim();
          }}
          onPointerDown={(e) => {
            if (!canvasRef.current) return;
            engineRef.current?.handlePointerDown(
              e.clientX,
              e.clientY,
              canvasRef.current.getBoundingClientRect()
            );
          }}
          onPointerMove={(e) => {
            if (!canvasRef.current) return;
            engineRef.current?.handlePointerMove(
              e.clientX,
              e.clientY,
              canvasRef.current.getBoundingClientRect()
            );
          }}
          style={{
            width: '100%',
            maxWidth: BILLIARD_WIDTH,
            aspectRatio: `${BILLIARD_WIDTH} / ${BILLIARD_HEIGHT}`,
            display: 'block',
            margin: '0 auto',
            borderRadius: 14,
            touchAction: 'none',
            cursor: hud.aiThinking ? 'wait' : hud.ballInHand ? 'crosshair' : 'grab',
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
            }}
          >
            <h2 style={{ fontSize: '1.9rem', marginBottom: '0.4rem' }}>
              {hud.winner === 1
                ? state.lang === 'id'
                  ? 'Pemain 1 Menang!'
                  : 'Player 1 Wins!'
                : mode === '1P'
                  ? 'AI Wins!'
                  : state.lang === 'id'
                    ? 'Pemain 2 Menang!'
                    : 'Player 2 Wins!'}
            </h2>
            <p style={{ color: '#EAB344', margin: '0 0 1.25rem', maxWidth: '42ch' }}>{hud.message}</p>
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

      {/* Live Shot Power Bar & Status Strip */}
      <div
        className="coaster-surface"
        data-tour="billiard-power"
        style={{
          marginTop: '0.75rem',
          padding: '0.7rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: hud.ballInHand ? 'var(--accent-star)' : 'var(--ink-secondary)' }}>
          {hud.message}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 180 }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
            POWER
          </span>
          <div
            style={{
              flex: 1,
              height: 10,
              borderRadius: 999,
              background: 'var(--surface-muted)',
              overflow: 'hidden',
              border: '1px solid var(--border-coaster)',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${hud.powerPct}%`,
                background:
                  hud.powerPct > 75
                    ? 'var(--accent-primary)'
                    : hud.powerPct > 40
                      ? 'var(--accent-star)'
                      : 'var(--accent-secondary)',
                transition: 'width 0.05s linear',
              }}
            />
          </div>
          <span className="font-mono-num" style={{ fontSize: '0.8rem', fontWeight: 700, width: 38, textAlign: 'right' }}>
            {hud.powerPct}%
          </span>
        </div>
      </div>

      <SpotlightTour
        active={!state.seenGameTours['cafe-billiard']}
        lang={state.lang}
        onFinish={() => completeGameTour('cafe-billiard')}
        steps={
          (state.lang === 'id'
            ? [
                {
                  selector: '[data-tour="billiard-canvas"]',
                  section: 'Cafe Billiard 8-Ball',
                  title: '1. Bidik & Tarik Stik',
                  desc: 'Arahkan stik ke bola target, lalu tekan & tarik mundur untuk mengatur kekuatan. Arah akan terkunci otomatis saat ditarik!',
                  gesture: 'drag',
                },
                {
                  selector: '[data-tour="billiard-hud"]',
                  section: 'Cafe Billiard 8-Ball',
                  title: '2. Grup Solid vs Stripe',
                  desc: 'Pantau sisa bola Solid (1–7) dan Stripe (9–15). Masukkan Bola 8 setelah seluruh bola grupmu habis untuk menang!',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="billiard-power"]',
                  section: 'Cafe Billiard 8-Ball',
                  title: '3. Indikator Power & Info',
                  desc: 'Lihat persentase kekuatan pukulan serta info giliran / Ball-in-Hand di sini. Pakai ←/→ (tahan Shift) untuk bidikan halus!',
                  gesture: 'tap',
                },
              ]
            : [
                {
                  selector: '[data-tour="billiard-canvas"]',
                  section: 'Cafe Billiard 8-Ball',
                  title: '1. Aim & Pull Back',
                  desc: 'Point the cue at your target ball, then press & pull back along the stick to charge power. Aim locks automatically while pulling!',
                  gesture: 'drag',
                },
                {
                  selector: '[data-tour="billiard-hud"]',
                  section: 'Cafe Billiard 8-Ball',
                  title: '2. Solids vs Stripes',
                  desc: 'Track remaining Solids (1–7) and Stripes (9–15). Clear your group first, then pot the 8-Ball cleanly to win!',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="billiard-power"]',
                  section: 'Cafe Billiard 8-Ball',
                  title: '3. Power Meter & Status',
                  desc: 'Monitor shot power and Ball-in-Hand fouls here. Use ←/→ (hold Shift) for micro-adjust aiming!',
                  gesture: 'tap',
                },
              ]) satisfies TourStep[]
        }
      />
    </div>
  );
}
