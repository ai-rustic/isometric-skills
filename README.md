# isometric-skills

Agent Skills that teach a coding agent **how to draw new isometric objects** in one consistent explainer style: rounded solids with thin dark outlines, pastel colours by role, soft ground shadows, cream paper, and a matching dark theme. Ask for "a laptop", "a database", "a cloud", "a router" — the agent breaks the object into simple solids, sizes and colours it from a written style guide, draws it with a small dependency-free library, checks it in headless Chrome, and fixes it until it matches the family.

The laptop, database and cloud below were drawn by a **fresh agent session that had only these skills** (no source code, no examples). The dashed cards are the existing reference assets. See [docs/trial-run.md](docs/trial-run.md) for the prompt and the fix rounds.

![New assets next to the reference assets, light and dark](docs/images/new-assets-comparison.png)

| Scene with new and old assets, light | Dark |
|---|---|
| ![Scene step 3, light theme](docs/images/new-scene-light.png) | ![Scene step 2, dark theme](docs/images/new-scene-dark.png) |

## The skills

| Skill | What it does | Needs |
|---|---|---|
| [`isometric-asset`](skills/isometric-asset/SKILL.md) | The process for drawing a new object: a style guide with exact numbers, the drawing primitives (projection, rounded box, cylinder, prism, face details, depth order, themes), a six-step workflow, worked examples, a template, and a render script that exports `*.light.svg`, `*.dark.svg` and a comparison sheet. | Node 18+ |
| [`isometric-scene`](skills/isometric-scene/SKILL.md) | Composes new and built-in assets into a 2-6 step explainer scene: one self-contained HTML page (works offline from disk) with Back/Next, step dots, arrow keys, captions and motion that stops under `prefers-reduced-motion`. Also writes one SVG per step and theme. | Node 18+ |
| [`isometric-verify`](skills/isometric-verify/SKILL.md) | The check in the fix-and-repeat loop: opens the output in headless Chrome in light and dark and runs a style checklist (palette colours, ink outlines, ground shadows, 30° projection, drawing inside its box) plus console errors, cut-off drawings, label overflow, occlusion, step navigation and reduced motion. Saves a screenshot of every state. | Node 22+, Chrome or Chromium |

Each skill folder is self-contained: it carries its own copy of the drawing library (`lib/`, plain JavaScript, no dependencies) and the JetBrains Mono font files. Nothing to `npm install`.

## Install

### As a Claude Code plugin

```text
/plugin marketplace add ai-rustic/isometric-skills
/plugin install isometric-skills@isometric-skills
```

### With one command, for any of these agents

Run the command for your agent in your project folder. It installs all three skills into that project.

| Agent | Command |
|---|---|
| Claude Code | `npx skills add ai-rustic/isometric-skills --skill "*" -a claude-code` |
| Codex | `npx skills add ai-rustic/isometric-skills --skill "*" -a codex` |
| Cursor | `npx skills add ai-rustic/isometric-skills --skill "*" -a cursor` |
| GitHub Copilot | `npx skills add ai-rustic/isometric-skills --skill "*" -a github-copilot` |
| Antigravity | `npx skills add ai-rustic/isometric-skills --skill "*" -a antigravity` |
| Antigravity CLI | `npx skills add ai-rustic/isometric-skills --skill "*" -a antigravity-cli` |
| OpenCode | `npx skills add ai-rustic/isometric-skills --skill "*" -a opencode` |
| Gemini CLI | `npx skills add ai-rustic/isometric-skills --skill "*" -a gemini-cli` |

