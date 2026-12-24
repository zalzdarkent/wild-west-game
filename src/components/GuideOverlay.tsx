import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ChevronRight, Sparkles, X } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { sfx } from '../audio/sfx';

export function GuideOverlay() {
  const { state, t, completeGuide } = useAppStore();
  const [stepIndex, setStepIndex] = useState(0);
  const overlayRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!state.onboardingDone || state.guideDone) return;
      gsap.from('.guide-card-anim', {
        y: 16,
        scale: 0.96,
        opacity: 0,
        duration: 0.28,
        ease: 'power2.out',
      });
    },
    { scope: overlayRef, dependencies: [stepIndex, state.onboardingDone, state.guideDone] }
  );

  if (!state.onboardingDone || state.guideDone) return null;

  const steps = t.guideSteps;
  const current = steps[stepIndex] ?? steps[0];
  const isLast = stepIndex === steps.length - 1;

  return (
    <div className="modal-backdrop" ref={overlayRef} role="dialog" aria-modal="true">
      <div className="coaster-surface modal-sheet guide-card-anim">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={20} color="var(--accent-star)" />
            <span className="font-mono-num" style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
              {stepIndex + 1} / {steps.length}
            </span>
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              sfx.tap();
              setStepIndex(0);
              completeGuide();
            }}
            aria-label={t.guideSkip}
            style={{ minWidth: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <X size={20} />
          </button>
        </div>

        <h2 style={{ fontSize: '1.35rem', marginBottom: '0.5rem' }}>{current.title}</h2>
        <p style={{ margin: '0 0 1.25rem', color: 'var(--ink-secondary)', maxWidth: '58ch' }}>
          {current.desc}
        </p>

        {/* Progress dots */}
        <div style={{ display: 'flex', gap: '0.45rem', marginBottom: '1.25rem' }}>
          {steps.map((s, idx) => (
            <span
              key={s.title}
              style={{
                height: 6,
                flex: 1,
                borderRadius: 999,
                background: idx <= stepIndex ? 'var(--accent-primary)' : 'var(--border-coaster)',
                transition: 'background-color 0.2s ease',
              }}
            />
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              sfx.tap();
              setStepIndex(0);
              completeGuide();
            }}
          >
            {t.guideSkip}
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              sfx.tap();
              if (isLast) {
                setStepIndex(0);
                completeGuide();
              } else {
                setStepIndex((i) => i + 1);
              }
            }}
          >
            {isLast ? t.guideDone : t.guideNext}
            {!isLast && <ChevronRight size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}
