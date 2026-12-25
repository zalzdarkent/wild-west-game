import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { isImageReady, loadCachedImage } from '../engine/imageCache';

export type CrowdReactionKind = 'hit' | 'big' | 'miss';

export interface CrowdEvent {
  seq: number;
  kind: CrowdReactionKind;
  label?: string;
}

interface SaloonCrowdStageProps {
  bgUrl: string;
  fallbackBgUrl?: string;
  bgFilter?: string;
  event?: CrowdEvent | null;
  lang: 'id' | 'en';
  crowdMode?: 'saloon' | 'prairie';
  children: React.ReactNode;
}

interface SpectatorDef {
  id: string;
  side: 'left' | 'right';
  spriteUrl: string;
  hatColor: string;
  shirtColor: string;
  vestColor: string;
  prop: 'mug' | 'hat' | 'glass';
  delay: number;
}

const SPECTATORS: SpectatorDef[] = [
  {
    id: 'bartender',
    side: 'left',
    spriteUrl: '/assets/ingame/saloon-crowd/bartender.png',
    hatColor: '#2B1D14',
    shirtColor: '#F3E8D2',
    vestColor: '#6B3423',
    prop: 'glass',
    delay: 0,
  },
  {
    id: 'cowboy',
    side: 'right',
    spriteUrl: '/assets/ingame/saloon-crowd/cowboy.png',
    hatColor: '#5C3A21',
    shirtColor: '#D9A76A',
    vestColor: '#3B281B',
    prop: 'mug',
    delay: 0.45,
  },
  {
    id: 'gambler',
    side: 'left',
    spriteUrl: '/assets/ingame/saloon-crowd/gambler.png',
    hatColor: '#1E1A18',
    shirtColor: '#E5DEC9',
    vestColor: '#8B3A2B',
    prop: 'hat',
    delay: 0.9,
  },
];

const CHEER_LINES = {
  id: {
    hit: ['BAGUS!', 'TEPAT!', 'MANTAP!', 'KEREN!'],
    big: ['YEEHAW!', 'JITU SEKALI!', 'LUAR BIASA!', 'SHARPSHOOTER!'],
    miss: ['WADUH!', 'MELESET!', 'AWAS!', 'HAMPIR!'],
  },
  en: {
    hit: ['NICE!', 'CLEAN!', 'SOLID!', 'GOOD SHOT!'],
    big: ['YEEHAW!', 'SHARPSHOOTER!', 'INCREDIBLE!', 'BULLSEYE!'],
    miss: ['OOF!', 'WHOA!', 'WATCH IT!', 'SO CLOSE!'],
  },
};

function SpectatorFigure({
  spec,
  spriteOk,
}: {
  spec: SpectatorDef;
  spriteOk: boolean;
}) {
  if (spriteOk) {
    return (
      <img
        src={spec.spriteUrl}
        alt=""
        draggable={false}
        style={{
          width: '100%',
          height: 'auto',
          maxHeight: 220,
          objectFit: 'contain',
          filter: 'drop-shadow(0 8px 16px rgba(10, 6, 3, 0.65))',
          userSelect: 'none',
        }}
      />
    );
  }

  // Expressive hand-crafted SVG fallback until custom Gemini sprites are added
  return (
    <svg
      viewBox="0 0 120 175"
      width="112"
      height="164"
      aria-hidden="true"
      style={{ filter: 'drop-shadow(0 8px 14px rgba(10, 6, 3, 0.6))' }}
    >
      {/* Shoulders & Vest */}
      <path d="M18 175 C18 118, 34 102, 60 102 C86 102, 102 118, 102 175 Z" fill={spec.shirtColor} stroke="#23160E" strokeWidth="3" />
      <path d="M34 105 L48 175 L24 175 Z" fill={spec.vestColor} stroke="#23160E" strokeWidth="2.5" />
      <path d="M86 105 L72 175 L96 175 Z" fill={spec.vestColor} stroke="#23160E" strokeWidth="2.5" />
      {/* Bandana / Tie */}
      <path d="M46 103 L60 124 L74 103 Z" fill="#B83B2B" stroke="#23160E" strokeWidth="2" />
      {/* Head */}
      <circle cx="60" cy="72" r="24" fill="#E2B28A" stroke="#23160E" strokeWidth="3" />
      {/* Eyes & Mustache */}
      <circle cx="52" cy="70" r="2.6" fill="#23160E" />
      <circle cx="68" cy="70" r="2.6" fill="#23160E" />
      <path d="M47 82 Q60 76 73 82 Q66 88 60 84 Q54 88 47 82 Z" fill="#4A2E1B" />
      {/* Cowboy / Gambler Hat */}
      <ellipse cx="60" cy="52" rx="38" ry="8" fill={spec.hatColor} stroke="#1B120C" strokeWidth="2.8" />
      <path d="M36 50 C38 25, 82 25, 84 50 Z" fill={spec.hatColor} stroke="#1B120C" strokeWidth="2.8" />
      <path d="M38 45 Q60 49 82 45" fill="none" stroke="#D9A441" strokeWidth="3" />
      {/* Raised Arm / Mug / Glass */}
      {spec.prop === 'mug' && (
        <g transform="translate(88, 108)">
          <rect x="0" y="0" width="20" height="24" rx="4" fill="#C98A3A" stroke="#23160E" strokeWidth="2.5" />
          <path d="M20 5 C27 5, 27 19, 20 19" fill="none" stroke="#23160E" strokeWidth="2.5" />
          <ellipse cx="10" cy="1" rx="9" ry="3.5" fill="#FFF4D9" />
        </g>
      )}
      {spec.prop === 'glass' && (
        <g transform="translate(10, 106)">
          <path d="M2 0 L18 0 L15 24 L5 24 Z" fill="rgba(255, 232, 179, 0.75)" stroke="#23160E" strokeWidth="2.2" />
          <ellipse cx="10" cy="2" rx="7" ry="2.5" fill="#FFF8E7" />
        </g>
      )}
    </svg>
  );
}

