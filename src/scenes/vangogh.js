// ============================================================================
// 1889 · Post-Impressionism · The Starry Night (Saint-Rémy, after Van Gogh;
// the road comes from "Road with Cypress and Star", 1890).
// Everything is laid down as impasto dashes: every dash has a shadowed edge,
// its paint body and a thin lit ridge (light from the moon, upper right).
// Sky, hills, village, cottage and road are painted dash by dash in init().
// The sky is animated by *advecting* its strokes: each vortex is a stack of
// concentric rings of dashes that turn around the vortex centre (inner rings
// can wind ahead of outer ones), so nothing is ever re-randomised.
// The cypress and the pelican are repainted every frame from fixed stroke
// templates mapped onto their moving geometry (spine / rig parts).
// Gag: the wheels drive the cosmos — the swirl turns with the pedals, winds up
// into a whirlpool, the cypress leans down to sniff the fish and recoils, the
// smell wilts the sunflowers in a cottage window, the overspun sky overshoots
// and the moon spins like a coin.
// ============================================================================
(function () {
  const { M, E, G, C } = PEL;
  const W = PEL.W, H = PEL.H, TAU = Math.PI * 2;
  const LX = 0.6, LY = -0.8; // toward the light (the moon)

  // ------------------------------------------------------------ colour ----
  const hex = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const css = (c, a) => (a == null || a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`);
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const LIT = [255, 249, 222], DRK = [5, 10, 30];
  const shade = (c, k) => (k >= 0 ? mix(c, LIT, k) : mix(c, DRK, -k));
  const jit = (c, a, r) => [c[0] + (r() - 0.5) * a, c[1] + (r() - 0.5) * a, c[2] + (r() - 0.5) * a];
  const ramp = (l) => l.map(hex);
  const pick = (rp, k) => { const f = M.clamp(k) * (rp.length - 1), i = Math.min(rp.length - 2, Math.floor(f)); return mix(rp[i], rp[i + 1], f - i); };
  const any = (rp, r) => rp[Math.min(rp.length - 1, (r() * rp.length) | 0)];
  function rc(list, shK = -0.5) {
    const r = ramp(list);
    return { rgb: r, base: r.map((c) => css(c)), li: r.map((c) => css(shade(c, 0.45))), sh: css(shade(r[0], shK)) };
  }
  const OUT = '#101b46';
  // offscreen layers live in CPU memory (keeps the GPU canvas budget for the engine)
  const cmk = (w, h) => { const c = C.make(w, h); c.getContext('2d', { willReadFrequently: true }); return c; };

  // --------------------------------------------------------- dashes -------
  function seg(c, ax, ay, cx, cy, bx, by, w, col) {
    c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(cx, cy, bx, by);
    c.lineWidth = w; c.strokeStyle = col; c.stroke();
  }
  // one impasto dash drawn immediately (init): shadow edge, body, lit ridge
  function dash(c, x, y, ang, len, w, col, bend = 0, relief = 1) {
    const ca = Math.cos(ang), sa = Math.sin(ang), hx = ca * len * 0.5, hy = sa * len * 0.5;
    let nx = -sa, ny = ca;
    const bx = nx * bend * len, by = ny * bend * len;
    if (nx * LX + ny * LY < 0) { nx = -nx; ny = -ny; }
    c.lineCap = 'round';
    const so = w * 0.3 * relief;
    seg(c, x - hx - nx * so, y - hy - ny * so, x + bx - nx * so, y + by - ny * so, x + hx - nx * so, y + hy - ny * so, w, css(shade(col, -0.5 * relief)));
    seg(c, x - hx, y - hy, x + bx, y + by, x + hx, y + hy, w * 0.82, css(col));
    const lo = w * 0.2;
    seg(c, x - hx * 0.7 + nx * lo, y - hy * 0.7 + ny * lo, x + bx * 0.7 + nx * lo, y + by * 0.7 + ny * lo, x + hx * 0.7 + nx * lo, y + hy * 0.7 + ny * lo, w * 0.3, css(shade(col, 0.42 * relief)));
  }
  // batched per-frame dashes. item = [ax,ay,cx,cy,bx,by,nx,ny,tone,group]
  function mk(ax, ay, bx, by, bend, tone, g) {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
    let nx = -dy / L, ny = dx / L;
    const cx = (ax + bx) / 2 + nx * bend * L, cy = (ay + by) / 2 + ny * bend * L;
    if (nx * LX + ny * LY < 0) { nx = -nx; ny = -ny; }
    return [ax, ay, cx, cy, bx, by, nx, ny, tone, g];
  }
  function batch(ctx, items, R, w, groups = 1, noLight = false, straight = false, minLit = 0) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const nT = R.base.length, so = w * 0.3, lo = w * 0.2;
    for (let g = 0; g < groups; g++) {
      ctx.beginPath(); let n = 0;
      for (const it of items) if (it[9] === g) {
        n++;
        ctx.moveTo(it[0] - it[6] * so, it[1] - it[7] * so);
        if (straight) ctx.lineTo(it[4] - it[6] * so, it[5] - it[7] * so);
        else ctx.quadraticCurveTo(it[2] - it[6] * so, it[3] - it[7] * so, it[4] - it[6] * so, it[5] - it[7] * so);
      }
      if (!n) continue;
      ctx.lineWidth = w; ctx.strokeStyle = R.sh; ctx.stroke();
      for (let k = 0; k < nT; k++) {
        ctx.beginPath(); n = 0;
        for (const it of items) if (it[9] === g && it[8] === k) { n++; ctx.moveTo(it[0], it[1]); if (straight) ctx.lineTo(it[4], it[5]); else ctx.quadraticCurveTo(it[2], it[3], it[4], it[5]); }
        if (!n) continue;
        ctx.lineWidth = w * 0.82; ctx.strokeStyle = R.base[k]; ctx.stroke();
      }
      if (noLight) continue;
      for (let k = minLit; k < nT; k++) {
        ctx.beginPath(); n = 0;
        for (const it of items) if (it[9] === g && it[8] === k) {
          n++;
          const ox = it[6] * lo, oy = it[7] * lo;
          ctx.moveTo(it[0] + (it[2] - it[0]) * 0.32 + ox, it[1] + (it[3] - it[1]) * 0.32 + oy);
          if (straight) ctx.lineTo(it[4] + (it[2] - it[4]) * 0.32 + ox, it[5] + (it[3] - it[5]) * 0.32 + oy);
          else ctx.quadraticCurveTo(it[2] + ox, it[3] + oy, it[4] + (it[2] - it[4]) * 0.32 + ox, it[5] + (it[3] - it[5]) * 0.32 + oy);
        }
        if (!n) continue;
        ctx.lineWidth = w * 0.3; ctx.strokeStyle = R.li[k]; ctx.stroke();
      }
    }
  }
  const shuffle = (arr, r) => { for (let i = arr.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; };

  // ------------------------------------------------------------ timing ----
  const OMEGA = TAU / PEL.PEDAL_PERIOD;
  const PH0 = 2.4, PH1 = 2.9, PH2 = 5.7, PH3 = 6.1; // "pedals harder" window
  const PS = PH3 - PH1 + ((PH1 - PH0) - (PH3 - PH2)) / 2; // ∫ shape dt
  const PA = (PEL.PEDAL_PERIOD * 3) / PS; // exactly three extra revolutions → back in phase
  const rampInt = (a, b, x) => { if (x <= a) return 0; const L = b - a; if (x >= b) return L / 2 + (x - b); const s = (x - a) / L; return L * (s * s * s - (s * s * s * s) / 2); };
  const extraCrank = (t) => PA * OMEGA * (rampInt(PH0, PH1, t) - rampInt(PH2, PH3, t));
  const shapeP = (t) => M.smooth(PH0, PH1, t) - M.smooth(PH2, PH3, t);
  const windT = (t) => M.smooth(2.4, 3.5, t) * (1 - M.smooth(6.0, 7.3, t)); // whirlpool winding
  const wobT = (t) => M.smooth(2.3, 2.6, t) * (1 - M.smooth(5.8, 6.6, t)); // star wobble

  // sky angle: a damped spring that follows the wheels while coupled (1.2→6.0)
  const ST0 = -1.8, SDT = 1 / 240;
  let SKY = null;
  function buildSkyTable() {
    const n = Math.ceil((12.4 - ST0) / SDT) + 2;
    const phi = new Float32Array(n), drift = new Float32Array(n);
    let p = 0, v = 0.06, tgt = 0;
    const wn = 3.0, z = 0.22, K = 0.07, B = 0.06;
    for (let i = 0; i < n; i++) {
      const t = ST0 + i * SDT;
      phi[i] = p;
      drift[i] = 14 * (t - ST0) + 46 * (p - B * (t - ST0));
      const c = M.smooth(0.95, 1.35, t) * (1 - M.smooth(5.85, 6.1, t));
      const ww = 2.1 * OMEGA * (1 + PA * shapeP(t));
      tgt += (B + c * K * ww) * SDT;
      const acc = wn * wn * (tgt - p) - 2 * z * wn * (v - B);
      v += acc * SDT; p += v * SDT;
    }
    SKY = { phi, drift, n };
  }
  function skyAt(t) {
    const f = M.clamp((t - ST0) / SDT, 0, SKY.n - 2), i = Math.floor(f), k = f - i;
    return { phi: SKY.phi[i] + (SKY.phi[i + 1] - SKY.phi[i]) * k, drift: SKY.drift[i] + (SKY.drift[i + 1] - SKY.drift[i]) * k };
  }

  // ------------------------------------------------------------ layout ----
  const VORT = [
    { x: 700, y: 336, R: 178, seed: 31, twist: 3.0, sp: 1.0 },
    { x: 1080, y: 246, R: 220, seed: 32, twist: 3.3, sp: 0.9 },
  ];
  const RINGF = [1.0, 0.8, 0.6, 0.4, 0.2];
  const STARS = [
    { x: 118, y: 110, r: 46 }, { x: 330, y: 62, r: 36 }, { x: 420, y: 258, r: 50 }, { x: 140, y: 372, r: 40 },
    { x: 566, y: 112, r: 34 }, { x: 878, y: 62, r: 38 }, { x: 1396, y: 94, r: 44 }, { x: 1452, y: 334, r: 38 },
    { x: 1606, y: 410, r: 44 }, { x: 1846, y: 330, r: 38 }, { x: 1872, y: 66, r: 30 },
  ];
  const MOON = { x: 1690, y: 160, R: 118, r: 44 };
  const SKY_H = 600, CUR_Y = 430, CUR_H = 170;
  const HV_Y = 494, HV_H = 330, HVW = W + 210, HW = HVW, VW = HVW;
  const HILL_Y = HV_Y, HILL_H = HV_H, VIL_Y = HV_Y;
  const offHV = (t) => 16 * (t + 1.6);
  const CHURCH_X = 1225 + 16 * (4.8 + 1.6);
  const COT = { w: 440, h: 380, top: 440, win: [112, 206, 124, 98] };
  const cotX = (t) => 172 - 30 * (t - 4.8);
  const ROAD_Y = 800, ROAD_H = 280, ROAD_V = 170;
  const CYP = { L: 800, HW: 86, baseY: 840 };
  const cypX = (t) => 1395 - 34 * (t - 3.6);

  // --------------------------------------------------------- palettes -----
  const P = {
    sky: ramp(['#0a1840', '#112b6e', '#1a3e8c', '#2552a4', '#3a6cb8', '#6f9cc8', '#a8c6c6', '#d2dcbc']),
    pale: ramp(['#9cc0e0', '#c4d9e8', '#e4ebda', '#eee6b0', '#b8d6c6']),
    vDark: ramp(['#132a72', '#1c4092', '#2754a6', '#386ab6']),
    vBright: ramp(['#8bb0da', '#b4cee6', '#dbe6e2', '#f0f0da', '#ebe09e', '#c2dac0']),
    core: ramp(['#f6efc6', '#fffbe6', '#f1e6a6']),
    hf: ramp(['#5482be', '#709cce', '#94b6da', '#b4cce2']),
    hm: ramp(['#1b3984', '#26509e', '#3864b0', '#557ebe']),
    hn: ramp(['#0e244a', '#14365a', '#1c4866', '#285a6e']),
    wall: ramp(['#6a88b2', '#86a0be', '#9a9270', '#76968e', '#a4aca2', '#5a7aa6']),
    roof: ramp(['#142a54', '#1c4060', '#6e5428', '#4e2e24', '#224a46', '#2a3e6a']),
    win: ramp(['#f6d24a', '#f2b23a', '#fae07a']),
    tree: ramp(['#0b1e30', '#132e42', '#1b404e', '#275258']),
    road: ramp(['#d6b65e', '#e8d088', '#b6a66e', '#98a088', '#bec2a0', '#e0c06e', '#8a9a8c']),
    field: ramp(['#091c1e', '#10302a', '#1a4632', '#2c5c38', '#566c34', '#8a7c38', '#bc9c46']),
  };
  const RAMPS = {
    plume: rc(['#4b69a2', '#7c99c6', '#b1c3dc', '#dbe1dc', '#f6f0d4'], -0.28),
    plumeFar: rc(['#33487e', '#556ea2', '#7f97c0', '#a6b7d0', '#c6cfd6'], -0.3),
    wing: rc(['#48629a', '#748ebc', '#a6bad6', '#d0dad8', '#ece8cf'], -0.28),
    black: rc(['#081226', '#122244', '#1e3664', '#33508a', '#5470a4']),
    beak: rc(['#7a4814', '#a87228', '#d29a36', '#ebc050', '#f8de88'], -0.35),
    beakTip: rc(['#8a3a14', '#b4561e', '#d6742a', '#ec9a46', '#f6c070']),
    pouch: rc(['#84561e', '#ac7830', '#cf9a42', '#e6bc5c', '#f2d68a'], -0.35),
    leg: rc(['#7a3010', '#a6481c', '#d06c2c', '#e8944a', '#f4bc7a']),
    legFar: rc(['#56220e', '#7a3818', '#9e5226', '#ba6e3e', '#d08a58']),
    fish: rc(['#2a4a52', '#4a7470', '#78a08a', '#a8c09a', '#dce0b4']),
    frame: rc(['#5a160e', '#8a2a18', '#b84422', '#d8642c', '#f08e48']),
    saddle: rc(['#1c120c', '#36241a', '#54382a', '#74523a', '#946c4c']),
    metal: rc(['#121c36', '#26365a', '#44587c', '#7486a4', '#a8b6c8']),
    bell: rc(['#8a6414', '#b88a20', '#e0b030', '#f2cc4a', '#fae486']),
    wheel: rc(['#f2c230', '#f8eec4', '#9cc2e2', '#e6a436', '#d8e6d0'], -0.6),
    tire: rc(['#050c18', '#0c1830', '#142844', '#2a4a78', '#5a7cac']),
    cyp: rc(['#03090a', '#06130f', '#0b2018', '#12301f', '#1d442e', '#30603c', '#122646', '#4a4222'], -0.4),
    smell: rc(['#7a9a30', '#a8c43c', '#d0da5a', '#e8ec9c']),
    shadow: rc(['#0e1a3c', '#16264c', '#1e3058']),
  };

  // ------------------------------------------------------- flow field -----
  function flowAng(x, y) {
    const a0 = 0.32 * Math.sin(x * 0.0043 + y * 0.012) + 0.17 * Math.sin(x * 0.011 - y * 0.018 + 2) + 0.1 * Math.sin(x * 0.027 + y * 0.04);
    let sx = Math.cos(2 * a0), sy = Math.sin(2 * a0);
    const add = (a, w) => { sx += Math.cos(2 * a) * w; sy += Math.sin(2 * a) * w; };
    for (const v of VORT) {
      const dx = x - v.x, dy = y - v.y, d = Math.hypot(dx, dy);
      const w = d < v.R ? 5 : 5 * Math.exp(-Math.pow((d - v.R) / (0.6 * v.R), 2));
      if (w > 0.01) add(Math.atan2(dy, dx) + Math.PI / 2 + 0.25, w);
    }
    for (const s of STARS.concat([{ x: MOON.x, y: MOON.y, r: MOON.R * 0.8 }])) {
      const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy);
      if (d < s.r * 2.6) add(Math.atan2(dy, dx) + Math.PI / 2, 3 * Math.exp(-Math.pow(d / (1.7 * s.r), 2)));
    }
    return Math.atan2(sy, sx) / 2;
  }
  function skyCol(x, y, r) {
    const k = M.clamp(y / 650);
    let c = pick(P.sky, k + (r() - 0.5) * 0.08);
    const band = Math.pow(Math.max(0, Math.sin(x * 0.0061 + y * 0.021 + 1.6 * Math.sin(x * 0.0019 + 0.5))), 5);
    const q = r();
    if (q < 0.16) c = mix(c, P.sky[0], 0.5);
    else if (q < 0.26 + band * 0.42) c = mix(c, any(P.pale, r), 0.42 + band * 0.35);
    return jit(c, 24, r);
  }

  // ------------------------------------------------------- sky layers -----
  function paintSkyBG(c) {
    const g = c.createLinearGradient(0, 0, 0, SKY_H);
    g.addColorStop(0, '#0b1a46'); g.addColorStop(0.3, '#173884'); g.addColorStop(0.58, '#2958a4');
    g.addColorStop(0.74, '#6c96c2'); g.addColorStop(0.83, '#a6c4c6'); g.addColorStop(1, '#7ca0be');
    c.fillStyle = g; c.fillRect(0, 0, W, SKY_H);
    const r = PEL.rng(901), pts = [];
    for (let gy = -6; gy < SKY_H; gy += 8.6) for (let gx = -6; gx < W + 6; gx += 10.5) {
      const x = gx + (r() - 0.5) * 11, y = gy + (r() - 0.5) * 8;
      let inside = false;
      for (const v of VORT) if (Math.hypot(x - v.x, y - v.y) < v.R * 0.78) inside = true;
      if (!inside) pts.push([x, y]);
    }
    shuffle(pts, r);
    for (const [x, y] of pts) dash(c, x, y, flowAng(x, y) + (r() - 0.5) * 0.24, 14 + r() * 15, 5 + r() * 3, skyCol(x, y, r), (r() - 0.5) * 0.22);
  }
  // sparse pale currents that drift with the cosmos (horizontally tileable)
  function paintCurrent(c) {
    const r = PEL.rng(77);
    const bands = [
      { y: 462, A: 18, k: 2, ph: 4.0, rows: 4 }, { y: 548, A: 10, k: 5, ph: 2.0, rows: 2 },
    ];
    for (const b of bands) for (let row = 0; row < b.rows; row++) for (let x = 0; x < W; x += 15 + r() * 7) {
      const ph = (TAU * b.k * x) / W + b.ph;
      const y = b.y + b.A * Math.sin(ph) + row * 9 + (r() - 0.5) * 6 - CUR_Y;
      const a = Math.atan(((b.A * TAU * b.k) / W) * Math.cos(ph)) + (r() - 0.5) * 0.2;
      const len = 16 + r() * 13, w = 4.5 + r() * 2, col = jit(any(P.pale, r), 20, r), skip = r() < 0.28;
      if (skip) continue;
      for (const ox of [0, -W, W]) if (x + ox > -40 && x + ox < W + 40) dash(c, x + ox, y, a, len, w, col, 0.05);
    }
  }
  function buildVortex(v) {
    v.rings = RINGF.map((f, i) => cmk(Math.ceil(2 * (f * v.R + (i ? 22 : 34))), Math.ceil(2 * (f * v.R + (i ? 22 : 34)))));
    v.rm = RINGF.map((f, i) => (f + (RINGF[i + 1] || 0)) / 2);
    const c0 = v.rings[0].getContext('2d'), S = v.rings[0].width, o = S / 2;
    const g = c0.createRadialGradient(o, o, 0, o, o, v.R * 1.06);
    g.addColorStop(0, 'rgba(84,124,190,1)'); g.addColorStop(0.7, 'rgba(42,82,160,0.96)'); g.addColorStop(1, 'rgba(30,62,140,0)');
    c0.fillStyle = g; c0.fillRect(0, 0, S, S);
    const r = PEL.rng(v.seed), list = [];
    for (let rr = 3; rr < v.R * 1.08; rr += 7) {
      const n = Math.max(3, Math.round((TAU * rr) / 12.5)), off = r() * TAU;
      for (let k = 0; k < n; k++) {
        const th = off + ((k + (r() - 0.5) * 0.6) / n) * TAU, rad = rr + (r() - 0.5) * 6;
        if (rad > v.R * 0.9 && r() < (rad - v.R * 0.9) / (v.R * 0.18)) continue;
        list.push([rad, th, r(), r(), r()]);
      }
    }
    shuffle(list, r);
    for (const [rad, th, q, q2, q3] of list) {
      let ri = 0;
      for (let i = 0; i < RINGF.length; i++) if (rad <= RINGF[i] * v.R) ri = i;
      const c = v.rings[ri].getContext('2d'), oc = v.rings[ri].width / 2;
      const f = rad / v.R, x = oc + Math.cos(th) * rad, y = oc + Math.sin(th) * rad;
      const a = th + Math.PI / 2 + 0.2 + 0.28 * (1 - f) + (q - 0.5) * 0.2;
      const arm = 0.5 + 0.5 * Math.cos(2 * (th - v.twist * (1 - f)));
      const k = arm * 0.85 + (q2 - 0.5) * 0.45;
      let col;
      if (f < 0.13) col = pick(P.core, q3);
      else if (k > 0.6) col = pick(P.vBright, q3);
      else if (k > 0.36) col = mix(pick(P.vDark, q3), pick(P.vBright, q), 0.45);
      else col = pick(P.vDark, q3);
      const len = 9 + 16 * Math.min(1, f * 1.5) * (0.7 + q * 0.6);
      dash(c, x, y, a, len, 4.6 + 2.6 * Math.min(1, f * 1.3), jit(col, 18, r), 0.1 + 0.1 * (1 - f));
    }
  }
  function ringDashes(x, r, o, R, rings) {
    for (const [f, cols, w] of rings) {
      const rr = R * f, n = Math.max(6, Math.round((TAU * rr) / 11)), off = r() * TAU;
      for (let k = 0; k < n; k++) {
        const th = off + ((k + (r() - 0.5) * 0.5) / n) * TAU, rad = rr + (r() - 0.5) * 4;
        dash(x, o + Math.cos(th) * rad, o + Math.sin(th) * rad, th + Math.PI / 2 + (r() - 0.5) * 0.25, 8 + rr * 0.15, w * Math.pow(R / 46, 0.3), jit(hex(cols[(r() * cols.length) | 0]), 18, r), 0.1);
      }
    }
  }
  function makeStar(R, seed) {
    const S = Math.ceil(R * 2.8), o = S / 2, c = cmk(S, S), x = c.getContext('2d'), r = PEL.rng(seed);
    const g = x.createRadialGradient(o, o, 0, o, o, R * 1.32);
    g.addColorStop(0, 'rgba(255,246,190,0.95)'); g.addColorStop(0.35, 'rgba(240,230,160,0.5)');
    g.addColorStop(0.8, 'rgba(170,200,190,0.2)'); g.addColorStop(1, 'rgba(120,160,200,0)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    ringDashes(x, r, o, R, [
      [1.14, ['#2c5aa6', '#3a6cb6', '#22489a'], 5.5], [0.96, ['#a8c8dc', '#c6dcd0', '#dfe6c8'], 5],
      [0.78, ['#e8dc8a', '#f2e6a6', '#d6dca0'], 5], [0.6, ['#f4cc40', '#f6d860', '#efc23a'], 5.5],
      [0.43, ['#fbf2c4', '#fffbe8', '#f8eaa8'], 5],
    ]);
    x.beginPath(); x.arc(o, o, R * 0.25, 0, TAU); x.fillStyle = '#fffbea'; x.fill();
    for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + r(); dash(x, o + Math.cos(a) * R * 0.12, o + Math.sin(a) * R * 0.12, a + 1.4, R * 0.2, 4, [255, 250, 225], 0.1, 0.4); }
    return c;
  }
  function makeMoonHalo() {
    const R = MOON.R, S = Math.ceil(R * 2.5), o = S / 2, c = cmk(S, S), x = c.getContext('2d'), r = PEL.rng(66);
    const g = x.createRadialGradient(o, o, 0, o, o, R * 1.12);
    g.addColorStop(0, 'rgba(255,214,96,0.95)'); g.addColorStop(0.45, 'rgba(244,190,70,0.6)');
    g.addColorStop(0.8, 'rgba(200,200,150,0.22)'); g.addColorStop(1, 'rgba(120,150,190,0)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    ringDashes(x, r, o, R, [
      [1.06, ['#2e5ca6', '#3c6eb4', '#4a7cb4'], 6], [0.92, ['#9cc0d8', '#bcd4cc', '#d8e2bc'], 6],
      [0.78, ['#f0b440', '#f4c450', '#e8a432'], 6], [0.64, ['#f2c848', '#f6d462', '#eebc3a'], 6],

    ]);
    return c;
  }
  function makeMoonDisc() {
    const R = MOON.r, S = Math.ceil(R * 2 + 16), o = S / 2, c = cmk(S, S), x = c.getContext('2d'), r = PEL.rng(67);
    x.beginPath(); x.arc(o, o, R, 0, TAU); x.fillStyle = '#8a5218'; x.fill();
    for (let i = 0; i < 70; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * R * 0.9, px = o + Math.cos(a) * d, py = o + Math.sin(a) * d;
      const inC = Math.hypot(px - o + R * 0.42, py - o + R * 0.2) > R * 0.8;
      dash(x, px, py, a + Math.PI / 2, 9 + r() * 6, 4.5, inC ? jit(hex(['#fff0a0', '#fffbe0', '#fff6c8', '#fde67a'][(r() * 4) | 0]), 14, r) : jit(hex(['#7e4a18', '#9a5e22', '#6e4420'][(r() * 3) | 0]), 14, r), 0.1);
    }
    for (let i = 0; i < 110; i++) {
      const a = -1.7 + r() * 3.6, d = R * (0.5 + r() * 0.46), px = o + Math.cos(a) * d, py = o + Math.sin(a) * d;
      if (Math.hypot(px - o + R * 0.42, py - o + R * 0.2) < R * 0.8) continue;
      dash(x, px, py, a + Math.PI / 2, 10 + r() * 6, 4.5, jit(hex(['#fde67a', '#fff6c0', '#f8dc58'][(r() * 3) | 0]), 12, r), 0.12);
    }
    x.beginPath(); x.arc(o, o, R, 0, TAU); x.strokeStyle = '#7a4814'; x.lineWidth = 2.4; x.stroke();
    return c;
  }

  // pack many sprites into one canvas (keeps the canvas count tiny)
  let ATLAS = null;
  function packAtlas(sprites) {
    const AW = 2048, gap = 3;
    const order = sprites.map((c, i) => i).sort((a, b) => sprites[b].height - sprites[a].height);
    const rect = [];
    let x = 0, y = 0, rowH = 0;
    for (const i of order) {
      const c = sprites[i];
      if (x + c.width > AW) { x = 0; y += rowH + gap; rowH = 0; }
      rect[i] = { x, y, w: c.width, h: c.height };
      x += c.width + gap; rowH = Math.max(rowH, c.height);
    }
    ATLAS = cmk(AW, y + rowH);
    const ax = ATLAS.getContext('2d');
    sprites.forEach((c, i) => { ax.drawImage(c, rect[i].x, rect[i].y); c.width = 0; c.height = 0; });
    return rect;
  }
  function drawSpr(ctx, r) { ctx.drawImage(ATLAS, r.x, r.y, r.w, r.h, -r.w / 2, -r.h / 2, r.w, r.h); }

  // ------------------------------------------------------ land layers -----
  const ridges = [
    { f: (x) => 548 + 26 * Math.sin(x * 0.0048 + 0.4) + 13 * Math.sin(x * 0.012 + 1.1) + 5 * Math.sin(x * 0.031), rp: 'hf', depth: 70, hi: '#c8dcec' },
    { f: (x) => 602 + 30 * Math.sin(x * 0.0037 + 2.2) + 12 * Math.sin(x * 0.015) + 4 * Math.sin(x * 0.04 + 1), rp: 'hm', depth: 80, hi: '#a6c4e4' },
    { f: (x) => 672 + 18 * Math.sin(x * 0.0052 + 4) + 9 * Math.sin(x * 0.019 + 2), rp: 'hn', depth: 150, hi: '#5e86a8' },
  ];
  function paintHills(c) {
    const r = PEL.rng(303);
    for (const rd of ridges) {
      const rp = P[rd.rp];
      c.beginPath(); c.moveTo(0, HILL_H);
      for (let x = 0; x <= HW; x += 8) c.lineTo(x, rd.f(x) - HILL_Y);
      c.lineTo(HW, HILL_H); c.closePath(); c.fillStyle = css(rp[1]); c.fill();
      const list = [];
      for (let d = 4; d < rd.depth; d += 7.5) for (let x = -10; x < HW + 10; x += 11) list.push([x + (r() - 0.5) * 9, d + (r() - 0.5) * 5]);
      shuffle(list, r);
      for (const [x, d] of list) {
        const y = rd.f(x) - HILL_Y + d, sl = (rd.f(x + 4) - rd.f(x - 4)) / 8;
        const k = d < 16 ? 0.85 + r() * 0.15 : M.clamp(0.75 - d / rd.depth + (r() - 0.5) * 0.5);
        dash(c, x, y, Math.atan(sl) * (1 - d / (rd.depth * 1.6)) + (r() - 0.5) * 0.2, 15 + r() * 12, 5 + r() * 2.5, jit(pick(rp, k), 16, r), (r() - 0.5) * 0.15);
      }
      for (let x = -6; x < HW + 6; x += 9) {
        const y = rd.f(x) - HILL_Y + 7, sl = (rd.f(x + 4) - rd.f(x - 4)) / 8;
        dash(c, x, y, Math.atan(sl), 13, 3.4, jit(hex(rd.hi), 14, r), 0, 0.5);
      }
      for (let x = -6; x < HW + 6; x += 10) {
        const y = rd.f(x) - HILL_Y + 1, sl = (rd.f(x + 4) - rd.f(x - 4)) / 8;
        dash(c, x, y, Math.atan(sl) + (r() - 0.5) * 0.1, 15, 3.8, jit(hex(OUT), 10, r), 0, 0.4);
      }
    }
  }
  function house(c, r, x, base, w, h, roofH, shed) {
    const wallC = jit(any(P.wall, r), 20, r), roofC = jit(any(P.roof, r), 18, r);
    const top = base - h;
    c.fillStyle = css(wallC); c.fillRect(x, top, w, h);
    for (let yy = top + 4; yy < base - 2; yy += 6) for (let xx = x + 4; xx < x + w - 3; xx += 11) dash(c, xx + r() * 3, yy, (r() - 0.5) * 0.3 + (r() < 0.3 ? 1.5 : 0), 9, 4.2, jit(wallC, 26, r), 0, 0.6);
    const roof = shed ? [[x - 4, top + 2], [x - 2, top - roofH], [x + w + 3, top - roofH * 0.45], [x + w + 4, top + 2]] : [[x - 5, top + 2], [x + w * 0.5, top - roofH], [x + w + 5, top + 2]];
    C.path(c, roof, true); c.fillStyle = css(roofC); c.fill();
    for (let k = 0; k < (w * roofH) / 40; k++) {
      const u = r(), v = r() * 0.85, px = shed ? x + u * w : x + w * 0.5 + (u - 0.5) * w * (1 - v), py = top - v * roofH * (shed ? 0.7 : 1) + 1;
      dash(c, px, py, (shed ? 0.25 : (u < 0.5 ? -0.6 : 0.6)) + (r() - 0.5) * 0.3, 9, 4, jit(roofC, 30, r), 0, 0.6);
    }
    c.lineJoin = 'round'; c.strokeStyle = OUT; c.lineWidth = 2.6;
    C.path(c, roof, true); c.stroke(); c.strokeRect(x, top, w, h);
    const nw = Math.max(1, Math.round(w / 26));
    for (let k = 0; k < nw; k++) {
      if (r() < 0.25) continue;
      const wx = x + ((k + 0.5) / nw) * w - 3.5 + (r() - 0.5) * 4, wy = top + h * (0.3 + r() * 0.25);
      c.fillStyle = 'rgba(250,210,90,0.28)'; c.beginPath(); c.arc(wx + 3.5, wy + 4, 9, 0, TAU); c.fill();
      c.fillStyle = css(any(P.win, r)); c.fillRect(wx, wy, 7, 8);
      c.strokeStyle = OUT; c.lineWidth = 1.4; c.strokeRect(wx, wy, 7, 8);
    }
  }
  function tree(c, r, cx, cy, rad) {
    const pts = [];
    for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, k = 0.8 + 0.3 * PEL.noise(i * 0.7, cx * 0.01); pts.push([cx + Math.cos(a) * rad * k, cy + Math.sin(a) * rad * k * 0.85]); }
    C.path(c, pts, true); c.fillStyle = css(P.tree[1]); c.fill();
    for (let k = 0; k < (rad * rad) / 22; k++) {
      const a = r() * TAU, d = Math.sqrt(r()) * rad * 0.85;
      dash(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.85, a + 1.6, 10 + r() * 6, 4.4, jit(pick(P.tree, 0.35 + 0.5 * (-Math.sin(a) * 0.5 + 0.5) * r()), 14, r), 0.2);
    }
    C.path(c, pts, true); c.strokeStyle = OUT; c.lineWidth = 2.4; c.stroke();
  }
  function paintVillage(c) {
    const r = PEL.rng(404), Y = (y) => y - VIL_Y;
    for (let x = 10; x < VW; x += 40 + r() * 60) tree(c, r, x, Y(728 + r() * 20), 18 + r() * 20);
    for (let x = 0; x < VW;) {
      const w = 28 + r() * 24;
      if (Math.abs(x - CHURCH_X) > 70) house(c, r, x, Y(752 + 6 * Math.sin(x * 0.01)), w, 22 + r() * 14, 10 + r() * 9, r() < 0.4);
      x += w + 4 + r() * 22;
    }
    // the church: nave, tower and the tall slender spire
    {
      const cx = CHURCH_X, base = Y(800);
      house(c, r, cx - 10, base, 74, 54, 26, false);
      const tw = 24, tx = cx - 40, ttop = base - 112;
      c.fillStyle = css(hex('#2a4c6e')); c.fillRect(tx, ttop, tw, 112);
      for (let yy = ttop + 4; yy < base; yy += 7) dash(c, tx + 6 + r() * 12, yy, 1.57 + (r() - 0.5) * 0.3, 9, 4.2, jit(hex('#3a6488'), 22, r), 0, 0.6);
      const sp = [[tx - 3, ttop + 2], [tx + tw / 2, Y(548)], [tx + tw + 3, ttop + 2]];
      C.path(c, sp, true); c.fillStyle = '#1a3a52'; c.fill();
      for (let k = 0; k < 26; k++) { const v = r(), py = ttop - v * (ttop - Y(548)); dash(c, tx + tw / 2 + (r() - 0.5) * tw * (1 - v) * 0.8, py, 1.5 + (r() - 0.5) * 0.2, 12, 3.6, jit(hex(r() < 0.5 ? '#2e5a6e' : '#466e7e'), 14, r), 0, 0.6); }
      c.strokeStyle = OUT; c.lineWidth = 2.8; C.path(c, sp, true); c.stroke(); c.strokeRect(tx, ttop, tw, 112);
      c.fillStyle = '#f2c24a'; c.fillRect(tx + 8, ttop + 30, 8, 12); c.strokeStyle = OUT; c.lineWidth = 1.4; c.strokeRect(tx + 8, ttop + 30, 8, 12);
    }
    for (let x = 0; x < VW;) {
      const w = 40 + r() * 38;
      if (Math.abs(x + w / 2 - CHURCH_X) > 90) {
        if (r() < 0.42) tree(c, r, x + w / 2, Y(776 + r() * 12), 20 + r() * 18);
        else house(c, r, x, Y(800 + 10 * Math.sin(x * 0.013) + r() * 8), w * 0.85, 26 + r() * 26, 12 + r() * 16, r() < 0.35);
      }
      x += w + 8 + r() * 46;
    }
  }
  function paintCottage(c) {
    const r = PEL.rng(808);
    const [wx, wy, ww, wh] = COT.win;
    // chimney
    c.fillStyle = '#6e4234'; c.fillRect(296, 4, 32, 60);
    for (let y = 10; y < 60; y += 7) dash(c, 304 + r() * 16, y, (r() - 0.5) * 0.4, 10, 4.2, jit(hex('#8a5a40'), 26, r), 0, 0.6);
    c.strokeStyle = OUT; c.lineWidth = 3; c.strokeRect(296, 4, 32, 60);
    // wall
    c.fillStyle = '#9cb0c6'; c.fillRect(34, 158, 372, 216);
    const WALLC = ramp(['#b4c6d4', '#8aa4c4', '#c8c6a8', '#9cb6b2', '#7e98bc', '#d4c896', '#a6b8cc']);
    for (let y = 164; y < 372; y += 7) for (let x = 40; x < 402; x += 12) dash(c, x + r() * 5, y + (r() - 0.5) * 3, 1.5 + (r() - 0.5) * 0.5, 11 + r() * 5, 5, jit(any(WALLC, r), 18, r), 0.05, 0.8);
    // warm light spilling on the wall
    const sg = c.createRadialGradient(wx + ww / 2, wy + wh / 2, 10, wx + ww / 2, wy + wh / 2, 150);
    sg.addColorStop(0, 'rgba(255,214,110,0.55)'); sg.addColorStop(1, 'rgba(255,200,90,0)');
    c.fillStyle = sg; c.fillRect(34, 158, 372, 216);
    // window recess: lamplit interior
    const ig = c.createRadialGradient(wx + ww * 0.45, wy + wh * 0.4, 6, wx + ww / 2, wy + wh / 2, ww * 0.75);
    ig.addColorStop(0, '#fff2b0'); ig.addColorStop(0.55, '#f6c95a'); ig.addColorStop(1, '#d8872c');
    c.fillStyle = ig; c.fillRect(wx, wy, ww, wh);
    for (let k = 0; k < 90; k++) {
      const px = wx + 6 + r() * (ww - 12), py = wy + 6 + r() * (wh - 12), d = Math.hypot(px - wx - ww / 2, py - wy - wh / 2) / (ww * 0.6);
      dash(c, px, py, Math.atan2(py - wy - wh / 2, px - wx - ww / 2) + 1.57, 9, 4, jit(pick(ramp(['#fff4c0', '#f8d670', '#f0b040', '#d88a2c']), d), 16, r), 0.15, 0.6);
    }
    // table top seen through the window
    c.fillStyle = '#8a4a24'; c.fillRect(wx, wy + wh - 18, ww, 18);
    for (let x = wx + 4; x < wx + ww; x += 10) dash(c, x, wy + wh - 10, (r() - 0.5) * 0.1, 11, 4.5, jit(hex('#a8602c'), 24, r), 0, 0.6);
    // door
    c.fillStyle = '#1a3a5a'; c.fillRect(300, 244, 54, 130);
    for (let y = 250; y < 370; y += 7) dash(c, 312 + r() * 30, y, 1.57 + (r() - 0.5) * 0.2, 12, 4.6, jit(hex('#24506e'), 24, r), 0, 0.6);
    c.strokeStyle = OUT; c.lineWidth = 3.4; c.strokeRect(300, 244, 54, 130);
    // thatched roof
    const roof = [[4, 174], [40, 80], [98, 34], [330, 24], [392, 58], [436, 170], [400, 178], [40, 180]];
    C.path(c, roof, true); c.fillStyle = '#8c844a'; c.fill();
    const ROOFC = ramp(['#a8904a', '#c6aa58', '#7a8040', '#5a6a3a', '#d8c070', '#4a5a5a', '#2e4c5c']);
    for (let k = 0; k < 620; k++) {
      const x = 14 + r() * 412, y = 34 + r() * 140;
      if (!G.pointInPoly(x, y, roof)) continue;
      const a = Math.PI / 2 + ((x - 220) / 220) * 0.7 + (r() - 0.5) * 0.3;
      dash(c, x, y, a, 13 + r() * 9, 5, jit(pick(ROOFC, M.clamp(r() * 0.8 + (y - 34) / 400)), 18, r), 0.1);
    }
    for (let x = 12; x < 432; x += 9) dash(c, x, 174 + (r() - 0.5) * 3, (r() - 0.5) * 0.2, 13, 4.5, jit(hex('#2a3a3a'), 14, r), 0, 0.5);
    c.strokeStyle = OUT; c.lineWidth = 3.4; c.lineJoin = 'round'; C.path(c, roof, true); c.stroke();
    c.strokeRect(34, 178, 372, 196);
    // bushes at the wall
    for (const [bx, br] of [[20, 34], [80, 26], [404, 30]]) tree(c, r, bx, 360, br);
  }
  function paintRoad(c) {
    const r = PEL.rng(555), list = [];
    c.fillStyle = '#12302a'; c.fillRect(0, 84, W, ROAD_H - 84);
    const g = c.createLinearGradient(0, 6, 0, 86);
    g.addColorStop(0, '#a89a62'); g.addColorStop(0.5, '#c6aa60'); g.addColorStop(1, '#ae9456');
    c.fillStyle = g; c.fillRect(0, 6, W, 80);
    for (let y = 92; y < ROAD_H + 6; y += 8.5) for (let x = 0; x < W; x += 10.5) {
      const k = M.clamp(0.75 - (y - 92) / 240 + (r() - 0.5) * 0.55);
      const wheat = Math.sin(x * 0.006 + y * 0.02) > 0.55 && y < 200;
      list.push([x + (r() - 0.5) * 9, y + (r() - 0.5) * 6, -1.15 + (r() - 0.5) * 0.7 + 0.25 * Math.sin(x * 0.01 + y * 0.03), 14 + r() * 12, 5 + r() * 2.5, r() < 0.07 ? hex('#1e3c86') : jit(pick(P.field, wheat ? 0.7 + r() * 0.3 : k), 18, r), 0.15]);
    }
    for (let y = 12; y < 84; y += 6.4) for (let x = 0; x < W; x += 13) {
      const rut = Math.min(Math.abs(y - 32), Math.abs(y - 62)) < 4;
      const col = rut ? jit(hex(r() < 0.5 ? '#6a7a78' : '#5a6880'), 16, r) : jit(any(P.road, r), 22, r);
      list.push([x + (r() - 0.5) * 10, y + (r() - 0.5) * 3, (r() - 0.5) * 0.12 + 0.05 * Math.sin(x * 0.01), 18 + r() * 16, 5 + r() * 2.5, col, (r() - 0.5) * 0.1]);
    }
    for (const yy of [8, 86]) for (let x = 0; x < W; x += 8) list.push([x, yy + (r() - 0.5) * 4, (yy < 40 ? -0.2 : -0.9) + (r() - 0.5) * 0.5, 12 + r() * 6, 4.5, jit(hex(r() < 0.5 ? '#1a3040' : '#24404a'), 16, r), 0.1]);
    for (let k = 0; k < 70; k++) list.push([r() * W, 110 + r() * 160, r() * TAU, 6, 4.5, hex(r() < 0.6 ? '#e8ecdc' : '#9cc0e8'), 0]);
    for (const [x, y, a, len, w, col, bend] of list) for (const ox of [0, -W, W]) if (x + ox > -40 && x + ox < W + 40) dash(c, x + ox, y, a, len, w, col, bend);
  }
  function makeWeave() {
    const tile = cmk(256, 256), tx = tile.getContext('2d'), img = tx.createImageData(256, 256), d = img.data;
    for (let y = 0; y < 256; y++) for (let X = 0; X < 256; X++) {
      const i = (y * 256 + X) * 4, wv = ((X >> 1) + (y >> 1)) & 1 ? 1 : -1;
      const v = wv * 0.55 + 0.45 * (PEL.hash(X, y, 9) - 0.5) * 2, lv = v > 0 ? 255 : 0;
      d[i] = lv; d[i + 1] = lv; d[i + 2] = v > 0 ? 230 : 20; d[i + 3] = Math.abs(v) * 16;
    }
    tx.putImageData(img, 0, 0);
    return tile;
  }
  // canvas weave baked into a static layer (keeps its alpha)
  function texture(cv) {
    const x = cv.getContext('2d');
    x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = x.createPattern(WEAVE, 'repeat');
    x.fillRect(0, 0, cv.width, cv.height); x.restore();
  }
  function vignette(x, y0, h, side) {
    const g = x.createRadialGradient(W / 2, 540 - y0, 430, W / 2, 540 - y0, 1140);
    g.addColorStop(0, 'rgba(4,8,26,0)'); g.addColorStop(1, 'rgba(4,8,26,0.55)');
    x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, W, h); x.restore();
    void side;
  }

  // ---------------------------------------------------------- cypress -----
  function cypHalf(u, side) {
    let w;
    if (u < 0.1) w = M.lerp(0.55, 0.9, u / 0.1);
    else if (u < 0.28) w = M.lerp(0.9, 1, (u - 0.1) / 0.18);
    else w = Math.pow(Math.max(0, 1 - (u - 0.28) / 0.72), 0.9);
    return CYP.HW * w * (1 + 0.2 * Math.sin(u * 27 + side * 1.9) * Math.min(1, u * 4) + 0.08 * Math.sin(u * 71 + side));
  }
  let CYP_TPL = null;
  function buildCypress() {
    const r = PEL.rng(4242), list = [];
    let n = 0;
    while (list.length < 600 && n++ < 30000) {
      const u = r() * 0.985;
      if (r() > (cypHalf(u, 1) / CYP.HW) * 1.05) continue;
      const v = (r() * 2 - 1) * 0.94, du = 0.034 + r() * 0.05, curl = (r() - 0.5) * 0.9;
      const q = r();
      let tone = M.clamp(Math.floor((0.3 + 0.32 * v + (r() - 0.5) * 0.5 + 0.1 * u) * 6), 0, 5);
      if (q < 0.06) tone = 6; else if (q < 0.085) tone = 7;
      list.push({ u, v, du, v1: v + curl, v2: v * 0.8 + curl * 0.4, tone, g: r() < 0.5 ? 0 : 1 });
    }
    const edge = [];
    for (const s of [-1, 1]) for (let u = 0; u < 0.975; u += 0.021) edge.push({ u, v: s * 0.98, du: 0.03, v1: s, v2: s * 0.95, tone: 0, g: 0 });
    CYP_TPL = { list, edge };
  }
  function cypState(t, fishPt) {
    const bend = E.inOutCubic(M.inv(2.75, 3.25, t)) * (1 - E.outCubic(M.inv(3.6, 3.82, t)));
    const tr = t - 3.6;
    let sway = 0.022 * Math.sin(t * 1.15) + 0.01 * Math.sin(t * 2.6 + 1), shud = 0, bristle = 1;
    if (tr > 0) {
      const k = Math.sin(Math.min(1, tr / 0.2) * Math.PI / 2), tt = Math.max(0, tr - 0.2);
      sway += 0.36 * k * Math.exp(-2.3 * tt) * Math.cos(tt * 5.5);
      shud = 0.075 * Math.sin(tr * TAU * 10) * Math.exp(-3 * tr) * Math.min(1, tr / 0.05);
      bristle = 1 + 0.16 * Math.exp(-2.2 * tr);
    }
    const sn = t > 3.25 && t < 3.59 ? Math.pow(Math.sin(((t - 3.25) / 0.17) * Math.PI), 2) : 0;
    const target = [fishPt[0] + 24 - 10 * sn, fishPt[1] - 30 + 8 * sn];
    const pin = M.smooth(2.95, 3.25, t) * (1 - M.smooth(3.58, 3.7, t));
    return { phi: 3.25 * bend, sway, shud, bristle, target, pin, sniff: sn };
  }
  function cypSpine(t, st, by) {
    const N = 48, xs = new Float32Array(N), ys = new Float32Array(N), as = new Float32Array(N);
    let x = by != null ? 0 : cypX(t), y = by != null ? 0 : CYP.baseY;
    const ds = CYP.L / (N - 1);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), a = -Math.PI / 2 - st.phi * M.smooth(0.4, 1.0, u) + st.sway * u * u + st.shud * u;
      xs[i] = x; ys[i] = y;
      x += Math.cos(a) * ds; y += Math.sin(a) * ds;
    }
    if (st.pin > 0) {
      const dx = (st.target[0] - xs[N - 1]) * st.pin, dy = (st.target[1] - ys[N - 1]) * st.pin;
      for (let i = 0; i < N; i++) { const k = M.smooth(0.35, 1, i / (N - 1)); xs[i] += dx * k; ys[i] += dy * k; }
    }
    for (let i = 0; i < N; i++) {
      const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1);
      as[i] = Math.atan2(ys[b] - ys[a], xs[b] - xs[a]);
    }
    for (let i = 1; i < N; i++) { while (as[i] - as[i - 1] > Math.PI) as[i] -= TAU; while (as[i] - as[i - 1] < -Math.PI) as[i] += TAU; }
    return { xs, ys, as, n: N, br: st.bristle };
  }
  function cypMap(sp, u, v) {
    const f = M.clamp(u) * (sp.n - 1), i = Math.min(sp.n - 2, f | 0), k = f - i;
    const x = sp.xs[i] + (sp.xs[i + 1] - sp.xs[i]) * k, y = sp.ys[i] + (sp.ys[i + 1] - sp.ys[i]) * k;
    const a = sp.as[i] + (sp.as[i + 1] - sp.as[i]) * k, hw = cypHalf(u, v > 0 ? 1 : -1) * sp.br * v;
    return [x - Math.sin(a) * hw, y + Math.cos(a) * hw];
  }
  let CYP_SPR = null;
  const CYP_SX = 150, CYP_SY = 30; // sprite origin = cypress base
  function buildCypressSprite() {
    CYP_SPR = cmk(300, CYP.L + 60);
    const c = CYP_SPR.getContext('2d');
    c.translate(CYP_SX, CYP.L + CYP_SY);
    paintCypressStrokes(c, { phi: 0, sway: 0, shud: 0, bristle: 1, pin: 0 }, 0, -CYP.baseY);
  }
  function paintCypress(ctx, t, fishPt) {
    const st = cypState(t, fishPt);
    if (t < 2.74 || t > 5.6) {
      // upright: the cached painting, gently sheared by the night breeze
      const k = st.sway * 0.42;
      ctx.save();
      ctx.transform(1, 0, -k, 1, cypX(t), CYP.baseY);
      ctx.drawImage(CYP_SPR, -CYP_SX, -CYP.L - CYP_SY);
      ctx.restore();
      return st;
    }
    return paintCypressStrokes(ctx, st, t);
  }
  function paintCypressStrokes(ctx, st, t, by) {
    const sp = cypSpine(t, st, by);
    const L = [], R = [];
    for (let i = 0; i <= 40; i++) { const u = i / 40; L.push(cypMap(sp, u, -1)); R.push(cypMap(sp, u, 1)); }
    C.path(ctx, L.concat(R.reverse()), true);
    ctx.fillStyle = '#071510'; ctx.fill();
    ctx.strokeStyle = '#03080a'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.stroke();
    const items = [];
    for (const s of CYP_TPL.list) {
      const a = cypMap(sp, s.u, s.v), c = cypMap(sp, s.u + s.du / 2, s.v1), b = cypMap(sp, s.u + s.du, s.v2);
      const it = mk(a[0], a[1], b[0], b[1], 0, s.tone, s.g);
      it[2] = c[0]; it[3] = c[1];
      items.push(it);
    }
    batch(ctx, items, RAMPS.cyp, 7.6, 2, false, false, 3);
    const e = [];
    for (const s of CYP_TPL.edge) {
      const a = cypMap(sp, s.u, s.v), c = cypMap(sp, s.u + s.du / 2, s.v1), b = cypMap(sp, s.u + s.du, s.v2);
      const it = mk(a[0], a[1], b[0], b[1], 0, 0, 0); it[2] = c[0]; it[3] = c[1]; e.push(it);
    }
    batch(ctx, e, RAMPS.shadow, 4.6, 1, true);
    return st;
  }

  // ------------------------------------------------------- the pelican ----
  const CFG = {
    thighFar: { r: 'plumeFar', type: 'ring', len: 12, w: 5 },
    legFar: { r: 'legFar', type: 'auto', len: 10, w: 4 },
    footFar: { r: 'legFar', type: 'ring', len: 8, w: 3.5 },
    neck: { r: 'plume', type: 'tube', len: 18, w: 6, groups: 2 },
    tail: { r: 'plume', type: 'ring', len: 14, w: 5.5 },
    body: { r: 'plume', type: 'ring', len: 22, w: 6.4, role: 'body' },
    leg: { r: 'leg', type: 'auto', len: 11, w: 4.5 },
    thigh: { r: 'plume', type: 'ring', len: 13, w: 5 },
    foot: { r: 'leg', type: 'ring', len: 9, w: 3.5 },
    wing0: { r: 'wing', type: 'ring', len: 20, w: 6, groups: 2 },
    wing1: { r: 'wing', type: 'tube', len: 16, w: 5.5 },
    wingtip0: { r: 'black', type: 'ring', len: 14, w: 5 },
    wingtip: { r: 'black', type: 'tube', len: 10, w: 4 },
    crest: { r: 'plume', type: 'ring', len: 9, w: 4 },
    head: { r: 'plume', type: 'ring', len: 12, w: 5, groups: 2 },
    pouch: { r: 'pouch', type: 'split', split: 21, len: 16, w: 5, groups: 2 },
    beak: { r: 'beak', type: 'split', split: 20, len: 16, w: 5, groups: 2 },
    beakTip: { r: 'beakTip', type: 'ring', len: 7, w: 3.5 },
    fish0: { r: 'fish', type: 'ring', len: 8, w: 4 },
    fish1: { r: 'fish', type: 'split', split: 18, len: 13, w: 4.5 },
    saddle: { r: 'saddle', type: 'ring', len: 12, w: 4.5 },
    pedal: { r: 'metal', type: 'ring', len: 8, w: 3.5 },
    pedalFar: { r: 'metal', type: 'ring', len: 8, w: 3.5 },
    bell: { r: 'bell', type: 'ring', len: 6, w: 3.5 },
  };
  const LINE_R = { frame: 'frame', bar: 'metal', saddle: 'metal', crank: 'metal', crankFar: 'metal', chainring: 'metal', chain: 'metal', rack: 'metal' };
  const cfgFor = (role, occ) => CFG[role + occ] || CFG[role] || { r: 'metal', type: 'ring', len: 8, w: 3.5 };
  function groupOf(role, occ) {
    if (role === 'neck' || role === 'tail' || role === 'body') return 'mid';
    if (role === 'crest' || role === 'head') return 'headU';
    if (role === 'frame' || role === 'bar') return 'frame';
    if (role === 'leg' || role === 'legFar') return role;
    if ((role === 'wing' && occ === 1) || (role === 'wingtip' && occ >= 1)) return 'arm';
    return null;
  }
  const NO_OUTLINE = new Set(['bodyShade', 'spoke', 'rim', 'tire', 'hub', 'glint', 'pupil', 'eyeWhite', 'lid', 'eyeLine', 'featherLine', 'beakLine', 'pouchLine', 'chain', 'chainring']);
  function idxPt(P, f) {
    const i = Math.min(P.length - 2, Math.max(0, Math.floor(f))), k = f - i;
    return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k];
  }
  function makeMap(P, type, split) {
    if (type === 'ring') {
      let cx = 0, cy = 0;
      for (const p of P) { cx += p[0]; cy += p[1]; }
      cx /= P.length; cy /= P.length;
      const n = P.length;
      return (a, b) => { const q = idxPt(P, (((a % 1) + 1) % 1) * (n - 1)); return [cx + (q[0] - cx) * (1 - b), cy + (q[1] - cy) * (1 - b)]; };
    }
    let A, B;
    if (type === 'tube') { const h = P.length >> 1; A = P.slice(0, h); B = P.slice(h).reverse(); }
    else { A = P.slice(0, split + 1); B = P.slice(split).reverse(); }
    return (a, b) => { const u = M.clamp(a), p = idxPt(A, u * (A.length - 1)), q = idxPt(B, u * (B.length - 1)); return [p[0] + (q[0] - p[0]) * b, p[1] + (q[1] - p[1]) * b]; };
  }
  const typeOf = (cfg, pts) => (cfg.type === 'auto' ? (pts.length === 4 ? 'tube' : 'ring') : cfg.type);
  function polyArea(P) { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); }
  function makeTpl(pts, cfg, seed) {
    const type = typeOf(cfg, pts), mp = makeMap(pts, type, cfg.split), r = PEL.rng(seed), out = [];
    const sp = cfg.w * 1.05, len = cfg.len;
    const it = (a, b) => ({ a, b, j: (r() - 0.5) * 0.4, tj: r() - 0.5, lk: 0.8 + r() * 0.4, g: r() < 0.5 ? 0 : 1 });
    if (type === 'ring') {
      const area = polyArea(pts), per = G.length(pts), nr = Math.max(1, Math.round(Math.sqrt(area / Math.PI) / sp));
      for (let j = 0; j < nr; j++) {
        const d = ((j + 0.5) / nr) * 0.94, n = Math.max(1, Math.round((per * (1 - d)) / (len * 0.72))), off = r();
        for (let k = 0; k < n; k++) out.push(it((k + off + (r() - 0.5) * 0.35) / n, d + ((r() - 0.5) * 0.5) / nr));
      }
    } else {
      let Lt = 0, Wt = 0;
      const N = 12;
      for (let k = 0; k < N; k++) {
        const a0 = mp(k / N, 0.5), a1 = mp((k + 1) / N, 0.5), e0 = mp((k + 0.5) / N, 0), e1 = mp((k + 0.5) / N, 1);
        Lt += Math.hypot(a1[0] - a0[0], a1[1] - a0[1]); Wt += Math.hypot(e1[0] - e0[0], e1[1] - e0[1]) / N;
      }
      const nv = Math.max(1, Math.round(Wt / sp)), nu = Math.max(1, Math.round(Lt / (len * 0.72)));
      for (let j = 0; j < nv; j++) for (let k = 0; k < nu; k++) out.push(it((k + 0.5 + (j % 2) * 0.4 + (r() - 0.5) * 0.3) / nu, (j + 0.5 + (r() - 0.5) * 0.4) / nv));
    }
    return out;
  }
  let TPL = {};
  function buildPelicanTemplates() {
    const { parts } = PEL.pelican.parts({ bike: 'safety', fish: 'stale', crank: 0 });
    const occ = {};
    parts.forEach((p, i) => {
      const k = (occ[p.role] = occ[p.role] == null ? 0 : occ[p.role] + 1);
      if (!p.fill || NO_OUTLINE.has(p.role)) return;
      TPL[p.role + '#' + k] = makeTpl(p.pts, cfgFor(p.role, k), 1000 + i * 7);
    });
  }
  function paintFill(ctx, p, cfg, tpl) {
    const R = RAMPS[cfg.r], pts = p.pts;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const q of pts) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rad = Math.max(8, Math.hypot(x1 - x0, y1 - y0) / 2);
    C.path(ctx, pts, true); ctx.fillStyle = R.base[1]; ctx.fill();
    if (!tpl) return;
    const type = typeOf(cfg, pts), mp = makeMap(pts, type, cfg.split), eps = type === 'ring' ? 0.005 : 0.03;
    const items = [], nT = R.base.length;
    for (const s of tpl) {
      const q = mp(s.a, s.b), q1 = mp(type === 'ring' ? s.a - eps : Math.max(0, s.a - eps), s.b), q2 = mp(type === 'ring' ? s.a + eps : Math.min(1, s.a + eps), s.b);
      let dx = q2[0] - q1[0], dy = q2[1] - q1[1];
      const L = Math.hypot(dx, dy);
      if (L < 1e-6) { dx = 1; dy = 0; } else { dx /= L; dy /= L; }
      const ca = Math.cos(s.j), sa = Math.sin(s.j), ux = dx * ca - dy * sa, uy = dx * sa + dy * ca;
      const len = cfg.len * s.lk;
      const lum = 0.5 + (0.55 * ((q[0] - cx) * LX + (q[1] - cy) * LY)) / rad + s.tj * 0.3;
      items.push(mk(q[0] - (ux * len) / 2, q[1] - (uy * len) / 2, q[0] + (ux * len) / 2, q[1] + (uy * len) / 2, 0.06 * s.tj, M.clamp(Math.floor(lum * nT), 0, nT - 1), s.g));
    }
    batch(ctx, items, R, cfg.w, cfg.role === 'body' ? 2 : 1, false, true);
  }
  function paintLine(ctx, p, R, key) {
    let pts = p.pts;
    if (p.closed) pts = pts.concat([pts[0]]);
    const w = p.w;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    C.path(ctx, pts, false); ctx.strokeStyle = R.base[1]; ctx.lineWidth = w; ctx.stroke();
    if (w < 3.5) return;
    const rs = G.resample(pts, 6), items = [];
    for (let i = 0; i < rs.length - 1; i += 2) {
      const a = rs[i], b = rs[Math.min(rs.length - 1, i + 2)];
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      if (L < 1) continue;
      const ux = dx / L, uy = dy / L;
      let nx = -uy, ny = ux;
      if (nx * LX + ny * LY < 0) { nx = -nx; ny = -ny; }
      for (const sd of w >= 6 ? [1, -1] : [0]) {
        const h = PEL.hash(i, key, sd + 3), len = 9 + h * 6;
        const tone = M.clamp(Math.round((sd > 0 ? 3 : sd < 0 ? 1 : 2) + (h - 0.5) * 1.6), 0, 4);
        const cx = a[0] + ux * 3 + nx * sd * w * 0.24, cy = a[1] + uy * 3 + ny * sd * w * 0.24;
        items.push(mk(cx - (ux * len) / 2, cy - (uy * len) / 2, cx + (ux * len) / 2, cy + (uy * len) / 2, 0, tone, 0));
      }
    }
    batch(ctx, items, R, Math.max(2.6, w * 0.52), 1, false, true);
  }
  function paintWheel(ctx, hub, R, ang) {
    const [cx, cy] = hub;
    ctx.beginPath(); ctx.arc(cx, cy, R - 7, 0, TAU); ctx.fillStyle = 'rgba(10,20,58,0.3)'; ctx.fill();
    const items = [];
    for (let a = 0; a < 3; a++) {
      let prev = null;
      for (let k = 0; k <= 9; k++) {
        const f = k / 9, rr = 7 + f * (R - 21), th = ang + (a * TAU) / 3 - f * 2.4;
        const p = [cx + Math.cos(th) * rr, cy + Math.sin(th) * rr];
        if (prev) items.push(mk(prev[0], prev[1], p[0] + (p[0] - prev[0]) * 0.25, p[1] + (p[1] - prev[1]) * 0.25, 0.08, (k + a) % 5, 0));
        prev = p;
      }
    }
    for (let a = 0; a < 3; a++) for (let k = 2; k < 8; k++) {
      const f = (k + 0.5) / 9, rr = 7 + f * (R - 21) + 7, th = ang + (a * TAU) / 3 - f * 2.4 + 0.5;
      const p = [cx + Math.cos(th) * rr, cy + Math.sin(th) * rr], tg = th + Math.PI / 2 - 0.6;
      items.push(mk(p[0] - Math.cos(tg) * 6, p[1] - Math.sin(tg) * 6, p[0] + Math.cos(tg) * 6, p[1] + Math.sin(tg) * 6, 0.1, 2, 0));
    }
    batch(ctx, items, RAMPS.wheel, 4.4, 1);
    ctx.beginPath(); ctx.arc(cx, cy, R - 4.5, 0, TAU); ctx.strokeStyle = OUT; ctx.lineWidth = 13; ctx.stroke();
    const n = Math.round((TAU * R) / 13), ti = [];
    for (let k = 0; k < n; k++) {
      const th = ang + (k / n) * TAU, rr = R - 4.5, lit = Math.cos(th) * LX + Math.sin(th) * LY;
      const tg = th + Math.PI / 2, x = cx + Math.cos(th) * rr, y = cy + Math.sin(th) * rr;
      const tone = lit > 0.35 ? 3 + (k % 2) : k % 3;
      ti.push(mk(x - Math.cos(tg) * 8, y - Math.sin(tg) * 8, x + Math.cos(tg) * 8, y + Math.sin(tg) * 8, -0.06, tone, 0));
    }
    batch(ctx, ti, RAMPS.tire, 7, 1, false, true, 2);
    ctx.beginPath(); ctx.arc(cx, cy, R - 11.5, 0, TAU); ctx.strokeStyle = 'rgba(214,170,70,0.85)'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 7, 0, TAU); ctx.fillStyle = '#f2c230'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
  }
  function outlinePart(ctx, e) {
    const p = e.p;
    if (NO_OUTLINE.has(p.role)) return;
    ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (p.fill) { C.path(ctx, p.pts, true); ctx.lineWidth = p.role === 'pedal' || p.role === 'pedalFar' || p.role === 'bell' ? 4 : 7; ctx.stroke(); }
    else if (p.line && p.w >= 4) { C.path(ctx, p.pts, !!p.closed); ctx.lineWidth = p.w + 5; ctx.stroke(); }
  }
  function paintPart(ctx, e, info) {
    const p = e.p, role = p.role;
    switch (role) {
      case 'bodyShade': case 'spoke': case 'rim': return;
      case 'tire': {
        const bg = info.bike;
        if (e.occ === 0) paintWheel(ctx, bg.rearHub, bg.Rr, info.wheel * (bg.Rf / bg.Rr));
        else paintWheel(ctx, bg.frontHub, bg.Rf, info.wheel);
        return;
      }
      case 'hub':
        if (e.occ < 2) return;
        C.path(ctx, p.pts, true); ctx.fillStyle = '#26365a'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); return;
      case 'eyeWhite': C.path(ctx, p.pts, true); ctx.fillStyle = '#f4f0da'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.stroke(); return;
      case 'pupil': C.path(ctx, p.pts, true); ctx.fillStyle = '#0a1030'; ctx.fill(); return;
      case 'glint': C.path(ctx, p.pts, true); ctx.fillStyle = '#ffffff'; ctx.fill(); return;
      case 'lid': C.path(ctx, p.pts, true); ctx.fillStyle = RAMPS.plume.base[3]; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.stroke(); return;
      case 'eyeLine': C.path(ctx, p.pts, false); ctx.strokeStyle = OUT; ctx.lineWidth = 3.6; ctx.lineCap = 'round'; ctx.stroke(); return;
      case 'featherLine': C.path(ctx, p.pts, false); ctx.strokeStyle = 'rgba(22,34,80,0.8)'; ctx.lineWidth = 2.8; ctx.lineCap = 'round'; ctx.stroke(); return;
      case 'beakLine': C.path(ctx, p.pts, false); ctx.strokeStyle = '#7a4814'; ctx.lineWidth = 2.6; ctx.stroke(); return;
      case 'pouchLine': C.path(ctx, p.pts, false); ctx.strokeStyle = '#8a5a24'; ctx.lineWidth = 2.4; ctx.stroke(); return;
      default:
        if (p.fill) {
          const cfg = cfgFor(role, e.occ);
          if (role === 'pouch') ctx.globalAlpha = 0.72;
          paintFill(ctx, p, cfg, TPL[role + '#' + e.occ]);
          ctx.globalAlpha = 1;
        } else if (p.line) paintLine(ctx, p, RAMPS[LINE_R[role] || 'metal'], e.key);
    }
  }
  function paintPelican(ctx, o) {
    const { parts, info } = PEL.pelican.parts(o);
    ctx.save();
    ctx.translate(o.x, o.y);
    const occ = {};
    const list = parts.map((p, i) => {
      const k = (occ[p.role] = occ[p.role] == null ? 0 : occ[p.role] + 1);
      return { p, occ: k, grp: groupOf(p.role, k), key: i };
    });
    // moonlit shadow on the road
    ctx.save(); ctx.globalAlpha = 0.55;
    const sh = [];
    for (let k = 0; k < 16; k++) { const x = -190 + k * 25 + (k % 3) * 3; sh.push(mk(x, 4 + (k % 2) * 4, x + 26, 5 + ((k + 1) % 2) * 4, 0, k % 3, 0)); }
    batch(ctx, sh, RAMPS.shadow, 7, 1, true);
    ctx.restore();
    let i = 0;
    while (i < list.length) {
      const g = list[i].grp;
      let j = i + 1;
      if (g) while (j < list.length && list[j].grp === g) j++;
      for (let k = i; k < j; k++) outlinePart(ctx, list[k]);
      for (let k = i; k < j; k++) paintPart(ctx, list[k], info);
      i = j;
    }
    ctx.restore();
    return info;
  }
  function pose(t) {
    const o = { bike: 'safety', fish: 'stale', x: PEL.ANCHOR.x, y: PEL.ANCHOR.y, s: 1 };
    o.crank = PEL.crankAt(SCENE.start + t) + extraCrank(t);
    o.eye = 'open'; o.look = [0.25, 0];
    const up = M.smooth(1.25, 1.5, t) * (1 - M.smooth(2.05, 2.3, t));
    if (up > 0) { o.look = [0.25 + 0.3 * up, -up]; o.headTilt = -0.1 * up; }
    const hard = M.smooth(2.35, 2.75, t) * (1 - M.smooth(5.7, 6.1, t));
    o.lean = 0.12 * hard;
    if (hard > 0.5 && t < 3.2) { o.eye = 'angry'; o.look = [1, 0.1]; }
    if (t > 3.2 && t < 4.4) { o.eye = 'wide'; o.look = [1, -0.7]; o.beakOpen = 0.22 * M.pulse(t, 3.66, 0.22); }
    const ml = M.smooth(6.05, 6.3, t) * (1 - M.smooth(7.0, 7.3, t));
    if (ml > 0.01) { o.look = [0.9, -1]; o.eye = ml > 0.5 ? 'half' : 'open'; o.headTilt = -0.14 * ml; }
    o.bell = t > 7.2 && t < 7.9 ? 1 - (t - 7.2) / 0.7 : 0;
    o.wing = 0.12 * M.pulse(t, 7.2, 0.18);
    o.blink = M.pulse(t, 8.1, 0.08);
    return o;
  }

  // ------------------------------------------------- sunflowers & smell ---
  function paintSunflowers(ctx, wx, wy, ww, wh, t) {
    const wilt = E.inOutCubic(M.inv(4.8, 5.7, t)), shiver = 0.05 * Math.sin(t * 34) * M.pulse(t, 4.72, 0.22);
    ctx.save();
    ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
    const vx = wx + ww * 0.5, vb = wy + wh - 14;
    const heads = [[-0.78, 40, 10], [-0.36, 50, 12], [0.04, 56, 13], [0.42, 48, 11], [0.82, 38, 9]];
    const mouth = [vx, vb - 30];
    const stems = [], petals = [], cores = [];
    heads.forEach(([a0, L, hr], i) => {
      const dir = a0 >= 0 ? 1 : -1, a = a0 + shiver * (i % 2 ? 1 : -1) + wilt * dir * (1.05 + 0.15 * (i % 2));
      const ctrl = [mouth[0] + Math.sin(a0) * L * 0.5, mouth[1] - Math.cos(a0) * L * 0.5];
      const tip = [mouth[0] + Math.sin(a) * L * (1 - 0.15 * wilt), mouth[1] - Math.cos(a) * L * (1 - 0.15 * wilt) + wilt * 10];
      stems.push([mouth, ctrl, tip]);
      const face = a * 0.6 + wilt * dir * 1.2, sq = 1 - 0.45 * wilt, rr = hr * (1 - 0.18 * wilt);
      for (let k = 0; k < 13; k++) {
        const pa = (k / 13) * TAU + i, droop = wilt * 0.9 * Math.max(0, Math.sin(pa));
        const ca = Math.cos(pa), sa = Math.sin(pa);
        const px = tip[0] + (ca * Math.cos(face) - sa * sq * Math.sin(face)) * rr, py = tip[1] + (ca * Math.sin(face) + sa * sq * Math.cos(face)) * rr;
        const ea = Math.atan2(py - tip[1], px - tip[0]);
        const fall = k % 5 === i % 5 ? M.smooth(5.0 + i * 0.08, 5.7, t) : 0;
        petals.push([px, py + fall * (vb + 10 - py) * 0.9, ea + droop * 1.2 * (ca > 0 ? 1 : -1) + fall * 2, 9 - wilt * 2, wilt]);
      }
      cores.push([tip[0], tip[1], rr * 0.55, face, sq]);
    });
    ctx.lineCap = 'round';
    for (const [a, c, b] of stems) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]); ctx.strokeStyle = '#3a6a2a'; ctx.lineWidth = 3.4; ctx.stroke(); ctx.strokeStyle = '#7a9a3a'; ctx.lineWidth = 1.2; ctx.stroke(); }
    for (const [x, y, a, len, wl] of petals) {
      const col = mix(hex('#f6c62e'), hex('#a8762a'), wl * 0.85);
      ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * len * 0.1, y - Math.sin(a) * len * 0.1); ctx.lineTo(x + Math.cos(a) * len * 0.6, y + Math.sin(a) * len * 0.6);
      ctx.strokeStyle = css(shade(col, -0.35)); ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = css(col); ctx.lineWidth = 3.6; ctx.stroke();
      ctx.strokeStyle = css(shade(col, 0.4)); ctx.lineWidth = 1.2; ctx.stroke();
    }
    for (const [x, y, r, a, sq] of cores) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(1, sq);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = '#6a3a14'; ctx.fill();
      ctx.fillStyle = '#a8621e';
      for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(Math.cos(k * 2.4) * r * 0.5, Math.sin(k * 2.4) * r * 0.5, 1.6, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#3a200c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    // the yellow vase with its blue line
    const vase = [[vx - 11, vb - 32], [vx + 11, vb - 32], [vx + 17, vb - 14], [vx + 13, vb], [vx - 13, vb], [vx - 17, vb - 14]];
    C.path(ctx, vase, true); ctx.fillStyle = '#e8b83a'; ctx.fill();
    ctx.fillStyle = '#c88a2a'; ctx.fillRect(vx - 16, vb - 13, 32, 13);
    ctx.strokeStyle = '#2a4aa0'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(vx - 17, vb - 14); ctx.lineTo(vx + 17, vb - 14); ctx.stroke();
    for (let k = 0; k < 5; k++) { ctx.strokeStyle = '#f6d870'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(vx - 9 + k * 4, vb - 30); ctx.lineTo(vx - 10 + k * 4.4, vb - 17); ctx.stroke(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 2; C.path(ctx, vase, true); ctx.stroke();
    ctx.restore();
    // mullions + frame over the glass
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#17294a'; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh * 0.42); ctx.lineTo(wx + ww, wy + wh * 0.42); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,160,210,0.7)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(wx + ww / 2 + 2, wy); ctx.lineTo(wx + ww / 2 + 2, wy + wh); ctx.stroke();
    ctx.strokeStyle = OUT; ctx.lineWidth = 7; ctx.strokeRect(wx, wy, ww, wh);
    ctx.strokeStyle = '#3a5a86'; ctx.lineWidth = 2; ctx.strokeRect(wx - 2, wy - 2, ww + 4, wh + 4);
    ctx.fillStyle = '#c8d0d0'; ctx.fillRect(wx - 10, wy + wh + 3, ww + 20, 8);
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.strokeRect(wx - 10, wy + wh + 3, ww + 20, 8);
  }
  function bez(p0, p1, p2, p3, s) {
    const u = 1 - s;
    return [u * u * u * p0[0] + 3 * u * u * s * p1[0] + 3 * u * s * s * p2[0] + s * s * s * p3[0], u * u * u * p0[1] + 3 * u * u * s * p1[1] + 3 * u * s * s * p2[1] + s * s * s * p3[1]];
  }
  function paintSmell(ctx, t, fish, win) {
    const items = [];
    // faint stink curls always rising off the fish
    for (let k = 0; k < 3; k++) {
      const ph = (((t * 0.7 + k / 3) % 1) + 1) % 1, a = Math.sin(Math.PI * ph);
      if (a < 0.15) continue;
      const x = fish[0] - 8 + k * 9 + 6 * Math.sin(ph * 9 + k), y = fish[1] - 12 - ph * 46;
      items.push(mk(x, y, x + 4 * Math.sin(ph * 9 + 2), y - 9, 0.3, 1 + (k % 2), 0));
    }
    const head = M.smooth(3.75, 4.85, t), fade = 1 - M.smooth(5.3, 6.3, t);
    if (head > 0 && fade > 0) {
      const p0 = fish, p1 = [fish[0] - 100, fish[1] - 230], p2 = [win[0] + 420, win[1] - 280], p3 = win;
      for (let strand = 0; strand < 3; strand++) for (let s = 0; s < head; s += 0.012) {
        const q = bez(p0, p1, p2, p3, s), q2 = bez(p0, p1, p2, p3, Math.min(1, s + 0.01));
        const dx = q2[0] - q[0], dy = q2[1] - q[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        const off = (12 + 16 * s) * Math.sin(s * 22 - t * 5 + (strand * TAU) / 3);
        const x = q[0] + nx * off, y = q[1] + ny * off;
        if ((head - s) < 0.03 && PEL.hash(Math.round(s * 1000), strand) > 0.5) continue;
        items.push(mk(x - dx / L * 8, y - dy / L * 8, x + dx / L * 8, y + dy / L * 8, 0.2 * (strand ? 1 : -1), (Math.round(s * 70) + strand) % 4, strand % 2));
      }
      ctx.save(); ctx.globalAlpha = 0.92 * fade;
      batch(ctx, items, RAMPS.smell, 6.5, 2);
      ctx.restore();
      return;
    }
    ctx.save(); ctx.globalAlpha = 0.7;
    batch(ctx, items, RAMPS.smell, 3.6, 1);
    ctx.restore();
  }

  // ------------------------------------------------------------- scene ----
  let SKYBG, CURRENT, STARSPR, MHALO, MDISC, HV, COTTAGE, ROAD, WEAVE;
  const SCENE = {
    id: 'vangogh',
    year: 1889,
    place: '后印象派 · 星月夜',
    placeEn: 'Post-Impressionism · The Starry Night',
    fresh: 21,
    hudDark: false,
    transitionIn: 'wipe',
    cues: [
      { t: 1.2, sfx: 'whoosh' },
      { t: 2.4, sfx: 'sparkle' },
      { t: 2.95, sfx: 'swish', gain: 0.35 },
      { t: 3.6, sfx: 'boing' },
      { t: 4.8, sfx: 'slide_down' },
      { t: 6.0, sfx: 'pop' },
      { t: 7.2, sfx: 'bell' },
    ],
    init() {
      buildSkyTable();
      SKYBG = cmk(W, SKY_H); paintSkyBG(SKYBG.getContext('2d'));
      CURRENT = cmk(W, CUR_H); paintCurrent(CURRENT.getContext('2d'));
      WEAVE = makeWeave();
      VORT.forEach(buildVortex);
      const spr = [MHALO = makeMoonHalo(), MDISC = makeMoonDisc()].concat(STARS.map((s, i) => makeStar(s.r, 600 + i)), VORT[0].rings, VORT[1].rings);
      const rects = packAtlas(spr);
      MHALO = rects[0]; MDISC = rects[1]; STARSPR = rects.slice(2, 2 + STARS.length);
      VORT[0].rects = rects.slice(2 + STARS.length, 2 + STARS.length + RINGF.length); VORT[1].rects = rects.slice(2 + STARS.length + RINGF.length);
      VORT.forEach((v) => { v.rings = null; });
      HV = cmk(HVW, HV_H); { const c = HV.getContext('2d'); paintHills(c); paintVillage(c); }
      COTTAGE = cmk(COT.w, COT.h); paintCottage(COTTAGE.getContext('2d'));
      ROAD = cmk(W, ROAD_H); paintRoad(ROAD.getContext('2d'));
      for (const cv of [SKYBG, HV, COTTAGE, ROAD]) texture(cv);
      vignette(SKYBG.getContext('2d'), 0, SKY_H, 'top'); vignette(ROAD.getContext('2d'), ROAD_Y, ROAD_H, 'bottom');
      WEAVE.width = 0; WEAVE.height = 0;
      buildCypress(); buildCypressSprite();
      TPL = {}; buildPelicanTemplates();
    },
    render(ctx, t) {
      ctx.save();
      const sk = skyAt(t), wind = windT(t), wob = wobT(t);
      ctx.drawImage(SKYBG, 0, 0);
      const sh = ((sk.drift % W) + W) % W;
      ctx.drawImage(CURRENT, sh - W, CUR_Y); ctx.drawImage(CURRENT, sh, CUR_Y);
      // --- the double swirl: concentric rings of dashes advected round their centres
      const glow = 0.6 * M.pulse(t, 1.3, 0.45) + 0.5 * wind;
      for (const v of VORT) {
        for (let i = 0; i < v.rects.length; i++) {
          const rin = 1 - v.rm[i], s = 1 - 0.1 * wind * rin;
          ctx.save();
          ctx.translate(v.x, v.y);
          ctx.rotate(sk.phi * v.sp + wind * 3.1 * rin);
          ctx.scale(s, s);
          drawSpr(ctx, v.rects[i]);
          ctx.restore();
        }
        if (glow > 0.02) {
          const g = ctx.createRadialGradient(v.x, v.y, 0, v.x, v.y, v.R * 0.95);
          g.addColorStop(0, `rgba(255,250,215,${(0.42 * glow).toFixed(3)})`);
          g.addColorStop(0.5, `rgba(190,215,240,${(0.22 * glow).toFixed(3)})`);
          g.addColorStop(1, 'rgba(120,160,230,0)');
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g;
          ctx.fillRect(v.x - v.R, v.y - v.R, v.R * 2, v.R * 2);
          ctx.globalCompositeOperation = 'source-over';
        }
      }
      // --- eleven stars
      STARS.forEach((s, k) => {
        const dx = wob * 8 * Math.sin(t * 19 + k * 1.7), dy = wob * 6 * Math.sin(t * 23 + k * 2.3);
        const sc = 1 + 0.04 * Math.sin(t * 2.1 + k) + wob * 0.12 * Math.sin(t * 17 + k);
        ctx.save();
        ctx.translate(s.x + dx, s.y + dy);
        ctx.rotate((k % 2 ? 1 : -1) * 0.12 * t + 0.35 * sk.phi + wob * 0.3 * Math.sin(t * 13 + k));
        ctx.scale(sc, sc);
        drawSpr(ctx, STARSPR[k]);
        ctx.restore();
      });
      // --- the moon: halo turns with the sky, the disc spins like a coin at 6.0
      {
        const tau = t - 6.0, T = 1.5;
        const psi = tau <= 0 ? 0 : 6 * Math.PI * (1 - Math.pow(1 - Math.min(1, tau / T), 3));
        const pop = tau > 0 ? 1 + 0.22 * Math.exp(-5 * tau) * Math.sin(Math.min(tau * 16, Math.PI * 6)) : 1;
        const bob = tau > 0 && tau < T + 0.4 ? -14 * Math.sin(Math.min(1, tau / (T + 0.4)) * Math.PI) : 0;
        const hs = 0.04 + 0.96 * pop;
        ctx.save(); ctx.translate(MOON.x, MOON.y); ctx.rotate(0.04 * t + 0.25 * sk.phi); ctx.scale(hs, hs); drawSpr(ctx, MHALO); ctx.restore();
        ctx.save(); ctx.translate(MOON.x, MOON.y + bob); ctx.rotate(-0.25); ctx.scale(Math.cos(psi) * pop, pop);
        drawSpr(ctx, MDISC); ctx.restore();
      }
      // --- land
      ctx.drawImage(HV, -offHV(t), HV_Y);
      const cx = cotX(t);
      ctx.drawImage(COTTAGE, cx, COT.top);
      const [wx, wy, ww, wh] = COT.win;
      paintSunflowers(ctx, cx + wx, COT.top + wy, ww, wh, t);
      // pelican geometry first (the cypress needs the fish)
      const o = pose(t);
      const { info } = PEL.pelican.parts(o);
      const ft = info.fishTail || [[250, -340]];
      const fishL = ft.reduce((a, p) => [a[0] + p[0] / ft.length, a[1] + p[1] / ft.length], [0, 0]);
      const fish = [o.x + fishL[0], o.y + fishL[1]];
      paintCypress(ctx, t, fish);
      const off = (((ROAD_V * (t + 2)) % W) + W) % W;
      ctx.drawImage(ROAD, -off, ROAD_Y); ctx.drawImage(ROAD, W - off, ROAD_Y);
      paintPelican(ctx, o);
      paintSmell(ctx, t, fish, [cx + wx + ww / 2, COT.top + wy + wh / 2]);
      ctx.restore();
    },
  };
  PEL.scene(SCENE);
})();
