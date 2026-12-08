// A deliberately broken asset: its declared box is far smaller than what it draws.
export default (kit) => ({
  liar: () => ({
    kind: "liar", id: "liar",
    box: { x: 0, y: 0, z: 0, w: 4, d: 4, h: 4 },
    render: (ctx) => kit.roundedBox(ctx, { x: 0, y: 0, z: 0, w: 60, d: 60, h: 60, material: "red" }),
  }),
});
