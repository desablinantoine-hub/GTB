/* La Combine — moteur, joueur, armes, PNJ, police, gangs, missions, interface. */
{
"use strict";
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => Math.round(n).toLocaleString("fr-FR") + " €";
const PI = Math.PI;
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

/* =====================================================================
   ÉTAT DU JEU
   ===================================================================== */
const DAYS = 7, SEC_PER_HOUR = 30;
const G = {
  started: false, over: false, t: 8, day: 1, cash: 150, bank: 0, rep: 0, heat: 0, standing: 0, seen: {}, sold: {}, luxe: 0,
  offers: [], active: [], msgs: [], upgrades: {}, unpaid: 0, grudge: false, alliance: 0,
  yanis: { cash: 150, jail: 0 }, history: [], lastHour: 8, mission: null
};
const POOL = [
  { k: "legal", t: "Livraisons à vélo ce soir", d: "Récupère les commandes au Kebab 2000 et livre-les à 3 adresses avant la fin du service.", mise: 0, g: [70, 110], h: 5, p: 1, ann: "Aucun", m: "delivery" },
  { k: "legal", t: "Revendre un lot de fringues vintage", d: "Un voisin vide sa cave. Tu achètes le lot et tu revends en ligne.", mise: 40, g: [70, 130], h: 24, p: .75, ann: "Faible" },
  { k: "legal", t: "Saisie comptable pour un artisan", d: "Un plombier a trois mois de factures en vrac dans un sac.", mise: 0, g: [80, 150], h: 6, p: .9, ann: "Aucun", std: 1 },
  { k: "legal", t: "Flipper une console d'occasion", d: "Achetée en panne, réparée, revendue. Si la carte mère tient.", mise: 120, g: [180, 270], h: 36, p: .7, ann: "Moyen" },
  { k: "legal", t: "Stand de street-food au marché", d: "Location du stand et matière première pour un week-end.", mise: 400, g: [600, 950], h: 48, p: .72, ann: "Moyen", std: 2 },
  { k: "legal", t: "Mission freelance : bilan d'une SCI", d: "Un client sérieux, mais il faut un vrai ordinateur.", mise: 0, g: [320, 480], h: 12, p: .92, ann: "Aucun", std: 3 },
  { k: "invest", t: "Prêter 100 € à un pote", d: "Il jure de te rendre 130 € dans trois jours.", mise: 100, g: [125, 135], h: 48, p: .6, ann: "« Tkt frérot »" },
  { k: "invest", t: "Actions d'une start-up quantique", d: "Très volatil. Peut tripler… ou s'effondrer.", mise: 250, g: [0, 750], h: 48, p: 1, ann: "Élevé" },
  { k: "invest", t: "Racheter le stock d'un bar qui ferme", d: "Tu revends les bouteilles et le matériel pièce par pièce.", mise: 900, g: [1300, 1900], h: 72, p: .75, ann: "Moyen", std: 2 },
  { k: "gris", t: "Chantier au black", d: "Va au chantier et bosse une demi-journée. Payé en liquide, pas de casque.", mise: 0, g: [110, 170], h: 8, p: 1, ann: "Faible", m: "work" },
  { k: "gris", t: "Sous-louer ton studio en douce", d: "Tu dors chez un pote, des touristes dorment dans ton taudis.", mise: 0, g: [150, 230], h: 48, p: .85, pol: .15, heat: 6, ann: "Faible" },
  { k: "gris", t: "Revente de billets au marché noir", d: "Le concert est complet, la demande explose.", mise: 150, g: [260, 420], h: 24, p: .8, pol: .12, heat: 6, ann: "Faible" },
  { k: "illegal", t: "Faire la mule", d: "Récupère un sac fermé et livre-le. Ne pose pas de questions.", mise: 0, g: [280, 450], h: 8, p: 1, heat: 15, rep: 6, ann: "« Tranquille »", m: "mule" },
  { k: "illegal", t: "Écouler de la marchandise volée", d: "Des téléphones « tombés du camion ». Récupère-les et apporte-les au receleur de la casse.", mise: 100, g: [300, 480], h: 10, p: 1, heat: 12, rep: 5, ann: "Moyen", m: "fence" },
  { k: "illegal", t: "Récupérer une dette pour un caïd", d: "Un type doit de l'argent. Va le voir, convaincs-le, rapporte l'argent au Kebab 2000.", mise: 0, g: [320, 520], h: 8, p: 1, heat: 10, rep: 10, ann: "Moyen", m: "debt" },
  { k: "illegal", t: "Tenir un point de deal", d: "Vendre de la drogue une nuit. Ça rapporte vite, ça attire tout le monde : clients, flics, concurrents.", mise: 200, g: [0, 0], h: 10, p: 1, heat: 22, rep: 10, ann: "Élevé", minRep: 10, m: "deal" },
  { k: "illegal", t: "Intermédiaire sur un trafic d'armes", d: "Récupère une caisse sur les docks des Corsaires et apporte-la à la casse. Gros billets, gros ennuis.", mise: 0, g: [2600, 4200], h: 10, p: 1, heat: 35, rep: 15, ann: "Très élevé", minRep: 30, m: "arms" },
  { k: "illegal", t: "Voler une voiture sur commande", d: "Un client veut un modèle précis garé dans le quartier. Vole-le et livre-le à la casse auto, sans trop l'abîmer.", mise: 0, g: [700, 1100], h: 8, p: 1, heat: 12, rep: 8, ann: "Moyen", m: "carjack" },
  { k: "legal", t: "Coursier pour un cabinet d'affaires", d: "Récupère des plis au pied des tours et livre-les dans le quartier d'affaires et aux Hauts. Mieux vaut avoir un véhicule.", mise: 0, g: [150, 240], h: 6, p: 1, ann: "Aucun", m: "courier" },
  { k: "illegal", t: "Livrer un client VIP aux Hauts", d: "Un client friqué des Hauts veut sa commande. Récupère-la au hangar abandonné de la zone industrielle et livre-le. Là-haut, la police répond vite.", mise: 0, g: [600, 950], h: 8, p: 1, heat: 14, rep: 7, ann: "Élevé", minRep: 5, m: "vip" },
  { k: "illegal", t: "Cambrioler la villa des Roche", d: "Les Roche sont au ski. Fouille la villa des Hauts, puis revends le butin au Garage du Port.", mise: 0, g: [1800, 3000], h: 10, p: 1, heat: 25, rep: 12, ann: "Élevé", minRep: 15, m: "burglary" },
  { k: "illegal", t: "Détourner un camion de marchandises", d: "Un camion plein attend dans la zone industrielle. Vole-le et amène-le à la casse des Lilas.", mise: 0, g: [1300, 2100], h: 8, p: 1, heat: 18, rep: 10, ann: "Moyen", minRep: 10, m: "convoy" },
  { k: "scam", t: "Formation trading « Rentier en 30 jours »", d: "Un influenceur promet 3 000 €/mois. Accès VIP à la méthode.", mise: 300, g: [0, 40], h: 24, p: .03, ann: "Garanti" },
  { k: "scam", t: "PumpCoin : x10 assuré", d: "Une crypto « que les banques veulent cacher ».", mise: 150, g: [700, 1500], h: 24, p: .08, ann: "Sûr à 100 %" },
  { k: "scam", t: "Rejoins notre réseau de vente", d: "Achète ton kit de démarrage, recrute 5 amis, deviens libre.", mise: 250, g: [0, 120], h: 48, p: .12, ann: "Faible" },
  { k: "scam", t: "Héritage d'un oncle au Canada", d: "Un notaire te réclame 90 € de frais de dossier pour débloquer 48 000 €.", mise: 90, g: [0, 0], h: 24, p: 0, ann: "Aucun" }
];
const KLABEL = { legal: "Légal", gris: "Zone grise", illegal: "Illégal", invest: "Placement", scam: "Légal" };
const UPGRADES = [
  { id: "bulb", n: "Ampoule neuve", d: "Fini le clignotement.", c: 30 },
  { id: "leak", n: "Réparer la fuite du plafond", d: "Adieu le seau.", c: 140 },
  { id: "paint", n: "Repeindre et nettoyer", d: "Le studio redevient vivable.", c: 220 },
  { id: "bed", n: "Un vrai lit", d: "Mieux dormir, mieux négocier.", c: 320 },
  { id: "plant", n: "Plante et tapis", d: "Un peu de vie.", c: 90 },
  { id: "pc", n: "Ordinateur correct", d: "Débloque les missions freelance.", c: 650 },
  { id: "move", n: "Déménager dans un T2", d: "Fin du chapitre 1. La ville t'attend.", c: 6000 }
];
const WEAPONS = {
  fists:   { n: "Poings", melee: true, dmg: 14, range: 1.9, rate: .45, key: 1 },
  knife:   { n: "Couteau", melee: true, dmg: 42, range: 1.7, rate: .4, key: 2, price: 35 },
  bat:     { n: "Batte", melee: true, dmg: 34, range: 2.3, rate: .65, key: 3, price: 60 },
  pistol:  { n: "Pistolet 9 mm", dmg: 26, rate: .26, mag: 12, spread: .012, key: 4, price: 450, ammoPack: 24, ammoPrice: 35, loud: 45, driveby: true },
  smg:     { n: "Pistolet-mitrailleur", dmg: 17, rate: .085, mag: 30, spread: .03, auto: true, key: 5, price: 1500, ammoPack: 60, ammoPrice: 70, loud: 55, rep: 15, driveby: true },
  shotgun: { n: "Fusil à pompe", dmg: 13, pellets: 8, rate: .85, mag: 6, spread: .075, key: 6, price: 1100, ammoPack: 12, ammoPrice: 45, loud: 60, rep: 8 },
  rifle:   { n: "Fusil d'assaut", dmg: 31, rate: .11, mag: 30, spread: .015, auto: true, key: 7, price: 2800, ammoPack: 60, ammoPrice: 95, loud: 70, rep: 30 }
};

/* =====================================================================
   RENDU
   ===================================================================== */
const cv = $("gl");
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
let HIGH = true; try { HIGH = localStorage.getItem("combine-q") !== "low"; } catch (_) {}
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x1a1b2e, .004);
const cam = new THREE.PerspectiveCamera(72, 1, .1, 3000); cam.rotation.order = "YXZ"; scene.add(cam);

const skyU = { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, bottom: { value: new THREE.Color(0x0a0a0c) }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
  fragmentShader: "uniform vec3 top, horizon, bottom, sunDir, sunCol; varying vec3 vD; void main(){ float h = vD.y; vec3 c = h > 0. ? mix(horizon, top, pow(h, .55)) : mix(horizon, bottom, min(1., -h*5.)); float s = max(dot(vD, sunDir), 0.); c += sunCol * (pow(s, 900.) * 6. + pow(s, 12.) * .35); gl_FragColor = vec4(c, 1.); }"
}));
sky.renderOrder = -1; scene.add(sky);
const starGeo = new THREE.BufferGeometry(), sp = [];
for (let i = 0; i < 1600; i++) { const a = Math.random() * PI * 2, y = Math.random() * .9 + .08, r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 1400, y * 1400, Math.sin(a) * r * 1400); }
starGeo.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
scene.add(stars);
const hemi = new THREE.HemisphereLight(0xbfd4ff, 0x3a3226, .5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 400 });
scene.add(sun); scene.add(sun.target);
const lampPool = []; for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffb36b, 0, 22, 2); scene.add(l); lampPool.push(l); }

const ZONES = { studio: WORLD.buildInterior(), lilas: WORLD.buildDistrict() };
ZONES.studio.indoor = true;
["epicerie", "kebab", "armurerie", "bar", "tabac", "pharmacie", "bijouterie", "banque"].forEach((k, i) => ZONES[k] = WORLD.buildShop(k, i));
Object.values(ZONES).forEach(z => { scene.add(z.group); buildGrid(z); });
let zone = ZONES.studio;
const D = ZONES.lilas;

const composer = new THREE.EffectComposer(R);
composer.addPass(new THREE.RenderPass(scene, cam));
const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), .75, .55, .8); composer.addPass(bloom);
const grade = new THREE.ShaderPass({
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, night: { value: 0 }, hurt: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
  fragmentShader: [
    "uniform sampler2D tDiffuse; uniform float time, night, hurt; varying vec2 vUv;",
    "void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;",
    " float l = dot(c, vec3(.299,.587,.114));",
    " c = mix(c, c * vec3(.9, 1.0, 1.1), (1. - l) * (.3 + night * .25));",
    " c = mix(c, c * vec3(1.08, 1.0, .9), l * .3);",
    " c = max((c - .18) * 1.08 + .18, 0.);",
    " c = mix(c, vec3(l), hurt * .7);",
    " c = pow(c, vec3(1. / 2.2));",
    " float v = smoothstep(.9, .28, length((vUv - .5) * vec2(1.15, 1.)));",
    " c *= mix(.55, 1., v);",
    " float n = fract(sin(dot(vUv * 913.7 + time, vec2(12.9898, 78.233))) * 43758.5453);",
    " c += (n - .5) * .03; gl_FragColor = vec4(c, 1.); }"
  ].join("\n")
});
grade.renderToScreen = true; composer.addPass(grade);
let resScale = 1, ftAvg = 1 / 60, resT = 3;
function applyQuality() { R.setPixelRatio(Math.min(devicePixelRatio, 1) * (HIGH ? 1 : .8) * resScale); sun.castShadow = HIGH; bloom.strength = .75; bloom.enabled = HIGH; resize(); }
function resize() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); composer.setPixelRatio(R.getPixelRatio()); composer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener("resize", resize);

/* --- ambiance --- */
const C = h => new THREE.Color(h).convertSRGBToLinear();
const pmrem = new THREE.PMREMGenerator(R);
function makeEnv(top, hor, bot, lights) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { top: { value: C(top) }, hor: { value: C(hor) }, bot: { value: C(bot) } },
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "uniform vec3 top, hor, bot; varying vec3 vD; void main(){ float h = vD.y; vec3 c = h > 0. ? mix(hor, top, pow(h,.6)) : mix(hor, bot, min(1., -h*4.)); gl_FragColor = vec4(c, 1.); }" })));
  lights.forEach(([x, y, z, col, r, k]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) })); b.position.set(x, y, z); s.add(b); });
  return pmrem.fromScene(s, .02).texture;
}
const nl = []; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28; nl.push([Math.cos(a) * 45, rnd(1, 9), Math.sin(a) * 45, Math.random() < .7 ? 0xffb36b : 0x9cc4ff, rnd(.8, 2), 1.6]); }
const envDay = makeEnv(0x4f7fb8, 0xcfdde6, 0x55504a, [[30, 35, 12, 0xfff0d8, 5, 8]]), envNight = makeEnv(0x04060c, 0x221d30, 0x0b0a0a, nl);
const cloudM = new THREE.SpriteMaterial({ map: TX.smoke(), transparent: true, depthWrite: false, opacity: .45, fog: false });
const clouds = []; for (let i = 0; i < 16; i++) { const c = new THREE.Sprite(cloudM.clone()); const a = Math.random() * 6.28, r = rnd(300, 700); c.position.set(Math.cos(a) * r, rnd(160, 260), Math.sin(a) * r); c.scale.set(rnd(260, 420), rnd(90, 140), 1); scene.add(c); clouds.push(c); }
const SKY = { day: { top: C(0x3d6fa8), hor: C(0xbcd2e0), sun: C(0xfff0d8) }, dusk: { top: C(0x2b3266), hor: C(0xe58a52), sun: C(0xff9a50) }, night: { top: C(0x03050c), hor: C(0x1d1a2c), sun: C(0x000000) } };
const WX = { amt: 0, flash: 0 };
const env = { night: 0 }, lightDir = new THREE.Vector3(), tC = new THREE.Color(), tC2 = new THREE.Color();
function updateEnv() {
  const a = (G.t - 6.5) / 14 * PI, elev = Math.sin(a);
  const n = clamp((.12 - elev) / .25, 0, 1), dusk = clamp(1 - Math.abs(elev - .05) / .25, 0, 1), az = Math.cos(a);
  env.night = n;
  if (n < 1) lightDir.set(az, Math.max(elev, .08), .35).normalize(); else lightDir.set(-az * .5, .6, -.4).normalize();
  tC.copy(SKY.day.top).lerp(SKY.dusk.top, dusk).lerp(SKY.night.top, n); skyU.top.value.copy(tC);
  tC2.copy(SKY.day.hor).lerp(SKY.dusk.hor, dusk).lerp(SKY.night.hor, n); skyU.horizon.value.copy(tC2);
  skyU.sunCol.value.copy(SKY.day.sun).lerp(SKY.dusk.sun, dusk).multiplyScalar(1 - n); skyU.sunDir.value.set(az, elev, .35).normalize();
  const r = WX.amt; if (r > 0) { tC.lerp(tC2.set(0x3a4048).convertSRGBToLinear(), r * .7 * (1 - n)); skyU.top.value.lerp(C(0x4a525c), r * .75 * (1 - n)); skyU.horizon.value.lerp(C(0x7a828a), r * .7 * (1 - n)); skyU.sunCol.value.multiplyScalar(1 - r); tC2.copy(skyU.horizon.value); }
  stars.material.opacity = n * .9 * (1 - r); scene.fog.color.copy(tC2); scene.fog.density = .0032 + n * .0012 + r * .006;
  const out = !zone.indoor;
  sun.color.set(n > .5 ? 0x7f95c8 : 0xffffff).lerp(tC.set(0xffa060), dusk * (1 - n));
  sun.intensity = out ? (n > .5 ? .35 : 2.4 * (1 - n * .8)) * (1 - r * .75) : 0;
  hemi.intensity = out ? .3 - n * .24 + r * .1 + WX.flash * 3 : 0; hemi.color.copy(tC2).lerp(tC.set(0xbfd4ff), .5); hemi.groundColor.set(n > .5 ? 0x1a1612 : 0x4a3f30);
  scene.environment = out ? (n > .5 ? envNight : envDay) : null;
  clouds.forEach(c => c.material.opacity = (1 - n) * .45);
  R.toneMappingExposure = out ? 1 + n * .35 : 1.05; grade.uniforms.night.value = n;
}

/* =====================================================================
   COLLISIONS (grille spatiale)
   ===================================================================== */
function buildGrid(z) {
  const S = 20, g = new Map();
  z.blocks.forEach(b => { for (let cx = Math.floor((b[0] - .6) / S); cx <= Math.floor((b[1] + .6) / S); cx++) for (let cz = Math.floor((b[2] - .6) / S); cz <= Math.floor((b[3] + .6) / S); cz++) { const k = cx * 1000 + cz; let l = g.get(k); if (!l) g.set(k, l = []); l.push(b); } });
  z.grid = g; z.gs = S;
}
function cell(z, lx, lz) { return z.grid.get(Math.floor(lx / z.gs) * 1000 + Math.floor(lz / z.gs)) || []; }
function free(x, zz, y, r, Z) {
  Z = Z || zone; r = r || .3; y = y || 0;
  const lx = x - Z.ox, lz = zz - Z.oz, b = Z.bounds;
  if (lx < b[0] || lx > b[1] || lz < b[2] || lz > b[3]) return false;
  for (const k of cell(Z, lx, lz)) { const h = k[4] === undefined ? 99 : k[4]; if (y < h - .05 && lx > k[0] - r && lx < k[1] + r && lz > k[2] - r && lz < k[3] + r) return false; }
  return true;
}
/* --- réseau routier de la ville (rues nord-sud XL, est-ouest ZL, avec leur étendue) --- */
const RD = D.roadLines;
const linesAlong = axis => axis === "x" ? RD.ZL : RD.XL;             // une voiture qui roule selon x est sur une rue est-ouest
const lineObj = (axis, L) => linesAlong(axis).find(l => l.L === L);
const crossLines = (axis, L) => { const ln = lineObj(axis, L); return ln ? RD.crossOf(ln, axis === "x" ? RD.XL : RD.ZL) : []; };
function canGo(axis, L, pos, dir) { const ln = lineObj(axis, L); return !!ln && (dir > 0 ? ln.b - pos > 6 : pos - ln.a > 6); }
function onRoad(x, z) {
  for (const l of RD.ZL) if (Math.abs(z - l.L) < RD.hwZ(l.L) && x >= l.a && x <= l.b) return true;
  for (const l of RD.XL) if (Math.abs(x - l.L) < RD.hwX(l.L) && z >= l.a && z <= l.b) return true;
  return false;
}
function sidewalkAt(x, z) {
  if (zone !== D) return 0;
  for (const l of RD.ZL) { const d = Math.abs(z - l.L), h = RD.hwZ(l.L); if (d >= h && d <= h + 3 && x >= l.a - 3 && x <= l.b + 3) return onRoad(x, z) ? 0 : .15; }
  for (const l of RD.XL) { const d = Math.abs(x - l.L), h = RD.hwX(l.L); if (d >= h && d <= h + 3 && z >= l.a - 3 && z <= l.b + 3) return onRoad(x, z) ? 0 : .15; }
  return 0;
}
const districtOf = (x, z) => D.districtAt(x, z) || D.districts[3];
function districtName() { return districtOf(P.x, P.z).name; }
function groundAt(x, z, y) {
  let g = sidewalkAt(x, z);
  const lx = x - zone.ox, lz = z - zone.oz;
  for (const k of cell(zone, lx, lz)) { const h = k[4] === undefined ? 99 : k[4]; if (h < 5 && h <= y + .45 && lx > k[0] && lx < k[1] && lz > k[2] && lz < k[3]) g = Math.max(g, h); }
  return g;
}
/* Rayon contre les obstacles (vue de dessus + hauteur). Renvoie la distance du premier mur. */
const rbN = new THREE.Vector3();
function rayBlocks(ox, oy, oz, dx, dy, dz, maxT) {
  const Z = zone, seen = new Set(); let best = maxT;
  const steps = Math.ceil(maxT / 8) + 1;
  for (let s = 0; s <= steps; s++) {
    const px = ox + dx * Math.min(maxT, s * 8) - Z.ox, pz = oz + dz * Math.min(maxT, s * 8) - Z.oz;
    for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) {
      const l = Z.grid.get((Math.floor(px / Z.gs) + ix) * 1000 + Math.floor(pz / Z.gs) + iz); if (!l) continue;
      for (const k of l) {
        if (seen.has(k)) continue; seen.add(k);
        const h = k[4] === undefined ? 99 : k[4];
        let t0 = 0, t1 = best, ok = true;
        const lx = ox - Z.ox, lz = oz - Z.oz;
        for (const [o, d, a, b] of [[lx, dx, k[0], k[1]], [lz, dz, k[2], k[3]]]) {
          if (Math.abs(d) < 1e-6) { if (o < a || o > b) { ok = false; break; } }
          else { let u0 = (a - o) / d, u1 = (b - o) / d; if (u0 > u1) [u0, u1] = [u1, u0]; t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); if (t0 > t1) { ok = false; break; } }
        }
        if (ok && t0 < best && oy + dy * t0 < h) { best = t0; const ux = Math.abs(dx) > 1e-6 ? Math.min((k[0] - lx) / dx, (k[1] - lx) / dx) : -1e9, uz = Math.abs(dz) > 1e-6 ? Math.min((k[2] - lz) / dz, (k[3] - lz) / dz) : -1e9; rbN.set(ux > uz ? -Math.sign(dx) : 0, 0, ux > uz ? 0 : -Math.sign(dz)); }
      }
    }
  }
  return best;
}
function los(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz); return rayBlocks(ax, ay, az, dx / L, dy / L, dz / L, L) >= L - .3; }

