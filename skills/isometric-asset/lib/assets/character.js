import { roundedBox, cylinder, sphere, sphereRadius, groundShadow } from "../core/shapes.js";

/** Ready-made looks. Each can be overridden field by field. */
export const CHARACTER_PRESETS = {
  /** An ordinary user. */
  user: { body: "teal", base: "teal", legs: "charcoal", hair: "hair-top", accessory: "hair" },
  /** Someone listening in: headphones. */
  listener: { body: "purple", base: "purple", legs: "charcoal", hair: "hair-top", accessory: "headphones" },
  /** An attacker in a hood. */
  attacker: { body: "charcoal", base: "red", legs: "charcoal", hair: null, accessory: "hood" },
  /** A neutral figure, e.g. a bank clerk. */
  clerk: { body: "yellow", base: "yellow", legs: "charcoal", hair: "hair-top", accessory: "hair" },
};

/**
 * A small figurine on a round coloured base.
 * @param {object} [o]
 * @param {number} [o.x] @param {number} [o.y] centre of the base
 * @param {"user"|"listener"|"attacker"|"clerk"} [o.preset]
 * @param {string} [o.body] body material
 * @param {string} [o.base] base material
 * @param {string} [o.accessory] hair | headphones | hood | none
 * @param {string} [o.id]
 */
export function character(o = {}) {
  const look = { ...CHARACTER_PRESETS[o.preset ?? "user"], ...o };
  const cx = o.x ?? 0, cy = o.y ?? 0;
  const R = 13, baseH = 5, legH = 11, bodyH = 17, headR = 7.2;
  const bodyZ = baseH + legH;
  const headZ = bodyZ + bodyH + headR * 0.85;
  const top = headZ + sphereRadius(headR) + 2;
  return {
    kind: "character",
    id: o.id,
    attrs: o.attrs,
    box: { x: cx - R, y: cy - R, z: 0, w: 2 * R, d: 2 * R, h: top },
    /** World point just above the head, for labels. */
    head: [cx, cy, top],
    shadow: (ctx) => groundShadow(ctx, { x: cx - R, y: cy - R, w: 2 * R, d: 2 * R, round: true, grow: 3 }),
    render(ctx) {
      let out = cylinder(ctx, { cx, cy, z: 0, r: R, h: baseH, material: look.base });
      // Legs, spread across the screen (world x - y direction).
      out += cylinder(ctx, { cx: cx - 2.6, cy: cy + 2.6, z: baseH, r: 2.4, h: legH + 2, material: look.legs });
      out += cylinder(ctx, { cx: cx + 2.6, cy: cy - 2.6, z: baseH, r: 2.4, h: legH + 2, material: look.legs });
      // Back arm, body, front arm.
      out += cylinder(ctx, { cx: cx + 6.4, cy: cy - 6.4, z: bodyZ + 3, r: 2.3, h: bodyH - 5, material: look.body });
      out += roundedBox(ctx, { x: cx - 7, y: cy - 7, z: bodyZ, w: 14, d: 14, h: bodyH, r: 6, material: look.body });
      out += cylinder(ctx, { cx: cx - 6.4, cy: cy + 6.4, z: bodyZ + 3, r: 2.3, h: bodyH - 5, material: look.body });

      const [hx, hy] = ctx.P(cx, cy, headZ);
      const hr = sphereRadius(headR);
      const acc = look.accessory;
      if (acc === "hood") {
        // Hood behind and around the face.
        out += `<path d="M${hx - hr * 1.25} ${hy + hr * 0.95}C${hx - hr * 1.4} ${hy - hr * 1.5} ${hx + hr * 1.4} ${hy - hr * 1.5} ${hx + hr * 1.25} ${hy + hr * 0.95}Z" ${ctx.paint({ fill: `${look.body}-left`, stroke: "ink" })}/>`;
        out += `<ellipse cx="${hx}" cy="${hy + hr * 0.15}" rx="${hr * 0.78}" ry="${hr * 0.82}" ${ctx.paint({ fill: "panel-right", stroke: "ink" })}/>`;
        out += `<circle cx="${hx - hr * 0.3}" cy="${hy + hr * 0.1}" r="1.3" ${ctx.paint({ fill: "red-top" })}/>`;
        out += `<circle cx="${hx + hr * 0.3}" cy="${hy + hr * 0.1}" r="1.3" ${ctx.paint({ fill: "red-top" })}/>`;
        return out;
      }
      out += sphere(ctx, { cx, cy, cz: headZ, r: headR, fill: "skin-top" });
      // Face: two eyes and a small mouth, turned toward the viewer.
      out += `<circle cx="${hx - hr * 0.32}" cy="${hy + hr * 0.12}" r="1.1" ${ctx.paint({ fill: "#1d1b18" })}/>`;
      out += `<circle cx="${hx + hr * 0.32}" cy="${hy + hr * 0.12}" r="1.1" ${ctx.paint({ fill: "#1d1b18" })}/>`;
      out += `<path d="M${hx - 2} ${hy + hr * 0.45}q2 1.6 4 0" ${ctx.paint({ stroke: "#1d1b18", sw: 1 })}/>`;
      if (acc === "hair" || acc === "headphones") {
        out += `<path d="M${hx - hr * 1.02} ${hy + hr * 0.05}C${hx - hr * 1.1} ${hy - hr * 1.25} ${hx + hr * 1.1} ${hy - hr * 1.25} ${hx + hr * 1.02} ${hy + hr * 0.05}C${hx + hr * 0.6} ${hy - hr * 0.55} ${hx - hr * 0.4} ${hy - hr * 0.6} ${hx - hr * 1.02} ${hy + hr * 0.05}Z" ${ctx.paint({ fill: look.hair ?? "hair-top", stroke: "ink" })}/>`;
      }
      if (acc === "headphones") {
        out += `<path d="M${hx - hr * 1.1} ${hy}A${hr * 1.12} ${hr * 1.12} 0 0 1 ${hx + hr * 1.1} ${hy}" ${ctx.paint({ stroke: "ink", sw: 4.2, cap: "round" })}/>`;
        out += `<path d="M${hx - hr * 1.1} ${hy}A${hr * 1.12} ${hr * 1.12} 0 0 1 ${hx + hr * 1.1} ${hy}" ${ctx.paint({ stroke: "plum-top", sw: 2, cap: "round" })}/>`;
        for (const s of [-1, 1]) {
          out += `<rect x="${hx + s * hr * 1.08 - 2.6}" y="${hy - 2}" width="5.2" height="7.5" rx="2.2" ${ctx.paint({ fill: "plum-top", stroke: "ink" })}/>`;
        }
      }
      return out;
    },
  };
}
