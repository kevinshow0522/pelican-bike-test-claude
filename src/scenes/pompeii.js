// ============================================================================
// POMPEII · AD 79 — a Fourth Style wall: cinnabar and black panels framed by
// painted architecture, an ochre frieze, the "Bacchus and Vesuvius" lararium
// picture in a painted aedicula, above a black-and-white threshold mosaic with
// the CAVE CANEM dog. The pelican is painted in the same fresco technique.
// Gag: the mosaic dog barks; the painted Vesuvius starts smoking (it is 79 AD);
// an ember lands on the pouch → the fish is smoked. Tabula ansata: 烟熏风味 +1.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const K_ = M.keys, TAU = M.TAU;
  const W = PEL.W, H = PEL.H;

  // ------------------------------------------------------------- palette ---
  const P = {
    red: '#a3301e', redL: '#c04a2c', redD: '#6e1e10',
    blk: '#1c1713', blkL: '#2f2620',
    ochre: '#cf9a3f', ochreL: '#ecc56f', ochreD: '#94631f',
    white: '#e8dcc2', whiteL: '#f7f0de', plaster: '#d6c8ab', plasterD: '#b1a285',
    green: '#6f8456', greenD: '#3d4f31', greenL: '#a9b985',
    blue: '#7196a3', blueL: '#b3c8c4',
    umber: '#4a2e1c', cont: '#3c2010', flesh: '#c78757', fleshL: '#ebbb8c', fleshD: '#87502f',
    purple: '#3a2440', purpleL: '#80607e',
  };
  const LD = [-0.55, -0.835]; // direction towards the light (upper left)

  const hx = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mixC = (a, b, k) => {
    const A = hx(a), B = hx(b);
    return '#' + A.map((v, i) => Math.max(0, Math.min(255, Math.round(v + (B[i] - v) * k))).toString(16).padStart(2, '0')).join('');
  };
  const shade = (h, k) => (k >= 0 ? mixC(h, '#fff8ea', k) : mixC(h, '#140c07', -k));
  const hsh = PEL.hash;

  // fresco brush stroke (tapered, pressure-noisy)
  function br(x, pts, w, col, a = 1, seed = 0, taper = 0.3, rough = 0.3) {
    if (!pts || pts.length < 2) return;
    const L = G.length(pts);
    if (L < 0.6) return;
    const line = G.resample(pts, Math.max(1.2, Math.min(8, L / 8)));
    const e = pts[pts.length - 1], l = line[line.length - 1];
    if (Math.hypot(e[0] - l[0], e[1] - l[1]) > 0.3) line.push(e.slice());
    if (line.length < 3) return;
    const ga = x.globalAlpha;
    x.globalAlpha = ga * a;
    C.brush(x, line, w, col, { taper, seed, rough });
    x.globalAlpha = ga;
  }
  const disc = (x, cx, cy, r, col, a = 1) => { x.globalAlpha = a; x.fillStyle = col; x.beginPath(); x.arc(cx, cy, Math.max(0.3, r), 0, TAU); x.fill(); x.globalAlpha = 1; };
  const ell = (x, cx, cy, rx, ry, rot, col, a = 1) => { x.globalAlpha = a; x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, Math.max(0.3, rx), Math.max(0.3, ry), rot, 0, TAU); x.fill(); x.globalAlpha = 1; };
  const line = (x, pts, col, w, a = 1) => { x.globalAlpha = a; C.stroke(x, pts, col, w); x.globalAlpha = 1; };

  // -------------------------------------------------------------- timing ---
  // pedalling harder from 3.6: extra crank phase = exactly 3 turns by 8.6
  const R0 = 3.6, R1 = 4.2, R2 = 7.6, R3 = 8.6;
  const OMEGA = TAU / PEL.PEDAL_PERIOD;
  const AREA = (R1 - R0) / 2 + (R2 - R1) + (R3 - R2) / 2;
  const AMP = (TAU * 3) / (OMEGA * AREA);
  const sInt = (u) => u * u * u - (u * u * u * u) / 2;
  function bumpInt(t) {
    if (t <= R0) return 0;
    if (t <= R1) return (R1 - R0) * sInt((t - R0) / (R1 - R0));
    let a = (R1 - R0) / 2;
    if (t <= R2) return a + (t - R1);
    a += R2 - R1;
    if (t <= R3) { const u = (t - R2) / (R3 - R2); return a + (R3 - R2) * (u - sInt(u)); }
    return a + (R3 - R2) / 2;
  }
  const bump = (t) => M.smooth(R0, R1, t) * (1 - M.smooth(R2, R3, t));
  const V0 = 110, SPD = 1.3, PAR = 0.82;
  const floorX = (t) => V0 * (t + 0.6) + V0 * AMP * SPD * bumpInt(t);
  const wallX = (t) => PAR * floorX(t);

  // ---------------------------------------------------------- geometry -----
  const WALL_W = 3600, WALL_H = 830;
  const FY = 826, FLOOR_W = 3800, FH = 266;
  const CRATER = [1860, 322];
  const BREAD = [585, 290]; // bread-sale vignette origin (wall coords)
  const DOG = { x: 1139, y: 865, cols: 73, rows: 31, ts: 6 };

  // ============================================================ helpers ===
  function pca(pts) {
    let cx = 0, cy = 0;
    const n = pts.length;
    for (const p of pts) { cx += p[0]; cy += p[1]; }
    cx /= n; cy /= n;
    let xx = 0, yy = 0, xy = 0;
    for (const p of pts) { const dx = p[0] - cx, dy = p[1] - cy; xx += dx * dx; yy += dy * dy; xy += dx * dy; }
    const ang = 0.5 * Math.atan2(2 * xy, xx - yy);
    const ux = Math.cos(ang), uy = Math.sin(ang);
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const p of pts) {
      const dx = p[0] - cx, dy = p[1] - cy, u = dx * ux + dy * uy, v = -dx * uy + dy * ux;
      if (u < a0) a0 = u; if (u > a1) a1 = u; if (v < b0) b0 = v; if (v > b1) b1 = v;
    }
    const um = (a0 + a1) / 2, vm = (b0 + b1) / 2;
    return { cx: cx + ux * um - uy * vm, cy: cy + uy * um + ux * vm, ang, a: (a1 - a0) / 2, b: (b1 - b0) / 2, ux, uy };
  }
  function runs(n, pred) {
    const out = [];
    let s = -1;
    for (let i = 0; i < n; i++) if (!pred(i)) { s = i; break; }
    if (s < 0) return [[...Array(n).keys()]];
    let cur = null;
    for (let k = 1; k <= n; k++) {
      const i = (s + k) % n;
      if (pred(i)) { if (!cur) cur = []; cur.push(i); } else if (cur) { out.push(cur); cur = null; }
    }
    if (cur) out.push(cur);
    return out;
  }
  // lit-edge highlight dashes + shadow-side contour, the Roman way
  function edges(x, pts0, pal, seed, o = {}) {
    const pts = G.resample(pts0.concat([pts0[0]]), o.step || 5);
    const n = pts.length;
    if (n < 5) return;
    let ar = 0;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
    const sg = ar > 0 ? 1 : -1;
    const dots = new Array(n), nor = new Array(n);
    for (let i = 0; i < n; i++) {
      const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
      let tx = b[0] - a[0], ty = b[1] - a[1];
      const d = Math.hypot(tx, ty) || 1;
      tx /= d; ty /= d;
      nor[i] = [sg * ty, -sg * tx];
      dots[i] = nor[i][0] * LD[0] + nor[i][1] * LD[1];
    }
    x.globalAlpha = 0.55;
    C.path(x, pts0, true);
    x.strokeStyle = o.cont || P.cont;
    x.lineWidth = o.thin || 1.3;
    x.stroke();
    x.globalAlpha = 1;
    for (const r of runs(n, (i) => dots[i] < 0.05)) if (r.length > 2) br(x, r.map((i) => pts[i]), o.cw || 3.4, o.cont || P.cont, 0.8, seed + r[0], 0.35, 0.55);
    if (o.noHi) return;
    for (const r of runs(n, (i) => dots[i] > 0.45)) {
      for (let s = 0; s < r.length; s += 5) {
        const seg = r.slice(s, s + 4);
        if (seg.length < 2 || hsh(seed, s, 3) < 0.22) continue;
        const ins = o.ins || 3.2;
        br(x, seg.map((i) => [pts[i][0] - nor[i][0] * ins, pts[i][1] - nor[i][1] * ins]), o.hw || 3, o.hi || '#fffaee', 0.95, seed + s, 0.45, 0.3);
      }
    }
  }
  // modelled fill: light gradient + directional brushwork + edges
  function paintFill(x, pts, pal, seed, o = {}) {
    const q = pca(pts);
    const r = Math.max(q.a, q.b) + 1;
    C.path(x, pts, true);
    const g = x.createLinearGradient(q.cx + LD[0] * r, q.cy + LD[1] * r, q.cx - LD[0] * r, q.cy - LD[1] * r);
    g.addColorStop(0, mixC(pal[0], pal[2], 0.6));
    g.addColorStop(0.5, pal[0]);
    g.addColorStop(1, mixC(pal[0], pal[1], 0.7));
    x.globalAlpha = o.alpha != null ? o.alpha : 1;
    x.fillStyle = g;
    x.fill();
    if (q.b > 3 && !o.flat) {
      x.save();
      C.path(x, pts, true);
      x.clip();
      const n = Math.max(2, Math.min(7, Math.round(q.b / 5)));
      const vx = -q.uy, vy = q.ux;
      const lit = vx * LD[0] + vy * LD[1];
      for (let i = 0; i < n; i++) {
        const v = -q.b + (2 * q.b * (i + 0.5)) / n;
        const side = (lit * v) / q.b;
        const col = side > 0 ? mixC(pal[0], pal[2], Math.min(1, side * 1.3)) : mixC(pal[0], pal[1], Math.min(1, -side * 1.3));
        const a = q.a * 1.08, bulge = (hsh(seed, i) - 0.5) * q.b * 0.4;
        br(x, [[q.cx - q.ux * a + vx * v, q.cy - q.uy * a + vy * v], [q.cx + vx * (v + bulge), q.cy + vy * (v + bulge)], [q.cx + q.ux * a + vx * v, q.cy + q.uy * a + vy * v]],
          ((2 * q.b) / n) * 1.25, col, 0.6 * (o.alpha != null ? o.alpha : 1), seed * 7 + i, 0.22, 0.55);
      }
      // loose dabs: lights on the lit side, green-earth shadows on the other
      const nd = Math.min(36, Math.floor((q.a * q.b) / 60));
      const shCol = mixC(pal[1], '#6f7552', 0.35);
      for (let k = 0; k < nd; k++) {
        const u = (hsh(seed, k, 1) * 2 - 1) * q.a * 0.85, v = (hsh(seed, k, 2) * 2 - 1) * q.b * 0.8;
        const side = (lit * v) / q.b + (hsh(seed, k, 4) - 0.5) * 0.4;
        const an = (hsh(seed, k, 3) - 0.5) * 0.7, l = q.a * 0.18 + 4;
        const cxk = q.cx + q.ux * u + vx * v, cyk = q.cy + q.uy * u + vy * v;
        const du = [Math.cos(an) * q.ux - Math.sin(an) * q.uy, Math.sin(an) * q.ux + Math.cos(an) * q.uy];
        br(x, [[cxk - du[0] * l, cyk - du[1] * l], [cxk + du[0] * l, cyk + du[1] * l]], 2.2 + hsh(seed, k, 5) * 2.6,
          side > 0.15 ? pal[2] : side < -0.15 ? shCol : mixC(pal[0], pal[1], 0.35), 0.62, seed * 3 + k, 0.45, 0.6);
      }
      x.restore();
    }
    x.globalAlpha = 1;
    edges(x, pts, pal, seed, o);
  }

  // painted puff (for the eruption plume, smoke, ash cloud)
  function makePuff(seed, dark) {
    const S = 180, c = C.make(S, S), x = c.getContext('2d'), R = PEL.rng(seed);
    const blobs = [];
    for (let i = 0; i < 9; i++) {
      const a = R() * TAU, d = R() * 34;
      blobs.push([90 + Math.cos(a) * d, 94 + Math.sin(a) * d * 0.75, 24 + R() * 22]);
    }
    const base = dark ? '#76675a' : '#ab9f90', sh = dark ? '#4e4036' : '#837466', hi = dark ? '#d6c8b2' : '#f3eadb';
    const soft = (bx, by, rr, col) => { const g = x.createRadialGradient(bx, by, rr * 0.2, bx, by, rr); const c = hx(col); g.addColorStop(0, `rgba(${c},0.97)`); g.addColorStop(0.72, `rgba(${c},0.9)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.beginPath(); x.arc(bx, by, rr, 0, TAU); x.fill(); };
    for (const [bx, by, br_] of blobs) soft(bx + 4, by + 6, br_ * 1.04, sh);
    for (const [bx, by, br_] of blobs) soft(bx, by, br_, base);
    for (let i = 0; i < 46; i++) { const b = blobs[i % 9], a = R() * TAU, d = R() * b[2] * 0.7, px = b[0] + Math.cos(a) * d, py = b[1] + Math.sin(a) * d, an = -0.6 + R() * 1.2, l = 6 + R() * 12; br(x, [[px - Math.cos(an) * l, py - Math.sin(an) * l], [px + Math.cos(an) * l, py + Math.sin(an) * l]], 3 + R() * 4, py < 90 ? hi : sh, 0.22, seed * 50 + i, 0.5, 0.5); }
    blobs.sort((a, b) => a[1] - b[1]);
    blobs.forEach(([bx, by, rr], i) => {
      const arc = [];
      for (let k = 0; k <= 8; k++) { const a = -2.75 + (k / 8) * 1.6; arc.push([bx + Math.cos(a) * (rr - 5), by + Math.sin(a) * (rr - 5)]); }
      br(x, arc, 4.2, hi, i < 5 ? 0.8 : 0.45, seed + i, 0.45, 0.4);
      const low = [];
      for (let k = 0; k <= 6; k++) { const a = 0.5 + (k / 6) * 1.8; low.push([bx + Math.cos(a) * (rr - 6), by + Math.sin(a) * (rr - 6)]); }
      br(x, low, 5, sh, 0.5, seed + 40 + i, 0.4, 0.4);
    });
    return c;
  }

  // ========================================================= wall bake ====
  function field(x, x0, y0, w, h, base, seed, n = 30, vr = 0.07, wmin = 18, wmax = 54) {
    const R = PEL.rng(seed);
    x.save();
    x.beginPath(); x.rect(x0, y0, w, h); x.clip();
    x.fillStyle = base; x.fillRect(x0, y0, w, h);
    for (let i = 0; i < n; i++) {
      const yy = y0 + R() * h, xx = x0 - 60 + R() * (w + 60), len = 90 + R() * 280, ang = (R() - 0.5) * 0.3;
      br(x, [[xx, yy], [xx + Math.cos(ang) * len * 0.5, yy + Math.sin(ang) * len * 0.5 + (R() - 0.5) * 10], [xx + Math.cos(ang) * len, yy + Math.sin(ang) * len]],
        wmin + R() * (wmax - wmin), shade(base, (R() - 0.5) * 4 * vr), 0.16 + R() * 0.2, seed * 31 + i, 0.35, 0.5);
    }
    x.restore();
  }
  function garland(x, xa, xb, ya, sag, seed, thick = 9) {
    const R = PEL.rng(seed);
    const pts = [];
    for (let i = 0; i <= 30; i++) { const u = i / 30; pts.push([M.lerp(xa, xb, u), ya + sag * Math.sin(Math.PI * u)]); }
    br(x, pts, thick * 0.9, P.greenD, 0.95, seed, 0.15, 0.5);
    for (let i = 0; i < 70; i++) {
      const u = R(), p = [M.lerp(xa, xb, u), ya + sag * Math.sin(Math.PI * u)];
      const th = thick * (0.45 + 0.55 * Math.sin(Math.PI * u));
      const a = R() * TAU, l = 3 + R() * th * 0.7;
      const col = R() < 0.5 ? P.green : R() < 0.6 ? P.greenL : '#566b40';
      br(x, [[p[0] - Math.cos(a) * l, p[1] - Math.sin(a) * l + (R() - 0.5) * th * 0.6], [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]], 2.6 + R() * 2, col, 0.9, seed + i, 0.5, 0.3);
      if (R() < 0.12) disc(x, p[0] + (R() - 0.5) * th, p[1] + (R() - 0.5) * th * 0.6, 1.8, R() < 0.5 ? P.redL : P.whiteL, 0.9);
    }
    for (const [ex, s] of [[xa, -1], [xb, 1]]) {
      for (let k = 0; k < 2; k++) {
        const rib = [];
        for (let i = 0; i <= 10; i++) rib.push([ex + s * (2 + k * 5) + Math.sin(i * 0.9 + k) * 4, ya + i * 4.2]);
        br(x, rib, 2.6, k ? P.redL : P.red, 0.9, seed + 90 + k, 0.2, 0.3);
      }
    }
  }
  function column(x, cx, yb, yt, w, seed) {
    const g = x.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    g.addColorStop(0, P.ochreL); g.addColorStop(0.45, P.ochre); g.addColorStop(1, P.ochreD);
    x.fillStyle = g;
    x.fillRect(cx - w / 2, yt, w, yb - yt);
    if (w > 10) for (let k = 1; k < 4; k++) line(x, [[cx - w / 2 + (w * k) / 4, yt + 14], [cx - w / 2 + (w * k) / 4, yb - 10]], P.ochreD, 1, 0.5);
    br(x, [[cx - w * 0.28, yt + 10], [cx - w * 0.28, yb - 10]], Math.max(1.4, w * 0.16), P.whiteL, 0.7, seed, 0.2, 0.4);
    line(x, [[cx + w / 2, yt], [cx + w / 2, yb]], P.cont, 1.2, 0.6);
    // capital + base
    ell(x, cx, yt, w * 0.95, w * 0.32 + 2, 0, P.ochreD, 1);
    for (let k = -1; k <= 1; k++) br(x, [[cx + k * w * 0.35, yt + 3], [cx + k * w * 0.6, yt - w * 0.45 - 3]], Math.max(2, w * 0.22), P.greenL, 0.85, seed + k, 0.4);
    x.fillStyle = P.ochreD; x.fillRect(cx - w * 0.85, yt - w * 0.5 - 4, w * 1.7, 4);
    ell(x, cx, yb, w * 0.9, 3.5, 0, P.ochreD);
  }
  function candelabrum(x, cx, yb, yt, seed) {
    line(x, [[cx, yb], [cx, yt]], P.ochreD, 3.4);
    line(x, [[cx - 1, yb], [cx - 1, yt]], P.ochreL, 1.2, 0.8);
    for (let k = 0; k < 6; k++) {
      const y = M.lerp(yb - 30, yt + 20, k / 5);
      ell(x, cx, y, 7 - k * 0.6, 2.6, 0, P.ochre);
      br(x, [[cx - 5, y - 1], [cx + 1, y - 2]], 1.4, P.whiteL, 0.8, seed + k);
    }
    // tripod lion feet + acanthus
    for (const s of [-1, 1]) br(x, [[cx, yb - 22], [cx + s * 10, yb - 10], [cx + s * 16, yb]], 3, P.ochreD, 1, seed + s, 0.2);
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.45; br(x, [[cx, yb - 26], [cx + Math.cos(a) * 16, yb - 26 + Math.sin(a) * 14]], 3, k % 2 ? P.greenL : P.green, 0.9, seed + 10 + k, 0.5); }
    // dish with a little bird
    ell(x, cx, yt, 17, 4, 0, P.ochre);
    br(x, [[cx - 14, yt - 1], [cx + 2, yt - 3]], 1.5, P.whiteL, 0.8, seed);
    ell(x, cx + 2, yt - 10, 8, 5, -0.2, P.whiteL);
    disc(x, cx + 9, yt - 15, 3.6, P.whiteL);
    br(x, [[cx + 12, yt - 15], [cx + 17, yt - 13]], 1.6, P.ochreD, 1);
    br(x, [[cx - 2, yt - 9], [cx - 11, yt - 6]], 2.4, P.blueL, 0.9, seed + 2);
  }
  function mask(x, cx, cy, s, seed) {
    ell(x, cx + 2, cy + 3, 13 * s, 16 * s, 0, 'rgba(0,0,0,0.35)');
    ell(x, cx, cy, 13 * s, 16 * s, 0, P.ochreL);
    br(x, [[cx - 9 * s, cy - 9 * s], [cx - 3 * s, cy - 14 * s], [cx + 6 * s, cy - 11 * s]], 4 * s, P.whiteL, 0.7, seed);
    br(x, [[cx + 8 * s, cy - 5 * s], [cx + 9 * s, cy + 8 * s], [cx + 2 * s, cy + 15 * s]], 4 * s, P.ochreD, 0.6, seed + 1);
    ell(x, cx - 5 * s, cy - 3 * s, 2.6 * s, 2 * s, 0, P.blk);
    ell(x, cx + 5 * s, cy - 3 * s, 2.6 * s, 2 * s, 0, P.blk);
    ell(x, cx, cy + 7 * s, 4.5 * s, 3.5 * s, 0, P.blk);
    for (let k = -2; k <= 2; k++) br(x, [[cx + k * 5 * s, cy - 15 * s], [cx + k * 7 * s, cy - 22 * s]], 3 * s, P.umber, 0.9, seed + k);
  }
  function emBorder(x, x0, y0, x1, y1, seed) {
    // the Fourth Style "embroidery" border: openwork motifs along a thin line
    x.strokeStyle = 'rgba(246,234,206,0.8)';
    x.lineWidth = 1.3;
    x.strokeRect(x0, y0, x1 - x0, y1 - y0);
    x.strokeStyle = 'rgba(236,197,111,0.85)';
    x.lineWidth = 1.4;
    const motif = (px, py, rot) => {
      x.save(); x.translate(px, py); x.rotate(rot);
      x.beginPath(); x.arc(0, 0, 4, 0, Math.PI); x.stroke();
      x.beginPath(); x.moveTo(0, 4); x.lineTo(0, 9); x.stroke();
      x.fillStyle = 'rgba(248,240,220,0.9)'; x.beginPath(); x.arc(0, -1.5, 1.2, 0, TAU); x.fill();
      x.restore();
    };
    for (let px = x0 + 12; px < x1 - 6; px += 15) { motif(px, y0 + 5, 0); motif(px, y1 - 5, Math.PI); }
    for (let py = y0 + 14; py < y1 - 8; py += 15) { motif(x0 + 5, py, -Math.PI / 2); motif(x1 - 5, py, Math.PI / 2); }
    for (const [cx, cy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
      for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + Math.PI / 4; br(x, [[cx, cy], [cx + Math.cos(a) * 8, cy + Math.sin(a) * 8]], 3, P.ochreL, 0.9, seed + k, 0.5); }
      disc(x, cx, cy, 2, P.whiteL);
    }
  }
  function vista(x, x0, x1, seed) {
    const w = x1 - x0, cx = (x0 + x1) / 2;
    field(x, x0, 244, w, 456, P.blk, seed, 16, 0.06);
    // perspective recess: a pale coffered passage converging to a vanishing point
    const ix0 = x0 + 40, ix1 = x1 - 40, iy0 = 300, iy1 = 610;
    x.fillStyle = 'rgba(70,52,38,0.55)';
    x.fillRect(ix0, iy0, ix1 - ix0, iy1 - iy0);
    const lc = 'rgba(222,178,96,0.55)';
    for (const [ox, oy, px, py] of [[x0 + 8, 256, ix0, iy0], [x1 - 8, 256, ix1, iy0], [x0 + 8, 690, ix0, iy1], [x1 - 8, 690, ix1, iy1]]) line(x, [[ox, oy], [px, py]], lc, 1.4);
    x.strokeStyle = lc; x.lineWidth = 1.2; x.strokeRect(ix0, iy0, ix1 - ix0, iy1 - iy0);
    for (let k = 1; k < 4; k++) { const u = k / 4; line(x, [[M.lerp(x0 + 8, ix0, u), M.lerp(256, iy0, u)], [M.lerp(x1 - 8, ix1, u), M.lerp(256, iy0, u)]], lc, 1, 0.7); }
    // floor of the recess in shadow, a light from the right
    br(x, [[ix1 - 4, iy0 + 10], [ix1 - 4, iy1 - 10]], 4, P.whiteL, 0.35, seed + 3, 0.2);
    column(x, x0 + 20, 690, 262, 7, seed + 1);
    column(x, x1 - 20, 690, 262, 7, seed + 2);
    candelabrum(x, cx, 680, 352, seed + 5);
    garland(x, x0 + 22, x1 - 22, 276, 34, seed + 7, 8);
    mask(x, cx, 318, 0.85, seed + 9);
    x.fillStyle = P.redD;
    x.fillRect(x0, 244, 4, 456);
    x.fillRect(x1 - 4, 244, 4, 456);
  }

  // ------------------------------------------------------ figure painting --
  function maenad(x, cx, cy, seed) {
    // a floating maenad with a tympanum; mantle fluttering behind
    br(x, [[cx + 40, cy - 30], [cx + 10, cy - 50], [cx - 40, cy - 40], [cx - 70, cy - 10], [cx - 82, cy + 30]], 16, P.greenL, 0.85, seed, 0.35, 0.5);
    br(x, [[cx + 34, cy - 26], [cx + 4, cy - 44], [cx - 38, cy - 34], [cx - 62, cy - 6]], 5, P.whiteL, 0.7, seed + 1, 0.4);
    // body in a pale violet chiton
    const body = G.spline([[cx - 6, cy - 34], [cx + 12, cy - 30], [cx + 18, cy + 10], [cx + 28, cy + 58], [cx + 6, cy + 66], [cx - 22, cy + 58], [cx - 16, cy + 8]], 6, true);
    paintFill(x, body, ['#c8b2b8', '#8a6a76', '#f4e8ea'], seed + 3, { step: 6 });
    for (let k = 0; k < 4; k++) br(x, [[cx - 8 + k * 7, cy - 20], [cx - 10 + k * 9, cy + 20], [cx - 12 + k * 10, cy + 60]], 1.6, '#7a5866', 0.7, seed + 10 + k);
    // arms + tympanum
    br(x, [[cx + 8, cy - 26], [cx + 30, cy - 40], [cx + 42, cy - 56]], 5, P.flesh, 1, seed + 4, 0.2);
    ell(x, cx + 48, cy - 64, 14, 14, 0, P.ochre);
    x.strokeStyle = P.cont; x.lineWidth = 1.5; x.beginPath(); x.arc(cx + 48, cy - 64, 14, 0, TAU); x.stroke();
    br(x, [[cx + 38, cy - 70], [cx + 48, cy - 76]], 2, P.whiteL, 0.9, seed);
    br(x, [[cx - 6, cy - 24], [cx - 26, cy - 12], [cx - 40, cy - 16]], 5, P.flesh, 1, seed + 5, 0.2);
    head(x, cx + 2, cy - 44, 10, 1, 0.15, '#3a2214', seed);
    br(x, [[cx + 10, cy + 64], [cx + 18, cy + 76]], 4, P.flesh, 1, seed + 6);
    br(x, [[cx - 10, cy + 62], [cx - 22, cy + 72]], 4, P.flesh, 1, seed + 7);
  }
  function cupid(x, cx, cy, seed) {
    // wings
    for (const [ox, rot] of [[-6, -0.5], [4, -0.2]]) {
      const wing = G.spline([[cx + ox, cy - 18], [cx + ox - 30, cy - 54], [cx + ox - 56, cy - 50], [cx + ox - 40, cy - 22]], 6, true);
      paintFill(x, G.rotAround(wing, cx, cy - 18, rot * 0.3), ['#dfe2d6', '#8f9a92', '#ffffff'], seed + ox, { step: 6 });
      for (let k = 0; k < 4; k++) br(x, [[cx + ox - 8 - k * 9, cy - 24 - k * 3], [cx + ox - 22 - k * 10, cy - 44 - k * 2]], 1.6, '#7f8d86', 0.7, seed + k);
    }
    const body = G.spline([[cx - 12, cy - 22], [cx + 14, cy - 22], [cx + 16, cy + 8], [cx + 4, cy + 22], [cx - 14, cy + 12]], 6, true);
    paintFill(x, body, [P.flesh, P.fleshD, P.fleshL], seed + 2, { step: 5 });
    br(x, [[cx + 10, cy + 12], [cx + 30, cy + 26], [cx + 40, cy + 22]], 7, P.flesh, 1, seed + 3, 0.2);
    br(x, [[cx - 8, cy + 14], [cx - 24, cy + 32], [cx - 34, cy + 30]], 7, P.flesh, 1, seed + 4, 0.2);
    br(x, [[cx + 12, cy - 14], [cx + 34, cy - 10], [cx + 46, cy - 18]], 5, P.flesh, 1, seed + 5, 0.2);
    // a tray of fruit
    ell(x, cx + 56, cy - 22, 18, 4, -0.1, P.ochreD);
    for (let k = 0; k < 4; k++) disc(x, cx + 46 + k * 7, cy - 28 - (k % 2) * 3, 4, k % 2 ? '#c9632a' : '#8a3a52');
    br(x, [[cx - 10, cy - 4], [cx + 20, cy + 2], [cx + 44, cy - 8], [cx + 60, cy + 6]], 4, P.redL, 0.85, seed + 6, 0.3);
    head(x, cx + 4, cy - 32, 11, 1, 0.1, '#7a4a22', seed + 7);
  }
  function head(x, cx, cy, r, face, up, hair, seed) {
    x.save();
    x.translate(cx, cy);
    x.rotate(-up * face);
    x.scale(face, 1);
    br(x, [[-r * 0.15, r * 0.5], [-r * 0.1, r * 1.45]], r * 0.75, P.fleshD, 1, seed, 0.1);
    ell(x, 0, 0, r * 0.86, r, 0, P.flesh);
    x.fillStyle = P.flesh;
    x.beginPath(); x.moveTo(r * 0.62, -r * 0.3); x.lineTo(r * 1.06, r * 0.18); x.lineTo(r * 0.7, r * 0.3); x.fill();
    br(x, [[-r * 0.1, -r * 0.8], [r * 0.5, -r * 0.55], [r * 0.8, -r * 0.05]], r * 0.36, P.fleshL, 0.85, seed + 1, 0.4);
    br(x, [[-r * 0.72, -r * 0.1], [-r * 0.55, r * 0.6], [r * 0.1, r * 0.96]], r * 0.32, P.fleshD, 0.75, seed + 2, 0.4);
    x.fillStyle = hair;
    x.beginPath(); x.ellipse(-r * 0.2, -r * 0.36, r * 0.82, r * 0.74, -0.35, Math.PI * 0.72, Math.PI * 2.08); x.fill();
    for (let k = 0; k < 4; k++) br(x, [[-r * 0.8 + k * r * 0.35, -r * 0.7], [-r * 0.6 + k * r * 0.4, -r * 1.02]], r * 0.22, shade(hair, 0.25), 0.7, seed + 5 + k, 0.5);
    ell(x, r * 0.46, -r * 0.1, r * 0.14, r * 0.11, 0, '#1d120b');
    br(x, [[r * 0.3, -r * 0.32], [r * 0.62, -r * 0.3]], r * 0.12, '#2a180d', 0.8, seed + 3);
    br(x, [[r * 0.5, r * 0.55], [r * 0.72, r * 0.5]], r * 0.1, P.redD, 0.8, seed + 4);
    ell(x, -r * 0.22, r * 0.05, r * 0.16, r * 0.24, 0, P.fleshD, 0.8);
    x.restore();
  }

  // ----------------------------------------------------- the vignettes ----
  function picFrame(x, x0, y0, w, h) {
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(x0 + 6, y0 + 8, w, h);
    x.strokeStyle = P.redD; x.lineWidth = 7; x.strokeRect(x0 - 3, y0 - 3, w + 6, h + 6);
    x.strokeStyle = P.ochre; x.lineWidth = 4; x.strokeRect(x0 - 3, y0 - 3, w + 6, h + 6);
    x.strokeStyle = 'rgba(250,240,215,0.85)'; x.lineWidth = 1.2; x.strokeRect(x0 + 1, y0 + 1, w - 2, h - 2);
    line(x, [[x0 - 5, y0 - 5], [x0 + w + 5, y0 - 5]], P.ochreL, 1.5, 0.9);
  }
  function breadScene(x, ox, oy) {
    const w = 320, h = 210;
    picFrame(x, ox, oy, w, h);
    x.save(); x.beginPath(); x.rect(ox, oy, w, h); x.clip();
    field(x, ox, oy, w, h, '#e0d1b0', 41, 14, 0.06, 20, 50);
    // back wall of the shop: a red dado, a column, shelves of loaves
    x.fillStyle = 'rgba(160,60,36,0.55)'; x.fillRect(ox, oy + 110, w, 40);
    column(x, ox + 22, oy + 200, oy + 8, 12, 44);
    x.fillStyle = P.umber; x.fillRect(ox + 150, oy + 54, 160, 5);
    for (let k = 0; k < 7; k++) loaf(x, ox + 162 + k * 21, oy + 46, 9, 50 + k);
    // seller, seated high behind the counter, white tunic
    const tun = G.spline([[ox + 222, oy + 72], [ox + 258, oy + 70], [ox + 268, oy + 120], [ox + 216, oy + 124]], 6, true);
    paintFill(x, tun, ['#ece4d2', '#a99d88', '#ffffff'], 45, { step: 5 });
    br(x, [[ox + 228, oy + 86], [ox + 200, oy + 100], [ox + 178, oy + 102]], 6, '#e6dccb', 1, 46, 0.2);
    disc(x, ox + 176, oy + 102, 3.5, P.flesh);
    loaf(x, ox + 170, oy + 96, 9, 47);
    // counter with stacks of panis quadratus
    const ctr = [[ox + 92, oy + 128], [ox + 306, oy + 128], [ox + 300, oy + 180], [ox + 96, oy + 180]];
    paintFill(x, ctr, ['#8d5a2e', '#5a3417', '#c08850'], 48, { step: 6 });
    for (let k = 0; k < 6; k++) line(x, [[ox + 100 + k * 36, oy + 132], [ox + 102 + k * 35, oy + 178]], '#4a2a12', 1.2, 0.6);
    for (let k = 0; k < 8; k++) loaf(x, ox + 108 + k * 25, oy + 120 - (k % 3 === 1 ? 10 : 0), 12, 60 + k);
    for (let k = 0; k < 3; k++) loaf(x, ox + 140 + k * 50, oy + 108 - 12, 11, 70 + k);
    // customer (man) in an ochre tunic and green mantle; the child in white
    const man = G.spline([[ox + 56, oy + 50], [ox + 92, oy + 52], [ox + 100, oy + 140], [ox + 92, oy + 186], [ox + 50, oy + 188], [ox + 44, oy + 120]], 6, true);
    paintFill(x, man, ['#c9a45a', '#86642c', '#f0d898'], 49, { step: 6 });
    br(x, [[ox + 60, oy + 52], [ox + 86, oy + 90], [ox + 98, oy + 150]], 16, P.green, 0.9, 50, 0.3);
    br(x, [[ox + 62, oy + 60], [ox + 82, oy + 92]], 3, P.greenL, 0.8, 51, 0.3);
    for (const lx of [60, 82]) br(x, [[ox + lx, oy + 184], [ox + lx + 2, oy + 206]], 7, P.flesh, 1, 52 + lx, 0.15);
    const kid = G.spline([[ox + 116, oy + 124], [ox + 140, oy + 124], [ox + 146, oy + 182], [ox + 110, oy + 182]], 6, true);
    paintFill(x, kid, ['#ece4d2', '#a99d88', '#ffffff'], 53, { step: 5 });
    br(x, [[ox + 138, oy + 132], [ox + 156, oy + 120], [ox + 168, oy + 112]], 5, P.flesh, 1, 54, 0.2);
    for (const lx of [120, 136]) br(x, [[ox + lx, oy + 180], [ox + lx, oy + 204]], 6, P.flesh, 1, 55 + lx, 0.15);
    // ground line + shadows
    br(x, [[ox + 10, oy + 204], [ox + 310, oy + 204]], 8, '#9a8460', 0.6, 56, 0.1);
    x.restore();
  }
  function loaf(x, cx, cy, r, seed) {
    ell(x, cx + 1.5, cy + 2.5, r, r * 0.7, 0, 'rgba(60,30,10,0.4)');
    ell(x, cx, cy, r, r * 0.7, 0, '#c08442');
    br(x, [[cx - r * 0.7, cy - r * 0.2], [cx - r * 0.1, cy - r * 0.55], [cx + r * 0.5, cy - r * 0.4]], r * 0.35, '#efc27a', 0.85, seed, 0.4);
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 4; line(x, [[cx - Math.cos(a) * r * 0.85, cy - Math.sin(a) * r * 0.6], [cx + Math.cos(a) * r * 0.85, cy + Math.sin(a) * r * 0.6]], '#6e3f18', 0.9, 0.7); }
    x.strokeStyle = '#5a3210'; x.lineWidth = 1; x.beginPath(); x.ellipse(cx, cy, r, r * 0.7, 0, 0.2, 3.2); x.stroke();
  }
  function bacchusVesuvius(x) {
    // the lararium picture of the House of the Centenary, here as a framed pinax
    const ox = 1470, oy = 262, w = 600, h = 338;
    picFrame(x, ox, oy, w, h);
    x.save(); x.beginPath(); x.rect(ox, oy, w, h); x.clip();
    const sky = x.createLinearGradient(0, oy, 0, oy + h);
    sky.addColorStop(0, '#a9c0bd'); sky.addColorStop(0.55, '#dcd8c0'); sky.addColorStop(1, '#e6d8b8');
    x.fillStyle = sky; x.fillRect(ox, oy, w, h);
    field(x, ox, oy, w, h * 0.6, '#b9c8bf', 61, 10, 0.05, 30, 70);
    // Vesuvius: one steep green summit covered in vineyards (before AD 79)
    const mtn = G.spline([[ox + 150, oy + 345], [ox + 240, oy + 252], [ox + 316, oy + 148], [ox + 362, oy + 84], [ox + 386, oy + 60], [ox + 404, oy + 58], [ox + 432, oy + 92], [ox + 492, oy + 178], [ox + 560, oy + 250], [ox + 640, oy + 300], [ox + 640, oy + 345]], 8, false);
    paintFill(x, mtn.concat([[ox + 150, oy + 345]]), ['#75895a', '#41522f', '#b8c48e'], 62, { step: 7, cw: 3 });
    x.save(); C.path(x, mtn, true); x.clip();
    for (let row = 0; row < 18; row++) {
      const v = oy + 92 + row * 14;
      for (let u = ox + 160; u < ox + 620; u += 7) {
        const k = (u - ox - 400) / 260;
        const vv = v + k * k * 10 + Math.sin(u * 0.05) * 1.5;
        br(x, [[u, vv - 3.5], [u + 0.6, vv + 1.5]], 2.2, row % 2 ? '#344a26' : '#2d3f22', 0.75, row * 100 + u, 0.3);
        if (hsh(u, row) < 0.25) disc(x, u + 1, vv - 4, 1.4, '#8fa66a', 0.9);
      }
    }
    for (let k = 0; k < 6; k++) br(x, [[ox + 372 - k * 22, oy + 74 + k * 32], [ox + 350 - k * 30, oy + 104 + k * 34]], 3, '#e8ecc8', 0.55, 63 + k, 0.4);
    x.restore();
    br(x, [[ox + 380, oy + 61], [ox + 395, oy + 66], [ox + 410, oy + 60]], 4, '#5a4a36', 0.8, 64);
    // garland swags with ribbons, a bird on the garland
    for (let k = 0; k < 3; k++) garland(x, ox + k * 200 + 4, ox + (k + 1) * 200 - 4, oy + 12, 30, 65 + k, 10);
    ell(x, ox + 500, oy + 34, 10, 6, -0.2, '#4f6a7c');
    disc(x, ox + 509, oy + 28, 4.2, '#4f6a7c');
    br(x, [[ox + 512, oy + 28], [ox + 519, oy + 30]], 2, P.ochre, 1);
    br(x, [[ox + 492, oy + 34], [ox + 478, oy + 40]], 3, '#33495a', 1, 69);
    // Bacchus, dressed in one gigantic bunch of grapes
    const bx = ox + 150;
    for (const s of [-1, 1]) br(x, [[bx + s * 12, oy + 255], [bx + s * 14, oy + 300], [bx + s * 15, oy + 322]], 11, P.flesh, 1, 70 + s, 0.15);
    const R = PEL.rng(71);
    const grapes = [];
    for (let i = 0; i < 150; i++) {
      const v = R(), wv = 44 * Math.sin(Math.PI * (0.2 + v * 0.8)) * (1.05 - v * 0.55);
      grapes.push([bx + (R() - 0.5) * 2 * wv, oy + 108 + v * 160]);
    }
    grapes.sort((a, b) => a[1] - b[1]);
    for (const [gx, gy] of grapes) {
      disc(x, gx + 1, gy + 1.5, 6.4, '#1e1124');
      disc(x, gx, gy, 5.8, hsh(gx | 0, gy | 0) < 0.5 ? P.purple : '#4a2f52');
      disc(x, gx - 2, gy - 2, 1.6, P.purpleL, 0.9);
      if (gx < bx - 6) disc(x, gx - 2.4, gy - 2.6, 0.9, '#f2e8e8', 0.8);
    }
    // thyrsus (pine-cone staff) and the cantharus pouring wine for the panther
    br(x, [[bx + 46, oy + 58], [bx + 58, oy + 330]], 4, '#7a4c22', 1, 72, 0.05);
    ell(x, bx + 46, oy + 54, 7, 12, 0.08, '#6e7a3a');
    br(x, [[bx + 40, oy + 66], [bx + 30, oy + 90], [bx + 36, oy + 110]], 2.5, P.redL, 0.9, 73);
    br(x, [[bx + 24, oy + 116], [bx + 40, oy + 92], [bx + 48, oy + 78]], 7, P.flesh, 1, 74, 0.2);
    br(x, [[bx - 26, oy + 120], [bx - 52, oy + 156], [bx - 66, oy + 196]], 7, P.flesh, 1, 75, 0.2);
    ell(x, bx - 70, oy + 202, 10, 6, 0, P.ochre);
    x.strokeStyle = P.ochreD; x.lineWidth = 2; x.beginPath(); x.arc(bx - 81, oy + 200, 5, 1.2, 5); x.stroke(); x.beginPath(); x.arc(bx - 59, oy + 200, 5, -1.9, 2); x.stroke();
    br(x, [[bx - 74, oy + 208], [bx - 80, oy + 240], [bx - 84, oy + 268]], 2.6, '#8e1f18', 0.9, 76, 0.1);
    head(x, bx, oy + 92, 15, 1, -0.05, '#3a2414', 77);
    for (let k = 0; k < 7; k++) { const a = Math.PI * (1.05 + k * 0.14); br(x, [[bx + Math.cos(a) * 15, oy + 90 + Math.sin(a) * 15], [bx + Math.cos(a) * 22, oy + 88 + Math.sin(a) * 19]], 5, k % 2 ? P.green : P.greenD, 1, 78 + k, 0.5); }
    // the panther, spotted, lapping the wine
    const pan = G.spline([[ox + 34, oy + 300], [ox + 60, oy + 284], [ox + 92, oy + 286], [ox + 108, oy + 276], [ox + 118, oy + 286], [ox + 106, oy + 300], [ox + 96, oy + 318], [ox + 40, oy + 320]], 6, true);
    paintFill(x, pan, ['#c99a52', '#7c5422', '#f0d08a'], 79, { step: 5 });
    for (let k = 0; k < 9; k++) disc(x, ox + 46 + (k * 7) % 50, oy + 296 + (k * 5) % 16, 1.8, P.umber, 0.9);
    br(x, [[ox + 36, oy + 304], [ox + 20, oy + 290], [ox + 16, oy + 274]], 4, '#a97a3a', 1, 80);
    // ground strip
    br(x, [[ox, oy + 332], [ox + w, oy + 332]], 16, '#a99a6e', 0.8, 81, 0.05);
    x.restore();
  }
  function predella(x) {
    // the agathodaemon serpent gliding towards a small altar
    const ox = 1440, oy = 612;
    x.fillStyle = 'rgba(90,40,20,0.5)'; x.fillRect(ox + 10, oy, 680, 84);
    x.strokeStyle = P.ochre; x.lineWidth = 1.5; x.strokeRect(ox + 14, oy + 4, 672, 76);
    const sp = [];
    for (let i = 0; i <= 60; i++) { const u = i / 60; sp.push([ox + 60 + u * 470, oy + 52 + Math.sin(u * TAU * 2.2) * 16 * (0.4 + u * 0.6)]); }
    paintFill(x, G.tube(sp, (u) => 4 + 13 * Math.sin(Math.PI * Math.min(1, u * 1.15))), ['#6f8a44', '#33461c', '#c3d290'], 82, { step: 6 });
    for (let i = 4; i < 58; i += 3) disc(x, sp[i][0], sp[i][1] - 3, 1.6, '#e4c86a', 0.9);
    ell(x, ox + 536, oy + 40, 14, 9, -0.2, '#6f8a44');
    br(x, [[ox + 530, oy + 30], [ox + 540, oy + 22]], 3, P.redL, 1, 83);
    disc(x, ox + 541, oy + 37, 2, '#1a1a10');
    br(x, [[ox + 550, oy + 44], [ox + 566, oy + 42], [ox + 572, oy + 46]], 1.4, P.redL, 1, 84);
    const alt = [[ox + 590, oy + 30], [ox + 640, oy + 30], [ox + 636, oy + 76], [ox + 594, oy + 76]];
    paintFill(x, alt, ['#d7c7a5', '#8f7f62', '#fbf3df'], 85, { step: 5 });
    for (let k = 0; k < 3; k++) ell(x, ox + 600 + k * 15, oy + 24, 6, 7, 0, '#f2ead6');
    br(x, [[ox + 612, oy + 18], [ox + 606, oy + 4], [ox + 616, oy - 8]], 3, '#d98a3a', 0.85, 86, 0.6);
  }
  function stillLife(x) {
    const ox = 2975, oy = 360, w = 210, h = 210;
    picFrame(x, ox, oy, w, h);
    x.save(); x.beginPath(); x.rect(ox, oy, w, h); x.clip();
    field(x, ox, oy, w, h, '#d8c7a2', 91, 12, 0.06, 20, 46);
    x.fillStyle = 'rgba(120,90,60,0.55)'; x.fillRect(ox, oy + 98, w, 8); x.fillRect(ox, oy + 196, w, 8);
    // peaches on the upper shelf, a glass jar of water below (Herculaneum still life)
    for (let k = 0; k < 4; k++) {
      const px = ox + 40 + k * 40, py = oy + 80 - (k % 2) * 6;
      ell(x, px, py, 15, 14, 0, '#d9822f');
      br(x, [[px - 10, py - 4], [px - 4, py - 11], [px + 4, py - 10]], 4, '#f6c26e', 0.9, 92 + k, 0.4);
      br(x, [[px + 9, py - 2], [px + 8, py + 10]], 4, '#9a4a1c', 0.7, 96 + k, 0.4);
      br(x, [[px, py - 13], [px + 10, py - 22], [px + 16, py - 18]], 4, P.green, 1, 99 + k, 0.5);
    }
    const jar = G.spline([[ox + 80, oy + 120], [ox + 128, oy + 120], [ox + 124, oy + 132], [ox + 142, oy + 160], [ox + 136, oy + 194], [ox + 72, oy + 194], [ox + 66, oy + 160], [ox + 84, oy + 132]], 6, true);
    C.path(x, jar, true); x.fillStyle = 'rgba(170,200,196,0.35)'; x.fill();
    x.strokeStyle = 'rgba(70,90,90,0.7)'; x.lineWidth = 1.6; x.stroke();
    x.fillStyle = 'rgba(120,160,160,0.35)'; x.fillRect(ox + 70, oy + 160, 70, 33);
    br(x, [[ox + 78, oy + 140], [ox + 74, oy + 170], [ox + 80, oy + 188]], 3, '#ffffff', 0.85, 103, 0.4);
    br(x, [[ox + 132, oy + 150], [ox + 134, oy + 172]], 2, '#ffffff', 0.7, 104, 0.4);
    x.restore();
  }
  function medallion(x, cx, cy, seed) {
    // a tiny sacro-idyllic landscape tondo
    ell(x, cx + 4, cy + 6, 62, 62, 0, 'rgba(0,0,0,0.35)');
    x.save(); x.beginPath(); x.arc(cx, cy, 60, 0, TAU); x.clip();
    field(x, cx - 60, cy - 60, 120, 120, '#b8c4ad', seed, 10, 0.06, 18, 40);
    br(x, [[cx - 70, cy + 30], [cx + 70, cy + 22]], 30, '#9aa278', 0.8, seed + 1);
    br(x, [[cx - 20, cy + 14], [cx - 20, cy - 30]], 5, P.whiteL, 1, seed + 2, 0.05);
    br(x, [[cx - 30, cy - 32], [cx - 10, cy - 32]], 4, P.whiteL, 1, seed + 3, 0.05);
    disc(x, cx - 20, cy - 40, 5, '#8a7a6a');
    for (let k = 0; k < 14; k++) disc(x, cx + 18 + Math.cos(k) * 14 * hsh(k, seed), cy - 18 + Math.sin(k * 1.7) * 12, 6 + hsh(k, 2) * 4, k % 3 ? '#4a5e3a' : '#6d8352', 0.9);
    br(x, [[cx + 22, cy + 18], [cx + 20, cy - 6]], 3, P.umber, 1, seed + 4);
    br(x, [[cx + 38, cy + 20], [cx + 40, cy + 6]], 3.5, '#8a5a3a', 1, seed + 5);
    disc(x, cx + 40, cy + 2, 3, P.flesh);
    x.restore();
    x.strokeStyle = P.ochre; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, 61, 0, TAU); x.stroke();
    x.strokeStyle = 'rgba(250,238,212,0.8)'; x.lineWidth = 1.2; x.beginPath(); x.arc(cx, cy, 66, 0, TAU); x.stroke();
  }
  function dolphin(x, cx, cy, s, seed) {
    const body = G.spline([[cx - 22 * s, cy + 2 * s], [cx - 8 * s, cy - 9 * s], [cx + 12 * s, cy - 8 * s], [cx + 24 * s, cy - 2 * s], [cx + 30 * s, cy], [cx + 22 * s, cy + 3 * s], [cx, cy + 6 * s], [cx - 18 * s, cy + 6 * s]], 5, true);
    C.fill(x, body, P.redD);
    br(x, [[cx - 14 * s, cy - 2 * s], [cx + 6 * s, cy - 6 * s], [cx + 20 * s, cy - 3 * s]], 2 * s, '#e9b864', 0.8, seed);
    C.fill(x, [[cx - 20 * s, cy + 3 * s], [cx - 32 * s, cy - 8 * s], [cx - 28 * s, cy + 3 * s], [cx - 32 * s, cy + 12 * s]], P.redD);
    C.fill(x, [[cx, cy - 8 * s], [cx - 6 * s, cy - 15 * s], [cx + 6 * s, cy - 8 * s]], P.redD);
  }

  function bakeWall() {
    const cv = C.make(WALL_W, WALL_H), x = cv.getContext('2d');
    x.lineCap = 'round'; x.lineJoin = 'round';
    // ---- cornice (stucco), upper zone (white), frieze (ochre)
    field(x, 0, 0, WALL_W, 196, P.white, 3, 90, 0.05, 30, 70);
    x.fillStyle = '#efe6d2'; x.fillRect(0, 0, WALL_W, 14);
    x.fillStyle = 'rgba(120,100,80,0.45)'; x.fillRect(0, 14, WALL_W, 3); x.fillRect(0, 31, WALL_W, 4);
    for (let ex = 4; ex < WALL_W; ex += 18) {
      ell(x, ex + 6, 8, 5.5, 5, 0, '#d9cdb5'); ell(x, ex + 5, 7, 4, 3.5, 0, '#f6efdf');
      line(x, [[ex + 14, 3], [ex + 14, 13]], 'rgba(110,90,70,0.6)', 1.4);
      x.fillStyle = 'rgba(205,190,165,0.9)'; x.fillRect(ex, 19, 9, 10);
      x.fillStyle = 'rgba(110,92,72,0.5)'; x.fillRect(ex + 9, 19, 3, 10);
    }
    // upper zone: airy architecture, pavilions over the black strips
    const vistas = [[380, 550], [940, 1110], [2140, 2310], [2710, 2880], [3280, 3450]];
    x.strokeStyle = 'rgba(150,70,40,0.6)'; x.lineWidth = 1.4;
    for (let k = 0; k < 2; k++) { x.beginPath(); x.moveTo(0, 150 + k * 7); x.lineTo(WALL_W, 150 + k * 7); x.stroke(); }
    for (let ex = 6; ex < WALL_W; ex += 11) { x.fillStyle = 'rgba(160,90,50,0.45)'; x.fillRect(ex, 158, 6, 6); }
    vistas.forEach(([a, b], i) => {
      const cx = (a + b) / 2;
      for (const s of [-1, 1]) {
        line(x, [[cx + s * 52, 196], [cx + s * 52, 78]], P.ochreD, 4);
        line(x, [[cx + s * 52 - 1, 196], [cx + s * 52 - 1, 78]], P.ochreL, 1.3, 0.9);
        line(x, [[cx + s * 52, 78], [cx + s * 86, 104]], 'rgba(150,70,40,0.6)', 1.4);
      }
      C.fill(x, [[cx - 66, 78], [cx, 44], [cx + 66, 78]], 'rgba(176,64,36,0.85)');
      line(x, [[cx - 66, 78], [cx, 44], [cx + 66, 78], [cx - 66, 78]], P.ochreL, 1.6);
      disc(x, cx, 40, 4, P.ochre);
      // a little statue on a pedestal
      x.fillStyle = P.ochreD; x.fillRect(cx - 9, 170, 18, 26);
      br(x, [[cx, 168], [cx + 1, 128]], 7, '#b9a37c', 1, 120 + i, 0.2);
      disc(x, cx + 1, 122, 5, '#b9a37c');
      br(x, [[cx - 2, 140], [cx - 12, 126]], 2.6, '#b9a37c', 1, 130 + i);
      br(x, [[cx - 3, 160], [cx - 3, 130]], 2, '#f1e7d0', 0.8, 140 + i);
      garland(x, cx - 50, cx + 50, 86, 16, 150 + i, 5);
      if (i % 2 === 0) mask(x, cx + 90, 128, 0.7, 160 + i);
    });
    // pediment over the aedicula
    C.fill(x, [[1420, 196], [1770, 94], [2120, 196]], 'rgba(160,52,30,0.95)');
    C.fill(x, [[1470, 190], [1770, 112], [2070, 190]], P.blk);
    line(x, [[1420, 196], [1770, 94], [2120, 196]], P.ochre, 5);
    line(x, [[1426, 193], [1770, 99], [2114, 193]], P.ochreL, 1.4, 0.9);
    disc(x, 1770, 86, 8, P.ochre);
    for (const s of [-1, 1]) br(x, [[1770 + s * 350, 196], [1770 + s * 360, 176], [1770 + s * 340, 168]], 6, P.ochre, 1, 170 + s);
    x.strokeStyle = P.greenL; x.lineWidth = 6; x.beginPath(); x.ellipse(1770, 160, 30, 20, 0, 0, TAU); x.stroke();
    x.strokeStyle = P.green; x.lineWidth = 2; x.beginPath(); x.ellipse(1770, 160, 30, 20, 0, 0, TAU); x.stroke();
    // peacock on the architrave
    {
      const px = 2510, py = 146;
      for (let k = 0; k < 9; k++) { const a = Math.PI * (0.88 + k * 0.03); br(x, [[px, py], [px + Math.cos(a) * 120, py + Math.sin(a) * 18 + 6]], 7, k % 2 ? '#3f6a5a' : '#2f5048', 0.9, 180 + k, 0.3); disc(x, px + Math.cos(a) * 104, py + Math.sin(a) * 16 + 4, 3, '#d8b04a'); }
      ell(x, px + 6, py - 8, 14, 9, -0.4, '#2f5a8a');
      br(x, [[px + 14, py - 14], [px + 20, py - 34]], 5, '#2f5a8a', 1, 190, 0.2);
      disc(x, px + 22, py - 36, 4.2, '#2f5a8a');
      br(x, [[px + 25, py - 36], [px + 31, py - 34]], 1.6, P.ochre, 1);
      br(x, [[px + 2, py - 12], [px + 12, py - 16]], 2, '#a9c6e0', 0.8, 191);
    }
    // frieze: ochre band with a red vine scroll and sea creatures
    field(x, 0, 196, WALL_W, 42, P.ochre, 7, 60, 0.06, 14, 30);
    x.fillStyle = P.redD; x.fillRect(0, 196, WALL_W, 3); x.fillRect(0, 235, WALL_W, 3);
    x.fillStyle = 'rgba(250,236,200,0.7)'; x.fillRect(0, 238, WALL_W, 1.5);
    const vine = [];
    for (let vx = 0; vx <= WALL_W; vx += 6) vine.push([vx, 217 + Math.sin((vx * TAU) / 92) * 8]);
    for (let s = 0; s < vine.length - 1; s += 24) br(x, vine.slice(s, s + 25), 2.2, P.redD, 0.9, 200 + s, 0.1, 0.3);
    for (let vx = 23; vx < WALL_W; vx += 46) {
      const up = Math.round(vx / 46) % 2 ? -1 : 1, cy = 217 + up * 7;
      const sp = [];
      for (let k = 0; k <= 14; k++) { const a = k * 0.45; sp.push([vx + Math.cos(a) * (9 - k * 0.5) * up, cy + Math.sin(a) * (9 - k * 0.5) * up]); }
      br(x, sp, 1.6, P.redD, 0.85, 300 + vx, 0.3);
      ell(x, vx + 10, cy - up * 3, 4, 2.4, 0.5 * up, '#7a2a14', 0.9);
    }
    for (const [dx, s] of [[260, 1], [1300, 1], [2560, 1], [3330, 1]]) dolphin(x, dx, 216, s * 0.85, dx);
    // ---- main zone panels
    const reds = [[0, 380], [550, 940], [1110, 1400], [2310, 2710], [2880, 3280], [3450, 3600]];
    reds.forEach(([a, b], i) => {
      field(x, a, 244, b - a, 456, P.red, 11 + i, 46, 0.07);
      emBorder(x, a + 24, 266, b - 24, 678, 400 + i);
    });
    vistas.forEach(([a, b], i) => vista(x, a, b, 500 + i * 13));
    maenad(x, 190, 470, 600);
    breadScene(x, BREAD[0], BREAD[1]);
    medallion(x, 1255, 452, 610);
    cupid(x, 2510, 470, 620);
    stillLife(x);
    // the aedicula with the Bacchus-and-Vesuvius picture
    field(x, 1400, 244, 740, 456, P.blk, 630, 22, 0.06);
    x.fillStyle = 'rgba(120,40,22,0.6)'; x.fillRect(1436, 250, 668, 360);
    column(x, 1420, 700, 252, 18, 631);
    column(x, 2120, 700, 252, 18, 632);
    x.fillStyle = P.ochreD; x.fillRect(1406, 244, 728, 9);
    x.fillStyle = P.ochreL; x.fillRect(1406, 244, 728, 2);
    bacchusVesuvius(x);
    predella(x);
    // red/white band, black dado with plants and faux marble, skirting
    x.fillStyle = P.redD; x.fillRect(0, 700, WALL_W, 12);
    x.fillStyle = 'rgba(246,234,206,0.75)'; x.fillRect(0, 701, WALL_W, 1.4); x.fillRect(0, 710, WALL_W, 1.2);
    field(x, 0, 712, WALL_W, 100, P.blk, 700, 60, 0.06, 14, 34);
    for (let k = 0; k * 240 < WALL_W; k++) {
      const a = k * 240 + 14, b = a + 212;
      x.strokeStyle = 'rgba(214,164,80,0.75)'; x.lineWidth = 1.4; x.strokeRect(a, 724, b - a, 76);
      if (k % 2) {
        x.save(); x.beginPath(); x.rect(a + 4, 728, b - a - 8, 68); x.clip();
        field(x, a + 4, 728, b - a - 8, 68, '#c9a04a', 710 + k, 8, 0.08);
        const R = PEL.rng(720 + k);
        for (let v = 0; v < 7; v++) { const y0 = 728 + R() * 68; const pts = []; for (let s = 0; s <= 12; s++) pts.push([a + s * 18, y0 + Math.sin(s * 0.8 + v) * 8 + (R() - 0.5) * 6]); br(x, pts, 1.2 + R() * 1.6, R() < 0.5 ? '#8a5a1e' : '#f2dc9a', 0.6, 730 + k * 10 + v, 0.3, 0.6); }
        x.restore();
      } else {
        const cx = (a + b) / 2;
        const R = PEL.rng(740 + k);
        for (let s = 0; s < 14; s++) { const ang = -Math.PI / 2 + (R() - 0.5) * 2.2, l = 20 + R() * 36; br(x, [[cx, 796], [cx + Math.cos(ang) * l * 0.5, 796 + Math.sin(ang) * l * 0.6], [cx + Math.cos(ang) * l, 796 + Math.sin(ang) * l]], 3 + R() * 3, R() < 0.5 ? P.green : P.greenD, 0.9, 750 + k * 20 + s, 0.5); }
        for (let s = 0; s < 6; s++) disc(x, cx + (R() - 0.5) * 50, 770 + R() * 20, 2.2, R() < 0.5 ? '#d84a2e' : P.whiteL, 0.95);
        if (k % 4 === 0) { ell(x, cx + 50, 786, 9, 5, 0, '#8c7a5a'); disc(x, cx + 58, 781, 3.5, '#8c7a5a'); br(x, [[cx + 61, 781], [cx + 66, 784]], 1.4, P.ochre, 1); }
      }
    }
    x.fillStyle = '#5e1c10'; x.fillRect(0, 812, WALL_W, 18);
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 812, WALL_W, 2);
    weather(x);
    return cv;
  }

  // ----------------------------------------------------------- weathering --
  function crackWalk(R, x0, y0, ang, steps, step, jit) {
    const pts = [[x0, y0]];
    let a = ang, px = x0, py = y0;
    for (let i = 0; i < steps; i++) {
      a += (R() - 0.5) * jit;
      a = M.lerp(a, ang, 0.15);
      px += Math.cos(a) * step * (0.6 + R() * 0.8);
      py += Math.sin(a) * step * (0.6 + R() * 0.8);
      pts.push([px, py]);
    }
    return pts;
  }
  function drawCrack(x, pts, w, a) {
    line(x, pts.map(([px, py]) => [px + 1, py + 1.2]), 'rgba(255,246,226,0.5)', w * 0.8, a);
    line(x, pts, 'rgba(36,20,10,0.9)', w, a);
  }
  function loss(x, cx, cy, r, seed) {
    const R = PEL.rng(seed), pts = [];
    for (let i = 0; i < 26; i++) { const ang = (i / 26) * TAU; const rr = r * (0.55 + 0.6 * PEL.fbm(Math.cos(ang) * 1.7 + seed, Math.sin(ang) * 1.7, 3, seed)); pts.push([cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * 0.8]); }
    C.fill(x, pts.map(([px, py]) => [px + 1.5, py + 2]), 'rgba(40,24,12,0.45)');
    C.fill(x, pts, P.plaster);
    for (let i = 0; i < r * 2; i++) disc(x, cx + (R() - 0.5) * r * 1.2, cy + (R() - 0.5) * r, 0.6 + R() * 1.2, R() < 0.5 ? P.plasterD : '#e9dfc9', 0.7);
    if (r > 14) {
      const inner = pts.map(([px, py]) => [cx + (px - cx) * 0.5 + (R() - 0.5) * 3, cy + (py - cy) * 0.5]);
      C.fill(x, inner, '#a99a7d');
      for (let i = 0; i < r; i++) disc(x, cx + (R() - 0.5) * r * 0.7, cy + (R() - 0.5) * r * 0.5, 0.8 + R() * 1.6, R() < 0.5 ? '#8a7c62' : '#c9bb9d', 0.8);
    }
    x.globalAlpha = 0.6; C.path(x, pts, true); x.strokeStyle = 'rgba(250,240,220,0.6)'; x.lineWidth = 1; x.stroke(); x.globalAlpha = 1;
  }
  function weather(x) {
    const R = PEL.rng(1979);
    // faded and salt-bloomed areas
    const fw = 360, fh = 83, fc = C.make(fw, fh), fx = fc.getContext('2d'), img = fx.createImageData(fw, fh);
    for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) {
      const n = PEL.fbm(i * 0.05, j * 0.07, 4, 33);
      const damp = M.smooth(60, 80, j) * 0.5;
      const a = M.clamp((n - 0.56) * 3.2 + damp * (PEL.fbm(i * 0.2, j * 0.1, 2, 5) > 0.45 ? 1 : 0.3), 0, 0.75);
      const p = (j * fw + i) * 4;
      img.data[p] = 232; img.data[p + 1] = 222; img.data[p + 2] = 200; img.data[p + 3] = a * 255;
    }
    fx.putImageData(img, 0, 0);
    x.imageSmoothingEnabled = true;
    x.globalAlpha = 0.55;
    x.drawImage(fc, 0, 0, WALL_W, WALL_H);
    x.globalAlpha = 1;
    // plaster grain
    const gt = C.make(256, 256), gx = gt.getContext('2d');
    for (let i = 0; i < 3800; i++) {
      gx.fillStyle = R() < 0.5 ? 'rgba(40,24,12,0.16)' : 'rgba(255,248,230,0.13)';
      const s = 0.6 + R() * 1.6;
      gx.fillRect(R() * 256, R() * 256, s, s);
    }
    x.fillStyle = x.createPattern(gt, 'repeat');
    x.fillRect(0, 0, WALL_W, WALL_H);
    // fine craquelure
    for (let i = 0; i < 1500; i++) {
      const pts = crackWalk(R, R() * WALL_W, R() * WALL_H, R() * TAU, 3 + (R() * 5) | 0, 5, 1.6);
      line(x, pts, 'rgba(30,16,8,0.22)', 0.6);
    }
    // earthquake cracks (AD 62) with an old plaster repair on one of them
    const big = [[620, 0, 1.45, 46], [2380, 0, 1.75, 48], [3150, 830, -1.4, 50], [120, 830, -1.65, 44]];
    big.forEach(([bx, by, ang, n], k) => {
      const pts = crackWalk(R, bx, by, ang, n, 18, 0.9);
      if (k === 1) for (let s = 0; s < pts.length - 4; s += 7) line(x, pts.slice(s, s + 5), 'rgba(176,164,140,0.45)', 6 + (s % 3));
      drawCrack(x, pts, 1.8, 0.9);
      for (let b = 0; b < 4; b++) { const s = pts[(R() * pts.length) | 0]; drawCrack(x, crackWalk(R, s[0], s[1], ang + (R() - 0.5) * 2.4, 6 + R() * 8, 10, 1.2), 1, 0.8); }
    });
    // losses — mostly at edges and the dado, a few in the panels
    const L = [[40, 760, 34], [300, 640, 16], [905, 288, 12], [1180, 760, 40], [1395, 130, 22], [2080, 590, 14], [2290, 400, 18], [2620, 780, 42], [2860, 160, 26], [3250, 700, 22], [3520, 300, 30], [480, 40, 18], [1650, 790, 28], [2010, 30, 16], [3000, 610, 12], [760, 680, 14]];
    L.forEach(([lx, ly, r], k) => loss(x, lx, ly, r, 800 + k));
    for (let i = 0; i < 160; i++) loss(x, R() * WALL_W, R() * WALL_H, 2 + R() * 3.5, 900 + i);
    // scratched graffiti (the walls of Pompeii are full of them)
    const graf = [['PELICANVS HIC FVIT', 70, 650, -0.03], ['CRESCENS', 2350, 660, 0.02], ['VALE', 1150, 640, -0.05], ['IIIIIII', 3320, 330, 0], ['ROMVLA CVM STAPHYLO', 2900, 650, 0.01], ['PISCES II', 600, 610, -0.02]];
    for (const [s, gx0, gy0, rot] of graf) {
      x.save(); x.translate(gx0, gy0); x.rotate(rot);
      x.font = 'italic 15px serif'; x.lineWidth = 0.9;
      x.strokeStyle = 'rgba(250,236,210,0.55)'; x.strokeText(s, 0, 0);
      x.strokeStyle = 'rgba(30,14,6,0.35)'; x.strokeText(s, 0.8, 0.9);
      x.restore();
    }
    // a scratched little ship
    line(x, [[1188, 600], [1238, 600], [1228, 610], [1196, 610], [1188, 600]], 'rgba(250,236,210,0.5)', 0.9);
    line(x, [[1212, 600], [1212, 572], [1230, 596]], 'rgba(250,236,210,0.5)', 0.9);
  }

  // ========================================================= floor bake ===
  const TCOL = [[226, 219, 201], [33, 30, 28], [150, 50, 34], [120, 112, 100]];
  function tess(x, px, py, s, k, c, r, salt) {
    const h1 = hsh(c, r, 11 + salt), h2 = hsh(c, r, 23 + salt), h3 = hsh(c, r, 37 + salt);
    const b = TCOL[k], v = (h1 - 0.5) * (k === 0 ? 24 : 16);
    x.fillStyle = `rgb(${(b[0] + v) | 0},${(b[1] + v) | 0},${(b[2] + v * 0.9) | 0})`;
    const g = s > 7 ? 1.3 : 1.05;
    x.fillRect(px + g / 2 + (h2 - 0.5) * 0.9, py + g / 2 + (h3 - 0.5) * 0.9, s - g + (h2 - 0.5) * 0.7, s - g + (h3 - 0.5) * 0.7);
  }
  const FONT5 = {
    C: ['.###', '#...', '#...', '#...', '.###'], A: ['.##.', '#..#', '####', '#..#', '#..#'], V: ['#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
    E: ['####', '#...', '###.', '#...', '####'], N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'], M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
    H: ['#..#', '#..#', '####', '#..#', '#..#'], ' ': ['..', '..', '..', '..', '..'],
  };
  function textCells(str, sc) {
    const cells = new Set();
    let cx = 0;
    for (const ch of str) {
      const g = FONT5[ch];
      g.forEach((row, r) => [...row].forEach((v, c) => {
        if (v !== '#') return;
        for (let a = 0; a < sc; a++) for (let b = 0; b < sc; b++) cells.add(`${cx + c * sc + a},${r * sc + b}`);
      }));
      cx += (g[0].length + 1) * sc;
    }
    return { cells, w: cx - sc };
  }
  const HAVE = textCells('HAVE', 2);
  const FPAN = [{ a: 120, b: 640, k: 'meander' }, { a: 2040, b: 2400, k: 'rosette' }, { a: 2560, b: 2920, k: 'have' }, { a: 3180, b: 3760, k: 'meander' }];
  function floorCell(fx, r) {
    if (r === 0 || r === 2 || r === 27 || r === 29) return 1;
    if (r === 1 || r === 28 || r >= 30) return 0;
    const c = Math.floor(fx / 8);
    for (const p of FPAN) {
      if (fx < p.a || fx > p.b) continue;
      const c0 = Math.floor(p.a / 8), c1 = Math.floor(p.b / 8), lc = c - c0, rr = r - 3;
      if (rr === 1 || rr === 22 || c === c0 + 1 || c === c1 - 1) return 1;
      if (rr < 1 || rr > 22 || c <= c0 || c >= c1) return 0;
      if (p.k === 'meander') {
        if (rr >= 3 && rr <= 7) { const m = rr - 3, u = lc % 4; return m === 0 || m === 4 || (u === 0 && m < 4) || (u === 2 && m > 0) ? 1 : 0; }
        if (rr >= 16 && rr <= 20) { const m = rr - 16, u = (lc + 2) % 4; return m === 0 || m === 4 || (u === 0 && m < 4) || (u === 2 && m > 0) ? 1 : 0; }
        if (rr >= 9 && rr <= 14) return (lc + rr) % 4 === 0 || (lc - rr + 400) % 4 === 0 ? 1 : 0;
        return 0;
      }
      if (p.k === 'rosette') {
        const cx = (c0 + c1) / 2, cy = 14.5, dx = c - cx, dy = r - cy, d = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
        if (d > 9 && d < 10.3) return 1;
        if (d < 8.4 && Math.abs(Math.sin(an * 4)) > 1 - d / 9.5) return d < 2 ? 2 : 1;
        if (d >= 10.3 && (lc + rr) % 2 === 0 && (Math.abs(dx) > 14 || Math.abs(dy) > 9)) return 1;
        return 0;
      }
      if (p.k === 'have') {
        const ox = Math.floor((c1 - c0 - HAVE.w) / 2), oy = 7;
        return HAVE.cells.has(`${lc - ox},${rr - oy}`) ? 1 : 0;
      }
    }
    const rr = r - 3, u = (c + (Math.floor(rr / 6) % 2) * 3) % 6, v = rr % 6;
    return (u === 3 && v >= 1 && v <= 3) || (v === 2 && u >= 2 && u <= 4) ? 1 : 0;
  }
  function bakeFloor() {
    const cv = C.make(FLOOR_W, FH), x = cv.getContext('2d');
    x.fillStyle = '#a69a84';
    x.fillRect(0, 0, FLOOR_W, FH);
    // travertine sill
    field(x, 0, 0, FLOOR_W, 12, '#c8bb9e', 1001, 60, 0.06, 4, 9);
    x.fillStyle = 'rgba(255,250,232,0.55)'; x.fillRect(0, 0, FLOOR_W, 1.5);
    x.fillStyle = 'rgba(40,28,16,0.5)'; x.fillRect(0, 10.5, FLOOR_W, 1.5);
    const R = PEL.rng(1002);
    for (let i = 0; i < 700; i++) disc(x, R() * FLOOR_W, 2 + R() * 8, 0.5 + R() * 1.1, 'rgba(70,52,34,0.55)');
    const cols = Math.ceil(FLOOR_W / 8);
    const dx0 = DOG.x, dx1 = DOG.x + DOG.cols * DOG.ts, dy0 = DOG.y, dy1 = DOG.y + DOG.rows * DOG.ts;
    for (let r = 0; r < 32; r++) for (let c = 0; c < cols; c++) {
      const fx = c * 8 + 4, ly = 12 + r * 8, sy = FY + ly + 4;
      if (fx > dx0 - 3 && fx < dx1 + 3 && sy > dy0 - 3 && sy < dy1 + 3) continue;
      tess(x, c * 8, ly, 8, floorCell(fx, r), c, r, 0);
    }
    // dog emblema (finer tesserae): double frame, white ground, CAVE CANEM
    const txt = textCells('CAVE CANEM', 1);
    const tx0 = Math.floor((DOG.cols - txt.w) / 2);
    for (let r = 0; r < DOG.rows; r++) for (let c = 0; c < DOG.cols; c++) {
      let k = 0;
      const bd = Math.min(r, c, DOG.rows - 1 - r, DOG.cols - 1 - c);
      if (bd === 0 || bd === 2) k = 1;
      if (r >= 23 && r <= 27 && txt.cells.has(`${c - tx0},${r - 23}`)) k = 1;
      tess(x, dx0 + c * DOG.ts, dy0 - FY + r * DOG.ts, DOG.ts, k, c, r, 5);
    }
    // wear, dirt and a few lost tesserae
    for (let i = 0; i < 40; i++) {
      const cx = R() * FLOOR_W, cy = 20 + R() * 230, rr = 6 + R() * 30;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr);
      g.addColorStop(0, R() < 0.5 ? 'rgba(90,70,48,0.22)' : 'rgba(250,244,230,0.18)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
    }
    for (let i = 0; i < 90; i++) { const c = (R() * cols) | 0, r = 3 + ((R() * 24) | 0); x.fillStyle = 'rgba(120,108,90,1)'; x.fillRect(c * 8 + 1, 12 + r * 8 + 1, 6, 6); x.fillStyle = 'rgba(60,50,38,0.5)'; x.fillRect(c * 8 + 1, 12 + r * 8 + 1, 6, 2); }
    const g = x.createLinearGradient(0, 12, 0, FH);
    g.addColorStop(0, 'rgba(30,18,8,0.28)'); g.addColorStop(0.25, 'rgba(30,18,8,0)'); g.addColorStop(1, 'rgba(30,18,8,0.3)');
    x.fillStyle = g; x.fillRect(0, 12, FLOOR_W, FH - 12);
    return cv;
  }

  // ============================================================ the dog ===
  const DGW = DOG.cols - 6, DGH = 19; // living area: cells (3..69, 3..21)
  function dogState(t) {
    const L = K_(t, [[1.05, 0], [1.22, 1, E.outQuad], [2.2, 1], [2.55, 0.2], [3.6, 0.2], [3.95, 0]]);
    let J = 0;
    for (const tb of [1.2, 1.5, 1.8, 2.1]) if (t >= tb && t < tb + 0.26) J = Math.max(J, Math.sin(((t - tb) / 0.26) * Math.PI));
    const HU = 0.12 + K_(t, [[1.05, 0], [1.22, 0.12], [2.3, 0.12], [2.6, 0.5], [3.4, 0.45], [3.95, 0]]);
    const EA = K_(t, [[2.35, 0], [2.55, 1], [3.6, 1], [3.95, 0]]);
    const CR = K_(t, [[2.35, 0], [2.6, 1], [3.6, 1], [3.95, 0]]);
    const motion = M.smooth(1.0, 1.2, t) * (1 - M.smooth(3.7, 4.0, t));
    return { L, J, HU, EA, CR, motion };
  }
  function drawDog(x, t, st) {
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, DGW, DGH);
    x.setTransform(1 / 6, 0, 0, 1 / 6, 0, 0);
    x.lineCap = 'round'; x.lineJoin = 'round';
    const dx = -16 * st.L, dy = 5 * st.CR;
    const B = '#000', Wt = '#fff';
    const tube = (pts, w0, w1, col) => C.fill(x, G.tube(G.spline(pts, 5), (u) => M.lerp(w0, w1, u)), col);
    // chain from the collar to a ring on the right; taut while lunging, rattling
    const cA = [118 + dx, 40 + dy], cB = [392, 20];
    const sag = 30 - 22 * st.L, rat = st.motion * Math.sin(t * 46) * 3;
    for (let i = 0; i < 17; i++) {
      const u = (i + 0.5) / 17, px = M.lerp(cA[0], cB[0], u), py = M.lerp(cA[1], cB[1], u) + Math.sin(Math.PI * u) * sag + rat * Math.sin(i * 1.7);
      if (i % 2 === 0) ell(x, px, py, 7, 3.4, Math.atan2(cB[1] - cA[1], cB[0] - cA[0]), B);
    }
    x.strokeStyle = B; x.lineWidth = 5; x.beginPath(); x.arc(392, 16, 8, 0, TAU); x.stroke();
    // far legs
    tube([[146 + dx, 74 + dy], [136 + dx * 1.1, 94], [114 + dx * 1.3, 111]], 13, 9, B);
    tube([[252, 70 + dy], [272, 92], [292, 102], [312, 111]], 15, 9, B);
    // tail (wags while barking, tucks during the rumble)
    const wag = st.motion * Math.sin(t * 19) * 0.25 * (1 - st.CR) + st.CR * 0.9;
    tube(G.rotAround([[296, 54 + dy], [326, 40 + dy], [344, 22 + dy], [354, 12 + dy]], 296, 54 + dy, wag), 10, 6, B);
    // body + chest
    ell(x, 215 + dx * 0.4, 60 + dy, 92, 26, -0.04, B);
    ell(x, 138 + dx, 62 + dy, 36, 30, 0.2, B);
    ell(x, 276, 68 + dy, 26, 24, 0, B);
    // near legs
    tube([[130 + dx, 72 + dy], [114 + dx * 1.1, 94], [86 + dx * 1.5, 111]], 14, 9, B);
    tube([[278, 64 + dy], [300, 86], [324, 98], [348, 111]], 18, 9, B);
    ell(x, 84 + dx * 1.5, 112, 10, 4, 0, B);
    ell(x, 112 + dx * 1.3, 112, 9, 4, 0, B);
    ell(x, 350, 112, 9, 4, 0, B);
    ell(x, 314, 112, 8, 4, 0, B);
    // white lines (modelling lines in white tesserae)
    const wl = (pts, w = 5) => C.stroke(x, G.spline(pts, 4), Wt, w);
    wl([[150 + dx, 48 + dy], [190, 66 + dy], [196, 76 + dy]]);
    wl([[200, 46 + dy], [222, 64 + dy], [226, 76 + dy]]);
    wl([[234, 44 + dy], [252, 62 + dy]]);
    wl([[128 + dx, 84 + dy], [116 + dx * 1.1, 96], [98 + dx * 1.5, 106]]);
    wl([[268, 52 + dy], [292, 72 + dy], [306, 88]]);
    // neck + head (raised; barks)
    const hp = [112 + dx, 48 + dy];
    x.save();
    x.translate(hp[0], hp[1]);
    x.rotate(st.HU - 0.12 * st.CR);
    tube([[26, 18], [8, 2], [-14, -8]], 36, 30, B);
    ell(x, -30, -12, 27, 20, -0.12, B);
    C.fill(x, [[-40, -28], [-82, -20], [-92, -8], [-46, 0]], B);
    x.save(); x.translate(-44, 0); x.rotate(-st.J * 0.62);
    C.fill(x, [[0, -4], [-42, -3], [-40, 5], [-2, 11]], B);
    if (st.J > 0.5) C.stroke(x, [[-10, -3], [-34, -2]], Wt, 5);
    x.restore();
    x.save(); x.translate(-16, -26); x.rotate(st.EA * 1.1);
    C.fill(x, [[-10, 2], [2, -30], [12, 4]], B);
    x.restore();
    disc(x, -36, -20, 5.5, Wt);
    // bark marks
    for (const tb of [1.2, 1.5, 1.8, 2.1]) {
      const a = t - tb;
      if (a < 0.02 || a > 0.3) continue;
      const k = 1 + a * 2;
      for (const [ang, l] of [[-0.45, 18], [0, 22], [0.45, 18]]) C.stroke(x, [[-92 - 6 * k, -10 + Math.sin(ang) * 6 * k], [-92 - (6 + l) * k * Math.cos(ang), -10 + Math.sin(ang) * (8 + l) * k]], B, 6);
    }
    x.restore();
    // red collar
    C.stroke(x, [[100 + dx, 30 + dy], [116 + dx, 66 + dy]], '#f00', 12);
  }
  function drawDogCells(ctx, t, ox, oy, dcx) {
    const st = dogState(t);
    drawDog(dcx, t, st);
    const d = dcx.getImageData(0, 0, DGW, DGH).data;
    const jit = st.motion * 1.6;
    for (let r = 0; r < DGH; r++) for (let c = 0; c < DGW; c++) {
      const p = (r * DGW + c) * 4;
      if (d[p + 3] < 110) continue;
      let k;
      if (d[p] > 170 && d[p + 1] < 110) k = 2;
      else if (d[p] > 150 && d[p + 1] > 150) continue;
      else k = 1;
      const cc = c + 3, rr = r + 3;
      const jx = jit ? (hsh(cc, rr, Math.floor(t * 12)) - 0.5) * jit : 0;
      tess(ctx, ox + cc * DOG.ts + jx, oy + rr * DOG.ts, DOG.ts, k, cc, rr, 5);
    }
  }

  // ======================================================= the pelican ====
  const FP = {
    body: ['#e4d2ac', '#8a6a44', '#fffbef'], neck: ['#e6d5b0', '#8a6a44', '#fffbef'], head: ['#e9d9b6', '#8a6a44', '#fffbef'],
    tail: ['#d8c49c', '#80633e', '#f6ecd4'], bodyShade: ['#cbb690', '#a08460', '#e2d2b2'],
    wing: ['#d3b98a', '#7a5a34', '#f7ead0'], wingtip: ['#3d2c21', '#1d140e', '#8a7360'], crest: ['#e2cda2', '#a2845a', '#f8eed6'],
    thigh: ['#e0cca6', '#8a6a44', '#fbf2de'], thighFar: ['#b9a17a', '#7d6546', '#d4c09c'],
    leg: ['#c4632e', '#86391a', '#ea9a5c'], legFar: ['#8e431e', '#5c280f', '#b06538'], foot: ['#c4632e', '#86391a', '#ea9a5c'], footFar: ['#8e431e', '#5c280f', '#b06538'],
    beak: ['#d8a240', '#9a5c26', '#f5da8e'], beakTip: ['#b2432a', '#742414', '#e07a52'], pouch: ['#dd9b4b', '#a05424', '#f5cd88'],
    lid: ['#e2d0aa', '#a98b62', '#f5ecd6'], saddle: ['#7a3b1f', '#45200e', '#b36a3e'],
    pedal: ['#8a5a30', '#523117', '#c68e57'], pedalFar: ['#64401f', '#3a230f', '#8e6338'],
    bell: ['#cda042', '#7a561c', '#fbe9a8'], hub: ['#a8803a', '#64461a', '#f1d68e'],
  };
  const LC = {
    frame: ['#97702f', '#5a3e18', '#f2d991'], bar: ['#97702f', '#5a3e18', '#f2d991'], crank: ['#8a6428', '#553a16', '#e8cc84'], crankFar: ['#6a4a1c', '#3f2a0e', '#a8864c'],
    rack: ['#97702f', '#5a3e18', '#f2d991'], chainring: ['#8a6428', '#553a16', '#e8cc84'], saddle: ['#5a2c14', '#3a1a0a', '#9a5a32'],
  };
  let PCV = null;
  const OX = 330, OY = 548;
  function frescoPelican(ctx, o, ex) {
    const { parts, info } = PEL.pelican.parts(o);
    const x = PCV.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, PCV.width, PCV.height);
    x.translate(OX, OY);
    x.lineCap = 'round'; x.lineJoin = 'round';
    const bg = info.bike;
    const fishK = ex.smoke || 0;
    const fishPal = [mixC('#8fa6a0', '#c48a32', fishK), mixC('#566c6a', '#74431a', fishK), mixC('#dfe8e0', '#f6d27e', fishK)];
    let idx = 0, eyeC = null;
    for (const p of parts) {
      idx++;
      const role = p.role, sd = idx * 13;
      if (role === 'glint') { C.fill(x, p.pts, '#fffdf4'); continue; }
      if (role === 'tire') {
        const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, r = b.w / 2;
        const ang = cx > 0 ? info.wheel : info.wheel * (bg.Rf / bg.Rr);
        const ring = (rr, w, col, a = 1, a0 = 0, a1 = TAU) => { x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, rr, a0, a1); x.stroke(); x.globalAlpha = 1; };
        ring(r, 13, P.cont);
        ring(r, 9, '#7b4c26');
        ring(r - 2.5, 3, '#5e3818', 0.8, 0.2, 2.6);
        ring(r + 3.2, 2.6, '#3a322e');
        ring(r - 1, 2.4, '#ecc98e', 0.85, -2.75, -1.35);
        ring(r + 3.4, 1.4, '#fff3d6', 0.8, -2.5, -1.75);
        for (let k = 0; k < 6; k++) { const a = ang + (k * TAU) / 6; line(x, [[cx + Math.cos(a) * (r - 4.5), cy + Math.sin(a) * (r - 4.5)], [cx + Math.cos(a) * (r + 4), cy + Math.sin(a) * (r + 4)]], '#3a2010', 1.6, 0.9); }
        continue;
      }
      if (role === 'rim') { C.stroke(x, p.pts, '#3a2414', 1.6, true); continue; }
      if (role === 'spoke') {
        const [a, b] = p.pts;
        line(x, [a, b], P.cont, 5.4, 0.9);
        C.fill(x, G.tube([a, b], (u) => 4.4 - u * 2), '#b07d45');
        line(x, [[a[0] - 0.8, a[1] - 0.8], [M.lerp(a[0], b[0], 0.8) - 0.8, M.lerp(a[1], b[1], 0.8) - 0.8]], '#f0d4a2', 0.9, 0.7);
        continue;
      }
      if (role === 'hub') {
        const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, rr = b.w > 10 ? 11 : 6;
        disc(x, cx, cy, rr + 1.6, P.cont);
        const g = x.createRadialGradient(cx - rr * 0.4, cy - rr * 0.4, 1, cx, cy, rr);
        g.addColorStop(0, '#fbe6a6'); g.addColorStop(0.5, '#b08a3e'); g.addColorStop(1, '#5e4116');
        x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.fill();
        if (rr > 8) { x.strokeStyle = '#5e4116'; x.lineWidth = 1.2; x.beginPath(); x.arc(cx, cy, rr * 0.55, 0, TAU); x.stroke(); }
        continue;
      }
      if (role === 'chain') { x.setLineDash([3, 2.5]); C.stroke(x, p.pts, '#4a3418', 2.6); x.setLineDash([]); continue; }
      if (role === 'featherLine') { br(x, p.pts, 2.4, '#7d5e3a', 0.75, sd, 0.4); continue; }
      if (role === 'pouchLine') { br(x, p.pts, 2.2, '#8e4a20', 0.7, sd, 0.4); continue; }
      if (role === 'beakLine') { br(x, p.pts, 2.4, '#7e4a1a', 0.8, sd, 0.3); continue; }
      if (role === 'eyeLine') { C.stroke(x, p.pts, '#22140b', 3, false); continue; }
      if (role === 'eyeWhite') {
        const b = G.bounds(p.pts);
        eyeC = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b.w / 2];
        ell(x, eyeC[0], eyeC[1], eyeC[2] * 1.12, eyeC[2] * 0.8, -0.12, '#f2e5c4');
        continue;
      }
      if (role === 'pupil') {
        const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, r = b.w / 2;
        x.save();
        if (eyeC) { x.beginPath(); x.ellipse(eyeC[0], eyeC[1], eyeC[2] * 1.12, eyeC[2] * 0.8, -0.12, 0, TAU); x.clip(); }
        disc(x, cx, cy, r * 1.15, '#4a2a14');
        disc(x, cx + 0.5, cy, r * 0.62, '#120a05');
        x.restore();
        if (eyeC) {
          const [ex_, ey_, er] = eyeC, up = [], lo = [];
          for (let k = 0; k <= 8; k++) { const a = Math.PI + 0.15 + (k / 8) * (Math.PI - 0.3); up.push([ex_ + Math.cos(a) * er * 1.18, ey_ + Math.sin(a) * er * 0.86 - 0.5]); }
          for (let k = 0; k <= 6; k++) { const a = 0.35 + (k / 6) * (Math.PI - 0.7); lo.push([ex_ + Math.cos(a) * er * 1.1, ey_ + Math.sin(a) * er * 0.8]); }
          br(x, up, 3.4, '#2a150a', 1, 77, 0.25, 0.2);
          br(x, lo, 1.6, '#6a4022', 0.8, 78, 0.3, 0.2);
        }
        continue;
      }
      if (p.line) {
        const pal = LC[role] || LC.frame;
        x.globalAlpha = 0.95;
        C.stroke(x, p.pts, P.cont, p.w + 2.8, !!p.closed);
        C.stroke(x, p.pts, pal[0], p.w, !!p.closed);
        x.globalAlpha = 1;
        if (p.w >= 4 && !p.closed) {
          const sh = p.w * 0.27;
          const pp = G.partial(p.pts, 0.85).map(([px, py]) => [px - sh * 0.6, py - sh]);
          C.stroke(x, pp, pal[1], Math.max(1, p.w * 0.25), false);
          line(x, p.pts.map(([px, py]) => [px + sh * 0.5, py + sh * 0.9]), pal[1], Math.max(1, p.w * 0.3), 0.6);
          br(x, G.partial(p.pts, 0.7).map(([px, py]) => [px - sh * 0.7, py - sh * 1.1]), Math.max(1.2, p.w * 0.32), pal[2], 0.85, sd, 0.35);
        }
        continue;
      }
      if (!p.fill) continue;
      let pal = FP[role];
      if (role === 'fish') pal = fishPal;
      if (!pal) pal = ['#999', '#555', '#ddd'];
      const small = role === 'lid' || role === 'pedal' || role === 'pedalFar' || role === 'bell';
      const alpha = role === 'pouch' ? 0.84 : role === 'bodyShade' ? 0.45 : 1;
      if (role === 'bodyShade') { x.globalAlpha = 0.4; C.fill(x, p.pts, pal[1]); x.globalAlpha = 1; continue; }
      const wpts = small ? p.pts : G.wobble(G.resample(p.pts.concat([p.pts[0]]), 7), 1.4, 17, 0.07);
      paintFill(x, wpts, pal, sd, { alpha, flat: small, noHi: role === 'wingtip' && false, hi: role === 'wingtip' ? '#b9a48c' : undefined, cw: role.endsWith('Far') ? 2.4 : 3.2, step: small ? 3 : 5 });
      if (role === 'body') {
        // quick feather strokes on the back
        for (let k = 0; k < 9; k++) { const u = k / 8; const px = M.lerp(-90, 30, u), py = -262 + Math.sin(u * 3) * 10; br(x, [[px, py], [px - 14, py + 9]], 2, '#a88e68', 0.45, sd + k, 0.5); }
      }
      if (role === 'pouch' && ex.ember) ex.ember(x, info);
    }
    // the plaster surface over the paint
    x.globalCompositeOperation = 'source-atop';
    x.drawImage(PLASTER_OVER, -OX, -OY);
    if (ex.ash > 0) { x.globalAlpha = ex.ash; x.drawImage(ASH_OVER, -OX, -OY); x.globalAlpha = 1; }
    x.globalCompositeOperation = 'source-over';
    x.setTransform(1, 0, 0, 1, 0, 0);
    const X = o.x != null ? o.x : PEL.ANCHOR.x, Y = o.y != null ? o.y : PEL.ANCHOR.y;
    ctx.drawImage(PCV, X - OX, Y - OY);
    return info;
  }
  let PLASTER_OVER = null, ASH_OVER = null;
  function bakeOverlays() {
    const w = PCV.width, h = PCV.height;
    PLASTER_OVER = C.make(w, h);
    let x = PLASTER_OVER.getContext('2d');
    const R = PEL.rng(5151);
    for (let i = 0; i < 9000; i++) { x.fillStyle = R() < 0.55 ? 'rgba(50,30,14,0.22)' : 'rgba(255,248,232,0.22)'; const s = 0.6 + R() * 1.8; x.fillRect(R() * w, R() * h, s, s); }
    for (let i = 0; i < 160; i++) line(x, crackWalk(R, R() * w, R() * h, R() * TAU, 3 + ((R() * 6) | 0), 5, 1.6), 'rgba(40,22,10,0.3)', 0.6);
    for (let i = 0; i < 4; i++) { const cx = R() * w, cy = R() * h, rr = 40 + R() * 70; const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, 'rgba(232,222,200,0.22)'); g.addColorStop(1, 'rgba(232,222,200,0)'); x.fillStyle = g; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 26; i++) loss(x, R() * w, R() * h, 1.6 + R() * 3.2, 5200 + i);
    // a long crack that runs through the figure (the wall moved, the bird with it)
    drawCrack(x, crackWalk(R, 120, 0, 1.3, 40, 16, 0.8), 1.2, 0.7);
    ASH_OVER = C.make(w, h);
    x = ASH_OVER.getContext('2d');
    for (let i = 0; i < 5000; i++) { x.fillStyle = R() < 0.7 ? 'rgba(120,114,108,0.55)' : 'rgba(60,56,52,0.5)'; const s = 0.8 + R() * 2; x.fillRect(R() * w, R() * h, s, s); }
  }

  // ======================================================== the pose ======
  function pose(t, start) {
    const o = { tAbs: start + t, fish: 'fresh', spokes: 8 };
    o.crank = PEL.crankAt(start + t) + OMEGA * AMP * bumpInt(t);
    const hb = bump(t);
    o.lean = K_(t, [[1.1, 0], [1.3, -0.06], [2.2, -0.05], [2.6, -0.02], [3.5, 0]]) + 0.11 * hb;
    o.headTilt = K_(t, [[1.1, 0], [1.35, -0.12], [2.2, -0.08], [2.6, -0.32], [3.4, -0.28], [3.8, 0.04], [4.75, 0.04], [4.86, 0.14], [5.05, -0.06], [5.8, 0], [6.1, -0.1], [6.9, -0.1], [7.3, 0]]);
    o.neck = K_(t, [[1.1, 0], [1.35, 0.08], [2.3, 0.05], [2.7, 0.4], [3.4, 0.35], [3.8, 0.02], [4.7, 0.02], [4.9, 0.18], [5.6, 0.1], [6.2, 0]]);
    o.look = K_(t, [[0.8, [0, 0]], [1.25, [0.9, 1]], [2.25, [0.9, 1]], [2.55, [0.9, -1]], [3.5, [0.8, -1]], [3.8, [1, 0]], [4.75, [1, 0]], [4.95, [0.2, 1]], [5.8, [0.2, 1]], [6.1, [-0.2, -0.8]], [6.9, [-0.2, -0.8]], [7.3, [0, 0]]]);
    let eye = 'open';
    if (t > 1.22 && t < 1.95) eye = 'wide';
    if (t > 2.45 && t < 3.3) eye = 'wide';
    if (t > 3.3 && t < 3.42) eye = 'closed';
    if (t > 3.8 && t < 4.76) eye = 'angry';
    if (t > 4.8 && t < 5.0) eye = 'closed';
    if (t > 5.0 && t < 5.7) eye = 'wide';
    if (t > 6.05 && t < 7.0) eye = 'happy';
    if (t > 7.6 && t < 8.45) eye = 'angry';
    o.eye = eye;
    o.beakOpen = K_(t, [[4.85, 0], [5.0, 0.34], [5.7, 0.28], [6.0, 0]]);
    const d = t - 4.8;
    o.pouch = 0.6 + (d > 0 ? 0.14 * Math.exp(-d * 5) * Math.sin(d * 30) : 0);
    if (t > 6.95 && t < 7.65) o.hand = K_(t, [[6.95, [114, -224]], [7.12, [106, -254]], [7.22, [101, -236]], [7.34, [108, -252]], [7.44, [101, -236]], [7.65, [114, -224]]]);
    if (t >= 7.2 && t < 8.0) o.bell = 1 - (t - 7.2) / 0.8;
    return o;
  }

  // ====================================================== effects =========
  let PUFF = [], PUFFL = [], FLAKE = [], GLOW = null;
  function shakeAt(t) {
    let a = 0;
    for (const [tq, amp] of [[2.4, 7], [3.0, 3], [3.6, 4], [4.8, 2], [6.6, 2.5]]) if (t > tq) a += amp * Math.exp(-(t - tq) * 3.2);
    return [Math.sin(t * 83) * a, Math.cos(t * 71) * a * 0.6];
  }
  function plume(x, t) {
    // painted eruption column, growing into Pliny's umbrella pine
    if (t < 2.4) return;
    const glow = M.smooth(2.45, 2.9, t);
    const g = x.createRadialGradient(CRATER[0], CRATER[1], 2, CRATER[0], CRATER[1], 60);
    g.addColorStop(0, `rgba(255,170,70,${0.8 * glow})`); g.addColorStop(1, 'rgba(255,90,30,0)');
    x.fillStyle = g; x.fillRect(CRATER[0] - 60, CRATER[1] - 60, 120, 120);
    // lava runs painted down the slopes
    const lava = [[[1858, 326], [1842, 360], [1820, 410], [1800, 470]], [[1866, 326], [1884, 372], [1900, 430], [1926, 500]], [[1852, 330], [1830, 380], [1790, 420]]];
    lava.forEach((pts, i) => {
      const k = M.smooth(3.2 + i * 0.4, 5.2 + i * 0.4, t);
      if (k <= 0) return;
      const sp = G.partial(G.spline(pts, 6), k);
      br(x, sp, 7, '#b8321a', 0.95, 3000 + i, 0.2);
      br(x, sp, 3, '#f5a640', 0.95, 3010 + i, 0.3);
    });
    const N = 120;
    for (let i = 0; i < N; i++) {
      const b = 2.45 + i * 0.05;
      const a = t - b;
      if (a < 0) break;
      const hs = hsh(i, 7), hs2 = hsh(i, 8);
      const rise = 300 * (1 - Math.exp(-a / 1.3));
      const top = M.smooth(0.8, 2.4, a);
      const side = (hs * 2 - 1.3) * top * (40 + 70 * a);
      const px = CRATER[0] + side + Math.sin(a * 1.7 + i) * 8 * (1 + a);
      const py = CRATER[1] - 6 - rise + top * hs2 * 40;
      const s = Math.min(118, 22 + 25 * a) * (0.75 + hs2 * 0.5);
      x.globalAlpha = M.clamp(a * 4, 0, 1) * 0.93;
      const spr = (a > 1.6 || i % 4 === 0 ? PUFFL : PUFF)[i % PUFF.length];
      x.drawImage(spr, px - s, py - s, s * 2, s * 2);
    }
    x.globalAlpha = 1;
    // volcanic lightning (Pliny saw it)
    for (const tl of [5.45, 7.85]) {
      const a = t - tl;
      if (a < 0 || a > 0.14) continue;
      const R = PEL.rng(Math.round(tl * 100));
      const pts = [[CRATER[0] - 40, 120]];
      for (let k = 0; k < 7; k++) pts.push([pts[k][0] + (R() - 0.5) * 50, pts[k][1] + 22]);
      line(x, pts, '#fff4c8', 3, 1 - a / 0.14);
      line(x, pts, '#ffffff', 1.2, 1 - a / 0.14);
    }
  }
  function townsfolk(x, t) {
    const [ox, oy] = BREAD;
    const look = M.smooth(2.4, 2.75, t);
    const up = look * 0.5;
    // the customer points at the mountain
    const pt = M.smooth(2.7, 3.0, t);
    const hand = M.mix2([ox + 94, oy + 118], [ox + 126, oy + 28], pt);
    br(x, [[ox + 82, oy + 66], M.mix2([ox + 92, oy + 96], [ox + 108, oy + 54], pt), hand], 7, '#c9a45a', 1, 3100, 0.15);
    disc(x, hand[0], hand[1], 3.6, P.flesh);
    if (pt > 0.5) br(x, [hand, [hand[0] + 9 * pt, hand[1] - 8 * pt]], 2.4, P.flesh, 1, 3101);
    head(x, ox + 74, oy + 34, 11, 1, up * 1.1, '#2e1a0e', 3102);
    head(x, ox + 132, oy + 112, 9, 1, 0.25 + up, '#5a3212', 3103);
    head(x, ox + 243, oy + 58, 11, look > 0.5 ? 1 : -1, up, '#3a2414', 3104);
    // the seller drops a loaf
    const dl = M.clamp((t - 2.6) / 0.45, 0, 1);
    if (t > 2.6) loaf(x, ox + 170 - dl * 6, oy + 96 + 40 * dl * dl + (dl >= 1 ? 0 : 0), 9, 3105);
  }
  function newCrack(x, t, pts) {
    const k = M.smooth(2.4, 2.8, t);
    if (k <= 0) return;
    drawCrack(x, G.partial(pts, k), 2.2, 0.95);
    // plaster dust shaken from it
    for (let i = 0; i < 10; i++) {
      const a = t - 2.45 - i * 0.05;
      if (a < 0 || a > 1.1) continue;
      const s = pts[Math.min(pts.length - 1, 4 + i * 3)];
      disc(x, s[0] + (hsh(i, 3) - 0.5) * 20, s[1] + 300 * a * a, 2 + hsh(i, 4) * 2.5, P.plaster, 1 - a / 1.1);
    }
  }
  function ashFlakes(ctx, t, dens, front) {
    if (dens <= 0) return;
    for (let i = 0; i < 260; i++) {
      const th = hsh(i, 5);
      if (th > dens) continue;
      const isFront = hsh(i, 9) < 0.28;
      if (isFront !== front) continue;
      const vy = 55 + hsh(i, 2) * 95, vx = -30 - hsh(i, 3) * 55;
      const y = ((hsh(i, 1) * 1200 + vy * t) % 1200) - 60;
      let xx = (hsh(i, 4) * 2300 + vx * t) % 2300;
      if (xx < 0) xx += 2300;
      xx += -190 + Math.sin(t * (1.5 + hsh(i, 6)) + i) * 12;
      const s = (front ? 4 : 3) + hsh(i, 7) * (front ? 8 : 5);
      ctx.globalAlpha = (0.5 + hsh(i, 8) * 0.45) * M.clamp((dens - th) / 0.08, 0, 1);
      ctx.drawImage(FLAKE[i % 3], xx - s / 2, y - s / 2, s, s * (0.7 + 0.3 * Math.sin(t * 3 + i)));
    }
    ctx.globalAlpha = 1;
  }
  function emberRain(ctx, t) {
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 48; k++) {
      const l = 3.35 + k * 0.1 + hsh(k, 1) * 0.08, a = t - l;
      if (a < 0 || a > 3.4) continue;
      const cx = CRATER[0] - wallX(l), cy = CRATER[1];
      const vx = -110 + hsh(k, 2) * 170, vy = -260 - hsh(k, 3) * 170;
      const px = cx + vx * a - 25 * a * a, py = cy - 10 + vy * a + 210 * a * a;
      if (py > 845) continue;
      const fl = 0.7 + 0.3 * Math.sin(t * 30 + k);
      const s = (5 + hsh(k, 4) * 6) * fl;
      ctx.globalAlpha = Math.min(1, (3.4 - a) * 2);
      ctx.drawImage(GLOW, px - s * 2, py - s * 2, s * 4, s * 4);
      const pvx = vx - 50 * a, pvy = vy + 420 * a, pl = Math.hypot(pvx, pvy) || 1;
      line(ctx, [[px, py], [px - (pvx / pl) * 12, py - (pvy / pl) * 12]], '#ff9a3a', 1.6, 0.6 * ctx.globalAlpha);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // ===================================================== the label ========
  function tabula(ctx, cx, cy, sc, alpha) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(-0.03); ctx.scale(sc, sc);
    ctx.globalAlpha = alpha;
    const w = 420, h = 112;
    const ans = (s) => [[s * w / 2, -h * 0.36], [s * (w / 2 + 50), -h * 0.52], [s * (w / 2 + 36), 0], [s * (w / 2 + 50), h * 0.52], [s * w / 2, h * 0.36]];
    ctx.fillStyle = 'rgba(30,12,4,0.35)';
    ctx.fillRect(-w / 2 + 6, -h / 2 + 8, w, h);
    for (const s of [-1, 1]) { C.fill(ctx, ans(s).map(([a, b]) => [a + 6, b + 8]), 'rgba(30,12,4,0.35)'); C.fill(ctx, ans(s), P.redD); br(ctx, [[s * (w / 2 + 6), -h * 0.3], [s * (w / 2 + 34), -h * 0.42]], 3, P.ochreL, 0.8, 7000 + s); }
    field(ctx, -w / 2, -h / 2, w, h, '#ede2c6', 7010, 14, 0.05, 16, 40);
    ctx.strokeStyle = P.redD; ctx.lineWidth = 9; ctx.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);
    ctx.strokeStyle = P.ochre; ctx.lineWidth = 2; ctx.strokeRect(-w / 2 + 13, -h / 2 + 13, w - 26, h - 26);
    T.draw(ctx, '鱼：烟熏风味 +1', 0, -2, { size: 46, weight: 900, color: '#7c2412', align: 'center', base: 'middle', spacing: 2 });
    T.draw(ctx, 'PISCIS · FVMATVS', 0, 36, { size: 15, weight: 700, font: 'serif', color: 'rgba(80,40,20,0.85)', align: 'center', base: 'middle', spacing: 4 });
    ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
    ctx.drawImage(PLASTER_OVER, 40, 60, w, h, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  // ======================================================= scene ==========
  let WALL = null, FLOOR = null, DCV = null, DCX = null, NEWCRACK = null;
  PEL.scene({
    id: 'pompeii',
    year: 79,
    place: '古罗马 · 庞贝壁画',
    placeEn: 'Roman Empire · Pompeii Fresco',
    fresh: 80,
    hudDark: false,
    transitionIn: 'wipe',
    init() {
      WALL = bakeWall();
      FLOOR = bakeFloor();
      DCV = C.make(DGW, DGH);
      DCX = DCV.getContext('2d', { willReadFrequently: true });
      PCV = C.make(860, 640);
      bakeOverlays();
      PUFF = [makePuff(11, true), makePuff(12, true), makePuff(13, true)];
      PUFFL = [makePuff(21, false), makePuff(22, false), makePuff(23, false)];
      FLAKE = [0, 1, 2].map((k) => {
        const c = C.make(12, 12), x = c.getContext('2d'), R = PEL.rng(70 + k);
        const pts = [];
        for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; pts.push([6 + Math.cos(a) * (3 + R() * 3), 6 + Math.sin(a) * (3 + R() * 3)]); }
        C.fill(x, pts, k === 2 ? '#5d5650' : '#8f8780');
        disc(x, 5, 5, 1.2, '#c9c1b5', 0.8);
        return c;
      });
      GLOW = C.make(32, 32);
      {
        const x = GLOW.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
        g.addColorStop(0, 'rgba(255,240,190,1)'); g.addColorStop(0.25, 'rgba(255,150,50,0.9)'); g.addColorStop(1, 'rgba(255,60,10,0)');
        x.fillStyle = g; x.fillRect(0, 0, 32, 32);
      }
      NEWCRACK = crackWalk(PEL.rng(2400), 1610, 40, 1.72, 22, 14, 0.9);
    },
    render(ctx, t) {
      const start = this.start;
      const [sx, sy] = shakeAt(t);
      const fx = floorX(t), wx = wallX(t);
      ctx.save();
      ctx.fillStyle = '#e6dcc4';
      ctx.fillRect(0, 0, W, H);
      ctx.translate(sx, sy);
      // ---- wall
      ctx.drawImage(WALL, wx - 12, 0, W + 24, WALL_H, -12, 0, W + 24, WALL_H);
      ctx.save();
      ctx.translate(-wx, 0);
      newCrack(ctx, t, NEWCRACK);
      townsfolk(ctx, t);
      plume(ctx, t);
      ctx.restore();
      // ---- floor + the dog
      ctx.drawImage(FLOOR, fx - 12, 0, W + 24, FH, -12, FY, W + 24, FH);
      const dox = DOG.x - fx;
      if (dox > -500 && dox < W + 20) drawDogCells(ctx, t, dox, DOG.y, DCX);
      // ash settling on the threshold
      const ashK = M.smooth(3.8, 9.0, t);
      if (ashK > 0) {
        const g = ctx.createLinearGradient(0, 826, 0, 900);
        g.addColorStop(0, `rgba(118,110,102,${0.55 * ashK})`); g.addColorStop(1, 'rgba(118,110,102,0)');
        ctx.fillStyle = g; ctx.fillRect(-12, 826, W + 24, 74);
      }
      // ---- atmosphere: ash haze, heavier behind (left)
      const hz = M.smooth(3.2, 9.0, t);
      if (hz > 0) {
        const g = ctx.createLinearGradient(0, 0, W, 0);
        g.addColorStop(0, `rgba(78,70,64,${0.5 * hz})`); g.addColorStop(0.45, `rgba(84,76,70,${0.3 * hz})`); g.addColorStop(1, `rgba(90,82,76,${0.14 * hz})`);
        ctx.fillStyle = g; ctx.fillRect(-12, -12, W + 24, H + 24);
      }
      // the ash cloud rolling in from behind
      const cb = M.smooth(6.6, 9.6, t);
      if (cb > 0) {
        for (let i = 0; i < 22; i++) {
          const yy = 80 + (i % 11) * 82 + hsh(i, 2) * 30, front = -420 + cb * (430 + hsh(i, 3) * 140) - (i < 11 ? 0 : 140);
          const s = 120 + hsh(i, 4) * 90 + Math.sin(t * 0.8 + i) * 8;
          ctx.globalAlpha = 0.62 * M.clamp(cb * 3, 0, 1);
          ctx.drawImage((i % 3 ? PUFFL : PUFF)[i % 3], front - s + Math.sin(t * 0.9 + i * 2) * 14, yy - s, s * 2, s * 2);
        }
        ctx.globalAlpha = 1;
      }
      const dens = M.smooth(3.4, 8.6, t) * 0.85 + 0.15 * M.smooth(3.4, 4.0, t);
      ashFlakes(ctx, t, dens, false);
      if (t > 3.3) emberRain(ctx, t);
      // ---- painted cast shadow + the fresco pelican
      ctx.globalAlpha = 0.32;
      br(ctx, [[600, 844], [820, 846], [1040, 843]], 16, '#2e1a0c', 1, 9001, 0.45, 0.4);
      ctx.globalAlpha = 1;
      const o = pose(t, start);
      const smoke = M.smooth(4.9, 5.9, t);
      const ash = M.smooth(4.0, 9.0, t) * 0.5;
      const info = frescoPelican(ctx, o, {
        smoke, ash,
        ember: (x, inf) => {
          if (t < 4.8 || t > 7.2) return;
          const pc = inf.pouchCenter, ep = [pc[0] + 4, pc[1] + 16];
          if (t < 5.7) {
            const k = 0.75 + 0.25 * Math.sin(t * 40);
            const g = x.createRadialGradient(ep[0], ep[1], 0, ep[0], ep[1], 16);
            g.addColorStop(0, `rgba(255,236,170,${k})`); g.addColorStop(0.35, `rgba(255,120,30,${0.8 * k})`); g.addColorStop(1, 'rgba(200,40,0,0)');
            x.fillStyle = g; x.fillRect(ep[0] - 16, ep[1] - 16, 32, 32);
          }
          const sc = M.smooth(5.2, 5.6, t) * (1 - M.smooth(6.4, 7.2, t));
          if (sc > 0) { ell(x, ep[0], ep[1], 8, 5, 0.2, '#3a1c0c', 0.75 * sc); ell(x, ep[0] - 1, ep[1] - 1, 4, 2.6, 0.2, '#1a0c04', 0.8 * sc); }
        },
      });
      const toS = (p) => PEL.pelican.toScreen(o, p);
      // the special ember: launched from the crater, lands on the pouch
      if (t > 4.2 && t < 4.82) {
        const u = M.clamp((t - 4.2) / 0.6, 0, 1);
        const p0 = [CRATER[0] - wallX(4.2), CRATER[1]], tg = toS([info.pouchCenter[0] + 4, info.pouchCenter[1] + 16]);
        const p1 = [M.lerp(p0[0], tg[0], 0.4), p0[1] - 210];
        const at = (v) => { const a = (1 - v) * (1 - v), b = 2 * v * (1 - v), c = v * v; return [a * p0[0] + b * p1[0] + c * tg[0], a * p0[1] + b * p1[1] + c * tg[1]]; };
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 9; k >= 0; k--) {
          const v = u - k * 0.022;
          if (v < 0) continue;
          const p = at(E.inQuad(v));
          const s = (k ? 7 - k * 0.5 : 11) * (0.85 + 0.15 * Math.sin(t * 50));
          ctx.globalAlpha = k ? 0.5 - k * 0.04 : 1;
          ctx.drawImage(GLOW, p[0] - s * 2, p[1] - s * 2, s * 4, s * 4);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      // impact sparks + sizzle
      if (t > 4.8 && t < 5.5) {
        const a = t - 4.8, c = toS([info.pouchCenter[0] + 4, info.pouchCenter[1] + 16]);
        ctx.globalCompositeOperation = 'lighter';
        if (a < 0.15) { ctx.globalAlpha = 1 - a / 0.15; ctx.drawImage(GLOW, c[0] - 50, c[1] - 50, 100, 100); }
        for (let k = 0; k < 12; k++) {
          const ang = -Math.PI * (0.1 + 0.8 * hsh(k, 41)), v = 120 + hsh(k, 42) * 160;
          const px = c[0] + Math.cos(ang) * v * a, py = c[1] + Math.sin(ang) * v * a + 380 * a * a;
          ctx.globalAlpha = Math.max(0, 1 - a / 0.7);
          ctx.drawImage(GLOW, px - 5, py - 5, 10, 10);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      // smoke curling out of the beak
      if (t > 4.9 && t < 8.0) {
        for (let i = 0; i < 26; i++) {
          const b = 4.9 + i * 0.1, a = t - b;
          if (a < 0 || a > 1.5) continue;
          const atTip = i % 3 === 0;
          const base = atTip ? toS([info.beakTip[0] - 6, info.beakTip[1] - 2]) : toS([info.headCenter[0] + 70 + (i % 4) * 14, info.headCenter[1] + 22]);
          const px = base[0] + 14 * a + Math.sin(a * 4 + i) * 9 * a, py = base[1] - 60 * a - 8;
          const s = 10 + 30 * a;
          ctx.globalAlpha = 0.85 * Math.sin(Math.PI * Math.min(1, a / 1.5 + 0.12)) * (1 - M.smooth(7.0, 8.0, t));
          ctx.drawImage((a < 0.5 ? PUFF : PUFFL)[i % 3], px - s, py - s, s * 2, s * 2);
        }
        ctx.globalAlpha = 1;
      }
      ashFlakes(ctx, t, dens, true);
      ctx.restore();
      // ---- the tabula ansata
      if (t > 5.95 && t < 8.8) {
        const k = E.outBack(M.inv(5.95, 6.3, t)), fa = 1 - M.smooth(8.3, 8.75, t);
        tabula(ctx, 1015, 286, 0.2 + 0.8 * k, fa * M.clamp((t - 5.95) * 10, 0, 1));
      }
      // warm unifying vignette
      C.vignette(ctx, 0.3, '40,20,8', 0.5);
    },
    cues: [
      { t: 1.2, sfx: 'honk', gain: 0.5 },
      { t: 2.4, sfx: 'wave' },
      { t: 3.0, sfx: 'ooh', gain: 0.4 },
      { t: 4.8, sfx: 'pop' },
      { t: 4.95, sfx: 'scratch', gain: 0.4 },
      { t: 6.0, sfx: 'chime' },
      { t: 7.2, sfx: 'bell' },
      { t: 8.4, sfx: 'whoosh' },
    ],
  });
})();
