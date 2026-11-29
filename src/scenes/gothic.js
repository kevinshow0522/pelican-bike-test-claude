// ============================================================================
// GOTHIC · 1320 — a page of an illuminated psalter on vellum: two columns of
// textura with rubrics, a historiated "O" on burnished gold, bar-and-spray
// borders with gold ivy, pen flourishing, and bas-de-page drolleries (the knight
// versus the snail, a rabbit with a sword, a monkey with bagpipes, hybrids).
// The pelican is a marginal drollery in tempera. Gag: the knight re-targets the
// pelican, his lance jams in the spokes, he vaults head-first into the "O"; the
// snail hitches a ride on the rack waving the knight's pennon.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const K_ = M.keys, TAU = M.TAU;
  const W = PEL.W, H = PEL.H;
  const hsh = PEL.hash;

  const P = {
    vel: '#efe1c1', ink: '#2a1c13', red: '#b3311f', blue: '#2c4ea8', blueD: '#1a2f6e', blueL: '#8fa8e0',
    rose: '#c66d82', roseD: '#8e3d55', roseL: '#efc0cb', gold: '#d2a64a', goldD: '#8f6a22', goldL: '#fbe7a6',
    green: '#4f8a52', greenD: '#2c5530', ver: '#cf4a2c', verD: '#8a2a16', white: '#fffaf0',
  };
  const LD = [-0.6, -0.8];
  const hx = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mixC = (a, b, k) => {
    const A = hx(a), B = hx(b);
    return '#' + A.map((v, i) => Math.max(0, Math.min(255, Math.round(v + (B[i] - v) * k))).toString(16).padStart(2, '0')).join('');
  };
  const disc = (x, cx, cy, r, col, a = 1) => { const g = x.globalAlpha; x.globalAlpha = g * a; x.fillStyle = col; x.beginPath(); x.arc(cx, cy, Math.max(0.3, r), 0, TAU); x.fill(); x.globalAlpha = g; };
  const ell = (x, cx, cy, rx, ry, rot, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, Math.max(0.3, rx), Math.max(0.3, ry), rot, 0, TAU); x.fill(); };
  const ln = (x, pts, col, w, a = 1) => { const g = x.globalAlpha; x.globalAlpha = g * a; C.stroke(x, pts, col, w); x.globalAlpha = g; };

  // ---------------------------------------------------------- timing ------
  const SCR = 40; // page scroll speed (px/s)
  const S = (t) => SCR * (t + 0.6);
  const PAGE_W = 2400;
  const OC = [779, 202], OR = 109, ORI = 72;
  const KS = 1.2; // knight scale // the big "O" (page coords)
  const RACK = [712, 670];
  const REAR = [698, 762];

  // ===================================================== tempera kit =====
  function pca(pts) {
    let cx = 0, cy = 0;
    for (const p of pts) { cx += p[0]; cy += p[1]; }
    cx /= pts.length; cy /= pts.length;
    let xx = 0, yy = 0, xy = 0;
    for (const p of pts) { const dx = p[0] - cx, dy = p[1] - cy; xx += dx * dx; yy += dy * dy; xy += dx * dy; }
    const ang = 0.5 * Math.atan2(2 * xy, xx - yy), ux = Math.cos(ang), uy = Math.sin(ang);
    let b0 = 1e9, b1 = -1e9;
    for (const p of pts) { const v = -(p[0] - cx) * uy + (p[1] - cy) * ux; if (v < b0) b0 = v; if (v > b1) b1 = v; }
    return { cx, cy, b: (b1 - b0) / 2 };
  }
  function normals(pts) {
    const n = pts.length;
    let ar = 0;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
    const sg = ar > 0 ? 1 : -1, nor = [], dot = [];
    for (let i = 0; i < n; i++) {
      const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
      let tx = b[0] - a[0], ty = b[1] - a[1];
      const d = Math.hypot(tx, ty) || 1;
      tx /= d; ty /= d;
      nor.push([sg * ty, -sg * tx]);
      dot.push(sg * ty * LD[0] - sg * tx * LD[1]);
    }
    return { nor, dot };
  }
  function runs(n, pred) {
    const out = [];
    let s = -1;
    for (let i = 0; i < n; i++) if (!pred(i)) { s = i; break; }
    if (s < 0) return [[...Array(n).keys()]];
    let cur = null;
    for (let k = 1; k <= n; k++) {
      const i = (s + k) % n;
      if (pred(i)) { (cur = cur || []).push(i); } else if (cur) { out.push(cur); cur = null; }
    }
    if (cur) out.push(cur);
    return out;
  }
  // flat tempera fill, darker crescent on the shadow side, white contour-parallel
  // hatching on the lit side, black pen outline
  function tfill(x, pts, base, shd, o = {}) {
    const q = pca(pts);
    C.path(x, pts, true);
    x.fillStyle = base;
    x.fill();
    if (q.b > 2.5 && shd) {
      x.save();
      C.path(x, pts, true);
      x.clip();
      x.fillStyle = shd;
      x.fill();
      const k = Math.min(9, Math.max(1.6, q.b * 0.34));
      x.translate(LD[0] * k, LD[1] * k);
      C.path(x, pts, true);
      x.fillStyle = base;
      x.fill();
      x.restore();
    }
    if (q.b > 3.5 && o.hatch !== false) {
      const rp = G.resample(pts.concat([pts[0]]), 3);
      const { nor, dot } = normals(rp);
      const lv = Math.min(3, Math.floor(q.b / 3));
      x.strokeStyle = o.hatch || P.white;
      x.lineWidth = o.hw || 0.95;
      x.globalAlpha = 0.9;
      for (let j = 0; j < lv; j++) {
        const d = 2.4 + j * 2.3;
        for (const r of runs(rp.length, (i) => dot[i] > 0.38 + j * 0.12)) {
          if (r.length < 3) continue;
          const cut = Math.floor(r.length * 0.12 * j);
          const rr = r.slice(cut, r.length - cut);
          if (rr.length < 2) continue;
          x.beginPath();
          rr.forEach((i, m) => { const px = rp[i][0] - nor[i][0] * d, py = rp[i][1] - nor[i][1] * d; m ? x.lineTo(px, py) : x.moveTo(px, py); });
          x.stroke();
        }
      }
      x.globalAlpha = 1;
    }
    if (o.ow !== 0) {
      C.path(x, pts, true);
      x.strokeStyle = o.oc || P.ink;
      x.lineWidth = o.ow || 2;
      x.lineJoin = 'round';
      x.stroke();
    }
  }
  function tline(x, pts, w, col, o = {}) {
    C.stroke(x, pts, o.oc || P.ink, w + (o.ow != null ? o.ow : 2.6), !!o.closed);
    C.stroke(x, pts, col, w, !!o.closed);
    if (w >= 3.5 && !o.closed) ln(x, G.partial(pts, 0.85).map(([px, py]) => [px - w * 0.2, py - w * 0.28]), P.white, 0.9, 0.85);
  }
  // burnished gold fill (+ optional mask for the moving glint)
  function goldFill(x, pts, mask, o = {}) {
    const b = G.bounds(pts);
    const g = x.createLinearGradient(b.x0, b.y0, b.x1, b.y1);
    g.addColorStop(0, '#e9c769'); g.addColorStop(0.45, P.gold); g.addColorStop(1, '#a9802f');
    C.path(x, pts, true);
    x.fillStyle = g;
    x.fill();
    if (mask) C.fill(mask, pts, '#fff');
    if (o.ow !== 0) { C.path(x, pts, true); x.strokeStyle = P.ink; x.lineWidth = o.ow || 1.2; x.stroke(); }
  }

  // ======================================================= textura =======
  const MIN = [[-0.1, -0.02], [0.02, 0.1], [0.02, 0.9], [0.14, 1.0]];
  const BOWL_L = [[0.44, 0.1], [0.2, -0.02], [0.04, 0.14], [0.04, 0.86], [0.2, 1.0], [0.44, 0.9]];
  const GL = {
    i: { w: 0.3, s: [MIN, [[-0.02, -0.4], [0.07, -0.32]]] },
    n: { w: 0.62, s: [[[-0.1, -0.02], [0.02, 0.1], [0.02, 1.0]], [[0.02, 0.14], [0.16, -0.02], [0.42, 0.1], [0.42, 0.9], [0.54, 1.0]]] },
    m: { w: 0.98, s: [[[-0.1, -0.02], [0.02, 0.1], [0.02, 1.0]], [[0.02, 0.14], [0.16, -0.02], [0.4, 0.1], [0.4, 1.0]], [[0.4, 0.14], [0.54, -0.02], [0.78, 0.1], [0.78, 0.9], [0.9, 1.0]]] },
    u: { w: 0.62, s: [[[-0.1, -0.02], [0.02, 0.1], [0.02, 0.9], [0.14, 1.0], [0.42, 0.88]], [[0.3, -0.02], [0.42, 0.1], [0.42, 0.9], [0.54, 1.0]]] },
    o: { w: 0.6, s: [[[0.04, 0.14], [0.18, -0.02], [0.44, 0.1], [0.44, 0.86], [0.3, 1.0], [0.04, 0.9], [0.04, 0.14]]] },
    c: { w: 0.52, s: [BOWL_L] },
    e: { w: 0.54, s: [BOWL_L, [[0.04, 0.46], [0.42, 0.26], [0.42, 0.1]]] },
    a: { w: 0.6, s: [[[0.06, 0.12], [0.22, -0.02], [0.44, 0.1], [0.44, 0.9], [0.54, 1.0]], [[0.44, 0.42], [0.08, 0.56], [0.06, 0.9], [0.2, 1.0], [0.44, 0.86]]] },
    d: { w: 0.62, s: [[[0.44, 1.0], [0.44, 0.1], [0.12, -0.52]], BOWL_L] },
    b: { w: 0.6, s: [[[-0.1, -0.56], [0.02, -0.64], [0.02, 1.0]], [[0.02, 0.14], [0.2, -0.02], [0.44, 0.1], [0.44, 0.86], [0.3, 1.0], [0.02, 1.0]]] },
    l: { w: 0.34, s: [[[-0.1, -0.56], [0.02, -0.64], [0.02, 0.9], [0.14, 1.0]]] },
    h: { w: 0.62, s: [[[-0.1, -0.56], [0.02, -0.64], [0.02, 1.0]], [[0.02, 0.14], [0.16, -0.02], [0.42, 0.1], [0.42, 1.1], [0.3, 1.32]]] },
    t: { w: 0.44, s: [[[0.02, -0.34], [0.02, 0.9], [0.16, 1.0], [0.34, 0.92]], [[-0.1, 0.02], [0.34, 0.02]]] },
    r: { w: 0.44, s: [[[-0.1, -0.02], [0.02, 0.1], [0.02, 1.0]], [[0.02, 0.14], [0.18, -0.02], [0.36, 0.08]]] },
    s: { w: 0.5, s: [[[0.4, 0.1], [0.2, -0.02], [0.04, 0.14], [0.08, 0.4], [0.34, 0.56], [0.42, 0.82], [0.26, 1.0], [0.0, 0.9]]] },
    p: { w: 0.6, s: [[[-0.1, -0.02], [0.02, 0.1], [0.02, 1.52]], [[0.02, 0.14], [0.2, -0.02], [0.44, 0.1], [0.44, 0.86], [0.3, 1.0], [0.02, 0.96]], [[-0.1, 1.52], [0.14, 1.52]]] },
    q: { w: 0.6, s: [BOWL_L, [[0.44, 0.0], [0.44, 1.52]], [[0.32, 1.52], [0.56, 1.52]]] },
    g: { w: 0.6, s: [[[0.44, 0.1], [0.2, -0.02], [0.04, 0.14], [0.04, 0.7], [0.2, 0.82], [0.44, 0.72]], [[0.44, 0.0], [0.44, 1.26], [0.3, 1.46], [0.02, 1.36]]] },
    f: { w: 0.42, s: [[[0.02, 1.44], [0.02, -0.36], [0.16, -0.6], [0.38, -0.5]], [[-0.1, 0.04], [0.3, 0.04]]] },
    x: { w: 0.54, s: [[[0.0, 0.0], [0.46, 1.0]], [[0.46, 0.0], [0.0, 1.0]]] },
    y: { w: 0.62, s: [[[-0.1, -0.02], [0.02, 0.1], [0.02, 0.9], [0.14, 1.0], [0.42, 0.88]], [[0.3, -0.02], [0.42, 0.1], [0.42, 1.3], [0.26, 1.5], [0.06, 1.42]]] },
    '.': { w: 0.3, s: [[[0.04, 0.86], [0.14, 0.98]]] },
    ':': { w: 0.3, s: [[[0.04, 0.3], [0.14, 0.42]], [[0.04, 0.86], [0.14, 0.98]]] },
  };
  GL.v = GL.u; GL.j = GL.i; GL.k = GL.h; GL.z = GL.s; GL.w = GL.m;
  const NIB = [Math.cos(-0.72), Math.sin(-0.72)];
  // lay one word of broad-nib textura; returns advance width
  function word(x, str, px, base, h, nib, col) {
    let cx = px;
    x.beginPath();
    for (const ch of str) {
      const g = GL[ch];
      if (!g) { cx += h * 0.3; continue; }
      for (const st of g.s) {
        for (let i = 0; i < st.length - 1; i++) {
          const a = [cx + st[i][0] * h, base - h + st[i][1] * h], b = [cx + st[i + 1][0] * h, base - h + st[i + 1][1] * h];
          const nx = NIB[0] * nib / 2, ny = NIB[1] * nib / 2;
          x.moveTo(a[0] + nx, a[1] + ny); x.lineTo(b[0] + nx, b[1] + ny); x.lineTo(b[0] - nx, b[1] - ny); x.lineTo(a[0] - nx, a[1] - ny); x.closePath();
        }
      }
      cx += g.w * h + h * 0.1;
    }
    if (x) { x.fillStyle = col; x.fill('nonzero'); }
    return cx - px;
  }
  const wordW = (str, h) => { let w = 0; for (const ch of str) { const g = GL[ch]; w += g ? g.w * h + h * 0.1 : h * 0.3; } return w; };

  const PSALM = ('mnes gentes plaudite manibus iubilate deo in voce exultationis quoniam dominus excelsus terribilis rex magnus super omnem terram ' +
    'subiecit populos nobis et gentes sub pedibus nostris elegit nobis hereditatem suam speciem iacob quam dilexit ascendit deus in iubilo ' +
    'et dominus in voce tube psallite deo nostro psallite psallite regi nostro psallite quoniam rex omnis terre deus psallite sapienter ' +
    'regnavit deus super gentes deus sedet super sedem sanctam suam principes populorum congregati sunt cum deo abraham quoniam dii fortes ' +
    'terre vehementer elevati sunt gloria patri et filio et spiritui sancto sicut erat in principio et nunc et semper et in secula seculorum amen ' +
    'magnificabo te domine quoniam suscepisti me nec delectasti inimicos meos super me domine deus meus clamavi ad te et sanasti me').split(' ');
  const PSALM2 = ('agnus dominus et laudabilis nimis in civitate dei nostri in monte sancto eius fundatur exultatione universe terre mons syon latera aquilonis ' +
    'civitas regis magni deus in domibus eius cognoscetur cum suscipiet eam quoniam ecce reges terre congregati sunt').split(' ');

  // ===================================================== page bake =======
  let PAGE = null, GMASK = null, GOLDPTS = [];
  const LH = 15, LS = 38, BASE0 = 58, NIBW = 3.8;
  function setLines(x, words, x0, x1, lines, col, startIdx, opts = {}) {
    let wi = startIdx;
    for (const [base, lx0, lx1] of lines) {
      const row = [];
      let w = 0;
      while (wi < words.length) {
        const ww = wordW(words[wi], LH);
        if (row.length && w + ww + 6 > lx1 - lx0) break;
        row.push(words[wi]); w += ww + (row.length > 1 ? 6 : 0); wi++;
      }
      const gap = row.length > 1 ? Math.min(14, 6 + (lx1 - lx0 - w) / (row.length - 1)) : 0;
      let cx = lx0;
      row.forEach((wd, k) => {
        const c = mixC(col, '#4a3324', hsh(wi, k) * 0.25);
        word(x, wd, cx, base, LH, NIBW, c);
        if (hsh(wi, k, 7) < 0.07) ln(x, [[cx + 2, base - LH - 4], [cx + wordW(wd, LH) - 2, base - LH - 5]], c, 1.2);
        cx += wordW(wd, LH) + gap;
      });
      if (opts.filler && cx < lx1 - 40 && cx > (lx0 + lx1) / 2) lineFiller(x, cx + 4, base, lx1);
    }
    return wi;
  }
  function lineFiller(x, a, base, b) {
    const y = base - LH + 1, h = LH - 2;
    x.fillStyle = P.blue; x.fillRect(a, y, b - a, h);
    x.fillStyle = P.red; for (let px = a + 3; px < b - 6; px += 14) x.fillRect(px, y + 2, 7, h - 4);
    x.strokeStyle = P.ink; x.lineWidth = 0.8; x.strokeRect(a, y, b - a, h);
    for (let px = a + 10; px < b - 4; px += 14) { disc(x, px, y + h / 2, 1.6, P.gold); GOLDPTS.push([px, y + h / 2]); disc(GMASK, px, y + h / 2, 1.6, '#fff'); }
  }
  function penwork(x, cx, top, hgt, col, seed) {
    // flourishing around a small initial: hairline loops and a long descending tail
    const R = PEL.rng(seed);
    x.strokeStyle = col; x.lineWidth = 0.9;
    for (let k = 0; k < 7; k++) {
      x.beginPath();
      const r = 5 + k * 3.2;
      x.arc(cx, top + hgt / 2, r, Math.PI * 0.55, Math.PI * 1.45);
      x.stroke();
    }
    x.beginPath();
    x.moveTo(cx - 24, top - 6); x.lineTo(cx - 24, top + hgt + 120);
    x.stroke();
    for (let y = top + hgt; y < top + hgt + 116; y += 9) {
      x.beginPath(); x.arc(cx - 24 - 4, y, 3.6, -Math.PI / 2, Math.PI / 2); x.stroke();
      if (R() < 0.4) { x.beginPath(); x.arc(cx - 34, y + 4, 2.2, 0, TAU); x.stroke(); }
    }
    for (let k = 0; k < 5; k++) { const y = top - 4 - k * 6; x.beginPath(); x.moveTo(cx - 20, y); x.quadraticCurveTo(cx - 4, y - 8, cx + 16 + k * 6, y - 2); x.stroke(); }
  }
  function smallInitial(x, ch, px, base, lines, body, pen, seed) {
    const hgt = LS * (lines - 1) + LH + 6, top = base - LH - 4;
    penwork(x, px + 14, top, hgt, pen, seed);
    x.save();
    x.font = `900 ${hgt + 4}px "Noto Serif SC", serif`;
    x.textBaseline = 'top';
    x.fillStyle = body; x.fillText(ch, px, top - 2);
    x.strokeStyle = P.ink; x.lineWidth = 1; x.strokeText(ch, px, top - 2);
    x.fillStyle = P.white; x.globalAlpha = 0.85;
    x.fillRect(px + hgt * 0.22, top + hgt * 0.3, 1.2, hgt * 0.4);
    x.restore();
  }
  function ivy(x, cx, cy, s, ang, mask, col) {
    const base = [[0, 0], [-0.42, -0.22], [-0.6, -0.62], [-0.24, -0.6], [0, -1.05], [0.24, -0.6], [0.6, -0.62], [0.42, -0.22]];
    const pts = G.transform(G.spline(base, 4, true), cx, cy, s, ang);
    if (col) tfill(x, pts, col[0], col[1], { ow: 1.1, hatch: false });
    else { goldFill(x, pts, mask, { ow: 1.1 }); if (mask) GOLDPTS.push([cx + Math.sin(ang) * s * 0.5, cy - Math.cos(ang) * s * 0.5]); }
    ln(x, G.transform([[0, -0.05], [0, -0.7]], cx, cy, s, ang), P.ink, 0.8, 0.8);
  }
  function spray(x, sx, sy, ang, len, curl, seed, mask) {
    const R = PEL.rng(seed);
    const pts = [];
    let a = ang, px = sx, py = sy;
    const n = Math.round(len / 6);
    for (let i = 0; i <= n; i++) {
      pts.push([px, py]);
      const k = i / n;
      a += curl * (0.02 + k * k * 0.22);
      px += Math.cos(a) * 6; py += Math.sin(a) * 6;
    }
    ln(x, pts, P.ink, 1.1);
    for (let i = 6; i < pts.length - 3; i += 7 + Math.floor(R() * 4)) {
      const p = pts[i], q = pts[i + 1], ta = Math.atan2(q[1] - p[1], q[0] - p[0]), side = (i / 7) % 2 < 1 ? 1 : -1;
      const st = [p[0] + Math.cos(ta + side * 1.2) * 10, p[1] + Math.sin(ta + side * 1.2) * 10];
      ln(x, [p, st], P.ink, 0.9);
      const r = R();
      if (r < 0.62) ivy(x, st[0], st[1], 12 + R() * 5, ta + side * 1.2 + Math.PI / 2, mask, null);
      else if (r < 0.82) ivy(x, st[0], st[1], 11 + R() * 4, ta + side * 1.2 + Math.PI / 2, mask, R() < 0.5 ? [P.blue, P.blueD] : [P.rose, P.roseD]);
      else { goldFill(x, G.circle(st[0], st[1], 3.4, 10), mask, { ow: 0.9 }); GOLDPTS.push(st); for (let k = 0; k < 3; k++) { const aa = ta + side * 1.2 + (k - 1) * 0.6; ln(x, [st, [st[0] + Math.cos(aa) * 9, st[1] + Math.sin(aa) * 9]], P.ink, 0.7); } }
    }
    const e = pts[pts.length - 1];
    goldFill(x, G.circle(e[0], e[1], 3, 10), mask, { ow: 0.9 });
  }
  function bar(x, x0, y0, x1, y1, mask, seed) {
    const horiz = x1 - x0 > y1 - y0;
    const L = horiz ? x1 - x0 : y1 - y0, th = horiz ? y1 - y0 : x1 - x0;
    const seg = 118;
    for (let s = 0, k = 0; s < L; s += seg, k++) {
      const a = s, b = Math.min(L, s + seg);
      const rect = horiz ? [[x0 + a, y0], [x0 + b, y0], [x0 + b, y1], [x0 + a, y1]] : [[x0, y0 + a], [x1, y0 + a], [x1, y0 + b], [x0, y0 + b]];
      const blue = (k + seed) % 2 === 0;
      tfill(x, rect, blue ? P.blue : P.rose, blue ? P.blueD : P.roseD, { ow: 1.2, hatch: false });
      // white pen filigree: a running wave with dots
      const pts = [];
      for (let u = a + 6; u <= b - 6; u += 2) { const v = Math.sin((u - a) * 0.28) * th * 0.22; pts.push(horiz ? [x0 + u, (y0 + y1) / 2 + v] : [(x0 + x1) / 2 + v, y0 + u]); }
      ln(x, pts, P.white, 0.9, 0.9);
      for (let u = a + 12; u < b - 6; u += 11.2) disc(x, horiz ? x0 + u : (x0 + x1) / 2, horiz ? (y0 + y1) / 2 : y0 + u, 0.9, P.white, 0.9);
      // gold knot between segments
      const kc = horiz ? [x0 + a, (y0 + y1) / 2] : [(x0 + x1) / 2, y0 + a];
      if (s > 0) {
        const q = th * 0.95;
        goldFill(x, [[kc[0], kc[1] - q], [kc[0] + q, kc[1]], [kc[0], kc[1] + q], [kc[0] - q, kc[1]]], mask, { ow: 1.1 });
        disc(x, kc[0], kc[1], 2.2, P.red);
        GOLDPTS.push(kc);
      }
    }
  }
  function bakePage() {
    const cv = C.make(PAGE_W, H), x = cv.getContext('2d');
    GMASK = C.make(PAGE_W, H).getContext('2d');
    x.lineCap = 'round'; x.lineJoin = 'round';
    // ---- vellum
    const qw = 300, qh = 135, q = C.make(qw, qh), qx = q.getContext('2d'), img = qx.createImageData(qw, qh);
    for (let j = 0; j < qh; j++) for (let i = 0; i < qw; i++) {
      const n = PEL.fbm(i * 0.03, j * 0.03, 4, 7) - 0.5, n2 = PEL.fbm(i * 0.12, j * 0.12, 2, 9) - 0.5;
      const edge = Math.max(0, 1 - Math.min(j, qh - j) / 16) * 0.5;
      const p = (j * qw + i) * 4;
      img.data[p] = 239 + n * 22 + n2 * 8 - edge * 30; img.data[p + 1] = 225 + n * 24 + n2 * 8 - edge * 34; img.data[p + 2] = 193 + n * 28 + n2 * 6 - edge * 40; img.data[p + 3] = 255;
    }
    qx.putImageData(img, 0, 0);
    x.imageSmoothingEnabled = true;
    x.drawImage(q, 0, 0, PAGE_W, H);
    const R = PEL.rng(1320);
    // cockling: soft undulating light and shade
    for (let k = 0; k < 9; k++) {
      const cx = R() * PAGE_W, w = 160 + R() * 260;
      const g = x.createLinearGradient(cx - w, 0, cx + w, 60);
      g.addColorStop(0, 'rgba(255,250,235,0)'); g.addColorStop(0.45, k % 2 ? 'rgba(255,250,235,0.13)' : 'rgba(120,90,50,0.07)'); g.addColorStop(1, 'rgba(255,250,235,0)');
      x.fillStyle = g; x.fillRect(0, 0, PAGE_W, H);
    }
    // grain, hair follicles (in little groups), veins, stains
    const gt = C.make(256, 256), gx = gt.getContext('2d');
    for (let i = 0; i < 2600; i++) { gx.fillStyle = R() < 0.5 ? 'rgba(90,60,30,0.09)' : 'rgba(255,252,240,0.12)'; gx.fillRect(R() * 256, R() * 256, 0.8 + R(), 0.8 + R()); }
    x.fillStyle = x.createPattern(gt, 'repeat'); x.fillRect(0, 0, PAGE_W, H);
    for (let i = 0; i < 1400; i++) {
      const cx = R() * PAGE_W, cy = R() * H, n = 1 + Math.floor(R() * 3);
      for (let k = 0; k < n; k++) disc(x, cx + (R() - 0.5) * 3, cy + (R() - 0.5) * 3, 0.5 + R() * 0.6, 'rgba(80,52,28,0.45)');
    }
    for (let k = 0; k < 7; k++) {
      let px = R() * PAGE_W, py = R() * H, a = R() * TAU;
      const pts = [];
      for (let i = 0; i < 40; i++) { pts.push([px, py]); a += (R() - 0.5) * 0.4; px += Math.cos(a) * 8; py += Math.sin(a) * 8; }
      ln(x, pts, 'rgba(150,110,80,0.07)', 2 + R() * 2);
    }
    for (const [cx, cy, r] of [[2280, 980, 70], [180, 120, 40], [1520, 1040, 50], [960, 30, 28]]) {
      const g = x.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
      g.addColorStop(0, 'rgba(150,110,60,0.08)'); g.addColorStop(0.85, 'rgba(150,110,60,0.12)'); g.addColorStop(1, 'rgba(150,110,60,0)');
      x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    // ---- show-through of the verso's text (mirrored, faint)
    {
      const gc = C.make(PAGE_W, 380), gx2 = gc.getContext('2d');
      const L1 = [], L2 = [];
      for (let k = 0; k < 8; k++) { L1.push([BASE0 + k * LS + 5, 650, 1240]); L2.push([BASE0 + k * LS + 5, 1320, 1900]); }
      const w0 = setLines(gx2, PSALM, 650, 1240, L1, P.ink, 37);
      setLines(gx2, PSALM, 1320, 1900, L2, P.ink, w0 % PSALM.length);
      x.save(); x.globalAlpha = 0.075; x.translate(2550, 0); x.scale(-1, 1); x.drawImage(gc, 0, 0); x.restore();
    }
    // ---- ruling (plummet) and prickings
    x.strokeStyle = 'rgba(170,110,90,0.28)'; x.lineWidth = 0.8;
    for (let k = 0; k < 8; k++) { const y = BASE0 + k * LS; x.beginPath(); x.moveTo(560, y); x.lineTo(2040, y); x.stroke(); x.beginPath(); x.moveTo(560, y - LH); x.lineTo(2040, y - LH); x.stroke(); disc(x, 2330, y, 1.1, 'rgba(60,40,20,0.6)'); }
    for (const vx of [646, 1244, 1316, 1904]) { x.beginPath(); x.moveTo(vx, 0); x.lineTo(vx, H); x.stroke(); }
    // ---- text, column 1: rubric, then the big O with the psalm beside it
    word(x, 'in', 650, BASE0, LH, NIBW, P.red);
    let cx = 650 + wordW('in', LH) + 8;
    for (const w of ['finem', 'pro', 'filiis', 'chore', 'psalmus', 'dauid.']) { word(x, w, cx, BASE0, LH, NIBW, P.red); cx += wordW(w, LH) + 8; }
    const lines1 = [];
    for (let k = 1; k < 8; k++) lines1.push([BASE0 + k * LS, 926, 1240]);
    // yellow wash under the display letters after the initial
    x.fillStyle = 'rgba(235,190,70,0.35)'; x.fillRect(926, BASE0 + LS - LH - 2, wordW('mnes', LH) + 4, LH + 5);
    let wi = setLines(x, PSALM, 926, 1240, lines1, P.ink, 0, { filler: true });
    const lines2 = [];
    for (let k = 0; k < 5; k++) lines2.push([BASE0 + k * LS, 1320, 1900]);
    wi = setLines(x, PSALM, 1320, 1900, lines2, P.ink, wi, { filler: true });
    // rubric + two-line blue initial "M" with red penwork
    cx = 1320;
    for (const w of ['psalmus', 'cantici', 'filiis', 'chore', 'secunda', 'sabbati.']) { word(x, w, cx, BASE0 + 5 * LS, LH, NIBW, P.red); cx += wordW(w, LH) + 8; }
    lineFiller(x, cx + 6, BASE0 + 5 * LS, 1900);
    smallInitial(x, 'M', 1322, BASE0 + 6 * LS, 2, P.blue, P.red, 77);
    setLines(x, PSALM2, 1384, 1900, [[BASE0 + 6 * LS, 1384, 1900], [BASE0 + 7 * LS, 1384, 1900]], P.ink, 0);
    // a paragraph mark and a one-line gold initial in column 2
    // ---- the historiated initial O on a burnished gold ground
    const Q0 = [OC[0] - 129, OC[1] - 129], QS = 258;
    const sq = [[Q0[0], Q0[1]], [Q0[0] + QS, Q0[1]], [Q0[0] + QS, Q0[1] + QS], [Q0[0], Q0[1] + QS]];
    tfill(x, [[Q0[0] - 6, Q0[1] - 6], [Q0[0] + QS + 6, Q0[1] - 6], [Q0[0] + QS + 6, Q0[1] + QS + 6], [Q0[0] - 6, Q0[1] + QS + 6]], P.blue, P.blueD, { ow: 1.4, hatch: false });
    for (let k = 0; k < 40; k++) { const u = k / 40; for (const [px, py] of [[Q0[0] - 3 + u * (QS + 6), Q0[1] - 3], [Q0[0] - 3 + u * (QS + 6), Q0[1] + QS + 3], [Q0[0] - 3, Q0[1] - 3 + u * (QS + 6)], [Q0[0] + QS + 3, Q0[1] - 3 + u * (QS + 6)]]) disc(x, px, py, 1.1, P.white, 0.9); }
    goldFill(x, sq, GMASK, { ow: 1.2 });
    for (let k = 0; k < 56; k++) { const u = (k + 0.5) / 56; for (const [px, py] of [[Q0[0] + 8 + u * (QS - 16), Q0[1] + 8], [Q0[0] + 8 + u * (QS - 16), Q0[1] + QS - 8], [Q0[0] + 8, Q0[1] + 8 + u * (QS - 16)], [Q0[0] + QS - 8, Q0[1] + 8 + u * (QS - 16)]]) disc(x, px, py, 0.9, P.goldD, 0.8); }
    // counter: diapered ground with King David and his harp
    x.save();
    x.beginPath(); x.arc(OC[0], OC[1], ORI, 0, TAU); x.clip();
    x.fillStyle = P.roseD; x.fillRect(OC[0] - ORI, OC[1] - ORI, ORI * 2, ORI * 2);
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
      const px = OC[0] + i * 14 + (j % 2) * 7, py = OC[1] + j * 12;
      C.fill(x, [[px, py - 6], [px + 7, py], [px, py + 6], [px - 7, py]], (i + j) % 2 ? P.blue : P.roseD);
      disc(x, px, py, 1.3, P.gold); disc(GMASK, px, py, 1.3, '#fff');
    }
    david(x);
    x.restore();
    // the letter body: rose with white filigree and a blue inner rim
    const ring = G.circle(OC[0], OC[1], OR, 72).concat(G.circle(OC[0], OC[1], ORI, 72).reverse());
    C.path(x, ring, true); x.fillStyle = P.rose; x.fill('evenodd');
    x.save(); C.path(x, ring, true); x.clip('evenodd');
    x.fillStyle = P.roseD; x.beginPath(); x.arc(OC[0] + 7, OC[1] + 9, OR, 0, TAU); x.arc(OC[0] - 4, OC[1] - 5, ORI, 0, TAU, true); x.fill();
    x.fillStyle = P.rose; x.beginPath(); x.arc(OC[0] - 2, OC[1] - 3, OR - 7, 0, TAU); x.arc(OC[0] + 3, OC[1] + 4, ORI + 6, 0, TAU, true); x.fill();
    x.strokeStyle = P.white; x.lineWidth = 1;
    for (let k = 0; k < 18; k++) { const a = (k / 18) * TAU, r = (OR + ORI) / 2; x.beginPath(); x.arc(OC[0] + Math.cos(a) * r, OC[1] + Math.sin(a) * r, 9, a + 0.5, a + 2.6); x.stroke(); disc(x, OC[0] + Math.cos(a + 0.17) * r, OC[1] + Math.sin(a + 0.17) * r, 1.4, P.white); }
    for (let k = 0; k < 3; k++) { x.globalAlpha = 0.85; x.beginPath(); x.arc(OC[0], OC[1], OR - 6 - k * 3, Math.PI * 1.02, Math.PI * 1.42); x.stroke(); }
    x.globalAlpha = 1;
    x.restore();
    x.strokeStyle = P.blue; x.lineWidth = 4; x.beginPath(); x.arc(OC[0], OC[1], ORI + 2, 0, TAU); x.stroke();
    x.strokeStyle = P.ink; x.lineWidth = 1.4;
    x.beginPath(); x.arc(OC[0], OC[1], OR, 0, TAU); x.stroke();
    x.beginPath(); x.arc(OC[0], OC[1], ORI, 0, TAU); x.stroke();
    x.beginPath(); x.arc(OC[0], OC[1], ORI + 4, 0, TAU); x.stroke();
    // ---- bar-and-spray borders (the bottom bar is the pelican's road)
    bar(x, 604, 20, 620, 840, GMASK, 1);
    bar(x, 1962, 20, 1978, 840, GMASK, 0);
    bar(x, 150, 840, 2300, 856, GMASK, 0);
    for (const kx of [612, 1970]) { goldFill(x, [[kx - 14, 834], [kx + 14, 834], [kx + 14, 862], [kx - 14, 862]], GMASK, { ow: 1.2 }); disc(x, kx, 848, 6, P.blue); disc(x, kx, 848, 2.4, P.white); GOLDPTS.push([kx, 848]); }
    goldFill(x, [[612, 2], [630, 20], [612, 38], [594, 20]], GMASK);
    // the initial's tail joins the left bar
    tline(x, [[OC[0] - 135, OC[1]], [626, OC[1]]], 7, P.rose);
    bar(x, 604, 352, 1978, 366, GMASK, 1);
    for (let k = 0; k < 9; k++) spray(x, 700 + k * 150, 366, Math.PI / 2 + (k % 2 ? 0.7 : -0.7), 70 + (k % 3) * 25, k % 2 ? 1 : -1, 80 + k, GMASK);
    for (let k = 0; k < 3; k++) { spray(x, 620, 450 + k * 130, 0.1 * (k - 1), 80, k % 2 ? 1 : -1, 90 + k, GMASK); spray(x, 1962, 450 + k * 130, Math.PI - 0.1 * (k - 1), 80, k % 2 ? -1 : 1, 95 + k, GMASK); }
    // sprays: off the bar ends, along the outer side of the vertical bars, below the road
    spray(x, 150, 848, Math.PI, 120, -1, 11, GMASK);
    spray(x, 150, 848, Math.PI * 0.8, 150, 1, 12, GMASK);
    spray(x, 2300, 848, 0, 120, 1, 13, GMASK);
    spray(x, 2300, 848, -0.3, 150, -1, 14, GMASK);
    for (let k = 0; k < 6; k++) spray(x, 604, 70 + k * 120, Math.PI + (k % 2 ? 0.3 : -0.2), 90 + (k % 3) * 30, k % 2 ? 1 : -1, 20 + k, GMASK);
    for (let k = 0; k < 6; k++) spray(x, 1978, 70 + k * 120, (k % 2 ? 0.3 : -0.2), 90 + (k % 3) * 30, k % 2 ? -1 : 1, 30 + k, GMASK);
    for (let k = 0; k < 13; k++) spray(x, 240 + k * 160, 856, Math.PI / 2 + (k % 2 ? 0.5 : -0.5), 70 + (k % 3) * 34, k % 2 ? 1 : -1, 40 + k, GMASK);
    // spray bracket for the monkey (right margin) and a tendril the rabbit stands on
    spray(x, 1978, 700, 0.05, 200, -0.25, 60, GMASK);
    spray(x, 1150, 856, Math.PI / 2, 60, 1, 61, GMASK);
    for (const [tx, sd] of [[1700, 70], [2160, 71]]) { spray(x, tx, 840, -Math.PI / 2 - 0.15, 300, 0.6, sd, GMASK); spray(x, tx, 840, -Math.PI / 2 + 0.35, 210, -0.8, sd + 5, GMASK); spray(x, tx - 4, 840, -Math.PI / 2 - 0.6, 150, -1, sd + 9, GMASK); }
    ln(x, [[1180, 1036], [1330, 1036]], P.ink, 1.2);
    spray(x, 1330, 1036, -0.2, 70, -1, 62, GMASK);
    ln(x, [[1660, 1012], [1790, 1012]], P.ink, 1.2);
    spray(x, 1660, 1012, Math.PI + 0.2, 60, 1, 63, GMASK);
    // ---- wear: flaked blue on the bars, a thumb smudge, a wormhole
    for (let i = 0; i < 120; i++) {
      const vert = R() < 0.45, px = vert ? (R() < 0.5 ? 606 : 1964) + R() * 12 : 150 + R() * 2150, py = vert ? 20 + R() * 820 : 842 + R() * 12;
      ell(x, px, py, 0.8 + R() * 1.6, 0.6 + R(), R() * 3, 'rgba(236,222,190,0.9)');
    }
    const sm = x.createRadialGradient(2250, 1000, 10, 2250, 1000, 90);
    sm.addColorStop(0, 'rgba(110,80,50,0.14)'); sm.addColorStop(1, 'rgba(110,80,50,0)');
    x.fillStyle = sm; x.fillRect(2160, 910, 180, 180);
    disc(x, 1110, 420, 2.4, 'rgba(60,40,20,0.75)'); disc(x, 1110, 420, 3.6, 'rgba(60,40,20,0.15)');
    PAGE = cv;
  }
  function david(x) {
    // King David seated, crowned, playing the harp
    const cx = OC[0] - 6, cy = OC[1] + 8;
    tfill(x, G.spline([[cx - 22, cy + 60], [cx - 18, cy - 10], [cx + 4, cy - 28], [cx + 22, cy - 6], [cx + 30, cy + 60]], 6, true), P.blue, P.blueD, { ow: 1.4 });
    tfill(x, G.spline([[cx - 6, cy - 26], [cx + 14, cy - 26], [cx + 20, cy + 10], [cx - 10, cy + 12]], 6, true), P.ver, P.verD, { ow: 1.3 });
    tfill(x, G.ellipse(cx + 4, cy - 38, 10, 12, 0, 20), '#f0cdb8', '#d09a84', { ow: 1.3 });
    goldFill(x, [[cx - 8, cy - 46], [cx - 6, cy - 58], [cx - 1, cy - 50], [cx + 4, cy - 60], [cx + 8, cy - 50], [cx + 13, cy - 58], [cx + 15, cy - 46]], GMASK, { ow: 1 });
    tfill(x, G.spline([[cx - 8, cy - 32], [cx - 2, cy - 18], [cx + 6, cy - 20], [cx + 2, cy - 30]], 4, true), '#8a5a2c', null, { ow: 1 });
    disc(x, cx + 8, cy - 40, 1.3, P.ink);
    // harp
    const hp = [[cx + 22, cy + 30], [cx + 24, cy - 24], [cx + 46, cy - 30], [cx + 44, cy + 26]];
    ln(x, [hp[0], hp[1], hp[2]], P.ink, 3.4); ln(x, [hp[0], hp[1], hp[2]], P.gold, 2);
    ln(x, [hp[2], hp[3], hp[0]], P.ink, 2.4); ln(x, [hp[2], hp[3], hp[0]], '#9a6a32', 1.2);
    for (let k = 1; k < 6; k++) ln(x, [[cx + 24 + k * 3.6, cy - 24 - k * 1.1], [cx + 22 + k * 3.8, cy + 28]], P.ink, 0.6);
    tline(x, [[cx + 10, cy - 14], [cx + 26, cy - 2]], 4, '#f0cdb8', { ow: 2 });
  }

  // ===================================================== drolleries ======
  // the knight: tempera figure, local coords facing right, pelvis at origin
  function legGeom(hip, a1, bend) {
    const knee = [hip[0] + Math.sin(a1) * 40, hip[1] + Math.cos(a1) * 40];
    const a2 = a1 - bend;
    const foot = [knee[0] + Math.sin(a2) * 40, knee[1] + Math.cos(a2) * 40];
    return { knee, foot, a2 };
  }
  function drawLeg(x, hip, a1, bend, far) {
    const { knee, foot, a2 } = legGeom(hip, a1, bend);
    const c = far ? ['#7d838f', '#555b66'] : ['#a3a9b4', '#6d7380'];
    tfill(x, G.tube([hip, knee], (u) => 16 - u * 3), c[0], c[1], { ow: 1.6 });
    tfill(x, G.tube([knee, foot], (u) => 12 - u * 3), c[0], c[1], { ow: 1.6 });
    // mail rings
    x.strokeStyle = far ? 'rgba(40,40,50,0.45)' : 'rgba(40,40,50,0.55)'; x.lineWidth = 0.7;
    for (const [p, q] of [[hip, knee], [knee, foot]]) for (let k = 1; k < 7; k++) { const m = M.mix2(p, q, k / 7); x.beginPath(); x.arc(m[0], m[1], 3.4, 0.3, Math.PI - 0.3); x.stroke(); }
    // knee cop + pointed sabaton + spur
    goldFill(x, G.circle(knee[0], knee[1], 5, 12), null, { ow: 1.1 });
    const dir = [Math.cos(-a2 + Math.PI / 2) * 0 + 1, 0];
    void dir;
    tfill(x, [[foot[0] - 7, foot[1] - 5], [foot[0] + 22, foot[1] + 1], [foot[0] - 6, foot[1] + 5]], far ? '#4a4f5a' : '#5f6572', null, { ow: 1.4 });
    ln(x, [[foot[0] - 6, foot[1]], [foot[0] - 15, foot[1] - 2]], P.ink, 2.2);
    ln(x, [[foot[0] - 6, foot[1]], [foot[0] - 15, foot[1] - 2]], P.gold, 1.2);
    disc(x, foot[0] - 16, foot[1] - 2, 2.4, P.gold);
  }
  function knightBody(x, k) {
    const run = k.run || 0, sw = k.swing || 0;
    const a = (s) => 0.12 * s + 0.55 * Math.sin(run + (s > 0 ? 0 : Math.PI)) * sw;
    const b = (s) => 0.5 * Math.max(0, Math.sin(run + (s > 0 ? 0.6 : Math.PI + 0.6))) * sw;
    if (!k.noLegs) drawLeg(x, [-3, 2], a(-1), b(-1), true);
    // surcoat: azure semé with gold
    const sur = k.legsOnly ? [[-16, -10], [17, -10], [27, 30], [0, 34], [-25, 30]] : [[-15, -64], [15, -64], [17, -14], [27, 30], [0, 34], [-25, 30], [-16, -14]];
    if (k.legsOnly) {
      // the hole he punched into the painted counter
      const hole = [];
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, r = 1 + 0.25 * Math.sin(i * 2.7); hole.push([Math.cos(a) * 30 * r, -12 + Math.sin(a) * 12 * r]); }
      C.fill(x, hole, '#120c18');
    }
    tfill(x, sur, P.blue, P.blueD, { ow: 1.8 });
    for (let i = 0; i < 9; i++) { const px = -12 + (i % 3) * 11 + (Math.floor(i / 3) % 2) * 5, py = -52 + Math.floor(i / 3) * 24; disc(x, px, py, 1.9, P.gold); }
    ln(x, [[-16, -14], [17, -14]], '#6a3a18', 3);
    if (!k.noLegs) drawLeg(x, [5, 2], a(1), b(1), false);
    if (k.legsOnly) return;
    // mail arms
    const sh = [8, -58], hand = k.hand || [30, -42];
    const el = [M.lerp(sh[0], hand[0], 0.5) - 4, M.lerp(sh[1], hand[1], 0.5) + 10];
    tfill(x, G.tube(G.spline([sh, el, hand], 6), (u) => 13 - u * 4), '#a3a9b4', '#6d7380', { ow: 1.5 });
    // head: mail aventail, open bascinet, face
    tfill(x, G.ellipse(2, -72, 14, 11, 0, 24), '#9097a3', '#646a76', { ow: 1.5 });
    tfill(x, G.ellipse(8, -86, 9, 11, 0.05, 22), '#f0c8b2', '#d49c86', { ow: 1.4 });
    const helm = [[-14, -76], [-15, -96], [-6, -108], [4, -121], [12, -100], [16, -95], [6, -96], [0, -88], [-2, -76]];
    tfill(x, helm, '#b8c0cc', '#7c8594', { ow: 1.6 });
    const lk = k.look || [0, 0], br = k.brow || 0;
    disc(x, 11 + lk[0] * 1.4, -88 + lk[1] * 1.2, k.eyeWide ? 2.2 : 1.6, P.ink);
    if (k.eyeWide) { x.strokeStyle = P.ink; x.lineWidth = 0.8; x.beginPath(); x.arc(11, -88, 3.2, 0, TAU); x.stroke(); }
    ln(x, [[6, -93 - br * 2], [15, -93 + br * 2.5]], P.ink, 1.4);
    ln(x, [[16, -86], [18.5, -82], [15, -81]], P.ink, 1.1);
    ln(x, k.mouthO ? G.circle(13, -76.5, 2, 8) : [[10, -77], [15, -77 + (k.frown ? 1 : -0.6)]], P.ink, 1.1);
    // shield: argent, a cross gules
    const shd = [[4, -64], [32, -64], [32, -42], [18, -22], [4, -42]];
    tfill(x, shd, '#f4ecdc', '#cfc3ac', { ow: 1.6 });
    x.save(); C.path(x, shd, true); x.clip();
    x.fillStyle = P.ver; x.fillRect(15, -64, 6, 44); x.fillRect(4, -56, 28, 6);
    x.restore();
    C.path(x, shd, true); x.strokeStyle = P.ink; x.lineWidth = 1.6; x.stroke();
  }
  function drawKnight(x, k) {
    x.save();
    x.translate(k.x, k.y);
    x.rotate(k.rot || 0);
    x.scale(k.face * KS, KS);
    x.lineJoin = 'round'; x.lineCap = 'round';
    knightBody(x, k);
    x.restore();
  }
  const KH = [30, -42]; // hand in knight-local coords
  const toKnight = (k, p) => { const c = Math.cos(k.rot || 0), s = Math.sin(k.rot || 0), lx = p[0] * k.face * KS, ly = p[1] * KS; return [k.x + lx * c - ly * s, k.y + lx * s + ly * c]; };
  function lance(x, a, b, bend, pennon, t) {
    // a = butt (in the hand), b = tip; bend bows the shaft
    const mid = M.mix2(a, b, 0.5), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    const c = [mid[0] + nx * bend, mid[1] + ny * bend];
    void nx;
    const pts = G.quad(a, c, b, 16);
    const tail = [a[0] - (dx / L) * 34, a[1] - (dy / L) * 34];
    tline(x, [tail].concat(pts), 5, '#b98a4a', { ow: 2.4 });
    const tipA = pts[pts.length - 3], tip = pts[pts.length - 1];
    const ux = (tip[0] - tipA[0]), uy = (tip[1] - tipA[1]), ul = Math.hypot(ux, uy) || 1;
    tfill(x, [[tip[0] + (ux / ul) * 14, tip[1] + (uy / ul) * 14], [tip[0] - (uy / ul) * 4, tip[1] + (ux / ul) * 4], [tip[0] + (uy / ul) * 4, tip[1] - (ux / ul) * 4]], '#c9d0da', null, { ow: 1.2 });
    // vamplate
    const vp = pts[3];
    tfill(x, G.ellipse(vp[0], vp[1], 5, 11, Math.atan2(dy, dx), 14), '#b8c0cc', '#7c8594', { ow: 1.3 });
    if (pennon) {
      const p0 = pts[11];
      pennonAt(x, p0, Math.atan2(dy, dx), t, -1);
    }
  }
  function pennonAt(x, p0, ang, t, side, s = 1) {
    const ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy * side, ny = ux * side;
    const flag = [];
    for (let i = 0; i <= 8; i++) { const u = i / 8; flag.push([p0[0] - ux * u * 44 * s + nx * (Math.sin(t * 14 - u * 5) * 4 * u) * s, p0[1] - uy * u * 44 * s + ny * (Math.sin(t * 14 - u * 5) * 4 * u) * s]); }
    const w0 = 13 * s;
    const top = flag.map(([px, py], i) => [px + nx * (w0 * (1 - i / 9)), py + ny * (w0 * (1 - i / 9))]);
    const midf = flag.map(([px, py], i) => [px + nx * (w0 * (1 - i / 9)) * 0.5, py + ny * (w0 * (1 - i / 9)) * 0.5]);
    const poly1 = top.concat(midf.slice().reverse()), poly2 = midf.concat(flag.slice().reverse());
    tfill(x, poly1, P.ver, null, { ow: 0, hatch: false });
    tfill(x, poly2, '#f6efe2', null, { ow: 0, hatch: false });
    const out = top.concat([flag[flag.length - 1]]).concat(flag.slice().reverse());
    C.path(x, out, true); x.strokeStyle = P.ink; x.lineWidth = 1.1; x.stroke();
  }

  // the snail: foot on local y=0, facing +x
  function drawSnail(x, sx, sy, rot, face, st, t) {
    x.save();
    x.translate(sx, sy); x.rotate(rot); x.scale(face * 1.15, 1.15);
    x.lineJoin = 'round'; x.lineCap = 'round';
    const str = st.stretch || 0, cr = Math.sin(t * 5) * 2 * (st.crawl || 0);
    const foot = G.spline([[-50 - cr, 0], [-20, -10], [26 + str * 30, -14], [44 + str * 34, -30 - str * 10], [58 + str * 36, -26 - str * 10], [60 + str * 36, -14], [52 + str * 30, -2], [10, 2]], 6, true);
    tfill(x, foot, '#cdb58c', '#9c845e', { ow: 1.6 });
    const hx_ = 48 + str * 34, hy_ = -26 - str * 10;
    // eyestalks
    const droop = st.droop || 0;
    const tips = [[hx_ + 6 + 10 * Math.cos(-1.2 + droop), hy_ - 4 + 34 * Math.sin(-1.2 + droop)], [hx_ + 12 + 18 * Math.cos(-0.9 + droop), hy_ - 2 + 30 * Math.sin(-0.9 + droop)]];
    for (const [i, tp] of tips.entries()) {
      ln(x, [[hx_ + 2 + i * 6, hy_ - 2], tp], P.ink, 4.4);
      ln(x, [[hx_ + 2 + i * 6, hy_ - 2], tp], '#cdb58c', 2.4);
      disc(x, tp[0], tp[1], 4.6, P.ink);
      if (st.eyes === 'happy') { disc(x, tp[0], tp[1], 3.4, '#cdb58c'); x.strokeStyle = P.ink; x.lineWidth = 1.2; x.beginPath(); x.arc(tp[0], tp[1] + 1.4, 2.4, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
      else { disc(x, tp[0], tp[1], 3.4, P.white); disc(x, tp[0] + 1, tp[1] + 0.4, 1.6, P.ink); }
    }
    // mouth
    x.strokeStyle = P.ink; x.lineWidth = 1.2; x.beginPath();
    if (st.smile) x.arc(hx_ + 6, hy_ + 5, 4, 0.2, Math.PI - 0.6); else { x.moveTo(hx_ + 3, hy_ + 7); x.lineTo(hx_ + 10, hy_ + 7); }
    x.stroke();
    // shell: rose spiral with white hatching
    const sc = [-4 - str * 4, -40 - str * 6], R0 = 31;
    tfill(x, G.circle(sc[0], sc[1], R0, 40), P.rose, P.roseD, { ow: 1.8 });
    const sp = [];
    for (let k = 0; k <= 60; k++) { const a = k * 0.18, r = R0 * (1 - k / 66); sp.push([sc[0] + Math.cos(-a + 2.6) * r, sc[1] + Math.sin(-a + 2.6) * r]); }
    ln(x, sp, P.ink, 1.4);
    ln(x, sp.slice(6, 30).map(([px, py]) => [px - 2, py - 2]), P.white, 0.9, 0.85);
    ln(x, sp.slice(20, 44).map(([px, py]) => [px - 1.5, py - 1.5]), P.blueL, 1.4, 0.8);
    if (st.pennant) pennantStick(x, tips[1], st, t);
    x.restore();
  }
  function pennantStick(x, tip, st, t) {
    const wv = st.wave ? Math.sin(t * 9) * 0.35 : 0;
    const a = -Math.PI / 2 - 0.25 + wv;
    const top = [tip[0] + Math.cos(a) * 58 * st.pennant, tip[1] + Math.sin(a) * 58 * st.pennant];
    ln(x, [tip, top], P.ink, 3.6);
    ln(x, [tip, top], '#b98a4a', 2);
    pennonAt(x, [top[0] + Math.cos(a) * 2, top[1] + Math.sin(a) * 2], a + Math.PI, t, 1, 1.05 * Math.min(1, st.pennant * 1.2));
  }
  function rabbit(x, cx, cy, t) {
    // a rabbit, upright, brandishing a sword (bas-de-page)
    x.save(); x.translate(cx, cy); x.lineJoin = 'round'; x.lineCap = 'round';
    const sw = Math.sin(t * 3.2) * 0.5;
    for (const s of [-1, 1]) tfill(x, G.tube([[s * 8, -24], [s * 10, -2], [s * 16, 0]], 9), '#9c8670', '#6e5a46', { ow: 1.4 });
    tfill(x, G.spline([[-16, -26], [-12, -62], [8, -70], [18, -40], [14, -22]], 6, true), '#a99279', '#76604a', { ow: 1.6 });
    tfill(x, G.ellipse(-6, -36, 7, 12, 0.2, 16), '#efe2cc', null, { ow: 0, hatch: false });
    const ear = Math.sin(t * 7) * 0.08;
    for (const [ex, a] of [[-2, -0.25 + ear], [8, 0.15 - ear]]) tfill(x, G.transform(G.ellipse(0, -18, 5, 18, 0, 16), ex, -78, 1, a), '#a99279', '#76604a', { ow: 1.4 });
    tfill(x, G.ellipse(4, -80, 12, 10, 0.1, 20), '#a99279', '#76604a', { ow: 1.5 });
    disc(x, 9, -82, 1.7, P.ink);
    disc(x, 15, -78, 1.6, '#c9707a');
    // sword arm + sword
    x.save(); x.translate(12, -54); x.rotate(-0.9 + sw);
    tfill(x, G.tube([[0, 0], [20, 0]], 7), '#a99279', '#76604a', { ow: 1.3 });
    ln(x, [[22, -8], [22, 8]], P.ink, 3.2); ln(x, [[22, -8], [22, 8]], P.gold, 1.6);
    tfill(x, [[24, -2.4], [76, -1], [84, 0], [76, 1], [24, 2.4]], '#d8dde4', '#9aa2ae', { ow: 1.2, hatch: false });
    x.restore();
    x.restore();
  }
  function monkey(x, cx, cy, t) {
    x.save(); x.translate(cx, cy); x.lineJoin = 'round'; x.lineCap = 'round';
    const sq = Math.sin(t * 5.5);
    tfill(x, G.spline([[-14, 0], [-30, -10], [-36, 6], [-44, 0]], 5), '#7a4e2c', null, { ow: 1.2 });
    for (const s of [-1, 1]) tfill(x, G.tube([[s * 8, -20], [s * 14, -6], [s * 16, 0]], 9), '#8a5a34', '#5e3a1e', { ow: 1.4 });
    tfill(x, G.spline([[-16, -18], [-12, -58], [12, -60], [18, -18]], 6, true), '#8a5a34', '#5e3a1e', { ow: 1.6 });
    // the bag (squeezed in rhythm), chanter and drones
    const bs = 1 + sq * 0.12;
    tfill(x, G.ellipse(6, -36, 15 * bs, 11 / bs, -0.3, 22), P.rose, P.roseD, { ow: 1.5 });
    for (const [a, l] of [[-2.3, 34], [-2.0, 28]]) tline(x, [[0, -44], [Math.cos(a) * l, -44 + Math.sin(a) * l]], 3, '#b98a4a', { ow: 2 });
    tline(x, [[16, -32], [34, -10]], 3.4, '#6a4424', { ow: 2 });
    ln(x, [[-12, -46], [8, -34]], '#8a5a34', 6);
    tfill(x, G.ellipse(2, -70, 12, 11, 0, 20), '#8a5a34', '#5e3a1e', { ow: 1.5 });
    tfill(x, G.ellipse(7, -67, 7 + (sq > 0 ? sq * 2.5 : 0), 6, 0, 16), '#d9b08a', null, { ow: 1.1, hatch: false });
    disc(x, 3, -73, 1.6, P.ink); disc(x, 9, -73, 1.6, P.ink);
    disc(x, 14, -66, 1.6, P.ink);
    x.restore();
  }
  function hybrid(x, cx, cy, t, look) {
    // a grotesque: a hooded man's head on a winged dragon body with a leafy tail
    x.save(); x.translate(cx, cy); x.lineJoin = 'round'; x.lineCap = 'round';
    const tl = Math.sin(t * 1.6) * 0.15;
    const tail = [];
    for (let i = 0; i <= 26; i++) { const a = i * 0.24 + tl; tail.push([-20 - i * 3.6 + Math.sin(a * 2) * 6, 10 + Math.sin(a) * 16 + i * 1.4]); }
    tfill(x, G.tube(tail, (u) => 14 - u * 11), P.green, P.greenD, { ow: 1.4 });
    ivy(x, tail[tail.length - 1][0], tail[tail.length - 1][1], 12, -2.4, GMASKX, null);
    tfill(x, G.spline([[-26, 10], [-10, -18], [16, -16], [24, 8], [0, 22]], 6, true), P.green, P.greenD, { ow: 1.6 });
    tfill(x, G.spline([[-6, -12], [-30, -44], [-42, -30], [-38, -10]], 6, true), P.ver, P.verD, { ow: 1.4 });
    for (const lx of [-8, 12]) { ln(x, [[lx, 18], [lx + 2, 34]], P.ink, 3.4); ln(x, [[lx, 18], [lx + 2, 34]], '#c9a050', 2); }
    x.save(); x.translate(18, -22); x.rotate(look * 0.4);
    tfill(x, G.tube([[0, 10], [6, -8]], 12), P.green, P.greenD, { ow: 1.4 });
    tfill(x, G.spline([[-6, -8], [-2, -30], [18, -32], [24, -12], [16, -2], [0, 0]], 5, true), P.blue, P.blueD, { ow: 1.5 });
    tfill(x, G.ellipse(12, -14, 8, 9, 0, 16), '#f0c8b2', '#d49c86', { ow: 1.2 });
    disc(x, 15 + look * 1.5, -16, 1.4, P.ink);
    ln(x, [[12, -9], [17, -9]], P.ink, 1);
    x.restore();
    x.restore();
  }
  let GMASKX = null;
  function birdBishop(x, cx, cy, t) {
    x.save(); x.translate(cx, cy); x.lineJoin = 'round'; x.lineCap = 'round';
    const pk = Math.max(0, Math.sin(t * 2.4)) ** 6;
    for (const lx of [-6, 6]) { ln(x, [[lx, 0], [lx, -18]], P.ink, 3); ln(x, [[lx, 0], [lx, -18]], P.ver, 1.6); }
    tfill(x, G.ellipse(0, -30, 22, 15, -0.2, 26), '#d9c7a8', '#a8916a', { ow: 1.5 });
    tfill(x, G.spline([[-14, -30], [-40, -26], [-30, -40]], 4, true), '#a8916a', null, { ow: 1.3 });
    x.save(); x.translate(16, -40); x.rotate(pk * 0.7);
    tfill(x, G.tube([[0, 4], [6, -16]], 10), '#d9c7a8', '#a8916a', { ow: 1.3 });
    tfill(x, G.ellipse(8, -24, 8, 9, 0, 16), '#f0c8b2', '#d49c86', { ow: 1.2 });
    tfill(x, [[1, -30], [8, -50], [15, -30]], '#f4ecdc', '#cfc3ac', { ow: 1.2 });
    ln(x, [[8, -50], [8, -31]], P.ver, 1.6);
    disc(x, 11, -25, 1.3, P.ink);
    x.restore();
    x.restore();
  }

  // ====================================================== the pelican ====
  const TP = {
    body: ['#f2dfd9', '#d6aaa6'], neck: ['#f3e2dc', '#d6aaa6'], head: ['#f4e4de', '#d6aaa6'], tail: ['#e8c9c4', '#c4918e'],
    bodyShade: null, wing: ['#e4bcba', '#b78282'], wingtip: ['#2d3150', '#181a2e'], crest: ['#f6e8e2', '#d9b2ae'],
    thigh: ['#efd6d0', '#c99b98'], thighFar: ['#d7b5b0', '#a97e7c'], leg: ['#d96a35', '#a0441c'], legFar: ['#b5542a', '#7c3414'],
    foot: ['#d96a35', '#a0441c'], footFar: ['#b5542a', '#7c3414'], beak: ['#e4b444', '#b5832a'], beakTip: ['#c8402a', '#8a2414'],
    pouch: ['#eca25a', '#c06a2a'], fish: ['#93a69c', '#5f746e'], lid: ['#f2dfd9', '#d6aaa6'], saddle: [P.ver, P.verD],
    pedal: ['#3a3430', null], pedalFar: ['#2a2622', null],
  };
  const TLC = { frame: P.blue, bar: P.blue, crank: P.blue, crankFar: P.blueD, rack: P.blue, saddle: P.verD, chainring: P.gold };
  function goldDot(x, cx, cy, r, glint) {
    const g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.35, 0.5, cx, cy, r);
    g.addColorStop(0, mixC('#fff2c0', '#ffffff', glint)); g.addColorStop(0.45, P.gold); g.addColorStop(1, P.goldD);
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
    x.strokeStyle = P.ink; x.lineWidth = 1.3; x.stroke();
    if (glint > 0.2) { x.globalAlpha = glint; x.strokeStyle = '#fff'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx - r * 0.3 - 5, cy - r * 0.3); x.lineTo(cx - r * 0.3 + 5, cy - r * 0.3); x.moveTo(cx - r * 0.3, cy - r * 0.3 - 5); x.lineTo(cx - r * 0.3, cy - r * 0.3 + 5); x.stroke(); x.globalAlpha = 1; }
  }
  function temperaPelican(ctx, o, glint) {
    const { parts, info } = PEL.pelican.parts(o);
    const bg = info.bike;
    ctx.save();
    ctx.translate(o.x != null ? o.x : PEL.ANCHOR.x, o.y != null ? o.y : PEL.ANCHOR.y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const p of parts) {
      const role = p.role;
      if (role === 'box' || role === 'boxLid' || role === 'boxLogo' || role === 'bodyShade') continue;
      if (role === 'glint') { C.fill(ctx, p.pts, P.white); continue; }
      if (role === 'tire') {
        const b = G.bounds(p.pts), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, r = b.w / 2;
        const ring = (rr, w, col, a0 = 0, a1 = TAU) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(cx, cy, rr, a0, a1); ctx.stroke(); };
        ring(r, 12.5, P.ink);
        ring(r, 6, P.ver);
        ring(r - 1.2, 0.9, P.white, -2.7, -1.2);
        const ang = cx > 0 ? info.wheel : info.wheel * (bg.Rf / bg.Rr);
        for (let k = 0; k < 8; k++) { const a = ang + (k * TAU) / 8; disc(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.3, P.white, 0.9); }
        continue;
      }
      if (role === 'rim') { C.stroke(ctx, p.pts, P.ink, 1.5, true); continue; }
      if (role === 'spoke') { C.stroke(ctx, p.pts, P.ink, 1.1); continue; }
      if (role === 'hub') { const b = G.bounds(p.pts); goldDot(ctx, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b.w > 10 ? 9 : 6, glint); continue; }
      if (role === 'chain') { ctx.setLineDash([2.5, 2.5]); C.stroke(ctx, p.pts, P.ink, 2.2); ctx.setLineDash([]); continue; }
      if (role === 'featherLine') { C.stroke(ctx, p.pts, '#8a4a4a', 1.4); continue; }
      if (role === 'pouchLine' || role === 'beakLine') { C.stroke(ctx, p.pts, '#6a3a1a', 1.3); continue; }
      if (role === 'eyeLine') { C.stroke(ctx, p.pts, P.ink, 2.6); continue; }
      if (role === 'eyeWhite') { C.fill(ctx, p.pts, P.white); C.stroke(ctx, p.pts, P.ink, 1.6, true); continue; }
      if (role === 'pupil') { C.fill(ctx, p.pts, P.ink); continue; }
      if (role === 'bell') {
        C.path(ctx, p.pts, true);
        const b = G.bounds(p.pts), g = ctx.createLinearGradient(b.x0, b.y0, b.x1, b.y1);
        g.addColorStop(0, mixC('#f6dc8a', '#ffffff', glint)); g.addColorStop(0.5, P.gold); g.addColorStop(1, P.goldD);
        ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 1.3; ctx.stroke();
        continue;
      }
      if (p.line) {
        const col = TLC[role] || P.blue;
        tline(ctx, p.pts, p.w, col, { closed: !!p.closed, ow: 2.6 });
        continue;
      }
      if (!p.fill) continue;
      const pal = TP[role] || ['#ccc', '#999'];
      if (role === 'pouch') ctx.globalAlpha = 0.88;
      tfill(ctx, p.pts, pal[0], pal[1], { ow: role.endsWith('Far') ? 1.6 : 2.1, hatch: role === 'wingtip' ? '#9aa6d8' : undefined });
      ctx.globalAlpha = 1;
      if (role === 'wing' && p.pts.length > 30) {
        // feather scallops in red-brown ink on the folded wing
        const [r0, r1] = info.wingAxis, wl = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]) || 1;
        const wd = [(r1[0] - r0[0]) / wl, (r1[1] - r0[1]) / wl], wn = [-wd[1], wd[0]], rot = Math.atan2(wd[1], wd[0]);
        for (let r = 0; r < 3; r++) for (let k = 0; k < 6 - r; k++) {
          const xx = 0.08 + k * 0.1 + r * 0.05, vv = -6 + r * 11;
          const px = r0[0] + wd[0] * xx * wl + wn[0] * vv, py = r0[1] + wd[1] * xx * wl + wn[1] * vv;
          ctx.strokeStyle = '#9a5a5a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px, py, 6, rot + 0.2, rot + Math.PI - 0.2); ctx.stroke();
        }
      }
    }
    ctx.restore();
    return info;
  }

  // ====================================================== choreography ===
  const TIP = [930, 734]; // where the lance meets the spokes (screen, fixed: the pelican is anchored)
  const LANCE = 240;
  function oScreen(t) { return [OC[0] - S(t), OC[1]]; }
  function knightState(t) {
    const k = { face: -1, rot: 0, run: 0, swing: 0, look: [-1, 0.6], brow: 0 };
    if (t < 3.6) {
      const sh = Math.sin(t * 6) * 0.5 + 0.5;
      k.x = 1600 - S(t); k.y = 840 - 78 * KS - sh * 2;
      k.run = t * 6; k.swing = 0.12;
      let A = Math.PI - 0.2 + Math.sin(t * 3) * 0.02;
      if (t > 1.2) { k.look = [-1, 0]; k.eyeWide = t < 2.3; k.brow = t < 2.3 ? 1 : 0; k.y -= 10 * Math.exp(-(t - 1.2) * 12) * Math.sin((t - 1.2) * 20) * (t < 1.5 ? 1 : 0); }
      if (t > 1.2 && t < 2.4) A += Math.sin((t - 1.2) * 16) * 0.03 * Math.exp(-(t - 1.2) * 3);
      if (t > 2.4) { A = M.lerp(A, Math.PI + 0.14, E.outBack(M.inv(2.4, 2.9, t))); k.brow = -1; k.frown = true; k.look = [-1, -0.3]; }
      if (t > 3.3) A = M.lerp(A, Math.PI - 0.06, E.inOutQuad(M.inv(3.3, 3.6, t)));
      const hand = toKnight(k, KH);
      k.lance = [hand, [hand[0] + Math.cos(A) * LANCE, hand[1] + Math.sin(A) * LANCE]];
      k.mode = 'stand';
      return k;
    }
    if (t < 4.8) {
      const u = (t - 3.6) / 1.2, x0 = 1600 - S(3.6), x1 = TIP[0] + LANCE * Math.cos(0.06) + 36;
      k.x = M.lerp(x0, x1, E.inQuad(u) * 0.75 + u * 0.25); k.y = 840 - 78 * KS - Math.abs(Math.sin(t * 14)) * 5;
      k.run = t * 14; k.swing = 1; k.brow = -1; k.frown = true; k.mouthO = true; k.look = [-1, 0.3];
      k.rot = -0.08;
      const A = Math.PI - 0.06;
      const hand = toKnight(k, KH);
      k.lance = [hand, [hand[0] + Math.cos(A) * LANCE, hand[1] + Math.sin(A) * LANCE]];
      k.mode = 'charge';
      return k;
    }
    if (t < 5.02) {
      // the lance plants in the spokes and flexes: the knight is lifted, swung up
      const u = E.inOutQuad(M.inv(4.8, 5.02, t));
      const th = M.lerp(-0.06, -1.25, u), L = LANCE - Math.sin(Math.PI * u) * 28;
      const hand = [TIP[0] + Math.cos(th) * L, TIP[1] + Math.sin(th) * L];
      k.rot = M.lerp(-0.08, -0.9, u);
      k.run = 4.8 * 14; k.swing = 1 - u * 0.6; k.eyeWide = true; k.brow = 1; k.mouthO = true; k.look = [-1, -1];
      const c = Math.cos(k.rot), s = Math.sin(k.rot), lx = KH[0] * k.face * KS, ly = KH[1] * KS;
      k.x = hand[0] - (lx * c - ly * s); k.y = hand[1] - (lx * s + ly * c);
      k.lance = [hand, TIP];
      k.bend = Math.sin(Math.PI * u) * 34;
      k.mode = 'vault';
      return k;
    }
    if (t < 5.4) {
      // ballistic flight over the pelican, tumbling head-first into the O
      const k0 = knightState(5.0199);
      const u = (t - 5.02) / 0.38, tg = oScreen(5.4);
      k.x = M.lerp(k0.x, tg[0], u); k.y = M.lerp(k0.y, tg[1] + 4, E.inQuad(u)) - 230 * 4 * u * (1 - u) * 0.9;
      k.rot = M.lerp(-0.9, -Math.PI, E.inQuad(u));
      k.swing = 0.6; k.run = 70 + t * 30; k.eyeWide = true; k.brow = 1; k.mouthO = true; k.look = [-1, 1];
      k.mode = 'fly';
      return k;
    }
    const o = oScreen(t), a = t - 5.4;
    k.x = o[0]; k.y = o[1] - 6 + Math.exp(-a * 6) * Math.sin(a * 30) * 6;
    k.rot = Math.PI;
    k.run = t * 7 + Math.exp(-a * 3) * 8; k.swing = 0.45 + 0.4 * Math.exp(-a * 2);
    k.mode = 'stuck';
    return k;
  }
  function snailState(t) {
    const st = { x: 470 + t * 14, y: 840, rot: 0, face: 1, droop: 0, eyes: 'open', smile: false, stretch: 0, crawl: 1, pennant: 0 };
    if (t > 2.4 && t < 3.8) { st.droop = 0.5 * M.smooth(2.4, 2.7, t); st.eyes = 'happy'; st.smile = true; }
    if (t > 3.8) st.smile = t < 4.6;
    if (t > 4.6 && t < 5.4) {
      st.x = M.lerp(470 + 4.6 * 14, 600, M.smooth(4.6, 5.25, t));
      const r = M.smooth(5.25, 5.4, t), th = 2.45;
      st.x = M.lerp(st.x, REAR[0] + Math.cos(th) * 79, r); st.y = M.lerp(840, REAR[1] + Math.sin(th) * 79, r);
      st.rot = M.lerp(0, th + Math.PI / 2 - TAU, r);
    }
    if (t >= 5.3 && t < 5.8) { st.pennant = 0.4; }
    if (t >= 5.4 && t < 5.85) {
      const u = E.inOutSine(M.inv(5.4, 5.85, t)), th = M.lerp(2.45, 4.2, u), r = 79;
      st.x = REAR[0] + Math.cos(th) * r; st.y = REAR[1] + Math.sin(th) * r; st.rot = th + Math.PI / 2 - TAU; st.crawl = 0; st.stretch = 0.2;
      st.pennant = 0.4;
    } else if (t >= 5.85 && t < 8.6) {
      const u = M.inv(5.85, 6.0, t), th = 4.2, p0 = [REAR[0] + Math.cos(th) * 79, REAR[1] + Math.sin(th) * 79];
      st.x = M.lerp(p0[0], RACK[0], u); st.y = M.lerp(p0[1], RACK[1] - 2, u) - Math.sin(Math.PI * u) * 26;
      st.rot = M.lerp(th + Math.PI / 2 - TAU, 0, E.outQuad(u)); st.crawl = 0;
      st.pennant = t >= 6.0 ? Math.min(1, 0.4 + (t - 6.0) * 8) : 0.4; st.wave = t >= 6.0; st.smile = t >= 6.0; st.eyes = t > 6.0 && t < 6.5 ? 'happy' : 'open';
      st.y += t > 6.0 ? -Math.abs(Math.sin(t * 6)) * 1.5 : 0;
    } else if (t >= 8.6) {
      const u = M.inv(8.6, 8.85, t);
      st.x = M.lerp(RACK[0], 560, u) - Math.max(0, t - 8.85) * SCR; st.y = M.lerp(RACK[1] - 2, 840, E.inQuad(u)) - Math.sin(Math.PI * u) * 40;
      st.rot = -0.5 * Math.sin(Math.PI * u); st.crawl = 0; st.pennant = 1; st.wave = true; st.smile = true;
    }
    return st;
  }
  function pose(t, start) {
    const o = { tAbs: start + t, fish: 'fresh', box: true };
    o.look = K_(t, [[2.3, [0, 0]], [2.55, [1, 0.2]], [4.75, [1, 0.3]], [4.95, [0, -1]], [5.2, [-1, -1]], [5.9, [-1, -0.8]], [6.15, [-1, 0.4]], [6.9, [-1, 0.4]], [7.2, [0, 0]]]);
    let eye = 'open';
    if (t > 2.5 && t < 4.78) eye = 'wide';
    if (t > 4.8 && t < 4.98) eye = 'closed';
    if (t > 4.98 && t < 5.42) eye = 'wide';
    if (t > 5.45 && t < 7.1) eye = 'half';
    if (t > 7.22 && t < 7.95) eye = 'happy';
    o.eye = eye;
    o.headTilt = K_(t, [[4.75, 0], [4.86, 0.2], [5.1, 0.08], [5.3, -0.12], [5.9, -0.1], [6.3, 0], [6.9, 0], [7.2, 0]]);
    o.neck = K_(t, [[2.4, 0], [2.7, 0.15], [4.6, 0.15], [4.86, 0], [5.5, 0], [6.0, 0.1], [7.0, 0.1], [7.4, 0]]);
    const j = t - 4.8;
    o.lean = j > 0 ? -0.07 * Math.exp(-j * 6) * Math.sin(j * 22) : 0;
    o.rot = j > 0 ? 0.015 * Math.exp(-j * 7) * Math.sin(j * 30) : 0;
    if (t > 6.95 && t < 7.65) o.hand = K_(t, [[6.95, [114, -224]], [7.12, [106, -254]], [7.22, [101, -236]], [7.34, [108, -252]], [7.44, [101, -236]], [7.65, [114, -224]]]);
    if (t >= 7.2 && t < 8.0) o.bell = 1 - (t - 7.2) / 0.8;
    return o;
  }

  function manicule(x, cx, cy, k) {
    if (k <= 0.01) return;
    x.save(); x.translate(cx, cy); x.scale(-k * 1.6, k * 1.6); x.lineJoin = 'round';
    const o = { ow: 1.3, hatch: false };
    tfill(x, [[-30, -6], [-16, -7], [-16, 7], [-30, 6]], P.ver, null, o);
    ln(x, [[-26, -6], [-26, 6]], P.white, 0.8);
    tfill(x, G.spline([[-16, -7], [-4, -9], [4, -5], [24, -6], [26, -2], [24, 1], [6, 1], [4, 8], [-6, 9], [-16, 7]], 4, true), '#f4ecdc', '#d9c7a8', o);
    for (let i = 0; i < 3; i++) { x.strokeStyle = P.ink; x.lineWidth = 1; x.beginPath(); x.arc(-4 + i * 4, 5, 2.6, 0, Math.PI); x.stroke(); }
    ln(x, [[6, -6], [22, -5.5]], P.ink, 0.8, 0.7);
    x.restore();
  }
  let GLB = null, PELL = null;
  PEL.scene({
    id: 'gothic',
    year: 1320,
    place: '中世纪 · 泥金手抄本',
    placeEn: 'Gothic Illuminated Manuscript',
    fresh: 55,
    hudDark: true,
    transitionIn: 'wipe',
    init() {
      GOLDPTS = [];
      bakePage();
      GMASKX = null;
      // half-res gold mask for the moving glint
      const gm = C.make(PAGE_W / 2, H / 2);
      gm.getContext('2d').drawImage(GMASK.canvas, 0, 0, PAGE_W / 2, H / 2);
      GMASK = gm;
      GLB = C.make(W / 2, H / 2);
      // bestiary rubric for the bird
      PELL = C.make(220, 40);
      const px = PELL.getContext('2d');
      word(px, 'pellicanus', 6, 26, 13, 3.2, P.red);
    },
    render(ctx, t) {
      const start = this.start;
      const sc = S(t);
      ctx.save();
      ctx.fillStyle = P.vel;
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(PAGE, sc, 0, W, H, 0, 0, W, H);
      // the O boings when the knight lands in it
      if (t > 5.4 && t < 6.6) {
        const a = t - 5.4, k = Math.exp(-a * 4.5) * Math.sin(a * 24) * 0.07;
        const o = oScreen(t), sx = 1 + k, sy = 1 - k;
        const x0 = OC[0] - 139, y0 = OC[1] - 139, w = 278, h = 278;
        ctx.drawImage(PAGE, x0, y0, w, h, o[0] - (OC[0] - x0) * sx, o[1] - (OC[1] - y0) * sy, w * sx, h * sy);
      }
      // the light moves: a glint travels across the burnished gold
      const bx = -500 + (t + 0.6) * 300;
      {
        const g2 = GLB.getContext('2d');
        g2.globalCompositeOperation = 'source-over';
        g2.clearRect(0, 0, W / 2, H / 2);
        const g = g2.createLinearGradient((bx - 240) / 2, 0, (bx + 240) / 2, 110);
        g.addColorStop(0, 'rgba(255,248,215,0.10)'); g.addColorStop(0.5, 'rgba(255,248,215,0.85)'); g.addColorStop(1, 'rgba(255,248,215,0.10)');
        g2.fillStyle = g; g2.fillRect(0, 0, W / 2, H / 2);
        g2.globalCompositeOperation = 'destination-in';
        g2.drawImage(GMASK, sc / 2, 0, W / 2, H / 2, 0, 0, W / 2, H / 2);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.7;
        ctx.drawImage(GLB, 0, 0, W, H);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = '#fffdf0'; ctx.lineWidth = 1.2;
        for (const [gx, gy] of GOLDPTS) {
          const sxp = gx - sc, d = Math.abs(sxp - bx - (gy / 1080) * 110);
          if (sxp < -10 || sxp > W + 10 || d > 50) continue;
          const s = (1 - d / 50) * 7;
          ctx.globalAlpha = 1 - d / 50;
          ctx.beginPath(); ctx.moveTo(sxp - s, gy); ctx.lineTo(sxp + s, gy); ctx.moveTo(sxp, gy - s); ctx.lineTo(sxp, gy + s); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      // ---- marginal drolleries (page-attached)
      hybrid(ctx, 420 - sc, 600, t, t < 1.2 ? -0.3 : t < 5.2 ? 1 : -0.6);
      ctx.save(); ctx.translate(1258 - sc, 1036); ctx.scale(1.4, 1.4); rabbit(ctx, 0, 0, t); ctx.restore();
      ctx.save(); ctx.translate(1722 - sc, 1012); ctx.scale(1.35, 1.35); birdBishop(ctx, 0, 0, t); ctx.restore();
      ctx.save(); ctx.translate(1890 - sc, 840); ctx.scale(1.55, 1.55); monkey(ctx, 0, 0, t); ctx.restore();
      // ---- the knight (behind the pelican until he takes off)
      const kn = knightState(t);
      const knightFront = kn.mode === 'fly' || kn.mode === 'vault';
      const drawKn = () => {
        if (kn.mode === 'stuck') {
          // only his legs stick out of the O (his head went into the picture)
          drawKnight(ctx, { ...kn, legsOnly: true });
          if (t < 5.75) {
            const o = oScreen(t);
            for (let i = 0; i < 9; i++) {
              const a = (i / 9) * TAU + 0.3, r = 30 + (t - 5.4) * 260;
              disc(ctx, o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r * 0.8, 2.6 - (t - 5.4) * 6, i % 2 ? P.ink : P.blue);
            }
          }
          return;
        }
        drawKnight(ctx, kn);
        if (kn.lance) lance(ctx, kn.lance[0], kn.lance[1], kn.bend || 0, t < 4.95, t);
      };
      if (!knightFront) drawKn();
      if (t > 1.15 && t < 2.45) {
        const k = E.outBack(M.inv(1.15, 1.35, t)) * (1 - M.smooth(2.25, 2.45, t));
        const hd = toKnight(kn, [6, -128]);
        manicule(ctx, hd[0] - 10, hd[1] - 22 - Math.sin(t * 9) * 3, k);
      }
      // snapped lance pieces after the vault, lying on the road
      if (t >= 5.02) {
        const a = t - 5.02;
        const fall = M.clamp(a / 0.35, 0, 1);
        const y = M.lerp(TIP[1], 836, E.inQuad(fall)), xs = TIP[0] - (a > 0.35 ? (a - 0.35) * SCR : 0);
        const ang = M.lerp(-1.25, 0.02, E.outBounce(fall));
        tline(ctx, [[xs, y], [xs + Math.cos(ang) * 110, y + Math.sin(ang) * 110]], 5, '#b98a4a', { ow: 2.4 });
        const y2 = M.lerp(TIP[1] - 160, 836, E.inQuad(M.clamp(a / 0.5, 0, 1))), x2 = 1080 + a * 40 - (a > 0.5 ? (a - 0.5) * (SCR + 40) : 0);
        tline(ctx, [[x2, y2], [x2 + 120, y2 - 2 + (1 - M.clamp(a / 0.5, 0, 1)) * -40]], 5, '#b98a4a', { ow: 2.4 });
      }
      // the knight's pennon flutters down to the snail
      const sn = snailState(t);
      if (t >= 4.95 && t < 5.32) {
        const u = M.inv(4.95, 5.32, t);
        const p = [M.lerp(TIP[0] + 60, sn.x + 50, u) + Math.sin(u * 9) * 18, M.lerp(TIP[1] - 4, sn.y - 70, u) - Math.sin(Math.PI * u) * 60];
        pennonAt(ctx, p, Math.PI + Math.sin(u * 12) * 0.6, t, 1, 0.8);
      }
      // ---- the pelican (with gold-leaf hubs and bell catching the light)
      const o = pose(t, start);
      const gl = Math.max(0, 1 - Math.abs(820 - bx) / 260);
      const info = temperaPelican(ctx, o, gl);
      void info;
      // bestiary rubric beside the bird
      ctx.drawImage(PELL, 548, 488);
      // ---- the snail (hitch-hiker) and the knight in flight in front
      drawSnail(ctx, sn.x, sn.y, sn.rot, sn.face, sn, t);
      if (t > 2.5 && t < 3.3) {
        // a little sigh of relief
        const a = t - 2.5;
        for (let i = 0; i < 3; i++) { ctx.globalAlpha = Math.max(0, 1 - a / 0.8); ctx.strokeStyle = P.ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(sn.x + 76 + i * 9 + a * 30, sn.y - 34 - a * 20 - i * 4, 3 + i, 0, Math.PI * 1.5); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
      if (knightFront) drawKn();
      ctx.restore();
      // warm candle-light falloff
      C.vignette(ctx, 0.22, '70,45,20', 0.55);
    },
    cues: [
      { t: 2.4, sfx: 'swish', gain: 0.5 },
      { t: 3.6, sfx: 'clang' },
      { t: 4.85, sfx: 'crash', gain: 0.35 },
      { t: 5.4, sfx: 'thud' },
      { t: 5.55, sfx: 'boing' },
      { t: 6.0, sfx: 'pop' },
      { t: 7.2, sfx: 'bell' },
    ],
  });
})();
