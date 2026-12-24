import { useState } from 'react';
import type { GameId } from '../../data/games';
import { GameIcon } from './GameIcons';

interface GameArtworkProps {
  gameId: GameId;
  alt: string;
  className?: string;
}

function BilliardCoverArt({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 300"
      fill="none"
      className={className}
      style={{ width: '100%', height: '100%', display: 'block' }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="billiardLamp" cx="50%" cy="42%" r="65%">
          <stop offset="0%" stopColor="#2D8B5B" />
          <stop offset="55%" stopColor="#1B5E3F" />
          <stop offset="100%" stopColor="#103926" />
        </radialGradient>
        <linearGradient id="woodRail" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5C3724" />
          <stop offset="50%" stopColor="#3F2417" />
          <stop offset="100%" stopColor="#2A170F" />
        </linearGradient>
        <radialGradient id="ballGloss" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="40%" stopColor="#FFFFFF" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.38" />
        </radialGradient>
        <linearGradient id="cueWood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#F5E1B8" />
          <stop offset="65%" stopColor="#D4A362" />
          <stop offset="100%" stopColor="#4A2B1B" />
        </linearGradient>
      </defs>

      {/* Outer walnut table frame */}
      <rect width="400" height="300" fill="url(#woodRail)" />
      {/* Brass corner castings */}
      <path d="M0 0 H54 V54 H0 Z" fill="#C9922E" opacity="0.88" />
      <path d="M346 0 H400 V54 H346 Z" fill="#C9922E" opacity="0.88" />
      <path d="M0 246 H54 V300 H0 Z" fill="#C9922E" opacity="0.88" />
      <path d="M346 246 H400 V300 H346 Z" fill="#C9922E" opacity="0.88" />

      {/* Emerald felt playfield */}
      <rect x="28" y="28" width="344" height="244" rx="8" fill="url(#billiardLamp)" />
      <rect x="28" y="28" width="344" height="244" rx="8" stroke="#0B2719" strokeWidth="6" />

      {/* Baulk line & diamond sights */}
      <line x1="120" y1="31" x2="120" y2="269" stroke="#F7F1E5" strokeOpacity="0.16" strokeWidth="1.5" />
      {[100, 165, 235, 300].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="14" r="2.8" fill="#E6C280" />
          <circle cx={cx} cy="286" r="2.8" fill="#E6C280" />
        </g>
      ))}

      {/* Corner & side pockets */}
      {[
        [34, 34],
        [200, 26],
        [366, 34],
        [34, 266],
        [200, 274],
        [366, 266],
      ].map(([px, py], i) => (
        <g key={i}>
          <circle cx={px} cy={py} r="18" fill="#0F0A08" stroke="#D99B26" strokeWidth="2.2" />
        </g>
      ))}

      {/* Dashed ghost-ball aim line */}
      <line
        x1="128"
        y1="176"
        x2="236"
        y2="132"
        stroke="#FFFBF2"
        strokeOpacity="0.45"
        strokeWidth="2"
        strokeDasharray="6 6"
      />

      {/* Clustered rack of glossy billiard balls with felt shadows */}
      {[
        { x: 256, y: 124, c: '#18181B', num: '8', stripe: false },
        { x: 288, y: 106, c: '#DC2626', num: '3', stripe: false },
        { x: 289, y: 142, c: '#EAB308', num: '9', stripe: true },
        { x: 320, y: 124, c: '#2563EB', num: '2', stripe: false },
        { x: 255, y: 160, c: '#EA580C', num: '5', stripe: false },
        { x: 222, y: 142, c: '#EAB308', num: '1', stripe: false },
      ].map((b) => (
        <g key={b.num} transform={`translate(${b.x}, ${b.y})`}>
          <circle cx="4" cy="5" r="18" fill="#000000" opacity="0.34" />
          <circle r="18" fill={b.stripe ? '#FAF7F0' : b.c} />
          {b.stripe && <rect x="-17" y="-9" width="34" height="18" rx="4" fill={b.c} />}
          <circle r="8.2" fill="#FAF7F0" />
          <text
            x="0"
            y="3.5"
            textAnchor="middle"
            fill="#18181B"
            fontSize="10"
            fontWeight="800"
            fontFamily="JetBrains Mono, monospace"
          >
            {b.num}
          </text>
          <circle r="18" fill="url(#ballGloss)" />
        </g>
      ))}

      {/* White Cue Ball */}
      <g transform="translate(128, 176)">
        <circle cx="4" cy="5" r="18" fill="#000000" opacity="0.34" />
        <circle r="18" fill="#FAF7F0" />
        <circle r="18" fill="url(#ballGloss)" />
      </g>

      {/* Angled Wooden Cue Stick */}
      <g transform="translate(108, 184) rotate(158)">
        <line x1="6" y1="6" x2="180" y2="6" stroke="#000000" strokeOpacity="0.32" strokeWidth="9" strokeLinecap="round" />
        <line x1="12" y1="0" x2="180" y2="0" stroke="url(#cueWood)" strokeWidth="8.5" strokeLinecap="round" />
        <line x1="6" y1="0" x2="14" y2="0" stroke="#FFFBF2" strokeWidth="7.5" />
        <line x1="0" y1="0" x2="6" y2="0" stroke="#3B82F6" strokeWidth="7.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * Displays the bespoke hand-painted gouache & ink tabletop illustration for
 * each game (/assets/games/<id>.jpg) with seamless fallback.
 */
export function GameArtwork({ gameId, alt, className = '' }: GameArtworkProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    if (gameId === 'cafe-billiard') {
      return <BilliardCoverArt className={className} />;
    }
    return (
      <div className={`artwork-svg-fallback ${className}`}>
        <GameIcon gameId={gameId} />
      </div>
    );
  }

  return (
    <img
      src={`/assets/games/${gameId}.jpg`}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        display: 'block',
      }}
    />
  );
}
