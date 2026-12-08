#!/usr/bin/env node
// Checks isometric drawings in headless Chrome and takes screenshots.
//
//   node verify.mjs <page.html | drawing.svg | folder> [...] [--out dir] [--self-test]
//
// For every HTML page, in light and in dark colour scheme:
//   - the console stays clean (errors, warnings, failed requests)
//   - no drawing is cut off by its SVG frame
//   - label text fits inside its pill
//   - solids are drawn back to front (a nearer solid never sits under a farther one)
//   - step scenes: Next / Back / dots / arrow keys work, moving items stay in frame,
//     every step is captured, motion stops under prefers-reduced-motion
//   - pages that use the CSS colour tokens really change colours in dark mode
// A plain .svg file is checked once (its colours are fixed).
// --self-test also renders a known scene in random orders and checks, pixel by
// pixel, that the nearer object wins.
//
// Writes PNG screenshots and report.json to --out (default: ./iso-verify).
// Exit code 0 when every check passes, 1 otherwise.

import { readdir, mkdir, writeFile, stat, mkdtemp, rm } from "node:fs/promises";
import { basename, extname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { launch } from "./cdp.mjs";
import { compareBoxes, screenBounds } from "../lib/core/depth.js";
import { THEMES } from "../lib/core/palette.js";

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
if (flag("--help") || flag("-h")) {
  console.log("usage: node verify.mjs <page.html | drawing.svg | folder> [...] [--out dir] [--self-test]");
  process.exit(0);
}
const OUT = resolve(opt("--out", "iso-verify"));
const SELF_TEST = flag("--self-test");
const STEP_WAIT = Number(opt("--step-wait", "1100"));

const results = [];
let context = "";
const check = (ok, msg) => {
  const line = `${context}${msg}`;
  console.log(`${ok ? "PASS" : "FAIL"}  ${line}`);
  results.push({ ok: !!ok, check: line });
};
const note = (msg) => { console.log(`NOTE  ${context}${msg}`); results.push({ ok: true, note: `${context}${msg}` }); };

async function collectTargets(list) {
  const out = [];
  for (const p of list) {
    const abs = resolve(p);
    const s = await stat(abs).catch(() => null);
    if (!s) throw new Error(`not found: ${p}`);
    if (s.isDirectory()) {
      const files = (await readdir(abs)).sort();
      for (const f of files) if (/\.(html?|svg)$/i.test(f)) out.push(join(abs, f));
    } else out.push(abs);
  }
  return out;
}

// ---- in-page probes (run inside Chrome) ----------------------------------

function probeClipping() {
  const bad = [];
  for (const svg of document.querySelectorAll("svg.iso-svg")) {
    const vb = svg.viewBox.baseVal;
    for (const g of svg.querySelectorAll(".iso-solids > g, .iso-overlay > g, .iso-ground > g")) {
      const b = g.getBBox();
      if (b.width === 0 && b.height === 0) continue;
      const m = g.transform.baseVal.consolidate()?.matrix ?? { e: 0, f: 0 };
      const x0 = b.x + m.e, y0 = b.y + m.f;
      if (x0 < -0.5 || y0 < -0.5 || x0 + b.width > vb.width + 0.5 || y0 + b.height > vb.height + 0.5) {
        bad.push(`${g.dataset.isoItem ?? g.getAttribute("class")} (${Math.round(x0)},${Math.round(y0)} ${Math.round(b.width)}x${Math.round(b.height)} in ${vb.width}x${vb.height})`);
      }
    }
  }
  return { svgs: document.querySelectorAll("svg.iso-svg").length, bad };
}

function probePills() {
  const bad = [];
  for (const g of document.querySelectorAll(".iso-pill")) {
    const rects = g.querySelectorAll("rect");
    const text = g.querySelector("text");
    if (rects.length < 2 || !text) continue;
    const r = rects[1].getBBox(), t = text.getBBox();
    if (t.x + t.width > r.x + r.width - 3) bad.push(text.textContent);
  }
  return bad;
}

function probeSolids() {
  return [...document.querySelectorAll("svg.iso-svg")].map((svg) => {
    const origin = (svg.dataset.isoOrigin ?? "0 0").split(" ").map(Number);
    return [...svg.querySelectorAll(".iso-solids > [data-iso-box]")]
      .filter((g) => !g.hasAttribute("data-track"))
      .map((g) => {
        const b = g.getBBox();
        return { id: g.dataset.isoItem ?? g.getAttribute("class"), box: g.dataset.isoBox.split(" ").map(Number), drawn: [b.x - origin[0], b.y - origin[1], b.x + b.width - origin[0], b.y + b.height - origin[1]] };
      });
  });
}

function probeTheme() {
  const usesTokens = [...document.querySelectorAll("svg.iso-svg [style]")].some((e) => e.getAttribute("style").includes("var(--iso-"));
  const probe = document.querySelector(".iso-paper, .iso-stage__view") ?? document.body ?? document.documentElement;
  return { usesTokens, paper: getComputedStyle(document.documentElement).getPropertyValue("--iso-paper").trim(), bg: getComputedStyle(probe).backgroundColor, fill: probe.getAttribute?.("style") ? getComputedStyle(probe).fill : null };
}

function probeStage(i) {
  const st = document.querySelectorAll(".iso-stage")[i];
  const svg = st.querySelector("svg");
  const view = svg.getBoundingClientRect();
  const outside = [...svg.querySelectorAll("[data-track]")].filter((g) => {
    const r = g.getBoundingClientRect();
    return r.width > 0 && (r.left < view.left - 1 || r.top < view.top - 1 || r.right > view.right + 1 || r.bottom > view.bottom + 1);
  }).map((g) => g.dataset.isoItem ?? "tracked item");
  const r = st.getBoundingClientRect();
  return {
    step: st.dataset.step,
    total: st.querySelectorAll(".iso-stage__dot").length,
    on: svg.querySelectorAll("[data-steps].is-on").length,
    stepped: svg.querySelectorAll("[data-steps]").length,
    outside,
    prevDisabled: st.querySelector(".iso-btn--prev")?.disabled,
    nextDisabled: st.querySelector(".iso-btn--next")?.disabled,
    rect: { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height },
  };
}


function probeStyle() {
  const rgb = (c) => {
    if (!c || c === "none") return null;
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return c;
    const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    if (v.length > 3 && v[3] === 0) return null;
    return "#" + v.slice(0, 3).map((n) => Math.round(n).toString(16).padStart(2, "0")).join("");
  };
  const out = [];
  for (const svg of document.querySelectorAll("svg.iso-svg")) {
    const marks = [];
    for (const g of svg.querySelectorAll(".iso-solids > g, .iso-overlay > g, .iso-ground > g")) {
      const item = g.dataset.isoItem ?? (g.getAttribute("class") || "").replace("iso-item ", "");
      const arrow = g.classList.contains("iso-arrow");
      const shapes = [...g.querySelectorAll("path, rect, circle, ellipse, polygon, line, text")];
      shapes.forEach((el, i) => {
        const cs = getComputedStyle(el);
        const sw = parseFloat(cs.strokeWidth) || 0;
        const stroke = cs.stroke === "none" ? null : rgb(cs.stroke);
        const prev = shapes[i - 1];
        marks.push({ item, arrow, tag: el.tagName, fill: rgb(cs.fill), stroke, sw,
          underlay: !!prev && prev.getAttribute("d") != null && prev.getAttribute("d") === el.getAttribute("d") ? rgb(getComputedStyle(prev).stroke) : null });
      });
    }
    const skewed = [...svg.querySelectorAll("[transform]")].filter((e) => /rotate|skew/.test(e.getAttribute("transform"))).length;
    const grounded = [...svg.querySelectorAll(".iso-solids > [data-iso-box]")].filter((g) => !g.hasAttribute("data-track")).map((g) => {
      const b = g.dataset.isoBox.split(" ").map(Number);
      return { item: g.dataset.isoItem ?? g.getAttribute("class"), z: b[2], size: b.slice(3), shadow: g.hasAttribute("data-iso-shadow") };
    });
    out.push({ marks, skewed, grounded });
  }
  return out;
}

function probeMotion() {
  const moving = document.querySelector("[data-track], [data-steps]");
  const anim = document.querySelector(".iso-flow, .iso-bob");
  return {
    transition: moving ? getComputedStyle(moving).transitionDuration : null,
    animation: anim ? getComputedStyle(anim).animationName : null,
  };
}

// ---- checks ---------------------------------------------------------------

const PALETTE = new Set(["#ffffff", ...Object.values(THEMES.light), ...Object.values(THEMES.dark)].map((c) => c.toLowerCase()));
const INKS = new Set([THEMES.light.ink, THEMES.dark.ink]);

/** The style checklist (style-guide.md). Returns { fails: {rule: [..]}, notes: [..] }. */
function checkStyle(perSvg) {
  const fails = { palette: new Set(), outline: new Set(), shadow: new Set(), angle: 0 };
  const notes = new Set();
  for (const { marks, skewed, grounded } of perSvg) {
    fails.angle += skewed;
    for (const m of marks) {
      for (const c of [m.fill, m.stroke]) if (c && !PALETTE.has(c)) fails.palette.add(`${m.item}: ${c}`);
      if (m.stroke && m.sw > 2 && !m.arrow && !INKS.has(m.stroke) && !INKS.has(m.underlay)) fails.outline.add(`${m.item}: ${m.sw}px ${m.stroke} line without an ink outline`);
    }
    for (const g of grounded) {
      if (g.z === 0 && !g.shadow) fails.shadow.add(g.item);
      if (g.size.some((n) => n > 240) || g.size.some((n) => n < 3)) notes.add(`${g.item} is ${g.size.join(" x ")}: outside the usual scale (3..240)`);
    }
  }
  return { fails, notes: [...notes] };
}


/** A solid that draws outside its declared volume breaks depth order and framing. */
function checkVolumes(perSvg, tolerance = 2.5) {
  const bad = [];
  for (const solids of perSvg) for (const s of solids) {
    const [x, y, z, w, d, h] = s.box;
    const q = screenBounds({ x, y, z, w, d, h });
    const o = s.drawn;
    const over = Math.max(q[0] - o[0], q[1] - o[1], o[2] - q[2], o[3] - q[3]);
    if (over > tolerance) bad.push(`${s.id} draws ${over.toFixed(1)}px outside its box`);
  }
  return bad;
}

function checkDepth(perSvg) {
  const bad = [];
  for (const solids of perSvg) {
    const boxes = solids.map((s) => ({ id: s.id, box: { x: s.box[0], y: s.box[1], z: s.box[2], w: s.box[3], d: s.box[4], h: s.box[5] } }));
    const sb = boxes.map((b) => screenBounds(b.box));
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const A = sb[i], B = sb[j];
      if (!(A[0] < B[2] - 0.5 && B[0] < A[2] - 0.5 && A[1] < B[3] - 0.5 && B[1] < A[3] - 0.5)) continue;
      const a = boxes[i].box, b = boxes[j].box;
      const intersect = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d && a.z < b.z + b.h && b.z < a.z + a.h;
      if (intersect) continue; // order of intersecting volumes is a judgement call
      if (compareBoxes(a, b) > 0) bad.push(`${boxes[i].id} is drawn under ${boxes[j].id} but stands in front of it`);
    }
  }
  return bad;
}

