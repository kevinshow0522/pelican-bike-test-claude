// ============================================================================
// 1650 · Dutch Golden Age · Still Life — an "ontbijtje" / pronk still life
// (after Heda, Claesz, van Beyeren). Near-black ground, window light from the
// upper left, crumpled damask, pewter, a roemer, a half-peeled lemon, oysters,
// a tipped silver tazza, herring, a snuffed candle and a vanitas hourglass.
// The pelican is painted in the same oil: glazed, lit from the window, with
// impasto highlights; the bike is polished brass and walnut.
// Gag: a trompe-l'oeil fly lands on the fish; the swat knocks the roemer over;
// the hourglass says "迟到 5,600 年"; the pelican flips it to win back time.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const TAU = M.TAU;
  const W = PEL.W, H = PEL.H;
  const AX = PEL.ANCHOR.x, AY = PEL.ANCHOR.y;

  // ------------------------------------------------------------ layout ----
  const SPEED = 110; // px/s the table scrolls at riding speed
  const STOP_A = 2.7, STOP_B = 6.3, RAMP = 0.5; // the bike stops for exactly 3 crank turns
  const EDGE = 852; // front edge of the table (the cloth breaks over it)
  const OX = 140, PW = 2960; // panorama canvas: canvas x = world x + OX
  const WALLK = 0.3, WW = 2240;
  const SSTOP = SPEED * (STOP_A + RAMP / 2); // table scroll while stopped
  const PSTOP = AX + 60; // pelican x while stopped
  const RX = 1300 + SSTOP, RY = 800; // roemer foot centre (world)
  const HX = 1292 + SSTOP, HY = 622; // hourglass waist (world)
  const LBX = 1334 + SSTOP; // right end of the paper label (world)
  const L = [-0.62, -0.78]; // direction toward the window

  function iramp(t, a, w) {
    if (t <= a) return 0;
    const u = (t - a) / w;
    return u >= 1 ? w / 2 + (t - a - w) : w * (u * u * u - (u * u * u * u) / 2);
  }
  const rideT = (t) => t - (iramp(t, STOP_A, RAMP) - iramp(t, STOP_B, RAMP));
  const scrollAt = (t) => SPEED * rideT(t);
  const pelX = (t) => AX + 60 * E.inOutSine(M.inv(2.2, 3.2, t)) * (1 - E.inOutSine(M.inv(6.5, 8.8, t)));

  // ------------------------------------------------------------ helpers ---
  const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mixHex = (a, b, k) => { const p = hexRgb(a), q = hexRgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * M.clamp(k))).join(',')})`; };
  function lg(x, x0, y0, x1, y1, stops) { const g = x.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) g.addColorStop(o, c); return g; }
  function rg(x, cx, cy, r0, r1, stops, fx, fy) { const g = x.createRadialGradient(fx == null ? cx : fx, fy == null ? cy : fy, r0, cx, cy, r1); for (const [o, c] of stops) g.addColorStop(o, c); return g; }
  function ell(x, cx, cy, rx, ry, rot = 0, a0 = 0, a1 = TAU) { x.beginPath(); x.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), rot, a0, a1); }
  function sline(x, pts, col, w, closed = false) { C.path(x, pts, closed); x.strokeStyle = col; x.lineWidth = w; x.stroke(); }
  function brush(x, pts, w, col, seed = 0, taper = 0.3, rough = 0.3) { if (pts.length > 2) C.brush(x, pts, w, col, { taper, seed, rough }); }
  // raised light paint: a shadow lip, the stroke, and a crest catching the window
  function impasto(x, pts, w, col, a = 1, seed = 0) {
    if (pts.length < 3) return;
    x.save();
    x.globalAlpha *= a * 0.3;
    x.translate(0.8, 1.2);
    brush(x, pts, w * 1.1, '#1e1408', seed, 0.35, 0.4);
    x.restore();
    x.save();
    x.globalAlpha *= a;
    brush(x, pts, w, col, seed + 1, 0.3, 0.45);
    x.globalAlpha *= 0.75;
    x.translate(-0.4, -0.6);
    brush(x, pts, w * 0.42, '#fffbef', seed + 2, 0.45, 0.5);
    x.restore();
  }
  // reflection of the leaded window: four panes
  function windowGlint(x, cx, cy, s, a = 0.9, rot = 0, sy = 1) {
    x.save();
    x.translate(cx, cy);
    x.rotate(rot);
    x.scale(1, sy);
    x.globalAlpha *= a;
    x.fillStyle = '#fffaea';
    x.beginPath();
    x.roundRect(-s / 2, -s * 0.65, s, s * 1.3, s * 0.14);
    x.fill();
    x.strokeStyle = 'rgba(46,34,16,0.8)';
    x.lineWidth = Math.max(0.5, s * 0.12);
    x.beginPath();
    x.moveTo(0, -s * 0.65); x.lineTo(0, s * 0.65);
    x.moveTo(-s / 2, -s * 0.06); x.lineTo(s / 2, -s * 0.06);
    x.stroke();
    x.restore();
  }
  function shadowEll(x, cx, cy, rx, ry, a) {
    x.save();
    x.fillStyle = rg(x, cx, cy, 0, rx, [[0, `rgba(14,9,4,${a})`], [0.6, `rgba(14,9,4,${a * 0.6})`], [1, 'rgba(14,9,4,0)']]);
    x.translate(cx, cy);
    x.scale(1, ry / rx);
    x.translate(-cx, -cy);
    x.fillRect(cx - rx, cy - rx, rx * 2, rx * 2);
    x.restore();
  }
  // body of revolution from a profile [[dy, halfWidth], ...]
  function lathePoly(cx, by, prof) {
    const R = prof.map(([dy, hw]) => [cx + hw, by + dy]);
    const Lf = prof.map(([dy, hw]) => [cx - hw, by + dy]).reverse();
    return R.concat(Lf);
  }
  function rings(x, cx, by, list, dark = 'rgba(8,6,3,0.65)', light = 'rgba(245,235,205,0.4)') {
    for (const [dy, hw] of list) {
      ell(x, cx, by + dy, hw, hw * 0.15, 0, 0.05, Math.PI - 0.05);
      x.strokeStyle = dark; x.lineWidth = 1.6; x.stroke();
      ell(x, cx, by + dy - 1.6, hw, hw * 0.15, 0, 0.25, Math.PI * 0.75);
      x.strokeStyle = light; x.lineWidth = 1; x.stroke();
    }
  }
  const PEWTER = [[0, '#2c2b28'], [0.07, '#6f6d66'], [0.14, '#cfccc1'], [0.2, '#8a877f'], [0.32, '#4a4844'], [0.6, '#262522'], [0.85, '#151412'], [0.95, '#2e2c29'], [1, '#4c4a45']];
  const BRASS = [[0, '#3a2608'], [0.08, '#8a6420'], [0.16, '#f6e0a0'], [0.24, '#c49438'], [0.42, '#6a4614'], [0.7, '#2c1c08'], [0.9, '#1a1006'], [1, '#4a3410']];
  const SILVER = [[0, '#1c1c1b'], [0.12, '#8e8d88'], [0.2, '#f6f4ec'], [0.27, '#80807b'], [0.45, '#262624'], [0.62, '#5c5c58'], [0.8, '#cfcdc4'], [0.9, '#5a5a56'], [1, '#2a2a28']];

  // -------------------------------------------------------------- wall ----
  function makeWall() {
    const w = Math.ceil(WW / 4), h = Math.ceil(H / 4);
    const lo = C.make(w, h), lx = lo.getContext('2d');
    const img = lx.createImageData(w, h), d = img.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const n = PEL.fbm(i * 0.03, j * 0.03, 4, 11), n2 = PEL.fbm(i * 0.11 + 9, j * 0.08, 2, 23);
      const v = (0.82 + (n - 0.5) * 0.5 + (n2 - 0.5) * 0.12) * (1 - 0.3 * (j / h));
      const o = (j * w + i) * 4;
      d[o] = 33 * v; d[o + 1] = 29 * v; d[o + 2] = 21 * v; d[o + 3] = 255;
    }
    lx.putImageData(img, 0, 0);
    const c = C.make(WW, H), x = c.getContext('2d');
    x.drawImage(lo, 0, 0, WW, H);
    const r = PEL.rng(77);
    for (let i = 0; i < 300; i++) {
      const px = r() * WW, py = r() * 720, a = -0.7 + r() * 0.6 + (r() < 0.3 ? 1.5 : 0), l = 90 + r() * 240;
      x.globalAlpha = 0.02 + r() * 0.025;
      brush(x, G.quad([px, py], [px + Math.cos(a) * l * 0.5, py + Math.sin(a) * l * 0.5 + (r() - 0.5) * 40], [px + Math.cos(a) * l, py + Math.sin(a) * l], 8), 18 + r() * 40, r() < 0.5 ? '#4c4232' : '#0a0806', i, 0.3, 0.5);
    }
    x.globalAlpha = 1;
    return c;
  }

  // ------------------------------------------------------------- table ----
  // soft lobes of linen bunched up at the back of the table: [x, rise, half-width]
  const LOBES = [[300, 30, 120], [520, 44, 130], [770, 74, 180], [990, 50, 140], [1230, 40, 150], [1490, 26, 140], [1770, 46, 160], [2020, 58, 170], [2290, 32, 150], [2500, 40, 130]];
  const CL0 = 160, CL1 = 2620, H0 = 300, H1 = 2440;
  function backY(wx) {
    let y = 654 + (PEL.noise(wx * 0.012, 3.3, 5) - 0.5) * 10;
    for (const [cx, h, hw] of LOBES) { const u = (wx - cx) / hw; if (Math.abs(u) < 1) y -= h * (1 - u * u) ** 2; }
    return y;
  }
  function hemY(wx) {
    const base = 128 + 20 * Math.sin(wx * 0.011 + 1) + 32 * (PEL.noise(wx * 0.01, 1, 3) - 0.5);
    const k = Math.min(M.smooth(H0, H0 + 150, wx), 1 - M.smooth(H1 - 150, H1, wx));
    return EDGE + base * Math.sqrt(k);
  }
  function paintTable(x) {
    x.fillStyle = lg(x, 0, 640, 0, EDGE, [[0, '#110b06'], [1, '#2a1c10']]);
    x.fillRect(-OX, 630, PW, EDGE - 630);
    // polished walnut reflecting the window
    x.fillStyle = 'rgba(120,90,50,0.12)';
    x.fillRect(-OX, 700, PW, 20);
    x.fillStyle = '#4a3220'; x.fillRect(-OX, EDGE, PW, 3.5);
    x.fillStyle = lg(x, 0, EDGE + 3, 0, EDGE + 34, [[0, '#26180c'], [1, '#150d06']]); x.fillRect(-OX, EDGE + 3, PW, 31);
    x.fillStyle = '#4e3520'; x.fillRect(-OX, EDGE + 34, PW, 2.5);
    x.fillStyle = '#0c0703'; x.fillRect(-OX, EDGE + 36.5, PW, 3);
    x.fillStyle = lg(x, 0, EDGE + 39, 0, H, [[0, '#160e07'], [0.5, '#0c0804'], [1, '#040302']]); x.fillRect(-OX, EDGE + 39, PW, H - EDGE - 39);
    const r = PEL.rng(99);
    for (let i = 0; i < 220; i++) {
      const px = -OX + r() * PW, py = EDGE + 44 + r() * 190, l = 60 + r() * 220;
      x.globalAlpha = 0.05 + r() * 0.07;
      brush(x, G.quad([px, py], [px + l / 2, py + (r() - 0.5) * 6], [px + l, py + (r() - 0.5) * 4], 8), 2 + r() * 3, r() < 0.55 ? '#4a301a' : '#000000', i, 0.4, 0.3);
    }
    x.globalAlpha = 1;
  }
  function makeDamask() {
    const c = C.make(56, 56), x = c.getContext('2d');
    x.strokeStyle = '#fff';
    x.fillStyle = '#fff';
    x.lineWidth = 1.4;
    x.beginPath(); x.moveTo(28, 0); x.lineTo(56, 28); x.lineTo(28, 56); x.lineTo(0, 28); x.closePath(); x.stroke();
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; ell(x, 28 + Math.cos(a) * 7, 28 + Math.sin(a) * 7, 6, 3, a); x.fill(); }
    ell(x, 28, 28, 2.5, 2.5); x.fill();
    for (const [px, py] of [[0, 0], [56, 0], [0, 56], [56, 56]]) { ell(x, px, py, 5, 5); x.stroke(); }
    return c;
  }
  // a soft fold of linen: a broad shadow on the far side, light on the near side,
  // and now and then a crisp crest of lead white along the ridge
  let CRISP = null;
  function fold(x, line, w, r, seed) {
    for (const [k, a] of [[1.0, 0.16], [0.6, 0.2]]) {
      x.save();
      x.globalAlpha = a + r() * 0.06;
      x.translate(w * 0.32 * k, w * 0.26 * k);
      brush(x, line, w * k, '#2c261e', seed + k * 9, 0.45, 0.25);
      x.restore();
    }
    x.save();
    x.globalAlpha = 0.3 + r() * 0.2;
    x.translate(-w * 0.22, -w * 0.18);
    brush(x, line, w * 0.55, '#fbf6e8', seed + 3, 0.45, 0.3);
    x.restore();
    if (r() < 0.4 && CRISP) {
      const k = Math.floor(line.length * 0.3), part = line.slice(k, line.length - k);
      impasto(CRISP, part.map(([a, b]) => [a - w * 0.2, b - w * 0.16]), Math.max(1.8, w * 0.08), '#fcf8ec', 0.42, seed + 7);
    }
  }
  function paintCloth(x0, damask) {
    let x = x0;
    const poly = [];
    for (let wx = CL0; wx <= CL1; wx += 8) poly.push([wx, backY(wx)]);
    poly.push([CL1 + 34, EDGE + 1], [CL0 - 44, EDGE + 1]);
    x.save();
    C.path(x, poly, true);
    x.clip();
    x.fillStyle = lg(x, 0, 560, 0, EDGE, [[0, '#8a8170'], [0.55, '#b5ac96'], [1, '#cbc2ac']]);
    x.fillRect(-OX, 500, PW, 400);
    x.fillStyle = lg(x, -OX, 0, PW, 0, [[0, 'rgba(255,248,230,0.12)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(20,14,8,0.28)']]);
    x.fillRect(-OX, 500, PW, 400);
    // tonal masses: each lobe lit on its window side, its far side in shadow
    for (const [cx, h, hw] of LOBES) {
      const py = backY(cx);
      x.fillStyle = rg(x, cx - hw * 0.3, py + 30, 0, hw * 1.2, [[0, `rgba(252,247,232,${0.3 + h / 160})`], [0.55, 'rgba(232,224,204,0.12)'], [1, 'rgba(232,224,204,0)']]);
      x.fillRect(cx - hw * 1.6, py - 60, hw * 3.2, 340);
      x.fillStyle = rg(x, cx + hw * 0.55, py + 70, 0, hw * 0.8, [[0, `rgba(40,32,22,${0.2 + h / 200})`], [1, 'rgba(40,32,22,0)']]);
      x.fillRect(cx - hw, py, hw * 2.6, 300);
    }
    // large soft mottling of the linen
    const mo = C.make(Math.ceil(PW / 16), 30), mx = mo.getContext('2d'), mi = mx.createImageData(mo.width, 30);
    for (let j = 0; j < 30; j++) for (let i = 0; i < mo.width; i++) { const v = PEL.fbm(i * 0.12, j * 0.25, 3, 41); const o = (j * mo.width + i) * 4; mi.data[o] = mi.data[o + 1] = mi.data[o + 2] = 30; mi.data[o + 3] = Math.max(0, (v - 0.45) * 300); }
    mx.putImageData(mi, 0, 0);
    x.globalAlpha = 0.5;
    x.drawImage(mo, -OX, 560, PW, 300);
    x.globalAlpha = 1;
    const r = PEL.rng(4242);
    const FL = C.make(PW, H), fx = FL.getContext('2d');
    fx.translate(OX, 0);
    CRISP = x;
    const xc = x;
    x = fx;
    for (const [cx, h, hw] of LOBES) {
      const n = 3 + Math.round(h / 14);
      for (let i = 0; i < n; i++) {
        const x0 = cx + (r() - 0.5) * hw * 0.9, y0 = backY(x0) + 8 + r() * 10;
        const sw = (r() - 0.35) * 160, y3 = 770 + r() * 76;
        const line = G.cubic([x0, y0], [x0 + sw * 0.1, y0 + 40], [x0 + sw * 0.7, y3 - 50], [x0 + sw, y3], 16);
        fold(x, line, 18 + r() * 26, r, i + cx);
      }
      // ridges bunched along the crown of the lobe
      for (let i = 0; i < 2 + Math.round(h / 25); i++) {
        const x0 = cx - hw * 0.6 + r() * hw * 0.9, y0 = backY(x0) + 14 + r() * 26, l = 60 + r() * 110;
        fold(x, G.quad([x0, y0], [x0 + l * 0.5, y0 - 10 + r() * 20], [x0 + l, backY(x0 + l) + 16 + r() * 20], 12), 12 + r() * 14, r, 300 + i + cx);
      }
    }
    for (let i = 0; i < 34; i++) {
      const x0 = CL0 + r() * (CL1 - CL0), y0 = 760 + r() * 50, len = 40 + r() * 60, a = Math.PI / 2 + (r() - 0.5) * 0.9;
      fold(x, G.quad([x0, y0], [x0 + Math.cos(a) * len * 0.5 + (r() - 0.5) * 24, y0 + Math.sin(a) * len * 0.5], [x0 + Math.cos(a) * len, Math.min(EDGE - 3, y0 + Math.sin(a) * len)], 10), 10 + r() * 12, r, 500 + i);
    }
    x = xc;
    CRISP = null;
    x.save();
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.filter = 'blur(6px)';
    x.drawImage(FL, 0, 0);
    x.filter = 'none';
    x.restore();
    // ironed creases (the cloth came out of the linen press)
    x.lineCap = 'round';
    for (let k = 0; k < 11; k++) {
      const bx = CL0 + 120 + k * 236;
      const pts = [];
      for (let j = 0; j <= 14; j++) {
        const u = j / 14, y = M.lerp(backY(bx) + 16, EDGE - 2, u);
        pts.push([bx + (bx - 1300) * (y - 650) * 0.0006 + (PEL.noise(bx * 0.1, y * 0.03, 8) - 0.5) * 10, y]);
      }
      sline(x, pts.map(([a, b]) => [a + 1.6, b]), 'rgba(50,42,30,0.22)', 1.6);
      sline(x, pts, 'rgba(255,250,236,0.38)', 1.3);
    }
    for (const cy of [742, 800]) {
      const pts = [];
      for (let wx = CL0; wx <= CL1; wx += 20) pts.push([wx, cy + (PEL.noise(wx * 0.01, cy, 4) - 0.5) * 16]);
      sline(x, pts.map(([a, b]) => [a, b + 1.5]), 'rgba(50,42,30,0.2)', 1.5);
      sline(x, pts, 'rgba(255,250,236,0.3)', 1.2);
    }
    // damask figure woven into the linen, in perspective
    const pat = x.createPattern(damask, 'repeat');
    pat.setTransform(new DOMMatrix([1, 0, 0, 0.42, 0, 0]));
    x.globalAlpha = 0.07;
    x.fillStyle = pat;
    x.fillRect(-OX, 520, PW, 400);
    x.globalAlpha = 1;
    x.restore();
    // the cloth breaks over the table edge and catches the window
    const ep = [];
    for (let wx = H0 + 30; wx <= H1 - 30; wx += 10) ep.push([wx, EDGE - 1 + (PEL.noise(wx * 0.02, 5, 2) - 0.5) * 3]);
    for (let i = 0; i < ep.length - 8; i += 7) impasto(x, ep.slice(i, i + 9), 3.2, '#f3ecdb', 0.45 * (1 - i / ep.length * 0.6), 900 + i);
  }
  function paintHanging(x, damask) {
    const poly = [[H0, EDGE]];
    for (let wx = H0; wx <= H1; wx += 6) poly.push([wx, hemY(wx)]);
    poly.push([H1, EDGE]);
    // the cloth's shadow on the apron
    x.save();
    x.fillStyle = 'rgba(0,0,0,0.55)';
    C.path(x, poly.map(([a, b]) => [a + 10, b + 14]), true);
    x.fill();
    x.restore();
    x.save();
    C.path(x, poly, true);
    x.clip();
    for (let wx = H0; wx < H1; wx += 3) {
      const hy = hemY(wx);
      const b = M.clamp(0.55 + 0.3 * Math.sin(wx * 0.03 + 4 * PEL.noise(wx * 0.004, 2, 9)) + 0.1 * Math.sin(wx * 0.083 + 1.3) + 0.08 * (PEL.noise(wx * 0.05, 4, 2) - 0.5));
      const light = 1 - 0.4 * M.inv(0, 2600, wx);
      x.fillStyle = lg(x, 0, EDGE, 0, hy + 2, [[0, mixHex('#7a7262', '#ece4d0', (0.6 + 0.4 * b) * light)], [0.5, mixHex('#4e463a', '#d9d0bb', b * light)], [1, mixHex('#221e18', '#b0a792', b * light * 0.85)]]);
      x.fillRect(wx, EDGE - 1, 3.6, hy - EDGE + 3);
    }
    // creases
    for (let k = 0; k < 8; k++) {
      const cx = H0 + 190 + k * 290;
      const pts = [];
      for (let y = EDGE + 3; y < hemY(cx) - 4; y += 8) pts.push([cx + (PEL.noise(y * 0.03, k, 3) - 0.5) * 5, y]);
      if (pts.length > 2) { sline(x, pts.map(([a, b]) => [a + 2, b]), 'rgba(30,24,16,0.35)', 2); sline(x, pts, 'rgba(255,250,235,0.45)', 1.3); }
    }
    const hp = [];
    for (let wx = H0; wx <= H1; wx += 12) hp.push([wx, EDGE + 54 + (PEL.noise(wx * 0.01, 7, 3) - 0.5) * 10]);
    sline(x, hp.map(([a, b]) => [a, b + 2]), 'rgba(30,24,16,0.28)', 2);
    sline(x, hp, 'rgba(255,250,235,0.3)', 1.2);
    const pat = x.createPattern(damask, 'repeat');
    x.globalAlpha = 0.06;
    x.fillStyle = pat;
    x.fillRect(H0, EDGE, H1 - H0, 200);
    x.globalAlpha = 1;
    // hem: doubled linen
    sline(x, poly.slice(1, -1).map(([a, b]) => [a, b - 7]), 'rgba(255,248,230,0.22)', 1.5);
    sline(x, poly.slice(1, -1).map(([a, b]) => [a, b - 2]), 'rgba(20,16,10,0.5)', 3);
    x.restore();
  }

  // ----------------------------------------------------------- objects ----
  function pewterPlate(x, cx, cy, rx, ry) {
    shadowEll(x, cx + rx * 0.2, cy + ry * 0.45, rx * 1.12, ry * 1.2, 0.55);
    ell(x, cx, cy + 5, rx, ry); x.fillStyle = '#211f1c'; x.fill();
    ell(x, cx, cy, rx, ry);
    x.fillStyle = lg(x, cx - rx, cy - ry, cx + rx * 0.6, cy + ry, [[0, '#a19e94'], [0.3, '#76736b'], [0.62, '#3a3935'], [1, '#5c5a54']]);
    x.fill();
    ell(x, cx + rx * 0.02, cy + ry * 0.05, rx * 0.7, ry * 0.64);
    x.fillStyle = lg(x, cx - rx * 0.7, cy, cx + rx * 0.7, cy, [[0, '#42413c'], [0.35, '#7a7870'], [0.55, '#9a978d'], [1, '#34332f']]);
    x.fill();
    ell(x, cx + rx * 0.02, cy + ry * 0.05, rx * 0.7, ry * 0.64, 0, Math.PI * 1.05, Math.PI * 1.95);
    x.strokeStyle = 'rgba(20,18,15,0.6)'; x.lineWidth = 2; x.stroke();
    ell(x, cx + rx * 0.02, cy + ry * 0.05, rx * 0.7, ry * 0.64, 0, 0.15, Math.PI * 0.85);
    x.strokeStyle = 'rgba(220,216,204,0.45)'; x.lineWidth = 1.5; x.stroke();
    ell(x, cx, cy, rx - 1, ry - 1, 0, 0.1, Math.PI - 0.1);
    x.strokeStyle = 'rgba(230,226,214,0.55)'; x.lineWidth = 1.4; x.stroke();
    const arc = G.ellipse(cx, cy, rx * 0.86, ry * 0.84, 0, 12, Math.PI * 1.1, Math.PI * 1.42);
    impasto(x, arc, 4, '#e8e5da', 0.75, (cx | 0) % 97);
    windowGlint(x, cx - rx * 0.55, cy - ry * 0.62, 9, 0.75, -0.3, 0.6);
  }
  function paintFlagon(x, cx, by) {
    shadowEll(x, cx + 110, by - 2, 150, 22, 0.55);
    const handle = G.cubic([cx + 46, by - 284], [cx + 150, by - 300], [cx + 152, by - 120], [cx + 60, by - 84], 24);
    C.path(x, G.tube(handle, (u) => 22 - 8 * Math.sin(u * Math.PI)), true);
    x.fillStyle = lg(x, cx + 60, by - 300, cx + 160, by - 100, [[0, '#55534d'], [0.4, '#2a2926'], [1, '#121110']]);
    x.fill();
    impasto(x, handle.slice(3, 14).map(([a, b]) => [a + 2, b - 7]), 3, '#bdbab0', 0.6, 11);
    const prof = [[0, 76], [-6, 80], [-16, 74], [-24, 70], [-90, 70], [-200, 64], [-268, 56], [-292, 52], [-300, 57], [-308, 55]];
    C.path(x, lathePoly(cx, by, prof), true);
    x.fillStyle = lg(x, cx - 80, 0, cx + 80, 0, PEWTER);
    x.fill();
    x.fillStyle = lg(x, 0, by - 300, 0, by, [[0, 'rgba(0,0,0,0)'], [0.7, 'rgba(0,0,0,0.15)'], [1, 'rgba(200,192,172,0.18)']]);
    x.fill();
    rings(x, cx, by, [[-6, 80], [-16, 74], [-24, 70], [-292, 52], [-300, 57]]);
    const lid = lathePoly(cx, by - 308, [[0, 56], [-8, 52], [-22, 40], [-34, 24], [-40, 10], [-42, 0]]);
    C.path(x, lid, true);
    x.fillStyle = lg(x, cx - 56, 0, cx + 56, 0, PEWTER);
    x.fill();
    rings(x, cx, by - 308, [[-8, 52], [-22, 40]]);
    ell(x, cx + 44, by - 352, 9, 12); x.fillStyle = '#3a3935'; x.fill();
    ell(x, cx + 58, by - 348, 8, 11); x.fillStyle = '#2a2926'; x.fill();
    impasto(x, G.quad([cx - 57, by - 262], [cx - 61, by - 160], [cx - 61, by - 40], 12), 5, '#e6e2d4', 0.8, 3);
    impasto(x, G.quad([cx - 44, by - 336], [cx - 30, by - 345], [cx - 14, by - 348], 8), 3, '#e6e2d4', 0.6, 5);
    windowGlint(x, cx - 48, by - 226, 15, 0.85);
    windowGlint(x, cx - 44, by - 322, 7, 0.6);
  }
  function paintCandle(x, cx, by) {
    shadowEll(x, cx + 80, by - 2, 120, 20, 0.5);
    const prof = [[0, 74], [-6, 74], [-12, 66], [-22, 60], [-34, 40], [-44, 22], [-52, 14], [-62, 19], [-72, 14], [-80, 10], [-150, 10], [-160, 18], [-170, 10], [-214, 12], [-220, 8], [-224, 56], [-234, 57], [-238, 22], [-262, 20], [-266, 23]];
    C.path(x, lathePoly(cx, by, prof), true);
    x.fillStyle = lg(x, cx - 74, 0, cx + 74, 0, BRASS);
    x.fill();
    rings(x, cx, by, [[-6, 74], [-12, 66], [-22, 60], [-62, 19], [-160, 18], [-224, 56], [-234, 57], [-262, 20]], 'rgba(20,10,2,0.7)', 'rgba(255,236,170,0.45)');
    // the wax candle, snuffed
    const top = by - 372;
    x.fillStyle = lg(x, cx - 17, 0, cx + 17, 0, [[0, '#8a8068'], [0.2, '#f4ebd2'], [0.45, '#d8ceb2'], [0.8, '#6a604c'], [1, '#3e3628']]);
    x.beginPath();
    x.moveTo(cx - 17, by - 264); x.lineTo(cx - 17, top + 6); x.quadraticCurveTo(cx - 8, top - 2, cx, top + 4); x.quadraticCurveTo(cx + 9, top - 4, cx + 17, top + 2); x.lineTo(cx + 17, by - 264);
    x.closePath();
    x.fill();
    ell(x, cx, top + 4, 15, 4); x.fillStyle = '#c8bea2'; x.fill();
    brush(x, G.quad([cx - 15, top + 6], [cx - 19, top + 40], [cx - 16, top + 70], 8), 6, '#efe6cc', 3, 0.2, 0.3);
    sline(x, G.quad([cx + 1, top + 4], [cx + 3, top - 6], [cx - 3, top - 13], 6), '#0d0a08', 2.4);
    impasto(x, G.quad([cx - 12, top + 14], [cx - 13, top + 50], [cx - 12, top + 96], 10), 3, '#fffaf0', 0.7, 17);
    impasto(x, G.quad([cx - 50, by - 230], [cx - 30, by - 236], [cx - 8, by - 237], 8), 3, '#ffe9b0', 0.8, 18);
    windowGlint(x, cx - 40, by - 26, 9, 0.8, 0, 0.7);
    windowGlint(x, cx - 11, by - 160, 6, 0.7);
  }
  function paintTazza(x, cx, cy) {
    shadowEll(x, cx + 70, cy + 88, 220, 30, 0.6);
    x.save();
    x.translate(cx, cy);
    x.rotate(-0.08);
    // inside of the bowl, glimpsed through the rim
    ell(x, -82, 0, 30, 96, 0.1); x.fillStyle = lg(x, -110, 0, -50, 0, [[0, '#8a8984'], [0.5, '#1c1c1b'], [1, '#4a4a47']]); x.fill();
    // underside dome of the bowl
    const dome = G.ellipse(-82, 0, 116, 96, 0.1, 40, -Math.PI / 2, Math.PI / 2);
    C.path(x, dome, true);
    x.fillStyle = lg(x, -82, -96, 30, 90, SILVER);
    x.fill();
    x.strokeStyle = 'rgba(20,20,18,0.5)'; x.lineWidth = 1.2;
    for (let k = 1; k < 5; k++) { ell(x, -82 + k * 4, 0, 116 - k * 22, 96 - k * 15, 0.1, -Math.PI / 2, Math.PI / 2); x.stroke(); }
    impasto(x, G.ellipse(-82, 0, 96, 82, 0.1, 10, -1.35, -0.55), 4, '#fbfaf3', 0.8, 31);
    // rim
    ell(x, -82, 0, 30, 96, 0.1, -Math.PI / 2, Math.PI / 2); x.strokeStyle = '#e8e6de'; x.lineWidth = 2.4; x.stroke();
    // stem with knop
    const stem = [[30, -8], [60, -11], [74, -18], [90, -12], [120, -9], [120, 15], [90, 18], [74, 24], [60, 17], [30, 14]];
    C.path(x, stem, true);
    x.fillStyle = lg(x, 0, -20, 0, 24, [[0, '#f0eee6'], [0.25, '#8a8984'], [0.6, '#232322'], [1, '#6a6a66']]);
    x.fill();
    // foot
    ell(x, 130, 4, 30, 72, 0.08); x.fillStyle = lg(x, 100, -72, 160, 72, [[0, '#d8d6ce'], [0.3, '#5a5a56'], [0.7, '#1c1c1b'], [1, '#76756f']]); x.fill();
    ell(x, 134, 4, 20, 58, 0.08); x.fillStyle = lg(x, 114, -60, 150, 60, [[0, '#2a2a28'], [0.6, '#9a9992'], [1, '#3a3a37']]); x.fill();
    ell(x, 130, 4, 30, 72, 0.08); x.strokeStyle = 'rgba(250,248,240,0.7)'; x.lineWidth = 1.6; x.stroke();
    windowGlint(x, -120, -54, 16, 0.9, -0.35);
    windowGlint(x, 118, -40, 8, 0.75, 0.1);
    x.restore();
  }
  function glassBody(x, poly, tint = 'rgba(200,210,190,0.07)', edge = 'rgba(225,232,215,0.45)') {
    C.path(x, poly, true);
    x.fillStyle = tint; x.fill();
    x.strokeStyle = edge; x.lineWidth = 1.6; x.stroke();
  }
  function paintFlute(x, cx, by) {
    shadowEll(x, cx + 70, by - 2, 90, 14, 0.45);
    const prof = [[0, 44], [-4, 40], [-8, 9], [-20, 7], [-26, 13], [-32, 7], [-46, 6]];
    for (let i = 1; i <= 10; i++) { const u = i / 10; prof.push([-46 - u * 300, 6 + 28 * Math.pow(u, 0.8)]); }
    const poly = lathePoly(cx, by, prof);
    // pale wine inside the cone
    const wine = lathePoly(cx, by, prof.filter(([dy]) => dy < -56 && dy > -236).map(([dy, hw]) => [dy, hw - 2.5]));
    C.path(x, wine, true);
    x.fillStyle = lg(x, cx - 30, 0, cx + 30, 0, [[0, 'rgba(240,206,120,0.55)'], [0.5, 'rgba(200,150,60,0.5)'], [1, 'rgba(110,70,20,0.6)']]);
    x.fill();
    ell(x, cx, by - 236, 20, 3.5); x.fillStyle = 'rgba(255,236,170,0.6)'; x.fill();
    glassBody(x, poly);
    ell(x, cx, by - 346, 34, 5); x.strokeStyle = 'rgba(235,240,225,0.6)'; x.lineWidth = 1.4; x.stroke();
    ell(x, cx, by - 2, 42, 7, 0, 0, Math.PI); x.stroke();
    impasto(x, G.quad([cx - 24, by - 320], [cx - 18, by - 200], [cx - 9, by - 70], 12), 3, '#fffdf2', 0.8, 41);
    impasto(x, G.quad([cx + 26, by - 300], [cx + 20, by - 220], [cx + 14, by - 150], 8), 1.6, '#e8eadc', 0.45, 42);
    windowGlint(x, cx - 14, by - 290, 9, 0.85, 0.05);
    x.strokeStyle = 'rgba(240,240,230,0.5)'; x.lineWidth = 1;
    ell(x, cx, by - 26, 13, 4); x.stroke();
  }
  function paintBread(x, cx, cy) {
    const r = PEL.rng(5);
    const loaf = [];
    for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; const k = 1 + (PEL.noise(Math.cos(a) * 2 + 3, Math.sin(a) * 2, 7) - 0.5) * 0.16; loaf.push([cx - 26 + Math.cos(a) * 80 * k, cy - 30 + Math.sin(a) * 48 * k - (Math.sin(a) < 0 ? 6 : 0)]); }
    shadowEll(x, cx + 10, cy + 12, 110, 22, 0.6);
    C.path(x, loaf, true);
    x.fillStyle = rg(x, cx - 60, cy - 66, 4, 140, [[0, '#f6cf84'], [0.3, '#c98a3a'], [0.65, '#7a4216'], [1, '#2a1206']]);
    x.fill();
    x.save();
    C.path(x, loaf, true);
    x.clip();
    for (let i = 0; i < 70; i++) { const px = cx - 100 + r() * 160, py = cy - 80 + r() * 90; x.globalAlpha = 0.25; x.fillStyle = r() < 0.5 ? '#3a1a06' : '#f2c27a'; ell(x, px, py, 1 + r() * 2.4, 0.8 + r() * 1.5, r() * 3); x.fill(); }
    x.globalAlpha = 1;
    x.restore();
    // the scored cross of the roll, cracked open to the crumb
    for (const [a, b, c] of [[[cx - 70, cy - 44], [cx - 30, cy - 62], [cx + 12, cy - 54]], [[cx - 40, cy - 74], [cx - 34, cy - 46], [cx - 22, cy - 14]]]) {
      brush(x, G.quad(a, b, c, 10), 9, '#3a1a08', 3, 0.3, 0.4);
      brush(x, G.quad([a[0] + 1, a[1] - 2], [b[0] + 1, b[1] - 2], [c[0] + 1, c[1] - 2], 10), 4, '#e9d6a8', 4, 0.3, 0.5);
    }
    impasto(x, G.quad([cx - 92, cy - 44], [cx - 80, cy - 70], [cx - 50, cy - 80], 10), 4, '#ffe2a6', 0.8, 51);
    // broken-off piece with its crumb face
    const piece = G.spline([[cx + 40, cy - 30], [cx + 78, cy - 46], [cx + 112, cy - 30], [cx + 108, cy + 2], [cx + 70, cy + 10], [cx + 42, cy - 4]], 5, true);
    C.path(x, piece, true);
    x.fillStyle = rg(x, cx + 70, cy - 30, 2, 50, [[0, '#d09048'], [1, '#5a2c0c']]);
    x.fill();
    const face = G.ellipse(cx + 66, cy - 20, 24, 20, -0.4, 22);
    C.path(x, face, true);
    x.fillStyle = rg(x, cx + 60, cy - 28, 2, 30, [[0, '#f6ead0'], [0.6, '#d9c49a'], [1, '#9a7a4a']]);
    x.fill();
    for (let i = 0; i < 18; i++) { ell(x, cx + 52 + r() * 28, cy - 34 + r() * 26, 1 + r() * 2, 0.8 + r() * 1.4); x.fillStyle = 'rgba(110,80,40,0.55)'; x.fill(); }
    for (let i = 0; i < 26; i++) { const px = cx - 130 + r() * 260, py = cy + 8 + r() * 34; ell(x, px, py, 1.5 + r() * 3, 1 + r() * 2, r() * 3); x.fillStyle = r() < 0.5 ? '#b07a3a' : '#e8d2a0'; x.fill(); }
  }
  function paintKnife(x) {
    // blade on the plate, ebony handle overhanging the edge toward us
    const a = [622, 782], b = [522, 846], c = [458, 884];
    shadowEll(x, 500, 930, 50, 10, 0.5);
    C.path(x, G.tube([a, b], (u) => 6 + 10 * u), true);
    x.fillStyle = lg(x, a[0] - 10, 0, a[0] + 10, 0, [[0, '#e8e8e2'], [0.4, '#8a8c88'], [1, '#2a2b2a']]);
    x.fill();
    sline(x, [[a[0] - 3, a[1] + 2], [b[0] - 7, b[1] - 3]], 'rgba(255,255,250,0.8)', 1.4);
    C.path(x, G.tube([[b[0] + 2, b[1] - 3], [b[0] - 4, b[1] + 6]], 20), true);
    x.fillStyle = '#c8a050'; x.fill();
    C.path(x, G.tube([b, c], (u) => 20 - 3 * u), true);
    x.fillStyle = lg(x, c[0] - 12, 0, c[0] + 12, 0, [[0, '#5a4a3a'], [0.3, '#1a120c'], [1, '#080504']]);
    x.fill();
    impasto(x, G.quad([b[0] - 8, b[1] + 8], [b[0] - 22, b[1] + 38], [c[0] - 10, c[1] - 6], 8), 2.4, '#d8c8b0', 0.7, 61);
    ell(x, c[0] + 1, c[1] + 1, 9, 5, 2.1); x.fillStyle = '#d0c8b4'; x.fill();
  }
  function oyster(x, cx, cy, s, rot, open, seed) {
    const pts = [];
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU;
      const rr = s * (1 + 0.3 * Math.cos(a) + 0.32 * (PEL.noise(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6, seed) - 0.5));
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr * 0.52;
      pts.push([cx + px * Math.cos(rot) - py * Math.sin(rot), cy + px * Math.sin(rot) + py * Math.cos(rot)]);
    }
    const sc = (k, dx = 0, dy = 0) => pts.map(([a, b]) => [cx + (a - cx) * k + dx, cy + (b - cy) * k + dy]);
    C.path(x, sc(1.04, 4, 6), true); x.fillStyle = 'rgba(10,8,5,0.45)'; x.fill();
    C.path(x, pts, true);
    x.fillStyle = rg(x, cx - s * 0.5, cy - s * 0.4, 2, s * 1.6, [[0, '#8a8070'], [0.5, '#4a4236'], [1, '#1a1610']]);
    x.fill();
    for (let k = 0; k < 3; k++) sline(x, sc(0.95 - k * 0.05, -1, -1), `rgba(${170 - k * 20},${160 - k * 20},${140 - k * 20},0.35)`, 1.2, true);
    if (open) {
      const inner = sc(0.8, -1, -1);
      C.path(x, inner, true);
      x.fillStyle = rg(x, cx - s * 0.3, cy - s * 0.25, 1, s * 1.2, [[0, '#f6f3ea'], [0.4, '#c6c8c2'], [0.8, '#7c807c'], [1, '#4a4c48']]);
      x.fill();
      const flesh = sc(0.6, 1, 0);
      C.path(x, flesh, true);
      x.fillStyle = rg(x, cx - s * 0.2, cy - s * 0.15, 1, s, [[0, '#e6dac4'], [0.5, '#b8a68a'], [1, '#7a6a54']]);
      x.fill();
      const fr = G.resample(sc(0.6, 1, 0), 3).map(([a, b], i) => [a + Math.sin(i * 1.7) * 1.2, b + Math.cos(i * 1.3) * 1.2]);
      sline(x, fr, 'rgba(58,46,36,0.85)', 1.6, true);
      impasto(x, G.quad([cx - s * 0.42, cy - s * 0.08], [cx - s * 0.2, cy - s * 0.2], [cx + s * 0.1, cy - s * 0.18], 8), Math.max(2, s * 0.08), '#ffffff', 0.85, seed);
      ell(x, cx + s * 0.18, cy + s * 0.02, 2, 1.4); x.fillStyle = '#fff'; x.fill();
    } else {
      for (let k = 0; k < 4; k++) sline(x, sc(0.75 - k * 0.15, -2, -2), 'rgba(160,150,128,0.3)', 1.4, true);
    }
  }
  function paintLemon(x, cx, cy) {
    shadowEll(x, cx + 34, cy + 30, 96, 18, 0.6);
    // the spiral peel: strip lying on the cloth, then hanging over the edge
    const strip = G.cubic([cx - 34, cy + 30], [cx + 10, cy + 54], [cx + 48, cy + 48], [cx + 62, EDGE + 2], 14);
    brush(x, strip.map(([a, b]) => [a + 4, b + 6]), 26, 'rgba(10,6,2,0.5)', 1, 0.15, 0.2);
    brush(x, strip, 24, '#dca628', 2, 0.1, 0.2);
    brush(x, strip.map(([a, b]) => [a - 2, b - 3]), 10, '#f6d861', 3, 0.3, 0.3);
    const hx = cx + 62;
    const seg = [];
    for (let i = 0; i <= 90; i++) {
      const u = i / 90, ph = u * TAU * 2.6 + 0.4, rr = 20 * (1 - 0.35 * u);
      seg.push({ x: hx + Math.sin(ph) * rr + u * 10, y: EDGE + 2 + u * 160, f: Math.cos(ph), s: Math.sin(ph), w: 22 * (1 - 0.3 * u) });
    }
    for (const pass of [0, 1]) {
      for (let i = 0; i < seg.length - 1; i++) {
        const a = seg[i], b = seg[i + 1];
        if ((a.f > 0) !== (pass === 1)) continue;
        const front = a.f > 0;
        const lit = M.clamp(0.55 - a.s * 0.45);
        const col = front ? mixHex('#6a4206', '#f8d653', lit) : mixHex('#5a5440', '#efe4bd', lit * 0.8);
        x.fillStyle = col;
        x.beginPath();
        x.moveTo(a.x, a.y - a.w / 2); x.lineTo(b.x, b.y - b.w / 2); x.lineTo(b.x, b.y + b.w / 2); x.lineTo(a.x, a.y + a.w / 2);
        x.closePath();
        x.fill();
        x.strokeStyle = col; x.lineWidth = 0.8; x.stroke();
      }
    }
    for (let i = 4; i < seg.length - 4; i += 9) if (seg[i].f > 0.5) impasto(x, [[seg[i].x - 3, seg[i].y - 6], [seg[i].x - 2, seg[i].y - 1], [seg[i].x - 1, seg[i].y + 4], [seg[i].x, seg[i].y + 8]], 2.4, '#fff4b8', 0.8, i);
    // the lemon itself
    const body = G.spline([[cx - 64, cy + 4], [cx - 50, cy - 34], [cx - 4, cy - 48], [cx + 46, cy - 36], [cx + 72, cy - 12], [cx + 86, cy - 8], [cx + 74, cy + 6], [cx + 50, cy + 34], [cx, cy + 46], [cx - 46, cy + 34]], 6, true);
    C.path(x, body, true);
    x.fillStyle = rg(x, cx - 26, cy - 26, 3, 120, [[0, '#fff5a8'], [0.25, '#f6d43c'], [0.6, '#c88a12'], [1, '#3a2204']]);
    x.fill();
    x.save();
    C.path(x, body, true);
    x.clip();
    const r = PEL.rng(71);
    for (let i = 0; i < 260; i++) { const px = cx - 70 + r() * 160, py = cy - 50 + r() * 100; ell(x, px, py, 0.9 + r(), 0.8 + r() * 0.8); x.fillStyle = r() < 0.5 ? 'rgba(120,70,0,0.35)' : 'rgba(255,248,180,0.35)'; x.fill(); }
    // the pared part: white pith and translucent flesh
    const pare = G.spline([[cx - 70, cy - 10], [cx - 30, cy - 6], [cx + 6, cy + 14], [cx + 30, cy + 50], [cx - 70, cy + 60]], 5, true);
    C.path(x, pare, true);
    x.fillStyle = rg(x, cx - 40, cy + 10, 2, 70, [[0, '#fbf6dc'], [0.6, '#e8dca8'], [1, '#9a8a4a']]);
    x.fill();
    const flesh = G.spline([[cx - 52, cy + 10], [cx - 22, cy + 12], [cx, cy + 30], [cx - 30, cy + 40], [cx - 54, cy + 30]], 5, true);
    C.path(x, flesh, true);
    x.fillStyle = rg(x, cx - 34, cy + 20, 1, 34, [[0, 'rgba(255,240,150,0.95)'], [0.6, 'rgba(232,196,60,0.9)'], [1, 'rgba(170,120,20,0.9)']]);
    x.fill();
    for (let k = 0; k < 6; k++) sline(x, [[cx - 30, cy + 26], [cx - 30 + Math.cos(k * 1.05 + 0.3) * 24, cy + 26 + Math.sin(k * 1.05 + 0.3) * 14]], 'rgba(255,252,220,0.7)', 1.1);
    x.restore();
    impasto(x, G.quad([cx - 40, cy - 30], [cx - 18, cy - 42], [cx + 14, cy - 42], 10), 5, '#fffbd0', 0.85, 77);
    windowGlint(x, cx - 30, cy - 30, 9, 0.8, -0.2, 0.8);
    impasto(x, G.quad([cx - 46, cy + 18], [cx - 38, cy + 14], [cx - 28, cy + 16], 6), 2, '#ffffff', 0.9, 78);
  }
  function paintNuts(x) {
    const r = PEL.rng(31);
    for (const [cx, cy, s, open] of [[1752, 816, 11, 0], [1788, 806, 12, 1], [1826, 820, 10, 0], [1310, 828, 9, 0], [690, 820, 10, 0]]) {
      shadowEll(x, cx + 6, cy + 7, s * 1.5, s * 0.5, 0.6);
      ell(x, cx, cy, s, s * 0.86, r() * 2);
      x.fillStyle = rg(x, cx - s * 0.4, cy - s * 0.4, 1, s * 1.3, [[0, '#d8a066'], [0.5, '#8a5222'], [1, '#2a1406']]);
      x.fill();
      ell(x, cx + s * 0.1, cy + s * 0.45, s * 0.6, s * 0.35); x.fillStyle = 'rgba(200,170,120,0.45)'; x.fill();
      if (open) { ell(x, cx + 1, cy - 1, s * 0.6, s * 0.5); x.fillStyle = '#e8d2a2'; x.fill(); }
      ell(x, cx - s * 0.4, cy - s * 0.42, 1.8, 1.2); x.fillStyle = '#fff6e0'; x.fill();
    }
  }
  function paintHerring(x, cx, cy) {
    x.save();
    x.translate(cx - 20, cy - 8);
    x.rotate(-0.1);
    const body = G.spline([[-130, 4], [-90, -12], [-20, -17], [60, -12], [104, -3], [112, 1], [104, 6], [60, 13], [-20, 17], [-90, 13]], 6, true);
    C.path(x, body.map(([a, b]) => [a + 6, b + 8]), true); x.fillStyle = 'rgba(10,8,5,0.45)'; x.fill();
    const tail = [[106, 1], [136, -20], [128, 1], [138, 22]];
    C.path(x, tail, true); x.fillStyle = '#5a5e58'; x.fill();
    C.path(x, body, true);
    x.fillStyle = lg(x, 0, -18, 0, 18, [[0, '#24302c'], [0.25, '#56665e'], [0.42, '#b9b08a'], [0.55, '#e8ece6'], [0.8, '#c0c6c2'], [1, '#6a706c']]);
    x.fill();
    x.save();
    C.path(x, body, true);
    x.clip();
    x.strokeStyle = 'rgba(30,40,36,0.25)'; x.lineWidth = 0.8;
    for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(-110 + i * 8 + (j % 2) * 4, -12 + j * 7, 3.6, -1.1, 1.1); x.stroke(); }
    x.restore();
    sline(x, G.quad([-96, -2], [-100, 4], [-94, 10], 6), 'rgba(40,30,20,0.7)', 1.6);
    ell(x, -112, 0, 3.4, 3.4); x.fillStyle = '#1a1208'; x.fill();
    ell(x, -112.8, -0.8, 1, 1); x.fillStyle = '#fff'; x.fill();
    impasto(x, G.quad([-80, -10], [-10, -15], [70, -9], 12), 3, '#f8f6ec', 0.75, 81);
    windowGlint(x, -40, -9, 7, 0.8, -0.1, 0.6);
    x.restore();
    for (const [dx, dy] of [[92, 18], [140, 8]]) {
      const px = cx + dx, py = cy + dy;
      ell(x, px + 4, py + 6, 22, 10); x.fillStyle = 'rgba(10,8,5,0.4)'; x.fill();
      x.beginPath(); x.roundRect(px - 20, py - 12, 40, 22, 9); x.fillStyle = lg(x, 0, py - 12, 0, py + 10, [[0, '#2c3632'], [0.4, '#c6c8be'], [1, '#6a6e68']]); x.fill();
      ell(x, px - 18, py - 1, 7, 11); x.fillStyle = '#d6a68a'; x.fill();
      ell(x, px - 18, py - 1, 7, 11); x.strokeStyle = '#3a3a34'; x.lineWidth = 1.4; x.stroke();
      ell(x, px - 18, py - 4, 1.6, 1.6); x.fillStyle = '#f0e6d8'; x.fill();
    }
    for (const [dx, dy, rr] of [[-120, 22, 16], [-96, 30, 12], [-142, 34, 10]]) {
      ell(x, cx + dx, cy + dy, rr, rr * 0.45); x.strokeStyle = '#efe8f0'; x.lineWidth = 3.4; x.stroke();
      ell(x, cx + dx, cy + dy, rr, rr * 0.45, 0, 0.3, 2.2); x.strokeStyle = '#a07898'; x.lineWidth = 1.4; x.stroke();
    }
  }
  const GILT = [[0, '#2a1806'], [0.08, '#7a5418'], [0.15, '#f8e2a0'], [0.22, '#c89a3c'], [0.36, '#6a4612'], [0.62, '#24160a'], [0.86, '#120a04'], [1, '#5a3e14']];
  // a silver-gilt standing cup with cover (pronkbeker)
  function paintGiltCup(x, cx, by) {
    shadowEll(x, cx + 120, by - 2, 160, 22, 0.55);
    const prof = [[0, 64], [-6, 66], [-12, 58], [-20, 50], [-34, 30], [-44, 16], [-60, 12], [-72, 24], [-84, 26], [-96, 14], [-130, 11], [-140, 19], [-150, 10], [-156, 30], [-170, 52], [-200, 62], [-260, 66], [-320, 70], [-334, 72], [-340, 68]];
    C.path(x, lathePoly(cx, by, prof), true);
    x.fillStyle = lg(x, cx - 72, 0, cx + 72, 0, GILT);
    x.fill();
    rings(x, cx, by, [[-6, 66], [-20, 50], [-72, 24], [-96, 14], [-140, 19], [-170, 52], [-334, 72]], 'rgba(20,10,2,0.7)', 'rgba(255,236,170,0.5)');
    // embossed lobes on the cup
    for (let row = 0; row < 2; row++) for (let i = -3; i <= 3; i++) {
      const y = by - (row ? 296 : 216), a = (i / 3.5) * Math.PI / 2, px = cx + Math.sin(a) * 60, w = 8 * Math.cos(a) + 1.5;
      ell(x, px, y, w, row ? 24 : 34); x.fillStyle = lg(x, px - w, y - 15, px + w, y + 15, [[0, 'rgba(255,240,190,0.55)'], [0.45, 'rgba(160,110,40,0.15)'], [1, 'rgba(20,10,2,0.6)']]); x.fill();
    }
    const lid = lathePoly(cx, by - 340, [[0, 76], [-8, 76], [-22, 60], [-44, 36], [-60, 18], [-70, 10], [-78, 14], [-90, 17], [-100, 10], [-110, 4], [-116, 0]]);
    C.path(x, lid, true);
    x.fillStyle = lg(x, cx - 76, 0, cx + 76, 0, GILT);
    x.fill();
    rings(x, cx, by - 340, [[-8, 76], [-22, 60], [-70, 10], [-90, 17]], 'rgba(20,10,2,0.7)', 'rgba(255,236,170,0.5)');
    impasto(x, G.quad([cx - 60, by - 318], [cx - 66, by - 250], [cx - 58, by - 168], 10), 4, '#fff2c0', 0.8, 201);
    impasto(x, G.quad([cx - 58, by - 352], [cx - 40, by - 372], [cx - 20, by - 384], 8), 3, '#fff2c0', 0.7, 202);
    impasto(x, G.quad([cx - 48, by - 16], [cx - 30, by - 22], [cx - 10, by - 24], 6), 2.4, '#fff2c0', 0.7, 203);
    windowGlint(x, cx - 46, by - 280, 14, 0.85);
    windowGlint(x, cx - 8, by - 434, 5, 0.8);
    windowGlint(x, cx - 14, by - 84, 5, 0.8);
  }
  // a blue-and-white kraak porcelain bowl heaped with olives
  function paintKraak(x, cx, by) {
    shadowEll(x, cx + 70, by, 170, 22, 0.55);
    const prof = [[0, 52], [-5, 56], [-10, 52], [-14, 70], [-36, 102], [-52, 116], [-60, 120]];
    const out = lathePoly(cx, by, prof);
    C.path(x, out, true);
    x.fillStyle = lg(x, cx - 120, 0, cx + 120, 0, [[0, '#9a9890'], [0.15, '#f2f0e6'], [0.4, '#d6d4ca'], [0.75, '#6a6860'], [1, '#3a3934']]);
    x.fill();
    // painted panels in cobalt
    x.save();
    C.path(x, out, true);
    x.clip();
    const r = PEL.rng(33);
    for (let i = -4; i <= 4; i++) {
      const a = (i / 4.6) * Math.PI / 2, px = cx + Math.sin(a) * 104, sh = M.clamp(0.4 + Math.sin(a) * 0.6);
      sline(x, [[px, by - 14], [cx + Math.sin(a) * 118, by - 58]], `rgba(30,50,110,${0.7 - sh * 0.3})`, 2);
      for (let k = 0; k < 3; k++) brush(x, G.quad([px + 8, by - 22 - k * 11], [px + 14 + r() * 4, by - 26 - k * 11], [px + 18, by - 20 - k * 11], 6), 4, `rgba(40,70,150,${0.75 - sh * 0.35})`, i * 7 + k, 0.4, 0.5);
    }
    sline(x, [[cx - 130, by - 52], [cx + 130, by - 52]], 'rgba(30,50,120,0.65)', 3);
    x.restore();
    // rim + inside
    ell(x, cx, by - 60, 120, 22); x.fillStyle = lg(x, cx - 120, 0, cx + 120, 0, [[0, '#cfcdc4'], [0.5, '#f4f2ea'], [1, '#8a8880']]); x.fill();
    ell(x, cx, by - 58, 110, 18); x.fillStyle = '#c4c2b8'; x.fill();
    ell(x, cx, by - 60, 120, 22, 0, Math.PI * 1.05, Math.PI * 1.95); x.strokeStyle = 'rgba(40,70,150,0.7)'; x.lineWidth = 3; x.stroke();
    // olives
    const ol = [];
    for (let i = 0; i < 26; i++) ol.push([cx - 90 + r() * 180, by - 62 - r() * 26 * (1 - Math.abs(r() - 0.5))]);
    ol.sort((a, b) => a[1] - b[1]);
    for (const [px, py] of ol) {
      ell(x, px, py, 12, 9, r() * 3);
      x.fillStyle = rg(x, px - 4, py - 4, 1, 14, [[0, '#7a7a3a'], [0.5, '#2c3214'], [1, '#0c0e04']]);
      x.fill();
      ell(x, px - 4, py - 3.5, 2.6, 1.6); x.fillStyle = 'rgba(255,255,235,0.85)'; x.fill();
    }
    impasto(x, G.quad([cx - 104, by - 50], [cx - 100, by - 32], [cx - 86, by - 18], 8), 3, '#ffffff', 0.8, 301);
    windowGlint(x, cx - 84, by - 36, 9, 0.8, 0.3, 0.8);
  }
  // a Venetian goblet with a little Rhenish wine
  function paintGoblet(x, cx, by) {
    shadowEll(x, cx + 60, by - 2, 80, 12, 0.45);
    const prof = [[0, 46], [-4, 42], [-10, 10], [-24, 8], [-34, 16], [-44, 18], [-54, 10], [-64, 7], [-72, 12]];
    for (let i = 1; i <= 10; i++) { const u = i / 10; prof.push([-72 - u * 230, 12 + 62 * Math.sin(u * Math.PI / 2)]); }
    const poly = lathePoly(cx, by, prof);
    const wine = lathePoly(cx, by, prof.filter(([dy]) => dy < -80 && dy > -190).map(([dy, hw]) => [dy, hw - 2.5]));
    C.path(x, wine, true);
    x.fillStyle = lg(x, cx - 60, 0, cx + 60, 0, [[0, 'rgba(246,214,130,0.6)'], [0.5, 'rgba(206,156,60,0.55)'], [1, 'rgba(110,70,20,0.65)']]);
    x.fill();
    ell(x, cx, by - 186, 52, 8); x.fillStyle = 'rgba(255,236,170,0.55)'; x.fill();
    glassBody(x, poly);
    ell(x, cx, by - 302, 74, 11); x.strokeStyle = 'rgba(235,240,225,0.6)'; x.lineWidth = 1.4; x.stroke();
    ell(x, cx, by - 39, 18, 6); x.fillStyle = 'rgba(200,210,190,0.25)'; x.fill();
    impasto(x, G.quad([cx - 60, by - 286], [cx - 52, by - 220], [cx - 20, by - 110], 12), 3.4, '#fffdf2', 0.8, 311);
    impasto(x, G.quad([cx + 64, by - 280], [cx + 56, by - 230], [cx + 40, by - 180], 8), 1.6, '#e8eadc', 0.45, 312);
    windowGlint(x, cx - 38, by - 250, 11, 0.8, 0.1);
    windowGlint(x, cx - 6, by - 40, 4, 0.8);
  }
  function makePano() {
    const c = C.make(PW, H), x = c.getContext('2d');
    x.translate(OX, 0);
    x.lineCap = 'round';
    x.lineJoin = 'round';
    const damask = makeDamask();
    paintTable(x);
    paintCloth(x, damask);
    paintHanging(x, damask);
    paintFlagon(x, 70, 690);
    paintGiltCup(x, 600, 672);
    paintCandle(x, 332, 702);
    paintGoblet(x, 1895, 694);
    paintTazza(x, 2120, 652);
    paintFlute(x, 2575, 716);
    paintKraak(x, 1128, 716);
    pewterPlate(x, 1000, 762, 172, 44);
    const oy = [[-95, -6, 34, -0.3, 1], [-22, -14, 38, 0.2, 1], [60, -4, 34, 0.5, 1], [-56, 12, 30, 0.1, 0], [28, 12, 32, -0.4, 1], [112, 10, 26, 0.9, 0]];
    oy.forEach(([dx, dy, s, rot, o], i) => oyster(x, 1000 + dx, 762 + dy, s, rot, o, 10 + i * 7));
    oyster(x, 1186, 812, 28, 2.6, 1, 77);
    pewterPlate(x, 440, 786, 190, 44);
    paintBread(x, 430, 788);
    paintKnife(x);
    paintLemon(x, 1262, 784);
    paintNuts(x);
    pewterPlate(x, 2410, 786, 180, 44);
    paintHerring(x, 2410, 784);
    pewterPlate(x, 2720, EDGE - 12, 150, 40);
    T.draw(x, 'P·f·1650', 2560, 980, { size: 26, font: 'serif', color: 'rgba(190,150,80,0.55)', weight: 400 });
    return c;
  }

  // ------------------------------------------------------------ overlays --
  function makeOverlay() {
    const c = C.make(W, H), x = c.getContext('2d');
    x.fillStyle = 'rgb(240,222,176)'; // yellowed varnish (multiply)
    x.fillRect(0, 0, W, H);
    x.fillStyle = rg(x, 640, 300, 200, 1450, [[0, 'rgba(255,255,255,0.75)'], [0.55, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']]);
    x.fillRect(0, 0, W, H);
    x.fillStyle = rg(x, 820, 520, 380, 1250, [[0, 'rgba(70,50,25,0)'], [1, 'rgba(70,50,25,0.75)']]);
    x.fillRect(0, 0, W, H);
    return c;
  }
  function makeCracks() {
    const c = C.make(W, H), x = c.getContext('2d');
    const r = PEL.rng(1650);
    const S = 17, nx = Math.ceil(W / S) + 2, ny = Math.ceil(H / S) + 2;
    const P = [];
    for (let j = 0; j < ny; j++) { P.push([]); for (let i = 0; i < nx; i++) P[j].push([(i - 0.5) * S + (r() - 0.5) * S * 0.8, (j - 0.5) * S + (r() - 0.5) * S * 0.8]); }
    const seg = (a, b) => { const m = [(a[0] + b[0]) / 2 + (r() - 0.5) * 6, (a[1] + b[1]) / 2 + (r() - 0.5) * 6]; return [a, m, b]; };
    const lines = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (i < nx - 1 && r() < 0.7) lines.push(seg(P[j][i], P[j][i + 1]));
      if (j < ny - 1 && r() < 0.7) lines.push(seg(P[j][i], P[j + 1][i]));
    }
    x.lineJoin = 'round';
    for (const l of lines) { sline(x, l.map(([a, b]) => [a + 0.8, b + 0.8]), 'rgba(255,238,200,0.045)', 0.7); }
    for (const l of lines) { sline(x, l, 'rgba(18,10,4,0.2)', 0.55); }
    // canvas weave
    x.fillStyle = 'rgba(0,0,0,0.012)';
    for (let y = 0; y < H; y += 3) x.fillRect(0, y, W, 1);
    x.fillStyle = 'rgba(255,240,210,0.008)';
    for (let xx = 0; xx < W; xx += 3) x.fillRect(xx, 0, 1, H);
    return c;
  }

  // ------------------------------------------------------------- roemer ---
  const RPROF = (() => {
    const p = [[0, 74], [-6, 70], [-34, 44], [-40, 40], [-196, 37], [-206, 44]];
    const bowl = G.spline([[-206, 44], [-226, 66], [-252, 80], [-282, 86], [-312, 84], [-340, 79], [-362, 75]], 4);
    for (const [y, hw] of bowl.slice(1)) p.push([y, hw]);
    return p;
  })();
  const RBOWL = lathePoly(0, 0, RPROF.filter(([y]) => y <= -212).map(([y, hw]) => [y, hw - 3])).concat([]);
  const RC = [0, -284]; // bowl centre (local)
  let ROEMER = null;
  const RSX = 170, RSY = 400;
  function makeRoemer() {
    const c = C.make(340, 420), x = c.getContext('2d');
    x.translate(RSX, RSY);
    x.lineJoin = 'round';
    const out = lathePoly(0, 0, RPROF);
    C.path(x, out, true);
    x.fillStyle = 'rgba(118,148,84,0.2)';
    x.fill();
    // thicker green glass of the hollow stem and the spun foot
    x.fillStyle = lg(x, -44, 0, 44, 0, [[0, 'rgba(70,100,40,0.55)'], [0.3, 'rgba(150,180,110,0.25)'], [0.7, 'rgba(70,100,40,0.35)'], [1, 'rgba(40,64,22,0.6)']]);
    x.fillRect(-38, -198, 76, 160);
    x.save();
    C.path(x, out, true);
    x.clip();
    x.strokeStyle = 'rgba(170,200,130,0.25)';
    x.lineWidth = 10;
    C.path(x, out, true);
    x.stroke();
    x.restore();
    C.path(x, out, true);
    x.strokeStyle = 'rgba(52,80,32,0.75)';
    x.lineWidth = 2.4;
    x.stroke();
    // coiled foot
    for (let k = 0; k < 7; k++) {
      const y = -4 - k * 4.6, hw = 72 - k * 4.4;
      ell(x, 0, y, hw, 6, 0, 0, Math.PI); x.strokeStyle = 'rgba(30,52,18,0.55)'; x.lineWidth = 1.8; x.stroke();
      ell(x, 0, y - 1.5, hw, 6, 0, 0.2, Math.PI * 0.8); x.strokeStyle = 'rgba(225,240,195,0.55)'; x.lineWidth = 1; x.stroke();
    }
    // raspberry prunts on the stem
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
      const px = -27 + i * 18 + (row % 2) * 9 - (row % 2 && i === 3 ? 72 : 0), py = -72 - row * 42;
      if (Math.abs(px) > 34) continue;
      ell(x, px, py, 9, 10); x.fillStyle = 'rgba(96,130,56,0.6)'; x.fill();
      ell(x, px, py, 9, 10); x.strokeStyle = 'rgba(30,50,16,0.8)'; x.lineWidth = 1.4; x.stroke();
      ell(x, px + 1.5, py + 2, 3, 3); x.fillStyle = 'rgba(40,64,22,0.7)'; x.fill();
      ell(x, px - 3, py - 4, 2.2, 1.6); x.fillStyle = 'rgba(255,255,240,0.95)'; x.fill();
    }
    // rim and inner wall
    ell(x, 0, -362, 75, 11); x.strokeStyle = 'rgba(230,240,210,0.7)'; x.lineWidth = 1.8; x.stroke();
    ell(x, 0, -362, 75, 11, 0, Math.PI, TAU); x.strokeStyle = 'rgba(40,60,26,0.6)'; x.lineWidth = 1.2; x.stroke();
    ell(x, 0, -212, 40, 7); x.fillStyle = 'rgba(30,50,16,0.35)'; x.fill();
    // highlights: the window on the bowl, streaks on the left
    x.save();
    x.translate(-46, -318);
    x.rotate(-0.08);
    x.fillStyle = rg(x, 12, 22, 2, 40, [[0, 'rgba(255,250,230,0.35)'], [1, 'rgba(255,250,230,0)']]);
    x.fillRect(-30, -20, 84, 84);
    for (const [px, py, w, h] of [[0, 0, 10, 18], [12, 1, 9, 18], [1, 21, 10, 17], [13, 21, 9, 16]]) {
      x.beginPath(); x.roundRect(px, py, w, h, 4); x.fillStyle = 'rgba(255,253,240,0.72)'; x.fill();
    }
    x.restore();
    impasto(x, G.quad([-76, -300], [-82, -262], [-70, -224], 10), 4, '#f4f8ea', 0.75, 91);
    impasto(x, G.quad([-30, -190], [-31, -130], [-30, -50], 10), 3, '#eef6e0', 0.6, 92);
    impasto(x, G.quad([72, -320], [78, -284], [70, -250], 8), 2, '#cfe0b8', 0.4, 93);
    windowGlint(x, 22, -118, 6, 0.7);
    return c;
  }
  const T_HIT = 3.3, T_LAND = 3.62;
  function roemerAngle(t) {
    if (t < T_HIT) return 0;
    if (t < T_LAND) return 1.52 * E.inQuad(M.inv(T_HIT, T_LAND, t));
    return 1.52 - 0.09 * Math.sin(Math.PI * M.inv(T_LAND, 3.78, t)) - 0.025 * Math.sin(Math.PI * M.inv(3.78, 3.9, t));
  }
  // local roemer point → world (pivot on the right edge of the foot)
  function roemerPt(th, q, sx) {
    const dx = q[0] - 74, dy = q[1];
    return [sx + 74 + dx * Math.cos(th) - dy * Math.sin(th), RY + dx * Math.sin(th) + dy * Math.cos(th)];
  }
  function wineLevel(t) { return M.lerp(-18, 70, E.outCubic(M.inv(3.45, 4.7, t))); }
  function drawRoemer(x, t, sx) {
    const th = roemerAngle(t);
    x.save();
    x.translate(sx + 74, RY);
    x.rotate(th);
    x.translate(-74, 0);
    // wine (its surface stays level as the glass tips)
    x.save();
    C.path(x, RBOWL, true);
    x.clip();
    x.translate(RC[0], RC[1]);
    x.rotate(-th);
    const h = wineLevel(t);
    x.fillStyle = lg(x, -90, h, 60, h + 120, [[0, '#8a1824'], [0.4, '#5a0a14'], [1, '#2a0408']]);
    x.fillRect(-200, h, 400, 300);
    x.fillStyle = 'rgba(200,80,90,0.55)';
    x.fillRect(-200, h - 1, 400, 3);
    x.restore();
    x.drawImage(ROEMER, -RSX, -RSY);
    x.restore();
  }
  // spilled wine: splash drops, a pool soaking the damask, a run over the edge
  const DROPS = (() => {
    const r = PEL.rng(808), out = [];
    for (let i = 0; i < 18; i++) {
      const vx = 60 + r() * 360, vy = -(160 + r() * 420), g = 2300, y0 = 784, yl = 806 + r() * 40;
      const tl = (-vy + Math.sqrt(vy * vy + 2 * g * (yl - y0))) / g;
      out.push({ vx, vy, g, y0, yl, tl, r: 2 + r() * 4.5, dx: (r() - 0.5) * 30 });
    }
    return out;
  })();
  function poolShape(cx, cy, rx, ry, seed) {
    const pts = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      const k = 0.55 + 0.75 * PEL.fbm(Math.cos(a) * 1.8 + 7, Math.sin(a) * 1.8, 3, seed) + 0.25 * Math.max(0, Math.sin(a * 3 + seed));
      pts.push([cx + Math.cos(a) * rx * k, Math.min(EDGE + 1, cy + Math.sin(a) * ry * k)]);
    }
    return pts;
  }
  function drawSpill(x, t, sx) {
    if (t < 3.5) return;
    const mouth = roemerPt(1.52, [76, -362], sx);
    // pool
    const g = E.outCubic(M.inv(3.6, 5.4, t));
    const pcx = mouth[0] + 6 + 14 * g, pcy = 806 + 20 * g;
    const prx = 10 + 140 * g, pry = 4 + 34 * g;
    if (g > 0) {
      C.path(x, poolShape(pcx - 4, pcy + 2, prx * 1.14, pry * 1.18, 3), true);
      x.fillStyle = 'rgba(150,62,72,0.28)'; x.fill();
      const pool = poolShape(pcx, pcy, prx, pry, 3);
      C.path(x, pool, true);
      x.fillStyle = rg(x, pcx - prx * 0.2, pcy - pry * 0.3, 2, prx, [[0, 'rgba(120,20,32,0.92)'], [0.6, 'rgba(84,8,18,0.92)'], [1, 'rgba(50,3,10,0.95)']]);
      x.fill();
      x.strokeStyle = 'rgba(36,2,6,0.6)'; x.lineWidth = 2; x.stroke();
      windowGlint(x, pcx - prx * 0.35, pcy - pry * 0.25, 10, 0.7 * g, 0, 0.4);
      impasto(x, G.quad([pcx - prx * 0.1, pcy - pry * 0.5], [pcx + prx * 0.2, pcy - pry * 0.55], [pcx + prx * 0.45, pcy - pry * 0.4], 8), 2.4, '#f2c8c8', 0.55 * g, 7);
    }
    // the run over the table edge and down the hanging damask
    const run = E.outQuad(M.inv(4.25, 7.2, t));
    if (run > 0) {
      const rx0 = pcx + 30, len = 10 + 150 * run;
      const pts = [];
      for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push([rx0 + Math.sin(u * 5 + 1) * 4 + u * 6, EDGE - 2 + u * len]); }
      brush(x, pts.map(([a, b]) => [a + 2, b]), 34, 'rgba(160,70,80,0.3)', 5, 0.1, 0.4);
      brush(x, pts, 18, 'rgba(92,8,20,0.9)', 6, 0.12, 0.3);
      sline(x, pts.slice(1, 8).map(([a, b]) => [a - 4, b]), 'rgba(230,150,150,0.35)', 1.6);
      const end = pts[pts.length - 1];
      ell(x, end[0], end[1] + 2, 6, 7); x.fillStyle = '#6a0a16'; x.fill();
      sline(x, [[pcx - prx * 0.6, EDGE - 1], [pcx + prx * 0.8, EDGE - 1]], 'rgba(90,10,20,0.7)', 3);
      for (let k = 0; k < 8; k++) {
        const t0 = 5.2 + k * 0.6, u = t - t0;
        if (u < 0) continue;
        const dy = 0.5 * 2200 * u * u;
        if (end[1] + dy > 1100) continue;
        ell(x, end[0], end[1] + 8 + dy, 3.5, 5); x.fillStyle = '#6a0a16'; x.fill();
      }
    }
    // splash drops at the impact, leaving stains where they land
    const u = t - T_LAND;
    for (const d of DROPS) {
      if (u < 0) break;
      if (u < d.tl) {
        const px = mouth[0] + d.dx + d.vx * u, py = d.y0 + d.vy * u + 0.5 * d.g * u * u;
        ell(x, px, py, d.r, d.r * 1.2); x.fillStyle = '#7a0e1c'; x.fill();
        ell(x, px - d.r * 0.3, py - d.r * 0.4, d.r * 0.3, d.r * 0.3); x.fillStyle = 'rgba(255,200,200,0.7)'; x.fill();
      } else {
        const px = mouth[0] + d.dx + d.vx * d.tl;
        ell(x, px, d.yl, d.r * 1.6, d.r * 0.6); x.fillStyle = 'rgba(96,10,22,0.85)'; x.fill();
      }
    }
    // the short gush out of the mouth
    const gush = M.inv(3.55, 3.7, t) * (1 - M.inv(4.2, 4.8, t));
    if (gush > 0) {
      brush(x, G.quad([mouth[0] - 6, mouth[1] - 4], [mouth[0] + 10, mouth[1] + 6], [mouth[0] + 16, 812], 8), 10 * gush + 3, '#7a0e1c', 3, 0.2, 0.4);
    }
  }

  // --------------------------------------------------------- hourglass ----
  const T_FLIP0 = 5.8, T_FLIP1 = 6.15;
  function hgHW(v) { // half width of a bulb at distance v from the waist
    if (v < 6) return 5;
    if (v < 70) return 5 + 47 * Math.sin(((v - 6) / 64) * Math.PI / 2);
    return 52 - 14 * ((v - 70) / 34) ** 2;
  }
  const HGPOLY = (() => {
    const R = [], Lf = [];
    for (let v = -104; v <= 104; v += 4) { R.push([hgHW(Math.abs(v)), v]); Lf.push([-hgHW(Math.abs(v)), v]); }
    return R.concat(Lf.reverse());
  })();
  function sandAt(t) {
    if (t < T_FLIP1) {
      const s = t < 4.3 ? M.lerp(0.46, 0.33, M.inv(-0.6, 4.3, t)) : M.lerp(0.33, 0.04, E.outQuad(M.inv(4.3, 5.75, t)));
      const rate = t < 4.3 ? 0.3 : t < T_FLIP0 ? 1 : 0;
      return { top: s, rate, flipped: false };
    }
    return { top: 0.96 - 0.08 * M.inv(T_FLIP1, 10.2, t), rate: 0.3 * M.inv(T_FLIP1 + 0.05, T_FLIP1 + 0.25, t), flipped: true };
  }
  function hgFlip(t) { return -Math.PI * E.inOutCubic(M.inv(T_FLIP0, T_FLIP1 - 0.03, t)); }
  function hgLift(t) { return 46 * Math.sin(Math.PI * M.inv(T_FLIP0 - 0.04, T_FLIP1, t)) - 4 * Math.sin(Math.PI * M.inv(T_FLIP1, T_FLIP1 + 0.14, t)); }
  function plate(x, y0, y1) {
    x.fillStyle = lg(x, -80, 0, 80, 0, [[0, '#120a05'], [0.12, '#6a4428'], [0.22, '#a8784a'], [0.32, '#4a2e18'], [0.7, '#1a0f07'], [1, '#2e1d10']]);
    const m = (y0 + y1) / 2;
    x.beginPath();
    x.moveTo(-70, y0); x.lineTo(70, y0); x.quadraticCurveTo(82, m, 70, y1); x.lineTo(-70, y1); x.quadraticCurveTo(-82, m, -70, y0);
    x.fill();
    for (const k of [0.3, 0.7]) {
      const y = M.lerp(y0, y1, k);
      sline(x, [[-76, y], [76, y]], 'rgba(0,0,0,0.6)', 1.4);
      sline(x, [[-74, y - 1.4], [-20, y - 1.4]], 'rgba(230,180,120,0.35)', 0.9);
    }
    impasto(x, G.quad([-66, M.lerp(y0, y1, 0.15)], [-40, M.lerp(y0, y1, 0.12)], [-12, M.lerp(y0, y1, 0.15)], 6), 2, '#e8c08a', 0.6, 3);
  }
  function post(x, px, dark) {
    x.fillStyle = lg(x, px - 7, 0, px + 7, 0, dark ? [[0, '#2a1c08'], [0.4, '#6a4a18'], [1, '#1a1004']] : [[0, '#5a3c10'], [0.3, '#f2d896'], [0.55, '#a8782c'], [1, '#2a1a06']]);
    x.fillRect(px - 3.2, -104, 6.4, 208);
    for (const v of [-94, -66, -30, 0, 30, 66, 94]) { ell(x, px, v, v === 0 ? 8 : 6, v === 0 ? 9 : 4); x.fill(); }
    if (!dark) for (const v of [-94, -66, -30, 0, 30, 66, 94]) { ell(x, px - 2, v - 1, 1.6, 1.2); x.fillStyle = 'rgba(255,250,220,0.9)'; x.fill(); x.fillStyle = lg(x, px - 7, 0, px + 7, 0, [[0, '#5a3c10'], [0.3, '#f2d896'], [0.55, '#a8782c'], [1, '#2a1a06']]); }
  }
  function drawHourglass(x, t, sx) {
    const rot = hgFlip(t), lift = hgLift(t);
    const sand = sandAt(t);
    const cx = sx, cy = HY - lift;
    // cast shadow on the cloth
    shadowEll(x, cx + 70, HY + 128, 120 - lift * 0.6, 18, 0.55 * (1 - lift / 80));
    x.save();
    x.translate(cx, cy);
    x.rotate(rot);
    post(x, 0, true);
    // sand
    x.save();
    C.path(x, HGPOLY, true);
    x.clip();
    const top = sand.flipped || rot === 0 ? sand.top : sand.top;
    const ht = 98 * Math.pow(top, 0.85), hb = 92 * Math.pow(1 - top, 0.75);
    const sandFill = lg(x, -52, 0, 52, 0, [[0, '#f0d898'], [0.35, '#d8b064'], [1, '#7a5824']]);
    if (ht > 1) {
      const lv = -5 - ht;
      x.beginPath();
      x.moveTo(-60, -4); x.lineTo(-60, lv); x.quadraticCurveTo(-22, lv - 3, 0, lv + Math.min(10, ht * 0.3)); x.quadraticCurveTo(22, lv - 3, 60, lv); x.lineTo(60, -4);
      x.closePath();
      x.fillStyle = sandFill; x.fill();
    }
    if (hb > 1) {
      const pk = 104 - hb;
      x.beginPath();
      x.moveTo(-60, 106); x.lineTo(-60, 104 - hb * 0.22); x.quadraticCurveTo(-30, 104 - hb * 0.5, -8, pk + 4); x.quadraticCurveTo(0, pk - 2, 8, pk + 4); x.quadraticCurveTo(30, 104 - hb * 0.5, 60, 104 - hb * 0.22); x.lineTo(60, 106);
      x.closePath();
      x.fillStyle = sandFill; x.fill();
      sline(x, [[-30, 104 - hb * 0.5 - 1], [-8, pk + 3]], 'rgba(255,240,190,0.6)', 1.4);
    }
    if (sand.rate > 0 && ht > 1) {
      const pk = 104 - hb;
      sline(x, [[0, -4], [0, pk]], '#e2bf78', 1 + 2.6 * sand.rate);
      x.fillStyle = 'rgba(255,240,190,0.9)';
      for (let k = 0; k < 6; k++) { const v = ((t * (180 + 260 * sand.rate) + k * 23) % (pk + 4)); ell(x, 0.5, v - 2, 1, 1.6); x.fill(); }
    }
    x.restore();
    // the glass bulbs
    C.path(x, HGPOLY, true);
    x.fillStyle = 'rgba(210,220,200,0.07)'; x.fill();
    x.strokeStyle = 'rgba(225,230,210,0.5)'; x.lineWidth = 1.6; x.stroke();
    for (const s of [-1, 1]) {
      impasto(x, G.quad([-38, s * 80], [-46, s * 56], [-38, s * 30], 8), 3, '#fbfcf2', 0.75, 20 + s);
      impasto(x, G.quad([40, s * 76], [44, s * 58], [38, s * 40], 8), 1.4, '#cfd6c4', 0.4, 23 + s);
      ell(x, 0, s * 106, 40, 4); x.fillStyle = 'rgba(20,14,8,0.4)'; x.fill();
    }
    windowGlint(x, -24, -62, 9, 0.85, -0.15);
    windowGlint(x, -24, 50, 6, 0.6, -0.15);
    plate(x, -126, -104);
    plate(x, 104, 126);
    post(x, -64, false);
    post(x, 64, true);
    x.restore();
  }
  function drawLabel(x, t, sx) {
    const k = E.outCubic(M.inv(4.8, 5.2, t)) * (1 - E.inOutCubic(M.inv(7.0, 7.5, t)));
    if (k <= 0) return;
    const x1 = sx, w = 244 * k, x0 = x1 - w, y0 = 756, y1 = 798;
    x.save();
    x.fillStyle = 'rgba(12,8,4,0.45)';
    x.beginPath(); x.moveTo(x0 + 6, y1 + 5); x.lineTo(x1 + 8, y1 + 4); x.lineTo(x1 + 4, y0 + 8); x.lineTo(x0 + 10, y0 + 10); x.fill();
    x.beginPath();
    x.moveTo(x0, y0 + 3); x.quadraticCurveTo((x0 + x1) / 2, y0 - 2, x1, y0 + 1); x.lineTo(x1 + 2, y1 - 1); x.quadraticCurveTo((x0 + x1) / 2, y1 + 3, x0 + 2, y1);
    x.closePath();
    x.fillStyle = lg(x, x0, y0, x1, y1, [[0, '#efe6cc'], [0.6, '#d8cba8'], [1, '#a8987a']]);
    x.fill();
    x.clip();
    x.fillStyle = 'rgba(150,110,60,0.12)';
    for (let i = 0; i < 12; i++) { ell(x, x1 - 20 - i * 17, y0 + 8 + (i % 3) * 9, 6 + (i % 4), 3); x.fill(); }
    T.draw(x, '迟到 5,600 年', x1 - 124, y1 - 11, { size: 29, font: 'serif', weight: 700, color: '#2a180a', align: 'center', alpha: M.inv(0.55, 1, k) });
    sline(x, [[x1 - 214, y0 + 6], [x1 - 30, y0 + 6]], 'rgba(60,36,14,0.45)', 0.8);
    x.restore();
    // curl of paper at the unrolling end + a drop of red sealing wax
    if (k < 1) { ell(x, x0, (y0 + y1) / 2, 7, 18); x.fillStyle = lg(x, x0 - 7, 0, x0 + 7, 0, [[0, '#8a7a5a'], [0.5, '#f2e8d0'], [1, '#9a8a6a']]); x.fill(); }
    ell(x, x1 - 12, y1 - 9, 7, 5); x.fillStyle = rg(x, x1 - 14, y1 - 11, 1, 8, [[0, '#d0483a'], [1, '#6a120c']]); x.fill();
  }

  // ---------------------------------------------------------- smoke ------
  function drawSmoke(x, t, sx) {
    const bx = sx + 333, by = 702 - 386;
    if (bx < -100 || bx > W + 100) return;
    for (let s = 0; s < 3; s++) {
      const pts = [];
      for (let i = 0; i <= 36; i++) {
        const u = i / 36, y = by - u * 300;
        const sw = Math.sin(u * 7 - t * 1.6 + s * 1.3) * 22 * u + (PEL.noise(u * 3 - t * 0.5, s, 4) - 0.5) * 40 * u * u + u * 30;
        pts.push([bx + sw + s * 2, y]);
      }
      x.save();
      x.globalAlpha = 0.16 - s * 0.04;
      brush(x, pts, 3 + s * 3, '#d8d2c2', s, 0.25, 0.5);
      x.restore();
    }
  }

  // -------------------------------------------------------------- fly ----
  function catmull(pts, u) {
    const n = pts.length - 1, f = M.clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
    const k2 = k * k, k3 = k2 * k;
    return [0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * k + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * k2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * k3));
  }
  function flyAt(t, tail, hgTop) {
    if (t < 1.55 || t > 8.7) return null;
    const buzz = (amp) => [Math.sin(t * 31) * amp + Math.sin(t * 17.3) * amp * 0.6, Math.cos(t * 27) * amp * 0.8];
    let p, sit = false, ang = 0;
    if (t < 2.4) {
      const u = E.outQuad(M.inv(1.55, 2.4, t));
      p = catmull([[1980, 180], [1600, 320], [1420, 220], [1300, 400], [1210, 330], [tail[0] + 20, tail[1] - 40], tail], u);
      const b = buzz(8 * (1 - u));
      p = [p[0] + b[0], p[1] + b[1]];
    } else if (t < 3.22) {
      p = [tail[0], tail[1] - 3]; sit = true; ang = -2.6;
    } else if (t < 4.5) {
      const u = E.inOutSine(M.inv(3.22, 4.5, t));
      p = catmull([tail, [1160, 330], [1330, 250], [1460, 380], [1380, 440], [hgTop[0] - 30, hgTop[1] - 50], hgTop], u);
      const b = buzz(7 * Math.sin(Math.PI * u));
      p = [p[0] + b[0], p[1] + b[1]];
    } else if (t < 5.66) {
      p = hgTop; sit = true; ang = -0.4;
    } else {
      const u = E.inOutSine(M.inv(5.66, 8.7, t));
      p = catmull([hgTop, [1360, 380], [1150, 300], [980, 350], [900, 290], [1060, 220], [1400, 160], [1750, 90], [2080, 20]], u);
      const b = buzz(7);
      p = [p[0] + b[0], p[1] + b[1]];
    }
    if (!sit) {
      const q = flyAt(t + 0.02, tail, hgTop);
      if (q && !q.sit) ang = Math.atan2(q.y - p[1], q.x - p[0]);
    }
    return { x: p[0], y: p[1], ang, sit };
  }
  function drawFly(x, f, t) {
    x.save();
    x.translate(f.x, f.y);
    x.rotate(f.ang);
    x.scale(1.9, 1.9);
    if (f.sit) { ell(x, -2, 4, 11, 3); x.fillStyle = 'rgba(10,6,2,0.3)'; x.fill(); }
    x.strokeStyle = '#120c06';
    x.lineWidth = 0.9;
    const rub = f.sit ? Math.sin(t * 22) * 1.5 : 0;
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) {
      const bx = -2 + i * 3.5;
      x.beginPath();
      x.moveTo(bx, k * 1.5);
      x.lineTo(bx + (i - 1) * 4 - 1 + (i === 2 ? rub : 0), k * 6);
      x.lineTo(bx + (i - 1) * 6.5 - 2 + (i === 2 ? rub * 1.5 : 0), k * (f.sit ? 8 : 5));
      x.stroke();
    }
    if (!f.sit) {
      const ph = Math.sin(t * 210);
      for (const k of [-1, 1]) { ell(x, -3, k * (5 + 2 * ph), 9, 3.6, k * (0.55 + 0.35 * ph)); x.fillStyle = 'rgba(225,228,232,0.28)'; x.fill(); }
    } else {
      for (const k of [-1, 1]) {
        ell(x, -7, k * 3, 9.5, 3.4, k * 0.2); x.fillStyle = 'rgba(205,212,220,0.42)'; x.fill();
        x.strokeStyle = 'rgba(40,30,20,0.45)'; x.lineWidth = 0.5; x.stroke();
        sline(x, [[-1, k * 1.5], [-14, k * 4.6]], 'rgba(40,30,20,0.45)', 0.4);
      }
    }
    ell(x, -6, 0, 7, 4.4); x.fillStyle = rg(x, -6, -1, 0.5, 7, [[0, '#4a4234'], [1, '#0c0906']]); x.fill();
    ell(x, 1.5, 0, 4.4, 4); x.fillStyle = '#2a241c'; x.fill();
    sline(x, [[-1, -1.4], [4, -1.4]], 'rgba(170,160,140,0.6)', 0.6);
    sline(x, [[-1, 1.4], [4, 1.4]], 'rgba(170,160,140,0.6)', 0.6);
    ell(x, 6.2, 0, 2.8, 3.6); x.fillStyle = '#1a120c'; x.fill();
    for (const k of [-1, 1]) { ell(x, 6.8, k * 2, 1.9, 1.7); x.fillStyle = '#7a2614'; x.fill(); }
    ell(x, -7.5, -1.6, 1.4, 0.9); x.fillStyle = 'rgba(255,250,235,0.8)'; x.fill();
    x.restore();
  }

  // ------------------------------------------------------- the pelican ----
  const PLUME = { hi: '#f7efda', lit: '#ddd2b8', mid: '#8c826c', sh: '#2a241b', rf: '#4a4132' };
  const MAT = {
    body: PLUME, neck: PLUME, head: PLUME, lid: PLUME, thigh: PLUME,
    tail: { hi: '#e2d8c0', lit: '#bdb39b', mid: '#6e6553', sh: '#1e1a13' },
    crest: { hi: '#fff3cf', lit: '#eedfb4', mid: '#b09f78', sh: '#4a3f2e' },
    thighFar: { hi: '#a89e88', lit: '#8a806c', mid: '#5a5244', sh: '#221d15' },
    wing: { hi: '#f2e9d2', lit: '#d6cbb0', mid: '#857b65', sh: '#272118', rf: '#463d2e' },
    wingtip: { hi: '#6e655a', lit: '#38322b', mid: '#211d19', sh: '#0d0b09' },
    beak: { hi: '#ffe6a8', lit: '#efb458', mid: '#b86a2a', sh: '#4a2208', rf: '#7a3c14' },
    beakTip: { hi: '#ffbc90', lit: '#d8683a', mid: '#9a3e1c', sh: '#3e160a' },
    pouch: { hi: '#ffd890', lit: '#e8a04c', mid: '#a45a26', sh: '#3a1c08', rf: '#6a3a16' },
    leg: { hi: '#ffc486', lit: '#e08c44', mid: '#a0561e', sh: '#3a1c08' },
    legFar: { hi: '#c8864a', lit: '#9a5626', mid: '#6a3412', sh: '#240e04' },
    fish: { hi: '#f4f8f2', lit: '#bcc6c0', mid: '#6c7a76', sh: '#1c2624' },
    saddle: { hi: '#c88e5c', lit: '#7e4c28', mid: '#4a2a14', sh: '#180b04' },
    brass: { hi: '#fff0b8', lit: '#e0b65a', mid: '#9a6c22', sh: '#2e1c06' },
    eyeWhite: { hi: '#fff6d8', lit: '#eadcae', mid: '#b8a878', sh: '#6a5a38' },
  };
  MAT.foot = MAT.leg; MAT.footFar = MAT.legFar;
  MAT.hub = MAT.bell = MAT.pedal = MAT.brass;
  MAT.pedalFar = { hi: '#a08040', lit: '#6a4a18', mid: '#3a280a', sh: '#140c02' };
  const PLUMAGE = new Set(['body', 'neck', 'head', 'tail', 'thigh', 'wing', 'crest']);
  const CASTS = new Set(['wing', 'head', 'pouch', 'thigh', 'leg', 'foot', 'neck', 'wingtip']);
  const PLW = 1200, PLH = 800, POX = 320, POY = 640;
  let PLC = null, PLX = null, SHC = null, SHX = null;

  function oilFill(x, pts, m, hx = 0.3, hy = 0.25, rs = 1.05) {
    const b = G.bounds(pts);
    const R = Math.max(b.w, b.h) * rs + 4;
    C.path(x, pts, true);
    x.fillStyle = rg(x, b.x0 + b.w * hx, b.y0 + b.h * hy, 0, R, [[0, m.hi], [0.26, m.lit], [0.5, m.mid], [0.72, m.sh], [0.9, m.sh], [1, m.rf || m.sh]]);
    x.fill();
  }
  function castOn(x, pts, a = 1) {
    x.save();
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = '#1a1108';
    for (const [dx, dy, al] of [[4, 6, 0.13], [8, 11, 0.1], [13, 17, 0.07]]) {
      x.globalAlpha = al * a;
      x.save(); x.translate(dx, dy); C.path(x, pts, true); x.fill(); x.restore();
    }
    x.restore();
  }
  // contour runs whose outward normal faces direction d
  function edgeRuns(pts, d, thr, inset) {
    const n = pts.length, runs = [];
    let cur = [];
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n], o = pts[(i - 1 + n) % n];
      let nx = q[1] - o[1], ny = -(q[0] - o[0]);
      const dd = Math.hypot(nx, ny);
      if (dd < 1e-6) continue;
      nx /= dd; ny /= dd;
      if (G.pointInPoly(p[0] + nx * 2, p[1] + ny * 2, pts)) { nx = -nx; ny = -ny; }
      if (nx * d[0] + ny * d[1] > thr) cur.push([p[0] - nx * inset, p[1] - ny * inset]);
      else { if (cur.length > 3) runs.push(cur); cur = []; }
    }
    if (cur.length > 3) runs.push(cur);
    return runs;
  }
  function litEdge(x, pts, col, w, a, thr = 0.45, inset = 3, seed = 0, d = L) {
    let s = seed;
    for (const r of edgeRuns(pts, d, thr, inset)) impasto(x, r, w, col, a, s++);
  }
  function featherStrokes(x, pts, m, seed, n, ang, len, wide = 4) {
    const b = G.bounds(pts), r = PEL.rng(seed);
    x.save();
    C.path(x, pts, true);
    x.clip();
    for (let i = 0; i < n; i++) {
      const u = r(), v = r();
      const px = b.x0 + u * b.w, py = b.y0 + v * b.h;
      const k = M.clamp(1.15 - (u * 0.7 + v * 0.9));
      const a = ang + (r() - 0.5) * 0.5, l = len * (0.6 + r() * 0.8);
      const line = G.quad([px, py], [px + Math.cos(a) * l * 0.5 - Math.sin(a) * 3, py + Math.sin(a) * l * 0.5 + Math.cos(a) * 3], [px + Math.cos(a) * l, py + Math.sin(a) * l], 6);
      x.globalAlpha = 0.18 + 0.24 * r();
      brush(x, line, wide * (0.7 + r() * 0.7), k > 0.5 ? m.hi : k > 0.15 ? m.lit : m.mid, i + seed, 0.4, 0.4);
    }
    x.restore();
  }
  // rows of covert feathers: soft dark separations with a lit lip above each
  function coverts(x, pts) {
    const b = G.bounds(pts);
    x.save();
    C.path(x, pts, true);
    x.clip();
    for (let j = 0; j < 4; j++) {
      const y0 = b.y0 + 14 + j * 12;
      const line = [];
      for (let i = 0; i <= 10; i++) { const px = b.x1 - 10 - i * (b.w - 20) / 10; line.push([px, y0 + i * (2 + j) + Math.sin(i * 2.3 + j) * 2]); }
      x.globalAlpha = 0.3;
      brush(x, line.map(([a, c]) => [a, c + 3]), 4, '#3a3024', j, 0.3, 0.6);
      x.globalAlpha = 0.35;
      brush(x, line, 3, '#fbf3dc', j + 5, 0.3, 0.6);
    }
    x.restore();
  }
  function makeBrushTex() {
    const c = C.make(PLW, PLH), x = c.getContext('2d');
    const r = PEL.rng(1651);
    for (let i = 0; i < 2600; i++) {
      const px = r() * PLW, py = r() * PLH, a = -0.75 + (r() - 0.5) * 0.9, l = 14 + r() * 44;
      const line = G.quad([px, py], [px + Math.cos(a) * l * 0.5 + 2, py + Math.sin(a) * l * 0.5 - 2], [px + Math.cos(a) * l, py + Math.sin(a) * l], 6);
      x.globalAlpha = 0.04 + r() * 0.06;
      brush(x, line, 3 + r() * 7, r() < 0.55 ? '#fff4dc' : '#3a2a18', i, 0.35, 0.5);
    }
    return c;
  }
  let BRUSHTEX = null;
  function brassLine(x, pts, w, closed) {
    sline(x, pts, '#2a1a06', w + 1.6, closed);
    sline(x, pts, '#8e6420', w * 0.82, closed);
    x.save();
    x.translate(L[0] * w * 0.22, L[1] * w * 0.22);
    sline(x, pts, '#d8ae58', w * 0.42, closed);
    x.translate(L[0] * w * 0.12, L[1] * w * 0.12);
    sline(x, pts, 'rgba(255,246,206,0.9)', Math.max(0.8, w * 0.14), closed);
    x.restore();
  }
  function remiges(x, sh, hand, spread) {
    if (spread <= 0.02) return;
    const dx = hand[0] - sh[0], dy = hand[1] - sh[1], len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    let nx = -uy, ny = ux;
    if (ny < 0) { nx = -nx; ny = -ny; } // trailing edge hangs downward
    const N = 11;
    for (let i = 0; i < N; i++) {
      const f = 0.32 + 0.68 * (i / (N - 1));
      const bx = sh[0] + dx * f, by = sh[1] + dy * f;
      const prim = i > 6;
      const fl = (prim ? 70 + (i - 6) * 8 : 52 + i * 3) * spread;
      const a = Math.atan2(ny, nx) - (prim ? (i - 6) * 0.22 : 0) - 0.35;
      const tip = [bx + Math.cos(a) * fl - ux * 10, by + Math.sin(a) * fl - uy * 10];
      const line = G.quad([bx, by], [(bx + tip[0]) / 2 + ux * 4, (by + tip[1]) / 2 + uy * 4], tip, 8);
      brush(x, line.map(([p, q]) => [p + 3, q + 4]), 15, 'rgba(10,6,2,0.35)', i, 0.15, 0.2);
      brush(x, line, 15, i % 2 ? '#1c1814' : '#25201b', i + 3, 0.12, 0.25);
      sline(x, line.slice(1, 7), 'rgba(140,128,110,0.5)', 1.1);
      if (i < 6) impasto(x, line.slice(1, 6).map(([p, q]) => [p - 3, q - 2]), 2, '#8a8070', 0.5, i + 40);
    }
  }
  function paintPelican(ctx, o) {
    const { parts, info } = PEL.pelican.parts(o);
    const x = PLX;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, PLW, PLH);
    x.setTransform(1, 0, 0, 1, POX, POY);
    x.lineJoin = 'round';
    x.lineCap = 'round';
    let wingN = 0;
    for (let p of parts) {
      const r = p.role;
      if (r === 'bodyShade' || r === 'featherLine') continue;
      if (p.line) {
        if (r === 'frame' || r === 'bar' || r === 'crank' || r === 'crankFar' || r === 'chainring' || r === 'rack') { brassLine(x, p.pts, p.w * (r === 'frame' ? 1.15 : 1), !!p.closed); continue; }
        if (r === 'saddle') { brassLine(x, p.pts, p.w * 0.9, false); continue; }
        if (r === 'tire') {
          sline(x, p.pts, '#171310', p.w + 1, true);
          const b = G.bounds(p.pts), cx = b.x0 + b.w / 2, cy = b.y0 + b.h / 2, R = b.w / 2;
          x.beginPath(); x.arc(cx, cy, R + 1, Math.PI * 1.02, Math.PI * 1.55); x.strokeStyle = 'rgba(170,150,120,0.5)'; x.lineWidth = 2; x.stroke();
          x.beginPath(); x.arc(cx, cy, R - 2, Math.PI * 0.05, Math.PI * 0.45); x.strokeStyle = 'rgba(120,100,80,0.25)'; x.lineWidth = 1.6; x.stroke();
          continue;
        }
        if (r === 'rim') {
          sline(x, p.pts, '#3a2210', 6.5, true);
          sline(x, p.pts, '#7a4c28', 3.6, true);
          const b = G.bounds(p.pts), cx = b.x0 + b.w / 2, cy = b.y0 + b.h / 2, R = b.w / 2;
          x.beginPath(); x.arc(cx, cy, R - 1, Math.PI * 1.05, Math.PI * 1.5); x.strokeStyle = 'rgba(240,200,150,0.65)'; x.lineWidth = 1.3; x.stroke();
          continue;
        }
        if (r === 'spoke') { sline(x, p.pts, 'rgba(186,146,70,0.85)', 1.2); continue; }
        if (r === 'chain') { sline(x, p.pts, '#2a2014', 2.6); x.setLineDash([2, 3]); sline(x, p.pts, 'rgba(220,190,120,0.5)', 1.2); x.setLineDash([]); continue; }
        if (r === 'eyeLine') { sline(x, p.pts, '#140c06', p.w * 0.8); continue; }
        if (r === 'beakLine') { sline(x, p.pts, 'rgba(90,44,12,0.7)', 1.6); continue; }
        if (r === 'pouchLine') { sline(x, p.pts, 'rgba(110,60,20,0.45)', 1.6); continue; }
        sline(x, p.pts, '#3a2a14', p.w, !!p.closed);
        continue;
      }
      // ---- filled parts
      const m = MAT[r];
      if (r === 'wing') wingN++;
      if (r === 'wing' && wingN === 2) {
        // the arm: unfold black flight feathers when it reaches far
        const sh = M.mix2(p.pts[0], p.pts[p.pts.length - 1], 0.5);
        const reach = Math.hypot(info.hand[0] - sh[0], info.hand[1] - sh[1]);
        const spread = M.clamp((reach - 130) / 140);
        remiges(x, sh, info.hand, spread);
        if (spread > 0) {
          const hd = info.hand, mid = M.mix2(sh, hd, 0.45), ux = (hd[0] - sh[0]) / reach, uy = (hd[1] - sh[1]) / reach;
          const el = [mid[0] + uy * 26 * spread, mid[1] - Math.abs(ux) * 26 * spread - 8];
          p = { ...p, pts: G.tube(G.spline([sh, el, hd], 8), (u) => (30 + 16 * spread) * (1 - u) + (14 + 6 * spread) * u) };
        }
      }
      if (CASTS.has(r)) castOn(x, p.pts, r === 'wingtip' ? 0.6 : 1);
      if (r === 'eyeWhite') { oilFill(x, p.pts, m, 0.3, 0.2); continue; }
      if (r === 'pupil') { C.path(x, p.pts, true); x.fillStyle = '#0c0805'; x.fill(); continue; }
      if (r === 'glint') { const b = G.bounds(p.pts); windowGlint(x, b.x0 + b.w / 2, b.y0 + b.h / 2, 3.6, 0.95); continue; }
      if (r === 'fish') {
        oilFill(x, p.pts, MAT.fish, 0.3, 0.1);
        x.save(); C.path(x, p.pts, true); x.clip();
        const b = G.bounds(p.pts);
        x.fillStyle = 'rgba(70,110,104,0.35)'; x.fillRect(b.x0, b.y0 + b.h * 0.2, b.w, b.h * 0.18);
        x.strokeStyle = 'rgba(40,50,48,0.35)'; x.lineWidth = 0.8;
        for (let i = 0; i < 6; i++) sline(x, [[b.x0 + b.w * 0.2, b.y0 + b.h * (0.2 + i * 0.12)], [b.x1, b.y0 + b.h * (0.1 + i * 0.16)]], 'rgba(40,50,48,0.3)', 0.8);
        x.restore();
        litEdge(x, p.pts, '#ffffff', 2, 0.6, 0.5, 2, 5);
        continue;
      }
      if (!m) { C.path(x, p.pts, true); x.fillStyle = '#3a2a1a'; x.fill(); continue; }
      if (r === 'pouch') {
        x.save();
        x.globalAlpha = 0.86;
        oilFill(x, p.pts, m, 0.25, 0.15, 1.1);
        x.restore();
        if (info.fishBody) {
          x.save(); C.path(x, p.pts, true); x.clip();
          C.path(x, info.fishBody, true); x.fillStyle = 'rgba(90,60,40,0.22)'; x.fill();
          x.restore();
        }
        litEdge(x, p.pts, '#f6d498', 3, 0.4, 0.55, 3, 61, [0.15, 0.99]); // light bounced up from the cloth
        litEdge(x, p.pts, '#fff0c8', 2.6, 0.6, 0.6, 2, 62);
        continue;
      }
      if (r === 'beak') {
        oilFill(x, p.pts, m, 0.25, 0.0, 1.0);
        litEdge(x, p.pts, '#fff4d8', 2.6, 0.9, 0.35, 2, 70);
        continue;
      }
      if (r === 'beakTip') {
        oilFill(x, p.pts, m, 0.3, 0.2);
        const b = G.bounds(p.pts);
        windowGlint(x, b.x0 + b.w * 0.4, b.y0 + b.h * 0.35, 4.5, 0.95, -0.4);
        continue;
      }
      if (r === 'hub' || r === 'bell' || r === 'pedal' || r === 'pedalFar') {
        oilFill(x, p.pts, m, 0.3, 0.25);
        const b = G.bounds(p.pts);
        if (r === 'bell' || (r === 'hub' && b.w > 10)) windowGlint(x, b.x0 + b.w * 0.32, b.y0 + b.h * 0.3, r === 'bell' ? 4.6 : 3.4, 0.95);
        continue;
      }
      if (r === 'saddle') {
        oilFill(x, p.pts, m, 0.3, 0.1);
        litEdge(x, p.pts, '#e0a878', 2.4, 0.7, 0.5, 2, 80);
        continue;
      }
      oilFill(x, p.pts, m, r === 'neck' ? 0.2 : 0.3, r === 'neck' ? 0.2 : 0.22);
      if (PLUMAGE.has(r)) {
        const b = G.bounds(p.pts);
        const isWing = r === 'wing';
        featherStrokes(x, p.pts, m, r.length * 31 + wingN, Math.min(80, Math.round((b.w * b.h) / (isWing ? 150 : 230))), r === 'neck' ? -1.25 : r === 'head' ? 3.3 : isWing && wingN === 2 ? Math.atan2(info.hand[1] - p.pts[0][1], info.hand[0] - p.pts[0][0]) : 2.95, r === 'neck' ? 30 : isWing ? 34 : 24, r === 'head' ? 2.6 : isWing ? 5 : 4.5);
        if (isWing && wingN === 1) coverts(x, p.pts);
        if (r === 'head' || r === 'neck' || r === 'body' || r === 'crest') litEdge(x, p.pts, '#fbf4e2', r === 'head' ? 2.8 : 3.6, 0.7, 0.55, 3, r.length * 7 + wingN);
      } else if (r === 'leg' || r === 'foot' || r === 'thighFar') {
        litEdge(x, p.pts, '#ffd8a8', 1.8, 0.55, 0.5, 1.5, 90);
      } else if (r === 'wingtip') {
        litEdge(x, p.pts, '#8a8070', 1.6, 0.6, 0.4, 1.5, 95);
      }
    }
    // window glints on the brass frame
    for (const q of [[96, -200], [-44, -194], [20, -191], [104, -233]]) windowGlint(x, q[0] - 1, q[1] - 2, 3.4, 0.9);
    // the light falls off away from the window
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.drawImage(BRUSHTEX, 0, 0);
    x.fillStyle = rg(x, POX - 70, POY - 500, 70, 640, [[0, 'rgba(255,236,190,0.07)'], [0.38, 'rgba(0,0,0,0)'], [0.72, 'rgba(16,9,3,0.42)'], [1, 'rgba(10,6,2,0.74)']]);
    x.fillRect(0, 0, PLW, PLH);
    x.globalCompositeOperation = 'source-over';
    // cast shadow on the cloth (projected silhouette, soft)
    const sx = SHX;
    sx.setTransform(1, 0, 0, 1, 0, 0);
    sx.clearRect(0, 0, 300, 80);
    sx.setTransform(0.25, 0, -0.14, 0.04, 75, 64);
    sx.fillStyle = '#000';
    sx.strokeStyle = '#000';
    for (const p of parts) {
      if (p.fill) { C.path(sx, p.pts, true); sx.fill(); }
      else if (p.line && p.role !== 'spoke') { sx.lineWidth = p.w + 2; C.path(sx, p.pts, !!p.closed); sx.stroke(); }
    }
    sx.setTransform(1, 0, 0, 1, 0, 0);
    sx.globalCompositeOperation = 'destination-in';
    sx.fillStyle = lg(sx, 0, 40, 0, 66, [[0, 'rgba(0,0,0,0.25)'], [1, 'rgba(0,0,0,1)']]);
    sx.fillRect(0, 0, 300, 80);
    sx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.globalAlpha = 0.62;
    ctx.drawImage(SHC, o.x - 300, o.y - 256, 1200, 320);
    ctx.globalAlpha = 1;
    for (const hx of [-122, 122]) shadowEll(ctx, o.x + hx + 8, o.y + 1, 46, 6, 0.75);
    ctx.restore();
    ctx.drawImage(PLC, o.x - POX, o.y - POY);
    return info;
  }

  // ------------------------------------------------------- choreography ---
  function handTarget(t, X, hg) {
    const grip = [X + 114, AY - 224];
    const wind = [X + 25, AY - 468], hit = [X + 344, AY - 322], ctrl = [X + 230, AY - 440];
    if (t >= 3.0 && t < 4.35) {
      if (t < 3.16) return M.mix2(grip, wind, E.outCubic(M.inv(3.0, 3.16, t)));
      if (t < T_HIT) { const u = E.inQuad(M.inv(3.16, T_HIT, t)), v = 1 - u; return [v * v * wind[0] + 2 * v * u * ctrl[0] + u * u * hit[0], v * v * wind[1] + 2 * v * u * ctrl[1] + u * u * hit[1]]; }
      const ft = [X + 380, AY - 282];
      if (t < 3.5) return M.mix2(hit, ft, E.outCubic(M.inv(T_HIT, 3.5, t)));
      if (t < 3.9) return [ft[0] - 6 * M.inv(3.5, 3.9, t), ft[1] + 4 * M.inv(3.5, 3.9, t)];
      return M.mix2([ft[0] - 6, ft[1] + 4], grip, E.inOutCubic(M.inv(3.9, 4.35, t)));
    }
    if (t >= 5.3 && t < 6.7) {
      const corner = (ph) => { const c = Math.cos(ph), s = Math.sin(ph), q = [-70, -116]; return [hg[0] + q[0] * c - q[1] * s, hg[1] - hgLift(Math.min(t, 5.95)) + q[0] * s + q[1] * c]; };
      if (t < 5.7) return M.mix2(grip, corner(0), E.inOutCubic(M.inv(5.3, 5.7, t)));
      if (t < T_FLIP0) return corner(0);
      if (t < 5.95) return corner(hgFlip(t));
      return M.mix2(corner(hgFlip(5.95)), grip, E.inOutCubic(M.inv(5.95, 6.7, t)));
    }
    return null;
  }

  PEL.scene({
    id: 'dutch',
    year: 1650,
    place: '荷兰黄金时代 · 静物画',
    placeEn: 'Dutch Golden Age · Still Life',
    fresh: 43,
    hudDark: false,
    transitionIn: 'wipe',
    init() {
      WALL = makeWall();
      PANO = makePano();
      OVER = makeOverlay();
      CRACK = makeCracks();
      ROEMER = makeRoemer();
      BRUSHTEX = makeBrushTex();
      PLC = C.make(PLW, PLH);
      PLX = PLC.getContext('2d');
      SHC = C.make(300, 80);
      SHX = SHC.getContext('2d');
    },
    render(ctx, t) {
      const start = this.start;
      const sc = scrollAt(t);
      ctx.save();
      ctx.drawImage(WALL, -Math.round(sc * WALLK) - 40, 0);
      ctx.fillStyle = rg(ctx, 420, 120, 0, 1300, [[0, 'rgba(150,124,84,0.26)'], [0.45, 'rgba(110,90,60,0.08)'], [1, 'rgba(0,0,0,0)']]);
      ctx.fillRect(0, 0, W, 700);
      ctx.drawImage(PANO, -OX - sc, 0);
      drawSmoke(ctx, t, -sc);
      // ---- pelican pose
      const X = pelX(t);
      const hgS = [HX - sc, HY];
      const o = { x: X, y: AY, s: 1, crank: PEL.crankAt(start + rideT(t)), fish: 'herring' };
      const stopK = M.smooth(2.9, 3.3, t) * (1 - M.smooth(6.05, 6.45, t));
      o.footDown = stopK;
      const hand = handTarget(t, X, hgS);
      if (hand) o.hand = [hand[0] - X, hand[1] - AY];
      o.lean = 0.07 * M.pulse(t, 3.3, 0.3) + 0.1 * M.smooth(5.3, 5.7, t) * (1 - M.smooth(5.95, 6.6, t)) - 0.05 * M.pulse(t, 3.75, 0.2);
      o.headTilt = 0.1 * M.smooth(2.45, 2.7, t) * (1 - M.smooth(3.05, 3.2, t)) - 0.06 * M.pulse(t, 3.72, 0.25);
      let eye = 'open', look = [0, 0];
      const pre = PEL.pelican.parts(o).info;
      const tailL = M.mix2(pre.fishTail[0], pre.fishTail[1], 0.5);
      const tail = PEL.pelican.toScreen(o, tailL);
      const hgTop = [hgS[0] + 6, HY - 128];
      const fly = flyAt(t, tail, hgTop);
      const eyeS = PEL.pelican.toScreen(o, pre.eye);
      const lookAt = (p) => { const dx = p[0] - eyeS[0], dy = p[1] - eyeS[1], d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
      if (fly && t > 2.0 && t < 3.3) { look = lookAt([fly.x, fly.y]); if (t > 2.75) eye = 'angry'; }
      if (t >= 3.3 && t < 4.4) { eye = 'wide'; look = [1, 0.7]; }
      if (t >= 4.4 && t < 5.4) { look = lookAt([hgS[0], HY]); eye = t > 4.95 ? 'half' : 'open'; }
      if (t >= 5.4 && t < 6.15) { look = lookAt([hgS[0], HY - 60]); }
      if (t >= 6.15 && t < 7.9) eye = 'happy';
      o.eye = eye; o.look = look;
      o.blink = M.pulse(t, 1.0, 0.07) + M.pulse(t, 8.25, 0.07);
      o.bell = t > 7.2 && t < 7.65 ? 1 - (t - 7.2) / 0.45 : 0;
      // ---- props behind the pelican
      drawHourglass(ctx, t, hgS[0]);
      drawLabel(ctx, t, LBX - sc);
      drawSpill(ctx, t, RX - sc);
      drawRoemer(ctx, t, RX - sc);
      paintPelican(ctx, o);
      if (fly) drawFly(ctx, fly, t);
      // ---- the painting's surface
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(OVER, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(CRACK, 0, 0);
      ctx.restore();
    },
    cues: [
      { t: 2.1, sfx: 'buzz' },
      { t: 3.15, sfx: 'swish', gain: 0.6 },
      { t: 3.3, sfx: 'buzz', gain: 0.4 },
      { t: 3.62, sfx: 'crash', gain: 0.5 },
      { t: 3.68, sfx: 'splash', gain: 0.5 },
      { t: 5.82, sfx: 'swish' },
      { t: 6.15, sfx: 'pop' },
      { t: 7.2, sfx: 'bell' },
    ],
  });
  let WALL = null, PANO = null, OVER = null, CRACK = null;
})();
