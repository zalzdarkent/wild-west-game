import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowLeft, Check, Gamepad2, Palette, Play, Sparkles, Star } from 'lucide-react';
import { VISIBLE_GAMES, getGameById, type GameId } from '../data/games';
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

const RARITY_COLOR: Record<SkinDefinition['rarity'] | 'game', string> = {
  common: '#8C7B70',
  rare: '#5A7D5B',
  epic: '#C85A32',
  legendary: '#D99B26',
  game: '#D99B26',
};

const SPARK_COUNT = 12;

export function GachaView({ onBack, onOpenTopUp, onOpenGameLobby }: GachaViewProps) {
  const { state, t, spinGameGacha, spinSkinGacha, equipSkin } = useAppStore();
  const [spinning, setSpinning] = useState(false);
  const [capsuleColor, setCapsuleColor] = useState<string>('#C85A32');
  const [reveal, setReveal] = useState<RevealPayload | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const machineRef = useRef<HTMLDivElement>(null);
  const glowRingRef = useRef<HTMLDivElement>(null);
  const capsuleWrapRef = useRef<HTMLDivElement>(null);
  const capsuleTopRef = useRef<HTMLDivElement>(null);
  const capsuleBotRef = useRef<HTMLDivElement>(null);
  const revealCardRef = useRef<HTMLDivElement>(null);
  const equipBtnRef = useRef<HTMLButtonElement>(null);
  const sparksRef = useRef<HTMLDivElement>(null);

  const { contextSafe } = useGSAP({ scope: rootRef });

  const lockedGamesCount = VISIBLE_GAMES.filter((g) => g.isFullPlayable && !state.unlockedGameIds.includes(g.id)).length;

  const playCapsuleTimeline = contextSafe((payload: RevealPayload) => {
    const color = RARITY_COLOR[payload.kind === 'game' ? 'game' : payload.skin.rarity];
    setCapsuleColor(color);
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

    // Reset pieces cleanly before spin
    tl.set([capsuleTopRef.current, capsuleBotRef.current], {
      y: 0,
      x: 0,
      rotation: 0,
      opacity: 1,
    });
    tl.set(glowRingRef.current, { scale: 0.3, opacity: 0 });
    tl.set(capsuleWrapRef.current, { y: -110, x: 0, rotation: 0, scale: 0.45, scaleX: 1, scaleY: 1, opacity: 0 });

    // 1. Machine crank & escalating shake anticipation
    tl.addLabel('crank', 0)
      .to(
        machineRef.current,
        {
          keyframes: [
            { y: 3, scaleY: 0.94, scaleX: 1.05, duration: 0.1 },
            { x: -6, rotation: -3, y: 0, scaleY: 1, scaleX: 1, duration: 0.08 },
            { x: 6, rotation: 3, duration: 0.08 },
            { x: -8, rotation: -4, duration: 0.07 },
            { x: 8, rotation: 4, duration: 0.07 },
            { x: -5, rotation: -2, duration: 0.07 },
            { x: 5, rotation: 2, duration: 0.07 },
            { x: 0, rotation: 0, duration: 0.08 },
          ],
        },
        'crank'
      )
      .to(
        glowRingRef.current,
        { scale: 1.1, opacity: 0.42, duration: 0.45, ease: 'power2.out' },
        'crank+=0.15'
      );

    // 2. Capsule pops out & bounces with squash-and-stretch + wobble suspense
    tl.addLabel('drop', 'crank+=0.58')
      .call(() => sfx.capsuleDrop(), [], 'drop')
      .to(
        capsuleWrapRef.current,
        { y: 8, scale: 1, opacity: 1, duration: 0.48, ease: 'bounce.out' },
        'drop'
      )
      .to(
        capsuleWrapRef.current,
        { scaleX: 1.14, scaleY: 0.86, duration: 0.09, yoyo: true, repeat: 1 },
        'drop+=0.34'
      )
      .to(
        capsuleWrapRef.current,
        {
          keyframes: [
            { rotation: -14, duration: 0.09 },
            { rotation: 14, duration: 0.09 },
            { rotation: -9, duration: 0.08 },
            { rotation: 9, duration: 0.08 },
            { rotation: 0, scale: 1.16, duration: 0.12 },
          ],
        },
        'drop+=0.52'
      );

    // 3. Shockwave burst + confetti sparks + capsule cracks open
    tl.addLabel('crack', 'drop+=1.0')
      .to(
        glowRingRef.current,
        { scale: 2.25, opacity: 0, duration: 0.48, ease: 'power2.out' },
        'crack'
      )
      .to(
        capsuleTopRef.current,
        { y: -56, x: -16, rotation: -28, opacity: 0, duration: 0.34, ease: 'power2.in' },
        'crack'
      )
      .to(
        capsuleBotRef.current,
        { y: 54, x: 14, rotation: 24, opacity: 0, duration: 0.34, ease: 'power2.in' },
        'crack'
      );

    if (sparksRef.current) {
      const nodes = Array.from(sparksRef.current.children);
      nodes.forEach((node, idx) => {
        const angle = (Math.PI * 2 * idx) / nodes.length;
        const dist = 78 + (idx % 2) * 34;
        tl.fromTo(
          node,
          { x: 0, y: 0, scale: 0.4, opacity: 1 },
          {
            x: Math.cos(angle) * dist,
            y: Math.sin(angle) * dist,
            scale: 1.15,
            opacity: 0,
            duration: 0.56,
            ease: 'power3.out',
          },
          'crack'
        );
      });
    }

    // 4. Reveal prize card
    tl.addLabel('reveal', 'crack+=0.2')
      .call(
        () => {
          setReveal(payload);
          sfx.capsuleReveal(payload.kind === 'game' ? 'game' : payload.skin.rarity);
        },
        [],
        'reveal'
      )
      .set(capsuleWrapRef.current, { opacity: 0, scale: 0.5 });
  });

  useGSAP(
    () => {
      if (!reveal || !revealCardRef.current) return;
      gsap.fromTo(
        revealCardRef.current,
        { scale: 0.65, y: 20, opacity: 0 },
        { scale: 1, y: 0, opacity: 1, duration: 0.46, ease: 'back.out(1.7)' }
      );
    },
    { scope: rootRef, dependencies: [reveal] }
  );

  const handleEquipClick = contextSafe((gameId: GameId, skinId: string) => {
    sfx.coinTopUp();
    equipSkin(gameId, skinId);
    if (equipBtnRef.current) {
      gsap.fromTo(
        equipBtnRef.current,
        { scale: 0.9 },
        { scale: 1, duration: 0.28, ease: 'back.out(2)' }
      );
    }
  });

  const handleSpinGame = () => {
    if (spinning) return;
    const res = spinGameGacha();
    if (!res.ok) {
      sfx.error();
      setNotice(res.reason === 'insufficient_stars' ? t.notEnoughStars : t.allGamesUnlocked);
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

  const isRevealSkinEquipped =
    reveal?.kind === 'skin' && state.equippedSkins[reveal.skin.gameId] === reveal.skin.id;

  return (
    <div ref={rootRef} className="container main-content">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.25rem',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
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

        {lockedGamesCount > 0 && (
          <div className="font-mono-num" style={{ fontWeight: 700, color: 'var(--ink-secondary)' }}>
            {state.lang === 'id'
              ? `Game Terkunci Tersisa: ${lockedGamesCount}`
              : `Locked Games Remaining: ${lockedGamesCount}`}
          </div>
        )}
      </div>

      {/* Stage Area for Capsule Animation */}
      <div
        className="coaster-surface"
        style={{
          padding: '2rem 1.5rem',
          marginBottom: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          minHeight: 270,
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Expanding Rarity Shockwave Ring */}
        <div
          ref={glowRingRef}
          aria-hidden="true"
          style={{
            position: 'absolute',
            width: 140,
            height: 140,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${capsuleColor}88 0%, transparent 70%)`,
            border: `3px solid ${capsuleColor}`,
            opacity: 0,
            pointerEvents: 'none',
            willChange: 'transform, opacity',
          }}
        />

        {/* Radial Confetti Sparks */}
        <div
          ref={sparksRef}
          aria-hidden="true"
          style={{
            position: 'absolute',
            width: 0,
            height: 0,
            pointerEvents: 'none',
          }}
        >
          {Array.from({ length: SPARK_COUNT }).map((_, i) => (
            <span
              key={i}
              style={{
                position: 'absolute',
                left: -5,
                top: -5,
                width: 10,
                height: 10,
                borderRadius: i % 2 === 0 ? '50%' : '2px',
                background: i % 3 === 0 ? '#EAB344' : i % 3 === 1 ? capsuleColor : '#FFFBF2',
                opacity: 0,
                willChange: 'transform, opacity',
              }}
            />
          ))}
        </div>

        <div ref={machineRef} style={{ width: 104, height: 114, willChange: 'transform' }}>
          <GachaMachineArt />
        </div>

        {spinning && (
          <div
            style={{
              marginTop: '0.65rem',
              fontSize: '0.88rem',
              fontWeight: 700,
              color: 'var(--accent-star)',
              letterSpacing: '0.03em',
            }}
          >
            {state.lang === 'id' ? 'Memutar kapsul...' : 'Spinning capsule...'}
          </div>
        )}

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
              width: 82,
              height: 41,
              borderRadius: '82px 82px 0 0',
              background: capsuleColor,
              border: '3px solid var(--bar-roast)',
              borderBottom: '1.5px solid var(--bar-roast)',
              boxShadow: 'inset -6px 6px 0 rgba(255,255,255,0.22)',
            }}
          />
          <div
            ref={capsuleBotRef}
            style={{
              width: 82,
              height: 41,
              borderRadius: '0 0 82px 82px',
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
              padding: '1.05rem 1.25rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-elevated)',
              border: `2.5px solid ${RARITY_COLOR[reveal.kind === 'game' ? 'game' : reveal.skin.rarity]}`,
              boxShadow: '0 10px 28px rgba(0,0,0,0.24)',
              maxWidth: 440,
              width: '100%',
              position: 'relative',
              zIndex: 2,
            }}
          >
            {reveal.kind === 'game' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', textAlign: 'left' }}>
                <div
                  style={{
                    width: 96,
                    aspectRatio: '4 / 3',
                    borderRadius: 10,
                    overflow: 'hidden',
                    flexShrink: 0,
                    border: '1.5px solid var(--border-coaster)',
                  }}
                >
                  <GameArtwork gameId={reveal.gameId} alt={getGameById(reveal.gameId).title} />
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      color: 'var(--accent-secondary)',
                      textTransform: 'uppercase',
                    }}
                  >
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
                    <Play size={14} />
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
                    <div
                      style={{
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        color: 'var(--accent-star)',
                        marginTop: '0.25rem',
                      }}
                    >
                      {t.duplicateRefund} (+{GACHA_DUPLICATE_REFUND}★)
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.55rem', flexWrap: 'wrap' }}>
                      <button
                        ref={equipBtnRef}
                        type="button"
                        disabled={isRevealSkinEquipped}
                        className={isRevealSkinEquipped ? 'btn btn-secondary' : 'btn btn-primary'}
                        style={{
                          minHeight: 36,
                          padding: '0.3rem 0.85rem',
                          fontSize: '0.84rem',
                          opacity: isRevealSkinEquipped ? 1 : undefined,
                        }}
                        onClick={() => handleEquipClick(reveal.skin.gameId, reveal.skin.id)}
                      >
                        <Check size={15} />
                        {isRevealSkinEquipped ? t.equipped : t.equip}
                      </button>

                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ minHeight: 36, padding: '0.3rem 0.8rem', fontSize: '0.84rem' }}
                        onClick={() => {
                          sfx.tap();
                          onOpenGameLobby(reveal.skin.gameId);
                        }}
                      >
                        <Play size={13} />
                        {state.lang === 'id' ? 'Coba Game' : 'Open Game'}
                      </button>
                    </div>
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
        <div
          className="coaster-surface"
          style={{ padding: '1.4rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="badge badge-players">
              <Gamepad2 size={14} />
              No Duplicates
            </span>
            <span
              className="font-mono-num"
              style={{
                fontWeight: 800,
                color: 'var(--accent-star)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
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

        <div
          className="coaster-surface"
          style={{ padding: '1.4rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="badge badge-lock">
              <Palette size={14} />
              Common – Legendary
            </span>
            <span
              className="font-mono-num"
              style={{
                fontWeight: 800,
                color: 'var(--accent-star)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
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
