import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultKnobs, findLesson, lessons, sandboxExamples } from '../src/data/lessons.js';
import { sandboxShop } from '../src/data/datasets.js';
import { MAX_ROWS, buildModel, modelForStep } from '../src/lib/scene-model.js';

const at = (lessonId, stepId, knobs) => {
  const lesson = findLesson(lessonId);
  return modelForStep(lesson, lesson.steps.findIndex((s) => s.id === stepId), knobs);
};
const column = (model, name) => model.result.rows.map((r) => r.values[model.result.columns.indexOf(name)]);
const left = (model) => model.tables[0].rows.filter((r) => r.kept === false).map((r) => r.after.name);

test('ids are unique, so every step has its own address', () => {
  const ids = lessons.flatMap((l) => l.steps.map((s) => `${l.id}/${s.id}`));
  assert.equal(new Set(ids).size, ids.length);
});

test('every step runs, at every position of its knob', () => {
  for (const lesson of lessons)
    lesson.steps.forEach((step, i) => {
      const { knob } = step;
      const values = !knob ? [undefined] : (knob.options?.map((o) => o.value) ?? Array.from({ length: (knob.max - knob.min) / knob.step + 1 }, (_, n) => knob.min + n * knob.step));
      if (knob) assert.ok(values.includes(defaultKnobs(step)[knob.key]), `${step.id} starts off its own scale`);
      values.forEach((v) => modelForStep(lesson, i, knob ? { [knob.key]: v } : {}));
    });
});

test('round trip: the page keeps the old answer until it asks again', () => {
  assert.equal(at('round-trip', 'an-empty-page').page.status, 'empty');
  const sent = at('round-trip', 'the-question-leaves');
  assert.equal(sent.result, null);
  assert.equal(sent.page.status, 'waiting');
  assert.equal(at('round-trip', 'copies-come-back').page.items.length, 7);
  const written = at('round-trip', 'the-table-moves-on');
  assert.equal(written.stale, true);
  assert.equal(written.page.items[0].price, '$38');
  assert.equal(written.tables[0].rows[0].after.price, 29);
  assert.deepEqual(written.tables[0].rows[0].changed, ['price']);
  const again = at('round-trip', 'ask-again');
  assert.equal(again.page.items.length, 8);
  assert.equal(again.page.items[0].price, '$29');
});

test('WHERE: the rows named in the copy are the rows left out', () => {
  assert.deepEqual(left(at('where', 'and-narrows')), ['Hand Grinder', 'Kettle', 'Glass Server', 'Bean Tin']);
  assert.deepEqual(column(at('where', 'or-widens'), 'name'), ['Dripper', 'Hand Grinder', 'Stoneware Mug', 'Bean Tin']);
});

test('NULL: unknown origins fail <> and = NULL', () => {
  assert.deepEqual(left(at('null', 'neither-yes-nor-no')), ['Dripper', 'Kettle', 'Glass Server', 'Bean Tin']);
  assert.deepEqual(column(at('null', 'ask-for-the-gap'), 'name'), ['Kettle', 'Bean Tin']);
  assert.equal(at('null', 'ask-for-the-gap', { test: '= NULL' }).result.rows.length, 0);
});

test('shaping: counts quoted in the copy are right', () => {
  assert.equal(at('distinct', 'folded').result.rows.length, 3);
  assert.deepEqual(at('group-by', 'one-number').result.rows[0].values, [7, 50.29]);
  assert.equal(at('group-by', 'one-per-kind').page.view, 'chart');
  assert.deepEqual(column(at('group-by', 'filter-groups'), 'kind'), ['Beans', 'Brewing']);
  assert.equal(at('group-by', 'one-per-kind', { fn: 'SUM' }).result.rows.find((r) => r.values[0] === 'Serving').values[1], 50);
});

test('joins: pairs, and pairs with gaps', () => {
  const inner = at('joins', 'inner-join');
  assert.deepEqual(left(inner), ['Kettle', 'Bean Tin']);
  assert.deepEqual(inner.tables[1].rows.filter((r) => !r.kept).map((r) => r.after.name), ['Polar Supply']);
  assert.equal(at('joins', 'left-join').page.items.length, 7);
});

test('sandbox examples all return an answer', () => {
  sandboxExamples.forEach((e) => assert.ok(buildModel({ db: sandboxShop, sql: e.sql, mode: 'query' }).result.rows.length > 0, e.label));
});

test('the rack refuses more rows than it can show', () => {
  const values = Array.from({ length: MAX_ROWS }, (_, i) => `('Tray ${i}')`).join(', ');
  assert.throws(() => buildModel({ db: sandboxShop, sql: `INSERT INTO gear (name) VALUES ${values}`, mode: 'query' }), /rack holds/);
});
