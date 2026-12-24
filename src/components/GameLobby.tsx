import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowLeft, Check, Play, ShoppingBag, Star, Trophy, Users } from 'lucide-react';
import { getGameById, type Difficulty, type GameId } from '../data/games';
import { getSkinsForGame, type SkinRarity } from '../data/skins';
import { GameArtwork } from '../assets/svg/GameArtwork';
import { useAppStore } from '../store/AppStore';
import { sfx } from '../audio/sfx';

type LobbyTab = 'level' | 'mode' | 'shop';

interface GameLobbyProps {
  gameId: GameId;
  onBack: () => void;
  onStartGame: (mode: '1P' | '2P', difficulty: Difficulty) => void;
  onOpenTopUp: () => void;
}

const RARITY_COLOR: Record<SkinRarity, string> = {
  common: 'var(--rarity-common)',
  rare: 'var(--rarity-rare)',
  epic: 'var(--rarity-epic)',
  legendary: 'var(--rarity-legendary)',
};

export function GameLobby({ gameId, onBack, onStartGame, onOpenTopUp }: GameLobbyProps) {
  const { state, t, buySkin, equipSkin, getEquippedSkin } = useAppStore();
  const [tab, setTab] = useState<LobbyTab>('level');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [shopError, setShopError] = useState<string | null>(null);
  const lobbyRef = useRef<HTMLDivElement>(null);

  const game = getGameById(gameId);
  const skins = getSkinsForGame(gameId);
  const equippedSkin = getEquippedSkin(gameId);
  const highScore = state.highScores[gameId] ?? 0;
  const playedCount = state.gamesPlayed[gameId] ?? 0;
  const playerLevel = Math.min(20, 1 + Math.floor(highScore / 250) + Math.floor(playedCount / 3));

  useGSAP(
    () => {
      gsap.from('.lobby-panel-anim', {
        y: 14,
        opacity: 0,
        duration: 0.3,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: lobbyRef, dependencies: [tab] }
  );

  return (
    <div ref={lobbyRef} className="container main-content">
      <div style={{ marginBottom: '1rem' }}>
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
      </div>

      {/* Uniform Lobby Hero */}
      <section className="coaster-surface lobby-hero">
        <div
          style={{
            width: 190,
            aspectRatio: '4 / 3',
            borderRadius: 14,
            overflow: 'hidden',
            border: '2px solid var(--border-coaster)',
            boxShadow: 'var(--shadow-coaster)',
          }}
        >
          <GameArtwork gameId={gameId} alt={game.title} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
              <span className="badge badge-players">{game.category[state.lang]}</span>
              <span className="badge badge-score font-mono-num">
                <Trophy size={12} /> {t.highScore}: {highScore}
              </span>
              <span className="badge badge-lock font-mono-num">
                {t.level} {playerLevel}
              </span>
            </div>
            <h1 style={{ fontSize: 'clamp(1.6rem, 3.2vw, 2.25rem)' }}>{game.title}</h1>
            <p style={{ margin: '0.3rem 0 0', color: 'var(--ink-secondary)', maxWidth: '60ch' }}>
              {game.description[state.lang]}
            </p>
          </div>

          {/* Difficulty Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
              {t.difficulty}:
            </span>
            <div className="filter-group" role="group" aria-label={t.difficulty}>
              {(['easy', 'medium', 'hard'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  className="filter-pill"
                  aria-pressed={difficulty === d}
                  onClick={() => {
                    sfx.tabSwitch();
                    setDifficulty(d);
                  }}
                >
                  {d === 'easy' ? t.easy : d === 'medium' ? t.medium : t.hard}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Play CTAs */}
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                sfx.tap();
                onStartGame('1P', difficulty);
              }}
            >
              <Play size={18} />
              {game.supports2P ? t.play1P : t.play1PSolo}
            </button>

            {game.supports2P && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  sfx.tap();
                  onStartGame('2P', difficulty);
                }}
              >
                <Users size={18} />
                {t.play2P}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Tabs: LEVEL | MODE | SHOP (TOKO) */}
      <div className="tabs-bar" role="tablist">
        {(
          [
            ['level', t.tabLevel],
            ['mode', t.tabMode],
            ['shop', t.tabShop],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            className="tab-btn"
            aria-selected={tab === key}
            onClick={() => {
              sfx.tabSwitch();
              setShopError(null);
              setTab(key);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Panel */}
      <section className="lobby-panel-anim">
        {tab === 'level' && (
          <div className="coaster-surface" style={{ padding: '1.35rem', display: 'grid', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h2 style={{ fontSize: '1.2rem' }}>
                {state.lang === 'id' ? 'Progres & Rekor Permainan' : 'Progress & Match Stats'}
              </h2>
              <span className="font-mono-num" style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
                {t.level} {playerLevel} / 20
              </span>
            </div>
            <div style={{ height: 10, borderRadius: 999, background: 'var(--surface-muted)', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${(playerLevel / 20) * 100}%`,
                  background: 'var(--accent-primary)',
                  borderRadius: 999,
                }}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.85rem' }}>
              <div style={{ padding: '0.9rem', borderRadius: 'var(--radius-md)', background: 'var(--surface-muted)' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>{t.highScore}</div>
                <div className="font-mono-num" style={{ fontSize: '1.4rem', fontWeight: 800 }}>
                  {highScore}
                </div>
              </div>
              <div style={{ padding: '0.9rem', borderRadius: 'var(--radius-md)', background: 'var(--surface-muted)' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                  {state.lang === 'id' ? 'Total Dimainkan' : 'Matches Played'}
                </div>
                <div className="font-mono-num" style={{ fontSize: '1.4rem', fontWeight: 800 }}>
                  {playedCount}
                </div>
              </div>
              <div style={{ padding: '0.9rem', borderRadius: 'var(--radius-md)', background: 'var(--surface-muted)' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                  {state.lang === 'id' ? 'Skin Aktif' : 'Equipped Skin'}
                </div>
                <div style={{ fontSize: '1rem', fontWeight: 700, marginTop: '0.2rem' }}>
                  {equippedSkin.name[state.lang]}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'mode' && (
          <div className="coaster-surface" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <h2 style={{ fontSize: '1.2rem' }}>
              {state.lang === 'id' ? 'Cara Bermain & Kontrol' : 'How to Play & Controls'}
            </h2>
            <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>{game.controlsHint[state.lang]}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
              <div style={{ padding: '0.9rem', borderRadius: 'var(--radius-md)', background: 'var(--surface-muted)' }}>
                <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>1P Mode</div>
                <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                  {state.lang === 'id'
                    ? 'Bermain solo mengejar skor tertinggi atau menghadapi AI sesuai tingkat kesulitan.'
                    : 'Play solo chasing high scores or challenge the AI tuned to your chosen difficulty.'}
                </div>
              </div>
              {game.supports2P && (
                <div style={{ padding: '0.9rem', borderRadius: 'var(--radius-md)', background: 'var(--surface-muted)' }}>
                  <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>2P Local Mode</div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                    {state.lang === 'id'
                      ? 'Main bareng teman di 1 perangkat secara bergantian / duel langsung.'
                      : 'Play head-to-head with a friend on the same device.'}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'shop' && (
          <div>
            {shopError && (
              <div
                style={{
                  marginBottom: '1rem',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--danger-soft)',
                  color: 'var(--danger)',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                }}
              >
                <span>{shopError}</span>
                <button
                  type="button"
                  className="btn btn-gold"
                  style={{ minHeight: 36, padding: '0.3rem 0.85rem', fontSize: '0.84rem' }}
                  onClick={onOpenTopUp}
                >
                  {t.topUp}
                </button>
              </div>
            )}

            <div className="skins-grid">
              {skins.map((skin) => {
                const isOwned = state.ownedSkinIds.includes(skin.id);
                const isEquipped = equippedSkin.id === skin.id;

                return (
                  <div
                    key={skin.id}
                    className="coaster-surface"
                    style={{
                      padding: '1.1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.65rem',
                      borderColor: isEquipped ? 'var(--accent-secondary)' : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          color: RARITY_COLOR[skin.rarity],
                        }}
                      >
                        {skin.rarity}
                      </span>
                      {skin.priceStars > 0 && !isOwned && (
                        <span className="font-mono-num" style={{ fontWeight: 700, color: 'var(--accent-star)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <Star size={14} fill="var(--accent-star)" />
                          {skin.priceStars}★
                        </span>
                      )}
                    </div>

                    {/* Visual Swatch Preview */}
                    <div
                      style={{
                        height: 64,
                        borderRadius: 12,
                        background: `linear-gradient(135deg, ${skin.palette.surface} 0%, ${skin.palette.primary} 55%, ${skin.palette.secondary} 100%)`,
                        border: '1.5px solid var(--border-coaster)',
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: 'flex-end',
                        padding: 8,
                        gap: 6,
                      }}
                    >
                      {[skin.palette.primary, skin.palette.secondary, skin.palette.accent].map((hex, i) => (
                        <span
                          key={i}
                          style={{
                            width: 14,
                            height: 14,
                            borderRadius: '50%',
                            background: hex,
                            border: '1.5px solid #FFFBF2',
                          }}
                        />
                      ))}
                    </div>

                    <div>
                      <div className="font-display" style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                        {skin.name[state.lang]}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                        {skin.description[state.lang]}
                      </div>
                    </div>

                    <div style={{ marginTop: 'auto', paddingTop: '0.35rem' }}>
                      {isEquipped ? (
                        <button type="button" className="btn btn-secondary" disabled style={{ width: '100%' }}>
                          <Check size={16} />
                          {t.equipped}
                        </button>
                      ) : isOwned ? (
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ width: '100%' }}
                          onClick={() => {
                            sfx.tap();
                            equipSkin(gameId, skin.id);
                          }}
                        >
                          {t.equip}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ width: '100%' }}
                          onClick={() => {
                            const ok = buySkin(skin.id);
                            if (ok) {
                              sfx.coinTopUp();
                              setShopError(null);
                            } else {
                              sfx.error();
                              setShopError(t.notEnoughStars);
                            }
                          }}
                        >
                          <ShoppingBag size={16} />
                          {t.buy} ({skin.priceStars}★)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
