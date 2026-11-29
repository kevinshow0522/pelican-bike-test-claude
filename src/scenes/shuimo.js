// ============================================================================
// 南宋 · 水墨山水 (1200), after 马远 / 夏圭 — "马一角 · 夏半边".
// One corner holds an axe-cut (斧劈皴) cliff with a gnarled pine leaning over the void; the rest is
// mist, blank water and the palest far hills on warm aged silk. The pelican is painted in Song
// academy wash: graded wet washes, crisp contour accents, a pale ink-tone beak.
// Homage to 马远《寒江独钓图》: a lone fisherman whose line hangs slack. The water is 留白 and holds no
// fish, so the pelican, a born fisher, dips into the blank and pulls out a brand-new ink fish for him.
// Poem: 独钓寒江无一物 · 鹈鹕代钓一尾来. Seal: 渔隐.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = PEL.W, H = PEL.H, PI = Math.PI, TAU = M.TAU;
  const INK = '22,19,16';
  const SILK = '221,204,168';
  const WX0 = -340, WY0 = -460, WWD = 3600, WHT = 1580; // world canvas
  const V = 260; // scroll speed (world px per pedal-second)
  const BX = 2371, BY = 582, BS = 1.25; // the boat
  const CX = 330; // the cliff corner's offset in the world
  const POEM = { x: 2742, y: 22, size: 54, gap: 60 };
  const RX0 = -270, RY0 = -540, PW = 660, PH = 610; // pelican canvases (rig coords)
  let WORLD, PAPL, OVER, BLC, BLX, PWC, PWX, PLC, PLX, MKC, MKX, POEMC, SEAL;

  // ------------------------------------------------------------- time warp
  // pedalling stops 1.2→2.0 and restarts 7.2→8.0; 6.0 s lost = 5 crank turns (phase kept)
  function lost(t) {
    const I = (u) => u * u * u - (u * u * u * u) / 2;
    if (t <= 1.2) return 0;
    if (t <= 2.0) return 0.8 * I((t - 1.2) / 0.8);
    if (t <= 7.2) return 0.4 + (t - 2.0);
    if (t <= 8.0) { const u = (t - 7.2) / 0.8; return 5.6 + 0.8 * (u - I(u)); }
    return 6.0;
  }
  const tau = (t) => t - lost(t);
  function camera(t) {
    const X = V * tau(t);
    const k = E.inOutSine(M.inv(2.0, 3.5, t)) * (1 - E.inOutSine(M.inv(7.05, 8.6, t)));
    const Z = M.lerp(1, 0.74, k);
    return { X, Z, k, cx: 820 + X + 405 * k, cy: 840 - 55 * k };
  }

  // ---------------------------------------------------------------- brushes
  const rot = (p, c, a) => { const s = Math.sin(a), k = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * k - y * s, c[1] + x * s + y * k]; };
  const sp = (ctrl, n = 6) => (ctrl.length > 2 ? G.spline(ctrl, n) : ctrl);
  function res(line, step) {
    const r = G.resample(line, step);
    const l = line[line.length - 1], q = r[r.length - 1];
    if (Math.hypot(l[0] - q[0], l[1] - q[1]) > 0.5) r.push(l.slice());
    return r;
  }
  // tapered wet brush line with pressure
  function wet(c, pts, w, a, o = {}) {
    if (pts.length < 2) return;
    const line = res(pts, o.step || 2.5);
    if (line.length < 2) return;
    const seed = o.seed || 0, tp = o.taper || 0.3, w1 = o.w1 == null ? 1 : o.w1;
    const poly = G.tube(line, (u) => {
      const k = Math.min(1, u / tp, (1 - u) / tp);
      return w * M.lerp(1, w1, u) * Math.max(0.1, Math.sqrt(Math.max(0, k))) * (0.85 + 0.3 * PEL.noise(u * 5 + seed, seed));
    });
    C.path(c, poly, true);
    c.fillStyle = `rgba(${INK},${a})`;
    c.fill();
  }
  // bristle stroke: flying white grows along the stroke
  function dry(c, pts, w, a, o = {}) {
    const { seed = 0, n = 7, d0 = 0.15, d1 = 0.6, step = 3 } = o;
    const line = res(pts, step), L = line.length;
    if (L < 2) return;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.lineWidth = Math.max(0.7, (w / n) * 1.5);
    c.strokeStyle = `rgba(${INK},${a})`;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const v = i / (n - 1) - 0.5;
      let pen = false;
      for (let k = 0; k < L; k++) {
        const u = k / (L - 1), p = line[k], q = line[Math.min(L - 1, k + 1)], pp = line[Math.max(0, k - 1)];
        const ang = Math.atan2(q[1] - pp[1], q[0] - pp[0]);
        const wid = w * Math.min(1, 0.5 + u * 4, 0.3 + (1 - u) * 3);
        const x = p[0] - Math.sin(ang) * v * wid, y = p[1] + Math.cos(ang) * v * wid;
        const thr = M.lerp(d0, d1, u) + Math.abs(v) * 0.3;
        if (PEL.noise(u * 11 + seed * 3.1, i * 1.37 + seed) > thr) { if (!pen) { c.moveTo(x, y); pen = true; } else c.lineTo(x, y); } else pen = false;
      }
    }
    c.stroke();
  }
  function fillA(c, pts, a) { C.path(c, pts, true); c.fillStyle = `rgba(${INK},${a})`; c.fill(); }
  function blob(c, pts, a, blur) { c.save(); if (blur) c.filter = `blur(${blur}px)`; fillA(c, pts, a); c.restore(); }
  function erase(c, pts, a = 1) { c.save(); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = a; C.path(c, pts, true); c.fillStyle = '#000'; c.fill(); c.restore(); }
  // 斧劈皴: a side-brush chop — crisp leading edge, ragged trailing edge, dry tail
  function axe(c, x, y, ang, L, w, a, seed) {
    const ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
    const n = 14, A = [], B = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, bow = Math.sin(PI * u) * L * 0.05;
      const bx = x + ux * L * u + nx * bow, by = y + uy * L * u + ny * bow;
      A.push([bx, by]);
      const ww = w * (1 - 0.62 * u) * (0.75 + 0.5 * PEL.noise(u * 5 + seed, seed * 1.3));
      B.push([bx + nx * ww, by + ny * ww]);
    }
    const g = c.createLinearGradient(x, y, x + ux * L, y + uy * L);
    g.addColorStop(0, `rgba(${INK},${a})`); g.addColorStop(0.55, `rgba(${INK},${a * 0.7})`); g.addColorStop(1, `rgba(${INK},${a * 0.15})`);
    C.path(c, A.concat(B.reverse()), true);
    c.fillStyle = g; c.fill();
    // dry tail
    const tail = [[x + ux * L * 0.45 + nx * w * 0.3, y + uy * L * 0.45 + ny * w * 0.3], [x + ux * L * 1.12 + nx * w * 0.2, y + uy * L * 1.12 + ny * w * 0.2]];
    dry(c, tail, w * 0.7, a * 0.45, { seed, n: 5, d0: 0.3, d1: 0.75 });
    // crisp edge accent
    if (a > 0.45 && PEL.hash(seed, 7) < 0.6) wet(c, [A[0], A[Math.floor(n * 0.6)]], Math.max(1.2, w * 0.12), Math.min(0.9, a * 1.3), { seed, taper: 0.2 });
  }
  function needles(c, x, y, r, a, seed, flat = 0.55) {
    const rr = PEL.rng(seed);
    c.lineCap = 'round';
    c.strokeStyle = `rgba(${INK},${a})`;
    c.lineWidth = 1.3;
    c.beginPath();
    const n = 24 + (seed % 9);
    for (let i = 0; i < n; i++) {
      const ang = PI + (i / (n - 1)) * PI * 1.12 - 0.06 + rr.range(-0.05, 0.05);
      const L = r * rr.range(0.75, 1.1);
      c.moveTo(x + Math.cos(ang) * r * 0.12, y + Math.sin(ang) * r * 0.12 * flat);
      c.lineTo(x + Math.cos(ang) * L, y + Math.sin(ang) * L * flat);
    }
    c.stroke();
    c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fillStyle = `rgba(${INK},${a})`; c.fill();
  }

  // ------------------------------------------------------------ the painting
  function bakePaperL() {
    const w = Math.ceil(WWD / 4), h = Math.ceil(WHT / 4);
    const c = C.make(w, h), x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
    const r = PEL.rng(3);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const n = PEL.fbm(i * 0.012, j * 0.012, 4, 31), n2 = PEL.fbm(i * 0.05, j * 0.05, 3, 7);
      const v = (n - 0.5) * 26 + (n2 - 0.5) * 10 + (r() - 0.5) * 3;
      const k = (j * w + i) * 4;
      d[k] = 222 + v; d[k + 1] = 204 + v * 0.95; d[k + 2] = 166 + v * 0.8; d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    // foxing + water stains
    for (let i = 0; i < 140; i++) {
      const px = r() * w, py = r() * h, rad = 0.6 + Math.pow(r(), 2.5) * 5;
      const g = x.createRadialGradient(px, py, 0, px, py, rad);
      g.addColorStop(0, `rgba(130,90,40,${0.08 + r() * 0.14})`); g.addColorStop(1, 'rgba(130,90,40,0)');
      x.fillStyle = g; x.beginPath(); x.arc(px, py, rad, 0, TAU); x.fill();
    }
    return c;
  }
  function bakeWeave() {
    const N = 120, c = C.make(N, N), x = c.getContext('2d'), img = x.createImageData(N, N), d = img.data, r = PEL.rng(5);
    const rowB = [], colB = [];
    for (let i = 0; i < N; i++) { rowB.push(r()); colB.push(r()); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const over = (i + j) & 1, b = over ? colB[i] : rowB[j], k = (j * N + i) * 4;
      const v = over ? 255 : 40;
      d[k] = v; d[k + 1] = v * 0.93; d[k + 2] = v * 0.8; d[k + 3] = (0.2 + 0.5 * b) * 255 * (over ? 0.3 : 0.45) + r() * 20;
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  const CLIFF = [[-360, -470], [690, -470], [702, -300], [736, -120], [784, 36], [762, 108], [694, 168], [642, 250], [602, 360], [634, 430], [592, 520], [562, 600], [540, 700], [-360, 760]];
  function paintCliff(x) {
    const r = PEL.rng(41);
    blob(x, CLIFF, 0.06, 4);
    const g = x.createLinearGradient(-300, -400, 760, 420);
    g.addColorStop(0, `rgba(${INK},0.26)`); g.addColorStop(0.55, `rgba(${INK},0.07)`); g.addColorStop(1, `rgba(${INK},0)`);
    x.save(); C.path(x, CLIFF, true); x.clip(); x.fillStyle = g; x.fillRect(-360, -470, 1200, 1300); x.restore();
    // broad planes (破墨): a few large pale chops
    for (let i = 0; i < 14; i++) {
      const px = r.range(-300, 600), py = r.range(-440, 500);
      if (!G.pointInPoly(px, py, CLIFF)) continue;
      axe(x, px, py, r.range(1.88, 2.02), r.range(160, 300), r.range(60, 110), r.range(0.04, 0.08), i + 3);
    }
    // facets: chops dragged down-left from each facet edge (the shadow side); lit planes stay silk
    const edge = sp(CLIFF.slice(1, 13), 10);
    for (let f = 0; f < 5; f++) {
      const off = f * 135 + r.range(-15, 15);
      const fx = (e, k) => e[0] - off - (f > 0 ? (PEL.noise(e[1] * 0.008, f) - 0.5) * 70 : 2);
      for (let k = 0; k < edge.length; k += 4) {
        const e = edge[k];
        const px = fx(e, k), py = e[1] + r.range(-8, 8);
        if (!G.pointInPoly(px, py, CLIFF) || r() < 0.4) continue;
        const a = f === 0 ? r.range(0.4, 0.7) : r.range(0.16, 0.36) * (1 - f * 0.1);
        axe(x, px, py, r.range(1.8, 2.25), r.range(30, 130), r.range(10, 30), a, f * 100 + k);
      }
      if (f > 0) { // facet contour: a crisp angular dry line
        const pts = [];
        for (let k = 0; k < edge.length; k += 4) { const e = edge[k], px = fx(e, k); if (G.pointInPoly(px, e[1], CLIFF)) pts.push([px, e[1]]); }
        if (pts.length > 3) dry(x, pts, 6, 0.42 - f * 0.05, { seed: f * 7, n: 4, d0: 0.15, d1: 0.55 });
      }
    }
    // deep wet recesses (破墨)
    for (const [bx, by, br] of [[560, -40, 60], [470, 200, 50], [420, 390, 46], [250, 60, 70], [130, -250, 80], [330, -300, 60]]) blob(x, G.ellipse(bx, by, br * 1.1, br * 0.6, -1.1, 20), 0.22, 9);
    // the face edge itself, 焦墨 dark and broken
    dry(x, edge.slice(0, Math.floor(edge.length * 0.82)), 11, 0.8, { seed: 3, n: 6, d0: 0.08, d1: 0.45 });
    wet(x, edge.slice(4, 44), 3.6, 0.75, { seed: 4, taper: 0.1 });
    // ledges: dark undersides
    for (const [lx, ly, L] of [[540, 150, 180], [500, 330, 150], [440, 470, 170], [330, -70, 220], [240, 230, 180]]) {
      blob(x, G.ellipse(lx - L * 0.5, ly + 22, L * 0.5, 18, -0.08, 20), 0.16, 6);
      dry(x, [[lx - L, ly + 10], [lx - L * 0.5, ly + 3], [lx, ly]], 7, 0.6, { seed: lx, n: 5, d0: 0.08, d1: 0.5 });
    }
    // moss dots (苔点)
    for (let i = 0; i < 120; i++) {
      const e = edge[Math.floor(r() * edge.length * 0.85)];
      const px = e[0] - r.range(0, 240), py = e[1] + r.range(-30, 20);
      if (!G.pointInPoly(px, py, CLIFF)) continue;
      x.beginPath(); x.ellipse(px, py, r.range(2, 5), r.range(1.5, 3), r.range(-0.4, 0.4), 0, TAU); x.fillStyle = `rgba(${INK},${r.range(0.5, 0.9)})`; x.fill();
    }
    // shrubs clinging to the ledges
    for (const [sx, sy] of [[700, 112], [640, 238], [596, 352], [612, 428], [568, 520]]) {
      for (let k = 0; k < 6; k++) dry(x, [[sx, sy], [sx + 14 + k * 4, sy - 10 - k * 3], [sx + 22 + k * 6, sy - 6 - k * 5]], 3, 0.6, { seed: sx + k, n: 3 });
    }
  }
  function paintBackCliff(x) {
    const P = [[560, 170], [690, 230], [790, 320], [862, 420], [846, 520], [780, 610], [560, 650]];
    blob(x, P, 0.08, 6);
    const r = PEL.rng(52);
    for (let i = 0; i < 26; i++) axe(x, r.range(600, 830), r.range(240, 600), r.range(1.9, 2.1), r.range(40, 100), r.range(12, 26), r.range(0.08, 0.2), 500 + i);
    dry(x, sp([[690, 230], [790, 320], [862, 420], [846, 520]], 8), 6, 0.35, { seed: 9, n: 4 });
  }
  function mist(x, y0, y1) { // dissolve a layer into mist between y0 (kept) and y1 (gone)
    x.save();
    x.globalCompositeOperation = 'destination-out';
    const g = x.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
    x.fillStyle = g; x.fillRect(-400, y0, 4000, y1 - y0);
    x.fillStyle = '#000'; x.fillRect(-400, y1, 4000, 2000);
    x.restore();
  }
  const TRUNK = [[688, 172], [730, 140], [786, 168], [840, 146], [900, 186], [958, 168], [1022, 208], [1094, 198], [1160, 234], [1214, 236]];
  const BRANCH = [
    [[846, 156], [868, 118], [918, 96], [980, 90]],
    [[902, 186], [912, 236], [948, 268], [1002, 286]],
    [[1024, 206], [1040, 262], [1086, 300], [1142, 318]],
    [[1092, 202], [1130, 160], [1190, 150], [1252, 158]],
    [[1214, 236], [1262, 262], [1300, 306], [1332, 352]],
    [[962, 176], [990, 140], [1042, 126]],
    [[760, 160], [776, 120], [810, 104]],
  ];
  const CLUSTERS = [[982, 88, 42], [930, 100, 36], [1004, 284, 40], [952, 266, 32], [1144, 318, 42], [1090, 298, 34], [1254, 156, 42], [1200, 148, 36], [1334, 352, 36], [1298, 310, 32], [1044, 124, 36], [868, 124, 30], [1176, 222, 30], [812, 102, 30], [1272, 252, 30], [1056, 192, 26], [906, 236, 26], [1110, 178, 26]];
  function paintPine(x) {
    const r = PEL.rng(61);
    // canopy pads: pale wet washes first
    for (const [cx, cy, cr] of CLUSTERS) blob(x, G.ellipse(cx, cy + 4, cr * 1.9, cr * 0.62, r.range(-0.08, 0.08), 26), 0.15, 6);
    // branches: angular, hanging (拖枝), wet core + dry bristles
    BRANCH.forEach((b, i) => {
      const ln = sp(b, 6).map((p, k) => [p[0], p[1] + Math.sin(k * 1.3 + i) * 1.5]);
      wet(x, ln, 9 - i * 0.5, 0.6, { seed: 70 + i, taper: 0.12, w1: 0.3 });
      dry(x, ln, 11 - i * 0.6, 0.45, { seed: 80 + i, n: 5, d0: 0.2, d1: 0.6 });
    });
    // trunk: gnarled, pale body darker beneath, scaly bark
    const ln = sp(TRUNK, 8);
    const tb = G.tube(ln, (u) => 46 - 32 * u + 5 * Math.sin(u * 19));
    const n = tb.length / 2;
    fillA(x, tb, 0.2);
    x.save(); C.path(x, tb, true); x.clip();
    const g = x.createLinearGradient(0, 130, 0, 260);
    g.addColorStop(0, `rgba(${INK},0)`); g.addColorStop(1, `rgba(${INK},0.42)`);
    x.fillStyle = g; x.fillRect(660, 90, 600, 200);
    x.strokeStyle = `rgba(${INK},0.45)`; x.lineWidth = 1.2;
    for (let i = 0; i < 70; i++) {
      const k = 2 + Math.floor(r() * (n - 4)), a = tb[k], b = tb[2 * n - 1 - k], m = M.mix2(a, b, r.range(0.15, 0.85)), wd = Math.hypot(a[0] - b[0], a[1] - b[1]);
      x.beginPath(); x.ellipse(m[0], m[1], wd * r.range(0.12, 0.22), wd * r.range(0.06, 0.12), r.range(-0.3, 0.7), r.range(0, 1), r.range(2.5, 4.5)); x.stroke();
    }
    fillA(x, tb, 0.08);
    x.restore();
    dry(x, tb.slice(0, n), 8, 0.7, { seed: 91, n: 5, d0: 0.05, d1: 0.4 });
    wet(x, tb.slice(n), 4.5, 0.85, { seed: 93, taper: 0.08 });
    dry(x, tb.slice(n), 11, 0.75, { seed: 92, n: 6, d0: 0.05, d1: 0.35 });
    for (const [kx, ky] of [[796, 172], [956, 180], [1100, 212]]) { x.beginPath(); x.ellipse(kx, ky, 7, 4, 0.2, 0, TAU); x.fillStyle = `rgba(${INK},0.75)`; x.fill(); }
    // roots gripping the cliff
    for (let k = 0; k < 5; k++) dry(x, [[700, 172], [680 - k * 12, 188 + k * 6], [646 - k * 20, 200 + k * 12]], 7, 0.7, { seed: 95 + k, n: 4 });
    // needle wheels (车轮松针), dense and dark
    for (const [cx, cy, cr] of CLUSTERS) {
      for (let k = 0; k < 5; k++) needles(x, cx + r.range(-cr * 0.8, cr * 0.8), cy + r.range(-cr * 0.18, cr * 0.22), cr * r.range(0.55, 0.85), r.range(0.55, 0.88), Math.floor(cx * 3 + cy + k * 13));
    }
  }
  function farHills(x, x0, x1, base, h, seed, a, blur) {
    const pts = [[x0, base]];
    for (let px = x0; px <= x1; px += 12) {
      const u = (px - x0) / (x1 - x0), env = Math.pow(Math.sin(PI * u), 0.6);
      const n = PEL.fbm(px * 0.0045, seed, 4, seed) * 1.3 - 0.2;
      pts.push([px, base - h * env * M.clamp(n, 0.05, 1) - 6 * PEL.noise(px * 0.05, seed)]);
    }
    pts.push([x1, base]);
    x.save();
    x.filter = `blur(${blur}px)`;
    const g = x.createLinearGradient(0, base - h, 0, base);
    g.addColorStop(0, `rgba(${INK},${a})`); g.addColorStop(0.55, `rgba(${INK},${a * 0.55})`); g.addColorStop(1, `rgba(${INK},0)`);
    C.path(x, pts, true); x.fillStyle = g; x.fill();
    x.restore();
    // a faint ridge accent
    wet(x, pts.slice(1, -1).filter((_, i) => i % 2 === 0), 1.6, a * 1.1, { seed, taper: 0.2 });
  }
  function paintBank(x) {
    const r = PEL.rng(71);
    const ROCKS0 = [
      [[-360, 862], [-260, 846], [-150, 850], [-80, 880], [-60, 1120], [-360, 1120]],
      [[-360, 858], [-200, 838], [-60, 846], [60, 874], [120, 940], [96, 1120], [-360, 1120]],
      [[40, 880], [170, 856], [300, 862], [382, 902], [402, 1010], [322, 1120], [40, 1120]],
      [[330, 892], [460, 872], [560, 880], [622, 922], [604, 1030], [380, 1046]],
      [[600, 902], [700, 886], [790, 894], [842, 932], [802, 992], [640, 1002]],
      [[842, 914], [920, 902], [1000, 912], [1032, 950], [962, 982], [862, 972]],
      [[1110, 930], [1180, 918], [1236, 932], [1206, 956], [1128, 958]],
      [[1400, 936], [1470, 926], [1510, 944], [1450, 960]],
    ];
    const ROCKS = ROCKS0.map((P, i) => (i === 0 ? P : P.map(([a, b]) => [a + CX, b])));
    ROCKS.forEach((P, i) => {
      const dark = i < 3 ? 1 : 0.7;
      blob(x, P, 0.16 * dark, 2);
      x.save(); C.path(x, P, true); x.clip();
      const b = G.bounds(P);
      const g = x.createLinearGradient(0, b.y0, 0, b.y1);
      g.addColorStop(0, `rgba(${INK},0)`); g.addColorStop(1, `rgba(${INK},${0.35 * dark})`);
      x.fillStyle = g; x.fillRect(b.x0, b.y0, b.w, b.h);
      for (let k = 0; k < b.w / 14; k++) axe(x, b.x0 + r() * b.w, b.y0 + r() * b.h * 0.7 + 4, r.range(1.9, 2.15), r.range(30, 80), r.range(10, 24), r.range(0.2, 0.5) * dark, i * 50 + k);
      x.restore();
      // top contour, crisp and broken
      const top = P.slice(0, Math.ceil(P.length / 2) + 1);
      dry(x, sp(top, 6), 7, 0.85 * dark, { seed: i * 3, n: 5, d0: 0.05, d1: 0.45 });
      for (let k = 0; k < 10; k++) { const p = top[Math.floor(r() * (top.length - 1))]; x.beginPath(); x.ellipse(p[0] + r.range(-20, 20), p[1] + r.range(-2, 6), r.range(2, 4.5), r.range(1.4, 2.6), 0, 0, TAU); x.fillStyle = `rgba(${INK},${r.range(0.5, 0.9)})`; x.fill(); }
    });
    const gb = x.createLinearGradient(0, 990, 0, 1110);
    gb.addColorStop(0, `rgba(${SILK},0)`); gb.addColorStop(1, `rgba(${SILK},0.85)`);
    x.fillStyle = gb; x.fillRect(WX0, 990, WWD, 130);
    // the path: pebbles, ground strokes, the water's edge behind it
    for (let k = 0; k < 220; k++) {
      const gx = WX0 + r() * WWD, gy = 846 + r() * 14;
      if (r() < 0.5) dry(x, [[gx, gy], [gx + 20 + r() * 50, gy + r.range(-1, 1)]], 3, 0.25 + r() * 0.2, { seed: k, n: 3 });
      else { x.beginPath(); x.ellipse(gx, gy, r.range(1.5, 3.5), r.range(1, 2), 0, 0, TAU); x.fillStyle = `rgba(${INK},${r.range(0.3, 0.7)})`; x.fill(); }
    }
    for (let sx = 1230; sx < 3250; sx += 70 + r() * 90) {
      const L = 40 + r() * 120;
      dry(x, [[sx, 826 + r.range(-2, 2)], [sx + L, 825 + r.range(-2, 2)]], 3, 0.18 + r() * 0.12, { seed: sx, n: 3 });
    }
    // sandy bank strokes below the path to the right
    for (let k = 0; k < 90; k++) {
      const gx = 1380 + r() * 1880, gy = 870 + r() * 120, L = 30 + r() * 120;
      dry(x, [[gx, gy], [gx + L, gy + r.range(-2, 2)]], 4, 0.1 + r() * 0.12 * (1 - (gy - 870) / 160), { seed: 300 + k, n: 4 });
    }
    // reeds along the water's edge, leaning in the wind
    for (let k = 0; k < 34; k++) {
      const rx = 1290 + Math.pow(r(), 1.2) * 1960, ry = 828 + r.range(-2, 4);
      const n = 3 + Math.floor(r() * 6);
      for (let j = 0; j < n; j++) {
        const hgt = 26 + r() * 60, lean = 0.25 + r() * 0.35;
        const tip = [rx + j * 3 + hgt * lean, ry - hgt];
        wet(x, sp([[rx + j * 3, ry], [rx + j * 3 + hgt * lean * 0.3, ry - hgt * 0.55], tip], 5), 2.2, 0.5, { seed: k * 9 + j, taper: 0.5 });
        if (r() < 0.5) wet(x, [[tip[0] - 4, tip[1] + 10], [tip[0] + 10, tip[1] + 2]], 3, 0.45, { seed: j });
      }
    }
  }
  function bakeWorld() {
    const c = C.make(WWD, WHT), x = c.getContext('2d');
    x.imageSmoothingEnabled = true;
    x.drawImage(PAPL, 0, 0, WWD, WHT);
    x.translate(-WX0, -WY0);
    x.lineCap = 'round'; x.lineJoin = 'round';
    // sky and water tone: the mist band at the horizon stays the lightest
    let g = x.createLinearGradient(0, -460, 0, 420);
    g.addColorStop(0, `rgba(${INK},0.10)`); g.addColorStop(0.7, `rgba(${INK},0.03)`); g.addColorStop(1, `rgba(${INK},0)`);
    x.fillStyle = g; x.fillRect(WX0, -460, WWD, 880);
    g = x.createLinearGradient(0, 520, 0, 830);
    g.addColorStop(0, `rgba(${INK},0)`); g.addColorStop(1, `rgba(${INK},0.06)`);
    x.fillStyle = g; x.fillRect(WX0, 520, WWD, 310);
    // far hills, palest first
    farHills(x, 1700, 3400, 418, 70, 5, 0.06, 3);
    farHills(x, 1720, 2600, 446, 110, 9, 0.1, 2);
    farHills(x, 2900, 3300, 452, 60, 13, 0.07, 2);
    // far shore + tiny trees
    const r = PEL.rng(81);
    for (let k = 0; k < 26; k++) { const sx = 1650 + r() * 1650, sy = 440 + r() * 22; dry(x, [[sx, sy], [sx + 40 + r() * 140, sy]], 3, 0.1 + r() * 0.08, { seed: k, n: 3 }); }
    for (let k = 0; k < 40; k++) { const sx = 1740 + r() * 820, sy = 438 + r() * 6; x.beginPath(); x.ellipse(sx, sy - 3, 2 + r() * 2, 3 + r() * 3, 0, 0, TAU); x.fillStyle = `rgba(${INK},${0.12 + r() * 0.1})`; x.fill(); }
    // cliffs on their own layer, dissolving into mist above the path
    const L = C.make(1300, 1300), lx = L.getContext('2d');
    lx.translate(400, 480); lx.lineCap = 'round'; lx.lineJoin = 'round';
    paintBackCliff(lx);
    mist(lx, 470, 690);
    paintCliff(lx);
    mist(lx, 520, 740);
    x.drawImage(L, -400 + CX, -480);
    x.save(); x.translate(CX, 0); paintPine(x); x.restore();
    paintBank(x);
    return c;
  }
  function bakeSeal(chars, N, o = {}) {
    const c = C.make(N, N), x = c.getContext('2d');
    const rr = PEL.rng(o.seed || 3), m = N * 0.07, red = o.red || '#b02a1e';
    x.fillStyle = red;
    x.fillRect(m, m, N - 2 * m, N - 2 * m);
    x.globalCompositeOperation = 'destination-out';
    x.font = `900 ${N * 0.4}px ${T.FONTS.serif}`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    [...chars].forEach((ch, i) => { x.save(); x.translate(N * (0.5 + (i === 0 ? 0 : 0)), N * (0.3 + i * 0.4)); x.scale(1.6, 1); x.fillText(ch, 0, 0); x.restore(); });
    for (let i = 0; i < 380; i++) { x.fillStyle = `rgba(0,0,0,${0.2 + rr() * 0.6})`; x.beginPath(); x.arc(rr() * N, rr() * N, Math.pow(rr(), 3) * N * 0.03 + 0.3, 0, TAU); x.fill(); }
    const img = x.getImageData(0, 0, N, N), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const p = i / 4, f = PEL.fbm((p % N) * 0.05, ((p / N) | 0) * 0.05, 3, o.seed || 3); d[i + 3] = Math.max(0, d[i + 3] * (0.6 + f * 0.55) - (f < 0.3 ? 120 : 0)); }
    x.putImageData(img, 0, 0);
    return c;
  }
  function bakePoem() {
    const S = POEM.size, c = C.make(S * 3, S * 8.4), x = c.getContext('2d');
    const cols = ['独钓寒江无一物', '鹈鹕代钓一尾来'];
    cols.forEach((s, k) => T.vertical(x, s, S * (2.3 - k * 1.3), 4 + k * S * 0.3, { size: S, font: 'cang', color: `rgba(${INK},0.88)`, gap: POEM.gap }));
    return c;
  }

  // ------------------------------------------------------------- the pelican
  const GROUP = { neck: 'bird', tail: 'bird', body: 'bird', thigh: 'thigh', wing: 'wing', wingtip: 'wing', crest: 'head', head: 'head' };
  // [fill alpha, edge-gather alpha]
  const WASH = {
    body: [0.0, 0.06], neck: [0.0, 0.06], head: [0.0, 0.05], tail: [0.12, 0.08], thigh: [0.05, 0.06], thighFar: [0.16, 0.07],
    beak: [0.17, 0.09], pouch: [0.1, 0.07], fish: [0.36, 0.1], leg: [0.4, 0.1], legFar: [0.5, 0.1], foot: [0.45, 0.1], footFar: [0.55, 0.1],
    saddle: [0.75, 0.1], pedal: [0.72, 0.1], pedalFar: [0.6, 0.1], hub: [0.8, 0], bell: [0.3, 0.12], crest: [0.0, 0],
    lid: [0.06, 0.06], eyeWhite: [0, 0],
  };
  function contour(c, pts, w, seed, seg, a = 0.85) {
    const P = res(pts.concat([pts[0]]), 2.5), L = P.length;
    if (L < 4) return;
    const k = Math.max(1, Math.round((L * 2.5) / seg)), off = Math.floor(PEL.hash(seed, 3) * L);
    for (let i = 0; i < k; i++) {
      const a0 = Math.floor(off + (i * L) / k), b0 = Math.floor(off + ((i + 1) * L) / k) + 3, s = [];
      for (let j = a0; j <= b0; j++) s.push(P[j % L]);
      wet(c, s, w, a, { seed: seed + i * 7, taper: 0.25 });
    }
  }
  function gather(c, pts, a, ws = [22, 11, 5]) {
    if (a <= 0) return;
    c.save(); C.path(c, pts, true); c.clip();
    c.strokeStyle = `rgba(${INK},${a})`;
    for (const w of ws) { c.lineWidth = w; C.path(c, pts, true); c.stroke(); }
    c.restore();
  }
  function washPelican(o, PP, wx, wy) {
    const { parts, info } = PP;
    const wsh = PWX, ln = PLX, m = MKX;
    for (const c of [wsh, ln, m]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, PW, PH); c.setTransform(1, 0, 0, 1, -RX0, -RY0); c.lineCap = 'round'; c.lineJoin = 'round'; }
    m.fillStyle = '#fff'; m.strokeStyle = '#fff';
    let nWing = 0, nTip = 0, pend = null, bodyPoly = null, neckPoly = null;
    const flush = () => { if (!pend) return; for (const q of pend.erase) erase(ln, q); if (pend.after) pend.after(); pend = null; };
    for (const p of parts) {
      const r = p.role, pts = p.pts;
      if (r === 'bodyShade' || r === 'featherLine') continue;
      const grp = GROUP[r];
      if (pend && grp !== pend.g) flush();
      if (r === 'glint') { erase(wsh, pts); erase(ln, pts); continue; }
      if (p.fill) {
        C.path(m, pts, true); m.fill();
        const fishPouch = r === 'pouch' && o.fish;
        erase(wsh, pts, fishPouch ? 0.55 : 1);
        erase(ln, pts, fishPouch ? 0.55 : 1);
        if (r === 'pupil') { fillA(ln, pts, 0.95); continue; }
        // ---- the wash
        if (r === 'wing' && nWing === 0) {
          const b = G.bounds(pts);
          wsh.save(); C.path(wsh, pts, true); wsh.clip();
          const g = wsh.createLinearGradient(0, b.y0, 0, b.y1);
          g.addColorStop(0, `rgba(${INK},0.1)`); g.addColorStop(1, `rgba(${INK},0.36)`);
          wsh.fillStyle = g; wsh.fillRect(b.x0, b.y0, b.w, b.h);
          // layered feathers in wet mid-tone
          for (let i = 0; i < 7; i++) { const x0 = b.x1 - 20 - i * 22, y0 = b.y0 + 24 + i * 2.5; wet(wsh, sp([[x0, y0], [x0 - 34, y0 + 6], [x0 - 70, y0 + 16]], 4), 9, 0.16, { seed: 40 + i, taper: 0.35 }); }
          for (let i = 0; i < 5; i++) { const x0 = b.x1 - 30 - i * 26, y0 = b.y0 + 44 + i * 1.5; wet(wsh, sp([[x0, y0], [x0 - 40, y0 + 7], [x0 - 80, y0 + 14]], 4), 8, 0.22, { seed: 50 + i, taper: 0.35 }); }
          wsh.restore();
          gather(wsh, pts, 0.07);
        } else if (r === 'wingtip') {
          fillA(wsh, pts, nTip === 0 ? 0.8 : 0.66);
        } else if (r === 'wing') {
          fillA(wsh, pts, 0.16); gather(wsh, pts, 0.08, [12, 5]);
        } else if (r === 'crest') {
          // dry dark crest feathers
        } else {
          const wa = WASH[r] || [0.3, 0.08];
          if (wa[0] > 0) fillA(wsh, pts, wa[0]);
          gather(wsh, pts, wa[1], pts.length > 30 ? [22, 11, 5] : [8, 4]);
          if (r === 'body' || r === 'neck') {
            const b = G.bounds(pts);
            wsh.save(); C.path(wsh, pts, true); wsh.clip();
            const g = wsh.createLinearGradient(0, b.y0, 0, b.y1);
            g.addColorStop(0, `rgba(${INK},0)`); g.addColorStop(1, `rgba(${INK},${r === 'body' ? 0.12 : 0.05})`);
            wsh.fillStyle = g; wsh.fillRect(b.x0, b.y0, b.w, b.h);
            wsh.restore();
          }
          if (r === 'neck') { const n = pts.length / 2, mid = []; for (let i = 2; i < n - 2; i++) mid.push(M.mix2(pts[i], pts[2 * n - 1 - i], 0.72)); wet(wsh, mid, 10, 0.07, { seed: 9, taper: 0.4 }); }
          if (r === 'fish' && pts.length > 10) { const n = pts.length; wet(wsh, pts.slice(2, Math.floor(n / 2)), 4, 0.4, { seed: 3 }); }
        }
        // ---- crisp contour accents
        if (grp) {
          if (!pend) pend = { g: grp, erase: [], after: null };
          if (r === 'neck') { neckPoly = pts; const n = pts.length / 2; wet(ln, pts.slice(0, n), 3.6, 0.8, { seed: 12, taper: 0.25 }); wet(ln, pts.slice(n), 3.6, 0.8, { seed: 13, taper: 0.25 }); }
          else if (r === 'crest') { for (let k = 0; k < 4; k++) dry(ln, sp([pts[0], pts[Math.floor(pts.length * (0.3 + k * 0.1))], pts[Math.floor(pts.length * 0.5)]], 4), 3, 0.75, { seed: k, n: 3, d0: 0.05, d1: 0.4 }); }
          else if ((r === 'wing' && nWing > 0) || (r === 'wingtip' && nTip > 0)) { const n = Math.floor(pts.length / 2); wet(ln, pts.slice(0, n), 3.2, 0.8, { seed: 41 }); wet(ln, pts.slice(n), 3.2, 0.8, { seed: 42 }); }
          else contour(ln, pts, r === 'wingtip' ? 2.6 : 3.8, r.length * 7, r === 'body' ? 120 : 90, 0.82);
          if (r !== 'crest') pend.erase.push(pts);
          if (r === 'body') bodyPoly = pts;
          if (r === 'thigh' && bodyPoly) pend.erase.push(bodyPoly);
          if (r === 'wing' && nWing === 0) pend.after = () => { for (let i = 0; i < 4; i++) { const b = G.bounds(pts), x0 = b.x1 - 26 - i * 30, y0 = b.y0 + 40 + i * 2; wet(ln, sp([[x0, y0], [x0 - 30, y0 + 5], [x0 - 58, y0 + 13]], 4), 1.6, 0.55, { seed: 60 + i }); } };
          if (r === 'head' && neckPoly) { const n = neckPoly.length / 2, k0 = Math.floor(n * 0.62); pend.erase.push(neckPoly.slice(k0, n).concat(neckPoly.slice(n, 2 * n - k0))); }
          if (r === 'wing') nWing++;
          if (r === 'wingtip') nTip++;
          continue;
        }
        switch (r) {
          case 'beak': { const n = pts.length; wet(ln, pts.slice(0, Math.round(n * 0.47)), 2.6, 0.85, { seed: 22, taper: 0.2 }); wet(ln, pts.slice(Math.round(n * 0.44)), 1.3, 0.6, { seed: 23 }); break; }
          case 'beakTip': fillA(wsh, pts, 0.45); break;
          case 'pouch': { const n = pts.length; wet(ln, pts.slice(Math.round(n / 2)).concat([pts[0]]).reverse(), 2.8, 0.8, { seed: 24, taper: 0.25 }); break; }
          case 'fish': if (pts.length > 10) { const p0 = pts[0], p1 = pts[Math.floor(pts.length / 2)], d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1; ln.beginPath(); ln.arc(p0[0] + (p1[0] - p0[0]) / d * 13, p0[1] + (p1[1] - p0[1]) / d * 13 - 2, 1.8, 0, TAU); ln.fillStyle = `rgba(${INK},0.8)`; ln.fill(); } break;
          case 'leg': case 'legFar': if (pts.length > 20) { const n = pts.length / 2; wet(ln, pts.slice(0, n), 1.6, 0.7, { seed: 27 }); wet(ln, pts.slice(n), 1.6, 0.7, { seed: 28 }); } break;
          case 'eyeWhite': ln.lineWidth = 1.3; ln.strokeStyle = `rgba(${INK},0.85)`; C.path(ln, pts, true); ln.stroke(); break;
          case 'lid': wet(ln, pts.slice(-2), 2.2, 0.85, { seed: 29 }); break;
          case 'foot': case 'footFar': case 'saddle': case 'pedal': case 'pedalFar': case 'bell':
            ln.lineWidth = 1.2; ln.strokeStyle = `rgba(${INK},0.8)`; C.path(ln, pts, true); ln.stroke(); break;
          default: break;
        }
        continue;
      }
      // ---- line parts: the bicycle in controlled strokes
      const w = p.w;
      if (r === 'tire') {
        m.lineWidth = w; C.path(m, pts, true); m.stroke();
        for (const c of [wsh, ln]) { c.save(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = w; C.path(c, pts, true); c.stroke(); c.restore(); }
        wsh.lineWidth = w; wsh.strokeStyle = `rgba(${INK},0.72)`; C.path(wsh, pts, true); wsh.stroke();
        const b = G.bounds(pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, R = b.w / 2;
        ln.lineWidth = 1.5; ln.strokeStyle = `rgba(${INK},0.85)`; ln.beginPath(); ln.arc(cx, cy, R + w / 2 - 0.5, 0, TAU); ln.stroke();
        // flying-white streaks turning with the wheel
        const ang = cx > 0 ? info.wheel : info.wheel * (info.bike.Rf / info.bike.Rr);
        ln.save(); ln.globalCompositeOperation = 'destination-out'; ln.lineWidth = 1.1; ln.strokeStyle = 'rgba(0,0,0,0.8)';
        for (let k = 0; k < 6; k++) { const a0 = ang + k * 1.05; ln.beginPath(); ln.arc(cx, cy, R - w * 0.15 + (k % 2) * 2, a0, a0 + 0.5); ln.stroke(); }
        ln.restore();
        wsh.save(); wsh.globalCompositeOperation = 'destination-out'; wsh.lineWidth = 1.4; wsh.strokeStyle = 'rgba(0,0,0,0.6)';
        for (let k = 0; k < 6; k++) { const a0 = ang + k * 1.05 + 0.2; wsh.beginPath(); wsh.arc(cx, cy, R + (k % 3 - 1) * 2.5, a0, a0 + 0.4); wsh.stroke(); }
        wsh.restore();
        continue;
      }
      if (r === 'spoke') { ln.lineWidth = 0.8; ln.strokeStyle = `rgba(${INK},0.35)`; C.path(ln, pts, false); ln.stroke(); continue; }
      if (r === 'rim') { ln.lineWidth = 1.2; ln.strokeStyle = `rgba(${INK},0.55)`; C.path(ln, pts, true); ln.stroke(); continue; }
      if (r === 'chain') { ln.lineWidth = 1.2; ln.strokeStyle = `rgba(${INK},0.45)`; C.path(ln, pts, false); ln.stroke(); continue; }
      if (r === 'chainring') { ln.lineWidth = 2.2; ln.strokeStyle = `rgba(${INK},0.6)`; C.path(ln, pts, true); ln.stroke(); continue; }
      if (r === 'eyeLine') { wet(ln, pts, 2.4, 0.9, { seed: 30 }); continue; }
      if (r === 'pouchLine') { wet(ln, pts, 1.4, 0.4, { seed: 31 }); continue; }
      if (r === 'beakLine') { wet(ln, pts, 1.4, 0.6, { seed: 32 }); continue; }
      if (w >= 3.5) {
        m.lineWidth = w; C.path(m, pts, false); m.stroke();
        const tb = G.tube(pts, w), n = tb.length / 2;
        erase(wsh, G.tube(pts, w + 0.5)); erase(ln, G.tube(pts, w + 0.5));
        const a = r === 'crankFar' ? 0.5 : 0.62;
        fillA(wsh, tb, a);
        wet(ln, tb.slice(n), 1.6, 0.85, { seed: 33, taper: 0.1 });
        continue;
      }
      ln.lineWidth = Math.max(1, w * 0.5); ln.strokeStyle = `rgba(${INK},0.7)`; C.path(ln, pts, false); ln.stroke();
    }
    flush();
    // silk inside the silhouette (white feathers are the silk itself)
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.globalCompositeOperation = 'source-in';
    m.drawImage(PAPL, (wx + RX0 - WX0) / 4, (wy + RY0 - WY0) / 4, PW / 4, PH / 4, 0, 0, PW, PH);
    m.globalCompositeOperation = 'source-over';
    return info;
  }

  // ---------------------------------------------------------- living things
  // a fresh ink fish: dark wet back, pale belly, fins
  function inkFish(c, x, y, ang, s, wig, a = 1) {
    c.save();
    c.translate(x, y); c.rotate(ang); c.scale(s, s);
    const bend = (px) => Math.sin(px * 0.05 + wig) * (px + 36) * 0.06 * Math.sin(wig * 1.7);
    const B = (pts) => pts.map(([px, py]) => [px, py + bend(px)]);
    const top = B(sp([[-36, 0], [-24, -9], [0, -12], [20, -8], [30, -3]], 5)), bot = B(sp([[30, 3], [18, 7], [-4, 9], [-26, 7], [-36, 0]], 5));
    const body = top.concat(bot);
    fillA(c, body, 0.22 * a);
    wet(c, top, 9, 0.85 * a, { taper: 0.25, seed: 2 });
    wet(c, bot, 2.4, 0.6 * a, { taper: 0.3, seed: 3 });
    const tl = B([[28, 0], [48, -14], [43, 0], [48, 13]]);
    fillA(c, tl, 0.8 * a);
    wet(c, B([[-6, -11], [4, -19], [12, -11]]), 4, 0.75 * a, { seed: 4 });
    wet(c, B([[0, 8], [8, 14], [12, 8]]), 3, 0.6 * a, { seed: 5 });
    c.beginPath(); c.arc(-27, -2 + bend(-27), 2.6, 0, TAU); c.fillStyle = `rgba(${SILK},${a})`; c.fill();
    c.beginPath(); c.arc(-27, -2 + bend(-27), 1.3, 0, TAU); c.fillStyle = `rgba(${INK},${a})`; c.fill();
    wet(c, B([[-18, -6], [-15, 0], [-18, 5]]), 1.6, 0.6 * a, { seed: 6 });
    c.restore();
  }
  function fisherState(t) {
    const s = { lean: 0.12 + 0.02 * Math.sin(t * 1.1), head: 0.1, rod: 0, breath: 0, bow: 0 };
    const sigh = M.pulse(t, 2.7, 0.35);
    s.breath = sigh * 0.09 - M.pulse(t, 3.05, 0.25) * 0.06;
    const stare = M.smooth(3.5, 3.75, t) * (1 - M.smooth(4.75, 5.0, t));
    s.lean += 0.18 * stare; s.head += -0.45 * stare; s.rod += 0.35 * stare;
    const watch = M.smooth(4.9, 5.1, t) * (1 - M.smooth(5.85, 6.0, t));
    s.head += -0.3 * watch + 0.25 * M.inv(5.25, 5.85, t) * watch;
    s.lean += -0.12 * M.pulse(t, 5.9, 0.12);
    const bow = M.smooth(6.0, 6.3, t) * (1 - M.smooth(6.95, 7.35, t));
    s.bow = bow; s.lean += 0.55 * bow + 0.08 * Math.sin((t - 6.0) * 9) * bow * (t < 6.9 ? 1 : 0); s.head += 0.2 * bow;
    s.rod += 0.6 * bow;
    return s;
  }
  function drawBoat(c, t, inBoat) {
    const bob = Math.sin(t * 1.4) * 2.2, tilt = Math.sin(t * 1.1 + 1) * 0.015;
    c.save();
    c.translate(BX, BY + bob); c.rotate(tilt); c.scale(BS, BS);
    // ripples around the hull (马远's few water lines)
    for (let k = 0; k < 4; k++) {
      const ph = ((t * 0.25 + k / 4) % 1 + 1) % 1, rx = 110 + ph * 90;
      c.globalAlpha = (1 - ph) * 0.5;
      dry(c, [[-rx, 14 + k * 2], [-rx * 0.4, 13 + k * 2]], 3, 0.4, { seed: k, n: 3 });
      dry(c, [[rx * 0.45, 13 + k * 2], [rx, 15 + k * 2]], 3, 0.4, { seed: k + 9, n: 3 });
    }
    c.globalAlpha = 1;
    const s = fisherState(t);
    // the fisherman (facing left, toward the pelican), on a straw cape, under a bamboo hat
    c.save();
    c.translate(-38, -6);
    c.rotate(-s.lean);
    c.scale(1, 1 + s.breath);
    const cape = [[-14, 0], [-20, -20], [-14, -40], [0, -50], [14, -42], [20, -20], [18, 0]];
    fillA(c, cape, 0.42);
    for (let k = 0; k < 9; k++) dry(c, [[-16 + k * 4, -38 + Math.abs(k - 4) * 3], [-18 + k * 4.4, 2]], 3, 0.55, { seed: k, n: 2, d0: 0.1, d1: 0.5 });
    wet(c, sp([[-14, 0], [-20, -20], [-14, -40], [0, -50]], 4), 2.2, 0.8, { seed: 7 });
    // head + hat
    c.save();
    c.translate(-6, -50); c.rotate(-s.head);
    c.beginPath(); c.arc(-4, -4, 6.5, 0, TAU); c.fillStyle = `rgba(${SILK},1)`; c.fill();
    c.lineWidth = 1.2; c.strokeStyle = `rgba(${INK},0.8)`; c.stroke();
    c.beginPath(); c.arc(-9, -4, 1.1, 0, TAU); c.fillStyle = `rgba(${INK},0.9)`; c.fill();
    const hat = [[-24, -6], [-6, -20], [12, -8], [-4, -9]];
    fillA(c, hat, 0.75);
    wet(c, [[-26, -5], [12, -7]], 2, 0.85, { seed: 8 });
    c.restore();
    // arms + rod
    const hand = [-22 + s.bow * 6, -26 + s.bow * 6];
    wet(c, [[-4, -38], [-14, -30], hand], 5, 0.6, { seed: 9 });
    const rodA = -0.42 + s.rod;
    const tip = [hand[0] - Math.cos(rodA) * 118, hand[1] + Math.sin(rodA) * 118];
    wet(c, sp([[hand[0] + 10, hand[1] + 4], hand, M.mix2(hand, tip, 0.5).map((v, i) => v + (i ? 3 : 0)), tip], 5), 2.2, 0.85, { seed: 10, taper: 0.1, w1: 0.4 });
    c.restore();
    // the slack line: from the rod tip (in boat space) down to the water
    const rodA2 = -0.42 + s.rod, cl = Math.cos(-s.lean), sl = Math.sin(-s.lean);
    const lx = -22 + s.bow * 6 - Math.cos(rodA2) * 118, ly = (-26 + s.bow * 6 + Math.sin(rodA2) * 118) * (1 + s.breath);
    const tipB = [-38 + lx * cl - ly * sl, -6 + lx * sl + ly * cl];
    const wpt = [tipB[0] - 14 + Math.sin(t * 0.9) * 4, 16];
    c.lineWidth = 0.9; c.strokeStyle = `rgba(${INK},0.55)`;
    c.beginPath(); c.moveTo(tipB[0], tipB[1]); c.quadraticCurveTo(tipB[0] + 10, (tipB[1] + wpt[1]) / 2 + 30, wpt[0], wpt[1]); c.stroke();
    c.beginPath(); c.ellipse(wpt[0], wpt[1] + 1, 7 + Math.sin(t * 2) * 1.5, 1.6, 0, 0, TAU); c.lineWidth = 0.8; c.stroke();
    // the hull
    if (inBoat) inBoat();
    const top = [[-100, -12], [-60, -5], [0, -3], [60, -5], [102, -16]];
    const hull = sp(top, 5).concat(sp([[102, -16], [76, 3], [20, 11], [-44, 9], [-88, 1], [-100, -12]], 5));
    C.path(c, hull, true); c.fillStyle = `rgb(${SILK})`; c.fill();
    fillA(c, hull, 0.42);
    c.save(); C.path(c, hull, true); c.clip();
    const g = c.createLinearGradient(0, -10, 0, 12); g.addColorStop(0, `rgba(${INK},0)`); g.addColorStop(1, `rgba(${INK},0.4)`);
    c.fillStyle = g; c.fillRect(-110, -20, 220, 40);
    c.restore();
    wet(c, sp(top, 6), 3.2, 0.9, { seed: 11, taper: 0.1 });
    wet(c, sp([[-96, -9], [-40, -2], [40, -2], [96, -12]], 5), 1.2, 0.5, { seed: 12 });
    // the plank seat + a stern oar
    wet(c, [[40, -6], [48, -30], [58, -32]], 2, 0.7, { seed: 13 });
    // sigh
    if (t > 2.55 && t < 3.6) {
      const k = M.inv(2.55, 3.2, t), fade = 1 - M.smooth(3.1, 3.6, t), pts = [];
      for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push([-58 - u * 30, -62 - u * 26 + Math.sin(u * 8) * 4]); }
      const pp = G.partial(pts, k);
      if (pp.length > 2) wet(c, pp, 2, 0.6 * fade, { seed: 14, taper: 0.4 });
    }
    c.restore();
    return { lean: s.lean };
  }

  // ------------------------------------------------------------- the pelican
  function pelPose(t, st) {
    const o = { tAbs: st + tau(t), fish: 'old', look: [0, 0] };
    o.footDown = M.smooth(1.9, 2.15, t) * (1 - M.smooth(7.15, 7.4, t));
    let look = [0, 0];
    look = M.mix2(look, [0.6, -1], M.pulse(t, 1.1, 0.5));
    if (t > 2.3 && t < 4.4) look = [1, 0.15];
    o.look = look;
    if (t > 3.6 && t < 4.1) o.eye = 'half';
    if (t > 4.1 && t < 4.35) o.eye = 'wide';
    // the dip: lean down to the blank water, pull out a fish, flick it
    const dip = M.keys(t, [[4.3, 0], [4.78, 1.0, E.inCubic], [4.86, 1.03], [5.12, 0.6], [5.28, 0.55], [5.7, 0]]);
    o.lean = dip;
    o.neck = M.keys(t, [[4.3, 0], [4.78, 0.9], [5.12, 0.5], [5.7, 0]]);
    o.headTilt = M.keys(t, [[4.3, 0], [4.78, 0.55], [4.86, 0.58], [5.12, 0.15], [5.2, -0.38, E.outCubic], [5.32, -0.42], [5.7, 0]]);
    o.beakOpen = M.keys(t, [[4.6, 0], [4.76, 0.3], [4.85, 0.1], [5.18, 0.05], [5.24, 0.5], [5.42, 0]]);
    if (t > 4.4 && t < 5.4) o.eye = t < 4.9 ? 'closed' : 'open';
    if (t > 5.25 && t < 6.0) look = [1, -0.4];
    o.look = look;
    // a courteous nod back to the fisherman's bow
    o.headTilt += 0.14 * M.pulse(t, 6.55, 0.3);
    if (t > 6.2 && t < 7.0) o.eye = 'happy';
    if (t > 7.0 && t < 7.8) {
      o.hand = M.keys(t, [[7.0, [114, -224]], [7.12, [106, -254]], [7.22, [100, -236]], [7.32, [108, -252]], [7.42, [100, -236]], [7.8, [114, -224]]]);
      o.bell = t > 7.2 ? M.clamp(1 - (t - 7.2) / 0.7) : 0;
      o.eye = 'happy';
    }
    return o;
  }

  PEL.scene({
    id: 'shuimo',
    year: 1200,
    place: '南宋 · 水墨山水',
    placeEn: 'Southern Song · Ink-wash Landscape (Ma Yuan / Xia Gui)',
    fresh: 58,
    hudDark: true,
    transitionIn: 'ink',
    init() {
      PAPL = bakePaperL();
      WORLD = bakeWorld();
      const wv = bakeWeave();
      OVER = C.make(W, H);
      const ox = OVER.getContext('2d');
      ox.save(); ox.scale(1.5, 1.5); ox.globalAlpha = 0.22; ox.fillStyle = ox.createPattern(wv, 'repeat'); ox.fillRect(0, 0, W / 1.5, H / 1.5); ox.restore();
      const g = ox.createRadialGradient(W * 0.5, H * 0.48, H * 0.42, W * 0.5, H * 0.5, H * 1.05);
      g.addColorStop(0, 'rgba(80,50,20,0)'); g.addColorStop(1, 'rgba(80,50,20,0.3)');
      ox.fillStyle = g; ox.fillRect(0, 0, W, H);
      BLC = C.make(PW / 4, PH / 4); BLX = BLC.getContext('2d');
      PWC = C.make(PW, PH); PWX = PWC.getContext('2d');
      PLC = C.make(PW, PH); PLX = PLC.getContext('2d');
      MKC = C.make(PW, PH); MKX = MKC.getContext('2d');
      POEMC = bakePoem();
      SEAL = bakeSeal('渔隐', 200, { seed: 4 });
    },
    render(ctx, t) {
      const st = this.start;
      const cam = camera(t), Z = cam.Z;
      ctx.save();
      // ---- the painting
      const sx0 = cam.cx - 820 / Z, sy0 = cam.cy - 840 / Z;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(WORLD, sx0 - WX0, sy0 - WY0, W / Z, H / Z, 0, 0, W, H);
      ctx.setTransform(Z, 0, 0, Z, 820 - cam.cx * Z, 840 - cam.cy * Z);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // ---- drifting mist
      for (const [mx, my, rx, ry, v, a] of [[630, 640, 520, 70, 14, 0.55], [1900, 520, 800, 46, 9, 0.5], [3000, 600, 600, 60, 12, 0.4], [1230, 520, 420, 40, -10, 0.4]]) {
        const x = mx + v * t;
        ctx.save(); ctx.translate(x, my); ctx.scale(rx / 100, ry / 100);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 100);
        g.addColorStop(0, `rgba(${SILK},${a})`); g.addColorStop(1, `rgba(${SILK},0)`);
        ctx.fillStyle = g; ctx.fillRect(-100, -100, 200, 200);
        ctx.restore();
      }
      // ---- two birds far away
      for (let k = 0; k < 2; k++) {
        const bx = 1700 + t * 22 + k * 40, by = 250 + k * 14 + Math.sin(t * 0.7 + k) * 6, f = Math.sin(t * 7 + k * 2) * 0.5;
        wet(ctx, [[bx - 9, by - 3 - f * 6], [bx, by], [bx + 9, by - 3 - f * 6]], 2.2, 0.5, { seed: k, taper: 0.4 });
      }
      // ---- the boat (the landed fish lies inside it, behind the hull)
      drawBoat(ctx, t, t >= 5.85 ? () => {
        const fl = Math.max(0, 1 - (t - 5.85) / 0.8);
        inkFish(ctx, 52, -14 - Math.abs(Math.sin((t - 5.85) * 14)) * 14 * fl, 0.05 + Math.sin(t * 16) * 0.25 * fl, 0.72, t * 18 * (fl > 0 ? 1 : 0) + 1, 1);
      } : null);
      // ---- the pelican
      const o = pelPose(t, st);
      const PP = PEL.pelican.parts(o);
      const wx = 820 + cam.X, wy = 840;
      washPelican(o, PP, wx, wy);
      const info = PP.info;
      const tip = [wx + info.beakTip[0], wy + info.beakTip[1]];
      ctx.drawImage(MKC, wx + RX0, wy + RY0);
      BLX.clearRect(0, 0, PW / 4, PH / 4); BLX.drawImage(PWC, 0, 0, PW / 4, PH / 4);
      ctx.save(); ctx.globalAlpha = 0.5; ctx.drawImage(BLC, wx + RX0 - 2, wy + RY0, PW, PH); ctx.restore();
      ctx.drawImage(PWC, wx + RX0, wy + RY0);
      ctx.drawImage(PLC, wx + RX0, wy + RY0);
      // ---- the dip: rings on blank water, drops, a brand-new fish
      const dtip = t > 4.7 && t < 6.4 ? PEL.pelican.parts(pelPose(4.82, st)).info.beakTip : [214, -34];
      const DIP = [wx + dtip[0] - 4, Math.max(wy + dtip[1] + 6, 790)];
      if (t > 4.74 && t < 6.4) {
        for (let k = 0; k < 3; k++) {
          const u = M.inv(4.78 + k * 0.14, 5.9 + k * 0.14, t);
          if (u <= 0 || u >= 1) continue;
          ctx.lineWidth = 1.4; ctx.strokeStyle = `rgba(${INK},${0.6 * (1 - u)})`;
          ctx.beginPath(); ctx.ellipse(DIP[0], DIP[1], 14 + u * 110, 3 + u * 10, 0, 0, TAU); ctx.stroke();
        }
        for (let k = 0; k < 9; k++) {
          const u = (t - 4.8) / 0.5;
          if (u < 0 || u > 1) continue;
          const vx = (PEL.hash(k, 1) - 0.5) * 140, vy = -120 - PEL.hash(k, 2) * 160;
          const px = DIP[0] + vx * u, py = DIP[1] + vy * u + 380 * u * u;
          ctx.beginPath(); ctx.ellipse(px, py, 3 + PEL.hash(k, 3) * 3, 2.4, 0, 0, TAU); ctx.fillStyle = `rgba(${INK},${0.75 * (1 - u * 0.6)})`; ctx.fill();
        }
      }
      // the new fish: held at the beak tip, flicked to the boat, landed
      const LAND = [BX + 52 * BS, BY - 14 * BS];
      if (t > 4.85 && t < 5.25) {
        const wig = t * 30;
        inkFish(ctx, tip[0] + 4, tip[1] + 18, PI / 2 + 0.2 + Math.sin(wig) * 0.2, 0.9, wig, M.smooth(4.85, 4.95, t));
        if (t < 5.15) for (let k = 0; k < 3; k++) { const u = ((t * 3 + k / 3) % 1 + 1) % 1; ctx.beginPath(); ctx.arc(tip[0] + 6 + k * 4, tip[1] + 40 + u * 60, 2.2, 0, TAU); ctx.fillStyle = `rgba(${INK},${0.6 * (1 - u)})`; ctx.fill(); }
      } else if (t >= 5.25 && t < 5.85) {
        const u = M.inv(5.25, 5.85, t);
        const a = [tip[0] + 4, tip[1] + 18];
        const px = M.lerp(a[0], LAND[0], u), py = M.lerp(a[1], LAND[1], u) - Math.sin(u * PI) * 300;
        inkFish(ctx, px, py, PI / 2 + u * TAU * 1.5, 0.9, t * 20, 1);
      }
      // ---- the poem writes itself (行书), then the seal
      if (t > 5.95) {
        const S = POEM.size, x0 = POEM.x - S * 3 + S * 0.5, y0 = POEM.y;
        for (let k = 0; k < 14; k++) {
          const col = Math.floor(k / 7), i = k % 7;
          const u = M.clamp((t - 6.0 - k * 0.055) / 0.06);
          if (u <= 0) continue;
          const cx = x0 + S * (2.3 - col * 1.3), cy = y0 + 4 + col * S * 0.3 + i * POEM.gap;
          ctx.save(); ctx.beginPath(); ctx.rect(cx - S * 0.7, cy - 4, S * 1.4, (POEM.gap + 6) * u); ctx.clip();
          ctx.drawImage(POEMC, x0, y0);
          ctx.restore();
        }
        if (t > 6.6) {
          const u = M.clamp((t - 6.6) / 0.2), sz = 74;
          const sc = t < 6.8 ? M.lerp(1.5, 1, E.inQuad(u)) : 1 + 0.05 * Math.exp(-(t - 6.8) * 12) * Math.sin((t - 6.8) * 50);
          ctx.save();
          ctx.translate(x0 + S * (2.3 - 1.3), y0 + S * 0.3 + 7 * POEM.gap + 52);
          ctx.scale(sc, sc);
          ctx.globalAlpha = t < 6.8 ? 0.15 + 0.6 * u * u : 0.9;
          ctx.drawImage(SEAL, -sz / 2, -sz / 2, sz, sz);
          ctx.restore();
        }
      }
      // ---- silk weave + warm light (screen space)
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(OVER, 0, 0);
      ctx.restore();
    },
    cues: [
      { t: 1.2, sfx: 'swish', gain: 0.5 },
      { t: 2.4, sfx: 'whoosh', gain: 0.4 },
      { t: 4.8, sfx: 'splash' },
      { t: 5.85, sfx: 'pop' },
      { t: 6.0, sfx: 'scratch' },
      { t: 6.8, sfx: 'stamp' },
      { t: 7.2, sfx: 'bell' },
    ],
  });
})();
