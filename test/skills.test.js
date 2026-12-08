// Tests of the skill scripts: they run as a user's agent would run them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { diffCopies } from "../tools/sync-lib.mjs";
import { findChrome } from "../skills/isometric-verify/scripts/cdp.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const RENDER = join(ROOT, "skills/isometric-asset/scripts/render.mjs");
const BUILD = join(ROOT, "skills/isometric-scene/scripts/build-scene.mjs");
const VERIFY = join(ROOT, "skills/isometric-verify/scripts/verify.mjs");
const run = (script, args) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
const tmp = () => mkdtempSync(join(tmpdir(), "iso-skills-test-"));

let chrome = null;
try { chrome = findChrome(); } catch { /* browser tests are skipped */ }
const nodeMajor = Number(process.versions.node.split(".")[0]);
const browserSkip = !chrome ? "Chrome not installed" : nodeMajor < 22 ? "needs Node 22+" : false;

test("every skill carries an up-to-date copy of lib/ and the shared files", async () => {
  assert.deepEqual(await diffCopies(), []);
});

test("every SKILL.md has a name matching its folder and a description", () => {
  for (const name of readdirSync(join(ROOT, "skills"))) {
    const md = readFileSync(join(ROOT, "skills", name, "SKILL.md"), "utf8");
    const fm = md.match(/^---\n([\s\S]*?)\n---\n/);
    assert.ok(fm, `${name}: frontmatter`);
    assert.match(fm[1], new RegExp(`^name: ${name}$`, "m"));
    const desc = fm[1].match(/^description: (.+)$/m)?.[1] ?? "";
    assert.ok(desc.length > 80 && desc.length <= 1024, `${name}: description length ${desc.length}`);
    for (const ref of md.matchAll(/`((?:references|scripts)\/[\w.-]+)`/g)) {
      assert.ok(existsSync(join(ROOT, "skills", name, ref[1])), `${name}: ${ref[1]} exists`);
    }
  }
});

test("render.mjs exports a spec in both themes plus a sheet", () => {
  const out = tmp();
  try {
    const r = run(RENDER, [join(ROOT, "examples/assets.mjs"), "--out", out]);
    assert.equal(r.status, 0, r.stderr);
    const summary = JSON.parse(r.stdout);
    assert.deepEqual(summary.assets, ["db-server", "vault", "kiosk", "city-block"]);
    for (const n of summary.assets) for (const t of ["light", "dark"]) {
      const svg = readFileSync(join(out, `${n}.${t}.svg`), "utf8");
      assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
      assert.doesNotMatch(svg, /var\(--iso-/, "static files use fixed colours");
    }
    assert.match(readFileSync(join(out, "index.html"), "utf8"), /data:font\/woff2;base64/);
  } finally { rmSync(out, { recursive: true, force: true }); }
});

test("render.mjs: --catalog, --only, --list and --embed-font", () => {
  const out = tmp();
  try {
    const list = run(RENDER, ["--list"]).stdout.trim().split("\n");
    assert.ok(list.includes("block") && list.includes("bank") && list.includes("dashed-arrow"));
    const r = run(RENDER, ["--catalog", "--only", "bank,pillar", "--embed-font", "--out", out]);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout).assets, ["bank", "pillar"]);
    assert.match(readFileSync(join(out, "bank.light.svg"), "utf8"), /@font-face/);
    const bad = run(RENDER, ["--catalog", "--only", "nope", "--out", out]);
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /unknown asset/);
  } finally { rmSync(out, { recursive: true, force: true }); }
});

test("build-scene.mjs writes a self-contained page and one SVG per step and theme", () => {
  const out = tmp();
  try {
    const r = run(BUILD, [join(ROOT, "examples/scene.mjs"), "--out", out]);
    assert.equal(r.status, 0, r.stderr);
    const html = readFileSync(join(out, "scene.html"), "utf8");
    assert.doesNotMatch(html, /<script type="module"|import /, "no module loading, works from file://");
    assert.match(html, /function attachStepper/);
    assert.match(html, /prefers-reduced-motion/);
    for (let s = 1; s <= 3; s++) for (const t of ["light", "dark"]) assert.ok(existsSync(join(out, `scene.step${s}.${t}.svg`)));
  } finally { rmSync(out, { recursive: true, force: true }); }
});

