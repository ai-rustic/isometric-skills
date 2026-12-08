# Isometric kit API

Everything below is on the `kit` object that specs receive (it is `lib/index.js`). Every factory returns a **scene item**; pass one item or a list of items to `kit.toSVG(items, opts)` or return them from a spec.

## Coordinates

- 30° isometric projection. `+x` runs down-right on screen, `+y` runs down-left, `+z` goes up.
- A box is placed by its **back corner** `x, y, z` (the corner farthest from the viewer) and its size `w` (along x), `d` (along y), `h` (up).
- Round things (`pillar`, `character`) are placed by the **centre** of their foot.
- Visible faces: top, left (`+y` side, the front) and right (`+x` side).
- One world unit ≈ one screen pixel. Screen position of a world point: `kit.project(x, y, z)` → `[sx, sy]` (origin-relative).
- Two objects side by side on screen: change `x` and `y` in opposite directions (e.g. `x + 60, y - 60`). Moving "toward the viewer" is `+x` and `+y` together.

## Shared options

All factories accept `id` (string, becomes `data-iso-item`, handy for tests and scenes) and `attrs` (raw extra attributes on the item group). For scenes, any item may carry `steps` and `track` (see the isometric-scene skill); for factories that do not take them as options, spread: `{ ...kit.bank(), steps: [2] }`.

## Building blocks

| Factory | What | Options (defaults) |
|---|---|---|
| `block(o)` | rounded box | `x y z` (0), `w d h` (40 40 24), `r` corner radius (4), `material` ("stone"), `shadow` (true on the ground) |
| `pillar(o)` | upright cylinder | `x y` centre (0), `z` (0), `r` (12), `h` (48), `material` ("stone"), `shadow` |
| `pedestal(o)` | two-tier plinth | `x y` back corner, `w d` (56 56), `h` (14), `round` (false), `material` ("stone"). Returned item has `.top` = world point at the centre of its top, to stand things on. |

## Catalog assets

| Factory | What | Options (defaults) |
|---|---|---|
| `serverRack(o)` | tall cabinet, drive bays on the front, vents on the side | `x y`, `w d h` (38 34 84), `units` (5), `material` ("metal"), `light` status-light token ("green-top") |
| `bank(o)` | columned building with a gable roof and emblem — use as any "institution / building" | `x y`, `w d` (104 78), `material` ("stone"), `emblem` token ("yellow-top"), `sign` ("BANK") |
| `character(o)` | figurine on a round base | `x y` centre, `preset` "user" \| "listener" \| "attacker" \| "clerk", `body` / `base` materials, `accessory` "hair" \| "headphones" \| "hood" \| "none", `hair` token. Item has `.head` = world point above the head. |
| `envelope(o)` | standing letter | `x y z`, `w h` (26 18), `material` ("paperwhite"), `text` (on the front), `seal` (false), `scrambled` (noise instead of flap), `shadow` |
| `packet(o)` | small taped box | `x y z`, `s` edge (18), `material` ("yellow") |
| `padlock(o)` | padlock | `x y z`, `scale` (1), `locked` (true), `material` ("yellow") |
| `pill(o)` | upright label with icon (overlay, always on top) | `at` world `[x,y,z]` anchor, `text`, `icon` name, `tone` "label" \| "yellow" \| "green" \| "purple" \| "teal" \| "red" \| "blue", `offset` screen `[dx,dy]` of the pill centre |
| `arrow(o)` | dashed arrow between world points | `from`, `to` world `[x,y,z]`, `lift` arch height (0), `gap` px trimmed at each end (14), `tone` stroke token ("ink"), `flow` animated dashes, `layer` "ground" \| "overlay" |

Named examples used by `render.mjs --catalog`: `kit.CATALOG` (name → function). `kit.assetSVG(name, opts)` renders one.

## Materials and colour tokens

