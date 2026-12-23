const KEYWORDS = new Set(
  `SELECT DISTINCT FROM WHERE AND OR NOT NULL IS IN BETWEEN LIKE ILIKE ORDER BY ASC DESC NULLS FIRST LAST
   LIMIT OFFSET GROUP HAVING JOIN INNER LEFT OUTER ON AS CASE WHEN THEN ELSE END TRUE FALSE
   INSERT INTO VALUES UPDATE SET DELETE`.split(/\s+/),
);

export class SqlError extends Error {}

const PATTERN =
  /(\s+)|(--[^\n]*)|(\d+(?:\.\d+)?)|'((?:[^']|'')*)'|([A-Za-z_][A-Za-z0-9_]*)|(<>|!=|<=|>=|\|\||[-+*/%=<>(),.;])/y;

/** Splits SQL text into tokens. `loose` keeps unknown characters, which the syntax highlighter needs. */
export function tokenize(sql, { loose = false } = {}) {
  const tokens = [];
  let at = 0;
  while (at < sql.length) {
    PATTERN.lastIndex = at;
    const m = PATTERN.exec(sql);
    if (!m) {
      if (loose) {
        tokens.push({ type: 'unknown', text: sql[at], at });
        at += 1;
        continue;
      }
      if (sql[at] === "'") throw new SqlError('A text value is missing its closing quote.');
      throw new SqlError(`Unexpected character "${sql[at]}".`);
    }
    const [text, space, comment, number, string, word, symbol] = m;
    if (space !== undefined) tokens.push({ type: 'space', text, at });
    else if (comment !== undefined) tokens.push({ type: 'comment', text, at });
    else if (number !== undefined) tokens.push({ type: 'number', text, value: Number(number), at });
    else if (string !== undefined) tokens.push({ type: 'string', text, value: string.replace(/''/g, "'"), at });
    else if (word !== undefined) {
      const upper = word.toUpperCase();
      if (KEYWORDS.has(upper)) tokens.push({ type: 'keyword', text, value: upper, at });
      else tokens.push({ type: 'name', text, value: word.toLowerCase(), at });
    } else tokens.push({ type: 'symbol', text, value: symbol, at });
    at = PATTERN.lastIndex;
  }
  return tokens;
}
