// ============================================================================
// moon — 1969 · Apollo 11 live television, watched on a living-room CRT.
// Everything inside the picture is drawn (in screen coordinates) into a
// low-res monochrome "raster" canvas, then pushed through a TV signal chain:
// vidicon lag ghosts → bloom → multipath echo → sync jitter + barrel bulge →
// scanlines → snow → hum bar → phosphor tint → glass → walnut cabinet.
// The pelican is drawn by the same lighting / grey palette as the LM and the
// astronaut, so it is "filmed" by the same camera.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = PEL.W, H = PEL.H;
  // raster: the 4:3 region of the screen the broadcast covers (overscanned by the glass)
  const RX = 300, RY = 49, RW = 1320, RH = 990;
  const PS = 0.75, PW = 990, PH = 743; // low-res raster canvas (screen * PS)
  // glass opening of the tube (4:3)
  const GX = 330, GY = 74, GW = 1260, GH = 948, GR = 70;
  const GCX = GX + GW / 2, GCY = GY + GH / 2;
  const HOR = 360, GND = 840;
  const depthY = (p) => HOR + p * (GND - HOR);
  const PL = { far: 0.05, lm: 0.3, astro: 0.7, near: 1, fore: 1.32 };
  const g3 = (v) => { v = Math.round(M.clamp(v, 0, 255)); return `rgb(${v},${v},${v})`; };
  const ga = (v, a) => { v = Math.round(M.clamp(v, 0, 255)); return `rgba(${v},${v},${v},${a})`; };

  // ------------------------------------------------------------- motion ----
  // camera (near-ground) pan speed, px/s: slow ride, a whip-pan during the big leap
  const VK = [[-3, 130], [3.15, 130], [3.65, 560], [4.45, 560], [5.15, 150], [12, 150]];
  function camRaw(t) {
    let s = 0;
    for (let i = 0; i < VK.length - 1; i++) {
      const [t0, v0] = VK[i], [t1, v1] = VK[i + 1];
      if (t <= t0) break;
      const te = Math.min(t, t1);
      const ve = v0 + ((v1 - v0) * (te - t0)) / (t1 - t0);
      s += ((te - t0) * (v0 + ve)) / 2;
    }
    return s;
  }
  const CAM0 = camRaw(0);
  const camX = (t) => camRaw(t) - CAM0;
  // low-gravity hops [start, end, height]
  const HOPS = [[1.2, 3.0, 95], [3.0, 5.4, 235], [5.7, 7.2, 72]];
  function hopAt(t) {
    for (const h of HOPS) if (t > h[0] && t < h[1]) {
      const u = (t - h[0]) / (h[1] - h[0]);
      return { y: -4 * h[2] * u * (1 - u), u, h };
    }
    return null;
  }
  const DXK = [[0.7, 0], [3.0, 40], [4.5, 235], [6.0, 205], [8.9, 0]];
  const pelDX = (t) => M.keys(t, DXK, E.inOutSine);
  const pelDY = (t) => { const h = hopAt(t); return h ? h.y : 0; };
  const onGround = (t) => !hopAt(t);
  // astronaut + LM screen x (mid-ground parallax)
  const LMX0 = 1290;
  const lmX = (t) => LMX0 - PL.lm * camX(t);
  // astronaut placed so that he is just clear of the beak when the crossing starts
  const AX0 = 820 + pelDX(3.45) + 330 + PL.astro * camX(3.45);
  const astroX = (t) => AX0 - PL.astro * camX(t);
  const groundPt = (wx, p, t) => [wx - p * camX(t), depthY(p)];

  // ------------------------------------------------------------ caches -----
  const K = {};
  function buildSky() {
    const c = C.make(PW, PH), x = c.getContext('2d');
    x.fillStyle = '#060606';
    x.fillRect(0, 0, PW, PH);
    // the Earth, gibbous, lit from the left (same sun as the surface)
    const R = 30, S = 2 * R + 8, e = C.make(S, S), ex = e.getContext('2d');
    const img = ex.createImageData(S, S), d = img.data;
    const L = [-0.78, -0.32, 0.54], ll = Math.hypot(...L);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const nx = (i - S / 2 + 0.5) / R, ny = (j - S / 2 + 0.5) / R, rr = nx * nx + ny * ny;
      const k = (j * S + i) * 4;
      if (rr > 1) continue;
      const nz = Math.sqrt(1 - rr);
      const lam = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / ll);
      const u = nx * 2.2 + 3, v = ny * 2.2 + 1;
      const cloud = M.smooth(0.5, 0.68, PEL.fbm(u * 1.7 + ny, v * 2.6, 4, 21));
      const land = M.smooth(0.52, 0.56, PEL.fbm(u * 1.1, v * 1.1, 4, 8));
      let val = (70 + land * 80) * (1 - cloud) + 245 * cloud;
      val = val * Math.pow(lam, 0.8) + 6;
      const edge = M.smooth(1, 0.9, Math.sqrt(rr));
      d[k] = d[k + 1] = d[k + 2] = val;
      d[k + 3] = 255 * edge;
    }
    ex.putImageData(img, 0, 0);
    K.earthPos = [700, 214];
    x.drawImage(e, (K.earthPos[0] - RX) * PS - S / 2, (K.earthPos[1] - RY) * PS - S / 2);
    return c;
  }
  // distant horizon: crater rims, tileable, sunlit from the left
  const FTW = 1500; // P px
  function buildFar() {
    const h = 120, c = C.make(FTW, h), x = c.getContext('2d');
    const prof = [];
    const terms = [[2, 7, 0.3], [3, 5, 1.7], [5, 4, 4.1], [9, 3, 2.2], [17, 1.6, 0.9], [31, 0.8, 5.3], [57, 0.4, 1.1]];
    for (let i = 0; i <= FTW; i++) {
      let y = 0;
      for (const [k, a, ph] of terms) y += a * Math.sin((i / FTW) * M.TAU * k + ph);
      // a few flat-topped crater rims
      for (const [cx, w, hh] of [[260, 140, 16], [820, 220, 22], [1220, 90, 10]]) {
        const dd = Math.abs(i - cx) / w;
        if (dd < 1) y += hh * (dd < 0.75 ? 1 : 1 - (dd - 0.75) / 0.25) * (0.85 + 0.15 * Math.cos(dd * 9));
      }
      prof.push(70 - y * 1.2);
    }
    // ground under the profile
    const gr = x.createLinearGradient(0, 40, 0, h);
    gr.addColorStop(0, g3(184));
    gr.addColorStop(0.45, g3(160));
    gr.addColorStop(1, g3(150));
    x.beginPath();
    x.moveTo(0, h);
    prof.forEach((y, i) => x.lineTo(i, y));
    x.lineTo(FTW, h);
    x.closePath();
    x.fillStyle = gr;
    x.fill();
    // slopes facing away from the sun are darker
    for (let i = 1; i < FTW; i++) {
      const sl = prof[i + 1 >= prof.length ? i : i + 1] - prof[i - 1];
      if (sl < -0.05) {
        x.fillStyle = ga(70, M.clamp(-sl * 0.6, 0, 0.45));
        x.fillRect(i, prof[i], 1, 26);
      } else if (sl > 0.08) {
        x.fillStyle = ga(255, M.clamp(sl * 0.25, 0, 0.25));
        x.fillRect(i, prof[i], 1, 10);
      }
    }
    // fade the bottom into the near ground
    x.globalCompositeOperation = 'destination-out';
    const fo = x.createLinearGradient(0, h - 30, 0, h);
    fo.addColorStop(0, 'rgba(0,0,0,0)');
    fo.addColorStop(1, 'rgba(0,0,0,1)');
    x.fillStyle = fo;
    x.fillRect(0, h - 30, FTW, 30);
    K.farTop = 70; // profile baseline in strip coords
    return c;
  }
  // regolith ground, perspective-correct grain, tileable in x
  const GTW = 1500; // P px
  function buildGround(rng) {
    const y0s = HOR - 2, h = Math.ceil((RY + RH - y0s) * PS) + 2;
    const c = C.make(GTW, h), x = c.getContext('2d');
    const img = x.createImageData(GTW, h), d = img.data;
    const TWs = GTW / PS;
    for (let j = 0; j < h; j++) {
      const ys = y0s + j / PS, p = Math.max(0.004, (ys - HOR) / (GND - HOR));
      const Z = 1 / p;
      const base = M.lerp(168, 104, M.clamp(p / 1.4));
      const amp = M.lerp(22, 46, M.clamp(p));
      for (let i = 0; i < GTW; i++) {
        const xs = i / PS, f = xs / TWs;
        const X1 = xs / p, X2 = (xs - TWs) / p;
        const n1 = PEL.fbm(X1 * 0.006, Z * 1.6, 3, 5), n2 = PEL.fbm(X2 * 0.006, Z * 1.6, 3, 5);
        const n = (n1 * (1 - f) + n2 * f - 0.5) * 1.5;
        const v = base + n * amp + (rng() - 0.5) * 18 * Math.min(1, p * 2);
        const k = (j * GTW + i) * 4;
        d[k] = d[k + 1] = d[k + 2] = v;
        d[k + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    // craterlets and pebbles baked into the bands
    const drawWrapped = (fn, px, r) => { fn(px); if (px + r > GTW) fn(px - GTW); if (px - r < 0) fn(px + GTW); };
    for (let k = 0; k < 220; k++) {
      const py = Math.pow(rng(), 0.8) * h, ys = y0s + py / PS, p = (ys - HOR) / (GND - HOR);
      if (p < 0.03 || p > 0.35) continue;
      const rx = p * rng.range(5, 26) * PS, ry = rx * (0.14 + 0.36 * Math.min(1, p));
      drawWrapped((px) => craterSmall(x, px, py, rx, ry), rng() * GTW, rx);
    }
    for (let k = 0; k < 2600; k++) {
      const py = Math.pow(rng(), 0.7) * h, ys = y0s + py / PS, p = (ys - HOR) / (GND - HOR);
      if (p < 0.02) continue;
      const r = p * PS * (0.6 + 4.4 * Math.pow(rng(), 3));
      drawWrapped((px) => pebble(x, px, py, r, rng), rng() * GTW, r * 3);
    }
    K.groundY0 = y0s;
    return c;
  }
  function craterSmall(x, cx, cy, rx, ry) {
    x.save();
    x.translate(cx, cy);
    x.scale(1, ry / rx);
    const g = x.createLinearGradient(-rx, 0, rx, 0);
    g.addColorStop(0, ga(40, 0.75));
    g.addColorStop(0.45, ga(120, 0.35));
    g.addColorStop(0.8, ga(225, 0.35));
    g.addColorStop(1, ga(240, 0.55));
    x.beginPath();
    x.arc(0, 0, rx, 0, M.TAU);
    x.fillStyle = g;
    x.fill();
    x.lineWidth = Math.max(0.6, rx * 0.14);
    x.strokeStyle = ga(235, 0.35);
    x.beginPath();
    x.arc(0, 0, rx * 1.06, Math.PI * 0.55, Math.PI * 1.55);
    x.stroke();
    x.restore();
  }
  function pebble(x, cx, cy, r, rng) {
    if (r < 0.7) {
      x.fillStyle = ga(rng() < 0.5 ? 235 : 60, 0.6);
      x.fillRect(cx, cy, 1, 1);
      return;
    }
    x.fillStyle = ga(25, 0.8);
    x.beginPath();
    x.ellipse(cx + r * 1.4, cy + r * 0.25, r * 1.8, r * 0.45, -0.05, 0, M.TAU);
    x.fill();
    const g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, g3(232));
    g.addColorStop(1, g3(95));
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(cx, cy, r, r * 0.72, rng() * 3, 0, M.TAU);
    x.fill();
  }
  // big crater sprite, top-down, sun from the left (squashed per depth when drawn)
  function buildCrater(seed) {
    const S = 220, c = C.make(S, S), x = c.getContext('2d'), r = S * 0.4, cx = S / 2, cy = S / 2;
    const rng = PEL.rng(seed);
    // raised rim / ejecta
    const ej = x.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.25);
    ej.addColorStop(0, ga(215, 0.55));
    ej.addColorStop(1, ga(215, 0));
    x.fillStyle = ej;
    x.beginPath();
    x.arc(cx, cy, r * 1.25, 0, M.TAU);
    x.fill();
    // bowl: inner wall facing the sun (right side) bright, left inner wall in black shadow
    const bowl = x.createLinearGradient(cx - r, 0, cx + r, 0);
    bowl.addColorStop(0, g3(70));
    bowl.addColorStop(0.35, g3(105));
    bowl.addColorStop(0.6, g3(150));
    bowl.addColorStop(0.88, g3(205));
    bowl.addColorStop(1, g3(228));
    x.fillStyle = bowl;
    x.beginPath();
    x.arc(cx, cy, r, 0, M.TAU);
    x.fill();
    // shadow edge is a curve (the far rim's shadow)
    x.fillStyle = g3(34);
    x.beginPath();
    x.arc(cx, cy, r, Math.PI * 0.5, Math.PI * 1.5);
    x.ellipse(cx - r * 0.3, cy, r * 0.62, r, 0, -Math.PI / 2, Math.PI / 2, false);
    x.fill();
    // rim highlight on the sunward (left) outer lip
    x.lineWidth = r * 0.07;
    x.strokeStyle = ga(248, 0.8);
    x.beginPath();
    x.arc(cx, cy, r * 1.02, Math.PI * 0.62, Math.PI * 1.38);
    x.stroke();
    // a few boulders on the floor and rim
    for (let i = 0; i < 9; i++) {
      const a = rng() * M.TAU, rr = r * (0.2 + rng() * 0.95);
      pebble(x, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, rng.range(2, 5), rng);
    }
    return c;
  }
  // boulder sprites: lit left, hard black cast shadow to the right
  function buildRock(seed) {
    const rng = PEL.rng(seed), S = 120, c = C.make(S * 2, S), x = c.getContext('2d');
    const cx = S * 0.5, by = S * 0.8, w = rng.range(30, 48), hgt = rng.range(22, 40);
    const pts = [];
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + (i / n) * Math.PI;
      const rr = 1 + (rng() - 0.5) * 0.35;
      pts.push([cx + Math.cos(a) * w * rr, by + Math.sin(a) * hgt * rr * (i === 0 || i === n ? 0.2 : 1)]);
    }
    // cast shadow: stretched to the right and slightly up (sun low, left, behind camera)
    x.fillStyle = g3(14);
    x.beginPath();
    x.moveTo(cx - w * 0.9, by);
    pts.forEach(([px, py]) => x.lineTo(px + (by - py) * 1.6, by - (by - py) * 0.16));
    x.lineTo(cx + w, by + 3);
    x.closePath();
    x.fill();
    const g = x.createLinearGradient(cx - w, by - hgt, cx + w, by);
    g.addColorStop(0, g3(240));
    g.addColorStop(0.45, g3(175));
    g.addColorStop(0.75, g3(70));
    g.addColorStop(1, g3(30));
    x.fillStyle = g;
    C.path(x, pts, true);
    x.fill();
    // facets / pits
    for (let i = 0; i < 14; i++) {
      const px = cx + rng.range(-w * 0.8, w * 0.8), py = by - rng.range(2, hgt * 0.9);
      if (!G.pointInPoly(px, py, pts)) continue;
      x.fillStyle = ga(rng() < 0.5 ? 255 : 0, rng.range(0.1, 0.3));
      x.beginPath();
      x.ellipse(px, py, rng.range(2, 6), rng.range(1, 3), rng() * 3, 0, M.TAU);
      x.fill();
    }
    // dark contact line at the base
    x.fillStyle = g3(20);
    x.fillRect(cx - w, by - 1, w * 2, 3);
    return { c, cx, by, w };
  }
  // Apollo overshoe print (ribbed sole), top-down
  function buildPrint() {
    const c = C.make(64, 30), x = c.getContext('2d');
    x.save();
    x.translate(32, 15);
    PEL.roundRect(x, -29, -11, 58, 22, 10);
    x.fillStyle = ga(40, 0.7);
    x.fill();
    PEL.roundRect(x, -27, -9, 54, 18, 8);
    x.fillStyle = ga(120, 0.6);
    x.fill();
    for (let i = 0; i < 12; i++) {
      const xx = -24 + i * 4.3;
      x.fillStyle = ga(30, 0.7);
      x.fillRect(xx, -8, 1.4, 16);
      x.fillStyle = ga(230, 0.6);
      x.fillRect(xx + 1.4, -8, 1.2, 16);
    }
    x.strokeStyle = ga(240, 0.5);
    x.lineWidth = 1.5;
    PEL.roundRect(x, -28, -10, 56, 20, 9);
    x.stroke();
    x.restore();
    return c;
  }

  // ------------------------------------------------------- lunar module ----
  // drawn in metres, y up. Sprite includes its long cast shadow (sun low, left).
  const SUN_A = 0.95, SUN_B = 0.24; // shadow shear: right per height, "away" (up-screen) per height at p=1
  const LM_PXM = 240 * PL.lm * PS; // sprite px per metre
  const LM_OX = 330, LM_OY = 430;   // ground centre inside the sprite
  function buildLM() {
    const s = LM_PXM, c = C.make(1000, 470), x = c.getContext('2d');
    const rng = PEL.rng(1969);
    const M_ = () => x.setTransform(s, 0, 0, -s, LM_OX, LM_OY);
    const poly = (pts, col) => { C.path(x, pts, true); x.fillStyle = col; x.fill(); };
    const line = (a, b, w, col) => { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineWidth = w; x.strokeStyle = col; x.lineCap = 'round'; x.stroke(); };
    const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const cyl = (a, b, w, lit) => { // strut with sunlit left edge
      line(a, b, w, g3(lit ? 150 : 95));
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
      const o = w * 0.22 * (nx < 0 ? 1 : -1);
      line([a[0] + nx * o, a[1] + ny * o], [b[0] + nx * o, b[1] + ny * o], w * 0.45, g3(lit ? 236 : 170));
    };
    const foil = (pts, base, amp, n) => { // crinkled thermal blanket
      x.save();
      C.path(x, pts, true);
      x.fillStyle = g3(base);
      x.fill();
      x.clip();
      const b = G.bounds(pts);
      for (let i = 0; i < n; i++) {
        const cx = rng.range(b.x0, b.x1), cy = rng.range(b.y0, b.y1), r = rng.range(0.08, 0.32);
        const fac = [];
        for (let k = 0; k < 4; k++) { const a = (k / 4) * M.TAU + rng() * 1.2; fac.push([cx + Math.cos(a) * r * rng.range(0.6, 1.4), cy + Math.sin(a) * r * 0.7]); }
        poly(fac, ga(base + (rng() - 0.5) * 2 * amp, rng.range(0.4, 0.9)));
      }
      for (let i = 0; i < n * 0.6; i++) {
        const cx = rng.range(b.x0, b.x1), cy = rng.range(b.y0, b.y1);
        line([cx, cy], [cx + rng.range(-0.4, 0.4), cy + rng.range(-0.12, 0.12)], 0.025, ga(rng() < 0.6 ? 40 : 255, 0.6));
      }
      x.restore();
    };
    // ---- cast shadow first (sheared silhouette) ----
    x.setTransform(s, 0, SUN_A * s, -SUN_B * PL.lm * s, LM_OX, LM_OY);
    x.fillStyle = g3(12);
    x.strokeStyle = g3(12);
    x.lineCap = 'round';
    const shadowShapes = () => {
      C.path(x, [[-2.15, 1.45], [2.15, 1.45], [2.15, 3.05], [-2.15, 3.05]]); x.fill();
      C.path(x, [[-2.25, 3.05], [2.3, 3.05], [2.3, 4.6], [1.25, 4.9], [0.9, 5.6], [-0.9, 5.6], [-1.25, 4.9], [-2.25, 4.6]]); x.fill();
      for (const sg of [-1, 1]) {
        x.lineWidth = 0.22; x.beginPath(); x.moveTo(sg * 2, 2.75); x.lineTo(sg * 4.5, 0.2); x.stroke();
        x.lineWidth = 0.12; x.beginPath(); x.moveTo(sg * 1.9, 1.45); x.lineTo(sg * 3.8, 0.9); x.stroke();
      }
      x.lineWidth = 0.22; x.beginPath(); x.moveTo(0, 2.9); x.lineTo(0, 0); x.stroke();
    };
    shadowShapes();
    M_();
    x.lineJoin = 'round';
    // ---- far (right) and left side legs, behind the body ----
    for (const sg of [-1, 1]) {
      const lit = sg < 0;
      cyl([sg * 1.85, 1.5], [sg * 3.8, 0.95], 0.1, lit);
      cyl([sg * 2.05, 2.15], [sg * 3.45, 1.3], 0.07, lit);
      cyl([sg * 2.0, 2.78], [sg * 4.45, 0.32], 0.2, lit);
      // foil-wrapped upper strut
      x.save();
      x.translate(sg * 2.55, 2.2);
      x.rotate(Math.atan2(0.32 - 2.78, sg * 2.45));
      foil(rect(-0.3, -0.15, 0.55, 0.15), lit ? 215 : 120, 55, 8);
      x.restore();
      // footpad + bent surface-sensing probe
      line([sg * 4.55, 0.06], [sg * 4.95, -0.02], 0.03, g3(200));
      line([sg * 4.95, -0.02], [sg * 5.5, -0.06], 0.03, g3(185));
      x.beginPath();
      x.ellipse(sg * 4.55, 0.13, 0.52, 0.15, 0, 0, M.TAU);
      x.fillStyle = g3(lit ? 222 : 150);
      x.fill();
      x.beginPath();
      x.ellipse(sg * 4.55, 0.2, 0.46, 0.1, 0, 0, M.TAU);
      x.fillStyle = g3(lit ? 182 : 110);
      x.fill();
    }
    // ---- descent engine bell under the stage ----
    poly([[-0.48, 1.4], [0.48, 1.4], [0.66, 0.8], [-0.66, 0.8]], g3(55));
    poly([[-0.6, 0.86], [0.6, 0.86], [0.66, 0.8], [-0.66, 0.8]], g3(130));
    // ---- descent stage (octagonal, foil) ----
    foil([[-2.15, 1.5], [-1.2, 1.36], [-1.2, 3.05], [-2.15, 2.95]], 228, 40, 40);
    foil([[-1.2, 1.36], [1.2, 1.36], [1.2, 3.05], [-1.2, 3.05]], 192, 60, 90);
    foil([[1.2, 1.36], [2.15, 1.5], [2.15, 2.95], [1.2, 3.05]], 104, 40, 40);
    // quad bays (panel lines)
    for (const xx of [-0.45, 0.45]) line([xx, 1.4], [xx, 3.02], 0.025, ga(60, 0.5));
    line([-2.1, 2.25], [2.1, 2.25], 0.02, ga(70, 0.45));
    // ragged blanket hem
    x.beginPath();
    x.moveTo(-2.15, 1.5);
    for (let i = 0; i <= 30; i++) { const xx = -2.15 + (i / 30) * 4.3; x.lineTo(xx, 1.36 - 0.06 * Math.abs(Math.sin(i * 2.3)) + (Math.abs(xx) > 1.2 ? 0.1 : 0)); }
    x.lineTo(2.15, 1.5);
    x.fillStyle = g3(70);
    x.fill();
    // ---- front leg (toward the camera) with ladder ----
    cyl([0.12, 0.95], [1.0, 1.4], 0.08, false);
    cyl([-0.12, 0.95], [-1.0, 1.4], 0.08, true);
    cyl([0, 2.9], [0, 0.05], 0.2, true);
    for (const xx of [-0.27, 0.27]) {
      line([xx, 0.78], [xx, 3.0], 0.05, g3(xx < 0 ? 228 : 150));
    }
    for (let i = 0; i < 9; i++) {
      const yy = 0.95 + i * 0.235;
      line([-0.27, yy], [0.27, yy], 0.045, g3(225));
      line([-0.27, yy - 0.035], [0.27, yy - 0.035], 0.02, g3(50));
    }
    x.beginPath();
    x.ellipse(0, -0.12, 0.58, 0.2, 0, 0, M.TAU);
    x.fillStyle = g3(212);
    x.fill();
    x.beginPath();
    x.ellipse(0.05, -0.06, 0.5, 0.12, 0, 0, M.TAU);
    x.fillStyle = g3(160);
    x.fill();
    // ---- porch ----
    poly(rect(-0.62, 3.0, 0.62, 3.1), g3(215));
    line([-0.62, 3.1], [-0.62, 3.8], 0.035, g3(220));
    line([0.62, 3.1], [0.62, 3.8], 0.035, g3(150));
    line([-0.62, 3.55], [-0.4, 3.55], 0.03, g3(200));
    // ---- ascent stage ----
    // side tanks / bays
    x.save();
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.restore();
    M_();
    const rr = (x0, y0, x1, y1, r) => { x.beginPath(); x.roundRect(x0, y0, x1 - x0, y1 - y0, r); };
    rr(-2.3, 3.3, -1.1, 4.62, 0.48);
    let gr = x.createLinearGradient(-2.3, 0, -1.1, 0);
    gr.addColorStop(0, g3(245)); gr.addColorStop(0.6, g3(205)); gr.addColorStop(1, g3(150));
    x.fillStyle = gr; x.fill();
    rr(1.1, 3.25, 2.3, 4.7, 0.3);
    gr = x.createLinearGradient(1.1, 0, 2.3, 0);
    gr.addColorStop(0, g3(130)); gr.addColorStop(1, g3(70));
    x.fillStyle = gr; x.fill();
    foil(rect(1.3, 3.4, 2.15, 4.55), 90, 35, 14);
    // cabin body
    const cab = [[-1.25, 3.08], [1.25, 3.08], [1.3, 4.85], [0.92, 5.55], [-0.92, 5.55], [-1.3, 4.85]];
    foil(cab, 150, 30, 26);
    // black kapton lower front (the "face")
    poly([[-1.22, 3.1], [1.22, 3.1], [1.22, 4.2], [0.6, 4.3], [-0.6, 4.3], [-1.22, 4.2]], ga(38, 0.92));
    // upper aluminium panel with windows
    poly([[-1.28, 4.32], [1.28, 4.32], [1.3, 4.85], [0.92, 5.55], [-0.92, 5.55], [-1.3, 4.85]], g3(170));
    poly([[-1.3, 4.32], [-0.2, 4.32], [-0.92, 5.55], [-1.3, 4.85]], ga(255, 0.18));
    for (const sg of [-1, 1]) {
      const win = [[sg * 1.08, 4.98], [sg * 0.26, 4.86], [sg * 0.95, 4.42]];
      poly(win, g3(18));
      line(win[0], win[1], 0.03, ga(255, sg < 0 ? 0.85 : 0.4));
    }
    // hatch
    poly(rect(-0.44, 3.14, 0.44, 4.0), g3(120));
    poly(rect(-0.36, 3.2, 0.36, 3.92), g3(95));
    line([0.2, 3.55], [0.32, 3.55], 0.05, g3(230));
    // docking tunnel + drogue
    poly(rect(-0.42, 5.5, 0.42, 5.95), g3(195));
    poly(rect(0.05, 5.5, 0.42, 5.95), g3(120));
    // RCS quads on outriggers
    for (const sg of [-1, 1]) {
      const qx = sg * 2.42, qy = 5.05;
      line([sg * 1.25, 4.75], [qx, qy], 0.06, g3(sg < 0 ? 210 : 120));
      poly(rect(qx - 0.18, qy - 0.18, qx + 0.18, qy + 0.18), g3(sg < 0 ? 230 : 120));
      poly([[qx - 0.07, qy + 0.18], [qx + 0.07, qy + 0.18], [qx + 0.1, qy + 0.42], [qx - 0.1, qy + 0.42]], g3(60));
      poly([[qx - 0.07, qy - 0.18], [qx + 0.07, qy - 0.18], [qx + 0.1, qy - 0.42], [qx - 0.1, qy - 0.42]], g3(60));
      poly([[qx + sg * 0.18, qy - 0.07], [qx + sg * 0.18, qy + 0.07], [qx + sg * 0.42, qy + 0.1], [qx + sg * 0.42, qy - 0.1]], g3(60));
    }
    // rendezvous radar dish, S-band steerable antenna, VHF whips
    line([0.4, 5.55], [0.62, 5.9], 0.06, g3(160));
    x.beginPath(); x.ellipse(0.66, 5.98, 0.36, 0.33, 0.2, 0, M.TAU); x.fillStyle = g3(232); x.fill();
    x.beginPath(); x.ellipse(0.7, 5.96, 0.24, 0.21, 0.2, 0, M.TAU); x.fillStyle = g3(150); x.fill();
    line([1.0, 5.3], [1.75, 6.05], 0.05, g3(150));
    x.beginPath(); x.ellipse(1.78, 6.12, 0.34, 0.12, 0.6, 0, M.TAU); x.fillStyle = g3(220); x.fill();
    line([-0.95, 5.5], [-1.6, 6.7], 0.025, g3(220));
    line([1.15, 5.35], [2.2, 5.95], 0.025, g3(170));
    x.setTransform(1, 0, 0, 1, 0, 0);
    return c;
  }

  // -------------------------------------------------------------- flag -----
  function buildFlag() {
    const w = 200, h = 120, c = C.make(w, h), x = c.getContext('2d');
    for (let i = 0; i < 13; i++) {
      x.fillStyle = g3(i % 2 ? 228 : 92);
      x.fillRect(0, (i * h) / 13, w, h / 13 + 0.5);
    }
    const cw = w * 0.4, ch = (h * 7) / 13;
    x.fillStyle = g3(52);
    x.fillRect(w - cw, 0, cw, ch); // canton at the hoist (pole on the right)
    for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) {
      x.fillStyle = g3(215);
      x.fillRect(w - cw + 4 + k * (cw / 6) + (r % 2 ? cw / 12 : 0), 3 + r * (ch / 9.4), 2, 2);
    }
    return c;
  }

  // ----------------------------------------------------- the astronaut -----
  // generic EVA suit, 3/4 view facing screen-left. Local units: cm, feet at 0, up = −y.
  const POLE_X = -66;
  function astroPose(t) {
    const tf = Math.min(t, 2.4); // frozen from 2.4
    const push = 0.5 + 0.5 * Math.sin((tf * M.TAU) / 1.2 - 1.2);
    const turn = M.keys(t, [[3.25, -0.6], [4.45, 0.95]], E.inOutSine);
    const wave = M.smooth(4.35, 5.05, t) * (1 - M.smooth(7.0, 7.7, t));
    const wph = Math.sin(((t - 4.35) * M.TAU) / 1.5);
    const lean = (t < 2.4 ? -0.05 - push * 0.04 : -0.06) * (1 - M.smooth(4.0, 4.8, t)) + 0.02 * M.smooth(4.0, 4.8, t);
    return { push, turn, wave, wph, lean };
  }
  function ik2(a, b, L1, L2, bendSign) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const d = M.clamp(Math.hypot(dx, dy), Math.abs(L1 - L2) + 0.5, L1 + L2 - 0.5);
    const ang = Math.atan2(dy, dx);
    const k = Math.acos(M.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    return [a[0] + Math.cos(ang + bendSign * k) * L1, a[1] + Math.sin(ang + bendSign * k) * L1];
  }
  function limb(x, pts, w, light, dark) {
    x.lineCap = 'round';
    x.lineJoin = 'round';
    C.path(x, pts, false);
    x.lineWidth = w;
    x.strokeStyle = g3(dark);
    x.stroke();
    C.path(x, pts.map(([a, b]) => [a - w * 0.14, b - w * 0.1]), false);
    x.lineWidth = w * 0.62;
    x.strokeStyle = g3(light);
    x.stroke();
  }
  function flagGeom(t, P) {
    const sink = P.push * 4, tilt = (P.push - 0.5) * 0.035 * (t < 2.4 ? 1 : 0);
    const top = [POLE_X + Math.sin(tilt) * 205, -205 + sink];
    const env = t < 2.4 ? 1 : 0.25 + 0.75 * Math.exp(-(t - 2.4) / 2.2); // no air: it keeps swinging
    return { sink, tilt, top, env, ph: t * 2.3 };
  }
  // flag + pole (also used for shadows with fill override)
  function drawFlag(x, t, P, shadow) {
    const F = flagGeom(t, P);
    x.lineCap = 'butt';
    x.lineWidth = 3;
    x.strokeStyle = shadow || g3(225);
    x.beginPath();
    x.moveTo(POLE_X, 8);
    x.lineTo(F.top[0], F.top[1] - 4);
    x.stroke();
    // horizontal rod, slightly short (the famous wrinkle)
    const rodL = 140;
    x.lineWidth = 2.4;
    x.beginPath();
    x.moveTo(F.top[0], F.top[1]);
    x.lineTo(F.top[0] - rodL, F.top[1] + 1);
    x.stroke();
    if (!shadow) {
      x.fillStyle = g3(240);
      x.beginPath();
      x.arc(F.top[0], F.top[1] - 5, 2.5, 0, M.TAU);
      x.fill();
    }
    // the cloth, in vertical slices with ripples
    const fw = 150, fh = 90, N = 30;
    const src = K.flag;
    for (let i = 0; i < N; i++) {
      const u = i / N, u1 = (i + 1) / N; // 0 = hoist (pole side), 1 = fly
      const bunch = 1 - 0.07 * u; // bunched cloth at the fly end
      const x1 = F.top[0] - 1 - u * rodL * bunch, x0 = F.top[0] - 1 - u1 * rodL * bunch;
      const rip = Math.sin(u * 9 - F.ph) * F.env * 2.2 + Math.sin(u * 23 + 1.3) * 1.2;
      const hang = fh + Math.sin(u * 5.5 + 0.6) * 4 + u * u * 8;
      const y0 = F.top[1] + 1 + rip * 0.4;
      if (shadow) {
        x.fillStyle = shadow;
        x.fillRect(x0, y0, x1 - x0 + 0.6, hang);
        continue;
      }
      x.drawImage(src, src.width * (1 - u1), 0, src.width / N, src.height, x0, y0, x1 - x0 + 0.6, hang);
      const sh = Math.sin(u * 9 - F.ph + 0.9) * F.env * 0.5 + Math.sin(u * 23 + 2.4) * 0.35 + Math.sin(u * 47) * 0.12;
      x.fillStyle = sh > 0 ? ga(255, sh * 0.32) : ga(0, -sh * 0.55);
      x.fillRect(x0, y0, x1 - x0 + 0.6, hang);
    }
    void fw;
    return F;
  }
  function drawAstronaut(x, t, shadow) {
    const P = astroPose(t);
    const S = shadow;
    const col = (v) => S || g3(v);
    // flag first: it is on his far-left, slightly behind
    drawFlag(x, t, P, S);
    x.save();
    // ---- legs ----
    const hipL = [-12, -94], hipR = [12, -94];
    const footL = [-20 - P.push * 2, -6], footR = [17, -6];
    const kL = ik2(hipL, footL, 46, 46, 1), kR = ik2(hipR, footR, 46, 46, 1);
    if (S) {
      x.strokeStyle = S; x.lineCap = 'round'; x.lineWidth = 26;
      C.path(x, [hipL, kL, footL], false); x.stroke();
      C.path(x, [hipR, kR, footR], false); x.stroke();
    } else {
      limb(x, [hipR, kR, footR], 26, 215, 140);
      limb(x, [hipL, kL, footL], 27, 238, 165);
      for (const [h, k] of [[hipL, kL], [hipR, kR]]) {
        x.fillStyle = ga(90, 0.7);
        x.beginPath(); x.ellipse(k[0], k[1], 14, 4, 0.1, 0, M.TAU); x.fill();
        void h;
      }
    }
    // boots (overshoes)
    for (const [f, d] of [[footR, 180], [footL, 205]]) {
      x.fillStyle = col(d);
      x.beginPath(); x.roundRect(f[0] - 22, f[1] - 9, 34, 15, 6); x.fill();
      if (!S) { x.fillStyle = g3(70); x.fillRect(f[0] - 22, f[1] + 3, 34, 4); }
    }
    // ---- upper body (leans around the hips) ----
    x.translate(0, -94);
    x.rotate(P.lean);
    x.translate(0, 94);
    // backpack (PLSS + OPS) behind
    x.fillStyle = col(150);
    x.beginPath(); x.roundRect(-14, -170, 58, 82, 6); x.fill();
    if (!S) {
      x.fillStyle = g3(215);
      x.beginPath(); x.roundRect(-14, -170, 40, 82, 6); x.fill();
      x.fillStyle = g3(190);
      x.beginPath(); x.roundRect(-10, -186, 50, 18, 5); x.fill();
      x.fillStyle = g3(120);
      x.fillRect(30, -184, 10, 14);
    } else { x.beginPath(); x.roundRect(-10, -186, 50, 18, 5); x.fill(); }
    // torso
    x.fillStyle = col(150);
    x.beginPath(); x.roundRect(-30, -152, 58, 68, 16); x.fill();
    if (!S) {
      const tg = x.createLinearGradient(-30, -150, 28, -86);
      tg.addColorStop(0, g3(248)); tg.addColorStop(0.55, g3(222)); tg.addColorStop(1, g3(150));
      x.fillStyle = tg;
      x.beginPath(); x.roundRect(-30, -152, 54, 66, 16); x.fill();
      // waist ring, chest box (RCU), hoses
      x.fillStyle = g3(110); x.fillRect(-29, -98, 54, 5);
      x.fillStyle = g3(150); x.beginPath(); x.roundRect(-22, -142, 28, 20, 3); x.fill();
      x.fillStyle = g3(70); x.fillRect(-20, -134, 24, 3);
      x.fillStyle = g3(40);
      for (const k of [-16, -8, 0]) { x.beginPath(); x.arc(k, -138, 2.4, 0, M.TAU); x.fill(); }
      x.strokeStyle = g3(95); x.lineWidth = 4; x.lineCap = 'round';
      x.beginPath(); x.moveTo(-14, -112); x.bezierCurveTo(-18, -100, 4, -98, 12, -108); x.stroke();
      x.beginPath(); x.moveTo(-4, -114); x.bezierCurveTo(-2, -104, 14, -104, 20, -114); x.stroke();
      // shoulder flag patch + name tag
      x.fillStyle = g3(60); x.fillRect(-29, -146, 6, 4);
      x.fillStyle = g3(130); x.fillRect(-12, -118, 12, 2);
    }
    // ---- arms ----
    const shL = [-26, -142], shR = [22, -140];
    const F = flagGeom(t, P);
    const grip = [POLE_X + Math.sin(F.tilt) * 100 + 4, -116 + F.sink];
    const elL = ik2(shL, grip, 30, 30, -1);
    const rest = [30, -90];
    const ang = -1.0 + P.wph * 0.5;
    const up = [shR[0] + Math.cos(ang) * 56, shR[1] + Math.sin(ang) * 56];
    const handR = M.mix2(rest, up, E.inOutSine(P.wave));
    const elR = ik2(shR, handR, 30, 30, P.wave > 0.3 ? -1 : -1);
    if (S) {
      x.strokeStyle = S; x.lineWidth = 17; x.lineCap = 'round';
      C.path(x, [shL, elL, grip], false); x.stroke();
      C.path(x, [shR, elR, handR], false); x.stroke();
    } else {
      limb(x, [shR, elR, handR], 17, 215, 135);
      limb(x, [shL, elL, grip], 18, 240, 160);
      x.fillStyle = g3(165);
      x.beginPath(); x.arc(grip[0] + 1, grip[1], 7, 0, M.TAU); x.fill();
      x.fillStyle = g3(150);
      x.beginPath(); x.arc(handR[0], handR[1], 7.5, 0, M.TAU); x.fill();
      x.fillStyle = ga(80, 0.8);
      for (const e of [elL, elR]) { x.beginPath(); x.arc(e[0], e[1], 6, 0, M.TAU); x.fill(); }
    }
    // ---- helmet with gold visor (a dark mirror in monochrome) ----
    const hc = [-4, -167];
    x.fillStyle = col(240);
    x.beginPath(); x.arc(hc[0], hc[1], 22, 0, M.TAU); x.fill();
    if (!S) {
      const hg = x.createRadialGradient(hc[0] - 8, hc[1] - 9, 3, hc[0], hc[1], 22);
      hg.addColorStop(0, g3(255)); hg.addColorStop(0.7, g3(226)); hg.addColorStop(1, g3(160));
      x.fillStyle = hg;
      x.beginPath(); x.arc(hc[0], hc[1], 22, 0, M.TAU); x.fill();
      const vx = hc[0] - 3 + P.turn * 6.5;
      x.fillStyle = g3(24);
      x.beginPath(); x.ellipse(vx, hc[1] + 2, 15, 14, 0, 0, M.TAU); x.fill();
      // reflected horizon + sun glint in the visor
      x.fillStyle = g3(120);
      x.beginPath(); x.ellipse(vx, hc[1] + 8, 14, 4, 0, 0, Math.PI); x.fill();
      x.fillStyle = g3(255);
      x.beginPath(); x.ellipse(vx - 6, hc[1] - 4, 4.5, 2.2, -0.6, 0, M.TAU); x.fill();
      x.strokeStyle = g3(200); x.lineWidth = 2.5;
      x.beginPath(); x.ellipse(vx, hc[1] + 2, 16, 15, 0, 0, M.TAU); x.stroke();
    }
    x.restore();
    return P;
  }
  const ASTRO_K = 240 * PL.astro / 100; // screen px per cm
  function placeAstro(x, t) {
    x.translate(astroX(t), depthY(PL.astro));
    x.scale(ASTRO_K, ASTRO_K);
  }

  // ------------------------------------------- surface experiments ---------
  // passive seismometer with its two solar-panel wings + laser retro-reflector
  function drawPSEP(x, sx, sy, k) {
    x.save();
    x.translate(sx, sy);
    x.scale(k, k);
    // shadow
    x.fillStyle = g3(14);
    x.beginPath(); x.moveTo(-120, 0); x.lineTo(150, -20); x.lineTo(170, -14); x.lineTo(-110, 4); x.fill();
    // legs/base
    x.fillStyle = g3(150); x.fillRect(-26, -36, 52, 36);
    x.fillStyle = g3(232); x.fillRect(-26, -36, 30, 36);
    x.fillStyle = g3(60); x.fillRect(-26, -38, 52, 4);
    // solar panels, tilted toward the sun (thin parallelograms with cell grid)
    for (const sg of [-1, 1]) {
      const px = sg * 30, pw = sg * 92;
      const pts = [[px, -40], [px + pw, -52], [px + pw, -30], [px, -20]];
      C.path(x, pts, true);
      x.fillStyle = g3(sg < 0 ? 205 : 120);
      x.fill();
      x.strokeStyle = ga(40, 0.7); x.lineWidth = 1;
      for (let i = 1; i < 8; i++) { const u = i / 8; x.beginPath(); x.moveTo(px + pw * u, -40 - 12 * u); x.lineTo(px + pw * u, -20 - 10 * u); x.stroke(); }
      x.beginPath(); x.moveTo(px, -30); x.lineTo(px + pw, -41); x.stroke();
    }
    // antenna mast
    x.strokeStyle = g3(220); x.lineWidth = 2;
    x.beginPath(); x.moveTo(6, -38); x.lineTo(10, -86); x.stroke();
    x.fillStyle = g3(235); x.beginPath(); x.ellipse(10, -88, 7, 3, 0, 0, M.TAU); x.fill();
    x.restore();
  }
  function drawLRRR(x, sx, sy, k) {
    x.save();
    x.translate(sx, sy);
    x.scale(k, k);
    x.fillStyle = g3(14);
    x.beginPath(); x.moveTo(-30, 0); x.lineTo(60, -10); x.lineTo(76, -4); x.lineTo(40, 3); x.fill();
    x.fillStyle = g3(130); x.fillRect(-26, -10, 52, 10);
    // tilted array of retro-reflector cups
    const A = [[-30, -18], [30, -26], [34, -6], [-26, 2]];
    C.path(x, A, true); x.fillStyle = g3(205); x.fill();
    for (let r = 0; r < 4; r++) for (let c2 = 0; c2 < 8; c2++) {
      const u = (c2 + 0.5) / 8, v = (r + 0.5) / 4;
      const px = M.lerp(M.lerp(-30, 30, u), M.lerp(-26, 34, u), v), py = M.lerp(M.lerp(-18, -26, u), M.lerp(2, -6, u), v);
      x.fillStyle = g3(35); x.beginPath(); x.arc(px, py, 2.4, 0, M.TAU); x.fill();
    }
    x.restore();
  }

  // ------------------------------------------------- the pelican, filmed ---
  // Same grey scale, same low sun from the left, same hard black shadow as
  // everything else on the surface; form shading per part like a photograph.
  const PG = {
    body: 236, bodyShade: 182, tail: 218, wing: 216, wingtip: 40, featherLine: 160, neck: 236, head: 238, crest: 206,
    beak: 196, beakLine: 118, beakTip: 150, pouch: 178, pouchLine: 118, thigh: 230, thighFar: 160,
    leg: 150, legFar: 100, foot: 150, footFar: 96, eyeWhite: 246, pupil: 8, glint: 255, lid: 228, eyeLine: 10,
    frame: 92, tire: 26, rim: 210, spoke: 178, hub: 120, crank: 124, crankFar: 70, pedal: 60, pedalFar: 44,
    chainring: 150, chain: 82, bar: 168, saddle: 50, bell: 228, fish: 126,
  };
  const ROUND = { body: 1, neck: 1, head: 1, pouch: 1, wing: 1, tail: 1, beak: 1, thigh: 1, thighFar: 1, fish: 1 };
  let START = 168.0;
  function helmetScale(t) {
    if (t < 0.7 || t > 8.78) return 0;
    if (t < 1.0) return Math.max(0, E.outBack((t - 0.7) / 0.3, 2.2));
    if (t < 8.48) return 1;
    return Math.max(0, 1 - E.inBack((t - 8.48) / 0.3, 2.2));
  }
  function pelOpts(t) {
    const o = { tAbs: START + t, fish: 'old', pouch: 0.62 };
    const hp = hopAt(t);
    // a forward lean on take-off, settling on landing
    let lean = 0;
    if (hp) lean = -0.05 * Math.sin(hp.u * Math.PI) * (hp.h[2] / 235);
    for (const h of HOPS) { const d = t - h[1]; if (d > 0 && d < 0.5) lean += 0.05 * Math.sin((d / 0.5) * Math.PI); }
    o.lean = lean;
    // waving at the astronaut on the big leap
    const wv = M.smooth(3.2, 3.5, t) * (1 - M.smooth(4.35, 4.75, t));
    if (wv > 0.001) { o.wing = wv; o.wingWave = (t - 3.2) * 9.5; }
    // eyes: up at the popup, at the astronaut, back at him, down at the bell
    o.look = M.keys(t, [[0.75, [0, 0]], [0.95, [0.35, -1]], [1.7, [0.35, -1]], [2.0, [0, 0]], [2.35, [0, 0]], [2.6, [1, 0.25]], [3.4, [1, 0.6]],
      [3.9, [0.2, 1]], [4.35, [-0.6, 0.6]], [4.6, [-1, 0.2]], [5.7, [-1, 0.2]], [6.0, [0, 0]], [6.9, [0, 0]], [7.1, [0.5, 1]], [7.7, [0.5, 1]], [8.1, [0, 0]]]);
    o.headTilt = M.keys(t, [[4.3, 0], [4.7, -0.1], [5.7, -0.1], [6.0, 0], [6.95, 0], [7.15, 0.1], [7.7, 0.1], [8.0, 0]]);
    o.eye = t > 7.22 && t < 7.62 ? 'happy' : 'open';
    o.blink = Math.max(M.pulse(t, 2.15, 0.08), M.pulse(t, 6.35, 0.08)) > 0.6 ? 1 : 0;
    // bell: lift the wing tip and thumb the bell
    const bk = M.smooth(6.95, 7.12, t) * (1 - M.smooth(7.55, 7.85, t));
    if (bk > 0.001) o.hand = M.mix2([114, -224], [100, -246 + 8 * M.smooth(7.12, 7.2, t)], bk);
    if (t > 7.2 && t < 7.9) o.bell = 1 - (t - 7.2) / 0.7;
    return o;
  }
  function pelPlace(t) {
    const h = hopAt(t);
    return { X: 820 + pelDX(t), Y: GND + (h ? h.y : 0), rot: h ? -0.055 * Math.sin(h.u * M.TAU) * (h.h[2] / 150) : 0, h: h ? -h.y : 0 };
  }
  function fillPart(x, p, base) {
    const b = G.bounds(p.pts);
    let g;
    if (ROUND[p.role]) {
      g = x.createRadialGradient(b.x0 + b.w * 0.34, b.y0 + b.h * 0.3, 1, b.x0 + b.w * 0.45, b.y0 + b.h * 0.45, Math.max(b.w, b.h) * 0.72);
      g.addColorStop(0, g3(base * 1.06 + 6));
      g.addColorStop(0.6, g3(base * 0.94));
      g.addColorStop(1, g3(base * 0.55));
    } else {
      g = x.createLinearGradient(b.x0, b.y0, b.x1, b.y1);
      g.addColorStop(0, g3(base * 1.08 + 4));
      g.addColorStop(1, g3(base * 0.62));
    }
    C.path(x, p.pts, true);
    x.fillStyle = g;
    x.fill();
  }
  // neck crossing point of the bubble (for the collar ring)
  function collarAt(o, info, bc, r) {
    const S = info.bike.saddle, lean = o.lean || 0;
    let line = G.cubic([84, -84], [128, -110], [80, -140], [114, -172], 24).map(([a, b]) => [a + S[0], b + S[1]]);
    if (lean) line = G.rotAround(line, S[0] + 24, S[1] - 12, lean);
    for (let i = line.length - 1; i > 0; i--) {
      const d0 = Math.hypot(line[i][0] - bc[0], line[i][1] - bc[1]), d1 = Math.hypot(line[i - 1][0] - bc[0], line[i - 1][1] - bc[1]);
      if (d0 <= r && d1 > r) {
        const k = (r - d0) / (d1 - d0), p = M.mix2(line[i], line[i - 1], k);
        return { p, ang: Math.atan2(line[i][1] - line[i - 1][1], line[i][0] - line[i - 1][0]), w: 40 - 18 * (i / line.length) };
      }
    }
    return null;
  }
  function drawPelican(x, t, withShadow) {
    const o = pelOpts(t), pl = pelPlace(t);
    const { parts, info } = PEL.pelican.parts(o);
    const hs = helmetScale(t);
    if (withShadow) {
      // hard black shadow on the regolith, detached while airborne
      x.save();
      x.translate(pl.X + SUN_A * pl.h, GND - SUN_B * pl.h);
      x.transform(1, 0, -SUN_A, SUN_B, 0, 0);
      x.rotate(pl.rot);
      x.fillStyle = g3(14);
      x.strokeStyle = g3(14);
      x.lineCap = 'round';
      for (const p of parts) {
        if (p.role === 'glint' || p.role === 'featherLine' || p.role === 'pouchLine' || p.role === 'beakLine') continue;
        C.path(x, p.pts, p.fill || p.closed);
        if (p.fill) x.fill(); else { x.lineWidth = p.w; x.stroke(); }
      }
      if (hs > 0.01) {
        const tilt = (o.headTilt || 0) + (o.lean || 0) * 0.5, hc = info.headCenter;
        x.lineWidth = 3;
        x.beginPath();
        x.arc(hc[0] + 66 * Math.cos(tilt) - 14 * Math.sin(tilt), hc[1] + 66 * Math.sin(tilt) + 14 * Math.cos(tilt), 122 * hs, 0, M.TAU);
        x.stroke();
      }
      x.restore();
    }
    x.save();
    x.translate(pl.X, pl.Y);
    x.rotate(pl.rot);
    x.lineCap = 'round';
    x.lineJoin = 'round';
    if (withShadow) {
      // aperture-correction halo: bright subjects get a dark edge on 1969 TV
      x.strokeStyle = ga(30, 0.6);
      x.lineWidth = 6;
      for (const p of parts) {
        if (!p.fill || p.role === 'glint' || p.role === 'bodyShade' || p.role === 'pupil' || p.role === 'eyeWhite') continue;
        C.path(x, p.pts, true);
        x.stroke();
      }
    }
    for (const p of parts) {
      const base = PG[p.role] != null ? PG[p.role] : 128;
      x.globalAlpha = p.alpha != null ? p.alpha : 1;
      if (p.fill) {
        if (!withShadow || p.role === 'glint' || p.role === 'pupil' || p.role === 'eyeWhite' || p.pts.length < 6) {
          C.path(x, p.pts, true);
          x.fillStyle = g3(base);
          x.fill();
        } else fillPart(x, p, base);
      } else {
        C.path(x, p.pts, !!p.closed);
        x.lineWidth = p.w;
        x.strokeStyle = g3(base);
        x.stroke();
        if (p.role === 'frame' || p.role === 'bar') {
          // specular streak along tubes
          C.path(x, p.pts.map(([a, b]) => [a - p.w * 0.18, b - p.w * 0.22]), false);
          x.lineWidth = p.w * 0.3;
          x.strokeStyle = ga(230, 0.55);
          x.stroke();
        }
      }
    }
    x.globalAlpha = 1;
    // a dark contact line under the tyres
    x.fillStyle = g3(20);
    for (const hx of [-122, 122]) x.fillRect(hx - 14, -2, 28, 3);
    // bell glint when rung (a blooming star of sunlight)
    if (o.bell > 0) {
      const b = info.bike.bell, k = o.bell;
      x.fillStyle = ga(255, 0.9 * k);
      x.beginPath(); x.arc(b[0] + 2, b[1] - 3, 4 + 5 * k, 0, M.TAU); x.fill();
      x.strokeStyle = ga(255, 0.75 * k); x.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI + 0.4, L = 14 + 26 * k;
        x.beginPath(); x.moveTo(b[0] + 2 - Math.cos(a) * L, b[1] - 3 - Math.sin(a) * L); x.lineTo(b[0] + 2 + Math.cos(a) * L, b[1] - 3 + Math.sin(a) * L); x.stroke();
      }
    }
    // the space bubble (encloses the whole beak — a fishbowl)
    if (hs > 0.01) {
      const tilt = (o.headTilt || 0) + (o.lean || 0) * 0.5, hc = info.headCenter;
      const bc = [hc[0] + 66 * Math.cos(tilt) - 14 * Math.sin(tilt), hc[1] + 66 * Math.sin(tilt) + 14 * Math.cos(tilt)];
      const r = 122 * hs;
      const cl = collarAt(o, info, bc, 122);
      if (cl && hs > 0.6) {
        x.save();
        x.translate(cl.p[0], cl.p[1]);
        x.rotate(cl.ang + Math.PI / 2);
        x.fillStyle = g3(205);
        x.beginPath(); x.ellipse(0, 0, cl.w * 0.62 + 6, 9, 0, 0, M.TAU); x.fill();
        x.fillStyle = g3(110);
        x.fillRect(-cl.w * 0.62 - 6, 1, cl.w * 1.24 + 12, 3);
        x.fillStyle = g3(250);
        x.fillRect(-cl.w * 0.5, -6, cl.w * 0.5, 2.5);
        x.restore();
      }
      const fr = x.createRadialGradient(bc[0], bc[1], r * 0.55, bc[0], bc[1], r);
      fr.addColorStop(0, 'rgba(255,255,255,0.02)');
      fr.addColorStop(0.85, 'rgba(255,255,255,0.08)');
      fr.addColorStop(1, 'rgba(255,255,255,0.28)');
      x.fillStyle = fr;
      x.beginPath(); x.arc(bc[0], bc[1], r, 0, M.TAU); x.fill();
      x.lineWidth = 2.2;
      x.strokeStyle = ga(215, 0.7);
      x.beginPath(); x.arc(bc[0], bc[1], r, 0, M.TAU); x.stroke();
      // sunlit crescent on the upper-left, faint reflected horizon below
      x.lineWidth = 5;
      x.strokeStyle = ga(255, 0.85);
      x.beginPath(); x.arc(bc[0], bc[1], r - 3, Math.PI * 1.08, Math.PI * 1.42); x.stroke();
      x.lineWidth = 2;
      x.strokeStyle = ga(30, 0.45);
      x.beginPath(); x.ellipse(bc[0], bc[1] + r * 0.32, r * 0.86, r * 0.3, 0, 0.15, Math.PI - 0.15); x.stroke();
      x.fillStyle = ga(255, 0.95);
      x.beginPath(); x.ellipse(bc[0] - r * 0.46, bc[1] - r * 0.5, r * 0.16, r * 0.07, -0.75, 0, M.TAU); x.fill();
      x.fillStyle = ga(255, 0.5);
      x.beginPath(); x.ellipse(bc[0] + r * 0.55, bc[1] + r * 0.52, r * 0.07, r * 0.03, -0.75, 0, M.TAU); x.fill();
    }
    x.restore();
    return { o, pl, info };
  }

  // ----------------------------------------------------- dust (no air) -----
  const DUST_G = 260;
  const wheelWorld = (te) => camX(te) + 820 + pelDX(te);
  function drawDust(x, t) {
    const cam = camX(t);
    const dot = (wx, yy, sz, v) => {
      x.fillStyle = g3(v);
      x.fillRect(wx - cam - sz / 2, GND - yy - sz / 2, sz, sz);
    };
    // rooster tail thrown by the rear tyre while rolling
    for (let k = Math.floor((t - 2.0) * 30); k <= Math.floor(t * 30); k++) {
      const te = k / 30;
      if (!onGround(te)) continue;
      const base = wheelWorld(te) - 122 - 30;
      for (let j = 0; j < 2; j++) {
        const tau = t - te;
        const vx = -175 + PEL.hash(k, j, 7) * 215, vy = 80 + PEL.hash(k, j, 8) * 160;
        const yy = vy * tau - 0.5 * DUST_G * tau * tau;
        if (yy < 0) continue;
        dot(base + vx * tau, yy, 2 + PEL.hash(k, j, 9) * 2.4, 205 + PEL.hash(k, j, 3) * 45);
      }
    }
    // bursts at landings and take-offs, from both tyres
    const ev = [[1.2, 14], [3.0, 46], [5.4, 52], [5.7, 14], [7.2, 34]];
    ev.forEach(([te, n], ei) => {
      const tau = t - te;
      if (tau < 0 || tau > 2.2) return;
      const c = wheelWorld(te);
      for (let j = 0; j < n; j++) {
        const side = j % 2 ? 122 : -122;
        const vx = (PEL.hash(ei, j, 1) - 0.5) * 300, vy = 50 + PEL.hash(ei, j, 2) * 180;
        const yy = vy * tau - 0.5 * DUST_G * tau * tau;
        if (yy < 0) continue;
        dot(c + side + vx * tau + (PEL.hash(ei, j, 4) - 0.5) * 40, yy, 1.8 + PEL.hash(ei, j, 5) * 2.6, 200 + PEL.hash(ei, j, 6) * 50);
      }
    });
  }
  // tyre track pressed into the regolith (with gaps where it flew)
  function drawTrack(x, t) {
    const cam = camX(t);
    const segs = [[-30, 1.2], [5.4, 5.7], [7.2, 30]];
    x.lineCap = 'butt';
    for (const [a, b] of segs) {
      if (t < a) continue;
      const x0 = wheelWorld(a) - 122 - cam, x1 = wheelWorld(Math.min(t, b)) + 122 - cam;
      const L = Math.max(-200, x0), R = Math.min(2000, x1);
      if (R <= L) continue;
      x.fillStyle = g3(40);
      x.fillRect(L, GND - 1, R - L, 3.5);
      x.fillStyle = g3(215);
      x.fillRect(L, GND + 2.5, R - L, 1.5);
      x.fillStyle = ga(10, 0.6);
      for (let k = Math.ceil((L + cam) / 9); k * 9 - cam < R; k++) x.fillRect(k * 9 - cam, GND - 1, 2, 3.5);
    }
    // landing dents
    for (const te of [3.0, 5.4, 7.2]) {
      if (t < te) continue;
      for (const s of [-122, 122]) {
        const cx = wheelWorld(te) + s - cam;
        x.fillStyle = ga(20, 0.8);
        x.beginPath(); x.ellipse(cx, GND + 1, 26, 4, 0, 0, M.TAU); x.fill();
        x.fillStyle = ga(230, 0.7);
        x.beginPath(); x.ellipse(cx + 4, GND + 4, 24, 2, 0, 0, Math.PI); x.fill();
      }
    }
  }

  // ------------------------------------------ the set: walnut TV cabinet ---
  function glassPath(x, grow = 0) {
    const x0 = GX - grow, y0 = GY - grow, x1 = GX + GW + grow, y1 = GY + GH + grow, r = GR + grow, b = 7;
    x.beginPath();
    x.moveTo(x0 + r, y0);
    x.quadraticCurveTo((x0 + x1) / 2, y0 - b, x1 - r, y0);
    x.quadraticCurveTo(x1, y0, x1, y0 + r);
    x.quadraticCurveTo(x1 + b, (y0 + y1) / 2, x1, y1 - r);
    x.quadraticCurveTo(x1, y1, x1 - r, y1);
    x.quadraticCurveTo((x0 + x1) / 2, y1 + b, x0 + r, y1);
    x.quadraticCurveTo(x0, y1, x0, y1 - r);
    x.quadraticCurveTo(x0 - b, (y0 + y1) / 2, x0, y0 + r);
    x.quadraticCurveTo(x0, y0, x0 + r, y0);
    x.closePath();
  }
  function buildCabinet(rng) {
    const c = C.make(W, H), x = c.getContext('2d');
    // walnut veneer (horizontal figure)
    const tw = 480, th = 270, w = C.make(tw, th), wx = w.getContext('2d'), img = wx.createImageData(tw, th), d = img.data;
    for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) {
      const warp = PEL.fbm(i * 0.008, j * 0.02, 3, 3) * 6;
      const n = PEL.fbm(i * 0.004, j * 0.06 + warp, 3, 11);
      const s = 0.5 + 0.5 * Math.sin(n * 46 + warp);
      const v = 0.45 + 0.55 * (0.6 * s + 0.4 * PEL.noise(i * 0.05, j * 0.4, 4));
      const k = (j * tw + i) * 4;
      d[k] = 52 + 58 * v; d[k + 1] = 32 + 36 * v; d[k + 2] = 18 + 20 * v; d[k + 3] = 255;
    }
    wx.putImageData(img, 0, 0);
    x.drawImage(w, 0, 0, W, H);
    for (let i = 0; i < 2600; i++) {
      x.fillStyle = `rgba(20,10,4,${rng.range(0.15, 0.4)})`;
      x.fillRect(rng() * W, rng() * H, rng.range(3, 14), 1);
    }
    // speaker grille: cloth behind wooden louvres
    const sx0 = 74, sy0 = 150, sw = 186, sh = 780;
    x.save();
    PEL.roundRect(x, sx0, sy0, sw, sh, 18);
    x.fillStyle = '#2e2116';
    x.fill();
    x.clip();
    x.globalAlpha = 0.35;
    x.strokeStyle = '#b8955a';
    x.lineWidth = 1;
    for (let k = 0; k < sh; k += 3) { x.beginPath(); x.moveTo(sx0, sy0 + k); x.lineTo(sx0 + sw, sy0 + k + 1); x.stroke(); }
    x.globalAlpha = 0.18;
    for (let k = 0; k < sw; k += 3) { x.beginPath(); x.moveTo(sx0 + k, sy0); x.lineTo(sx0 + k, sy0 + sh); x.stroke(); }
    x.globalAlpha = 1;
    for (let k = 0; k < 6; k++) {
      const lx = sx0 + 14 + k * 29;
      const lg = x.createLinearGradient(lx, 0, lx + 16, 0);
      lg.addColorStop(0, '#8a6038'); lg.addColorStop(0.35, '#6a4426'); lg.addColorStop(1, '#2a180c');
      x.fillStyle = lg;
      x.fillRect(lx, sy0, 16, sh);
    }
    x.restore();
    x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 4;
    PEL.roundRect(x, sx0, sy0, sw, sh, 18); x.stroke();
    // control panel: brushed bronze plate with knobs
    const px0 = 1662, py0 = 130, pw = 206, ph = 820;
    const pg = x.createLinearGradient(px0, 0, px0 + pw, 0);
    pg.addColorStop(0, '#5f5546'); pg.addColorStop(0.5, '#7b6f5c'); pg.addColorStop(1, '#433b30');
    PEL.roundRect(x, px0, py0, pw, ph, 16);
    x.fillStyle = pg; x.fill();
    x.save(); x.clip();
    for (let k = 0; k < ph; k += 2) { x.fillStyle = `rgba(255,240,210,${rng.range(0.01, 0.06)})`; x.fillRect(px0, py0 + k, pw, 1); }
    x.restore();
    x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 3; PEL.roundRect(x, px0, py0, pw, ph, 16); x.stroke();
    const knob = (cx, cy, r, ridges) => {
      x.fillStyle = 'rgba(0,0,0,0.5)'; x.beginPath(); x.arc(cx + 4, cy + 6, r + 3, 0, M.TAU); x.fill();
      const kg = x.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
      kg.addColorStop(0, '#5a524a'); kg.addColorStop(0.7, '#25211d'); kg.addColorStop(1, '#0e0c0a');
      x.fillStyle = kg; x.beginPath(); x.arc(cx, cy, r, 0, M.TAU); x.fill();
      x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 1.5;
      for (let i = 0; i < ridges; i++) { const a = (i / ridges) * M.TAU; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82); x.lineTo(cx + Math.cos(a) * r * 0.98, cy + Math.sin(a) * r * 0.98); x.stroke(); }
      const cg = x.createRadialGradient(cx - r * 0.2, cy - r * 0.25, 1, cx, cy, r * 0.5);
      cg.addColorStop(0, '#e9e4da'); cg.addColorStop(1, '#8d8678');
      x.fillStyle = cg; x.beginPath(); x.arc(cx, cy, r * 0.46, 0, M.TAU); x.fill();
    };
    const dcx = px0 + pw / 2;
    // VHF channel dial
    x.fillStyle = '#1b1814'; x.beginPath(); x.arc(dcx, 300, 86, 0, M.TAU); x.fill();
    for (let ch = 2; ch <= 13; ch++) {
      const a = -Math.PI / 2 + ((ch - 2) / 12) * M.TAU;
      T.draw(x, String(ch), dcx + Math.cos(a) * 72, 300 + Math.sin(a) * 72 + 6, { size: 16, font: 'Helvetica, Arial, sans-serif', weight: 700, color: ch === 4 ? '#ffd27a' : '#d8cdb8', align: 'center' });
    }
    knob(dcx, 300, 52, 30);
    x.strokeStyle = '#f3e2b8'; x.lineWidth = 4; x.beginPath(); x.moveTo(dcx, 300); x.lineTo(dcx + Math.cos(-Math.PI / 2 + (2 / 12) * M.TAU) * 50, 300 + Math.sin(-Math.PI / 2 + (2 / 12) * M.TAU) * 50); x.stroke();
    T.draw(x, 'VHF', dcx, 412, { size: 15, font: 'Helvetica, Arial, sans-serif', weight: 700, color: '#d8cdb8', align: 'center', spacing: 3 });
    knob(dcx, 510, 44, 24);
    T.draw(x, 'UHF', dcx, 576, { size: 15, font: 'Helvetica, Arial, sans-serif', weight: 700, color: '#d8cdb8', align: 'center', spacing: 3 });
    knob(dcx, 650, 34, 20);
    T.draw(x, 'VOLUME · ON', dcx, 706, { size: 12, font: 'Helvetica, Arial, sans-serif', weight: 700, color: '#cfc3ad', align: 'center', spacing: 2 });
    knob(dcx - 46, 770, 20, 14); knob(dcx + 46, 770, 20, 14);
    T.draw(x, 'BRIGHT', dcx - 46, 808, { size: 11, font: 'Helvetica, Arial, sans-serif', weight: 700, color: '#cfc3ad', align: 'center' });
    T.draw(x, 'CONTRAST', dcx + 46, 808, { size: 11, font: 'Helvetica, Arial, sans-serif', weight: 700, color: '#cfc3ad', align: 'center' });
    // pilot light
    x.fillStyle = '#ff9a3a'; x.beginPath(); x.arc(dcx, 842, 5, 0, M.TAU); x.fill();
    T.draw(x, 'Aurora', dcx, 896, { size: 34, font: 'Georgia, serif', weight: 700, color: '#e7cf96', align: 'center', stroke: 'rgba(0,0,0,0.5)', strokeW: 2 });
    T.draw(x, 'SOLID STATE  23"', dcx, 920, { size: 11, font: 'Helvetica, Arial, sans-serif', weight: 700, color: '#cfc3ad', align: 'center', spacing: 2 });
    // bezel / mask around the tube
    const bz = (grow) => { x.beginPath(); x.roundRect(GX - grow, GY - grow, GW + grow * 2, GH + grow * 2, GR + grow * 0.9); };
    bz(46);
    const bg = x.createLinearGradient(0, GY - 46, 0, GY + GH + 46);
    bg.addColorStop(0, '#2b2926'); bg.addColorStop(0.5, '#1a1917'); bg.addColorStop(1, '#0f0e0d');
    x.fillStyle = bg; x.fill();
    x.lineWidth = 5;
    const cg = x.createLinearGradient(GX, GY - 46, GX + GW, GY + GH);
    cg.addColorStop(0, '#d8d4cc'); cg.addColorStop(0.3, '#77736c'); cg.addColorStop(0.6, '#c9c5bd'); cg.addColorStop(1, '#55524d');
    x.strokeStyle = cg; x.stroke();
    // room darkness: lit only by the tube
    const fall = x.createRadialGradient(GCX, GCY, 520, GCX, GCY, 1250);
    fall.addColorStop(0, 'rgba(0,0,0,0.05)'); fall.addColorStop(0.55, 'rgba(0,0,0,0.55)'); fall.addColorStop(1, 'rgba(0,0,0,0.9)');
    x.fillStyle = fall; x.fillRect(0, 0, W, H);
    // inner lip of the mask catches the cold light of the screen
    glassPath(x, 10);
    x.lineWidth = 16; x.strokeStyle = '#090909'; x.stroke();
    glassPath(x, 4);
    x.lineWidth = 6; x.strokeStyle = 'rgba(160,180,210,0.22)'; x.stroke();
    // cut the glass opening
    x.globalCompositeOperation = 'destination-out';
    glassPath(x, 0);
    x.fillStyle = '#000';
    x.fill();
    x.globalCompositeOperation = 'source-over';
    return c;
  }
  function buildGlass() {
    const pad = 20, c = C.make(760, 470), x = c.getContext('2d');
    x.translate(-GX + pad, -GY + pad);
    glassPath(x, 0);
    x.clip();
    // reflections of the dark room: a lamp-lit window and a soft sheen on the bulge
    const s = x.createRadialGradient(GX + GW * 0.24, GY + GH * 0.18, 10, GX + GW * 0.24, GY + GH * 0.18, 430);
    s.addColorStop(0, 'rgba(255,250,240,0.10)'); s.addColorStop(1, 'rgba(255,250,240,0)');
    x.fillStyle = s; x.fillRect(GX, GY, GW, GH);
    x.strokeStyle = 'rgba(255,255,255,0.10)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(GX + 120, GY + 10); x.quadraticCurveTo(GX + 600, GY + 4, GX + 740, GY + 8); x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.05)';
    x.beginPath(); x.ellipse(GX + 250, GY + 150, 160, 40, -0.55, 0, M.TAU); x.fill();
    return c;
  }
  function buildScan() {
    const c = C.make(RW, RH), x = c.getContext('2d');
    const tint = [226, 234, 247];
    for (let y = 0; y < RH; y++) {
      const k = [1, 0.91, 0.68][y % 3];
      x.fillStyle = `rgb(${tint.map((v) => Math.round(v * k)).join(',')})`;
      x.fillRect(0, y, RW, 1);
    }
    // curvature of the tube: darker edges and corners, an inner shadow at the mask
    x.translate(-RX, -RY);
    const v = x.createRadialGradient(GCX, GCY - 30, GH * 0.38, GCX, GCY, GW * 0.64);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.75, 'rgba(0,0,0,0.2)'); v.addColorStop(1, 'rgba(0,0,0,0.62)');
    x.fillStyle = v; x.fillRect(RX, RY, RW, RH);
    x.save();
    glassPath(x, 0); x.clip();
    x.shadowColor = 'rgba(0,0,0,0.9)'; x.shadowBlur = 60;
    glassPath(x, 22); x.lineWidth = 44; x.strokeStyle = '#000'; x.stroke();
    x.restore();
    return c;
  }
  function buildNoise(seed) {
    const w = 440, h = 330, c = C.make(w, h), x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data, r = PEL.rng(seed);
    for (let j = 0; j < h; j++) {
      let prev = 128;
      for (let i = 0; i < w; i++) {
        const v = prev * 0.45 + r() * 255 * 0.55;
        prev = v;
        const k = (j * w + i) * 4;
        d[k] = d[k + 1] = d[k + 2] = v > 128 ? 255 : 0; d[k + 3] = Math.min(255, Math.abs(v - 128) * 2.6);
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  // --------------------------------------- anachronism: a nav popup -------
  const POP_W = 1010, POP_H = 196, POP_PAD = 50;
  function buildPopup() {
    const c = C.make(POP_W + POP_PAD * 2, POP_H + POP_PAD * 2), x = c.getContext('2d');
    x.translate(POP_PAD, POP_PAD - 10);
    x.save();
    x.shadowColor = 'rgba(0,10,30,0.55)'; x.shadowBlur = 40; x.shadowOffsetY = 14;
    PEL.roundRect(x, 0, 0, POP_W, POP_H, 30);
    x.fillStyle = 'rgba(255,255,255,0.97)'; x.fill();
    x.restore();
    x.strokeStyle = 'rgba(0,0,0,0.06)'; x.lineWidth = 1.5; PEL.roundRect(x, 0, 0, POP_W, POP_H, 30); x.stroke();
    // app icon
    const ig = x.createLinearGradient(28, 44, 132, 148);
    ig.addColorStop(0, '#3b7bff'); ig.addColorStop(1, '#16c2a3');
    PEL.roundRect(x, 28, 46, 104, 104, 26); x.fillStyle = ig; x.fill();
    x.save(); x.translate(80, 98); x.rotate(Math.PI / 4);
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -30); x.lineTo(22, 26); x.lineTo(0, 14); x.lineTo(-22, 26); x.closePath(); x.fill();
    x.restore();
    T.draw(x, '鹈鹕导航  ·  现在', 156, 52, { size: 22, font: 'sans', weight: 700, color: '#8a909c' });
    T.draw(x, '导航：已为您规划最优路线（途经月球）', 156, 104, { size: 34, font: 'sans', weight: 700, color: '#101624' });
    PEL.roundRect(x, 156, 126, 104, 34, 17); x.fillStyle = '#e7f0ff'; x.fill();
    T.draw(x, '约 8 天', 208, 150, { size: 20, font: 'sans', weight: 700, color: '#2563eb', align: 'center' });
    T.draw(x, '全程 76.9 万公里 · 自由返回轨道 · 准时率 99%', 276, 150, { size: 21, font: 'sans', color: '#5b6372' });
    // mini map: Earth → Moon → Earth figure-of-eight
    const mx = 806, my = 22;
    x.save();
    PEL.roundRect(x, mx, my, 182, 152, 20); x.clip();
    x.fillStyle = '#0f1a33'; x.fillRect(mx, my, 182, 152);
    const sr = PEL.rng(42);
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${sr.range(0.2, 0.8)})`; x.fillRect(mx + sr() * 182, my + sr() * 152, 1.5, 1.5); }
    x.strokeStyle = 'rgba(120,160,255,0.13)'; x.lineWidth = 1;
    for (let k = 0; k < 182; k += 20) { x.beginPath(); x.moveTo(mx + k, my); x.lineTo(mx + k, my + 152); x.stroke(); }
    for (let k = 0; k < 152; k += 20) { x.beginPath(); x.moveTo(mx, my + k); x.lineTo(mx + 182, my + k); x.stroke(); }
    const ex = mx + 38, ey = my + 78, mox = mx + 146, moy = my + 78;
    const route = () => {
      x.beginPath();
      x.moveTo(ex + 18, ey - 12);
      x.bezierCurveTo(ex + 60, ey - 36, mox - 50, moy + 40, mox - 4, moy + 20);
      x.bezierCurveTo(mox + 30, moy + 10, mox + 30, moy - 14, mox - 4, moy - 20);
      x.bezierCurveTo(mox - 50, moy - 40, ex + 60, ey + 36, ex + 18, ey + 12);
    };
    route(); x.lineWidth = 9; x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineCap = 'round'; x.stroke();
    route(); x.lineWidth = 5; const rg = x.createLinearGradient(ex, 0, mox, 0); rg.addColorStop(0, '#2f6bff'); rg.addColorStop(1, '#19d3b0'); x.strokeStyle = rg; x.stroke();
    // Earth
    const eg = x.createRadialGradient(ex - 6, ey - 6, 2, ex, ey, 20);
    eg.addColorStop(0, '#6fb6ff'); eg.addColorStop(1, '#1f5fd1');
    x.fillStyle = eg; x.beginPath(); x.arc(ex, ey, 19, 0, M.TAU); x.fill();
    x.fillStyle = '#39b874';
    x.beginPath(); x.ellipse(ex - 5, ey - 4, 8, 5, 0.6, 0, M.TAU); x.fill();
    x.beginPath(); x.ellipse(ex + 7, ey + 7, 5, 4, -0.3, 0, M.TAU); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.8)'; x.beginPath(); x.ellipse(ex + 2, ey - 12, 9, 2.5, 0.2, 0, M.TAU); x.fill();
    // Moon
    x.fillStyle = '#c9ced8'; x.beginPath(); x.arc(mox, moy, 11, 0, M.TAU); x.fill();
    x.fillStyle = '#a3a9b5'; x.beginPath(); x.arc(mox - 3, moy - 2, 3, 0, M.TAU); x.arc(mox + 4, moy + 4, 2, 0, M.TAU); x.fill();
    x.restore();
    T.draw(x, '地球 → 月球 → 地球', mx + 91, my + 146, { size: 13, font: 'sans', weight: 700, color: '#cfe0ff', align: 'center' });
    K.popMoon = [POP_PAD + mox, POP_PAD - 10 + moy];
    return c;
  }

  // ----------------------------------------- close-up inset background ----
  const INS = { x: 1138, y: 116, w: 408, h: 292 };
  const ipath = [];
  function buildInset() {
    const w = Math.round(INS.w * PS), h = Math.round(INS.h * PS), c = C.make(w, h), x = c.getContext('2d');
    const img = x.createImageData(w, h), d = img.data, r = PEL.rng(77);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const n = PEL.fbm(i * 0.05, j * 0.07, 3, 9);
      const v = 128 + (n - 0.5) * 60 + (r() - 0.5) * 50 - (j / h) * 10;
      const k = (j * w + i) * 4;
      d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    for (let i = 0; i < 260; i++) pebble(x, r() * w, r() * h, r.range(0.5, 2.6), r);
    // the bootprint: a ribbed depression, left inner wall in shadow
    x.save();
    x.translate(w * 0.46, h * 0.47);
    x.rotate(-0.22);
    const L = 74, Wd = 30;
    PEL.roundRect(x, -L, -Wd, L * 2, Wd * 2, 24); x.fillStyle = g3(215); x.fill(); // pushed-up lip
    PEL.roundRect(x, -L + 4, -Wd + 3, L * 2 - 8, Wd * 2 - 6, 21); x.fillStyle = g3(36); x.fill();
    PEL.roundRect(x, -L + 9, -Wd + 6, L * 2 - 14, Wd * 2 - 12, 18); x.fillStyle = g3(112); x.fill();
    x.save();
    PEL.roundRect(x, -L + 9, -Wd + 6, L * 2 - 14, Wd * 2 - 12, 18); x.clip();
    for (let k = 0; k < 17; k++) {
      const xx = -L + 12 + k * 8.4;
      x.fillStyle = g3(34); x.fillRect(xx, -Wd, 3, Wd * 2);
      x.fillStyle = g3(228); x.fillRect(xx + 3, -Wd, 2.2, Wd * 2);
    }
    const sh = x.createLinearGradient(-L, 0, -L + 40, 0);
    sh.addColorStop(0, 'rgba(0,0,0,0.75)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = sh; x.fillRect(-L, -Wd, 40, Wd * 2);
    x.restore();
    x.restore();
    // tyre path (inset px): rolls in, loops once round the print, rolls out
    const cx = w * 0.46, cy = h * 0.47;
    const pts = [];
    for (let k = 0; k <= 20; k++) pts.push([M.lerp(-40, cx, k / 20), M.lerp(h * 0.86, cy + 62, k / 20)]);
    for (let k = 1; k <= 80; k++) { const th = Math.PI / 2 - (k / 80) * M.TAU; pts.push([cx + Math.cos(th) * 112 + (k / 80) * 6, cy + Math.sin(th) * 62 + (k / 80) * 4]); }
    for (let k = 1; k <= 20; k++) pts.push([M.lerp(cx + 6, w + 50, k / 20), M.lerp(cy + 66, h * 0.96, k / 20)]);
    ipath.push(...G.resample(pts, 2.5));
    return c;
  }

  // ------------------------------------------------------- world lists ----
  const asp = (p) => 0.11 + 0.34 * Math.min(p, 1.25);
  function buildWorld(rng) {
    const c0 = camX(-0.8), c1 = camX(10.4);
    const span = (p) => [RX - 260 + p * c0, RX + RW + 260 + p * c1];
    const craters = [], rocks = [], prints = [];
    for (let i = 0; i < 120; i++) {
      const p = 0.08 + Math.pow(rng(), 0.9) * 1.3;
      if ((p > 0.9 && p < 1.1) || (p > 0.7 && rng() < 0.72)) continue;
      const [a, b] = span(p);
      craters.push({ wx: rng.range(a, b), p, D: rng.range(50, 300) * (rng() < 0.12 ? 2.2 : 1), id: rng.int(0, 2) });
    }
    for (let i = 0; i < 150; i++) {
      const p = 0.06 + Math.pow(rng(), 0.85) * 1.32;
      if (p > 0.88 && p < 1.14) continue;
      const [a, b] = span(p);
      rocks.push({ wx: rng.range(a, b), p, s: rng.range(0.25, 1.1) * (rng() < 0.08 ? 2.2 : 1), id: rng.int(0, 5), flip: rng() < 0.5 });
    }
    // trodden ground: ladder → flag, loops round the LM, long walks in the foreground
    const walk = (x0, p0, x1, p1, n, wob) => {
      for (let k = 0; k < n; k++) {
        const u = k / (n - 1);
        const p = M.lerp(p0, p1, u) + Math.sin(u * 7 + x0) * wob;
        const ang = Math.atan2((p1 - p0) * 700, x1 - x0);
        prints.push({ wx: M.lerp(x0, x1, u) + (k % 2 ? 6 : -6), p: p + (k % 2 ? 0.012 : -0.012), rot: ang + rng.range(-0.2, 0.2) });
      }
    };
    walk(LMX0 + 20, 0.33, AX0 - 70, 0.69, 26, 0.02);
    walk(LMX0 - 300, 0.36, LMX0 + 340, 0.42, 22, 0.03);
    walk(LMX0 + 340, 0.44, LMX0 - 200, 0.56, 22, 0.02);
    walk(AX0 - 420, 0.6, AX0 + 300, 0.82, 26, 0.03);
    walk(RX - 100 + 0.85 * c0, 0.8, RX + RW + 0.85 * c1, 0.86, 34, 0.04);
    craters.sort((a, b) => a.p - b.p);
    rocks.sort((a, b) => a.p - b.p);
    return { craters, rocks, prints };
  }

  // --------------------------------------------------------- the raster ---
  const PSEP_P = 0.52, LRRR_P = 0.82;
  let PSEP_X0 = 0, LRRR_X0 = 0;
  function setScreenXf(x, s) { x.setTransform(PS * s, 0, 0, PS * s, -RX * PS * s, -RY * PS * s); }
  function drawRock(x, r, t) {
    const sp = K.rocks[r.id], sx = r.wx - r.p * camX(t), sy = depthY(r.p);
    const k = r.p * r.s / PS * 0.9;
    if (sx + 150 * k < RX || sx - 150 * k > RX + RW) return;
    x.save();
    x.translate(sx, sy);
    x.scale(r.flip ? k : k, k);
    x.drawImage(sp.c, -sp.cx, -sp.by);
    x.restore();
  }
  // everything that moves (also redrawn as lag ghosts)
  function drawActors(x, t, full, W_) {
    const rocks = W_.rocks;
    let ri = 0;
    const rocksUpTo = (p) => { if (!full) return; while (ri < rocks.length && rocks[ri].p < p) drawRock(x, rocks[ri++], t); };
    rocksUpTo(PL.lm);
    const lx = lmX(t), ly = depthY(PL.lm);
    x.drawImage(K.lm, lx - LM_OX / PS, ly - LM_OY / PS, K.lm.width / PS, K.lm.height / PS);
    rocksUpTo(PSEP_P);
    drawPSEP(x, PSEP_X0 - PSEP_P * camX(t), depthY(PSEP_P), 2.4 * PSEP_P);
    rocksUpTo(PL.astro);
    x.save();
    placeAstro(x, t);
    if (full) {
      x.save();
      x.transform(1, 0, -SUN_A, SUN_B * PL.astro, 0, 0);
      drawAstronaut(x, t, g3(14));
      x.restore();
    }
    drawAstronaut(x, t, null);
    x.restore();
    rocksUpTo(LRRR_P);
    drawLRRR(x, LRRR_X0 - LRRR_P * camX(t), depthY(LRRR_P), 2.4 * LRRR_P);
    rocksUpTo(1.0);
    drawPelican(x, t, full);
    drawDust(x, t);
    if (full) rocksUpTo(9);
  }
  function drawInset(x, t) {
    const open = M.smooth(5.28, 5.5, t) * (1 - M.smooth(7.7, 7.92, t));
    if (open <= 0.001) return;
    const { x: ix, y: iy, w, h } = INS;
    const hh = h * E.outCubic(open), y0 = iy + (h - hh) / 2;
    x.save();
    x.fillStyle = g3(8);
    x.fillRect(ix - 7, y0 - 7, w + 14, hh + 14);
    x.fillStyle = g3(235);
    x.fillRect(ix - 4, y0 - 4, w + 8, hh + 8);
    x.beginPath(); x.rect(ix, y0, w, hh); x.clip();
    x.drawImage(K.inset, ix, iy, w, h);
    // the tyre rolls in and draws its track round the bootprint
    const k = M.clamp((t - 5.55) / 1.2);
    const n = Math.floor(ipath.length * E.inOutSine(k));
    x.translate(ix, iy);
    x.scale(1 / PS, 1 / PS);
    if (n > 1) {
      const pts = ipath.slice(0, n);
      x.lineJoin = 'round'; x.lineCap = 'round';
      C.path(x, pts.map(([a, b]) => [a + 1.5, b + 2]), false); x.lineWidth = 17; x.strokeStyle = g3(215); x.stroke();
      C.path(x, pts, false); x.lineWidth = 15; x.strokeStyle = g3(60); x.stroke();
      C.path(x, pts, false); x.lineWidth = 11; x.strokeStyle = g3(96); x.stroke();
      // herringbone tread
      x.strokeStyle = g3(185); x.lineWidth = 1.6;
      for (let i = 2; i < n - 1; i += 3) {
        const a = pts[i], b = pts[i + 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const c = Math.cos(ang), s = Math.sin(ang);
        x.beginPath();
        x.moveTo(a[0] - s * 5 - c * 3, a[1] + c * 5 - s * 3); x.lineTo(a[0], a[1]); x.lineTo(a[0] + s * 5 - c * 3, a[1] - c * 5 - s * 3);
        x.stroke();
      }
      if (k < 1) {
        const a = pts[n - 1], b = pts[Math.max(0, n - 4)], ang = Math.atan2(a[1] - b[1], a[0] - b[0]);
        x.save();
        x.translate(a[0], a[1]);
        x.rotate(ang);
        x.fillStyle = g3(12);
        x.beginPath(); x.ellipse(60, 10, 150, 12, 0, 0, M.TAU); x.fill(); // its shadow
        x.fillStyle = g3(28);
        x.beginPath(); x.ellipse(0, 0, 150, 9, 0, 0, M.TAU); x.fill();
        x.fillStyle = g3(150);
        x.fillRect(-140, -2, 280, 2);
        x.fillStyle = g3(235);
        for (let i = -5; i <= 5; i++) x.fillRect(i * 26 - ((t * 400) % 26), -9, 2, 4);
        x.restore();
      }
    }
    x.restore();
    if (open > 0.9) T.draw(x, '特写  CAM 2', ix + 12, iy + 26, { size: 18, font: 'sans', weight: 700, color: g3(240), stroke: g3(10), strokeW: 4 });
  }
  function drawRaster(t, W_) {
    const x = K.px;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    x.drawImage(K.sky, 0, 0);
    // ground bands, each sliding at its own depth
    const cam = camX(t), gy0 = (K.groundY0 - RY) * PS, th = K.ground.height;
    const BH = 8;
    for (let r0 = 0; r0 < th; r0 += BH) {
      const ys = K.groundY0 + (r0 + BH / 2) / PS, p = Math.max(0, (ys - HOR) / (GND - HOR));
      const off = ((p * cam * PS) % GTW + GTW) % GTW;
      const hh = Math.min(BH, th - r0);
      x.drawImage(K.ground, off, r0, GTW - off, hh, 0, gy0 + r0, GTW - off, hh);
      if (GTW - off < PW) x.drawImage(K.ground, 0, r0, PW, hh, GTW - off, gy0 + r0, PW, hh);
    }
    // distant rims
    const fo = ((PL.far * cam * PS) % FTW + FTW) % FTW;
    const fy = (HOR - 10 - RY) * PS - K.farTop;
    x.drawImage(K.far, fo, 0, FTW - fo, K.far.height, 0, fy, FTW - fo, K.far.height);
    if (FTW - fo < PW) x.drawImage(K.far, 0, 0, PW, K.far.height, FTW - fo, fy, PW, K.far.height);
    setScreenXf(x, 1);
    // flat ground features
    for (const c of W_.craters) {
      const sx = c.wx - c.p * cam, w = Math.min(c.D * c.p, 110 + 80 * c.p);
      if (sx + w < RX || sx - w > RX + RW) continue;
      const h = w * asp(c.p), sp = K.craters[c.id];
      x.drawImage(sp, sx - w * 0.625, depthY(c.p) - h * 0.625, w * 1.25, h * 1.25);
    }
    for (const pr of W_.prints) {
      const sx = pr.wx - pr.p * cam;
      if (sx < RX - 60 || sx > RX + RW + 60) continue;
      x.save();
      x.translate(sx, depthY(pr.p));
      x.scale(pr.p, pr.p * asp(pr.p));
      x.rotate(pr.rot);
      x.drawImage(K.print, -37, -17, 74, 34);
      x.restore();
    }
    drawTrack(x, t);
    // vidicon lag: bright things leave comet-tails (ghosts at t-0.16, t-0.08)
    const gx = K.gx;
    for (const [dt, a] of [[0.16, 0.14], [0.08, 0.22]]) {
      gx.setTransform(1, 0, 0, 1, 0, 0);
      gx.clearRect(0, 0, K.gc.width, K.gc.height);
      setScreenXf(gx, 0.5);
      drawActors(gx, t - dt, false, W_);
      x.save();
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = a;
      x.drawImage(K.gc, 0, 0, PW, PH);
      x.restore();
    }
    drawActors(x, t, true, W_);
    // broadcast overlays (inside the signal)
    x.drawImage(K.live, 372, 102, K.live.width / PS, K.live.height / PS);
    drawInset(x, t);
    const sub = t >= 5.4 && t < 6.6 ? '这是个人的一小步——' : t >= 6.6 && t < 7.95 ? '——也是鹈鹕的一小圈。' : null;
    if (sub) T.draw(x, sub, 960, 986, { size: 52, font: 'sans', weight: 700, color: g3(250), stroke: g3(8), strokeW: 9, align: 'center', spacing: 2 });
    // bloom: only highlights, blurred, screened back on
    const b = K.bx;
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.filter = 'brightness(0.56) contrast(5) blur(3px)';
    b.clearRect(0, 0, K.bc.width, K.bc.height);
    b.drawImage(K.pc, 0, 0, K.bc.width, K.bc.height);
    b.filter = 'none';
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'screen';
    x.globalAlpha = 0.6;
    x.drawImage(K.bc, 0, 0, PW, PH);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
  }

  // ------------------------------------------------------ signal → tube ---
  const KX = 0.03, KY = 0.028;
  function present(ctx, t) {
    const q = K.qx;
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalAlpha = 1;
    q.globalCompositeOperation = 'source-over';
    q.fillStyle = '#000';
    q.fillRect(0, 0, PW, PH);
    // rows: horizontal bulge + sync jitter (and the odd torn line)
    const NB = 80, f = Math.floor(t * 30);
    for (let i = 0; i < NB; i++) {
      const sy = (i * PH) / NB, dh = PH / NB;
      const yn = (sy + dh / 2 - PH / 2) / (PH / 2), fx = 1 - KX * yn * yn;
      let j = (PEL.noise(i * 0.12, t * 7, 3) - 0.5) * 2.2;
      if (PEL.hash(f, Math.floor(i / 4), 11) > 0.985) j += 5 * PEL.hash(f, i, 2);
      q.drawImage(K.pc, 0, sy, PW, dh, (PW - PW * fx) / 2 + j, sy, PW * fx, dh + 0.6);
    }
    // multipath "ghost" echo a few pixels to the right
    q.globalCompositeOperation = 'lighter';
    q.globalAlpha = 0.085;
    q.drawImage(K.pc, 8, 0);
    q.globalAlpha = 1;
    q.globalCompositeOperation = 'source-over';
    // columns: vertical bulge, vertical-hold wobble, power-on squash — upscaled to the tube
    const warm = 1; // the engine's 'tv' transition already rolls the picture in
    const hold = Math.round(Math.sin(t * 1.7) * 1.5 + (PEL.hash(f, 5) > 0.93 ? 2 : 0));
    ctx.fillStyle = '#000';
    ctx.fillRect(RX, RY, RW, RH);
    const NC = 72;
    for (let i = 0; i < NC; i++) {
      const sx = (i * PW) / NC, sw = PW / NC;
      const xn = (sx + sw / 2 - PW / 2) / (PW / 2), gy = (1 - KY * xn * xn) * warm;
      ctx.drawImage(K.qc, sx, 0, sw, PH, RX + sx / PS, RY + (RH - RH * gy) / 2 + hold, sw / PS + 0.7, RH * gy);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(K.scan, RX, RY + hold);
    // hum bar rolling up the picture
    const hy = RY + RH - ((t * 110) % (RH + 400)) + 200;
    const y0 = Math.max(RY, hy - 200), y1 = Math.min(RY + RH, hy + 200);
    if (y1 > y0) {
      const hg = ctx.createLinearGradient(0, hy - 200, 0, hy + 200);
      hg.addColorStop(0, 'rgb(255,255,255)'); hg.addColorStop(0.5, 'rgb(212,212,212)'); hg.addColorStop(1, 'rgb(255,255,255)');
      ctx.fillStyle = hg;
      ctx.fillRect(RX, y0, RW, y1 - y0);
    }
    ctx.globalCompositeOperation = 'source-over';
    // snow
    ctx.globalAlpha = 0.16;
    ctx.translate(RX + (f % 2 ? RW : 0), RY + (f % 3 === 1 ? RH : 0));
    ctx.scale(f % 2 ? -3 : 3, f % 3 === 1 ? -3 : 3);
    ctx.drawImage(K.noise[((f % 4) + 4) % 4], 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    if (warm < 1) {
      ctx.fillStyle = `rgba(235,240,255,${(1 - warm) * 0.8})`;
      ctx.fillRect(RX, RY + (RH - RH * warm) / 2, RW, RH * warm);
    }
    ctx.restore();
  }

  // ------------------------------------------------------------- scene ----
  PEL.scene({
    id: 'moon',
    year: 1969,
    place: '阿波罗登月 · 电视直播',
    placeEn: 'Apollo 11 · Live Television',
    fresh: 3,
    hudDark: false,
    transitionIn: 'tv',
    init(env) {
      const rng = env.rng;
      K.sky = buildSky();
      K.far = buildFar();
      K.ground = buildGround(PEL.rng(1201));
      K.craters = [buildCrater(1), buildCrater(2), buildCrater(3)];
      K.rocks = [0, 1, 2, 3, 4, 5].map((i) => buildRock(40 + i));
      K.print = buildPrint();
      K.lm = buildLM();
      K.flag = buildFlag();
      K.cab = buildCabinet(PEL.rng(5));
      K.glass = buildGlass();
      K.scan = buildScan();
      K.noise = [1, 2, 3, 4].map(buildNoise);
      K.pop = buildPopup();
      K.live = C.make(560, 50);
      T.draw(K.live.getContext('2d'), 'LIVE · 月面直播 · 1969.7.20', 6, 38, { size: 30, font: 'sans', weight: 700, color: g3(246), stroke: g3(12), strokeW: 4.5, spacing: 1.5 });
      K.inset = buildInset();
      K.pc = C.make(PW, PH); K.px = K.pc.getContext('2d');
      K.gc = C.make(Math.ceil(PW / 2), Math.ceil(PH / 2)); K.gx = K.gc.getContext('2d');
      K.bc = C.make(Math.ceil(PW / 4), Math.ceil(PH / 4)); K.bx = K.bc.getContext('2d');
      K.qc = C.make(PW, PH); K.qx = K.qc.getContext('2d');
      PSEP_X0 = 1360 + PSEP_P * camX(7.6);
      LRRR_X0 = 1230 + LRRR_P * camX(9.2);
      K.world = buildWorld(rng);
    },
    render(ctx, t) {
      START = this.start;
      drawRaster(t, K.world);
      ctx.save();
      ctx.fillStyle = '#050403';
      ctx.fillRect(0, 0, W, H);
      present(ctx, t);
      ctx.drawImage(K.glass, GX - 20, GY - 20);
      for (const [a, b, c, d] of [[0, 0, W, 200], [0, 880, W, 200], [0, 200, 440, 680], [1480, 200, 440, 680]]) ctx.drawImage(K.cab, a, b, c, d, a, b, c, d);
      // the tube's flicker lights the dark room
      const fl = 0.035 + 0.02 * PEL.noise(t * 9, 1, 2);
      ctx.fillStyle = `rgba(150,170,205,${fl})`;
      for (const [a, b, c, d] of [[0, 0, W, 60], [0, 1028, W, 52], [0, 60, 320, 968], [1600, 60, 320, 968]]) ctx.fillRect(a, b, c, d);
      // the anachronism, crisp and colourful over the glass
      const py = M.keys(t, [[0.5, -300, E.outBack], [0.86, 92], [1.62, 92, E.inCubic], [1.92, -320]]);
      if (py > -300) {
        ctx.drawImage(K.pop, 455 - POP_PAD, py - POP_PAD + 10);
        const pulse = (((t * 1.6) % 1) + 1) % 1;
        const mx = 455 - POP_PAD + K.popMoon[0], my = py - POP_PAD + 10 + K.popMoon[1];
        ctx.fillStyle = `rgba(25,211,176,${0.6 * (1 - pulse)})`;
        ctx.beginPath(); ctx.arc(mx, my, 6 + pulse * 18, 0, M.TAU); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(mx, my, 6, 0, M.TAU); ctx.fill();
        ctx.fillStyle = '#19d3b0'; ctx.beginPath(); ctx.arc(mx, my, 4, 0, M.TAU); ctx.fill();
      }
      ctx.restore();
    },
    cues: [
      { t: 0.02, sfx: 'static', gain: 0.45 },
      { t: 0.6, sfx: 'ding' },
      { t: 0.72, sfx: 'pop' },
      { t: 1.65, sfx: 'swish', gain: 0.4 },
      { t: 4.35, sfx: 'beep' },
      { t: 5.4, sfx: 'swish', gain: 0.3 },
      { t: 6.6, sfx: 'beep' },
      { t: 7.2, sfx: 'bell' },
      { t: 8.5, sfx: 'pop' },
    ],
  });
})();
