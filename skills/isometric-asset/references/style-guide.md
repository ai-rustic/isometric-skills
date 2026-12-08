# Style guide

Every number below is what the library does by default. Stay inside these values and a new asset will sit next to the existing ones without looking foreign. `isometric-verify` checks the rules marked ✓.

## 1. Projection

- True isometric, 30°: a world step of 1 along x moves the screen point by `(cos 30°, sin 30°)` = `(0.866, 0.5)`; along y by `(-0.866, 0.5)`; along z by `(0, -1)`.
- `+x` runs down-right, `+y` runs down-left, `+z` goes up. The viewer looks from `(1, 1, 1)`, so the visible faces are **top**, **left** (the `+y` face, the "front") and **right** (the `+x` face).
- One world unit ≈ one screen pixel at 1× zoom.
- Always project with `ctx.P(x, y, z)` or draw flat details with `onFace(...)`. ✓ Never draw a solid with hand-made 2D coordinates or `rotate()`/`skew()` transforms: the angle drifts.

## 2. Outlines

| Element | Stroke | Width (px) | Opacity |
|---|---|---|---|
| Silhouette of a solid, top-face outline | `ink` | **1.4** (default) | 1 |
| Hard front edge (sharp corner, radius ≤ 3) | `ink` | 1.4 | 1 |
| Soft crease (rounded corner, radius > 3) | `ink` | 1.4 | 0.28 |
| Detail rims (bays, doors, screens, keys) | `ink` | 0.8 – 1.0 | 1 |
| Hairline details (vents, tiles, text lines) | `ink` | 0.8 – 0.9 | 0.3 – 0.6 |
| Wall seams between face colours | same as face fill | 0.6 | 1 |
| Pill label outline | `ink` | 1.6 | 1 |
| Dashed arrow | `ink` or a `-top` tone | 1.6, dash `5 5` | 1 |

- Outlines are `ink`. Thin coloured lines (≤ 2 px) are fine for cables, headbands, rims. ✓ A coloured line thicker than 2 px needs an `ink` line of the same path drawn just before it, 3 px wider (the "tube" technique, e.g. the padlock shackle: ink 6.4 under metal 3.4).
- Line joins and caps are round. Strokes do not scale with zoom (`vector-effect: non-scaling-stroke`, set by `ctx.paint`).
- Light theme ink `#1d1b18`; dark theme ink `#f1e7d8` (outlines turn cream on dark paper).

## 3. Colour

Colours are **tokens**, never raw hex in asset code. ✓ Static exports may contain only palette colours (plus white for highlights).

| Role | Material / token | Light top | Use for |
|---|---|---|---|
| Neutral structure | `stone` | `#efe8dd` | buildings, plinths, pedestals |
| Machines | `metal` | `#dcd8d1` | racks, devices, cases |
| Dark insets | `panel` | `#45413b` | screens, bays, doors, keyboards |
| Paper | `paperwhite` | `#fdf8ef` | letters, documents, labels on objects |
| Highlight / attention | `yellow` | `#f6cd82` | locks, keys, packets, "active" state |
| OK / success | `green` | `#c4e2a5` | status lights, "done", next button |
| Secondary actor / noise | `purple` | `#d3c7f0` | eavesdropper, encrypted data |
| Primary actor | `teal` | `#58b9ab` | the user, the main path |
| Danger / attacker | `red` | `#ec6b5b` | attacker, errors, seals |
| Network / cloud / data | `blue` | `#a9cbee` | clouds, databases, routers, wires |
| People | `skin`, `hair`, `charcoal`, `plum` | | figurines only |

Rules:

- One main material per object, at most one accent colour (status light, emblem, seal). Two objects that mean different things get different materials.
- **Face shading** (automatic from a material): light theme `left = mix(top, #3a2c1c, 10%)`, `right = mix(top, #3a2c1c, 20%)`; dark theme `top = mix(base, #1b1916, 38%)`, `left = mix(top, #000, 16%)`, `right = mix(top, #000, 30%)`. Light comes from the upper left: top brightest, left middle, right darkest. Use `polyhedron` (it picks the shade from each face normal) or pass `shade` per face. Never shade by hand.
- Paper `#f4ebe0` (dark `#1b1916`), card `#faf4ec` (dark `#24211d`), floor grid `#e4d7c6` (dark `#2f2a24`).

