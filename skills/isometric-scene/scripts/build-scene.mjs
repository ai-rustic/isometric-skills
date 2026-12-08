#!/usr/bin/env node
// Builds a step-by-step isometric scene: one self-contained HTML page with
// Back / Next buttons, plus a static SVG of every step in light and dark.
//
//   node build-scene.mjs <scene.mjs> [--out dir] [--name scene] [--lang en] [--labels '{"prev":"← Back"}'] [--theme auto|light|dark]
//   node build-scene.mjs --example secure-message [--out dir]
//
// A scene spec is an ES module whose default export receives the kit and
// returns the scene definition:
//
//   export default (kit) => ({
//     title: "How a request reaches the server",
//     sceneOptions: { padding: 28, grid: true, background: true },
//     steps: [ { title: "...", text: "..." }, { title: "...", text: "..." } ],
//     items() {
//       return [
//         kit.character({ preset: "user", x: 0, y: 120 }),
//         kit.serverRack({ x: 120, y: 20 }),
//         kit.arrow({ from: [0, 120, 30], to: [139, 54, 50], lift: 10, flow: true, steps: [2] }),
//         kit.pill({ at: [0, 120, 0], offset: [0, 26], text: "user", icon: "user" }),
//       ];
//     },
//   });
//
// Items with `steps: [..]` show only on those steps; items with
// `track: { 2: [dx, dy, dz] }` glide by that world offset on step 2.

import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import * as kit from "../lib/index.js";
import { embeddedFontCSS } from "../lib/node/fonts.js";

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };

if (flag("--help") || flag("-h")) {
  console.log("usage: node build-scene.mjs <scene.mjs> [--out dir] [--name scene] [--lang en] [--labels json] [--theme auto|light|dark]\n       node build-scene.mjs --example secure-message [--out dir]");
  process.exit(0);
}
const OUT = resolve(opt("--out", "iso-scene"));
const NAME = opt("--name", "scene");
const LANG = opt("--lang", "en");
const LABELS = JSON.parse(opt("--labels", "{}"));
const THEME = opt("--theme", "auto");
const EXAMPLE = opt("--example", null);

const EXAMPLES = { "secure-message": kit.secureMessage };

async function loadScene() {
  if (EXAMPLE) {
    const def = EXAMPLES[EXAMPLE];
    if (!def) throw new Error(`unknown example "${EXAMPLE}". Known: ${Object.keys(EXAMPLES).join(", ")}`);
    return def;
  }
  const spec = args[0];
  if (!spec) throw new Error("give a scene spec file (see --help), or --example secure-message");
  const mod = await import(pathToFileURL(resolve(spec)).href);
  let def = mod.default ?? mod.scene;
  if (typeof def === "function") def = await def(kit);
  return def;
}

/** Problems that would make a broken scene. */
function validate(def) {
  const errors = [];
  if (!def || typeof def !== "object") return ["the default export must be (or return) a scene object"];
  if (typeof def.title !== "string" || !def.title) errors.push("title: give a non-empty string");
  if (!Array.isArray(def.steps) || def.steps.length === 0) errors.push("steps: give a non-empty list of { title, text }");
  else def.steps.forEach((s, i) => { if (!s?.title || typeof s.text !== "string") errors.push(`steps[${i}]: needs title and text`); });
  if (typeof def.items !== "function") { errors.push("items: must be a function that returns the scene items"); return errors; }
  const n = def.steps?.length ?? 0;
  const items = [def.items()].flat(Infinity).filter(Boolean);
  items.forEach((it, i) => {
    const tag = it.id ?? it.kind ?? `item ${i}`;
    if (typeof it.render !== "function") errors.push(`${tag}: not a scene item (no render function)`);
    for (const s of it.steps ?? []) if (!Number.isInteger(s) || s < 1 || s > n) errors.push(`${tag}: step ${s} is outside 1..${n}`);
    for (const k of Object.keys(it.track ?? {})) if (Number(k) < 1 || Number(k) > n) errors.push(`${tag}: track step ${k} is outside 1..${n}`);
  });
  for (let s = 1; s <= n; s++) {
    if (!items.some((it) => !it.steps || it.steps.includes(s))) errors.push(`step ${s} shows nothing`);
  }
  return errors;
}

const def = await loadScene();
const errors = validate(def);
if (errors.length) {
  console.error("Scene spec problems:\n - " + errors.join("\n - "));
  process.exit(1);
}

await mkdir(OUT, { recursive: true });
const files = [];
const html = kit.standaloneSceneHTML(def, { fontCSS: embeddedFontCSS(), labels: LABELS, lang: LANG, theme: THEME, idPrefix: NAME });
const page = join(OUT, `${NAME}.html`);
await writeFile(page, html);
files.push(page);
for (let s = 1; s <= def.steps.length; s++) {
  for (const theme of ["light", "dark"]) {
    const svg = kit.stepSVG(def, s, { theme, idPrefix: `${NAME}-${s}-${theme}`, title: `${def.title} — ${def.steps[s - 1].title}` });
    if (/NaN|undefined|Infinity/.test(svg)) { console.error(`step ${s} (${theme}): the SVG contains NaN/undefined; check numeric options`); process.exit(1); }
    const file = join(OUT, `${NAME}.step${s}.${theme}.svg`);
    await writeFile(file, svg);
    files.push(file);
  }
}
console.log(JSON.stringify({ out: OUT, page, steps: def.steps.length, files }, null, 2));
