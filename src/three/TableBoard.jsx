import { memo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ROW, rowY } from '../lib/layout.js';
import { slab } from '../lib/geometry.js';
import { paintRow, usePainted } from '../lib/textures.js';
import { flow } from '../lib/director.js';
import { backOut, clamp01, lerp, smooth, wake } from '../lib/motion.js';
import { same, useStore } from '../store/useStore.js';
import { useColors } from './theme.js';
import Board from './Board.jsx';

const sum = (list) => list.reduce((a, b) => a + b, 0);
const REST = 0.17;

function useRowTexture(show, w, props, look, changed) {
  const colors = useColors();
  const { columns, widths, values, touched } = props;
  return usePainted(w, ROW.height, (ctx) => show && paintRow(ctx, w, ROW.height, { columns, widths, values, touched, look, changed, colors }), [
    show,
    look,
    colors,
    JSON.stringify([values, changed, touched]),
  ]);
}

const NONE = [];

/** One physical row. It shows its old values, its new ones, or the verdict of the query, depending on the flow. */
const DataRow = memo(function DataRow({ row, count, table, board }) {
  const colors = useColors();
  const group = useRef();
  const face = useRef();
  const side = useRef();
  const state = useRef({ hover: 0 });
  const w = Number(sum(board.widths).toFixed(2));
  const { columns, touched, name } = table;

  const list = (values) => columns.map((c) => values?.[c] ?? null);
  const now = row.after ?? row.before;
  const old = useRowTexture(!!row.before, w, { columns, widths: board.widths, values: list(row.before) }, 'idle', NONE);
  const fresh = useRowTexture(true, w, { columns, widths: board.widths, values: list(now) }, 'idle', row.before ? row.changed : columns);
  const wrote = row.changed.length > 0 || !row.before;
  const verdict = useRowTexture(row.kept !== null, w, { columns, widths: board.widths, values: list(now), touched }, row.kept ? 'kept' : 'dropped', NONE);

  const setHover = useStore((s) => s.setHover);
  const setPinned = useStore((s) => s.setPinned);
  const lit = useStore((s) => same(s.hover, { table: name, key: row.key }) || same(s.pinned, { table: name, key: row.key }));

  useFrame((_, delta) => {
    const s = state.current;
    const g = group.current;
    const target = lit ? 1 : 0;
    s.hover += (target - s.hover) * (1 - Math.exp(-Math.min(delta, 0.05) * 14));
    if (Math.abs(target - s.hover) > 0.01) wake(0.1);

    const write = flow.write;
    const scanAt = (row.slotAfter + 0.5) / count;
    const read = row.kept !== null && flow.scan >= scanAt;
    const since = clamp01((flow.scan - scanAt) * count * 0.8);

    const move = smooth(clamp01((write - 0.35) / 0.4));
    const y = lerp(rowY(board, row.slotBefore), rowY(board, row.slotAfter), move);
    let z = REST + s.hover * 0.16;
    let scale = 1;
    if (!row.before) {
      const enter = clamp01((write - 0.45) / 0.45);
      z += (1 - backOut(enter)) * 2.2;
      scale = Math.max(0.001, clamp01(enter * 4));
    } else if (!row.after) {
      const leave = smooth(clamp01((write - 0.05) / 0.45));
      z += leave * 1.6;
      scale = Math.max(0.001, 1 - leave);
    } else if (row.changed.length) z += Math.sin(clamp01((write - 0.1) / 0.5) * Math.PI) * 0.35;

    if (read) {
      const lift = Math.sin(since * Math.PI) * 0.16;
      z += row.kept ? 0.05 * since + lift : -0.045 * since + lift * 0.3;
    }
    g.position.set(0, y, z);
    g.scale.setScalar(scale);
    g.visible = scale > 0.002;

    const map = read ? verdict : write > 0.35 && wrote ? fresh : row.before ? old : fresh;
    if (face.current.map !== map) face.current.map = map;
    side.current.color.set(lit ? colors.blue : read ? (row.kept ? colors.coral : colors.faint) : colors.edge);
  });

  const at = { table: name, key: row.key };
  return (
    <group ref={group}>
      <mesh
        geometry={slab(w, ROW.height, ROW.depth, 0.1, 0.02)}
        castShadow
        receiveShadow
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(at);
        }}
        onPointerOut={() => setHover(null)}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta < 6) setPinned(at);
        }}
      >
        <meshStandardMaterial ref={face} attach="material-0" map={fresh} roughness={0.55} />
        <meshStandardMaterial ref={side} attach="material-1" color={colors.edge} roughness={0.45} />
      </mesh>
    </group>
  );
});

/** A bar of light that reads the table from top to bottom. */
function Scanner({ board, count }) {
  const colors = useColors();
  const ref = useRef();
  useFrame(() => {
    const on = flow.scan > 0 && flow.scan < 1;
    ref.current.visible = on;
    if (on) ref.current.position.y = rowY(board, flow.scan * count - 0.5);
  });
  return (
    <group ref={ref} position-z={0.42}>
      <mesh>
        <boxGeometry args={[board.w + 0.3, 0.05, 0.05]} />
        <meshBasicMaterial color={colors.coral} toneMapped={false} />
      </mesh>
      <mesh position-z={-0.12}>
        <planeGeometry args={[board.w, 0.62]} />
        <meshBasicMaterial color={colors.coral} transparent opacity={0.16} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function TableBoard({ table, board }) {
  const colors = useColors();
  const count = table.rows.filter((r) => r.after).length;
  return (
    <Board
      board={board}
      name={table.name}
      badge={`${count} row${count === 1 ? '' : 's'}`}
      accent={colors.coral}
      icon="table"
      columns={table.columns}
      widths={board.widths}
      touched={table.touched}
    >
      {table.rows.map((row) => (
        <DataRow key={row.key} row={row} count={Math.max(count, 1)} table={table} board={board} />
      ))}
      {table.rows.some((r) => r.kept !== null) && <Scanner board={board} count={Math.max(count, 1)} />}
    </Board>
  );
}
