---
name: isometric-scene
description: Compose isometric assets (built-in and newly drawn ones) into a step-by-step explainer scene (a self-contained HTML page with Back/Next buttons, step dots, captions and gentle motion that respects prefers-reduced-motion) plus a static SVG per step in light and dark. Use when the user wants to explain a process, flow, protocol or story visually with isometric objects (people, servers, buildings, letters, locks, labels, arrows) across several steps, or wants an animated or interactive isometric diagram. For single static assets use isometric-asset; to check the result use isometric-verify.
---

# Isometric scene

Turn a short story ("the user sends a letter, it is locked on the way, the bank opens it") into a scene of 2-6 steps. Output is one HTML file that works offline from disk (fonts and player inlined, no module loading) and one SVG per step and theme. Plain Node 18+; the library is in `lib/` next to this file.

## Workflow

1. **Plan the story** in 2-6 steps. Each step: a short title (≤ 6 words) and one or two caption sentences. Decide what appears, disappears or moves on each step.
2. **Lay out the stage.** Place the objects once for the whole scene; steps only show, hide or move things. Read `references/scenes.md` for layout recipes and the item rules. The object factories and options are in `lib/` and documented in `references/api.md` (same as the isometric-asset skill).
3. **Write the scene spec** (an ES module, e.g. `./iso/scene.mjs`):

   ```js
   export default (kit) => ({
     title: "A request reaches the server",
     sceneOptions: { padding: [36, 28, 28, 28], grid: true, background: true },
     steps: [
       { title: "The user asks", text: "The user writes a request for a page." },
       { title: "The request travels", text: "The request crosses the network and reaches the server." },
       { title: "The server answers", text: "The server finds the page and sends it back to the user." },
     ],
     items() {
       const user = kit.character({ preset: "user", x: 0, y: 150, id: "user" });
       const rack = kit.serverRack({ x: 130, y: 40, id: "server" });
       return [
         user, rack,
         kit.arrow({ from: [0, 150, 30], to: [149, 74, 50], lift: 10, flow: true, steps: [2], id: "ask" }),
         kit.arrow({ from: [149, 74, 50], to: [0, 150, 30], lift: 10, flow: true, tone: "teal-top", steps: [3], id: "answer" }),
         { ...kit.packet({ x: 26, y: 150, z: 24, s: 14 }), layer: "overlay", track: { 2: [109, -93, 72], 3: [0, 0, 0] }, id: "packet" },
         kit.pill({ at: [0, 150, 0], offset: [0, 26], text: "user", icon: "user" }),
         kit.pill({ at: [168, 74, 0], offset: [0, 22], text: "server", icon: "server" }),
       ];
     },
   });
   ```

4. **Build:**

   ```bash
   node <skill>/scripts/build-scene.mjs ./iso/scene.mjs --out ./iso/out
   ```

   Options: `--name scene` (file prefix), `--lang en`, `--labels '{"prev":"← Trước","next":"Sau →","step":"Bước"}'` (translate the buttons and the "Step n / N" counter), `--theme auto|light|dark` (auto follows the system).
   The script validates the spec first (steps in range, every step shows something) and exits 1 with a list of problems.
   Output: `scene.html`, `scene.step<N>.light.svg`, `scene.step<N>.dark.svg`.
   Try the built-in example: `--example secure-message`.

5. **Verify.** Run the isometric-verify skill on `scene.html`. It clicks through every step in both themes, checks motion and occlusion, and saves a screenshot per step. Look at the screenshots, fix the layout, rebuild.

`<skill>` is the folder that holds this SKILL.md.

## Mixing new and existing assets

A scene spec can define its own factories (drawn with the isometric-asset workflow) next to the built-in ones:

```js
export default (kit) => {
  function cloud(o = {}) { /* { kind, id, box, shadow?, render(ctx) } as in the asset skill */ }
  return {
    title: "…", steps: [/* … */],
    items() { return [kit.character({ preset: "user", x: 0, y: 150 }), cloud({ x: 140, y: 20, id: "cloud" }), /* … */]; },
  };
};
```

If the assets already live in an asset spec file, import its factories in the scene spec with a relative `import` and pass `kit` along, or copy them in.

## Rules that keep scenes readable

- One idea per step. Show new things on the step they matter; keep the cast (people, servers, buildings) on stage for every step.
- Moving things (`track`) must be **overlay** items (`layer: "overlay"`) so they are not re-sorted mid-flight; a floating object should also have `shadow: false` or `z > 0`.
- Labels: 1-3 words. Under objects use `offset: [0, 22..26]`; speech bubbles above a figurine use `at: figure.head, offset: [0, -16]` with `steps` limited to the step that says it.
- Keep 40+ world units between objects so their labels do not collide.
- Captions explain *why*, labels name *what*.
- Motion is CSS only and stops under `prefers-reduced-motion`; never add JS animation loops.

## Embedding in an existing page instead of the standalone HTML

In a browser module: `import { mountStepScene } from "<path>/lib/index.js"; mountStepScene(element, sceneDef, { labels })`. It injects its stylesheet once and returns `{ go(n), next(), prev(), step, destroy() }`.
