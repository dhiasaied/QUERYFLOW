import { ExtrudeGeometry, LatheGeometry, Shape, Vector2 } from 'three';

const cache = new Map();
const cached = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};

export function roundedShape(w, h, r) {
  const s = new Shape();
  const [x, y] = [w / 2, h / 2];
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  s.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

/**
 * Rounded slab centred on the origin, front face towards +z.
 * Group 0 is the flat face with 0..1 UVs for a printed texture, group 1 is the bevelled side.
 */
export function slab(w, h, d, r = 0.1, bevel = 0.025) {
  const key = ['slab', w, h, d, r, bevel].map((v) => (typeof v === 'number' ? v.toFixed(2 + (v < 0.1)) : v)).join();
  return cached(key, () => {
    const [fw, fh] = [w - bevel * 2, h - bevel * 2];
    const g = new ExtrudeGeometry(roundedShape(fw, fh, Math.max(0.01, r - bevel)), {
      depth: d - bevel * 2,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: 5,
    });
    g.translate(0, 0, -d / 2 + bevel);
    const [pos, uv] = [g.attributes.position, g.attributes.uv];
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / fw + 0.5, pos.getY(i) / fh + 0.5);
    return g;
  });
}

/** Turned object from a profile of [radius, height] pairs. */
export const lathe = (key, points, segments = 40) =>
  cached(`lathe:${key}`, () => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), segments));

export const once = cached;
