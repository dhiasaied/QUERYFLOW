import { SqlError, tokenize } from './tokenize.js';

const AGGREGATES = new Set(['count', 'sum', 'avg', 'min', 'max']);
const COMPARISONS = new Set(['=', '<>', '!=', '<', '>', '<=', '>=']);

/** Recursive-descent parser for the SQL subset the course teaches. Returns a list of statements. */
export function parse(sql) {
  const tokens = tokenize(sql).filter((t) => t.type !== 'space' && t.type !== 'comment');
  let i = 0;

  const peek = (n = 0) => tokens[i + n];
  const is = (value, n = 0) => {
    const t = peek(n);
    return !!t && (t.type === 'keyword' || t.type === 'symbol') && t.value === value;
  };
  const accept = (value) => (is(value) ? tokens[i++] : null);
  const seen = () => (peek() ? `"${peek().text}"` : 'the end of the query');
  const expect = (value) => accept(value) || fail(`Expected ${value} but found ${seen()}.`);
  const fail = (message) => {
    throw new SqlError(message);
  };
  const name = (what) => (peek()?.type === 'name' ? tokens[i++].value : fail(`Expected ${what} but found ${seen()}.`));
  const list = (read) => {
    const out = [read()];
    while (accept(',')) out.push(read());
    return out;
  };

  const expr = () => or();
  function or() {
    let left = and();
    while (accept('OR')) left = { type: 'or', left, right: and() };
    return left;
  }
  function and() {
    let left = not();
    while (accept('AND')) left = { type: 'and', left, right: not() };
    return left;
  }
  function not() {
    return accept('NOT') ? { type: 'not', value: not() } : comparison();
  }
  function comparison() {
    const left = additive();
    if (peek()?.type === 'symbol' && COMPARISONS.has(peek().value)) {
      const op = tokens[i++].value;
      return { type: 'compare', op: op === '!=' ? '<>' : op, left, right: additive() };
    }
    if (accept('IS')) {
      const negated = !!accept('NOT');
      expect('NULL');
      return { type: 'isnull', value: left, negated };
    }
    const negated = is('NOT') && (is('IN', 1) || is('BETWEEN', 1) || is('LIKE', 1) || is('ILIKE', 1)) && !!accept('NOT');
    if (accept('IN')) {
      expect('(');
      const options = list(additive);
      expect(')');
      return { type: 'in', value: left, options, negated };
    }
    if (accept('BETWEEN')) {
      const low = additive();
      expect('AND');
      return { type: 'between', value: left, low, high: additive(), negated };
    }
    if (is('LIKE') || is('ILIKE')) {
      const insensitive = tokens[i++].value === 'ILIKE';
      return { type: 'like', value: left, pattern: additive(), insensitive, negated };
    }
    return left;
  }
  function additive() {
    let left = multiplicative();
    while (is('+') || is('-') || is('||')) left = { type: 'math', op: tokens[i++].value, left, right: multiplicative() };
    return left;
  }
  function multiplicative() {
    let left = unary();
    while (is('*') || is('/') || is('%')) left = { type: 'math', op: tokens[i++].value, left, right: unary() };
    return left;
  }
  function unary() {
    if (!accept('-')) return primary();
    const value = unary();
    if (value.type === 'literal' && typeof value.value === 'number') return { type: 'literal', value: -value.value };
    return { type: 'math', op: '-', left: { type: 'literal', value: 0 }, right: value };
  }
  function primary() {
    const t = peek();
    if (!t) fail('The query ends too early.');
    if (t.type === 'number' || t.type === 'string') return (i++, { type: 'literal', value: t.value });
    if (accept('NULL')) return { type: 'literal', value: null };
    if (accept('TRUE')) return { type: 'literal', value: true };
    if (accept('FALSE')) return { type: 'literal', value: false };
    if (accept('(')) {
      const inner = expr();
      expect(')');
      return inner;
    }
    if (accept('CASE')) {
      const branches = [];
      while (accept('WHEN')) {
        const when = expr();
        expect('THEN');
        branches.push({ when, then: expr() });
      }
      if (!branches.length) fail('CASE needs at least one WHEN.');
      const otherwise = accept('ELSE') ? expr() : { type: 'literal', value: null };
      expect('END');
      return { type: 'case', branches, otherwise };
    }
    if (t.type === 'name') {
      i++;
      if (accept('(')) {
        const fn = t.value;
        if (AGGREGATES.has(fn)) {
          if (fn === 'count' && accept('*')) {
            expect(')');
            return { type: 'aggregate', fn, value: null, distinct: false };
          }
          const distinct = !!accept('DISTINCT');
          const value = expr();
          expect(')');
          return { type: 'aggregate', fn, value, distinct };
        }
        const args = is(')') ? [] : list(expr);
        expect(')');
        return { type: 'call', fn, args };
      }
      if (accept('.')) return { type: 'column', table: t.value, name: name('a column name') };
      return { type: 'column', table: null, name: t.value };
    }
    return fail(`Did not expect ${seen()} here.`);
  }

  const alias = () => {
    if (accept('AS')) return name('a name after AS');
    return peek()?.type === 'name' ? tokens[i++].value : null;
  };
  const table = () => {
    const tableName = name('a table name');
    return { name: tableName, alias: alias() || tableName };
  };

  function select() {
    const distinct = !!accept('DISTINCT');
    const items = list(() => {
      if (accept('*')) return { star: true, table: null };
      if (peek()?.type === 'name' && is('.', 1) && is('*', 2)) {
        const t = tokens[i].value;
        i += 3;
        return { star: true, table: t };
      }
      return { expr: expr(), alias: alias() };
    });
    expect('FROM');
    const from = table();
    const joins = [];
    while (is('JOIN') || is('INNER') || is('LEFT')) {
      const kind = accept('LEFT') ? 'left' : (accept('INNER'), 'inner');
      if (kind === 'left') accept('OUTER');
      expect('JOIN');
      const target = table();
      expect('ON');
      joins.push({ kind, table: target, on: expr() });
    }
    const where = accept('WHERE') ? expr() : null;
    let groupBy = [];
    if (accept('GROUP')) {
      expect('BY');
      groupBy = list(expr);
    }
    const having = accept('HAVING') ? expr() : null;
    let orderBy = [];
    if (accept('ORDER')) {
      expect('BY');
      orderBy = list(() => {
        const value = expr();
        const descending = accept('DESC') ? true : (accept('ASC'), false);
        let nullsFirst = descending;
        if (accept('NULLS')) nullsFirst = accept('FIRST') ? true : (expect('LAST'), false);
        return { value, descending, nullsFirst };
      });
    }
    const count = (word) => {
      if (!accept(word)) return null;
      const t = peek();
      if (t?.type !== 'number' || !Number.isInteger(t.value)) fail(`${word} needs a whole number.`);
      return tokens[i++].value;
    };
    const limit = count('LIMIT');
    const offset = count('OFFSET');
    return { type: 'select', distinct, items, from, joins, where, groupBy, having, orderBy, limit, offset };
  }

  function insert() {
    expect('INTO');
    const target = name('a table name');
    let columns = null;
    if (accept('(')) {
      columns = list(() => name('a column name'));
      expect(')');
    }
    expect('VALUES');
    const rows = list(() => {
      expect('(');
      const values = list(expr);
      expect(')');
      return values;
    });
    return { type: 'insert', table: target, columns, rows };
  }

  function update() {
    const target = name('a table name');
    expect('SET');
    const changes = list(() => {
      const column = name('a column name');
      expect('=');
      return { column, value: expr() };
    });
    return { type: 'update', table: target, changes, where: accept('WHERE') ? expr() : null };
  }

  function remove() {
    expect('FROM');
    return { type: 'delete', table: name('a table name'), where: accept('WHERE') ? expr() : null };
  }

  const statements = [];
  while (i < tokens.length) {
    if (accept(';')) continue;
    if (accept('SELECT')) statements.push(select());
    else if (accept('INSERT')) statements.push(insert());
    else if (accept('UPDATE')) statements.push(update());
    else if (accept('DELETE')) statements.push(remove());
    else fail(`A query starts with SELECT, INSERT, UPDATE or DELETE, not ${seen()}.`);
    if (i < tokens.length) expect(';');
  }
  if (!statements.length) fail('Write a query first.');
  return statements;
}
