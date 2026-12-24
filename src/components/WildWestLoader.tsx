import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

/**
 * Wild West Boot Loading Screen:
 * Spinning 6-chamber brass revolver cylinder + burning dynamite fuse progress
 * bar + swinging saloon-door split reveal exit (GPU transforms only).
 */
export function WildWestLoader() {
  const [done, setDone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const leftDoorRef = useRef<HTMLDivElement>(null);
  const rightDoorRef = useRef<HTMLDivElement>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const fuseBarRef = useRef<HTMLDivElement>(null);
  const cylinderRef = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setDone(true);
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => setDone(true),
      });

      // Step-rotate revolver cylinder + fill burning fuse
      tl.to(
        cylinderRef.current,
        {
          rotation: 360,
          duration: 0.95,
          ease: 'steps(6)',
        },
        0
      )
        .fromTo(
          fuseBarRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.95, ease: 'power1.inOut', transformOrigin: 'left center' },
          0
        )
        .to(centerRef.current, { opacity: 0, scale: 0.92, duration: 0.22, ease: 'power2.in' }, '+=0.08')
        // Swinging saloon doors split apart
        .to(
          leftDoorRef.current,
          { xPercent: -102, duration: 0.56, ease: 'power3.inOut' },
          '<0.06'
        )
        .to(
          rightDoorRef.current,
          { xPercent: 102, duration: 0.56, ease: 'power3.inOut' },
          '<'
        );
    },
    { scope: rootRef }
  );

  if (done) return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
        display: 'flex',
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      {/* Left Saloon Door */}
      <div
        ref={leftDoorRef}
        style={{
          flex: 1,
          background:
            'repeating-linear-gradient(90deg, #1F140E 0px, #1F140E 46px, #140D09 46px, #140D09 49px)',
          borderRight: '3px solid #876542',
          boxShadow: 'inset -24px 0 60px rgba(0,0,0,0.65)',
          willChange: 'transform',
        }}
      />

      {/* Right Saloon Door */}
      <div
        ref={rightDoorRef}
        style={{
          flex: 1,
          background:
            'repeating-linear-gradient(90deg, #1F140E 0px, #1F140E 46px, #140D09 46px, #140D09 49px)',
          borderLeft: '3px solid #876542',
          boxShadow: 'inset 24px 0 60px rgba(0,0,0,0.65)',
          willChange: 'transform',
        }}
      />

      {/* Center Emblem & Burning Fuse */}
      <div
        ref={centerRef}
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          padding: '1.5rem',
          textAlign: 'center',
        }}
      >
        <svg
          ref={cylinderRef}
          width="82"
          height="82"
          viewBox="0 0 80 80"
          fill="none"
          style={{ willChange: 'transform' }}
        >
          <circle cx="40" cy="40" r="35" fill="#2A1B13" stroke="#EAB344" strokeWidth="3.5" />
          <circle cx="40" cy="40" r="9" fill="#EAB344" />
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const cx = 40 + Math.cos(rad) * 20;
            const cy = 40 + Math.sin(rad) * 20;
            return (
              <circle
                key={deg}
                cx={cx}
                cy={cy}
                r="7.5"
                fill="#120C09"
                stroke="#C98F22"
                strokeWidth="2"
              />
            );
          })}
        </svg>

        <div>
          <div
            className="font-western"
            style={{
              fontSize: 'clamp(1.6rem, 4.5vw, 2.5rem)',
              color: '#F4E7CF',
              textShadow: '0 3px 12px rgba(0,0,0,0.6)',
              lineHeight: 1.1,
            }}
          >
            WILD WEST ARCADE
          </div>
          <div
            style={{
              fontSize: '0.78rem',
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: '#EAB344',
              fontWeight: 700,
              marginTop: '0.35rem',
            }}
          >
            Saloon Tabletop Collection
          </div>
        </div>

        {/* Burning Fuse Progress Bar */}
        <div
          style={{
            width: 'min(260px, 72vw)',
            height: 7,
            background: '#3B281B',
            border: '1.5px solid #876542',
            borderRadius: 2,
            overflow: 'hidden',
          }}
        >
          <div
            ref={fuseBarRef}
            style={{
              width: '100%',
              height: '100%',
              background: 'linear-gradient(90deg, #8C1F1A 0%, #DC643E 65%, #FFE49E 100%)',
              willChange: 'transform',
            }}
          />
        </div>
      </div>
    </div>
  );
}
