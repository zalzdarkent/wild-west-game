import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Trophy, Wind } from 'lucide-react';
import type { Difficulty } from '../../data/games';
import { useAppStore } from '../../store/AppStore';
import { sfx } from '../../audio/sfx';
import { SaloonCrowdStage } from '../../components/SaloonCrowdStage';
import { SpotlightTour, type TourStep } from '../../components/SpotlightTour';
import {
  ARCHERY_HEIGHT,
  ARCHERY_WIDTH,
  ArcheryEngine,
  type ArcheryHudState,
} from './ArcheryEngine';

interface ArcheryGameProps {
  difficulty: Difficulty;
  onExit: () => void;
}

export function ArcheryGame({ difficulty, onExit }: ArcheryGameProps) {
  const { state, getEquippedSkin, recordGameResult, completeGameTour } = useAppStore();
  const skin = getEquippedSkin('prairie-archery');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ArcheryEngine | null>(null);
  const recordedRef = useRef(false);

  const [hud, setHud] = useState<ArcheryHudState>({
    score: 0,
    arrowsLeft: 8,
    round: 1,
    wind: 0,
    powerPct: 0,
    status: 'playing',
    lastHit: '',
    crowdEvent: null,
  });

  useEffect(() => {
    if (!canvasRef.current) return;
    recordedRef.current = false;

    const engine = new ArcheryEngine(canvasRef.current, difficulty, skin, (next) => {
      setHud(next);
      if (next.status === 'gameover' && !recordedRef.current) {
        recordedRef.current = true;
        recordGameResult('prairie-archery', next.score);
      }
    });
    engineRef.current = engine;
    engine.start();

    const onWindowUp = () => engine.handlePointerUp();
    window.addEventListener('pointerup', onWindowUp);
    return () => {
      window.removeEventListener('pointerup', onWindowUp);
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
      bgUrl="/assets/ingame/prairie-archery/bg.jpg"
      event={hud.crowdEvent}
      lang={state.lang}
      crowdMode="prairie"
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
          data-tour="archery-hud"
          className="font-mono-num"
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            gap: '0.5rem',
            alignItems: 'center',
            fontWeight: 700,
            flexWrap: 'wrap',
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
          <span className="badge badge-players">
            <Wind size={13} /> {hud.wind > 0 ? `→ ${hud.wind}` : hud.wind < 0 ? `← ${Math.abs(hud.wind)}` : '0'}
          </span>
          <span className="badge badge-score">
            {state.lang === 'id' ? `Panah: ${hud.arrowsLeft}` : `Arrows: ${hud.arrowsLeft}`}
          </span>
          <span className="badge badge-score">
            R{hud.round}/4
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
        data-tour="archery-canvas"
        style={{
          width: `min(calc(100vw - 12px), calc((100dvh - 128px) * ${ARCHERY_WIDTH / ARCHERY_HEIGHT}))`,
          aspectRatio: `${ARCHERY_WIDTH} / ${ARCHERY_HEIGHT}`,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (!canvasRef.current) return;
            engineRef.current?.handlePointerDown(e.clientX, e.clientY, canvasRef.current.getBoundingClientRect());
          }}
          onPointerMove={(e) => {
            if (!canvasRef.current) return;
            engineRef.current?.handlePointerMove(e.clientX, e.clientY, canvasRef.current.getBoundingClientRect());
          }}
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            touchAction: 'none',
            cursor: 'grab',
          }}
        />

        {hud.status === 'gameover' && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(20, 14, 10, 0.82)', backdropFilter: 'blur(4px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textAlign: 'center', color: '#FFFBF2', zIndex: 30 }}>
            <h2 style={{ fontSize: '1.9rem', marginBottom: '0.35rem' }}>
              {state.lang === 'id' ? 'Panahan Selesai!' : 'Archery Complete!'}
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

      {/* Floating Bottom Power & Hint Pill */}
      <div
        style={{
          position: 'absolute',
          bottom: 'max(10px, env(safe-area-inset-bottom))',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
          maxWidth: 'calc(100vw - 20px)',
          padding: '0.4rem 0.85rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid rgba(217, 164, 65, 0.45)',
          background: 'rgba(28, 20, 15, 0.9)',
          backdropFilter: 'blur(6px)',
          boxShadow: '0 6px 20px rgba(20, 14, 10, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: '0.65rem',
          color: '#FFFBF2',
          fontSize: 'clamp(0.75rem, 2.5vw, 0.86rem)',
          fontWeight: 600,
          pointerEvents: 'none',
          textAlign: 'center',
        }}
      >
        <span>
          {state.lang === 'id'
            ? 'Tarik mundur untuk bidik & atur tenaga, lalu lepas!'
            : 'Pull back to aim & draw bow, then release!'}
        </span>
        <span className="font-mono-num" style={{ fontWeight: 800, color: '#EAB344' }}>
          POWER {hud.powerPct}%
        </span>
      </div>

      <SpotlightTour
        active={!state.seenGameTours['prairie-archery']}
        lang={state.lang}
        onFinish={() => completeGameTour('prairie-archery')}
        steps={
          (state.lang === 'id'
            ? [
                {
                  selector: '[data-tour="archery-canvas"]',
                  section: 'Prairie Archery',
                  title: '1. Tarik Busur & Bidik Angin',
                  desc: 'Tekan & tarik mundur untuk mengatur sudut dan tenaga. Perhatikan bendera angin! Tiap 2 panah target makin jauh.',
                  gesture: 'drag',
                },
                {
                  selector: '[data-tour="archery-hud"]',
                  section: 'Prairie Archery',
                  title: '2. Balon Bonus (+1 Panah)',
                  desc: 'Tembak balon yang melintas untuk +50 poin dan tambahan +1 anak panah!',
                  gesture: 'tap',
                },
              ]
            : [
                {
                  selector: '[data-tour="archery-canvas"]',
                  section: 'Prairie Archery',
                  title: '1. Draw Bow & Read the Wind',
                  desc: 'Press & pull back to set angle and tension. Watch the wind flag! Every 2 arrows the target moves farther.',
                  gesture: 'drag',
                },
                {
                  selector: '[data-tour="archery-hud"]',
                  section: 'Prairie Archery',
                  title: '2. Bonus Balloons (+1 Arrow)',
                  desc: 'Pop floating balloons for +50 pts and +1 extra arrow!',
                  gesture: 'tap',
                },
              ]) satisfies TourStep[]
        }
      />
    </SaloonCrowdStage>
  );
}
