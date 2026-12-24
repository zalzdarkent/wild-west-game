import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Lock, Trophy, Users } from 'lucide-react';
import type { GameDefinition } from '../data/games';
import { GameArtwork } from '../assets/svg/GameArtwork';
import { useAppStore } from '../store/AppStore';
import { sfx } from '../audio/sfx';

interface GameCardProps {
  game: GameDefinition;
  isUnlocked: boolean;
  highScore: number;
  onSelect: () => void;
}

export function GameCard({ game, isUnlocked, highScore, onSelect }: GameCardProps) {
  const { state, t } = useAppStore();
  const cardRef = useRef<HTMLButtonElement>(null);
  const soon = !game.isFullPlayable;
  const locked = soon || !isUnlocked;

  const { contextSafe } = useGSAP({ scope: cardRef });

  const handlePointerEnter = contextSafe(() => {
    if (!cardRef.current) return;
    gsap.to(cardRef.current, {
      y: -4,
      scale: 1.015,
      duration: 0.2,
      ease: 'power2.out',
    });
  });

  const handlePointerLeave = contextSafe(() => {
    if (!cardRef.current) return;
    gsap.to(cardRef.current, {
      y: 0,
      scale: 1,
      duration: 0.22,
      ease: 'power2.out',
    });
  });

  const handleClick = contextSafe(() => {
    sfx.tap();
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { scale: 0.97 },
        { scale: 1, duration: 0.18, ease: 'back.out(2)' }
      );
    }
    onSelect();
  });

  return (
    <button
      ref={cardRef}
      type="button"
      className={`coaster-surface coaster-card ${locked ? 'coaster-card--locked' : ''}`}
      style={{ width: '100%' }}
      onMouseEnter={handlePointerEnter}
      onMouseLeave={handlePointerLeave}
      onClick={handleClick}
      disabled={soon}
    >
      <span className="rivet rivet-tl" aria-hidden="true" />
      <span className="rivet rivet-tr" aria-hidden="true" />
      <span className="rivet rivet-bl" aria-hidden="true" />
      <span className="rivet rivet-br" aria-hidden="true" />
      <div className="coaster-top">
        <span className="badge badge-players">
          <Users size={12} aria-hidden="true" />
          {game.players}
        </span>

        {!locked ? (
          <span className="badge badge-score font-mono-num">
            <Trophy size={12} aria-hidden="true" />
            {highScore}
          </span>
        ) : (
          <span className="badge badge-lock">
            <Lock size={12} aria-hidden="true" />
            {soon ? t.comingSoon : t.locked}
          </span>
        )}
      </div>

      <div className="coaster-art-wrap">
        <GameArtwork gameId={game.id} alt={game.title} className="coaster-art-img" />
        {locked && (
          <div className="coaster-lock-stamp" aria-hidden="true">
            <Lock size={16} />
          </div>
        )}
      </div>

      <div>
        <div className="coaster-title">{game.title}</div>
        <div className="coaster-sub">
          {soon || isUnlocked ? game.subtitle[state.lang] : t.unlockViaGacha}
        </div>
      </div>
    </button>
  );
}
