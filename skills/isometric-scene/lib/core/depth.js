/**
 * Depth order. Items are drawn back to front (painter's algorithm), so a
 * nearer item simply covers a farther one. Each item has an axis-aligned
 * bounding volume `box = { x, y, z, w, d, h }`.
 */

import { project } from "./projection.js";

/** Screen bounds of a box: [minX, minY, maxX, maxY]. */
export function screenBounds(box) {
  const { x, y, z, w, d, h } = box;
  let a = Infinity, b = Infinity, c = -Infinity, e = -Infinity;
  for (const X of [x, x + w]) for (const Y of [y, y + d]) for (const Z of [z, z + h]) {
    const p = project(X, Y, Z);
    if (p[0] < a) a = p[0];
    if (p[1] < b) b = p[1];
    if (p[0] > c) c = p[0];
    if (p[1] > e) e = p[1];
  }
  return [a, b, c, e];
}

const overlap = (A, B) => A[0] < B[2] - 1e-6 && B[0] < A[2] - 1e-6 && A[1] < B[3] - 1e-6 && B[1] < A[3] - 1e-6;

/**
 * Compares two volumes. Returns -1 when `a` must be drawn before `b`
 * (a is behind), 1 when after, 0 when the order does not matter.
 */
export function compareBoxes(a, b) {
  const eps = 1e-6;
  // b lies wholly on the viewer side of a along some axis -> a is behind.
  if (b.x >= a.x + a.w - eps || b.y >= a.y + a.d - eps || b.z >= a.z + a.h - eps) {
    if (!(a.x >= b.x + b.w - eps || a.y >= b.y + b.d - eps || a.z >= b.z + b.h - eps)) return -1;
  }
  if (a.x >= b.x + b.w - eps || a.y >= b.y + b.d - eps || a.z >= b.z + b.h - eps) return 1;
  // Volumes intersect: fall back to their centres.
  const ca = a.x + a.w / 2 + a.y + a.d / 2 + a.z + a.h / 2;
  const cb = b.x + b.w / 2 + b.y + b.d / 2 + b.z + b.h / 2;
  return ca < cb ? -1 : ca > cb ? 1 : 0;
}

const key = (b) => b.x + b.y + b.z;

/**
 * Sorts items back to front. Only pairs whose screen bounds overlap are
 * constrained; the rest keep a stable order by x + y + z.
 * @template {{box:{x:number,y:number,z:number,w:number,d:number,h:number}}} T
 * @param {T[]} items
 * @returns {T[]}
 */
export function sortByDepth(items) {
  const n = items.length;
  const sb = items.map((it) => screenBounds(it.box));
  const after = Array.from({ length: n }, () => []); // i -> items drawn after i
  const indeg = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (!overlap(sb[i], sb[j])) continue;
      const c = compareBoxes(items[i].box, items[j].box);
      if (c < 0) { after[i].push(j); indeg[j]++; }
      else if (c > 0) { after[j].push(i); indeg[i]++; }
    }
  }
  const order = [];
  const done = new Array(n).fill(false);
  const ready = () => {
    let best = -1;
    for (let i = 0; i < n; i++) {
      if (done[i] || indeg[i] > 0) continue;
      if (best < 0 || key(items[i].box) < key(items[best].box)) best = i;
    }
    return best;
  };
  while (order.length < n) {
    let i = ready();
    if (i < 0) {
      // A cycle (only possible for intersecting volumes): break it at the farthest item.
      for (let k = 0; k < n; k++) if (!done[k] && (i < 0 || key(items[k].box) < key(items[i].box))) i = k;
    }
    done[i] = true;
    order.push(items[i]);
    for (const j of after[i]) indeg[j]--;
  }
  return order;
}
