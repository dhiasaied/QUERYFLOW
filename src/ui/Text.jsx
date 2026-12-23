import { tokenize } from '../sql/index.js';

/** Lesson copy with `code` spans. */
export function Copy({ children }) {
  return children.split(/(`[^`]+`)/).map((part, i) => (part.startsWith('`') ? <code key={i}>{part.slice(1, -1)}</code> : part));
}

/** Coloured SQL. Uses the engine's own tokenizer, so the two can never disagree. */
export function Sql({ code }) {
  return tokenize(code, { loose: true }).map((t, i) => {
    const kind = t.type === 'name' && /^(count|sum|avg|min|max|round|upper|lower|length|coalesce)$/i.test(t.text) ? 'function' : t.type;
    return kind === 'space' || kind === 'name' || kind === 'unknown' ? (
      t.text
    ) : (
      <span key={i} className={`sql-${kind}`}>
        {t.text}
      </span>
    );
  });
}
