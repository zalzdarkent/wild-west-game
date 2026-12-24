import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Circle, RotateCcw, Trophy } from 'lucide-react';
import type { Difficulty } from '../../data/games';
import { useAppStore } from '../../store/AppStore';
import { sfx } from '../../audio/sfx';
import { SpotlightTour, type TourStep } from '../../components/SpotlightTour';
import {
  PINBALL_HEIGHT,
  PINBALL_WIDTH,
  PinballEngine,
  type PinballHudState,
} from './PinballEngine';

interface PinballGameProps {
  difficulty: Difficulty;
  onExit: () => void;
}

export function PinballGame({ difficulty, onExit }: PinballGameProps) {
  const { state, getEquippedSkin, recordGameResult, completeGameTour } = useAppStore();
  const skin = getEquippedSkin('bounce-pinball');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<PinballEngine | null>(null);
  const recordedRef = useRef(false);

  const [hud, setHud] = useState<PinballHudState>({
    score: 0,
    combo: 1,
    ballsLeft: 3,
    inPlunger: true,
    status: 'playing',
  });

  useEffect(() => {
    if (!canvasRef.current) return;
    recordedRef.current = false;

    const engine = new PinballEngine(canvasRef.current, difficulty, skin, (nextHud) => {
      setHud(nextHud);
      if (nextHud.status === 'gameover' && !recordedRef.current) {
        recordedRef.current = true;
        recordGameResult('bounce-pinball', nextHud.score);
      }
    });
    engineRef.current = engine;
    engine.start();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        engine.setLeftFlipper(true);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        engine.setRightFlipper(true);
      } else if (e.code === 'Space' || e.code === 'ArrowDown') {
        e.preventDefault();
        engine.setPlungerCharge(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        engine.setLeftFlipper(false);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        engine.setRightFlipper(false);
      } else if (e.code === 'Space' || e.code === 'ArrowDown') {
        engine.setPlungerCharge(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      engine.stop();
      engineRef.current = null;
    };
  }, [difficulty, skin, recordGameResult]);

  const handleRestart = () => {
    sfx.tap();
    recordedRef.current = false;
    engineRef.current?.reset();
  };

  return (
    <div className="container main-content" style={{ maxWidth: 560 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', gap: '0.5rem' }}>
        <button type="button" className="btn btn-outline" onClick={onExit}>
          <ArrowLeft size={18} />
          {state.lang === 'id' ? 'Lobi' : 'Lobby'}
        </button>

        <div className="font-mono-num" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontWeight: 700 }}>
          <span className="badge badge-lock">
            <Trophy size={13} /> {hud.score}
          </span>
          <span className="badge badge-players">x{hud.combo}</span>
          <span className="badge badge-score" style={{ gap: 3 }}>
            {Array.from({ length: hud.ballsLeft }).map((_, i) => (
              <Circle key={i} size={9} fill="var(--accent-star)" color="var(--accent-star)" />
            ))}
          </span>
        </div>

        <button type="button" className="btn btn-outline" onClick={handleRestart} aria-label="Restart">
          <RotateCcw size={17} />
        </button>
      </div>

      <div className="coaster-surface" data-tour="pinball-canvas" style={{ padding: '0.75rem', position: 'relative', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          style={{
            width: '100%',
            maxWidth: PINBALL_WIDTH,
            aspectRatio: `${PINBALL_WIDTH} / ${PINBALL_HEIGHT}`,
            display: 'block',
            margin: '0 auto',
            borderRadius: 12,
            touchAction: 'none',
          }}
        />

        {hud.status === 'gameover' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(24, 18, 15, 0.82)',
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
              {state.lang === 'id' ? 'Ronde Selesai!' : 'Round Over!'}
            </h2>
            <p className="font-mono-num" style={{ fontSize: '1.35rem', color: '#EAB344', margin: '0 0 1.25rem' }}>
              {hud.score} pts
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

      {/* Tactile Arcade Flipper & Plunger Controls (Mobile + Desktop) */}
      <div data-tour="pinball-flippers" style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '0.6rem', marginTop: '0.75rem' }}>
        <button
          type="button"
          className="btn btn-primary"
          style={{ touchAction: 'none', userSelect: 'none' }}
          onPointerDown={() => engineRef.current?.setLeftFlipper(true)}
          onPointerUp={() => engineRef.current?.setLeftFlipper(false)}
          onPointerLeave={() => engineRef.current?.setLeftFlipper(false)}
        >
          ◀ {state.lang === 'id' ? 'Kiri (A)' : 'Left (A)'}
        </button>

        <button
          type="button"
          data-tour="pinball-launch"
          className="btn btn-gold"
          disabled={!hud.inPlunger}
          style={{ touchAction: 'none', userSelect: 'none' }}
          onPointerDown={() => engineRef.current?.setPlungerCharge(true)}
          onPointerUp={() => engineRef.current?.setPlungerCharge(false)}
          onPointerLeave={() => engineRef.current?.setPlungerCharge(false)}
        >
          {state.lang === 'id' ? 'Lontar' : 'Launch'}
        </button>

        <button
          type="button"
          className="btn btn-primary"
          style={{ touchAction: 'none', userSelect: 'none' }}
          onPointerDown={() => engineRef.current?.setRightFlipper(true)}
          onPointerUp={() => engineRef.current?.setRightFlipper(false)}
          onPointerLeave={() => engineRef.current?.setRightFlipper(false)}
        >
          {state.lang === 'id' ? 'Kanan (D)' : 'Right (D)'} ▶
        </button>
      </div>

      <SpotlightTour
        active={!state.seenGameTours['bounce-pinball']}
        lang={state.lang}
        onFinish={() => completeGameTour('bounce-pinball')}
        steps={
          (state.lang === 'id'
            ? [
                {
                  selector: '[data-tour="pinball-launch"]',
                  section: 'Bounce Pinball',
                  title: '1. Tarik & Lepas Pelontar',
                  desc: 'Tahan tombol Lontar (atau Spasi) untuk mengisi pegas, lalu lepas untuk meluncurkan bola ke meja!',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="pinball-canvas"]',
                  section: 'Bounce Pinball',
                  title: '2. Bumper & Kombo x5',
                  desc: 'Mantulkan bola ke bumper bulat untuk menaikkan pengganda skor hingga x5. Kamu punya 3 bola setiap ronde.',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="pinball-flippers"]',
                  section: 'Bounce Pinball',
                  title: '3. Flipper Kiri & Kanan',
                  desc: 'Gunakan tombol Kiri/Kanan di layar atau keyboard A/D (panah kiri/kanan) agar bola tidak jatuh!',
                  gesture: 'tap',
                },
              ]
            : [
                {
                  selector: '[data-tour="pinball-launch"]',
                  section: 'Bounce Pinball',
                  title: '1. Hold & Release Plunger',
                  desc: 'Hold Launch (or Space) to compress the spring, then release to shoot the ball into play!',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="pinball-canvas"]',
                  section: 'Bounce Pinball',
                  title: '2. Bumpers & x5 Combos',
                  desc: 'Keep chaining bumper hits to boost your score multiplier up to x5 across 3 balls.',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="pinball-flippers"]',
                  section: 'Bounce Pinball',
                  title: '3. Left & Right Flippers',
                  desc: 'Tap the Left/Right buttons or press A/D (arrow keys) to keep the ball alive!',
                  gesture: 'tap',
                },
              ]) satisfies TourStep[]
        }
      />
    </div>
  );
}