/* =====================================================================
   SON (synthétisé)
   ===================================================================== */
let AC = null, noiseBuf = null, sirenG = null, sirenO = null;
function audioInit() {
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { AC = null; return; }
  noiseBuf = AC.createBuffer(1, AC.sampleRate * .5, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.5);
  sirenO = AC.createOscillator(); sirenO.type = "sawtooth"; sirenG = AC.createGain(); sirenG.gain.value = 0; const f = AC.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1800; sirenO.connect(f); f.connect(sirenG); sirenG.connect(AC.destination); sirenO.start();
}
function bark(x, z) {
  if (!AC) return; const d = Math.hypot(x - P.x, z - P.z), v = clamp(1 - d / 40, 0, 1) * .35; if (v <= 0) return;
  for (let k = 0; k < 2; k++) { const o = AC.createOscillator(), f = AC.createBiquadFilter(), gn = AC.createGain(), t0 = AC.currentTime + k * .22;
    o.type = "sawtooth"; o.frequency.setValueAtTime(520, t0); o.frequency.exponentialRampToValueAtTime(240, t0 + .12); f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 2;
    gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(v, t0 + .015); gn.gain.exponentialRampToValueAtTime(.001, t0 + .14); o.connect(f); f.connect(gn); gn.connect(AC.destination); o.start(t0); o.stop(t0 + .16); }
}
function sfx(kind, dist) {
  if (!AC) return; const v = clamp(1 - (dist || 0) / 90, 0, 1) * (kind === "punch" ? .5 : .9); if (v <= 0) return;
  const s = AC.createBufferSource(); s.buffer = noiseBuf; const f = AC.createBiquadFilter(), g = AC.createGain();
  f.type = "lowpass"; f.frequency.value = kind === "shotgun" ? 900 : kind === "punch" ? 400 : kind === "hit" ? 2500 : 1600; g.gain.value = v;
  s.playbackRate.value = kind === "smg" ? 1.4 : kind === "shotgun" ? .7 : kind === "hit" ? 2 : 1;
  s.connect(f); f.connect(g); g.connect(AC.destination); s.start();
}


/* =====================================================================
   MÉTÉO : pluie, sol mouillé, orage
   ===================================================================== */
const RN = 2200, rainPos = new Float32Array(RN * 6);
for (let i = 0; i < RN; i++) { const x = rnd(-25, 25), y = rnd(0, 22), z = rnd(-25, 25); rainPos.set([x, y, z, x - .05, y - .55, z], i * 6); }
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
const rainL = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xaab8c8, transparent: true, opacity: 0, depthWrite: false })); rainL.frustumCulled = false; scene.add(rainL);
const wetBase = D.wetMats.map(m => ({ m, r: m.roughness, c: m.color.clone() }));
let rainSrc = null, rainG = null;
function updateWeather(dt) {
  const target = G.rain ? 1 : 0; WX.amt += (target - WX.amt) * Math.min(1, dt * .15);
  const out = !zone.indoor, r = WX.amt;
  rainL.visible = out && r > .02; rainL.material.opacity = r * .38;
  if (rainL.visible) { rainL.position.set(cam.position.x, cam.position.y - 8, cam.position.z); const p = rainGeo.attributes.position.array; for (let i = 0; i < RN; i++) { const k = i * 6; let y = p[k + 1] - 24 * dt; if (y < 0) y += 22; p[k + 1] = y; p[k + 4] = y - .55; } rainGeo.attributes.position.needsUpdate = true; }
  wetBase.forEach(w => { w.m.roughness = w.r * (1 - r * .6); w.m.color.copy(w.c).multiplyScalar(1 - r * .25); });
  WX.flash = Math.max(0, WX.flash - dt * 6);
  if (out && r > .6 && Math.random() < dt * .025) { WX.flash = 1; setTimeout(() => sfx("shotgun", 40), rnd(600, 2200)); }
  if (AC) { if (!rainSrc) { rainSrc = AC.createBufferSource(); const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; rainSrc.buffer = b; rainSrc.loop = true; const f = AC.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 1200; rainG = AC.createGain(); rainG.gain.value = 0; rainSrc.connect(f); f.connect(rainG); rainG.connect(AC.destination); rainSrc.start(); } rainG.gain.value = r * (out ? .05 : .012); }
}

/* =====================================================================
   JOUEUR
   ===================================================================== */
const P = { x: 0, z: 0, y: 0, vy: 0, yaw: 0, pitch: 0, zone: "studio", hp: 100, armor: 0, weapons: { fists: true }, ammo: {}, cur: "fists", cool: 0, recoil: 0, reload: 0, lastHit: 0, lastShot: -99, dead: false, carrying: null };
const player = P;
function setZone(name, spawn) {
  zone = ZONES[name]; P.zone = name;
  Object.values(ZONES).forEach(z => z.group.visible = z === zone);
  sky.visible = stars.visible = !zone.indoor; clouds.forEach(c => c.visible = !zone.indoor);
  actors.forEach(a => a.ch.root.visible = name === "lilas"); cars.forEach(c => c.m.g.visible = name === "lilas");
  const s = spawn || zone.spawn; P.x = zone.ox + s.x; P.z = zone.oz + s.z; P.yaw = s.yaw; P.pitch = 0; P.y = groundAt(P.x, P.z, 0); P.vy = 0;
  $("loc").textContent = name === "studio" ? "Studio · 12 rue des Lilas" : zone.indoor ? ({ epicerie: "Épicerie 7/7", kebab: "Kebab 2000", armurerie: "Armurerie", bar: "Bar Le Balto", tabac: "Tabac", pharmacie: "Pharmacie", bijouterie: "Bijouterie Rossi", banque: "Banque du Sud" })[name] : districtName();
  if (G.rob) endRob(false);
  updateEnv();
  if (name === "studio" && G.started) setTimeout(() => saveGame(), 400);
}

/* --- vue des armes (en main) --- */
const vm = new THREE.Group(); cam.add(vm); vm.position.set(.22, -.24, -.45); vm.scale.setScalar(.85);
const vmModels = {};
// bras du joueur : peau et manches de sweat texturées
const skinT = TX.tex(TX.canvas(128, 128, (c, w, h) => { c.fillStyle = "#b07a58"; c.fillRect(0, 0, w, h); TX.noise(c, w, h, 3000, .06); for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(120,70,50," + Math.random() * .12 + ")"; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, Math.random() * 6 + 2, 0, 7); c.fill(); } }));
const sleeveT = TX.tex(TX.canvas(128, 256, (c, w, h) => { c.fillStyle = "#23272e"; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { c.fillStyle = "rgba(255,255,255," + (Math.random() * .03) + ")"; c.fillRect(0, y, w, 1); } TX.noise(c, w, h, 6000, .07); c.fillStyle = "#1a1d22"; c.fillRect(0, 0, w, 26); for (let y = 2; y < 26; y += 4) { c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(0, y, w, 1); } c.fillStyle = "rgba(0,0,0,.4)"; c.fillRect(w / 2 - 1, 26, 2, h); }));
const gloveVM = new THREE.MeshStandardMaterial({ map: skinT, color: 0xffffff, roughness: .62, envMapIntensity: .1 }), sleeveVM = new THREE.MeshStandardMaterial({ map: sleeveT, roughness: .95, envMapIntensity: .1 });
const VMP = { // position de l'arme à la hanche / en visée
  fists: { hip: [.2, -.25, -.42] }, knife: { hip: [.24, -.24, -.4] }, bat: { hip: [.26, -.26, -.42] },
  pistol: { hip: [.2, -.2, -.42], ads: [0, -.118, -.42] }, smg: { hip: [.18, -.2, -.42], ads: [0, -.125, -.44] },
  shotgun: { hip: [.18, -.2, -.38], ads: [0, -.132, -.46] }, rifle: { hip: [.18, -.2, -.38], ads: [0, -.13, -.47] }
};
function vmArm(g, x, y, z, rx, ry) { const a = new THREE.Group(); a.position.set(x, y, z); a.rotation.set(rx || 0, ry || 0, 0); g.add(a);
  const s1 = new THREE.Mesh(new THREE.CapsuleGeometry(.04, .32, 4, 10), sleeveVM); s1.rotation.x = PI / 2; s1.position.z = .2; a.add(s1);
  const wr = new THREE.Mesh(new THREE.CylinderGeometry(.032, .036, .05, 12), gloveVM); wr.rotation.x = PI / 2; wr.position.z = .035; a.add(wr);
  const h = new THREE.Mesh(new THREE.BoxGeometry(.075, .03, .075, 2, 1, 2), gloveVM); h.geometry.translate(0, 0, -.01); a.add(h);
  const hs = new THREE.Mesh(new THREE.SphereGeometry(.04, 12, 10), gloveVM); hs.scale.set(1, .55, 1.05); a.add(hs);
  for (let i = 0; i < 4; i++) { const f1 = new THREE.Mesh(new THREE.CapsuleGeometry(.0085, .022, 3, 8), gloveVM); f1.position.set(-.026 + i * .017, -.01, -.052); f1.rotation.x = 1.1; a.add(f1); const f2 = new THREE.Mesh(new THREE.CapsuleGeometry(.008, .016, 3, 8), gloveVM); f2.position.set(-.026 + i * .017, -.032, -.06); f2.rotation.x = 2.2; a.add(f2); }
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(.009, .03, 3, 8), gloveVM); th.position.set(.04, -.008, -.02); th.rotation.set(.8, 0, -.7); a.add(th);
  return a; }
Object.keys(WEAPONS).forEach(k => {
  const g = new THREE.Group();
  if (k === "fists") { vmArm(g, 0, 0, 0, .15); vmArm(g, -.36, .01, -.03, .15); }
  else {
    const gm = ACT.gunModel(k); gm.rotation.y = PI; g.add(gm); g.userData.gun = gm;
    if (k === "bat") { gm.rotation.set(-1.1, PI, 0); gm.position.set(0, .08, -.02); vmArm(g, 0, -.02, .02, .1); }
    else if (k === "knife") { gm.rotation.set(-.3, PI, 0); vmArm(g, 0, -.03, .04, .1); }
    else { vmArm(g, 0, -.07, .02, .25); if (k !== "pistol") vmArm(g, -.02, -.04, -.26, .1, .15); else vmArm(g, -.035, -.08, .03, .3, .4); }
  }
  g.traverse(o => { if (o.material && o.material !== gloveVM && o.material !== sleeveVM) { o.material = o.material.clone(); o.material.envMapIntensity = .35; } o.castShadow = false; });
  g.visible = false; vm.add(g); vmModels[k] = g;
});
let aiming = false, adsT = 0;
const flashTex = TX.tex(TX.canvas(128, 128, (g) => { g.translate(64, 64); for (let i = 0; i < 8; i++) { g.rotate(PI / 4); const gr = g.createLinearGradient(0, 0, 0, 60); gr.addColorStop(0, "rgba(255,240,200,1)"); gr.addColorStop(1, "rgba(255,140,40,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, i % 2 ? 60 : 38); g.lineTo(6, 0); g.fill(); } const r = g.createRadialGradient(0, 0, 1, 0, 0, 22); r.addColorStop(0, "rgba(255,255,230,1)"); r.addColorStop(1, "rgba(255,180,80,0)"); g.fillStyle = r; g.fillRect(-30, -30, 60, 60); }));
const muzzle = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true, opacity: 0 }));
muzzle.scale.setScalar(.3); muzzle.position.set(0, .03, -.5); vm.add(muzzle);
const muzzleL = new THREE.PointLight(0xffb060, 0, 8, 2); muzzleL.position.set(0, 0, -.5); vm.add(muzzleL);
function equip(k) { if (!P.weapons[k]) return; P.cur = k; Object.keys(vmModels).forEach(n => vmModels[n].visible = n === k); P.reload = 0; P.swap = .25; const L = { pistol: -.5, smg: -.62, shotgun: -.78, rifle: -.75 }[k] || -.5; muzzle.position.set(0, .03, L); hudWeapon(); }

/* --- effets : traçantes, impacts --- */
const fx = [];
const tracerM = new THREE.LineBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: .9, toneMapped: false });
function tracer(a, b) { const g = new THREE.BufferGeometry().setFromPoints([a, b]); const l = new THREE.Line(g, tracerM.clone()); scene.add(l); fx.push({ o: l, t: .07, fade: true }); }
const puffTex = TX.glow("rgba(220,210,190,1)"), bloodTex = TX.glow("rgba(150,10,10,1)");
function puff(p, blood) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: blood ? bloodTex : puffTex, transparent: true, depthWrite: false, opacity: .9 })); s.position.copy(p); s.scale.setScalar(blood ? .5 : .3); scene.add(s); fx.push({ o: s, t: .4, grow: blood ? 1.2 : .8 }); }
function updateFx(dt) { for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t -= dt; if (f.fire) { f.fire.intensity = f.t > 0 ? 4 + Math.random() * 3 : 0; f.o.scale.set(2 + Math.random() * .6, 2.6 + Math.random(), 1); if (f.t <= 0) { D.group.remove(f.o); D.group.remove(f.fire); fx.splice(i, 1); } continue; } if (f.o.material) f.o.material.opacity = Math.max(0, f.t * (f.fade ? 12 : 2.4)); if (f.grow) f.o.scale.multiplyScalar(1 + dt * f.grow); if (f.t <= 0) { scene.remove(f.o); f.o.geometry && f.o.geometry.dispose && f.o.geometry !== undefined && f.o.type === "Line" && f.o.geometry.dispose(); fx.splice(i, 1); } } }

/* --- dégâts au joueur --- */
let hurtT = 0;
function hurtPlayer(dmg, src) {
  if (P.dead || G.over) return;
  if (PV && (src === "police" || src === "gang")) dmg *= .6;
  if (P.armor > 0) { const a = Math.min(P.armor, dmg * .7); P.armor -= a; dmg -= a; }
  P.hp -= dmg; P.lastHit = now(); hurtT = .6; sfx("hit", 0);
  if (P.hp <= 0) { P.hp = 0; die(src); }
  hudBars();
}
let clockMs = 0; const now = () => clockMs / 1000;

/* =====================================================================
   PNJ (piétons, locaux, police, gangs, contacts)
   ===================================================================== */
