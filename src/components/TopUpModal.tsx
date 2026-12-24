import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { CheckCircle2, History, Minus, Plus, QrCode, Star, X } from 'lucide-react';
import {
  calculateStarPriceIDR,
  formatIDR,
  MAX_CUSTOM_STARS,
  MIN_CUSTOM_STARS,
  STARTER_PACK_PRICE_IDR,
  STARTER_PACK_STARS,
} from '../data/pricing';
import { MockQrisSvg } from '../assets/svg/CafeProps';
import { useAppStore } from '../store/AppStore';
import { sfx } from '../audio/sfx';

interface TopUpModalProps {
  open: boolean;
  onClose: () => void;
}

const E_WALLETS = ['QRIS', 'GoPay', 'OVO', 'DANA'] as const;

export function TopUpModal({ open, onClose }: TopUpModalProps) {
  const { state, t, topUpStars } = useAppStore();
  const [selectedMode, setSelectedMode] = useState<'starter' | 'custom'>('starter');
  const [customStarsInput, setCustomStarsInput] = useState<string>('12');
  const [step, setStep] = useState<'select' | 'checkout' | 'history'>('select');
  const [paymentMethod, setPaymentMethod] = useState<(typeof E_WALLETS)[number]>('QRIS');
  const [justPaidStars, setJustPaidStars] = useState<number | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!open || !modalRef.current) return;
      gsap.from('.modal-sheet', {
        y: 18,
        scale: 0.96,
        opacity: 0,
        duration: 0.28,
        ease: 'power3.out',
      });
    },
    { scope: modalRef, dependencies: [open] }
  );

  if (!open) return null;

  const parsedCustom = Number.parseInt(customStarsInput, 10);
  const customValid =
    Number.isFinite(parsedCustom) &&
    parsedCustom >= MIN_CUSTOM_STARS &&
    parsedCustom <= MAX_CUSTOM_STARS;
  const activeStars =
    selectedMode === 'starter'
      ? STARTER_PACK_STARS
      : customValid
        ? parsedCustom
        : MIN_CUSTOM_STARS;
  const activePrice =
    selectedMode === 'starter'
      ? STARTER_PACK_PRICE_IDR
      : calculateStarPriceIDR(activeStars);

  const handleClose = () => {
    setStep('select');
    setJustPaidStars(null);
    onClose();
  };

  const handleConfirmPayment = () => {
    sfx.coinTopUp();
    topUpStars(activeStars, paymentMethod);
    setJustPaidStars(activeStars);
    setStep('select');
  };

  return (
    <div
      className="modal-backdrop"
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="topup-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="coaster-surface modal-sheet">
        <div className="modal-header">
          <div>
            <h2 id="topup-title" style={{ fontSize: '1.4rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Star size={20} fill="var(--accent-star)" color="var(--accent-star)" />
              {t.topUpModalTitle}
            </h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
              {t.topUpModalDesc}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                sfx.tabSwitch();
                setStep((s) => (s === 'history' ? 'select' : 'history'));
              }}
              aria-label={t.topUpHistory}
              style={{ minWidth: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <History size={19} />
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                sfx.tap();
                handleClose();
              }}
              aria-label="Close"
              style={{ minWidth: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {justPaidStars !== null && step === 'select' && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent-secondary-soft)',
              color: 'var(--accent-secondary)',
              fontWeight: 700,
              marginBottom: '1rem',
            }}
          >
            <CheckCircle2 size={18} />
            <span>
              {state.lang === 'id'
                ? `Berhasil! +${justPaidStars}★ telah ditambahkan ke saldomu.`
                : `Success! +${justPaidStars}★ credited to your balance.`}
            </span>
          </div>
        )}

        {step === 'history' ? (
          <div>
            <h3 style={{ fontSize: '1.05rem', marginBottom: '0.75rem' }}>{t.topUpHistory}</h3>
            {state.topUpHistory.length === 0 ? (
              <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>{t.noHistory}</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: 300, overflowY: 'auto' }}>
                {state.topUpHistory.map((tx) => (
                  <div
                    key={tx.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.65rem 0.85rem',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--surface-muted)',
                      border: '1px solid var(--border-coaster)',
                    }}
                  >
                    <div>
                      <div className="font-mono-num" style={{ fontWeight: 700 }}>
                        +{tx.stars}★ • {tx.method}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)' }}>
                        {new Date(tx.timestamp).toLocaleString(state.lang === 'id' ? 'id-ID' : 'en-US')}
                      </div>
                    </div>
                    <div className="font-mono-num" style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
                      {formatIDR(tx.priceIDR)}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              className="btn btn-outline"
              style={{ width: '100%', marginTop: '1rem' }}
              onClick={() => setStep('select')}
            >
              {t.cancel}
            </button>
          </div>
        ) : step === 'checkout' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--surface-muted)',
                border: '1px solid var(--border-coaster)',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontWeight: 700,
                  marginBottom: '0.75rem',
                }}
              >
                <QrCode size={17} />
                {t.checkoutTitle}
              </div>

              <MockQrisSvg seed={activeStars * 1000 + activePrice} />

              <div className="font-mono-num" style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: '0.75rem' }}>
                {activeStars}★ = {formatIDR(activePrice)}
              </div>
              <p style={{ margin: '0.35rem 0 0', fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                {t.checkoutScanHint}
              </p>
            </div>

            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.45rem' }}>
                {t.checkoutMethod}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.45rem' }}>
                {E_WALLETS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={paymentMethod === m ? 'btn btn-secondary' : 'btn btn-outline'}
                    style={{ padding: '0.45rem 0.5rem', fontSize: '0.84rem' }}
                    onClick={() => {
                      sfx.tabSwitch();
                      setPaymentMethod(m);
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.65rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                style={{ flex: 1 }}
                onClick={() => {
                  sfx.tap();
                  setStep('select');
                }}
              >
                {t.cancel}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 2 }}
                onClick={handleConfirmPayment}
              >
                {t.confirmPayment}
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* STRICT RULE: ONLY ONE fixed starter package (6★ = Rp 10.000) */}
            <button
              type="button"
              onClick={() => {
                sfx.tabSwitch();
                setSelectedMode('starter');
              }}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '1rem 1.15rem',
                borderRadius: 'var(--radius-md)',
                background:
                  selectedMode === 'starter' ? 'var(--accent-primary-soft)' : 'var(--surface-elevated)',
                border: `2px solid ${
                  selectedMode === 'starter' ? 'var(--accent-primary)' : 'var(--border-coaster)'
                }`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: 'var(--accent-primary)',
                  }}
                >
                  {t.starterPackBadge}
                </div>
                <div className="font-display" style={{ fontSize: '1.2rem', fontWeight: 700 }}>
                  {t.starterPackTitle}: {STARTER_PACK_STARS}★
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                  {t.starterPackSub}
                </div>
              </div>
              <div className="font-mono-num" style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                {formatIDR(STARTER_PACK_PRICE_IDR)}
              </div>
            </button>

            {/* Custom Star Top-Up Converter (min 6★) */}
            <div
              onClick={() => setSelectedMode('custom')}
              style={{
                padding: '1rem 1.15rem',
                borderRadius: 'var(--radius-md)',
                background:
                  selectedMode === 'custom' ? 'var(--accent-star-soft)' : 'var(--surface-elevated)',
                border: `2px solid ${
                  selectedMode === 'custom' ? 'var(--accent-star)' : 'var(--border-coaster)'
                }`,
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: '0.2rem' }}>{t.customTopUpTitle}</div>
              <label
                htmlFor="custom-stars-input"
                style={{ display: 'block', fontSize: '0.82rem', color: 'var(--ink-secondary)', marginBottom: '0.6rem' }}
              >
                {t.customTopUpLabel}
              </label>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  aria-label="Decrease stars"
                  style={{ minWidth: 44, padding: 0 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    sfx.tap();
                    setSelectedMode('custom');
                    const next = Math.max(MIN_CUSTOM_STARS, (customValid ? parsedCustom : MIN_CUSTOM_STARS) - 1);
                    setCustomStarsInput(String(next));
                  }}
                >
                  <Minus size={16} />
                </button>

                <input
                  id="custom-stars-input"
                  type="number"
                  min={MIN_CUSTOM_STARS}
                  max={MAX_CUSTOM_STARS}
                  value={customStarsInput}
                  onFocus={() => setSelectedMode('custom')}
                  onChange={(e) => {
                    setSelectedMode('custom');
                    setCustomStarsInput(e.target.value);
                  }}
                  className="font-mono-num"
                  style={{
                    flex: 1,
                    minHeight: 44,
                    textAlign: 'center',
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    borderRadius: 'var(--radius-md)',
                    border: '1.5px solid var(--border-strong)',
                    background: 'var(--surface-elevated)',
                  }}
                />

                <button
                  type="button"
                  className="btn btn-outline"
                  aria-label="Increase stars"
                  style={{ minWidth: 44, padding: 0 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    sfx.tap();
                    setSelectedMode('custom');
                    const next = Math.min(MAX_CUSTOM_STARS, (customValid ? parsedCustom : MIN_CUSTOM_STARS) + 1);
                    setCustomStarsInput(String(next));
                  }}
                >
                  <Plus size={16} />
                </button>
              </div>

              {selectedMode === 'custom' && !customValid && (
                <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.45rem', fontWeight: 600 }}>
                  {state.lang === 'id'
                    ? `Minimal ${MIN_CUSTOM_STARS}★ dan maksimal ${MAX_CUSTOM_STARS}★.`
                    : `Minimum ${MIN_CUSTOM_STARS}★ and maximum ${MAX_CUSTOM_STARS}★.`}
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: '0.75rem',
                  paddingTop: '0.65rem',
                  borderTop: '1px dashed var(--border-coaster)',
                }}
              >
                <span style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
                  {customValid ? `${parsedCustom}★` : `${MIN_CUSTOM_STARS}★`} →
                </span>
                <span className="font-mono-num" style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
                  {formatIDR(calculateStarPriceIDR(customValid ? parsedCustom : MIN_CUSTOM_STARS))}
                </span>
              </div>
            </div>

            {/* Summary & Pay CTA */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--surface-muted)',
              }}
            >
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>{t.totalPrice}</div>
                <div className="font-mono-num" style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                  {activeStars}★ • {formatIDR(activePrice)}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={selectedMode === 'custom' && !customValid}
                onClick={() => {
                  sfx.tap();
                  setStep('checkout');
                }}
              >
                {t.payNow}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
