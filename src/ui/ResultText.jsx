import { useStore } from '../store/useStore.js';
import { formatValue } from '../sql/index.js';

/** The canvas is invisible to screen readers, so the answer is also available as a real table. */
export default function ResultText() {
  const result = useStore((s) => s.model.result);
  if (!result) return <p className="visually-hidden">The result is empty.</p>;
  return (
    <table className="visually-hidden">
      <caption>Query result, {result.rows.length} rows</caption>
      <thead>
        <tr>
          {result.columns.map((c, i) => (
            <th key={i}>{c}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {result.rows.map((r, i) => (
          <tr key={i}>
            {r.values.map((v, j) => (
              <td key={j}>{formatValue(v)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
