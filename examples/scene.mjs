// Example spec for the isometric-scene skill:
//   node skills/isometric-scene/scripts/build-scene.mjs examples/scene.mjs --out out/scene
export default (kit) => ({
  title: "A request reaches the server",
  sceneOptions: { padding: [36, 28, 28, 28], grid: true, background: true },
  steps: [
    { title: "The user asks", text: "The user writes a request for a page." },
    { title: "The request travels", text: "The request crosses the network and reaches the server." },
    { title: "The server answers", text: "The server finds the page and sends it back to the user." },
  ],
  items() {
    const user = kit.character({ preset: "user", x: 0, y: 150, id: "user" });
    const rack = kit.serverRack({ x: 130, y: 40, id: "server" });
    return [
      user, rack,
      kit.arrow({ from: [0, 150, 30], to: [149, 74, 50], lift: 10, gap: 18, flow: true, steps: [2], id: "ask" }),
      kit.arrow({ from: [149, 74, 50], to: [0, 150, 30], lift: 10, gap: 18, flow: true, tone: "teal-top", steps: [3], id: "answer" }),
      { ...kit.packet({ x: 26, y: 150, z: 24, s: 14 }), layer: "overlay", bob: true, track: { 2: [109, -93, 72], 3: [0, 0, 0] }, id: "packet" },
      kit.pill({ at: [0, 150, 0], offset: [0, 26], text: "user", icon: "user" }),
      kit.pill({ at: [168, 74, 0], offset: [0, 22], text: "server", icon: "server" }),
      kit.pill({ at: user.head, offset: [0, -16], text: "page?", icon: "mail", tone: "yellow", steps: [1] }),
    ];
  },
});
