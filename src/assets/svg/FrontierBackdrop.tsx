import { useState } from 'react';
import { useAppStore } from '../../store/AppStore';

/**
 * Full-viewport atmospheric Wild West Frontier Town backdrop inspired by
 * classic Red Dead Redemption horizons (snow-capped Valentine peaks, wooden
 * SALOON & Sheriff facades, telegraph poles, dusty red-clay road, golden haze).
 *
 * Automatically displays /assets/bg-wild-west.jpg when placed in public/assets/
 * and seamlessly falls back to the layered sunlit SVG panorama.
 */
export function FrontierBackdrop() {
  const { state } = useAppStore();
  const [imgFailed, setImgFailed] = useState(false);
  const isDark = state.theme === 'dark';

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      {!imgFailed ? (
        <img
          src="/assets/bg-wild-west.jpg"
          alt=""
          onError={() => setImgFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            filter: isDark
              ? 'brightness(0.45) sepia(0.35) contrast(1.08)'
              : 'brightness(0.88) sepia(0.28) contrast(1.04)',
          }}
        />
      ) : (
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMax slice"
          fill="none"
          style={{ width: '100%', height: '100%', display: 'block' }}
        >
          <defs>
            {/* Sky gradient matching sunlit sepia RDR2 atmosphere */}
            <linearGradient id="wwSky" x1="0" y1="0" x2="0" y2="1">
              {isDark ? (
                <>
                  <stop offset="0%" stopColor="#1B120D" />
                  <stop offset="32%" stopColor="#3D2418" />
                  <stop offset="62%" stopColor="#8C4E2B" />
                  <stop offset="82%" stopColor="#C98344" />
                  <stop offset="100%" stopColor="#5C321C" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#B89A78" />
                  <stop offset="28%" stopColor="#D7B78E" />
                  <stop offset="56%" stopColor="#EBD0A4" />
                  <stop offset="78%" stopColor="#F5DEB3" />
                  <stop offset="100%" stopColor="#C47B48" />
                </>
              )}
            </linearGradient>

            {/* Golden low sun glow */}
            <radialGradient id="wwSun" cx="72%" cy="46%" r="36%">
              <stop offset="0%" stopColor="#FFF5D4" stopOpacity={isDark ? '0.68' : '0.88'} />
              <stop offset="35%" stopColor="#F0B562" stopOpacity={isDark ? '0.32' : '0.45'} />
              <stop offset="100%" stopColor="#F0B562" stopOpacity="0" />
            </radialGradient>

            {/* Dusty red-clay frontier road */}
            <linearGradient id="wwRoad" x1="0" y1="0" x2="0" y2="1">
              {isDark ? (
                <>
                  <stop offset="0%" stopColor="#5C3421" />
                  <stop offset="45%" stopColor="#3E2316" />
                  <stop offset="100%" stopColor="#1C110B" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#C77F4F" />
                  <stop offset="45%" stopColor="#A85E38" />
                  <stop offset="100%" stopColor="#703A22" />
                </>
              )}
            </linearGradient>

            {/* Mist layer softening mountain base */}
            <linearGradient id="wwMist" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDark ? '#A66A3A' : '#F4DFBC'} stopOpacity="0" />
              <stop offset="60%" stopColor={isDark ? '#8C522B' : '#E8C594'} stopOpacity="0.48" />
              <stop offset="100%" stopColor={isDark ? '#2B1910' : '#B87447'} stopOpacity="0.18" />
            </linearGradient>
          </defs>

          {/* 1. Sky & Sun */}
          <rect width="1440" height="900" fill="url(#wwSky)" />
          <rect width="1440" height="900" fill="url(#wwSun)" />

          {/* Soft desert cloud bands */}
          <g opacity={isDark ? '0.2' : '0.35'} fill={isDark ? '#C98A54' : '#FFF4DD'}>
            <ellipse cx="320" cy="140" rx="280" ry="26" />
            <ellipse cx="890" cy="195" rx="340" ry="22" />
            <ellipse cx="1180" cy="115" rx="240" ry="20" />
          </g>

          {/* 2. Distant Snow-Capped Mountain Peaks (Valentine vibe) */}
          <path
            d="M0 520 L130 375 L245 435 L420 275 L560 365 L730 235 L895 350 L1055 268 L1215 390 L1350 320 L1440 385 L1440 620 L0 620 Z"
            fill={isDark ? '#3B281E' : '#8E7159'}
            opacity="0.88"
          />
          {/* Sunlit snow caps */}
          <g fill={isDark ? '#C8A882' : '#FAF0DC'} opacity={isDark ? '0.45' : '0.78'}>
            <polygon points="420,275 375,328 408,322 426,342 454,320 478,324" />
            <polygon points="730,235 668,308 708,298 738,325 768,294 804,310" />
            <polygon points="1055,268 1005,326 1038,318 1062,338 1094,316 1118,328" />
            <polygon points="130,375 94,418 122,412 138,428 164,410" />
          </g>

          {/* 3. Pine Foothill Ridge */}
          <path
            d="M0 560 Q220 465 460 510 T960 495 T1440 535 L1440 640 L0 640 Z"
            fill={isDark ? '#2B1D14' : '#73563E'}
            opacity="0.85"
          />

          {/* Atmospheric Horizon Mist */}
          <rect y="360" width="1440" height="280" fill="url(#wwMist)" />

          {/* 4. Ground & Red-Clay Dusty Road */}
          <rect y="585" width="1440" height="315" fill="url(#wwRoad)" />
          {/* Perspective wagon wheel ruts converging toward town center */}
          <g stroke={isDark ? '#140B07' : '#592B16'} strokeOpacity="0.42" strokeWidth="6" strokeLinecap="round">
            <line x1="650" y1="590" x2="210" y2="900" />
            <line x1="685" y1="590" x2="365" y2="900" />
            <line x1="755" y1="590" x2="1080" y2="900" />
            <line x1="790" y1="590" x2="1250" y2="900" />
          </g>

          {/* 5. Left Wooden Frontier Town Row (SALOON) */}
          <g fill={isDark ? '#1F140E' : '#4E3321'}>
            {/* Saloon Main Facade */}
            <rect x="0" y="388" width="235" height="238" />
            <rect x="0" y="372" width="245" height="18" />
            {/* Porch awning */}
            <polygon points="0,505 268,505 290,535 0,535" fill={isDark ? '#2B1C13' : '#63412B'} />
            {/* Porch posts */}
            <rect x="38" y="535" width="10" height="96" />
            <rect x="118" y="535" width="10" height="96" />
            <rect x="198" y="535" width="10" height="96" />
            <rect x="256" y="535" width="10" height="96" />
            {/* Second adjacent building */}
            <rect x="235" y="425" width="155" height="196" fill={isDark ? '#241710' : '#5A3B26'} />
            <rect x="235" y="414" width="160" height="12" />
            {/* Third smaller distant cabin */}
            <rect x="390" y="478" width="120" height="132" fill={isDark ? '#2C1D14' : '#6C4A32'} />
          </g>
          {/* Warm glowing saloon windows */}
          <g fill="#F0B14A" opacity={isDark ? '0.68' : '0.45'}>
            <rect x="38" y="425" width="32" height="44" rx="2" />
            <rect x="98" y="425" width="32" height="44" rx="2" />
            <rect x="158" y="425" width="32" height="44" rx="2" />
            <rect x="52" y="555" width="52" height="42" rx="2" />
            <rect x="272" y="458" width="28" height="36" rx="2" />
            <rect x="328" y="458" width="28" height="36" rx="2" />
          </g>

          {/* 6. Right Wooden Frontier Town Row (Sheriff Office + Water Tower) */}
          <g fill={isDark ? '#1F140E' : '#4E3321'}>
            <rect x="1175" y="410" width="265" height="225" />
            <polygon points="1165,410 1310,340 1440,410" />
            {/* Porch */}
            <polygon points="1140,518 1440,518 1440,545 1120,545" fill={isDark ? '#2B1C13' : '#63412B'} />
            <rect x="1165" y="545" width="10" height="92" />
            <rect x="1255" y="545" width="10" height="92" />
            <rect x="1350" y="545" width="10" height="92" />
            {/* General Store / Distant buildings */}
            <rect x="1030" y="458" width="145" height="160" fill={isDark ? '#261810' : '#5D3E28'} />
            <rect x="920" y="492" width="110" height="118" fill={isDark ? '#2F1F16' : '#6D4C34'} />
            {/* Wooden Water Tower */}
            <rect x="965" y="345" width="60" height="62" rx="2" fill={isDark ? '#261810' : '#5B3D28'} />
            <polygon points="958,345 995,316 1032,345" fill={isDark ? '#1E120C' : '#472E1D'} />
            <line x1="972" y1="407" x2="964" y2="495" stroke={isDark ? '#1E120C' : '#472E1D'} strokeWidth="5" />
            <line x1="1018" y1="407" x2="1026" y2="495" stroke={isDark ? '#1E120C' : '#472E1D'} strokeWidth="5" />
          </g>
          {/* Warm glowing right windows */}
          <g fill="#F0B14A" opacity={isDark ? '0.68' : '0.42'}>
            <rect x="1215" y="446" width="32" height="42" rx="2" />
            <rect x="1285" y="446" width="32" height="42" rx="2" />
            <rect x="1355" y="446" width="32" height="42" rx="2" />
            <rect x="1065" y="492" width="26" height="32" rx="2" />
            <rect x="1114" y="492" width="26" height="32" rx="2" />
          </g>

          {/* 7. Telegraph Poles & Drooping Wires */}
          <g stroke={isDark ? '#140C08' : '#3B2416'} strokeWidth="4" fill="none" opacity="0.72">
            <line x1="190" y1="220" x2="190" y2="625" strokeWidth="8" />
            <line x1="140" y1="260" x2="240" y2="260" strokeWidth="6" />
            <line x1="470" y1="335" x2="470" y2="600" strokeWidth="5" />
            <line x1="440" y1="358" x2="500" y2="358" strokeWidth="4" />
            <line x1="1240" y1="230" x2="1240" y2="620" strokeWidth="8" />
            <line x1="1192" y1="270" x2="1288" y2="270" strokeWidth="6" />
            {/* Wires */}
            <path d="M0 245 Q95 290 190 260 Q330 335 470 358 Q855 440 1240 270 Q1340 295 1440 250" strokeWidth="1.8" />
            <path d="M0 270 Q95 315 190 264 Q330 352 470 364 Q855 458 1240 276 Q1340 315 1440 278" strokeWidth="1.4" />
          </g>

          {/* 8. Silhouette Wooden Wagon on Right */}
          <g transform="translate(1060, 565)" fill={isDark ? '#160D09' : '#3E2517'} opacity="0.88">
            <rect x="0" y="18" width="96" height="28" rx="2" />
            <circle cx="22" cy="54" r="22" fill="none" stroke="currentColor" strokeWidth="5" color={isDark ? '#160D09' : '#3E2517'} />
            <circle cx="80" cy="54" r="22" fill="none" stroke="currentColor" strokeWidth="5" color={isDark ? '#160D09' : '#3E2517'} />
            <line x1="22" y1="32" x2="22" y2="76" stroke={isDark ? '#160D09' : '#3E2517'} strokeWidth="2.5" />
            <line x1="0" y1="54" x2="44" y2="54" stroke={isDark ? '#160D09' : '#3E2517'} strokeWidth="2.5" />
            <line x1="80" y1="32" x2="80" y2="76" stroke={isDark ? '#160D09' : '#3E2517'} strokeWidth="2.5" />
            <line x1="58" y1="54" x2="102" y2="54" stroke={isDark ? '#160D09' : '#3E2517'} strokeWidth="2.5" />
          </g>
        </svg>
      )}

      {/* Readability gradient vignette keeping cards crisp & grounded */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: isDark
            ? 'radial-gradient(ellipse at 50% 45%, rgba(20,12,8,0.18) 0%, rgba(12,7,4,0.7) 100%)'
            : 'radial-gradient(ellipse at 50% 45%, rgba(247,232,202,0.14) 0%, rgba(44,24,12,0.42) 100%)',
        }}
      />
    </div>
  );
}
