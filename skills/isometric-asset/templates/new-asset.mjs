// Template for new isometric assets. Copy this file, rename the factory,
// follow references/workflow.md, then render it:
//   node <skill>/scripts/render.mjs new-asset.mjs --reference default --out out
//
// The default export receives the kit (the drawing library) and returns
// named assets. Do not import the library yourself.

export default (kit) => {
  /**
   * <What it is>. Parts: <part → primitive → size, one per line>.
   * Size class: <tiny | small | device | machine | building> (style-guide §6).
   * Colour role: <material and why> (style-guide §3).
   * @param {object} [o]
   * @param {number} [o.x] @param {number} [o.y] back corner on the ground
   * @param {string} [o.material]
   * @param {string} [o.id]
   */
  function thing(o = {}) {
    const x = o.x ?? 0, y = o.y ?? 0, z = o.z ?? 0;
    const w = 40, d = 30, h = 20;              // pick from the scale ladder
    const material = o.material ?? "metal";   // pick by role
    return {
      kind: "thing",
      id: o.id,
      // Must enclose EVERYTHING drawn below (parts that stick out too).
      box: { x, y, z, w, d, h },
      // Objects on the ground cast a shadow; floating ones do not.
      shadow: z > 0 ? undefined : (ctx) => kit.groundShadow(ctx, { x, y, w, d, r: 3 }),
      render(ctx) {
        let out = "";
        // 1. Solids, back to front.
        out += kit.roundedBox(ctx, { x, y, z, w, d, h, r: 3, material });
        // 2. Front-face details: origin = top-left of the front face, +y runs down.
        out += kit.onFace(ctx, "left", x, y + d, z + h,
          `<rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="1.5" ${ctx.paint({ fill: "panel-left", stroke: "ink", sw: 1 })}/>`);
        // 3. Top details: origin = back corner of the top.
        // out += kit.onFace(ctx, "top", x, y, z + h, `...`);
        // 4. Side details (sparingly): origin = (x + w, y + d, z + h).
        // out += kit.onFace(ctx, "right", x + w, y + d, z + h, `...`);
        return out;
      },
    };
  }

  return {
    thing: () => thing(),
    // A second variant or a small composition helps judge scale:
    "thing-with-user": () => [thing({ x: 40, y: 0 }), kit.character({ preset: "user", x: 0, y: 60 })],
  };
};
