/**
 * Subtle Wild West Edge Ornaments (rendered at low opacity on wide viewports).
 * Zero layout impact, pure vector line art matching the Frontier Ledger aesthetic.
 */
export function WildWestDecor() {
  return (
    <>
      <div className="west-decor-left" aria-hidden="true">
        {/* Sheriff Badge */}
        <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
          <path
            d="M32 6 L39 22 L56 22 L42 33 L47 50 L32 40 L17 50 L22 33 L8 22 L25 22 Z"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <circle cx="32" cy="30" r="6" stroke="currentColor" strokeWidth="2" />
        </svg>

        {/* Horseshoe */}
        <svg width="58" height="58" viewBox="0 0 64 64" fill="none">
          <path
            d="M18 14 C10 28 12 52 32 52 C52 52 54 28 46 14"
            stroke="currentColor"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </svg>

        {/* Saguaro Cactus */}
        <svg width="58" height="68" viewBox="0 0 60 72" fill="none">
          <path
            d="M30 66 V14 M30 42 H16 V28 M30 34 H44 V22"
            stroke="currentColor"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="west-decor-right" aria-hidden="true">
        {/* Cowboy Hat */}
        <svg width="72" height="48" viewBox="0 0 76 48" fill="none">
          <path
            d="M8 34 Q38 44 68 34 M22 33 L26 14 Q38 8 50 14 L54 33"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Compass Rose */}
        <svg width="60" height="60" viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="24" stroke="currentColor" strokeWidth="2" />
          <path d="M32 4 L38 26 L60 32 L38 38 L32 60 L26 38 L4 32 L26 26 Z" stroke="currentColor" strokeWidth="2" />
        </svg>

        {/* Revolver Cylinder */}
        <svg width="60" height="60" viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="26" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="5" fill="currentColor" />
          {[0, 60, 120, 180, 240, 300].map((d) => {
            const rad = (d * Math.PI) / 180;
            return (
              <circle
                key={d}
                cx={32 + Math.cos(rad) * 14}
                cy={32 + Math.sin(rad) * 14}
                r="5"
                stroke="currentColor"
                strokeWidth="2"
              />
            );
          })}
        </svg>
      </div>
    </>
  );
}
