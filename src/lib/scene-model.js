import { formatValue, runSql } from '../sql/index.js';
import { stepSql } from '../data/lessons.js';

export const MAX_ROWS = 10;
export const MAX_CARDS = 8;
export const PRODUCTS = ['Moka Pot', 'Dripper', 'Hand Grinder', 'Kettle', 'Stoneware Mug', 'Glass Server', 'Bean Tin', 'Milk Pitcher'];

const money = (v) => (typeof v === 'number' ? `$${formatValue(v)}` : null);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Decides what the shop page can draw from an answer. It only ever sees the columns it was given. */
export function pageFrom(result) {
  if (!result) return { status: 'empty', view: 'cards', items: [], count: 0, title: 'Products' };
  const { columns, rows } = result;
  const last = columns.length - 1;
  const isChart = result.grouped && rows.length > 0 && rows.every((r) => r.values[last] === null || typeof r.values[last] === 'number');
  if (isChart) {
    const top = Math.max(...rows.map((r) => Math.abs(r.values[last] ?? 0)), 1e-6);
    return {
      status: 'ready',
      view: 'chart',
      title: columns[last].replace(/_/g, ' '),
      count: rows.length,
      caption: plural(rows.length, 'group'),
      items: rows.slice(0, MAX_CARDS).map((r) => ({
        title: last === 0 ? columns[0] : r.values.slice(0, last).map(formatValue).join(' · '),
        value: formatValue(r.values[last]),
        share: Math.abs(r.values[last] ?? 0) / top,
      })),
    };
  }
  return {
    status: 'ready',
    view: 'cards',
    title: 'Products',
    count: rows.length,
    caption: rows.length ? plural(rows.length, 'row') + ' received' : 'Nothing matches',
    items: rows.slice(0, MAX_CARDS).map((r) => {
      const get = (c) => (columns.includes(c) ? r.values[columns.indexOf(c)] : undefined);
      const product = PRODUCTS.includes(get('name')) ? get('name') : null;
      const titleAt = columns.includes('name') ? columns.indexOf('name') : Math.max(0, r.values.findIndex((v) => typeof v === 'string'));
      const hasSale = typeof get('sale') === 'number';
      const details = r.values.filter((_, i) => i !== titleAt && !['id', 'price', 'sale', 'rating', 'maker_id'].includes(columns[i]));
      return {
        product,
        title: formatValue(r.values[titleAt]),
        price: money(hasSale ? get('sale') : get('price')),
        was: hasSale ? money(get('price')) : null,
        rating: typeof get('rating') === 'number' ? formatValue(get('rating')) : null,
        detail: details.map(formatValue).join(' · '),
      };
    }),
  };
}

/** Lines up every table row with what it was, what it became and what the query thought of it. */
function describeTables(before, after, result) {
  return Object.keys(after).map((name) => {
    const old = new Map(before[name].rows.map((r, i) => [r.key, { ...r, slot: i }]));
    const now = new Map(after[name].rows.map((r, i) => [r.key, { ...r, slot: i }]));
    const rows = [...new Set([...old.keys(), ...now.keys()])].map((key) => {
      const [was, is] = [old.get(key), now.get(key)];
      const trace = result?.trace[name]?.[key];
      return {
        key,
        before: was?.values ?? null,
        after: is?.values ?? null,
        slotBefore: was?.slot ?? is.slot,
        slotAfter: is?.slot ?? was.slot,
        changed: was && is ? after[name].columns.filter((c) => was.values[c] !== is.values[c]) : [],
        kept: trace ? trace.kept : null,
        note: trace?.note ?? '',
      };
    });
    return { name, columns: after[name].columns, rows, touched: result?.touched[name] ?? {} };
  });
}

let serial = 0;

/** Runs a step's SQL and returns everything the 3D scene needs to act it out. Throws SqlError on bad SQL. */
export function buildModel({ db, sql, mode, previous = null }) {
  const run = sql && mode !== 'idle' ? runSql(sql, db) : { db, result: null, wrote: false, verbs: [] };
  if (Object.values(run.db).some((t) => t.rows.length > MAX_ROWS)) throw new Error(`The rack holds ${MAX_ROWS} rows. Delete one or reset the data.`);
  const { result } = run;
  const answers = result && mode !== 'send';
  const shown = answers ? result : mode === 'write' || (mode === 'query' && !result) ? (previous?.result ?? null) : null;
  const page =
    mode === 'send'
      ? { status: 'waiting', view: 'cards', items: [], count: 0, title: 'Products', caption: 'Loading' }
      : pageFrom(shown);
  return {
    id: ++serial,
    mode,
    sql,
    db: run.db,
    wrote: run.wrote,
    asks: !!result,
    verbs: run.verbs,
    pipeline: result?.pipeline ?? run.verbs,
    tested: result?.tested ?? false,
    tables: describeTables(db, run.db, result),
    result: shown,
    previousResult: previous?.result ?? null,
    page,
    previousPage: previous?.page ?? pageFrom(null),
    stale: run.wrote && !result && !!previous?.result,
  };
}

/** Builds one model for each step up to `index`, so writes in earlier steps carry over. */
export function modelForStep(lesson, index, knobs = {}) {
  let db = lesson.data;
  let model = null;
  for (let i = 0; i <= index; i++) {
    const step = lesson.steps[i];
    model = buildModel({ db, sql: stepSql(step, i === index ? knobs : {}), mode: step.mode, previous: model });
    db = model.db;
  }
  return model;
}