const actors = [];
const actorActs = [];
function spawnActor(kind, x, z, opt) {
  opt = opt || {};
  let style = opt.style || null;
  if (!style && (kind === "civ" || kind === "client")) { const di = districtOf(x, z).id, r = Math.random(); style = di === "hauts" ? (r < .75 ? "chic" : null) : di === "affaires" ? (r < .8 ? "chic" : null) : di === "indus" ? (r < .6 ? "worker" : null) : null; }
  const spec = ACT.randomSpec(kind === "civ" || kind === "client" ? "civ" : kind === "contact" || kind === "debtor" ? "contact" : kind, style);
  const ch = ACT.makeChar(spec); ch.root.position.set(x, sidewalkAt(x, z), z); ch.root.rotation.y = opt.ry || rnd(0, 6.28);
  D.group.add(ch.root);
  const a = { kind, ch, x, z, yaw: ch.root.rotation.y, hp: kind === "police" ? 100 : kind === "gang" ? 85 : 60, alive: true, state: opt.state || "idle", t: 0, cool: rnd(.5, 1.5), speed: 0, tx: x, tz: z, lines: opt.lines, act: opt.act, hostile: !!opt.hostile, weapon: opt.weapon || null, fear: 0, dead: 0, mission: opt.mission, stuck: 0, lx: x, lz: z, home: opt.home, warn: 0, tag: opt.tag };
  if (a.weapon) { const gm = ACT.gunModel(a.weapon); gm.rotation.x = PI / 2; ch.hand.add(gm); }
  ch.root.userData.act = opt.act || (opt.lines ? (kind === "police" ? "cop" : "npc") : null); ch.root.userData.actor = a;
  if (ch.root.userData.act) actorActs.push(ch.root);
  ch.root.visible = zone === D;
  actors.push(a); return a;
}
function removeActor(a) { const i = actors.indexOf(a); if (i >= 0) actors.splice(i, 1); D.group.remove(a.ch.root); const j = actorActs.indexOf(a.ch.root); if (j >= 0) actorActs.splice(j, 1); }
function nearestSidewalkSpot(near, minD, maxD) {
  const zs = RD.ZL.filter(l => Math.abs(l.L - near.z) < maxD * 1.2), xs = RD.XL.filter(l => Math.abs(l.L - near.x) < maxD * 1.2);
  for (let i = 0; i < 24; i++) {
    const alongX = zs.length && (!xs.length || Math.random() < .5); const ln = alongX ? pick(zs) : xs.length ? pick(xs) : null; if (!ln) return null;
    const side = Math.random() < .5 ? -1 : 1, off = rnd(minD, maxD) * (Math.random() < .5 ? -1 : 1);
    let x, z;
    if (alongX) { x = clamp(near.x + off, ln.a + 2, ln.b - 2); z = ln.L + side * (RD.hwZ(ln.L) + 2.1); } else { z = clamp(near.z + off, ln.a + 2, ln.b - 2); x = ln.L + side * (RD.hwX(ln.L) + 2.1); }
    const d = Math.hypot(x - near.x, z - near.z);
    if (d >= minD && d <= maxD * 1.3 && D.districtAt(x, z) && free(x, z, 0, .4, D) && !onRoad(x, z)) return { x, z, alongX };
  }
  return null;
}
/* point libre et visible autour d'une position (pour clients, embuscades, racketteurs) */
function spawnNear(c, minD, maxD) {
  for (let i = 0; i < 30; i++) {
    const a = rnd(0, PI * 2), d = rnd(minD, maxD), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
    if (Math.abs(x) > 180 || Math.abs(z) > 180) continue;
    if (free(x, z, 0, .45, D) && los(x, 1.5, z, c.x, 1.5, c.z)) return { x, z, alongX: Math.random() < .5 };
  }
  return nearestSidewalkSpot(c, minD, maxD * 2);
}
/* tir d'un PNJ vers le joueur */
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
function npcShoot(a) {
  const d = Math.hypot(P.x - a.x, P.z - a.z), w = WEAPONS[a.weapon] || WEAPONS.pistol;
  const acc = (a.kind === "police" ? .38 + wanted.stars * .05 : .34) * clamp(1 - d / 45, .1, 1) * (keys.ShiftLeft || keys.ShiftRight ? .6 : 1);
  a.ch.hand.getWorldPosition(tmpV); tmpV2.set(P.x, P.y + 1.4, P.z);
  const hit = Math.random() < acc;
  if (!hit) tmpV2.add(new THREE.Vector3(rnd(-1.2, 1.2), rnd(-.4, .8), rnd(-1.2, 1.2)));
  tracer(tmpV.clone(), tmpV2.clone()); sfx(a.weapon || "pistol", d);
  if (hit) hurtPlayer((w.pellets ? w.dmg * 3 : w.dmg) * (a.kind === "police" ? .3 : .32), a.kind);
}
function damageActor(a, dmg, head) {
  if (!a.alive) return;
  a.hp -= dmg * (head ? 2.2 : 1);
  a.ch.root.getWorldPosition(tmpV); tmpV.y += head ? 1.75 : 1.2; puff(tmpV.clone(), true);
  // réactions
  if (a.kind === "police") { crime(Math.max(2, wanted.stars), "Agression d'un policier"); }
  else if (a.kind === "civ" || a.kind === "client" || a.kind === "debtor" || a.kind === "contact") { if (!(a.kind === "debtor" && G.mission && G.mission.kind === "debt")) crime(Math.max(1, wanted.stars), "Agression"); a.fear = 10; }
  else if (a.kind === "local") { actors.filter(o => o.kind === "local").forEach(o => { o.hostile = true; o.weapon = o.weapon || "pistol"; if (!o.ch.hand.children.length) { const gm = ACT.gunModel("pistol"); gm.rotation.x = PI / 2; o.ch.hand.add(gm); } }); }
  else if (a.kind === "gang") a.hostile = true;
  if (a.hp <= 0) killActor(a);
}
function killActor(a) {
  a.alive = false; a.ch.fall = .01; a.dead = 25; if (zone === D) setTimeout(() => decal(new THREE.Vector3(a.x, sidewalkAt(a.x, a.z) + .01, a.z), new THREE.Vector3(0, 1, 0), bloodM, 9), 600); const ix = actorActs.indexOf(a.ch.root); if (ix >= 0) actorActs.splice(ix, 1);
  if (a.kind === "police") { crime(Math.min(5, Math.max(3, wanted.stars + 1)), "Policier abattu"); }
  else if (a.kind === "civ" || a.kind === "client" || a.kind === "contact") crime(Math.min(5, Math.max(2, wanted.stars + 1)), "Meurtre");
  else if (a.kind === "gang") { G.rep += 2; if (Math.random() < .5) { const loot = Math.round(rnd(20, 90)); G.cash += loot; toast("Tu récupères " + fmt(loot) + " sur lui."); } }
  if (a.kind === "debtor" && G.mission && G.mission.kind === "debt") missionFail("Le débiteur est mort. Le caïd ne sera pas payé.");
  if (a.mission && G.mission && a.mission === G.mission && a.kind === "contact") missionFail("Ton contact est mort.");
}
/* évènement sonore : coups de feu → panique, témoins */
function noise(x, z, r, byPlayer) {
  if (window.ANIMALS) ANIMALS.scare(x, z, r * .8);
  actors.forEach(a => {
    if (!a.alive) return; const d = Math.hypot(a.x - x, a.z - z); if (d > r) return;
    if (a.kind === "civ" || a.kind === "client") { a.fear = 9; a.fx = x; a.fz = z; if (byPlayer && Math.random() < .35 && wanted.stars === 0) setTimeout(() => { if (!P.dead) crime(1, "Un témoin a appelé la police"); }, 2500); }
    if (a.kind === "police" && byPlayer && los(a.x, 1.6, a.z, P.x, P.y + 1.4, P.z)) crime(Math.max(2, wanted.stars), "Coups de feu");
    if (a.kind === "gang" && byPlayer && d < 40) a.hostile = true;
  });
}
function moveActor(a, tx, tz, speed, dt) {
  const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
  if (d < .3) { a.speed = 0; return true; }
  const st = Math.min(d, speed * dt), nx = a.x + dx / d * st, nz = a.z + dz / d * st;
  let moved = false;
  if (free(nx, nz, 0, .32, D)) { a.x = nx; a.z = nz; moved = true; }
  else if (free(nx, a.z, 0, .32, D)) { a.x = nx; moved = true; }
  else if (free(a.x, nz, 0, .32, D)) { a.z = nz; moved = true; }
  if (!moved) { a.stuck += dt; if (a.stuck > .8) { const ang = Math.atan2(dz, dx) + (Math.random() < .5 ? 1.4 : -1.4); const sx = a.x + Math.cos(ang) * 1.2, sz = a.z + Math.sin(ang) * 1.2; if (free(sx, sz, 0, .32, D)) { a.x = sx; a.z = sz; } a.stuck = 0; } }
  else a.stuck = 0;
  a.speed = moved ? speed : 0;
  const ty = Math.atan2(dx, dz); a.yaw += angDiff(ty, a.yaw) * Math.min(1, dt * 8);
  return false;
}
const angDiff = (a, b) => { let d = a - b; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return d; };
function updateActors(dt) {
  const t = now();
  for (let i = actors.length - 1; i >= 0; i--) {
    const a = actors[i];
    const dP = Math.hypot(P.x - a.x, P.z - a.z);
    if (!a.alive) { a.dead -= dt; ACT.animate(a.ch, dt, 0, false); if (a.dead <= 0 || dP > 120) removeActor(a); continue; }
    let aim = false;
    if (a.kind === "civ" || a.kind === "client") {
      a.ch.handsUp = a.hands > 0 ? 1 : 0;
      if (a.hands > 0) { a.hands -= dt; a.speed = 0; a.yaw += angDiff(Math.atan2(P.x - a.x, P.z - a.z), a.yaw) * dt * 5; if (a.hands <= 0 && !a.robbed) a.fear = 6; }
      else if (a.fear > 0) { a.fear -= dt; const ax = a.x - (a.fx !== undefined ? a.fx : P.x), az = a.z - (a.fz !== undefined ? a.fz : P.z), l = Math.hypot(ax, az) || 1; moveActor(a, a.x + ax / l * 5, a.z + az / l * 5, 4.6, dt); }
      else if (a.kind === "client") { if (moveActor(a, a.tx, a.tz, 1.4, dt)) { a.state = "done"; } }
      else if (a.static) { a.speed = 0; if (dP < 6) a.yaw += angDiff(Math.atan2(P.x - a.x, P.z - a.z), a.yaw) * dt * 3; }
      else if (a.buddy && a.buddy.alive && actors.includes(a.buddy) && !a.buddy.fear) { const bd = a.buddy, ox = a.alongX ? 0 : 1.1, oz = a.alongX ? 1.1 : 0; if (Math.hypot(bd.x + ox - a.x, bd.z + oz - a.z) > .6) moveActor(a, bd.x + ox, bd.z + oz, (bd.walk || 1.3) * 1.15, dt); else { a.speed = bd.speed || 0; a.yaw = bd.yaw; } }
      else { a.t -= dt; if (a.t <= 0 || moveActor(a, a.tx, a.tz, a.walk || 1.3, dt)) { if (a.t <= 0) { const along = a.alongX; const o = rnd(10, 35) * (Math.random() < .5 ? -1 : 1); a.tx = along ? clamp(a.x + o, -195, 195) : a.x; a.tz = along ? a.z : clamp(a.z + o, -195, 236); a.t = rnd(8, 20); a.walk = rnd(1.1, 1.6); } else { a.speed = 0; } } }
      if (dP > 88) { removeActor(a); continue; }
    } else if (a.kind === "police") {
      if (wanted.stars > 0 && P.zone === "lilas" && !P.dead) {
        const see = dP < 45 && los(a.x, 1.6, a.z, P.x, P.y + 1.4, P.z);
        if (see) { wanted.seen = t; wanted.lx = P.x; wanted.lz = P.z; }
        if (wanted.stars <= 1 && !a.weaponOut) { // tentative d'arrestation
          if (dP > 1.4) moveActor(a, P.x, P.z, 4.6, dt); else { a.speed = 0; a.yaw += angDiff(Math.atan2(P.x - a.x, P.z - a.z), a.yaw) * dt * 6; }
          if (dP < (PV ? 3 : 1.6) && t - P.lastShot > 2 && (!PV || Math.abs(PV.v) < 1.5)) { wanted.arrest += dt; if (wanted.arrest > 1.4) busted(); }
        } else {
          a.weaponOut = true; if (!a.ch.hand.children.length) { const gm = ACT.gunModel("pistol"); gm.rotation.x = PI / 2; a.ch.hand.add(gm); a.weapon = "pistol"; }
          if (see) { aim = true; if (dP > 16) moveActor(a, P.x, P.z, 4.4, dt); else if (dP < 6) moveActor(a, a.x - (P.x - a.x), a.z - (P.z - a.z), 3, dt); else { a.speed = 0; } a.yaw += angDiff(Math.atan2(P.x - a.x, P.z - a.z), a.yaw) * dt * 8; a.cool -= dt; if (a.cool <= 0 && dP < 40) { npcShoot(a); a.cool = rnd(.9, 1.8) - wanted.stars * .08; } }
          else moveActor(a, wanted.lx, wanted.lz, 4.6, dt);
        }
      } else if (a.state === "chase") { a.state = "leave"; }
      if (a.state === "leave") { moveActor(a, a.home ? a.home.x : a.x + 30, a.home ? a.home.z : a.z, 1.6, dt); if (dP > 90) { removeActor(a); continue; } }
      if (a.state === "patrol" && wanted.stars === 0) { a.t -= dt; if (a.t <= 0 || moveActor(a, a.tx, a.tz, 1.3, dt)) { if (a.t <= 0) { const o = rnd(10, 30) * (Math.random() < .5 ? -1 : 1); a.tx = a.alongX ? clamp(a.x + o, -195, 195) : a.x; a.tz = a.alongX ? a.z : clamp(a.z + o, -195, 236); a.t = rnd(8, 18); } else a.speed = 0; } if (dP > 120) { removeActor(a); continue; } }
      if (a.state === "idle" && a.lines) { a.speed = 0; if (dP < 6) a.yaw += angDiff(Math.atan2(P.x - a.x, P.z - a.z), a.yaw) * dt * 3; }
    } else if (a.kind === "gang" || (a.kind === "local" && a.hostile)) {
      const terr = D.territory, inT = P.x > terr.x0 && P.x < terr.x1 && P.z > terr.z0 && P.z < terr.z1;
      if (a.kind === "gang" && !a.hostile && a.state === "guard" && inT && G.rep < 40 && !P.dead) { a.warn += dt; if (a.warn > 4) { a.hostile = true; if (now() - warnT > 8) { warnT = now(); toast("Les Corsaires ouvrent le feu !", "bad"); } } else if (now() - warnT > 12) { warnT = now(); toast("« Dégage de nos docks ! » — les Corsaires te repèrent.", "bad"); } }
      if (a.hostile && !P.dead && P.zone === "lilas") {
        const see = dP < 50 && los(a.x, 1.6, a.z, P.x, P.y + 1.4, P.z);
        if (a.state === "mug" && a.weapon === null) { if (dP > 1.5) moveActor(a, P.x, P.z, 4.2, dt); else { a.speed = 0; a.cool -= dt; if (a.cool <= 0) { hurtPlayer(9, "gang"); sfx("punch", 0); a.cool = .9; } } }
        else if (see) { aim = true; if (dP > 18) moveActor(a, P.x, P.z, 3.8, dt); else if (dP < 5) moveActor(a, a.x - (P.x - a.x), a.z - (P.z - a.z), 3, dt); else a.speed = 0; a.yaw += angDiff(Math.atan2(P.x - a.x, P.z - a.z), a.yaw) * dt * 8; a.cool -= dt; if (a.cool <= 0 && dP < 45) { npcShoot(a); a.cool = a.weapon === "smg" ? rnd(.15, .3) : rnd(.8, 1.6); } }
        else if (dP < 70) moveActor(a, P.x, P.z, 3.6, dt);
        if (dP > 140) { removeActor(a); continue; }
      } else if (a.state === "mugger") { // racketteur qui s'approche
        if (dP > 3) moveActor(a, P.x, P.z, 3.2, dt); else { a.speed = 0; if (!uiOpen && !a.asked) { a.asked = true; mugging(a); } }
        if (dP > 80) { removeActor(a); continue; }
      } else { a.speed = 0; if (dP < 10) a.yaw += angDiff(Math.atan2(P.x - a.x, P.z - a.z), a.yaw) * dt * 3; }
    } else { // locaux, contacts, débiteurs
      if (a.kind === "debtor" && a.flee) { const ax = a.x - P.x, az = a.z - P.z, l = Math.hypot(ax, az) || 1; moveActor(a, a.x + ax / l * 4, a.z + az / l * 4, 3.8, dt); }
      else { a.speed = 0; if (dP < 8) a.yaw += angDiff(Math.atan2(P.x - a.x, P.z - a.z), a.yaw) * dt * 3; }
    }
    { a.ch.far = dP; const sh = dP < 32; if (a.sh !== sh) { a.sh = sh; a.ch.root.traverse(o => { if (o.isMesh) o.castShadow = sh; }); } a.ch.root.visible = zone === D && dP < 95; }
    a.ch.root.position.set(a.x, sidewalkAt(a.x, a.z), a.z); a.ch.root.rotation.y = a.yaw;
    ACT.animate(a.ch, dt, a.speed, aim);
  }
}
/* gestion de la population autour du joueur */
let popT = 0;
function population(dt) {
  popT -= dt; if (popT > 0 || P.zone !== "lilas") return; popT = .45;
  const civs = actors.filter(a => a.kind === "civ" && a.alive && !a.static).length, want = (HIGH ? 30 : 16) * (env.night > .5 ? .5 : 1) * (1 - WX.amt * .45) * (posh() ? .8 : 1);
  for (let n = 0; n < 2 && civs + n < want; n++) { const s = nearestSidewalkSpot(P, civs < want * .5 ? 18 : 30, 70); if (s) { const a = spawnActor("civ", s.x, s.z, { lines: CIV_LINES }); a.alongX = s.alongX; a.t = 0;
    if (Math.random() < .25) { const b2 = spawnActor("civ", s.alongX ? s.x + 1.1 : s.x, s.alongX ? s.z : s.z + 1.1, { lines: CIV_LINES }); b2.alongX = s.alongX; b2.t = 0; b2.buddy = a; }
    if (Math.random() < .12 && window.ANIMALS) ANIMALS.dogFor(a); } }
  patrolT -= .7; if (patrolT <= 0) { patrolT = posh() ? rnd(25, 45) : rnd(60, 110); if (actors.filter(a => a.kind === "police" && a.state === "patrol").length < 2) { const s = nearestSidewalkSpot(P, 40, 70); if (s) for (let i = 0; i < 2; i++) { const a = spawnActor("police", s.x + i * .8, s.z + i * .6, { state: "patrol", lines: ["« Bonne journée. »", "« Contrôle de routine. »"] }); a.alongX = s.alongX; a.t = 0; } } }
  // PNJ fixes du quartier
  D.npcSpots.forEach(s => {
    const d = Math.hypot(P.x - s.x, P.z - s.z);
    if (!s.a && d < 110) { s.a = spawnActor(s.kind, s.x, s.z, { ry: s.ry, lines: s.lines, style: s.style }); s.a.static = true; }
    else if (s.a && (d > 150 || !actors.includes(s.a))) { if (actors.includes(s.a) && s.a.alive) removeActor(s.a); s.a = null; }
  });
  // gardes des Corsaires
  const T = D.territory, dT = Math.hypot(P.x - (T.x0 + T.x1) / 2, P.z - (T.z0 + T.z1) / 2);
  const guards = actors.filter(a => a.tag === "guard" && a.alive).length;
  if (dT < 120 && guards < 5 && !gangSpawned) { gangSpawned = true; for (let i = 0; i < 5; i++) { const x = rnd(T.x0 + 6, T.x1 - 6), z = rnd(T.z0 + 6, T.z1 - 30); if (free(x, z, 0, .4, D)) spawnActor("gang", x, z, { state: "guard", weapon: Math.random() < .3 ? "smg" : "pistol", tag: "guard" }); } }
  if (dT > 200) gangSpawned = false;
}
let gangSpawned = false, warnT = -99, patrolT = 20;
function posh() { const di = districtOf(P.x, P.z).id; return di === "hauts" || di === "affaires"; }
const CIV_LINES = ["« Bonjour. »", "« Vous avez pas une cigarette ? »", "« Le quartier a bien changé… »", "« Faites attention, il y a des vols en ce moment. »", "« Je suis pressé, désolé. »", "« Le kebab est meilleur qu'il en a l'air. »", "« Vous êtes nouveau ici ? »", "« Paraît que le Discount embauche. »", "« Les Corsaires du port, faut pas les chercher. »"];

/* =====================================================================
   CIRCULATION ET VOITURES DE POLICE
   ===================================================================== */
const cars = [];
function laneXZ(c) { return c.axis === "x" ? [c.pos, c.line + 2.5 * c.dir] : [c.line - 2.5 * c.dir, c.pos]; }
function carYaw(c) { return c.axis === "x" ? (c.dir > 0 ? 0 : PI) : (c.dir > 0 ? -PI / 2 : PI / 2); }
function spawnCar(police) {
  for (let i = 0; i < 12; i++) {
    const axis = Math.random() < .5 ? "x" : "z", near = linesAlong(axis).filter(l => Math.abs(l.L - (axis === "x" ? P.z : P.x)) < 140); if (!near.length) continue;
    const ln = pick(near), line = ln.L, dir = Math.random() < .5 ? 1 : -1;
    const pp = axis === "x" ? P.x : P.z, pos = clamp(pp + (rnd(60, 110) * (Math.random() < .5 ? 1 : -1)), ln.a + 6, ln.b - 6);
    const c = { axis, line, dir, pos, speed: police ? 17 : rnd(8, 12), police, m: null, stop: 0 };
    const [x, z] = laneXZ(c); const dd = Math.hypot(x - P.x, z - P.z); if (dd < 50 || dd > 170) continue;
    const di = districtOf(x, z).id, lux = di === "hauts" || di === "affaires";
    c.m = ACT.makeCar(police ? 0 : pick(lux ? [0x111111, 0xf2f2f2, 0x2b2f3a, 0x0a2a5a, 0x6a0e14] : [0x8a1c1c, 0x2c4b7a, 0xb9b9b4, 0x1f1f22, 0x5d6b4a, 0xd8d3c4, 0x3a3a52]), { police, type: police ? null : lux && Math.random() < .3 ? "sport" : di === "indus" && Math.random() < .4 ? "van" : null, cargo: !police && di === "indus" && Math.random() < .3 });
    D.group.add(c.m.g); c.m.g.visible = zone === D; cars.push(c); makeEnterable(c.m.g, { traffic: c }); return c;
  }
  return null;
}
function removeCar(c) { const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); D.group.remove(c.m.g); unEnterable(c.m.g); }
function nearestRoadPoint(x, z) {
  let best = null;
  RD.ZL.forEach(l => { const pos = clamp(x, l.a + 4, l.b - 4), d = Math.hypot(pos - x, l.L - z); if (!best || d < best.d) best = { d, axis: "x", line: l.L, pos }; });
  RD.XL.forEach(l => { const pos = clamp(z, l.a + 4, l.b - 4), d = Math.hypot(l.L - x, pos - z); if (d < best.d) best = { d, axis: "z", line: l.L, pos }; });
  return best;
}
function civTurn(c, Lc) {
  const other = c.axis === "x" ? "z" : "x", straight = canGo(c.axis, c.line, Lc, c.dir), turns = [1, -1].filter(nd => canGo(other, Lc, c.line, nd));
  if (turns.length && (!straight || Math.random() < .3)) { const prev = c.line; c.axis = other; c.line = Lc; c.pos = prev; c.dir = pick(turns); }
  else if (!straight) c.dir = -c.dir;
}
function updateCars(dt) {
  if (P.zone !== "lilas") return;
  const want = HIGH ? 8 : 5;
  if (cars.filter(c => !c.police).length < want && Math.random() < dt * 2) spawnCar(false);
  for (let i = cars.length - 1; i >= 0; i--) {
    const c = cars[i];
    let [x, z] = laneXZ(c);
    const fwdX = c.axis === "x" ? c.dir : 0, fwdZ = c.axis === "z" ? c.dir : 0;
    // freinage : joueur devant, ou autre voiture devant
    let blocked = false;
    const ahead = (P.x - x) * fwdX + (P.z - z) * fwdZ, lat = Math.abs((P.x - x) * fwdZ - (P.z - z) * fwdX);
    if (ahead > 0 && ahead < 9 && lat < 1.8 && !c.police) blocked = true;
    for (const o of cars) { if (o === c || o.axis !== c.axis || o.line !== c.line || o.dir !== c.dir) continue; const d = (o.pos - c.pos) * c.dir; if (d > 0 && d < 7) blocked = true; }
    if (c.police && c.arrived && !c.leaving) { blocked = true; if (Math.hypot(x - P.x, z - P.z) > 45 && wanted.stars) { c.arrived = false; aimPolice(c); } }
    if (c.stop > 0) { c.stop -= dt; blocked = true; }
    if (!c.police && D.signals) { const S = D.signals; for (const n of S.nodes) { const onLine = c.axis === "x" ? n.Z === c.line : n.X === c.line; if (!onLine) continue; const cross = c.axis === "x" ? n.X : n.Z, hw = c.axis === "x" ? D.roadLines.hwX(cross) : D.roadLines.hwZ(cross), d = (cross - c.pos) * c.dir; if (d > hw + 3.2 && d < hw + 9 && !(S.phase === c.axis && !S.yellow)) blocked = true; } }
    const v = blocked ? 0 : c.speed;
    const old = c.pos; c.pos += c.dir * v * dt;
    // intersection franchie ?
    for (const Lc of crossLines(c.axis, c.line)) {
      if ((old - Lc) * (c.pos - Lc) <= 0 && old !== Lc) {
        if (c.police && !c.leaving) policeRoute(c, Lc); else civTurn(c, Lc);
        break;
      }
    }
    if (c.police && !c.arrived && !c.leaving && c.target) { const T = c.target; if (c.axis === T.axis && c.line === T.line) { c.dir = Math.sign(T.pos - c.pos) || 1; if (Math.abs(T.pos - c.pos) < 8) { c.arrived = true; deployCops(c); } } }
    const lnc = lineObj(c.axis, c.line); if (!lnc || c.pos < lnc.a - 1 || c.pos > lnc.b + 1 || Math.hypot(x - P.x, z - P.z) > 200) { removeCar(c); continue; }
    [x, z] = laneXZ(c);
    { const dC = Math.hypot(x - P.x, z - P.z), sh = dC < 40; if (c.sh !== sh) { c.sh = sh; c.m.g.traverse(o => { if (o.isMesh) o.castShadow = sh; }); } }
    c.m.g.position.set(x, 0, z); c.m.g.rotation.y = carYaw(c);
    c.m.wheels.forEach(w => w.rotation.z -= v * dt * 2.9);
    if (c.m.lights) { c.m.lights.hl.emissiveIntensity = env.night > .3 ? 3 : 0; c.m.lights.tl.emissiveIntensity = blocked ? 3 : env.night > .3 ? 1.2 : 0; }
    if (c.m.bar) { const f = Math.floor(clockMs / 140) % 2; c.m.bar.red.color.setHex(f ? 0xff2020 : 0x220000); c.m.bar.blue.color.setHex(f ? 0x000022 : 0x2a4aff); }
    // percuter le joueur
    if (v > 3 && Math.hypot(P.x - x, P.z - z) < 2.2 && P.y < 1.2) { hurtPlayer(25, "car"); P.x += fwdZ * 2.5 + fwdX * 1.5; P.z += fwdX * 2.5 + fwdZ * 1.5; if (!free(P.x, P.z, P.y)) { P.x -= fwdZ * 2.5; P.z -= fwdX * 2.5; } }
  }
}
function policeRoute(c, Lc) {
  const T = c.target = nearestRoadPoint(wanted.lx, wanted.lz), other = c.axis === "x" ? "z" : "x";
  if (c.axis === T.axis && c.line === T.line) { c.dir = Math.sign(T.pos - c.pos) || c.dir; return; }
  if (other === T.axis && Lc === T.line) { const prev = c.line; c.axis = other; c.line = Lc; c.pos = prev; c.dir = Math.sign(T.pos - c.pos) || 1; return; }
  const tx = T.axis === "x" ? T.pos : T.line, tz = T.axis === "x" ? T.line : T.pos, nx = c.axis === "x" ? Lc : c.line, nz = c.axis === "x" ? c.line : Lc;
  const opts = []; if (canGo(c.axis, c.line, Lc, c.dir)) opts.push({ axis: c.axis, dir: c.dir });
  [1, -1].forEach(nd => { if (canGo(other, Lc, c.line, nd)) opts.push({ axis: other, dir: nd }); });
  let best = null, bd = 1e9;
  opts.forEach(o => { const px = nx + (o.axis === "x" ? o.dir * 45 : 0), pz = nz + (o.axis === "z" ? o.dir * 45 : 0), d = Math.hypot(px - tx, pz - tz); if (d < bd) { bd = d; best = o; } });
  if (!best) { c.dir = -c.dir; return; }
  if (best.axis !== c.axis) { const prev = c.line; c.axis = other; c.line = Lc; c.pos = prev; }
  c.dir = best.dir;
}
function aimPolice(c) {
  const T = c.target = nearestRoadPoint(wanted.lx, wanted.lz);
  if (c.axis === T.axis && c.line === T.line) c.dir = Math.sign(T.pos - c.pos) || 1;
  else { const tx = T.axis === "x" ? T.pos : T.line, tz = T.axis === "x" ? T.line : T.pos; c.dir = Math.sign((c.axis === "x" ? tx : tz) - c.pos) || 1; }
  if (!canGo(c.axis, c.line, c.pos, c.dir)) c.dir = -c.dir;
}
function deployCops(c) {
  const [x, z] = laneXZ(c);
  for (let i = 0; i < 2; i++) { const ox = c.axis === "x" ? (i ? -1.5 : 1.5) : (i ? -2.2 : 2.2), oz = c.axis === "x" ? (i ? 2.2 : -2.2) : (i ? -1.5 : 1.5); const px = x + ox, pz = z + oz; spawnActor("police", free(px, pz, 0, .3, D) ? px : x, free(px, pz, 0, .3, D) ? pz : z + 3, { state: "chase", home: { x, z } }); }
}