async function verifyPage(page, file) {
  const name = basename(file, extname(file));
  const isSvg = /\.svg$/i.test(file);
  const schemes = isSvg ? ["light"] : ["light", "dark"];
  const themeSeen = {};
  for (const scheme of schemes) {
    context = `${basename(file)}${isSvg ? "" : ` [${scheme}]`}: `;
    page.problems.length = 0;
    await page.media({ scheme, reducedMotion: false });
    await page.goto(pathToFileURL(file).href);
    await page.wait(250);

    const clip = await page.evaluate(probeClipping);
    if (clip.svgs === 0) { check(false, "no isometric SVG found (expected svg.iso-svg)"); continue; }
    check(clip.bad.length === 0, `${clip.svgs} drawing(s), nothing cut off by the frame${clip.bad.length ? " -> " + clip.bad.join("; ") : ""}`);
    const pills = await page.evaluate(probePills);
    check(pills.length === 0, `label text fits its pill${pills.length ? " -> " + pills.join(", ") : ""}`);
    const solids = await page.evaluate(probeSolids);
    const volumes = checkVolumes(solids);
    check(volumes.length === 0, `every solid stays inside its declared box${volumes.length ? " -> " + volumes.join("; ") : ""}`);
    const style = checkStyle(await page.evaluate(probeStyle));
    check(style.fails.palette.size === 0, `style: only palette colours${style.fails.palette.size ? " -> " + [...style.fails.palette].slice(0, 8).join("; ") : ""}`);
    check(style.fails.outline.size === 0, `style: thick lines are ink or ink-outlined${style.fails.outline.size ? " -> " + [...style.fails.outline].slice(0, 8).join("; ") : ""}`);
    check(style.fails.shadow.size === 0, `style: objects on the ground cast a shadow${style.fails.shadow.size ? " -> " + [...style.fails.shadow].join(", ") : ""}`);
    check(style.fails.angle === 0, `style: no rotate/skew transforms (keep the 30° projection)${style.fails.angle ? ` -> ${style.fails.angle} element(s)` : ""}`);
    for (const n of style.notes) note(`style: ${n}`);
    const depth = checkDepth(solids);
    check(depth.length === 0, `solids are drawn back to front${depth.length ? " -> " + depth.join("; ") : ""}`);
    const fontOk = await page.evaluate(`!document.querySelector("svg.iso-svg text") || document.fonts.load("600 12px 'JetBrains Mono'").then((f) => f.length > 0)`);
    if (!fontOk) note("JetBrains Mono is not available; labels use a fallback monospace font");
    if (!isSvg) themeSeen[scheme] = await page.evaluate(probeTheme);

    const stages = await page.evaluate("document.querySelectorAll('.iso-stage').length");
    for (let i = 0; i < stages; i++) {
      const tag = stages > 1 ? `-${i + 1}` : "";
      let s = await page.evaluate(probeStage, i);
      const total = s.total;
      for (let n = 1; n <= total; n++) {
        if (n > 1) {
          await page.evaluate((k) => document.querySelectorAll(".iso-stage")[k].querySelector(".iso-btn--next").click(), i);
          await page.wait(STEP_WAIT);
        }
        s = await page.evaluate(probeStage, i);
        check(s.step === String(n), `scene${tag} step ${n}/${total} is shown${n > 1 ? " after Next" : ""}`);
        if (s.stepped > 0) check(s.on > 0, `scene${tag} step ${n} shows its own items (${s.on})`);
        check(s.outside.length === 0, `scene${tag} step ${n}: moving items stay in frame${s.outside.length ? " -> " + s.outside.join(", ") : ""}`);
        if (n === 1) check(s.prevDisabled === true, `scene${tag}: Back is disabled on the first step`);
        if (n === total) check(s.nextDisabled === true, `scene${tag}: Next is disabled on the last step`);
        const shot = join(OUT, `${name}${tag}-${scheme}-step${n}.png`);
        await page.screenshot(shot, s.rect);
      }
      if (total > 1) {
        await page.evaluate((k) => document.querySelectorAll(".iso-stage")[k].querySelector(".iso-btn--prev").click(), i);
        s = await page.evaluate(probeStage, i);
        check(s.step === String(total - 1), `scene${tag}: Back returns to step ${total - 1}`);
        await page.evaluate((k) => document.querySelectorAll(".iso-stage")[k].focus(), i);
        await page.key("ArrowLeft");
        s = await page.evaluate(probeStage, i);
        check(s.step === String(Math.max(1, total - 2)), `scene${tag}: the Left arrow key goes back`);
        await page.evaluate((k) => document.querySelectorAll(".iso-stage")[k].querySelector(".iso-stage__dot:last-child").click(), i);
        s = await page.evaluate(probeStage, i);
        check(s.step === String(total), `scene${tag}: the last step dot jumps to step ${total}`);
      }
    }

    if (!isSvg && (stages > 0 || (await page.evaluate("!!document.querySelector('.iso-flow, .iso-bob')")))) {
      const normal = await page.evaluate(probeMotion);
      await page.media({ scheme, reducedMotion: true });
      const reduced = await page.evaluate(probeMotion);
      const still = (m) => (m.transition == null || /^0s(,\s*0s)*$/.test(m.transition)) && (m.animation == null || m.animation === "none");
      check(!still(normal), `motion runs by default (${normal.transition ?? "-"}, ${normal.animation ?? "-"})`);
      check(still(reduced), `motion stops under prefers-reduced-motion (${reduced.transition ?? "-"}, ${reduced.animation ?? "-"})`);
      await page.media({ scheme, reducedMotion: false });
    }

    await page.screenshot(join(OUT, isSvg ? `${name}.png` : `${name}-${scheme}.png`));
    check(page.problems.length === 0, `console is clean${page.problems.length ? " -> " + page.problems.join(" | ") : ""}`);
  }
  if (!isSvg && themeSeen.light?.usesTokens) {
    context = `${basename(file)}: `;
    const a = themeSeen.light, b = themeSeen.dark;
    check(a.paper !== b.paper || a.bg !== b.bg, `dark colour scheme changes the colours (paper ${a.paper || a.bg} -> ${b.paper || b.bg})`);
  }
}

