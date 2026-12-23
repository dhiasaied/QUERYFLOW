import gsap from 'gsap';

/**
 * The canvas renders on demand. `wake(seconds)` keeps frames coming for a while;
 * once nothing has asked for them, the GPU goes idle.
 */
let until = 0;
export const wake = (seconds = 0.6) => {
  until = Math.max(until, performance.now() + seconds * 1000);
};
export const isAwake = () => performance.now() < until;

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const backOut = gsap.parseEase('back.out(1.6)');
export const easeInOut = gsap.parseEase('power2.inOut');

/** Progress of item `i` of `n` when a shared 0..1 progress is dealt out one after another. */
export const stagger = (progress, i, n, overlap = 0.5) => {
  const span = 1 / (1 + (Math.max(n, 1) - 1) * (1 - overlap));
  return clamp01((progress - i * span * (1 - overlap)) / span);
};

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
