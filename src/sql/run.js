import { parse } from './parse.js';
import { SqlError } from './tokenize.js';
import { evaluate, explain, hasAggregate, orderValues, resolveColumn } from './evaluate.js';

/**
 * A database is `{ [table]: { columns: string[], rows: [{ key, values }] } }`.
 * `key` identifies a physical row for the 3D scene and never changes, even when `id` does.
 */
const fail = (message) => {
  throw new SqlError(message);
};

const getTable = (db, name) => (Object.hasOwn(db, name) ? db[name] : fail(`Table "${name}" does not exist.`));

const collectColumns = (node, found = []) => {
  if (!node || typeof node !== 'object') return found;
  if (node.type === 'column') found.push(node);
  else Object.values(node).forEach((v) => (Array.isArray(v) ? v.forEach((x) => collectColumns(x, found)) : collectColumns(v, found)));
  return found;
};

const label = (item) => {
  if (item.alias) return item.alias;
  if (item.expr.type === 'column') return item.expr.name;
  if (item.expr.type === 'aggregate' || item.expr.type === 'call') return item.expr.fn;
  return '?column?';
};

const mark = (tests) => tests.map((t) => `${t.text} ${t.answer === true ? '✓' : t.answer === null ? '→ NULL' : '✗'}`).join('   ');

