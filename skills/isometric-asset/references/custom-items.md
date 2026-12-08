# Writing a custom item

Prefer composing `block`, `pillar`, `pedestal` and catalog assets. Write a custom item only for a shape they cannot make.

## The item contract

```js
// A solid (sorted by depth with the others):
{
  kind: "kiosk",                      // css class iso-kiosk on the group
  id: "kiosk-1",                      // optional
  box: { x, y, z, w, d, h },          // world bounding volume: used for depth order and framing
  shadow: (ctx) => kit.groundShadow(ctx, { x, y, w, d }),   // optional
  render: (ctx) => "<path …/>…",      // returns an SVG fragment string
}

// A ground item (drawn under every solid) or an overlay item (on top of all):
{ layer: "ground" | "overlay", bounds: (ctx) => [x0, y0, x1, y1], render: (ctx) => "…" }
```

Rules:

- `box` must enclose everything the item draws. A box that is too small breaks the depth order and lets the frame cut the drawing.
- Draw with the context only: `ctx.P(x, y, z)` gives screen `[sx, sy]`; `ctx.paint({ fill, stroke, sw, opacity, dash })` gives paint attributes for colour tokens; `ctx.mat("yellow", "left")` gives one material face colour.
- Never write hex colours or `fill="..."` by hand; use tokens through `ctx.paint` so both themes work.
- Draw faces back to front inside the item. Outline with `stroke: "ink"`.
- Text and details on a face: `kit.onFace(ctx, "left", x, y + d, z + h, fragment)` maps a flat 2D fragment onto the left face; its origin is the face's top-left corner, units are world units. Use `"right"` with origin `(x + w, y + d, z + h)` and `"top"` with origin `(x, y, z + h)`.

## Example: a kiosk with a screen

```js
export default (kit) => {
  function kiosk({ x = 0, y = 0, id } = {}) {
    const w = 30, d = 24, h = 56;
    return {
      kind: "kiosk", id,
      box: { x, y, z: 0, w, d, h },
      shadow: (ctx) => kit.groundShadow(ctx, { x, y, w, d }),
      render(ctx) {
        let out = kit.roundedBox(ctx, { x, y, z: 0, w, d, h, r: 3, material: "blue" });
        out += kit.onFace(ctx, "left", x, y + d, h,
          `<rect x="5" y="8" width="${w - 10}" height="18" rx="2" ${ctx.paint({ fill: "panel-left", stroke: "ink", sw: 1 })}/>`);
        return out;
      },
    };
  }
  return { kiosk: () => kiosk(), "two-kiosks": () => [kiosk({ id: "a" }), kiosk({ x: 50, y: -10, id: "b" })] };
};
```

After rendering, run the isometric-verify skill: it checks that nearer solids are drawn over farther ones and that nothing is cut off.
