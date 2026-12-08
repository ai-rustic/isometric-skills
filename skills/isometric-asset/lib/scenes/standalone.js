/**
 * A step scene as one self-contained HTML page: the SVG, the stylesheet and
 * a small inline player. No module loading, so it opens from file:// too.
 */

import { buildScene } from "../core/scene.js";
import { esc } from "../core/context.js";
import { stageCSS, stepperMarkup, attachStepper } from "./stepper.js";

/**
 * @param {object} def step scene definition
 * @param {object} [opts]
 * @param {string} [opts.fontCSS] extra CSS, e.g. embedded @font-face rules
 * @param {object} [opts.labels] button and counter text, see STEP_LABELS
 * @param {"auto"|"light"|"dark"} [opts.theme] "auto" follows the system setting
 * @param {string} [opts.lang] document language
 * @param {string} [opts.idPrefix]
 * @returns {string} HTML
 */
export function standaloneSceneHTML(def, opts = {}) {
  const scene = buildScene(def.items(), { ...def.sceneOptions, idPrefix: opts.idPrefix ?? "iso-scene", title: def.title });
  const theme = opts.theme ?? "auto";
  const pick = theme === "auto"
    ? `document.documentElement.dataset.isoTheme=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";`
    : "";
  return `<!doctype html>
<html lang="${esc(opts.lang ?? "en")}" data-iso-theme="${theme === "dark" ? "dark" : "light"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(def.title)}</title>
<link rel="icon" href="data:,">
<script>${pick}</script>
<style>${opts.fontCSS ?? ""}
${stageCSS()}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--iso-paper);padding:24px;box-sizing:border-box}
.iso-stage{width:min(960px,100%)}
</style>
</head>
<body>
${stepperMarkup(def, scene.svg, opts.labels)}
<script>
${attachStepper.toString()}
window.isoStepper = attachStepper(document.querySelector(".iso-stage"), 1);
window.__isoReady = true;
</script>
</body>
</html>
`;
}
