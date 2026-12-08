/**
 * Node only: the JetBrains Mono @font-face rules with the font files inlined
 * as data URIs, so a page or SVG made by the skills shows the same font on
 * any machine. Font licence: lib/fonts/OFL.txt (SIL Open Font License 1.1).
 */

import { readFileSync } from "node:fs";

const DIR = new URL("../fonts/", import.meta.url);

let cached = null;

/** CSS with every @font-face rule of lib/fonts/fonts.css, files inlined. */
export function embeddedFontCSS() {
  if (cached) return cached;
  const css = readFileSync(new URL("fonts.css", DIR), "utf8");
  cached = css.replace(/url\(\.\/([^)]+\.woff2)\)/g, (_, file) =>
    `url(data:font/woff2;base64,${readFileSync(new URL(file, DIR)).toString("base64")})`);
  return cached;
}
