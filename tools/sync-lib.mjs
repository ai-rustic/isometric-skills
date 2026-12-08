// Copies the shared drawing library (lib/) into every skill, so each skill
// folder works on its own after a plain copy into ~/.claude/skills/.
//
//   node tools/sync-lib.mjs          copy lib/ into skills/*/lib/
//   node tools/sync-lib.mjs --check  exit 1 if any copy differs from lib/

import { cp, readdir, readFile, rm, stat } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const LIB = join(ROOT, "lib");
const SKILLS = join(ROOT, "skills");
// Other shared files: [source, copy inside each listed skill].
const SHARED = [
  ["skills/isometric-asset/references/api.md", ["isometric-scene/references/api.md"]],
];
// Licence files travel inside lib/ so a copied skill keeps them.
const LICENCES = [["LICENSE", "lib/LICENSE"], ["THIRD_PARTY_NOTICES.md", "lib/THIRD_PARTY_NOTICES.md"]];

async function files(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await files(p)));
    else out.push(p);
  }
  return out.sort();
}

export async function skillDirs() {
  const out = [];
  for (const e of await readdir(SKILLS, { withFileTypes: true })) {
    if (e.isDirectory() && (await stat(join(SKILLS, e.name, "SKILL.md")).catch(() => null))) out.push(join(SKILLS, e.name));
  }
  return out.sort();
}

/** Lists differences between lib/ and each skill's copy. */
export async function diffCopies() {
  const src = (await files(LIB)).map((f) => relative(LIB, f));
  const problems = [];
  for (const dir of await skillDirs()) {
    const copy = join(dir, "lib");
    const have = (await stat(copy).catch(() => null)) ? (await files(copy)).map((f) => relative(copy, f)) : [];
    for (const f of src) {
      if (!have.includes(f)) { problems.push(`${relative(ROOT, copy)}/${f} is missing`); continue; }
      const [a, b] = await Promise.all([readFile(join(LIB, f)), readFile(join(copy, f))]);
      if (!a.equals(b)) problems.push(`${relative(ROOT, copy)}/${f} differs from lib/${f}`);
    }
    for (const f of have) if (!src.includes(f)) problems.push(`${relative(ROOT, copy)}/${f} is not in lib/`);
  }
  for (const [from, tos] of SHARED) for (const to of tos) {
    const [a, b] = await Promise.all([readFile(join(ROOT, from)), readFile(join(SKILLS, to)).catch(() => null)]);
    if (!b || !a.equals(b)) problems.push(`skills/${to} differs from ${from}`);
  }
  for (const [from, to] of LICENCES) {
    const [a, b] = await Promise.all([readFile(join(ROOT, from)), readFile(join(ROOT, to)).catch(() => null)]);
    if (!b || !a.equals(b)) problems.push(`${to} differs from ${from}`);
  }
  return problems;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes("--check")) {
    const problems = await diffCopies();
    if (problems.length) {
      console.error("Skill copies of lib/ are out of date (run: node tools/sync-lib.mjs):\n - " + problems.join("\n - "));
      process.exit(1);
    }
    console.log("Every skill has an up-to-date copy of lib/.");
  } else {
    for (const [from, to] of LICENCES) await cp(join(ROOT, from), join(ROOT, to));
    for (const [from, tos] of SHARED) for (const to of tos) await cp(join(ROOT, from), join(SKILLS, to));
    for (const dir of await skillDirs()) {
      await rm(join(dir, "lib"), { recursive: true, force: true });
      await cp(LIB, join(dir, "lib"), { recursive: true });
      console.log(`synced ${relative(ROOT, dir)}/lib`);
    }
  }
}
