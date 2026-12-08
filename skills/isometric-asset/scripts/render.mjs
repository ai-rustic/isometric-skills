#!/usr/bin/env node
// Renders isometric assets to SVG files (light and dark) plus a preview sheet.
//
//   node render.mjs <spec.mjs> [--out dir] [--only a,b] [--reference a,b|default] [--padding 20] [--background] [--grid] [--embed-font]
//   node render.mjs --catalog [--out dir]      export every built-in asset
//   node render.mjs --list                     print built-in asset names
//
// A spec is an ES module. Its default export receives the kit and returns
// named assets; each value is an item, a list of items, or a function that
// returns them:
//
//   export default (kit) => ({
//     "db-server": () => kit.serverRack({ units: 3, light: "blue-top" }),
//     vault: () => [kit.pedestal({ w: 60, d: 60 }), kit.padlock({ x: 21, y: 25, z: 14 })],
//   });
//
// Output per asset: <name>.light.svg, <name>.dark.svg (fixed colours), and one
// index.html sheet with every asset on light and dark paper (CSS colour tokens).
// --reference adds built-in assets to the sheet (marked "reference") so new
// assets can be compared side by side with the existing style.

import { mkdir, writeFile } from "node:fs/promises";
import { basename, extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import * as kit from "../lib/index.js";
import { embeddedFontCSS } from "../lib/node/fonts.js";

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };

if (flag("--help") || flag("-h")) {
  console.log("usage: node render.mjs <spec.mjs> [--out dir] [--only a,b] [--reference a,b|default] [--padding n] [--background] [--grid] [--embed-font]\n       node render.mjs --catalog [--out dir]\n       node render.mjs --list");
  process.exit(0);
}
if (flag("--list")) {
  console.log(Object.keys(kit.CATALOG).join("\n"));
  process.exit(0);
}
const OUT = resolve(opt("--out", "iso-assets"));
const ONLY = opt("--only", null)?.split(",").map((s) => s.trim()).filter(Boolean);
const PADDING = Number(opt("--padding", "20"));
const BACKGROUND = flag("--background");
const GRID = flag("--grid");
const EMBED_FONT = flag("--embed-font");
const CATALOG_MODE = flag("--catalog");
const REF_ARG = opt("--reference", null);
const REFERENCE = REF_ARG == null ? [] : (REF_ARG === "default" ? ["character-user", "server-rack", "bank", "padlock-locked"] : REF_ARG.split(",").map((s) => s.trim()).filter(Boolean));

/** Loads the named assets: { name: () => items }. */
async function loadAssets() {
  if (CATALOG_MODE) return { ...kit.CATALOG };
  const spec = args[0];
  if (!spec) throw new Error("give a spec file (see --help), or --catalog");
  const mod = await import(pathToFileURL(resolve(spec)).href);
  let def = mod.default ?? mod.assets;
  if (typeof def === "function") def = await def(kit);
  if (def == null) throw new Error(`${spec} has no default export`);
  // A bare item or list of items: one asset named after the file.
  if (Array.isArray(def) || typeof def.render === "function") def = { [basename(spec, extname(spec))]: def };
  const out = {};
  for (const [name, v] of Object.entries(def)) {
    if (!/^[a-z0-9][a-z0-9._-]*$/i.test(name)) throw new Error(`asset name "${name}": use letters, digits, dot, dash or underscore`);
    out[name] = typeof v === "function" ? v : () => v;
  }
  return out;
}

const fontStyle = () => `<style>${embeddedFontCSS().replace(/\/\*[^*]*\*\//g, "")}</style>`;
const withFont = (svg) => svg.replace("<defs>", `<defs>${fontStyle()}`);

function sheetHTML(entries) {
  const card = (theme, e) =>
    `<figure class="card${e.reference ? " ref" : ""}" data-asset="${kit.esc(e.name)}">${e.live(theme)}<figcaption>${kit.esc(e.name)}${e.reference ? " · reference" : ""}</figcaption></figure>`;
  const section = (theme, label) =>
    `<section class="theme" data-iso-theme="${theme}" id="${theme}"><h2>${label}</h2><div class="grid">${entries.map((e) => card(theme, e)).join("")}</div></section>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Isometric assets</title>
<link rel="icon" href="data:,">
<script>document.documentElement.dataset.isoTheme=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";</script>
<style>${embeddedFontCSS()}
${kit.themeCSS()}
body{margin:0;font-family:${kit.FONT};background:var(--iso-paper);color:var(--iso-ink)}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:16px;padding:16px}
.theme{background:var(--iso-paper);color:var(--iso-ink);border:1.5px solid var(--iso-ink);border-radius:16px;padding:16px}
.theme h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;margin:0 0 12px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}
.card{margin:0;background:var(--iso-card);border:1px solid color-mix(in srgb,var(--iso-ink) 25%,transparent);border-radius:10px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:6px}
.card svg{max-width:100%;height:auto;max-height:240px}
figcaption{font-size:11px;color:var(--iso-ink-soft)}
.card.ref{border-style:dashed}
</style>
</head>
<body>
<main>${section("light", "Light")}${section("dark", "Dark")}</main>
</body>
</html>
`;
}

const assets = await loadAssets();
let names = Object.keys(assets);
if (ONLY) {
  const missing = ONLY.filter((n) => !names.includes(n));
  if (missing.length) throw new Error(`unknown asset(s): ${missing.join(", ")}. Known: ${names.join(", ")}`);
  names = ONLY;
}
if (names.length === 0) throw new Error("the spec defines no assets");

await mkdir(OUT, { recursive: true });
const written = [];
const entries = [];
const problems = [];
for (const name of names) {
  const items = [assets[name]()].flat(Infinity).filter(Boolean);
  for (const it of items) {
    if (typeof it.render !== "function") problems.push(`${name}: an item has no render() (did you pass a shape string instead of an item?)`);
  }
  const base = { padding: PADDING, title: name, background: BACKGROUND, grid: GRID };
  for (const theme of ["light", "dark"]) {
    let svg = kit.toSVG(items, { ...base, theme, idPrefix: `iso-${name}-${theme}` });
    if (/NaN|undefined|Infinity/.test(svg)) problems.push(`${name} (${theme}): the SVG contains NaN/undefined; check numeric options`);
    if (EMBED_FONT) svg = withFont(svg);
    const file = join(OUT, `${name}.${theme}.svg`);
    await writeFile(file, svg);
    written.push(file);
  }
  entries.push({ name, live: (theme) => kit.toSVG(items, { ...base, idPrefix: `sheet-${theme}-${name}` }) });
}
for (const name of REFERENCE) {
  const make = kit.CATALOG[name];
  if (!make) throw new Error(`unknown reference asset "${name}". Known: ${Object.keys(kit.CATALOG).join(", ")}`);
  const items = [make()].flat(Infinity);
  entries.push({ name, reference: true, live: (theme) => kit.toSVG(items, { padding: PADDING, title: name, idPrefix: `ref-${theme}-${name}` }) });
}
const sheet = join(OUT, "index.html");
await writeFile(sheet, sheetHTML(entries));
written.push(sheet);

console.log(JSON.stringify({ out: OUT, assets: names, reference: REFERENCE, files: written.length, sheet, problems }, null, 2));
if (problems.length) process.exit(1);
