import gsap from 'gsap';
import { reducedMotion, wake } from './motion.js';

const LIMITS = { el: [0.2, 1.4], az: [-0.95, 0.95], zoom: [0.45, 2.6] };
const clamp = (v, [a, b]) => Math.min(b, Math.max(a, v));

/**
 * Camera state shared by the lessons (GSAP moves), the home page (scroll) and the reader (drag, wheel, pinch).
 * `pose` is where the camera should be; CameraRig eases the real camera towards it.
 */
export const rig = {
  shots: null,
  pose: { x: 0, y: 1.3, z: 0.9, w: 19, h: 16, az: 0.1, el: 0.8, zoom: 1, shiftX: 0, shiftY: 0 },
  current: 'all',
  compact: false,
  snap: true,

  setShots(shots) {
    this.shots = shots;
  },

  /** `gentle` moves only part of the way on wide screens, where the whole scene is readable anyway. */
  resolve(name, { gentle = false } = {}) {
    const to = this.shots[name] ?? this.shots.all;
    const from = this.shots.all;
    const k = gentle && !this.compact ? 0.42 : this.compact || name === 'all' ? 1 : 0.72;
    const mix = (a, b) => a + (b - a) * k;
    return {
      x: mix(from.target[0], to.target[0]),
      y: mix(from.target[1], to.target[1]),
      z: mix(from.target[2], to.target[2]),
      w: mix(from.w, to.w),
      h: mix(from.h, to.h),
      az: mix(from.az, to.az),
      el: mix(from.el, to.el),
      zoom: 1,
    };
  },

  go(name, options = {}) {
    if (!this.shots) return;
    this.current = name;
    const duration = reducedMotion() ? 0 : (options.duration ?? 1.3);
    gsap.killTweensOf(this.pose);
    gsap.to(this.pose, { ...this.resolve(name, options), shiftX: 0, shiftY: 0, duration, ease: 'power2.inOut', onUpdate: () => wake(0.5) });
    wake(duration + 0.5);
  },

  jump(pose) {
    gsap.killTweensOf(this.pose);
    Object.assign(this.pose, pose);
    this.snap = true;
    wake(0.5);
  },

  take() {
    gsap.killTweensOf(this.pose);
    wake(0.8);
  },
  orbit(dx, dy) {
    this.take();
    this.pose.az = clamp(this.pose.az - dx, LIMITS.az);
    this.pose.el = clamp(this.pose.el + dy, LIMITS.el);
  },
  pan(dx, dy) {
    this.take();
    this.pose.x = clamp(this.pose.x - dx, [-9, 9]);
    this.pose.z = clamp(this.pose.z - dy, [-8, 9]);
  },
  zoomBy(factor, eased = false) {
    this.take();
    const zoom = clamp(this.pose.zoom * factor, LIMITS.zoom);
    if (eased) gsap.to(this.pose, { zoom, duration: 0.4, ease: 'power2.out', onUpdate: () => wake(0.5) });
    else this.pose.zoom = zoom;
  },
};
