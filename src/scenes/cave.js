// ============================================================================
// 序幕 · 约公元前4000年 · 撒哈拉阿杰尔高原岩画 (6 bars incl. title)
// A painted caveman paints "fish ×1" on the rock = the order. The painted
// pelican-on-a-bicycle by the painted river comes alive, catches a leaping
// fish, and rides off — in the opposite direction from the customer.
// Rock-art helpers are exported on PEL.rockart for the museum finale.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = PEL.W, H = PEL.H;
  const ROCK_W = 5600;
  const RA = (PEL.rockart = {});

  const COL = (RA.COL = {
    red: '#8f3320', red2: '#a54528', yellow: '#c88b3a', white: '#efe2c9', dark: '#3a2319', purple: '#6b2c25',
  });

  // -------------------------------------------------------- rock texture ----
  RA.makeRock = function (w, h, seed) {
    const c = C.make(w, h), x = c.getContext('2d');
    // 1) height field at half resolution → lit relief (bump-mapped sandstone)
    const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2);
    const Hf = new Float32Array((hw + 1) * (hh + 1));
    const tone = new Float32Array(hw * hh);
    for (let j = 0; j <= hh; j++) {
      for (let i = 0; i <= hw; i++) {
        const X = i * 0.006, Y = j * 0.009;
        const qx = PEL.fbm(X, Y, 3, seed + 1), qy = PEL.fbm(X + 5.2, Y + 1.3, 3, seed + 2);
        const base = PEL.fbm(X + qx * 1.6, Y + qy * 1.6, 5, seed);
        const rid = 1 - Math.abs(PEL.fbm(i * 0.014, j * 0.02, 3, seed + 7) * 2 - 1); // ridges/ledges
        const fine = PEL.noise(i * 0.12, j * 0.12, seed + 3);
        Hf[i + j * (hw + 1)] = base * 0.8 + Math.pow(rid, 8) * 0.12 + fine * 0.07 + PEL.noise(i * 0.45, j * 0.45, seed + 5) * 0.025;
        if (i < hw && j < hh) tone[i + j * hw] = PEL.fbm(X * 0.7 + 9, Y * 1.4, 3, seed + 11);
      }
    }
    const lo = C.make(hw, hh), lx = lo.getContext('2d');
    const img = lx.createImageData(hw, hh), d = img.data;
    const L = [-0.55, -0.65, 0.52];
    for (let j = 0; j < hh; j++) {
      for (let i = 0; i < hw; i++) {
        const k0 = i + j * (hw + 1);
        const dx = (Hf[k0 + 1] - Hf[k0]) * 15, dy = (Hf[k0 + hw + 1] - Hf[k0]) * 15;
        const nl = 1 / Math.hypot(dx, dy, 1);
        const lit = (-dx * L[0] - dy * L[1] + L[2]) * nl;
        const sh = 0.62 + 0.55 * lit;
        const tv = tone[i + j * hw];
        // sandstone palette: pale buff ↔ warm ochre ↔ rust, banded by tone
        const band = 0.5 + 0.5 * Math.sin(j * 0.035 + tv * 9);
        const r = 196 + tv * 46 - band * 16, g = 142 + tv * 40 - band * 18, bl = 98 + tv * 30 - band * 14;
        const k = (i + j * hw) * 4;
        d[k] = M.clamp(r * sh, 0, 255);
        d[k + 1] = M.clamp(g * sh, 0, 255);
        d[k + 2] = M.clamp(bl * sh, 0, 255);
        d[k + 3] = 255;
      }
    }
    lx.putImageData(img, 0, 0);
    x.imageSmoothingQuality = 'high';
    x.drawImage(lo, 0, 0, w, h);
    const r = PEL.rng(seed);
    // 2) cracks with a lit lip
    x.lineCap = 'round';
    for (let i = 0; i < w / 200; i++) {
      let px = r() * w, py = r() * h, a = r() * M.TAU;
      const n = 14 + r() * 44, wd = 0.8 + r() * 2;
      const pts = [[px, py]];
      for (let k = 0; k < n; k++) { a += (r() - 0.5) * 0.9; px += Math.cos(a) * 7; py += Math.sin(a) * 7; pts.push([px, py]); }
      C.stroke(x, pts.map(([a2, b2]) => [a2 + 1.6, b2 + 1.6]), 'rgba(255,226,186,0.22)', wd * 0.9);
      C.stroke(x, pts, `rgba(48,22,10,${0.45 + r() * 0.3})`, wd);
    }
    // 3) sparse desert-varnish drips from the top
    for (let i = 0; i < w / 300; i++) {
      const sx = r() * w, len = 60 + r() * 240, wd = 8 + r() * 26;
      const g = x.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, `rgba(55,28,16,${0.12 + r() * 0.14})`);
      g.addColorStop(1, 'rgba(55,28,16,0)');
      x.fillStyle = g;
      x.beginPath(); x.moveTo(sx, 0);
      for (let k = 0; k <= 10; k++) x.lineTo(sx + Math.sin(k * 1.3 + i) * 5, (k / 10) * len);
      for (let k = 10; k >= 0; k--) x.lineTo(sx + wd * (0.5 + 0.5 * Math.cos(k * 0.7 + i)), (k / 10) * len * 0.85);
      x.fill();
    }
    // 4) full-res grain: sand crystals, dark pits, quartz glints
    const full = x.getImageData(0, 0, w, h), fd = full.data;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const k = (i + j * w) * 4;
        const hsh = PEL.hash(i, j, seed);
        let g = (hsh - 0.5) * 22;
        if (hsh > 0.988) g -= 46;
        else if (hsh < 0.006) g += 36;
        fd[k] += g; fd[k + 1] += g * 0.92; fd[k + 2] += g * 0.82;
      }
    }
    x.putImageData(full, 0, 0);
    return c;
  };

  // alpha mask: opaque where paint has flaked off (fine pits + a few flakes)
  RA.makeErosion = function (w, h, seed) {
    const sw = Math.ceil(w / 2), sh = Math.ceil(h / 2);
    const c = C.make(sw, sh), x = c.getContext('2d');
    const img = x.createImageData(sw, sh), d = img.data;
    for (let j = 0; j < sh; j++) {
      for (let i = 0; i < sw; i++) {
        const flake = PEL.fbm(i * 0.03, j * 0.03, 3, seed);
        const pit = PEL.noise(i * 0.55, j * 0.55, seed + 3);
        let a = M.smooth(0.66, 0.74, flake) * 0.9 + M.smooth(0.72, 0.82, pit) * 0.85 + (PEL.hash(i, j, seed) > 0.93 ? 0.5 : 0);
        const k = (i + j * sw) * 4;
        d[k] = d[k + 1] = d[k + 2] = 0;
        d[k + 3] = M.clamp(a * 255, 0, 255);
      }
    }
    x.putImageData(img, 0, 0);
    const big = C.make(w, h);
    big.getContext('2d').drawImage(c, 0, 0, w, h);
    return big;
  };

  // composite a paint layer onto the rock: flaking + absorbing the rock tone
  RA.applyPaint = function (ctx, layer, erosion, shade, ox, alpha = 0.9, erode = 0.8) {
    const lx = layer.getContext('2d');
    lx.save();
    lx.globalCompositeOperation = 'destination-out';
    lx.globalAlpha = erode;
    lx.drawImage(erosion, ox, 0);
    lx.globalAlpha = 1;
    lx.globalCompositeOperation = 'source-atop';
    lx.globalAlpha = 0.42;
    lx.drawImage(shade, ox, 0);
    lx.restore();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(layer, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha * 0.38;
    ctx.drawImage(layer, 0, 0);
    ctx.globalCompositeOperation = 'lighten';
    ctx.globalAlpha = alpha * 0.55;
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
  };

  // ------------------------------------------------------------ figures -----
  const brush = (x, line, w, col, seed = 1) => C.brush(x, line, w, col, { taper: 0.18, seed, rough: 0.35 });

  // pastoral-period cow (faces right unless flip). headTurn lifts/turns the head.
  RA.cow = function (x, cx, cy, s, o = {}) {
    const f = o.flip ? -1 : 1;
    const col = o.col || COL.red;
    const P = (px, py) => [cx + px * s * f, cy + py * s];
    const body = G.spline([P(-74, -14), P(-46, -42), P(6, -44), P(50, -40), P(70, -14), P(64, 20), P(24, 30), P(-34, 30), P(-72, 16)], 6, true);
    const legs = [[-54, 20, -58, 60], [-38, 24, -32, 62], [34, 24, 30, 62], [52, 18, 58, 60]];
    legs.forEach(([a, b, c2, d2], i) => {
      C.fill(x, G.tube([P(a, b), P((a + c2) / 2, (b + d2) / 2), P(c2, d2)], (u) => (12 - u * 6) * s), i % 3 ? col : COL.purple);
      C.fill(x, G.ellipse(...P(c2 + 2, d2), 5 * s, 3 * s, 0, 8), COL.dark);
    });
    brush(x, G.quad(P(-70, -10), P(-94, 16), P(-86, 46), 8), 4.5 * s, col, 9);
    C.fill(x, G.ellipse(...P(-86, 48), 5 * s, 7 * s, 0, 8), COL.dark);
    C.fill(x, body, col);
    if (o.patches !== false) {
      x.save();
      C.path(x, body);
      x.clip();
      const r = PEL.rng(o.seed || 3);
      for (let i = 0; i < 4; i++) {
        const pc = P(-54 + r() * 108, -36 + r() * 54);
        C.fill(x, G.spline(Array.from({ length: 7 }, (_, k) => {
          const a = (k / 7) * M.TAU, rr = (12 + r() * 16) * s;
          return [pc[0] + Math.cos(a) * rr, pc[1] + Math.sin(a) * rr * 0.75];
        }), 4, true), COL.white);
      }
      x.restore();
    }
    const ht = o.headTurn || 0;
    const nj = P(54, -24);
    const head = (pts) => G.rotAround(pts, nj[0], nj[1], -ht * f);
    C.fill(x, head(G.tube([P(46, -24), P(66, -26), P(78, -24)], 30 * s)), col);
    const hd = head(G.spline([P(64, -40), P(88, -44), P(104, -30), P(108, -12), P(96, -4), P(76, -4), P(64, -14)], 5, true));
    C.fill(x, hd, col);
    // wide lyre horns
    C.fill(x, head(G.tube(G.cubic(P(76, -40), P(52, -64), P(60, -96), P(84, -104), 14), (u) => (8 - u * 6) * s)), COL.dark);
    C.fill(x, head(G.tube(G.cubic(P(86, -40), P(104, -66), P(122, -88), P(110, -106), 14), (u) => (8 - u * 6) * s)), COL.dark);
    C.fill(x, head(G.ellipse(...P(70, -36), 10 * s, 4.5 * s, -0.5 * f, 8)), col);
    const eye = head([P(90, -28)])[0];
    C.fill(x, G.circle(eye[0], eye[1], 2.8 * s, 8), COL.white);
  };

  RA.giraffe = function (x, cx, cy, s, o = {}) {
    const P = (px, py) => [cx + px * s, cy + py * s];
    [[-30, 0, -34, 90], [-18, 2, -14, 92], [26, 0, 22, 90], [36, -2, 42, 88]].forEach(([a, b, c2, d2], i) => brush(x, [P(a, b), P(c2, d2)], 7 * s, COL.yellow, i));
    const body = G.spline([P(-44, -6), P(-10, -26), P(36, -30), P(50, -10), P(40, 14), P(-30, 14)], 6, true);
    C.fill(x, body, COL.yellow);
    const neck = G.tube(G.quad(P(34, -20), P(58, -90), P(70, -170), 10), (u) => (26 - u * 14) * s);
    C.fill(x, neck, COL.yellow);
    C.fill(x, G.ellipse(...P(78, -176), 16 * s, 8 * s, 0.4, 10), COL.yellow);
    brush(x, [P(70, -182), P(66, -198)], 3 * s, COL.dark, 2);
    // spots
    const r = PEL.rng(o.seed || 7);
    x.save();
    C.path(x, body.concat(neck));
    x.clip();
    for (let i = 0; i < 22; i++) {
      const p = i < 12 ? P(-36 + r() * 80, -24 + r() * 34) : M.mix2(P(36, -18), P(70, -168), r());
      C.fill(x, G.circle(p[0] + (r() - 0.5) * 8 * s, p[1], (3 + r() * 4) * s, 6), COL.red);
    }
    x.restore();
  };

  RA.ostrich = function (x, cx, cy, s) {
    const P = (px, py) => [cx + px * s, cy + py * s];
    brush(x, [P(-4, 0), P(-10, 40), P(-4, 80)], 5 * s, COL.dark, 1);
    brush(x, [P(8, 0), P(14, 40), P(10, 80)], 5 * s, COL.dark, 2);
    C.fill(x, G.spline([P(-36, -10), P(-10, -34), P(26, -24), P(30, 0), P(-6, 8)], 5, true), COL.dark);
    brush(x, G.quad(P(22, -20), P(40, -60), P(32, -96), 8), 6 * s, COL.dark, 3);
    C.fill(x, G.ellipse(...P(36, -98), 9 * s, 5 * s, 0.2, 8), COL.dark);
  };

  // human figure; pose = {la:[shoulderAng, elbowAng], ra, ll:[hip,knee], rl} radians (0 = down)
  RA.human = function (x, cx, cy, s, pose = {}, o = {}) {
    const col = o.col || COL.red;
    const P = (px, py) => [cx + px * s, cy + py * s];
    const limb = (base, a1, a2, l1, l2, w0, w1, seed) => {
      const j = [base[0] + Math.sin(a1) * l1 * s, base[1] + Math.cos(a1) * l1 * s];
      const e = [j[0] + Math.sin(a1 + a2) * l2 * s, j[1] + Math.cos(a1 + a2) * l2 * s];
      C.fill(x, G.tube(G.spline([base, j, e], 6), (u) => (w0 + (w1 - w0) * u) * s), col);
      C.fill(x, G.circle(j[0], j[1], ((w0 + w1) / 2) * 0.5 * s, 8), col);
      return e;
    };
    const ll = pose.ll || [0.18, -0.05], rl = pose.rl || [-0.18, 0.05];
    const fl = limb(P(-5, -2), ll[0], ll[1], 34, 38, 12, 4.5, 1);
    const fr = limb(P(5, -2), rl[0], rl[1], 34, 38, 12, 4.5, 2);
    C.fill(x, G.ellipse(fl[0] + 4 * s, fl[1], 7 * s, 2.6 * s, 0, 8), col);
    C.fill(x, G.ellipse(fr[0] + 4 * s, fr[1], 7 * s, 2.6 * s, 0, 8), col);
    // torso: broad shoulders, narrow waist, flared loincloth
    C.fill(x, G.spline([P(-15, -62), P(17, -63), P(9, -34), P(6, -14), P(-6, -14), P(-8, -34)], 6, true), col);
    C.fill(x, G.spline([P(-8, -18), P(9, -18), P(16, 6), P(0, 10), P(-15, 6)], 5, true), o.cloth || col);
    const la = pose.la || [0.4, 0.3], ra = pose.ra || [-0.4, -0.3];
    const hl = limb(P(13, -58), la[0], la[1], 25, 25, 7, 4, 3);
    const hr = limb(P(-11, -58), ra[0], ra[1], 25, 25, 7, 4, 4);
    // small round head with neck
    const hc = P(2 + (pose.headX || 0), -76);
    C.fill(x, G.tube([P(1, -64), hc], 6 * s), col);
    C.fill(x, G.ellipse(hc[0], hc[1], 10.5 * s, 12 * s, 0.15, 16), col);
    if (o.feather) brush(x, G.quad([hc[0] - 4 * s, hc[1] - 10 * s], [hc[0] - 14 * s, hc[1] - 30 * s], [hc[0] - 6 * s, hc[1] - 42 * s], 8), 4 * s, COL.dark, 8);
    if (o.decor) {
      for (let i = 0; i < 4; i++) brush(x, [P(-9, -54 + i * 10), P(12, -55 + i * 10)], 2.2 * s, COL.white, 10 + i);
      C.fill(x, G.circle(hc[0] + 4 * s, hc[1] - 2 * s, 2.2 * s, 8), COL.white);
    }
    return { handL: hl, handR: hr, head: hc };
  };

  RA.handStencil = function (x, cx, cy, s, rot, seed) {
    // negative hand: spray pigment, then knock out the hand shape
    const lay = C.make(260 * s, 300 * s), lx = lay.getContext('2d');
    const ox = 130 * s, oy = 170 * s;
    const r = PEL.rng(seed);
    for (let i = 0; i < 2200; i++) {
      const a = r() * M.TAU, d = Math.pow(r(), 0.6) * 125 * s;
      lx.fillStyle = `rgba(150,52,30,${0.12 + r() * 0.2})`;
      lx.beginPath();
      lx.arc(ox + Math.cos(a) * d, oy + Math.sin(a) * d * 1.15, (1 + r() * 4) * s, 0, M.TAU);
      lx.fill();
    }
    lx.globalCompositeOperation = 'destination-out';
    lx.fillStyle = '#000';
    lx.beginPath();
    lx.ellipse(ox, oy + 10 * s, 36 * s, 44 * s, 0, 0, M.TAU);
    lx.fill();
    const fingers = [[-34, -6, -1.0, 46], [-18, -44, -0.25, 58], [0, -50, 0, 64], [18, -44, 0.2, 60], [32, -30, 0.45, 48]];
    for (const [fx, fy, fa, fl] of fingers) {
      lx.save();
      lx.translate(ox + fx * s, oy + fy * s);
      lx.rotate(fa);
      lx.beginPath();
      lx.roundRect(-8 * s, -fl * s * 0.9, 16 * s, fl * s, 8 * s);
      lx.fill();
      lx.restore();
    }
    lx.fillRect(ox - 30 * s, oy + 30 * s, 60 * s, 80 * s);
    x.save();
    x.translate(cx, cy);
    x.rotate(rot);
    x.drawImage(lay, -ox, -oy);
    x.restore();
  };

  // painted river band (wavy lines) with fish and a hippo
  RA.river = function (x, x0, x1, y) {
    for (let k = 0; k < 5; k++) {
      const pts = [];
      for (let px = x0 + k * 14; px <= x1 - k * 20; px += 10) pts.push([px, y + k * 20 + Math.sin(px * 0.02 + k * 1.7) * 8]);
      brush(x, pts, k % 2 ? 6 : 9, k % 2 ? COL.white : COL.red2, 20 + k);
    }
  };
  RA.fish = function (x, cx, cy, s, rot = 0, col = COL.white, spots = COL.red) {
    const body = G.transform(G.spline([[-30, 0], [-6, -13], [22, -8], [32, 0], [22, 8], [-6, 13]], 5, true), cx, cy, s, rot);
    const tail = G.transform([[-28, 0], [-46, -14], [-40, 0], [-46, 14]], cx, cy, s, rot);
    C.fill(x, tail, col);
    C.fill(x, body, col);
    const e = G.transform([[20, -2]], cx, cy, s, rot)[0];
    C.fill(x, G.circle(e[0], e[1], 2.2 * s, 6), spots);
    for (let i = 0; i < 3; i++) {
      const p = G.transform([[-12 + i * 10, (i % 2) * 3]], cx, cy, s, rot)[0];
      C.fill(x, G.circle(p[0], p[1], 2 * s, 6), spots);
    }
  };

  // the rock-art pelican palette
  RA.pelicanPalette = {
    body: COL.red, bodyShade: COL.red, tail: COL.red, wing: COL.white, wingtip: COL.dark, featherLine: COL.red2,
    neck: COL.red, head: COL.red, crest: COL.red, beak: COL.yellow, beakLine: COL.red, beakTip: COL.red,
    pouch: '#d9a656', pouchLine: COL.red, thigh: COL.red, thighFar: COL.purple, leg: COL.dark, legFar: COL.dark,
    foot: COL.dark, footFar: COL.dark, eyeWhite: COL.white, pupil: COL.dark, glint: COL.white, lid: COL.red,
    eyeLine: COL.white, frame: COL.dark, wood: COL.dark, tire: COL.dark, rim: COL.dark, spoke: COL.dark, hub: COL.dark,
    crank: COL.dark, crankFar: COL.purple, pedal: COL.dark, pedalFar: COL.purple, chainring: COL.dark, chain: COL.dark,
    bar: COL.dark, saddle: COL.dark, bell: COL.yellow, fish: COL.white,
  };
  RA.pelicanStyle = (seed = 3) => ({
    palette: RA.pelicanPalette,
    wobble: 1.6, boil: seed, wobbleFreq: 0.04,
    skip: ['rim', 'chainring', 'chain', 'glint'],
    partHook(x, p, color, pts) {
      if (p.role === 'body') {
        C.fill(x, pts, color);
        // white kaolin dot rows on the body (Tassili decoration)
        const b = G.bounds(pts);
        for (let row = 0; row < 3; row++) {
          for (let i = 0; i < 9; i++) {
            const px = b.x0 + 40 + i * 17 + row * 6, py = b.y0 + 64 + row * 14 + Math.sin(i) * 2;
            if (G.pointInPoly(px, py, pts)) C.fill(x, G.circle(px, py, 2.6, 6), COL.white);
          }
        }
        return true;
      }
      if (p.role === 'neck') {
        C.fill(x, pts, color);
        return true;
      }
      if (p.role === 'tire') {
        C.stroke(x, pts, color, 7, true);
        return true;
      }
      if (p.role === 'spoke') {
        C.stroke(x, pts, color, 4);
        return true;
      }
      return false;
    },
  });

  // -------------------------------------------------------------- scene -----
  let rock, erosion, shade, layer, lctx, baked;
  // world placement
  const CAVEMAN = { x: 760, y: 760 };
  const ORDER_FISH = { x: 980, y: 520 };
  const PEL_X0 = 2320; // painted pelican world x (screen 820 when camX = 1500)
  const COWS = [
    { x: 3060, y: 930, s: 0.95, seed: 2 }, { x: 3290, y: 975, s: 0.8, seed: 5, flip: true }, { x: 3480, y: 925, s: 1.05, seed: 8 },
    { x: 3770, y: 970, s: 0.85, seed: 11 }, { x: 4020, y: 930, s: 0.95, seed: 13, flip: true }, { x: 4380, y: 965, s: 0.9, seed: 17 },
    { x: 4640, y: 935, s: 1.0, seed: 19 }, { x: 4900, y: 975, s: 0.85, seed: 23, flip: true },
  ];

  function camX(t) {
    if (t < 3.0) return 0;
    if (t < 4.3) return M.lerp(0, 1500, E.inOutCubic((t - 3.0) / 1.3));
    if (t < 6.0) return 1500;
    // accelerate into a steady ride: v = 300 px/s after a 1.2 s ease-in
    const tt = t - 6.0;
    const ramp = 1.2;
    const v = 300;
    const d = tt < ramp ? (v * tt * tt) / (2 * ramp) : (v * ramp) / 2 + v * (tt - ramp);
    return 1500 + d;
  }
  RA.camX = camX;

  // static paintings baked onto the rock canvas
  function bakePaintings(w, h) {
    const lay = C.make(w, h), x = lay.getContext('2d');
    // hand stencils
    [[300, 300, 0.9, -0.3], [420, 230, 0.75, 0.2], [1700, 260, 0.8, 0.1], [2950, 250, 0.7, -0.2], [5000, 300, 0.85, 0.25], [5150, 230, 0.7, -0.1]].forEach(([hx, hy, s, r], i) =>
      RA.handStencil(x, hx, hy, s, r, 40 + i));
    // old herd far left behind the customer
    RA.cow(x, 260, 640, 0.7, { seed: 21, col: COL.purple });
    RA.cow(x, 1260, 700, 0.75, { seed: 22, flip: true });
    RA.giraffe(x, 1500, 560, 0.9, { seed: 3 });
    RA.ostrich(x, 1830, 640, 0.9);
    RA.ostrich(x, 1910, 660, 0.8);
    // the river along the pelican's stretch
    RA.river(x, 1960, 3000, 900);
    RA.fish(x, 2130, 930, 1.3, 0.1);
    RA.fish(x, 2380, 975, 1.1, -0.2, COL.yellow);
    RA.fish(x, 2780, 960, 1.2, -0.15, COL.yellow);
    RA.fish(x, 2900, 915, 1.0, 0.2);
    // hippo head in the river
    C.fill(x, G.spline([[2560, 930], [2600, 900], [2660, 904], [2690, 928], [2650, 946], [2580, 946]], 5, true), COL.purple);
    C.fill(x, G.circle(2610, 902, 7, 8), COL.purple);
    C.fill(x, G.circle(2634, 900, 7, 8), COL.purple);
    // dancers + round-head figures in the title section
    const r = PEL.rng(99);
    for (let i = 0; i < 7; i++) {
      const hx = 5000 + i * 95, hy = 690 + Math.sin(i) * 16;
      RA.human(x, hx, hy, 0.9, { la: [2.4 + r() * 0.5, 0.4], ra: [-2.2 - r() * 0.5, -0.5], ll: [0.5, -0.4], rl: [-0.3, 0.6] }, { decor: i % 2 === 0, col: i % 3 ? COL.red : COL.purple });
    }
    // herders with bows near the herd
    RA.human(x, 3170, 1000, 0.95, { la: [1.4, 0.2], ra: [-0.3, -0.2] }, { decor: true });
    brush(x, G.quad([3196, 930], [3236, 900], [3200, 870], 10), 3, COL.dark, 7);
    RA.human(x, 4200, 1010, 0.9, { la: [0.4, 0.2], ra: [-1.2, -0.6] });
    RA.giraffe(x, 3500, 600, 1.0, { seed: 9 });
    RA.giraffe(x, 3640, 630, 0.85, { seed: 12 });
    // archers frieze high on the wall
    for (let i = 0; i < 6; i++) RA.human(x, 160 + i * 120, 230 + (i % 2) * 14, 0.7, { la: [1.6, 0.1], ra: [1.3, -0.4], ll: [0.5, -0.2], rl: [-0.45, 0.3] }, { col: i % 2 ? COL.red2 : COL.purple });
    // ochre dot rows & signs
    for (let i = 0; i < 40; i++) C.fill(x, G.circle(5200 + (i % 10) * 18, 560 + Math.floor(i / 10) * 18, 4, 6), COL.red2);
    brush(x, G.ellipse(5420, 700, 60, 60, 0, 30), 6, COL.red, 3);
    brush(x, [[5360, 700], [5480, 700]], 6, COL.red, 4);
    return lay;
  }

  PEL.scene({
    id: 'cave',
    year: -4000,
    place: '撒哈拉 · 阿杰尔高原岩画',
    placeEn: "Sahara · Tassili n'Ajjer Rock Art",
    fresh: 100,
    hudAt: 6.3,
    transitionIn: 'none',
    cues: [
      { t: 1.1, sfx: 'swish' }, { t: 1.6, sfx: 'swish' }, { t: 2.0, sfx: 'swish' }, { t: 2.25, sfx: 'pluck', gain: 0.6 },
      { t: 2.4, sfx: 'ding' }, { t: 3.0, sfx: 'whoosh' }, { t: 4.4, sfx: 'pop', gain: 0.4 }, { t: 4.65, sfx: 'splash' },
      { t: 5.25, sfx: 'pop' }, { t: 6.0, sfx: 'bell' }, { t: 7.5, sfx: 'ooh', gain: 0.5 }, { t: 9.6, sfx: 'gong' },
    ],
    init() {
      rock = RA.makeRock(ROCK_W, H, 11);
      erosion = RA.makeErosion(ROCK_W, H, 23);
      // shade = rock luminance field used to tint paint so it "soaks" into stone
      shade = rock;
      baked = bakePaintings(ROCK_W, H);
      const tmp = C.make(ROCK_W, H), tx = tmp.getContext('2d');
      tx.drawImage(baked, 0, 0);
      tx.globalCompositeOperation = 'destination-out';
      tx.drawImage(erosion, 0, 0);
      tx.globalCompositeOperation = 'source-atop';
      tx.globalAlpha = 0.3;
      tx.drawImage(rock, 0, 0);
      const rx = rock.getContext('2d');
      rx.globalAlpha = 0.9;
      rx.globalCompositeOperation = 'multiply';
      rx.drawImage(tmp, 0, 0);
      rx.globalCompositeOperation = 'source-over';
      rx.globalAlpha = 0.5;
      rx.drawImage(tmp, 0, 0);
      rx.globalAlpha = 1;
      layer = C.make(W, H);
      lctx = layer.getContext('2d');
      RA.rock = rock;
      RA.erosion = erosion;
    },
    render(ctx, t) {
      const tAbs = this.start + t;
      const cx = camX(t);
      ctx.drawImage(rock, -cx, 0);
      lctx.setTransform(1, 0, 0, 1, 0, 0);
      lctx.clearRect(0, 0, W, H);
      lctx.save();
      lctx.translate(-cx, 0);

      // ---- the customer: painted caveman painting the order -------------
      const paintK = M.inv(0.9, 2.3, t);
      const armUp = M.smooth(0.6, 1.0, t) * (1 - M.smooth(2.6, 3.0, t));
      const strokeWave = Math.sin(t * 9) * 0.15 * (paintK > 0 && paintK < 1 ? 1 : 0);
      const rub = t > 2.9 ? Math.sin(t * 10) * 0.25 : 0;
      const pose = {
        la: [M.lerp(0.3, 2.3 + strokeWave, armUp), M.lerp(0.3, 0.35, armUp)],
        ra: t > 2.9 ? [-0.9 + rub, -1.6] : [-0.35, -0.3],
        headX: armUp * 2,
      };
      const cm = RA.human(lctx, CAVEMAN.x, CAVEMAN.y, 2.1, pose, { decor: true, feather: true, cloth: COL.yellow });
      // brush in hand
      brush(lctx, [cm.handL, [cm.handL[0] + 16, cm.handL[1] - 30]], 5, COL.dark, 3);
      // the order: fish + one tally stroke, painted progressively
      const fishOutline = G.transform(G.spline([[-60, 0], [-16, -32], [40, -22], [70, 0], [40, 22], [-16, 32]], 8, true), ORDER_FISH.x, ORDER_FISH.y, 1.6);
      const tailOutline = G.transform([[-56, 0], [-96, -30], [-84, 0], [-96, 30], [-56, 0]], ORDER_FISH.x, ORDER_FISH.y, 1.6);
      const k1 = E.inOutQuad(M.inv(0.9, 1.7, t)), k2 = E.inOutQuad(M.inv(1.7, 2.05, t)), k3 = E.inOutQuad(M.inv(2.1, 2.3, t));
      if (k1 > 0) brush(lctx, G.partial(fishOutline, k1), 10, COL.red, 5);
      if (k2 > 0) brush(lctx, G.partial(tailOutline, k2), 10, COL.red, 6);
      if (k2 >= 1) C.fill(lctx, G.circle(ORDER_FISH.x + 72, ORDER_FISH.y - 8, 7, 8), COL.red);
      if (k3 > 0) brush(lctx, G.partial([[ORDER_FISH.x + 190, ORDER_FISH.y - 60], [ORDER_FISH.x + 186, ORDER_FISH.y + 60]], k3), 14, COL.red, 7);
      // ---- cattle that turn to stare at the passing pelican -------------
      const pelWorld = t < 6 ? PEL_X0 : cx + PEL.ANCHOR.x;
      for (const c of COWS) {
        const d = pelWorld + 60 - c.x;
        const look = M.smooth(-420, -120, d) * (1 - M.smooth(380, 700, d));
        RA.cow(lctx, c.x, c.y, c.s, { seed: c.seed, flip: c.flip, headTurn: look * (c.flip ? -0.5 : 0.55) });
      }
      lctx.restore();

      // ---- the painted pelican -----------------------------------------
      const alive = M.smooth(4.1, 4.4, t);
      const crank = t < 6.0 ? PEL.crankAt(this.start + 6.0) : PEL.crankAt(tAbs);
      const px = t < 6.0 ? PEL_X0 - cx : PEL.ANCHOR.x;
      const catchK = M.inv(4.6, 5.25, t);
      const caught = t >= 5.25;
      const opts = {
        x: px, y: PEL.ANCHOR.y, crank,
        bike: 'safety', spokes: 4,
        fish: caught ? 'fresh' : null,
        eye: t < 4.2 ? 'half' : t < 4.6 ? 'wide' : caught && t < 6.2 ? 'happy' : 'open',
        blink: M.pulse(t, 4.25, 0.12),
        look: t > 4.2 && t < 4.9 ? [-0.6, 0.9] : [0, 0],
        beakOpen: M.pulse(t, 5.05, 0.45) * 1.0,
        headTilt: M.pulse(t, 4.9, 0.55) * 0.18,
        bell: M.inv(6.0, 6.6, t) < 1 && t > 6.0 ? 1 - M.inv(6.0, 6.6, t) : 0,
      };
      lctx.save();
      PEL.pelican.draw(lctx, opts, RA.pelicanStyle(3));
      lctx.restore();
      // the leaping fish (arc from river to beak)
      if (catchK > 0 && catchK < 1) {
        const from = [PEL_X0 - cx + 300, 930];
        const info = PEL.pelican.parts({ ...opts, beakOpen: 1 }).info;
        const to = PEL.pelican.toScreen(opts, info.pouchCenter);
        const k = E.inOutQuad(catchK);
        const fx = M.lerp(from[0], to[0], k), fy = M.lerp(from[1], to[1], k) - Math.sin(k * Math.PI) * 220;
        RA.fish(lctx, fx, fy, 1.1, -Math.cos(k * Math.PI) * 1.2 + Math.PI, COL.white);
        // splash marks
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + (i - 2.5) * 0.35, rr = 30 + catchK * 90;
          C.fill(lctx, G.circle(from[0] + Math.cos(a) * rr, from[1] + Math.sin(a) * rr * 0.8, 5 * (1 - catchK), 6), COL.white);
        }
      }

      // ---- painted title -------------------------------------------------
      if (t > 9.4) {
        const reveal = E.inOutCubic(M.inv(9.7, 11.0, t));
        const out = 1 - M.smooth(12.9, 13.5, t);
        lctx.save();
        lctx.globalAlpha = out;
        lctx.beginPath();
        lctx.rect(0, 0, 160 + reveal * 1300, 330);
        lctx.clip();
        T.draw(lctx, '鹈鹕骑车六千年', 760, 232, { size: 168, font: 'brush', color: COL.red, align: 'center' });
        lctx.restore();
        const sub = M.smooth(11.1, 11.7, t) * out;
        T.draw(lctx, '一份迟到了六千年的外卖', 760, 318, { size: 50, font: 'brush', color: COL.dark, align: 'center', alpha: sub, spacing: 6 });
        T.draw(lctx, 'THE 6,000-YEAR DELIVERY', 760, 368, { size: 22, font: 'serif', weight: 700, color: COL.dark, align: 'center', alpha: M.smooth(11.6, 12.2, t) * out, spacing: 10 });
      }

      RA.applyPaint(ctx, layer, erosion, shade, -cx, 0.92, t > 9.4 ? 0.45 : 0.8);

      // ---- firelight ----------------------------------------------------
      const flick = 0.9 + 0.1 * PEL.noise(t * 7, 0, 5) + 0.04 * Math.sin(t * 23);
      const amb = M.lerp(0.55, 1, M.smooth(0, 2.4, t));
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      const g = ctx.createRadialGradient(W * 0.32, H * 1.05, 80, W * 0.5, H * 0.5, W * 0.85);
      g.addColorStop(0, `rgba(255,214,160,1)`);
      g.addColorStop(0.55, `rgba(${(235 * flick * amb) | 0},${(185 * flick * amb) | 0},${(140 * amb) | 0},1)`);
      g.addColorStop(1, `rgba(${(120 * amb) | 0},${(70 * amb) | 0},${(50 * amb) | 0},1)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'screen';
      const g2 = ctx.createRadialGradient(W * 0.25, H * 1.1, 10, W * 0.25, H * 1.1, 900);
      g2.addColorStop(0, `rgba(255,140,50,${0.28 * flick})`);
      g2.addColorStop(1, 'rgba(255,140,50,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      C.vignette(ctx, 0.5, '20,8,2', 0.4);
      // ---- order toast (modern UI intrudes on the stone age) -----------
      const toastIn = E.outBack(M.inv(2.4, 2.85, t)), toastOut = E.inCubic(M.inv(4.3, 4.7, t));
      if (toastIn > 0 && toastOut < 1) {
        const ty = M.lerp(-200, 60, toastIn) - toastOut * 260;
        const tw = 760, tx0 = (W - tw) / 2;
        ctx.save();
        ctx.shadowColor = 'rgba(30,15,5,.45)';
        ctx.shadowBlur = 40;
        ctx.shadowOffsetY = 14;
        ctx.fillStyle = 'rgba(255,252,246,.97)';
        PEL.roundRect(ctx, tx0, ty, tw, 168, 26);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#FFC300';
        PEL.roundRect(ctx, tx0 + 26, ty + 30, 86, 86, 22);
        ctx.fill();
        RA.fish(ctx, tx0 + 74, ty + 73, 0.95, 0, '#2a2016', '#FFC300');
        T.draw(ctx, '叮！您有新的订单', tx0 + 136, ty + 62, { size: 34, font: 'sans', weight: 700, color: '#1d1a16' });
        T.draw(ctx, '鱼 × 1', tx0 + tw - 34, ty + 62, { size: 34, font: 'sans', weight: 700, color: '#1d1a16', align: 'right' });
        T.draw(ctx, '送达地址：撒哈拉 · 某块岩壁（具体位置不详）', tx0 + 136, ty + 104, { size: 24, font: 'sans', color: '#6b625a' });
        T.draw(ctx, '下单时间：约公元前 4000 年', tx0 + 136, ty + 140, { size: 24, font: 'sans', color: '#6b625a' });
      }

    },
  });
})();
