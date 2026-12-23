import { create } from 'zustand';
import { findLesson, lessons, stepSql } from '../data/lessons.js';
import { sandboxShop } from '../data/datasets.js';
import { buildModel, modelForStep } from '../lib/scene-model.js';
import { play, settle, stop } from '../lib/director.js';
import { layoutFor, shotsFor } from '../lib/layout.js';
import { rig } from '../lib/rig.js';

const SAVE_KEY = 'queryflow';
const saved = (() => {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY)) ?? {};
  } catch {
    return {};
  }
})();
const save = (patch) => {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(Object.assign(saved, patch)));
  } catch {
    /* private browsing: progress simply is not kept */
  }
};

const homeLesson = findLesson('where');
const homeModel = { ...modelForStep(homeLesson, 1), previousPage: modelForStep(findLesson('round-trip'), 0).page, previousResult: null };
const homeLayout = layoutFor(homeLesson.data);

let kick = null;

export const useStore = create((set, get) => {
  const show = (model, layout, options = {}) => {
    clearTimeout(kick);
    stop();
    rig.setShots(shotsFor(layout));
    settle(model, 0);
    set({ model, layout, phase: 'ready', hover: null, pinned: null });
    // One frame for React to mount the new pieces before they start moving.
    kick = setTimeout(
      () =>
        play(model, {
          follow: get().follow,
          onPhase: (phase) => set({ phase }),
          onDone: () => get().autoplay && scheduleNext(),
          ...options,
        }),
      60,
    );
  };

  let nextTimer = null;
  const scheduleNext = () => {
    clearTimeout(nextTimer);
    nextTimer = setTimeout(() => {
      if (!get().autoplay) return;
      const target = get().neighbour(1);
      if (target) location.hash = target.href;
      else set({ autoplay: false });
    }, 3200);
  };

  return {
    route: 'home',
    lessonId: lessons[0].id,
    stepIndex: 0,
    knobs: {},
    model: homeModel,
    layout: homeLayout,
    phase: null,
    hover: null,
    pinned: null,
    follow: true,
    autoplay: false,
    drawer: false,
    search: false,
    theme: saved.theme ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
    done: saved.done ?? [],
    quality: null,
    sandbox: { db: sandboxShop, sql: 'SELECT name, kind, price\nFROM gear\nWHERE price < 50\nORDER BY price DESC;', error: null, ran: false },

    openHome() {
      clearTimeout(kick);
      clearTimeout(nextTimer);
      stop();
      rig.setShots(shotsFor(homeLayout));
      settle(homeModel, 0);
      set({ route: 'home', model: homeModel, layout: homeLayout, phase: null, hover: null, pinned: null, autoplay: false, drawer: false });
    },

    openStep(lessonId, stepIndex) {
      const lesson = findLesson(lessonId);
      const layout = get().route === 'learn' && get().lessonId === lessonId ? get().layout : layoutFor(lesson.data);
      const key = `${lessonId}/${lesson.steps[stepIndex].id}`;
      const done = get().done.includes(key) ? get().done : [...get().done, key];
      save({ done });
      clearTimeout(nextTimer);
      set({ route: 'learn', lessonId, stepIndex, knobs: {}, done, drawer: false });
      show(modelForStep(lesson, stepIndex), layout, { focus: lesson.steps[stepIndex].focus });
    },

    openSandbox() {
      clearTimeout(nextTimer);
      set({ route: 'sandbox', autoplay: false, drawer: false });
      get().runSandbox(get().sandbox.sql);
    },

    setKnob(key, value) {
      const { lessonId, stepIndex } = get();
      const knobs = { ...get().knobs, [key]: value };
      const lesson = findLesson(lessonId);
      set({ knobs, autoplay: false });
      show(modelForStep(lesson, stepIndex, knobs), get().layout, { focus: lesson.steps[stepIndex].focus, speed: 2.4 });
    },

    replay(speed = 1) {
      const { model, layout, route, lessonId, stepIndex } = get();
      show(model, layout, { focus: route === 'learn' ? findLesson(lessonId).steps[stepIndex].focus : 'all', speed });
    },

    runSandbox(sql) {
      const { sandbox, model, route } = get();
      try {
        const next = buildModel({ db: sandbox.db, sql, mode: 'query', previous: sandbox.ran && route === 'sandbox' ? model : null });
        set({ sandbox: { db: next.db, sql, error: null, ran: true } });
        show(next, layoutFor(sandboxShop), { focus: 'all', speed: 1.4 });
        return true;
      } catch (error) {
        set({ sandbox: { ...sandbox, sql, error: error.message } });
        return false;
      }
    },
    resetSandbox() {
      set({ sandbox: { ...get().sandbox, db: sandboxShop, error: null, ran: false } });
      get().runSandbox('SELECT *\nFROM gear;');
    },

    /** The step before or after the current one, crossing into the next lesson when needed. */
    neighbour(offset) {
      const { lessonId, stepIndex } = get();
      const at = lessons.findIndex((l) => l.id === lessonId);
      let lesson = lessons[at];
      let step = lesson.steps[stepIndex + offset];
      if (!step) {
        lesson = lessons[at + offset];
        step = offset > 0 ? lesson?.steps[0] : lesson?.steps.at(-1);
      }
      return step ? { lesson, step, href: `#/learn/${lesson.id}/${step.id}`, crosses: lesson.id !== lessonId } : null;
    },

    setHover: (hover) => set({ hover }),
    setPinned: (pinned) => set({ pinned: same(pinned, get().pinned) ? null : pinned }),
    toggleFollow() {
      const follow = !get().follow;
      set({ follow });
      if (!follow) rig.go('all');
    },
    toggleAutoplay() {
      const autoplay = !get().autoplay;
      set({ autoplay });
      if (autoplay && get().phase === null) scheduleNext();
      else if (!autoplay) clearTimeout(nextTimer);
    },
    toggleTheme() {
      const theme = get().theme === 'dark' ? 'light' : 'dark';
      save({ theme });
      set({ theme });
    },
    set,
  };
});

export const same = (a, b) => !!a && !!b && a.table === b.table && a.key === b.key;

/** SQL text of the current lesson step, with the reader's knob applied. */
export const currentSql = (s) => stepSql(findLesson(s.lessonId).steps[s.stepIndex], s.knobs);
