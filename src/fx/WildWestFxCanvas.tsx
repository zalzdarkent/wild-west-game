import { useEffect, useRef } from 'react';

/**
 * Fullscreen Fixed FX Overlay Canvas (inspired by gamenostalgia.id's sakuga-fx).
 * Renders tactile Wild West after-click bursts (dust rings, brass sparks, star
 * confetti) and subtle prairie dust mouse trails with zero React re-renders
 * and automatic sleep when idle (0% CPU when no particles are active).
 */

interface Spark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
  shape: 'dot' | 'star' | 'streak';
}

interface Ring {
  active: boolean;
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

const MAX_SPARKS = 128;
const MAX_RINGS = 16;

export function WildWestFxCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const sparks: Spark[] = Array.from({ length: MAX_SPARKS }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      life: 0,
      maxLife: 0.4,
      color: '#EAB344',
      gravity: 160,
      shape: 'dot',
    }));

    const rings: Ring[] = Array.from({ length: MAX_RINGS }, () => ({
      active: false,
      x: 0,
      y: 0,
      r: 4,
      maxR: 36,
      life: 0,
      maxLife: 0.35,
      color: '#EAB344',
      lineWidth: 2,
    }));

    let rafId: number | null = null;
    let lastTime = 0;
    let lastTrailTime = 0;
    let lastTrailX = -999;
    let lastTrailY = -999;

    const spawnSpark = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      maxLife: number,
      color: string,
      gravity: number,
      shape: Spark['shape']
    ) => {
      for (let i = 0; i < MAX_SPARKS; i++) {
        const s = sparks[i];
        if (!s.active) {
          s.active = true;
          s.x = x;
          s.y = y;
          s.vx = vx;
          s.vy = vy;
          s.size = size;
          s.life = maxLife;
          s.maxLife = maxLife;
          s.color = color;
          s.gravity = gravity;
          s.shape = shape;
          return;
        }
      }
    };

    const spawnRing = (x: number, y: number, maxR: number, maxLife: number, color: string, lineWidth = 2) => {
      for (let i = 0; i < MAX_RINGS; i++) {
        const r = rings[i];
        if (!r.active) {
          r.active = true;
          r.x = x;
          r.y = y;
          r.r = 4;
          r.maxR = maxR;
          r.life = maxLife;
          r.maxLife = maxLife;
          r.color = color;
          r.lineWidth = lineWidth;
          return;
        }
      }
    };

    const drawStar = (cx: number, cy: number, outerR: number) => {
      const innerR = outerR * 0.45;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const rad = i % 2 === 0 ? outerR : innerR;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      let anyActive = false;

      // Update & draw expanding dust/shockwave rings
      for (let i = 0; i < MAX_RINGS; i++) {
        const ring = rings[i];
        if (!ring.active) continue;
        ring.life -= dt;
        if (ring.life <= 0) {
          ring.active = false;
          continue;
        }
        anyActive = true;
        const p = 1 - ring.life / ring.maxLife;
        const ease = 1 - (1 - p) * (1 - p);
        ring.r = 4 + (ring.maxR - 4) * ease;
        ctx.globalAlpha = (1 - p) * 0.72;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = Math.max(0.5, ring.lineWidth * (1 - p * 0.6));
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Update & draw sparks / dust / stars
      for (let i = 0; i < MAX_SPARKS; i++) {
        const s = sparks[i];
        if (!s.active) continue;
        s.life -= dt;
        if (s.life <= 0) {
          s.active = false;
          continue;
        }
        anyActive = true;
        s.vy += s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const alpha = Math.max(0, s.life / s.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;

        if (s.shape === 'star') {
          drawStar(s.x, s.y, s.size * (0.65 + alpha * 0.45));
        } else if (s.shape === 'streak') {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = Math.max(1, s.size * 0.55);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x - s.vx * 0.028, s.y - s.vy * 0.028);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;

      if (anyActive) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const ensureLoop = () => {
      if (rafId === null) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      // Avoid distracting bursts inside active gameplay canvases
      if (target && target.tagName === 'CANVAS') return;

      const x = e.clientX;
      const y = e.clientY;
      const btn = target?.closest('button, a, [role="button"]') as HTMLElement | null;
      const isStarOrGacha = Boolean(
        btn &&
          (btn.classList.contains('star-pill') ||
            btn.classList.contains('btn-gold') ||
            btn.classList.contains('gacha-banner'))
      );

      if (isStarOrGacha) {
        spawnRing(x, y, 48, 0.42, '#EAB344', 2.8);
        spawnRing(x, y, 28, 0.28, '#FFFBF0', 2);
        for (let i = 0; i < 12; i++) {
          const ang = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.35;
          const spd = 95 + Math.random() * 115;
          spawnSpark(
            x,
            y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd - 35,
            i % 2 === 0 ? 5.8 : 3.5,
            0.48 + Math.random() * 0.22,
            i % 3 === 0 ? '#FFF3C4' : i % 3 === 1 ? '#EAB344' : '#C93B31',
            220,
            i % 2 === 0 ? 'star' : 'streak'
          );
        }
      } else if (btn) {
        spawnRing(x, y, 36, 0.34, '#DC643E', 2.4);
        for (let i = 0; i < 8; i++) {
          const ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.45;
          const spd = 85 + Math.random() * 85;
          spawnSpark(
            x,
            y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd - 20,
            3.2,
            0.34 + Math.random() * 0.16,
            i % 2 === 0 ? '#EAB344' : '#F4E7CF',
            190,
            'streak'
          );
        }
      } else {
        // Subtle parchment dust puff on empty background clicks
        spawnRing(x, y, 24, 0.36, '#C4A478', 1.8);
        for (let i = 0; i < 5; i++) {
          const ang = (Math.PI * 2 * i) / 5 + Math.random() * 0.5;
          const spd = 35 + Math.random() * 45;
          spawnSpark(
            x,
            y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd - 14,
            3.2,
            0.32 + Math.random() * 0.15,
            i % 2 === 0 ? '#EAB344' : '#C4A478',
            45,
            'dot'
          );
        }
      }

      ensureLoop();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (document.body.getAttribute('data-game-active') === 'true') return;

      const now = performance.now();
      if (now - lastTrailTime < 28) return;
      const dist = Math.hypot(e.clientX - lastTrailX, e.clientY - lastTrailY);
      if (dist < 12) return;

      lastTrailTime = now;
      lastTrailX = e.clientX;
      lastTrailY = e.clientY;

      spawnSpark(
        e.clientX + (Math.random() - 0.5) * 6,
        e.clientY + (Math.random() - 0.5) * 6,
        (Math.random() - 0.5) * 18,
        -18 - Math.random() * 20,
        2.6 + Math.random() * 1.4,
        0.42 + Math.random() * 0.18,
        Math.random() < 0.55 ? '#EAB344' : '#C9AD86',
        -10,
        'dot'
      );
      ensureLoop();
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
        pointerEvents: 'none',
        zIndex: 120,
      }}
    />
  );
}
