# Scene reference

## Scene definition

```js
{
  title: "…",                           // accessible name of the drawing and page title
  steps: [{ title: "…", text: "…" }],   // 1-based in every other field
  sceneOptions: { padding, grid, background, gridStep },   // passed to buildScene
  items() { return [ /* scene items */ ]; },
}
```

`items()` is called once per build; return a fresh list each time.

## Per-item step fields

| Field | Effect |
|---|---|
| `steps: [2, 3]` | visible only on steps 2 and 3 (fades in and out). Omit to show on every step. |
| `track: { 2: [dx, dy, dz], 3: [dx, dy, dz] }` | world offset from the item's own position on that step; the item glides there. Steps not listed use `[0, 0, 0]`. |
| `bob: true` | gentle up-and-down float (CSS, off under reduced motion) |
| `layer: "overlay"` | draw on top of every solid. Use for floating or moving things. |

`pill` and `arrow` take `steps` as options. Most other factories do not: spread the item instead, e.g. `{ ...kit.envelope({ x, y, z: 40, shadow: false }), layer: "overlay", steps: [2] }`.

The frame is measured over every step's items and track positions, so all steps share one size and nothing is cut off when an item moves.

## A swapping object (changes look between steps)

To show "open letter → locked letter → unlocked letter" as one moving object, return a single overlay item whose `render(ctx)` draws different parts per step. `ctx.step` is the step number for static SVGs and `null` for the live page; in the live page wrap each part in `<g data-steps="…">`:

```js
function swapper(kit, at, looks /* { 1: [items], 2: [items] } */) {
  const part = (steps, items) => (ctx) => {
    if (ctx.step != null && !steps.includes(ctx.step)) return "";
    const body = items.map((it) => it.render(ctx)).join("");
    return ctx.step != null ? body : `<g data-steps="${steps.join(" ")}">${body}</g>`;
  };
  const parts = Object.entries(looks).map(([s, items]) => part([Number(s)], items));
  return { layer: "overlay", id: "swapper", box: { x: at[0], y: at[1], z: at[2], w: 28, d: 12, h: 32 }, render: (ctx) => parts.map((p) => p(ctx)).join("") };
}
```

The built-in example `kit.secureMessage` (see `lib/scenes/secure-message.js`) uses this pattern with a `track`, a `bob` and per-step speech bubbles; read it before writing a complex scene.

## Layout recipes

World layout on the ground plane (x down-right, y down-left). A left-to-right flow on screen means increasing x **and** decreasing y:

```
actor A  (0, 170)  →  middle box (120, 60)  →  destination (230, -20)
```

- Put the main actor bottom-left, the destination top-right, the middle in between.
- Put a watcher / attacker off the main line, e.g. at (-70, -10) (top-left), so its arrows do not cross the main ones.
- Arrows between objects: start and end at mid-height of each object (`z` ≈ 30-50) with `lift: 10` and `gap: 16-18`.
- Arrow points for a box at `{x, y, w, d, h}`: front-centre is `[x + w / 2, y + d, h / 2]`; top-centre is `[x + w / 2, y + d / 2, h]`.
- Labels under a box: `at: [x + w, y + d, 0], offset: [0, 22]` (the front corner).

## Translating the player

`--labels '{"prev":"← Trước","next":"Sau →","step":"Bước","of":"/"}'` with `--lang vi`. In code: `mountStepScene(el, def, { labels })` or `kit.standaloneSceneHTML(def, { labels, lang })`.

## Accessibility

The figure is keyboard focusable; Left/Right arrow keys change steps; the caption is an `aria-live` region; step dots have `aria-label`s and the current dot `aria-current="step"`. Keep step titles meaningful: they are the dot labels.
