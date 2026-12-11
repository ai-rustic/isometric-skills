import { test } from "node:test";
import assert from "node:assert/strict";
import { createContext, padlock } from "../lib/index.js";

const THEME = "light";

/** Draws a padlock and returns its markup, its shackle outline and the projector. */
function draw(opts) {
  const ctx = createContext({ theme: THEME });
  const item = padlock(opts);
  const svg = item.render(ctx);
  const tags = [...svg.matchAll(/<(?:path|rect|circle)[^>]*>/g)].map((m) => m[0]);
  const shackleAt = tags.findLastIndex((t) => t.includes(`"${ctx.color("metal-top")}"`));
  const topAt = tags.findIndex((t) => t.startsWith("<rect") && t.includes(`fill="${ctx.color("yellow-top")}"`));
  const d = tags[shackleAt].match(/ d="([^"]+)"/)[1];
  // End point of every M / L / A command.
  const points = [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)(?=[MLAZ]|$)/g)].map((m) => [+m[1], +m[2]]);
  return { ctx, item, shackleAt, topAt, points };
}

const near = (points, [x, y], r) => points.some((p) => Math.hypot(p[0] - x, p[1] - y) <= r);

/** Screen points where the two legs enter the top face, on its centre line. */
const sockets = (ctx, { x = 0, y = 0, z = 0, scale: k = 1 }) =>
  [9 - 5.2, 9 + 5.2].map((s) => ctx.P(x + s * k, y + 5 * k, z + 15 * k));

for (const place of [{}, { x: 30, y: -12, z: 8, scale: 0.72 }, { scale: 2 }]) {
  const label = JSON.stringify(place);
  const k = place.scale ?? 1;

  test(`padlock ${label}: the body never covers the shackle (COMP-960)`, () => {
    for (const locked of [true, false]) {
      const { shackleAt, topAt } = draw({ ...place, locked });
      assert.ok(topAt >= 0 && shackleAt > topAt, `locked=${locked}: shackle is drawn before the top face`);
    }
  });

  test(`padlock ${label}: locked has both legs in the body, open has one (COMP-960)`, () => {
    const shut = draw({ ...place, locked: true });
    for (const s of sockets(shut.ctx, place)) assert.ok(near(shut.points, s, 2.2 * k), "a locked leg misses its socket");

    const open = draw({ ...place, locked: false });
    const [kept, freed] = sockets(open.ctx, place);
    assert.ok(near(open.points, kept, 2.2 * k), "the open shackle must keep one leg in the body");
    assert.ok(!near(open.points, freed, 5 * k), "the open shackle must leave the other socket empty");
  });

  test(`padlock ${label}: the shackle stays inside the item's frame (COMP-960)`, () => {
    for (const locked of [true, false]) {
      const { ctx, item, points } = draw({ ...place, locked });
      const { x, y, z, w, d, h } = item.box;
      const corners = [x, x + w].flatMap((X) => [y, y + d].flatMap((Y) => [z, z + h].map((Z) => ctx.P(X, Y, Z))));
      const [xs, ys] = [0, 1].map((i) => corners.map((c) => c[i]));
      for (const [px, py] of points) {
        assert.ok(px >= Math.min(...xs) && px <= Math.max(...xs), `locked=${locked}: x ${px}`);
        assert.ok(py >= Math.min(...ys) && py <= Math.max(...ys), `locked=${locked}: y ${py}`);
      }
    }
  });
}
