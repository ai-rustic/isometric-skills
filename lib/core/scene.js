/**
 * Scene: collects items, orders them by depth, fits the frame and writes one
 * SVG string.
 *
 * Three layers, drawn in this order:
 *  1. ground  – grid, soft shadows of every solid, paths on the floor
 *  2. solids  – items with a `box`, sorted back to front
 *  3. overlay – labels and anything that must stay on top
 *
 * Item shapes:
 *  - solid:   { id?, kind?, box:{x,y,z,w,d,h}, render(ctx), shadow?(ctx) }
 *  - ground:  { layer:"ground",  bounds(ctx) -> [x0,y0,x1,y1], render(ctx) }
 *  - overlay: { layer:"overlay", bounds(ctx) -> [x0,y0,x1,y1], render(ctx) }
 *
 * Any item may also carry, for step-by-step scenes:
 *  - steps: [1, 2]             visible only on these steps
 *  - track: { 2: [dx,dy,dz] }  world displacement on a step (it glides there)
 */

import { createContext, esc } from "./context.js";
import { sortByDepth, screenBounds } from "./depth.js";
import { unproject, project } from "./projection.js";
import { FONT } from "./palette.js";

const layerOf = (it) => it.layer ?? (it.box ? "solid" : "overlay");

/** Screen bounds of all items, measured with the origin at (0, 0). */
export function measure(items, ctx = createContext()) {
  items = items.flat(Infinity).filter(Boolean);
  let b = [Infinity, Infinity, -Infinity, -Infinity];
  const grow = (q) => {
    b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])];
  };
  for (const it of items) {
    const shifts = [[0, 0, 0], ...Object.values(it.track ?? {})];
    for (const [dx, dy, dz] of shifts) {
      const [sx, sy] = project(dx, dy, dz);
      if (it.box) {
        const q = screenBounds(it.box);
        grow([q[0] + sx, q[1] + sy, q[2] + sx, q[3] + sy]);
      }
      if (it.bounds) {
        const q = it.bounds(ctx);
        grow([q[0] + sx, q[1] + sy, q[2] + sx, q[3] + sy]);
      }
    }
  }
  if (!Number.isFinite(b[0])) b = [0, 0, 1, 1];
  return b;
}

function gridLayer(ctx, W, H, step, idp) {
  // World rectangle covering the viewBox on the ground plane.
  const corners = [[0, 0], [W, 0], [0, H], [W, H]].map(([sx, sy]) => unproject(sx - ctx.ox, sy - ctx.oy, 0));
  const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]);
  const x0 = Math.floor(Math.min(...xs) / step) * step, x1 = Math.ceil(Math.max(...xs) / step) * step;
  const y0 = Math.floor(Math.min(...ys) / step) * step, y1 = Math.ceil(Math.max(...ys) / step) * step;
  let d = "";
  const seg = (a, b) => {
    const p = ctx.P(a[0], a[1], 0), q = ctx.P(b[0], b[1], 0);
    d += `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
  };
  for (let x = x0; x <= x1; x += step) seg([x, y0], [x, y1]);
  for (let y = y0; y <= y1; y += step) seg([x0, y], [x1, y]);
  const fade = `${idp}-fade`, mask = `${idp}-gridmask`;
  return (
    `<radialGradient id="${fade}" cx="50%" cy="55%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="0.7" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
    `<mask id="${mask}"><rect width="${W}" height="${H}" fill="url(#${fade})"/></mask>` +
    `<path class="iso-grid" d="${d}" mask="url(#${mask})" ${ctx.paint({ stroke: "grid", sw: 1 })}/>`
  );
}

/**
 * Builds a scene.
 * @param {object[]} items
 * @param {object} [opts]
 * @param {"light"|"dark"|null} [opts.theme] static colours for a theme; null = CSS variables
 * @param {number|number[]} [opts.padding] frame margin in px (one value or [top,right,bottom,left])
 * @param {boolean} [opts.grid] draw the faint isometric floor grid
 * @param {number} [opts.gridStep] grid cell in world units
 * @param {boolean} [opts.background] fill the frame with the paper colour
 * @param {string} [opts.title] accessible name
 * @param {string} [opts.idPrefix] prefix for ids (keep unique per page)
 * @param {number[]} [opts.size] force [width, height]; content is centred
 * @returns {{svg:string, width:number, height:number, ox:number, oy:number, order:object[], ctx:object}}
 */
