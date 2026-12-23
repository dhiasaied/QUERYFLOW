import { findLesson, lessons } from '../data/lessons.js';
import { useStore } from '../store/useStore.js';

export const stepHref = (lesson, step) => `#/learn/${lesson.id}/${step.id}`;
export const firstHref = stepHref(lessons[0], lessons[0].steps[0]);

function apply() {
  const [page, lessonId, stepId] = location.hash.replace(/^#\/?/, '').split('/');
  const store = useStore.getState();
  if (page === 'learn') {
    const lesson = findLesson(lessonId) ?? lessons[0];
    const index = Math.max(0, lesson.steps.findIndex((s) => s.id === stepId));
    store.openStep(lesson.id, index);
    document.title = `${lesson.steps[index].title} · QUERYFLOW`;
  } else if (page === 'sandbox') {
    store.openSandbox();
    document.title = 'Sandbox · QUERYFLOW';
  } else {
    store.openHome();
    document.title = 'QUERYFLOW · See SQL run in 3D';
  }
}

export function startRouter() {
  window.addEventListener('hashchange', apply);
  apply();
}