Materials: `stone`, `metal`, `panel`, `paperwhite`, `yellow`, `green`, `purple`, `teal`, `red`, `blue`, `skin`, `hair`, `charcoal`, `plum`. Each gives three tokens: `<material>-top`, `-left` (a little darker), `-right` (darker still). Use a material name for `material` options and a token (e.g. `"yellow-top"`) for colour options.

Base tokens: `paper`, `card`, `ink` (outlines and text), `ink-soft`, `grid`, `shadow`, `label`.

Static exports resolve tokens to hex per theme (`theme: "light" | "dark"`). Live SVGs (no theme) use CSS variables `--iso-<token>` with light fallbacks.

## Icons (for `pill`)

`user`, `server`, `bank`, `lock`, `unlock`, `mail`, `eye`, `hood`, `key`, `check`, `noise`, `warn`, `packet`, `signal`.

## toSVG / buildScene options

`kit.toSVG(items, opts)` returns an SVG string; `kit.buildScene(items, opts)` returns `{ svg, width, height, ctx, order }`.

| Option | Meaning |
|---|---|
| `theme` | `"light"` \| `"dark"` fixed colours; omit for CSS variables |
| `padding` | frame margin px, number or `[top, right, bottom, left]` (24) |
| `grid` / `gridStep` | faint isometric floor grid / its cell size (24) |
| `background` | fill the frame with the paper colour |
| `title` | accessible name (`<title>` and `aria-label`) |
| `idPrefix` | prefix for ids; keep unique when several SVGs share a page |
| `size` | force `[width, height]`, content centred |

The frame is fitted automatically around every item, so nothing is cut off.

## Live theme

```js
const svg = kit.toSVG(items);                       // CSS variables
document.head.insertAdjacentHTML("beforeend", `<style>${kit.themeCSS()}</style>`);
container.innerHTML = svg;                          // light by default
container.dataset.isoTheme = "dark";                // switch, no re-render
```

Labels use `'JetBrains Mono', ui-monospace, monospace`. The font files (SIL OFL) are in `lib/fonts/`; `lib/node/fonts.js` returns them as inline `@font-face` CSS.

## Lower-level drawing

For new items (see `workflow.md` and `custom-items.md`):

| Function | Draws |
|---|---|
| `kit.roundedBox(ctx, { x, y, z, w, d, h, r, material, top?, left?, right?, edge?, sw? })` | box with rounded vertical edges and a rounded top |
| `kit.cylinder(ctx, { cx, cy, z, r, h, material })` | upright cylinder (`h: 0` gives a flat disc) |
| `kit.prism(ctx, { pts, dir, material, shades? })` | flat convex polygon `pts` (world points) pushed along `dir`: tilted panels, wedges, ramps |
| `kit.polyhedron(ctx, { faces: [{ pts, material?, shade? }], material })` | any convex solid; faces turned away are skipped, shades come from normals |
| `kit.boxFaces(x, y, z, w, d, h)` | the six faces of a sharp box, for `polyhedron` |
| `kit.sphere(ctx, { cx, cy, cz, r, fill, shine? })` | sphere (a circle of radius `r × 1.22` on screen) |
| `kit.groundShadow(ctx, { x, y, w, d, r?, grow?, round?, opacity? })` | the soft ground shadow |
| `kit.onFace(ctx, "top" \| "left" \| "right", x, y, z, svg)` | maps a flat fragment onto a box face (see workflow step 4 for origins) |
| `kit.onPlane(ctx, origin, u, v, svg)` | maps a flat fragment onto any plane: `u`, `v` = world unit vectors of local +x, +y |
| `kit.icon(ctx, name, x, y, size)` | a line icon |
| `ctx.P(x, y, z)` | screen point of a world point |
| `ctx.paint({ fill, stroke, sw, opacity, dash })` | paint attributes for colour tokens |
| `ctx.mat(material, "top" \| "left" \| "right")` | one face colour of a material |

