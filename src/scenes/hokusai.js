// ============================================================================
// 1831 · The Great Wave off Kanagawa — an ukiyo-e woodblock print.
// Flat inks with wood grain, keyblock outlines of uneven width, misregistered
// colour blocks, bokashi gradients, washi fibres. The pelican is printed in the
// same blocks and surfs the trough while the wave claws overhead.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = 1920, H = 1080, TAU = Math.PI * 2;
  const AX = 820, AY = 840;

  // ------------------------------------------------------------ palette ---
  const COL = {
    paper: '#efe4c6', sky: '#eadcb9', skyGrey: '#5f5a55',
    prussian: '#22497f', deep: '#132c55', mid: '#3d6c9e', pale: '#9dbfd2', ice: '#cfdfe0',
    foam: '#f4eddb', keyW: '#16264a', key: '#1c1a1e',
    indigo: '#2e4068', indigo2: '#4a5f88', hull: '#e2cd96', hullIn: '#a98b52', skin: '#ecd2a8',
    fujiSnow: '#f5f0e3', fujiBlue: '#2c4a7a', fujiGrey: '#7d8a98',
    body: '#f3eee0', grey: '#8d9194', beak: '#efd487', beakD: '#d9ae4e', pouch: '#efb18e', leg: '#d97a4b',
    frame: '#2c3f6b', rim: '#c4c5c0', saddle: '#6b4a2e', bell: '#e2bf55', fishB: '#58789a', fishS: '#dfe2db',
    cart: '#efe0ae', seal: '#c4432d',
  };
  const PAT = {}; // grain patterns per colour
  let BG = null, WASHI = null, PATCTX = null;

  // --------------------------------------------------------- textures -----
  // periodic value noise so grain tiles repeat seamlessly
  function pnoise(x, y, px, py, seed) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const h = (i, j) => PEL.hash(((xi + i) % px + px) % px, ((yi + j) % py + py) % py, seed);
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = h(0, 0), b = h(1, 0), c = h(0, 1), d = h(1, 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  // a 256² tile of flat ink with horizontal wood grain, mottling and dry speckles
  function grainTile(hex, seed, amt = 0.08) {
    const S = 256, c = C.make(S, S), x = c.getContext('2d');
    const img = x.createImageData(S, S), d = img.data, [r0, g0, b0] = hexRgb(hex), r = PEL.rng(seed);
    for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
      const warp = pnoise(px / 64, py / 64, 4, 4, seed + 3) * 3;
      const grain = pnoise(px / 128, py / 6 + warp, 2, 43, seed) * 0.6 + pnoise(px / 32, py / 3 + warp * 1.5, 8, 86, seed + 1) * 0.4;
      const mott = pnoise(px / 64, py / 64, 4, 4, seed + 7);
      let v = (grain - 0.5) * amt * 2 + (mott - 0.5) * amt + (r() - 0.5) * amt * 0.5;
      let dry = r() < 0.006 ? 0.28 : 0;
      const k = (py * S + px) * 4;
      d[k] = M.clamp(r0 * (1 + v) + (255 - r0) * dry, 0, 255);
      d[k + 1] = M.clamp(g0 * (1 + v) + (255 - g0) * dry, 0, 255);
      d[k + 2] = M.clamp(b0 * (1 + v) + (255 - b0) * dry, 0, 255);
      d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  const TILES = {};
  function pat(ctx, name) {
    if (PATCTX !== ctx) { for (const k in PAT) delete PAT[k]; PATCTX = ctx; }
    if (!PAT[name]) PAT[name] = ctx.createPattern(TILES[name], 'repeat');
    return PAT[name];
  }
  function makeWashi() {
    // overlay: fibres + fine mottling, drawn over the whole print
    const c = C.make(W, H), x = c.getContext('2d');
    const img = x.createImageData(W, H), d = img.data, r = PEL.rng(901);
    for (let i = 0; i < d.length; i += 4) {
      const v = r();
      if (v < 0.5) { d[i] = 255; d[i + 1] = 250; d[i + 2] = 235; d[i + 3] = (0.5 - v) * 34; } else { d[i] = 90; d[i + 1] = 70; d[i + 2] = 45; d[i + 3] = (v - 0.5) * 26; }
    }
    x.putImageData(img, 0, 0);
    // kozo fibres
    for (let i = 0; i < 2600; i++) {
      let px = r() * W, py = r() * H, a = r() * TAU;
      const L = 8 + Math.pow(r(), 2) * 60, light = r() < 0.7;
      x.beginPath();
      x.moveTo(px, py);
      for (let k = 0; k < 6; k++) { a += r.gauss() * 0.35; px += Math.cos(a) * L / 6; py += Math.sin(a) * L / 6; x.lineTo(px, py); }
      x.strokeStyle = light ? `rgba(255,252,240,${0.18 + r() * 0.25})` : `rgba(120,96,60,${0.06 + r() * 0.1})`;
      x.lineWidth = 0.5 + r() * 0.9;
      x.stroke();
    }
    // soft mottling + age at the edges
    for (let i = 0; i < 70; i++) {
      const px = r() * W, py = r() * H, rr = 60 + r() * 220;
      const g = x.createRadialGradient(px, py, 0, px, py, rr);
      const lt = r() < 0.5;
      g.addColorStop(0, lt ? 'rgba(255,250,235,0.06)' : 'rgba(150,120,70,0.05)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(px - rr, py - rr, rr * 2, rr * 2);
    }
    const vg = x.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.1);
    vg.addColorStop(0, 'rgba(160,120,60,0)');
    vg.addColorStop(1, 'rgba(160,120,60,0.22)');
    x.fillStyle = vg;
    x.fillRect(0, 0, W, H);
    return c;
  }

  // --------------------------------------------------------- printing -----
  // keyblock line: uneven width, slightly broken
  function kline(ctx, pts, w, col, seed = 0, closed = false) {
    if (!pts || pts.length < 2) return;
    let P = pts;
    if (closed) P = pts.concat([pts[0]]);
    P = G.resample(P, 4);
    if (P.length < 2) return;
    const n = P.length;
    const poly = G.tube(P, (u) => {
      const e = closed ? 1 : Math.min(1, u * 12, (1 - u) * 12);
      return w * (0.55 + 0.8 * PEL.noise(u * n * 0.12 + seed * 3.1, seed)) * (0.35 + 0.65 * e);
    });
    C.path(ctx, poly, true);
    ctx.fillStyle = col;
    ctx.fill();
  }
  function fillP(ctx, pts, fill, dx = 0, dy = 0) {
    ctx.save();
    ctx.translate(dx, dy);
    C.path(ctx, pts, true);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  }
  // bokashi: a soft gradient printed inside a shape (by clipping)
  function bokashi(ctx, pts, x0, y0, x1, y1, col, a0, a1, dx = 0, dy = 0) {
    ctx.save();
    ctx.translate(dx, dy);
    C.path(ctx, pts, true);
    ctx.clip();
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    const [r, gg, b] = hexRgb(col);
    g.addColorStop(0, `rgba(${r},${gg},${b},${a0})`);
    g.addColorStop(1, `rgba(${r},${gg},${b},${a1})`);
    ctx.fillStyle = g;
    const bb = G.bounds(pts);
    ctx.fillRect(bb.x0 - 4, bb.y0 - 4, bb.w + 8, bb.h + 8);
    ctx.restore();
  }

  // ------------------------------------------------------------- claws -----
  // fractal foam finger: centreline curling as it goes, branching into smaller claws
  function clawTree(base, ang, len, curl, w, depth, out, seed) {
    const n = 9, cl = [base];
    let a = ang, p = base;
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      a += curl * Math.pow(u, 1.6) * 0.42;
      p = [p[0] + Math.cos(a) * len / n, p[1] + Math.sin(a) * len / n];
      cl.push(p);
    }
    out.push({ cl, w });
    if (depth <= 0) return;
    const br = [[0.3, 1], [0.55, -1], [0.75, 1]];
    for (let i = 0; i < br.length - (depth === 1 ? 1 : 0); i++) {
      const [f, sd] = br[i];
      const idx = Math.max(1, Math.floor(f * n));
      const q = cl[idx], qa = Math.atan2(cl[idx + 1][1] - cl[idx - 1][1], cl[idx + 1][0] - cl[idx - 1][0]);
      const h = PEL.hash(seed, i, depth);
      clawTree(q, qa + sd * (0.55 + h * 0.3), len * (0.42 + h * 0.15) * (1 - f * 0.4), curl * 1.25, w * (0.5 - f * 0.15), depth - 1, out, seed * 3 + i + 1);
    }
  }
  function drawClaws(ctx, list, fillCol, keyCol, dx, dy) {
    // print the foam block (offset), then the keyline over it — batched in one path
    const path = new Path2D();
    for (const f of list) {
      const poly = G.tube(f.cl, (u) => f.w * Math.pow(1 - u, 0.75) + 0.4);
      path.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i++) path.lineTo(poly[i][0], poly[i][1]);
      path.closePath();
    }
    ctx.save();
    ctx.translate(dx, dy);
    ctx.fillStyle = fillCol;
    ctx.fill(path, 'nonzero');
    ctx.restore();
    ctx.strokeStyle = keyCol;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.stroke(path);
  }

  // ---------------------------------------------------------- the wave -----
  function curlAt(t) { return M.lerp(0.45, 1, E.outBack(M.inv(-0.6, 1.25, t), 1.2)); }
  function reachAt(t) { return E.outCubic(M.inv(6.5, 6.95, t)) * (1 - 0.7 * E.inOutSine(M.inv(7.1, 8.2, t))); }
  function waveShift(t) { return [-290 * E.outCubic(M.inv(6.75, 7.75, t)) - 130 * E.inOutSine(M.inv(7.75, 10.2, t)), 36 * E.outCubic(M.inv(6.8, 7.8, t))]; }
  function waveGeom(t) {
    const c = curlAt(t), r = reachAt(t);
    const CT = [372 + 20 * c, 128 - 26 * c];
    const LT = [920 + 120 * c + 40 * r, 300 + 34 * c + 120 * r];
    const back = G.spline([[-70, 930], [20, 840], [110, 580], [200, 380], [290, 230], CT], 10);
    const lipO = G.spline([CT, [540 + 50 * c, 96 - 14 * c], [720 + 80 * c, 120 - 6 * c], [860 + 110 * c, 190 + 10 * c + 30 * r], LT], 12);
    const lipI = G.spline([LT, [880 + 90 * c + 30 * r, 288 + 22 * c + 70 * r], [760 + 50 * c, 256 + 6 * c + 20 * r], [650 + 10 * c, 290], [586, 400], [566, 560], [578, 700], [616, 800], [690, 856]], 10);
    const outer = G.resample(back.concat(lipO.slice(1)), 9);
    const inner = G.resample(lipI.slice().reverse(), 9);
    // correspondence by normalised arc length
    const N = 120;
    const at = (pts, u) => G.partial(pts, Math.max(0.0001, u)).slice(-1)[0];
    const O = [], I = [];
    for (let i = 0; i <= N; i++) { O.push(at(outer, i / N)); I.push(at(inner, i / N)); }
    const body = outer.concat(inner.slice().reverse()).concat([[690, 930]]);
    return { c, r, CT, LT, O, I, N, body, outer, inner };
  }
  const lerpLine = (g, f, i0 = 0, i1 = g.N) => { const out = []; for (let i = i0; i <= i1; i++) out.push(M.mix2(g.O[i], g.I[i], typeof f === 'function' ? f(i) : f)); return out; };

  function drawBigWave(ctx, t, g) {
    const pr = pat(ctx, 'prussian');
    // body (offset block), bokashi deepening into the hollow
    fillP(ctx, g.body, pat(ctx, 'mid'), 2, 1);
    const fr = [0.16, 0.36, 0.56, 0.76];
    fr.forEach((f, k) => {
      const band = lerpLine(g, f).concat(g.I.slice().reverse());
      ctx.globalAlpha = 0.5;
      fillP(ctx, band.concat([[690, 930], [g.I[0][0], 930]]), k < 2 ? pr : pat(ctx, 'deep'), 2, 1);
      ctx.globalAlpha = 1;
    });
    // pale blue highlight along the outer back
    const hl = lerpLine(g, 0.0, 10, 90).concat(lerpLine(g, (i) => 0.1 + 0.04 * Math.sin(i * 0.5), 10, 90).reverse());
    fillP(ctx, hl, pat(ctx, 'pale'), -1, 1);
    // striations: white lines and pale blue lines following the form
    ctx.save();
    C.path(ctx, g.body, true);
    ctx.clip();
    const lines = [0.13, 0.21, 0.27, 0.36, 0.42, 0.52, 0.57, 0.67, 0.8, 0.88];
    ctx.lineCap = 'round';
    lines.forEach((f, k) => {
      const pts = lerpLine(g, (i) => f + 0.012 * Math.sin(i * 0.35 + k + t * 1.4), 6, g.N - 8);
      const white = k % 3 !== 2;
      ctx.beginPath();
      let on0 = false;
      for (let i = 0; i < pts.length; i++) {
        const on = PEL.noise(i * 0.22 + k * 5.3, k) > 0.28;
        if (on) { on0 ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]); }
        on0 = on;
      }
      ctx.strokeStyle = white ? 'rgba(238,236,224,0.92)' : 'rgba(157,191,210,0.9)';
      ctx.lineWidth = white ? 2.0 : 2.5;
      ctx.stroke();
    });
    ctx.restore();
    // foam band along the crest + lip, scalloped
    const i0 = 52;
    const foamIn = lerpLine(g, (i) => 0.14 + 0.08 * Math.abs(Math.sin(i * 0.7 + 0.3)) + (i - i0) / (g.N - i0) * 0.22, i0, g.N);
    const foam = g.O.slice(i0).concat(foamIn.slice().reverse());
    fillP(ctx, foam, pat(ctx, 'foam'), -1, 2);
    ctx.save();
    C.path(ctx, foam, true);
    ctx.clip();
    ctx.strokeStyle = 'rgba(61,108,158,0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = i0 + 2; i < g.N - 2; i += 2) {
      for (const f of [0.35, 0.7]) {
        const a = g.O[i], b = foamIn[i - i0];
        const p = M.mix2(a, b, f + 0.1 * Math.sin(i * 1.7));
        const rr = 3.5 + (i % 3);
        ctx.moveTo(p[0] + Math.cos(0.2) * rr, p[1] + Math.sin(0.2) * rr);
        ctx.arc(p[0], p[1], rr, 0.2, Math.PI - 0.2);
      }
    }
    ctx.stroke();
    ctx.restore();
    kline(ctx, foamIn, 1.6, COL.keyW, 11);
    // keyline of the wave body
    kline(ctx, g.outer, 2.6, COL.keyW, 3);
    kline(ctx, g.inner, 2.4, COL.keyW, 5);
    // claws along the lip: fractal foam fingers that wriggle (and reach at 6.6)
    const claws = [];
    const nC = 12;
    for (let k = 0; k < nC; k++) {
      const u = 0.52 + 0.48 * Math.pow(k / (nC - 1), 0.9);
      const i = Math.min(g.N - 1, Math.floor(u * g.N));
      const p = M.mix2(g.O[i], foamIn[Math.max(0, i - i0)] || g.O[i], 0.35);
      const q = g.O[Math.min(g.N, i + 1)], pp = g.O[i - 1];
      const tan = Math.atan2(q[1] - pp[1], q[0] - pp[0]);
      const out = tan - Math.PI / 2; // outward (left of travel)
      const kk = k / (nC - 1);
      const wig = Math.sin(t * 3.1 + k * 1.7) * 0.1 + Math.sin(t * 5.3 + k) * 0.04;
      const ang = M.lerp(tan, out, 0.5) + wig + g.r * 0.6 * kk;
      const len = (44 + 84 * Math.pow(kk, 0.8)) * (0.5 + 0.5 * g.c) * (1 + g.r * 0.6 * kk) * (0.85 + PEL.hash(k, 3) * 0.3);
      clawTree(p, ang, len, 1.7 + Math.sin(t * 2.3 + k) * 0.25 - g.r * 0.7, 12 + 9 * kk, 2, claws, k + 1);
    }
    // hanging fingers from the underside of the lip tip, dripping into the hollow
    for (let k = 0; k < 6; k++) {
      const i = g.N - 2 - k * 3;
      const p = M.mix2(g.O[i], g.I[i], 0.85);
      const ang = Math.PI * 0.55 + k * 0.12 + Math.sin(t * 2.7 + k * 2) * 0.12 - g.r * 0.3;
      clawTree(p, ang, (34 + k * 7) * (1 + g.r * 0.9), -1.4, 10, 2, claws, 40 + k);
    }
    drawClaws(ctx, claws, pat(ctx, 'foam'), COL.keyW, -1, 2);
    // spray: foam droplets thrown off the lip and falling (analytic)
    const spray = new Path2D();
    for (let k = 0; k < 70; k++) {
      const life = 1.4, t0 = PEL.hash(k, 1) * life;
      const age = ((t - t0) % life + life) % life;
      const i = Math.floor((0.55 + PEL.hash(k, 2) * 0.45) * g.N);
      const p = g.O[Math.min(g.N, i)];
      const vx = 40 + PEL.hash(k, 3) * 120, vy = -60 - PEL.hash(k, 4) * 80;
      const x = p[0] + vx * age, y = p[1] + vy * age + 220 * age * age;
      const rr = 2 + PEL.hash(k, 5) * 4.5;
      spray.moveTo(x + rr, y);
      spray.arc(x, y, rr, 0, TAU);
    }
    ctx.fillStyle = pat(ctx, 'foam');
    ctx.fill(spray);
    ctx.strokeStyle = COL.keyW;
    ctx.lineWidth = 1.1;
    ctx.stroke(spray);
  }

  // --------------------------------------------------------- the sea -----
  function surfY(x) {
    // static swell profile; flat under the anchor
    return AY - 18 * Math.exp(-Math.pow((x - 1200) / 80, 2)) + 46 * Math.exp(-Math.pow((x - 1500) / 170, 2)) - 10 * Math.exp(-Math.pow((x - 1840) / 120, 2));
  }
  // a row of mid-ground crests between the horizon and the riding swell
  function drawMidCrests(ctx, t, scroll) {
    const sp = 150, sc = scroll * 0.45, off = ((sc % sp) + sp) % sp;
    for (let x0 = 600 - off; x0 < W + sp; x0 += sp) {
      const k = Math.round((x0 + sc) / sp);
      const jx = (PEL.hash(k, 5) - 0.5) * 60, xc = x0 + jx;
      const h = 10 + PEL.hash(k, 7) * 18, w2 = 50 + PEL.hash(k, 8) * 30, y0 = 836 + PEL.hash(k, 9) * 6;
      const hump = G.spline([[xc - w2, y0 + 4], [xc - w2 * 0.4, y0 - h * 0.6], [xc, y0 - h], [xc + w2 * 0.35, y0 - h * 0.8], [xc + w2 * 0.7, y0 - h * 0.25], [xc + w2, y0 + 4]], 5);
      fillP(ctx, hump.concat([[xc + w2, y0 + 20], [xc - w2, y0 + 20]]), pat(ctx, 'mid'), 2, 1);
      if (h > 16) {
        const cap = G.spline([[xc - 12, y0 - h * 0.8], [xc, y0 - h], [xc + 18, y0 - h * 0.86], [xc + 28, y0 - h * 0.55], [xc + 12, y0 - h * 0.68], [xc - 2, y0 - h * 0.6]], 4, true);
        fillP(ctx, cap, pat(ctx, 'foam'), -1, 1);
      }
      C.stroke(ctx, hump, COL.keyW, 1.6);
    }
  }
  function drawNearSea(ctx, t, scroll) {
    const top = [];
    for (let x = -40; x <= W + 20; x += 8) top.push([x, surfY(x) + Math.sin(x * 0.045 - scroll * 0.05) * 1.6]);
    const poly = top.concat([[W + 20, H + 10], [-40, H + 10]]);
    fillP(ctx, poly, pat(ctx, 'prussian'), 2, 1);
    bokashi(ctx, poly, 0, 860, 0, 1080, COL.pale, 0, 0.7, 2, 1);
    // net of white lines parallel to the surface, scrolling past
    ctx.save();
    C.path(ctx, poly, true);
    ctx.clip();
    ctx.lineCap = 'round';
    for (let k = 0; k < 9; k++) {
      const off = 22 + k * k * 3.2 + k * 10;
      ctx.beginPath();
      let pen = false;
      for (let x = -40; x <= W + 30; x += 10) {
        const sx = x + scroll * (1 + k * 0.15);
        const y = surfY(x) + off + Math.sin(sx * 0.03 + k) * (3 + k);
        const on = PEL.noise(sx * 0.012 + k * 7, k) > 0.33;
        if (on) { pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; } else pen = false;
      }
      ctx.strokeStyle = k % 2 ? 'rgba(238,236,224,0.85)' : 'rgba(207,223,224,0.8)';
      ctx.lineWidth = 1.9 - k * 0.05;
      ctx.stroke();
    }
    ctx.restore();
    // foam line the pelican rides on, scalloped underneath
    const foamB = top.map(([x, y], i) => [x, y + 7 + 5 * Math.abs(Math.sin((x + scroll * 1.2) * 0.05))]);
    fillP(ctx, top.concat(foamB.slice().reverse()), pat(ctx, 'foam'), -1, 1);
    kline(ctx, foamB, 1.3, COL.keyW, 22);
    kline(ctx, top, 2.4, COL.keyW, 21);
    // the swell ahead curls with claws
    const curls = [];
    for (let k = 0; k < 5; k++) {
      const x = 1168 + k * 14, y = surfY(x) - 2;
      clawTree([x, y], -Math.PI * 0.62 + k * 0.16 + Math.sin(t * 3 + k) * 0.1, 30 + (k % 2) * 10, 1.9, 8, 1, curls, k + 100);
    }
    drawClaws(ctx, curls, pat(ctx, 'foam'), COL.keyW, -1, 1);
  }
  // front swell covering the bottom of the boat, bottom-right
  function frontY(x, scroll) {
    const base = 930 - 34 * Math.exp(-Math.pow((x - 1560) / 260, 2)) + Math.sin((x + scroll * 1.4) * 0.03) * 3;
    return M.lerp(1050, base, M.smooth(1090, 1290, x));
  }
  function drawFrontSwell(ctx, t, scroll) {
    const top = [];
    for (let x = 1080; x <= W + 20; x += 8) top.push([x, frontY(x, scroll)]);
    const poly = top.concat([[W + 20, H + 10], [1080, H + 10]]);
    fillP(ctx, poly, pat(ctx, 'prussian'), 2, 1);
    bokashi(ctx, poly, 0, 900, 0, 1080, COL.deep, 0, 0.7, 2, 1);
    ctx.save();
    C.path(ctx, poly, true);
    ctx.clip();
    for (let k = 0; k < 5; k++) {
      const pts = top.map(([x, y]) => [x, y + 18 + k * 22 + Math.sin((x + scroll * 1.6) * 0.025 + k) * 4]);
      C.stroke(ctx, pts, 'rgba(238,236,224,0.8)', 1.7);
    }
    ctx.restore();
    const fz = top.filter(([x]) => x > 1230);
    const foamTop = fz.map(([x, y]) => [x, y + 9 + Math.abs(Math.sin(x * 0.06)) * 6]);
    fillP(ctx, fz.concat(foamTop.slice().reverse()), pat(ctx, 'foam'), -1, 1);
    kline(ctx, top, 2.4, COL.keyW, 31);
    kline(ctx, foamTop, 1.4, COL.keyW, 32);
    const curls = [];
    for (let k = 0; k < 8; k++) {
      const x = ((k * 97 - scroll * 1.4) % 680 + 680) % 680 + 1250;
      clawTree([x, frontY(x, scroll)], -Math.PI * 0.75 + Math.sin(t * 3 + k) * 0.1, 30 + PEL.hash(k, 4) * 18, 2, 8, 1, curls, k + 200);
    }
    drawClaws(ctx, curls, pat(ctx, 'foam'), COL.keyW, -1, 1);
  }
  // the small Fuji-shaped wave in the foreground, bottom-left
  function drawSmallWave(ctx, t, dx) {
    ctx.save();
    ctx.translate(dx * 0.6, 0);
    const bob = Math.sin(t * 1.6) * 6;
    const crest = [250, 878 + bob];
    const outer = G.spline([[-60, 1100], [40, 1000], [150, 920], crest, [360, 905 + bob], [470, 950], [560, 1010], [620, 1100]], 10);
    fillP(ctx, outer, pat(ctx, 'prussian'), 2, 1);
    bokashi(ctx, outer, 0, 880, 0, 1080, COL.deep, 0.1, 0.8, 2, 1);
    ctx.save();
    C.path(ctx, outer, true);
    ctx.clip();
    for (let k = 1; k < 7; k++) {
      const pts = outer.slice(1, -1).map(([x, y]) => [x + (x - 250) * 0.02 * k, y + k * 18]);
      kline(ctx, pts, 1.7, 'rgba(238,236,224,0.85)', 60 + k);
    }
    ctx.restore();
    // snow-cap of foam on the crest (mirrors Fuji)
    const cap = G.spline([[120, 940], [190, 902 + bob], crest, [320, 900 + bob], [400, 930 + bob * 0.5], [330, 922], [290, 934], [250, 920], [210, 936], [160, 944]], 6, true);
    fillP(ctx, cap, pat(ctx, 'foam'), -1, 2);
    kline(ctx, cap, 1.6, COL.keyW, 66, true);
    kline(ctx, outer.slice(1, -1), 2.6, COL.keyW, 67);
    const curls = [];
    for (let k = 0; k < 7; k++) clawTree([180 + k * 34, 930 - Math.abs(3 - k) * 6 + bob], -Math.PI * 0.5 - 0.5 + k * 0.17 + Math.sin(t * 3 + k) * 0.1, 26 + k % 3 * 8, k < 4 ? -1.8 : 1.8, 6, 1, curls, 300 + k);
    drawClaws(ctx, curls, pat(ctx, 'foam'), COL.keyW, -1, 2);
    ctx.restore();
  }

  // ---------------------------------------------------------- boats -----
  // oshiokuri-bune with a row of crouching rowers. look: 0 = bowed rowing, 1 = heads turned
  function drawBoat(ctx, B, t, look, target, salute) {
    const { x, y, len, rot, s, n, seed } = B;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(s, s);
    const L = len / s, half = L / 2;
    const hull = G.spline([[-half, -54], [-half + 26, -34], [-half + 80, -22], [half - 50, -20], [half - 4, -30], [half - 10, -4], [half - 60, 10], [-half + 90, 10], [-half + 30, -10]], 6, true);
    const inner = G.spline([[-half + 40, -32], [-half + 90, -27], [half - 50, -25], [half - 16, -30], [half - 46, -18], [-half + 90, -18]], 5, true);
    const tg = target ? (() => { const dx = target[0] - x, dy = target[1] - y, c = Math.cos(-rot), sn = Math.sin(-rot); return [(dx * c - dy * sn) / s, (dx * sn + dy * c) / s]; })() : [-400, -400];
    fillP(ctx, inner, pat(ctx, 'hullIn'), -1.5, 1.5);
    const oars = [];
    for (let i = 0; i < n; i++) {
      const rx = -half + 120 + i * (L - 200) / (n - 1);
      const stroke = Math.sin(t * 4.2 + seed) * (1 - look * 0.8);
      const lean = stroke * 5;
      const sal = salute && i === salute.i ? salute.k : 0;
      const up = look * 8 + sal * 10;
      // crouched torso: rounded back, leaning toward the bow
      const torso = G.spline([[rx + 18, -24], [rx + 20, -40 - up * 0.4], [rx + 8 + lean, -60 - up], [rx - 10 + lean, -64 - up], [rx - 24 + lean, -50 - up * 0.6], [rx - 20, -30], [rx - 8, -22]], 4, true);
      fillP(ctx, torso, '#6b83ab', 1.5, 1);
      C.stroke(ctx, [[rx + 12, -30], [rx + 4 + lean, -54 - up]], 'rgba(240,236,222,0.85)', 2.2); // white seam of the jacket
      C.stroke(ctx, torso, COL.key, 1.5, true);
      // arms reaching to the oar loom
      const hand = [rx - 20 + lean * 1.4, -38 - sal * 40];
      C.stroke(ctx, [[rx - 6 + lean, -54 - up], [rx - 14 + lean, -44 - sal * 30], hand], COL.indigo, 5);
      // oar: through the gunwale into the water, or raised in salute
      const oa = 1.05 + stroke * 0.25;
      let tip = [hand[0] + Math.cos(oa) * 120, hand[1] + Math.sin(oa) * 120];
      if (sal > 0) tip = M.mix2(tip, [hand[0] + 10, hand[1] - 170], E.outBack(sal));
      oars.push([hand, tip, sal]);
      // head
      const hc = [rx - 20 + lean + look * 6, -74 - up * 1.1];
      const rr = 12.5;
      const fa = Math.atan2(tg[1] - hc[1], tg[0] - hc[0]);
      const faceA = M.lerp(Math.PI * 0.72, fa, look);
      const fw = M.lerp(0.5, 1.9, look);
      ctx.save();
      ctx.translate(1.2, 0.8);
      ctx.beginPath();
      ctx.arc(hc[0], hc[1], rr, 0, TAU);
      ctx.fillStyle = COL.skin;
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(hc[0] - Math.cos(faceA) * rr * 0.15, hc[1] - Math.sin(faceA) * rr * 0.15);
      ctx.arc(hc[0], hc[1], rr + 0.6, faceA + fw, faceA + TAU - fw);
      ctx.closePath();
      ctx.fillStyle = COL.key;
      ctx.fill();
      ctx.beginPath(); // topknot
      ctx.ellipse(hc[0] - Math.cos(faceA) * rr * 0.85, hc[1] - Math.sin(faceA) * rr * 0.85 - 6, 6, 3.2, faceA + 0.3, 0, TAU);
      ctx.fill();
      if (look > 0.25) {
        const fx = hc[0] + Math.cos(faceA) * rr * 0.45, fy = hc[1] + Math.sin(faceA) * rr * 0.45;
        const px = -Math.sin(faceA), py = Math.cos(faceA);
        for (const e of [-1, 1]) { ctx.beginPath(); ctx.arc(fx + px * e * 4.2 - Math.cos(faceA) * 1.5, fy + py * e * 4.2 - 3, 1.7, 0, TAU); ctx.fill(); }
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(faceA) * 1.5, fy + 4.5, 2, 2.6 * look, 0, 0, TAU);
        ctx.strokeStyle = COL.key;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(hc[0], hc[1], rr, 0, TAU);
      ctx.strokeStyle = COL.key;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    // hull (near side), then the oars over the gunwale
    fillP(ctx, hull, pat(ctx, 'hull'), -1.5, 1.5);
    bokashi(ctx, hull, 0, -30, 0, 12, '#b89a5e', 0, 0.6, -1.5, 1.5);
    kline(ctx, G.spline([[-half + 26, -30], [-half + 80, -18], [half - 50, -16], [half - 8, -26]], 6), 3.2, COL.key, seed + 90);
    kline(ctx, G.spline([[-half + 40, -6], [0, 0], [half - 30, -6]], 6), 1.4, COL.key, seed + 93);
    kline(ctx, hull, 2.3, COL.key, seed + 91, true);
    for (const [h, tp, sal] of oars) {
      C.stroke(ctx, [h, tp], COL.key, 3.2);
      if (sal < 0.05) C.stroke(ctx, [M.mix2(h, tp, 0.8), [tp[0] + 4, tp[1] + 10]], COL.key, 7);
    }
    ctx.restore();
  }

  // -------------------------------------------------------- background ---
  function makeBG() {
    const c = C.make(W, H), x = c.getContext('2d');
    x.fillStyle = x.createPattern(TILES.paper, 'repeat');
    x.fillRect(0, 0, W, H);
    // sky printed in a pale block with a grey bokashi band at the top
    x.fillStyle = x.createPattern(TILES.sky, 'repeat');
    x.save(); x.translate(1, -1); x.fillRect(0, 0, W, 800); x.restore();
    const g = x.createLinearGradient(0, 0, 0, 360);
    g.addColorStop(0, 'rgba(78,72,66,0.92)');
    g.addColorStop(0.3, 'rgba(92,86,78,0.62)');
    g.addColorStop(1, 'rgba(110,100,90,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, W, 360);
    // bokashi wiped unevenly: a few horizontal streaks
    for (let i = 0; i < 9; i++) {
      x.fillStyle = `rgba(80,74,68,${0.04 + PEL.hash(i, 3) * 0.05})`;
      x.fillRect(0, 230 + i * 14 + PEL.hash(i, 4) * 10, W, 4 + PEL.hash(i, 5) * 8);
    }
    // grain over the sky
    x.save();
    x.globalAlpha = 0.25;
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = x.createPattern(TILES.paper, 'repeat');
    x.fillRect(0, 0, W, 800);
    x.restore();
    // haze at the horizon
    const hz = x.createLinearGradient(0, 660, 0, 790);
    hz.addColorStop(0, 'rgba(200,190,170,0)');
    hz.addColorStop(1, 'rgba(160,150,140,0.25)');
    x.fillStyle = hz;
    x.fillRect(0, 660, W, 130);
    // Mount Fuji
    const fuji = G.spline([[1270, 790], [1340, 730], [1400, 676], [1436, 636], [1446, 630], [1462, 632], [1472, 628], [1484, 638], [1520, 680], [1580, 734], [1650, 790]], 8, true);
    fillP(x, fuji, x.createPattern(TILES.fujiBlue, 'repeat'), 2, 1);
    bokashi(x, fuji, 0, 640, 0, 790, COL.pale, 0, 0.85, 2, 1);
    const snow = G.spline([[1404, 672], [1436, 636], [1446, 630], [1462, 632], [1472, 628], [1484, 638], [1514, 672], [1500, 676], [1494, 690], [1484, 674], [1472, 692], [1462, 676], [1452, 698], [1440, 678], [1428, 690], [1418, 676]], 5, true);
    fillP(x, snow, x.createPattern(TILES.foam, 'repeat'), -1, 1);
    kline(x, snow.slice(5), 1.2, COL.keyW, 701);
    kline(x, fuji.slice(0, -2), 2, COL.keyW, 702);
    // far sea + distant little waves
    const far = [];
    for (let px = 0; px <= W; px += 10) far.push([px, 782 + Math.sin(px * 0.03) * 3]);
    const farP = far.concat([[W, H], [0, H]]);
    fillP(x, farP, x.createPattern(TILES.pale, 'repeat'), 1, 1);
    bokashi(x, farP, 0, 780, 0, 860, COL.prussian, 0.15, 0.85, 1, 1);
    kline(x, far, 1.6, COL.keyW, 703);
    for (let k = 0; k < 28; k++) {
      const px = 20 + k * 70 + PEL.hash(k, 2) * 30, py = 790 + PEL.hash(k, 3) * 26;
      const crest = G.spline([[px - 26, py + 6], [px - 8, py - 6], [px + 6, py - 8], [px + 18, py - 2], [px + 26, py + 6]], 5);
      fillP(x, crest.concat([[px + 26, py + 10], [px - 26, py + 10]]), x.createPattern(TILES.foam, 'repeat'), -1, 1);
      kline(x, crest, 1.3, COL.keyW, 720 + k);
    }
    // title cartouche (upper left) — parody of 冨嶽三十六景
    const cx0 = 44, cy0 = 34, cw = 138, ch = 372;
    x.save();
    x.translate(2, 1);
    x.fillStyle = x.createPattern(TILES.cart, 'repeat');
    x.fillRect(cx0, cy0, cw, ch);
    x.restore();
    x.strokeStyle = COL.key;
    x.lineWidth = 2.6;
    x.strokeRect(cx0, cy0, cw, ch);
    x.lineWidth = 1.1;
    x.strokeRect(cx0 + 6, cy0 + 6, cw - 12, ch - 12);
    const txt = C.make(cw + 120, ch), tx = txt.getContext('2d');
    T.vertical(tx, '鵜鶘三十六景', cw - 38, 22, { size: 44, font: 'serif', weight: 900, color: COL.key, gap: 54 });
    T.vertical(tx, '神奈川沖浪裏', 42, 30, { size: 36, font: 'serif', weight: 700, color: COL.key, gap: 52 });
    // signature cartouche
    T.vertical(tx, '鵜鶘改為一筆', cw + 52, 22, { size: 27, font: 'serif', weight: 700, color: COL.key, gap: 33 });
    // eat the type a little: woodblock wear
    const wear = C.make(64, 64), wx = wear.getContext('2d'), wi = wx.createImageData(64, 64), r = PEL.rng(55);
    for (let i = 0; i < wi.data.length; i += 4) wi.data[i + 3] = r() < 0.07 ? 255 : 0;
    wx.putImageData(wi, 0, 0);
    tx.globalCompositeOperation = 'destination-out';
    tx.fillStyle = tx.createPattern(wear, 'repeat');
    tx.fillRect(0, 0, txt.width, txt.height);
    x.drawImage(txt, cx0, cy0);
    // signature cartouche frame + seal
    x.strokeStyle = COL.key;
    x.lineWidth = 1.4;
    x.strokeRect(cx0 + cw + 28, cy0 + 8, 48, 214);
    x.fillStyle = COL.seal;
    x.fillRect(cx0 + cw + 32, cy0 + 234, 40, 40);
    T.vertical(x, '外賣', cx0 + cw + 52, cy0 + 236, { size: 17, font: 'serif', weight: 900, color: '#f3e9cf', gap: 18 });
    return c;
  }

  // ------------------------------------------------------- the pelican ----
  const BLOCK = {
    // colour block per role: [tile, dx, dy]
    body: ['body', 2, -1], neck: ['body', 2, -1], head: ['body', 2, -1], tail: ['body', 2, -1], crest: ['body', 2, -1], thigh: ['body', 2, -1], thighFar: ['grey', 2, -1], lid: ['body', 2, -1],
    wing: ['wing', 1, 1.5], featherLine: null,
    wingtip: ['sumi', 0, 0], pupil: ['sumi', 0, 0], tire: null, hub: ['sumi', 0, 0], pedal: ['sumi', 0, 0], pedalFar: ['sumi', 0, 0],
    beak: ['beak', -2, 1], beakTip: ['beakD', -2, 1], pouch: ['pouch', 2, 2],
    leg: ['leg', -1, -2], foot: ['leg', -1, -2], legFar: ['legD', -1, -2], footFar: ['legD', -1, -2],
    saddle: ['saddle', 1, 1], bell: ['bell', -1, 1], eyeWhite: ['foam', 0, 0], glint: ['foam', 0, 0],
    fish: ['fishB', 1, -1],
  };
  const SOFT = new Set(['body', 'neck', 'wing', 'tail', 'thigh', 'head']);
  const HEADSET = new Set(['fish', 'pouch', 'pouchLine', 'crest', 'head', 'beak', 'beakLine', 'beakTip', 'eyeWhite', 'pupil', 'glint', 'lid', 'eyeLine']);
  function printPelican(ctx, o, extra = {}) {
    const { parts, info } = PEL.pelican.parts(o);
    const D = extra.headD || [0, 0];
    // re-route head group + rebuild a stretched neck when the head shoots out
    let list = parts;
    if (D[0] || D[1]) {
      list = parts.map((p) => (HEADSET.has(p.role) ? { ...p, pts: p.pts.map(([a, b]) => [a + D[0], b + D[1]]) } : p));
      const base = [34, -294], hc = [info.headCenter[0] + D[0], info.headCenter[1] + D[1]];
      const end = [hc[0] - 10, hc[1] + 14];
      const cl = G.cubic(base, [base[0] + 52, base[1] - 30], [end[0] - 70, end[1] + 50], end, 26);
      const neck = G.tube(cl, (u) => 52 - 20 * u);
      list = list.map((p) => (p.role === 'neck' ? { ...p, pts: neck } : p));
    }
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // 1) the background blocks were carved around the bird: paper shows in a thin gap
    ctx.save();
    ctx.translate(-2.5, -1.5);
    ctx.fillStyle = COL.paper;
    ctx.strokeStyle = COL.paper;
    ctx.lineWidth = 5;
    for (const p of list) {
      if (p.fill && !['glint', 'bodyShade'].includes(p.role)) { C.path(ctx, p.pts, true); ctx.fill(); ctx.stroke(); }
      else if (p.line && ['tire', 'frame', 'bar', 'crank', 'crankFar', 'chain', 'chainring', 'spoke', 'rim'].includes(p.role)) { C.path(ctx, p.pts, !!p.closed); ctx.lineWidth = p.w + 5; ctx.stroke(); }
    }
    ctx.restore();
    // 2) colour blocks + keyblock, part by part (back to front)
    for (const p of list) {
      const r = p.role;
      if (r === 'bodyShade' || r === 'glint') continue;
      if (p.line) {
        // linear parts are cut in the keyblock (or a colour line for the frame)
        let col = COL.key, w = p.w;
        if (r === 'frame' || r === 'bar' || r === 'crank' || r === 'crankFar') {
          ctx.save();
          ctx.translate(1.5, 1);
          C.path(ctx, p.pts, !!p.closed);
          ctx.strokeStyle = pat(ctx, r === 'crankFar' ? 'sumi' : 'frame');
          ctx.lineWidth = w;
          ctx.stroke();
          ctx.restore();
          kline(ctx, G.tube(p.pts, w), 1.3, COL.key, w * 7, true);
          continue;
        }
        if (r === 'rim') { col = COL.rim; w = 2.4; }
        if (r === 'spoke') w = 1.1;
        if (r === 'tire') w = p.w * 0.9;
        if (r === 'featherLine' || r === 'pouchLine' || r === 'beakLine') w = 1.6;
        if (r === 'chain' || r === 'chainring') w = 1.8;
        if (r === 'eyeLine') w = 2.4;
        if (r === 'rim') { C.path(ctx, p.pts, true); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); continue; }
        kline(ctx, p.pts, w, col, (p.pts[0][0] * 13) | 0, !!p.closed);
        continue;
      }
      const b = BLOCK[r];
      const tile = b ? b[0] : 'body', dx = b ? b[1] : 0, dy = b ? b[2] : 0;
      if (r === 'pouch') {
        // peach pouch printed opaque, the fish only shows as a darker swelling inside
        fillP(ctx, p.pts, pat(ctx, 'pouch'), dx, dy);
        if (o.fish && info.fishBody) {
          const fb = info.fishBody.map(([a, c]) => [a + D[0], c + D[1]]);
          ctx.save();
          C.path(ctx, p.pts, true);
          ctx.clip();
          fillP(ctx, fb, 'rgba(196,120,96,0.35)', dx, dy);
          ctx.restore();
        }
        bokashi(ctx, p.pts, 0, G.bounds(p.pts).y0, 0, G.bounds(p.pts).y1, '#c97a5e', 0, 0.55, dx, dy);
        kline(ctx, p.pts, 2.2, COL.key, 77, true);
        continue;
      }
      if (r === 'fish') {
        // only the tail is visible (it sticks out of the beak); body hidden by the pouch
        fillP(ctx, p.pts, pat(ctx, 'fishB'), dx, dy);
        kline(ctx, p.pts, 1.6, COL.key, 78, true);
        continue;
      }
      fillP(ctx, p.pts, pat(ctx, tile), dx, dy);
      if (SOFT.has(r)) {
        const bb = G.bounds(p.pts);
        bokashi(ctx, p.pts, 0, bb.y0 + bb.h * 0.35, 0, bb.y1, COL.grey, 0, r === 'wing' ? 0.45 : 0.62, dx + 1, dy + 2);
      }
      if (r === 'beak') {
        const bb = G.bounds(p.pts);
        bokashi(ctx, p.pts, bb.x0, 0, bb.x1, 0, COL.beakD, 0, 0.6, dx, dy);
      }
      if (r === 'eyeWhite' || r === 'pupil') { C.path(ctx, p.pts, true); ctx.fillStyle = r === 'pupil' ? COL.key : '#fbf6e8'; ctx.fill(); if (r === 'eyeWhite') kline(ctx, p.pts, 1.4, COL.key, 79, true); continue; }
      kline(ctx, p.pts, r === 'wingtip' ? 1.2 : 2.3, COL.key, (p.pts.length * 7 + r.length) | 0, true);
    }
    ctx.restore();
    return info;
  }

  // the escaping fish, printed (screen coords)
  function printFish(ctx, x, y, ang, s, flick) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(s, s);
    const body = G.spline([[-48, 0], [-30, -12], [0, -16], [28, -10], [44, 0], [28, 9], [0, 13], [-30, 9]], 6, true);
    const tail = [[40, 0], [62, -16 + flick * 6], [56, 0], [62, 16 + flick * 6]];
    fillP(ctx, tail, pat(ctx, 'fishB'), 1, -1);
    kline(ctx, tail, 1.5, COL.key, 1, true);
    fillP(ctx, body, pat(ctx, 'fishS'), 1, -1);
    bokashi(ctx, body, 0, -16, 0, 6, COL.fishB, 1, 0, 1, -1);
    // fins + scales
    const fin = [[-6, -14], [8, -24 + flick * 3], [18, -12]];
    fillP(ctx, fin, pat(ctx, 'fishB'), 1, -1);
    kline(ctx, fin, 1.2, COL.key, 2, true);
    kline(ctx, body, 1.8, COL.key, 3, true);
    kline(ctx, G.ellipse(-28, 0, 6, 11, 0, 10, -1.2, 1.2), 1.2, COL.key, 4);
    ctx.save();
    C.path(ctx, body, true);
    ctx.clip();
    ctx.strokeStyle = 'rgba(30,40,60,0.55)';
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
      ctx.beginPath();
      ctx.arc(-16 + i * 8 + (j % 2) * 4, -8 + j * 7, 3.5, -1.2, 1.2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = COL.key;
    ctx.beginPath();
    ctx.arc(-38, -3, 2.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // --------------------------------------------------------- choreography --
  const T_LEAP = 3.0, T_SNAP = 4.2;
  const FISH0 = [AX + 164, AY - 334]; // pouch centre at the anchor
  function fishArc(t) {
    const u = t - T_LEAP;
    const vx = 225, vy = -960, g = 1371;
    return [FISH0[0] + vx * u, FISH0[1] + vy * u + 0.5 * g * u * u, Math.atan2(vy + g * u, vx)];
  }
  function dashX(t) { return 180 * E.outCubic(M.inv(6.55, 7.05, t)) * (1 - E.inOutCubic(M.inv(7.45, 8.85, t))); }
  function crankT(t) { return t + 1.2 * E.inOutSine(M.inv(6.5, 8.7, t)); }

  PEL.scene({
    id: 'hokusai',
    year: 1831,
    place: '江户 · 神奈川冲浪里',
    placeEn: 'Edo · The Great Wave off Kanagawa',
    fresh: 37,
    hudDark: false,
    transitionIn: 'wipe',
    init() {
      const tiles = {
        paper: [COL.paper, 0.05], sky: [COL.sky, 0.05], prussian: [COL.prussian, 0.1], deep: [COL.deep, 0.12], mid: [COL.mid, 0.1], pale: [COL.pale, 0.07],
        foam: [COL.foam, 0.04], indigo: [COL.indigo, 0.1], jacket: ['#6b83ab', 0.1], hull: [COL.hull, 0.08], hullIn: [COL.hullIn, 0.08], skin: [COL.skin, 0.05], fujiBlue: [COL.fujiBlue, 0.1],
        body: [COL.body, 0.045], wing: ['#e9e4d6', 0.05], grey: ['#b7b6ae', 0.06], sumi: ['#232124', 0.12], beak: [COL.beak, 0.07], beakD: [COL.beakD, 0.07], pouch: [COL.pouch, 0.07],
        leg: [COL.leg, 0.08], legD: ['#b4603a', 0.08], frame: [COL.frame, 0.1], saddle: [COL.saddle, 0.1], bell: [COL.bell, 0.08], fishB: [COL.fishB, 0.1], fishS: [COL.fishS, 0.05], cart: [COL.cart, 0.06],
      };
      let sd = 1;
      for (const k in tiles) TILES[k] = grainTile(tiles[k][0], 100 + sd++ * 17, tiles[k][1]);
      BG = makeBG();
      WASHI = makeWashi();
    },
    render(ctx, t) {
      const start = this.start;
      ctx.save();
      ctx.drawImage(BG, 0, 0);
      const scroll = t * 70 + 260 * E.inOutSine(M.inv(6.5, 9.0, t)) * 1.0 + Math.max(0, t - 9.0) * 120;
      const [wdx, wdy] = waveShift(t);
      const g = waveGeom(t);
      // fish state
      let fishPos = null, fishAng = 0, inPouch = true, inBeak = false;
      if (t >= T_LEAP && t < T_SNAP) { const f = fishArc(t); fishPos = [f[0], f[1]]; fishAng = f[2]; inPouch = false; }
      if (t >= T_SNAP && t < 4.85) { inPouch = false; inBeak = true; }
      // heads of the rowers
      const look = M.smooth(4.12, 4.32, t) * (1 - M.smooth(6.1, 6.6, t));
      const lookAt = fishPos || (t >= T_SNAP ? [AX + 300, AY - 420] : null);
      // far boat (small, near the horizon)
      drawBoat(ctx, { x: 1770, y: 800 + Math.sin(t * 1.9) * 3, len: 200, rot: -0.04 + Math.sin(t * 1.9) * 0.02, s: 0.45, n: 6, seed: 3 }, t, look, lookAt, null);
      // ---- the great wave (moves with the shift)
      ctx.save();
      ctx.translate(wdx, wdy);
      drawBigWave(ctx, t, g);
      // boat on the wave's flank
      drawBoat(ctx, { x: 300, y: 690, len: 420, rot: -0.42, s: 0.82, n: 8, seed: 1 }, t, look, lookAt ? [lookAt[0] - wdx, lookAt[1] - wdy] : null, null);
      ctx.restore();
      // ---- the sea where the pelican surfs
      drawMidCrests(ctx, t, scroll);
      drawNearSea(ctx, t, scroll);
      // boat in the trough + the oar salute at 5.4
      const sal = { i: 2, k: M.smooth(5.3, 5.6, t) * (1 - M.smooth(6.3, 6.7, t)) };
      drawBoat(ctx, { x: 1500, y: 880 + Math.sin(t * 1.7 + 1) * 4, len: 470, rot: -0.05 + Math.sin(t * 1.7) * 0.025, s: 1, n: 8, seed: 2 }, t, look, lookAt, sal);
      drawFrontSwell(ctx, t, scroll);
      // ---- the pelican
      const env = M.smooth(0.7, 1.4, t) * (1 - M.smooth(8.2, 8.9, t));
      const o = {
        x: AX + dashX(t), y: AY + Math.sin(t * 2.6) * 5 * env, rot: Math.sin(t * 2.6 + 1) * 0.022 * env,
        crank: PEL.crankAt(start + crankT(t)), fish: inPouch ? 'fresh' : null, s: 1,
      };
      o.lean = 0.12 * E.outCubic(M.inv(6.55, 6.9, t)) * (1 - E.inOutSine(M.inv(7.6, 8.7, t)));
      // eyes & head
      let look2 = [0, 0], eye = 'open', headD = [0, 0], beakOpen = 0, neck = 0, headTilt = 0;
      if (t > 1.3 && t < 2.3) look2 = [-0.4, -1];
      if (t > 2.4 && t < 3.0) { look2 = [0.6, 0.9]; }
      if (t >= T_LEAP && t < T_SNAP) { eye = 'wide'; const f = fishPos; const ex = AX + 86, ey = AY - 402; const d = Math.hypot(f[0] - ex, f[1] - ey) || 1; look2 = [(f[0] - ex) / d, (f[1] - ey) / d]; }
      // the neck shoots out to catch the fish at T_SNAP
      const fS = fishArc(T_SNAP);
      const tgt = [fS[0] - (AX + dashX(T_SNAP)) - 150 - 74, fS[1] - AY - 6 + 396];
      const shoot = E.inCubic(M.inv(3.98, T_SNAP, t)) * (1 - E.inOutCubic(M.inv(4.42, 4.85, t)));
      const wind = M.pulse(t, 3.85, 0.14);
      headD = [tgt[0] * shoot - 18 * wind, tgt[1] * shoot + 8 * wind];
      neck = shoot;
      headTilt = -0.3 * shoot;
      beakOpen = M.smooth(3.9, 4.12, t) * (1 - M.smooth(4.16, T_SNAP, t)) * 0.9;
      if (t >= T_SNAP && t < 4.85) { eye = 'happy'; }
      if (t > 4.85 && t < 5.1) beakOpen = M.pulse(t, 4.95, 0.1) * 0.4; // gulp
      if (t > 6.5 && t < 7.0) { eye = 'wide'; look2 = [-1, -0.5]; }
      o.look = look2; o.eye = eye; o.neck = 0; o.headTilt = headTilt; o.beakOpen = beakOpen;
      o.pouch = inPouch ? 0.6 + 0.25 * M.pulse(t, 4.95, 0.15) : 0.15;
      o.bell = t > 7.2 && t < 7.65 ? 1 - (t - 7.2) / 0.45 : 0;
      o.blink = M.pulse(t, 0.9, 0.06) + M.pulse(t, 5.8, 0.06) + M.pulse(t, 8.3, 0.06);
      // wake foam behind the wheels (under the bike)
      {
        const curls = [];
        const sp = 1 + E.outCubic(M.inv(6.5, 6.8, t)) * (1 - M.smooth(7.6, 8.6, t)) * 1.5;
        for (let k = 0; k < 6; k++) clawTree([o.x - 130 - k * 30 * sp, AY + 2 - k * 1.5], -Math.PI * 0.82 - k * 0.05 + Math.sin(t * 6 + k) * 0.12, (26 - k * 2.5) * sp, 2.2, 7 - k * 0.6, 1, curls, 500 + k);
        for (let k = 0; k < 3; k++) clawTree([o.x + 110 + k * 16, AY + 2], -Math.PI * 0.2 + k * 0.1 + Math.sin(t * 7 + k) * 0.15, 18 * sp, -2, 5, 1, curls, 520 + k);
        drawClaws(ctx, curls, pat(ctx, 'foam'), COL.keyW, -1, 1);
      }
      // the caught fish is held crosswise in the beak tip (printed under the beak)
      const pre = PEL.pelican.parts(o).info;
      const btip = PEL.pelican.toScreen(o, [pre.beakTip[0] + headD[0], pre.beakTip[1] + headD[1]]);
      if (inBeak) printFish(ctx, btip[0] - 6, btip[1] + 4, 1.35 + Math.sin(t * 26) * 0.22, 0.8, Math.sin(t * 40));
      const info = printPelican(ctx, o, { headD });
      // fish in flight
      if (fishPos) printFish(ctx, fishPos[0], fishPos[1], fishAng + Math.sin(t * 30) * 0.15, 0.9, Math.sin(t * 34));
      // snap burst at the catch
      const sn = M.inv(T_SNAP, T_SNAP + 0.25, t);
      if (sn > 0 && sn < 1) {
        const bt = PEL.pelican.toScreen(o, [info.beakTip[0] + headD[0], info.beakTip[1] + headD[1]]);
        for (let k = 0; k < 8; k++) {
          const a = k / 8 * TAU, r0 = 26 + sn * 40, r1 = r0 + 18 * (1 - sn);
          kline(ctx, [[bt[0] + Math.cos(a) * r0, bt[1] + Math.sin(a) * r0], [bt[0] + Math.cos(a) * r1, bt[1] + Math.sin(a) * r1]], 3, COL.key, k);
        }
      }
      // spray flung when the claws slam behind the escaping pelican
      const sp = M.inv(6.75, 7.6, t);
      if (sp > 0 && sp < 1) {
        for (let k = 0; k < 40; k++) {
          const a = -Math.PI * (0.15 + PEL.hash(k, 1) * 0.7), v = 260 + PEL.hash(k, 2) * 380;
          const u = sp * 0.85;
          const x = AX - 120 + Math.cos(a) * v * u + wdx * 0.3, y = AY - 40 + Math.sin(a) * v * u + 600 * u * u;
          ctx.beginPath();
          ctx.arc(x, y, 3 + PEL.hash(k, 3) * 5, 0, TAU);
          ctx.fillStyle = pat(ctx, 'foam');
          ctx.fill();
          ctx.strokeStyle = COL.keyW;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }
      // foreground small wave
      drawSmallWave(ctx, t, wdx);
      // washi fibres over everything
      ctx.drawImage(WASHI, 0, 0);
      ctx.restore();
    },
    cues: [
      { t: 1.2, sfx: 'wave', gain: 0.7 },
      { t: 3.0, sfx: 'swish' },
      { t: 4.2, sfx: 'pop' },
      { t: 4.25, sfx: 'ooh' },
      { t: 5.4, sfx: 'pluck', gain: 0.5 },
      { t: 6.6, sfx: 'whoosh' },
      { t: 6.6, sfx: 'wave' },
      { t: 7.2, sfx: 'bell' },
    ],
  });
})();
