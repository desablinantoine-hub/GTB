/* La Combine — la ville : quartier « Les Lilas » agrandi (16 blocs) + horizon des autres quartiers. */
WORLD.buildDistrict = function () {
  "use strict";
  const { std, boxUV, planeUV, Builder } = WORLD;
  const { rnd, pick } = TX;
  const PI = Math.PI;
  const G = new THREE.Group(), B = Builder(), acts = [], blocks = [], nightMats = [], lamps = [], npcSpots = [], parked = [];
  const LINES = [-192, -128, -64, 0, 64, 128, 192], EDGE = 196;   // grille compacte : 64 m entre deux rues
  const hwZ = z => z === 0 ? 5 : 4;   // demi-largeur des rues est-ouest
  const hwX = x => x === 0 ? 4 : 4;   // demi-largeur des rues nord-sud
  /* Réseau de toute la ville. XL : rues nord-sud (x = L, de z = a à b). ZL : rues est-ouest (z = L, de x = a à b).
     Les Lilas au centre, Les Hauts au nord, la zone industrielle et le port au sud, le quartier d'affaires à l'est. */
  const XL = LINES.map(L => ({ L, a: -196, b: 196 }));
  const ZL = LINES.map(L => ({ L, a: -196, b: 196 }));
  const DISTRICTS = [
    { id: "hauts", name: "Les Hauts", x0: -200, x1: 64, z0: -200, z1: -64 },
    { id: "indus", name: "Zone industrielle", x0: -200, x1: 200, z0: 128, z1: 240 },
    { id: "affaires", name: "Quartier d'affaires", x0: 64, x1: 200, z0: -200, z1: 128 },
    { id: "lilas", name: "Les Lilas", x0: -200, x1: 64, z0: -64, z1: 128 }
  ];
  const districtAt = (x, z) => DISTRICTS.find(d => x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1);
  const blk = (x0, x1, z0, z1, h) => blocks.push([x0, x1, z0, z1, h === undefined ? 99 : h]);
  const DOORS = []; // portes et vitrines : rien ne doit être planté devant

  /* ---------- matériaux ---------- */
  const as = TX.asphalt(), sw = TX.sidewalk(), di = TX.dirt(), co = TX.concrete(), co2 = TX.concrete("#9c968c"), br = TX.brick(), gr = TX.grass();
  const asphaltM = std({ map: as.map, roughnessMap: as.roughnessMap, bumpMap: as.bumpMap, bumpScale: .03, roughness: 1 });
  const sideM = std({ map: sw.map, bumpMap: sw.bumpMap, bumpScale: .02, roughness: .85 });
  const dirtM = std({ map: di.map, bumpMap: di.bumpMap, bumpScale: .05 }); di.map.repeat.set(120, 120); di.bumpMap.repeat.set(120, 120);
  const concM = std({ map: co.map, bumpMap: co.bumpMap, bumpScale: .03 });
  const conc2M = std({ map: co2.map, bumpMap: co2.bumpMap, bumpScale: .03 });
  const brickM = std({ map: br.map, bumpMap: br.bumpMap, bumpScale: .04 });
  const grassM = std({ map: gr.map, bumpMap: gr.bumpMap, bumpScale: .05 });
  const paintM = std({ color: 0xe8e6df, roughness: .6 }), yellowM = std({ color: 0xe0b020, roughness: .6 });
  const metalM = std({ color: 0x3a3d40, metalness: .7, roughness: .45 }), rustM = std({ color: 0x6b3f25, metalness: .4, roughness: .8 });
  const roofM = std({ color: 0x3b3a38, roughness: .95 }), groundFloorM = std({ map: TX.concrete("#6e655b").map, roughness: .9 });
  const facadeMat = (style) => { const f = TX.facade(style); const m = std({ map: f.map, bumpMap: f.bumpMap, bumpScale: .03, emissiveMap: f.emissiveMap, emissive: 0xffffff, emissiveIntensity: 0 }); nightMats.push(m); m.userData.tile = [f.tileW, f.tileH]; return m; };
  const fac = { hlm: facadeMat("hlm"), hlm2: facadeMat("hlm"), tour: facadeMat("tour"), anc1: facadeMat("ancien"), anc2: facadeMat("ancien"), anc3: facadeMat("ancien"), anc4: facadeMat("ancien"), far: facadeMat("lointain") };
  const ANC = [fac.anc1, fac.anc2, fac.anc3, fac.anc4];
  const fac2 = (style) => { const f = TX.facade2(style); const glass = style === "verre"; const m = std({ map: f.map, bumpMap: f.bumpMap, bumpScale: glass ? .005 : .03, emissiveMap: f.emissiveMap, emissive: 0xffffff, emissiveIntensity: 0, roughness: glass ? .12 : .8, metalness: glass ? .55 : 0 }); nightMats.push(m); m.userData.tile = [f.tileW, f.tileH]; m.userData.style = style; if (glass) m.userData.office = true; return m; };
  const zincM = std({ color: 0x5f6973, metalness: .55, roughness: .4 });
  const stoneGF = std({ map: TX.tex(TX.canvas(256, 256, (g, w, h) => { g.fillStyle = "#cdbfa2"; g.fillRect(0, 0, w, h); TX.noise(g, w, h, 8000, .07); g.fillStyle = "rgba(90,75,55,.45)"; for (let y = 0; y < h; y += 21) g.fillRect(0, y, w, 3); for (let x = 20; x < w; x += 86) { g.fillStyle = "#2b2a28"; g.fillRect(x, 70, 46, 186); g.fillStyle = "rgba(255,255,255,.08)"; g.fillRect(x + 4, 74, 12, 180); } })), roughness: .75 });
  const lobbyM = std({ map: TX.tex(TX.canvas(256, 256, (g, w, h) => { g.fillStyle = "#1d2a33"; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = "rgba(160,200,220," + (Math.random() * .2 + .1) + ")"; g.fillRect(x + 2, 0, 28, h); } g.fillStyle = "#8a9096"; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h); g.fillRect(0, 0, w, 8); })), roughness: .15, metalness: .4 });
  const corniceM = std({ color: 0xd8cbb0, roughness: .8 });
  const tileM = std({ map: TX.tex(TX.canvas(256, 256, (g, w, h) => { for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 * 8; x < w + 16; x += 16) { const v = TX.rnd(-18, 18); g.fillStyle = "rgb(" + (176 + v) + "," + (84 + v / 2) + "," + (52 + v / 3) + ")"; g.beginPath(); g.ellipse(x, y + 10, 8, 9, 0, 0, Math.PI); g.fill(); } TX.noise(g, w, h, 6000, .15); for (let i = 0; i < 10; i++) TX.stain(g, TX.rnd(0, w), TX.rnd(0, h), 30, "rgba(40,40,30,.35)"); }), true, [6, 6]), roughness: .85 });
  const corr = (c) => { const t = TX.corrugated(c); return std({ map: t.map, bumpMap: t.bumpMap, bumpScale: .05, metalness: .3, roughness: .7 }); };
  const corrM = [corr("#7d8288"), corr("#8a3a2a"), corr("#2f5a7a"), corr("#3f6b3a"), corr("#b08a2a")];

  /* ---------- sol, rues, trottoirs, marquages (réseau routier de toute la ville) ---------- */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1036), dirtM); ground.rotation.x = -PI / 2; ground.position.z = -282; ground.receiveShadow = true; G.add(ground);
  const shore = new THREE.Mesh(new THREE.PlaneGeometry(1600, 360), dirtM); shore.rotation.x = -PI / 2; shore.position.z = 880; shore.receiveShadow = true; G.add(shore);
  const flat = (w, d, mat, x, z, y, tw, th) => B.add(planeUV(w, d, tw || 20, th || 20), mat, x, y || .02, z, 0, -PI / 2);
  const walk = (x0, x1, z0, z1) => { const w = x1 - x0, d = z1 - z0; if (w <= .3 || d <= .3) return; B.add(boxUV(w, .15, d, 4, 4), sideM, (x0 + x1) / 2, .075, (z0 + z1) / 2); };
  const nearLine = (v, pad) => LINES.some(L => Math.abs(v - L) < pad);
  // croisements d'une ligne : lignes perpendiculaires qui la coupent ; side = côté (+1/-1) où la route continue
  const crossOf = (ln, perp, hwSelf, side) => perp.filter(p => p.a <= ln.L + .5 && p.b >= ln.L - .5 && p.L >= ln.a - .5 && p.L <= ln.b + .5 && (side === undefined || (side > 0 ? p.b > ln.L + hwSelf + .5 : p.a < ln.L - hwSelf - .5))).map(p => p.L).sort((u, v) => u - v);
  const segsOf = (ln, cr, hwC, pad) => { const out = []; let s0 = ln.a; cr.forEach(c => { out.push([s0, c - hwC(c) - pad]); s0 = c + hwC(c) + pad; }); out.push([s0, ln.b]); return out.filter(([u, v]) => v - u > .5); };
  ZL.forEach(z => flat(z.b - z.a, hwZ(z.L) * 2, asphaltM, (z.a + z.b) / 2, z.L, .02));
  XL.forEach(x => flat(hwX(x.L) * 2, x.b - x.a, asphaltM, x.L, (x.a + x.b) / 2, .021));
  ZL.forEach(z => { const h = hwZ(z.L); [1, -1].forEach(sd => segsOf(z, crossOf(z, XL, h, sd), hwX, 0).forEach(([u, v]) => sd > 0 ? walk(u, v, z.L + h, z.L + h + 3) : walk(u, v, z.L - h - 3, z.L - h))); });
  XL.forEach(x => { const h = hwX(x.L); [1, -1].forEach(sd => segsOf(x, crossOf(x, ZL, h, sd), hwZ, 3).forEach(([u, v]) => sd > 0 ? walk(x.L + h, x.L + h + 3, u, v) : walk(x.L - h - 3, x.L - h, u, v))); });
  ZL.forEach(z => { const cr = crossOf(z, XL); for (let x = z.a + 3; x < z.b - 3; x += 6) if (!cr.some(c => Math.abs(x - c) < 9)) B.add(new THREE.PlaneGeometry(3, .15), paintM, x, .03, z.L, 0, -PI / 2); });
  XL.forEach(xl => { const cr = crossOf(xl, ZL); for (let z = xl.a + 3; z < xl.b - 3; z += 6) if (!cr.some(c => Math.abs(z - c) < 10)) B.add(new THREE.PlaneGeometry(.15, 3), paintM, xl.L, .031, z, 0, -PI / 2); });
  const NODES = []; // intersections
  XL.forEach(xl => crossOf(xl, ZL).forEach(Z => { const zl = ZL.find(q => q.L === Z), X = xl.L, hx = hwX(X), hz = hwZ(Z);
    NODES.push({ X, Z, four: zl.b - X > 6 && X - zl.a > 6 && xl.b - Z > 6 && Z - xl.a > 6 });
    [1, -1].forEach(sd => { const px = X + sd * (hx + 1.8); if (px > zl.a + 1 && px < zl.b - 1) for (let i = -hz + .6; i < hz; i += 1.1) B.add(new THREE.PlaneGeometry(2.4, .5), paintM, px, .032, Z + i, 0, -PI / 2);
      const pz = Z + sd * (hz + 1.8); if (pz > xl.a + 1 && pz < xl.b - 1) for (let i = -hx + .6; i < hx; i += 1.1) B.add(new THREE.PlaneGeometry(.5, 2.4), paintM, X + i, .033, pz, 0, -PI / 2); });
  }));
  const manM = std({ color: 0x2a2a2a, metalness: .6, roughness: .5 });
  for (let i = 0; i < 120; i++) { const z = pick(ZL); B.add(new THREE.CylinderGeometry(.35, .35, .02, 14), manM, rnd(z.a + 4, z.b - 4), .03, z.L + rnd(-2, 2)); }

  /* ---------- outils de construction ---------- */
  function building(x0, x1, z0, z1, floors, mat, gh) {
    const w = x1 - x0, d = z1 - z0, h = floors * 3, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, t = mat.userData.tile;
    B.add(boxUV(w, h, d, t[0], t[1]), mat, cx, gh + h / 2, cz);
    if (gh > 0) B.add(boxUV(w, gh, d, 6, 6), mat.userData.style === "haussmann" || mat.userData.style === "podium" ? stoneGF : mat.userData.style === "verre" ? lobbyM : groundFloorM, cx, gh / 2, cz);
    B.add(new THREE.BoxGeometry(w + .3, .4, d + .3), roofM, cx, gh + h + .2, cz);
    B.add(new THREE.BoxGeometry(w + .12, .25, d + .12), conc2M, cx, gh + .05, cz); // bandeau
    blk(x0, x1, z0, z1); B.add(new THREE.CylinderGeometry(.06, .06, gh + h, 6), metalM, x0 + .2, (gh + h) / 2, z1 + .1);
    const st = mat.userData.style;
    if (st === "haussmann") {
      B.add(new THREE.BoxGeometry(w + .5, .35, d + .5), corniceM, cx, gh + h + .1, cz);
      const mh = 3.2, gg = new THREE.CylinderGeometry(.62, 1, 1, 4, 1); gg.rotateY(PI / 4); gg.scale((w / 2 + .1) / .7071, mh, (d / 2 + .1) / .7071); B.add(gg, zincM, cx, gh + h + .25 + mh / 2, cz);
      for (let a = x0 + 2; a < x1 - 1.5; a += 3) { B.add(new THREE.BoxGeometry(1.1, 1.4, .8), zincM, a, gh + h + 1.4, z1 - .6); B.add(new THREE.BoxGeometry(.8, .9, .05), darkM, a, gh + h + 1.4, z1 - .18); B.add(new THREE.BoxGeometry(1.1, 1.4, .8), zincM, a, gh + h + 1.4, z0 + .6); }
      for (let i = 0; i < Math.max(1, Math.floor(w / 9)); i++) B.add(new THREE.BoxGeometry(.9, 2.2, .9), brickM, x0 + 3 + i * 9, gh + h + 2.6, cz);
      return gh + h;
    }
    if (st === "verre") {
      B.add(new THREE.BoxGeometry(w + .2, .6, d + .2), metalM, cx, gh + h + .3, cz);
      B.add(new THREE.BoxGeometry(w * .5, 3, d * .5), metalM, cx, gh + h + 2, cz);
      if (h > 40) { B.add(new THREE.CylinderGeometry(.15, .25, 14, 6), metalM, cx, gh + h + 10, cz); B.add(new THREE.SphereGeometry(.5, 8, 6), redM2b, cx, gh + h + 17.2, cz); }
      return gh + h;
    }
    if (st === "villa") return gh + h;
    const old = ANC.includes(mat);
    if (old) {
      for (let f = 1; f < floors; f++) B.add(new THREE.BoxGeometry(w + .22, .1, d + .22), corniceM, cx, gh + f * 3 - .02, cz);
      B.add(new THREE.BoxGeometry(w + .55, .28, d + .55), corniceM, cx, gh + h + .05, cz);
      if (Math.random() < .7) { const rh = rnd(1.8, 2.6), gg = new THREE.ConeGeometry(1, 1, 4); gg.rotateY(PI / 4); gg.scale((w / 2 + .45) / .7071, rh, (d / 2 + .45) / .7071); B.add(gg, tileM, cx, gh + h + .3 + rh / 2, cz); B.add(new THREE.BoxGeometry(.7, 1.4, .7), brickM, cx + rnd(-w / 4, w / 4), gh + h + rh * .7, cz + rnd(-d / 4, d / 4)); return gh + h; }
    }
    for (let i = 0; i < Math.floor(w * d / 110); i++) {
      const rx = rnd(x0 + 1, x1 - 1), rz = rnd(z0 + 1, z1 - 1);
      const r = Math.random();
      if (r < .35) B.add(new THREE.BoxGeometry(rnd(1.5, 3), rnd(1, 2.2), rnd(1.5, 3)), roofM, rx, gh + h + 1, rz);
      else if (r < .6) B.add(new THREE.CylinderGeometry(.04, .04, 3, 4), metalM, rx, gh + h + 1.5, rz);
      else if (r < .75) B.add(new THREE.CylinderGeometry(.5, .5, 1.2, 10), metalM, rx, gh + h + .8, rz);
      else B.add(new THREE.BoxGeometry(.8, 1.6, .8), brickM, rx, gh + h + .8, rz); // cheminée
    }
    return gh + h;
  }
  const LINGE = [0xd94f4f, 0x4f8fd9, 0xe8d36a, 0xffffff].map(c => std({ color: c, side: THREE.DoubleSide }));
  const dishM = std({ color: 0xdddddd, metalness: .3, roughness: .4 });
  function balconies(axis, a0, a1, face, dir, gh, floors) {
    for (let f = 1; f < floors; f++) for (let a = a0 + 1.5; a < a1 - 1; a += 6) {
      const P = (off, y) => axis === "z" ? [a, y, face + dir * off] : [face + dir * off, y, a];
      const ry = axis === "z" ? 0 : PI / 2;
      let p = P(.55, gh + f * 3); B.add(new THREE.BoxGeometry(2.6, .12, 1.1), conc2M, p[0], p[1], p[2], ry);
      p = P(1.1, gh + f * 3 + .5); B.add(new THREE.BoxGeometry(2.6, .9, .06), conc2M, p[0], p[1], p[2], ry);
      if (Math.random() < .35) { p = P(.7, gh + f * 3 + 1.4); B.add(new THREE.PlaneGeometry(1.8, .5), pick(LINGE), p[0], p[1], p[2], ry); }
      if (Math.random() < .25) { p = P(.9, gh + f * 3 + 1.6); B.add(new THREE.SphereGeometry(.4, 10, 6, 0, PI * 2, 0, PI / 2), dishM, p[0], p[1], p[2], ry, PI / 2 * dir); }
    }
  }
  function face(w, h, mat, x, y, z, ry, act, info) { if (act || (h >= 2 && w <= 4.5 && y < 2.2)) DOORS.push({ x, z }); if (!act) { B.add(new THREE.PlaneGeometry(w, h), mat, x, y, z, ry || 0); return null; } const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry || 0; m.receiveShadow = true; if (act) { m.userData.act = act; if (info) m.userData.info = info; acts.push(m); } G.add(m); return m; }
  const darkM = std({ color: 0x111111 }), redM2b = new THREE.MeshBasicMaterial({ color: 0xff2020, toneMapped: false });
  function neon(text, color, w, h, x, y, z, ry) {
    const mat = new THREE.MeshStandardMaterial({ map: TX.sign(text, color, "#0b0b0d"), emissiveMap: TX.sign(text, color, "#000"), emissive: 0xffffff, emissiveIntensity: .6, roughness: .5 });
    nightMats.push(mat); mat.userData.neon = true;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .15), [darkM, darkM, darkM, darkM, mat, mat]);
    m.position.set(x, y, z); m.rotation.y = ry || 0; G.add(m); return mat;
  }
  const SHOPS = { pharmacie: ["PHARMACIE", "#3dff6a"], boulangerie: ["BOULANGERIE", "#ffd27a"], laverie: ["LAVERIE", "#7ad7ff"], bar: ["BAR LE BALTO", "#ff9a3a"], snack: ["SNACK", "#ff4d7a"], coiffeur: ["COIFFEUR", "#c77dff"], phone: ["TÉLÉPHONIE", "#3ab0ff"], armurerie: ["ARMURERIE", "#ff3b3b"], epicerie: ["ÉPICERIE 7/7", "#4dff7a"], kebab: ["KEBAB 2000", "#ff4d3a"], tabac: ["TABAC", "#ff2a2a"], bijouterie: ["BIJOUTERIE ROSSI", "#ffe9a0"], banque: ["BANQUE DU SUD", "#7ad7ff"], cafe: ["CAFÉ DE LA PAIX", "#ffd27a"], boutique: ["MAISON CLAIRE", "#ffffff"], galerie: ["GALERIE 21", "#ff9ae0"], immo: ["PRESTIGE IMMOBILIER", "#e8d39a"], auto: ["PRESTIGE AUTOMOBILES", "#ff3b3b"], garage: ["GARAGE DU PORT", "#ffcc33"] };
  const ACTS_SHOP = { armurerie: 1, epicerie: 1, kebab: 1, tabac: 1, bar: 1, pharmacie: 1, bijouterie: 1, banque: 1, garage: 1 };
  /* Rangée d'immeubles anciens le long d'une rue. axis "z" : façade parallèle à x, en z = front, orientée vers dir (+1/-1). */
  const AWN = ["#b3261e", "#1f5e3a", "#24506b", "#c8a030"].map(c => std({ map: TX.tex(TX.canvas(128, 32, (g, w, h) => { for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16) % 2 ? "#eeeeee" : c; g.fillRect(x, 0, 16, h); } })), roughness: .8, side: THREE.DoubleSide }));
  const acM = std({ color: 0xcfcfc8, roughness: .6 });
  function row(axis, a0, a1, front, dir, shops, fl, mats) {
    let a = a0, i = 0; const out = []; const ry = axis === "z" ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2);
    while (a < a1 - 6) {
      const w = Math.min(rnd(9, 15), a1 - a), s0 = a, s1 = a + w, c = (s0 + s1) / 2, d = rnd(11, 14);
      const floors = fl ? Math.floor(rnd(fl[0], fl[1] + 1)) : Math.floor(rnd(2, 5));
      if (axis === "z") building(s0, s1, dir > 0 ? front - d : front, dir > 0 ? front : front + d, floors, pick(mats || ANC), 4);
      else building(dir > 0 ? front - d : front, dir > 0 ? front : front + d, s0, s1, floors, pick(mats || ANC), 4);
      const shop = shops && shops[i]; DOORS.push(axis === "z" ? { x: c, z: front } : { x: front, z: c }, axis === "z" ? { x: c - w / 4, z: front } : { x: front, z: c - w / 4 }); out.push({ shop, c, w, x: axis === "z" ? c : front + dir * 1.5, z: axis === "z" ? front + dir * 1.5 : c });
      const P = (off, y) => axis === "z" ? [c, y, front + dir * off] : [front + dir * off, y, c];
      if (shop && shop !== "none") {
        let p = P(.02, 1.7); face(w - 1.4, 3.3, std({ map: TX.shopFront(SHOPS[shop] ? shop : "rideau"), roughness: .35 }), p[0], p[1], p[2], ry, ACTS_SHOP[shop] ? shop : null);
        if (SHOPS[shop]) { p = P(.15, 3.6); neon(SHOPS[shop][0], SHOPS[shop][1], Math.min(w - 3, SHOPS[shop][0].length * .55 + 1), 1, p[0], p[1], p[2], ry); }
        if (!["armurerie", "bijouterie", "banque", "garage", "auto", "galerie"].includes(shop)) { const aw = pick(AWN); p = P(.75, 3.05); const a2 = new THREE.Mesh(new THREE.BoxGeometry(w - 1.6, .06, 1.5), aw); a2.position.set(p[0], p[1], p[2]); a2.rotation.y = ry; a2.rotateX(-.32); a2.castShadow = true; G.add(a2); }
        if (shop === "pharmacie") { p = P(.8, 4.2); const cm = new THREE.MeshStandardMaterial({ color: 0x0a3a1a, emissive: 0x3dff6a, emissiveIntensity: 1, toneMapped: false }); nightMats.push(cm); cm.userData.neon = true; const cr = new THREE.Group(); cr.position.set(p[0], p[1], p[2]); cr.rotation.y = ry; cr.add(new THREE.Mesh(new THREE.BoxGeometry(.9, .3, .1), cm), new THREE.Mesh(new THREE.BoxGeometry(.3, .9, .1), cm)); G.add(cr); }
      } else {
        let p = P(.02, 1.15); face(1.2, 2.3, std({ color: pick([0x3b2a1e, 0x23344a, 0x4a2a2a]), roughness: .6 }), p[0] + (axis === "z" ? -w / 4 : 0), p[1], p[2] + (axis === "x" ? -w / 4 : 0), ry);
        if (Math.random() < .5) { p = P(.03, 2.2); face(rnd(3, 6), rnd(1.2, 2), std({ map: TX.graffiti(512, 200, [pick(["KZ", "13", "LZ", "BX", "OG", "RIP", "ZONE"]), pick(["", "93", "SK", "HB"])]), transparent: true }), p[0] + (axis === "z" ? w / 5 : 0), p[1], p[2] + (axis === "x" ? w / 5 : 0), ry); }
      }
      for (let f = 1; f < floors; f++) if (Math.random() < .3) { const p = P(.3, 4 + f * 3 - 1.8); B.add(new THREE.BoxGeometry(.8, .55, .5), acM, p[0] + (axis === "z" ? rnd(-w / 3, w / 3) : 0), p[1], p[2] + (axis === "x" ? rnd(-w / 3, w / 3) : 0), ry); }
      a = s1; i++;
    }
    return out;
  }
  function barre(x0, x1, z0, z1, floors, mat, faces) {
    building(x0, x1, z0, z1, floors, mat, 3);
    (faces || []).forEach(([axis, front, dir]) => { if (axis === "z") balconies("z", x0, x1, front, dir, 3, floors); else balconies("x", z0, z1, front, dir, 3, floors); });
  }
  const trunkM = std({ color: 0x4a3626 }), leafM = std({ color: 0x3d5a2a, roughness: .85 }), leafM2 = std({ color: 0x55703a, roughness: .85 });
  /* arbres : tronc texturé avec branches, feuillage en bouquets déformés (3 modèles réutilisés) */
  const barkM = std({ map: TX.tex(TX.canvas(64, 256, (g, w, h) => { g.fillStyle = "#6b5a45"; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = Math.random() < .5 ? "rgba(200,190,160,.5)" : "rgba(60,48,36,.5)"; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(4, 12), rnd(6, 20), 0, 0, 7); g.fill(); } TX.noise(g, w, h, 3000, .12); })), roughness: .95 });
  const foliT = TX.tex(TX.canvas(128, 128, (g, w, h) => { g.fillStyle = "#3f5f2c"; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = rnd(-30, 40); g.fillStyle = "rgb(" + (60 + v) + "," + (95 + v) + "," + (45 + v / 2) + ")"; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(1.5, 4), rnd(1, 2.5), rnd(0, 3), 0, 7); g.fill(); } }), true);
  const foliM = [std({ map: foliT, color: 0xffffff, roughness: .85 }), std({ map: foliT, color: 0xc8d890, roughness: .85 }), std({ map: foliT, color: 0x9ab070, roughness: .85 })];
  const TREE_G = [0, 1, 2].map(v => {
    const parts = [];
    for (let i = 0; i < 7; i++) { const r = rnd(.9, 1.4), g = new THREE.IcosahedronGeometry(r, 1); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const f = 1 + (Math.random() - .5) * .28; p.setXYZ(k, p.getX(k) * f, p.getY(k) * f * .85, p.getZ(k) * f); } const a = i / 7 * PI * 2 + v, rr = i === 0 ? 0 : rnd(.9, 1.5); g.translate(Math.cos(a) * rr, (i === 0 ? 1.1 : rnd(0, .9)) + 4.1, Math.sin(a) * rr); parts.push(g.index ? g.toNonIndexed() : g); }
    const fol = THREE.BufferGeometryUtils.mergeBufferGeometries(parts); fol.computeVertexNormals();
    const tr = [new THREE.CylinderGeometry(.13, .22, 3.6, 8).translate(0, 1.8, 0)];
    for (let i = 0; i < 3; i++) { const b = new THREE.CylinderGeometry(.04, .09, 1.6, 6); b.translate(0, .8, 0); b.rotateZ(.7); b.rotateY(i * 2.1 + v); b.translate(0, 2.9 + i * .25, 0); tr.push(b); }
    return { fol, trunk: THREE.BufferGeometryUtils.mergeBufferGeometries(tr.map(t => t.index ? t.toNonIndexed() : t)) };
  });
  const tm = new THREE.Matrix4(), tq = new THREE.Quaternion(), te = new THREE.Euler(), tv = new THREE.Vector3(), ts = new THREE.Vector3();
  function tree(x, z, s) {
    s = (s || 1) * rnd(.85, 1.15); const v = TREE_G[Math.floor(Math.random() * 3)];
    te.set(0, rnd(0, 6.28), 0); tq.setFromEuler(te); tv.set(x, 0, z); ts.set(s, s * rnd(.9, 1.1), s); tm.compose(tv, tq, ts);
    B.addM(v.trunk, barkM, tm); B.addM(v.fol, pick(foliM), tm);
    B.add(new THREE.CylinderGeometry(.7, .7, .03, 12), darkM, x, .16, z);
    blk(x - .3, x + .3, z - .3, z + .3);
  }
  /* banc parisien : pieds en fonte, lattes de bois, dossier incliné */
  const woodM = std({ map: TX.tex(TX.canvas(128, 32, (g, w, h) => { g.fillStyle = "#7a5634"; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(40,24,12," + rnd(.15, .4) + ")"; g.beginPath(); const y = rnd(0, h); g.moveTo(0, y); g.bezierCurveTo(w / 3, y + rnd(-3, 3), w * 2 / 3, y + rnd(-3, 3), w, y + rnd(-2, 2)); g.stroke(); } })), roughness: .7 }), castM = std({ color: 0x1f3a2a, metalness: .6, roughness: .45 });
  const BENCH = (() => {
    const wood = [], iron = [];
    for (let i = 0; i < 4; i++) wood.push(new THREE.BoxGeometry(1.9, .04, .09).translate(0, .45, -.16 + i * .1).toNonIndexed());
    for (let i = 0; i < 3; i++) { const b = new THREE.BoxGeometry(1.9, .09, .035); b.rotateX(-.25); b.translate(0, .6 + i * .12, -.27 - i * .03); wood.push(b.toNonIndexed()); }
    [-.8, .8].forEach(x => { iron.push(new THREE.BoxGeometry(.05, .45, .05).translate(x, .22, .16).toNonIndexed(), new THREE.BoxGeometry(.05, .85, .05).rotateX(-.2).translate(x, .42, -.24).toNonIndexed(), new THREE.BoxGeometry(.05, .05, .46).translate(x, .42, -.04).toNonIndexed(), new THREE.BoxGeometry(.05, .04, .42).translate(x, .66, -.03).toNonIndexed(), new THREE.BoxGeometry(.05, .2, .05).translate(x, .56, .16).toNonIndexed()); });
    return { wood: THREE.BufferGeometryUtils.mergeBufferGeometries(wood), iron: THREE.BufferGeometryUtils.mergeBufferGeometries(iron) };
  })();
  function bench(x, z, ry) {
    te.set(0, ry, 0); tq.setFromEuler(te); tv.set(x, 0, z); ts.set(1, 1, 1); tm.compose(tv, tq, ts); B.addM(BENCH.wood, woodM, tm); B.addM(BENCH.iron, castM, tm);
    const c = Math.abs(Math.cos(ry)) > .5; blk(c ? x - 1 : x - .3, c ? x + 1 : x + .3, c ? z - .3 : z - 1, c ? z + .3 : z + 1, .6);
  }
  const binM = [0x2f5d3a, 0x34495e, 0x5a5a5a, 0x7a6a20].map(c => std({ color: c, roughness: .6 }));
  function bin(x, z) {
    const m = pick(binM); B.add(new THREE.CylinderGeometry(.7, .62, 1.1, 4, 1).rotateY(PI / 4).scale(1.3, 1, .9), m, x, .7, z);
    B.add(new THREE.BoxGeometry(1.4, .08, 1.0), darkM, x, 1.27, z - .03, 0, .12); B.add(new THREE.BoxGeometry(1.5, .05, .05), metalM, x, 1.1, z + .5);
    [[-.5, -.3], [.5, -.3], [-.5, .3], [.5, .3]].forEach(([a, b]) => B.add(new THREE.CylinderGeometry(.07, .07, .06, 10).rotateX(PI / 2), darkM, x + a, .08, z + b));
    blk(x - .7, x + .7, z - .5, z + .5, 1.3);
    if (Math.random() < .6) for (let i = 0; i < 3; i++) B.add(new THREE.SphereGeometry(rnd(.2, .35), 8, 6), std({ color: 0x151515, roughness: .25 }), x + rnd(-.9, .9), .2, z + rnd(.5, .9));
  }
  const fenceT = TX.tex(TX.canvas(128, 128, (g) => { g.strokeStyle = "rgba(170,175,180,.9)"; g.lineWidth = 2; for (let i = -128; i < 256; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke(); } }), true);
  const fenceM = std({ map: fenceT, alphaTest: .4, side: THREE.DoubleSide, metalness: .5, roughness: .5 });
  function fence(x0, z0, x1, z1, h, mat) { const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0); B.add(planeUV(len, h, 1.2, 1.2), mat || fenceM, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, -ang); for (let t = 0; t <= len; t += 3) B.add(new THREE.CylinderGeometry(.04, .04, h, 6), metalM, x0 + (x1 - x0) * t / len, h / 2, z0 + (z1 - z0) * t / len); blk(Math.min(x0, x1) - .15, Math.max(x0, x1) + .15, Math.min(z0, z1) - .15, Math.max(z0, z1) + .15, h); }
  function bakeCar(g) { g.updateMatrixWorld(true); g.traverse(o => { if (o.isMesh && !o.material.transparent) B.addM(o.geometry, o.material, o.matrixWorld); }); }
  function parkCar(x, z, ry, color, o) { const c = ACT.makeCar(color, o); c.g.userData.isCar = true;
    if (o && (o.burnt || o.bricks)) { c.g.position.set(x, 0, z); c.g.rotation.y = ry; bakeCar(c.g); const al = Math.abs(Math.cos(ry)) > .5; blk(al ? x - 2.15 : x - .95, al ? x + 2.15 : x + .95, al ? z - .95 : z - 2.15, al ? z + .95 : z + 2.15, 1.5); c.block = blocks[blocks.length - 1]; c.drivable = false; return c; } c.g.position.set(x, 0, z); c.g.rotation.y = ry; G.add(c.g); parked.push(c); const al = Math.abs(Math.cos(ry)) > .5; blk(al ? x - 2.15 : x - .95, al ? x + 2.15 : x + .95, al ? z - .95 : z - 2.15, al ? z + .95 : z + 2.15, 1.5); c.block = blocks[blocks.length - 1]; c.drivable = !(o && (o.burnt || o.bricks)); c.police = !!(o && o.police); return c; }
  const palette = [0x8a1c1c, 0x2c4b7a, 0xb9b9b4, 0x1f1f22, 0x5d6b4a, 0xd8d3c4, 0x7a5b2c, 0x3a3a52, 0x9a9a2a];
  const glassM = std({ color: 0x9fb7c9, transparent: true, opacity: .25, roughness: .05, metalness: .2 });

  /* =====================================================================
     LES LILAS — grille compacte : blocs de 64 m (50 m constructibles)
     colonnes c0..c3 (x -192..64), rangées r2..r4 (z -64..128)
     ===================================================================== */
  const BX = c => [-192 + c * 64 + 7, -192 + (c + 1) * 64 - 7];                    // x constructibles d'une colonne
  const BZ = r => [-192 + r * 64 + (r === 3 ? 8 : 7), -192 + (r + 1) * 64 - (r === 2 ? 8 : 7)]; // z (la rue Z=0 est plus large)
  const RES = []; const reserve = (x0, x1, z0, z1) => RES.push([x0, x1, z0, z1]);

  // r2 c2 : la rue du studio (épicerie, studio, kebab, tabac) + ruelle derrière
  const rowNW = [[-19, -7, 4, fac.anc1, "epicerie"], [-28, -19, 3, fac.anc2, "studio"], [-43, -28, 4, fac.anc3, "kebab"], [-56, -43, 3, fac.anc1, "tabac"]];
  rowNW.forEach(([x0, x1, fl, mat, shop]) => {
    building(x0, x1, -21, -8, fl, mat, 4);
    const cx = (x0 + x1) / 2, w = x1 - x0;
    if (shop === "studio") {
      face(1.2, 2.3, std({ color: 0x3b2a1e, roughness: .6 }), -24, 1.15, -7.98, 0, "enter");
      face(.3, .3, std({ map: TX.sign("12", "#ffffff", "#2a4d8f", 64, 64) }), -24.9, 2.6, -7.97);
      const wm = std({ color: 0x1a2230, emissive: 0xffb15c, emissiveIntensity: 0, roughness: .2 }); nightMats.push(wm); wm.userData.studio = true;
      face(1.6, 1.3, wm, -21.6, 1.9, -7.98);
      for (let i = 0; i < 5; i++) B.add(new THREE.CylinderGeometry(.02, .02, 1.3, 5), metalM, -22.3 + i * .35, 1.9, -7.9);
      face(5, 1.6, std({ map: TX.graffiti(512, 160, ["RIP", "LZ"]), transparent: true }), -24, 3.1, -7.97);
    } else {
      face(w - 1.4, 3.3, std({ map: TX.shopFront(shop), roughness: .35 }), cx, 1.7, -7.98, 0, shop);
      neon(SHOPS[shop][0], SHOPS[shop][1], Math.min(w - 3, SHOPS[shop][0].length * .55 + 1), 1, cx, 3.6, -7.85);
      if (shop === "kebab") B.add(new THREE.BoxGeometry(w - 2, .1, 1.4), std({ color: 0xb3261e }), cx, 3.05, -7.3, 0, -.25);
      if (shop === "tabac") { const lo = new THREE.Mesh(new THREE.OctahedronGeometry(.7, 0), nightMats[nightMats.length - 1]); lo.scale.set(1, 1.4, .25); lo.position.set(cx + 3.5, 3.6, -7.6); G.add(lo); }
    }
  });
  face(11, 4.5, std({ map: TX.graffiti(1024, 420, ["LILAS", "13", "OKLM"], "#7d766a"), roughness: .9 }), -6.98, 2.5, -14.5, PI / 2);
  for (let i = 0; i < 4; i++) bin(-15 - i * 11, -22.4);
  building(-57, -8, -57, -40, 2, fac.far, 0); reserve(-57, -7, -40, -21);
  [[-37, -6.2], [-34, -6.2]].forEach(([x, z]) => { B.add(new THREE.CylinderGeometry(.35, .35, .04, 12), std({ color: 0xdddddd }), x, .9, z); B.add(new THREE.CylinderGeometry(.04, .04, .75, 6), metalM, x, .52, z); });

  // r2 c3 : la Cité des Lilas (bât. A et B, basket)
  flat(50, 49, concM, 32, -32.5, .015, 8, 8);
  barre(9, 55, -22, -12, 6, fac.hlm, [["z", -12, 1], ["z", -22, -1]]);
  face(3, 2.6, std({ color: 0x9fd0ff, emissive: 0x9fd0ff, emissiveIntensity: .4, roughness: .1 }), 32, 1.3, -11.98);
  face(2.2, .5, std({ map: TX.sign("BÂT. A", "#ffffff", "#1f3b6b", 256, 64) }), 32, 2.9, -11.97);
  barre(45, 56, -56, -27, 8, fac.hlm2, [["x", 45, -1]]);
  face(2.4, 2.6, std({ color: 0x9fd0ff, emissive: 0x9fd0ff, emissiveIntensity: .25, roughness: .1 }), 44.98, 1.3, -40, -PI / 2);
  face(2.2, .5, std({ map: TX.sign("BÂT. B", "#ffffff", "#1f3b6b", 256, 64) }), 44.97, 2.6, -40, -PI / 2);
  face(10, 3, std({ map: TX.graffiti(1024, 220, ["LES LILAS", "BX"], "#8b8578") }), 44.97, 1.5, -50, -PI / 2);
  B.add(new THREE.BoxGeometry(4, .3, 3), conc2M, 43.5, 3, -40); B.add(new THREE.BoxGeometry(.3, 3, .3), conc2M, 41.7, 1.5, -38.7); B.add(new THREE.BoxGeometry(.3, 3, .3), conc2M, 41.7, 1.5, -41.3); blk(41.5, 41.9, -39, -38.4); blk(41.5, 41.9, -41.6, -41);
  const court = new THREE.Mesh(new THREE.PlaneGeometry(14, 24), std({ map: TX.tex(TX.canvas(256, 416, (g, w, h) => { g.fillStyle = "#3f6b55"; g.fillRect(0, 0, w, h); TX.noise(g, w, h, 20000, .15); g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20); g.beginPath(); g.moveTo(10, h / 2); g.lineTo(w - 10, h / 2); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 30, 0, 7); g.stroke(); })) }));
  court.rotation.x = -PI / 2; court.position.set(22, .03, -40); court.receiveShadow = true; court.userData.act = "basket"; G.add(court); acts.push(court);
  [-1, 1].forEach(s => { B.add(new THREE.CylinderGeometry(.08, .08, 3.4, 8), metalM, 22, 1.7, -40 + s * 12.4); B.add(new THREE.BoxGeometry(1.8, 1.1, .06), std({ color: 0xeeeeee, roughness: .4 }), 22, 3.4, -40 + s * 12); B.add(new THREE.TorusGeometry(.23, .02, 6, 16), std({ color: 0xff6a1a, metalness: .5 }), 22, 3.0, -40 + s * 11.6, 0, PI / 2); blk(21.9, 22.1, -40 + s * 12.4 - .1, -40 + s * 12.4 + .1); });
  fence(14, -53, 30, -53, 3); fence(14, -27, 19, -27, 3); fence(25, -27, 30, -27, 3); fence(14, -53, 14, -27, 3); fence(30, -53, 30, -27, 3);
  bench(36, -30, PI / 2); bench(36, -46, PI / 2); [[10, -30], [10, -50], [38, -54]].forEach(([x, z]) => tree(x, z, rnd(.8, 1.1)));
  parkCar(38, -25, .4, 0, { burnt: true });
  reserve(9, 57, -57, -22);

  // r2 c0 : le vieux quartier et sa cour
  row("z", -185, -164, -8, 1, ["bar", "coiffeur"], [3, 5]); row("z", -156, -135, -8, 1, ["snack", "none"], [3, 5]); reserve(-165, -155, -45, -8); // porche vers la cour
  row("z", -185, -135, -57, -1, null, [3, 5]);
  row("x", -45, -21, -185, -1, null, [3, 4]);
  row("x", -45, -21, -135, 1, ["laverie", "none"], [3, 4]);
  flat(26, 20, conc2M, -160, -33, .015, 6, 6); [[-166, -36], [-154, -30]].forEach(([x, z]) => tree(x, z, 1.1)); bench(-160, -27, 0);

  // r2 c1 : le commissariat
  flat(50, 49, concM, -96, -32.5, .015, 8, 8);
  building(-118, -74, -54, -32, 3, fac.hlm2, 3);
  neon("POLICE NATIONALE", "#4d8aff", 9, 1.1, -96, 6.8, -31.84);
  face(3, 2.6, std({ color: 0x9fd0ff, emissive: 0x9fd0ff, emissiveIntensity: .5, roughness: .1 }), -96, 1.3, -31.98, 0, "commissariat");
  B.add(new THREE.CylinderGeometry(.05, .05, 9, 8), metalM, -80, 4.5, -28); [0x1f3b8f, 0xffffff, 0xd0202a].forEach((c, i) => B.add(new THREE.BoxGeometry(.02, .9, .45), std({ color: c, side: THREE.DoubleSide }), -80, 8.4, -27.55 + i * .45));
  [[-110, -20, PI / 2], [-104, -20, PI / 2], [-86, -20, -PI / 2]].forEach(([x, z, r]) => parkCar(x, z, r, 0, { police: true }));
  reserve(-121, -71, -32, -8);

  // r3 c2 : la tour, son parking, l'abribus
  flat(50, 22, asphaltM, -32, 20, .016, 20, 20);
  for (let x = -54; x < -8; x += 3) B.add(new THREE.PlaneGeometry(.12, 5), paintM, x, .03, 12, 0, -PI / 2);
  barre(-50, -30, 36, 55, 12, fac.tour, [["z", 36, -1]]);
  face(3, 2.6, std({ color: 0x9fd0ff, emissive: 0x9fd0ff, emissiveIntensity: .4, roughness: .1 }), -40, 1.3, 35.98, PI);
  barre(-25, -9, 38, 55, 7, fac.hlm, [["z", 38, -1]]);
  B.add(new THREE.BoxGeometry(4, .1, 1.6), metalM, -40, 2.5, 7); B.add(new THREE.BoxGeometry(4, 2.4, .05), glassM, -40, 1.25, 7.75);
  B.add(new THREE.BoxGeometry(.06, 2.5, 1.6), metalM, -42, 1.25, 7); B.add(new THREE.BoxGeometry(.06, 2.5, 1.6), metalM, -38, 1.25, 7); blk(-42, -38, 7.6, 7.9);
  const adM = std({ map: TX.tex(TX.canvas(256, 384, (g, w, h) => { g.fillStyle = "#1a1a1a"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd23a"; g.font = "bold 46px Anton, Impact, sans-serif"; g.fillText("CRÉDIT", 30, 120); g.fillText("FACILE", 30, 175); g.fillStyle = "#fff"; g.font = "bold 22px sans-serif"; g.fillText("Réponse en 24 h", 30, 230); g.font = "12px sans-serif"; g.fillText("Un crédit vous engage et doit être remboursé.", 10, 360); })), emissive: 0xffffff, emissiveIntensity: .2 });
  adM.emissiveMap = adM.map; nightMats.push(adM); adM.userData.ad = true;
  const ad = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, .1), adM); ad.position.set(-37.4, 1.3, 7); ad.rotation.y = PI / 2; ad.userData.act = "bus"; G.add(ad); acts.push(ad);
  [[-52, 22], [-46, 22], [-34, 22], [-22, 22], [-16, 22]].forEach(([x, z]) => parkCar(x, z, PI / 2 + (Math.random() < .5 ? PI : 0), pick(palette)));
  parkCar(-28, 28, PI / 2 + .1, 0x5d6b4a, { bricks: true });
  [[-54, 58], [-5, 58]].forEach(([x, z]) => tree(x, z));
  reserve(-57, -7, 8, 36);

  // r3 c1 : le terrain vague
  flat(50, 49, dirtM, -96, 32.5, .014);
  fence(-121, 9, -100, 9, 2.4); fence(-92, 9, -71, 9, 2.4); fence(-71, 9, -71, 57, 2.4);
  face(30, 3.4, std({ map: TX.graffiti(2048, 160, ["LES LILAS", "13", "KZ", "RESPECT", "BOSS"], "#857d70"), roughness: .9 }), -96, 1.7, 55.9, PI);
  B.add(new THREE.BoxGeometry(30, 3.4, .3), conc2M, -96, 1.7, 56.1); blk(-111, -81, 55.8, 56.4);
  building(-121, -110, 20, 30, 1, fac.anc1, 3); building(-121, -110, 38, 48, 1, fac.anc2, 3);
  parkCar(-100, 20, 1.1, 0x6b3f25, { bricks: true });
  for (let i = 0; i < 6; i++) B.add(new THREE.BoxGeometry(rnd(.4, 1.2), rnd(.2, .6), rnd(.4, 1)), pick([rustM, conc2M, std({ color: 0x5a4a3a })]), rnd(-105, -75), .2, rnd(14, 50), rnd(0, 3));
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .9, 14), rustM); barrel.position.set(-90, .45, 30); barrel.castShadow = true; barrel.userData.act = "fire"; G.add(barrel); acts.push(barrel); blk(-90.4, -89.6, 29.6, 30.4, .95);
  const fireL = new THREE.PointLight(0xff7a2a, 2.5, 14, 2); fireL.position.set(-90, 1.3, 30); G.add(fireL);
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow("rgba(255,140,40,1)"), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); flame.position.set(-90, 1.15, 30); G.add(flame);
  reserve(-121, -71, 8, 57);

  // r3 c0 : le parc
  flat(50, 49, grassM, -160, 32.5, .03, 6, 6);
  flat(50, 3, conc2M, -160, 32.5, .07, 6, 6); flat(3, 49, conc2M, -160, 32.5, .075, 6, 6);
  const lowF = std({ color: 0x2a4a2a, metalness: .4, roughness: .6 });
  [[-185, 8.5, -163, 8.5], [-157, 8.5, -135, 8.5], [-185, 56.5, -163, 56.5], [-157, 56.5, -135, 56.5]].forEach(([a, b, c]) => { B.add(new THREE.BoxGeometry(c - a, .8, .08), lowF, (a + c) / 2, .4, b); blk(a, c, b - .1, b + .1, .85); });
  B.add(new THREE.CylinderGeometry(3, 3.3, .7, 24), conc2M, -160, .35, 32.5); B.add(new THREE.CylinderGeometry(2.7, 2.7, .05, 24), std({ color: 0x2a4a5a, roughness: .05, metalness: .2 }), -160, .66, 32.5); B.add(new THREE.CylinderGeometry(.3, .5, 2.2, 10), conc2M, -160, 1.1, 32.5); blk(-163.3, -156.7, 29.2, 35.8, .75);
  for (let i = 0; i < 14; i++) { const x = rnd(-183, -137), z = rnd(11, 54); if (Math.abs(x + 160) < 5 || Math.abs(z - 32.5) < 5) continue; tree(x, z, rnd(.9, 1.3)); }
  [[-168, 28, PI / 2], [-152, 37, PI / 2], [-160, 24, 0]].forEach(([x, z, r]) => bench(x, z, r));
  B.add(new THREE.BoxGeometry(.1, 2.5, .1), metalM, -142, 1.25, 50); B.add(new THREE.BoxGeometry(.1, 2.5, .1), metalM, -138, 1.25, 50); B.add(new THREE.BoxGeometry(4.1, .1, .1), metalM, -140, 2.5, 50);
  B.add(new THREE.CylinderGeometry(2.6, 2.6, .4, 8), conc2M, -176, .2, 48); B.add(new THREE.ConeGeometry(3.4, 1.8, 8), std({ color: 0x2a4a3a }), -176, 3.9, 48); for (let i = 0; i < 8; i++) B.add(new THREE.CylinderGeometry(.08, .08, 3, 6), metalM, -176 + Math.cos(i * PI / 4) * 2.4, 1.8, 48 + Math.sin(i * PI / 4) * 2.4);
  reserve(-185, -135, 8, 57);

  // r3 c3 : la clinique
  flat(50, 49, concM, 32, 32.5, .015, 8, 8);
  building(10, 54, 26, 55, 4, fac.hlm2, 3);
  neon("CLINIQUE DES LILAS", "#ff4d4d", 9, 1.1, 32, 8, 25.84, PI);
  const crossM = new THREE.MeshStandardMaterial({ color: 0x3a0a0a, emissive: 0xff2020, emissiveIntensity: 1.5, toneMapped: false }); nightMats.push(crossM); crossM.userData.neon = true;
  const cross = new THREE.Group(); cross.position.set(46, 10.5, 25.7); cross.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, .5, .15), crossM), new THREE.Mesh(new THREE.BoxGeometry(.5, 1.6, .15), crossM)); G.add(cross);
  face(4, 2.8, std({ color: 0x9fd0ff, emissive: 0x9fd0ff, emissiveIntensity: .6, roughness: .1 }), 32, 1.4, 25.98, PI, "clinique");
  parkCar(18, 17, 0, 0xf2f2f2, { ambulance: true });
  reserve(7, 57, 8, 26);

  // r4 c0 : la casse auto (receleur)
  flat(50, 50, std({ map: di.map.clone(), color: 0x8a7a6a }), -160, 96, .016, 20, 20);
  [[-185, 71.5, -165, 71.5], [-157, 71.5, -135, 71.5], [-185, 121, -135, 121], [-135.5, 71, -135.5, 121], [-184.5, 71, -184.5, 121]].forEach(([a, b, c, d]) => fence(a, b, c, d, 3, corrM[0]));
  B.add(boxUV(18, 6, 12, 6, 6), corrM[1], -172, 3, 112); B.add(new THREE.BoxGeometry(18.4, .4, 12.4), roofM, -172, 6.2, 112); blk(-181, -163, 106, 118);
  neon("CASSE AUTO", "#ffcc33", 7, 1, -172, 5, 105.84, PI);
  for (let i = 0; i < 9; i++) { const x = -178 + (i % 4) * 11 + rnd(-1, 1), z = 80 + Math.floor(i / 4) * 10 + rnd(-1, 1); if (z > 100 && x < -160) continue; parkCar(x, z, rnd(0, PI), pick(palette), { bricks: true, burnt: Math.random() < .3 }); if (Math.random() < .4) { const c2 = ACT.makeCar(pick(palette), { bricks: true, burnt: Math.random() < .5 }); c2.g.position.set(x, 1.5, z); c2.g.rotation.y = rnd(0, PI); bakeCar(c2.g); } }
  for (let i = 0; i < 8; i++) B.add(new THREE.CylinderGeometry(.35, .35, .25, 14), std({ color: 0x111111 }), rnd(-150, -138), .12 + (i % 3) * .25, rnd(100, 118));
  reserve(-185, -135, 71, 121);

  // r4 c1 : le marché
  flat(50, 50, conc2M, -96, 96, .015, 8, 8);
  const tarps = [0xc0392b, 0x2980b9, 0x27ae60, 0xf39c12, 0x8e44ad, 0xecf0f1].map(c => std({ color: c, side: THREE.DoubleSide, roughness: .8 }));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const x = -112 + i * 14, z = 82 + j * 12;
    B.add(new THREE.BoxGeometry(4, .1, 2), std({ color: 0x8a6a4a }), x, .85, z); B.add(new THREE.BoxGeometry(4.4, .06, 2.6), pick(tarps), x, 2.4, z, 0, .08);
    [[-1.9, -.9], [1.9, -.9], [-1.9, .9], [1.9, .9]].forEach(([a, b]) => B.add(new THREE.CylinderGeometry(.04, .04, 2.4, 5), metalM, x + a, 1.2, z + b));
    for (let k = 0; k < 6; k++) B.add(new THREE.BoxGeometry(.4, .25, .3), pick([std({ color: 0xd35400 }), std({ color: 0x27ae60 }), std({ color: 0xf1c40f }), std({ color: 0x7f8c8d })]), x - 1.5 + k * .6, 1.02, z + rnd(-.5, .5));
    blk(x - 2, x + 2, z - 1, z + 1, .95);
  }
  reserve(-121, -71, 71, 112);

  // r4 c2 : l'armurerie et les commerces
  const ARMROW = row("z", -57, -7, 71, -1, ["pharmacie", "armurerie", "laverie", "boulangerie"], [3, 4]);
  barre(-52, -12, 100, 112, 6, fac.hlm2, [["z", 100, -1], ["z", 112, 1]]);
  [[-54, 92], [-10, 92]].forEach(([x, z]) => tree(x, z)); bench(-32, 92, 0);
  reserve(-57, -7, 85, 100);

  // r4 c3 : l'école
  building(10, 46, 72, 90, 2, fac.hlm, 3); neon("ÉCOLE PRIMAIRE", "#ffffff", 7, .9, 28, 5.5, 71.84, PI);
  flat(36, 28, std({ map: TX.concrete("#7a6a5a").map }), 28, 105, .016, 8, 8); fence(10, 119, 46, 119, 2.2); fence(10, 91, 10, 119, 2.2); fence(46, 91, 46, 119, 2.2);
  building(48, 57, 72, 110, 4, fac.hlm, 3);
  reserve(7, 47, 90, 121);

  /* ---------- lieux propres aux Lilas (pour les missions) ---------- */
  const SP = {
    porcheB: { x: 41, z: -40, name: "le porche du bâtiment B" }, terrain: { x: -96, z: 33, name: "le terrain vague" }, parking: { x: -30, z: 18, name: "le parking de la tour" },
    marche: { x: -96, z: 96, name: "le marché" }, casse: { x: -161, z: 77, name: "la casse auto" },
    parc: { x: -150, z: 30, name: "le parc" }, ecole: { x: 28, z: 68.5, name: "devant l'école" },
    ruelle: { x: -42.5, z: -28, name: "la ruelle derrière le kebab" }, kiosque: { x: -176, z: 43, name: "le kiosque du parc" },
    cour: { x: -160, z: -33, name: "la cour du vieux quartier" }, kebab: { x: -35.5, z: -6.4, name: "le Kebab 2000" },
    armurerie: { x: -26, z: 69, name: "l'armurerie", icon: 1 }, commissariat: { x: -96, z: -28, name: "le commissariat", icon: 1 }, clinique: { x: 32, z: 22, name: "la clinique", icon: 1 }, studio: { x: -24, z: -6.4, name: "ton studio", icon: 1 }
  };
  { const ar = ARMROW.find(o => o.shop === "armurerie"); if (ar) SP.armurerie.x = ar.c; }

  /* ---------- lampadaires (toutes les rues) ---------- */
  const poleM = std({ color: 0x4a4e52, metalness: .6, roughness: .5 });
  const headM = std({ color: 0x222222, emissive: 0xffc27a, emissiveIntensity: 0 }); nightMats.push(headM); headM.userData.lamp = true;
  const poolM = new THREE.MeshBasicMaterial({ map: TX.glow("rgba(255,180,100,1)"), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  function lamp(x, z, ax, az, broken) {
    B.add(new THREE.CylinderGeometry(.07, .13, 6.6, 10), poleM, x, 3.3, z); B.add(new THREE.CylinderGeometry(.16, .2, .5, 10), poleM, x, .25, z);
    if (ax || az) { const arm = new THREE.TorusGeometry(.8, .045, 6, 12, PI / 2); arm.rotateZ(PI / 2); arm.translate(.8, 6.6, 0); arm.rotateY(Math.atan2(-az, ax)); arm.translate(x, 0, z); B.add(arm, poleM, 0, 0, 0); B.add(new THREE.BoxGeometry(Math.abs(ax) * .85 + .06, .06, Math.abs(az) * .85 + .06), poleM, x + ax * 1.2, 7.4, z + az * 1.2); }
    const hx = x + ax * 1.6, hz = z + az * 1.6;
    if (broken) { B.add(new THREE.BoxGeometry(.75, .16, .38), poleM, hx, 7.3, hz); const m = new THREE.Mesh(new THREE.BoxGeometry(.62, .05, .3), headM.clone()); m.position.set(hx, 7.2, hz); G.add(m); lamps.push({ x: hx, z: hz, broken: m }); }
    else { B.add(new THREE.BoxGeometry(.75, .16, .38), poleM, hx, 7.3, hz); B.add(new THREE.BoxGeometry(.62, .05, .3), headM, hx, 7.2, hz); lamps.push({ x: hx, z: hz }); }
    B.add(new THREE.PlaneGeometry(9, 9), poolM, hx, .045 + Math.random() * .002, hz, 0, -PI / 2);
    blk(x - .2, x + .2, z - .2, z + .2);
  }
  [[26, -48], [-90, 44], [-150, 45], [-168, 18], [-160, 88]].forEach(([x, z]) => lamp(x, z, 0, 0));

  /* ---------- sorties barrées vers les autres quartiers ---------- */
  const stripe = TX.tex(TX.canvas(256, 64, (g) => { for (let i = -64; i < 320; i += 32) { g.fillStyle = (i / 32) % 2 ? "#d22" : "#fff"; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 32, 0); g.lineTo(i, 64); g.lineTo(i - 32, 64); g.fill(); } }));
  const stripeM = std({ map: stripe, roughness: .5 }); const blinkM = std({ color: 0x553300, emissive: 0xffa21a, emissiveIntensity: 0, toneMapped: false });
  function barrier(x, z, rot, label, info) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; G.add(g);
    for (let i = -1; i <= 1; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(3, .4, .1), stripeM); b.position.set(i * 3.2, .9, 0); b.castShadow = true; g.add(b); const l = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), blinkM); l.position.set(i * 3.2, 1.25, 0); g.add(l); }
    const s = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.3, .1), std({ map: TX.sign(label, "#ffffff", "#1d5e3a", 512, 144, "700 46px Anton, Impact, sans-serif") })); s.position.set(0, 2.8, .1); g.add(s);
    s.userData.act = "barrier"; s.userData.info = info; acts.push(s);
  }
  barrier(-197.5, 0, PI / 2, "ROCADE — FERMÉE", { name: "Rocade", txt: "Travaux sur la rocade. Aucune sortie par ici pour l'instant." });

  /* ---------- couronne de ville + horizon (jamais masqué, pas d'ombres) ---------- */
  const BH = Builder(400);
  for (let i = 0; i < 70; i++) { // couronne ouest (au-delà de la rocade)
    const x = rnd(-340, -215), z = rnd(-400, 400);
    const m = pick([fac.far, fac.hlm2, fac.anc3]), t = m.userData.tile, fl = Math.floor(rnd(3, 11)), w = rnd(14, 34), d = rnd(14, 34);
    BH.add(boxUV(w, fl * 3, d, t[0], t[1]), m, x, fl * 1.5, z);
  }
  const glassT = TX.canvas(256, 256, (g, w, h) => { g.fillStyle = "#28384a"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 12) { g.fillStyle = Math.random() < .5 ? "#3a5068" : "#1e2b3a"; g.fillRect(x + 1, y + 1, 10, 13); } });
  const glassEm = TX.canvas(256, 256, (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 12) if (Math.random() < .2) { g.fillStyle = Math.random() < .6 ? "#cfe4ff" : "#ffe2a8"; g.fillRect(x + 1, y + 1, 10, 13); } });
  const towerM = std({ map: TX.tex(glassT), emissiveMap: TX.tex(glassEm), emissive: 0xffffff, emissiveIntensity: 0, metalness: .6, roughness: .2 }); nightMats.push(towerM); towerM.userData.tower = true;
  const redM = new THREE.MeshBasicMaterial({ color: 0xff2020, toneMapped: false });
  for (let i = 0; i < 26; i++) { const x = rnd(230, 420), z = rnd(-280, 200), w = rnd(18, 40), h = rnd(60, 210); BH.add(boxUV(w, h, w * rnd(.7, 1.2), 30, 40), towerM, x, h / 2, z); BH.add(new THREE.SphereGeometry(1, 6, 4), redM, x, h + 1, z); }
  const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), std({ color: 0x2f3d26, roughness: 1 })); hill.scale.set(700, 150, 300); hill.position.set(0, -40, -540); G.add(hill);
  const villaM = std({ color: 0xece4d4, roughness: .7, emissive: 0xffd9a0, emissiveIntensity: 0 }); nightMats.push(villaM); villaM.userData.villa = true;
  const cypM = std({ color: 0x1e2f1a });
  for (let i = 0; i < 70; i++) { const x = rnd(-560, 560), u = x / 700, zz = -540 + 300 * Math.sqrt(Math.max(0, 1 - u * u)) * rnd(.2, .9); const v = (zz + 540) / 300, y = -40 + 150 * Math.sqrt(Math.max(0, 1 - u * u - v * v)); if (y < 4) continue; BH.add(new THREE.BoxGeometry(rnd(8, 16), rnd(4, 7), rnd(8, 14)), villaM, x, y + 2, zz); BH.add(new THREE.ConeGeometry(rnd(2, 3), rnd(10, 14), 6), cypM, x + rnd(6, 10), y + 5, zz + rnd(-4, 4)); }
  const wareM = corrM[0];
  for (let i = 0; i < 18; i++) { const x = rnd(-420, 420), z = rnd(730, 820); BH.add(new THREE.BoxGeometry(rnd(40, 90), rnd(10, 18), rnd(25, 50)), wareM, x, 7, z); }
  const chimT = TX.tex(TX.canvas(64, 256, (g, w, h) => { for (let y = 0; y < h; y += 32) { g.fillStyle = (y / 32) % 2 ? "#c22" : "#eee"; g.fillRect(0, y, w, 32); } }));
  const chimM = std({ map: chimT }); const smokeM = new THREE.SpriteMaterial({ map: TX.smoke(), transparent: true, depthWrite: false, opacity: .55, color: 0xb0aaa0 });
  const chims = [[-240, 760, 75], [-90, 790, 95], [110, 750, 85], [300, 780, 70]];
  chims.forEach(([x, z, h]) => { BH.add(new THREE.CylinderGeometry(2.2, 3.6, h, 14), chimM, x, h / 2, z); BH.add(new THREE.SphereGeometry(1.2, 6, 4), redM, x, h + .5, z); });
  const smokes = []; for (let i = 0; i < 48; i++) { const c = chims[i % 4], s = new THREE.Sprite(smokeM); s.userData = { c, t: Math.random() }; G.add(s); smokes.push(s); }
  const craneM = std({ color: 0xd88a1c, metalness: .4, roughness: .5 });
  [[-260, 722], [-200, 726], [240, 722]].forEach(([x, z]) => { BH.add(new THREE.BoxGeometry(2, 50, 2), craneM, x - 8, 25, z); BH.add(new THREE.BoxGeometry(2, 50, 2), craneM, x + 8, 25, z); BH.add(new THREE.BoxGeometry(20, 3, 3), craneM, x, 48, z); BH.add(new THREE.BoxGeometry(3, 3, 70), craneM, x, 50, z - 10); });
  const sodium = new THREE.MeshBasicMaterial({ map: TX.glow("rgba(255,160,60,1)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false });
  for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(sodium); s.position.set(rnd(-420, 420), rnd(8, 22), rnd(725, 800)); s.scale.setScalar(rnd(10, 18)); G.add(s); }


  /* ---------- mobilier urbain ---------- */
  const yellowBox = std({ color: 0xf2c200, roughness: .5 }), redM2 = std({ color: 0xc0281e, roughness: .5 }), greenBell = std({ color: 0x2f6b3a, roughness: .6 }), boothM = std({ color: 0x3a4a5a, metalness: .5, roughness: .4 });
  const signStop = std({ map: TX.sign("STOP", "#ffffff", "#c0281e", 128, 128, "700 44px Arial, sans-serif") }), signNo = std({ map: TX.tex(TX.canvas(128, 128, (g) => { g.fillStyle = "#c0281e"; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillRect(24, 54, 80, 20); })) });
  const scootM = [0x1c1c1e, 0xc0281e, 0xe8e8e8, 0x2a6bb0].map(c => std({ color: c, metalness: .4, roughness: .35 }));
  function prop(x, z, ry, k) {
    if (k === 0) { B.add(new THREE.CylinderGeometry(.09, .11, .9, 10), metalM, x, .6, z); blk(x - .15, x + .15, z - .15, z + .15, 1.05); } // potelet
    else if (k === 1) { B.add(new THREE.BoxGeometry(.45, .7, .35), yellowBox, x, .85, z, ry); B.add(new THREE.CylinderGeometry(.05, .05, .7, 6), metalM, x, .35, z); blk(x - .3, x + .3, z - .3, z + .3, 1.2); } // boîte aux lettres
    else if (k === 2) { B.add(new THREE.CylinderGeometry(.13, .15, .65, 10), redM2, x, .47, z); B.add(new THREE.SphereGeometry(.13, 10, 6, 0, PI * 2, 0, PI / 2), redM2, x, .8, z); blk(x - .2, x + .2, z - .2, z + .2, .9); } // borne incendie
    else if (k === 3) { B.add(new THREE.CylinderGeometry(.55, .7, 1.5, 12), greenBell, x, .9, z); B.add(new THREE.SphereGeometry(.55, 12, 6, 0, PI * 2, 0, PI / 2), greenBell, x, 1.65, z); blk(x - .7, x + .7, z - .7, z + .7, 2.3); } // conteneur à verre
    else if (k === 4) { const m = pick(scootM); B.add(new THREE.BoxGeometry(1.3, .35, .35), m, x, .55, z, ry); B.add(new THREE.CylinderGeometry(.22, .22, .1, 12), darkM, x + .5 * Math.cos(ry), .22, z - .5 * Math.sin(ry), ry, PI / 2); B.add(new THREE.CylinderGeometry(.22, .22, .1, 12), darkM, x - .5 * Math.cos(ry), .22, z + .5 * Math.sin(ry), ry, PI / 2); B.add(new THREE.CylinderGeometry(.03, .03, .8, 6), metalM, x + .55 * Math.cos(ry), .8, z - .55 * Math.sin(ry)); B.add(new THREE.BoxGeometry(.6, .12, .3), darkM, x - .15 * Math.cos(ry), .78, z + .15 * Math.sin(ry), ry); blk(x - .7, x + .7, z - .7, z + .7, .9); } // scooter
    else if (k === 5) { B.add(new THREE.BoxGeometry(1, 2.3, 1), boothM, x, 1.15, z, ry); B.add(new THREE.BoxGeometry(1.02, .3, 1.02), std({ color: 0x2a6bb0 }), x, 2.2, z, ry); blk(x - .55, x + .55, z - .55, z + .55); } // cabine
  }

  /* ---------- feux tricolores ---------- */
  const TL = { x: { r: new THREE.MeshBasicMaterial({ color: 0x220000, toneMapped: false }), y: new THREE.MeshBasicMaterial({ color: 0x221a00, toneMapped: false }), g: new THREE.MeshBasicMaterial({ color: 0x002200, toneMapped: false }) },
               z: { r: new THREE.MeshBasicMaterial({ color: 0x220000, toneMapped: false }), y: new THREE.MeshBasicMaterial({ color: 0x221a00, toneMapped: false }), g: new THREE.MeshBasicMaterial({ color: 0x002200, toneMapped: false }) } };
  const signals = { t: 0, phase: "x", yellow: false, nodes: [] };
  const housingM = std({ color: 0x1a1a1a, roughness: .5 });
  NODES.filter(n => n.four).forEach(({ X, Z }) => {
    signals.nodes.push({ X, Z });
    [[1, 1], [-1, -1]].forEach(([sx, sz]) => {
      const px = X + sx * (hwX(X) + .6), pz = Z + sz * (hwZ(Z) + .6);
      B.add(new THREE.CylinderGeometry(.07, .08, 3.6, 8), metalM, px, 1.8, pz); blk(px - .12, px + .12, pz - .12, pz + .12);
      // tête pour la circulation est-ouest (regarde vers x) et nord-sud (regarde vers z)
      [["x", px - sx * .25, pz, PI / 2], ["z", px, pz - sz * .25, 0]].forEach(([ax, hx, hz, ry]) => {
        B.add(new THREE.BoxGeometry(.32, .95, .26), housingM, hx, 3.3, hz, ry);
        const off = ax === "x" ? [-sx * .14, 0] : [0, -sz * .14];
        [["r", 3.6], ["y", 3.3], ["g", 3.0]].forEach(([c, y]) => B.add(new THREE.SphereGeometry(.09, 10, 8), TL[ax][c], hx + off[0], y, hz + off[1]));
      });
    });
  });

  /* =====================================================================
     DENSIFICATION : on comble les façades vides le long des rues
     ===================================================================== */
  const OX0 = -205, OZ0 = -205, OW = 410, OH = 450;
  const occB = new Uint8Array(OW * OH); // obstacles (pour le mobilier)
  const occI = new Uint8Array(OW * OH); // obstacles + rues + zones réservées (pour les nouveaux immeubles)
  const markR = (A, x0, x1, z0, z1) => { const za = Math.max(0, Math.floor(z0 - OZ0)), zb = Math.min(OH, Math.ceil(z1 - OZ0)), xa = Math.max(0, Math.floor(x0 - OX0)), xb = Math.min(OW, Math.ceil(x1 - OX0)); for (let z = za; z < zb; z++) for (let x = xa; x < xb; x++) A[z * OW + x] = 1; };
  const freeR = (A, x0, x1, z0, z1) => { const za = Math.floor(z0 - OZ0), zb = Math.ceil(z1 - OZ0), xa = Math.floor(x0 - OX0), xb = Math.ceil(x1 - OX0); if (za < 0 || xa < 0 || zb > OH || xb > OW) return false; for (let z = za; z < zb; z++) for (let x = xa; x < xb; x++) if (A[z * OW + x]) return false; return true; };
  function densify() {
    blocks.forEach(b => { const h = b[4] === undefined ? 99 : b[4]; if (h < .25) return; markR(occB, b[0], b[1], b[2], b[3]); });
    occI.set(occB);
    ZL.forEach(l => markR(occI, l.a - 3, l.b + 3, l.L - hwZ(l.L) - 3, l.L + hwZ(l.L) + 3)); XL.forEach(l => markR(occI, l.L - hwX(l.L) - 3, l.L + hwX(l.L) + 3, l.a - 3, l.b + 3));
    RES.forEach(r => markR(occI, r[0], r[1], r[2], r[3])); markR(occI, -205, -199, -205, 245); markR(occI, 199, 205, -205, 245); markR(occI, -205, 205, -205, -199); markR(occI, -205, 205, 236, 245);
    DOORS.forEach(d => markR(occI, d.x - 4, d.x + 4, d.z - 4, d.z + 4));
    const pts = Object.values(SP).concat(Object.values(extraSpots)).map(p => [p.x, p.z]).concat(npcSpots.map(p => [p.x, p.z]));
    pts.forEach(([x, z]) => {
      markR(occI, x - 12, x + 12, z - 12, z + 12);
      // couloirs d'accès vers les rues les plus proches (on ne mure jamais un lieu de mission)
      const zN = ZL.filter(l => l.a <= x && l.b >= x), xN = XL.filter(l => l.a <= z && l.b >= z);
      const up = zN.filter(l => l.L <= z).sort((a, b) => b.L - a.L)[0], dn = zN.filter(l => l.L >= z).sort((a, b) => a.L - b.L)[0];
      const lf = xN.filter(l => l.L <= x).sort((a, b) => b.L - a.L)[0], rt = xN.filter(l => l.L >= x).sort((a, b) => a.L - b.L)[0];
      if (up) markR(occI, x - 3, x + 3, up.L, z); if (dn) markR(occI, x - 3, x + 3, z, dn.L); if (lf) markR(occI, lf.L, x, z - 3, z + 3); if (rt) markR(occI, x, rt.L, z - 3, z + 3);
    });
    const doorMs = [0x3b2a1e, 0x23344a, 0x4a2a2a, 0x2f3a2f].map(c => std({ color: c, roughness: .6 }));
    const rideauM = std({ map: TX.shopFront("rideau"), roughness: .5 }), rollM = std({ map: TX.shopFront("garage"), roughness: .5 });
    const allowed = (d, cx, cz) => d && (d.id === "lilas" || (d.id === "hauts" && cz > -128) || (d.id === "indus" && cz < 190) || d.id === "affaires");
    function place(x0, x1, z0, z1, axis, front, dir) {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, d = districtAt(cx, cz), w = axis === "z" ? x1 - x0 : z1 - z0;
      const ry = axis === "z" ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2);
      const P = (off, y, along) => axis === "z" ? [cx + (along || 0), y, front + dir * off] : [front + dir * off, y, cz + (along || 0)];
      let p;
      if (d.id === "indus") {
        const h = rnd(7, 11), m = pick(corrM); B.add(boxUV(x1 - x0, h, z1 - z0, 6, 6), m, cx, h / 2, cz); B.add(new THREE.BoxGeometry(x1 - x0 + .3, .35, z1 - z0 + .3), roofM, cx, h + .15, cz); blk(x0, x1, z0, z1);
        p = P(.03, 2.2); B.add(new THREE.PlaneGeometry(Math.min(5, w - 2), 4.4), rollM, p[0], p[1], p[2], ry);
      } else if (d.id === "affaires") {
        building(x0, x1, z0, z1, Math.floor(rnd(6, 13)), pick(QM.VERRE), 5);
      } else if (d.id === "hauts") {
        building(x0, x1, z0, z1, Math.floor(rnd(5, 7)), pick(QM.HAUSS), 4);
      } else {
        const r = Math.random(); if (r < .7) building(x0, x1, z0, z1, Math.floor(rnd(3, 6)), pick(ANC), 4); else building(x0, x1, z0, z1, Math.floor(rnd(4, 7)), pick([fac.hlm, fac.hlm2]), 3);
        if (Math.random() < .35 && w > 9) { p = P(.03, 1.7); B.add(new THREE.PlaneGeometry(w - 2.4, 3.3), rideauM, p[0], p[1], p[2], ry); DOORS.push({ x: p[0], z: p[2] }); return; }
      }
      p = P(.03, 1.2, -w / 5); B.add(new THREE.PlaneGeometry(1.3, 2.4), pick(doorMs), p[0], p[1], p[2], ry); DOORS.push({ x: p[0], z: p[2] });
    }
    const tryRow = (axis, ln, sd, hw) => {
      const edge = ln.L + sd * (hw + 3), dir = -sd;
      for (let s0 = ln.a; s0 < ln.b - 8;) {
        const w = Math.round(rnd(10, 16)), dpt = Math.round(rnd(10, 13));
        let x0, x1, z0, z1;
        if (axis === "z") { x0 = s0; x1 = s0 + w; z0 = sd > 0 ? edge : edge - dpt; z1 = sd > 0 ? edge + dpt : edge; } else { z0 = s0; z1 = s0 + w; x0 = sd > 0 ? edge : edge - dpt; x1 = sd > 0 ? edge + dpt : edge; }
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        if (allowed(districtAt(cx, cz), cx, cz) && freeR(occI, x0, x1, z0, z1)) { place(x0, x1, z0, z1, axis, edge, dir); markR(occI, x0 - .5, x1 + .5, z0 - .5, z1 + .5); markR(occB, x0, x1, z0, z1); s0 += w + (Math.random() < .3 ? rnd(4, 7) : 0); }
        else s0 += 2;
      }
    };
    ZL.forEach(l => [1, -1].forEach(sd => tryRow("z", l, sd, hwZ(l.L))));
    XL.forEach(l => [1, -1].forEach(sd => tryRow("x", l, sd, hwX(l.L))));
  }

  /* =====================================================================
     MOBILIER URBAIN LOGIQUE : lampadaires au bord du trottoir, réguliers,
     jamais devant une porte, une vitrine, une voiture garée ou un carrefour
     ===================================================================== */
  function streetFurniture() {
    G.updateMatrixWorld(true); const v = new THREE.Vector3();
    acts.forEach(a => { a.getWorldPosition(v); DOORS.push({ x: v.x, z: v.z }); });
    const CLEAR = [[25, 134], [70, -33], [70, 96], [-32, -70], [-96, -100], [-12, 8], [76, 22]];
    const nearDoor = (x, z, r) => DOORS.some(d => Math.hypot(d.x - x, d.z - z) < r);
    const ok = (x, z, r, rd) => !!districtAt(x, z) && !CLEAR.some(([cx, cz]) => Math.abs(x - cx) < 6 && Math.abs(z - cz) < 6) && !nearDoor(x, z, rd || 4.2) && freeR(occB, x - r, x + r, z - r, z + r);
    const take = (x, z, r) => markR(occB, x - r, x + r, z - r, z + r);
    parked.forEach(c => { const p = c.g.position, al = Math.abs(Math.cos(c.g.rotation.y)) > .5; markR(occB, p.x - (al ? 5.5 : 2), p.x + (al ? 5.5 : 2), p.z - (al ? 2 : 5.5), p.z + (al ? 2 : 5.5)); });
    let k = 0;
    // lampadaires : tous les 24 m, en quinconce, au bord du trottoir ; on décale si une porte gêne
    const lampAlong = (axis, ln, sd, hw, cr) => { for (let s0 = ln.a + 6 + (sd > 0 ? 12 : 0); s0 <= ln.b - 6; s0 += 24) {
      for (const off of [0, 3, -3, 6, -6]) { const a = s0 + off; if (cr.some(c => Math.abs(a - c) < 11)) continue;
        const x = axis === "z" ? a : ln.L + sd * (hw + .5), z = axis === "z" ? ln.L + sd * (hw + .5) : a;
        if (!ok(x, z, .6, 3.6)) continue; const d = districtAt(x, z), brk = d && (d.id === "lilas" || d.id === "indus") && (k++ % 9) === 4;
        lamp(x, z, axis === "z" ? 0 : -sd, axis === "z" ? -sd : 0, brk); take(x, z, 1.2); break; } } };
    ZL.forEach(l => { const cr = crossOf(l, XL); [1, -1].forEach(sd => lampAlong("z", l, sd, hwZ(l.L), cr)); });
    XL.forEach(l => { const cr = crossOf(l, ZL); [1, -1].forEach(sd => lampAlong("x", l, sd, hwX(l.L), cr)); });
    // petit mobilier : potelets près des carrefours, le reste entre les lampadaires
    const PSET = { lilas: [1, 2, 3, 4, 4, 5], hauts: [1, 2, 0], indus: [2, 3, 0], affaires: [1, 2, 5] };
    const propsAlong = (axis, ln, sd, hw, cr) => { for (let s0 = ln.a + 12; s0 < ln.b - 12; s0 += rnd(14, 22)) {
      if (cr.some(c => Math.abs(s0 - c) < 12)) continue;
      const d0 = districtAt(axis === "z" ? s0 : ln.L, axis === "z" ? ln.L : s0); if (!d0) continue; const kk = pick(PSET[d0.id]), big = kk === 3 || kk === 5, off = big ? 1.0 : .6;
      const x = axis === "z" ? s0 : ln.L + sd * (hw + off), z = axis === "z" ? ln.L + sd * (hw + off) : s0;
      if (!ok(x, z, big ? .8 : .45)) continue; prop(x, z, axis === "z" ? (sd > 0 ? 0 : PI) : PI / 2, kk); take(x, z, big ? 1 : .6); } };
    ZL.forEach(l => { const cr = crossOf(l, XL); [1, -1].forEach(sd => propsAlong("z", l, sd, hwZ(l.L), cr)); });
    XL.forEach(l => { const cr = crossOf(l, ZL); [1, -1].forEach(sd => propsAlong("x", l, sd, hwX(l.L), cr)); });
    // potelets anti-stationnement aux angles des carrefours
    NODES.forEach(({ X, Z }) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { for (const t of [1.5, 3]) { const x = X + a * (hwX(X) + 3 + t), z = Z + b * (hwZ(Z) + .5); if (ok(x, z, .2, 3)) { prop(x, z, 0, 0); take(x, z, .3); } } }));
    // panneaux aux carrefours sans feux
    NODES.filter(n => !n.four).forEach(({ X, Z }) => { const x = X + hwX(X) + .5, z = Z + hwZ(Z) + 3.3; if (!ok(x, z, .2, 3)) return; B.add(new THREE.CylinderGeometry(.04, .04, 2.4, 6), metalM, x, 1.2, z); B.add(new THREE.CylinderGeometry(.32, .32, .03, 8), Math.random() < .5 ? signStop : signNo, x, 2.3, z, 0, PI / 2); blk(x - .1, x + .1, z - .1, z + .1); });
  }

  /* ---------- les trois nouveaux quartiers ---------- */
  const extraSpots = {}, anims = [];
  const QM = WORLD.buildQuartiers({ reserve, fac, G, B, blk, std, boxUV, planeUV, rnd, pick, PI, building, barre, row, face, neon, tree, bench, bin, fence, parkCar, flat, walk, lamp, prop, acts, nightMats, npcSpots, spots: extraSpots, anims, palette, fac2, smokes, smokeM, hwX, hwZ, districtAt,
    M: { asphaltM, sideM, dirtM, concM, conc2M, brickM, grassM, paintM, yellowM, metalM, rustM, roofM, groundFloorM, corniceM, tileM, corrM, glassM, darkM, zincM, leafM, leafM2, trunkM, poleM, redM, towerM, fenceM, stripeM } });

  densify(); streetFurniture();
  const chunks = B.build(G); BH.build(G, false);
  // objets non fusionnés (voitures garées, enseignes, façades interactives…) : masqués quand ils sont loin
  const cull = [], bx = new THREE.Box3(), sph = new THREE.Sphere();
  G.children.forEach(o => { if (o.userData.chunk || o === ground || o === shore || o.isSprite || o.isLight) return; bx.setFromObject(o); if (bx.isEmpty()) return; bx.getBoundingSphere(sph); if (sph.radius > 40) return; cull.push({ o, r: sph.radius, dx: sph.center.x - o.position.x, dz: sph.center.z - o.position.z }); });
  let cullT = 0;

  /* ---------- lieux, PNJ fixes ---------- */
  const spots = SP;
  npcSpots.push(
    { x: 43.4, z: -38.6, ry: -PI / 2, kind: "local", lines: ["« Circule, y a rien à voir. »", "« T'es qui toi ? Tu cherches Momo ? »", "« Si t'as besoin de taf, passe par le téléphone. Pas ici. »", "« Les condés tournent depuis ce matin, fais gaffe. »"] },
    { x: 43.2, z: -41.4, ry: -PI / 2 - .4, kind: "local", lines: ["« Tu traînes trop par ici. »", "« Les Corsaires du port veulent nos spots. Ça va chauffer. »"] },
    { x: 39.5, z: -35.5, ry: -2.2, kind: "local", lines: ["« On guette. Toi tu fais ta vie. »"] },
    { x: -39.5, z: 6.3, ry: PI, kind: "civ", lines: ["« Le bus ? Il passe quand il veut. »", "« Ça fait 40 minutes que j'attends. »"] },
    { x: -89.2, z: 30.8, ry: -2.4, kind: "civ", lines: ["« Viens te réchauffer. Ici personne pose de questions. »"] },
    { x: -88.6, z: 29.2, ry: -1.2, kind: "civ", lines: ["« J'ai bossé 20 ans au port. Maintenant, rien. »"] },
    { x: -97, z: -27, ry: 0, kind: "police", lines: ["« Circulez. »", "« Vous avez quelque chose à déclarer ? »"] },
    { x: 28, z: 22, ry: PI, kind: "civ", lines: ["« Les urgences ? Trois heures d'attente, minimum. »"] }
  );
  const territory = { x0: 71, x1: 121, z0: 135, z1: 185, name: "Les docks — territoire des Corsaires" };
  const respawn = { hospital: { x: 32, z: 18, yaw: 0 }, police: { x: -96, z: -24, yaw: PI } };
  const roadLines = { LINES, XL, ZL, NODES, hwZ, hwX, EDGE, crossOf };
  Object.assign(spots, extraSpots); Object.values(spots).forEach(sp => { if (!sp.d) sp.d = (districtAt(sp.x, sp.z) || { id: "lilas" }).id; });

  /* ---------- animation ---------- */
  return {
    name: "lilas", group: G, ox: 0, oz: 0, bounds: [-199.5, 199.5, -199.5, 240], districts: DISTRICTS, districtAt, blocks, acts, lamps, spots, npcSpots, territory, respawn, roadLines, parked, signals, wetMats: [asphaltM, sideM, concM, conc2M],
    spawn: { x: -24, z: -6.4, yaw: PI },
    update(dt, now, env, GG, PP) {
      const n = env.night;
      cullT -= dt;
      if (cullT <= 0 && PP) { cullT = .25; const px = PP.x, pz = PP.z;
        for (const c of cull) c.o.visible = Math.hypot(c.o.position.x + c.dx - px, c.o.position.z + c.dz - pz) - c.r < (c.o.userData.isCar ? 110 : 170);
        for (const m of chunks) { const bs = m.geometry.boundingSphere; m.visible = Math.hypot(bs.center.x - px, bs.center.z - pz) - bs.radius < 430; } }
      nightMats.forEach(m => {
        const u = m.userData;
        m.emissiveIntensity = u.lamp ? (n > .4 ? 2.2 : 0) : u.neon ? .5 + n * 1.6 : u.studio ? (n > .4 ? 1.1 : 0) : u.ad ? .1 + n * .6 : u.villa ? n * .25 : u.tower ? n * .5 : u.office ? .05 + n * .9 : u.pool ? .25 + n * .6 : n * 1.25;
      });
      lamps.forEach(l => { if (l.broken) l.broken.material.emissiveIntensity = n > .4 && Math.random() < .82 ? 2.2 : 0; });
      poolM.opacity = n * .55; sodium.opacity = n * .9; 
      signals.t += dt; const cyc = signals.t % 30; signals.phase = cyc < 15 ? "x" : "z"; signals.yellow = (cyc % 15) > 12;
      ["x", "z"].forEach(ax => { const on = signals.phase === ax; TL[ax].g.color.setHex(on && !signals.yellow ? 0x30ff60 : 0x002200); TL[ax].y.color.setHex(on && signals.yellow ? 0xffb020 : 0x221a00); TL[ax].r.color.setHex(!on ? 0xff2a2a : 0x220000); });
      anims.forEach(f => f(dt, now, n));
      blinkM.emissiveIntensity = Math.sin(now / 300) > 0 ? 2.5 : 0;
      fireL.intensity = 2.2 + Math.random() * 1.2; flame.scale.set(.9 + Math.random() * .3, 1.1 + Math.random() * .4, 1);
      smokes.forEach(s => { s.userData.t += dt * .05; if (s.userData.t > 1) s.userData.t = 0; const t = s.userData.t, c = s.userData.c; s.position.set(c[0] + t * 40, c[2] + t * 60, c[1] - t * 10); s.scale.setScalar(8 + t * 40); });
    }
  };
};
