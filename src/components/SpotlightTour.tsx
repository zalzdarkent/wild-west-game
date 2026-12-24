import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { sfx } from '../audio/sfx';

export interface TourStep {
  selector: string;
  section: string;
  title: string;
  desc: string;
  gesture?: 'tap' | 'drag';
}

interface SpotlightTourProps {
  active: boolean;
  steps: TourStep[];
  lang: 'id' | 'en';
  onFinish: () => void;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PAD = 8;

export function SpotlightTour({ active, steps, lang, onFinish }: SpotlightTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);

  const currentStep = steps[stepIndex];

  const measureTarget = useCallback(() => {
    if (!active || !currentStep) {
      setRect(null);
      return;
    }
    const el = document.querySelector(currentStep.selector) as HTMLElement | null;
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({
      top: Math.max(4, r.top - PAD),
      left: Math.max(4, r.left - PAD),
      width: Math.min(window.innerWidth - 8, r.width + PAD * 2),
      height: Math.min(window.innerHeight - 8, r.height + PAD * 2),
    });
  }, [active, currentStep]);

  useEffect(() => {
    if (!active) {
      setStepIndex(0);
      setRect(null);
      return;
    }

    const el = currentStep ? (document.querySelector(currentStep.selector) as HTMLElement | null) : null;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 64 || r.bottom > window.innerHeight - 190) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    // Measure immediately and once more after smooth scroll settles
    const t1 = window.setTimeout(measureTarget, 40);
    const t2 = window.setTimeout(measureTarget, 320);

    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [active, currentStep, measureTarget]);

  if (!active || !currentStep) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  // Decide card placement: keep bottom-docked unless spotlight is near bottom
  const placeCardTop = rect ? rect.top + rect.height > window.innerHeight - 230 : false;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={currentStep.title}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 95,
        pointerEvents: 'auto',
      }}
    >
      {/* Dimmer fallback if target element isn't found */}
      {!rect && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(18, 12, 9, 0.72)',
          }}
        />
      )}

      {/* Spotlight Cutout Frame */}
      {rect && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            borderRadius: 16,
            border: '2.5px dashed #F7F1E5',
            boxShadow:
              '0 0 0 9999px rgba(18, 12, 9, 0.74), 0 0 0 5px rgba(200, 90, 50, 0.55)',
            pointerEvents: 'none',
            transition: 'all 0.32s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Animated Ripple + Pointer Hand */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '55%',
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
            }}
          >
            <div className="tour-ripple" />
            <svg
              width="40"
              height="40"
              viewBox="0 0 36 36"
              fill="none"
              className={currentStep.gesture === 'drag' ? 'tour-hand-drag' : 'tour-hand-tap'}
              style={{
                filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.45))',
              }}
            >
              <path
                d="M15 4a2.5 2.5 0 0 1 5 0v10.5l1.3-.4a2.2 2.2 0 0 1 2.7 1.3l.3.8 1.2-.2a2.2 2.2 0 0 1 2.5 1.8l1 6.2a7 7 0 0 1-6.9 8.1h-5.8a7 7 0 0 1-5.6-2.8l-4.2-5.6a2.3 2.3 0 0 1 3.3-3.1l2.2 1.8V4Z"
                fill="#FFFBF2"
                stroke="#2C1E18"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      )}

      {/* Compact Coach-Mark Card */}
      <div
        className="coaster-surface"
        style={{
          position: 'fixed',
          left: '50%',
          transform: 'translateX(-50%)',
          bottom: placeCardTop ? 'auto' : '1.25rem',
          top: placeCardTop ? '1.25rem' : 'auto',
          width: 'min(92vw, 400px)',
          padding: '1rem 1.15rem',
          boxShadow: 'var(--shadow-modal)',
          zIndex: 96,
          background: 'var(--surface-coaster)',
          border: '2px solid var(--accent-primary)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            marginBottom: '0.45rem',
          }}
        >
          <span
            className="badge"
            style={{
              background: 'var(--accent-primary-soft)',
              color: 'var(--accent-primary)',
              fontSize: '0.72rem',
            }}
          >
            {lang === 'id' ? 'Panduan' : 'Guide'} • {stepIndex + 1}/{steps.length}
          </span>

          <button
            type="button"
            onClick={() => {
              sfx.tap();
              setStepIndex(0);
              onFinish();
            }}
            style={{
              minHeight: 32,
              padding: '0.2rem 0.45rem',
              fontSize: '0.82rem',
              fontWeight: 700,
              color: 'var(--ink-secondary)',
            }}
          >
            {lang === 'id' ? 'Lewati' : 'Skip'}
          </button>
        </div>

        <div
          style={{
            fontSize: '0.7rem',
            fontWeight: 800,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: 'var(--ink-secondary)',
            marginBottom: '0.2rem',
          }}
        >
          {currentStep.section}
        </div>

        <h3 style={{ fontSize: '1.12rem', margin: '0 0 0.3rem', color: 'var(--ink-primary)' }}>
          {currentStep.title}
        </h3>
        <p style={{ margin: '0 0 0.9rem', fontSize: '0.88rem', color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
          {currentStep.desc}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          {/* Progress dots */}
          <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
            {steps.map((s, idx) => (
              <span
                key={s.title}
                style={{
                  height: 6,
                  width: idx === stepIndex ? 20 : 6,
                  borderRadius: 999,
                  background: idx === stepIndex ? 'var(--accent-primary)' : 'var(--border-strong)',
                  transition: 'width 0.2s ease, background-color 0.2s ease',
                }}
              />
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.45rem' }}>
            {!isFirst && (
              <button
                type="button"
                className="btn btn-outline"
                style={{ minHeight: 38, padding: '0.35rem 0.75rem', fontSize: '0.84rem' }}
                onClick={() => {
                  sfx.tabSwitch();
                  setStepIndex((i) => Math.max(0, i - 1));
                }}
              >
                <ChevronLeft size={16} />
                {lang === 'id' ? 'Balik' : 'Back'}
              </button>
            )}

            <button
              type="button"
              className="btn btn-primary"
              style={{ minHeight: 38, padding: '0.35rem 0.9rem', fontSize: '0.84rem' }}
              onClick={() => {
                sfx.tap();
                if (isLast) {
                  setStepIndex(0);
                  onFinish();
                } else {
                  setStepIndex((i) => i + 1);
                }
              }}
            >
              {isLast ? (lang === 'id' ? 'Mengerti!' : 'Got it!') : lang === 'id' ? 'Lanjut' : 'Next'}
              {!isLast && <ChevronRight size={16} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
