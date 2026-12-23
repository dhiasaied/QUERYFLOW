import test from 'node:test';
import assert from 'node:assert/strict';
import { runSql, SqlError, tokenize } from '../src/sql/index.js';
import { sandboxShop, shop } from '../src/data/datasets.js';

const rows = (sql, db = shop) => runSql(sql, db).result.rows.map((r) => r.values);
const names = (sql, db) => rows(sql, db).map((r) => r[0]);
const rejects = (sql, pattern, db = shop) => assert.throws(() => runSql(sql, db), (e) => e instanceof SqlError && pattern.test(e.message));

test('SELECT * returns every row and column', () => {
  const { result } = runSql('SELECT * FROM gear', shop);
  assert.equal(result.rows.length, 7);
  assert.deepEqual(result.columns, ['id', 'name', 'kind', 'price', 'rating', 'origin']);
});

test('expressions, aliases and operator precedence', () => {
  assert.deepEqual(rows("SELECT 2 + 3 * 4 AS n, -price, name || '!' FROM gear WHERE id = 1"), [[14, -38, 'Moka Pot!']]);
  assert.deepEqual(rows("SELECT CASE WHEN price > 100 THEN 'high' ELSE 'low' END FROM gear WHERE id IN (1, 3)"), [['low'], ['high']]);
});

test('WHERE keeps only rows that answer true', () => {
  assert.deepEqual(names('SELECT name FROM gear WHERE price < 40 AND rating >= 4.5'), ['Moka Pot', 'Dripper', 'Stoneware Mug']);
  assert.deepEqual(names("SELECT name FROM gear WHERE name LIKE '%er'"), ['Dripper', 'Hand Grinder', 'Glass Server']);
  assert.deepEqual(names('SELECT name FROM gear WHERE NOT price BETWEEN 20 AND 90'), ['Hand Grinder', 'Stoneware Mug']);
});

test('NULL follows three-valued logic', () => {
  assert.equal(rows('SELECT * FROM gear WHERE origin = NULL').length, 0);
  assert.equal(rows('SELECT * FROM gear WHERE origin IS NULL').length, 2);
  assert.equal(rows("SELECT * FROM gear WHERE origin <> 'Japan'").length, 3);
  assert.equal(rows("SELECT * FROM gear WHERE origin NOT IN ('Japan', NULL)").length, 0);
  assert.equal(rows("SELECT * FROM gear WHERE origin = 'Japan' OR price > 0").length, 7);
});

test('ORDER BY, NULL placement, LIMIT and OFFSET', () => {
  assert.deepEqual(names('SELECT name FROM gear ORDER BY price DESC LIMIT 2'), ['Hand Grinder', 'Kettle']);
  assert.deepEqual(names('SELECT name FROM gear ORDER BY 1 LIMIT 1 OFFSET 1'), ['Dripper']);
  assert.equal(rows('SELECT origin FROM gear ORDER BY origin').at(-1)[0], null);
  assert.equal(rows('SELECT origin FROM gear ORDER BY origin DESC')[0][0], null);
});

test('aggregates, GROUP BY and HAVING', () => {
  assert.deepEqual(rows('SELECT COUNT(*), COUNT(origin), SUM(price) FROM gear'), [[7, 5, 352]]);
  assert.deepEqual(rows('SELECT kind, SUM(price) AS t FROM gear GROUP BY kind HAVING SUM(price) > 100 ORDER BY t DESC'), [['Beans', 156], ['Brewing', 146]]);
  assert.deepEqual(rows('SELECT COUNT(*), MAX(price) FROM gear WHERE price > 999'), [[0, null]]);
});

test('joins pair rows and remember both sources', () => {
  const inner = runSql('SELECT g.name, m.name FROM gear g JOIN makers m ON m.id = g.maker_id', sandboxShop).result;
  assert.equal(inner.rows.length, 5);
  assert.deepEqual(inner.rows[0].sources, [{ table: 'gear', key: 1 }, { table: 'makers', key: 1 }]);
  assert.equal(inner.trace.makers[5].kept, false);
  const left = rows('SELECT g.name, m.name FROM gear g LEFT JOIN makers m ON m.id = g.maker_id', sandboxShop);
  assert.equal(left.length, 7);
  assert.equal(left[3][1], null);
});

test('DISTINCT merges sources of identical rows', () => {
  const { result } = runSql('SELECT DISTINCT kind FROM gear', shop);
  assert.deepEqual(result.rows.map((r) => r.sources.length), [3, 2, 2]);
});

test('the trace explains why a row was dropped', () => {
  const { trace } = runSql('SELECT * FROM gear WHERE price < 40', shop).result;
  assert.deepEqual(trace.gear[3], { kept: false, note: '129 < 40 ✗' });
  assert.equal(trace.gear[1].kept, true);
});

test('writes return a new database and leave the old one alone', () => {
  const before = JSON.stringify(shop);
  const { db } = runSql("UPDATE gear SET price = 1 WHERE id = 1; DELETE FROM gear WHERE id = 2; INSERT INTO gear (name) VALUES ('Tray')", shop);
  assert.equal(JSON.stringify(shop), before);
  assert.equal(db.gear.rows.length, 7);
  assert.equal(db.gear.rows[0].values.price, 1);
  assert.deepEqual(db.gear.rows.at(-1).values, { id: 8, name: 'Tray', kind: null, price: null, rating: null, origin: null });
});

test('mistakes produce readable messages', () => {
  rejects('SELEC * FROM gear', /starts with SELECT/);
  rejects('SELECT * FROM tea', /"tea" does not exist/);
  rejects('SELECT colour FROM gear', /"colour" does not exist/);
  rejects('SELECT colour FROM gear WHERE 1 = 2', /"colour" does not exist/);
  rejects('SELECT name FROM gear g JOIN makers m ON m.id = g.maker_id', /ambiguous/, sandboxShop);
  rejects('SELECT name, COUNT(*) FROM gear GROUP BY kind', /GROUP BY/);
  rejects('SELECT * FROM gear WHERE COUNT(*) > 1', /HAVING/);
  rejects("SELECT * FROM gear WHERE name = 'Moka", /closing quote/);
  rejects('SELECT price / 0 FROM gear', /Division by zero/);
  rejects('INSERT INTO gear (id, name) VALUES (1, \'x\')', /Duplicate key/);
  rejects('SELECT constructor(1) FROM gear', /not available/);
  rejects('', /Write a query/);
});

test('the loose tokenizer never loses text', () => {
  const text = "SELECT 'open, € -- note\nFROM";
  assert.equal(tokenize(text, { loose: true }).map((t) => t.text).join(''), text);
});