- **Several agents, or one not listed:** leave out `-a` and the installer asks which agents to install for.
- **All your projects:** add `-g`.
- **Requirements:** Node 22.20 or newer, for the installer only. The skills list their own needs in the table above.
- **Third-party tool:** the installer is [`skills`](https://github.com/vercel-labs/skills) by Vercel Labs, not part of this repository. It collects anonymous usage data. To turn that off, put `DISABLE_TELEMETRY=1` before the command (macOS, Linux):

```bash
DISABLE_TELEMETRY=1 npx skills add ai-rustic/isometric-skills --skill "*"
```

### By hand (Claude Code or any agent that reads Agent Skills)

Clone the repository, then copy the three skill folders to the place your agent reads:

| Agent | One project | All your projects |
|---|---|---|
| Claude Code | `<project>/.claude/skills/` | `~/.claude/skills/` |
| Codex, Cursor, GitHub Copilot, OpenCode, Gemini CLI | `<project>/.agents/skills/` | `~/.agents/skills/` |
| Antigravity, Antigravity CLI | `<project>/.agents/skills/` | `~/.gemini/config/skills/` |

```bash
git clone https://github.com/ai-rustic/isometric-skills.git

# Claude Code, all your projects
mkdir -p ~/.claude/skills
cp -r isometric-skills/skills/isometric-* ~/.claude/skills/

# Codex, Cursor, GitHub Copilot, OpenCode, Gemini CLI, all your projects
mkdir -p ~/.agents/skills
cp -r isometric-skills/skills/isometric-* ~/.agents/skills/
```

For another agent, copy the folders to the place where it looks for `SKILL.md` files.

Why three skills: drawing and composing are different requests with different triggers, and both need the same browser check, so the check is its own skill that the other two call in their loop.

## Example prompts

- "Draw an isometric laptop, a Wi-Fi router and a phone in the same style. Show them next to the existing assets in light and dark."
- "Draw an isometric database server and a vault with a padlock on a pedestal. Give me light and dark SVGs."
- "Make an isometric step-by-step scene that explains how a password reset email works, 4 steps, with Back/Next buttons. Check it in the browser and show me the screenshots."
- "Turn this flow into an isometric explainer: client → load balancer → two app servers → database. Highlight one request per step."
- "Verify `./iso/out/scene.html` and fix anything that fails."

The agent writes down a decomposition, writes a small spec file, runs the render script, runs `isometric-verify`, looks at the screenshots beside the reference assets and repeats until everything passes.

## Try the scripts yourself

```bash
node skills/isometric-asset/scripts/render.mjs examples/assets.mjs --out out/assets
node skills/isometric-scene/scripts/build-scene.mjs examples/scene.mjs --out out/scene
node skills/isometric-verify/scripts/verify.mjs out/assets/index.html out/scene/scene.html --out out/shots

# the trial run's new assets, with the references beside them
node skills/isometric-asset/scripts/render.mjs examples/new-assets/new-assets.mjs --reference default --out out/new
```

`render.mjs --catalog` exports every built-in asset (below); `build-scene.mjs --example secure-message` builds a built-in sample scene.

![The built-in assets on light and dark paper](docs/images/catalog.png)

## Repository layout

| Path | Contents |
|---|---|
| `skills/` | The three skills (`SKILL.md`, `scripts/`, `references/`, and a synced copy of `lib/`) |
| `lib/` | Source of the drawing library: 30° projection, palette and themes, solids, depth order, scene builder, assets, step player, fonts |
| `examples/` | Example asset and scene specs; `examples/new-assets/` holds the trial run's laptop, database, cloud and scene |
| `test/` | Library tests and end-to-end tests of the skill scripts |
| `tools/` | `sync-lib.mjs` copies `lib/` into every skill; `make-icon.mjs` renders the plugin icon |
| `docs/flows/` | Flow documentation (Vietnamese) |
| `docs/trial-run.md` | The fresh-session trial: prompt, decompositions, fix rounds |
| `.claude-plugin/` | Plugin and marketplace manifests |

## Development

```bash
npm test          # checks the skill copies of lib/ are in sync, then runs every test
npm run sync      # after editing lib/ (or LICENSE / THIRD_PARTY_NOTICES.md / the shared API reference)
```

Edit the library only in `lib/`; the copies under `skills/*/lib/` are generated. Commit messages are always in English; see [CONTRIBUTING.md](CONTRIBUTING.md). Browser tests are skipped when Chrome or Node 22 is missing.

## Limits

- Depth order uses each object's bounding box. Two objects whose boxes intersect are ordered by their centres, which can be wrong in rare cases; `isometric-verify` flags drawings that leave their box.
- Static SVGs do not embed the font unless you pass `--embed-font`; without JetBrains Mono, labels fall back to another monospace font.
- The step player text defaults to English; pass `--labels` to translate it.

## Licence

MIT, see [LICENSE](LICENSE). Techniques learned from hairline, ai-iso-skill and anatomy (all MIT); their notices are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). JetBrains Mono is under the SIL Open Font License 1.1 (`lib/fonts/OFL.txt`). All drawings are original.
