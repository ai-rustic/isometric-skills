/**
 * Asset catalog. Every asset is a factory that returns a scene item; use
 * `toSVG(item)` (or `assetSVG(name)`) to get a standalone SVG string.
 */

import { toSVG } from "../core/scene.js";
import { serverRack } from "./server-rack.js";
import { bank } from "./bank.js";
import { character, CHARACTER_PRESETS } from "./character.js";
import { envelope, packet, padlock } from "./message.js";
import { pill, arrow, pillWidth } from "./annotations.js";
import { icon, ICONS } from "./icons.js";
import { block, pillar, pedestal } from "./primitives.js";

export { block, pillar, pedestal, serverRack, bank, character, CHARACTER_PRESETS, envelope, packet, padlock, pill, arrow, pillWidth, icon, ICONS };

/**
 * Named examples: each returns the items for one asset sheet entry.
 * The preview page and the SVG export both read this list.
 */
export const CATALOG = {
  block: () => block({ material: "yellow" }),
  pillar: () => pillar({ material: "teal" }),
  pedestal: () => [pedestal({ x: 0, y: 0, round: true, material: "stone" }), block({ x: 18, y: 18, z: 14, w: 20, d: 20, h: 20, material: "purple" })],
  "server-rack": () => serverRack(),
  bank: () => bank(),
  "character-user": () => character({ preset: "user" }),
  "character-listener": () => character({ preset: "listener" }),
  "character-attacker": () => character({ preset: "attacker" }),
  "character-clerk": () => character({ preset: "clerk" }),
  envelope: () => envelope({ seal: true }),
  "envelope-scrambled": () => envelope({ scrambled: true }),
  packet: () => packet(),
  "padlock-locked": () => padlock({ locked: true }),
  "padlock-open": () => padlock({ locked: false }),
  "label-pill": () => pill({ at: [0, 0, 0], text: "balance?", icon: "mail" }),
  "label-pill-tones": () => [
    pill({ at: [0, 0, 0], offset: [0, -42], text: "user", icon: "user", tone: "teal" }),
    pill({ at: [0, 0, 0], offset: [0, -14], text: "locked", icon: "lock", tone: "yellow" }),
    pill({ at: [0, 0, 0], offset: [0, 14], text: "x9#Qa%", icon: "noise", tone: "purple" }),
    pill({ at: [0, 0, 0], offset: [0, 42], text: "attacker", icon: "hood", tone: "red" }),
  ],
  "dashed-arrow": () => [
    packet({ x: 0, y: 0, s: 16 }),
    packet({ x: 90, y: 0, s: 16, material: "green" }),
    arrow({ from: [8, 8, 8], to: [98, 8, 8], lift: 14, gap: 16 }),
  ],
};

/** Standalone SVG of a catalog entry. */
export function assetSVG(name, opts = {}) {
  const make = CATALOG[name];
  if (!make) throw new Error(`Unknown asset: ${name}`);
  return toSVG(make(), { padding: 20, title: name, idPrefix: `iso-${name}`, ...opts });
}