## 4. Corners

| Object size (smallest footprint side) | Vertical-edge radius `r` |
|---|---|
| ≤ 6 (thin plates, envelopes) | 1 |
| 7 – 20 (packets, small devices) | 2 |
| 21 – 40 (racks, cases, blocks) | 3 – 4 |
| > 40 (plinths, pedestals, bases) | 4 – 6 |

Tops of rounded boxes are rounded with the same radius. Cylinders and figurine bases are round already.

## 5. Shadows

- Every object standing on the ground (`z = 0`) casts a soft shadow ✓; floating objects (`z > 0`) do not.
- `groundShadow(ctx, { x, y, w, d })`: the footprint grown by **5** units (3 for objects under 20 units), shifted by **(+5, +3)** world units away from the light, fill `shadow` (`#5a4630` light, `#000` dark) at **16 %** opacity, Gaussian blur **3** px. Round footprints use `round: true`.
- Shadows go in the item's `shadow(ctx)` function, not in `render`, so they sit under every solid.

## 6. Scale

Sizes in world units (w × d × h). Keep a new object in proportion with its neighbours on this ladder. ✓ verify flags solids larger than 240 or smaller than 3 on any side.

| Class | Examples | Footprint | Height |
|---|---|---|---|
| Tiny token | key, coin, status light | 6 – 12 | 4 – 12 |
| Small item | packet 18³, envelope 26 × 3 × 18, padlock 18 × 10 × 15 (+ shackle 11) | 10 – 28 | 10 – 30 |
| Person | figurine: base radius 13, total height 50 | 26 | 50 |
| Device / furniture | desk device, router, laptop, kiosk | 30 – 60 | 6 – 60 |
| Machine | server rack 38 × 34 × 84 | 30 – 50 | 60 – 100 |
| Building | bank 104 × 78 × 76 | 80 – 140 | 60 – 110 |
| Ground feature | pedestal 56 × 56 × 14, platform | 50 – 140 | 6 – 20 |

The figurine is the reference: a device on a desk is about knee to waist high on it (15 – 30), a rack is ~1.7× its height, a building ~1.5× its height but much wider.

## 7. Text and labels

- Font: **JetBrains Mono** (`'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`), embedded by the scripts.
- Text **on a face**: written flat with `onFace`, size 3.5 – 7, weight 600 – 700, `ink`. Short (≤ 6 characters), e.g. `BANK`, `DB`.
- **Pill labels** float upright above everything: font 11.5 px, weight 600; height 22; horizontal padding 9; icon 12 px plus 5 gap; full radius (11); outline 1.6 `ink`; a solid `ink` drop of **2.5 px** under it at 90 % opacity. Fill `label` (neutral) or a material `-top` tone for meaning (`yellow` attention, `green` success, `purple` noise, `red` danger, `teal` user, `blue` data).
- Label text: 1 – 3 words, lowercase unless a name. Place under an object at its front corner with `offset: [0, 22..26]`, or above a figurine head with `offset: [0, -16]`.

## 8. Icons

Line icons in a 16 × 16 box, stroke 1.35 `ink`, round caps; filled parts in `ink`. Add new icons to `ICONS` in the same style (2 – 6 short paths, no fills except tiny dots).

## 9. Composition

- Details live on the **left (front) face** first, the top second, the right (side) face last and sparsely (vents, one emblem).
- Inset details 3 – 6 units from face edges. Repeat details evenly (bays, columns, keys, vents) — rhythm is part of the look.
- No gradients, no textures, no drop shadows other than the ground shadow and the pill drop. Highlights only as a thin white arc at 55 % opacity on spheres.
- Leave 40+ units between objects in a scene.
