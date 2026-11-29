// ============================================================================
// 1963 · Pop Art — a Lichtenstein comic page with a Warhol moment.
// Thick black keylines, flat red / yellow / blue, Ben-Day dots for skin, sky and
// shading, off-register colour plate, newsprint. The pelican is a comic character
// (colour plate + black plate printed slightly out of register).
//   0–2.4  single panel: riding, motion lines, caption, thought bubble "要迟到了……"
//   2.4    the frame splits into a Warhol 2×2 — four pelicans pedal in perfect sync
//   3.6    two panels: a crying girl pinching her nose; the green stink lines cross
//          the gutter into her panel. 4.8 the pelican answers.
//   6.0    ZOOM! back to one panel · 7.2 叮铃!! · 8.9 anchor
// ============================================================================
(function () {
  'use strict';
  const { M, E, G, C, T } = PEL;
  const W = 1920, H = 1080, AX = PEL.ANCHOR.x, GY = PEL.ANCHOR.y, TAU = Math.PI * 2;
  const RED = '#dc2a2a', YEL = '#f9d71c', BLU = '#1f5fb4', BLK = '#121212', WHT = '#fbf8ec', GRN = '#3fb24a', PAPER = '#f1ead4';
  const OX = 250, OY = 590, PW = 640, PH = 640;
  const L1 = [26, 26, 1868, 1028];
  const GIRL_R = [26, 26, 820, 1028], PEL_R = [870, 26, 1024, 1028];
  const LATIN = '"Inter", "DejaVu Sans", sans-serif';
  let TILES = {}, SKY, CLOUDS, CITY, CITYSIL, ROAD, GIRL, TEX, PROPS, COL, CLX, LIN, LNX;
  const CW = 2400, CITYW = 2600;

  // ------------------------------------------------------------- helpers ---
  const patCache = new WeakMap();
  function pat(ctx, name) {
    let m = patCache.get(ctx);
    if (!m) { m = {}; patCache.set(ctx, m); }
    return m[name] || (m[name] = ctx.createPattern(TILES[name], 'repeat'));
  }
  function dotTile(col, s, r, bg) {
    const c = C.make(s, s), x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, s, s); }
    x.fillStyle = col;
    for (const [px, py] of [[s / 2, s / 2], [0, 0], [s, 0], [0, s], [s, s]]) { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
    return c;
  }
  function fillP(c, pts, f) { C.path(c, pts, true); c.fillStyle = f; c.fill(); }
  function inkP(c, pts, w, closed = true) { C.path(c, pts, closed); c.lineWidth = w; c.strokeStyle = BLK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  // fill with the colour plate shifted (misregistration), then the black keyline on top
  function printed(c, pts, f, w, reg = [3, 2]) {
    c.save(); c.translate(reg[0], reg[1]); fillP(c, pts, f); c.restore();
    if (w) inkP(c, pts, w);
  }
  const S = (ctrl, n = 8) => G.spline(ctrl, n, true);
  // comic shading: the rim of a shape that a shifted copy does not cover
  function crescent(c, pts, v, fillStyle) {
    if (!v[0] && !v[1]) { fillP(c, pts, fillStyle); return; }
    c.save();
    C.path(c, pts, true); c.clip();
    c.beginPath();
    c.rect(-4000, -4000, 8000, 8000);
    c.moveTo(pts[0][0] + v[0], pts[0][1] + v[1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0] + v[0], pts[i][1] + v[1]);
    c.closePath();
    c.fillStyle = fillStyle; c.fill('evenodd');
    c.restore();
  }
  function burstPts(cx, cy, r1, r2, n, seed, rot = 0) {
    const pts = [], r = PEL.rng(seed);
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (i / (n * 2)) * TAU, rr = (i % 2 ? r2 : r1) * (0.82 + r() * 0.36);
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.78]);
    }
    return pts;
  }
  // speech balloon (ellipse + curved tail), keyline drawn under the white so they merge
  function balloon(ctx, cx, cy, rx, ry, tip, k) {
    if (k <= 0.001) return;
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy);
    const body = G.ellipse(cx, cy, rx, ry, 0, 64);
    const a = Math.atan2(tip[1] - cy, tip[0] - cx);
    const e = (ang) => [cx + Math.cos(ang) * rx * 0.92, cy + Math.sin(ang) * ry * 0.92];
    const b1 = e(a - 0.16), b2 = e(a + 0.16);
    const mid = M.mix2(M.mix2(b1, b2, 0.5), tip, 0.5);
    const tail = G.quad(b1, [mid[0] - 16, mid[1]], tip, 10).concat(G.quad(tip, [mid[0] + 18, mid[1]], b2, 10));
    for (const [w, col] of [[13, BLK], [0, WHT]]) {
      C.path(ctx, body, true);
      if (w) { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.stroke(); C.path(ctx, tail, true); ctx.stroke(); }
      else { ctx.fillStyle = col; ctx.fill(); C.path(ctx, tail, true); ctx.fill(); }
    }
    ctx.restore();
  }
  function thought(ctx, cx, cy, rx, ry, trail, k) {
    if (k <= 0.001) return;
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy);
    const circles = [];
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; circles.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, ry * (0.42 + 0.08 * Math.sin(i * 2.3))]); }
    trail.forEach((p) => circles.push(p));
    ctx.lineWidth = 12; ctx.strokeStyle = BLK;
    for (const [x, y, r] of circles) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = WHT;
    for (const [x, y, r] of circles) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function words(ctx, str, x, y, size, font = 'fun', color = BLK) {
    T.draw(ctx, str, x, y, { size, font, color, align: 'center', base: 'middle' });
  }
  function border(ctx, r) { ctx.lineWidth = 7; ctx.strokeStyle = BLK; ctx.strokeRect(r[0], r[1], r[2], r[3]); }
  const lerpR = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

  // ----------------------------------------------------------- schemes -----
  const COMIC = {
    name: 'comic', reg: [3, 2], ow: 5.5,
    col: {
      body: WHT, tail: WHT, wing: WHT, neck: WHT, head: WHT, crest: YEL, thigh: WHT, thighFar: WHT,
      beak: YEL, beakTip: RED, pouch: YEL, leg: YEL, legFar: YEL, foot: YEL, footFar: YEL,
      eyeWhite: WHT, lid: WHT, glint: WHT, frame: RED, bell: YEL, fish: BLU,
    },
    shade: {
      body: ['blue', [-18, -18]], neck: ['blue', [9, -2]], head: ['blue', [-8, -8]], wing: ['blue', [-10, -12]],
      tail: ['blue', [-8, -8]], thigh: ['blue', [-8, -8]], thighFar: ['blue', [0, 0]], legFar: ['black', [0, 0]],
      footFar: ['black', [0, 0]], pouch: ['red', [-6, -14]], beak: ['red', [0, -7]], fish: ['black', [-6, -6]], crest: ['red', [-5, -5]],
    },
  };
  function warhol(bg, ground, body, shadeCol, beak, pouchShade, leg, frame, fish, crest, reg) {
    const col = { ...COMIC.col, body, tail: body, wing: body, neck: body, head: body, thigh: body, thighFar: shadeCol, crest,
      beak, pouch: beak, beakTip: pouchShade, leg, legFar: leg, foot: leg, footFar: leg, frame, fish, bell: crest };
    const shade = { body: [shadeCol, [-18, -18]], neck: [shadeCol, [9, -2]], head: [shadeCol, [-8, -8]], wing: [shadeCol, [-10, -12]],
      tail: [shadeCol, [-8, -8]], pouch: [pouchShade, [-6, -14]], beak: [pouchShade, [0, -7]] };
    return { name: 'warhol', flat: true, bg, ground, col, shade, reg, ow: 9 };
  }
  const WARHOLS = [
    warhol('#ff4fa3', '#d8317f', '#ffe94d', '#ffab1f', '#2fd3d3', '#14909f', '#ff2b2b', '#2a2ad8', '#ffffff', '#ff8a00', [9, -6]),
    warhol('#ff9f1a', '#e07400', '#8fd8ff', '#3f9ff0', '#ff3d9a', '#b81c70', '#fff04a', '#11a84a', '#ffef3a', '#ffffff', [-8, 5]),
    warhol('#2ec4a6', '#1b977f', '#ff92d0', '#dc56a8', '#ffe600', '#e89a00', '#ff4d1a', '#ffffff', '#2a5cff', '#ffe600', [7, 8]),
    warhol('#c6ec2a', '#93bb12', '#ffffff', '#b4dcff', '#ff2d2d', '#a81414', '#2d6bff', '#ff00a0', '#ff8a00', '#ff2d2d', [-9, -7]),
  ];
  const THIN = { spoke: 1, featherLine: 1, beakLine: 1, pouchLine: 1, chain: 1, chainring: 1, eyeLine: 1, rim: 1 };
  const BLACKLINE = { tire: 1, crank: 1, crankFar: 1, bar: 1 };
  const BLACKFILL = { pupil: 1, wingtip: 1, saddle: 1, hub: 1, pedal: 1, pedalFar: 1 };

  // ------------------------------------------------------- the pelican -----
  function renderPelican(parts, info, o, sch, lineToo) {
    const c = CLX, l = LNX;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, PW, PH); c.setTransform(1, 0, 0, 1, OX, OY);
    c.lineJoin = 'round'; c.lineCap = 'round';
    if (lineToo) { l.setTransform(1, 0, 0, 1, 0, 0); l.clearRect(0, 0, PW, PH); l.setTransform(1, 0, 0, 1, OX, OY); l.lineJoin = 'round'; l.lineCap = 'round'; }
    const ow = sch.ow;
    for (const p of parts) {
      const r = p.role;
      if (r === 'bodyShade') continue;
      const col = sch.col[r];
      if (p.fill) {
        if (col) {
          fillP(c, p.pts, col);
          const sh = sch.shade[r];
          if (sh) crescent(c, p.pts, sh[1], sch.flat ? sh[0] : pat(c, sh[0]));
        }
        if (lineToo) {
          C.path(l, p.pts, true);
          l.globalCompositeOperation = 'destination-out'; l.fillStyle = '#000'; l.fill();
          l.globalCompositeOperation = 'source-over';
          if (BLACKFILL[r] || !col) { l.fillStyle = BLK; l.fill(); }
          if (!p.noOutline) { l.lineWidth = r === 'eyeWhite' || r === 'lid' ? ow * 0.6 : ow; l.strokeStyle = BLK; l.stroke(); }
        }
      } else if (p.line) {
        const w = p.w;
        if (THIN[r]) {
          if (lineToo) { C.path(l, p.pts, !!p.closed); l.lineWidth = Math.max(2.6, w * 1.4); l.strokeStyle = BLK; l.stroke(); }
        } else if (BLACKLINE[r] || !col) {
          if (lineToo) { C.path(l, p.pts, !!p.closed); l.lineWidth = w + ow * 0.5; l.strokeStyle = BLK; l.stroke(); }
        } else {
          C.path(c, p.pts, !!p.closed); c.lineWidth = w; c.strokeStyle = col; c.stroke();
          if (lineToo) {
            C.path(l, p.pts, !!p.closed);
            l.lineWidth = w + ow * 1.1; l.strokeStyle = BLK; l.stroke();
            l.globalCompositeOperation = 'destination-out'; l.lineWidth = w; l.stroke();
            l.globalCompositeOperation = 'source-over';
          }
        }
      }
    }
    // the white highlight shapes on the beak and the frame (on the colour plate)
    const HC = info.headCenter, tilt = (o.headTilt || 0) + (o.lean || 0) * 0.5;
    const Hh = (pts) => G.transform(pts, HC[0], HC[1], 1, tilt);
    const open = (o.beakOpen || 0) * 0.42;
    const hl = Hh(G.rotAround([[40, -7], [96, 1], [146, 21], [104, 8], [44, -2]], 20, 2, -open));
    fillP(c, hl, sch.flat ? 'rgba(255,255,255,0.85)' : WHT);
    if (!sch.flat) { C.path(c, [[-40, -186], [90, -199]], false); c.lineWidth = 2.5; c.strokeStyle = WHT; c.stroke(); }
    if (lineToo) {
      // tyre highlights on the black plate
      l.strokeStyle = WHT; l.lineWidth = 3.2;
      for (const hx of [-122, 122]) { l.beginPath(); l.arc(hx, -78, 72, -2.5, -1.75); l.stroke(); }
    }
  }
  function drawPel(ctx, x, y, s, sch) {
    ctx.drawImage(COL, x + (-OX + sch.reg[0]) * s, y + (-OY + sch.reg[1]) * s, PW * s, PH * s);
    ctx.drawImage(LIN, x - OX * s, y - OY * s, PW * s, PH * s);
  }

  // ----------------------------------------------------------- pose -------
  const tcAt = (t) => t + 1.2 * M.smooth(6.0, 7.2, t); // pedal hard for one extra turn, back in phase
  function pose(t, start) {
    const o = { x: 0, y: 0, s: 1, bike: 'safety', fish: 'stinky' };
    o.crank = PEL.crankAt(start + tcAt(t));
    o.eye = 'open'; o.look = [0.3, 0];
    if (t > 1.15 && t < 2.38) { o.look = [0.6, -0.9]; if (t > 1.9 && t < 1.98) o.blink = 1; }
    if (t >= 2.38 && t < 3.58) o.look = [0.2, 0];
    if (t >= 3.58 && t < 4.75) { o.eye = 'half'; o.look = [0.4, 0.1]; }
    if (t >= 4.75 && t < 5.9) {
      o.eye = 'happy';
      o.headTilt = -0.1 * M.smooth(4.7, 4.85, t);
      o.beakOpen = 0.32 * Math.abs(Math.sin((t - 4.8) * 9)) * (t > 4.8 && t < 5.7 ? 1 : 0);
    }
    if (t >= 5.98 && t < 7.1) { o.eye = 'angry'; o.look = [1, 0.1]; }
    o.lean = 0.13 * M.smooth(5.98, 6.2, t) * (1 - M.smooth(7.0, 8.3, t));
    if (t > 7.15 && t < 7.9) o.eye = 'happy';
    o.bell = t > 7.2 && t < 7.95 ? 1 - (t - 7.2) / 0.75 : 0;
    o.wing = 0.18 * M.pulse(t, 7.16, 0.16);
    return o;
  }
  const roadP = (t) => 520 * t + 1100 * E.inOutSine(M.inv(6.0, 7.4, t));

  // ---------------------------------------------------------- builders -----
  function cloudPts(cx, cy, w, h, seed) {
    const r = PEL.rng(seed), pts = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI + (i / n) * Math.PI, a1 = Math.PI + ((i + 1) / n) * Math.PI;
      const p0 = [cx + Math.cos(a0) * w, cy + Math.sin(a0) * h], p1 = [cx + Math.cos(a1) * w, cy + Math.sin(a1) * h];
      const m = M.mix2(p0, p1, 0.5), out = 0.5 + r() * 0.35;
      const nx = (m[0] - cx) / w, ny = (m[1] - cy) / h;
      pts.push(...G.quad(p0, [m[0] + nx * w * out * 0.45, m[1] + ny * h * out * 1.1], p1, 6));
    }
    pts.push([cx + w, cy + h * 0.25], [cx - w, cy + h * 0.25]);
    return pts;
  }
  function buildSky() {
    const cv = C.make(W, 860), c = cv.getContext('2d');
    c.fillStyle = pat(c, 'sky'); c.fillRect(0, 0, W, 860);
    // sun with red-dot shading
    const sun = G.circle(690, 205, 104, 60);
    printed(c, sun, YEL, 0);
    crescent(c, sun, [-16, -16], pat(c, 'red'));
    inkP(c, sun, 7);
    return cv;
  }
  function buildClouds() {
    const cv = C.make(CW, 420), c = cv.getContext('2d');
    const list = [[260, 170, 170, 70], [1000, 250, 130, 54], [1650, 140, 200, 78], [2150, 290, 120, 48]];
    list.forEach(([x, y, w, h], i) => {
      const p = cloudPts(x, y, w, h, i + 3);
      printed(c, p, WHT, 7);
      crescent(c, p, [0, -14], pat(c, 'blue'));
      inkP(c, p, 7);
      C.path(c, G.quad([x - w * 0.5, y + h * 0.05], [x, y - h * 0.25], [x + w * 0.35, y + h * 0.0], 10), false);
      c.lineWidth = 4; c.strokeStyle = BLK; c.stroke();
    });
    return cv;
  }
  function buildCity() {
    const cv = C.make(CITYW, 860), c = cv.getContext('2d');
    const sil = C.make(CITYW, 860), s = sil.getContext('2d');
    const r = PEL.rng(63);
    let x = 0;
    const blds = [];
    while (x < CITYW) {
      const w = 120 + r() * 170, top = 530 + r() * 190;
      blds.push([x, w, top, r()]);
      x += w + (r() < 0.3 ? 30 : 0);
    }
    for (const [bx, w, top, k] of blds) {
      const body = [[bx, top], [bx + w, top], [bx + w, 842], [bx, 842]];
      const blue = k < 0.62;
      printed(c, body, blue ? BLU : WHT, 0);
      fillP(s, body, '#000');
      // windows
      for (let wy = top + 26; wy < 800; wy += 38) {
        for (let wx = bx + 16; wx < bx + w - 26; wx += 30) {
          const lit = PEL.hash(wx | 0, wy | 0, 4) < 0.45;
          c.fillStyle = blue ? (lit ? YEL : BLK) : lit ? YEL : BLU;
          c.fillRect(wx + 2, wy + 2, 16, 22);
          c.lineWidth = 2.5; c.strokeStyle = BLK; c.strokeRect(wx, wy, 16, 22);
        }
      }
      if (!blue) { c.fillStyle = pat(c, 'blue'); c.fillRect(bx + w - 26, top, 26, 842 - top); }
      inkP(c, body, 6);
      if (k > 0.8) {
        // rooftop water tower
        const tx = bx + w * 0.3;
        printed(c, [[tx, top - 70], [tx + 50, top - 70], [tx + 50, top - 16], [tx, top - 16]], RED, 5);
        inkP(c, [[tx - 6, top - 70], [tx + 25, top - 100], [tx + 56, top - 70]], 5, false);
        inkP(c, [[tx + 6, top - 16], [tx + 2, top]], 4, false); inkP(c, [[tx + 44, top - 16], [tx + 48, top]], 4, false);
      } else if (k > 0.7) {
        // billboard
        const bb = [[bx + 10, top - 92], [bx + w - 10, top - 92], [bx + w - 10, top - 22], [bx + 10, top - 22]];
        printed(c, bb, RED, 6);
        T.draw(c, 'EAT', bx + w / 2, top - 57, { size: 44, font: LATIN, weight: 900, color: WHT, align: 'center', base: 'middle' });
        inkP(c, [[bx + 30, top - 22], [bx + 30, top]], 5, false); inkP(c, [[bx + w - 30, top - 22], [bx + w - 30, top]], 5, false);
      }
    }
    // an Empire-State spire
    const ex = 1500;
    const spire = [[ex, 300], [ex + 30, 300], [ex + 30, 250], [ex + 42, 250], [ex + 42, 230], [ex + 46, 160], [ex + 50, 230], [ex + 54, 230], [ex + 54, 250], [ex + 66, 250], [ex + 66, 300], [ex + 96, 300], [ex + 96, 842], [ex, 842]];
    printed(c, spire, YEL, 0);
    fillP(s, spire, '#000');
    c.fillStyle = pat(c, 'red'); c.fillRect(ex + 66, 300, 30, 542);
    for (let wy = 320; wy < 820; wy += 30) for (let wx = ex + 10; wx < ex + 86; wx += 22) { c.fillStyle = BLK; c.fillRect(wx, wy, 10, 16); }
    inkP(c, spire, 6);
    return [cv, sil];
  }
  function buildRoad() {
    const cv = C.make(W, 260), c = cv.getContext('2d');
    c.fillStyle = WHT; c.fillRect(0, 0, W, 260);
    c.fillStyle = pat(c, 'grey'); c.fillRect(0, 0, W, 260);
    c.fillStyle = BLK; c.fillRect(0, 6, W, 9);
    c.fillStyle = WHT; c.fillRect(0, 0, W, 6);
    return cv;
  }
  function buildProps() {
    const mk = (w, h, fn) => { const cv = C.make(w, h), c = cv.getContext('2d'); c.lineJoin = 'round'; fn(c, w, h); return cv; };
    const hydrant = mk(120, 170, (c) => {
      const body = S([[34, 160], [34, 70], [40, 50], [60, 38], [80, 50], [86, 70], [86, 160]], 6);
      printed(c, body, RED, 6);
      crescent(c, body, [-10, 0], pat(c, 'black'));
      inkP(c, body, 6);
      printed(c, [[24, 152], [96, 152], [96, 166], [24, 166]], RED, 5);
      printed(c, [[16, 88], [36, 88], [36, 108], [16, 108]], RED, 5);
      printed(c, [[84, 88], [104, 88], [104, 108], [84, 108]], RED, 5);
      printed(c, G.ellipse(60, 38, 18, 10, 0, 20), RED, 5);
      fillP(c, [[46, 70], [52, 70], [52, 140], [46, 140]], WHT);
    });
    const lamp = mk(140, 560, (c) => {
      printed(c, [[62, 120], [78, 120], [80, 556], [60, 556]], BLU, 5);
      printed(c, [[40, 540], [100, 540], [104, 556], [36, 556]], BLU, 5);
      const head = [[40, 60], [100, 60], [86, 120], [54, 120]];
      printed(c, head, YEL, 6);
      crescent(c, head, [0, -16], pat(c, 'red'));
      inkP(c, head, 6);
      printed(c, [[30, 48], [110, 48], [100, 62], [40, 62]], BLK, 5);
      inkP(c, [[70, 40], [70, 48]], 6, false);
    });
    const mailbox = mk(150, 220, (c) => {
      const box = S([[20, 190], [20, 70], [40, 30], [75, 18], [110, 30], [130, 70], [130, 190]], 6);
      printed(c, box, BLU, 6);
      crescent(c, box, [-14, 0], pat(c, 'black'));
      inkP(c, box, 6);
      T.draw(c, 'MAIL', 75, 120, { size: 30, font: LATIN, weight: 900, color: WHT, align: 'center', base: 'middle' });
      inkP(c, [[30, 190], [26, 216]], 7, false); inkP(c, [[120, 190], [124, 216]], 7, false);
    });
    return [hydrant, lamp, mailbox];
  }
  function buildGirl() {
    const cv = C.make(820, 1028), c = cv.getContext('2d');
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.fillStyle = YEL; c.fillRect(0, 0, 820, 1028);
    // red Ben-Day field fading in from the corner
    c.save(); c.globalAlpha = 0.9;
    const g = C.make(820, 1028), gx = g.getContext('2d');
    gx.fillStyle = pat(gx, 'red'); gx.fillRect(0, 0, 820, 1028);
    gx.globalCompositeOperation = 'destination-in';
    const rg = gx.createRadialGradient(820, 1028, 100, 820, 1028, 700);
    rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    gx.fillStyle = rg; gx.fillRect(0, 0, 820, 1028);
    c.drawImage(g, 0, 0); c.restore();
    const skin = pat(c, 'skin');
    // hair (behind)
    const hairBack = S([[250, 300], [380, 222], [570, 232], [700, 330], [742, 480], [712, 640], [738, 820], [800, 1060], [560, 1060], [600, 880], [596, 760], [300, 700], [236, 820], [196, 1060], [20, 1060], [112, 860], [146, 680], [160, 500], [188, 380]]);
    printed(c, hairBack, BLU, 7);
    // blouse + neck
    const blouse = [[90, 1060], [150, 975], [320, 925], [470, 945], [620, 925], [760, 985], [820, 1060]];
    printed(c, blouse, WHT, 7);
    crescent(c, blouse, [0, -24], pat(c, 'blue'));
    inkP(c, blouse, 7);
    inkP(c, G.quad([330, 935], [420, 1010], [470, 950], 10), 5, false);
    const neck = [[388, 740], [530, 740], [548, 880], [560, 950], [470, 975], [358, 948], [378, 880]];
    printed(c, neck, WHT, 0); c.save(); C.path(c, neck, true); c.clip(); c.fillStyle = skin; c.fillRect(300, 700, 300, 300); c.restore();
    crescent(c, neck, [26, 0], pat(c, 'red'));
    inkP(c, neck, 7);
    // face
    const face = S([[330, 400], [432, 350], [548, 372], [608, 442], [618, 544], [602, 646], [560, 734], [490, 794], [418, 792], [348, 742], [300, 650], [284, 540], [294, 456]], 8);
    printed(c, face, WHT, 0);
    c.save(); C.path(c, face, true); c.clip(); c.fillStyle = skin; c.fillRect(250, 330, 400, 480); c.restore();
    crescent(c, face, [24, -6], pat(c, 'red'));
    inkP(c, face, 7);
    // brows (sad: inner ends raised)
    C.brush(c, G.quad([300, 462], [352, 438], [420, 432], 12), 9, BLK, { taper: 0.4, rough: 0.1 });
    C.brush(c, G.quad([488, 428], [540, 432], [584, 452], 12), 8, BLK, { taper: 0.4, rough: 0.1 });
    // blue eye-shadow, eyes
    const eye = (cx, cy, w, h, ir) => {
      const up = G.quad([cx - w / 2, cy + 4], [cx - w * 0.05, cy - h * 1.15], [cx + w / 2, cy - h * 0.1], 16);
      const lo = G.quad([cx + w / 2, cy - h * 0.1], [cx + w * 0.05, cy + h * 0.95], [cx - w / 2, cy + 4], 16);
      const shadow = G.quad([cx - w / 2 - 6, cy - 2], [cx - w * 0.05, cy - h * 2.1], [cx + w / 2 + 8, cy - h * 0.3], 16).concat(up.slice().reverse());
      fillP(c, shadow, BLU);
      const al = up.concat(lo);
      fillP(c, al, WHT);
      c.save(); C.path(c, al, true); c.clip();
      fillP(c, G.circle(cx + 6, cy - h * 0.12, ir, 30), BLU);
      fillP(c, G.circle(cx + 6, cy - h * 0.12, ir * 0.46, 20), BLK);
      fillP(c, G.circle(cx + 12, cy - h * 0.3, ir * 0.25, 12), WHT);
      c.restore();
      C.brush(c, up, 11, BLK, { taper: 0.18, rough: 0.05 });
      inkP(c, lo, 3.5, false);
      for (let i = 0; i < 6; i++) {
        const p = up[3 + i * 2], nx = (p[0] - cx) / w, a = -Math.PI / 2 + nx * 1.6 - 0.25;
        C.brush(c, [p, [p[0] + Math.cos(a) * 16, p[1] + Math.sin(a) * 16], [p[0] + Math.cos(a + 0.4) * 26, p[1] + Math.sin(a + 0.4) * 24]], 5, BLK, { taper: 0.5, rough: 0.05 });
      }
    };
    eye(366, 520, 118, 46, 21);
    eye(532, 512, 88, 38, 17);
    // static tears pooled on the lids
    const tear = (x, y, s) => {
      const p = G.spline([[x, y - 26 * s], [x + 13 * s, y - 2 * s], [x + 12 * s, y + 12 * s], [x, y + 18 * s], [x - 12 * s, y + 12 * s], [x - 13 * s, y - 2 * s]], 6, true);
      fillP(c, p, WHT); crescent(c, p, [-5 * s, -6 * s], BLU); inkP(c, p, 4.5);
      fillP(c, G.ellipse(x - 4 * s, y + 2 * s, 3 * s, 5 * s, 0.3, 10), WHT);
    };
    tear(330, 572, 1.1); tear(410, 566, 0.9); tear(560, 556, 0.85);
    // mouth: open, crying
    const lipsOut = S([[392, 694], [430, 676], [456, 684], [482, 674], [522, 690], [500, 736], [458, 750], [414, 736]], 6);
    printed(c, lipsOut, RED, 0);
    const inner = S([[404, 698], [456, 692], [510, 694], [486, 720], [456, 728], [424, 720]], 6);
    fillP(c, inner, BLK);
    fillP(c, [[414, 698], [500, 696], [494, 706], [420, 707]], WHT);
    inkP(c, lipsOut, 5.5);
    fillP(c, G.ellipse(452, 740, 18, 4, 0, 12), WHT);
    // the hand pinching her nose (red nails)
    const hand = S([[820, 1060], [700, 1000], [640, 900], [612, 800], [600, 720], [566, 664], [524, 626], [512, 600], [532, 590], [578, 616], [626, 660], [640, 640], [600, 600], [560, 566], [540, 548], [552, 534], [600, 552], [670, 610], [720, 690], [760, 800], [820, 900]], 6);
    printed(c, hand, WHT, 0);
    c.save(); C.path(c, hand, true); c.clip(); c.fillStyle = skin; c.fillRect(480, 500, 360, 560); c.restore();
    crescent(c, hand, [-22, 0], pat(c, 'red'));
    inkP(c, hand, 7);
    inkP(c, G.quad([626, 660], [600, 700], [612, 760], 10), 5, false);
    inkP(c, G.quad([670, 610], [690, 680], [670, 740], 10), 4, false);
    for (const [x, y, a] of [[520, 600, -2.4], [552, 542, -2.6]]) {
      const nail = G.ellipse(x, y, 15, 9, a, 16);
      printed(c, nail, RED, 4);
      fillP(c, G.ellipse(x + 2, y - 2, 5, 2, a, 8), WHT);
    }
    // nose bridge peeking above the fingers
    inkP(c, G.quad([478, 540], [470, 574], [486, 592], 10), 4.5, false);
    // hair front: fringe + strands + white highlight swooshes
    const fringe = S([[292, 470], [300, 382], [380, 306], [500, 284], [624, 330], [664, 430], [640, 480], [612, 410], [560, 372], [500, 366], [440, 392], [380, 426], [336, 470]]);
    printed(c, fringe, BLU, 7);
    const strands = [
      [[230, 360], [170, 560], [150, 760], [96, 1000]], [[290, 420], [228, 600], [220, 760], [200, 1000]],
      [[360, 320], [470, 300], [600, 350], [660, 440]], [[680, 380], [720, 520], [690, 680], [740, 900]],
      [[330, 400], [420, 346], [520, 340], [610, 400]],
    ];
    strands.forEach((s, i) => C.brush(c, G.spline(s, 10), 7 + (i % 2) * 3, BLK, { taper: 0.25, rough: 0.1 }));
    const swoosh = (ctrl, w) => { const line = G.spline(ctrl, 10), tube = G.tube(line, (u) => w * Math.sin(Math.PI * u)); fillP(c, tube, WHT); inkP(c, tube, 3.5); };
    swoosh([[200, 420], [170, 560], [160, 700]], 22);
    swoosh([[410, 330], [500, 312], [580, 340]], 18);
    swoosh([[700, 470], [708, 600], [690, 700]], 18);
    swoosh([[120, 880], [140, 760], [176, 640]], 16);
    return cv;
  }
  function buildTex() {
    const sm = C.make(240, 135), s = sm.getContext('2d'), si = s.createImageData(240, 135);
    for (let y = 0; y < 135; y++) for (let x = 0; x < 240; x++) {
      const v = 246 + (PEL.fbm(x * 0.06, y * 0.06, 3, 91) - 0.5) * 22, i = (y * 240 + x) * 4;
      si.data[i] = v; si.data[i + 1] = v - 3; si.data[i + 2] = v - 12; si.data[i + 3] = 255;
    }
    s.putImageData(si, 0, 0);
    const cv = C.make(W, H), c = cv.getContext('2d');
    c.drawImage(sm, 0, 0, W, H);
    const img = c.getImageData(0, 0, W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, h = PEL.hash(x, y, 17);
      let n = (h - 0.5) * 14;
      if (h > 0.9993) n -= 70; // ink specks
      if ((x * 7 + y * 3) % 211 === 0) n -= 10; // fibres
      d[i] = M.clamp(d[i] + n, 0, 255); d[i + 1] = M.clamp(d[i + 1] + n, 0, 255); d[i + 2] = M.clamp(d[i + 2] + n, 0, 255);
    }
    c.putImageData(img, 0, 0);
    return cv;
  }

  // ------------------------------------------------------ panel content ----
  // the riding street, drawn in screen-space coordinates of a full panel
  function rideContent(ctx, t, sch, px, parts) {
    const P = roadP(t);
    const zoom = M.smooth(5.98, 6.2, t) * (1 - M.smooth(7.0, 8.0, t));
    if (sch.flat) {
      ctx.fillStyle = sch.bg; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 0.16;
      const off = (0.16 * P) % CITYW;
      ctx.drawImage(CITYSIL, -off, 0); ctx.drawImage(CITYSIL, CITYW - off, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = sch.ground; ctx.fillRect(0, GY + 4, W, H - GY);
      ctx.fillStyle = BLK; ctx.fillRect(0, GY + 4, W, 10);
    } else {
      ctx.drawImage(SKY, 0, 0);
      const co = (18 * t + 0.05 * P) % CW;
      ctx.drawImage(CLOUDS, -co, 30); ctx.drawImage(CLOUDS, CW - co, 30);
      const off = (0.16 * P) % CITYW;
      ctx.drawImage(CITY, -off, 0); ctx.drawImage(CITY, CITYW - off, 0);
      ctx.drawImage(ROAD, 0, GY - 6);
      // lane dashes
      for (let x = -((P * 1.0) % 340); x < W; x += 340) {
        printed(ctx, [[x, 968], [x + 170, 968], [x + 158, 986], [x - 12, 986]], YEL, 4);
      }
      // street furniture on the kerb
      const kinds = [0, 1, 2, 1];
      for (let i = 0; i < 4; i++) {
        let x = ((i * 760 - P * 0.92) % 3040 + 3040) % 3040 - 300;
        const sp = PROPS[kinds[i]];
        ctx.drawImage(sp, x, GY - sp.height + 6);
      }
      // ZOOM: speed lines across the sky
      if (zoom > 0.01) {
        ctx.save(); ctx.globalAlpha = zoom;
        const f = Math.floor(t * 15);
        for (let i = 0; i < 26; i++) {
          const y = 60 + PEL.hash(i, f, 2) * 740, L = 300 + PEL.hash(i, f, 3) * 900, x = PEL.hash(i, f, 4) * W;
          ctx.fillStyle = BLK;
          ctx.beginPath(); ctx.moveTo(x, y - 3); ctx.lineTo(x + L, y); ctx.lineTo(x, y + 3); ctx.fill();
        }
        ctx.restore();
      }
    }
    // motion lines + dust puffs behind the rear wheel
    const f = Math.floor(t * 12), xr = px - 214;
    ctx.fillStyle = BLK;
    for (let i = 0; i < 6; i++) {
      const y = 650 + i * 34 + (i > 3 ? 20 : 0), L = (60 + PEL.hash(i, f, 7) * 140) * (1 + zoom * 1.6);
      ctx.beginPath(); ctx.moveTo(xr - L, y - 2); ctx.lineTo(xr - 10, y - 4.5); ctx.lineTo(xr - 10, y + 4.5); ctx.lineTo(xr - L, y + 2); ctx.fill();
    }
    for (let k = 0; k < 3; k++) {
      const u = (((t * 2.2 + k / 3) % 1) + 1) % 1;
      const x = px - 200 - u * (170 + zoom * 200), y = GY - 8 - u * 22, r = 12 + u * 20;
      ctx.globalAlpha = 1 - u;
      for (const [dx, dy, rr] of [[0, 0, 1], [r * 0.9, 4, 0.7], [-r * 0.8, 6, 0.6]]) {
        ctx.beginPath(); ctx.arc(x + dx, y + dy, r * rr, 0, TAU);
        ctx.fillStyle = sch.flat ? sch.ground : WHT; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = BLK; ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    drawPel(ctx, px, GY, 1, sch);
  }
  // comic stink lines, rising from the fish (content space)
  function stinkPts(base, t, i, len) {
    const pts = [];
    for (let k = 0; k <= 22; k++) {
      const u = k / 22;
      pts.push([base[0] - u * len * 0.55 + Math.sin(u * 9.5 + t * 7 + i * 2.1) * 10 * (0.4 + u), base[1] - u * len]);
    }
    return pts;
  }
  function stinkStroke(ctx, pts, w) {
    C.stroke(ctx, pts, BLK, w + 7);
    C.stroke(ctx, pts, GRN, w);
  }
  function fishPt(info, px, py, s) {
    const fb = info.fishBody;
    let x = 0, y = 0;
    for (const p of fb) { x += p[0]; y += p[1]; }
    return [px + (x / fb.length) * s, py + (y / fb.length) * s];
  }

  // ---------------------------------------------------------------- scene ---
  const SCENE = {
    id: 'popart',
    year: 1963,
    place: '波普艺术 · 漫画',
    placeEn: 'Pop Art · Comic Panels',
    fresh: 6,
    hudDark: true,
    transitionIn: 'iris',
    cues: [
      { t: 1.2, sfx: 'pop', gain: 0.35 },
      { t: 2.4, sfx: 'pop' },
      { t: 3.6, sfx: 'ooh', gain: 0.4 },
      { t: 4.8, sfx: 'boing' },
      { t: 6.0, sfx: 'whoosh' },
      { t: 7.2, sfx: 'bell' },
    ],
    init() {
      TILES = {
        sky: dotTile(BLU, 15, 4.3, WHT), skin: dotTile(RED, 12, 3.3, WHT), blue: dotTile(BLU, 11, 3.3, null),
        red: dotTile(RED, 11, 3.5, null), black: dotTile(BLK, 10, 2.8, null), grey: dotTile(BLK, 11, 2.5, WHT),
      };
      COL = C.make(PW, PH); CLX = COL.getContext('2d');
      LIN = C.make(PW, PH); LNX = LIN.getContext('2d');
      SKY = buildSky();
      CLOUDS = buildClouds();
      [CITY, CITYSIL] = buildCity();
      ROAD = buildRoad();
      PROPS = buildProps();
      GIRL = buildGirl();
      TEX = buildTex();
    },
    render(ctx, t) {
      const start = this.start;
      const o = pose(t, start);
      const { parts, info } = PEL.pelican.parts(o);
      ctx.save();
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);

      // pelican position inside the content (surges forward on ZOOM)
      const surge = 150 * E.outCubic(M.inv(6.0, 6.35, t)) * (1 - E.inOutSine(M.inv(6.7, 8.6, t)));
      const px = AX + surge;

      if (t < 2.38) {
        // ---------------- single panel ----------------
        renderPelican(parts, info, o, COMIC, true);
        ctx.save(); ctx.beginPath(); ctx.rect(...L1); ctx.clip();
        rideContent(ctx, t, COMIC, px, parts);
        const fp = fishPt(info, px, GY, 1);
        for (let i = 0; i < 3; i++) stinkStroke(ctx, stinkPts([fp[0] - 6 + i * 26, fp[1] - 34 + (i % 2) * 8], t, i, 78 + i * 14), 6);
        // caption box
        printed(ctx, [[50, 50], [600, 50], [600, 150], [50, 150]], '#ffe14a', 6);
        words(ctx, '与此同时……', 325, 92, 54);
        T.draw(ctx, '1963 · NEW YORK', 325, 132, { size: 22, font: LATIN, weight: 800, color: BLK, align: 'center', base: 'middle', spacing: 4 });
        // thought bubble
        const kb = E.outBack(M.inv(1.2, 1.42, t), 2.2);
        thought(ctx, 1400, 215, 250, 100, [[1135, 345, 26], [1050, 392, 17], [990, 420, 11]], kb);
        if (kb > 0.6) {
          ctx.save(); ctx.translate(1400, 215); ctx.scale(kb, kb);
          words(ctx, '要迟到了……', 0, 4, 72);
          ctx.restore();
        }
        ctx.restore();
        border(ctx, L1);
      } else if (t < 3.58) {
        // ---------------- Warhol 2×2 ----------------
        const k = E.outBack(M.inv(2.38, 2.58, t), 1.6);
        const qw = (1868 - 20) / 2, qh = (1028 - 20) / 2;
        const quads = [[26, 26], [26 + qw + 20, 26], [26, 26 + qh + 20], [26 + qw + 20, 26 + qh + 20]];
        // black plate shared by all four (thicker, silkscreen-heavy)
        renderPelican(parts, info, o, WARHOLS[0], true);
        quads.forEach(([qx, qy], i) => {
          const sch = WARHOLS[i];
          if (i > 0) renderPelican(parts, info, o, sch, false);
          const r = lerpR(L1, [qx, qy, qw, qh], k);
          const crop = lerpR([0, 0, W, H], [250, 290, 1120, (1120 * qh) / qw], k);
          const sc = r[2] / crop[2];
          ctx.save();
          ctx.beginPath(); ctx.rect(...r); ctx.clip();
          ctx.translate(r[0], r[1] + (r[3] - crop[3] * sc) / 2); ctx.scale(sc, sc); ctx.translate(-crop[0], -crop[1]);
          rideContent(ctx, t, sch, px, parts);
          ctx.restore();
          border(ctx, r);
        });
      } else {
        // ---------------- two panels, then ZOOM back to one ----------------
        const sIn = E.outCubic(M.inv(3.58, 3.78, t));
        const kz = E.inOutCubic(M.inv(5.98, 6.22, t));
        const gR = [M.lerp(-850, GIRL_R[0], sIn) - kz * 900, GIRL_R[1], GIRL_R[2], GIRL_R[3]];
        const pR0 = [M.lerp(W + 40, PEL_R[0], sIn), PEL_R[1], PEL_R[2], PEL_R[3]];
        const pR = lerpR(pR0, L1, kz);
        // camera of the pelican panel: content point (870,600) → panel centre, scale 0.92 → identity
        const cs = M.lerp(0.92, 1, kz);
        const cx = M.lerp(pR0[0] + 512 - 870 * 0.92, 0, kz), cy = M.lerp(560 - 600 * 0.92, 0, kz);
        renderPelican(parts, info, o, COMIC, true);
        ctx.save(); ctx.beginPath(); ctx.rect(...pR); ctx.clip();
        ctx.translate(cx, cy); ctx.scale(cs, cs);
        rideContent(ctx, t, COMIC, px, parts);
        ctx.restore();
        border(ctx, pR);
        // the girl
        if (gR[0] + gR[2] > 0) {
          ctx.save(); ctx.beginPath(); ctx.rect(...gR); ctx.clip();
          const sob = Math.sin(t * 15) * 3 * (t > 3.7 ? 1 : 0);
          ctx.drawImage(GIRL, gR[0], gR[1] + sob);
          // fresh tears running down
          for (const [x0, y0, ph] of [[338, 600, 0], [560, 580, 0.45]]) {
            const u = ((t - 3.6) * 1.1 + ph) % 1;
            const x = gR[0] + x0 - u * 8, y = gR[1] + y0 + u * 150 + sob;
            const p = G.spline([[x, y - 22], [x + 11, y], [x + 10, y + 11], [x, y + 16], [x - 10, y + 11], [x - 11, y]], 5, true);
            ctx.globalAlpha = 1 - M.smooth(0.75, 1, u);
            fillP(ctx, p, WHT); crescent(ctx, p, [-4, -5], BLU); inkP(ctx, p, 4);
            ctx.globalAlpha = 1;
          }
          ctx.restore();
          border(ctx, gR);
        }
        // stink lines: from the fish, across the gutter, into her panel
        const fp = fishPt(info, px, GY, 1);
        const fs = [cx + fp[0] * cs, cy + fp[1] * cs];
        const grow = M.smooth(3.7, 4.4, t) * (1 - kz);
        if (grow > 0.01) {
          const tgt = [gR[0] + 520, gR[1] + 590];
          for (let i = 0; i < 3; i++) {
            const pts = [];
            for (let k = 0; k <= 40; k++) {
              const u = k / 40;
              const x = M.lerp(fs[0] - 10, tgt[0] + i * 26, u);
              const y = M.lerp(fs[1] - 20 + i * 18, tgt[1] - 40 + i * 34, u) - Math.sin(Math.PI * u) * (190 - i * 40) + Math.sin(u * 13 - t * 7 + i * 2) * 15;
              pts.push([x, y]);
            }
            stinkStroke(ctx, G.partial(pts, grow), 7);
          }
        }
        // stink rising straight up as well
        for (let i = 0; i < 2; i++) stinkStroke(ctx, stinkPts([fs[0] + 10 + i * 26, fs[1] - 34], t, i, 80 * cs), 6);
        // her balloon
        const kg = E.outBack(M.inv(3.62, 3.82, t), 2) * (1 - kz);
        if (gR[0] > -800) {
          balloon(ctx, gR[0] + 404, 165, 360, 118, [gR[0] + 560, 330], kg);
          if (kg > 0.6) {
            ctx.save(); ctx.translate(gR[0] + 404, 165); ctx.scale(kg, kg);
            words(ctx, '哦，鹈鹕……', 0, -38, 60);
            words(ctx, '你的鱼……好臭！', 0, 40, 60);
            ctx.restore();
          }
        }
        // his answer
        const kp = E.outBack(M.inv(4.8, 5.0, t), 2.2) * (1 - M.smooth(5.92, 6.02, t));
        const hd = PEL.pelican.toScreen({ x: px, y: GY, s: 1 }, [info.headCenter[0] + 50, info.headCenter[1] - 44]);
        balloon(ctx, pR[0] + 500, 168, 440, 104, [cx + hd[0] * cs, cy + hd[1] * cs], kp);
        if (kp > 0.6) {
          ctx.save(); ctx.translate(pR[0] + 500, 168); ctx.scale(kp, kp);
          words(ctx, '这是六千年的味道！', 0, 4, 70);
          ctx.restore();
        }
        // ZOOM!
        const zt = t - 6.0;
        if (zt > 0 && zt < 1.2) {
          const fade = 1 - M.smooth(0.95, 1.2, zt);
          const kb = E.outBack(M.inv(0, 0.2, zt), 2);
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.translate(1390, 300); ctx.rotate(-0.08); ctx.scale(kb, kb);
          const bp = burstPts(0, 0, 330, 210, 14, 6);
          fillP(ctx, bp.map(([x, y]) => [x + 12, y + 12]), BLK);
          printed(ctx, bp, WHT, 9);
          const letters = 'ZOOM!';
          ctx.font = `900 italic 176px ${LATIN}`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
          let x = -235;
          for (let i = 0; i < letters.length; i++) {
            const ch = letters[i], lk = E.outBack(M.inv(0.04 + i * 0.05, 0.2 + i * 0.05, zt), 3);
            const w = ctx.measureText(ch).width;
            ctx.save(); ctx.translate(x + w / 2, -i * 9); ctx.scale(lk, lk);
            ctx.fillStyle = BLK; ctx.fillText(ch, 9, 9);
            ctx.lineWidth = 26; ctx.strokeStyle = BLK; ctx.strokeText(ch, 0, 0);
            ctx.lineWidth = 12; ctx.strokeStyle = RED; ctx.strokeText(ch, 0, 0);
            ctx.fillStyle = YEL; ctx.fillText(ch, 0, 0);
            ctx.restore();
            x += w * 0.92;
          }
          ctx.restore();
        }
        // 叮铃!!
        const bt = t - 7.2;
        if (bt > -0.02 && bt < 1.0) {
          const kb = E.outBack(M.inv(-0.02, 0.16, bt), 2.4) * (1 - M.smooth(0.75, 1.0, bt));
          const bell = PEL.pelican.toScreen({ x: px, y: GY, s: 1 }, info.bike.bell);
          const bx = bell[0] + 340, by = bell[1] - 300;
          ctx.save(); ctx.translate(bx, by); ctx.rotate(0.06 + Math.sin(bt * 30) * 0.03 * (1 - bt)); ctx.scale(kb, kb);
          const bp = burstPts(0, 0, 200, 132, 12, 9, 0.2);
          fillP(ctx, bp.map(([x, y]) => [x + 10, y + 10]), BLK);
          printed(ctx, bp, RED, 8);
          T.draw(ctx, '叮铃!!', 0, 6, { size: 96, font: 'bold', color: YEL, align: 'center', base: 'middle', stroke: BLK, strokeW: 14 });
          T.draw(ctx, '叮铃!!', 0, 6, { size: 96, font: 'bold', color: YEL, align: 'center', base: 'middle' });
          ctx.restore();
          // ring lines around the bell
          ctx.save(); ctx.globalAlpha = kb;
          for (let i = 0; i < 3; i++) {
            const a = -1.1 + i * 0.45;
            C.stroke(ctx, [[bell[0] + Math.cos(a) * 26, bell[1] + Math.sin(a) * 26], [bell[0] + Math.cos(a) * 52, bell[1] + Math.sin(a) * 52]], BLK, 5);
          }
          ctx.restore();
        }
      }
      // newsprint
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(TEX, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
    },
  };
  PEL.scene(SCENE);
})();
