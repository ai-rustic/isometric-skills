# Drawing a new asset, step by step

Follow these six steps for every new object ("draw a laptop", "draw a database", "draw a cloud"). Keep `style-guide.md` open; it has every number. `worked-examples.md` shows the same steps applied to the existing assets.

## Step 1 — Break the real object into primitives

Write the decomposition down before any code, as a short list: part → primitive → size.

Primitives (the "pens", all in `kit`):

| Primitive | Use for | Call |
|---|---|---|
| rounded box | anything boxy: cases, slabs, buildings, books | `roundedBox(ctx, { x, y, z, w, d, h, r, material })` |
| cylinder | discs, drums, columns, bases, cans, stacked disks | `cylinder(ctx, { cx, cy, z, r, h, material })` |
| prism | tilted panels (screens, signs), wedges, ramps, roofs | `prism(ctx, { pts: [4 world points], dir: [dx, dy, dz], material })` |
| polyhedron | any other convex solid given by its faces | `polyhedron(ctx, { faces: [{ pts }], material })` |
| sphere | heads, knobs, balls, cloud puffs (screen circle) | `sphere(ctx, { cx, cy, cz, r, fill })` |
| face detail | flat drawings on a box face | `onFace(ctx, "top" \| "left" \| "right", x, y, z, svg)` |
| plane detail | flat drawings on a tilted face | `onPlane(ctx, origin, u, v, svg)` |
| ready parts | composing whole objects | `block`, `pillar`, `pedestal`, catalog assets |

Rules for a good decomposition:

- 2 – 6 solid parts. Fewer is better; the style is simple, not realistic.
- Use the silhouette: what makes a laptop read as a laptop is a thin base plus a screen tilted back. Keyboard keys are detail, not solids.
- Details that do not stick out more than ~2 units are **drawn on a face**, not built as solids.
- Each part is convex. Split concave shapes (an L-shaped desk = two boxes).
- Soft, round shapes (clouds, bushes, smoke) are clusters of `sphere` puffs on a low flat `cylinder`. Spread the puffs along the **screen-horizontal** direction, world `(1, -1, 0)`, not along world x (which slants down-right and reads as "balls in a tray"). Biggest puff in the middle and higher; shine on that one only.
- Stacks (disks, books, floors) are repeated parts with a thin darker spacer between them; the rhythm reads as "layers".

Example: *Wi-Fi router* → body: rounded box 44 × 30 × 10, r 3, `metal`; two antennas: thin cylinders r 1.6, h 22 at the back corners, `charcoal`; front face: 4 status lights (circles r 1.6, `green-top`, last one `yellow-top`); top: vent lines.

## Step 2 — Choose sizes from the scale ladder

- Find the object's class in style-guide §6 (tiny / small / person / device / machine / building / ground).
- Compare with the figurine (base radius 13, height 50): would the real object be knee-high to a person? waist-high? taller?
- Pick round numbers. Thin parts are 2 – 4 units thick; corner radius from §4.

## Step 3 — Choose colours by role

- One main material by meaning (§3): network and data things `blue`, machines `metal`, buildings `stone`, attention `yellow`, the user's things `teal`, danger `red`.
- Dark insets (screens, keyboards, doors, bays) use `panel`.
- At most one accent: a status light, an emblem, a seal.
- Check the dark theme too: very dark materials (`panel`, `charcoal`) for large parts disappear on dark paper; use them for insets only.

## Step 4 — Add face details

- Front (left face) first: screens, doors, bays, labels. Then top: grilles, keys, logos. Side (right face) last: vents.
- Coordinates on a face are local: for `onFace(ctx, "left", x, y + d, z + h, svg)` the origin is the top-left corner of the front face, `+x` runs along the face, `+y` runs **down**. For `"top"` pass `(x, y, z + h)`; for `"right"` pass `(x + w, y + d, z + h)`.
- Inset 3 – 6 units from edges; repeat details evenly; rims 0.8 – 1 px `ink`, hairlines 0.8 px at 0.3 – 0.6 opacity.
- Text on faces: ≤ 6 characters, 3.5 – 7 units, weight 600 – 700.

## Step 5 — Write the asset as a factory

Copy `templates/new-asset.mjs` and keep its shape. A factory takes options and returns a **scene item**:

```js
function router(o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0;           // back corner on the ground
  const w = 44, d = 30, h = 10;
  return {
    kind: "router", id: o.id,
    box: { x, y, z: 0, w, d, h: h + 22 },     // encloses the antennas too
    shadow: (ctx) => kit.groundShadow(ctx, { x, y, w, d, r: 3 }),
    render(ctx) {
      let out = "";
      // Back parts first: antennas behind the body.
      out += kit.cylinder(ctx, { cx: x + 5, cy: y + 4, z: h, r: 1.6, h: 22, material: "charcoal" });
      out += kit.roundedBox(ctx, { x, y, z: 0, w, d, h, r: 3, material: "metal" });
      // ...front details with onFace(...)
      return out;
    },
  };
}
```

Rules:

- `box` must enclose **everything** you draw (antennas, handles, tilted screens). verify fails a drawing that leaves its box.
- Inside `render`, draw parts **back to front**: farther parts first (smaller `x + y`, lower `z`), so nearer parts cover them.
- Colours only through tokens (`material`, `ctx.paint({ fill: "panel-left", stroke: "ink", sw: 1 })`). No hex.
- Shadow in `shadow(ctx)` when the object stands on the ground; none when it floats.
- Accept `x`, `y` (and `z` if it can float), `id`, and the options a user would want to vary (`material`, a light colour, text). Spread `steps` and `track` only if it is meant for scenes.
- Expose useful anchor points (`top`, `head`, `port`) as world coordinates for labels and arrows.

## Step 6 — Render, check, fix, repeat

```bash
node <asset-skill>/scripts/render.mjs ./iso/new-assets.mjs --reference default --out ./iso/out
node <verify-skill>/scripts/verify.mjs ./iso/out --out ./iso/shots
```

1. Fix every `FAIL` line first (frame, box, palette, outline, shadow, angle, console).
2. **Open the screenshots** (`index-light.png`, `index-dark.png`) and compare each new asset with the reference assets beside it. Ask:
   - Does the outline weight match? Same 30° angle? Same pastel saturation?
   - Is the size right next to the figurine?
   - Does it read as the object at a glance, in 1 second, small?
   - Is anything lost in the dark theme?
3. Change one thing at a time, re-render, re-check. Usually 1 – 3 rounds.

Stop when every check passes and the comparison sheet looks like one family.
