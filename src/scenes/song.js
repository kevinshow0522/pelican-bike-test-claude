// ============================================================================
// 1113 — 千里江山图 (Wang Ximeng). Blue-green landscape on aged silk.
// The camera starts on a gongbi pelican at full size, pulls back to reveal it
// is tiny inside a vast scroll, pans... and the landscape repeats exactly: the
// same scholar in the same pavilion, three times. A seal stamps "迷路".
// World units = screen px at zoom 1. The world is periodic in x (period P).
// ============================================================================
(function () {
  const { M, E, G, C } = PEL;
  const W = 1920, H = 1080;
  const P = 8400, SH = 7600, YP = 5450; // period, silk height, path line
  const ZP = 0.125; // zoom while panning
  const PI = Math.PI, TAU = M.TAU;

  // ------------------------------------------------------------ pigments --
  const PC = {
    silk: '#c3a573', silkL: '#cdb183', silkD: '#9e7f53', ink: '#2b2319', inkL: '#4a3d2c',
    ochre: '#a8733e', ochreL: '#bf9258', ochreD: '#86572d',
    mal: '#3e8a6b', malL: '#6ea688', malD: '#2b674f',
    azu: '#2c6888', azuL: '#4a84a1', azuD: '#21506a',
    white: '#ebe1c9', verm: '#b4412d', gold: '#c6a255', moss: '#1f3a2b', pineD: '#22402f', pine: '#2f5a40',
    roof: '#5b6466', thatch: '#9a7448', wood: '#6e4a2e', water: '#566d68',
  };
  const rgbS = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };

  // ======================================================= timeline/camera ==
  const zoomAt = (t) => {
    if (t <= 0.8) return 1;
    if (t < 2.4) return Math.exp(Math.log(ZP) * E.inOutCubic((t - 0.8) / 1.6));
    if (t <= 7.0) return ZP;
    if (t < 8.9) return Math.exp(Math.log(ZP) * (1 - E.inOutCubic((t - 7.0) / 1.9)));
    return 1;
  };
  const kOf = (Z) => M.clamp(Math.log(Z) / Math.log(ZP));
  const YSCR = (YP - SH / 2) * ZP + H / 2; // pelican screen y while panning
  const anchorAt = (Z) => { const k = kOf(Z); const e = E.inOutSine(k); return [820, M.lerp(840, YSCR, e)]; }; // fixed x: the bird never slides backwards on screen
  // pelican world x: integrate speed (screen speed eases from 300 px/s to the pan speed)
  const VPAN = P / 1.8; // the same pavilion every 1.8 s
  const TT0 = -3.0, TT1 = 12.5, DT = 1 / 400; // covers the whole drifting-seam window
  let XT = null, X0 = 0, LAM = 0;
  const bump = (t) =>
    t > 0.8 && t < 3.0 ? Math.pow(Math.sin((PI * (t - 0.8)) / 2.2), 2)
    : t > 6.6 && t < 8.9 ? Math.pow(Math.sin((PI * (t - 6.6)) / 2.3), 2) : 0;
  const vRaw = (t) => { const Z = zoomAt(t); return M.lerp(300, VPAN * ZP, kOf(Z)) / Z; };
  function buildX(XPAV) {
    const n = Math.ceil((TT1 - TT0) / DT) + 1;
    const raw = new Float64Array(n);
    let acc = 0, accB = 0;
    const bw = new Float64Array(n);
    for (let i = 1; i < n; i++) {
      const t = TT0 + (i - 0.5) * DT, v = vRaw(t);
      acc += v * DT; raw[i] = acc;
      accB += v * bump(t) * DT; bw[i] = accB;
    }
    const at = (arr, t) => { const f = (t - TT0) / DT, i = Math.floor(f); return arr[i] + (arr[i + 1] - arr[i]) * (f - i); };
    // stretch the push-in so the pelican returns to the very same spot of the (looping) scroll
    const D = at(raw, 9.6) - at(raw, 0);
    // only ever ADD distance during the push-in (LAM >= 0): a negative correction
    // made the world run backwards for a moment ("the bike rolls back")
    // loop-closing correction (the close-up layer exists only for this spot of the
    // scroll): only ever ADD distance, spread over the zoom-out AND zoom-in phases,
    // never touching the 3.0–6.6 s pavilion passes. Never reverses, never rushes.
    const m = Math.ceil(D / P - 1e-6);
    LAM = (m * P - D) / (at(bw, 9.6) - at(bw, 0));
    PEL._songDbg2 = { D, P, m, Bw: at(bw, 9.6) - at(bw, 0) };
    XT = new Float64Array(n);
    for (let i = 0; i < n; i++) XT[i] = raw[i] + LAM * bw[i];
    const x3 = at(XT, 3.0);
    X0 = XPAV - x3;
  }
  const xAt = (t) => { const f = (M.clamp(t, TT0, TT1 - 0.01) - TT0) / DT, i = Math.floor(f); return X0 + XT[i] + (XT[i + 1] - XT[i]) * (f - i); };
  PEL._songDebug = (t) => ({ x: xAt(t), A: anchorAt(zoomAt(t)), Z: zoomAt(t), LAM });
  function camera(t) {
    const Z = zoomAt(t), A = anchorAt(Z), x = xAt(t);
    // world → screen: sx = (wx - x) * Z + A0
    return { Z, A, x, ox: A[0] - x * Z, oy: A[1] - YP * Z };
  }

  // ============================================================ the world ==
  // elements: {x0,x1,y0,y1 (world bbox), z (order), draw(ctx, r)}
  const EL = [];
  const add = (e) => { EL.push(e); return e; };
  const lw = (w, r, min = 0.5) => Math.max(w, min / r);

  // ---- mountains ---------------------------------------------------------
  function massPts(m) {
    const rr = PEL.rng(m.seed);
    const pts = [];
    const n = 18;
    for (let i = 0; i <= n; i++) {
      const th = PI - (i / n) * PI;
      const c = Math.cos(th), s = Math.sin(th);
      let y = -Math.pow(Math.max(0, s), m.round || 0.55);
      let x = Math.sign(c) * Math.pow(Math.abs(c), m.steep || 0.85);
      x += (PEL.noise(i * 0.7, m.seed * 0.13, 3) - 0.5) * 0.12;
      y += (PEL.noise(i * 0.9, m.seed * 0.17, 4) - 0.5) * 0.07 * Math.abs(c);
      const lean = (m.skew || 0) * -y;
      pts.push([m.cx + (x + lean) * m.w, m.base + y * m.h]);
    }
    void rr;
    return pts;
  }
  function addMass(m) {
    const pts = G.spline(massPts(m), 4, false);
    m.outline = pts;
    const poly = pts.concat([[m.cx + m.w * 1.02, m.base + 30], [m.cx - m.w * 1.02, m.base + 30]]);
    m.poly = poly;
    const b = G.bounds(poly);
    add({ x0: b.x0 - 40, x1: b.x1 + 40, y0: b.y0 - 200, y1: b.y1, z: m.z, draw: (ctx, r) => paintMass(ctx, r, m) });
  }
  function paintMass(ctx, r, m) {
    const rr = PEL.rng(m.seed * 7 + 1);
    const top = m.base - m.h;
    const pal = m.pal || 'near';
    ctx.save();
    C.path(ctx, m.poly, true);
    ctx.clip();
    // 1. ochre underlayer
    const g = ctx.createLinearGradient(0, top, 0, m.base);
    if (pal === 'far') { g.addColorStop(0, rgbS(PC.azuL, 0.55)); g.addColorStop(1, rgbS(PC.malL, 0.35)); }
    else { g.addColorStop(0, PC.ochreL); g.addColorStop(0.55, PC.ochre); g.addColorStop(1, PC.ochreD); }
    ctx.fillStyle = g;
    ctx.fillRect(m.cx - m.w * 1.5, top - 50, m.w * 3, m.h + 100);
    // 2. ink texture strokes (披麻皴) under the mineral colours
    const strokes = [];
    const nS = Math.round(((m.w * m.h) / (pal === 'far' ? 26000 : 9000)) * (r > 0.5 ? 3 : 1));
    for (let i = 0; i < nS; i++) {
      const u = rr(), v = Math.pow(rr(), 0.8);
      const ox = m.cx + (u - 0.5) * 2 * m.w * (0.25 + 0.75 * v);
      const oy = top + m.h * (0.05 + v * 0.9);
      const dir = (ox - m.cx) / m.w;
      const L = m.h * (0.05 + rr() * 0.1);
      strokes.push([ox, oy, ox + dir * L * 0.35 + (rr() - 0.5) * L * 0.2, oy + L, rr()]);
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgbS(PC.inkL, pal === 'far' ? 0.25 : 0.45);
    ctx.lineWidth = lw(m.h * 0.004 + 1.5, r, 0.45);
    ctx.beginPath();
    for (const s of strokes) { ctx.moveTo(s[0], s[1]); ctx.quadraticCurveTo(s[0] + (s[2] - s[0]) * 0.2 + (s[4] - 0.5) * 20, (s[1] + s[3]) / 2, s[2], s[3]); }
    ctx.stroke();
    // 3. malachite then azurite, from the top down, with irregular lower edges
    const band = (frac, var_, col, a1, a2, seed) => {
      // the colour follows the contour of the peak, shifted down by frac·h
      const O = m.outline;
      const pts = O.map(([x, y], i) => {
        const n = (PEL.fbm(x * 0.002, seed + i * 0.01, 3, m.seed) - 0.5) * var_;
        return [m.cx + (x - m.cx) * 0.97, y + m.h * Math.max(0.02, frac + n)];
      });
      const capT = O.slice().reverse().map(([x, y]) => [x, y - 80]);
      for (const [dy, a] of [[0.16, a2 * 0.45], [0.1, a2 * 0.7], [0.05, a2]]) {
        ctx.fillStyle = rgbS(col, a);
        C.path(ctx, pts.map(([x, y]) => [x, y + m.h * dy]).concat(capT), true); ctx.fill();
      }
      ctx.fillStyle = rgbS(col, a1);
      C.path(ctx, pts.concat(capT), true); ctx.fill();
    };
    if (pal === 'far') {
      band(0.55, 0.5, PC.azuL, 0.55, 0.25, 3);
    } else {
      band(m.green || 0.62, 0.55, PC.mal, 0.88, 0.4, 1);
      band(m.blue || 0.3, 0.45, PC.azu, 0.9, 0.35, 2);
    }
    // 4. a second, crisper layer of texture + inner ridge folds
    ctx.strokeStyle = rgbS(pal === 'far' ? PC.azuD : PC.malD, pal === 'far' ? 0.35 : 0.6);
    ctx.lineWidth = lw(2.2, r, 0.4);
    ctx.beginPath();
    for (let i = 0; i < strokes.length; i += 3) { const s = strokes[i]; ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3] - (s[3] - s[1]) * 0.4); }
    ctx.stroke();
    ctx.strokeStyle = rgbS(PC.ink, pal === 'far' ? 0.25 : 0.55);
    ctx.lineWidth = lw(2.6, r, 0.45);
    for (const sc of [0.72, 0.46]) {
      const inner = m.outline.map(([x, y]) => [m.cx + (x - m.cx) * sc, m.base - (m.base - y) * Math.pow(sc, 0.75)]);
      const a = Math.floor(inner.length * (0.08 + rr() * 0.2)), b = Math.floor(inner.length * (0.72 + rr() * 0.2));
      C.path(ctx, inner.slice(a, b), false);
      ctx.stroke();
    }
    // 5. mist: the base dissolves into bare silk
    if (m.mist) {
      const mg = ctx.createLinearGradient(0, m.base - m.h * m.mist, 0, m.base);
      mg.addColorStop(0, rgbS(PC.silk, 0));
      mg.addColorStop(0.75, rgbS(PC.silk, 0.92));
      mg.addColorStop(1, rgbS(PC.silk, 1));
      ctx.fillStyle = mg;
      ctx.fillRect(m.cx - m.w * 1.5, m.base - m.h * m.mist, m.w * 3, m.h * m.mist + 40);
    }
    ctx.restore();
    // 6. ink contour
    const ol = m.mist ? m.outline.filter(([, y]) => y < m.base - m.h * m.mist * 0.55) : m.outline;
    ctx.strokeStyle = rgbS(PC.ink, pal === 'far' ? 0.45 : 0.85);
    ctx.lineWidth = lw(pal === 'far' ? 2.6 : 3.6, r, 0.55);
    ctx.lineJoin = 'round';
    if (ol.length > 1) { C.path(ctx, ol, false); ctx.stroke(); }
    // 7. moss dots (点苔) along the crest
    if (pal !== 'far') {
      ctx.fillStyle = rgbS(PC.moss, 0.85);
      ctx.beginPath();
      const L = m.outline;
      for (let i = 2; i < L.length - 2; i++) {
        const [x, y] = L[i];
        if (y > m.base - m.h * 0.15) continue;
        if (rr() < 0.55) {
          const k = 1 + Math.floor(rr() * 3);
          for (let j = 0; j < k; j++) {
            const rad = lw(5 + rr() * 6, r, 0.5);
            const px = x + (rr() - 0.5) * 30, py = y + rr() * 24;
            ctx.moveTo(px + rad, py); ctx.ellipse(px, py, rad, rad * 0.7, 0, 0, TAU);
          }
        }
      }
      ctx.fill();
    }
    // 8. rows of tiny pines on the crest
    if (m.pines) {
      const L = m.outline;
      for (let i = 3; i < L.length - 3; i += 2) {
        const [x, y] = L[i];
        if (y > m.base - m.h * 0.35 || rr() > m.pines) continue;
        tinyPine(ctx, x + (rr() - 0.5) * 20, y + 14, 70 + rr() * 70, r, rr);
      }
    }
  }
  function tinyPine(ctx, x, y, h, r, rr) {
    const lean = (rr() - 0.5) * h * 0.2;
    ctx.strokeStyle = rgbS(PC.ink, 0.8);
    ctx.lineWidth = lw(h * 0.05, r, 0.4);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + lean, y - h); ctx.stroke();
    const tiers = 4;
    ctx.fillStyle = rgbS(PC.pineD, 0.92);
    ctx.beginPath();
    for (let i = 0; i < tiers; i++) {
      const u = 0.32 + (i / (tiers - 1)) * 0.68;
      const cx = x + lean * u, cy = y - h * u, w = h * 0.34 * (1 - u * 0.55);
      ctx.moveTo(cx + w, cy); ctx.ellipse(cx, cy, w, h * 0.07, 0, 0, TAU);
    }
    ctx.fill();
    if (h * r > 14) {
      ctx.strokeStyle = rgbS(PC.mal, 0.6);
      ctx.lineWidth = lw(1.5, r, 0.35);
      ctx.beginPath();
      for (let i = 0; i < tiers; i++) {
        const u = 0.32 + (i / (tiers - 1)) * 0.68;
        const cx = x + lean * u, cy = y - h * u, w = h * 0.3 * (1 - u * 0.55);
        for (let k = -2; k <= 2; k++) { ctx.moveTo(cx + k * w * 0.35, cy - h * 0.03); ctx.lineTo(cx + k * w * 0.42, cy + h * 0.04); }
      }
      ctx.stroke();
    }
  }

  // ---- rocks (for the shores and the close-up) ---------------------------
  function rockShape(x, y, w, h, seed) {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const th = PI - (i / 14) * PI;
      const c = Math.cos(th), s = Math.sin(th);
      const n = 0.85 + 0.3 * PEL.noise(i * 0.8, seed, 2);
      pts.push([x + c * w * (0.9 + 0.1 * s) * n, y - Math.pow(s, 0.7) * h * n]);
    }
    return G.spline(pts, 3, false);
  }
  function paintRock(ctx, r, rk) {
    const { x, y, w, h, seed } = rk;
    const top = rockShape(x, y, w, h, seed);
    const poly = top.concat([[x + w, y + 10], [x - w, y + 10]]);
    const rr = PEL.rng(seed);
    ctx.save();
    C.path(ctx, poly, true);
    ctx.clip();
    const g = ctx.createLinearGradient(0, y - h, 0, y);
    g.addColorStop(0, PC.ochreL); g.addColorStop(1, PC.ochreD);
    ctx.fillStyle = g;
    ctx.fillRect(x - w - 10, y - h - 20, w * 2 + 20, h + 40);
    // facets: 斧劈皴 axe-cut strokes
    ctx.lineCap = 'round';
    const n = Math.round((w * h) / 1400);
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? rgbS(PC.ink, 0.5) : rgbS(PC.ochreD, 0.55);
      ctx.lineWidth = lw(pass ? 2 : 5, r, 0.4);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const px = x + (rr() - 0.5) * 2 * w * 0.9, py = y - h * (0.1 + rr() * 0.85);
        const L = h * (0.12 + rr() * 0.2);
        ctx.moveTo(px, py); ctx.quadraticCurveTo(px + L * 0.15, py + L * 0.5, px - L * 0.1 + (px - x) * 0.1, py + L);
      }
      ctx.stroke();
    }
    // mineral cap
    const capY = (xx) => y - h * (0.55 + 0.25 * PEL.noise(xx * 0.01, seed, 5));
    const cap = [];
    for (let i = 0; i <= 16; i++) { const xx = x - w * 1.1 + (i / 16) * w * 2.2; cap.push([xx, capY(xx)]); }
    ctx.fillStyle = rgbS(rk.blue ? PC.azu : PC.mal, 0.85);
    C.path(ctx, cap.concat([[x + w * 1.2, y - h - 30], [x - w * 1.2, y - h - 30]]), true);
    ctx.fill();
    ctx.fillStyle = rgbS(PC.malL, 0.35);
    C.path(ctx, cap.map(([a, b]) => [a, b + h * 0.1]).concat([[x + w * 1.2, y - h - 30], [x - w * 1.2, y - h - 30]]), true);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = rgbS(PC.ink, 0.9);
    ctx.lineWidth = lw(3, r, 0.5);
    ctx.lineJoin = 'round';
    C.path(ctx, top, false); ctx.stroke();
    // inner fold line
    ctx.lineWidth = lw(2, r, 0.4);
    C.path(ctx, top.slice(3, 12).map(([a, b]) => [x + (a - x) * 0.55, y - (y - b) * 0.62]), false); ctx.stroke();
    // moss
    ctx.fillStyle = rgbS(PC.moss, 0.85);
    ctx.beginPath();
    for (let i = 2; i < top.length - 2; i += 2) if (rr() < 0.5) {
      const [a, b] = top[i]; const rad = lw(4 + rr() * 5, r, 0.45);
      ctx.moveTo(a + rad, b + 4); ctx.ellipse(a, b + 4, rad, rad * 0.7, 0, 0, TAU);
    }
    ctx.fill();
  }
  const addRock = (x, y, w, h, z = 40, extra = {}) => { const rk = { x, y, w, h, seed: Math.round(x * 3 + y), ...extra }; add({ x0: x - w - 20, x1: x + w + 20, y0: y - h - 40, y1: y + 20, z, draw: (c, r) => paintRock(c, r, rk) }); };

  // ---- trees ---------------------------------------------------------------
  function bigPine(ctx, r, p) {
    const { x, y, h, seed, lean = -0.25 } = p;
    const rr = PEL.rng(seed);
    // gnarled trunk
    const tp = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      tp.push([x + lean * h * u * u + Math.sin(u * 5 + seed) * h * 0.035, y - h * u * 0.86]);
    }
    const trunk = G.tube(G.spline(tp, 4), (u) => h * (0.075 - 0.045 * u));
    ctx.fillStyle = PC.ochreD;
    C.path(ctx, trunk, true); ctx.fill();
    // bark scales (fish-scale rings)
    if (h * r > 120) {
      ctx.save(); C.path(ctx, trunk, true); ctx.clip();
      ctx.strokeStyle = rgbS(PC.ink, 0.55);
      ctx.lineWidth = lw(h * 0.0035, r, 0.5);
      ctx.beginPath();
      for (let i = 0; i < 70; i++) {
        const u = rr(), q = G.spline(tp, 4);
        const idx = Math.floor(u * (q.length - 1));
        const [cx, cy] = q[idx];
        const rad = h * (0.014 + rr() * 0.012);
        const ox = (rr() - 0.5) * h * 0.08;
        ctx.moveTo(cx + ox + rad, cy); ctx.arc(cx + ox, cy, rad, 0, PI);
      }
      ctx.stroke();
      ctx.fillStyle = rgbS(PC.ink, 0.25);
      const sh = G.tube(G.spline(tp, 4).map(([a, b]) => [a + h * 0.035, b]), h * 0.03);
      C.path(ctx, sh, true); ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = rgbS(PC.ink, 0.9);
    ctx.lineWidth = lw(h * 0.005 + 1, r, 0.5);
    C.path(ctx, trunk, true); ctx.stroke();
    // branches + needle clusters (fan strokes)
    const q = G.spline(tp, 4);
    const clusters = [];
    for (let i = 0; i < (p.n || 7); i++) {
      const u = 0.38 + (i / ((p.n || 7) - 1)) * 0.6;
      const [bx, by] = q[Math.floor(u * (q.length - 1))];
      const side = i % 2 ? 1 : -1;
      const L = h * (0.18 + rr() * 0.16) * (1.1 - u * 0.4);
      const ex = bx + side * L, ey = by - L * (0.1 + rr() * 0.2);
      ctx.strokeStyle = PC.ochreD;
      ctx.lineWidth = lw(h * 0.018 * (1.2 - u), r, 0.5);
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo((bx + ex) / 2, by - L * 0.25, ex, ey); ctx.stroke();
      ctx.strokeStyle = rgbS(PC.ink, 0.8); ctx.lineWidth = lw(1.2, r, 0.4); ctx.stroke();
      clusters.push([ex, ey, L * 0.55]);
      clusters.push([(bx + ex) / 2, by - L * 0.12, L * 0.42]);
    }
    const [tx, ty] = q[q.length - 1];
    clusters.push([tx, ty, h * 0.12]);
    for (const [cx, cy, s] of clusters) needleCluster(ctx, r, cx, cy, s, rr);
  }
  function needleCluster(ctx, r, cx, cy, s, rr) {
    // a flat, saucer-shaped mass of needles: wash + radiating needle strokes
    ctx.fillStyle = rgbS(PC.pineD, 0.88);
    ctx.beginPath(); ctx.ellipse(cx, cy, s, s * 0.32, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = rgbS(PC.mal, 0.55);
    ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.08, s * 0.8, s * 0.2, 0, 0, TAU); ctx.fill();
    if (s * r > 18) {
      const n = Math.min(60, Math.round(s * r * 0.6));
      ctx.strokeStyle = rgbS(PC.ink, 0.75);
      ctx.lineWidth = lw(Math.max(1, s * 0.012), r, 0.4);
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const ox = cx + (rr() - 0.5) * s * 1.3, oy = cy + (rr() - 0.4) * s * 0.25;
        for (let i = 0; i < n / 5; i++) {
          const a = PI + (i / (n / 5)) * PI;
          const L = s * (0.28 + rr() * 0.12);
          ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(a) * L, oy + Math.sin(a) * L * 0.55);
        }
      }
      ctx.stroke();
    }
  }
  function roundTree(ctx, r, x, y, h, seed, col) {
    const rr = PEL.rng(seed);
    ctx.strokeStyle = rgbS(PC.ink, 0.8);
    ctx.lineWidth = lw(h * 0.05, r, 0.45);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rr() - 0.5) * h * 0.1, y - h * 0.6); ctx.stroke();
    ctx.fillStyle = rgbS(col || PC.mal, 0.85);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = rr() * TAU; ctx.moveTo(x + Math.cos(a) * h * 0.22 + h * 0.2, y - h * 0.7 + Math.sin(a) * h * 0.15); ctx.ellipse(x + Math.cos(a) * h * 0.22, y - h * 0.7 + Math.sin(a) * h * 0.15, h * 0.2, h * 0.16, 0, 0, TAU); }
    ctx.fill();
    ctx.fillStyle = rgbS(PC.ink, 0.7);
    ctx.beginPath();
    for (let i = 0; i < 26; i++) { const a = rr() * TAU, d = rr() * h * 0.38; const px = x + Math.cos(a) * d, py = y - h * 0.7 + Math.sin(a) * d * 0.7, rad = lw(h * 0.025, r, 0.4); ctx.moveTo(px + rad, py); ctx.arc(px, py, rad, 0, TAU); }
    ctx.fill();
  }
  function willow(ctx, r, x, y, h, seed) {
    const rr = PEL.rng(seed);
    ctx.strokeStyle = rgbS(PC.ink, 0.85);
    ctx.lineWidth = lw(h * 0.06, r, 0.5);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + h * 0.1, y - h * 0.5, x - h * 0.05, y - h * 0.85); ctx.stroke();
    ctx.strokeStyle = rgbS(PC.mal, 0.75);
    ctx.lineWidth = lw(h * 0.012, r, 0.4);
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const sx = x - h * 0.05 + (rr() - 0.5) * h * 0.6, sy = y - h * (0.7 + rr() * 0.2);
      ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + h * 0.05, sy + h * 0.15, sx + (rr() - 0.5) * h * 0.08, sy + h * (0.3 + rr() * 0.25));
    }
    ctx.stroke();
  }

  // ---- architecture ------------------------------------------------------
  function hut(ctx, r, x, y, w, seed) {
    const h = w * 0.55;
    ctx.lineJoin = 'round';
    ctx.fillStyle = PC.white;
    ctx.fillRect(x - w / 2, y - h, w, h);
    ctx.strokeStyle = rgbS(PC.ink, 0.85); ctx.lineWidth = lw(w * 0.02, r, 0.4);
    ctx.strokeRect(x - w / 2, y - h, w, h);
    ctx.beginPath(); ctx.moveTo(x - w * 0.15, y); ctx.lineTo(x - w * 0.15, y - h * 0.65); ctx.lineTo(x + w * 0.12, y - h * 0.65); ctx.lineTo(x + w * 0.12, y); ctx.stroke();
    const roof = [[x - w * 0.68, y - h + 4], [x - w * 0.36, y - h - w * 0.38], [x + w * 0.36, y - h - w * 0.38], [x + w * 0.68, y - h + 4]];
    ctx.fillStyle = PC.thatch;
    C.path(ctx, roof, true); ctx.fill();
    if (w * r > 30) {
      const rr = PEL.rng(seed);
      ctx.strokeStyle = rgbS(PC.ochreD, 0.7); ctx.lineWidth = lw(w * 0.008, r, 0.35);
      ctx.beginPath();
      for (let i = 0; i < 26; i++) { const u = rr(); const px = M.lerp(x - w * 0.6, x + w * 0.6, u); ctx.moveTo(px, y - h - w * 0.36 + rr() * 8); ctx.lineTo(px + (u - 0.5) * w * 0.1, y - h + 2); }
      ctx.stroke();
    }
    ctx.strokeStyle = rgbS(PC.ink, 0.9); ctx.lineWidth = lw(w * 0.02, r, 0.45);
    C.path(ctx, roof, true); ctx.stroke();
  }
  function pavilionRoof(ctx, r, x, y, w, col) {
    // hipped roof with upturned eaves
    const h = w * 0.36;
    const roof = [[x - w * 0.62, y + w * 0.02], [x - w * 0.56, y - h * 0.18], [x - w * 0.3, y - h * 0.75], [x - w * 0.08, y - h], [x + w * 0.08, y - h], [x + w * 0.3, y - h * 0.75], [x + w * 0.56, y - h * 0.18], [x + w * 0.62, y + w * 0.02], [x + w * 0.4, y + h * 0.05], [x - w * 0.4, y + h * 0.05]];
    const sp = G.spline(roof, 4, true);
    ctx.fillStyle = col || PC.roof;
    C.path(ctx, sp, true); ctx.fill();
    ctx.strokeStyle = rgbS(PC.ink, 0.9); ctx.lineWidth = lw(w * 0.012, r, 0.45);
    ctx.stroke();
    if (w * r > 40) {
      ctx.save(); C.path(ctx, sp, true); ctx.clip();
      ctx.strokeStyle = rgbS(PC.ink, 0.45); ctx.lineWidth = lw(w * 0.005, r, 0.35);
      ctx.beginPath();
      for (let i = -14; i <= 14; i++) { ctx.moveTo(x + i * w * 0.04, y - h); ctx.lineTo(x + i * w * 0.045, y + h * 0.05); }
      ctx.stroke();
      ctx.restore();
    }
    // ridge
    ctx.strokeStyle = rgbS(PC.ink, 0.9); ctx.lineWidth = lw(w * 0.02, r, 0.5);
    ctx.beginPath(); ctx.moveTo(x - w * 0.12, y - h); ctx.lineTo(x + w * 0.12, y - h); ctx.stroke();
  }

  // ---- seals ---------------------------------------------------------------
  const SEALS = {};
  function bakeSeal(key, chars, opts = {}) {
    const N = 256, c = C.make(N, N), x = c.getContext('2d');
    const rr = PEL.rng(opts.seed || 7);
    const red = opts.red || '#b5261e';
    // jagged block
    const edge = [];
    for (let i = 0; i < 64; i++) {
      const u = i / 64, side = Math.floor(u * 4), f = (u * 4) % 1;
      const j = (PEL.noise(i * 0.7, opts.seed || 1, 2) - 0.5) * 7;
      const p = [[16 + f * 224, 16 + j], [240 + j, 16 + f * 224], [240 - f * 224, 240 + j], [16 + j, 240 - f * 224]][side];
      edge.push(p);
    }
    if (opts.white) {
      C.path(x, edge, true); x.fillStyle = red; x.fill();
      x.globalCompositeOperation = 'destination-out';
      x.lineCap = 'square'; x.lineJoin = 'miter';
      opts.white(x);
    } else {
      x.strokeStyle = red; x.lineWidth = 14;
      C.path(x, edge, true); x.stroke();
      x.fillStyle = red;
      x.textAlign = 'center'; x.textBaseline = 'middle';
      const n = chars.length, cols = n <= 2 ? n : 2, rows = Math.ceil(n / cols);
      const cw = 210 / cols, chh = 210 / rows;
      x.font = `900 ${Math.min(cw, chh) * 0.95}px ${PEL.T.FONTS.serif}`;
      [...chars].forEach((ch, i) => {
        const col = cols - 1 - Math.floor(i / rows), row = i % rows;
        x.save();
        x.translate(23 + cw * (col + 0.5), 23 + chh * (row + 0.5));
        x.scale(cw / chh > 1 ? 1 : 1, chh / cw > 1.1 ? chh / cw : 1);
        x.fillText(ch, 0, 2);
        x.restore();
      });
    }
    // uneven ink: mottling + gaps
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 420; i++) {
      const px = rr() * N, py = rr() * N, rad = Math.pow(rr(), 3) * 7 + 0.4;
      x.fillStyle = `rgba(0,0,0,${0.25 + rr() * 0.7})`;
      x.beginPath(); x.arc(px, py, rad, 0, TAU); x.fill();
    }
    const img = x.getImageData(0, 0, N, N), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const p = i / 4, px = p % N, py = (p / N) | 0;
      const n = PEL.fbm(px * 0.03, py * 0.03, 3, opts.seed || 3);
      d[i + 3] = Math.max(0, d[i + 3] * (0.62 + n * 0.7) - (n < 0.32 ? 120 : 0));
      d[i] = Math.min(255, d[i] * (0.9 + n * 0.25));
    }
    x.putImageData(img, 0, 0);
    SEALS[key] = c;
    return c;
  }
  // 迷路 in a squared seal hand (白文: the strokes are cut away)
  function miluStrokes(x) {
    const cell = (cx0, f) => (pts) => pts.map(([u, v]) => [cx0 + u * 100, 28 + v * 200]);
    const S = (pts, w = 17) => { x.lineWidth = w; C.path(x, pts, false); x.stroke(); };
    // right column: 迷
    const R = cell(132);
    S(R([[0.62, 0.04], [0.62, 0.66]]));
    S(R([[0.34, 0.33], [0.94, 0.33]]));
    S(R([[0.42, 0.1], [0.5, 0.24]]), 14); S(R([[0.84, 0.1], [0.75, 0.24]]), 14);
    S(R([[0.6, 0.42], [0.4, 0.6]]), 14); S(R([[0.64, 0.42], [0.88, 0.6]]), 14);
    S(R([[0.08, 0.06], [0.2, 0.16]]), 14);
    S(R([[0.04, 0.3], [0.24, 0.3], [0.08, 0.6]]));
    S(R([[0.06, 0.7], [0.18, 0.88], [0.98, 0.88]]));
    // left column: 路
    const L = cell(22);
    S(L([[0.06, 0.06], [0.38, 0.06], [0.38, 0.3], [0.06, 0.3], [0.06, 0.06]]), 14);
    S(L([[0.22, 0.3], [0.22, 0.86]]));
    S(L([[0.22, 0.55], [0.38, 0.55]]), 14);
    S(L([[0.08, 0.5], [0.08, 0.86]]), 14);
    S(L([[0.02, 0.9], [0.42, 0.84]]));
    S(L([[0.66, 0.04], [0.52, 0.24]]), 14);
    S(L([[0.58, 0.14], [0.94, 0.14], [0.6, 0.46]]), 14);
    S(L([[0.68, 0.28], [0.96, 0.46]]), 14);
    S(L([[0.54, 0.56], [0.92, 0.56], [0.92, 0.9], [0.54, 0.9], [0.54, 0.56]]), 14);
  }

  // ============================================================== layout ===
  let XPAV = 1500, XA = 0;
  const STELE = { x: 0 };
  function layout() {
    EL.length = 0;
    XA = ((xAt(0) % P) + P) % P;
    STELE.x = XA + 640;
    const rr = PEL.rng(1113);
    // --- far range (pale, misty)
    for (let i = 0; i < 13; i++) {
      const cx = i * (P / 13) + rr() * 400;
      const tall = rr();
      addMass({ cx, base: 3700, w: 300 + rr() * 380, h: 1100 + tall * 1900, seed: 100 + i, pal: 'far', mist: 0.55, z: 1, round: 0.8 + rr() * 0.5, steep: 0.7, skew: (rr() - 0.5) * 0.3 });
    }
    // --- massif A (the great peak) and massif B
    const massif = (cx, span, topY, seed, z0) => {
      const rr2 = PEL.rng(seed);
      const n = 9;
      for (let i = 0; i < n; i++) {
        const u = (i / (n - 1)) * 2 - 1;
        const back = i % 2 === 0;
        const h = (4700 - topY) * Math.pow(1 - Math.abs(u) * 0.62, 1.3) * (back ? 1 : 0.62) * (0.8 + rr2() * 0.3);
        const base = back ? 4600 : 4980;
        addMass({ cx: cx + u * span * 0.85 + (rr2() - 0.5) * 220, base, w: (back ? 300 : 420) + rr2() * 260, h, seed: seed + i, mist: back ? 0.42 : 0.3, z: z0 + (back ? 0 : 1), pines: back ? 0.35 : 0.6, skew: (rr2() - 0.5) * 0.3, green: 0.34, blue: 0.14, round: back ? 1.0 + rr2() * 0.4 : 0.7, steep: back ? 0.7 : 0.85 });
      }
    };
    massif(XPAV + 2100, 1900, 700, 300, 10);
    massif(XPAV + 6300, 1200, 1700, 400, 10);
    // --- foothills right behind the path
    for (let i = 0; i < 9; i++) {
      const cx = i * (P / 9) + 300 + rr() * 300;
      const dA = ((cx - XA) % P + P * 1.5) % P - P / 2;
      if (dA > -1500 && dA < 1700) { rr(); rr(); continue; }
      addMass({ cx, base: YP - 40, w: 500 + rr() * 260, h: 700 + rr() * 500, seed: 500 + i, z: 20, pines: 0.7, green: 0.3, blue: 0.1, mist: 0.0001, round: 0.75 });
    }
    // --- the lake + river (painted under the shores)
    add({ x0: 0, x1: P, y0: YP - 100, y1: SH, z: 5, draw: (ctx, r) => paintWater(ctx, r, 0, P, YP + 70, SH - 280) });
    // --- foreground shore below the path: rocks + reeds
    for (let x = 80; x < P; x += 260 + rr() * 280) addRock(x, YP + 150 + rr() * 30, 90 + rr() * 90, 60 + rr() * 70, 60);
    // --- bottom shore of the scroll
    for (let x = 0; x < P; x += 380 + rr() * 300) addRock(x, SH - 160, 140 + rr() * 160, 120 + rr() * 140, 30, { blue: rr() < 0.3 });
    // --- the path
    add({ x0: 0, x1: P, y0: YP - 80, y1: YP + 110, z: 50, draw: (ctx, r) => paintPath(ctx, r, 0, P) });
    // --- anchor zone (seen full size at the start and the end)
    const AX = XA;
    add({ x0: AX - 1250, x1: AX - 250, y0: YP - 1400, y1: YP, z: 45, draw: (c, r) => bigPine(c, r, { x: AX - 760, y: YP - 70, h: 1350, seed: 77, lean: 0.32, n: 9 }) });
    addRock(AX - 980, YP - 50, 330, 260, 44);
    addRock(AX - 420, YP - 60, 210, 140, 46, { blue: true });
    addRock(AX + 980, YP - 60, 300, 210, 44);
    addRock(AX + 1500, YP - 50, 240, 170, 46, { blue: true });
    add({ x0: AX + 1350, x1: AX + 1900, y0: YP - 900, y1: YP, z: 47, draw: (c, r) => bigPine(c, r, { x: AX + 1620, y: YP - 120, h: 780, seed: 31, lean: -0.3, n: 6 }) });
    add({ x0: STELE.x - 160, x1: STELE.x + 160, y0: YP - 560, y1: YP, z: 48, draw: (c, r) => paintStele(c, r, STELE.x, YP - 40) });
    // grass + shrubs on the anchor zone
    add({ x0: AX - 1700, x1: AX + 2400, y0: YP - 200, y1: YP + 120, z: 52, draw: (c, r) => paintGrass(c, r, AX - 1700, AX + 2400) });
    // --- the scholar's tea pavilion on a terrace above the path
    add({ x0: XPAV - 700, x1: XPAV + 700, y0: YP - 1600, y1: YP, z: 55, draw: (c, r) => paintTerrace(c, r, XPAV) });
    // --- the long bridge with its pavilion
    const BX0 = XPAV + 4300, BX1 = XPAV + 6300;
    add({ x0: BX0 - 100, x1: BX1 + 100, y0: YP - 1000, y1: YP + 600, z: 56, draw: (c, r) => paintBridge(c, r, BX0, BX1) });
    // --- waterfall from massif B into the river
    add({ x0: XPAV + 5000, x1: XPAV + 5500, y0: 2500, y1: YP - 200, z: 15, draw: (c, r) => paintFall(c, r, XPAV + 5250, 2600, 4900) });
    // --- village
    for (let i = 0; i < 6; i++) {
      const hx = XPAV + 6800 + i * 230 + rr() * 60, hy = YP - 120 - (i % 2) * 90;
      add({ x0: hx - 200, x1: hx + 200, y0: hy - 250, y1: hy + 10, z: 58 + (i % 2 ? 0 : 1), draw: (c, r) => hut(c, r, hx, hy, 170 + (i % 3) * 30, 900 + i) });
    }
    for (let i = 0; i < 4; i++) { const wx = XPAV + 6750 + i * 330; add({ x0: wx - 200, x1: wx + 200, y0: YP - 600, y1: YP, z: 57, draw: (c, r) => willow(c, r, wx, YP - 60, 420, 40 + i) }); }
    for (let i = 0; i < 10; i++) { const tx = XPAV + 3000 + i * 160 + rr() * 80; add({ x0: tx - 120, x1: tx + 120, y0: YP - 520, y1: YP, z: 54, draw: (c, r) => roundTree(c, r, tx, YP - 70, 300 + (i % 3) * 60, 60 + i, i % 3 ? PC.mal : PC.malD) }); }
    // --- islet with trees in the lake
    add({ x0: XPAV + 2400, x1: XPAV + 3600, y0: 6300, y1: 6800, z: 31, draw: (c, r) => { paintRock(c, r, { x: XPAV + 3000, y: 6720, w: 480, h: 150, seed: 5 }); for (let i = 0; i < 4; i++) tinyPine(c, XPAV + 2750 + i * 150, 6640, 220, r, PEL.rng(70 + i)); } });
    // --- sandbars with reeds + small islands
    for (const [sx, sy, sw] of [[XPAV + 600, 6900, 700], [XPAV + 5000, 6500, 520], [XPAV + 7400, 7050, 640], [XPAV + 1800, 6250, 380]]) {
      add({ x0: sx - sw - 50, x1: sx + sw + 50, y0: sy - 300, y1: sy + 60, z: 32, draw: (c, r) => sandbar(c, r, sx, sy, sw) });
    }
    // --- tiny travellers
    for (const [tx, ty, kind] of [[XPAV + 4700, YP - 20, 0], [XPAV + 5800, YP - 20, 1], [XPAV + 7900, YP - 40, 2], [XPAV + 3300, YP - 1500, 0]]) {
      add({ x0: tx - 150, x1: tx + 150, y0: ty - 260, y1: ty + 10, z: 62, draw: (c, r) => traveller(c, r, tx, ty, kind) });
    }
    // --- collector seals (they loop too...)
    add({ x0: XPAV - 1400, x1: XPAV - 1000, y0: SH - 560, y1: SH - 200, z: 90, draw: (c, r) => c.drawImage(SEALS.s1, XPAV - 1380, SH - 540, 300, 300) });
    add({ x0: XPAV + 3800, x1: XPAV + 4100, y0: 280, y1: 560, z: 90, draw: (c, r) => c.drawImage(SEALS.s2, XPAV + 3820, 300, 220, 220) });
    add({ x0: XPAV + 3800, x1: XPAV + 4100, y0: 540, y1: 820, z: 90, draw: (c, r) => c.drawImage(SEALS.s3, XPAV + 3840, 560, 190, 190) });
    EL.sort((a, b) => a.z - b.z);
  }

  function sandbar(ctx, r, x, y, w) {
    const pts = G.spline([[x - w, y], [x - w * 0.6, y - 40], [x, y - 60], [x + w * 0.7, y - 36], [x + w, y], [x, y + 20]], 5, true);
    ctx.fillStyle = rgbS('#d2bb8a', 0.8); C.path(ctx, pts, true); ctx.fill();
    ctx.strokeStyle = rgbS(PC.ink, 0.7); ctx.lineWidth = lw(2.4, r, 0.45); ctx.stroke();
    ctx.fillStyle = rgbS(PC.mal, 0.6); C.path(ctx, pts.map(([a, b]) => [a, b - 10]).slice(0, 18), true); ctx.fill();
    const rr = PEL.rng(Math.round(x));
    ctx.strokeStyle = rgbS(PC.ink, 0.7); ctx.lineWidth = lw(2.2, r, 0.4);
    ctx.beginPath();
    for (let i = 0; i < w / 18; i++) { const px = x + (rr() - 0.5) * w * 1.5, py = y - 30 + rr() * 20, L = 40 + rr() * 70, a = -PI / 2 + (rr() - 0.5) * 0.6; ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); }
    ctx.stroke();
  }
  function traveller(ctx, r, x, y, kind) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = rgbS(PC.ink, 0.9); ctx.lineWidth = lw(3, r, 0.5);
    if (kind === 1) {
      // a rider on a donkey
      ctx.fillStyle = '#7d7466';
      ctx.beginPath(); ctx.ellipse(x, y - 90, 70, 34, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); for (const lx of [-50, -30, 30, 50]) { ctx.moveTo(x + lx, y - 70); ctx.lineTo(x + lx, y); } ctx.moveTo(x + 60, y - 100); ctx.lineTo(x + 95, y - 150); ctx.stroke();
      ctx.fillStyle = '#e2dccb'; ctx.beginPath(); ctx.ellipse(x - 6, y - 150, 26, 44, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PC.ink; ctx.beginPath(); ctx.ellipse(x - 4, y - 202, 30, 9, 0, 0, TAU); ctx.fill();
      return;
    }
    ctx.fillStyle = kind === 2 ? '#bccbc0' : '#e2dccb';
    C.path(ctx, [[x - 26, y], [x - 20, y - 110], [x - 8, y - 150], [x + 14, y - 148], [x + 26, y - 100], [x + 30, y]], true); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ead8b8'; ctx.beginPath(); ctx.arc(x + 2, y - 170, 18, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PC.ink; ctx.beginPath(); ctx.ellipse(x + 2, y - 186, 30, 8, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 40, y - 150); ctx.lineTo(x + 52, y + 4); ctx.stroke();
    if (kind === 2) { ctx.beginPath(); ctx.moveTo(x - 60, y - 140); ctx.lineTo(x + 50, y - 120); ctx.stroke(); ctx.fillStyle = PC.thatch; ctx.fillRect(x - 70, y - 140, 24, 50); ctx.fillRect(x + 40, y - 122, 24, 50); }
  }
  // ---- water --------------------------------------------------------------
  function paintWater(ctx, r, x0, x1, y0, y1) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, rgbS('#7d9a8c', 0.22)); g.addColorStop(1, rgbS('#6f8f86', 0.12));
    ctx.fillStyle = g;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    // fine undulating wave lines (网巾水)
    const sp = 30;
    ctx.strokeStyle = rgbS(PC.water, 0.62);
    ctx.lineWidth = lw(1.8, r, 0.45);
    ctx.beginPath();
    const step = Math.max(14, 3 / r);
    for (let y = y0 + 10, k = 0; y < y1; y += sp, k++) {
      const ph = PEL.hash(k, 3) * TAU;
      let pen = false;
      for (let x = x0; x <= x1; x += step) {
        const gap = PEL.noise(x * 0.004 + k * 1.7, k * 0.3, 9) < 0.3;
        const yy = y + Math.sin(x * 0.045 + ph) * 6 + Math.sin(x * 0.011 + k) * 4;
        if (gap) { pen = false; continue; }
        if (!pen) { ctx.moveTo(x, yy); pen = true; } else ctx.lineTo(x, yy);
      }
    }
    ctx.stroke();
  }
  function paintFall(ctx, r, x, y0, y1) {
    // a cliff gash with a white ribbon of water
    const pts = [];
    for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push([x + Math.sin(u * 7) * 30 + (u - 0.5) * 60, M.lerp(y0, y1, u)]); }
    const tube = G.tube(pts, (u) => 80 + u * 90);
    ctx.fillStyle = rgbS(PC.silkL, 0.96);
    C.path(ctx, tube, true); ctx.fill();
    ctx.strokeStyle = rgbS(PC.ink, 0.75); ctx.lineWidth = lw(3, r, 0.5);
    C.path(ctx, G.tube(pts, (u) => 88 + u * 96).slice(0, 21), false); ctx.stroke();
    C.path(ctx, G.tube(pts, (u) => 88 + u * 96).slice(21), false); ctx.stroke();
    ctx.strokeStyle = rgbS(PC.water, 0.5); ctx.lineWidth = lw(1.4, r, 0.35);
    ctx.beginPath();
    for (let k = -2; k <= 2; k++) { const o = pts.map(([a, b], i) => [a + k * (10 + i), b]); ctx.moveTo(o[0][0], o[0][1]); for (const p of o) ctx.lineTo(p[0], p[1]); }
    ctx.stroke();
    // splash pool
    ctx.fillStyle = rgbS(PC.silkL, 0.85);
    ctx.beginPath(); ctx.ellipse(x, y1, 170, 40, 0, 0, TAU); ctx.fill();
  }
  function paintPath(ctx, r, x0, x1) {
    // a sandy lakeside road: pale ochre wash, ink edges, pebbles
    ctx.fillStyle = rgbS('#d6bd8c', 0.55);
    ctx.fillRect(x0, YP - 50, x1 - x0, 140);
    ctx.strokeStyle = rgbS(PC.ink, 0.7); ctx.lineWidth = lw(2.4, r, 0.4);
    ctx.beginPath();
    for (const yy of [YP - 50, YP + 90]) {
      ctx.moveTo(x0, yy);
      for (let x = x0; x <= x1; x += 40) ctx.lineTo(x, yy + Math.sin(x * 0.013 + yy) * 6 + Math.sin(x * 0.05) * 2);
    }
    ctx.stroke();
    if (r > 0.3) {
      const rr = PEL.rng(42);
      ctx.fillStyle = rgbS(PC.inkL, 0.35);
      ctx.beginPath();
      for (let i = 0; i < (x1 - x0) / 9; i++) { const px = x0 + rr() * (x1 - x0), py = YP - 40 + rr() * 120, a = 2 + rr() * 4; ctx.moveTo(px + a, py); ctx.ellipse(px, py, a, a * 0.6, 0, 0, TAU); }
      ctx.fill();
    }
  }
  function paintGrass(ctx, r, x0, x1) {
    if (r < 0.3) return;
    const rr = PEL.rng(19);
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? rgbS(PC.ink, 0.6) : rgbS(PC.mal, 0.7);
      ctx.lineWidth = lw(pass ? 1.4 : 2.6, r, 0.4);
      ctx.beginPath();
      const rr2 = PEL.rng(19);
      for (let i = 0; i < (x1 - x0) / 22; i++) {
        const px = x0 + rr2() * (x1 - x0), py = (rr2() < 0.5 ? YP - 48 : YP + 92) + (rr2() - 0.5) * 16;
        const n = 3 + Math.floor(rr2() * 4);
        for (let k = 0; k < n; k++) {
          const a = -PI / 2 + (k - n / 2) * 0.28 + (rr2() - 0.5) * 0.2, L = 18 + rr2() * 26;
          ctx.moveTo(px, py); ctx.quadraticCurveTo(px + Math.cos(a) * L * 0.4, py + Math.sin(a) * L * 0.6, px + Math.cos(a) * L, py + Math.sin(a) * L);
        }
      }
      ctx.stroke();
    }
    void rr;
  }
  function paintStele(ctx, r, x, y) {
    // a stone road marker: rounded tablet on a plinth, carved characters
    const w = 150, h = 430;
    ctx.fillStyle = '#8f8a78';
    C.path(ctx, [[x - w * 0.7, y], [x + w * 0.7, y], [x + w * 0.62, y - 50], [x - w * 0.62, y - 50]], true); ctx.fill();
    ctx.strokeStyle = rgbS(PC.ink, 0.9); ctx.lineWidth = lw(3, r, 0.5); ctx.stroke();
    const tab = G.spline([[x - w / 2, y - 50], [x - w / 2, y - h + 40], [x - w * 0.3, y - h + 6], [x, y - h], [x + w * 0.3, y - h + 6], [x + w / 2, y - h + 40], [x + w / 2, y - 50]], 4, false);
    const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, '#a29a84'); g.addColorStop(0.7, '#8e8873'); g.addColorStop(1, '#6f6a5a');
    ctx.fillStyle = g;
    C.path(ctx, tab, true); ctx.fill();
    ctx.stroke();
    if (r > 0.25) {
      // weathering
      const rr = PEL.rng(4913);
      ctx.fillStyle = rgbS(PC.moss, 0.3);
      ctx.beginPath();
      for (let i = 0; i < 30; i++) { const px = x + (rr() - 0.5) * w * 0.9, py = y - 60 - rr() * (h - 80), a = 2 + rr() * 5; ctx.moveTo(px + a, py); ctx.arc(px, py, a, 0, TAU); }
      ctx.fill();
      ctx.fillStyle = rgbS(PC.mal, 0.45);
      ctx.beginPath(); ctx.ellipse(x - w * 0.3, y - 60, 40, 14, 0, 0, TAU); ctx.ellipse(x + w * 0.35, y - h + 60, 22, 8, 0.4, 0, TAU); ctx.fill();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `400 ${40}px ${PEL.T.FONTS.brush}`;
      const colR = '距目的地', colL = '四千九百一十三年';
      ctx.fillStyle = '#2a241c';
      [...colR].forEach((ch, i) => ctx.fillText(ch, x + 32, y - h + 92 + i * 44));
      ctx.font = `400 ${36}px ${PEL.T.FONTS.brush}`;
      [...colL].forEach((ch, i) => ctx.fillText(ch, x - 28, y - h + 82 + i * 39));
      ctx.fillStyle = 'rgba(255,245,220,0.18)';
      ctx.font = `400 ${40}px ${PEL.T.FONTS.brush}`;
      [...colR].forEach((ch, i) => ctx.fillText(ch, x + 33.5, y - h + 93.5 + i * 44));
    }
  }
  function paintTerrace(ctx, r, x) {
    // rock terrace + steps + open pavilion (the scholar is painted live)
    const fy = YP - 560; // floor level
    paintRock(ctx, r, { x: x - 60, y: YP - 40, w: 620, h: 560, seed: 61 });
    paintRock(ctx, r, { x: x + 470, y: YP - 30, w: 260, h: 260, seed: 62, blue: true });
    // steps down to the road
    ctx.fillStyle = rgbS('#d3bf95', 0.9); ctx.strokeStyle = rgbS(PC.ink, 0.8); ctx.lineWidth = lw(2, r, 0.4);
    for (let i = 0; i < 6; i++) {
      const sx = x - 470 + i * 46, sy = YP - 60 - i * 82;
      ctx.fillRect(sx, sy - 22, 130, 26); ctx.strokeRect(sx, sy - 22, 130, 26);
    }
    // platform
    ctx.fillStyle = '#cbb48a';
    ctx.fillRect(x - 430, fy - 20, 860, 50);
    ctx.strokeRect(x - 430, fy - 20, 860, 50);
    // back screen (a painted panel behind the scholar)
    ctx.fillStyle = rgbS('#ddd0b2', 0.95);
    ctx.fillRect(x - 330, fy - 640, 660, 600);
    ctx.strokeRect(x - 330, fy - 640, 660, 600);
    if (r > 0.2) {
      ctx.strokeStyle = rgbS(PC.ink, 0.3); ctx.lineWidth = lw(2, r, 0.35);
      ctx.beginPath(); ctx.moveTo(x - 280, fy - 120); ctx.quadraticCurveTo(x - 120, fy - 420, x + 40, fy - 300); ctx.quadraticCurveTo(x + 160, fy - 220, x + 280, fy - 480); ctx.stroke();
      ctx.strokeStyle = rgbS(PC.ink, 0.8); ctx.lineWidth = lw(2, r, 0.35);
    }
    // posts
    ctx.fillStyle = PC.verm;
    for (const px of [x - 400, x + 400]) { ctx.fillRect(px - 16, fy - 700, 32, 690); ctx.strokeRect(px - 16, fy - 700, 32, 690); }
    // low table + teapot spot
    ctx.fillStyle = PC.wood;
    ctx.fillRect(x - 230, fy - 120, 220, 22); ctx.strokeRect(x - 230, fy - 120, 220, 22);
    ctx.fillRect(x - 220, fy - 98, 16, 80); ctx.fillRect(x - 36, fy - 98, 16, 80);
    // railing
    ctx.strokeStyle = PC.verm; ctx.lineWidth = lw(14, r, 0.6);
    ctx.beginPath(); ctx.moveTo(x - 400, fy - 90); ctx.lineTo(x - 260, fy - 90); ctx.moveTo(x + 200, fy - 90); ctx.lineTo(x + 400, fy - 90); ctx.stroke();
    ctx.strokeStyle = rgbS(PC.ink, 0.8); ctx.lineWidth = lw(2, r, 0.35);
    ctx.beginPath(); ctx.moveTo(x - 400, fy - 98); ctx.lineTo(x - 260, fy - 98); ctx.moveTo(x + 200, fy - 98); ctx.lineTo(x + 400, fy - 98); ctx.stroke();
    // roof
    pavilionRoof(ctx, r, x, fy - 700, 1080, PC.roof);
    // a pine leaning over the terrace
    bigPine(ctx, r, { x: x + 560, y: YP - 280, h: 900, seed: 12, lean: -0.55, n: 6 });
  }
  function paintBridge(ctx, r, x0, x1) {
    const deck = YP - 10;
    // inlet water under the bridge (the river coming out of the valley)
    const inlet = G.spline([[x0 - 60, YP - 30], [x0 + 200, YP - 170], [x0 + 700, YP - 230], [(x0 + x1) / 2, YP - 300], [x1 - 500, YP - 210], [x1 - 120, YP - 150], [x1 + 60, YP - 30]], 6, false);
    ctx.save();
    C.path(ctx, inlet, true); ctx.clip();
    ctx.fillStyle = rgbS(PC.silkL, 0.92); ctx.fillRect(x0 - 100, YP - 320, x1 - x0 + 200, 320);
    paintWater(ctx, r, x0 - 60, x1 + 60, YP - 300, YP - 20);
    ctx.restore();
    ctx.strokeStyle = rgbS(PC.ink, 0.6); ctx.lineWidth = lw(2.5, r, 0.4);
    C.path(ctx, inlet, false); ctx.stroke();
    // piers
    ctx.strokeStyle = PC.wood; ctx.lineWidth = lw(16, r, 0.6);
    ctx.beginPath();
    for (let x = x0 + 60; x < x1; x += 180) { ctx.moveTo(x - 20, deck); ctx.lineTo(x - 30, YP + 320); ctx.moveTo(x + 20, deck); ctx.lineTo(x + 30, YP + 320); }
    ctx.stroke();
    ctx.strokeStyle = rgbS(PC.ink, 0.7); ctx.lineWidth = lw(3, r, 0.4);
    ctx.beginPath();
    for (let x = x0 + 60; x < x1; x += 180) { ctx.moveTo(x - 30, deck + 80); ctx.lineTo(x + 30, deck + 200); ctx.moveTo(x + 30, deck + 80); ctx.lineTo(x - 30, deck + 200); }
    ctx.stroke();
    // deck
    ctx.fillStyle = '#b69468';
    ctx.fillRect(x0, deck - 6, x1 - x0, 46);
    ctx.strokeStyle = rgbS(PC.ink, 0.85); ctx.lineWidth = lw(3, r, 0.45);
    ctx.strokeRect(x0, deck - 6, x1 - x0, 46);
    // back railing
    ctx.strokeStyle = PC.verm; ctx.lineWidth = lw(9, r, 0.5);
    ctx.beginPath(); ctx.moveTo(x0, deck - 90); ctx.lineTo(x1, deck - 90);
    for (let x = x0; x <= x1; x += 90) { ctx.moveTo(x, deck - 6); ctx.lineTo(x, deck - 94); }
    ctx.stroke();
    // central pavilion (two storeys)
    const cx = (x0 + x1) / 2;
    ctx.strokeStyle = rgbS(PC.ink, 0.8); ctx.lineWidth = lw(2.5, r, 0.4);
    ctx.fillStyle = rgbS('#3e3428', 0.35);
    ctx.fillRect(cx - 260, deck - 640, 520, 110);
    ctx.strokeStyle = rgbS(PC.wood, 0.9); ctx.lineWidth = lw(5, r, 0.4);
    ctx.beginPath(); for (let k = -4; k <= 4; k++) { ctx.moveTo(cx + k * 58, deck - 640); ctx.lineTo(cx + k * 58, deck - 530); } ctx.stroke();
    ctx.strokeStyle = rgbS(PC.ink, 0.8); ctx.lineWidth = lw(2.5, r, 0.4);
    ctx.fillStyle = PC.verm;
    for (const px of [cx - 240, cx + 240]) ctx.fillRect(px - 14, deck - 650, 28, 640);
    pavilionRoof(ctx, r, cx, deck - 660, 760, PC.roof);
    ctx.fillStyle = rgbS('#3e3428', 0.55);
    ctx.fillRect(cx - 170, deck - 1000, 340, 300);
    ctx.strokeRect(cx - 170, deck - 1000, 340, 300);
    ctx.fillStyle = PC.verm;
    for (const px of [cx - 150, cx - 50, cx + 50, cx + 150]) ctx.fillRect(px - 9, deck - 1000, 18, 300);
    pavilionRoof(ctx, r, cx, deck - 1010, 560, PC.roof);
  }

  // ======================================================== silk + layers ==
  // world-anchored low-frequency ageing (periodic in x)
  let AGE = null;
  const AGE_S = 40, AGE_Y0 = -900, AGE_Y1 = SH + 900;
  function bakeAge() {
    const w = P / AGE_S, h = (AGE_Y1 - AGE_Y0) / AGE_S;
    const c = C.make(w, h), x = c.getContext('2d');
    const img = x.createImageData(w, h), d = img.data;
    for (let j = 0; j < h; j++) {
      const wy = AGE_Y0 + j * AGE_S;
      for (let i = 0; i < w; i++) {
        const a = (i / w) * TAU;
        // periodic noise via a circle in noise space
        const nx = Math.cos(a) * 9, nz = Math.sin(a) * 9;
        const n = PEL.fbm(nx + wy * 0.0009, nz + wy * 0.0007, 4, 21);
        const n2 = PEL.fbm(nx * 3 + wy * 0.003, nz * 3, 3, 22);
        const edge = Math.max(M.smooth(380, 0, wy), M.smooth(SH - 380, SH, wy));
        const k = (j * w + i) * 4;
        const dark = M.clamp((n - 0.45) * 0.9 + edge * 0.75 + (n2 - 0.5) * 0.25, 0, 1);
        d[k] = 95; d[k + 1] = 66; d[k + 2] = 34; d[k + 3] = Math.round(dark * 120);
        if (wy < 0 || wy > SH) d[k + 3] = 0;
      }
    }
    x.putImageData(img, 0, 0);
    AGE = c;
  }
  let WEAVE = null;
  function weaveTile(scale) {
    const N = 128, c = C.make(N, N), x = c.getContext('2d');
    const img = x.createImageData(N, N), d = img.data;
    const p = Math.max(1.6, 2.2 * scale);
    for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
      const fx = (xx % p) / p, fy = (y % p) / p;
      const v = 0.5 + 0.25 * Math.sin(fx * TAU) * Math.sin(fy * TAU) + (PEL.hash(xx, y, 5) - 0.5) * 0.35;
      const k = (y * N + xx) * 4;
      const g = v > 0.5 ? 255 : 0;
      d[k] = g; d[k + 1] = g; d[k + 2] = g; d[k + 3] = Math.abs(v - 0.5) * 2 * 50;
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  // paint the world region [x0,x1]x[y0,y1] at resolution r into a new canvas
  function paintLayer(x0, y0, x1, y1, r) {
    const cw = Math.ceil((x1 - x0) * r), ch = Math.ceil((y1 - y0) * r);
    const c = C.make(cw, ch), ctx = c.getContext('2d');
    ctx.save();
    ctx.scale(r, r);
    ctx.translate(-x0, -y0);
    // mounting + table beyond the silk
    ctx.fillStyle = '#2a1e16';
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.fillStyle = '#b9b39d';
    ctx.fillRect(x0, -300, x1 - x0, SH + 600);
    ctx.fillStyle = 'rgba(70,60,40,0.25)';
    for (let k = Math.floor(x0 / 120) * 120; k < x1; k += 120) { ctx.fillRect(k, -280, 50, 240); ctx.fillRect(k + 60, SH + 40, 50, 240); }
    ctx.fillStyle = PC.silk;
    ctx.fillRect(x0, 0, x1 - x0, SH);
    // sky: slightly lighter toward the horizon
    const sg = ctx.createLinearGradient(0, 0, 0, 3600);
    sg.addColorStop(0, rgbS(PC.silkD, 0.25)); sg.addColorStop(1, rgbS(PC.silkL, 0.3));
    ctx.fillStyle = sg;
    ctx.fillRect(x0, 0, x1 - x0, 3600);
    // elements (with periodic copies)
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, 0, x1 - x0, SH); ctx.clip();
    for (const e of EL) {
      for (let k = Math.floor((x0 - e.x1) / P); k <= Math.ceil((x1 - e.x0) / P); k++) {
        const o = k * P;
        if (e.x1 + o < x0 || e.x0 + o > x1 || e.y1 < y0 || e.y0 > y1) continue;
        ctx.save(); ctx.translate(o, 0);
        e.draw(ctx, r);
        ctx.restore();
      }
    }
    // vertical creases from centuries of rolling
    const rr = PEL.rng(5);
    const creases = [];
    for (let i = 0; i < 14; i++) creases.push(rr() * P);
    for (let k = Math.floor(x0 / P) - 1; k <= Math.ceil(x1 / P); k++) {
      for (const cx of creases) {
        const x = cx + k * P;
        if (x < x0 - 20 || x > x1 + 20) continue;
        ctx.strokeStyle = 'rgba(255,240,205,0.13)'; ctx.lineWidth = lw(10, r, 0.6);
        ctx.beginPath(); ctx.moveTo(x, 0); for (let y = 0; y <= SH; y += 200) ctx.lineTo(x + Math.sin(y * 0.002 + cx) * 12, y); ctx.stroke();
        ctx.strokeStyle = 'rgba(70,45,20,0.12)'; ctx.lineWidth = lw(4, r, 0.4);
        ctx.beginPath(); ctx.moveTo(x + 8, 0); for (let y = 0; y <= SH; y += 200) ctx.lineTo(x + 8 + Math.sin(y * 0.002 + cx) * 12, y); ctx.stroke();
      }
    }
    ctx.restore();
    // ageing (world-anchored)
    ctx.imageSmoothingEnabled = true;
    for (let k = Math.floor(x0 / P); k <= Math.ceil(x1 / P); k++) ctx.drawImage(AGE, k * P, AGE_Y0, P, AGE_Y1 - AGE_Y0);
    // the very edge of the silk, frayed
    ctx.strokeStyle = 'rgba(60,40,20,0.55)'; ctx.lineWidth = lw(10, r, 0.8);
    ctx.beginPath(); ctx.moveTo(x0, 4); ctx.lineTo(x1, 4); ctx.moveTo(x0, SH - 4); ctx.lineTo(x1, SH - 4); ctx.stroke();
    ctx.restore();
    // fine silk weave over everything (pixel space)
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = ctx.createPattern(weaveTile(Math.max(0.6, r)), 'repeat');
    ctx.fillRect(0, 0, cw, ch);
    ctx.globalCompositeOperation = 'source-over';
    return c;
  }

  // ============================================================ the pelican ==
  // 工笔: fine ink line + light mineral washes, layered shading from the outline
  const GB = {
    body: ['#efe6d1', '#bfa57c'], neck: ['#efe6d1', '#bfa57c'], head: ['#f0e8d4', '#c2aa82'], crest: ['#e9dcc2', '#b59a70'],
    bodyShade: ['#e0cfa9', '#b8996b'], tail: ['#e6d8ba', '#a98d62'], thigh: ['#ece2cb', '#b9a07a'], thighFar: ['#d6c7a6', '#a68e68'],
    wing: ['#cfd6c4', '#7f9a88'], wingtip: ['#4a4842', '#1c1a16'],
    beak: ['#dcae56', '#a8752f'], beakTip: ['#c4502f', '#86301d'], pouch: ['#e6ae74', '#b06c40'],
    leg: ['#d57a3d', '#934a20'], legFar: ['#b8652f', '#7a3d18'], foot: ['#d57a3d', '#934a20'], footFar: ['#b8652f', '#7a3d18'],
    eyeWhite: ['#f4ecda', '#c9b791'], pupil: ['#1c1812', '#000000'], lid: ['#ece2cb', '#b9a07a'], fish: ['#8fb3bf', '#4b7688'],
    saddle: ['#5c3f27', '#2f1f12'], pedal: ['#3d342a', '#1f1a14'], pedalFar: ['#2e2820', '#15110c'], bell: ['#d6ae53', '#91702c'], hub: ['#7a6646', '#3d321f'],
  };
  const GL = { frame: '#a93b29', bar: '#3a3128', crank: '#3a3128', crankFar: '#2a231c', chain: '#4a3f30', chainring: '#9c8148', saddle: '#3a2a1c', tire: '#2a241d', rim: '#b8984e', spoke: '#4d4334', featherLine: '#6f7d72', pouchLine: '#a3653d', beakLine: '#9b6a2c', eyeLine: '#1c1812', rack: '#3a3128' };
  let PCV = null, PCX = null, FEATHERS = null;
  function buildFeathers() {
    // fine 丝毛 strokes for the body/neck in rig-local coords (static parts at rest)
    const { parts } = PEL.pelican.parts({ crank: 0, fish: 'fresh' });
    const body = parts.find((p) => p.role === 'body').pts;
    const neck = parts.find((p) => p.role === 'neck').pts;
    const wing = parts.find((p) => p.role === 'wing').pts;
    const rr = PEL.rng(88);
    const out = { body: [], wing: [] };
    for (let i = 0; i < 260; i++) {
      const src = i < 190 ? body : neck;
      const b = G.bounds(src);
      const x = b.x0 + rr() * b.w, y = b.y0 + rr() * b.h;
      if (!G.pointInPoly(x, y, src)) continue;
      const a = (i < 190 ? 2.6 : 1.9) + (rr() - 0.5) * 0.5;
      const L = 7 + rr() * 9;
      out.body.push([x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, rr() < 0.5]);
    }
    // wing: rows of scalloped coverts + long primaries
    const wb = G.bounds(wing);
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 9; i++) {
        const x = wb.x1 - 30 - i * 15 - row * 8, y = wb.y0 + 18 + row * 13 + i * 1.5;
        if (G.pointInPoly(x, y, wing)) out.wing.push([x, y]);
      }
    }
    FEATHERS = out;
  }
  function gongbiPelican(ctx, o, Z, A, t) {
    const { parts, info } = PEL.pelican.parts(o);
    const s = Z;
    // offscreen: rig region x∈[-260,340], y∈[-500,30]
    const RX0 = -260, RY0 = -500, RW = 600, RH = 540;
    const cw = Math.ceil(RW * s) + 4, ch = Math.ceil(RH * s) + 4;
    const x = PCX;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, cw, ch);
    x.setTransform(s, 0, 0, s, -RX0 * s + 2, -RY0 * s + 2);
    x.lineJoin = 'round'; x.lineCap = 'round';
    const inkW = Math.max(1.9, 0.8 / s);
    const detail = s > 0.42;
    const tilt = (o.headTilt || 0) + (o.lean || 0) * 0.5, HC = info.headCenter;
    const bg = info.bike;
    for (const p of parts) {
      const role = p.role;
      if (role === 'glint') {
        if (s > 0.3) { C.path(x, p.pts, true); x.fillStyle = '#fffbea'; x.fill(); }
        continue;
      }
      if (p.fill) {
        const cc = GB[role] || ['#888', '#444'];
        C.path(x, p.pts, true);
        x.globalAlpha = role === 'fish' ? 1 : p.alpha != null ? Math.max(0.88, p.alpha) : 1;
        x.fillStyle = cc[0];
        x.fill();
        x.globalAlpha = 1;
        // 分染: colour gathered at the contour, fading inward
        if (role !== 'pupil' && role !== 'glint' && s > 0.18) {
          x.save();
          C.path(x, p.pts, true);
          x.clip();
          x.strokeStyle = rgbS(cc[1], 0.16);
          for (const w of [30, 18, 9]) { x.lineWidth = w; C.path(x, p.pts, true); x.stroke(); }
          if (role === 'body' || role === 'pouch' || role === 'wing') {
            const b = G.bounds(p.pts);
            const g = x.createLinearGradient(0, b.y0, 0, b.y1);
            g.addColorStop(0, rgbS(cc[1], 0)); g.addColorStop(1, rgbS(cc[1], 0.35));
            x.fillStyle = g; x.fillRect(b.x0, b.y0, b.w, b.h);
          }
          if (role === 'wingtip') {
            x.strokeStyle = 'rgba(240,230,210,0.25)'; x.lineWidth = 1.2;
            const b = G.bounds(p.pts);
            x.beginPath();
            for (let k = 0; k < 6; k++) { x.moveTo(b.x0 + 10 + k * 9, b.y0 + 4); x.lineTo(b.x0 + k * 11, b.y1 - 2); }
            x.stroke();
          }
          if (role === 'fish' && detail) {
            x.strokeStyle = rgbS('#2f5466', 0.5); x.lineWidth = 0.9;
            const b = G.bounds(p.pts);
            x.beginPath();
            for (let k = 0; k < 7; k++) { const cx = b.x0 + 14 + k * 11; x.moveTo(cx + 4, b.y0 + 3); x.arc(cx, b.y0 + b.h / 2, 6, -0.9, 0.9); }
            x.stroke();
          }
          x.restore();
        }
        // details
        if (detail && role === 'body') {
          x.save(); C.path(x, p.pts, true); x.clip();
          x.lineWidth = 0.9;
          for (const pass of [0, 1]) {
            x.strokeStyle = pass ? 'rgba(255,252,240,0.55)' : rgbS('#8a7353', 0.3);
            x.beginPath();
            for (const f of FEATHERS.body) if (f[4] === !!pass) { x.moveTo(f[0], f[1]); x.quadraticCurveTo(f[0] + 2, (f[1] + f[3]) / 2, f[2], f[3]); }
            x.stroke();
          }
          x.restore();
        }
        if (detail && role === 'wing' && p.pts.length > 30) {
          x.save(); C.path(x, p.pts, true); x.clip();
          x.strokeStyle = rgbS(PC.ink, 0.5); x.lineWidth = 1;
          x.beginPath();
          for (const [fx, fy] of FEATHERS.wing) { x.moveTo(fx + 7, fy); x.arc(fx, fy, 7, 0, PI * 0.9); }
          x.stroke();
          x.fillStyle = rgbS(PC.malL, 0.25);
          x.beginPath();
          for (const [fx, fy] of FEATHERS.wing) { x.moveTo(fx + 6, fy + 1); x.arc(fx, fy + 1, 6, 0, PI); }
          x.fill();
          x.restore();
        }
        if (!p.noOutline && role !== 'glint') {
          x.strokeStyle = role === 'pupil' ? PC.ink : rgbS(PC.ink, 0.92);
          x.lineWidth = role === 'eyeWhite' || role === 'pupil' ? inkW * 0.75 : inkW;
          C.path(x, p.pts, true);
          x.stroke();
        }
        continue;
      }
      if (p.line) {
        const col = GL[role] || PC.ink;
        if (role === 'spoke') {
          x.strokeStyle = rgbS(PC.ink, 0.75); x.lineWidth = Math.max(0.9, 0.6 / s);
          C.path(x, p.pts, false); x.stroke();
          continue;
        }
        if (role === 'tire') {
          const b = G.bounds(p.pts);
          const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, R = b.w / 2;
          x.strokeStyle = PC.ink; x.lineWidth = p.w + inkW * 2;
          C.path(x, p.pts, true); x.stroke();
          x.strokeStyle = '#4a4034'; x.lineWidth = p.w - inkW * 0.6;
          C.path(x, p.pts, true); x.stroke();
          if (detail) {
            // tread marks turning with the wheel
            const ang = cx > 0 ? info.wheel : info.wheel * (bg.Rf / bg.Rr);
            x.strokeStyle = 'rgba(20,16,12,0.6)'; x.lineWidth = 1.2;
            x.beginPath();
            for (let k = 0; k < 28; k++) { const a = ang + (k / 28) * TAU; x.moveTo(cx + Math.cos(a) * (R - 3), cy + Math.sin(a) * (R - 3)); x.lineTo(cx + Math.cos(a + 0.05) * (R + 3), cy + Math.sin(a + 0.05) * (R + 3)); }
            x.stroke();
          }
          continue;
        }
        const w = p.w;
        if (w >= 4) {
          x.strokeStyle = PC.ink; x.lineWidth = w + inkW * 1.6;
          C.path(x, p.pts, !!p.closed); x.stroke();
          x.strokeStyle = col; x.lineWidth = Math.max(0.5, w - inkW * 0.4);
          C.path(x, p.pts, !!p.closed); x.stroke();
          if (role === 'frame' && detail) {
            x.strokeStyle = 'rgba(255,220,190,0.35)'; x.lineWidth = w * 0.22;
            C.path(x, p.pts.map(([a, b2]) => [a - 1, b2 - 1.5]), false); x.stroke();
          }
        } else {
          x.strokeStyle = role === 'rim' || role === 'chainring' ? col : rgbS(PC.ink, 0.85);
          x.lineWidth = Math.max(w * 0.8, 0.6 / s);
          C.path(x, p.pts, !!p.closed); x.stroke();
        }
      }
    }
    void HC; void tilt;
    // silk shows through the pigments + the same age tone as the painting
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = 'rgba(150,110,55,0.16)';
    x.fillRect(0, 0, cw, ch);
    x.fillStyle = WEAVE;
    x.globalAlpha = 0.5;
    x.fillRect(0, 0, cw, ch);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    ctx.drawImage(PCV, 0, 0, cw, ch, A[0] + RX0 * s - 2, A[1] + RY0 * s - 2, cw, ch);
    return info;
  }

  // ============================================================== scholar ===
  // 3 states: 0 sipping, 1 raising the cup, 2 offering cup + pot. Facing left.
  function scholarState(t) {
    return M.smooth(3.95, 4.35, t) + M.smooth(5.65, 6.05, t);
  }
  function drawScholar(ctx, x, fy, t, r) {
    const st = scholarState(t);
    const k1 = M.clamp(st), k2 = M.clamp(st - 1);
    const sip = (1 - k1) * (0.5 + 0.5 * Math.sin(t * 5.2));
    const lw2 = (w) => lw(w, r, 0.5);
    // seated body (robe), facing left
    const bx = x + 40, by = fy - 30;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const robe = G.spline([[bx - 120, by], [bx - 100, by - 170], [bx - 60, by - 300], [bx + 10, by - 320], [bx + 70, by - 280], [bx + 110, by - 120], [bx + 150, by], [bx + 20, by + 12]], 5, true);
    ctx.fillStyle = '#d6e0d2';
    C.path(ctx, robe, true); ctx.fill();
    ctx.strokeStyle = rgbS(PC.ink, 0.95); ctx.lineWidth = lw2(4); ctx.stroke();
    ctx.strokeStyle = rgbS('#5d7a6c', 0.6); ctx.lineWidth = lw2(3);
    ctx.beginPath(); ctx.moveTo(bx - 30, by - 290); ctx.quadraticCurveTo(bx - 10, by - 150, bx - 60, by - 10); ctx.moveTo(bx + 40, by - 250); ctx.quadraticCurveTo(bx + 60, by - 120, bx + 100, by - 10); ctx.stroke();
    // head
    const hx = bx - 18 - sip * 6, hy = by - 372 + sip * 4;
    ctx.fillStyle = '#efdcbc';
    ctx.beginPath(); ctx.ellipse(hx, hy, 40, 48, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgbS(PC.ink, 0.95); ctx.lineWidth = lw2(3.2); ctx.stroke();
    // 东坡巾: a tall black scholar's cap
    ctx.fillStyle = '#1e1a16';
    C.path(ctx, [[hx - 44, hy - 18], [hx - 40, hy - 100], [hx + 36, hy - 104], [hx + 44, hy - 20], [hx + 10, hy - 36]], true); ctx.fill();
    // beard + eye
    ctx.strokeStyle = rgbS(PC.ink, 0.9); ctx.lineWidth = lw2(2.2);
    ctx.beginPath(); ctx.moveTo(hx - 30, hy + 20); ctx.quadraticCurveTo(hx - 34, hy + 60, hx - 22, hy + 78); ctx.moveTo(hx - 18, hy + 26); ctx.quadraticCurveTo(hx - 20, hy + 64, hx - 6, hy + 80); ctx.stroke();
    ctx.fillStyle = PC.ink; ctx.beginPath(); ctx.arc(hx - 22, hy - 4, lw2(4), 0, TAU); ctx.fill();
    // arms: near arm holds the cup, far arm the pot
    const sh = [bx - 50, by - 270], sh2 = [bx + 30, by - 270];
    const cupSip = [hx - 46, hy + 30], cupUp = [bx - 170, by - 560], cupOffer = [bx - 260, by - 260];
    const cup = k2 > 0 ? M.mix2(cupUp, cupOffer, E.inOutCubic(k2)) : M.mix2(cupSip, cupUp, E.inOutCubic(k1));
    const potRest = [bx - 140, by - 112], potOffer = [bx - 220, by - 380];
    const pot = M.mix2(potRest, potOffer, E.inOutCubic(k2));
    const arm = (s0, h, col) => {
      const el = [M.lerp(s0[0], h[0], 0.5) + 30, M.lerp(s0[1], h[1], 0.5) + 40];
      const pts = G.tube(G.spline([s0, el, h], 6), (u) => 74 - 40 * u);
      ctx.fillStyle = col; C.path(ctx, pts, true); ctx.fill();
      ctx.strokeStyle = rgbS(PC.ink, 0.95); ctx.lineWidth = lw2(3.4); ctx.stroke();
    };
    // teapot (on the table or offered)
    const drawPot = (p) => {
      ctx.fillStyle = '#3c5a63';
      ctx.beginPath(); ctx.ellipse(p[0], p[1], 46, 38, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = PC.ink; ctx.lineWidth = lw2(3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p[0] - 40, p[1] - 4); ctx.lineTo(p[0] - 80, p[1] - 34); ctx.lineWidth = lw2(9); ctx.strokeStyle = '#3c5a63'; ctx.stroke();
      ctx.fillStyle = PC.ink; ctx.fillRect(p[0] - 10, p[1] - 50, 20, 14);
    };
    if (k2 > 0.02) arm(sh2, [pot[0] + 30, pot[1]], '#cfd9cb');
    drawPot(pot);
    arm(sh, cup, '#d6e0d2');
    // the cup (white with a celadon glaze)
    ctx.fillStyle = '#e9f0e2';
    C.path(ctx, [[cup[0] - 30, cup[1] - 26], [cup[0] + 30, cup[1] - 26], [cup[0] + 16, cup[1] + 8], [cup[0] - 16, cup[1] + 8]], true); ctx.fill();
    ctx.strokeStyle = PC.ink; ctx.lineWidth = lw2(3); ctx.stroke();
    ctx.fillStyle = '#efdcbc';
    ctx.beginPath(); ctx.arc(cup[0], cup[1] + 12, 18, 0, TAU); ctx.fill(); ctx.stroke();
    // steam
    if (r > 0.08) {
      ctx.strokeStyle = 'rgba(250,245,230,0.6)'; ctx.lineWidth = lw2(3);
      ctx.beginPath();
      for (let k = 0; k < 2; k++) { const sx = cup[0] - 8 + k * 16; ctx.moveTo(sx, cup[1] - 32); ctx.bezierCurveTo(sx + 14, cup[1] - 60, sx - 14, cup[1] - 80, sx + 4 * Math.sin(t * 3 + k), cup[1] - 110); }
      ctx.stroke();
    }
  }

  // ======================================================= animated world ===
  function drawAnimated(ctx, cam, t, x0, x1) {
    // per visible period copy
    for (let k = Math.floor((x0 - 9000) / P); k <= Math.ceil((x1 + 1000) / P); k++) {
      const o = k * P;
      // scholar in his pavilion
      const px = XPAV + o;
      if (px > x0 - 800 && px < x1 + 800) drawScholar(ctx, px - 40, YP - 560, t, cam.Z);
      // waterfall shimmer
      const fx = XPAV + 5250 + o;
      if (fx > x0 - 400 && fx < x1 + 400) {
        ctx.strokeStyle = 'rgba(250,246,232,0.55)';
        ctx.lineWidth = lw(5, cam.Z, 0.6);
        ctx.setLineDash([60, 90]);
        ctx.lineDashOffset = -t * 900;
        ctx.beginPath();
        for (let j = -1; j <= 1; j++) {
          for (let i = 0; i <= 20; i++) { const u = i / 20; const xx = fx + Math.sin(u * 7) * 30 + (u - 0.5) * 60 + j * 18 * (1 + u), yy = M.lerp(2600, 4900, u); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // fishing boats bobbing
      for (const [bxx, byy, s, ph] of [[XPAV + 900, 6250, 1, 0], [XPAV + 4300, 6950, 0.8, 1.3], [XPAV + 7300, 6450, 1.1, 2.1], [XPAV + 5600, 5900, 0.7, 0.7]]) {
        const bx = bxx + o + Math.sin(t * 0.7 + ph) * 30;
        if (bx < x0 - 400 || bx > x1 + 400) continue;
        const by = byy + Math.sin(t * 2.2 + ph) * 6;
        boat(ctx, bx, by, s, cam.Z, t + ph);
      }
      // geese crossing the sky
      for (let i = 0; i < 7; i++) {
        const gx = XPAV + 2600 + o + i * 140 - t * 260 + (i % 2) * 40, gy = 1400 + Math.abs(i - 3) * 70 + Math.sin(t * 2 + i) * 10;
        if (gx < x0 - 200 || gx > x1 + 200) continue;
        const f = Math.sin(t * 9 + i) * 18;
        ctx.strokeStyle = rgbS(PC.ink, 0.8); ctx.lineWidth = lw(7, cam.Z, 0.7);
        ctx.beginPath(); ctx.moveTo(gx - 40, gy - f); ctx.quadraticCurveTo(gx - 15, gy - 10, gx, gy); ctx.quadraticCurveTo(gx + 15, gy - 10, gx + 40, gy - f); ctx.stroke();
      }
    }
    // drifting mist bands (bare silk veils)
    for (const [my, h, sp, a] of [[3500, 420, 60, 0.5], [4300, 300, -40, 0.35], [2300, 260, 30, 0.3]]) {
      const x = cam.x - 12000 + ((t * sp) % 4000);
      const g = ctx.createLinearGradient(0, my - h, 0, my + h);
      g.addColorStop(0, rgbS(PC.silkL, 0)); g.addColorStop(0.5, rgbS(PC.silkL, a)); g.addColorStop(1, rgbS(PC.silkL, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x, my - h, 24000, h * 2);
    }
  }
  function boat(ctx, x, y, s, Z, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const hull = [[-180, -10], [170, -14], [130, 22], [-140, 22]];
    ctx.fillStyle = PC.wood; C.path(ctx, hull, true); ctx.fill();
    ctx.strokeStyle = PC.ink; ctx.lineWidth = lw(3, Z * s, 0.5); ctx.stroke();
    // mat canopy + fisherman with a rod
    ctx.fillStyle = PC.thatch;
    ctx.beginPath(); ctx.ellipse(-40, -30, 70, 34, 0, PI, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d9d0b8'; ctx.beginPath(); ctx.ellipse(80, -50, 22, 40, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a3128'; ctx.beginPath(); ctx.ellipse(80, -96, 34, 10, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgbS(PC.ink, 0.85); ctx.lineWidth = lw(2.5, Z * s, 0.45);
    ctx.beginPath(); ctx.moveTo(96, -60); ctx.lineTo(300, -180 + Math.sin(t * 1.3) * 8); ctx.lineTo(300 + Math.sin(t) * 4, 30); ctx.stroke();
    ctx.restore();
  }
  // pavilion posts in front of the pelican on the bridge
  function drawFront(ctx, cam, x0, x1) {
    for (let k = Math.floor(x0 / P) - 1; k <= Math.ceil(x1 / P); k++) {
      const cx = XPAV + 5300 + k * P;
      if (cx < x0 - 400 || cx > x1 + 400) continue;
      ctx.fillStyle = PC.verm;
      ctx.strokeStyle = rgbS(PC.ink, 0.85); ctx.lineWidth = lw(2.5, cam.Z, 0.4);
      for (const px of [cx - 300, cx + 300]) { ctx.fillRect(px - 16, YP - 650, 32, 650); ctx.strokeRect(px - 16, YP - 650, 32, 650); }
      // front railing
      ctx.strokeStyle = PC.verm; ctx.lineWidth = lw(9, cam.Z, 0.5);
      ctx.beginPath(); ctx.moveTo(XPAV + 4300 + k * P, YP - 70); ctx.lineTo(XPAV + 6300 + k * P, YP - 70); ctx.stroke();
    }
  }

  // ======================================================== the scene ======
  let PANO = null, MID = null, CLOSE = null;
  const RP = 0.14, RM = 0.34;
  const PY0 = -900, PY1 = SH + 900;
  function pelPose(t, start) {
    const o = { tAbs: start + t, fish: 'fresh' };
    // a glance up at the scholar at each pass, a start at the stamp
    let look = [0, 0];
    for (const tp of [3.0, 4.8, 6.6]) { const k = M.pulse(t, tp - 0.15, 0.5); look = [look[0] - 0.4 * k, look[1] - 0.9 * k]; }
    o.look = look;
    if (t > 6.6 && t < 7.1) { o.eye = 'wide'; o.headTilt = -0.12 * M.pulse(t, 6.72, 0.2); }
    if (t > 7.7 && t < 8.4) {
      o.hand = M.keys(t, [[7.7, [114, -224]], [7.82, [106, -254]], [7.9, [101, -236]], [8.0, [108, -252]], [8.08, [101, -236]], [8.4, [114, -224]]]);
      o.bell = M.clamp(1 - (t - 7.8) / 0.7);
      o.eye = 'happy';
    }
    return o;
  }
  // world-anchored seal stamp
  const STAMP_T = 6.6;
  let STAMP_W = null;

  PEL.scene({
    id: 'song',
    year: 1113,
    place: '北宋 · 千里江山图',
    placeEn: 'Northern Song · A Thousand Li of Rivers and Mountains',
    fresh: 60,
    hudDark: false,
    transitionIn: 'ink',
    init() {
      buildX(XPAV);
      bakeSeal('s1', '宣和御覽');
      bakeSeal('s2', '御書', { seed: 9 });
      bakeSeal('s3', '乾隆鑑賞', { seed: 13, red: '#a8231c' });
      bakeSeal('milu', '', { seed: 21, white: miluStrokes, red: '#bf2a1f' });
      layout();
      bakeAge();
      WEAVE = null;
      PANO = paintLayer(0, PY0, P, PY1, RP);
      MID = paintLayer(0, -200, P, SH + 200, RM);
      // the close-up region: everything seen with zoom ≥ 0.5 at the start
      let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
      for (let t = -0.7; t <= 1.6; t += 0.02) {
        const cm = camera(t);
        if (cm.Z < 0.5) continue;
        bx0 = Math.min(bx0, -cm.ox / cm.Z); bx1 = Math.max(bx1, (W - cm.ox) / cm.Z);
        by0 = Math.min(by0, -cm.oy / cm.Z); by1 = Math.max(by1, (H - cm.oy) / cm.Z);
      }
      CLOSE = { c: paintLayer(Math.floor(bx0), Math.floor(by0), Math.ceil(bx1), Math.ceil(by1), 1), x0: Math.floor(bx0), y0: Math.floor(by0) };
      PCV = C.make(640, 580);
      PCX = PCV.getContext('2d');
      WEAVE = PCX.createPattern(weaveTile(1), 'repeat');
      buildFeathers();
      // where the seal lands: the sky, upper right of the frame at t = 6.6
      const cm = camera(STAMP_T);
      STAMP_W = [(1480 - cm.ox) / cm.Z, (300 - cm.oy) / cm.Z];
    },
    render(ctx, t) {
      const cam = camera(t);
      const Z = cam.Z;
      ctx.fillStyle = '#2a1e16';
      ctx.fillRect(0, 0, W, H);
      const wx0 = -cam.ox / Z, wx1 = (W - cam.ox) / Z;
      // ---- layered painting
      const drawTile = (img, r, y0) => {
        const s = Z / r;
        const tw = P * Z;
        for (let k = Math.floor(wx0 / P); k <= Math.floor(wx1 / P); k++) {
          const sx = cam.ox + k * P * Z, sy = cam.oy + y0 * Z;
          ctx.drawImage(img, sx, sy, img.width * s, img.height * s);
          void tw;
        }
      };
      ctx.imageSmoothingEnabled = true;
      const aMid = M.smooth(0.15, 0.2, Z), aClose = M.smooth(0.5, 0.68, Z);
      if (aMid < 1) drawTile(PANO, RP, PY0);
      if (aMid > 0 && aClose < 1) { ctx.globalAlpha = aMid; drawTile(MID, RM, -200); ctx.globalAlpha = 1; }
      if (aClose > 0) {
        // the close-up region, wherever it repeats on screen
        ctx.globalAlpha = aClose;
        for (let k = Math.floor((wx0 - CLOSE.x0 - CLOSE.c.width) / P); k <= Math.ceil((wx1 - CLOSE.x0) / P); k++) {
          const sx = cam.ox + (CLOSE.x0 + k * P) * Z, sy = cam.oy + CLOSE.y0 * Z;
          ctx.drawImage(CLOSE.c, sx, sy, CLOSE.c.width * Z, CLOSE.c.height * Z);
        }
        ctx.globalAlpha = 1;
      }
      // ---- living things in world space
      ctx.save();
      ctx.setTransform(Z, 0, 0, Z, cam.ox, cam.oy);
      drawAnimated(ctx, cam, t, wx0, wx1);
      ctx.restore();
      // ---- the pelican
      gongbiPelican(ctx, pelPose(t, this.start), Z, cam.A, t);
      ctx.save();
      ctx.setTransform(Z, 0, 0, Z, cam.ox, cam.oy);
      drawFront(ctx, cam, wx0, wx1);
      // ---- 迷路: the seal comes down on the sky
      if (t > STAMP_T - 0.25) {
        const u = M.clamp((t - (STAMP_T - 0.25)) / 0.25);
        const size = 300 / ZP;
        const sc = t < STAMP_T ? M.lerp(1.5, 1, E.inQuad(u)) : 1 + 0.04 * Math.exp(-(t - STAMP_T) * 12) * Math.sin((t - STAMP_T) * 50);
        const [sx, sy] = STAMP_W;
        ctx.save();
        ctx.translate(sx, sy); ctx.scale(sc, sc);
        if (t < STAMP_T) ctx.globalAlpha = 0.2 + 0.6 * u * u;
        ctx.drawImage(SEALS.milu, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
      ctx.restore();
      // ---- soft light
      const g = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.4, W * 0.5, H * 0.5, H * 1.1);
      g.addColorStop(0, 'rgba(30,20,10,0)'); g.addColorStop(1, 'rgba(30,20,10,0.35)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    },
    cues: [
      { t: 0.8, sfx: 'whoosh', gain: 0.6 },
      { t: 3.0, sfx: 'pluck', gain: 0.5 },
      { t: 4.8, sfx: 'pluck', gain: 0.5 },
      { t: 6.3, sfx: 'sip' },
      { t: 6.6, sfx: 'stamp' },
      { t: 7.8, sfx: 'bell' },
    ],
  });
})();
