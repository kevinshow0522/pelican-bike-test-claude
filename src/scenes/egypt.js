// ============================================================================
// EGYPT · New Kingdom tomb painting (c. 1250 BC) — the Weighing of the Heart.
// Anubis weighs the delivery: the fish outweighs the Feather of Ma'at (超重).
// Ammit drools. The pelican plucks one of its own feathers, tosses it on the
// feather pan → balance. Thoth writes a ✓. Fish back in the pouch, bell, go.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = 1920, H = 1080;

  // ---------------------------------------------------------- palette -----
  const P = {
    plaster: '#e8d8b4', blue: '#2a64a6', blueL: '#4f86bf', blueD: '#1b3f73', green: '#3f8c62', greenL: '#69a77d',
    red: '#a9432a', redL: '#c4613b', yellow: '#d6a043', yellowL: '#e6bd62', black: '#1d1813', white: '#f1ebdb',
    gold: '#dcae3f', goldD: '#a97a24', skin: '#9c4a28', pink: '#c98d78', ink: '#1a1511',
  };
  const OUT = P.ink;
  const V = 230; // wall scroll speed (px/s)
  const GROUND = 840;
  const PX = 820; // pelican screen x (anchor)

  // ------------------------------------------------------ motion tables ----
  const T0 = -1, DT = 1 / 240, NT = Math.ceil((11.5 - T0) / DT);
  const R0 = 7.0; // restart time
  const crankC = (t) => (1 - M.smooth(0.7, 1.2, t)) + M.smooth(R0, R0 + 0.45, t);
  const wallW = (t) => (1 - M.smooth(0.62, 1.2, t)) + M.smooth(R0 - 0.1, R0 + 0.4, t) * (1 + 3.3 * M.smooth(7.25, 7.8, t) * (1 - M.smooth(8.35, 8.95, t)));
  let S_TAB = null, L_TAB = null, L_TOT = 0;
  function buildTables() {
    S_TAB = new Float32Array(NT + 1); L_TAB = new Float32Array(NT + 1);
    let s = 0, l = 0, sStop = 0;
    for (let i = 0; i <= NT; i++) {
      const t = T0 + i * DT;
      S_TAB[i] = s; L_TAB[i] = l;
      if (Math.abs(t - 1.2) < DT / 2) sStop = s;
      s += V * wallW(t) * DT;
      l += (1 - crankC(t)) * DT;
    }
    for (let i = 0; i <= NT; i++) S_TAB[i] -= sStop;
    L_TOT = l;
  }
  const lookup = (tab, t) => {
    const f = M.clamp((t - T0) / DT, 0, NT - 1), i = Math.floor(f), k = f - i;
    return tab[i] + (tab[i + 1] - tab[i]) * k;
  };
  const shift = (t) => lookup(S_TAB, t); // world → screen: x_screen = x_world - shift(t)
  // warped time for the crank: stops at 1.2, resumes at R0, re-synced to the global crank by 8.8
  const crankT = (t) => t - lookup(L_TAB, t) + (L_TOT - 6.0) * M.smooth(7.3, 8.8, t);

  // ----------------------------------------------------------- textures ---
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
    for (let i = 0; i < oct; i++) { s += amp * pnoise(x * f, y * f, px * f, py * f, seed + i * 31); n += amp; amp *= 0.5; f *= 2; }
    return s / n;
  }
  function texCanvas(w, h, fn) {
    const c = C.make(w, h), x = c.getContext('2d');
    const img = x.createImageData(w, h), d = img.data;
    const o = [0, 0, 0, 255];
    let i = 0;
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++, i += 4) {
      o[3] = 255; fn(xx, y, o);
      d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = o[3];
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  const TEX = {}, PAT = {};
  function buildTextures() {
    const N = 256;
    // pigment mottling (transparent): uneven pigment load + brush drag
    TEX.pig = texCanvas(N, N, (x, y, o) => {
      const m = pfbm(x / N * 5, y / N * 5, 5, 5, 4, 3);
      const st = pfbm(x / N * 24, y / N * 3, 24, 3, 2, 4);
      const v = (m - 0.5) * 1.6 + (st - 0.5) * 0.8;
      if (v > 0) { o[0] = 255; o[1] = 248; o[2] = 230; o[3] = Math.min(255, v * 120); }
      else { o[0] = 60; o[1] = 40; o[2] = 25; o[3] = Math.min(255, -v * 90); }
      if (PEL.hash(x, y, 5) < 0.02) { o[0] = 250; o[1] = 240; o[2] = 220; o[3] = 90; }
    });
    // fine plaster grain for a multiply pass over everything
    TEX.grain = texCanvas(N, N, (x, y, o) => {
      const m = pfbm(x / N * 16, y / N * 16, 16, 16, 2, 7);
      const g = PEL.hash(x, y, 8);
      const v = 236 + (m - 0.5) * 30 + (g - 0.5) * 26 - (g < 0.012 ? 50 : 0);
      o[0] = v + 6; o[1] = v; o[2] = v - 10;
    });
  }
  function makePatterns(ctx) { for (const k in TEX) PAT[k] = ctx.createPattern(TEX[k], 'repeat'); }

  // ------------------------------------------------------ paint helpers ---
  const R = { k: 1 };
  const PM = new DOMMatrix();
  function pigPat(seed) {
    const p = PAT.pig, k = 1 / R.k;
    p.setTransform(PM.translate(((seed * 97) % 256) * k, ((seed * 61) % 256) * k).scale(k));
    return p;
  }
  // flat paint with pigment mottling and a crisp dark outline
  function paint(ctx, pts, col, o = {}) {
    if (!pts || pts.length < 2) return;
    C.path(ctx, pts, true);
    ctx.fillStyle = col;
    ctx.fill(o.rule || 'nonzero');
    if (o.tex !== false) {
      ctx.globalAlpha = o.texA != null ? o.texA : 0.55;
      ctx.fillStyle = pigPat(o.seed || 0);
      ctx.fill(o.rule || 'nonzero');
      ctx.globalAlpha = 1;
    }
    if (o.line !== false) {
      ctx.strokeStyle = o.lc || OUT;
      ctx.lineWidth = (o.lw || 2.4) / R.k;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }
  function ln(ctx, pts, col = OUT, w = 2, closed = false) {
    C.path(ctx, pts, closed);
    ctx.strokeStyle = col;
    ctx.lineWidth = w / R.k;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  function lines(ctx, ls, col = OUT, w = 1.6) {
    ctx.beginPath();
    for (const l of ls) { ctx.moveTo(l[0][0], l[0][1]); for (let i = 1; i < l.length; i++) ctx.lineTo(l[i][0], l[i][1]); }
    ctx.strokeStyle = col; ctx.lineWidth = w / R.k; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke();
  }
  function dot(ctx, x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  const sp = (pts, n = 5, closed = true) => G.spline(pts, n, closed);
  const tube = (line, w) => G.tube(line, w);
  const circ = (x, y, r, n = 28) => G.circle(x, y, r, n);
  const mir = (pts) => pts.map(([x, y]) => [-x, y]);
  function ik2(sh, tg, L1, L2, bendSign = 1) {
    let dx = tg[0] - sh[0], dy = tg[1] - sh[1];
    let d = Math.hypot(dx, dy);
    const dd = M.clamp(d, Math.abs(L1 - L2) + 1, L1 + L2 - 0.5);
    const a = Math.atan2(dy, dx);
    const b = Math.acos(M.clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1));
    const el = [sh[0] + Math.cos(a + b * bendSign) * L1, sh[1] + Math.sin(a + b * bendSign) * L1];
    const hd = [sh[0] + Math.cos(a) * dd, sh[1] + Math.sin(a) * dd];
    return { el, hd };
  }

  // ============================================================ GLYPHS =====
  // each glyph drawn in a unit box centred at 0 (x,y ∈ [-0.5,0.5]), R.k = cell size
  const GL = {};
  const gp = (ctx, pts, col, n = 4, closed = true) => paint(ctx, closed ? sp(pts, n, true) : pts, col, { lw: 1.6, texA: 0.35 });
  GL.reed = (c) => { gp(c, [[0.02, 0.48], [-0.1, 0.2], [-0.08, -0.2], [0.06, -0.48], [0.13, -0.18], [0.12, 0.2]], P.green); ln(c, [[0.04, 0.4], [0.03, -0.3]], OUT, 1); ln(c, [[0.06, 0.05], [0.13, -0.02]], OUT, 1.2); };
  GL.owl = (c) => {
    gp(c, [[-0.18, 0.45], [-0.24, 0.1], [-0.16, -0.22], [0.02, -0.3], [0.2, -0.24], [0.24, 0.05], [0.16, 0.36], [0.02, 0.46]], P.yellow);
    gp(c, [[-0.24, -0.18], [-0.2, -0.44], [-0.06, -0.3], [0.06, -0.3], [0.18, -0.44], [0.22, -0.18], [0.0, -0.08]], P.yellowL);
    dot(c, -0.08, -0.24, 0.05, OUT); dot(c, 0.1, -0.24, 0.05, OUT);
    lines(c, [[[-0.12, 0.0], [0.12, 0.12]], [[-0.14, 0.12], [0.1, 0.24]], [[0.16, 0.36], [0.24, 0.5]], [[0.0, 0.45], [-0.05, 0.5]]], OUT, 1.1);
  };
  GL.water = (c) => { const z = []; for (let i = 0; i <= 12; i++) z.push([-0.46 + i * 0.0767, i % 2 ? -0.06 : 0.06]); ln(c, z, P.blue, 4.2); ln(c, z, OUT, 1); };
  GL.eye = (c) => {
    paint(c, sp([[-0.42, 0.02], [-0.1, -0.16], [0.3, -0.06], [0.42, 0.04], [0.1, 0.14]], 5), P.white, { lw: 1.8, texA: 0.3 });
    dot(c, 0.02, -0.01, 0.1, OUT);
    ln(c, [[-0.42, 0.0], [-0.1, -0.18], [0.3, -0.08], [0.48, 0.0]], OUT, 2.6);
    ln(c, [[-0.36, -0.26], [0.1, -0.34], [0.42, -0.24]], OUT, 2.2);
    ln(c, [[-0.18, 0.12], [-0.22, 0.4], [-0.08, 0.44]], OUT, 1.8);
  };
  GL.ankh = (c) => {
    paint(c, G.ellipse(0, -0.24, 0.13, 0.2, 0, 20).concat(G.ellipse(0, -0.24, 0.06, 0.12, 0, 16).reverse()), P.blue, { lw: 1.4, texA: 0.3, rule: 'evenodd' });
    paint(c, [[-0.3, -0.06], [0.3, -0.06], [0.3, 0.04], [-0.3, 0.04]], P.blue, { lw: 1.4, texA: 0.3 });
    paint(c, [[-0.05, 0.04], [0.05, 0.04], [0.08, 0.48], [-0.08, 0.48]], P.blue, { lw: 1.4, texA: 0.3 });
  };
  GL.loaf = (c) => { paint(c, G.ellipse(0, 0.12, 0.36, 0.26, 0, 20, Math.PI, Math.PI * 2).concat([[0.36, 0.14], [-0.36, 0.14]]), P.yellow, { lw: 1.5, texA: 0.3 }); for (let i = 0; i < 3; i++) dot(c, -0.15 + i * 0.15, -0.0, 0.03, P.red); };
  GL.chick = (c) => {
    gp(c, [[-0.3, 0.1], [-0.18, -0.12], [0.02, -0.16], [0.16, -0.36], [0.32, -0.32], [0.34, -0.2], [0.24, -0.08], [0.24, 0.16], [0.02, 0.28], [-0.22, 0.26]], P.yellow);
    dot(c, 0.25, -0.27, 0.03, OUT); ln(c, [[0.34, -0.26], [0.42, -0.24]], OUT, 1.6);
    ln(c, [[-0.02, 0.26], [-0.04, 0.46], [0.06, 0.46]], P.red, 2); ln(c, [[0.1, 0.24], [0.12, 0.46], [0.2, 0.46]], P.red, 2);
    gp(c, [[-0.18, -0.02], [0.08, -0.06], [0.12, 0.08], [-0.12, 0.14]], P.yellowL);
  };
  GL.viper = (c) => {
    paint(c, sp([[-0.46, 0.2], [-0.2, 0.06], [0.1, 0.12], [0.3, 0.02], [0.36, -0.16], [0.46, -0.12], [0.44, 0.0], [0.34, 0.14], [0.1, 0.24], [-0.2, 0.18], [-0.44, 0.28]], 4), P.yellow, { lw: 1.5, texA: 0.3 });
    lines(c, [[[0.36, -0.16], [0.32, -0.3]], [[0.42, -0.14], [0.42, -0.3]]], OUT, 1.6);
    for (let i = 0; i < 5; i++) dot(c, -0.34 + i * 0.14, 0.17 - (i > 2 ? 0.04 : 0), 0.025, OUT);
  };
  GL.vulture = (c) => {
    gp(c, [[-0.4, 0.36], [-0.3, 0.1], [-0.08, -0.08], [0.1, -0.3], [0.26, -0.36], [0.32, -0.26], [0.24, -0.18], [0.2, 0.06], [0.04, 0.3], [-0.16, 0.38]], P.blue);
    dot(c, 0.22, -0.3, 0.03, OUT);
    ln(c, [[0.32, -0.28], [0.4, -0.24], [0.36, -0.18]], OUT, 1.8);
    ln(c, [[-0.02, 0.32], [-0.04, 0.48]], P.red, 2.2); ln(c, [[0.08, 0.28], [0.1, 0.48]], P.red, 2.2);
    lines(c, [[[-0.24, 0.16], [0.04, 0.2]], [[-0.3, 0.26], [0.0, 0.3]]], OUT, 1);
  };
  GL.arm = (c) => {
    paint(c, sp([[-0.46, 0.0], [-0.46, -0.1], [0.12, -0.08], [0.3, -0.14], [0.46, -0.08], [0.44, 0.02], [0.28, 0.02], [0.3, 0.1], [0.12, 0.08], [-0.46, 0.08]], 3), P.skin, { lw: 1.5, texA: 0.3 });
  };
  GL.leg = (c) => { paint(c, [[-0.06, -0.46], [0.06, -0.46], [0.07, 0.32], [0.38, 0.38], [0.38, 0.46], [-0.08, 0.46]], P.skin, { lw: 1.5, texA: 0.3 }); };
  GL.mouth = (c) => { paint(c, sp([[-0.42, 0.04], [0, -0.14], [0.42, 0.04], [0, 0.18]], 5), P.red, { lw: 1.5, texA: 0.3 }); };
  GL.house = (c) => { paint(c, [[-0.38, -0.2], [0.38, -0.2], [0.38, 0.22], [0.08, 0.22], [0.08, 0.12], [0.28, 0.12], [0.28, -0.1], [-0.28, -0.1], [-0.28, 0.12], [-0.08, 0.12], [-0.08, 0.22], [-0.38, 0.22]], P.yellow, { lw: 1.4, texA: 0.3 }); };
  GL.basket = (c) => { paint(c, G.ellipse(0, -0.06, 0.38, 0.3, 0, 18, 0, Math.PI), P.green, { lw: 1.5, texA: 0.3 }); lines(c, [[[-0.2, 0.06], [0.2, 0.06]], [[-0.12, 0.16], [0.14, 0.16]]], OUT, 1); ln(c, G.ellipse(0.34, -0.08, 0.08, 0.08, 0, 10, -1.5, 1.6), OUT, 1.6); };
  GL.stand = (c) => { paint(c, [[-0.2, -0.4], [0.2, -0.4], [0.08, 0.0], [0.24, 0.42], [-0.24, 0.42], [-0.08, 0.0]], P.red, { lw: 1.5, texA: 0.3 }); };
  GL.lion = (c) => {
    gp(c, [[-0.46, 0.2], [-0.4, -0.04], [-0.1, -0.08], [0.18, -0.12], [0.26, -0.3], [0.42, -0.26], [0.46, -0.1], [0.36, 0.06], [0.42, 0.22], [-0.2, 0.22]], P.yellow);
    gp(c, [[0.16, -0.12], [0.22, -0.32], [0.36, -0.34], [0.3, -0.08], [0.22, 0.04]], P.red);
    dot(c, 0.4, -0.22, 0.025, OUT); ln(c, [[-0.44, 0.0], [-0.5, -0.2], [-0.42, -0.26]], OUT, 1.4);
  };
  GL.placenta = (c) => { paint(c, circ(0, 0, 0.3, 20), P.red, { lw: 1.6, texA: 0.3 }); lines(c, [[[-0.24, -0.12], [0.24, -0.12]], [[-0.29, 0], [0.29, 0]], [[-0.24, 0.12], [0.24, 0.12]]], OUT, 1.3); };
  GL.cloth = (c) => { paint(c, [[-0.1, -0.44], [0.12, -0.44], [0.12, 0.36], [0.22, 0.46], [-0.06, 0.46], [-0.1, 0.36]], P.white, { lw: 1.4, texA: 0.3 }); ln(c, [[-0.1, -0.06], [0.12, -0.06]], P.red, 2); };
  GL.pool = (c) => { paint(c, [[-0.42, -0.16], [0.42, -0.16], [0.42, 0.16], [-0.42, 0.16]], P.blue, { lw: 1.5, texA: 0.3 }); for (let j = 0; j < 2; j++) { const z = []; for (let i = 0; i <= 10; i++) z.push([-0.36 + i * 0.072, -0.06 + j * 0.12 + (i % 2 ? -0.03 : 0.03)]); ln(c, z, OUT, 0.9); } };
  GL.hill = (c) => { paint(c, [[-0.42, 0.18], [0.0, -0.16], [0.42, 0.18]], P.yellow, { lw: 1.5, texA: 0.3 }); };
  GL.cobra = (c) => {
    paint(c, sp([[-0.4, 0.42], [0.1, 0.4], [0.28, 0.32], [0.12, 0.22], [-0.04, 0.12], [-0.06, -0.12], [0.02, -0.36], [0.16, -0.44], [0.28, -0.4], [0.24, -0.3], [0.12, -0.3], [0.1, -0.1], [0.14, 0.14], [0.36, 0.28], [0.36, 0.46], [-0.4, 0.48]], 3), P.green, { lw: 1.4, texA: 0.3 });
    dot(c, 0.2, -0.38, 0.025, OUT);
  };
  GL.hand = (c) => { paint(c, sp([[-0.42, -0.06], [0.2, -0.1], [0.42, -0.04], [0.44, 0.04], [0.16, 0.06], [0.24, 0.16], [0.14, 0.18], [-0.42, 0.1]], 3), P.skin, { lw: 1.4, texA: 0.3 }); };
  GL.bolt = (c) => { paint(c, [[-0.44, -0.07], [0.44, -0.07], [0.44, 0.07], [-0.44, 0.07]], P.green, { lw: 1.4, texA: 0.3 }); lines(c, [[[-0.2, -0.07], [-0.2, 0.07]], [[0.2, -0.07], [0.2, 0.07]]], OUT, 1.2); };
  GL.flax = (c) => { const z = []; for (let i = 0; i <= 8; i++) z.push([i % 2 ? 0.1 : -0.1, -0.44 + i * 0.11]); ln(c, z, P.red, 4); ln(c, z, OUT, 1); ln(c, [[0, -0.48], [0, -0.42]], OUT, 2); };
  GL.sun = (c) => { paint(c, circ(0, 0, 0.3, 22), P.red, { lw: 1.6, texA: 0.3 }); dot(c, 0, 0, 0.06, P.gold); };
  GL.djed = (c) => {
    paint(c, [[-0.1, 0.46], [0.1, 0.46], [0.1, -0.2], [-0.1, -0.2]], P.blue, { lw: 1.4, texA: 0.3 });
    for (let i = 0; i < 4; i++) paint(c, [[-0.24, -0.44 + i * 0.07], [0.24, -0.44 + i * 0.07], [0.24, -0.4 + i * 0.07], [-0.24, -0.4 + i * 0.07]], i % 2 ? P.green : P.blue, { lw: 1, texA: 0.2 });
  };
  GL.was = (c) => { ln(c, [[0.02, 0.48], [0.02, -0.32], [0.16, -0.42], [0.2, -0.34], [0.08, -0.3]], P.green, 4.4); ln(c, [[0.02, 0.48], [-0.06, 0.42], [0.02, 0.46], [0.1, 0.42]], P.green, 3); };
  GL.sedge = (c) => { for (const a of [-0.5, -0.2, 0.2, 0.5]) ln(c, G.quad([0, 0.46], [a * 0.3, 0.0], [a * 0.8, -0.36 + Math.abs(a) * 0.3], 5), P.green, 3); paint(c, [[-0.1, 0.36], [0.1, 0.36], [0.12, 0.48], [-0.12, 0.48]], P.red, { lw: 1.2, texA: 0.2 }); };
  GL.man = (c) => {
    paint(c, circ(0.04, -0.34, 0.1, 12), P.skin, { lw: 1.2, texA: 0.2 });
    paint(c, sp([[-0.12, -0.26], [0.12, -0.24], [0.14, 0.06], [-0.12, 0.06]], 3), P.skin, { lw: 1.2, texA: 0.2 });
    paint(c, [[-0.16, 0.04], [0.32, 0.04], [0.34, 0.2], [0.24, 0.46], [-0.2, 0.46], [-0.2, 0.2]], P.white, { lw: 1.2, texA: 0.2 });
    ln(c, [[0.1, -0.18], [0.3, -0.06], [0.36, -0.2]], P.skin, 3);
    paint(c, sp([[-0.06, -0.44], [0.14, -0.42], [0.12, -0.3], [-0.1, -0.24], [-0.14, -0.36]], 3), P.blueD, { lw: 1, texA: 0.2 });
  };
  GL.feather = (c) => { paint(c, sp([[0.02, 0.48], [-0.12, 0.0], [-0.1, -0.36], [0.06, -0.5], [0.2, -0.42], [0.1, -0.36], [0.12, 0.0], [0.06, 0.48]], 4), P.white, { lw: 1.4, texA: 0.3 }); ln(c, [[0.04, 0.46], [0.0, -0.3]], P.blue, 1.4); };
  GL.duck = (c) => {
    gp(c, [[-0.46, 0.04], [-0.24, -0.06], [0.06, -0.08], [0.2, -0.32], [0.36, -0.36], [0.44, -0.26], [0.32, -0.22], [0.3, 0.04], [0.14, 0.24], [-0.22, 0.24]], P.white);
    gp(c, [[-0.3, 0.0], [0.08, 0.0], [0.14, 0.12], [-0.2, 0.14]], P.blue);
    gp(c, [[0.18, -0.3], [0.36, -0.36], [0.32, -0.22], [0.2, -0.18]], P.green);
    ln(c, [[0.0, 0.22], [0.0, 0.42]], P.red, 2); ln(c, [[0.08, 0.2], [0.1, 0.42]], P.red, 2);
  };
  GL.neter = (c) => { paint(c, [[-0.08, 0.46], [0.08, 0.46], [0.06, -0.3], [0.2, -0.4], [0.26, -0.24], [0.1, -0.12], [0.1, 0.0], [-0.08, 0.0]], P.yellow, { lw: 1.4, texA: 0.3 }); lines(c, [[[-0.08, 0.2], [0.08, 0.2]], [[-0.08, 0.3], [0.08, 0.3]]], P.red, 2); };
  GL.nefer = (c) => { paint(c, sp([[-0.18, 0.2], [-0.2, -0.02], [0, -0.12], [0.2, -0.02], [0.18, 0.2], [0, 0.44]], 4), P.red, { lw: 1.4, texA: 0.3 }); paint(c, [[-0.05, -0.12], [0.05, -0.12], [0.04, -0.46], [-0.04, -0.46]], P.green, { lw: 1.2, texA: 0.2 }); lines(c, [[[-0.12, -0.3], [0.12, -0.3]]], OUT, 1.4); };
  GL.ka = (c) => { ln(c, [[-0.32, -0.46], [-0.3, 0.04], [0.3, 0.04], [0.32, -0.46]], P.skin, 5); ln(c, [[-0.32, -0.46], [-0.3, 0.04], [0.3, 0.04], [0.32, -0.46]], OUT, 1); ln(c, [[0, 0.04], [0, 0.46]], P.skin, 4); };
  GL.fish = (c) => {
    paint(c, sp([[-0.36, 0.0], [-0.1, -0.2], [0.24, -0.14], [0.4, 0.0], [0.24, 0.12], [-0.1, 0.16]], 5), P.blueL, { lw: 1.4, texA: 0.3 });
    paint(c, [[-0.34, 0.0], [-0.48, -0.16], [-0.46, 0.16]], P.red, { lw: 1.2, texA: 0.2 });
    paint(c, sp([[-0.14, -0.18], [0.0, -0.32], [0.18, -0.16]], 3, false).concat([[0.18, -0.15]]), P.red, { lw: 1.2, texA: 0.2 });
    dot(c, 0.28, -0.04, 0.03, OUT);
    lines(c, [[[0.14, -0.12], [0.18, 0.0], [0.14, 0.1]]], OUT, 1);
  };
  GL.pelbike = (c) => {
    // tiny pelican on a bicycle, painted like a determinative
    for (const wx of [-0.28, 0.26]) { paint(c, circ(wx, 0.32, 0.16, 16), P.gold, { lw: 1.4, texA: 0.2 }); ln(c, circ(wx, 0.32, 0.12, 14), P.red, 1.6, true); }
    ln(c, [[-0.28, 0.32], [0.0, 0.3], [0.2, 0.06], [-0.12, 0.08], [0.0, 0.3]], P.red, 2.2);
    gp(c, [[-0.34, -0.04], [-0.1, -0.16], [0.12, -0.1], [0.14, 0.04], [-0.08, 0.1], [-0.3, 0.06]], P.white);
    paint(c, tube(G.quad([0.08, -0.08], [0.16, -0.24], [0.1, -0.36], 6), 0.07), P.white, { lw: 1.1, texA: 0.2 });
    paint(c, [[0.1, -0.42], [0.46, -0.28], [0.42, -0.22], [0.12, -0.3]], P.yellow, { lw: 1.1, texA: 0.2 });
    paint(c, circ(0.1, -0.38, 0.06, 10), P.white, { lw: 1.1, texA: 0.2 });
    dot(c, 0.11, -0.39, 0.018, OUT);
  };
  const GLYPHS = ['reed', 'owl', 'water', 'eye', 'ankh', 'loaf', 'chick', 'viper', 'vulture', 'arm', 'leg', 'mouth', 'house', 'basket', 'stand', 'lion', 'placenta', 'cloth', 'pool', 'hill', 'cobra', 'hand', 'bolt', 'flax', 'sun', 'djed', 'was', 'sedge', 'man', 'feather', 'duck', 'neter', 'nefer', 'ka'];
  const FLAT = new Set(['water', 'loaf', 'mouth', 'pool', 'hill', 'bolt', 'arm', 'house', 'basket', 'viper', 'hand', 'fish']);
  function glyph(ctx, name, cx, cy, s, flip = false) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(flip ? -s : s, s);
    const k0 = R.k;
    R.k = s;
    GL[name](ctx);
    R.k = k0;
    ctx.restore();
  }
  // a quadrat: one tall glyph, or two flat ones stacked
  function quadrat(ctx, r, cx, cy, s) {
    const a = GLYPHS[Math.floor(r() * GLYPHS.length)];
    if (FLAT.has(a) && r() < 0.75) {
      let b = GLYPHS[Math.floor(r() * GLYPHS.length)];
      if (!FLAT.has(b)) b = 'loaf';
      glyph(ctx, a, cx, cy - s * 0.22, s * 0.62);
      glyph(ctx, b, cx, cy + s * 0.22, s * 0.62);
    } else glyph(ctx, a, cx, cy, s * 0.92);
  }

  // ============================================================ FIGURES ===
  // ---- Anubis kneeling (drawn facing right, flipped by the caller) -------
  function drawAnubis(ctx, st) {
    const blk = '#25211d', blk2 = '#1a1714';
    // back leg (knee on the ground), hidden mostly
    paint(ctx, tube([[-8, -150], [-20, -26]], 54), blk2, { seed: 11 });
    paint(ctx, sp([[-20, -38], [-150, -32], [-176, -40], [-190, -4], [-180, 0], [-20, 0]], 3), blk2, { seed: 12 });
    // back arm (behind body)
    drawArm(ctx, st.armB, blk2, true);
    // front leg: thigh forward, shin vertical, foot forward
    paint(ctx, tube([[0, -150], [118, -160]], 66), blk, { seed: 13 });
    paint(ctx, tube([[120, -162], [126, -16]], 38), blk, { seed: 14 });
    paint(ctx, sp([[106, -26], [140, -28], [186, -8], [188, 0], [104, 0]], 3), blk, { seed: 15 });
    lines(ctx, [[[150, -4], [150, 0]], [[164, -4], [164, 0]], [[176, -4], [176, 0]]], '#4a4038', 1.2);
    // torso (composite: frontal shoulders)
    const torso = sp([[-36, -206], [30, -208], [40, -252], [50, -292], [62, -326], [52, -340], [10, -346], [-44, -342], [-72, -328], [-62, -296], [-46, -252]], 4);
    paint(ctx, torso, blk, { seed: 16 });
    // kilt with pleats + belt
    const kilt = sp([[-50, -214], [38, -216], [62, -180], [116, -194], [124, -160], [64, -128], [-40, -118], [-60, -160]], 4);
    paint(ctx, kilt, P.white, { seed: 17 });
    ctx.save(); C.path(ctx, kilt, true); ctx.clip();
    const pl = []; for (let i = 0; i < 12; i++) pl.push([[-40 + i * 8, -212], [-30 + i * 14, -120]]);
    lines(ctx, pl, 'rgba(90,70,40,0.55)', 1);
    ctx.restore();
    paint(ctx, [[-52, -222], [40, -224], [42, -206], [-52, -204]], P.gold, { seed: 18 });
    for (let i = 0; i < 6; i++) paint(ctx, [[-44 + i * 14, -220], [-36 + i * 14, -220], [-36 + i * 14, -208], [-44 + i * 14, -208]], i % 2 ? P.blue : P.red, { lw: 0.8, texA: 0.2 });
    // broad collar
    collar(ctx, [-6, -344], 66, -0.15, Math.PI + 0.2);
    // head: neck, wig, jackal head
    ctx.save();
    ctx.translate(0, -352);
    ctx.rotate(st.headTilt || 0);
    paint(ctx, [[-22, 8], [16, 6], [20, -28], [-18, -30]], blk, { seed: 19 });
    // tripartite wig: back mass + front lappet
    const wig = sp([[-22, -56], [-48, -40], [-62, 24], [-36, 30], [-22, -8]], 3);
    paint(ctx, wig, P.blue, { seed: 20 });
    ctx.save(); C.path(ctx, wig, true); ctx.clip(); const ws = []; for (let i = 0; i < 9; i++) ws.push([[-70, -46 + i * 9], [-10, -46 + i * 9]]); lines(ctx, ws, OUT, 1.4); ctx.restore();
    // ears
    paint(ctx, sp([[-24, -52], [-20, -112], [-6, -112], [6, -54]], 3), blk2, { seed: 21 });
    paint(ctx, sp([[-12, -58], [-6, -102], [2, -60]], 3), P.gold, { lw: 1.2, seed: 22 });
    // head with long snout
    const head = sp([[-30, -16], [-34, -40], [-18, -58], [8, -60], [36, -50], [90, -32], [98, -22], [88, -12], [44, -8], [12, 2], [-16, 4]], 4);
    paint(ctx, head, blk, { seed: 23 });
    lines(ctx, [G.quad([46, -14], [70, -18], [90, -16], 6)], '#5a4c40', 1.4);
    dot(ctx, 96, -24, 3.2, '#0e0b09');
    // eye: gold-rimmed almond
    paint(ctx, sp([[16, -40], [26, -46], [38, -42], [26, -36]], 3), P.white, { lw: 1.6, tex: false });
    dot(ctx, 27, -41, 3.2, OUT);
    ln(ctx, [[14, -40], [26, -48], [40, -43], [48, -40]], P.gold, 2);
    // front lappet of the wig
    const lap = sp([[-14, -50], [10, -44], [18, 40], [-2, 44]], 3);
    paint(ctx, lap, P.blue, { seed: 24 });
    ctx.save(); C.path(ctx, lap, true); ctx.clip(); const ls = []; for (let i = 0; i < 11; i++) ls.push([[-20, -42 + i * 9], [30, -40 + i * 9]]); lines(ctx, ls, OUT, 1.4); ctx.restore();
    ctx.restore();
    // front arm
    drawArm(ctx, st.armF, blk, false);
  }
  function collar(ctx, c, r, a0, a1) {
    const cols = [P.blue, P.red, P.green, P.gold, P.blue];
    for (let i = cols.length - 1; i >= 0; i--) {
      const rr = r - i * 10;
      const pts = G.ellipse(c[0], c[1], rr, rr * 0.9, 0, 24, a0, a1).concat(G.ellipse(c[0], c[1], 14, 12, 0, 10, a1, a0));
      paint(ctx, pts, cols[i], { lw: 1.4, texA: 0.35, seed: 30 + i });
    }
    // drop beads
    for (let i = 0; i <= 12; i++) {
      const a = a0 + ((a1 - a0) * i) / 12;
      const p = [c[0] + Math.cos(a) * (r + 5), c[1] + Math.sin(a) * (r + 5) * 0.9];
      paint(ctx, G.ellipse(p[0], p[1], 4, 6, a - Math.PI / 2, 8), i % 2 ? P.red : P.blue, { lw: 1, tex: false });
    }
  }
  // arm = { sh, el, hd, open (0 fist..1 open palm), up (palm up), skin }
  function drawArm(ctx, a, col, back) {
    if (!a) return;
    paint(ctx, tube([a.sh, a.el], 34), col, { seed: back ? 40 : 41 });
    paint(ctx, tube([a.el, a.hd], 26), col, { seed: back ? 42 : 43 });
    // gold armlet + bracelet
    const am = M.mix2(a.sh, a.el, 0.55), br = M.mix2(a.el, a.hd, 0.82);
    const ang1 = Math.atan2(a.el[1] - a.sh[1], a.el[0] - a.sh[0]), ang2 = Math.atan2(a.hd[1] - a.el[1], a.hd[0] - a.el[0]);
    paint(ctx, G.transform([[-5, -18], [5, -18], [5, 18], [-5, 18]], am[0], am[1], 1, ang1), P.gold, { lw: 1.4, tex: false });
    paint(ctx, G.transform([[-4, -14], [4, -14], [4, 14], [-4, 14]], br[0], br[1], 1, ang2), P.gold, { lw: 1.4, tex: false });
    // hand: long flat Egyptian hand with the thumb apart
    const hand = G.transform([[-4, -11], [22, -10], [44, -6], [46, 2], [24, 9], [-4, 11]], a.hd[0], a.hd[1], 1, a.ha != null ? a.ha : ang2);
    paint(ctx, hand, col, { seed: back ? 44 : 45 });
    const th = G.transform([[4, a.thumb || -10], [18, (a.thumb || -10) - 8], [22, (a.thumb || -10) - 4], [10, (a.thumb || -10) + 2]], a.hd[0], a.hd[1], 1, a.ha != null ? a.ha : ang2);
    paint(ctx, th, col, { seed: 46, lw: 1.8 });
    lines(ctx, [G.transform([[22, -3], [44, -2]], a.hd[0], a.hd[1], 1, a.ha != null ? a.ha : ang2), G.transform([[22, 3], [42, 4]], a.hd[0], a.hd[1], 1, a.ha != null ? a.ha : ang2)], '#4a4038', 1);
  }

  // ---- Thoth, ibis-headed scribe, standing (facing right; flipped by caller)
  function drawThoth(ctx, st) {
    const sk = P.skin;
    // back leg, front leg (striding)
    paint(ctx, sp([[-30, -250], [-6, -250], [-18, -60], [-22, -14], [-38, -14], [-34, -60]], 3), '#8a4124', { seed: 51 });
    paint(ctx, sp([[-40, -16], [-20, -18], [14, -6], [14, 0], [-42, 0]], 3), '#8a4124', { seed: 52 });
    paint(ctx, sp([[2, -250], [28, -250], [44, -60], [46, -14], [30, -14], [24, -60]], 3), sk, { seed: 53 });
    paint(ctx, sp([[26, -16], [48, -18], [80, -6], [80, 0], [24, 0]], 3), sk, { seed: 54 });
    // back arm with palette
    drawArmT(ctx, st.armB, '#8a4124');
    // torso
    paint(ctx, sp([[-30, -260], [28, -262], [36, -320], [50, -372], [40, -392], [-10, -396], [-52, -390], [-54, -360], [-40, -310]], 4), sk, { seed: 55 });
    // kilt (shendyt) with apron
    const kilt = [[-36, -266], [32, -268], [54, -196], [22, -168], [-38, -176], [-44, -220]];
    paint(ctx, kilt, P.white, { seed: 56 });
    ctx.save(); C.path(ctx, kilt, true); ctx.clip(); const pl = []; for (let i = 0; i < 10; i++) pl.push([[-30 + i * 9, -264], [-36 + i * 10, -170]]); lines(ctx, pl, 'rgba(90,70,40,0.5)', 1); ctx.restore();
    paint(ctx, [[4, -262], [26, -262], [34, -186], [12, -180]], P.gold, { seed: 57 });
    for (let i = 0; i < 4; i++) ln(ctx, [[8 + i * 0.5, -246 + i * 18], [28 + i * 1.5, -246 + i * 18]], P.red, 2.4);
    paint(ctx, [[-38, -274], [34, -276], [36, -262], [-38, -260]], P.red, { seed: 58 });
    collar(ctx, [-6, -394], 60, -0.15, Math.PI + 0.2);
    // papyrus sheet held up in front (the ✓ is painted on it in screen space)
    paint(ctx, [[56, -342], [108, -346], [110, -262], [58, -258]], '#efe3c2', { lw: 2.2, seed: 69 });
    lines(ctx, [[[60, -336], [104, -340]], [[62, -268], [106, -272]]], P.red, 1.4);
    // ibis head: black head & neck, long curved bill, blue wig
    ctx.save();
    ctx.translate(-4, -402);
    ctx.rotate(st.headTilt || 0);
    const wig = sp([[-16, -42], [-44, -26], [-56, 40], [-30, 44], [-16, 0]], 3);
    paint(ctx, wig, P.blue, { seed: 59 });
    ctx.save(); C.path(ctx, wig, true); ctx.clip(); const ws = []; for (let i = 0; i < 10; i++) ws.push([[-64, -34 + i * 9], [-8, -34 + i * 9]]); lines(ctx, ws, OUT, 1.4); ctx.restore();
    paint(ctx, [[-14, 6], [14, 6], [12, -26], [-12, -26]], '#26221e', { seed: 60 });
    const head = sp([[-20, -26], [-16, -52], [6, -60], [24, -50], [28, -34], [14, -22], [-6, -18]], 4);
    paint(ctx, head, '#26221e', { seed: 61 });
    const bill = sp([[22, -46], [60, -38], [100, -20], [130, 8], [134, 16], [126, 14], [96, -8], [58, -26], [20, -32]], 4);
    paint(ctx, bill, '#26221e', { seed: 62 });
    lines(ctx, [G.quad([24, -38], [80, -26], [128, 12], 8)], '#5a5048', 1.2);
    paint(ctx, sp([[2, -46], [10, -50], [18, -46], [10, -42]], 3), P.white, { lw: 1.4, tex: false });
    dot(ctx, 10, -46, 2.6, OUT);
    ln(ctx, [[0, -46], [10, -52], [22, -47], [30, -44]], P.gold, 1.8);
    const lap = sp([[-8, -36], [10, -32], [16, 46], [-2, 50]], 3);
    paint(ctx, lap, P.blue, { seed: 63 });
    ctx.save(); C.path(ctx, lap, true); ctx.clip(); const ls = []; for (let i = 0; i < 11; i++) ls.push([[-12, -30 + i * 8.5], [24, -28 + i * 8.5]]); lines(ctx, ls, OUT, 1.4); ctx.restore();
    // lunar disc + crescent crown
    paint(ctx, G.ellipse(-6, -76, 22, 14, 0, 16, 0, Math.PI).concat(G.ellipse(-6, -76, 16, 8, 0, 12, Math.PI, 0)), P.gold, { lw: 1.6 });
    paint(ctx, circ(-6, -92, 15, 20), P.yellowL, { lw: 1.6 });
    ctx.restore();
    // front arm with the reed pen
    drawArmT(ctx, st.armF, sk, true);
  }
  function drawArmT(ctx, a, col, pen) {
    paint(ctx, tube([a.sh, a.el], 30), col, { seed: pen ? 64 : 65 });
    paint(ctx, tube([a.el, a.hd], 24), col, { seed: pen ? 66 : 67 });
    const ang = Math.atan2(a.hd[1] - a.el[1], a.hd[0] - a.el[0]);
    paint(ctx, G.transform([[-4, -10], [16, -10], [30, -4], [30, 4], [16, 9], [-4, 10]], a.hd[0], a.hd[1], 1, ang), col, { seed: 68 });
    paint(ctx, G.transform([[-4, -12], [4, -12], [4, 12], [-4, 12]], M.mix2(a.el, a.hd, 0.8)[0], M.mix2(a.el, a.hd, 0.8)[1], 1, ang), P.gold, { lw: 1.2, tex: false });
    if (pen) {
      // reed pen
      const pa = a.penA != null ? a.penA : -0.9;
      const p0 = [a.hd[0] + 14, a.hd[1] - 2];
      ln(ctx, [p0, [p0[0] + Math.cos(pa) * 30, p0[1] + Math.sin(pa) * 30]], '#3a2a18', 4);
      ln(ctx, [p0, [p0[0] + Math.cos(pa) * 30, p0[1] + Math.sin(pa) * 30]], '#c9a060', 2);
      a.penTip = [p0[0] + Math.cos(pa) * 52, p0[1] + Math.sin(pa) * 52];
    }
  }

  // ---- Ammit: crocodile head, lion forebody, hippo hindquarters (faces right)
  function drawAmmit(ctx, st) {
    const jaw = st.jaw || 0;
    // hippo hindquarters (seated)
    paint(ctx, sp([[-120, -10], [-140, -70], [-120, -130], [-70, -150], [-20, -140], [-10, -60], [-30, -6]], 4), '#b07a52', { seed: 71 });
    lines(ctx, [G.quad([-120, -100], [-90, -120], [-50, -122], 6), G.quad([-126, -60], [-96, -70], [-60, -66], 6)], 'rgba(60,30,15,0.6)', 1.4);
    paint(ctx, sp([[-130, -6], [-80, -10], [-40, -4], [-40, 0], [-134, 0]], 3), '#9a6440', { seed: 72 });
    // lion forebody + legs
    paint(ctx, tube([[30, -110], [40, -10]], 30), P.yellow, { seed: 73 });
    paint(ctx, sp([[20, -14], [50, -16], [70, -6], [70, 0], [18, 0]], 3), P.yellow, { seed: 74 });
    paint(ctx, sp([[-40, -140], [10, -170], [50, -170], [66, -130], [52, -80], [10, -70], [-30, -90]], 4), P.yellow, { seed: 75 });
    paint(ctx, tube([[46, -120], [64, -10]], 30), P.yellowL, { seed: 76 });
    paint(ctx, sp([[54, -14], [84, -16], [104, -6], [104, 0], [52, 0]], 3), P.yellowL, { seed: 77 });
    lines(ctx, [[[90, -4], [90, 0]], [[98, -4], [98, 0]]], OUT, 1);
    // mane (red ochre / yellow bands)
    const mane = sp([[0, -176], [40, -200], [76, -186], [80, -130], [56, -110], [20, -120], [-10, -150]], 4);
    paint(ctx, mane, P.red, { seed: 78 });
    ctx.save(); C.path(ctx, mane, true); ctx.clip(); const ml = []; for (let i = 0; i < 9; i++) ml.push(G.quad([-10 + i * 10, -200], [0 + i * 10, -160], [-6 + i * 10, -110], 5)); lines(ctx, ml, P.yellowL, 3); lines(ctx, ml, OUT, 0.8); ctx.restore();
    // crocodile head with hinged jaw (pivot near the ear)
    ctx.save();
    ctx.translate(60, -176);
    ctx.rotate(st.headTilt || 0);
    const pivot = [10, 6];
    // lower jaw
    ctx.save();
    ctx.translate(pivot[0], pivot[1]); ctx.rotate(jaw * 0.62); ctx.translate(-pivot[0], -pivot[1]);
    const lj = sp([[0, 4], [40, 10], [110, 16], [122, 20], [112, 28], [40, 28], [4, 20]], 3);
    paint(ctx, lj, P.green, { seed: 79 });
    if (jaw > 0.05) { const tt = []; for (let i = 0; i < 9; i++) tt.push([30 + i * 10, 11 + i * 0.6], [35 + i * 10, 4 + i * 0.6]); tt.push([122, 18]); paint(ctx, [[28, 12]].concat(tt), P.white, { lw: 1.2, tex: false }); }
    ctx.restore();
    if (jaw > 0.05) paint(ctx, sp([[20, 4], [80, 8], [118, 12], [80, 20 + jaw * 30], [20, 16 + jaw * 10]], 3), '#8a2a1c', { lw: 1, tex: false });
    // upper jaw + skull
    const up = sp([[-30, -10], [-20, -34], [16, -40], [40, -30], [118, -8], [128, 6], [118, 12], [40, 8], [0, 10], [-26, 8]], 4);
    paint(ctx, up, P.green, { seed: 80 });
    const tt2 = []; for (let i = 0; i < 9; i++) tt2.push([34 + i * 10, 8 + i * 0.4], [39 + i * 10, 15 + i * 0.4]);
    if (jaw > 0.05) paint(ctx, [[30, 8]].concat(tt2, [[124, 10]]), P.white, { lw: 1.2, tex: false });
    lines(ctx, [G.quad([-10, -26], [30, -32], [60, -22], 6), [[60, -16], [70, -14]], [[80, -10], [90, -8]]], '#244c34', 1.4);
    // eye: sad or hungry
    paint(ctx, sp([[6, -30], [14, -38], [24, -32], [14, -26]], 3), P.yellowL, { lw: 1.5, tex: false });
    dot(ctx, 15, -32, 3, OUT);
    if (st.sad > 0.05) ln(ctx, [[4, -38 + st.sad * 4], [24, -40 - st.sad * 2]], OUT, 2.4);
    // striped wig
    const wig = sp([[-34, -30], [-20, -44], [0, -40], [-4, 30], [-26, 34], [-42, 0]], 3);
    paint(ctx, wig, P.blue, { seed: 81 });
    ctx.save(); C.path(ctx, wig, true); ctx.clip(); const ws = []; for (let i = 0; i < 9; i++) ws.push([[-50, -36 + i * 8], [6, -36 + i * 8]]); lines(ctx, ws, P.yellow, 3); lines(ctx, ws, OUT, 0.8); ctx.restore();
    ctx.restore();
  }

  // ---- Osiris enthroned in a kiosk (faces left in world; drawn facing right, flipped)
  function drawOsiris(ctx) {
    // kiosk
    paint(ctx, [[-170, 0], [190, 0], [190, -20], [-170, -20]], P.yellow, { seed: 91 });
    for (const x of [-160, 170]) { paint(ctx, [[x - 10, -20], [x + 10, -20], [x + 10, -520], [x - 10, -520]], P.green, { seed: 92 }); for (let i = 0; i < 8; i++) ln(ctx, [[x - 10, -60 - i * 56], [x + 10, -60 - i * 56]], P.red, 3); }
    paint(ctx, [[-176, -520], [196, -520], [196, -560], [-176, -560]], P.blue, { seed: 93 });
    // uraeus frieze on the kiosk roof
    for (let i = 0; i < 12; i++) {
      const x = -160 + i * 30;
      paint(ctx, sp([[x, -560], [x + 8, -560], [x + 9, -578], [x + 14, -590], [x + 6, -598], [x, -588], [x + 2, -572]], 3), P.gold, { lw: 1.2 });
      dot(ctx, x + 11, -592, 3, P.red);
    }
    // throne
    paint(ctx, [[-90, -20], [40, -20], [40, -200], [-90, -200]], P.white, { seed: 94 });
    ctx.save(); C.path(ctx, [[-90, -20], [40, -20], [40, -200], [-90, -200]], true); ctx.clip();
    for (let y = -190; y < -20; y += 16) for (let x = -86; x < 40; x += 16) paint(ctx, [[x, y], [x + 12, y], [x + 12, y + 12], [x, y + 12]], (Math.floor(x / 16) + Math.floor(y / 16)) % 2 ? P.blue : P.red, { lw: 1, texA: 0.3 });
    ctx.restore();
    paint(ctx, [[-90, -200], [-60, -200], [-60, -330], [-90, -330]], P.white, { seed: 95 });
    // Osiris: mummiform, white shroud, green skin, atef crown
    const body = sp([[-60, -40], [60, -40], [70, -150], [60, -220], [30, -250], [20, -360], [-50, -370], [-60, -260], [-56, -150]], 4);
    paint(ctx, body, P.white, { seed: 96 });
    paint(ctx, sp([[-40, -30], [70, -40], [96, -26], [96, -8], [-40, -10]], 3), P.white, { seed: 97 });
    paint(ctx, circ(10, -360, 46, 20), P.green, { lw: 2 });
    collar(ctx, [6, -352], 58, -0.15, Math.PI + 0.2);
    // crook + flail crossed at the chest
    ln(ctx, [[-20, -260], [40, -330], [56, -350], [50, -362], [40, -358]], P.blue, 7); ln(ctx, [[-20, -260], [40, -330], [56, -350], [50, -362], [40, -358]], OUT, 1.2);
    ln(ctx, [[-30, -320], [36, -270]], P.gold, 6); for (let i = 0; i < 3; i++) ln(ctx, [[-30, -320], [-50 + i * 6, -300 + i * 8]], P.red, 3);
    paint(ctx, sp([[30, -290], [44, -296], [52, -280], [44, -270]], 3), P.green, { lw: 1.6 });
    // head
    paint(ctx, sp([[-20, -400], [10, -420], [36, -412], [46, -400], [56, -386], [46, -380], [44, -366], [20, -356], [-10, -364], [-24, -384]], 4), P.green, { seed: 98 });
    paint(ctx, [[38, -366], [44, -366], [48, -330], [40, -326]], P.blueD, { lw: 1.6 });
    paint(ctx, sp([[22, -398], [30, -402], [38, -398], [30, -394]], 3), P.white, { lw: 1.4, tex: false });
    dot(ctx, 30, -398, 2.4, OUT);
    ln(ctx, [[18, -398], [30, -404], [42, -399], [48, -398]], OUT, 1.8);
    // atef crown
    paint(ctx, sp([[-20, -410], [36, -412], [26, -470], [8, -500], [-8, -470]], 3), P.white, { seed: 99 });
    dot(ctx, 8, -500, 7, P.gold);
    for (const s of [-1, 1]) paint(ctx, sp([[8 + s * 24, -414], [8 + s * 34, -450], [8 + s * 30, -492], [8 + s * 20, -470], [8 + s * 18, -430]], 3), P.white, { seed: 100 });
    lines(ctx, [[[-6, -440], [24, -440]], [[-2, -460], [20, -460]]], P.blue, 1.6);
    paint(ctx, sp([[-30, -410], [50, -410], [58, -404], [-38, -404]], 2), P.gold, { lw: 1.4 });
  }

  // ---- offering table piled with food ------------------------------------
  function drawOfferings(ctx) {
    paint(ctx, [[-10, 0], [10, 0], [8, -130], [-8, -130]], P.yellow, { seed: 111 });
    paint(ctx, [[-30, 0], [30, 0], [16, -14], [-16, -14]], P.yellow, { seed: 112 });
    paint(ctx, [[-110, -130], [110, -130], [110, -142], [-110, -142]], P.red, { seed: 113 });
    // loaves, ribs of beef, a trussed duck, lettuces, lotus, jars
    paint(ctx, G.ellipse(-70, -150, 30, 12, 0, 16), P.yellowL, { seed: 114 });
    paint(ctx, G.ellipse(-20, -152, 34, 12, 0, 16), P.yellow, { seed: 115 });
    for (let i = 0; i < 3; i++) dot(ctx, -30 + i * 10, -152, 2, P.red);
    paint(ctx, sp([[20, -142], [80, -150], [96, -166], [70, -170], [24, -160]], 3), P.redL, { seed: 116 });
    lines(ctx, [[[40, -146], [48, -164]], [[54, -148], [62, -166]], [[68, -150], [76, -166]]], P.white, 2);
    paint(ctx, sp([[-80, -168], [-40, -186], [0, -176], [10, -190], [24, -186], [10, -170], [-20, -158], [-70, -160]], 3), P.white, { seed: 117 });
    paint(ctx, sp([[-60, -176], [-20, -182], [-10, -172], [-50, -166]], 3), P.blue, { seed: 118 });
    for (let i = 0; i < 3; i++) paint(ctx, sp([[-90 + i * 50, -186], [-80 + i * 50, -230], [-66 + i * 50, -236], [-70 + i * 50, -190]], 3), P.green, { seed: 119 + i });
    for (let i = 0; i < 3; i++) {
      const bx = -50 + i * 42;
      ln(ctx, [[bx, -190], [bx + (i - 1) * 16, -270]], P.green, 3);
      paint(ctx, sp([[bx + (i - 1) * 16 - 14, -270], [bx + (i - 1) * 16 - 10, -296], [bx + (i - 1) * 16, -310], [bx + (i - 1) * 16 + 10, -296], [bx + (i - 1) * 16 + 14, -270], [bx + (i - 1) * 16, -262]], 3), i === 1 ? P.blue : P.white, { seed: 122 + i });
    }
    // tall jars on stands beside
    for (const jx of [-150, 150]) {
      paint(ctx, [[jx - 14, 0], [jx + 14, 0], [jx + 8, -60], [jx - 8, -60]], P.red, { seed: 125 });
      paint(ctx, sp([[jx - 6, -60], [jx - 22, -90], [jx - 18, -140], [jx, -156], [jx + 18, -140], [jx + 22, -90], [jx + 6, -60]], 3), P.yellowL, { seed: 126 });
      paint(ctx, G.ellipse(jx, -160, 14, 6, 0, 12), P.blue, { seed: 127 });
      ln(ctx, G.quad([jx, -162], [jx + 30, -210], [jx + 10, -240], 8), P.green, 3);
      paint(ctx, sp([[jx + 0, -240], [jx + 8, -270], [jx + 16, -280], [jx + 24, -266], [jx + 20, -240], [jx + 10, -236]], 3), P.white, { seed: 128 });
    }
  }

  // ============================================================ STRIP =====
  // static painted wall in world coords; strip x = world x + OX
  const OX = 420, SW = 4200;
  let wall = null, wear = null;
  function blockBorder(x, y0, h, w, seed) {
    const cols = [P.blue, P.red, P.green, P.yellow, P.red, P.blue, P.green, P.red];
    paint(x, [[0, y0], [w, y0], [w, y0 + h], [0, y0 + h]], P.white, { lw: 2 });
    for (let i = 0, xx = 2; xx < w; i++, xx += 24) paint(x, [[xx + 3, y0 + 4], [xx + 21, y0 + 4], [xx + 21, y0 + h - 4], [xx + 3, y0 + h - 4]], cols[i % cols.length], { lw: 1.2, seed: seed + i });
  }
  function buildWall() {
    const c = C.make(SW, H), x = c.getContext('2d');
    makePatterns(x);
    R.k = 1;
    // plaster: low-res tonal field + grain
    const lw = Math.ceil(SW / 6), lh = Math.ceil(H / 6);
    const lo = texCanvas(lw, lh, (i, j, o) => {
      const n = PEL.fbm(i / 30, j / 30, 4, 21), n2 = PEL.fbm(i / 7, j / 7, 2, 22);
      const v = (n - 0.5) * 34 + (n2 - 0.5) * 10;
      o[0] = 232 + v; o[1] = 216 + v * 0.95; o[2] = 180 + v * 0.8;
    });
    x.imageSmoothingQuality = 'high';
    x.drawImage(lo, 0, 0, SW, H);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = PAT.grain; x.fillRect(0, 0, SW, H);
    x.globalCompositeOperation = 'source-over';
    const r = PEL.rng(5);
    // faint red-ochre squared grid left by the draughtsman
    x.strokeStyle = 'rgba(170,70,40,0.10)'; x.lineWidth = 1;
    for (let gx = 0; gx < SW; gx += 46) { x.beginPath(); x.moveTo(gx, 100); x.lineTo(gx, GROUND); x.stroke(); }
    for (let gy = 104; gy < GROUND; gy += 46) { x.beginPath(); x.moveTo(0, gy); x.lineTo(SW, gy); x.stroke(); }

    // ---- top frieze: khekher ornaments -----
    paint(x, [[0, 0], [SW, 0], [SW, 66], [0, 66]], P.white, { lw: 0, line: false });
    const kc = [P.green, P.red, P.blue];
    for (let i = 0, xx = 6; xx < SW; i++, xx += 30) {
      const cx = xx + 12, col = kc[i % 3];
      const kh = sp([[cx - 7, 64], [cx - 6, 34], [cx - 11, 22], [cx - 9, 10], [cx, -2], [cx + 9, 10], [cx + 11, 22], [cx + 6, 34], [cx + 7, 64]], 3, true);
      paint(x, kh, col, { lw: 1.6, seed: i });
      paint(x, [[cx - 7, 36], [cx + 7, 36], [cx + 7, 44], [cx - 7, 44]], P.yellow, { lw: 1.2, tex: false });
      dot(x, cx, 20, 3.4, P.yellow); ln(x, circ(cx, 20, 3.4, 10), OUT, 1, true);
      ln(x, [[cx, 48], [cx, 62]], OUT, 1);
    }
    blockBorder(x, 66, 24, SW, 10);
    ln(x, [[0, 92], [SW, 92]], P.blue, 5);
    ln(x, [[0, 95], [SW, 95]], OUT, 1.5);
    // ---- ground line + dado -----
    paint(x, [[0, GROUND], [SW, GROUND], [SW, GROUND + 8], [0, GROUND + 8]], P.black, { lw: 1 });
    blockBorder(x, GROUND + 8, 24, SW, 20);
    paint(x, [[0, GROUND + 32], [SW, GROUND + 32], [SW, GROUND + 40], [0, GROUND + 40]], P.red, { lw: 1 });
    // horizontal band of text (blue glyphs on white)
    paint(x, [[0, GROUND + 40], [SW, GROUND + 40], [SW, GROUND + 112], [0, GROUND + 112]], P.white, { lw: 1.6 });
    const rr = PEL.rng(77);
    for (let gx = 30; gx < SW; gx += 58) quadrat(x, rr, gx, GROUND + 76, 52);
    paint(x, [[0, GROUND + 112], [SW, GROUND + 112], [SW, GROUND + 120], [0, GROUND + 120]], P.yellow, { lw: 1 });
    paint(x, [[0, GROUND + 120], [SW, GROUND + 120], [SW, GROUND + 126], [0, GROUND + 126]], P.black, { lw: 0, line: false });
    // painted granite dado
    paint(x, [[0, GROUND + 126], [SW, GROUND + 126], [SW, H], [0, H]], P.pink, { lw: 0, line: false, texA: 0.8 });
    for (let i = 0; i < SW * 1.6; i++) {
      const px = r() * SW, py = GROUND + 128 + r() * (H - GROUND - 128);
      dot(x, px, py, 0.8 + r() * 2.2, r() < 0.6 ? 'rgba(40,25,20,0.7)' : 'rgba(250,240,230,0.7)');
    }

    // ---- columns of hieroglyphs across the top ----
    const colW = 58, y0 = 104, rows = 3;
    for (let cx = 0, i = 0; cx < SW; cx += colW, i++) {
      ln(x, [[cx, y0 - 4], [cx, y0 + rows * 52 + 6]], P.blueD, 2);
      for (let j = 0; j < rows; j++) quadrat(x, rr, cx + colW / 2, y0 + 26 + j * 52, 48);
    }
    ln(x, [[0, y0 + rows * 52 + 8], [SW, y0 + rows * 52 + 8]], P.blueD, 2.4);
    // the deceased's cartouche above the pelican's stop: [pelican-on-bike][fish][loaf]
    const cartX = OX + 770;
    paint(x, sp([[cartX - 32, 280], [cartX - 26, 274], [cartX + 26, 274], [cartX + 32, 280], [cartX + 32, 392], [cartX + 26, 398], [cartX - 26, 398], [cartX - 32, 392]], 2), P.yellowL, { lw: 3 });
    paint(x, [[cartX - 36, 402], [cartX + 36, 402], [cartX + 36, 410], [cartX - 36, 410]], P.yellow, { lw: 2 });
    glyph(x, 'pelbike', cartX, 306, 52);
    glyph(x, 'fish', cartX, 350, 46);
    glyph(x, 'loaf', cartX, 382, 34);
    // caption columns: "true of voice" etc. next to the cartouche
    for (let k = 0; k < 2; k++) {
      const cx2 = cartX - 70 - k * 54;
      ln(x, [[cx2 - 27, 272], [cx2 - 27, 470]], P.blueD, 1.6);
      for (let j = 0; j < 4; j++) quadrat(x, rr, cx2, 296 + j * 48, 42);
    }
    // names of the gods (small captions)
    for (const [wx, n] of [[1290, 2], [1640, 1], [1800, 3]]) {
      const cx2 = OX + wx;
      ln(x, [[cx2 - 22, 272], [cx2 - 22, 272 + n * 42]], P.blueD, 1.4); ln(x, [[cx2 + 22, 272], [cx2 + 22, 272 + n * 42]], P.blueD, 1.4);
      for (let j = 0; j < n; j++) quadrat(x, rr, cx2, 292 + j * 42, 38);
    }

    // ---- static furniture: offerings, Osiris -----
    x.save(); x.translate(OX + 150, GROUND); drawOfferings(x); x.restore();
    x.save(); x.translate(OX + 2900, GROUND); x.scale(-1, 1); drawOsiris(x); x.restore();
    // four sons of Horus on a lotus before Osiris
    x.save(); x.translate(OX + 2560, GROUND);
    ln(x, G.quad([0, 0], [10, -160], [0, -300], 8), P.green, 6);
    paint(x, sp([[-70, -300], [-40, -330], [0, -312], [40, -330], [70, -300], [0, -290]], 3), P.blueL, { seed: 140 });
    for (let i = 0; i < 4; i++) {
      x.save(); x.translate(-48 + i * 32, -312); x.scale(-0.5, 0.5);
      paint(x, sp([[-14, 0], [16, 0], [18, -120], [8, -150], [-12, -150], [-18, -120]], 3), P.white, { seed: 141 + i });
      paint(x, circ(0, -166, 18, 14), [P.green, P.yellow, P.skin, P.blue][i], { lw: 3 });
      paint(x, sp([[-16, -182], [12, -184], [10, -150], [-20, -150]], 3), P.blue, { lw: 3 });
      x.restore();
    }
    x.restore();
    // ---- the balance pillar (static part) -----
    pillar(x, OX + 1230);

    // ---- age: flaking, cracks, faded areas, stains -----
    ageWall(x, 0, SW, 7);
    wall = c;
    // wear overlay for the dynamic layer (flakes/fading, transparent)
    const wc = C.make(SW, H), wx = wc.getContext('2d');
    flakes(wx, 0, SW, 120, GROUND, 13, 0.55);
    wear = wc;
  }
  function pillar(x, cx) {
    paint(x, [[cx - 60, GROUND], [cx + 60, GROUND], [cx + 60, GROUND - 22], [cx - 60, GROUND - 22]], P.white, { seed: 150 });
    paint(x, [[cx - 42, GROUND - 22], [cx + 42, GROUND - 22], [cx + 42, GROUND - 40], [cx - 42, GROUND - 40]], P.red, { seed: 151 });
    paint(x, [[cx - 12, GROUND - 40], [cx + 12, GROUND - 40], [cx + 9, 372], [cx - 9, 372]], P.yellow, { seed: 152 });
    for (let i = 0; i < 4; i++) paint(x, [[cx - 11, 380 + i * 12], [cx + 11, 380 + i * 12], [cx + 11, 388 + i * 12], [cx - 11, 388 + i * 12]], [P.blue, P.red, P.green, P.blue][i], { lw: 1, texA: 0.3 });
    // papyrus capital + peg
    paint(x, sp([[cx - 10, 372], [cx - 22, 356], [cx - 14, 346], [cx + 14, 346], [cx + 22, 356], [cx + 10, 372]], 3), P.green, { seed: 153 });
    // baboon of Thoth squatting on top
    x.save(); x.translate(cx - 4, 344); x.scale(-1, 1);
    paint(x, sp([[-30, 0], [-36, -30], [-22, -62], [4, -66], [20, -50], [26, -20], [20, 0]], 4), P.greenL, { seed: 154 });
    paint(x, sp([[-6, -62], [8, -86], [30, -88], [40, -74], [38, -60], [20, -54]], 4), P.greenL, { seed: 155 });
    paint(x, sp([[22, -78], [44, -74], [48, -64], [30, -62]], 3), '#c98d6c', { seed: 156 });
    dot(x, 30, -76, 2.2, OUT);
    paint(x, sp([[2, -16], [28, -30], [34, -20], [12, -6]], 3), P.greenL, { seed: 157 });
    paint(x, circ(10, -110, 16, 16), P.yellowL, { lw: 1.6 });
    x.restore();
  }
  function flakes(x, x0, x1, y0, y1, seed, dens) {
    const r = PEL.rng(seed);
    const n = ((x1 - x0) / 60) * dens;
    for (let i = 0; i < n; i++) {
      const cx = x0 + r() * (x1 - x0), cy = y0 + r() * (y1 - y0), rr = 3 + Math.pow(r(), 2.2) * 26;
      const pts = G.wobble(G.ellipse(cx, cy, rr * (0.6 + r() * 0.9), rr * (0.5 + r() * 0.6), r() * 3, 14), rr * 0.45, i + seed, 0.09);
      // shadowed rim then raw plaster
      x.save(); x.translate(1.2, 1.4); C.path(x, pts, true); x.fillStyle = 'rgba(80,55,30,0.35)'; x.fill(); x.restore();
      C.path(x, pts, true);
      x.fillStyle = r() < 0.15 ? 'rgba(170,140,100,0.95)' : 'rgba(226,212,182,0.97)';
      x.fill();
      if (r() < 0.5) { x.strokeStyle = 'rgba(255,250,235,0.5)'; x.lineWidth = 1; x.save(); x.translate(-0.8, -0.8); C.path(x, pts, true); x.stroke(); x.restore(); }
    }
    // faded haze patches
    for (let i = 0; i < (x1 - x0) / 300 * dens; i++) {
      const cx = x0 + r() * (x1 - x0), cy = y0 + r() * (y1 - y0), rr = 40 + r() * 140;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr);
      g.addColorStop(0, 'rgba(236,224,196,0.34)'); g.addColorStop(1, 'rgba(236,224,196,0)');
      x.fillStyle = g; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
    }
  }
  function ageWall(x, x0, x1, seed) {
    flakes(x, x0, x1, 0, H, seed, 1.0);
    const r = PEL.rng(seed + 1);
    x.lineCap = 'round';
    for (let i = 0; i < (x1 - x0) / 200; i++) {
      let px = x0 + r() * (x1 - x0), py = r() * H, a = r() * Math.PI * 2;
      const pts = [[px, py]];
      const n = 10 + r() * 40;
      for (let k = 0; k < n; k++) { a += (r() - 0.5) * 0.9; px += Math.cos(a) * 7; py += Math.sin(a) * 7; pts.push([px, py]); }
      x.strokeStyle = 'rgba(255,248,230,0.4)'; x.lineWidth = 1.4; x.save(); x.translate(0.9, 1); C.path(x, pts, false); x.stroke(); x.restore();
      x.strokeStyle = `rgba(70,45,25,${0.45 + r() * 0.3})`; x.lineWidth = 0.8 + r() * 0.8; C.path(x, pts, false); x.stroke();
    }
    // soot / water tide marks
    for (let i = 0; i < (x1 - x0) / 500; i++) {
      const cx = x0 + r() * (x1 - x0), cy = r() < 0.5 ? r() * 200 : H - r() * 200, rr = 80 + r() * 220;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr);
      g.addColorStop(0, 'rgba(110,80,50,0.14)'); g.addColorStop(0.8, 'rgba(110,80,50,0.06)'); g.addColorStop(1, 'rgba(110,80,50,0)');
      x.fillStyle = g; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
    }
  }

  // ======================================================= THE BALANCE ===
  const PIV = [1230, 352]; // world coords of the beam pivot
  const BEAM = 140, STR = 236;
  function beamAngle(t) {
    let a = 0;
    a += -0.06 * M.smooth(2.7, 2.85, t);
    // the slam
    if (t > 2.98) a += -0.27 * E.outBounce(M.clamp((t - 2.98) / 0.42));
    // the pelican's feather lands: balance (elastic)
    if (t > 5.22) a += 0.33 * E.outElastic(M.clamp((t - 5.22) / 0.9));
    // fish taken back: the feathers win
    a += 0.24 * E.inOutCubic(M.smooth(6.75, 7.4, t));
    a += Math.sin(t * 7.3) * 0.004;
    return a;
  }
  function beamEnds(t, sx) {
    const a = beamAngle(t), c = Math.cos(a), s = Math.sin(a);
    const pv = [PIV[0] - sx, PIV[1]];
    return { a, pv, L: [pv[0] - c * BEAM, pv[1] - s * BEAM], R: [pv[0] + c * BEAM, pv[1] + s * BEAM] };
  }
  function drawBalanceBack(ctx, be) {
    // strings + pans
    for (const e of [be.L, be.R]) {
      const pc = [e[0], e[1] + STR];
      lines(ctx, [[e, [pc[0] - 46, pc[1] - 4]], [e, [pc[0] + 46, pc[1] - 4]], [e, [pc[0], pc[1] - 6]]], '#3a2a1a', 1.6);
    }
  }
  function drawPan(ctx, e) {
    const pc = [e[0], e[1] + STR];
    paint(ctx, sp([[pc[0] - 52, pc[1] - 6], [pc[0] + 52, pc[1] - 6], [pc[0] + 40, pc[1] + 10], [pc[0], pc[1] + 16], [pc[0] - 40, pc[1] + 10]], 3), P.gold, { lw: 2.2 });
    ln(ctx, [[pc[0] - 52, pc[1] - 6], [pc[0] + 52, pc[1] - 6]], P.red, 3);
    return pc;
  }
  function drawBeam(ctx, be) {
    paint(ctx, G.transform([[-BEAM - 8, -5], [BEAM + 8, -5], [BEAM + 8, 5], [-BEAM - 8, 5]], be.pv[0], be.pv[1], 1, be.a), P.yellow, { lw: 2 });
    for (const sgn of [-1, 1]) paint(ctx, G.transform(sp([[0, -8], [10, -4], [12, 4], [0, 8], [-4, 0]], 2), be.pv[0] + Math.cos(be.a) * (BEAM + 10) * sgn, be.pv[1] + Math.sin(be.a) * (BEAM + 10) * sgn, 1, be.a + (sgn < 0 ? Math.PI : 0)), P.green, { lw: 1.6 });
    paint(ctx, circ(be.pv[0], be.pv[1], 7, 12), P.red, { lw: 1.6 });
    // plumb line + bob
    ln(ctx, [[be.pv[0], be.pv[1] + 6], [be.pv[0] - Math.sin(be.a) * 2, be.pv[1] + 70]], '#3a2a1a', 1.2);
    paint(ctx, sp([[be.pv[0] - 6, be.pv[1] + 70], [be.pv[0] + 6, be.pv[1] + 70], [be.pv[0], be.pv[1] + 86]], 2), P.red, { lw: 1.4 });
  }
  function feather(ctx, x, y, s, rot, col2) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    const k0 = R.k; R.k = s;
    paint(ctx, sp([[2, 0], [-10, -40], [-10, -84], [4, -104], [20, -100], [12, -86], [12, -40], [8, 0]], 4), P.white, { lw: 2 });
    ln(ctx, [[5, -2], [2, -88]], col2 || P.blue, 1.6);
    lines(ctx, [[[-6, -30], [10, -34]], [[-8, -50], [12, -54]], [[-8, -70], [10, -74]]], 'rgba(60,60,80,0.35)', 1);
    R.k = k0; ctx.restore();
  }
  function paintedFish(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    const k0 = R.k; R.k = s;
    paint(ctx, [[-56, 0], [-80, -20], [-74, 0], [-80, 20]], P.red, { lw: 2 });
    paint(ctx, sp([[-44, -16], [-20, -34], [20, -30], [6, -18]], 3), P.red, { lw: 1.8 });
    const body = sp([[-60, 0], [-30, -24], [20, -22], [54, -6], [58, 2], [30, 18], [-24, 20]], 5);
    paint(ctx, body, '#7d9fb4', { lw: 2.2 });
    ctx.save(); C.path(ctx, body, true); ctx.clip();
    paint(ctx, sp([[-60, 0], [-30, -24], [20, -22], [54, -6], [20, -6], [-30, -4]], 4), '#4f6f8c', { line: false });
    const sc = []; for (let yy = -16; yy < 18; yy += 8) for (let xx = -40; xx < 30; xx += 9) sc.push(G.ellipse(xx + (yy % 16 ? 4 : 0), yy, 4, 4, 0, 6, -1.2, 1.2));
    lines(ctx, sc, 'rgba(20,20,30,0.45)', 0.9);
    ctx.restore();
    paint(ctx, sp([[-10, 14], [6, 28], [14, 14]], 2), P.red, { lw: 1.4 });
    paint(ctx, circ(38, -6, 5, 10), P.white, { lw: 1.4, tex: false }); dot(ctx, 39, -6, 2.6, OUT);
    ln(ctx, G.quad([26, -14], [22, -2], [28, 10], 5), OUT, 1.4);
    R.k = k0; ctx.restore();
  }

  // ============================================================ PELICAN ===
  const FRAME_ROLES = new Set(['frame', 'wood']);
  function drawPelican(ctx, o, ex = {}) {
    const { parts, info } = PEL.pelican.parts(o);
    const x = o.x != null ? o.x : PEL.ANCHOR.x, y = o.y != null ? o.y : PEL.ANCHOR.y, s = o.s || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    R.k = s;
    const S = info.bike.saddle;
    const hip = [S[0] + 24, S[1] - 12];
    const lean = o.lean || 0;
    const bodyT = (fn) => { ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(lean); ctx.translate(-hip[0], -hip[1]); fn(); ctx.restore(); };
    const HC = info.headCenter, tilt = (o.headTilt || 0) + lean * 0.5;
    const headT = (fn) => { ctx.save(); ctx.translate(HC[0], HC[1]); ctx.rotate(tilt); fn(); ctx.restore(); };
    let wingN = 0, frameDone = false, eyeDone = false, bodyPts = null;
    const fishParts = [];
    const wa = info.wheel;
    for (const p of parts) {
      const r = p.role;
      switch (r) {
        case 'thighFar': paint(ctx, p.pts, '#ddd4c2', { seed: 1 }); break;
        case 'thigh': paint(ctx, p.pts, P.white, { seed: 2 }); { const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; lines(ctx, [G.quad([cx - 14, cy - 2], [cx, cy + 4], [cx + 12, cy - 4], 5), G.quad([cx - 10, cy + 8], [cx + 2, cy + 12], [cx + 12, cy + 6], 5)], 'rgba(30,25,20,0.6)', 1.1); } break;
        case 'legFar': case 'footFar': paint(ctx, p.pts, '#a9542a', { seed: 3, lw: 2 }); break;
        case 'leg': case 'foot': paint(ctx, p.pts, '#cf6f35', { seed: 4, lw: 2.2 }); break;
        case 'crankFar': case 'crank': ln(ctx, p.pts, OUT, p.w + 1); break;
        case 'pedalFar': case 'pedal': paint(ctx, p.pts, OUT, { tex: false, lw: 1 }); break;
        case 'tire': {
          // golden sun disc with a red rim
          const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, rr = b.w / 2;
          const ro = rr + p.w / 2, ri = rr - p.w / 2;
          paint(ctx, circ(cx, cy, ri, 48), P.gold, { seed: 5, lw: 2 });
          ctx.save(); C.path(ctx, circ(cx, cy, ri, 48), true); ctx.clip();
          const g = ctx.createRadialGradient(cx - ri * 0.2, cy - ri * 0.25, 2, cx, cy, ri);
          g.addColorStop(0, 'rgba(255,236,160,0.45)'); g.addColorStop(1, 'rgba(255,236,160,0)');
          ctx.fillStyle = g; ctx.fillRect(cx - ri, cy - ri, ri * 2, ri * 2);
          ctx.restore();
          paint(ctx, circ(cx, cy, ro + 1, 48).concat(circ(cx, cy, ri, 48).reverse()), P.red, { seed: 6, lw: 2.2, rule: 'evenodd' });
          // painted ray-marks rotating with the wheel
          const ll = [];
          for (let i = 0; i < 12; i++) { const a = wa + (i / 12) * Math.PI * 2; ll.push([[cx + Math.cos(a) * ri * 0.3, cy + Math.sin(a) * ri * 0.3], [cx + Math.cos(a) * ri * 0.8, cy + Math.sin(a) * ri * 0.8]]); }
          lines(ctx, ll, 'rgba(169,67,42,0.55)', 2.2);
          for (let i = 0; i < 6; i++) { const a = wa + (i / 6) * Math.PI * 2 + 0.26; dot(ctx, cx + Math.cos(a) * (ri - 7), cy + Math.sin(a) * (ri - 7), 2.6, P.blue); }
          break;
        }
        case 'rim': case 'spoke': break;
        case 'hub': { const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; paint(ctx, circ(cx, cy, b.w > 12 ? 9 : 5, 12), P.red, { lw: 1.8, tex: false }); break; }
        case 'frame': case 'wood': {
          if (frameDone) break;
          frameDone = true;
          const fr = parts.filter((q) => FRAME_ROLES.has(q.role));
          ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          for (const q of fr) { C.path(ctx, q.pts, false); ctx.strokeStyle = OUT; ctx.lineWidth = q.w + 4.6; ctx.stroke(); }
          for (const q of fr) { C.path(ctx, q.pts, false); ctx.strokeStyle = P.red; ctx.lineWidth = q.w; ctx.stroke(); }
          ctx.globalAlpha = 0.45;
          for (const q of fr) { C.path(ctx, q.pts, false); ctx.strokeStyle = pigPat(7); ctx.lineWidth = q.w; ctx.stroke(); }
          ctx.globalAlpha = 1;
          // painted bands at the joints (like lashings)
          for (const q of fr) {
            const a = q.pts[0], b2 = q.pts[q.pts.length - 1], L = Math.hypot(b2[0] - a[0], b2[1] - a[1]);
            if (L < 60) continue;
            const m = M.mix2(a, b2, 0.5), d = [(b2[0] - a[0]) / L, (b2[1] - a[1]) / L];
            for (const off of [-6, 0, 6]) ln(ctx, [[m[0] + d[0] * off - d[1] * q.w * 0.5, m[1] + d[1] * off + d[0] * q.w * 0.5], [m[0] + d[0] * off + d[1] * q.w * 0.5, m[1] + d[1] * off - d[0] * q.w * 0.5]], off ? P.blue : P.yellow, 2.4);
          }
          break;
        }
        case 'chainring': { const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; paint(ctx, circ(cx, cy, 18, 20).concat(circ(cx, cy, 11, 14).reverse()), P.gold, { rule: 'evenodd', lw: 1.8 }); break; }
        case 'chain': { ctx.setLineDash([3, 3]); ln(ctx, p.pts, OUT, 3); ctx.setLineDash([]); break; }
        case 'saddle': if (p.fill) paint(ctx, p.pts, OUT, { tex: false }); else ln(ctx, p.pts, OUT, p.w); break;
        case 'bar': ln(ctx, p.pts, OUT, p.w + 4); ln(ctx, p.pts, P.blue, p.w); break;
        case 'neck': {
          paint(ctx, p.pts, P.white, { seed: 8 });
          const n = p.pts.length / 2, hl = [];
          for (let q = 3; q < n - 2; q += 4) { const a = p.pts[q], b2 = p.pts[p.pts.length - 1 - q]; hl.push(G.quad(M.mix2(a, b2, 0.15), M.mix2(a, b2, 0.4).map((v, i) => v + (i ? 3 : 0)), M.mix2(a, b2, 0.6), 4)); }
          lines(ctx, hl, 'rgba(30,25,20,0.45)', 1);
          break;
        }
        case 'tail': {
          paint(ctx, p.pts, P.white, { seed: 9 });
          ctx.save(); C.path(ctx, p.pts, true); ctx.clip();
          bodyT(() => { const cols = [P.blue, P.green, P.blue]; for (let i = 0; i < 3; i++) paint(ctx, G.quad([-100 + i * 2, -300 + i * 9], [-130, -298 + i * 9], [-170, -292 + i * 10], 6).concat(G.quad([-170, -286 + i * 10], [-130, -292 + i * 9], [-100 + i * 2, -294 + i * 9], 6)), cols[i], { lw: 1.2, texA: 0.3 }); });
          ctx.restore();
          break;
        }
        case 'body': bodyPts = p.pts; paint(ctx, p.pts, P.white, { seed: 10 }); break;
        case 'bodyShade': {
          if (!bodyPts) break;
          ctx.save(); C.path(ctx, bodyPts, true); ctx.clip();
          paint(ctx, p.pts, '#ebe2cf', { seed: 11, line: false });
          bodyT(() => lines(ctx, [G.quad([-60, -236], [-10, -226], [50, -234], 8)], 'rgba(30,25,20,0.5)', 1.2));
          ctx.restore();
          break;
        }
        case 'wing': {
          wingN++;
          if (wingN === 1) {
            paint(ctx, p.pts, P.white, { seed: 12 });
            ctx.save(); C.path(ctx, p.pts, true); ctx.clip();
            egyWing(ctx, info.wingAxis);
            ctx.restore();
            C.path(ctx, p.pts, true); ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.stroke();
          } else {
            paint(ctx, p.pts, P.white, { seed: 13 });
            // blue leading edge + green covert row along the arm
            const n = p.pts.length / 2;
            const top = p.pts.slice(0, n);
            ctx.save(); C.path(ctx, p.pts, true); ctx.clip();
            ln(ctx, top, P.blue, 9);
            const sc = [];
            for (let q = 1; q < n - 2; q += 2) { const a = p.pts[q], b2 = p.pts[p.pts.length - 1 - q]; const m = M.mix2(a, b2, 0.55); sc.push(G.ellipse(m[0], m[1], 5, 5, 0, 8, 0, Math.PI)); }
            for (const s2 of sc) paint(ctx, s2, P.green, { lw: 1, texA: 0.2 });
            ctx.restore();
            C.path(ctx, p.pts, true); ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.stroke();
          }
          break;
        }
        case 'wingtip': paint(ctx, p.pts, P.blueD, { seed: 14 }); break;
        case 'featherLine': break;
        case 'bell': paint(ctx, p.pts, P.gold, { lw: 2 }); break;
        case 'fish': fishParts.push(p); break;
        case 'pouch': {
          paint(ctx, p.pts, '#e2b356', { seed: 15 });
          // the parcel, painted inside the pouch (Egyptian painters showed what's inside)
          for (const f of fishParts) {
            if (f.pts.length < 6) paint(ctx, sp(f.pts, 3), P.red, { lw: 2 });
            else {
              paint(ctx, f.pts, '#7d9fb4', { lw: 2.2 });
              const b = G.bounds(f.pts);
              ctx.save(); C.path(ctx, f.pts, true); ctx.clip();
              const sc = []; for (let yy = b.y0; yy < b.y1; yy += 7) for (let xx = b.x0; xx < b.x1; xx += 8) sc.push(G.ellipse(xx, yy, 3.6, 3.6, 0, 6, -1.2, 1.2));
              lines(ctx, sc, 'rgba(20,20,30,0.4)', 0.9);
              ctx.restore();
              headT(() => {});
              dot(ctx, b.x1 - 12, (b.y0 + b.y1) / 2 - 2, 3, OUT);
            }
          }
          headT(() => lines(ctx, [G.quad([30, 34], [80, 50], [130, 46], 8), G.quad([40, 44], [80, 60], [120, 56], 8)], 'rgba(169,67,42,0.6)', 1.2));
          break;
        }
        case 'pouchLine': ln(ctx, p.pts, P.red, 1.8); break;
        case 'crest': paint(ctx, p.pts, P.white, { seed: 16 }); headT(() => lines(ctx, [[[-16, -14], [-32, -22]], [[-14, -8], [-34, -14]]], 'rgba(30,25,20,0.5)', 1)); break;
        case 'head': paint(ctx, p.pts, P.white, { seed: 17 }); break;
        case 'beak': paint(ctx, p.pts, P.yellow, { seed: 18 }); break;
        case 'beakLine': ln(ctx, p.pts, P.red, 2); break;
        case 'beakTip': paint(ctx, p.pts, P.red, { seed: 19, lw: 2 }); break;
        case 'eyeWhite': case 'eyeLine': case 'pupil': case 'glint': case 'lid':
          if (!eyeDone) { eyeDone = true; headT(() => egyEye(ctx, o, ex)); }
          break;
        default:
          if (p.fill) paint(ctx, p.pts, P.white, {});
          else if (p.line) ln(ctx, p.pts, OUT, p.w);
      }
    }
    // the pelican's own wear: a few attached flakes
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < 7; i++) {
      const fx = -120 + PEL.hash(i, 1, 3) * 220, fy = -330 + PEL.hash(i, 2, 3) * 110, rr = 2 + PEL.hash(i, 3, 3) * 5;
      bodyT(() => { C.path(ctx, G.wobble(G.circle(fx, fy, rr, 8), rr * 0.4, i, 0.3), true); ctx.fillStyle = 'rgba(226,212,182,0.9)'; ctx.fill(); });
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    R.k = 1;
    return info;
  }
  // stylised Egyptian wing (stretched forward onto the bar): covert scales near
  // the shoulder, then long banded flight feathers running out to the tip
  function egyWing(ctx, ax) {
    const [r0, r1] = ax, len = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]) || 1;
    const d = [(r1[0] - r0[0]) / len, (r1[1] - r0[1]) / len], n = [-d[1], d[0]];
    const W = (x, v) => [r0[0] + d[0] * x * len + n[0] * v, r0[1] + d[1] * x * len + n[1] * v];
    const cols = [P.blue, P.green, P.red];
    for (let i = 0; i < 7; i++) {
      const v = -12 + i * 6.5;
      const f = sp([W(0.4 + i * 0.012, v - 3.5), W(0.72, v - 4.5), W(1.04 - i * 0.025, v + 1), W(0.72, v + 4.5), W(0.4 + i * 0.012, v + 4)], 3);
      paint(ctx, f, i % 2 ? P.white : cols[(i >> 1) % 3], { lw: 1.4, texA: 0.35 });
    }
    const rot = Math.atan2(d[1], d[0]), cr = Math.cos(rot), sr = Math.sin(rot);
    for (let row = 0; row < 3; row++) {
      for (let k = 0; k < 6; k++) {
        const [x, y] = W(0.06 + k * 0.058 + row * 0.03, -9 + row * 11);
        paint(ctx, G.ellipse(x, y, 8.5, 7, rot, 10, Math.PI * 0.1, Math.PI * 1.15).concat([[x + 8 * cr + 2 * sr, y + 8 * sr - 2 * cr]]), row === 1 ? P.green : P.blue, { lw: 1.2, texA: 0.3 });
      }
    }
    ln(ctx, G.quad(W(0.43, -20), W(0.46, 8), W(0.41, 36), 8), OUT, 2);
  }
  // frontal Egyptian eye in profile head, with kohl line and brow
  function egyEye(ctx, o, ex) {
    const E0 = [14, -7];
    const almond = sp([[E0[0] - 12, E0[1] + 1], [E0[0] - 1, E0[1] - 6.5], [E0[0] + 11, E0[1] - 1.5], [E0[0] + 12, E0[1] + 1.5], [E0[0] + 1, E0[1] + 5.5]], 5);
    paint(ctx, almond, '#fbf6ea', { lw: 1.4, tex: false });
    const lk = ex.look || [0, 0];
    ctx.save(); C.path(ctx, almond, true); ctx.clip();
    dot(ctx, E0[0] + 0.5 + lk[0] * 5.5, E0[1] - 0.5 + lk[1] * 2, 4.8, OUT);
    if (ex.lid > 0.02) { ctx.fillStyle = P.white; ctx.fillRect(E0[0] - 14, E0[1] - 9, 28, 14 * ex.lid); ln(ctx, [[E0[0] - 14, E0[1] - 9 + 14 * ex.lid], [E0[0] + 14, E0[1] - 9 + 14 * ex.lid]], OUT, 1.6); }
    ctx.restore();
    // heavy upper lid line extending back into the cosmetic line
    ln(ctx, [[E0[0] + 13, E0[1] + 1.5], [E0[0] - 1, E0[1] - 7.5], [E0[0] - 13, E0[1] - 1], [E0[0] - 30, E0[1] + 1]], OUT, 3.4);
    ln(ctx, [[E0[0] - 12, E0[1] + 1], [E0[0] + 1, E0[1] + 6], [E0[0] + 12, E0[1] + 2]], OUT, 1.6);
    // brow
    ln(ctx, G.quad([E0[0] + 14, E0[1] - 11], [E0[0], E0[1] - 17], [E0[0] - 26, E0[1] - 10], 8), OUT, 3);
  }

  // ======================================================== GAG STATES ====
  function anubisState(t, sx, bk, pelInfo, be) {
    // world anchor (hip) and flip: Anubis faces left (towards the pelican)
    const hipW = [1270, GROUND];
    const toLoc = (p) => [-(p[0] - (hipW[0] - sx)), p[1] - GROUND];
    const SF = [44, -326], SB = [-52, -322];
    const L1 = 112, L2 = 96;
    // front arm targets (local, facing right)
    const restF = [118, -196];
    const halt = [104, -420];
    const beck = [150, -330];
    const tipL = toLoc(bk.tip);
    const panL = toLoc([be.L[0], be.L[1] + STR - 26]);
    let tgF, open = 0, ha = null;
    if (t < 0.7) tgF = restF;
    else if (t < 1.0) tgF = M.keys(t, [[0.7, restF], [1.0, halt]]);
    else if (t < 1.75) tgF = halt;
    else if (t < 2.05) tgF = M.keys(t, [[1.75, halt], [2.05, beck]]);
    else if (t < 2.35) tgF = M.keys(t, [[2.05, beck], [2.35, tipL]]);
    else if (t < 2.75) tgF = M.keys(t, [[2.35, tipL], [2.75, panL]]);
    else if (t < 3.3) tgF = M.keys(t, [[2.75, panL], [3.3, restF]]);
    else tgF = restF;
    // after the slam he steadies the plumb, later waves the pelican on
    if (t > 6.9 && t < 7.8) tgF = M.keys(t, [[6.9, restF], [7.15, beck], [7.8, restF]]);
    // back arm: holds the Feather of Ma'at, then sets it in the right pan
    const restB = [-90, -170];
    const panR = toLoc([be.R[0], be.R[1] + STR - 30]);
    let tgB;
    if (t < 2.45) tgB = restB;
    else if (t < 2.85) tgB = M.keys(t, [[2.45, restB], [2.85, panR]]);
    else if (t < 3.3) tgB = M.keys(t, [[2.85, panR], [3.3, restB]]);
    else tgB = restB;
    const af = ik2(SF, tgF, L1, L2, 1), ab = ik2(SB, tgB, L1, L2, -1);
    const isHalt = M.smooth(0.8, 1.0, t) * (1 - M.smooth(1.75, 1.95, t));
    const armF = { sh: SF, el: af.el, hd: af.hd, ha: isHalt > 0.5 ? -1.45 : null, thumb: -10 };
    const armB = { sh: SB, el: ab.el, hd: ab.hd };
    const headTilt = -0.12 * M.smooth(3.0, 3.3, t) * (1 - M.smooth(5.6, 6.0, t)) + 0.05 * M.pulse(t, 5.45, 0.25);
    return { hipW, armF, armB, headTilt, toLoc };
  }

  // ===================================================== registration =====
  let PAT_CTX = null;
  PEL.scene({
    id: 'egypt',
    year: -1250,
    place: '古埃及 · 墓室壁画',
    placeEn: 'Egypt · Tomb Painting',
    fresh: 91,
    hudDark: true,
    transitionIn: 'wipe',
    init() {
      buildTables();
      buildTextures();
      buildWall();
    },
    render(ctx, t) {
      if (PAT_CTX !== ctx) { makePatterns(ctx); PAT_CTX = ctx; }
      const tAbs = this.start + t;
      const sx = shift(t);
      ctx.save();
      // ---- wall ----
      const ox = M.clamp(Math.round(sx + OX), 0, SW - W);
      ctx.drawImage(wall, ox, 0, W, H, 0, 0, W, H);
      R.k = 1;
      // ---- pelican pose (needed by Anubis) ----
      const pel = pelicanPose(t, tAbs);
      const pinfo = PEL.pelican.parts(pel.o).info;
      const toS = (p) => PEL.pelican.toScreen(pel.o, p);
      const bk = { tip: toS(pinfo.beakTip), pouch: toS(pinfo.pouchCenter) };
      const be = beamEnds(t, sx);
      // ---- the balance ----
      drawBalanceBack(ctx, be);
      const pcL = drawPan(ctx, be.L), pcR = drawPan(ctx, be.R);
      drawBeam(ctx, be);
      // Feather of Ma'at
      const an = anubisState(t, sx, bk, pinfo, be);
      const toScr = (p) => [an.hipW[0] - sx - p[0], GROUND + p[1]];
      const fhB = toScr(an.armB.hd);
      if (t < 2.85) feather(ctx, fhB[0] - 8, fhB[1] + 4, 0.8, 0.25, P.blue);
      else feather(ctx, pcR[0] + 10, pcR[1] - 6, 0.8, 0.05, P.blue);
      // the pelican's own feather: plucked, tossed, landing on Ma'at's pan
      drawTossedFeather(ctx, t, pel, pcR);
      // fish: in the pouch / in Anubis's hand / on the pan / back in the pouch
      const fhF = toScr(an.armF.hd);
      if (t >= 2.35 && t < 2.78) paintedFish(ctx, fhF[0] - 30, fhF[1] + 6, 0.95, -0.2 + (t - 2.35) * 0.4);
      else if (t >= 2.78 && t < 6.72) paintedFish(ctx, pcL[0] + 2, pcL[1] - 20, 0.95, 0.05);
      else if (t >= 6.72 && t < 6.95) { const k = E.inOutCubic((t - 6.72) / 0.23); paintedFish(ctx, M.lerp(pcL[0] + 2, bk.pouch[0], k), M.lerp(pcL[1] - 20, bk.pouch[1], k) - Math.sin(k * Math.PI) * 30, 0.95 - 0.2 * k, 0.05); }
      // ---- Anubis ----
      ctx.save();
      ctx.translate(an.hipW[0] - sx, GROUND);
      ctx.scale(-1, 1);
      drawAnubis(ctx, { armF: an.armF, armB: an.armB, headTilt: an.headTilt });
      ctx.restore();
      // ---- Thoth ----
      const th = thothState(t);
      ctx.save();
      ctx.translate(1530 - sx, GROUND);
      ctx.scale(-1, 1);
      drawThoth(ctx, th);
      ctx.restore();
      drawTick(ctx, t, 1530 - sx);
      // ---- Ammit ----
      ctx.save();
      ctx.translate(1745 - sx, GROUND);
      ctx.scale(-1, 1);
      drawAmmit(ctx, ammitState(t));
      ctx.restore();
      // ---- caption: 超重 label ----
      drawLabels(ctx, t, sx, th);
      // ---- wear over the painted gods ----
      ctx.drawImage(wear, ox, 0, W, H, 0, 0, W, H);
      // ---- the pelican ----
      drawPelican(ctx, pel.o, pel.ex);
      // ---- plaster grain over everything, light ----
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.5;
      const gp2 = PAT.grain;
      gp2.setTransform(PM.translate(-Math.round(sx) % 256, 0));
      ctx.fillStyle = gp2;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      const g = ctx.createRadialGradient(980, 470, 200, 960, 540, 1250);
      g.addColorStop(0, 'rgba(255,230,180,0.06)');
      g.addColorStop(0.55, 'rgba(60,35,15,0)');
      g.addColorStop(1, 'rgba(50,28,10,0.42)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    },
    cues: [
      { t: 1.2, sfx: 'thud', gain: 0.35 },
      { t: 2.4, sfx: 'swish', gain: 0.5 },
      { t: 3.0, sfx: 'thud' },
      { t: 4.2, sfx: 'pop' },
      { t: 4.8, sfx: 'swish', gain: 0.5 },
      { t: 5.4, sfx: 'chime' },
      { t: 5.45, sfx: 'slide_down', gain: 0.6 },
      { t: 5.6, sfx: 'scratch' },
      { t: 6.7, sfx: 'sip', gain: 0.5 },
      { t: 7.2, sfx: 'bell' },
      { t: 7.6, sfx: 'whoosh', gain: 0.5 },
    ],
  });

  function pelicanPose(t, tAbs) {
    const crank = PEL.crankAt(tAbs - t + crankT(t));
    const o = { crank, fish: (t < 2.4 || t >= 6.92) ? 'fresh' : null, spokes: 0, x: PX, y: GROUND };
    const ex = { look: [0, 0], lid: 0 };
    o.footDown = M.smooth(0.95, 1.25, t) * (1 - M.smooth(6.95, 7.25, t));
    // Anubis takes the parcel: open the bill
    o.beakOpen = 0.55 * M.smooth(2.05, 2.3, t) * (1 - M.smooth(2.55, 2.8, t));
    // watch the scale
    const w = M.smooth(2.6, 2.9, t) * (1 - M.smooth(6.0, 6.3, t));
    ex.look = [0.8 * w, 0.5 * w];
    // pluck own feather (4.2) and toss it (4.8)
    const pluck = M.smooth(3.85, 4.15, t) * (1 - M.smooth(4.3, 4.5, t));
    const toss = M.smooth(4.45, 4.75, t) * (1 - M.smooth(4.9, 5.2, t));
    if (pluck > 0 || toss > 0) {
      const grip = [114, -224];
      const atWing = [-30, -282];
      const up = [150, -330];
      let h = M.mix2(grip, atWing, pluck);
      h = M.mix2(h, up, toss);
      o.hand = h;
    }
    o.headTilt = 0.1 * pluck - 0.06 * toss;
    if (pluck > 0) ex.look = M.mix2(ex.look, [-1, 0.8], pluck);
    // scoop the fish back from the pan
    const sc = M.smooth(6.35, 6.62, t) * (1 - M.smooth(6.85, 7.1, t));
    o.lean = 0.2 * sc;
    o.headTilt += 0.42 * sc;
    o.beakOpen = Math.max(o.beakOpen, 0.6 * M.smooth(6.45, 6.62, t) * (1 - M.smooth(6.78, 6.95, t)));
    // happy at the verdict
    if (t > 5.4 && t < 6.2) ex.look = [0.3, -0.2];
    o.bell = t > 7.2 && t < 7.9 ? 1 - (t - 7.2) / 0.7 : 0;
    const thumb = M.pulse(t, 7.16, 0.16);
    if (thumb > 0) o.hand = M.mix2([114, -224], [102, -238], thumb);
    return { o, ex };
  }
  function drawTossedFeather(ctx, t, pel, pcR) {
    if (t < 4.2) return;
    const info = PEL.pelican.parts(pel.o).info;
    const hand = PEL.pelican.toScreen(pel.o, info.hand);
    if (t < 4.78) { feather(ctx, hand[0], hand[1] + 6, 0.55, -0.6 + Math.sin(t * 9) * 0.1, P.green); return; }
    const t0 = 4.78, t1 = 5.22;
    const target = [pcR[0] - 14, pcR[1] - 6];
    if (t < t1) {
      const k = (t - t0) / (t1 - t0);
      const p0 = [1050, 480];
      const x = M.lerp(p0[0], target[0], k), y = M.lerp(p0[1], target[1], k) - Math.sin(k * Math.PI) * 210;
      feather(ctx, x, y, 0.55, -0.6 + k * 0.7 + Math.sin(k * 12) * 0.25, P.green);
    } else feather(ctx, target[0], target[1], 0.55, 0.1, P.green);
  }
  // ✓ path in Thoth-local coords (on the sheet); pen offset from the hand
  const CK = [[98, -302], [88, -280], [62, -328]];
  const PEN_A = 2.3, PEN_OFF = [14 + Math.cos(2.3) * 30, -2 + Math.sin(2.3) * 30];
  function ckPoint(k) {
    if (k < 0.35) return M.mix2(CK[0], CK[1], k / 0.35);
    return M.mix2(CK[1], CK[2], (k - 0.35) / 0.65);
  }
  function thothState(t) {
    const SF = [40, -380], SB = [-46, -376];
    const write = M.smooth(5.3, 5.45, t) * (1 - M.smooth(6.0, 6.25, t));
    const tick = ckPoint(M.clamp((t - 5.45) / 0.45));
    const tg = [tick[0] - PEN_OFF[0], tick[1] - PEN_OFF[1]];
    const restF = [100, -300];
    const idle = [restF[0] + Math.sin(t * 3) * 3, restF[1] + Math.sin(t * 5) * 2];
    const tgF = M.mix2(idle, tg, write);
    const af = ik2(SF, tgF, 100, 90, 1), ab = ik2(SB, [56, -300], 100, 90, 1);
    return { armF: { sh: SF, el: af.el, hd: af.hd, penA: PEN_A }, armB: { sh: SB, el: ab.el, hd: ab.hd }, headTilt: 0.06 * M.smooth(2.9, 3.2, t) * (1 - M.smooth(5.0, 5.4, t)) };
  }
  function ammitState(t) {
    const open = E.outBack(M.smooth(2.98, 3.2, t)) * (1 - M.smooth(5.4, 5.75, t));
    const snap = M.pulse(t, 7.5, 0.18) * 0.8;
    const chew = open > 0.5 ? Math.sin(t * 9) * 0.1 : 0;
    return { jaw: Math.max(open + chew, snap), sad: M.smooth(5.5, 5.8, t) * (1 - M.smooth(7.0, 7.4, t)), headTilt: 0.12 * M.smooth(5.5, 5.9, t) * (1 - M.smooth(7.0, 7.4, t)) - 0.05 * open };
  }
  function drawLabels(ctx, t, sx, th) {
    // 超重: a painted caption column above the fish pan
    const a0 = M.smooth(3.08, 3.12, t);
    if (a0 > 0 && t < 5.9) {
      const x0 = 1062 - sx, y0 = 262;
      const reveal = M.clamp((t - 3.08) / 0.3);
      const fall = M.clamp((t - 5.42) / 0.45);
      ctx.save();
      if (fall > 0) { ctx.translate(0, E.inQuad(fall) * 160); ctx.globalAlpha = 1 - fall; ctx.translate(x0 + 28, y0 + 45); ctx.rotate(fall * 0.4); ctx.translate(-x0 - 28, -y0 - 45); }
      ctx.beginPath(); ctx.rect(x0 - 6, y0 - 6, 70, 96 * reveal + 6); ctx.clip();
      paint(ctx, [[x0, y0], [x0 + 56, y0], [x0 + 56, y0 + 88], [x0, y0 + 88]], P.yellowL, { lw: 2.4 });
      ln(ctx, [[x0 + 4, y0 + 4], [x0 + 52, y0 + 4], [x0 + 52, y0 + 84], [x0 + 4, y0 + 84], [x0 + 4, y0 + 4]], P.red, 2);
      T.draw(ctx, '超', x0 + 28, y0 + 26, { size: 36, font: 'brush', color: '#1a1511', align: 'center', base: 'middle' });
      T.draw(ctx, '重', x0 + 28, y0 + 64, { size: 36, font: 'brush', color: '#1a1511', align: 'center', base: 'middle' });
      ctx.restore();
    }
  }
  function drawTick(ctx, t, cx) {
    const ck = M.clamp((t - 5.45) / 0.45);
    if (ck <= 0) return;
    const pts = CK.map(([x, y]) => [cx - x, GROUND + y]);
    const path = G.partial(G.resample(pts, 2), ck);
    ln(ctx, path, OUT, 12);
    ln(ctx, path, P.red, 7);
  }
})();
