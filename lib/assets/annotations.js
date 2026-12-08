/**
 * Annotations: pill labels with an icon, and dashed arrows between two world
 * points. Labels stay upright (screen space) and sit on the overlay layer.
 */

import { esc, openPath, polyPath } from "../core/context.js";
import { icon } from "./icons.js";

const FONT_SIZE = 11.5;
const CHAR_W = 0.6 * FONT_SIZE; // JetBrains Mono advance width
const PAD_X = 9;
const PILL_H = 22;

/** Width of a pill for this text. */
export function pillWidth(text, withIcon = true) {
  return Math.ceil(PAD_X * 2 + (withIcon ? 17 : 0) + [...text].length * CHAR_W);
}

/**
 * A pill label.
 * @param {object} o
 * @param {number[]} o.at world anchor [x, y, z]
 * @param {string} o.text
 * @param {string} [o.icon] icon name
 * @param {string} [o.tone] fill token: label | yellow | green | purple | teal | red | blue
 * @param {number[]} [o.offset] screen offset [dx, dy] of the pill centre from the anchor
 * @param {string} [o.id]
 * @param {string} [o.attrs] extra attributes on the item group
 */
export function pill(o) {
  const text = o.text ?? "";
  const w = pillWidth(text, !!o.icon);
  const off = o.offset ?? [0, 0];
  const centre = (ctx) => {
    const p = ctx.P(o.at[0], o.at[1], o.at[2] ?? 0);
    return [p[0] + off[0], p[1] + off[1]];
  };
  const fill = !o.tone || o.tone === "label" ? "label" : `${o.tone}-top`;
  return {
    layer: "overlay",
    kind: "pill",
    steps: o.steps,
    id: o.id,
    attrs: o.attrs,
    bounds(ctx) {
      const [cx, cy] = centre(ctx);
      return [cx - w / 2 - 1, cy - PILL_H / 2 - 1, cx + w / 2 + 1, cy + PILL_H / 2 + 3];
    },
    render(ctx) {
      const [cx, cy] = centre(ctx);
      const x = cx - w / 2, y = cy - PILL_H / 2;
      let tx = x + PAD_X;
      let out =
        `<rect x="${x}" y="${y + 2.5}" width="${w}" height="${PILL_H}" rx="${PILL_H / 2}" ${ctx.paint({ fill: "ink", opacity: 0.9 })}/>` +
        `<rect x="${x}" y="${y}" width="${w}" height="${PILL_H}" rx="${PILL_H / 2}" ${ctx.paint({ fill, stroke: "ink", sw: 1.6 })}/>`;
      if (o.icon) {
        out += icon(ctx, o.icon, tx, cy - 6, 12);
        tx += 17;
      }
      out += `<text x="${tx}" y="${cy + 4}" font-size="${FONT_SIZE}" font-weight="600" ${ctx.paint({ fill: "ink" })}>${esc(text)}</text>`;
      return out;
    },
  };
}

/**
 * A dashed arrow from one world point to another, optionally arched upward.
 * @param {object} o
 * @param {number[]} o.from world [x, y, z]
 * @param {number[]} o.to world [x, y, z]
 * @param {number} [o.lift] arch height (world z) at the middle
 * @param {number} [o.gap] px left empty at each end
 * @param {string} [o.tone] stroke token
 * @param {boolean} [o.flow] add the class that animates the dashes
 * @param {"ground"|"overlay"} [o.layer]
 * @param {string} [o.id]
 * @param {string} [o.attrs]
 */
export function arrow(o) {
  const lift = o.lift ?? 0;
  const gap = o.gap ?? 14;
  const curve = (ctx) => {
    const a = ctx.P(...o.from), b = ctx.P(...o.to);
    const m = [(o.from[0] + o.to[0]) / 2, (o.from[1] + o.to[1]) / 2, (o.from[2] + o.to[2]) / 2 + lift * 2];
    const c = ctx.P(...m);
    const pts = [];
    for (let k = 0; k <= 40; k++) {
      const t = k / 40, s = 1 - t;
      pts.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
    }
    // Trim `gap` px off both ends.
    const trim = (list) => {
      let acc = 0;
      for (let i = 1; i < list.length; i++) {
        acc += Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]);
        if (acc >= gap) return list.slice(i);
      }
      return list.slice(-2);
    };
    return trim(trim(pts).reverse()).reverse();
  };
  return {
    layer: o.layer ?? "ground",
    kind: "arrow",
    steps: o.steps,
    id: o.id,
    attrs: o.attrs,
    bounds(ctx) {
      const pts = curve(ctx);
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      return [Math.min(...xs) - 6, Math.min(...ys) - 6, Math.max(...xs) + 6, Math.max(...ys) + 6];
    },
    render(ctx) {
      const pts = curve(ctx);
      const tip = pts[pts.length - 1], prev = pts[pts.length - 4] ?? pts[0];
      const ang = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]);
      const L = 9, W = 4.5;
      const back = [tip[0] - L * Math.cos(ang), tip[1] - L * Math.sin(ang)];
      const head = [
        tip,
        [back[0] + W * Math.sin(ang), back[1] - W * Math.cos(ang)],
        [back[0] - W * Math.sin(ang), back[1] + W * Math.cos(ang)],
      ];
      const tone = o.tone ?? "ink";
      return (
        `<path class="iso-dash${o.flow ? " iso-flow" : ""}" d="${openPath(pts.slice(0, -2))}" ${ctx.paint({ stroke: tone, sw: 1.6, dash: "5 5" })}/>` +
        `<path d="${polyPath(head)}" ${ctx.paint({ fill: tone, stroke: tone, sw: 1 })}/>`
      );
    },
  };
}
