import { Euler, Quaternion, Vector3 } from 'three';
import { formatValue } from '../sql/index.js';

export const ROW = { pitch: 0.6, height: 0.5, depth: 0.13 };
const TITLE = 0.86;
const HEADER = 0.42;
const EDGE = 0.26;
const CHAR = 0.154;
const HEADER_CHAR = 0.108;

/** Column widths from content, so numbers stay narrow and names get room. */
export function columnWidths(columns, rows) {
  return columns.map((c, i) => {
    const longest = Math.max(...rows.map((r) => formatValue(Array.isArray(r) ? r[i] : r[c]).length), 1);
    return Math.min(2.5, Math.max(0.66, longest * CHAR + 0.3, c.length * HEADER_CHAR + 0.3));
  });
}

const sum = (list) => list.reduce((a, b) => a + b, 0);
export const boardHeight = (slots) => EDGE + TITLE + HEADER + slots * ROW.pitch + 0.2;
export const rowY = (board, slot) => board.h / 2 - EDGE - TITLE - HEADER - ROW.pitch * (slot + 0.5) + 0.1;

function place(board) {
  const quaternion = new Quaternion().setFromEuler(new Euler(-(Math.PI / 2 - board.raise), 0, 0));
  return { ...board, quaternion, rx: -(Math.PI / 2 - board.raise) };
}

const scratch = new Vector3();
/** Board-local point to world space. Boards never move, so no scene graph lookup is needed. */
export const toWorld = (board, x, y, z, out = new Vector3()) =>
  out.copy(scratch.set(x, y, z).applyQuaternion(board.quaternion)).add(board.position);

/** Places every object for a dataset. Tables sit side by side, the answer in front, the page on the right. */
export function layoutFor(data) {
  const names = Object.keys(data);
  const slots = names.length > 1 && data.gear.columns.length > 4 ? 10 : 8;
  const h = boardHeight(slots);
  const gap = 0.7;
  const tables = names.map((name) => {
    const widths = columnWidths(data[name].columns, data[name].rows.map((r) => r.values));
    return { name, widths, w: sum(widths) + 0.5 };
  });
  const tablesWidth = sum(tables.map((t) => t.w)) + gap * (tables.length - 1);
  const page = { w: 5.5, h: 7.5, raise: 1.08 };
  const total = tablesWidth + 2 + page.w;
  const left = -total / 2;

  const raise = 0.62;
  const backZ = -3.1;
  let x = left;
  const boards = {};
  tables.forEach((t) => {
    boards[t.name] = place({
      ...t,
      h,
      slots,
      raise,
      position: new Vector3(x + t.w / 2, 0.5 + (h / 2) * Math.sin(raise), backZ),
    });
    x += t.w + gap;
  });

  const resultRaise = 0.2;
  const rh = boardHeight(8);
  const frontEdge = backZ + (h / 2) * Math.cos(raise);
  const resultW = Math.max(tables[0].w, tables.length > 1 ? 8.4 : 0);
  const result = place({
    name: 'result',
    w: resultW,
    h: rh,
    slots: 8,
    raise: resultRaise,
    position: new Vector3(left + resultW / 2, 0.5 + (rh / 2) * Math.sin(resultRaise), frontEdge + 1.5 + (rh / 2) * Math.cos(resultRaise)),
  });
  const app = place({
    ...page,
    position: new Vector3(left + tablesWidth + 2 + page.w / 2, 0.75 + (page.h / 2) * Math.sin(page.raise), 1.4),
  });

  const backEdge = backZ - (h / 2) * Math.cos(raise);
  const frontZ = result.position.z + (rh / 2) * Math.cos(resultRaise);
  const station = new Vector3(left + 1.8, 0, backEdge - 1.9);
  return { boards, tableNames: names, result, app, station, tablesWidth, total, left, backEdge, frontZ, frontEdge };
}

export const CARD = { w: 2.52, h: 1.34, pitchX: 2.62, pitchY: 1.44 };
/** Position of a product card on the page, in two columns. */
export const cardPosition = (app, i) => [(i % 2 ? 0.5 : -0.5) * CARD.pitchX, app.h / 2 - 1.62 - CARD.h / 2 - Math.floor(i / 2) * CARD.pitchY];

/** Camera framings. `w` and `h` are the world size that must stay visible. */
export function shotsFor(layout) {
  const { boards, tableNames, result, app, total, tablesWidth, left } = layout;
  const first = boards[tableNames[0]];
  const tablesX = left + tablesWidth / 2;
  return {
    all: { target: [0, 1.3, 0.9], w: total * 1.12 + 1.2, h: 16.6, az: 0.07, el: 0.82 },
    db: { target: [tablesX, 2.2, first.position.z], w: tablesWidth + 1.4, h: 8.6, az: -0.08, el: 0.86 },
    result: { target: [result.position.x, 0.9, result.position.z], w: result.w + 1.2, h: 7.4, az: 0.06, el: 0.95 },
    app: { target: [app.position.x, app.position.y, app.position.z], w: app.w + 1.4, h: app.h + 1.6, az: 0.16, el: 0.52 },
    wire: { target: [0.5, 5, -3.6], w: total * 0.85, h: 10, az: -0.3, el: 0.42 },
  };
}
