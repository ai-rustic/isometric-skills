/**
 * Isometric projection (30°).
 *
 * World axes: +x runs down-right on screen, +y runs down-left, +z is up.
 * The viewer looks along (-1, -1, -1), so the visible faces of a box are the
 * top (+z), the left face (+y) and the right face (+x).
 *
 * The plane matrix idea (draw flat 2D content in face-local units and let one
 * SVG matrix lay it on a face) comes from ai-iso-skill by Tolga Cohce (MIT).
 * See THIRD_PARTY_NOTICES.md.
 */

export const COS30 = Math.cos(Math.PI / 6);
export const SIN30 = Math.sin(Math.PI / 6);

/** Direction toward the viewer. A face is visible when its normal points this way. */
export const VIEW = Object.freeze([1, 1, 1]);

/** Round to two decimals: enough for a hairline, keeps path strings short. */
export const r2 = (n) => Math.round(n * 100) / 100;
const r4 = (n) => Math.round(n * 1e4) / 1e4;

/**
 * Projects a world point to screen units (before the scene offset).
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @returns {[number, number]}
 */
export function project(x, y, z = 0) {
  return [(x - y) * COS30, (x + y) * SIN30 - z];
}

/**
 * A projector with an offset, so a scene can place its origin anywhere.
 * @param {number} ox
 * @param {number} oy
 */
export function projector(ox = 0, oy = 0) {
  return (x, y, z = 0) => {
    const p = project(x, y, z);
    return [p[0] + ox, p[1] + oy];
  };
}

/**
 * The world point on the plane z = h that lands on screen point (sx, sy).
 * Inverse of `project` for a known height.
 */
export function unproject(sx, sy, h = 0) {
  const a = sx / COS30; // x - y
  const b = (sy + h) / SIN30; // x + y
  return [(a + b) / 2, (b - a) / 2];
}

/**
 * SVG matrix that maps face-local 2D units onto a world plane.
 * `o` is the world point where local (0,0) lands; `u` and `v` are the world
 * directions of local +x and local +y.
 * @param {(x:number,y:number,z:number)=>[number,number]} P projector
 */
export function planeMatrix(P, o, u, v) {
  const O = P(o[0], o[1], o[2]);
  const U = project(u[0], u[1], u[2]);
  const V = project(v[0], v[1], v[2]);
  return `matrix(${r4(U[0])} ${r4(U[1])} ${r4(V[0])} ${r4(V[1])} ${r2(O[0])} ${r2(O[1])})`;
}

/**
 * Face planes of an axis-aligned box. Each returns an SVG transform whose
 * local origin is the top-left corner of the face as the viewer sees it.
 * Local units equal world units.
 */
export function facePlanes(P) {
  return {
    /** Top face at height z. Local +x = world +x, local +y = world +y. */
    top: (x, y, z) => planeMatrix(P, [x, y, z], [1, 0, 0], [0, 1, 0]),
    /** Left face (normal +y) at y. Pass its top-left corner (x, y, zTop). */
    left: (x, y, z) => planeMatrix(P, [x, y, z], [1, 0, 0], [0, 0, -1]),
    /** Right face (normal +x) at x. Pass its top-left corner (x, yMax, zTop). */
    right: (x, y, z) => planeMatrix(P, [x, y, z], [0, -1, 0], [0, 0, -1]),
  };
}

/** True when a face with this outward normal faces the viewer. */
export const facesViewer = (n) => n[0] * VIEW[0] + n[1] * VIEW[1] + n[2] * VIEW[2] > 1e-9;
