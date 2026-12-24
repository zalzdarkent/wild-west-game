/**
 * Shared 60FPS Fixed-Timestep Canvas Loop & HiDPI Canvas Helper.
 * Guarantees smooth, deterministic gameplay with clamped frame delta
 * and automatic pause when the browser tab is hidden.
 */

export const FIXED_DT = 1 / 60;
const MAX_FRAME_DT = 0.05; // Clamp to 50ms to prevent spiral of death on tab switch

export interface LoopCallbacks {
  update: (dt: number) => void;
  render: (alpha: number) => void;
}

export function createFixedLoop({ update, render }: LoopCallbacks) {
  let rafId: number | null = null;
  let running = false;
  let lastTime = 0;
  let accumulator = 0;

  const onVisibilityChange = () => {
    if (!document.hidden && running) {
      lastTime = performance.now();
      accumulator = 0;
    }
  };

  const frame = (now: number) => {
    if (!running) return;
    if (document.hidden) {
      rafId = requestAnimationFrame(frame);
      return;
    }

    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), MAX_FRAME_DT);
    accumulator += dt;

    while (accumulator >= FIXED_DT) {
      update(FIXED_DT);
      accumulator -= FIXED_DT;
    }

    render(accumulator / FIXED_DT);
    rafId = requestAnimationFrame(frame);
  };

  return {
    start() {
      if (running) return;
      running = true;
      lastTime = performance.now();
      accumulator = 0;
      document.addEventListener('visibilitychange', onVisibilityChange);
      rafId = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
  };
}

/**
 * Configures a Canvas 2D backing store at logical (width, height) scaled by
 * capped DPR (<= 2) for crisp visuals and guaranteed 60fps fill-rate on mobile.
 */
export function setupHiDPICanvas(
  canvas: HTMLCanvasElement,
  logicalWidth: number,
  logicalHeight: number,
  minScale = 1
): CanvasRenderingContext2D {
  const dpr = Math.max(minScale, Math.min(window.devicePixelRatio || 1, 2));
  canvas.width = Math.round(logicalWidth * dpr);
  canvas.height = Math.round(logicalHeight * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
