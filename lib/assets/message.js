import { roundedBox, onFace, groundShadow } from "../core/shapes.js";
import { esc, openPath } from "../core/context.js";
import { r2 } from "../core/projection.js";

/**
 * A standing envelope. Its front (left) face shows the flap; with
 * `scrambled` it shows noise instead, as an eavesdropper would see it.
 * @param {object} [o]
 * @param {number} [o.x] @param {number} [o.y] @param {number} [o.z]
 * @param {number} [o.w] width (along x) @param {number} [o.h] height
 * @param {string} [o.material]
 * @param {string} [o.text] short text written on the front
 * @param {boolean} [o.scrambled]
 * @param {boolean} [o.seal] draw a wax seal
 * @param {boolean} [o.shadow] cast a ground shadow (off when floating)
 * @param {string} [o.id]
 */
export function envelope(o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0, z = o.z ?? 0;
  const w = o.w ?? 26, d = 3, h = o.h ?? 18;
  const material = o.material ?? "paperwhite";
  return {
    kind: "envelope",
    id: o.id,
    attrs: o.attrs,
    box: { x, y, z, w, d, h },
    shadow: o.shadow === false || z > 0 ? undefined : (ctx) => groundShadow(ctx, { x, y, w, d: d + 4, r: 1, grow: 3 }),
    render(ctx) {
      let out = roundedBox(ctx, { x, y, z, w, d, h, r: 1, material });
      let face = "";
      if (o.scrambled) {
        const rows = ["x9#Qa%", "@7f!kZ", "w&2$rT"];
        rows.forEach((t, i) => {
          face += `<text x="${w / 2}" y="${5.4 + i * 4.8}" font-size="4.2" text-anchor="middle" ${ctx.paint({ fill: "ink" })} opacity="0.75">${esc(t)}</text>`;
        });
      } else {
        face += `<path d="M1.5 1.5L${w / 2} ${h * 0.55}L${w - 1.5} 1.5" ${ctx.paint({ stroke: "ink", sw: 1 })}/>`;
        face += `<path d="M1.5 ${h - 1.5}L${w * 0.38} ${h * 0.5}M${w - 1.5} ${h - 1.5}L${w * 0.62} ${h * 0.5}" ${ctx.paint({ stroke: "ink", sw: 0.8, opacity: 0.45 })}/>`;
        if (o.seal) face += `<circle cx="${w / 2}" cy="${h * 0.55}" r="2.6" ${ctx.paint({ fill: "red-top", stroke: "ink", sw: 0.8 })}/>`;
        if (o.text) face += `<text x="${w / 2}" y="${h - 3}" font-size="3.6" text-anchor="middle" ${ctx.paint({ fill: "ink" })}>${esc(o.text)}</text>`;
      }
      return out + onFace(ctx, "left", x, y + d, z + h, face);
    },
  };
}

/**
 * A data packet: a small taped box.
 * @param {object} [o]
 * @param {number} [o.x] @param {number} [o.y] @param {number} [o.z]
 * @param {number} [o.s] edge length
 * @param {string} [o.material]
 * @param {string} [o.id]
 */
export function packet(o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0, z = o.z ?? 0, s = o.s ?? 18;
  const material = o.material ?? "yellow";
  return {
    kind: "packet",
    id: o.id,
    attrs: o.attrs,
    box: { x, y, z, w: s, d: s, h: s },
    shadow: z > 0 ? undefined : (ctx) => groundShadow(ctx, { x, y, w: s, d: s, r: 2, grow: 3 }),
    render(ctx) {
      let out = roundedBox(ctx, { x, y, z, w: s, d: s, h: s, r: 2, material });
      const tape = ctx.paint({ fill: "paperwhite-top", stroke: "ink", sw: 0.8 });
      out += onFace(ctx, "top", x, y, z + s, `<rect x="${s / 2 - 2}" y="0" width="4" height="${s}" ${tape}/>`);
      out += onFace(ctx, "left", x, y + s, z + s, `<rect x="${s / 2 - 2}" y="0" width="4" height="${s * 0.45}" ${tape}/><path d="M3 ${s - 4}h6M3 ${s - 6.5}h4" ${ctx.paint({ stroke: "ink", sw: 0.8, opacity: 0.6 })}/>`);
      return out;
    },
  };
}