function PrairieGroupFallback({ side }: { side: 'left' | 'right' }) {
  const people =
    side === 'left'
      ? [
          { x: 18, y: 38, s: 0.78, hat: '#4A2E1B', shirt: '#E5D3B3', vest: '#8C3B2B' },
          { x: 64, y: 30, s: 0.84, hat: '#231914', shirt: '#F4E7CF', vest: '#567350' },
          { x: 112, y: 36, s: 0.8, hat: '#6B4423', shirt: '#D9A76A', vest: '#3B281B' },
          { x: 158, y: 42, s: 0.75, hat: '#36261C', shirt: '#F0DEC0', vest: '#A6632C' },
        ]
      : [
          { x: 18, y: 40, s: 0.76, hat: '#2B1D14', shirt: '#F2E3C6', vest: '#6B3423' },
          { x: 64, y: 32, s: 0.84, hat: '#5C3A21', shirt: '#E2B887', vest: '#3B281B' },
          { x: 112, y: 34, s: 0.82, hat: '#1E1A18', shirt: '#EAE0CC', vest: '#8B3A2B' },
          { x: 158, y: 42, s: 0.74, hat: '#7A5835', shirt: '#F5E8D0', vest: '#567350' },
        ];

  return (
    <svg
      viewBox="0 0 210 130"
      width="205"
      height="126"
      aria-hidden="true"
      style={{ filter: 'drop-shadow(0 6px 14px rgba(10, 6, 3, 0.55))' }}
    >
      {people.map((p, i) => (
        <g key={i} transform={`translate(${p.x}, ${p.y}) scale(${p.s})`}>
          <path d="M-16 86 C-16 46, 34 46, 34 86 Z" fill={p.shirt} stroke="#23160E" strokeWidth="2.5" />
          <path d="M-6 50 L4 86 L-12 86 Z" fill={p.vest} stroke="#23160E" strokeWidth="2" />
          <path d="M24 50 L14 86 L30 86 Z" fill={p.vest} stroke="#23160E" strokeWidth="2" />
          <circle cx="9" cy="30" r="15" fill="#E2B28A" stroke="#23160E" strokeWidth="2.5" />
          <circle cx="4" cy="28" r="1.8" fill="#23160E" />
          <circle cx="14" cy="28" r="1.8" fill="#23160E" />
          <ellipse cx="9" cy="17" rx="24" ry="5.5" fill={p.hat} stroke="#1B120C" strokeWidth="2.2" />
          <path d="M-6 16 C-5 1, 23 1, 24 16 Z" fill={p.hat} stroke="#1B120C" strokeWidth="2.2" />
        </g>
      ))}
    </svg>
  );
}

