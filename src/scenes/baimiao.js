// ============================================================================
// 北宋 · 白描 (1085), after 李公麟《五马图》 and the flowing lines of《八十七神仙卷》.
// Ink line only on pale aged silk: 兰叶描 (swelling/tapering) for robes, manes and feathers,
// 铁线描 (even wire) for the bicycle, long 行云流水 strokes for tails, ties and the smell.
// A row of tribute horses, each led by a groom and named on a 题签 slip. One slot is empty.
// The groom takes the pelican for the sixth horse, lassos it, a slip writes itself
// "鹈鹕骢 · 元祐元年进", he checks its "teeth", meets the fish, reels; the horses snort with
// laughter and the pelican slips the halter.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = PEL.W, H = PEL.H, PI = Math.PI, TAU = M.TAU;
  const AX = PEL.ANCHOR.x, AY = PEL.ANCHOR.y;
  const INK = '27,23,19';
  const WX0 = -820, WW = 5300; // world silk canvas: world x ∈ [WX0, WX0+WW]
  const V = 500, HY = 806, HS = 1.2; // scroll speed, horse ground line, figure scale
  const XSTOP = V * 1.4;
  const HORSES = [
    { x: 372, name: '凤头骢', note: '于阗国进', seed: 1, dap: true, cap: 'hat', beard: true },
    { x: 1032, name: '锦膊骢', note: '董毡进', seed: 2, patch: true, cap: 'futou' },
    { x: 2422, name: '好头赤', note: '天驷监收', seed: 3, red: true, cap: 'futou', beard: true },
    { x: 3122, name: '照夜白', note: '西域进', seed: 4, cap: 'bare', face: 1 },
    { x: 3822, name: '满川花', note: '元祐三年进', seed: 5, dap: true, cap: 'hat', beard: true },
  ];
  const SEAMS = [-8, 692, 1262, 2042, 2742, 3442];
  const PSLIP = { x: 1300, y: 70 }; // the pelican's slip (world)
  const MG_REST = 2038; const GO = 384; // groom offset from his horse // main groom (B's groom) rest position (world)
  // offscreen canvases
  let PAPER, PCV, PCX, MCV, MCX, FCV, FCX, PSLIPC, FEATH;
  const RX0 = -270, RY0 = -520, PW = 640, PH = 580; // pelican canvas region (rig coords)
  const FW = 620, FH = 600, FOX = 280, FOY = 560; // figure canvas (origin = feet)

  // ------------------------------------------------------------- time warp
  // pedalling stops 1.0→1.8 and restarts 7.0→7.8; 6.0 s lost = 5 crank turns (phase kept)
  function lost(t) {
    const I = (u) => u * u * u - (u * u * u * u) / 2;
    if (t <= 1.0) return 0;
    if (t <= 1.8) return 0.8 * I((t - 1.0) / 0.8);
    if (t <= 7.0) return 0.4 + (t - 1.8);
    if (t <= 7.8) { const u = (t - 7.0) / 0.8; return 5.6 + 0.8 * (u - I(u)); }
    return 6.0;
  }
  const tau = (t) => t - lost(t);

  // ------------------------------------------------------------------ brush
  const rot = (p, c, a) => { const s = Math.sin(a), k = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * k - y * s, c[1] + x * s + y * k]; };
  const sp = (ctrl, n = 6) => (ctrl.length > 2 ? G.spline(ctrl, n) : ctrl);
  function res(line, step) {
    const r = G.resample(line, step);
    const l = line[line.length - 1], q = r[r.length - 1];
    if (Math.hypot(l[0] - q[0], l[1] - q[1]) > 0.5) r.push(l.slice());
    return r;
  }
  // one brush line. p: 'lan' 兰叶描 (press-swell-lift), 'tie' 铁线描 (even), 'flow' 行云流水
  function ink(c, pts, w, o = {}) {
    const a = o.a != null ? o.a : 0.9;
    if (pts.length < 2) return;
    const line = res(pts, o.step || 2.5);
    if (line.length < 2) return;
    const prof = o.p || 'lan', seed = o.seed || 0;
    c.fillStyle = `rgba(${INK},${a})`;
    if (prof === 'tie') {
      c.strokeStyle = `rgba(${INK},${a})`;
      c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
      C.path(c, line, false); c.stroke();
      if (o.dot !== false) { // a tiny pool where the brush touched down and lifted
        c.beginPath(); c.arc(line[0][0], line[0][1], w * 0.68, 0, TAU); c.fill();
        const l = line[line.length - 1];
        c.beginPath(); c.arc(l[0], l[1], w * 0.58, 0, TAU); c.fill();
      }
      return;
    }
    const fw = prof === 'flow'
      ? (u) => (0.45 + 0.55 * Math.sin(PI * u)) * (0.82 + 0.18 * Math.sin(u * 11 + seed)) * Math.min(1, 0.35 + u / 0.08, 0.12 + (1 - u) / 0.14)
      : (u) => {
        const sw = Math.pow(Math.sin(PI * Math.min(1, u * 1.06)), 0.6);
        return Math.max(0.1, 0.34 + 0.66 * sw) * (1 - 0.82 * M.smooth(0.8, 1, u)) + 0.32 * Math.exp(-(u * u) / 0.0018);
      };
    const poly = G.tube(line, (u) => w * fw(u) * (0.9 + 0.2 * PEL.noise(u * 6 + seed * 1.7, seed)));
    C.path(c, poly, true); c.fill();
    if (o.dot !== false) { // 起笔: the press leaves a little pool
      const p0 = line[0], p1 = line[Math.min(2, line.length - 1)];
      const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      c.beginPath(); c.ellipse(p0[0], p0[1], w * 0.62, w * 0.42, ang, 0, TAU); c.fill();
    }
  }
  // closed contour as a few overlapping strokes (each with its own press & lift)
  function contour(c, pts, w, seed, seg = 190, o = {}) {
    const P = res(pts.concat([pts[0]]), 2.5);
    const L = P.length;
    if (L < 4) return;
    const k = Math.max(1, Math.round((L * 2.5) / seg));
    const off = Math.floor(PEL.hash(seed, 3) * L);
    for (let i = 0; i < k; i++) {
      const a = Math.floor(off + (i * L) / k), b = Math.floor(off + ((i + 1) * L) / k) + 3;
      const s = [];
      for (let j = a; j <= b; j++) s.push(P[j % L]);
      ink(c, s, w, { ...o, seed: seed + i * 7 });
    }
  }
  function erase(c, pts, a = 1) {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.globalAlpha = a;
    c.fillStyle = '#000';
    C.path(c, pts, true); c.fill();
    c.restore();
  }
  function tone(c, pts, a) { C.path(c, pts, true); c.fillStyle = `rgba(${INK},${a})`; c.fill(); }

  // ------------------------------------------------------------------ horse
  // local coords: facing right, hooves on y=0 (drawn mirrored: the horses face left as in 五马图)
  const HB = [
    { p: [[70, -292], [40, -277], [0, -270], [-44, -274], [-88, -286], [-120, -292], [-150, -280]], w: 3.4 },
    { p: [[-148, -282], [-166, -264], [-178, -236], [-178, -206], [-170, -178], [-160, -154], [-152, -128], [-153, -110]], w: 3.4 },
    { p: [[-152, -112], [-146, -90], [-143, -60], [-142, -36], [-140, -22], [-134, -12]], w: 2.6 },
    { p: [[-92, -164], [-106, -146], [-120, -128], [-128, -108], [-127, -84], [-125, -52], [-124, -30], [-121, -18], [-116, -11]], w: 3.0 },
    { p: [[-96, -168], [-64, -150], [-20, -138], [24, -136], [58, -144], [80, -146]], w: 3.1 },
    { p: [[80, -146], [88, -128], [93, -110], [96, -94], [96, -62], [95, -38], [97, -22], [101, -11]], w: 2.8 },
    { p: [[154, -258], [147, -236], [137, -212], [128, -186], [120, -160], [115, -128], [112, -100], [111, -70], [110, -42], [112, -26], [118, -15], [123, -9]], w: 3.3 },
    // hooves + coronets
    { p: [[-135, -12], [-141, -1], [-109, -1], [-116, -12]], w: 2.2, q: 'tie' },
    { p: [[-135, -12], [-125, -14], [-116, -12]], w: 1.3, q: 'tie' },
    { p: [[101, -11], [96, -1], [129, -1], [123, -10]], w: 2.2, q: 'tie' },
    { p: [[101, -11], [112, -13], [123, -10]], w: 1.3, q: 'tie' },
    // far legs (only where they show)
    { p: [[48, -142], [50, -118], [54, -96], [54, -60], [53, -36], [55, -20], [58, -9]], w: 2.2, a: 0.8 },
    { p: [[70, -145], [68, -120], [68, -100], [68, -62], [67, -38], [69, -24], [75, -10]], w: 2.2, a: 0.8 },
    { p: [[57, -9], [53, -1], [81, -1], [76, -10]], w: 1.8, q: 'tie', a: 0.8 },
    { p: [[-80, -158], [-90, -138], [-98, -120], [-103, -98], [-102, -64], [-100, -36], [-98, -20], [-91, -9]], w: 2.2, a: 0.8 },
    { p: [[-108, -9], [-108, -1], [-84, -1], [-89, -10]], w: 1.8, q: 'tie', a: 0.8 },
    // muscle & joint accents
    { p: [[102, -272], [111, -244], [116, -216], [112, -196]], w: 1.9 },
    { p: [[146, -232], [132, -224], [120, -226]], w: 1.4 },
    { p: [[-90, -246], [-99, -218], [-96, -190]], w: 1.9 },
    { p: [[-60, -186], [-44, -170]], w: 1.4 },
    { p: [[-140, -150], [-135, -128]], w: 1.4 },
    { p: [[80, -164], [91, -152]], w: 1.5 },
    { p: [[113, -104], [106, -97], [97, -94]], w: 1.4 },
    { p: [[-127, -108], [-136, -103], [-147, -106]], w: 1.4 },
    { p: [[96, -30], [91, -23], [93, -17]], w: 1.1 },
    { p: [[-141, -30], [-146, -22], [-142, -16]], w: 1.1 },
    { p: [[10, -262], [-30, -258], [-60, -262]], w: 1.2, a: 0.45 },
  ];
  const BODYSIL = [[70, -292], [0, -270], [-88, -286], [-148, -282], [-178, -232], [-170, -178], [-150, -128], [-127, -84], [-94, -166], [-20, -138], [58, -144], [80, -146], [96, -94], [112, -100], [128, -186], [154, -258], [120, -280]];
  const NECK = [
    { p: [[64, -292], [90, -312], [116, -336], [138, -360], [154, -378], [164, -387]], w: 3.5 },
    { p: [[154, -258], [165, -282], [173, -306], [179, -328]], w: 3.1 },
  ];
  const HEAD = {
    face: [[164, -389], [176, -382], [190, -360], [204, -332], [215, -306], [224, -290], [230, -280], [234, -270]],
    upLip: [[234, -270], [236, -260], [230, -254], [218, -255]],
    lowLip: [[222, -251], [221, -244], [212, -242], [203, -247]],
    jaw: [[203, -247], [192, -256], [184, -272], [179, -294], [178, -318]],
    cheek: [[210, -298], [198, -290], [185, -294], [179, -310], [183, -328], [194, -336]],
    eyeU: [[184, -346], [190, -351], [198, -348]],
    eyeL: [[185, -344], [192, -342.5], [198, -346.5]],
    brow: [[181, -353], [190, -357], [196, -355]],
    nostril: [[218, -283], [224, -279], [223, -271], [217, -273]],
    ear1: [[168, -386], [165, -402], [170, -420], [177, -404], [177, -390]],
    ear2: [[161, -385], [154, -398], [156, -412], [164, -397]],
    strap: [[182, -338], [194, -314], [206, -292]],
    nose: [[204, -294], [215, -300], [226, -295]],
  };
  const NP = [122, -266], HP = [172, -356], MH = [206, -262];
  function hPt(p, st, jawK = 0) {
    let q = jawK ? rot(p, MH, st.jaw * jawK) : p;
    q = [HP[0] + (q[0] - HP[0]) * st.fx, q[1]];
    q = rot(q, HP, st.hd);
    return rot(q, NP, st.n);
  }
  function nPt(p, st) {
    const w = Math.pow(M.clamp((-p[1] - 266) / 120), 1.15);
    return rot(p, NP, st.n * w);
  }
  let HCACHE = null;
  function horseCache() {
    // mane roots, tail strands, dapples (local, static)
    const crest = sp(NECK[0].p, 8);
    const mane = [];
    for (let i = 0; i < 15; i++) {
      const u = 0.1 + (i / 14) * 0.84;
      const r = crest[Math.floor(u * (crest.length - 1))];
      const L = 24 + 8 * Math.sin(i * 1.7) + 12 * (1 - u);
      mane.push({ r, L, k: i });
    }
    const tail = [];
    for (let i = 0; i < 11; i++) {
      const v = i / 10;
      tail.push({ ctrl: [[-150, -280], [-164 - v * 6, -266], [-180 - v * 10, -240], [-186 - v * 10, -204], [-186 - v * 8, -162 + v * 8], [-182 - v * 6, -116 + v * 18 + (i % 3) * 8]], w: 1.2 + (i % 2) * 0.7 });
    }
    const dap = [];
    const rr = PEL.rng(77);
    for (let i = 0; i < 60; i++) {
      const x = rr.range(-160, 120), y = rr.range(-280, -170);
      if (G.pointInPoly(x, y, BODYSIL)) dap.push([x, y, rr.range(5, 11)]);
    }
    HCACHE = { mane, tail, dap };
  }
  // draws one horse into FCV and composites it; returns key points in screen coords
  function drawHorse(ctx, h, st, sx) {
    const c = FCX;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, FW, FH);
    c.setTransform(HS, 0, 0, HS, FOX, FOY);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const sd = h.seed * 31;
    // faint tone: dapples / brocade shoulder
    if (h.dap) {
      for (const [x, y, r] of HCACHE.dap) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = `rgba(${INK},0.045)`; c.fill(); c.lineWidth = 0.7; c.strokeStyle = `rgba(${INK},0.12)`; c.stroke(); }
    }
    if (h.patch) {
      for (const [x, y, r] of [[96, -236, 24], [70, -214, 18], [112, -204, 14], [-120, -240, 20]]) {
        const g = c.createRadialGradient(x, y, 1, x, y, r);
        g.addColorStop(0, `rgba(${INK},0.09)`); g.addColorStop(1, `rgba(${INK},0)`);
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      }
    }
    // tail (行云流水), swaying from the root
    for (const s of HCACHE.tail) {
      const pts = sp(s.ctrl, 6).map((p, j, arr) => rot(p, [-150, -280], 0.07 * st.tail * (j / arr.length)));
      ink(c, pts, s.w, { p: 'flow', a: 0.82, seed: sd + s.w * 10 });
    }
    // body
    HB.forEach((s, i) => ink(c, sp(s.p), s.w, { p: s.q || 'lan', a: s.a || 0.92, seed: sd + i * 3 }));
    // neck
    NECK.forEach((s, i) => ink(c, sp(s.p).map((p) => nPt(p, st)), s.w, { seed: sd + 50 + i }));
    // mane: rhythmic orchid-leaf strands falling on the near side
    for (const m of HCACHE.mane) {
      const r = m.r, L = m.L;
      const ctrl = [r, [r[0] - 6, r[1] + L * 0.45], [r[0] - 14 + Math.sin(m.k) * 3, r[1] + L]].map((p) => nPt(p, st));
      ink(c, sp(ctrl, 5), 1.7, { a: 0.85, seed: sd + m.k });
    }
    // head occludes the neck
    const sil = HEAD.face.map((p) => hPt(p, st))
      .concat(HEAD.upLip.map((p) => hPt(rot(p, MH, -st.lip), st)))
      .concat(HEAD.lowLip.map((p) => hPt(p, st, 1)))
      .concat(HEAD.jaw.map((p) => hPt(p, st, M.clamp((p[0] - 184) / 19))));
    erase(c, sil);
    if (h.red) tone(c, sil, 0.06);
    const hd = (k, w, o = {}) => ink(c, sp(HEAD[k], 5).map((p) => hPt(p, st)), w, { seed: sd + k.length, ...o });
    hd('face', 3.0);
    ink(c, sp(HEAD.upLip, 5).map((p) => hPt(rot(p, MH, -st.lip), st)), 2.3, { seed: sd + 3 });
    ink(c, sp(HEAD.lowLip, 5).map((p) => hPt(p, st, 1)), 2.1, { seed: sd + 4 });
    ink(c, sp(HEAD.jaw, 5).map((p) => hPt(p, st, M.clamp((p[0] - 184) / 19))), 2.8, { seed: sd + 5 });
    if (st.jaw > 0.06) { // laughing: teeth
      for (let k = 0; k < 4; k++) {
        const a = hPt(rot([226 - k * 5, -256], MH, -st.lip), st), b = hPt([224 - k * 5, -248], st, 1);
        ink(c, [a, M.mix2(a, b, 0.35)], 1.1, { p: 'tie', a: 0.7, dot: false });
        ink(c, [b, M.mix2(b, a, 0.3)], 1.1, { p: 'tie', a: 0.7, dot: false });
      }
    }
    hd('cheek', 1.8);
    hd('eyeU', 1.9); hd('eyeL', 1.1); hd('brow', 1.1, { a: 0.7 });
    const ep = hPt([191, -347], st);
    c.beginPath(); c.arc(ep[0], ep[1], 2.3, 0, TAU); c.fillStyle = `rgba(${INK},0.95)`; c.fill();
    hd('nostril', 1.7);
    // ears flick
    const earA = (st.ear - 0.5) * 0.12;
    const ear = (k, w) => ink(c, sp(HEAD[k], 5).map((p) => hPt(rot(p, [168, -388], earA), st)), w, { seed: sd + 9 });
    ear('ear2', 1.7); ear('ear1', 2.1);
    for (let k = 0; k < 3; k++) ink(c, sp([[170 + k * 2, -390], [178 + k * 3, -380], [183 + k * 4, -366 + k * 3]], 4).map((p) => hPt(p, st)), 1.2, { a: 0.8, seed: sd + k });
    hd('strap', 1.3, { p: 'tie' }); hd('nose', 1.3, { p: 'tie' });
    const ring = hPt([209, -257], st);
    c.beginPath(); c.arc(ring[0], ring[1], 3.6, 0, TAU); c.lineWidth = 1.2; c.strokeStyle = `rgba(${INK},0.85)`; c.stroke();
    // ground touches
    ink(c, [[-170, 3], [-100, 4]], 1.1, { p: 'flow', a: 0.28, seed: sd });
    ink(c, [[60, 3], [150, 3]], 1.1, { p: 'flow', a: 0.28, seed: sd + 1 });
    // composite, mirrored (facing left)
    ctx.save();
    ctx.translate(sx, HY);
    ctx.scale(-1, 1);
    ctx.drawImage(FCV, -FOX, -FOY);
    ctx.restore();
    const S = (p) => [sx - p[0] * HS, HY + p[1] * HS];
    return { ring: S(ring), nostril: S(hPt([221, -276], st)), mouth: S(hPt([230, -258], st)) };
  }

  // ------------------------------------------------------------------ groom
  // local coords: facing right, feet at the origin
  function ik2(s, h, L1, L2) {
    const dx = h[0] - s[0], dy = h[1] - s[1];
    const d = M.clamp(Math.hypot(dx, dy), 6, L1 + L2 - 0.5);
    const a = Math.atan2(dy, dx);
    const b = Math.acos(M.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const e1 = [s[0] + Math.cos(a - b) * L1, s[1] + Math.sin(a - b) * L1];
    const e2 = [s[0] + Math.cos(a + b) * L1, s[1] + Math.sin(a + b) * L1];
    const e = e1[1] > e2[1] ? e1 : e2;
    const ha = Math.atan2(h[1] - e[1], h[0] - e[0]);
    return [e, [e[0] + Math.cos(ha) * L2, e[1] + Math.sin(ha) * L2]];
  }
  function sleeve(c, sh, hand, seed, far) {
    const [el, wr] = ik2(sh, hand, 60, 58);
    const arm = sp([sh, el, wr], 8);
    const n = arm.length;
    const up = [], lo = [];
    for (let i = 0; i < n; i++) {
      const a = arm[Math.max(0, i - 1)], b = arm[Math.min(n - 1, i + 1)];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
      if (ny > 0) { nx = -nx; ny = -ny; } // normal pointing up
      const u = i / (n - 1);
      const wu = 9 + 5 * u, wl = 8 + 12 * u * u;
      up.push([arm[i][0] + nx * wu, arm[i][1] + ny * wu]);
      lo.push([arm[i][0] - nx * wl, arm[i][1] - ny * wl + 14 * u * u * u]);
    }
    const sil = up.concat(lo.slice().reverse());
    erase(c, sil);
    const a = far ? 0.75 : 0.92;
    ink(c, up, 2.3, { a, seed });
    ink(c, lo, 2.5, { a, seed: seed + 1 });
    ink(c, [up[n - 1], M.mix2(up[n - 1], lo[n - 1], 0.5), lo[n - 1]], 1.8, { a, seed: seed + 2 });
    // inner fold of the sleeve
    ink(c, arm.slice(Math.floor(n * 0.35), n - 1).map((p, i, A) => M.mix2(p, lo[Math.floor(n * 0.35) + i], 0.45 + 0.2 * (i / A.length))), 1.4, { a: a * 0.8, seed: seed + 3 });
    // hand
    const dx = wr[0] - el[0], dy = wr[1] - el[1], dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl;
    const hp = [[wr[0] - uy * 4, wr[1] + ux * 4], [wr[0] + ux * 9 - uy * 4, wr[1] + uy * 9 + ux * 4], [wr[0] + ux * 13, wr[1] + uy * 13], [wr[0] + ux * 8 + uy * 5, wr[1] + uy * 8 - ux * 5], [wr[0] + uy * 4, wr[1] - ux * 4]];
    erase(c, hp);
    ink(c, sp(hp, 3), 1.5, { a, seed: seed + 4 });
    return [wr[0] + ux * 9, wr[1] + uy * 9];
  }
  // g: {x (screen), f (1 right / -1 left), lean, stride, hn, hf (local hand targets), cap, beard, look, nose}
  function drawGroom(ctx, g, t) {
    const c = FCX;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, FW, FH);
    c.setTransform(HS, 0, 0, HS, FOX, FOY);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const sd = (g.seed || 1) * 17;
    const lean = g.lean || 0;
    const tf = (p) => rot(p, [0, -20], lean * M.clamp((-p[1] - 20) / 60));
    const L = (ctrl, n = 6) => sp(ctrl, n).map(tf);
    const st = g.stride || 0;
    // far arm first
    const shF = tf([-6, -240]), shN = tf([4, -237]);
    const handF = sleeve(c, shF, g.hf || [-2, -178], sd + 1, true);
    // legs + boots
    const fl = 9 * st, bl = -9 * st;
    const boot = (dx, front) => {
      const b = front ? [[8, -16], [8, -2], [30, -2], [35, -6], [26, -12], [23, -16]] : [[-16, -16], [-18, -2], [4, -2], [6, -6], [1, -16]];
      ink(c, sp(b.map(([x, y]) => [x + dx, y - Math.abs(dx) * 0.25]), 3), 1.9, { seed: sd + (front ? 5 : 6) });
    };
    ink(c, sp([[-14 + bl * 0.5, -66], [-15 + bl * 0.8, -36], [-14 + bl, -16]]), 1.8, { seed: sd + 7 });
    ink(c, sp([[-1 + bl * 0.5, -64], [-1 + bl * 0.8, -36], [1 + bl, -16]]), 1.8, { seed: sd + 8 });
    boot(bl, false);
    ink(c, sp([[8 + fl * 0.5, -64], [10 + fl * 0.8, -36], [10 + fl, -16]]), 1.8, { seed: sd + 9 });
    ink(c, sp([[22 + fl * 0.5, -66], [24 + fl * 0.8, -36], [23 + fl, -16]]), 1.8, { seed: sd + 10 });
    boot(fl, true);
    // robe (圆领袍): occludes the far arm
    const back = [[-10, -250], [-18, -226], [-22, -200], [-24, -160], [-28 - st * 2, -112], [-33 - st * 3, -70]];
    const front = [[10, -250], [18, -230], [22, -208], [22, -180], [25, -140], [29 + st * 2, -100], [34 + st * 3, -70]];
    const hem = [[-33 - st * 3, -70], [-16, -64], [2, -67], [18, -63], [34 + st * 3, -70]];
    const sil = L(back).concat(L(hem, 4)).concat(L(front).reverse());
    erase(c, sil);
    ink(c, L(back), 3.0, { seed: sd + 11 });
    ink(c, L(front), 3.0, { seed: sd + 12 });
    ink(c, L(hem, 5), 2.2, { p: 'flow', seed: sd + 13 });
    const folds = [[[-4, -196], [-8, -150], [-14, -110], [-19, -74]], [[12, -196], [14, -150], [18, -112], [23, -76]], [[3, -190], [5, -150], [3, -118]], [[-14, -232], [-6, -214], [-10, -204]]];
    folds.forEach((f, i) => ink(c, L(f), i < 2 ? 2.1 : 1.6, { seed: sd + 14 + i }));
    // belt + ties
    ink(c, L([[-22, -201], [0, -204], [22, -207]], 4), 2.3, { p: 'tie', seed: sd });
    ink(c, L([[-22, -195], [0, -197], [22, -200]], 4), 1.2, { p: 'tie', dot: false });
    const sw = Math.sin(t * 2.2 + sd) * 2;
    ink(c, L([[5, -203], [3 + sw * 0.5, -180], [6 + sw, -156]]), 1.6, { p: 'flow', seed: sd + 20 });
    ink(c, L([[9, -203], [12 + sw * 0.4, -182]]), 1.4, { p: 'flow', seed: sd + 21 });
    // collar
    ink(c, L([[-10, -252], [0, -246], [11, -250]], 4), 2.0, { seed: sd + 22 });
    // head (tilt/look rotates around the neck)
    const hc = [2, -258];
    const lk = g.look || 0;
    const HD = (ctrl, n = 5) => sp(ctrl, n).map((p) => tf(rot(p, hc, lk)));
    const headSil = HD([[-8, -262], [-14, -276], [-12, -290], [-2, -298], [8, -294], [13, -282], [18, -277], [14, -272], [15, -266], [11, -261], [4, -258]]);
    erase(c, headSil);
    ink(c, HD([[-7, -261], [-13, -272], [-12, -286], [-5, -295]]), 2.1, { seed: sd + 23 });
    if (g.nose) ink(c, HD([[8, -294], [12, -288], [13, -282]]), 1.9, { seed: sd + 24 });
    else ink(c, HD([[8, -294], [12, -288], [13, -282], [18, -277], [14, -273], [15, -268], [12, -263], [6, -259]]), 1.9, { seed: sd + 24 });
    ink(c, HD([[6, -259], [8, -251]]), 1.6, { seed: sd + 25 });
    ink(c, HD([[-8, -262], [-9, -251]]), 1.6, { seed: sd + 26 });
    ink(c, HD([[-1, -281], [-4, -276], [-1, -271]]), 1.3, { seed: sd + 27 });
    if (g.squint) ink(c, HD([[5, -284], [8, -282], [11, -284]]), 1.4, { p: 'tie', dot: false });
    else { ink(c, HD([[6, -283], [10.5, -283]]), 1.5, { seed: sd + 28 }); const e = HD([[9, -282.5]])[0]; c.beginPath(); c.arc(e[0], e[1], 1.3, 0, TAU); c.fillStyle = `rgba(${INK},0.9)`; c.fill(); }
    ink(c, HD([[5, -287.5], [11, -288.5]]), 1.1, { a: 0.75, seed: sd + 29 });
    if (g.beard) for (let k = 0; k < 5; k++) ink(c, HD([[12 - k * 2, -263 + k], [11 - k * 2.5, -252 + k], [9 - k * 3, -240 + k * 2]], 4), 1.0, { p: 'flow', a: 0.8, seed: sd + 30 + k });
    // cap
    const cap = g.cap || 'futou';
    if (cap === 'futou') {
      const dome = HD([[-12, -284], [-13, -297], [-5, -308], [7, -307], [12, -297], [10, -289]]);
      tone(c, dome, 0.16);
      ink(c, dome, 2.1, { seed: sd + 40 });
      ink(c, HD([[-12, -289], [0, -291], [10, -291]], 4), 1.4, { p: 'tie', dot: false });
      const fl2 = Math.sin(t * 3.1 + sd) * 3 + (g.ties || 0);
      ink(c, HD([[-11, -293], [-22, -292 + fl2 * 0.3], [-34, -286 + fl2]]), 1.7, { p: 'flow', seed: sd + 41 });
      ink(c, HD([[-11, -290], [-20, -284 + fl2 * 0.2], [-27, -272 + fl2 * 0.6]]), 1.5, { p: 'flow', seed: sd + 42 });
    } else if (cap === 'hat') {
      const crown = HD([[-11, -288], [-10, -306], [-2, -316], [8, -313], [12, -300], [11, -289]]);
      tone(c, crown, 0.1);
      ink(c, crown, 2.0, { seed: sd + 43 });
      ink(c, HD([[-20, -286], [-8, -291], [6, -292], [20, -288], [16, -284]]), 2.0, { seed: sd + 44 });
    } else {
      const knot = HD([[-4, -296], [-2, -308], [6, -309], [7, -298]]);
      tone(c, knot, 0.14);
      ink(c, knot, 1.8, { seed: sd + 45 });
      ink(c, HD([[-12, -284], [-6, -295], [4, -298], [11, -292]]), 1.3, { a: 0.8, seed: sd + 46 });
    }
    // near arm
    const handN = sleeve(c, shN, g.hn || [20, -176], sd + 50, false);
    ctx.save();
    ctx.translate(g.x, HY);
    ctx.scale(g.f, 1);
    ctx.drawImage(FCV, -FOX, -FOY);
    ctx.restore();
    const S = (p) => [g.x + g.f * p[0] * HS, HY + p[1] * HS];
    return { hn: S(handN), hf: S(handF), head: S(tf(rot([10, -282], hc, lk))), belt: S(tf([0, -202])) };
  }
  // screen point → groom-local
  const toLocal = (g, p) => [(p[0] - g.x) * g.f / HS, (p[1] - HY) / HS];

  // a rope with its twist
  function rope(ctx, a, b, sag, w = 2.0, al = 0.88) {
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag];
    const pts = G.quad(a, m, b, 22);
    ink(ctx, pts, w, { p: 'tie', a: al });
    const r = G.resample(pts, 7);
    ctx.beginPath();
    for (let i = 1; i < r.length - 1; i++) {
      const p = r[i], q = r[i + 1], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const ux = (q[0] - p[0]) / d, uy = (q[1] - p[1]) / d;
      ctx.moveTo(p[0] - uy * 1.6 - ux * 1.5, p[1] + ux * 1.6 - uy * 1.5);
      ctx.lineTo(p[0] + uy * 1.6 + ux * 1.5, p[1] - ux * 1.6 + uy * 1.5);
    }
    ctx.strokeStyle = `rgba(${INK},${al * 0.6})`; ctx.lineWidth = 0.8; ctx.stroke();
  }
  // a loop of rope (halter) as an ellipse
  function loop(ctx, cx, cy, rx, ry, a, part = 1) {
    const pts = G.ellipse(cx, cy, rx, ry, a, 30, -0.35, -0.35 + TAU * part);
    ink(ctx, pts, 2.8, { p: 'tie', a: 0.9 });
  }
  // 云纹 curl: an S-line ending in a spiral (smell / snort)
  function curl(ctx, x, y, s, dir, k, a, seed) {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      if (u < 0.6) { const v = u / 0.6; pts.push([x + dir * v * 60 * s, y - v * 50 * s + Math.sin(v * PI * 1.5 + seed) * 10 * s]); }
      else { const v = (u - 0.6) / 0.4, ang = v * PI * 1.6, r = (1 - v * 0.6) * 14 * s, cx = x + dir * 60 * s, cy = y - 50 * s - 14 * s; pts.push([cx + dir * Math.sin(ang) * r, cy + Math.cos(ang) * r]); }
    }
    const part = G.partial(pts, k);
    if (part.length > 2) ink(ctx, part, 2.0 * Math.sqrt(s), { p: 'flow', a, seed });
  }

  // ---------------------------------------------------------------- pelican
  // rhythmic orchid-leaf feathering, in rig coords (the body/wing don't move with the crank)
  function buildFeathers() {
    const F = { wing: [], body: [], tail: [], prim: [] };
    for (let i = 0; i < 6; i++) { const x0 = 16 - i * 21, y0 = -294 + i * 1.5; F.wing.push([[x0, y0], [x0 - 22, y0 + 3], [x0 - 44, y0 + 10]]); }
    for (let i = 0; i < 6; i++) { const x0 = 24 - i * 24, y0 = -276 + i * 1.6; F.wing.push([[x0, y0], [x0 - 30, y0 + 4], [x0 - 64, y0 + 11]]); }
    for (let i = 0; i < 4; i++) { const x0 = 18 - i * 26, y0 = -258 + i * 0.6; F.wing.push([[x0, y0], [x0 - 26, y0 + 3], [x0 - 52, y0 + 9]]); }
    F.body = [[[44, -244], [52, -230], [49, -216]], [[22, -226], [30, -214], [26, -206]], [[-40, -214], [-10, -210], [18, -214]]];
    F.tail = [[[-112, -282], [-140, -290], [-162, -294]], [[-114, -268], [-140, -278], [-157, -284]], [[-114, -258], [-134, -264]]];
    F.prim = [[[-96, -276], [-122, -268], [-148, -261]], [[-98, -266], [-122, -261], [-141, -257]], [[-100, -258], [-118, -256]]];
    FEATH = F;
  }
  // union groups: contours drawn at 2x, then every interior erased → only the outer silhouette stays
  const GROUP = { neck: 'bird', tail: 'bird', body: 'bird', thigh: 'thigh', wing: 'wing', wingtip: 'wing', crest: 'head', head: 'head' };
  const GW = { neck: 2.9, tail: 2.5, body: 3.1, thigh: 2.4, wing: 2.7, wingtip: 2.2, crest: 1.9, head: 2.7 };
  function linePelican(o, PP) {
    const { parts, info } = PP;
    const x = PCX, m = MCX;
    for (const c of [x, m]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, PW, PH); c.setTransform(1, 0, 0, 1, -RX0, -RY0); c.lineCap = 'round'; c.lineJoin = 'round'; }
    m.fillStyle = '#fff'; m.strokeStyle = '#fff';
    let legI = 0, legFI = 0, nWing = 0, nTip = 0;
    let pend = null, bodyPoly = null, neckPoly = null;
    const flush = () => {
      if (!pend) return;
      for (const q of pend.erase) erase(x, q);
      if (pend.after) pend.after();
      pend = null;
    };
    for (const p of parts) {
      const r = p.role, pts = p.pts;
      if (r === 'bodyShade' || r === 'featherLine') continue;
      const grp = GROUP[r];
      if (pend && grp !== pend.g) flush();
      if (r === 'glint') { erase(x, pts); continue; }
      if (grp) {
        if (!pend) pend = { g: grp, erase: [], after: null };
        C.path(m, pts, true); m.fill();
        erase(x, pts);
        const w = GW[r] * 2;
        if (r === 'neck') {
          neckPoly = pts;
          const n = pts.length / 2;
          ink(x, pts.slice(0, n), w, { seed: 12 }); ink(x, pts.slice(n), w, { seed: 13 });
        } else if (r === 'crest') contour(x, pts, w, 21, 50, { p: 'flow' });
        else if (r === 'wing' && nWing > 0 || r === 'wingtip' && nTip > 0) {
          // the arm and the feather fingers: side lines only
          const n = Math.floor(pts.length / 2);
          ink(x, pts.slice(0, n), w * 0.85, { seed: 40 + nWing }); ink(x, pts.slice(n), w * 0.85, { seed: 41 + nWing });
        } else contour(x, pts, w, r.length * 7, r === 'body' ? 260 : 150);
        pend.erase.push(pts);
        if (r === 'body') {
          bodyPoly = pts;
          pend.after = () => {
            FEATH.body.forEach((f, i) => ink(x, sp(f, 4), 1.7, { seed: 60 + i, a: 0.75 }));
            FEATH.tail.forEach((f, i) => ink(x, sp(f, 4), 1.5, { seed: 70 + i, a: 0.78 }));
            const n = neckPoly.length / 2, mid = [];
            for (let i = 3; i < n - 3; i++) mid.push(M.mix2(neckPoly[i], neckPoly[2 * n - 1 - i], 0.7));
            ink(x, mid, 1.3, { p: 'flow', a: 0.55, seed: 14 });
          };
        }
        if (r === 'thigh' && bodyPoly) pend.erase.push(bodyPoly);
        if (r === 'wing' && nWing === 0) {
          pend.after = () => {
            FEATH.wing.forEach((f, i) => ink(x, sp(f, 4), i < 6 ? 1.2 : 1.6, { seed: 80 + i, a: i < 6 ? 0.6 : 0.78 }));
          };
        }
        if (r === 'wingtip' && nTip === 0) {
          const tip = pts, prev = pend.after;
          pend.after = () => { prev && prev(); tone(x, tip, 0.1); FEATH.prim.forEach((f, i) => ink(x, sp(f, 4), 1.4, { seed: 95 + i, a: 0.8 })); };
        }
        if (r === 'head' && neckPoly) { // the head grows out of the neck: erase the neck's top inside
          const n = neckPoly.length / 2, k0 = Math.floor(n * 0.62);
          pend.erase.push(neckPoly.slice(k0, n).concat(neckPoly.slice(n, 2 * n - k0)));
        }
        if (r === 'wing') nWing++;
        if (r === 'wingtip') nTip++;
        continue;
      }
      if (p.fill) {
        C.path(m, pts, true); m.fill();
        if (r === 'pupil') { tone(x, pts, 0.94); continue; }
        erase(x, pts, r === 'pouch' && o.fish ? 0.6 : 1);
        switch (r) {
          case 'beak': {
            const n = pts.length;
            ink(x, pts.slice(0, Math.round(n * 0.47)), 3.3, { seed: 22 });
            ink(x, pts.slice(Math.round(n * 0.44)), 1.5, { seed: 23 });
            break;
          }
          case 'beakTip': tone(x, pts, 0.08); ink(x, pts.concat([pts[0]]), 1.3, { p: 'tie', dot: false }); break;
          case 'pouch': {
            const n = pts.length;
            const lower = pts.slice(Math.round(n / 2)).concat([pts[0]]).reverse(); // throat → tip
            ink(x, lower, 3.4, { seed: 24 });
            ink(x, pts.slice(0, Math.round(n / 2) + 1), 1.1, { a: 0.55, seed: 25 });
            break;
          }
          case 'fish': {
            if (pts.length < 10) { ink(x, pts.concat([pts[0]]), 1.5, { p: 'tie', a: 0.85 }); break; }
            contour(x, pts, 1.8, 26, 200);
            const p0 = pts[0], p1 = pts[Math.floor(pts.length / 2)];
            const d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, ux = (p1[0] - p0[0]) / d, uy = (p1[1] - p0[1]) / d;
            x.beginPath(); x.arc(p0[0] + ux * 13 + uy * 3, p0[1] + uy * 13 - ux * 3, 1.8, 0, TAU); x.fillStyle = `rgba(${INK},0.85)`; x.fill();
            ink(x, [[p0[0] + ux * 22 + uy * 9, p0[1] + uy * 22 - ux * 9], [p0[0] + ux * 26, p0[1] + uy * 26], [p0[0] + ux * 22 - uy * 9, p0[1] + uy * 22 + ux * 9]], 1.2, { a: 0.75 });
            x.beginPath();
            for (let k = 0; k < 5; k++) { const c0 = [p0[0] + ux * (36 + k * 12), p0[1] + uy * (36 + k * 12)], a0 = Math.atan2(uy, ux); x.moveTo(c0[0] + Math.cos(a0 - 1) * 5, c0[1] + Math.sin(a0 - 1) * 5); x.arc(c0[0], c0[1], 5, a0 - 1.0, a0 + 1.0); }
            x.lineWidth = 0.9; x.strokeStyle = `rgba(${INK},0.5)`; x.stroke();
            break;
          }
          case 'leg': case 'legFar': {
            const far = r === 'legFar';
            const idx = far ? legFI++ : legI++;
            if (pts.length < 20) { ink(x, pts.concat([pts[0]]), far ? 1.2 : 1.5, { p: 'tie', dot: false, a: far ? 0.75 : 0.9 }); break; }
            const n = pts.length / 2;
            ink(x, pts.slice(0, n), far ? 1.3 : 1.6, { p: 'tie', a: far ? 0.75 : 0.9 });
            ink(x, pts.slice(n), far ? 1.3 : 1.6, { p: 'tie', a: far ? 0.75 : 0.9 });
            if (idx === 1) { // tarsus scales
              x.beginPath();
              for (let i = 2; i < n - 1; i += 2) { x.moveTo(pts[i][0], pts[i][1]); x.lineTo(pts[2 * n - 1 - i][0], pts[2 * n - 1 - i][1]); }
              x.lineWidth = 0.8; x.strokeStyle = `rgba(${INK},${far ? 0.35 : 0.5})`; x.stroke();
            }
            break;
          }
          case 'thighFar': contour(x, pts, 1.7, 28, 110); break;
          case 'foot': case 'footFar': ink(x, pts.concat([pts[0]]), r === 'foot' ? 1.6 : 1.3, { p: 'tie' }); break;
          case 'eyeWhite': ink(x, pts.concat([pts[0]]), 1.4, { p: 'tie', dot: false }); break;
          case 'lid': ink(x, pts.slice(0, -2), 1.2, { p: 'tie', dot: false }); ink(x, pts.slice(-2), 1.9, { seed: 29 }); break;
          default: ink(x, pts.concat([pts[0]]), 1.4, { p: 'tie', a: 0.88 });
        }
        continue;
      }
      // ---- line parts: the bicycle in 铁线描
      const w = p.w;
      if (r === 'tire') {
        const b = G.bounds(pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, R = b.w / 2;
        m.lineWidth = w; C.path(m, pts, true); m.stroke();
        x.save(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = w; C.path(x, pts, true); x.stroke(); x.restore();
        x.strokeStyle = `rgba(${INK},0.92)`;
        x.lineWidth = 1.7; x.beginPath(); x.arc(cx, cy, R + w / 2, 0, TAU); x.stroke();
        x.lineWidth = 1.2; x.beginPath(); x.arc(cx, cy, R - w / 2, 0, TAU); x.stroke();
        const ang = cx > 0 ? info.wheel : info.wheel * (info.bike.Rf / info.bike.Rr);
        x.beginPath();
        for (let k = 0; k < 12; k++) { const a = ang + (k / 12) * TAU; x.moveTo(cx + Math.cos(a) * (R - w / 2 + 1), cy + Math.sin(a) * (R - w / 2 + 1)); x.lineTo(cx + Math.cos(a + 0.04) * (R + w / 2 - 1), cy + Math.sin(a + 0.04) * (R + w / 2 - 1)); }
        x.lineWidth = 0.7; x.strokeStyle = `rgba(${INK},0.45)`; x.stroke();
        continue;
      }
      if (r === 'spoke') { ink(x, pts, 0.75, { p: 'tie', a: 0.7, dot: false }); continue; }
      if (r === 'rim') { ink(x, pts, 1.1, { p: 'tie', a: 0.85, dot: false }); continue; }
      if (r === 'chain') { x.save(); x.setLineDash([2.6, 2]); ink(x, pts, 1.1, { p: 'tie', a: 0.8, dot: false }); x.restore(); continue; }
      if (r === 'chainring') { ink(x, pts, 1.4, { p: 'tie', dot: false }); const b = G.bounds(pts); x.beginPath(); x.arc((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b.w / 2 - 5, 0, TAU); x.lineWidth = 0.9; x.stroke(); continue; }
      if (r === 'eyeLine') { ink(x, pts, 2.2, { seed: 30 }); continue; }
      if (r === 'pouchLine') { ink(x, pts, 1.3, { p: 'flow', a: 0.7, seed: 31 }); continue; }
      if (r === 'beakLine') { ink(x, pts, 1.2, { a: 0.75, seed: 32 }); continue; }
      if (w >= 3.5) {
        // a tube: two even wire lines, the inside left as silk
        m.lineWidth = w; C.path(m, pts, false); m.stroke();
        const tb = G.tube(pts, w), n = tb.length / 2;
        erase(x, G.tube(pts, w + 0.6));
        const a = r === 'crankFar' ? 0.7 : 0.92;
        ink(x, tb.slice(0, n), 1.5, { p: 'tie', a });
        ink(x, tb.slice(n), 1.5, { p: 'tie', a });
        ink(x, [tb[n - 1], tb[n]], 1.2, { p: 'tie', a, dot: false });
        ink(x, [tb[2 * n - 1], tb[0]], 1.2, { p: 'tie', a, dot: false });
        continue;
      }
      ink(x, pts, Math.max(1, w * 0.4), { p: 'tie' });
    }
    flush();
    return info;
  }

  // ------------------------------------------------------------ silk & seals
  function bakeSeal(chars, N, o = {}) {
    const c = C.make(N, N), x = c.getContext('2d');
    const rr = PEL.rng(o.seed || 3);
    const red = o.red || '#a9392c';
    const m = N * 0.07;
    x.fillStyle = red; x.strokeStyle = red;
    if (o.round) { x.lineWidth = N * 0.05; x.beginPath(); x.ellipse(N / 2, N / 2, N / 2 - m, N / 2 - m * 0.6, 0, 0, TAU); x.stroke(); }
    else if (o.white) { x.fillRect(m, m, N - 2 * m, N - 2 * m); }
    else { x.lineWidth = N * 0.055; x.strokeRect(m, m, N - 2 * m, N - 2 * m); }
    const n = [...chars].length, cols = n <= 2 ? (o.tall ? 1 : n) : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols);
    const cw = (N - 4 * m) / cols, ch = (N - 4 * m) / rows;
    x.font = `900 ${Math.min(cw, ch) * 0.92}px ${T.FONTS.serif}`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (o.white) x.globalCompositeOperation = 'destination-out';
    [...chars].forEach((chr, i) => {
      const col = cols - 1 - Math.floor(i / rows), row = i % rows;
      x.save();
      x.translate(2 * m + cw * (col + 0.5), 2 * m + ch * (row + 0.5));
      x.scale(1, ch / cw > 1.15 ? Math.min(1.6, ch / cw) : 1);
      x.fillText(chr, 0, N * 0.01);
      x.restore();
    });
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 380; i++) {
      x.fillStyle = `rgba(0,0,0,${0.2 + rr() * 0.6})`;
      x.beginPath(); x.arc(rr() * N, rr() * N, Math.pow(rr(), 3) * N * 0.03 + 0.3, 0, TAU); x.fill();
    }
    const img = x.getImageData(0, 0, N, N), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const p = i / 4, px = p % N, py = (p / N) | 0;
      const f = PEL.fbm(px * 0.05, py * 0.05, 3, o.seed || 3);
      d[i + 3] = Math.max(0, d[i + 3] * (0.55 + f * 0.6) - (f < 0.33 ? 110 : 0));
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  function bakeSlip(name, note, w, h, o = {}) {
    const bg = C.make(w + 8, h + 8), x = bg.getContext('2d');
    x.translate(4, 4);
    x.fillStyle = 'rgba(70,50,25,0.10)'; x.fillRect(2, 3, w, h); // a slip pasted on the silk
    x.fillStyle = o.fill || '#efe7d2'; x.fillRect(0, 0, w, h);
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(120,90,50,0.10)'); g.addColorStop(0.5, 'rgba(120,90,50,0.02)'); g.addColorStop(1, 'rgba(120,90,50,0.12)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = `rgba(${INK},0.75)`; x.lineWidth = 1.4; x.strokeRect(4.5, 4.5, w - 9, h - 9);
    x.lineWidth = 0.7; x.strokeRect(8.5, 8.5, w - 17, h - 17);
    const tx = C.make(w + 8, h + 8), y = tx.getContext('2d');
    y.translate(4, 4);
    const big = o.big || 44, small = o.small || 21;
    T.vertical(y, name, w * (note ? 0.62 : 0.5), 18, { size: big, font: 'brush', color: `rgba(${INK},0.92)`, gap: big * 1.08 });
    if (note) T.vertical(y, note, w * 0.25, 30 + big * 0.6, { size: small, font: 'brush', color: `rgba(${INK},0.85)`, gap: small * 1.12 });
    return { bg, tx };
  }
  function bakePaper() {
    const c = C.make(WW, H), x = c.getContext('2d');
    const bounds = [WX0].concat(SEAMS).concat([WX0 + WW]);
    const tones = ['#e7ddc6', '#e3d8bf', '#e9e0ca', '#e4dac2'];
    for (let i = 0; i < bounds.length - 1; i++) { x.fillStyle = tones[i % tones.length]; x.fillRect(bounds[i] - WX0, 0, bounds[i + 1] - bounds[i] + 1, H); }
    // age: low-res blotches, browned edges
    const lw = Math.ceil(WW / 10), lh = Math.ceil(H / 10);
    const lc = C.make(lw, lh), lx = lc.getContext('2d'), img = lx.createImageData(lw, lh), d = img.data;
    for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) {
      const n = PEL.fbm(i * 0.03, j * 0.03, 4, 11), n2 = PEL.fbm(i * 0.11, j * 0.11, 2, 5);
      const ey = Math.min(j / lh, 1 - j / lh);
      const a = M.clamp((n - 0.46) * 0.55 + (1 - M.smooth(0, 0.14, ey)) * 0.32 + M.smooth(0.66, 0.8, n2) * 0.08, 0, 0.6);
      const k = (j * lw + i) * 4;
      d[k] = 128; d[k + 1] = 96; d[k + 2] = 56; d[k + 3] = a * 255;
    }
    lx.putImageData(img, 0, 0);
    x.imageSmoothingEnabled = true;
    x.globalAlpha = 0.55; x.drawImage(lc, 0, 0, WW, H); x.globalAlpha = 1;
    // silk weave (plain weave, irregular threads)
    const wt = C.make(96, 96), wx = wt.getContext('2d'), wi = wx.createImageData(96, 96), wd = wi.data, rr = PEL.rng(5);
    const rowB = [], colB = [];
    for (let i = 0; i < 96; i++) { rowB.push(rr()); colB.push(rr()); }
    for (let j = 0; j < 96; j++) for (let i = 0; i < 96; i++) {
      const over = (i + j) & 1, b = over ? colB[i] : rowB[j];
      const k = (j * 96 + i) * 4;
      const v = over ? 255 : 60;
      wd[k] = v; wd[k + 1] = v * 0.92; wd[k + 2] = v * 0.8; wd[k + 3] = (0.25 + 0.5 * b) * 255 * (over ? 0.35 : 0.5);
    }
    wx.putImageData(wi, 0, 0);
    x.save(); x.scale(1.5, 1.5); x.fillStyle = x.createPattern(wt, 'repeat'); x.globalAlpha = 0.26; x.fillRect(0, 0, WW / 1.5, H / 1.5); x.restore();
    // slubs
    const r2 = PEL.rng(9);
    for (let i = 0; i < 260; i++) {
      const y = r2() * H, x0 = r2() * WW, L = 40 + r2() * 400;
      x.fillStyle = r2() < 0.5 ? 'rgba(255,250,235,0.10)' : 'rgba(90,65,35,0.07)';
      x.fillRect(x0, y, L, 1.2);
    }
    // rolling cracks (vertical)
    for (let i = 0; i < 70; i++) {
      let px = r2() * WW, py = r2() * H * 0.6;
      const L = 80 + r2() * 600;
      const pts = [];
      for (let k = 0; k < L; k += 6) { px += (r2() - 0.5) * 1.6; pts.push([px, py + k]); }
      x.lineWidth = 1; x.strokeStyle = 'rgba(95,70,40,0.10)'; C.path(x, pts, false); x.stroke();
      x.strokeStyle = 'rgba(255,250,236,0.20)'; C.path(x, pts.map(([a, b]) => [a + 1.2, b]), false); x.stroke();
    }
    // foxing
    for (let i = 0; i < 180; i++) {
      const px = r2() * WW, py = r2() * H, rad = 1.5 + Math.pow(r2(), 2) * 10;
      const g = x.createRadialGradient(px, py, 0, px, py, rad);
      g.addColorStop(0, `rgba(140,95,45,${0.06 + r2() * 0.12})`); g.addColorStop(1, 'rgba(140,95,45,0)');
      x.fillStyle = g; x.beginPath(); x.arc(px, py, rad, 0, TAU); x.fill();
    }
    // fine grain
    const gt = C.make(256, 256), gx = gt.getContext('2d'), gi = gx.createImageData(256, 256), r3 = PEL.rng(12);
    for (let i = 0; i < gi.data.length; i += 4) { const v = r3() < 0.5 ? 0 : 255; gi.data[i] = v; gi.data[i + 1] = v * 0.95; gi.data[i + 2] = v * 0.85; gi.data[i + 3] = r3() * 22; }
    gx.putImageData(gi, 0, 0);
    x.fillStyle = x.createPattern(gt, 'repeat'); x.fillRect(0, 0, WW, H);
    // sheet joins
    for (const s of SEAMS) {
      const sx = s - WX0;
      x.fillStyle = 'rgba(95,70,40,0.10)'; x.fillRect(sx - 3, 0, 6, H);
      x.fillStyle = 'rgba(80,58,30,0.22)'; x.fillRect(sx + 2, 0, 1.2, H);
      x.fillStyle = 'rgba(255,250,236,0.25)'; x.fillRect(sx - 3, 0, 1, H);
    }
    // horse slips (题签)
    for (const h of HORSES) {
      const sl = bakeSlip(h.name, h.note, 72, 236, { big: 42, small: 19 });
      x.drawImage(sl.bg, h.x - 36 - WX0, 64);
      x.drawImage(sl.tx, h.x - 36 - WX0, 64);
    }
    // the colophon of the first horse, in small 楷书 (after 黄庭坚's notes)
    const col = ['右一匹元祐元年十二月十六日', '左骐骥院收于阗国进到', '凤头骢八岁五尺四寸'];
    col.forEach((s, i) => T.vertical(x, s, 196 - i * 34 - WX0, 66, { size: 22, font: 'brush', color: `rgba(${INK},0.8)`, gap: 24.5 }));
    const notes = [null,
      ['右一匹元祐元年四月初三日', '左骐骥院收董毡进到', '锦膊骢八岁四尺六寸'],
      ['右一匹元祐二年十二月廿三日', '于左天驷监拣中秦马', '好头赤九岁四尺六寸'],
      ['右一匹元祐三年闰月十九日', '温溪心进照夜白'],
      ['右一匹元祐三年进到', '满川花五尺二寸']];
    notes.forEach((nt, i) => { if (nt) nt.forEach((s2, k) => T.vertical(x, s2, HORSES[i].x - 66 - k * 30 - WX0, 70, { size: 20, font: 'brush', color: `rgba(${INK},0.78)`, gap: 22.5 })); });
    // collector seals (faded vermilion)
    const seals = [
      ['龙眠', 70, 2, { white: true }, 248, 400],
      ['宣和', 64, 4, {}, -8, 70, true],
      ['绍兴', 70, 6, { round: true }, 692, 960, true],
      ['内府图书', 88, 8, {}, 2042, 958, true],
      ['石渠宝笈', 92, 10, { white: true }, 2742, 76, true],
      ['乾隆御览之宝', 104, 12, {}, 3270, 950],
      ['御书', 66, 14, { white: true }, 1262, 965, true],
      ['三希堂', 70, 16, {}, 3442, 80, true],
      ['子孙永保', 80, 18, {}, 3990, 420],
    ];
    for (const [txt, N, seed, o, wx, wy, ride] of seals) {
      const sc = bakeSeal(txt, N * 2, { seed, ...o });
      const dx = wx - WX0 - N / 2, dy = wy - N / 2;
      x.globalAlpha = 0.78;
      if (ride) { // a riding seal across a join: the two sheets were remounted slightly offset
        x.save(); x.beginPath(); x.rect(dx, dy - 10, N / 2, N + 20); x.clip(); x.drawImage(sc, dx, dy, N, N); x.restore();
        x.save(); x.beginPath(); x.rect(dx + N / 2, dy - 10, N / 2 + 2, N + 20); x.clip(); x.drawImage(sc, dx, dy + 3, N, N); x.restore();
      } else x.drawImage(sc, dx, dy, N, N);
      x.globalAlpha = 1;
    }
    // scattered ground touches along the path (faint)
    const r4 = PEL.rng(21);
    for (let k = 0; k < 160; k++) {
      const gx0 = r4() * WW, gy = 843 + r4() * 10, L = 14 + r4() * 50;
      ink(x, [[gx0, gy], [gx0 + L * 0.5, gy - 0.8], [gx0 + L, gy + 0.4]], 1.1, { p: 'flow', a: 0.18 + r4() * 0.16, seed: k });
    }
    return c;
  }

  // ------------------------------------------------------------------ poses
  function horseState(i, t) {
    const h = HORSES[i];
    const st = { n: 0.025 * Math.sin(t * 1.3 + h.seed * 2), hd: -0.08 + 0.02 * Math.sin(t * 1.7 + h.seed), fx: 1, jaw: 0, lip: 0, ear: 0.5 + 0.5 * Math.sin(t * 0.9 + h.seed * 3), tail: Math.sin(t * 1.9 + h.seed) };
    if (i === 1) { // 回首: looks back at the pelican
      const k = M.smooth(1.05, 1.5, t);
      st.fx = Math.cos(PI * k);
      st.n += -0.1 * k;
      st.hd += 0.8 * k;
    }
    if (i === 2) { const k = M.smooth(1.0, 1.45, t); st.n += -0.05 * k; st.hd += -0.14 * k; st.ear = M.lerp(st.ear, 1, k); }
    if (i === 3) { const k = M.pulse(t, 9.4, 0.9); st.n += 0.1 * k; }
    if (i === 1 || i === 2) {
      const sh = M.pulse(t, 5.0, 0.3); st.ear = M.lerp(st.ear, 0, sh);
      const lp = M.smooth(5.92, 6.1, t) * (1 - M.smooth(6.95, 7.5, t));
      st.jaw = lp * (0.42 + 0.14 * Math.sin(t * 31 + i));
      st.lip = lp * (0.36 + 0.08 * Math.sin(t * 27 + i));
      st.n += -lp * (0.2 + 0.06 * Math.sin(t * 16 + i * 2));
      st.hd += -lp * 0.25 * (i === 1 ? -1 : 1);
    }
    return st;
  }
  // main groom (B's), screen coords at the stop; X = scroll
  function mainGroom(t, X, pel) {
    const g = { f: -1, cap: 'futou', beard: true, seed: 3, lean: 0, stride: 0, look: 0 };
    const wx = M.keys(t, [[1.35, MG_REST], [1.9, 1940], [3.85, 1940], [4.3, 1852], [4.8, 1852, E.outCubic], [5.3, 2010], [6.6, 2010], [7.2, 1995]]);
    g.x = wx - X;
    g.stride = Math.sin((wx - MG_REST) * 0.07) * M.clamp(Math.abs(M.keys(t + 0.02, [[1.35, MG_REST], [1.9, 1940], [3.85, 1940], [4.3, 1852], [4.8, 1852], [5.3, 2010], [6.6, 2010]]) - wx) * 0.4);
    const L = (p) => toLocal(g, p);
    g.hn = t < 1.6 ? [-26, -188] : [22, -178]; g.hf = [0, -182];
    g.look = 0.04 * Math.sin(t * 1.1);
    if (t > 1.0 && t < 1.6) g.look = 0.1 * M.pulse(t, 1.3, 0.3);
    // lasso: swing 1.7→2.1, throw 2.1→2.4
    if (t >= 1.6 && t < 2.1) {
      const k = M.smooth(1.6, 1.8, t), ph = t * 16;
      g.hn = M.mix2([-26, -188], [14 + Math.cos(ph) * 10, -322 + Math.sin(ph) * 5], k);
      g.look = -0.12 * k;
    } else if (t >= 2.1 && t < 2.45) {
      const k = E.outCubic(M.inv(2.1, 2.3, t));
      g.hn = M.mix2([14, -318], [70, -250], k);
      g.lean = 0.12 * k;
    } else if (t >= 2.45 && t < 3.9) {
      const k = M.smooth(2.45, 2.7, t);
      g.hn = M.mix2([70, -250], [44, -206], k);
      g.hf = M.mix2([0, -182], [30, -200], k);
      g.lean = M.lerp(0.12, -0.05, k);
      if (t > 3.5) g.look = -0.12 * M.smooth(3.5, 3.75, t); // reads the slip
    } else if (t >= 3.9 && t < 4.3) {
      g.hn = [24, -186]; g.hf = [8, -186];
    } else if (t >= 4.3 && t < 4.85) {
      const k = M.smooth(4.3, 4.55, t);
      const up = L([pel.tip[0] - 10, pel.tip[1] - 2]), lo = L([pel.tip[0] - 26, pel.tip[1] + 46]);
      g.hn = M.mix2([24, -186], up, k);
      g.hf = M.mix2([8, -186], lo, k);
      g.lean = 0.1 * k;
      g.look = 0.1 * k;
    } else if (t >= 4.85 && t < 6.0) {
      const k = E.outCubic(M.inv(4.85, 5.15, t)), back = 1 - M.smooth(5.4, 5.95, t);
      g.hn = [22, -268]; g.nose = true;
      g.hf = M.mix2([-30, -236], [0, -184], 1 - back);
      g.lean = -0.34 * k * back - 0.06 * (1 - back) + 0.05 * Math.sin(t * 9) * (1 - k * 0.3);
      g.look = -0.2 * k * back;
      g.squint = true;
      g.ties = -8 * k * back;
      if (t > 5.75) { g.nose = false; g.hn = M.mix2([22, -268], [30, -200], M.smooth(5.75, 5.95, t)); }
    } else if (t >= 6.0) {
      g.hn = [36, -204]; g.hf = [6, -184];
      g.look = -0.18 * M.pulse(t, 6.75, 0.35);
      if (t > 7.0) { const k = M.smooth(7.0, 7.2, t); g.hf = M.mix2([6, -184], [-2 + Math.sin(t * 22) * 3, -300], k); g.look = 0.08 * k; }
    }
    return g;
  }
  function pelPose(t, st) {
    const o = { tAbs: st + tau(t), fish: 'old', look: [0, 0] };
    o.footDown = M.smooth(1.7, 1.95, t) * (1 - M.smooth(6.95, 7.2, t));
    let look = [0, 0];
    look = M.mix2(look, [-1, -0.2], M.pulse(t, 1.25, 0.45));
    if (t > 1.7 && t < 2.4) look = [1, -0.6];
    if (t >= 2.4 && t < 3.5) look = [1, 0.2];
    if (t >= 3.5 && t < 4.3) look = [-0.8, -1];
    if (t >= 5.1 && t < 6.0) look = [1, 0];
    o.look = look;
    if (t > 2.42 && t < 2.95) { o.eye = 'wide'; o.headTilt = -0.06 * M.pulse(t, 2.5, 0.2); }
    if (t >= 2.95 && t < 3.5) o.eye = 'half';
    const ob = M.smooth(4.4, 4.72, t) * (1 - M.smooth(5.0, 5.3, t));
    if (ob > 0) { o.beakOpen = ob * 0.85; o.eye = ob > 0.5 ? 'roll' : 'half'; }
    if (t >= 5.3 && t < 6.0) o.eye = 'half';
    // the duck that slips the halter
    o.headTilt = (o.headTilt || 0) + 0.2 * M.pulse(t, 6.45, 0.22);
    if (t > 6.55 && t < 7.0) o.eye = 'happy';
    if (t > 7.0 && t < 7.8) {
      o.hand = M.keys(t, [[7.0, [114, -224]], [7.12, [106, -254]], [7.22, [100, -236]], [7.32, [108, -252]], [7.42, [100, -236]], [7.8, [114, -224]]]);
      o.bell = t > 7.2 ? M.clamp(1 - (t - 7.2) / 0.7) : 0;
      o.eye = 'happy';
    }
    return o;
  }

  PEL.scene({
    id: 'baimiao',
    year: 1085,
    place: '北宋 · 白描',
    placeEn: 'Northern Song · Baimiao Line Drawing (after Li Gonglin)',
    fresh: 64,
    hudDark: true,
    transitionIn: 'ink',
    init() {
      PAPER = bakePaper();
      PCV = C.make(PW, PH); PCX = PCV.getContext('2d');
      MCV = C.make(PW, PH); MCX = MCV.getContext('2d');
      FCV = C.make(FW, FH); FCX = FCV.getContext('2d');
      PSLIPC = bakeSlip('鹈鹕骢', '元祐元年进', 80, 300, { big: 50, small: 24, fill: '#f2ebd8' });
      horseCache();
      buildFeathers();
    },
    render(ctx, t) {
      const st = this.start;
      const X = Math.round(V * tau(t));
      ctx.save();
      ctx.drawImage(PAPER, X - WX0, 0, W, H, 0, 0, W, H);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // ---- the pelican pose first (the groom needs its beak)
      const o = pelPose(t, st);
      const PP = PEL.pelican.parts(o), pinfo = PP.info;
      const scr = (p) => [AX + p[0], AY + p[1]];
      const pel = { tip: scr(pinfo.beakTip), head: scr(pinfo.headCenter), pouch: scr(pinfo.pouchCenter) };
      // ---- horses + their grooms (behind)
      const keys = [];
      HORSES.forEach((h, i) => {
        const sx = h.x - X;
        if (sx < -460 || sx > W + 460) return;
        keys[i] = drawHorse(ctx, h, horseState(i, t), sx);
      });
      HORSES.forEach((h, i) => {
        if (i === 2) return;
        const gx = h.x - GO - X;
        if (gx < -200 || gx > W + 200 || !keys[i]) return;
        const f = h.face || -1;
        const g = { x: gx, f, cap: h.cap, beard: h.beard, seed: h.seed + 7, look: 0.04 * Math.sin(t * 0.8 + i) };
        g.hn = toLocal(g, [keys[i].ring[0] + (f > 0 ? 10 : 30), keys[i].ring[1] + 50]);
        if (f > 0) { g.hn = [Math.min(g.hn[0], 64), Math.max(g.hn[1], -230)]; g.look = -0.08; }
        else g.hn = [M.clamp(g.hn[0], -30, 60), Math.max(g.hn[1], -230)];
        if (i === 1) g.look = -0.18 * M.smooth(1.1, 1.5, t) + 0.12 * M.pulse(t, 6.2, 0.6);
        const kk = drawGroom(ctx, g, t);
        rope(ctx, kk.hn, keys[i].ring, 26, 1.7, 0.8);
      });
      // B's rope: held by the main groom, then dropped
      const mg = mainGroom(t, X, pel);
      const drawMG = () => {
      const gk = drawGroom(ctx, mg, t);
      if (keys[2]) {
        const rg = keys[2].ring, k = M.smooth(1.42, 1.75, t);
        if (k <= 0) rope(ctx, rg, gk.hn, 30, 1.7, 0.8);
        else {
          const dn = [rg[0] - 14, HY - 4], gr = [rg[0] - 120, HY + 2];
          const a = M.mix2(gk.hn, dn, k), b = M.mix2(gk.hn, gr, k);
          ink(ctx, sp([rg, [rg[0] - 4 - 10 * k, (rg[1] + a[1]) / 2], a, [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 2], b], 6), 1.7, { p: 'tie', a: 0.8 });
        }
      }
      // ---- the halter: swung, thrown, looped, slipped
      const neck = PP.parts.find((p) => p.role === 'neck').pts, nn = neck.length / 2, ni = Math.round(nn * 0.56);
      const nk = scr(M.mix2(neck[ni], neck[2 * nn - 1 - ni], 0.5));
      let lp = null; // loop: [x, y, rx, ry, ang]
      if (t >= 1.6 && t < 2.1) {
        const ph = t * 16, hnd = gk.hn;
        lp = [hnd[0] - 18 + Math.cos(ph) * 22, hnd[1] - 30 + Math.sin(ph) * 6, 30, 10, 0.15 * Math.sin(ph)];
      } else if (t >= 2.1 && t < 2.4) {
        const k = M.inv(2.1, 2.4, t), a = [gk.hn[0] - 18, gk.hn[1] - 30], b = [pel.head[0] + 4, pel.head[1] - 44];
        lp = [M.lerp(a[0], b[0], k), M.lerp(a[1], b[1], k) - Math.sin(k * PI) * 90, 32, 10, -0.2 * k];
      } else if (t >= 2.4 && t < 6.42) {
        const k = E.outBounce(M.inv(2.4, 2.62, t)), b = [pel.head[0] + 4, pel.head[1] - 44];
        lp = [M.lerp(b[0], nk[0], k), M.lerp(b[1], nk[1], k), M.lerp(36, 30, k), M.lerp(12, 11, k), M.lerp(-0.2, -0.5, k)];
      } else if (t >= 6.42) {
        const k = M.inv(6.42, 7.0, t), b = [gk.hn[0] - 6, gk.hn[1] + 72];
        const top = [pel.head[0] + 10, pel.head[1] - 130];
        const q = k < 0.4 ? M.mix2(nk, top, E.outQuad(k / 0.4)) : M.mix2(top, b, E.inQuad((k - 0.4) / 0.6));
        lp = [q[0] + Math.sin(t * 6) * 2 * k, q[1], 24, 8, -0.42 + k * 1.9 + (k >= 1 ? 0.1 * Math.sin(t * 4) : 0)];
      }
      if (lp) {
        if (t >= 2.45 && t < 6.42) {
          // front half sits on the neck
          const pts = G.ellipse(lp[0], lp[1], lp[2], lp[3], lp[4], 22, 0.05, PI - 0.05);
          ink(ctx, pts, 3.6, { p: 'tie', a: 0.95 });
          const kn = [lp[0] + lp[2] * 0.95, lp[1] + 8];
          ctx.beginPath(); ctx.arc(kn[0], kn[1], 4.5, 0, TAU); ctx.fillStyle = `rgba(${INK},0.9)`; ctx.fill();
          ink(ctx, [kn, [kn[0] + 3, kn[1] + 14], [kn[0] - 1, kn[1] + 24]], 1.6, { p: 'flow', a: 0.85 });
        } else loop(ctx, lp[0], lp[1], lp[2], lp[3], lp[4]);
        const knot = t >= 2.45 && t < 6.42 ? [lp[0] + lp[2] * 0.95, lp[1] + 8] : [lp[0] + lp[2] * 0.9, lp[1]];
        const hold = t < 3.95 || t > 5.95 ? gk.hn : t < 4.15 ? M.mix2(gk.hn, gk.belt, M.smooth(3.95, 4.15, t)) : t < 5.75 ? gk.belt : M.mix2(gk.belt, gk.hn, M.smooth(5.75, 5.95, t));
        const taut = t > 2.45 && t < 2.9 ? 10 : 40;
        rope(ctx, knot, hold, t < 2.4 ? 8 : taut, 2.3, 0.9);
      }
      };
      if (t >= 7.05) drawMG(); // once he lets go, the pelican rides past in front of him
      // ---- the pelican: silk shows through, lines only
      linePelican(o, PP);
      const mx = AX + RX0, my = AY + RY0;
      MCX.setTransform(1, 0, 0, 1, 0, 0);
      MCX.globalCompositeOperation = 'source-in';
      MCX.drawImage(PAPER, mx + X - WX0, my, PW, PH, 0, 0, PW, PH);
      MCX.globalCompositeOperation = 'source-over';
      ctx.drawImage(MCV, mx, my);
      ctx.drawImage(PCV, mx, my);
      if (t < 7.05) drawMG();
      // ---- the smell, in 行云流水
      if (t > 4.72 && t < 6.2) {
        const k = M.inv(4.72, 5.2, t), fade = 1 - M.smooth(5.6, 6.2, t);
        const ox = pel.tip[0] - 40, oy = pel.tip[1] + 10;
        for (let j = 0; j < 3; j++) curl(ctx, ox + j * 14, oy - j * 30 - (t - 4.72) * 50, 1.25 + j * 0.3, 1, M.clamp(k * 1.3 - j * 0.15), 0.9 * fade, j * 2.1);
      }
      // ---- the horses' snorts of laughter
      if (t > 5.95 && t < 7.4) {
        const fade = 1 - M.smooth(6.9, 7.4, t);
        for (const i of [1, 2]) {
          if (!keys[i]) continue;
          const n = keys[i].nostril, dir = i === 1 ? 1 : -1;
          for (let j = 0; j < 2; j++) {
            const t0 = 5.98 + j * 0.32 + i * 0.05, k = M.inv(t0, t0 + 0.35, t);
            if (k <= 0) continue;
            curl(ctx, n[0] + dir * (10 + k * 30), n[1] + 6 - k * 14, 0.45 + 0.2 * j, dir * (i === 1 ? -1 : 1), k, 0.75 * fade * (1 - M.smooth(0.7, 1, M.inv(t0, t0 + 0.9, t))), i * 3 + j);
          }
        }
      }
      // ---- the slip writes itself: 鹈鹕骢 · 元祐元年进
      if (t > 3.45) {
        const sx = PSLIP.x - X - 44, sy = PSLIP.y - 4;
        ctx.globalAlpha = M.smooth(3.45, 3.62, t);
        ctx.drawImage(PSLIPC.bg, sx, sy);
        ctx.globalAlpha = 1;
        const reveal = (cx, y0, gap, n, t0, dt) => {
          for (let i = 0; i < n; i++) {
            const u = M.clamp((t - t0 - i * dt) / (dt * 0.9));
            if (u <= 0) continue;
            ctx.save(); ctx.beginPath(); ctx.rect(sx + cx - gap * 0.62, sy + y0 + i * gap - 2, gap * 1.24, gap * u + 2); ctx.clip();
            ctx.drawImage(PSLIPC.tx, sx, sy);
            ctx.restore();
          }
        };
        reveal(4 + 80 * 0.62, 4 + 18, 54, 3, 3.6, 0.15);
        reveal(4 + 80 * 0.25, 4 + 64, 26.9, 5, 4.1, 0.1);
      }
      // ---- warm light
      const g = ctx.createRadialGradient(W * 0.5, H * 0.48, H * 0.45, W * 0.5, H * 0.5, H * 1.05);
      g.addColorStop(0, 'rgba(90,60,30,0)'); g.addColorStop(1, 'rgba(90,60,30,0.22)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    },
    cues: [
      { t: 1.2, sfx: 'swish', gain: 0.5 },
      { t: 2.1, sfx: 'whoosh', gain: 0.6 },
      { t: 2.4, sfx: 'pop', gain: 0.6 },
      { t: 3.6, sfx: 'scratch' },
      { t: 4.8, sfx: 'boing' },
      { t: 6.0, sfx: 'ooh', gain: 0.4 },
      { t: 6.45, sfx: 'pop' },
      { t: 7.2, sfx: 'bell' },
    ],
  });
})();
