import { useRef, useState } from 'react';
import { useStore } from '../store/useStore.js';
import { sandboxExamples } from '../data/lessons.js';
import Icon from './Icon.jsx';
import { Pipeline } from './SqlPanel.jsx';
import { Sql } from './Text.jsx';

export default function SandboxPanel() {
  const { db, sql: ranSql, error } = useStore((s) => s.sandbox);
  const { runSandbox, resetSandbox } = useStore.getState();
  const [draft, setDraft] = useState(ranSql);
  const back = useRef();
  const load = (sql) => {
    setDraft(sql);
    runSandbox(sql);
  };
  return (
    <>
      <section className="step panel">
        <h1>Sandbox</h1>
        <p>Write your own query and watch it run. Changes to the tables stay until you reset them.</p>
        <dl className="schema">
          {Object.entries(db).map(([name, t]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{t.columns.join(', ')}</dd>
            </div>
          ))}
        </dl>
        <h2>Start from an example</h2>
        <div className="examples">
          {sandboxExamples.map((e) => (
            <button key={e.label} onClick={() => load(e.sql)}>
              {e.label}
            </button>
          ))}
        </div>
      </section>
      <form
        className="sql panel"
        onSubmit={(e) => {
          e.preventDefault();
          runSandbox(draft);
        }}
      >
        <h2>
          <label htmlFor="editor">Your SQL</label>
        </h2>
        <div className="editor">
          <pre className="code" aria-hidden="true" ref={back}>
            <Sql code={draft} />
            {'\n'}
          </pre>
          <textarea
            id="editor"
            className="code"
            value={draft}
            spellCheck="false"
            autoCapitalize="off"
            autoComplete="off"
            aria-describedby="sql-error"
            aria-invalid={!!error}
            onChange={(e) => setDraft(e.target.value)}
            onScroll={(e) => {
              back.current.scrollTop = e.target.scrollTop;
              back.current.scrollLeft = e.target.scrollLeft;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                runSandbox(draft);
              }
            }}
          />
        </div>
        <p id="sql-error" className="error" role="alert">
          {error}
        </p>
        <div className="step-actions">
          <button
            type="button"
            className="button"
            onClick={() => {
              resetSandbox();
              setDraft('SELECT *\nFROM gear;');
            }}
          >
            Reset data
          </button>
          <button className="button primary" title="Ctrl + Enter">
            <span>Run query</span>
            <Icon name="play" />
          </button>
        </div>
        <Pipeline />
      </form>
    </>
  );
}
