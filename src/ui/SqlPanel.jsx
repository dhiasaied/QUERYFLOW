import { useStore, currentSql } from '../store/useStore.js';
import { Sql } from './Text.jsx';

const EARLY = ['FROM', 'JOIN', 'WHERE'];

/** Clauses in the order the database runs them, lit as the scene reaches each one. */
export function Pipeline() {
  const pipeline = useStore((s) => s.model.pipeline);
  const phase = useStore((s) => s.phase);
  if (!pipeline.length) return <p className="pipeline is-empty">No query has been sent.</p>;
  const lit = (clause) => phase === null || phase === 'write' || (phase === 'scan' ? EARLY.includes(clause) : !['ready', 'query'].includes(phase));
  return (
    <div className="pipeline">
      <span>Runs as</span>
      <ol>
        {pipeline.map((clause) => (
          <li key={clause} className={lit(clause) ? 'is-lit' : ''}>
            {clause}
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function SqlPanel() {
  const sql = useStore(currentSql);
  return (
    <section className="sql panel" aria-label="SQL for this step">
      <h2>SQL</h2>
      <pre className="code" tabIndex={0}>
        {sql ? (
          sql.split('\n').map((line, i) => (
            <span className="line" key={i}>
              <Sql code={line} />
              {'\n'}
            </span>
          ))
        ) : (
          <span className="sql-comment">-- nothing yet</span>
        )}
      </pre>
      <Pipeline />
    </section>
  );
}
