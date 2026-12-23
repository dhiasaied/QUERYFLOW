import { memo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CARD, cardPosition } from '../lib/layout.js';
import { slab } from '../lib/geometry.js';
import { SANS, MONO, pill, usePainted, write } from '../lib/textures.js';
import { flow } from '../lib/director.js';
import { backOut, clamp01, stagger, wake } from '../lib/motion.js';
import { same, useStore } from '../store/useStore.js';
import { useColors } from './theme.js';
import { Legs } from './Board.jsx';
import { ceramics, metals } from './materials.js';
import Product from './Products.jsx';

const BEFORE_CARDS = new Set(['ready', 'write', 'query', 'scan', 'copy', 'deliver']);

function paintPage(ctx, w, h, page, busy, c) {
  ctx.fillStyle = c.board;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = c.chip;
  ctx.fillRect(0, 0, w, 0.56);
  [c.coral, c.gold, '#4fae7d'].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0.32 + i * 0.24, 0.28, 0.075, 0, 7);
    ctx.fill();
  });
  pill(ctx, 1.15, 0.12, w - 1.5, 0.33, c.board, 0.1);
  write(ctx, 'slowpour.example/gear', 1.32, 0.29, { size: 0.165, color: c.muted });
  const title = page.title[0].toUpperCase() + page.title.slice(1);
  write(ctx, title, 0.3, 0.94, { size: 0.36, weight: 800, family: SANS, color: c.ink, max: w - 2.4 });
  const caption = busy ? 'Asking the database…' : (page.caption ?? 'Nothing asked yet');
  write(ctx, caption, w - 0.3, 0.95, { size: 0.19, weight: 600, family: SANS, color: busy ? c.coralText : c.muted, align: 'right' });
  if (page.status !== 'ready') {
    for (let i = 0; i < 6; i++) {
      const x = w / 2 + (i % 2 ? 0.5 : -0.5) * CARD.pitchX - CARD.w / 2;
      const y = 1.6 + Math.floor(i / 2) * CARD.pitchY;
      ctx.strokeStyle = c.faint;
      ctx.lineWidth = 0.025;
      ctx.setLineDash([0.1, 0.08]);
      ctx.beginPath();
      ctx.roundRect(x + 0.05, y, CARD.w - 0.1, CARD.h, 0.16);
      ctx.stroke();
      ctx.setLineDash([]);
      if (page.status === 'waiting') {
        pill(ctx, x + 0.25, y + 0.32, 0.7, 0.7, c.chip, 0.35);
        pill(ctx, x + 1.15, y + 0.42, 1.05, 0.16, c.chip);
        pill(ctx, x + 1.15, y + 0.74, 0.6, 0.16, c.chip);
      }
    }
  } else if (!page.count) {
    write(ctx, 'No rows came back,', w / 2, 3.4, { size: 0.26, weight: 600, family: SANS, color: c.muted, align: 'center' });
    write(ctx, 'so there is nothing to draw.', w / 2, 3.75, { size: 0.26, weight: 600, family: SANS, color: c.muted, align: 'center' });
  }
}

function paintCard(ctx, w, h, item, c) {
  ctx.fillStyle = c.face;
  ctx.fillRect(0, 0, w, h);
  const x = item.product ? 1.18 : 0.24;
  if (item.product) pill(ctx, 0.12, 0.12, 0.96, h - 0.24, c.chip, 0.12);
  const max = w - x - 0.12;
  const words = item.title.split(' ');
  const lines = item.product && words.length > 1 && item.title.length > 9 ? [words[0], words.slice(1).join(' ')] : [item.title];
  const top = item.price || item.detail || item.rating ? 0.32 : h / 2;
  lines.forEach((line, i) => write(ctx, line, x, top + i * 0.23, { size: 0.215, weight: 800, family: SANS, color: c.ink, max }));
  if (item.detail) write(ctx, item.detail, x, top + lines.length * 0.23 + 0.01, { size: 0.145, weight: 500, family: SANS, color: c.muted, max });
  let left = x;
  if (item.price) left += write(ctx, item.price, x, h - 0.26, { size: 0.23, weight: 800, family: MONO, color: c.coralText }) + 0.12;
  if (item.was) {
    const used = write(ctx, item.was, left, h - 0.25, { size: 0.15, color: c.muted });
    ctx.fillStyle = c.muted;
    ctx.fillRect(left - 0.02, h - 0.255, used + 0.04, 0.015);
  } else if (item.rating) write(ctx, `★${item.rating}`, w - 0.14, h - 0.255, { size: 0.155, weight: 700, color: c.muted, align: 'right' });
}