/* =====================================================================
   RECHERCHE POLICIÈRE (étoiles)
   ===================================================================== */
const wanted = { stars: 0, seen: 0, lx: 0, lz: 0, arrest: 0, dispatchT: 0 };
function crime(level, reason) {
  if (P.dead || G.over || P.zone === "studio") return;
  const before = wanted.stars;
  wanted.stars = clamp(Math.max(wanted.stars, level), 0, 5); wanted.seen = now(); wanted.lx = P.x; wanted.lz = P.z;
  if (wanted.stars > before) { toast("★ Recherché : " + reason, "bad"); G.heat = clamp(G.heat + 8 * (wanted.stars - before), 0, 100); }
  hudStars();
}
function updateWanted(dt) {
  if (wanted.stars === 0 || P.zone !== "lilas") { if (sirenG) sirenG.gain.value = 0; wanted.arrest = 0; $("stars").classList.remove("blink"); return; }
  const t = now(), unseen = t - wanted.seen;
  $("stars").classList.toggle("blink", unseen > 3);
  if (unseen > 14 + wanted.stars * 5) { wanted.stars--; wanted.seen = t; toast(wanted.stars ? "La police perd ta trace… (" + wanted.stars + " ★)" : "Tu as semé la police.", "good"); hudStars(); if (!wanted.stars) { cars.filter(c => c.police).forEach(c => { c.arrived = false; c.leaving = true; c.speed = 11; }); actors.filter(a => a.kind === "police" && a.state === "chase").forEach(a => a.state = "leave"); } }
  // renforts
  wanted.dispatchT -= dt;
  const units = cars.filter(c => c.police && !c.leaving).length;
  if (wanted.dispatchT <= 0 && units < Math.min(5, wanted.stars + (wanted.stars >= 3 ? 1 : 0))) { const c = spawnCar(true); if (c) aimPolice(c); wanted.dispatchT = (7 - wanted.stars) * (posh() ? .6 : 1); }
  if (wanted.stars >= 3 && actors.filter(a => a.kind === "police" && a.alive).length < wanted.stars * 2 && Math.random() < dt * .3) { const s = nearestSidewalkSpot(P, 30, 55); if (s) spawnActor("police", s.x, s.z, { state: "chase" }); }
  if (wanted.arrest > 0 && !actors.some(a => a.kind === "police" && a.alive && Math.hypot(a.x - P.x, a.z - P.z) < 1.8)) wanted.arrest = Math.max(0, wanted.arrest - dt);
  // sirène
  if (sirenO && AC) { let dmin = 999; cars.forEach(c => { if (c.police) { const [x, z] = laneXZ(c); dmin = Math.min(dmin, Math.hypot(x - P.x, z - P.z)); } }); sirenG.gain.value = clamp(1 - dmin / 120, 0, 1) * .05; sirenO.frequency.value = 600 + 250 * (Math.floor(AC.currentTime * 1.6) % 2); }
}
// contrôle si on transporte de la marchandise illégale
let checkT = 0;
function contrabandCheck(dt) {
  if (!P.carrying || !P.carrying.illegal || wanted.stars > 0) return;
  checkT -= dt; if (checkT > 0) return; checkT = 1;
  if (actors.some(a => a.kind === "police" && a.alive && Math.hypot(a.x - P.x, a.z - P.z) < 12 && los(a.x, 1.6, a.z, P.x, P.y + 1.4, P.z)) && Math.random() < .25) crime(2, "Contrôle : marchandise illégale repérée");
}

/* --- arrestation, hôpital --- */
function bigMsg(t, p, cb) { $("big-t").textContent = t; $("big-p").textContent = p; $("big").classList.remove("hidden"); setTimeout(() => { $("big").classList.add("hidden"); cb && cb(); }, 3200); }
function loseStuff() { P.weapons = { fists: true }; P.ammo = {}; equip("fists"); P.carrying = null; }
function clearHostiles() { actors.filter(a => a.hostile || a.kind === "police" || a.state === "mugger").forEach(a => removeActor(a)); cars.filter(c => c.police).forEach(removeCar); wanted.stars = 0; wanted.arrest = 0; hudStars(); }
function busted() {
  if (P.dead) return; if (PV) exitCar(true); P.dead = true; closeAll();
  const fine = Math.round(Math.max(100, G.cash * .2)); G.cash = Math.max(0, G.cash - fine); G.heat = clamp(G.heat + 20, 0, 100);
  if (G.mission) missionFail("Arrêté : mission ratée.");
  bigMsg("ARRÊTÉ", "Garde à vue, armes saisies, amende de " + fmt(fine) + ".", () => { loseStuff(); clearHostiles(); advance(12); P.hp = 100; P.dead = false; setZone("lilas", D.respawn.police); hudBars(); });
}
function die(src) {
  if (PV) exitCar(true); P.dead = true; closeAll();
  const bill = Math.round(Math.max(60, G.cash * .15)); G.cash = Math.max(0, G.cash - bill);
  if (G.mission) missionFail("Hospitalisé : mission ratée.");
  bigMsg("HOSPITALISÉ", "Soins facturés " + fmt(bill) + ". Tes armes ont disparu.", () => { loseStuff(); clearHostiles(); advance(6); P.hp = 100; P.armor = 0; P.dead = false; setZone("lilas", D.respawn.hospital); hudBars(); });
}
/* racket */
function mugging(a) {
  const amt = Math.round(clamp(G.cash * .25, 20, 400));
  panel("Racket", "<p>« Ton portefeuille. Vite. » Ils sont " + (actors.filter(o => o.state === "mugger" && o.alive).length) + ".</p>", [
    { l: "Donner " + fmt(amt), c: "big", f: () => { G.cash = Math.max(0, G.cash - amt); toast("Tu perds " + fmt(amt) + ".", "bad"); actors.filter(o => o.state === "mugger").forEach(o => { o.state = "leave"; o.hostile = false; o.tx = o.x + 40; }); setTimeout(() => actors.filter(o => o.state === "leave" && o.kind === "gang").forEach(removeActor), 6000); hud(); } },
    { l: "Refuser", c: "ghost", f: () => { actors.filter(o => o.state === "mugger").forEach(o => { o.hostile = true; o.state = Math.random() < .5 ? "mug" : "fight"; if (o.state === "fight") { o.weapon = "pistol"; const gm = ACT.gunModel("pistol"); gm.rotation.x = PI / 2; o.ch.hand.add(gm); } else o.weapon = null; }); toast("Ils passent à l'attaque !", "bad"); } }
  ]);
}
let mugT = 60;
function randomEvents(dt) {
  if (P.zone !== "lilas" || P.dead || G.mission && G.mission.kind === "deal") return;
  mugT -= dt; if (mugT > 0) return; mugT = rnd(70, 140);
  if (env.night > .5 && Math.random() < .55 && G.cash > 40) {
    const s = spawnNear(P, 20, 30); if (!s) return;
    const n = 2 + (Math.random() < .4 ? 1 : 0);
    for (let i = 0; i < n; i++) spawnActor("gang", s.x + rnd(-1, 1), s.z + rnd(-1, 1), { state: "mugger", weapon: null });
  }
}

/* =====================================================================
   ARMES DU JOUEUR
   ===================================================================== */
