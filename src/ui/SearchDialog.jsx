import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store/useStore.js';
import { lessons, stepSql } from '../data/lessons.js';
import { stepHref } from '../lib/router.js';

const index = lessons.flatMap((lesson) =>
  lesson.steps.map((step) => ({
    lesson,
    step,
    text: [lesson.title, step.title, stepSql(step), ...step.body].join(' ').toLowerCase(),
  })),
);

export default function SearchDialog() {
  const open = useStore((s) => s.search);
  const dialog = useRef();
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const close = () => useStore.getState().set({ search: false });

  useEffect(() => {
    if (open) {
      setQuery('');
      setAt(0);
      dialog.current.showModal();
    } else dialog.current.close();
  }, [open]);

  const hits = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const inTitle = (h) => words.some((w) => `${h.lesson.title} ${h.step.title}`.toLowerCase().includes(w));
    return index
      .filter((h) => words.every((w) => h.text.includes(w)))
      .sort((a, b) => (words.length ? inTitle(b) - inTitle(a) : 0))
      .slice(0, 8);
  }, [query]);

  const go = (hit) => {
    if (!hit) return;
    location.hash = stepHref(hit.lesson, hit.step);
    close();
  };

  return (
    <dialog ref={dialog} className="search" onClose={close} onClick={(e) => e.target === dialog.current && close()} aria-label="Search lessons">
      <input
        type="search"
        placeholder="Search a clause or an idea, such as NULL"
        aria-label="Search lessons"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setAt(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') setAt((at + 1) % Math.max(hits.length, 1));
          else if (e.key === 'ArrowUp') setAt((at - 1 + hits.length) % Math.max(hits.length, 1));
          else if (e.key === 'Enter') go(hits[at]);
          else return;
          e.preventDefault();
        }}
      />
      <ul>
        {hits.map((h, i) => (
          <li key={h.lesson.id + h.step.id}>
            <button className={i === at ? 'is-active' : ''} onClick={() => go(h)} onPointerMove={() => setAt(i)}>
              {h.step.title}
              <small>{h.lesson.title}</small>
            </button>
          </li>
        ))}
        {!hits.length && <li className="none">No step mentions “{query}”.</li>}
      </ul>
    </dialog>
  );
}
