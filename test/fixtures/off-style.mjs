// A deliberately off-style asset: raw hex colour, a rotated part, a thick
// coloured line with no ink outline, and no ground shadow.
export default (kit) => ({
  "off-style": () => ({
    kind: "off-style", id: "off",
    box: { x: 0, y: 0, z: 0, w: 30, d: 30, h: 20 },
    render(ctx) {
      const [sx, sy] = ctx.P(15, 15, 20);
      return kit.roundedBox(ctx, { x: 0, y: 0, z: 0, w: 30, d: 30, h: 20, material: "blue" }) +
        `<rect x="${sx - 6}" y="${sy - 6}" width="12" height="6" fill="#ff00ff" transform="rotate(15 ${sx} ${sy})"/>` +
        `<path d="M${sx - 10} ${sy + 10}L${sx + 10} ${sy + 10}" ${ctx.paint({ stroke: "red-top", sw: 4 })}/>`;
    },
  }),
});
