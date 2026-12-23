import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils } from 'three';
import { rig } from '../lib/rig.js';
import { wake } from '../lib/motion.js';
import { useStore } from '../store/useStore.js';

const eased = { x: 0, y: 0, z: 0, w: 0, h: 0, az: 0, el: 0, zoom: 1, shiftX: 0, shiftY: 0 };

/** Drag, wheel and pinch on the lesson canvas. The home page keeps normal scrolling. */
function useGestures(element, enabled) {
  useEffect(() => {
    if (!enabled) return undefined;
    const pointers = new Map();
    let spread = 0;
    let moved = 0;
    const middle = () => {
      const [a, b] = [...pointers.values()];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, spread: Math.hypot(a.x - b.x, a.y - b.y) };
    };
    const down = (e) => {
      if (e.button === 1) e.preventDefault();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = 0;
      if (pointers.size === 2) spread = middle().spread;
    };
    const move = (e) => {
      wake(0.4);
      const last = pointers.get(e.pointerId);
      if (!last) return;
      const [dx, dy] = [e.clientX - last.x, e.clientY - last.y];
      moved += Math.abs(dx) + Math.abs(dy);
      const unit = rig.pose.h / rig.pose.zoom / element.clientHeight;
      if (pointers.size === 2) {
        const before = middle();
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const after = middle();
        rig.pan((after.x - before.x) * unit, (after.y - before.y) * unit * 1.4);
        rig.zoomBy(after.spread / (spread || after.spread));
        spread = after.spread;
        return;
      }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (moved < 5) return;
      if (e.shiftKey || e.buttons === 2 || e.buttons === 4) rig.pan(dx * unit, dy * unit * 1.4);
      else rig.orbit(dx * 0.004, dy * 0.004);
    };
    const up = (e) => pointers.delete(e.pointerId);
    const wheel = (e) => {
      e.preventDefault();
      rig.zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.008 : 0.0011)));
    };
    const fit = () => rig.go('all', { duration: 0.8 });
    const menu = (e) => e.preventDefault();
    const listeners = { pointerdown: down, wheel, dblclick: fit, contextmenu: menu };
    Object.entries(listeners).forEach(([k, f]) => element.addEventListener(k, f, { passive: false }));
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      Object.entries(listeners).forEach(([k, f]) => element.removeEventListener(k, f));
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [element, enabled]);
}

export default function CameraRig() {
  const element = useThree((s) => s.gl.domElement);
  const enabled = useStore((s) => s.route !== 'home');
  useGestures(element, enabled);

  useFrame(({ camera, size }, delta) => {
    rig.compact = size.width < 760;
    const k = rig.snap ? 1 : 1 - Math.exp(-Math.min(delta, 0.05) * 11);
    rig.snap = false;
    let rest = 0;
    Object.keys(eased).forEach((key) => {
      const gap = rig.pose[key] - eased[key];
      eased[key] += gap * k;
      rest += Math.abs(gap);
    });
    if (rest > 0.002) wake(0.2);

    const { x, y, z, w, h, az, el, zoom, shiftX, shiftY } = eased;
    const half = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(h / (2 * half), w / (2 * half * (size.width / size.height))) / zoom;
    camera.position.set(x + Math.sin(az) * Math.cos(el) * distance, y + Math.sin(el) * distance, z + Math.cos(az) * Math.cos(el) * distance);
    camera.lookAt(x, y, z);
    camera.near = Math.max(0.5, distance - 34);
    camera.far = distance + 60;
    camera.setViewOffset(size.width, size.height, -shiftX * size.width, -shiftY * size.height, size.width, size.height);
  });
  return null;
}
