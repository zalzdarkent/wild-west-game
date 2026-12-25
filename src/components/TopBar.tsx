import { useRef } from 'react';
import { HelpCircle, Moon, Sun, User, Volume2, VolumeX } from 'lucide-react';
import { KafeBrandMark } from '../assets/svg/CafeProps';
import { useAppStore } from '../store/AppStore';
import { sfx } from '../audio/sfx';

interface TopBarProps {
  onGoHome: () => void;
  onOpenTopUp: () => void;
}

export function TopBar({ onGoHome }: TopBarProps) {
  const { state, toggleTheme, toggleSfx, setLang, openGuide } = useAppStore();
  const barRef = useRef<HTMLElement>(null);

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