async function selfTest(page) {
  context = "self-test: ";
  const kit = await import("../lib/index.js");
  const dir = await mkdtemp(join(tmpdir(), "iso-selftest-"));
  let ok = 0, total = 0;
  try {
    for (let round = 0; round < 6; round++) {
      const items = [
        kit.serverRack({ x: 0, y: 0, id: "far" }),
        kit.packet({ x: 10, y: 40, s: 24, id: "near" }),
        kit.character({ preset: "attacker", x: 60, y: 30, id: "right" }),
        kit.block({ x: -60, y: 60, w: 30, d: 30, h: 20, id: "block" }),
      ].sort(() => Math.random() - 0.5);
      const scene = kit.buildScene(items, { idPrefix: `occ${round}`, padding: 20, theme: "light" });
      const probes = [
        { at: scene.ctx.P(28, 46, 24), want: "near" }, // packet front corner over the rack face
        { at: scene.ctx.P(19, 34, 70), want: "far" }, // the rack above the packet
      ];
      const file = join(dir, `occ${round}.html`);
      await writeFile(file, `<!doctype html><meta charset="utf-8"><body style="margin:0">${scene.svg}</body>`);
      await page.goto(pathToFileURL(file).href);
      const got = await page.evaluate((pts) => pts.map((p) => document.elementFromPoint(p[0], p[1])?.closest("[data-iso-item]")?.dataset.isoItem ?? null), probes.map((p) => p.at));
      probes.forEach((p, i) => { total++; if (got[i] === p.want) ok++; });
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
  check(ok === total, `nearer objects cover farther ones whatever the input order (${ok}/${total} pixels)`);
}

// ---- main -----------------------------------------------------------------

if (args.length === 0 && !SELF_TEST) {
  console.error("usage: node verify.mjs <page.html | drawing.svg | folder> [...] [--out dir] [--self-test]");
  process.exit(2);
}
const targets = await collectTargets(args);
await mkdir(OUT, { recursive: true });
const browser = await launch();
try {
  const page = await browser.newPage();
  if (SELF_TEST) await selfTest(page);
  for (const file of targets) await verifyPage(page, file);
} finally {
  await browser.close();
}
const failed = results.filter((r) => r.ok === false);
await writeFile(join(OUT, "report.json"), JSON.stringify({ targets, passed: failed.length === 0, results }, null, 2));
console.log(failed.length ? `\n${failed.length} check(s) failed. Screenshots and report.json: ${OUT}` : `\nAll checks passed. Screenshots and report.json: ${OUT}`);
process.exit(failed.length ? 1 : 0);
