import { useMemo } from 'react';
import { Vector3 } from 'three';
import { slab } from '../lib/geometry.js';
import { toWorld } from '../lib/layout.js';
import { MONO, paintHeader, pill, usePainted, write } from '../lib/textures.js';
import { useColors } from './theme.js';
import { metals } from './materials.js';

/** Steel legs from the corners of a tilted board to the floor. */
export function Legs({ board, inset = 0.55 }) {
  const legs = useMemo(
    () =>
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sy]) => toWorld(board, sx * (board.w / 2 - inset), sy * (board.h / 2 - inset), -0.12, new Vector3())),
    [board, inset],
  );
  return legs.map((p, i) => (
    <group key={i} position={[p.x, 0, p.z]}>
      <mesh position-y={p.y / 2} castShadow material={metals.steel}>
        <cylinderGeometry args={[0.055, 0.055, p.y, 12]} />
      </mesh>
      <mesh position-y={0.04} material={metals.rubber}>
        <cylinderGeometry args={[0.13, 0.15, 0.08, 20]} />
      </mesh>
    </group>
  ));
}

/** The tray that holds rows: a pale plate over a coloured one, a title strip and column names. */
export default function Board({ board, name, badge, accent, icon, columns, widths, touched, children }) {
  const c = useColors();
  const { w, h } = board;
  const face = usePainted(
    w - 0.05,
    h - 0.05,
    (ctx, W) => {
      ctx.fillStyle = c.board;
      ctx.fillRect(0, 0, W, h);
      pill(ctx, 0.3, 0.28, 0.5, 0.5, accent, 0.13);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 0.045;
      ctx.lineCap = 'round';
      [0.42, 0.53, 0.64].forEach((y) => {
        ctx.beginPath();
        ctx.moveTo(0.42, y);
        ctx.lineTo(icon === 'result' && y > 0.6 ? 0.55 : 0.68, y);
        ctx.stroke();
      });
      write(ctx, name, 0.95, 0.54, { size: 0.32, weight: 800, family: MONO, color: c.ink });
      const badgeW = badge.length * 0.125 + 0.32;
      pill(ctx, W - badgeW - 0.28, 0.34, badgeW, 0.4, c.chip, 0.12);
      write(ctx, badge, W - badgeW / 2 - 0.28, 0.55, { size: 0.2, weight: 700, color: c.ink, align: 'center' });
      ctx.fillStyle = c.faint;
      ctx.fillRect(0, 0.98, W, 0.02);
      if (columns) {
        ctx.save();
        ctx.translate(0.23, 1.06);
        paintHeader(ctx, W, 0.42, { columns, widths, touched, colors: c });
        ctx.restore();
      }
    },
    [c, name, badge, accent, columns, widths, touched],
    96,
  );
  return (
    <>
      <group position={board.position} rotation-x={board.rx}>
        <mesh geometry={slab(w, h, 0.2, 0.26, 0.03)} castShadow receiveShadow>
          <meshStandardMaterial attach="material-0" map={face} roughness={0.72} />
          <meshStandardMaterial attach="material-1" color={c.edge} roughness={0.5} />
        </mesh>
        <mesh geometry={slab(w, h, 0.18, 0.26, 0.03)} position={[0.13, -0.13, -0.2]} castShadow>
          <meshStandardMaterial color={accent} roughness={0.42} />
        </mesh>
        {children}
      </group>
      <Legs board={board} />
    </>
  );
}
