import { SqlError } from './tokenize.js';

export const formatValue = (v) => {
  if (v === null || v === undefined) return 'NULL';
  if (v === true) return 'true';
  if (v === false) return 'false';
  if (typeof v === 'number') return String(Math.round(v * 100) / 100);
  return v;
};

const fail = (message) => {
  throw new SqlError(message);
};

const compareValues = (a, b) => {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a !== typeof b) fail(`Cannot compare ${formatValue(a)} with ${formatValue(b)}.`);
  return a < b ? -1 : a > b ? 1 : 0;
};

const OPERATORS = {
  '=': (c) => c === 0,
  '<>': (c) => c !== 0,
  '<': (c) => c < 0,
  '>': (c) => c > 0,
  '<=': (c) => c <= 0,
  '>=': (c) => c >= 0,
};

const not = (v) => (v === null ? null : !v);
const truth = (v) => {
  if (v === null || typeof v === 'boolean') return v;
  return fail(`Expected a true or false condition, got ${formatValue(v)}.`);
};
const number = (v) => (typeof v === 'number' ? v : fail(`Expected a number, got ${formatValue(v)}.`));

const FUNCTIONS = {
  round: (v, digits = 0) => (v === null ? null : Math.round(number(v) * 10 ** digits) / 10 ** digits),
  upper: (v) => (v === null ? null : String(v).toUpperCase()),
  lower: (v) => (v === null ? null : String(v).toLowerCase()),
  length: (v) => (v === null ? null : String(v).length),
  coalesce: (...args) => args.find((v) => v !== null) ?? null,
};

/** Finds which table in scope owns a column, with the same complaints a real database makes. */
export function resolveColumn(node, scope) {
  if (node.table) {
    const owner = scope.find((s) => s.alias === node.table);
    if (!owner) fail(`Table "${node.table}" is not part of this query.`);
    if (!owner.columns.includes(node.name)) fail(`Column "${node.table}.${node.name}" does not exist.`);
    return owner;
  }
  const owners = scope.filter((s) => s.columns.includes(node.name));
  if (!owners.length) fail(`Column "${node.name}" does not exist.`);
  if (owners.length > 1) fail(`Column "${node.name}" is ambiguous. Put the table name in front of it.`);
  return owners[0];
}

/**
 * Evaluates an expression using SQL's three-valued logic: true, false and NULL.
 * `ctx.env` maps table aliases to row values; `ctx.group` holds the envs of a group, if there is one.
 */
export function evaluate(node, ctx) {
  const run = (n) => evaluate(n, ctx);
  if (ctx.group && ctx.groupKeys?.includes(JSON.stringify(node))) return evaluate(node, { ...ctx, group: null });

  switch (node.type) {
    case 'literal':
      return node.value;
    case 'column': {
      const owner = resolveColumn(node, ctx.scope);
      if (ctx.group) fail(`Column "${node.name}" must appear in GROUP BY or inside an aggregate function.`);
      return ctx.env[owner.alias]?.[node.name] ?? null;
    }
    case 'and': {
      const l = truth(run(node.left));
      if (l === false) return false;
      const r = truth(run(node.right));
      return r === false ? false : l === null || r === null ? null : true;
    }
    case 'or': {
      const l = truth(run(node.left));
      if (l === true) return true;
      const r = truth(run(node.right));
      return r === true ? true : l === null || r === null ? null : false;
    }
    case 'not':
      return not(truth(run(node.value)));
    case 'compare': {
      const l = run(node.left);
      const r = run(node.right);
      return l === null || r === null ? null : OPERATORS[node.op](compareValues(l, r));
    }
    case 'isnull':
      return (run(node.value) === null) !== node.negated;
    case 'in': {
      const v = run(node.value);
      if (v === null) return null;
      const options = node.options.map(run);
      const hit = options.some((o) => o !== null && compareValues(v, o) === 0);
      const answer = hit ? true : options.includes(null) ? null : false;
      return node.negated ? not(answer) : answer;
    }
    case 'between': {
      const [v, low, high] = [node.value, node.low, node.high].map(run);
      if (v === null || low === null || high === null) return null;
      return (compareValues(v, low) >= 0 && compareValues(v, high) <= 0) !== node.negated;
    }
    case 'like': {
      const v = run(node.value);
      const pattern = run(node.pattern);
      if (v === null || pattern === null) return null;
      const source = String(pattern)
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replace(/%/g, '[\\s\\S]*')
        .replace(/_/g, '[\\s\\S]');
      return new RegExp(`^${source}$`, node.insensitive ? 'i' : '').test(String(v)) !== node.negated;
    }
    case 'math': {
      const l = run(node.left);
      const r = run(node.right);
      if (l === null || r === null) return null;
      if (node.op === '||') return formatValue(l) + formatValue(r);
      const [a, b] = [number(l), number(r)];
      if ((node.op === '/' || node.op === '%') && b === 0) fail('Division by zero.');
      return { '+': a + b, '-': a - b, '*': a * b, '/': a / b, '%': a % b }[node.op];
    }
    case 'case':
      for (const branch of node.branches) if (truth(run(branch.when)) === true) return run(branch.then);
      return run(node.otherwise);
    case 'call': {
      const fn = FUNCTIONS[node.fn];
      if (!Object.hasOwn(FUNCTIONS, node.fn)) fail(`Function ${node.fn}() is not available here.`);
      return fn(...node.args.map(run));
    }
    case 'aggregate':
      return aggregate(node, ctx);
    default:
      return fail('This expression is not supported.');
  }
}

