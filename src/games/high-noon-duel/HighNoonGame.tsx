import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, RotateCcw, Zap } from 'lucide-react';
import type { Difficulty } from '../../data/games';
import { useAppStore } from '../../store/AppStore';
import { preloadQuickDrawSfx, sfx } from '../../audio/sfx';
import { SaloonCrowdStage } from '../../components/SaloonCrowdStage';
import { SpotlightTour, type TourStep } from '../../components/SpotlightTour';
import {
  DUEL_ARENAS,
  getUnlockedArenaLevel,
  saveUnlockedArenaLevel,
} from './arenas';
import {
  DUEL_HEIGHT,
  DUEL_WIDTH,
  HighNoonEngine,
  type HighNoonHudState,
} from './HighNoonEngine';

interface HighNoonGameProps {
  mode: '1P' | '2P';
  difficulty: Difficulty;
  onExit: () => void;
}

export function HighNoonGame({ mode, difficulty, onExit }: HighNoonGameProps) {
  const { state, getEquippedSkin, recordGameResult, completeGameTour } = useAppStore();
  const skin = getEquippedSkin('high-noon-duel');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<HighNoonEngine | null>(null);
  const recordedRef = useRef(false);

  const [unlockedLevel, setUnlockedLevel] = useState<number>(() => getUnlockedArenaLevel());
  const [arenaId, setArenaId] = useState<number>(1);
  const [newlyUnlockedArena, setNewlyUnlockedArena] = useState<number | null>(null);

  const currentArena = DUEL_ARENAS.find((a) => a.id === arenaId) ?? DUEL_ARENAS[0];

  const [hud, setHud] = useState<HighNoonHudState>({
    arenaId: 1,
    arenaName: currentArena.name,
    rivalName: mode === '1P' ? currentArena.rivalName : 'Player 2',
    phase: 'staredown',
    round: 1,
    p1Wins: 0,
    p2Wins: 0,
    p1Hp: 100,
    p2Hp: 100,
    p1Ammo: 6,
    p2Ammo: 6,
    p1Reloading: false,
    p1DeadEye: 30,
    p1DeadEyeActive: false,
    p1RollReady: true,
    bannerText: 'STEADY...',
    winner: 0,
    score: 0,
    crowdEvent: null,
  });

  useEffect(() => {
    if (!canvasRef.current) return;
    recordedRef.current = false;
    setNewlyUnlockedArena(null);
    preloadQuickDrawSfx();

    const engine = new HighNoonEngine(
      canvasRef.current,
      mode,
      difficulty,
      skin,
      arenaId,
      (next) => {
        setHud(next);
        if (next.phase === 'gameover' && !recordedRef.current) {
          recordedRef.current = true;
          recordGameResult('high-noon-duel', next.score);
          if (mode === '1P' && next.winner === 1 && next.arenaId < DUEL_ARENAS.length) {
            const nextLevel = next.arenaId + 1;
            setUnlockedLevel((prev) => {
              if (nextLevel > prev) {
                setNewlyUnlockedArena(nextLevel);
                return saveUnlockedArenaLevel(nextLevel);
              }
              return prev;
            });
          }
        }
      }
    );
    engineRef.current = engine;
    engine.start();

    const onKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      engine.handleKeyDown(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => engine.handleKeyUp(e.code);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      engine.stop();
      engineRef.current = null;
    };
  }, [mode, difficulty, skin, arenaId, recordGameResult]);

  const handleRestart = () => {
    sfx.tap();
    recordedRef.current = false;
    setNewlyUnlockedArena(null);
    engineRef.current?.resetMatch();
  };

  const handleNextArena = () => {
    const nextId = arenaId + 1;
    if (nextId > DUEL_ARENAS.length) return;
    sfx.tabSwitch();
    setArenaId(nextId);
  };

  const nextArenaObj = DUEL_ARENAS.find((a) => a.id === arenaId + 1);

  return (
    <SaloonCrowdStage
      bgUrl={`/assets/ingame/high-noon-duel/${currentArena.bgFile}`}
      fallbackBgUrl={currentArena.fallbackBgUrl}
      bgFilter={currentArena.bgFilter}
      event={hud.crowdEvent}
      lang={state.lang}
      crowdMode="prairie"
    >
      {/* Top Combat HUD + Arena Ladder Selector */}
      <div
        style={{
          position: 'absolute',
          top: 'max(8px, env(safe-area-inset-top))',
          left: 10,
          right: 10,
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.4rem',
          pointerEvents: 'none',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onExit}
            style={{
              pointerEvents: 'auto',
              minHeight: 36,
              padding: '0.3rem 0.7rem',
              fontSize: '0.8rem',
              background: 'rgba(28, 20, 15, 0.9)',
              color: '#FFFBF2',
              borderColor: 'rgba(217, 164, 65, 0.45)',
            }}
          >
            <ArrowLeft size={16} />
            {state.lang === 'id' ? 'Lobi' : 'Lobby'}
          </button>

          {/* Current Stage Indicator (advances automatically via Play Next after victory) */}
          <div
            data-tour="duel-arenas"
            className="font-western"
            style={{
              background: 'rgba(28, 20, 15, 0.88)',
              padding: '0.35rem 0.9rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid rgba(217, 164, 65, 0.45)',
              color: '#F5D37E',
              fontSize: 'clamp(0.78rem, 2.2vw, 0.95rem)',
              letterSpacing: '0.04em',
            }}
          >
            {`STAGE ${currentArena.id}/${DUEL_ARENAS.length} • ${currentArena.name[state.lang]}`}
          </div>

          <button
            type="button"
            className="btn btn-outline"
            onClick={handleRestart}
            aria-label="Restart"
            style={{
              pointerEvents: 'auto',
              minHeight: 36,
              padding: '0.3rem 0.65rem',
              background: 'rgba(28, 20, 15, 0.9)',
              color: '#FFFBF2',
              borderColor: 'rgba(217, 164, 65, 0.45)',
            }}
          >
            <RotateCcw size={16} />
          </button>
        </div>

        {/* Dual Health & Dead-Eye Bars */}
        <div
          data-tour="duel-hud"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'center',
            gap: '0.6rem',
            maxWidth: 760,
            width: '100%',
            margin: '0 auto',
            background: 'rgba(24, 16, 11, 0.86)',
            border: '1px solid rgba(217, 164, 65, 0.45)',
            borderRadius: 'var(--radius-md)',
            padding: '0.35rem 0.65rem',
            color: '#FFFBF2',
          }}
        >
          {/* P1 Bar */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 700, marginBottom: 3 }}>
              <span>P1 ({hud.p1Wins}/2)</span>
              <span className="font-mono-num" style={{ color: '#EAB344' }}>
                {hud.p1Reloading ? 'RELOAD' : `• ${hud.p1Ammo}/6`}
              </span>
            </div>
            <div style={{ height: 8, background: '#3A261B', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ width: `${hud.p1Hp}%`, height: '100%', background: 'linear-gradient(90deg, #C13B30, #E8734A)', transition: 'width 0.15s ease' }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 3 }}>
              <Zap size={11} color={hud.p1DeadEye >= 50 ? '#EAB344' : '#8C7A6B'} />
              <div style={{ flex: 1, height: 4, background: '#2A1D15', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ width: `${hud.p1DeadEye}%`, height: '100%', background: hud.p1DeadEye >= 50 ? '#EAB344' : '#8C7A6B' }} />
              </div>
            </div>
          </div>

          {/* Center Round Badge */}
          <div className="font-western" style={{ textAlign: 'center', fontSize: '0.88rem', color: '#EAB344', padding: '0 0.25rem' }}>
            R{hud.round}
          </div>

          {/* P2 / Rival Bar */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 700, marginBottom: 3 }}>
              <span className="font-mono-num" style={{ color: '#B9A084' }}>
                {`${hud.p2Ammo}/6`}
              </span>
              <span>{`${hud.rivalName} (${hud.p2Wins}/2)`}</span>
            </div>
            <div style={{ height: 8, background: '#3A261B', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ width: `${hud.p2Hp}%`, height: '100%', marginLeft: 'auto', background: 'linear-gradient(90deg, #6E9466, #9EC495)', transition: 'width 0.15s ease' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Seamless Borderless Contain-Fit 16:9 Stage (blends directly onto full-bleed watercolor backdrop) */}
      <div
        data-tour="duel-canvas"
        style={{
          width: `min(calc(100vw - 12px), calc((100dvh - 156px) * ${DUEL_WIDTH / DUEL_HEIGHT}))`,
          aspectRatio: `${DUEL_WIDTH} / ${DUEL_HEIGHT}`,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <canvas
          ref={canvasRef}
          onContextMenu={(e) => e.preventDefault()}
          onPointerMove={(e) => {
            if (!canvasRef.current) return;
            engineRef.current?.handlePointerMove(e.clientX, e.clientY, canvasRef.current.getBoundingClientRect());
          }}
          onPointerDown={(e) => {
            if (!canvasRef.current) return;
            engineRef.current?.handlePointerDown(e.clientX, e.clientY, canvasRef.current.getBoundingClientRect(), e.button);
          }}
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            touchAction: 'none',
            cursor: 'crosshair',
          }}
        />

        {/* Screen-reader live region for duel cues (ga-accessibility) */}
        <div
          aria-live="polite"
          style={{
            position: 'absolute',
            width: 1,
            height: 1,
            overflow: 'hidden',
            clip: 'rect(0 0 0 0)',
          }}
        >
          {hud.bannerText}
        </div>

        {/* Center Staredown / DRAW! Dramatic Text Overlay (no box/bars) */}
        {hud.bannerText && hud.phase !== 'gameover' && (
          <div
            className="font-western"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
              fontSize: hud.bannerText === 'DRAW!' ? 'clamp(2.8rem, 8vw, 5.2rem)' : 'clamp(1.6rem, 4.2vw, 2.7rem)',
              color: hud.bannerText === 'DRAW!' ? '#F5D37E' : '#FFFBF2',
              textShadow:
                hud.bannerText === 'DRAW!'
                  ? '0 0 28px rgba(234, 179, 68, 0.85), 0 6px 20px rgba(0, 0, 0, 0.9)'
                  : '0 4px 18px rgba(0, 0, 0, 0.88)',
              letterSpacing: hud.bannerText === 'DRAW!' ? '0.1em' : '0.07em',
              transform: hud.bannerText === 'DRAW!' ? 'scale(1.06)' : 'scale(1)',
              transition: 'transform 0.15s ease',
            }}
          >
            {hud.bannerText}
          </div>
        )}

        {/* Full-Viewport Dead-Eye Golden Tint (zero canvas box edge) */}
        {hud.p1DeadEyeActive && (
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 6,
              pointerEvents: 'none',
              background:
                'radial-gradient(circle at center, rgba(234, 179, 68, 0.08) 40%, rgba(160, 92, 18, 0.34) 100%)',
            }}
          />
        )}

        {/* Full-Viewport Match End Overlay (no floating rectangle box) */}
        {hud.phase === 'gameover' && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(18, 11, 7, 0.82)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.25rem',
              textAlign: 'center',
              color: '#FFFBF2',
              zIndex: 30,
            }}
          >
            <h2 className="font-western" style={{ fontSize: 'clamp(1.5rem, 4vw, 2.2rem)', color: hud.winner === 1 ? '#EAB344' : '#E05A5A', marginBottom: '0.35rem' }}>
              {hud.winner === 1
                ? state.lang === 'id'
                  ? 'Duel Dimenangkan!'
                  : 'Duel Won!'
                : state.lang === 'id'
                  ? 'Kamu Kalah Duel!'
                  : 'Defeated!'}
            </h2>
            <p className="font-mono-num" style={{ margin: '0 0 0.5rem', fontSize: '1.1rem', color: '#F4E7CF' }}>
              {`${hud.score} pts • ${hud.p1Wins} - ${hud.p2Wins}`}
            </p>
            {newlyUnlockedArena && nextArenaObj && (
              <p style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: '#85E89D', fontWeight: 700 }}>
                {state.lang === 'id'
                  ? `Arena Baru Terbuka: ${nextArenaObj.name.id}!`
                  : `New Arena Unlocked: ${nextArenaObj.name.en}!`}
              </p>
            )}
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              {hud.winner === 1 && nextArenaObj && nextArenaObj.id <= unlockedLevel && (
                <button type="button" className="btn btn-gold" onClick={handleNextArena}>
                  {state.lang === 'id' ? `Play Next: ${nextArenaObj.name.id}` : `Play Next: ${nextArenaObj.name.en}`}
                  <ChevronRight size={17} />
                </button>
              )}
              <button type="button" className="btn btn-primary" onClick={handleRestart}>
                <RotateCcw size={16} />
                {state.lang === 'id' ? 'Main Lagi' : 'Play Again'}
              </button>
              <button type="button" className="btn btn-outline" onClick={onExit}>
                {state.lang === 'id' ? 'Lobi' : 'Lobby'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Controls Legend + Touch Buttons */}
      <div
        style={{
          position: 'absolute',
          bottom: 'max(8px, env(safe-area-inset-bottom))',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
          maxWidth: 'calc(100vw - 16px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: '0.4rem',
          padding: '0.35rem 0.65rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid rgba(217, 164, 65, 0.45)',
          background: 'rgba(24, 16, 11, 0.9)',
          color: '#FFFBF2',
          fontSize: '0.76rem',
        }}
      >
        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-outline"
            style={{ minHeight: 32, padding: '0.2rem 0.6rem', fontSize: '0.75rem' }}
            onPointerDown={() => engineRef.current?.setVirtualInput('left', true)}
            onPointerUp={() => engineRef.current?.setVirtualInput('left', false)}
            onPointerLeave={() => engineRef.current?.setVirtualInput('left', false)}
          >
            ← A
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ minHeight: 32, padding: '0.2rem 0.6rem', fontSize: '0.75rem' }}
            onPointerDown={() => engineRef.current?.setVirtualInput('right', true)}
            onPointerUp={() => engineRef.current?.setVirtualInput('right', false)}
            onPointerLeave={() => engineRef.current?.setVirtualInput('right', false)}
          >
            D →
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ minHeight: 32, padding: '0.2rem 0.55rem', fontSize: '0.75rem' }}
            onPointerDown={() => engineRef.current?.setVirtualInput('crouch', true)}
            onPointerUp={() => engineRef.current?.setVirtualInput('crouch', false)}
            onPointerLeave={() => engineRef.current?.setVirtualInput('crouch', false)}
          >
            S {state.lang === 'id' ? 'Tunduk' : 'Crouch'}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ minHeight: 32, padding: '0.2rem 0.55rem', fontSize: '0.75rem' }}
            onClick={() => engineRef.current?.triggerVirtualAction('jump')}
          >
            W {state.lang === 'id' ? 'Lompat' : 'Jump'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!hud.p1RollReady}
            style={{ minHeight: 32, padding: '0.2rem 0.6rem', fontSize: '0.75rem' }}
            onClick={() => engineRef.current?.triggerVirtualAction('roll')}
          >
            Shift Roll
          </button>
          <button
            type="button"
            className="btn btn-gold"
            disabled={hud.p1DeadEye < 50 || hud.p1DeadEyeActive}
            style={{ minHeight: 32, padding: '0.2rem 0.6rem', fontSize: '0.75rem' }}
            onClick={() => engineRef.current?.triggerVirtualAction('deadEye')}
          >
            E Dead-Eye
          </button>
          <button
            type="button"
            className="btn btn-outline"
            disabled={hud.p1Reloading || hud.p1Ammo === 6}
            style={{ minHeight: 32, padding: '0.2rem 0.55rem', fontSize: '0.75rem' }}
            onClick={() => engineRef.current?.triggerVirtualAction('reload')}
          >
            R Reload
          </button>
        </div>
      </div>

      <SpotlightTour
        active={!state.seenGameTours['high-noon-duel']}
        lang={state.lang}
        onFinish={() => completeGameTour('high-noon-duel')}
        steps={
          (state.lang === 'id'
            ? [
                {
                  selector: '[data-tour="duel-canvas"]',
                  section: 'High Noon Duel',
                  title: '1. Tunggu DRAW! lalu Adu Tembak',
                  desc: 'Jangan tembak sebelum lonceng DRAW! berbunyi. Setelah DRAW!, gerak pakai WASD, Shift untuk Roll menghindar, klik Mouse untuk menembak, dan E untuk Dead-Eye slow-motion!',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="duel-arenas"]',
                  section: 'High Noon Duel',
                  title: '2. Buka 4 Arena Duel',
                  desc: 'Kalahkan lawan di tiap arena (Best of 3) untuk membuka arena berikutnya hingga bos terakhir!',
                  gesture: 'tap',
                },
              ]
            : [
                {
                  selector: '[data-tour="duel-canvas"]',
                  section: 'High Noon Duel',
                  title: '1. Wait for DRAW! then Fight',
                  desc: 'Hold fire until DRAW! rings. Move with WASD, Shift to dodge-roll through bullets, Click to aim & shoot, and E for Dead-Eye slow-motion!',
                  gesture: 'tap',
                },
                {
                  selector: '[data-tour="duel-arenas"]',
                  section: 'High Noon Duel',
                  title: '2. Unlock 4 Duel Arenas',
                  desc: 'Defeat each arena rival (Best of 3) to unlock the next frontier showdown!',
                  gesture: 'tap',
                },
              ]) satisfies TourStep[]
        }
      />
    </SaloonCrowdStage>
  );
}

