# Trial run: a fresh agent session with only the skills

Date: 08/12/2026. Goal: show that the skills teach the process well enough for an agent that has never seen the source project to draw **new** assets in the same style.

## Setup

- An empty project folder with only the three skill folders copied into `.claude/skills/`. No source repository, no examples, no tests.
- One headless Claude Code session (`claude -p`), Node 22, Google Chrome.
- The session wrote everything under `./iso/`. The final files are kept in `examples/new-assets/`.

## Prompt given to the session

```text
Use only the isometric skills installed in this project (.claude/skills). Do not look at any folder outside this project directory.

Draw three NEW isometric assets in the house style of the skills: a laptop, a database (a stack of disks), and a cloud. Put the factories in ./iso/new-assets.mjs and render them with the existing assets beside them for comparison. Then build one step-by-step scene (3 steps) in ./iso/scene.mjs that mixes your new assets with existing ones: a user works on the laptop, the data is sent up to the cloud, and the cloud stores it in the database. Run the verify skill on the asset sheet and on the scene, look at the screenshots, and fix problems until every check passes and the new assets look like the same family as the old ones.

At the end, write ./iso/REPORT.md with: the decomposition you chose for each new asset, how many render-and-verify rounds you needed and what you fixed in each round, and the paths of the final screenshots.
```

## Result

- 3 new assets (laptop, database, cloud) and a 3-step scene that mixes them with the figurine, a desk block, a packet, labels and arrows.
- Final verify run: 196 checks passed, 0 failed (asset sheet with reference assets, scene page in light and dark, every static SVG).
- Fix rounds: **asset sheet 5 rounds** (laptop and database right in round 1; the cloud needed 4 more), **scene 3 rounds**.

![New assets next to the reference assets](images/new-assets-comparison.png)

| Scene, light (step 3) | Scene, dark (step 2) |
|---|---|
| ![](images/new-scene-light.png) | ![](images/new-scene-dark.png) |

## What the skills learned from the trial

- Clouds and other soft shapes: spread the puffs along the screen-horizontal direction. Added to the workflow (step 1).
- Copied skill folders printed a Node "module type" warning. Fixed: `lib/` now carries its own `package.json`.
- verify reported a missing font on pages that only use regular-weight text. Fixed: it now loads the font before checking.

## The session's own report (abridged)

## Decomposition of each new asset

All sizes are in world units. Colours are tokens only: no hex values and no rotate or skew transforms.

### Laptop (device class, 44 × 30 footprint, about 31 high)

| Part | Primitive | Size / colour |
|---|---|---|
| Base | `roundedBox` | 44 × 30 × 3, r 2, `metal` |
| Keyboard and trackpad | flat detail on the base top (`onFace "top"`) | `panel-left` inset with 3 dashed `metal-top` key rows; trackpad `metal-left` |
| Lid | `prism` (a 40 × 28 slab, 2 thick) | Hinged at the back edge and tilted back 15°, `metal` |
| Screen | flat detail on the tilted lid face (`onPlane`) | `panel-left` inset with code lines in `teal-top` (the one accent: the user's colour) |

Draw order is base, then keyboard, then lid, so the lid covers the back of the deck. The box grows backwards to enclose the tilted lid. The laptop takes `z` so it can stand on a desk, and it casts a shadow only when it stands on the ground.

### Database: a stack of disks (device class, r 20, 39 high, placed by the centre of its foot)

| Part | Primitive | Size / colour |
|---|---|---|
| 3 disks | `cylinder` × 3 | r 20, h 11 each, `blue` (data role) |
| 2 spacers | `cylinder` × 2 | r 16, h 3, `panel`; they show as small dark notches at the silhouette between disks |
| Disk fronts | `onPlane` on the tangent plane at the point nearest the viewer (45°) | A hairline plus a status light per disk: `green-top`, top disk `yellow-top` (same rhythm as the server rack) |
| Top | `onFace "top"` | Platter ring hairline (0.4 opacity) and a hub dot |

It has a round ground shadow. Options: `disks`, `material`, `light`.

### Cloud (floating, about 74 wide on screen and 40 high, placed by the centre of its underside)

| Part | Primitive | Size / colour |
|---|---|---|
| Underside | `cylinder` | r 22, h 7, `blue`: a flat bottom band |
| 3 back puffs | `sphere` | r 11 / 15 / 11, `blue-top`, spread along the **screen-horizontal** direction (world (1, −1)); the biggest is in the middle and 8 higher, so the silhouette peaks there |
| 2 front puffs | `sphere` | r 11 and r 10, slightly in front and lower |

Only the big puff has the white shine arc, matching the figurine head. The cloud floats (default z 40) and has no ground shadow. The box is the union of the underside and every puff's bounding cube.

## Render-and-verify rounds

Each round rendered the files, ran the isometric-verify script, and inspected the screenshots (cropped and upscaled for the small assets).

### Asset sheet (`index.html` with the reference figurine, server rack, bank and padlock): 5 rounds

| Round | Checks | What I saw | What I changed |
|---|---|---|---|
| 1 | All PASS | Laptop and database matched the family. The cloud (pill-shaped slab plus 4 shiny spheres) read as **balls in a tray**: the slab top showed around the puffs and every puff had a shine. | Cloud: 6 tightly overlapping puffs, a smaller slab, and a shine on the top puff only. |
| 2 | All PASS | Better silhouette, but six full circles looked like **a pile of grapes**. The front-right puff hung over the slab edge. | Cloud: reduced to 4 puffs and grew the end puffs to cover the slab corners. |
| 3 | All PASS | Still a tray. **Root cause:** the slab and puffs ran along world x, which slants down-right on screen. A cloud reads as a cloud when it spreads left to right on screen. | Prototype (a prototype file): puffs along the screen-horizontal direction with 3 bases (drum, square slab, none). The drum base read best. |
| 4 | All PASS | With a narrow cluster on a tall drum (r 24, h 10), the cloud read as **a cupcake or a bowl**. | Went back to the wider prototype layout: 5 puffs at ±19 along the screen-horizontal direction, and a thinner drum (r 22, h 7). |
| 5 | All PASS | The cloud reads as a cloud at a glance in light and dark. Line weight, angle, pastel saturation, shadows and scale all match the reference assets. | None. This is the final version. |

The laptop and database passed every check from round 1 and looked right, so they did not change after round 1.

### Scene (`scene.html`, 3 steps, light and dark): 3 rounds

| Round | Checks | What I saw | What I changed |
|---|---|---|---|
| 1 | All 51 PASS | Step 2: the "uploading" pill covered the upload arrow, and the arrow ended inside the cloud's front puffs. Step 1: the data packet touched the laptop lid. | Moved "uploading" above the packet at the cloud. Pointed the arrow at the cloud's left side. Raised the packet. |
| 2 | All PASS | The upload arrow now stopped short of the cloud (its gap was too large), and the packet still touched the lid corner in dark mode. | Moved the arrow end point closer to the cloud and reduced its gap from 16 to 8. Raised the packet to 52 above the desk. |
| 3 | All PASS | The labels, arrows and packet are clear in every step and both themes. | None. This is the final version. |

### Final run

The final run verified the whole `iso/out/` folder together: the comparison sheet, the scene page and every static SVG. Result: **196 PASS, 0 FAIL**, exit code 0. The log is in the verify log.

The only remaining output is a `NOTE` (not a failure) on the comparison sheet: JetBrains Mono is not installed in headless Chrome, so the sheet's captions use a fallback monospace font. The scene page embeds the font, so its labels render in JetBrains Mono.

