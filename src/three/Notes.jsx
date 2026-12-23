import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Vector3 } from 'three';
import { labels } from './labels.js';
import { rowY, toWorld } from '../lib/layout.js';
import { rig } from '../lib/rig.js';
import { flow } from '../lib/director.js';
import { useStore } from '../store/useStore.js';

const ORIGIN = new Vector3();

/*
 * Html labels stay mounted and only their content changes:
 * drei gives each one its own React root, which must not be torn down mid-render.
 */

/** Says aloud what the database is thinking about the row under the scanner. */
function Verdict({ layout }) {
  const { tables, tested } = useStore((s) => s.model);
  const table = tables[0];
  const board = layout.boards[table.name];
  const rows = useMemo(() => table.rows.filter((r) => r.after).sort((a, b) => a.slotAfter - b.slotAfter), [table]);
  const anchor = useRef();
  const box = useRef();
  const spot = useMemo(() => new Vector3(), []);
  useFrame(() => {
    const on = tested && flow.scan > 0 && flow.scan < 1;
    box.current.style.opacity = on ? 1 : 0;
    if (!on) return;
    const row = rows[Math.min(rows.length - 1, Math.floor(flow.scan * rows.length))];
    if (!row) return;
    // Beside the board where there is room, above the row's right end on small screens.
    const x = board.w / 2 + (rig.compact ? -0.2 : 0.1);
    box.current.style.transform = rig.compact ? 'translate(-100%, -115%)' : '';
    anchor.current.position.copy(toWorld(board, x, rowY(board, row.slotAfter), 0.4, spot));
    const text = row.note || (row.kept ? 'match ✓' : 'no match ✗');
    if (box.current.textContent !== text) box.current.textContent = text;
    box.current.dataset.kept = row.kept;
  });
  return (
    <group ref={anchor}>
      <Html portal={labels} zIndexRange={[20, 0]} style={{ pointerEvents: 'none', transform: 'translate3d(0,-50%,0)' }}>
        <div ref={box} className="note note-verdict" style={{ opacity: 0 }} />
      </Html>
    </group>
  );
}

/** Explains the row the reader points at. */
function RowNote({ layout }) {
  const at = useStore((s) => s.hover ?? s.pinned);
  const idle = useStore((s) => s.phase === null);
  const { tables, result } = useStore((s) => s.model);
  const row = at && tables.find((t) => t.name === at.table)?.rows.find((r) => r.key === at.key);
  const board = at && layout.boards[at.table];
  const shown = idle && row?.after && board;
  const places = (shown ? (result?.rows ?? []) : []).flatMap((r, i) => (r.sources.some((s) => s.table === at.table && s.key === at.key) ? [i + 1] : []));
  const outcome =
    !shown ? '' : row.kept === null ? 'Not read by this query' : row.kept ? (places.length ? `Copied to result row ${places.join(', ')}` : 'Read, waiting to be copied') : 'Left out of the result';
  const p = shown ? toWorld(board, 0, rowY(board, row.slotAfter) + 0.35, 0.5) : ORIGIN;
  return (
    <Html portal={labels} position={p} zIndexRange={[30, 0]} style={{ pointerEvents: 'none', transform: 'translate3d(-50%,-100%,0)' }}>
      {shown && (
        <div className="note note-row">
          <strong>{outcome}</strong>
          {row.note && <code>{row.note}</code>}
        </div>
      )}
    </Html>
  );
}

function PageNote({ layout, hidden }) {
  const { mode, stale, page, asks } = useStore((s) => s.model);
  const phase = useStore((s) => s.phase);
  const { app } = layout;
  let text = null;
  if (hidden) text = null;
  else if (stale && phase === null) text = ['warn', 'Still showing the old answer'];
  else if (mode === 'send') text = ['wait', 'Waiting for rows'];
  else if (asks && phase && phase !== 'cards') text = ['wait', 'Waiting for rows'];
  else if (asks && phase === null) text = ['ok', page.view === 'chart' ? `${page.count} group${page.count === 1 ? '' : 's'}, one chart` : `${page.count} row${page.count === 1 ? '' : 's'}, ${page.items.length} card${page.items.length === 1 ? '' : 's'}`];
  const p = useMemo(() => toWorld(app, 0, app.h / 2 + 0.35, 0.2), [app]);
  return (
    <Html portal={labels} position={p} zIndexRange={[20, 0]} style={{ pointerEvents: 'none', transform: 'translate3d(-50%,-100%,0)' }}>
      {text && <div className={`note note-page is-${text[0]}`}>{text[1]}</div>}
    </Html>
  );
}

export default function Notes({ layout }) {
  const home = useStore((s) => s.route === 'home');
  return (
    <>
      <Verdict layout={layout} />
      <RowNote layout={layout} />
      <PageNote layout={layout} hidden={home} />
    </>
  );
}
