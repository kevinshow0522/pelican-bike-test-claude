// ============================================================================
// 1490 · Leonardo's notebooks — a page of studies in iron-gall ink + sanguine.
// The pelican is a pen-and-ink study (construction ovals, left-handed hatching,
// annotation letters), the bike a peg-jointed wooden machine. A quill hand turns
// it into the "Pelicano Vitruviano", then sketches ornithopter wings on it.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = 1920, H = 1080, PW = 2780;
  const TAU = Math.PI * 2;
  const N0 = Math.SQRT1_2;
  const AX = 820, AY = 840;

  // ------------------------------------------------------------ colours ---
  const INK = (a) => `rgba(44,24,11,${a})`; // fresh iron-gall
  const INKM = (a) => `rgba(74,44,22,${a})`; // mid brown
  const INKF = (a) => `rgba(112,74,42,${a})`; // faded old ink
  const SANG = (a) => `rgba(168,66,38,${a})`; // red chalk
  const NOTE = (a) => `rgba(104,58,28,${a})`; // a later brown hand
  const ITAL = '"Liberation Serif", "FreeSerif", "DejaVu Serif", serif';

  // ------------------------------------------------------------- timing ---
  // page pan: rides in, stops for the study, rides out
  const V = 150, A1 = 0.5, B1 = 1.5, A2 = 7.2, B2 = 8.4;
  function panAt(t) {
    const t0 = -1;
    if (t < A1) return V * (t - t0);
    const P0 = V * (A1 - t0);
    if (t < B1) { const L = B1 - A1, x = (t - A1) / L; return P0 + V * L * (x / 2 + Math.sin(Math.PI * x) / (2 * Math.PI)); }
    const P1 = P0 + (V * (B1 - A1)) / 2;
    if (t < A2) return P1;
    if (t < B2) { const L = B2 - A2, x = (t - A2) / L; return P1 + V * L * (x / 2 - Math.sin(Math.PI * x) / (2 * Math.PI)); }
    return P1 + (V * (B2 - A2)) / 2 + V * (t - B2);
  }
  const PSTOP = panAt(3); // 300
  // pedalling pauses for exactly one revolution (1.2 s) while it poses
  function warpT(t) {
    const a = 4.4, r = 0.4, b = 6.0;
    if (t <= a) return t;
    if (t < a + r) { const x = (t - a) / r; return t - r * (x / 2 - Math.sin(Math.PI * x) / (2 * Math.PI)); }
    if (t < b - r) return t - (r / 2 + (t - (a + r)));
    if (t < b) { const x = (t - (b - r)) / r; return t - (r / 2 + (b - r - (a + r)) + r * (x / 2 + Math.sin(Math.PI * x) / (2 * Math.PI))); }
    return t - (b - a - r);
  }
  // ornithopter hop
  const T_FLAP = 6.5, T_PEAK = 6.76, T_LAND = 6.9;
  function liftAt(t) {
    if (t < T_FLAP || t > T_LAND + 0.2) return 0;
    if (t < T_PEAK) return 66 * E.outQuad((t - T_FLAP) / (T_PEAK - T_FLAP));
    if (t < T_LAND) return 66 * (1 - E.inQuad((t - T_PEAK) / (T_LAND - T_PEAK)));
    const k = (t - T_LAND) / 0.2; // little bounce
    return 9 * Math.sin(Math.PI * k) * (1 - k);
  }

  // --------------------------------------------------------- pen strokes ---
  // variable-width pen stroke drawn as a filled polygon
  function pen(ctx, pts, w, col, o = {}) {
    if (!pts || pts.length < 2) return;
    const n = pts.length;
    const ta = o.ta != null ? o.ta : 0.12, tb = o.tb != null ? o.tb : 0.22, seed = o.seed || 0, pr = o.press != null ? o.press : 0.4;
    const wf = o.wf;
    const poly = G.tube(pts, (u) => {
      const e = Math.min(1, u / ta, (1 - u) / tb);
      const m = wf ? wf[Math.round(u * (n - 1))] : 1;
      return w * m * (0.28 + 0.72 * Math.sqrt(Math.max(0, e))) * (1 - pr * 0.5 + pr * PEL.noise(u * 5 + seed * 1.37, seed * 0.7));
    });
    C.path(ctx, poly, true);
    ctx.fillStyle = col;
    ctx.fill();
  }
  function line(ctx, pts, w, col, closed = false) {
    C.path(ctx, pts, closed);
    ctx.lineWidth = w;
    ctx.strokeStyle = col;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  const wob = (pts, amp, seed, f = 0.045) => G.wobble(G.resample(pts, 4), amp, seed, f);
  // closed contour drawn as two overlapping pen strokes, heavier on the shadow side
  function contour(ctx, pts, w, col, seed, shade, o = {}) {
    let P = pts.slice();
    const f = P[0], l = P[P.length - 1];
    if (Math.hypot(f[0] - l[0], f[1] - l[1]) > 0.5) P.push(f.slice());
    P = G.resample(P, 3.5);
    if (o.wob) P = G.wobble(P, o.wob, o.boil || 0, 0.05);
    const n = P.length;
    if (n < 4) return;
    const i0 = Math.floor(PEL.hash(seed, 3) * n);
    const segs = o.single ? [[0, n - 1]] : [[i0, i0 + Math.floor(n * 0.56)], [i0 + Math.floor(n * 0.5), i0 + n + 1]];
    for (let s = 0; s < segs.length; s++) {
      const [a, b] = segs[s];
      const seg = [];
      for (let i = a; i <= b; i++) seg.push(P[i % n]);
      const wf = shade ? seg.map(([x, y]) => 0.5 + 0.95 * M.clamp(shade(x, y))) : null;
      pen(ctx, seg, w, col, { seed: seed + s * 7, wf, ta: 0.08, tb: 0.12 });
    }
  }
  // left-handed hatching: short parallel strokes running upper-left → lower-right
  function hatch(ctx, clip, shade, o) {
    const b = G.bounds(clip);
    const sp = o.sp || 4.5, ox = o.ox || 0, oy = o.oy || 0, step = 2.5;
    let kmin = 1e9, kmax = -1e9, smin = 1e9, smax = -1e9;
    for (const [x, y] of [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]]) {
      const k = (x - ox - (y - oy)) * N0, s = (x - ox + (y - oy)) * N0;
      kmin = Math.min(kmin, k); kmax = Math.max(kmax, k); smin = Math.min(smin, s); smax = Math.max(smax, s);
    }
    ctx.save();
    if (!o.noClip) { C.path(ctx, clip, true); ctx.clip(); }
    ctx.beginPath();
    const off = o.off || 0, dash = o.dash || 14, seed = o.seed || 0;
    for (let i = Math.ceil((kmin - off) / sp); i <= Math.floor((kmax - off) / sp); i++) {
      const k = i * sp + off;
      const thr = o.thr + (PEL.hash(i, seed, 1) - 0.5) * (o.thrJ != null ? o.thrJ : 0.12);
      let r0 = null;
      for (let s = smin; s <= smax + step; s += step) {
        const x = ox + (k + s) * N0, y = oy + (s - k) * N0;
        const on = s <= smax && shade(x, y) > thr;
        if (on && r0 === null) r0 = s;
        else if (!on && r0 !== null) {
          // chop the run into short dashes like real pen hatching
          let ss = r0 - 1.5 + PEL.hash(i, seed, 7) * 3, j = 0;
          while (ss < s) {
            const L = dash * (0.55 + 0.9 * PEL.hash(i, j, seed + 3));
            const e = Math.min(s + 1, ss + L);
            const kk = k + (PEL.hash(i, j, seed + 5) - 0.5) * 1.1;
            const tilt = (PEL.hash(i, j, seed + 9) - 0.5) * 0.1 * (e - ss);
            ctx.moveTo(ox + (kk + ss) * N0, oy + (ss - kk) * N0);
            ctx.lineTo(ox + (kk + tilt + e) * N0, oy + (e - kk - tilt) * N0);
            ss = e + 0.8 + PEL.hash(i, j, seed + 11) * 3.2;
            j++;
          }
          r0 = null;
        }
      }
    }
    ctx.lineWidth = o.w || 0.9;
    ctx.strokeStyle = o.col;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }
  // bbox-based shading (light from the upper left)
  function bboxShade(pts, kv = 0.62, ku = 0.38, bias = 0) {
    const b = G.bounds(pts);
    const iw = 1 / Math.max(1, b.w), ih = 1 / Math.max(1, b.h);
    return (x, y) => kv * (y - b.y0) * ih + ku * (x - b.x0) * iw + bias;
  }
  function mirrorText(ctx, str, xr, y, size, col, o = {}) {
    ctx.save();
    ctx.translate(xr, y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale(-1, 1);
    ctx.font = `italic ${o.weight || 400} ${size}px ${ITAL}`;
    ctx.fillStyle = col;
    ctx.textBaseline = 'alphabetic';
    if (o.spacing) ctx.letterSpacing = o.spacing + 'px';
    ctx.fillText(str, 0, 0);
    ctx.restore();
  }
  function textW(ctx, str, size) {
    ctx.save();
    ctx.font = `italic 400 ${size}px ${ITAL}`;
    const w = ctx.measureText(str).width;
    ctx.restore();
    return w;
  }

  // ------------------------------------------------------------- paper -----
  function makePaper(w, h) {
    const c = C.make(w, h), x = c.getContext('2d');
    const img = x.createImageData(w, h), d = img.data;
    const cell = 28, gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2;
    const g1 = new Float32Array(gw * gh), g2 = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      g1[j * gw + i] = PEL.fbm(i * 0.11, j * 0.11, 4, 11);
      g2[j * gw + i] = PEL.fbm(i * 0.5 + 9, j * 0.5, 2, 23);
    }
    const samp = (g, px, py) => {
      const fx = px / cell, fy = py / cell, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j;
      const a = g[j * gw + i], b = g[j * gw + i + 1], c2 = g[(j + 1) * gw + i], e = g[(j + 1) * gw + i + 1];
      return a + (b - a) * u + (c2 - a) * v + (a - b - c2 + e) * u * v;
    };
    // chain lines (vertical), slightly irregular spacing
    const chains = [];
    for (let cx = 40; cx < w; cx += 156 + PEL.hash(cx, 5) * 14) chains.push(cx);
    const r = PEL.rng(77);
    const edgeN = [];
    for (let i = 0; i <= w; i += 8) edgeN.push([PEL.fbm(i * 0.004, 1, 3, 31), PEL.fbm(i * 0.004, 7, 3, 37)]);
    for (let py = 0; py < h; py++) {
      const laid = Math.sin((py + PEL.noise(py * 0.02, 3, 5) * 2) * (TAU / 5.4));
      for (let px = 0; px < w; px++) {
        const m = samp(g1, px, py), m2 = samp(g2, px, py);
        let v = (m - 0.5) * 26 + (m2 - 0.5) * 8 + (r() - 0.5) * 9 + laid * 1.6;
        // chain lines: thin bright line with a soft darker shoulder
        let cd = 1e9;
        for (let k = 0; k < chains.length; k++) { const dd = Math.abs(px - chains[k] - Math.sin(py * 0.01 + k) * 1.5); if (dd < cd) cd = dd; }
        if (cd < 14) v += cd < 1.2 ? 4 : -3.2 * Math.exp(-(cd * cd) / 30);
        // aged browning toward top and bottom edges
        const en = edgeN[(px / 8) | 0];
        const dt = py / (70 + en[0] * 90), db = (h - py) / (70 + en[1] * 90);
        const edge = Math.exp(-Math.min(dt, db) * 1.6);
        const R0 = 234, G0 = 218, B0 = 181;
        const k = i4(px, py, w);
        d[k] = M.clamp(R0 + v - edge * 38, 0, 255);
        d[k + 1] = M.clamp(G0 + v - edge * 58, 0, 255);
        d[k + 2] = M.clamp(B0 + v * 0.9 - edge * 80, 0, 255);
        d[k + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    // foxing: rust spots with soft halos, denser near edges
    for (let i = 0; i < 420; i++) {
      let px = r() * w, py = r() * h;
      if (r() < 0.45) py = r() < 0.5 ? r() * 140 : h - r() * 140;
      const s = Math.pow(r(), 2.4) * 11 + 1;
      const a = 0.08 + r() * 0.22;
      const g = x.createRadialGradient(px, py, 0, px, py, s * 2.6);
      g.addColorStop(0, `rgba(128,70,30,${a})`);
      g.addColorStop(0.35, `rgba(150,92,46,${a * 0.6})`);
      g.addColorStop(1, 'rgba(160,110,60,0)');
      x.fillStyle = g;
      x.beginPath();
      x.arc(px, py, s * 2.6, 0, TAU);
      x.fill();
      if (s > 5 && r() < 0.6) { // dark core speckles
        x.fillStyle = `rgba(110,56,22,${a})`;
        for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(px + r.gauss() * s * 0.4, py + r.gauss() * s * 0.4, 0.6 + r() * 1.4, 0, TAU); x.fill(); }
      }
    }
    // water tide-lines
    for (const [cx, cy, rr] of [[2420, 960, 170], [300, 120, 120], [1660, 1010, 120]]) {
      const ring = [];
      for (let i = 0; i <= 90; i++) {
        const a = (i / 90) * TAU;
        const q = rr * (0.8 + 0.35 * PEL.fbm(Math.cos(a) * 1.3 + cx, Math.sin(a) * 1.3, 3, 4));
        ring.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.8]);
      }
      x.save();
      C.path(x, ring, true);
      x.fillStyle = 'rgba(170,120,60,0.035)';
      x.fill();
      x.strokeStyle = 'rgba(140,90,40,0.10)';
      x.lineWidth = 3;
      x.stroke();
      x.restore();
    }
    // old fold crease
    const fx0 = 1846;
    const gcr = x.createLinearGradient(fx0 - 26, 0, fx0 + 26, 0);
    gcr.addColorStop(0, 'rgba(120,80,40,0)');
    gcr.addColorStop(0.45, 'rgba(120,80,40,0.07)');
    gcr.addColorStop(0.5, 'rgba(255,248,228,0.28)');
    gcr.addColorStop(0.56, 'rgba(120,80,40,0.05)');
    gcr.addColorStop(1, 'rgba(120,80,40,0)');
    x.fillStyle = gcr;
    x.fillRect(fx0 - 26, 0, 52, h);
    // a few worm holes
    for (const [hx, hy] of [[512, 1046], [2210, 34], [1394, 1062], [2655, 640]]) {
      x.fillStyle = 'rgba(150,100,50,0.25)';
      x.beginPath(); x.arc(hx, hy, 5, 0, TAU); x.fill();
      x.fillStyle = 'rgba(40,24,12,0.85)';
      x.beginPath(); x.ellipse(hx, hy, 2.6, 2.1, 0.4, 0, TAU); x.fill();
    }
    return c;
  }
  function i4(px, py, w) { return (py * w + px) * 4; }

  // ------------------------------------------------- background studies ----
  const SP = (pts, n = 8) => G.spline(pts, n);
  function tf(pts, ox, oy, s = 1) { return pts.map(([x, y]) => [ox + x * s, oy + y * s]); }

  // red chalk: soft repeated strokes, later broken up by the paper tooth
  function chalk(ctx, pts, w, a, seed) {
    const r = PEL.rng(seed);
    for (let k = 0; k < 3; k++) {
      const off = [r.gauss() * 0.9, r.gauss() * 0.9];
      line(ctx, G.wobble(G.resample(pts, 5), 1.4, seed + k, 0.03).map(([x, y]) => [x + off[0], y + off[1]]), w * (0.7 + r() * 0.6), SANG(a * (0.45 + r() * 0.3)));
    }
  }
  function drawHorse(ctx, ox, oy, s, seed) {
    const strokes = [
      [[262, 150], [232, 112], [200, 80], [172, 58], [150, 50]],
      [[152, 52], [146, 28], [160, 44]], [[162, 50], [160, 30], [172, 50]],
      [[150, 50], [132, 62], [112, 92], [94, 128], [80, 158], [76, 172]],
      [[76, 172], [82, 184], [98, 188], [112, 182]],
      [[112, 182], [130, 176], [152, 160], [174, 150], [184, 140]],
      [[150, 162], [178, 150], [186, 124], [170, 106]],
      [[184, 140], [198, 176], [208, 214], [212, 242]],
      [[212, 242], [214, 272], [226, 302]],
      [[226, 302], [214, 332], [198, 360], [184, 380]],
      [[184, 380], [196, 400], [214, 410], [230, 414]],
      [[230, 414], [238, 428], [224, 438], [210, 426]],
      [[246, 314], [234, 342], [214, 370], [204, 386], [214, 398]],
      [[256, 320], [252, 360], [250, 400], [248, 450], [242, 472]],
      [[272, 324], [266, 362], [262, 402], [262, 452], [264, 472]],
      [[238, 474], [268, 476]],
      [[262, 324], [310, 340], [360, 344], [410, 334], [440, 320]],
      [[440, 302], [452, 342], [470, 386], [468, 422], [464, 458], [458, 472]],
      [[520, 234], [512, 292], [496, 352], [488, 390], [482, 422], [478, 460], [482, 474]],
      [[452, 476], [484, 478]],
      [[420, 324], [420, 362], [434, 398], [428, 442], [418, 470]],
      [[262, 150], [300, 166], [350, 172], [400, 162], [450, 150], [490, 156], [512, 172], [522, 206], [520, 234]],
      [[512, 172], [538, 196], [548, 250], [540, 320], [548, 362]],
      [[514, 178], [532, 222], [528, 292], [522, 334]],
      [[516, 176], [546, 214], [560, 276], [556, 332]],
      [[232, 182], [252, 232], [248, 282]],
      [[442, 190], [472, 222], [472, 282]],
      [[300, 210], [312, 262], [304, 318]],
    ];
    strokes.forEach((p, i) => chalk(ctx, tf(SP(p, 7), ox, oy, s), 2.4 * s, 0.85, seed + i * 13));
    // mane
    const crest = SP([[262, 150], [232, 112], [200, 80], [172, 58], [150, 50]], 10);
    for (let i = 2; i < crest.length - 2; i += 2) {
      const [x, y] = crest[i];
      chalk(ctx, tf([[x, y], [x + 8, y - 14], [x + 18, y - 18]], ox, oy, s), 1.4 * s, 0.6, seed + 500 + i);
    }
    // eye + nostril
    chalk(ctx, tf(G.ellipse(138, 92, 7, 4, -0.4, 10), ox, oy, s), 1.6 * s, 0.8, seed + 900);
    chalk(ctx, tf(G.ellipse(90, 160, 5, 7, 0.3, 10, 0, Math.PI * 1.4), ox, oy, s), 1.4 * s, 0.8, seed + 901);
    // shading: belly, neck underside, haunch (left-handed hatching in chalk)
    const body = tf(G.spline([[262, 150], [350, 172], [450, 150], [520, 230], [500, 330], [440, 322], [360, 346], [262, 326], [226, 300], [212, 242], [190, 170]], 6, true), ox, oy, s);
    const sh = (x, y) => (y - oy) / s / 340 + Math.max(0, (x - ox) / s - 380) / 600;
    hatch(ctx, body, sh, { sp: 5.5 * s, thr: 0.72, col: SANG(0.32), w: 1.6 * s, dash: 22, seed: seed + 3 });
    hatch(ctx, body, sh, { sp: 5.5 * s, off: 2.7 * s, thr: 0.86, col: SANG(0.3), w: 1.5 * s, dash: 18, seed: seed + 4 });
    const legs = tf(G.spline([[248, 330], [272, 330], [266, 470], [240, 472]], 4, true), ox, oy, s);
    hatch(ctx, legs, () => 1, { sp: 5 * s, thr: 0.5, col: SANG(0.28), w: 1.4 * s, dash: 16, seed: seed + 5 });
    const hind = tf(G.spline([[440, 300], [520, 236], [482, 470], [462, 470], [468, 400]], 4, true), ox, oy, s);
    hatch(ctx, hind, (x, y) => ((x - ox) / s - 440) / 80, { sp: 5 * s, thr: 0.55, col: SANG(0.3), w: 1.4 * s, dash: 18, seed: seed + 6 });
    // a ghost second outline (pentimento) of the raised leg
    chalk(ctx, tf(SP([[226, 302], [204, 340], [176, 372], [190, 404], [222, 420]], 7), ox + 10, oy + 4, s), 1.6 * s, 0.35, seed + 950);
  }
  function drawProfile(ctx, ox, oy, s, seed) {
    const pr = [[170, 30], [136, 46], [118, 74], [112, 100], [104, 112], [96, 130], [80, 158], [66, 178], [74, 188], [90, 186], [94, 196], [90, 206], [100, 212], [96, 220], [102, 228], [96, 240], [84, 256], [80, 272], [96, 286], [124, 292], [148, 302], [160, 330], [164, 362]];
    const back = [[170, 30], [214, 28], [250, 54], [270, 104], [266, 160], [250, 206], [238, 252], [244, 300], [252, 362]];
    chalk(ctx, tf(SP(pr, 6), ox, oy, s), 2.5 * s, 0.95, seed);
    chalk(ctx, tf(SP(back, 6), ox, oy, s), 2.2 * s, 0.75, seed + 1);
    chalk(ctx, tf(G.spline([[206, 140], [220, 126], [236, 138], [236, 166], [224, 190], [208, 184], [212, 160]], 5, true), ox, oy, s), 1.8 * s, 0.8, seed + 2);
    chalk(ctx, tf(SP([[122, 112], [134, 105], [148, 111], [134, 118], [122, 112]], 4), ox, oy, s), 1.6 * s, 0.9, seed + 3);
    chalk(ctx, tf(SP([[110, 96], [132, 90], [156, 98]], 5), ox, oy, s), 2.2 * s, 0.8, seed + 4);
    chalk(ctx, tf(SP([[108, 168], [124, 196], [124, 222]], 5), ox, oy, s), 1.6 * s, 0.7, seed + 5);
    chalk(ctx, tf(SP([[124, 292], [172, 270], [210, 236], [224, 200]], 5), ox, oy, s), 1.6 * s, 0.6, seed + 6);
    // curls of hair
    for (let i = 0; i < 9; i++) {
      const cx = 176 + Math.cos(i * 0.7) * 60 + i * 6, cy = 60 + (i % 3) * 30 + i * 4;
      const sp = [];
      for (let k = 0; k <= 16; k++) { const a = k * 0.55 + i, rr = 4 + k * 0.9; sp.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
      chalk(ctx, tf(sp, ox, oy, s), 1.2 * s, 0.55, seed + 20 + i);
    }
    const cheek = tf(G.spline([[118, 120], [170, 112], [214, 200], [190, 270], [130, 286], [112, 210]], 6, true), ox, oy, s);
    hatch(ctx, cheek, (x, y) => ((x - ox) / s - 110) / 120 + ((y - oy) / s - 120) / 400, { sp: 4.6 * s, thr: 0.5, col: SANG(0.3), w: 1.3 * s, dash: 16, seed: seed + 7 });
    const neck = tf(G.spline([[150, 300], [240, 250], [250, 360], [164, 362]], 4, true), ox, oy, s);
    hatch(ctx, neck, () => 1, { sp: 5 * s, thr: 0.5, col: SANG(0.26), w: 1.3 * s, dash: 20, seed: seed + 8 });
  }
  function drawDrapery(ctx, ox, oy, s, seed) {
    const ridges = [];
    for (let i = 0; i < 7; i++) {
      const xt = 110 + i * 16, xb = 10 + i * 48;
      const pts = [];
      for (let k = 0; k <= 10; k++) {
        const u = k / 10;
        const x = M.lerp(xt, xb, Math.pow(u, 0.8)) + Math.sin(u * 5.5 + i * 1.3) * (6 + u * 16);
        pts.push([x, u * 360]);
      }
      ridges.push(pts);
      chalk(ctx, tf(SP(pts, 4), ox, oy, s), 2.0 * s, 0.8, seed + i);
    }
    // hem with zig-zag folds
    const hem = [];
    for (let i = 0; i < 7; i++) {
      const p = ridges[i][10];
      hem.push([p[0] - 8, p[1] - 6], [p[0], p[1] + 10], [p[0] + 14, p[1] - 2]);
    }
    chalk(ctx, tf(SP(hem, 4), ox, oy, s), 2.0 * s, 0.85, seed + 40);
    // knee bulge on top
    chalk(ctx, tf(SP([[70, 20], [120, -14], [200, -6], [240, 30]], 6), ox, oy, s), 2.2 * s, 0.7, seed + 41);
    for (let i = 0; i < 6; i++) {
      const a = ridges[i], b = ridges[i + 1];
      const pol = tf(SP(a, 3).concat(SP(b, 3).reverse()), ox, oy, s);
      const k = i % 2;
      hatch(ctx, pol, (x) => (k ? 1 : 0.7) - Math.abs((x - ox) / s - (a[5][0] + b[5][0]) / 2) / 60, { sp: 4.2 * s, thr: 0.35, col: SANG(0.34), w: 1.4 * s, dash: 18, seed: seed + 60 + i });
    }
  }
  function drawDodeca(ctx, cx, cy, R, rot, col) {
    const p = (1 + Math.sqrt(5)) / 2, q = 1 / p;
    const V3 = [];
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) V3.push([a, b, c]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { V3.push([0, a * q, b * p]); V3.push([a * q, b * p, 0]); V3.push([a * p, 0, b * q]); }
    const ry = rot, rx = 0.45;
    const P = V3.map(([x, y, z]) => {
      let X = x * Math.cos(ry) + z * Math.sin(ry), Z = -x * Math.sin(ry) + z * Math.cos(ry);
      let Y = y * Math.cos(rx) - Z * Math.sin(rx);
      Z = y * Math.sin(rx) + Z * Math.cos(rx);
      const f = 4 / (5 - Z * 0.5);
      return [cx + X * R * f * 0.55, cy + Y * R * f * 0.55, Z];
    });
    const e = 2 * q;
    for (let i = 0; i < V3.length; i++) for (let j = i + 1; j < V3.length; j++) {
      const d = Math.hypot(V3[i][0] - V3[j][0], V3[i][1] - V3[j][1], V3[i][2] - V3[j][2]);
      if (Math.abs(d - e) > 0.01) continue;
      const a = P[i], b = P[j];
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * 3, ny = dx / L * 3;
      const back = (a[2] + b[2]) < 0 ? 0.5 : 1;
      line(ctx, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]], 1.1, col(0.55 * back));
      line(ctx, [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny]], 1.1, col(0.55 * back));
    }
    P.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 3.2, 0, TAU); ctx.strokeStyle = col(0.5); ctx.lineWidth = 1; ctx.stroke(); });
  }
  function drawLunes(ctx, cx, cy, r, col, seed) {
    line(ctx, G.circle(cx, cy, r, 60), 1.3, col(0.6), true);
    const sq = [0, 1, 2, 3].map((i) => [cx + Math.cos(i * Math.PI / 2 + Math.PI / 4) * r, cy + Math.sin(i * Math.PI / 2 + Math.PI / 4) * r]);
    line(ctx, sq, 1.2, col(0.55), true);
    for (let i = 0; i < 4; i++) {
      const a = sq[i], b = sq[(i + 1) % 4];
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, hr = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
      const ang = Math.atan2(my - cy, mx - cx);
      const semi = G.ellipse(mx, my, hr, hr, 0, 30, ang - Math.PI / 2, ang + Math.PI / 2);
      line(ctx, semi, 1.2, col(0.6));
      hatch(ctx, semi, (x, y) => (Math.hypot(x - cx, y - cy) > r + 1 ? 1 : 0), { sp: 3.4, thr: 0.5, thrJ: 0, col: col(0.45), w: 0.8, dash: 30, seed: seed + i });
    }
    line(ctx, [[cx - r * 1.3, cy], [cx + r * 1.3, cy]], 0.7, col(0.3));
    line(ctx, [[cx, cy - r * 1.3], [cx, cy + r * 1.3]], 0.7, col(0.3));
  }
  function gearPts(cx, cy, r, n, h, rot) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * TAU, da = TAU / n;
      pts.push([cx + Math.cos(a - da * 0.3) * r, cy + Math.sin(a - da * 0.3) * r]);
      pts.push([cx + Math.cos(a - da * 0.16) * (r + h), cy + Math.sin(a - da * 0.16) * (r + h)]);
      pts.push([cx + Math.cos(a + da * 0.16) * (r + h), cy + Math.sin(a + da * 0.16) * (r + h)]);
      pts.push([cx + Math.cos(a + da * 0.3) * r, cy + Math.sin(a + da * 0.3) * r]);
    }
    return pts;
  }
  function drawGearStudy(ctx, cx, cy, s, col, seed) {
    const g = gearPts(cx, cy, 72 * s, 22, 10 * s, 0.1);
    line(ctx, g, 1.4, col(0.7), true);
    line(ctx, G.circle(cx, cy, 58 * s, 50), 1.2, col(0.6), true);
    line(ctx, G.circle(cx, cy, 14 * s, 20), 1.2, col(0.6), true);
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + 0.2;
      for (const o of [-4, 4]) line(ctx, [[cx + Math.cos(a) * 14 * s - Math.sin(a) * o, cy + Math.sin(a) * 14 * s + Math.cos(a) * o], [cx + Math.cos(a) * 58 * s - Math.sin(a) * o, cy + Math.sin(a) * 58 * s + Math.cos(a) * o]], 1, col(0.55));
    }
    const ring = G.circle(cx, cy, 82 * s, 60).concat(G.circle(cx, cy, 58 * s, 60).reverse());
    hatch(ctx, ring, (x, y) => ((x - cx) + (y - cy)) / (120 * s) + 0.4, { sp: 3.8, thr: 0.55, col: col(0.4), w: 0.8, dash: 10, seed });
    // lantern pinion meshing on the right
    const px = cx + 72 * s + 34 * s, py = cy - 8 * s;
    line(ctx, G.circle(px, py, 30 * s, 36), 1.2, col(0.65), true);
    line(ctx, G.circle(px, py, 6 * s, 12), 1, col(0.6), true);
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8;
      line(ctx, G.circle(px + Math.cos(a) * 24 * s, py + Math.sin(a) * 24 * s, 4 * s, 10), 1, col(0.65), true);
    }
    // letters
    mirrorText(ctx, 'a', cx + 6, cy - 86 * s, 18, col(0.7));
    mirrorText(ctx, 'b', px + 40 * s, py - 30 * s, 18, col(0.7));
  }
  function drawScrew(ctx, x0, y0, L, R, col, seed) {
    // Archimedean screw: a cylinder wound by a helix
    const ang = -0.22, ca = Math.cos(ang), sa = Math.sin(ang);
    const P = (u, v) => [x0 + u * ca - v * sa, y0 + u * sa + v * ca];
    line(ctx, [P(0, -R), P(L, -R)], 1.3, col(0.7));
    line(ctx, [P(0, R), P(L, R)], 1.3, col(0.7));
    line(ctx, G.ellipse(0, 0, R * 0.35, R, 0, 24).map(([u, v]) => P(u, v)), 1.1, col(0.6), true);
    line(ctx, G.ellipse(L, 0, R * 0.35, R, 0, 24).map(([u, v]) => P(u, v)), 1.1, col(0.6), true);
    const front = [];
    for (let k = 0; k < 7; k++) {
      const pts = [];
      for (let i = 0; i <= 16; i++) { const th = -Math.PI / 2 + (i / 16) * Math.PI; pts.push(P(k * L / 7 + (th + Math.PI / 2) / Math.PI * (L / 7) * 0.9, Math.sin(th) * R)); }
      line(ctx, pts, 1.2, col(0.65));
      front.push(pts);
    }
    const cyl = [P(0, R * 0.2), P(L, R * 0.2), P(L, R), P(0, R)];
    hatch(ctx, cyl, () => 1, { sp: 4, thr: 0.5, col: col(0.35), w: 0.8, dash: 12, seed });
    line(ctx, [P(-40, 0), P(L + 40, 0)], 0.8, col(0.45));
  }
  function drawSpring(ctx, x0, y0, col) {
    const pts = [];
    for (let i = 0; i <= 200; i++) { const a = i * 0.25; pts.push([x0 + i * 0.9 + Math.cos(a) * 9, y0 + Math.sin(a) * 22]); }
    line(ctx, pts, 1.1, col(0.6));
  }
  function feather(ctx, base, ang, len, wid, col, seed) {
    const c = Math.cos(ang), s = Math.sin(ang), n = [-s, c];
    const tip = [base[0] + c * len, base[1] + s * len];
    const vane = G.spline([base, [base[0] + c * len * 0.3 + n[0] * wid, base[1] + s * len * 0.3 + n[1] * wid], [base[0] + c * len * 0.8 + n[0] * wid * 0.8, base[1] + s * len * 0.8 + n[1] * wid * 0.8], tip, [base[0] + c * len * 0.7 - n[0] * wid * 0.45, base[1] + s * len * 0.7 - n[1] * wid * 0.45], [base[0] + c * len * 0.2 - n[0] * wid * 0.4, base[1] + s * len * 0.2 - n[1] * wid * 0.4]], 5, true);
    return { vane, shaft: [base, tip] };
  }
  function drawWingStudy(ctx, ox, oy, s, col, seed) {
    // bones
    const hum = [[0, 0], [70, 12]], ulna = [[70, 12], [160, -8]], hand = [[160, -8], [232, -30]];
    for (const [a, b] of [hum, ulna, hand]) {
      for (const o of [-3, 3]) line(ctx, tf([[a[0], a[1] + o], [b[0], b[1] + o]], ox, oy, s), 1.4, col(0.75));
      line(ctx, tf(G.circle(b[0], b[1], 5, 10), ox, oy, s), 1.2, col(0.7), true);
    }
    // primaries fan from the hand, secondaries along the ulna
    const fs = [];
    for (let i = 0; i < 9; i++) {
      const t = i / 8, base = M.mix2(hand[0], hand[1], t);
      fs.push(feather(ctx, base, -0.25 + 1.15 * (1 - t) + 0.45, 120 + 60 * t, 9, col, seed + i));
    }
    for (let i = 0; i < 10; i++) {
      const t = i / 9, base = M.mix2(hum[0], ulna[1], t * 0.95 + 0.05);
      fs.push(feather(ctx, base, 1.45 + 0.25 * (1 - t), 92 - 10 * t, 10, col, seed + 20 + i));
    }
    for (const f of fs.reverse()) {
      const v = tf(f.vane, ox, oy, s);
      line(ctx, v, 1.1, col(0.7), true);
      line(ctx, tf(f.shaft, ox, oy, s), 0.9, col(0.6));
      hatch(ctx, v, () => 1, { sp: 4.2, thr: 0.5, col: col(0.25), w: 0.7, dash: 8, seed: seed + 50 });
    }
    // coverts as small scallops
    for (let i = 0; i < 14; i++) {
      const p = M.mix2([10, 14], [228, -24], i / 13);
      line(ctx, tf(G.ellipse(p[0], p[1] + 14, 9, 6, 0.3, 10, 0, Math.PI), ox, oy, s), 1, col(0.6));
    }
    mirrorText(ctx, 'c', ox + 250 * s, oy - 30 * s, 18, col(0.7));
    mirrorText(ctx, 'd', ox + 70 * s, oy - 14 * s, 18, col(0.7));
  }
  function drawBird(ctx, x, y, s, phase, col) {
    const up = Math.sin(phase);
    const wl = [[-34, -26 * up], [-16, -8 * up - 2], [0, 0]], wr = [[0, 0], [18, -10 * up - 3], [38, -30 * up]];
    line(ctx, tf(SP(wl, 5), x, y, s), 1.5, col(0.75));
    line(ctx, tf(SP(wr, 5), x, y, s), 1.5, col(0.75));
    line(ctx, tf(G.ellipse(0, 2, 8, 3.2, 0.1, 12), x, y, s), 1.2, col(0.7), true);
    line(ctx, tf([[-7, 3], [-15, 6], [-14, 1]], x, y, s), 1, col(0.6));
  }
  function drawBirdsAndAir(ctx, ox, oy, col) {
    const birds = [[0, 40, 0.3], [90, 10, 1.3], [180, 50, 2.2], [270, 20, 3.0], [350, 70, 4.0]];
    birds.forEach(([x, y, ph]) => drawBird(ctx, ox + x, oy + y, 1, ph, col));
    // air currents
    for (let k = 0; k < 4; k++) {
      const pts = [];
      for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([ox - 30 + u * 420, oy + 95 + k * 12 + Math.sin(u * 7 + k) * 10 - u * 30]); }
      line(ctx, pts, 0.9, col(0.45));
      const e = pts[pts.length - 1], p = pts[pts.length - 3];
      const a = Math.atan2(e[1] - p[1], e[0] - p[0]);
      line(ctx, [[e[0] - Math.cos(a - 0.5) * 8, e[1] - Math.sin(a - 0.5) * 8], e, [e[0] - Math.cos(a + 0.5) * 8, e[1] - Math.sin(a + 0.5) * 8]], 0.9, col(0.5));
    }
  }
  const LINES = {
    flight: ['Lo uccello è strumento operante per legge matematica,', 'il quale strumento è in potestà dell\'omo poterlo fare', 'con tutti i sua moti, ma non con tanta potentia, e solo', 'si stende nella potentia del bilicarsi. Adunque diremo che', 'tale strumento composto per l\'omo non gli manca altro che', 'l\'anima dello uccello, la quale anima bisogna che sia', 'contrafatta dall\'anima dell\'omo. Il pellicano porta il pesce', 'nel gozzo e va sopra due rote dentate più presto che', 'non vola, se il vento non gli è contrario.'],
    top: ['Del pellicano che porta il pesce:', 'fa che la consegna sia fatta', 'inanzi che il pesce perda la sua', 'freschezza, cioè innanzi alla terza', 'ora; altrimenti non si paga.'],
    vitr: ['Vitruvio architetto mette nella sua opera d\'architettura che le misure', 'del pellicano sono dalla natura distribuite in questo modo, cioè che 4 diti', 'fa 1 palmo, e 4 palmi fa 1 piè, 6 palmi fa 1 cubito, 4 cubiti fa un pellicano,', 'e tanto apre il pellicano nelle alie quant\'è la sua altezza, e la rota', 'del suo carro è la quarta parte di tutta la sua lunghezza dal becco alla coda.'],
    gears: ['Delle rote dentate: la rota maggiore', 'volge la minore con tanta più velocità', 'quanto la minore è contenuta nella maggiore;', 'e la catena fatta di maglie congiunte', 'non perde moto né si torce.'],
    drap: ['De' + ' panni: fa che li panni', 'sieno appiccati alla figura', 'e mostrino il moto delle', 'membra, e non sieno pieni', 'di tante pieghe che paiano', 'una matassa.'],
    misc: ['Ogni moto fatto dalla potentia', 'si consuma col tempo, e il', 'pesce nel gozzo si guasta', 'più presto che la carta.'],
  };
  // mirror-written block: words laid right→left, the quill running dry and being re-dipped
  function textBlock(ctx, lines, xr, y0, size, lh, col, seed, maxW) {
    const r = PEL.rng(seed);
    let ink = 0.92;
    ctx.save();
    ctx.font = `italic 400 ${size}px ${ITAL}`;
    const spW = ctx.measureText(' ').width;
    ctx.restore();
    lines.forEach((ln, i) => {
      const yy = y0 + i * lh + r.gauss() * 1.2;
      let x = xr + r.gauss() * 3;
      const words = ln.split(' ');
      for (const wd of words) {
        const w = textW(ctx, wd, size);
        if (maxW && xr - (x - w) > maxW) break;
        if (r() < 0.12) ink = 0.92; // re-dip
        mirrorText(ctx, wd, x, yy + r.gauss() * 0.8 - (xr - x) * 0.004, size, col(ink), { rot: r.gauss() * 0.01 });
        ink = Math.max(0.45, ink - 0.035 - r() * 0.03);
        x -= w + spW * (0.8 + r() * 0.5);
      }
    });
  }
  function buildPage(paper) {
    const c = C.make(PW, H), x = c.getContext('2d');
    x.drawImage(paper, 0, 0);
    // --- red chalk layer, broken by the paper tooth ---
    const ch = C.make(PW, H), cx = ch.getContext('2d');
    drawHorse(cx, 70, 330, 1.0, 100);
    drawProfile(cx, 1880, 380, 1.08, 200);
    drawDrapery(cx, 2210, 460, 1.0, 300);
    // faint sanguine compass construction behind the central study
    chalk(cx, G.circle(1290, 560, 238, 80), 1.2, 0.18, 400);
    chalk(cx, [[960, 300], [1640, 300]], 1, 0.12, 401);
    const tooth = C.make(256, 256), tx = tooth.getContext('2d');
    const ti = tx.createImageData(256, 256), r = PEL.rng(5);
    for (let i = 0; i < ti.data.length; i += 4) { ti.data[i + 3] = r() < 0.42 ? 120 + r() * 135 : 0; }
    tx.putImageData(ti, 0, 0);
    cx.globalCompositeOperation = 'destination-out';
    cx.fillStyle = cx.createPattern(tooth, 'repeat');
    cx.fillRect(0, 0, PW, H);
    cx.globalCompositeOperation = 'source-over';
    x.save();
    x.globalCompositeOperation = 'multiply';
    x.globalAlpha = 0.9;
    x.drawImage(ch, 0, 0);
    x.restore();
    // --- old iron-gall studies ---
    textBlock(x, LINES.flight, 730, 78, 25, 29, INKF, 11, 640);
    drawBirdsAndAir(x, 960, 40, INKF);
    textBlock(x, LINES.top, 2195, 40, 19, 23, INKF, 12);
    drawWingStudy(x, 1560, 140, 1.0, INKF, 13);
    textBlock(x, LINES.vitr, 1500, 912, 23, 28, INKF, 14);
    drawGearStudy(x, 200, 930, 1.0, INKF, 15);
    drawScrew(x, 400, 1000, 260, 26, INKF, 16);
    drawSpring(x, 640, 860, INKF);
    textBlock(x, LINES.gears, 2120, 880, 22, 27, INKF, 17);
    drawDodeca(x, 2330, 200, 150, 0.5, INKF);
    drawLunes(x, 2600, 250, 80, INKF, 18);
    textBlock(x, LINES.drap, 2760, 470, 22, 27, INKF, 19);
    drawGearStudy(x, 2480, 940, 0.7, INKF, 20);
    textBlock(x, LINES.misc, 2760, 700, 22, 27, INKF, 21);
    // folio number in a later hand (not mirrored)
    T.draw(x, '44', 2700, 52, { size: 30, font: ITAL, color: 'rgba(60,40,24,0.55)' });
    // ink bleed: slightly soften by re-drawing paper texture over very lightly
    x.save();
    x.globalAlpha = 0.08;
    x.globalCompositeOperation = 'multiply';
    x.drawImage(paper, 0, 0);
    x.restore();
    return c;
  }

  // -------------------------------------------------- the wooden machine ---
  // all in rig-local coordinates
  function beam(ctx, a, b, w, R, o = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const ux = dx / L, uy = dy / L, nx = -uy * w / 2, ny = ux * w / 2;
    const ext = o.ext || 0;
    const A = [a[0] - ux * ext, a[1] - uy * ext], B = [b[0] + ux * ext, b[1] + uy * ext];
    const quad = [[A[0] + nx, A[1] + ny], [B[0] + nx, B[1] + ny], [B[0] - nx, B[1] - ny], [A[0] - nx, A[1] - ny]];
    C.path(ctx, quad, true);
    ctx.fillStyle = R.pat;
    ctx.globalAlpha = R.occ;
    ctx.fill();
    ctx.globalAlpha = 1;
    const below = ny > 0 ? 1 : -1; // side facing down
    hatch(ctx, quad, (x, y) => {
      const d = ((x - A[0]) * -uy + (y - A[1]) * ux) / (w / 2) * below;
      return d;
    }, { sp: 3.6, thr: 0.15, col: R.ink(0.5 * R.k), w: 0.75, dash: 9, seed: o.seed || 0, ox: A[0], oy: A[1] });
    const lw = (o.lw || 1.5) * R.lw;
    pen(ctx, wob([[A[0] + nx, A[1] + ny], [B[0] + nx, B[1] + ny]], R.wob, R.boil + 1), lw * (below > 0 ? 1.35 : 0.8), R.ink(0.88 * R.k), { seed: (o.seed || 0) + 1 });
    pen(ctx, wob([[A[0] - nx, A[1] - ny], [B[0] - nx, B[1] - ny]], R.wob, R.boil + 2), lw * (below > 0 ? 0.8 : 1.35), R.ink(0.88 * R.k), { seed: (o.seed || 0) + 2 });
    // grain
    if (L > 40 && !o.noGrain) {
      const g0 = 0.15 + PEL.hash(o.seed || 0, 1) * 0.2;
      line(ctx, [[a[0] + ux * L * g0 + nx * 0.2, a[1] + uy * L * g0 + ny * 0.2], [a[0] + ux * L * (g0 + 0.45) - nx * 0.15, a[1] + uy * L * (g0 + 0.45) - ny * 0.15]], 0.6, R.ink(0.4 * R.k));
    }
    if (o.caps !== false) {
      line(ctx, [[A[0] + nx, A[1] + ny], [A[0] - nx, A[1] - ny]], lw * 0.8, R.ink(0.8 * R.k));
      line(ctx, [[B[0] + nx, B[1] + ny], [B[0] - nx, B[1] - ny]], lw * 0.8, R.ink(0.8 * R.k));
    }
  }
  function peg(ctx, p, r, R) {
    C.path(ctx, G.circle(p[0], p[1], r, 14), true);
    ctx.fillStyle = R.pat;
    ctx.fill();
    line(ctx, G.circle(p[0], p[1], r, 14), 1.1 * R.lw, R.ink(0.85 * R.k), true);
    ctx.fillStyle = R.ink(0.85 * R.k);
    ctx.beginPath();
    ctx.arc(p[0] + 0.5, p[1] + 0.5, r * 0.32, 0, TAU);
    ctx.fill();
  }
  function woodWheel(ctx, hub, ang, R, seed) {
    const [cx, cy] = hub;
    const ro = 72, ri = 62, rt = 78;
    // occlude
    C.path(ctx, G.circle(cx, cy, rt, 60), true);
    ctx.fillStyle = R.pat;
    ctx.globalAlpha = R.occ * 0.55;
    ctx.fill();
    ctx.globalAlpha = 1;
    // teeth (cleats) on the felloe
    const teeth = gearPts(cx, cy, ro, 30, rt - ro, ang);
    C.path(ctx, teeth, true);
    ctx.fillStyle = R.pat;
    ctx.fill();
    pen(ctx, wob(teeth.concat([teeth[0]]), R.wob * 0.6, R.boil + seed), 1.25 * R.lw, R.ink(0.85 * R.k), { ta: 0.02, tb: 0.02, press: 0.3, seed });
    // felloe band + joints
    const band = G.circle(cx, cy, ro, 60).concat(G.circle(cx, cy, ri, 60).reverse());
    hatch(ctx, band, (x, y) => ((x - cx) + (y - cy)) / (ro * 1.2) + 0.35, { sp: 3.4, thr: 0.5, col: R.ink(0.5 * R.k), w: 0.75, dash: 8, seed: seed + 3, ox: cx, oy: cy });
    pen(ctx, wob(G.circle(cx, cy, ri, 50), R.wob * 0.6, R.boil + seed + 1), 1.2 * R.lw, R.ink(0.8 * R.k), { ta: 0.03, tb: 0.03, seed: seed + 1 });
    for (let i = 0; i < 6; i++) {
      const a = ang + i * TAU / 6 + 0.26;
      line(ctx, [[cx + Math.cos(a) * ri, cy + Math.sin(a) * ri], [cx + Math.cos(a) * ro, cy + Math.sin(a) * ro]], 1 * R.lw, R.ink(0.75 * R.k));
      ctx.fillStyle = R.ink(0.7 * R.k);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a + 0.13) * (ri + 5), cy + Math.sin(a + 0.13) * (ri + 5), 1.4, 0, TAU);
      ctx.fill();
    }
    // turned spokes
    for (let i = 0; i < 8; i++) {
      const a = ang + i * TAU / 8, c = Math.cos(a), s = Math.sin(a);
      const p0 = [cx + c * 11, cy + s * 11], p1 = [cx + c * ri, cy + s * ri];
      const n = [-s, c];
      const sp = [[p0[0] + n[0] * 3.2, p0[1] + n[1] * 3.2], [p1[0] + n[0] * 2.2, p1[1] + n[1] * 2.2], [p1[0] - n[0] * 2.2, p1[1] - n[1] * 2.2], [p0[0] - n[0] * 3.2, p0[1] - n[1] * 3.2]];
      C.path(ctx, sp, true);
      ctx.fillStyle = R.pat;
      ctx.fill();
      line(ctx, [sp[0], sp[1]], 0.95 * R.lw, R.ink(0.8 * R.k));
      line(ctx, [sp[3], sp[2]], 0.95 * R.lw, R.ink(0.8 * R.k));
      // turned bead in the middle of the spoke
      const m = [cx + c * 36, cy + s * 36];
      line(ctx, G.ellipse(m[0], m[1], 3.2, 4.2, a, 10), 0.8, R.ink(0.7 * R.k), true);
    }
    // hub
    C.path(ctx, G.circle(cx, cy, 12, 20), true);
    ctx.fillStyle = R.pat;
    ctx.fill();
    pen(ctx, wob(G.circle(cx, cy, 12, 22), 0.4, R.boil + seed + 5), 1.4 * R.lw, R.ink(0.9 * R.k), { ta: 0.05, tb: 0.05, seed: seed + 5 });
    hatch(ctx, G.circle(cx, cy, 12, 20), (x, y) => ((x - cx) + (y - cy)) / 16 + 0.2, { sp: 2.6, thr: 0.45, col: R.ink(0.6 * R.k), w: 0.7, dash: 6, seed: seed + 6 });
    peg(ctx, hub, 3.6, R);
  }
  function chainPath(B, rb, Rr, rr, crank) {
    // external tangents between bottom-bracket gear and rear pinion, chain links along them
    const dx = Rr[0] - B[0], dy = Rr[1] - B[1], d = Math.hypot(dx, dy);
    const base = Math.atan2(dy, dx), a = Math.acos((rb - rr) / d);
    const out = [];
    for (const sgn of [1, -1]) {
      const th = base + sgn * a;
      out.push([[B[0] + Math.cos(th) * rb, B[1] + Math.sin(th) * rb], [Rr[0] + Math.cos(th) * rr, Rr[1] + Math.sin(th) * rr]]);
    }
    return out;
  }
  function drawLinks(ctx, a, b, phase, R) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    const step = 9;
    let s0 = ((phase % step) + step) % step;
    for (let s = s0 - step; s < L; s += step) {
      const s1 = Math.max(0, s), s2 = Math.min(L, s + step * 0.92);
      if (s2 - s1 < 2) continue;
      const c = [a[0] + ux * (s1 + s2) / 2, a[1] + uy * (s1 + s2) / 2];
      const lnk = G.ellipse(c[0], c[1], (s2 - s1) / 2 + 1, 2.6, Math.atan2(uy, ux), 12);
      line(ctx, lnk, 0.9 * R.lw, R.ink(0.8 * R.k), true);
      ctx.fillStyle = R.ink(0.8 * R.k);
      ctx.beginPath();
      ctx.arc(a[0] + ux * s1 + ux * 1.6, a[1] + uy * s1 + uy * 1.6, 0.9, 0, TAU);
      ctx.fill();
    }
  }
  function woodFrame(ctx, info, R) {
    const bg = info.bike, crank = info.crank, wheel = info.wheel;
    const Rh = bg.rearHub, F = bg.frontHub, B = bg.bb;
    const seatTop = [-46, -200], headTop = [96, -204], headBot = [104, -168], ttRear = [-40, -180];
    // drive: crown gear at the bottom bracket, lantern pinion at the rear hub, link chain
    const rb = 24, rr = 12;
    const ch = chainPath(B, rb + 3, Rh, rr + 3, crank);
    for (const [a, b] of ch) drawLinks(ctx, a, b, crank * (rb + 3), R);
    // rear lantern pinion
    line(ctx, G.circle(Rh[0], Rh[1], rr + 3, 20), 1 * R.lw, R.ink(0.75 * R.k), true);
    for (let i = 0; i < 8; i++) {
      const a = wheel + i * TAU / 8;
      line(ctx, G.circle(Rh[0] + Math.cos(a) * rr, Rh[1] + Math.sin(a) * rr, 2.2, 8), 0.9, R.ink(0.8 * R.k), true);
    }
    // beams
    beam(ctx, Rh, B, 8, R, { seed: 11 });
    beam(ctx, Rh, ttRear, 8, R, { seed: 12 });
    beam(ctx, B, seatTop, 10, R, { seed: 13, ext: 4 });
    beam(ctx, ttRear, headTop, 10, R, { seed: 14, ext: 6 });
    beam(ctx, B, headBot, 11, R, { seed: 15 });
    beam(ctx, [headTop[0] - 1, headTop[1] - 8], [headBot[0] + 1, headBot[1] + 6], 13, R, { seed: 16, noGrain: true });
    beam(ctx, headBot, F, 8, R, { seed: 17 });
    // rope lashing at the head joint
    for (let i = 0; i < 4; i++) {
      const p = M.mix2(headTop, headBot, 0.25 + i * 0.12);
      line(ctx, [[p[0] - 7, p[1] - 2], [p[0] + 7, p[1] + 3]], 0.9, R.ink(0.7 * R.k));
    }
    // crown gear at bottom bracket (turns with the crank)
    const g = gearPts(B[0], B[1], rb, 16, 5, crank);
    C.path(ctx, g, true);
    ctx.fillStyle = R.pat;
    ctx.fill();
    pen(ctx, g.concat([g[0]]), 1.2 * R.lw, R.ink(0.88 * R.k), { ta: 0.02, tb: 0.02, press: 0.25, seed: 21 });
    line(ctx, G.circle(B[0], B[1], rb - 5, 24), 0.9, R.ink(0.7 * R.k), true);
    for (let i = 0; i < 4; i++) {
      const a = crank + i * Math.PI / 2 + 0.4;
      line(ctx, [[B[0] + Math.cos(a) * 6, B[1] + Math.sin(a) * 6], [B[0] + Math.cos(a) * (rb - 5), B[1] + Math.sin(a) * (rb - 5)]], 1.2, R.ink(0.75 * R.k));
    }
    hatch(ctx, G.circle(B[0], B[1], rb - 5, 24), (x, y) => ((x - B[0]) + (y - B[1])) / 30 + 0.3, { sp: 3, thr: 0.5, col: R.ink(0.5 * R.k), w: 0.7, dash: 7, seed: 23 });
    // pegs at every joint
    for (const p of [Rh, ttRear, seatTop, headTop, headBot]) peg(ctx, p, 3.8, R);
    // handlebar: wooden cross-bar with turned grips
    beam(ctx, headTop, [92, -226], 7, R, { seed: 31, noGrain: true });
    beam(ctx, [80, -229], [124, -224], 7, R, { seed: 32, noGrain: true });
    line(ctx, G.ellipse(128, -224, 5, 4.5, 0.1, 12), 1.1, R.ink(0.8 * R.k), true);
    // saddle: leather over a wooden cradle, with rivets
    const sad = G.spline([[-80, -212], [-60, -218], [-30, -215], [-22, -210], [-42, -204], [-74, -204]], 5, true);
    C.path(ctx, sad, true);
    ctx.fillStyle = R.pat;
    ctx.fill();
    hatch(ctx, sad, (x, y) => (y + 218) / 14, { sp: 2.8, thr: 0.45, col: R.ink(0.55 * R.k), w: 0.7, dash: 8, seed: 33 });
    contour(ctx, sad, 1.5 * R.lw, R.ink(0.9 * R.k), 34, null, { wob: R.wob * 0.5, boil: R.boil });
    for (let i = 0; i < 5; i++) { ctx.fillStyle = R.ink(0.8 * R.k); ctx.beginPath(); ctx.arc(-72 + i * 11, -207, 1.1, 0, TAU); ctx.fill(); }
  }
  function woodCrank(ctx, info, far, R) {
    const bg = info.bike;
    const a = info.crank + (far ? Math.PI : 0);
    const B = bg.bb, p = [B[0] + Math.cos(a) * bg.crankLen, B[1] + Math.sin(a) * bg.crankLen];
    beam(ctx, B, p, far ? 6 : 7, R, { seed: far ? 41 : 42, noGrain: true });
    const ped = [[p[0] - 12, p[1] - 4], [p[0] + 12, p[1] - 4], [p[0] + 12, p[1] + 4], [p[0] - 12, p[1] + 4]];
    C.path(ctx, ped, true);
    ctx.fillStyle = R.pat;
    ctx.fill();
    hatch(ctx, ped, (x, y) => (y - p[1] + 4) / 8, { sp: 2.6, thr: 0.4, col: R.ink(0.55 * R.k), w: 0.7, dash: 6, seed: 43 });
    line(ctx, ped, 1.1 * R.lw, R.ink(0.85 * R.k), true);
    peg(ctx, p, 2.4, R);
    if (!far) peg(ctx, B, 4.2, R);
  }
  function drawBell(ctx, info, o, R) {
    const b = info.bike.bell, ring = o.bell || 0;
    const wig = Math.sin(ring * 40) * ring * 0.5;
    ctx.save();
    ctx.translate(b[0], b[1]);
    ctx.rotate(wig);
    const shape = G.spline([[-9, 2], [-8, -4], [-5, -9], [0, -11], [5, -9], [8, -4], [9, 2]], 4).concat([[10, 3], [-10, 3]]);
    C.path(ctx, shape, true);
    ctx.fillStyle = R.pat;
    ctx.fill();
    hatch(ctx, shape, (x) => (x + 9) / 18, { sp: 2.2, thr: 0.45, col: R.ink(0.7 * R.k), w: 0.7, dash: 5, seed: 51 });
    line(ctx, shape, 1.2 * R.lw, R.ink(0.9 * R.k), true);
    line(ctx, [[0, -11], [0, -15]], 1.2, R.ink(0.85 * R.k));
    ctx.fillStyle = R.ink(0.9 * R.k);
    ctx.beginPath();
    ctx.arc(Math.sin(ring * 30) * 4 * ring, 4.5, 1.8, 0, TAU);
    ctx.fill();
    ctx.restore();
    if (ring > 0.05) { // vibration strokes
      for (let k = 0; k < 3; k++) {
        const rr = 15 + k * 7 + (1 - ring) * 6;
        line(ctx, G.ellipse(b[0], b[1] - 4, rr, rr, 0, 8, -2.2, -1.4), 1.1, R.ink(0.7 * ring));
        line(ctx, G.ellipse(b[0], b[1] - 4, rr, rr, 0, 8, -1.75, -0.95), 1.1, R.ink(0.7 * ring));
      }
    }
  }

  // ------------------------------------------------- the pelican in ink ---
  const HEAD = new Set(['fish', 'pouch', 'pouchLine', 'crest', 'head', 'beak', 'beakLine', 'beakTip', 'eyeWhite', 'pupil', 'glint', 'lid', 'eyeLine']);
  const MOVING = new Set(['thighFar', 'legFar', 'footFar', 'leg', 'thigh', 'foot']);
  function inkPart(ctx, p, R, cfg) {
    const pts = p.pts;
    const far = cfg.far ? 0.62 : 1;
    const k = R.k * far;
    const shade = cfg.shade || bboxShade(pts, cfg.kv, cfg.ku, cfg.bias || 0);
    const seed = cfg.seed || 0;
    const org = MOVING.has(p.role) ? pts[0] : [0, 0];
    if (cfg.occ !== false) {
      C.path(ctx, pts, true);
      ctx.fillStyle = R.pat;
      ctx.globalAlpha = R.occ;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (cfg.after) cfg.after();
    if (cfg.hatch !== false) {
      hatch(ctx, pts, shade, { sp: cfg.sp || 3.8, thr: cfg.thr != null ? cfg.thr : 0.56, col: R.ink(0.62 * k), w: 0.85, dash: cfg.dash || 13, seed, ox: org[0], oy: org[1] });
      const sp = cfg.sp || 3.8, t2 = cfg.thr2 != null ? cfg.thr2 : 0.8;
      hatch(ctx, pts, shade, { sp, off: sp / 2, thr: t2, col: R.ink(0.6 * k), w: 0.8, dash: (cfg.dash || 13) * 0.8, seed: seed + 1, ox: org[0], oy: org[1] });
      if (t2 < 0.99) hatch(ctx, pts, shade, { sp, off: sp / 4, thr: t2 + 0.14, col: R.ink(0.55 * k), w: 0.75, dash: (cfg.dash || 13) * 0.6, seed: seed + 4, ox: org[0], oy: org[1] });
      if (cfg.cross) {
        // dark feathers: a second layer the other way
        ctx.save();
        ctx.translate(org[0], org[1]);
        ctx.scale(-1, 1);
        hatch(ctx, pts.map(([x, y]) => [-(x - org[0]), y - org[1]]), () => 1, { sp: 4, thr: 0.5, col: R.ink(0.45 * k), w: 0.75, dash: 10, seed: seed + 2 });
        ctx.restore();
      }
    }
    contour(ctx, pts, (cfg.lw || 2.0) * R.lw * (cfg.far ? 0.75 : 1), R.ink(0.92 * k), seed + 5, shade, { wob: R.wob, boil: R.boil + seed });
    if (cfg.pent) {
      const P = G.resample(pts.concat([pts[0]]), 5), n = P.length;
      const i0 = Math.floor(PEL.hash(seed, 17) * n), len = Math.floor(n * 0.4);
      const seg = [];
      for (let i = 0; i < len; i++) { const q = P[(i0 + i) % n]; seg.push([q[0] + 2.2, q[1] - 1.6]); }
      line(ctx, G.wobble(seg, 1.4, seed + 3, 0.03), 0.8, R.ink(0.38 * k));
    }
  }
  const CFG = {
    thighFar: { far: true, thr: 0.4, seed: 101 }, legFar: { far: true, thr: 0.45, lw: 1.6, seed: 103 }, footFar: { far: true, hatch: false, lw: 1.3, seed: 105 },
    tail: { thr: 0.42, thr2: 0.66, seed: 111, kv: 0.8, ku: 0.2, pent: true },
    neck: { thr: 0.5, thr2: 0.72, seed: 113, kv: 0.3, ku: 0.75, pent: true },
    body: { thr: 0.46, thr2: 0.68, seed: 115, lw: 2.4, pent: true },
    thigh: { thr: 0.45, thr2: 0.7, seed: 117 }, leg: { thr: 0.42, thr2: 0.7, lw: 1.8, seed: 119 }, foot: { hatch: false, lw: 1.5, seed: 121 },
    wing: { thr: 0.5, thr2: 0.72, seed: 123, lw: 2.1, pent: true }, wingtip: { thr: -1, thr2: 0.2, cross: true, seed: 125, sp: 3, lw: 1.6 },
    crest: { thr: 0.5, seed: 127, lw: 1.4 }, head: { thr: 0.62, thr2: 0.8, seed: 129, kv: 0.7, ku: 0.3, pent: true },
    beak: { thr: 0.7, thr2: 0.86, seed: 131, kv: 0.85, ku: 0.15, lw: 1.8, pent: true }, beakTip: { thr: -1, thr2: 0.2, seed: 133, sp: 2.6, lw: 1.3 },
    pouch: { thr: 0.5, thr2: 0.72, seed: 135, kv: 0.9, ku: 0.1, lw: 1.9, pent: true },
    lid: { hatch: false, lw: 1.2, seed: 137 },
  };
  function drawFishInk(ctx, parts, R) {
    for (const p of parts) {
      const b = G.bounds(p.pts);
      const isTail = b.w < 40;
      line(ctx, wob(p.pts, R.wob * 0.5, R.boil + 61), 1.2 * R.lw, R.ink(0.72 * R.k), true);
      if (!isTail) {
        // scales as a lattice of small arcs, gill, eye, fin
        ctx.save();
        C.path(ctx, p.pts, true);
        ctx.clip();
        for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) {
          const sx = b.x0 + 22 + i * 8 + (j % 2) * 4, sy = b.y0 + 4 + j * 6.5;
          line(ctx, G.ellipse(sx, sy, 3.5, 3.5, 0, 6, -0.4 * Math.PI, 0.4 * Math.PI), 0.6, R.ink(0.5 * R.k));
        }
        hatch(ctx, p.pts, (x, y) => (y - b.y0) / b.h, { sp: 2.8, thr: 0.62, col: R.ink(0.45 * R.k), w: 0.6, dash: 8, seed: 62 });
        ctx.restore();
        line(ctx, G.ellipse(b.x0 + 18, b.y0 + b.h * 0.45, 4, 9, 0.15, 10, -1.3, 1.3), 0.9, R.ink(0.7 * R.k));
        ctx.fillStyle = R.ink(0.8 * R.k);
        ctx.beginPath();
        ctx.arc(b.x0 + 9, b.y0 + b.h * 0.38, 1.6, 0, TAU);
        ctx.fill();
      } else {
        for (let i = 1; i < 4; i++) line(ctx, [[b.x0 + 2, (b.y0 + b.y1) / 2], [b.x1 - 1, b.y0 + i * b.h / 4]], 0.6, R.ink(0.5 * R.k));
      }
    }
  }
  // R: { pat, occ, k, lw, wob, boil, ink }
  function inkPelican(ctx, o, R, opt = {}) {
    const { parts, info } = PEL.pelican.parts(o);
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    R.pat.setTransform(new DOMMatrix().translate(-R.pan - o.x, -o.y));
    let stage = 'back';
    const fishParts = parts.filter((p) => p.role === 'fish');
    const drawn = new Set();
    for (const p of parts) {
      const r = p.role;
      if (r === 'crankFar') { if (!drawn.has('cf')) { woodCrank(ctx, info, true, { ...R, k: R.k * 0.6 }); drawn.add('cf'); } continue; }
      if (r === 'pedalFar') continue;
      if (r === 'tire' && !drawn.has('wh')) {
        drawn.add('wh');
        stage = 'wheels';
        if (opt.beforeWheels) opt.beforeWheels(info);
        woodWheel(ctx, info.bike.rearHub, info.wheel, R, 71);
        woodWheel(ctx, info.bike.frontHub, info.wheel, R, 72);
        continue;
      }
      if (stage === 'wheels' && (r === 'tire' || r === 'rim' || r === 'spoke' || r === 'hub')) continue;
      if (r === 'frame' || r === 'wood') { if (!drawn.has('fr')) { drawn.add('fr'); stage = 'frame'; woodFrame(ctx, info, R); if (opt.afterFrame) opt.afterFrame(info); } continue; }
      if (stage === 'frame' && ['bar', 'saddle', 'chainring', 'chain', 'rack'].includes(r)) continue;
      if (r === 'neck') stage = 'pel';
      if (r === 'bodyShade') continue;
      if (r === 'crank') { if (!drawn.has('cr')) { drawn.add('cr'); stage = 'front'; woodCrank(ctx, info, false, R); drawBell(ctx, info, o, R); } continue; }
      if (stage === 'front' && (r === 'pedal' || r === 'hub' || r === 'bell')) continue;
      if (r === 'fish') continue;
      if (r === 'featherLine' || r === 'pouchLine' || r === 'beakLine' || r === 'eyeLine') {
        pen(ctx, wob(p.pts, R.wob * 0.7, R.boil + 81), (r === 'eyeLine' ? 2.2 : 1.3) * R.lw, R.ink(0.85 * R.k), { seed: 81 });
        continue;
      }
      if (r === 'eyeWhite') {
        C.path(ctx, p.pts, true); ctx.fillStyle = R.pat; ctx.fill();
        line(ctx, wob(p.pts, 0.3, R.boil + 91), 1.3 * R.lw, R.ink(0.9 * R.k), true);
        continue;
      }
      if (r === 'pupil') { C.path(ctx, p.pts, true); ctx.fillStyle = R.ink(0.95 * R.k); ctx.fill(); continue; }
      if (r === 'glint') { C.path(ctx, p.pts, true); ctx.fillStyle = R.pat; ctx.fill(); continue; }
      if (!p.fill) continue;
      const cfg = CFG[r] || { thr: 0.65, seed: 140 };
      if (r === 'pouch') {
        inkPart(ctx, p, R, { ...cfg, after: () => drawFishInk(ctx, fishParts, R) });
        // stretch lines of the pouch skin
        const b = G.bounds(p.pts);
        ctx.save();
        C.path(ctx, p.pts, true);
        ctx.clip();
        for (let i = 0; i < 4; i++) line(ctx, G.quad([b.x0 + 20 + i * 18, b.y0 + 10], [b.x0 + 60 + i * 20, b.y1 - 8 - i * 3], [b.x1 - 10, b.y0 + 30 + i * 6], 10), 0.6, R.ink(0.4 * R.k));
        ctx.restore();
        continue;
      }
      if (r === 'body') {
        inkPart(ctx, p, R, cfg);
        // small feather scallops on the back
        const b = G.bounds(p.pts);
        for (let i = 0; i < 9; i++) {
          const px = b.x0 + 40 + i * 15, py = b.y0 + 16 + (i % 3) * 7;
          line(ctx, G.ellipse(px, py, 6, 4, -0.15, 6, 0.1, Math.PI - 0.1), 0.8, R.ink(0.45 * R.k));
        }
        continue;
      }
      if (r === 'wing') {
        inkPart(ctx, p, R, cfg);
        const b = G.bounds(p.pts);
        if (b.w > 120) { // folded wing: rows of covert feathers
          ctx.save();
          C.path(ctx, p.pts, true);
          ctx.clip();
          for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
            const px = b.x1 - 20 - i * 17 - row * 8, py = b.y0 + 14 + row * 12 + i * 1.8;
            line(ctx, G.ellipse(px, py, 7, 5, 0.2, 6, 0.2, Math.PI - 0.2), 0.75, R.ink(0.5 * R.k));
          }
          ctx.restore();
        }
        continue;
      }
      inkPart(ctx, p, R, cfg);
    }
    ctx.restore();
    return info;
  }
  // faint construction under-drawing (drawn over everything, very light)
  function construction(ctx, o, info, R, a) {
    if (a <= 0.01) return;
    const S = info.bike.saddle;
    ctx.save();
    ctx.translate(o.x, o.y);
    const c = (al) => INKF(al * a);
    const wb = (pts, sd) => G.wobble(G.resample(pts, 6), 1.2, sd, 0.03);
    line(ctx, wb(G.ellipse(S[0] + 26, S[1] - 58, 100, 64, -0.14, 50), 1), 0.8, c(0.5), true);
    line(ctx, wb(G.ellipse(S[0] + 18, S[1] - 54, 92, 58, -0.1, 50), 2), 0.7, c(0.35), true);
    const hc = info.headCenter;
    line(ctx, wb(G.circle(hc[0] + 2, hc[1] + 1, 36, 30), 3), 0.8, c(0.5), true);
    line(ctx, wb([[hc[0] - 40, hc[1] - 6], [info.beakTip[0] + 24, info.beakTip[1] + 10]], 4), 0.7, c(0.4));
    line(ctx, wb(G.ellipse(info.pouchCenter[0], info.pouchCenter[1] + 4, 60, 26, 0.22, 30), 5), 0.7, c(0.35), true);
    // gesture line of the neck and body axis
    line(ctx, wb(G.cubic([S[0] + 84, S[1] - 84], [S[0] + 136, S[1] - 116], [S[0] + 70, S[1] - 160], [hc[0] - 8, hc[1] + 20], 14), 6), 0.8, c(0.45));
    line(ctx, wb([[S[0] - 120, S[1] - 30], [S[0] + 140, S[1] - 78]], 7), 0.7, c(0.35));
    // compass circles + centre crosses on the wheels
    for (const hub of [info.bike.rearHub, info.bike.frontHub]) {
      line(ctx, G.circle(hub[0], hub[1], 84, 60), 0.6, c(0.35), true);
      line(ctx, [[hub[0] - 96, hub[1]], [hub[0] + 96, hub[1]]], 0.6, c(0.3));
      line(ctx, [[hub[0], hub[1] - 96], [hub[0], hub[1] + 14]], 0.6, c(0.3));
    }
    // frame triangle construction, lines overshooting the joints
    const B = info.bike.bb;
    line(ctx, [[B[0] - 18, B[1] + 34], [-46 + 6, -200 - 30]], 0.6, c(0.35));
    line(ctx, [[-40 - 30, -180 + 5], [96 + 30, -204 - 5]], 0.6, c(0.35));
    line(ctx, [[B[0] - 16, B[1] + 13], [104 + 18, -168 - 14]], 0.6, c(0.35));
    ctx.restore();
  }

  // -------------------------------------------------------------- hand -----
  // a writing hand holding a quill, seen from the thumb side. Local coords: nib at (0,0)
  const HAND = (() => {
    const q = [Math.cos(-0.95), Math.sin(-0.95)], qn = [-q[1], q[0]]; // quill dir; qn → lower-right side
    const Q = (s, n = 0) => [q[0] * s + qn[0] * n, q[1] * s + qn[1] * n];
    const vane = [];
    for (let i = 0; i <= 22; i++) { const u = i / 22, s = 104 + u * 150; vane.push(Q(s, -Math.sin(Math.PI * Math.pow(u, 0.62)) * 18 * (1 - u * 0.3))); }
    for (let i = 22; i >= 0; i--) { const u = i / 22, s = 110 + u * 144; vane.push(Q(s, Math.sin(Math.PI * Math.pow(u, 0.8)) * 8)); }
    // finger: open outline (base end left open so it melts into the palm), closed fill polygon
    const finger = (ctrl, w0, w1, joints = []) => {
      const cl = G.spline(ctrl, 6), n = cl.length;
      const wf = (u) => M.lerp(w0, w1, Math.pow(u, 0.8)) + joints.reduce((acc, j) => acc + 1.6 * Math.exp(-Math.pow((u - j) / 0.05, 2)), 0);
      const body = G.tube(cl, wf);
      const L = body.slice(0, n), R = body.slice(n).reverse();
      const a = cl[0], b = cl[1], th = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const cap = G.ellipse(a[0], a[1], w0 / 2, w0 / 2, 0, 10, th + Math.PI / 2, th + Math.PI * 1.5);
      return L.reverse().concat(cap).concat(R);
    };
    const palm = G.spline([[60, -70], [96, -74], [130, -64], [150, -46], [156, -10], [152, 22], [130, 38], [102, 42], [78, 30], [60, 6], [52, -30]], 5, true);
    const curls = [
      G.spline([[26, -16], [40, -24], [54, -14], [52, 4], [36, 8], [24, -2]], 4, true),
      G.spline([[42, 4], [58, -4], [74, 6], [72, 24], [54, 28], [42, 18]], 4, true),
      G.spline([[64, 22], [82, 16], [98, 26], [94, 42], [76, 44], [64, 34]], 4, true),
    ];
    const index = finger([[11, -30], [17, -44], [29, -60], [48, -70], [74, -66]], 12, 18, [0.3, 0.62]);
    const thumb = finger([[18, -13], [36, -6], [56, 4], [82, 16], [112, 24]], 15, 30, [0.36]);
    const cuff = G.spline([[146, -62], [164, -66], [180, -64], [186, -10], [184, 46], [166, 48], [150, 40], [154, -10]], 4, true);
    const sleeve = [[178, -66], [206, -76], [240, -80], [276, -78], [280, 66], [240, 66], [208, 60], [182, 48]];
    return { q, qn, Q, vane, palm, curls, index, thumb, cuff, sleeve, occ: [palm, ...curls, index, thumb, cuff, vane] };
  })();
  const HS = 1.12; // hand scale
  const HOX = 100, HOY = 330; // origin inside the hand canvas
  function buildHand() {
    const c = C.make(560, 440), x = c.getContext('2d');
    x.translate(HOX, HOY);
    x.scale(HS, HS);
    x.lineJoin = 'round';
    x.lineCap = 'round';
    const h = HAND, Q = h.Q;
    const knock = (pts) => { x.save(); C.path(x, pts, true); x.globalCompositeOperation = 'destination-out'; x.fill(); x.restore(); };
    const form = (pts, shade, seed, o = {}) => {
      knock(pts);
      hatch(x, pts, shade, { sp: 3.1, thr: o.thr != null ? o.thr : 0.58, col: INK(0.62), w: 0.8, dash: 9, seed });
      hatch(x, pts, shade, { sp: 3.1, off: 1.55, thr: o.thr2 != null ? o.thr2 : 0.8, col: INK(0.58), w: 0.75, dash: 7, seed: seed + 1 });
      if (o.open) {
        const P = G.wobble(G.resample(pts, 3), 0.5, seed, 0.05);
        pen(x, P, o.lw || 1.8, INK(0.94), { seed, wf: P.map(([a, b]) => 0.5 + 0.95 * M.clamp(shade(a, b))), ta: 0.06, tb: 0.06 });
      } else contour(x, pts, o.lw || 1.8, INK(0.94), seed + 2, shade);
    };
    // trailing sleeve: puffed, with folds, fading out like an unfinished sketch
    const fade = (a) => {
      const g = x.createLinearGradient(180, 0, 285, 0);
      g.addColorStop(0, INK(a));
      g.addColorStop(0.55, INK(a * 0.45));
      g.addColorStop(1, INK(0));
      return g;
    };
    pen(x, G.spline([[178, -66], [206, -76], [240, -80], [268, -76]], 8), 1.7, fade(0.85), { seed: 301, ta: 0.05, tb: 0.6 });
    pen(x, G.spline([[182, 48], [208, 60], [240, 66], [276, 64]], 8), 2.1, fade(0.85), { seed: 302, ta: 0.05, tb: 0.6 });
    for (let i = 0; i < 4; i++) {
      const y0 = -44 + i * 26;
      pen(x, G.spline([[190, y0], [206, y0 + 8 - i * 2], [226, y0 + 4], [252, y0 - 4 + i * 3]], 6), 1.1, fade(0.65), { seed: 310 + i, ta: 0.2, tb: 0.5 });
    }
    hatch(x, h.sleeve, (px, py) => (py + 20) / 100 + Math.sin(px * 0.09) * 0.14, { sp: 3.6, thr: 0.5, col: fade(0.55), w: 0.8, dash: 11, seed: 311 });
    const sh = (y0, hgt, kx = 0.2, x0 = 0, wd = 160) => (px, py) => (py - y0) / hgt * (1 - kx) + (px - x0) / wd * kx;
    // back of the hand
    form(h.palm, sh(-74, 116, 0.25, 52, 104), 401, { thr: 0.6 });
    for (let i = 0; i < 3; i++) line(x, G.quad([74 + i * 6, -66 + i * 4], [112, -58 + i * 8], [148, -46 + i * 10], 8), 0.7, INK(0.35)); // tendons
    line(x, G.ellipse(72, -70, 9, 4.5, -0.1, 8, -2.7, -0.4), 1.1, INK(0.65)); // knuckle
    line(x, G.ellipse(90, -70, 8, 4, -0.1, 8, -2.7, -0.4), 0.9, INK(0.5));
    line(x, G.ellipse(146, -50, 6, 4, 0, 8, -3, -0.3), 0.9, INK(0.6)); // wrist bone
    // curled middle / ring / little fingers, tucked into shadow
    h.curls.slice().reverse().forEach((cp, i) => form(cp, sh(-24 + (2 - i) * 20, 40, 0.3, 20, 80), 411 + i * 3, { thr: 0.35, thr2: 0.62, lw: 1.7 }));
    // quill shaft and nib (under the index finger, over the curled fingers)
    pen(x, [Q(6, 0), Q(110, 0)], 1.7, INK(0.92), { seed: 320, ta: 0.05, tb: 0.05 });
    line(x, [Q(0, 0), Q(30, -2.6)], 1.1, INK(0.9));
    line(x, [Q(0, 0), Q(30, 2.6)], 1.1, INK(0.9));
    line(x, [Q(3, 0), Q(11, 0)], 0.8, INK(0.9));
    x.fillStyle = INK(0.95);
    x.beginPath(); x.moveTo(...Q(0, 0)); x.lineTo(...Q(9, -1.8)); x.lineTo(...Q(9, 1.8)); x.fill();
    // index finger arched over the quill: nail + joint creases
    form(h.index, sh(-76, 50, 0.1, 10, 70), 431, { thr: 0.6, lw: 1.8, open: true });
    line(x, G.ellipse(15, -36, 5.6, 3.4, -1.15, 10, -3.0, 0.3), 1.1, INK(0.85));
    for (const [px, py, a] of [[24, -53, -0.6], [42, -68, -0.2]]) line(x, G.ellipse(px, py, 3, 7.5, a, 8, -1.3, 1.3), 0.9, INK(0.65));
    // thumb in front, pressing the quill
    form(h.thumb, sh(-18, 46, 0.1, 18, 90), 441, { thr: 0.55, lw: 2, open: true });
    line(x, G.ellipse(23, -16, 6.5, 4, 0.35, 10, -3.0, -0.1), 1.1, INK(0.85)); // thumbnail
    line(x, G.ellipse(46, -2, 3.5, 8, 0.4, 8, -1.3, 1.3), 0.9, INK(0.6)); // joint crease
    // quill over the knuckle, with its feather vane
    knock(h.vane);
    for (let i = 0; i < 70; i++) {
      const s = 108 + i * 2.1, side = i % 2 ? 1 : -1;
      const u = (s - 104) / 150;
      const wv = side < 0 ? Math.sin(Math.PI * Math.pow(M.clamp(u), 0.62)) * 18 * (1 - u * 0.3) : Math.sin(Math.PI * Math.pow(M.clamp(u), 0.8)) * 8;
      if (wv < 2) continue;
      const a = Q(s, 0), b = Q(s + wv * 0.85, side * wv);
      const gap = PEL.hash(i, 9) < 0.14;
      line(x, gap ? [a, M.mix2(a, b, 0.55)] : [a, b], 0.6, INK(0.55));
    }
    contour(x, h.vane, 1.2, INK(0.85), 451, null);
    pen(x, [Q(80, 0), Q(262, 0)], 1.5, INK(0.92), { seed: 452, ta: 0.02, tb: 0.12 });
    // linen cuff with a gathered ruffle
    const csh = (px, py) => (py + 64) / 112 * 0.8 + (px - 146) / 40 * 0.3;
    form(h.cuff, csh, 461, { thr: 0.6, lw: 1.6 });
    const ruf = [];
    for (let i = 0; i <= 16; i++) { const u = i / 16; ruf.push([148 + u * 8 + (i % 2 ? -6 : 3), -64 + u * 108]); }
    pen(x, G.spline(ruf, 3), 1.5, INK(0.9), { seed: 462 });
    for (let i = 0; i < 6; i++) line(x, G.quad([158 + i * 4, -60 + i * 2], [166 + i * 3, -8], [160 + i * 4, 42 - i], 8), 0.8, INK(0.55));
    return c;
  }

  // ---------------------------------------------- dynamic study program -----
  // everything in PAGE coordinates (the page stops at pan = PSTOP)
  let PROG = null, GEO = null;
  function buildProgram() {
    const { parts, info } = PEL.pelican.parts({ crank: 0, fish: 'fresh' });
    const pg = (p) => [p[0] + AX + PSTOP, p[1] + AY];
    const bt = pg(info.beakTip), pc = pg(info.pouchCenter), fh = pg(info.bike.frontHub), hc = pg(info.headCenter), eye = pg(info.eye);
    const all = G.bounds(parts.flatMap((p) => p.pts));
    const x0 = all.x0 + AX + PSTOP, x1 = all.x1 + AX + PSTOP, yTop = all.y0 + AY;
    const side = Math.max(x1 - x0, AY - yTop) + 22;
    const sqX0 = (x0 + x1) / 2 - side / 2, sqY1 = AY + 5, sqY0 = sqY1 - side;
    const cr = side * 0.607, cc = [(x0 + x1) / 2, sqY1 - cr];
    const shoulder = pg([34, -296]);
    GEO = { bt, pc, fh, hc, eye, sqX0, sqY0, sqY1, side, cr, cc, shoulder, x0, x1, yTop };
    const P = [];
    // strokes: {pts, t0, t1, w, a, hand, kind}
    const add = (pts, t0, t1, o = {}) => P.push({ pts, t0, t1, w: o.w || 1.4, a: o.a || 0.9, hand: o.hand !== false, kind: o.kind || 'line', txt: o.txt, size: o.size, col: o.col });
    // --- t 1.2: annotation letters a, b, c with leader lines
    const la = [[bt[0] + 8, bt[1] - 8], [bt[0] + 52, bt[1] - 50]];
    add(G.quad(la[0], [bt[0] + 34, bt[1] - 22], la[1], 10), 1.2, 1.34, { w: 1.1 });
    add([[la[1][0] + 4, la[1][1] - 6], [la[1][0] + 20, la[1][1] - 6]], 1.36, 1.52, { kind: 'letter', txt: 'a', size: 30 });
    const lb = [[pc[0] + 6, pc[1] + 12], [pc[0] + 66, pc[1] + 84]];
    add(G.quad(lb[0], [pc[0] + 48, pc[1] + 34], lb[1], 10), 1.62, 1.76, { w: 1.1 });
    add([[lb[1][0] + 4, lb[1][1] + 18], [lb[1][0] + 20, lb[1][1] + 18]], 1.78, 1.94, { kind: 'letter', txt: 'b', size: 30 });
    const lc = [[fh[0] + 16, fh[1] - 14], [fh[0] + 124, fh[1] - 70]];
    add(G.quad(lc[0], [fh[0] + 80, fh[1] - 30], lc[1], 10), 2.02, 2.16, { w: 1.1 });
    add([[lc[1][0] + 4, lc[1][1] + 4], [lc[1][0] + 20, lc[1][1] + 4]], 2.18, 2.32, { kind: 'letter', txt: 'c', size: 30 });
    // --- t 2.4: measurement & proportion lines
    const mx = x1 + 104;
    add([[mx, yTop - 4], [mx, sqY1 + 2]], 2.4, 2.72, { w: 1.3 });
    for (let i = 0; i <= 8; i++) {
      const y = M.lerp(yTop, AY, i / 8);
      add([[mx - 8, y], [mx + 8, y]], 2.74 + i * 0.022, 2.76 + i * 0.022, { w: 1, hand: false });
    }
    add([[mx + 14, yTop + 6], [mx + 30, yTop + 6]], 2.95, 3.05, { kind: 'letter', txt: '8', size: 22, hand: false });
    for (const [y, d] of [[eye[1], 0], [pg([0, -210])[1], 0.06], [fh[1], 0.12]]) add([[mx - 10, y], [x0 - 26, y]], 2.78 + d, 3.08 + d, { w: 0.8, a: 0.55, hand: false });
    const apex = pg([46, -430]);
    add([apex, pg([-122, 4])], 2.9, 3.14, { w: 0.8, a: 0.55, hand: false });
    add([apex, pg([122, 4])], 2.96, 3.2, { w: 0.8, a: 0.55, hand: false });
    add([pg([-200, -78]), pg([200, -78])], 3.04, 3.24, { w: 0.7, a: 0.45, hand: false });
    add(G.circle(hc[0], hc[1], 42, 40), 3.0, 3.28, { w: 0.8, a: 0.55, hand: false });
    add([[hc[0] - 52, hc[1]], [hc[0] + 52, hc[1]]], 3.2, 3.3, { w: 0.7, a: 0.5, hand: false });
    // --- t 3.6: the circle (by hand) and the square (ruled)
    const circ = [];
    for (let i = 0; i <= 96; i++) { const a = -(i / 96) * TAU * 1.03 + 0.15; circ.push([cc[0] + Math.cos(a) * cr * (1 + 0.004 * Math.sin(i * 0.3)), cc[1] + Math.sin(a) * cr]); }
    add(circ, 3.6, 4.28, { w: 1.7, kind: 'circle' });
    const sq = [[sqX0, sqY0], [sqX0 + side, sqY0], [sqX0 + side, sqY1], [sqX0, sqY1]];
    for (let i = 0; i < 4; i++) {
      const a = sq[i], b = sq[(i + 1) % 4], dx = Math.sign(b[0] - a[0]) * 14, dy = Math.sign(b[1] - a[1]) * 14;
      add([[a[0] - dx * 0.5, a[1] - dy * 0.5], [b[0] + dx, b[1] + dy]], 4.3 + i * 0.12, 4.42 + i * 0.12, { w: 1.6, hand: false });
    }
    // --- t 4.9: the label, written right-to-left in mirror script
    const lw = 360, lxR = cc[0] + lw / 2, ly = cc[1] - cr - 26;
    add([[lxR, ly], [lxR - lw, ly]], 4.95, 5.62, { kind: 'label', txt: 'Pelicano Vitruviano', size: 42 });
    GEO.label = { lxR, ly, lw };
    // Chinese margin note (a later reader)
    GEO.note = { x: cc[0] - cr - 52, y: sqY0 - 10 }; // left margin: it slides away from the rider as the page pans on
    // --- ornithopter wings: hand sketches on the frame (rig coords → page)
    PROG = P;
  }
  // an outstretched pelican wing: straight leading edge, scalloped secondaries,
  // separated black primaries ("fingers"). Returns outline + detail strokes (rig-local)
  function wingShape(len, ang, root) {
    const c = Math.cos(ang), s = Math.sin(ang);
    let n = [-s, c];
    if (n[0] * -0.6 + n[1] * 0.8 < 0) n = [s, -c]; // trailing side faces down/back
    const P = (u, v) => [root[0] + c * u * len + n[0] * v, root[1] + s * u * len + n[1] * v];
    const lead = G.spline([P(0, -16), P(0.22, -20), P(0.44, -21), P(0.62, -15), P(0.82, -8), P(1, 0)], 6);
    const trail = [];
    for (let i = 0; i < 6; i++) { // primaries: separated fingers
      const u = 1 - i * 0.062, v = 2 + i * 8.5;
      trail.push(P(u, v - 2), P(u - 0.01, v + 3), P(u - 0.1, v + 5));
    }
    for (let i = 0; i < 7; i++) { // secondaries
      const u = 0.56 - i * 0.075;
      trail.push(P(u, 56), P(u - 0.04, 49));
    }
    trail.push(P(0.02, 40), P(0, 26));
    const outline = lead.concat(G.spline(trail, 2));
    const details = [];
    details.push(G.spline([P(0.04, 4), P(0.3, 2), P(0.55, -2), P(0.75, 0)], 6)); // covert row
    details.push(G.spline([P(0.06, 18), P(0.3, 20), P(0.56, 16)], 6));
    for (let i = 0; i < 6; i++) details.push([P(0.52 + i * 0.02, -8 + i * 3), P(1 - i * 0.062 - 0.01, 2 + i * 8.5)]);
    return { outline, details, P };
  }
  function drawGhost(ctx, k, R, crank0) {
    if (k <= 0) return;
    ctx.save();
    ctx.translate(AX + PSTOP, AY); // already in page coordinates
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const sh = [34, -296];
    const col = (a) => INKM(a);
    // wings raised and wings level, on both sides — like the man's arms
    const sets = [[-1.86, 0.75, 0.98], [-2.3, 0.55, 0.94], [0.1, 0.72, 0.96], [Math.PI - 0.06, 0.55, 0.96]];
    sets.forEach(([ang, al, lf], i) => {
      const kk = M.clamp(k * 1.7 - i * 0.2);
      if (kk <= 0) return;
      const len = GEO.cr * lf;
      const w = wingShape(len, ang, sh);
      const o = G.wobble(G.resample(w.outline.concat([w.outline[0]]), 4), 0.7, i + 7, 0.04);
      line(ctx, G.partial(o, kk), 1.15, col(al));
      if (kk >= 1) {
        // dark primaries hatched, feather shafts
        hatch(ctx, w.outline, (x, y) => Math.hypot(x - sh[0], y - sh[1]) / len, { sp: 3.4, thr: 0.66, col: col(al * 0.55), w: 0.7, dash: 9, seed: 700 + i });
        for (const d of w.details) line(ctx, d, 0.7, col(al * 0.6));
      }
    });
    // extra legs in a second pedal position
    const kl = M.clamp(k * 1.6 - 0.6);
    if (kl > 0) {
      const { parts } = PEL.pelican.parts({ crank: crank0 + Math.PI * 0.95, fish: 'fresh' });
      for (const p of parts) {
        if (!['leg', 'thigh', 'foot', 'legFar', 'thighFar', 'footFar', 'crank', 'pedal'].includes(p.role)) continue;
        const pts = p.fill ? p.pts.concat([p.pts[0]]) : p.pts;
        line(ctx, G.partial(G.wobble(G.resample(pts, 5), 0.7, 33, 0.05), kl), p.fill ? 1.2 : 2.6, col(p.role.endsWith('Far') ? 0.45 : 0.75));
      }
    }
    // the navel: centre of the circle, a compass prick
    ctx.fillStyle = col(0.7);
    ctx.beginPath();
    ctx.arc(GEO.cc[0] - AX - PSTOP, GEO.cc[1] - AY, 1.8, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  // ornithopter wing (rig-local or page-local), draw-on progress k, flap angle
  // crumple: 0..1 folds the ribs (after the crash)
  function orniWing(ctx, hinge, ang, k, R, far, crumple = 0) {
    if (k <= 0) return;
    const len = 270, c = Math.cos(ang), s = Math.sin(ang), n = [s, -c]; // membrane on the rear side
    const P = (u, v) => [hinge[0] + c * u + n[0] * v, hinge[1] + s * u + n[1] * v];
    const col = (a) => R.ink(a * (far ? 0.6 : 1));
    const bend = crumple * 0.5;
    const Pc = (u, v) => { // bend the outer half when crumpled
      if (u < len * 0.5 || !crumple) return P(u, v);
      const a = (u - len * 0.5) / (len * 0.5) * bend;
      const uu = len * 0.5 + (u - len * 0.5) * Math.cos(a) - v * Math.sin(a) * 0.3, vv = v * Math.cos(a) + (u - len * 0.5) * Math.sin(a);
      return P(uu, vv);
    };
    const spar = [Pc(0, 0), Pc(len * 0.35, -7), Pc(len * 0.7, -5), Pc(len, 6)];
    const ribs = [];
    for (let i = 0; i < 6; i++) {
      const u0 = 0.06 + i * 0.17, tipU = 0.12 + i * 0.172;
      const depth = (100 - i * 12) * (1 - crumple * 0.5);
      ribs.push(G.quad(Pc(len * u0, -2), Pc(len * (u0 + 0.05), depth * 0.45), Pc(len * tipU - 8, depth), 8));
    }
    const edge = [];
    for (let i = 0; i < 6; i++) {
      const a = ribs[i][ribs[i].length - 1], b = i < 5 ? ribs[i + 1][ribs[i + 1].length - 1] : Pc(len, 6);
      const m = M.mix2(a, b, 0.5);
      edge.push(...G.quad(a, [m[0] - n[0] * 16, m[1] - n[1] * 16], b, 8));
    }
    const k1 = M.clamp(k / 0.3), k2 = M.clamp((k - 0.3) / 0.4), k3 = M.clamp((k - 0.7) / 0.3);
    if (k3 > 0) {
      const mem = G.spline(spar, 6).slice().reverse().concat(ribs[0].slice()).concat(edge);
      C.path(ctx, mem, true);
      ctx.fillStyle = R.pat;
      ctx.globalAlpha = 0.75 * k3;
      ctx.fill();
      ctx.globalAlpha = 1;
      hatch(ctx, mem, (x, y) => 0.4 + 0.6 * Math.abs(((x - hinge[0]) * n[0] + (y - hinge[1]) * n[1]) / 110), { sp: 3.6, thr: 0.55 + (1 - k3) * 0.6, col: col(0.5), w: 0.75, dash: 11, seed: far ? 811 : 812 });
    }
    pen(ctx, G.partial(G.spline(spar, 8), k1), 2.8 * R.lw, col(0.92), { seed: 813 });
    pen(ctx, G.partial(G.spline(spar.map(([x, y]) => [x + n[0] * 5, y + n[1] * 5]), 8), k1), 1.2 * R.lw, col(0.75), { seed: 814 });
    ribs.forEach((r, i) => { const kk = M.clamp(k2 * 6 - i); if (kk > 0) pen(ctx, G.partial(r, kk), 1.3 * R.lw, col(0.85), { seed: 820 + i }); });
    if (k3 > 0) line(ctx, G.partial(edge, k3), 1.1 * R.lw, col(0.8));
    if (k1 > 0.3) {
      for (let i = 1; i < 4; i++) { const p = Pc(len * i * 0.25, -6); line(ctx, G.circle(p[0], p[1], 3.2, 8), 1, col(0.8), true); } // spar joints
      if (k2 > 0.5) line(ctx, [Pc(len * 0.5, -6), [hinge[0] + 60, hinge[1] + 40]], 0.8, col(0.55)); // control cord
    }
  }

  // ink blot (page coords): lobed pool, tadpole splashes and droplets
  function drawBlot(ctx, cx, cy, k, seed) {
    if (k <= 0) return;
    const r = PEL.rng(seed);
    const g = E.outCubic(M.clamp(k * 1.5));
    const R0 = 44 * g;
    const lobes = [];
    for (let i = 0; i < 8; i++) lobes.push([r() * TAU, 0.25 + r() * 0.55, 0.12 + r() * 0.16]);
    const blob = [];
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * TAU;
      let q = 0.72 + 0.4 * PEL.fbm(Math.cos(a) * 2.2 + 3, Math.sin(a) * 2.2 + 5, 3, seed);
      for (const [la, amp, wd] of lobes) { let d = Math.abs(a - la); d = Math.min(d, TAU - d); q += amp * Math.exp(-Math.pow(d / wd, 2)); }
      blob.push([cx + Math.cos(a) * q * R0, cy + Math.sin(a) * q * R0 * 0.9]);
    }
    ctx.save();
    C.path(ctx, blob.map(([x, y]) => [cx + (x - cx) * 1.1, cy + (y - cy) * 1.1]), true);
    ctx.fillStyle = 'rgba(110,62,26,0.16)'; // bleed halo
    ctx.fill();
    C.path(ctx, blob, true);
    ctx.fillStyle = 'rgba(30,15,6,0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(16,8,3,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // tadpole splashes: drop + thin tail pointing back at the pool
    for (const [la, amp] of lobes) {
      const d = R0 * (1.5 + amp * 2.4), rr = (3 + amp * 7) * g;
      const x = cx + Math.cos(la) * d, y = cy + Math.sin(la) * d * 0.9;
      C.fill(ctx, G.tube([[cx + Math.cos(la) * R0 * (1 + amp * 0.6), cy + Math.sin(la) * R0 * 0.9 * (1 + amp * 0.6)], [x, y]], (u) => 0.6 + u * rr * 1.2), 'rgba(30,15,6,0.85)');
      ctx.fillStyle = 'rgba(30,15,6,0.9)';
      ctx.beginPath();
      ctx.ellipse(x, y, rr * 1.15, rr, la, 0, TAU);
      ctx.fill();
    }
    for (let i = 0; i < 46; i++) {
      const a = r() * TAU, d = R0 * (1.3 + Math.pow(r(), 0.7) * 3.6) * Math.min(1, k * 2.4);
      const rr = Math.max(0.6, (3.6 - d / 45) * (0.3 + r()));
      ctx.fillStyle = `rgba(30,15,6,${0.55 + r() * 0.35})`;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.9, rr * (1 + r() * 0.8), rr, a, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // the hand's nib path through the program + extra choreography
  function handNib(t) {
    // explicit keyframes (page coords) for entries/exits and the wing sketch
    const g = GEO;
    const enter = [g.bt[0] + 520, g.bt[1] - 140];
    const strokes = PROG.filter((s) => s.hand);
    const segs = strokes.map((s) => ({ t0: s.t0, t1: s.t1, p: (k) => {
      if (s.kind === 'letter' || s.kind === 'label') {
        const a = s.pts[0], b = s.pts[1];
        const p = M.mix2(a, b, k);
        return [p[0] + Math.sin(k * 26) * 5, p[1] - 8 + Math.cos(k * 31) * 6];
      }
      const pp = G.partial(s.pts, Math.max(0.001, k));
      return pp[pp.length - 1];
    } }));
    // the ornithopter sketch, rig coords → page
    const rp = (p) => [p[0] + AX + PSTOP, p[1] + AY];
    for (const w of WINGPATH) segs.push({ t0: w.t0, t1: w.t1, p: (k) => rp(M.mix2(w.a, w.b, E.inOutSine(k))) });
    segs.sort((a, b) => a.t0 - b.t0);
    const first = segs[0], last = segs[segs.length - 1];
    if (t < first.t0) return { p: M.mix2(enter, first.p(0), E.outCubic(M.inv(first.t0 - 0.3, first.t0, t))), down: false, vis: M.smooth(first.t0 - 0.32, first.t0 - 0.22, t) };
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (t <= s.t1) {
        if (t >= s.t0) return { p: s.p(M.inv(s.t0, s.t1, t)), down: true, vis: 1 };
        const pr = segs[i - 1];
        const k = E.inOutSine(M.inv(pr.t1, s.t0, t));
        const a = pr.p(1), b = s.p(0);
        const p = M.mix2(a, b, k);
        return { p: [p[0], p[1] - Math.sin(Math.PI * k) * Math.min(40, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.25)], down: false, vis: 1 };
      }
    }
    // after the last stroke: back off to watch, then leave
    const e = last.p(1);
    const watch = [g.bt[0] + 340, g.bt[1] - 60];
    if (t < 7.05) return { p: M.mix2(e, watch, E.inOutCubic(M.inv(last.t1, last.t1 + 0.3, t))), down: false, vis: 1 };
    const out = [watch[0] + 900, watch[1] - 200];
    return { p: M.mix2(watch, out, E.inCubic(M.inv(7.05, 7.75, t))), down: false, vis: 1 - M.smooth(7.6, 7.75, t) };
  }
  // the ornithopter rig the hand adds: a wooden mast bolted to the rear dropout,
  // two bat-like wings hinged at its top (rig-local coordinates)
  const ORN = { base: [-122, -78], top: [-176, -336], angN: -1.98, angF: -2.38, len: 270 };
  const WINGPATH = (() => {
    const c = Math.cos(ORN.angN), s = Math.sin(ORN.angN), n = [s, -c], T0 = ORN.top, L = ORN.len;
    const P = (u, v) => [T0[0] + c * u * L + n[0] * v, T0[1] + s * u * L + n[1] * v];
    return [
      { t0: 5.7, t1: 5.86, a: ORN.base, b: ORN.top },
      { t0: 5.9, t1: 6.03, a: ORN.top, b: P(1, 6) },
      { t0: 6.05, t1: 6.22, a: P(0.95, 30), b: P(0.12, 90) },
      { t0: 6.24, t1: 6.38, a: P(0.12, 96), b: P(0.98, 20) },
    ];
  })();
  function drawMast(ctx, base, top, k, R) {
    if (k <= 0) return;
    const tp = M.mix2(base, top, k);
    beam(ctx, base, tp, 8, R, { seed: 61, caps: k >= 1 });
    if (k >= 1) {
      peg(ctx, top, 4.5, R);
      peg(ctx, base, 3.6, R);
      // brace to the seat stay and a pulley with its cord
      const mid = M.mix2(base, top, 0.42);
      beam(ctx, mid, [-40, -180], 5, R, { seed: 62, noGrain: true });
      line(ctx, G.circle(top[0] + 8, top[1] + 22, 7, 14), 1, R.ink(0.8), true);
      line(ctx, [[top[0] + 14, top[1] + 24], [-60, -212]], 0.8, R.ink(0.6));
    }
  }
  function drawOrnithopter(ctx, t, flapA, R) {
    const kM = M.clamp((t - 5.7) / 0.16), kN = M.clamp((t - 5.9) / 0.48), kF = M.clamp((t - 5.98) / 0.46);
    orniWing(ctx, ORN.top, ORN.angF + flapA * 0.9, kF, R, true);
    drawMast(ctx, ORN.base, ORN.top, kM, R);
    orniWing(ctx, ORN.top, ORN.angN + flapA, kN, R, false);
  }
  // after the crash the rig snaps off and lies on the page as wreckage (page coords)
  function drawWreck(ctx, t, R) {
    const f = M.clamp((t - T_LAND) / 0.24);
    const e = E.inQuad(f);
    const pg = (p) => [p[0] + AX + PSTOP, p[1] + AY];
    const base0 = pg(ORN.base), base1 = pg([-150, -6]);
    const base = [M.lerp(base0[0], base1[0], e), M.lerp(base0[1], base1[1], e)];
    const a0 = Math.atan2(ORN.top[1] - ORN.base[1], ORN.top[0] - ORN.base[0]);
    const bounce = f >= 1 ? Math.sin(M.clamp((t - T_LAND - 0.24) / 0.14) * Math.PI) * 0.05 : 0;
    const ang = M.lerp(a0, -2.86, e) + bounce;
    const L = Math.hypot(ORN.top[0] - ORN.base[0], ORN.top[1] - ORN.base[1]);
    const top = [base[0] + Math.cos(ang) * L, base[1] + Math.sin(ang) * L];
    const rel = ang - a0;
    const Rw = R;
    orniWing(ctx, top, ORN.angF + rel * 0.6 - 0.3 * e, 1, Rw, true, e);
    beam(ctx, base, top, 8, Rw, { seed: 61 });
    peg(ctx, top, 4.5, Rw);
    if (e > 0.6) { // the snapped stub
      line(ctx, [[base[0] + 4, base[1] - 3], [base[0] + 12, base[1] - 10], [base[0] + 9, base[1] - 2], [base[0] + 16, base[1] - 6]], 1.2, R.ink(0.85));
    }
    orniWing(ctx, top, ORN.angN + rel * 0.85 - 0.5 * e, 1, Rw, false, e);
  }

  function drawHand(ctx, t, R) {
    const hn = handNib(t);
    if (hn.vis <= 0.001) return null;
    const sx = hn.p[0] - R.pan, sy = hn.p[1] + (hn.down ? 0 : -6);
    const rot = -0.05 + Math.sin(t * 2.1) * 0.03 + (hn.down ? 0 : -0.04);
    ctx.save();
    ctx.globalAlpha = hn.vis;
    ctx.translate(sx, sy);
    ctx.rotate(rot);
    // occlude with the page's own paper
    ctx.save();
    ctx.scale(HS, HS);
    R.pat.setTransform(new DOMMatrix().scale(1 / HS).rotate(-rot * 180 / Math.PI).translate(-sx - R.pan, -sy));
    ctx.fillStyle = R.pat;
    for (const s of HAND.occ) { C.path(ctx, s, true); ctx.fill(); }
    // the sleeve is only partly opaque, fading out with the sketch
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(180 + i * 20, -120, 20, 240);
      ctx.clip();
      ctx.globalAlpha = hn.vis * 0.85 * (1 - i / 5);
      C.path(ctx, HAND.sleeve, true);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    // soft shadow of the hand on the paper
    ctx.drawImage(R.handCanvas, -HOX, -HOY);
    ctx.restore();
    return hn;
  }

  // ---------------------------------------------------------------- scene --
  let PAPER = null, PAGE = null, HANDC = null, PAT = null, PATCTX = null;
  PEL.scene({
    id: 'davinci',
    year: 1490,
    place: '文艺复兴 · 达·芬奇手稿',
    placeEn: "Renaissance · Leonardo's Notebooks",
    fresh: 49,
    hudDark: true,
    transitionIn: 'wipe',
    init() {
      PAPER = makePaper(PW, H);
      PAGE = buildPage(PAPER);
      HANDC = buildHand();
      buildProgram();
    },
    render(ctx, t) {
      const start = this.start;
      if (PATCTX !== ctx) { PAT = ctx.createPattern(PAPER, 'no-repeat'); PATCTX = ctx; }
      const pan = panAt(t);
      const boil = Math.floor(t * 7);
      ctx.save();
      // ---- the page
      ctx.drawImage(PAGE, pan, 0, W, H, 0, 0, W, H);
      const R = { pat: PAT, pan, occ: 0.9, k: 1, lw: 1, wob: 0.9, boil, ink: INK, handCanvas: HANDC };
      // ---- ink laid down on the page by the hand (page coords)
      ctx.save();
      ctx.translate(-pan, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const s of PROG) {
        if (t < s.t0) continue;
        const k = M.clamp((t - s.t0) / (s.t1 - s.t0));
        if (s.kind === 'letter') {
          const a = s.pts[0];
          ctx.save();
          ctx.beginPath();
          ctx.rect(a[0] - 4 + (1 - k) * 0, a[1] - 34, 28 * k + 2, 44);
          ctx.clip();
          mirrorText(ctx, s.txt, a[0] + 20, a[1], s.size, INK(0.88));
          ctx.restore();
        } else if (s.kind === 'label') {
          const { lxR, ly, lw } = GEO.label;
          ctx.save();
          ctx.beginPath();
          ctx.rect(lxR - lw * k - 6, ly - 50, lw * k + 12, 66);
          ctx.clip();
          const tw = textW(ctx, s.txt, s.size);
          ctx.save();
          ctx.translate(lxR, ly);
          ctx.scale(lw / tw, 1);
          mirrorText(ctx, s.txt, 0, 0, s.size, INK(0.86));
          ctx.restore();
          ctx.restore();
        } else {
          const pts = G.partial(s.pts, k);
          if (pts.length > 1) pen(ctx, wob(pts, 0.7, 500 + s.t0 * 10), s.w, INK(s.a), { seed: s.t0 * 10, ta: 0.04, tb: k < 1 ? 0.02 : 0.1 });
        }
      }
      // Chinese margin note, written in a later brown hand (unmirrored)
      if (t > 5.4) {
        const chs = [...'维特鲁威鹈鹕'];
        const n = GEO.note;
        chs.forEach((ch, i) => {
          const a = M.smooth(5.4 + i * 0.085, 5.52 + i * 0.085, t);
          if (a <= 0) return;
          T.draw(ctx, ch, n.x + Math.sin(i * 1.7) * 3, n.y + i * 52, { size: 44, font: 'brush', color: NOTE(0.82 * a), align: 'center', base: 'top' });
        });
      }
      // ghost Vitruvian positions
      const crank0 = PEL.crankAt(start + warpT(5));
      drawGhost(ctx, M.smooth(4.72, 5.5, t), R, crank0);
      // the ink blot left by the crash
      if (t > T_LAND) {
        drawBlot(ctx, AX + PSTOP - 120, AY - 2, M.clamp((t - T_LAND) / 0.16), 913);
        PAT.setTransform(new DOMMatrix());
        drawWreck(ctx, t, R);
      }
      ctx.restore();

      // ---- the pelican study
      const lift = liftAt(t);
      const o = { x: AX, y: AY - lift, s: 1, fish: 'fresh', crank: PEL.crankAt(start + warpT(t)) };
      // ground hatch line + cast shadow (attached to the rider)
      {
        const gy = AY + 1;
        const g = G.wobble(G.resample([[AX - 250, gy], [AX + 260, gy + 1]], 6), 0.8, boil, 0.03);
        pen(ctx, g, 1.8, INK(0.85), { seed: 3, ta: 0.06, tb: 0.15 });
        const shk = 1 - lift / 120;
        const sh = G.ellipse(AX + 8, gy + 8, 230 * shk, 9 * shk, 0, 30);
        hatch(ctx, sh, (x, y) => 1 - Math.abs(x - AX - 8) / (230 * shk) * 0.6, { sp: 3.2, thr: 0.5, col: INK(0.55), w: 0.8, dash: 9, seed: 5, ox: AX, oy: gy });
        const band = [[AX - 250, gy + 2], [AX + 260, gy + 2], [AX + 230, gy + 16], [AX - 220, gy + 16]];
        hatch(ctx, band, (x, y) => 1 - Math.abs(x - AX) / 300 - (y - gy) / 30, { sp: 7, thr: 0.25, col: INK(0.45), w: 0.8, dash: 9, seed: 6, ox: AX, oy: gy });
      }
      // eye / look / pose
      const hn = t > 0.8 && t < 7.8 ? handNib(t) : null;
      const eyeScr = [AX + 86, AY - lift - 402];
      let look = [0, 0], eye = 'open', headTilt = 0, blink = 0;
      if (hn && hn.vis > 0.2) {
        const dx = hn.p[0] - pan - eyeScr[0], dy = hn.p[1] - eyeScr[1], d = Math.hypot(dx, dy) || 1;
        const k = M.smooth(0.9, 1.15, t) * (1 - M.smooth(7.0, 7.3, t));
        look = [dx / d * k, dy / d * k];
      }
      if (t > 4.82 && t < 5.62) { eye = 'closed'; headTilt = -0.1 * M.pulse(t, 5.22, 0.42) * 1.6; look = [0, 0]; }
      headTilt = M.clamp(headTilt, -0.12, 0);
      if (t > 5.7 && t < 6.45) look = [-1, 0.35];
      if (t > T_FLAP && t < T_LAND) { eye = 'wide'; look = [0, 1]; }
      if (t >= T_LAND && t < 7.15) eye = 'half';
      blink = M.pulse(t, 2.36, 0.07) + M.pulse(t, 8.2, 0.07);
      o.look = look; o.eye = eye; o.headTilt = headTilt; o.blink = blink;
      o.bell = t > 7.2 && t < 7.65 ? 1 - (t - 7.2) / 0.45 : 0;
      // the ornithopter: sketched on (5.7–6.4), flaps (6.5), breaks off on landing
      const flapping = t > T_FLAP && t < T_LAND;
      const flapA = flapping ? Math.sin((t - T_FLAP) * TAU * 4.2) * 0.6 * M.smooth(T_FLAP, T_FLAP + 0.08, t) : 0;
      const Rp = { ...R };
      if (t > 5.7 && t < T_LAND) {
        ctx.save();
        ctx.translate(o.x, o.y);
        Rp.pat.setTransform(new DOMMatrix().translate(-pan - o.x, -o.y));
        drawOrnithopter(ctx, t, flapA, Rp);
        if (flapping) for (let i = 0; i < 4; i++) { // motion strokes
          const yy = -300 + i * 26;
          line(ctx, [[-300 - i * 14, yy + 60], [-236 - i * 8, yy + 52]], 1, INK(0.45));
        }
        ctx.restore();
      }
      const info = inkPelican(ctx, o, Rp);
      construction(ctx, o, info, Rp, 0.55);
      // ---- the hand on top
      drawHand(ctx, t, R);
      // soft vignette of the aged sheet
      C.vignette(ctx, 0.28, '90,55,20', 0.55);
      ctx.restore();
    },
    cues: [
      { t: 1.2, sfx: 'scratch' },
      { t: 1.8, sfx: 'scratch', gain: 0.6 },
      { t: 2.4, sfx: 'scratch', gain: 0.7 },
      { t: 3.6, sfx: 'swish', gain: 0.7 },
      { t: 4.3, sfx: 'scratch', gain: 0.6 },
      { t: 4.95, sfx: 'scratch', gain: 0.8 },
      { t: 5.75, sfx: 'scratch' },
      { t: 6.5, sfx: 'flap' },
      { t: 6.9, sfx: 'thud' },
      { t: 7.2, sfx: 'bell' },
    ],
  });
})();
