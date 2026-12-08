---
name: isometric-verify
description: Check isometric SVG drawings and step scenes in headless Chrome and capture light and dark screenshots. Runs a style checklist (palette colours only, ink outlines, ground shadows, 30° projection, drawing inside its box) and detects console errors, drawings cut off by their frame, label text overflowing its pill, wrong occlusion (a nearer object drawn under a farther one), broken Back/Next/arrow-key step navigation, moving objects leaving the frame, motion that ignores prefers-reduced-motion, and a dark mode that does not change colours. Use in the fix-and-repeat loop after drawing assets with isometric-asset or scenes with isometric-scene, or whenever the user asks to test, screenshot or QA an isometric drawing or page.
---

# Isometric verify

Self-check for isometric drawings. Needs Node 22+ (built-in WebSocket) and Google Chrome or Chromium; no npm packages. Set `CHROME_PATH` if Chrome is in an unusual place.

## Run

```bash
node <skill>/scripts/verify.mjs ./iso/out/index.html ./iso/out/scene.html --out ./iso/shots
```

- Targets: `.html` pages, `.svg` files, or folders (every `.html` and `.svg` inside).
- `--out dir`: where screenshots and `report.json` go (default `./iso-verify`).
- `--self-test`: also prove the depth ordering of the bundled library pixel by pixel (renders a known scene in random input orders; the nearer object must own the overlap pixels).
- `--step-wait ms`: wait after each Next click (default 1100, longer than the glide).

Prints one `PASS` / `FAIL` line per check and exits 1 if any check fails. `<skill>` is the folder that holds this SKILL.md.

## What it checks

For every HTML page, once with `prefers-color-scheme: light` and once with `dark`:

| Check | Fails when |
|---|---|
| console is clean | any page error, console error or warning, failed request or HTTP ≥ 400 |
| nothing cut off | an item's drawn box crosses its SVG `viewBox` |
| label fits | pill text runs past the pill |
| back to front | two solids overlap on screen, their volumes do not intersect, and the nearer one comes first in the SVG (so it is hidden) |
| step navigation | step counter does not follow Next, Back, the Left arrow key or a step dot; Back not disabled on step 1; Next not disabled on the last step; a step shows none of its own items |
| moving items | a tracked item leaves the drawing on some step |
| reduced motion | transitions or animations still run under `prefers-reduced-motion: reduce` |
| dark mode | a page that uses the colour tokens shows the same colours in dark |
| inside its box | a solid draws more than 2.5 px outside its declared `box` (breaks depth order and framing) |
| style: palette | a fill or stroke is not a palette colour (hard-coded hex) |
| style: outlines | a coloured line thicker than 2 px has no `ink` line under it |
| style: shadows | an object standing on the ground casts no shadow |
| style: angle | a `rotate` or `skew` transform is used (breaks the 30° projection) |

A `NOTE` (not a failure) flags objects outside the usual scale range (any side < 3 or > 240 units). The style rules come from the style guide of the isometric-asset skill.

A `.svg` file is checked once (no theme switch, no steps).

## Screenshots

- `<page>-light.png`, `<page>-dark.png`: the whole page.
- `<page>-<theme>-step<N>.png`: the scene player on every step.
- `<file>.png` for each `.svg` target.

**Look at the screenshots** (open the PNGs) before you report success: the checks catch mechanical faults, not ugly layouts, overlapping labels or unclear stories. Attach the light and dark screenshots when you deliver.

## When a check fails

- *cut off*: the item's `box` is smaller than what it draws (custom item), or a label `offset` pushes it outside; enlarge the box or `padding`.
- *back to front*: a custom item's `box` does not match its drawing, or two objects intersect in space; move them apart or fix the box.
- *label fits*: shorten the text (the pill width assumes JetBrains Mono; long text in a fallback font can overflow).
- *moving items*: the item is not an overlay item or its `track` goes past the stage; check the offsets.
- *inside its box*: enlarge the `box` so it encloses antennas, handles, tilted screens.
- *style: palette*: replace hex colours with tokens (`material`, `ctx.paint({ fill: "panel-left" })`).
- *style: outlines*: draw the same path in `ink`, 3 px wider, just before the coloured one; or make the line ≤ 2 px.
- *style: shadows*: add `shadow: (ctx) => kit.groundShadow(ctx, { x, y, w, d })`.
- *style: angle*: draw with `ctx.P`, `onFace` or `onPlane` instead of rotating.
- *console*: read the message; most are typos in the spec or a missing asset name.
