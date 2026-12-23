import { useEffect, useRef } from 'react';
import { useStore } from '../store/useStore.js';
import { findLesson } from '../data/lessons.js';
import { stepHref } from '../lib/router.js';
import { rig } from '../lib/rig.js';
import Icon from './Icon.jsx';

function Tool({ icon, label, pressed, onClick }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} aria-pressed={pressed}>
      <Icon name={icon} />
    </button>
  );
}

export function Toolbar() {
  const { autoplay, follow, route } = useStore();
  const { toggleAutoplay, toggleFollow, replay } = useStore.getState();
  return (
    <div className="toolbar" role="toolbar" aria-label="Scene controls">
      {route === 'learn' && <Tool icon={autoplay ? 'pause' : 'play'} label={autoplay ? 'Stop autoplay (P)' : 'Play the lesson by itself (P)'} pressed={autoplay} onClick={toggleAutoplay} />}
      <Tool icon="replay" label="Replay this query (R)" onClick={() => replay()} />
      <Tool icon="follow" label="Camera follows the action" pressed={follow} onClick={toggleFollow} />
      <i />
      <Tool icon="minus" label="Zoom out" onClick={() => rig.zoomBy(0.8, true)} />
      <Tool icon="fit" label="Show everything (F)" onClick={() => rig.go('all', { duration: 0.8 })} />
      <Tool icon="plus" label="Zoom in" onClick={() => rig.zoomBy(1.25, true)} />
    </div>
  );
}

export function StepRail() {
  const { lessonId, stepIndex, done } = useStore();
  const lesson = findLesson(lessonId);
  const active = useRef();
  useEffect(() => {
    const el = active.current;
    el?.closest('nav').scrollTo({ left: el.offsetLeft - 60, behavior: 'smooth' });
  }, [lessonId, stepIndex]);
  return (
    <nav className="rail" aria-label="Steps in this lesson">
      <ol>
        {lesson.steps.map((s, i) => (
          <li key={s.id}>
            <a ref={i === stepIndex ? active : null} href={stepHref(lesson, s)} aria-current={i === stepIndex ? 'step' : undefined} className={done.includes(`${lesson.id}/${s.id}`) ? 'is-done' : ''}>
              <b>{i + 1}</b>
              {s.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
