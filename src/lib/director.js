import gsap from 'gsap';
import { rig } from './rig.js';
import { reducedMotion, wake } from './motion.js';

/** One number per phase of a query's life. Every moving thing in the scene derives its pose from these. */
export const flow = { write: 1, query: 1, scan: 1, copy: 1, deliver: 1, cards: 1 };

const PHASES = {
  idle: [],
  send: ['query', 'scan'],
  return: ['copy', 'deliver', 'cards'],
  query: ['query', 'scan', 'copy', 'deliver', 'cards'],
  write: ['write'],
};

export const phasesOf = (model) => {
  const phases = PHASES[model.mode];
  if (model.mode !== 'query') return phases;
  if (!model.asks) return model.wrote ? ['write'] : [];
  return model.wrote ? ['write', ...phases] : phases;
};

const CAMERA = { write: 'db', query: 'wire', scan: 'db', copy: 'all', deliver: 'all', cards: 'app' };

let timeline = null;

export function stop() {
  timeline?.kill();
  timeline = null;
}

/** Puts the scene at the end (1) or the beginning (0) of a model without animating. */
export function settle(model, value = 1) {
  stop();
  const active = phasesOf(model);
  Object.keys(flow).forEach((k) => (flow[k] = active.includes(k) ? value : 1));
  wake(1);
}

/** Acts out a model from start to finish. */
export function play(model, { speed = 1, focus = 'all', follow = true, onPhase, onDone } = {}) {
  settle(model, 0);
  const phases = phasesOf(model);
  if (reducedMotion() || !phases.length) {
    settle(model, 1);
    if (follow) rig.go(focus);
    onPhase?.(null);
    onDone?.();
    return;
  }
  const rows = Math.max(...model.tables.map((t) => t.rows.length), 1);
  const answers = Math.min(model.result?.rows.length ?? 0, 10);
  const seconds = {
    write: 1.3,
    query: 1.35,
    scan: model.tested ? 0.5 + rows * 0.24 : 0.4 + rows * 0.08,
    copy: 0.9 + answers * 0.09,
    deliver: 0.95,
    cards: 0.6 + answers * 0.08,
  };
  timeline = gsap.timeline({
    onUpdate: () => wake(0.4),
    onComplete: () => {
      timeline = null;
      onPhase?.(null);
      if (follow) rig.go(focus);
      onDone?.();
    },
  });
  phases.forEach((phase) => {
    timeline.call(() => {
      onPhase?.(phase);
      if (follow) rig.go(CAMERA[phase], { gentle: true });
    });
    timeline.to(flow, { [phase]: 1, duration: seconds[phase], ease: phase === 'query' || phase === 'deliver' ? 'power1.inOut' : 'none' });
  });
  timeline.timeScale(speed);
  wake(1);
}