let firing = false;
/* douilles, impacts */
const shellM = new THREE.MeshStandardMaterial({ color: 0xc9a23a, metalness: 1, roughness: .3 }), shellG = new THREE.CylinderGeometry(.006, .006, .022, 6);
const shells = [];
function ejectShell() {
  const s = new THREE.Mesh(shellG, shellM); s.position.copy(vm.localToWorld(new THREE.Vector3(.03, .04, -.15)));
  const r = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  s.userData.v = r.multiplyScalar(rnd(1.5, 2.5)).add(new THREE.Vector3(0, rnd(1.5, 2.5), 0)); s.userData.t = 1.4; scene.add(s); shells.push(s);
  if (shells.length > 40) scene.remove(shells.shift());
}
function updateShells(dt) { for (let i = shells.length - 1; i >= 0; i--) { const s = shells[i], u = s.userData; u.t -= dt; u.v.y -= 9.8 * dt; s.position.addScaledVector(u.v, dt); s.rotation.x += dt * 20; s.rotation.z += dt * 13; const gy = (zone === D ? sidewalkAt(s.position.x, s.position.z) : 0) + .01; if (s.position.y < gy) { s.position.y = gy; u.v.multiplyScalar(.3); u.v.y = Math.abs(u.v.y) * .4; } if (u.t <= 0) { scene.remove(s); shells.splice(i, 1); } } }
const holeTex = TX.tex(TX.canvas(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, "rgba(10,10,10,1)"); r.addColorStop(.25, "rgba(30,28,25,.9)"); r.addColorStop(.6, "rgba(60,55,50,.35)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
const holeM = new THREE.MeshBasicMaterial({ map: holeTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), holeG = new THREE.PlaneGeometry(.12, .12);
const bloodM = new THREE.MeshBasicMaterial({ map: TX.glow("rgba(90,0,0,1)"), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, opacity: .85 });
const decals = [];
function decal(p, n, mat, size) {
  const m = new THREE.Mesh(holeG, mat); m.position.copy(p).addScaledVector(n, .015); m.lookAt(p.clone().add(n)); if (size) m.scale.setScalar(size); m.rotation.z = Math.random() * 6;
  scene.add(m); decals.push(m); if (decals.length > 90) scene.remove(decals.shift());
}
function shoot(o, dir0, w, fromCar) {
  let hitAny = false;
  for (let p = 0; p < (w.pellets || 1); p++) {
    const spread = w.spread * (aiming && !fromCar ? .35 : 1) * (keys.ShiftLeft && !fromCar ? 1.8 : 1) * (fromCar ? 2 : 1);
    const d = dir0.clone().add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(spread)).normalize();
    const wallT = rayBlocks(o.x, o.y, o.z, d.x, d.y, d.z, 140), wn = rbN.clone();
    const groundT = d.y < 0 ? (o.y - .05) / -d.y : 999;
    let best = Math.min(wallT, groundT), victim = null, head = false;
    for (const a of actors) {
      if (!a.alive) continue;
      const dxz = Math.hypot(d.x, d.z) || 1e-6, ax = a.x - o.x, az = a.z - o.z;
      const th = (ax * d.x + az * d.z) / (dxz * dxz); if (th < 0) continue;
      const cx = o.x + d.x * th - a.x, cz = o.z + d.z * th - a.z, dist = Math.hypot(cx, cz), r = .34;
      if (dist > r) continue;
      const tE = th - Math.sqrt(r * r - dist * dist) / dxz; if (tE > best) continue;
      const y = o.y + d.y * tE, base = sidewalkAt(a.x, a.z), H = 1.9 * a.ch.k;
      if (y < base || y > base + H) continue;
      best = tE; victim = a; head = y > base + H - .3;
    }
    const end = o.clone().addScaledVector(d, Math.min(best, 140));
    const start = fromCar ? o.clone().addScaledVector(d, 1.2) : vm.localToWorld(muzzle.position.clone());
    tracer(start, end);
    if (victim) { damageActor(victim, w.dmg, head); hitAny = true; }
    else if (best < 140) { puff(end); if (zone === D) decal(end, best === groundT ? new THREE.Vector3(0, 1, 0) : wn, holeM); }
  }
  if (hitAny) { $("cross").classList.add("hit"); setTimeout(() => $("cross").classList.remove("hit"), 120); }
}
function tryFire() {
  if (!G.started || uiOpen || P.dead || P.cool > 0 || P.reload > 0 || (P.swap || 0) > 0) return;
  const w = WEAPONS[P.cur];
  if (PV && (!w.driveby)) return;
  if (w.melee) { P.cool = w.rate; P.recoil = .35; melee(w); return; }
  const am = P.ammo[P.cur]; if (!am || am.mag <= 0) { if (am && am.res > 0) reload(); else toast("Plus de munitions."); P.cool = .3; return; }
  am.mag--; P.cool = w.rate; P.recoil = 1; P.lastShot = now();
  sfx(P.cur === "rifle" ? "smg" : P.cur, 0);
  if (PV) { // tir depuis la voiture
    const d = new THREE.Vector3(); cam.getWorldDirection(d); const o = new THREE.Vector3(PV.x, 1.35, PV.z);
    shoot(o, d, w, true); noise(P.x, P.z, w.loud || 40, true); hudWeapon(); return;
  }
  muzzle.material.opacity = 1; muzzle.material.rotation = Math.random() * 6; muzzleL.intensity = 5;
  const gm = vmModels[P.cur].userData.gun; if (gm && gm.userData.slide) gm.userData.slide.position.z = -.04;
  if (P.cur !== "shotgun") ejectShell(); else setTimeout(() => { if (gm && gm.userData.pump) { gm.userData.pump.position.z = .22; ejectShell(); } }, 260);
  const o = cam.getWorldPosition(new THREE.Vector3()), dir0 = new THREE.Vector3(); cam.getWorldDirection(dir0);
  shoot(o, dir0, w, false);
  noise(P.x, P.z, w.loud || 40, true);
  hudWeapon();
}
function melee(w) {
  sfx("punch", 0);
  let best = null, bd = 99;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  for (const a of actors) { if (!a.alive) continue; const dx = a.x - P.x, dz = a.z - P.z, d = Math.hypot(dx, dz); if (d < w.range && (dx * fx + dz * fz) / (d || 1) > .5 && d < bd) { bd = d; best = a; } }
  if (best) {
    damageActor(best, w.dmg, false); sfx("hit", 0);
    if (best.kind === "debtor" && G.mission && G.mission.kind === "debt" && best.alive) debtPaid(best);
    if (best.kind === "civ" && best.alive) { best.fear = 8; }
  }
}
function reload() { const w = WEAPONS[P.cur], am = P.ammo[P.cur]; if (!am || w.melee || am.mag >= w.mag || am.res <= 0 || P.reload > 0) return; P.reload = 1.4; P.reloadT = 0; setTimeout(() => { if (P.cur !== Object.keys(WEAPONS).find(k => WEAPONS[k] === w)) return; const n = Math.min(w.mag - am.mag, am.res); am.mag += n; am.res -= n; P.reload = 0; hudWeapon(); }, 1400); }
function cycleWeapon(d) { const owned = Object.keys(WEAPONS).filter(k => P.weapons[k]); const i = owned.indexOf(P.cur); equip(owned[(i + d + owned.length) % owned.length]); }

/* =====================================================================
   CONTRÔLES
   ===================================================================== */
let distT = 0, curDist = null;
const DIST_INTRO = { hauts: "Les Hauts. Villas, caméras et patrouilles : ici, la police arrive vite et les passants ont de quoi payer.", indus: "Zone industrielle. Usines, gare de fret et port. Le Garage du Port rachète les voitures volées.", affaires: "Quartier d'affaires. Tours de verre, Banque du Sud et Grand Hôtel. L'argent propre circule ici… et se dépose à la banque." };
const keys = {}; let locked = false, uiOpen = false, dragging = false, lx = 0, ly = 0;
addEventListener("keydown", e => {
  keys[e.code] = true;
  if (!G.started) return;
  if (e.code === "Space") { e.preventDefault(); if (!uiOpen && P.onGround && !PV) { P.vy = 5.2; P.onGround = false; } }
  if (uiOpen && e.code !== "Escape" && e.code !== "KeyT" && !(e.code === "KeyC" && mapOpen)) return;
  if (e.code === "KeyE") interact();
  if (e.code === "KeyF") { firing = true; tryFire(); }
  if (e.code === "KeyR") reload();
  if (e.code === "KeyM") showMission();
  if (e.code === "KeyC" && !G.over && !P.dead) toggleMap();
  if (/^Digit[1-7]$/.test(e.code)) { const k = Object.keys(WEAPONS).find(n => WEAPONS[n].key === +e.code.slice(5)); if (k && P.weapons[k]) equip(k); }
  if (e.code === "KeyT" && !G.over && !P.dead) { if (uiOpen && !$("ov-phone").classList.contains("hidden")) closeAll(); else if (!uiOpen) openPhone(); }
  if (e.code === "KeyG") { HIGH = !HIGH; try { localStorage.setItem("combine-q", HIGH ? "high" : "low"); } catch (_) {} applyQuality(); toast("Graphismes : " + (HIGH ? "élevés" : "rapides")); }
  if (e.code === "Escape" && uiOpen && !G.over && !P.dead) closeAll();
});
addEventListener("keyup", e => { keys[e.code] = false; if (e.code === "KeyF") firing = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; firing = false; });
document.addEventListener("pointerlockchange", () => { locked = document.pointerLockElement === cv; });
cv.addEventListener("mousedown", e => {
  cv.focus(); if (!G.started || uiOpen) return;
  if (!locked) { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (_) {} dragging = true; lx = e.clientX; ly = e.clientY; }
  else if (e.button === 0) { firing = true; tryFire(); }
  else if (e.button === 2) aiming = true;
});
cv.addEventListener("contextmenu", e => e.preventDefault());
addEventListener("mouseup", e => { dragging = false; if (e.button === 2) aiming = false; else firing = false; });
addEventListener("keydown", e => { if (e.code === "KeyQ" && G.started && !uiOpen) aiming = true; });
addEventListener("keyup", e => { if (e.code === "KeyQ") aiming = false; });
addEventListener("mousemove", e => {
  if (uiOpen) return; let dx = 0, dy = 0;
  if (locked) { dx = e.movementX; dy = e.movementY; } else if (dragging) { dx = e.clientX - lx; dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; } else return;
  if (PV) { camOff = clamp(camOff - dx * .004, -2.6, 2.6); return; }
  P.yaw -= dx * .0022; P.pitch = clamp(P.pitch - dy * .0022, -1.4, 1.4);
});
addEventListener("wheel", e => { if (G.started && !uiOpen) cycleWeapon(e.deltaY > 0 ? 1 : -1); }, { passive: true });

const ray = new THREE.Raycaster(); let target = null, targetObj = null;
const PROMPTS = {
  laptop: "Allumer l'ordinateur", phone: "Regarder le téléphone", mail: "Lire le courrier", bed: "Dormir jusqu'au matin", fridge: "Ouvrir le frigo",
  door: "Sortir dans la rue", window: "Regarder dehors", enter: "Rentrer chez moi", epicerie: "Entrer dans l'épicerie", kebab: "Commander au kebab",
  tabac: "Entrer au tabac", bus: "Consulter l'abribus", npc: "Parler", cop: "Parler au policier", basket: "Regarder le terrain", fire: "Se réchauffer", barrier: "Lire le panneau",
  armurerie: "Entrer à l'armurerie", clinique: "Se faire soigner", commissariat: "Entrer au commissariat", bar: "Entrer au bar", pharmacie: "Entrer à la pharmacie", mission: "Parler", clerk: "Parler au vendeur", exitShop: "Sortir"
};
function findAct(o) { while (o) { if (o.userData && o.userData.act) return o; o = o.parent; } return null; }

/* =====================================================================
   BOUCLE
   ===================================================================== */
let last = performance.now(), lampTimer = 0, bobT = 0;
function step(dt) {
  clockMs += dt * 1000;
  if (G.started && !G.over && !P.dead && PV) { drive(dt); advance(dt * (uiOpen ? .35 : 1) / SEC_PER_HOUR); if (now() - P.lastHit > 6 && P.hp < 40) { P.hp = Math.min(40, P.hp + dt * 2); hudBars(); } updateActors(dt); updateCars(dt); population(dt); updateWanted(dt); contrabandCheck(dt); updateMission(dt); hudWeapon(); return; }
  if (engG && !PV) engG.gain.value = 0;
  if (G.started && !G.over && !P.dead) {
    const sprint = keys.ShiftLeft || keys.ShiftRight, spd = (sprint ? 5.6 : 2.8) * (P.carrying && P.carrying.heavy ? .8 : 1) * dt; let mx = 0, mz = 0;
    if (!uiOpen) { if (keys.KeyW || keys.ArrowUp) mz -= 1; if (keys.KeyS || keys.ArrowDown) mz += 1; if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1; }
    if (mx || mz) {
      const l = Math.hypot(mx, mz); mx /= l; mz /= l; const s = Math.sin(P.yaw), c = Math.cos(P.yaw);
      const nx = P.x + (mx * c + mz * s) * spd, nz = P.z + (-mx * s + mz * c) * spd;
      const stuck = !free(P.x, P.z, P.y);
      if (stuck || free(nx, P.z, P.y)) P.x = nx; if (stuck || free(P.x, nz, P.y)) P.z = nz;
      if (P.onGround) bobT += dt * (sprint ? 13 : 8.5);
    }
    // gravité et saut
    const gY = groundAt(P.x, P.z, P.y);
    P.vy -= 15 * dt; P.y += P.vy * dt;
    if (P.y <= gY) { P.y = gY; P.vy = 0; P.onGround = true; } else P.onGround = P.y - gY < .02;
    advance(dt * (uiOpen ? .35 : 1) / SEC_PER_HOUR);
    // armes
    P.cool -= dt; P.recoil = Math.max(0, P.recoil - dt * 7); P.swap = Math.max(0, (P.swap || 0) - dt); if (P.reload > 0) P.reloadT = (P.reloadT || 0) + dt;
    if (firing && WEAPONS[P.cur].auto) tryFire();
    if (now() - P.lastHit > 6 && P.hp < 40) { P.hp = Math.min(40, P.hp + dt * 2); hudBars(); }
    updateActors(dt); updateCars(dt); population(dt); if (window.ANIMALS) ANIMALS.update(dt, P, zone === D, env.night > .55); updateWanted(dt); contrabandCheck(dt); randomEvents(dt); updateMission(dt);
  }
}
function loop(t) {
  const raw = (t - last) / 1000, dt = Math.max(0, Math.min(.05, raw)); last = t;
  if (raw > 0 && raw < .5) { ftAvg = ftAvg * .95 + raw * .05; resT -= raw; if (resT <= 0) { resT = 1.5; if (ftAvg > 1 / 38 && resScale > .55) { resScale = Math.max(.55, resScale - .1); applyQuality(); } else if (ftAvg < 1 / 57 && resScale < 1) { resScale = Math.min(1, resScale + .05); applyQuality(); } } }
  step(dt);
  // caméra
  if (PV) {
    const ch = PV.h + camOff, back = 6.8, ux = -Math.cos(ch), uz = Math.sin(ch);
    let dist = back; const hitT = rayBlocks(PV.x, 2.2, PV.z, ux, 0, uz, back); if (hitT < back) dist = Math.max(1.5, hitT - .4);
    tmpV.set(PV.x + ux * dist, 2.5 + Math.min(1, Math.abs(PV.v) / 30) * .6, PV.z + uz * dist);
    if (!PV.camInit) { cam.position.copy(tmpV); PV.camInit = true; } else cam.position.lerp(tmpV, 1 - Math.exp(-dt * 7));
    cam.position.x += (Math.random() - .5) * shake * .3; cam.position.y += (Math.random() - .5) * shake * .3; shake = Math.max(0, shake - dt * 2);
    cam.lookAt(PV.x + Math.cos(PV.h) * 3, 1.3, PV.z - Math.sin(PV.h) * 3);
    camOff *= Math.exp(-dt * 1.5);
  } else {
  cam.position.set(P.x, P.y + 1.65 + Math.sin(bobT) * .03, P.z);
  cam.rotation.set(P.pitch + Math.abs(Math.cos(bobT)) * .004 + P.recoil * .03, P.yaw, 0);
  if (shake > 0) { cam.position.x += (Math.random() - .5) * shake * .2; cam.position.y += (Math.random() - .5) * shake * .2; shake = Math.max(0, shake - dt * 2); }
  }
  const wv = WEAPONS[P.cur], vp = VMP[P.cur] || VMP.fists, canAds = !!vp.ads && !PV && !P.reload;
  adsT += ((aiming && canAds ? 1 : 0) - adsT) * Math.min(1, dt * 12);
  const hp = vp.hip, ap = vp.ads || vp.hip, bobA = 1 - adsT * .85;
  const rl = P.reload > 0 ? Math.sin(Math.min(1, (P.reloadT || 0) / 1.4) * PI) : 0;
  vm.position.set(hp[0] + (ap[0] - hp[0]) * adsT + Math.sin(bobT * .5) * .01 * bobA, hp[1] + (ap[1] - hp[1]) * adsT + Math.abs(Math.cos(bobT * .5)) * .008 * bobA - rl * .14 - (P.swap || 0) * .8, hp[2] + (ap[2] - hp[2]) * adsT + P.recoil * (wv.melee ? -.08 : .05));
  vm.rotation.set(P.recoil * (wv.melee ? -.9 : .1) + rl * .5, wv.melee ? P.recoil * .4 : 0, rl * .6);
  const gmv = vmModels[P.cur].userData.gun; if (gmv) { if (gmv.userData.slide) gmv.userData.slide.position.z *= Math.exp(-dt * 25); if (gmv.userData.pump) gmv.userData.pump.position.z += (.3 - gmv.userData.pump.position.z) * Math.min(1, dt * 8); }
  const fov = 72 - adsT * 18; if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  $("cross").style.opacity = 1 - adsT * .5;
  updateShells(dt);
  muzzle.material.opacity *= .6; muzzleL.intensity *= .5;
  sky.position.copy(cam.position); stars.position.copy(cam.position);
  updateWeather(dt); updateEnv(); updateFx(dt);
  hurtT = Math.max(0, hurtT - dt); $("hurt").style.opacity = Math.max(hurtT, P.hp < 30 ? .35 + Math.sin(clockMs / 200) * .1 : 0);
  grade.uniforms.hurt.value = P.hp < 25 ? .5 : 0;
  if (zone === D) {
    sun.position.set(P.x + lightDir.x * 150, lightDir.y * 150, P.z + lightDir.z * 150); sun.target.position.set(P.x, 0, P.z);
    lampTimer -= dt;
    if (lampTimer < 0) { lampTimer = .25; const ls = D.lamps.map(l => ({ l, d: (l.x - P.x) ** 2 + (l.z - P.z) ** 2 })).sort((a, b) => a.d - b.d); lampPool.forEach((pl, i) => { const L = ls[i]; if (!L) return; pl.position.set(L.l.x, 6.6, L.l.z); pl.userData.broken = !!L.l.broken; }); }
    lampPool.forEach(pl => pl.intensity = env.night > .4 ? (pl.userData.broken ? (Math.random() < .8 ? 1.6 : 0) : 1.6) : 0);
    drawMinimap();
    autoT -= dt; if (autoT <= 0) { autoT = 120; if (saveGame(true)) toast("Sauvegarde automatique."); }
    distT -= dt; if (distT <= 0) { distT = .5; const di = districtOf(P.x, P.z); if (di.id !== curDist) { curDist = di.id; $("loc").textContent = di.name; if (!G.seen[di.id] && di.id !== "lilas") { G.seen[di.id] = true; toast(DIST_INTRO[di.id]); } } }
  } else lampPool.forEach(pl => pl.intensity = 0);
  zone.update(dt, clockMs, env, G, P);
  if (G.started && !uiOpen && !P.dead && PV) { const pr = $("prompt"); pr.innerHTML = nearGarage() ? "<kbd>E</kbd>Vendre la voiture au garage (" + fmt(carValue()) + ")" : "<kbd>E</kbd>Sortir du véhicule"; pr.classList.remove("hidden"); target = null; }
  else if (G.started && !uiOpen && !P.dead) {
    ray.far = zone.indoor ? (zone === ZONES.studio ? 2.3 : 3) : 3.2; ray.setFromCamera({ x: 0, y: 0 }, cam);
    const near8 = o => { const p = o.parent === D.group || zone !== D ? o.position : (o.userData.wp || (o.userData.wp = o.getWorldPosition(new THREE.Vector3()))); return zone !== D || Math.abs(p.x - P.x) < 9 && Math.abs(p.z - P.z) < 9; };
    const hits = ray.intersectObjects(zone === D ? zone.acts.concat(actorActs, carActs).filter(near8) : zone.acts, true), hit = hits[0];
    targetObj = hit ? findAct(hit.object) : null; target = targetObj ? targetObj.userData.act : null;
    const ph = hits.find(h => { const o = findAct(h.object); return o && o.userData.act === "phone"; });
    if (ph && hit && ph.distance - hit.distance < .25) { targetObj = findAct(ph.object); target = "phone"; }
    const pr = $("prompt");
    const armed = !WEAPONS[P.cur].melee && P.ammo[P.cur];
    if (armed && targetObj && targetObj.userData.actor && targetObj.userData.actor.kind === "civ" && targetObj.userData.actor.alive) { const ac = targetObj.userData.actor; if (!ac.robbed) ac.hands = Math.max(ac.hands || 0, 1.5); }
    if (armed && aiming && zone === D) { ray.far = 15; const h2 = ray.intersectObjects(actorActs, true)[0]; if (h2) { const ac2 = findAct(h2.object); const aa = ac2 && ac2.userData.actor; if (aa && aa.kind === "civ" && aa.alive && !aa.robbed) aa.hands = Math.max(aa.hands || 0, 1.5); } }
    updateRob(dt);
    if (target) { const a = targetObj.userData.actor; if (target === "clerk" && armed && !G.rob) { pr.innerHTML = "<kbd>E</kbd>Braquer la caisse"; pr.classList.remove("hidden"); } else if (target === "npc" && a && a.hands > 0 && armed) { pr.innerHTML = "<kbd>E</kbd>Braquer"; pr.classList.remove("hidden"); } else { pr.innerHTML = "<kbd>E</kbd>" + esc(target === "car" ? carLabel(targetObj) : a && a.label ? a.label : PROMPTS[target] || "Interagir"); pr.classList.remove("hidden"); } } else pr.classList.add("hidden");
  }
  grade.uniforms.time.value = (clockMs / 1000) % 100;
  composer.render();
  requestAnimationFrame(loop);
}


/* =====================================================================
   VÉHICULES : voler, conduire, percuter, exploser
   ===================================================================== */
let PV = null, camOff = 0, shake = 0;
const carActs = [];
function makeEnterable(g, veh) { g.userData.act = "car"; g.userData.veh = veh; if (!carActs.includes(g)) carActs.push(g); }
function unEnterable(g) { g.userData.act = null; const i = carActs.indexOf(g); if (i >= 0) carActs.splice(i, 1); }
D.parked.forEach(c => { if (c.drivable) makeEnterable(c.g, { m: c, block: c.block, hp: 100, police: c.police }); });
function carLabel(g) { const u = g.userData.veh; return u.traffic ? (u.traffic.police ? "Voler la voiture de police" : "Voler la voiture (éjecter le conducteur)") : u.police ? "Voler la voiture de police" : "Voler la voiture"; }
function enterCar(g) {
  if (P.carrying && P.carrying.heavy === undefined && false) return;
  const u = g.userData.veh; let police = !!u.police;
  if (u.traffic) {
    const c = u.traffic; police = c.police; const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1);
    const [x, z] = laneXZ(c), ex = spawnNear({ x, z }, 2, 4);
    if (ex) { const dr = spawnActor(c.police ? "police" : "civ", ex.x, ex.z, { state: c.police ? "chase" : "idle" }); if (!c.police) { dr.fear = 10; dr.fx = x; dr.fz = z; } }
  } else { const bi = D.blocks.indexOf(u.block); if (bi >= 0) { D.blocks.splice(bi, 1); buildGrid(D); } }
  unEnterable(g);
  PV = { m: u.traffic ? u.traffic.m : u.m, g, x: g.position.x, z: g.position.z, h: g.rotation.y, v: 0, hp: u.hp || 100, police, steer: 0, smoke: null };
  if (u.traffic) PV.m = u.traffic.m; else PV.m = u.m.g ? u.m : u.m;
  vm.visible = false; camOff = 0;
  const copSees = actors.some(a => a.kind === "police" && a.alive && Math.hypot(a.x - P.x, a.z - P.z) < 35 && los(a.x, 1.6, a.z, P.x, 1.4, P.z));
  if (police) crime(Math.max(2, wanted.stars), "Vol d'une voiture de police");
  else if (copSees) crime(Math.max(2, wanted.stars), "Vol de voiture sous les yeux de la police");
  else if (u.traffic || (actors.some(a => a.kind === "civ" && a.alive && Math.hypot(a.x - P.x, a.z - P.z) < 20) && Math.random() < .5)) crime(Math.max(1, wanted.stars), "Vol de voiture signalé");
  toast("E pour sortir · Espace : frein à main", "");
  hudWeapon();
}
function parkBlock(v) { const c = Math.abs(Math.cos(v.h)), s = Math.abs(Math.sin(v.h)), hx = 2.1 * c + .95 * s, hz = 2.1 * s + .95 * c; const b = [v.x - hx, v.x + hx, v.z - hz, v.z + hz, 1.5]; D.blocks.push(b); buildGrid(D); return b; }
function exitCar(force) {
  const v = PV; if (!v) return;
  const fx = Math.cos(v.h), fz = -Math.sin(v.h), sx = -fz, sz = fx;
  let ok = false;
  for (const k of [2.3, -2.3, 3.2, -3.2]) { const x = v.x + sx * k, z = v.z + sz * k; if (free(x, z, 0, .3, D)) { P.x = x; P.z = z; ok = true; break; } }
  if (!ok) for (const k of [3.2, -3.2]) { const x = v.x + fx * k, z = v.z + fz * k; if (free(x, z, 0, .3, D)) { P.x = x; P.z = z; ok = true; break; } }
  if (!ok && !force) { toast("Impossible de sortir ici.", "bad"); return; }
  PV = null; vm.visible = true; if (engG) engG.gain.value = 0;
  if (v.hp > 0) makeEnterable(v.g, { m: v.m, block: parkBlock(v), hp: v.hp, police: v.police }); else parkBlock(v);
  P.y = 0; P.pitch = 0; hudWeapon();
}
const fireTex = TX.glow("rgba(255,120,30,1)"), smokeTex = TX.smoke();
function explode(v) {
  const g = v.g; g.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.color && o.material.color.setHex(0x161412); if (o.material.emissive) o.material.emissive.setHex(0); o.material.metalness = 0; o.material.roughness = 1; } });
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireTex, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true, opacity: .55 })); fl.position.set(v.x, 1.3, v.z); fl.scale.set(2.2, 2.8, 1); D.group.add(fl);
  const L = new THREE.PointLight(0xff7a2a, 6, 25, 2); L.position.set(v.x, 2.5, v.z); D.group.add(L);
  fx.push({ o: fl, t: 18, fire: L });
  sfx("shotgun", 0); sfx("shotgun", 0); shake = .8;
  actors.forEach(a => { if (a.alive && Math.hypot(a.x - v.x, a.z - v.z) < 5) damageActor(a, 200, false); });
  if (PV === v) { exitCar(true); const fx2 = Math.cos(v.h), fz2 = -Math.sin(v.h); for (const k of [4, -4]) { const x = v.x - fz2 * k, z = v.z + fx2 * k; if (free(x, z, 0, .3, D)) { P.x = x; P.z = z; break; } } hurtPlayer(45, "explosion"); }
  else if (Math.hypot(P.x - v.x, P.z - v.z) < 5) hurtPlayer(55, "explosion");
  if (G.mission && G.mission.data.car === v.m) missionFail("La voiture commandée a été détruite.");
}
let engO = null, engG = null;
function engineAudio(v) {
  if (!AC) return;
  if (!engO) { engO = AC.createOscillator(); engO.type = "sawtooth"; const f = AC.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 500; engG = AC.createGain(); engG.gain.value = 0; engO.connect(f); f.connect(engG); engG.connect(AC.destination); engO.start(); }
  engO.frequency.value = 45 + Math.abs(v) * 5.5; engG.gain.value = .045;
}
function drive(dt) {
  const v = PV; let thr = 0, st = 0;
  if (!uiOpen) { if (keys.KeyW || keys.ArrowUp) thr = 1; if (keys.KeyS || keys.ArrowDown) thr = -1; if (keys.KeyA || keys.ArrowLeft) st = 1; if (keys.KeyD || keys.ArrowRight) st = -1; }
  const hand = keys.Space || keys.ShiftLeft || keys.ShiftRight;
  if (thr > 0) v.v += (v.v < 0 ? 16 : 9.5 * (1 - v.v / 34)) * dt;
  else if (thr < 0) v.v -= (v.v > 0 ? 18 : 6) * dt;
  else v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v), 2.5 * dt);
  if (hand) v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v), 13 * dt);
  v.v = clamp(v.v, -7, v.hp < 30 ? 16 : 31);
  v.steer += (st - v.steer) * Math.min(1, dt * 7);
  const grip = clamp(Math.abs(v.v) / 5, 0, 1) * (1.7 / (1 + Math.abs(v.v) * .045)) * (hand ? 1.7 : 1) * (1 - WX.amt * .2);
  v.h += v.steer * grip * Math.sign(v.v || 1) * dt;
  const fx = Math.cos(v.h), fz = -Math.sin(v.h);
  const nx = v.x + fx * v.v * dt, nz = v.z + fz * v.v * dt;
  const ok = (x, z) => free(x + fx * 1.55, z + fz * 1.55, 0, .9, D) && free(x - fx * 1.55, z - fz * 1.55, 0, .9, D);
  if (ok(nx, nz)) { v.x = nx; v.z = nz; }
  else { const imp = Math.abs(v.v); if (imp > 4) { v.hp -= imp * 1.7; sfx("hit", 0); shake = Math.min(.6, imp / 30); if (imp > 15) hurtPlayer(imp * .5, "crash"); } v.v *= -.25; }
  // piétons percutés
  for (const a of actors) { if (!a.alive) continue; const d = Math.hypot(a.x - v.x, a.z - v.z); if (d < 2 && Math.abs(v.v) > 3) { damageActor(a, Math.abs(v.v) * 6.5, false); a.fear = 8; const nx2 = a.x + fx * Math.sign(v.v) * 1.8, nz2 = a.z + fz * Math.sign(v.v) * 1.8; if (free(nx2, nz2, 0, .3, D)) { a.x = nx2; a.z = nz2; } v.v *= .88; } }
  // autres voitures
  for (const c of cars) { const [x, z] = laneXZ(c); if (Math.hypot(x - v.x, z - v.z) < 3.3 && Math.abs(v.v) > 2) { const imp = Math.abs(v.v); v.x -= fx * v.v * dt * 2; v.z -= fz * v.v * dt * 2; v.v *= -.3; v.hp -= imp * 1.3; c.stop = 2; sfx("hit", 0); shake = .3; if (c.police) crime(Math.max(2, wanted.stars), "Collision avec la police"); } }
  v.g.position.set(v.x, 0, v.z); v.g.rotation.y = v.h;
  if (v.m.wheels) v.m.wheels.forEach(w => w.rotation.z -= v.v * dt * 2.9);
  if (v.m.lights) { v.m.lights.hl.emissiveIntensity = env.night > .3 ? 3 : 0; v.m.lights.tl.emissiveIntensity = thr < 0 || hand ? 3 : env.night > .3 ? 1.2 : 0; }
  if (v.m.bar) { const f = Math.floor(clockMs / 140) % 2; v.m.bar.red.color.setHex(f ? 0xff2020 : 0x220000); v.m.bar.blue.color.setHex(f ? 0x000022 : 0x2a4aff); }
  if (v.hp < 45 && !v.smoke) { v.smoke = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, color: 0x333333, opacity: .8 })); v.smoke.scale.set(2.5, 2.5, 1); D.group.add(v.smoke); }
  if (v.smoke) { v.smoke.position.set(v.x + fx * 1.8, 1.6 + Math.random() * .4, v.z + fz * 1.8); v.smoke.material.color.setHex(v.hp < 20 ? 0x111111 : 0x555555); }
  P.x = v.x; P.z = v.z; P.y = 0; P.yaw = v.h - PI / 2 + camOff; P.pitch = 0;
  engineAudio(v.v);
  if (v.hp <= 0) { if (v.smoke) { D.group.remove(v.smoke); v.smoke = null; } explode(v); }
}

/* =====================================================================
   MISSIONS SUR LE TERRAIN
   ===================================================================== */
