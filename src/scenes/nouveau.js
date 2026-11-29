// ============================================================================
// 1896 · Art Nouveau · bicycle poster — a Mucha-style colour lithograph from
// the "Cycles ..." poster craze, pasted on a Paris hoarding. Flat pastel stones,
// a dark key line of varying weight, whiplash curves, a Byzantine mosaic halo,
// a floral border, litho grain and slightly misregistered colour stones.
// The pelican is the poster's star: whiplash plumes, flat colour, ironwork bike.
// Gag: the poster composes itself; the allegorical muse takes the handlebar; the
// pelican strikes the heroic pose; "PRIX : 1 POISSON" — the muse reaches for the
// fish, the beak snaps shut; she pouts; the pelican rides out of the poster.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const TAU = M.TAU;
  const W = PEL.W, H = PEL.H;
  const AX = PEL.ANCHOR.x, AY = PEL.ANCHOR.y;

  const KEY = '#2a2019';
  const COL = {
    paper: '#f1e5c9', cream: '#f8efdc', sage: '#a7b38c', sageD: '#7c8a66', sageL: '#cdd4b2', gold: '#d8aa50', goldD: '#a67a2c',
    peach: '#efc29c', rose: '#dba291', roseD: '#b77b6c', green: '#3e5a48', skin: '#f6e0c8', skinS: '#e7c1a0',
    hair: '#c46e38', hairL: '#e0a05c', hairD: '#8a4422', gown: '#b8c49e', gownS: '#8f9d79', lav: '#b9aac4',
  };
  const PX0 = 380, PX1 = 1460, PY0 = 14, PY1 = 1004; // the poster sheet (world coords)
  const BI = 44; // border inset
  const REG = [2.2, -1.3]; // colour stones vs. key stone
  const HCX = 902, HCY = 520, HR = 306; // halo
  const HW = 3600; // hoarding width (world)

  // the hoarding slides as the pelican rides out of the poster
  function slideAt(t) {
    const v = 450;
    if (t <= 6.6) return 0;
    if (t < 7.2) { const u = t - 6.6; return (v * u * u) / 1.2; }
    return v * 0.3 + v * (t - 7.2);
  }

  // ------------------------------------------------------------ helpers ---
  function lg(x, x0, y0, x1, y1, stops) { const g = x.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) g.addColorStop(o, c); return g; }
  function ell(x, cx, cy, rx, ry, rot = 0, a0 = 0, a1 = TAU) { x.beginPath(); x.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), rot, a0, a1); }
  function sline(x, pts, col, w, closed = false) { C.path(x, pts, closed); x.strokeStyle = col; x.lineWidth = w; x.stroke(); }
  function brush(x, pts, w, col, seed = 0, taper = 0.3, rough = 0.12) { if (pts.length > 2) C.brush(x, pts, w, col, { taper, seed, rough }); }
  function flat(x, pts, col, reg = true) {
    x.save();
    if (reg) x.translate(REG[0], REG[1]);
    C.path(x, pts, true);
    x.fillStyle = col;
    x.fill();
    x.restore();
  }
  function sarea(pts) { let a = 0; for (let i = 0, n = pts.length; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return a; }
  // runs of a closed contour whose outward normal faces direction d
  function runs(pts, d, thr) {
    const s = sarea(pts) > 0 ? 1 : -1, n = pts.length, out = [];
    let cur = [];
    for (let i = 0; i < n; i++) {
      const o = pts[(i - 1 + n) % n], q = pts[(i + 1) % n];
      let dx = q[0] - o[0], dy = q[1] - o[1];
      const L = Math.hypot(dx, dy);
      if (L < 1e-6) continue;
      const nx = (s * dy) / L, ny = (-s * dx) / L;
      if (nx * d[0] + ny * d[1] > thr) cur.push(pts[i]);
      else { if (cur.length > 3) out.push(cur); cur = []; }
    }
    if (cur.length > 3) out.push(cur);
    return out;
  }
  // key line: hairline everywhere, swelling on the side away from the light
  function keyline(x, pts, w0 = 1.6, w1 = 5, closed = true) {
    sline(x, pts, KEY, w0, closed);
    if (w1 > w0 && pts.length > 5) { let k = 0; for (const r of runs(pts, [0.45, 0.89], 0.15)) brush(x, r, w1, KEY, k++, 0.45, 0.1); }
  }
  // flat two-tone shading: shadow crescent on the far side of the light
  function twoTone(x, pts, base, shade, dx = -10, dy = -12) {
    x.save();
    x.translate(REG[0], REG[1]);
    C.path(x, pts, true);
    x.fillStyle = shade;
    x.fill();
    x.clip();
    x.translate(dx, dy);
    C.path(x, pts, true);
    x.fillStyle = base;
    x.fill();
    x.restore();
  }
  // whiplash: an S-curve ending in a spiral curl
  function whip(p0, p1, bend, curl, n = 18) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const c1 = [p0[0] + dx * 0.35 + nx * bend * L, p0[1] + dy * 0.35 + ny * bend * L];
    const c2 = [p0[0] + dx * 0.72 - nx * bend * L * 0.8, p0[1] + dy * 0.72 - ny * bend * L * 0.8];
    const pts = G.cubic(p0, c1, c2, p1, n);
    if (curl) {
      const s = Math.sign(curl), r0 = Math.abs(curl);
      const e = pts[pts.length - 2], tx = p1[0] - e[0], ty = p1[1] - e[1], tl = Math.hypot(tx, ty) || 1;
      const qx = -ty / tl, qy = tx / tl;
      const cx = p1[0] + qx * s * r0, cy = p1[1] + qy * s * r0;
      let ang = Math.atan2(p1[1] - cy, p1[0] - cx);
      for (let i = 1; i <= 16; i++) { const k = i / 16; ang += s * 0.4; const r = r0 * (1 - 0.72 * k); pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]); }
    }
    return pts;
  }
  function sparkle(x, cx, cy, r, a) {
    x.save();
    x.globalAlpha *= a;
    x.fillStyle = COL.gold;
    x.strokeStyle = KEY;
    x.lineWidth = 1.2;
    x.beginPath();
    for (let i = 0; i < 8; i++) { const ang = (i / 8) * TAU, rr = i % 2 ? r * 0.28 : r; x.lineTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr); }
    x.closePath();
    x.fill();
    x.stroke();
    x.restore();
  }
  function flower(x, cx, cy, r, petal, rot = 0, n = 5) {
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * TAU;
      ell(x, cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.55, r * 0.32, a);
      x.fillStyle = petal; x.fill();
      x.strokeStyle = KEY; x.lineWidth = 1.1; x.stroke();
    }
    ell(x, cx, cy, r * 0.28, r * 0.28); x.fillStyle = COL.gold; x.fill(); x.strokeStyle = KEY; x.lineWidth = 1; x.stroke();
  }
  function leaf(x, a, b, w, col) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const m1 = [a[0] + dx * 0.45 + nx * w, a[1] + dy * 0.45 + ny * w], m2 = [a[0] + dx * 0.45 - nx * w, a[1] + dy * 0.45 - ny * w];
    const pts = G.quad(a, m1, b, 8).concat(G.quad(b, m2, a, 8));
    flat(x, pts, col);
    sline(x, pts, KEY, 1.3, true);
    sline(x, [a, [a[0] + dx * 0.8, a[1] + dy * 0.8]], 'rgba(42,32,25,0.5)', 0.8);
  }

  // ------------------------------------------------------------ glyphs ----
  const SPL = (p) => G.spline(p, 5);
  const GLY = {
    C: { w: 0.7, s: [G.ellipse(0.37, 0.5, 0.33, 0.48, 0, 26, Math.PI / 4, (7 * Math.PI) / 4)] },
    Y: { w: 0.74, s: [[[0.02, 0.02], [0.37, 0.5]], [[0.72, 0.02], [0.37, 0.5], [0.37, 0.98]]] },
    L: { w: 0.62, s: [[[0.1, 0.0], [0.1, 0.98], [0.6, 0.98]]] },
    E: { w: 0.64, s: [[[0.62, 0.02], [0.1, 0.02], [0.1, 0.98], [0.62, 0.98]], [[0.1, 0.4], [0.5, 0.4]]] },
    S: { w: 0.66, s: [SPL([[0.62, 0.12], [0.36, 0.02], [0.1, 0.18], [0.24, 0.42], [0.52, 0.57], [0.64, 0.8], [0.38, 0.98], [0.05, 0.86]])] },
    P: { w: 0.66, s: [[[0.1, 0.98], [0.1, 0.02]], SPL([[0.1, 0.02], [0.48, 0.02], [0.64, 0.21], [0.5, 0.44], [0.1, 0.46]])] },
    'É': { w: 0.64, s: [[[0.62, 0.02], [0.1, 0.02], [0.1, 0.98], [0.62, 0.98]], [[0.1, 0.4], [0.5, 0.4]], [[0.26, -0.1], [0.48, -0.24]]] },
    I: { w: 0.32, s: [[[0.16, 0.02], [0.16, 0.98]]] },
    A: { w: 0.74, s: [SPL([[0.02, 0.98], [0.1, 0.4], [0.37, 0.02], [0.64, 0.4], [0.72, 0.98]]), [[0.13, 0.6], [0.61, 0.6]]] },
    N: { w: 0.7, s: [[[0.08, 0.98], [0.08, 0.02], [0.62, 0.98], [0.62, 0.02]]] },
  };
  function wordWidth(str, h, sp) { let w = 0; for (const ch of str) w += (GLY[ch] ? GLY[ch].w : 0.3) * h + sp; return w - sp; }
  // decorative lettering; `k(i)` = 0..1 appearance of each letter
  function drawWord(x, str, cx, top, h, fill, inner, k) {
    const sp = h * 0.16, w = wordWidth(str, h, sp);
    let px = cx - w / 2, i = 0;
    for (const ch of str) {
      const g = GLY[ch];
      if (!g) { px += 0.3 * h + sp; i++; continue; }
      const a = k(i);
      if (a > 0) {
        const s = 0.55 + 0.45 * E.outBack(Math.min(1, a));
        const gx = px + (g.w * h) / 2, gy = top + h / 2;
        x.save();
        x.globalAlpha *= Math.min(1, a * 2);
        x.translate(gx, gy);
        x.scale(s, s);
        x.translate(-gx, -gy);
        const strokes = g.s.map((st) => st.map(([u, v]) => [px + u * h, top + v * h]));
        x.lineCap = 'round';
        x.lineJoin = 'round';
        for (const st of strokes) sline(x, st, KEY, h * 0.17 + 5);
        x.save();
        x.translate(REG[0], REG[1]);
        for (const st of strokes) sline(x, st, fill, h * 0.17);
        x.restore();
        for (const st of strokes) sline(x, st, inner, Math.max(1.2, h * 0.025));
        x.restore();
        if (a < 1) sparkle(x, px + g.w * h * 0.9, top + h * 0.1, 16 * Math.sin(Math.PI * a), 1);
      }
      px += g.w * h + sp;
      i++;
    }
  }

  // ------------------------------------------------------------ caches ----
  let HOARD, PAPER, FIELDS, BORDER, HALO, PLANTS, GLOSS, GRAIN;
  function makeGrain() {
    const c = C.make(W, H), x = c.getContext('2d');
    const img = x.createImageData(W, H), d = img.data, r = PEL.rng(1896);
    for (let i = 0; i < d.length; i += 4) {
      const p = i / 4, px = p % W, py = (p / W) | 0;
      const fib = PEL.noise(px * 0.5, py * 0.04, 3) * 0.5 + PEL.noise(px * 0.03, py * 0.6, 4) * 0.5;
      const v = 255 - r() * 26 - (r() < 0.04 ? 30 : 0) - fib * 10;
      d[i] = v; d[i + 1] = v - 2; d[i + 2] = v - 8; d[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  function tornRect(x0, y0, x1, y1, seed, rough = 6) {
    const pts = [], push = (ax, ay, bx, by) => { const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 14)); for (let i = 0; i < n; i++) { const u = i / n; pts.push([ax + (bx - ax) * u + (PEL.hash(i, seed, 1) - 0.5) * rough, ay + (by - ay) * u + (PEL.hash(i, seed, 2) - 0.5) * rough]); } };
    push(x0, y0, x1, y0); push(x1, y0, x1, y1); push(x1, y1, x0, y1); push(x0, y1, x0, y0);
    return pts;
  }
  function oldPoster(x, x0, y0, x1, y1, bg, seed, paint) {
    const pts = tornRect(x0, y0, x1, y1, seed, 8);
    x.save();
    x.fillStyle = 'rgba(0,0,0,0.25)';
    C.path(x, pts.map(([a, b]) => [a + 5, b + 6]), true);
    x.fill();
    flat(x, pts, bg, false);
    C.path(x, pts, true);
    x.clip();
    paint(x);
    // sun-faded, glue wrinkles
    x.fillStyle = 'rgba(206,196,172,0.46)';
    x.fillRect(x0, y0, x1 - x0, y1 - y0);
    x.strokeStyle = 'rgba(255,250,235,0.35)';
    x.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) { const yy = y0 + (y1 - y0) * PEL.hash(i, seed, 5); sline(x, G.quad([x0, yy], [(x0 + x1) / 2, yy + 14 * (PEL.hash(i, seed, 6) - 0.5)], [x1, yy + 6], 8), 'rgba(255,250,235,0.3)', 1.2); }
    x.restore();
    sline(x, pts, 'rgba(42,32,25,0.5)', 1.2, true);
  }
  function makeHoard() {
    const c = C.make(HW, H), x = c.getContext('2d');
    // painted planks
    for (let px = 0, i = 0; px < HW; px += 92, i++) {
      x.fillStyle = ['#2f4a3a', '#324e3d', '#2b4535', '#304b3b'][i % 4];
      x.fillRect(px, 0, 92, 840);
      sline(x, [[px, 0], [px, 840]], KEY, 2.2);
      sline(x, [[px + 4, 0], [px + 4, 840]], 'rgba(120,160,130,0.25)', 1.2);
      for (const ny of [60, 420, 790]) { ell(x, px + 46, ny, 3, 3); x.fillStyle = '#1a2a20'; x.fill(); }
    }
    // other posters of the bicycle craze, faded and torn
    oldPoster(x, -40, 70, 352, 780, '#d4693e', 11, (q) => {
      ell(q, 150, 300, 150, 150); q.fillStyle = '#f0dcae'; q.fill(); sline(q, G.circle(150, 300, 150, 60), KEY, 3, true);
      T.draw(q, 'VÉLODROME', 160, 160, { size: 54, font: 'serif', weight: 900, color: KEY, align: 'center' });
      T.draw(q, 'BUFFALO', 160, 540, { size: 70, font: 'serif', weight: 900, color: '#f0dcae', align: 'center', stroke: KEY, strokeW: 4 });
      T.draw(q, 'COURSES · DIMANCHE', 160, 640, { size: 26, font: 'serif', weight: 700, color: KEY, align: 'center' });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; sline(q, [[150 + Math.cos(a) * 60, 300 + Math.sin(a) * 60], [150 + Math.cos(a) * 130, 300 + Math.sin(a) * 130]], '#d4693e', 6); }
    });
    oldPoster(x, 1488, 40, 1898, 800, '#e6c25a', 23, (q) => {
      q.fillStyle = '#b84a3a'; q.fillRect(1488, 40, 410, 70); q.fillRect(1488, 730, 410, 70);
      T.draw(q, 'GRAND', 1693, 230, { size: 70, font: 'serif', weight: 900, color: KEY, align: 'center' });
      T.draw(q, 'BAL', 1693, 400, { size: 170, font: 'serif', weight: 900, color: '#b84a3a', align: 'center', stroke: KEY, strokeW: 5 });
      T.draw(q, 'DU VÉLO-CLUB', 1693, 500, { size: 40, font: 'serif', weight: 700, color: KEY, align: 'center' });
      for (let i = 0; i < 7; i++) flower(q, 1530 + i * 56, 620 + (i % 2) * 30, 18, '#f6ecd2', i);
    });
    oldPoster(x, 1930, 90, 2410, 760, '#7f9cb2', 31, (q) => {
      ell(q, 2170, 360, 170, 170); q.fillStyle = '#efe4c8'; q.fill(); sline(q, G.circle(2170, 360, 170, 60), KEY, 3, true);
      T.draw(q, 'LAIT PUR', 2170, 200, { size: 62, font: 'serif', weight: 900, color: '#b84a3a', align: 'center', stroke: KEY, strokeW: 3 });
      T.draw(q, 'STÉRILISÉ', 2170, 660, { size: 46, font: 'serif', weight: 900, color: '#efe4c8', align: 'center', stroke: KEY, strokeW: 3 });
      for (let i = 0; i < 3; i++) { ell(q, 2110 + i * 60, 400, 22, 30); q.fillStyle = ['#d4693e', '#2a2019', '#8a7a68'][i]; q.fill(); }
    });
    oldPoster(x, 2440, 50, 2880, 800, '#b84a3a', 41, (q) => {
      T.draw(q, 'ABSINTHE', 2660, 170, { size: 64, font: 'serif', weight: 900, color: '#efe4c8', align: 'center', stroke: KEY, strokeW: 3 });
      q.fillStyle = '#5f8a54'; q.fillRect(2620, 300, 80, 260); q.fillRect(2645, 240, 30, 70);
      sline(q, [[2620, 300], [2620, 560], [2700, 560], [2700, 300], [2675, 300], [2675, 240], [2645, 240], [2645, 300], [2620, 300]], KEY, 3);
      T.draw(q, 'SUPÉRIEURE', 2660, 690, { size: 40, font: 'serif', weight: 700, color: '#efe4c8', align: 'center' });
    });
    oldPoster(x, 2910, 70, 3420, 790, '#8a6040', 53, (q) => {
      T.draw(q, 'CHOCOLAT', 3165, 220, { size: 76, font: 'serif', weight: 900, color: '#efd9a8', align: 'center', stroke: KEY, strokeW: 3 });
      ell(q, 3165, 440, 120, 120); q.fillStyle = '#d8aa50'; q.fill(); sline(q, G.circle(3165, 440, 120, 50), KEY, 3, true);
      T.draw(q, 'DE LA MAISON', 3165, 680, { size: 40, font: 'serif', weight: 700, color: '#efd9a8', align: 'center' });
    });
    // rail and pavement
    x.fillStyle = '#26392c'; x.fillRect(0, 840, HW, 34);
    sline(x, [[0, 840], [HW, 840]], KEY, 3);
    sline(x, [[0, 844], [HW, 844]], '#6d8f74', 2);
    sline(x, [[0, 874], [HW, 874]], KEY, 3);
    for (let px = 0, i = 0; px < HW; px += 92, i++) {
      x.fillStyle = ['#2a4233', '#2d4636', '#273e30', '#2b4434'][i % 4];
      x.fillRect(px, 875, 92, 140);
      sline(x, [[px, 875], [px, 1015]], KEY, 2.2);
    }
    sline(x, [[0, 1015], [HW, 1015]], KEY, 3);
    x.fillStyle = '#a49a88'; x.fillRect(0, 1016, HW, H - 1016);
    for (let px = 0; px < HW; px += 130) sline(x, [[px, 1030], [px - 30, H]], 'rgba(42,32,25,0.45)', 1.6);
    return c;
  }
  const PW_ = PX1 - PX0, PH_ = PY1 - PY0;
  function posterCanvas() { const c = C.make(PW_, PH_), x = c.getContext('2d'); x.translate(-PX0, -PY0); x.lineCap = 'round'; x.lineJoin = 'round'; return c; }
  function makePaper() {
    const c = posterCanvas(), x = c.getContext('2d');
    x.fillStyle = COL.paper;
    x.fillRect(PX0, PY0, PW_, PH_);
    // the lithographer's blue-pencil underdrawing
    x.strokeStyle = 'rgba(80,110,160,0.22)';
    x.lineWidth = 1.2;
    x.strokeRect(PX0 + BI, PY0 + BI, PW_ - BI * 2, PH_ - BI * 2);
    sline(x, G.circle(HCX, HCY, HR, 90), 'rgba(80,110,160,0.22)', 1.2, true);
    sline(x, G.circle(HCX, HCY, HR - 40, 90), 'rgba(80,110,160,0.16)', 1, true);
    for (const y of [62, 116, 148, 240]) sline(x, [[PX0 + 120, y], [PX1 - 120, y]], 'rgba(80,110,160,0.18)', 1);
    sline(x, [[PX0 + BI, 840], [PX1 - BI, 840]], 'rgba(80,110,160,0.25)', 1.2);
    return c;
  }
  function makeFields() {
    const c = posterCanvas(), x = c.getContext('2d');
    const ix0 = PX0 + BI, ix1 = PX1 - BI;
    // pale peach sky behind the halo, sage title band with a whiplash lower edge
    flat(x, [[ix0, PY0 + BI], [ix1, PY0 + BI], [ix1, 840], [ix0, 840]], '#f3dcc0', false);
    const band = [[ix0, PY0 + BI], [ix1, PY0 + BI], [ix1, 236]];
    for (let i = 0; i <= 30; i++) { const u = i / 30, px = M.lerp(ix1, ix0, u); band.push([px, 256 + 16 * Math.sin(u * Math.PI * 3) * Math.sin(u * Math.PI)]); }
    flat(x, band, COL.sage, false);
    keyline(x, band.slice(2), 1.6, 4, false);
    // the lower panel for the Chinese gloss
    flat(x, [[ix0, 840], [ix1, 840], [ix1, PY1 - BI], [ix0, PY1 - BI]], COL.sageL, false);
    return c;
  }
  function mosaicBand(x, x0, y0, x1, y1, seed) {
    const r = PEL.rng(seed), s = 13;
    for (let yy = y0 + 2; yy < y1 - 2; yy += s) for (let xx = x0 + 2; xx < x1 - 2; xx += s) {
      const v = r();
      x.fillStyle = v < 0.45 ? COL.gold : v < 0.7 ? '#e3c27a' : v < 0.88 ? COL.sage : COL.cream;
      x.fillRect(xx + 1, yy + 1, Math.min(s - 2.5, x1 - 2 - xx), Math.min(s - 2.5, y1 - 2 - yy));
    }
  }
  function makeBorderFill() {
    const c = posterCanvas(), x = c.getContext('2d');
    const o0 = 14, o1 = BI - 4;
    x.fillStyle = '#6f7c5c';
    x.fillRect(PX0 + o0, PY0 + o0, PW_ - o0 * 2, PH_ - o0 * 2);
    x.clearRect(PX0 + o1, PY0 + o1, PW_ - o1 * 2, PH_ - o1 * 2);
    mosaicBand(x, PX0 + o0, PY0 + o0, PX1 - o0, PY0 + o1, 5);
    mosaicBand(x, PX0 + o0, PY1 - o1, PX1 - o0, PY1 - o0, 6);
    mosaicBand(x, PX0 + o0, PY0 + o1, PX0 + o1, PY1 - o1, 7);
    mosaicBand(x, PX1 - o1, PY0 + o1, PX1 - o0, PY1 - o1, 8);
    for (const [cx, cy] of [[PX0 + 27, PY0 + 27], [PX1 - 27, PY0 + 27], [PX0 + 27, PY1 - 27], [PX1 - 27, PY1 - 27]]) {
      ell(x, cx, cy, 24, 24); x.fillStyle = COL.rose; x.fill(); x.strokeStyle = KEY; x.lineWidth = 2.4; x.stroke();
      flower(x, cx, cy, 18, COL.cream, 0.3, 6);
    }
    for (let i = 0; i < 9; i++) { const cy = 300 + i * 60; for (const cx of [PX0 + 27, PX1 - 27]) { ell(x, cx, cy, 8, 8); x.fillStyle = COL.cream; x.fill(); x.strokeStyle = KEY; x.lineWidth = 1.4; x.stroke(); } }
    return c;
  }
  function makeHalo() {
    const S = 2 * HR + 20, c = C.make(S, S), x = c.getContext('2d'), o = S / 2;
    x.lineCap = 'round';
    const circ = (r) => G.circle(o, o, r, 120);
    flat(x, circ(HR), COL.gold);
    flat(x, circ(HR - 36), COL.rose);
    flat(x, circ(HR - 58), COL.sage);
    // Byzantine tesserae in rings
    const r = PEL.rng(77);
    for (let rr = 30; rr < HR - 66; rr += 15) {
      const n = Math.floor((TAU * rr) / 15);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + (rr % 2) * 0.1, cx = o + Math.cos(a) * rr, cy = o + Math.sin(a) * rr, v = r();
        x.save();
        x.translate(cx + REG[0], cy + REG[1]);
        x.rotate(a);
        x.fillStyle = v < 0.5 ? '#bcc6a2' : v < 0.75 ? COL.sageL : v < 0.9 ? '#e3c27a' : COL.cream;
        x.fillRect(-6, -6, 11.5, 11.5);
        x.restore();
      }
    }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; sline(x, [[o + Math.cos(a) * 40, o + Math.sin(a) * 40], [o + Math.cos(a) * (HR - 64), o + Math.sin(a) * (HR - 64)]], 'rgba(42,32,25,0.18)', 1.2); }
    // pearls and lozenges on the gold ring
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU, cx = o + Math.cos(a) * (HR - 18), cy = o + Math.sin(a) * (HR - 18);
      if (i % 2) { ell(x, cx, cy, 8, 8); x.fillStyle = COL.cream; x.fill(); x.strokeStyle = KEY; x.lineWidth = 1.6; x.stroke(); ell(x, cx, cy, 2.4, 2.4); x.fillStyle = KEY; x.fill(); }
      else { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = COL.sageD; x.beginPath(); x.moveTo(-7, 0); x.lineTo(0, -4); x.lineTo(7, 0); x.lineTo(0, 4); x.closePath(); x.fill(); x.restore(); }
    }
    for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU, cx = o + Math.cos(a) * (HR - 47), cy = o + Math.sin(a) * (HR - 47); ell(x, cx, cy, 4, 4); x.fillStyle = COL.cream; x.fill(); }
    keyline(x, circ(HR), 3, 6);
    sline(x, circ(HR - 36), KEY, 2.4, true);
    sline(x, circ(HR - 58), KEY, 2.4, true);
    sline(x, circ(HR - 66), KEY, 1.2, true);
    flower(x, o, o, 26, COL.cream, 0, 8);
    return c;
  }
  function lily(x, base, top, side, seed) {
    const stem = whip(base, top, 0.12 * side, 0, 30);
    brush(x, stem, 9, KEY, seed, 0.2, 0.05);
    x.save(); x.translate(REG[0], REG[1]); brush(x, stem, 5, COL.sageD, seed + 1, 0.2, 0.05); x.restore();
    for (let i = 0; i < 5; i++) {
      const k = 0.15 + i * 0.13, p = stem[Math.floor(k * (stem.length - 1))], s = i % 2 ? 1 : -1;
      const tip = [p[0] + s * (70 - i * 8), p[1] - 40 + i * 4];
      leaf(x, p, tip, 12 - i, i % 2 ? COL.sage : '#93a37a');
    }
    // lily blossoms (trumpets) near the top
    for (let i = 0; i < 3; i++) {
      const p = stem[stem.length - 1 - i * 5], a = -Math.PI / 2 + (i - 1) * 0.9 * side;
      const tip = [p[0] + Math.cos(a) * 60, p[1] + Math.sin(a) * 60], dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
      const pts = [[p[0], p[1]], [p[0] + dx * 30 + nx * 10, p[1] + dy * 30 + ny * 10], [tip[0] + nx * 26, tip[1] + ny * 26], [tip[0] + dx * 8 + nx * 6, tip[1] + dy * 8 + ny * 6], [tip[0], tip[1]], [tip[0] + dx * 8 - nx * 6, tip[1] + dy * 8 - ny * 6], [tip[0] - nx * 26, tip[1] - ny * 26], [p[0] + dx * 30 - nx * 10, p[1] + dy * 30 - ny * 10]];
      const sp = G.spline(pts, 4, true);
      twoTone(x, sp, COL.cream, COL.peach, -6, -6);
      keyline(x, sp, 1.4, 3.6);
      for (const s of [-1, 1]) sline(x, [[p[0] + dx * 20, p[1] + dy * 20], [tip[0] + nx * 14 * s + dx * 4, tip[1] + ny * 14 * s + dy * 4]], COL.goldD, 1.3);
    }
  }
  function makePlants() {
    const c = posterCanvas(), x = c.getContext('2d');
    lily(x, [470, 840], [520, 420], 1, 3);
    lily(x, [1395, 840], [1350, 330], -1, 9);
    // tendrils along the base
    for (let i = 0; i < 8; i++) { const bx = 470 + i * 128; brush(x, whip([bx, 838], [bx + 60, 806], 0.3, 9), 3, KEY, i, 0.3, 0.05); }
    return c;
  }
  function makeGloss() {
    const c = posterCanvas(), x = c.getContext('2d');
    T.draw(x, '鹈鹕牌自行车 · 质保六千年', (PX0 + PX1) / 2 + REG[0], 932 + REG[1], { size: 44, font: 'serif', weight: 900, color: COL.goldD, align: 'center', spacing: 6 });
    T.draw(x, '鹈鹕牌自行车 · 质保六千年', (PX0 + PX1) / 2, 932, { size: 44, font: 'serif', weight: 900, color: 'rgba(0,0,0,0)', align: 'center', spacing: 6, stroke: KEY, strokeW: 1.6 });
    T.draw(x, 'PARIS · DÉPÔT GÉNÉRAL · 1896', (PX0 + PX1) / 2, 966, { size: 18, font: 'serif', weight: 700, color: KEY, align: 'center', spacing: 4 });
    for (const s of [-1, 1]) brush(x, whip([(PX0 + PX1) / 2 + s * 330, 918], [(PX0 + PX1) / 2 + s * 430, 938], 0.25, 8 * s), 3, KEY, 5, 0.3, 0.05);
    return c;
  }

  // ------------------------------------------------------- the pelican ----
  const PCOL = {
    body: COL.cream, neck: COL.cream, head: COL.cream, tail: COL.cream, crest: '#efd6a0', thigh: COL.cream, thighFar: COL.sageL, lid: COL.cream,
    wing: '#f1e6cb', wingtip: '#55604c', beak: '#e6b058', beakTip: '#d97f58', pouch: '#e9a68e', leg: '#e79458', foot: '#e79458',
    legFar: '#c27448', footFar: '#c27448', eyeWhite: '#fbf4e2', pupil: KEY, fish: '#9fb6bb', saddle: '#86583a', hub: COL.gold, bell: COL.gold, pedal: KEY, pedalFar: KEY,
  };
  const SHADE = { body: '#d8d3b6', neck: '#dcd5b8', head: '#ddd6ba', tail: '#cfcbad', thigh: '#d6d0b2', wing: '#cfd2b0', pouch: '#c8806e', beak: '#c98e44', leg: '#c46e40', foot: '#c46e40', saddle: '#5e3a24', fish: '#7a949a' };
  const S0 = [-50, -210], HIP = [-26, -222];
  // the bicycle's floral ironwork (rig-local, static)
  const IRON = [
    whip([-30, -188], [30, -170], 0.35, 10), whip([60, -191], [20, -160], -0.4, 8), whip([92, -150], [60, -120], 0.4, 9),
    whip([-36, -150], [-70, -120], -0.35, 8), whip([20, -100], [52, -112], 0.4, 7), whip([118, -224], [148, -216], -0.6, 9),
  ];
  const IRONLEAF = [[[30, -170], [44, -186]], [[20, -160], [8, -176]], [[60, -120], [74, -132]], [[-70, -120], [-82, -138]], [[52, -112], [64, -100]]];
  function ironwork(x) {
    for (const l of IRON) brush(x, l, 4.2, KEY, 3, 0.2, 0.05);
    x.save(); x.translate(REG[0], REG[1]);
    for (const l of IRON) brush(x, l, 1.8, COL.gold, 4, 0.2, 0.05);
    x.restore();
    for (const [a, b] of IRONLEAF) leaf(x, a, b, 5, COL.gold);
    flower(x, 100, -212, 9, COL.rose, 0.4, 5);
  }
  function rotU(pts, lean) { return lean ? G.rotAround(pts, HIP[0], HIP[1], lean) : pts; }
  function plumes(x, lean, t) {
    const sw = Math.sin(t * 5) * 4;
    const list = [[[-146, -296], [-214, -330 + sw], 0.22, -7], [[-152, -282], [-228, -288 + sw], -0.15, 7], [[-144, -268], [-202, -240 + sw], -0.25, 6]];
    for (const [a, b, bend, curl] of list) {
      const ln = rotU(whip(a, b, bend, curl, 16), lean);
      const tube = G.tube(ln, (u) => 20 * Math.sin(Math.PI * Math.min(1, u * 1.25 + 0.1)) * (1 - u * 0.5) + 2);
      flat(x, tube, COL.cream);
      sline(x, tube, KEY, 1.5, true);
      brush(x, ln.slice(2, ln.length - 4), 2.6, KEY, 2, 0.4, 0.05);
    }
  }
  function bodyWhips(x, lean) {
    const ls = [whip([60, -268], [-110, -262], 0.08, -9), whip([40, -240], [-96, -236], -0.1, 8), whip([62, -296], [-40, -306], 0.18, -7)];
    for (const l of ls) brush(x, rotU(l, lean), 2.6, KEY, 5, 0.4, 0.05);
  }
  function wingFeathers(x, wingPts, lean) {
    x.save();
    C.path(x, wingPts, true);
    x.clip();
    const feathers = [[[34, -306], [-130, -290]], [[30, -294], [-140, -272]], [[24, -282], [-126, -258]], [[10, -268], [-100, -246]]];
    feathers.forEach(([a, b], i) => {
      const m = M.mix2(a, b, 0.5), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
      const pts = rotU(G.spline([a, [m[0] + nx * 13, m[1] + ny * 13], b, [m[0] - nx * 9, m[1] - ny * 9]], 6, true), lean);
      flat(x, pts, i % 2 ? COL.sageL : '#f6ecd4');
      keyline(x, pts, 1.3, 3.2);
    });
    x.restore();
  }
  function drawPelican(x, o, t) {
    const { parts, info } = PEL.pelican.parts(o);
    x.save();
    x.translate(o.x, o.y);
    x.lineJoin = 'round';
    x.lineCap = 'round';
    let wingN = 0, ironDone = false;
    for (const p of parts) {
      const r = p.role;
      if (r === 'bodyShade' || r === 'featherLine' || r === 'glint') continue;
      if (r === 'neck' && !ironDone) { ironwork(x); ironDone = true; }
      if (r === 'tail') plumes(x, o.lean || 0, t);
      if (p.line) {
        if (r === 'frame' || r === 'bar' || r === 'crank' || r === 'crankFar' || r === 'rack') {
          sline(x, p.pts, KEY, p.w + 3.4, !!p.closed);
          x.save(); x.translate(REG[0], REG[1]); sline(x, p.pts, COL.green, p.w - 0.4, !!p.closed); x.restore();
          if (r === 'frame') sline(x, p.pts, COL.gold, 1.2, false);
          continue;
        }
        if (r === 'tire') { sline(x, p.pts, KEY, p.w, true); continue; }
        if (r === 'rim') { sline(x, p.pts, KEY, 4.2, true); x.save(); x.translate(REG[0], REG[1]); sline(x, p.pts, COL.gold, 2.2, true); x.restore(); continue; }
        if (r === 'spoke') { sline(x, p.pts, 'rgba(42,32,25,0.8)', 1); continue; }
        if (r === 'saddle') { sline(x, p.pts, KEY, p.w + 2); continue; }
        if (r === 'chainring') { sline(x, p.pts, KEY, 4.5, true); x.save(); x.translate(REG[0], REG[1]); sline(x, p.pts, COL.gold, 2, true); x.restore(); continue; }
        sline(x, p.pts, KEY, r === 'eyeLine' ? 2.6 : r === 'chain' ? 2 : 1.5, !!p.closed);
        continue;
      }
      const col = PCOL[r] || COL.cream;
      if (r === 'wing') wingN++;
      if (r === 'hub' && G.bounds(p.pts).w > 10) {
        const b = G.bounds(p.pts), cx = b.x0 + b.w / 2, cy = b.y0 + b.h / 2;
        flower(x, cx, cy, 15, COL.gold, info.wheel * (cx < 0 ? 1.0 : 1.0), 6);
        continue;
      }
      if (SHADE[r]) twoTone(x, p.pts, col, SHADE[r], r === 'pouch' ? -8 : -9, r === 'pouch' ? -14 : -11);
      else flat(x, p.pts, col);
      if (r === 'pouch' && info.fishBody) {
        x.save(); C.path(x, p.pts, true); x.clip();
        flat(x, info.fishBody, 'rgba(150,90,80,0.35)');
        x.restore();
      }
      const small = r === 'eyeWhite' || r === 'pupil' || r === 'hub' || r === 'pedal' || r === 'pedalFar' || r === 'bell' || r === 'beakTip' || r === 'lid';
      keyline(x, p.pts, small ? 1.4 : 1.8, small ? 1.4 : r === 'wingtip' ? 3 : 5.2);
      if (r === 'body') bodyWhips(x, o.lean || 0);
      if (r === 'wing' && wingN === 1) wingFeathers(x, p.pts, o.lean || 0);
      if (r === 'neck') brush(x, rotU(whip([50, -300], [74, -372], -0.12, 0), o.lean || 0), 2.4, KEY, 9, 0.4, 0.05);
      if (r === 'crest') { const b = G.bounds(p.pts); brush(x, whip([b.x0 + 10, b.y0 + 6], [b.x0 - 30, b.y0 - 10], 0.3, -9), 2.6, KEY, 3, 0.3, 0.05); }
      if (r === 'pupil') { const b = G.bounds(p.pts); ell(x, b.x0 + b.w * 0.65, b.y0 + b.h * 0.3, 1.6, 1.6); x.fillStyle = COL.cream; x.fill(); }
      if (r === 'frame') continue;
    }
    x.restore();
    return info;
  }
  function laurel(x, hand, k, t) {
    if (k <= 0) return;
    const tip = [hand[0] + 70 * k, hand[1] - 120 * k];
    const stem = whip(hand, tip, 0.15, 0, 16);
    brush(x, stem, 4, KEY, 1, 0.2, 0.05);
    for (let i = 2; i < stem.length; i += 2) {
      const p = stem[i], a = Math.atan2(tip[1] - hand[1], tip[0] - hand[0]);
      for (const s of [-1, 1]) {
        const b = [p[0] + Math.cos(a + s * 0.8) * 30 * k, p[1] + Math.sin(a + s * 0.8) * 30 * k];
        leaf(x, p, b, 6 * k, i % 4 ? '#8fa46c' : '#a9bb84');
      }
    }
    leaf(x, stem[stem.length - 3], [tip[0] + 10 * k, tip[1] - 22 * k], 6 * k, '#a9bb84');
    for (let i = 0; i < 3; i++) sparkle(x, tip[0] + Math.cos(t * 3 + i * 2.1) * 40, tip[1] + Math.sin(t * 3 + i * 2.1) * 30, 10 * k, 0.9);
  }

  // ---------------------------------------------------------- the muse ----
  function hairStrands(x, Hc, m, front) {
    const ks = front ? [0] : [8, 7, 6, 5, 4, 3, 2, 1];
    for (const k of ks) {
      const root = front ? m.HT([[-6, -30]])[0] : m.HT([[12 + 3 * k, -30 + 8 * k]])[0];
      const L = front ? 170 : 230 + 46 * (k % 3) + 20 * k;
      const a = front ? 1.25 : 0.12 + 0.13 * k;
      const pts = [];
      for (let i = 0; i <= 22; i++) {
        const s = i / 22;
        const base = [root[0] + Math.cos(a) * s * L, root[1] + Math.sin(a) * s * L];
        const wave = (front ? 10 : 26) * Math.pow(s, 0.8) * Math.sin(TAU * s * 1.1 - m.t * 2.4 + k * 0.9) + m.flick * 80 * Math.sin(Math.PI * s) * Math.sin(m.t * 26 - s * 5);
        pts.push([base[0] - Math.sin(a) * wave, base[1] + Math.cos(a) * wave]);
      }
      const end = pts[pts.length - 1], prev = pts[pts.length - 3];
      const curl = whip(prev, end, 0, (k % 2 ? 1 : -1) * (front ? 7 : 12), 2).slice(2);
      const line = pts.concat(curl);
      const wd = front ? 18 : 40 - k * 2;
      const tube = G.tube(line, (u) => wd * Math.pow(1 - u, 0.9) + 2.5);
      flat(x, tube, k % 3 === 0 ? COL.hairD : k % 2 ? COL.hair : COL.hairL);
      sline(x, tube, KEY, 1.5, true);
      for (const off of [-0.25, 0.22]) sline(x, line.slice(1, -6).map(([p, q], i) => { const u = i / line.length; return [p - Math.sin(a) * off * wd * (1 - u), q + Math.cos(a) * off * wd * (1 - u)]; }), k % 3 === 0 ? COL.hairL : COL.hairD, 1);
    }
  }
  function arm(x, sh, hand, bendUp, w0 = 24) {
    const mid = M.mix2(sh, hand, 0.5), dx = hand[0] - sh[0], dy = hand[1] - sh[1], L = Math.hypot(dx, dy) || 1;
    const el = [mid[0] + (dy / L) * bendUp * 30, mid[1] - (dx / L) * bendUp * 30];
    const line = G.spline([sh, el, hand], 8);
    const tube = G.tube(line, (u) => w0 - (w0 - 13) * u);
    twoTone(x, tube, COL.skin, COL.skinS, -5, -6);
    keyline(x, tube, 1.4, 3.4);
  }
  function hand(x, p, ang) {
    const pts = G.transform(G.spline([[0, -7], [14, -8], [24, -3], [24, 4], [12, 8], [0, 7]], 4, true), p[0], p[1], 1, ang);
    flat(x, pts, COL.skin);
    sline(x, pts, KEY, 1.3, true);
    for (let i = 0; i < 3; i++) sline(x, G.transform([[10, -4 + i * 4], [20, -4 + i * 4]], p[0], p[1], 1, ang), 'rgba(42,32,25,0.55)', 0.9);
  }
  function drawMuse(x, m) {
    const Wm = [m.wx, m.wy];
    const N = [Wm[0] - 52, Wm[1] - 178];
    const tilt = -0.06 - 0.14 * m.pout;
    const Hc = [N[0] - 28 + 4 * m.pout, N[1] - 66];
    const S1 = [N[0] - 24, N[1] + 24], S2 = [N[0] + 36, N[1] + 16];
    const HT = (pts) => G.transform(pts, Hc[0], Hc[1], 1.24, tilt);
    m.HT = HT;
    x.save();
    x.globalAlpha = m.alpha;
    x.lineJoin = 'round';
    x.lineCap = 'round';
    hairStrands(x, Hc, m, false);
    // gown: skirt flowing back and dissolving into whiplash folds
    const sw = Math.sin(m.t * 2.2) * 10;
    const skirt = G.spline([[Wm[0] - 28, Wm[1] - 4], [Wm[0] - 72, Wm[1] + 90], [Wm[0] - 60, Wm[1] + 180], [Wm[0] - 26, Wm[1] + 236], [Wm[0] + 60, Wm[1] + 250 + sw * 0.3], [Wm[0] + 170, Wm[1] + 224 + sw], [Wm[0] + 252, Wm[1] + 176 + sw], [Wm[0] + 228, Wm[1] + 112 + sw * 0.6], [Wm[0] + 120, Wm[1] + 50], [Wm[0] + 28, Wm[1] - 6]], 6, true);
    twoTone(x, skirt, COL.gown, COL.gownS, -16, -10);
    keyline(x, skirt, 1.8, 5);
    for (let i = 0; i < 5; i++) brush(x, whip([Wm[0] - 30 + i * 22, Wm[1] + 20], [Wm[0] - 20 + i * 56, Wm[1] + 220 - i * 18 + sw * 0.5], 0.12, i % 2 ? 8 : -8), 2.2, KEY, i, 0.4, 0.05);
    // far arm (behind the torso)
    arm(x, S2, m.far, m.farBend, 22);
    hand(x, m.far, m.farAng);
    // torso: shoulders, bust, bodice
    const torso = G.spline([S1, [N[0] - 2, N[1] + 4], [N[0] + 22, N[1] + 2], [S2[0] + 4, S2[1]], [S2[0] + 12, S2[1] + 30], [Wm[0] + 22, Wm[1] - 72], [Wm[0] + 24, Wm[1] - 8], [Wm[0] - 26, Wm[1] - 4], [Wm[0] - 44, Wm[1] - 58], [Wm[0] - 72, Wm[1] - 98], [Wm[0] - 68, Wm[1] - 128], [S1[0] - 6, S1[1] + 20]], 6, true);
    twoTone(x, torso, COL.skin, COL.skinS, -8, -8);
    const bodice = G.spline([[Wm[0] - 74, Wm[1] - 108], [Wm[0] - 52, Wm[1] - 126], [Wm[0] - 34, Wm[1] - 110], [Wm[0] - 4, Wm[1] - 132], [Wm[0] + 22, Wm[1] - 120], [Wm[0] + 24, Wm[1] - 70], [Wm[0] + 26, Wm[1] + 6], [Wm[0] - 28, Wm[1] + 6], [Wm[0] - 46, Wm[1] - 56]], 6, true);
    twoTone(x, bodice, COL.gown, COL.gownS, -10, -6);
    keyline(x, torso, 1.6, 4.4);
    sline(x, bodice.slice(0, 24), KEY, 1.6);
    for (let i = 0; i < 3; i++) sline(x, G.quad([Wm[0] - 30 + i * 16, Wm[1] - 100 + i * 4], [Wm[0] - 26 + i * 18, Wm[1] - 50], [Wm[0] - 22 + i * 18, Wm[1] - 4], 8), 'rgba(42,32,25,0.45)', 1.1);
    flower(x, Wm[0] - 34, Wm[1] - 112, 10, COL.rose, 0.2, 5);
    // a gold girdle
    sline(x, G.quad([Wm[0] - 30, Wm[1] - 6], [Wm[0], Wm[1] + 2], [Wm[0] + 26, Wm[1] - 6], 10), KEY, 9);
    x.save(); x.translate(REG[0], REG[1]); sline(x, G.quad([Wm[0] - 30, Wm[1] - 6], [Wm[0], Wm[1] + 2], [Wm[0] + 26, Wm[1] - 6], 10), COL.gold, 6); x.restore();
    // neck + head
    const neck = G.tube([[N[0] + 4, N[1] + 10], HT([[2, 34]])[0]], 28);
    flat(x, neck, COL.skin);
    keyline(x, neck, 1.4, 3);
    const back = HT(G.spline([[-26, -34], [-6, -50], [22, -48], [40, -24], [42, 12], [30, 38], [12, 30], [16, 0], [4, -24]], 5, true));
    flat(x, back, COL.hair);
    keyline(x, back, 1.6, 4);
    const pl = 3 * m.pout;
    const face = HT(G.spline([[14, -40], [-6, -42], [-24, -34], [-31, -20], [-32, -8], [-40, 5], [-34, 10], [-35 - pl, 16], [-31 - pl * 0.5, 19], [-35 - pl, 24], [-29, 28], [-27, 36], [-18, 44], [-2, 46], [14, 34], [22, 10], [20, -22]], 5, true));
    twoTone(x, face, COL.skin, COL.skinS, -10, -4);
    keyline(x, face, 1.3, 3);
    ell(x, ...HT([[-16, 12]])[0], 7, 5); x.fillStyle = `rgba(214,128,118,${0.25 + 0.3 * m.pout})`; x.fill();
    // eye, brow, mouth
    sline(x, HT(G.quad([-28, -6], [-21, -11], [-13, -8], 6)), KEY, 2);
    ell(x, ...HT([[-21, -5]])[0], 2.6, 2.4); x.fillStyle = '#5a4030'; x.fill();
    sline(x, HT([[-28, -2], [-16, -3]]), 'rgba(42,32,25,0.5)', 0.9);
    sline(x, HT(G.quad([-31, -15 + 3 * m.pout], [-22, -21 - m.pout], [-12, -19 - 2 * m.pout], 6)), KEY, 1.5);
    sline(x, HT(G.quad([-33 - pl, 20], [-30 - pl, 21 + 2 * m.pout], [-27, 21 + 3 * m.pout], 6)), '#9a4a44', 1.6);
    // crown of flowers + front lock of hair
    hairStrands(x, Hc, m, true);
    const fl = HT([[-24, -36], [-6, -45], [13, -44], [30, -32]]);
    fl.forEach((p, i) => flower(x, p[0], p[1], 10, i % 2 ? COL.rose : COL.cream, i + m.t * 0.3, 5));
    x.restore();
  }
  function museNearArm(x, m) {
    const N = [m.wx - 52, m.wy - 178], S1 = [N[0] - 24, N[1] + 24];
    x.save();
    x.globalAlpha = m.alpha;
    arm(x, S1, m.near, -1, 24);
    x.restore();
  }
  function museNearHand(x, m) { x.save(); x.globalAlpha = m.alpha; hand(x, m.near, m.nearAng); x.restore(); }

  // ------------------------------------------------------------ border ----
  function borderLines(x, k) {
    if (k <= 0) return;
    for (const [ins, w] of [[14, 3], [BI - 4, 3], [BI + 4, 1.4]]) {
      const pts = [[PX0 + ins, PY0 + ins], [PX1 - ins, PY0 + ins], [PX1 - ins, PY1 - ins], [PX0 + ins, PY1 - ins], [PX0 + ins, PY0 + ins]];
      sline(x, G.partial(G.resample(pts, 20), k), KEY, w);
    }
  }
  function frieze(x, sc) {
    // the scrolling ribbon under the road line: a repeat of small flowers and leaves
    const ix0 = PX0 + BI, ix1 = PX1 - BI;
    x.save();
    x.beginPath();
    x.rect(ix0, 840, ix1 - ix0, 34);
    x.clip();
    x.fillStyle = COL.rose;
    x.fillRect(ix0, 840, ix1 - ix0, 34);
    const ph = ((sc % 64) + 64) % 64;
    for (let px = ix0 - 64 - ph; px < ix1 + 64; px += 64) {
      brush(x, whip([px, 866], [px + 44, 850], 0.35, 6), 2.4, KEY, 3, 0.3, 0.05);
      ell(x, px + 22, 857, 6, 6); x.fillStyle = COL.cream; x.fill(); x.strokeStyle = KEY; x.lineWidth = 1.2; x.stroke();
    }
    x.restore();
    sline(x, [[ix0, 874], [ix1, 874]], KEY, 2.4);
    sline(x, [[ix0, 840], [ix1, 840]], KEY, 4);
    x.save(); x.translate(REG[0], REG[1]); sline(x, [[ix0, 840], [ix1, 840]], COL.gold, 2); x.restore();
  }
  function cartouche(x, k) {
    if (k <= 0) return;
    const cx = 600, cy = 330, s = 1.2 * E.outBack(Math.min(1, k));
    x.save();
    x.translate(cx, cy);
    x.scale(s, s);
    const w = 168, h = 50;
    const shape = [];
    for (let i = 0; i <= 40; i++) { const u = (i / 40) * TAU, c = Math.cos(u), sn = Math.sin(u); shape.push([Math.sign(c) * Math.pow(Math.abs(c), 0.6) * w, Math.sign(sn) * Math.pow(Math.abs(sn), 0.6) * h]); }
    flat(x, shape.map(([a, b]) => [a * 1.06, b * 1.16]), COL.gold);
    keyline(x, shape.map(([a, b]) => [a * 1.06, b * 1.16]), 2, 5);
    flat(x, shape, COL.cream);
    sline(x, shape, KEY, 1.6, true);
    for (const sd of [-1, 1]) brush(x, whip([sd * 176, 0], [sd * 214, -34], 0.5 * sd, 9 * sd), 3.2, KEY, 2, 0.3, 0.05);
    T.draw(x, 'PRIX : 1 POISSON', 0, 13, { size: 36, font: 'serif', weight: 900, color: KEY, align: 'center', spacing: 2 });
    x.restore();
  }

  // ------------------------------------------------------- choreography ---
  const GRIP = [140, -222]; // the curled end of the handlebar (rig-local)
  function museState(t, o, beakTip) {
    const enter = E.outCubic(M.inv(2.05, 2.75, t));
    const m = { wx: 1212 + 520 * (1 - enter), wy: 602 - 30 * Math.sin(t * 1.9) * 0.3, alpha: M.inv(2.05, 2.45, t), t, pout: 0, flick: 0 };
    const grip = [o.x + GRIP[0], o.y + GRIP[1]];
    const N = [m.wx - 52, m.wy - 178], S1 = [N[0] - 24, N[1] + 24], S2 = [N[0] + 36, N[1] + 16];
    const restNear = [S1[0] - 30, S1[1] + 120], restFar = [S2[0] + 40, S2[1] + 130];
    const cross = [S1[0] + 34, S1[1] + 60], cross2 = [S2[0] - 30, S2[1] + 70];
    // near hand: takes the handlebar 2.5–6.0, then crosses her arms
    let near = M.mix2(restNear, grip, E.inOutCubic(M.inv(2.45, 2.9, t)));
    if (t > 6.0) near = M.mix2(grip, cross2, E.outCubic(M.inv(6.0, 6.35, t)));
    // far hand: rest → raised (allegory) → reaches for the fish → snatched back
    const up = [S2[0] + 30, S2[1] - 196];
    let far = M.mix2(restFar, up, E.inOutCubic(M.inv(3.3, 3.7, t)));
    if (t > 4.5) far = M.mix2(up, [beakTip[0] + 4, beakTip[1] + 12], E.inOutCubic(M.inv(4.6, 5.5, t)));
    if (t > 5.98) far = M.mix2([beakTip[0] + 4, beakTip[1] + 12], cross, E.outCubic(M.inv(5.98, 6.3, t)));
    m.near = near;
    m.far = far;
    m.nearAng = t > 6.0 ? 0.6 : Math.PI + 0.25;
    m.farAng = t < 3.3 ? 1.4 : t < 4.6 ? -1.4 : t < 5.98 ? Math.PI + 0.4 : -0.5;
    m.farBend = t > 4.5 && t < 6.2 ? 0.6 : -0.8;
    m.pout = M.smooth(5.98, 6.25, t);
    m.flick = M.pulse(t, 6.12, 0.22);
    return m;
  }

  PEL.scene({
    id: 'nouveau',
    year: 1896,
    place: '新艺术运动 · 自行车海报',
    placeEn: 'Art Nouveau · Bicycle Poster',
    fresh: 18,
    hudDark: false,
    transitionIn: 'wipe',
    init() {
      HOARD = makeHoard();
      PAPER = makePaper();
      FIELDS = makeFields();
      BORDER = makeBorderFill();
      HALO = makeHalo();
      PLANTS = makePlants();
      GLOSS = makeGloss();
      GRAIN = makeGrain();
    },
    render(ctx, t) {
      const start = this.start;
      const sl = slideAt(t);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.drawImage(HOARD, -sl, 0);
      ctx.save();
      ctx.translate(-sl, 0);
      // ---- the poster composes itself
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(PX0 + 6, PY0 + 8, PW_, PH_);
      ctx.drawImage(PAPER, PX0, PY0);
      const kf = M.inv(0.8, 1.35, t);
      if (kf > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(PX0, PY0, PW_ * E.inOutCubic(kf), PH_);
        ctx.clip();
        ctx.drawImage(FIELDS, PX0, PY0);
        ctx.restore();
      }
      const kh = M.inv(1.0, 1.9, t);
      if (kh > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(HCX, HCY);
        ctx.arc(HCX, HCY, HR + 30, -Math.PI / 2, -Math.PI / 2 + TAU * E.inOutSine(kh));
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(HALO, HCX - HALO.width / 2, HCY - HALO.height / 2);
        ctx.restore();
      }
      const kp = E.outCubic(M.inv(1.3, 2.3, t));
      if (kp > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(PX0, 840 - 560 * kp, PW_, 560 * kp + 10);
        ctx.clip();
        ctx.drawImage(PLANTS, PX0, PY0);
        ctx.restore();
      }
      const kb = M.inv(1.0, 1.7, t);
      if (kb > 0) { ctx.globalAlpha = kb; ctx.drawImage(BORDER, PX0, PY0); ctx.globalAlpha = 1; }
      borderLines(ctx, E.inOutCubic(M.inv(0.8, 2.0, t)));
      frieze(ctx, t * 130);
      const kg = M.inv(1.8, 2.3, t);
      if (kg > 0) { ctx.globalAlpha = kg; ctx.drawImage(GLOSS, PX0, PY0); ctx.globalAlpha = 1; }
      drawWord(ctx, 'CYCLES', (PX0 + PX1) / 2, 60, 54, COL.cream, COL.gold, (i) => M.inv(1.1 + i * 0.07, 1.4 + i * 0.07, t));
      drawWord(ctx, 'PÉLICAN', (PX0 + PX1) / 2, 146, 94, COL.gold, COL.cream, (i) => M.inv(1.45 + i * 0.08, 1.8 + i * 0.08, t));
      cartouche(ctx, M.inv(4.8, 5.15, t));
      ctx.restore();
      // ---- pose
      const o = { x: AX, y: AY, s: 1, bike: 'safety', tAbs: start + t, fish: 'fresh' };
      const hero = M.smooth(3.45, 3.75, t) * (1 - M.smooth(4.5, 4.9, t));
      o.wing = hero;
      o.headTilt = -0.16 * hero;
      o.lean = -0.05 * hero;
      o.neck = 0.25 * hero;
      o.beakOpen = 0.5 * M.smooth(5.25, 5.55, t) * (1 - M.smooth(5.92, 6.0, t));
      o.pouch = 0.6 - 0.2 * M.pulse(t, 6.05, 0.12);
      o.bell = t > 7.2 && t < 7.65 ? 1 - (t - 7.2) / 0.45 : 0;
      o.blink = M.pulse(t, 1.6, 0.07) + M.pulse(t, 8.2, 0.07);
      let eye = 'open', look = [0, 0];
      if (t > 2.3 && t < 3.4) look = [1, -0.4];
      if (t >= 3.6 && t < 4.6) eye = 'half';
      if (t >= 4.6 && t < 5.95) { eye = 'wide'; look = [1, 0.3]; }
      if (t >= 5.95 && t < 6.7) eye = 'angry';
      if (t >= 7.1 && t < 7.8) eye = 'happy';
      o.eye = eye;
      o.look = look;
      const pre = PEL.pelican.parts(o).info;
      const bt = PEL.pelican.toScreen(o, pre.beakTip);
      // ---- the muse (lives in the poster: she slides away with it)
      const showMuse = t > 2.0;
      let m = null;
      if (showMuse) {
        m = museState(t, o, bt);
        m.wx -= sl;
        m.near = [m.near[0] - (t > 6.0 ? sl : 0), m.near[1]];
        m.far = [m.far[0] - (t > 6.3 ? sl : 0), m.far[1]];
        drawMuse(ctx, m);
        museNearArm(ctx, m);
      }
      // ---- the pelican, the poster's star
      drawPelican(ctx, o, t);
      const hd = PEL.pelican.toScreen(o, pre.hand);
      laurel(ctx, hd, hero, t);
      if (m) museNearHand(ctx, m);
      // the snap: little whiplash strokes around the beak
      const sn = M.inv(5.98, 6.3, t);
      if (sn > 0 && sn < 1) for (let i = 0; i < 5; i++) { const a = -1.2 + i * 0.5, r0 = 30 + sn * 30; brush(ctx, whip([bt[0] + Math.cos(a) * r0, bt[1] + Math.sin(a) * r0], [bt[0] + Math.cos(a) * (r0 + 26), bt[1] + Math.sin(a) * (r0 + 26)], 0.3, 0), 3.4 * (1 - sn), KEY, i, 0.3, 0.05); }
      // ---- litho paper grain over everything
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(GRAIN, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
    },
    cues: [
      { t: 1.2, sfx: 'sparkle' },
      { t: 1.8, sfx: 'sparkle', gain: 0.6 },
      { t: 2.4, sfx: 'swish', gain: 0.6 },
      { t: 3.6, sfx: 'chime' },
      { t: 4.8, sfx: 'coin', gain: 0.5 },
      { t: 6.0, sfx: 'pop' },
      { t: 6.7, sfx: 'whoosh', gain: 0.6 },
      { t: 7.2, sfx: 'bell' },
    ],
  });
})();