test("build-scene.mjs translates the player labels", () => {
  const out = tmp();
  try {
    const r = run(BUILD, ["--example", "secure-message", "--out", out, "--lang", "vi", "--labels", '{"prev":"← Trước","next":"Sau →","step":"Bước"}']);
    assert.equal(r.status, 0, r.stderr);
    const html = readFileSync(join(out, "scene.html"), "utf8");
    assert.match(html, /<html lang="vi"/);
    assert.match(html, />← Trước</);
    assert.match(html, /Sau →/);
  } finally { rmSync(out, { recursive: true, force: true }); }
});

test("build-scene.mjs rejects a broken spec with a clear list of problems", () => {
  const dir = tmp();
  try {
    const spec = join(dir, "bad.mjs");
    writeFileSync(spec, `export default (kit) => ({
      title: "Bad", steps: [{ title: "One", text: "only step" }],
      items() { return [kit.pill({ at: [0, 0, 0], text: "x", steps: [2] }), "not an item"]; },
    });`);
    const r = run(BUILD, [spec, "--out", join(dir, "out")]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /step 2 is outside 1\.\.1/);
    assert.match(r.stderr, /not a scene item/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("verify.mjs passes good output and self-test in Chrome", { skip: browserSkip, timeout: 240000 }, () => {
  const dir = tmp();
  try {
    execFileSync(process.execPath, [RENDER, join(ROOT, "examples/assets.mjs"), "--out", join(dir, "a")]);
    execFileSync(process.execPath, [BUILD, join(ROOT, "examples/scene.mjs"), "--out", join(dir, "s")]);
    execFileSync(process.execPath, [RENDER, join(ROOT, "examples/new-assets/new-assets.mjs"), "--reference", "default", "--out", join(dir, "n")]);
    execFileSync(process.execPath, [BUILD, join(ROOT, "examples/new-assets/scene.mjs"), "--name", "cloud-scene", "--out", join(dir, "n")]);
    const r = run(VERIFY, [join(dir, "a/index.html"), join(dir, "s/scene.html"), join(dir, "a/vault.dark.svg"), join(dir, "n/index.html"), join(dir, "n/cloud-scene.html"), "--self-test", "--out", join(dir, "shots")]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /^FAIL/m);
    const shots = readdirSync(join(dir, "shots"));
    for (const f of ["index-light.png", "index-dark.png", "scene-light-step3.png", "scene-dark-step1.png", "vault.dark.png", "report.json"]) assert.ok(shots.includes(f), f);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("verify.mjs fails a drawing that is larger than its declared box", { skip: browserSkip, timeout: 120000 }, () => {
  const dir = tmp();
  try {
    execFileSync(process.execPath, [RENDER, join(ROOT, "test/fixtures/broken.mjs"), "--out", join(dir, "b")]);
    const r = run(VERIFY, [join(dir, "b/index.html"), "--out", join(dir, "shots")]);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL .*nothing cut off by the frame -> liar/);
    assert.match(r.stdout, /FAIL .*every solid stays inside its declared box -> liar draws/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("verify.mjs reports console errors on a page", { skip: browserSkip, timeout: 120000 }, () => {
  const dir = tmp();
  try {
    const page = join(dir, "err.html");
    const svg = execFileSync(process.execPath, ["--input-type=module", "-e", `import * as k from ${JSON.stringify(join(ROOT, "lib/index.js"))}; process.stdout.write(k.toSVG(k.block()))`], { encoding: "utf8" });
    writeFileSync(page, `<!doctype html><meta charset="utf-8"><body>${svg}<script>console.error("boom")</script></body>`);
    const r = run(VERIFY, [page, "--out", join(dir, "shots")]);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL .*console is clean -> console error: boom/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("verify.mjs fails an asset that breaks the style guide", { skip: browserSkip, timeout: 120000 }, () => {
  const dir = tmp();
  try {
    execFileSync(process.execPath, [RENDER, join(ROOT, "test/fixtures/off-style.mjs"), "--out", join(dir, "o")]);
    const r = run(VERIFY, [join(dir, "o/off-style.light.svg"), "--out", join(dir, "shots")]);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL .*only palette colours -> off: #ff00ff/);
    assert.match(r.stdout, /FAIL .*thick lines are ink or ink-outlined -> off: 4px/);
    assert.match(r.stdout, /FAIL .*objects on the ground cast a shadow -> off/);
    assert.match(r.stdout, /FAIL .*no rotate\/skew transforms/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
