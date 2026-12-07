/* La Combine — construction du monde : studio + quartier pauvre « Les Lilas » + horizon. */
window.WORLD = (function () {
  "use strict";
  const { rnd, pick } = TX;
  const PI = Math.PI;

  // matériaux simples (couleur unie, sans texture ni émission) partagés : moins de matériaux = beaucoup moins d'appels de dessin
  const MCACHE = new Map();
  function std(o) {
    const simple = o && !("emissive" in o) && Object.values(o).every(v => typeof v === "number" || typeof v === "string" || typeof v === "boolean");
    if (simple) { const k = JSON.stringify(o); let m = MCACHE.get(k); if (!m) MCACHE.set(k, m = new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o))); return m; }
    return new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o));
  }
  function boxUV(w, h, d, tw, th) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / tw, uv.getY(i) * dims[f][1] / th); }
    return g;
  }
  function planeUV(w, h, tw, th) {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tw, uv.getY(i) * h / th);
    return g;
  }
  /* Regroupe la géométrie statique par matériau : peu d'appels de dessin, bonnes perfs. */
  /* Fusionne la géométrie statique par matériau ET par cellule de 90 m : la caméra et l'ombre du soleil
     n'affichent ainsi que les morceaux de ville proches/visibles (gros gain de performances). */
  function Builder(cellSize) {
    const CS = cellSize || 150, map = new Map(), e = new THREE.Euler(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), m = new THREE.Matrix4(), c = new THREE.Vector3();
    return {
      add(geo, mat, x, y, z, ry, rx, rz) {
        e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e); p.set(x, y, z); m.compose(p, q, s); this.addM(geo, mat, m);
      },
      addM(geo, mat, mtx) {
        let g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(mtx);
        if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        Object.keys(g.attributes).forEach(n => { if (n !== "position" && n !== "normal" && n !== "uv") g.deleteAttribute(n); });
        g.computeBoundingBox(); g.boundingBox.getCenter(c);
        const key = Math.floor(c.x / CS) + "," + Math.floor(c.z / CS);
        let byCell = map.get(mat); if (!byCell) map.set(mat, byCell = new Map());
        let list = byCell.get(key); if (!list) byCell.set(key, list = []); list.push(g);
      },
      build(parent, cast) {
        const out = [];
        for (const [mat, byCell] of map) for (const list of byCell.values()) {
          const merged = THREE.BufferGeometryUtils.mergeBufferGeometries(list, false); merged.computeBoundingSphere();
          const mesh = new THREE.Mesh(merged, mat); mesh.castShadow = cast !== false && !mat.transparent; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); mesh.userData.chunk = true; parent.add(mesh); out.push(mesh);
        }
        map.clear(); return out;
      }
    };
  }

  /* =====================================================================
     STUDIO (intérieur)
     ===================================================================== */
  function buildInterior(shared) {
    const G = new THREE.Group(); const OX = 1000, OZ = 0; G.position.set(OX, 0, OZ);
    const W = 6, D = 5, H = 2.6, B = Builder(), acts = [];
    const wallC = TX.canvas(512, 512, (g, w, h) => {
      g.fillStyle = "#77705c"; g.fillRect(0, 0, w, h); TX.noise(g, w, h, 16000, .08);
      for (let i = 0; i < 12; i++) TX.stain(g, rnd(0, w), rnd(0, h), rnd(30, 110), "rgba(60,45,22,.32)");
      for (let i = 0; i < 9; i++) { const x = rnd(0, w), len = rnd(80, 260), wd = rnd(6, 22); const gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, "rgba(80,60,30,.35)"); gr.addColorStop(1, "rgba(80,60,30,0)"); g.fillStyle = gr; g.fillRect(x, 0, wd, len); }
      for (let i = 0; i < 4; i++) { const cx = rnd(40, w - 40), cy = rnd(40, h - 60), r = rnd(14, 34); g.beginPath(); for (let a = 0; a <= 6.3; a += .35) { const rr = r * (.7 + Math.random() * .5); g.lineTo(cx + Math.cos(a) * rr * 1.4, cy + Math.sin(a) * rr); } g.closePath(); g.fillStyle = "#a39b84"; g.fill(); g.strokeStyle = "rgba(40,32,20,.5)"; g.lineWidth = 1.5; g.stroke(); }
      const gr = g.createLinearGradient(0, h * .72, 0, h); gr.addColorStop(0, "rgba(35,50,25,0)"); gr.addColorStop(1, "rgba(35,50,25,.6)"); g.fillStyle = gr; g.fillRect(0, h * .72, w, h * .28);
      for (let i = 0; i < 260; i++) { g.fillStyle = "rgba(25,40,20," + rnd(.2, .6) + ")"; g.beginPath(); g.arc(rnd(0, w), h - Math.pow(Math.random(), 2) * h * .25, rnd(1, 3.5), 0, 7); g.fill(); }
    });
    const wallClean = TX.canvas(256, 256, (g, w, h) => { g.fillStyle = "#ddd5c4"; g.fillRect(0, 0, w, h); TX.noise(g, w, h, 3000, .04); });
    const wallMat = std({ map: TX.tex(wallC, true, [2, 1]), bumpMap: TX.tex(TX.heightFrom(wallC), false, [2, 1]), bumpScale: .02 });
    const floorC = TX.canvas(512, 512, (g, w, h) => { const s = 64; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = ((x + y) / s) % 2 ? "#6e6a5e" : "#8c8676"; g.fillRect(x, y, s, s); } TX.noise(g, w, h, 12000, .08); for (let i = 0; i < 10; i++) TX.stain(g, rnd(0, w), rnd(0, h), rnd(15, 60), "rgba(35,28,18,.45)"); });
    const floorMat = std({ map: TX.tex(floorC, true, [3, 2.5]), roughness: .55, bumpMap: TX.tex(TX.heightFrom(floorC), false, [3, 2.5]), bumpScale: .01 });
    const ceilC = TX.canvas(512, 512, (g, w, h) => { g.fillStyle = "#bdb6a4"; g.fillRect(0, 0, w, h); TX.noise(g, w, h, 5000, .05); for (let k = 0; k < 4; k++) { g.strokeStyle = "rgba(110,80,40," + (.25 - k * .05) + ")"; g.lineWidth = 6; g.beginPath(); g.ellipse(w * .68, h * .4, 60 + k * 18, 40 + k * 12, .3, 0, 7); g.stroke(); } });
    const ceilMat = std({ map: TX.tex(ceilC) });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat); floor.rotation.x = -PI / 2; floor.receiveShadow = true; G.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat); ceil.rotation.x = PI / 2; ceil.position.y = H; G.add(ceil);
    [[W, 0, -D / 2, 0], [W, 0, D / 2, PI], [D, -W / 2, 0, PI / 2], [D, W / 2, 0, -PI / 2]].forEach(([w, x, z, ry]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallMat); m.position.set(x, H / 2, z); m.rotation.y = ry; m.receiveShadow = true; G.add(m);
    });
    // plinthes
    const plinth = std({ color: 0x4a4237 });
    B.add(new THREE.BoxGeometry(W, .1, .02), plinth, 0, .05, -D / 2 + .01); B.add(new THREE.BoxGeometry(W, .1, .02), plinth, 0, .05, D / 2 - .01);
    B.add(new THREE.BoxGeometry(.02, .1, D), plinth, -W / 2 + .01, .05, 0); B.add(new THREE.BoxGeometry(.02, .1, D), plinth, W / 2 - .01, .05, 0);

    // fenêtre donnant sur la rue
    const streetNight = TX.tex(TX.canvas(512, 384, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0b1020"); gr.addColorStop(1, "#2b2236"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = "#151820"; g.fillRect(0, h * .2, w * .45, h); g.fillRect(w * .55, h * .1, w * .45, h);
      for (let i = 0; i < 120; i++) if (Math.random() < .4) { g.fillStyle = Math.random() < .8 ? "#ffcf7a" : "#8fd3ff"; const x = Math.random() < .5 ? rnd(10, w * .42) : rnd(w * .57, w - 10); g.fillRect(x, rnd(h * .15, h * .8), 9, 12); }
      g.fillStyle = "#2a2a2c"; g.fillRect(0, h * .85, w, h * .15); TX.stain(g, w * .5, h * .9, 80, "rgba(255,180,90,.6)");
    }));
    const streetDay = TX.tex(TX.canvas(512, 384, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#8fb2cf"); gr.addColorStop(1, "#d9cdb4"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = "#b9a37c"; g.fillRect(0, h * .2, w * .45, h); g.fillStyle = "#b5b0a5"; g.fillRect(w * .55, h * .1, w * .45, h);
      for (let i = 0; i < 60; i++) { g.fillStyle = "#3a4450"; const x = Math.random() < .5 ? rnd(10, w * .42) : rnd(w * .57, w - 10); g.fillRect(x, rnd(h * .15, h * .8), 9, 12); }
      g.fillStyle = "#4a4a4c"; g.fillRect(0, h * .85, w, h * .15);
    }));
    const winMat = new THREE.MeshBasicMaterial({ map: streetNight, toneMapped: false, color: 0xbbbbbb });
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), winMat); win.position.set(1, 1.5, -D / 2 + .02); win.userData.act = "window"; G.add(win); acts.push(win);
    const frameM = std({ color: 0x5b5144 });
    [[1.62, .07, 1, 2.08], [1.62, .07, 1, .92]].forEach(([w, h, x, y]) => B.add(new THREE.BoxGeometry(w, h, .08), frameM, x, y, -D / 2 + .04));
    [.21, 1.79, 1].forEach(x => B.add(new THREE.BoxGeometry(.06, 1.2, .08), frameM, x, 1.5, -D / 2 + .05));
    for (let i = 0; i < 5; i++) B.add(new THREE.CylinderGeometry(.012, .012, 1.1, 6), std({ color: 0x222222, metalness: .7, roughness: .4 }), .4 + i * .3, 1.5, -D / 2 + .09); // barreaux
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ transparent: true, map: TX.tex(TX.canvas(128, 128, (g) => { g.strokeStyle = "rgba(255,255,255,.7)"; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(64, 64); let x = 64, y = 64; for (let k = 0; k < 6; k++) { x += rnd(-14, 14); y += rnd(-14, 14); g.lineTo(x, y); } g.stroke(); } })) }));
    crack.position.set(1.4, 1.75, -D / 2 + .03); G.add(crack);

    // porte
    const door = new THREE.Mesh(new THREE.BoxGeometry(.95, 2.05, .06), std({ color: 0x4a3a2c, roughness: .7 })); door.position.set(-2, 1.025, D / 2 - .03); door.castShadow = true; door.userData.act = "door"; G.add(door); acts.push(door);
    B.add(new THREE.SphereGeometry(.04, 10, 8), std({ color: 0xb8a26a, metalness: .8, roughness: .3 }), -1.62, 1, D / 2 - .09);
    const mail = new THREE.Group(); mail.userData.act = "mail"; G.add(mail); acts.push(mail);
    for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.22, .14), std({ color: [0xf1ede3, 0xe9d9b0, 0xffffff, 0xf3c7c0][i] })); p.rotation.x = -PI / 2; p.rotation.z = rnd(-.6, .6); p.position.set(-2 + rnd(-.2, .2), .005 + i * .002, 1.95 + rnd(-.12, .12)); mail.add(p); }

    // lit
    const bedG = new THREE.Group(); bedG.userData.act = "bed"; G.add(bedG); acts.push(bedG);
    const mT = TX.canvas(256, 128, (g, w, h) => { for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16) % 2 ? "#9aa0a8" : "#b9bec4"; g.fillRect(x, 0, 16, h); } TX.noise(g, w, h, 3000, .12); TX.stain(g, 170, 70, 40, "rgba(120,95,40,.5)"); });
    const mk = (geo, mat, x, y, z, ry) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (ry) m.rotation.y = ry; m.castShadow = m.receiveShadow = true; return m; };
    bedG.add(mk(new THREE.BoxGeometry(1.95, .2, .95), std({ map: TX.tex(mT) }), -1.9, .1, -1.6));
    bedG.add(mk(new THREE.BoxGeometry(1.2, .06, 1.0), std({ color: 0x5c3f3a }), -1.6, .23, -1.6, .08));
    bedG.add(mk(new THREE.BoxGeometry(.5, .1, .35), std({ color: 0xd7d0c0 }), -2.6, .25, -1.6));
    const bedFrame = mk(new THREE.BoxGeometry(2.1, .35, 1.1), std({ color: 0x6b4a2f, roughness: .6 }), -1.9, .175, -1.6); bedFrame.visible = false; G.add(bedFrame);

    // table, chaise, ordinateur
    const wood = std({ color: 0x7a5a3c, roughness: .7 });
    B.add(new THREE.BoxGeometry(1.2, .05, .7), wood, 1.7, .75, 1.4);
    [[-.55, -.3], [.55, -.3], [-.55, .3], [.55, .3]].forEach(([a, b]) => B.add(new THREE.BoxGeometry(.05, .75, .05), wood, 1.7 + a, .375, 1.4 + b));
    B.add(new THREE.BoxGeometry(.45, .05, .45), wood, 1.7, .45, .8); B.add(new THREE.BoxGeometry(.45, .5, .05), wood, 1.7, .72, .58);
    [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].forEach(([a, b]) => B.add(new THREE.BoxGeometry(.04, .45, .04), wood, 1.7 + a, .225, .8 + b));
    const laptop = new THREE.Group(); laptop.position.set(1.7, .78, 1.45); laptop.userData.act = "laptop"; G.add(laptop); acts.push(laptop);
    const dark = std({ color: 0x2b2f33, roughness: .4, metalness: .3 });
    laptop.add(mk(new THREE.BoxGeometry(.36, .02, .25), dark, 0, 0, 0));
    const scrT = TX.tex(TX.canvas(256, 160, (g, w, h) => { g.fillStyle = "#123047"; g.fillRect(0, 0, w, h); g.fillStyle = "#e9e5da"; g.font = "bold 22px sans-serif"; g.fillText("ANNONCES", 18, 40); g.fillStyle = "#4fd18b"; for (let i = 0; i < 4; i++) g.fillRect(18, 60 + i * 22, rnd(80, 200), 10); }));
    const hinge = new THREE.Group(); hinge.position.set(0, .01, .12); hinge.rotation.x = .25; laptop.add(hinge);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(.34, .22), new THREE.MeshBasicMaterial({ map: scrT, toneMapped: false })); screen.position.set(0, .115, 0); screen.rotation.y = PI; hinge.add(screen);
    hinge.add(mk(new THREE.BoxGeometry(.36, .23, .012), dark, 0, .115, .008));
    const pcUp = new THREE.Group(); pcUp.visible = false; G.add(pcUp); pcUp.add(mk(new THREE.BoxGeometry(.22, .45, .45), std({ color: 0x111418, metalness: .5, roughness: .3, emissive: 0x2244ff, emissiveIntensity: .15 }), 2.15, .98, 1.5));
    const glowL = new THREE.PointLight(0x6fb6ff, .5, 1.8, 2); glowL.position.set(1.7, 1.0, 1.25); G.add(glowL);

    // téléphone
    const phone = mk(new THREE.BoxGeometry(.08, .012, .15), std({ color: 0x111111, roughness: .2 }), -1.1, .215, -1.35); phone.userData.act = "phone"; G.add(phone); acts.push(phone);
    const phScr = new THREE.Mesh(new THREE.PlaneGeometry(.07, .13), new THREE.MeshBasicMaterial({ color: 0x223344, toneMapped: false })); phScr.rotation.x = -PI / 2; phScr.position.set(-1.1, .222, -1.35); phScr.userData.act = "phone"; G.add(phScr); acts.push(phScr);

    // cuisine
    B.add(new THREE.BoxGeometry(1, .9, .6), std({ color: 0x6f6a60 }), 2.65, .45, -1.6);
    B.add(new THREE.BoxGeometry(1.02, .04, .62), std({ color: 0x8a8378, roughness: .5 }), 2.65, .92, -1.6);
    const fridge = mk(new THREE.BoxGeometry(.6, .85, .6), std({ color: 0xd9d3bf, roughness: .45 }), 2.65, .425, -.7); fridge.userData.act = "fridge"; G.add(fridge); acts.push(fridge);
    B.add(new THREE.BoxGeometry(.03, .3, .03), std({ color: 0x999999, metalness: .7, roughness: .3 }), 2.33, .55, -.5);
    B.add(new THREE.BoxGeometry(.35, .08, .3), std({ color: 0x999999, metalness: .7, roughness: .25 }), 2.6, .98, -1.6);

    // fuite, déchets, poster, plante, tapis
    const leakG = new THREE.Group(); G.add(leakG);
    const bucket = mk(new THREE.CylinderGeometry(.16, .13, .28, 18, 1, true), std({ color: 0x2f6cb3, side: THREE.DoubleSide, roughness: .5 }), 1.08, .14, -.42); leakG.add(bucket);
    const water = new THREE.Mesh(new THREE.CircleGeometry(.15, 18), std({ color: 0x3c4a52, roughness: .05 })); water.rotation.x = -PI / 2; water.position.set(1.08, .2, -.42); leakG.add(water);
    const drop = new THREE.Mesh(new THREE.SphereGeometry(.012, 6, 6), new THREE.MeshBasicMaterial({ color: 0x9fc3d6 })); drop.position.set(1.08, H, -.42); leakG.add(drop);
    const junk = new THREE.Group(); G.add(junk);
    const trashM = std({ color: 0x16181a, roughness: .25 });
    [[-2.7, 2.1, .28], [-2.45, 2.25, .22], [-2.75, 1.75, .2]].forEach(([x, z, r]) => { const s = mk(new THREE.SphereGeometry(r, 14, 10), trashM, x, r * .8, z); s.scale.y = .85; junk.add(s); });
    const pz = mk(new THREE.BoxGeometry(.4, .04, .4), std({ color: 0xc9a66b }), .2, .02, .9, .4); junk.add(pz);
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(.6, .85), std({ map: TX.tex(TX.canvas(256, 360, (g, w, h) => { g.fillStyle = "#f3d23a"; g.fillRect(0, 0, w, h); g.fillStyle = "#d4202b"; g.font = "bold 48px Anton, Impact, sans-serif"; g.fillText("LOTO", 60, 90); g.fillStyle = "#111"; g.font = "bold 22px sans-serif"; g.fillText("Et si c'était", 56, 150); g.fillText("vous ?", 90, 180); g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.moveTo(w, h); g.lineTo(w - 90, h); g.lineTo(w, h - 140); g.fill(); TX.noise(g, w, h, 3000, .12); })) }));
    poster.position.set(-W / 2 + .02, 1.55, .2); poster.rotation.y = PI / 2; poster.rotation.z = .05; G.add(poster);
    const plantG = new THREE.Group(); plantG.visible = false; G.add(plantG);
    plantG.add(mk(new THREE.CylinderGeometry(.14, .11, .3, 14), std({ color: 0xb5643a }), -.3, .15, -2.1));
    for (let i = 0; i < 9; i++) { const l = mk(new THREE.ConeGeometry(.06, .6, 5), std({ color: 0x2f7a3e }), -.3 + rnd(-.06, .06), .55, -2.1 + rnd(-.06, .06)); l.rotation.set(rnd(-.45, .45), 0, rnd(-.45, .45)); plantG.add(l); }
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), std({ color: 0x8a2f2a })); rug.rotation.x = -PI / 2; rug.position.set(-.4, .006, .2); rug.visible = false; rug.receiveShadow = true; G.add(rug);
    const roach = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), std({ color: 0x2b1a10, roughness: .3 })); roach.scale.set(1, .5, 1.8); roach.position.set(2.2, .015, -1.2); G.add(roach);
    let roachT = new THREE.Vector3(2, .015, 0);

    // lumières
    const bulbL = new THREE.PointLight(0xffb15c, 2.2, 10, 2); bulbL.position.set(0, 2.15, 0); bulbL.castShadow = true; bulbL.shadow.mapSize.set(1024, 1024); bulbL.shadow.bias = -.003; bulbL.shadow.radius = 3; G.add(bulbL);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.035, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe2b0, toneMapped: false })); bulb.position.copy(bulbL.position); G.add(bulb);
    B.add(new THREE.CylinderGeometry(.004, .004, .45, 4), std({ color: 0x111111 }), 0, 2.38, 0);
    const winL = new THREE.SpotLight(0x8fb4ff, 1.2, 9, .6, .7, 1.5); winL.position.set(1, 1.6, -D / 2 - .6); winL.target.position.set(.4, 0, .8); G.add(winL); G.add(winL.target);
    const amb = new THREE.HemisphereLight(0x6f7f99, 0x2a2118, .25); G.add(amb);

    B.build(G);
    const TRASH_B = [-2.95, -2.2, 1.5, 2.5], BUCKET_B = [.85, 1.3, -.65, -.2];
    const blocks = [[-2.95, -.85, -2.15, -1.05], [1.05, 2.35, 1.0, 1.8], [2.1, 3, -2, -.35], TRASH_B, BUCKET_B];
    const unblock = b => { const i = blocks.indexOf(b); if (i >= 0) blocks.splice(i, 1); };
    let flick = 0;
    return {
      name: "studio", group: G, ox: OX, oz: OZ, bounds: [-W / 2 + .25, W / 2 - .25, -D / 2 + .25, D / 2 - .25], blocks, acts,
      spawn: { x: -1.4, z: 1.7, yaw: 0 },
      applyUpgrades(u) {
        if (u.bulb) { bulbL.intensity = 3; bulbL.color.set(0xffe2b8); }
        if (u.leak) { leakG.visible = false; ceilMat.map = TX.tex(TX.canvas(64, 64, (g) => { g.fillStyle = "#e4ded0"; g.fillRect(0, 0, 64, 64); })); ceilMat.needsUpdate = true; unblock(BUCKET_B); }
        if (u.paint) { wallMat.map = TX.tex(wallClean, true, [2, 1]); wallMat.bumpMap = null; wallMat.needsUpdate = true; roach.visible = false; junk.visible = false; crack.visible = false; unblock(TRASH_B); }
        if (u.bed) { bedFrame.visible = true; bedG.position.y = .35; }
        if (u.plant) { plantG.visible = rug.visible = true; }
        if (u.pc) pcUp.visible = true;
      },
      update(dt, now, env, G2) {
        if (!G2.upgrades.bulb) { flick -= dt; if (flick < 0) { bulbL.intensity = Math.random() < .12 ? .2 : rnd(1.9, 2.4); flick = rnd(.04, .5); } }
        bulb.material.color.setScalar(bulbL.intensity / 2.4);
        winMat.map = env.night > .5 ? streetNight : streetDay; winL.intensity = env.night > .5 ? 1.2 : 2.5; winL.color.set(env.night > .5 ? 0x8fb4ff : 0xfff1d6);
        if (G2.heat > 60 && env.night > .5) winL.color.set(Math.sin(now / 120) > 0 ? 0xff3b4a : 0x3b6bff);
        if (!G2.upgrades.leak) { drop.position.y -= dt * 2.4; if (drop.position.y < .2) drop.position.y = H; }
        if (roach.visible) { const d = roachT.clone().sub(roach.position); if (d.length() < .05) roachT.set(rnd(-2.6, 2.6), .015, rnd(-2.2, 2.2)); else { d.normalize(); roach.position.addScaledVector(d, dt * .35); roach.rotation.y = Math.atan2(d.x, d.z); } }
        phScr.material.color.set(G2.msgs.some(m => !m.read) ? (Math.sin(now / 300) > 0 ? 0x7fd0ff : 0x2a5a7a) : 0x223344);
      }
    };
  }

  return { buildInterior, std, boxUV, planeUV, Builder };
})();