function runSelect(q, db) {
  const scope = [q.from, ...q.joins.map((j) => j.table)].map((t) => ({
    alias: t.alias,
    table: t.name,
    columns: getTable(db, t.name).columns,
  }));
  if (new Set(scope.map((s) => s.alias)).size !== scope.length) fail('Two tables share a name. Give one an alias.');

  // Everything the scene needs to show about each source row: did it survive, and why.
  const trace = {};
  scope.forEach((s) => {
    trace[s.table] ??= {};
    getTable(db, s.table).rows.forEach((r) => (trace[s.table][r.key] = { kept: false, note: '' }));
  });

  // FROM and JOIN: build combined rows. Each one remembers which physical rows it came from.
  const entry = (alias, row) => ({ env: { [alias]: row.values }, keys: [{ table: scope.find((s) => s.alias === alias).table, key: row.key }] });
  let rows = getTable(db, q.from.name).rows.map((r) => entry(q.from.alias, r));
  q.joins.forEach((join, n) => {
    const visible = scope.slice(0, n + 2);
    const right = getTable(db, join.table.name).rows;
    rows = rows.flatMap((left) => {
      const matches = right
        .filter((r) => evaluate(join.on, { scope: visible, env: { ...left.env, [join.table.alias]: r.values } }) === true)
        .map((r) => ({
          env: { ...left.env, [join.table.alias]: r.values },
          keys: [...left.keys, { table: join.table.name, key: r.key }],
        }));
      if (matches.length) return matches;
      const first = left.keys[0];
      if (join.kind === 'left') {
        trace[first.table][first.key].note = 'no match, kept with NULLs';
        return [{ env: { ...left.env, [join.table.alias]: null }, keys: left.keys }];
      }
      trace[first.table][first.key].note = 'no match';
      return [];
    });
    const matched = new Set(rows.flatMap((r) => r.keys.filter((k) => k.table === join.table.name).map((k) => k.key)));
    right.forEach((r) => {
      if (!matched.has(r.key)) trace[join.table.name][r.key].note ||= 'no match';
    });
  });

  // WHERE: ask every row the same question and keep only the ones that answer true.
  if (q.where) {
    if (hasAggregate(q.where)) fail('Aggregates are not allowed in WHERE. Use HAVING.');
    rows = rows.filter((r) => {
      const ctx = { scope, env: r.env };
      const passed = evaluate(q.where, ctx) === true;
      const note = mark(explain(q.where, ctx));
      r.keys.forEach((k) => {
        const t = trace[k.table][k.key];
        if (passed || !t.kept) t.note = note;
        if (passed) t.kept = true;
      });
      return passed;
    });
  }
  Object.values(trace).forEach((t) => Object.values(t).forEach((r) => (r.kept = false)));

  // SELECT list, with * expanded.
  const items = q.items.flatMap((item) => {
    if (!item.star) return [{ ...item, label: label(item) }];
    const from = item.table ? scope.filter((s) => s.alias === item.table) : scope;
    if (!from.length) fail(`Table "${item.table}" is not part of this query.`);
    return from.flatMap((s) => s.columns.map((c) => ({ expr: { type: 'column', table: s.alias, name: c }, label: c })));
  });
  const all = [...items.map((i) => i.expr), q.where, q.having, ...q.groupBy, ...q.joins.map((j) => j.on)];
  all.forEach((e) => collectColumns(e).forEach((c) => resolveColumn(c, scope)));

  // GROUP BY: fold rows into groups. Without it, an aggregate folds everything into one.
  const grouped = q.groupBy.length > 0 || items.some((i) => hasAggregate(i.expr)) || hasAggregate(q.having);
  if (q.having && !grouped) fail('HAVING needs GROUP BY or an aggregate.');
  let units;
  if (grouped) {
    const groups = new Map();
    rows.forEach((r) => {
      const id = JSON.stringify(q.groupBy.map((g) => evaluate(g, { scope, env: r.env })));
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(r);
    });
    if (!q.groupBy.length && !groups.size) groups.set('[]', []);
    const groupKeys = q.groupBy.map((g) => JSON.stringify(g));
    units = [...groups.values()].map((members) => ({
      ctx: { scope, env: members[0]?.env ?? {}, group: members.map((m) => m.env), groupKeys },
      keys: members.flatMap((m) => m.keys),
    }));
    if (q.having)
      units = units.filter((u) => {
        const passed = evaluate(q.having, u.ctx) === true;
        if (!passed) u.keys.forEach((k) => (trace[k.table][k.key].note = `group left out: ${mark(explain(q.having, u.ctx))}`));
        return passed;
      });
  } else units = rows.map((r) => ({ ctx: { scope, env: r.env }, keys: r.keys }));

  let output = units.map((u) => ({ ...u, values: items.map((i) => evaluate(i.expr, u.ctx)) }));

  // DISTINCT: identical answers collapse into one, which keeps every source row it came from.
  if (q.distinct) {
    const unique = new Map();
    output.forEach((o) => {
      const id = JSON.stringify(o.values);
      if (unique.has(id)) unique.get(id).keys.push(...o.keys);
      else unique.set(id, { ...o, keys: [...o.keys] });
    });
    output = [...unique.values()];
  }

  if (q.orderBy.length) {
    const sortKey = (o, value) => {
      if (value.type === 'literal' && Number.isInteger(value.value)) {
        if (value.value < 1 || value.value > items.length) fail(`ORDER BY position ${value.value} is not in the SELECT list.`);
        return o.values[value.value - 1];
      }
      const n = value.type === 'column' && !value.table ? items.findIndex((i) => i.label === value.name) : -1;
      return n >= 0 ? o.values[n] : evaluate(value, o.ctx);
    };
    output = output
      .map((o) => ({ o, sort: q.orderBy.map((k) => sortKey(o, k.value)) }))
      .sort((a, b) => {
        for (let n = 0; n < q.orderBy.length; n++) {
          const c = orderValues(a.sort[n], b.sort[n], q.orderBy[n]);
          if (c) return c;
        }
        return 0;
      })
      .map((x) => x.o);
  }

  const start = q.offset ?? 0;
  const end = q.limit === null ? Infinity : start + q.limit;
  output.forEach((o, n) => {
    if (n < start || n >= end) o.keys.forEach((k) => (trace[k.table][k.key].note = n < start ? 'skipped by OFFSET' : 'cut by LIMIT'));
  });
  output = output.slice(start, end);
  output.forEach((o) => o.keys.forEach((k) => (trace[k.table][k.key].kept = true)));

  const touched = {};
  const touch = (e, kind) =>
    collectColumns(e).forEach((c) => {
      const owner = resolveColumn(c, scope);
      (touched[owner.table] ??= {})[c.name] ??= kind;
    });
  [q.where, q.having, ...q.groupBy, ...q.joins.map((j) => j.on)].forEach((e) => touch(e, 'tested'));
  q.orderBy.forEach((o) => {
    if (o.value.type === 'column' && !items.some((i) => i.alias === o.value.name)) touch(o.value, 'tested');
  });
  items.forEach((i) => touch(i.expr, 'picked'));

  const pipeline = ['FROM'];
  if (q.joins.length) pipeline.push('JOIN');
  if (q.where) pipeline.push('WHERE');
  if (q.groupBy.length) pipeline.push('GROUP BY');
  if (q.having) pipeline.push('HAVING');
  pipeline.push('SELECT');
  if (q.distinct) pipeline.push('DISTINCT');
  if (q.orderBy.length) pipeline.push('ORDER BY');
  if (q.limit !== null || q.offset !== null) pipeline.push('LIMIT');

  return {
    type: 'select',
    columns: items.map((i) => i.label),
    rows: output.map((o) => ({ values: o.values, sources: o.keys })),
    trace,
    touched,
    pipeline,
    grouped,
    tested: !!(q.where || q.joins.length || q.having),
    where: q.where,
  };
}

