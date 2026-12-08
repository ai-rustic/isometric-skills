import { roundedBox, cylinder, groundShadow } from "../core/shapes.js";

/**
 * Plain building blocks: a rounded block, a round pillar and a two-tier
 * pedestal. Use them to sketch any object that the catalog does not have.
 */

/**
 * A box with rounded vertical edges.
 * @param {object} [o]
 * @param {number} [o.x] @param {number} [o.y] @param {number} [o.z] back corner
 * @param {number} [o.w] @param {number} [o.d] @param {number} [o.h] size
 * @param {number} [o.r] corner radius
 * @param {string} [o.material] see MATERIALS
 * @param {boolean} [o.shadow] cast a ground shadow (default: when z = 0)
 * @param {string} [o.id]
 */
export function block(o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0, z = o.z ?? 0;
  const w = o.w ?? 40, d = o.d ?? 40, h = o.h ?? 24;
  const r = o.r ?? 4;
  const material = o.material ?? "stone";
  const cast = o.shadow ?? z === 0;
  return {
    kind: "block",
    id: o.id,
    attrs: o.attrs,
    steps: o.steps,
    track: o.track,
    box: { x, y, z, w, d, h },
    shadow: cast ? (ctx) => groundShadow(ctx, { x, y, w, d, r }) : undefined,
    render: (ctx) => roundedBox(ctx, { x, y, z, w, d, h, r, material }),
  };
}

/**
 * An upright round pillar (cylinder).
 * @param {object} [o]
 * @param {number} [o.x] @param {number} [o.y] centre of the foot
 * @param {number} [o.z] @param {number} [o.r] radius @param {number} [o.h] height
 * @param {string} [o.material]
 * @param {boolean} [o.shadow]
 * @param {string} [o.id]
 */
export function pillar(o = {}) {
  const cx = o.x ?? 0, cy = o.y ?? 0, z = o.z ?? 0;
  const r = o.r ?? 12, h = o.h ?? 48;
  const material = o.material ?? "stone";
  const cast = o.shadow ?? z === 0;
  return {
    kind: "pillar",
    id: o.id,
    attrs: o.attrs,
    steps: o.steps,
    track: o.track,
    box: { x: cx - r, y: cy - r, z, w: 2 * r, d: 2 * r, h },
    shadow: cast ? (ctx) => groundShadow(ctx, { x: cx - r, y: cy - r, w: 2 * r, d: 2 * r, round: true }) : undefined,
    render: (ctx) => cylinder(ctx, { cx, cy, z, r, h, material }),
  };
}

/**
 * A two-tier pedestal (a wide flat block with a smaller one on top), to put
 * something on show. `top` gives the world point at the centre of its top.
 * @param {object} [o]
 * @param {number} [o.x] @param {number} [o.y] back corner
 * @param {number} [o.w] @param {number} [o.d] footprint
 * @param {number} [o.h] total height
 * @param {boolean} [o.round] round tiers instead of square ones
 * @param {string} [o.material]
 * @param {string} [o.id]
 */
export function pedestal(o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0;
  const w = o.w ?? 56, d = o.d ?? 56, h = o.h ?? 14;
  const material = o.material ?? "stone";
  const h1 = h * 0.45, h2 = h - h1, inset = Math.min(w, d) * 0.12;
  const cx = x + w / 2, cy = y + d / 2;
  return {
    kind: "pedestal",
    id: o.id,
    attrs: o.attrs,
    steps: o.steps,
    top: [cx, cy, h],
    box: { x, y, z: 0, w, d, h },
    shadow: (ctx) => groundShadow(ctx, { x, y, w, d, r: 6, round: !!o.round }),
    render(ctx) {
      if (o.round) {
        const R = Math.min(w, d) / 2;
        return cylinder(ctx, { cx, cy, z: 0, r: R, h: h1, material }) +
          cylinder(ctx, { cx, cy, z: h1, r: R - inset, h: h2, material });
      }
      return roundedBox(ctx, { x, y, z: 0, w, d, h: h1, r: 6, material }) +
        roundedBox(ctx, { x: x + inset, y: y + inset, z: h1, w: w - 2 * inset, d: d - 2 * inset, h: h2, r: 4, material });
    },
  };
}
