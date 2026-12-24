import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { KafeBrandMark } from '../assets/svg/CafeProps';
import { useAppStore } from '../store/AppStore';
import type { Language } from '../i18n/translations';
import { sfx } from '../audio/sfx';

export function OnboardingModal() {
  const { state, t, completeOnboarding, setLang } = useAppStore();
  const [nickname, setNickname] = useState(state.nickname || '');
  const [lang, setLocalLang] = useState<Language>(state.lang);
  const overlayRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (state.onboardingDone || !overlayRef.current) return;
      gsap.from('.modal-sheet', {
        y: 22,
        scale: 0.95,
        opacity: 0,
        duration: 0.34,
        ease: 'power3.out',
      });
    },
    { scope: overlayRef, dependencies: [state.onboardingDone] }
  );

  if (state.onboardingDone) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sfx.coinTopUp();
    completeOnboarding(nickname.trim() || 'Barista', lang);
  };

  return (
    <div className="modal-backdrop" ref={overlayRef} role="dialog" aria-modal="true">
      <div className="coaster-surface modal-sheet">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1rem' }}>
          <KafeBrandMark className="brand-mark" />
          <div>
            <h2 style={{ fontSize: '1.45rem' }}>{t.onboardingTitle}</h2>
            <p style={{ margin: '0.2rem 0 0', color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
              {t.onboardingDesc}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div>
            <label
              htmlFor="onboarding-nickname"
              style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem', fontSize: '0.9rem' }}
            >
              {t.nicknameLabel}
            </label>
            <input
              id="onboarding-nickname"
              type="text"
              maxLength={20}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={t.nicknamePlaceholder}
              autoFocus
              style={{
                width: '100%',
                minHeight: 44,
                padding: '0.6rem 0.9rem',
                borderRadius: 'var(--radius-md)',
                border: '1.5px solid var(--border-strong)',
                background: 'var(--surface-elevated)',
              }}
            />
          </div>

          <div>
            <span style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem', fontSize: '0.9rem' }}>
              {t.languageLabel}
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              {(['id', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    sfx.tabSwitch();
                    setLocalLang(code);
                    setLang(code);
                  }}
                  className={lang === code ? 'btn btn-secondary' : 'btn btn-outline'}
                >
                  {code === 'id' ? 'Bahasa Indonesia' : 'English'}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ marginTop: '0.25rem' }}>
            {t.startPlaying}
          </button>
        </form>
      </div>
    </div>
  );
}
