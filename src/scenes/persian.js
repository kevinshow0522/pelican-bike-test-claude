// ============================================================================
// 萨法维波斯 · 细密画 (1590) — a Safavid garden miniature: gold sky, tilted-up
// ground, cypress & blossom, tiled kiosk, carpets, courtiers in baton turbans,
// illuminated borders with gold islimi and cloud bands, nasta'liq cartouches.
// Gag: the path is painted up the page (multiple viewpoints) → the pelican
// rides "uphill", puzzled; the court watches; the pool is painted from above,
// so the bike rides on it like a floor; the fish look up at the pouch; the poet
// recites (gilded cartouche); the prince discreetly covers his nose; bell.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = PEL.W, H = PEL.H, TAU = Math.PI * 2;
  const OUT = '#1a120b';
  const P = {
    lapis: '#22479c', lapisD: '#152d6a', verm: '#cf3b26', vermD: '#9c2817', mal: '#3d8c5c', malD: '#275f3d',
    gold: '#c99a33', goldL: '#f1d27c', goldD: '#8a6420', white: '#f7f1e3', skin: '#f3dcc0', saffron: '#e2a531',
    turq: '#3ea7a2', rose: '#dc93a2', lilac: '#b8a2c8', ochre: '#d9b37b', ground: '#a8bd78', groundD: '#7f9c55',
    path: '#e6cf9f', silver: '#4b5154', silverL: '#a9b1b4', green: '#2e6a3e', brown: '#7a4a2a',
  };
  const WX0 = -320, BGW = 4120;
  let BG = null, GRAIN = null, POEM = null, GPAT = null, GPAT_CTX = null;

  // ------------------------------------------------------------ helpers ----
  function F(x, pts, fill, lw = 1.4, col = OUT) {
    C.path(x, pts, true);
    if (fill) { x.fillStyle = fill; x.fill(); }
    if (lw) { x.strokeStyle = col; x.lineWidth = lw; x.lineJoin = 'round'; x.stroke(); }
  }
  function L(x, pts, col, w = 1, closed = false) {
    C.path(x, pts, closed);
    x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke();
  }
  function dot(x, cx, cy, r, col) { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, Math.max(0.1, r), 0, TAU); x.fill(); }
  const circ = (cx, cy, r, n = 32) => G.circle(cx, cy, r, n);
  function lens(b, p, w, bend = 0) {
    const dx = p[0] - b[0], dy = p[1] - b[1], Ln = Math.hypot(dx, dy) || 1, nx = -dy / Ln, ny = dx / Ln;
    const m = [b[0] + dx * 0.45 + nx * bend, b[1] + dy * 0.45 + ny * bend];
    return G.spline([b, [m[0] + nx * w / 2, m[1] + ny * w / 2], p, [m[0] - nx * w / 2, m[1] - ny * w / 2]], 6, true);
  }
  function spiral(cx, cy, r0, r1, a0, turns, dir, n = 24) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const k = i / n, a = a0 + dir * turns * TAU * k, r = r0 + (r1 - r0) * k; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return pts;
  }
  // broad-nib (qalam) stroke: sweep a slanted nib along the line
  function nib(x, pts, w, ang = -0.8) {
    const nx = (Math.cos(ang) * w) / 2, ny = (Math.sin(ang) * w) / 2;
    x.beginPath();
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      x.moveTo(a[0] + nx, a[1] + ny); x.lineTo(b[0] + nx, b[1] + ny); x.lineTo(b[0] - nx, b[1] - ny); x.lineTo(a[0] - nx, a[1] - ny); x.closePath();
    }
    x.fill();
  }
  // faux nasta'liq, written right-to-left with the hanging diagonal baseline
  function faux(x, x0, x1, y0, size, seed, col) {
    const r = PEL.rng(seed);
    x.fillStyle = col;
    let xr = x1;
    while (xr > x0 + size * 0.8) {
      const ww = size * r.range(1.1, 2.7), yb = y0 + r.range(-0.18, 0.12) * size, xl = Math.max(x0, xr - ww);
      const base = G.cubic([xr, yb - size * 0.3], [xr - ww * 0.3, yb - size * 0.05], [xl + ww * 0.3, yb + size * 0.1], [xl, yb + size * 0.22], 14);
      nib(x, base, size * 0.24);
      const nA = r.int(1, 3);
      for (let i = 0; i < nA; i++) {
        const ax = xr - ww * r.range(0.12, 0.85), ay = yb - size * 0.2 + ((xr - ax) / ww) * size * 0.3;
        nib(x, [[ax + size * 0.12, ay - size * r.range(0.85, 1.3)], [ax + size * 0.04, ay - size * 0.4], [ax, ay]], size * 0.2);
      }
      for (let i = 0; i < r.int(0, 2); i++) { const tx = xr - ww * r.range(0.2, 0.8), ty = yb - size * 0.05; nib(x, [[tx, ty - size * 0.32], [tx - size * 0.05, ty]], size * 0.18); }
      if (r() < 0.65) nib(x, G.ellipse(xl + size * 0.32, yb + size * 0.12, size * 0.44, size * 0.42, 0, 14, 0, Math.PI), size * 0.24);
      else nib(x, G.cubic([xl, yb + size * 0.22], [xl - size * 0.4, yb + size * 0.3], [xl - size * 0.8, yb + size * 0.25], [xl - size * 1.1, yb + size * 0.05], 10), size * 0.22);
      for (let i = 0, n = r.int(1, 3); i < n; i++) {
        const dx = xr - ww * r(), dy = yb + (r() < 0.5 ? -size * 0.62 : size * 0.58), d = size * 0.1;
        x.beginPath(); x.moveTo(dx, dy - d); x.lineTo(dx + d, dy); x.lineTo(dx, dy + d); x.lineTo(dx - d, dy); x.fill();
      }
      xr = xl - size * r.range(0.5, 0.9);
    }
  }
  // Chinese-style cloud band (chi)
  const CHI = G.spline([[-90, 4], [-60, -10], [-30, 2], [-6, -6], [14, -20], [6, -32], [-8, -24], [2, -12], [30, -4], [56, 6], [84, -2], [98, -14]], 7);
  function chi(x, cx, cy, s, flip, fill = '#f4f1ea', line = '#2c4f8f') {
    const pts = CHI.map(([a, b]) => [cx + a * s * (flip ? -1 : 1), cy + b * s]);
    const tube = G.tube(pts, (u) => (3 + 11 * Math.sin(Math.PI * u)) * s);
    F(x, tube, fill, 1.2 * s, line);
    L(x, G.partial(pts, 0.92).slice(4), line, 0.7 * s);
  }
  function scallops(x, clipPts, b, sp, r, col, lw = 0.8) {
    x.save(); C.path(x, clipPts, true); x.clip();
    x.beginPath();
    let row = 0;
    for (let y = b.y0 + r; y < b.y1 + r; y += sp * 0.75, row++) {
      for (let X = b.x0 - r + (row % 2) * sp * 0.5; X < b.x1 + r; X += sp) { x.moveTo(X + r, y); x.arc(X, y, r, 0, Math.PI); }
    }
    x.strokeStyle = col; x.lineWidth = lw; x.stroke();
    x.restore();
  }

  // --------------------------------------------------------- the timeline --
  function integ(f, a, b, dt = 0.01) {
    let s = 0;
    for (let u = a; u < b; u += dt) { const h = Math.min(dt, b - u); s += f(u + h * 0.5) * h; }
    return s;
  }
  function vp(t) {
    if (t < 1.2) return 260;
    if (t < 2.0) return M.lerp(260, 190, E.inOutSine(M.inv(1.2, 2.0, t)));
    if (t < 3.4) return 190;
    if (t < 4.4) return 190 * (1 - E.inOutSine(M.inv(3.4, 4.4, t)));
    if (t < 7.2) return 0;
    if (t < 7.9) return 520 * E.inOutSine(M.inv(7.2, 7.9, t));
    if (t < 8.6) return M.lerp(520, 260, E.inOutSine(M.inv(7.9, 8.6, t)));
    return 260;
  }
  const pxAt = (t) => (t <= 0 ? 820 + 260 * t : 820 + integ(vp, 0, t, 0.02));
  const G0 = pxAt(1.2) + 122, G1 = G0 + 260, XP0 = G1 + 10, PSTOP = pxAt(4.4), XP1 = PSTOP + 177, D0 = XP1 + 10, D1 = D0 + 200;
  const PY0 = 598, PY1 = 792; // pool, plan view
  function vc(t) { if (t < 1.0) return 260; if (t < 2.6) return M.lerp(260, 50, E.inOutSine(M.inv(1.0, 2.6, t))); return 50; }
  const CX72 = integ(vc, 0, 7.2, 0.02), PX89 = pxAt(8.9), CX89 = PX89 - 820;
  function camX(t) {
    if (t < 0) return 260 * t;
    if (t <= 7.2) return integ(vc, 0, t, 0.02);
    if (t >= 8.9) return CX89 + 260 * (t - 8.9);
    const Tt = 1.7, u = (t - 7.2) / Tt, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * CX72 + (u3 - 2 * u2 + u) * Tt * 50 + (-2 * u3 + 3 * u2) * CX89 + (u3 - u2) * Tt * 260;
  }
  const rampK = (u) => { u = M.clamp(u); return 0.45 * u + 0.55 * E.inOutSine(u); };
  function pathY(wx) {
    if (wx < G1) return 840 - 150 * rampK((wx - G0) / (G1 - G0));
    if (wx < D0) return 690;
    return 690 + 150 * rampK((wx - D0) / (D1 - D0));
  }
  function rate(t) {
    if (t < 1.4) return 1;
    if (t < 3.4) return 1 + 0.35 * M.smooth(1.4, 1.8, t);
    if (t < 4.4) return 1.35 * (1 - M.smooth(3.6, 4.35, t));
    if (t < 7.2) return 0;
    return 1.4 * M.smooth(7.2, 7.5, t) - 0.4 * M.smooth(8.0, 8.6, t);
  }
  const W_CR = TAU / PEL.PEDAL_PERIOD;
  const crankRaw = (t) => (t <= 1.4 ? 0 : integ((u) => (rate(u) - 1) * W_CR, 1.4, t, 0.02));
  const CR_END = crankRaw(8.9), CR_CORR = Math.round(CR_END / TAU) * TAU - CR_END;

  // ------------------------------------------------------- the panorama ----
  function tuft(x, cx, cy, r, s = 1) {
    x.lineCap = 'round';
    x.strokeStyle = r() < 0.5 ? P.green : '#3f7c45'; x.lineWidth = 1.3 * s;
    x.beginPath();
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.38 + (r() - 0.5) * 0.2, l = (9 + r() * 9) * s; x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(a) * l * 0.5, cy + Math.sin(a) * l * 0.6, cx + Math.cos(a) * l, cy + Math.sin(a) * l); }
    x.stroke();
    const cols = [P.verm, '#ffffff', P.lapis, P.rose, P.goldL, '#e86a3a'];
    const fc = cols[Math.floor(r() * cols.length)];
    for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) {
      const fx = cx + (r() - 0.5) * 14 * s, fy = cy - (8 + r() * 10) * s;
      for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; dot(x, fx + Math.cos(a) * 2.2 * s, fy + Math.sin(a) * 2.2 * s, 1.7 * s, fc); }
      dot(x, fx, fy, 1.1 * s, fc === P.goldL ? P.verm : P.goldL);
    }
  }
  function cypress(x, cx, by, h, w, seed) {
    const r = PEL.rng(seed);
    const pts = G.spline([[cx - w * 0.12, by], [cx - w * 0.5, by - h * 0.28], [cx - w * 0.42, by - h * 0.62], [cx - w * 0.16, by - h * 0.9], [cx + w * 0.02, by - h], [cx + w * 0.2, by - h * 0.88], [cx + w * 0.44, by - h * 0.6], [cx + w * 0.5, by - h * 0.28], [cx + w * 0.14, by]], 8, true);
    F(x, pts, '#24503a', 1.3);
    const b = G.bounds(pts);
    x.save(); C.path(x, pts, true); x.clip();
    for (let y = b.y0 + 6; y < b.y1; y += 7) for (let X = b.x0 + ((y / 7) % 2) * 4; X < b.x1; X += 8) {
      x.strokeStyle = r() < 0.5 ? '#4e8a55' : '#3a7048'; x.lineWidth = 1.2;
      x.beginPath(); x.arc(X, y, 3.5, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
    }
    x.restore();
    F(x, [[cx - 3, by + 2], [cx + 3, by + 2], [cx + 2, by - 8], [cx - 2, by - 8]], P.brown, 1);
  }
  function blossomTree(x, cx, by, s, seed) {
    const r = PEL.rng(seed);
    const branch = (p, a, len, w, d) => {
      const bend = (r() - 0.5) * 0.6;
      const e = [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len];
      const m = [p[0] + Math.cos(a + bend) * len * 0.5, p[1] + Math.sin(a + bend) * len * 0.5];
      const ln = G.quad(p, m, e, 8);
      F(x, G.tube(ln, (u) => w * (1 - u * 0.55)), '#6b4429', 1);
      if (d > 0) { branch(e, a - 0.4 - r() * 0.4, len * 0.72, w * 0.6, d - 1); branch(e, a + 0.35 + r() * 0.4, len * 0.7, w * 0.6, d - 1); if (r() < 0.5) branch(M.mix2(p, e, 0.6), a + (r() - 0.5) * 1.6, len * 0.5, w * 0.5, d - 1); }
      else for (let i = 0; i < 9; i++) {
        const q = M.mix2(p, e, r()), fx = q[0] + (r() - 0.5) * 22 * s, fy = q[1] + (r() - 0.5) * 22 * s, col = r() < 0.6 ? '#fbf6f2' : '#f2bfcb';
        for (let k = 0; k < 5; k++) { const aa = (k / 5) * TAU; dot(x, fx + Math.cos(aa) * 2.8 * s, fy + Math.sin(aa) * 2.8 * s, 2.3 * s, col); }
        dot(x, fx, fy, 1.2 * s, P.verm);
      }
    };
    branch([cx, by], -Math.PI / 2 + (r() - 0.5) * 0.3, 120 * s, 13 * s, 3);
  }
  const ROCKC = [['#b9a3cb', '#d8cbe4'], ['#dc9fa6', '#f0c9cb'], ['#d6b07a', '#efd6a8'], ['#9fb8cc', '#cfe0ea'], ['#c7a1b9', '#e6cfdc']];
  function rockFormation(x, cx, by, w, h, seed) {
    const r = PEL.rng(seed), [c0, c1] = ROCKC[Math.floor(r() * ROCKC.length)];
    const rows = 3 + Math.floor(r() * 2);
    for (let j = 0; j < rows; j++) {
      const yy = by - (j * h * 0.8) / rows, ww = w * (1 - j * 0.2), n = Math.max(1, Math.round(ww / 46));
      for (let i = 0; i < n; i++) {
        const lx = cx - ww / 2 + ((i + 0.5) * ww) / n + (r() - 0.5) * 12, lw = (ww / n) * (1.15 + r() * 0.3), lh = (h / rows) * (1.2 + r() * 0.6);
        const lobe = G.spline([[lx - lw / 2, yy], [lx - lw * 0.52, yy - lh * 0.55], [lx - lw * 0.25, yy - lh * 0.95], [lx + lw * 0.1, yy - lh], [lx + lw * 0.42, yy - lh * 0.7], [lx + lw / 2, yy - lh * 0.2], [lx + lw * 0.45, yy]], 6, true);
        F(x, lobe, j % 2 ? c1 : c0, 1.1);
        for (const k of [0.72, 0.45]) L(x, lobe.map(([a, b]) => [lx + (a - lx) * k, yy + (b - yy) * k]), j % 2 ? c0 : c1, 1.4, true);
        L(x, lobe.slice(0, Math.floor(lobe.length * 0.45)), 'rgba(50,30,40,0.35)', 0.8);
      }
    }
    // tufts of grass and a little shrub on the rock
    tuft(x, cx - w * 0.2, by - h * 0.55, r, 0.8); tuft(x, cx + w * 0.25, by - h * 0.3, r, 0.8);
  }
  function rocks(x, x0, x1, seed) {
    const r = PEL.rng(seed);
    for (let X = x0; X < x1; X += 150 + r() * 120) rockFormation(x, X, 300 + (r() - 0.5) * 24, 180 + r() * 150, 120 + r() * 70, Math.round(X) + 3);
  }
  function chinar(x, cx, by, seed) {
    const r = PEL.rng(seed);
    const trunk = G.spline([[cx - 22, by], [cx - 14, by - 120], [cx - 20, by - 200], [cx - 6, by - 250], [cx + 10, by - 250], [cx + 12, by - 180], [cx + 20, by - 110], [cx + 26, by]], 6, true);
    F(x, trunk, '#8a6a4a', 1.3);
    for (let i = 0; i < 9; i++) { const y = by - 20 - r() * 220; L(x, G.ellipse(cx + (r() - 0.5) * 20, y, 6, 3, 0, 8), '#5e452e', 0.9, true); }
    const cols = ['#3d7a43', '#5d9446', '#8aa848', '#c9a23c', '#2f6338'];
    for (let i = 0; i < 70; i++) {
      const a = r() * TAU, rr = Math.sqrt(r()), lx = cx + Math.cos(a) * 150 * rr, ly = by - 290 + Math.sin(a) * 110 * rr;
      const s = 9 + r() * 5, col = cols[Math.floor(r() * cols.length)];
      const leaf = []; for (let k = 0; k < 10; k++) { const aa = (k / 10) * TAU - Math.PI / 2, q = k % 2 ? 0.45 : 1; leaf.push([lx + Math.cos(aa) * s * q, ly + Math.sin(aa) * s * q]); }
      F(x, G.spline(leaf, 3, true), col, 0.8);
    }
  }
  function stream(x, pts, w) {
    const ln = G.spline(pts, 10);
    F(x, G.tube(ln, w + 8), '#7f9c55', 0);
    F(x, G.tube(ln, w), P.silver, 1.3);
    for (const off of [-0.25, 0.1, 0.35]) {
      const sh = ln.map((p, i) => { const q = ln[Math.min(ln.length - 1, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] - ((q[1] - p[1]) / d) * w * off + Math.sin(i * 0.9) * 2, p[1] + ((q[0] - p[0]) / d) * w * off]; });
      L(x, sh, 'rgba(200,206,208,0.5)', 1);
    }
  }
  function bed(x, x0, y0, w, h, seed) {
    const r = PEL.rng(seed);
    F(x, [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]], '#6f8f45', 1.2);
    L(x, [[x0 + 5, y0 + 5], [x0 + w - 5, y0 + 5], [x0 + w - 5, y0 + h - 5], [x0 + 5, y0 + h - 5]], '#3d6a33', 3, true);
    for (let y = y0 + 22; y < y0 + h - 2; y += 22) for (let X = x0 + 14; X < x0 + w - 8; X += 18) {
      const fx = X + (r() - 0.5) * 4, col = (Math.round(y / 22) % 2) ? P.verm : r() < 0.5 ? '#5b5fb8' : '#f6f0e6';
      L(x, [[fx, y], [fx, y - 12]], P.green, 1.3);
      F(x, G.spline([[fx - 5, y - 12], [fx - 6, y - 21], [fx, y - 17], [fx + 6, y - 21], [fx + 5, y - 12], [fx, y - 9]], 4, true), col, 0.8);
    }
  }
  function shrub(x, cx, cy, s, seed) {
    const r = PEL.rng(seed);
    F(x, G.ellipse(cx, cy, 34 * s, 24 * s, 0, 24), '#3f7a45', 1.1);
    for (let i = 0; i < 14; i++) { const a = r() * TAU, rr = Math.sqrt(r()); L(x, G.ellipse(cx + Math.cos(a) * 26 * s * rr, cy + Math.sin(a) * 17 * s * rr, 3, 2, a, 6, 0, Math.PI), '#6ea65a', 1); }
    for (let i = 0; i < 9; i++) { const a = r() * TAU, rr = Math.sqrt(r()); dot(x, cx + Math.cos(a) * 26 * s * rr, cy + Math.sin(a) * 16 * s * rr, 3.2 * s, r() < 0.7 ? P.verm : '#f8d0d8'); }
  }
  function islimiBand(x, x0, x1, yc, h, ground, seed) {
    x.fillStyle = ground; x.fillRect(x0, yc - h / 2, x1 - x0, h);
    const Pp = 120, A = h * 0.22, wave = [];
    for (let X = x0; X <= x1; X += 4) wave.push([X, yc + Math.sin((X / Pp) * TAU) * A]);
    L(x, wave, P.gold, 2.4);
    for (let X = x0 + Pp / 4; X < x1; X += Pp / 2) {
      const sg = Math.round((X - x0 - Pp / 4) / (Pp / 2)) % 2 ? 1 : -1, cy = yc + sg * A;
      const sp = spiral(X + 16, cy - sg * A * 0.9, h * 0.26, 2, sg > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0.9, 1, 16);
      L(x, [[X, cy]].concat(sp), P.gold, 1.6);
      const tip = [X - 18, cy - sg * h * 0.28];
      F(x, lens([X - 2, cy], tip, 9, sg * 3), P.gold, 0.8, P.goldD);
      F(x, lens([X - 2, cy], [X - 26, cy - sg * h * 0.06], 7, -sg * 2), P.gold, 0.8, P.goldD);
      dot(x, X + 16, cy - sg * A * 0.9, 1.6, '#fff6d8');
    }
    const r = PEL.rng(seed);
    for (let X = x0 + 300 + r() * 200; X < x1 - 200; X += 620 + r() * 120) {
      const cw = 230, ch = h * 0.78, sh = [];
      for (let i = 0; i <= 20; i++) { const a = Math.PI / 2 + (i / 20) * Math.PI; sh.push([X - cw / 2 + Math.cos(a) * ch / 2 + ch / 2, yc + Math.sin(a) * ch / 2]); }
      for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + (i / 20) * Math.PI; sh.push([X + cw / 2 + Math.cos(a) * ch / 2 - ch / 2, yc + Math.sin(a) * ch / 2]); }
      F(x, sh, P.gold, 2, OUT);
      L(x, sh.map(([a, b]) => [X + (a - X) * 0.93, yc + (b - yc) * 0.82]), P.goldD, 0.8, true);
      faux(x, X - cw / 2 + 24, X + cw / 2 - 24, yc + 4, ch * 0.5, seed + X, P.lapisD);
    }
  }
  function jadval(x, x0, x1, y, down) {
    const s = down ? 1 : -1;
    x.fillStyle = OUT; x.fillRect(x0, y, x1 - x0, 1.4 * s);
    x.fillStyle = P.gold; x.fillRect(x0, y + 1.4 * s, x1 - x0, 5 * s);
    x.fillStyle = OUT; x.fillRect(x0, y + 6.4 * s, x1 - x0, 1.2 * s);
    x.fillStyle = P.lapis; x.fillRect(x0, y + 9 * s, x1 - x0, 1.6 * s);
    x.fillStyle = P.verm; x.fillRect(x0, y + 12 * s, x1 - x0, 1.2 * s);
  }
  function tiles(x, x0, y0, w, h, seed) {
    x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip();
    x.fillStyle = P.turq; x.fillRect(x0, y0, w, h);
    const s = 18;
    for (let y = y0; y < y0 + h + s; y += s) for (let X = x0; X < x0 + w + s; X += s) {
      const c = [X + s / 2, y + s / 2];
      const st = []; for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, rr = k % 2 ? 3.4 : 7.6; st.push([c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr]); }
      F(x, st, '#f6f3ea', 0.6, P.lapisD);
      dot(x, c[0], c[1], 2, P.lapis);
      dot(x, X, y, 2.4, P.lapisD);
    }
    x.restore();
    L(x, [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]], OUT, 1.2, true);
  }
  function ogee(cx, by, w, h) {
    return [[cx - w / 2, by]].concat(G.cubic([cx - w / 2, by - h * 0.62], [cx - w / 2, by - h * 0.86], [cx - w * 0.1, by - h * 0.88], [cx, by - h], 10)).concat(G.cubic([cx, by - h], [cx + w * 0.1, by - h * 0.88], [cx + w / 2, by - h * 0.86], [cx + w / 2, by - h * 0.62], 10)).concat([[cx + w / 2, by]]);
  }
  function kiosk(x, x0, x1, yb) {
    const cx = (x0 + x1) / 2, w = x1 - x0;
    // dome & parapet
    const dome = G.spline([[cx - 78, yb - 326], [cx - 92, yb - 380], [cx - 50, yb - 432], [cx, yb - 470], [cx + 50, yb - 432], [cx + 92, yb - 380], [cx + 78, yb - 326]], 8, true);
    F(x, dome, P.turq, 1.4);
    x.save(); C.path(x, dome, true); x.clip();
    for (let k = -4; k <= 4; k++) L(x, G.quad([cx + k * 22, yb - 326], [cx + k * 16, yb - 410], [cx, yb - 470], 10), P.lapisD, 1.1);
    for (let y = yb - 350; y > yb - 470; y -= 22) for (let X = cx - 100; X < cx + 100; X += 22) dot(x, X + ((y / 22) % 2) * 11, y, 2.4, '#f6f3ea');
    x.restore();
    L(x, [[cx, yb - 470], [cx, yb - 500]], P.gold, 3); dot(x, cx, yb - 482, 6, P.gold); dot(x, cx, yb - 500, 4, P.gold);
    F(x, [[cx - 96, yb - 318], [cx + 96, yb - 318], [cx + 96, yb - 330], [cx - 96, yb - 330]], P.white, 1.2);
    // walls
    tiles(x, x0, yb - 300, w, 270, 3);
    F(x, [[x0 - 8, yb - 300], [x1 + 8, yb - 300], [x1 + 8, yb - 322], [x0 - 8, yb - 322]], P.lapis, 1.4);
    faux(x, x0 + 10, x1 - 10, yb - 309, 14, 91, '#fdf8ea');
    for (let X = x0 - 4; X < x1 + 4; X += 16) F(x, [[X, yb - 322], [X + 8, yb - 322], [X + 8, yb - 334], [X, yb - 334]], P.gold, 0.8);
    // central iwan with its frame band
    const iw = 200, ih = 236;
    F(x, ogee(cx, yb - 30, iw + 36, ih + 26), P.lapis, 1.4);
    for (let i = 0; i < 18; i++) { const k = i / 17, p = ogee(cx, yb - 30, iw + 18, ih + 13)[Math.round(k * 21)]; dot(x, p[0], p[1], 2.6, P.gold); }
    const arch = ogee(cx, yb - 30, iw, ih);
    F(x, arch, '#2c201a', 1.4);
    x.save(); C.path(x, arch, true); x.clip();
    for (let row = 0; row < 3; row++) for (let k = -4; k <= 4; k++) F(x, ogee(cx + k * 26 + (row % 2) * 13, yb - 30 - ih + 70 + row * 18, 24, 20), row % 2 ? P.gold : P.turq, 0.7);
    // dais carpet & lamp
    F(x, [[cx - 80, yb - 30], [cx + 80, yb - 30], [cx + 70, yb - 80], [cx - 70, yb - 80]], P.verm, 1);
    L(x, [[cx - 70, yb - 38], [cx + 70, yb - 38], [cx + 62, yb - 72], [cx - 62, yb - 72]], P.gold, 1.4, true);
    dot(x, cx, yb - 55, 9, P.lapis); dot(x, cx, yb - 55, 4, P.gold);
    L(x, [[cx, yb - 30 - ih + 40], [cx, yb - 150]], P.gold, 1);
    F(x, G.spline([[cx - 14, yb - 150], [cx, yb - 160], [cx + 14, yb - 150], [cx, yb - 132]], 6, true), P.gold, 1);
    x.restore();
    // side niches with gold lattice
    for (const sx of [x0 + 58, x1 - 58]) {
      const ni = ogee(sx, yb - 120, 66, 120);
      F(x, ni, '#3a2a20', 1.3);
      x.save(); C.path(x, ni, true); x.clip();
      x.strokeStyle = P.gold; x.lineWidth = 1.4; x.beginPath();
      for (let k = -10; k < 10; k++) { x.moveTo(sx + k * 10 - 60, yb - 120); x.lineTo(sx + k * 10 + 60, yb - 240); x.moveTo(sx + k * 10 + 60, yb - 120); x.lineTo(sx + k * 10 - 60, yb - 240); }
      x.stroke(); x.restore();
      F(x, ogee(sx, yb - 30, 66, 70), P.lapis, 1.2);
      for (let k = 0; k < 3; k++) dot(x, sx - 16 + k * 16, yb - 58, 4, P.gold);
    }
    // corner columns
    for (const sx of [x0 - 4, x1 + 4]) {
      F(x, [[sx - 7, yb - 30], [sx + 7, yb - 30], [sx + 7, yb - 302], [sx - 7, yb - 302]], P.white, 1.2);
      for (let y = yb - 296; y < yb - 30; y += 14) L(x, [[sx - 7, y], [sx + 7, y + 10]], P.verm, 2.2);
    }
    // platform
    F(x, [[x0 - 30, yb], [x1 + 30, yb], [x1 + 30, yb - 30], [x0 - 30, yb - 30]], P.ochre, 1.4);
    for (let X = x0 - 24; X < x1 + 24; X += 26) F(x, [[X, yb - 24], [X + 18, yb - 24], [X + 18, yb - 8], [X, yb - 8]], P.turq, 0.8);
    F(x, [[cx - 60, yb + 8], [cx + 60, yb + 8], [cx + 60, yb], [cx - 60, yb]], '#e8dcc0', 1.2);
  }
  function carpet(x, x0, y0, w, h) {
    F(x, [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]], P.verm, 1.4);
    F(x, [[x0 + 9, y0 + 9], [x0 + w - 9, y0 + 9], [x0 + w - 9, y0 + h - 9], [x0 + 9, y0 + h - 9]], P.lapisD, 1);
    for (let X = x0 + 16; X < x0 + w - 10; X += 14) { dot(x, X, y0 + 14, 2.6, P.gold); dot(x, X + 7, y0 + h - 14, 2.6, P.gold); }
    for (let Y = y0 + 22; Y < y0 + h - 18; Y += 14) { dot(x, x0 + 14, Y, 2.6, P.gold); dot(x, x0 + w - 14, Y, 2.6, P.gold); }
    const f = [[x0 + 20, y0 + 20], [x0 + w - 20, y0 + 20], [x0 + w - 20, y0 + h - 20], [x0 + 20, y0 + h - 20]];
    F(x, f, '#b82f1f', 1);
    const cx = x0 + w / 2, cy = y0 + h / 2;
    const med = []; for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU, rr = k % 2 ? 0.82 : 1; med.push([cx + Math.cos(a) * w * 0.17 * rr, cy + Math.sin(a) * h * 0.26 * rr]); }
    F(x, med, P.lapis, 1); F(x, G.ellipse(cx, cy, w * 0.08, h * 0.12, 0, 20), P.gold, 1);
    for (const [qx, qy] of [[x0 + 20, y0 + 20], [x0 + w - 20, y0 + 20], [x0 + 20, y0 + h - 20], [x0 + w - 20, y0 + h - 20]]) {
      x.save(); C.path(x, f, true); x.clip(); F(x, G.ellipse(qx, qy, w * 0.08, h * 0.16, 0, 16), P.lapis, 1); x.restore();
    }
    for (let k = 0; k < 40; k++) { const a = k * 2.4; dot(x, cx + Math.cos(a) * w * (0.2 + (k % 5) * 0.04), cy + Math.sin(a) * h * (0.2 + (k % 3) * 0.06), 1.6, k % 2 ? P.goldL : '#f3eadb'); }
    for (let Y = y0 + 4; Y < y0 + h; Y += 4) { L(x, [[x0, Y], [x0 - 7, Y]], '#efe6d2', 1); L(x, [[x0 + w, Y], [x0 + w + 7, Y]], '#efe6d2', 1); }
  }
  function canopy(x, x0, x1, ytop, ybase) {
    for (const px of [x0 + 16, x1 - 16]) { F(x, [[px - 3, ybase], [px + 3, ybase], [px + 3, ytop + 20], [px - 3, ytop + 20]], P.gold, 1); dot(x, px, ytop + 16, 5, P.gold); }
    L(x, [[x0, ytop + 18], [x0 - 60, ybase - 30]], OUT, 0.8); L(x, [[x1, ytop + 18], [x1 + 60, ybase - 30]], OUT, 0.8);
    F(x, [[x0 - 4, ytop], [x1 + 4, ytop], [x1, ytop + 24], [x0, ytop + 24]], P.lapis, 1.4);
    for (let X = x0 + 6; X < x1; X += 18) dot(x, X, ytop + 12, 3, P.gold);
    const n = Math.round((x1 - x0) / 26);
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n;
      F(x, G.ellipse((a + b) / 2, ytop + 24, (b - a) / 2, 16, 0, 10, 0, Math.PI), P.verm, 1);
      dot(x, (a + b) / 2, ytop + 32, 2.4, P.gold);
    }
  }
  function buildBG() {
    const c = C.make(BGW, H), x = c.getContext('2d');
    x.translate(-WX0, 0);
    const X0 = WX0, X1 = WX0 + BGW;
    // gold sky
    const sg = x.createLinearGradient(0, 86, 0, 330);
    sg.addColorStop(0, '#d7a83e'); sg.addColorStop(1, '#e4c167');
    x.fillStyle = sg; x.fillRect(X0, 86, BGW, 260);
    const r = PEL.rng(1590);
    for (let i = 0; i < 2600; i++) dot(x, X0 + r() * BGW, 86 + r() * 240, 0.6 + r() * 1.4, r() < 0.5 ? 'rgba(255,240,190,0.55)' : 'rgba(150,105,30,0.35)');
    // ground
    x.fillStyle = P.ground; x.fillRect(X0, 250, BGW, 760);
    for (let i = 0; i < 260; i++) { const gx = X0 + r() * BGW, gy = 300 + r() * 700; x.fillStyle = 'rgba(70,100,45,0.08)'; x.beginPath(); x.ellipse(gx, gy, 40 + r() * 80, 12 + r() * 20, 0, 0, TAU); x.fill(); }
    rocks(x, X0 - 40, X1 + 40, 7);
    // flowering tufts everywhere, same size top to bottom (no diminution)
    for (let i = 0; i < 1100; i++) { const gx = X0 + r() * BGW, gy = 300 + r() * 690; if (gy > 800 && gy < 880) continue; tuft(x, gx, gy, r); }
    stream(x, [[-330, 430], [-120, 520], [60, 640], [210, 760], [300, 860], [380, 960], [470, 1010]], 34);
    bed(x, -300, 560, 250, 150, 5); bed(x, 20, 900, 360, 84, 6); bed(x, 560, 900, 520, 84, 7); bed(x, 1250, 900, 640, 84, 8);
    bed(x, 2300, 900, 600, 84, 9); bed(x, 3000, 900, 700, 84, 10); bed(x, 2700, 560, 300, 160, 11); bed(x, 3250, 600, 330, 150, 12);
    for (const [sx, sy, ss] of [[-60, 470, 1], [380, 520, 0.9], [1180, 560, 1], [2150, 640, 1.1], [3050, 470, 0.9], [3650, 540, 1]]) shrub(x, sx, sy, ss, sx + 3);
    // the path (with ramps), the terrace and the pool
    const band = (y) => y;
    const top = [], bot = [];
    for (let X = X0; X <= X1; X += 6) { const y = pathY(X); top.push([X, band(y) - 24]); bot.push([X, band(y) + 30]); }
    const pathPoly = top.concat(bot.reverse());
    F(x, pathPoly, P.path, 1.4, '#8a6a3c');
    for (let i = 0; i < 2400; i++) { const gx = X0 + r() * BGW, y = pathY(gx) - 20 + r() * 46; dot(x, gx, y, 0.8 + r() * 2, r() < 0.5 ? 'rgba(140,110,70,0.55)' : 'rgba(255,250,235,0.7)'); }
    for (let X = X0; X < X1; X += 22) { tuft(x, X + r() * 10, pathY(X) - 26, r, 0.7); tuft(x, X + r() * 10, pathY(X) + 34, r, 0.7); }
    // little bridge where the path crosses the stream
    for (const yy of [814, 872]) { L(x, [[236, yy], [330, yy]], OUT, 5); L(x, [[236, yy], [330, yy]], P.gold, 3); for (let X = 240; X <= 328; X += 22) { F(x, [[X - 3, yy - 9], [X + 3, yy - 9], [X + 3, yy + 2], [X - 3, yy + 2]], P.verm, 1); dot(x, X, yy - 10, 3, P.gold); } }
    // terrace platform and pool (plan view)
    F(x, [[XP0 - 24, PY0 - 26], [XP1 + 24, PY0 - 26], [XP1 + 24, PY1 + 26], [XP0 - 24, PY1 + 26]], '#e9dcc0', 1.4);
    for (let X = XP0 - 18; X < XP1 + 20; X += 20) { dot(x, X, PY0 - 13, 2.4, P.lapis); dot(x, X, PY1 + 13, 2.4, P.lapis); }
    for (const fx of [XP0 - 2, XP1 + 2]) for (const fy of [PY0 - 2, PY1 + 2]) { const ro = []; for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, q = k % 2 ? 8 : 15; ro.push([fx + Math.cos(a) * q, fy + Math.sin(a) * q]); } F(x, ro, '#f6f3ea', 1, OUT); dot(x, fx, fy, 5, P.lapis); dot(x, fx, fy, 2, '#fff'); }
    tiles(x, XP0 - 14, PY0 - 14, XP1 - XP0 + 28, 14, 1); tiles(x, XP0 - 14, PY1, XP1 - XP0 + 28, 14, 2);
    tiles(x, XP0 - 14, PY0, 14, PY1 - PY0, 3); tiles(x, XP1, PY0, 14, PY1 - PY0, 4);
    F(x, [[XP0, PY0], [XP1, PY0], [XP1, PY1], [XP0, PY1]], P.silver, 1.4);
    // tarnished silver water: basket-weave ripples
    x.save(); x.beginPath(); x.rect(XP0, PY0, XP1 - XP0, PY1 - PY0); x.clip();
    for (let y = PY0 + 8; y < PY1; y += 13) {
      const ln = []; for (let X = XP0; X <= XP1; X += 4) ln.push([X, y + Math.sin(X * 0.11 + y) * 3]);
      L(x, ln, 'rgba(190,198,200,0.45)', 1.1);
    }
    for (let i = 0; i < 70; i++) { const gx = XP0 + r() * (XP1 - XP0), gy = PY0 + r() * (PY1 - PY0); L(x, G.ellipse(gx, gy, 6, 2.4, 0, 10, Math.PI, TAU), 'rgba(220,226,228,0.5)', 0.9); }
    x.restore();
    // trees: cypress + blossoming almond pairs, rising into the gold sky
    for (const [tx, by, h] of [[-150, 470, 380], [400, 430, 330], [2040, 470, 380], [2700, 480, 380], [3120, 480, 360], [3560, 470, 390]]) {
      blossomTree(x, tx + 64, by + 6, 1, Math.round(tx) + 5);
      cypress(x, tx, by, h, 70, Math.round(tx));
    }
    // chi cloud band at the top of the sky (static ones; more drift live)
    for (let X = X0 + 80; X < X1; X += 330 + r() * 160) chi(x, X, 112 + r() * 40, 0.9 + r() * 0.5, r() < 0.5);
    x.save(); x.translate(2380, 500); x.scale(0.8, 0.8); x.translate(-2380, -500); kiosk(x, 2180, 2580, 500); x.restore();
    chinar(x, 760, 400, 41);
    carpet(x, 994, 292, 236, 120);
    // small rug for the poet
    F(x, [[790, 366], [940, 366], [940, 414], [790, 414]], P.lapis, 1.2);
    for (let X = 798; X < 936; X += 10) { dot(x, X, 372, 2, P.gold); dot(x, X + 5, 408, 2, P.gold); }
    // irises and tulips along the beds
    for (let i = 0; i < 60; i++) {
      const fx = X0 + r() * BGW, fy = 440 + r() * 540;
      if (Math.abs(fy - pathY(fx)) < 60) continue;
      L(x, [[fx, fy], [fx + 1, fy - 26]], P.green, 1.6);
      F(x, lens([fx, fy - 6], [fx - 12, fy - 20], 5), '#3f7c45', 0.8);
      const col = r() < 0.5 ? P.verm : '#5b5fb8';
      F(x, G.spline([[fx - 6, fy - 26], [fx - 7, fy - 36], [fx, fy - 31], [fx + 7, fy - 36], [fx + 6, fy - 26], [fx, fy - 22]], 5, true), col, 0.9);
    }
    // illuminated borders
    x.fillStyle = '#efe0bd'; x.fillRect(X0, 0, BGW, 86); x.fillRect(X0, 994, BGW, 86);
    for (let i = 0; i < 900; i++) dot(x, X0 + r() * BGW, r() < 0.5 ? r() * 70 : 1006 + r() * 74, 0.6 + r() * 1.6, 'rgba(200,155,50,0.8)');
    islimiBand(x, X0, X1, 38, 54, P.lapis, 11);
    L(x, [[X0, 11], [X1, 11]], P.gold, 1.4); L(x, [[X0, 65], [X1, 65]], P.gold, 1.4);
    jadval(x, X0, X1, 86, true);
    jadval(x, X0, X1, 994, false);
    x.fillStyle = '#b8352a'; x.fillRect(X0, 1016, BGW, 44);
    for (let X = X0 + 30; X < X1; X += 160) chi(x, X, 1040, 0.62, ((X / 160) | 0) % 2 === 0, P.gold, OUT);
    L(x, [[X0, 1016], [X1, 1016]], P.gold, 2); L(x, [[X0, 1060], [X1, 1060]], P.gold, 2);
    BG = c;
  }
  function buildPoem() {
    // gilded cartouche: faux nasta'liq + space for the Chinese gloss
    const w = 640, h = 140, c = C.make(w + 20, h + 20), x = c.getContext('2d');
    x.translate(10, 10);
    const sh = [];
    for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 + (i / 16) * Math.PI; sh.push([h / 2 + Math.cos(a) * h / 2, h / 2 + Math.sin(a) * h / 2]); }
    for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + (i / 16) * Math.PI; sh.push([w - h / 2 + Math.cos(a) * h / 2, h / 2 + Math.sin(a) * h / 2]); }
    F(x, [[0, 0], [w, 0], [w, h], [0, h]], P.lapis, 2);
    for (let i = 0; i < 60; i++) { const a = i * 2.39996, rr = 8 + (i % 7) * 4; dot(x, (i % 2 ? w - 20 : 20) + Math.cos(a) * rr * 0.5, (i % 4 < 2 ? 18 : h - 18) + Math.sin(a) * rr * 0.4, 1.6, P.gold); }
    F(x, sh, P.gold, 2);
    const inner = sh.map(([a, b]) => [w / 2 + (a - w / 2) * 0.94, h / 2 + (b - h / 2) * 0.86]);
    F(x, inner, '#fbf3df', 1.2);
    x.save(); C.path(x, inner, true); x.clip();
    for (let i = 0; i < 26; i++) chi(x, 40 + (i % 13) * 48, i < 13 ? 26 : h - 22, 0.32, i % 2 === 0, 'rgba(201,154,51,0.5)', 'rgba(138,100,32,0.5)');
    x.restore();
    faux(x, 70, w - 70, 62, 32, 4805, OUT);
    POEM = c;
  }
  function buildGrain() {
    GRAIN = C.grain(512, 512, '#ffffff', 9, 21, 3);
  }

  // ------------------------------------------------------------ figures ----
  function face(x, cx, cy, r, o = {}) {
    F(x, G.ellipse(cx, cy, r * 0.86, r, 0, 24), P.skin, 1.1);
    L(x, [[cx + r * 0.8, cy - r * 0.05], [cx + r * 0.98, cy + r * 0.22], [cx + r * 0.78, cy + r * 0.3]], OUT, 1);
    const lk = o.look || [0.5, 0];
    for (const ex of [cx + r * 0.46, cx - r * 0.06]) {
      const ey = cy - r * 0.08;
      if (o.squint) { L(x, G.quad([ex - 5, ey], [ex, ey + 2.4], [ex + 5, ey], 5), OUT, 1.3); }
      else {
        F(x, lens([ex - 5.5, ey], [ex + 5.5, ey], 4.4), '#fffaf0', 0.9);
        dot(x, ex + lk[0] * 2.2, ey + lk[1] * 1.2, 1.9, OUT);
        L(x, [[ex + 5.5, ey], [ex + 8, ey - 1.5]], OUT, 0.9);
      }
      L(x, G.quad([ex - 6, ey - 5 - (o.brow || 0)], [ex, ey - 8 - (o.brow || 0) * 1.4], [ex + 6, ey - 5.5], 6), OUT, 1.2);
    }
    const my = cy + r * 0.5, mx = cx + r * 0.44;
    if (o.mouth > 0.05) F(x, G.ellipse(mx, my, 3.2, 1.2 + o.mouth * 3, 0, 10), '#7a2018', 0.7);
    else L(x, [[mx - 3, my], [mx + 3, my - 0.5]], '#b23a2a', 1.4);
    if (o.mous) { L(x, G.quad([mx - 1, my - 3], [mx - 7, my - 2], [mx - 11, my + 1], 5), OUT, 1.2); L(x, G.quad([mx + 1, my - 3], [mx + 6, my - 3], [mx + 9, my - 1], 5), OUT, 1.1); }
    if (o.locks) for (const s of [-1]) L(x, spiral(cx + s * r * 0.82, cy + r * 0.25, 5, 1, 0, 1.2, 1, 12), OUT, 1.6);
  }
  function turban(x, cx, cy, r, o = {}) {
    if (o.baton) {
      F(x, [[cx - r * 0.2, cy - r * 1.1], [cx + r * 0.2, cy - r * 1.1], [cx + r * 0.17, cy - r * 2.25], [cx - r * 0.13, cy - r * 2.25]], P.verm, 1.1);
      dot(x, cx + 0.02 * r, cy - r * 2.25, r * 0.17, P.verm);
      for (let k = -1; k <= 1; k++) L(x, [[cx + k * r * 0.08, cy - r * 1.15], [cx + k * r * 0.06 + 0.02 * r, cy - r * 2.2]], P.vermD, 0.8);
    }
    const tb = G.spline([[cx - r * 1.02, cy - r * 0.32], [cx - r * 1.12, cy - r * 0.9], [cx - r * 0.5, cy - r * 1.4], [cx + r * 0.4, cy - r * 1.38], [cx + r * 1.02, cy - r * 0.85], [cx + r * 0.9, cy - r * 0.3], [cx, cy - r * 0.55]], 7, true);
    F(x, tb, o.col || '#fbf8f0', 1.2);
    for (let k = 0; k < 4; k++) L(x, G.quad([cx - r * 0.95, cy - r * (0.45 + k * 0.22)], [cx, cy - r * (0.75 + k * 0.2)], [cx + r * 0.92, cy - r * (0.5 + k * 0.2)], 8), 'rgba(90,100,130,0.6)', 0.9);
    if (o.plume) {
      F(x, lens([cx + r * 0.45, cy - r * 1.15], [cx + r * 1.2, cy - r * 2.55], r * 0.32, -r * 0.15), '#222', 1);
      L(x, G.quad([cx + r * 0.5, cy - r * 1.2], [cx + r * 0.95, cy - r * 1.8], [cx + r * 1.18, cy - r * 2.5], 6), '#ddd', 0.7);
      dot(x, cx + r * 0.42, cy - r * 1.1, r * 0.17, P.gold); dot(x, cx + r * 0.42, cy - r * 1.1, r * 0.08, P.verm);
    }
  }
  function sleeve(x, a, b, w0, w1, col) {
    const m = M.mix2(a, b, 0.5);
    const ln = G.quad(a, [m[0] + 6, m[1] + 8], b, 10);
    F(x, G.tube(ln, (u) => w0 + (w1 - w0) * u), col, 1.2);
    return ln;
  }
  function goldDots(x, pts, seed, n, col = P.gold) {
    const b = G.bounds(pts), r = PEL.rng(seed);
    x.save(); C.path(x, pts, true); x.clip();
    for (let i = 0; i < n; i++) {
      const px = b.x0 + r() * b.w, py = b.y0 + r() * b.h;
      for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; dot(x, px + Math.cos(a) * 2.2, py + Math.sin(a) * 2.2, 1.3, col); }
    }
    x.restore();
  }
  function court(t) {
    return {
      watch: M.smooth(2.25, 2.65, t),
      recite: M.smooth(4.7, 4.95, t) * (1 - M.smooth(6.2, 6.6, t)),
      cover: M.smooth(5.92, 6.15, t) * (1 - M.smooth(7.9, 8.3, t)),
    };
  }
  function drawPrince(x, bx, by, t, k, sc = 1) {
    x.save(); x.translate(bx, by); x.scale(sc, sc);
    const lean = 0.05 * k.watch - 0.1 * k.cover;
    const lower = G.spline([[-78, 0], [-84, -26], [-50, -50], [24, -56], [80, -36], [88, 0]], 6, true);
    F(x, lower, P.lapis, 1.4); goldDots(x, lower, 3, 26);
    F(x, [[-80, -4], [88, -4], [86, 4], [-78, 4]], P.verm, 1);
    x.save(); x.translate(0, -50); x.rotate(lean); x.translate(0, 50);
    const far0 = [-22, -126], cov = E.inOutCubic(k.cover);
    if (cov < 0.5) { sleeve(x, far0, M.mix2([-6, -70], [6, -150], cov * 2), 16, 12, P.vermD); dot(x, -4, -66, 6, P.skin); }
    const torso = G.spline([[-34, -50], [-40, -90], [-32, -128], [-8, -141], [20, -139], [34, -122], [36, -86], [32, -50]], 6, true);
    F(x, torso, P.verm, 1.4); goldDots(x, torso, 4, 18, P.goldL);
    L(x, G.quad([20, -138], [10, -100], [16, -52], 6), OUT, 1.1);
    F(x, [[-36, -60], [34, -60], [33, -48], [-35, -48]], P.white, 1.1);
    for (let X = -30; X < 32; X += 8) dot(x, X, -54, 1.5, P.gold);
    F(x, [[8, -50], [16, -50], [20, -18], [10, -16]], P.white, 1);
    F(x, [[-5, -150], [9, -150], [9, -138], [-5, -138]], P.skin, 1);
    // head
    const ht = -0.06 * k.cover + 0.06 * k.watch;
    x.save(); x.translate(2, -162); x.rotate(ht); x.translate(-2, 162);
    const look = k.cover > 0.5 ? [1, 0.3] : k.watch > 0.5 ? [1, 0.6] : [0.6, 0.8];
    face(x, 2, -162, 17, { look, mous: true, squint: k.cover > 0.4, brow: k.watch * 1.5 - k.cover * 2 });
    turban(x, 2, -162, 17, { baton: true, plume: true });
    x.restore();
    // near arm with the wine cup
    const sip = 1 - k.watch;
    const hand = M.mix2([58, -104], [30, -150], sip * (0.7 + 0.3 * Math.sin(t * 2)));
    sleeve(x, [24, -128], hand, 17, 11, P.verm);
    dot(x, hand[0] + 2, hand[1], 5.5, P.skin);
    F(x, G.spline([[hand[0] - 4, hand[1] - 10], [hand[0] + 12, hand[1] - 10], [hand[0] + 9, hand[1] - 2], [hand[0] - 1, hand[1] - 2]], 5, true), P.gold, 1);
    L(x, [[hand[0] - 3, hand[1] - 10], [hand[0] + 11, hand[1] - 10]], '#8a1f2a', 2);
    // far sleeve raised discreetly over the nose
    if (cov >= 0.5) {
      const tip = M.mix2([-6, -110], [16, -158], (cov - 0.5) * 2);
      const ln = sleeve(x, far0, tip, 16, 22, P.vermD);
      F(x, G.ellipse(tip[0] + 4, tip[1] + 2, 15, 10, -0.3, 16), P.vermD, 1.2);
      L(x, G.quad([tip[0] - 6, tip[1] + 6], [tip[0] + 4, tip[1] + 12], [tip[0] + 16, tip[1] + 6], 5), P.gold, 1.4);
      void ln;
    }
    x.restore();
    x.restore();
  }
  function drawPoet(x, bx, by, t, k, sc = 1) {
    x.save(); x.translate(bx, by); x.scale(sc, sc);
    const lower = G.spline([[-48, 0], [-54, -24], [-34, -48], [20, -52], [52, -26], [56, 0]], 6, true);
    F(x, lower, P.saffron, 1.4); goldDots(x, lower, 7, 10, '#a4521b');
    x.save(); x.translate(0, -46); x.rotate(0.08 - 0.06 * k.recite); x.translate(0, 46);
    const torso = G.spline([[-28, -44], [-32, -86], [-20, -118], [6, -126], [26, -110], [32, -74], [26, -44]], 6, true);
    F(x, torso, P.mal, 1.4); goldDots(x, torso, 8, 10, P.goldL);
    F(x, [[-30, -54], [30, -54], [29, -44], [-29, -44]], P.white, 1);
    const ht = 0.12 * (1 - k.watch) - 0.08 * k.recite;
    x.save(); x.translate(10, -142); x.rotate(ht); x.translate(-10, 142);
    const mouth = k.recite * (0.5 + 0.5 * Math.sin(t * 17));
    face(x, 10, -142, 16, { look: k.watch > 0.5 ? [1, 0.2 - k.recite * 0.6] : [0.6, 1], mouth, brow: k.recite * 1.5 });
    F(x, G.spline([[0, -134], [8, -124], [18, -104], [24, -122], [24, -134]], 5, true), '#f4f4f0', 1);
    turban(x, 10, -142, 16, { col: '#ffffff' });
    x.restore();
    // open book
    const bk = [44, -86];
    F(x, [[bk[0] - 22, bk[1] + 4], [bk[0] + 22, bk[1] + 2], [bk[0] + 22, bk[1] + 8], [bk[0] - 22, bk[1] + 10]], P.verm, 1);
    F(x, [[bk[0] - 20, bk[1] - 10], [bk[0], bk[1] - 6], [bk[0], bk[1] + 6], [bk[0] - 20, bk[1] + 4]], '#fbf6ea', 1);
    F(x, [[bk[0], bk[1] - 6], [bk[0] + 20, bk[1] - 11], [bk[0] + 20, bk[1] + 3], [bk[0], bk[1] + 6]], '#fbf6ea', 1);
    for (let i = 0; i < 4; i++) { L(x, [[bk[0] - 17, bk[1] - 5 + i * 2.6], [bk[0] - 3, bk[1] - 3 + i * 2.6]], OUT, 0.6); L(x, [[bk[0] + 3, bk[1] - 4 + i * 2.6], [bk[0] + 17, bk[1] - 8 + i * 2.6]], OUT, 0.6); }
    sleeve(x, [-8, -112], [bk[0] - 18, bk[1] + 4], 15, 10, P.malD); dot(x, bk[0] - 18, bk[1] + 4, 5, P.skin);
    const hand = M.mix2([bk[0] + 18, bk[1] + 2], [64, -150 + Math.sin(t * 5) * 4], k.recite);
    sleeve(x, [20, -112], hand, 15, 10, P.mal); dot(x, hand[0], hand[1], 5.5, P.skin);
    x.restore();
    x.restore();
  }
  function drawServant(x, bx, by, t, k, v, sc = 1) {
    x.save(); x.translate(bx, by); x.scale(sc, sc);
    const lean = 0.06 * k.watch - 0.1 * k.cover;
    x.rotate(lean);
    const robe = G.spline([[-24, -232], [-28, -150], [-36, -40], [-40, -2], [40, -2], [36, -40], [28, -150], [22, -232]], 6, true);
    F(x, robe, v ? P.lapis : P.mal, 1.4); goldDots(x, robe, 11 + v, 22, v ? P.gold : P.goldL);
    F(x, [[6, -150], [24, -150], [38, -4], [16, -4]], v ? P.saffron : '#e2793a', 1.1);
    F(x, [[-28, -156], [28, -156], [27, -144], [-27, -144]], P.white, 1); dot(x, 0, -150, 3, P.gold);
    F(x, G.ellipse(-16, 0, 12, 5, 0, 12), OUT, 0); F(x, G.ellipse(16, 0, 12, 5, 0, 12), OUT, 0);
    F(x, [[-6, -244], [8, -244], [8, -230], [-6, -230]], P.skin, 1);
    const hl = 0.1 * (1 - k.watch);
    x.save(); x.translate(2, -258); x.rotate(hl); x.translate(-2, 258);
    face(x, 2, -258, 15, { look: k.watch > 0.5 ? [1, 0.6] : [1, 0.2], locks: true, squint: k.cover > 0.6 && v === 0, brow: k.watch });
    turban(x, 2, -258, 15, { baton: true });
    x.restore();
    if (v === 0) {
      // tray of pomegranates
      const tray = [44, -172];
      sleeve(x, [-14, -222], [tray[0] - 26, tray[1] + 6], 15, 10, P.malD);
      F(x, G.ellipse(tray[0], tray[1] + 4, 40, 9, 0, 24), P.gold, 1.2);
      const pr = PEL.rng(4);
      for (let i = 0; i < 5; i++) {
        const px = tray[0] - 24 + i * 12 + pr() * 3, py = tray[1] - 4 - (i % 2) * 8;
        F(x, circ(px, py, 8.5, 16), P.verm, 1);
        F(x, [[px - 2, py - 9], [px, py - 13], [px + 2, py - 9]], P.vermD, 0.8);
        dot(x, px - 3, py - 3, 2, 'rgba(255,220,200,0.6)');
      }
      F(x, G.ellipse(tray[0] + 16, tray[1] - 10, 6, 5, 0, 10), '#f3e3c8', 0.9);
      for (let i = 0; i < 5; i++) dot(x, tray[0] + 13 + (i % 3) * 3, tray[1] - 12 + (i > 2 ? 3 : 0), 1.4, P.verm);
      sleeve(x, [16, -222], [tray[0] + 26, tray[1] + 6], 15, 10, P.mal);
      dot(x, tray[0] + 28, tray[1] + 4, 5, P.skin);
    } else {
      // ewer and cup
      const ew = [40, -150];
      sleeve(x, [-14, -222], [ew[0] - 14, ew[1] - 30], 15, 10, P.lapisD);
      F(x, G.spline([[ew[0] - 10, ew[1]], [ew[0] - 16, ew[1] - 22], [ew[0] - 6, ew[1] - 36], [ew[0] - 4, ew[1] - 56], [ew[0] + 4, ew[1] - 56], [ew[0] + 6, ew[1] - 36], [ew[0] + 16, ew[1] - 22], [ew[0] + 10, ew[1]]], 6, true), P.gold, 1.2);
      L(x, G.quad([ew[0] + 8, ew[1] - 34], [ew[0] + 26, ew[1] - 44], [ew[0] + 30, ew[1] - 60], 6), P.gold, 2.4);
      dot(x, ew[0] - 14, ew[1] - 30, 5, P.skin);
      const cu = M.mix2([30, -120], [44, -128], k.watch);
      sleeve(x, [16, -222], cu, 15, 10, P.lapis); dot(x, cu[0], cu[1], 5, P.skin);
      F(x, G.spline([[cu[0] - 6, cu[1] - 9], [cu[0] + 10, cu[1] - 9], [cu[0] + 7, cu[1] - 2], [cu[0] - 3, cu[1] - 2]], 5, true), P.gold, 1);
    }
    x.restore();
  }

  // ------------------------------------------------------- pool fish -------
  const PF = G.spline([[24, 0], [12, -7], [-10, -6], [-22, -2], [-22, 2], [-10, 6], [12, 7]], 6, true);
  const PFT = [[-20, 0], [-34, -9], [-30, 0], [-34, 9]];
  function poolFish(x, cx, cy, ang, s, t, mouth) {
    x.save(); x.translate(cx, cy); x.rotate(ang); x.scale(s, s);
    const sw = Math.sin(t * 9 + cx) * 0.25;
    F(x, G.rotAround(PFT, -20, 0, sw), '#e2702a', 1);
    for (const sy of [-1, 1]) F(x, lens([6, sy * 5], [-2, sy * 13], 5, sy), '#e9963f', 0.8);
    F(x, PF, '#f0a33a', 1.1);
    L(x, [[18, 0], [-16, 0]], P.goldL, 1.4);
    dot(x, 16, -4, 1.6, OUT); dot(x, 16, 4, 1.6, OUT);
    if (mouth) F(x, G.ellipse(24, 0, 2.2, 2.6 * mouth, 0, 8), OUT, 0);
    x.restore();
  }
  const FISHES = [[0.0, 1.0], [1.3, 0.92], [2.6, 1.08], [3.9, 0.95], [5.1, 1.0]];
  function fishPos(i, t, wx) {
    const [ph, s] = FISHES[i];
    const cx = (XP0 + XP1) / 2, cy = (PY0 + PY1) / 2, rx = (XP1 - XP0) * 0.36, ry = (PY1 - PY0) * 0.33;
    const a = t * 0.55 * (i % 2 ? 1 : -1) + ph, o = [cx + Math.cos(a) * rx * (0.6 + 0.4 * ((i * 37) % 5) / 5), cy + Math.sin(a) * ry * (0.7 + 0.1 * i)];
    const ang0 = a + (i % 2 ? Math.PI / 2 : -Math.PI / 2);
    const g = M.smooth(3.85, 4.4, t) * (1 - M.smooth(6.7, 7.4, t));
    const gx = wx + 70 + (i - 2) * 26, gy = PY1 - 34 - (i % 2) * 14;
    const pos = M.mix2(o, [gx + Math.sin(t * 3 + i) * 2, gy + Math.sin(t * 2 + i) * 2], g);
    let ang = ang0 + (-Math.PI / 2 - ang0 + Math.round((ang0 + Math.PI / 2) / TAU) * TAU) * g + Math.sin(t * 4 + i) * 0.1 * g;
    return { pos, ang, s: s * (1 + 0.15 * g), mouth: g > 0.6 ? 0.6 + 0.4 * Math.sin(t * 7 + i) : 0 };
  }

  // ---------------------------------------------- the miniature pelican ----
  const FRAME_ROLES = new Set(['frame']);
  function drawPelican(x, o, ex, t) {
    const { parts, info } = PEL.pelican.parts(o);
    x.save();
    x.translate(o.x, o.y); x.rotate(o.rot || 0);
    x.lineJoin = 'round'; x.lineCap = 'round';
    let wingN = 0, frameDone = false, bodyPts = null, fishN = 0;
    const wa = info.wheel;
    for (const p of parts) {
      const r = p.role;
      switch (r) {
        case 'thighFar': F(x, p.pts, '#ded5c3', 1.3); break;
        case 'legFar': case 'footFar': F(x, p.pts, '#b9542a', 1.2); break;
        case 'leg': case 'foot': F(x, p.pts, '#e2692b', 1.3); break;
        case 'thigh': F(x, p.pts, P.white, 1.4); scallops(x, p.pts, G.bounds(p.pts), 9, 3.6, 'rgba(110,95,75,0.55)', 0.8); break;
        case 'crankFar': case 'crank': L(x, p.pts, OUT, p.w); break;
        case 'pedalFar': case 'pedal': F(x, p.pts, P.verm, 1); break;
        case 'tire': {
          L(x, p.pts, '#1f1a16', p.w, true);
          const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, rr = b.w / 2;
          for (let i = 0; i < 18; i++) { const a = wa + (i / 18) * TAU; dot(x, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 1.5, P.goldL); }
          break;
        }
        case 'rim': L(x, p.pts, OUT, 4, true); L(x, p.pts, P.gold, 2.4, true); break;
        case 'spoke': L(x, p.pts, OUT, 0.9); break;
        case 'hub': {
          const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, rr = Math.max(5, b.w / 2);
          const ro = []; for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU + wa, q = k % 2 ? rr * 0.6 : rr * 1.25; ro.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
          F(x, ro, P.gold, 1); dot(x, cx, cy, rr * 0.35, P.verm);
          break;
        }
        case 'frame': {
          if (frameDone) break;
          frameDone = true;
          const fr = parts.filter((q) => FRAME_ROLES.has(q.role));
          for (const q of fr) L(x, q.pts, OUT, q.w + 3);
          for (const q of fr) L(x, q.pts, P.lapis, q.w);
          // gold arabesque inlay along each tube
          x.strokeStyle = P.goldL; x.lineWidth = 1.1; x.beginPath();
          for (const q of fr) {
            const a = q.pts[0], b = q.pts[q.pts.length - 1], Ln = Math.hypot(b[0] - a[0], b[1] - a[1]);
            if (Ln < 40) continue;
            const d = [(b[0] - a[0]) / Ln, (b[1] - a[1]) / Ln], n = [-d[1], d[0]], A = q.w * 0.28;
            for (let s = 6; s <= Ln - 6; s += 2) { const o2 = Math.sin(s * 0.22) * A, px = a[0] + d[0] * s + n[0] * o2, py = a[1] + d[1] * s + n[1] * o2; s === 6 ? x.moveTo(px, py) : x.lineTo(px, py); }
          }
          x.stroke();
          for (const q of fr) {
            const a = q.pts[0], b = q.pts[q.pts.length - 1], Ln = Math.hypot(b[0] - a[0], b[1] - a[1]);
            for (let s = 14; s < Ln - 8; s += 28.6) { const k2 = s / Ln; dot(x, a[0] + (b[0] - a[0]) * k2, a[1] + (b[1] - a[1]) * k2, 1.6, P.verm); }
          }
          break;
        }
        case 'chainring': {
          const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
          const ro = []; for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU + o.crank, q = k % 2 ? 14 : 19; ro.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
          F(x, ro, P.gold, 1.1); dot(x, cx, cy, 6, P.lapis);
          break;
        }
        case 'chain': x.setLineDash([2.5, 2.5]); L(x, p.pts, OUT, 2); x.setLineDash([]); break;
        case 'bar': L(x, p.pts, OUT, p.w + 2.6); L(x, p.pts, P.gold, p.w); break;
        case 'saddle':
          if (p.fill) { F(x, p.pts, P.verm, 1.3); L(x, p.pts.map(([a, b]) => [a * 0.88 + (-50) * 0.12, b * 0.8 + (-210) * 0.2]), P.goldL, 1.2, true); }
          else { L(x, p.pts, OUT, p.w + 2.4); L(x, p.pts, P.gold, p.w); }
          break;
        case 'neck': {
          F(x, p.pts, P.white, 1.5);
          const n = p.pts.length / 2;
          x.strokeStyle = 'rgba(110,95,75,0.55)'; x.lineWidth = 0.8; x.beginPath();
          for (let q = 2; q < n - 2; q += 2) { const a = p.pts[q], b = p.pts[p.pts.length - 1 - q], m1 = M.mix2(a, b, 0.2), m2 = M.mix2(a, b, 0.7); x.moveTo(m1[0], m1[1]); x.quadraticCurveTo((m1[0] + m2[0]) / 2, (m1[1] + m2[1]) / 2 + 3, m2[0], m2[1]); }
          x.stroke();
          break;
        }
        case 'tail': {
          F(x, p.pts, P.white, 1.4);
          const b = G.bounds(p.pts);
          for (let i = 0; i < 5; i++) L(x, G.quad([b.x1 - 4, b.y0 + 8 + i * 6], [b.x0 + 26, b.y0 + 10 + i * 7], [b.x0 + 4, b.y0 + 10 + i * 9], 6), 'rgba(80,70,60,0.6)', 0.8);
          break;
        }
        case 'body': bodyPts = p.pts; F(x, p.pts, P.white, 1.6); scallops(x, p.pts, G.bounds(p.pts), 11, 4.2, 'rgba(120,104,82,0.45)', 0.8); break;
        case 'bodyShade': if (bodyPts) { x.save(); C.path(x, bodyPts, true); x.clip(); F(x, p.pts, 'rgba(214,200,175,0.45)', 0); x.restore(); } break;
        case 'wing': {
          wingN++;
          if (wingN === 1) {
            F(x, p.pts, '#eef0ee', 0);
            const b = G.bounds(p.pts);
            x.save(); C.path(x, p.pts, true); x.clip();
            // secondaries: long striped feathers
            for (let i = 0; i < 7; i++) {
              const y0 = b.y0 + 18 + i * 6.5;
              F(x, G.spline([[b.x1 - 52 - i * 3, y0 - 3], [b.x0 + 60, y0 + 2 + i], [b.x0 + 2, y0 + 14 + i * 2], [b.x0 + 60, y0 + 9 + i], [b.x1 - 52 - i * 3, y0 + 4]], 5, true), i % 2 ? '#d9e0e6' : '#c3cfdb', 0.8);
              L(x, G.quad([b.x1 - 56 - i * 3, y0 + 0.5], [b.x0 + 60, y0 + 5 + i], [b.x0 + 8, y0 + 13 + i * 2], 6), P.gold, 0.7);
            }
            // coverts: rows of scale feathers with gold tips
            for (let j = 0; j < 4; j++) for (let i = 0; i < 7 - j; i++) {
              const cx = b.x1 - 18 - i * 12 - j * 6, cy = b.y0 + 9 + j * 8;
              F(x, G.ellipse(cx, cy, 6.5, 6, 0, 10, 0, Math.PI).concat([[cx - 6.5, cy - 4], [cx + 6.5, cy - 4]]), j % 2 ? '#f7f3ea' : '#e6ebef', 0.8);
              dot(x, cx, cy + 3.5, 1.1, P.gold);
            }
            x.restore();
            F(x, p.pts, null, 1.6);
          } else { F(x, p.pts, P.white, 1.5); const b = G.bounds(p.pts); L(x, [[b.x0 + 8, (b.y0 + b.y1) / 2], [b.x1 - 10, b.y0 + 10]], 'rgba(110,95,75,0.5)', 0.8); }
          break;
        }
        case 'wingtip': {
          F(x, p.pts, '#1f2333', 1.3);
          const b = G.bounds(p.pts);
          x.save(); C.path(x, p.pts, true); x.clip();
          for (let i = 0; i < 4; i++) L(x, G.quad([b.x1, b.y0 + 3 + i * 6], [b.x0 + b.w * 0.5, b.y0 + 5 + i * 7], [b.x0, b.y0 + 8 + i * 8], 6), P.gold, 0.8);
          x.restore();
          break;
        }
        case 'featherLine': L(x, p.pts, 'rgba(60,50,40,0.6)', 0.9); break;
        case 'fish': fishN++;
          F(x, p.pts, '#b3bcc2', 1.1);
          if (fishN === 2) { const b = G.bounds(p.pts); for (let i = 0; i < 8; i++) dot(x, b.x0 + 14 + i * 11, b.y0 + b.h * 0.45 + (i % 2) * 3, 1.5, P.gold); }
          break;
        case 'pouch': {
          x.globalAlpha = 0.84; F(x, p.pts, '#f0b07c', 0); x.globalAlpha = 1;
          F(x, p.pts, null, 1.5);
          x.save(); C.path(x, p.pts, true); x.clip();
          const b = G.bounds(p.pts);
          for (let i = 0; i < 6; i++) L(x, spiral(b.x0 + 20 + i * 24, b.y0 + b.h * 0.55 + (i % 2) * 8, 7, 1.5, i, 0.9, i % 2 ? 1 : -1, 12), 'rgba(176,120,40,0.8)', 0.9);
          x.restore();
          break;
        }
        case 'pouchLine': L(x, p.pts, P.gold, 1.4); break;
        case 'crest': F(x, p.pts, P.white, 1.3); { const b = G.bounds(p.pts); for (let i = 0; i < 3; i++) L(x, G.quad([b.x1 - 2, b.y0 + 5 + i * 4], [b.x0 + 16, b.y0 + 3 + i * 5], [b.x0 + 2, b.y0 + 5 + i * 6], 5), 'rgba(80,70,60,0.6)', 0.7); } break;
        case 'head': F(x, p.pts, P.white, 1.6); break;
        case 'beak': F(x, p.pts, P.saffron, 1.5); break;
        case 'beakLine': L(x, p.pts, P.goldD, 1.2); L(x, p.pts.map(([a, b]) => [a, b - 3]), P.goldL, 1); break;
        case 'beakTip': F(x, p.pts, P.verm, 1.2); break;
        case 'eyeWhite': {
          const e = info.eye, hc = info.headCenter, tilt = (o.headTilt || 0) + (o.lean || 0) * 0.5;
          x.save(); x.translate(e[0], e[1]); x.rotate(tilt);
          const half = ex.lid || 0;
          F(x, lens([-12, 1], [11, 0], 13, 0), '#fffdf6', 1.4);
          const lk = o.look || [0, 0];
          dot(x, 1 + lk[0] * 3, -0.5 + lk[1] * 2.4, 5, OUT);
          dot(x, 2.4 + lk[0] * 3, -2.5 + lk[1] * 2.4, 1.5, '#fff');
          if (half > 0) { x.save(); C.path(x, lens([-12, 1], [11, 0], 13, 0), true); x.clip(); x.fillStyle = P.white; x.fillRect(-14, -9, 28, 18 * half); x.restore(); L(x, [[-12, -8 + 16 * half], [11, -8 + 16 * half]], OUT, 1.2); }
          L(x, G.quad([11, 0], [15, -1], [19, -4], 4), OUT, 1.4);
          const br = ex.brow || 0;
          L(x, G.quad([-11, -11 - br * 4], [0, -16 - br * 7], [12, -12 - br * 2], 8), OUT, 1.8);
          x.restore();
          void hc;
          break;
        }
        case 'pupil': case 'glint': case 'lid': break;
        case 'eyeLine': L(x, p.pts, OUT, 2.4); break;
        case 'bell': F(x, p.pts, P.gold, 1.2); break;
        default: break;
      }
    }
    x.restore();
    return info;
  }

  // ------------------------------------------------------------- poses -----
  function pose(t, tAbs) {
    const px = pxAt(t), cam = camX(t);
    const yR = pathY(px - 122), yF = pathY(px + 122);
    const o = { x: px - cam, y: (yR + yF) / 2, rot: Math.atan2(yF - yR, 244), fish: 'fresh', spokes: 16 };
    o.crank = PEL.crankAt(tAbs) + crankRaw(t) + CR_CORR * M.smooth(7.9, 8.85, t);
    const ex = { brow: 0, lid: 0 };
    // puzzled by the painted-uphill path
    const pz = M.smooth(1.35, 1.6, t) * (1 - M.smooth(2.7, 3.0, t));
    if (pz > 0) {
      const back = M.smooth(1.4, 1.65, t) * (1 - M.smooth(2.0, 2.2, t));
      o.look = M.mix2([0.4, -0.4], [-1, 0.5], back);
      o.headTilt = -0.16 * back + 0.12 * Math.sin(t * 3) * pz;
      ex.brow = pz;
      o.lean = 0.06 * pz;
    }
    // court reactions
    if (t > 2.7 && t < 3.6) o.look = [-1, -0.2];
    // on the pool: looks down at the water; then at the fish
    const dn = M.smooth(3.55, 3.85, t) * (1 - M.smooth(4.75, 4.95, t));
    if (dn > 0) { o.look = [0.4, 1]; o.headTilt = 0.22 * dn; o.neck = 0.1 * dn; ex.brow = 0.6 * dn; }
    o.footDown = M.smooth(4.1, 4.4, t) * (1 - M.smooth(7.1, 7.3, t));
    // poem: looks up at the cartouche
    const pm = M.smooth(4.85, 5.05, t) * (1 - M.smooth(5.85, 6.0, t));
    if (pm > 0) { o.look = [-0.2, -1]; o.headTilt = -0.12 * pm; }
    // the prince covers his nose: embarrassed half-lidded glance at the pouch
    const ps = M.smooth(6.0, 6.15, t) * (1 - M.smooth(7.0, 7.2, t));
    if (ps > 0) { o.look = [-1, 0.2]; ex.lid = 0.45 * ps; o.headTilt = -0.06 * ps; }
    o.bell = t > 7.2 && t < 7.9 ? 1 - (t - 7.2) / 0.7 : 0;
    // whee downhill
    const dh = M.smooth(7.6, 7.8, t) * (1 - M.smooth(8.4, 8.65, t));
    if (dh > 0.5) o.eye = 'happy';
    o.lean = (o.lean || 0) + 0.08 * dh;
    return { o, ex };
  }

  // ------------------------------------------------------------ the scene --
  PEL.scene({
    id: 'persian',
    year: 1590,
    place: '萨法维波斯 · 细密画',
    placeEn: 'Safavid Persia · Miniature Painting',
    fresh: 46,
    hudDark: true,
    transitionIn: 'wipe',
    init() {
      buildBG();
      buildPoem();
      buildGrain();
    },
    render(ctx, t) {
      if (GPAT_CTX !== ctx) { GPAT = ctx.createPattern(GRAIN, 'repeat'); GPAT_CTX = ctx; }
      const tAbs = this.start + t;
      const cam = camX(t);
      ctx.save();
      const ox = M.clamp(Math.round(cam - WX0), 0, BGW - W);
      ctx.drawImage(BG, ox, 0, W, H, 0, 0, W, H);
      ctx.save();
      ctx.translate(-(WX0 + ox), 0);
      // --- live world layer (world coords) ---
      // drifting chi clouds & birds in the gold sky
      for (let i = 0; i < 7; i++) {
        const bx = WX0 + 300 + i * 560 + Math.sin(t * 0.3 + i) * 30 + t * 12, by = 150 + (i % 3) * 30;
        chi(ctx, bx, by, 0.75 + (i % 2) * 0.25, i % 2 === 1, '#f7f3ea', '#2c4f8f');
      }
      for (let i = 0; i < 3; i++) {
        const bx = 400 + i * 900 + t * 40, by = 190 + i * 22 + Math.sin(t * 2 + i) * 6, f = Math.sin(t * 12 + i * 2) * 7;
        L(ctx, [[bx - 12, by - f], [bx, by], [bx + 12, by - f]], OUT, 1.6);
      }
      const k = court(t);
      drawServant(ctx, 560, 418, t, k, 1, 1.1);
      drawServant(ctx, 650, 412, t, k, 0, 1.1);
      drawPoet(ctx, 860, 408, t, k, 1.25);
      drawPrince(ctx, 1112, 400, t, k, 1.25);
      // pool fish
      const { o, ex } = pose(t, tAbs);
      const pxw = pxAt(t);
      ctx.save(); ctx.beginPath(); ctx.rect(XP0, PY0, XP1 - XP0, PY1 - PY0); ctx.clip();
      for (let i = 0; i < FISHES.length; i++) { const f = fishPos(i, t, pxw); poolFish(ctx, f.pos[0], f.pos[1], f.ang, f.s, t, f.mouth); }
      // the fish's breath: little silver rings rising
      if (t > 4.3 && t < 6.8) for (let i = 0; i < 6; i++) { const a = ((t - 4.3 + i * 0.37) % 1.1) / 1.1, f = fishPos(i % 5, t, pxw); L(ctx, circ(f.pos[0] + 10, f.pos[1] - 22 - a * 30, 2 + a * 4, 12), `rgba(230,234,236,${1 - a})`, 1, true); }
      ctx.restore();
      // the poem cartouche (appears gilded at 4.8, written right to left)
      if (t > 4.75) {
        const cw = POEM.width, ch = POEM.height, cxw = 1470, cyw = 90;
        const ap = E.outBack(M.inv(4.75, 5.05, t));
        ctx.save();
        ctx.translate(cxw + cw / 2, cyw + ch / 2); ctx.scale(0.9 + 0.1 * ap, ap); ctx.translate(-cw / 2, -ch / 2);
        ctx.drawImage(POEM, 0, 0);
        // the script is revealed right → left; until then a parchment veil
        const rv = M.inv(4.9, 5.6, t);
        if (rv < 1) { ctx.fillStyle = '#fbf3df'; ctx.fillRect(40, 30, (cw - 80) * (1 - rv), 62); }
        const gl = T.typed('诗曰：铁骑之鸟，其香远播', t, 5.25, 16);
        T.draw(ctx, gl, cw / 2, ch - 32, { size: 28, font: 'serif', weight: 700, color: P.vermD, align: 'center', base: 'middle' });
        // gold glint sweeping across
        const gx = M.lerp(-80, cw + 80, M.inv(4.8, 5.4, t));
        const g = ctx.createLinearGradient(gx - 60, 0, gx + 60, 0);
        g.addColorStop(0, 'rgba(255,250,220,0)'); g.addColorStop(0.5, 'rgba(255,250,220,0.55)'); g.addColorStop(1, 'rgba(255,250,220,0)');
        ctx.fillStyle = g; ctx.globalCompositeOperation = 'lighter'; ctx.fillRect(0, 0, cw, ch); ctx.globalCompositeOperation = 'source-over';
        ctx.restore();
      }
      ctx.restore();
      // --- the pelican (screen coords) ---
      const info = drawPelican(ctx, o, ex, t);
      // the puzzled question mark, Persian style (؟)
      const qk = M.smooth(1.45, 1.65, t) * (1 - M.smooth(2.5, 2.7, t));
      if (qk > 0) {
        const hc = PEL.pelican.toScreen(o, info.headCenter), qx = hc[0] + 52, qy = hc[1] - 78 + Math.sin(t * 5) * 4;
        ctx.save(); ctx.globalAlpha = qk; ctx.translate(qx, qy); ctx.scale(1.4, 1.4);
        ctx.fillStyle = P.gold; nib(ctx, G.spline([[9, -18], [0, -27], [-12, -22], [-12, -11], [-2, -4], [-2, 6]], 6), 7.5);
        ctx.fillStyle = OUT; nib(ctx, G.spline([[9, -18], [0, -27], [-12, -22], [-12, -11], [-2, -4], [-2, 6]], 6), 5);
        F(ctx, [[-2, 11], [2, 15], [-2, 19], [-6, 15]], OUT, 1, P.gold);
        ctx.restore();
      }
      // the delicate smell: olive-green cloud ribbons drifting to the prince
      if (t > 5.4 && t < 7.0) {
        const pc = PEL.pelican.toScreen(o, info.pouchCenter);
        for (let i = 0; i < 3; i++) {
          const a = M.inv(5.4 + i * 0.18, 6.4 + i * 0.18, t), fade = Math.sin(Math.PI * a) * (1 - M.smooth(6.7, 7.0, t));
          if (a <= 0 || fade <= 0) continue;
          const sx = M.lerp(pc[0] - 10, 1112 - cam + 60, a), sy = M.lerp(pc[1] - 30, 200 + i * 18, a) - Math.sin(Math.PI * a) * 60;
          ctx.save(); ctx.globalAlpha = fade * 0.9; chi(ctx, sx, sy, 0.55 + 0.2 * a, true, '#c3cf8a', '#5d6b2a'); ctx.restore();
        }
      }
      // gouache grain over everything
      ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.6;
      GPAT.setTransform(new DOMMatrix().translateSelf(-(Math.round(cam) % 512), 0));
      ctx.fillStyle = GPAT; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
    },
    cues: [
      { t: 1.2, sfx: 'slide_up', gain: 0.6 },
      { t: 1.8, sfx: 'pluck', gain: 0.5 },
      { t: 2.4, sfx: 'pluck' },
      { t: 3.0, sfx: 'pluck', gain: 0.5 },
      { t: 3.9, sfx: 'ooh' },
      { t: 4.8, sfx: 'chime' },
      { t: 5.4, sfx: 'pluck', gain: 0.5 },
      { t: 6.0, sfx: 'pop' },
      { t: 7.2, sfx: 'bell' },
      { t: 7.6, sfx: 'slide_down', gain: 0.6 },
      { t: 8.4, sfx: 'pluck', gain: 0.4 },
    ],
  });
})();
