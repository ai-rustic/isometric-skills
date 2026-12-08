---
name: isometric-asset
description: Draw NEW isometric SVG assets of any object (a laptop, a database, a cloud, a router, a phone, a truck...) in one consistent explainer style - rounded solids with thin dark outlines, pastel colours by role, soft ground shadows, cream paper, light and dark themes. Use when the user asks for an isometric icon, illustration, diagram object or asset, or wants several objects that look like one family. Gives the style guide with exact numbers, the drawing primitives (projection, rounded box, cylinder, prism, faces, depth order, themes), a step-by-step drawing workflow, worked examples and a render script. Check results with isometric-verify; build multi-step scenes with isometric-scene.
---

# Isometric asset

This skill teaches the **process** for drawing a new isometric object in a fixed house style, and gives you the pens to do it. Everything runs on plain Node 18+; the drawing library is in `lib/` next to this file (no dependencies). `<skill>` below means the folder that holds this SKILL.md.

## Read first

1. `references/style-guide.md` — angle, outlines, colours by role, corner radii, shadows, scale ladder, labels. Concrete numbers; follow them.
2. `references/workflow.md` — the six steps for a new asset: break into primitives → sizes → colours → face details → write the factory → render and check.
3. `references/worked-examples.md` — the existing assets (rack, bank, figurine, envelope, padlock, label, arrow) explained as answers to those six steps.
4. `references/api.md` — every function and option. `references/custom-items.md` — the item contract in detail.

## Workflow (short form)

1. **Decompose** the object into 2-6 primitives and write the list down (part → primitive → size). Example: *laptop* = thin base slab + screen tilted back (a `prism`) + keyboard drawn on the base's top face.
2. **Size** it from the scale ladder against the figurine (base radius 13, height 50).
3. **Colour** by role: one main material, `panel` for dark insets, at most one accent.
4. **Detail** the faces with `onFace` (front first, then top, side sparingly) or `onPlane` for tilted faces.
5. **Write a factory** in a spec file, starting from `templates/new-asset.mjs`:

   ```js
   export default (kit) => {
     function laptop(o = {}) { /* returns { kind, id, box, shadow(ctx), render(ctx) } */ }
     return { laptop: () => laptop(), "laptop-with-user": () => [laptop({ x: 40 }), kit.character({ x: 0, y: 60 })] };
   };
   ```

   Do not import the library from the spec; use the `kit` argument.
6. **Render and check**, then fix and repeat until every check passes and the sheet looks like one family:

   ```bash
   node <skill>/scripts/render.mjs ./iso/new-assets.mjs --reference default --out ./iso/out
   node <isometric-verify skill>/scripts/verify.mjs ./iso/out/index.html --out ./iso/shots
   ```

   `--reference default` puts existing assets (figurine, rack, bank, padlock) on the same sheet for comparison. **Open the screenshots** and compare: same line weight, same angle, same pastel saturation, right size next to the figurine, readable in dark.

## render.mjs

```bash
node <skill>/scripts/render.mjs <spec.mjs> [--out dir] [--only a,b] [--reference a,b|default] [--padding 20] [--background] [--grid] [--embed-font]
node <skill>/scripts/render.mjs --list                 # names of built-in assets
node <skill>/scripts/render.mjs --catalog --out dir    # export every built-in asset
```

Output: `<name>.light.svg`, `<name>.dark.svg` (fixed colours, drop into any page or document) and `index.html` (every asset on light and dark paper). Prints a JSON summary; exits 1 if an asset produces broken SVG. `--embed-font` inlines JetBrains Mono (~135 KB) into each SVG.

## Hard rules

- Project every point with `ctx.P(x, y, z)` or draw flat details with `onFace` / `onPlane`. No hand-made 2D shapes for solids, no `rotate`/`skew`.
- Colours through tokens only (`material: "blue"`, `ctx.paint({ fill: "panel-left", stroke: "ink" })`). No hex.
- `box` encloses everything the item draws; draw parts back to front inside `render`.
- Ground objects get a `shadow`; floating ones do not.
- Reuse before you draw: `block`, `pillar`, `pedestal`, catalog assets and composition often suffice.

## Using the result

- Static `*.light.svg` / `*.dark.svg` work anywhere.
- For a page that switches theme, render without a theme (`kit.toSVG(items)`) and add `kit.themeCSS()` once; set `data-iso-theme="dark"` on a parent. See `references/api.md#live-theme`.
- To use the new assets in a step-by-step scene, put the factories in the scene spec and follow the isometric-scene skill.
