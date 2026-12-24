import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Trophy, Wind } from 'lucide-react';
import type { Difficulty } from '../../data/games';
import { useAppStore } from '../../store/AppStore';
import { sfx } from '../../audio/sfx';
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
    wind: 0,
    powerPct: 0,
    status: 'playing',
    lastHit: '',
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
    <div className="container main-content" style={{ maxWidth: 820 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-outline" onClick={onExit}>
          <ArrowLeft size={18} />
          {state.lang === 'id' ? 'Lobi' : 'Lobby'}
        </button>

        <div data-tour="archery-hud" className="font-mono-num" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontWeight: 700, flexWrap: 'wrap' }}>
          <span className="badge badge-lock">
            <Trophy size={13} /> {hud.score}
          </span>
          <span className="badge badge-players">
            <Wind size={13} /> {hud.wind > 0 ? `→ ${hud.wind}` : hud.wind < 0 ? `← ${Math.abs(hud.wind)}` : '0'}
          </span>
          <span className="badge badge-score">
            {state.lang === 'id' ? `Panah: ${hud.arrowsLeft}` : `Arrows: ${hud.arrowsLeft}`}
          </span>
        </div>

        <button type="button" className="btn btn-outline" onClick={handleRestart} aria-label="Restart">
          <RotateCcw size={17} />
        </button>
      </div>

      <div className="coaster-surface" data-tour="archery-canvas" style={{ padding: '0.75rem', position: 'relative', overflow: 'hidden' }}>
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
            maxWidth: ARCHERY_WIDTH,
            aspectRatio: `${ARCHERY_WIDTH} / ${ARCHERY_HEIGHT}`,
            display: 'block',
            margin: '0 auto',
            borderRadius: 12,
            touchAction: 'none',
            cursor: 'grab',
          }}
        />

        {hud.status === 'gameover' && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(20, 14, 10, 0.82)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textAlign: 'center', color: '#FFFBF2' }}>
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

      <div className="coaster-surface" style={{ marginTop: '0.75rem', padding: '0.65rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
          {state.lang === 'id'
            ? 'Tekan & tarik mundur untuk mengatur sudut + tenaga busur, lalu lepas!'
            : 'Press & pull back to adjust bow angle and tension, then release!'}
        </span>
        <span className="font-mono-num" style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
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
                  title: '1. Tarik Tali Busur & Bidik',
                  desc: 'Tekan & tarik mundur di layar untuk mengatur sudut serta kekuatan. Lepas untuk melesatkan anak panah!',
                  gesture: 'drag',
                },
                {
                  selector: '[data-tour="archery-hud"]',
                  section: 'Prairie Archery',
                  title: '2. Cek Arah Angin & Sisa Panah',
                  desc: 'Angin padang rumput berubah setiap tembakan dan akan membelokkan lintasan anak panah.',
                  gesture: 'tap',
                },
              ]
            : [
                {
                  selector: '[data-tour="archery-canvas"]',
                  section: 'Prairie Archery',
                  title: '1. Draw the Bow & Aim',
                  desc: 'Press and pull back to control angle and draw power. Release to loose your arrow!',
                  gesture: 'drag',
                },
                {
                  selector: '[data-tour="archery-hud"]',
                  section: 'Prairie Archery',
                  title: '2. Watch the Wind & Arrows',
                  desc: 'Prairie wind shifts every shot and curves your arrow mid-flight.',
                  gesture: 'tap',
                },
              ]) satisfies TourStep[]
        }
      />
    </div>
  );
}
