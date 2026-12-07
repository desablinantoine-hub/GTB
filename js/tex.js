/* La Combine — textures procédurales (aucune image externe). */
window.TX = (function () {
  "use strict";
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function canvas(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h); return c;
  }
  function tex(c, srgb, rep) {
    const t = new THREE.CanvasTexture(c);
    if (srgb !== false) t.encoding = THREE.sRGBEncoding;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (rep) t.repeat.set(rep[0], rep[1]);
    return t;
  }
  function noise(g, w, h, n, a, dark) {
    for (let i = 0; i < n; i++) {
      const v = dark ? 0 : (Math.random() < .5 ? 0 : 255);
      g.fillStyle = "rgba(" + v + "," + v + "," + v + "," + (a * Math.random()) + ")";
      g.fillRect(Math.random() * w, Math.random() * h, rnd(1, 3), rnd(1, 3));
    }
  }
  function stain(g, x, y, r, rgba) {
    const gr = g.createRadialGradient(x, y, 1, x, y, r);
    gr.addColorStop(0, rgba); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function streaks(g, w, h, n, a) {
    for (let i = 0; i < n; i++) {
      const x = rnd(0, w), y = rnd(0, h * .7), len = rnd(40, h * .6), wd = rnd(3, 14);
      const gr = g.createLinearGradient(0, y, 0, y + len);
      gr.addColorStop(0, "rgba(40,32,20," + a + ")"); gr.addColorStop(1, "rgba(40,32,20,0)");
      g.fillStyle = gr; g.fillRect(x, y, wd, len);
    }
  }
  function crack(g, x, y, n, step) {
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < n; k++) { x += rnd(-step, step); y += rnd(step * .3, step * 1.2); g.lineTo(x, y); }
    g.stroke();
  }
  // Copie en niveaux de gris -> carte de relief
  function heightFrom(src, contrast) {
    return canvas(src.width, src.height, (g, w, h) => {
      g.filter = "grayscale(1) contrast(" + (contrast || 1.6) + ")"; g.drawImage(src, 0, 0);
    });
  }

  /* ---------- Façades : une tuile = 8 travées x 4 étages (24 m x 12 m), 64 px / 3 m ---------- */
  const BAY = 64;
  function facade(style) {
    const cols = 8, rows = 4, w = cols * BAY, h = rows * BAY;
    const lit = []; // fenêtres allumées la nuit
    const base = { hlm: "#b9b2a3", ancien: pick(["#c9a26b", "#cf9c72", "#b9915f"]), tour: "#8f8d88", lointain: "#4b4f57" }[style];
    const col = canvas(w, h, (g) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h); noise(g, w, h, 16000, .08);
      if (style === "hlm" || style === "tour") { // panneaux béton
        g.strokeStyle = "rgba(60,55,45,.35)"; g.lineWidth = 1;
        for (let x = 0; x <= w; x += BAY) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
        for (let y = 0; y <= h; y += BAY) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      }
      for (let i = 0; i < 14; i++) stain(g, rnd(0, w), rnd(0, h), rnd(20, 70), "rgba(50,40,25,.22)");
      streaks(g, w, h, 22, .28);
      if (style === "ancien") for (let i = 0; i < 6; i++) { // crépi qui tombe
        g.fillStyle = "rgba(150,140,125,.9)"; g.beginPath(); const cx = rnd(0, w), cy = rnd(0, h), r = rnd(8, 22);
        for (let a = 0; a < 6.3; a += .5) g.lineTo(cx + Math.cos(a) * r * rnd(.6, 1.3), cy + Math.sin(a) * r * rnd(.6, 1.2)); g.fill();
      }
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x = c * BAY, y = r * BAY;
        const ww = style === "ancien" ? 22 : 30, wh = style === "ancien" ? 40 : 30;
        const wx = x + (BAY - ww) / 2, wy = y + (style === "ancien" ? 12 : 18);
        const kind = Math.random();
        // vitre
        const gr = g.createLinearGradient(wx, wy, wx + ww, wy + wh);
        gr.addColorStop(0, "#2c3742"); gr.addColorStop(.6, "#16202a"); gr.addColorStop(1, "#3a4652");
        g.fillStyle = gr; g.fillRect(wx, wy, ww, wh);
        g.strokeStyle = style === "ancien" ? "#e8e0cf" : "#d9d6cf"; g.lineWidth = 2; g.strokeRect(wx, wy, ww, wh);
        g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.stroke();
        if (style === "ancien") {
          const shut = pick(["#4f7a6a", "#6a8fa8", "#8a6b4e", "#7d8f62"]);
          if (kind < .35) { g.fillStyle = shut; g.fillRect(wx - 1, wy, ww + 2, wh); g.strokeStyle = "rgba(0,0,0,.35)"; for (let k = 4; k < wh; k += 5) { g.beginPath(); g.moveTo(wx, wy + k); g.lineTo(wx + ww, wy + k); g.stroke(); } }
          else { g.fillStyle = shut; g.fillRect(wx - 11, wy, 10, wh); g.fillRect(wx + ww + 1, wy, 10, wh); }
          g.strokeStyle = "#222"; g.lineWidth = 1.2; g.strokeRect(wx - 2, wy + wh - 12, ww + 4, 12); // garde-corps
          for (let k = 0; k < ww + 4; k += 4) { g.beginPath(); g.moveTo(wx - 2 + k, wy + wh - 12); g.lineTo(wx - 2 + k, wy + wh); g.stroke(); }
        } else if (kind < .3) { // volet roulant baissé
          const d = rnd(.4, 1); g.fillStyle = "#c9c2b0"; g.fillRect(wx, wy, ww, wh * d);
          g.strokeStyle = "rgba(0,0,0,.2)"; for (let k = 3; k < wh * d; k += 3) { g.beginPath(); g.moveTo(wx, wy + k); g.lineTo(wx + ww, wy + k); g.stroke(); }
        }
        if (style !== "ancien" && Math.random() < .25) { g.fillStyle = "#ddd"; g.beginPath(); g.ellipse(wx + ww + 8, wy + 6, 6, 6, 0, 0, 7); g.fill(); } // parabole
        if (kind > .3 && Math.random() < .5) lit.push([wx + 2, wy + 2, ww - 4, wh - 4, Math.random() < .8 ? "#ffcf8a" : "#9cc4ff"]);
      }
      g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, h - 6, w, 6);
    });
    const em = canvas(w, h, (g) => {
      g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
      lit.forEach(([x, y, a, b, c]) => { g.fillStyle = c; g.fillRect(x, y, a, b); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x + a / 2 - 1, y, 2, b); });
    });
    return { map: tex(col), emissiveMap: tex(em), bumpMap: tex(heightFrom(col), false), tileW: 24, tileH: 12 };
  }


  /* ---------- Façades des nouveaux quartiers : haussmann, verre, usine, villa ---------- */
  function facade2(style) {
    const cols = 8, rows = 4, w = cols * BAY, h = rows * BAY, lit = [];
    const col = canvas(w, h, (g) => {
      if (style === "verre") {
        const tint = pick([["#1d3b52", "#5f8fae"], ["#22404a", "#6fa3a8"], ["#2a3340", "#8aa0b8"], ["#18304a", "#4f86b8"]]);
        const gr = g.createLinearGradient(0, 0, w * .3, h); gr.addColorStop(0, tint[1]); gr.addColorStop(.55, tint[0]); gr.addColorStop(1, tint[1]);
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let r = 0; r < rows; r++) {
          g.fillStyle = "rgba(15,20,26,.85)"; g.fillRect(0, r * BAY + BAY - 12, w, 12); // allège
          for (let x = 0; x < w; x += 32) { if (Math.random() < .35) { g.fillStyle = "rgba(255,255,255," + rnd(.03, .12) + ")"; g.fillRect(x, r * BAY, 32, BAY - 12); } }
          if (Math.random() < .55) { const x0 = Math.floor(rnd(0, 6)) * 64, n = Math.floor(rnd(1, 4)) * 64; lit.push([x0, r * BAY + 2, n, BAY - 16, Math.random() < .7 ? "#d8ecff" : "#fff2d0"]); }
        }
        g.fillStyle = "rgba(200,210,220,.55)"; for (let x = 0; x <= w; x += 32) g.fillRect(x - 1, 0, 2, h);
        for (let y = 0; y <= h; y += BAY) g.fillRect(0, y - 1, w, 2);
      } else if (style === "haussmann") {
        g.fillStyle = "#cbbda2"; g.fillRect(0, 0, w, h); noise(g, w, h, 14000, .06);
        g.strokeStyle = "rgba(120,100,70,.28)"; g.lineWidth = 1;
        for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
        for (let i = 0; i < 8; i++) stain(g, rnd(0, w), rnd(0, h), rnd(20, 60), "rgba(90,70,40,.12)");
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const x = c * BAY, y = r * BAY, ww = 24, wh = 44, wx = x + 20, wy = y + 10;
          g.fillStyle = "#cdbd9e"; g.fillRect(wx - 5, wy - 6, ww + 10, 6); // fronton
          const gr = g.createLinearGradient(wx, wy, wx + ww, wy + wh); gr.addColorStop(0, "#3a4650"); gr.addColorStop(.6, "#1a222a"); gr.addColorStop(1, "#4a5662");
          g.fillStyle = gr; g.fillRect(wx, wy, ww, wh); g.strokeStyle = "#f2ece0"; g.lineWidth = 2; g.strokeRect(wx, wy, ww, wh);
          g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 3); g.lineTo(wx + ww, wy + wh / 3); g.stroke();
          if (Math.random() < .55) lit.push([wx + 2, wy + 2, ww - 4, wh - 4, Math.random() < .85 ? "#ffd59a" : "#fff0d0"]);
        }
        g.strokeStyle = "#1b1b1b"; g.lineWidth = 1.4; // balcons filants (fer forgé)
        [1, 3].forEach(r => { const y = r * BAY + 40; g.strokeRect(2, y, w - 4, 14); for (let x = 4; x < w; x += 6) { g.beginPath(); g.arc(x, y + 7, 3, 0, 7); g.stroke(); } g.fillStyle = "#bfb092"; g.fillRect(0, y + 14, w, 4); });
      } else if (style === "usine") {
        g.fillStyle = "#7a3b2a"; g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 * 8; x < w; x += 16) { const v = rnd(-14, 14); g.fillStyle = "rgb(" + (128 + v) + "," + (58 + v / 2) + "," + (40 + v / 3) + ")"; g.fillRect(x + 1, y + 1, 14, 6); }
        streaks(g, w, h, 30, .35);
        for (let r = 0; r < rows; r += 2) for (let c = 0; c < cols; c += 2) {
          const wx = c * BAY + 14, wy = r * BAY + 14, ww = 100, wh = 92;
          g.fillStyle = "#c8b89a"; g.fillRect(wx - 4, wy + wh, ww + 8, 6);
          for (let py = 0; py < wh; py += 12) for (let px = 0; px < ww; px += 12) { const broken = Math.random() < .08; g.fillStyle = broken ? "#0a0a0a" : (Math.random() < .5 ? "#5b6a6a" : "#46534f"); g.fillRect(wx + px + 1, wy + py + 1, 10, 10); }
          if (Math.random() < .25) lit.push([wx, wy, ww, wh, "#ffc070"]);
        }
      } else { // villa
        g.fillStyle = "#d3cbbd"; g.fillRect(0, 0, w, h); noise(g, w, h, 9000, .05);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c += 2) {
          const wx = c * BAY + 16, wy = r * BAY + 10, ww = 96, wh = 46;
          const gr = g.createLinearGradient(wx, wy, wx + ww, wy + wh); gr.addColorStop(0, "#5f7f96"); gr.addColorStop(.5, "#22313d"); gr.addColorStop(1, "#7a98ad");
          g.fillStyle = gr; g.fillRect(wx, wy, ww, wh); g.fillStyle = "#3a3a3a"; g.fillRect(wx, wy, ww, 3); g.fillRect(wx + ww / 2 - 1, wy, 2, wh);
          if (Math.random() < .4) { g.fillStyle = "#b08a5a"; for (let k = 0; k < wh; k += 5) g.fillRect(wx + ww / 2 + 2, wy + k, ww / 2 - 2, 3); }
          if (Math.random() < .5) lit.push([wx + 2, wy + 4, ww - 4, wh - 6, "#ffe0b0"]);
        }
      }
    });
    const em = canvas(w, h, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); lit.forEach(([x, y, a, b, c]) => { g.fillStyle = c; g.fillRect(x, y, a, b); }); });
    return { map: tex(col), emissiveMap: tex(em), bumpMap: tex(heightFrom(col), false), tileW: style === "usine" ? 24 : 24, tileH: 12 };
  }
  function water() {
    const n = canvas(256, 256, (g, w, h) => { g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.strokeStyle = "rgba(" + (Math.random() < .5 ? "255,255,255" : "0,0,0") + "," + rnd(.05, .2) + ")"; g.lineWidth = rnd(1, 3); const x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 4, x + rnd(15, 40), y); g.stroke(); } });
    return tex(n, false);
  }

  /* ---------- Sol ---------- */
  function asphalt() {
    const s = 1024;
    let rough;
    const col = canvas(s, s, (g) => {
      g.fillStyle = "#2b2c2e"; g.fillRect(0, 0, s, s); noise(g, s, s, 60000, .12);
      for (let i = 0; i < 10; i++) { g.fillStyle = "rgba(20,20,22,.6)"; g.fillRect(rnd(0, s), rnd(0, s), rnd(60, 220), rnd(60, 180)); } // rapiéçages
      g.strokeStyle = "rgba(10,10,10,.8)"; g.lineWidth = 1.5;
      for (let i = 0; i < 18; i++) crack(g, rnd(0, s), rnd(0, s), 20, 14);
      for (let i = 0; i < 20; i++) stain(g, rnd(0, s), rnd(0, s), rnd(30, 90), "rgba(0,0,0,.35)");
    });
    rough = canvas(s, s, (g) => {
      g.fillStyle = "#d8d8d8"; g.fillRect(0, 0, s, s); noise(g, s, s, 30000, .2, true);
      for (let i = 0; i < 9; i++) { // flaques : très lisses
        const x = rnd(0, s), y = rnd(0, s), r = rnd(40, 120);
        const gr = g.createRadialGradient(x, y, r * .3, x, y, r); gr.addColorStop(0, "#151515"); gr.addColorStop(1, "rgba(216,216,216,0)");
        g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 1.4, r * .8, rnd(0, 3), 0, 7); g.fill();
      }
    });
    return { map: tex(col), roughnessMap: tex(rough, false), bumpMap: tex(heightFrom(col, 2), false) };
  }
  function sidewalk() {
    const s = 512;
    const col = canvas(s, s, (g) => {
      for (let y = 0; y < s; y += 64) for (let x = 0; x < s; x += 64) {
        const v = 120 + Math.floor(rnd(-12, 12)); g.fillStyle = "rgb(" + v + "," + (v - 3) + "," + (v - 8) + ")"; g.fillRect(x + 1, y + 1, 62, 62);
      }
      g.fillStyle = "#4a4743"; for (let i = 0; i <= s; i += 64) { g.fillRect(i - 1, 0, 2, s); g.fillRect(0, i - 1, s, 2); }
      noise(g, s, s, 20000, .12);
      for (let i = 0; i < 14; i++) stain(g, rnd(0, s), rnd(0, s), rnd(10, 50), "rgba(30,25,15,.35)");
      for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(20,20,20,.7)"; g.beginPath(); g.arc(rnd(0, s), rnd(0, s), rnd(2, 4), 0, 7); g.fill(); } // chewing-gums
    });
    return { map: tex(col), bumpMap: tex(heightFrom(col, 2.5), false) };
  }
  function dirt() {
    const s = 512;
    const col = canvas(s, s, (g) => {
      g.fillStyle = "#5a4e3c"; g.fillRect(0, 0, s, s); noise(g, s, s, 40000, .15);
      for (let i = 0; i < 40; i++) stain(g, rnd(0, s), rnd(0, s), rnd(20, 70), Math.random() < .5 ? "rgba(70,90,40,.45)" : "rgba(40,30,20,.4)");
      for (let i = 0; i < 900; i++) { g.strokeStyle = "rgba(" + (80 + rnd(0, 40)) + "," + (100 + rnd(0, 40)) + ",50,.6)"; const x = rnd(0, s), y = rnd(0, s); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y - rnd(3, 8)); g.stroke(); }
    });
    return { map: tex(col), bumpMap: tex(heightFrom(col), false) };
  }
  function grass() {
    const s = 512;
    const col = canvas(s, s, (g) => {
      g.fillStyle = "#3f5a2a"; g.fillRect(0, 0, s, s); noise(g, s, s, 30000, .12);
      for (let i = 0; i < 30; i++) stain(g, rnd(0, s), rnd(0, s), rnd(20, 70), Math.random() < .6 ? "rgba(90,110,40,.45)" : "rgba(70,55,30,.4)");
      for (let i = 0; i < 2500; i++) { g.strokeStyle = "rgba(" + (60 + rnd(0, 50)) + "," + (100 + rnd(0, 60)) + ",40,.7)"; const x = rnd(0, s), y = rnd(0, s); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y - rnd(3, 9)); g.stroke(); }
    });
    return { map: tex(col), bumpMap: tex(heightFrom(col), false) };
  }
  function corrugated(color) {
    const c = canvas(256, 128, (g, w, h) => { for (let x = 0; x < w; x += 8) { g.fillStyle = (x / 8) % 2 ? color : shadeHex(color, -25); g.fillRect(x, 0, 8, h); } noise(g, w, h, 3000, .15); for (let i = 0; i < 8; i++) stain(g, rnd(0, w), rnd(0, h), rnd(15, 40), "rgba(90,45,20,.45)"); });
    return { map: tex(c), bumpMap: tex(heightFrom(c, 3), false) };
  }
  function shadeHex(hex, d) { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, v + d)); return "rgb(" + f(n >> 16) + "," + f((n >> 8) & 255) + "," + f(n & 255) + ")"; }
  function concrete(tone) {
    const s = 512;
    const col = canvas(s, s, (g) => {
      g.fillStyle = tone || "#8d8a84"; g.fillRect(0, 0, s, s); noise(g, s, s, 30000, .12);
      for (let i = 0; i < 16; i++) stain(g, rnd(0, s), rnd(0, s), rnd(20, 80), "rgba(30,28,20,.3)");
      streaks(g, s, s, 16, .3); g.strokeStyle = "rgba(20,20,20,.5)"; for (let i = 0; i < 6; i++) crack(g, rnd(0, s), rnd(0, s), 14, 10);
    });
    return { map: tex(col), bumpMap: tex(heightFrom(col), false) };
  }
  function brick() {
    const s = 512;
    const col = canvas(s, s, (g) => {
      g.fillStyle = "#6d6359"; g.fillRect(0, 0, s, s);
      for (let y = 0, r = 0; y < s; y += 32, r++) for (let x = (r % 2) * -32; x < s; x += 64) {
        const v = rnd(-20, 20); g.fillStyle = "rgb(" + (140 + v) + "," + (70 + v / 2) + "," + (52 + v / 3) + ")"; g.fillRect(x + 2, y + 2, 60, 28);
      }
      noise(g, s, s, 20000, .15); streaks(g, s, s, 10, .35);
    });
    return { map: tex(col), bumpMap: tex(heightFrom(col, 2.5), false) };
  }

  /* ---------- Graffitis, enseignes ---------- */
  function graffiti(w, h, words, bg) {
    const c = canvas(w, h, (g) => {
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); noise(g, w, h, w * h / 40, .1); streaks(g, w, h, 8, .3); }
      const cols = ["#ff3b4a", "#ffd23a", "#3bd2ff", "#ffffff", "#9cff57", "#ff7ad9", "#111111"];
      for (let i = 0; i < words.length; i++) {
        const t = words[i], fs = rnd(h * .25, h * .55);
        g.save(); g.translate(rnd(w * .05, w * .7), rnd(fs, h - 8)); g.rotate(rnd(-.15, .1));
        g.font = "900 " + fs + "px Anton, Impact, sans-serif"; g.lineJoin = "round";
        g.lineWidth = fs * .16; g.strokeStyle = pick(cols); g.strokeText(t, 0, 0);
        g.fillStyle = pick(cols); g.fillText(t, 0, 0);
        g.lineWidth = 2; g.strokeStyle = "rgba(0,0,0,.8)"; g.strokeText(t, 0, 0); g.restore();
      }
      for (let i = 0; i < 6; i++) { g.strokeStyle = pick(cols); g.lineWidth = rnd(2, 4); g.beginPath(); let x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += rnd(-30, 30); y += rnd(-15, 15); g.lineTo(x, y); } g.stroke(); }
    });
    return tex(c);
  }
  function sign(text, fg, bg, w, h, font) {
    return tex(canvas(w || 512, h || 128, (g, W, H) => {
      g.fillStyle = bg || "#000"; g.fillRect(0, 0, W, H);
      g.font = (font || "700 " + Math.floor(H * .55) + "px Anton, Impact, sans-serif"); g.textAlign = "center"; g.textBaseline = "middle";
      g.shadowColor = fg; g.shadowBlur = H * .15; g.fillStyle = fg; g.fillText(text, W / 2, H / 2 + 2);
    }));
  }
  function shopFront(kind) {
    const w = 512, h = 170;
    return tex(canvas(w, h, (g) => {
      if (kind === "rideau") {
        g.fillStyle = "#8c9196"; g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 6) { g.fillStyle = y % 12 ? "#7d8287" : "#9aa0a5"; g.fillRect(0, y, w, 3); }
        noise(g, w, h, 8000, .15);
        g.drawImage(graffiti(w, h, ["KZ", "13", "BOSS"]).image, 0, 0);
        g.fillStyle = "#fff"; g.fillRect(w * .62, h * .3, 140, 50); g.fillStyle = "#c00"; g.font = "bold 26px sans-serif"; g.fillText("À VENDRE", w * .62 + 8, h * .3 + 34);
      } else {
        g.fillStyle = "#2a2a2a"; g.fillRect(0, 0, w, h);
        const gr = g.createLinearGradient(0, 20, 0, h); gr.addColorStop(0, "#3d4c58"); gr.addColorStop(1, "#1c252c");
        g.fillStyle = gr; g.fillRect(20, 20, w * .62, h - 20); // vitrine
        g.fillStyle = "#4a3726"; g.fillRect(w * .72, 30, 110, h - 30); // porte
        if (kind === "epicerie") { for (let i = 0; i < 26; i++) { g.fillStyle = pick(["#e53", "#fc3", "#3a5", "#39f", "#fff"]); g.fillRect(30 + (i % 13) * 22, 60 + Math.floor(i / 13) * 40, 16, 26); } }
        if (kind === "kebab") { g.fillStyle = "#c6893f"; g.beginPath(); g.moveTo(150, 50); g.lineTo(175, 50); g.lineTo(168, 150); g.lineTo(157, 150); g.fill(); g.fillStyle = "#fff"; g.font = "bold 20px sans-serif"; g.fillText("Menu 7,50 €", 40, 80); }
        if (kind === "armurerie") { g.strokeStyle = "#111"; g.lineWidth = 4; for (let x = 24; x < w * .64; x += 18) { g.beginPath(); g.moveTo(x, 20); g.lineTo(x, h); g.stroke(); } g.fillStyle = "#c8c8c8"; g.font = "bold 18px sans-serif"; g.fillText("CHASSE · TIR · DÉFENSE", 34, 60); }
        if (kind === "pharmacie") { g.fillStyle = "#2fbf5a"; g.fillRect(60, 60, 60, 20); g.fillRect(80, 40, 20, 60); }
        if (kind === "boulangerie") { for (let i = 0; i < 9; i++) { g.fillStyle = "#c98a3a"; g.beginPath(); g.ellipse(50 + i * 28, 120, 12, 6, 0, 0, 7); g.fill(); } }
        if (kind === "laverie") { for (let i = 0; i < 4; i++) { g.fillStyle = "#ddd"; g.fillRect(34 + i * 66, 60, 56, 80); g.fillStyle = "#3a4a5a"; g.beginPath(); g.arc(62 + i * 66, 100, 20, 0, 7); g.fill(); } }
        if (kind === "bar") { g.fillStyle = "#ffcf7a"; g.globalAlpha = .4; g.fillRect(20, 20, w * .62, h - 20); g.globalAlpha = 1; g.fillStyle = "#fff"; g.font = "bold 18px sans-serif"; g.fillText("PMU · CAFÉ · LOTO", 40, 70); }
        if (kind === "bijouterie") { g.fillStyle = "#11100e"; g.fillRect(20, 20, w * .62, h - 20); for (let i = 0; i < 7; i++) { g.fillStyle = "#e8d9a8"; g.fillRect(36 + i * 40, 110, 30, 6); g.strokeStyle = "#ffe9a0"; g.lineWidth = 2; g.beginPath(); g.arc(51 + i * 40, 92, 9, 0, 7); g.stroke(); g.fillStyle = "#bfe8ff"; g.beginPath(); g.arc(51 + i * 40, 83, 3, 0, 7); g.fill(); } g.fillStyle = "#c9b27a"; g.font = "italic 20px Georgia, serif"; g.fillText("Joaillier depuis 1921", 40, 56); }
        if (kind === "banque") { g.fillStyle = "#cfd6dc"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a3a48"; g.fillRect(20, 30, w * .62, h - 30); g.fillStyle = "#e9eef2"; g.font = "bold 22px sans-serif"; g.fillText("Agence · Coffres · DAB", 40, 70); g.fillStyle = "#1f5e3a"; g.fillRect(40, 96, 60, 40); g.fillStyle = "#fff"; g.font = "bold 14px sans-serif"; g.fillText("24/24", 50, 121); }
        if (kind === "cafe") { g.fillStyle = "#ffdca0"; g.globalAlpha = .35; g.fillRect(20, 20, w * .62, h - 20); g.globalAlpha = 1; g.fillStyle = "#fff"; g.font = "italic 22px Georgia, serif"; g.fillText("Brasserie · Terrasse", 40, 70); }
        if (kind === "boutique") { for (let i = 0; i < 5; i++) { g.fillStyle = pick(["#e8e2d8", "#1b1b1b", "#7a2230", "#c9b27a"]); g.fillRect(40 + i * 54, 60, 34, 90); g.fillStyle = "#ddd"; g.fillRect(55 + i * 54, 48, 4, 14); } }
        if (kind === "galerie") { g.fillStyle = "#f4f2ee"; g.fillRect(20, 20, w * .62, h - 20); for (let i = 0; i < 3; i++) { g.fillStyle = pick(["#d23", "#24a", "#fc3", "#111"]); g.fillRect(40 + i * 100, 50, 70, 70); } }
        if (kind === "immo") { g.fillStyle = "#fff"; for (let i = 0; i < 8; i++) { g.fillRect(34 + (i % 4) * 72, 40 + Math.floor(i / 4) * 62, 60, 52); } g.fillStyle = "#c22"; g.font = "bold 12px sans-serif"; for (let i = 0; i < 8; i++) g.fillText((rnd(4, 19) | 0) + "00 000 €", 38 + (i % 4) * 72, 88 + Math.floor(i / 4) * 62); }
        if (kind === "auto") { g.fillStyle = "#e8eef2"; g.fillRect(20, 20, w * .62, h - 20); g.fillStyle = "#111"; g.beginPath(); g.ellipse(170, 120, 120, 22, 0, 0, 7); g.fill(); g.fillStyle = "#b01020"; g.beginPath(); g.moveTo(60, 120); g.quadraticCurveTo(110, 70, 220, 82); g.lineTo(280, 110); g.lineTo(280, 125); g.lineTo(60, 125); g.fill(); }
        if (kind === "garage") { g.fillStyle = "#5a5f66"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? "#4c5157" : "#6a7077"; g.fillRect(10, y, w - 20, 5); } g.fillStyle = "#ffcc33"; g.font = "bold 22px sans-serif"; g.fillText("ATELIER · CARROSSERIE", 30, 60); }
        if (kind === "tabac") { g.fillStyle = "#fff"; g.font = "bold 18px sans-serif"; g.fillText("FDJ · LOTO · PMU", 40, 70); g.fillStyle = "#ffd23a"; g.fillRect(40, 90, 80, 50); }
        noise(g, w, h, 6000, .1);
        g.fillStyle = "rgba(255,255,255,.07)"; g.beginPath(); g.moveTo(40, 20); g.lineTo(120, 20); g.lineTo(60, h); g.lineTo(20, h); g.fill();
      }
    }));
  }
  function glow(color) { // halo pour les lumières (sol, lampadaires)
    return tex(canvas(128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
      gr.addColorStop(0, color); gr.addColorStop(.4, color.replace(/[\d.]+\)$/, ".25)")); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    }));
  }
  function smoke() {
    return tex(canvas(128, 128, (g) => {
      for (let i = 0; i < 18; i++) stain(g, rnd(40, 88), rnd(40, 88), rnd(20, 40), "rgba(200,200,200,.12)");
    }));
  }

  return { canvas, tex, noise, stain, facade, facade2, water, grass, corrugated, asphalt, sidewalk, dirt, concrete, brick, graffiti, sign, shopFront, glow, smoke, rnd, pick, heightFrom };
})();
