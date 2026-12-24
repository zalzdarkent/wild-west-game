import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowLeft, CheckCircle2, Gamepad2, Palette, Sparkles, Star } from 'lucide-react';
import { GAMES, getGameById, type GameId } from '../data/games';
import { GACHA_DUPLICATE_REFUND, GACHA_GAME_COST, GACHA_SKIN_COST } from '../data/pricing';
import type { SkinDefinition } from '../data/skins';
import { GameArtwork } from '../assets/svg/GameArtwork';
import { GachaMachineArt } from '../assets/svg/CafeProps';
import { useAppStore } from '../store/AppStore';
import { sfx } from '../audio/sfx';

interface GachaViewProps {
  onBack: () => void;
  onOpenTopUp: () => void;
  onOpenGameLobby: (gameId: GameId) => void;
}

type RevealPayload =
  | { kind: 'game'; gameId: GameId }
  | { kind: 'skin'; skin: SkinDefinition; isDuplicate: boolean };

const RARITY_COLOR: Record<SkinDefinition['rarity'], string> = {
  common: 'var(--rarity-common)',
  rare: 'var(--rarity-rare)',
  epic: 'var(--rarity-epic)',
  legendary: 'var(--rarity-legendary)',
};

export function GachaView({ onBack, onOpenTopUp, onOpenGameLobby }: GachaViewProps) {
  const { state, t, spinGameGacha, spinSkinGacha, equipSkin } = useAppStore();
  const [spinning, setSpinning] = useState(false);
  const [reveal, setReveal] = useState<RevealPayload | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const machineRef = useRef<HTMLDivElement>(null);
  const capsuleTopRef = useRef<HTMLDivElement>(null);
  const capsuleBotRef = useRef<HTMLDivElement>(null);
  const capsuleWrapRef = useRef<HTMLDivElement>(null);
  const revealCardRef = useRef<HTMLDivElement>(null);

  const { contextSafe } = useGSAP({ scope: rootRef });

  const lockedGamesCount = GAMES.filter((g) => !state.unlockedGameIds.includes(g.id)).length;

  const playCapsuleTimeline = contextSafe((payload: RevealPayload) => {
    setSpinning(true);
    setReveal(null);
    setNotice(null);
    sfx.gachaCrank();

    const tl = gsap.timeline({
      defaults: { ease: 'power2.out' },
      onComplete: () => {
        setSpinning(false);
      },
    });

    tl.addLabel('crank', 0)
      .to(
        machineRef.current,
        {
          keyframes: [
            { x: -5, rotation: -2, duration: 0.08 },
            { x: 5, rotation: 2, duration: 0.08 },
            { x: -4, rotation: -1.5, duration: 0.08 },
            { x: 4, rotation: 1.5, duration: 0.08 },
            { x: 0, rotation: 0, duration: 0.1 },
          ],
        },
        'crank'
      )
      .addLabel('drop', '+=0.05')
      .call(() => sfx.capsuleDrop(), [], 'drop')
      .fromTo(
        capsuleWrapRef.current,
        { y: -80, scale: 0.5, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'bounce.out' },
        'drop'
      )
      .addLabel('crack', '+=0.15')
      .to(capsuleWrapRef.current, { scale: 1.12, duration: 0.14 }, 'crack')
      .to(
        capsuleTopRef.current,
        { y: -42, rotation: -20, opacity: 0, duration: 0.28, ease: 'power2.in' },
        'crack+=0.12'
      )
      .to(
        capsuleBotRef.current,
        { y: 42, rotation: 16, opacity: 0, duration: 0.28, ease: 'power2.in' },
        'crack+=0.12'
      )
      .addLabel('reveal', 'crack+=0.26')
      .call(
        () => {
          setReveal(payload);
          sfx.capsuleReveal(payload.kind === 'game' ? 'game' : payload.skin.rarity);
        },
        [],
        'reveal'
      )
      .set([capsuleTopRef.current, capsuleBotRef.current], { y: 0, rotation: 0, opacity: 1 })
      .set(capsuleWrapRef.current, { opacity: 0, scale: 0.6 });
  });

  useGSAP(
    () => {
      if (!reveal || !revealCardRef.current) return;
      gsap.fromTo(
        revealCardRef.current,
        { scale: 0.72, y: 18, opacity: 0 },
        { scale: 1, y: 0, opacity: 1, duration: 0.42, ease: 'back.out(1.6)' }
      );
    },
    { scope: rootRef, dependencies: [reveal] }
  );

  const handleSpinGame = () => {
    if (spinning) return;
    const res = spinGameGacha();
    if (!res.ok) {
      sfx.error();
      if (res.reason === 'insufficient_stars') {
        setNotice(t.notEnoughStars);
      } else {
        setNotice(t.allGamesUnlocked);
      }
      return;
    }
    if (res.gameId) {
      playCapsuleTimeline({ kind: 'game', gameId: res.gameId });
    }
  };

  const handleSpinSkin = () => {
    if (spinning) return;
    const res = spinSkinGacha();
    if (!res.ok) {
      sfx.error();
      setNotice(t.notEnoughStars);
      return;
    }
    if (res.skin) {
      playCapsuleTimeline({ kind: 'skin', skin: res.skin, isDuplicate: Boolean(res.isDuplicate) });
    }
  };

  return (
    <div ref={rootRef} className="container main-content">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => {
            sfx.tap();
            onBack();
          }}
        >
          <ArrowLeft size={18} />
          {t.backToHub}
        </button>

        <div className="font-mono-num" style={{ fontWeight: 700, color: 'var(--ink-secondary)' }}>
          {state.lang === 'id'
            ? `Game Terkunci Tersisa: ${lockedGamesCount}`
            : `Locked Games Remaining: ${lockedGamesCount}`}
        </div>
      </div>

      {/* Stage Area for Capsule Animation */}
      <div
        className="coaster-surface"
        style={{
          padding: '1.75rem 1.5rem',
          marginBottom: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          minHeight: 240,
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div ref={machineRef} style={{ width: 96, height: 106, willChange: 'transform' }}>
          <GachaMachineArt />
        </div>

        {/* Animated Capsule Shell */}
        <div
          ref={capsuleWrapRef}
          style={{
            position: 'absolute',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            opacity: 0,
            pointerEvents: 'none',
            willChange: 'transform, opacity',
          }}
        >
          <div
            ref={capsuleTopRef}
            style={{
              width: 72,
              height: 36,
              borderRadius: '72px 72px 0 0',
              background: 'var(--accent-primary)',
              border: '3px solid var(--bar-roast)',
              borderBottom: '1.5px solid var(--bar-roast)',
            }}
          />
          <div
            ref={capsuleBotRef}
            style={{
              width: 72,
              height: 36,
              borderRadius: '0 0 72px 72px',
              background: '#FFFBF2',
              border: '3px solid var(--bar-roast)',
              borderTop: '1.5px solid var(--bar-roast)',
            }}
          />
        </div>

        {/* Reveal Card */}
        {reveal && (
          <div
            ref={revealCardRef}
            style={{
              marginTop: '1rem',
              padding: '1rem 1.25rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-elevated)',
              border: '2px solid var(--accent-star)',
              maxWidth: 420,
              width: '100%',
            }}
          >
            {reveal.kind === 'game' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', textAlign: 'left' }}>
                <div style={{ width: 92, aspectRatio: '4 / 3', borderRadius: 10, overflow: 'hidden', flexShrink: 0, border: '1.5px solid var(--border-coaster)' }}>
                  <GameArtwork gameId={reveal.gameId} alt={getGameById(reveal.gameId).title} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--accent-secondary)', textTransform: 'uppercase' }}>
                    {t.newUnlock}
                  </div>
                  <div className="font-display" style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                    {getGameById(reveal.gameId).title}
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ marginTop: '0.5rem', minHeight: 38, padding: '0.35rem 0.9rem', fontSize: '0.86rem' }}
                    onClick={() => onOpenGameLobby(reveal.gameId)}
                  >
                    {state.lang === 'id' ? 'Buka Lobi Game' : 'Open Game Lobby'}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', textAlign: 'left' }}>
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 14,
                    flexShrink: 0,
                    background: `linear-gradient(135deg, ${reveal.skin.palette.primary}, ${reveal.skin.palette.secondary})`,
                    border: `3px solid ${RARITY_COLOR[reveal.skin.rarity]}`,
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      color: RARITY_COLOR[reveal.skin.rarity],
                      textTransform: 'uppercase',
                    }}
                  >
                    {reveal.skin.rarity} • {getGameById(reveal.skin.gameId).title}
                  </div>
                  <div className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                    {reveal.skin.name[state.lang]}
                  </div>
                  {reveal.isDuplicate ? (
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--accent-star)', marginTop: '0.25rem' }}>
                      {t.duplicateRefund} (+{GACHA_DUPLICATE_REFUND}★)
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ marginTop: '0.5rem', minHeight: 36, padding: '0.3rem 0.85rem', fontSize: '0.84rem' }}
                      onClick={() => {
                        sfx.tap();
                        equipSkin(reveal.skin.gameId, reveal.skin.id);
                      }}
                    >
                      <CheckCircle2 size={15} />
                      {t.equip}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {notice && (
          <div
            style={{
              marginTop: '0.9rem',
              padding: '0.6rem 1rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--danger-soft)',
              color: 'var(--danger)',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.65rem',
            }}
          >
            <span>{notice}</span>
            {state.stars < GACHA_SKIN_COST && (
              <button
                type="button"
                className="btn btn-gold"
                style={{ minHeight: 34, padding: '0.25rem 0.75rem', fontSize: '0.82rem' }}
                onClick={onOpenTopUp}
              >
                {t.topUp}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Two Gacha Machines */}
      <div className="gacha-machines-grid">
        {/* Machine 1: New Game Gacha (5★) */}
        <div className="coaster-surface" style={{ padding: '1.4rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="badge badge-players">
              <Gamepad2 size={14} />
              No Duplicates
            </span>
            <span className="font-mono-num" style={{ fontWeight: 800, color: 'var(--accent-star)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Star size={16} fill="var(--accent-star)" />
              {GACHA_GAME_COST}★
            </span>
          </div>
          <h2 style={{ fontSize: '1.35rem' }}>{t.gachaGameTitle}</h2>
          <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '0.9rem', flex: 1 }}>
            {t.gachaGameDesc}
          </p>
          <button
            type="button"
            className="btn btn-primary"
            disabled={spinning || lockedGamesCount === 0}
            onClick={handleSpinGame}
          >
            <Sparkles size={18} />
            {lockedGamesCount === 0 ? t.allGamesUnlocked : `${t.spinNow} (${GACHA_GAME_COST}★)`}
          </button>
        </div>

        {/* Machine 2: Exclusive Skin Gacha (3★) */}
        <div className="coaster-surface" style={{ padding: '1.4rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="badge badge-lock">
              <Palette size={14} />
              Common – Legendary
            </span>
            <span className="font-mono-num" style={{ fontWeight: 800, color: 'var(--accent-star)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Star size={16} fill="var(--accent-star)" />
              {GACHA_SKIN_COST}★
            </span>
          </div>
          <h2 style={{ fontSize: '1.35rem' }}>{t.gachaSkinTitle}</h2>
          <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '0.9rem', flex: 1 }}>
            {t.gachaSkinDesc}
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={spinning}
            onClick={handleSpinSkin}
          >
            <Sparkles size={18} />
            {`${t.spinNow} (${GACHA_SKIN_COST}★)`}
          </button>
        </div>
      </div>
    </div>
  );
}
