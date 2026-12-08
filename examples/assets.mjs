// Example spec for the isometric-asset skill:
//   node skills/isometric-asset/scripts/render.mjs examples/assets.mjs --out out/assets
export default (kit) => {
  // A custom item: a kiosk with a screen on its front face.
  function kiosk({ x = 0, y = 0, id } = {}) {
    const w = 30, d = 24, h = 56;
    return {
      kind: "kiosk", id,
      box: { x, y, z: 0, w, d, h },
      shadow: (ctx) => kit.groundShadow(ctx, { x, y, w, d }),
      render(ctx) {
        let out = kit.roundedBox(ctx, { x, y, z: 0, w, d, h, r: 3, material: "blue" });
        out += kit.onFace(ctx, "left", x, y + d, h,
          `<rect x="5" y="8" width="${w - 10}" height="18" rx="2" ${ctx.paint({ fill: "panel-left", stroke: "ink", sw: 1 })}/>`);
        return out;
      },
    };
  }
  return {
    "db-server": () => [
      kit.serverRack({ units: 3, light: "blue-top" }),
      kit.pill({ at: [38, 34, 0], offset: [0, 22], text: "database", icon: "server" }),
    ],
    vault: () => {
      const base = kit.pedestal({ x: 0, y: 0, w: 60, d: 60, h: 14 });
      return [
        base,
        kit.padlock({ x: 21, y: 25, z: 14 }),
        kit.pill({ at: [60, 60, 0], offset: [0, 24], text: "vault", icon: "lock", tone: "yellow" }),
      ];
    },
    kiosk: () => kiosk(),
    "city-block": () => [
      kit.block({ x: 0, y: 0, w: 60, d: 40, h: 30, material: "purple" }),
      kit.block({ x: 70, y: 0, w: 40, d: 40, h: 60, material: "teal" }),
      kit.pillar({ x: 30, y: 70, r: 10, h: 40, material: "yellow" }),
      kiosk({ x: 80, y: 60 }),
    ],
  };
};
