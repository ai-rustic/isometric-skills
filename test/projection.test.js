import { test } from "node:test";
import assert from "node:assert/strict";
import { project, projector, unproject, planeMatrix, facePlanes, facesViewer, COS30, SIN30 } from "../lib/core/projection.js";

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test("origin projects to origin", () => {
  assert.deepEqual(project(0, 0, 0), [0, 0]);
});

test("axes follow the 30° isometric convention", () => {
  // +x goes down-right, +y down-left, +z straight up.
  const x = project(1, 0, 0), y = project(0, 1, 0), z = project(0, 0, 1);
  close(x[0], COS30); close(x[1], SIN30);
  close(y[0], -COS30); close(y[1], SIN30);
  close(z[0], 0); close(z[1], -1);
  // 30° above the horizontal.
  close(Math.atan2(x[1], x[0]), Math.PI / 6);
  close(Math.atan2(y[1], -y[0]), Math.PI / 6);
});

test("projection is linear", () => {
  const a = project(3, 5, 7), b = project(-2, 4, 1), s = project(1, 9, 8);
  close(a[0] + b[0], s[0]); close(a[1] + b[1], s[1]);
});

test("moving along the view direction (1,1,1) does not move the point", () => {
  const a = project(10, 20, 30), b = project(15, 25, 35);
  close(a[0], b[0]); close(a[1], b[1]);
});

test("projector adds its offset", () => {
  const P = projector(100, 50);
  const p = P(4, 2, 1), q = project(4, 2, 1);
  close(p[0], q[0] + 100); close(p[1], q[1] + 50);
});

test("unproject inverts project on a known plane", () => {
  for (const [x, y, z] of [[0, 0, 0], [12.5, -3, 0], [40, 70, 22], [-9, 13, 5]]) {
    const [sx, sy] = project(x, y, z);
    const [ux, uy] = unproject(sx, sy, z);
    close(ux, x, 1e-9); close(uy, y, 1e-9);
  }
});

test("plane matrix maps face-local points onto the world plane", () => {
  const P = projector(30, 40);
  const parse = (m) => m.match(/matrix\(([^)]+)\)/)[1].split(" ").map(Number);
  const [a, b, c, d, e, f] = parse(planeMatrix(P, [5, 6, 7], [0, -1, 0], [0, 0, -1]));
  // Local (u, v) on the right face is world (5, 6 - u, 7 - v).
  const local = [9, 4];
  const screen = [a * local[0] + c * local[1] + e, b * local[0] + d * local[1] + f];
  const world = P(5, 6 - 9, 7 - 4);
  close(screen[0], world[0], 0.01); close(screen[1], world[1], 0.01);
});

test("face planes put local (0,0) at the given corner", () => {
  const P = projector(0, 0);
  const planes = facePlanes(P);
  for (const k of ["top", "left", "right"]) {
    const m = planes[k](10, 20, 30).match(/matrix\(([^)]+)\)/)[1].split(" ").map(Number);
    const p = P(10, 20, 30);
    close(m[4], p[0], 0.01); close(m[5], p[1], 0.01);
  }
});

test("visible faces are top, +x and +y; the others are hidden", () => {
  assert.equal(facesViewer([0, 0, 1]), true);
  assert.equal(facesViewer([1, 0, 0]), true);
  assert.equal(facesViewer([0, 1, 0]), true);
  assert.equal(facesViewer([0, 0, -1]), false);
  assert.equal(facesViewer([-1, 0, 0]), false);
  assert.equal(facesViewer([0, -1, 0]), false);
});