/** Old cards turn away during the first half of the flip, new ones turn in during the second. */
const Card = memo(function Card({ item, source, index, count, app, leaving }) {
  const colors = useColors();
  const ref = useRef();
  const spin = useRef();
  const side = useRef();
  const face = usePainted(CARD.w, CARD.h, (ctx, w, h) => paintCard(ctx, w, h, item, colors), [colors, JSON.stringify(item)]);
  const [x, y] = cardPosition(app, index);
  const lit = useStore((s) => !leaving && (same(source, s.hover) || same(source, s.pinned)));
  const { setHover, setPinned } = useStore.getState();

  useFrame((_, delta) => {
    const t = stagger(flow.cards, index, count, 0.7);
    const visible = leaving ? t < 0.5 : t >= 0.5;
    ref.current.visible = visible;
    if (!visible) return;
    ref.current.rotation.x = leaving ? -t * Math.PI : (1 - backOut(clamp01(t * 2 - 1))) * (Math.PI / 2);
    ref.current.position.z = 0.17 + (lit ? 0.2 : 0);
    side.current.color.set(lit ? colors.blue : colors.edge);
    if (spin.current && lit) {
      spin.current.rotation.y += Math.min(delta, 0.05) * 1.5;
      wake(0.2);
    }
  });

  return (
    <group ref={ref} position={[x, y, 0.17]} visible={false}>
      <mesh
        geometry={slab(CARD.w, CARD.h, 0.12, 0.16, 0.02)}
        castShadow
        receiveShadow
        onPointerOver={(e) => {
          e.stopPropagation();
          if (!leaving) setHover(source ?? null);
        }}
        onPointerOut={() => setHover(null)}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta < 6 && source) setPinned(source);
        }}
      >
        <meshStandardMaterial attach="material-0" map={face} roughness={0.6} />
        <meshStandardMaterial ref={side} attach="material-1" color={colors.edge} roughness={0.45} />
      </mesh>
      {item.product && (
        <group position={[-CARD.w / 2 + 0.6, -CARD.h / 2 + 0.15, 0.36]}>
          <mesh castShadow receiveShadow material={ceramics.white} geometry={slab(0.96, 0.06, 0.6, 0.03, 0.01)} />
          <group ref={spin} position-y={0.03}>
            <Product name={item.product} scale={0.88} />
          </group>
        </group>
      )}
    </group>
  );
});

const Bar = memo(function Bar({ item, index, count, app, leaving }) {
  const colors = useColors();
  const ref = useRef();
  const bar = useRef();
  const pitch = Math.min(1.4, 5.7 / count);
  const h = Number((pitch - 0.14).toFixed(2));
  const w = app.w - 0.5;
  const long = w - 0.5;
  const face = usePainted(
    w,
    h,
    (ctx) => {
      ctx.fillStyle = colors.face;
      ctx.fillRect(0, 0, w, h);
      write(ctx, item.title, 0.25, h * 0.3, { size: Math.min(0.26, h * 0.32), weight: 700, family: SANS, color: colors.ink, max: w - 1.8 });
      write(ctx, item.value, w - 0.25, h * 0.3, { size: Math.min(0.3, h * 0.36), weight: 800, color: colors.coralText, align: 'right' });
      pill(ctx, 0.25, h * 0.58, long, h * 0.26, colors.chip);
    },
    [colors, JSON.stringify(item)],
  );
  useFrame(() => {
    const t = stagger(flow.cards, index, count, 0.6);
    const visible = leaving ? t < 0.3 : t > 0.2;
    ref.current.visible = visible;
    if (!visible) return;
    const grown = leaving ? 1 - t / 0.3 : backOut(clamp01((t - 0.2) / 0.8));
    bar.current.scale.x = Math.max(0.001, grown * Math.max(item.share, 0.015));
  });
  return (
    <group ref={ref} position={[0, app.h / 2 - 1.55 - pitch * (index + 0.5), 0.17]} visible={false}>
      <mesh geometry={slab(w, h, 0.12, 0.16, 0.02)} castShadow receiveShadow>
        <meshStandardMaterial attach="material-0" map={face} roughness={0.6} />
        <meshStandardMaterial attach="material-1" color={colors.edge} roughness={0.45} />
      </mesh>
      <group ref={bar} position={[-long / 2, -h * 0.21, 0.2]}>
        <mesh position-x={long / 2} castShadow>
          <boxGeometry args={[long, h * 0.26, 0.28]} />
          <meshStandardMaterial color={index % 2 ? colors.blue : colors.coral} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
});

function Items({ page, result, app, leaving = false }) {
  const Item = page.view === 'chart' ? Bar : Card;
  return page.items.map((item, i) => (
    <Item key={i} item={item} source={result?.rows[i]?.sources[0]} index={i} count={page.items.length} app={app} leaving={leaving} />
  ));
}

export default function Storefront({ layout }) {
  const colors = useColors();
  const { app } = layout;
  const { page, previousPage, result, mode, asks, id } = useStore((s) => s.model);
  const early = useStore((s) => BEFORE_CARDS.has(s.phase));
  const busy = early && asks && mode !== 'send' && mode !== 'write';
  const shown = busy ? previousPage : page;
  const changes = asks && mode !== 'send';
  const face = usePainted(app.w - 0.06, app.h - 0.06, (ctx, w, h) => paintPage(ctx, w, h, shown, busy, colors), [
    colors,
    busy,
    shown.status,
    shown.title,
    shown.caption,
    shown.count,
  ], 110);

  return (
    <>
      <group position={app.position} rotation-x={app.rx}>
        <mesh geometry={slab(app.w, app.h, 0.2, 0.3, 0.03)} castShadow receiveShadow>
          <meshStandardMaterial attach="material-0" map={face} roughness={0.65} />
          <meshStandardMaterial attach="material-1" color={colors.edge} roughness={0.5} />
        </mesh>
        <mesh geometry={slab(app.w + 0.16, app.h + 0.16, 0.2, 0.36, 0.05)} position-z={-0.16} material={metals.aluminium} castShadow />
        {changes && previousPage !== page && <Items key={`old${id}`} page={previousPage} app={app} leaving />}
        <Items key={`new${id}`} page={page} result={result} app={app} />
      </group>
      <Legs board={app} inset={0.8} />
    </>
  );
}
