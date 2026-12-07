/* La Combine — les trois quartiers autour des Lilas :
   Les Hauts (riche, au nord), la zone industrielle et le port (au sud), le quartier d'affaires (à l'est). */
WORLD.buildQuartiers = function (H) {
  "use strict";
  const { G, B, blk, std, boxUV, planeUV, rnd, pick, PI, building, row, face, neon, tree, bench, fence, parkCar, flat, lamp, acts, nightMats, npcSpots, spots, anims, palette, fac2, M } = H; const fac = H.fac;
  const box = (w, h, d, m, x, y, z, ry) => B.add(new THREE.BoxGeometry(w, h, d), m, x, y, z, ry || 0);
  const cyl = (rt, rb, h, seg, m, x, y, z) => B.add(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
  const spot = (id, x, z, name) => { spots[id] = { x, z, name }; };

  /* ---------- matériaux propres aux quartiers ---------- */
  const HAUSS = [fac2("haussmann"), fac2("haussmann"), fac2("haussmann")];
  const VERRE = [fac2("verre"), fac2("verre"), fac2("verre"), fac2("verre")];
  const USINE = fac2("usine"), VILLA = fac2("villa");
  const paveT = TX.tex(TX.canvas(256, 256, (g, w, h) => { g.fillStyle = "#6e6a64"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = -64; x < w; x += 64) { const v = rnd(-10, 10); g.fillStyle = "rgb(" + (128 + v) + "," + (124 + v) + "," + (118 + v) + ")"; g.fillRect(x + ((y / 32) % 2) * 32, y, 62, 30); } TX.noise(g, w, h, 6000, .08); }), true);
  const paveM = std({ map: paveT, roughness: .8 });
  const gravelM = std({ map: TX.tex(TX.canvas(256, 256, (g, w, h) => { g.fillStyle = "#8f8570"; g.fillRect(0, 0, w, h); TX.noise(g, w, h, 30000, .25); }), true), roughness: 1 });
  const hedgeM = std({ color: 0x2f4a24, roughness: .95 }), wallW = std({ color: 0xc9c2b4, roughness: .85 }), stoneM = std({ color: 0xb9ae98, roughness: .8 });
  const waterT = TX.water(); waterT.repeat.set(8, 8);
  const poolM = std({ color: 0x2fa6c8, roughness: .05, metalness: .1, bumpMap: waterT, bumpScale: .04, emissive: 0x1a7fa0, emissiveIntensity: .25 }); poolM.userData.pool = true; nightMats.push(poolM);
  const seaT = TX.water(); seaT.repeat.set(60, 30);
  const seaM = std({ color: 0x1b3040, roughness: .12, metalness: .25, bumpMap: seaT, bumpScale: .08 });
  const goldM = std({ color: 0xd4af37, metalness: 1, roughness: .25 }), redPaint = std({ color: 0xb3261e, roughness: .5 }), orangeM = std({ color: 0xd88a1c, metalness: .4, roughness: .5 });
  const palmTrunk = std({ color: 0x8a7258, roughness: .9 }), palmLeaf = std({ color: 0x3f6a2a, roughness: .8, side: THREE.DoubleSide });
  const railM = std({ color: 0x5a5a5e, metalness: .8, roughness: .35 }), sleeperM = std({ color: 0x4a3a2a, roughness: 1 });
  const hiVis = std({ color: 0xff8a1a, roughness: .6 });
  anims.push((dt) => { waterT.offset.x += dt * .02; seaT.offset.x += dt * .006; seaT.offset.y += dt * .004; });

  function palm(x, z, s) {
    s = s || 1; const h = rnd(5, 7) * s;
    for (let i = 0; i < 6; i++) B.add(new THREE.CylinderGeometry(.16 * s, .2 * s, h / 6 + .05, 7), palmTrunk, x + i * .06, h / 12 + i * h / 6, z);
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2, gg = new THREE.PlaneGeometry(3.2 * s, .7 * s); gg.translate(1.6 * s, 0, 0); gg.rotateX(PI / 2); gg.rotateZ(-.45); gg.rotateY(a); B.add(gg, palmLeaf, x + .36, h, z); }
    blk(x - .3, x + .3, z - .3, z + .3);
  }
  function cypress(x, z) { cyl(.12, .15, 1.2, 6, M.trunkM, x, .6, z); B.add(new THREE.ConeGeometry(.9, 6, 8), hedgeM, x, 4, z); blk(x - .4, x + .4, z - .4, z + .4); }
  function hedge(x0, z0, x1, z1, h) { const w = Math.abs(x1 - x0) || .8, d = Math.abs(z1 - z0) || .8; box(w, h || 1.1, d, hedgeM, (x0 + x1) / 2, (h || 1.1) / 2, (z0 + z1) / 2); blk(Math.min(x0, x1) - .4, Math.max(x0, x1) + .4, Math.min(z0, z1) - .4, Math.max(z0, z1) + .4, h || 1.1); }
  function wall(x0, z0, x1, z1, h, m) { const w = Math.abs(x1 - x0) || .35, d = Math.abs(z1 - z0) || .35; box(w, h, d, m || wallW, (x0 + x1) / 2, h / 2, (z0 + z1) / 2); box(w + .1, .12, d + .1, M.conc2M, (x0 + x1) / 2, h + .06, (z0 + z1) / 2); blk(Math.min(x0, x1) - .2, Math.max(x0, x1) + .2, Math.min(z0, z1) - .2, Math.max(z0, z1) + .2, h); }
  function planter(x, z) { box(1.6, .6, 1.6, M.conc2M, x, .3, z); tree(x, z, .8); }
  function fountain(x, z, r) {
    cyl(r, r + .3, .7, 28, stoneM, x, .35, z); B.add(new THREE.CylinderGeometry(r - .3, r - .3, .05, 28), poolM, x, .66, z); cyl(.5, .8, 2.2, 12, stoneM, x, 1.1, z); cyl(1.4, 1.2, .3, 16, stoneM, x, 2.3, z);
    blk(x - r, x + r, z - r, z + r, .75);
    const jetM = new THREE.MeshBasicMaterial({ color: 0x9fc4d8, transparent: true, opacity: .22, depthWrite: false });
    const jet = new THREE.Mesh(new THREE.ConeGeometry(.5, 2.4, 10, 1, true), jetM); jet.position.set(x, 3.6, z); jet.rotation.x = PI; G.add(jet);
    anims.push((dt, now) => { jet.scale.y = 1 + Math.sin(now / 180) * .08; });
  }
  function metro(x, z, ry, id, name) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
    const rail = std({ color: 0x2f5d3a, metalness: .5, roughness: .4 });
    [[-1.4, 0], [1.4, 0]].forEach(([a]) => { const r = new THREE.Mesh(new THREE.BoxGeometry(.08, 1, 4), rail); r.position.set(a, .5, 0); g.add(r); });
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1, .08), rail); back.position.set(0, .5, -2); g.add(back);
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3.8), std({ color: 0x0a0a0a })); hole.rotation.x = -PI / 2; hole.position.set(0, .03, 0); g.add(hole);
    const mM = std({ map: TX.sign("M", "#ffffff", "#1f5e9a", 128, 128), emissive: 0xffffff, emissiveMap: TX.sign("M", "#ffffff", "#1f5e9a", 128, 128), emissiveIntensity: .5 }); mM.userData.neon = true; nightMats.push(mM);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 3.2, 8), M.metalM); pole.position.set(1.7, 1.6, 2.1); g.add(pole);
    const sg = new THREE.Mesh(new THREE.BoxGeometry(.7, .7, .1), mM); sg.position.set(1.7, 3.3, 2.1); g.add(sg);
    const pl = new THREE.Mesh(new THREE.BoxGeometry(2.6, .5, .06), std({ map: TX.sign("MÉTRO · " + name.toUpperCase(), "#ffffff", "#1f5e9a", 512, 96, "700 40px Arial, sans-serif") })); pl.position.set(0, 1.25, -2.06); g.add(pl);
    hole.userData.act = "metro"; hole.userData.info = { id }; acts.push(hole); sg.userData.act = "metro"; sg.userData.info = { id }; acts.push(sg);
    const c = Math.cos(ry), s = Math.sin(ry); blk(x - 1.6, x + 1.6, z - 2.1, z + 2.1, .9);
    spots["metro_" + id] = { x: x + s * 3.2, z: z + c * 3.2, name: "la station de métro " + name, metro: id, yaw: ry };
  }

  /* =====================================================================
     LES HAUTS — quartier riche (nord) : rangées r0 (villas) et r1
     ===================================================================== */
  const BX = c => [-192 + c * 64 + 7, -192 + (c + 1) * 64 - 7], BZ = r => [-192 + r * 64 + 7, -192 + (r + 1) * 64 - 7];
  const reserve = H.reserve;
  // r1 c0 : îlot haussmannien et commerces de luxe
  flat(50, 50, M.conc2M, -160, -96, .015, 8, 8);
  const h1 = row("z", -185, -135, -71, 1, ["cafe", "bijouterie", "boutique", "immo"], [5, 6], HAUSS);
  const bij = h1.find(o => o.shop === "bijouterie") || h1[1]; spot("bijouterie", bij.c, -69.5, "la bijouterie Rossi");
  row("z", -185, -135, -121, -1, null, [5, 6], HAUSS);
  row("x", -108, -84, -185, -1, null, [5, 6], HAUSS);
  row("x", -108, -84, -135, 1, ["galerie", "none"], [5, 6], HAUSS);
  tree(-160, -96, 1.1);
  [0, 1, 2].forEach(i => { const x = h1[0].c - 3 + i * 2.4; box(.7, .04, .7, std({ color: 0xcfcac0 }), x, .9, -69.6); cyl(.03, .03, .85, 6, M.metalM, x, .45, -69.6); });

  // r1 c1 : place de l'Hôtel de ville
  flat(50, 50, gravelM, -96, -96, .016, 6, 6);
  [[-109, -80], [-83, -80]].forEach(([x, z]) => { flat(18, 10, M.grassM, x, z, .03, 4, 4); hedge(x - 9, z - 5, x + 9, z - 5, .7); hedge(x - 9, z + 5, x + 9, z + 5, .7); });
  fountain(-96, -92, 4);
  building(-120, -72, -121, -104, 3, HAUSS[0], 4);
  for (let i = 0; i < 6; i++) { const x = -106 + i * 4; cyl(.45, .5, 9.5, 14, stoneM, x, 5.15, -102.6); blk(x - .5, x + .5, -103.1, -102.1); }
  box(24, 1, 3, stoneM, -96, 10.4, -102.6); const ped = new THREE.CylinderGeometry(1, 1, 1, 3); ped.rotateZ(PI / 2); ped.rotateY(PI / 2); ped.scale(12.5, 2.4, 1.5); B.add(ped, stoneM, -96, 11.8, -102.6);
  box(26, .4, 4, stoneM, -96, .2, -100.8); blk(-109, -83, -102.8, -98.8, .4);
  face(3, 4, std({ color: 0x3a2a1e, roughness: .5 }), -96, 2.4, -103.98, 0, "mairie");
  neon("HÔTEL DE VILLE", "#ffffff", 8, 1, -96, 8.2, -103.4, 0);
  [-106, -86].forEach(x => { cyl(.05, .05, 8, 6, M.metalM, x, 13, -103.5); [0x1f3b8f, 0xffffff, 0xd0202a].forEach((c, i) => box(.02, 1, .5, std({ color: c, side: THREE.DoubleSide }), x, 16.4, -103.25 + i * .5)); });
  bench(-104, -92, PI / 2); bench(-88, -92, PI / 2);
  spot("mairie", -96, -96, "la place de l'Hôtel de ville");
  metro(-77, -76, PI, "hauts", "Les Hauts");
  reserve(-121, -71, -104, -71);

  // r1 c2 : concession automobile de luxe
  flat(50, 50, paveM, -32, -96, .015, 10, 10);
  const SX0 = -55, SX1 = -9, SZ0 = -90, SZ1 = -72;
  box(SX1 - SX0, .1, SZ1 - SZ0, std({ color: 0xb0b0b0, roughness: .08, metalness: .1 }), (SX0 + SX1) / 2, .07, (SZ0 + SZ1) / 2);
  box(SX1 - SX0 + .6, .5, SZ1 - SZ0 + .6, std({ color: 0xb8b4ac, roughness: .5 }), (SX0 + SX1) / 2, 6.25, (SZ0 + SZ1) / 2);
  const gl = std({ color: 0xb8d4e4, transparent: true, opacity: .22, roughness: .02, metalness: .3 });
  box(SX1 - SX0, 6, .08, gl, (SX0 + SX1) / 2, 3, SZ0); blk(SX0, SX1, SZ0 - .1, SZ0 + .1);
  box(.08, 6, SZ1 - SZ0, gl, SX0, 3, (SZ0 + SZ1) / 2); blk(SX0 - .1, SX0 + .1, SZ0, SZ1); box(.08, 6, SZ1 - SZ0, gl, SX1, 3, (SZ0 + SZ1) / 2); blk(SX1 - .1, SX1 + .1, SZ0, SZ1);
  box(-36 - SX0, 6, .08, gl, (SX0 - 36) / 2, 3, SZ1); blk(SX0, -36, SZ1 - .1, SZ1 + .1); box(SX1 + 28, 6, .08, gl, (-28 + SX1) / 2, 3, SZ1); blk(-28, SX1, SZ1 - .1, SZ1 + .1);
  for (let x = SX0; x <= SX1; x += 4.6) { box(.15, 6, .15, M.metalM, x, 3, SZ1); box(.15, 6, .15, M.metalM, x, 3, SZ0); }
  neon("PRESTIGE AUTOMOBILES", "#ff3b3b", 14, 1.2, -32, 7.2, SZ1 + .1, 0);
  [[-50, -81, 0x111111], [-43, -84, 0xb01020], [-21, -81, 0xf2f2f2], [-14, -84, 0xd4a017]].forEach(([x, z, c]) => parkCar(x, z, PI / 2 + .3, c, { type: "sport" }));
  const lux = parkCar(-32, -79, -PI / 2, 0x0a2a5a, { type: "sport" }); lux.lux = true;
  spot("showroom", -32, -69.5, "la concession Prestige");
  row("z", -57, -7, -121, -1, null, [5, 6], HAUSS);
  reserve(-57, -7, -92, -71);

  // r1 c3 : résidence fermée « Les Jardins »
  flat(50, 50, M.grassM, 32, -96, .015, 5, 5);
  wall(7, -71.2, 28, -71.2, 2.4); wall(36, -71.2, 57, -71.2, 2.4); wall(7, -121, 57, -121, 2.4); wall(7, -121, 7, -71.2, 2.4); wall(57, -121, 57, -71.2, 2.4);
  box(8, .3, .3, M.metalM, 32, 2.5, -71.2); for (let i = 0; i < 6; i++) { box(.04, 2, .04, M.metalM, 28.3, 1.1, -71.6 - i * .5); box(.04, 2, .04, M.metalM, 35.7, 1.1, -71.6 - i * .5); }
  flat(8, 20, paveM, 32, -82, .03, 4, 4);
  building(10, 28, -118, -100, 5, VILLA, 0); building(36, 54, -118, -100, 5, VILLA, 0);
  box(12, .05, 6, poolM, 20, .06, -86); box(13, .2, 7, stoneM, 20, .03, -86); blk(13.5, 26.5, -89, -83, .3);
  [[14, -78], [18, -78], [22, -78]].forEach(([x, z]) => { box(.7, .15, 1.8, std({ color: 0xcfcac0 }), x, .35, z); blk(x - .4, x + .4, z - .9, z + .9, .45); });
  [[10, -75], [54, -75], [46, -88]].forEach(([x, z]) => palm(x, z));
  spot("residence", 32, -84, "la résidence Les Jardins");
  npcSpots.push({ x: 30.5, z: -69.6, ry: 0, kind: "civ", style: "guard", lines: ["« Résidence privée, monsieur. »", "« Vous avez rendez-vous avec quelqu'un ? »", "« Les caméras enregistrent tout, je préfère vous prévenir. »"] });
  reserve(7, 57, -121, -71);

  // r0 c0..c3 : les villas
  const VCOL = [0x1a1a1a, 0xf2f2f2, 0x2a2f3a, 0x6a0e14, 0x9a9aa0];
  for (let c = 0; c < 4; c++) {
    const [bx0, bx1] = BX(c); flat(50, 50, M.grassM, (bx0 + bx1) / 2, -160, .012, 4, 4); reserve(bx0, bx1, -185, -135);
    for (let i = 0; i < 2; i++) {
      const x0 = bx0 + i * 25, x1 = x0 + 25, cc = (x0 + x1) / 2, gate = cc + 7;
      wall(x0, -136.5, gate - 2.5, -136.5, 2.2); wall(gate + 2.5, -136.5, x1, -136.5, 2.2);
      if (i === 1) hedge(x0, -137.5, x0, -184, 2.4);
      flat(5, 12, paveM, gate, -143, .03, 3, 3);
      const hx = cc - 3, hz = -160;
      building(hx - 7, hx + 7, hz - 6, hz + 6, 1, VILLA, 0); box(15, .3, 13, std({ color: 0xcfcac0 }), hx, 3.15, hz);
      building(hx - 2, hx + 7, hz - 5, hz + 4, 1, VILLA, 3.3); box(10, .3, 10, std({ color: 0xcfcac0 }), hx + 2.5, 6.45, hz - .5);
      box(7, .1, 2.2, M.metalM, hx - 3.5, 3.4, hz + 7.1); box(7, .9, .05, gl, hx - 3.5, 3.9, hz + 8.2);
      box(9, .05, 4, poolM, cc, .06, -176); box(10, .2, 5, stoneM, cc, .03, -176); blk(cc - 5, cc + 5, -178.5, -173.5, .3);
      palm(cc - 9, -172); cypress(x0 + 2.5, -140); cypress(x1 - 2.5, -140);
      if ((c + i) % 3 !== 2) parkCar(gate, -143, -PI / 2, VCOL[(c * 2 + i) % VCOL.length], { type: (c + i) % 2 ? "sport" : "sedan" });
      if (c === 2 && i === 0) spot("villa", cc - 3, -146, "la villa des Roche (balise)");
    }
  }

  /* =====================================================================
     ZONE INDUSTRIELLE (rangée r5) ET PORT (sud)
     ===================================================================== */
  // r5 c0 : l'usine
  flat(50, 50, M.concM, -160, 160, .015, 8, 8);
  building(-184, -138, 146, 176, 4, USINE, 0);
  for (let i = 0; i < 5; i++) { const x = -179.4 + i * 9.2; const gg = new THREE.BoxGeometry(9.4, .25, 30); gg.rotateZ(.42); B.add(gg, M.corrM[0], x, 14, 161); box(.1, 3.8, 30, gl, x + 4.2, 14, 161); }
  cyl(1.6, 2.4, 38, 16, M.brickM, -141, 19, 181); box(4, .6, 4, M.brickM, -141, 38.4, 181); blk(-143.5, -138.5, 178.5, 183.5);
  for (let i = 0; i < 10; i++) { const sp = new THREE.Sprite(H.smokeM); sp.userData = { c: [-141, 181, 39], t: i / 10 }; G.add(sp); H.smokes.push(sp); }
  [-176, -166, -156].forEach(x => face(4, 4.2, std({ map: TX.shopFront("garage") }), x, 2.1, 176.02, PI));
  parkCar(-170, 182, PI / 2, 0xe8e8e8, { type: "van", cargo: true }); parkCar(-155, 182, PI / 2, 0x2c4b7a, { type: "van", cargo: true });
  fence(-185, 135.5, -165, 135.5, 2.6); fence(-157, 135.5, -135, 135.5, 2.6);
  neon("MÉCANIQUE DU SUD", "#ffcc33", 10, 1.2, -161, 13, 145.85, PI);
  spot("usine", -161, 140, "l'usine Mécanique du Sud");
  npcSpots.push({ x: -162, z: 139, ry: PI, kind: "civ", style: "worker", lines: ["« On embauche plus. On licencie. »", "« Trois équipes, nuit comprise. Et toujours le même salaire. »"] });
  reserve(-185, -135, 135, 185);

  // r5 c1 : gare de fret
  flat(50, 50, gravelM, -96, 160, .015, 10, 10);
  [152, 164, 176].forEach((z, ti) => {
    box(50, .12, .1, railM, -96, .12, z - .72); box(50, .12, .1, railM, -96, .12, z + .72);
    for (let x = -120.5; x < -71.5; x += .9) box(.25, .08, 2.4, sleeperM, x, .05, z);
    for (let k = 0; k < 2; k++) {
      const wx = -112 + k * 15 + ti * 4, tank = (ti + k) % 3 === 2, m = pick(M.corrM);
      if (tank) { const tg = new THREE.CylinderGeometry(1.4, 1.4, 11, 18); tg.rotateZ(PI / 2); B.add(tg, std({ color: pick([0x2a2a2a, 0x8a8a8a, 0x5a1a1a]), metalness: .5, roughness: .5 }), wx, 2.4, z); }
      else B.add(boxUV(12, 3, 2.9, 3, 3), m, wx, 2.4, z);
      box(11, .4, 2.6, M.darkM, wx, .8, z); [-4, 4].forEach(b => box(2, .7, 2.2, M.darkM, wx + b, .45, z));
      blk(wx - 6, wx + 6, z - 1.5, z + 1.5, 3.9);
    }
  });
  box(1, 1.2, 3, redPaint, -72, .6, 152); box(1, 1.2, 3, redPaint, -72, .6, 176);
  neon("FRET", "#3ab0ff", 3, .8, -96, 4.5, 135.6, PI);
  spot("rails", -96, 158, "la gare de fret");
  metro(-80, 140, 0, "indus", "Zone industrielle");
  reserve(-121, -71, 135, 185);

  // r5 c2 : entrepôts logistiques
  flat(50, 50, M.asphaltM, -32, 160, .015);
  [[-55, -9, 137, 152], [-55, -9, 170, 185]].forEach(([x0, x1, z0, z1], k) => {
    B.add(boxUV(x1 - x0, 10, z1 - z0, 6, 6), M.corrM[k ? 2 : 0], (x0 + x1) / 2, 5, (z0 + z1) / 2); box(x1 - x0 + .4, .4, z1 - z0 + .4, M.roofM, (x0 + x1) / 2, 10.2, (z0 + z1) / 2); blk(x0, x1, z0, z1);
    for (let x = x0 + 6; x < x1 - 4; x += 10) face(5, 5, std({ map: TX.shopFront("garage") }), x, 2.5, k ? z0 - .02 : z1 + .02, k ? PI : 0);
  });
  neon("TRANSPORTS MARTIN", "#ff9a3a", 12, 1.3, -32, 8, 136.84, PI);
  for (let i = 0; i < 6; i++) { const x = rnd(-52, -14), z = rnd(156, 165); box(1.2, .15, 1, std({ color: 0xb08a5a }), x, .1, z); if (Math.random() < .6) B.add(boxUV(1.1, 1, .9, 1, 1), std({ color: 0xc8b090 }), x, .7, z); blk(x - .6, x + .6, z - .5, z + .5, 1.2); }
  parkCar(-44, 161, 0, 0xffffff, { type: "van", cargo: true }); parkCar(-20, 161, 0, 0x8a1c1c, { type: "van", cargo: true });
  spot("entrepot", -32, 161, "les entrepôts Martin");
  reserve(-57, -7, 135, 185);

  // r5 c3 : garage du port + hangar abandonné
  flat(50, 50, M.concM, 32, 160, .015, 8, 8);
  building(10, 40, 136, 152, 2, fac2("usine"), 0);
  face(8, 4.6, std({ map: TX.shopFront("garage"), roughness: .5 }), 25, 2.3, 135.98, PI, "garage");
  neon("GARAGE DU PORT", "#ffcc33", 9, 1.2, 25, 5.6, 135.84, PI);
  parkCar(14, 158, 0, 0x5d6b4a, { bricks: true });
  spot("garage", 25, 130.5, "le Garage du Port");
  npcSpots.push({ x: 31, z: 133.6, ry: PI, kind: "local", lines: ["« Tu ramènes une caisse ici, je te la désosse en une nuit. »", "« Gare-la devant la porte, j'arrive. Pas de questions. »", "« Les voitures de luxe des Hauts, c'est là que je paye le mieux. »"] });
  building(30, 56, 158, 185, 3, fac2("usine"), 0);
  face(14, 4, std({ map: TX.graffiti(1024, 260, ["LABO", "C13", "ZONE"], "#6c7177"), roughness: .9 }), 43, 2.2, 157.98, PI);
  fence(7, 185, 30, 185, 3); fence(7, 155, 7, 185, 3);
  for (let i = 0; i < 6; i++) B.add(new THREE.BoxGeometry(rnd(.5, 1.5), rnd(.2, .6), rnd(.5, 1.2)), pick([M.rustM, M.conc2M]), rnd(10, 28), .2, rnd(160, 182), rnd(0, 3));
  spot("hangar", 18, 170, "le hangar abandonné");
  reserve(7, 57, 152, 185);

  // r5 c4 : les docks (territoire des Corsaires)
  flat(50, 50, M.asphaltM, 96, 160, .016);
  for (let i = 0; i < 10; i++) { const x = 76 + (i % 5) * 9, z = 160 + Math.floor(i / 5) * 9, stack = 1 + Math.floor(Math.random() * 3); for (let s = 0; s < stack; s++) B.add(boxUV(6.1, 2.6, 2.45, 3, 3), pick(M.corrM), x, 1.3 + s * 2.6, z); blk(x - 3.05, x + 3.05, z - 1.25, z + 1.25, stack * 2.6); }
  B.add(boxUV(22, 9, 10, 6, 6), M.corrM[0], 108, 4.5, 179); box(22.4, .4, 10.4, M.roofM, 108, 9.2, 179); blk(97, 119, 174, 184);
  face(14, 4, std({ map: TX.graffiti(1024, 230, ["CORSAIRES", "C13"], "#6c7177") }), 108, 2.4, 173.98, PI);
  for (let i = 0; i < 6; i++) { const x = rnd(74, 118), z = rnd(138, 150); cyl(.35, .35, .9, 12, pick([M.rustM, std({ color: 0x2a5a8a }), std({ color: 0xb03020 })]), x, .45, z); blk(x - .35, x + .35, z - .35, z + .35, .95); }
  fence(71, 135.5, 90, 135.5, 3); fence(100, 135.5, 121, 135.5, 3);
  spot("docks", 95, 146, "les docks");
  reserve(71, 121, 135, 185);

  // r5 c5 : station-service + chantier
  flat(50, 50, M.concM, 160, 160, .015, 8, 8);
  box(20, .5, 11, std({ color: 0xcfcac0, roughness: .5 }), 152, 5.2, 143);
  [[144, 139], [160, 139], [144, 147], [160, 147]].forEach(([x, z]) => { box(.4, 5, .4, std({ color: 0xcfcfcf }), x, 2.5, z); blk(x - .25, x + .25, z - .25, z + .25); });
  [[148, 143], [156, 143]].forEach(([x, z]) => { box(.8, 1.6, .5, std({ color: 0xd02020, roughness: .5 }), x, .8, z); blk(x - .45, x + .45, z - .3, z + .3, 1.7); });
  neon("STATION 24/24", "#ffe14d", 8, 1, 152, 5.9, 137.4, PI);
  spot("station", 152, 139, "la station-service");
  flat(46, 24, H.M.dirtM, 160, 172, .02);
  fence(137, 158, 185, 158, 2.2); fence(137, 158, 137, 185, 2.2);
  for (let i = 0; i < 4; i++) B.add(new THREE.ConeGeometry(rnd(1.5, 2.6), rnd(1.2, 2), 8), std({ color: 0xc2a46a, roughness: 1 }), rnd(145, 180), .7, rnd(164, 182));
  box(1.2, 22, 1.2, M.corrM[4], 178, 11, 178); box(24, 1, 1, M.corrM[4], 170, 22, 178); blk(177.2, 178.8, 177.2, 178.8);
  box(6, 2.6, 2.4, M.corrM[2], 150, 1.3, 176); blk(147, 153, 174.8, 177.2, 2.7);
  spot("chantier", 160, 168, "le chantier");
  reserve(135, 185, 135, 185);

  // bande sud : le port
  flat(398, 37, M.asphaltM, 0, 217.5, .014);
  for (let x = -195; x < 195; x += 6) B.add(new THREE.PlaneGeometry(.2, 3), M.yellowM, x, .03, 230, 0, -PI / 2);
  box(400, 1.6, 1.2, M.concM, 0, -.8, 236.6); box(400, .25, 1.4, M.conc2M, 0, .12, 236.4);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 470), seaM); sea.rotation.x = -PI / 2; sea.position.set(0, -1.1, 471); sea.receiveShadow = true; G.add(sea);
  const seaBed = new THREE.Mesh(new THREE.PlaneGeometry(1800, 470), std({ color: 0x0a1418 })); seaBed.rotation.x = -PI / 2; seaBed.position.set(0, -4, 471); G.add(seaBed);
  blk(-200, 200, 236, 300, 99);
  for (let x = -192; x < 194; x += 12) { cyl(.25, .3, .6, 10, M.darkM, x, .3, 234.6); blk(x - .3, x + .3, 234.3, 234.9, .7); }
  for (let i = 0; i < 18; i++) { const x = -178 + (i % 9) * 8.5, z = 207 + Math.floor(i / 9) * 10, st = 1 + Math.floor(Math.random() * 3); for (let s = 0; s < st; s++) B.add(boxUV(2.45, 2.6, 6.1, 3, 3), pick(M.corrM), x, 1.3 + s * 2.6, z); blk(x - 1.25, x + 1.25, z - 3.05, z + 3.05, st * 2.6); }
  spot("conteneurs", -100, 222, "le parc à conteneurs");
  [10, 55].forEach(x => {
    [[-7, 220], [7, 220], [-7, 234], [7, 234]].forEach(([a, b]) => { box(1.2, 30, 1.2, orangeM, x + a, 15, b); blk(x + a - .7, x + a + .7, b - .7, b + .7); });
    box(16, 2, 16, orangeM, x, 30, 227); box(3, 2.4, 60, orangeM, x, 34, 245); box(3, 3, 4, std({ color: 0xcfcac0 }), x, 31.5, 250);
    for (let k = 0; k < 4; k++) box(.05, 20, .05, M.metalM, x - .5 + k * .3, 24, 250);
  });
  const hullM = std({ color: 0x1d2630, roughness: .6, metalness: .3 }), hullR = std({ color: 0x8a1c1c, roughness: .7 });
  box(140, 6, 20, hullM, 20, 2.4, 250); box(140, 2.6, 20.2, hullR, 20, -1.4, 250);
  building(-45, -30, 243, 257, 4, fac2("villa"), 5.4); box(9, 8, 3, std({ color: 0xcfcac0 }), -37.5, 22, 250); cyl(.8, .8, 10, 10, hullR, -37.5, 30, 250);
  for (let i = 0; i < 27; i++) B.add(boxUV(6.1, 2.6, 2.45, 3, 3), pick(M.corrM), -20 + (i % 9) * 7.5, 6.7 + Math.floor(i / 9) * 2.6, 243 + (i % 3) * 5.5);
  B.add(boxUV(70, 12, 18, 6, 6), M.corrM[3], 140, 6, 211); box(70.4, .4, 18.4, M.roofM, 140, 12.2, 211); blk(105, 175, 202, 220);
  neon("HANGAR 12", "#ffffff", 6, 1, 140, 9, 220.16, 0);
  spot("port", 32, 226, "le quai du port");
  npcSpots.push({ x: 36, z: 230, ry: PI, kind: "civ", style: "worker", lines: ["« Les conteneurs arrivent de partout. Personne n'ouvre tout. »", "« Le soir, les Corsaires font leurs affaires sur le quai. »"] });

  /* =====================================================================
     QUARTIER D'AFFAIRES (est) : colonnes c4 et c5, rangées r0 à r4
     ===================================================================== */
  for (let r = 0; r < 5; r++) { flat(50, 50, paveM, 96, -160 + r * 64, .016, 8, 8); flat(50, 50, paveM, 160, -160 + r * 64, .016, 8, 8); }
  // c4 r0 et r1 : tours de bureaux
  building(76, 110, -182, -150, 26, VERRE[0], 6); face(4, 3.5, std({ color: 0x9fd0ff, emissive: 0x9fd0ff, emissiveIntensity: .4, roughness: .1 }), 93, 1.75, -149.98, 0); neon("AXA-LIS", "#9fd0ff", 6, 1.2, 93, 5, -149.85, 0);
  building(78, 114, -118, -88, 18, VERRE[1], 6);
  [[80, -80], [96, -77], [112, -80], [80, -140], [112, -140]].forEach(([x, z]) => planter(x, z));
  spot("tours", 96, -82, "le pied des tours"); reserve(71, 121, -88, -71);
  // c4 r2 : la banque
  building(74, 112, -54, -12, 3, HAUSS[1], 5);
  for (let i = 0; i < 7; i++) { const z = -45 + i * 4; cyl(.55, .6, 13, 14, stoneM, 72.4, 6.5, z); blk(71.8, 73, z - .6, z + .6); }
  box(2.4, 1.4, 30, stoneM, 72.6, 13.7, -33); const ped2 = new THREE.CylinderGeometry(1, 1, 1, 3); ped2.rotateX(PI / 2); ped2.rotateY(PI); ped2.scale(1.8, 3, 15.5); B.add(ped2, stoneM, 72.8, 15.6, -33);
  face(3.4, 4.5, std({ color: 0x2a2a30, metalness: .6, roughness: .3 }), 73.98, 2.25, -33, -PI / 2, "banque");
  neon("BANQUE DU SUD", "#7ad7ff", 9, 1.2, 73.6, 11.5, -33, -PI / 2);
  spot("banque", 69.5, -33, "la Banque du Sud");
  npcSpots.push({ x: 70, z: -30.2, ry: -PI / 2, kind: "civ", style: "guard", lines: ["« Agence ouverte de 9 h à 17 h. Le distributeur, c'est à gauche. »", "« Pas d'attroupement devant l'entrée, s'il vous plaît. »"] });
  const atmM = std({ map: TX.sign("DAB", "#ffffff", "#1f5e3a", 128, 64) });
  box(.8, 1.8, .6, std({ color: 0x3a3d40, metalness: .6, roughness: .4 }), 73.7, .9, -50); face(.6, .4, atmM, 73.38, 1.4, -50, -PI / 2, "atm"); blk(73.3, 74.2, -50.4, -49.6, 1.9);
  building(114, 121, -54, -12, 10, VERRE[2], 0);
  // c4 r3 : l'esplanade
  fountain(98, 30, 5);
  const arc = new THREE.TorusGeometry(5.5, .8, 10, 30, PI); B.add(arc, redPaint, 104, 0, 48, 0); blk(97.8, 99.2, 47, 49, 6); blk(108.8, 110.2, 47, 49, 6);
  for (let i = 0; i < 4; i++) { const x = 80 + i * 12; planter(x, 12); planter(x, 54); }
  [[88, 40, 0], [108, 36, PI / 2]].forEach(([x, z, r]) => bench(x, z, r));
  box(3, 2.6, 2, std({ color: 0xc0392b }), 116, 1.3, 32); box(3.4, .2, 2.4, std({ color: 0xcfcac0 }), 116, 2.7, 32); blk(114.3, 117.7, 30.8, 33.2, 2.8);
  metro(76, 22, -PI / 2, "affaires", "La Défense du Sud");
  spot("esplanade", 96, 40, "l'esplanade des affaires"); reserve(71, 121, 8, 57);
  // c4 r4 : grand hôtel
  const podM = fac2("haussmann"); podM.userData.style = "podium"; building(74, 120, 74, 118, 2, podM, 4);
  building(84, 112, 82, 110, 22, VERRE[3], 10);
  face(4, 3.2, std({ color: 0xffe9b0, emissive: 0xffd080, emissiveIntensity: .5, roughness: .1 }), 73.98, 1.6, 96, -PI / 2, "hotel");
  neon("GRAND HÔTEL", "#ffd27a", 8, 1.3, 73.84, 6.5, 96, -PI / 2);
  box(1.2, .1, 5, redPaint, 72.3, 3.4, 96); spot("hotel", 69.5, 96, "le Grand Hôtel");
  // c5 : les gratte-ciel
  [[-160, 44], [-96, 38], [-32, 50], [32, 34], [96, 42]].forEach(([z, fl], i) => building(145, 175, z - 15, z + 15, fl, VERRE[i % 4], 8));
  [[140, -128], [180, -128], [140, -64], [180, 0], [140, 64]].forEach(([x, z]) => planter(x, z + (z === 0 ? 10 : 0)));
  npcSpots.push({ x: 92, z: 44, ry: PI / 2, kind: "civ", style: "chic", lines: ["« Je suis en call, désolé. »", "« Les marchés ont pris 2 % ce matin. Enfin, pas pour tout le monde. »", "« Vous cherchez un stage ? Envoyez un CV, comme tout le monde. »"] });

  // métro des Lilas (sur le parking de la tour)
  metro(-12, 12, PI, "lilas", "Les Lilas");
  return { HAUSS, VERRE, USINE };
};
