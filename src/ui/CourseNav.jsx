import { useStore } from '../store/useStore.js';
import { modules, stepTotal } from '../data/lessons.js';
import { stepHref } from '../lib/router.js';
import Icon from './Icon.jsx';

export default function CourseNav() {
  const lessonId = useStore((s) => s.lessonId);
  const done = useStore((s) => s.done);
  const drawer = useStore((s) => s.drawer);
  const { set } = useStore.getState();
  const seen = Math.min(done.length, stepTotal);
  return (
    <>
      <aside className={`course panel ${drawer ? 'is-open' : ''}`} aria-label="Lessons">
        <div className="course-list">
          {modules.map((m) => (
            <section key={m.title}>
              <h2>{m.title}</h2>
              <ul>
                {m.lessons.map((l) => {
                  const count = l.steps.filter((s) => done.includes(`${l.id}/${s.id}`)).length;
                  return (
                    <li key={l.id}>
                      <a href={stepHref(l, l.steps[0])} aria-current={l.id === lessonId ? 'true' : undefined} onClick={() => set({ drawer: false })}>
                        <span>{l.title}</span>
                        <small>{count === l.steps.length ? <Icon name="check" size={15} /> : `${count}/${l.steps.length}`}</small>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
        <div className="progress">
          <span>Steps seen</span>
          <div role="progressbar" aria-label="Steps seen" aria-valuenow={seen} aria-valuemin={0} aria-valuemax={stepTotal}>
            <i style={{ transform: `scaleX(${seen / stepTotal})` }} />
          </div>
          <span>
            {seen}/{stepTotal}
          </span>
        </div>
      </aside>
      {drawer && <button className="scrim" aria-label="Close lessons" onClick={() => set({ drawer: false })} />}
    </>
  );
}
