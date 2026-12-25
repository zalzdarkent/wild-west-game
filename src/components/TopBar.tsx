import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { HelpCircle, Moon, Star, Sun, User, Volume2, VolumeX } from 'lucide-react';
import { KafeBrandMark } from '../assets/svg/CafeProps';
import { useAppStore } from '../store/AppStore';
import { sfx } from '../audio/sfx';

interface TopBarProps {
  onGoHome: () => void;
  onOpenTopUp: () => void;
}

export function TopBar({ onGoHome, onOpenTopUp }: TopBarProps) {
  const { state, t, toggleTheme, toggleSfx, setLang, openGuide } = useAppStore();
  const barRef = useRef<HTMLElement>(null);
  const starPillRef = useRef<HTMLButtonElement>(null);
  const prevStarsRef = useRef(state.stars);
  const [displayStars, setDisplayStars] = useState(state.stars);

  // Star odometer tween whenever balance changes
  useGSAP(
    () => {
      if (prevStarsRef.current === state.stars) return;
      const increased = state.stars > prevStarsRef.current;
      const proxy = { val: prevStarsRef.current };
      prevStarsRef.current = state.stars;

      gsap.to(proxy, {
        val: state.stars,
        duration: 0.55,
        ease: 'power2.out',
        snap: { val: 1 },
        onUpdate: () => setDisplayStars(Math.round(proxy.val)),
      });

      if (increased && starPillRef.current) {
        gsap.fromTo(
          starPillRef.current,
          { scale: 1 },
          { scale: 1.12, duration: 0.16, yoyo: true, repeat: 1, ease: 'back.out(2)' }
        );
      }
    },
    { scope: barRef, dependencies: [state.stars] }
  );

  return (
    <header className="topbar" ref={barRef}>
      <div className="container topbar-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => {
            sfx.tap();
            onGoHome();
          }}
        >
          <KafeBrandMark className="brand-mark" />
          <div>
            <div className="brand-title">Wild West Arcade</div>
            <div className="brand-sub">{state.lang === 'id' ? 'Saloon Tabletop Collection' : 'Frontier Tabletop Collection'}</div>
          </div>
        </button>

        <div className="topbar-actions">
          {state.nickname && (
            <span className="nickname-chip" title={state.nickname}>
              <User size={14} aria-hidden="true" />
              {state.nickname}
            </span>
          )}

          {/* <button
            ref={starPillRef}
            type="button"
            className="star-pill"
            data-tour="star-pill"
            onClick={() => {
              sfx.tap();
              onOpenTopUp();
            }}
            aria-label={`${t.topUp} (${state.stars} Stars)`}
          >
            <Star size={16} fill="var(--accent-star)" color="var(--accent-star)" />
            <span className="font-mono-num">{displayStars}</span>
            <span className="star-pill-plus">+ {t.topUp}</span>
          </button> */}

          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              sfx.tabSwitch();
              setLang(state.lang === 'id' ? 'en' : 'id');
            }}
            aria-label="Toggle Language"
          >
            {state.lang.toUpperCase()}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              toggleSfx();
            }}
            aria-label={state.sfxEnabled ? 'Mute sound' : 'Unmute sound'}
          >
            {state.sfxEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              sfx.tap();
              toggleTheme();
            }}
            aria-label="Toggle Light/Dark theme"
          >
            {state.theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              sfx.tap();
              openGuide();
            }}
            aria-label="Open Guide"
          >
            <HelpCircle size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
