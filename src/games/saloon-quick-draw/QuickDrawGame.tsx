import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Timer, Trophy } from 'lucide-react';
import type { Difficulty } from '../../data/games';
import { useAppStore } from '../../store/AppStore';
import { preloadQuickDrawSfx, sfx } from '../../audio/sfx';
import { SaloonCrowdStage } from '../../components/SaloonCrowdStage';
import { SpotlightTour, type TourStep } from '../../components/SpotlightTour';
import {
  QD_HEIGHT,
  QD_WIDTH,
  QuickDrawEngine,
  type QuickDrawHudState,
} from './QuickDrawEngine';

interface QuickDrawGameProps {
  difficulty: Difficulty;
  onExit: () => void;
}

// Revolver round: lead nose, brass case, rim. Spent rounds are faded.
function Cartridge({ spent }: { spent: boolean }) {
  return (
    <svg width="15" height="36" viewBox="0 0 15 36" aria-hidden="true" style={{ opacity: spent ? 0.22 : 1 }}>
      <path d="M3 14V8.5C3 4 5 1 7.5 1S12 4 12 8.5V14Z" fill="#8D8F96" stroke="#3B2A1A" />
      <path d="M2.5 14h10v17h-10Z" fill="#D9A441" stroke="#3B2A1A" />
      <path d="M1 31h13v4H1Z" fill="#B7822C" stroke="#3B2A1A" />
      <path d="M5 16v13" stroke="#F6D98A" strokeWidth="2" />
      <path d="M5.5 5.5 5 12" stroke="#D5D7DC" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function QuickDrawGame({ difficulty, onExit }: QuickDrawGameProps) {
  const { state, getEquippedSkin, recordGameResult, completeGameTour } = useAppStore();
  const skin = getEquippedSkin('saloon-quick-draw');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<QuickDrawEngine | null>(null);
  const recordedRef = useRef(false);

  const [hud, setHud] = useState<QuickDrawHudState>({
    score: 0,
    combo: 0,
    ammo: 6,
    timeLeft: 45,
    reloading: false,
    status: 'playing',
  });

  useEffect(() => {
    if (!canvasRef.current) return;
    recordedRef.current = false;
    preloadQuickDrawSfx();

    const engine = new QuickDrawEngine(canvasRef.current, difficulty, skin, (next) => {
      setHud(next);
      if (next.status === 'gameover' && !recordedRef.current) {
        recordedRef.current = true;
        recordGameResult('saloon-quick-draw', next.score);
      }
    });
    engineRef.current = engine;
    engine.start();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyR' || e.code === 'Space') {
        e.preventDefault();
        engine.reload();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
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
    <SaloonCrowdStage
      bgUrl="/assets/ingame/quick-draw/bg.jpg"
      event={hud.crowdEvent}
      lang={state.lang}
    >
      {/* Floating Top HUD */}
      <div
        style={{
          position: 'absolute',
          top: 'max(10px, env(safe-area-inset-top))',
          left: 10,
          right: 10,
          zIndex: 10,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.35rem',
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
          data-tour="qd-hud"
          className="font-mono-num"
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            gap: '0.5rem',
            alignItems: 'center',
            fontWeight: 700,
            background: 'rgba(28, 20, 15, 0.88)',
            backdropFilter: 'blur(6px)',
            padding: '0.4rem 0.75rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(217, 164, 65, 0.45)',
            boxShadow: '0 4px 14px rgba(20, 14, 10, 0.35)',
          }}
        >
          <span className="badge badge-lock">
            <Trophy size={13} /> {hud.score}
          </span>
          {hud.combo > 1 && <span className="badge badge-players">x{hud.combo}</span>}
          <span className="badge badge-score">
            <Timer size={13} /> {hud.timeLeft}s
          </span>
        </div>

        <button
          type="button"
          className="btn btn-outline"
          onClick={handleRestart}
          aria-label="Restart"
          style={{
            pointerEvents: 'auto',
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

      {/* Responsive Contain-Fit Stage (never clipped on mobile/tablet, full-bleed on 16:9 desktop) */}
      <div
        data-tour="qd-canvas"
        style={{
          width: `min(calc(100vw - 12px), calc((100dvh - 128px) * ${QD_WIDTH / QD_HEIGHT}))`,
          aspectRatio: `${QD_WIDTH} / ${QD_HEIGHT}`,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <canvas
          ref={canvasRef}
          onPointerMove={(e) => {
            if (!canvasRef.current) return;
            engineRef.current?.handlePointerMove(e.clientX, e.clientY, canvasRef.current.getBoundingClientRect());
          }}
          onPointerDown={(e) => {
            if (!canvasRef.current) return;
            engineRef.current?.handlePointerDown(e.clientX, e.clientY, canvasRef.current.getBoundingClientRect());
          }}
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            touchAction: 'none',
            cursor: 'crosshair',
          }}
        />

        {hud.status === 'gameover' && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(20, 14, 10, 0.82)', backdropFilter: 'blur(4px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textAlign: 'center', color: '#FFFBF2', zIndex: 30 }}>
            <h2 style={{ fontSize: '1.9rem', marginBottom: '0.35rem' }}>
              {state.lang === 'id' ? 'Waktu Habis!' : "Time's Up!"}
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

      {/* Floating Bottom Ammo & Reload Bar */}
      <div
        data-tour="qd-reload"
        style={{
          position: 'absolute',
          bottom: 'max(10px, env(safe-area-inset-bottom))',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
          maxWidth: 'calc(100vw - 20px)',
          padding: '0.4rem 0.75rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid rgba(217, 164, 65, 0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: '0.65rem',
          background: 'rgba(28, 20, 15, 0.9)',
          backdropFilter: 'blur(6px)',
          boxShadow: '0 6px 20px rgba(20, 14, 10, 0.4)',
        }}
      >
        <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Cartridge key={i} spent={i >= hud.ammo} />
          ))}
        </div>

        <button
          type="button"
          className="btn btn-gold"
          disabled={hud.reloading || hud.ammo === 6}
          onClick={() => engineRef.current?.reload()}
          style={{ minHeight: 38, padding: '0.3rem 0.9rem' }}
        >
          {hud.reloading
            ? state.lang === 'id' ? 'Mengisi...' : 'Reloading...'
            : state.lang === 'id' ? 'Reload (R)' : 'Reload (R)'}
        </button>
      </div>

      <SpotlightTour
        active={!state.seenGameTours['saloon-quick-draw']}
        lang={state.lang}
        onFinish={() => completeGameTour('saloon-quick-draw')}
        steps={
          (state.lang === 'id'
            ? [
                {
                  selector: '[data-tour="qd-canvas"]',
                  section: 'Saloon Quick Draw',
                  title: '1. Tembak Bandit & Botol',
                  desc: 'Klik/tap target bandit (+100) & botol emas (+180). JANGAN tembak lencana Sheriff ("NO!") karena skor dikurangi 150!',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="qd-reload"]',
                  section: 'Saloon Quick Draw',
                  title: '2. Isi Ulang 6 Peluru',
                  desc: 'Saat peluru revolver habis, tekan tombol Reload atau huruf R di keyboard.',
                  gesture: 'tap',
                },
              ]
            : [
                {
                  selector: '[data-tour="qd-canvas"]',
                  section: 'Saloon Quick Draw',
                  title: '1. Shoot Bandits & Bottles',
                  desc: 'Tap bandit cutouts (+100) & golden bottles (+180). Avoid Sheriff badges ("NO!") or lose 150 pts!',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="qd-reload"]',
                  section: 'Saloon Quick Draw',
                  title: '2. Reload Your 6-Shooter',
                  desc: 'When your cylinder runs dry, click Reload or press R to refill.',
                  gesture: 'tap',
                },
              ]) satisfies TourStep[]
        }
      />
    </SaloonCrowdStage>
  );
}