/**
 * A round bar seen on screen: a closed outline around the centre line `pts`
 * (screen points). Both ends are cut level, so they show a ground-plane curve.
 */
function barOutline(pts, r) {
  const half = r * Math.sqrt(1.5); // what a world radius measures across on screen
  const last = pts.length - 1;
  const side = (s) => pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(last, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    return [p[0] + (s * half * dy) / l, p[1] - (s * half * dx) / l];
  });
  const one = side(1), two = side(-1).reverse();
  const end = ([x, y]) => `A${r2(half)} ${r2(r * Math.SQRT1_2)} 0 0 1 ${r2(x)} ${r2(y)}`;
  return `${openPath(one)}${end(two[0])}${openPath(two).replace("M", "L")}${end(one[0])}Z`;
}

/**
 * A padlock. The shackle stands in two sockets on top of the body.
 * `locked: false` lifts it and swings it round the leg that stays in, so the
 * other leg hangs free and the arch faces the viewer.
 * @param {object} [o]
 * @param {number} [o.x] @param {number} [o.y] @param {number} [o.z]
 * @param {number} [o.scale]
 * @param {boolean} [o.locked]
 * @param {string} [o.material] body material
 * @param {string} [o.id]
 */
export function padlock(o = {}) {
  const k = o.scale ?? 1;
  const x = o.x ?? 0, y = o.y ?? 0, z = o.z ?? 0;
  const w = 18 * k, d = 10 * k, h = 15 * k;
  const locked = o.locked !== false;
  const material = o.material ?? "yellow";
  const R = 5.2 * k; // half the distance between the legs
  const bar = 1.5 * k; // radius of the shackle bar
  const leg = 5 * k; // straight part above the body
  const lift = locked ? 0 : 5 * k;
  const swing = locked ? 0 : -Math.PI / 4;
  return {
    kind: "padlock",
    id: o.id,
    attrs: o.attrs,
    box: { x, y, z, w, d, h: h + leg + R + 2 * bar + lift },
    shadow: z > 0 ? undefined : (ctx) => groundShadow(ctx, { x, y, w, d, r: 3, grow: 3 }),
    render(ctx) {
      const top = z + h, l = w / 2 - R, r = w / 2 + R;
      // A point of the shackle: `s` from the leg that stays in, at height `at`.
      const point = (s, at) => ctx.P(x + l + s * Math.cos(swing), y + d / 2 + s * Math.sin(swing), at);
      const line = [point(0, top)];
      const n = 24;
      for (let i = 0; i <= n; i++) {
        const a = (Math.PI * i) / n;
        line.push(point(R - R * Math.cos(a), top + lift + leg + R * Math.sin(a)));
      }
      line.push(point(2 * R, top + lift));
      // Body first: the shackle stands on its top face, so nothing hides the legs.
      return roundedBox(ctx, { x, y, z, w, d, h, r: 3 * k, material }) +
        onFace(ctx, "top", x, y, top, [l, r].map((cx) =>
          `<circle cx="${cx}" cy="${d / 2}" r="${2.3 * k}" ${ctx.paint({ fill: "ink" })}/>`).join("")) +
        `<path d="${barOutline(line, bar)}" ${ctx.paint({ fill: "metal-top", stroke: "ink" })}/>` +
        onFace(ctx, "left", x, y + d, top,
          `<circle cx="${w / 2}" cy="${h * 0.42}" r="${2 * k}" ${ctx.paint({ fill: "ink" })}/>` +
          `<path d="M${w / 2 - 0.9 * k} ${h * 0.45}h${1.8 * k}l${0.5 * k} ${4.2 * k}h${-2.8 * k}Z" ${ctx.paint({ fill: "ink" })}/>`);
    },
  };
}
