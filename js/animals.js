/* La Combine — animaux de la ville : chiens (promenés ou errants), chats, pigeons, mouettes du port. */
window.ANIMALS = (function () {
  "use strict";
  const PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  let H = null; // { group, free, sidewalk, districtOf, spots }
  const dogs = [], cats = [];
  const MAT = {}; const mat = (c, r) => MAT[c + "_" + (r || .9)] || (MAT[c + "_" + (r || .9)] = new THREE.MeshStandardMaterial({ color: c, roughness: r || .9 }));

  /* ---------------- quadrupède procédural (chien / chat) ---------------- */
  function furTex(base, spot) {
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
    g.fillStyle = base; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 500; i++) { g.fillStyle = "rgba(" + (Math.random() < .5 ? "0,0,0" : "255,255,255") + "," + rnd(.03, .1) + ")"; g.fillRect(rnd(0, 64), rnd(0, 64), 1, rnd(2, 5)); }
    if (spot) for (let i = 0; i < 5; i++) { g.fillStyle = spot; g.beginPath(); g.ellipse(rnd(0, 64), rnd(0, 64), rnd(6, 14), rnd(5, 10), rnd(0, 3), 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  const FUR = {};
  function furMat(base, spot) { const k = base + (spot || ""); return FUR[k] || (FUR[k] = new THREE.MeshStandardMaterial({ map: furTex(base, spot), roughness: .95 })); }
  function quad(o) {
    const g = new THREE.Group(), s = o.s, fm = furMat(o.col, o.spot), dark = mat(o.dark || "#151515", .6);
    const add = (geo, m, x, y, z, rx, ry, rz, par) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(rx || 0, ry || 0, rz || 0); me.castShadow = true; (par || g).add(me); return me; };
    const L = o.legLen * s, bodyY = L + .05 * s;
    const torso = add(new THREE.CapsuleGeometry(o.bodyR * s, o.bodyL * s, 4, 10), fm, 0, bodyY, 0, PI / 2);
    torso.scale.set(1, 1, o.cat ? .9 : 1.05);
    const neck = new THREE.Group(); neck.position.set(0, bodyY + o.bodyR * s * .5, (o.bodyL / 2 + o.bodyR * .5) * s); g.add(neck);
    add(new THREE.CylinderGeometry(o.bodyR * .55 * s, o.bodyR * .75 * s, o.neckL * s, 8), fm, 0, o.neckL * s * .4, 0, -.6, 0, 0, neck);
    const head = new THREE.Group(); head.position.set(0, o.neckL * s * .8, o.neckL * s * .35); neck.add(head);
    add(new THREE.SphereGeometry(o.headR * s, 12, 10), fm, 0, 0, 0, 0, 0, 0, head);
    if (o.snout) { add(new THREE.CylinderGeometry(o.headR * .45 * s, o.headR * .6 * s, o.snout * s, 8), fm, 0, -o.headR * .25 * s, o.headR * .7 * s + o.snout * s * .45, PI / 2, 0, 0, head); add(new THREE.SphereGeometry(o.headR * .2 * s, 8, 6), dark, 0, -o.headR * .2 * s, o.headR * .7 * s + o.snout * s, 0, 0, 0, head); }
    else add(new THREE.SphereGeometry(o.headR * .18 * s, 8, 6), mat("#d88a8a", .6), 0, -o.headR * .1 * s, o.headR * .95 * s, 0, 0, 0, head);
    [-1, 1].forEach(sd => { add(new THREE.SphereGeometry(o.headR * .13 * s, 8, 6), mat(o.cat ? "#a8c23a" : "#1a1208", .2), sd * o.headR * .42 * s, o.headR * .25 * s, o.headR * .82 * s, 0, 0, 0, head);
      const ear = add(new THREE.ConeGeometry(o.headR * .32 * s, o.earL * s, 4), fm, sd * o.headR * .55 * s, o.headR * .85 * s, -o.headR * .1 * s, o.floppy ? .2 : -.15, 0, sd * (o.floppy ? 2.2 : .35), head); ear.scale.z = .5; });
    const tail = new THREE.Group(); tail.position.set(0, bodyY + o.bodyR * s * .4, -(o.bodyL / 2 + o.bodyR * .7) * s); g.add(tail);
    add(new THREE.CylinderGeometry(.02 * s, o.tailR * s, o.tailL * s, 6), fm, 0, o.tailL * s * .5, 0, 0, 0, 0, tail); tail.rotation.x = o.cat ? -.4 : -.9;
    const legs = [];
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => {
      const hip = new THREE.Group(); hip.position.set(sx * o.bodyR * .7 * s, bodyY, sz * o.bodyL * .45 * s); g.add(hip);
      add(new THREE.CylinderGeometry(o.legR * s, o.legR * .8 * s, L * .55, 6), fm, 0, -L * .27, 0, 0, 0, 0, hip);
      const knee = new THREE.Group(); knee.position.y = -L * .52; hip.add(knee);
      add(new THREE.CylinderGeometry(o.legR * .75 * s, o.legR * .6 * s, L * .5, 6), fm, 0, -L * .24, 0, 0, 0, 0, knee);
      add(new THREE.SphereGeometry(o.legR * .9 * s, 6, 5), o.paw ? mat(o.paw) : fm, 0, -L * .48, o.legR * .3 * s, 0, 0, 0, knee);
      legs.push({ hip, knee, ph: i === 0 || i === 3 ? 0 : PI });
    });
    if (!o.cat) add(new THREE.TorusGeometry(o.bodyR * .62 * s, .018 * s, 5, 12), mat(pick(["#b01020", "#1f4ea0", "#1a1a1a", "#e0a020"]), .5), 0, o.neckL * s * .5, 0, PI / 2 - .6, 0, 0, neck);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(o.bodyL * s * .9, 14), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .25, depthWrite: false })); shadow.rotation.x = -PI / 2; shadow.position.y = .02; shadow.scale.set(.6, 1, 1); g.add(shadow);
    return { g, legs, tail, head, neck, ph: rnd(0, 6), s };
  }
  const BREEDS = [
    { n: "berger", col: "#7a5230", spot: "#1a120a", s: 1.15, bodyR: .17, bodyL: .5, legLen: .42, legR: .05, neckL: .2, headR: .12, snout: .14, earL: .14, tailR: .04, tailL: .4 },
    { n: "labrador", col: "#d8b070", s: 1.05, bodyR: .19, bodyL: .48, legLen: .38, legR: .055, neckL: .18, headR: .13, snout: .12, earL: .12, floppy: true, tailR: .045, tailL: .38 },
    { n: "noir", col: "#1c1a18", s: 1.1, bodyR: .18, bodyL: .5, legLen: .42, legR: .05, neckL: .2, headR: .12, snout: .14, earL: .13, tailR: .04, tailL: .4, dark: "#050505" },
    { n: "terrier", col: "#e8e2d6", spot: "#8a5a30", s: .8, bodyR: .14, bodyL: .36, legLen: .26, legR: .045, neckL: .14, headR: .11, snout: .09, earL: .09, floppy: true, tailR: .035, tailL: .2 },
    { n: "staff", col: "#6a6a70", s: .95, bodyR: .2, bodyL: .4, legLen: .3, legR: .06, neckL: .13, headR: .14, snout: .08, earL: .08, tailR: .04, tailL: .26, paw: "#e8e8e8" },
    { n: "chihuahua", col: "#c89058", s: .5, bodyR: .14, bodyL: .3, legLen: .26, legR: .035, neckL: .12, headR: .12, snout: .06, earL: .16, tailR: .03, tailL: .2 }
  ];
  const CATS = [{ col: "#8a8a8a", spot: "#4a4a4a" }, { col: "#d0802a", spot: "#a05a1a" }, { col: "#1a1a1a" }, { col: "#efe8dc", spot: "#2a2a2a" }];
  function makeCat() { const c = pick(CATS); return quad(Object.assign({ cat: true, s: .55, bodyR: .14, bodyL: .38, legLen: .3, legR: .035, neckL: .1, headR: .12, snout: 0, earL: .1, tailR: .035, tailL: .5 }, c)); }

  function animQuad(a, dt, speed) {
    a.ph += dt * (speed > .1 ? 4 + speed * 2.2 : 0);
    const amp = Math.min(.7, speed * .35);
    a.legs.forEach(l => { const sw = Math.sin(a.ph + l.ph) * amp; l.hip.rotation.x = sw; l.knee.rotation.x = Math.max(0, -Math.sin(a.ph + l.ph + .8)) * amp * 1.2; });
    a.tail.rotation.z = Math.sin(performance.now() / (speed > .1 ? 90 : 240)) * (a.cat ? .15 : .45);
    a.head.rotation.x = speed < .1 && a.sniff ? Math.sin(performance.now() / 300) * .15 + .3 : 0;
    a.g.position.y = speed > 2.5 ? Math.abs(Math.sin(a.ph)) * .04 * a.s : 0;
  }
  function moveTo(a, tx, tz, sp, dt) {
    const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); if (d < .15) { a.speed = 0; return true; }
    const st = Math.min(d, sp * dt), nx = a.x + dx / d * st, nz = a.z + dz / d * st;
    if (H.free(nx, nz, 0, .25)) { a.x = nx; a.z = nz; } else if (H.free(nx, a.z, 0, .25)) a.x = nx; else if (H.free(a.x, nz, 0, .25)) a.z = nz; else { a.speed = 0; return true; }
    let dy = Math.atan2(dx, dz) - a.yaw; while (dy > PI) dy -= 2 * PI; while (dy < -PI) dy += 2 * PI; a.yaw += dy * Math.min(1, dt * 8); a.speed = sp; return false;
  }
  function place(a) { a.g.position.x = a.x; a.g.position.z = a.z; a.g.rotation.y = a.yaw; }

  /* ---------------- chiens ---------------- */
  const leashMat = new THREE.LineBasicMaterial({ color: 0x222222 });
  function dogFor(owner) {
    if (!H || dogs.length > 10) return;
    const b = pick(BREEDS), q = quad(b); Object.assign(q, { owner, x: owner.x + .8, z: owner.z - .8, yaw: 0, speed: 0, kind: "dog", sniff: false });
    const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]); q.leash = new THREE.Line(lg, leashMat); H.group.add(q.leash);
    H.group.add(q.g); dogs.push(q); place(q); owner.dog = q;
  }
  function strayDog(x, z) { const b = pick(BREEDS.slice(0, 5)), q = quad(b); Object.assign(q, { x, z, hx: x, hz: z, yaw: rnd(0, 6), speed: 0, kind: "stray", t: 0, sniff: true }); H.group.add(q.g); dogs.push(q); place(q); }
  function removeDog(d) { H.group.remove(d.g); if (d.leash) H.group.remove(d.leash); dogs.splice(dogs.indexOf(d), 1); if (d.owner) d.owner.dog = null; }
  const hv = new THREE.Vector3();
  function updateDogs(dt, P) {
    for (let i = dogs.length - 1; i >= 0; i--) {
      const d = dogs[i], dP = Math.hypot(d.x - P.x, d.z - P.z);
      if (dP > 95) { removeDog(d); continue; }
      if (d.flee > 0) { d.flee -= dt; const ax = d.x - d.fx, az = d.z - d.fz, l = Math.hypot(ax, az) || 1; moveTo(d, d.x + ax / l * 4, d.z + az / l * 4, 7, dt); if (d.leash) { H.group.remove(d.leash); d.leash = null; d.owner = null; } }
      else if (d.owner) {
        const o = d.owner; if (!o.alive || !H.alive(o)) { d.owner = null; d.kind = "stray"; d.hx = d.x; d.hz = d.z; if (d.leash) { H.group.remove(d.leash); d.leash = null; } }
        else { const side = Math.sin(o.yaw + PI / 2), sideZ = Math.cos(o.yaw + PI / 2), tx = o.x - Math.sin(o.yaw) * .6 + side * .8, tz = o.z - Math.cos(o.yaw) * .6 + sideZ * .8; const dd = Math.hypot(tx - d.x, tz - d.z); if (dd > .35) moveTo(d, tx, tz, Math.min(6, (o.speed || 1.3) * (dd > 1.5 ? 1.6 : 1.05)), dt); else { d.speed = 0; d.yaw += (o.yaw - d.yaw) * dt * 2; } }
      } else {
        d.t -= dt;
        if (dP < 3.2 && !d.barked) { d.barked = true; if (H.bark) H.bark(d.x, d.z); }
        if (dP > 6) d.barked = false;
        if (d.t <= 0) { d.t = rnd(3, 9); d.tx = d.hx + rnd(-12, 12); d.tz = d.hz + rnd(-12, 12); d.idle = Math.random() < .4; }
        if (d.idle || moveTo(d, d.tx, d.tz, 1.3, dt)) d.speed = 0;
      }
      place(d); animQuad(d, dt, d.speed || 0);
      if (d.leash && d.owner) { const pa = d.leash.geometry.attributes.position; d.owner.ch.hand.getWorldPosition(hv); pa.setXYZ(0, hv.x, hv.y, hv.z); d.neck.getWorldPosition(hv); pa.setXYZ(1, hv.x, hv.y, hv.z); pa.needsUpdate = true; d.leash.geometry.computeBoundingSphere(); }
    }
  }
  /* ---------------- chats ---------------- */
  function spawnCat(x, z) { const q = makeCat(); Object.assign(q, { x, z, yaw: rnd(0, 6), speed: 0, t: rnd(2, 8), kind: "cat", cat: true }); H.group.add(q.g); cats.push(q); place(q); }
  function updateCats(dt, P) {
    for (let i = cats.length - 1; i >= 0; i--) {
      const c = cats[i], dP = Math.hypot(c.x - P.x, c.z - P.z);
      if (dP > 80) { H.group.remove(c.g); cats.splice(i, 1); continue; }
      if (dP < 4.5 || c.flee > 0) { c.flee = (c.flee || 1.5) - dt; const ax = c.x - P.x, az = c.z - P.z, l = Math.hypot(ax, az) || 1; moveTo(c, c.x + ax / l * 3, c.z + az / l * 3, 6.5, dt); }
      else { c.t -= dt; if (c.t <= 0) { c.t = rnd(4, 12); c.mv = Math.random() < .35; c.tx = c.x + rnd(-6, 6); c.tz = c.z + rnd(-6, 6); } if (!c.mv || moveTo(c, c.tx, c.tz, .9, dt)) c.speed = 0; }
      place(c); animQuad(c, dt, c.speed || 0);
      // assis quand il ne bouge pas
      c.legs[2].hip.rotation.x = c.speed ? c.legs[2].hip.rotation.x : -.9; c.legs[3].hip.rotation.x = c.speed ? c.legs[3].hip.rotation.x : -.9; c.g.rotation.x = c.speed ? 0 : -.25;
    }
  }

  /* ---------------- oiseaux (instanciés : 3 appels de dessin pour tous les pigeons) ---------------- */
  function birdGeo(white) {
    const parts = [], col = new THREE.Color(), add = (geo, c, m) => { geo = geo.toNonIndexed(); geo.applyMatrix4(m); const n = geo.attributes.position.count, cc = new Float32Array(n * 3); col.set(c); for (let i = 0; i < n; i++) { cc[i * 3] = col.r; cc[i * 3 + 1] = col.g; cc[i * 3 + 2] = col.b; } geo.setAttribute("color", new THREE.BufferAttribute(cc, 3)); geo.deleteAttribute("uv"); parts.push(geo); };
    const M = (x, y, z, rx, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, 0, 0)), new THREE.Vector3(sx || 1, sy || 1, sz || 1));
    add(new THREE.SphereGeometry(.09, 10, 8), white ? "#f4f4f2" : "#7d8088", M(0, .12, 0, 0, .85, .8, 1.35));
    add(new THREE.SphereGeometry(.055, 8, 6), white ? "#f8f8f8" : "#5a6070", M(0, .2, .1));
    add(new THREE.SphereGeometry(.05, 8, 6), white ? "#f4f4f2" : "#4f7a6a", M(0, .16, .07, 0, 1, 1, 1));
    add(new THREE.ConeGeometry(.012, .04, 5), white ? "#e8b020" : "#2a2a2a", M(0, .2, .165, PI / 2));
    add(new THREE.BoxGeometry(.07, .015, .1), white ? "#9aa0a8" : "#4a4e58", M(0, .12, -.14));
    add(new THREE.CylinderGeometry(.006, .006, .07, 4), "#c06070", M(.03, .04, 0)); add(new THREE.CylinderGeometry(.006, .006, .07, 4), "#c06070", M(-.03, .04, 0));
    return THREE.BufferGeometryUtils.mergeBufferGeometries(parts);
  }
  function wingGeo(white, side) { const g = new THREE.PlaneGeometry(.2, .1); g.translate(.1, 0, 0); g.rotateX(-PI / 2); if (side < 0) g.scale(-1, 1, 1); const n = g.attributes.position.count, cc = new Float32Array(n * 3), c = new THREE.Color(white ? "#e8e8e8" : "#6a6e78"); for (let i = 0; i < n; i++) { cc[i * 3] = c.r; cc[i * 3 + 1] = c.g; cc[i * 3 + 2] = c.b; } g.setAttribute("color", new THREE.BufferAttribute(cc, 3)); return g; }
  function flock(white, max) {
    const bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), wm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide });
    const body = new THREE.InstancedMesh(birdGeo(white), bm, max), wl = new THREE.InstancedMesh(wingGeo(white, 1), wm, max), wr = new THREE.InstancedMesh(wingGeo(white, -1), wm, max);
    [body, wl, wr].forEach(m => { m.count = 0; m.frustumCulled = false; m.castShadow = true; H.group.add(m); });
    return { body, wl, wr, birds: [], max, white, sc: white ? 1.7 : 1 };
  }
  let pigeons = null, gulls = null;
  const m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler(), vp = new THREE.Vector3(), vs = new THREE.Vector3();
  function spawnFlock(F, x, z, n) { for (let i = 0; i < n && F.birds.length < F.max; i++) F.birds.push({ x: x + rnd(-2.5, 2.5), z: z + rnd(-2.5, 2.5), y: 0, vx: 0, vy: 0, vz: 0, yaw: rnd(0, 6), fly: 0, t: rnd(0, 3), ph: rnd(0, 6), peck: 0, cx: x, cz: z }); }
  function updateFlock(F, dt, P, circle) {
    let n = 0;
    for (let i = F.birds.length - 1; i >= 0; i--) {
      const b = F.birds[i], dP = Math.hypot(b.x - P.x, b.z - P.z);
      if (circle) { b.ph += dt * .35; b.x = circle.x + Math.cos(b.ph + i) * (16 + i * 2); b.z = circle.z + Math.sin(b.ph * 1.1 + i) * (12 + i * 1.5); b.y = 14 + Math.sin(b.ph * 2 + i) * 4 + i; b.yaw = Math.atan2(-Math.sin(b.ph + i), Math.cos(b.ph * 1.1 + i) * 1.1) ; b.fly = 1; }
      else if (b.fly) { b.vy -= dt * .8; b.x += b.vx * dt; b.y = Math.max(.2, b.y + b.vy * dt + dt * 3); b.z += b.vz * dt; b.fly += dt; if (b.fly > 8 || dP > 90) { F.birds.splice(i, 1); continue; } }
      else {
        if (dP < 4.5) scareBird(b, P.x, P.z);
        b.t -= dt; if (b.t <= 0) { b.t = rnd(.6, 2.5); b.walk = Math.random() < .5 ? rnd(.2, .5) : 0; b.yaw += rnd(-1.5, 1.5); }
        if (b.walk) { const nx = b.x + Math.sin(b.yaw) * b.walk * dt, nz = b.z + Math.cos(b.yaw) * b.walk * dt; if (H.free(nx, nz, 0, .1)) { b.x = nx; b.z = nz; } else b.yaw += PI; }
        b.peck = b.walk ? Math.abs(Math.sin(performance.now() / 120 + i)) * .2 : (Math.sin(performance.now() / 200 + i) > .6 ? .5 : 0);
        if (dP > 95) { F.birds.splice(i, 1); continue; }
      }
      const flying = b.fly > 0, sc = F.sc;
      ee.set(flying ? -.15 : b.peck, b.yaw, 0); qq.setFromEuler(ee); vp.set(b.x, b.y, b.z); vs.set(sc, sc, sc); m4.compose(vp, qq, vs); F.body.setMatrixAt(n, m4);
      const flap = flying ? Math.sin(performance.now() / (F.white ? 110 : 45) + i) * (F.white && circle ? .35 : 1.1) : -1.3;
      [[F.wl, 1], [F.wr, -1]].forEach(([w, s]) => { m5.makeRotationZ(s * flap); m5.setPosition(s * .04, .14, 0); const mm = m4.clone().multiply(m5); w.setMatrixAt(n, mm); });
      n++;
    }
    [F.body, F.wl, F.wr].forEach(m => { m.count = n; m.instanceMatrix.needsUpdate = true; });
  }
  function scareBird(b, sx, sz) { if (b.fly) return; const ax = b.x - sx, az = b.z - sz, l = Math.hypot(ax, az) || 1; b.fly = .01; b.vx = ax / l * rnd(4, 7) + rnd(-1, 1); b.vz = az / l * rnd(4, 7) + rnd(-1, 1); b.vy = rnd(3, 5); b.yaw = Math.atan2(b.vx, b.vz); b.y = .1; }
  function scare(x, z, r) {
    if (!H) return;
    if (pigeons) pigeons.birds.forEach(b => { if (Math.hypot(b.x - x, b.z - z) < r) scareBird(b, x, z); });
    dogs.forEach(d => { if (Math.hypot(d.x - x, d.z - z) < r * .8) { d.flee = 4; d.fx = x; d.fz = z; } });
    cats.forEach(c => { if (Math.hypot(c.x - x, c.z - z) < r) { c.flee = 3; } });
  }

  /* ---------------- apparition autour du joueur ---------------- */
  let popT = 0;
  function update(dt, P, active, night) {
    if (!H) return;
    [dogs, cats].forEach(L => L.forEach(a => a.g.visible = active));
    [pigeons, gulls].forEach(F => F && [F.body, F.wl, F.wr].forEach(m => m.visible = active));
    if (!active) return;
    popT -= dt;
    if (popT <= 0) {
      popT = 1.2; const di = H.districtOf(P.x, P.z).id;
      const wantP = night ? 0 : (di === "lilas" || di === "affaires" || di === "hauts") ? 36 : 12;
      if (pigeons.birds.length < wantP - 6) { const opts = Object.values(H.spots).filter(s => !s.metro && Math.hypot(s.x - P.x, s.z - P.z) > 14 && Math.hypot(s.x - P.x, s.z - P.z) < 70); const s = Math.random() < .5 && opts.length ? pick(opts) : H.sidewalk(P, 14, 55); if (s && H.free(s.x, s.z, 0, .3)) spawnFlock(pigeons, s.x, s.z, Math.floor(rnd(5, 11))); }
      const strays = dogs.filter(d => !d.owner).length; if ((di === "indus" || di === "lilas") && strays < (night ? 3 : 2) && Math.random() < .3) { const s = H.sidewalk(P, 25, 60); if (s) strayDog(s.x, s.z); }
      if (cats.length < (night ? 5 : 3) && di !== "affaires" && Math.random() < .35) { const s = H.sidewalk(P, 15, 50); if (s) spawnCat(s.x, s.z); }
    }
    updateDogs(dt, P); updateCats(dt, P);
    updateFlock(pigeons, dt, P);
    if (gulls.birds.length < 9) spawnFlock(gulls, 0, 220, 9 - gulls.birds.length);
    updateFlock(gulls, dt, P, { x: 20, z: 230 });
  }
  function init(h) { H = h; pigeons = flock(false, 70); gulls = flock(true, 12); }
  return { init, update, scare, dogFor, get dogs() { return dogs; }, get cats() { return cats; }, get pigeons() { return pigeons; } };
})();
