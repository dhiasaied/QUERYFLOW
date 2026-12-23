import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import { CubicBezierCurve3, Vector3 } from 'three';
import { cardPosition, rowY, toWorld } from '../lib/layout.js';
import { useStore } from '../store/useStore.js';
import { useColors } from './theme.js';

const arc = (a, b, lift) =>
  new CubicBezierCurve3(a, a.clone().add(new Vector3(0, lift, 0)), b.clone().add(new Vector3(0, lift, 0)), b).getPoints(36);

/** Draws the path of one row: table, result, page. */
export default function Lineage({ layout }) {
  const colors = useColors();
  const at = useStore((s) => (s.phase === null ? (s.hover ?? s.pinned) : null));
  const { tables, result, page, stale } = useStore((s) => s.model);
  const paths = useMemo(() => {
    if (!at || !result || stale) return [];
    const slotOf = (k) => tables.find((t) => t.name === k.table)?.rows.find((r) => r.key === k.key)?.slotAfter;
    return result.rows.slice(0, 8).flatMap((row, i) => {
      if (!row.sources.some((s) => s.table === at.table && s.key === at.key)) return [];
      const mid = toWorld(layout.result, layout.result.w / 2 - 0.7, rowY(layout.result, i), 0.34);
      const lines = row.sources.slice(0, 10).map((k) => {
        const board = layout.boards[k.table];
        return arc(toWorld(board, board.w / 2 - 0.5, rowY(board, slotOf(k)), 0.34), mid, 1.3);
      });
      if (page.view === 'cards' && page.items[i]) {
        const [x, y] = cardPosition(layout.app, i);
        lines.push(arc(mid, toWorld(layout.app, x - 1, y, 0.4), 1.6));
      }
      return lines;
    });
  }, [at, result, tables, page, stale, layout]);
  return paths.map((points, i) => <Line key={`${i}${points.length}`} points={points} color={colors.blue} lineWidth={2.5} dashed dashSize={0.18} gapSize={0.12} />);
}
