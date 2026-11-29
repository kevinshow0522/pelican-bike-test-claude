// ============================================================================
// SUMER · Standard of Ur (c. 2600 BC) — shell / lapis / red-limestone inlay.
// Gag: the chariot driver sees the pelican's SPOKED wheels (new tech), chisels
// three holes into his own solid wheel… which crumbles into tesserae. The cart
// drops and is dragged on; the pelican side-eyes it and rings past.
// ============================================================================
(function () {
  const { M, E, G, C } = PEL;
  const W = 1920, H = 1080;

  // ------------------------------------------------------------- layout ----
  const TOPR = [20, 298], BANDA = [298, 334], MIDR = [334, 840], BANDB = [840, 876], BOTR = [876, 1160];
  const V = 209.4; // ground speed (px/s): the three chisel holes land 120° apart
  const K_TOP = 0.8, K_BA = 0.9, K_BOT = 1.14;
  const CART_X = 1166; // screen x of the cart's rear axle while it keeps pace
  const RW = 60; // cart wheel radius
  const FLOOR = -72; // cart floor (cart-local y)
  const FK = 3.0; // crew px per unit
  const BIT = '#1d1510';
  const HOLE_T = [3.6, 4.2, 4.8];
  const CRASH = 5.4;
  const STRIKE_A = -1.95; // screen angle of the strike point on the rear wheel
  const STRIKE_R = 0.56 * RW;

  // -------------------------------------------------- motion integrals -----
  const T0 = -1, DT = 1 / 240, NT = Math.ceil((11.5 - T0) / DT);
  let S_TAB = null, XC_TAB = null;
  const boost = (t) => 2.2 * M.smooth(6.6, 7.3, t) * (1 - M.smooth(8.4, 8.95, t));
  const cartV = (t) => V * (t < CRASH ? 1 : 0.05 + 0.95 * (1 - M.smooth(CRASH, 6.8, t)));
  function buildTables() {
    S_TAB = new Float32Array(NT + 1);
    XC_TAB = new Float32Array(NT + 1);
    let s = 0, x = 0;
    for (let i = 0; i <= NT; i++) {
      const t = T0 + i * DT;
      S_TAB[i] = s; XC_TAB[i] = x;
      s += V * (1 + boost(t)) * DT;
      x += cartV(t) * DT;
    }
    const i0 = Math.round((0 - T0) / DT), s0 = S_TAB[i0], x0 = XC_TAB[i0];
    for (let i = 0; i <= NT; i++) { S_TAB[i] -= s0; XC_TAB[i] -= x0; }
  }
  const lookup = (tab, t) => {
    const f = M.clamp((t - T0) / DT, 0, NT - 1), i = Math.floor(f), k = f - i;
    return tab[i] + (tab[i + 1] - tab[i]) * k;
  };
  const Smid = (t) => lookup(S_TAB, t);
  const Xcart = (t) => lookup(XC_TAB, t);
  const sOff = (t, k) => 60 + (Smid(t) - Smid(-0.7)) * k;

  // ------------------------------------------------------------ textures ---
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  function pnoise(x, y, px, py, seed) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const X0 = ((xi % px) + px) % px, X1 = (X0 + 1) % px, Y0 = ((yi % py) + py) % py, Y1 = (Y0 + 1) % py;
    const a = PEL.hash(X0, Y0, seed), b = PEL.hash(X1, Y0, seed), c = PEL.hash(X0, Y1, seed), d = PEL.hash(X1, Y1, seed);
    const u = fade(xf), v = fade(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function pfbm(x, y, px, py, oct, seed) {
    let s = 0, amp = 0.5, n = 0, f = 1;
    for (let i = 0; i < oct; i++) {
      s += amp * pnoise(x * f, y * f, px * f, py * f, seed + i * 31);
      n += amp; amp *= 0.5; f *= 2;
    }
    return s / n;
  }
  function texCanvas(w, h, fn) {
    const c = C.make(w, h), x = c.getContext('2d');
    const img = x.createImageData(w, h), d = img.data;
    let i = 0;
    const out = [0, 0, 0];
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++, i += 4) {
      fn(xx, y, out);
      d[i] = out[0]; d[i + 1] = out[1]; d[i + 2] = out[2]; d[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  const TEX = {}, PAT = {};
  function buildMaterials() {
    const N = 256;
    TEX.shell = texCanvas(N, N, (x, y, o) => {
      const m = pfbm(x / N * 4, y / N * 4, 4, 4, 4, 11);
      const band = Math.sin((y / N) * Math.PI * 2 * 11 + pfbm(x / N * 3, y / N * 3, 3, 3, 3, 12) * 9);
      const g = (PEL.hash(x, y, 13) - 0.5) * 8;
      const pore = PEL.hash(x, y, 14) < 0.004 ? -26 : 0;
      const v = (m - 0.5) * 26 + band * 3.5 + g + pore;
      o[0] = 233 + v; o[1] = 220 + v * 0.95; o[2] = 190 + v * 0.85 - (m - 0.5) * 12;
    });
    TEX.red = texCanvas(N, N, (x, y, o) => {
      const m = pfbm(x / N * 6, y / N * 6, 6, 6, 4, 21), m2 = pfbm(x / N * 16, y / N * 16, 16, 16, 2, 22);
      const g = (PEL.hash(x, y, 23) - 0.5) * 12;
      const spk = PEL.hash(x, y, 24) < 0.01 ? 36 : 0;
      const v = (m - 0.5) * 50 + (m2 - 0.5) * 20 + g;
      o[0] = 150 + v + spk; o[1] = 54 + v * 0.45 + spk * 0.8; o[2] = 38 + v * 0.3 + spk * 0.7;
    });
    TEX.carn = texCanvas(N, N, (x, y, o) => {
      const m = pfbm(x / N * 3, y / N * 3, 3, 3, 4, 31), m2 = pfbm(x / N * 10, y / N * 10, 10, 10, 3, 32);
      const g = (PEL.hash(x, y, 33) - 0.5) * 6;
      const cloud = Math.max(0, m - 0.5) * 150;
      const dark = Math.max(0, 0.42 - m2) * 90;
      const v = (m2 - 0.5) * 22 + g - dark;
      o[0] = 196 + v + cloud * 0.4; o[1] = 92 + v * 0.6 + cloud * 0.45; o[2] = 50 + v * 0.4 + cloud * 0.25;
    });
    TEX.shale = texCanvas(N, N, (x, y, o) => {
      const m = pfbm(x / N * 2, y / N * 8, 2, 8, 3, 41);
      const g = (PEL.hash(x, y, 43) - 0.5) * 8;
      const v = (m - 0.5) * 24 + g;
      o[0] = 46 + v; o[1] = 39 + v; o[2] = 35 + v;
    });
    TEX.gold = texCanvas(N, N, (x, y, o) => {
      const m = pfbm(x / N * 4, y / N * 4, 4, 4, 3, 51);
      const st = Math.sin((x + y * 0.3) / N * Math.PI * 2 * 6 + m * 5);
      const v = (m - 0.5) * 50 + st * 20;
      o[0] = 214 + v; o[1] = 166 + v * 0.9; o[2] = 72 + v * 0.5;
    });
    TEX.nacre = texCanvas(N, N, (x, y, o) => {
      const m = pfbm(x / N * 3, y / N * 3, 3, 3, 4, 61);
      const ph = m * 14 + (x + y) / N * 8;
      o[0] = 208 + Math.sin(ph) * 22; o[1] = 214 + Math.sin(ph + 2.1) * 18; o[2] = 220 + Math.sin(ph + 4.2) * 20;
    });
    TEX.copper = texCanvas(N, N, (x, y, o) => {
      const m = pfbm(x / N * 4, y / N * 4, 4, 4, 3, 81);
      const v = (m - 0.5) * 50;
      const pat = Math.max(0, m - 0.6) * 200;
      o[0] = 150 + v - pat * 0.5; o[1] = 92 + v * 0.7 + pat * 0.25; o[2] = 56 + v * 0.5 + pat * 0.2;
    });
  }
  function makePatterns(ctx) {
    for (const k in TEX) PAT[k] = ctx.createPattern(TEX[k], 'repeat');
  }

  // lapis-lazuli tesserae: horizontally tileable Voronoi mosaic
  function makeLapis(Wt, Ht, cell, seed, bright = 1) {
    const nx = Math.round(Wt / cell), ny = Math.ceil(Ht / cell) + 1;
    const r = PEL.rng(seed);
    const N = nx * ny;
    const SX = new Float32Array(N), SY = new Float32Array(N);
    const CR = new Float32Array(N), CG = new Float32Array(N), CB = new Float32Array(N);
    const FL = new Uint8Array(N), VA = new Float32Array(N), PY = new Float32Array(N);
    const pal = [[20, 33, 96], [25, 42, 118], [17, 28, 84], [30, 50, 132], [22, 37, 106], [38, 62, 150], [36, 46, 90], [16, 27, 92], [27, 40, 104]];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      SX[k] = (i + 0.5 + (r() - 0.5) * 0.92) * cell;
      SY[k] = (j + 0.5 + (r() - 0.5) * 0.92) * cell;
      const p = pal[Math.floor(r() * pal.length)], v = (0.86 + r() * 0.28) * bright;
      CR[k] = p[0] * v; CG[k] = p[1] * v; CB[k] = p[2] * v;
      const q = r();
      FL[k] = q < 0.009 ? 1 : q < 0.05 ? 2 : 0; // 1 missing, 2 calcite-veined
      VA[k] = r() * Math.PI;
      PY[k] = r() < 0.12 ? 0.012 : 0.0016;
    }
    return texCanvas(Wt, Ht, (x, y, o) => {
      const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
      let d1 = 1e9, d2 = 1e9, k1 = 0, x1 = 0, y1 = 0, x2 = 0, y2 = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const j = cy + dy;
        if (j < 0 || j >= ny) continue;
        for (let dx = -1; dx <= 1; dx++) {
          let i = cx + dx, off = 0;
          if (i < 0) { i += nx; off = -Wt; } else if (i >= nx) { i -= nx; off = Wt; }
          const k = j * nx + i, px = SX[k] + off, py = SY[k];
          const d = (x - px) * (x - px) + (y - py) * (y - py);
          if (d < d1) { d2 = d1; x2 = x1; y2 = y1; d1 = d; k1 = k; x1 = px; y1 = py; }
          else if (d < d2) { d2 = d; x2 = px; y2 = py; }
        }
      }
      const sep = Math.hypot(x2 - x1, y2 - y1) || 1;
      const e = (d2 - d1) / (2 * sep);
      const nn = PEL.hash(x >> 1, y >> 1, 5) - 0.5;
      const gw = 0.75 + PEL.hash(Math.floor(x / 7), Math.floor(y / 7), 7) * 0.9;
      if (e < gw) {
        const dust = PEL.hash(x, y, 8) < 0.1 ? 22 : 0;
        o[0] = 12 + nn * 8 + dust; o[1] = 11 + nn * 8 + dust * 0.9; o[2] = 16 + nn * 10 + dust * 0.7;
        return;
      }
      const fl = FL[k1];
      const lx = (x - x1) / cell, ly = (y - y1) / cell;
      const dome = M.smooth(gw, gw + 3.5, e);
      if (fl === 1) {
        const rim = M.smooth(gw, gw + 3, e);
        const v = 30 + nn * 12 + (lx + ly) * 12 * (1 - rim);
        o[0] = v + 7; o[1] = v + 1; o[2] = v - 3;
        return;
      }
      const lit = 0.8 + 0.2 * dome - (lx + ly) * 0.14;
      const mott = PEL.noise(x * 0.11, y * 0.11, 9) - 0.5;
      let Rr = CR[k1] * (lit + mott * 0.3), Gc = CG[k1] * (lit + mott * 0.3), B = CB[k1] * (lit + mott * 0.24);
      if (fl === 2) {
        const a = VA[k1];
        const s = (x - x1) * Math.cos(a) + (y - y1) * Math.sin(a) + Math.sin(x * 0.4 + y * 0.25) * 1.5;
        const vein = Math.max(0, 1 - Math.abs(s - 2) / 1.6);
        Rr += vein * 55; Gc += vein * 60; B += vein * 52;
      }
      if (PEL.hash(x, y, 11) < PY[k1]) { Rr = 214; Gc = 176; B = 86; }
      else if (PEL.hash(x, y, 12) < PY[k1] * 0.5) { Rr = 140; Gc = 122; B = 80; }
      const spc = Math.max(0, 1 - Math.hypot(lx + 0.2, ly + 0.22) * 5) * dome;
      Rr += spc * 26; Gc += spc * 32; B += spc * 44;
      o[0] = Rr; o[1] = Gc; o[2] = B;
    });
  }

  // --------------------------------------------------- inlay renderer ------
  // R.k = px per local unit (keeps line widths constant), R.fx = mirror sign
  const R = { k: 1, fx: 1, cheap: false };
  const PM = new DOMMatrix();
  function usePat(mat, seed) {
    const p = PAT[mat];
    const k = 1 / R.k;
    p.setTransform(PM.translate(((seed * 137) % 256) * k, ((seed * 89) % 256) * k).scale(k * 0.9));
    return p;
  }
  const TINTS = ['rgba(255,228,180,0.13)', 'rgba(196,200,204,0.14)', 'rgba(160,120,80,0.11)', 'rgba(255,248,236,0.08)', 'rgba(222,200,150,0.14)', 'rgba(120,100,80,0.09)', 'rgba(0,0,0,0)'];
  function plate(ctx, pts, mat, seed = 0, o = {}) {
    if (pts.length < 3) return;
    const k = R.k, rule = o.rule || 'nonzero';
    ctx.save();
    C.path(ctx, pts, true);
    ctx.lineJoin = 'round';
    if (o.bed !== false) {
      ctx.strokeStyle = BIT;
      ctx.lineWidth = (o.bw || 3) / k;
      ctx.stroke();
    }
    ctx.fillStyle = usePat(mat, seed);
    ctx.fill(rule);
    if (mat === 'shell' || mat === 'red' || mat === 'carn') {
      ctx.fillStyle = TINTS[seed % TINTS.length];
      ctx.fill(rule);
    }
    if (o.tint) { ctx.fillStyle = o.tint; ctx.fill(rule); }
    if (o.flat) { ctx.restore(); return; }
    ctx.clip(rule);
    const d = 1.4 / k;
    ctx.translate(d * R.fx, d);
    C.path(ctx, pts, true);
    ctx.strokeStyle = mat === 'shale' || mat === 'lapis' ? 'rgba(200,200,220,0.25)' : 'rgba(255,252,240,0.5)';
    ctx.lineWidth = 2 / k;
    ctx.stroke();
    ctx.translate(-2 * d * R.fx, -2 * d);
    C.path(ctx, pts, true);
    ctx.strokeStyle = 'rgba(40,20,8,0.34)';
    ctx.lineWidth = 3 / k;
    ctx.stroke();
    ctx.restore();
  }
  // incised grooves filled with bitumen (dark line with a lit lower lip)
  function incMany(ctx, lines, w = 1.5, col = '#2a1c13', lip = true) {
    const k = R.k;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const pass of lip ? [0, 1] : [1]) {
      ctx.save();
      if (!pass) ctx.translate((0.7 * R.fx) / k, 0.9 / k);
      ctx.beginPath();
      for (const l of lines) {
        if (!l || l.length < 2) continue;
        ctx.moveTo(l[0][0], l[0][1]);
        for (let i = 1; i < l.length; i++) ctx.lineTo(l[i][0], l[i][1]);
      }
      ctx.strokeStyle = pass ? col : 'rgba(255,250,232,0.3)';
      ctx.lineWidth = (pass ? w : w * 0.9) / k;
      ctx.stroke();
      ctx.restore();
    }
  }
  const inc = (ctx, pts, w, closed) => incMany(ctx, [closed ? pts.concat([pts[0]]) : pts], w);
  function strip(ctx, line, w, mat, seed, o = {}) {
    plate(ctx, G.tube(line, w), mat, seed, o);
  }
  const circ = (x, y, r, n = 24) => G.circle(x, y, r, n);
  const sp = (pts, n = 5, closed = true) => G.spline(pts, n, closed);

  // ============================================================ figures ===
  // Sumerian man in strict profile, facing right. Units: standing height 100,
  // origin on the ground between the feet, y up = negative.
  const HEAD = sp([[-7.5, -4.5], [-9.2, -10], [-7.2, -16.2], [-2, -19.6], [4, -19.2], [8, -16.4], [9.4, -12.6], [10.3, -10.6], [13.2, -6.6], [10.6, -5.6], [10.7, -4.3], [9.5, -3.3], [8.9, -1.4], [5, -0.2], [-1.5, 0.4]], 4);
  function armPts(sh, a1, a2, L1 = 15, L2 = 13.5) {
    const el = [sh[0] + Math.sin(a1) * L1, sh[1] + Math.cos(a1) * L1];
    const hd = [el[0] + Math.sin(a2) * L2, el[1] + Math.cos(a2) * L2];
    return { el, hd, poly: G.tube(G.spline([sh, el, hd], 4), (u) => 5.4 - 1.8 * u) };
  }
  function kaunakes(ctx, poly, rows, seed) {
    const b = G.bounds(poly);
    const x0 = b.x0, x1 = b.x1, y0 = b.y0 + 2.5, y1 = b.y1;
    const lines = [];
    const rh = (y1 - y0) / rows;
    for (let r = 0; r < rows; r++) {
      const yb = y0 + (r + 1) * rh;
      const step = 2.7;
      const off = (r % 2) * step * 0.5;
      for (let x = x0 - 3 + off; x < x1 + 3; x += step) {
        const j = (PEL.hash(Math.round(x * 10), r, seed) - 0.5) * 0.7;
        lines.push([[x + j, yb - rh * 0.86], [x + 0.6 + j, yb - rh * 0.42], [x + j * 0.5, yb - 0.8]]);
      }
      const sc = [];
      for (let x = x0 - 3; x <= x1 + 3; x += 0.9) sc.push([x, yb - 0.3 + Math.abs(Math.sin((x - off) / step * Math.PI)) * 1.5]);
      lines.push(sc);
    }
    ctx.save();
    C.path(ctx, poly, true);
    ctx.clip();
    incMany(ctx, lines, 1.05);
    ctx.restore();
  }
  function drawMan(ctx, o) {
    const seed = o.seed || 1;
    const seat = o.pose === 'seat';
    const bend = o.bend || 0;
    const dy = seat ? 16 : 0;
    const hip = [0, -52 + dy];
    const up = (pts) => (bend ? G.rotAround(pts, hip[0], hip[1], bend) : pts);
    const U = (pts) => up(pts.map(([x, y]) => [x, y + dy]));
    const shB = U([[-2.5, -73]])[0], shF = U([[1.5, -72.5]])[0];
    const neck = U([[1, -77]])[0];
    const aB = o.armB || [0.15, 0.4], aF = o.armF || [0.2, 0.6];
    const armB = armPts(shB, aB[0] + bend, aB[1] + bend);
    const armF = armPts(shF, aF[0] + bend, aF[1] + bend);
    const out = { handB: armB.hd, handF: armF.hd, elF: armF.el, neck, shF };
    const dk = { tint: 'rgba(110,80,50,0.14)' };
    const lower = o.layer !== 'upper', upper = o.layer !== 'lower';
    // back arm
    if (!o.noArmB && upper) {
      if (o.heldB0) o.heldB0(ctx, armB.hd, armB.el);
      plate(ctx, armB.poly, 'shell', seed + 1, dk);
      plate(ctx, circ(armB.hd[0], armB.hd[1], 2.6, 12), 'shell', seed + 2, dk);
      if (o.heldB) o.heldB(ctx, armB.hd, armB.el);
    }
    // legs / stool
    if (!o.noLegs && lower) {
      if (seat) {
        if (o.stool !== false) {
          plate(ctx, [[-14, -28], [11, -28], [11, -24.5], [-14, -24.5]], 'shell', seed + 3);
          for (const lx of [-11, 7.5]) plate(ctx, sp([[lx - 1.8, -25], [lx + 1.8, -25], [lx + 1.3, -15], [lx + 2.6, -8.5], [lx + 1.9, -2.6], [lx + 4.2, 0], [lx - 1.8, 0], [lx - 1.2, -4.5], [lx - 2, -15]], 3), 'shell', seed + 4 + lx, dk);
          incMany(ctx, [[[-9, -13], [6, -13]], [[-9, -15.5], [6, -15.5]]], 1.0);
          incMany(ctx, [[[-11, -6], [-9.5, -6]], [[7.5, -6], [9, -6]]], 0.9);
        }
        plate(ctx, sp([[14.5, -22], [19.2, -22], [19, -8], [19.2, -2.4], [15.4, -2.4], [14.8, -10]], 3), 'shell', seed + 6, dk);
        plate(ctx, [[14.6, -2.9], [19.4, -2.9], [25.6, -0.9], [25.5, 0], [14.3, 0]], 'shell', seed + 7);
        inc(ctx, [[16.6, -12], [17.4, -9]], 0.9);
      } else {
        const st = o.stride != null ? o.stride : 1;
        const bx = -3.5 * st, fx = 5.5 * st;
        plate(ctx, sp([[bx - 2.6, -16], [bx + 2, -16], [bx + 1.4, -6], [bx + 1.6, -2.2], [bx - 2, -2.2], [bx - 2.2, -8]], 3), 'shell', seed + 6, dk);
        plate(ctx, [[bx - 2.5, -2.8], [bx + 1.8, -2.8], [bx + 7.4, -0.9], [bx + 7.3, 0], [bx - 2.8, 0]], 'shell', seed + 7, dk);
        plate(ctx, sp([[fx - 2.4, -16], [fx + 2.2, -16], [fx + 1.8, -6], [fx + 2, -2.2], [fx - 1.6, -2.2], [fx - 2, -8]], 3), 'shell', seed + 8);
        plate(ctx, [[fx - 2, -2.8], [fx + 2.2, -2.8], [fx + 8, -0.9], [fx + 7.9, 0], [fx - 2.3, 0]], 'shell', seed + 9);
      }
    }
    // skirt
    const dress = o.dress || 'kaunakes';
    let skirt;
    if (seat) skirt = sp([[-9, -38], [8, -38], [11, -35], [23, -33.5], [25, -29], [24.5, -21], [13, -21], [12, -27], [-11.5, -27], [-10.6, -33]], 3);
    else skirt = up([[-7.6, -55], [8, -55], [9.6, -42], [11, -28], [12.4, -15.5], [-10.4, -15.5], [-9.8, -30], [-8.8, -44]]);
    if (lower) plate(ctx, skirt, 'shell', seed + 10);
    if (!lower) {} else if (dress === 'robe') {
      const b = G.bounds(skirt), ls = [];
      for (let x = b.x0 + 2; x < b.x1; x += 2.6) ls.push([[x, b.y0 + 3], [x + 0.7, b.y1 - 1]]);
      ls.push([[b.x0, b.y1 - 3], [b.x1, b.y1 - 3]]);
      ctx.save(); C.path(ctx, skirt, true); ctx.clip(); incMany(ctx, ls, 0.9); ctx.restore();
    } else kaunakes(ctx, skirt, seat ? 3 : 4, seed);
    // belt
    if (lower) plate(ctx, U([[-8, -55.6], [8.6, -55.6], [8.8, -52.6], [-8, -52.6]]), o.beltMat || 'shell', seed + 11);
    if (!upper) return out;
    // torso
    const torso = U(sp([[-5, -77.6], [-7.6, -72], [-8.2, -64], [-7, -55], [7.6, -55], [9.4, -61], [9.6, -67], [7.2, -73.5], [3.4, -77.8]], 3));
    plate(ctx, torso, 'shell', seed + 12);
    incMany(ctx, [U(G.quad([2.5, -69], [7.5, -66.5], [5.5, -63], 6))], 1.0);
    if (dress === 'cloak') {
      const cl = U(sp([[-6, -78], [3, -78.5], [4.5, -71], [2, -60], [-1, -40], [-12, -34], [-11.5, -52], [-9.5, -70]], 3));
      plate(ctx, cl, 'shell', seed + 13, { tint: 'rgba(170,140,100,0.12)' });
      const dots = [];
      for (let yy = -74; yy < -36; yy += 4.2) for (let xx = -11; xx < 4; xx += 3.8) {
        const p = U([[xx + (Math.round(yy / 4.2) % 2) * 1.9, yy]])[0];
        if (G.pointInPoly(p[0], p[1], cl)) dots.push(G.circle(p[0], p[1], 0.85, 6));
      }
      ctx.save(); C.path(ctx, cl, true); ctx.clip(); incMany(ctx, dots, 0.9); ctx.restore();
    }
    // head
    const hd = o.head || 'bald';
    const flip = o.headFlip == null ? 1 : o.headFlip;
    const tilt = (o.headTilt || 0) + bend * 0.55;
    const HT = (pts) => pts.map(([x, y]) => {
      x *= flip;
      const c = Math.cos(tilt * Math.sign(flip || 1)), s = Math.sin(tilt * Math.sign(flip || 1));
      return [neck[0] + x * c - y * s, neck[1] + x * s + y * c];
    });
    if (hd === 'hair') plate(ctx, HT(sp([[-8, -14], [-2, -20], [4, -19], [3, -12], [-1, -4], [-2, 8], [-6, 13], [-11, 10], [-12, -2]], 4)), 'shale', seed + 14);
    plate(ctx, HT(HEAD), 'shell', seed + 15);
    const hl = [];
    hl.push(HT(sp([[4.4, -11.4], [6.6, -12.8], [8.7, -11.5], [6.6, -10.5]], 3)));
    hl.push(HT(G.quad([3.4, -14], [6.8, -15.6], [9.5, -13.2], 6)));
    hl.push(HT(G.ellipse(-1.8, -9, 1.6, 2.3, 0, 8, -1.2, 2.6)));
    hl.push(HT([[9.2, -4.6], [10.6, -4.4]]));
    if (hd === 'helmet') {
      const cap = HT(sp([[-9.8, -8.6], [-8.6, -15.6], [-3, -20.8], [4, -20.8], [8.9, -17.2], [9.5, -14.2], [2, -14.6], [-3.6, -12.6], [-5.4, -6], [-8.6, -4.8]], 3));
      plate(ctx, cap, 'shell', seed + 16, { tint: 'rgba(150,120,80,0.16)' });
      hl.push(HT([[-4, -12.5], [-1.5, -2.5]]));
      for (let i = 0; i < 4; i++) hl.push(HT(G.quad([-8 + i * 3.6, -9.5 - i * 1.6], [-6 + i * 3.6, -17 - i * 0.6], [-4 + i * 3.6, -20], 5)));
    } else if (hd === 'hair') {
      hl.push(HT(G.quad([-6, -17], [0, -20], [6, -17.5], 6)));
    } else if (hd === 'beard') {
      plate(ctx, HT(sp([[1.5, -5.4], [9.4, -3.8], [10.2, 1.2], [7.2, 5.2], [1.5, 4], [-1, -1]], 3)), 'shale', seed + 17);
    }
    const ec = HT([[6.8, -11.6]])[0];
    ctx.fillStyle = '#1b120c';
    ctx.beginPath(); ctx.arc(ec[0], ec[1], 0.95, 0, Math.PI * 2); ctx.fill();
    incMany(ctx, hl, 1.1);
    // front arm
    if (!o.noArmF) {
      if (o.heldF0) o.heldF0(ctx, armF.hd, armF.el);
      plate(ctx, armF.poly, 'shell', seed + 18);
      plate(ctx, circ(armF.hd[0], armF.hd[1], 2.7, 12), 'shell', seed + 19);
      if (o.heldF) o.heldF(ctx, armF.hd, armF.el);
    }
    return out;
  }
  function seatedArm(ctx, a1, a2, seed, withCup) {
    const a = armPts([1.5, -56.5], a1, a2);
    plate(ctx, a.poly, 'shell', seed + 18);
    plate(ctx, circ(a.hd[0], a.hd[1], 2.7, 12), 'shell', seed + 19);
    if (withCup) cup(ctx, a.hd, 1, a2);
  }
  function cup(ctx, h, s = 1, a2 = 1.6) {
    const ang = Math.max(0, a2 - 1.6) * 0.5; // tilt as it's raised
    const pts = G.transform([[-2.6, -7.5], [3.8, -7.5], [1.6, -0.4], [-0.6, -0.4]], h[0], h[1] + 1, s, -ang * 0.6);
    plate(ctx, pts, 'shell', 77, { tint: 'rgba(230,200,140,0.18)' });
    incMany(ctx, [G.transform([[-2.1, -6.2], [3.3, -6.2]], h[0], h[1] + 1, s, -ang * 0.6)], 0.9);
  }

  // ============================================================== animals ==
  function drawOnager(ctx, ph, seed) {
    const bob = Math.sin(ph * 2) * 4;
    const fA = Math.sin(ph) * 0.62, hA = Math.sin(ph + 2.3) * 0.55;
    const Y = (pts) => pts.map(([x, y]) => [x, y + bob]);
    const body = sp(Y([[-96, -150], [-76, -182], [-14, -192], [46, -188], [82, -172], [92, -140], [74, -112], [8, -102], [-60, -106], [-96, -124]]), 5);
    const leg = (hip, a, b, len1, len2, w) => {
      const k = [hip[0] + Math.sin(a) * len1, hip[1] + Math.cos(a) * len1];
      const f = [k[0] + Math.sin(b) * len2, k[1] + Math.cos(b) * len2];
      return { k, f, poly: G.tube(G.spline([hip, k, f], 4), (u) => w * (1 - 0.55 * u)) };
    };
    const far = [leg([58, -126 + bob], -fA * 0.8 + 0.25, -fA * 0.5 - 0.2, 56, 62, 15), leg([-64, -128 + bob], -hA * 0.8 - 0.05, -hA * 0.5 + 0.35, 58, 60, 20)];
    const near = [leg([48, -126 + bob], fA + 0.1, fA * 0.55 - 0.18, 56, 62, 16), leg([-72, -130 + bob], hA - 0.18, hA * 0.6 + 0.32, 58, 62, 21)];
    const hoof = (l, s) => plate(ctx, sp([[l.f[0] - 6, l.f[1] - 9], [l.f[0] + 5, l.f[1] - 9], [l.f[0] + 8, l.f[1] + 1], [l.f[0] - 7, l.f[1] + 1]], 2), 'shale', s, { bw: 2.2 });
    for (const l of far) { plate(ctx, l.poly, 'shell', seed + 1, { tint: 'rgba(90,60,35,0.24)' }); hoof(l, seed + 2); }
    plate(ctx, sp(Y([[-90, -166], [-104, -150], [-110, -118], [-106, -96], [-116, -80], [-98, -84], [-98, -120], [-88, -150]]), 3), 'shale', seed + 3);
    plate(ctx, body, 'shell', seed + 4);
    const neckP = sp(Y([[30, -182], [64, -228], [94, -262], [116, -270], [128, -246], [104, -206], [90, -152]]), 4);
    plate(ctx, neckP, 'shell', seed + 5);
    const head = sp(Y([[96, -266], [110, -286], [130, -282], [160, -244], [176, -222], [172, -204], [152, -198], [132, -212], [108, -240]]), 4);
    plate(ctx, sp(Y([[102, -272], [90, -312], [100, -306], [114, -280]]), 3), 'shell', seed + 7, { tint: 'rgba(90,60,35,0.2)' });
    plate(ctx, head, 'shell', seed + 6);
    plate(ctx, sp(Y([[110, -280], [104, -318], [116, -308], [122, -282]]), 3), 'shell', seed + 8);
    // mane comb
    const mane = [];
    for (let i = 0; i < 13; i++) {
      const u = i / 12;
      const a = [M.lerp(36, 104, u), M.lerp(-184, -268, u) + bob];
      mane.push([a, [a[0] - 9, a[1] - 9]]);
    }
    incMany(ctx, mane, 2.2);
    for (const l of near) { plate(ctx, l.poly, 'shell', seed + 9); hoof(l, seed + 10); }
    const ll = [];
    ll.push(sp(Y([[130, -260], [137, -264], [142, -259], [135, -256]]), 3));
    ll.push(Y(G.circle(164, -214, 2.6, 8)));
    ll.push(Y([[152, -203], [168, -205]]));
    ll.push(Y(G.quad([46, -168], [62, -150], [56, -122], 8)));
    ll.push(Y(G.quad([-54, -178], [-74, -156], [-68, -128], 8)));
    ll.push(Y(G.quad([-44, -114], [0, -106], [44, -116], 8)));
    ll.push(Y(G.quad([-84, -172], [-10, -190], [44, -184], 10)));
    for (const l of near) ll.push([[l.k[0] - 5, l.k[1]], [l.k[0] + 5, l.k[1]]]);
    incMany(ctx, ll, 1.5);
    // harness: collar + headstall in red limestone
    strip(ctx, Y(G.quad([70, -216], [90, -196], [96, -170], 6)), 7, 'red', seed + 10, { bw: 2.4 });
    strip(ctx, Y([[124, -276], [150, -232]]), 4.5, 'red', seed + 11, { bw: 2.2 });
    strip(ctx, Y([[150, -230], [166, -212]]), 4.5, 'red', seed + 12, { bw: 2.2 });
    return { muzzle: [166, -212 + bob], withers: [40, -190 + bob] };
  }
  function drawBull(x, s, seed) {
    x.save(); x.scale(s, s); R.k = Math.abs(s);
    const body = sp([[-110, -150], [-70, -178], [20, -184], [80, -176], [104, -150], [96, -104], [70, -96], [-20, -94], [-90, -98], [-116, -120]], 5);
    const legs = [[[-84, -100], [-88, -40], [-84, 0]], [[-60, -100], [-56, -40], [-60, 0]], [[60, -100], [56, -40], [60, 0]], [[80, -100], [86, -40], [84, 0]]];
    legs.forEach((l, i) => plate(x, G.tube(G.spline(l, 4), (u) => 17 - 6 * u), 'shell', seed + i, { tint: i % 2 ? 'rgba(0,0,0,0)' : 'rgba(90,60,35,0.2)' }));
    plate(x, sp([[-112, -150], [-126, -120], [-130, -70], [-120, -66], [-122, -120]], 3), 'shale', seed + 6);
    plate(x, body, 'shell', seed + 5);
    plate(x, sp([[90, -150], [110, -126], [100, -96], [84, -112]], 3), 'shell', seed + 7);
    plate(x, sp([[86, -172], [118, -178], [142, -152], [152, -126], [140, -116], [118, -126], [96, -138]], 4), 'shell', seed + 8);
    plate(x, sp([[112, -176], [92, -204], [102, -230], [122, -236], [110, -216], [108, -196], [122, -178]], 3), 'shale', seed + 9);
    const ll = [G.circle(126, -158, 2.4, 8)];
    for (let i = 0; i < 9; i++) ll.push(G.quad([-90 + i * 20, -178], [-80 + i * 20, -150], [-92 + i * 20, -110], 5));
    ll.push(G.quad([-100, -150], [-60, -140], [-40, -100], 6));
    for (let i = 0; i < 6; i++) ll.push([[98 + i * 3, -146 + i * 6], [104 + i * 3, -140 + i * 6]]);
    incMany(x, ll, 1.4);
    x.restore();
  }
  function drawRam(x, s, seed, goat) {
    x.save(); x.scale(s, s); R.k = Math.abs(s);
    const body = sp([[-80, -120], [-50, -140], [20, -142], [62, -130], [70, -100], [50, -78], [-40, -74], [-80, -86]], 5);
    const legs = [[[-56, -80], [-58, 0]], [[-40, -80], [-38, 0]], [[36, -80], [34, 0]], [[52, -80], [54, 0]]];
    legs.forEach((l, i) => plate(x, G.tube(l, (u) => 11 - 4 * u), 'shell', seed + i, { tint: i % 2 ? 'rgba(0,0,0,0)' : 'rgba(90,60,35,0.2)' }));
    plate(x, body, 'shell', seed + 5);
    x.save(); C.path(x, body, true); x.clip();
    if (!goat) {
      const ll = [];
      for (let y = -138, r = 0; y < -72; y += 8, r++) for (let xx = -84 + (r % 2) * 5; xx < 72; xx += 10) ll.push(G.ellipse(xx, y, 4.2, 3.4, 0, 8, 0.3, Math.PI * 1.75));
      incMany(x, ll, 1.15);
    } else { const gl = []; for (let xx = -80; xx < 70; xx += 6) gl.push(G.quad([xx, -138], [xx - 3, -110], [xx - 2, -76], 5)); incMany(x, gl, 1.0); }
    x.restore();
    const head = goat ? sp([[56, -132], [76, -152], [92, -148], [104, -126], [96, -118], [74, -122]], 4) : sp([[56, -128], [76, -150], [96, -146], [106, -124], [94, -112], [72, -116]], 4);
    plate(x, head, 'shell', seed + 7);
    if (goat) {
      plate(x, sp([[78, -150], [66, -184], [44, -198], [60, -180], [70, -152]], 3), 'shale', seed + 8);
      plate(x, sp([[96, -120], [100, -98], [92, -116]], 2), 'shale', seed + 9);
    } else plate(x, sp([[80, -150], [62, -160], [54, -142], [62, -128], [70, -138], [76, -136]], 3), 'shale', seed + 8);
    x.fillStyle = BIT; x.beginPath(); x.arc(88, -138, 2, 0, Math.PI * 2); x.fill();
    x.restore();
  }
  // bull-headed lyre (units), facing right; player behind it
  function drawLyre(x, seed) {
    const box = [[-18, -2], [24, -2], [24, -34], [-18, -34]];
    // strings & arms first
    strip(x, [[-14, -34], [-21, -88]], 3.4, 'shell', seed + 5);
    strip(x, [[20, -34], [27, -84]], 3.4, 'shell', seed + 6);
    strip(x, [[-26, -86], [31, -82]], 3.8, 'shell', seed + 7);
    x.strokeStyle = 'rgba(26,18,12,0.95)'; x.lineWidth = 0.55;
    for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(-12 + i * 3.8, -34); x.lineTo(-18 + i * 5.4, -84.6); x.stroke(); }
    plate(x, box, 'shell', seed + 1);
    const ll = [];
    for (let i = 0; i < 3; i++) ll.push([[-16, -10 - i * 9], [22, -10 - i * 9]]);
    for (let i = 0; i < 4; i++) ll.push(G.circle(-12 + i * 10, -5.5, 1.4, 6));
    incMany(x, ll, 1);
    // bull's head (gold) with lapis beard, horns
    plate(x, sp([[22, -32], [27, -44], [36, -50], [44, -46], [46, -36], [40, -28], [32, -24], [25, -26]], 3), 'gold', seed + 2);
    plate(x, sp([[28, -27], [38, -27], [39, -16], [36, -6], [31, -2], [27, -10]], 3), 'lapis', seed + 3);
    const bl = []; for (let i = 0; i < 4; i++) bl.push([[29, -22 + i * 5], [38, -22 + i * 5]]);
    incMany(x, bl, 0.8);
    plate(x, sp([[30, -48], [22, -56], [18, -64], [27, -58], [36, -51]], 3), 'gold', seed + 4);
    x.fillStyle = BIT; x.beginPath(); x.arc(40, -41, 1.5, 0, Math.PI * 2); x.fill();
  }

  // ===================================================== static strips ====
  let lapis = null;
  const strips = {};
  let bandA = null, bandB = null, bandTop = null;
  const TOP_FIGS = [];
  function tileLapis(x, w, h, yoff) {
    for (let xx = 0; xx < w; xx += lapis.width) x.drawImage(lapis, 0, yoff, lapis.width, h, xx, 0, lapis.width, h);
  }
  function makeBand(w, h, seed) {
    const c = C.make(w, h), x = c.getContext('2d');
    x.fillStyle = BIT; x.fillRect(0, 0, w, h);
    R.k = 1; R.fx = 1;
    const r = PEL.rng(seed);
    const seg = (y0, y1) => {
      let xx = 0;
      while (xx < w) {
        const L = 50 + r() * 40;
        plate(x, [[xx + 1.4, y0], [xx + L - 1.4, y0], [xx + L - 1.4, y1], [xx + 1.4, y1]], 'shell', Math.floor(r() * 50), { bw: 1.4 });
        xx += L;
      }
    };
    seg(1.5, 6.5);
    seg(h - 6.5, h - 1.5);
    const mats = ['red', 'shell', 'lapis', 'shell'];
    let i = 0;
    for (let xx = 0; xx < w; xx += 17, i++) {
      const m = mats[i % 4];
      const j = () => (r() - 0.5) * 1.1;
      plate(x, [[xx + 1.6 + j(), 9 + j()], [xx + 15.4 + j(), 9 + j()], [xx + 15.4 + j(), h - 9 + j()], [xx + 1.6 + j(), h - 9 + j()]], m, Math.floor(r() * 90), { bw: 1.6 });
    }
    for (let k = 0; k < w / 240; k++) {
      const cx = r() * w, cy = 9 + r() * (h - 18);
      x.fillStyle = 'rgba(30,22,16,0.94)';
      C.path(x, G.wobble(G.circle(cx, cy, 3 + r() * 5, 8), 1.5, k, 0.3), true); x.fill();
    }
    ageStrip(x, w, h, seed + 5, 0.4);
    return c;
  }
  function ageStrip(x, w, h, seed, amt = 1) {
    const r = PEL.rng(seed);
    x.save();
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = 0; i < (w / 260) * amt; i++) {
      let px = r() * w, py = r() * h, a = r() * Math.PI * 2;
      const pts = [[px, py]];
      const n = 6 + Math.floor(r() * 18);
      for (let j = 0; j < n; j++) { a += (r() - 0.5) * 1.1; px += Math.cos(a) * (5 + r() * 12); py += Math.sin(a) * (5 + r() * 12); pts.push([px, py]); }
      x.strokeStyle = 'rgba(255,240,210,0.12)'; x.lineWidth = 2.2; x.save(); x.translate(0.8, 1); C.path(x, pts, false); x.stroke(); x.restore();
      x.strokeStyle = 'rgba(14,9,5,0.85)'; x.lineWidth = 1.1 + r() * 0.6; C.path(x, pts, false); x.stroke();
    }
    for (let i = 0; i < (w / 1400) * amt; i++) {
      // long settlement cracks with small branches
      let px = r() * w, py = r() < 0.5 ? 0 : h, a = py ? -Math.PI / 2 + (r() - 0.5) : Math.PI / 2 + (r() - 0.5);
      const pts = [[px, py]];
      while (py >= -5 && py <= h + 5 && pts.length < 80) { a += (r() - 0.5) * 0.7; px += Math.cos(a) * 9; py += Math.sin(a) * 9; pts.push([px, py]); }
      x.strokeStyle = 'rgba(255,236,200,0.16)'; x.lineWidth = 2.6; x.save(); x.translate(1, 1.2); C.path(x, pts, false); x.stroke(); x.restore();
      x.strokeStyle = 'rgba(10,6,3,0.9)'; x.lineWidth = 1.8; C.path(x, pts, false); x.stroke();
    }
    for (let i = 0; i < (w / 2600) * amt; i++) {
      // old restoration: tesserae lost, gap filled with dark bitumen paste
      const cx = r() * w, cy = r() * h, rr = 6 + r() * 10;
      const pts = G.wobble(G.ellipse(cx, cy, rr * (1 + r()), rr, r() * 3, 14), rr * 0.35, i + seed, 0.08);
      C.path(x, pts, true);
      x.fillStyle = 'rgba(38,28,20,0.92)'; x.fill();
      x.strokeStyle = 'rgba(255,236,200,0.12)'; x.lineWidth = 1.5; x.stroke();
    }
    for (let i = 0; i < (w / 120) * amt; i++) {
      const cx = r() * w, cy = r() * h, rr = 20 + r() * 90;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr);
      const dark = r() < 0.7;
      g.addColorStop(0, dark ? 'rgba(60,38,18,0.18)' : 'rgba(255,240,200,0.06)'); g.addColorStop(1, 'rgba(60,40,20,0)');
      x.fillStyle = g; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
    }
    x.restore();
  }
  function buildStrips() {
    R.fx = 1;
    // ---------- TOP: banquet ----------
    const th = TOPR[1] - TOPR[0], tw = 4700;
    const top = C.make(tw, th), tx = top.getContext('2d');
    tileLapis(tx, tw, th, 40);
    const fk = 2.5, gy = th - 1;
    let xx = 90;
    const pattern = ['whisk', 'king', 'jug', 'g', 'g', 'g', 'tray', 'g', 'g', 'g', 'lyre', 'singer', 'jug', 'g', 'g', 'g', 'whisk'];
    const seq = [];
    for (let n = 0; xx < tw - 120; n++) {
      const kind = pattern[n % pattern.length];
      seq.push({ kind, x: xx, seed: 100 + n * 7, n });
      xx += kind === 'lyre' ? 156 : kind === 'king' ? 124 : kind === 'g' ? 94 : kind === 'singer' ? 78 : 80;
    }
    for (const f of seq) {
      tx.save();
      tx.translate(f.x, gy);
      const dir = f.kind === 'king' || f.kind === 'whisk' ? 1 : -1;
      const scl = f.kind === 'king' ? fk * 1.14 : fk;
      tx.scale(scl * dir, scl);
      R.k = scl; R.fx = dir;
      if (f.kind === 'king') {
        drawMan(tx, { pose: 'seat', seed: f.seed, head: 'beard', armB: [0.4, 0.95], armF: [0.55, 1.95], heldF: (c, h) => cup(c, h, 1, 2.2) });
      } else if (f.kind === 'g') {
        drawMan(tx, { pose: 'seat', seed: f.seed, head: f.n % 3 === 1 ? 'beard' : 'bald', armB: [0.35, 0.9], noArmF: true });
        TOP_FIGS.push({ x: f.x, dir, scl, seed: f.seed });
      } else if (f.kind === 'whisk') {
        drawMan(tx, { pose: 'stand', seed: f.seed, head: 'bald', dress: 'robe', armB: [0.25, 0.35], armF: [1.2, 2.6], stride: 0.6,
          heldF: (c, h) => { strip(c, [[h[0], h[1]], [h[0] - 2, h[1] - 14]], 1.6, 'shell', 93); const l = []; for (let i = -3; i <= 3; i++) l.push([[h[0] - 2, h[1] - 14], [h[0] - 2 + i * 1.6, h[1] - 24]]); incMany(c, l, 1.1); } });
      } else if (f.kind === 'jug') {
        drawMan(tx, { pose: 'stand', seed: f.seed, head: 'bald', dress: 'robe', armB: [0.2, 0.3], armF: [0.5, 1.45], stride: 0.6,
          heldF: (c, h) => { plate(c, sp([[h[0] - 4, h[1] - 1], [h[0] + 5, h[1] - 1], [h[0] + 6, h[1] + 8], [h[0] + 2, h[1] + 12], [h[0] - 3, h[1] + 9]], 3), 'shell', 91, { tint: 'rgba(200,170,120,0.2)' }); strip(c, [[h[0] + 5, h[1] + 1], [h[0] + 10, h[1] - 2]], 1.6, 'shell', 92); } });
      } else if (f.kind === 'tray') {
        drawMan(tx, { pose: 'stand', seed: f.seed, head: 'bald', dress: 'robe', armB: [0.6, 1.6], armF: [0.6, 1.6], stride: 0.5,
          heldF: (c, h) => { plate(c, [[h[0] - 8, h[1] - 2], [h[0] + 10, h[1] - 2], [h[0] + 8, h[1] + 1], [h[0] - 6, h[1] + 1]], 'shell', 94); for (let i = 0; i < 3; i++) plate(c, circ(h[0] - 4 + i * 5, h[1] - 4.5, 2.4, 8), i === 1 ? 'red' : 'shell', 95 + i); } });
      } else if (f.kind === 'lyre') {
        tx.save(); tx.translate(-26, 0); drawLyre(tx, f.seed); tx.restore();
        drawMan(tx, { pose: 'stand', seed: f.seed + 3, head: 'bald', dress: 'kaunakes', armB: [0.9, 1.9], armF: [1.0, 2.2], stride: 0.4 });
      } else if (f.kind === 'singer') {
        drawMan(tx, { pose: 'stand', seed: f.seed, head: 'hair', dress: 'robe', armB: [0.5, 2.3], armF: [0.6, 2.5], stride: 0.3 });
      }
      tx.restore();
    }
    R.fx = 1; R.k = 1;
    ageStrip(tx, tw, th, 3);
    strips.top = top;

    // ---------- MID: lapis + soldiers in formation ----------
    const mh = MIDR[1] - MIDR[0], mw = 5300;
    const mid = C.make(mw, mh), mx = mid.getContext('2d');
    tileLapis(mx, mw, mh, 330);
    const sk = 3.05;
    const rightX = Math.round(1940 + sOff(7.7, 1));
    for (const g of [{ x0: Math.round(sOff(0, 1)) + 30, n: 4 }, { x0: rightX, n: 5 }]) {
      for (let i = g.n - 1; i >= 0; i--) {
        mx.save();
        mx.translate(g.x0 + i * 52, mh - 1);
        mx.scale(sk, sk);
        R.k = sk;
        drawMan(mx, { pose: 'stand', seed: 300 + i * 13 + (g.x0 % 97), head: 'helmet', dress: 'cloak', armB: [0.9, 1.9], armF: [0.75, 1.72], stride: 0.85,
          heldF: (c, h) => { strip(c, [[h[0] - 26, h[1] + 15], [h[0] + 34, h[1] - 19]], 1.7, 'shell', 400 + i, { bw: 2 }); plate(c, [[h[0] + 32.5, h[1] - 17.4], [h[0] + 43, h[1] - 24], [h[0] + 35.5, h[1] - 21.6]], 'copper', 402 + i, { bw: 1.4 }); } });
        mx.restore();
      }
    }
    R.k = 1;
    ageStrip(mx, mw, mh, 5);
    strips.mid = mid;

    // ---------- BOTTOM: procession ----------
    const bh = 284, bw = 5800;
    const bot = C.make(bw, bh), bx = bot.getContext('2d');
    tileLapis(bx, bw, bh, 720);
    let px = 40, n = 0;
    const bseq = ['sack', 'bull', 'man', 'ram', 'sack', 'goat', 'man', 'onager', 'sack', 'ram', 'man', 'bull', 'sack', 'goat'];
    while (px < bw - 160) {
      const kind = bseq[n % bseq.length];
      bx.save();
      bx.translate(px, bh - 2);
      const s2 = 2.5;
      R.fx = -1;
      if (kind === 'sack') {
        bx.scale(-s2, s2); R.k = s2;
        drawMan(bx, { pose: 'stand', seed: 600 + n, head: 'bald', dress: 'kaunakes', bend: 0.36, armB: [-0.55, -1.5], armF: [-0.35, -1.7], stride: 1,
          heldB0: (c) => { const sk2 = G.rotAround(sp([[-25, -82], [-8, -90], [4, -86], [2, -66], [-6, -54], [-22, -52], [-29, -64]], 4), 0, -52, 0.36); plate(c, sk2, 'shell', 640 + n, { tint: 'rgba(140,110,70,0.16)' }); const b = G.bounds(sk2); const ll = []; for (let y = b.y0 + 4; y < b.y1; y += 5) ll.push([[b.x0 + 2, y], [b.x1 - 2, y + 2]]); c.save(); C.path(c, sk2, true); c.clip(); incMany(c, ll, 1); c.restore(); } });
        px += 92;
      } else if (kind === 'man') {
        bx.scale(-s2, s2); R.k = s2;
        drawMan(bx, { pose: 'stand', seed: 600 + n, head: n % 2 ? 'bald' : 'beard', dress: 'kaunakes', armB: [0.2, 0.3], armF: [0.9, 1.5], stride: 1,
          heldF: (c, h) => strip(c, [[h[0], h[1]], [h[0] + 26, h[1] + 10]], 1.1, 'shell', 650 + n, { bw: 1.6 }) });
        px += 64;
      } else if (kind === 'bull') {
        bx.translate(150, 0); drawBull(bx, -1, 700 + n); px += 280;
      } else if (kind === 'ram' || kind === 'goat') {
        bx.translate(110, 0); drawRam(bx, -0.95, 710 + n, kind === 'goat'); px += 200;
      } else if (kind === 'onager') {
        bx.translate(170, 0); bx.scale(-0.82, 0.82); R.k = 0.82; drawOnager(bx, 0.6, 730 + n); px += 220;
      }
      bx.restore();
      n++;
    }
    R.fx = 1; R.k = 1;
    ageStrip(bx, bw, bh, 9);
    strips.bot = bot;
    bandA = makeBand(5300, BANDA[1] - BANDA[0], 31);
    bandB = makeBand(5300, BANDB[1] - BANDB[0], 32);
    bandTop = makeBand(4700, 30, 33);
  }

  // ===================================================== onager team =====
  const TEAM = { n: 20, sprites: [], muzzles: [], ox: 130, oy: 330, w: 400, h: 340 };
  const TEAM_X = 280; // cart-local x of the team origin
  function buildTeam() {
    for (let i = 0; i < TEAM.n; i++) {
      const ph = (i / TEAM.n) * Math.PI * 2;
      const c = C.make(TEAM.w, TEAM.h), x = c.getContext('2d');
      x.translate(TEAM.ox, TEAM.oy);
      R.k = 1; R.fx = 1;
      const mz = [];
      for (let j = 3; j >= 0; j--) {
        x.save();
        x.translate(j * 24, -j * 3);
        const m = drawOnager(x, ph + j * 0.8, 900 + j * 10);
        mz.push([m.muzzle[0] + j * 24, m.muzzle[1] - j * 3]);
        x.restore();
      }
      TEAM.sprites.push(c);
      TEAM.muzzles.push(mz);
    }
  }

  // ======================================================== the cart ======
  function cartState(t) {
    const x = CART_X + (Xcart(t) - Smid(t));
    const dist = Xcart(t);
    const k = t < CRASH ? 0 : E.outBounce(M.clamp((t - CRASH) / 0.45));
    let tilt = -0.39 * k;
    if (t > CRASH + 0.45) tilt += Math.sin((t - CRASH) * 26) * 0.01 * Math.exp(-(t - CRASH) * 1.2) + Math.sin(t * 37) * 0.005;
    return { x, wheelAng: dist / RW, tilt, dist };
  }
  const holesAt = (t) => HOLE_T.map((ht) => ({ a: STRIKE_A - Xcart(ht) / RW, k: E.outBack(M.clamp((t - ht) / 0.1)) })).filter((h) => h.k > 0);
  function wheelSolid(ctx, cx, cy, ang, holes, crackK) {
    const disc = circ(cx, cy, RW, 52);
    const hp = [];
    for (const h of holes) {
      const a = ang + h.a, r0 = RW * 0.3, r1 = RW * (0.3 + 0.48 * h.k), da = 0.66 * Math.min(1, h.k);
      const pts = [];
      for (let i = 0; i <= 8; i++) { const aa = a - da + (2 * da * i) / 8; pts.push([cx + Math.cos(aa) * r1, cy + Math.sin(aa) * r1]); }
      for (let i = 8; i >= 0; i--) { const aa = a - da * 0.62 + (1.24 * da * i) / 8; pts.push([cx + Math.cos(aa) * r0, cy + Math.sin(aa) * r0]); }
      hp.push(sp(pts.filter((_, i) => i % 2 === 0), 3));
    }
    ctx.save();
    ctx.beginPath();
    for (const poly of [disc, ...hp]) {
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
      ctx.closePath();
    }
    ctx.strokeStyle = BIT; ctx.lineWidth = 3.2; ctx.stroke();
    ctx.fillStyle = usePat('shell', 501); ctx.fill('evenodd');
    ctx.fillStyle = 'rgba(170,130,85,0.12)'; ctx.fill('evenodd');
    ctx.clip('evenodd');
    ctx.save(); ctx.translate(1.4, 1.4); ctx.strokeStyle = 'rgba(255,250,235,0.45)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(-1.4, -1.4); ctx.strokeStyle = 'rgba(40,20,8,0.34)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    const ll = [];
    const c = Math.cos(ang), s = Math.sin(ang);
    // two half-discs: seam + dowel line across the diameter
    ll.push([[cx - c * RW, cy - s * RW], [cx + c * RW, cy + s * RW]]);
    for (const k of [-1, 1]) ll.push([[cx - c * RW * 0.9 - s * 14 * k, cy - s * RW * 0.9 + c * 14 * k], [cx + c * RW * 0.9 - s * 14 * k, cy + s * RW * 0.9 + c * 14 * k]]);
    ll.push(circ(cx, cy, RW - 9, 44));
    ll.push(circ(cx, cy, 15, 18));
    incMany(ctx, ll, 1.5);
    ctx.fillStyle = '#21160f';
    for (let i = 0; i < 20; i++) {
      const a = ang + (i / 20) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (RW - 4.5), cy + Math.sin(a) * (RW - 4.5), 2.3, 0, Math.PI * 2); ctx.fill();
    }
    if (crackK > 0) {
      const cl = [];
      const rr = PEL.rng(99);
      for (let i = 0; i < 9; i++) {
        const a = ang + rr() * 6.28, r0 = RW * rr() * 0.4;
        const L = [[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0]];
        let aa = a;
        for (let j = 1; j < 7; j++) { aa += (rr() - 0.5) * 0.8; const rad = r0 + j * RW * 0.1; L.push([cx + Math.cos(aa) * rad, cy + Math.sin(aa) * rad]); }
        cl.push(G.partial(L, crackK));
      }
      incMany(ctx, cl, 1.6, '#0e0906', false);
    }
    ctx.restore();
    plate(ctx, circ(cx, cy, 7.5, 14), 'shale', 503, { bw: 2 });
  }
  // the crumbled wheel: a pre-rendered holed wheel cut into tesserae
  const CRUMB = { img: null, pieces: [] };
  function buildCrumble() {
    const S2 = 150, c = C.make(S2, S2), x = c.getContext('2d');
    makePatterns(x);
    R.k = 1; R.fx = 1;
    const ang = Xcart(CRASH) / RW;
    wheelSolid(x, S2 / 2, S2 / 2, ang, holesAt(CRASH + 1), 1);
    CRUMB.img = c;
    const data = x.getImageData(0, 0, S2, S2).data;
    const r = PEL.rng(321);
    const cs = 15;
    const jit = (i, j) => [(i + (PEL.hash(i, j, 5) - 0.5) * 0.5) * cs, (j + (PEL.hash(i, j, 6) - 0.5) * 0.5) * cs];
    for (let j = -5; j <= 4; j++) for (let i = -5; i <= 4; i++) {
      const p = [jit(i, j), jit(i + 1, j), jit(i + 1, j + 1), jit(i, j + 1)];
      const cx = (p[0][0] + p[2][0]) / 2, cy = (p[0][1] + p[2][1]) / 2;
      if (Math.hypot(cx, cy) > RW - 2) continue;
      const a = data[((Math.round(cy + S2 / 2) * S2) + Math.round(cx + S2 / 2)) * 4 + 3];
      if (a < 128) continue;
      const out = Math.hypot(cx, cy) || 1;
      CRUMB.pieces.push({
        poly: p.map(([px, py]) => [px - cx, py - cy]), cx, cy,
        vx: (cx / out) * (40 + r() * 120) + (r() - 0.5) * 60 - 30,
        vy: -(60 + r() * 260) + (cy / out) * 40,
        w: (r() - 0.5) * 14, d: r() * 0.08,
      });
    }
  }
  function drawCrumble(ctx, t) {
    if (t < CRASH) return;
    const tau = t - CRASH;
    const g = 1900;
    const c0x = CART_X, c0y = MIDR[1] - RW;
    const ds = Smid(t) - Smid(CRASH);
    for (const p of CRUMB.pieces) {
      const tt = Math.max(0, tau - p.d);
      // ballistic with two bounces on the ground line
      const yg = MIDR[1] - 6 - c0y - p.cy;
      let y, x, rot, vy = p.vy;
      const t1 = (-vy + Math.sqrt(vy * vy + 2 * g * yg)) / g;
      if (tt < t1) { y = vy * tt + 0.5 * g * tt * tt; x = p.vx * tt; rot = p.w * tt; }
      else {
        const vimp = vy + g * t1, v2 = -0.3 * vimp, t2 = (-2 * v2) / g;
        const x1 = p.vx * t1, vx2 = p.vx * 0.35;
        const u = tt - t1;
        if (u < t2) { y = yg + v2 * u + 0.5 * g * u * u; x = x1 + vx2 * u; rot = p.w * t1 + p.w * 0.4 * u; }
        else { y = yg; x = x1 + vx2 * t2; rot = p.w * t1 + p.w * 0.4 * t2; }
      }
      const X = c0x + p.cx + x - ds, Y = c0y + p.cy + y;
      if (X < -30) continue;
      ctx.save();
      ctx.translate(X, Y);
      ctx.rotate(rot);
      C.path(ctx, p.poly, true);
      ctx.strokeStyle = BIT; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.save();
      ctx.clip();
      ctx.rotate(-0);
      ctx.drawImage(CRUMB.img, -p.cx - 75, -p.cy - 75);
      ctx.restore();
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------- crew --
  const DRV_X = 34;
  function driverState(t) {
    const flipScreenHead = M.keys(t, [[0, 1], [1.08, 1], [1.24, -1], [7.5, -1], [7.68, 1]], E.inOutSine);
    const bodySx = M.keys(t, [[0, 1], [2.62, 1], [2.86, -1]], E.inOutSine);
    const bend = M.keys(t, [[0, 0], [2.7, 0], [3.25, 1.28], [4.95, 1.28], [5.12, 1.12], [5.4, 1.12], [5.5, 1.38], [6.05, 1.3], [6.6, 0.04]]);
    const crouch = M.keys(t, [[0, 0], [2.7, 0], [3.25, 74], [5.4, 74], [5.5, 84], [6.05, 80], [6.6, 0]]);
    const tilt = M.keys(t, [[0, 0], [1.08, 0], [1.28, 0.3], [2.3, 0.3], [2.46, 0.95], [2.7, 0.95], [3.25, 0.15], [5.4, 0.15], [5.5, 0.4], [6.2, 0.05], [7.4, 0.05], [7.75, -0.14], [8.6, -0.05]]);
    const tools = M.smooth(2.72, 2.9, t);
    const pose = M.smooth(2.72, 3.2, t) * (1 - M.smooth(6.05, 6.55, t));
    return { flipScreenHead, bodySx, bend, crouch, tilt, tools, pose };
  }
  function strikePhase(t) {
    let k = 0;
    for (const ht of HOLE_T) {
      const u = t - ht;
      if (u > -0.32 && u <= 0) k = Math.max(k, E.inQuad(M.clamp((u + 0.32) / 0.32)));
      else if (u > 0 && u < 0.26) k = Math.max(k, 1 - E.outQuad(u / 0.26));
    }
    return k;
  }
  const lerp2 = (a, b, k) => [M.lerp(a[0], b[0], k), M.lerp(a[1], b[1], k)];
  function drawSpearman(ctx, t) {
    ctx.save();
    ctx.translate(96, FLOOR);
    ctx.scale(FK, FK);
    R.k = FK; R.fx = 1;
    const sLook = M.keys(t, [[0, 1], [5.5, 1], [5.64, -1], [6.9, -1], [7.05, 1]], E.inOutSine);
    const sTilt = M.keys(t, [[0, 0], [5.5, 0], [5.7, 0.25], [6.9, 0.25], [7.1, 0]]);
    const grab = M.smooth(5.4, 5.6, t) * (1 - M.smooth(6.6, 7.2, t));
    drawMan(ctx, { pose: 'stand', seed: 1201, head: 'helmet', dress: 'cloak', noLegs: true, headFlip: sLook, headTilt: sTilt,
      armB: [0.9 - grab * 0.5, 1.8 - grab * 0.9], armF: [0.75 + grab * 0.2, 1.75 - grab * 0.4],
      heldF: (c, h) => {
        const a = -0.52 - grab * 0.2;
        const d = [Math.cos(a), Math.sin(a)];
        strip(c, [[h[0] - d[0] * 22, h[1] - d[1] * 22], [h[0] + d[0] * 40, h[1] + d[1] * 40]], 1.7, 'shell', 1210, { bw: 2 });
        const tip = [h[0] + d[0] * 40, h[1] + d[1] * 40];
        plate(c, [[tip[0] - d[1] * 2, tip[1] + d[0] * 2], [tip[0] + d[0] * 10, tip[1] + d[1] * 10], [tip[0] + d[1] * 2, tip[1] - d[0] * 2]], 'copper', 1211, { bw: 1.4 });
      } });
    ctx.restore();
  }
  // the driver, in one layer ('lower' = skirt behind the side panel, 'upper' = leaning over it)
  function drawDriver(ctx, t, layer) {
    const ds = driverState(t);
    const sx = ds.bodySx;
    const sgn = sx >= 0 ? 1 : -1;
    const headLocal = sgn * ds.flipScreenHead;
    const strike = strikePhase(t);
    const pz = ds.pose;
    const tp = [Math.cos(STRIKE_A) * (STRIKE_R + 3), -RW + Math.sin(STRIKE_A) * (STRIKE_R + 3)];
    const fy = FLOOR + ds.crouch;
    const scx = FK * (Math.abs(sx) < 0.04 ? 0.04 * sgn : sx);
    ctx.save();
    ctx.translate(DRV_X, fy);
    ctx.scale(scx, FK);
    R.k = FK; R.fx = sgn;
    const toLocal = (p) => [(p[0] - DRV_X) / scx, (p[1] - fy) / FK];
    const b = ds.bend;
    // total (screen-relative) arm angles, minus the bend the rig adds back
    const reinF = [0.95, 1.45], reinB = [0.85, 1.35];
    const chisF = [0.12, -0.12];
    const malUp = [2.55, 3.05], malHit = [0.92, -0.55];
    const mal = lerp2(malUp, malHit, strike);
    const hangF = [0.25, 0.4], hangB = [0.12, 0.25];
    let aF, aB;
    if (t < 5.9) { aF = lerp2(reinF, chisF, pz); aB = lerp2(reinB, mal, pz); }
    else { const k = M.smooth(5.9, 6.5, t); aF = lerp2(chisF, hangF, k); aB = lerp2(malUp, hangB, k); aF = lerp2(reinF, aF, Math.max(pz, ds.tools)); aB = lerp2(reinB, aB, Math.max(pz, ds.tools)); }
    const info = drawMan(ctx, { pose: 'stand', seed: 1101, head: 'bald', dress: 'kaunakes', noLegs: true, layer, headFlip: headLocal, headTilt: ds.tilt, bend: b,
      armB: [aB[0] - b, aB[1] - b], armF: [aF[0] - b, aF[1] - b],
      heldB: (c, h, el) => {
        if (ds.tools < 0.05) return;
        const ax = h[0] - el[0], ay = h[1] - el[1], L = Math.hypot(ax, ay) || 1, d = [ax / L, ay / L];
        const e = [h[0] + d[0] * 9, h[1] + d[1] * 9];
        strip(c, [[h[0] - d[0] * 2, h[1] - d[1] * 2], e], 1.6, 'shell', 1120, { bw: 1.8 });
        plate(c, G.transform([[-5, -2.8], [5, -2.8], [5, 2.8], [-5, 2.8]], e[0], e[1], 1, Math.atan2(d[1], d[0]) + Math.PI / 2), 'shale', 1121, { bw: 1.8 });
      },
      heldF: (c, h) => {
        if (ds.tools < 0.05) return;
        const tl = toLocal(tp);
        const dx = tl[0] - h[0], dy = tl[1] - h[1];
        const L = Math.hypot(dx, dy) || 1;
        const aim = M.smooth(3.0, 3.3, t) * (1 - M.smooth(5.45, 5.9, t));
        const d2 = [M.lerp(0.35, dx / L, aim), M.lerp(0.94, dy / L, aim)];
        const nL = Math.hypot(d2[0], d2[1]); d2[0] /= nL; d2[1] /= nL;
        const len = M.lerp(11, M.clamp(L, 6, 24), aim);
        strip(c, [[h[0] - d2[0] * 5, h[1] - d2[1] * 5], [h[0] + d2[0] * len, h[1] + d2[1] * len]], 1.5, 'copper', 1122, { bw: 1.6 });
        plate(c, G.transform([[-1.2, 0], [1.2, 0], [0, 2.4]], h[0] + d2[0] * len, h[1] + d2[1] * len, 1, Math.atan2(d2[1], d2[0]) - Math.PI / 2), 'copper', 1123, { bw: 1.2 });
      } });
    ctx.restore();
    R.fx = 1;
    const toCart = (p) => [DRV_X + p[0] * scx, fy + p[1] * FK];
    return { hands: [toCart(info.handF), toCart(info.handB)], head: toCart([info.neck[0], info.neck[1] - 10]), held: 1 - ds.tools };
  }
  function drawCart(ctx, t, cs) {
    // in cart-local coords, after the tilt rotation (about the front axle)
    // box: rear wall, floor, side panel, high front shield
    const side = sp([[-50, FLOOR + 4], [-50, -138], [-40, -150], [60, -152], [86, -164], [100, -200], [112, -258], [126, -300], [142, -304], [152, -290], [150, -220], [156, FLOOR + 4]], 4);
    plate(ctx, side, 'shell', 1301, { tint: 'rgba(180,140,90,0.12)' });
    // inner panel with incised lattice
    const inner = [[-40, FLOOR - 4], [-40, -140], [70, -142], [82, -150], [92, -180], [104, -240], [116, -278], [134, -284], [140, -230], [140, FLOOR - 4]];
    ctx.save();
    C.path(ctx, inner, true);
    ctx.clip();
    const ll = [];
    for (let k = -300; k < 300; k += 16) { ll.push([[k - 60, FLOOR], [k + 200, -330]]); ll.push([[k + 200, FLOOR], [k - 60, -330]]); }
    incMany(ctx, ll, 1.1);
    ctx.restore();
    incMany(ctx, [inner.concat([inner[0]])], 1.6);
    // red limestone rim along the top of the side
    strip(ctx, [[-50, -142], [56, -146], [84, -158], [98, -196], [110, -254], [124, -298], [140, -302]], 6, 'red', 1302, { bw: 2.2 });
    // quiver with javelins on the front shield
    const qv = [[132, -186], [150, -190], [164, -282], [146, -280]];
    for (let i = 0; i < 4; i++) {
      const b = [148 + i * 4, -280], e = [158 + i * 5.5, -330 - i * 3];
      strip(ctx, [b, e], 2.2, 'shell', 1310 + i, { bw: 1.6 });
      plate(ctx, [[e[0] - 2.5, e[1] + 2], [e[0] + 3, e[1] - 12], [e[0] + 3, e[1] + 2]], 'copper', 1320 + i, { bw: 1.3 });
    }
    plate(ctx, qv, 'shell', 1330, { tint: 'rgba(160,120,80,0.16)' });
    for (let i = 0; i < 3; i++) strip(ctx, [[134 + i * 1.5, -204 - i * 30], [153 + i * 1.5, -207 - i * 30]], 4.5, 'red', 1331 + i, { bw: 1.6 });
    incMany(ctx, [[[141, -190], [155, -280]]], 1);
    // floor beam
    strip(ctx, [[-56, FLOOR + 2], [162, FLOOR + 2]], 9, 'shell', 1340, { tint: 'rgba(130,100,60,0.16)' });
    incMany(ctx, [[[-52, FLOOR + 2], [158, FLOOR + 2]]], 1);
  }
  function cartBase(ctx, t, cs) {
    // pole, terret, team, reins: drawn in un-tilted cart space
    const rot = (p) => G.rotAround([p], 124, -RW, cs.tilt)[0];
    const pi = Math.floor((((cs.dist / 75) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2) * TEAM.n) % TEAM.n;
    const yoke = [TEAM_X + 40, -190];
    const p0 = rot([158, FLOOR - 6]);
    const pole = G.cubic(p0, [238, -90], [300, -150], [yoke[0] + 6, yoke[1] - 6], 16);
    strip(ctx, pole, 8, 'shell', 1401, { tint: 'rgba(150,110,70,0.14)' });
    incMany(ctx, [pole.map(([x, y]) => [x, y - 1])], 0.9);
    // the team
    ctx.drawImage(TEAM.sprites[pi], TEAM_X - TEAM.ox, -TEAM.oy);
    // yoke
    plate(ctx, [[yoke[0] - 20, yoke[1] - 8], [yoke[0] + 26, yoke[1] - 12], [yoke[0] + 26, yoke[1] - 3], [yoke[0] - 20, yoke[1] + 2]], 'red', 1402, { bw: 2.2 });
    // terret (rein ring) with a little gold onager on top
    const tr = pole[9];
    plate(ctx, circ(tr[0] - 6, tr[1] - 12, 6, 14).concat(circ(tr[0] - 6, tr[1] - 12, 3, 10).reverse()), 'gold', 1403, { rule: 'evenodd', bw: 1.6 });
    plate(ctx, circ(tr[0] + 6, tr[1] - 12, 6, 14).concat(circ(tr[0] + 6, tr[1] - 12, 3, 10).reverse()), 'gold', 1404, { rule: 'evenodd', bw: 1.6 });
    plate(ctx, sp([[tr[0] - 8, tr[1] - 19], [tr[0] - 6, tr[1] - 26], [tr[0] + 4, tr[1] - 27], [tr[0] + 9, tr[1] - 32], [tr[0] + 10, tr[1] - 26], [tr[0] + 6, tr[1] - 19]], 3), 'gold', 1405, { bw: 1.4 });
    strip(ctx, [[tr[0], tr[1] - 4], [tr[0], tr[1] - 8]], 3, 'gold', 1406, { bw: 1.2 });
    return { tr: [tr[0], tr[1] - 12], mz: TEAM.muzzles[pi].map(([x, y]) => [x + TEAM_X, y]) };
  }
  function drawReins(ctx, from, tr, to) {
    ctx.lineCap = 'round';
    for (const pass of [0, 1]) {
      ctx.beginPath();
      for (const m of from) { ctx.moveTo(m[0], m[1]); ctx.quadraticCurveTo((m[0] + tr[0]) / 2, (m[1] + tr[1]) / 2 + 10, tr[0], tr[1]); }
      for (const h of to) { ctx.moveTo(tr[0], tr[1]); ctx.quadraticCurveTo((h[0] + tr[0]) / 2, Math.max(h[1], tr[1]) + 14, h[0], h[1]); }
      ctx.strokeStyle = pass ? usePat('shell', 1500) : BIT;
      ctx.lineWidth = pass ? 1.6 : 4;
      ctx.stroke();
    }
  }

  // =========================================================== PELICAN ====
  const FRAME_ROLES = new Set(['frame', 'wood']);
  function drawPelican(ctx, o, ex = {}) {
    const { parts, info } = PEL.pelican.parts(o);
    const x = o.x != null ? o.x : PEL.ANCHOR.x, y = o.y != null ? o.y : PEL.ANCHOR.y, s = o.s || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    R.k = s; R.fx = 1;
    const S = info.bike.saddle;
    const hip = [S[0] + 24, S[1] - 12];
    const lean = o.lean || 0;
    const bodyT = (fn) => { ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(lean); ctx.translate(-hip[0], -hip[1]); fn(); ctx.restore(); };
    const HC = info.headCenter, tilt = (o.headTilt || 0) + lean * 0.5;
    const headT = (fn) => { ctx.save(); ctx.translate(HC[0], HC[1]); ctx.rotate(tilt); fn(); ctx.restore(); };
    let wingCount = 0, frameDone = false, bodyPts = null, eyeDone = false;
    const fishParts = [];
    const wa = info.wheel;
    for (const p of parts) {
      const r = p.role;
      switch (r) {
        case 'thighFar': plate(ctx, p.pts, 'shell', 11, { tint: 'rgba(90,60,40,0.24)' }); break;
        case 'thigh': {
          plate(ctx, p.pts, 'shell', 12);
          const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
          ctx.save(); C.path(ctx, p.pts, true); ctx.clip();
          incMany(ctx, [G.quad([cx - 18, cy - 8], [cx - 4, cy - 2], [cx + 14, cy - 10], 6), G.quad([cx - 16, cy + 4], [cx - 2, cy + 10], [cx + 14, cy + 2], 6)], 1.0);
          ctx.restore();
          break;
        }
        case 'legFar': case 'footFar': plate(ctx, p.pts, 'carn', 13, { tint: 'rgba(60,20,10,0.28)', bw: 2.6 }); break;
        case 'leg': case 'foot': plate(ctx, p.pts, 'carn', 14, { bw: 2.8 }); break;
        case 'crankFar': case 'crank': strip(ctx, p.pts, p.w, 'shale', 15, { bw: 2.4 }); break;
        case 'pedalFar': case 'pedal': plate(ctx, p.pts, 'shale', 16, { bw: 2.2 }); break;
        case 'tire': {
          const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, rr = b.w / 2;
          const ro = rr + p.w / 2 + 1, ri = rr - p.w / 2;
          plate(ctx, circ(cx, cy, ro, 56).concat(circ(cx, cy, ri, 56).reverse()), 'shell', 21, { rule: 'evenodd' });
          const ll = [];
          for (let i = 0; i < 26; i++) {
            const a = wa + (i / 26) * Math.PI * 2;
            ll.push([[cx + Math.cos(a) * (ri + 1.5), cy + Math.sin(a) * (ri + 1.5)], [cx + Math.cos(a) * (ro - 1.5), cy + Math.sin(a) * (ro - 1.5)]]);
          }
          incMany(ctx, ll, 1.1);
          break;
        }
        case 'rim': {
          const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, rr = b.w / 2;
          plate(ctx, circ(cx, cy, rr + 2.2, 48).concat(circ(cx, cy, rr - 2.2, 48).reverse()), 'red', 25, { rule: 'evenodd', bw: 2, flat: true });
          break;
        }
        case 'spoke': {
          ctx.lineCap = 'butt';
          C.path(ctx, p.pts, false);
          ctx.strokeStyle = BIT; ctx.lineWidth = 6.6; ctx.stroke();
          ctx.strokeStyle = usePat('shell', 31); ctx.lineWidth = 3.4; ctx.stroke();
          ctx.lineCap = 'round';
          break;
        }
        case 'hub': {
          const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
          if (b.w > 12) {
            plate(ctx, circ(cx, cy, 13, 20), 'shell', 33);
            const ll = [];
            for (let i = 0; i < 8; i++) { const a = wa + (i / 8) * Math.PI * 2; ll.push(G.ellipse(cx + Math.cos(a) * 6.5, cy + Math.sin(a) * 6.5, 4.5, 2, a, 8)); }
            incMany(ctx, ll, 0.9);
            plate(ctx, circ(cx, cy, 3.5, 10), 'gold', 34, { bw: 1.6, flat: true });
          } else plate(ctx, circ(cx, cy, 6, 12), 'gold', 35, { bw: 2, flat: true });
          break;
        }
        case 'frame': case 'wood': {
          if (frameDone) break;
          frameDone = true;
          const fr = parts.filter((q) => FRAME_ROLES.has(q.role));
          ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          for (const q of fr) { C.path(ctx, q.pts, false); ctx.strokeStyle = BIT; ctx.lineWidth = q.w + 6; ctx.stroke(); }
          ctx.strokeStyle = usePat('red', 41);
          for (const q of fr) { C.path(ctx, q.pts, false); ctx.lineWidth = q.w + 0.5; ctx.stroke(); }
          ctx.save(); ctx.translate(-1.2, -1.4);
          ctx.strokeStyle = 'rgba(255,215,185,0.26)';
          for (const q of fr) { C.path(ctx, q.pts, false); ctx.lineWidth = q.w * 0.22; ctx.stroke(); }
          ctx.restore();
          const seams = [];
          for (const q of fr) {
            const a = q.pts[0], b2 = q.pts[q.pts.length - 1];
            const L = Math.hypot(b2[0] - a[0], b2[1] - a[1]);
            if (L < 60) continue;
            const m = M.mix2(a, b2, 0.5), nx = -(b2[1] - a[1]) / L, ny = (b2[0] - a[0]) / L;
            seams.push([[m[0] - nx * q.w * 0.55, m[1] - ny * q.w * 0.55], [m[0] + nx * q.w * 0.55, m[1] + ny * q.w * 0.55]]);
          }
          incMany(ctx, seams, 2, BIT, false);
          break;
        }
        case 'chainring': {
          const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
          plate(ctx, circ(cx, cy, 19, 22).concat(circ(cx, cy, 12, 18).reverse()), 'shell', 43, { rule: 'evenodd', bw: 2.2 });
          const ll = []; for (let i = 0; i < 12; i++) { const a = info.crank + (i / 12) * Math.PI * 2; ll.push([[cx + Math.cos(a) * 13, cy + Math.sin(a) * 13], [cx + Math.cos(a) * 18, cy + Math.sin(a) * 18]]); }
          incMany(ctx, ll, 0.9);
          break;
        }
        case 'chain': {
          ctx.setLineDash([3, 2.6]);
          C.path(ctx, p.pts, false); ctx.strokeStyle = BIT; ctx.lineWidth = 3.6; ctx.stroke();
          ctx.setLineDash([]);
          break;
        }
        case 'saddle': if (p.fill) plate(ctx, p.pts, 'shale', 45); else strip(ctx, p.pts, p.w, 'shale', 46, { bw: 2.4 }); break;
        case 'bar': strip(ctx, p.pts, p.w + 1, 'shell', 47, { bw: 2.6 }); break;
        case 'neck': {
          plate(ctx, p.pts, 'shell', 51);
          ctx.save(); C.path(ctx, p.pts, true); ctx.clip();
          const n = p.pts.length / 2;
          const i = Math.round(n * 0.45), j = p.pts.length - 1 - i;
          incMany(ctx, [[p.pts[i], M.mix2(p.pts[i], p.pts[j], 0.5).map((v, q) => v + (q ? 4 : -2)), p.pts[j]]], 3, BIT, false);
          const hl = [];
          for (let q = 2; q < n - 1; q += 3) {
            const a = p.pts[q], b2 = p.pts[p.pts.length - 1 - q];
            for (let u = 0.25; u < 0.8; u += 0.25) { const m = M.mix2(a, b2, u); hl.push(G.quad([m[0] - 4, m[1] + 1], [m[0], m[1] - 2], [m[0] + 4, m[1] + 1], 4)); }
          }
          incMany(ctx, hl, 0.95);
          ctx.restore();
          break;
        }
        case 'tail': {
          plate(ctx, p.pts, 'shell', 52, { tint: 'rgba(120,100,70,0.1)' });
          ctx.save(); C.path(ctx, p.pts, true); ctx.clip();
          bodyT(() => {
            const ll = [];
            for (let i = 0; i < 4; i++) ll.push(G.quad([-102 + i * 3, -296 + i * 10], [-130 + i * 3, -294 + i * 10], [-170, -288 + i * 11], 6));
            incMany(ctx, ll, 1.1);
          });
          ctx.restore();
          break;
        }
        case 'body': {
          bodyPts = p.pts;
          plate(ctx, p.pts, 'shell', 53);
          ctx.save(); C.path(ctx, p.pts, true); ctx.clip();
          bodyT(() => {
            scalesRect(ctx, -136, -334, 40, -296, 13, 9.5, 1.0);
            incMany(ctx, [G.cubic([28, -334], [20, -300], [34, -262], [58, -232], 12)], 3, BIT, false);
            const hl = [];
            for (let yy = -318, r = 0; yy < -236; yy += 10, r++) for (let xx = 40 + (r % 2) * 6; xx < 84; xx += 12) hl.push(G.quad([xx, yy], [xx + 4, yy + 3.5], [xx + 1, yy + 7], 4));
            incMany(ctx, hl, 1.0);
          });
          ctx.restore();
          break;
        }
        case 'bodyShade': {
          if (!bodyPts) break;
          ctx.save(); C.path(ctx, bodyPts, true); ctx.clip();
          plate(ctx, p.pts, 'shell', 54, { tint: 'rgba(205,185,150,0.2)' });
          ctx.restore();
          break;
        }
        case 'wing': {
          wingCount++;
          if (wingCount === 1) {
            plate(ctx, p.pts, 'shell', 55, { tint: 'rgba(225,215,195,0.12)' });
            ctx.save(); C.path(ctx, p.pts, true); ctx.clip();
            bodyT(() => {
              scalesRect(ctx, -66, -316, 44, -270, 12, 9, 1.0);
              const ql = [];
              for (let i = 0; i < 5; i++) ql.push(G.quad([-58 + i * 8, -292 + i * 8], [-110 + i * 2, -282 + i * 6], [-156, -262 + i * 3], 8));
              incMany(ctx, ql, 1.2);
              incMany(ctx, [G.quad([44, -298], [-20, -292], [-66, -272], 10)], 2.6, BIT, false);
            });
            ctx.restore();
          } else {
            plate(ctx, p.pts, 'shell', 56);
            ctx.save(); C.path(ctx, p.pts, true); ctx.clip();
            const n = p.pts.length / 2, hl = [];
            for (let q = 2; q < n - 1; q += 2) { const a = p.pts[q], b2 = p.pts[p.pts.length - 1 - q]; hl.push([M.mix2(a, b2, 0.2), M.mix2(a, b2, 0.8)]); }
            incMany(ctx, hl, 0.9);
            ctx.restore();
          }
          break;
        }
        case 'wingtip': plate(ctx, p.pts, 'shale', 57, { bw: 2.6 }); break;
        case 'featherLine': break;
        case 'bell': plate(ctx, p.pts, 'gold', 58, { bw: 2.4 }); break;
        case 'fish': fishParts.push(p); break;
        case 'pouch': {
          plate(ctx, p.pts, 'carn', 63, { tint: 'rgba(255,200,150,0.2)' });
          // the parcel: a mother-of-pearl fish, set into the pouch
          for (const f of fishParts) {
            if (f.pts.length < 6) plate(ctx, sp(f.pts, 3), 'nacre', 61, { bw: 2.4 });
            else {
              plate(ctx, f.pts, 'nacre', 62, { bw: 2.6 });
              ctx.save(); C.path(ctx, f.pts, true); ctx.clip();
              scales(ctx, f.pts, 7, 5, 0.9);
              const b = G.bounds(f.pts);
              ctx.restore();
              headT(() => {});
              const e = [b.x1 - 12, (b.y0 + b.y1) / 2 - 2];
              plate(ctx, circ(e[0], e[1], 3, 10), 'lapis', 64, { bw: 1.4, flat: true });
              incMany(ctx, [G.quad([b.x1 - 20, b.y0 + 3], [b.x1 - 24, (b.y0 + b.y1) / 2], [b.x1 - 20, b.y1 - 3], 5)], 1.1);
            }
          }
          break;
        }
        case 'pouchLine': {
          incMany(ctx, [p.pts], 1.6);
          headT(() => incMany(ctx, [G.quad([40, 34], [80, 46], [120, 44], 8), G.quad([30, 42], [70, 58], [110, 54], 8)], 0.9));
          break;
        }
        case 'crest': {
          plate(ctx, p.pts, 'shell', 64);
          headT(() => incMany(ctx, [[[-16, -14], [-34, -24]], [[-14, -10], [-36, -17]], [[-14, -6], [-32, -10]]], 1.0));
          break;
        }
        case 'head': {
          plate(ctx, p.pts, 'shell', 65);
          ctx.save(); C.path(ctx, p.pts, true); ctx.clip();
          headT(() => incMany(ctx, [G.quad([-22, -20], [-30, -4], [-20, 14], 6), G.quad([-14, -24], [-22, -4], [-12, 18], 6)], 0.9));
          ctx.restore();
          break;
        }
        case 'beak': {
          plate(ctx, p.pts, 'carn', 66);
          headT(() => { ctx.fillStyle = BIT; ctx.beginPath(); ctx.ellipse(40, -4, 3, 1.4, 0.2, 0, Math.PI * 2); ctx.fill(); });
          break;
        }
        case 'beakLine': incMany(ctx, [p.pts], 1.6); break;
        case 'beakTip': plate(ctx, p.pts, 'red', 67, { tint: 'rgba(60,10,0,0.22)', bw: 2.4 }); break;
        case 'eyeWhite': case 'eyeLine': case 'pupil': case 'glint': case 'lid':
          if (!eyeDone) { eyeDone = true; headT(() => sumerEye(ctx, o, ex)); }
          break;
        default:
          if (p.fill) plate(ctx, p.pts, 'shell', 70);
          else if (p.line) strip(ctx, p.pts, p.w, 'shell', 71);
      }
    }
    ctx.restore();
    R.k = 1;
    return info;
  }
  // big inlaid Sumerian eye with a lapis unibrow; ex.iris = [-1..1,-1..1], ex.lid 0..1
  function sumerEye(ctx, o, ex) {
    const E0 = [13, -7];
    const almond = sp([[E0[0] - 13, E0[1] + 1], [E0[0] - 2, E0[1] - 7], [E0[0] + 11, E0[1] - 2.5], [E0[0] + 13.5, E0[1] + 1], [E0[0] + 2, E0[1] + 6.2]], 5);
    plate(ctx, sp([[E0[0] - 17, E0[1] - 2], [E0[0] - 7, E0[1] - 14.5], [E0[0] + 10, E0[1] - 12], [E0[0] + 16, E0[1] - 6.5], [E0[0] + 8, E0[1] - 8.6], [E0[0] - 5, E0[1] - 10], [E0[0] - 13.5, E0[1] - 0.5]], 4), 'lapis', 81, { bw: 2.2 });
    plate(ctx, almond, 'shell', 82, { tint: 'rgba(255,255,255,0.22)', bw: 3.2 });
    const lk = ex.iris || o.look || [0, 0];
    ctx.save();
    C.path(ctx, almond, true);
    ctx.clip();
    const ix = E0[0] + 1 + lk[0] * 7.5, iy = E0[1] + lk[1] * 2.6;
    plate(ctx, circ(ix, iy, 5.4, 16), 'lapis', 83, { bw: 1.8, flat: true });
    ctx.fillStyle = '#100b08';
    ctx.beginPath(); ctx.arc(ix, iy, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,235,0.85)';
    ctx.beginPath(); ctx.arc(ix - 1.6, iy - 1.8, 0.9, 0, Math.PI * 2); ctx.fill();
    const lid = Math.max(ex.lid || 0, o.blink || 0);
    if (lid > 0.02) {
      const yl = E0[1] - 8 + lid * 15;
      plate(ctx, [[E0[0] - 16, E0[1] - 12], [E0[0] + 16, E0[1] - 12], [E0[0] + 16, yl + 1.2], [E0[0] - 16, yl - 1.8]], 'shell', 84, { tint: 'rgba(150,120,90,0.16)', bw: 2.6 });
    }
    ctx.restore();
    C.path(ctx, almond, true);
    ctx.strokeStyle = BIT; ctx.lineWidth = 2.6; ctx.stroke();
  }
  function scales(ctx, pts, dx, dy, w) {
    const b = G.bounds(pts);
    scalesRect(ctx, b.x0 - dx, b.y0 - dy, b.x1 + dx, b.y1 + dy, dx, dy, w);
  }
  function scalesRect(ctx, x0, y0, x1, y1, dx, dy, w) {
    const ll = [];
    let row = 0;
    for (let y = y0; y < y1; y += dy, row++) {
      for (let x = x0 + (row % 2) * dx * 0.5; x < x1; x += dx) ll.push(G.ellipse(x, y, dx * 0.55, dy * 0.75, 0.35, 6, Math.PI * 0.45, Math.PI * 1.25));
    }
    incMany(ctx, ll, w);
  }

  // ============================================================ gag poses ==
  function pelicanPose(t, tAbs, cs, drvHead) {
    const o = { tAbs, fish: 'fresh', spokes: 12 };
    const ex = { iris: [0, 0], lid: 0 };
    // watch the chiselling
    const watch = M.smooth(2.9, 3.3, t) * (1 - M.smooth(5.9, 6.3, t));
    ex.iris = [0.75 * watch, 0.55 * watch];
    // startled at the crash
    const startle = M.pulse(t, 5.55, 0.25);
    // side-eye: track the driver as the cart drags past
    const se = M.smooth(6.45, 6.7, t) * (1 - M.smooth(8.35, 8.75, t));
    if (se > 0 && drvHead) {
      const eye = PEL.pelican.toScreen(o, [86, -402]);
      const dx = drvHead[0] - eye[0], dy = drvHead[1] - eye[1], L = Math.hypot(dx, dy) || 1;
      const look = [M.clamp((dx / L) * 1.25, -1, 1), M.clamp((dy / L) * 1.1, -0.6, 1)];
      ex.iris = [M.lerp(ex.iris[0], look[0], se), M.lerp(ex.iris[1], look[1], se)];
    }
    ex.lid = Math.max(0.5 * se, 0);
    if (startle > 0) ex.lid = 0;
    o.headTilt = 0.05 * watch + 0.06 * se - 0.05 * startle;
    o.neck = 0.1 * startle;
    o.lean = 0.05 * M.smooth(7.0, 7.6, t) * (1 - M.smooth(8.3, 8.85, t));
    const bk = t > 7.2 && t < 8.0 ? 1 - (t - 7.2) / 0.8 : 0;
    o.bell = bk;
    // thumb flicks to the bell
    const thumb = M.pulse(t, 7.16, 0.16);
    if (thumb > 0) o.hand = M.mix2([114, -224], [102, -238], thumb);
    return { o, ex };
  }

  // ===================================================== scene registration
  let PAT_CTX = null;
  PEL.scene({
    id: 'sumer',
    year: -2600,
    place: '苏美尔 · 乌尔军旗',
    placeEn: 'Sumer · Standard of Ur',
    fresh: 97,
    hudDark: false,
    transitionIn: 'wipe',
    init() {
      buildTables();
      buildMaterials();
      const tmp = C.make(2, 2).getContext('2d');
      lapis = makeLapis(2048, 1024, 21, 4242);
      TEX.lapis = makeLapis(256, 256, 16, 77, 1.2);
      makePatterns(tmp);
      buildStrips();
      buildTeam();
      buildCrumble();
    },
    render(ctx, t) {
      if (PAT_CTX !== ctx) { makePatterns(ctx); PAT_CTX = ctx; }
      const tAbs = this.start + t;
      ctx.save();
      ctx.save();
      // gentle push-in on the gag
      const z = 1 + 0.1 * E.inOutSine(M.smooth(1.9, 3.0, t)) * (1 - E.inOutSine(M.smooth(6.2, 7.4, t)));
      if (z > 1.0001) { ctx.translate(1150, 610); ctx.scale(z, z); ctx.translate(-1150, -610); }
      // ---------------- registers & bands (scroll) --------------------
      const drawStrip = (img, y0, off, h) => {
        const ox = ((Math.round(off) % img.width) + img.width) % img.width;
        const w1 = Math.min(img.width - ox, W);
        ctx.drawImage(img, ox, 0, w1, h, 0, y0, w1, h);
        if (w1 < W) ctx.drawImage(img, 0, 0, W - w1, h, w1, y0, W - w1, h);
      };
      drawStrip(strips.top, TOPR[0], sOff(t, K_TOP), TOPR[1] - TOPR[0]);
      drawStrip(strips.mid, MIDR[0], sOff(t, 1), MIDR[1] - MIDR[0]);
      drawStrip(strips.bot, BOTR[0], sOff(t, K_BOT), 284);
      drawStrip(bandTop, -10, sOff(t, K_TOP), 30);
      drawStrip(bandA, BANDA[0], sOff(t, K_BA), BANDA[1] - BANDA[0]);
      drawStrip(bandB, BANDB[0], sOff(t, 1), BANDB[1] - BANDB[0]);
      // banqueters raise their cups
      const toff = sOff(t, K_TOP);
      for (const f of TOP_FIGS) {
        const X = f.x - toff;
        if (X < -80 || X > W + 80) continue;
        ctx.save();
        ctx.translate(X, TOPR[0] + (TOPR[1] - TOPR[0]) - 1);
        ctx.scale(f.scl * f.dir, f.scl);
        R.k = f.scl; R.fx = f.dir;
        const ph = (t / 3.6 + (f.seed % 13) * 0.137) % 1;
        const k = E.inOutSine(M.clamp(Math.sin(ph * Math.PI * 2) * 1.6 + 0.2, 0, 1));
        seatedArm(ctx, M.lerp(0.55, 1.35, k), M.lerp(1.7, 2.75, k), f.seed, true);
        ctx.restore();
      }
      R.fx = 1; R.k = 1;

      // ---------------- the chariot (behind the pelican) ---------------
      const cs = cartState(t);
      let drvHead = null;
      if (cs.x > -760) {
        ctx.save();
        ctx.translate(cs.x, MIDR[1]);
        const base = cartBase(ctx, t, cs);
        ctx.save();
        ctx.translate(124, -RW); ctx.rotate(cs.tilt); ctx.translate(-124, RW);
        const inv = (p) => G.rotAround([p], 124, -RW, -cs.tilt)[0];
        const trL = inv(base.tr);
        drawReins(ctx, base.mz.map(inv), trL, []);
        drawSpearman(ctx, t);
        drawDriver(ctx, t, 'lower');
        drawCart(ctx, t, cs);
        wheelSolid(ctx, 124, -RW, cs.wheelAng, [], 0);
        if (t < CRASH) wheelSolid(ctx, 0, -RW, cs.wheelAng, holesAt(t), M.smooth(5.08, 5.38, t));
        else plate(ctx, circ(0, -RW, 7.5, 14), 'shale', 503, { bw: 2 });
        const dv = drawDriver(ctx, t, 'upper');
        // reins: in his hands, later hooked on the shield
        drawReins(ctx, [], trL, dv.held > 0.5 ? dv.hands : [[124, -268], [128, -262]]);
        ctx.restore();
        ctx.restore();
        const p = G.rotAround([dv.head], 124, -RW, cs.tilt)[0];
        drvHead = [p[0] + cs.x, p[1] + MIDR[1]];
      }
      // ---------------- debris ----------------------------------------
      drawChips(ctx, t);
      drawCrumble(ctx, t);
      drawScrape(ctx, t);

      // ---------------- the pelican -----------------------------------
      const pel = pelicanPose(t, tAbs, cs, drvHead);
      const info = drawPelican(ctx, pel.o, pel.ex);
      drawRing(ctx, t, pel.o, info);
      ctx.restore();

      // ---------------- museum light ----------------------------------
      const g = ctx.createRadialGradient(960, 470, 160, 960, 540, 1180);
      g.addColorStop(0, 'rgba(255,210,150,0.07)');
      g.addColorStop(0.5, 'rgba(40,24,10,0.0)');
      g.addColorStop(1, 'rgba(12,7,3,0.66)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const gv = ctx.createLinearGradient(0, 0, 0, H);
      gv.addColorStop(0, 'rgba(14,8,3,0.42)');
      gv.addColorStop(0.27, 'rgba(14,8,3,0.12)');
      gv.addColorStop(0.36, 'rgba(14,8,3,0)');
      gv.addColorStop(0.78, 'rgba(14,8,3,0)');
      gv.addColorStop(0.84, 'rgba(14,8,3,0.16)');
      gv.addColorStop(1, 'rgba(14,8,3,0.5)');
      ctx.fillStyle = gv;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    },
    cues: [
      { t: 1.2, sfx: 'pop', gain: 0.4 },
      { t: 2.4, sfx: 'swish', gain: 0.35 },
      { t: 3.6, sfx: 'chisel' },
      { t: 4.2, sfx: 'chisel' },
      { t: 4.8, sfx: 'chisel' },
      { t: 5.4, sfx: 'crash' },
      { t: 6.6, sfx: 'slide_down', gain: 0.4 },
      { t: 7.2, sfx: 'bell' },
      { t: 7.5, sfx: 'whoosh', gain: 0.45 },
    ],
  });

  // chips flying from the chisel strikes
  function drawChips(ctx, t) {
    const sp0 = [CART_X + Math.cos(STRIKE_A) * STRIKE_R, MIDR[1] - RW + Math.sin(STRIKE_A) * STRIKE_R];
    for (let k = 0; k < HOLE_T.length; k++) {
      const tk = HOLE_T[k];
      if (t < tk) continue;
      const ds = Smid(t) - Smid(tk);
      for (let i = 0; i < 11; i++) {
        const h1 = PEL.hash(i, k, 1), h2 = PEL.hash(i, k, 2), h3 = PEL.hash(i, k, 3);
        const vx = -120 + h1 * 300, vy = -(140 + h2 * 300), g = 1700;
        const yg = MIDR[1] - 3 - sp0[1];
        const tl = (-vy + Math.sqrt(vy * vy + 2 * g * yg)) / g;
        const tt = t - tk;
        const u = Math.min(tt, tl);
        const x = sp0[0] + vx * u - ds, y = sp0[1] + vy * u + 0.5 * g * u * u;
        if (x < -10) continue;
        const sz = 2.5 + h3 * 3.5;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(h1 * 6 + u * (h2 - 0.5) * 30);
        const pts = [[-sz, -sz * 0.6], [sz * 0.8, -sz * 0.8], [sz, sz * 0.5], [-sz * 0.6, sz * 0.8]];
        R.k = 1;
        plate(ctx, pts, h3 < 0.25 ? 'lapis' : 'shell', 1600 + i, { bw: 1.4, flat: true });
        ctx.restore();
      }
      // puff of dust
      const pu = M.clamp((t - tk) / 0.35);
      if (pu < 1) {
        ctx.fillStyle = `rgba(235,220,190,${0.35 * (1 - pu)})`;
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + (PEL.hash(i, k, 9) - 0.5) * 2.4;
          const rr = 6 + pu * 34 * PEL.hash(i, k, 8);
          ctx.beginPath(); ctx.arc(sp0[0] + Math.cos(a) * rr, sp0[1] + Math.sin(a) * rr, 3 + pu * 6, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }
  // scraping debris from the dragged axle stub
  function drawScrape(ctx, t) {
    if (t < CRASH + 0.2) return;
    const dt = 0.045;
    const i0 = Math.max(0, Math.floor((t - 0.55 - (CRASH + 0.2)) / dt)), i1 = Math.floor((t - (CRASH + 0.2)) / dt);
    for (let i = i0; i <= i1; i++) {
      const ts = CRASH + 0.2 + i * dt;
      if (ts > 8.6) break;
      const cs = cartState(ts);
      const corner = G.rotAround([[-50, FLOOR + 8]], 124, -RW, cs.tilt)[0];
      const sx = cs.x + corner[0], sy = MIDR[1] - 2;
      const tt = t - ts;
      const vx = -40 + PEL.hash(i, 3, 1) * 110, vy = -(90 + PEL.hash(i, 3, 2) * 200);
      const x = sx + vx * tt - (Smid(t) - Smid(ts)), y = Math.min(sy, sy + vy * tt + 0.5 * 1500 * tt * tt);
      const sz = 1.8 + PEL.hash(i, 3, 3) * 3;
      ctx.save(); ctx.translate(x, y); ctx.rotate(tt * 12 + i);
      R.k = 1;
      plate(ctx, [[-sz, -sz * 0.7], [sz, -sz * 0.5], [sz * 0.7, sz], [-sz * 0.8, sz * 0.6]], PEL.hash(i, 3, 4) < 0.3 ? 'shale' : 'shell', 1700 + (i % 9), { bw: 1.2, flat: true });
      ctx.restore();
    }
  }
  // the bell's ring, as inlaid shell arcs
  function drawRing(ctx, t, o, info) {
    const u = (t - 7.2) / 0.75;
    if (u < 0 || u > 1) return;
    const b = PEL.pelican.toScreen(o, info.bike.bell);
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const k = M.clamp(u * 1.4 - i * 0.18);
      if (k <= 0 || k >= 1) continue;
      const r = 20 + k * 64;
      ctx.globalAlpha = 1 - E.inQuad(k);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(b[0], b[1] - 6, r, side < 0 ? Math.PI * 1.1 : -0.55, side < 0 ? Math.PI * 1.55 : -0.05 - 0.0);
        ctx.strokeStyle = BIT; ctx.lineWidth = 8; ctx.stroke();
        ctx.strokeStyle = usePat('gold', 1800); ctx.lineWidth = 4; ctx.stroke();
      }
    }
    ctx.restore();
  }
})();
