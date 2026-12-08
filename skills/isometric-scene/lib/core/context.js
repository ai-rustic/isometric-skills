/**
 * Render context: the projector, the face planes and the colour resolver
 * that every shape and asset draws with.
 */

import { projector, facePlanes, r2 } from "./projection.js";
import { THEMES } from "./palette.js";

/** Escapes text for SVG content and attribute values. */
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Closed path through screen points. */
export const polyPath = (pts) => "M" + pts.map((p) => `${r2(p[0])} ${r2(p[1])}`).join("L") + "Z";
/** Open path through screen points. */
export const openPath = (pts) => (pts.length < 2 ? "" : "M" + pts.map((p) => `${r2(p[0])} ${r2(p[1])}`).join("L"));

/**
 * Creates a render context.
 * @param {object} [o]
 * @param {number} [o.ox] screen x of the world origin
 * @param {number} [o.oy] screen y of the world origin
 * @param {"light"|"dark"|null} [o.theme] resolve colours to hex for this theme
 *   (static export). `null` emits `var(--iso-*)` so the page theme applies.
 * @param {string} [o.idPrefix] prefix for ids inside this SVG
 * @param {number} [o.stroke] outline width in screen px
 */
export function createContext({ ox = 0, oy = 0, theme = null, idPrefix = "iso", stroke = 1.4 } = {}) {
  const P = projector(ox, oy);
  const fallback = THEMES.light;
  const fixed = theme ? THEMES[theme] : null;
  let seq = 0;
  const ctx = {
    P,
    ox,
    oy,
    theme,
    stroke,
    planes: facePlanes(P),
    /** Colour value for a token, e.g. `ink` or `yellow-left`. */
    color(token) {
      if (token == null || token === "none") return "none";
      if (token.startsWith("#") || token.startsWith("rgb")) return token;
      if (fixed) return fixed[token] ?? token;
      return `var(--iso-${token},${fallback[token] ?? "#000"})`;
    },
    /** Colour of a material face: shade is top | left | right. */
    mat(material, shade = "top") {
      return ctx.color(`${material}-${shade}`);
    },
    /**
     * Paint attributes. Uses a style attribute when colours are CSS
     * variables (attributes cannot hold var()), plain attributes otherwise.
     * @param {{fill?:string, stroke?:string, sw?:number, opacity?:number, dash?:string, cap?:string, scaling?:boolean}} p
     */
    paint({ fill = "none", stroke = "none", sw, opacity, dash, cap = "round", scaling = false } = {}) {
      const f = ctx.color(fill), s = ctx.color(stroke);
      const parts = [];
      const prop = (k, v) => parts.push([k, v]);
      prop("fill", f);
      prop("stroke", s);
      if (s !== "none") {
        prop("stroke-width", sw ?? ctx.stroke);
        prop("stroke-linejoin", "round");
        prop("stroke-linecap", cap);
      }
      if (opacity != null) prop("opacity", opacity);
      if (dash) prop("stroke-dasharray", dash);
      const nonScaling = scaling ? "" : ' vector-effect="non-scaling-stroke"';
      if (f.startsWith("var(") || s.startsWith("var(")) {
        return `style="${parts.map(([k, v]) => `${k}:${v}`).join(";")}"${nonScaling}`;
      }
      return parts.map(([k, v]) => `${k}="${v}"`).join(" ") + nonScaling;
    },
    /** A unique id inside this SVG. */
    id(name) {
      seq += 1;
      return `${idPrefix}-${name}-${seq}`;
    },
    /** Ids shared by the whole SVG (filters), set by the scene. */
    defs: { soft: `${idPrefix}-soft` },
  };
  return ctx;
}
