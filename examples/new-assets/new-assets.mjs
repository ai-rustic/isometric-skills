// Three new isometric assets in the house style of the isometric-asset skill:
// a laptop, a database (a stack of disks) and a cloud. A fresh agent session
// drew them with only the skills installed; see docs/trial-run.md.
//
//   node skills/isometric-asset/scripts/render.mjs examples/new-assets/new-assets.mjs --reference default --out out/new
//
// `makeAssets(kit)` returns the factories so a scene spec can reuse them.

export function makeAssets(kit) {
  /**
   * Laptop. Parts:
   *   base   → rounded box 44 × 30 × 3, r 2, metal (keyboard + trackpad drawn on its top)
   *   lid    → prism (40 × 28 slab, 2 thick) hinged at the back edge, tilted back 15°, metal
   *   screen → panel inset drawn on the lid's front face with onPlane (teal code lines = accent)
   * Size class: device (style-guide §6). Colour role: metal = machine, panel = dark inset.
   * @param {object} [o]
   * @param {number} [o.x] @param {number} [o.y] back corner of the base
   * @param {number} [o.z] height it stands at (on a desk); no shadow when z > 0
   * @param {string} [o.material] body material ("metal")
   * @param {string} [o.accent] colour token of the lines on the screen ("teal-top")
   * @param {string} [o.id]
   */
  function laptop(o = {}) {
    const x = o.x ?? 0, y = o.y ?? 0, z = o.z ?? 0;
    const w = 44, d = 30, h = 3;
    const material = o.material ?? "metal";
    const accent = o.accent ?? "teal-top";
    // Lid geometry: hinge just inside the back edge, 28 long, leaning back 15°.
    const L = 28, tilt = 15 * Math.PI / 180, t = 2;
    const back = -L * Math.sin(tilt), up = L * Math.cos(tilt);  // -7.25, 27.05
    const nrm = [0, Math.cos(tilt), Math.sin(tilt)];                // lid front normal
    const hy = y + 1.5, hz = z + h;                                 // hinge line
    const lx0 = x + 2, lx1 = x + w - 2;
    const lid = [[lx0, hy, hz], [lx1, hy, hz], [lx1, hy + back, hz + up], [lx0, hy + back, hz + up]];
    const dir = nrm.map((v) => v * t);
    const top = z + h + up + dir[2];
    return {
      kind: "laptop",
      id: o.id,
      attrs: o.attrs,
      laptopTop: [x + w / 2, y + d / 2, top],
      screen: [x + w / 2, hy + back / 2, hz + up / 2],
      box: { x, y: Math.floor(hy + back), z, w, d: y + d - Math.floor(hy + back), h: Math.ceil(top - z) },
      shadow: z > 0 ? undefined : (ctx) => kit.groundShadow(ctx, { x, y, w, d, r: 2 }),
      render(ctx) {
        let out = "";
        // 1. Base slab.
        out += kit.roundedBox(ctx, { x, y, z, w, d, h, r: 2, material });
        // 2. Keyboard and trackpad on the base top (origin = back corner of the top).
        const kx = 5, ky = 6, kw = w - 10, kh = 12;
        let deck = `<rect x="${kx}" y="${ky}" width="${kw}" height="${kh}" rx="1.2" ${ctx.paint({ fill: "panel-left", stroke: "ink", sw: 0.9 })}/>`;
        for (let i = 0; i < 3; i++) {
          deck += `<path d="M${kx + 2} ${ky + 2.6 + i * 3.4}h${kw - 4}" ${ctx.paint({ stroke: `${material}-top`, sw: 1.7, dash: "2.6 1.2" })}/>`;
        }
        deck += `<rect x="${w / 2 - 7}" y="${ky + kh + 3}" width="14" height="7" rx="1.2" ${ctx.paint({ fill: `${material}-left`, stroke: "ink", sw: 0.8 })}/>`;
        out += kit.onFace(ctx, "top", x, y, z + h, deck);
        // 3. Lid, drawn after the base: it stands on the base's back edge.
        out += kit.prism(ctx, { pts: lid, dir, material });
        // 4. Screen on the lid's front face. Origin = its top-left corner, +y runs down the lid.
        const origin = [lx0, hy + back + dir[1], hz + up + dir[2]];
        const v = [0, -back / L, -up / L];
        const sw = lx1 - lx0, sh = L;
        let scr = `<rect x="3" y="3" width="${sw - 6}" height="${sh - 7}" rx="1.5" ${ctx.paint({ fill: "panel-left", stroke: "ink", sw: 1 })}/>`;
        const lines = [16, 22, 11, 19];
        lines.forEach((len, i) => {
          scr += `<path d="M${7 + (i === 1 || i === 2 ? 4 : 0)} ${8 + i * 4}h${len}" ${ctx.paint({ stroke: i === 3 ? "metal-top" : accent, sw: 1.6 })}/>`;
        });
        out += kit.onPlane(ctx, origin, [1, 0, 0], v, scr);
        return out;
      },
    };
  }

  /**
   * Database: a stack of disks. Parts:
   *   3 disks   → cylinders r 20, h 11, blue (data)
   *   2 spacers → cylinders r 16, h 3, panel (dark inset between the disks)
   *   details   → a status light and a hairline on each disk's front (onPlane on the
   *               tangent plane), a platter ring on the top disk
   * Size class: device (footprint 40, height 39). Colour role: blue = data; accent green light.
   * Placed by the centre of its foot, like other round things.
   * @param {object} [o]
   * @param {number} [o.x] @param {number} [o.y] centre of the foot
   * @param {number} [o.disks] number of disks (3)
   * @param {string} [o.material] disk material ("blue")
   * @param {string} [o.light] status-light token ("green-top")
   * @param {string} [o.id]
   */
  function database(o = {}) {
    const cx = o.x ?? 0, cy = o.y ?? 0;
    const r = 20, dh = 11, gap = 3, n = o.disks ?? 3;
    const material = o.material ?? "blue";
    const light = o.light ?? "green-top";
    const H = n * dh + (n - 1) * gap;
    const c45 = Math.SQRT1_2;
    return {
      kind: "database",
      id: o.id,
      attrs: o.attrs,
      top: [cx, cy, H],
      box: { x: cx - r, y: cy - r, z: 0, w: 2 * r, d: 2 * r, h: H },
      shadow: (ctx) => kit.groundShadow(ctx, { x: cx - r, y: cy - r, w: 2 * r, d: 2 * r, round: true }),
      render(ctx) {
        let out = "";
        for (let i = 0; i < n; i++) {
          const z0 = i * (dh + gap);
          if (i > 0) out += kit.cylinder(ctx, { cx, cy, z: z0 - gap, r: r - 4, h: gap, material: "panel" });
          out += kit.cylinder(ctx, { cx, cy, z: z0, r, h: dh, material });
          // Front detail on the tangent plane at the point nearest the viewer (45°).
          const front = [cx + r * c45, cy + r * c45, z0 + dh];
          const u = [c45, -c45, 0], v = [0, 0, -1];
          out += kit.onPlane(ctx, front, u, v,
            `<path d="M-11 ${dh / 2}h12" ${ctx.paint({ stroke: "ink", sw: 0.9, opacity: 0.45 })}/>` +
            `<circle cx="6" cy="${dh / 2}" r="1.7" ${ctx.paint({ fill: i === n - 1 ? "yellow-top" : light, stroke: "ink", sw: 0.6 })}/>`);
        }
        // Platter ring on the top.
        out += kit.onFace(ctx, "top", cx, cy, H,
          `<circle r="${r * 0.55}" ${ctx.paint({ stroke: "ink", sw: 0.9, opacity: 0.4 })}/>` +
          `<circle r="2.2" ${ctx.paint({ fill: `${material}-right`, stroke: "ink", sw: 0.8 })}/>`);
        return out;
      },
    };
  }

  /**
   * Cloud. Parts:
   *   underside → cylinder r 22, h 7, blue: the flat bottom band of the cloud
   *   puffs     → 5 spheres r 10 – 15, blue-top: three in a back row spread along the
   *               screen-horizontal direction (world (1, -1)), the biggest in the middle
   *               so the silhouette peaks there, and two smaller ones in front
   * Size class: device (about 74 wide on screen, 40 high). Colour role: blue = network / cloud.
   * Floats: default z 40 and no ground shadow. Placed by the centre of its underside.
   * @param {object} [o]
   * @param {number} [o.x] @param {number} [o.y] centre of the underside
   * @param {number} [o.z] height of the underside bottom (40)
   * @param {string} [o.material] ("blue")
   * @param {string} [o.id]
   */
  function cloud(o = {}) {
    const cx = o.x ?? 0, cy = o.y ?? 0, z = o.z ?? 40;
    const R = 22, h = 7;
    const material = o.material ?? "blue";
    const zt = z + h;
    const S = Math.SQRT1_2;
    // s: offset along the screen-horizontal direction; t: offset toward the viewer.
    const at = (s, t) => [cx + (s + t) * S, cy + (t - s) * S];
    const puffs = [
      { s: -19, t: 0, dz: 1, r: 11 },
      { s: 0, t: -3, dz: 8, r: 15, shine: true },
      { s: 19, t: 0, dz: 1, r: 11 },
      { s: -6, t: 9, dz: 0, r: 11 },
      { s: 9, t: 9, dz: -1, r: 10 },
    ].map((p) => { const [px, py] = at(p.s, p.t); return { cx: px, cy: py, cz: zt + p.dz, r: p.r, shine: !!p.shine }; })
      .sort((a, b) => (a.cx + a.cy + a.cz) - (b.cx + b.cy + b.cz));
    // Box: union of the underside and every puff's bounding cube.
    const ext = puffs.flatMap((p) => [[p.cx - p.r, p.cy - p.r, p.cz - p.r], [p.cx + p.r, p.cy + p.r, p.cz + p.r]]);
    ext.push([cx - R, cy - R, z], [cx + R, cy + R, zt]);
    const lo = [0, 1, 2].map((i) => Math.floor(Math.min(...ext.map((e) => e[i]))));
    const hi = [0, 1, 2].map((i) => Math.ceil(Math.max(...ext.map((e) => e[i]))));
    return {
      kind: "cloud",
      id: o.id,
      attrs: o.attrs,
      bottom: [cx, cy, z],
      top: [cx, cy, hi[2]],
      box: { x: lo[0], y: lo[1], z: lo[2], w: hi[0] - lo[0], d: hi[1] - lo[1], h: hi[2] - lo[2] },
      shadow: undefined,
      render(ctx) {
        let out = kit.cylinder(ctx, { cx, cy, z, r: R, h, material });
        for (const p of puffs) out += kit.sphere(ctx, { ...p, fill: `${material}-top` });
        return out;
      },
    };
  }

  return { laptop, database, cloud };
}

export default (kit) => {
  const { laptop, database, cloud } = makeAssets(kit);
  return {
    laptop: () => laptop(),
    database: () => database(),
    cloud: () => cloud(),
    // Scale check: the new assets next to the figurine and a server rack.
    "family-lineup": () => [
      kit.character({ preset: "user", x: 0, y: 110 }),
      laptop({ x: 30, y: 70 }),
      cloud({ x: 120, y: 20, z: 70 }),
      database({ x: 150, y: 60 }),
      kit.serverRack({ x: 210, y: -20 }),
    ],
  };
};
