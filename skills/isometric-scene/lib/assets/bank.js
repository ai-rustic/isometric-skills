import { roundedBox, cylinder, polyhedron, onFace, groundShadow } from "../core/shapes.js";

/**
 * A bank building: plinth, steps, a hall ringed by columns, an entablature
 * and a gable roof with an emblem.
 * @param {object} [o]
 * @param {number} [o.x] @param {number} [o.y]
 * @param {number} [o.w] @param {number} [o.d] footprint
 * @param {string} [o.material] stone colour
 * @param {string} [o.emblem] emblem colour token
 * @param {string} [o.sign] text on the entablature
 * @param {string} [o.id]
 */
export function bank(o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0;
  const w = o.w ?? 104, d = o.d ?? 78;
  const m = o.material ?? "stone";
  const emblem = o.emblem ?? "yellow-top";
  const sign = o.sign ?? "BANK";
  const colH = 34, z0 = 13, zTop = z0 + colH, roofZ = zTop + 9, ridge = 20;
  const H = roofZ + ridge;
  return {
    kind: "bank",
    id: o.id,
    attrs: o.attrs,
    box: { x, y, z: 0, w, d, h: H },
    shadow: (ctx) => groundShadow(ctx, { x, y, w, d, r: 4, grow: 7 }),
    render(ctx) {
      let out = "";
      out += roundedBox(ctx, { x, y, z: 0, w, d, h: 7, r: 3, material: m });
      out += roundedBox(ctx, { x: x + 4, y: y + 4, z: 7, w: w - 8, d: d - 8, h: 6, r: 2, material: m });
      // The hall behind the columns.
      const hx = x + 15, hy = y + 15, hw = w - 30, hd = d - 30;
      out += roundedBox(ctx, { x: hx, y: hy, z: z0, w: hw, d: hd, h: colH, r: 1, material: m, left: `${m}-right`, right: `${m}-right` });
      // A door on the front of the hall.
      out += onFace(ctx, "left", hx, hy + hd, zTop,
        `<rect x="${hw / 2 - 7}" y="${colH - 20}" width="14" height="20" rx="1.5" ${ctx.paint({ fill: "panel-left", stroke: "ink", sw: 1 })}/>`);
      // Columns on the two visible sides, drawn back to front.
      const cols = [];
      const n = 6, nd = 4, inset = 9;
      for (let i = 0; i < n; i++) cols.push([x + inset + ((w - 2 * inset) * i) / (n - 1), y + d - inset]);
      for (let j = 0; j < nd; j++) cols.push([x + w - inset, y + inset + ((d - 2 * inset) * j) / (nd - 1)]);
      const seen = new Set();
      cols
        .filter(([cx, cy]) => { const k = `${cx.toFixed(1)},${cy.toFixed(1)}`; if (seen.has(k)) return false; seen.add(k); return true; })
        .sort((a, b) => a[0] + a[1] - (b[0] + b[1]))
        .forEach(([cx, cy]) => { out += cylinder(ctx, { cx, cy, z: z0, r: 3.4, h: colH, material: m }); });
      // Entablature with the sign.
      out += roundedBox(ctx, { x: x + 3, y: y + 3, z: zTop, w: w - 6, d: d - 6, h: 9, r: 2, material: m });
      out += onFace(ctx, "left", x + 3, y + d - 3, zTop + 9,
        `<text x="${(w - 6) / 2}" y="7" font-size="7" font-weight="700" text-anchor="middle" letter-spacing="1.6" ${ctx.paint({ fill: "ink" })}>${sign}</text>`);
      // Gable roof, ridge along x.
      const a = x + 1, b = x + w - 1, c = y + 1, e = y + d - 1, mid = (c + e) / 2, zr = roofZ + ridge;
      out += polyhedron(ctx, {
        material: m,
        faces: [
          { pts: [[a, c, roofZ], [b, c, roofZ], [b, mid, zr], [a, mid, zr]], shade: "top" },
          { pts: [[a, e, roofZ], [b, e, roofZ], [b, mid, zr], [a, mid, zr]], shade: "left" },
          { pts: [[b, c, roofZ], [b, e, roofZ], [b, mid, zr]], shade: "right" },
          { pts: [[a, c, roofZ], [a, mid, zr], [a, e, roofZ]] },
          { pts: [[a, c, roofZ], [a, e, roofZ], [b, e, roofZ], [b, c, roofZ]] },
        ],
      });
      // Emblem on the gable end.
      out += onFace(ctx, "right", b, e, roofZ,
        `<circle cx="${(e - c) / 2}" cy="${-ridge * 0.42}" r="4.2" ${ctx.paint({ fill: emblem, stroke: "ink", sw: 1 })}/>`);
      // Tiles: lines down the front slope.
      let tiles = "";
      for (let i = 1; i < 8; i++) {
        const tx = a + ((b - a) * i) / 8;
        const p = ctx.P(tx, mid + 2, zr - 1), q = ctx.P(tx, e - 2, roofZ + 1);
        tiles += `<path d="M${p[0]} ${p[1]}L${q[0]} ${q[1]}" ${ctx.paint({ stroke: "ink", sw: 0.8, opacity: 0.3 })}/>`;
      }
      return out + tiles;
    },
  };
}
