import { useStore } from '../store/useStore.js';
import { defaultKnobs, findLesson } from '../data/lessons.js';
import Icon from './Icon.jsx';
import { Copy } from './Text.jsx';

function Knob({ knob, value, onChange }) {
  if (knob.options)
    return (
      <fieldset className="knob">
        <legend>{knob.label}</legend>
        <div className="segments">
          {knob.options.map((o) => (
            <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => o.value !== value && onChange(o.value)}>
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>
    );
  const shown = knob.unit === '$' ? `$${value}` : `${value}${knob.unit ?? ''}`;
  return (
    <label className="knob">
      <span>
        {knob.label} <output>{shown}</output>
      </span>
      <input
        type="range"
        min={knob.min}
        max={knob.max}
        step={knob.step}
        value={value}
        style={{ '--fill': `${((value - knob.min) / (knob.max - knob.min)) * 100}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export default function StepPanel() {
  const { lessonId, stepIndex, knobs } = useStore();
  const { neighbour, setKnob } = useStore.getState();
  const lesson = findLesson(lessonId);
  const step = lesson.steps[stepIndex];
  const [back, next] = [neighbour(-1), neighbour(1)];
  const values = { ...defaultKnobs(step), ...knobs };
  return (
    <section className="step panel" aria-live="polite">
      <div className="step-meta">
        <span>
          {lesson.title}, step {stepIndex + 1} of {lesson.steps.length}
        </span>
        <span className={`tag tag-${step.mode}`}>{step.tag}</span>
      </div>
      <h1>{step.title}</h1>
      {step.body.map((p) => (
        <p key={p}>
          <Copy>{p}</Copy>
        </p>
      ))}
      {step.knob && <Knob knob={step.knob} value={values[step.knob.key]} onChange={(v) => setKnob(step.knob.key, v)} />}
      <div className="step-actions">
        <a className="button" href={back?.href ?? '#/'} aria-label={back ? `Back: ${back.step.title}` : 'Back to the home page'}>
          <Icon name="left" />
          Back
        </a>
        <a className="button primary" href={next?.href ?? '#/sandbox'}>
          <span>{next ? (next.crosses ? next.lesson.title : next.step.title) : 'Try the sandbox'}</span>
          <Icon name="right" />
        </a>
      </div>
    </section>
  );
}
