# Worked examples

The built-in assets, explained as answers to the six workflow steps. Read the one closest to your object, then open its source in `lib/assets/` for the full code. These are study material: the goal is new assets in the same style.

## Server rack (`lib/assets/server-rack.js`) — a machine

1. **Parts:** one rounded box. Everything else (bays, lights, vents, grille) is flat detail, because none of it sticks out.
2. **Size:** 38 × 34 × 84. A machine is taller than a person (figurine 50): 84 ≈ 1.7×. Footprint slightly deeper than a figurine base so it reads as a cabinet, not a pole.
3. **Colour:** `metal` body (machines), `panel` front inset (dark insets), status lights `green-top` with every third `yellow-top` (one accent colour family, a rhythm that reads as "activity").
4. **Details:** front face = dark panel inset 4 from the sides, then `units` (5) bays evenly spaced, each with a hairline and a light — repetition is the look. Side face = 6 vent lines at 0.45 opacity. Top = 4 grille lines at 0.4 opacity.
5. **Code shape:** box `{x, y, 0, w, d, h}`, radius 3 (§4: 21 – 40 → 3 – 4), `groundShadow` with r 3. Options `units`, `material`, `light` because a user may want fewer bays or a different status.

## Bank (`lib/assets/bank.js`) — a building

1. **Parts:** plinth (rounded box h 7) → step (h 6, inset 4) → hall (box, inset 15, h 34) → ring of columns (cylinders r 3.4) → entablature (box h 9) → gable roof (`polyhedron`, 5 faces). Six parts, bottom to top.
2. **Size:** 104 × 78 × 76 — a building is wider than tall and ~1.5× a figurine's height.
3. **Colour:** all `stone` (neutral structure); the hall walls use the darker `-right` shade on both faces so the hall reads as "inside, in shadow" behind the columns. One accent: the emblem `yellow-top`. Door `panel-left`.
4. **Details:** door on the hall front, `BANK` written on the entablature front (size 7, weight 700, letter-spacing 1.6), tile hairlines down the front roof slope (0.3 opacity), emblem circle on the gable end (right face).
5. **Code shape:** columns are sorted by `x + y` before drawing so nearer columns cover farther ones; the roof faces are given explicit `shade` so the front slope reads as `top` light. Box height = roof ridge, so the frame never cuts the roof.

**Lesson:** a complex object is a stack of simple boxes, drawn bottom-up and back-to-front.

## Figurine (`lib/assets/character.js`) — a person

1. **Parts:** base disc (cylinder r 13, h 5) → two legs (cylinders) → body (rounded box) → arms (cylinders) → head (sphere r 7.2). Hair, headphones or hood are flat shapes on the head circle.
2. **Size:** base radius 13, total height ≈ 50. This is the **reference scale** for every other object.
3. **Colour:** base and body share the role colour (`teal` user, `purple` listener, `red` base + `charcoal` body for the attacker, `yellow` clerk). Legs `charcoal`, head `skin`. The role colour carries the meaning.
4. **Details:** two dot eyes and a small smile on the head; the attacker has red eyes in a dark hood.
5. **Code shape:** `preset` merges with options, so callers can override one field. The item exposes `head` — the world point above the head — for speech-bubble labels.

## Envelope (`lib/assets/message.js`) — a small, thin item

1. **Parts:** one rounded box 26 × 3 × 18 (thin: d 3), radius 1 (§4: ≤ 6 → 1).
2. **Colour:** `paperwhite`; wax seal `red-top` as the one accent.
3. **Details:** the flap as two ink lines from the top corners to the middle; a short text line; `scrambled: true` swaps the flap for three rows of noise characters — same object, a different state.
4. **Code shape:** `shadow: false` when floating (in scenes the letter flies), and no shadow when `z > 0`.

**Lesson:** states of the same object (open / sealed / scrambled) are options, not new assets.

## Padlock (`message.js`) — a part that sticks out

1. **Parts:** body (rounded box 18 × 10 × 15, r 3) + two socket holes on the top face + shackle (a round bar that stands on the body's middle line).
2. **Trick:** draw the body first, then the holes, then the shackle, so the top face never hides the shackle's legs. The shackle is one closed outline around its centre line, filled `metal-top` with an `ink` stroke. Its thickness is a world size (bar radius 1.5), so it scales with the object.
3. **Open state:** lift the shackle by 5 and swing it 45° round the leg that stays in. The other leg hangs free, so the open lock does not look like a locked one with a tall shackle.
4. **Box:** the height includes the shackle (+13.2) and the open lift (+5), so depth order and framing stay right in both states.
5. **Options:** `locked`, `scale` (scenes shrink it to 0.72 to sit on an envelope).

## Pill label (`lib/assets/annotations.js`) — an overlay

- Not a solid: `layer: "overlay"`, so it is always on top, and a `bounds(ctx)` instead of a `box`.
- Width from the text: `2 × 9 + 17 (icon) + chars × 6.9` (JetBrains Mono advance 0.6 × 11.5).
- Two rounded rects: the `ink` drop 2.5 px lower, then the face with a 1.6 `ink` outline. Fill by meaning (§7).
- Anchored to a world point (`at`) plus a screen offset, so it stays upright and readable.

## Dashed arrow (`annotations.js`) — a connection

- `layer: "ground"` by default (drawn under solids, over shadows); a quadratic curve between two world points lifted by `lift × 2` at the middle, trimmed by `gap` px at both ends so it never touches the objects.
- Stroke 1.6, dash `5 5`, an arrow head 9 × 4.5. `flow: true` animates the dashes (stops under reduced motion).

## Composition examples (`examples/assets.mjs` in the repository, or write your own)

- *Vault* = pedestal + padlock on its `top` + a label: compose before you draw from scratch.
- *Kiosk* = one rounded box + a screen drawn on the front face: the smallest possible custom asset.
