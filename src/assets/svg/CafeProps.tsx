/**
 * Custom Cafe & Retro Arcade SVG Props + Deterministic Mock QRIS Matrix.
 * Follows svg-animation rules: explicit viewBox, lightweight inline markup,
 * and subtle sheen/steam animations.
 */

export function KafeBrandMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="brandStarSheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#C98F22" />
          <stop offset="50%" stopColor="#FFE8A3" />
          <stop offset="100%" stopColor="#C98F22" />
          <animateTransform
            attributeName="gradientTransform"
            type="translate"
            from="-1 0"
            to="1 0"
            dur="3.4s"
            repeatCount="indefinite"
          />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="40" height="40" rx="4" fill="#8C1F1A" stroke="#EAB344" strokeWidth="2" />
      <rect
        x="5.5"
        y="5.5"
        width="33"
        height="33"
        rx="2"
        stroke="#F4E7CF"
        strokeWidth="1"
        opacity="0.55"
      />
      {/* Brass Sheriff Star */}
      <path
        d="M22 9 L25.6 17.5 L34.8 18.2 L27.8 24.1 L29.9 33 L22 28.2 L14.1 33 L16.2 24.1 L9.2 18.2 L18.4 17.5 Z"
        fill="url(#brandStarSheen)"
        stroke="#2D1D14"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="22" r="3.2" fill="#2D1D14" />
    </svg>
  );
}

export function GachaMachineArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 110 120" fill="none" className={className} aria-hidden="true">
      {/* Glass dome */}
      <circle cx="55" cy="44" r="32" fill="#FFFBF2" stroke="#2C1E18" strokeWidth="3" />
      {/* Capsules inside dome */}
      <g className="svg-anim-float">
        <circle cx="43" cy="46" r="8" fill="#C85A32" stroke="#2C1E18" strokeWidth="1.5" />
        <path d="M35 46 H51" stroke="#FFFBF2" strokeWidth="1.8" />
        <circle cx="62" cy="49" r="8" fill="#5A7D5B" stroke="#2C1E18" strokeWidth="1.5" />
        <path d="M54 49 H70" stroke="#FFFBF2" strokeWidth="1.8" />
        <circle cx="53" cy="34" r="8" fill="#D99B26" stroke="#2C1E18" strokeWidth="1.5" />
        <path d="M45 34 H61" stroke="#FFFBF2" strokeWidth="1.8" />
      </g>
      {/* Glass reflection */}
      <path d="M36 27 C42 20 52 17 60 18" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      {/* Red/Terracotta machine base */}
      <path d="M27 72 H83 L88 108 H22 Z" fill="#C85A32" stroke="#2C1E18" strokeWidth="3" strokeLinejoin="round" />
      <rect x="23" y="68" width="64" height="8" rx="3" fill="#D99B26" stroke="#2C1E18" strokeWidth="2.5" />
      {/* Dispenser crank */}
      <circle cx="55" cy="88" r="9" fill="#FFFBF2" stroke="#2C1E18" strokeWidth="2.2" />
      <rect x="47" y="86" width="16" height="4" rx="2" fill="#2C1E18" />
      {/* Chute */}
      <rect x="43" y="100" width="24" height="8" rx="2" fill="#2C1E18" />
    </svg>
  );
}

export function MockQrisSvg({ seed = 10000 }: { seed?: number }) {
  // Deterministic 11x11 pattern for crisp prototype QRIS preview
  const size = 11;
  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inTopLeft = x < 3 && y < 3;
      const inTopRight = x >= size - 3 && y < 3;
      const inBottomLeft = x < 3 && y >= size - 3;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      const hash = ((x * 31 + y * 17 + seed) * 2654435761) >>> 0;
      if (hash % 2 === 0) {
        cells.push({ x, y });
      }
    }
  }

  return (
    <svg
      viewBox="0 0 132 132"
      fill="none"
      style={{ width: 156, height: 156, display: 'block', margin: '0 auto' }}
      aria-label="Simulated QRIS Code"
    >
      <rect width="132" height="132" rx="12" fill="#FFFFFF" stroke="#DFD3C0" strokeWidth="2" />
      <g transform="translate(11, 11)">
        {/* Finder patterns */}
        {[
          [0, 0],
          [80, 0],
          [0, 80],
        ].map(([fx, fy], idx) => (
          <g key={idx} transform={`translate(${fx}, ${fy})`}>
            <rect width="30" height="30" rx="4" fill="#2C1E18" />
            <rect x="5" y="5" width="20" height="20" rx="2" fill="#FFFFFF" />
            <rect x="9" y="9" width="12" height="12" rx="1.5" fill="#C85A32" />
          </g>
        ))}
        {/* Data modules */}
        {cells.map((c) => (
          <rect
            key={`${c.x}-${c.y}`}
            x={c.x * 10}
            y={c.y * 10}
            width="8"
            height="8"
            rx="1.5"
            fill="#2C1E18"
          />
        ))}
      </g>
    </svg>
  );
}
