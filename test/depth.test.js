import { test } from "node:test";
import assert from "node:assert/strict";
import { compareBoxes, sortByDepth, screenBounds } from "../lib/core/depth.js";
import { project } from "../lib/core/projection.js";

const box = (x, y, z, w, d, h) => ({ x, y, z, w, d, h });
const ids = (list) => list.map((it) => it.id);

/** Deterministic shuffle. */
function shuffle(list, seed) {
  const out = list.slice();
  let s = seed;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

test("a box further along +x, +y or +z is drawn later", () => {
  const a = box(0, 0, 0, 10, 10, 10);
  assert.equal(compareBoxes(a, box(10, 0, 0, 10, 10, 10)), -1);
  assert.equal(compareBoxes(a, box(0, 10, 0, 10, 10, 10)), -1);
  assert.equal(compareBoxes(a, box(0, 0, 10, 10, 10, 10)), -1);
  assert.equal(compareBoxes(box(10, 0, 0, 10, 10, 10), a), 1);
});

test("screen bounds cover all eight corners", () => {
  const b = box(0, 0, 0, 10, 20, 30);
  const [x0, y0, x1, y1] = screenBounds(b);
  for (const X of [0, 10]) for (const Y of [0, 20]) for (const Z of [0, 30]) {
    const [sx, sy] = project(X, Y, Z);
    assert.ok(sx >= x0 - 1e-9 && sx <= x1 + 1e-9 && sy >= y0 - 1e-9 && sy <= y1 + 1e-9);
  }
});

test("a row of boxes along x sorts back to front from any input order", () => {
  const items = [0, 1, 2, 3, 4].map((i) => ({ id: `b${i}`, box: box(i * 12, 0, 0, 10, 10, 30) }));
  for (let seed = 1; seed < 20; seed++) {
    assert.deepEqual(ids(sortByDepth(shuffle(items, seed))), ["b0", "b1", "b2", "b3", "b4"]);
  }
});

test("a tall far box and a short near box: the near one is drawn last", () => {
  // The tall rack's face overlaps the short crate on screen.
  const rack = { id: "rack", box: box(0, 0, 0, 38, 34, 84) };
  const crate = { id: "crate", box: box(10, 40, 0, 24, 24, 24) };
  assert.deepEqual(ids(sortByDepth([crate, rack])), ["rack", "crate"]);
  assert.deepEqual(ids(sortByDepth([rack, crate])), ["rack", "crate"]);
});

test("a stack sorts bottom to top", () => {
  const items = [2, 0, 1].map((i) => ({ id: `s${i}`, box: box(0, 0, i * 10, 10, 10, 10) }));
  assert.deepEqual(ids(sortByDepth(items)), ["s0", "s1", "s2"]);
});

test("a grid of boxes keeps every overlapping pair in the right order", () => {
  const items = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) items.push({ id: `${i},${j}`, box: box(i * 14, j * 14, 0, 10, 10, 10 + ((i * 7 + j * 3) % 25)) });
  for (let seed = 1; seed < 10; seed++) {
    const order = sortByDepth(shuffle(items, seed));
    const pos = new Map(order.map((it, k) => [it, k]));
    for (const a of items) for (const b of items) {
      if (a === b) continue;
      const [ax0, ay0, ax1, ay1] = screenBounds(a.box), [bx0, by0, bx1, by1] = screenBounds(b.box);
      const overlap = ax0 < bx1 && bx0 < ax1 && ay0 < by1 && by0 < ay1;
      if (overlap && compareBoxes(a.box, b.box) < 0) assert.ok(pos.get(a) < pos.get(b), `${a.id} before ${b.id}`);
    }
  }
});

test("intersecting volumes still produce a full, stable order", () => {
  const items = [
    { id: "a", box: box(0, 0, 0, 20, 20, 20) },
    { id: "b", box: box(5, 5, 5, 20, 20, 20) },
    { id: "c", box: box(10, 10, 10, 20, 20, 20) },
  ];
  assert.deepEqual(ids(sortByDepth(shuffle(items, 3))), ["a", "b", "c"]);
});
