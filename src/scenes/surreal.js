// ============================================================================
// 1931 · Surrealism · The Persistence of Memory (an homage to Dalí, original
// composition). Golden-hour light from a low sun at the left, a mirror-calm
// sea under the Cap de Creus cliffs, an empty plain with long cast shadows,
// a pale plinth with a dead olive tree, limp watches, a closed orange watch
// crawling with ants, a soft sleeping form — all glass-smooth oil under
// varnish and craquelure. The pelican is modelled in the same smooth glazes
// and the same light, casts the same long shadow, and the craquelure runs
// across it too.
// Gag: the delivery is 5,906 years late. A pocket watch on the handlebar
// melts; the wheels go soft; ants (decay) march to the stinky fish; the
// pelican shakes them off — "时间已经没有意义了。"
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = PEL.W, H = PEL.H, TAU = Math.PI * 2;
  const AX = PEL.ANCHOR.x, AY = PEL.ANCHOR.y;
  const LX = -0.62, LY = -0.78; // toward the low sun (upper left)
  const HOR = 588;

  // ------------------------------------------------------------ layout ----
  // plinth: front face + top face + the sunlit left side (vanishing point near the centre)
  const PL = { fl: [1160, 700], fr: [1760, 700], bl: [1096, 664], br: [1490, 664], base: 834, sideB: [1096, 755] };
  const TRUNK = [[1206, 680], [1199, 640], [1206, 600], [1192, 560], [1188, 524]];
  const TWIG = [[1188, 524], [1160, 494], [1126, 466], [1092, 446], [1060, 438]];
  const BRANCH = [[1190, 528], [1236, 486], [1290, 456], [1350, 436], [1416, 430], [1446, 420]];
  const ORANGE = [1300, 684];
  const CRK = { x: 540, y: 290, w: 700, h: 620 }; // craquelure overlay patch over the pelican
  const SHC = { x: 560, y: 812, w: 1200, h: 200 }; // shadow buffer

  // ----------------------------------------------------------- helpers ----
  const box = (pts) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of pts) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, r: Math.max(4, Math.hypot(x1 - x0, y1 - y0) / 2), x0, y0, x1, y1 };
  };
  function smooth(ctx, pts, R, opt = {}) {
    const b = box(pts);
    const g = ctx.createRadialGradient(b.cx + LX * b.r * 0.55, b.cy + LY * b.r * 0.55, b.r * 0.04, b.cx + LX * b.r * 0.12, b.cy + LY * b.r * 0.12, b.r * 1.22);
    g.addColorStop(0, R.hi); g.addColorStop(0.5, R.mid); g.addColorStop(1, R.lo);
    C.path(ctx, pts, true);
    ctx.fillStyle = g; ctx.fill();
    if (opt.edge !== false && b.r > 9) {
      ctx.save(); ctx.clip();
      ctx.strokeStyle = R.edge; ctx.lineJoin = 'round';
      ctx.lineWidth = Math.min(18, b.r * 0.42); ctx.stroke();
      ctx.lineWidth = Math.min(7, b.r * 0.16); ctx.stroke();
      // warm bounce light from the plain along the lower edge
      if (opt.bounce) {
        const bg = ctx.createLinearGradient(0, b.y1, 0, b.y1 - b.r * 0.6);
        bg.addColorStop(0, 'rgba(240,170,80,0.32)'); bg.addColorStop(1, 'rgba(240,170,80,0)');
        ctx.fillStyle = bg; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
      }
      ctx.restore();
    }
    if (opt.spec) {
      const sx = b.cx + LX * b.r * opt.spec, sy = b.cy + LY * b.r * opt.spec, sr = b.r * (opt.specR || 0.22);
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      sg.addColorStop(0, 'rgba(255,252,236,0.85)'); sg.addColorStop(0.4, 'rgba(255,248,225,0.35)'); sg.addColorStop(1, 'rgba(255,248,225,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
    }
  }
  function tube(ctx, pts, w, R, closed) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    C.path(ctx, pts, closed); ctx.strokeStyle = R.lo; ctx.lineWidth = w + 1.2; ctx.stroke();
    ctx.strokeStyle = R.mid; ctx.lineWidth = w * 0.66; ctx.stroke();
    if (w < 3) return;
    ctx.save(); ctx.translate(LX * w * 0.17, LY * w * 0.17);
    C.path(ctx, pts, closed); ctx.strokeStyle = R.hi; ctx.lineWidth = w * 0.3; ctx.stroke();
    ctx.translate(LX * w * 0.05, LY * w * 0.05);
    C.path(ctx, pts, closed); ctx.strokeStyle = 'rgba(255,252,240,0.75)'; ctx.lineWidth = Math.max(0.8, w * 0.1); ctx.stroke();
    ctx.restore();
  }
  const R4 = (hi, mid, lo, edge) => ({ hi, mid, lo, edge });
  const RAMP = {
    plume: R4('#fff7e2', '#eadcc0', '#8e8270', 'rgba(74,52,30,0.30)'),
    plumeFar: R4('#e6dac2', '#bcae94', '#6a5e50', 'rgba(60,40,24,0.35)'),
    wing: R4('#fbf1da', '#dccfb2', '#82765e', 'rgba(70,50,30,0.30)'),
    black: R4('#7a6e62', '#2e2824', '#0c0a08', 'rgba(0,0,0,0.35)'),
    beak: R4('#ffe9a8', '#eaa84a', '#965622', 'rgba(110,50,10,0.32)'),
    beakTip: R4('#ffbc80', '#e07a34', '#8a3a14', 'rgba(90,30,10,0.3)'),
    pouch: R4('#ffdc98', '#dea052', '#86522a', 'rgba(100,50,16,0.3)'),
    leg: R4('#ffbe80', '#e8803a', '#8a3c14', 'rgba(90,30,10,0.3)'),
    legFar: R4('#d89060', '#b05a26', '#5a240c', 'rgba(60,20,6,0.3)'),
    fish: R4('#e4e8d8', '#93a8a2', '#3c4c4c', 'rgba(30,40,40,0.35)'),
    frame: R4('#ff9c84', '#c23a2c', '#4e120c', 'rgba(60,10,6,0.35)'),
    saddle: R4('#b0805c', '#5c3c28', '#1e120a', 'rgba(0,0,0,0.3)'),
    metal: R4('#fffaf0', '#bdb3a0', '#463e34', 'rgba(0,0,0,0.3)'),
    bell: R4('#fff6c0', '#e2b440', '#7a5a14', 'rgba(80,50,0,0.3)'),
    tire: R4('#6a6058', '#1c1816', '#060504', 'rgba(0,0,0,0.3)'),
    stone: R4('#f4e8cc', '#dccaa4', '#9a8664', 'rgba(70,50,30,0.25)'),
    flesh: R4('#fbecd6', '#e2c6a4', '#8e7258', 'rgba(80,50,30,0.3)'),
  };
  const ROLE_R = { thighFar: 'plumeFar', legFar: 'legFar', footFar: 'legFar', neck: 'plume', tail: 'plume', body: 'plume', leg: 'leg', thigh: 'plume', foot: 'leg', wing: 'wing', wingtip: 'black', crest: 'plume', head: 'plume', pouch: 'pouch', beak: 'beak', beakTip: 'beakTip', fish: 'fish', saddle: 'saddle', pedal: 'metal', pedalFar: 'metal', bell: 'bell', frame: 'frame', bar: 'metal', crank: 'metal', crankFar: 'metal', chainring: 'metal', chain: 'metal', rack: 'metal' };
  const SPEC = { body: 0.5, head: 0.5, beak: 0.42, pouch: 0.45, neck: 0.4, wing: 0.45, fish: 0.4, bell: 0.4, saddle: 0.45 };

  // --------------------------------------------------------- the watch ----
  let WATCH = null; // sprite: face of a pocket watch, 170 x 200, centre (85,110)
  function paintWatchFace(x, cx, cy, R, opt = {}) {
    const g = x.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.05, cx, cy, R * 1.05);
    g.addColorStop(0, opt.case0 || '#fff3b4'); g.addColorStop(0.45, opt.case1 || '#dcac44'); g.addColorStop(1, opt.case2 || '#6e4a14');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(60,36,6,0.8)'; x.lineWidth = 1.5; x.stroke();
    if (opt.closed) return;
    const fr = R * 0.84;
    const fg = x.createRadialGradient(cx - fr * 0.3, cy - fr * 0.35, fr * 0.1, cx, cy, fr);
    fg.addColorStop(0, '#fffdf4'); fg.addColorStop(0.7, '#f1e9d4'); fg.addColorStop(1, '#cfc2a0');
    x.fillStyle = fg; x.beginPath(); x.arc(cx, cy, fr, 0, TAU); x.fill();
    x.strokeStyle = '#5a4020'; x.lineWidth = 1.2; x.stroke();
    for (let k = 0; k < 60; k++) {
      const a = (k / 60) * TAU, r0 = fr * (k % 5 ? 0.92 : 0.86);
      x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * fr * 0.96, cy + Math.sin(a) * fr * 0.96);
      x.strokeStyle = '#2a2018'; x.lineWidth = k % 5 ? 0.7 : 1.6; x.stroke();
    }
    const RN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    x.fillStyle = '#2a2018'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `${Math.round(fr * 0.15)}px "Noto Serif SC", serif`;
    RN.forEach((s, k) => { const a = (k / 12) * TAU - Math.PI / 2; x.fillText(s, cx + Math.cos(a) * fr * 0.73, cy + Math.sin(a) * fr * 0.73); });
    if (opt.text) {
      x.fillStyle = '#b01e14'; x.font = `700 ${Math.round(fr * 0.3)}px "Noto Serif SC", serif`; x.fillText('超时', cx, cy - fr * 0.3);
      x.fillStyle = '#2a1a10'; x.font = `700 ${Math.round(fr * 0.22)}px "Noto Serif SC", serif`; x.fillText('5,906 年', cx, cy + fr * 0.33);
    }
    const hand = (a, L, w) => { x.beginPath(); x.moveTo(cx - Math.cos(a) * L * 0.15, cy - Math.sin(a) * L * 0.15); x.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); x.strokeStyle = '#141820'; x.lineWidth = w; x.lineCap = 'round'; x.stroke(); };
    hand(opt.h1 != null ? opt.h1 : -2.4, fr * 0.45, 2.6); hand(opt.h2 != null ? opt.h2 : -0.9, fr * 0.68, 1.6);
    x.fillStyle = '#141820'; x.beginPath(); x.arc(cx, cy, 2.6, 0, TAU); x.fill();
    const gl = x.createLinearGradient(cx - fr, cy - fr, cx, cy);
    gl.addColorStop(0, 'rgba(255,255,255,0.5)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gl; x.beginPath(); x.ellipse(cx - fr * 0.3, cy - fr * 0.35, fr * 0.55, fr * 0.28, -0.7, 0, TAU); x.fill();
  }
  function makeWatch() {
    const c = C.make(170, 200), x = c.getContext('2d');
    // bow and crown
    x.strokeStyle = '#b88a2a'; x.lineWidth = 5; x.beginPath(); x.arc(85, 16, 11, 0, TAU); x.stroke();
    x.strokeStyle = '#fff0b0'; x.lineWidth = 1.5; x.beginPath(); x.arc(84, 15, 11, 3.6, 5.2); x.stroke();
    const cg = x.createLinearGradient(76, 0, 94, 0); cg.addColorStop(0, '#fff0b0'); cg.addColorStop(1, '#8a6018');
    x.fillStyle = cg; x.fillRect(77, 24, 16, 12);
    paintWatchFace(x, 85, 112, 80, { text: true });
    return c;
  }
  // draw the watch sprite warped by vertical strips: map(u) → {x, w, segs:[[v0,v1,y0,y1],...]}
  function warp(ctx, spr, n, map) {
    const sw = spr.width, sh = spr.height, cw = sw / n;
    for (let i = 0; i < n; i++) {
      const m = map((i + 0.5) / n);
      for (const [v0, v1, y0, y1] of m.segs) if (y1 - y0 > 0.2) ctx.drawImage(spr, i * cw, v0 * sh, cw, (v1 - v0) * sh, m.x - 0.4, y0, m.w + 0.8, y1 - y0);
    }
  }

  // ------------------------------------------------------- backdrop -------
  let BG = null, CRKC = null, SHB = null;
  function cracks(x, ox, oy, w, h, clipOut) {
    x.save();
    if (clipOut) { x.beginPath(); x.rect(0, 0, W, H); x.rect(CRK.x, CRK.y, CRK.w, CRK.h); x.clip('evenodd'); }
    x.translate(-ox, -oy);
    const S = 24, i0 = Math.floor(ox / S) - 1, i1 = Math.ceil((ox + w) / S) + 1, j0 = Math.floor(oy / S) - 1, j1 = Math.ceil((oy + h) / S) + 1;
    const P = (i, j) => [i * S + (PEL.hash(i, j, 1) - 0.5) * 22, j * S + (PEL.hash(i, j, 2) - 0.5) * 22];
    const dark = new Path2D(), lite = new Path2D();
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) {
      const a = P(i, j);
      for (const [di, dj, k] of [[1, 0, 3], [0, 1, 4]]) {
        if (PEL.hash(i, j, k) < 0.24) continue;
        const b = P(i + di, j + dj), mx = (a[0] + b[0]) / 2 + (PEL.hash(i, j, k + 5) - 0.5) * 9, my = (a[1] + b[1]) / 2 + (PEL.hash(i, j, k + 7) - 0.5) * 9;
        dark.moveTo(a[0], a[1]); dark.lineTo(mx, my); dark.lineTo(b[0], b[1]);
        lite.moveTo(a[0] + 0.9, a[1] + 0.9); lite.lineTo(mx + 0.9, my + 0.9); lite.lineTo(b[0] + 0.9, b[1] + 0.9);
      }
    }
    x.lineJoin = 'round';
    x.strokeStyle = 'rgba(255,244,214,0.07)'; x.lineWidth = 0.8; x.stroke(lite);
    x.strokeStyle = 'rgba(46,28,12,0.13)'; x.lineWidth = 0.7; x.stroke(dark);
    x.restore();
  }
  function bezPts(pts, n = 40) { return G.spline(pts, Math.max(2, Math.round(n / pts.length)), false); }
  function paintBG(x) {
    const r = PEL.rng(1931);
    // sky
    let g = x.createLinearGradient(0, 0, 0, HOR);
    g.addColorStop(0, '#36546e'); g.addColorStop(0.32, '#6f92a6'); g.addColorStop(0.6, '#b9c6b8'); g.addColorStop(0.84, '#ecdcae'); g.addColorStop(1, '#f6d9a0');
    x.fillStyle = g; x.fillRect(0, 0, W, HOR + 2);
    g = x.createRadialGradient(-80, HOR - 10, 10, -80, HOR - 10, 900);
    g.addColorStop(0, 'rgba(255,236,180,0.85)'); g.addColorStop(0.4, 'rgba(255,220,150,0.3)'); g.addColorStop(1, 'rgba(255,220,150,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, HOR + 2);
    // one thin high cloud
    for (let k = 0; k < 40; k++) {
      const cx = 1250 + k * 14 + Math.sin(k) * 10, cy = 170 + Math.sin(k * 0.3) * 8;
      x.fillStyle = 'rgba(250,242,220,0.05)'; x.beginPath(); x.ellipse(cx, cy, 70, 7, -0.04, 0, TAU); x.fill();
    }
    // the far headland on the left horizon
    x.fillStyle = '#9a8a74';
    C.path(x, [[0, HOR - 14], [80, HOR - 18], [160, HOR - 10], [230, HOR - 4], [260, HOR], [0, HOR]], true); x.fill();
    // the sea
    g = x.createLinearGradient(0, HOR, 0, 624);
    g.addColorStop(0, '#dcdcc4'); g.addColorStop(0.5, '#b2bcb2'); g.addColorStop(1, '#8a9aa0');
    x.fillStyle = g; x.fillRect(0, HOR, W, 40);
    for (let y = HOR + 3; y < 622; y += 3) { x.fillStyle = `rgba(255,250,232,${0.05 + 0.04 * Math.sin(y)})`; x.fillRect(0, y, W, 1); }
    // Cap de Creus cliffs (right) with their mirror image
    const prof = [];
    for (let X = 1180; X <= W + 10; X += 10) {
      const k = (X - 1180) / 740;
      const y = HOR - 6 - 78 * Math.sin(Math.min(1, k * 1.4) * Math.PI * 0.5) * (0.85 + 0.15 * Math.sin(X * 0.02)) - 16 * PEL.fbm(X * 0.012, 3, 3, 7) - (X > 1500 && X < 1640 ? 24 * Math.sin(((X - 1500) / 140) * Math.PI) : 0);
      prof.push([X, y]);
    }
    const cliff = [[1150, HOR], ...prof, [W + 10, HOR]];
    for (const mirror of [1, 0]) {
      x.save();
      if (mirror) { x.translate(0, HOR * 2 + 2); x.scale(1, -1); x.globalAlpha = 0.45; }
      g = x.createLinearGradient(0, HOR - 110, 0, HOR);
      g.addColorStop(0, '#f2c278'); g.addColorStop(0.45, '#c58c48'); g.addColorStop(1, '#6e4c2c');
      C.path(x, cliff, true); x.fillStyle = g; x.fill();
      x.save(); C.path(x, cliff, true); x.clip();
      for (let k = 0; k < 70; k++) {
        const X = 1190 + r() * 730, Y = HOR - 10 - r() * 90;
        const L = 20 + r() * 40, a = 1.2 + r() * 0.6;
        x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * L * 0.5 + 6, Y + Math.sin(a) * L * 0.5, X + Math.cos(a) * L, Y + Math.sin(a) * L);
        x.strokeStyle = 'rgba(70,40,20,0.45)'; x.lineWidth = 1.6 + r() * 2; x.stroke();
        x.strokeStyle = 'rgba(255,226,160,0.45)'; x.lineWidth = 1; x.translate(-1.5, 0); x.stroke(); x.translate(1.5, 0);
      }
      g = x.createLinearGradient(1180, 0, W, 0);
      g.addColorStop(0, 'rgba(255,230,170,0.25)'); g.addColorStop(1, 'rgba(60,30,20,0.35)');
      x.fillStyle = g; x.fillRect(1150, HOR - 140, W, 140);
      x.restore();
      x.restore();
    }
    // the plain
    g = x.createLinearGradient(0, 610, 0, H);
    g.addColorStop(0, '#cfae7a'); g.addColorStop(0.18, '#b88d5a'); g.addColorStop(0.45, '#9a7044'); g.addColorStop(0.62, '#7a5434'); g.addColorStop(0.78, '#3e2a1c'); g.addColorStop(1, '#22160e');
    x.fillStyle = g; x.fillRect(0, 612, W, H - 612);
    x.fillStyle = 'rgba(255,240,200,0.6)'; x.fillRect(0, 612, W, 1.5);
    // the long shadow band that crosses the foreground
    x.save();
    x.beginPath(); x.moveTo(0, 900); x.bezierCurveTo(500, 880, 1100, 940, W, 905); x.lineTo(W, H); x.lineTo(0, H); x.closePath();
    g = x.createLinearGradient(0, 880, 0, 960); g.addColorStop(0, 'rgba(30,18,10,0.0)'); g.addColorStop(1, 'rgba(30,18,10,0.55)');
    x.fillStyle = g; x.fill(); x.restore();
    // smooth ground modulation + a few pebbles with long shadows
    for (let k = 0; k < 90; k++) {
      const px = r() * W, py = 640 + Math.pow(r(), 1.6) * 420, s = 0.6 + (py - 620) / 300;
      if (Math.abs(px - 820) < 260 && py > 780 && py < 900) continue;
      x.fillStyle = 'rgba(40,24,12,0.35)'; x.beginPath(); x.ellipse(px + 7 * s, py + 1, 8 * s, 1.6 * s, 0, 0, TAU); x.fill();
      const pg = x.createRadialGradient(px - 1.5 * s, py - 2 * s, 0.3, px, py - 1, 3.6 * s);
      pg.addColorStop(0, '#f6e2b8'); pg.addColorStop(1, '#7a5a3a');
      x.fillStyle = pg; x.beginPath(); x.ellipse(px, py - 1, 3.4 * s, 2.2 * s, 0, 0, TAU); x.fill();
    }
    paintSleeper(x);
    paintPlinth(x);
    paintTree(x);
    // varnish: warm glaze, sheen and darkened edges
    g = x.createRadialGradient(W * 0.45, H * 0.42, 200, W / 2, H / 2, 1250);
    g.addColorStop(0, 'rgba(255,236,190,0.06)'); g.addColorStop(0.7, 'rgba(120,80,30,0.08)'); g.addColorStop(1, 'rgba(40,20,6,0.42)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    cracks(x, 0, 0, W, H, true);
  }
  function paintSleeper(x) {
    // the soft sleeping form (after Dalí's self-portrait creature): pale, boneless, eyelashes
    const body = G.spline([[170, 728], [196, 690], [262, 664], [340, 652], [408, 660], [470, 690], [520, 716], [560, 734], [520, 744], [420, 748], [300, 750], [210, 746]], 8, true);
    x.fillStyle = 'rgba(40,24,12,0.35)'; x.beginPath(); x.ellipse(420, 750, 230, 12, 0, 0, TAU); x.fill();
    smooth(x, body, RAMP.flesh, { spec: 0.45, specR: 0.18, bounce: true });
    // the nose-tongue that flows out to the right
    const nose = G.spline([[468, 690], [520, 690], [576, 700], [612, 716], [604, 730], [560, 728], [510, 718]], 6, true);
    smooth(x, nose, RAMP.flesh, { spec: 0.3 });
    // closed eye with long lashes
    x.strokeStyle = '#4a3020'; x.lineWidth = 2.2; x.lineCap = 'round';
    x.beginPath(); x.moveTo(372, 690); x.quadraticCurveTo(404, 704, 438, 690); x.stroke();
    for (let k = 0; k < 11; k++) {
      const u = k / 10, ex = 374 + u * 62, ey = 690 + Math.sin(u * Math.PI) * 7;
      x.beginPath(); x.moveTo(ex, ey); x.quadraticCurveTo(ex + 3, ey + 10, ex + 8 - u * 6, ey + 18 + Math.sin(u * Math.PI) * 4); x.lineWidth = 1; x.stroke();
    }
    x.strokeStyle = 'rgba(80,50,30,0.6)'; x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(366, 682); x.quadraticCurveTo(404, 668, 446, 684); x.stroke();
    // a limp watch draped over its back
    warp(x, WATCH_SM, 24, (u) => {
      const sx = 230 + u * 120, top = 662 + 18 * Math.pow((u - 0.45) * 2, 2), fold = 0.5 + 0.08 * Math.sin(u * 3);
      return { x: sx, w: 5.2, segs: [[0.18, fold, top - 22 + u * 10, top], [fold, 1, top, top + 28 + 50 * Math.sin(u * Math.PI) * (u < 0.7 ? 1 : 0.6)]] };
    });
  }
  function paintPlinth(x) {
    const { fl, fr, bl, br, base, sideB } = PL;
    x.fillStyle = 'rgba(30,18,10,0.45)';
    C.path(x, [[fl[0], base], [fr[0], base], [fr[0] + 160, base + 26], [fl[0] + 120, base + 30]], true); x.fill();
    // sunlit left side
    let g = x.createLinearGradient(bl[0], 0, fl[0], 0); g.addColorStop(0, '#fff2d0'); g.addColorStop(1, '#ead6a8');
    C.path(x, [bl, fl, [fl[0], base], sideB], true); x.fillStyle = g; x.fill();
    // front face (turned from the sun)
    g = x.createLinearGradient(0, fl[1], 0, base); g.addColorStop(0, '#c8b088'); g.addColorStop(0.6, '#a88e66'); g.addColorStop(1, '#7a6244');
    C.path(x, [fl, fr, [fr[0], base], [fl[0], base]], true); x.fillStyle = g; x.fill();
    g = x.createLinearGradient(fl[0], 0, fr[0], 0); g.addColorStop(0, 'rgba(255,230,180,0.25)'); g.addColorStop(1, 'rgba(40,20,10,0.2)');
    x.fillStyle = g; x.fill();
    // top
    g = x.createLinearGradient(0, bl[1], 0, fl[1]); g.addColorStop(0, '#f6ead0'); g.addColorStop(1, '#e8d4ac');
    C.path(x, [bl, br, fr, fl], true); x.fillStyle = g; x.fill();
    x.strokeStyle = 'rgba(255,250,232,0.8)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(fl[0], fl[1]); x.lineTo(fr[0], fr[1]); x.stroke();
    x.strokeStyle = 'rgba(255,250,232,0.9)'; x.beginPath(); x.moveTo(bl[0], bl[1]); x.lineTo(fl[0], fl[1]); x.lineTo(fl[0], base); x.stroke();
    // the closed orange watch on top
    x.fillStyle = 'rgba(60,30,10,0.4)'; x.beginPath(); x.ellipse(ORANGE[0] + 16, ORANGE[1] + 4, 40, 9, 0, 0, TAU); x.fill();
    x.save(); x.translate(ORANGE[0], ORANGE[1]); x.scale(1, 0.36);
    paintWatchFace(x, 0, 0, 40, { closed: true, case0: '#ffcf8a', case1: '#e0661c', case2: '#6e1e06' });
    x.restore();
    x.fillStyle = '#c8901e'; x.beginPath(); x.ellipse(ORANGE[0] - 40, ORANGE[1] - 2, 5, 4, 0, 0, TAU); x.fill();
    // a soft watch draped over the front edge, with a fly
    warp(x, WATCH_SM, 26, (u) => {
      const sx = 1380 + u * 130, fold = 0.42 + 0.1 * Math.sin(u * Math.PI);
      const hang = 40 + 64 * Math.pow(Math.sin(u * Math.PI), 1.4) + (u > 0.55 ? 26 * Math.sin((u - 0.55) / 0.45 * Math.PI) : 0);
      return { x: sx, w: 5.0, segs: [[0.02, fold, 670 + u * 4, 701], [fold, 1, 701, 701 + hang]] };
    });
    x.fillStyle = 'rgba(30,18,10,0.35)';
    x.beginPath(); x.ellipse(1452, 760, 60, 8, 0, 0, TAU); x.fill();
    paintFly(x, 1428, 736);
  }
  function paintFly(x, fx, fy) {
    x.fillStyle = 'rgba(30,18,10,0.3)'; x.beginPath(); x.ellipse(fx + 9, fy + 3, 6, 2, 0, 0, TAU); x.fill();
    x.fillStyle = 'rgba(220,230,240,0.55)';
    x.beginPath(); x.ellipse(fx + 2, fy - 4, 6, 2.6, -0.6, 0, TAU); x.fill(); x.beginPath(); x.ellipse(fx + 3, fy - 2, 6, 2.6, 0.3, 0, TAU); x.fill();
    x.fillStyle = '#1a1410'; x.beginPath(); x.ellipse(fx, fy, 4.4, 2.8, 0.2, 0, TAU); x.fill();
    x.beginPath(); x.arc(fx - 4.5, fy - 0.5, 2.2, 0, TAU); x.fill();
    x.fillStyle = '#7a2a14'; x.beginPath(); x.arc(fx - 5, fy - 1, 1, 0, TAU); x.fill();
  }
  function branchPath(x, pts, w0, w1) {
    const line = bezPts(pts, 40);
    const poly = G.tube(line, (u) => w0 + (w1 - w0) * u);
    smooth(x, poly, R4('#cfb48c', '#6e5038', '#2a1a10', 'rgba(20,10,4,0.4)'), {});
    x.strokeStyle = 'rgba(255,226,170,0.55)'; x.lineWidth = 1.4;
    const lit = line.map((p) => [p[0] - 2, p[1] - 2]);
    C.path(x, lit, false); x.stroke();
  }
  function paintTree(x) {
    x.fillStyle = 'rgba(30,18,10,0.35)'; x.beginPath(); x.ellipse(1236, 684, 34, 5, 0, 0, TAU); x.fill();
    branchPath(x, TRUNK, 30, 15);
    branchPath(x, TWIG, 9, 2.6);
    branchPath(x, BRANCH, 12, 3.4);
    branchPath(x, [[1204, 640], [1232, 626], [1246, 612]], 7, 2.4);
    branchPath(x, [[1196, 600], [1170, 584], [1154, 586]], 6, 2.5);
    // the limp watch hanging over the branch (front half long, back half foreshortened)
    warp(x, WATCH_SM, 26, (u) => {
      const sx = 1288 + u * 104, by = 452 - (u - 0.5) * 20;
      const L = 34 + 92 * Math.pow(Math.sin(u * Math.PI), 1.2) * (u < 0.6 ? 1 : 1.15);
      return { x: sx, w: 4.0, segs: [[0, 0.35, by - 16, by], [0.35, 1, by, by + L]] };
    });
  }

  // ----------------------------------------------------------- timing -----
  const softT = (t) => M.smooth(3.5, 3.95, t) * (1 - M.smooth(6.6, 7.8, t));
  const meltT = (t) => E.inOutCubic(M.inv(2.4, 3.3, t));
  function rigState(t) {
    const soft = softT(t), tau = t - 3.6;
    const k = soft * (0.72 + 0.28 * Math.sin(TAU * 2.5 * tau));
    const shake = t > 6.0 && t < 6.7 ? 0.075 * Math.sin(TAU * 9 * (t - 6.0)) * Math.exp(-4.5 * (t - 6.0)) : 0;
    return { k, soft, rot: shake + soft * 0.02 * Math.sin(TAU * 1.25 * tau), sink: 78 * 0.24 * k, shake };
  }
  function pose(t) {
    const o = { bike: 'safety', fish: 'stale', x: 0, y: 0, s: 1 };
    o.crank = PEL.crankAt(SCENE.start + t);
    o.eye = 'open'; o.look = [0.25, 0];
    if (t > 1.25 && t < 2.2) { o.look = [0.7, 0.9]; o.headTilt = 0.08; }
    if (t > 2.5 && t < 3.5) { o.eye = 'wide'; o.look = [0.6, 1]; o.headTilt = 0.1; }
    if (t > 3.7 && t < 4.7) { o.eye = 'half'; o.look = [-0.2, 0.4]; }
    if (t > 4.85 && t < 5.5) { o.eye = 'wide'; o.look = [1, -0.8]; }
    if (t > 5.5 && t < 6.0) { o.eye = 'angry'; o.look = [1, 0.3]; }
    if (t >= 6.0 && t < 6.6) { o.eye = 'closed'; o.headTilt = 0.18 * Math.sin(TAU * 7 * (t - 6.0)) * Math.exp(-3 * (t - 6.0)); o.beakOpen = 0.2 * M.pulse(t, 6.15, 0.15); }
    if (t >= 6.6 && t < 7.15) { o.eye = 'half'; o.look = [0.2, -0.3]; }
    o.bell = t > 7.2 && t < 7.9 ? 1 - (t - 7.2) / 0.7 : 0;
    o.wing = 0.12 * M.pulse(t, 7.2, 0.18);
    o.blink = M.pulse(t, 8.2, 0.08);
    return o;
  }

  // ------------------------------------------------------- the pelican ----
  const NO_DRAW = new Set(['spoke', 'rim', 'tire', 'glint']);
  function softWheel(ctx, hub, R, ang, k, sil) {
    // squashed, sagging wheel: bottom stays on the ground (rig y = 0)
    const sx = 1 + 0.2 * k, sy = 1 - 0.24 * k, cx = hub[0], cy = -R * sy;
    const pt = (a, rr) => {
      let x = Math.cos(a) * rr * sx, y = Math.sin(a) * rr * sy;
      const below = Math.max(0, Math.sin(a));
      x += Math.cos(a) * below * rr * 0.1 * k; // the lower half bulges
      return [cx + x, Math.min(0, cy + y + below * below * rr * 0.06 * k)];
    };
    const ring = (rr) => { const p = []; for (let i = 0; i <= 48; i++) p.push(pt((i / 48) * TAU, rr)); return p; };
    if (sil) {
      C.path(ctx, ring(R - 4.5), true); ctx.lineWidth = 9; ctx.stroke();
      for (let i = 0; i < 16; i++) { const a = ang + (i / 16) * TAU; C.path(ctx, [[cx, cy], pt(a, R - 10)], false); ctx.lineWidth = 1.4; ctx.stroke(); }
      return;
    }
    // spokes: wavy when soft
    ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const a = ang + (i / 16) * TAU, e = pt(a, R - 11), line = [];
      for (let s = 0; s <= 6; s++) {
        const u = s / 6, w = Math.sin(u * Math.PI) * 5 * k * Math.sin(a * 3 + i);
        line.push([cx + (e[0] - cx) * u - Math.sin(a) * w, cy + (e[1] - cy) * u + Math.cos(a) * w]);
      }
      C.path(ctx, line, false); ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,248,230,0.7)'; ctx.lineWidth = 0.7; ctx.stroke();
    }
    tube(ctx, ring(R - 11.5), 3, RAMP.metal, true);
    // tyre
    const tyre = ring(R - 4.5);
    C.path(ctx, tyre, true); ctx.strokeStyle = '#0c0a08'; ctx.lineWidth = 10; ctx.stroke();
    ctx.strokeStyle = '#2a2420'; ctx.lineWidth = 5; ctx.stroke();
    const arc = []; for (let i = 0; i <= 14; i++) arc.push(pt(Math.PI * 1.05 + (i / 14) * Math.PI * 0.55, R - 6.5));
    C.path(ctx, arc, false); ctx.strokeStyle = 'rgba(255,236,200,0.75)'; ctx.lineWidth = 2; ctx.stroke();
    // molten drips hanging from the tyre
    if (k > 0.05) for (let d = 0; d < 3; d++) {
      const a = Math.PI * (0.25 + d * 0.22), p = pt(a, R - 1), L = 10 * k * (1 + d % 2);
      ctx.fillStyle = '#14100c'; ctx.beginPath(); ctx.moveTo(p[0] - 3, p[1]); ctx.quadraticCurveTo(p[0], p[1] + L * 1.4, p[0] + 3, p[1]); ctx.fill();
    }
    const hg = ctx.createRadialGradient(cx - 2, cy - 2, 0, cx, cy, 8);
    hg.addColorStop(0, '#fffaf0'); hg.addColorStop(1, '#5a5046');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, TAU); ctx.fill();
  }
  // draws the bird + bike in rig space (origin = ground under the anchor)
  function paintRig(ctx, o, rs, sil) {
    const { parts, info } = PEL.pelican.parts(o);
    const bg = info.bike;
    const occ = {};
    ctx.save();
    ctx.rotate(rs.rot);
    if (!sil) {
      const g = ctx.createLinearGradient(-170, -470, 120, -170);
      g.addColorStop(0, '#fffbf2'); g.addColorStop(0.42, '#f1e4c8'); g.addColorStop(0.78, '#c4b294'); g.addColorStop(1, '#8c7c66');
      PLUME_G = g;
    }
    for (const p of parts) {
      const k = (occ[p.role] = occ[p.role] == null ? 0 : occ[p.role] + 1);
      if (p.role === 'tire') {
        if (k === 0) softWheel(ctx, bg.rearHub, bg.Rr, info.wheel, rs.k, sil);
        else softWheel(ctx, bg.frontHub, bg.Rf, info.wheel, rs.k, sil);
        continue;
      }
      if (NO_DRAW.has(p.role) || (p.role === 'hub' && k < 2)) continue;
      ctx.save();
      ctx.translate(0, rs.sink);
      if (sil) {
        if (p.fill) { C.path(ctx, p.pts, true); ctx.fill(); }
        else if (p.line) { C.path(ctx, p.pts, !!p.closed); ctx.lineWidth = p.w; ctx.lineCap = 'round'; ctx.stroke(); }
        ctx.restore();
        continue;
      }
      paintPart(ctx, p, k);
      ctx.restore();
    }
    ctx.restore();
    return info;
  }
  let PLUME_G = null;
  const PLUME = new Set(['neck', 'tail', 'body', 'crest', 'head']);
  function dropShadow(ctx, pts, dx, dy, a) {
    ctx.save(); ctx.translate(dx, dy); C.path(ctx, pts, true);
    ctx.fillStyle = `rgba(70,46,24,${a})`; ctx.fill(); ctx.restore();
  }
  function paintPart(ctx, p, k) {
    const role = p.role;
    if (PLUME.has(role) || role === 'thigh' || role === 'wing') {
      if (role === 'thigh') dropShadow(ctx, p.pts, 4, 5, 0.16);
      if (role === 'wing' && k === 0) dropShadow(ctx, p.pts, 5, 7, 0.22);
      C.path(ctx, p.pts, true); ctx.fillStyle = PLUME_G; ctx.fill();
      if (role === 'wing') { ctx.strokeStyle = 'rgba(96,70,44,0.4)'; ctx.lineWidth = 1.4; ctx.lineJoin = 'round'; ctx.stroke(); }
      const b = box(p.pts);
      if (role === 'head' || role === 'body' || role === 'thigh' || (role === 'wing' && k === 0)) {
        // gentle form shading toward the side away from the sun
        const fg = ctx.createRadialGradient(b.cx + LX * b.r * 0.4, b.cy + LY * b.r * 0.4, b.r * 0.2, b.cx, b.cy, b.r * 1.05);
        fg.addColorStop(0, 'rgba(255,250,236,0.35)'); fg.addColorStop(0.6, 'rgba(255,250,236,0)'); fg.addColorStop(1, 'rgba(90,64,40,0.22)');
        C.path(ctx, p.pts, true); ctx.fillStyle = fg; ctx.fill();
      }
      if (role === 'body') {
        const bg = ctx.createLinearGradient(0, b.y1, 0, b.y1 - b.r * 0.5);
        bg.addColorStop(0, 'rgba(240,170,80,0.28)'); bg.addColorStop(1, 'rgba(240,170,80,0)');
        C.path(ctx, p.pts, true); ctx.fillStyle = bg; ctx.fill();
      }
      if (SPEC[role]) {
        const sx = b.cx + LX * b.r * SPEC[role], sy = b.cy + LY * b.r * SPEC[role], sr = b.r * 0.2;
        const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
        sg.addColorStop(0, 'rgba(255,253,244,0.7)'); sg.addColorStop(1, 'rgba(255,253,244,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
      }
      return;
    }
    if (role === 'wing' && k === 0) dropShadow(ctx, p.pts, 5, 7, 0.2);
    switch (role) {
      case 'bodyShade': {
        const b = box(p.pts);
        const g = ctx.createLinearGradient(0, b.y0, 0, b.y1);
        g.addColorStop(0, 'rgba(110,90,70,0)'); g.addColorStop(1, 'rgba(110,86,64,0.35)');
        C.path(ctx, p.pts, true); ctx.fillStyle = g; ctx.fill(); return;
      }
      case 'eyeWhite': {
        const b = box(p.pts), g = ctx.createRadialGradient(b.cx - 2, b.cy - 2, 1, b.cx, b.cy, b.r);
        g.addColorStop(0, '#fffef6'); g.addColorStop(1, '#cfc4a8');
        C.path(ctx, p.pts, true); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(70,50,30,0.6)'; ctx.lineWidth = 1.2; ctx.stroke(); return;
      }
      case 'pupil': C.path(ctx, p.pts, true); ctx.fillStyle = '#120e0a'; ctx.fill(); return;
      case 'lid': smooth(ctx, p.pts, RAMP.plume, { edge: false }); ctx.strokeStyle = 'rgba(70,50,30,0.6)'; ctx.lineWidth = 1.2; C.path(ctx, p.pts, true); ctx.stroke(); return;
      case 'eyeLine': C.path(ctx, p.pts, false); ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke(); return;
      case 'featherLine': C.path(ctx, p.pts, false); ctx.strokeStyle = 'rgba(120,100,76,0.45)'; ctx.lineWidth = 1.6; ctx.stroke(); return;
      case 'beakLine': C.path(ctx, p.pts, false); ctx.strokeStyle = 'rgba(120,60,16,0.6)'; ctx.lineWidth = 1.8; ctx.stroke(); return;
      case 'pouchLine': C.path(ctx, p.pts, false); ctx.strokeStyle = 'rgba(130,74,30,0.5)'; ctx.lineWidth = 1.6; ctx.stroke(); return;
      case 'hub': { const b = box(p.pts); const g = ctx.createRadialGradient(b.cx - 2, b.cy - 2, 0, b.cx, b.cy, b.r); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#4a4036'); ctx.fillStyle = g; C.path(ctx, p.pts, true); ctx.fill(); return; }
      default: {
        const R = RAMP[ROLE_R[role] || 'metal'];
        if (p.fill) {
          if (role === 'pouch') ctx.globalAlpha = 0.84;
          smooth(ctx, p.pts, R, { spec: SPEC[role], specR: role === 'beak' ? 0.12 : 0.2, bounce: role === 'body' || role === 'pouch' || role === 'neck' });
          ctx.globalAlpha = 1;
        } else if (p.line) tube(ctx, p.pts, p.w, R, !!p.closed);
      }
    }
  }

  // ------------------------------------------------- handlebar watch ------
  const BAR = [114, -224]; // rig point the chain hangs from
  function watchState(t, rs) {
    if (t < 1.0) return null;
    const drop = E.outBack(M.inv(1.0, 1.25, t), 2.2);
    const sw = t < 2.4 ? 0.45 * Math.exp(-2.2 * (t - 1.1)) * Math.sin(TAU * 1.3 * (t - 1.1)) : 0.02 * Math.sin(TAU * 2.5 * (t - 3.6)) * rs.soft;
    const melt = meltT(t);
    const fall = t > 7.25 ? Math.min(1, Math.pow((t - 7.25) / 0.42, 2)) : 0;
    const land = M.smooth(7.6, 7.8, t);
    return { drop, sw, melt, fall, land };
  }
  function paintHandlebarWatch(ctx, t, ws, rs, bar) {
    if (!ws) return;
    const S = 0.6, sw = WATCH.width * S, sh = WATCH.height * S;
    if (ws.land > 0) {
      // the puddle on the ground in front of the bike
      const cx = AX + 222, gy = AY + 14;
      warp(ctx, WATCH, 34, (u) => {
        const x = cx - sw * 0.85 + u * sw * 1.7, h = 22 * Math.sqrt(Math.max(0, Math.sin(u * Math.PI))) + 3;
        return { x, w: (sw * 1.7) / 34, segs: [[0.12, 1, gy - h * 0.5, gy + h * 0.5]] };
      });
      if (ws.land < 1) { ctx.globalAlpha = 1 - ws.land; }
      ctx.globalAlpha = 1;
      return;
    }
    const m = ws.melt;
    const top0 = bar[1] - 6, chain = 30 * ws.drop;
    const yOff = ws.fall * (AY + 4 - bar[1] - 40);
    ctx.save();
    ctx.translate(bar[0], bar[1]); ctx.rotate(ws.sw * (1 - m)); ctx.translate(-bar[0], -bar[1]);
    if (m < 0.98 && ws.fall === 0) {
      const cl = Math.max(1, chain * (1 - m));
      ctx.strokeStyle = '#c89a3a'; ctx.lineWidth = 2.2; ctx.setLineDash([3, 2]);
      ctx.beginPath(); ctx.moveTo(bar[0], bar[1]); ctx.quadraticCurveTo(bar[0] + 6, bar[1] + cl * 0.6, bar[0] + 4, bar[1] + cl); ctx.stroke(); ctx.setLineDash([]);
    }
    const cx = bar[0] + 4, topY = M.lerp(bar[1] + chain - 8 * S, top0, m) + yOff;
    warp(ctx, WATCH, 30, (u) => {
      const du = u - 0.5;
      const stretch = 1 + m * (1.25 - 2.4 * du * du) + 0.08 * m * Math.sin(t * 5 + u * 6) * rs.soft;
      const narrow = 1 - 0.22 * m * Math.max(0, 1 - 4 * du * du);
      const x = cx + du * sw * (1 + 0.1 * m) - sw / 60;
      const y0 = topY + m * 10 * du * du * 4, len = sh * stretch;
      return { x: x + du * sw * (narrow - 1) * 0.4, w: sw / 30, segs: [[0, 1, y0, y0 + len]] };
    });
    // drips falling from the lowest point
    if (m > 0.3 && ws.fall === 0) {
      for (let d = 0; d < 3; d++) {
        const ph = (((t - 2.7) * 0.9 + d / 3) % 1 + 1) % 1, y = topY + sh * (1 + m * 1.25) - 4 + ph * ph * 140;
        const a = Math.sin(ph * Math.PI);
        ctx.fillStyle = `rgba(236,196,96,${(0.95 * a).toFixed(3)})`;
        ctx.beginPath(); ctx.ellipse(cx + (d - 1) * 4, y, 3.2, 4.8 + ph * 3, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(255,250,220,${(0.8 * a).toFixed(3)})`; ctx.beginPath(); ctx.arc(cx + (d - 1) * 4 - 1, y - 2, 1.1, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }

  // ------------------------------------------------------------- ants -----
  const ANT_PATH = (() => {
    const pts = [[ORANGE[0] - 6, ORANGE[1] - 2], [1240, 684], [TRUNK[0][0] + 4, TRUNK[0][1]]].concat(TRUNK.slice(1).map((p) => [p[0] + 3, p[1]]), TWIG.slice(1).map((p) => [p[0], p[1] - 4]));
    return G.resample(G.spline(pts, 6, false), 2);
  })();
  const PATH_L = ANT_PATH.length * 2;
  function antAt(s, fish) {
    // along the twig, then a drop from its tip onto the fish
    if (s < PATH_L) { const i = Math.min(ANT_PATH.length - 2, Math.floor(s / 2)), a = ANT_PATH[i], b = ANT_PATH[i + 1]; return [a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])]; }
    const tip = ANT_PATH[ANT_PATH.length - 1], k = M.clamp((s - PATH_L) / 70);
    return [tip[0] + (fish[0] - tip[0]) * k, tip[1] + (fish[1] - tip[1]) * k, Math.PI / 2];
  }
  function drawAnt(ctx, x, y, a, ph, sc = 1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(sc, sc);
    ctx.strokeStyle = '#1a0e08'; ctx.lineWidth = 0.9;
    for (let l = -1; l <= 1; l++) for (const sd of [-1, 1]) {
      const sw = Math.sin(ph + l * 2 + (sd > 0 ? Math.PI : 0)) * 1.6;
      ctx.beginPath(); ctx.moveTo(l * 2, 0); ctx.lineTo(l * 2.4 + sw, sd * 4.5); ctx.stroke();
    }
    ctx.fillStyle = '#140a06';
    ctx.beginPath(); ctx.ellipse(-4.6, 0, 3.2, 2.2, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, 2.1, 1.4, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(3.6, 0, 1.8, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,230,190,0.55)'; ctx.beginPath(); ctx.arc(-5.2, -0.9, 0.9, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function paintAnts(ctx, t, fish) {
    // a few always crawling on the orange watch
    for (let k = 0; k < 9; k++) {
      const a = t * (0.5 + 0.13 * k) * (k % 2 ? 1 : -1) + k * 2.1;
      const x = ORANGE[0] + Math.cos(a) * (12 + (k % 3) * 9), y = ORANGE[1] - 3 + Math.sin(a) * (4 + (k % 3) * 2.5);
      drawAnt(ctx, x, y, a + (k % 2 ? 1.57 : -1.57), t * 18 + k, 0.8);
    }
    if (t < 4.55) return;
    const V = 480, N = 30;
    for (let k = 0; k < N; k++) {
      const t0 = 4.6 + k * 0.045;
      let s = (Math.min(t, 6.0) - t0) * V;
      if (s < 0) continue;
      const end = PATH_L + 70 + (k % 6) * 6;
      const arrived = s >= end;
      s = Math.min(s, end);
      let [x, y, a] = antAt(s, fish);
      if (arrived) { const j = k * 2.3 + t * 3; x = fish[0] - 40 + (k % 7) * 13 + 3 * Math.sin(j); y = fish[1] - 4 + ((k * 5) % 9) - 4 + 2 * Math.cos(j); a = j; }
      if (t > 6.0) {
        const tau = t - 6.0;
        if (arrived || s > PATH_L - 40) {
          // flung off by the shake
          const vx = (PEL.hash(k, 3) - 0.5) * 900 + 200, vy = -300 - PEL.hash(k, 4) * 500;
          x += vx * tau; y += vy * tau + 0.5 * 2600 * tau * tau; a += tau * 20 * (k % 2 ? 1 : -1);
          if (tau > 0.9) continue;
        } else {
          // the rest turn back to the watch
          s = Math.max(0, s - tau * V * 0.8);
          if (s <= 0) continue;
          [x, y, a] = antAt(s, fish); a += Math.PI;
        }
      }
      drawAnt(ctx, x, y, a, t * 24 + k);
    }
  }

  // ----------------------------------------------------------- scene ------
  let WATCH_SM = null;
  const SCENE = {
    id: 'surreal',
    year: 1931,
    place: '超现实主义 · 记忆的永恒',
    placeEn: 'Surrealism · The Persistence of Memory',
    fresh: 8,
    hudDark: true,
    transitionIn: 'wipe',
    cues: [
      { t: 1.2, sfx: 'pop', gain: 0.4 },
      { t: 2.4, sfx: 'slide_down' },
      { t: 3.6, sfx: 'boing' },
      { t: 4.8, sfx: 'buzz', gain: 0.4 },
      { t: 6.0, sfx: 'pop' },
      { t: 6.05, sfx: 'swish', gain: 0.4 },
      { t: 7.2, sfx: 'bell' },
      { t: 7.65, sfx: 'thud', gain: 0.35 },
    ],
    init() {
      WATCH = makeWatch();
      WATCH_SM = WATCH;
      BG = C.make(W, H);
      paintBG(BG.getContext('2d'));
      CRKC = C.make(CRK.w, CRK.h);
      cracks(CRKC.getContext('2d'), CRK.x, CRK.y, CRK.w, CRK.h, false);
      SHB = C.make(SHC.w, SHC.h);
    },
    render(ctx, t) {
      ctx.save();
      ctx.drawImage(BG, 0, 0);
      // sea glints
      for (let k = 0; k < 14; k++) {
        const a = 0.5 + 0.5 * Math.sin(t * (1.3 + (k % 4) * 0.4) + k * 2.7);
        ctx.fillStyle = `rgba(255,250,230,${(0.55 * a * a).toFixed(3)})`;
        ctx.fillRect(140 + k * 73 + (k % 3) * 17, HOR + 6 + (k * 7) % 26, 10 + (k % 3) * 6, 1.2);
      }
      // a drip forming and falling from the limp watch on the branch
      {
        const ph = (((t + 0.3) / 2.4) % 1 + 1) % 1, dx = 1344, dy0 = 560;
        const grow = M.smooth(0, 0.6, ph), fall = Math.max(0, ph - 0.6) / 0.4;
        const y = dy0 + fall * fall * 260;
        ctx.fillStyle = `rgba(214,170,80,${(0.9 * (1 - fall)).toFixed(3)})`;
        ctx.beginPath(); ctx.ellipse(dx, y, 2.6 + grow, 3 + grow * 2.4, 0, 0, TAU); ctx.fill();
      }
      const rs = rigState(t), o = pose(t), ws = watchState(t, rs);
      // the long golden-hour shadow of rider and bike
      {
        const sx = SHB.getContext('2d');
        sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, SHC.w, SHC.h);
        sx.setTransform(1, 0, -1.3, -0.2, AX - SHC.x, AY - SHC.y);
        sx.fillStyle = '#26170c'; sx.strokeStyle = '#26170c';
        paintRig(sx, o, rs, true);
        if (ws && ws.land === 0) { sx.beginPath(); sx.ellipse(130, -150 + rs.sink + 40 * ws.melt, 26, 30 + 30 * ws.melt, 0, 0, TAU); sx.fill(); }
        ctx.globalAlpha = 0.5; ctx.drawImage(SHB, SHC.x, SHC.y); ctx.globalAlpha = 1;
      }
      // contact shadows
      for (const wx of [-122, 122]) {
        const g = ctx.createRadialGradient(AX + wx, AY + 2, 2, AX + wx, AY + 2, 60);
        g.addColorStop(0, 'rgba(30,18,10,0.55)'); g.addColorStop(1, 'rgba(30,18,10,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(AX + wx, AY + 3, 64, 9, 0, 0, TAU); ctx.fill();
      }
      if (ws && ws.land > 0) paintHandlebarWatch(ctx, t, ws, rs, null);
      // the rider
      ctx.save();
      ctx.translate(AX, AY);
      const info = paintRig(ctx, o, rs, false);
      ctx.restore();
      const toS = (p) => { const c = Math.cos(rs.rot), s = Math.sin(rs.rot); const x = p[0], y = p[1] + rs.sink; return [AX + x * c - y * s, AY + x * s + y * c]; };
      const ft = info.fishTail || [[250, -340]], fb = info.fishBody || ft;
      const fl = fb.reduce((a, p) => [a[0] + p[0] / fb.length, a[1] + p[1] / fb.length], [0, 0]);
      const fish = toS([fl[0] + 24, fl[1] - 6]);
      if (ws && ws.land === 0) paintHandlebarWatch(ctx, t, ws, rs, toS(BAR));
      paintAnts(ctx, t, fish);
      // craquelure and varnish over the rider as well
      ctx.drawImage(CRKC, CRK.x, CRK.y);
      // the caption
      if (t > 5.95 && t < 9.2) {
        const a = M.smooth(5.95, 6.25, t) * (1 - M.smooth(8.4, 8.9, t)), sc = 1 + 0.12 * (1 - E.outBack(M.inv(5.95, 6.4, t)));
        ctx.save(); ctx.translate(960, 196); ctx.scale(sc, sc);
        T.draw(ctx, '时间已经没有意义了。', 0, 0, { size: 68, font: 'serif', weight: 400, color: '#3a2614', align: 'center', base: 'middle', alpha: a, spacing: 8, shadow: { color: 'rgba(255,236,190,0.7)', blur: 14, y: 0 } });
        ctx.strokeStyle = `rgba(58,38,20,${(0.6 * a).toFixed(3)})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-250, 50); ctx.lineTo(250, 50); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    },
  };
  PEL.scene(SCENE);
})();
