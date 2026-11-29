// ============================================================================
// GREECE · −520 · Attic black-figure Panathenaic amphora
// A huge amphora in a dark museum. The race frieze is painted on a long strip
// (one full turn of the vase) and mapped onto the body with a cylindrical
// projection; the vase "rotates" to follow the pelican. Every figure — runners,
// judge, Athena and the pelican — is black slip with incised lines + added red
// and white. Shoulder tongues, neck palmettes, rays and handles rotate in 3D.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = 1920, H = 1080, TAU = Math.PI * 2;

  // ------------------------------------------------------------ palette ----
  const CLAY = '#c3622e';
  const CLAY_D = '#a9502a';
  const INC = '#d48650'; // incised line: fresh clay
  const BLACK = '#16100d';
  const RED = '#7b2420'; // added purple-red
  const WHITE = '#e9dfc8'; // added white
  const PAINT = 'rgba(28,16,10,0.93)'; // inscription glaze

  // ------------------------------------------------------- vase geometry ---
  const CX = 960, EYE = 600;
  const CIRC = 5656; // one full turn of the body, in strip px
  const RB = CIRC / TAU; // ≈ 900 (frieze radius)
  const DC = RB * 9; // camera distance from the axis
  const kz = (z) => (DC - RB) / (DC - z); // perspective factor for depth z
  const TH_A = Math.asin((PEL.ANCHOR.x - CX) / RB); // screen angle of the anchor
  const SY0 = 256, SY1 = 932, SH = SY1 - SY0; // strip rows (centre-column y)
  const SW = Math.ceil(Math.PI * RB) + 6; // strip width (visible half turn)
  const OFF = RB * (TH_A + Math.PI / 2); // strip x of the camera point
  const GROUND = 840 - SY0; // ground line in strip rows

  // profile: radius at centre-column height yc
  function R(yc) {
    if (yc < 96) return 296 + 30 * Math.pow(M.clamp((yc + 60) / 156), 2.2);
    if (yc < 112) return 338;
    if (yc < 300) { const u = (yc - 112) / 188; return 338 + 546 * Math.pow(Math.sin((u * Math.PI) / 2), 0.75); }
    if (yc < 860) return 884 + 18 * Math.sin(((yc - 300) / 560) * Math.PI);
    return 884 - 260 * Math.pow((yc - 860) / 300, 1.5);
  }
  const dR = (yc) => (R(yc + 1) - R(yc - 1)) / 2;
  // project a surface point (radius r, screen angle th, height yc)
  function proj(r, th, yc) {
    const z = r * Math.cos(th);
    const k = kz(z);
    return [CX + r * Math.sin(th), EYE + (yc - EYE) * k, z];
  }
  const ySide = (yc) => EYE + (yc - EYE) * kz(0);
  // arc of a horizontal ring at height yc, front half
  function ringArc(yc, n = 64, r = R(yc), a0 = -Math.PI / 2, a1 = Math.PI / 2) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const th = a0 + ((a1 - a0) * i) / n;
      const p = proj(r, th, yc);
      pts.push([p[0], p[1]]);
    }
    return pts;
  }
  function bandPoly(y0, y1, n = 64) {
    return ringArc(y0, n).concat(ringArc(y1, n).reverse());
  }
  function silhouette() {
    const L = [], Rr = [];
    for (let yc = -140; yc <= 1220; yc += 4) {
      const r = R(yc), y = ySide(yc);
      Rr.push([CX + r, y]);
      L.push([CX - r, y]);
    }
    // close the top with the lip arc so the clip follows the neck
    return Rr.concat(L.reverse());
  }

  // ----------------------------------------------------------- timing ------
  // pedal-time: brake 2.6→3.2, stopped, pedal again 7.4→8.0. Lost time 4.8 s
  // (= 4 pedal turns) so the crank is back in phase with the global crank.
  function tau(t) {
    if (t <= 2.6) return t;
    if (t <= 3.2) { const x = (t - 2.6) / 0.6; return 2.6 + 0.6 * (x - (x * x * x - (x * x * x * x) / 2)); }
    if (t <= 7.4) return 2.9;
    if (t <= 8.0) { const x = (t - 7.4) / 0.6; return 2.9 + 0.6 * (x * x * x - (x * x * x * x) / 2); }
    return t - 4.8;
  }
  const V = 700; // strip px per pedal-second
  const PSHIFT = 140; // pelican rolls this far right of the anchor while stopped
  const pelOff = (t) => PSHIFT * M.smooth(2.0, 3.0, t) * (1 - M.smooth(7.6, 8.8, t));
  const camAt = (t) => V * tau(t) - pelOff(t); // world u under the anchor x
  const U_POST = 1510, U_JUDGE = 2520, U_ATHENA = -1060;

  // runners: start offsets, finishing spots
  const RUN_V = 250;
  const RUNNERS = [
    { a: 400, f: 1462, beard: RED, seed: 3, pose: 'knees' },
    { a: 557, f: 1612, beard: BLACK, seed: 7, pose: 'hips' },
    { a: 715, f: 1688, beard: RED, seed: 11, pose: 'arms' },
    { a: 872, f: 1762, beard: BLACK, seed: 17, pose: 'point' },
  ];
  // runner travelled distance + speed factor (pure)
  function runPos(rn, t) {
    const tb = (rn.f - rn.a) / RUN_V - 0.3; // brake starts here (0.6 s brake)
    if (t <= tb) return { u: rn.a + RUN_V * t, sp: 1, rt: t };
    const x = Math.min(1, (t - tb) / 0.6);
    const rt = tb + 0.6 * (x - (x * x * x - (x * x * x * x) / 2));
    return { u: rn.a + RUN_V * rt, sp: 1 - (3 * x * x - 2 * x * x * x), rt, stopAt: tb + 0.6 };
  }

  // ---------------------------------------------------------- textures -----
  function periodicNoiseCanvas(w, h, sx, sy, oct, seed) {
    const c = C.make(w, h), x = c.getContext('2d');
    const img = x.createImageData(w, h), d = img.data;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const f = i / w;
        const a = PEL.fbm(i * sx, j * sy, oct, seed), b = PEL.fbm((i - w) * sx, j * sy, oct, seed);
        const v = a * (1 - f) + b * f;
        const k = (j * w + i) * 4;
        d[k] = d[k + 1] = d[k + 2] = Math.round(M.clamp((v - 0.5) * 2.2 + 0.5) * 255);
        d[k + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  function grainTile(n, seed, amt, base) {
    const c = C.make(n, n), x = c.getContext('2d');
    const img = x.createImageData(n, n), d = img.data, r = PEL.rng(seed);
    for (let i = 0; i < d.length; i += 4) {
      const v = (r() - 0.5) * amt;
      d[i] = M.clamp(base[0] + v, 0, 255);
      d[i + 1] = M.clamp(base[1] + v * 0.8, 0, 255);
      d[i + 2] = M.clamp(base[2] + v * 0.6, 0, 255);
      d[i + 3] = base[3];
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  // black glaze: deep black with a faint brown/olive sheen and pinholes
  function glazeTile() {
    const n = 256, c = C.make(n, n), x = c.getContext('2d');
    const img = x.createImageData(n, n), d = img.data, r = PEL.rng(41);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const f = PEL.fbm(i * 0.03, j * 0.03, 3, 5) - 0.5;
      const g = PEL.fbm(i * 0.012 + 9, j * 0.012, 2, 8) - 0.5;
      const k = (j * n + i) * 4, e = (r() - 0.5) * 5;
      d[k] = 23 + f * 16 + g * 14 + e;
      d[k + 1] = 16 + f * 10 + g * 6 + e;
      d[k + 2] = 13 + f * 6 + e;
      d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    for (let i = 0; i < 40; i++) { // pinholes / tiny chips
      x.fillStyle = `rgba(190,100,55,${r.range(0.25, 0.6)})`;
      x.beginPath();
      x.arc(r() * n, r() * n, r.range(0.4, 1.1), 0, TAU);
      x.fill();
    }
    return c;
  }
  // added colour with flaked patches (holes show the black beneath)
  function addedTile(rgb, seed) {
    const n = 256, c = C.make(n, n), x = c.getContext('2d');
    const img = x.createImageData(n, n), d = img.data, r = PEL.rng(seed);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const f = PEL.fbm(i * 0.045, j * 0.045, 3, seed);
      const k = (j * n + i) * 4, e = (r() - 0.5) * 10 + (f - 0.5) * 22;
      d[k] = rgb[0] + e;
      d[k + 1] = rgb[1] + e * 0.8;
      d[k + 2] = rgb[2] + e * 0.6;
      d[k + 3] = f > 0.69 ? 0 : f > 0.66 ? 120 : 255;
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  let S = null; // caches built in init

  // ---------------------------------------------------- static painting ----
  // small helpers for painting in black-figure
  function inc(x, pts, w = 1.7, col = INC, closed = false) {
    C.path(x, pts, closed);
    x.strokeStyle = col;
    x.lineWidth = w;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.stroke();
  }
  function fillP(x, pts, style) {
    C.path(x, pts, true);
    x.fillStyle = style;
    x.fill();
  }
  // Doric column (+ optional cockerel) standing on ground y=0
  function drawColumn(x, cx, h, cock, flipCock) {
    const glz = S.glaze;
    // knock-out halo then shaft
    const shaft = [[cx - 15, 0], [cx - 12, -h], [cx + 12, -h], [cx + 15, 0]];
    fillP(x, shaft, glz);
    fillP(x, [[cx - 20, 0], [cx - 20, -8], [cx + 20, -8], [cx + 20, 0]], glz);
    // echinus + abacus
    fillP(x, G.spline([[cx - 13, -h], [cx - 24, -h - 8], [cx - 26, -h - 14], [cx + 26, -h - 14], [cx + 24, -h - 8], [cx + 13, -h]], 5, true), glz);
    fillP(x, [[cx - 29, -h - 14], [cx + 29, -h - 14], [cx + 29, -h - 25], [cx - 29, -h - 25]], glz);
    for (const dx of [-7, 0, 7]) inc(x, [[cx + dx * 1.15, -10], [cx + dx, -h + 2]], 1.3);
    inc(x, [[cx - 22, -h - 10], [cx + 22, -h - 10]], 1.3);
    inc(x, [[cx - 14, -h - 2], [cx + 14, -h - 2]], 1.1);
    if (!cock) return;
    // cockerel on top
    x.save();
    x.translate(cx, -h - 25);
    if (flipCock) x.scale(-1, 1);
    const body = G.spline([[-26, -22], [-8, -36], [14, -34], [26, -46], [30, -62], [38, -66], [44, -58], [38, -50], [34, -36], [22, -16], [0, -10], [-20, -12]], 6, true);
    const tail = G.spline([[-18, -20], [-38, -52], [-52, -70], [-44, -40], [-50, -30], [-34, -14]], 6, true);
    fillP(x, tail, glz);
    fillP(x, body, glz);
    x.lineWidth = 3.2;
    x.strokeStyle = BLACK;
    C.path(x, [[0, -11], [-2, 0], [-8, 0]], false); x.stroke();
    C.path(x, [[8, -12], [9, 0], [15, 0]], false); x.stroke();
    fillP(x, G.spline([[30, -64], [32, -74], [37, -70], [40, -76], [44, -68], [46, -62], [40, -64]], 4, true), S.red); // comb
    fillP(x, G.ellipse(44, -52, 3.4, 6, 0.2, 10), S.red); // wattle
    fillP(x, [[44, -60], [52, -57], [44, -55]], glz); // beak
    inc(x, G.circle(38, -60, 3, 10), 1.2, INC, true);
    inc(x, G.quad([-4, -30], [10, -24], [22, -26], 8), 1.3);
    inc(x, G.quad([-10, -22], [6, -18], [18, -20], 8), 1.3);
    for (let i = 0; i < 4; i++) inc(x, G.quad([-22 - i * 2, -22], [-36 - i * 3, -40 - i * 4], [-44 - i, -56 + i * 6], 8), 1.1);
    x.fillStyle = WHITE;
    for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(-8 + i * 6, -27 + (i % 2) * 3, 1.5, 0, TAU); x.fill(); }
    x.restore();
  }
  // painted letters (archaic Attic forms), unit box w × 1, strokes
  const GLYPH = {
    'Α': { w: 0.8, s: [[[0, 1], [0.4, 0], [0.8, 1]], [[0.17, 0.66], [0.66, 0.56]]] },
    'Π': { w: 0.72, s: [[[0, 1], [0, 0.02], [0.68, 0.02], [0.68, 0.72]]] },
    'Ε': { w: 0.62, s: [[[0.62, 0.1], [0.02, 0], [0.02, 1], [0.62, 0.9]], [[0.02, 0.5], [0.5, 0.52]]] },
    'Λ': { w: 0.72, s: [[[0, 1], [0.36, 0], [0.72, 1]]] },
    'Κ': { w: 0.66, s: [[[0.02, 0], [0.02, 1]], [[0.64, 0.02], [0.05, 0.52], [0.66, 1]]] },
    'Ν': { w: 0.72, s: [[[0.02, 1], [0.05, 0], [0.68, 0.98], [0.7, 0]]] },
    'Ο': { w: 0.74, s: [G.ellipse(0.37, 0.5, 0.34, 0.48, 0, 20)] },
    'Σ': { w: 0.66, s: [[[0.64, 0.04], [0.02, 0.1], [0.46, 0.5], [0.02, 0.9], [0.64, 0.96]]] },
    'Υ': { w: 0.74, s: [[[0, 0], [0.37, 0.48], [0.74, 0]], [[0.37, 0.48], [0.37, 1]]] },
    'Ρ': { w: 0.6, s: [[[0.02, 1], [0.02, 0]].concat(G.spline([[0.02, 0], [0.44, 0.02], [0.58, 0.22], [0.42, 0.42], [0.04, 0.46]], 5))] },
    'Τ': { w: 0.7, s: [[[0, 0.02], [0.7, 0.02]], [[0.35, 0.02], [0.35, 1]]] },
    'Θ': { w: 0.76, s: [G.ellipse(0.38, 0.5, 0.36, 0.48, 0, 20), [[0.18, 0.5], [0.58, 0.5]], [[0.38, 0.3], [0.38, 0.7]]] },
    'Μ': { w: 0.9, s: [[[0, 1], [0.06, 0], [0.45, 0.7], [0.84, 0], [0.9, 1]]] },
    ' ': { w: 0.5, s: [] },
  };
  // draw text; prog = 0..len letters revealed (fractional = letter being painted)
  function paintText(x, str, px, py, size, prog = 1e9, col = PAINT, wt = 0.135) {
    let cx = px;
    const chars = [...str];
    for (let i = 0; i < chars.length; i++) {
      const g = GLYPH[chars[i]];
      if (!g) continue;
      const k = M.clamp(prog - i);
      if (k > 0) {
        const n = g.s.length;
        g.s.forEach((st, j) => {
          const kk = M.clamp(k * n - j);
          if (kk <= 0) return;
          let pts = st.map(([a, b]) => [cx + a * size + Math.sin(b * 7 + i) * 0.6, py + b * size]);
          pts = G.partial(pts, kk);
          C.path(x, pts, false);
          x.strokeStyle = col;
          x.lineWidth = size * wt * (0.92 + 0.16 * PEL.hash(i, j, 3));
          x.lineCap = 'round';
          x.lineJoin = 'round';
          x.stroke();
        });
      }
      cx += (g.w + 0.42) * size;
    }
    return cx;
  }
  function textWidth(str, size) {
    return [...str].reduce((a, ch) => a + ((GLYPH[ch] || GLYPH[' ']).w + 0.42) * size, 0) - 0.42 * size;
  }
  // vertical inscription (letters rotated, reading downward)
  function paintVertical(x, str, px, py, size) {
    x.save();
    x.translate(px, py);
    x.rotate(Math.PI / 2);
    paintText(x, str, 0, -size / 2, size);
    x.restore();
  }

  // Athena Promachos striding left (static, painted once)
  function drawAthena(x, ax, gy) {
    const glz = S.glaze, red = S.red, wht = S.white;
    x.save();
    x.translate(ax, gy);
    // spear (behind)
    x.strokeStyle = BLACK;
    x.lineWidth = 5;
    C.path(x, [[150, -372], [-210, -520]], false); x.stroke();
    fillP(x, [[-210, -520], [-236, -536], [-246, -536], [-226, -518]], glz);
    // back hair + aegis behind shoulders
    fillP(x, G.spline([[2, -430], [36, -414], [46, -380], [50, -330], [34, -326], [24, -372], [10, -396]], 6, true), glz);
    for (let i = 0; i < 5; i++) inc(x, G.quad([12 + i * 6, -420 + i * 4], [34 + i * 3, -380], [36 + i * 2, -334], 8), 1.2);
    // skirt (peplos) — striding: front foot at −84, back foot at +78
    const skirt = G.spline([[-30, -262], [-36, -210], [-54, -140], [-74, -60], [-92, -12], [-60, -8], [-20, -12], [18, -10], [62, -10], [84, -12], [70, -60], [48, -140], [36, -214], [30, -262]], 6, true);
    fillP(x, skirt, glz);
    // central panel in added red with incised zigzag
    const panel = [[-8, -258], [12, -258], [6, -150], [-2, -60], [-6, -12], [-30, -12], [-24, -60], [-18, -150]];
    fillP(x, panel, red);
    inc(x, panel, 1.2, INC, true);
    const zz = [];
    for (let i = 0; i <= 18; i++) { const yy = -250 + i * 13.5; const k = (yy + 258) / 246; zz.push([M.lerp(2, -18, k) + (i % 2 ? 6 : -6), yy]); }
    inc(x, zz, 1.2);
    // hem in red with white dots
    const hem = G.spline([[-92, -12], [-60, -8], [-20, -12], [18, -10], [62, -10], [84, -12], [82, -26], [60, -24], [18, -26], [-20, -26], [-62, -22], [-88, -26]], 4, true);
    fillP(x, hem, red);
    x.fillStyle = WHITE;
    for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(-80 + i * 12, -18 + Math.sin(i) * 1.5, 1.7, 0, TAU); x.fill(); }
    // incised folds + crosses on the skirt
    for (const fx of [-50, -38, 30, 44, 56]) inc(x, G.quad([fx * 0.55, -240], [fx * 0.9, -130], [fx * 1.25, -32], 10), 1.3);
    x.fillStyle = INC;
    for (let i = 0; i < 16; i++) {
      const px = PEL.hash(i, 1, 9) * 90 + (i % 2 ? 20 : -80), py = -40 - PEL.hash(i, 2, 9) * 190;
      if (px > -36 && px < 16) continue;
      inc(x, [[px - 3, py], [px + 3, py]], 1.2); inc(x, [[px, py - 3], [px, py + 3]], 1.2);
    }
    // feet (added white)
    fillP(x, [[-92, -14], [-120, -6], [-122, 0], [-86, 0], [-80, -10]], wht);
    fillP(x, [[64, -12], [80, -16], [100, -4], [96, 0], [70, 0]], wht);
    // torso + aegis
    const torso = G.spline([[-30, -262], [-36, -330], [-22, -372], [16, -376], [36, -340], [30, -262]], 6, true);
    fillP(x, torso, glz);
    // raised spear arm (white flesh) — shoulder (14,−360) → elbow (54,−400) → hand (40,−430)
    fillP(x, G.tube(G.spline([[10, -360], [48, -392], [56, -404]], 6), (u) => 22 - 6 * u), wht);
    fillP(x, G.tube(G.spline([[56, -404], [52, -420], [38, -434]], 6), (u) => 15 - 3 * u), wht);
    fillP(x, G.circle(36, -434, 8, 10), wht);
    inc(x, G.quad([28, -430], [36, -440], [44, -432], 5), 1.0, BLACK);
    // neck + face (white) facing left
    fillP(x, G.tube([[-4, -372], [-10, -400]], 20), wht);
    const face = G.spline([[-2, -438], [-22, -428], [-34, -412], [-42, -402], [-34, -398], [-34, -390], [-28, -386], [-30, -378], [-20, -372], [-2, -380], [8, -404]], 6, true);
    fillP(x, face, wht);
    // eye (black on white: almond + dot), brow, mouth
    x.strokeStyle = BLACK;
    x.lineWidth = 1.6;
    C.path(x, G.ellipse(-24, -407, 6, 2.6, 0.05, 12), true); x.stroke();
    x.fillStyle = BLACK; x.beginPath(); x.arc(-25, -407, 1.8, 0, TAU); x.fill();
    C.path(x, G.quad([-31, -412], [-24, -416], [-16, -413], 6), false); x.stroke();
    C.path(x, [[-31, -390], [-26, -389]], false); x.stroke();
    // Attic helmet with tall crest
    const helm = G.spline([[-36, -420], [-30, -440], [-6, -456], [20, -452], [32, -432], [28, -404], [16, -396], [10, -412], [-4, -424], [-26, -424]], 6, true);
    fillP(x, helm, glz);
    inc(x, G.quad([-34, -422], [-10, -430], [10, -416], 8), 1.3);
    inc(x, G.quad([-24, -440], [0, -452], [24, -440], 8), 1.2);
    fillP(x, [[0, -454], [2, -470], [8, -470], [8, -452]], glz); // crest stilt
    const crest = G.spline([[-46, -478], [-16, -494], [30, -496], [66, -482], [84, -450], [86, -400], [72, -386], [70, -430], [50, -466], [10, -474], [-36, -470]], 6, true);
    fillP(x, crest, glz);
    fillP(x, G.tube(G.spline([[-38, -478], [10, -488], [56, -476], [76, -446]], 8), 7), red);
    for (let i = 0; i < 12; i++) { const a = i / 11; inc(x, [[M.lerp(-36, 70, a), -476 + Math.sin(a * 3) * 4 - 6], [M.lerp(-30, 78, a), -490 + Math.sin(a * 3) * 4]], 1.0); }
    // shield (frontal, on near arm): rim + device
    const sc = [-56, -300], sr = 104;
    fillP(x, G.circle(sc[0], sc[1], sr, 64), glz);
    inc(x, G.circle(sc[0], sc[1], sr - 13, 64), 1.6, INC, true);
    x.fillStyle = WHITE;
    for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; x.beginPath(); x.arc(sc[0] + Math.cos(a) * (sr - 6.5), sc[1] + Math.sin(a) * (sr - 6.5), 1.8, 0, TAU); x.fill(); }
    // device: leaping dolphin in added white
    const dol = G.spline([[-104, -300], [-90, -330], [-56, -342], [-22, -326], [-10, -300], [-20, -306], [-36, -320], [-62, -322], [-84, -308]], 6, true);
    fillP(x, dol, wht);
    fillP(x, [[-12, -302], [6, -292], [-2, -312]], wht);
    fillP(x, [[-60, -338], [-52, -356], [-46, -336]], wht);
    x.fillStyle = BLACK; x.beginPath(); x.arc(-92, -318, 2, 0, TAU); x.fill();
    x.restore();
  }

  // terma: finishing post with a victor's fillet tied on it
  function drawTerma(x, cx) {
    const glz = S.glaze;
    fillP(x, [[cx - 11, 0], [cx - 9, -300], [cx + 9, -300], [cx + 11, 0]], glz);
    fillP(x, [[cx - 18, 0], [cx - 18, -8], [cx + 18, -8], [cx + 18, 0]], glz);
    fillP(x, G.spline([[cx - 9, -300], [cx - 16, -310], [cx - 6, -322], [cx + 6, -322], [cx + 16, -310], [cx + 9, -300]], 5, true), glz);
    inc(x, [[cx - 3, -12], [cx - 2, -296]], 1.2);
    inc(x, [[cx + 4, -12], [cx + 3, -296]], 1.2);
    inc(x, [[cx - 12, -306], [cx + 12, -306]], 1.2);
  }

  // tripod (prize) near the judge
  function drawTripod(x, cx) {
    const glz = S.glaze;
    for (const dx of [-38, 0, 38]) {
      x.strokeStyle = BLACK;
      x.lineWidth = dx ? 6 : 5;
      C.path(x, [[cx + dx * 0.55, -118], [cx + dx * 1.1, -6]], false);
      x.stroke();
      fillP(x, G.ellipse(cx + dx * 1.12, -4, 7, 4, 0, 10), glz);
    }
    const bowl = G.spline([[cx - 40, -150], [cx - 36, -128], [cx - 18, -112], [cx + 18, -112], [cx + 36, -128], [cx + 40, -150]], 6, true);
    fillP(x, bowl, glz);
    fillP(x, [[cx - 44, -154], [cx + 44, -154], [cx + 40, -146], [cx - 40, -146]], glz);
    for (const dx of [-30, 30]) {
      x.strokeStyle = BLACK; x.lineWidth = 5;
      C.path(x, G.ellipse(cx + dx, -170, 11, 15, 0, 16), true); x.stroke();
    }
    inc(x, G.quad([cx - 34, -136], [cx, -122], [cx + 34, -136], 8), 1.3);
    fillP(x, G.tube([[cx - 38, -142], [cx + 38, -142]], 4), S.red);
    x.fillStyle = WHITE;
    for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(cx - 25 + i * 10, -128, 1.6, 0, TAU); x.fill(); }
  }

  // ------------------------------------------------------------- init ------
  function init() {
    S = {};
    const gT = glazeTile();
    const wx0 = C.make(4, 4).getContext('2d');
    S.glaze = wx0.createPattern(gT, 'repeat');
    S.red = wx0.createPattern(addedTile([128, 38, 32], 13), 'repeat');
    S.white = wx0.createPattern(addedTile([234, 224, 202], 29), 'repeat');
    S.grain = grainTile(256, 5, 26, [128, 128, 128, 255]);

    // ---------- world strip: clay ground + bands + static figures --------
    const world = C.make(CIRC, SH), wx = world.getContext('2d');
    wx.fillStyle = CLAY;
    wx.fillRect(0, 0, CIRC, SH);
    // large firing variations (periodic)
    const nz = periodicNoiseCanvas(354, 44, 0.045, 0.09, 4, 21);
    wx.save();
    wx.globalCompositeOperation = 'soft-light';
    wx.globalAlpha = 0.32;
    wx.drawImage(nz, 0, 0, CIRC, SH);
    wx.restore();
    // fine grain
    wx.save();
    wx.globalCompositeOperation = 'overlay';
    wx.globalAlpha = 0.16;
    wx.fillStyle = wx.createPattern(S.grain, 'repeat');
    wx.fillRect(0, 0, CIRC, SH);
    wx.restore();
    // potter's-wheel striations
    const rr = PEL.rng(77);
    for (let i = 0; i < 140; i++) {
      const y = rr() * SH;
      wx.fillStyle = rr() < 0.5 ? `rgba(255,220,180,${rr.range(0.015, 0.045)})` : `rgba(90,30,10,${rr.range(0.015, 0.04)})`;
      wx.fillRect(0, y, CIRC, rr.range(0.6, 2.2));
    }
    // inclusions
    for (let i = 0; i < 2600; i++) {
      wx.fillStyle = rr() < 0.7 ? `rgba(70,25,8,${rr.range(0.15, 0.4)})` : `rgba(250,225,190,${rr.range(0.2, 0.45)})`;
      wx.fillRect(rr() * CIRC, rr() * SH, rr.range(0.6, 1.8), rr.range(0.6, 1.5));
    }
    // clean clay copy (for knock-out halos and reserved bands)
    S.clay = C.make(CIRC, SH);
    S.clay.getContext('2d').drawImage(world, 0, 0);
    // bands
    wx.fillStyle = S.glaze;
    wx.fillRect(0, 0, CIRC, 6); // shoulder black
    wx.fillRect(0, 45, CIRC, 5);
    wx.fillRect(0, GROUND + 1, CIRC, 7); // ground line
    wx.fillRect(0, 608, CIRC, 6);
    wx.fillRect(0, 622, CIRC, SH - 622);
    // meander with saltire squares (140 units around)
    const nU = 140, uw = CIRC / nU, gx = uw / 5, my0 = 10, gy = 7.6;
    wx.strokeStyle = S.glaze;
    wx.lineWidth = 3.7;
    wx.lineJoin = 'miter';
    wx.lineCap = 'square';
    for (let i = 0; i < nU; i++) {
      const x0 = i * uw;
      const P = (a, b) => [x0 + a * gx, my0 + b * gy];
      if (i % 4 === 3) {
        C.path(wx, [P(0.5, 0.25), P(4.5, 0.25), P(4.5, 3.75), P(0.5, 3.75)], true); wx.stroke();
        C.path(wx, [P(0.5, 0.25), P(4.5, 3.75)], false); wx.stroke();
        C.path(wx, [P(4.5, 0.25), P(0.5, 3.75)], false); wx.stroke();
        wx.fillStyle = S.glaze;
        for (const [a, b] of [[2.5, 0.9], [2.5, 3.1], [1.1, 2], [3.9, 2]]) { wx.beginPath(); wx.arc(P(a, b)[0], P(a, b)[1], 2.2, 0, TAU); wx.fill(); }
      } else {
        C.path(wx, [P(0, 4.1), P(0, -0.1), P(4, -0.1), P(4, 2.8), P(1.5, 2.8), P(1.5, 1.3), P(2.7, 1.3)], false);
        wx.stroke();
        C.path(wx, [P(0, 4.1), P(5, 4.1)], false); wx.stroke();
      }
    }
    // static figures. world x = u mod CIRC, ground row = GROUND
    const wrapX = (u) => ((u % CIRC) + CIRC) % CIRC;
    wx.save();
    wx.translate(0, GROUND + 1);
    const ax = wrapX(U_ATHENA);
    drawColumn(wx, ax - 262, 400, true, false);
    drawColumn(wx, ax + 250, 400, true, true);
    drawAthena(wx, ax, 0);
    paintVertical(wx, 'ΤΟΝ ΑΘΕΝΕΘΕΝ ΑΘΛΟΝ', ax - 300, -436, 21);
    drawTerma(wx, U_POST);
    drawTripod(wx, U_JUDGE + 250);
    wx.restore();
    S.world = world;

    // ---------- wear overlay (world-locked; above the figures) ----------
    const wear = C.make(CIRC, SH), ex = wear.getContext('2d');
    const rw = PEL.rng(303);
    for (let i = 0; i < 260; i++) { // fine scratches
      const x = rw() * CIRC, y = rw() * SH, a = rw.range(-0.5, 0.5) + (rw() < 0.5 ? 0 : Math.PI), l = rw.range(8, 70);
      ex.strokeStyle = `rgba(225,165,120,${rw.range(0.08, 0.28)})`;
      ex.lineWidth = rw.range(0.5, 1.1);
      C.path(ex, [[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l * 0.4]], false);
      ex.stroke();
    }
    for (let i = 0; i < 90; i++) { // chips
      const x = rw() * CIRC, y = rw() * SH, r = rw.range(0.8, 3.2);
      ex.fillStyle = `rgba(196,112,66,${rw.range(0.5, 0.85)})`;
      C.path(ex, G.wobble(G.circle(x, y, r, 8), r * 0.4, i, 0.5), true);
      ex.fill();
    }
    for (let i = 0; i < 26; i++) { // abrasion clouds
      const x = rw() * CIRC, y = rw() * SH, r = rw.range(20, 70);
      const g = ex.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(160,90,55,0.16)');
      g.addColorStop(1, 'rgba(160,90,55,0)');
      ex.fillStyle = g;
      ex.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // two mended fractures
    for (const [u0, y0, len, seed] of [[3060, 60, 640, 1], [4980, 380, 520, 2], [560, 520, 300, 3]]) {
      const pts = [];
      const rc = PEL.rng(900 + seed);
      let x = u0, y = y0;
      for (let i = 0; i < 40; i++) {
        pts.push([x, y]);
        x += rc.range(-6, 20);
        y += len / 40 + rc.range(-6, 6);
      }
      ex.strokeStyle = 'rgba(214,170,128,0.55)';
      ex.lineWidth = 3;
      C.path(ex, pts, false); ex.stroke();
      ex.strokeStyle = 'rgba(40,18,8,0.45)';
      ex.lineWidth = 0.9;
      C.path(ex, pts.map(([a, b]) => [a - 1.6, b]), false); ex.stroke();
    }
    S.wear = wear;
    wx.drawImage(wear, 0, 0); // baked under the moving figures (perf)

    // ---------- backdrop (museum) ----------
    const bg = C.make(W, H), bx = bg.getContext('2d');
    const lg = bx.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, '#1b1816');
    lg.addColorStop(1, '#0a0908');
    bx.fillStyle = lg;
    bx.fillRect(0, 0, W, H);
    const sp = bx.createRadialGradient(960, 60, 50, 960, 160, 1100);
    sp.addColorStop(0, 'rgba(120,100,78,0.55)');
    sp.addColorStop(0.45, 'rgba(70,58,46,0.25)');
    sp.addColorStop(1, 'rgba(0,0,0,0)');
    bx.fillStyle = sp;
    bx.fillRect(0, 0, W, H);
    bx.save();
    bx.globalCompositeOperation = 'overlay';
    bx.globalAlpha = 0.12;
    bx.fillStyle = bx.createPattern(S.grain, 'repeat');
    bx.fillRect(0, 0, W, H);
    bx.restore();
    const sil = silhouette();
    S.silPath = new Path2D();
    sil.forEach(([a, b], i) => (i ? S.silPath.lineTo(a, b) : S.silPath.moveTo(a, b)));
    S.silPath.closePath();
    bx.save();
    bx.filter = 'blur(38px)';
    bx.translate(70, 16);
    bx.fillStyle = 'rgba(0,0,0,0.7)';
    bx.fill(S.silPath);
    bx.restore();
    S.bg = bg;

    // ---------- static vase body (glaze + reserved bands) ----------
    const body = C.make(W, H), vx = body.getContext('2d');
    vx.fillStyle = S.glaze;
    vx.fill(S.silPath);
    const clayCv = C.make(512, 512), cx2 = clayCv.getContext('2d');
    cx2.drawImage(S.clay, 200, 80, 512, 512, 0, 0, 512, 512);
    const clayPat = vx.createPattern(clayCv, 'repeat');
    vx.save();
    vx.clip(S.silPath);
    for (const [a, b] of [[-30, 84], [88, 92], [116, 196], [958, 1260]]) fillP(vx, bandPoly(a, b, 90), clayPat);
    vx.restore();
    S.body = body;

    // ---------- lighting overlays (per pixel, once) ----------
    const shade = C.make(W, H), spec = C.make(W, H);
    const shx = shade.getContext('2d'), spx = spec.getContext('2d');
    const si = shx.createImageData(W, H), pi = spx.createImageData(W, H);
    const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
    const L1 = nrm([-0.75, -0.55, 0.6]), L2 = nrm([0.8, -0.25, 0.45]);
    const Hh1 = nrm([L1[0], 0, L1[2] + 1]), Hh2 = nrm([L2[0], 0, L2[2] + 1]);
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        let yc = EYE + (y - EYE) / kz(0), inside = true, ct = 0, st = 0;
        for (let it = 0; it < 3; it++) {
          const r = R(yc), rel = (x - CX) / r;
          if (Math.abs(rel) >= 1) { inside = false; break; }
          st = rel; ct = Math.sqrt(1 - rel * rel);
          yc = EYE + (y - EYE) / kz(r * ct);
        }
        if (!inside) continue;
        const rp = dR(yc);
        const n = nrm([st, -rp, ct]);
        const d1 = Math.max(0, n[0] * L1[0] + n[1] * L1[1] + n[2] * L1[2]);
        const d2 = Math.max(0, n[0] * L2[0] + n[1] * L2[1] + n[2] * L2[2]);
        const lit = (0.3 + 0.78 * d1 + 0.22 * d2) * (1 - 0.3 * M.smooth(560, 1120, y));
        const k = (y * W + x) * 4;
        si.data[k + 3] = Math.round(M.clamp(1 - lit / 0.86, 0, 0.92) * 255);
        const hn = nrm([n[0], 0, n[2]]);
        const h1 = Math.max(0, hn[0] * Hh1[0] + hn[2] * Hh1[2]);
        const h2 = Math.max(0, hn[0] * Hh2[0] + hn[2] * Hh2[2]);
        const vert = Math.exp(-Math.pow(n[1] + 0.12, 2) / 0.05) * 0.6 + 0.4;
        const s = Math.pow(h1, 220) * 0.5 * vert + Math.pow(h1, 22) * 0.07 + Math.pow(h2, 160) * 0.16 * vert + Math.pow(Math.max(0, n[0] * L1[0] + n[1] * L1[1] + n[2] * L1[2]), 40) * 0.25;
        pi.data[k] = 255; pi.data[k + 1] = 244; pi.data[k + 2] = 226;
        pi.data[k + 3] = Math.round(M.clamp(s) * 255);
      }
    }
    shx.putImageData(si, 0, 0);
    spx.putImageData(pi, 0, 0);
    shx.save();
    shx.globalCompositeOperation = 'source-over';
    C.vignette(shx, 0.4, '0,0,0', 0.55);
    shx.restore();
    S.shade = shade;
    S.spec = spec;
    // base = museum + static vase body; edge patches restore the background
    // where the (unclipped) frieze strip overshoots the silhouette
    const base = C.make(W, H), bsx = base.getContext('2d');
    bsx.drawImage(bg, 0, 0);
    bsx.drawImage(body, 0, 0);
    S.base = base;
    S.edges = [[0, 200, 190, 800], [W - 190, 200, 190, 800]].map(([ex, ey, ew, eh]) => {
      const c = C.make(ew, eh), q = c.getContext('2d');
      q.drawImage(bg, ex, ey, ew, eh, 0, 0, ew, eh);
      q.globalCompositeOperation = 'destination-out';
      q.translate(-ex, -ey);
      q.fill(S.silPath);
      return { c, ex, ey };
    });

    // ---------- per-frame scratch canvases ----------
    S.strip = C.make(SW, SH);
    S.sx = S.strip.getContext('2d');
  }

  // ===================================================== moving figures =====
  // All moving figures are painted into the strip each frame. ctxF = strip ctx.
  // FIG.u0 = world u at strip x 0 (set per frame) so textures stay on the vase.
  const FIG = { u0: 0 };
  function lock(p, ox, oy) {
    const m = new DOMMatrix([1, 0, 0, 1, ox, oy]);
    p.setTransform(m);
    return p;
  }
  // set texture patterns so they are world-locked, given the current translate
  function lockAll(tx, ty) {
    const wu = ((FIG.u0 % CIRC) + CIRC) % CIRC;
    lock(S.glaze, -tx - wu, -ty);
    lock(S.red, -tx - wu, -ty);
    lock(S.white, -tx - wu, -ty);
    lock(S.clayPat, -tx - wu, -ty);
  }
  const dirv = (a) => [Math.sin(a), Math.cos(a)]; // 0 = down, + = forward
  const add = (p, v, l) => [p[0] + v[0] * l, p[1] + v[1] * l];
  // knock-out halo: clean clay ring around a shape (= incised contour where it
  // overlaps another black figure; invisible on the clay ground)
  function halo(x, pts, w, closed = true) {
    C.path(x, pts, closed);
    x.strokeStyle = S.clayPat;
    x.lineWidth = w;
    x.lineJoin = 'round';
    x.lineCap = 'round';
    x.stroke();
  }

  // ---------------------------------------------------------- the head -----
  // profile head facing right, origin = head centre. opts: beard colour, hair,
  // fillet colour, mouth, eye look, old (white beard)
  function drawHead(x, h) {
    const beardCol = h.beard === 'white' ? S.white : h.beard === RED ? S.red : S.glaze;
    const hair = G.spline([[-6, -26], [-24, -18], [-30, 4], [-28, 30], [-36, 52], [-22, 50], [-12, 30], [-6, 12]], 6, true);
    const skull = G.spline([[-6, -26], [12, -24], [22, -12], [24, -4], [32, 4], [25, 8], [26, 13], [20, 16], [8, 18], [-10, 14], [-18, -2], [-16, -18]], 6, true);
    const beard = G.spline([[-6, 6], [8, 16], [22, 16], [24, 24], [30, 44], [12, 36], [-4, 26], [-12, 14]], 6, true);
    halo(x, skull, 4);
    halo(x, hair, 4);
    fillP(x, hair, S.glaze);
    fillP(x, skull, S.glaze);
    if (h.beard === 'white' || h.beard === RED) { fillP(x, beard, S.glaze); }
    fillP(x, beard, beardCol);
    // incisions
    inc(x, G.spline([[10, -22], [2, -10], [0, 2], [-4, 10], [-10, 14]], 5), 1.4); // hairline
    inc(x, G.spline([[-6, -2], [-10, 2], [-8, 8], [-3, 6]], 4), 1.3); // ear
    for (let i = 0; i < 4; i++) inc(x, G.spline([[-14 - i * 3, -10], [-20 - i * 3, 10], [-18 - i * 3, 26], [-26 - i * 2, 44]], 5), 1.1);
    for (let i = 0; i < 3; i++) inc(x, G.quad([4 + i * 5, 18], [10 + i * 5, 28], [16 + i * 6, 38], 6), 1.0, h.beard === BLACK ? INC : BLACK);
    inc(x, [[18, 13], [24, 12]], 1.2, h.beard === BLACK ? INC : BLACK); // mouth
    // eye: incised almond + black pupil
    const ex = 12, ey = -6;
    if (h.eye === 'closed') inc(x, G.quad([ex - 6, ey], [ex, ey + 3], [ex + 6, ey], 6), 1.4);
    else {
      inc(x, G.ellipse(ex, ey, 6.5, 3, -0.05, 14), 1.4, INC, true);
      x.fillStyle = BLACK;
      x.beginPath();
      x.arc(ex + 1 + (h.look || 0) * 1.5, ey + (h.lookY || 0) * 1.2, 2.1, 0, TAU);
      x.fill();
    }
    inc(x, G.quad([ex - 7, ey - 6], [ex, ey - 9], [ex + 8, ey - 6], 6), 1.2); // brow
    // fillet
    const fil = G.tube(G.spline([[17, -18], [4, -25], [-12, -22], [-22, -14]], 6), 5);
    fillP(x, fil, h.fillet === 'white' ? S.white : S.red);
  }

  // ---------------------------------------------------------- the athlete --
  const POSES = {
    stand: { hipH: 204, lean: 0.03, th: [0.06, -0.05], kn: [0.08, 0.05], up: [0.12, -0.12], el: [0.28, 0.2], tilt: 0 },
    knees: { hipH: 176, lean: 0.85, th: [0.62, 0.42], kn: [0.82, 0.62], up: [1.15, 0.95], el: [-0.05, 0.05], tilt: -0.4 },
    hips: { hipH: 202, lean: 0.12, th: [0.1, -0.1], kn: [0.1, 0.06], up: [-0.55, 0.45], el: [1.9, 1.5], tilt: 0.05 },
    arms: { hipH: 202, lean: -0.08, th: [0.12, -0.12], kn: [0.08, 0.06], up: [2.55, 2.25], el: [0.45, 0.6], tilt: -0.25 },
    point: { hipH: 200, lean: 0.14, th: [0.22, -0.12], kn: [0.12, 0.06], up: [1.45, -0.35], el: [0.06, 0.8], tilt: 0.25 },
  };
  function runPose(ph) {
    const s = Math.sin(ph);
    const kn = (p) => { let d = ((p - 5.25) % TAU + TAU) % TAU; if (d > Math.PI) d -= TAU; return 0.3 + 1.6 * Math.pow(Math.max(0, Math.cos(d * 0.55)), 3); };
    return {
      hipH: 190 + 6 * Math.cos(2 * ph), lean: 0.2 + 0.03 * Math.sin(2 * ph),
      th: [0.32 + 0.92 * s, 0.32 - 0.92 * s], kn: [kn(ph), kn(ph + Math.PI)],
      up: [-0.25 - 0.85 * s, 0.35 + 0.85 * s], el: [1.75 + 0.35 * s, 1.75 - 0.35 * s], tilt: -0.05,
    };
  }
  function mixPose(a, b, k) {
    const o = {};
    for (const key in a) o[key] = Array.isArray(a[key]) ? a[key].map((v, i) => v + (b[key][i] - v) * k) : a[key] + (b[key] - a[key]) * k;
    return o;
  }
  // draws a nude bearded athlete facing right, feet on y=0
  function drawAthlete(x, P, h) {
    const hip = [0, -P.hipH];
    const lean = P.lean;
    const up = [Math.sin(lean), -Math.cos(lean)];
    const neck = add(hip, up, 128);
    const tr = (p) => { const c = Math.cos(lean), s = Math.sin(lean); return [hip[0] + p[0] * c - p[1] * s, hip[1] + p[0] * s + p[1] * c]; };
    // legs (FK)
    const legs = [0, 1].map((i) => {
      const hp = add(hip, [1, 0], i ? -7 : 7);
      const knee = add(hp, dirv(P.th[i]), 98);
      const sa = P.th[i] - P.kn[i];
      const ank = add(knee, dirv(sa), 96);
      const fa = sa + (P.kn[i] > 0.9 ? 1.15 : 1.5);
      const toe = add(ank, dirv(fa), 40);
      return { hp, knee, ank, toe, sa, fa };
    });
    // keep the lowest foot on the ground
    let low = -1e9;
    for (const L of legs) low = Math.max(low, L.ank[1] + 5, L.toe[1] + 2);
    const dy = -low;
    x.save();
    x.translate(0, dy);
    const shN = tr([30, -124]), shF = tr([-30, -124]);
    const arms = [0, 1].map((i) => {
      const sh = i ? shF : shN;
      const el = add(sh, dirv(P.up[i]), 74);
      const hd = add(el, dirv(P.up[i] + P.el[i]), 64);
      return { sh, el, hd };
    });
    const limb = (a, b, w0, w1, bulge, bpos = 0.35) => G.tube(G.spline([a, M.mix2(a, b, 0.5), b], 6), (u) => M.lerp(w0, w1, u) + bulge * Math.exp(-Math.pow(u - bpos, 2) / 0.04));
    const drawLeg = (L, far) => {
      const th = limb(L.hp, L.knee, 46, 24, 4, 0.3);
      const sh = limb(L.knee, L.ank, 22, 11, 10, 0.28);
      const ft = G.spline([add(L.ank, dirv(L.fa), -9), add(add(L.ank, dirv(L.fa + 1.57), -6), dirv(L.fa), 6), L.toe, add(L.toe, dirv(L.fa + 1.57), 5), add(L.ank, dirv(L.fa + 1.57), 6)], 4, true);
      for (const p of [th, sh, ft]) halo(x, p, 4);
      fillP(x, sh, S.glaze); fillP(x, ft, S.glaze); fillP(x, th, S.glaze);
      fillP(x, G.circle(L.knee[0], L.knee[1], 12, 12), S.glaze);
      // incisions: knee cap, calf, ankle
      const kd = dirv(L.sa), kp = [-kd[1], kd[0]];
      inc(x, G.quad(add(L.knee, kp, 7), add(add(L.knee, kd, 9), kp, 11), add(add(L.knee, kd, 14), kp, 3), 6), 1.3);
      inc(x, G.quad(add(add(L.knee, kd, -6), kp, 9), add(L.knee, kp, 13), add(add(L.knee, kd, 6), kp, 10), 6), 1.2);
      inc(x, G.quad(add(add(L.knee, kd, 22), kp, -6), add(add(L.knee, kd, 40), kp, -12), add(add(L.knee, kd, 62), kp, -4), 6), 1.2);
      inc(x, [add(add(L.ank, kd, -4), kp, 4), add(add(L.ank, kd, 3), kp, 5)], 1.1);
      void far;
    };
    const drawArm = (A) => {
      const ua = limb(A.sh, A.el, 24, 15, 5, 0.4);
      const fa = limb(A.el, A.hd, 16, 10, 2, 0.3);
      for (const p of [ua, fa]) halo(x, p, 4);
      fillP(x, ua, S.glaze); fillP(x, fa, S.glaze);
      fillP(x, G.circle(A.hd[0], A.hd[1], 9, 10), S.glaze);
      fillP(x, G.circle(A.el[0], A.el[1], 8, 10), S.glaze);
      const d = [A.el[0] - A.sh[0], A.el[1] - A.sh[1]], l = Math.hypot(d[0], d[1]), n = [-d[1] / l, d[0] / l];
      inc(x, G.quad(add(add(A.sh, d, 0.2 / 1), n, 0), add(add(A.sh, [d[0] * 0.45, d[1] * 0.45], 1), n, 6), add(A.el, n, 4), 6), 1.1);
    };
    // far limbs first
    drawArm(arms[1]);
    drawLeg(legs[1], true);
    // torso (frontal chest, wasp waist)
    const torsoL = [[-20, 10], [-34, -10], [-26, -48], [-17, -74], [-26, -100], [-40, -122], [-30, -134], [-8, -136], [8, -136], [30, -134], [42, -122], [33, -100], [27, -88], [17, -70], [21, -40], [19, -6], [0, 10]];
    const torso = G.spline(torsoL.map(tr), 4, true);
    halo(x, torso, 4);
    fillP(x, torso, S.glaze);
    const neckT = G.tube([tr([0, -128]), tr([3, -150])], 22);
    fillP(x, neckT, S.glaze);
    // torso incisions: pecs, linea alba, tripartite abdomen, inguinal line, collar
    const I = (pts, w = 1.3) => inc(x, G.spline(pts.map(tr), 5), w);
    I([[-24, -118], [-10, -112], [2, -98], [10, -96]]);
    I([[28, -118], [16, -112], [10, -100], [12, -92]]);
    I([[-30, -104], [-20, -96], [-6, -92]]);
    I([[0, -92], [2, -60], [2, -26]]);
    I([[-14, -74], [0, -70], [14, -74]], 1.2);
    I([[-14, -56], [1, -52], [16, -56]], 1.2);
    I([[-16, -36], [1, -32], [17, -36]], 1.2);
    I([[-24, -24], [-10, -8], [0, 4]]);
    I([[20, -24], [10, -8], [2, 4]]);
    I([[-18, -126], [0, -122], [18, -126]], 1.2);
    // head
    const hc = tr([8, -168]);
    x.save();
    x.translate(hc[0], hc[1]);
    x.rotate(lean * 0.6 + (P.tilt || 0));
    drawHead(x, h);
    x.restore();
    drawLeg(legs[0], false);
    drawArm(arms[0]);
    x.restore();
    return { hand: [arms[0].hd[0], arms[0].hd[1] + dy], head: [hc[0], hc[1] + dy] };
  }

  // ---------------------------------------------------------- the judge ----
  // robed Hellanodikes facing right (mirrored by caller). Returns hand pos.
  function ik2(a, b, L1, L2, down = true) {
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const d = M.clamp(Math.hypot(dx, dy), Math.abs(L1 - L2) + 1, L1 + L2 - 0.5);
    const ang = Math.atan2(dy, dx);
    const bb = Math.acos(M.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const k1 = [a[0] + Math.cos(ang - bb) * L1, a[1] + Math.sin(ang - bb) * L1];
    const k2 = [a[0] + Math.cos(ang + bb) * L1, a[1] + Math.sin(ang + bb) * L1];
    const el = (k1[1] > k2[1]) === down ? k1 : k2;
    const hd = [el[0] + Math.cos(Math.atan2(b[1] - el[1], b[0] - el[0])) * L2, el[1] + Math.sin(Math.atan2(b[1] - el[1], b[0] - el[0])) * L2];
    return { el, hd };
  }
  function drawJudge(x, J) {
    const lean = J.lean || 0;
    const hip = [0, -190];
    const tr = (p) => { const c = Math.cos(lean), s = Math.sin(lean); return [hip[0] + (p[0] - hip[0]) * c - (p[1] - hip[1]) * s, hip[1] + (p[0] - hip[0]) * s + (p[1] - hip[1]) * c]; };
    // feet
    const fts = [G.spline([[16, -12], [44, -8], [50, -2], [12, 0]], 4, true), G.spline([[-30, -12], [-4, -8], [2, -2], [-34, 0]], 4, true)];
    for (const f of fts) { halo(x, f, 4); fillP(x, f, S.glaze); }
    // robe: lower part hangs vertically, upper part leans
    const robe = [[-50, -14], [-46, -110], [-40, -190]].concat([[-44, -260], [-46, -300], [-30, -322], [10, -326], [36, -306], [38, -250], [40, -190]].map(tr)).concat([[44, -110], [54, -14], [20, -18], [-10, -12]]);
    const robeP = G.spline(robe, 5, true);
    halo(x, robeP, 4);
    fillP(x, robeP, S.glaze);
    // purple himation over it with black border
    const him = [[-46, -40], [-42, -120], [-38, -190]].concat([[-40, -260], [-40, -296], [-24, -316], [14, -318], [28, -296], [24, -250], [30, -190]].map(tr)).concat([[34, -120], [40, -46], [10, -56], [-20, -44]]);
    const himP = G.spline(him, 5, true);
    fillP(x, himP, S.red);
    // zigzag front edge (stacked folds) in black + white dots along border
    const zig = [];
    for (let i = 0; i <= 12; i++) { const yy = -250 + i * 17; const p = yy < -190 ? tr([28 + (i % 2 ? 10 : 0), yy]) : [30 + (i % 2 ? 10 : 0) + (yy + 190) * -0.02, yy]; zig.push(p); }
    x.strokeStyle = S.glaze; x.lineWidth = 6; x.lineJoin = 'miter';
    C.path(x, zig, false); x.stroke();
    // folds (incised through the red)
    for (let i = 0; i < 6; i++) {
      const fx = -34 + i * 11;
      inc(x, G.spline([tr([fx * 0.8, -300 + i * 4]), tr([fx * 0.9 + 4, -220]), [fx + 2, -150], [fx * 1.05 + 4, -60]], 6), 1.2);
    }
    inc(x, G.spline([tr([-30, -300]), tr([0, -262]), tr([26, -236])], 6), 1.3);
    inc(x, himP, 1.3, INC, true);
    x.fillStyle = WHITE;
    for (let i = 0; i < 12; i++) { const p = [M.lerp(-42, 36, i / 11), -50 + Math.sin(i * 1.3) * 3]; x.beginPath(); x.arc(p[0], p[1], 1.7, 0, TAU); x.fill(); }
    for (let i = 0; i < 4; i++) { // dot-rosettes on the cloak
      const p = i < 2 ? tr([-20 + i * 26, -270]) : [-24 + (i - 2) * 30, -150];
      for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(p[0] + Math.cos(k * 1.26) * 4, p[1] + Math.sin(k * 1.26) * 4, 1.4, 0, TAU); x.fill(); }
    }
    // head
    const hc = tr([22, -352]);
    x.save();
    x.translate(hc[0], hc[1]);
    x.rotate(lean * 0.5 + (J.tilt || 0));
    drawHead(x, { beard: 'white', fillet: 'white', eye: J.eye, look: J.look, lookY: J.lookY });
    x.restore();
    fillP(x, G.tube([tr([18, -322]), tr([20, -334])], 22), S.glaze);
    // near arm to the hand target
    const sh = tr([22, -300]);
    const { el, hd } = ik2(sh, J.hand, 76, 70, true);
    const ua = G.tube(G.spline([sh, M.mix2(sh, el, 0.5), el], 5), (u) => 26 - 8 * u);
    const fa = G.tube([el, hd], (u) => 17 - 6 * u);
    halo(x, ua, 4); halo(x, fa, 4);
    fillP(x, ua, S.red);
    inc(x, ua, 1.2, INC, true);
    fillP(x, fa, S.glaze);
    fillP(x, G.circle(hd[0], hd[1], 9, 10), S.glaze);
    // rod (rhabdos) through the hand, forked tip
    if (J.rod) {
      const tip = J.rod, d = [tip[0] - hd[0], tip[1] - hd[1]], l = Math.hypot(d[0], d[1]) || 1, u = [d[0] / l, d[1] / l];
      const butt = add(hd, u, -Math.max(40, 420 - l));
      const fk = add(tip, u, -24);
      halo(x, [butt, fk], 9, false);
      x.strokeStyle = S.glaze; x.lineCap = 'round'; x.lineWidth = 5;
      C.path(x, [butt, fk], false); x.stroke();
      const n = [-u[1], u[0]];
      x.lineWidth = 3.6;
      C.path(x, [fk, add(add(fk, u, 24), n, 9)], false); x.stroke();
      C.path(x, [fk, add(add(fk, u, 24), n, -9)], false); x.stroke();
      fillP(x, G.circle(hd[0], hd[1], 9, 10), S.glaze); // fingers over the rod
      inc(x, [add(hd, n, -5), add(hd, n, 5)], 1.1);
    }
    return { hand: hd, head: hc };
  }

  // -------------------------------------------------------- the wreath -----
  // olive wreath in added red + white; mode 'head' (arc over a head) or 'ring'
  function drawWreath(x, cx, cy, rot, mode, flutter) {
    x.save();
    x.translate(cx, cy);
    x.rotate(rot);
    const N = mode === 'head' ? 11 : 14;
    const leaves = [];
    for (let i = 0; i < N; i++) {
      let a, px, py;
      if (mode === 'head') { a = Math.PI * 1.02 + (i / (N - 1)) * Math.PI * 0.96; px = Math.cos(a) * 37; py = Math.sin(a) * 31; }
      else { a = (i / N) * TAU; px = Math.cos(a) * 21; py = Math.sin(a) * 27; }
      leaves.push([px, py, a + 1.2 + (i % 2 ? 0.5 : -0.3)]);
    }
    // ribbons (taenia) trailing behind
    const fl = flutter || 0;
    for (let k = 0; k < 2; k++) {
      const base = mode === 'head' ? [-34, -6] : [0, 26];
      const pts = [];
      for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([base[0] - u * 34 - k * 6, base[1] + u * (18 + k * 10) + Math.sin(u * 5 + fl + k) * 4 * u]); }
      fillP(x, G.tube(pts, (u) => 5.5 - 2 * u), S.glaze);
      fillP(x, G.tube(pts, (u) => 3.4 - 1.4 * u), S.red);
    }
    for (const [px, py, a] of leaves) fillP(x, G.ellipse(px, py, 11.5, 5.6, a, 10), S.glaze);
    leaves.forEach(([px, py, a], i) => fillP(x, G.ellipse(px, py, 9.5, 3.8, a, 10), i % 2 ? S.white : S.red));
    x.fillStyle = WHITE;
    leaves.forEach(([px, py], i) => { if (i % 3 === 1) { x.beginPath(); x.arc(px * 1.12, py * 1.12, 2.2, 0, TAU); x.fill(); } });
    x.restore();
  }

  // ------------------------------------------------- black-figure pelican --
  const PEL_SKIP = new Set(['bodyShade', 'glint', 'eyeWhite', 'pupil', 'lid', 'eyeLine', 'featherLine', 'beakLine', 'pouchLine', 'fish', 'leaf']);
  const LW = { tire: 12.5, rim: 3.5, spoke: 2.3, frame: 10, chain: 2.2, chainring: 4, crank: 7.5, crankFar: 6.5, bar: 6.5, saddle: 6 };
  function drawBFPelican(x, o) {
    const { parts, info } = PEL.pelican.parts(o);
    x.lineJoin = 'round';
    x.lineCap = 'round';
    // 1. knock-out halo (clipped above the ground line)
    x.save();
    x.beginPath();
    x.rect(-400, -700, 1000, 699.5);
    x.clip();
    for (const p of parts) {
      if (PEL_SKIP.has(p.role) || p.role === 'spoke') continue;
      C.path(x, p.pts, p.fill || !!p.closed);
      x.strokeStyle = S.clayPat;
      x.lineWidth = p.fill ? 5 : (LW[p.role] || p.w) + 5;
      x.stroke();
    }
    x.restore();
    // 2. black slip (+ added red on pouch, crest, saddle, bell)
    const byRole = {};
    for (const p of parts) (byRole[p.role] = byRole[p.role] || []).push(p);
    for (const p of parts) {
      if (PEL_SKIP.has(p.role)) continue;
      const col = p.role === 'pouch' || p.role === 'crest' || p.role === 'bell' ? S.red : p.role === 'saddle' && p.fill ? S.red : S.glaze;
      if (p.role === 'pouch' || p.role === 'crest' || (p.role === 'saddle' && p.fill)) fillP(x, p.pts, S.glaze); // red sits on black
      if (p.fill) {
        if (p.role === 'pouch' || p.role === 'crest') {
          C.path(x, p.pts, true);
          x.save(); x.clip();
          // added red leaves a hair-thin black border (painted inside the contour)
          x.fillStyle = S.glaze; x.fill();
          x.restore();
          const sh = G.transform(p.pts, 0, 0, 1);
          C.path(x, sh, true);
          x.strokeStyle = S.glaze;
          x.fillStyle = col;
          x.fill();
          x.lineWidth = 2.5;
          x.stroke();
        } else fillP(x, p.pts, col);
      } else {
        C.path(x, p.pts, !!p.closed);
        x.strokeStyle = col;
        x.lineWidth = LW[p.role] || p.w;
        x.stroke();
      }
      // wing covert band in added red, right after the folded wing is painted
      if (p.role === 'wing' && p === byRole.wing[0] && byRole.featherLine) {
        const fl = byRole.featherLine[0].pts;
        x.save();
        C.path(x, p.pts, true);
        x.clip();
        C.path(x, fl.map(([a, b]) => [a + 2, b - 7]), false);
        x.strokeStyle = S.red;
        x.lineWidth = 10;
        x.stroke();
        x.restore();
      }
    }
    // 3. incisions
    const I = (pts, w = 1.6, closed = false) => inc(x, pts, w, INC, closed);
    // tyres: groove between tyre and rim; hubs: ring + white dot
    for (const p of byRole.tire || []) I(p.pts.map(([a, b], i, arr) => { const c = G.bounds(arr); const cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2; return [cx + (a - cx) * 0.92, cy + (b - cy) * 0.92]; }), 1.3, true);
    for (const p of byRole.hub || []) {
      const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, r = b.w / 2;
      if (r > 6) I(G.circle(cx, cy, r * 0.6, 12), 1.1, true);
      x.fillStyle = WHITE; x.beginPath(); x.arc(cx, cy, Math.max(1.4, r * 0.28), 0, TAU); x.fill();
    }
    // spokes incised where they cross the black far leg
    x.save();
    C.path(x, [], true);
    x.beginPath();
    for (const r of ['thighFar', 'legFar', 'footFar']) for (const p of byRole[r] || []) { x.moveTo(p.pts[0][0], p.pts[0][1]); for (const q of p.pts) x.lineTo(q[0], q[1]); x.closePath(); }
    x.clip();
    for (const p of byRole.spoke || []) I(p.pts, 1.2);
    x.restore();
    // frame tubes: incised centre line
    for (const p of byRole.frame || []) if (G.length(p.pts) > 40) I(G.partial(p.pts.length > 2 ? p.pts : G.resample(p.pts, 6), 0.96).map(([a, b]) => [a, b]), 1.1);
    for (const p of byRole.chainring || []) I(p.pts.map(([a, b]) => [a, b]), 1.1, true);
    // body: breast scallops + tail feathers
    const lean = o.lean || 0, Sd = info.bike.saddle;
    const U = (pts) => G.rotAround(pts.map(([a, b]) => [a + Sd[0], b + Sd[1]]), Sd[0] + 24, Sd[1] - 12, lean);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) {
      const cx = 62 - r * 12 - k * 4, cy = -88 + k * 15 + r * 4;
      I(U(G.ellipse(cx, cy, 7, 6, -0.3, 8, 0.2, Math.PI - 0.2)), 1.2);
    }
    for (let i = 0; i < 3; i++) I(U(G.quad([-60, -70 + i * 9], [-84, -74 + i * 10], [-104, -78 + i * 12], 6)), 1.2);
    I(U(G.quad([-56, -44], [-30, -32], [6, -30], 8)), 1.2); // belly line
    // wing: contour, coverts, primaries
    (byRole.wing || []).forEach((p, i) => I(p.pts, 1.6, i === 0));
    for (const p of byRole.wingtip || []) I(p.pts, 1.4, true);
    for (const p of byRole.featherLine || []) I(p.pts, 1.5);
    if (byRole.featherLine) {
      const fl = byRole.featherLine[1].pts;
      for (let i = 1; i < fl.length - 1; i++) {
        const [a, b] = fl[i], [c, d] = fl[i + 1];
        I(G.quad([a, b], [(a + c) / 2 + 1, (b + d) / 2 + 6], [c, d], 4), 1.1);
      }
    }
    for (const r of ['thigh', 'thighFar']) for (const p of byRole[r] || []) I(p.pts, 1.5, true);
    // knees + feet
    for (const r of ['leg', 'legFar']) { const ps = byRole[r] || []; if (ps[2]) I(ps[2].pts.slice(2, 9), 1.2); }
    for (const r of ['foot', 'footFar']) for (const p of byRole[r] || []) { const a = p.pts[0], b = p.pts[2]; I([[M.lerp(a[0], b[0], 0.45), M.lerp(a[1], b[1], 0.45) + 1], [M.lerp(a[0], b[0], 0.75), M.lerp(a[1], b[1], 0.75) + 1]], 1.1); }
    // neck feathering
    if (byRole.neck) {
      const np = byRole.neck[0].pts, n = np.length / 2;
      I(np.slice(0, Math.floor(n * 0.55)), 1.4);
      for (let i = 1; i < 4; i++) I([np[Math.floor(n * 0.2 * i)], M.mix2(np[Math.floor(n * 0.2 * i)], np[np.length - 1 - Math.floor(n * 0.2 * i)], 0.45)], 1.1);
    }
    // head: beak base, beak line, crest strands, pouch
    const HC = info.headCenter, tilt = (o.headTilt || 0) + lean * 0.5;
    const Hd = (pts) => G.transform(pts, HC[0], HC[1], 1, tilt);
    if (byRole.beak) { const bp = byRole.beak[0].pts; I([bp[bp.length - 3], bp[bp.length - 1], bp[0], bp[1]], 1.5); I(bp.slice(Math.floor(bp.length * 0.45)), 1.3); }
    for (const p of byRole.beakLine || []) I(p.pts, 1.6);
    for (const p of byRole.beakTip || []) I(p.pts, 1.2, true);
    for (let i = 0; i < 3; i++) I(Hd([[-14 - i * 4, -10 - i * 2], [-30 - i * 4, -18 + i * 3]]), 1.1);
    I(Hd(G.ellipse(-2, 2, 33, 27, -0.12, 14, Math.PI * 0.55, Math.PI * 1.05)), 1.3);
    // fish (added white over the pouch) with black details
    if (o.fish && info.fishBody) {
      for (const p of [info.fishTail, info.fishBody]) { fillP(x, p, S.glaze); }
      fillP(x, G.transform(info.fishTail, 0, 0, 1), S.white);
      const fb = info.fishBody;
      fillP(x, fb, S.white);
      const fbB = G.bounds(fb);
      x.strokeStyle = BLACK; x.lineWidth = 1.3;
      const fpt = (u, v) => { const i = Math.floor(u * (fb.length / 2)); return M.mix2(fb[i], fb[fb.length - 1 - i] || fb[0], v); };
      x.fillStyle = BLACK; const e = fpt(0.08, 0.5); x.beginPath(); x.arc(e[0] + 4, e[1] - 1, 2, 0, TAU); x.fill();
      C.path(x, [fpt(0.22, 0.1), fpt(0.2, 0.5), fpt(0.22, 0.9)], false); x.stroke();
      for (let i = 0; i < 5; i++) { const p = fpt(0.35 + i * 0.1, 0.5); C.path(x, G.ellipse(p[0], p[1], 3, 3, 0, 6, -1.2, 1.2), false); x.stroke(); }
      void fbB;
    }
    for (const p of byRole.pouch || []) I(p.pts, 1.4, true);
    for (const p of byRole.pouchLine || []) I(p.pts, 1.5);
    // eye: incised ring + black pupil (states)
    const eye = o.eye || 'open', E = info.eye;
    const blink = o.blink || 0;
    if (eye === 'closed' || eye === 'happy' || blink > 0.9) {
      I(Hd(eye === 'happy' ? G.ellipse(12, -3, 8, 6, 0, 10, Math.PI, TAU) : G.ellipse(12, -6, 8, 4, 0, 10, 0, Math.PI)), 1.8);
    } else {
      const r = eye === 'wide' ? 12 : 9.5;
      I(G.circle(E[0], E[1], r, 20), 1.7, true);
      const lk = o.look || [0, 0];
      let pdx = lk[0] * 2.5, pdy = lk[1] * 2.5;
      if (eye === 'roll') { pdx = -1.5; pdy = -4.5; }
      x.fillStyle = BLACK;
      x.beginPath(); x.arc(E[0] + 1 + pdx, E[1] + pdy, eye === 'wide' ? 3.4 : 4.2, 0, TAU); x.fill();
      if (eye === 'half' || eye === 'roll') I(Hd([[1, -10 + (eye === 'half' ? 5 : 2)], [23, -10 + (eye === 'half' ? 5 : 2)]]), 1.6);
      if (eye === 'angry') I(Hd([[1, -20], [23, -14]]), 1.8);
    }
    return info;
  }

  // ============================================================ per frame ===
  const wmod = (u) => ((u % CIRC) + CIRC) % CIRC;
  // world u → screen point at centre-column height yc
  function worldToScreen(u, yc, cam) {
    const th = (u - cam) / RB + TH_A;
    return [CX + RB * Math.sin(th), EYE + (yc - EYE) * kz(RB * Math.cos(th)), th];
  }
  // screen x at the stopped camera → world u (for laying out the gag)
  const CAM_STOP = V * 2.9 - PSHIFT;
  const uAtStop = (sx) => CAM_STOP + RB * (Math.asin((sx - CX) / RB) - TH_A);
  const KALOS = 'ΠΕΛΕΚΑΝΟΣ ΚΑΛΟΣ', AKYRON = 'ΑΚΥΡΟΝ';
  const K_U = uAtStop(872), K_ROW = 322 - SY0, K_SIZE = 30;
  const A_U = uAtStop(1158), A_ROW = 372 - SY0, A_SIZE = 32;

  function lockAllM(m) {
    for (const p of [S.glaze, S.red, S.white, S.clayPat]) p.setTransform(m);
  }
  // translate into figure space (optionally mirrored) with world-locked textures
  function figSpace(x, X, flip) {
    const wu = wmod(FIG.u0);
    x.translate(X, GROUND);
    if (flip) { x.scale(-1, 1); lockAllM(new DOMMatrix([-1, 0, 0, 1, wu + X, -GROUND])); }
    else lockAllM(new DOMMatrix([1, 0, 0, 1, -wu - X, -GROUND]));
  }

  function mapStrip(ctx) {
    const x0 = Math.floor(CX - RB), x1 = Math.ceil(CX + RB);
    for (let x = x0, step = 6; x < x1; x += step) {
      step = Math.abs(x - CX) < 560 ? 5 : 8;
      const ta = Math.asin(M.clamp((x - CX) / RB, -1, 1)), tb = Math.asin(M.clamp((x + step - CX) / RB, -1, 1));
      const sa = (ta + Math.PI / 2) * RB, sb = (tb + Math.PI / 2) * RB;
      const k = kz(RB * Math.cos((ta + tb) / 2));
      ctx.drawImage(S.strip, sa, 0, Math.max(0.6, Math.min(SW - sa, sb - sa)), SH, x, EYE + (SY0 - EYE) * k, step + 1, SH * k);
    }
  }

  // ---- rotating ornaments (analytic 3-D) ----
  const NECK_R = 305, NU = 16, UW = (TAU * NECK_R) / NU;
  function neckPt(s, yc, rotOff) { const p = proj(R(yc), s / NECK_R + rotOff, yc); return [p[0], p[1]]; }
  const PALM = (() => {
    const petals = [];
    for (let i = 0; i < 9; i++) {
      const a = -1.15 + (i / 8) * 2.3, L = 40 - Math.abs(a) * 9;
      const d = [Math.sin(a), -Math.cos(a)], n = [-d[1], d[0]];
      const b = [d[0] * 9, 64 + d[1] * 9], tip = [d[0] * L, 64 + d[1] * L];
      petals.push({ red: i % 2 === 1, pts: G.spline([b, [b[0] + n[0] * 3 + d[0] * L * 0.5, b[1] + n[1] * 3 + d[1] * L * 0.5], tip, [b[0] - n[0] * 3 + d[0] * L * 0.5, b[1] - n[1] * 3 + d[1] * L * 0.5]], 4, true) });
    }
    const heart = G.ellipse(0, 66, 10, 8, 0, 14, Math.PI, TAU).concat([[10, 70], [-10, 70]]);
    const lotus = [
      G.spline([[UW / 2 - 6, 72], [UW / 2 - 5, 40], [UW / 2, 18], [UW / 2 + 5, 40], [UW / 2 + 6, 72]], 5, true),
      G.spline([[UW / 2 - 4, 72], [UW / 2 - 16, 52], [UW / 2 - 24, 30], [UW / 2 - 12, 52], [UW / 2 + 2, 74]], 5, true),
      G.spline([[UW / 2 + 4, 72], [UW / 2 + 16, 52], [UW / 2 + 24, 30], [UW / 2 + 12, 52], [UW / 2 - 2, 74]], 5, true),
    ];
    const tendril = G.spline([[-10, 72], [-30, 80], [-UW / 2 + 14, 80], [-UW / 2 + 4, 74]], 6)
      .concat(G.spline([[-UW / 2 + 4, 74], [-UW / 2 + 8, 68], [-UW / 2 + 14, 72]], 4));
    const tendril2 = tendril.map(([s, y]) => [-s, y]);
    return { petals, heart, lotus, tendril, tendril2 };
  })();
  function drawNeck(ctx, rotOff) {
    for (let i = 0; i < NU; i++) {
      const s0 = i * UW;
      const th = s0 / NECK_R + rotOff;
      if (Math.cos(th) < -0.1) continue;
      const P = (pts) => pts.map(([s, y]) => neckPt(s0 + s, y, rotOff));
      for (const pe of PALM.petals) { C.fill(ctx, P(pe.pts), pe.red ? RED : BLACK); }
      C.fill(ctx, P(PALM.heart), BLACK);
      for (const l of PALM.lotus) C.fill(ctx, P(l), BLACK);
      C.fill(ctx, P(G.ellipse(UW / 2, 66, 4, 5, 0, 8)), RED);
      C.stroke(ctx, P(PALM.tendril), BLACK, 3);
      C.stroke(ctx, P(PALM.tendril2), BLACK, 3);
    }
  }
  const NT = 64;
  const TONGUE = G.spline([[-0.4, 118], [-0.42, 170], [-0.3, 188], [0, 195], [0.3, 188], [0.42, 170], [0.4, 118]], 5);
  function drawTongues(ctx, rotOff) {
    for (let i = 0; i < NT; i++) {
      const a0 = (i / NT) * TAU;
      if (Math.cos(a0 + rotOff) < -0.15) continue;
      const pts = TONGUE.map(([f, y]) => { const p = proj(R(y), a0 + (f * TAU) / NT + rotOff, y); return [p[0], p[1]]; });
      C.fill(ctx, pts, i % 2 ? RED : BLACK);
    }
  }
  const NRY = 72;
  function drawRays(ctx, rotOff) {
    for (let i = 0; i < NRY; i++) {
      const a0 = (i / NRY) * TAU;
      if (Math.cos(a0 + rotOff) < -0.15) continue;
      const pts = [];
      for (let k = 0; k <= 6; k++) { const y = M.lerp(1250, 966, k / 6), f = 0.46 * (1 - k / 6); const p = proj(R(y), a0 - (f * TAU) / NRY + rotOff, y); pts.push([p[0], p[1]]); }
      for (let k = 5; k >= 0; k--) { const y = M.lerp(1250, 966, k / 6), f = 0.46 * (1 - k / 6); const p = proj(R(y), a0 + (f * TAU) / NRY + rotOff, y); pts.push([p[0], p[1]]); }
      C.fill(ctx, pts, BLACK);
    }
  }
  const HANDLE = [[298, -34], [345, -54], [440, -60], [522, -38], [566, 22], [580, 92], [570, 150]];
  const HANDLE_L = G.spline(HANDLE, 6);
  const ALPHA_H = 1.44;
  function drawHandles(ctx, rotOff, front) {
    for (const a of [ALPHA_H, ALPHA_H + Math.PI]) {
      const th = a + rotOff;
      if ((Math.cos(th) > 0) !== front) continue;
      let pts = HANDLE_L.map(([r, y]) => { const p = proj(r, th, y); return [p[0], p[1], Math.abs(r * Math.sin(th)) > R(y) - 6]; });
      if (!front) { pts = pts.filter((p) => p[2]); if (pts.length < 2) continue; }
      const w = 30 * kz(560 * Math.cos(th));
      C.stroke(ctx, pts, '#100b09', w);
      C.stroke(ctx, pts.map(([x, y]) => [x - 4, y - 5]), 'rgba(255,236,210,0.16)', w * 0.18);
      C.stroke(ctx, pts.map(([x, y]) => [x + 3, y + 4]), 'rgba(0,0,0,0.5)', w * 0.25);
    }
  }

  // ---- museum labels (screen space) ----
  function label(ctx, a, zh, sub, anchor) {
    if (a <= 0.001) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `700 30px ${T.FONTS.serif}`;
    const tw = ctx.measureText(zh).width;
    const w = Math.max(tw, 300) + 56, h = 104, x = W - 70 - w, y = 40 + (1 - a) * 10;
    // leader line to the inscription
    ctx.strokeStyle = 'rgba(236,226,206,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + h);
    ctx.lineTo(anchor[0], anchor[1]);
    ctx.stroke();
    ctx.fillStyle = 'rgba(236,226,206,0.9)';
    ctx.beginPath(); ctx.arc(anchor[0], anchor[1], 3, 0, TAU); ctx.fill();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#ebe3d2';
    ctx.fillRect(x, y, w, h);
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(110,90,62,0.5)';
    ctx.strokeRect(x + 6.5, y + 6.5, w - 13, h - 13);
    T.draw(ctx, 'GLOSS · 释文', x + 26, y + 30, { size: 13, font: 'serif', color: '#8a7759', spacing: 3 });
    T.draw(ctx, zh, x + 26, y + 66, { size: 30, weight: 700, color: '#221a13' });
    T.draw(ctx, sub, x + 26, y + 89, { size: 14, font: 'Georgia, serif', color: '#5d4e3b' });
    ctx.restore();
  }

  function render(ctx, t) {
    const tp = tau(t);
    const cam = camAt(t);
    const rotOff = TH_A - cam / RB;
    // ---------------- museum + vase body ----------------
    ctx.drawImage(S.base, 0, 0);
    for (let i = 0; i < 46; i++) { // dust in the spotlight
      const h1 = PEL.hash(i, 1, 4), h2 = PEL.hash(i, 2, 4);
      const x = (h1 * 2200 + t * (8 + h2 * 14) + Math.sin(t * 0.7 + i) * 18) % 2200 - 140;
      const y = (h2 * 900 + t * (5 + h1 * 6)) % 900 + 10;
      ctx.fillStyle = `rgba(255,232,200,${0.08 + 0.2 * PEL.hash(i, 3, 4)})`;
      ctx.beginPath(); ctx.arc(x, y, 0.8 + h1 * 1.6, 0, TAU); ctx.fill();
    }
    drawHandles(ctx, rotOff, false);
    ctx.save();
    drawNeck(ctx, rotOff);
    drawTongues(ctx, rotOff);
    drawRays(ctx, rotOff);

    // ---------------- compose the frieze strip ----------------
    const sx = S.sx;
    const u0 = cam - OFF;
    FIG.u0 = u0;
    const w0 = wmod(u0);
    const firstW = Math.min(SW, CIRC - w0);
    sx.drawImage(S.world, w0, 0, firstW, SH, 0, 0, firstW, SH);
    if (firstW < SW) sx.drawImage(S.world, 0, 0, SW - firstW, SH, firstW, 0, SW - firstW, SH);
    const SX = (u) => { let d = wmod(u - u0); if (d > CIRC - 500) d -= CIRC; return d; };

    // runners
    const runInfo = RUNNERS.map((rn, i) => {
      const rp = runPos(rn, t);
      const ph = rp.rt * TAU * 1.5 + rn.seed;
      let P = runPose(ph);
      const settle = i === 0 ? POSES.knees : POSES.hips;
      const fin = { 0: POSES.knees, 1: POSES.hips, 2: POSES.arms, 3: POSES.point }[i];
      const later = mixPose(settle, fin, M.smooth(4.75 + i * 0.08, 5.05 + i * 0.08, t) * (1 - M.smooth(6.9, 7.3, t) * (i === 2 ? 0.6 : 0)));
      P = mixPose(P, later, 1 - rp.sp);
      if (rp.sp < 0.5) { P.hipH += Math.sin(t * 9 + i) * 1.6; P.lean += Math.sin(t * 9 + i) * 0.015; }
      return { rp, P, X: SX(rp.u), rn };
    });
    for (const R0 of runInfo) {
      if (R0.X < -300 || R0.X > SW + 300) continue;
      sx.save();
      figSpace(sx, R0.X, false);
      drawAthlete(sx, R0.P, { beard: R0.rn.beard, eye: 'open', look: 0 });
      sx.restore();
    }

    // pelican pose
    const K = M.keys;
    const o = { crank: PEL.crankAt(this.start + tp), fish: 'fresh' };
    o.lean = K(t, [[0.8, 0], [1.2, 0.1], [2.2, 0.08], [2.7, 0], [3.05, -0.07], [3.4, 0], [7.35, 0], [7.7, 0.1], [8.4, 0.03], [8.9, 0]]);
    o.neck = K(t, [[0.8, 0], [1.2, 0.3], [2.1, 0.25], [2.6, 0], [3.7, 0], [4.0, 0.2], [5.0, 0.2], [5.3, 0], [8.9, 0]]);
    o.headTilt = K(t, [[3.0, 0], [3.3, 0.36], [3.62, 0.36], [3.95, -0.14], [5.0, -0.14], [5.3, 0.02], [5.5, 0.22], [5.85, 0.08], [6.15, -0.18], [6.75, -0.1], [7.0, -0.04], [7.6, 0], [8.9, 0]]);
    o.eye = t < 0.9 ? 'open' : t < 1.9 ? 'open' : t < 3.25 ? 'open' : t < 3.66 ? 'closed' : t < 5.0 ? 'happy' : t < 5.42 ? 'open' : t < 5.8 ? 'wide' : t < 6.75 ? 'half' : t < 7.15 ? 'roll' : t < 7.6 ? 'happy' : 'open';
    o.look = t > 1.0 && t < 1.9 ? [-0.8, 0.1] : t > 5.0 && t < 5.42 ? [-1, 0.3] : t > 5.42 && t < 5.8 ? [0.6, 1] : t > 6.0 && t < 6.75 ? [0.6, -1] : [0, 0];
    o.wing = K(t, [[6.65, 0], [6.85, 0.5], [7.0, 0.5], [7.12, 0]]);
    o.wingWave = 1.4;
    o.beakOpen = K(t, [[3.7, 0], [3.85, 0.22], [4.3, 0.1], [4.8, 0], [6.8, 0], [6.9, 0.12], [7.1, 0]]);
    o.bell = t > 7.2 && t < 7.8 ? 1 - (t - 7.2) / 0.6 : 0;
    const uP = V * tp;
    const PX = SX(uP);
    const crowned = t >= 3.6 && t < 5.72;
    // judge pose (computed in strip coords, mirrored local)
    const JX = SX(U_JUDGE);
    const pinfo = PEL.pelican.parts(o).info;
    const tiltP = (o.headTilt || 0) + o.lean * 0.5;
    const hc = [PX + pinfo.headCenter[0], GROUND + pinfo.headCenter[1]];
    const crown = [hc[0] + Math.sin(tiltP) * 30 - 2, hc[1] - Math.cos(tiltP) * 30];
    const wheelTop = [PX + 150, GROUND - 140];
    const kStart = SX(K_U), kEnd = kStart + textWidth(KALOS, K_SIZE);
    const scratchK = M.clamp((t - 6.0) / 0.45);
    const scratchPt = [M.lerp(kEnd + 10, kStart - 10, scratchK), K_ROW + K_SIZE * 0.55];
    const restTip = [JX - 72, GROUND - 525];
    const jl = (p) => [JX - p[0], p[1] - GROUND]; // strip → judge-local
    let tip;
    if (t < 3.0) tip = restTip;
    else if (t < 3.6) tip = M.mix2(restTip, [crown[0], crown[1] - 30 * (1 - M.smooth(3.4, 3.6, t))], E.inOutCubic(M.inv(3.0, 3.45, t)));
    else if (t < 4.0) tip = M.mix2(crown, restTip, E.inOutCubic(M.inv(3.6, 4.0, t)));
    else if (t < 5.1) tip = restTip;
    else if (t < 5.45) tip = M.mix2(restTip, wheelTop, E.inOutCubic(M.inv(5.1, 5.4, t)));
    else if (t < 5.72) tip = M.mix2(wheelTop, crown, E.inOutCubic(M.inv(5.45, 5.7, t)));
    else if (t < 6.0) tip = M.mix2(crown, [kEnd + 10, scratchPt[1]], E.inOutCubic(M.inv(5.72, 6.0, t)));
    else if (t < 6.45) tip = scratchPt;
    else tip = M.mix2([kStart - 10, scratchPt[1]], restTip, E.inOutCubic(M.inv(6.45, 6.9, t)));
    const jLean = K(t, [[3.0, 0], [3.35, 0.12], [3.7, 0.12], [4.0, 0], [5.05, 0], [5.35, 0.2], [5.7, 0.14], [5.95, 0.06], [6.45, 0.08], [6.8, 0]]);
    const jTilt = K(t, [[5.05, 0], [5.3, 0.35], [5.65, 0.25], [5.9, 0], [6.05, -0.2], [6.45, -0.2], [6.7, 0]]);
    const shL = [22, -300 + 0];
    const tipL = jl(tip);
    const dd = [tipL[0] - shL[0], tipL[1] - shL[1]], dl = Math.hypot(dd[0], dd[1]);
    const restL = jl(restTip), ext = E.inOutSine(M.clamp(Math.hypot(tipL[0] - restL[0], tipL[1] - restL[1]) / 140));
    const handL = M.mix2([46, -232], [shL[0] + (dd[0] / dl) * 128, shL[1] + (dd[1] / dl) * 128], ext);
    const J = { lean: jLean, tilt: jTilt, hand: handL, rod: tipL, eye: 'open', look: 0, lookY: t > 5.1 && t < 5.7 ? 1 : 0 };
    const drawJ = () => {
      if (JX < -300 || JX > SW + 300) return null;
      sx.save();
      figSpace(sx, JX, true);
      const ji = drawJudge(sx, J);
      // wreath carried by the judge
      if (t < 3.6) drawWreath(sx, tipL[0] - 4, tipL[1] + 30, 0, 'ring', t * 3);
      else if (t >= 5.72) {
        const k = E.inQuad(M.inv(5.72, 5.95, t));
        const p = M.mix2([tipL[0], tipL[1] + 26], [ji.hand[0] + 6, ji.hand[1] + 4], k);
        drawWreath(sx, p[0], p[1], 0, 'ring', t * 3);
      }
      sx.restore();
      return ji;
    };
    if (t > 7.4) drawJ();
    sx.save();
    figSpace(sx, PX, false);
    drawBFPelican(sx, o);
    sx.restore();
    if (crowned) {
      sx.save();
      figSpace(sx, 0, false);
      const bob = 4 * (1 - E.outBounce(M.inv(3.6, 3.9, t)));
      drawWreath(sx, hc[0] + Math.sin(tiltP) * 4, hc[1] - GROUND - Math.cos(tiltP) * 4 - bob, tiltP, 'head', t * 4);
      sx.restore();
    }
    if (t <= 7.4) drawJ();
    // inscriptions (painted on the vase) + the incised strike-through
    sx.save();
    figSpace(sx, 0, false);
    sx.translate(0, -GROUND);
    paintText(sx, KALOS, kStart, K_ROW, K_SIZE, (t - 3.8) * 14);
    if (t > 6.0) {
      const a = [kEnd + 12, K_ROW + K_SIZE * 0.5], b = [kStart - 14, K_ROW + K_SIZE * 0.62];
      const line = [];
      for (let i = 0; i <= 30; i++) { const u = i / 30; line.push([M.lerp(a[0], b[0], u), M.lerp(a[1], b[1], u) + Math.sin(u * 23) * 1.6]); }
      const l2 = line.map(([p, q], i) => [p, q - 7 + Math.sin(i * 1.7) * 1.2]);
      for (const [L, k] of [[line, scratchK], [l2, M.clamp((t - 6.18) / 0.4)]]) {
        const pp = G.partial(L, k);
        C.stroke(sx, pp.map(([p, q]) => [p, q + 1.2]), 'rgba(50,20,8,0.55)', 1.2);
        C.stroke(sx, pp, '#e6a473', 2.6);
      }
    }
    if (t > 6.4) paintText(sx, AKYRON, SX(A_U), A_ROW, A_SIZE, (t - 6.45) * 12);
    sx.restore();

    mapStrip(ctx);
    ctx.restore();
    for (const e of S.edges) ctx.drawImage(e.c, e.ex, e.ey);
    drawHandles(ctx, rotOff, true);
    // ---------------- lighting ----------------
    ctx.drawImage(S.shade, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(S.spec, 0, 0);
    ctx.restore();
    // ---------------- museum labels ----------------
    const kA = worldToScreen(K_U + textWidth(KALOS, K_SIZE) * 0.82, K_ROW + SY0 - 6, cam);
    const aA = worldToScreen(A_U + textWidth(AKYRON, A_SIZE), A_ROW + SY0 + 6, cam);
    label(ctx, M.smooth(4.75, 5.05, t) * (1 - M.smooth(5.95, 6.2, t)), '鹈鹕真帅', 'ΠΕΛΕΚΑΝΟΣ ΚΑΛΟΣ — “the pelican is beautiful”', kA);
    label(ctx, M.smooth(6.75, 7.05, t) * (1 - M.smooth(8.0, 8.4, t)), '成绩无效：使用了轮子', 'ΑΚΥΡΟΝ — “void” (wheels are not feet)', aA);
  }

  PEL.scene({
    id: 'greece',
    year: -520,
    place: '古希腊 · 黑绘双耳瓶',
    placeEn: 'Greece · Black-figure Amphora',
    fresh: 84,
    transitionIn: 'wipe',
    init() {
      init();
      const ct = C.make(512, 512); ct.getContext('2d').drawImage(S.clay, 900, 60, 512, 512, 0, 0, 512, 512);
      S.clayPat = S.sx.createPattern(ct, 'repeat');
    },
    render,
    cues: [
      { t: 1.2, sfx: 'whoosh' },
      { t: 3.6, sfx: 'cheer' },
      { t: 4.9, sfx: 'ooh', gain: 0.5 },
      { t: 5.4, sfx: 'clang', gain: 0.35 },
      { t: 5.75, sfx: 'slide_down' },
      { t: 6.0, sfx: 'scratch' },
      { t: 7.2, sfx: 'bell' },
    ],
  });
})();
