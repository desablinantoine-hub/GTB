/* La Combine — intérieurs des commerces (épicerie, kebab, armurerie, bar, tabac, pharmacie). */
WORLD.buildShop = function (kind, idx) {
  "use strict";
  const { std, Builder } = WORLD;
  const { rnd, pick } = TX;
  const PI = Math.PI;
  const G = new THREE.Group(), B = Builder(), acts = [], blocks = [];
  const OX = 2000 + idx * 60, OZ = 0; G.position.set(OX, 0, OZ);
  const W = kind === "banque" ? 14 : kind === "bar" || kind === "kebab" ? 11 : kind === "tabac" || kind === "pharmacie" ? 7 : 9, Dp = kind === "banque" ? 12 : kind === "bar" ? 9 : 8, H = kind === "banque" ? 5 : 3.2;
  const blk = (x0, x1, z0, z1, h) => blocks.push([x0, x1, z0, z1, h === undefined ? 99 : h]);
  const look = {
    epicerie: { wall: "#d9d3c2", floor: ["#bfb8a8", "#8a8476"], light: 0xe8f4ff },
    kebab: { wall: "#c9a26b", floor: ["#7a4a2a", "#5a3420"], light: 0xffd9a0 },
    armurerie: { wall: "#5a4a3a", floor: ["#3a3a3a", "#2a2a2a"], light: 0xfff0d8 },
    bar: { wall: "#6b2a24", floor: ["#4a3420", "#3a2818"], light: 0xffc27a },
    tabac: { wall: "#c8c0b0", floor: ["#9a9488", "#7a7468"], light: 0xf0f4ff },
    pharmacie: { wall: "#eef2ee", floor: ["#d8dcd8", "#c0c6c0"], light: 0xf0fff4 },
    bijouterie: { wall: "#2b211b", floor: ["#b8b0a2", "#a49c8e"], light: 0xffe6c0 },
    banque: { wall: "#b9b2a4", floor: ["#a8a296", "#8e887c"], light: 0xf4f6ff }
  }[kind];
  // sol, murs, plafond
  const floorT = TX.tex(TX.canvas(256, 256, (g, w, h) => { for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.fillStyle = ((x + y) / 32) % 2 ? look.floor[0] : look.floor[1]; g.fillRect(x, y, 32, 32); } TX.noise(g, w, h, 8000, .08); for (let i = 0; i < 8; i++) TX.stain(g, rnd(0, w), rnd(0, h), rnd(10, 40), "rgba(30,20,10,.3)"); }), true, [W / 2, Dp / 2]);
  const wallT = TX.tex(TX.canvas(256, 256, (g, w, h) => { g.fillStyle = look.wall; g.fillRect(0, 0, w, h); TX.noise(g, w, h, 6000, .06); for (let i = 0; i < 5; i++) TX.stain(g, rnd(0, w), rnd(0, h), rnd(20, 60), "rgba(60,45,25,.18)"); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, h - 30, w, 30); }), true, [3, 1]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, Dp), std({ map: floorT, roughness: .35 })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; G.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, Dp), std({ color: 0xdedad2 })); ceil.rotation.x = PI / 2; ceil.position.y = H; G.add(ceil);
  const wallM = std({ map: wallT });
  [[W, 0, -Dp / 2, 0], [W, 0, Dp / 2, PI], [Dp, -W / 2, 0, PI / 2], [Dp, W / 2, 0, -PI / 2]].forEach(([w, x, z, ry]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallM); m.position.set(x, H / 2, z); m.rotation.y = ry; m.receiveShadow = true; G.add(m); });
  // néons au plafond
  const tubeM = new THREE.MeshBasicMaterial({ color: look.light, toneMapped: false });
  for (let x = -W / 2 + 2; x < W / 2 - 1; x += 3) B.add(new THREE.BoxGeometry(.18, .06, 1.6), tubeM, x, H - .04, 0);
  const dim = kind === "banque" ? .45 : kind === "bijouterie" ? .4 : 1;
  const L1 = new THREE.PointLight(look.light, (kind === "bar" ? 1.4 : 2.2) * dim, 14, 2); L1.position.set(-W / 4, H - .4, 0); L1.castShadow = true; L1.shadow.mapSize.set(512, 512); L1.shadow.bias = -.003; G.add(L1);
  const L2 = new THREE.PointLight(look.light, (kind === "bar" ? 1.2 : 1.8) * dim, 14, 2); L2.position.set(W / 4, H - .4, 0); G.add(L2);
  G.add(new THREE.HemisphereLight(0xffffff, 0x443322, .35 * dim));
  // porte (sortie) sur le mur avant (z = +Dp/2)
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.3, .08), std({ color: 0x8fb4c8, roughness: .1, metalness: .3, transparent: true, opacity: .6 })); door.position.set(0, 1.15, Dp / 2 - .04); door.userData.act = "exitShop"; G.add(door); acts.push(door);
  B.add(new THREE.BoxGeometry(1.5, .12, .12), std({ color: 0x333333, metalness: .7 }), 0, 2.36, Dp / 2 - .06);
  // comptoir et vendeur
  const counterZ = -Dp / 2 + 1.6;
  const counterM = std({ color: kind === "bar" ? 0x5a3420 : kind === "armurerie" ? 0x2a2a2a : kind === "banque" ? 0x6a5040 : kind === "bijouterie" ? 0x1a1410 : 0x8a7a6a, roughness: .45 });
  B.add(new THREE.BoxGeometry(W * .5, 1.05, .7), counterM, -W * .15, .525, counterZ); blk(-W * .4, W * .1, counterZ - .4, counterZ + .4, 1.1);
  B.add(new THREE.BoxGeometry(W * .52, .06, .8), std({ color: kind === "armurerie" ? 0x9fb7c9 : 0x3a3a3a, roughness: .2, metalness: .2, transparent: kind === "armurerie", opacity: .5 }), -W * .15, 1.08, counterZ);
  const clerkSpec = ACT.randomSpec(kind === "armurerie" ? "contact" : "civ", kind === "banque" || kind === "bijouterie" ? "chic" : null); clerkSpec.topType = kind === "pharmacie" ? "shirt" : clerkSpec.topType; if (kind === "pharmacie") clerkSpec.top = "#f2f2f2";
  const clerk = ACT.makeChar(clerkSpec); clerk.root.position.set(-W * .15, 0, counterZ - .9); G.add(clerk.root);
  clerk.root.userData.act = "clerk"; clerk.root.userData.kind = kind; acts.push(clerk.root);
  // caisse enregistreuse
  B.add(new THREE.BoxGeometry(.4, .25, .35), std({ color: 0x222222, roughness: .5 }), -W * .15 + .9, 1.2, counterZ);
  const regScreen = new THREE.Mesh(new THREE.PlaneGeometry(.25, .12), new THREE.MeshBasicMaterial({ color: 0x40ff80, toneMapped: false })); regScreen.position.set(-W * .15 + .9, 1.38, counterZ + .1); regScreen.rotation.x = -.4; G.add(regScreen);
  const prodC = [0xd35400, 0x27ae60, 0xf1c40f, 0x2980b9, 0xc0392b, 0x8e44ad, 0xecf0f1, 0x16a085].map(c => std({ color: c, roughness: .6 }));
  const shelfM = std({ color: 0x9a9a9a, metalness: .5, roughness: .4 });
  function shelf(x, z, len, ry, rows) {
    const c = Math.cos(ry), s = Math.sin(ry);
    for (let r = 0; r < rows; r++) { B.add(new THREE.BoxGeometry(len, .04, .5), shelfM, x, .3 + r * .5, z, ry);
      for (let a = -len / 2 + .12; a < len / 2 - .1; a += rnd(.14, .24)) { const hgt = rnd(.12, .3); B.add(new THREE.BoxGeometry(rnd(.08, .14), hgt, rnd(.08, .2)), pick(prodC), x + a * c, .32 + r * .5 + hgt / 2, z - a * s, ry); } }
    B.add(new THREE.BoxGeometry(len, rows * .5 + .2, .04), shelfM, x + .25 * s, (rows * .5 + .2) / 2, z + .25 * c, ry);
    const al = Math.abs(c) > .5; blk(al ? x - len / 2 : x - .3, al ? x + len / 2 : x + .3, al ? z - .3 : z - len / 2, al ? z + .3 : z + len / 2);
  }
  let spin = null, tv = null, tvT = null;
  if (kind === "epicerie" || kind === "tabac") {
    shelf(-1.5, .6, 3.2, 0, 4); shelf(2.2, .6, 3.2, 0, 4); shelf(W / 2 - .35, -.5, 4, PI / 2, 4);
    // frigos lumineux
    const fr = std({ color: 0xbfe0ff, emissive: 0xbfe0ff, emissiveIntensity: .6, roughness: .1, transparent: true, opacity: .7 });
    B.add(new THREE.BoxGeometry(.6, 2, 3), fr, -W / 2 + .35, 1, -.4); blk(-W / 2, -W / 2 + .7, -1.9, 1.1);
    for (let i = 0; i < 12; i++) B.add(new THREE.CylinderGeometry(.04, .04, .22, 8), pick(prodC), -W / 2 + .45, .35 + (i % 4) * .45, -1.6 + Math.floor(i / 4) * 1.1);
    if (kind === "tabac") { const sc = TX.tex(TX.canvas(256, 128, (g) => { for (let i = 0; i < 12; i++) { g.fillStyle = pick(["#ffd23a", "#3bd2ff", "#ff4d7a", "#4dff7a"]); g.fillRect(6 + (i % 6) * 41, 8 + Math.floor(i / 6) * 60, 36, 52); } })); B.add(new THREE.PlaneGeometry(2.2, 1.1), std({ map: sc, emissive: 0xffffff, emissiveMap: sc, emissiveIntensity: .3 }), -W * .15, 2.1, -Dp / 2 + .03); }
  } else if (kind === "pharmacie") {
    shelf(-W / 2 + .35, .5, 4, PI / 2, 4); shelf(W / 2 - .35, .5, 4, PI / 2, 4);
    const cr = new THREE.MeshBasicMaterial({ color: 0x30ff60, toneMapped: false }); B.add(new THREE.BoxGeometry(.9, .3, .05), cr, -W * .15, 2.4, -Dp / 2 + .05); B.add(new THREE.BoxGeometry(.3, .9, .05), cr, -W * .15, 2.4, -Dp / 2 + .05);
  } else if (kind === "kebab") {
    spin = new THREE.Mesh(new THREE.CylinderGeometry(.22, .3, .8, 16), std({ color: 0x9a5a2a, roughness: .8, map: TX.tex(TX.canvas(64, 64, (g) => { g.fillStyle = "#9a5a2a"; g.fillRect(0, 0, 64, 64); TX.noise(g, 64, 64, 800, .3); })) }));
    spin.position.set(-W * .15 - 1.2, 1.5, counterZ - .6); G.add(spin);
    B.add(new THREE.BoxGeometry(.7, 1, .2), std({ color: 0xff5a1a, emissive: 0xff5a1a, emissiveIntensity: .8 }), -W * .15 - 1.2, 1.5, counterZ - 1);
    const menu = TX.tex(TX.canvas(512, 160, (g, w, h) => { g.fillStyle = "#111"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd23a"; g.font = "bold 28px Anton, Impact, sans-serif"; ["KEBAB 6,50", "MENU 7,50", "ASSIETTE 9,00", "TACOS 8,00"].forEach((t, i) => g.fillText(t, 20 + (i % 2) * 250, 50 + Math.floor(i / 2) * 60)); }));
    B.add(new THREE.PlaneGeometry(3.2, 1), std({ map: menu, emissive: 0xffffff, emissiveMap: menu, emissiveIntensity: .7 }), -W * .15, 2.5, -Dp / 2 + .03);
    [[2.5, 1], [2.5, 2.8], [-2.5, 2.3]].forEach(([x, z]) => { B.add(new THREE.CylinderGeometry(.45, .45, .04, 16), std({ color: 0xe8e8e8, roughness: .4 }), x, .75, z); B.add(new THREE.CylinderGeometry(.05, .05, .75, 8), shelfM, x, .37, z); blk(x - .45, x + .45, z - .45, z + .45, .8); [[.7, 0], [-.7, 0]].forEach(([a, b]) => { B.add(new THREE.BoxGeometry(.4, .05, .4), std({ color: 0xb3261e }), x + a, .45, z + b); B.add(new THREE.CylinderGeometry(.03, .03, .45, 6), shelfM, x + a, .22, z + b); }); });
  } else if (kind === "armurerie") {
    const peg = std({ map: TX.tex(TX.canvas(128, 128, (g) => { g.fillStyle = "#6a5a48"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#3a3026"; for (let y = 6; y < 128; y += 12) for (let x = 6; x < 128; x += 12) { g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); } }), true, [3, 1]) });
    B.add(new THREE.PlaneGeometry(W - 1, 2), peg, 0, 1.8, -Dp / 2 + .02);
    const types = ["rifle", "shotgun", "smg", "pistol", "shotgun", "rifle", "smg", "pistol"];
    types.forEach((t, i) => { const g = ACT.gunModel(t); g.rotation.y = PI / 2; g.position.set(-W / 2 + 1.2 + i * ((W - 2.4) / 7), 1.3 + (i % 2) * .7, -Dp / 2 + .1); g.scale.setScalar(1.6); G.add(g); });
    const target = TX.tex(TX.canvas(128, 192, (g) => { g.fillStyle = "#f2efe6"; g.fillRect(0, 0, 128, 192); g.strokeStyle = "#111"; g.lineWidth = 3; for (let r = 10; r < 60; r += 10) { g.beginPath(); g.arc(64, 90, r, 0, 7); g.stroke(); } g.fillStyle = "#c0281e"; g.beginPath(); g.arc(64, 90, 8, 0, 7); g.fill(); }));
    B.add(new THREE.PlaneGeometry(.8, 1.2), std({ map: target }), W / 2 - .03, 1.7, 1, -PI / 2);
    const vit = std({ color: 0x9fb7c9, roughness: .05, transparent: true, opacity: .35 });
    B.add(new THREE.BoxGeometry(.8, 1, 3), std({ color: 0x2a2a2a }), W / 2 - .5, .5, -1); B.add(new THREE.BoxGeometry(.82, .3, 3.02), vit, W / 2 - .5, 1.15, -1); blk(W / 2 - .9, W / 2, -2.5, .5, 1.3);
    for (let i = 0; i < 4; i++) { const g = ACT.gunModel(i % 2 ? "pistol" : "knife"); g.rotation.set(-PI / 2, 0, 0); g.position.set(W / 2 - .5, 1.03, -2.1 + i * .7); G.add(g); }
  } else if (kind === "bar") {
    const bottles = [0x2e7d32, 0x8d6e63, 0xffb300, 0x1565c0, 0xb71c1c, 0xeeeeee].map(c => std({ color: c, roughness: .05, metalness: .1, transparent: true, opacity: .8 }));
    B.add(new THREE.BoxGeometry(W * .5, 1.6, .3), std({ color: 0x3a2818 }), -W * .15, 1.9, -Dp / 2 + .2);
    const back = new THREE.MeshBasicMaterial({ color: 0xffa040, toneMapped: false }); B.add(new THREE.PlaneGeometry(W * .5, .05), back, -W * .15, 1.4, -Dp / 2 + .36);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) B.add(new THREE.CylinderGeometry(.04, .045, .3, 8), pick(bottles), -W * .15 - W * .23 + i * (W * .46 / 15), 1.6 + r * .55, -Dp / 2 + .3);
    for (let i = 0; i < 5; i++) { const x = -W * .15 - W * .2 + i * W * .1; B.add(new THREE.CylinderGeometry(.18, .18, .05, 12), std({ color: 0xb3261e }), x, .75, counterZ + .75); B.add(new THREE.CylinderGeometry(.03, .03, .75, 6), shelfM, x, .37, counterZ + .75); }
    tvT = TX.canvas(256, 144, () => {}); tv = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .9), new THREE.MeshBasicMaterial({ map: TX.tex(tvT), toneMapped: false })); tv.position.set(W / 2 - .05, 2.2, -1); tv.rotation.y = -PI / 2; G.add(tv);
    [[2.8, 1.5], [2.8, 3.2], [.6, 3]].forEach(([x, z]) => { B.add(new THREE.CylinderGeometry(.4, .4, .04, 14), std({ color: 0x5a3420, roughness: .4 }), x, .75, z); B.add(new THREE.CylinderGeometry(.05, .05, .75, 8), shelfM, x, .37, z); blk(x - .4, x + .4, z - .4, z + .4, .8); });
  }
  if (kind === "bijouterie") {
    const vit = std({ color: 0xcfe6f2, roughness: .02, transparent: true, opacity: .25 }), velvet = std({ color: 0x3a0e18, roughness: .9 }), gold = std({ color: 0xd4af37, metalness: 1, roughness: .2 }), dia = new THREE.MeshBasicMaterial({ color: 0xdff4ff, toneMapped: false });
    [[-2.6, 1.2], [0, 1.6], [2.6, 1.2]].forEach(([x, z]) => {
      B.add(new THREE.BoxGeometry(1.6, .9, .8), std({ color: 0x1a1410, roughness: .3 }), x, .45, z); B.add(new THREE.BoxGeometry(1.5, .04, .7), velvet, x, .92, z); B.add(new THREE.BoxGeometry(1.62, .4, .82), vit, x, 1.12, z); blk(x - .85, x + .85, z - .45, z + .45, 1.35);
      for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.08, .015, 6, 16), gold); r.position.set(x - .5 + i * .33, .98, z); r.rotation.x = PI / 2.4; G.add(r); const d = new THREE.Mesh(new THREE.OctahedronGeometry(.025), dia); d.position.set(x - .5 + i * .33, 1.06, z); G.add(d); }
    });
    for (let i = 0; i < 5; i++) { const x = -W / 2 + 1.4 + i * 1.6; B.add(new THREE.BoxGeometry(1.2, 1.4, .3), std({ color: 0x1a1410 }), x, 1.6, -Dp / 2 + .2); B.add(new THREE.BoxGeometry(1.1, .02, .2), velvet, x, 1.3, -Dp / 2 + .3); const n = new THREE.Mesh(new THREE.TorusGeometry(.18, .012, 6, 20, PI), gold); n.position.set(x, 1.75, -Dp / 2 + .37); n.rotation.z = PI; G.add(n); }
    B.add(new THREE.PlaneGeometry(2.4, 1.6), std({ color: 0xdfe8ee, metalness: 1, roughness: .02 }), W / 2 - .03, 1.7, 0, -PI / 2);
  } else if (kind === "banque") {
    const marble = std({ color: 0xece8e0, roughness: .2 }), glassP = std({ color: 0xcfe6f2, roughness: .02, transparent: true, opacity: .22 }), brass = std({ color: 0xb8913a, metalness: .9, roughness: .3 });
    [-W / 2 + 2, -W / 2 + 5, W / 2 - 5, W / 2 - 2].forEach(x => { B.add(new THREE.CylinderGeometry(.35, .4, H, 16), marble, x, H / 2, 1.5); blk(x - .4, x + .4, 1.1, 1.9); });
    B.add(new THREE.BoxGeometry(W * .5, 1.2, .08), glassP, -W * .15, 1.7, counterZ + .3);
    for (let i = 0; i < 4; i++) B.add(new THREE.BoxGeometry(.05, 1.2, .05), brass, -W * .15 - W * .25 + i * (W * .5 / 3), 1.7, counterZ + .3);
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, .3, 32), std({ color: 0x9aa0a6, metalness: .9, roughness: .3 })); vault.rotation.x = PI / 2; vault.position.set(W / 2 - 2.6, 1.5, -Dp / 2 + .2); G.add(vault);
    for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.1, .06), brass); sp.position.set(W / 2 - 2.6, 1.5, -Dp / 2 + .4); sp.rotation.z = i * PI / 6; G.add(sp); }
    for (let i = 0; i < 3; i++) { const x = W / 2 - 3.5 + i * .02; B.add(new THREE.CylinderGeometry(.04, .04, 1, 8), brass, -1 + i * 1.6, .5, 3.4); }
    B.add(new THREE.BoxGeometry(3.2, .05, .05), std({ color: 0x8a1c1c }), -.2, .9, 3.4); blk(-1.1, 2.3, 3.3, 3.5, 1);
    for (let i = 0; i < 4; i++) { B.add(new THREE.BoxGeometry(.6, .45, .6), std({ color: 0x2a3a4a }), W / 2 - 1, .45, -1 + i * .8); blk(W / 2 - 1.35, W / 2 - .65, -1.35 + i * .8, -.65 + i * .8, .5); }
    const logo = TX.sign("BANQUE DU SUD", "#1f3b6b", "#e6e1d6", 512, 96, "700 52px Georgia, serif"); B.add(new THREE.PlaneGeometry(4.5, .85), std({ map: logo }), -W * .15, 3.6, -Dp / 2 + .03);
  }
  B.build(G);
  let t = 0;
  return {
    name: kind, indoor: true, group: G, ox: OX, oz: OZ, bounds: [-W / 2 + .3, W / 2 - .3, -Dp / 2 + .3, Dp / 2 - .3], blocks, acts, clerk, kind,
    spawn: { x: 0, z: Dp / 2 - 1, yaw: 0 },
    update(dt) {
      t += dt; if (spin) spin.rotation.y += dt * .8;
      if (tv && Math.floor(t * 2) !== Math.floor((t - dt) * 2)) { const g = tvT.getContext("2d"); g.fillStyle = "#0a5a2a"; g.fillRect(0, 0, 256, 144); g.fillStyle = "#fff"; g.font = "bold 16px sans-serif"; g.fillText("PMU — COURSE 4", 10, 22); for (let i = 0; i < 6; i++) { g.fillStyle = ["#e33", "#fd3", "#3af", "#fff", "#f8a", "#8f8"][i]; g.fillRect(10 + ((t * (8 + i * 1.3)) % 220), 36 + i * 17, 18, 10); } tv.material.map.needsUpdate = true; }
      ACT.animate(clerk, dt, 0, false);
    }
  };
};
