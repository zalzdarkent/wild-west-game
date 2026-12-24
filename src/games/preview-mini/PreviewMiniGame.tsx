import { useState } from 'react';
import { ArrowLeft, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { getGameById, type Difficulty, type GameId } from '../../data/games';
import { useAppStore } from '../../store/AppStore';
import { sfx } from '../../audio/sfx';

interface PreviewMiniGameProps {
  gameId: GameId;
  mode: '1P' | '2P';
  difficulty: Difficulty;
  onExit: () => void;
}

/**
 * Clean playable mini-preview for the 5 Gacha-unlockable games (Connect 4,
 * Rhythm Barista, Drift Meja Mini, Laser Mirror, Memory Flip Duel) until
 * each is expanded into a full standalone engine in Prompt Tahap 2.
 */
export function PreviewMiniGame({ gameId, mode, difficulty, onExit }: PreviewMiniGameProps) {
  const { state, getEquippedSkin, recordGameResult } = useAppStore();
  const game = getGameById(gameId);
  const skin = getEquippedSkin(gameId);

  // Interactive 4x3 Quick Cafe Reflex / Coaster Match mini-trial
  const [targets, setTargets] = useState<number[]>(() => pickTargets());
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);
  const [finished, setFinished] = useState(false);

  function pickTargets(): number[] {
    const first = Math.floor(Math.random() * 12);
    let second = Math.floor(Math.random() * 12);
    while (second === first) second = (second + 1) % 12;
    return [first, second];
  }

  const handleCellClick = (idx: number) => {
    if (finished) return;
    if (targets.includes(idx)) {
      sfx.bumper(round);
      const pts = 50 * (difficulty === 'hard' ? 2 : difficulty === 'medium' ? 1.5 : 1);
      const nextScore = Math.round(score + pts);
      setScore(nextScore);
      if (round >= 10) {
        setFinished(true);
        sfx.victory();
        recordGameResult(gameId, nextScore);
      } else {
        setRound((r) => r + 1);
        setTargets(pickTargets());
      }
    } else {
      sfx.error();
      setScore((s) => Math.max(0, s - 15));
    }
  };

  const handleReset = () => {
    sfx.tap();
    setScore(0);
    setRound(1);
    setFinished(false);
    setTargets(pickTargets());
  };

  return (
    <div className="container main-content" style={{ maxWidth: 620 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
        <button type="button" className="btn btn-outline" onClick={onExit}>
          <ArrowLeft size={18} />
          {state.lang === 'id' ? 'Lobi' : 'Lobby'}
        </button>

        <div className="font-mono-num" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontWeight: 700 }}>
          <span className="badge badge-players">
            {mode} • {difficulty.toUpperCase()}
          </span>
          <span className="badge badge-lock">
            <Trophy size={13} /> {score}
          </span>
        </div>

        <button type="button" className="btn btn-outline" onClick={handleReset} aria-label="Restart">
          <RotateCcw size={17} />
        </button>
      </div>

      <div className="coaster-surface" style={{ padding: '1.35rem', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--accent-star)', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
          <Sparkles size={15} />
          {state.lang === 'id' ? 'Mini-Preview Terbuka (Tahap 1)' : 'Unlocked Mini-Preview (Stage 1)'}
        </div>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '0.35rem' }}>{game.title}</h2>
        <p style={{ margin: '0 0 1rem', color: 'var(--ink-secondary)', fontSize: '0.88rem' }}>
          {state.lang === 'id'
            ? `Ronde ${round}/10 • Ketuk petak bercahaya sesuai tema skin "${skin.name.id}" untuk mencetak skor preview!`
            : `Round ${round}/10 • Tap the glowing tiles themed to "${skin.name.en}" to score in preview mode!`}
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '0.65rem',
            maxWidth: 420,
            margin: '0 auto 1rem',
          }}
        >
          {Array.from({ length: 12 }).map((_, idx) => {
            const isTarget = !finished && targets.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleCellClick(idx)}
                style={{
                  aspectRatio: '1 / 1',
                  borderRadius: 14,
                  background: isTarget ? skin.palette.primary : skin.palette.surface,
                  border: `2px solid ${isTarget ? skin.palette.accent : 'var(--border-coaster)'}`,
                  color: isTarget ? skin.palette.highlight : 'var(--ink-secondary)',
                  fontWeight: 800,
                  fontSize: '1.1rem',
                  transform: isTarget ? 'scale(1.03)' : 'scale(1)',
                  transition: 'transform 0.12s ease, background-color 0.12s ease',
                }}
              >
                {isTarget ? '★' : '•'}
              </button>
            );
          })}
        </div>

        {finished && (
          <div style={{ marginTop: '0.75rem' }}>
            <div className="font-mono-num" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-star)', marginBottom: '0.75rem' }}>
              {state.lang === 'id' ? `Selesai! Skor Preview: ${score}` : `Complete! Preview Score: ${score}`}
            </div>
            <button type="button" className="btn btn-primary" onClick={handleReset}>
              <RotateCcw size={16} />
              {state.lang === 'id' ? 'Main Lagi' : 'Play Again'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
