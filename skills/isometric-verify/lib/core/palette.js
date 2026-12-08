/**
 * Palette and themes. Every colour is a CSS custom property `--iso-<token>`,
 * so a page can switch light/dark (or restyle) without re-rendering.
 * Static exports resolve the same tokens to plain hex values.
 */

/** Base colours of the light theme. */
const LIGHT_BASE = {
  paper: "#f4ebe0",
  card: "#faf4ec",
  ink: "#1d1b18",
  "ink-soft": "#6f655a",
  grid: "#e4d7c6",
  shadow: "#5a4630",
  label: "#fdf9f3",
};

const DARK_BASE = {
  paper: "#1b1916",
  card: "#24211d",
  ink: "#f1e7d8",
  "ink-soft": "#a99c8a",
  grid: "#2f2a24",
  shadow: "#000000",
  label: "#2a2621",
};

/**
 * Materials: the top-face colour of each. Left and right faces are derived
 * (left a little darker, right darker still), as lit from the upper left.
 */
export const MATERIALS = {
  stone: "#efe8dd",
  metal: "#dcd8d1",
  panel: "#45413b",
  paperwhite: "#fdf8ef",
  yellow: "#f6cd82",
  green: "#c4e2a5",
  purple: "#d3c7f0",
  teal: "#58b9ab",
  red: "#ec6b5b",
  blue: "#a9cbee",
  skin: "#f3cba8",
  hair: "#4b3428",
  charcoal: "#4d4843",
  plum: "#6f5a8f",
};

export const SHADES = ["top", "left", "right"];

/** Parses #rrggbb. */
function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (c) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");

/** Mixes two hex colours; t = 0 gives a, t = 1 gives b. */
export function mix(a, b, t) {
  const A = rgb(a), B = rgb(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
}

function materialShades(base, theme) {
  const dark = theme === "dark";
  const top = dark ? mix(base, "#1b1916", 0.38) : base;
  const shadeTo = dark ? "#000000" : "#3a2c1c";
  return {
    top,
    left: mix(top, shadeTo, dark ? 0.16 : 0.1),
    right: mix(top, shadeTo, dark ? 0.3 : 0.2),
  };
}

/**
 * The full token map for a theme: `{ token: hex }`.
 * Material tokens are named `<material>-<shade>`, e.g. `yellow-left`.
 * @param {"light"|"dark"} theme
 */
export function palette(theme = "light") {
  const out = { ...(theme === "dark" ? DARK_BASE : LIGHT_BASE) };
  for (const [name, hex] of Object.entries(MATERIALS)) {
    const s = materialShades(hex, theme);
    for (const k of SHADES) out[`${name}-${k}`] = s[k];
  }
  return out;
}

export const THEMES = Object.freeze({ light: palette("light"), dark: palette("dark") });

const decl = (map) => Object.entries(map).map(([k, v]) => `--iso-${k}:${v};`).join("");

/**
 * CSS that defines every token for both themes.
 * Light applies to `light` selector, dark to `dark` selector.
 */
export function themeCSS({ light = ":root,[data-iso-theme=\"light\"]", dark = "[data-iso-theme=\"dark\"]" } = {}) {
  return `${light}{${decl(THEMES.light)}}\n${dark}{${decl(THEMES.dark)}}\n`;
}

/** The font stack used by every label. */
export const FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