export function buildScene(items, opts = {}) {
  items = items.flat(Infinity).filter(Boolean);
  const step = opts.step ?? null;
  const pad = Array.isArray(opts.padding) ? opts.padding : [opts.padding ?? 24, opts.padding ?? 24, opts.padding ?? 24, opts.padding ?? 24];
  const idPrefix = opts.idPrefix ?? `iso${Math.random().toString(36).slice(2, 7)}`;
  const probe = createContext({ theme: opts.theme ?? null, idPrefix });
  const b = measure(items, probe);
  let W = Math.ceil(b[2] - b[0] + pad[1] + pad[3]);
  let H = Math.ceil(b[3] - b[1] + pad[0] + pad[2]);
  let ox = pad[3] - b[0], oy = pad[0] - b[1];
  if (opts.size) {
    ox += (opts.size[0] - W) / 2;
    oy += (opts.size[1] - H) / 2;
    [W, H] = opts.size;
  }
  const ctx = createContext({ ox, oy, theme: opts.theme ?? null, idPrefix });
  ctx.step = step;
  // The frame is measured on every step's items, so all steps share one size.
  if (step != null) items = items.filter((it) => !it.steps || it.steps.includes(step));

  const solids = sortByDepth(items.filter((it) => layerOf(it) === "solid"));
  const ground = items.filter((it) => layerOf(it) === "ground");
  const overlay = items.filter((it) => layerOf(it) === "overlay");

  const wrap = (it, body) => {
    let extra = "";
    if (it.steps) extra += ` data-steps="${it.steps.join(" ")}"`;
    if (it.track) {
      const t = {};
      for (const [k, v] of Object.entries(it.track)) t[k] = project(v[0], v[1], v[2]).map((n) => Math.round(n * 100) / 100);
      extra += ` data-track="${esc(JSON.stringify(t))}"`;
      const now = step != null && t[step] ? ` transform="translate(${t[step][0]} ${t[step][1]})"` : "";
      extra += now;
    }
    if (it.box && layerOf(it) === "solid") {
      const b = it.box;
      extra += ` data-iso-box="${[b.x, b.y, b.z ?? 0, b.w, b.d, b.h].map((n) => Math.round(n * 100) / 100).join(" ")}"`;
      if (it.shadow) extra += ` data-iso-shadow=""`;
    }
    const inner = it.bob ? `<g class="iso-bob">${body}</g>` : body;
    return `<g class="iso-item${it.kind ? ` iso-${it.kind}` : ""}"${it.id ? ` data-iso-item="${esc(it.id)}"` : ""}${extra}${it.attrs ? " " + it.attrs : ""}>${inner}</g>`;
  };

  let defs = `<filter id="${ctx.defs.soft}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>`;
  let body = "";
  if (opts.background) body += `<rect class="iso-paper" width="${W}" height="${H}" ${ctx.paint({ fill: "paper" })}/>`;
  if (opts.grid) {
    const g = gridLayer(ctx, W, H, opts.gridStep ?? 24, idPrefix);
    const split = g.lastIndexOf("<path");
    defs += g.slice(0, split);
    body += g.slice(split);
  }
  body += `<g class="iso-shadows">${solids.map((it) => (it.shadow ? it.shadow(ctx) : "")).join("")}</g>`;
  body += `<g class="iso-ground">${ground.map((it) => wrap(it, it.render(ctx))).join("")}</g>`;
  body += `<g class="iso-solids">${solids.map((it) => wrap(it, it.render(ctx))).join("")}</g>`;
  body += `<g class="iso-overlay">${overlay.map((it) => wrap(it, it.render(ctx))).join("")}</g>`;

  const title = opts.title ? `<title>${esc(opts.title)}</title>` : "";
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" class="iso-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" data-iso-origin="${Math.round(ox * 100) / 100} ${Math.round(oy * 100) / 100}"` +
    `${opts.title ? ` aria-label="${esc(opts.title)}"` : ""} font-family="${FONT.replace(/'/g, "&apos;")}">` +
    `${title}<defs>${defs}</defs>${body}</svg>`;
  return { svg, width: W, height: H, ox, oy, order: solids, ctx };
}

/** Shortcut: the SVG string of one item or a list of items. */
export function toSVG(items, opts = {}) {
  return buildScene(Array.isArray(items) ? items : [items], opts).svg;
}
