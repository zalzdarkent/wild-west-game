import { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Search, Sparkles } from 'lucide-react';
import { VISIBLE_GAMES, type GameId } from '../data/games';
import { GachaMachineArt } from '../assets/svg/CafeProps';
import { useAppStore } from '../store/AppStore';
import { GameCard } from './GameCard';
import { sfx } from '../audio/sfx';

type ModeFilter = 'all' | '1P' | '2P';

interface HubViewProps {
  onSelectGame: (gameId: GameId) => void;
  onOpenGacha: () => void;
}

export function HubView({ onSelectGame, onOpenGacha }: HubViewProps) {
  const { state, t } = useAppStore();
  const [filter, setFilter] = useState<ModeFilter>('all');
  const [query, setQuery] = useState('');
  const hubRef = useRef<HTMLDivElement>(null);

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VISIBLE_GAMES.filter((g) => {
      if (filter === '1P' && g.players === '2P') return false;
      if (filter === '2P' && !g.supports2P) return false;
      if (q) {
        const hay = `${g.title} ${g.subtitle[state.lang]} ${g.category[state.lang]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filter, query, state.lang]);

  // GSAP Waterfall reveal on initial mount
  useGSAP(
    () => {
      gsap.from('.coaster-card', {
        y: 20,
        opacity: 0,
        scale: 0.96,
        duration: 0.42,
        stagger: 0.045,
        ease: 'back.out(1.3)',
        clearProps: 'transform,opacity',
      });
    },
    { scope: hubRef }
  );

  const unlockedCount = VISIBLE_GAMES.filter((g) => g.isFullPlayable && state.unlockedGameIds.includes(g.id)).length;

  return (
    <div ref={hubRef} className="container main-content">
      {/* Asymmetric Toolbar + Capsule Gacha Banner */}
      <section className="hub-header-grid" aria-label="Hub Controls">
        <div className="coaster-surface toolbar-panel" data-tour="hub-toolbar">
          <div>
            <h1 className="font-western" style={{ fontSize: 'clamp(1.35rem, 2.8vw, 1.95rem)', lineHeight: 1.2 }}>
              {state.lang === 'id' ? 'Arena Saloon' : 'Frontier Arena'}
            </h1>
            <p style={{ margin: '0.35rem 0 0', color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
              {state.lang === 'id'
                ? `${unlockedCount} dari ${VISIBLE_GAMES.length} permainan terbuka • Pilih tantanganmu.`
                : `${unlockedCount} of ${VISIBLE_GAMES.length} games unlocked • Pick your challenge.`}
            </p>
          </div>

          <div className="toolbar-controls">
            <div className="filter-group" role="group" aria-label="Filter player mode">
              {(['all', '1P', '2P'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  className="filter-pill"
                  aria-pressed={filter === m}
                  onClick={() => {
                    sfx.tabSwitch();
                    setFilter(m);
                  }}
                >
                  {m === 'all' ? t.filterAll : m}
                </button>
              ))}
            </div>

            <div className="search-wrap">
              <Search size={17} className="search-icon" aria-hidden="true" />
              <input
                type="search"
                className="search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          className="gacha-banner"
          data-tour="gacha-banner"
          onClick={() => {
            sfx.tap();
            onOpenGacha();
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.76rem',
                fontWeight: 700,
                color: 'var(--accent-star)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: '0.3rem',
              }}
            >
              <Sparkles size={14} />
              {t.gachaTitle}
            </div>
            <h2 style={{ fontSize: '1.35rem', color: 'var(--ink-on-dark)' }}>{t.gachaBannerTitle}</h2>
            <p
              style={{
                margin: '0.35rem 0 0.75rem',
                fontSize: '0.86rem',
                color: 'rgba(247, 241, 229, 0.82)',
                maxWidth: '30ch',
              }}
            >
              {t.gachaBannerDesc}
            </p>
            <span className="btn btn-gold" style={{ minHeight: 38, padding: '0.4rem 0.95rem', fontSize: '0.86rem' }}>
              {t.gachaBannerCta}
            </span>
          </div>
          <GachaMachineArt className="gacha-banner-art" />
        </button>
      </section>

      {/* Ornate Frontier Ledger Divider */}
      <div className="ledger-divider" aria-hidden="true">
        <span>✦ {state.lang === 'id' ? 'Koleksi Permainan' : 'Game Catalogue'} ✦</span>
      </div>

      {/* Coaster Game Grid */}
      <section aria-label="Mini-Games">
        {filteredGames.length === 0 ? (
          <div className="coaster-surface" style={{ padding: '2.5rem 1.5rem', textAlign: 'center' }}>
            <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
              {state.lang === 'id'
                ? 'Tidak ada mini-game yang cocok dengan pencarianmu.'
                : 'No mini-games match your current search.'}
            </p>
          </div>
        ) : (
          <div className="games-grid">
            {filteredGames.map((game, idx) => {
              const isUnlocked = state.unlockedGameIds.includes(game.id);
              return (
                <div key={game.id} data-tour={idx === 0 ? 'first-game-card' : undefined} style={{ display: 'flex' }}>
                  <GameCard
                    game={game}
                    isUnlocked={isUnlocked}
                    highScore={state.highScores[game.id] ?? 0}
                    onSelect={() => {
                      if (isUnlocked) {
                        onSelectGame(game.id);
                      } else {
                        onOpenGacha();
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
