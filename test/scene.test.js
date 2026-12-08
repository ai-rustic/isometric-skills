import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildScene, toSVG, createContext, roundedBox, cylinder, polyhedron, boxFaces, normalOf, shadeFor,
  palette, themeCSS, mix, CATALOG, assetSVG, secureMessage, stepSVG, serverRack, packet, pill, esc,
} from "../lib/index.js";

const order = (svg) => [...svg.matchAll(/data-iso-item="([^"]+)"/g)].map((m) => m[1]);

test("index exports the main entry points", () => {
  for (const f of [buildScene, toSVG, roundedBox, cylinder, polyhedron, assetSVG, stepSVG]) assert.equal(typeof f, "function");
});

test("scene draws solids back to front whatever the input order", () => {
  const far = serverRack({ x: 0, y: 0, id: "far" });
  const near = packet({ x: 10, y: 40, s: 24, id: "near" });
  assert.deepEqual(order(toSVG([near, far], { idPrefix: "t" })), ["far", "near"]);
  assert.deepEqual(order(toSVG([far, near], { idPrefix: "t" })), ["far", "near"]);
});

test("labels are drawn after every solid", () => {
  const svg = toSVG([pill({ at: [0, 0, 0], text: "hi", id: "label" }), serverRack({ id: "rack" })], { idPrefix: "t" });
  assert.ok(svg.indexOf('data-iso-item="label"') > svg.indexOf('data-iso-item="rack"'));
});

test("the frame contains every projected corner plus the padding", () => {
  const s = buildScene([serverRack({ x: 0, y: 0, id: "r" })], { padding: 10, idPrefix: "t" });
  for (const X of [0, 38]) for (const Y of [0, 34]) for (const Z of [0, 84]) {
    const [sx, sy] = s.ctx.P(X, Y, Z);
    assert.ok(sx >= 10 - 1e-6 && sx <= s.width - 10 + 1e-6, `x ${sx}`);
    assert.ok(sy >= 10 - 1e-6 && sy <= s.height - 10 + 1e-6, `y ${sy}`);
  }
});

