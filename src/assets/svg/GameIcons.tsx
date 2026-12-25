import type { GameId } from '../../data/games';

interface GameIconProps {
  gameId: GameId;
  className?: string;
}

/**
 * Custom animated inline SVG coaster illustrations (viewBox 0 0 120 120).
 * Uses svg-animation techniques: pathLength="1" stroke draw-on, transform-only
 * micro-motion, and <animateTransform> sheen sweeps, all paused during active play
 * and gated by prefers-reduced-motion.
 */
export function GameIcon({ gameId, className = '' }: GameIconProps) {
  switch (gameId) {
    case 'saloon-quick-draw':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="#4A2B1D" stroke="#D99B26" strokeWidth="3" />
          <circle cx="60" cy="60" r="34" stroke="#E8C27A" strokeWidth="2.5" strokeDasharray="6 5" />
          <circle cx="60" cy="60" r="21" fill="#C85A32" stroke="#FFFBF2" strokeWidth="2.5" />
          <circle cx="60" cy="60" r="9" fill="#F2C14E" />
          <line x1="60" y1="16" x2="60" y2="104" stroke="#FFFBF2" strokeWidth="2" opacity="0.85" />
          <line x1="16" y1="60" x2="104" y2="60" stroke="#FFFBF2" strokeWidth="2" opacity="0.85" />
        </svg>
      );

    case 'saloon-dart-throw':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="#2E2019" stroke="#C85A32" strokeWidth="3" />
          <circle cx="60" cy="60" r="38" fill="#F2E6D2" stroke="#2C1E18" strokeWidth="2" />
          <circle cx="60" cy="60" r="28" fill="#B83A3A" />
          <circle cx="60" cy="60" r="18" fill="#F2E6D2" />
          <circle cx="60" cy="60" r="9" fill="#3E6B48" />
          <circle cx="60" cy="60" r="4" fill="#D99B26" />
          <line x1="62" y1="58" x2="96" y2="24" stroke="#2C1E18" strokeWidth="4" strokeLinecap="round" />
          <polygon points="90,30 98,16 104,22" fill="#C85A32" />
        </svg>
      );

    case 'prairie-archery':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="#E8CFA8" stroke="#7A5835" strokeWidth="3" />
          <path d="M44 26 Q74 60 44 94" stroke="#4A2C1D" strokeWidth="5" strokeLinecap="round" fill="none" />
          <line x1="44" y1="26" x2="44" y2="94" stroke="#FFFBF2" strokeWidth="1.8" />
          <line x1="28" y1="60" x2="92" y2="60" stroke="#7A5835" strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="96,60 84,54 84,66" fill="#C85A32" />
          <polygon points="28,60 36,53 38,60 36,67" fill="#5A7D5B" />
        </svg>
      );

    case 'cafe-billiard':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="#1C5D3E" stroke="#4A2C1D" strokeWidth="4" />
          <circle cx="60" cy="60" r="46" stroke="#D99B26" strokeWidth="1.2" strokeDasharray="4 4" opacity="0.5" />
          {/* 8-ball & solid ball */}
          <circle cx="52" cy="52" r="14" fill="#1A1715" stroke="#FFFBF2" strokeWidth="1.2" />
          <circle cx="52" cy="52" r="5.5" fill="#FFFBF2" />
          <circle cx="74" cy="46" r="11" fill="#C85A32" stroke="#FFFBF2" strokeWidth="1.2" />
          <circle cx="72" cy="72" r="11" fill="#E6B566" stroke="#FFFBF2" strokeWidth="1.2" />
          {/* Cue stick */}
          <line x1="20" y1="92" x2="48" y2="66" stroke="#E6C280" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="44" y1="70" x2="48" y2="66" stroke="#3B82F6" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );

    case 'hexa-territory':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="#ECF2E8" stroke="#BDD1B4" strokeWidth="2.5" />
          {/* Back hex tiles */}
          <polygon points="44,35 55,41 55,54 44,60 33,54 33,41" fill="#C85A32" stroke="#FFFBF2" strokeWidth="2" />
          <polygon points="76,35 87,41 87,54 76,60 65,54 65,41" fill="#5A7D5B" stroke="#FFFBF2" strokeWidth="2" />
          <polygon points="44,65 55,71 55,84 44,90 33,84 33,71" fill="#5A7D5B" stroke="#FFFBF2" strokeWidth="2" />
          <polygon points="76,65 87,71 87,84 76,90 65,84 65,71" fill="#C85A32" stroke="#FFFBF2" strokeWidth="2" />
          {/* Center pulsing captured hex */}
          <g className="svg-anim-hex">
            <polygon
              points="60,46 73,53.5 73,68.5 60,76 47,68.5 47,53.5"
              fill="#D99B26"
              stroke="#FFFBF2"
              strokeWidth="2.5"
            />
            {/* Crown emblem */}
            <path
              d="M52 65 L54 56 L60 60 L66 56 L68 65 Z"
              fill="#FFFBF2"
            />
          </g>
          {/* Orbiting strategy ring draw-on */}
          <circle
            cx="60"
            cy="61"
            r="39"
            stroke="#5A7D5B"
            strokeWidth="1.5"
            strokeLinecap="round"
            pathLength="1"
            className="svg-anim-draw"
            opacity="0.6"
          />
        </svg>
      );

    case 'bounce-pinball':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="pinballBallSheen" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#C9D3DC" />
              <stop offset="100%" stopColor="#6D7A85" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="52" fill="#2C1E18" stroke="#D99B26" strokeWidth="2.5" />
          {/* Playfield arch */}
          <path d="M32 88 V46 C32 28 88 28 88 46 V88" stroke="#5A4338" strokeWidth="2.5" />
          {/* Bumpers */}
          <circle cx="48" cy="48" r="9" fill="#C85A32" stroke="#F7F1E5" strokeWidth="2" />
          <circle cx="48" cy="48" r="3.5" fill="#F2C14E" />
          <circle cx="72" cy="46" r="8" fill="#5A7D5B" stroke="#F7F1E5" strokeWidth="2" />
          <circle cx="72" cy="46" r="3" fill="#FFFBF2" />
          <circle cx="60" cy="64" r="7" fill="#D99B26" stroke="#FFFBF2" strokeWidth="1.8" />
          {/* Flippers */}
          <path d="M35 83 L55 91" stroke="#F7F1E5" strokeWidth="6" strokeLinecap="round" />
          <path d="M85 83 L65 91" stroke="#F7F1E5" strokeWidth="6" strokeLinecap="round" />
          {/* Animated bouncing chrome ball */}
          <g className="svg-anim-pinball">
            <circle cx="56" cy="55" r="5.5" fill="url(#pinballBallSheen)" stroke="#2C1E18" strokeWidth="1" />
            <circle cx="54.2" cy="53.2" r="1.6" fill="#FFFFFF" />
          </g>
        </svg>
      );

    case 'high-noon-duel':
    case 'five-finger-fillet':
    case 'horseshoe-toss':
    case 'liars-dice':
    case 'lasso-wrangler':
    case 'saloon-blackjack':
    case 'connect-4':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="#F4E8D6" stroke="#D7C2A5" strokeWidth="2.5" />
          {/* Wooden board */}
          <rect x="28" y="38" width="64" height="50" rx="8" fill="#6A4432" stroke="#3E261B" strokeWidth="2" />
          {/* Grid tokens */}
          <circle cx="41" cy="52" r="6" fill="#F7F1E5" />
          <circle cx="54" cy="52" r="6" fill="#C85A32" />
          <circle cx="67" cy="52" r="6" fill="#E6B566" />
          <circle cx="80" cy="52" r="6" fill="#F7F1E5" />
          <circle cx="41" cy="66" r="6" fill="#E6B566" />
          <circle cx="54" cy="66" r="6" fill="#E6B566" />
          <circle cx="67" cy="66" r="6" fill="#C85A32" />
          <circle cx="80" cy="66" r="6" fill="#C85A32" />
          <circle cx="41" cy="79" r="6" fill="#C85A32" />
          <circle cx="54" cy="79" r="6" fill="#C85A32" />
          <circle cx="67" cy="79" r="6" fill="#C85A32" />
          <circle cx="80" cy="79" r="6" fill="#E6B566" />
          {/* Animated dropping coin */}
          <g className="svg-anim-coin">
            <circle cx="67" cy="28" r="6.5" fill="#C85A32" stroke="#FFFBF2" strokeWidth="1.5" />
          </g>
        </svg>
      );

    case 'rhythm-barista':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="#EFE4D7" stroke="#CDBBA4" strokeWidth="2.5" />
          {/* Spinning vinyl saucer */}
          <g className="svg-anim-spin">
            <circle cx="60" cy="64" r="32" fill="#2C1E18" />
            <circle cx="60" cy="64" r="24" stroke="#4D372D" strokeWidth="1.5" strokeDasharray="10 6" />
            <circle cx="60" cy="64" r="16" stroke="#C85A32" strokeWidth="1.5" strokeDasharray="8 8" />
          </g>
          {/* Cup center */}
          <circle cx="60" cy="64" r="13" fill="#FFFBF2" stroke="#C85A32" strokeWidth="2.5" />
          <circle cx="60" cy="64" r="8" fill="#6F4430" />
          {/* Latte heart */}
          <path d="M60 68 C56 65 55 62 57.5 61 C59 60.5 60 62 60 62 C60 62 61 60.5 62.5 61 C65 62 64 65 60 68 Z" fill="#FFFBF2" />
          {/* Animated beat wave */}
          <path
            d="M30 28 Q45 18 60 28 T90 28"
            stroke="#5A7D5B"
            strokeWidth="2.5"
            strokeLinecap="round"
            pathLength="1"
            className="svg-anim-draw"
          />
        </svg>
      );

    case 'drift-meja-mini':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="#F2E8D8" stroke="#D5C2A7" strokeWidth="2.5" />
          {/* Oval tabletop track */}
          <rect x="24" y="34" width="72" height="52" rx="24" stroke="#5D473B" strokeWidth="10" />
          <rect
            x="24"
            y="34"
            width="72"
            height="52"
            rx="24"
            stroke="#FFFBF2"
            strokeWidth="1.6"
            strokeDasharray="6 6"
          />
          {/* Coffee mug obstacle in center */}
          <circle cx="60" cy="60" r="10" fill="#FFFBF2" stroke="#4A3127" strokeWidth="2" />
          <circle cx="60" cy="60" r="6" fill="#6D432E" />
          {/* Mini RC car floating along top straight */}
          <g className="svg-anim-sway">
            <rect x="49" y="28" width="22" height="12" rx="4" fill="#C85A32" stroke="#2C1E18" strokeWidth="1.5" />
            <rect x="55" y="30" width="8" height="8" rx="1.5" fill="#F7F1E5" />
          </g>
        </svg>
      );

    case 'laser-mirror':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="#231A16" stroke="#D99B26" strokeWidth="2.5" />
          {/* Animated amber laser beam draw-on */}
          <path
            d="M28 84 L56 44 L86 68"
            stroke="#F2C14E"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength="1"
            className="svg-anim-draw"
          />
          {/* Emitter */}
          <rect x="20" y="78" width="14" height="14" rx="3" fill="#C85A32" stroke="#FFFBF2" strokeWidth="1.5" />
          {/* Brass mirror */}
          <line x1="46" y1="38" x2="68" y2="47" stroke="#EAB344" strokeWidth="5" strokeLinecap="round" />
          <line x1="47" y1="37" x2="67" y2="45" stroke="#FFFBF2" strokeWidth="1.5" strokeLinecap="round" />
          {/* Target lantern */}
          <g className="svg-anim-hex">
            <circle cx="88" cy="70" r="10" fill="#5A7D5B" stroke="#F7F1E5" strokeWidth="2" />
            <circle cx="88" cy="70" r="4" fill="#FFF3C4" />
          </g>
        </svg>
      );

    case 'memory-flip-duel':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="#EDF3EA" stroke="#BDD0B5" strokeWidth="2.5" />
          {/* Left card */}
          <rect
            x="25"
            y="38"
            width="34"
            height="46"
            rx="7"
            fill="#FFFBF2"
            stroke="#5A7D5B"
            strokeWidth="2.2"
            transform="rotate(-8 42 61)"
          />
          <circle cx="42" cy="61" r="8" fill="#C85A32" opacity="0.9" />
          {/* Right animated flipping card */}
          <g className="svg-anim-flip">
            <rect
              x="60"
              y="36"
              width="34"
              height="46"
              rx="7"
              fill="#5A7D5B"
              stroke="#2C1E18"
              strokeWidth="2"
              transform="rotate(7 77 59)"
            />
            <path d="M77 51 L80 57 L86 58 L81.5 62 L82.5 68 L77 65 L71.5 68 L72.5 62 L68 58 L74 57 Z" fill="#F2C14E" />
          </g>
        </svg>
      );
  }
}