const beacon = new THREE.Group(); beacon.visible = false; D.group.add(beacon);
const beamM = new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
beacon.add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 80, 20, 1, true), beamM)); beacon.children[0].position.y = 40;
const ringM = new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: .8, depthWrite: false, toneMapped: false });
const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.8, 32), ringM); ring.rotation.x = -PI / 2; ring.position.y = .2; beacon.add(ring);
function spotFree(name) { const s = D.spots[name]; return { x: s.x, z: s.z, name: s.name }; }
function otherSpot(not, di) { const names = Object.keys(D.spots).filter(n => !not.includes(n) && n !== "docks" && !D.spots[n].metro && !D.spots[n].icon && D.spots[n].d === (di || "lilas")); return pick(names); }
function startMission(o) {
  if (G.mission) { toast("Termine d'abord ta mission en cours (touche M pour la revoir).", "bad"); return false; }
  if (G.cash < o.mise) { toast("Pas assez d'argent.", "bad"); return false; }
  G.cash -= o.mise;
  const M = { kind: o.m, title: o.t, o, step: 0, deadline: absNow() + o.h, gain: 0, steps: [], data: {} };
  const A = otherSpot(["kebab"]), Bn = otherSpot([A, "kebab"]);
  if (o.m === "mule") {
    M.steps = [{ at: spotFree(A), txt: "Récupère le sac auprès du fournisseur", npc: "contact", label: "Prendre le sac", on: () => { P.carrying = { n: "Sac fermé", illegal: true }; toast("Tu as le sac. Évite les flics.", "good"); } },
               { at: spotFree(Bn), txt: "Livre le sac au client", npc: "contact", label: "Donner le sac", ambush: .3, stake: .2, on: () => { P.carrying = null; missionWin(rnd(o.g[0], o.g[1])); } }];
  } else if (o.m === "fence") {
    M.steps = [{ at: spotFree(A), txt: "Récupère les téléphones volés", npc: "contact", label: "Prendre les cartons", on: () => { P.carrying = { n: "Cartons de téléphones", illegal: true, heavy: true }; } },
               { at: spotFree("casse"), txt: "Apporte-les au receleur de la casse auto", npc: "contact", label: "Vendre au receleur", ambush: .15, on: () => { P.carrying = null; missionWin(rnd(o.g[0], o.g[1])); } }];
  } else if (o.m === "arms") {
    M.steps = [{ at: spotFree("docks"), txt: "Récupère la caisse sur les docks des Corsaires", npc: "contact", label: "Charger la caisse", on: () => { P.carrying = { n: "Caisse d'armes", illegal: true, heavy: true }; M.data.ambushMid = true; toast("Les Corsaires savent que tu as leur caisse…", "bad"); } },
               { at: spotFree("casse"), txt: "Apporte la caisse à la casse auto", npc: "contact", label: "Livrer la caisse", stake: .3, on: () => { P.carrying = null; missionWin(rnd(o.g[0], o.g[1])); } }];
  } else if (o.m === "debt") {
    M.steps = [{ at: spotFree(A), txt: "Trouve le débiteur et récupère l'argent (menace-le arme en main, ou frappe-le)", npc: "debtor", label: "Réclamer l'argent", friends: .35, on: (a) => debtTalk(a) },
               { at: spotFree("kebab"), txt: "Rapporte l'argent au caïd, devant le Kebab 2000", npc: "contact", label: "Remettre l'argent", on: () => { P.carrying = null; missionWin(rnd(o.g[0], o.g[1])); } }];
  } else if (o.m === "deal") {
    const S = pick(["porcheB", "terrain", "parc", "ruelle"]);
    M.steps = [{ at: spotFree(S), txt: "Va tenir le point de deal", hold: 75, r: 9, label: "", deal: true }];
  } else if (o.m === "delivery") {
    const drops = [otherSpot(["kebab"]), null, null]; drops[1] = otherSpot(["kebab", drops[0]]); drops[2] = otherSpot(["kebab", drops[0], drops[1]]);
    M.steps = [{ at: spotFree("kebab"), txt: "Récupère les commandes au Kebab 2000", label: "Prendre les commandes", npc: "contact", on: () => { P.carrying = { n: "3 commandes" }; } }]
      .concat(drops.map((d, i) => ({ at: spotFree(d), txt: "Livre la commande " + (i + 1) + "/3", npc: "civ", label: "Livrer la commande", on: () => { const g = Math.round(rnd(o.g[0], o.g[1]) / 3); M.gain += g; G.cash += g; toast("Livré : +" + fmt(g), "good"); if (i === 2) { P.carrying = null; missionWin(0); } } })));
  } else if (o.m === "carjack") {
    const cands = carActs.filter(g => { const u = g.userData.veh; return u && !u.traffic && !u.police && Math.hypot(g.position.x - D.spots.casse.x, g.position.z - D.spots.casse.z) > 80; });
    if (!cands.length) { G.cash += o.mise; toast("Aucune voiture disponible pour l'instant.", "bad"); return false; }
    const g = pick(cands); M.data.car = g.userData.veh.m; M.data.carG = g;
    M.steps = [{ at: { x: g.position.x, z: g.position.z, name: "la voiture ciblée (balise jaune)" }, txt: "Trouve la voiture commandée et vole-la", carStep: true },
               { at: spotFree("casse"), txt: "Livre la voiture à la casse auto (arrête-toi dans la balise)", driveTo: true, r: 7 }];
  } else if (o.m === "courier") {
    const drops = ["esplanade", "banque", "mairie"];
    M.steps = [{ at: spotFree("tours"), txt: "Récupère les plis urgents au pied des tours", npc: "contact", label: "Prendre les plis", on: () => { P.carrying = { n: "Plis confidentiels" }; } }]
      .concat(drops.map((d, i) => ({ at: spotFree(d), txt: "Livre le pli " + (i + 1) + "/3", npc: "civ", label: "Remettre le pli", on: () => { const g = Math.round(rnd(o.g[0], o.g[1]) / 3); M.gain += g; G.cash += g; toast("Livré : +" + fmt(g), "good"); if (i === 2) { P.carrying = null; missionWin(0); } } })));
  } else if (o.m === "vip") {
    M.steps = [{ at: spotFree("hangar"), txt: "Récupère la commande au hangar abandonné", npc: "contact", label: "Prendre la commande", on: () => { P.carrying = { n: "Commande VIP", illegal: true }; } },
               { at: spotFree(pick(["residence", "showroom", "bijouterie"])), txt: "Livre le client des Hauts (la police patrouille beaucoup)", npc: "contact", label: "Livrer le client", stake: .35, on: () => { P.carrying = null; missionWin(rnd(o.g[0], o.g[1])); } }];
  } else if (o.m === "burglary") {
    M.steps = [{ at: spotFree("villa"), txt: "Entre dans le jardin de la villa et fouille (reste dans la balise)", hold: 22, r: 7, label: "", burgle: true, next: () => { P.carrying = { n: "Bijoux et montres", illegal: true }; toast("Tu as les bijoux. Sors des Hauts sans te faire voir.", "good"); } },
               { at: spotFree("garage"), txt: "Apporte le butin au receleur du Garage du Port", npc: "contact", label: "Vendre le butin", ambush: .1, on: () => { P.carrying = null; missionWin(rnd(o.g[0], o.g[1])); } }];
  } else if (o.m === "convoy") {
    const cands = carActs.filter(g => { const u = g.userData.veh; return u && !u.traffic && u.m && u.m.type === "van" && districtOf(g.position.x, g.position.z).id === "indus"; });
    if (!cands.length) { G.cash += o.mise; toast("Aucun camion disponible pour l'instant.", "bad"); return false; }
    const g = pick(cands); M.data.car = g.userData.veh.m; M.data.carG = g;
    M.steps = [{ at: { x: g.position.x, z: g.position.z, name: "le camion ciblé (balise jaune)" }, txt: "Vole le camion de marchandises dans la zone industrielle", carStep: true },
               { at: spotFree("casse"), txt: "Amène le camion à la casse auto des Lilas (arrête-toi dans la balise)", driveTo: true, r: 8 }];
  } else if (o.m === "work") {
    M.steps = [{ at: spotFree("chantier"), txt: "Va au chantier et travaille", hold: 40, r: 10, label: "", work: true }];
  }
  G.mission = M; G.offers = G.offers.filter(x => x.id !== o.id);
  setupStep(); toast("Mission : " + o.t, "good"); hud(); renderLaptop(); return true;
}
function setupStep() {
  const M = G.mission; if (!M) return; const s = M.steps[M.step];
  if (M.npcA) { if (M.npcA.alive && actors.includes(M.npcA)) M.npcA.ch.root.userData.act = null; M.npcA = null; }
  beacon.position.set(s.at.x, 0, s.at.z); beacon.visible = true;
  if (s.npc) { const a = spawnActor(s.npc === "civ" ? "civ" : s.npc, s.at.x + 1.2, s.at.z, { act: "mission", mission: M, lines: null }); a.static = true; a.label = s.label; a.ch.root.userData.act = "mission"; actorActs.includes(a.ch.root) || actorActs.push(a.ch.root); M.npcA = a; }
  s.spawned = false; s.prog = 0;
  hudObjective();
}
function updateMission(dt) {
  const M = G.mission; if (!M) { beacon.visible = false; return; }
  beamM.opacity = .25 + Math.sin(clockMs / 300) * .1; ring.rotation.z += dt;
  if (absNow() > M.deadline) { missionFail("Trop tard : le délai est dépassé."); return; }
  const s = M.steps[M.step];
  if (s.carStep) { const g = M.data.carG; s.at.x = g.position.x; s.at.z = g.position.z; beacon.position.set(s.at.x, 0, s.at.z); if (PV && PV.g === g) { M.step++; setupStep(); toast(M.steps[M.step].txt); return; } }
  if (s.driveTo && PV && PV.g === M.data.carG && Math.hypot(P.x - s.at.x, P.z - s.at.z) < s.r && Math.abs(PV.v) < 3) {
    const q = clamp(PV.hp / 100, .3, 1), g = PV.g; exitCar(true); unEnterable(g); D.group.remove(g); const bi = D.blocks.length - 1; D.blocks.splice(bi, 1); buildGrid(D);
    toast("Le receleur inspecte la voiture : état " + Math.round(q * 100) + " %."); missionWin(rnd(M.o.g[0], M.o.g[1]) * q); return; }
  const d = Math.hypot(P.x - s.at.x, P.z - s.at.z);
  // embuscades et planques
  if (!s.spawned && d < 45 && P.zone === "lilas") {
    s.spawned = true;
    if (s.ambush && Math.random() < s.ambush) { for (let i = 0; i < 3; i++) { const sp = spawnNear({ x: s.at.x, z: s.at.z }, 12, 24); if (sp) spawnActor("gang", sp.x, sp.z, { hostile: true, weapon: Math.random() < .3 ? "smg" : "pistol" }); } toast("Embuscade des Corsaires !", "bad"); }
    if (s.stake && Math.random() < s.stake) { for (let i = 0; i < 2; i++) { const sp = spawnNear({ x: s.at.x, z: s.at.z }, 8, 16); if (sp) { const c = spawnActor("police", sp.x, sp.z, { state: "idle" }); c.lines = ["« Contrôle d'identité. »"]; } } toast("Des policiers en planque près du point de livraison…", "bad"); }
    if (s.friends && Math.random() < s.friends) { for (let i = 0; i < 2; i++) spawnActor("gang", s.at.x + rnd(-4, 4), s.at.z + rnd(3, 6), { hostile: false, state: "idle", weapon: "pistol", tag: "friend" }); }
  }
  if (M.data.ambushMid && P.carrying) { const B2 = M.steps[1].at, A2 = M.steps[0].at, tot = Math.hypot(B2.x - A2.x, B2.z - A2.z), rest = Math.hypot(B2.x - P.x, B2.z - P.z); if (rest < tot * .55) { M.data.ambushMid = false; for (let i = 0; i < 4; i++) { const sp = spawnNear(P, 18, 30); if (sp) spawnActor("gang", sp.x, sp.z, { hostile: true, weapon: i % 2 ? "smg" : "pistol" }); } toast("Les Corsaires veulent récupérer leur caisse !", "bad"); } }
  // étapes « tenir la position »
  if (s.hold) {
    if (d < s.r) {
      s.prog += dt;
      if (s.deal) {
        M.data.cT = (M.data.cT || 4) - dt;
        if (M.data.cT <= 0) { M.data.cT = rnd(6, 10); const sp = spawnNear(P, 12, 22); if (sp) { const c = spawnActor("client", sp.x, sp.z, {}); c.tx = P.x + rnd(-1, 1); c.tz = P.z + rnd(-1, 1); c.sold = false; M.data.clients = (M.data.clients || []).concat(c); } }
        (M.data.clients || []).forEach(c => { if (!c.sold && c.alive && Math.hypot(c.x - P.x, c.z - P.z) < 2.2) { c.sold = true; const g = Math.round(rnd(60, 130)); M.gain += g; G.cash += g; toast("Vente : +" + fmt(g), "good"); c.fear = 0; c.kind = "civ"; c.tx = c.x + rnd(-30, 30); c.t = 0; c.alongX = Math.random() < .5; G.heat = clamp(G.heat + 2, 0, 100);
          if (Math.random() < .07 + G.heat / 900) { crime(2, "Descente de police sur le point de deal"); }
          else if (Math.random() < .06) { for (let i = 0; i < 3; i++) { const sp2 = spawnNear(P, 18, 30); if (sp2) spawnActor("gang", sp2.x, sp2.z, { hostile: true, weapon: "pistol" }); } toast("Les Corsaires attaquent ton point de deal !", "bad"); } } });
      }
      if (s.burgle && !s.alarmChecked) { s.alarmChecked = true; if (Math.random() < .45) { crime(2, "Alarme de la villa des Roche"); toast("L'alarme de la villa se déclenche ! Fouille vite.", "bad"); } }
      if (s.prog >= s.hold && s.next) { s.next(); M.step++; setupStep(); toast(M.steps[M.step].txt); return; }
      if (s.prog >= s.hold) { if (s.deal) { G.rep += M.o.rep || 0; G.heat = clamp(G.heat + (M.o.heat || 0), 0, 100); missionWin(0); } else missionWin(rnd(M.o.g[0], M.o.g[1])); return; }
    }
  }
  objT -= dt; if (objT <= 0) { objT = .25; hudObjective(d); }
}
let objT = 0;
function missionInteract(a) {
  const M = G.mission; if (!M || a.mission !== M) return;
  const s = M.steps[M.step];
  if (s.npc === "debtor") { s.on(a); return; }
  s.on(a); if (G.mission !== M) return;
  M.step++; if (M.step < M.steps.length) { setupStep(); toast(M.steps[M.step].txt); }
}
function debtTalk(a) {
  if (P.cur !== "fists" && P.cur !== "bat") { debtPaid(a); return; }
  panel("Le débiteur", "<p>« J'ai pas l'argent ! Reviens la semaine prochaine. »</p><p>Sors une arme pour le convaincre… ou frappe-le.</p>", [
    { l: "Le menacer", c: "big", f: () => { if (Math.random() < .35) debtPaid(a); else { a.flee = true; toast("Il s'enfuit ! Rattrape-le.", "bad"); if (actors.some(o => o.tag === "friend" && o.alive)) actors.filter(o => o.tag === "friend").forEach(o => o.hostile = true); } } },
    { l: "Laisser tomber", c: "ghost" }]);
}
function debtPaid(a) {
  const M = G.mission; if (!M || M.kind !== "debt" || M.step !== 0) return;
  a.flee = false; a.fear = 6; P.carrying = { n: "Enveloppe de billets", illegal: false }; toast("« C'est bon, c'est bon ! Tiens ! » Tu as l'argent.", "good");
  actors.filter(o => o.tag === "friend" && o.alive).forEach(o => o.hostile = true);
  a.ch.root.userData.act = null; M.step = 1; setupStep(); toast(M.steps[1].txt);
}
function missionWin(g) {
  const M = G.mission; g = Math.round(g); G.cash += g; M.gain += g;
  G.rep += M.o.rep || 0; if (M.kind !== "deal") G.heat = clamp(G.heat + (M.o.heat || 0) / 2, 0, 100);
  G.history.push({ t: M.title, r: "Réussi : " + fmt(M.gain) + " encaissés.", ok: true });
  toast("Mission réussie : " + M.title + " (+" + fmt(M.gain) + ")", "good");
  endMission(); hud();
}
function missionFail(why) {
  const M = G.mission; if (!M) return;
  G.history.push({ t: M.title, r: "Échec : " + why, ok: false }); toast("Mission ratée — " + why, "bad");
  if (P.carrying) P.carrying = null; endMission(); hud();
}
function endMission() {
  const M = G.mission; if (M && M.npcA && actors.includes(M.npcA)) { M.npcA.ch.root.userData.act = null; M.npcA.static = false; M.npcA.t = 0; M.npcA.alongX = Math.random() < .5; M.npcA.kind = M.npcA.kind === "debtor" || M.npcA.kind === "contact" ? "civ" : M.npcA.kind; }
  G.mission = null; beacon.visible = false; hudObjective();
}
function showMission() { const M = G.mission; if (!M) { toast("Aucune mission en cours. Regarde l'ordinateur ou ton téléphone."); return; } toast(M.title + " — " + M.steps[M.step].txt + " (" + M.steps[M.step].at.name + ")"); }

/* =====================================================================
   SIMULATION DES JOURS
   ===================================================================== */
function absNow() { return (G.day - 1) * 24 + G.t; }
function advance(hours) {
  G.t += hours;
  while (G.t >= 24) { G.t -= 24; newDay(); if (G.over) return; }
  const nowAbs = absNow();
  for (const a of G.active.slice()) if (nowAbs >= a.end) resolve(a);
  if (Math.floor(G.t) !== Math.floor(G.lastHour)) hourTick();
  G.lastHour = G.t; hud();
}
function hourTick() {
  const h = Math.floor(G.t);
  if (h === 8) { refreshOffers(); if (G.rain) toast("Météo : pluie toute la journée. Les rues sont glissantes."); }
  if (h === 15 && !G.rain && Math.random() < .12) { G.rain = true; toast("Le ciel se couvre… averse en approche."); }
  if ((h === 11 || h === 16 || h === 20) && Math.random() < .6) contactOffer();
  if (h === 14 && Math.random() < .5) yanisTip();
  G.heat = Math.max(0, G.heat - .4);
}
function newDay() {
  G.day++; G.rain = Math.random() < .35;
  if (G.day > DAYS) { endGame(false); return; }
  const y = G.yanis;
  if (y.jail > 0) y.jail--;
  else { const risky = Math.random() < .45; y.cash = Math.max(0, y.cash + (risky ? rnd(-400, 2200) : rnd(80, 500)) * (1 + G.day / 6) * (G.alliance > 0 ? 1.1 : 1)); if (risky && Math.random() < .1) { y.cash *= .5; y.jail = 1; msg("Info quartier", "Yanis s'est fait arrêter. Il sera hors-jeu une journée."); } }
  if (G.alliance > 0) G.alliance--;
  if (G.day === 4 || G.day === 7) payRent();
}
function payRent() {
  const rent = 120;
  if (G.cash >= rent) { G.cash -= rent; toast("Loyer payé : −" + fmt(rent)); G.unpaid = 0; }
  else { G.unpaid++; toast("Loyer impayé ! (" + G.unpaid + "/2) Le propriétaire menace d'expulsion.", "bad"); if (G.unpaid >= 2) endGame(true); }
}
function makeOffer(src) {
  const ok = POOL.filter(o => (o.std || 0) <= G.standing + 1 && (o.minRep || 0) <= G.rep + 8 && (!src || src(o)));
  if (!ok.length) return null;
  const o = Object.assign({}, pick(ok)); o.id = Math.random().toString(36).slice(2);
  o.gEst = o.m === "deal" ? 700 : Math.round((o.k === "scam" ? o.g[1] * 1.6 : (o.g[0] + o.g[1]) / 2) / 5) * 5;
  return o;
}
function refreshOffers() {
  G.offers = []; const n = 4 + (G.standing >= 3 ? 1 : 0), kinds = ["legal", "legal", "invest", "gris", "scam", "illegal", "illegal"], used = new Set();
  for (let i = 0; i < n; i++) { const k = pick(kinds); const o = makeOffer(x => x.k === k && !used.has(x.t)); if (o) { used.add(o.t); G.offers.push(o); } }
  toast("Nouvelles annonces sur l'ordinateur."); renderLaptop();
}
const CONTACTS = ["Momo", "Karim", "Le cousin de Sami", "Numéro masqué", "Jess"];
function contactOffer() {
  const o = makeOffer(o => o.k === "illegal" || (o.m && Math.random() < .5)); if (!o) return;
  msg(pick(CONTACTS), o.t + " — " + o.d + " Mise : " + fmt(o.mise) + ", tu touches environ " + fmt(o.gEst) + ".", [{ l: "J'accepte", c: "ok", f: () => accept(o) }, { l: "Non merci", f: () => {} }]);
}
function yanisTip() {
  msg("Numéro masqué", "Yanis fait une livraison ce soir vers " + (21 + Math.floor(Math.random() * 3)) + " h, " + D.spots[pick(Object.keys(D.spots))].name + ". Tu fais quoi de cette info ?", [
    { l: "Appeler la police", c: "hot", f: () => { const loss = G.yanis.cash * .5; G.yanis.cash -= loss; G.yanis.jail = 1; G.rep = Math.max(0, G.rep - 3); toast("Tu as balancé Yanis. Il perd " + fmt(loss) + " et passe la journée au poste.", "good"); if (Math.random() < .4) { G.grudge = true; G.alliance = 0; setTimeout(() => msg("Yanis", "Je sais que c'est toi. Tu vas le regretter."), 2500); } } },
    { l: "Lui proposer une alliance", c: "ok", f: () => { if (G.grudge) { msg("Yanis", "Après ce que t'as fait ? Jamais."); return; } G.alliance = 2; msg("Yanis", "Ok, on s'associe 2 jours. Je te couvre, tu me couvres."); } },
    { l: "Ignorer", f: () => {} }
  ]);
}
function accept(o) {
  if (o.m) return startMission(o);
  if (G.cash < o.mise) { toast("Pas assez d'argent pour ce plan.", "bad"); return false; }
  G.cash -= o.mise;
  G.active.push(Object.assign({}, o, { start: absNow(), end: absNow() + o.h }));
  G.offers = G.offers.filter(x => x.id !== o.id);
  toast("Plan lancé : " + o.t + " (résultat dans " + o.h + " h)"); hud(); renderLaptop(); return true;
}
function resolve(a) {
  if (!G.active.includes(a)) return;
  G.active = G.active.filter(x => x !== a);
  let text = "", tone = "";
  if (a.pol && Math.random() < a.pol * (1 + G.heat / 80)) { const fine = Math.round(Math.max(80, G.cash * .25)); G.cash = Math.max(0, G.cash - fine); G.heat = clamp(G.heat + 15, 0, 100); text = "Contrôle : tu perds la mise et prends une amende de " + fmt(fine) + "."; tone = "bad"; }
  else if (Math.random() < a.p) { const gain = Math.round(rnd(a.g[0], a.g[1]) * (G.alliance > 0 ? 1.1 : 1)); G.cash += gain; G.heat = clamp(G.heat + (a.heat || 0), 0, 100); text = "Réussi : tu encaisses " + fmt(gain) + "."; tone = gain >= a.mise ? "good" : "bad"; }
  else { text = a.k === "scam" ? "C'était une arnaque. La mise de " + fmt(a.mise) + " a disparu." : a.t.startsWith("Prêter") ? "Ton pote ne répond plus. Les 100 € sont partis." : "Ça n'a pas marché. Tu perds la mise."; tone = "bad"; }
  G.history.push({ t: a.t, r: text, ok: tone === "good" }); toast(a.t + " — " + text, tone); hud();
}

/* =====================================================================
   INTERACTIONS
   ===================================================================== */
