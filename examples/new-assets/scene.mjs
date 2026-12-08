// Step scene: a user works on a laptop, the data goes up to the cloud, and
// the cloud stores it in a database. Mixes the new assets (laptop, cloud,
// database from ./new-assets.mjs) with built-in ones (figurine, desk block,
// data packet, pills, arrows).
//
//   node skills/isometric-scene/scripts/build-scene.mjs examples/new-assets/scene.mjs --out out/new

import { makeAssets } from "./new-assets.mjs";

// World layout (x runs down-right, y down-left). Flow on screen: bottom-left → top-right.
const USER = [0, 176];
const DESK = { x: 36, y: 122, w: 56, d: 42, h: 20 };
const LAPTOP = { x: DESK.x + 6, y: DESK.y + 7, z: DESK.h };
const CLOUD = { x: 150, y: 70, z: 96 };
const DB = { x: 270, y: -14 };

export default (kit) => {
  const { laptop, cloud, database } = makeAssets(kit);

  // Where the data packet floats on each step (back corner of the packet).
  const P = 12;
  const STATIONS = {
    1: [LAPTOP.x + 22 - P / 2, LAPTOP.y + 2, LAPTOP.z + 52],   // floating clear above the laptop lid
    2: [CLOUD.x - P / 2, CLOUD.y - P / 2, CLOUD.z + 44],       // on top of the cloud
    3: [DB.x - P / 2, DB.y - P / 2, 50],                        // dropping into the database
  };
  const delta = (s) => STATIONS[s].map((v, i) => v - STATIONS[1][i]);

  return {
    title: "Saving a file from a laptop to a cloud database",
    sceneOptions: { padding: [40, 32, 32, 32], grid: true, background: true },
    steps: [
      {
        title: "The user works on the laptop",
        text: "The user edits a file on the laptop. For now the data lives only on this one device.",
      },
      {
        title: "The data goes up to the cloud",
        text: "The laptop sends the file over the internet to the cloud, so it no longer depends on the laptop.",
      },
      {
        title: "The cloud stores it",
        text: "The cloud writes the file into its database. The data is kept safe, even if the laptop is lost.",
      },
    ],
    items() {
      const user = kit.character({ preset: "user", x: USER[0], y: USER[1], id: "user" });
      const desk = kit.block({ ...DESK, r: 4, material: "stone", id: "desk" });
      const pc = laptop({ ...LAPTOP, id: "laptop" });
      const sky = cloud({ ...CLOUD, id: "cloud" });
      const db = database({ ...DB, id: "database" });

      // Arrow end points: laptop screen, cloud underside, database top.
      const fromLaptop = [LAPTOP.x + 22, LAPTOP.y + 4, LAPTOP.z + 30];
      const cloudLow = [CLOUD.x, CLOUD.y, CLOUD.z];
      const cloudLeft = [CLOUD.x - 19, CLOUD.y + 19, CLOUD.z + 8];
      const above = [STATIONS[2][0] + P / 2, STATIONS[2][1] + P / 2, STATIONS[2][2] + P];
      const cloudRight = [CLOUD.x + 14, CLOUD.y - 14, CLOUD.z + 10];
      const dbTop = [DB.x, DB.y, db.top[2]];

      return [
        user, desk, pc, sky, db,
        kit.arrow({ from: fromLaptop, to: cloudLeft, lift: 12, gap: 8, flow: true, tone: "teal-top", steps: [2], layer: "overlay", id: "upload" }),
        kit.arrow({ from: cloudRight, to: dbTop, lift: 14, gap: 16, flow: true, tone: "blue-right", steps: [3], layer: "overlay", id: "store" }),
        // The data: one packet that glides laptop → cloud → database.
        {
          ...kit.packet({ x: STATIONS[1][0], y: STATIONS[1][1], z: STATIONS[1][2], s: P }),
          layer: "overlay",
          bob: true,
          track: { 1: [0, 0, 0], 2: delta(2), 3: delta(3) },
          id: "data",
        },
        // Name labels.
        kit.pill({ at: [USER[0], USER[1], 0], offset: [0, 26], text: "user", icon: "user" }),
        kit.pill({ at: [DESK.x + DESK.w, DESK.y + DESK.d, 0], offset: [0, 24], text: "laptop" }),
        kit.pill({ at: [CLOUD.x, CLOUD.y, CLOUD.z], offset: [0, 30], text: "cloud", icon: "signal", tone: "blue" }),
        kit.pill({ at: [DB.x + 20, DB.y + 20, 0], offset: [0, 24], text: "database", icon: "server" }),
        // What happens on each step.
        kit.pill({ at: user.head, offset: [0, -16], text: "editing", icon: "packet", tone: "teal", steps: [1] }),
        kit.pill({ at: above, offset: [0, -22], text: "uploading", icon: "signal", tone: "yellow", steps: [2] }),
        kit.pill({ at: dbTop, offset: [0, -48], text: "saved", icon: "check", tone: "green", steps: [3] }),
      ];
    },
  };
};