function aggregate(node, ctx) {
  if (!ctx.group) fail(`${node.fn.toUpperCase()}() is not allowed here.`);
  if (!node.value) return ctx.group.length;
  let values = ctx.group
    .map((env) => evaluate(node.value, { scope: ctx.scope, env }))
    .filter((v) => v !== null);
  if (node.distinct) values = [...new Set(values)];
  if (node.fn === 'count') return values.length;
  if (!values.length) return null;
  if (node.fn === 'min') return values.reduce((a, b) => (compareValues(a, b) <= 0 ? a : b));
  if (node.fn === 'max') return values.reduce((a, b) => (compareValues(a, b) >= 0 ? a : b));
  const sum = values.reduce((a, b) => a + number(b), 0);
  return node.fn === 'sum' ? sum : sum / values.length;
}

export const hasAggregate = (node) => {
  if (!node || typeof node !== 'object') return false;
  if (node.type === 'aggregate') return true;
  return Object.values(node).some((v) => (Array.isArray(v) ? v.some(hasAggregate) : hasAggregate(v)));
};

/** Compares two values for ORDER BY, where NULL has a position of its own. */
export function orderValues(a, b, { descending, nullsFirst }) {
  if (a === null || b === null) {
    if (a === b) return 0;
    return (a === null) === nullsFirst ? -1 : 1;
  }
  return descending ? compareValues(b, a) : compareValues(a, b);
}

/** Lists the individual tests in a condition with real values filled in, such as "120 < 80 ✗". */
export function explain(node, ctx) {
  if (node.type === 'and' || node.type === 'or') return [...explain(node.left, ctx), ...explain(node.right, ctx)];
  const answer = evaluate(node, ctx);
  const show = (n) => {
    const v = evaluate(n, ctx);
    return typeof v === 'string' ? `'${v}'` : formatValue(v);
  };
  const no = node.negated ? 'NOT ' : '';
  let text;
  if (node.type === 'compare') text = `${show(node.left)} ${node.op} ${show(node.right)}`;
  else if (node.type === 'isnull') text = `${show(node.value)} IS ${no}NULL`;
  else if (node.type === 'in') text = `${show(node.value)} ${no}IN (${node.options.map(show).join(', ')})`;
  else if (node.type === 'between') text = `${show(node.value)} ${no}BETWEEN ${show(node.low)} AND ${show(node.high)}`;
  else if (node.type === 'like') text = `${show(node.value)} ${no}LIKE ${show(node.pattern)}`;
  else if (node.type === 'not') text = `NOT (${explain(node.value, ctx).map((t) => t.text).join(', ')})`;
  else text = 'condition';
  return [{ text, answer }];
}