function interact() {
  if (P.dead) return;
  if (PV) { if (nearGarage()) { sellCar(); return; } exitCar(); return; }
  if (!target) return;
  if (target === "car") { enterCar(targetObj); return; }
  const o = targetObj, a = o.userData.actor;
  if (a && target === "mission") { missionInteract(a); return; }
  const F = {
    laptop: openLaptop, phone: openPhone, mail: openMail, bed: sleep, fridge: openFridge, window: lookOut,
    door: () => { setZone("lilas"); toast("Les Lilas. " + (env.night > .5 ? "La nuit, le quartier change de visage." : "Le quartier s'agite.")); },
    enter: () => { if (wanted.stars > 0) { toast("Impossible de rentrer avec la police aux trousses !", "bad"); return; } setZone("studio"); },
    exitShop: () => setZone("lilas", G.ret),
    clerk: () => { const k = o.userData.kind; if (!WEAPONS[P.cur].melee && P.ammo[P.cur]) { startRob(k); return; } if (G.robbed && G.robbed[k] === G.day) { panel("Fermé", "<p>« Toi ! Dégage d'ici ou j'appelle la police ! »</p>"); return; } SHOP[k](); },
    npc: () => { if (a && a.hands > 0 && !WEAPONS[P.cur].melee) { robCiv(a); return; } panel("Habitant", "<p>" + esc(pick(a && a.lines || CIV_LINES)) + "</p>"); },
    epicerie: () => panel("Épicerie 7/7", "<p>L'épicier lève à peine les yeux de son téléphone.</p>", [{ l: "Sandwich (4 €) · +15 PV", c: "big", f: () => buy(4, "Un sandwich triangle. Ça cale.", 15) }, { l: "Partir" }]),
    kebab: () => panel("Kebab 2000", "<p>La broche tourne depuis 1998. Le patron entend tout.</p>", [{ l: "Menu (7,50 €) · +35 PV", c: "big", f: () => { if (buy(7.5, "Le meilleur repas de ta semaine.", 35) && Math.random() < .4) setTimeout(() => msg("Patron du kebab", "Entre nous : " + pick(["les flics préparent une descente au bâtiment B.", "Yanis est passé, il avait une liasse épaisse comme ça.", "les Corsaires cherchent des chauffeurs."])), 1200); } }, { l: "Partir" }]),
    bar: () => panel("Bar Le Balto", "<p>PMU, café serré, discussions à voix basse.</p>", [{ l: "Café (2 €) · +5 PV", c: "big", f: () => buy(2, "Un café serré.", 5) }, { l: "Partir" }]),
    pharmacie: () => panel("Pharmacie", "<p>« Vous avez une ordonnance ? »</p>", [{ l: "Trousse de soins (25 €) · +50 PV", c: "big", f: () => buy(25, "Pansements et désinfectant.", 50) }, { l: "Partir" }]),
    tabac: () => panel("Tabac", "<p>Le Loto, le PMU, les jeux à gratter. L'espoir à 2 €.</p>", [{ l: "Jeu à gratter (2 €)", c: "big", f: scratch }, { l: "Partir" }]),
    clinique: () => panel("Clinique des Lilas", "<p>Accueil des urgences. PV : " + Math.round(P.hp) + "/100.</p>", [{ l: "Soins complets (80 €)", c: "big", f: () => { if (G.cash < 80) { toast("Pas assez d'argent.", "bad"); return; } G.cash -= 80; P.hp = 100; hudBars(); hud(); toast("Soigné.", "good"); } }, { l: "Partir" }]),
    commissariat: () => panel("Commissariat", wanted.stars ? "<p>Tu es recherché. Te rendre efface la recherche contre une amende et tes armes.</p>" : "<p>« C'est pour une plainte ? » Le policier ne lève pas les yeux.</p>", wanted.stars ? [{ l: "Se rendre", c: "big", f: busted }, { l: "Partir" }] : [{ l: "Partir" }]),
    armurerie: openGunShop,
    bus: () => panel("Abribus", "<p>Ligne 31 — Centre-ville. Prochain passage : « perturbé ».</p><p>Les autres quartiers ne sont pas encore accessibles.</p>"),
    cop: () => panel("Policier", "<p>" + esc(pick(a && a.lines || ["« Circulez. »"])) + "</p>"),
    basket: () => panel("Terrain de basket", "<p>Un panier sans filet, l'autre tordu. Les gamins jouent jusqu'à minuit.</p>"),
    fire: () => panel("Brasero", "<p>Trois types autour d'un bidon en feu. Ici, on parle de tout sauf de ce qui compte.</p>"),
    barrier: () => { const i = o.userData.info; panel(i.name, "<p>" + esc(i.txt) + "</p><p><b>Pas encore accessible.</b></p>"); },
    bijouterie: () => panel("Bijouterie Rossi", "<p>Velours rouge, vitrines blindées, et un vendeur qui te regarde de haut en bas.</p>", [{ l: "Montre de luxe (2 500 €) · +1 standing", c: "big", f: () => { if (G.luxe) { toast("Tu as déjà ta montre. Le vendeur sourit enfin.", "bad"); return; } if (buy(2500, "Une montre suisse. Tout le monde la remarque.")) { G.luxe = 1; G.standing = Math.min(6, G.standing + 1); G.rep += 3; hud(); } } }, { l: "Partir" }]),
    banque: openBank,
    atm: () => panel("Distributeur", "<p>Solde : <b>" + fmt(G.bank) + "</b> · En poche : " + fmt(G.cash) + "</p>", [{ l: "Retirer 100 €", c: "big", f: () => bankMove(-100) }, { l: "Retirer 500 €", f: () => bankMove(-500) }, { l: "Partir" }]),
    garage: () => panel("Garage du Port", "<p>« Tu m'amènes une voiture, je la fais disparaître et je te paye cash. Gare-toi devant la porte et klaxonne (E). Les voitures de luxe des Hauts paient le mieux. Les voitures de police… je préfère pas, mais je prends. »</p><p>Deux voitures par jour maximum.</p>"),
    metro: () => openMetro(o.userData.info.id),
    hotel: () => panel("Grand Hôtel", "<p>Marbre, groom et moquette épaisse. Une nuit ici, c'est une nuit loin des Lilas.</p>", [{ l: "Prendre une chambre (120 €) · dormir et récupérer", c: "big", f: () => { if (G.mission) { toast("Tu as une mission en cours.", "bad"); return; } if (wanted.stars) { toast("La réception a vu les gyrophares. Ils refusent.", "bad"); return; } if (G.cash < 120) { toast("Pas assez d'argent.", "bad"); return; } G.cash -= 120; const h = G.t < 7 ? 7 - G.t : 31 - G.t; advance(Math.min(h, 10)); P.hp = 100; P.armor = Math.max(P.armor, 0); hudBars(); hud(); toast("Réveil au Grand Hôtel. Jour " + G.day + ".", "good"); } }, { l: "Partir" }]),
    mairie: () => panel("Hôtel de ville", "<p>Guichets, files d'attente et formulaires. Une affiche : « Aides au logement — dossiers complets uniquement ».</p><p>Ici, le loyer et les amendes se paient en liquide, comme partout.</p>" + (G.unpaid ? "<p>Tu as un loyer impayé.</p>" : ""))
  };
  ["epicerie", "kebab", "bar", "pharmacie", "tabac", "armurerie", "bijouterie", "banque"].forEach(k => SHOP[k] = F[k]);
  if (SHOP[target] && !zone.indoor) { if (G.robbed && G.robbed[target] === G.day && wanted.stars) { toast("Le rideau est baissé. La police est passée.", "bad"); return; } G.ret = { x: P.x - zone.ox, z: P.z - zone.oz, yaw: P.yaw + PI }; setZone(target); toast("E sur le vendeur pour acheter" + (WEAPONS[P.cur].melee ? "." : " — ou garde ton arme pointée sur lui pour braquer la caisse.")); return; }
  if (F[target]) F[target]();
}
const SHOP = {};
/* --- banque, distributeur, métro, garage --- */
function bankMove(v) {
  if (v > 0) { v = Math.min(v, G.cash); if (v <= 0) { toast("Tu n'as rien en poche.", "bad"); return; } G.cash -= v; G.bank += v; toast("Dépôt : " + fmt(v) + ". Cet argent est à l'abri des amendes et des agressions.", "good"); }
  else { v = Math.min(-v, G.bank); if (v <= 0) { toast("Compte vide.", "bad"); return; } G.bank -= v; G.cash += v; toast("Retrait : " + fmt(v) + ".", "good"); }
  hud(); closeAll();
}
function openBank() {
  if (wanted.stars) { panel("Banque du Sud", "<p>Le guichetier pose la main sur le bouton sous le comptoir. « Je ne peux pas vous servir, monsieur. »</p>"); return; }
  panel("Banque du Sud — guichet", "<p>Solde du compte : <b>" + fmt(G.bank) + "</b> · En poche : <b>" + fmt(G.cash) + "</b></p><p>L'argent déposé ne peut pas être saisi si tu es arrêté, hospitalisé ou racketté. Il compte dans ton patrimoine.</p>", [
    { l: "Déposer tout", c: "big", f: () => bankMove(G.cash) }, { l: "Déposer 500 €", f: () => bankMove(500) }, { l: "Retirer 500 €", f: () => bankMove(-500) }, { l: "Retirer tout", f: () => bankMove(-G.bank) }, { l: "Partir" }]);
}
const METRO = { lilas: "Les Lilas", hauts: "Les Hauts", indus: "Zone industrielle", affaires: "Quartier d'affaires" };
function openMetro(from) {
  if (wanted.stars) { toast("Contrôle de police à l'entrée du métro. Demi-tour !", "bad"); return; }
  panel("Métro — station " + METRO[from], "<p>Ticket : 3 €. Le trajet prend une vingtaine de minutes.</p>", Object.keys(METRO).filter(k => k !== from).map(k => ({ l: METRO[k], c: "big", f: () => {
    if (G.cash < 3) { toast("Pas de quoi payer le ticket. Fraude ? Pas aujourd'hui.", "bad"); return; }
    if (P.carrying && P.carrying.heavy) { toast("Impossible de prendre le métro avec ce chargement.", "bad"); return; }
    G.cash -= 3; const sp = D.spots["metro_" + k]; P.x = sp.x; P.z = sp.z; P.yaw = sp.yaw; P.y = 0; P.vy = 0; advance(.35); hud();
    actors.slice().forEach(a => { if (Math.hypot(a.x - P.x, a.z - P.z) > 120 && !a.mission) removeActor(a); }); cars.slice().forEach(c => { const [x, z] = laneXZ(c); if (Math.hypot(x - P.x, z - P.z) > 150) removeCar(c); });
    toast("Station " + METRO[k] + ".", "good"); curDist = null;
  } })).concat([{ l: "Annuler" }]));
}
const GARAGE = D.spots.garage;
function nearGarage() { return PV && Math.hypot(PV.x - GARAGE.x, PV.z - GARAGE.z) < 10 && Math.abs(PV.v) < 3; }
function carValue() {
  const t = PV.m.type || "sedan", base = ({ sport: [2200, 3400], sedan: [600, 950], hatch: [400, 700], van: [700, 1100] })[t] || [500, 800];
  let v = (base[0] + base[1]) / 2 * clamp(PV.hp / 100, .25, 1); if (PV.police) v = 1500; if (PV.m.lux) v = 6000; return Math.round(v / 10) * 10;
}
function sellCar() {
  if ((G.sold[G.day] || 0) >= 2) { toast("« Deux par jour, pas plus. Reviens demain. »", "bad"); return; }
  const v = carValue(), g = PV.g; exitCar(true); unEnterable(g); D.group.remove(g);
  G.sold[G.day] = (G.sold[G.day] || 0) + 1; G.cash += v; G.rep += 2; G.heat = clamp(G.heat + 4, 0, 100); hud();
  toast("Le garagiste baisse le rideau derrière toi : +" + fmt(v) + ".", "good");
}
/* --- braquages --- */
function startRob(k) {
  if (G.robbed && G.robbed[k] === G.day) { toast("Ils ont déjà été braqués aujourd'hui. La caisse est vide.", "bad"); return; }
  const cl = zone.clerk; cl.handsUp = 1;
  if (k === "armurerie") { toast("Mauvaise idée : l'armurier sort un fusil à pompe !", "bad"); cl.handsUp = 0; hurtPlayer(45, "gang"); sfx("shotgun", 0); crime(2, "Braquage raté à l'armurerie"); return; }
  G.rob = { k, t: 0, need: k === "banque" ? 15 : k === "bijouterie" ? 9 : 6 };
  if (k === "banque") { toast("« Tout le monde à terre ! » Le guichetier ouvre le coffre… lentement. L'alarme silencieuse est partie.", "bad"); crime(2, "Alarme silencieuse à la banque"); }
  else if (k === "bijouterie") toast("« Ne tirez pas ! » Le bijoutier vide les vitrines. Garde ton arme pointée sur lui.", "bad");
  else toast("« OK, OK ! Je vide la caisse ! » Garde ton arme pointée sur lui.", "bad");
}
function endRob(ok) {
  const r = G.rob; if (!r) return; G.rob = null; const cl = ZONES[r.k] && ZONES[r.k].clerk; if (cl) cl.handsUp = 0;
  G.robbed = G.robbed || {}; G.robbed[r.k] = G.day;
  if (ok) { const rg = ({ epicerie: [150, 360], kebab: [180, 420], bar: [250, 520], tabac: [300, 700], pharmacie: [200, 450], bijouterie: [2400, 4800], banque: [7000, 14000] })[r.k]; const loot = Math.round(rnd(rg[0], rg[1])); G.cash += loot; G.rep += r.k === "banque" ? 20 : r.k === "bijouterie" ? 10 : 4; toast((r.k === "banque" ? "Le coffre est vide : +" : r.k === "bijouterie" ? "Les vitrines sont vides : +" : "Braquage réussi : +") + fmt(loot) + ". L'alarme sonne !", "good"); crime(r.k === "banque" ? 4 : r.k === "bijouterie" ? 3 : 2, r.k === "banque" ? "Braquage de la Banque du Sud" : "Braquage à main armée"); hud(); }
  else { toast("Tu as baissé ton arme : il a déclenché l'alarme.", "bad"); crime(1, "Tentative de braquage"); }
  hudObjective();
}
function updateRob(dt) {
  const r = G.rob; if (!r) return;
  const aimed = target === "clerk" && !WEAPONS[P.cur].melee;
  if (!aimed) { r.lost = (r.lost || 0) + dt; if (r.lost > 1.2) { endRob(false); return; } } else r.lost = 0;
  r.t += dt; const o = $("obj"); o.classList.remove("hidden"); o.innerHTML = "<small>Braquage en cours</small>Garde ton arme pointée sur le vendeur · <b>" + Math.min(100, Math.round(r.t / r.need * 100)) + " %</b>";
  if (r.t >= r.need) endRob(true);
}
function robCiv(a) {
  const di = districtOf(a.x, a.z).id, rg = ({ hauts: [80, 320], affaires: [50, 240], indus: [5, 45], lilas: [8, 85] })[di];
  const loot = Math.round(rnd(rg[0], rg[1])); G.cash += loot; a.robbed = true; a.hands = 0; a.fear = 8; toast("« Prends tout ! » Tu récupères " + fmt(loot) + (di === "hauts" ? " et une montre de luxe." : "."), "good"); hud();
  if (Math.random() < (posh() ? .95 : .6)) setTimeout(() => crime(posh() ? 2 : 1, "Vol à main armée signalé"), posh() ? 1500 : 3000);
}
function buy(cost, txt, heal) { if (G.cash < cost) { toast("Pas assez d'argent.", "bad"); return false; } G.cash -= cost; if (heal) { P.hp = Math.min(100, P.hp + heal); hudBars(); } toast(txt + " (−" + cost.toLocaleString("fr-FR") + " €)"); hud(); return true; }
function scratch() { if (G.cash < 2) { toast("Même pas 2 € ?", "bad"); return; } G.cash -= 2; const r = Math.random(); const win = r < .01 ? 500 : r < .06 ? 20 : r < .2 ? 2 : 0; G.cash += win; toast(win ? "Gagné : " + fmt(win) + " !" : "Perdu. « Et si c'était vous ? »", win > 2 ? "good" : "bad"); hud(); }
function openGunShop() {
  const rows = Object.keys(WEAPONS).filter(k => WEAPONS[k].price).map(k => { const w = WEAPONS[k], own = P.weapons[k], lockR = w.rep && G.rep < w.rep;
    return `<div class="li"><div><b>${esc(w.n)}</b><br><small>${w.melee ? "Corps à corps" : "Chargeur " + w.mag + " · dégâts " + w.dmg + (w.pellets ? " × " + w.pellets : "")}${lockR ? " · réservé aux gens connus (rue " + w.rep + ")" : ""}</small></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">${own ? "<small>Possédé</small>" : `<button class="go" data-buy="${k}" ${G.cash < w.price || lockR ? "disabled" : ""}>Acheter ${fmt(w.price)}</button>`}${w.ammoPack && own ? `<button class="go" data-ammo="${k}" ${G.cash < w.ammoPrice ? "disabled" : ""}>+${w.ammoPack} balles ${fmt(w.ammoPrice)}</button>` : ""}</div></div>`; }).join("");
  panel("Armurerie", `<p style="color:#9aa6a8">« Chasse, tir sportif, défense. Pas de questions, pas de réponses. »</p><div class="list" style="color:#15191c">${rows}
    <div class="li"><div><b>Gilet pare-balles</b><br><small>Absorbe 70 % des dégâts · actuel ${Math.round(P.armor)}/100</small></div><button class="go" data-armor="1" ${G.cash < 250 || P.armor >= 100 ? "disabled" : ""}>Acheter 250 €</button></div></div>`, [{ l: "Partir" }]);
  document.querySelectorAll("[data-buy]").forEach(b => b.onclick = () => { const k = b.dataset.buy, w = WEAPONS[k]; if (G.cash < w.price) return; G.cash -= w.price; P.weapons[k] = true; if (w.mag) P.ammo[k] = { mag: w.mag, res: w.mag * 2 }; equip(k); toast("Acheté : " + w.n + ". Touche " + w.key + " pour l'équiper.", "good"); hud(); openGunShop(); });
  document.querySelectorAll("[data-ammo]").forEach(b => b.onclick = () => { const k = b.dataset.ammo, w = WEAPONS[k]; if (G.cash < w.ammoPrice) return; G.cash -= w.ammoPrice; P.ammo[k].res += w.ammoPack; hud(); hudWeapon(); openGunShop(); });
  document.querySelectorAll("[data-armor]").forEach(b => b.onclick = () => { if (G.cash < 250) return; G.cash -= 250; P.armor = 100; hudBars(); hud(); openGunShop(); });
}
function openUI(id) { uiOpen = true; firing = false; if (document.exitPointerLock) document.exitPointerLock(); $("prompt").classList.add("hidden"); ["ov-laptop", "ov-phone", "ov-panel"].forEach(i => $(i).classList.add("hidden")); $(id).classList.remove("hidden"); }
function closeAll() { ["ov-laptop", "ov-phone", "ov-panel", "ov-map"].forEach(i => $(i).classList.add("hidden")); uiOpen = false; mapOpen = false; }
document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", closeAll));
function panel(title, html, acts) {
  $("p-title").textContent = title; $("p-text").innerHTML = html;
  const box = $("p-acts"); box.innerHTML = "";
  (acts || [{ l: "Fermer" }]).forEach(a => { const b = document.createElement("button"); b.className = a.c || "ghost"; b.textContent = a.l; b.onclick = () => { closeAll(); if (a.f) a.f(); }; box.appendChild(b); });
  openUI("ov-panel");
}

/* --- ordinateur --- */
let tab = "offers";
$("lt-tabs").addEventListener("click", e => { const t = e.target.closest("[data-t]"); if (!t) return; tab = t.dataset.t; document.querySelectorAll("#lt-tabs [data-t]").forEach(b => b.classList.toggle("on", b === t)); renderLaptop(); });
function openLaptop() { renderLaptop(); openUI("ov-laptop"); }
function riskLine(o) { if (o.m === "carjack") return "Témoins, police"; if (o.m === "mule" || o.m === "fence") return "Police, gangs en route"; if (o.m === "deal") return "Descentes, gang rival"; if (o.m === "arms") return "Corsaires armés"; if (o.m === "debt") return "Il peut avoir des amis"; if (o.k === "gris" && o.pol) return "Contrôle " + Math.round(o.pol * 100) + " %"; return o.ann; }
function net() { return G.cash + G.bank + UPGRADES.filter(u => G.upgrades[u.id]).reduce((s, u) => s + u.c / 2, 0); }
function renderLaptop() {
  const b = $("lt-body"); if (!b) return;
  if (tab === "offers") {
    b.innerHTML = "<h2>Annonces du jour</h2><p class='sub'>Nouvelles annonces chaque matin à 8 h. Les missions marquées « sur le terrain » se jouent dans la rue : une seule à la fois.</p><div class='cards'>" +
      (G.offers.length ? G.offers.map(o => {
        const lock = (o.minRep && G.rep < o.minRep) ? "Il faut " + o.minRep + " de réputation de rue" : (o.std && G.standing < o.std) ? "Il faut " + o.std + " de standing" : (o.m && G.mission) ? "Mission déjà en cours" : "";
        return `<div class="card"><span class="tag t-${o.k}">${KLABEL[o.k]}${o.m ? " · sur le terrain" : ""}</span><h3>${esc(o.t)}</h3><p>${esc(o.d)}</p>
        <dl class="kv"><dt>Mise</dt><dd>${fmt(o.mise)}</dd><dt>Gain estimé</dt><dd>${fmt(o.gEst)}</dd><dt>${o.m ? "Délai" : "Durée"}</dt><dd>${o.h} h</dd><dt>Risque</dt><dd>${esc(riskLine(o))}</dd></dl>
        <button class="go ${o.k === 'illegal' ? 'red' : ''}" data-acc="${o.id}" ${lock || G.cash < o.mise ? "disabled" : ""}>${lock ? esc(lock) : G.cash < o.mise ? "Pas assez d'argent" : "Accepter"}</button></div>`;
      }).join("") : "<p>Plus d'annonces pour aujourd'hui. Reviens demain matin.</p>") + "</div>";
    b.querySelectorAll("[data-acc]").forEach(x => x.onclick = () => { const o = G.offers.find(y => y.id === x.dataset.acc); if (o && accept(o) && o.m) closeAll(); });
  } else if (tab === "active") {
    const M = G.mission;
    b.innerHTML = "<h2>En cours</h2>" + (M ? `<div class="list"><div class="li"><div><b>${esc(M.title)}</b><br><small>${esc(M.steps[M.step].txt)} — ${esc(M.steps[M.step].at.name)}</small></div><div>Délai : <b>${Math.max(0, Math.ceil(M.deadline - absNow()))} h</b></div></div></div>` : "") +
      "<div class='list' style='margin-top:8px'>" + (G.active.length ? G.active.map(a => `<div class="li"><div><b>${esc(a.t)}</b><br><small>${KLABEL[a.k]} · mise ${fmt(a.mise)}</small></div><div>Résultat dans <b>${Math.max(1, Math.ceil(a.end - absNow()))} h</b></div></div>`).join("") : (M ? "" : "<p>Rien en cours.</p>")) +
      "</div><h2 style='margin-top:20px'>Historique</h2><div class='list'>" + (G.history.slice(-8).reverse().map(h => `<div class="li"><div><b>${esc(h.t)}</b><br><small>${esc(h.r)}</small></div></div>`).join("") || "<p>Encore rien.</p>") + "</div>";
  } else if (tab === "shop") {
    b.innerHTML = "<h2>Améliorer le studio</h2><p class='sub'>Chaque amélioration se voit dans la pièce et augmente ton standing.</p><div class='cards'>" +
      UPGRADES.map(u => { const own = G.upgrades[u.id]; return `<div class="card"><h3>${esc(u.n)}</h3><p>${esc(u.d)}</p><dl class="kv"><dt>Prix</dt><dd>${fmt(u.c)}</dd></dl><button class="go" data-up="${u.id}" ${own || G.cash < u.c ? "disabled" : ""}>${own ? "Acheté ✓" : G.cash < u.c ? "Pas assez d'argent" : "Acheter"}</button></div>`; }).join("") + "</div>";
    b.querySelectorAll("[data-up]").forEach(x => x.onclick = () => buyUp(x.dataset.up));
  } else {
    const me = net(), y = G.yanis.cash;
    b.innerHTML = `<h2>Classement</h2><p class='sub'>Jour ${G.day} sur ${DAYS}. Le plus riche à la fin gagne la partie.</p><div class='list'>
      <div class="li"><div><b>${me >= y ? "🥇" : "🥈"} Toi</b><br><small>Rue ${Math.round(G.rep)} · Standing ${G.standing}/6</small></div><b>${fmt(me)}</b></div>
      <div class="li"><div><b>${y > me ? "🥇" : "🥈"} Yanis</b><br><small>${G.yanis.jail ? "En garde à vue" : G.alliance > 0 ? "Allié" : G.grudge ? "Rancunier" : "Rival"}</small></div><b>${fmt(y)}</b></div></div>`;
  }
}
function buyUp(id) {
  const u = UPGRADES.find(x => x.id === id); if (G.cash < u.c || G.upgrades[id]) return;
  G.cash -= u.c; G.upgrades[id] = true; G.standing = Object.keys(G.upgrades).filter(k => k !== "move").length;
  ZONES.studio.applyUpgrades(G.upgrades); buildGrid(ZONES.studio); toast("Amélioration : " + u.n, "good"); hud(); renderLaptop();
  if (id === "move") setTimeout(() => endGame(false, true), 600);
}