test("live SVGs use CSS variables with fallbacks; static exports use plain hex", () => {
  const live = assetSVG("bank");
  assert.match(live, /var\(--iso-ink,#1d1b18\)/);
  const light = assetSVG("bank", { theme: "light" });
  const dark = assetSVG("bank", { theme: "dark" });
  assert.doesNotMatch(light, /var\(/);
  assert.doesNotMatch(dark, /var\(/);
  assert.match(light, /#1d1b18/);
  assert.match(dark, new RegExp(palette("dark").ink));
});

test("every catalog asset renders to a well-formed SVG in both themes", () => {
  for (const name of Object.keys(CATALOG)) {
    for (const theme of [null, "light", "dark"]) {
      const svg = assetSVG(name, { theme });
      assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/, name);
      assert.ok(svg.endsWith("</svg>"), name);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/, name);
      const opens = (svg.match(/<g[\s>]/g) ?? []).length, closes = (svg.match(/<\/g>/g) ?? []).length;
      assert.equal(opens, closes, `${name}: balanced <g>`);
    }
  }
});

test("ids are unique per prefix so many SVGs can share a page", () => {
  const a = assetSVG("server-rack", { idPrefix: "a" }), b = assetSVG("server-rack", { idPrefix: "b" });
  const idsOf = (s) => [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  const all = [...idsOf(a), ...idsOf(b)];
  assert.equal(new Set(all).size, all.length);
});

test("the step scene shows only the items of the requested step", () => {
  const s1 = stepSVG(secureMessage, 1, { theme: "light", idPrefix: "s" });
  const s3 = stepSVG(secureMessage, 3, { theme: "light", idPrefix: "s" });
  assert.match(s1, /balance\?/);
  assert.doesNotMatch(s3, /balance\?/);
  assert.match(s3, /received/);
  assert.doesNotMatch(s1, /received/);
  // The letter glides: on step 3 it carries a translate.
  assert.match(s3, /data-iso-item="letter"[^>]*transform="translate\(/);
});

test("all steps of the scene share one frame size", () => {
  const size = (svg) => svg.match(/viewBox="0 0 (\d+) (\d+)"/).slice(1).map(Number);
  const sizes = [1, 2, 3].map((n) => size(stepSVG(secureMessage, n, { idPrefix: "s" })));
  assert.deepEqual(sizes[0], sizes[1]);
  assert.deepEqual(sizes[1], sizes[2]);
});

test("rounded box draws two walls, an outline and a top", () => {
  const ctx = createContext({ theme: "light" });
  const out = roundedBox(ctx, { x: 0, y: 0, w: 20, d: 10, h: 5, r: 3, material: "yellow" });
  const p = palette("light");
  assert.ok(out.includes(p["yellow-right"]) && out.includes(p["yellow-left"]) && out.includes(p["yellow-top"]));
  assert.match(out, /<rect width="20" height="10" rx="3"/);
});

test("polyhedron culls faces turned away from the viewer", () => {
  const ctx = createContext({ theme: "light" });
  const out = polyhedron(ctx, { faces: boxFaces(0, 0, 0, 10, 10, 10), material: "stone" });
  assert.equal((out.match(/<path/g) ?? []).length, 3);
});

test("normals and shading", () => {
  assert.deepEqual(normalOf([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]).map(Math.round), [0, 0, 1]);
  assert.equal(shadeFor([0, 0, 1]), "top");
  assert.equal(shadeFor([0, 1, 0]), "left");
  assert.equal(shadeFor([1, 0, 0]), "right");
});

test("palette has both themes with darker side faces", () => {
  const lum = (h) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) & 255) + ((n >> 8) & 255) + (n & 255); };
  for (const t of ["light", "dark"]) {
    const p = palette(t);
    for (const m of ["yellow", "stone", "teal"]) {
      assert.ok(lum(p[`${m}-top`]) > lum(p[`${m}-left`]) && lum(p[`${m}-left`]) > lum(p[`${m}-right`]), `${t} ${m}`);
    }
  }
  assert.equal(palette("light").paper, "#f4ebe0");
  assert.equal(palette("light").yellow, undefined);
  assert.equal(palette("light")["yellow-top"], "#f6cd82");
  assert.match(themeCSS(), /\[data-iso-theme="dark"\]\{--iso-paper:/);
  assert.equal(mix("#000000", "#ffffff", 0.5), "#808080");
});

test("text is escaped", () => {
  assert.equal(esc(`<a & "b">`), "&lt;a &amp; &quot;b&quot;&gt;");
  assert.doesNotMatch(toSVG(pill({ at: [0, 0, 0], text: "<script>" }), { idPrefix: "t" }), /<script>/);
});

test("prism draws only the faces that look at the viewer", async () => {
  const { prism, onPlane } = await import("../lib/index.js");
  const ctx = createContext({ theme: "light" });
  // A flat 10 x 10 plate lifted by 2: top, left and right faces visible.
  const plate = prism(ctx, { pts: [[0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0]], dir: [0, 0, 2], material: "blue" });
  assert.equal((plate.match(/<path/g) ?? []).length, 3);
  const p = palette("light");
  for (const s of ["top", "left", "right"]) assert.ok(plate.includes(p[`blue-${s}`]), s);
  // A screen tilted back: its front is shaded as a left/top face, never NaN.
  const screen = prism(ctx, { pts: [[0, 0, 0], [20, 0, 0], [20, -6, 14], [0, -6, 14]], dir: [0, -1, 0.4], material: "metal" });
  assert.doesNotMatch(screen, /NaN/);
  assert.match(onPlane(ctx, [0, 0, 0], [1, 0, 0], [0, 0, -1], "<rect/>"), /^<g transform="matrix\(/);
});
