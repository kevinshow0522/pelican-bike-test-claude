// ============================================================================
// 民国 · 水墨写意 (1935), after 齐白石. Warm xuan paper, generous empty space (留白).
// The pelican is a few bold, wet brush strokes: one big wash with white left in reserve,
// glossy wing strokes, a pale-ochre beak with one dark line, flying-white (飞白) wheels.
// Qi Baishi's translucent shrimp drift in, crowd the fish, smell it and scatter; one
// literally washes out. An inscription writes itself: 虾亦嫌其臭. Seal: 鹈鹕老人.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = PEL.W, H = PEL.H, TAU = Math.PI * 2, PI = Math.PI;
  const INK = '24,19,15', OCHRE = '190,128,62';
  const AX = PEL.ANCHOR.x, AY = PEL.ANCHOR.y;
  const OX = 270, OY = 520; // pelican offscreen origin
  let PAPER, PCV, PCX, WCV, WCX, GRAIN, GROUND, CARA, SEGS, TAILD, SPOT, BLOOM, CHARS, SEAL, LEAD;
  const PW = 2200, GTOP = 560;
  const COL_X = 1700, COL_Y = 150, CH = 112;
  const TEXT = '虾亦嫌其臭';
  const FISH = [1000, 478];

  // ---------------------------------------------------------------- brushes
  // tapered wet stroke with pressure, a pooled (darker) edge
  function wet(c, line, w, a, o = {}) {
    const { taper = 0.3, seed = 0, tone = INK, rough = 0.22, w1 = 1 } = o;
    if (line.length < 12) line = G.resample(line, 3);
    if (line.length < 2) return;
    const poly = G.tube(line, (u) => {
      const k = Math.min(1, u / taper, (1 - u) / taper);
      const p = 0.82 + rough * (PEL.noise(u * 5, seed) - 0.5) * 2;
      return w * M.lerp(1, w1, u) * Math.max(0.08, Math.sqrt(Math.max(0, k))) * p;
    });
    C.path(c, poly, true);
    c.fillStyle = `rgba(${tone},${a})`;
    c.fill();
    c.strokeStyle = `rgba(${tone},${(a * 0.5).toFixed(3)})`;
    c.lineWidth = 1.2;
    c.stroke();
  }
  // bristle stroke: flying white grows toward the end of the stroke
  function dry(c, line, w, a, o = {}) {
    const { seed = 0, n = 9, d0 = 0.12, d1 = 0.6, tone = INK, step = 3, lw = 1.5 } = o;
    const pts = G.resample(line, step), L = pts.length;
    if (L < 2) return;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.lineWidth = Math.max(0.7, (w / n) * lw);
    c.strokeStyle = `rgba(${tone},${a})`;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const v = i / (n - 1) - 0.5;
      let pen = false;
      for (let k = 0; k < L; k++) {
        const u = k / (L - 1), p = pts[k], q = pts[Math.min(L - 1, k + 1)], pp = pts[Math.max(0, k - 1)];
        const ang = Math.atan2(q[1] - pp[1], q[0] - pp[0]);
        const wid = w * Math.min(1, 0.45 + u * 4, 0.3 + (1 - u) * 3);
        const x = p[0] - Math.sin(ang) * v * wid, y = p[1] + Math.cos(ang) * v * wid;
        const thr = M.lerp(d0, d1, u) + Math.abs(v) * 0.3;
        if (PEL.noise(u * 11 + seed * 3.1, i * 1.37 + seed) > thr) { if (!pen) { c.moveTo(x, y); pen = true; } else c.lineTo(x, y); } else pen = false;
      }
    }
    c.stroke();
  }
  function fillWash(c, pts, a, tone = INK, edge = 0.45) {
    C.path(c, pts, true);
    c.fillStyle = `rgba(${tone},${a})`;
    c.fill();
    if (edge) { c.strokeStyle = `rgba(${tone},${(a * edge).toFixed(3)})`; c.lineWidth = 1.6; c.stroke(); }
  }
  const midline = (tb) => { const n = tb.length / 2, o = []; for (let i = 0; i < n; i++) o.push([(tb[i][0] + tb[tb.length - 1 - i][0]) / 2, (tb[i][1] + tb[tb.length - 1 - i][1]) / 2]); return o; };
  const cen = (p) => { const b = G.bounds(p); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b]; };

  // ------------------------------------------------------------ the pelican
  // soft wet wash: blurred bleed + a denser core (a wet edge that feathers into the fibres)
  function soft(c, draw, blur, a) {
    c.save(); c.filter = `blur(${blur}px)`; c.globalAlpha = a; draw(); c.restore();
  }
  function inkPelican(o) {
    const { parts, info } = PEL.pelican.parts(o);
    const c = PCX;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, PCV.width, PCV.height);
    c.setTransform(1, 0, 0, 1, OX, OY);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const wc = WCX;
    wc.setTransform(1, 0, 0, 1, 0, 0);
    wc.clearRect(0, 0, WCV.width, WCV.height);
    wc.setTransform(1, 0, 0, 1, OX, OY);
    wc.lineCap = 'round'; wc.lineJoin = 'round';
    const S = info.bike.saddle, U = (x, y) => [x + S[0], y + S[1]];
    const by = (r) => parts.filter((p) => p.role === r);
    // ---- wheels: one circular stroke each, heavy where the brush lands, flying white as it runs dry
    by('tire').forEach((p, i) => {
      const [cx, cy, b] = cen(p.pts), R = b.w / 2 + 1;
      const a0 = info.wheel + i * 2.2;
      const arc = [];
      for (let k = 0; k <= 70; k++) { const a = a0 + (k / 70) * 5.95; const rr = R + Math.sin(k * 0.19 + i) * 1.4; arc.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
      wet(c, arc.slice(0, 30), 13, 0.5, { taper: 0.08, seed: 3 + i, w1: 0.5 });
      dry(c, arc, 15, 0.72, { seed: 3 + i * 7, n: 9, d0: 0.0, d1: 0.82 });
      c.fillStyle = `rgba(${INK},0.75)`; c.beginPath(); c.ellipse(arc[0][0], arc[0][1], 9, 7, a0, 0, TAU); c.fill();
      c.strokeStyle = `rgba(${INK},0.26)`; c.lineWidth = 1.6; c.beginPath();
      for (let k = 0; k < 5; k++) { const a = info.wheel + (k / 5) * TAU; c.moveTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6); c.lineTo(cx + Math.cos(a) * (R - 10), cy + Math.sin(a) * (R - 10)); }
      c.stroke();
      c.fillStyle = `rgba(${INK},0.85)`; c.beginPath(); c.arc(cx, cy, 5.5, 0, TAU); c.fill();
    });
    // ---- far leg (pale)
    for (const p of by('legFar')) if (p.pts.length <= 4) wet(c, midline(p.pts), 10, 0.4, { taper: 0.15, seed: 2 });
    for (const p of by('footFar')) fillWash(c, p.pts, 0.4);
    // ---- frame: calligraphic strokes, the brush pressing in and lifting off
    by('frame').forEach((p, i) => {
      const L = p.pts, w = i === 4 ? 14 : 11.5;
      wet(c, L, w, 0.84, { taper: 0.1, seed: 10 + i, rough: 0.38, w1: 0.72 });
      dry(c, L, w * 0.8, 0.3, { seed: 30 + i, n: 6, d0: 0.4, d1: 0.75 });
    });
    for (const p of by('chain')) { c.strokeStyle = `rgba(${INK},0.22)`; c.lineWidth = 1.4; C.path(c, p.pts, false); c.stroke(); }
    for (const p of by('chainring')) dry(c, p.pts.concat([p.pts[1]]), 5, 0.65, { n: 4, seed: 4, d0: 0.0, d1: 0.4 });
    for (const p of by('crankFar')) wet(c, p.pts, 8, 0.5, { taper: 0.2 });
    for (const p of by('pedalFar')) fillWash(c, p.pts, 0.5);
    for (const p of by('bar')) wet(c, p.pts, 9, 0.88, { taper: 0.12, seed: 21, w1: 0.7 });
    by('saddle').forEach((p) => { if (p.fill) { fillWash(wc, p.pts, 1, INK, 0); } else wet(c, p.pts, 8, 0.8, { taper: 0.2 }); });
    // ---- body: ONE big wet wash, the back left white in reserve
    const belly = G.ellipse(18 + S[0], -38 + S[1], 82, 30, -0.12, 24, -0.05 * PI, 1.08 * PI);
    wet(wc, belly, 72, 0.3, { taper: 0.16, seed: 5, rough: 0.3, w1: 0.75 });
    wet(wc, G.ellipse(26 + S[0], -26 + S[1], 56, 18, -0.1, 16, 0.2 * PI, 0.9 * PI), 30, 0.22, { taper: 0.3, seed: 7 });
    // breast: one pale contour from the neck down into the belly
    wet(c, G.ellipse(22 + S[0], -56 + S[1], 96, 60, -0.14, 14, -0.42 * PI, 0.12 * PI), 4.5, 0.5, { taper: 0.4, seed: 13, rough: 0.4 });
    // tail
    wet(wc, [U(-46, -62), U(-84, -74), U(-116, -84)], 34, 0.34, { taper: 0.3, seed: 9, w1: 0.55 });
    // the back: one confident pale contour
    wet(c, G.ellipse(22 + S[0], -56 + S[1], 96, 60, -0.14, 30, 1.12 * PI, 1.86 * PI), 5, 0.55, { taper: 0.35, seed: 12, rough: 0.4 });
    // ---- wing (stretched forward onto the handlebar): bold wet black along the
    // wing, a grey 破墨 stroke on its feathered side, dry-brush primaries past the bar
    {
      const [r0, r1] = info.wingAxis, wl = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]) || 1;
      const wd = [(r1[0] - r0[0]) / wl, (r1[1] - r0[1]) / wl], wn = [-wd[1], wd[0]];
      const Wg = (x, v) => [r0[0] + wd[0] * x * wl + wn[0] * v, r0[1] + wd[1] * x * wl + wn[1] * v];
      wet(c, [Wg(0.06, 16), Wg(0.32, 22), Wg(0.6, 18), Wg(0.82, 10)], 30, 0.45, { taper: 0.2, seed: 16, w1: 0.6 });
      wet(c, [Wg(0.0, -2), Wg(0.22, -4), Wg(0.48, -2), Wg(0.72, 2), Wg(0.96, 3)], 40, 0.86, { taper: 0.14, seed: 14, rough: 0.32, w1: 0.45 });
      dry(c, [Wg(0.18, 8), Wg(0.46, 10), Wg(0.74, 8), Wg(1.04, 4)], 30, 0.72, { seed: 15, n: 12, d0: 0.25, d1: 0.78 });
      for (let k = 0; k < 3; k++) wet(c, [Wg(0.56 + k * 0.02, -8 + k * 9), Wg(0.8, -5 + k * 7), Wg(1.06 - k * 0.04, -1 + k * 5)], 14 - k * 2, 0.95, { taper: 0.25, seed: 20 + k, w1: 0.45 });
    }
    // ---- neck: a pale wash down the back of the neck, a crisp line on the throat
    const neckP = by('neck')[0].pts, n2 = neckP.length / 2;
    const sideA = neckP.slice(0, n2), sideB = neckP.slice(n2).reverse();
    const mx = (s) => s.reduce((a, p) => a + p[0], 0) / s.length;
    const front = mx(sideA) > mx(sideB) ? sideA : sideB, back = front === sideA ? sideB : sideA;
    wet(wc, back.map(([x, y]) => [x + 9, y]), 24, 0.3, { taper: 0.25, seed: 30 });
    wet(c, front.slice(3), 5, 0.78, { taper: 0.35, seed: 31, rough: 0.4 });
    wet(c, back.slice(8), 3.5, 0.5, { taper: 0.4, seed: 32 });
    // ---- near leg: quick dark strokes; thigh a pale dab
    for (const p of by('thigh')) fillWash(wc, p.pts, 0.2, INK, 0);
    for (const p of by('leg')) {
      if (p.pts.length <= 4) wet(c, midline(p.pts), 12, 0.9, { taper: 0.1, seed: 44, rough: 0.35, w1: 0.8 });
      else { const [x, y] = cen(p.pts); c.fillStyle = `rgba(${INK},0.9)`; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); }
    }
    for (const p of by('foot')) fillWash(c, p.pts, 0.88, INK, 0.2);
    for (const p of by('crank')) wet(c, p.pts, 9, 0.88, { taper: 0.2 });
    for (const p of by('pedal')) fillWash(c, p.pts, 0.88);
    // ---- head group
    const HC = info.headCenter, tl = o.headTilt || 0, ct = Math.cos(tl), st = Math.sin(tl);
    const Hd = (x, y) => [HC[0] + x * ct - y * st, HC[1] + x * st + y * ct];
    const fishB = info.fishBody;
    if (fishB) {
      fillWash(wc, fishB, 0.3, INK, 0.9);
      const [fx, fy, fb] = cen(fishB);
      c.fillStyle = `rgba(${INK},0.9)`; c.beginPath(); c.arc(fb.x0 + 10, fy - 2, 3, 0, TAU); c.fill();
      wet(c, [[fx - 22, fb.y0 + 3], [fx + 2, fb.y0 - 5], [fx + 22, fb.y0 + 2]], 6, 0.75, { taper: 0.3 });
      const tlp = info.fishTail;
      for (let k = 0; k < 3; k++) wet(c, [[tlp[0][0] - 4, tlp[0][1]], tlp[k + 1]], 7 - k, 0.85, { taper: 0.25, seed: 50 + k });
    }
    for (const p of by('pouch')) { fillWash(wc, p.pts, 0.38, OCHRE, 0); fillWash(c, p.pts, 0.05, INK, 3); }
    for (const p of by('pouchLine')) wet(c, p.pts, 3.4, 0.45, { taper: 0.35, seed: 55 });
    // crest: three quick strokes swept back
    for (let k = 0; k < 2; k++) wet(c, [Hd(-4, -22 + k * 8), Hd(-24, -26 + k * 10), Hd(-44 - k * 6, -22 + k * 14)], 11 - k * 3, 0.85, { taper: 0.3, seed: 60 + k, w1: 0.35 });
    // head: crown in one dark stroke, nape pale; the face stays white
    const hEl = (a0, a1, rx = 34, ry = 28) => G.ellipse(0, 0, rx, ry, -0.12, 16, a0, a1).map(([x, y]) => Hd(x, y));
    wet(c, hEl(1.02 * PI, 1.78 * PI), 7, 0.85, { taper: 0.3, seed: 63, w1: 0.5 });
    wet(wc, hEl(0.45 * PI, 1.0 * PI, 28, 22), 14, 0.35, { taper: 0.4, seed: 64 });
    for (const p of by('beak')) fillWash(wc, p.pts, 0.5, OCHRE, 0);
    for (const p of by('beak')) wet(c, p.pts.slice(1, Math.floor(p.pts.length * 0.48)), 3, 0.5, { taper: 0.3, seed: 66 });
    for (const p of by('beakLine')) wet(c, p.pts, 5, 0.88, { taper: 0.22, seed: 67, w1: 0.55 });
    for (const p of by('beakTip')) fillWash(c, p.pts, 0.88);
    // eye: a ring, a dark pupil, white left for the glint
    for (const p of by('eyeWhite')) { C.path(c, p.pts, true); c.strokeStyle = `rgba(${INK},0.88)`; c.lineWidth = 2.8; c.stroke(); }
    for (const p of by('pupil')) fillWash(c, p.pts, 0.95, INK, 0);
    for (const p of by('glint')) { C.path(c, p.pts, true); c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fill(); c.restore(); }
    for (const p of by('lid')) fillWash(c, p.pts, 0.3, INK, 2);
    for (const p of by('eyeLine')) wet(c, p.pts, 3.8, 0.9, { taper: 0.3 });
    for (const p of by('bell')) fillWash(c, p.pts, 0.6, OCHRE, 0.5);
    // all the wet washes bleed (one blur), beneath the strokes
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'destination-over';
    c.filter = 'blur(3px)';
    c.drawImage(WCV, 0, 0);
    c.filter = 'none';
    // paper fibres break the ink up
    c.globalCompositeOperation = 'destination-out';
    c.globalAlpha = 0.2;
    c.fillStyle = GRAIN;
    c.fillRect(0, 0, PCV.width, PCV.height);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    return info;
  }

  // ------------------------------------------------------------ shrimp
  function bakeDab(pts, a, seed, seam) {
    const b = G.bounds(pts), pad = 10;
    const c = C.make(b.w + pad * 2, b.h + pad * 2), x = c.getContext('2d');
    x.translate(pad - b.x0, pad - b.y0);
    x.save(); x.filter = 'blur(2.6px)'; C.path(x, pts, true); x.fillStyle = `rgba(${INK},${a * 0.45})`; x.fill(); x.restore();
    const g = x.createLinearGradient(b.x0, 0, b.x1, 0);
    g.addColorStop(0, `rgba(${INK},${a * 0.45})`); g.addColorStop(0.55, `rgba(${INK},${a * 0.6})`); g.addColorStop(0.85, `rgba(${INK},${a})`); g.addColorStop(1, `rgba(${INK},${a * 1.5})`);
    C.path(x, pts, true); x.fillStyle = g; x.fill();
    x.strokeStyle = `rgba(${INK},${a * 0.9})`; x.lineWidth = 1.2; x.stroke();
    x.save(); C.path(x, pts, true); x.clip(); x.strokeStyle = `rgba(${INK},${a * 1.1})`; x.lineWidth = 4; x.filter = 'blur(1.5px)';
    x.beginPath(); for (let i = 0; i < pts.length; i++) { const q = pts[i]; if (q[0] > b.x0 + b.w * 0.55) { if (i && pts[i - 1][0] > b.x0 + b.w * 0.55) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); } } x.stroke(); x.restore();
    const r = PEL.rng(seed);
    x.globalCompositeOperation = 'destination-out';
    if (seam) { x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 1.8; C.path(x, seam, false); x.stroke(); }
    for (let i = 0; i < (b.w * b.h) / 22; i++) { x.fillStyle = `rgba(0,0,0,${0.06 + r() * 0.2})`; x.fillRect(b.x0 + r() * b.w, b.y0 + r() * b.h, 1 + r() * 7, 0.8); }
    return { c, ox: pad - b.x0, oy: pad - b.y0 };
  }
  function dab(ctx, d, x, y, ang, s = 1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s); ctx.drawImage(d.c, -d.ox, -d.oy); ctx.restore();
  }
  // shrimp-local: head toward +x, back up (−y). sh = {x,y,ang,s,curl,ph,tw,fade,reach,droop}
  function shrimp(ctx, sh, t) {
    const flip = Math.cos(sh.ang) < 0 ? -1 : 1;
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(sh.ang);
    ctx.scale(sh.s, sh.s * flip);
    ctx.globalAlpha = sh.fade;
    ctx.lineCap = 'round';
    const ph = sh.ph, tw = sh.tw || 0, dr = sh.droop || 0;
    // antennae: hair-thin, very long, twitching
    const ant = (k, len, lift) => {
      const j = Math.sin(t * (9 + k * 3) + ph * 2 + k) * tw * 0.18 + Math.sin(t * 1.3 + ph + k) * 0.08;
      const p0 = [38, -9], a1 = -0.55 - k * 0.25 + j + dr * 0.6, a2 = PI * 0.82 + lift + j * 1.6 + dr;
      const p1 = [p0[0] + Math.cos(a1) * len * 0.35, p0[1] + Math.sin(a1) * len * 0.35];
      const p2 = [p1[0] + Math.cos(a1 - 0.7) * len * 0.3, p1[1] + Math.sin(a1 - 0.7) * len * 0.3];
      const p3 = [p2[0] + Math.cos(a2) * len * 0.6, p2[1] + Math.sin(a2) * len * 0.6];
      const L = G.cubic(p0, p1, p2, p3, 22);
      ctx.strokeStyle = `rgba(${INK},0.72)`;
      for (const [i0, i1, w] of [[0, 8, 1.6], [8, 15, 1.05], [15, 22, 0.55]]) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(L[i0][0], L[i0][1]); for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(L[i][0], L[i][1]); ctx.stroke(); }
    };
    ant(0, 330, 0.1); ant(1, 270, -0.35);
    ctx.strokeStyle = `rgba(${INK},0.6)`; ctx.lineWidth = 1;
    for (let k = 0; k < 2; k++) { const a = -0.25 + k * 0.3 + Math.sin(t * 11 + k + ph) * tw * 0.12; ctx.beginPath(); ctx.moveTo(40, -6); ctx.quadraticCurveTo(58, -8 + k * 6, 40 + Math.cos(a) * 56, -6 + Math.sin(a) * 56); ctx.stroke(); }
    // long claws (长臂钳): three jointed segments + slender pincers
    const claw = (k, base) => {
      const rc = sh.reach || 0, wob = Math.sin(t * 2.4 + ph + k * 1.4) * 0.06;
      let p = [22, 10 + k * 3], a = base + 0.55 - rc * 0.35 + wob + dr * 0.8;
      const segs = [[50, 3.4], [56, 3], [42, 5.2]];
      segs.forEach(([len, w], i) => {
        const q = [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len];
        ctx.strokeStyle = `rgba(${INK},${i === 2 ? 0.82 : 0.75})`; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 3, q[0], q[1]); ctx.stroke();
        ctx.fillStyle = `rgba(${INK},0.85)`; ctx.beginPath(); ctx.arc(q[0], q[1], w * 0.55, 0, TAU); ctx.fill();
        p = q; a += i === 0 ? -0.55 + rc * 0.2 : -0.12 + rc * 0.1;
      });
      const op = 0.16 + Math.max(0, Math.sin(t * 5 + ph + k)) * 0.12 * (1 + tw);
      for (const s2 of [-1, 1]) {
        ctx.strokeStyle = `rgba(${INK},0.8)`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo(p[0] + Math.cos(a + s2 * op) * 16, p[1] + Math.sin(a + s2 * op) * 16, p[0] + Math.cos(a + s2 * op * 0.3) * 30, p[1] + Math.sin(a + s2 * op * 0.3) * 30); ctx.stroke();
      }
    };
    claw(1, 0.15); claw(0, 0);
    // walking legs
    ctx.strokeStyle = `rgba(${INK},0.5)`; ctx.lineWidth = 1.3;
    for (let k = 0; k < 4; k++) { const x0 = 16 - k * 11, sw2 = Math.sin(t * 6 + k + ph) * 3; ctx.beginPath(); ctx.moveTo(x0, 11); ctx.quadraticCurveTo(x0 + 6, 22, x0 + 12 + sw2, 30 + k * 2); ctx.stroke(); }
    // abdomen: graded dabs curling under
    let p = [-36, 1], th = PI;
    const curl = sh.curl;
    const steps = [16, 15.5, 14.5, 13, 11.5];
    const segPts = [];
    for (let i = 0; i < 5; i++) {
      th = PI - curl * (i + 0.6);
      const d = [Math.cos(th), Math.sin(th)], st = steps[i];
      segPts.push({ c: [p[0] + d[0] * st * 0.5, p[1] + d[1] * st * 0.5], a: th - PI, s: 1 - i * 0.08 });
      p = [p[0] + d[0] * st, p[1] + d[1] * st];
    }
    // swimmerets
    ctx.strokeStyle = `rgba(${INK},0.4)`; ctx.lineWidth = 1.1;
    segPts.forEach((sp, i) => {
      const a = sp.a + PI / 2 + 0.5 + Math.sin(t * 14 + i * 0.9 + ph) * 0.35;
      ctx.beginPath(); ctx.moveTo(sp.c[0], sp.c[1] + 8); ctx.lineTo(sp.c[0] + Math.cos(a) * 13 * sp.s, sp.c[1] + 8 + Math.sin(a) * 13 * sp.s); ctx.stroke();
    });
    dab(ctx, TAILD, p[0] + 4 * Math.cos(th), p[1] + 4 * Math.sin(th), th - PI, 0.95);
    for (let i = 4; i >= 0; i--) { const sp = segPts[i]; dab(ctx, SEGS[i], sp.c[0], sp.c[1], sp.a, sp.s); }
    // carapace, rostrum, the dark head spot, eyes
    dab(ctx, CARA, 0, 0, 0, 1);
    dab(ctx, SPOT, 2, -5, -0.1, 1);
    dab(ctx, SPOT, -14, -3, 0.15, 0.55);
    ctx.strokeStyle = `rgba(${INK},0.85)`;
    ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(30, -9); ctx.quadraticCurveTo(50, -15, 66, -17); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(30, -4); ctx.lineTo(39, -12); ctx.moveTo(29, -2); ctx.lineTo(36, -7); ctx.stroke();
    ctx.fillStyle = `rgba(${INK},0.95)`;
    ctx.beginPath(); ctx.arc(40, -13, 3.6, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(37, -7.5, 2.8, 0, TAU); ctx.fill();
    ctx.restore();
  }
  const SH = [
    { a: [2080, 380], b: [1188, 466], ang: PI + 0.04, s: 1.0, ph: 0.3, wash: true },
    { a: [1560, -160], b: [1112, 312], ang: 2.32, s: 0.9, ph: 1.7 },
    { a: [2080, 860], b: [1236, 640], ang: -2.62, s: 1.04, ph: 2.9 },
    { a: [1160, -200], b: [990, 292], ang: 1.86, s: 0.84, ph: 4.1 },
    { a: [2120, 300], b: [1372, 372], ang: 2.92, s: 0.92, ph: 5.3 },
    { a: [1330, 1260], b: [1062, 688], ang: -1.92, s: 0.86, ph: 6.2 },
  ];
  function shrimpState(i, t) {
    const d = SH[i];
    const t0 = 0.95 + i * 0.1, tA = 2.4 + i * 0.05;
    if (t < t0) return null;
    const st = { x: 0, y: 0, ang: d.ang, s: d.s, curl: 0.13 + 0.05 * Math.sin(t * 3 + d.ph), ph: d.ph, tw: 0.2, fade: 1, reach: 0, droop: 0 };
    const away = [d.b[0] - FISH[0], d.b[1] - FISH[1]], al = Math.hypot(away[0], away[1]);
    const ux = away[0] / al, uy = away[1] / al;
    if (t < tA) {
      // drift in on a curve, swimming forward, settling into the heading
      const u = E.outCubic(M.inv(t0, tA, t));
      const mid = [(d.a[0] + d.b[0]) / 2 + uy * 160, (d.a[1] + d.b[1]) / 2 - ux * 160];
      const q = (k) => [(1 - k) * (1 - k) * d.a[0] + 2 * (1 - k) * k * mid[0] + k * k * d.b[0], (1 - k) * (1 - k) * d.a[1] + 2 * (1 - k) * k * mid[1] + k * k * d.b[1]];
      const P = q(u), P2 = q(Math.min(1, u + 0.02));
      st.x = P[0]; st.y = P[1];
      const mv = Math.atan2(P2[1] - P[1], P2[0] - P[0]);
      let da = d.ang - mv; da = Math.atan2(Math.sin(da), Math.cos(da));
      st.ang = mv + da * M.smooth(0.5, 1, u);
      st.curl = 0.1 + 0.08 * Math.sin(t * 9 + d.ph);
      return st;
    }
    // crowd: inch closer, antennae twitching, claws reaching
    const near = 22 * M.smooth(tA, 3.4, t);
    st.x = d.b[0] - ux * near + Math.sin(t * 2.3 + d.ph) * 4;
    st.y = d.b[1] - uy * near + Math.cos(t * 1.9 + d.ph) * 3;
    st.tw = 0.4 + 1.6 * M.smooth(2.4, 3.2, t);
    st.reach = M.smooth(2.5, 3.3, t);
    if (t < 3.58) return st;
    if (d.wash) {
      // it smelled it first-hand: the ink washes out
      const u = t - 3.58;
      st.x += 30 * E.outCubic(M.clamp(u / 0.3)) + u * 14; st.y += u * 26;
      st.ang += 0.12 * M.smooth(0, 1.2, u);
      st.fade = 1 - 0.74 * M.smooth(0.05, 0.9, u) - 0.12 * M.smooth(3, 5, u);
      st.curl = M.lerp(0.18, 0.02, M.smooth(0, 0.8, u));
      st.tw = 0.1; st.reach = 0; st.droop = 0.5 * M.smooth(0.1, 1.2, u);
      st.bloom = M.smooth(0, 1.4, u);
      return st;
    }
    // everyone else: a tail-flip and away, backwards
    const u = M.clamp((t - 3.58 - i * 0.025) / 0.95);
    const dist = 1500 * (1 - Math.pow(1 - u, 3));
    st.x += ux * dist; st.y += uy * dist;
    st.curl = 0.13 + 0.4 * Math.exp(-u * 8) * (u > 0 ? 1 : 0);
    st.tw = 0.3; st.reach = 0;
    if (u >= 1) return null;
    return st;
  }

  // ------------------------------------------------------------ bakes
  function bakePaper() {
    const c = C.make(W, H), x = c.getContext('2d'), r = PEL.rng(11);
    x.fillStyle = '#f1e9d6'; x.fillRect(0, 0, W, H);
    // mottling
    const m = C.make(240, 135), mx = m.getContext('2d'), img = mx.createImageData(240, 135);
    for (let i = 0; i < 240 * 135; i++) {
      const px = i % 240, py = (i / 240) | 0, n = PEL.fbm(px * 0.035, py * 0.035, 4, 7);
      const v = (n - 0.5) * 2;
      img.data[i * 4] = v > 0 ? 255 : 170; img.data[i * 4 + 1] = v > 0 ? 250 : 140; img.data[i * 4 + 2] = v > 0 ? 238 : 96;
      img.data[i * 4 + 3] = Math.min(255, Math.abs(v) * 42);
    }
    mx.putImageData(img, 0, 0);
    x.imageSmoothingEnabled = true;
    x.drawImage(m, 0, 0, W, H);
    // fibres: short curly ones, a few long ones
    for (let i = 0; i < 6500; i++) {
      const X = r() * W, Y = r() * H, L = 6 + Math.pow(r(), 3) * 70, a = r() * TAU, k = (r() - 0.5) * 0.12;
      const light = r() < 0.45;
      x.strokeStyle = light ? `rgba(255,253,246,${0.3 + r() * 0.4})` : `rgba(150,128,96,${0.05 + r() * 0.09})`;
      x.lineWidth = 0.4 + r() * 0.7;
      x.beginPath(); x.moveTo(X, Y);
      let px = X, py = Y, an = a;
      for (let s = 0; s < L; s += 4) { an += k * 4; px += Math.cos(an) * 4; py += Math.sin(an) * 4; x.lineTo(px, py); }
      x.stroke();
    }
    for (let i = 0; i < 380; i++) { x.fillStyle = `rgba(110,88,60,${0.12 + r() * 0.25})`; x.beginPath(); x.arc(r() * W, r() * H, 0.4 + r() * 1.1, 0, TAU); x.fill(); }
    // aged edges
    const g = x.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.15);
    g.addColorStop(0, 'rgba(160,120,70,0)'); g.addColorStop(1, 'rgba(160,120,70,0.22)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    return c;
  }
  function bakeGrain() {
    const c = C.make(256, 256), x = c.getContext('2d'), r = PEL.rng(23);
    for (let i = 0; i < 1500; i++) {
      x.strokeStyle = `rgba(0,0,0,${0.3 + r() * 0.7})`; x.lineWidth = 0.5 + r() * 0.9;
      const X = r() * 256, Y = r() * 256, a = r() * TAU, L = 3 + r() * 14;
      x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * L * 0.5 + 2, Y + Math.sin(a) * L * 0.5, X + Math.cos(a) * L, Y + Math.sin(a) * L); x.stroke();
    }
    return PCX.createPattern(c, 'repeat');
  }
  function bakeGround() {
    const c = C.make(PW, 340), x = c.getContext('2d'), r = PEL.rng(57);
    const gy = AY - GTOP; // ground line inside the strip
    const feats = [];
    let X = 40;
    while (X < PW) { feats.push({ X, L: 120 + r() * 320, s: r() }); X += 260 + r() * 340; }
    const reedX = 900;
    const draw = (ox) => {
      for (const f of feats) {
        const x0 = f.X + ox, y0 = gy + 6 + (f.s - 0.5) * 4;
        const line = []; for (let k = 0; k <= 10; k++) line.push([x0 + (k / 10) * f.L, y0 + Math.sin(k * 0.9 + f.s * 9) * 1.5]);
        dry(x, line, 7, 0.34, { seed: f.X * 0.01, n: 6, d0: 0.15, d1: 0.7, step: 4 });
        // a grass tuft and moss dots (苔点)
        if (f.s > 0.35) {
          const gx = x0 + f.L * 0.7;
          for (let k = 0; k < 4; k++) { const a = -PI / 2 + (k - 1.5) * 0.32 + (f.s - 0.5) * 0.4, L = 18 + ((k * 7 + f.X) % 17); wet(x, G.quad([gx + k * 3, gy + 6], [gx + k * 3 + Math.cos(a) * L * 0.5, gy + 6 + Math.sin(a) * L * 0.6], [gx + k * 3 + Math.cos(a + 0.25) * L, gy + 6 + Math.sin(a + 0.25) * L], 6), 3.4, 0.72, { taper: 0.5, seed: k + f.X }); }
        }
        for (let k = 0; k < 3 + Math.floor(f.s * 4); k++) { x.fillStyle = `rgba(${INK},${0.55 + 0.3 * Math.sin(k * 3 + f.X)})`; x.beginPath(); x.ellipse(x0 + 20 + k * (f.L / 5) + Math.sin(k * 5) * 9, gy + 1 + Math.cos(k * 7 + f.X) * 4, 2.6 + (k % 3) * 1.3, 2 + (k % 2), 0.3, 0, TAU); x.fill(); }
      }
      // one reed clump, pale and tall
      for (let k = 0; k < 5; k++) {
        const bx = reedX + ox + k * 9, h = 170 + k * 26 - (k === 2 ? 40 : 0), lean = -0.08 + k * 0.05;
        wet(x, G.quad([bx, gy + 4], [bx + lean * h * 0.4, gy - h * 0.5], [bx + lean * h + 8, gy - h], 10), 4.2, 0.4, { taper: 0.25, seed: 70 + k, w1: 0.4 });
      }
      for (let k = 0; k < 4; k++) {
        const bx = reedX + ox + 10 + k * 8, by = gy - 40 - k * 30, s2 = k % 2 ? 1 : -1;
        wet(x, G.quad([bx, by], [bx + s2 * 40, by - 30], [bx + s2 * 90, by - 10 + k * 6], 10), 7, 0.36, { taper: 0.35, seed: 80 + k });
      }
    };
    draw(0); draw(-PW); draw(PW);
    return c;
  }
  function bakeChars() {
    return [...TEXT].map((ch, i) => {
      const c = C.make(150, 150), x = c.getContext('2d'), r = PEL.rng(90 + i);
      x.font = `${118}px ${PEL.T.FONTS.brush}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.save(); x.filter = 'blur(1.6px)'; x.fillStyle = `rgba(${INK},0.4)`; x.fillText(ch, 75, 78); x.restore();
      x.fillStyle = `rgba(${INK},0.93)`; x.fillText(ch, 75, 78);
      // dry-brush streaks
      x.globalCompositeOperation = 'destination-out';
      for (let k = 0; k < 160; k++) { x.strokeStyle = `rgba(0,0,0,${0.2 + r() * 0.5})`; x.lineWidth = 0.6 + r() * 0.8; const X = r() * 150, Y = r() * 150, a = -0.5 + r() * 0.3; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * (6 + r() * 16), Y + Math.sin(a) * (6 + r() * 16)); x.stroke(); }
      return c;
    });
  }
  function bakeSeal(chars, N, opts = {}) {
    const c = C.make(N, N), x = c.getContext('2d'), rr = PEL.rng(opts.seed || 7);
    const red = '#b8281d', m = N * 0.06;
    const edge = [];
    for (let i = 0; i < 64; i++) {
      const u = i / 64, side = Math.floor(u * 4), f = (u * 4) % 1, j = (PEL.noise(i * 0.7, opts.seed || 1) - 0.5) * N * 0.025;
      edge.push([[m + f * (N - 2 * m), m + j], [N - m + j, m + f * (N - 2 * m)], [N - m - f * (N - 2 * m), N - m + j], [m + j, N - m - f * (N - 2 * m)]][side]);
    }
    if (opts.oval) {
      x.strokeStyle = red; x.lineWidth = N * 0.05; x.beginPath(); x.ellipse(N / 2, N / 2, N * 0.3, N * 0.45, 0, 0, TAU); x.stroke();
      x.fillStyle = red; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = `900 ${N * 0.22}px ${PEL.T.FONTS.serif}`;
      [...chars].forEach((ch, i) => x.fillText(ch, N / 2, N * 0.27 + i * N * 0.23));
    } else {
      C.path(x, edge, true); x.fillStyle = red; x.fill();
      x.globalCompositeOperation = 'destination-out';
      x.fillStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'middle';
      const cw = (N - 2 * m) / 2 * 0.86;
      x.font = `900 ${cw}px ${PEL.T.FONTS.serif}`;
      // read right column first: 鹈鹕 | 老人
      [...chars].forEach((ch, i) => {
        const col = i < 2 ? 1 : 0, row = i % 2;
        x.fillText(ch, m + (N - 2 * m) * (0.25 + col * 0.5), m + (N - 2 * m) * (0.26 + row * 0.5));
      });
      x.globalCompositeOperation = 'source-over';
    }
    // uneven paste: mottling + gaps
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(0,0,0,${0.2 + rr() * 0.6})`; x.beginPath(); x.arc(rr() * N, rr() * N, Math.pow(rr(), 3) * N * 0.025 + 0.4, 0, TAU); x.fill(); }
    const img = x.getImageData(0, 0, N, N), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const p = i / 4, n = PEL.fbm((p % N) * 0.04, ((p / N) | 0) * 0.04, 3, opts.seed || 3);
      d[i + 3] = Math.max(0, d[i + 3] * (0.66 + n * 0.6) - (n < 0.3 ? 90 : 0));
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  // ------------------------------------------------------------ pose
  function pelPose(t, start) {
    const o = { tAbs: start + t, fish: 'old', look: [0, 0] };
    const k1 = M.smooth(1.2, 1.5, t) * (1 - M.smooth(2.3, 2.5, t));
    const k2 = M.smooth(2.4, 2.6, t) * (1 - M.smooth(3.5, 3.65, t));
    const k3 = M.smooth(4.8, 5.1, t) * (1 - M.smooth(6.9, 7.2, t));
    o.look = [k1 * 1 + k2 * 0.6 + k3 * 1, -0.3 * k1 + 0.9 * k2 - 1 * k3];
    o.headTilt = 0.05 * k2 - 0.06 * k3;
    if (t > 3.6 && t < 4.8) { o.eye = 'half'; o.headTilt = -0.06 * M.smooth(3.6, 3.8, t) * (1 - M.smooth(4.5, 4.8, t)); }
    if (t > 6.0 && t < 6.35) o.eye = 'wide';
    if (t > 6.95 && t < 7.8) {
      o.hand = M.keys(t, [[6.95, [114, -224]], [7.1, [106, -254]], [7.22, [100, -236]], [7.32, [108, -252]], [7.42, [100, -236]], [7.8, [114, -224]]]);
      o.bell = t > 7.2 ? M.clamp(1 - (t - 7.2) / 0.7) : 0;
      o.eye = 'happy';
    }
    return o;
  }

  PEL.scene({
    id: 'ink',
    year: 1935,
    place: '民国 · 水墨写意',
    placeEn: 'Chinese Ink-wash · Freehand (after Qi Baishi)',
    fresh: 7,
    hudDark: true,
    transitionIn: 'ink',
    init() {
      PAPER = bakePaper();
      PCV = C.make(640, 580);
      PCX = PCV.getContext('2d');
      WCV = C.make(640, 580);
      WCX = WCV.getContext('2d');
      GRAIN = bakeGrain();
      GROUND = bakeGround();
      const seg = (w, h) => G.spline([[-w * 0.5, -h * 0.4], [w * 0.1, -h * 0.52], [w * 0.5, -h * 0.36], [w * 0.62, 0], [w * 0.48, h * 0.4], [w * 0.05, h * 0.46], [-w * 0.44, h * 0.32], [-w * 0.2, 0]], 5, true);
      CARA = bakeDab(G.spline([[-46, 8], [-42, -14], [-10, -21], [24, -17], [44, -8], [50, 2], [34, 12], [0, 18], [-34, 17]], 5, true), 0.36, 3, G.quad([-40, 3], [0, -2], [40, -4], 10));
      SEGS = [0, 1, 2, 3, 4].map((i) => bakeDab(seg(25 - i * 1.5, 36 - i * 2.6), 0.36 - i * 0.025, 10 + i));
      TAILD = bakeDab([[2, -4], [-14, -16], [-30, -12], [-24, -2], [-32, 6], [-24, 14], [-12, 14], [2, 4]], 0.5, 20);
      SPOT = bakeDab(G.spline([[-13, 2], [-6, -5], [8, -6], [14, -1], [6, 5], [-8, 5]], 4, true), 0.7, 21);
      BLOOM = C.make(256, 256);
      const bx = BLOOM.getContext('2d'), bi = bx.createImageData(256, 256);
      for (let i = 0; i < 256 * 256; i++) {
        const px = (i % 256) - 128, py = ((i / 256) | 0) - 128, an = Math.atan2(py, px);
        const rr = Math.hypot(px, py) / 118 + (PEL.fbm(Math.cos(an) * 1.6 + 3, Math.sin(an) * 1.6 + 3, 3, 4) - 0.5) * 0.55;
        const inner = (0.025 + 0.035 * PEL.fbm(px * 0.03, py * 0.03, 3, 9)) * M.clamp((0.9 - rr) / 0.12);
        const rim = Math.exp(-Math.pow((rr - 0.86) / 0.05, 2)) * 0.06;
        bi.data[i * 4] = 24; bi.data[i * 4 + 1] = 19; bi.data[i * 4 + 2] = 15; bi.data[i * 4 + 3] = Math.min(255, (inner + rim) * 255);
      }
      bx.putImageData(bi, 0, 0);
      const bl2 = C.make(256, 256), b2x = bl2.getContext('2d'); b2x.filter = 'blur(2px)'; b2x.drawImage(BLOOM, 0, 0); BLOOM = bl2;
      CHARS = bakeChars();
      SEAL = bakeSeal('鹈鹕老人', 240, { seed: 5 });
      LEAD = bakeSeal('在路上', 160, { seed: 8, oval: true });
    },
    render(ctx, t) {
      const st = this.start;
      ctx.save();
      ctx.drawImage(PAPER, 0, 0);
      ctx.globalCompositeOperation = 'multiply';
      // ---- ground strokes passing (the brush keeps riding)
      const scroll = 640 * t;
      const off = ((scroll % PW) + PW) % PW;
      for (let x = -off; x < W; x += PW) ctx.drawImage(GROUND, x, GTOP);
      // ---- the pelican: halo (wet bleed) + the strokes
      inkPelican(pelPose(t, st));
      ctx.save();
      ctx.filter = 'blur(3px)';
      ctx.globalAlpha = 0.5;
      ctx.drawImage(PCV, AX - OX, AY - OY);
      ctx.restore();
      ctx.drawImage(PCV, AX - OX, AY - OY);
      // ---- stink lines (3.3 → fade by 5.2)
      if (t > 3.25 && t < 5.4) {
        const grow = M.smooth(3.25, 3.7, t), fade = 1 - M.smooth(4.4, 5.3, t);
        for (let k = 0; k < 3; k++) {
          const x0 = 990 + k * 38, line = [];
          for (let j = 0; j <= 24; j++) { const u = j / 24; line.push([x0 + Math.sin(u * 9 + k * 1.3 + t * 3) * (6 + u * 8), 448 - k * 6 - u * (190 + k * 20)]); }
          const part = G.partial(line, grow);
          if (part.length > 1) dry(ctx, part, 7, 0.42 * fade, { seed: 90 + k, n: 4, d0: 0.1, d1: 0.55 });
        }
      }
      // ---- shrimp
      for (let i = 0; i < SH.length; i++) {
        const s = shrimpState(i, t);
        if (!s) continue;
        if (s.bloom) {
          const R = (70 + 110 * s.bloom) * s.s;
          ctx.globalAlpha = 0.8 * Math.min(1, s.bloom * 3);
          ctx.drawImage(BLOOM, s.x - R - 20, s.y - R + 10, R * 2, R * 2);
          ctx.globalAlpha = 1;
        }
        shrimp(ctx, s, t);
      }
      // ---- inscription, written stroke by stroke (bands, top→bottom, left→right)
      if (t > 4.7) {
        const lead = M.smooth(4.72, 4.8, t);
        ctx.globalAlpha = lead;
        ctx.drawImage(LEAD, COL_X + 46, COL_Y - 6, 52, 52 * 1.0);
        ctx.globalAlpha = 1;
        CHARS.forEach((cv, k) => {
          const t0 = 4.8 + k * 0.21;
          if (t < t0) return;
          const y = COL_Y + k * CH - 18;
          for (let j = 0; j < 4; j++) {
            const u = M.clamp((t - t0 - j * 0.045) / 0.05);
            if (u <= 0) continue;
            ctx.save();
            ctx.beginPath(); ctx.rect(COL_X - 75, y + j * 37.5, 150 * u, 37.5 + 1); ctx.clip();
            ctx.drawImage(cv, COL_X - 75, y);
            ctx.restore();
          }
        });
      }
      // ---- the seal comes down
      if (t > 5.8) {
        const sz = 118, u = M.clamp((t - 5.8) / 0.2);
        const sc = t < 6.0 ? M.lerp(1.5, 1, E.inQuad(u)) : 1 + 0.05 * Math.exp(-(t - 6.0) * 12) * Math.sin((t - 6.0) * 50);
        ctx.save();
        ctx.translate(COL_X, COL_Y + 5 * CH + 72);
        ctx.scale(sc, sc);
        ctx.globalAlpha = t < 6.0 ? 0.15 + 0.6 * u * u : 0.95;
        ctx.drawImage(SEAL, -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
      ctx.restore();
    },
    cues: [
      { t: 1.2, sfx: 'swish' },
      { t: 3.6, sfx: 'pop' },
      { t: 4.8, sfx: 'scratch' },
      { t: 6.0, sfx: 'stamp' },
      { t: 7.2, sfx: 'bell' },
    ],
  });
})();
