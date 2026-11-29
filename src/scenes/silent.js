// ============================================================================
// 1925 · The Silent Film Era — an orthochromatic slapstick two-reeler.
// 16 fps cadence (slightly undercranked), intertitle cards with art-deco
// borders, grain, flicker, scratches, dust, gate weave, halation, vignette and
// the rounded gate of the projector. The pelican is "photographed": greyscale
// modelling, ortho response (orange beak and legs go dark, the white plumage
// blooms), shot under the same grain as everything else.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = 1920, H = 1080, TAU = Math.PI * 2;
  const FPS = 16;

  // ----------------------------------------------------------------- timing
  // pedal-time: rides, brakes 4.2→5.0 for the policeman, stands, rings the
  // bell at 7.2, pushes off 7.6→8.8. Lost time = 3.6 s = 3 pedal revolutions.
  const V = 200;
  function P(t) {
    if (t <= 4.2) return t;
    if (t <= 5.0) { const u = t - 4.2; return 4.2 + u - (u * u) / 1.6; }
    if (t <= 7.6) return 4.6;
    if (t <= 8.8) { const u = t - 7.6; return 4.6 + (u * u) / 2.4; }
    return 5.2 + (t - 8.8);
  }
  const XP = (t) => 820 + V * (P(t) + 0.6); // pelican world x
  const CAM_STATIC = V * (2.6 + 0.6); // 640: camera holds still after the first card
  function cam(t) {
    if (t < 1.4) return V * (P(t) + 0.6); // tracking shot
    if (t < 7.4) return CAM_STATIC; // static camera: the gag is staged in one frame
    if (t < 8.9) { // pan to catch up with the rider
      const u = (t - 7.4) / 1.5, p0 = CAM_STATIC, p1 = XP(8.9) - 820, m1 = V * 1.5;
      return (2 * u * u * u - 3 * u * u + 1) * p0 + (-2 * u * u * u + 3 * u * u) * p1 + (u * u * u - u * u) * m1;
    }
    return XP(t) - 820;
  }
  const SW = Math.ceil(W + V * 7.3) + 40; // world strip width
  const SIDE = 720, CURB = 806, GUTTER = 830; // sidewalk top, curb edge, street

  // ------------------------------------------------------------- helpers ---
  // every value goes through the orthochromatic S-curve and the sepia toning
  // of the print (baked here instead of costly full-frame blend passes)
  const gs = (v, a = 1) => {
    v = M.clamp(v);
    const o = v < 0.5 ? 2 * v * v : 1 - 2 * (1 - v) * (1 - v);
    const u = 0.5 * v + 0.5 * o;
    const r = Math.round(Math.max(23, 245 * u)), g = Math.round(Math.max(17, 231 * u)), b = Math.round(Math.max(11, 208 * u));
    return a >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
  };
  function fillP(c, pts, col) { C.path(c, pts, true); c.fillStyle = col; c.fill(); }
  function strokeP(c, pts, col, w, closed) {
    C.path(c, pts, !!closed);
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.stroke();
  }
  function ell(c, x, y, rx, ry, rot, col) {
    c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); c.fillStyle = col; c.fill();
  }
  function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  // photographic modelling: a value gradient across the shape (key light from the upper left)
  function gfill(c, pts, v, k = 0.12, dir = 1) {
    const b = G.bounds(pts);
    const g = c.createLinearGradient(b.x0 + (dir < 0 ? b.w : 0), b.y0, b.x0 + (dir < 0 ? 0 : b.w) * 0.9 + (dir < 0 ? b.w * 0.1 : 0), b.y1);
    g.addColorStop(0, gs(v + k));
    g.addColorStop(1, gs(v - k));
    fillP(c, pts, g);
  }
  const tubeP = (line, w0, w1) => G.tube(line, (u) => w0 + (w1 - w0) * u);
  const limb = (pts, w0, w1, n = 6) => tubeP(G.spline(pts, n), w0, w1);
  function txt(c, s, x, y, size, col, o = {}) {
    T.draw(c, s, x, y, { size, color: col, font: o.font || 'serif', weight: o.weight || 700, align: o.align || 'center', base: o.base || 'middle', spacing: o.spacing || 0, alpha: o.alpha == null ? 1 : o.alpha });
  }

  // ============================================================ THE STREET ==
  function brickTile(tone, seed) {
    const tw = 240, th = 120, c = C.make(tw, th), x = c.getContext('2d');
    rect(x, 0, tw, th, gs(tone + 0.12)); // mortar
    const r = PEL.rng(seed);
    const bh = 15, bw = 40;
    for (let row = 0; row < th / bh; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let col = -1; col < tw / bw + 1; col++) {
        const v = tone + (r() - 0.5) * 0.1;
        const bx = col * bw + off, by = row * bh;
        rect(x, bx + 1.5, by + 1.5, bw - 3, bh - 3, gs(v));
        rect(x, bx + 1.5, by + 1.5, bw - 3, 2, gs(v + 0.05, 0.7));
        rect(x, bx + 1.5, by + bh - 3.5, bw - 3, 2, gs(v - 0.06, 0.7));
      }
    }
    const img = x.getImageData(0, 0, tw, th), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (r() - 0.5) * 18;
      d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  function windowPane(c, x, y, w, h, o = {}) {
    // frame, dark glass with a sky reflection streak, sash bars
    rect(c, x - 8, y - 8, w + 16, h + 16, gs(o.frame != null ? o.frame : 0.78));
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, gs(0.32)); g.addColorStop(0.45, gs(0.14)); g.addColorStop(1, gs(0.08));
    rect(c, x, y, w, h, g);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    fillP(c, [[x + w * 0.15, y], [x + w * 0.38, y], [x + w * 0.05, y + h], [x - w * 0.18, y + h]], gs(0.55, 0.35));
    if (o.curtain) {
      fillP(c, [[x, y], [x + w * 0.3, y], [x + w * 0.18, y + h * 0.7], [x, y + h * 0.9]], gs(0.82, 0.9));
      fillP(c, [[x + w, y], [x + w * 0.7, y], [x + w * 0.82, y + h * 0.7], [x + w, y + h * 0.9]], gs(0.8, 0.9));
    }
    if (o.shade) rect(c, x, y, w, h * o.shade, gs(0.7));
    c.restore();
    rect(c, x + w / 2 - 3, y, 6, h, gs(0.7));
    if (!o.noBar) rect(c, x, y + h * 0.48, w, 6, gs(0.7));
    // sill + lintel with a cast shadow below the lintel
    rect(c, x - 14, y + h + 8, w + 28, 10, gs(0.82));
    rect(c, x - 14, y + h + 18, w + 28, 6, gs(0.2, 0.5));
    rect(c, x - 12, y - 24, w + 24, 16, gs(0.74));
    rect(c, x - 8, y - 8, w + 16, 7, gs(0.15, 0.45));
  }
  function awning(c, x0, x1, y, drop, stripes, tone) {
    // striped canvas awning seen from the side-front, scalloped valance
    const n = stripes, sw = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * sw, b = a + sw;
      fillP(c, [[a, y], [b, y], [b + 6, y + drop], [a + 6, y + drop]], gs(i % 2 ? tone : 0.9));
    }
    const g = c.createLinearGradient(0, y, 0, y + drop);
    g.addColorStop(0, gs(0, 0.35)); g.addColorStop(1, gs(0, 0));
    rect(c, x0, y, x1 - x0 + 6, drop, g);
    for (let i = 0; i < n; i++) {
      const a = x0 + 6 + i * sw;
      fillP(c, G.ellipse(a + sw / 2, y + drop, sw / 2, 16, 0, 10, 0, Math.PI).concat([[a, y + drop]]), gs(i % 2 ? tone - 0.05 : 0.86));
    }
    // shadow cast on the wall/shopfront below
    const sg = c.createLinearGradient(0, y + drop, 0, y + drop + 90);
    sg.addColorStop(0, gs(0, 0.45)); sg.addColorStop(1, gs(0, 0));
    rect(c, x0 + 20, y + drop + 10, x1 - x0, 90, sg);
  }
  function sign(c, x, y, w, h, text, o = {}) {
    rect(c, x - 6, y - 6, w + 12, h + 12, gs(o.edge != null ? o.edge : 0.75));
    rect(c, x, y, w, h, gs(o.bg != null ? o.bg : 0.12));
    rect(c, x + 6, y + 6, w - 12, 3, gs(o.bg != null ? o.bg + 0.15 : 0.3));
    txt(c, text, x + w / 2, y + h / 2 + 3, o.size || h * 0.6, gs(o.fg != null ? o.fg : 0.92), { spacing: o.spacing || 6, weight: 900 });
    rect(c, x - 6, y + h + 6, w + 12, 8, gs(0, 0.35));
  }
  function cornice(c, x0, x1, y, tone) {
    rect(c, x0 - 10, y, x1 - x0 + 20, 26, gs(tone + 0.1));
    rect(c, x0 - 16, y - 14, x1 - x0 + 32, 16, gs(tone + 0.18));
    for (let x = x0; x < x1; x += 22) rect(c, x, y + 26, 12, 12, gs(tone + 0.06));
    rect(c, x0 - 10, y + 38, x1 - x0 + 20, 10, gs(0, 0.4));
  }
  function building(c, x0, x1, kind) {
    const tones = { fish: 0.36, cafe: 0.5, barber: 0.3, bank: 0.62, theatre: 0.4, hotel: 0.44 };
    const tone = tones[kind];
    if (kind === 'bank') {
      // limestone: ashlar courses
      rect(c, x0, 0, x1 - x0, SIDE, gs(tone));
      for (let y = 20; y < SIDE; y += 46) rect(c, x0, y, x1 - x0, 3, gs(tone - 0.12));
      for (let y = 20; y < SIDE; y += 92) for (let x = x0 + (y % 184 ? 60 : 0); x < x1; x += 120) rect(c, x, y, 3, 46, gs(tone - 0.1));
    } else {
      const pat = c.createPattern(brickTile(tone, x0 | 0), 'repeat');
      c.fillStyle = pat;
      c.fillRect(x0, 0, x1 - x0, SIDE);
    }
    // weathering: soot streaks and a soft fall-off toward the top
    const g = c.createLinearGradient(0, 0, 0, SIDE);
    g.addColorStop(0, gs(0, 0.28)); g.addColorStop(0.4, gs(0, 0)); g.addColorStop(1, gs(0, 0.12));
    rect(c, x0, 0, x1 - x0, SIDE, g);
    const r = PEL.rng(x0 | 0);
    for (let i = 0; i < 6; i++) {
      const sx = x0 + r() * (x1 - x0);
      const sg = c.createLinearGradient(0, 60, 0, 300 + r() * 200);
      sg.addColorStop(0, gs(0, 0.12)); sg.addColorStop(1, gs(0, 0));
      rect(c, sx, 60, 10 + r() * 30, 400, sg);
    }
    // pilasters at the edges
    rect(c, x0, 0, 18, SIDE, gs(tone + 0.14));
    rect(c, x1 - 18, 0, 18, SIDE, gs(tone + 0.06));
    rect(c, x1 - 4, 0, 4, SIDE, gs(0.05, 0.6));
    cornice(c, x0, x1, 36, tone);
    // upper-floor windows
    const nW = Math.max(2, Math.round((x1 - x0) / 190));
    const ww = kind === 'bank' ? 70 : 84, wh = kind === 'bank' ? 150 : 120;
    for (let i = 0; i < nW; i++) {
      const wx = x0 + ((i + 0.5) / nW) * (x1 - x0) - ww / 2;
      windowPane(c, wx, 120, ww, wh, { curtain: (i + (x0 | 0)) % 3 === 0, shade: (i % 2) * 0.3 });
    }
  }
  function fishMarket(c, x0, x1) {
    building(c, x0, x1, 'fish');
    // fire escape zig-zag
    const fx = x0 + 140;
    for (let y = 100; y < 300; y += 100) {
      rect(c, fx - 60, y + 90, 300, 6, gs(0.08));
      for (let k = 0; k < 16; k++) rect(c, fx - 60 + k * 19, y + 70, 2, 22, gs(0.1));
      strokeP(c, [[fx - 50, y + 94], [fx + 200, y - 6]], gs(0.1), 4);
    }
    sign(c, x0 + 90, 300, x1 - x0 - 180, 70, 'FISH MARKET', { size: 50, spacing: 10 });
    // shopfront
    rect(c, x0 + 30, 390, x1 - x0 - 60, 330, gs(0.2));
    awning(c, x0 + 40, x1 - 40, 392, 70, 16, 0.32);
    const wx = x0 + 70, ww = x1 - x0 - 300;
    windowPane(c, wx, 480, ww, 190, { frame: 0.7, noBar: true });
    // fish hanging in the window, and a slab of ice
    for (let i = 0; i < 9; i++) {
      const fx2 = wx + 40 + i * (ww - 80) / 8, fy = 500;
      strokeP(c, [[fx2, 484], [fx2, fy]], gs(0.6), 1.5);
      const len = 60 + (i % 3) * 14;
      fillP(c, G.spline([[fx2, fy], [fx2 + 9, fy + len * 0.4], [fx2, fy + len], [fx2 - 9, fy + len * 0.4]], 5, true), gs(0.62 + (i % 2) * 0.1));
      fillP(c, [[fx2, fy + len], [fx2 + 10, fy + len + 14], [fx2 - 10, fy + len + 14]], gs(0.5));
    }
    rect(c, wx, 640, ww, 30, gs(0.85));
    txt(c, 'FRESH  DAILY', wx + ww / 2, 600, 30, gs(0.9, 0.85), { spacing: 8 });
    // door
    rect(c, x1 - 200, 470, 110, 250, gs(0.14));
    rect(c, x1 - 190, 484, 90, 120, gs(0.3));
    ell(c, x1 - 110, 610, 5, 5, 0, gs(0.8));
    // crates of fish on the pavement
    for (let k = 0; k < 2; k++) {
      const cx = x0 + 120 + k * 120;
      rect(c, cx, 664, 100, 50, gs(0.58));
      for (let s = 0; s < 3; s++) rect(c, cx, 668 + s * 16, 100, 3, gs(0.4));
      for (let f = 0; f < 5; f++) ell(c, cx + 14 + f * 18, 662, 12, 5, 0.3, gs(0.75));
    }
  }
  function cafe(c, x0, x1) {
    building(c, x0, x1, 'cafe');
    sign(c, x0 + 120, 300, x1 - x0 - 240, 70, 'CAFÉ', { size: 54, spacing: 22, bg: 0.86, fg: 0.1, edge: 0.2 });
    rect(c, x0 + 30, 390, x1 - x0 - 60, 330, gs(0.24));
    awning(c, x0 + 40, x1 - 40, 392, 74, 12, 0.18);
    windowPane(c, x0 + 70, 490, 240, 180, { frame: 0.75, curtain: true, noBar: true });
    txt(c, 'LUNCH  25¢', x0 + 190, 600, 28, gs(0.9, 0.85), { spacing: 4 });
    rect(c, x0 + 350, 470, 110, 250, gs(0.1));
    rect(c, x0 + 362, 484, 86, 140, gs(0.36));
    // a bentwood table and chair outside
    const tx = x1 - 120;
    ell(c, tx, 652, 40, 7, 0, gs(0.8));
    strokeP(c, [[tx, 656], [tx, 712]], gs(0.12), 5);
    strokeP(c, [[tx - 20, 714], [tx + 20, 714]], gs(0.12), 4);
    strokeP(c, G.spline([[tx + 60, 620], [tx + 52, 660], [tx + 56, 714]], 6), gs(0.1), 4);
    strokeP(c, [[tx + 30, 670], [tx + 60, 670]], gs(0.1), 4);
    strokeP(c, [[tx + 34, 670], [tx + 30, 714]], gs(0.1), 3);
  }
  function barber(c, x0, x1) {
    building(c, x0, x1, 'barber');
    sign(c, x0 + 70, 300, x1 - x0 - 140, 70, 'BARBER', { size: 50, spacing: 16 });
    rect(c, x0 + 30, 390, x1 - x0 - 60, 330, gs(0.18));
    windowPane(c, x0 + 150, 450, x1 - x0 - 230, 200, { frame: 0.8, noBar: true, shade: 0.2 });
    txt(c, 'SHAVE & HAIRCUT', x0 + 150 + (x1 - x0 - 230) / 2, 560, 26, gs(0.9, 0.9), { spacing: 3 });
    txt(c, '15¢', x0 + 150 + (x1 - x0 - 230) / 2, 600, 30, gs(0.9, 0.9));
    rect(c, x0 + 40, 460, 90, 260, gs(0.1));
  }
  function bank(c, x0, x1) {
    building(c, x0, x1, 'bank');
    rect(c, x0, 300, x1 - x0, 70, gs(0.7));
    txt(c, 'MERCHANTS  BANK', (x0 + x1) / 2, 338, 44, gs(0.18), { spacing: 10, weight: 900 });
    for (let i = 0; i < 4; i++) {
      const cx = x0 + 70 + i * ((x1 - x0 - 140) / 3);
      const g = c.createLinearGradient(cx - 22, 0, cx + 22, 0);
      g.addColorStop(0, gs(0.82)); g.addColorStop(0.5, gs(0.7)); g.addColorStop(1, gs(0.45));
      rect(c, cx - 22, 380, 44, 330, g);
      rect(c, cx - 30, 380, 60, 16, gs(0.8));
      rect(c, cx - 30, 700, 60, 20, gs(0.75));
    }
    rect(c, x0 + 150, 440, x1 - x0 - 300, 280, gs(0.12));
    rect(c, x0 + 170, 460, x1 - x0 - 340, 120, gs(0.25));
  }
  function crossStreet(c, x0, x1) {
    // a side street receding into haze
    rect(c, x0, 0, x1 - x0, SIDE, gs(0.86));
    const vx = (x0 + x1) / 2, vy = 560;
    for (let k = 0; k < 6; k++) {
      const s = 1 - k * 0.15;
      const bx = vx - 160 * s - 30, bw = 60 * s;
      rect(c, bx, vy - 420 * s, bw, 420 * s + 40, gs(0.66 + k * 0.035));
      rect(c, vx + 160 * s - 30 * s, vy - 380 * s, bw, 380 * s + 40, gs(0.62 + k * 0.035));
      for (let j = 0; j < 4; j++) {
        rect(c, bx + bw * 0.25, vy - 380 * s + j * 80 * s, bw * 0.4, 36 * s, gs(0.42 + k * 0.05));
      }
    }
    fillP(c, [[x0, SIDE], [x1, SIDE], [vx + 30, vy + 40], [vx - 30, vy + 40]], gs(0.58));
    // tiny distant figures + a trolley pole line
    strokeP(c, [[x0, 140], [vx, 380]], gs(0.2), 1.5);
    strokeP(c, [[x1, 140], [vx, 380]], gs(0.2), 1.5);
    for (const [fx, fy, s] of [[vx - 24, 560, 0.18], [vx + 18, 578, 0.22]]) {
      ell(c, fx, fy - 60 * s * 2.2, 5 * s * 3, 5 * s * 3, 0, gs(0.3));
      rect(c, fx - 6 * s * 3, fy - 52 * s * 2.2, 12 * s * 3, 46 * s * 2.6, gs(0.3));
    }
  }
  function theatre(c, x0, x1) {
    building(c, x0, x1, 'theatre');
    // marquee with bulbs
    const mx = x0 + 60, mw = x1 - x0 - 120;
    rect(c, mx, 250, mw, 120, gs(0.12));
    rect(c, mx + 10, 262, mw - 20, 96, gs(0.88));
    txt(c, 'BIJOU', mx + mw / 2, 236, 60, gs(0.92), { spacing: 24, weight: 900 });
    txt(c, 'TONIGHT', mx + mw / 2, 288, 26, gs(0.1), { spacing: 10 });
    txt(c, 'THE GREAT FISH CHASE', mx + mw / 2, 330, 40, gs(0.08), { spacing: 4, weight: 900 });
    for (let x = mx + 6; x < mx + mw; x += 18) { ell(c, x, 254, 4, 4, 0, gs(1)); ell(c, x, 366, 4, 4, 0, gs(1)); }
    rect(c, x0 + 30, 380, x1 - x0 - 60, 340, gs(0.16));
    for (let i = 0; i < 2; i++) {
      const px = x0 + 80 + i * (x1 - x0 - 300);
      rect(c, px, 440, 140, 200, gs(0.85));
      rect(c, px + 10, 450, 120, 180, gs(0.4));
      ell(c, px + 70, 520, 34, 40, 0, gs(0.8));
      txt(c, 'COMING', px + 70, 600, 20, gs(0.95), { spacing: 3 });
    }
    rect(c, x0 + (x1 - x0) / 2 - 90, 460, 180, 260, gs(0.08));
    rect(c, x0 + (x1 - x0) / 2 - 50, 520, 100, 70, gs(0.7));
    txt(c, 'TICKETS', x0 + (x1 - x0) / 2, 555, 18, gs(0.1), { spacing: 2 });
  }
  const LAMP_X = 1200, HYD_X = 790;
  function paintStreet(c) {
    rect(c, 0, 0, SW, H, gs(0.5));
    bank(c, 0, 560);
    crossStreet(c, 560, 760);
    fishMarket(c, 760, 1520);
    cafe(c, 1520, 2080);
    barber(c, 2080, 2560);
    rect(c, 2560, 0, 80, SIDE, gs(0.06)); // narrow gap/alley
    rect(c, 2575, 300, 50, 420, gs(0.2));
    theatre(c, 2640, SW);
    // posters pasted on the alley wall
    // ------- sidewalk ------
    const sg = c.createLinearGradient(0, SIDE, 0, CURB);
    sg.addColorStop(0, gs(0.6)); sg.addColorStop(1, gs(0.74));
    rect(c, 0, SIDE, SW, CURB - SIDE, sg);
    rect(c, 0, SIDE, SW, 8, gs(0.25, 0.7));
    for (let x = 0; x < SW; x += 150) strokeP(c, [[x, SIDE], [x - 40, CURB]], gs(0.45), 2);
    strokeP(c, [[0, SIDE + 40], [SW, SIDE + 40]], gs(0.55), 1.5);
    const r = PEL.rng(5);
    for (let i = 0; i < 400; i++) ell(c, r() * SW, SIDE + 10 + r() * 90, 2 + r() * 14, 1 + r() * 3, 0, gs(0.4 + r() * 0.3, 0.4));
    // curb
    rect(c, 0, CURB - 6, SW, 8, gs(0.86));
    rect(c, 0, CURB + 2, SW, 20, gs(0.46));
    rect(c, 0, CURB + 22, SW, 6, gs(0.1));
    // ------- street: granite setts + tram rails ------
    rect(c, 0, GUTTER, SW, H - GUTTER, gs(0.34));
    for (let y = GUTTER + 4, row = 0; y < H; row++) {
      const hh = 14 + (y - GUTTER) * 0.05;
      const bw = 34 + (y - GUTTER) * 0.1;
      for (let x = (row % 2) * bw * 0.5 - bw; x < SW + bw; x += bw) {
        const v = 0.32 + (r() - 0.5) * 0.12;
        c.beginPath(); c.ellipse(x + bw / 2, y + hh / 2, bw / 2 - 2, hh / 2 - 1.5, 0, 0, TAU);
        c.fillStyle = gs(v); c.fill();
        c.beginPath(); c.ellipse(x + bw / 2 - 2, y + hh / 2 - 2, bw / 2 - 6, hh / 2 - 5, 0, Math.PI, TAU);
        c.fillStyle = gs(v + 0.12, 0.6); c.fill();
      }
      y += hh;
    }
    for (const ry of [950, 1036]) {
      rect(c, 0, ry, SW, 10, gs(0.12));
      rect(c, 0, ry - 2, SW, 4, gs(0.86));
    }
    // manholes
    for (const mx of [1650, 2900]) { ell(c, mx, 900, 70, 12, 0, gs(0.2)); ell(c, mx, 898, 60, 9, 0, gs(0.35)); }
    // ------- street furniture ------
    // fire hydrant
    const hx = HYD_X;
    ell(c, hx + 16, CURB - 4, 40, 8, 0, gs(0, 0.35));
    rect(c, hx - 20, CURB - 18, 40, 14, gs(0.3));
    const hg = c.createLinearGradient(hx - 18, 0, hx + 18, 0);
    hg.addColorStop(0, gs(0.55)); hg.addColorStop(0.35, gs(0.72)); hg.addColorStop(1, gs(0.25));
    rect(c, hx - 16, CURB - 92, 32, 76, hg);
    fillP(c, G.ellipse(hx, CURB - 92, 18, 20, 0, 12, Math.PI, TAU), hg);
    rect(c, hx - 26, CURB - 70, 52, 14, gs(0.4));
    ell(c, hx, CURB - 116, 5, 5, 0, gs(0.5));
    // lamp post
    const lx = LAMP_X;
    const lg = c.createLinearGradient(lx - 10, 0, lx + 10, 0);
    lg.addColorStop(0, gs(0.4)); lg.addColorStop(0.4, gs(0.25)); lg.addColorStop(1, gs(0.04));
    fillP(c, [[lx - 30, CURB], [lx + 30, CURB], [lx + 22, CURB - 40], [lx + 12, CURB - 60], [lx + 8, CURB - 360], [lx - 8, CURB - 360], [lx - 12, CURB - 60], [lx - 22, CURB - 40]], lg);
    for (let k = 0; k < 3; k++) rect(c, lx - 16, CURB - 90 - k * 110, 32, 8, gs(0.12));
    rect(c, lx - 16, CURB - 372, 32, 14, gs(0.1));
    fillP(c, [[lx - 26, CURB - 372], [lx + 26, CURB - 372], [lx + 34, CURB - 450], [lx - 34, CURB - 450]], gs(0.9));
    for (const k of [-1, 0, 1]) strokeP(c, [[lx + k * 17, CURB - 372], [lx + k * 22, CURB - 450]], gs(0.1), 4);
    fillP(c, [[lx - 42, CURB - 450], [lx + 42, CURB - 450], [lx, CURB - 488]], gs(0.08));
    ell(c, lx, CURB - 492, 6, 6, 0, gs(0.1));
    ell(c, lx + 40, CURB, 60, 8, 0, gs(0, 0.25));
  }

  // ============================================================== PEOPLE ===
  // All drawn facing RIGHT in local coordinates (origin at the feet, up = -y);
  // flip with the transform for left-facing actors.
  function face(c, hx, hy, r, o) {
    // pale panchromatic make-up, dark (ortho) lips and kohl-rimmed eyes
    ell(c, hx, hy, r * 0.92, r, 0, gs(o.skin || 0.8));
    const g = c.createRadialGradient(hx - r * 0.3, hy - r * 0.3, r * 0.2, hx, hy, r * 1.1);
    g.addColorStop(0, gs(1, 0.25)); g.addColorStop(1, gs(0, 0.25));
    ell(c, hx, hy, r * 0.92, r, 0, g);
    fillP(c, [[hx + r * 0.7, hy - r * 0.2], [hx + r * 1.18, hy + r * 0.15], [hx + r * 0.75, hy + r * 0.28]], gs((o.skin || 0.8) - 0.05)); // nose
    const ex = hx + r * 0.45, ey = hy - r * 0.18;
    if (o.eyes === 'closed') strokeP(c, [[ex - r * 0.22, ey], [ex + r * 0.2, ey + 2]], gs(0.1), 2.5);
    else if (o.eyes === 'cross') { strokeP(c, [[ex - 6, ey - 5], [ex + 5, ey + 5]], gs(0.05), 2.5); strokeP(c, [[ex + 5, ey - 5], [ex - 6, ey + 5]], gs(0.05), 2.5); }
    else {
      ell(c, ex, ey, r * 0.2, r * 0.15, 0, gs(0.95));
      ell(c, ex + r * 0.05 + (o.lookx || 0), ey + (o.looky || 0), r * 0.1, r * 0.11, 0, gs(0.04));
      strokeP(c, [[ex - r * 0.25, ey - r * 0.18], [ex + r * 0.22, ey - r * 0.22]], gs(0.12), 2.5);
    }
    if (o.brow) strokeP(c, [[ex - r * 0.3, ey - r * 0.38 + o.brow], [ex + r * 0.25, ey - r * 0.42 - o.brow]], gs(0.08), 3);
    if (o.lips) ell(c, hx + r * 0.66, hy + r * 0.52, r * 0.14, r * 0.08, 0, gs(0.12));
    if (o.mous) fillP(c, G.spline([[hx + r * 0.4, hy + r * 0.38], [hx + r * 0.95, hy + r * 0.3], [hx + r * 1.05, hy + r * 0.55], [hx + r * 0.7, hy + r * 0.5]], 4, true), gs(0.08));
    if (o.ear !== false) ell(c, hx - r * 0.15, hy + r * 0.05, r * 0.16, r * 0.24, 0, gs((o.skin || 0.8) - 0.1));
  }
  // --- the policeman: peaked cap, badge, brass buttons, whistle, baton ---
  function policeman(c, s) {
    const tunic = 0.13, trou = 0.11;
    const hip = [0, -196], neck = [4, -340];
    // legs
    const step = s.step || 0;
    const fb = [-16 - step * 20, 0], ff = [16 + step * 26, 0];
    fillP(c, limb([[hip[0] - 8, hip[1]], [fb[0] - 4, -100], fb], 34, 26), gs(trou - 0.02));
    fillP(c, limb([[hip[0] + 8, hip[1]], [ff[0] + 2, -100], ff], 34, 26), gs(trou + 0.02));
    ell(c, fb[0] + 10, -6, 24, 9, 0, gs(0.04)); ell(c, ff[0] + 12, -6, 24, 9, 0, gs(0.06));
    ell(c, ff[0] + 18, -10, 8, 3, 0, gs(0.7, 0.8)); // boot shine
    // far arm (holding the baton)
    const bh = s.batonHand || [-22, -230];
    fillP(c, limb([[neck[0] - 8, neck[1] + 20], [-24, -270], bh], 26, 20), gs(tunic - 0.04));
    ell(c, bh[0], bh[1], 10, 10, 0, gs(0.72));
    c.save(); c.translate(bh[0], bh[1]); c.rotate(s.batonA || 0.3);
    fillP(c, [[-4, -10], [4, -10], [6, 66], [-6, 66]], gs(0.06));
    ell(c, 0, 66, 7, 5, 0, gs(0.12));
    rect(c, -5, 0, 2, 50, gs(0.5, 0.6));
    c.restore();
    // tunic: barrel chest, belt, two rows of buttons
    const tun = G.spline([[neck[0] - 30, neck[1] + 6], [neck[0] + 30, neck[1] + 4], [44, -280], [52, -230], [40, -160], [-32, -156], [-38, -230], [-36, -300]], 6, true);
    gfill(c, tun, tunic + 0.04, 0.08);
    rect(c, -38, -212, 92, 16, gs(0.06));
    rect(c, 10, -214, 18, 20, gs(0.85));
    for (let i = 0; i < 5; i++) { ell(c, 22, -320 + i * 22, 3.5, 3.5, 0, gs(0.92)); ell(c, 36, -318 + i * 22, 3.5, 3.5, 0, gs(0.85)); }
    // badge on the chest
    fillP(c, G.ellipse(-4, -296, 8, 10, 0, 6), gs(0.95));
    // whistle chain
    strokeP(c, G.quad([24, -300], [40, -290], s.whistle ? [48, -352] : [30, -286], 6), gs(0.85), 1.5);
    // head + cap
    const hc = [neck[0] + 6, neck[1] - 26 - (s.neckUp || 0)];
    c.save(); c.translate(hc[0], hc[1]); c.rotate(s.headTilt || 0); c.translate(-hc[0], -hc[1]);
    face(c, hc[0], hc[1], 30, { skin: 0.74, mous: true, eyes: s.eyes, brow: s.brow, lookx: s.lookx });
    if (s.puff) ell(c, hc[0] + 20, hc[1] + 14, 12 * s.puff, 10 * s.puff, 0, gs(0.82));
    if (s.whistle) { rect(c, hc[0] + 26, hc[1] + 12, 22, 9, gs(0.9)); rect(c, hc[0] + 44, hc[1] + 10, 6, 13, gs(0.6)); }
    const capY = hc[1] - 22 - (s.capPop || 0);
    c.save(); c.translate(hc[0], capY); c.rotate(s.capRot || 0);
    fillP(c, [[-34, 0], [30, 0], [36, -26], [-28, -30]], gs(0.1));
    fillP(c, [[-36, -24], [38, -22], [34, -34], [-30, -36]], gs(0.16));
    fillP(c, [[16, 0], [52, 4], [44, 10], [14, 8]], gs(0.03)); // visor
    rect(c, 22, -4, 30, 2, gs(0.7, 0.8));
    fillP(c, [[8, -26], [18, -26], [20, -12], [13, -6], [6, -12]], gs(0.96)); // cap badge
    rect(c, -34, -6, 66, 6, gs(0.4));
    c.restore();
    c.restore();
    // near arm
    const nh = s.hand || [30, -200];
    const el = s.elbow || [24, -260];
    fillP(c, limb([[neck[0] + 4, neck[1] + 20], el, nh], 28, 22), gs(tunic + 0.03));
    if (s.palm) {
      // raised palm, fingers up: "HALT"
      fillP(c, G.spline([[nh[0] - 8, nh[1] + 6], [nh[0] - 10, nh[1] - 22], [nh[0] - 4, nh[1] - 40], [nh[0] + 6, nh[1] - 42], [nh[0] + 10, nh[1] - 20], [nh[0] + 10, nh[1] + 6]], 5, true), gs(0.78));
      for (let k = 0; k < 3; k++) strokeP(c, [[nh[0] - 6 + k * 6, nh[1] - 28], [nh[0] - 6 + k * 6, nh[1] - 40]], gs(0.55), 1.2);
    } else ell(c, nh[0], nh[1], 11, 10, 0, gs(0.75));
    rect(c, nh[0] - 14, nh[1] + 4, 4, 0, gs(1));
  }
  // --- a generic 1920s pedestrian ---
  function pedestrian(c, s, st) {
    const Hh = st.H;
    const hip = [s.hipX || 0, -Hh * 0.47 + (s.dip || 0)];
    const neck = [hip[0] + (s.lean || 0) * Hh * 0.35, hip[1] - Hh * 0.36];
    const ph = s.walk || 0;
    const sw = Math.sin(ph) * Hh * 0.09 * (s.stride == null ? 1 : s.stride);
    const ff = s.ff || [sw, 0], fb = s.fb || [-sw, 0];
    const lift = (k) => Math.max(0, Math.sin(ph + k)) * 10 * (s.stride == null ? 1 : s.stride);
    const legW = st.legW || 0.07;
    const kneeOf = (foot, k) => [M.lerp(hip[0], foot[0], 0.55) + Hh * 0.04, M.lerp(hip[1], foot[1] - lift(k), 0.5)];
    // far leg + far arm
    fillP(c, limb([[hip[0] - 6, hip[1]], kneeOf(fb, Math.PI), [fb[0], fb[1] - lift(Math.PI)]], Hh * legW, Hh * legW * 0.7), gs(st.leg - 0.06));
    ell(c, fb[0] + 8, fb[1] - 5 - lift(Math.PI), Hh * 0.05, Hh * 0.018, 0, gs(st.shoe));
    const hb = s.hb || [neck[0] - Math.sin(ph) * Hh * 0.08, neck[1] + Hh * 0.3];
    fillP(c, limb([[neck[0], neck[1] + Hh * 0.04], [M.lerp(neck[0], hb[0], 0.5) - 4, M.lerp(neck[1], hb[1], 0.5)], hb], Hh * 0.055, Hh * 0.04), gs(st.sleeve - 0.06));
    ell(c, hb[0], hb[1], Hh * 0.022, Hh * 0.022, 0, gs(st.skin - 0.08));
    if (st.cane) strokeP(c, [[hb[0] + 4, hb[1]], [hb[0] + 30, 0]], gs(0.1), 4);
    // body
    if (st.dress) {
      const sk = [[neck[0] - Hh * 0.06, neck[1] + Hh * 0.03], [neck[0] + Hh * 0.07, neck[1] + Hh * 0.03], [hip[0] + Hh * 0.08, hip[1] + Hh * 0.02], [hip[0] + Hh * 0.13, hip[1] + Hh * 0.22], [hip[0] - Hh * 0.12, hip[1] + Hh * 0.22], [hip[0] - Hh * 0.08, hip[1] + Hh * 0.02]];
      gfill(c, sk, st.body, 0.1);
      rect(c, hip[0] - Hh * 0.085, hip[1] - 4, Hh * 0.17, 8, gs(st.body - 0.25)); // drop-waist sash
      for (let k = 0; k < 4; k++) strokeP(c, [[hip[0] - Hh * 0.06 + k * Hh * 0.05, hip[1] + 6], [hip[0] - Hh * 0.08 + k * Hh * 0.065, hip[1] + Hh * 0.21]], gs(st.body - 0.12), 1.5);
      // long string of pearls
      for (let k = 0; k < 9; k++) ell(c, neck[0] + Hh * 0.04 + Math.sin(k * 0.4) * 3, neck[1] + Hh * 0.04 + k * Hh * 0.018, 2.4, 2.4, 0, gs(0.97));
    } else {
      const coat = [[neck[0] - Hh * 0.065, neck[1] + Hh * 0.02], [neck[0] + Hh * 0.065, neck[1] + Hh * 0.02], [hip[0] + Hh * 0.075, hip[1] + Hh * 0.08], [hip[0] - Hh * 0.075, hip[1] + Hh * 0.08]];
      gfill(c, coat, st.body, 0.08);
      fillP(c, [[neck[0] + Hh * 0.02, neck[1] + Hh * 0.025], [neck[0] + Hh * 0.06, neck[1] + Hh * 0.03], [neck[0] + Hh * 0.035, neck[1] + Hh * 0.12]], gs(0.92)); // shirt front
      strokeP(c, [[neck[0] + Hh * 0.04, neck[1] + Hh * 0.04], [neck[0] + Hh * 0.04, neck[1] + Hh * 0.1]], gs(0.05), 3);
    }
    // near leg
    fillP(c, limb([[hip[0] + 6, hip[1]], kneeOf(ff, 0), [ff[0], ff[1] - lift(0)]], Hh * legW, Hh * legW * 0.7), gs(st.leg));
    ell(c, ff[0] + 8, ff[1] - 5 - lift(0), Hh * 0.05, Hh * 0.018, 0, gs(st.shoe));
    if (st.socks) rect(c, ff[0] - Hh * 0.025, ff[1] - lift(0) - Hh * 0.18, Hh * 0.05, Hh * 0.12, gs(0.55));
    // head
    const hc = [neck[0] + Hh * 0.015, neck[1] - Hh * 0.075];
    c.save(); c.translate(hc[0], hc[1]); c.rotate(s.headTilt || 0); c.translate(-hc[0], -hc[1]);
    rect(c, neck[0] - Hh * 0.018, neck[1] - Hh * 0.03, Hh * 0.036, Hh * 0.04, gs(st.skin - 0.1));
    if (st.bob) fillP(c, G.spline([[hc[0] - Hh * 0.07, hc[1] + Hh * 0.04], [hc[0] - Hh * 0.075, hc[1] - Hh * 0.03], [hc[0] + Hh * 0.02, hc[1] - Hh * 0.075], [hc[0] + Hh * 0.04, hc[1] + Hh * 0.02], [hc[0] - Hh * 0.02, hc[1] + Hh * 0.06]], 5, true), gs(0.06));
    face(c, hc[0], hc[1], Hh * 0.062, { skin: st.skin, mous: st.mous, lips: st.lips, eyes: s.eyes, brow: s.brow });
    if (st.bob) fillP(c, G.spline([[hc[0] - Hh * 0.075, hc[1] + Hh * 0.05], [hc[0] - Hh * 0.07, hc[1] - Hh * 0.02], [hc[0] - Hh * 0.02, hc[1] - Hh * 0.04], [hc[0] - Hh * 0.03, hc[1] + Hh * 0.05]], 5, true), gs(0.06));
    const hatY = hc[1] - Hh * 0.04;
    if (st.hat === 'bowler') {
      fillP(c, G.ellipse(hc[0], hatY, Hh * 0.075, Hh * 0.06, 0, 18, Math.PI, TAU), gs(0.05));
      fillP(c, [[hc[0] - Hh * 0.095, hatY], [hc[0] + Hh * 0.1, hatY], [hc[0] + Hh * 0.09, hatY + 6], [hc[0] - Hh * 0.09, hatY + 6]], gs(0.04));
      strokeP(c, G.ellipse(hc[0], hatY, Hh * 0.072, Hh * 0.056, 0, 10, Math.PI * 1.15, Math.PI * 1.45), gs(0.6, 0.7), 2.5);
    } else if (st.hat === 'cloche') {
      fillP(c, G.spline([[hc[0] - Hh * 0.085, hc[1] + Hh * 0.02], [hc[0] - Hh * 0.08, hc[1] - Hh * 0.06], [hc[0] + Hh * 0.01, hc[1] - Hh * 0.095], [hc[0] + Hh * 0.075, hc[1] - Hh * 0.04], [hc[0] + Hh * 0.06, hc[1] - Hh * 0.015], [hc[0] - Hh * 0.02, hc[1] - Hh * 0.02]], 6, true), gs(0.2));
      rect(c, hc[0] - Hh * 0.08, hc[1] - Hh * 0.04, Hh * 0.15, 6, gs(0.5));
      ell(c, hc[0] + Hh * 0.05, hc[1] - Hh * 0.045, 6, 5, 0, gs(0.85));
    } else if (st.hat === 'flat') {
      fillP(c, G.spline([[hc[0] - Hh * 0.075, hc[1] - Hh * 0.02], [hc[0] - Hh * 0.06, hc[1] - Hh * 0.075], [hc[0] + Hh * 0.05, hc[1] - Hh * 0.07], [hc[0] + Hh * 0.12, hc[1] - Hh * 0.025], [hc[0] + Hh * 0.02, hc[1] - Hh * 0.02]], 6, true), gs(0.32));
    }
    c.restore();
    // near arm
    const hf = s.hf || [neck[0] + Math.sin(ph) * Hh * 0.08, neck[1] + Hh * 0.3];
    const elb = s.ef || [M.lerp(neck[0], hf[0], 0.5) - 6, M.lerp(neck[1], hf[1], 0.5) + 8];
    fillP(c, limb([[neck[0] + 2, neck[1] + Hh * 0.04], elb, hf], Hh * 0.058, Hh * 0.042), gs(st.sleeve));
    ell(c, hf[0], hf[1], Hh * 0.024, Hh * 0.022, 0, gs(st.skin));
    if (st.bag) {
      strokeP(c, [[elb[0], elb[1] + 4], [elb[0] - 8, elb[1] + 30]], gs(0.1), 2);
      fillP(c, [[elb[0] - 22, elb[1] + 28], [elb[0] + 6, elb[1] + 28], [elb[0] + 2, elb[1] + 56], [elb[0] - 18, elb[1] + 56]], gs(0.12));
    }
    if (st.paper && s.paper) {
      // a newspaper held up: "EXTRA!"
      c.save(); c.translate(s.paper[0], s.paper[1]); c.rotate(s.paperA || -0.1); if (s.mirror) c.scale(-1, 1);
      rect(c, -36, -56, 72, 60, gs(0.92));
      rect(c, -32, -50, 64, 12, gs(0.12));
      txt(c, 'EXTRA', 0, -43, 11, gs(0.95), { spacing: 1, weight: 900 });
      for (let k = 0; k < 5; k++) rect(c, -30, -32 + k * 7, 60, 3, gs(0.5));
      c.restore();
    }
    if (st.satchel) {
      fillP(c, [[hip[0] - Hh * 0.1, hip[1] - Hh * 0.02], [hip[0] + Hh * 0.04, hip[1] - Hh * 0.02], [hip[0] + Hh * 0.03, hip[1] + Hh * 0.12], [hip[0] - Hh * 0.1, hip[1] + Hh * 0.12]], gs(0.7));
      strokeP(c, [[neck[0] + Hh * 0.04, neck[1] + Hh * 0.03], [hip[0] - Hh * 0.08, hip[1]]], gs(0.6), 5);
    }
  }
  const LADY_ST = { H: 330, dress: true, body: 0.82, leg: 0.5, shoe: 0.08, sleeve: 0.82, skin: 0.82, hat: 'cloche', bob: true, lips: true, bag: true, legW: 0.06 };
  const MAN_ST = { H: 360, body: 0.26, leg: 0.24, shoe: 0.05, sleeve: 0.26, skin: 0.76, hat: 'bowler', mous: true, cane: true };
  const BOY_ST = { H: 250, body: 0.4, leg: 0.36, shoe: 0.1, sleeve: 0.4, skin: 0.78, hat: 'flat', socks: true, paper: true, satchel: true, legW: 0.075 };

  // ============================================================ PELICAN ====
  const GPAL = {
    body: 0.95, bodyShade: 0.74, tail: 0.86, wing: 0.9, wingtip: 0.08, featherLine: 0.66,
    neck: 0.96, head: 0.97, crest: 0.9,
    beak: 0.42, beakLine: 0.18, beakTip: 0.24, pouch: 0.52, pouchLine: 0.26,
    thigh: 0.9, thighFar: 0.66, leg: 0.3, legFar: 0.2, foot: 0.3, footFar: 0.2,
    eyeWhite: 0.98, pupil: 0.03, glint: 1, lid: 0.9, eyeLine: 0.04,
    frame: 0.07, tire: 0.06, rim: 0.82, spoke: 0.62, hub: 0.7, crank: 0.35, crankFar: 0.22, pedal: 0.12, pedalFar: 0.08,
    chainring: 0.6, chain: 0.3, bar: 0.75, saddle: 0.16, bell: 0.88, fish: 0.5, rack: 0.2, box: 0.6,
  };
  const BIG = new Set(['body', 'neck', 'head', 'wing', 'tail', 'thigh', 'thighFar', 'pouch', 'beak', 'crest']);
  let PCAN = null, PCTX = null, FEATHER = null;
  function makeFeather() {
    // fine feather barbs and film-emulsion mottling, as a dark alpha texture
    const cv = C.make(700, 640), c = cv.getContext('2d'), r = PEL.rng(1925);
    for (let i = 0; i < 2600; i++) {
      const x = r() * 700, y = r() * 640, l = 6 + r() * 14, a = -0.35 + (r() - 0.5) * 0.4;
      c.strokeStyle = `rgba(0,0,0,${0.05 + r() * 0.12})`; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
    for (let i = 0; i < 260; i++) ell(c, r() * 700, r() * 640, 4 + r() * 16, 3 + r() * 8, r() * 3, `rgba(0,0,0,${0.03 + r() * 0.05})`);
    return cv;
  }
  const PCX = 260, PCY = 560; // rig origin inside the offscreen
  function drawPelican(ctx, o, sx, sy, tq) {
    const { parts, info } = PEL.pelican.parts(o);
    const c = PCTX;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, PCAN.width, PCAN.height);
    c.translate(PCX, PCY);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const bg = info.bike;
    for (const p of parts) {
      const v = GPAL[p.role] != null ? GPAL[p.role] : 0.5;
      if (p.role === 'spoke') { C.path(c, p.pts, false); c.strokeStyle = gs(v, 0.45); c.lineWidth = 1.3; c.stroke(); continue; }
      if (p.role === 'tire') {
        C.path(c, p.pts, true); c.strokeStyle = gs(0.06); c.lineWidth = p.w; c.stroke();
        C.path(c, p.pts.map(([x, y]) => [x, y]), true); c.strokeStyle = gs(0.5, 0.35); c.lineWidth = 1.5; c.stroke();
        continue;
      }
      if (p.role === 'fish') {
        // a sickly, mottled grey-green fish (hand-tinted a touch, like a stencil print)
        if (p.pts.length > 8) {
          C.path(c, p.pts, true); c.fillStyle = 'rgb(126,128,98)'; c.fill();
          const b = G.bounds(p.pts);
          c.save(); C.path(c, p.pts, true); c.clip();
          for (let k = 0; k < 7; k++) ell(c, b.x0 + b.w * PEL.hash(k, 1), b.y0 + b.h * PEL.hash(k, 2), 6 + 6 * PEL.hash(k, 3), 4, 0, 'rgba(60,70,52,0.55)');
          ell(c, b.x0 + b.w * 0.82, b.y0 + b.h * 0.4, 3, 3, 0, gs(0.8)); // a glazed, dead eye
          ell(c, b.x0 + b.w * 0.82, b.y0 + b.h * 0.4, 1.5, 1.5, 0, gs(0.3));
          c.restore();
        } else {
          const r0 = p.pts[0];
          fillP(c, p.pts.map(([x, y]) => [r0[0] + (x - r0[0]) * 1.3, r0[1] + (y - r0[1]) * 1.3]), 'rgb(108,112,84)');
        }
        continue;
      }
      if (p.fill) {
        if (p.role === 'wing' || p.role === 'head') {
          // soft occlusion shadow of the wing / head on the plumage beneath
          c.save(); c.translate(3, 7); C.path(c, p.pts, true); c.fillStyle = 'rgba(40,30,20,0.16)'; c.fill();
          c.translate(2, 3); c.fill(); c.restore();
        }
        if (BIG.has(p.role)) {
          const al = p.role === 'pouch' ? 0.82 : 1;
          c.globalAlpha = al;
          gfill(c, p.pts, v, p.role === 'beak' || p.role === 'pouch' ? 0.1 : 0.07);
          c.globalAlpha = 1;
        } else {
          C.path(c, p.pts, true); c.fillStyle = gs(v); c.fill();
        }
      } else if (p.line) {
        C.path(c, p.pts, !!p.closed); c.strokeStyle = gs(v); c.lineWidth = p.w * (p.role === 'frame' ? 1.15 : 1); c.stroke();
        if (p.role === 'frame') {
          // black enamel with a hard specular streak on top
          c.save(); c.translate(-1.4, -2.6);
          C.path(c, p.pts, false); c.strokeStyle = gs(0.85, 0.75); c.lineWidth = 1.6; c.stroke();
          c.restore();
        }
      }
    }
    // roadster mudguards and chain guard (1920s)
    for (const [hub, R] of [[bg.rearHub, bg.Rr], [bg.frontHub, bg.Rf]]) {
      c.beginPath(); c.arc(hub[0], hub[1], R + 5, Math.PI * 1.08, Math.PI * 1.95); c.strokeStyle = gs(0.06); c.lineWidth = 6; c.stroke();
      c.beginPath(); c.arc(hub[0], hub[1], R + 5, Math.PI * 1.2, Math.PI * 1.5); c.strokeStyle = gs(0.8, 0.6); c.lineWidth = 1.4; c.stroke();
    }
    fillP(c, [[-118, -86], [-10, -88], [8, -76], [-6, -60], [-118, -70]], gs(0.08));
    strokeP(c, [[-112, -84], [-12, -86]], gs(0.7, 0.6), 1.4);
    // soft rim-light on the plumage (back-lit studio key)
    c.globalCompositeOperation = 'source-atop';
    const rg = c.createLinearGradient(-200, -460, 220, -60);
    rg.addColorStop(0, gs(1, 0.12)); rg.addColorStop(0.6, gs(0, 0)); rg.addColorStop(1, gs(0, 0.22));
    c.fillStyle = rg; c.fillRect(-PCX, -PCY, PCAN.width, PCAN.height);
    // the round forms fall off into shadow at their edges
    const bc = [bg.saddle[0] + 30, bg.saddle[1] - 70];
    const fo = c.createRadialGradient(bc[0] - 40, bc[1] - 40, 40, bc[0], bc[1], 190);
    fo.addColorStop(0, gs(1, 0.08)); fo.addColorStop(0.6, gs(0, 0)); fo.addColorStop(1, gs(0, 0.28));
    c.fillStyle = fo; c.fillRect(bc[0] - 240, bc[1] - 200, 480, 330);
    c.globalAlpha = 0.5;
    c.drawImage(FEATHER, -PCX, -PCY);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    // contact shadow on the cobbles, then the photographed bird (lens-soft)
    const sh = ctx.createRadialGradient(sx, sy + 2, 10, sx, sy + 2, 260);
    sh.addColorStop(0, gs(0, 0.5)); sh.addColorStop(1, gs(0, 0));
    ctx.save();
    ctx.translate(0, sy + 2); ctx.scale(1, 0.09); ctx.translate(0, -(sy + 2));
    ctx.fillStyle = sh; ctx.fillRect(sx - 280, sy - 260, 560, 520);
    ctx.restore();
    ctx.drawImage(PCAN, Math.round(sx - PCX) + 0.5, Math.round(sy - PCY) + 0.5);
    return info;
  }

  // ======================================================= FLIES & STINK ===
  function stink(ctx, px, py, t, k, drift) {
    // wavy stink lines rising and trailing back (the street moves past the fish)
    for (let i = 0; i < 4; i++) {
      const ph = (((t * 0.9 + i / 4) % 1) + 1) % 1; // life of this line, 0..1
      const a = Math.sin(Math.PI * ph) * k;
      if (a < 0.02) continue;
      const x0 = px - 30 + i * 22 - drift * ph * 140, y0 = py - 10 - ph * 120;
      const pts = [];
      for (let j = 0; j <= 18; j++) {
        const u = j / 18;
        pts.push([x0 + Math.sin(u * 9 + t * 7 + i) * 9 - u * drift * 40, y0 - u * 110]);
      }
      strokeP(ctx, pts, gs(0.15, 0.5 * a), 7);
      strokeP(ctx, pts, `rgba(196,214,170,${0.9 * a})`, 3.5);
    }
  }
  function flies(ctx, cx, cy, t, n) {
    for (let i = 0; i < n; i++) {
      const ax = 70 + i * 18, ay = 46 + i * 9;
      const x = cx + ax * Math.sin(t * (3.1 + i * 0.7) + i * 1.7), y = cy + ay * Math.sin(t * (4.3 + i * 0.9) + i);
      const fl = Math.sin(t * 90 + i) * 0.5 + 0.5;
      const px = cx + ax * Math.sin((t - 0.06) * (3.1 + i * 0.7) + i * 1.7), py = cy + ay * Math.sin((t - 0.06) * (4.3 + i * 0.9) + i);
      // a blowfly: dark body, motion-blurred wings swept back, a short smear of motion
      const dir = Math.atan2(y - py, x - px);
      strokeP(ctx, [[px, py], [x, y]], gs(0.08, 0.3), 5);
      ctx.save(); ctx.translate(x, y); ctx.rotate(dir);
      ell(ctx, -4, -5 - fl * 2, 8, 3 + fl * 2, -0.6, gs(0.55, 0.45));
      ell(ctx, -4, 5 + fl * 2, 8, 3 + fl * 2, 0.6, gs(0.55, 0.45));
      ell(ctx, -1, 0, 8, 4.5, 0, gs(0.03));
      ell(ctx, 7, 0, 3.6, 3.8, 0, gs(0.02));
      ctx.restore();
    }
  }

  const PIGEONS = [[1960, 0.0], [2010, 1.3], [2048, 2.2], [2090, 0.7], [1985, 3.1]];
  function pigeons(ctx, t, cx) {
    for (let i = 0; i < PIGEONS.length; i++) {
      const [wx, ph] = PIGEONS[i];
      const up = Math.max(0, t - (4.22 + i * 0.05));
      let x = wx - cx, y = 790 + (i % 2) * 6;
      if (up > 0) { x -= up * (260 + i * 40); y -= up * (300 + i * 50) - up * up * 40; }
      if (x < -60 || x > W + 60 || y < -60) continue;
      ctx.save(); ctx.translate(x, y); ctx.scale(i % 2 ? -1 : 1, 1);
      if (up > 0) {
        const fl = Math.sin(up * 60 + i) ;
        ell(ctx, 0, -14, 14, 7, -0.3, gs(0.45));
        ell(ctx, 13, -20, 6, 5.5, 0, gs(0.42));
        fillP(ctx, [[-4, -16], [-24, -16 - fl * 22], [6, -18]], gs(0.62));
        fillP(ctx, [[-2, -12], [-18, -10 + fl * 18], [8, -12]], gs(0.36));
        fillP(ctx, [[-12, -14], [-24, -10], [-22, -18]], gs(0.3));
      } else {
        const peck = Math.max(0, Math.sin(t * 9 + ph * 3)) ;
        ell(ctx, 0, -12, 15, 9, 0, gs(0.48));
        ell(ctx, -4, -14, 10, 6, 0.1, gs(0.6));
        fillP(ctx, [[-12, -12], [-26, -16], [-24, -8]], gs(0.3));
        const hx = 14 + peck * 6, hy = -22 + peck * 16;
        strokeP(ctx, [[8, -16], [hx, hy]], gs(0.4), 7);
        ell(ctx, hx, hy, 5.5, 5, 0, gs(0.36));
        fillP(ctx, [[hx + 4, hy - 1], [hx + 10, hy + 1], [hx + 4, hy + 2]], gs(0.7));
        ell(ctx, hx + 1, hy - 1, 1.2, 1.2, 0, gs(0.9));
        strokeP(ctx, [[0, -4], [2, 0]], gs(0.25), 2);
        strokeP(ctx, [[5, -4], [7, 0]], gs(0.25), 2);
      }
      ctx.restore();
    }
  }

  // ========================================================= INTERTITLES ===
  function makeCard(cn, en) {
    const cv = C.make(W, H), c = cv.getContext('2d');
    rect(c, 0, 0, W, H, '#17110b');
    const vg = c.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 1100);
    vg.addColorStop(0, 'rgba(46,38,28,0.6)'); vg.addColorStop(1, 'rgba(0,0,0,0)');
    rect(c, 0, 0, W, H, vg);
    const ink = '#efe3cc';
    const m = 130, m2 = m + 18;
    c.strokeStyle = ink;
    c.lineWidth = 4; c.strokeRect(m, m, W - 2 * m, H - 2 * m);
    c.lineWidth = 1.6; c.strokeRect(m2, m2, W - 2 * m2, H - 2 * m2);
    // art-deco corners: stepped notches + fan of rays
    const corners = [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]];
    for (const [x, y, sx, sy] of corners) {
      c.save(); c.translate(x, y); c.scale(sx, sy);
      c.fillStyle = '#17110b'; c.fillRect(-6, -6, 56, 56);
      c.strokeStyle = ink; c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, 50); c.lineTo(0, 0); c.lineTo(50, 0); c.stroke();
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(18, 50); c.lineTo(18, 18); c.lineTo(50, 18); c.stroke();
      for (let k = 0; k <= 6; k++) {
        const a = (k / 6) * (Math.PI / 2);
        c.beginPath(); c.moveTo(30 + Math.cos(a) * 34, 30 + Math.sin(a) * 34); c.lineTo(30 + Math.cos(a) * 92, 30 + Math.sin(a) * 92); c.stroke();
      }
      c.beginPath(); c.arc(30, 30, 34, 0, Math.PI / 2); c.stroke();
      c.beginPath(); c.arc(30, 30, 98, 0.05, Math.PI / 2 - 0.05); c.lineWidth = 1.4; c.stroke();
      c.fillStyle = ink;
      c.beginPath(); c.moveTo(30, 18); c.lineTo(42, 30); c.lineTo(30, 42); c.lineTo(18, 30); c.closePath(); c.fill();
      c.restore();
    }
    // sunburst crest at the top centre and chevrons on the sides
    c.save(); c.translate(W / 2, m); c.fillStyle = '#17110b'; c.fillRect(-150, -10, 300, 24);
    c.strokeStyle = ink; c.lineWidth = 2;
    for (let k = 0; k <= 12; k++) { const a = Math.PI * (k / 12); c.beginPath(); c.moveTo(Math.cos(a) * 26, Math.sin(a) * 26); c.lineTo(Math.cos(a) * 70, Math.sin(a) * 70); c.stroke(); }
    c.beginPath(); c.arc(0, 0, 24, 0, Math.PI); c.fillStyle = ink; c.fill();
    c.beginPath(); c.moveTo(-140, 0); c.lineTo(-80, 0); c.moveTo(80, 0); c.lineTo(140, 0); c.lineWidth = 4; c.stroke();
    c.restore();
    for (const sx of [m, W - m]) {
      c.save(); c.translate(sx, H / 2); if (sx > W / 2) c.scale(-1, 1);
      c.fillStyle = '#17110b'; c.fillRect(-8, -80, 30, 160);
      c.strokeStyle = ink; c.lineWidth = 2.5;
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(-4 + k * 0, -60 + k * 14); c.lineTo(22, -30 + k * 14); c.lineTo(-4, 0 + k * 14); c.stroke(); }
      c.restore();
    }
    // the text
    T.draw(c, cn, W / 2, 500, { size: 100, font: 'serif', weight: 700, color: ink, align: 'center', base: 'middle', spacing: 8 });
    c.strokeStyle = ink; c.lineWidth = 2;
    c.beginPath(); c.moveTo(W / 2 - 300, 590); c.lineTo(W / 2 - 22, 590); c.moveTo(W / 2 + 22, 590); c.lineTo(W / 2 + 300, 590); c.stroke();
    c.fillStyle = ink; c.beginPath(); c.moveTo(W / 2, 578); c.lineTo(W / 2 + 12, 590); c.lineTo(W / 2, 602); c.lineTo(W / 2 - 12, 590); c.closePath(); c.fill();
    c.font = 'italic 400 46px "Liberation Serif", "DejaVu Serif", serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#d9d2c4';
    c.fillText(en, W / 2, 664);
    // studio emblem: the company's own pelican, in a roundel
    c.save(); c.translate(W / 2, H - m - 64);
    c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 40, 0, TAU); c.stroke();
    c.beginPath(); c.arc(0, 0, 34, 0, TAU); c.lineWidth = 1; c.stroke();
    PEL.pelican.draw(c, { x: -8, y: 24, s: 0.11, crank: 0.8, fish: 'fresh' }, { fillOverride: ink });
    c.restore();
    T.draw(c, 'PELICAN  PICTURES  CORP.', W / 2 - 70, H - m - 64, { size: 18, font: 'serif', weight: 700, color: '#bdb6a8', align: 'right', base: 'middle', spacing: 4 });
    T.draw(c, '鹈 鹕 影 业', W / 2 + 70, H - m - 64, { size: 20, font: 'serif', weight: 700, color: '#bdb6a8', align: 'left', base: 'middle', spacing: 4 });
    // hand-made card: faint paper tooth
    const img = c.getImageData(0, 0, W, H), d = img.data, r = PEL.rng(9);
    for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 10; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    c.putImageData(img, 0, 0);
    return cv;
  }

  // ============================================================= FILM FX ===
  let SMALL = null, SMX = null, GATE = null, BLOOM = null, BLOOMX = null;
  function makeGate() {
    const cv = C.make(W, H), c = cv.getContext('2d');
    const vg = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.0);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(0.7, 'rgba(0,0,0,0.22)'); vg.addColorStop(1, 'rgba(0,0,0,0.75)');
    rect(c, 0, 0, W, H, vg);
    // the projector gate: rounded corners, slightly soft
    const rr = (x, y, w, h, r) => {
      c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    };
    c.filter = 'blur(5px)';
    c.strokeStyle = 'rgba(0,0,0,0.85)'; c.lineWidth = 18;
    c.beginPath(); rr(16, 12, W - 32, H - 24, 72); c.stroke();
    c.filter = 'none';
    c.fillStyle = '#000';
    c.beginPath(); c.rect(0, 0, W, H); rr(16, 12, W - 32, H - 24, 72);
    c.fill('evenodd');
    return cv;
  }
  function filmFX(ctx, f, opts = {}) {
    // halation: bloom the highlights (downsample, cube the values, screen back)
    SMX.globalCompositeOperation = 'source-over';
    SMX.drawImage(ctx.canvas, 0, 0, W, H, 0, 0, SMALL.width, SMALL.height);
    SMX.globalCompositeOperation = 'multiply';
    SMX.drawImage(SMALL, 0, 0); SMX.drawImage(SMALL, 0, 0);
    BLOOMX.drawImage(SMALL, 0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = opts.bloom != null ? opts.bloom : 0.38;
    ctx.drawImage(BLOOM, 0, 0);
    ctx.globalAlpha = 1;
    // print density flicker (per film frame)
    const fl = (PEL.hash(f, 77) - 0.5) * 0.13 + (PEL.hash(Math.floor(f / 5), 78) - 0.5) * 0.05;
    if (fl < 0) { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(0,0,0,${-fl})`; }
    else { ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(255,255,255,${fl * 0.7})`; }
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    // heavy grain, a new grain field each film frame
    C.noiseOverlay(ctx, (f + 9600) / 24, 0.2, 'overlay'); // (core indexes tiles with f % 6: keep it positive)
    // scratches: one long one that wanders, plus short-lived ones
    ctx.save();
    const longOn = PEL.hash(Math.floor(f / 7), 31) > 0.35;
    if (longOn) {
      const x = 260 + 1400 * PEL.noise(f * 0.035, 3, 5);
      ctx.strokeStyle = 'rgba(250,240,220,0.32)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 3, H * 0.3, x - 3, H * 0.7, x + 2, H); ctx.stroke();
    }
    for (let k = 0; k < 3; k++) {
      if (PEL.hash(f, 40 + k) < 0.72) continue;
      const x = PEL.hash(f, 50 + k) * W, y0 = PEL.hash(f, 60 + k) * H * 0.5, y1 = y0 + 200 + PEL.hash(f, 70 + k) * 700;
      const dark = PEL.hash(f, 80 + k) > 0.5;
      ctx.strokeStyle = dark ? 'rgba(10,6,2,0.5)' : 'rgba(255,248,230,0.45)';
      ctx.lineWidth = 1 + PEL.hash(f, 90 + k) * 1.5;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + (PEL.hash(f, 95 + k) - 0.5) * 8, y1); ctx.stroke();
    }
    // dust, specks and the odd hair
    for (let k = 0; k < 9; k++) {
      if (PEL.hash(f, 100 + k) < 0.45) continue;
      const x = PEL.hash(f, 110 + k) * W, y = PEL.hash(f, 120 + k) * H, r = 1 + PEL.hash(f, 130 + k) * 3.5;
      const dark = PEL.hash(f, 140 + k) > 0.3;
      ctx.fillStyle = dark ? 'rgba(12,8,4,0.75)' : 'rgba(255,250,235,0.7)';
      ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.6 + PEL.hash(f, 150 + k) * 0.6), PEL.hash(f, 160 + k) * 3, 0, TAU); ctx.fill();
    }
    if (PEL.hash(f, 170) > 0.8) {
      const x = PEL.hash(f, 171) * W, y = PEL.hash(f, 172) * H;
      ctx.strokeStyle = 'rgba(10,6,2,0.7)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + 30, y - 20, x + 10, y + 40, x + 50, y + 30); ctx.stroke();
    }
    ctx.restore();
    ctx.drawImage(GATE, 0, 0);
  }

  // ============================================================= ACTING =====
  function coupleState(t) {
    // the man (left) and the lady (right) stroll right; the smell reaches them at 2.85
    const stop = 2.8;
    const walkT = Math.min(t, stop);
    const wx = 1040 + 120 * (walkT - stop); // lady's world x
    return { lady: wx, man: wx - 175, walking: t < stop, walk: walkT * 10.5 };
  }

  // ============================================================== SCENE =====
  let STREET = null, CARD1 = null, CARD2 = null, POLE = null;
  const SCENE = {
    id: 'silent',
    year: 1925,
    place: '默片时代',
    placeEn: 'The Silent Film Era',
    fresh: 9,
    hudDark: false,
    transitionIn: 'wipe',
    cues: [
      { t: 1.2, sfx: 'swish', gain: 0.3 },
      { t: 2.6, sfx: 'buzz' },
      { t: 3.3, sfx: 'slide_down', gain: 0.5 },
      { t: 3.6, sfx: 'ooh', gain: 0.4 },
      { t: 4.2, sfx: 'whistle' },
      { t: 4.25, sfx: 'flap', gain: 0.5 },
      { t: 6.6, sfx: 'slide_down' },
      { t: 7.02, sfx: 'thud' },
      { t: 7.2, sfx: 'bell' },
    ],
    init() {
      const st = C.make(SW, H);
      paintStreet(st.getContext('2d'));
      // lens softness baked into the set
      STREET = C.make(SW, H);
      const sx = STREET.getContext('2d');
      sx.filter = 'blur(0.8px)';
      sx.drawImage(st, 0, 0);
      sx.filter = 'none';
      CARD1 = makeCard('与此同时，那条鱼……', 'Meanwhile, the fish…');
      CARD2 = makeCard('鱼，已经开始有味道了。', 'The fish had begun to smell.');
      SMALL = C.make(240, 135); SMX = SMALL.getContext('2d');
      BLOOM = C.make(W, H); BLOOMX = BLOOM.getContext('2d');
      GATE = makeGate();
      PCAN = C.make(700, 640); PCTX = PCAN.getContext('2d');
      FEATHER = makeFeather();
    },
    render(ctx, t) {
      const f = Math.floor(t * FPS);
      const tq = f / FPS;
      const tm = t < 0.55 ? t : tq; // during the incoming wipe keep the exact pose
      // gate weave: the film wanders in the gate by a pixel or two
      const wx = Math.round((PEL.noise(f * 0.31, 1, 3) - 0.5) * 5), wy = Math.round((PEL.noise(f * 0.27, 2, 4) - 0.5) * 6 + (PEL.hash(f, 5) > 0.97 ? 4 : 0));
      ctx.save();
      rect(ctx, 0, 0, W, H, '#000');
      const card = tm >= 1.2 && tm < 2.6 ? CARD1 : tm >= 5.4 && tm < 6.6 ? CARD2 : null;
      ctx.translate(wx, wy);
      if (card) {
        ctx.drawImage(card, 0, 0);
      } else {
        const cx = Math.round(cam(tm));
        ctx.drawImage(STREET, cx, 0, W, H, 0, 0, W, H);
        this.street(ctx, tm, cx);
      }
      ctx.restore();
      filmFX(ctx, f, { bloom: card ? 0.25 : 0.38 });
    },
    street(ctx, t, cx) {
      // ---- barber pole (turning) ----
      {
        const px = 2096 - cx;
        if (px > -60 && px < W + 60) {
          ctx.save();
          rect(ctx, px - 16, 380, 32, 10, gs(0.8));
          ell(ctx, px, 372, 14, 14, 0, gs(0.85));
          ctx.beginPath(); ctx.rect(px - 13, 390, 26, 170); ctx.clip();
          rect(ctx, px - 13, 390, 26, 170, gs(0.92));
          for (let k = -2; k < 9; k++) {
            const y = 390 + k * 26 + ((t * 40) % 26);
            fillP(ctx, [[px - 13, y], [px - 13, y + 10], [px + 13, y + 26], [px + 13, y + 16]], gs(0.18));
          }
          const g = ctx.createLinearGradient(px - 13, 0, px + 13, 0);
          g.addColorStop(0, gs(0, 0.3)); g.addColorStop(0.35, gs(1, 0.25)); g.addColorStop(1, gs(0, 0.55));
          rect(ctx, px - 13, 390, 26, 170, g);
          ctx.restore();
          rect(ctx, px - 16, 560, 32, 10, gs(0.8));
        }
      }
      pigeons(ctx, t, cx);
      // ---- the couple ----
      const cs = coupleState(t);
      const sniff = M.smooth(2.85, 3.0, t);
      const swoon = E.inOutCubic(M.inv(3.2, 3.7, t));
      {
        // the bowler man
        const x = cs.man - cx + 26 * swoon, y = 776;
        const s = { walk: cs.walk, stride: cs.walking ? 1 : 0 };
        if (!cs.walking) {
          s.hf = M.mix2(M.mix2([20, -200], [48, -318], sniff), [58, -212], swoon); // near hand: pinch nose → catch
          s.ef = M.mix2([22, -250], [36, -236], swoon);
          s.hb = M.mix2([-4, -200], [64, -236], swoon);
          s.lean = -0.12 * sniff + 0.16 * swoon;
          s.headTilt = -0.15 * sniff + 0.1 * swoon;
          s.eyes = sniff > 0.5 && swoon < 0.5 ? 'closed' : undefined;
          s.ff = [24 * swoon, 0]; s.fb = [-26, 0];
          s.dip = 12 * swoon;
        }
        ell(ctx, x + 10, y + 2, 60, 7, 0, gs(0, 0.3));
        ctx.save(); ctx.translate(x, y); pedestrian(ctx, s, MAN_ST); ctx.restore();
      }
      {
        // the lady in the cloche: pinches her nose, swoons back into his arms
        const x = cs.lady - cx, y = 780;
        const s = { walk: cs.walk + Math.PI, stride: cs.walking ? 1 : 0 };
        if (!cs.walking) {
          s.hf = M.mix2([22, -180], [36, -296], sniff); // pinch
          s.hf = M.mix2(s.hf, [18, -310], swoon); // back of the hand to the brow
          s.ef = M.mix2([18, -230], [30, -250], sniff);
          s.hb = M.mix2([-6, -180], [-40, -250], swoon);
          s.eyes = swoon > 0.4 ? 'closed' : sniff > 0.5 ? 'closed' : undefined;
          s.headTilt = -0.2 * sniff - 0.3 * swoon;
        }
        ell(ctx, x + 10, y + 2, 54, 7, 0, gs(0, 0.3));
        ctx.save();
        ctx.translate(x + 44 * swoon, y);
        ctx.rotate(-0.72 * swoon); // feet slide out, she falls back into his arms
        pedestrian(ctx, s, LADY_ST);
        ctx.restore();
      }
      // ---- the newsboy: hawks, gags, and bolts ----
      {
        const flee = M.inv(3.3, 3.9, t);
        let x = 2120 - cx, facing = -1;
        const s = { walk: 0, stride: 0, paper: [24, -232], paperA: -0.12 };
        if (t > 2.85) { s.hb = [30, -214]; s.eyes = 'closed'; s.headTilt = -0.12; }
        if (flee > 0) {
          facing = 1; x += E.inQuad(flee) * 1600;
          s.walk = t * 22; s.stride = 1.6; s.lean = 0.25; s.eyes = undefined; s.paper = [30, -200];
          s.hb = [-30, -150];
        } else {
          s.hf = [24 + 6 * Math.sin(t * 12), -232];
          s.paper = [s.hf[0] + 4, s.hf[1] - 4];
        }
        if (x < W + 200) {
          ell(ctx, x, 792, 40, 6, 0, gs(0, 0.3));
          s.mirror = facing < 0;
          ctx.save(); ctx.translate(x, 790); ctx.scale(facing, 1); pedestrian(ctx, s, BOY_ST); ctx.restore();
        }
      }
      // ---- the policeman ----
      const out = E.inOutCubic(M.inv(4.2, 4.7, t));
      const fall = t < 6.75 ? 0 : t < 7.02 ? E.inQuad(M.inv(6.75, 7.02, t)) : 1 + 0.035 * Math.sin((t - 7.02) * 30) * Math.exp(-(t - 7.02) * 9);
      {
        const ps = {};
        ps.batonHand = [-22, -230];
        ps.batonA = t < 4.2 ? 0.3 + t * 7 : 0.25;
        if (t < 4.2) { ps.hand = [30, -204]; ps.elbow = [34, -262]; ps.batonHand = [-24 + 12 * Math.sin(t * 7), -226]; }
        if (t >= 4.2) { ps.whistle = t < 5.4; ps.puff = t < 4.8 ? 0.7 + 0.3 * Math.sin(t * 40) : 0; ps.brow = 4; }
        if (t >= 4.2 && t < 4.5) { ps.hand = [54, -340]; ps.elbow = [48, -280]; }
        if (t >= 4.45) { ps.palm = true; ps.hand = [98, -330]; ps.elbow = [58, -296]; }
        ps.step = Math.sin(Math.PI * M.inv(4.2, 4.7, t)) * 0.8;
        if (t >= 6.6) { ps.neckUp = 6 * M.smooth(6.6, 6.7, t); ps.eyes = 'cross'; ps.whistle = false; ps.puff = 0; ps.headTilt = -0.1; }
        if (fall > 0) {
          ps.palm = false; ps.hand = [16, -200]; ps.elbow = [16, -262]; ps.batonHand = [-8, -210]; ps.batonA = 0;
          ps.capPop = 30 * Math.sin(Math.PI * M.clamp(fall)) + 4; ps.capRot = -0.5 * M.clamp(fall);
        }
        const x = M.lerp(2300, 2236, out) - cx, y = M.lerp(776, 812, out);
        const k = M.lerp(1, 1.05, out);
        ell(ctx, x + 10 + fall * 200, y + 3, 70 + fall * 140, 8, 0, gs(0, 0.32));
        ctx.save();
        ctx.translate(x + 20 * k, y); // pivot at the heels
        ctx.rotate(fall * Math.PI / 2); // stiff as a board, backwards
        ctx.translate(-20 * k, 0);
        ctx.scale(-k, k); // faces left, toward the rider
        policeman(ctx, ps);
        ctx.restore();
      }
      // ---- the pelican ----
      const o = { bike: 'safety', fish: 'stinky', crank: PEL.crankAt(this.start + P(t)) };
      const sx = XP(t) - cx;
      o.eye = 'open';
      o.look = [0.3, 0];
      if (t >= 2.6 && t < 4.2) o.look = [-0.6, -0.2];
      if (t >= 4.2 && t < 5.0) { o.eye = 'wide'; o.look = [1, 0.2]; }
      if (t >= 5.0 && t < 5.4) o.eye = 'half';
      if (t >= 6.6 && t < 7.1) { o.eye = 'wide'; o.look = [1, 0.8]; }
      if (t >= 7.1 && t < 7.5) o.eye = 'half';
      o.footDown = M.smooth(4.8, 5.0, t) * (1 - M.smooth(7.5, 7.7, t));
      o.lean = -0.08 * M.pulse(t, 4.9, 0.3);
      o.bell = t > 7.2 && t < 7.8 ? 1 - (t - 7.2) / 0.6 : 0;
      o.wing = 0.12 * M.pulse(t, 7.18, 0.12);
      o.pouch = 0.75;
      const info = drawPelican(ctx, o, sx, 840, t);
      // ---- the smell: stink lines and flies around the pouch ----
      const pc = [sx + info.pouchCenter[0], 840 + info.pouchCenter[1]];
      const moving = t < 5.0 || t > 7.6 ? 1 : 0.3;
      const strong = t < 1.2 ? 0.55 : 1;
      stink(ctx, pc[0], pc[1] - 10, t, strong, moving);
      flies(ctx, pc[0] + 10, pc[1] - 10, t, t < 1.2 ? 2 : 4);
    },
  };
  PEL.scene(SCENE);
})();
