// ============================================================================
// 明 · 青花瓷 (1420) — a huge Xuande blue-and-white dish turning on a potter's
// wheel. The pelican is painted on the porcelain in cobalt (outline + graded
// wash + heaped iron spots) under a glossy, faintly blue-green glaze.
// Gag: the wheel spins up → treadmill; the medallion's mandarin fish swim over;
// a giant brush paints ruyi clouds and a reign mark 鹈鹕外卖年制; the wheel stops
// dead → inertia skid up the curved rim, dizzy spiral eyes; bell; back on.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = PEL.W, H = PEL.H, TAU = Math.PI * 2;
  const CX = 820, CY = -755; // dish centre on screen
  const RG = 840 - CY; // radius of the rig ground (wheel contact) circle
  const R = { med: 1000, scr0: 1012, scr1: 1106, pet0: 1116, pet1: 1190, road: 1600, wav0: 1618, wav1: 1716, fret0: 1724, fret1: 1744, lip: 1750, edge: 1764, wheel: 1890 };
  const DR = 1768; // dish canvas half size
  const W0 = '#f2f4ee';
  const cob = (a) => `rgba(30,52,138,${a})`;
  const spotc = (a) => `rgba(9,15,50,${a})`;
  const V0 = 260, V1 = 1500;

  let DISH = null, DISHB = null, BACK = null, GLM = null, GLH = null, PEEL = null;
  const PATS = new WeakMap();

  // ----------------------------------------------------------- primitives ---
  function circ(cx, cy, r, n = 40) { return G.circle(cx, cy, r, n); }
  function washPat(x) {
    let p = PATS.get(x);
    if (!p) { p = x.createPattern(PEEL.wash, 'repeat'); PATS.set(x, p); }
    return p;
  }
  // opaque cobalt pre-mixed with white (equals translucent cobalt in multiply)
  const OPQ = [];
  for (let i = 0; i <= 50; i++) { const a = i / 50; OPQ.push(`rgb(${Math.round(255 - a * 225)},${Math.round(255 - a * 203)},${Math.round(255 - a * 117)})`); }
  const opq = (a) => OPQ[Math.max(0, Math.min(50, Math.round(a * 50)))];
  const SPOTS = [0.5, 0.6, 0.7, 0.8, 0.9, 0.97].map((a) => `rgb(${Math.round(255 - a * 246)},${Math.round(255 - a * 240)},${Math.round(255 - a * 205)})`);
  function ink(x, pts, w, a = 0.92, closed = false) {
    if (pts.length < 2) return;
    C.path(x, pts, closed);
    x.lineCap = 'round'; x.lineJoin = 'round';
    const op = x.globalCompositeOperation;
    x.globalCompositeOperation = 'multiply';
    x.strokeStyle = opq(a * 0.17); x.lineWidth = w + 3.4; x.stroke();
    x.globalCompositeOperation = op;
    x.strokeStyle = opq(a); x.lineWidth = w; x.stroke();
  }
  function brushInk(x, pts, w, a = 0.9, seed = 0) {
    if (pts.length < 3) return ink(x, pts, w * 0.7, a);
    C.brush(x, pts, w + 3, cob(a * 0.15), { taper: 0.3, seed, rough: 0.2 });
    C.brush(x, pts, w, cob(a), { taper: 0.3, seed, rough: 0.25 });
  }
  // heaped-and-piled iron spots along a stroke (dens = spots per 100 px)
  function heap(x, pts, dens, seed, size = 1) {
    const r = PEL.rng(seed);
    let acc = r();
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      acc += (Math.hypot(b[0] - a[0], b[1] - a[1]) * dens) / 100;
      while (acc > 1) {
        acc -= 1;
        const k = r(), px = a[0] + (b[0] - a[0]) * k + (r() - 0.5) * 2.4, py = a[1] + (b[1] - a[1]) * k + (r() - 0.5) * 2.4;
        const rr = (0.6 + r() * r() * 2.6) * size;
        x.fillStyle = SPOTS[Math.floor(r() * 6)];
        x.beginPath(); x.ellipse(px, py, rr * 1.25, rr, r() * 3, 0, TAU); x.fill();
        if (r() < 0.3) { x.beginPath(); x.arc(px + (r() - 0.5) * 6, py + (r() - 0.5) * 6, rr * 0.45, 0, TAU); x.fill(); }
      }
    }
  }
  // graded cobalt wash with pooled edges
  function wash(x, pts, a, edge = 0.45, grad = null, mottle = false) {
    C.path(x, pts, true);
    x.globalAlpha = a; x.fillStyle = SOLID && !mottle ? '#3a5ab0' : washPat(x); x.fill();
    if (grad) {
      const b = G.bounds(pts);
      const g = x.createLinearGradient(0, b.y0, 0, b.y1);
      g.addColorStop(0, cob(grad[0])); g.addColorStop(1, cob(grad[1]));
      x.globalAlpha = 1; x.fillStyle = g; x.fill();
    }
    if (edge > 0 && (!NOEDGE || edge >= 0.7)) {
      x.save(); x.clip();
      x.globalAlpha = Math.min(1, a * edge + 0.06); x.strokeStyle = cob(0.9); x.lineWidth = 7; x.lineJoin = 'round'; x.stroke();
      x.restore();
    }
    x.globalAlpha = 1;
  }
  function reserve(x, pts, halo = 0, closed = true) {
    const op = x.globalCompositeOperation;
    x.globalCompositeOperation = 'source-over';
    C.path(x, pts, closed);
    x.fillStyle = W0;
    if (closed) x.fill();
    if (halo) { x.strokeStyle = W0; x.lineWidth = halo; x.lineJoin = 'round'; x.stroke(); }
    x.globalCompositeOperation = op;
  }
  // a painted motif: reserve → wash → outline → spots
  let EDGE_DEF = 0.45, NOEDGE = false, MUL = 'multiply', SOLID = false;
  function motif(x, pts, a, o = {}) {
    if (o.reserve !== false) reserve(x, pts, o.halo || 0);
    x.globalCompositeOperation = MUL;
    if (a > 0) wash(x, pts, a, o.edge == null ? EDGE_DEF : o.edge, o.grad || null, o.mottle);
    if (o.lw !== 0) {
      ink(x, pts, o.lw || 2.1, o.la || 0.9, true);
      if (o.heap) heap(x, pts, o.heap, o.seed || 1, o.hs || 1);
    }
  }
  function lens(b, p, w, bend = 0) {
    const dx = p[0] - b[0], dy = p[1] - b[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const m = [b[0] + dx * 0.45 + nx * bend, b[1] + dy * 0.45 + ny * bend];
    return G.spline([b, [m[0] + nx * w / 2, m[1] + ny * w / 2], p, [m[0] - nx * w / 2, m[1] - ny * w / 2]], 7, true);
  }
  function spiral(cx, cy, r0, r1, a0, turns, dir, n = 30) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const k = i / n, a = a0 + dir * turns * TAU * k, r = r0 + (r1 - r0) * k; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return pts;
  }

  // ------------------------------------------------------------ the dish ----
  const pol = (a, r) => [DR + Math.cos(a) * r, DR + Math.sin(a) * r];
  const band = (pts, r0) => pts.map(([u, v]) => pol(u / r0, r0 + v));
  function ring(x, r, w, a = 0.92) { ink(x, circ(DR, DR, r, 360), w, a, true); }

  function buildPeel() {
    // mottled cobalt tile for washes
    const wc = C.make(256, 256), wx = wc.getContext('2d');
    const img = wx.createImageData(256, 256), d = img.data;
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const n = PEL.fbm(x * 0.03, y * 0.03, 3, 5) * 0.7 + PEL.hash(x, y, 9) * 0.3;
      const i = (y * 256 + x) * 4, k = M.clamp((n - 0.3) * 1.7, 0, 1);
      d[i] = 70 - 48 * k; d[i + 1] = 104 - 62 * k; d[i + 2] = 196 - 70 * k; d[i + 3] = 255;
    }
    wx.putImageData(img, 0, 0);
    // tileable orange-peel shading (sum of integer-frequency waves)
    const pc = C.make(256, 256), px = pc.getContext('2d'), pim = px.createImageData(256, 256), pd = pim.data;
    const hf = new Float32Array(256 * 256), f = (X, Y) => PEL.fbm(X * 0.085, Y * 0.085, 2, 31);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const u = x / 256, v = y / 256;
      hf[y * 256 + x] = f(x, y) * (1 - u) * (1 - v) + f(x - 256, y) * u * (1 - v) + f(x, y - 256) * (1 - u) * v + f(x - 256, y - 256) * u * v;
    }
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const h = (X, Y) => hf[((Y + 256) % 256) * 256 + ((X + 256) % 256)];
      const s = (h(x + 1, y) - h(x - 1, y)) * 0.6 + (h(x, y + 1) - h(x, y - 1)) * 0.8;
      const i = (y * 256 + x) * 4;
      pd[i] = pd[i + 1] = pd[i + 2] = M.clamp(128 + s * 1100, 0, 255); pd[i + 3] = 255;
    }
    px.putImageData(pim, 0, 0);
    PEEL = { wash: wc, peel: pc };
  }

  function lotusBlossom(x, m, seed) {
    const P = (pts) => pts.map(m);
    const petals = [
      [[-12, 10], [-31, 17], 12, 3], [[12, 10], [31, 17], 12, -3],
      [[-11, 3], [-33, -11], 15, 2], [[11, 3], [33, -11], 15, -2],
      [[-6, -2], [-19, -24], 13, 1], [[6, -2], [19, -24], 13, -1],
      [[0, -5], [0, -33], 15, 0],
    ];
    petals.forEach(([b, p, w, bend], i) => {
      const pts = P(lens(b, p, w, bend));
      motif(x, pts, 0.42, { lw: 1.7, edge: 0.7, heap: 1.6, seed: seed + i, hs: 0.8 });
      ink(x, P(G.quad(b, M.mix2(b, p, 0.4).map((v, j) => v + (j ? 0 : bend)), M.mix2(b, p, 0.72), 5)), 1, 0.6);
    });
    motif(x, P(G.spline([[-16, 12], [0, 25], [16, 12], [0, 17]], 6, true)), 0.75, { lw: 1.5, heap: 3, seed: seed + 9 });
    motif(x, P(circ(0, 4, 9, 18)), 0.22, { lw: 1.6, edge: 0.3 });
    x.fillStyle = spotc(0.8);
    for (const [px, py] of [[-3, 1], [3, 1], [0, 6], [-4, 7], [4, 7]]) { const q = m([px, py]); x.beginPath(); x.arc(q[0], q[1], 1.6, 0, TAU); x.fill(); }
  }

  function buildDish() {
    const S = DR * 2, c = C.make(S, S), x = c.getContext('2d');
    x.fillStyle = W0; x.beginPath(); x.arc(DR, DR, R.edge, 0, TAU); x.fill();
    x.globalCompositeOperation = 'multiply';
    const rng = PEL.rng(1420);
    // --- medallion: fish-and-waterweed ground (only its rim zone is ever seen)
    for (let k = 0; k < 26; k++) {
      const a = (k / 26) * TAU + rng.range(-0.06, 0.06), r0 = R.med - 12;
      const ix = -Math.cos(a), iy = -Math.sin(a), tx = -Math.sin(a), ty = Math.cos(a);
      const n = rng.int(3, 5);
      for (let j = 0; j < n; j++) {
        const len = rng.range(150, 270), off = (j - n / 2) * 13 + rng.range(-5, 5), ph = rng() * TAU, amp = rng.range(10, 24);
        const pts = [];
        for (let s = 0; s <= len; s += 9) {
          const sw = off + Math.sin(s * 0.022 + ph) * amp * (s / len) + (s / len) * (j - n / 2) * 18;
          pts.push([DR + Math.cos(a) * r0 + ix * s + tx * sw, DR + Math.sin(a) * r0 + iy * s + ty * sw]);
        }
        brushInk(x, pts, 2.6, 0.85, k * 7 + j);
        // feathery leaflets
        for (let q = 2; q < pts.length - 1; q += 1) {
          const p = pts[q], d0 = pts[q - 1], ang = Math.atan2(p[1] - d0[1], p[0] - d0[0]), side = q % 2 ? 1 : -1, L = 9 + 8 * Math.sin(q * 0.7);
          const e = [p[0] + Math.cos(ang + side * 0.9) * L, p[1] + Math.sin(ang + side * 0.9) * L];
          ink(x, G.quad(p, M.mix2(p, e, 0.5).map((v, i) => v + (i ? Math.sin(ang) : -Math.cos(ang)) * 2), e, 4), 1.1, 0.75);
        }
        heap(x, pts, 2.5, k * 31 + j, 0.9);
      }
      if (k % 4 === 1) {
        // a lotus leaf with veins
        const c0 = [DR + Math.cos(a + 0.05) * (R.med - 120), DR + Math.sin(a + 0.05) * (R.med - 120)];
        const lf = G.ellipse(c0[0], c0[1], 58, 40, a + 1.2, 36);
        motif(x, lf, 0.38, { lw: 2, edge: 0.8, heap: 3, seed: k });
        for (let v = 0; v < 9; v++) { const va = a + 1.2 + (v / 9) * TAU; ink(x, [c0, [c0[0] + Math.cos(va) * 50, c0[1] + Math.sin(va) * 34]], 0.9, 0.55); }
      }
      // duckweed
      for (let q = 0; q < 6; q++) {
        const rr = R.med - rng.range(30, 230), aa = a + rng.range(0, 0.24);
        const p = pol(aa, rr);
        x.fillStyle = cob(0.55); x.beginPath(); x.ellipse(p[0], p[1], 4, 3, aa, 0, TAU); x.fill();
        ink(x, circ(p[0], p[1], 4.5, 10), 0.8, 0.7, true);
      }
    }
    ring(x, R.med, 4.2); ring(x, R.med + 9, 1.8);
    // --- interlaced lotus scroll 缠枝莲
    {
      const r0 = (R.scr0 + R.scr1) / 2, N = 24, P = (TAU * r0) / N;
      const stem = [];
      for (let u = 0; u <= TAU * r0 + 4; u += 6) stem.push([u, Math.sin((TAU * u) / P) * 21]);
      brushInk(x, band(stem, r0), 3, 0.92, 3);
      heap(x, band(stem, r0), 1.6, 4);
      for (let k = 0; k < N; k++) {
        const u0 = k * P;
        for (const [uc, sg] of [[u0 + P / 4, 1], [u0 + (3 * P) / 4, -1]]) {
          const vc = -sg * 6;
          // curling branch around the flower + tendril
          const br = [];
          for (let i = 0; i <= 16; i++) { const a = Math.PI * 0.5 * sg + (i / 16) * 3.6 * sg; br.push([uc - 18 + Math.cos(a) * (36 - i), vc + Math.sin(a) * (34 - i * 1.2)]); }
          ink(x, band(br.slice(0, 11), r0), 1.6, 0.85);
          const td = spiral(uc + 34, sg * 22, 9, 2, sg > 0 ? Math.PI : 0, 1.2, sg);
          ink(x, band(td, r0), 1.2, 0.8);
          lotusBlossom(x, ([lx, ly]) => { const u = uc + lx * 0.95, v = vc + ly * sg * -0.95; return pol(u / r0, r0 + v); }, k * 13 + (sg > 0 ? 0 : 7));
        }
        // leaves at the zero crossings
        for (const [uz, sg] of [[u0, 1], [u0 + P / 2, -1]]) {
          for (const side of [-1, 1]) {
            const b = [uz, 0], tip = [uz + side * 34, sg * 30];
            const lf = band(lens(b, tip, 13, side * sg * 4), r0);
            motif(x, lf, 0.78, { lw: 1.5, heap: 3, seed: Math.round(uz) + side, hs: 0.8 });
            ink(x, band(G.quad(b, [uz + side * 15, sg * 10], [uz + side * 27, sg * 23], 5), r0), 0.9, 0.5);
          }
        }
      }
    }
    ring(x, R.scr1 + 2, 1.8); ring(x, R.pet0 - 4, 3.2);
    // --- lotus-petal panels 莲瓣纹 (pointing outward)
    {
      const r0 = R.pet0, h = R.pet1 - R.pet0, N = 120, P = (TAU * r0) / N;
      const all = [[0, 0], [TAU * r0, 0], [TAU * r0, h], [0, h]];
      motif(x, band(G.resample(all, 20), r0), 0.62, { reserve: false, lw: 0, edge: 0 });
      for (let k = 0; k < N; k++) {
        const u0 = k * P, mid = u0 + P / 2;
        const outer = G.spline([[u0 + 3, 1], [u0 + 2.5, 26], [u0 + 9, 48], [mid, h - 3], [u0 + P - 9, 48], [u0 + P - 2.5, 26], [u0 + P - 3, 1]], 5, false);
        const inner = G.spline([[u0 + 10, 4], [u0 + 9.5, 24], [u0 + 14, 40], [mid, h - 15], [u0 + P - 14, 40], [u0 + P - 9.5, 24], [u0 + P - 10, 4]], 5, false);
        const op = band(outer, r0), ip = band(inner, r0);
        reserve(x, op);
        x.globalCompositeOperation = 'multiply';
        wash(x, op, 0.3, 0.5);
        reserve(x, ip);
        x.globalCompositeOperation = 'multiply';
        ink(x, op, 2, 0.92); ink(x, ip, 1.3, 0.85);
        const drop = band(G.spline([[mid, 10], [mid + 7, 18], [mid, 34], [mid - 7, 18]], 5, true), r0);
        motif(x, drop, 0.7, { reserve: false, lw: 1.2, heap: 4, seed: k });
        for (const s of [-1, 1]) ink(x, band(spiral(mid + s * 8, 12, 5, 1.5, s > 0 ? Math.PI : 0, 0.9, s, 14), r0), 1, 0.8);
        heap(x, op, 1.2, 900 + k, 0.8);
      }
    }
    ring(x, R.pet1 + 2, 2.4);
    // --- the road: double ring
    ring(x, R.road, 5); ring(x, R.road + 11, 2.2);
    heap(x, circ(DR, DR, R.road, 720), 1.1, 55, 1);
    // --- sea-wave border 海水纹
    {
      const r0 = R.wav0, N = 64, P = (TAU * r0) / N, h = R.wav1 - R.wav0;
      for (let v = 9; v < h - 3; v += 7) {
        const ln = [];
        for (let u = 0; u <= TAU * r0 + 8; u += 7) ln.push([u, v + 2.2 * Math.sin(u * 0.07 + v * 0.9)]);
        ink(x, band(ln, r0), 0.9, 0.6);
      }
      for (let k = 0; k < N; k++) {
        const u0 = k * P;
        const back = G.cubic([u0 - 6, h - 4], [u0 + 0.26 * P, h - 8], [u0 + 0.4 * P, 30], [u0 + 0.6 * P, 16], 18);
        const curl = spiral(u0 + 0.63 * P, 30, 19, 3, -Math.PI / 2, 1.2, 1, 28);
        const front = G.cubic([u0 + 0.79 * P, 34], [u0 + 0.8 * P, 58], [u0 + 0.86 * P, 80], [u0 + 0.98 * P, h - 2], 12);
        const body = back.concat(curl.slice(0, 13)).concat(front).concat([[u0 + P, h], [u0 - 6, h]]);
        const bp = band(body, r0);
        reserve(x, bp);
        x.globalCompositeOperation = 'multiply';
        wash(x, bp, 0.24, 0.6);
        for (let j = 1; j <= 5; j++) {
          const ln = G.cubic([u0 + j * 5, h - 2], [u0 + 0.28 * P + j * 3, h - 8 - j], [u0 + 0.42 * P + j * 4, 30 + j * 10], [u0 + 0.62 * P + j * 2, 22 + j * 11], 14);
          ink(x, band(ln, r0), 1, 0.75);
        }
        ink(x, band(back, r0), 2.2, 0.95); ink(x, band(curl, r0), 2, 0.95); ink(x, band(front, r0), 1.8, 0.9);
        motif(x, band(circ(u0 + 0.63 * P, 33, 8, 14), r0), 0.8, { reserve: false, lw: 0, edge: 0 });
        for (let c = 0; c < 3; c++) ink(x, band(G.quad([u0 + 0.6 * P - 4 + c * 6, 16 - c], [u0 + 0.66 * P + c * 6, 6 - c * 2], [u0 + 0.72 * P + c * 5, 12 - c], 5), r0), 1.1, 0.85);
        for (const [su, sv, sr] of [[0.82, 10, 2.6], [0.9, 5, 2], [0.95, 14, 1.6]]) ink(x, band(circ(u0 + su * P, sv, sr, 10), r0), 1, 0.85, true);
        heap(x, band(back, r0), 3.2, 300 + k, 1); heap(x, band(curl, r0), 6, 400 + k, 1.1);
      }
    }
    ring(x, R.fret0 - 3, 2.6);
    // --- key-fret 回纹 on the lip
    {
      const r0 = R.fret0, N = 500, P = (TAU * r0) / N;
      for (let k = 0; k < N; k++) {
        const u = k * P;
        ink(x, band([[u + 1, 17], [u + 1, 2], [u + P - 3, 2], [u + P - 3, 13], [u + 6, 13], [u + 6, 7], [u + P - 9, 7]], r0), 1.3, 0.85);
      }
    }
    ring(x, R.fret1 + 1, 2.2); ring(x, R.lip + 6, 1.4, 0.7);
    DISH = c;
    // rotationally smeared copy (half res) for the fast spin
    const b = C.make(DR, DR), bx = b.getContext('2d');
    for (let j = 0; j < 7; j++) {
      bx.globalAlpha = 1 / (j + 1);
      bx.save(); bx.translate(DR / 2, DR / 2); bx.rotate((j / 6 - 0.5) * 0.07); bx.scale(0.5, 0.5); bx.drawImage(c, -DR, -DR); bx.restore();
    }
    DISHB = b;
  }

  function buildBench() {
    const c = C.make(W, H), x = c.getContext('2d');
    x.fillStyle = '#2a1f17'; x.fillRect(0, 0, W, H);
    const r = PEL.rng(11);
    for (let i = 0; i < 160; i++) {
      const y0 = r() * H, a = 0.03 + r() * 0.06;
      x.strokeStyle = r() < 0.5 ? `rgba(15,9,5,${a * 2})` : `rgba(120,85,55,${a})`;
      x.lineWidth = 1 + r() * 3;
      x.beginPath();
      for (let X = 0; X <= W; X += 40) { const Y = y0 + Math.sin(X * 0.004 + i) * 14 + PEL.noise(X * 0.01, i, 3) * 20; X ? x.lineTo(X, Y) : x.moveTo(X, Y); }
      x.stroke();
    }
    // a saucer of ground cobalt (回青) and splashes on the bench
    const sx = 1790, sy = 1010;
    x.fillStyle = 'rgba(0,0,0,0.45)'; x.beginPath(); x.ellipse(sx + 14, sy + 16, 150, 128, 0, 0, TAU); x.fill();
    const g = x.createRadialGradient(sx - 40, sy - 40, 10, sx, sy, 140);
    g.addColorStop(0, '#f6f7f2'); g.addColorStop(0.8, '#d9ddd6'); g.addColorStop(1, '#9aa09c');
    x.fillStyle = g; x.beginPath(); x.ellipse(sx, sy, 140, 120, 0, 0, TAU); x.fill();
    const g2 = x.createRadialGradient(sx - 20, sy - 20, 4, sx, sy, 92);
    g2.addColorStop(0, '#2b3350'); g2.addColorStop(1, '#141a2c');
    x.fillStyle = g2; x.beginPath(); x.ellipse(sx, sy, 96, 80, 0, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.25)'; x.beginPath(); x.ellipse(sx - 40, sy - 30, 26, 8, -0.4, 0, TAU); x.fill();
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(25,32,60,${0.3 + r() * 0.5})`; x.beginPath(); x.arc(1450 + r() * 470, 760 + r() * 320, 1 + r() * 5, 0, TAU); x.fill(); }
    // wheel head + the dish's cast shadow, baked
    const gw = x.createRadialGradient(CX, CY, R.edge, CX, CY, R.wheel);
    gw.addColorStop(0, '#5b4b3c'); gw.addColorStop(0.7, '#6d5a47'); gw.addColorStop(0.93, '#4b3b2d'); gw.addColorStop(1, '#2c2118');
    x.fillStyle = gw; x.beginPath(); x.arc(CX, CY, R.wheel, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(255,230,200,0.12)'; x.lineWidth = 3; x.beginPath(); x.arc(CX, CY, R.wheel - 8, 0, TAU); x.stroke();
    const sg = x.createRadialGradient(CX, CY, R.edge - 4, CX, CY, R.edge + 70);
    sg.addColorStop(0, 'rgba(10,6,3,0.7)'); sg.addColorStop(1, 'rgba(10,6,3,0)');
    x.fillStyle = sg; x.beginPath(); x.arc(CX, CY, R.edge + 70, 0, TAU); x.fill();
    BACK = c;
  }

  const GLH_REG = [[60, 0, 680, 420], [0, 600, 520, 400], [1360, 120, 560, 600]];
  function buildGlaze() {
    const mk = () => { const c = C.make(W, H), x = c.getContext('2d'); x.save(); x.beginPath(); x.arc(CX, CY, R.edge, 0, TAU); x.clip(); return [c, x]; };
    // multiply layer: blue-green glaze tint, lip fall-off, peel dents, bubbles (+ vignette)
    const cm = C.make(W, H), xm = cm.getContext('2d');
    xm.fillStyle = '#fff'; xm.fillRect(0, 0, W, H);
    xm.save(); xm.beginPath(); xm.arc(CX, CY, R.edge, 0, TAU); xm.clip();
    xm.fillStyle = '#eef5f2'; xm.fillRect(0, 0, W, H);
    const lg = xm.createRadialGradient(CX, CY, R.lip - 30, CX, CY, R.edge);
    lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.6, 'rgba(206,218,222,0.6)'); lg.addColorStop(1, 'rgba(150,166,176,1)');
    xm.fillStyle = lg; xm.fillRect(0, 0, W, H);
    // tilted cavetto towards the rim: a faint cool shading band
    const cg = xm.createRadialGradient(CX, CY, R.pet1, CX, CY, R.lip);
    cg.addColorStop(0, 'rgba(255,255,255,0)'); cg.addColorStop(0.75, 'rgba(232,240,240,1)'); cg.addColorStop(1, 'rgba(214,226,230,1)');
    xm.globalCompositeOperation = 'multiply'; xm.fillStyle = cg; xm.fillRect(0, 0, W, H);
    // peel: keep only dark side
    const pk = C.make(256, 256), pkx = pk.getContext('2d');
    pkx.drawImage(PEEL.peel, 0, 0);
    const pi = pkx.getImageData(0, 0, 256, 256), pd = pi.data;
    for (let i = 0; i < pd.length; i += 4) { const v = pd[i] - 128; const dk = v < 0 ? -v * 0.2 : 0; pd[i] = 255 - dk * 0.9; pd[i + 1] = 255 - dk * 0.8; pd[i + 2] = 255 - dk * 0.7; }
    pkx.putImageData(pi, 0, 0);
    xm.fillStyle = xm.createPattern(pk, 'repeat'); xm.fillRect(0, 0, W, H);
    const r = PEL.rng(5);
    for (let i = 0; i < 900; i++) { xm.fillStyle = `rgba(170,182,186,${0.25 + r() * 0.4})`; xm.beginPath(); xm.arc(r() * W, r() * H, 0.6 + r() * r() * 2.4, 0, TAU); xm.fill(); }
    xm.restore();
    xm.globalCompositeOperation = 'source-over';
    C.vignette(xm, 0.3, '18,22,34', 0.6);
    GLM = cm;
    // screen layer: peel bumps, bubbles' glints, window reflection, rim sheen
    const [ch, xh] = mk();
    xh.fillStyle = '#000'; xh.fillRect(0, 0, W, H);
    for (const [rx, ry, rw, rh] of GLH_REG) for (let i = 0; i < (rw * rh) / 2400; i++) { xh.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`; xh.beginPath(); xh.arc(rx + r() * rw, ry + r() * rh, 0.5 + r() * 1.2, 0, TAU); xh.fill(); }
    xh.save();
    xh.filter = 'blur(14px)';
    // lattice-window reflection (upper left)
    xh.fillStyle = 'rgba(255,255,255,0.34)';
    for (const [px, py] of [[150, 50], [318, 50], [150, 166], [318, 166]]) { PEL.roundRect(xh, px, py, 150, 102, 18); xh.fill(); }
    xh.fillStyle = 'rgba(255,255,255,0.12)'; xh.beginPath(); xh.ellipse(330, 165, 330, 200, -0.2, 0, TAU); xh.fill();
    // second, softer reflection on the right
    xh.fillStyle = 'rgba(255,255,255,0.14)'; xh.beginPath(); xh.ellipse(1560, 230, 160, 70, -0.5, 0, TAU); xh.fill();
    xh.filter = 'blur(6px)';
    xh.lineCap = 'round';
    xh.strokeStyle = 'rgba(255,255,255,0.4)'; xh.lineWidth = 16; xh.beginPath(); xh.arc(CX, CY, R.wav1 - 30, Math.PI * 0.6, Math.PI * 0.69); xh.stroke();
    xh.strokeStyle = 'rgba(255,255,255,0.55)'; xh.lineWidth = 7; xh.beginPath(); xh.arc(CX, CY, R.edge - 7, Math.PI * 0.58, Math.PI * 0.7); xh.stroke();
    xh.strokeStyle = 'rgba(255,255,255,0.3)'; xh.lineWidth = 6; xh.beginPath(); xh.arc(CX, CY, R.edge - 8, Math.PI * 0.18, Math.PI * 0.3); xh.stroke();
    xh.restore();
    GLH = ch;
  }

  // ----------------------------------------------------------- timeline ----
  function vRoad(t) {
    if (t < 1.2) return V0;
    if (t < 5.4) return V0 + (V1 - V0) * E.inOutQuad(M.inv(1.2, 2.1, t));
    if (t < 7.2) return 0;
    return V0 * E.inOutQuad(M.inv(7.2, 7.9, t));
  }
  function fastK(t) { return t < 5.4 ? (vRoad(t) - V0) / (V1 - V0) : 0; }
  function integ(f, a, b, dt = 0.01) {
    let s = 0;
    for (let u = a; u < b; u += dt) { const h = Math.min(dt, b - u); s += f(u + h * 0.5) * h; }
    return s;
  }
  const phiAt = (t) => integ(vRoad, -1.2, t) / R.road;
  const PHI_STOP = phiAt(5.4);
  function rate(t) {
    if (t < 5.4) return 1 + 2.3 * fastK(t);
    if (t < 7.2) return 0;
    return E.inOutQuad(M.inv(7.2, 7.55, t));
  }
  const W_CR = TAU / PEL.PEDAL_PERIOD;
  const crankRaw = (t) => (t <= 1.2 ? 0 : integ((u) => (rate(u) - 1) * W_CR, 1.2, t, 0.02));
  const CR_END = crankRaw(8.9), CR_CORR = Math.round(CR_END / TAU) * TAU - CR_END;
  function theta(t) {
    if (t < 5.4 || t > 8.2) return 0;
    const u = t - 5.4;
    return 0.37 * Math.exp(-1.55 * u) * Math.sin((u * TAU) / 1.45) * (1 - M.smooth(7.3, 7.95, t));
  }
  const ROLL0 = (RG * theta(5.72)) / 78;
  const ROLL_END = -ROLL0, ROLL_CORR = Math.round(ROLL_END / (TAU / 16)) * (TAU / 16) - ROLL_END;
  function rollExtra(t) {
    if (t < 5.72) return 0;
    return (RG * theta(t)) / 78 - ROLL0 + ROLL_CORR * M.smooth(7.5, 8.7, t);
  }

  function pose(t, tAbs) {
    const th = theta(t);
    const crank = PEL.crankAt(tAbs) + crankRaw(t) + CR_CORR * M.smooth(7.6, 8.8, t);
    const o = { x: CX + RG * Math.sin(th), y: CY + RG * Math.cos(th), rot: -th, crank, fish: 'fresh', spokes: 16 };
    o.wheel = 2.1 * crank + rollExtra(t);
    const ex = { eye: 'open', fast: fastK(t), rateNow: rate(t) };
    const fk = ex.fast;
    o.lean = 0.13 * fk; o.headTilt = 0.08 * fk; o.neck = 0.14 * fk;
    o.beakOpen = fk * (0.14 + 0.08 * Math.sin(t * 23));
    if (fk > 0.5) ex.eye = 'strain';
    // the fish come to watch: a sideways glance
    const watch = M.smooth(2.55, 2.75, t) * (1 - M.smooth(3.35, 3.5, t));
    if (watch > 0.5) { ex.eye = 'open'; o.look = [1, 0.25]; }
    o.beakOpen *= 1 - watch * 0.6;
    // stopped dead: brace, flail, skid with feet down, dizzy
    if (t >= 5.4 && t < 7.3) {
      const u = t - 5.4;
      const jolt = Math.exp(-4 * u) * Math.sin(u * 15);
      o.lean = -0.22 * jolt - 0.05;
      o.headTilt = -0.25 * jolt + (u > 0.2 ? Math.sin(u * 8) * 0.1 * (1 - M.smooth(6.8, 7.2, t)) : 0);
      o.wing = 0.75 * M.smooth(5.4, 5.5, t) * (1 - M.smooth(5.85, 6.1, t));
      o.wingWave = t * 14;
      o.footDown = 0.85 * M.smooth(5.42, 5.5, t) * (1 - M.smooth(5.75, 5.95, t));
      o.beakOpen = 0.45 * M.smooth(5.4, 5.48, t) * (1 - M.smooth(5.8, 6.1, t));
      ex.eye = u > 0.12 && t < 7.12 ? 'dizzy' : 'wide';
      if (ex.eye === 'wide') o.eye = 'wide';
    }
    o.bell = t > 7.2 && t < 7.9 ? 1 - (t - 7.2) / 0.7 : 0;
    if (t > 7.12 && t < 7.4) { ex.eye = 'open'; o.blink = M.pulse(t, 7.22, 0.08); }
    // looking at the brush while it paints
    if (t > 3.62 && t < 5.25) { ex.eye = 'open'; ex.lookBrush = true; }
    return { o, ex };
  }

  // --------------------------------------------------- the painted pelican --
  const WOB = new Set(['body', 'neck', 'head', 'tail', 'wing', 'wingtip', 'beak', 'pouch', 'crest', 'thigh', 'thighFar']);
  const HALO = new Set(['neck', 'head', 'crest', 'beak', 'beakTip', 'pouch', 'body', 'tail', 'wing', 'wingtip']);
  function tubeOf(p) { return G.tube(p.pts, p.w); }
  function paintLinePart(x, p, a, lwOut = 1.3, reserveIt = true) {
    if (reserveIt) { x.globalCompositeOperation = 'source-over'; C.path(x, p.pts, !!p.closed); x.strokeStyle = W0; x.lineWidth = p.w + 3; x.stroke(); }
    x.globalCompositeOperation = MUL;
    C.path(x, p.pts, !!p.closed);
    x.globalAlpha = a; x.strokeStyle = washPat(x); x.lineWidth = p.w; x.stroke(); x.globalAlpha = 1;
    if (p.pts.length === 2) ink(x, tubeOf(p), lwOut, 0.9, true);
    else { C.path(x, p.pts, !!p.closed); x.strokeStyle = cob(0.9); x.lineWidth = p.w + lwOut * 2; x.globalAlpha = 0.25; x.stroke(); x.globalAlpha = 1; }
  }
  function wingPattern(x, pts, seed) {
    const b = G.bounds(pts);
    x.save(); C.path(x, pts, true); x.clip();
    x.beginPath();
    for (let j = 0; j < 4; j++) {
      const y = b.y0 + 12 + j * 10;
      for (let i = 0; i < 6 - j; i++) { const cx = b.x1 - 26 - i * 13 - j * 7; x.moveTo(cx + 6.3, y + 3.4); x.ellipse(cx, y, 7, 6, 0, 0.15 * Math.PI, 0.9 * Math.PI); }
    }
    x.strokeStyle = opq(0.75); x.lineWidth = 1.1; x.stroke();
    x.beginPath();
    for (let j = 0; j < 6; j++) {
      const y0 = b.y0 + 22 + j * 7, x0 = b.x1 - 60 - j * 4;
      x.moveTo(x0, y0); x.quadraticCurveTo(b.x0 + 70, y0 + 6 + j, b.x0 + 4, y0 + 18 + j * 2);
    }
    x.strokeStyle = opq(0.7); x.lineWidth = 1.5; x.stroke();
    x.restore();
  }
  function drawPelican(x, o, ex, t) {
    const { parts, info } = PEL.pelican.parts(o);
    NOEDGE = true; MUL = 'source-over'; SOLID = true;
    x.save();
    x.translate(o.x, o.y); x.rotate(o.rot || 0);
    x.lineCap = 'round'; x.lineJoin = 'round';
    const fk = ex.fast;
    // motion-blurred legs & pedalling whirl
    if (fk > 0.15) {
      x.globalCompositeOperation = MUL;
      const bb = info.bike.bb;
      x.fillStyle = x.strokeStyle = '#4a68b8';
      for (let j = 1; j <= 2; j++) {
        const g = PEL.pelican.parts({ ...o, crank: o.crank - j * 0.62 }).parts;
        x.globalAlpha = 0.2 * fk;
        for (const p of g) {
          if (!/^(leg|legFar|foot|footFar|crank|pedal)$/.test(p.role)) continue;
          if (p.fill) { C.path(x, p.pts, true); x.fill(); }
          else { C.path(x, p.pts, false); x.lineWidth = p.w; x.stroke(); }
        }
      }
      x.globalAlpha = 1;
      for (let k = 0; k < 3; k++) {
        const r = 46 + k * 16, a0 = o.crank * 0.5 + k * 2.1;
        brushInk(x, G.ellipse(bb[0], bb[1] - 4, r, r * 0.92, 0, 18, a0, a0 + 2.2), 2.2, 0.38 * fk, k);
      }
    }
    // reserve halo for the upper bird where it crosses decorated bands
    x.globalCompositeOperation = 'source-over';
    for (const p of parts) if (HALO.has(p.role) && p.fill) reserve(x, p.pts, 12);
    let wingN = 0, bodyPts = null, fishN = 0;
    const blur = ex.rateNow > 1.7;
    for (const p0 of parts) {
      const r = p0.role;
      const p = WOB.has(r) ? { ...p0, pts: G.wobble(p0.pts, 0.9, 7, 0.07) } : p0;
      x.globalCompositeOperation = MUL;
      switch (r) {
        case 'thighFar': motif(x, p.pts, 0.3, { lw: 1.8 }); break;
        case 'legFar': case 'footFar': motif(x, p.pts, 0.66, { lw: 1.6, heap: 3, seed: 3 }); break;
        case 'leg': case 'foot': motif(x, p.pts, 0.5, { lw: 1.9, heap: 2, seed: 4, edge: 0.7 }); break;
        case 'thigh': motif(x, p.pts, 0.16, { lw: 1.9, edge: 0.5 }); break;
        case 'crankFar': case 'crank': paintLinePart(x, p, 0.85, 1); break;
        case 'pedalFar': case 'pedal': motif(x, p.pts, 0.85, { lw: 1.2 }); break;
        case 'tire': {
          C.path(x, p.pts, true); x.globalAlpha = 0.78; x.strokeStyle = washPat(x); x.lineWidth = p.w; x.stroke(); x.globalAlpha = 1;
          const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, rr = b.w / 2;
          ink(x, circ(cx, cy, rr + p.w / 2, 48), 1.8, 0.95, true); ink(x, circ(cx, cy, rr - p.w / 2, 48), 1.4, 0.9, true);
          heap(x, circ(cx, cy, rr, 48), 3.5, Math.round(cx), 1);
          if (blur) { C.path(x, circ(cx, cy, rr - p.w / 2 - 2, 40), true); x.globalAlpha = 0.1 + 0.08 * fk; x.fillStyle = washPat(x); x.fill(); x.globalAlpha = 1; }
          break;
        }
        case 'rim': ink(x, p.pts, 1.4, 0.8, true); break;
        case 'spoke': ink(x, p.pts, 1, blur ? 0.18 : 0.7); break;
        case 'hub': motif(x, p.pts, 0.8, { lw: 1.3, heap: 6, seed: 7 }); break;
        case 'frame': paintLinePart(x, p, 0.58, 1.4); break;
        case 'chainring': ink(x, p.pts, 2.2, 0.9, true); break;
        case 'chain': x.setLineDash([3, 4]); ink(x, p.pts, 1.6, 0.9); x.setLineDash([]); break;
        case 'bar': paintLinePart(x, p, 0.5, 1.2); break;
        case 'saddle': if (p.fill) motif(x, p.pts, 0.72, { lw: 1.5, heap: 3, seed: 8 }); else paintLinePart(x, p, 0.7, 1); break;
        case 'neck': motif(x, p.pts, 0.07, { lw: 2, grad: [0.02, 0.22], edge: 0.35, mottle: true, heap: 1, seed: 5 });
          { const n = p.pts.length / 2; for (let q = 4; q < n - 3; q += 5) { const a = p.pts[q], b = p.pts[p.pts.length - 1 - q]; ink(x, G.quad(M.mix2(a, b, 0.25), M.mix2(a, b, 0.5).map((v, i) => v + (i ? 4 : 0)), M.mix2(a, b, 0.7), 5), 0.9, 0.5); } }
          break;
        case 'tail': motif(x, p.pts, 0.42, { lw: 2, heap: 3, seed: 9, edge: 0.8 });
          { const b = G.bounds(p.pts); for (let i = 0; i < 4; i++) ink(x, G.quad([b.x1 - 6, b.y0 + 12 + i * 8], [b.x0 + 30, b.y0 + 14 + i * 9], [b.x0 + 8, b.y0 + 16 + i * 11], 6), 1, 0.7); }
          break;
        case 'body': bodyPts = p.pts; motif(x, p.pts, 0.07, { lw: 2.3, grad: [0.0, 0.32], edge: 0.4, heap: 1.6, seed: 10, mottle: true });
          { const b = G.bounds(p.pts), rr = PEL.rng(12); for (let i = 0; i < 14; i++) { const px = b.x0 + 40 + rr() * (b.w - 80), py = b.y0 + 30 + rr() * (b.h - 50); ink(x, G.quad([px - 6, py - 3], [px, py + 3], [px + 6, py - 3], 4), 1, 0.45); } }
          break;
        case 'bodyShade': if (bodyPts) { x.save(); C.path(x, bodyPts, true); x.clip(); wash(x, p.pts, 0.12, 0.2); x.restore(); } break;
        case 'wing': wingN++;
          if (wingN === 1) { motif(x, p.pts, 0.3, { lw: 2.2, edge: 0.7, grad: [0.0, 0.2], heap: 2, seed: 13, mottle: true }); wingPattern(x, p.pts, 20); }
          else motif(x, p.pts, 0.28, { lw: 2, edge: 0.7, heap: 1.2, seed: 14 });
          break;
        case 'wingtip': motif(x, p.pts, 0.86, { lw: 1.8, heap: 7, seed: 15 + wingN, hs: 1.1, mottle: true }); break;
        case 'featherLine': ink(x, p.pts, 1.3, 0.75); break;
        case 'fish': fishN++;
          motif(x, p.pts, 0.46, { lw: 1.7, edge: 0.8, heap: 3, seed: 16 + fishN });
          if (fishN === 2) {
            x.save(); C.path(x, p.pts, true); x.clip();
            const b = G.bounds(p.pts);
            for (let i = 0; i < 9; i++) ink(x, G.ellipse(b.x0 + 18 + i * 10, b.y0 + b.h / 2, 7, b.h, 0, 10, -1.2, 1.2), 0.8, 0.5);
            x.restore();
          }
          break;
        case 'pouch': x.globalCompositeOperation = MUL; wash(x, p.pts, 0.2, 0.9); ink(x, p.pts, 2, 0.9, true); heap(x, p.pts, 1, 17, 0.8); break;
        case 'pouchLine': ink(x, p.pts, 1.2, 0.7); break;
        case 'crest': motif(x, p.pts, 0.55, { lw: 1.6, heap: 4, seed: 18 });
          { const b = G.bounds(p.pts); for (let i = 0; i < 3; i++) ink(x, G.quad([b.x1 - 4, b.y0 + 6 + i * 4], [b.x0 + 18, b.y0 + 4 + i * 5], [b.x0 + 2, b.y0 + 6 + i * 6], 5), 0.9, 0.7); }
          break;
        case 'head': motif(x, p.pts, 0.08, { lw: 2.2, grad: [0.0, 0.2], edge: 0.35 }); break;
        case 'beak': motif(x, p.pts, 0.38, { lw: 2, edge: 0.9, heap: 1.2, seed: 19 }); break;
        case 'beakLine': ink(x, p.pts, 1.3, 0.75); break;
        case 'beakTip': motif(x, p.pts, 0.75, { lw: 1.4, heap: 6, seed: 20 }); break;
        case 'eyeWhite': drawEye(x, p, ex, info, o, t); break;
        case 'pupil': case 'glint': case 'lid': case 'eyeLine':
          if (ex.eye === 'open' || ex.eye === 'wide') {
            if (r === 'pupil') { x.fillStyle = spotc(0.95); C.path(x, p.pts, true); x.fill(); }
            else if (r === 'glint') reserve(x, p.pts);
            else if (r === 'lid') motif(x, p.pts, 0.2, { lw: 1.4 });
            else ink(x, p.pts, 2.2, 0.95);
          } else if (r === 'eyeLine' && ex.eye === 'open') ink(x, p.pts, 2.4, 0.95);
          break;
        case 'bell': motif(x, p.pts, 0.45, { lw: 1.5, heap: 4, seed: 21 }); break;
        default: break;
      }
    }
    x.globalCompositeOperation = 'source-over';
    x.restore();
    NOEDGE = false; MUL = 'multiply';
    return info;
  }
  function drawEye(x, p, ex, info, o, t) {
    const e = info.eye;
    if (ex.eye === 'dizzy') {
      reserve(x, circ(e[0], e[1], 10, 16));
      x.globalCompositeOperation = MUL;
      const sp = spiral(e[0], e[1], 10, 0.5, t * 9, 2.2, 1, 36);
      ink(x, sp, 1.7, 0.95);
      return;
    }
    if (ex.eye === 'strain') {
      reserve(x, circ(e[0], e[1], 9, 14));
      x.globalCompositeOperation = MUL;
      ink(x, [[e[0] - 8, e[1] - 6], [e[0] + 5, e[1]], [e[0] - 8, e[1] + 5]], 2.4, 0.95);
      ink(x, G.quad([e[0] - 12, e[1] - 13], [e[0], e[1] - 17], [e[0] + 12, e[1] - 11], 6), 1.4, 0.8);
      return;
    }
    reserve(x, p.pts);
    x.globalCompositeOperation = MUL;
    ink(x, p.pts, 1.8, 0.95, true);
  }

  // ---------------------------------------------- mandarin fish 鳜鱼 --------
  const FB = G.spline([[106, 2], [88, -18], [56, -34], [12, -43], [-40, -34], [-78, -14], [-84, 0], [-78, 12], [-40, 31], [12, 37], [62, 27], [96, 14]], 6, true);
  const FT = G.spline([[-80, -12], [-118, -36], [-134, -22], [-128, 0], [-134, 22], [-118, 36], [-80, 12]], 6, true);
  const FD1 = [[52, -33], [48, -62], [40, -40], [33, -66], [26, -42], [18, -68], [10, -44], [2, -66], [-6, -44]];
  const FD2 = G.spline([[-6, -44], [-24, -64], [-50, -58], [-66, -30], [-50, -34]], 6, true);
  const FA = G.spline([[-30, 30], [-44, 50], [-64, 38], [-66, 14]], 5, true);
  const FP = G.spline([[22, 32], [8, 54], [30, 48]], 4, true);
  const FPEC = G.spline([[40, 8], [14, 22], [8, 10], [16, -2]], 4, true);
  const FSPOTS = [[8, -12, 11, 7], [-22, 6, 10, 8], [-50, -8, 8, 7], [-12, 22, 9, 6], [30, -22, 8, 6], [-62, 6, 6, 5], [40, 14, 6, 4]];
  function mfish(x, cx, cy, s, sx, ph, seed) {
    x.save();
    x.translate(cx, cy); x.scale(s * sx, s);
    const tw = Math.sin(ph) * 0.24;
    const tail = G.rotAround(FT, -80, 0, tw);
    const fl = Math.sin(ph * 1.3) * 0.08;
    const pec = G.rotAround(FPEC, 40, 8, fl * 3);
    const sil = [FB, tail, FD1.concat([[-6, -38], [52, -30]]), FD2, FA, FP];
    for (const sh of sil) reserve(x, sh, 8 / s);
    x.globalCompositeOperation = 'multiply';
    motif(x, tail, 0.42, { reserve: false, lw: 1.8, heap: 2, seed });
    for (let i = 0; i < 6; i++) { const a = -0.5 + i * 0.2; ink(x, [[-82, 0], [-82 - Math.cos(a) * 46, Math.sin(a) * 40]].map((p) => G.rotAround([p], -80, 0, tw)[0]), 0.8, 0.55); }
    motif(x, FD2, 0.3, { reserve: false, lw: 1.6 });
    motif(x, FA, 0.3, { reserve: false, lw: 1.6 });
    motif(x, FP, 0.35, { reserve: false, lw: 1.4 });
    // spiny dorsal: membrane wash + spines
    motif(x, FD1.concat([[-6, -38], [52, -30]]), 0.28, { reserve: false, lw: 0, edge: 0.3 });
    for (let i = 1; i < FD1.length; i += 2) ink(x, [[FD1[i][0] + 2, -38], FD1[i]], 1.6, 0.95);
    ink(x, FD1, 1.1, 0.8);
    motif(x, FB, 0.12, { reserve: false, lw: 2, grad: [0.36, 0.02], edge: 0.5, heap: 1.2, seed: seed + 1, mottle: true });
    x.save(); C.path(x, FB, true); x.clip();
    for (let i = -8; i < 10; i++) ink(x, G.quad([i * 14 - 40, -50], [i * 14 - 20, 0], [i * 14 - 40, 50], 6), 0.7, 0.32);
    for (const [px, py, rx, ry] of FSPOTS) motif(x, G.ellipse(px, py, rx, ry, px * 0.1, 14), 0.72, { reserve: false, lw: 0, edge: 0.2 });
    wash(x, G.tube([[98, -8], [70, -12], [42, -36]], 10), 0.6, 0);
    x.restore();
    ink(x, G.quad([54, -24], [42, 2], [52, 26], 8), 1.4, 0.85);
    ink(x, [[106, 3], [84, 7]], 1.6, 0.95);
    motif(x, pec, 0.3, { reserve: false, lw: 1.2 });
    reserve(x, circ(70, -12, 8, 14));
    x.globalCompositeOperation = 'multiply';
    ink(x, circ(70, -12, 8, 14), 1.5, 0.95, true);
    x.fillStyle = spotc(0.95); x.beginPath(); x.arc(72, -12, 4.2, 0, TAU); x.fill();
    reserve(x, circ(73.5, -14, 1.4, 6));
    x.restore();
    x.globalCompositeOperation = 'source-over';
  }
  // fish choreography (screen coords): idle in the medallion → swim over → flee
  function bez(p0, p1, p2, p3, k) {
    const u = 1 - k;
    return [u * u * u * p0[0] + 3 * u * u * k * p1[0] + 3 * u * k * k * p2[0] + k * k * k * p3[0], u * u * u * p0[1] + 3 * u * u * k * p1[1] + 3 * u * k * k * p2[1] + k * k * k * p3[1]];
  }
  const FISH = [
    { home: [1185, 112], dir: -1, watch: [1222, 452], go: [[1260, 200], [1300, 360]], back: [[1300, 330], [1240, 180]], home2: [1185, 112], s: 0.72, ph: 0 },
    { home: [545, 150], dir: 1, watch: [1250, 616], go: [[820, 90], [1420, 300]], back: [[1380, 380], [960, 110]], home2: [720, 168], s: 0.66, ph: 2 },
  ];
  function fishState(f, t) {
    const jolt = t > 5.4 ? 46 * Math.exp(-3 * (t - 5.4)) * Math.sin((t - 5.4) * 9) : 0;
    const drag = -38 * fastK(t) * (t < 2.4 ? 1 : 0);
    const idle = (p, sh) => [p[0] + Math.sin(t * 1.3 + sh) * 10 + drag + jolt, p[1] + Math.sin(t * 1.9 + sh) * 5];
    let pos, vx;
    const go = M.inv(2.4, 3.02, t), back = M.inv(3.42, 3.92, t);
    if (t < 2.4) { pos = idle(f.home, f.ph); vx = 0; }
    else if (t < 3.02) { const k = E.inOutSine(go); pos = bez(idle(f.home, f.ph), f.go[0], f.go[1], f.watch, k); vx = bez(f.home, f.go[0], f.go[1], f.watch, Math.min(1, k + 0.02))[0] - bez(f.home, f.go[0], f.go[1], f.watch, k)[0]; }
    else if (t < 3.42) { pos = [f.watch[0] + Math.sin(t * 5 + f.ph) * 4, f.watch[1] + Math.sin(t * 3.7 + f.ph) * 6]; vx = 0; }
    else if (t < 3.92) { const k = E.inOutQuad(back); pos = bez(f.watch, f.back[0], f.back[1], f.home2, k); vx = bez(f.watch, f.back[0], f.back[1], f.home2, Math.min(1, k + 0.02))[0] - pos[0]; }
    else { pos = idle(f.home2, f.ph); vx = 0; }
    // facing: towards the pouch while watching, else along the motion
    let face = f.dir;
    if (t >= 2.4 && t < 3.92) face = t < 3.02 ? (vx < -0.5 ? -1 : vx > 0.5 ? 1 : f.dir) : t < 3.42 ? -1 : (vx < 0 ? -1 : 1);
    const tailSpeed = 6 + 14 * fastK(t) + (t > 2.4 && t < 3.92 ? 10 : 0);
    return { pos, face, ph: t * tailSpeed + f.ph };
  }

  // -------------------------------------------------- brush & its painting -
  const CLOUD = (() => {
    const s = [];
    s.push(spiral(0, -2, 26, 5, Math.PI, 1.15, 1));
    s.push(spiral(-36, 10, 18, 4, 0, 1.1, -1));
    s.push(spiral(36, 10, 18, 4, Math.PI, 1.1, 1));
    s.push(G.cubic([-54, 12], [-48, 34], [-14, 36], [0, 26], 12).concat(G.cubic([0, 26], [14, 36], [48, 34], [54, 12], 12).slice(1)));
    s.push(G.cubic([52, 4], [90, -6], [130, 10], [190, 22], 16));
    s.push(G.cubic([54, 30], [96, 34], [140, 30], [190, 22], 16));
    s.push(G.cubic([76, 18], [100, 15], [130, 19], [160, 22], 10));
    const lens = s.map((p) => G.length(p)), tot = lens.reduce((a, b) => a + b, 0);
    return { s, lens, tot, blob: G.ellipse(0, 9, 58, 29, 0, 30), tail: G.tube(G.cubic([50, 16], [96, 12], [140, 20], [188, 22], 14), (u) => 22 * (1 - u) + 2) };
  })();
  const CLOUDS = [
    { c: [1215, 470], s: 1.0, m: 1, t0: 3.6, t1: 3.8 },
    { c: [1238, 702], s: 0.86, m: 1, t0: 3.87, t1: 4.07 },
    { c: [690, 476], s: 0.68, m: -1, t0: 4.14, t1: 4.34 },
    { c: [480, 652], s: 0.92, m: -1, t0: 4.41, t1: 4.61 },
  ];
  const MARK = { c: [300, 520], ring0: 4.7, ring1: 4.83, ch0: 4.84, chd: 0.05, chars: [['鹈', 27, -48], ['鹕', 27, 0], ['外', 27, 48], ['卖', -27, -48], ['年', -27, 0], ['制', -27, 48]] };
  const MARK_END = MARK.ch0 + MARK.chd * 6;
  function cloudLocal(k) {
    // strokes revealed up to k; returns the tip point (local)
    let rem = k * CLOUD.tot, tip = CLOUD.s[0][0];
    const out = [];
    for (let i = 0; i < CLOUD.s.length; i++) {
      if (rem <= 0) break;
      const L = CLOUD.lens[i];
      const pp = rem >= L ? CLOUD.s[i] : G.partial(CLOUD.s[i], rem / L);
      out.push(pp); tip = pp[pp.length - 1]; rem -= L;
    }
    return { out, tip };
  }
  const toCloud = (cl, p) => [cl.c[0] + p[0] * cl.s * cl.m, cl.c[1] + p[1] * cl.s];
  function drawClouds(x, t) {
    for (let i = 0; i < CLOUDS.length; i++) {
      const cl = CLOUDS[i];
      if (t < cl.t0) continue;
      const k = M.inv(cl.t0, cl.t1, t), { out } = cloudLocal(k);
      x.save(); x.translate(cl.c[0], cl.c[1]); x.scale(cl.s * cl.m, cl.s);
      x.globalCompositeOperation = 'multiply';
      const wk = M.smooth(0.55, 1, k);
      if (wk > 0) { x.globalAlpha = wk; wash(x, CLOUD.blob, 0.2, 0.3); wash(x, CLOUD.tail, 0.16, 0.2); x.globalAlpha = 1; }
      out.forEach((pp, j) => { ink(x, pp, 2.6, 0.93); heap(x, pp, 2.4, i * 10 + j, 1); });
      x.restore();
    }
    // reign mark in a double ring
    if (t >= MARK.ring0) {
      const [mx, my] = MARK.c;
      x.globalCompositeOperation = 'multiply';
      const k1 = M.inv(MARK.ring0, MARK.ring1, t), k2 = M.inv(MARK.ring0 + 0.05, MARK.ring1 + 0.03, t);
      const r1 = G.ellipse(mx, my, 92, 92, 0, 72, -Math.PI / 2, -Math.PI / 2 + TAU * k1);
      const r2 = G.ellipse(mx, my, 80, 80, 0, 72, -Math.PI / 2, -Math.PI / 2 + TAU * k2);
      if (k1 > 0) { ink(x, r1, 3.4, 0.93); heap(x, r1, 2, 61, 1); }
      if (k2 > 0) ink(x, r2, 1.7, 0.9);
      MARK.chars.forEach(([ch, dx, dy], i) => {
        const k = M.inv(MARK.ch0 + i * MARK.chd, MARK.ch0 + (i + 1) * MARK.chd, t);
        if (k <= 0) return;
        x.save();
        x.beginPath(); x.rect(mx + dx - 30, my + dy - 26, 60, 52 * k); x.clip();
        T.draw(x, ch, mx + dx, my + dy + 1, { size: 44, font: 'brush', color: cob(0.95), align: 'center', base: 'middle', stroke: cob(0.18), strokeW: 4 });
        x.restore();
      });
      x.globalCompositeOperation = 'source-over';
    }
  }
  // the brush tip path & lift through the painting beat
  function brushState(t) {
    if (t < 3.22 || t > 5.62) return null;
    const off = [1500, -420];
    const startOf = (cl) => toCloud(cl, CLOUD.s[0][0]);
    const endOf = (cl) => toCloud(cl, cloudLocal(1).tip);
    const markTip = (k) => [MARK.c[0] + Math.cos(-Math.PI / 2 + TAU * k) * 92, MARK.c[1] + Math.sin(-Math.PI / 2 + TAU * k) * 92];
    let tip, lift;
    const move = (a, b, k) => { const e = E.inOutQuad(k); return [M.lerp(a[0], b[0], e), M.lerp(a[1], b[1], e) - Math.sin(Math.PI * k) * 40]; };
    if (t < 3.6) { const k = M.inv(3.22, 3.6, t); tip = move(off, startOf(CLOUDS[0]), E.outCubic(k)); lift = 1 - E.outCubic(k); return { tip, lift }; }
    for (let i = 0; i < CLOUDS.length; i++) {
      const cl = CLOUDS[i];
      if (t >= cl.t0 && t <= cl.t1) return { tip: toCloud(cl, cloudLocal(M.inv(cl.t0, cl.t1, t)).tip), lift: 0 };
      const nx = CLOUDS[i + 1];
      if (nx && t > cl.t1 && t < nx.t0) { const k = M.inv(cl.t1, nx.t0, t); return { tip: move(endOf(cl), startOf(nx), k), lift: Math.sin(Math.PI * k) * 0.5 }; }
    }
    const last = CLOUDS[CLOUDS.length - 1];
    if (t < MARK.ring0) { const k = M.inv(last.t1, MARK.ring0, t); return { tip: move(endOf(last), markTip(0), k), lift: Math.sin(Math.PI * k) * 0.5 }; }
    if (t < MARK.ring1 + 0.01) return { tip: markTip(M.inv(MARK.ring0, MARK.ring1, t)), lift: 0 };
    if (t < MARK_END) {
      const i = Math.min(5, Math.floor((t - MARK.ch0) / MARK.chd)), k = ((t - MARK.ch0) / MARK.chd) - i;
      const [, dx, dy] = MARK.chars[Math.max(0, i)];
      return { tip: [MARK.c[0] + dx + Math.sin(k * 19) * 14, MARK.c[1] + dy - 20 + 40 * Math.max(0, k)], lift: 0.05 + 0.1 * Math.abs(Math.sin(k * 9)) };
    }
    // stamp: a firm dab in the middle, then away
    if (t < 5.2) { const k = M.inv(MARK_END, 5.2, t); return { tip: [MARK.c[0] + 4, MARK.c[1] + 2], lift: 0.25 * Math.abs(Math.sin(k * Math.PI)) - 0.08 * M.pulse(t, 5.16, 0.03) }; }
    const k = E.inCubic(M.inv(5.2, 5.62, t));
    return { tip: move([MARK.c[0] + 4, MARK.c[1] + 2], [MARK.c[0] + 1300, -520], k), lift: k };
  }
  function drawBrush(x, st, t) {
    const ang = -1.02 + 0.06 * Math.sin(t * 3.1) - st.lift * 0.1;
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    const P = (s, w) => [st.tip[0] + dx * s + nx * w, st.tip[1] + dy * s + ny * w];
    const press = M.clamp(1 - st.lift * 3, 0, 1);
    const bellyW = 24 + press * 4;
    // shadow on the glaze: grows from the tip as the handle rises
    const so = 24 + st.lift * 120;
    x.save();
    x.shadowColor = 'rgba(12,20,40,0.32)'; x.shadowBlur = 18 + st.lift * 14; x.shadowOffsetX = 4000; x.shadowOffsetY = 0;
    x.translate(-4000, 0);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = '#000';
    const sh = [P(0, 0), P(90, -bellyW), P(160, -17), [P(800, -15)[0] + so * 2 + 420, P(800, -15)[1] + so * 3 + 260], [P(800, 15)[0] + so * 2 + 420, P(800, 15)[1] + so * 3 + 260], P(160, 17), P(90, bellyW)];
    const shp = sh.map((p, i) => (i === 0 ? [p[0] + st.lift * 30, p[1] + st.lift * 46] : i < 3 || i > 4 ? [p[0] + so * 0.7, p[1] + so] : p));
    C.path(x, shp, true); x.fill();
    x.restore();
    x.save();
    x.lineJoin = 'round';
    // bamboo handle
    const h0 = P(190, 0), h1 = P(1600, 0);
    const hg = x.createLinearGradient(P(0, -17)[0], P(0, -17)[1], P(0, 17)[0], P(0, 17)[1]);
    hg.addColorStop(0, '#6e5428'); hg.addColorStop(0.28, '#e3c98c'); hg.addColorStop(0.5, '#c8a45e'); hg.addColorStop(1, '#5a4320');
    x.strokeStyle = hg; x.lineWidth = 32; x.lineCap = 'butt';
    x.beginPath(); x.moveTo(h0[0], h0[1]); x.lineTo(h1[0], h1[1]); x.stroke();
    for (const s of [470, 760, 1050, 1340]) {
      const a = P(s, -17), b = P(s, 17);
      x.strokeStyle = 'rgba(60,40,15,0.75)'; x.lineWidth = 3; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
      const a2 = P(s + 5, -17), b2 = P(s + 5, 17);
      x.strokeStyle = 'rgba(255,240,200,0.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(a2[0], a2[1]); x.lineTo(b2[0], b2[1]); x.stroke();
    }
    for (let i = 0; i < 6; i++) { const a = P(220, -11 + i * 4.4), b = P(1600, -11 + i * 4.4); x.strokeStyle = 'rgba(90,65,30,0.12)'; x.lineWidth = 1; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
    // ferrule (horn band)
    const fg = x.createLinearGradient(P(0, -19)[0], P(0, -19)[1], P(0, 19)[0], P(0, 19)[1]);
    fg.addColorStop(0, '#1b120c'); fg.addColorStop(0.3, '#6d4a2f'); fg.addColorStop(1, '#140c07');
    C.path(x, [P(150, -19), P(196, -18), P(196, 18), P(150, 19)], true); x.fillStyle = fg; x.fill();
    // hair belly: cream goat hair, wet cobalt (grey-black before firing) at the point
    const flex = (1 - st.lift) * 0.12;
    const belly = G.spline([P(-2 - press * 4, 0), P(40, -bellyW * 0.75 - flex * 30), P(95, -bellyW), P(150, -18), P(150, 18), P(95, bellyW), P(40, bellyW * 0.75 - flex * 30)], 8, true);
    const bg = x.createLinearGradient(st.tip[0], st.tip[1], P(150, 0)[0], P(150, 0)[1]);
    bg.addColorStop(0, '#11172c'); bg.addColorStop(0.5, '#262d48'); bg.addColorStop(0.68, '#8d8a86'); bg.addColorStop(1, '#e9dfc6');
    C.path(x, belly, true); x.fillStyle = bg; x.fill();
    x.save(); C.path(x, belly, true); x.clip();
    for (let i = -6; i <= 6; i++) { const a = P(150, i * 3), b = P(10, i * 1.2); x.strokeStyle = i % 2 ? 'rgba(255,250,235,0.18)' : 'rgba(10,10,20,0.2)'; x.lineWidth = 1; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
    const sp = P(55, -9);
    x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.ellipse(sp[0], sp[1], 22, 4, ang, 0, TAU); x.fill();
    x.restore();
    x.restore();
    // wet bead at the tip while painting
    if (press > 0.5) { x.fillStyle = 'rgba(20,28,60,0.55)'; x.beginPath(); x.arc(st.tip[0], st.tip[1], 3.5, 0, TAU); x.fill(); }
  }

  // ------------------------------------------------------ wheel & dish -----
  function drawWheelHead(x, phi) {
    x.drawImage(BACK, 0, 590, W, 490, 0, 590, W, 490);
    x.save(); x.translate(CX, CY); x.rotate(phi);
    x.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      x.strokeStyle = 'rgba(25,16,10,0.55)'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(Math.cos(a) * R.edge, Math.sin(a) * R.edge); x.lineTo(Math.cos(a) * (R.wheel - 4), Math.sin(a) * (R.wheel - 4)); x.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 0.71, r = R.edge + 30 + (i % 4) * 22;
      x.strokeStyle = `rgba(200,190,170,${0.12 + (i % 3) * 0.06})`; x.lineWidth = 6 + (i % 3) * 4;
      x.beginPath(); x.arc(0, 0, r, a, a + 0.25 + (i % 2) * 0.2); x.stroke();
    }
    for (const a of [0.4, 0.4 + Math.PI]) { x.fillStyle = '#140d08'; x.beginPath(); x.arc(Math.cos(a) * (R.wheel - 48), Math.sin(a) * (R.wheel - 48), 15, 0, TAU); x.fill(); }
    x.restore();
  }
  function drawDish(x, phi, t) {
    const v = vRoad(t), k = M.clamp((v - 420) / (V1 - 700), 0, 1);
    x.fillStyle = W0; x.beginPath(); x.arc(CX, CY, R.road - 6, 0, TAU); x.arc(CX, CY, R.pet1 + 6, 0, TAU, true); x.fill('evenodd');
    x.save();
    x.beginPath(); x.arc(CX, CY, R.pet1 + 8, 0, TAU); x.moveTo(CX + R.edge + 2, CY); x.arc(CX, CY, R.edge + 2, 0, TAU); x.arc(CX, CY, R.road - 8, 0, TAU, true);
    x.clip('evenodd');
    x.translate(CX, CY); x.rotate(phi);
    if (k < 1) x.drawImage(DISH, -DR, -DR);
    if (k > 0) { x.globalAlpha = k; x.drawImage(DISHB, -DR, -DR, DR * 2, DR * 2); x.globalAlpha = 1; }
    x.restore();
    if (k > 0) {
      // concentric streaks (painted wheel-lines)
      x.save(); x.globalCompositeOperation = 'multiply';
      for (let i = 0; i < 7; i++) {
        const r = [R.scr0 + 30, R.scr1 - 20, R.pet0 + 26, R.pet1 - 14, R.wav0 + 26, R.wav0 + 60, R.wav1 - 12][i];
        x.strokeStyle = cob(0.1 * k); x.lineWidth = 6 + (i % 3) * 5;
        x.beginPath(); x.arc(CX, CY, r, 0, TAU); x.stroke();
      }
      x.restore();
    }
  }

  // ----------------------------------------------------------- the scene ---
  PEL.scene({
    id: 'porcelain',
    year: 1420,
    place: '明 · 青花瓷',
    placeEn: 'Ming Dynasty · Blue-and-White Porcelain',
    fresh: 52,
    hudDark: true,
    transitionIn: 'wipe',
    init() {
      buildPeel();
      buildDish();
      buildBench();
      buildGlaze();
    },
    render(ctx, t) {
      SOLID = true;
      const tAbs = this.start + t;
      const phi = phiAt(t);
      ctx.save();
      // camera jolt when the wheel stops dead
      if (t > 5.4 && t < 6.2) { const u = t - 5.4, a = 9 * Math.exp(-6 * u); ctx.translate(Math.sin(u * 47) * a, Math.cos(u * 39) * a * 0.6); }
      if (t > 5.4 && t < 6.2) { ctx.fillStyle = '#20170f'; ctx.fillRect(-20, H - 30, W + 40, 60); }
      drawWheelHead(ctx, phi);
      drawDish(ctx, phi, t);
      // painting that lives on the dish: screen-locked during the spin, rides the dish after the stop
      const dphi = t > 5.4 ? phi - PHI_STOP : 0;
      ctx.save();
      if (dphi) { ctx.translate(CX, CY); ctx.rotate(dphi); ctx.translate(-CX, -CY); }
      // skid streaks on the road (dry brush)
      if (t > 5.42) {
        const thMax = Math.min(theta(Math.min(t, 5.72)), 0.2);
        if (thMax > 0.005) {
          ctx.globalCompositeOperation = 'multiply';
          for (const [dx, rr] of [[-122, 1597], [122, 1597], [-118, 1601], [126, 1601]]) {
            const a0 = Math.PI / 2 - dx / RG, a1 = a0 - thMax;
            const pts = G.ellipse(CX, CY, rr, rr, 0, 30, a1, a0);
            brushInk(ctx, pts, 3.2, 0.5, dx);
          }
          ctx.globalCompositeOperation = 'source-over';
        }
      }
      drawClouds(ctx, t);
      ctx.restore();
      // the medallion's mandarin fish
      for (let i = 0; i < FISH.length; i++) { const st = fishState(FISH[i], t); mfish(ctx, st.pos[0], st.pos[1], FISH[i].s, st.face, st.ph, 30 + i * 9); }
      // bubbles from the watching fish
      if (t > 2.9 && t < 3.6) {
        ctx.globalCompositeOperation = 'multiply';
        for (let i = 0; i < 6; i++) {
          const f = FISH[i % 2], age = (t - 2.9 - i * 0.1);
          if (age < 0 || age > 0.6) continue;
          const bx = f.watch[0] - 72 * f.s + Math.sin(age * 9 + i) * 5, by = f.watch[1] - 14 - age * 120;
          ink(ctx, circ(bx, by, 3 + i % 3, 12), 1.2, 0.85, true);
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      // the pelican
      const { o, ex } = pose(t, tAbs);
      const bs = brushState(t);
      if (ex.lookBrush && bs) {
        const inf0 = PEL.pelican.parts(o).info, e = PEL.pelican.toScreen(o, inf0.eye);
        const dx = bs.tip[0] - e[0], dy = bs.tip[1] - e[1], d = Math.hypot(dx, dy) || 1;
        o.look = [dx / d, dy / d];
      }
      const info = drawPelican(ctx, o, ex, t);
      // sweat drops flung from the strained head
      if (t > 1.5 && t < 5.6) {
        const hc = PEL.pelican.toScreen(o, info.headCenter);
        ctx.globalCompositeOperation = 'multiply';
        for (let i = 0; i < 40; i++) {
          const t0 = 1.5 + i * 0.1, age = t - t0;
          if (age < 0 || age > 0.75 || fastK(t0) < 0.35) continue;
          const h = PEL.hash(i, 3), vx = -(170 + h * 200), vy = -(120 + PEL.hash(i, 5) * 160);
          const px = hc[0] - 10 + vx * age, py = hc[1] - 26 + vy * age + 520 * age * age;
          const ang = Math.atan2(vy + 1040 * age, vx) + Math.PI, s = 5 + h * 3.5;
          const drop = [];
          for (let q = 0; q <= 18; q++) { const a = (q / 18) * TAU, lx = Math.cos(a) * s * 1.25, ly = Math.sin(a) * Math.sin(a / 2) * s * 0.95; drop.push([px + lx * Math.cos(ang) - ly * Math.sin(ang), py + lx * Math.sin(ang) + ly * Math.cos(ang)]); }
          motif(ctx, drop, 0.25, { lw: 1.4, edge: 0.4 });
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      // dizzy: little ruyi cloud-curls orbiting the head
      if (t > 5.5 && t < 7.2) {
        const hc = PEL.pelican.toScreen(o, info.headCenter), fade = M.smooth(5.5, 5.7, t) * (1 - M.smooth(6.95, 7.2, t));
        ctx.globalCompositeOperation = 'multiply';
        for (let i = 0; i < 3; i++) {
          const a = t * 5 + (i * TAU) / 3, px = hc[0] + Math.cos(a) * 62, py = hc[1] - 54 + Math.sin(a) * 16;
          ctx.globalAlpha = fade;
          ink(ctx, spiral(px, py, 9, 1.5, a * 2, 1.2, 1, 18), 1.8, 0.9);
          ink(ctx, spiral(px + 12, py + 2, 6, 1, a * 2 + 3, 1, -1, 14), 1.4, 0.85);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      // the glaze over everything painted
      ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(GLM, 0, 0);
      ctx.globalCompositeOperation = 'screen'; for (const [rx, ry, rw, rh] of GLH_REG) ctx.drawImage(GLH, rx, ry, rw, rh, rx, ry, rw, rh);
      ctx.globalCompositeOperation = 'source-over';
      // specular glint that slides across the glaze as the dish turns
      {
        const gx = 1300 + ((((phi * 900) % 1400) + 1400) % 1400) - 700, gy = 300;
        const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 120);
        g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(gx - 120, gy - 120, 240, 240);
      }
      if (bs) drawBrush(ctx, bs, t);
      ctx.restore();
    },
    cues: [
      { t: 1.2, sfx: 'whoosh' },
      { t: 1.8, sfx: 'whoosh', gain: 0.4 },
      { t: 2.4, sfx: 'swish', gain: 0.6 },
      { t: 3.0, sfx: 'pluck', gain: 0.5 },
      { t: 3.6, sfx: 'scratch' },
      { t: 4.14, sfx: 'scratch', gain: 0.8 },
      { t: 4.84, sfx: 'scratch', gain: 0.9 },
      { t: 5.15, sfx: 'stamp' },
      { t: 5.4, sfx: 'boing' },
      { t: 5.42, sfx: 'thud', gain: 0.5 },
      { t: 6.15, sfx: 'boing', gain: 0.35 },
      { t: 7.2, sfx: 'bell' },
      { t: 7.4, sfx: 'whoosh', gain: 0.3 },
    ],
  });
})();
