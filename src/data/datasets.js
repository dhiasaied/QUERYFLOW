const table = (columns, rows) => ({
  columns,
  rows: rows.map((r) => ({ key: r[0], values: Object.fromEntries(columns.map((c, i) => [c, r[i]])) })),
});

/** The shelf of a small, fictional coffee shop. Two origins are deliberately unknown. */
export const shop = {
  gear: table(
    ['id', 'name', 'kind', 'price', 'rating', 'origin'],
    [
      [1, 'Moka Pot', 'Brewing', 38, 4.6, 'Italy'],
      [2, 'Dripper', 'Brewing', 24, 4.8, 'Japan'],
      [3, 'Hand Grinder', 'Beans', 129, 4.7, 'Germany'],
      [4, 'Kettle', 'Brewing', 84, 4.4, null],
      [5, 'Stoneware Mug', 'Serving', 18, 4.9, 'Portugal'],
      [6, 'Glass Server', 'Serving', 32, 4.1, 'Japan'],
      [7, 'Bean Tin', 'Beans', 27, 4.2, null],
    ],
  ),
};

const makers = table(
  ['id', 'name', 'country'],
  [
    [1, 'Officina Volta', 'Italy'],
    [2, 'Kumo Works', 'Japan'],
    [3, 'Feinwerk', 'Germany'],
    [4, 'Barro Norte', 'Portugal'],
    [5, 'Polar Supply', 'Norway'],
  ],
);

/** Same shelf, but the maker lives in a table of its own. */
export const shopWithMakers = {
  gear: table(
    ['id', 'name', 'price', 'maker_id'],
    [
      [1, 'Moka Pot', 38, 1],
      [2, 'Dripper', 24, 2],
      [3, 'Hand Grinder', 129, 3],
      [4, 'Kettle', 84, null],
      [5, 'Stoneware Mug', 18, 4],
      [6, 'Glass Server', 32, 2],
      [7, 'Bean Tin', 27, null],
    ],
  ),
  makers,
};

export const sandboxShop = {
  gear: table(
    ['id', 'name', 'kind', 'price', 'rating', 'maker_id'],
    [
      [1, 'Moka Pot', 'Brewing', 38, 4.6, 1],
      [2, 'Dripper', 'Brewing', 24, 4.8, 2],
      [3, 'Hand Grinder', 'Beans', 129, 4.7, 3],
      [4, 'Kettle', 'Brewing', 84, 4.4, null],
      [5, 'Stoneware Mug', 'Serving', 18, 4.9, 4],
      [6, 'Glass Server', 'Serving', 32, 4.1, 2],
      [7, 'Bean Tin', 'Beans', 27, 4.2, null],
    ],
  ),
  makers,
};
