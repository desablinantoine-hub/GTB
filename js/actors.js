/* La Combine — personnages et véhicules procéduraux (tous différents). */
window.ACT = (function () {
  "use strict";
  const { rnd, pick } = TX;
  const PI = Math.PI;
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o));
  const SKIN = ["#f1d2b6", "#e3b48f", "#c98f66", "#a8714b", "#7d4f32", "#5a3622", "#3f261a"];
  const HAIRC = ["#1a1410", "#2b1d14", "#3d2a1c", "#5a3b22", "#8a5a2f", "#c09050", "#d8c08a", "#9a9a9a", "#e0e0e0", "#7a2a1a"];
  const TOPS = ["#1c1c1e", "#2f3a4a", "#7a1f1f", "#2d4a2a", "#c8c2b4", "#4a4f56", "#b0723a", "#5b3a6b", "#d8d8d8", "#24506b", "#8a8a3a", "#c14b6b", "#e6a33a", "#3a6b6b"];
  const PANTS = ["#2a3a5a", "#1e2633", "#151515", "#4a4438", "#6b6355", "#2d2d33", "#3c4a3a", "#8a7a5a"];

  /* ---------- visage peint (yeux, sourcils, bouche, barbe, cicatrices…) ---------- */
  function face(s) {
    const c = TX.canvas(256, 128, (g, w, h) => {
      g.fillStyle = s.skin; g.fillRect(0, 0, w, h);
      TX.noise(g, w, h, 1500, .05);
      const fx = w * .25, fy = h * .52;
      if (s.balaclava) { g.fillStyle = "#151515"; g.fillRect(0, 0, w, h); g.fillStyle = s.skin; g.fillRect(fx - 26, fy - 14, 52, 16); }
      // joues / ombres
      TX.stain(g, fx - 22, fy + 12, 14, "rgba(160,60,50,.12)"); TX.stain(g, fx + 22, fy + 12, 14, "rgba(160,60,50,.12)");
      // yeux
      const ey = fy - 6, sp = 11 + s.eyeSp;
      [-1, 1].forEach(k => {
        g.fillStyle = "#f4f1ea"; g.beginPath(); g.ellipse(fx + k * sp, ey, 5.5, 3.4, 0, 0, 7); g.fill();
        g.fillStyle = s.eyes; g.beginPath(); g.arc(fx + k * sp + s.look, ey, 2.6, 0, 7); g.fill();
        g.fillStyle = "#0b0b0b"; g.beginPath(); g.arc(fx + k * sp + s.look, ey, 1.2, 0, 7); g.fill();
        g.strokeStyle = s.brow; g.lineWidth = s.browW; g.beginPath(); g.moveTo(fx + k * sp - 7, ey - 7 - s.browTilt * k); g.lineTo(fx + k * sp + 7, ey - 7 + s.browTilt * k); g.stroke();
      });
      if (!s.balaclava) {
        // nez
        g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 2; g.beginPath(); g.moveTo(fx, ey + 2); g.lineTo(fx - 3, fy + 8); g.lineTo(fx + 3, fy + 9); g.stroke();
        // bouche
        g.strokeStyle = s.lips; g.lineWidth = 3; g.beginPath(); g.moveTo(fx - s.mouthW, fy + 18); g.quadraticCurveTo(fx, fy + 18 + s.smile, fx + s.mouthW, fy + 18); g.stroke();
        if (s.beard) { g.fillStyle = s.hairC; g.globalAlpha = s.beard; g.beginPath(); g.moveTo(fx - 30, fy + 2); g.quadraticCurveTo(fx, fy + 48, fx + 30, fy + 2); g.lineTo(fx + 22, fy + 12); g.quadraticCurveTo(fx, fy + 24, fx - 22, fy + 12); g.fill(); g.globalAlpha = 1; g.fillStyle = s.skin; g.fillRect(fx - 8, fy + 15, 16, 6); }
        if (s.mustache) { g.fillStyle = s.hairC; g.fillRect(fx - 10, fy + 12, 20, 4); }
        if (s.scar) { g.strokeStyle = "rgba(120,40,40,.7)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(fx + 14, ey - 10); g.lineTo(fx + 20, fy + 6); g.stroke(); }
        if (s.makeup) { g.fillStyle = "rgba(60,20,40,.5)"; [-1, 1].forEach(k => { g.fillRect(fx + k * sp - 6, ey - 4, 12, 1.5); }); }
      }
    });
    return TX.tex(c);
  }

  let blobM = null;
  function blobMat() { if (!blobM) blobM = new THREE.MeshBasicMaterial({ map: TX.glow("rgba(0,0,0,1)"), transparent: true, depthWrite: false, opacity: .55 }); return blobM; }
  function randomSpec(kind, style) {
    const fem = kind === "civ" && Math.random() < .45;
    const skin = pick(SKIN), hairC = pick(HAIRC.slice(0, 8));
    const s = {
      kind, fem, skin, hairC, height: fem ? rnd(1.58, 1.76) : rnd(1.68, 1.95), girth: rnd(.88, 1.3),
      eyes: pick(["#3b2a1a", "#2a4a6b", "#3a5a2a", "#1a1a1a", "#6b4a2a"]), brow: hairC, browW: rnd(2, 4), browTilt: rnd(-2, 2), eyeSp: rnd(-1.5, 2), look: rnd(-1, 1),
      lips: fem ? pick(["#a8434b", "#8a3a3a", "#b05a5a"]) : "rgba(90,40,40,.8)", mouthW: rnd(7, 11), smile: rnd(-3, 4),
      beard: !fem && Math.random() < .35 ? rnd(.5, .95) : 0, mustache: !fem && Math.random() < .12, scar: Math.random() < .08, makeup: fem && Math.random() < .5,
      hair: fem ? pick(["long", "long", "pony", "bun", "short", "afro", "beanie"]) : pick(["short", "short", "bald", "afro", "cap", "cap", "beanie", "hood", "long", "buzz"]),
      top: pick(TOPS), top2: pick(TOPS), topType: pick(["tee", "hoodie", "jacket", "shirt", "coat"]), pants: pick(PANTS), pantsType: pick(["jeans", "jogging", "chino"]),
      shoes: pick(["#f0f0f0", "#151515", "#5a3a22", "#c0392b", "#2c3e50"]),
      glasses: Math.random() < .14, backpack: Math.random() < .18, chain: !fem && Math.random() < .12, bag: fem && Math.random() < .35, balaclava: false
    };
    if (kind === "police") Object.assign(s, { fem: Math.random() < .25, hair: "kepi", top: "#1d2a4a", top2: "#1d2a4a", topType: "police", pants: "#1d2a4a", pantsType: "chino", shoes: "#111111", backpack: false, chain: false, bag: false, glasses: Math.random() < .2, girth: rnd(1, 1.25), height: rnd(1.72, 1.92) });
    if (kind === "gang") Object.assign(s, { top: pick(["#9c1b1b", "#7a1212", "#b02020"]), top2: "#111111", topType: pick(["hoodie", "jogset", "jogset"]), pants: pick(["#111111", "#9c1b1b"]), pantsType: "jogging", hair: pick(["hood", "cap", "buzz", "short"]), balaclava: Math.random() < .3, chain: Math.random() < .5, backpack: false, bag: false, glasses: Math.random() < .15 });
    if (kind === "local") Object.assign(s, { topType: pick(["hoodie", "jogset"]), hair: pick(["hood", "cap", "buzz", "short"]), pantsType: "jogging", chain: Math.random() < .3 });
    if (style === "chic") Object.assign(s, { topType: pick(["coat", "jacket", "shirt", "jacket"]), top: pick(["#1c1f26", "#2b2f3a", "#3a3530", "#e8e4dc", "#5a4636", "#162033", "#7a2230"]), top2: pick(["#e8e8e8", "#c9b27a", "#1a1a1a"]), pants: pick(["#1a1a1a", "#2b2f3a", "#5a5550", "#c9bfa8"]), pantsType: "chino", shoes: pick(["#151515", "#5a3a22"]), backpack: false, chain: false, bag: s.fem && Math.random() < .6, hair: s.fem ? pick(["long", "bun", "pony", "short"]) : pick(["short", "short", "bald", "buzz"]), tie: !s.fem && Math.random() < .55, glasses: Math.random() < .3 });
    if (style === "worker") Object.assign(s, { topType: pick(["jacket", "tee", "hoodie"]), top: pick(["#ff7a1a", "#e8c21a", "#2a4a8a", "#3a3a3a"]), top2: "#d8d8d8", pants: pick(["#2a3550", "#3a3a3a", "#4a3a2a"]), pantsType: "chino", hair: pick(["cap", "beanie", "buzz", "short"]), backpack: false, chain: false, bag: false, vest: Math.random() < .6 });
    if (style === "guard") Object.assign(s, { fem: false, topType: "jacket", top: "#111318", top2: "#111318", pants: "#111318", pantsType: "chino", shoes: "#111111", hair: pick(["buzz", "bald", "short"]), backpack: false, chain: false, bag: false, tie: true, glasses: Math.random() < .5, girth: rnd(1.1, 1.35) });
    if (kind === "contact") Object.assign(s, { topType: pick(["jacket", "coat"]), chain: Math.random() < .5, glasses: Math.random() < .4 });
    return s;
  }

  function topTex(s) {
    return TX.tex(TX.canvas(128, 128, (g, w, h) => {
      g.fillStyle = s.top; g.fillRect(0, 0, w, h); TX.noise(g, w, h, 1500, .08);
      if (s.topType === "hoodie") { g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(w * .3, h * .55, w * .4, h * .25); if (Math.random() < .5) { g.fillStyle = s.top2; g.font = "bold 22px Anton, Impact, sans-serif"; g.fillText(pick(["NYC", "13", "LTD", "BX", "OG", "92"]), w * .3, h * .45); } }
      if (s.topType === "jacket" || s.topType === "coat") { g.fillStyle = s.top2; g.fillRect(w * .44, 0, w * .12, h); }
      if (s.tie) { g.fillStyle = s.topType === "shirt" ? "#1a2a4a" : "#f2f2f2"; g.fillRect(w * .44, 0, w * .12, h * .5); g.fillStyle = pick(["#7a1a2a", "#1a2a6a", "#2a2a2a", "#5a4a1a"]); g.beginPath(); g.moveTo(w * .47, 0); g.lineTo(w * .53, 0); g.lineTo(w * .55, h * .42); g.lineTo(w * .5, h * .5); g.lineTo(w * .45, h * .42); g.fill(); }
      if (s.vest) { g.fillStyle = "#e8ff2a"; g.fillRect(0, h * .2, w, h * .5); g.fillStyle = "#d8d8d8"; g.fillRect(0, h * .42, w, h * .06); }
      if (s.topType === "shirt") { g.strokeStyle = "rgba(0,0,0,.25)"; for (let i = 0; i < w; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } }
      if (s.topType === "jogset") { g.fillStyle = "#ffffff"; g.fillRect(0, h * .1, 6, h); g.fillRect(w - 6, h * .1, 6, h); }
      if (s.topType === "police") { g.fillStyle = "#121a30"; g.fillRect(w * .1, h * .15, w * .8, h * .75); g.fillStyle = "#e8e8e8"; g.font = "bold 20px Arial, sans-serif"; g.fillText("POLICE", w * .14, h * .5); g.fillStyle = "#c8a030"; g.fillRect(w * .62, h * .2, 10, 8); }
    }));
  }
  function pantsTex(s) {
    return TX.tex(TX.canvas(64, 128, (g, w, h) => {
      g.fillStyle = s.pants; g.fillRect(0, 0, w, h); TX.noise(g, w, h, 900, s.pantsType === "jeans" ? .2 : .06);
      if (s.pantsType === "jogging") { g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(w - 7, 0, 3, h); g.fillRect(w - 13, 0, 3, h); }
    }));
  }

  /* ---------- personnage articulé ---------- */
  function makeChar(s) {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const k = s.height / 1.8, gW = s.girth * (s.fem ? .88 : 1);
    body.scale.setScalar(k);
    const skinM = std({ color: s.skin, roughness: .6 }), topM = std({ map: topTex(s), roughness: .9 }), pantM = std({ map: pantsTex(s) }), shoeM = std({ color: s.shoes, roughness: .5 });
    const hairM = std({ color: s.hairC, roughness: .8 });
    const mesh = (geo, mat, x, y, z, parent, shadow) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (shadow !== false) m.castShadow = true; (parent || body).add(m); return m; };
    // jambes (hanche + genou)
    const legs = [-1, 1].map(sd => { const p = new THREE.Group(); p.position.set(sd * .1 * gW, .93, 0); body.add(p);
      mesh(new THREE.CapsuleGeometry(.088 * gW, .3, 4, 10), pantM, 0, -.23, 0, p);
      const knee = new THREE.Group(); knee.position.set(0, -.46, 0); p.add(knee);
      mesh(new THREE.CapsuleGeometry(.072 * gW, .3, 4, 10), pantM, 0, -.2, 0, knee);
      const sh = mesh(new THREE.CapsuleGeometry(.065, .16, 4, 8), shoeM, 0, -.42, .05, knee, false); sh.rotation.x = PI / 2; sh.scale.set(1.15 * gW, 1, .8);
      p.knee = knee; return p; });
    const hips = mesh(new THREE.CapsuleGeometry(.13 * gW, .13, 4, 10), pantM, 0, .96, 0); hips.rotation.z = PI / 2; hips.scale.set(1, 1, .75);
    // torse arrondi
    const torsoW = (s.fem ? .38 : .46) * gW, r0 = torsoW / 2;
    const torso = mesh(new THREE.CapsuleGeometry(r0, .26, 6, 16), topM, 0, 1.31, 0); torso.scale.set(1, 1, (.27 * gW) / (2 * r0));
    if (s.fem) mesh(new THREE.SphereGeometry(.075 * gW, 10, 8), topM, -.07 * gW, 1.38, .1 * gW, body, false), mesh(new THREE.SphereGeometry(.075 * gW, 10, 8), topM, .07 * gW, 1.38, .1 * gW, body, false);
    if (s.topType === "coat") { const c = mesh(new THREE.CylinderGeometry(r0 * 1.02, r0 * 1.15, .45, 14), std({ color: s.top }), 0, .84, 0); c.scale.z = .7; }
    mesh(new THREE.CylinderGeometry(.055, .06, .12, 10), skinM, 0, 1.66, 0, body, false); // cou
    // bras (épaule + coude)
    const elbows = [];
    const arms = [-1, 1].map(sd => { const p = new THREE.Group(); p.position.set(sd * (r0 + .045), 1.57, 0); body.add(p);
      mesh(new THREE.SphereGeometry(.072 * gW, 10, 8), topM, 0, 0, 0, p, false);
      mesh(new THREE.CapsuleGeometry(.06 * gW, .2, 4, 8), topM, 0, -.16, 0, p);
      const el = new THREE.Group(); el.position.set(0, -.31, 0); p.add(el); elbows.push(el);
      mesh(new THREE.CapsuleGeometry(.052 * gW, .18, 4, 8), s.topType === "tee" ? skinM : topM, 0, -.14, 0, el);
      const hd = mesh(new THREE.SphereGeometry(.052, 10, 8), skinM, 0, -.29, .01, el, false); hd.scale.set(.9, 1.15, .8);
      return p; });
    const hand = new THREE.Group(); hand.position.set(0, -.3, .03); elbows[1].add(hand);
    // ombre de contact
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), blobMat()); blob.rotation.x = -PI / 2; blob.position.y = .03; root.add(blob);
    // tête
    const head = new THREE.Group(); head.position.set(0, 1.81, 0); body.add(head);
    const headM = new THREE.Mesh(new THREE.SphereGeometry(.125, 20, 14), std({ map: face(s), roughness: .65 })); headM.scale.set(.95, 1.12, 1); headM.castShadow = true; head.add(headM);
    if (!s.balaclava) { const nose = new THREE.Mesh(new THREE.ConeGeometry(.022, .05, 6), skinM); nose.rotation.x = PI / 2; nose.position.set(0, -.012, .135); head.add(nose); }
    [-1, 1].forEach(sd => { const e = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), skinM); e.scale.set(.5, 1, .8); e.position.set(sd * .118, 0, 0); head.add(e); });
    const cap = (r, tl, mat, y) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 10, 0, PI * 2, 0, tl), mat); m.position.y = y || 0; m.scale.set(.97, 1.12, 1.02); head.add(m); return m; };
    switch (s.balaclava ? "none" : s.hair) {
      case "short": cap(.132, PI * .42, hairM, .01); break;
      case "buzz": cap(.128, PI * .45, std({ color: s.hairC, roughness: 1, transparent: true, opacity: .8 })); break;
      case "afro": { const a = new THREE.Mesh(new THREE.IcosahedronGeometry(.17, 1), hairM); a.position.set(0, .06, -.02); head.add(a); break; }
      case "long": { cap(.134, PI * .5, hairM); const b = new THREE.Mesh(new THREE.BoxGeometry(.25, .32, .08), hairM); b.position.set(0, -.12, -.09); head.add(b); break; }
      case "pony": { cap(.133, PI * .45, hairM); const b = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, .22, 8), hairM); b.position.set(0, -.04, -.15); b.rotation.x = .4; head.add(b); break; }
      case "bun": { cap(.133, PI * .45, hairM); const b = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), hairM); b.position.set(0, .12, -.08); head.add(b); break; }
      case "cap": { cap(.132, PI * .4, hairM); const cm = std({ color: pick(["#111", "#c0392b", "#2c3e50", "#ddd", "#1f6b3a"]) }); cap(.137, PI * .38, cm, .015); const br = new THREE.Mesh(new THREE.BoxGeometry(.2, .015, .12), cm); br.position.set(0, .07, Math.random() < .25 ? -.15 : .14); head.add(br); break; }
      case "beanie": cap(.14, PI * .45, std({ color: pick(["#111", "#7a1f1f", "#4a4f56", "#c8a030", "#24506b"]), roughness: 1 }), .02); break;
      case "hood": { const h = new THREE.Mesh(new THREE.SphereGeometry(.165, 16, 10, 0, PI * 2, 0, PI * .62), topM); h.rotation.x = -.45; h.position.set(0, .01, -.03); head.add(h); break; }
      case "kepi": { cap(.13, PI * .4, hairM); const km = std({ color: "#1a2440" }); const kc = new THREE.Mesh(new THREE.CylinderGeometry(.13, .125, .09, 16), km); kc.position.y = .1; head.add(kc); const kb = new THREE.Mesh(new THREE.BoxGeometry(.2, .012, .1), std({ color: "#111" })); kb.position.set(0, .065, .12); head.add(kb); break; }
    }
    if (s.glasses) { const gm = std({ color: "#111", metalness: .5, roughness: .2 }); [-1, 1].forEach(sd => { const l = new THREE.Mesh(new THREE.BoxGeometry(.07, .035, .01), gm); l.position.set(sd * .045, .02, .125); head.add(l); }); }
    if (s.backpack) mesh(new THREE.BoxGeometry(.32, .4, .16), std({ color: pick(TOPS) }), 0, 1.3, -.2 * gW);
    if (s.bag) { const bg = mesh(new THREE.BoxGeometry(.26, .2, .08), std({ color: pick(["#5a3a22", "#111", "#8a2a3a"]) }), torsoW / 2 + .1, .98, 0); bg.rotation.z = .1; }
    if (s.chain) { const ch = new THREE.Mesh(new THREE.TorusGeometry(.1, .012, 6, 18), std({ color: "#d4af37", metalness: 1, roughness: .25 })); ch.position.set(0, 1.55, .12 * gW); ch.rotation.x = 1.25; body.add(ch); }
    return { root, body, legs, arms, elbows, hand, head, torso, k, phase: rnd(0, 6), fall: 0, handsUp: 0 };
  }

  /* animation : marche / course / visée / mains en l'air / mort */
  function animate(ch, dt, speed, aim) {
    if (ch.fall > 0) { ch.fall = Math.min(1, ch.fall + dt * 2.5); ch.body.rotation.x = -PI / 2 * ch.fall; ch.body.position.y = .15 * ch.fall; return; }
    const sp = Math.min(speed, 6);
    ch.phase += dt * (2 + sp * 2.2);
    const amp = Math.min(.8, sp * .2), s1 = Math.sin(ch.phase);
    ch.legs[0].rotation.x = s1 * amp; ch.legs[1].rotation.x = -s1 * amp;
    ch.legs[0].knee.rotation.x = Math.max(0, -Math.cos(ch.phase)) * amp * 1.3; ch.legs[1].knee.rotation.x = Math.max(0, Math.cos(ch.phase)) * amp * 1.3;
    if (ch.handsUp > 0) {
      ch.arms.forEach((a, i) => { a.rotation.x = -PI + .25; a.rotation.z = (i ? -1 : 1) * .35; }); ch.elbows.forEach(e => e.rotation.x = -.6);
    } else {
      ch.arms[0].rotation.x = -s1 * amp * .8; ch.arms[1].rotation.x = aim ? -PI / 2 + .05 : s1 * amp * .8;
      ch.arms[0].rotation.z = .08; ch.arms[1].rotation.z = aim ? 0 : -.08;
      ch.elbows[0].rotation.x = -.25 - amp * .3; ch.elbows[1].rotation.x = aim ? 0 : -.25 - amp * .3;
      if (aim) { ch.arms[0].rotation.x = -PI / 2.4; ch.arms[0].rotation.z = -.35; ch.elbows[0].rotation.x = -.4; }
    }
    ch.body.position.y = Math.abs(s1) * .03 * Math.min(1, sp);
    ch.torso.rotation.y = Math.sin(ch.phase) * amp * .12;
    if (sp < .1 && !aim && !ch.handsUp) { ch.arms[0].rotation.x = Math.sin(ch.phase * .3) * .03; ch.arms[1].rotation.x = -Math.sin(ch.phase * .3) * .03; }
  }

  /* armes détaillées (orientées vers +z) */
  const GM = {};
  function gmat() {
    if (GM.dark) return GM;
    GM.dark = std({ color: 0x1a1b1d, metalness: .85, roughness: .32 }); GM.black = std({ color: 0x0e0e0f, metalness: .3, roughness: .7 });
    GM.wood = std({ color: 0x6a4126, roughness: .55 }); GM.steel = std({ color: 0x8c8f94, metalness: 1, roughness: .25 }); GM.poly = std({ color: 0x2a2c2a, roughness: .8 });
    GM.blade = std({ color: 0xc8ccd0, metalness: 1, roughness: .15 }); GM.batM = std({ color: 0xb08a5a, roughness: .45 }); GM.grip = std({ color: 0x151515, roughness: .9 });
    return GM;
  }
  function gunModel(type) {
    const M = gmat(), g = new THREE.Group();
    const add = (geo, m, x, y, z, rx, parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; (parent || g).add(o); return o; };
    const cyl = (r, l, m, x, y, z, parent) => add(new THREE.CylinderGeometry(r, r, l, 12), m, x, y, z, PI / 2, parent);
    if (type === "bat") { add(new THREE.CylinderGeometry(.034, .016, .82, 14), M.batM, 0, 0, .36, PI / 2); cyl(.02, .12, M.grip, 0, 0, -.02); }
    else if (type === "knife") { add(new THREE.BoxGeometry(.022, .03, .12), M.grip, 0, 0, 0); const bl = add(new THREE.BoxGeometry(.006, .032, .16), M.blade, 0, .004, .14); bl.scale.y = 1; add(new THREE.ConeGeometry(.016, .04, 4), M.blade, 0, .004, .24, PI / 2).scale.set(.4, 1, 1); add(new THREE.BoxGeometry(.05, .01, .012), M.steel, 0, 0, .065); }
    else if (type === "pistol") {
      const slide = new THREE.Group(); g.add(slide); add(new THREE.BoxGeometry(.034, .036, .2), M.dark, 0, .022, .07, 0, slide); add(new THREE.BoxGeometry(.008, .012, .012), M.dark, 0, .045, .16, 0, slide); add(new THREE.BoxGeometry(.012, .01, .01), M.dark, 0, .045, -.02, 0, slide);
      for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(.036, .03, .004), M.black, 0, .022, -.015 + i * .009, 0, slide);
      add(new THREE.BoxGeometry(.03, .022, .17), M.poly, 0, -.004, .07); cyl(.007, .03, M.steel, 0, .02, .18);
      const gr = add(new THREE.BoxGeometry(.032, .1, .045), M.grip, 0, -.06, -.005); gr.rotation.x = -.25;
      add(new THREE.TorusGeometry(.018, .004, 6, 12, PI), M.poly, 0, -.02, .035, 0).rotation.set(0, PI / 2, PI);
      g.userData.slide = slide;
    } else if (type === "smg") {
      add(new THREE.BoxGeometry(.048, .07, .3), M.dark, 0, 0, .1); cyl(.012, .14, M.dark, 0, .01, .31); cyl(.02, .06, M.black, 0, .01, .27);
      add(new THREE.BoxGeometry(.03, .17, .04), M.black, 0, -.11, .11).rotation.x = .12;
      const gr = add(new THREE.BoxGeometry(.03, .09, .04), M.grip, 0, -.07, -.02); gr.rotation.x = -.25;
      add(new THREE.BoxGeometry(.012, .012, .22), M.steel, .016, .005, -.15); add(new THREE.BoxGeometry(.012, .012, .22), M.steel, -.016, .005, -.15); add(new THREE.BoxGeometry(.045, .04, .015), M.black, 0, -.005, -.26);
      add(new THREE.BoxGeometry(.01, .025, .01), M.dark, 0, .05, .2); add(new THREE.BoxGeometry(.02, .022, .02), M.dark, 0, .05, .0);
    } else if (type === "shotgun") {
      cyl(.016, .62, M.dark, 0, .028, .38); cyl(.014, .5, M.dark, 0, -.008, .33);
      const pump = add(new THREE.CylinderGeometry(.024, .024, .16, 12), M.wood, 0, -.008, .3, PI / 2); add(new THREE.BoxGeometry(.05, .065, .2), M.dark, 0, .01, .02);
      const st = add(new THREE.BoxGeometry(.04, .07, .3), M.wood, 0, -.035, -.2); st.rotation.x = .12; add(new THREE.BoxGeometry(.032, .08, .05), M.wood, 0, -.06, -.07).rotation.x = -.4;
      add(new THREE.BoxGeometry(.006, .01, .01), M.steel, 0, .048, .68); g.userData.pump = pump;
    } else if (type === "rifle") {
      add(new THREE.BoxGeometry(.05, .07, .32), M.dark, 0, .005, .05); add(new THREE.BoxGeometry(.055, .06, .24), M.wood, 0, .0, .32); cyl(.011, .2, M.dark, 0, .02, .52); cyl(.016, .05, M.dark, 0, .02, .63);
      const mag = add(new THREE.BoxGeometry(.03, .18, .05), M.dark, 0, -.11, .14); mag.rotation.x = .35;
      const gr = add(new THREE.BoxGeometry(.03, .09, .04), M.grip, 0, -.07, -.04); gr.rotation.x = -.3;
      const st = add(new THREE.BoxGeometry(.04, .08, .28), M.wood, 0, -.02, -.24); st.rotation.x = .08;
      add(new THREE.BoxGeometry(.008, .035, .01), M.dark, 0, .055, .5); add(new THREE.BoxGeometry(.02, .02, .03), M.dark, 0, .05, .02);
    }
    return g;
  }

  /* ---------- voitures (carrosserie extrudée, 3 silhouettes) ---------- */
  const carMatCache = {};
  const PROFILES = {
    sedan: { lower: [[-2.1, .3], [2.05, .3], [2.17, .48], [2.12, .72], [.95, .86], [-1.55, .9], [-2.1, .84], [-2.2, .5]], glass: [[.95, .86], [.25, 1.36], [-.95, 1.38], [-1.55, .9]], roof: [[.27, 1.35], [.3, 1.42], [-.98, 1.44], [-.96, 1.37]], wx: 1.35, f: 2.15, r: -2.17 },
    hatch: { lower: [[-1.8, .3], [1.85, .3], [1.96, .48], [1.92, .72], [.85, .86], [-1.72, .92], [-1.86, .5]], glass: [[.85, .86], [.2, 1.38], [-1.55, 1.4], [-1.72, .92]], roof: [[.22, 1.37], [.25, 1.44], [-1.58, 1.46], [-1.56, 1.39]], wx: 1.2, f: 1.94, r: -1.84 },
    sport: { lower: [[-2.15, .28], [2.1, .28], [2.28, .42], [2.24, .6], [.75, .74], [-1.5, .8], [-2.12, .74], [-2.24, .45]], glass: [[.75, .74], [-.05, 1.1], [-.95, 1.12], [-1.5, .8]], roof: [[-.03, 1.09], [-.01, 1.14], [-.93, 1.15], [-.93, 1.1]], wx: 1.38, f: 2.26, r: -2.22 },
    van: { lower: [[-2.2, .32], [2.2, .32], [2.3, .5], [2.26, .88], [1.55, 1.02], [-2.25, 1.02], [-2.3, .5]], glass: [[1.55, 1.02], [1.0, 1.78], [-2.2, 1.8], [-2.25, 1.02]], roof: [[1.02, 1.77], [1.0, 1.86], [-2.22, 1.88], [-2.2, 1.79]], wx: 1.5, f: 2.28, r: -2.28 }
  };
  const geoCache = {};
  function extr(pts, depth, bev) {
    const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: !!bev, bevelThickness: bev || 0, bevelSize: bev || 0, bevelSegments: 3, steps: 1, curveSegments: 4 }); g.translate(0, 0, -depth / 2); return g;
  }
  // carrosserie arrondie : coins adoucis vus de dessus + flancs qui rentrent vers le haut
  function shapeCar(g, P, top) {
    const pa = g.attributes.position, f = P.f + .1, r = P.r - .1;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i); let z = pa.getZ(i);
      const t = Math.abs((x - (f + r) / 2) / ((f - r) / 2)), e = Math.max(0, (t - .72) / .28);
      let k = 1 - .16 * e * e;                                       // coins arrondis avant/arrière
      k *= 1 - .07 * Math.max(0, Math.min(1, (y - .55) / .35));      // flancs galbés
      if (top) k *= 1 - .1 * Math.max(0, Math.min(1, (y - P.lower[4][1]) / .5)); // pavillon plus étroit
      pa.setZ(i, z * k);
    }
    g.computeVertexNormals(); return g;
  }
  function carGeo(type) { if (!geoCache[type]) { const P = PROFILES[type]; geoCache[type] = { lower: shapeCar(extr(P.lower, 1.66, .09), P), glass: shapeCar(extr(P.glass, 1.56, .03), P, true), roof: shapeCar(extr(P.roof, 1.6, .04), P, true) }; } return geoCache[type]; }
  // roue : pneu à flanc arrondi, jante à 6 branches, disque de frein
  let WG = null;
  function wheelGeo() {
    if (WG) return WG;
    const prof = [[.2, -.12], [.3, -.125], [.335, -.1], [.345, -.04], [.345, .04], [.335, .1], [.3, .125], [.2, .12]].map(([a, b]) => new THREE.Vector2(a, b));
    const tire = new THREE.LatheGeometry(prof, 24); tire.rotateX(PI / 2);
    const parts = [new THREE.CylinderGeometry(.215, .215, .02, 24).rotateX(PI / 2).translate(0, 0, .11), new THREE.CylinderGeometry(.06, .06, .05, 10).rotateX(PI / 2).translate(0, 0, .13)];
    for (let i = 0; i < 6; i++) { const sp = new THREE.BoxGeometry(.045, .2, .025); sp.translate(0, .12, .13); sp.rotateZ(i * PI / 3); parts.push(sp); }
    const rim = THREE.BufferGeometryUtils.mergeBufferGeometries(parts.map(p => { p = p.index ? p.toNonIndexed() : p; return p; }));
    const disc = new THREE.CylinderGeometry(.17, .17, .02, 18).rotateX(PI / 2).translate(0, 0, .07);
    return (WG = { tire, rim, disc });
  }
  let CM = null;
  function cmats() { if (CM) return CM; CM = { glass: std({ color: 0x0b1015, metalness: .7, roughness: .03, transparent: true, opacity: .72 }), seat: std({ color: 0x1c1c1e, roughness: .85 }), lens: std({ color: 0xdfe8f0, metalness: .2, roughness: .05, transparent: true, opacity: .55 }), grille: std({ color: 0x0a0a0a, roughness: .6, metalness: .4 }), arch: std({ color: 0x050505, roughness: 1, side: THREE.DoubleSide }), black: std({ color: 0x121212, roughness: .75 }), chrome: std({ color: 0xb5b5b5, metalness: 1, roughness: .18 }), tire: std({ color: 0x0f0f0f, roughness: .95 }), rim: std({ color: 0x9a9da2, metalness: .95, roughness: .25 }), plate: std({ color: 0xf2f2f2, roughness: .5 }), blue: std({ color: 0x1d3a8f, roughness: .4 }), burnt: std({ color: 0x1b1a18, roughness: 1 }), red: std({ color: 0xc01818, roughness: .4 }) }; return CM; }
  // fusionne les pièces d'une voiture qui partagent le même matériau (≈ 45 → 15 objets à dessiner)
  function mergeKids(par) {
    const buckets = new Map();
    par.children.forEach(ch => { if (!ch.isMesh || ch.children.length) return; let l = buckets.get(ch.material); if (!l) buckets.set(ch.material, l = []); l.push(ch); });
    for (const [mat, list] of buckets) {
      if (list.length < 2) continue;
      const geos = list.map(m => { m.updateMatrix(); let gg = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); gg.applyMatrix4(m.matrix); ["position", "normal", "uv"].forEach(n => { if (!gg.attributes[n]) gg.setAttribute(n, new THREE.Float32BufferAttribute(new Float32Array(gg.attributes.position.count * (n === "uv" ? 2 : 3)), n === "uv" ? 2 : 3)); }); Object.keys(gg.attributes).forEach(n => { if (!["position", "normal", "uv"].includes(n)) gg.deleteAttribute(n); }); return gg; });
      const merged = THREE.BufferGeometryUtils.mergeBufferGeometries(geos, false); if (!merged) continue;
      const mm = new THREE.Mesh(merged, mat); mm.castShadow = list.some(m => m.castShadow); mm.receiveShadow = true;
      list.forEach(m => par.remove(m)); par.add(mm);
    }
  }
  function makeCar(color, o) {
    o = o || {};
    const C = cmats(), type = o.police ? "sedan" : o.ambulance ? "van" : (o.type || pick(["sedan", "sedan", "hatch", "hatch", "van"])), P = PROFILES[type], G3 = carGeo(type);
    const g = new THREE.Group();
    const paint = o.burnt ? C.burnt : o.police || o.ambulance ? (carMatCache.white || (carMatCache.white = new THREE.MeshPhysicalMaterial({ color: 0xe8e8e8, metalness: .3, roughness: .35, clearcoat: 1, clearcoatRoughness: .08 }))) : (carMatCache[color] || (carMatCache[color] = new THREE.MeshPhysicalMaterial({ color, metalness: .55, roughness: .35, clearcoat: 1, clearcoatRoughness: .06 })));
    const add = (geo, mat, x, y, z, sh) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh !== false; m.receiveShadow = true; g.add(m); return m; };
    add(G3.lower, paint, 0, 0, 0); add(G3.glass, o.burnt ? C.burnt : C.glass, 0, 0, 0); add(G3.roof, paint, 0, 0, 0, false);
    add(new THREE.BoxGeometry(.16, .2, 1.76), o.burnt ? C.burnt : C.black, P.f, .38, 0, false); add(new THREE.BoxGeometry(.16, .2, 1.76), o.burnt ? C.burnt : C.black, P.r, .38, 0, false);
    add(new THREE.BoxGeometry(P.f - P.r - .4, .12, 1.8), o.burnt ? C.burnt : C.black, (P.f + P.r) / 2, .3, 0, false); // bas de caisse
    if (!o.burnt) { add(new THREE.BoxGeometry(.02, .11, .38), C.plate, P.f + .09, .4, 0, false); add(new THREE.BoxGeometry(.02, .11, .38), C.plate, P.r - .09, .42, 0, false); }
    const wheels = [];
    if (!o.bricks) [[P.wx, .82], [-P.wx, .82], [P.wx, -.82], [-P.wx, -.82]].forEach(([a, b]) => {
      const w = new THREE.Group(); w.position.set(a, .34, b); g.add(w);
      const WGe = wheelGeo(), flip = b > 0 ? 1 : -1;
      const t = new THREE.Mesh(WGe.tire, o.burnt ? C.burnt : C.tire); t.castShadow = true; w.add(t);
      const r = new THREE.Mesh(WGe.rim, o.burnt ? C.burnt : C.rim); r.scale.z = flip; w.add(r);
      const dc = new THREE.Mesh(WGe.disc, C.black); dc.scale.z = flip; w.add(dc);
      wheels.push(w);
    });
    else [[P.wx, .72], [-P.wx, .72], [P.wx, -.72], [-P.wx, -.72]].forEach(([a, b]) => add(new THREE.BoxGeometry(.4, .3, .25), C.brick || (C.brick = std({ color: 0x8a4a3a })), a, .15, b));
    // passages de roue sombres, intérieur visible, calandre, joints de portes, échappement
    [[P.wx, 1], [-P.wx, 1], [P.wx, -1], [-P.wx, -1]].forEach(([a, sd]) => { const ag = new THREE.CylinderGeometry(.43, .43, .34, 16, 1, true, -PI / 2, PI); ag.rotateX(-PI / 2); add(ag, C.arch, a, .34, sd * .72, false); });
    if (!o.burnt) {
      const fy = P.lower[4][1], gx = P.glass[0][0];
      add(new THREE.BoxGeometry(.5, .45, .5), C.seat, gx - .75, fy - .05, .38, false); add(new THREE.BoxGeometry(.5, .45, .5), C.seat, gx - .75, fy - .05, -.38, false);
      add(new THREE.BoxGeometry(.12, .55, .5), C.seat, gx - 1.02, fy + .2, .38, false); add(new THREE.BoxGeometry(.12, .55, .5), C.seat, gx - 1.02, fy + .2, -.38, false);
      add(new THREE.BoxGeometry(.35, .2, 1.4), C.seat, gx - .05, fy + .05, 0, false);
      const sw = new THREE.TorusGeometry(.17, .022, 6, 16); sw.rotateY(PI / 2); sw.rotateZ(.5); add(sw, C.black, gx - .35, fy + .2, .38, false);
      if (type !== "van") add(new THREE.BoxGeometry(.5, .4, 1.2), C.seat, gx - 1.75, fy, 0, false);
      add(new THREE.BoxGeometry(.04, .2, 1.0), C.grille, P.f + .06, .5, 0, false); add(new THREE.BoxGeometry(.03, .24, 1.06), C.chrome, P.f + .05, .5, 0, false);
      add(new THREE.BoxGeometry(.05, .1, .9), C.grille, P.f + .07, .32, 0, false);
      const dz = .925; [gx - .05, (gx + P.glass[3][0]) / 2 + .05].forEach(x => [-1, 1].forEach(sd => add(new THREE.BoxGeometry(.012, fy - .38, .01), C.grille, x, (fy + .38) / 2 + .02, sd * dz * .99, false)));
      add(new THREE.CylinderGeometry(.04, .04, .18, 8).rotateZ(PI / 2), C.chrome, P.r - .08, .3, .55, false);
    }
    let lights = null;
    if (!o.burnt) {
      const hl = std({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 0, metalness: .5, roughness: .1 }), tl = std({ color: 0x550000, emissive: 0xff1a1a, emissiveIntensity: 0 });
      [-.55, .55].forEach(z => { add(new THREE.BoxGeometry(.06, .13, .34), hl, P.f + .02, .63, z, false); add(new THREE.BoxGeometry(.07, .15, .36), C.lens, P.f + .04, .63, z, false); add(new THREE.BoxGeometry(.06, .13, .36), tl, P.r - .02, .66, z, false); add(new THREE.BoxGeometry(.05, .04, .28), hl, P.f + .02, .54, z * 1.02, false); });
      [-1, 1].forEach(sd => { add(new THREE.BoxGeometry(.12, .08, .14), paint, P.glass[0][0] - .05, P.lower[4][1] + .08, sd * .92, false); add(new THREE.BoxGeometry(.18, .025, .025), C.chrome, -.1, .7, sd * .84, false); add(new THREE.BoxGeometry(.18, .025, .025), C.chrome, .7, .7, sd * .84, false); });
      lights = { hl, tl };
    }
    let bar = null;
    if (o.police) {
      [-1, 1].forEach(sd => { add(new THREE.BoxGeometry(3.6, .16, .02), C.blue, 0, .6, sd * .845, false); const t = add(new THREE.PlaneGeometry(1.1, .22), std({ map: policeText(), transparent: true }), -.2, .78, sd * .852, false); t.rotation.y = sd > 0 ? 0 : PI; });
      const red = new THREE.MeshBasicMaterial({ color: 0x330000, toneMapped: false }), blue = new THREE.MeshBasicMaterial({ color: 0x000033, toneMapped: false });
      add(new THREE.BoxGeometry(.3, .1, 1.2), C.black, -.35, 1.48, 0, false);
      add(new THREE.BoxGeometry(.26, .1, .5), red, -.35, 1.56, .3, false); add(new THREE.BoxGeometry(.26, .1, .5), blue, -.35, 1.56, -.3, false);
      bar = { red, blue };
    }
    if (o.cargo) { const cb = add(new THREE.BoxGeometry(3.1, 2.1, 1.9), C.cargo || (C.cargo = std({ color: 0xf0f0f0, roughness: .6 })), -.75, 2.05, 0); cb.castShadow = true; }
    if (type === "sport") add(new THREE.BoxGeometry(.25, .05, 1.5), paint, P.r + .15, .95, 0, false);
    if (o.ambulance) { [-1, 1].forEach(sd => add(new THREE.BoxGeometry(4.2, .2, .02), C.red, 0, .7, sd * .845, false)); add(new THREE.BoxGeometry(.3, .12, 1.2), C.red, 0, 1.95, 0, false); }
    mergeKids(g); wheels.forEach(mergeKids);
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(P.f - P.r + .8, 2.6), blobMat()); blob.rotation.x = -PI / 2; blob.position.y = .035; g.add(blob);
    return { g, lights, bar, wheels, type };
  }
  let polT = null;
  function policeText() { if (!polT) polT = TX.tex(TX.canvas(256, 52, (g, w, h) => { g.fillStyle = "#1d3a8f"; g.font = "bold 40px Arial, sans-serif"; g.textAlign = "center"; g.fillText("POLICE", w / 2, 42); })); return polT; }

  return { makeChar: s => (window.PEOPLE && PEOPLE.ready ? PEOPLE.make(s) : makeChar(s)), randomSpec, animate: (ch, dt, sp, aim) => (ch.skinned ? PEOPLE.animate(ch, dt, sp, aim) : animate(ch, dt, sp, aim)), gunModel, makeCar };
})();