export function SaloonCrowdStage({
  bgUrl,
  fallbackBgUrl,
  bgFilter,
  event,
  lang,
  crowdMode = 'saloon',
  children,
}: SaloonCrowdStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [activeBgUrl, setActiveBgUrl] = useState(bgUrl);
  const [usingFallbackBg, setUsingFallbackBg] = useState(false);

  useEffect(() => {
    setActiveBgUrl(bgUrl);
    setUsingFallbackBg(false);
  }, [bgUrl]);
  const [loadedSprites, setLoadedSprites] = useState<Record<string, boolean>>({});
  const [prairieSprites, setPrairieSprites] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });
  const [bubble, setBubble] = useState<{ side: 'left' | 'right'; text: string; kind: CrowdReactionKind } | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);

  // Probe optional custom spectator sprites via shared image cache
  useEffect(() => {
    if (crowdMode === 'prairie') {
      const lImg = loadCachedImage('/assets/ingame/prairie-crowd/crowd-left.png');
      if (isImageReady(lImg)) setPrairieSprites((p) => ({ ...p, left: true }));
      else lImg.addEventListener('load', () => setPrairieSprites((p) => ({ ...p, left: true })), { once: true });

      const rImg = loadCachedImage('/assets/ingame/prairie-crowd/crowd-right.png');
      if (isImageReady(rImg)) setPrairieSprites((p) => ({ ...p, right: true }));
      else rImg.addEventListener('load', () => setPrairieSprites((p) => ({ ...p, right: true })), { once: true });
      return;
    }
    SPECTATORS.forEach((s) => {
      const img = loadCachedImage(s.spriteUrl);
      if (isImageReady(img)) {
        setLoadedSprites((prev) => ({ ...prev, [s.id]: true }));
      } else {
        img.addEventListener('load', () => setLoadedSprites((prev) => ({ ...prev, [s.id]: true })), { once: true });
      }
    });
  }, [crowdMode]);

  // Gentle idle saloon sway
  useEffect(() => {
    const ctx = gsap.context(() => {
      if (crowdMode === 'prairie') {
        gsap.to('.crowd-char-prairie-left', {
          y: -5,
          duration: 1.7,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
        gsap.to('.crowd-char-prairie-right', {
          y: -5,
          duration: 1.9,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: 0.4,
        });
        return;
      }
      SPECTATORS.forEach((s) => {
        gsap.to(`.crowd-char-${s.id}`, {
          y: -6,
          rotation: s.side === 'left' ? 1.8 : -1.8,
          duration: 1.6 + s.delay * 0.4,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: s.delay,
        });
      });
    }, stageRef);
    return () => ctx.revert();
  }, [crowdMode]);

  // React to in-game hits, big shots, or misses
  useEffect(() => {
    if (!event) return;
    const pool = CHEER_LINES[lang][event.kind];
    const line = pool[Math.floor(Math.random() * pool.length)];
    const side: 'left' | 'right' = Math.random() < 0.5 ? 'left' : 'right';

    setBubble({ side, text: line, kind: event.kind });
    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => setBubble(null), 1150);

    const ctx = gsap.context(() => {
      if (event.kind === 'big') {
        gsap.fromTo(
          '.crowd-char',
          { y: 0, scale: 1 },
          {
            y: -26,
            scale: 1.08,
            duration: 0.22,
            yoyo: true,
            repeat: 3,
            stagger: 0.05,
            ease: 'power2.out',
            clearProps: 'scale',
          }
        );
      } else if (event.kind === 'hit') {
        gsap.fromTo(
          '.crowd-char',
          { y: 0 },
          {
            y: -14,
            duration: 0.18,
            yoyo: true,
            repeat: 1,
            stagger: 0.06,
            ease: 'power2.out',
          }
        );
      } else {
        gsap.fromTo(
          '.crowd-char',
          { x: 0, rotation: 0 },
          {
            x: -7,
            rotation: -4,
            duration: 0.1,
            yoyo: true,
            repeat: 3,
            ease: 'sine.inOut',
          }
        );
      }
    }, stageRef);

    return () => ctx.revert();
  }, [event?.seq, lang]);

  return (
    <div
      ref={stageRef}
      style={{
        position: 'relative',
        width: '100vw',
        height: '100dvh',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '12px',
        boxSizing: 'border-box',
        backgroundColor: '#1B110A',
      }}
    >
      {/* Full-bleed Saloon / Frontier Webpage Background */}
      <img
        src={activeBgUrl}
        alt=""
        aria-hidden="true"
        onError={() => {
          if (fallbackBgUrl && activeBgUrl !== fallbackBgUrl) {
            setActiveBgUrl(fallbackBgUrl);
            setUsingFallbackBg(true);
          }
        }}
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100dvh',
          objectFit: 'cover',
          objectPosition: 'center',
          filter: usingFallbackBg ? bgFilter : undefined,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Subtle Warm Saloon Edge Vignette */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          background:
            'radial-gradient(circle at center, rgba(20, 12, 6, 0) 58%, rgba(12, 7, 3, 0.38) 100%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Left Saloon Spectators */}
      <div
        className="saloon-crowd-flank saloon-crowd-left"
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: 'clamp(6px, 2vw, 28px)',
          bottom: 10,
          zIndex: 4,
          display: 'flex',
          alignItems: 'flex-end',
          gap: 4,
          pointerEvents: 'none',
        }}
      >
        {crowdMode === 'prairie' ? (
          <div
            className="crowd-char crowd-char-prairie-left"
            style={{ width: 'clamp(170px, 22vw, 290px)', transformOrigin: 'bottom center' }}
          >
            {prairieSprites.left ? (
              <img
                src="/assets/ingame/prairie-crowd/crowd-left.png"
                alt=""
                draggable={false}
                style={{ width: '100%', height: 'auto', maxHeight: 195, objectFit: 'contain', filter: 'drop-shadow(0 8px 16px rgba(10,6,3,0.6))' }}
              />
            ) : (
              <PrairieGroupFallback side="left" />
            )}
          </div>
        ) : (
          SPECTATORS.filter((s) => s.side === 'left').map((s, idx) => (
            <div
              key={s.id}
              className={`crowd-char crowd-char-${s.id}`}
              style={{
                width: idx === 0 ? 'clamp(84px, 11vw, 148px)' : 'clamp(74px, 9.5vw, 128px)',
                marginLeft: idx > 0 ? '-24px' : 0,
                transformOrigin: 'bottom center',
              }}
            >
              <SpectatorFigure spec={s} spriteOk={Boolean(loadedSprites[s.id])} />
            </div>
          ))
        )}

        {bubble?.side === 'left' && (
          <div
            style={{
              position: 'absolute',
              top: -34,
              left: 16,
              padding: '0.32rem 0.7rem',
              borderRadius: 999,
              fontWeight: 800,
              fontSize: '0.82rem',
              letterSpacing: '0.03em',
              whiteSpace: 'nowrap',
              background:
                bubble.kind === 'big'
                  ? '#EAB344'
                  : bubble.kind === 'miss'
                    ? '#B83B2B'
                    : '#FFFBF2',
              color: bubble.kind === 'miss' ? '#FFFBF2' : '#23160E',
              boxShadow: '0 6px 18px rgba(0, 0, 0, 0.4)',
            }}
          >
            {bubble.text}
          </div>
        )}
      </div>

      {/* Right Saloon Spectators */}
      <div
        className="saloon-crowd-flank saloon-crowd-right"
        aria-hidden="true"
        style={{
          position: 'fixed',
          right: 'clamp(6px, 2vw, 28px)',
          bottom: 10,
          zIndex: 4,
          display: 'flex',
          alignItems: 'flex-end',
          pointerEvents: 'none',
        }}
      >
        {crowdMode === 'prairie' ? (
          <div
            className="crowd-char crowd-char-prairie-right"
            style={{ width: 'clamp(170px, 22vw, 290px)', transformOrigin: 'bottom center' }}
          >
            {prairieSprites.right ? (
              <img
                src="/assets/ingame/prairie-crowd/crowd-right.png"
                alt=""
                draggable={false}
                style={{ width: '100%', height: 'auto', maxHeight: 195, objectFit: 'contain', filter: 'drop-shadow(0 8px 16px rgba(10,6,3,0.6))' }}
              />
            ) : (
              <PrairieGroupFallback side="right" />
            )}
          </div>
        ) : (
          SPECTATORS.filter((s) => s.side === 'right').map((s) => (
            <div
              key={s.id}
              className={`crowd-char crowd-char-${s.id}`}
              style={{
                width: 'clamp(86px, 11.5vw, 152px)',
                transformOrigin: 'bottom center',
              }}
            >
              <SpectatorFigure spec={s} spriteOk={Boolean(loadedSprites[s.id])} />
            </div>
          ))
        )}

        {bubble?.side === 'right' && (
          <div
            style={{
              position: 'absolute',
              top: -34,
              right: 12,
              padding: '0.32rem 0.7rem',
              borderRadius: 999,
              fontWeight: 800,
              fontSize: '0.82rem',
              letterSpacing: '0.03em',
              whiteSpace: 'nowrap',
              background:
                bubble.kind === 'big'
                  ? '#EAB344'
                  : bubble.kind === 'miss'
                    ? '#B83B2B'
                    : '#FFFBF2',
              color: bubble.kind === 'miss' ? '#FFFBF2' : '#23160E',
              boxShadow: '0 6px 18px rgba(0, 0, 0, 0.4)',
            }}
          >
            {bubble.text}
          </div>
        )}
      </div>

      {/* Central Game Stage & Floating HUD */}
      <div style={{ position: 'relative', zIndex: 5, width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {children}
      </div>
    </div>
  );
}

