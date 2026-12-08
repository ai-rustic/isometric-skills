import { roundedBox, onFace, groundShadow } from "../core/shapes.js";

/**
 * A server rack: a tall cabinet with drive bays on its front (left) face,
 * status lights and vents on its side.
 * @param {object} [o]
 * @param {number} [o.x] @param {number} [o.y] world position of the back corner
 * @param {number} [o.w] @param {number} [o.d] @param {number} [o.h] size
 * @param {number} [o.units] number of drive bays
 * @param {string} [o.material] cabinet material
 * @param {string} [o.light] colour token of the status lights
 * @param {string} [o.id]
 */
export function serverRack(o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0;
  const w = o.w ?? 38, d = o.d ?? 34, h = o.h ?? 84;
  const units = o.units ?? 5;
  const material = o.material ?? "metal";
  const light = o.light ?? "green-top";
  return {
    kind: "server-rack",
    id: o.id,
    attrs: o.attrs,
    box: { x, y, z: 0, w, d, h },
    shadow: (ctx) => groundShadow(ctx, { x, y, w, d, r: 3 }),
    render(ctx) {
      let out = roundedBox(ctx, { x, y, z: 0, w, d, h, r: 3, material });
      // Front face: dark panel with drive bays.
      const inset = 4, top = 6, bayH = (h - top - 8) / units;
      let front = `<rect x="${inset}" y="${top}" width="${w - inset * 2}" height="${h - top - 5}" rx="2" ${ctx.paint({ fill: "panel-left", stroke: "ink", sw: 1 })}/>`;
      for (let i = 0; i < units; i++) {
        const by = top + 2 + i * bayH;
        front += `<rect x="${inset + 2.5}" y="${by}" width="${w - inset * 2 - 5}" height="${bayH - 2.5}" rx="1.2" ${ctx.paint({ fill: "metal-left", stroke: "ink", sw: 0.8 })}/>`;
        front += `<path d="M${inset + 6} ${by + bayH / 2 - 1.2}h${w * 0.38}" ${ctx.paint({ stroke: "ink", sw: 0.8, opacity: 0.55 })}/>`;
        front += `<circle cx="${w - inset - 7}" cy="${by + bayH / 2 - 1.2}" r="1.6" ${ctx.paint({ fill: i % 3 === 2 ? "yellow-top" : light, stroke: "ink", sw: 0.6 })}/>`;
      }
      out += onFace(ctx, "left", x, y + d, h, front);
      // Side face: vents.
      let side = "";
      for (let i = 0; i < 6; i++) side += `<path d="M${d * 0.25} ${16 + i * 5}h${d * 0.5}" ${ctx.paint({ stroke: "ink", sw: 0.9, opacity: 0.45 })}/>`;
      out += onFace(ctx, "right", x + w, y + d, h, side);
      // Top: a grille.
      let lid = "";
      for (let i = 0; i < 4; i++) lid += `<path d="M${w * 0.25} ${d * 0.3 + i * 4}h${w * 0.5}" ${ctx.paint({ stroke: "ink", sw: 0.8, opacity: 0.4 })}/>`;
      out += onFace(ctx, "top", x, y, h, lid);
      return out;
    },
  };
}
