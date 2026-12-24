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

function WildWestCoverArt({
  gameId,
  className = '',
}: {
  gameId: 'saloon-quick-draw' | 'saloon-dart-throw' | 'prairie-archery';
  className?: string;
}) {
  if (gameId === 'saloon-quick-draw') {
    return (
      <svg viewBox="0 0 400 300" fill="none" className={className} style={{ width: '100%', height: '100%', display: 'block' }} aria-hidden="true">
        <defs>
          <linearGradient id="qdBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5C3422" />
            <stop offset="100%" stopColor="#2B1A12" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#qdBg)" />
        {/* Wooden plank lines */}
        {[65, 130, 195, 260, 325].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="300" stroke="#1E120C" strokeOpacity="0.45" strokeWidth="2" />
        ))}
        {/* Shelf */}
        <rect x="0" y="180" width="400" height="22" fill="#7D4A2D" />
        <rect x="0" y="202" width="400" height="10" fill="#1E120C" opacity="0.35" />
        {/* Bandit target */}
        <g transform="translate(120, 135)">
          <circle r="40" fill="#E8CFA8" stroke="#8F4C2E" strokeWidth="5" />
          <rect x="-36" y="-36" width="72" height="10" rx="3" fill="#261A14" />
          <rect x="-22" y="-58" width="44" height="26" rx="4" fill="#261A14" />
          <circle cy="8" r="16" fill="#C85A32" />
          <circle cy="8" r="6" fill="#FFFBF2" />
        </g>
        {/* Golden bottle */}
        <g transform="translate(245, 128)">
          <rect x="-18" y="-12" width="36" height="64" rx="8" fill="#D99B26" stroke="#5C3D12" strokeWidth="3" />
          <rect x="-9" y="-34" width="18" height="26" rx="3" fill="#D99B26" stroke="#5C3D12" strokeWidth="3" />
          <rect x="-13" y="8" width="26" height="20" rx="2" fill="#FFF3C4" opacity="0.8" />
        </g>
        {/* Crosshair */}
        <g transform="translate(305, 165)" opacity="0.9">
          <circle r="28" stroke="#F5D37E" strokeWidth="3" />
          <line x1="-42" y1="0" x2="-14" y2="0" stroke="#F5D37E" strokeWidth="3" />
          <line x1="14" y1="0" x2="42" y2="0" stroke="#F5D37E" strokeWidth="3" />
          <line x1="0" y1="-42" x2="0" y2="-14" stroke="#F5D37E" strokeWidth="3" />
          <line x1="0" y1="14" x2="0" y2="42" stroke="#F5D37E" strokeWidth="3" />
        </g>
        {/* Front bar counter */}
        <rect x="0" y="236" width="400" height="64" fill="#4A2B1D" />
        <rect x="0" y="232" width="400" height="6" fill="#D99B26" />
      </svg>
    );
  }

  if (gameId === 'saloon-dart-throw') {
    return (
      <svg viewBox="0 0 400 300" fill="none" className={className} style={{ width: '100%', height: '100%', display: 'block' }} aria-hidden="true">
        <rect width="400" height="300" fill="#2E2019" />
        {[80, 160, 240, 320].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="300" stroke="#1E1410" strokeWidth="2" />
        ))}
        {/* Dartboard */}
        <g transform="translate(200, 150)">
          <circle r="118" fill="#18120F" stroke="#D99B26" strokeWidth="5" />
          <circle r="102" fill="#F2E6D2" />
          <circle r="88" fill="#1E1815" />
          <circle r="76" fill="#B83A3A" />
          <circle r="60" fill="#F2E6D2" />
          <circle r="44" fill="#3E6B48" />
          <circle r="28" fill="#F2E6D2" />
          <circle r="16" fill="#3E6B48" />
          <circle r="8" fill="#D99B26" />
          {/* Stuck dart arrow */}
          <line x1="2" y1="-2" x2="68" y2="-66" stroke="#2C1E18" strokeWidth="7" strokeLinecap="round" />
          <line x1="2" y1="-2" x2="68" y2="-66" stroke="#D99B26" strokeWidth="3" strokeLinecap="round" />
          <polygon points="56,-54 78,-84 86,-72 64,-44" fill="#C85A32" />
          <polygon points="48,-46 58,-76 68,-64" fill="#FFFBF2" opacity="0.85" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 400 300" fill="none" className={className} style={{ width: '100%', height: '100%', display: 'block' }} aria-hidden="true">
      <defs>
        <linearGradient id="prairieSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D99566" />
          <stop offset="65%" stopColor="#F5D8A8" />
          <stop offset="100%" stopColor="#E6B57A" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#prairieSky)" />
      {/* Sun */}
      <circle cx="235" cy="82" r="38" fill="#FFF6DE" opacity="0.82" />
      {/* Mesas */}
      <path d="M0 240 L60 175 L130 175 L170 240 L240 165 L320 165 L360 240 L400 240 L400 300 L0 300 Z" fill="#9E5E3B" opacity="0.38" />
      {/* Ground */}
      <rect x="0" y="238" width="400" height="62" fill="#7A4E2D" />
      {/* Cactus */}
      <rect x="172" y="196" width="12" height="44" rx="6" fill="#5A7D5B" />
      <rect x="160" y="208" width="14" height="7" rx="3" fill="#5A7D5B" />
      <rect x="160" y="198" width="7" height="16" rx="3" fill="#5A7D5B" />
      {/* Bow on left */}
      <g transform="translate(76, 178) rotate(-18)">
        <path d="M0 -48 Q32 0 0 48" stroke="#4A2C1D" strokeWidth="7" strokeLinecap="round" fill="none" />
        <line x1="0" y1="-48" x2="-18" y2="0" stroke="#FFFBF2" strokeWidth="2.5" />
        <line x1="0" y1="48" x2="-18" y2="0" stroke="#FFFBF2" strokeWidth="2.5" />
        <line x1="-18" y1="0" x2="48" y2="0" stroke="#3B231A" strokeWidth="4" />
        <polygon points="54,0 40,-7 40,7" fill="#C85A32" />
      </g>
      {/* Target on right */}
      <g transform="translate(322, 182)">
        <line x1="4" y1="36" x2="22" y2="66" stroke="#4A2C1D" strokeWidth="6" />
        <line x1="-4" y1="36" x2="-18" y2="66" stroke="#4A2C1D" strokeWidth="6" />
        <ellipse rx="14" ry="44" fill="#E6CFA8" stroke="#2C1E18" strokeWidth="2" />
        <ellipse rx="10" ry="30" fill="#5A7D5B" />
        <ellipse rx="6" ry="18" fill="#C85A32" />
        <ellipse rx="3" ry="8" fill="#EAB344" />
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
    if (
      gameId === 'saloon-quick-draw' ||
      gameId === 'saloon-dart-throw' ||
      gameId === 'prairie-archery'
    ) {
      return <WildWestCoverArt gameId={gameId} className={className} />;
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