/* --- téléphone --- */
function msg(who, text, acts) { G.msgs.unshift({ who, text, acts, read: false, done: false }); toast("📱 " + who + " : nouveau message"); if (!$("ov-phone").classList.contains("hidden")) renderPhone(); }
function openPhone() { renderPhone(); openUI("ov-phone"); G.msgs.forEach(m => m.read = true); }
function renderPhone() {
  const b = $("ph-body"); b.innerHTML = G.msgs.length ? "" : "<p style='color:#9aa6a8'>Aucun message.</p>";
  G.msgs.slice(0, 25).forEach(m => {
    const d = document.createElement("div"); d.className = "msg" + (m.done ? " done" : "");
    d.innerHTML = `<div class="who">${esc(m.who)}</div><div>${esc(m.text)}</div>`;
    if (m.acts && !m.done) { const a = document.createElement("div"); a.className = "acts"; m.acts.forEach(x => { const btn = document.createElement("button"); btn.textContent = x.l; if (x.c) btn.className = x.c; btn.onclick = () => { if (x.f() === false) return; m.done = true; renderPhone(); if (G.mission && x.l === "J'accepte") closeAll(); }; a.appendChild(btn); }); d.appendChild(a); }
    b.appendChild(d);
  });
}

/* --- objets du studio --- */
function openMail() { panel("Courrier", `<p>Une facture d'électricité « dernier rappel », une pub pour un crédit à 19,9 %, et une lettre du propriétaire :</p><p><b>Loyer : 120 € les jours 4 et 7.</b></p><p>${G.unpaid ? "<b style='color:var(--siren)'>Tu as déjà un loyer impayé. Au prochain, c'est l'expulsion.</b>" : "Deux loyers impayés et c'est la porte."}</p>`); }
function sleep() {
  if (G.t >= 6 && G.t < 18) { toast("Trop tôt pour dormir. Il y a de l'argent à faire."); return; }
  if (G.mission) { toast("Tu as une mission en cours.", "bad"); return; }
  const h = G.t < 7 ? 7 - G.t : 31 - G.t;
  panel("Dodo", "<p>Tu dors jusqu'à 7 h. Les plans en cours continuent sans toi. Tu récupères toute ta santé.</p>", [{ l: "Dormir", c: "big", f: () => { advance(h); P.hp = 100; hudBars(); toast("Bonjour. Jour " + G.day + ".", "good"); setTimeout(() => saveGame(), 600); } }, { l: "Rester éveillé" }]);
}
function openFridge() { panel("Frigo", G.upgrades.paint ? "<p>Des courses, du vrai fromage. La vie s'améliore.</p>" : "<p>Un yaourt périmé depuis 9 jours et une demi-bouteille de ketchup.</p>"); }
function lookOut() { panel("Par la fenêtre", wanted.stars ? "<p>Des gyrophares balaient la façade d'en face.</p>" : env.night > .5 ? "<p>Les néons du kebab et de l'épicerie éclairent la rue.</p>" : "<p>Le linge sèche aux balcons de la cité.</p>"); }

/* =====================================================================
   HUD
   ===================================================================== */
function hud() {
  $("h-cash").textContent = fmt(G.cash); $("h-rep").textContent = Math.round(G.rep); $("h-std").textContent = G.standing;
  $("h-bankw").classList.toggle("hidden", !G.bank); $("h-bank").textContent = fmt(G.bank);
  $("h-heat").style.width = G.heat + "%";
  const h = Math.floor(G.t), m = Math.floor((G.t - h) * 60 / 5) * 5;
  $("c-time").textContent = String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
  $("c-day").textContent = "Jour " + G.day + " / " + DAYS;
}
function hudBars() { $("b-hp").firstChild.style.width = P.hp + "%"; $("b-ar").firstChild.style.width = P.armor + "%"; }
function hudStars() { $("stars").innerHTML = [0, 1, 2, 3, 4].map(i => "<span class='" + (i < wanted.stars ? "on" : "") + "'>★</span>").join(""); }
function hudWeapon() { if (PV) { const w = WEAPONS[P.cur], am = P.ammo[P.cur]; $("w-name").textContent = (PV.police ? "Voiture de police" : "Voiture") + (w.driveby ? " · " + w.n : ""); $("w-ammo").textContent = Math.round(Math.abs(PV.v) * 3.6) + " km/h · état " + Math.max(0, Math.round(PV.hp)) + " %" + (w.driveby && am ? " · " + am.mag + "/" + am.res : ""); $("cross").classList.toggle("gun", !!w.driveby); return; } const w = WEAPONS[P.cur], am = P.ammo[P.cur]; $("w-name").textContent = w.n; $("w-ammo").textContent = w.melee ? "" : am ? am.mag + " / " + am.res : "0"; $("cross").classList.toggle("gun", !w.melee); }
function hudObjective(d) {
  const M = G.mission, o = $("obj");
  if (!M) { o.classList.add("hidden"); return; }
  const s = M.steps[M.step]; o.classList.remove("hidden");
  const left = Math.max(0, M.deadline - absNow()), hh = Math.floor(left), mm = Math.floor((left - hh) * 60);
  let extra = d !== undefined ? Math.round(d) + " m" : "";
  if (s.hold && d !== undefined && d < s.r) extra = (s.deal ? "Clients : approche-toi d'eux · " : s.burgle ? "Fouille : " : "Travail : ") + Math.floor(s.prog) + " / " + s.hold + " s";
  o.innerHTML = "<small>" + esc(M.title) + " · reste " + hh + " h " + String(mm).padStart(2, "0") + (P.carrying ? " · 🎒 " + esc(P.carrying.n) : "") + "</small>" + esc(s.txt) + " — " + esc(s.at.name) + (extra ? " · <b>" + extra + "</b>" : "");
}
/* minimap (vue de dessus, tourne avec le joueur) */
const mm = $("mm"), mx = mm.getContext("2d");
let mapImg = null;
const MX0 = -205, MZ0 = -205, MW = 410, MH = 450;
function buildMapImage() {
  const S = 2; mapImg = document.createElement("canvas"); mapImg.width = MW * S; mapImg.height = MH * S; const g = mapImg.getContext("2d");
  const X = x => (x - MX0) * S, Y = z => (z - MZ0) * S;
  g.fillStyle = "#1a1d20"; g.fillRect(0, 0, mapImg.width, mapImg.height);
  const tint = { lilas: "#2a2e26", hauts: "#26332a", indus: "#2f2a24", affaires: "#262c35" };
  D.districts.forEach(d => { g.fillStyle = tint[d.id]; g.fillRect(X(d.x0), Y(d.z0), (d.x1 - d.x0) * S, (d.z1 - d.z0) * S); });
  g.fillStyle = "#16324a"; g.fillRect(X(-205), Y(236), 410 * S, 20 * S);
  g.fillStyle = "#3a4a2e"; g.fillRect(X(-185), Y(8), 50 * S, 49 * S); g.fillRect(X(-185), Y(-185), 242 * S, 50 * S);
  D.blocks.forEach(b => { const h = b[4] === undefined ? 99 : b[4]; if (h < 5 || (b[1] - b[0]) * (b[3] - b[2]) > 20000) return; g.fillStyle = "#575a5e"; g.fillRect(X(b[0]), Y(b[2]), (b[1] - b[0]) * S, (b[3] - b[2]) * S); });
  g.fillStyle = "#121417"; RD.ZL.forEach(l => g.fillRect(X(l.a), Y(l.L - RD.hwZ(l.L)), (l.b - l.a) * S, RD.hwZ(l.L) * 2 * S)); RD.XL.forEach(l => g.fillRect(X(l.L - RD.hwX(l.L)), Y(l.a), RD.hwX(l.L) * 2 * S, (l.b - l.a) * S));
  const T = D.territory; g.fillStyle = "rgba(200,30,30,.18)"; g.fillRect(X(T.x0), Y(T.z0), (T.x1 - T.x0) * S, (T.z1 - T.z0) * S);
  const icon = (x, z, c, t) => { g.fillStyle = c; g.beginPath(); g.arc(X(x), Y(z), 13, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "bold 15px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, X(x), Y(z) + 1); };
  const sp = D.spots;
  icon(sp.armurerie.x, sp.armurerie.z, "#c0392b", "A"); icon(sp.commissariat.x, sp.commissariat.z, "#2a4aa8", "P"); icon(sp.clinique.x, sp.clinique.z, "#d02020", "+"); icon(sp.studio.x, sp.studio.z, "#e6a33a", "⌂"); icon(sp.kebab.x - 4, sp.kebab.z, "#555", "K"); icon(sp.casse.x, sp.casse.z, "#7a5a2a", "€"); icon(sp.banque.x, sp.banque.z, "#2a7a4a", "$"); icon(sp.bijouterie.x, sp.bijouterie.z, "#c9a227", "◆"); icon(sp.garage.x, sp.garage.z, "#e08a1a", "G"); icon(sp.hotel.x, sp.hotel.z, "#8a5ab0", "H"); icon(sp.showroom.x, sp.showroom.z, "#b01020", "V");
  Object.values(sp).forEach(q => { if (q.metro) icon(q.x, q.z, "#1f5e9a", "M"); });
}
let mapOpen = false;
function toggleMap() {
  if (mapOpen) { closeAll(); return; } if (uiOpen) return;
  closeAll(); if (!mapImg) buildMapImage(); mapOpen = true; uiOpen = true; $("ov-map").classList.remove("hidden"); try { document.exitPointerLock(); } catch (_) {}
  const c = $("bigmap"), g = c.getContext("2d"), sc = Math.min(c.width / MW, c.height / MH), ox = (c.width - MW * sc) / 2, oy = (c.height - MH * sc) / 2;
  g.fillStyle = "#0d1014"; g.fillRect(0, 0, c.width, c.height); g.drawImage(mapImg, ox, oy, MW * sc, MH * sc);
  const X = x => ox + (x - MX0) * sc, Y = z => oy + (z - MZ0) * sc;
  g.font = "700 22px Anton, Impact, sans-serif"; g.textAlign = "center"; g.fillStyle = "rgba(255,255,255,.75)";
  [["LES HAUTS", -64, -128], ["LES LILAS", -64, 32], ["ZONE INDUSTRIELLE", 0, 160], ["LE PORT", 0, 222], ["AFFAIRES", 132, -32]].forEach(([t, x, z]) => g.fillText(t, X(x), Y(z)));
  if (G.mission) { const s2 = G.mission.steps[G.mission.step].at; g.fillStyle = "#ffd23a"; g.strokeStyle = "#000"; g.lineWidth = 2; g.beginPath(); g.arc(X(s2.x), Y(s2.z), 9, 0, 7); g.fill(); g.stroke(); }
  g.save(); g.translate(X(P.x), Y(P.z)); g.rotate(-P.yaw + PI); g.fillStyle = "#fff"; g.strokeStyle = "#000"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 8); g.lineTo(0, 3); g.lineTo(-8, 8); g.closePath(); g.fill(); g.stroke(); g.restore();
}
function drawMinimap() {
  if (!mapImg) buildMapImage();
  const W = 200, sc = 2 * .75; mx.save(); mx.clearRect(0, 0, W, W); mx.beginPath(); mx.arc(W / 2, W / 2, W / 2, 0, 7); mx.clip();
  mx.translate(W / 2, W / 2); mx.rotate(P.yaw); mx.scale(sc / 2, sc / 2);
  mx.drawImage(mapImg, -(P.x - MX0) * 2, -(P.z - MZ0) * 2);
  const dot = (x, z, c, r) => { mx.fillStyle = c; mx.beginPath(); mx.arc((x - P.x) * 2, (z - P.z) * 2, r, 0, 7); mx.fill(); };
  actors.forEach(a => { if (!a.alive) return; if (a.kind === "police") dot(a.x, a.z, Math.floor(clockMs / 250) % 2 ? "#3a6bff" : "#ff3030", 6); else if (a.hostile || a.state === "mugger") dot(a.x, a.z, "#ff3030", 5); else if (a.act === "mission") dot(a.x, a.z, "#ffd23a", 6); });
  cars.forEach(c => { if (c.police) { const [x, z] = laneXZ(c); dot(x, z, "#5a8aff", 8); } });
  if (wanted.stars) { mx.strokeStyle = "rgba(255,60,60,.6)"; mx.lineWidth = 4; mx.beginPath(); mx.arc((wanted.lx - P.x) * 2, (wanted.lz - P.z) * 2, 60, 0, 7); mx.stroke(); }
  mx.restore();
  if (G.mission) { // balise : sur la carte ou au bord
    const s = G.mission.steps[G.mission.step].at; let dx = (s.x - P.x) * sc, dz = (s.z - P.z) * sc; const c = Math.cos(P.yaw), sn = Math.sin(P.yaw); let rx = dx * c - dz * sn, rz = dx * sn + dz * c; const L = Math.hypot(rx, rz); if (L > 88) { rx *= 88 / L; rz *= 88 / L; }
    mx.fillStyle = "#ffd23a"; mx.strokeStyle = "#000"; mx.lineWidth = 2; mx.beginPath(); mx.arc(W / 2 + rx, W / 2 + rz, 7, 0, 7); mx.fill(); mx.stroke();
  }
  mx.fillStyle = "#fff"; mx.beginPath(); mx.moveTo(W / 2, W / 2 - 9); mx.lineTo(W / 2 + 6, W / 2 + 6); mx.lineTo(W / 2, W / 2 + 2); mx.lineTo(W / 2 - 6, W / 2 + 6); mx.fill();
  mx.fillStyle = "#fff"; mx.font = "bold 12px sans-serif"; mx.textAlign = "center"; const nx = Math.sin(P.yaw) * 88, nz = -Math.cos(P.yaw) * 88; mx.fillText("N", W / 2 + nx, W / 2 + nz + 4);
}
function toast(t, tone) { const d = document.createElement("div"); d.className = "toast " + (tone || ""); d.textContent = t; $("toasts").prepend(d); setTimeout(() => d.remove(), 6500); while ($("toasts").children.length > 4) $("toasts").lastChild.remove(); }
function endGame(evicted, moved) {
  G.over = true; clearSave(); closeAll(); const me = net(), y = G.yanis.cash;
  const title = evicted ? "Expulsé" : moved ? "Chapitre 1 terminé" : (me >= y ? "Tu gagnes la partie" : "Yanis gagne la partie");
  panel(title, `<p>${evicted ? "Deux loyers impayés. Tes affaires sont sur le trottoir." : moved ? "Tu quittes le studio pour un T2. La ville commence à te connaître." : "La semaine est écoulée."}</p><p>Ton patrimoine : <b>${fmt(me)}</b> · Yanis : <b>${fmt(y)}</b></p><p>Réputation de rue : ${Math.round(G.rep)} · Standing : ${G.standing}/6 · Missions et plans : ${G.history.length}</p>`, [{ l: "Rejouer", c: "big", f: () => location.reload() }]);
  uiOpen = true;
}

/* --- démarrage --- */
applyQuality(); setZone("studio"); hud(); hudBars(); hudStars(); equip("fists");
/* =====================================================================
   SAUVEGARDE (dans le navigateur, sur cet appareil)
   ===================================================================== */
const SAVE_KEY = "la-combine-save-v1";
const numOr = (v, d, lo, hi) => (typeof v === "number" && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const objOr = v => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
function saveGame(silent) {
  if (!G.started || G.over || P.dead || G.mission || wanted.stars > 0 || G.rob) return false;
  try {
    const data = { v: 1, at: Date.now(), G: { t: G.t, day: G.day, cash: G.cash, bank: G.bank, rep: G.rep, heat: G.heat, standing: G.standing, seen: G.seen, sold: G.sold, luxe: G.luxe, upgrades: G.upgrades, unpaid: G.unpaid, grudge: G.grudge, alliance: G.alliance, yanis: G.yanis, history: G.history.slice(-20), lastHour: G.lastHour, rain: !!G.rain },
      P: { hp: P.hp, armor: P.armor, weapons: P.weapons, ammo: P.ammo, cur: P.cur } };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data)); if (!silent) toast("Partie sauvegardée.", "good"); return true;
  } catch (e) { return false; }
}
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); return s && s.v === 1 && s.G && s.P ? s : null; } catch (e) { return null; } }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }
function applySave(s) {
  const g = s.G;
  G.t = numOr(g.t, 8, 0, 23.99); G.day = Math.round(numOr(g.day, 1, 1, 7)); G.cash = numOr(g.cash, 150, -1e7, 1e9); G.bank = numOr(g.bank, 0, 0, 1e9); G.rep = numOr(g.rep, 0, 0, 1e6); G.heat = numOr(g.heat, 0, 0, 100);
  G.standing = Math.round(numOr(g.standing, 0, 0, 6)); G.luxe = g.luxe ? 1 : 0; G.unpaid = Math.round(numOr(g.unpaid, 0, 0, 9)); G.grudge = !!g.grudge; G.alliance = numOr(g.alliance, 0, 0, 1e6); G.lastHour = Math.floor(numOr(g.lastHour, G.t, 0, 23)); G.rain = !!g.rain;
  G.seen = objOr(g.seen); G.sold = objOr(g.sold); G.upgrades = {}; Object.keys(objOr(g.upgrades)).forEach(k => { if (g.upgrades[k] === true) G.upgrades[k] = true; });
  const y = objOr(g.yanis); G.yanis = { cash: numOr(y.cash, 150, -1e7, 1e9), jail: numOr(y.jail, 0, 0, 1e3) };
  G.history = Array.isArray(g.history) ? g.history.filter(h => h && typeof h.t === "string" && typeof h.r === "string").slice(-20).map(h => ({ t: h.t, r: h.r, ok: !!h.ok })) : [];
  const p = s.P; P.hp = numOr(p.hp, 100, 1, 100); P.armor = numOr(p.armor, 0, 0, 100);
  P.weapons = { fists: true }; Object.keys(objOr(p.weapons)).forEach(k => { if (WEAPONS[k] && p.weapons[k] === true) P.weapons[k] = true; });
  P.ammo = {}; Object.keys(objOr(p.ammo)).forEach(k => { const a = p.ammo[k]; if (WEAPONS[k] && a) P.ammo[k] = { mag: Math.round(numOr(a.mag, 0, 0, 200)), res: Math.round(numOr(a.res, 0, 0, 2000)) }; });
  equip(P.weapons[p.cur] ? p.cur : "fists");
  ZONES.studio.applyUpgrades(G.upgrades); buildGrid(ZONES.studio); hud(); hudBars();
}
let autoT = 120;
const SAVED = loadSave();
$("loading").classList.add("hidden"); $("b-start").disabled = false; $("b-start").textContent = SAVED ? "Continuer · jour " + SAVED.G.day + " · " + fmt(numOr(SAVED.G.cash, 0, -1e9, 1e9)) : "Entrer chez moi";
if (SAVED) { $("b-new").classList.remove("hidden"); $("b-new").addEventListener("click", () => { if (!confirmNew) { confirmNew = true; $("b-new").textContent = "Effacer la sauvegarde et recommencer ?"; return; } clearSave(); started2 = false; startGame(false); }); }
let confirmNew = false, started2 = false;
$("b-start").addEventListener("click", () => startGame(!!SAVED));
function startGame(cont) {
  if (started2) return; started2 = true;
  if (cont && SAVED) applySave(SAVED);
  $("title").classList.add("hidden"); ["hud", "clock", "cross", "loc", "mm", "bars"].forEach(i => $(i).classList.remove("hidden"));
  G.started = true; audioInit(); refreshOffers(); cv.focus();
  setTimeout(() => msg("Maman", "Tu manges bien au moins ? Et ton loyer, ça va ?"), 1500);
  setTimeout(() => contactOffer(), 9000);
  try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
  if (cont) setTimeout(() => toast("Partie reprise : jour " + G.day + ".", "good"), 600);
}
if (window.ANIMALS) ANIMALS.init({ group: D.group, free: (x, z, y, r) => free(x, z, y, r, D), sidewalk: nearestSidewalkSpot, districtOf, spots: D.spots, alive: a => actors.includes(a) && a.alive, bark });
requestAnimationFrame(loop);
if (location.hash === "#debug") window.DBG = { step: n => { for (let i = 0; i < n; i++) step(.05); }, G, P, player: P, advance, accept, setZone, ZONES, R, actors, cars, wanted, crime, startMission, POOL, makeOffer, tryFire, equip, WEAPONS, spawnActor, missionInteract, enterCar, exitCar, carActs, pv: () => PV, keys, WX, ZONES, setAim: v => aiming = v, startRob, getTarget: () => target, hurt: () => hurtT, D, sellCar, nearGarage, openMetro, bankMove, toggleMap, cars, districtOf, spawnCar, setDist: () => { curDist = null; } };
}
