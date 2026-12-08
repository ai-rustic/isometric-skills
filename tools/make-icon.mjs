// Renders the plugin icon (.claude-plugin/icon.png, 1024 x 1024) with the kit.
//   node tools/make-icon.mjs
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as kit from "../lib/index.js";
import { launch } from "../skills/isometric-verify/scripts/cdp.mjs";

const OUT = fileURLToPath(new URL("../.claude-plugin/icon.png", import.meta.url));
const items = [
  kit.pedestal({ x: 0, y: 0, w: 70, d: 70, h: 14, round: true }),
  kit.block({ x: 17, y: 17, z: 14, w: 36, d: 36, h: 36, r: 5, material: "yellow" }),
  kit.pillar({ x: 92, y: 10, r: 10, h: 40, material: "teal" }),
  kit.block({ x: 0, y: 92, w: 26, d: 26, h: 22, material: "purple" }),
];
const svg = kit.toSVG(items, { theme: "light", background: true, size: [260, 260], padding: 30, idPrefix: "icon" });
const dir = await mkdtemp(join(tmpdir(), "iso-icon-"));
const page = join(dir, "icon.html");
await writeFile(page, `<!doctype html><body style="margin:0">${svg.replace(/width="260" height="260"/, 'width="1024" height="1024"')}</body>`);
const browser = await launch();
try {
  const p = await browser.newPage({ width: 1024, height: 1024, scale: 1 });
  await p.goto(pathToFileURL(page).href);
  await p.screenshot(OUT, { x: 0, y: 0, width: 1024, height: 1024 });
} finally {
  await browser.close();
  await rm(dir, { recursive: true, force: true });
}
console.log(`wrote ${OUT}`);
