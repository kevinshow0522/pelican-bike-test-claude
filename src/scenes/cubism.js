// ============================================================================
// 1912 · Analytic Cubism (Picasso & Braque, Paris).
// The pelican rides along the edge of a cubist still-life table: bottle of RHUM,
// stemmed glass, a hanging mirror broken into shards, a guitar, pipe, compotier,
// a LE JOURNAL papier collé, faux-bois wallpaper strips, stencilled letters and a
// trompe-l'œil nail. Everything is faceted planes + passage shading + short
// hatched oil strokes in ochre / umber / grey / muted green.
// Gag (deadpan logic): simultaneous viewpoints make round things square.
//   1.2 the pelican fractures into facets · 2.4–3.3 SQUARE wheels, 咯噔 ×4
//   3.6 two eyes on one side → double take in the mirror shards
//   4.8 rolls past the guitar, wing strums a chord · 6.0 shakes itself whole, POP
// ============================================================================
(function () {
  'use strict';
  const { M, E, G, C } = PEL;
  const W = 1920, H = 1080, AX = PEL.ANCHOR.x, GY = PEL.ANCHOR.y, TAU = Math.PI * 2;
  const V = 230, SQ = 68, R0 = 78; // ride speed, square half-side, round radius
  const BG_K = 0.45, BG_OFF = 100, BW = 3080; // background wall layer (parallax)
  const MOFF = 200, MW = 4480; // table / still-life layer (scroll 1:1)
  const OX = 260, OY = 610, PW = 670, PH = 660; // pelican offscreen (rig-local origin)

  // ------------------------------------------------------------- palette ---
  const WARM = ['#b89868', '#a88a5c', '#c8ad7c', '#9c8058', '#d2bc8e', '#b0956a', '#c2a271'];
  const COOL = ['#8e897a', '#a39e8c', '#7a7a66', '#6c6a58', '#b4ae98', '#858a72', '#969a80'];
  const DARK = ['#5e4a34', '#4a3a2a', '#6c5840', '#54483a', '#3f3426'];
  const UMB = [52, 38, 26], CRM = [238, 226, 196];
  const CP = {
    body: '#ebe0c2', bodyShade: '#c4b28c', tail: '#d6c7a2', wing: '#d2c29c', wingtip: '#4a3c2b', featherLine: '#7a6748',
    neck: '#e8dcbc', head: '#ece1c4', crest: '#cdb98c',
    beak: '#c99f56', beakLine: '#6b4c2a', beakTip: '#9c5f32', pouch: '#b98c52', pouchLine: '#76522f',
    thigh: '#ddd0ae', thighFar: '#9e8c68', leg: '#a86a40', legFar: '#7e5032', foot: '#a86a40', footFar: '#7e5032',
    eyeWhite: '#ebe2c8', pupil: '#1f1812', glint: '#f6efdc', lid: '#cdbb92', eyeLine: '#1f1812',
    frame: '#59624c', bar: '#3f3529', saddle: '#4b3a29', crank: '#3a3027', crankFar: '#2e261e', pedal: '#2e261e',
    pedalFar: '#251e17', chainring: '#5c4e3c', chain: '#4b3f31', bell: '#b89c56', hub: '#3a3027', fish: '#8e977a',
  };
  const MODEL = { body: 1, neck: 1, head: 1, wing: 1, tail: 1, pouch: 1, beak: 1, thigh: 1, fish: 1, crest: 1 };
  const NO_LINE = { bodyShade: 1, glint: 1, pupil: 1, featherLine: 1 };

  // --------------------------------------------------------------- utils ---
  const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  function area(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
  function centroid(p) { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } return [x / p.length, y / p.length]; }
  function split(poly, px, py, nx, ny) {
    const A = [], B = [], L = poly.length;
    for (let i = 0; i < L; i++) {
      const a = poly[i], b = poly[(i + 1) % L];
      const da = (a[0] - px) * nx + (a[1] - py) * ny, db = (b[0] - px) * nx + (b[1] - py) * ny;
      if (da <= 0) A.push(a);
      if (da >= 0) B.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
        const k = da / (da - db), q = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
        A.push(q); B.push(q);
      }
    }
    return [A, B];
  }
  function pickAng(rng) {
    const r = rng();
    if (r < 0.34) return Math.PI / 2 + (rng() - 0.5) * 0.35;
    if (r < 0.5) return (rng() - 0.5) * 0.3;
    if (r < 0.75) return 0.55 + rng() * 0.45;
    return -0.55 - rng() * 0.45;
  }
  // recursive "shatter" of a convex polygon into cubist facets
  function shatter(poly, rng, minArea, maxDepth) {
    const out = [];
    (function rec(p, d) {
      const ar = area(p);
      if (d >= maxDepth || ar < minArea * (0.6 + rng() * 0.8)) { out.push(p); return; }
      const bb = G.bounds(p), c = centroid(p);
      for (let tries = 0; tries < 4; tries++) {
        const ang = pickAng(rng);
        const px = c[0] + (rng() - 0.5) * bb.w * 0.5, py = c[1] + (rng() - 0.5) * bb.h * 0.5;
        const [a, b] = split(p, px, py, -Math.sin(ang), Math.cos(ang));
        if (a.length >= 3 && b.length >= 3 && area(a) > ar * 0.18 && area(b) > ar * 0.18) { rec(a, d + 1); rec(b, d + 1); return; }
      }
      out.push(p);
    })(poly, 0);
    return out;
  }
  // passage: a gradient that darkens (or lightens) a facet from one of its edges
  function edgeGrad(c, poly, rng, col, a, reach) {
    const L = poly.length, cen = centroid(poly);
    const i = Math.floor(rng() * L), A = poly[i], B = poly[(i + 1) % L];
    let nx = A[1] - B[1], ny = B[0] - A[0];
    const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
    if ((cen[0] - mx) * nx + (cen[1] - my) * ny < 0) { nx = -nx; ny = -ny; }
    let depth = 1;
    for (const q of poly) depth = Math.max(depth, (q[0] - mx) * nx + (q[1] - my) * ny);
    const g = c.createLinearGradient(mx, my, mx + nx * depth, my + ny * depth);
    g.addColorStop(0, rgba(col, a));
    g.addColorStop(M.clamp(reach || 0.35 + rng() * 0.4, 0.1, 0.95), rgba(col, 0));
    g.addColorStop(1, rgba(col, 0));
    return { g, edge: i };
  }
  function fillPoly(c, pts, col) { C.path(c, pts, true); c.fillStyle = col; c.fill(); }
  // charcoal / paint line with tapered ends
  function charLine(c, a, b, w, col, seed, k0 = 0, k1 = 1) {
    const p0 = M.mix2(a, b, k0), p1 = M.mix2(a, b, k1);
    if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < 4) return;
    const pts = [];
    for (let i = 0; i <= 6; i++) pts.push(M.mix2(p0, p1, i / 6));
    C.brush(c, pts, w, col, { taper: 0.18, seed, rough: 0.4 });
  }
  function charCurve(c, pts, w, col, seed) { if (pts.length > 1) C.brush(c, pts, w, col, { taper: 0.12, seed, rough: 0.35 }); }
  // short hatched oil strokes whose colour is sampled from what is already painted
  function hatch(c, w, h, facets, rng, o) {
    const data = c.getImageData(0, 0, w, h).data;
    c.save();
    c.lineCap = 'butt';
    for (const F of facets) {
      const bb = G.bounds(F.poly);
      const n = Math.round(((bb.w * bb.h) / (o.sp * o.sp)) * o.dens);
      const base = F.sang;
      for (let k = 0; k < n; k++) {
        const x = bb.x0 + rng() * bb.w, y = bb.y0 + rng() * bb.h;
        if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
        if (!G.pointInPoly(x, y, F.poly)) continue;
        const idx = ((y | 0) * w + (x | 0)) * 4;
        if (data[idx + 3] < 250) continue;
        let kk = 1 + (rng() - 0.5) * o.jit;
        if (rng() < o.lp) kk += o.lb;
        const r = Math.min(255, data[idx] * kk), g = Math.min(255, data[idx + 1] * kk), b = Math.min(255, data[idx + 2] * kk * 0.98);
        const len = o.len * (0.6 + rng() * 0.8), a = base + (rng() - 0.5) * 0.3;
        const ca = (Math.cos(a) * len) / 2, sa = (Math.sin(a) * len) / 2;
        c.strokeStyle = `rgba(${r | 0},${g | 0},${b | 0},${o.alpha})`;
        c.lineWidth = o.w * (0.65 + rng() * 0.7);
        c.beginPath(); c.moveTo(x - ca, y - sa); c.lineTo(x + ca, y + sa); c.stroke();
      }
    }
    c.restore();
  }
  function strokeAng(rng) { const r = rng(); return r < 0.55 ? 0.75 + (rng() - 0.5) * 0.5 : r < 0.8 ? -0.8 + (rng() - 0.5) * 0.4 : Math.PI / 2 + (rng() - 0.5) * 0.3; }
  // stencilled capitals with bridges + dry-brush breaks
  function stencil(c, str, x, y, size, rot, col, alpha, seed) {
    const font = `700 ${size}px "Noto Serif SC", serif`;
    const tmp = C.make(size * str.length * 0.95 + 60, size * 1.5), t = tmp.getContext('2d');
    t.font = font; t.textBaseline = 'middle'; t.fillStyle = col;
    t.fillText(str, 30, tmp.height / 2);
    t.globalCompositeOperation = 'destination-out';
    const my = tmp.height / 2;
    t.fillRect(0, my - size * 0.03, tmp.width, size * 0.055);
    let cx = 30;
    for (const ch of str) {
      const cw = t.measureText(ch).width;
      if ('OQDBPRAÉCGU0469'.includes(ch)) t.fillRect(cx + cw * 0.47, my - size * 0.5, size * 0.05, size * 0.28);
      cx += cw;
    }
    const r = PEL.rng(seed);
    for (let i = 0; i < size * 1.4; i++) {
      t.globalAlpha = 0.25 + r() * 0.6;
      t.fillRect(r() * tmp.width, r() * tmp.height, 2 + r() * size * 0.12, 1 + r() * 3);
    }
    c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = alpha; c.drawImage(tmp, -30, -tmp.height / 2); c.restore();
  }
  // printed faux-bois (wood-grain wallpaper / comb-grained paint)
  function fauxBois(w, h, seed, base, grain, vertical) {
    const cv = C.make(w, h), x = cv.getContext('2d'), img = x.createImageData(w, h), d = img.data;
    const b = hexRgb(base), g = hexRgb(grain), r = PEL.rng(seed);
    const knots = [];
    for (let i = 0; i < Math.max(1, (w * h) / 60000); i++) knots.push([r() * w, r() * h, 18 + r() * 30]);
    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        const u = vertical ? px : py, v = vertical ? py : px;
        let s = u * 0.085 + PEL.noise(u * 0.01, v * 0.0028, seed) * 5.5 + PEL.noise(u * 0.05, v * 0.012, seed + 3) * 0.7;
        for (const k of knots) {
          const dx = (px - k[0]) / (vertical ? 1 : 3.2), dy = (py - k[1]) / (vertical ? 3.2 : 1);
          s += 3.2 * Math.exp(-(dx * dx + dy * dy) / (k[2] * k[2]));
        }
        const f = s - Math.floor(s);
        let k = f < 0.13 ? 0.95 : f < 0.22 ? 0.45 : f < 0.3 ? 0.12 : 0;
        k = M.clamp(k + (PEL.hash(px, py, seed) - 0.5) * 0.12);
        const i = (py * w + px) * 4;
        d[i] = b[0] + (g[0] - b[0]) * k; d[i + 1] = b[1] + (g[1] - b[1]) * k; d[i + 2] = b[2] + (g[2] - b[2]) * k; d[i + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    return cv;
  }

  // ------------------------------------------------------------- motion ----
  const flopEase = (p) => Math.pow(p, 1.6);
  function flop(u) {
    const k = Math.floor(u), ph = u - k, psi = (Math.PI / 2) * flopEase(ph);
    return {
      k, ph, psi,
      dx: 2 * SQ * k + SQ - SQ * Math.SQRT2 * Math.cos(Math.PI / 4 + psi),
      ang: (Math.PI / 2) * k + psi,
      h: SQ * Math.SQRT2 * Math.sin(Math.PI / 4 + psi),
    };
  }
  // square-wheel state: dx = world advance since t=2.1
  function sqState(t) {
    if (t < 2.1) return null;
    if (t < 3.3) { const f = flop((t - 2.4) / 0.3); return { dx: f.dx + 2 * SQ, ang: f.ang, h: f.h }; }
    if (t < 4.2) return { dx: 8 * SQ, ang: 1.5 * Math.PI, h: SQ };
    if (t < 5.4) { const f = flop((t - 4.2) / 0.6); return { dx: 8 * SQ + f.dx, ang: 1.5 * Math.PI + f.ang, h: f.h }; }
    return { dx: 12 * SQ, ang: 2.5 * Math.PI, h: SQ };
  }
  function X(t) {
    if (t < 2.1) return V * t;
    if (t < 6.0) return V * 2.1 + sqState(t).dx;
    const X6 = V * 2.1 + 12 * SQ, tau = t - 6.0;
    return tau < 0.4 ? X6 + (V * tau * tau) / 0.8 : X6 + V * 0.2 + V * (tau - 0.4);
  }
  const sqAmt = (t) => (t < 5.96 ? M.smooth(2.1, 2.3, t) : 1 - M.smooth(5.96, 6.08, t));
  function hubH(t) { const s = sqState(t); return s ? M.lerp(R0, s.h, sqAmt(t)) : R0; }
  // crank time warp: stuck 3.3–4.2, half speed on the slow flops, catches up by 8.4
  const CRANK_K = [[-3, -3], [3.3, 3.3], [4.2, 3.3], [5.4, 3.9], [6.0, 3.9], [8.4, 8.4], [14, 14]];
  const tc = (t) => M.keys(t, CRANK_K, E.linear);
  const LAND = [[2.4, 11], [2.7, 11], [3.0, 11], [3.3, 11], [4.8, 7], [5.4, 7]];
  function jolt(t) {
    let s = 0;
    for (const [l, a] of LAND) if (t >= l && t < l + 0.6) { const u = t - l; s += a * Math.exp(-u * 9) * Math.sin(u * 30); }
    return s;
  }
  function fracture(t) {
    if (t < 1.05) return 0;
    if (t < 1.4) return E.outBack(M.inv(1.05, 1.4, t), 2.2);
    if (t < 5.95) return 1;
    return 1 - E.outBack(M.inv(5.95, 6.1, t), 2.6);
  }
  const shakeAmt = (t) => M.smooth(5.5, 5.62, t) * (1 - M.smooth(5.9, 5.98, t));
  const HAND_GRIP = [114, -224], HAND_OUT = [236, -238];
  function pose(t, start) {
    const o = { x: 0, y: 0, s: 1, bike: 'safety', fish: 'stale' };
    o.crank = PEL.crankAt(start + tc(t));
    o.wheel = o.crank * 2.1;
    o.eye = 'open';
    o.look = [0.25, 0.05];
    if (t > 1.12 && t < 1.85) { o.eye = 'wide'; o.look = [-0.3, 0.8]; }
    if (t > 2.32 && t < 3.08) { o.eye = 'half'; o.look = [0.2, 0.6]; }
    for (const [l] of LAND) if (t > l - 0.02 && t < l + 0.07) o.blink = 1;
    if (t >= 3.08 && t < 3.34) o.look = [1, -0.8];
    if (t >= 3.34 && t < 3.56) o.look = [0.2, 0.15];
    const snap = E.outBack(M.inv(3.56, 3.68, t), 2.5) * (1 - E.inOutCubic(M.inv(4.3, 4.6, t)));
    if (t >= 3.56 && t < 4.4) { o.eye = 'wide'; o.look = [1, -0.9]; }
    if (t > 4.02 && t < 4.09) o.blink = 1;
    o.headTilt = -0.22 * snap + 0.05 * M.smooth(3.08, 3.2, t) * (1 - M.smooth(3.3, 3.4, t)) * -1;
    o.neck = 0.38 * snap;
    o.beakOpen = 0.3 * snap * (1 - M.smooth(3.9, 4.3, t));
    // strum: wing held out as the guitar slides underneath
    if (t > 4.4 && t < 5.25) {
      const k = E.inOutCubic(M.inv(4.4, 4.6, t)) * (1 - E.inOutCubic(M.inv(4.95, 5.2, t)));
      const dip = 10 * M.pulse(t, 4.76, 0.08);
      o.hand = [M.lerp(HAND_GRIP[0], HAND_OUT[0], k), M.lerp(HAND_GRIP[1], HAND_OUT[1], k) + dip];
      o.look = [0.9, 0.7];
      if (t > 4.8 && t < 5.25) o.eye = 'happy';
    }
    // the big shake
    const sh = shakeAmt(t);
    if (sh > 0) {
      o.headTilt += 0.2 * Math.sin(t * 58) * sh;
      o.lean = 0.07 * Math.sin(t * 47 + 1) * sh;
      o.eye = 'closed';
      o.beakOpen = 0.15 * sh;
    }
    if (t >= 5.98 && t < 6.35) { o.eye = 'wide'; o.look = [0.2, 0.4]; }
    // pedal hard to make up the lost time
    o.lean = (o.lean || 0) + 0.06 * M.smooth(6.1, 6.5, t) * (1 - M.smooth(8.1, 8.7, t));
    if (t > 6.6 && t < 8.3) o.eye = t > 7.2 && t < 7.8 ? 'happy' : 'open';
    o.bell = t > 7.2 && t < 7.95 ? 1 - (t - 7.2) / 0.75 : 0;
    o.wing = 0.16 * M.pulse(t, 7.16, 0.16);
    return o;
  }

  // ----------------------------------------------------------- caches ------
  let BG, MID, FG, TEX, PSC, PSX, FPC, FPX, PF, SHARDS, TOC, PHATCH;
  const MIR = { x: 2357, y: 250, rx: 150, ry: 168 };
  const GTR = { x: 2195, y: 600, th: 0.19 }; // guitar axis point at strum height + tilt
  const gU = [-Math.sin(GTR.th), -Math.cos(GTR.th)], gP = [Math.cos(GTR.th), -Math.sin(GTR.th)];
  const gPt = (s, off) => [GTR.x + gU[0] * s + gP[0] * off, GTR.y + gU[1] * s + gP[1] * off];

  // -------------------------------------------------- background wall ------
  function bgColor(rng, y) {
    const r = rng();
    if (y < 330) return r < 0.58 ? rng.pick(COOL) : r < 0.88 ? rng.pick(WARM) : rng.pick(DARK);
    if (y < 650) return r < 0.55 ? rng.pick(WARM) : r < 0.82 ? rng.pick(COOL) : rng.pick(DARK);
    return r < 0.4 ? rng.pick(DARK) : rng.pick(WARM);
  }
  function paintFacets(c, facets, rng, colorFn, dk, lt) {
    for (const F of facets) {
      const cen = centroid(F.poly);
      F.col = colorFn(rng, cen[1], cen[0]);
      fillPoly(c, F.poly, F.col);
      const g1 = edgeGrad(c, F.poly, rng, UMB, dk[0] + rng() * dk[1]);
      C.path(c, F.poly, true); c.fillStyle = g1.g; c.fill();
      if (rng() < 0.75) { const g2 = edgeGrad(c, F.poly, rng, CRM, lt[0] + rng() * lt[1]); c.fillStyle = g2.g; c.fill(); }
      F.sang = strokeAng(rng);
    }
  }
  function facetLines(c, facets, rng, pDark, pLight, wMul) {
    for (const F of facets) {
      const L = F.poly.length;
      for (let i = 0; i < L; i++) {
        const a = F.poly[i], b = F.poly[(i + 1) % L], r = rng();
        const k0 = rng() * 0.35, k1 = 0.6 + rng() * 0.4;
        if (r < pDark) charLine(c, a, b, (2 + rng() * 3.5) * wMul, `rgba(40,29,20,${0.5 + rng() * 0.4})`, rng() * 99, k0, k1);
        else if (r < pDark + pLight) charLine(c, a, b, (1.5 + rng() * 2.5) * wMul, `rgba(236,224,192,${0.35 + rng() * 0.35})`, rng() * 99, k0, k1);
      }
    }
  }
  function newspaper(w, h, seed) {
    const cv = C.make(w, h), c = cv.getContext('2d'), r = PEL.rng(seed);
    // torn on the left/bottom, scissor-cut on the right/top
    const poly = [[6, 4], [w - 8, 10], [w - 4, h - 30]];
    for (let x = w - 4; x > 6; x -= 9 + r() * 10) poly.push([x, h - 24 + (r() - 0.5) * 14]);
    for (let y = h - 26; y > 6; y -= 8 + r() * 10) poly.push([8 + (r() - 0.5) * 12, y]);
    c.save(); C.path(c, poly, true); c.clip();
    c.fillStyle = '#ddd2b2'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${150 + r() * 40},${120 + r() * 30},70,${r() * 0.08})`; c.beginPath(); c.arc(r() * w, r() * h, 2 + r() * 26, 0, TAU); c.fill(); }
    const ink = '#2a221a';
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.font = `900 ${Math.round(w * 0.135)}px "Noto Serif SC", serif`;
    c.fillText('LE JOURNAL', w / 2, h * 0.2);
    c.fillRect(18, h * 0.235, w - 36, 3); c.fillRect(18, h * 0.25, w - 36, 1.2);
    c.font = `400 ${Math.round(w * 0.025)}px "Noto Serif SC", serif`;
    c.fillText('PARIS · MARDI 12 NOVEMBRE 1912 · 5 CENTIMES · 鱼的新鲜度 13%', w / 2, h * 0.287);
    c.fillRect(18, h * 0.305, w - 36, 1.2);
    c.font = `900 ${Math.round(w * 0.105)}px "Noto Serif SC", serif`;
    c.fillText('鹈鹕仍在路上', w / 2, h * 0.45);
    c.font = `700 ${Math.round(w * 0.03)}px "Noto Serif SC", serif`;
    c.fillText('UN PÉLICAN À BICYCLETTE TRAVERSE SIX MILLE ANS', w / 2, h * 0.515);
    // columns of small text + a little engraving
    const words = 'Le livreur parti de la grotte il y a six mille ans serait aperçu hier rue Ravignan son poisson ne serait plus très frais selon les voisins du Bateau-Lavoir on attend toujours la livraison '.split(' ');
    c.textAlign = 'left';
    c.font = `400 ${Math.max(8, Math.round(w * 0.021))}px "Noto Serif SC", serif`;
    const colW = (w - 60) / 3;
    for (let col = 0; col < 3; col++) {
      const x0 = 20 + col * (colW + 10);
      if (col > 0) c.fillRect(x0 - 6, h * 0.55, 0.8, h * 0.42);
      for (let y = h * 0.575, li = 0; y < h - 8; y += w * 0.026, li++) {
        if (col === 1 && y > h * 0.6 && y < h * 0.82) continue;
        let s = '';
        while (c.measureText(s).width < colW - 14) s += words[(li * 7 + col * 13 + s.length) % words.length] + ' ';
        c.globalAlpha = 0.78; c.fillText(s, x0, y); c.globalAlpha = 1;
      }
    }
    // engraving: pelican on a bicycle (a newspaper woodcut, cross-hatched)
    const ex = 20 + colW + 14, ey = h * 0.605, ew = colW - 8, eh = h * 0.2;
    c.strokeStyle = ink; c.lineWidth = 1; c.strokeRect(ex, ey, ew, eh);
    c.save(); c.beginPath(); c.rect(ex, ey, ew, eh); c.clip();
    for (let i = -eh; i < ew; i += 3) { c.globalAlpha = 0.35; c.beginPath(); c.moveTo(ex + i, ey + eh); c.lineTo(ex + i + eh, ey); c.stroke(); }
    c.globalAlpha = 1;
    PEL.pelican.draw(c, { x: ex + ew * 0.42, y: ey + eh * 0.93, s: eh / 520, crank: 0.7, fish: 'x' }, { fillOverride: ink });
    c.restore();
    c.restore();
    return cv;
  }
  function nail(c, x, y) {
    // Braque's trompe-l'œil nail and its cast shadow
    c.save();
    c.fillStyle = 'rgba(40,28,18,0.35)';
    c.beginPath(); c.moveTo(x + 6, y + 4); c.lineTo(x + 30, y + 58); c.lineTo(x + 38, y + 54); c.lineTo(x + 14, y); c.closePath(); c.fill();
    const g = c.createLinearGradient(x - 4, 0, x + 6, 0);
    g.addColorStop(0, '#5a5248'); g.addColorStop(0.45, '#d8d0bc'); g.addColorStop(1, '#4a4238');
    c.fillStyle = g; c.fillRect(x - 3.5, y, 8, 46);
    c.beginPath(); c.moveTo(x - 3.5, y + 46); c.lineTo(x + 0.5, y + 56); c.lineTo(x + 4.5, y + 46); c.fill();
    const g2 = c.createRadialGradient(x - 3, y - 3, 1, x, y, 13);
    g2.addColorStop(0, '#efe8d6'); g2.addColorStop(0.6, '#8c8476'); g2.addColorStop(1, '#3e372e');
    c.fillStyle = g2; c.beginPath(); c.ellipse(x + 0.5, y, 13, 5.5, 0, 0, TAU); c.fill();
    c.restore();
  }
  function trebleStaff(c, x, y, w, rot, seed) {
    c.save(); c.translate(x, y); c.rotate(rot);
    fillPoly(c, [[-14, -26], [w + 12, -30], [w + 16, 70], [-10, 76]], '#d8cca8');
    const r = PEL.rng(seed);
    for (let i = 0; i < 5; i++) charLine(c, [0, i * 11], [w, i * 11 - 2], 1.6, 'rgba(40,30,20,0.85)', i);
    // treble clef (one continuous brushed curve)
    const clef = G.spline([[22, 52], [16, 58], [10, 50], [18, 40], [30, 38], [32, 22], [18, 14], [12, 2], [22, -12], [28, -20], [24, -24], [18, -14], [20, 30], [22, 62], [16, 70], [10, 64]], 6);
    charCurve(c, clef, 3.2, 'rgba(36,26,18,0.95)', 3);
    for (let i = 0; i < 5; i++) {
      const nx = 60 + i * (w - 80) / 4, ny = (r() * 6 | 0) * 5.5 - 4;
      c.fillStyle = '#2a2018'; c.beginPath(); c.ellipse(nx, ny, 6.5, 4.6, -0.4, 0, TAU); c.fill();
      charLine(c, [nx + 6, ny], [nx + 6, ny - 32], 2, '#2a2018', i);
    }
    c.restore();
  }
  function buildBG(rng) {
    const cv = C.make(BW, H), c = cv.getContext('2d');
    c.fillStyle = '#8a7a60'; c.fillRect(0, 0, BW, H);
    const facets = shatter([[0, 0], [BW, 0], [BW, H], [0, H]], rng, 42000, 12).map((poly) => ({ poly }));
    paintFacets(c, facets, rng, bgColor, [0.3, 0.28], [0.16, 0.2]);
    // long structural lines of the "scaffolding"
    for (let i = 0; i < 12; i++) {
      const x = rng() * BW, y = rng() * H * 0.8, a = pickAng(rng), L = 300 + rng() * 600;
      const p0 = [x - Math.cos(a) * L / 2, y - Math.sin(a) * L / 2], p1 = [x + Math.cos(a) * L / 2, y + Math.sin(a) * L / 2];
      const g = c.createLinearGradient(p0[0], p0[1], p1[0], p1[1]);
      g.addColorStop(0, 'rgba(40,28,18,0)'); g.addColorStop(0.5, 'rgba(40,28,18,0.32)'); g.addColorStop(1, 'rgba(40,28,18,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.lineTo(p1[0] + 34 * Math.sin(a), p1[1] - 34 * Math.cos(a)); c.lineTo(p0[0] + 34 * Math.sin(a), p0[1] - 34 * Math.cos(a)); c.fill();
    }
    hatch(c, BW, H, facets, rng, { sp: 7.2, dens: 0.95, len: 10, w: 7, jit: 0.16, lp: 0.12, lb: 0.17, alpha: 0.58 });
    c.fillStyle = 'rgba(66,50,34,0.2)'; c.fillRect(0, 0, BW, H);
    // papier collé: faux-bois strips, sheet music, LE JOURNAL
    const strips = [[300, -10, 120, 560, 0.03, 11], [1600, 110, 104, 600, -0.05, 12], [2600, -10, 132, 470, 0.025, 13]];
    for (const [x, y, w, h, rot, sd] of strips) {
      const fb = fauxBois(w, h, sd, '#b48c5a', '#6e4a2a', true);
      c.save(); c.translate(x, y); c.rotate(rot);
      c.shadowColor = 'rgba(30,20,10,0.35)'; c.shadowBlur = 6; c.shadowOffsetX = 3; c.shadowOffsetY = 3;
      c.drawImage(fb, 0, 0); c.restore();
    }
    trebleStaff(c, 1870, 400, 200, -0.12, 5);
    const np = newspaper(440, 320, 21);
    c.save(); c.translate(2190, 120); c.rotate(-0.06);
    c.shadowColor = 'rgba(30,20,10,0.4)'; c.shadowBlur = 7; c.shadowOffsetX = 4; c.shadowOffsetY = 4;
    c.drawImage(np, 0, 0); c.restore();
    // a torn scrap of the same paper elsewhere: "JOU"
    const scrap = newspaper(440, 320, 22);
    c.save(); c.translate(640, 170); c.rotate(0.09); C.path(c, [[0, 0], [150, 8], [140, 96], [10, 104]], true); c.clip(); c.drawImage(scrap, -10, -18); c.restore();
    // charcoal lines drawn over everything, collage included
    facetLines(c, facets, rng, 0.15, 0.07, 1);
    // stencils
    stencil(c, 'JOU', 430, 300, 118, -0.04, '#2e241a', 0.9, 1);
    stencil(c, 'BAL', 1160, 520, 96, 0.03, '#ebdcb6', 0.85, 2);
    stencil(c, '10,40', 880, 640, 58, 0.0, '#2e241a', 0.8, 3);
    stencil(c, 'PÉLICAN', 2640, 110, 64, -0.08, '#2e241a', 0.9, 4);
    stencil(c, 'ANS', 1720, 260, 70, 0.06, '#e8d8b0', 0.8, 5);
    stencil(c, '6000', 2050, 560, 74, -0.03, '#2e241a', 0.75, 6);
    nail(c, 780, 64);
    nail(c, 2470, 470);
    return cv;
  }

  // -------------------------------------------------- still-life table -----
  function bottle(c, x, y, pass, rng) {
    const prof = [[0, 60], [270, 60], [318, 50], [348, 26], [356, 20], [438, 19], [444, 24], [460, 24], [468, 19]];
    const R = prof.map(([h, w]) => [x + w, y - h]);
    const L = prof.map(([h, w]) => [x - w + 6, y - h - 20]).reverse();
    const sil = R.concat(L);
    if (pass === 'paint') {
      fillPoly(c, sil, '#7a7e64');
      const planes = [[[x - 60, y + 4], [x + 8, y + 4], [x + 8, y - 600], [x - 60, y - 600]], [[x + 8, y + 4], [x + 70, y + 4], [x + 70, y - 240], [x + 8, y - 140]]];
      const cols = ['#5c604a', '#8c9076'];
      c.save(); C.path(c, sil, true); c.clip();
      planes.forEach((p, i) => { fillPoly(c, p, cols[i]); const g = edgeGrad(c, p, rng, i ? CRM : UMB, 0.45); c.fillStyle = g.g; C.path(c, p, true); c.fill(); });
      // vertical glass highlights
      c.fillStyle = 'rgba(232,226,200,0.55)'; c.fillRect(x + 26, y - 300, 9, 270);
      c.fillStyle = 'rgba(232,226,200,0.3)'; c.fillRect(x - 40, y - 330, 5, 220);
      // label
      c.restore();
      const lab = [[x - 56, y - 216], [x + 58, y - 206], [x + 56, y - 96], [x - 58, y - 108]];
      fillPoly(c, lab, '#d8c9a2');
      c.save(); C.path(c, lab, true); c.clip();
      const g = edgeGrad(c, lab, rng, UMB, 0.3); c.fillStyle = g.g; c.fill();
      c.restore();
      stencil(c, 'RHUM', x - 52, y - 160, 40, 0.06, '#2a2018', 0.92, 9);
    } else {
      charCurve(c, R, 3.5, 'rgba(36,26,18,0.85)', 1);
      charCurve(c, L.slice(0, 7), 2.5, 'rgba(36,26,18,0.7)', 2);
      // seen from above: mouth + shoulder ellipses
      charCurve(c, G.ellipse(x, y - 468, 20, 8, 0, 24), 2.5, 'rgba(36,26,18,0.9)', 3);
      charCurve(c, G.ellipse(x + 4, y - 300, 60, 22, 0.05, 36, Math.PI, TAU), 2.2, 'rgba(36,26,18,0.7)', 4);
      charCurve(c, G.ellipse(x, y, 60, 16, 0, 30, 0, Math.PI), 3, 'rgba(36,26,18,0.8)', 5);
    }
  }
  function wineGlass(c, x, y, pass, rng) {
    const rimY = y - 262, bowlB = y - 150;
    const bowlR = G.cubic([x + 64, rimY], [x + 66, rimY + 70], [x + 30, bowlB], [x + 7, bowlB + 8], 14);
    const bowlL = G.cubic([x - 7, bowlB + 8], [x - 30, bowlB], [x - 66, rimY + 70], [x - 64, rimY], 14);
    if (pass === 'paint') {
      fillPoly(c, bowlR.concat(bowlL), 'rgba(214,204,176,0.5)');
      fillPoly(c, G.ellipse(x, rimY, 64, 20, 0, 40), 'rgba(226,218,194,0.55)');
      fillPoly(c, [[x - 5, bowlB + 6], [x + 5, bowlB + 6], [x + 5, y - 10], [x - 5, y - 10]], 'rgba(200,190,160,0.75)');
      fillPoly(c, G.ellipse(x, y - 8, 52, 12, 0, 30), 'rgba(206,196,168,0.7)');
      c.fillStyle = 'rgba(246,240,222,0.7)'; c.fillRect(x + 34, rimY + 20, 6, 70);
    } else {
      const ink = 'rgba(36,26,18,0.85)';
      charCurve(c, bowlR, 3, ink, 1); charCurve(c, bowlL, 3, ink, 2);
      charCurve(c, G.ellipse(x, rimY, 64, 20, 0, 40), 2.6, ink, 3);
      charCurve(c, G.ellipse(x + 18, rimY - 14, 60, 34, 0.1, 40, Math.PI * 0.9, Math.PI * 2.1), 1.8, 'rgba(236,226,198,0.8)', 4);
      charLine(c, [x - 5, bowlB + 8], [x - 5, y - 10], 2, ink, 5); charLine(c, [x + 5, bowlB + 8], [x + 5, y - 10], 2, ink, 6);
      charCurve(c, G.ellipse(x, y - 8, 52, 12, 0, 30), 2.4, ink, 7);
      charCurve(c, bowlR.map(([px, py]) => [px + 20, py - 8]), 1.8, 'rgba(236,226,198,0.75)', 8);
    }
  }
  function tumbler(c, x, y, pass) {
    const p = [[x - 48, y - 190], [x + 48, y - 190], [x + 38, y], [x - 38, y]];
    if (pass === 'paint') {
      fillPoly(c, p, 'rgba(206,198,170,0.55)');
      for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? 'rgba(120,110,86,0.3)' : 'rgba(240,232,210,0.35)'; const u = i / 7, v = (i + 1) / 7; fillPoly(c, [[x - 48 + 96 * u, y - 190], [x - 48 + 96 * v, y - 190], [x - 38 + 76 * v, y], [x - 38 + 76 * u, y]], c.fillStyle); }
    } else {
      const ink = 'rgba(36,26,18,0.85)';
      charLine(c, p[0], p[3], 3, ink, 1); charLine(c, p[1], p[2], 3, ink, 2);
      charCurve(c, G.ellipse(x, y - 190, 48, 15, 0, 30), 2.6, ink, 3);
      charCurve(c, G.ellipse(x, y, 38, 10, 0, 20, 0, Math.PI), 2.6, ink, 4);
      for (let i = 1; i < 7; i++) charLine(c, [x - 48 + 96 * i / 7, y - 186], [x - 38 + 76 * i / 7, y - 4], 1.2, 'rgba(36,26,18,0.45)', 5 + i);
    }
  }
  function compotier(c, x, y, pass, rng) {
    const top = y - 230;
    if (pass === 'paint') {
      fillPoly(c, G.ellipse(x, top, 150, 46, 0, 40), '#cdbb90');
      fillPoly(c, G.ellipse(x, top + 4, 150, 110, 0, 30, 0, Math.PI), '#b9a477');
      fillPoly(c, [[x - 12, top + 100], [x + 12, top + 100], [x + 16, y - 14], [x - 16, y - 14]], '#a08a62');
      fillPoly(c, G.ellipse(x, y - 10, 74, 16, 0, 30), '#b29c70');
      // grapes heaped on the dish + a pear
      const r = PEL.rng(77);
      for (let i = 0; i < 26; i++) {
        const gx = x - 60 + r() * 120 - (i % 3) * 8, gy = top - 10 - r() * 70 + (i / 26) * 50;
        c.fillStyle = r() < 0.5 ? '#7f7a5e' : '#9a9272'; c.beginPath(); c.arc(gx, gy, 15, 0, TAU); c.fill();
        c.fillStyle = 'rgba(240,232,206,0.6)'; c.beginPath(); c.arc(gx - 5, gy - 5, 4, 0, TAU); c.fill();
      }
      fillPoly(c, G.spline([[x + 70, top - 10], [x + 96, top - 50], [x + 104, top - 100], [x + 120, top - 96], [x + 124, top - 50], [x + 140, top - 8]], 6, true), '#c4a868');
    } else {
      const ink = 'rgba(36,26,18,0.85)';
      charCurve(c, G.ellipse(x, top, 150, 46, 0, 40), 3, ink, 1);
      charCurve(c, G.ellipse(x, top + 4, 150, 110, 0, 30, 0, Math.PI), 3, ink, 2);
      charCurve(c, G.ellipse(x + 30, top + 10, 140, 70, 0.08, 30, 0.1, Math.PI - 0.2), 1.6, 'rgba(236,226,198,0.8)', 3);
      charCurve(c, G.ellipse(x, y - 10, 74, 16, 0, 30), 2.5, ink, 4);
      const r = PEL.rng(77);
      for (let i = 0; i < 26; i++) {
        const gx = x - 60 + r() * 120 - (i % 3) * 8, gy = top - 10 - r() * 70 + (i / 26) * 50;
        r(); charCurve(c, G.circle(gx, gy, 15, 14), 1.6, 'rgba(36,26,18,0.7)', i); r();
      }
    }
  }
  function pipe(c, x, y, pass) {
    const stem = G.cubic([x - 20, y - 42], [x - 80, y - 30], [x - 150, y - 34], [x - 210, y - 16], 16);
    if (pass === 'paint') {
      fillPoly(c, G.tube(stem, (u) => 16 - u * 7), '#4f3a28');
      fillPoly(c, [[x - 30, y - 90], [x + 30, y - 90], [x + 26, y - 6], [x - 22, y - 2]], '#5d4430');
      fillPoly(c, [[x - 30, y - 90], [x - 4, y - 90], [x - 2, y - 4], [x - 22, y - 2]], '#3f2e20');
      fillPoly(c, G.ellipse(x, y - 90, 30, 11, 0, 24), '#2a1f15');
      fillPoly(c, [[x - 218, y - 22], [x - 196, y - 26], [x - 194, y - 8], [x - 216, y - 6]], '#2a2018');
    } else {
      const ink = 'rgba(30,22,14,0.9)';
      charCurve(c, G.ellipse(x, y - 90, 30, 11, 0, 24), 2.5, ink, 1);
      charCurve(c, G.ellipse(x + 46, y - 120, 30, 30, 0, 24), 2, 'rgba(36,26,18,0.6)', 2); // bowl seen from above
      charCurve(c, stem.map(([a, b]) => [a, b - 9]), 1.6, 'rgba(236,226,198,0.6)', 3);
      charLine(c, [x + 30, y - 90], [x + 26, y - 6], 2.5, ink, 4);
    }
  }
  function guitar(c, pass, rng) {
    const hw = (s) => Math.max(
      s > -213 && s < -1 ? 108 * Math.sqrt(Math.max(0, 1 - ((s + 105) / 108) ** 2)) : 0,
      s > -29 && s < 139 ? 84 * Math.sqrt(Math.max(0, 1 - ((s - 55) / 84) ** 2)) : 0,
      s > -60 && s < 40 ? 68 : 0);
    const left = [], right = [];
    for (let s = -212; s <= 138; s += 7) left.push(gPt(s, -hw(s)));
    for (let s = 138; s >= -212; s -= 50) right.push(gPt(s, hw(s) + 6)); // the right half seen as straight planes
    right.push(gPt(-212, 8));
    const body = left.concat(right);
    const side = [gPt(-200, 60), gPt(120, 62), gPt(130, 94), gPt(-190, 116)].map(([x, y]) => [x + 50, y]);
    if (pass === 'paint') {
      fillPoly(c, side, '#6e5134');
      fillPoly(c, body, '#a8814c');
      c.save(); C.path(c, body, true); c.clip();
      const cuts = [[gPt(-300, 10), gPt(300, -40), gPt(300, 200), gPt(-300, 200)], [gPt(-40, -200), gPt(-10, 200), gPt(-200, 200), gPt(-220, -200)]];
      const cc = ['#8f6a3c', '#c29a62'];
      cuts.forEach((p, i) => { fillPoly(c, p, cc[i]); const g = edgeGrad(c, p, rng, i ? CRM : UMB, 0.5); C.path(c, p, true); c.fillStyle = g.g; c.fill(); });
      c.restore();
      // neck + headstock
      fillPoly(c, [gPt(130, -17), gPt(420, -15), gPt(420, 15), gPt(130, 17)], '#5a4330');
      fillPoly(c, [gPt(418, -22), gPt(500, -26), gPt(500, 26), gPt(418, 22)], '#46331f');
      // sound hole: frontal circle + the same hole seen at an angle
      const sh = gPt(50, 0);
      fillPoly(c, G.circle(sh[0], sh[1], 34, 32), '#271c12');
      fillPoly(c, G.ellipse(sh[0] + 30, sh[1] + 4, 16, 34, -GTR.th, 24), 'rgba(39,28,18,0.75)');
      // bridge
      fillPoly(c, [gPt(-146, -30), gPt(-146, 30), gPt(-160, 30), gPt(-160, -30)], '#2e2218');
    } else {
      const ink = 'rgba(32,22,14,0.9)';
      charCurve(c, left, 3.5, ink, 1);
      for (let i = 0; i < right.length - 1; i++) charLine(c, right[i], right[i + 1], 2.4, ink, 10 + i, 0, 1);
      charCurve(c, left.map(([x, y]) => [x + 10, y - 6]), 1.6, 'rgba(238,228,198,0.6)', 2);
      const sh = gPt(50, 0);
      charCurve(c, G.circle(sh[0], sh[1], 42, 36), 2, 'rgba(236,224,190,0.85)', 3);
      charCurve(c, G.circle(sh[0], sh[1], 47, 36), 1.4, 'rgba(36,26,18,0.7)', 4);
      for (let k = 0; k < 10; k++) { const s = 150 + k * 27 - k * k * 0.6; charLine(c, gPt(s, -15), gPt(s, 15), 1.4, 'rgba(226,212,170,0.8)', 20 + k); }
      for (let k = 0; k < 6; k++) { const p = gPt(430 + (k % 3) * 24, k < 3 ? -30 : 30); fillPoly(c, G.circle(p[0], p[1], 7, 12), '#2a1f15'); }
    }
  }
  function mirror(c, pass) {
    const { x, y, rx, ry } = MIR;
    if (pass === 'paint') {
      fillPoly(c, G.ellipse(x, y, rx + 26, ry + 26, 0, 60), '#5a4632');
      fillPoly(c, G.ellipse(x, y, rx + 14, ry + 14, 0, 60), '#a88a54');
      fillPoly(c, G.ellipse(x, y, rx, ry, 0, 60), '#a7a99c');
    } else {
      charCurve(c, G.ellipse(x, y, rx + 26, ry + 26, 0, 60), 3, 'rgba(32,22,14,0.85)', 1);
      charCurve(c, G.ellipse(x - 4, y - 4, rx + 18, ry + 18, 0, 60, Math.PI * 1.05, Math.PI * 1.6), 2.2, 'rgba(240,226,180,0.8)', 2);
      stencil(c, 'GLACE', x - 70, y + ry + 50, 34, -0.02, '#2a2018', 0.8, 12);
    }
  }
  function buildMirrorShards() {
    const { x, y, rx, ry } = MIR;
    let polys = [G.ellipse(x, y, rx, ry, 0, 60).slice(0, 60)];
    const cuts = [[x + 18, y, 1.38], [x, y - 30, 0.42], [x - 30, y + 60, -0.7]];
    for (const [px, py, a] of cuts) {
      const nx = -Math.sin(a), ny = Math.cos(a);
      const next = [];
      for (const p of polys) { const [A, B] = split(p, px, py, nx, ny); if (A.length > 2) next.push(A); if (B.length > 2) next.push(B); }
      polys = next;
    }
    const r = PEL.rng(55);
    return polys.map((poly, i) => {
      const cen = centroid(poly);
      return { poly, cen, ox: (cen[0] - x) * 0.55 + (r() - 0.5) * 40, oy: (cen[1] - y) * 0.4 + (r() - 0.5) * 30 + 20, s: 0.92 + r() * 0.2, rot: (r() - 0.5) * 0.22, tint: 0.12 + r() * 0.18, i };
    });
  }
  function buildMID(rng) {
    const cv = C.make(MW, H), c = cv.getContext('2d');
    c.translate(MOFF, 0);
    // tilted table top (seen from above and from the front at once)
    const top = [];
    for (let x = -MOFF; x <= MW - MOFF; x += 60) top.push([x, 628 + (PEL.fbm(x * 0.004, 1, 3, 9) - 0.5) * 70]);
    const band = top.concat([[MW - MOFF, 842], [-MOFF, 842]]);
    const tf = shatter([[-MOFF, 560], [MW - MOFF, 560], [MW - MOFF, 842], [-MOFF, 842]], rng, 30000, 10).map((poly) => ({ poly }));
    c.save(); C.path(c, band, true); c.clip();
    paintFacets(c, tf, rng, (r) => r.pick(['#b8a07a', '#c4ae84', '#a88e66', '#b29870', '#9a8262', '#ad9a78']), [0.22, 0.22], [0.16, 0.2]);
    c.restore();
    charCurve(c, top, 3, 'rgba(40,28,18,0.6)', 7);
    // apron: comb-grained faux bois, mouldings, drawer knobs
    const apron = fauxBois(MW, 150, 31, '#a77d4c', '#5e3d22', false);
    c.drawImage(apron, -MOFF, 846);
    c.fillStyle = '#e2d2a8'; c.fillRect(-MOFF, 838, MW, 6);
    c.fillStyle = '#3a2a1c'; c.fillRect(-MOFF, 844, MW, 5);
    c.fillStyle = '#4a3424'; c.fillRect(-MOFF, 992, MW, 8);
    c.fillStyle = '#c9a874'; c.fillRect(-MOFF, 989, MW, 3);
    c.fillStyle = '#33271c'; c.fillRect(-MOFF, 1000, MW, 80);
    for (let x = 600; x < MW - MOFF; x += 1200) {
      const g = c.createRadialGradient(x - 5, 916, 2, x, 920, 18);
      g.addColorStop(0, '#e8d2a0'); g.addColorStop(0.5, '#8a6438'); g.addColorStop(1, '#3a2614');
      c.fillStyle = g; c.beginPath(); c.arc(x, 920, 17, 0, TAU); c.fill();
      // turned table leg below
      const lx = x + 420;
      const leg = [[lx - 20, 1000], [lx + 20, 1000], [lx + 26, 1018], [lx + 14, 1036], [lx + 18, 1080], [lx - 18, 1080], [lx - 14, 1036], [lx - 26, 1018]];
      fillPoly(c, leg, '#5a4028');
      c.fillStyle = 'rgba(230,206,160,0.35)'; c.fillRect(lx - 6, 1004, 5, 76);
    }
    // the still life
    const objs = [
      (p) => compotier(c, 300, 806, p, rng),
      (p) => bottle(c, 1250, 806, p, rng),
      (p) => wineGlass(c, 1820, 808, p, rng),
      (p) => mirror(c, p),
      (p) => guitar(c, p, rng),
      (p) => pipe(c, 3250, 812, p),
      (p) => compotier(c, 3700, 806, p, rng),
      (p) => tumbler(c, 4060, 810, p),
    ];
    objs.forEach((f) => f('paint'));
    // hatch the table + objects (only where painted)
    const dirs = shatter([[-MOFF, 0], [MW - MOFF, 0], [MW - MOFF, H], [-MOFF, H]], rng, 26000, 12).map((poly) => ({ poly: poly.map(([x, y]) => [x + MOFF, y]), sang: strokeAng(rng) }));
    c.setTransform(1, 0, 0, 1, 0, 0);
    hatch(c, MW, H, dirs, rng, { sp: 7.2, dens: 0.9, len: 10, w: 6.5, jit: 0.16, lp: 0.12, lb: 0.17, alpha: 0.56 });
    c.translate(MOFF, 0);
    facetLines(c, tf, rng, 0.16, 0.08, 0.9);
    objs.forEach((f) => f('line'));
    return cv;
  }

  // ------------------------------------------- screen-fixed overlays ------
  function buildFG(rng) {
    const cv = C.make(W, H), c = cv.getContext('2d');
    const facets = shatter([[0, 0], [W, 0], [W, H], [0, H]], rng, 26000, 11).map((poly) => ({ poly }));
    for (const F of facets) {
      const [cx, cy] = centroid(F.poly);
      const e = ((cx - 930) / 1020) ** 2 + ((cy - 470) / 640) ** 2;
      const a = M.smooth(0.62, 1.25, e) * 0.62;
      if (a < 0.02) continue;
      c.globalAlpha = a;
      fillPoly(c, F.poly, rng.pick(rng() < 0.5 ? DARK : COOL));
      const g = edgeGrad(c, F.poly, rng, UMB, 0.6);
      C.path(c, F.poly, true); c.fillStyle = g.g; c.fill();
      const ang = strokeAng(rng), bb = G.bounds(F.poly);
      c.lineCap = 'butt';
      for (let k = 0; k < (bb.w * bb.h) / 140; k++) {
        const x = bb.x0 + rng() * bb.w, y = bb.y0 + rng() * bb.h;
        if (!G.pointInPoly(x, y, F.poly)) continue;
        const v = 60 + rng() * 90, L = 8 + rng() * 10;
        c.strokeStyle = `rgba(${v + 20},${v + 8},${v - 10},0.5)`; c.lineWidth = 4 + rng() * 3;
        c.beginPath(); c.moveTo(x - Math.cos(ang) * L, y - Math.sin(ang) * L); c.lineTo(x + Math.cos(ang) * L, y + Math.sin(ang) * L); c.stroke();
      }
    }
    c.globalAlpha = 1;
    // a few lines of the painting's own scaffolding that cross the whole picture
    const lines = [[[140, 980], [760, 40]], [[1500, 1080], [1820, 120]], [[0, 300], [1920, 210]], [[420, 0], [610, 1080]], [[1320, 0], [1100, 1080]], [[0, 760], [520, 560]]];
    lines.forEach(([a, b], i) => charLine(c, a, b, 2.4, i % 2 ? 'rgba(236,224,190,0.18)' : 'rgba(40,28,18,0.2)', i, 0.05, 0.95));
    C.vignette(c, 0.42, '36,24,12', 0.5);
    return cv;
  }
  function buildTEX() {
    // canvas weave + oil-film grain, as an 'overlay' layer around mid grey
    const sm = C.make(240, 135), s = sm.getContext('2d'), si = s.createImageData(240, 135);
    for (let y = 0; y < 135; y++) for (let x = 0; x < 240; x++) {
      const v = 128 + (PEL.fbm(x * 0.05, y * 0.05, 3, 41) - 0.5) * 70, i = (y * 240 + x) * 4;
      si.data[i] = si.data[i + 1] = si.data[i + 2] = v; si.data[i + 3] = 255;
    }
    s.putImageData(si, 0, 0);
    const cv = C.make(W, H), c = cv.getContext('2d');
    c.imageSmoothingEnabled = true; c.drawImage(sm, 0, 0, W, H);
    const img = c.getImageData(0, 0, W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const wx = (x % 4) < 2, wy = (y % 4) < 2;
      const weave = (wx !== wy ? 14 : -10) + ((x + y) % 4 === 0 ? 6 : 0);
      const n = (PEL.hash(x, y, 7) - 0.5) * 26;
      const v = d[i] + weave + n;
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    c.putImageData(img, 0, 0);
    return cv;
  }

  // ------------------------------------------------------ the pelican ------
  const TOPBEAK = (() => {
    const top = [], bot = [];
    for (let i = 0; i <= 20; i++) {
      const u = i / 20, x = 18 + u * 164;
      const w = u < 0.86 ? 12 + 4 * Math.sin(u * Math.PI * 0.95) : M.lerp(14, 3, (u - 0.86) / 0.14);
      top.push([x, -4 - w]); bot.push([x, -4 + w]);
    }
    return top.concat(bot.reverse());
  })();
  function superPts(cx, cy, r, n, rot, N) {
    const pts = [], e = 2 / n, cr = Math.cos(rot), sr = Math.sin(rot);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const x = r * Math.sign(ca) * Math.pow(Math.abs(ca), e), y = r * Math.sign(sa) * Math.pow(Math.abs(sa), e);
      pts.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
    }
    return pts;
  }
  function drawWheel(c, cx, cy, ws, front) {
    const { m, ang, spoke, mv } = ws;
    const n = M.lerp(2, 16, m), r = M.lerp(R0, SQ, m);
    const outer = superPts(cx, cy, r - 4.5, n, ang, 72);
    fillPoly(c, superPts(cx, cy, r - 2, n, ang, 72), 'rgba(166,146,108,0.3)');
    c.lineCap = 'round';
    c.strokeStyle = '#6a5a44'; c.lineWidth = 1.7;
    const rin = r - 11;
    for (let k = 0; k < 14; k++) {
      const a = spoke + (k / 14) * TAU, rel = a - ang, ca = Math.cos(rel), sa = Math.sin(rel);
      const rho = rin / Math.pow(Math.pow(Math.abs(ca), n) + Math.pow(Math.abs(sa), n), 1 / n);
      c.beginPath(); c.moveTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6); c.lineTo(cx + Math.cos(a) * rho, cy + Math.sin(a) * rho); c.stroke();
    }
    C.path(c, outer, true); c.lineWidth = 9; c.strokeStyle = '#2c2219'; c.stroke();
    C.path(c, superPts(cx, cy, r - 11, n, ang, 72), true); c.lineWidth = 2.5; c.strokeStyle = '#a7946c'; c.stroke();
    // painterly highlight on the tyre
    C.path(c, superPts(cx, cy, r - 3, n, ang, 72).slice(front ? 40 : 44, front ? 58 : 62), false);
    c.lineWidth = 2; c.strokeStyle = 'rgba(226,212,176,0.55)'; c.stroke();
    if (mv > 0.01) {
      // the same wheel seen from a 3/4 viewpoint: an ellipse (or rhombus) laid over the circle (or square)
      const gh = outer.map(([x, y]) => [cx + 12 + (x - cx) * 0.42 + (y - cy) * 0.16, y - 3]);
      C.path(c, gh, true);
      c.fillStyle = `rgba(118,100,74,${0.32 * mv})`; c.fill();
      c.lineWidth = 5.5; c.strokeStyle = `rgba(44,33,24,${0.8 * mv})`; c.stroke();
      C.path(c, gh.map(([x, y]) => [x - 5, y]), true);
      c.lineWidth = 1.6; c.strokeStyle = `rgba(232,220,190,${0.6 * mv})`; c.stroke();
    }
    fillPoly(c, G.circle(cx, cy, 7, 14), '#3a3027');
  }
  function renderSource(o, ws, ex) {
    const c = PSX;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, PW, PH);
    c.setTransform(1, 0, 0, 1, OX, OY);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const { parts, info } = PEL.pelican.parts(o);
    let k = 0;
    c.strokeStyle = 'rgba(38,27,18,0.6)'; c.lineWidth = 6.5;
    for (const p of parts) {
      if (!p.fill || NO_LINE[p.role] || /^(tire|rim|spoke|hub|glint|eye|pupil|lid)/.test(p.role)) continue;
      C.path(c, p.pts, true); c.stroke();
    }
    for (const p of parts) {
      const r = p.role;
      if (r === 'tire' || r === 'rim' || r === 'spoke' || (r === 'hub' && p.pts[0][1] > -90 && p.pts[0][1] < -66 && Math.abs(p.pts[0][0]) > 100)) {
        continue;
      }
      k++;
      const col = CP[r] || '#8a7a60';
      c.globalAlpha = p.alpha != null ? p.alpha : 1;
      if (p.fill) {
        C.path(c, p.pts, true);
        c.fillStyle = col; c.fill();
        if (MODEL[r]) {
          const bb = G.bounds(p.pts);
          const g = c.createLinearGradient(bb.x0, bb.y0, bb.x0 + bb.w * 0.25, bb.y1);
          g.addColorStop(0, 'rgba(246,236,210,0.32)'); g.addColorStop(0.45, 'rgba(246,236,210,0)'); g.addColorStop(1, 'rgba(58,42,28,0.34)');
          c.fillStyle = g; c.fill();
        }
        if (!NO_LINE[r] && !p.noOutline) {
          c.setLineDash([22 + (k % 5) * 7, 6 + (k % 3) * 3, 9 + (k % 4) * 4, 5]);
          c.lineDashOffset = k * 13;
          c.lineWidth = r === 'eyeWhite' || r === 'lid' ? 1.8 : 2.6; c.strokeStyle = 'rgba(44,31,21,0.88)'; c.stroke();
          c.setLineDash([]);
        }
      } else if (p.line) {
        C.path(c, p.pts, !!p.closed);
        c.lineWidth = p.w * (r === 'featherLine' ? 1.3 : 1); c.strokeStyle = col; c.stroke();
      }
    }
    c.globalAlpha = 1;
    // ---- simultaneous views on the head ----
    const HC = info.headCenter, tilt = (o.headTilt || 0) + (o.lean || 0) * 0.5;
    const Hh = (pts) => G.transform(pts, HC[0], HC[1], 1, tilt);
    if (ex.top > 0.01) {
      const tb = Hh(G.rotAround(TOPBEAK, 20, -4, -0.42 - 0.1 * (o.beakOpen || 0)).map(([x, y]) => [x, y - 6]));
      c.globalAlpha = ex.top;
      fillPoly(c, tb, 'rgba(218,192,132,0.9)');
      const bb = G.bounds(tb);
      const g = c.createLinearGradient(bb.x0, bb.y1, bb.x0 + bb.w * 0.3, bb.y0);
      g.addColorStop(0, 'rgba(70,50,30,0.4)'); g.addColorStop(0.5, 'rgba(70,50,30,0)'); g.addColorStop(1, 'rgba(246,236,210,0.35)');
      C.path(c, tb, true); c.fillStyle = g; c.fill();
      c.setLineDash([30, 6, 14, 5]); c.lineWidth = 2.4; c.strokeStyle = 'rgba(44,31,21,0.9)'; c.stroke(); c.setLineDash([]);
      // culmen ridge + nostril slits: the bill seen from above
      const ridge = Hh(G.rotAround([[24, -4], [178, -4]], 20, -4, -0.42 - 0.1 * (o.beakOpen || 0)).map(([x, y]) => [x, y - 6]));
      C.path(c, ridge, false); c.lineWidth = 2; c.strokeStyle = 'rgba(70,48,28,0.85)'; c.stroke();
      for (const sgn of [-1, 1]) {
        const sl = Hh(G.rotAround([[34, -4 + sgn * 6], [66, -4 + sgn * 7]], 20, -4, -0.42 - 0.1 * (o.beakOpen || 0)).map(([x, y]) => [x, y - 6]));
        C.path(c, sl, false); c.lineWidth = 1.6; c.stroke();
      }
      c.globalAlpha = 1;
    }
    if (ex.eye2 > 0.01) {
      // the far eye, moved round to this side of the face
      const big = o.eye === 'wide' ? 1.25 : 1;
      const ec = Hh([[44 - (1 - ex.eye2) * 50, -24]])[0];
      c.save(); c.translate(ec[0], ec[1]); c.rotate(tilt - 0.32); c.scale(big, big);
      c.globalAlpha = M.clamp(ex.eye2 * 1.4);
      const lens = G.ellipse(0, 0, 17, 9, 0, 14, Math.PI, TAU).concat(G.ellipse(0, 0, 17, 9, 0, 14, 0, Math.PI));
      fillPoly(c, lens, '#ece3c9');
      const lk = o.look || [0, 0];
      const closed = o.eye === 'closed' || (o.blink || 0) > 0.9;
      if (!closed) { fillPoly(c, G.circle(2 + lk[0] * 4, lk[1] * 2.5, 6.4, 14), '#1f1812'); fillPoly(c, G.circle(4 + lk[0] * 4, -2 + lk[1] * 2.5, 1.8, 8), '#f6efdc'); }
      else fillPoly(c, lens, '#cdbb92');
      C.path(c, lens, true); c.lineWidth = 2.4; c.strokeStyle = 'rgba(31,24,18,0.95)'; c.stroke();
      C.path(c, G.ellipse(0, -4, 20, 12, 0, 12, Math.PI * 1.1, Math.PI * 1.9), false); c.lineWidth = 2; c.stroke();
      c.restore();
    }
    // oil brushwork laid over the bird only
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-atop';
    c.drawImage(PHATCH, 0, 0);
    c.globalCompositeOperation = 'source-over';
    return info;
  }
  function buildPelHatch(rng) {
    const cv = C.make(PW, PH), c = cv.getContext('2d');
    c.lineCap = 'butt';
    for (const F of PF.list) {
      const ang = strokeAng(rng), bb = G.bounds(F.poly);
      const n = ((bb.w * bb.h) / 40) * 0.9;
      for (let k = 0; k < n; k++) {
        const x = bb.x0 + rng() * bb.w, y = bb.y0 + rng() * bb.h;
        if (!G.pointInPoly(x, y, F.poly)) continue;
        const light = rng() < 0.55, L = 4 + rng() * 5, a = ang + (rng() - 0.5) * 0.3;
        c.strokeStyle = light ? `rgba(252,246,226,${0.12 + rng() * 0.18})` : `rgba(72,54,36,${0.05 + rng() * 0.08})`;
        c.lineWidth = 4 + rng() * 3;
        c.beginPath(); c.moveTo(x + OX - Math.cos(a) * L, y + OY - Math.sin(a) * L); c.lineTo(x + OX + Math.cos(a) * L, y + OY + Math.sin(a) * L); c.stroke();
      }
    }
    return cv;
  }
  function buildPelFacets(rng) {
    const rect = [[-OX, -OY], [PW - OX, -OY], [PW - OX, PH - OY], [-OX, PH - OY]];
    const polys = shatter(rect, rng, 9000, 11);
    const cx = 60, cy = -280;
    const list = polys.map((poly, i) => {
      const c = centroid(poly);
      let dx = c[0] - cx, dy = c[1] - cy;
      const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      const mag = 4 + rng() * 7;
      const F = { poly, c, i, d: [dx * mag + (rng() - 0.5) * 5, dy * mag + (rng() - 0.5) * 5], r: (rng() - 0.5) * 0.07, jig: rng() };
      F.gD = edgeGrad(FPX, poly, rng, UMB, 1); F.aD = 0.24 + rng() * 0.22;
      F.gL = edgeGrad(FPX, poly, rng, CRM, 1); F.aL = 0.22 + rng() * 0.22;
      F.tone = rng() - 0.5;
      F.lines = [];
      const L = poly.length;
      for (let e = 0; e < L; e++) {
        const r = rng();
        if (r < 0.42) F.lines.push({ a: poly[e], b: poly[(e + 1) % L], k0: rng() * 0.3, k1: 0.65 + rng() * 0.35, dark: true, w: 1.6 + rng() * 2 });
        else if (r < 0.62) F.lines.push({ a: poly[e], b: poly[(e + 1) % L], k0: rng() * 0.3, k1: 0.6 + rng() * 0.4, dark: false, w: 1.2 + rng() * 1.4 });
      }
      return F;
    });
    // facets that are drawn a second time from another viewpoint
    const near = (F, p, r) => Math.hypot(F.c[0] - p[0], F.c[1] - p[1]) < r;
    const ghosts = list.filter((F) => near(F, [110, -420], 120)).slice(0, 3).concat(list.filter((F) => near(F, [122, -80], 90)).slice(0, 1), list.filter((F) => near(F, [10, -150], 90)).slice(0, 1));
    ghosts.forEach((F, i) => { F.gd = [-12 - i * 3, -8 + (i % 2) * 14]; F.gr = (i % 2 ? 1 : -1) * 0.1; });
    return { list, ghosts };
  }
  function facetPelican(f, jo, sh, flash, t) {
    const c = FPX;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, PW, PH);
    const fc = M.clamp(f, 0, 1);
    const sb = 0.22 + 0.78 * fc;
    const lineA = 0.22 + 0.6 * fc;
    const one = (F, ghost) => {
      let dx = F.d[0] * f, dy = F.d[1] * f, r = F.r * f;
      if (ghost) { dx += F.gd[0] * fc; dy += F.gd[1] * fc; r += F.gr * fc; }
      if (jo) { const up = F.c[1] < -140 ? 1 : 0.35; dy += jo * (0.4 + F.jig) * up; dx += jo * (F.jig - 0.5) * 0.7; }
      if (sh) {
        dx += (PEL.noise(t * 24, F.i * 3.1, 5) - 0.5) * 34 * sh;
        dy += (PEL.noise(t * 24 + 40, F.i * 3.1, 6) - 0.5) * 28 * sh;
        r += (PEL.noise(t * 20 + 9, F.i * 1.7, 7) - 0.5) * 0.24 * sh;
      }
      c.setTransform(1, 0, 0, 1, OX + F.c[0] + dx, OY + F.c[1] + dy);
      if (r) c.rotate(r);
      c.translate(-F.c[0], -F.c[1]);
      c.save();
      C.path(c, F.poly, true); c.clip();
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = ghost ? 0.38 * fc : 1;
      c.drawImage(PSC, -OX, -OY);
      c.globalCompositeOperation = 'source-atop';
      c.globalAlpha = sb * F.aD; c.fillStyle = F.gD.g; c.fillRect(-OX, -OY, PW, PH);
      c.globalAlpha = sb * F.aL; c.fillStyle = F.gL.g; c.fillRect(-OX, -OY, PW, PH);
      c.globalAlpha = Math.abs(F.tone) * 0.3 * sb; c.fillStyle = F.tone > 0 ? '#efe3c2' : '#4a3626'; c.fillRect(-OX, -OY, PW, PH);
      c.lineCap = 'round';
      for (const L of F.lines) {
        const p0 = M.mix2(L.a, L.b, L.k0), p1 = M.mix2(L.a, L.b, L.k1);
        c.globalAlpha = L.dark ? lineA : lineA * 0.8 + flash;
        c.strokeStyle = L.dark ? '#2c1f15' : '#f2e6c6';
        c.lineWidth = L.w * (L.dark ? 1 : 1 + flash * 1.5);
        c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();
      }
      c.restore();
    };
    for (const F of PF.list) one(F, false);
    if (fc > 0.02) for (const F of PF.ghosts) one(F, true);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }

  // ------------------------------------------------- dynamic overlays ------
  function noteGlyph(ctx, x, y, s, a, beam) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = a;
    ctx.fillStyle = '#2e2218'; ctx.strokeStyle = '#2e2218'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 7, -0.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8.5, -2); ctx.lineTo(8.5, -44); ctx.stroke();
    if (beam) {
      ctx.beginPath(); ctx.ellipse(30, -6, 10, 7, -0.4, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(38.5, -8); ctx.lineTo(38.5, -50); ctx.stroke();
      ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(8.5, -44); ctx.lineTo(38.5, -50); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(8.5, -44); ctx.quadraticCurveTo(24, -30, 20, -14); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240,228,196,0.6)'; ctx.beginPath(); ctx.ellipse(-3, -2, 3, 1.6, -0.4, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawStrings(ctx, t, Xt, handX) {
    for (let i = 0; i < 6; i++) {
      const off = (i - 2.5) * 7;
      const a = gPt(-150, off), b = gPt(420, off);
      // when does this string pass under the wing tip? (bisection on the monotone flop)
      const target = GTR.x + gP[0] * off - handX;
      let lo = 4.2, hi = 4.8;
      if (X(hi) < target) hi = 5.4;
      for (let k = 0; k < 18; k++) { const mid = (lo + hi) / 2; if (X(mid) < target) lo = mid; else hi = mid; }
      const tp = hi;
      const u = t - tp;
      const amp = u > 0 ? 7.5 * Math.exp(-u * 2.4) : 0;
      const ph = Math.sin(u * TAU * (11 + i * 1.7));
      const pts = [];
      for (let k = 0; k <= 24; k++) {
        const s = k / 24, d = Math.sin(Math.PI * s) * amp * ph;
        pts.push([a[0] + (b[0] - a[0]) * s + gP[0] * d - Xt, a[1] + (b[1] - a[1]) * s + gP[1] * d]);
      }
      if (amp > 0.4) {
        // vibration envelope (the blurred string)
        ctx.globalAlpha = 0.28;
        for (const sg of [-1, 1]) {
          const env = [];
          for (let k = 0; k <= 12; k++) { const s = k / 12, d = Math.sin(Math.PI * s) * amp * sg; env.push([a[0] + (b[0] - a[0]) * s + gP[0] * d - Xt, a[1] + (b[1] - a[1]) * s + gP[1] * d]); }
          C.stroke(ctx, env, '#efe2bc', 1.4);
        }
        ctx.globalAlpha = 1;
      }
      C.stroke(ctx, pts, i < 3 ? '#e4d6b0' : '#cbb88e', i < 3 ? 1.5 : 2.1);
    }
  }
  function drawReflection(ctx, Xt, info) {
    const HC = info.headCenter;
    for (const S of SHARDS) {
      const poly = S.poly.map(([x, y]) => [x - Xt, y]);
      ctx.save();
      C.path(ctx, poly, true); ctx.clip();
      const g = ctx.createLinearGradient(S.cen[0] - Xt - 120, S.cen[1] - 140, S.cen[0] - Xt + 120, S.cen[1] + 140);
      g.addColorStop(0, '#c6c4b4'); g.addColorStop(0.5, '#8f928a'); g.addColorStop(1, '#b4b2a2');
      ctx.fillStyle = g; ctx.fillRect(S.cen[0] - Xt - 200, S.cen[1] - 220, 400, 440);
      ctx.globalAlpha = 0.86;
      ctx.translate(MIR.x - Xt + S.ox, MIR.y + S.oy);
      ctx.rotate(S.rot);
      ctx.scale(-S.s, S.s);
      ctx.translate(-HC[0] - 40, -HC[1]);
      ctx.drawImage(FPC, -OX, -OY);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = S.tint;
      ctx.fillStyle = '#d8dccc'; ctx.fillRect(S.cen[0] - Xt - 200, S.cen[1] - 220, 400, 440);
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#f4f2e6';
      ctx.beginPath(); ctx.moveTo(S.cen[0] - Xt - 60, S.cen[1] - 200); ctx.lineTo(S.cen[0] - Xt - 30, S.cen[1] - 200); ctx.lineTo(S.cen[0] - Xt + 70, S.cen[1] + 200); ctx.lineTo(S.cen[0] - Xt + 40, S.cen[1] + 200); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.lineJoin = 'round';
      C.stroke(ctx, poly.concat([poly[0]]), 'rgba(40,30,20,0.75)', 2.2);
      C.stroke(ctx, poly.slice(0, Math.ceil(poly.length / 2)).map(([x, y]) => [x + 2, y + 2]), 'rgba(246,240,220,0.55)', 1.4);
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------- scene ---
  const SCENE = {
    id: 'cubism',
    year: 1912,
    place: '立体主义 · 分析立体派',
    placeEn: 'Analytic Cubism · Paris',
    fresh: 13,
    hudDark: false,
    transitionIn: 'wipe',
    cues: [
      { t: 1.2, sfx: 'sparkle' },
      { t: 2.4, sfx: 'thud', gain: 0.5 },
      { t: 2.7, sfx: 'thud', gain: 0.5 },
      { t: 3.0, sfx: 'thud', gain: 0.5 },
      { t: 3.3, sfx: 'thud', gain: 0.5 },
      { t: 3.6, sfx: 'boing' },
      { t: 4.8, sfx: 'pluck' },
      { t: 6.0, sfx: 'pop' },
      { t: 7.2, sfx: 'bell' },
    ],
    init() {
      const rng = PEL.rng(1912);
      PSC = C.make(PW, PH); PSX = PSC.getContext('2d');
      FPC = C.make(PW, PH); FPX = FPC.getContext('2d');
      PF = buildPelFacets(PEL.rng(77));
      PHATCH = buildPelHatch(PEL.rng(78));
      BG = buildBG(PEL.rng(101));
      MID = buildMID(PEL.rng(202));
      FG = buildFG(PEL.rng(303));
      TEX = buildTEX();
      SHARDS = buildMirrorShards();
      TOC = C.make(260, 120);
      stencil(TOC.getContext('2d'), 'TOC', 14, 55, 84, 0, '#241a12', 1, 31);
      void rng;
    },
    render(ctx, t) {
      const start = this.start;
      const Xt = X(t);
      // ---- pelican state ----
      const o = pose(t, start);
      const s = sqState(t), m = sqAmt(t);
      const f = fracture(t), fc = M.clamp(f, 0, 1);
      const sh = shakeAmt(t);
      let spoke = o.wheel;
      if (s && m > 0) spoke = s.ang + (PEL.crankAt(start + tc(2.1)) * 2.1 + Math.PI / 2);
      const ws = { m, ang: s ? s.ang : 0, spoke, mv: fc };
      const eye2 = t < 5.97 ? M.smooth(3.3, 3.56, t) : 0;
      const info = renderSource(o, ws, { top: fc, eye2 });
      facetPelican(f, jolt(t), sh, 1.4 * M.pulse(t, 1.24, 0.2), t);
      const rigY = GY + (R0 - hubH(t));

      // ---- wall, table, still life ----
      ctx.save();
      const bx = M.clamp(Math.round(BG_K * Xt + BG_OFF), 0, BW - W);
      ctx.drawImage(BG, bx, 0, W, H, 0, 0, W, H);
      const mx = M.clamp(Math.round(Xt + MOFF), 0, MW - W);
      ctx.drawImage(MID, mx, 0, W, H, 0, 0, W, H);
      const Xr = mx - MOFF; // world→screen offset actually used
      if (MIR.x - Xr > -300 && MIR.x - Xr < W + 300) drawReflection(ctx, Xr, info);
      if (GTR.x - Xr > -400 && GTR.x - Xr < W + 400) {
        drawStrings(ctx, t, Xr, AX + HAND_OUT[0]);
        // the chord floats up from the sound hole
        const sh0 = gPt(50, 0);
        [[4.8, 0, 0], [5.0, 1, 1], [5.22, 2, 0], [5.45, 3, 1]].forEach(([t0, i, beam]) => {
          const u = t - t0;
          if (u < 0 || u > 1.5) return;
          const a = Math.min(1, u * 6) * (1 - M.smooth(0.9, 1.5, u));
          noteGlyph(ctx, sh0[0] - Xr + 150 + i * 34 + u * 70, sh0[1] - 90 - u * 150 - i * 20 + Math.sin(u * 7 + i) * 8, 0.9 + i * 0.08, a, beam);
        });
      }

      // ---- the pelican ----
      ctx.save();
      ctx.translate(AX, rigY);
      drawWheel(ctx, -122, -78, ws, 0);
      drawWheel(ctx, 122, -78, ws, 1);
      if (sh > 0) { ctx.translate(0, -200); ctx.rotate(0.05 * Math.sin(t * 52) * sh); ctx.translate(0, 200); }
      ctx.drawImage(FPC, -OX, -OY);
      ctx.restore();

      // ---- impact dust + stencilled TOC on each square landing ----
      LAND.forEach(([l, a], j) => {
        const u = t - l;
        if (u < 0 || u > 0.42) return;
        const k = u / 0.42;
        for (const wx of [AX - 122, AX + 122]) {
          const cx = wx + (j % 2 ? 26 : -26) * 0, cy = GY + 2;
          for (let i = 0; i < 9; i++) {
            const ang = Math.PI + 0.25 + (i / 8) * (Math.PI - 0.5) + (PEL.hash(i, j) - 0.5) * 0.3;
            const d = 50 + 70 * E.outCubic(k) * (0.6 + PEL.hash(i, j, 3) * 0.8);
            const px = cx + Math.cos(ang) * d * 0.9, py = cy + Math.sin(ang) * d * 0.4;
            ctx.strokeStyle = `rgba(${PEL.hash(i, j, 5) < 0.5 ? '70,54,36' : '214,198,160'},${(1 - k) * 0.7 * (a / 11)})`;
            ctx.lineWidth = 4; ctx.lineCap = 'butt';
            ctx.beginPath(); ctx.moveTo(px - 7, py - 4); ctx.lineTo(px + 7, py + 4); ctx.stroke();
          }
        }
        if (a > 10) {
          const pop = E.outBack(Math.min(1, u / 0.12), 2.5);
          ctx.save();
          ctx.globalAlpha = (1 - M.smooth(0.2, 0.42, u)) * 0.9;
          const tx = j % 2 ? AX + 250 : AX - 360, ty = GY - 250 + (j % 2) * 40;
          ctx.translate(tx, ty); ctx.rotate(j % 2 ? 0.08 : -0.1); ctx.scale(pop, pop);
          ctx.drawImage(TOC, -130, -60);
          ctx.restore();
        }
      });
      // ---- sparkle (1.2): glints at the facet corners; pop (6.0): radiating strokes ----
      const sp = M.pulse(t, 1.28, 0.26);
      if (sp > 0) {
        for (let i = 0; i < 14; i++) {
          const F = PF.list[(i * 7) % PF.list.length];
          const v = F.poly[i % F.poly.length];
          const x = AX + v[0] + F.d[0], y = rigY + v[1] + F.d[1];
          if (v[1] < -540 || v[0] > 360) continue;
          const r = (10 + PEL.hash(i, 9) * 14) * sp;
          ctx.fillStyle = `rgba(246,238,214,${0.85 * sp})`;
          ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.28, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.28, y); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x, y + r * 0.28); ctx.lineTo(x + r, y); ctx.lineTo(x, y - r * 0.28); ctx.closePath(); ctx.fill();
        }
      }
      const pp = M.inv(5.98, 6.4, t);
      if (pp > 0 && pp < 1) {
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU + 0.2;
          const r0 = 250 + 90 * E.outCubic(pp), r1 = r0 + 50 * (1 - pp);
          const cx = AX + 40, cy = rigY - 250;
          C.stroke(ctx, [[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.9], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.9]], i % 2 ? `rgba(244,234,206,${1 - pp})` : `rgba(44,31,21,${1 - pp})`, 5);
        }
      }

      // ---- the painting itself: edges dissolving, scaffolding, canvas + varnish ----
      ctx.drawImage(FG, 0, 0);
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = 0.42;
      ctx.drawImage(TEX, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.restore();
    },
  };
  PEL.scene(SCENE);
})();
