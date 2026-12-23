import { memo, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Quaternion, Vector3 } from 'three';
import { ROW, columnWidths, rowY, toWorld } from '../lib/layout.js';
import { slab } from '../lib/geometry.js';
import { paintRow, usePainted } from '../lib/textures.js';
import { flow } from '../lib/director.js';
import { clamp01, easeInOut, smooth, stagger } from '../lib/motion.js';
import { same, useStore } from '../store/useStore.js';
import { useColors } from './theme.js';
import Board from './Board.jsx';

const REST = 0.17;
const SHOWN = 8;
const PENDING = new Set(['ready', 'write', 'query', 'scan']);
const sum = (list) => list.reduce((a, b) => a + b, 0);

/** Where a source row sits on its table, so its copy can leave from there. */
function useSource(source, layout, tables) {
  return useMemo(() => {
    const board = source && layout.boards[source.table];
    const row = board && tables.find((t) => t.name === source.table)?.rows.find((r) => r.key === source.key);
    if (!row) return null;
    return { position: toWorld(board, 0, rowY(board, row.slotAfter), REST + 0.15, new Vector3()), quaternion: board.quaternion };
  }, [source, layout, tables]);
}

function fly(group, from, to, quaternion, t, arc) {
  const e = easeInOut(t);
  group.position.lerpVectors(from.position, to, e);
  group.position.y += Math.sin(e * Math.PI) * arc;
  group.quaternion.slerpQuaternions(from.quaternion, quaternion, smooth(t));
}

/** A copy that merges into a slab made from several rows, as GROUP BY, DISTINCT and JOIN do. */
function Ghost({ source, layout, tables, to, index, count }) {
  const colors = useColors();
  const ref = useRef();
  const from = useSource(source, layout, tables);
  const w = Number((sum(layout.boards[source.table].widths) * 0.8).toFixed(2));
  useFrame(() => {
    const t = stagger(flow.copy, index, count);
    const on = !!from && t > 0 && t < 0.98 && flow.copy < 1;
    ref.current.visible = on;
    if (!on) return;
    fly(ref.current, from, to, layout.result.quaternion, t, 1.9);
    ref.current.scale.setScalar(1 - 0.55 * smooth(clamp01((t - 0.6) / 0.4)));
  });
  return (
    <group ref={ref} visible={false}>
      <mesh geometry={slab(w, ROW.height, ROW.depth, 0.1, 0.02)} castShadow>
        <meshStandardMaterial color={colors.kept} roughness={0.5} />
      </mesh>
    </group>
  );
}

const ResultRow = memo(function ResultRow({ row, index, count, columns, widths, layout, tables, leaving }) {
  const colors = useColors();
  const ref = useRef();
  const side = useRef();
  const w = Number(sum(widths).toFixed(2));
  const board = layout.result;
  const x = -(board.w - 0.5) / 2 + w / 2;
  const slot = useMemo(() => toWorld(board, x, rowY(board, index), REST, new Vector3()), [board, x, index]);
  const from = useSource(row.sources[0], layout, tables);
  const face = usePainted(w, ROW.height, (ctx) => paintRow(ctx, w, ROW.height, { values: row.values, columns, widths, look: 'kept', colors }), [
    colors,
    JSON.stringify([row.values, columns, widths]),
  ]);
  const lit = useStore((s) => row.sources.some((k) => same(k, s.hover) || same(k, s.pinned)));
  const { setHover, setPinned } = useStore.getState();

  useFrame(() => {
    const g = ref.current;
    side.current.color.set(lit ? colors.blue : colors.edge);
    if (leaving) {
      const gone = smooth(clamp01(flow.copy * 7));
      g.visible = gone < 1;
      g.position.copy(slot);
      g.position.y -= gone * 0.3;
      g.quaternion.copy(board.quaternion);
      g.scale.setScalar(Math.max(0.001, 1 - gone));
      return;
    }
    const t = stagger(flow.copy, index, count);
    g.visible = t > 0;
    if (!g.visible) return;
    if (from) fly(g, from, slot, board.quaternion, t, 1.7);
    else {
      g.position.copy(slot);
      g.quaternion.copy(board.quaternion);
    }
    g.scale.setScalar(from ? 1 : Math.max(0.001, t));
    if (lit && t === 1) g.position.y += 0.16;
  });

  return (
    <>
      <group ref={ref} visible={false}>
        <mesh
          geometry={slab(w, ROW.height, ROW.depth, 0.1, 0.02)}
          castShadow
          receiveShadow
          onPointerOver={(e) => {
            e.stopPropagation();
            setHover(row.sources[0] ?? null);
          }}
          onPointerOut={() => setHover(null)}
          onClick={(e) => {
            e.stopPropagation();
            if (e.delta < 6 && row.sources[0]) setPinned(row.sources[0]);
          }}
        >
          <meshStandardMaterial attach="material-0" map={face} roughness={0.55} />
          <meshStandardMaterial ref={side} attach="material-1" color={colors.edge} roughness={0.45} />
        </mesh>
      </group>
      {!leaving &&
        row.sources.slice(1, 10).map((source) => (
          <Ghost key={`${source.table}${source.key}`} source={source} layout={layout} tables={tables} to={slot} index={index} count={count} />
        ))}
    </>
  );
});

function Rows({ result, layout, tables, widths, leaving = false }) {
  const rows = result.rows.slice(0, SHOWN);
  return rows.map((row, i) => (
    <ResultRow key={i} row={row} index={i} count={rows.length} columns={result.columns} widths={widths} layout={layout} tables={tables} leaving={leaving} />
  ));
}

const useWidths = (result, board) =>
  useMemo(() => {
    if (!result) return [];
    const widths = columnWidths(result.columns, result.rows.map((r) => r.values));
    const scale = Math.min(1, (board.w - 0.5) / sum(widths));
    return widths.map((v) => v * scale);
  }, [result, board]);

export default function ResultBoard({ layout }) {
  const colors = useColors();
  const { result, previousResult, tables, mode, asks, id } = useStore((s) => s.model);
  const pending = useStore((s) => PENDING.has(s.phase)) && mode !== 'write' && mode !== 'send' && asks;
  const board = layout.result;
  const widths = useWidths(result, board);
  const previousWidths = useWidths(previousResult, board);
  const shown = pending ? previousResult : result;
  const extra = shown ? shown.rows.length - SHOWN : 0;
  const badge = shown ? `${shown.rows.length} row${shown.rows.length === 1 ? '' : 's'}${extra > 0 ? `, ${SHOWN} shown` : ''}` : 'no answer yet';
  return (
    <>
      <Board
        board={board}
        name="result"
        badge={badge}
        accent={colors.blue}
        icon="result"
        columns={shown?.columns}
        widths={pending ? previousWidths : widths}
      />
      {previousResult && previousResult !== result && asks && mode !== 'send' && (
        <Rows key={`old${id}`} result={previousResult} layout={layout} tables={tables} widths={previousWidths} leaving />
      )}
      {result && <Rows key={`new${id}`} result={result} layout={layout} tables={tables} widths={widths} />}
    </>
  );
}
