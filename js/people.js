/* La Combine — personnages réalistes (modèles 3D riggés + animations de capture de mouvement).
   Hommes : avatar réaliste à tenue recolorable. Femmes : modèle réaliste. Police : tenue d'intervention.
   Si les modèles ne se chargent pas, le jeu garde les personnages procéduraux. */
window.PEOPLE = (function () {
  "use strict";
  const PI = Math.PI;
  const M = {}, CLIPS = {}, INFO = {}, GRAY = {}, MIC_VAR = [], HAIR = {};
  let ready = false;
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qp = new THREE.Quaternion();

  function load(url) { return new Promise((res, rej) => new THREE.GLTFLoader().load(url, res, undefined, rej)); }
  // version en niveaux de gris d'une texture de vêtement, pour pouvoir la teindre de n'importe quelle couleur
  function grayTex(t) {
    const img = t.image, c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
    const g = c.getContext("2d"); g.filter = "grayscale(1) brightness(1.55) contrast(1.15)"; g.drawImage(img, 0, 0);
    const out = new THREE.CanvasTexture(c); out.flipY = t.flipY; out.encoding = THREE.sRGBEncoding; out.wrapS = t.wrapS; out.wrapT = t.wrapT; return out;
  }
  function cleanClip(clip, strip) {
    const c = clip.clone(); c.tracks = c.tracks.filter(t => !/\.(position|scale)$/.test(t.name));
    if (strip) c.tracks.forEach(t => { t.name = t.name.replace(/^mixamorig/, ""); });
    return c;
  }
  function boneOf(scene, pre, n) { return scene.getObjectByName(pre + n); }
  // tourne le modèle pour qu'il regarde vers +z (sens utilisé par le jeu)
  function faceZ(scene, pre) {
    scene.rotation.set(0, 0, 0); scene.updateMatrixWorld(true);
    // l'orteil est devant le pied : ça donne le sens du regard
    const f = new THREE.Vector3();
    ["Left", "Right"].forEach(sd => { const ft = boneOf(scene, pre, sd + "Foot").getWorldPosition(new THREE.Vector3()), to = boneOf(scene, pre, sd + "ToeBase").getWorldPosition(new THREE.Vector3()); f.add(to.sub(ft)); });
    f.y = 0; f.normalize();
    scene.rotation.y = -Math.atan2(f.x, f.z); scene.updateMatrixWorld(true);
  }
  function restWorld(scene) { const m = {}; scene.traverse(o => { if (o.isBone) m[o.name] = o.getWorldQuaternion(new THREE.Quaternion()); }); return m; }
  // transfert d'animation entre squelettes différents, en espace monde (les deux squelettes au repos en T)
  function bake(src, srcPre, srcRest, tgt, tgtPre, tgtRest, clip) {
    const fps = 30, n = Math.max(2, Math.round(clip.duration * fps) + 1), mixer = new THREE.AnimationMixer(src), act = mixer.clipAction(clip); act.play();
    const tb = []; tgt.traverse(o => { if (o.isBone) tb.push(o); });
    const srcBones = {}; src.traverse(o => { if (o.isBone) srcBones[o.name] = o; });
    const data = tb.map(() => new Float32Array(n * 4)), times = new Float32Array(n), W = new Map(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qpar = new THREE.Quaternion();
    const restLocal = tb.map(b => b.quaternion.clone());
    for (let i = 0; i < n; i++) {
      const t = Math.min(clip.duration, i / fps); times[i] = t; mixer.setTime(t); src.updateMatrixWorld(true); W.clear();
      tb.forEach((b, j) => {
        const nm = b.name.slice(tgtPre.length), s = srcBones[srcPre + nm];
        if (b.parent && W.has(b.parent)) qpar.copy(W.get(b.parent)); else b.parent.getWorldQuaternion(qpar);
        let wq;
        if (s) { s.getWorldQuaternion(qa); wq = qa.multiply(qb.copy(srcRest[s.name]).invert()).multiply(tgtRest[b.name]).clone(); }
        else wq = qpar.clone().multiply(restLocal[j]);
        W.set(b, wq);
        const local = qpar.clone().invert().multiply(wq); local.toArray(data[j], i * 4);
      });
    }
    return new THREE.AnimationClip(clip.name, clip.duration, tb.map((b, j) => new THREE.QuaternionKeyframeTrack(b.name + ".quaternion", times, data[j])));
  }
  async function preload() {
    const [sol, mic, hom] = await Promise.all(["models/soldier.json", "models/michelle.json", "models/homme.json"].map(load));
    M.sol = sol; M.mic = mic; M.hom = hom;
    [[sol, "mixamorig"], [mic, "mixamorig"], [hom, ""]].forEach(([gl, pre]) => { gl.scene.updateMatrixWorld(true); faceZ(gl.scene, pre); });
    const rs = restWorld(sol.scene), rm = restWorld(mic.scene), rh = restWorld(hom.scene);
    const src = sol.animations, pick = n => src.find(a => a.name === n);
    CLIPS.sol = { idle: cleanClip(pick("Idle")), walk: cleanClip(pick("Walk")), run: cleanClip(pick("Run")) };
    CLIPS.mic = {}; CLIPS.hom = {};
    ["idle", "walk", "run"].forEach(k => { CLIPS.mic[k] = bake(sol.scene, "mixamorig", rs, mic.scene, "mixamorig", rm, CLIPS.sol[k]); CLIPS.hom[k] = bake(sol.scene, "mixamorig", rs, hom.scene, "", rh, CLIPS.sol[k]); });
    [["sol", sol, "mixamorig"], ["mic", mic, "mixamorig"], ["hom", hom, ""]].forEach(([k, gl, pre]) => {
      gl.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.material) { o.material.envMapIntensity = .6; } } });
      gl.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gl.scene), h = box.max.y - box.min.y;
      INFO[k] = { h: h > .5 ? h : 1.8, pre, fam: k };
    });
    hom.scene.traverse(o => { if (o.isMesh && /Outfit/.test(o.material.name) && o.material.map && !GRAY[o.material.name]) GRAY[o.material.name] = grayTex(o.material.map); });
    buildFemaleVariants(mic);
    buildHair(hom);
    ready = true;
  }
  /* ---------- femmes : 10 tenues et 4 teints générés à partir de la texture d'origine ---------- */
  function hsv(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx]; }
  function buildFemaleVariants(mic) {
    let base = null; mic.scene.traverse(o => { if (o.isMesh && o.material.map && !base) base = o.material.map; });
    if (!base) return;
    const img = base.image, W = img.width, Hh = img.height, c0 = document.createElement("canvas"); c0.width = W; c0.height = Hh;
    const g0 = c0.getContext("2d"); g0.drawImage(img, 0, 0); const src = g0.getImageData(0, 0, W, Hh).data;
    const cls = new Uint8Array(W * Hh); // 0 garder, 1 pantalon, 2 accent, 3 peau, 4 haut gris
    for (let i = 0, k = 0; i < src.length; i += 4, k++) {
      const [h, s, v] = hsv(src[i] / 255, src[i + 1] / 255, src[i + 2] / 255);
      if (h >= 38 && h <= 70 && s > .35 && v > .45) cls[k] = 1;
      else if ((h < 8 || h > 335) && s > .72 && v > .4) cls[k] = 2;
      else if (h >= 4 && h <= 40 && s > .22 && s < .8 && v > .12 && v < .85) cls[k] = 3;
      else if (s < .12 && v > .3 && v < .84) cls[k] = 4;
    }
    const SK = ["#f1cfb4", "#d9a582", "#b07a55", "#7a4b30", "#5a3522"], PA = ["#1f2a44", "#2a2a2a", "#d8d0c0", "#6a1f2b", "#3a4a2a", "#4a6a9a", "#c9b27a", "#8a8a8a", "#e8c21a", "#b03a5a"], TO = ["#e8e4dc", "#1a1a1a", "#7a2230", "#2b5a8a", "#c06a2a", "#3a6a4a", "#d8a0b0", "#5a4636", "#f2f2f2", "#2a2f3a"], AC = ["#1a1a1a", "#b01020", "#c9b27a", "#2b5a8a", "#6a2a6a", "#e8e4dc"];
    for (let vi = 0; vi < 10; vi++) {
      const cols = [null, new THREE.Color(PA[vi]), new THREE.Color(AC[vi % AC.length]), new THREE.Color(SK[vi % SK.length]), new THREE.Color(TO[vi])], ref = [0, .85, .7, .3, .6];
      const c = document.createElement("canvas"); c.width = W; c.height = Hh; const g = c.getContext("2d"), out = g.createImageData(W, Hh), d = out.data;
      for (let i = 0, k = 0; i < src.length; i += 4, k++) {
        const t = cls[k]; if (!t) { d[i] = src[i]; d[i + 1] = src[i + 1]; d[i + 2] = src[i + 2]; d[i + 3] = 255; continue; }
        const v = Math.max(src[i], src[i + 1], src[i + 2]) / 255, f = Math.min(1.35, v / ref[t]), cc = cols[t];
        d[i] = Math.min(255, cc.r * 255 * f); d[i + 1] = Math.min(255, cc.g * 255 * f); d[i + 2] = Math.min(255, cc.b * 255 * f); d[i + 3] = 255;
      }
      g.putImageData(out, 0, 0);
      const tx = new THREE.CanvasTexture(c); tx.flipY = base.flipY; tx.encoding = THREE.sRGBEncoding; tx.wrapS = base.wrapS; tx.wrapT = base.wrapT; MIC_VAR.push(tx);
    }
  }
  /* ---------- hommes : coiffures posées sur l'os de la tête ---------- */
  function buildHair(hom) {
    let headMesh = null; hom.scene.traverse(o => { if (o.isMesh && /Head/.test(o.name) && !headMesh) headMesh = o; });
    const bone = hom.scene.getObjectByName("Head"); if (!headMesh || !bone) return;
    hom.scene.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(headMesh), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
    const inv = bone.matrixWorld.clone().invert(), r = Math.max(sz.x, sz.z) / 2;
    const mk = (geo, sx, sy, sz2, dy, dz) => { geo.scale(sx, sy, sz2); geo.translate(c.x, bb.max.y - r * .55 + (dy || 0), c.z + (dz || 0)); geo.applyMatrix4(inv); return geo; };
    const cap = (k, th) => new THREE.SphereGeometry(r * k, 20, 12, 0, PI * 2, 0, PI * th);
    HAIR.short = mk(cap(1.07, .5), 1, 1, 1.08, 0, -r * .05);
    HAIR.buzz = mk(cap(1.03, .45), 1, .95, 1.05, 0, -r * .04);
    const afro = new THREE.IcosahedronGeometry(r * 1.45, 2); const pa = afro.attributes.position; for (let i = 0; i < pa.count; i++) { const f = 1 + (Math.sin(pa.getX(i) * 90) * Math.cos(pa.getZ(i) * 85)) * .06; pa.setXYZ(i, pa.getX(i) * f, pa.getY(i) * f, pa.getZ(i) * f); } afro.computeVertexNormals();
    HAIR.afro = mk(afro, 1, .9, 1, r * .15, -r * .1);
    const slick = cap(1.08, .55); HAIR.slick = mk(slick, 1, 1.05, 1.2, 0, -r * .15);
    const curly = new THREE.IcosahedronGeometry(r * 1.12, 2); const pc = curly.attributes.position; for (let i = 0; i < pc.count; i++) { if (pc.getY(i) < -r * .1) pc.setY(i, -r * .1); const f = 1 + Math.sin(pc.getX(i) * 140 + pc.getZ(i) * 120) * .05; pc.setXYZ(i, pc.getX(i) * f, pc.getY(i) * f, pc.getZ(i) * f); } curly.computeVertexNormals();
    HAIR.curly = mk(curly, 1, .85, 1.05, r * .05, -r * .06);
  }
  const hairMats = {}; const hairMat = c => hairMats[c] || (hairMats[c] = new THREE.MeshStandardMaterial({ color: c, roughness: .85 }));
  function tintFrom(hex, ref) { const c = new THREE.Color(hex), r = new THREE.Color(ref); return new THREE.Color(Math.min(1, c.r / r.r), Math.min(1, c.g / r.g), Math.min(1, c.b / r.b)); }

  function make(spec) {
    const key = spec.kind === "police" ? "sol" : spec.fem ? "mic" : "hom", I = INFO[key], base = M[key];
    const model = THREE.SkeletonUtils.clone(base.scene);
    // matériaux propres à chaque personnage (pour les teintes)
    model.traverse(o => {
      if (!o.isMesh) return; o.material = o.material.clone();
      const n = o.material.name;
      if (key === "hom") {
        if (/Outfit_Top/.test(n)) { o.material.map = GRAY[n] || o.material.map; o.material.color.set(spec.top); }
        else if (/Outfit_Bottom/.test(n)) { o.material.map = GRAY[n] || o.material.map; o.material.color.set(spec.pants); }
        else if (/Footwear/.test(n)) { o.material.map = GRAY[n] || o.material.map; o.material.color.set(spec.shoes); }
        else if (/Skin|Body/.test(n)) o.material.color.copy(tintFrom(spec.skin, "#e9c4a6"));
        else if (/Beard/.test(n)) { o.visible = spec.beard > 0; o.material.color.set(spec.hairC); }
        else if (/Headwear/.test(n)) { o.visible = ["cap", "beanie", "hood", "kepi"].includes(spec.hair); o.material.color.set(spec.hair === "cap" ? spec.top2 : "#ffffff"); }
      } else if (key === "sol") { o.material.color.set(0x8fa0d0); }
      else if (key === "mic" && MIC_VAR.length) { o.material.map = MIC_VAR[(spec.seed || Math.floor(Math.random() * 1e6)) % MIC_VAR.length]; }
    });
    if (key === "hom") {
      const hasHat = ["cap", "beanie", "hood", "kepi"].includes(spec.hair), style = hasHat || spec.hair === "bald" ? null : ({ short: "short", buzz: "buzz", afro: "afro", curly: "curly", long: "slick", bun: "slick", pony: "slick" })[spec.hair] || "short";
      const hb = model.getObjectByName("Head");
      if (style && HAIR[style] && hb) { const hm = new THREE.Mesh(HAIR[style], hairMat(spec.hairC || "#1a1410")); hm.castShadow = true; hb.add(hm); }
      const g = Math.min(1.16, Math.max(.94, spec.girth || 1)), s2 = model.getObjectByName("Spine2"), nk = model.getObjectByName("Neck");
      if (s2 && nk && g !== 1) { s2.scale.set(g, 1, g); nk.scale.set(1 / g, 1, 1 / g); ["LeftShoulder", "RightShoulder"].forEach(n => { const b = model.getObjectByName(n); if (b) b.scale.set(1 / g, 1, 1 / g); }); }
    }
    const lod = []; model.traverse(o => { if (o.isMesh && /Eye|Teeth/.test(o.name)) lod.push(o); });
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const sc = spec.height / I.h; body.scale.setScalar(sc); body.add(model);
    const B = n => model.getObjectByName(I.pre + n);
    const bones = { rArm: B("RightArm"), rFore: B("RightForeArm"), rHand: B("RightHand"), lArm: B("LeftArm"), lFore: B("LeftForeArm"), lHand: B("LeftHand"), spine: B("Spine1") };
    const mixer = new THREE.AnimationMixer(model), C = CLIPS[I.fam];
    const actions = { idle: mixer.clipAction(C.idle), walk: mixer.clipAction(C.walk), run: mixer.clipAction(C.run) };
    Object.values(actions).forEach(a => { a.play(); a.setEffectiveWeight(0); a.time = Math.random() * a.getClip().duration; });
    actions.idle.setEffectiveWeight(1);
    root.updateMatrixWorld(true);
    const sock = new THREE.Group(); bones.rHand.add(sock);
    const ws = bones.rHand.getWorldScale(v1).x; sock.scale.setScalar(1 / ws);
    sock.rotation.set(PI, 0, 0); sock.userData.skinSock = true;
    return { root, body, model, hand: sock, k: spec.height / 1.8, phase: 0, fall: 0, handsUp: 0, mixer, actions, bones, w: { idle: 1, walk: 0, run: 0 }, skinned: true, key, lod, far: 0, acc: 0 };
  }

  // oriente un os pour que son segment (os -> os enfant) pointe dans une direction du monde
  function point(b, c, dir, amt) {
    if (!b || !c) return;
    b.getWorldPosition(v1); c.getWorldPosition(v2); v2.sub(v1).normalize();
    q1.setFromUnitVectors(v2, dir); if (amt < 1) q1.slerp(q2.identity(), 1 - amt);
    b.getWorldQuaternion(q2); q2.premultiply(q1); b.parent.getWorldQuaternion(qp); b.quaternion.copy(qp.invert().multiply(q2)); b.updateMatrixWorld(true);
  }
  const fwd = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), tmp = new THREE.Vector3();
  function animate(ch, dt, speed, aim) {
    if (ch.fall > 0) { ch.fall = Math.min(1, ch.fall + dt * 2.5); ch.body.rotation.x = -PI / 2 * ch.fall; ch.body.position.y = .12 * ch.fall; if (ch.fall < 1) ch.mixer.update(dt * .3); return; }
    if (!ch.root.visible) return;
    const farNow = ch.far > 22; if (farNow !== ch.wasFar) { ch.wasFar = farNow; ch.lod.forEach(m => m.visible = !farNow); }
    if (ch.far > 45) { ch.acc += dt; if (ch.acc < .1) return; dt = ch.acc; } ch.acc = 0;
    const tw = speed < .2 ? "idle" : speed < 2.7 ? "walk" : "run";
    ["idle", "walk", "run"].forEach(n => { ch.w[n] += ((n === tw ? 1 : 0) - ch.w[n]) * Math.min(1, dt * 8); ch.actions[n].setEffectiveWeight(ch.w[n]); });
    ch.actions.walk.timeScale = Math.max(.6, Math.min(1.6, speed / 1.45)); ch.actions.run.timeScale = Math.max(.75, Math.min(1.35, speed / 4.6));
    ch.mixer.update(dt);
    if (!ch.handsUp && !aim) return;
    ch.root.updateMatrixWorld(true);
    const yaw = ch.root.rotation.y; fwd.set(Math.sin(yaw), 0, Math.cos(yaw)); side.set(Math.cos(yaw), 0, -Math.sin(yaw));
    const b = ch.bones;
    if (ch.handsUp) {
      point(b.rArm, b.rFore, tmp.copy(side).multiplyScalar(-.35).add(up.set(0, .55, 0)).add(fwd.clone().multiplyScalar(.1)).normalize(), 1); point(b.rFore, b.rHand, up.set(0, 1, 0), 1);
      point(b.lArm, b.lFore, tmp.copy(side).multiplyScalar(.35).add(up.set(0, .55, 0)).add(fwd.clone().multiplyScalar(.1)).normalize(), 1); point(b.lFore, b.lHand, up.set(0, 1, 0), 1);
    } else {
      point(b.rArm, b.rFore, tmp.copy(fwd).add(up.set(0, .08, 0)).normalize(), 1); point(b.rFore, b.rHand, tmp.copy(fwd).add(up.set(0, .08, 0)).normalize(), 1);
      point(b.lArm, b.lFore, tmp.copy(fwd).add(side.clone().multiplyScalar(-.45)).add(up.set(0, -.05, 0)).normalize(), 1); point(b.lFore, b.lHand, tmp.copy(fwd).add(side.clone().multiplyScalar(-.8)).normalize(), 1);
    }
  }
  return { preload, make, animate, get ready() { return ready; } };
})();