const checkColumns = (table, name, columns) =>
  columns.forEach((c) => table.columns.includes(c) || fail(`Column "${c}" of table "${name}" does not exist.`));

function runInsert(q, db, nextKey) {
  const table = getTable(db, q.table);
  const columns = q.columns ?? table.columns;
  checkColumns(table, q.table, columns);
  const added = q.rows.map((exprs) => {
    if (exprs.length !== columns.length) fail(`INSERT lists ${columns.length} columns but gives ${exprs.length} values.`);
    const values = Object.fromEntries(table.columns.map((c) => [c, null]));
    columns.forEach((c, n) => (values[c] = evaluate(exprs[n], { scope: [], env: {} })));
    if (values.id === null && table.columns.includes('id')) values.id = 1 + Math.max(0, ...table.rows.map((r) => r.values.id));
    if (table.rows.some((r) => r.values.id === values.id)) fail(`Duplicate key: id ${values.id} already exists.`);
    return { key: nextKey(), values };
  });
  return { ...table, rows: [...table.rows, ...added] };
}

const matcher = (q, table) => {
  const scope = [{ alias: q.table, table: q.table, columns: table.columns }];
  collectColumns(q.where).forEach((c) => resolveColumn(c, scope));
  return (row) => !q.where || evaluate(q.where, { scope, env: { [q.table]: row.values } }) === true;
};

function runUpdate(q, db) {
  const table = getTable(db, q.table);
  checkColumns(table, q.table, q.changes.map((c) => c.column));
  const matches = matcher(q, table);
  const scope = [{ alias: q.table, table: q.table, columns: table.columns }];
  return {
    ...table,
    rows: table.rows.map((row) => {
      if (!matches(row)) return row;
      const changes = q.changes.map((c) => [c.column, evaluate(c.value, { scope, env: { [q.table]: row.values } })]);
      return { key: row.key, values: { ...row.values, ...Object.fromEntries(changes) } };
    }),
  };
}

function runDelete(q, db) {
  const table = getTable(db, q.table);
  const matches = matcher(q, table);
  return { ...table, rows: table.rows.filter((r) => !matches(r)) };
}

/** Runs every statement in order. Never mutates `db`; returns the new one with the last SELECT's result. */
export function runSql(sql, db) {
  let current = db;
  let result = null;
  let wrote = false;
  let counter = Math.max(0, ...Object.values(db).flatMap((t) => t.rows.map((r) => r.key)));
  const statements = parse(sql);
  for (const q of statements) {
    if (q.type === 'select') result = runSelect(q, current);
    else {
      wrote = true;
      const write = { insert: runInsert, update: runUpdate, delete: runDelete }[q.type];
      current = { ...current, [q.table]: write(q, current, () => ++counter) };
    }
  }
  return { db: current, result, wrote, verbs: statements.map((s) => s.type.toUpperCase()) };
}
