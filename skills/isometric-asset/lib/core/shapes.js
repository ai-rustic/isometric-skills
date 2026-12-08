/**
 * Solid primitives. Each returns an SVG fragment string drawn with a render
 * context (see context.js). Faces are filled opaque so painter's order hides
 * what is behind; outlines use the `ink` token.
 *
 * Rounded boxes follow the construction in hairline by Lucas Marques (MIT):
 * a rounded footprint is sampled with its outward normals, only the run that
 * faces the viewer becomes wall, and the silhouette drops from the two
 * tangent points. See THIRD_PARTY_NOTICES.md.
 */

import { polyPath, openPath } from "./context.js";
import { planeMatrix } from "./projection.js";

const DEG = Math.PI / 180;
const ISO_SPHERE = Math.sqrt(1.5); // screen radius of a unit sphere

/** Samples an arc in the ground plane, angles in degrees (cos -> x, sin -> y). */
function arc(cx, cy, r, a0, a1, n) {
  const out = [];
  for (let k = 0; k <= n; k++) {
    const a = (a0 + ((a1 - a0) * k) / n) * DEG;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}

const lift = (ctx, pts, z) => pts.map((p) => ctx.P(p[0], p[1], z));
const wall = (ctx, run, z0, z1) => polyPath(lift(ctx, run, z1).concat(lift(ctx, run, z0).reverse()));

/** Wraps content so it lies on a face plane (`top` | `left` | `right`). */
export function onFace(ctx, which, x, y, z, inner) {
  return `<g transform="${ctx.planes[which](x, y, z)}">${inner}</g>`;
}

/** Fill tokens for a material, with optional per-face overrides. */
function tones(o) {
  const m = o.material ?? "stone";
  return {
    top: o.top ?? `${m}-top`,
    left: o.left ?? `${m}-left`,
    right: o.right ?? `${m}-right`,
  };
}

/**
 * A box with rounded vertical edges and a rounded top.
 * @param {object} ctx render context
 * @param {{x:number,y:number,z?:number,w:number,d:number,h:number,r?:number,material?:string,top?:string,left?:string,right?:string,edge?:boolean,sw?:number}} o
 */
export function roundedBox(ctx, o) {
  const { x, y, w, d, h } = o;
  const z = o.z ?? 0;
  const r = Math.max(0, Math.min(o.r ?? 4, w / 2, d / 2));
  const x1 = x + w, y1 = y + d, z1 = z + h;
  const n = r > 0 ? 6 : 1;
  const t = tones(o);
  const sw = o.sw;

  const right = arc(x1 - r, y + r, r, -45, 0, n).concat(arc(x1 - r, y1 - r, r, 0, 45, n));
  const left = arc(x1 - r, y1 - r, r, 45, 90, n).concat(arc(x + r, y1 - r, r, 90, 135, n));
  const bottomRun = left.slice().reverse().concat(right.slice().reverse().slice(1));
  const a = bottomRun[0], b = bottomRun[bottomRun.length - 1];
  const outline = openPath([ctx.P(a[0], a[1], z1), ...lift(ctx, bottomRun, z), ctx.P(b[0], b[1], z1)]);

  // The front edge: hard when the corner is sharp, a soft crease when rounded.
  const fc = [x1 - r + r * Math.cos(45 * DEG), y1 - r + r * Math.sin(45 * DEG)];
  const edge = o.edge === false || h <= 0 ? "" :
    `<path d="${openPath([ctx.P(fc[0], fc[1], z1), ctx.P(fc[0], fc[1], z)])}" ${ctx.paint({ stroke: "ink", sw, opacity: r > 3 ? 0.28 : 1 })}/>`;

  return (
    `<path d="${wall(ctx, right, z, z1)}" ${ctx.paint({ fill: t.right, stroke: t.right, sw: 0.6 })}/>` +
    `<path d="${wall(ctx, left, z, z1)}" ${ctx.paint({ fill: t.left, stroke: t.left, sw: 0.6 })}/>` +
    edge +
    `<path d="${outline}" ${ctx.paint({ stroke: "ink", sw })}/>` +
    onFace(ctx, "top", x, y, z1, `<rect width="${w}" height="${d}" rx="${r}" ${ctx.paint({ fill: t.top, stroke: "ink", sw })}/>`)
  );
}

/**
 * An upright cylinder centred on (cx, cy).
 * @param {object} ctx
 * @param {{cx:number,cy:number,z?:number,r:number,h:number,material?:string,top?:string,left?:string,right?:string,sw?:number,crease?:boolean}} o
 */
export function cylinder(ctx, o) {
  const { cx, cy, r, h } = o;
  const z = o.z ?? 0, z1 = z + h;
  const t = tones(o);
  const sw = o.sw;
  const right = arc(cx, cy, r, -45, 45, 18);
  const left = arc(cx, cy, r, 45, 135, 18);
  const run = arc(cx, cy, r, 135, -45, 36);
  const a = run[0], b = run[run.length - 1];
  const outline = openPath([ctx.P(a[0], a[1], z1), ...lift(ctx, run, z), ctx.P(b[0], b[1], z1)]);
  return (
    (h > 0
      ? `<path d="${wall(ctx, right, z, z1)}" ${ctx.paint({ fill: t.right, stroke: t.right, sw: 0.6 })}/>` +
        `<path d="${wall(ctx, left, z, z1)}" ${ctx.paint({ fill: t.left, stroke: t.left, sw: 0.6 })}/>` +
        `<path d="${outline}" ${ctx.paint({ stroke: "ink", sw })}/>`
      : "") +
    onFace(ctx, "top", cx, cy, z1, `<circle r="${r}" ${ctx.paint({ fill: t.top, stroke: "ink", sw })}/>`)
  );
}

/** Outward normal of a planar polygon (Newell's method). */
export function normalOf(pts) {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}

/** Which shade a face with this unit normal gets. */
export function shadeFor(n) {
  if (n[2] > 0.55) return "top";
  return n[1] >= n[0] ? "left" : "right";
}

/**
 * A convex solid given by its faces (lists of world points). Faces turned
 * away from the viewer are skipped, so order of faces does not matter.
 * @param {object} ctx
 * @param {{faces:Array<{pts:number[][],material?:string,shade?:string}>,material?:string,sw?:number}} o
 */
export function polyhedron(ctx, o) {
  const all = o.faces.flatMap((f) => f.pts);
  const c = [0, 1, 2].map((i) => all.reduce((s, p) => s + p[i], 0) / all.length);
  let out = "";
  for (const f of o.faces) {
    let nrm = normalOf(f.pts);
    const fc = [0, 1, 2].map((i) => f.pts.reduce((s, p) => s + p[i], 0) / f.pts.length);
    if (nrm[0] * (fc[0] - c[0]) + nrm[1] * (fc[1] - c[1]) + nrm[2] * (fc[2] - c[2]) < 0) nrm = nrm.map((v) => -v);
    if (nrm[0] + nrm[1] + nrm[2] <= 1e-9) continue;
    const shade = f.shade ?? shadeFor(nrm);
    const m = f.material ?? o.material ?? "stone";
    out += `<path d="${polyPath(f.pts.map((p) => ctx.P(p[0], p[1], p[2])))}" ${ctx.paint({ fill: `${m}-${shade}`, stroke: "ink", sw: o.sw })}/>`;
  }
  return out;
}

/** A plain box (sharp corners) as a polyhedron. */
export function boxFaces(x, y, z, w, d, h) {
  const X = x + w, Y = y + d, Z = z + h;
  return [
    { pts: [[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]] },
    { pts: [[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]] },
    { pts: [[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]] },
    { pts: [[x, y, z], [x, Y, z], [X, Y, z], [X, y, z]] },
    { pts: [[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]] },
    { pts: [[x, y, z], [x, y, Z], [x, Y, Z], [x, Y, z]] },
  ];
}

/**
 * A sphere: in this projection it is a circle of radius r * sqrt(1.5).
 * @param {object} ctx
 * @param {{cx:number,cy:number,cz:number,r:number,fill?:string,sw?:number,shine?:boolean}} o
 */
export function sphere(ctx, o) {
  const [sx, sy] = ctx.P(o.cx, o.cy, o.cz);
  const R = o.r * ISO_SPHERE;
  const shine = o.shine === false ? "" :
    `<path d="M${sx - R * 0.55} ${sy - R * 0.25}A${R * 0.62} ${R * 0.62} 0 0 1 ${sx - R * 0.1} ${sy - R * 0.62}" ${ctx.paint({ stroke: "#ffffff", sw: 1.2, opacity: 0.55 })}/>`;
  return `<circle cx="${sx}" cy="${sy}" r="${R}" ${ctx.paint({ fill: o.fill ?? "stone-top", stroke: "ink", sw: o.sw })}/>` + shine;
}

/** Screen radius of a sphere of world radius r. */
export const sphereRadius = (r) => r * ISO_SPHERE;

/**
 * A soft shadow on the ground under a footprint, nudged away from the light.
 * @param {object} ctx
 * @param {{x:number,y:number,w:number,d:number,r?:number,grow?:number,round?:boolean,opacity?:number}} o
 */
export function groundShadow(ctx, o) {
  const g = o.grow ?? 5;
  const dx = 5, dy = 3; // light from the upper left
  const shape = o.round
    ? `<ellipse cx="${o.w / 2}" cy="${o.d / 2}" rx="${o.w / 2 + g}" ry="${o.d / 2 + g}"`
    : `<rect x="${-g}" y="${-g}" width="${o.w + 2 * g}" height="${o.d + 2 * g}" rx="${(o.r ?? 4) + g}"`;
  return onFace(ctx, "top", o.x + dx, o.y + dy, 0,
    `${shape} ${ctx.paint({ fill: "shadow", opacity: o.opacity ?? 0.16 })} filter="url(#${ctx.defs.soft})"/>`);
}

/**
 * A prism: a flat polygon pushed along a direction. Makes tilted panels
 * (laptop screens, signs), wedges, ramps, roofs and any slab that is not an
 * axis-aligned box. Faces are shaded by their normals; hidden faces are culled.
 * @param {object} ctx
 * @param {{pts:number[][], dir:number[], material?:string, sw?:number, shades?:object}} o
 *   pts: the base polygon (world [x,y,z] points in order, planar, convex)
 *   dir: world vector from the base to the opposite face (e.g. [0, 0, 6])
 *   shades: optional { base, cap, sides } shade overrides ("top" | "left" | "right")
 */
export function prism(ctx, o) {
  const a = o.pts;
  const b = a.map((p) => [p[0] + o.dir[0], p[1] + o.dir[1], p[2] + o.dir[2]]);
  const sh = o.shades ?? {};
  const faces = [
    { pts: a, shade: sh.base },
    { pts: b, shade: sh.cap },
    ...a.map((p, i) => {
      const j = (i + 1) % a.length;
      return { pts: [a[i], a[j], b[j], b[i]], shade: sh.sides };
    }),
  ];
  return polyhedron(ctx, { faces: faces.map((f) => (f.shade ? f : { pts: f.pts })), material: o.material, sw: o.sw });
}

/**
 * Wraps a flat 2D fragment so it lies on any world plane: local (0,0) lands
 * on world point `o`, local +x runs along world vector `u`, local +y along
 * `v` (use unit vectors so local units equal world units). For the three box
 * faces use `onFace`; use this one for tilted faces (a laptop screen).
 */
export function onPlane(ctx, o, u, v, inner) {
  return `<g transform="${planeMatrix(ctx.P, o, u, v)}">${inner}</g>`;
}
