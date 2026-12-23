import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { formatValue } from '../sql/index.js';

export const SANS = "'Schibsted Grotesk Variable', sans-serif";
export const MONO = "'JetBrains Mono Variable', monospace";

/** Canvas text falls back silently if a face is missing, so the scene waits for both. */
export const loadFonts = () =>
  Promise.all([`700 40px ${SANS}`, `500 40px ${SANS}`, `600 40px ${MONO}`, `800 40px ${MONO}`].map((f) => document.fonts.load(f))).catch(() => {});

let anisotropy = 4;
export const setAnisotropy = (v) => (anisotropy = Math.min(8, v));

/** A texture painted with canvas 2D, in world units: `draw(ctx, w, h)` uses the same numbers as the mesh. */
export function usePainted(w, h, draw, deps, density = 150) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * density);
    canvas.height = Math.round(h * density);
    const ctx = canvas.getContext('2d');
    ctx.scale(density, density);
    ctx.textBaseline = 'middle';
    draw(ctx, w, h);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = anisotropy;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h, density, ...deps]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

const UNIT = 100;

/**
 * Writes text sized in world units. Glyphs are laid out at a hundred times that size,
 * because browsers round the metrics of fonts smaller than a pixel.
 * Returns the width it used.
 */
export function write(ctx, text, x, y, { size, weight = 600, family = MONO, color, max = Infinity, align = 'left' }) {
  ctx.save();
  ctx.scale(1 / UNIT, 1 / UNIT);
  ctx.font = `${weight} ${size * UNIT}px ${family}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  let fitted = String(text);
  if (ctx.measureText(fitted).width > max * UNIT) {
    while (fitted.length > 1 && ctx.measureText(`${fitted}…`).width > max * UNIT) fitted = fitted.slice(0, -1);
    fitted += '…';
  }
  ctx.fillText(fitted, x * UNIT, y * UNIT);
  const { width } = ctx.measureText(fitted);
  ctx.restore();
  return width / UNIT;
}

export function pill(ctx, x, y, w, h, fill, r = h / 2) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** Paints one table row. `look` is idle, kept or dropped. */
export function paintRow(ctx, w, h, { values, columns, widths, look, touched = {}, changed = [], colors: c }) {
  ctx.fillStyle = { idle: c.face, kept: c.kept, dropped: c.dropped }[look];
  ctx.fillRect(0, 0, w, h);
  let x = 0;
  columns.forEach((column, i) => {
    const value = values[i];
    if (changed.includes(column)) {
      ctx.fillStyle = c.gold;
      ctx.fillRect(x + 0.04, 0, widths[i] - 0.08, h);
    }
    const tested = touched[column] === 'tested';
    const color = look === 'dropped' ? c.droppedText : tested ? c.coralText : c.ink;
    if (value === null) {
      ctx.strokeStyle = look === 'dropped' ? c.droppedText : c.muted;
      ctx.lineWidth = 0.016;
      ctx.setLineDash([0.05, 0.04]);
      ctx.beginPath();
      ctx.roundRect(x + 0.1, h / 2 - 0.15, 0.66, 0.32, 0.08);
      ctx.stroke();
      ctx.setLineDash([]);
      write(ctx, 'NULL', x + 0.18, h / 2 + 0.01, { size: 0.2, weight: 700, color: ctx.strokeStyle });
    } else write(ctx, formatValue(value), x + 0.15, h / 2 + 0.01, { size: 0.25, weight: tested ? 800 : 700, color, max: widths[i] - 0.2 });
    x += widths[i];
  });
  if (look === 'dropped') {
    ctx.fillStyle = c.droppedText;
    ctx.fillRect(0.12, h / 2, w - 0.3, 0.018);
  }
}

export function paintHeader(ctx, w, h, { columns, widths, touched = {}, colors: c }) {
  let x = 0;
  columns.forEach((column, i) => {
    write(ctx, column, x + 0.15, h / 2, {
      size: 0.178,
      weight: touched[column] ? 800 : 700,
      color: touched[column] ? c.coralText : c.muted,
      max: widths[i] - 0.14,
    });
    x += widths[i];
  });
}
