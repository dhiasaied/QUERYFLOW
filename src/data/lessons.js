import { shop, shopWithMakers } from './datasets.js';

/**
 * Each step says what happens in the scene through `mode`:
 *   idle    nothing is sent, the page is empty
 *   send    the query travels to the database and the rows are read
 *   return  the answer travels back and the page draws it
 *   query   the full round trip
 *   write   the table changes and the page is not told
 * `sql` may be a function of the step's `knob`, which the reader can turn.
 */
export const modules = [
  {
    title: 'The round trip',
    lessons: [
      {
        id: 'round-trip',
        title: 'How a page asks',
        summary: 'Follow one query from the page to the table and back.',
        data: shop,
        steps: [
          {
            id: 'an-empty-page',
            title: 'An empty page',
            tag: 'Page',
            mode: 'idle',
            focus: 'app',
            sql: '',
            body: [
              'This is a shop page that has just opened. It has a layout and a title, but no products. The products live somewhere else.',
              'They sit in the database, in a table called `gear`. Each slab on the rack is one row.',
            ],
          },
          {
            id: 'the-question-leaves',
            title: 'The question leaves',
            tag: 'Query',
            mode: 'send',
            focus: 'db',
            sql: 'SELECT *\nFROM gear;',
            body: [
              'The page writes its question as text and sends it down the line: `SELECT * FROM gear`. The star means every column.',
              'The database reads the table from top to bottom. The page can only wait, because nothing has come back yet.',
            ],
          },
          {
            id: 'copies-come-back',
            title: 'Copies come back',
            tag: 'Result',
            mode: 'return',
            focus: 'all',
            sql: 'SELECT *\nFROM gear;',
            body: [
              'The database never hands over the rows themselves. It makes a copy of each one and lays the copies out as a result.',
              'The page receives seven rows and builds seven cards. Point at any row to trace it to its card.',
            ],
          },
          {
            id: 'the-table-moves-on',
            title: 'The table moves on',
            tag: 'Write',
            mode: 'write',
            focus: 'all',
            sql: "-- meanwhile, in the stock room\nUPDATE gear SET price = 29\nWHERE name = 'Moka Pot';\n\nINSERT INTO gear\nVALUES (8, 'Milk Pitcher', 'Serving', 26, 4.5, 'Italy');",
            body: [
              'Someone marks down the Moka Pot and adds a Milk Pitcher. Both changes reach the table at once.',
              'The page still shows the old price and has no pitcher. It only knows the answer to the last question it asked.',
            ],
          },
          {
            id: 'ask-again',
            title: 'Ask again',
            tag: 'Result',
            mode: 'query',
            focus: 'all',
            sql: 'SELECT *\nFROM gear;',
            body: [
              'Refreshing the page sends the same text a second time. The query did not change, but the table did, so the answer is different.',
              'Eight rows return, with the new price among them.',
            ],
          },
        ],
      },
      {
        id: 'select',
        title: 'Choosing columns',
        summary: 'SELECT decides which columns make the trip.',
        data: shop,
        steps: [
          {
            id: 'everything',
            title: 'Everything, please',
            tag: 'Query',
            mode: 'query',
            focus: 'all',
            sql: 'SELECT *\nFROM gear;',
            body: [
              '`SELECT *` copies every column of every row. It is handy while exploring, and wasteful when the page needs only two of them.',
            ],
          },
          {
            id: 'two-columns',
            title: 'Only two columns',
            tag: 'Query',
            mode: 'query',
            focus: 'result',
            sql: 'SELECT name, price\nFROM gear;',
            body: [
              'Name the columns you want and the rest stay home. The result has the same seven rows, but each one is narrower.',
              'The order you write is the order you get. Try reading the slabs: `name` first, then `price`.',
            ],
          },
          {
            id: 'a-new-column',
            title: 'A column that never existed',
            tag: 'Query',
            mode: 'query',
            focus: 'result',
            knob: { key: 'off', label: 'Discount', min: 5, max: 50, step: 5, initial: 20, unit: '%' },
            sql: ({ off }) => `SELECT name,\n       price,\n       ROUND(price * ${(100 - off) / 100}, 2) AS sale\nFROM gear;`,
            body: [
              'A column can be calculated on the way out. `AS` gives it a name. There is no `sale` column in the table, only in the result.',
              'Turn the discount and watch the answer change while the table stays still.',
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'Picking rows',
    lessons: [
      {
        id: 'where',
        title: 'Filtering with WHERE',
        summary: 'One yes-or-no question, asked of every row.',
        data: shop,
        steps: [
          {
            id: 'no-filter',
            title: 'No filter yet',
            tag: 'Query',
            mode: 'query',
            focus: 'all',
            sql: 'SELECT *\nFROM gear;',
            body: ['Without a filter every row qualifies. All seven are copied and all seven reach the page.'],
          },
          {
            id: 'one-test',
            title: 'One test per row',
            tag: 'Filter',
            mode: 'query',
            focus: 'db',
            knob: { key: 'max', label: 'Price below', min: 15, max: 140, step: 5, initial: 40, unit: '$' },
            sql: ({ max }) => `SELECT *\nFROM gear\nWHERE price < ${max};`,
            body: [
              '`WHERE` puts the same question to each row in turn. Rows that answer true are copied. The others stay in the table, untouched.',
              'Move the price limit and the database asks again. Point at a grey row to see why it was left out.',
            ],
          },
          {
            id: 'and-narrows',
            title: 'AND narrows',
            tag: 'Filter',
            mode: 'query',
            focus: 'all',
            sql: 'SELECT *\nFROM gear\nWHERE price < 40\n  AND rating >= 4.5;',
            body: [
              'With `AND`, a row must pass both tests. The Glass Server and the Bean Tin are cheap enough, but their ratings fall short.',
              'Adding another `AND` can only shrink the answer or leave it as it was.',
            ],
          },
          {
            id: 'or-widens',
            title: 'OR widens',
            tag: 'Filter',
            mode: 'query',
            focus: 'all',
            sql: "SELECT *\nFROM gear\nWHERE kind = 'Beans'\n   OR rating >= 4.8;",
            body: [
              'With `OR`, one passing test is enough. The Bean Tin gets in for its kind, the Dripper and the Mug for their ratings.',
            ],
          },
        ],
      },
      {
        id: 'order-limit',
        title: 'ORDER BY and LIMIT',
        summary: 'Sort the answer, then keep the top of it.',
        data: shop,
        steps: [
          {
            id: 'no-promise',
            title: 'No order promised',
            tag: 'Query',
            mode: 'query',
            focus: 'all',
            sql: 'SELECT name, price, rating\nFROM gear;',
            body: [
              'A table has no order of its own. These rows happen to arrive by `id`, but the database never promised that.',
            ],
          },
          {
            id: 'sorted',
            title: 'Sort the copies',
            tag: 'Sort',
            mode: 'query',
            focus: 'all',
            knob: {
              key: 'dir',
              label: 'Direction',
              initial: 'ASC',
              options: [
                { value: 'ASC', label: 'Low to high' },
                { value: 'DESC', label: 'High to low' },
              ],
            },
            sql: ({ dir }) => `SELECT name, price, rating\nFROM gear\nORDER BY price ${dir};`,
            body: [
              '`ORDER BY` arranges the result, not the table. Watch the copies cross in the air on their way to new places.',
              '`ASC` runs from low to high and is the default. `DESC` turns it around.',
            ],
          },
          {
            id: 'top-few',
            title: 'Keep the top few',
            tag: 'Limit',
            mode: 'query',
            focus: 'all',
            knob: { key: 'n', label: 'Rows to keep', min: 1, max: 7, step: 1, initial: 3 },
            sql: ({ n }) => `SELECT name, rating\nFROM gear\nORDER BY rating DESC\nLIMIT ${n};`,
            body: [
              '`LIMIT` cuts the sorted answer after a number of rows. Sort by rating, keep three, and you have a “best rated” shelf.',
              'Always pair it with `ORDER BY`. Otherwise you keep three rows, but nobody can say which three.',
            ],
          },
        ],
      },
      {
        id: 'null',
        title: 'NULL means unknown',
        summary: 'Why a missing value fails every comparison.',
        data: shop,
        steps: [
          {
            id: 'gaps',
            title: 'Two gaps in the table',
            tag: 'Query',
            mode: 'query',
            focus: 'db',
            sql: 'SELECT name, origin\nFROM gear;',
            body: [
              'Nobody wrote down where the Kettle and the Bean Tin come from. `NULL` marks the gap. It is not zero and not an empty text. It means “unknown”.',
            ],
          },
          {
            id: 'neither-yes-nor-no',
            title: 'Neither yes nor no',
            tag: 'Filter',
            mode: 'query',
            focus: 'db',
            sql: "SELECT name, origin\nFROM gear\nWHERE origin <> 'Japan';",
            body: [
              'You might expect the Kettle here, since it is not listed as Japanese. But is an unknown origin different from Japan? The database cannot tell, so the answer is `NULL`.',
              '`WHERE` keeps only rows that answer true, so both unknown rows are left out.',
            ],
          },
          {
            id: 'ask-for-the-gap',
            title: 'Ask about the gap itself',
            tag: 'Filter',
            mode: 'query',
            focus: 'all',
            knob: {
              key: 'test',
              label: 'Test',
              initial: 'IS NULL',
              options: [
                { value: 'IS NULL', label: 'IS NULL' },
                { value: 'IS NOT NULL', label: 'IS NOT NULL' },
                { value: '= NULL', label: '= NULL' },
              ],
            },
            sql: ({ test }) => `SELECT name, origin\nFROM gear\nWHERE origin ${test};`,
            body: [
              '`IS NULL` asks whether a value is missing, and that has a clear answer.',
              'Now try `= NULL`. It compares with an unknown, so no row can ever pass.',
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'Shaping answers',
    lessons: [
      {
        id: 'distinct',
        title: 'Removing repeats',
        summary: 'DISTINCT folds identical rows together.',
        data: shop,
        steps: [
          {
            id: 'repeats',
            title: 'Seven rows, few kinds',
            tag: 'Query',
            mode: 'query',
            focus: 'result',
            sql: 'SELECT kind\nFROM gear;',
            body: ['Ask for `kind` alone and you still get one answer per row, repeats included.'],
          },
          {
            id: 'folded',
            title: 'Fold the repeats',
            tag: 'Distinct',
            mode: 'query',
            focus: 'all',
            sql: 'SELECT DISTINCT kind\nFROM gear;',
            body: [
              '`DISTINCT` lets identical rows land on the same slab. Seven copies leave the table and three remain.',
              'It compares the whole result row, so adding a column can bring the repeats back.',
            ],
          },
        ],
      },
      {
        id: 'group-by',
        title: 'Grouping with GROUP BY',
        summary: 'Turn many rows into one line per group.',
        data: shop,
        steps: [
          {
            id: 'one-number',
            title: 'One number for all',
            tag: 'Aggregate',
            mode: 'query',
            focus: 'all',
            sql: 'SELECT COUNT(*) AS items,\n       ROUND(AVG(price), 2) AS average\nFROM gear;',
            body: [
              'An aggregate reads many rows and gives back one value. Every copy lands on a single slab: seven items and their average price.',
            ],
          },
          {
            id: 'one-per-kind',
            title: 'One line per kind',
            tag: 'Group',
            mode: 'query',
            focus: 'all',
            knob: {
              key: 'fn',
              label: 'Measure',
              initial: 'COUNT',
              options: [
                { value: 'COUNT', label: 'Count' },
                { value: 'SUM', label: 'Sum' },
                { value: 'MAX', label: 'Highest' },
              ],
            },
            sql: ({ fn }) => `SELECT kind,\n       ${fn}(price) AS ${{ COUNT: 'items', SUM: 'total', MAX: 'highest' }[fn]}\nFROM gear\nGROUP BY kind;`,
            body: [
              '`GROUP BY kind` sorts the rows into piles first, one for each kind. The aggregate then runs once per pile.',
              'The page has no products to show now, only numbers, so it draws a chart.',
            ],
          },
          {
            id: 'filter-groups',
            title: 'Filter the groups',
            tag: 'Having',
            mode: 'query',
            focus: 'all',
            sql: 'SELECT kind,\n       SUM(price) AS total\nFROM gear\nGROUP BY kind\nHAVING SUM(price) > 100\nORDER BY total DESC;',
            body: [
              '`WHERE` tests rows before they are grouped. `HAVING` tests the groups afterwards, so it can use the totals.',
              'Serving adds up to $50 and drops out as a whole.',
            ],
          },
        ],
      },
      {
        id: 'joins',
        title: 'Joining two tables',
        summary: 'Match rows by the value they share.',
        data: shopWithMakers,
        steps: [
          {
            id: 'a-number-that-points',
            title: 'A number that points',
            tag: 'Query',
            mode: 'query',
            focus: 'db',
            sql: 'SELECT *\nFROM gear;',
            body: [
              'The makers now have a table of their own. Each row of `gear` keeps only a `maker_id`, a number that points at a row in `makers`.',
              'On its own that number tells a shopper nothing.',
            ],
          },
          {
            id: 'inner-join',
            title: 'Keep the pairs',
            tag: 'Join',
            mode: 'query',
            focus: 'all',
            sql: 'SELECT gear.name,\n       gear.price,\n       makers.name AS maker\nFROM gear\nJOIN makers\n  ON makers.id = gear.maker_id;',
            body: [
              '`JOIN` pairs rows whose values agree, following the rule after `ON`. Each result row is built from two slabs, one from each table.',
              'The Kettle and the Bean Tin have no maker, and Polar Supply has no gear. No pair, no result.',
            ],
          },
          {
            id: 'left-join',
            title: 'Keep the left side',
            tag: 'Join',
            mode: 'query',
            focus: 'all',
            sql: 'SELECT gear.name,\n       gear.price,\n       makers.name AS maker\nFROM gear\nLEFT JOIN makers\n  ON makers.id = gear.maker_id;',
            body: [
              '`LEFT JOIN` keeps every row of the first table, with or without a partner. Where the maker is missing, the result says `NULL`.',
              'All seven products are back on the page.',
            ],
          },
        ],
      },
    ],
  },
];

export const lessons = modules.flatMap((m) => m.lessons);
export const findLesson = (id) => lessons.find((l) => l.id === id);
export const stepTotal = lessons.reduce((n, l) => n + l.steps.length, 0);

export const defaultKnobs = (step) => (step.knob ? { [step.knob.key]: step.knob.initial } : {});
export const stepSql = (step, knobs) => (typeof step.sql === 'function' ? step.sql({ ...defaultKnobs(step), ...knobs }) : step.sql);

export const sandboxExamples = [
  { label: 'Cheapest three', sql: 'SELECT name, price\nFROM gear\nORDER BY price\nLIMIT 3;' },
  { label: 'Average by kind', sql: 'SELECT kind, ROUND(AVG(price), 2) AS average\nFROM gear\nGROUP BY kind\nORDER BY average DESC;' },
  { label: 'Made in Japan', sql: "SELECT g.name, g.price, m.country\nFROM gear g\nJOIN makers m ON m.id = g.maker_id\nWHERE m.country = 'Japan';" },
  { label: 'Makers without gear', sql: 'SELECT m.name, m.country\nFROM makers m\nLEFT JOIN gear g ON g.maker_id = m.id\nWHERE g.id IS NULL;' },
  { label: 'Raise a price', sql: "UPDATE gear SET price = price + 10\nWHERE kind = 'Serving';\n\nSELECT name, kind, price\nFROM gear;" },
  { label: 'Add a product', sql: "INSERT INTO gear (name, kind, price, rating)\nVALUES ('Milk Pitcher', 'Serving', 26, 4.5);\n\nSELECT * FROM gear;" },
];
