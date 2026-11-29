// ============================================================================
// 1066 — The Bayeux Tapestry. Wool embroidery on linen: laid-and-couched fills,
// stem-stitch outlines. The pelican is stitched in the same wools.
// Gag: Norman archers loose a volley, the pelican catches every arrow in its
// pouch, a needle re-stitches the inscription, the arrows are returned bundled.
// ============================================================================
(function () {
  const { M, E, G, C } = PEL;
  const W = 1920, H = 1080;
  const TW = 2620; // baked tapestry width
  const pan = (t) => Math.max(0, 30 + 50 * t); // tapestry x offset (camera pan)

  // ------------------------------------------------------------ wools -----
  const COL = {
    terra: '#a8472f', terraL: '#c97c58', terraD: '#7c3224',
    yellow: '#d0a03c', buff: '#c9ad74', cream: '#efe4c4',
    blueL: '#7e9cb3', blueD: '#34466b', green: '#8b9552', greenD: '#4a5c47',
    bk: '#262b3a', gblue: '#89ab9f', sage: '#a9ae78',
  };
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const cl = (v) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);
  const SHC = new Map();
  function shade(hex, k) {
    const key = hex + k;
    let s = SHC.get(key);
    if (!s) {
      const [r, g, b] = rgb(hex);
      s = k <= 1 ? `rgb(${cl(r * k)},${cl(g * k)},${cl(b * k)})` : `rgb(${cl(r + (255 - r) * (k - 1))},${cl(g + (250 - g) * (k - 1))},${cl(b + (232 - b) * (k - 1))})`;
      SHC.set(key, s);
    }
    return s;
  }

  // ------------------------------------------------- laid-thread tiles -----
  const TILE = {};
  function laidTile(hex, seed) {
    const N = 216, nT = 60, p = N / nT, bar = 18, nB = N / bar;
    const c = C.make(N, N), x = c.getContext('2d');
    const img = x.createImageData(N, N), d = img.data;
    const [R, Gc, B] = rgb(hex);
    const ph = [], jt = [], bj = [];
    for (let k = 0; k < nT; k++) { ph.push(PEL.hash(k, seed, 1) * 6.283); jt.push((PEL.hash(k, seed, 2) - 0.5) * 0.16); }
    for (let m = 0; m < nB; m++) bj.push((PEL.hash(m, seed, 3) - 0.5) * 3);
    for (let y = 0; y < N; y++) {
      for (let xx = 0; xx < N; xx++) {
        const k0 = (((y / p) | 0) % nT + nT) % nT;
        const yy = y + 0.5 + 0.5 * Math.sin((xx / N) * 6.283 * 3 + ph[k0]);
        let k = Math.floor(yy / p);
        const v = yy / p - k;
        k = ((k % nT) + nT) % nT;
        let sh = 0.62 + 0.5 * Math.pow(Math.sin(Math.PI * v), 0.55) + jt[k];
        sh += 0.07 * Math.sin(6.283 * (xx / 5.2 + v * 1.3) + ph[k]);
        // couching bars (perpendicular) with tie-down stitches
        const m = Math.round((xx - bar / 2) / bar);
        const mm = ((m % nB) + nB) % nB;
        const bx = bar / 2 + m * bar + bj[mm];
        const dx = xx + 0.5 - bx, adx = Math.abs(dx);
        let barPix = false;
        if (adx < 1.6) {
          const u = dx / 1.6;
          sh = 0.7 + 0.46 * Math.cos((u * Math.PI) / 2) + 0.07 * Math.sin(6.283 * (y / 4.2 + u * 0.6));
          if ((y + mm * 5) % 11 < 1.5) sh *= 0.58;
          barPix = true;
        } else if (adx < 3.1) sh *= 0.72 + (0.2 * (adx - 1.6)) / 1.5;
        let r, g, b;
        if (sh <= 1) { r = R * sh; g = Gc * sh; b = B * sh; }
        else { const e = (sh - 1) * 0.85; r = R + (255 - R) * e; g = Gc + (248 - Gc) * e; b = B + (226 - B) * e; }
        if (barPix) { r *= 1.04; g *= 1.03; }
        const i = (y * N + xx) * 4;
        d[i] = cl(r); d[i + 1] = cl(g); d[i + 2] = cl(b); d[i + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  const PATS = new WeakMap();
  function pat(ctx, hex) {
    let m = PATS.get(ctx);
    if (!m) { m = new Map(); PATS.set(ctx, m); }
    let p = m.get(hex);
    if (!p) {
      if (!TILE[hex]) TILE[hex] = laidTile(hex, (parseInt(hex.slice(1), 16) % 997) + 3);
      p = ctx.createPattern(TILE[hex], 'repeat');
      m.set(hex, p);
    }
    return p;
  }

  // --------------------------------------------------------- stitches -----
  // stem stitch: short slanted overlapping dashes along a line
  function stemDashes(pts, closed, u = 1, out = [], o = {}) {
    const step = (o.step || 4.3) * u, len = (o.len || 8.8) * u, sl = (o.slant || 1.5) * u;
    const P = closed ? pts.concat([pts[0]]) : pts;
    if (P.length < 2) return out;
    const rs = G.resample(P, step);
    if (!closed) rs.push(P[P.length - 1]);
    const n = rs.length;
    for (let i = 0; i < n; i++) {
      const a = rs[Math.max(0, i - 1)], b = rs[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1];
      const dd = Math.hypot(dx, dy) || 1;
      dx /= dd; dy /= dd;
      const p = rs[i];
      let l0 = len / 2, l1 = len / 2;
      if (!closed && i === 0) l0 = len * 0.15;
      if (!closed && i === n - 1) l1 = len * 0.15;
      out.push([p[0] - dx * l0 + dy * sl, p[1] - dy * l0 - dx * sl, p[0] + dx * l1 - dy * sl, p[1] + dy * l1 + dx * sl]);
    }
    return out;
  }
  function drawDashes(ctx, ds, hex, w) {
    if (!ds.length) return;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const d of ds) { ctx.moveTo(d[0], d[1]); ctx.lineTo(d[2], d[3]); }
    ctx.strokeStyle = shade(hex, 0.52);
    ctx.lineWidth = w;
    ctx.stroke();
    ctx.beginPath();
    for (const d of ds) {
      const ex = (d[2] - d[0]) * 0.16, ey = (d[3] - d[1]) * 0.16;
      ctx.moveTo(d[0] + ex, d[1] + ey); ctx.lineTo(d[2] - ex, d[3] - ey);
    }
    ctx.strokeStyle = hex;
    ctx.lineWidth = w * 0.6;
    ctx.stroke();
    ctx.beginPath();
    for (const d of ds) {
      const vx = d[2] - d[0], vy = d[3] - d[1], l = Math.hypot(vx, vy) || 1;
      const ox = (vy / l) * w * 0.16, oy = (-vx / l) * w * 0.16;
      ctx.moveTo(d[0] + vx * 0.3 + ox, d[1] + vy * 0.3 + oy); ctx.lineTo(d[0] + vx * 0.62 + ox, d[1] + vy * 0.62 + oy);
    }
    ctx.strokeStyle = shade(hex, 1.42);
    ctx.lineWidth = w * 0.24;
    ctx.stroke();
  }
  function offsetLine(pts, off) {
    const n = pts.length, out = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1];
      const d = Math.hypot(dx, dy) || 1;
      out.push([pts[i][0] - (dy / d) * off, pts[i][1] + (dx / d) * off]);
    }
    return out;
  }
  function pca(pts) {
    let mx = 0, my = 0;
    for (const p of pts) { mx += p[0]; my += p[1]; }
    mx /= pts.length; my /= pts.length;
    let sxx = 0, syy = 0, sxy = 0;
    for (const p of pts) { const a = p[0] - mx, b = p[1] - my; sxx += a * a; syy += b * b; sxy += a * b; }
    return { cx: mx, cy: my, ang: 0.5 * Math.atan2(2 * sxy, sxx - syy) };
  }
  function normAng(a, ref) {
    while (a < ref - Math.PI / 2) a += Math.PI;
    while (a >= ref + Math.PI / 2) a -= Math.PI;
    return a;
  }

  // stitch kit bound to a context; u = stitch size compensation for scaled drawing
  function kit(ctx, u = 1) {
    const K = {
      ctx, u,
      laid(pts, hex, ang = 0, ax = 0, ay = 0) {
        const p = pat(ctx, hex);
        p.setTransform(new DOMMatrix().translate(ax, ay).rotate((ang * 180) / Math.PI).scale(u));
        C.path(ctx, pts, true);
        ctx.fillStyle = p;
        ctx.fill();
      },
      stem(pts, hex, closed = false, w = 3, o) {
        drawDashes(ctx, stemDashes(pts, closed, u, [], o), hex, w * u);
      },
      rows(pts, hex, rows = 2, gap = 3, w = 3, edge = null) {
        for (let r = 0; r < rows; r++) {
          const off = (r - (rows - 1) / 2) * gap * u;
          const col = edge && (r === 0 || r === rows - 1) && rows > 2 ? edge : hex;
          K.stem(off ? offsetLine(pts, off) : pts, col, false, w);
        }
      },
      fill(pts, hex, ang = 0, out = COL.bk, ax = 0, ay = 0) {
        K.laid(pts, hex, ang, ax, ay);
        if (out) K.stem(pts, out, true);
      },
      knot(x, y, r, hex) {
        ctx.beginPath(); ctx.arc(x, y, r * u, 0, M.TAU);
        ctx.fillStyle = shade(hex, 0.55); ctx.fill();
        ctx.beginPath(); ctx.arc(x - r * 0.15 * u, y - r * 0.15 * u, r * 0.62 * u, 0, M.TAU);
        ctx.fillStyle = hex; ctx.fill();
        ctx.beginPath(); ctx.arc(x - r * 0.35 * u, y - r * 0.35 * u, r * 0.25 * u, 0, M.TAU);
        ctx.fillStyle = shade(hex, 1.45); ctx.fill();
      },
      // soft relief shadow under a shape (baked work only)
      shadow(pts, closed = true, w = 0) {
        ctx.save();
        ctx.translate(1.4 * u, 2 * u);
        C.path(ctx, pts, closed);
        ctx.fillStyle = 'rgba(80,55,28,0.18)';
        ctx.strokeStyle = 'rgba(80,55,28,0.18)';
        if (w) { ctx.lineWidth = w; ctx.stroke(); } else ctx.fill();
        ctx.restore();
      },
    };
    return K;
  }

  // ------------------------------------------------------------- linen -----
  function weaveTile() {
    const N = 300, c = C.make(N, N), x = c.getContext('2d');
    const img = x.createImageData(N, N), d = img.data;
    const p = 3;
    for (let y = 0; y < N; y++) {
      for (let xx = 0; xx < N; xx++) {
        const i = (xx / p) | 0, j = (y / p) | 0;
        const fx = (xx % p + 0.5) / p, fy = (y % p + 0.5) / p;
        const wi = PEL.hash(i % 100, 7, 1), wj = PEL.hash(j % 100, 7, 2);
        let s;
        if ((i + j) & 1) s = 0.86 + 0.2 * Math.sin(Math.PI * fy) + (wj - 0.5) * 0.1 - 0.05 * Math.abs(fx - 0.5);
        else s = 0.84 + 0.2 * Math.sin(Math.PI * fx) + (wi - 0.5) * 0.12 - 0.05 * Math.abs(fy - 0.5);
        const k = (y * N + xx) * 4;
        d[k] = cl(228 * s); d[k + 1] = cl(216 * s); d[k + 2] = cl(186 * s); d[k + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  function bakeLinen(w, h) {
    const c = C.make(w, h), x = c.getContext('2d');
    x.fillStyle = x.createPattern(weaveTile(), 'repeat');
    x.fillRect(0, 0, w, h);
    // slubs: occasional thicker weft/warp threads
    const r = PEL.rng(31);
    for (let i = 0; i < 260; i++) {
      const horiz = r() < 0.6;
      const pos = Math.floor(r() * (horiz ? h : w) / 3) * 3 + 1.5;
      const a = r() * (horiz ? w : h), L = 60 + r() * 420;
      x.strokeStyle = r() < 0.5 ? 'rgba(255,248,226,0.22)' : 'rgba(120,95,55,0.12)';
      x.lineWidth = 1.6 + r() * 1.4;
      x.beginPath();
      if (horiz) { x.moveTo(a, pos); x.lineTo(a + L, pos + (r() - 0.5) * 2); }
      else { x.moveTo(pos, a); x.lineTo(pos + (r() - 0.5) * 2, a + L); }
      x.stroke();
    }
    // yellowing (low-res fbm upscaled)
    const lw = Math.ceil(w / 8), lh = Math.ceil(h / 8);
    const lc = C.make(lw, lh), lx = lc.getContext('2d');
    const li = lx.createImageData(lw, lh);
    for (let y = 0; y < lh; y++) for (let xx = 0; xx < lw; xx++) {
      const n = PEL.fbm(xx * 0.035, y * 0.035, 4, 11);
      const n2 = PEL.fbm(xx * 0.12, y * 0.12, 3, 12);
      const fold = 0.5 + 0.5 * Math.sin(xx * 0.031 + PEL.noise(xx * 0.01, 0, 5) * 3);
      const k = (y * lw + xx) * 4;
      const a = M.clamp((n - 0.42) * 1.4 + (n2 - 0.5) * 0.25, 0, 1);
      li.data[k] = 150; li.data[k + 1] = 112; li.data[k + 2] = 52;
      li.data[k + 3] = cl(a * 70 + fold * 14);
    }
    lx.putImageData(li, 0, 0);
    x.imageSmoothingEnabled = true;
    x.drawImage(lc, 0, 0, lw * 8, lh * 8);
    // a few old stains with tide-lines
    for (let i = 0; i < 9; i++) {
      const sx = r() * w, sy = 160 + r() * (h - 300), sr = 10 + r() * 34;
      const pts = [];
      for (let k = 0; k <= 40; k++) {
        const a = (k / 40) * M.TAU;
        const rr = sr * (0.75 + 0.5 * PEL.fbm(Math.cos(a) * 1.3 + i * 5, Math.sin(a) * 1.3, 3, 40));
        pts.push([sx + Math.cos(a) * rr, sy + Math.sin(a) * rr * 0.8]);
      }
      C.path(x, pts, true);
      x.fillStyle = 'rgba(140,100,50,0.10)';
      x.fill();
      x.strokeStyle = 'rgba(120,80,40,0.16)';
      x.lineWidth = 2.2;
      x.stroke();
    }
    return c;
  }

  // ========================================================= the pelican ===
  // role → laid colour, thread angle, outline colour, how the pattern is anchored
  const STY = {
    thighFar: { c: COL.buff, a: 1.2, o: COL.bk, f: 'pca', ref: 1.2 },
    legFar: { c: COL.greenD, a: 0, o: COL.bk, f: 'pca', ref: 1.4 },
    footFar: { c: COL.greenD, a: 0.1, o: COL.bk, f: 'pca', ref: 0 },
    tail: { c: COL.buff, a: 0.3, o: COL.bk, f: 'rig' },
    neck: { c: COL.cream, a: 0.08, o: COL.bk, f: 'rig' },
    body: { c: COL.cream, a: 1.36, o: COL.bk, f: 'rig' },
    bodyShade: { c: COL.buff, a: 1.36, o: null, f: 'rig' },
    thigh: { c: COL.cream, a: 1.2, o: COL.bk, f: 'pca', ref: 1.2 },
    leg: { c: COL.terra, a: 0, o: COL.bk, f: 'pca', ref: 1.4 },
    foot: { c: COL.terra, a: 0.1, o: COL.bk, f: 'pca', ref: 0 },
    wing: { c: COL.gblue, a: 0, o: COL.blueD, f: 'pca', ref: -0.2 },
    wingtip: { c: COL.blueD, a: 0, o: COL.bk, f: 'pca', ref: -0.2 },
    crest: { c: COL.yellow, a: 0.5, o: COL.bk, f: 'head' },
    head: { c: COL.cream, a: 1.3, o: COL.bk, f: 'head' },
    beak: { c: COL.yellow, a: 0.2, o: COL.terraD, f: 'beak' },
    beakTip: { c: COL.terra, a: 1.0, o: COL.terraD, f: 'beak' },
    pouch: { c: COL.terraL, a: 0.22, o: COL.terraD, f: 'head' },
    fish: { c: COL.blueL, a: 0.02, o: COL.blueD, f: 'head' },
    lid: { c: COL.cream, a: 0, o: COL.bk, f: 'head' },
    saddle: { c: COL.terraD, a: 0.1, o: COL.bk, f: 'rig' },
    pedal: { c: COL.blueD, a: 0, o: COL.bk, f: 'rig' },
    pedalFar: { c: COL.bk, a: 0, o: COL.bk, f: 'rig' },
    bell: { c: COL.yellow, a: 0.8, o: COL.bk, f: 'rig' },
    hub: { c: COL.terra, a: 0.5, o: COL.bk, f: 'rig' },
  };
  const LNS = {
    frame: { c: COL.terra, rows: 3, gap: 3, edge: COL.terraD },
    bar: { c: COL.bk, rows: 2, gap: 2.8 },
    crank: { c: COL.blueD, rows: 2, gap: 2.8 },
    crankFar: { c: COL.bk, rows: 2, gap: 2.8 },
    chain: { c: COL.bk, rows: 1 },
    chainring: { c: COL.yellow, rows: 1, closed: true },
    saddle: { c: COL.bk, rows: 2, gap: 2.6 },
    spoke: { c: COL.greenD, rows: 1, w: 2.5 },
    rim: { c: COL.yellow, rows: 1 },
    featherLine: { c: COL.blueD, rows: 1, w: 2.6 },
    pouchLine: { c: COL.terraD, rows: 1, w: 2.6 },
    beakLine: { c: COL.terra, rows: 1, w: 2.6 },
    eyeLine: { c: COL.bk, rows: 1 },
    rack: { c: COL.blueD, rows: 2 },
  };

  // draws the stitched pelican; ex.behindPouch(ctx, X) draws lodged arrows
  function stitchPelican(ctx, o, ex = {}) {
    const { parts, info } = PEL.pelican.parts(o);
    const x = o.x != null ? o.x : PEL.ANCHOR.x, y = o.y != null ? o.y : PEL.ANCHOR.y;
    const HC = info.headCenter;
    const tilt = (o.headTilt || 0) + (o.lean || 0) * 0.5;
    const open = (o.beakOpen || 0) * 0.42;
    const K = kit(ctx, 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    // relief shadow of the whole stitched figure
    ctx.save();
    ctx.translate(1.6, 2.3);
    ctx.fillStyle = 'rgba(78,52,26,0.2)';
    ctx.strokeStyle = 'rgba(78,52,26,0.2)';
    ctx.lineCap = 'round';
    for (const p of parts) {
      if (p.role === 'glint' || p.role === 'bodyShade') continue;
      C.path(ctx, p.pts, !!(p.fill || p.closed));
      if (p.fill) ctx.fill();
      else { ctx.lineWidth = p.w + 3; ctx.stroke(); }
    }
    ctx.restore();

    const bg = info.bike;
    const fishParts = [];
    let pouchPts = null;
    for (const p of parts) {
      const role = p.role;
      if (role === 'glint' || role === 'pouchLine') continue;
      if (role === 'fish') { fishParts.push(p); continue; }
      if (role === 'tire') {
        // three rows of stem stitch that turn with the wheel
        const b = G.bounds(p.pts);
        const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, r = b.w / 2;
        const front = cx > 0;
        const ang = front ? info.wheel : info.wheel * (bg.Rf / bg.Rr);
        K.stem(G.ellipse(cx, cy, r + 3, r + 3, ang, 64), COL.bk, true);
        K.stem(G.ellipse(cx, cy, r, r, ang + 0.05, 64), COL.blueD, true);
        K.stem(G.ellipse(cx, cy, r - 3, r - 3, ang + 0.1, 64), COL.bk, true);
        continue;
      }
      if (role === 'rim') {
        const b = G.bounds(p.pts);
        const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, r = b.w / 2;
        const ang = cx > 0 ? info.wheel : info.wheel * (bg.Rf / bg.Rr);
        K.stem(G.ellipse(cx, cy, r, r, ang, 56), COL.yellow, true, 2.6);
        continue;
      }
      if (role === 'pouch' && ex.behindPouch) ex.behindPouch(ctx, { HC, tilt, open, info });
      if (p.fill) {
        const st = STY[role];
        if (role === 'eyeWhite') {
          C.path(ctx, p.pts, true);
          ctx.fillStyle = COL.cream; ctx.fill();
          K.stem(p.pts, COL.bk, true, 2.6, { step: 3.4, len: 6.6, slant: 1.1 });
          continue;
        }
        if (role === 'pupil') {
          const b = G.bounds(p.pts);
          K.knot((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b.w / 2, COL.bk);
          continue;
        }
        if (!st) { C.fill(ctx, p.pts, COL.bk); continue; }
        let ang = st.a, ax = 0, ay = 0;
        if (st.f === 'head') { ang = st.a + tilt; ax = HC[0]; ay = HC[1]; }
        else if (st.f === 'beak') {
          // anchored on the hinged upper mandible
          const hp = G.transform([[20, 2]], HC[0], HC[1], 1, tilt)[0];
          ang = st.a + tilt - open; ax = hp[0]; ay = hp[1];
        } else if (st.f === 'pca') {
          const q = pca(p.pts);
          ang = normAng(q.ang, st.ref) + st.a; ax = q.cx; ay = q.cy;
        }
        K.laid(p.pts, st.c, ang, ax, ay);
        if (st.o && !p.noOutline) K.stem(p.pts, st.o, true, role === 'pedal' || role === 'pedalFar' ? 2.4 : 3);
        if (role === 'pouch') {
          pouchPts = p.pts;
          // the parcel shows through: fish laid over the pouch (medieval x-ray)
          for (const f of fishParts) {
            K.laid(f.pts, COL.blueL, tilt, HC[0], HC[1]);
            K.stem(f.pts, COL.blueD, true, 2.8);
          }
          if (fishParts.length > 1) {
            const fb = G.bounds(fishParts[1].pts);
            const e = headPt(HC, tilt, [70, 30 + (26 + 44 * (o.pouch == null ? 0.6 : o.pouch)) * 0.55 - 2]);
            K.knot(e[0], e[1], 2.6, COL.bk);
            void fb;
          }
        }
        continue;
      }
      if (p.line) {
        const L = LNS[role] || { c: COL.bk, rows: 1 };
        if (L.closed || p.closed) { K.stem(p.pts, L.c, true, L.w || 3); continue; }
        K.rows(p.pts, L.c, L.rows, L.gap || 3, L.w || 3, L.edge);
      }
    }
    if (ex.front) ex.front(ctx, { HC, tilt, open, info, pouchPts });
    ctx.restore();
    return info;
  }

  // ============================================================ lettering ===
  // Romanesque capitals as stroke paths (unit cap height, y down)
  const arcP = (cx, cy, rx, ry, a0, a1, n = 14) => {
    const p = [];
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    return p;
  };
  const PI = Math.PI;
  const GLY = {
    A: { w: 0.74, s: [[[0.02, 1], [0.37, 0], [0.72, 1]], [[0.17, 0.6], [0.57, 0.6]]] },
    C: { w: 0.68, s: [arcP(0.38, 0.5, 0.34, 0.5, -0.75, -2 * PI + 0.75, 18)] },
    D: { w: 0.72, s: [[[0.08, 0], [0.08, 1]], [[0.08, 0], [0.3, 0]].concat(arcP(0.3, 0.5, 0.36, 0.5, -PI / 2, PI / 2, 12)).concat([[0.08, 1]])] },
    E: { w: 0.64, s: [[[0.6, 0], [0.08, 0], [0.08, 1], [0.62, 1]], [[0.08, 0.5], [0.48, 0.5]]] },
    F: { w: 0.62, s: [[[0.6, 0], [0.08, 0], [0.08, 1]], [[0.08, 0.5], [0.46, 0.5]]] },
    G: { w: 0.76, s: [arcP(0.38, 0.5, 0.34, 0.5, -0.75, -2 * PI + 0.55, 18).concat([[0.7, 0.56]]), [[0.46, 0.56], [0.74, 0.56]]] },
    H: { w: 0.72, s: [[[0.08, 0], [0.08, 1]], [[0.64, 0], [0.64, 1]], [[0.08, 0.5], [0.64, 0.5]]] },
    I: { w: 0.3, s: [[[0.15, 0], [0.15, 1]]] },
    L: { w: 0.6, s: [[[0.08, 0], [0.08, 1], [0.58, 1]]] },
    M: { w: 0.86, s: [[[0.05, 1], [0.1, 0], [0.43, 0.7], [0.76, 0], [0.81, 1]]] },
    N: { w: 0.72, s: [[[0.08, 1], [0.08, 0], [0.64, 1], [0.64, 0]]] },
    O: { w: 0.8, s: [arcP(0.4, 0.5, 0.36, 0.5, -PI / 2, 1.5 * PI, 24)] },
    P: { w: 0.64, s: [[[0.08, 1], [0.08, 0], [0.32, 0]].concat(arcP(0.32, 0.26, 0.28, 0.26, -PI / 2, PI / 2, 10)).concat([[0.08, 0.52]])] },
    R: { w: 0.68, s: [[[0.08, 1], [0.08, 0], [0.32, 0]].concat(arcP(0.32, 0.26, 0.28, 0.26, -PI / 2, PI / 2, 10)).concat([[0.08, 0.52]]), [[0.3, 0.52], [0.66, 1]]] },
    S: { w: 0.62, s: [G.spline([[0.56, 0.12], [0.34, 0.0], [0.1, 0.1], [0.12, 0.36], [0.34, 0.5], [0.56, 0.66], [0.54, 0.9], [0.3, 1], [0.04, 0.88]], 6)] },
    T: { w: 0.72, s: [[[0.0, 0], [0.72, 0]], [[0.36, 0], [0.36, 1]]] },
    V: { w: 0.72, s: [[[0.02, 0], [0.36, 1], [0.7, 0]]] },
  };
  // lay out a line of text; returns glyph items with absolute stroke polylines + interpunct dots
  function layoutText(str, x0, top, cap) {
    const items = [];
    let x = x0;
    const r = PEL.rng(str.length * 31 + Math.round(x0));
    for (const ch of str) {
      if (ch === ' ') { x += cap * 0.2; continue; }
      if (ch === '·') { items.push({ ch, dot: [x + cap * 0.12, top + cap * 0.52], x0: x, x1: x + cap * 0.24 }); x += cap * 0.42; continue; }
      const g = GLY[ch];
      const jy = (r() - 0.5) * cap * 0.06, jr = (r() - 0.5) * 0.05, sc = cap * (0.97 + r() * 0.06);
      const strokes = g.s.map((s) => s.map(([u, v]) => {
        const px = u * sc, py = v * sc;
        return [x + px - (py - sc / 2) * jr, top + jy + py + (px - sc * 0.35) * jr * 0.5];
      }));
      // little wedge serifs on stem ends
      for (const s of g.s) {
        for (const end of [s[0], s[s.length - 1]]) {
          const [u, v] = end;
          if ((v === 0 || v === 1) && ch !== 'O' && ch !== 'S' && ch !== 'C' && ch !== 'G') {
            const px = x + u * sc, py = top + jy + v * sc;
            strokes.push([[px - cap * 0.09, py], [px + cap * 0.09, py]]);
          }
        }
      }
      items.push({ ch, strokes, x0: x, x1: x + g.w * sc });
      x += g.w * sc + cap * 0.17;
    }
    return { items, x1: x };
  }
  // dashes for a glyph (two rows of stem stitch per stroke)
  function glyphDashes(it) {
    const out = [];
    if (it.dot) return out;
    for (const s of it.strokes) {
      const rs = s.length > 2 ? s : G.resample(s, 4).concat([s[1]]);
      for (const off of [-1.35, 1.35]) {
        const ds = stemDashes(offsetLine(rs, off), false, 1);
        for (const d of ds) out.push(d);
      }
    }
    return out;
  }
  function drawGlyphItems(ctx, items, hex) {
    const K = kit(ctx, 1);
    for (const it of items) {
      if (it.dot) { K.knot(it.dot[0], it.dot[1], 4.2, hex); continue; }
      drawDashes(ctx, glyphDashes(it), hex, 3);
    }
  }

  // ========================================================= figure kit ===
  const sp = (a, n = 6) => G.spline(a, n, true);
  const ln = (a, n = 6) => G.spline(a, n, false);
  const tubeL = (pts, w0, w1) => G.tube(ln(pts, 6), (u) => w0 + (w1 - w0) * u);
  function ik2(a, b, L1, L2, bendSign) {
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const d = M.clamp(Math.hypot(dx, dy), Math.abs(L1 - L2) + 1, L1 + L2 - 0.5);
    const ang = Math.atan2(dy, dx);
    const k = Math.acos(M.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    return [a[0] + Math.cos(ang + bendSign * k) * L1, a[1] + Math.sin(ang + bendSign * k) * L1];
  }
  // fill with relief shadow (baked work)
  function F(K, pts, hex, ang = 0, out = COL.bk) {
    K.shadow(pts);
    K.fill(pts, hex, ang, out);
  }
  function rings(K, pts, hex, step = 9) {
    const b = G.bounds(pts), ctx = K.ctx;
    const ds = [];
    for (let y = b.y0 + step * 0.6, row = 0; y < b.y1; y += step * 0.8, row++) {
      for (let x = b.x0 + (row % 2 ? step / 2 : 0); x < b.x1; x += step) {
        if (G.pointInPoly(x, y, pts) && G.pointInPoly(x, y - 3, pts) && G.pointInPoly(x, y + 3, pts)) ds.push([x, y]);
      }
    }
    const u = K.u, rr = 3.1 * u;
    ctx.lineWidth = 1.9 * u;
    ctx.strokeStyle = shade(hex, 0.55);
    ctx.beginPath();
    for (const [x, y] of ds) { ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, M.TAU); }
    ctx.stroke();
    ctx.lineWidth = 0.9 * u;
    ctx.strokeStyle = shade(hex, 1.3);
    ctx.beginPath();
    for (const [x, y] of ds) { ctx.moveTo(x + Math.cos(PI * 1.1) * rr * 0.87, y + Math.sin(PI * 1.1) * rr * 0.87); ctx.arc(x, y, rr * 0.87, PI * 1.1, PI * 1.6); }
    ctx.stroke();
  }
  // kite shield with border + device
  function kiteShield(K, cx, top, w, h, c, device) {
    const pts = sp([[cx, top], [cx + w * 0.42, top + h * 0.05], [cx + w * 0.5, top + h * 0.26], [cx + w * 0.3, top + h * 0.62], [cx, top + h], [cx - w * 0.3, top + h * 0.62], [cx - w * 0.5, top + h * 0.26], [cx - w * 0.42, top + h * 0.05]]);
    F(K, pts, c.field, 1.57, COL.bk);
    // border band
    const inner = pts.map(([x, y]) => [cx + (x - cx) * 0.8, top + h * 0.06 + (y - top) * 0.86]);
    K.stem(inner, c.rim, true, 3);
    if (device === 'cross') {
      K.rows([[cx, top + h * 0.12], [cx, top + h * 0.78]], c.rim, 2, 3);
      K.rows([[cx - w * 0.3, top + h * 0.3], [cx + w * 0.3, top + h * 0.3]], c.rim, 2, 3);
    } else if (device === 'dots') {
      for (let i = 0; i < 6; i++) K.knot(cx + (i % 2 ? 1 : -1) * w * 0.16, top + h * (0.18 + i * 0.09), 3, c.rim);
    } else if (device === 'wyvern') {
      K.rows(ln([[cx - w * 0.2, top + h * 0.6], [cx - w * 0.05, top + h * 0.4], [cx + w * 0.2, top + h * 0.38], [cx + w * 0.05, top + h * 0.22], [cx - w * 0.15, top + h * 0.2]]), c.rim, 2, 3);
      K.knot(cx - w * 0.15, top + h * 0.2, 3.4, c.rim);
    }
    K.knot(cx, top + h * 0.3, 4.4, c.rim);
  }
  // simple profile head (bare linen face, stem outline), facing right
  function headFace(K, hx, hy, c, o = {}) {
    const r = o.r || 17;
    const face = sp([[-0.85, -0.3], [-0.6, -0.95], [0.1, -1.1], [0.7, -0.8], [0.95, -0.35], [1.25, 0.0], [1.0, 0.18], [1.0, 0.42], [0.75, 0.75], [0.2, 0.95], [-0.45, 0.8], [-0.85, 0.3]].map(([x, y]) => [hx + x * r, hy + y * r]));
    K.shadow(face);
    C.path(K.ctx, face, true);
    K.ctx.fillStyle = 'rgba(236,226,200,0.55)';
    K.ctx.fill();
    K.stem(face, o.line || COL.terraD, true, 2.6, { step: 3.6, len: 7 });
    K.knot(hx + r * 0.45, hy - r * 0.25, 2.4, COL.bk);
    if (o.mouth) K.stem([[hx + r * 0.75, hy + r * 0.45], [hx + r * 0.95, hy + r * 0.48]], COL.terraD, false, 2.2);
    if (o.moustache) K.rows(ln([[hx + r * 0.95, hy + r * 0.3], [hx + r * 0.6, hy + r * 0.48], [hx + r * 0.2, hy + r * 0.62]]), COL.terraD, 1, 2, 2.6);
    if (o.helm) {
      const helm = sp([[-1.05, 0.05], [-0.9, -0.7], [-0.2, -1.55], [0.2, -2.25], [0.55, -1.3], [1.08, -0.55], [1.12, 0.0], [0.4, -0.2]].map(([x, y]) => [hx + x * r, hy + y * r]));
      F(K, helm, o.helm, 0.4, COL.bk);
      K.rows([[hx - r * 1.05, hy - r * 0.15], [hx + r * 1.1, hy - r * 0.15]], COL.yellow, 1, 2, 2.8);
      K.rows([[hx + r * 0.98, hy - r * 0.2], [hx + r * 1.08, hy + r * 0.45]], o.helm, 2, 2.4, 2.8);
    } else if (o.hair) {
      const hair = sp([[-0.98, 0.25], [-0.95, -0.55], [-0.45, -1.08], [0.25, -1.14], [0.62, -0.86], [0.18, -0.74], [-0.3, -0.5], [-0.55, -0.05], [-0.62, 0.42]].map(([x, y]) => [hx + x * r, hy + y * r]));
      F(K, hair, o.hair, 0.9, COL.bk);
    }
  }

  // ---------------------------------------------------------- the horse ---
  function horseKnight(K, c) {
    // far legs (contrasting colour, Bayeux convention)
    const farFore = tubeL([[88, -122], [112, -86], [124, -56], [138, -36], [154, -26]], 25, 10);
    const farHind = tubeL([[-92, -120], [-104, -84], [-114, -54], [-130, -32], [-148, -20]], 27, 10);
    F(K, farFore, c.legFar, 1.2); F(K, farHind, c.legFar, 1.9);
    K.knot(154, -26, 6, COL.bk); K.knot(-148, -20, 6, COL.bk);
    // tail
    const tail = G.tube(ln([[-132, -158], [-164, -158], [-188, -140], [-202, -108], [-198, -70]]), (u) => 24 - 16 * u);
    F(K, tail, c.mane, 2.2);
    // shield on the far arm, seen over the horse's back
    kiteShield(K, -44, -300, 64, 150, c.shield, c.device);
    // lance (behind rider body)
    const lance = [[-70, -224], [260, -352]];
    K.rows(lance, COL.buff, 2, 2.6, 2.8);
    // pennon flying back from near the tip
    // body + neck + head
    const body = sp([[-122, -176], [-84, -194], [-30, -198], [30, -194], [80, -190], [112, -176], [128, -152], [122, -124], [96, -110], [50, -104], [0, -104], [-50, -106], [-98, -114], [-132, -130], [-142, -156]]);
    const neck = sp([[80, -190], [104, -226], [124, -260], [146, -288], [166, -296], [178, -282], [172, -262], [158, -226], [142, -186], [128, -150], [108, -160]]);
    const head = sp([[150, -286], [164, -302], [182, -300], [198, -282], [214, -254], [226, -234], [220, -220], [204, -218], [190, -228], [172, -248], [156, -266]]);
    const ear = sp([[160, -294], [166, -318], [174, -298]], 3);
    F(K, neck, c.horse, 0.95);
    F(K, body, c.horse, 0.0);
    F(K, ear, c.horse, 1.4);
    F(K, head, c.horse, 0.9);
    K.knot(182, -276, 3.6, COL.bk);
    K.stem([[214, -230], [205, -226]], COL.bk, false, 2.4);
    // mane: tufts along the crest of the neck
    for (let i = 0; i < 7; i++) {
      const u = i / 6, bx = M.lerp(92, 160, u), by = M.lerp(-204, -292, u);
      K.rows(ln([[bx, by], [bx - 14, by - 2], [bx - 22, by + 6]]), c.mane, 1, 2, 2.8);
    }
    // near legs
    const nearFore = tubeL([[104, -126], [130, -98], [152, -76], [176, -62], [196, -58]], 27, 10);
    const nearHind = tubeL([[-104, -128], [-128, -98], [-140, -72], [-164, -54], [-186, -46]], 29, 10);
    F(K, nearFore, c.legNear, 0.75); F(K, nearHind, c.legNear, 2.4);
    K.knot(198, -58, 6.4, COL.bk); K.knot(-188, -46, 6.4, COL.bk);
    // harness
    K.rows(ln([[86, -186], [112, -154], [122, -132]]), COL.terra, 2, 2.6);
    for (let i = 0; i < 3; i++) K.knot(98 + i * 9, -170 + i * 15, 3, COL.yellow);
    K.rows(ln([[-122, -170], [-136, -150], [-138, -128]]), COL.terra, 2, 2.6);
    K.rows([[2, -192], [2, -108]], c.girth || COL.terraD, 2, 2.6);
    // saddle cloth + saddle
    const cloth = sp([[-40, -196], [36, -196], [32, -156], [-34, -156]], 2);
    F(K, cloth, c.cloth, 1.57);
    const saddle = sp([[-46, -198], [-40, -214], [-26, -202], [24, -202], [36, -214], [44, -198], [30, -190], [-32, -190]], 4);
    F(K, saddle, COL.terraD, 0);
    // rider: mail skirt over the thigh
    const skirt = sp([[-30, -206], [22, -208], [44, -180], [50, -152], [22, -150], [0, -164], [-28, -168]]);
    F(K, skirt, c.hauberk, 1.57);
    rings(K, skirt, c.ring);
    // lower leg + foot in stirrup
    const shin = tubeL([[40, -156], [38, -132], [36, -110]], 17, 13);
    F(K, shin, c.hose, 1.57);
    K.rows([[30, -150], [46, -136]], COL.yellow, 1, 2, 2.4); K.rows([[30, -134], [44, -120]], COL.yellow, 1, 2, 2.4);
    const foot = sp([[28, -116], [56, -108], [56, -100], [28, -102]], 2);
    F(K, foot, COL.bk, 0);
    K.stem([[34, -190], [30, -100], [58, -98], [40, -190]], COL.yellow, false, 2.2);
    // torso
    const torso = sp([[-24, -202], [-30, -246], [-24, -284], [-4, -298], [16, -296], [26, -270], [26, -232], [20, -202]]);
    F(K, torso, c.hauberk, 1.57);
    rings(K, torso, c.ring);
    // arm holding lance
    const arm = tubeL([[10, -284], [32, -258], [50, -262]], 17, 12);
    F(K, arm, c.hauberk, 0.5);
    K.knot(54, -262, 6, COL.cream);
    K.stem(G.circle(54, -262, 6, 12), COL.terraD, true, 2.2);
    // reins
    K.rows(ln([[52, -258], [120, -246], [214, -228]]), COL.bk, 1, 2, 2.4);
    // head + conical nasal helmet
    headFace(K, 6, -306, c, { r: 15, helm: c.helm });
    // lance shaft in front of the hand + pennon
    K.rows([[30, -252], [262, -352]], COL.buff, 2, 2.6, 2.8);
    const tip = sp([[262, -352], [284, -366], [270, -346]], 2);
    F(K, tip, COL.blueD, 0.3);
    {
      const ux = 0.916, uy = -0.401, nx = -0.401, ny = -0.916;
      const A = [244, -344], B = [A[0] - ux * 40, A[1] - uy * 40];
      const f = [nx * 30 - ux * 18, ny * 30 - uy * 18];
      const fly0 = [B[0] + f[0], B[1] + f[1]], fly1 = [A[0] + f[0], A[1] + f[1]];
      const pts = [A, B, fly0];
      for (let k = 0; k < 3; k++) {
        const m = M.mix2(fly0, fly1, (k + 0.5) / 3);
        pts.push([m[0] + f[0] * 0.75 - ux * 16, m[1] + f[1] * 0.75 - uy * 16]);
        if (k < 2) { const q = M.mix2(fly0, fly1, (k + 1) / 3); pts.push([q[0] + f[0] * 0.12, q[1] + f[1] * 0.12]); }
      }
      pts.push(fly1);
      F(K, pts, c.pennon, -1.16);
      K.rows([M.mix2(A, B, 0.1).map((v, i) => v + f[i] * 0.45), M.mix2(A, B, 0.9).map((v, i) => v + f[i] * 0.45)], c.pennon2, 1, 2, 2.6);
    }
  }

  // ---------------------------------------------------------- archers -----
  // geometry of an archer (facing right) in a pose
  function archerGeom(pose) {
    const shF = [-2, -214], shN = [8, -210];
    let aim = -0.62, drawn = 0, arrow = true, loose = false, look = 0, lowered = false, hand2 = null;
    if (pose === 'ready') { aim = -0.5; drawn = 0; }
    else if (pose === 'draw') { aim = -0.66; drawn = 1; }
    else if (pose === 'loosed') { aim = -0.66; drawn = 0; arrow = false; loose = true; look = -0.25; }
    else if (pose === 'watch') { aim = -0.2; arrow = false; look = -0.5; hand2 = [24, -150]; }
    else if (pose.startsWith('gape')) { aim = 1.1; arrow = false; lowered = true; look = pose === 'gape1' ? -0.45 : pose === 'gape3' ? 0.25 : -0.1; }
    const dir = [Math.cos(aim), Math.sin(aim)], perp = [Math.sin(aim), -Math.cos(aim)];
    const B = [shF[0] + dir[0] * 84, shF[1] + dir[1] * 84];
    const bend = drawn ? 36 : 22, half = 90;
    const T1 = [B[0] + perp[0] * half - dir[0] * bend, B[1] + perp[1] * half - dir[1] * bend];
    const T2 = [B[0] - perp[0] * half - dir[0] * bend, B[1] - perp[1] * half - dir[1] * bend];
    const bow = ln([T1, [B[0] + perp[0] * 50 - dir[0] * bend * 0.4, B[1] + perp[1] * 50 - dir[1] * bend * 0.4], B, [B[0] - perp[0] * 50 - dir[0] * bend * 0.4, B[1] - perp[1] * 50 - dir[1] * bend * 0.4], T2], 6);
    let D, string;
    if (drawn) { D = [B[0] - dir[0] * 86, B[1] - dir[1] * 86]; string = [T1, D, T2]; }
    else { D = [B[0] - dir[0] * bend, B[1] - dir[1] * bend]; string = [T1, T2]; }
    let hand = D;
    if (loose) hand = [D[0] - dir[0] * 26 - 6, D[1] - dir[1] * 26 + 10];
    if (hand2) hand = hand2;
    if (pose === 'gape0') hand = [-14, -274];
    if (pose === 'gape1') hand = [44, -350];
    if (pose === 'gape2') hand = [58, -268];
    if (pose === 'gape3') hand = [-26, -162];
    let arrowLine = null;
    if (arrow) arrowLine = drawn ? [D, [B[0] + dir[0] * 16, B[1] + dir[1] * 16]] : [D, [D[0] + dir[0] * 100, D[1] + dir[1] * 100]];
    return { shF, shN, aim, dir, B, bow, string, hand, arrowLine, look, lowered, pose };
  }
  function drawArrowK(K, tip, ang, len, c = {}) {
    // ang = direction from tail to tip
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    const tail = [tip[0] - dx * len, tip[1] - dy * len];
    const hb = [tip[0] - dx * 13, tip[1] - dy * 13];
    K.stem([hb, [tail[0] + dx * 3, tail[1] + dy * 3]], c.shaft || COL.buff, false, 2.8, { step: 4, len: 8 });
    const head = [tip, [hb[0] + nx * 5.5, hb[1] + ny * 5.5], [hb[0] + dx * 3, hb[1] + dy * 3], [hb[0] - nx * 5.5, hb[1] - ny * 5.5]];
    C.path(K.ctx, head, true);
    K.ctx.fillStyle = shade(COL.bk, 1.2); K.ctx.fill();
    K.stem(head, COL.bk, true, 2, { step: 3, len: 5, slant: 0.8 });
    const fs = len / 110;
    for (const s of [1, -1]) {
      const f = [[tail[0] + dx * 26 * fs, tail[1] + dy * 26 * fs], [tail[0] + dx * 8 * fs + nx * 5.5 * s, tail[1] + dy * 8 * fs + ny * 5.5 * s], [tail[0] - dx * 1 + nx * 6 * s, tail[1] - dy * 1 + ny * 6 * s], [tail[0] + dx * 3, tail[1] + dy * 3]];
      C.path(K.ctx, f, true);
      K.ctx.fillStyle = c.fletch || '#e9dcc0'; K.ctx.fill();
      K.stem(f, c.fletchO || COL.terra, true, 1.8, { step: 3, len: 5, slant: 0.7 });
    }
  }
  function archerFig(K, pose, c) {
    const g = archerGeom(pose);
    // far leg + shoe
    const farLeg = tubeL([[-8, -110], [-14, -62], [-22, -12]], 16, 12);
    F(K, farLeg, c.hoseFar, 1.57);
    F(K, sp([[-30, -16], [-4, -10], [-2, -1], [-32, -1]], 2), COL.bk, 0);
    // quiver
    const q = sp([[-34, -170], [-20, -172], [-24, -100], [-38, -102]], 2);
    F(K, q, c.quiver, 1.5);
    for (let i = 0; i < 3; i++) { const fx = -32 + i * 5; K.rows([[fx, -170], [fx - 4 + i * 2, -186]], COL.terra, 1, 2, 2.4); }
    // bow arm (far)
    const e1 = ik2(g.shF, g.B, 46, 46, g.lowered ? 1 : -1);
    F(K, tubeL([g.shF, e1, g.B], 13, 10), c.tunic, g.aim);
    // tunic / torso
    const tun = c.mail
      ? sp([[-18, -222], [16, -224], [22, -176], [30, -120], [34, -98], [0, -104], [-34, -98], [-28, -150], [-24, -184]])
      : sp([[-18, -222], [16, -224], [24, -176], [34, -122], [42, -98], [18, -94], [0, -100], [-20, -94], [-40, -98], [-30, -150], [-24, -182]]);
    F(K, tun, c.tunic, 1.57);
    if (c.mail) rings(K, tun, c.ring || COL.yellow);
    else K.rows(ln([[-40, -102], [-20, -98], [0, -104], [18, -98], [42, -102]]), c.trim || COL.yellow, 1, 2, 2.6);
    K.rows([[-26, -168], [24, -170]], c.belt || COL.bk, 2, 2.6);
    // near leg + cross-garters + shoe
    const nearLeg = tubeL([[8, -108], [16, -60], [22, -12]], 17, 12);
    F(K, nearLeg, c.hose, 1.57);
    for (let i = 0; i < 3; i++) K.stem([[10 + i * 2, -84 + i * 22], [24 + i * 2, -70 + i * 22]], c.garter || COL.terraD, false, 2.2);
    F(K, sp([[14, -14], [42, -8], [42, 0], [12, 0]], 2), COL.bk, 0);
    // head
    const hx = 8 + Math.sin(g.look) * 4, hy = -246;
    K.ctx.save();
    K.ctx.translate(hx, hy + 16); K.ctx.rotate(g.look); K.ctx.translate(-hx, -hy - 16);
    headFace(K, hx, hy, c, { r: 19, helm: c.helm, hair: c.hair, mouth: pose.startsWith('gape') });
    K.ctx.restore();
    // bow + string + arrow
    K.rows(g.bow, c.bowc || COL.buff, 2, 2.4, 2.8);
    K.stem(g.string, COL.bk, false, 1.8, { step: 3.5, len: 7, slant: 0.6 });
    if (g.arrowLine) {
      const [a, b] = g.arrowLine;
      drawArrowK(K, b, Math.atan2(b[1] - a[1], b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    // draw arm (near) + hand
    const e2 = ik2(g.shN, g.hand, 50, 50, pose === 'gape1' || pose === 'gape2' ? -1 : 1);
    F(K, tubeL([g.shN, e2, g.hand], 13, 10), c.tunic, 0.4);
    K.knot(g.hand[0], g.hand[1], 6, COL.cream);
    K.stem(G.circle(g.hand[0], g.hand[1], 6, 12), COL.terraD, true, 2.2);
    K.knot(g.B[0], g.B[1], 5.6, COL.cream);
    K.stem(G.circle(g.B[0], g.B[1], 5.6, 12), COL.terraD, true, 2.2);
    return g;
  }

  // ------------------------------------------------------ English housecarl ---
  function housecarl(K, c) {
    const farLeg = tubeL([[-6, -110], [-12, -60], [-18, -12]], 17, 12);
    F(K, farLeg, c.hoseFar, 1.57);
    F(K, sp([[-26, -16], [0, -10], [2, -1], [-28, -1]], 2), COL.bk, 0);
    // axe raised behind
    K.rows(ln([[-6, -200], [-26, -270], [-40, -330]]), COL.buff, 2, 2.6, 2.8);
    const blade = sp([[-36, -320], [-70, -350], [-80, -322], [-60, -300], [-42, -306]], 4);
    F(K, blade, COL.blueL, 0.6);
    const tun = sp([[-20, -222], [16, -224], [24, -176], [30, -120], [36, -98], [0, -104], [-36, -98], [-30, -150], [-24, -184]]);
    F(K, tun, c.hauberk, 1.57);
    rings(K, tun, c.ring);
    const nearLeg = tubeL([[8, -108], [14, -60], [20, -12]], 17, 12);
    F(K, nearLeg, c.hose, 1.57);
    for (let i = 0; i < 3; i++) K.stem([[8 + i * 2, -84 + i * 22], [22 + i * 2, -70 + i * 22]], COL.yellow, false, 2.2);
    F(K, sp([[12, -14], [40, -8], [40, 0], [10, 0]], 2), COL.bk, 0);
    headFace(K, 6, -244, c, { r: 17, helm: c.helm, moustache: true });
    const arm = tubeL([[0, -214], [-18, -240], [-14, -262]], 15, 12);
    F(K, arm, c.hauberk, 1.2);
    K.knot(-14, -264, 6, COL.cream);
    kiteShield(K, 38, -236, 76, 186, c.shield, c.device);
  }

  // ----------------------------------------------------------- trees -----
  function tree(K, c, s = 1) {
    const ctx = K.ctx;
    ctx.save(); ctx.scale(s, s);
    const K2 = kit(ctx, K.u / s);
    const trunk = G.tube(ln([[0, 0], [2, -70], [-4, -140]]), (u) => 38 - 18 * u);
    F(K2, trunk, c.trunk, 1.57);
    const bA = ln([[-4, -136], [-54, -190], [-30, -258], [40, -300], [44, -360], [-6, -410]], 8);
    const bB = ln([[-4, -136], [50, -188], [34, -256], [-36, -300], [-42, -360], [4, -412]], 8);
    const tA = G.tube(bA, (u) => 18 - 8 * u), tB = G.tube(bB, (u) => 18 - 8 * u);
    // interlace: A under B at the first crossing, over at the second
    F(K2, tA, c.branch, 1.2);
    F(K2, tB, c.branch2, 0.4);
    const seg = G.tube(bA.slice(20, 34), 14);
    F(K2, seg, c.branch, 1.2);
    // palmette leaves at the tips and along the sides
    const palm = (x, y, a, n, L, col) => {
      for (let i = 0; i < n; i++) {
        const aa = a + (i - (n - 1) / 2) * 0.5;
        const ca = Math.cos(aa), sa = Math.sin(aa);
        const P = (u, v) => [x + ca * u * L - sa * v * L, y + sa * u * L + ca * v * L];
        const lf = sp([P(0, 0), P(0.3, -0.2), P(0.72, -0.3), P(1.0, -0.12), P(1.04, 0.06), P(0.82, 0.24), P(0.4, 0.2)], 5);
        F(K2, lf, i % 2 ? col : c.leaf2, aa);
        K2.stem(ln([P(0.05, 0), P(0.5, -0.02), P(0.9, -0.04)]), shade(i % 2 ? col : c.leaf2, 0.6), false, 2.2);
      }
    };
    palm(-54, -190, PI * 0.8, 3, 46, c.leaf3);
    palm(50, -188, 0.22, 3, 46, c.leaf);
    palm(-34, -258, PI * 0.92, 3, 60, c.leaf);
    palm(34, -256, 0.08, 3, 60, c.leaf3);
    palm(44, -350, -0.3, 3, 56, c.leaf);
    palm(-42, -350, PI + 0.3, 3, 56, c.leaf3);
    palm(-2, -408, -PI / 2, 5, 74, c.leaf);
    ctx.restore();
  }

  // ------------------------------------------------------ border beasts ---
  function beast(K, kind, c) {
    if (kind === 'lion') {
      const ff = tubeL([[30, -30], [34, -14], [38, 0]], 9, 7), fh = tubeL([[-30, -30], [-36, -14], [-34, 0]], 10, 7);
      F(K, ff, c.legFar, 1.57); F(K, fh, c.legFar, 1.57);
      K.rows(ln([[-46, -38], [-62, -52], [-62, -76], [-46, -88], [-34, -82]]), c.mane, 2, 2.6);
      F(K, sp([[-34, -84], [-24, -96], [-26, -78]], 3), c.mane, 0);
      F(K, sp([[30, -46], [26, -66], [38, -84], [54, -84], [46, -70], [42, -54]]), c.mane, 0.9);
      F(K, sp([[-46, -42], [-20, -52], [18, -50], [38, -46], [44, -34], [34, -26], [0, -28], [-34, -26], [-50, -32]]), c.body, 0);
      F(K, tubeL([[26, -32], [24, -14], [28, 0]], 10, 7), c.body, 1.57);
      F(K, tubeL([[-26, -32], [-24, -14], [-22, 0]], 11, 7), c.body, 1.57);
      F(K, sp([[36, -50], [42, -70], [56, -76], [68, -64], [66, -52], [56, -46], [44, -42]]), c.body, 0.4);
      K.knot(56, -64, 2.6, COL.bk);
      K.stem([[66, -54], [58, -52]], COL.terraD, false, 2.2);
    } else if (kind === 'bird') {
      K.rows(ln([[-2, -26], [-6, 0]]), c.legFar, 1, 2); K.rows(ln([[8, -26], [10, 0]]), c.legFar, 1, 2);
      F(K, sp([[-30, -30], [-52, -20], [-50, -36]], 3), c.wing, 0);
      F(K, sp([[-28, -34], [-6, -46], [22, -42], [32, -32], [14, -24], [-20, -24], [-36, -28]]), c.body, 0.2);
      F(K, tubeL([[20, -38], [30, -56], [28, -74], [36, -86]], 13, 9), c.body, 1.3);
      F(K, G.circle(40, -86, 8, 14), c.body, 0);
      F(K, sp([[46, -90], [64, -84], [46, -82]], 3), c.legFar, 0.3);
      K.knot(41, -88, 2.2, COL.bk);
      F(K, sp([[-14, -42], [-30, -74], [-18, -102], [0, -88], [8, -62], [10, -44]]), c.wing, 1.1);
      for (let i = 0; i < 3; i++) K.stem(ln([[-6 + i * 4, -50], [-14 + i * 3, -72], [-14 + i * 4, -90]]), COL.bk, false, 2);
    } else if (kind === 'griffin') {
      F(K, tubeL([[28, -30], [32, -14], [36, 0]], 9, 6), c.legFar, 1.57); F(K, tubeL([[-30, -30], [-34, -14], [-32, 0]], 10, 6), c.legFar, 1.57);
      K.rows(ln([[-44, -36], [-62, -30], [-70, -46], [-58, -58]]), c.mane, 2, 2.6);
      F(K, sp([[-44, -40], [-18, -50], [18, -48], [36, -44], [40, -32], [30, -26], [0, -28], [-32, -26], [-48, -30]]), c.body, 0);
      F(K, sp([[-12, -46], [-34, -80], [-20, -104], [-4, -86], [8, -68], [12, -46]]), c.wing, 1.2);
      F(K, tubeL([[24, -32], [24, -14], [28, 0]], 10, 6), c.body, 1.57); F(K, tubeL([[-24, -32], [-24, -14], [-20, 0]], 11, 6), c.body, 1.57);
      F(K, sp([[30, -44], [36, -66], [52, -72], [64, -62], [74, -56], [60, -52], [50, -44]]), c.body, 0.3);
      K.knot(50, -62, 2.4, COL.bk);
    } else if (kind === 'fox') {
      K.rows(ln([[-40, -26], [-58, -30], [-70, -20]]), c.body, 3, 2.6);
      F(K, sp([[-42, -26], [-14, -36], [20, -34], [34, -28], [30, -18], [0, -18], [-34, -16]]), c.body, 0);
      for (const lx of [-30, -18, 16, 26]) F(K, tubeL([[lx, -20], [lx + 2, 0]], 7, 5), c.legFar, 1.57);
      F(K, sp([[28, -30], [38, -48], [44, -60], [48, -44], [62, -40], [44, -30]], 4), c.body, 0.5);
      F(K, sp([[38, -50], [36, -64], [44, -56]], 2), c.body, 0);
      K.knot(44, -46, 2, COL.bk);
    } else if (kind === 'crow') {
      // perched on a little tree, holding a cheese
      F(K, tubeL([[0, 0], [2, -40], [-2, -74]], 10, 6), COL.terraD, 1.57);
      F(K, sp([[-30, -74], [0, -100], [30, -78], [0, -66]], 4), c.leaf, 0);
      F(K, sp([[-12, -100], [6, -112], [22, -106], [26, -96], [8, -92], [-10, -94]]), COL.bk, 0.1);
      F(K, sp([[20, -110], [28, -116], [34, -108], [28, -100]], 3), COL.bk, 0);
      F(K, sp([[34, -110], [44, -106], [34, -104]], 2), COL.yellow, 0);
      F(K, sp([[40, -106], [48, -100], [42, -94], [36, -100]], 3), COL.yellow, 0.7);
    }
  }
  function diagBar(K, x, y0, y1, hex) {
    const dx = (y1 - y0) * 0.42;
    const bar = [[x - 8, y1], [x + 8, y1], [x + 8 + dx, y0], [x - 8 + dx, y0]];
    F(K, bar, hex, -1.17);
  }

  // ------------------------------------------------------- fallen men ---
  function fallen(K, c, flip) {
    const ctx = K.ctx;
    ctx.save();
    if (flip) ctx.scale(-1, 1);
    F(K, tubeL([[40, -14], [84, -10], [124, -16]], 15, 11), c.hoseFar, 0.05);
    F(K, tubeL([[40, -26], [86, -30], [128, -28]], 16, 12), c.hose, 0.05);
    F(K, sp([[124, -24], [146, -32], [148, -22], [124, -14]], 2), COL.bk, 0);
    const body = sp([[-46, -38], [-6, -42], [46, -36], [52, -10], [10, -4], [-42, -10]]);
    F(K, body, c.tunic, 0);
    if (c.mail) rings(K, body, c.ring);
    F(K, tubeL([[-30, -36], [-60, -58], [-90, -56]], 14, 11), c.tunic, 2.8);
    K.knot(-94, -56, 5.5, COL.cream);
    headFace(K, -66, -20, c, { r: 15, hair: c.hair, helm: c.helm });
    ctx.restore();
  }

  // ============================================================== layout ===
  const GROUND = 840;
  const ARCH_X = [1732, 1830, 1928, 2026]; // main archers (facing left)
  const ARCH_C = [
    { tunic: COL.terra, hose: COL.blueL, hoseFar: COL.yellow, hair: COL.blueD, quiver: COL.yellow, trim: COL.yellow },
    { tunic: COL.green, hose: COL.terraL, hoseFar: COL.blueD, hair: COL.terraD, quiver: COL.terra, trim: COL.terra },
    { tunic: COL.blueL, mail: true, ring: COL.blueD, hose: COL.terra, hoseFar: COL.green, helm: COL.blueD, quiver: COL.yellow },
    { tunic: COL.yellow, hose: COL.greenD, hoseFar: COL.terra, hair: COL.terra, quiver: COL.blueL, trim: COL.terra },
  ];
  const BA_X = [1500, 1582, 1664, 1746, 1828, 1910]; // border archers
  const BA_S = 0.46, BA_Y = 1060;
  const TXT_TOP = 180, CAP = 56;
  const BUNDLE_X = 1628;
  const ALEN = 118;
  // arrows: [source, index, arrival time, fan angle (head-local), entry x]
  const THUNK = [3.0, 3.4, 3.8, 4.2];
  const ARROWS = [
    ['m', 0, 3.0], ['b', 1, 3.03],
    ['m', 1, 3.4], ['b', 0, 3.37], ['b', 3, 3.43],
    ['m', 2, 3.8], ['b', 2, 3.82],
    ['m', 3, 4.2], ['b', 4, 4.17], ['b', 5, 4.23],
  ].map(([src, i, ta], k) => ({ src, i, ta, tr: 1.2 + (src === 'b' ? 0.05 + i * 0.012 : i * 0.02), k }));
  ARROWS.forEach((a, k) => {
    // pincushion: every shaft radiates from a point deep in the pouch
    const f = ((k * 7) % 10) / 9;
    a.fan = M.lerp(-2.3, -0.4, f) + (PEL.hash(k, 3) - 0.5) * 0.26;
    a.len = 0.86 + PEL.hash(k, 4) * 0.24;
    a.tipL = [104 + (f - 0.5) * 34 + (PEL.hash(k, 9) - 0.5) * 8, 46 + (PEL.hash(k, 8) - 0.5) * 8];
    a.apex = 300 + PEL.hash(k, 5) * 160 + (a.ta - 3) * 120;
  });

  // ============================================================= baking ===
  let TAP = null, SPR = null, TXT = null, CAPT = null;
  function bakeTapestry() {
    const c = bakeLinen(TW, H), ctx = c.getContext('2d');
    const K = kit(ctx, 1);
    ctx.lineJoin = 'round';
    // ---- border frame lines
    const hline = (y, hex) => K.stem([[0, y], [TW, y]], hex, false, 3);
    hline(9, COL.terra); hline(15, COL.bk);
    hline(142, COL.bk); hline(148, COL.green);
    hline(902, COL.green); hline(908, COL.bk);
    hline(1068, COL.bk); hline(1074, COL.terra);
    // ---- top border: diagonal bars + paired beasts
    const barCols = [COL.terra, COL.green, COL.yellow, COL.blueD, COL.terraL, COL.greenD];
    const kinds = ['lion', 'bird', 'griffin', 'bird', 'lion', 'griffin', 'bird', 'lion', 'griffin', 'bird', 'lion', 'bird', 'griffin', 'lion'];
    const bcs = [
      { body: COL.yellow, mane: COL.terra, legFar: COL.terra, wing: COL.blueL },
      { body: COL.terraL, mane: COL.blueD, legFar: COL.blueD, wing: COL.green },
      { body: COL.blueL, mane: COL.yellow, legFar: COL.yellow, wing: COL.terra },
      { body: COL.green, mane: COL.terra, legFar: COL.yellow, wing: COL.yellow },
    ];
    let bi = 0;
    for (let x = -40, k = 0; x < TW + 100; x += 190, k++) {
      diagBar(K, x, 22, 136, barCols[k % barCols.length]);
      const cx = x + 95 + 28;
      ctx.save();
      ctx.translate(cx, 134);
      if (x > 860 && x < 1100) {
        // Aesop: the fox and the crow (the crow is about to lose its cheese)
        ctx.save(); ctx.translate(22, 0); beast(K, 'crow', { leaf: COL.green }); ctx.restore();
        ctx.save(); ctx.translate(-30, 0); ctx.scale(1, 1); beast(K, 'fox', { body: COL.terra, legFar: COL.terraD }); ctx.restore();
      } else {
        if (k % 2) ctx.scale(-1, 1);
        beast(K, kinds[bi % kinds.length], bcs[bi % bcs.length]);
        bi++;
      }
      ctx.restore();
    }
    // ---- bottom border: the fallen, discarded arms; then beasts
    const fc = [
      { tunic: COL.blueL, mail: true, ring: COL.blueD, hose: COL.terra, hoseFar: COL.yellow, helm: COL.blueD },
      { tunic: COL.terra, hose: COL.green, hoseFar: COL.blueD, hair: COL.yellow },
      { tunic: COL.yellow, hose: COL.blueD, hoseFar: COL.terra, hair: COL.terraD },
      { tunic: COL.green, mail: true, ring: COL.yellow, hose: COL.blueL, hoseFar: COL.terra, helm: COL.terraD },
      { tunic: COL.terraL, hose: COL.blueL, hoseFar: COL.green, hair: COL.blueD },
    ];
    const fx = [120, 430, 760, 1080, 1340];
    fx.forEach((x, i) => {
      ctx.save(); ctx.translate(x, 1048); fallen(K, fc[i], i % 2 === 1); ctx.restore();
    });
    // discarded shields, swords, a broken lance
    const sh = [[260, 950, 0.5], [600, 958, -0.7], [930, 950, 0.9], [1230, 955, -0.4]];
    sh.forEach(([x, y, r], i) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(r);
      kiteShield(K, 0, -40, 44, 92, [{ field: COL.yellow, rim: COL.terra }, { field: COL.terra, rim: COL.yellow }, { field: COL.green, rim: COL.yellow }, { field: COL.blueL, rim: COL.terra }][i], ['dots', 'cross', 'wyvern', 'dots'][i]);
      ctx.restore();
    });
    for (const [x, y, a] of [[350, 1000, -0.3], [690, 1012, 0.2], [1000, 1006, -0.15], [1420, 990, 0.35]]) {
      const dx = Math.cos(a), dy = Math.sin(a);
      K.rows([[x - dx * 60, y - dy * 60], [x + dx * 30, y + dy * 30]], COL.blueL, 2, 2.6);
      K.rows([[x - dx * 4 - dy * 14, y - dy * 4 + dx * 14], [x - dx * 4 + dy * 14, y - dy * 4 - dx * 14]], COL.yellow, 2, 2.6);
      K.rows([[x - dx * 4, y - dy * 4], [x + dx * 30, y + dy * 30]], COL.terraD, 2, 2.6);
    }
    // bottom-right beasts between bars
    for (let x = 1990, k = 0; x < TW + 60; x += 200, k++) {
      diagBar(K, x, 916, 1060, barCols[(k + 2) % barCols.length]);
      ctx.save(); ctx.translate(x + 120, 1058); if (k % 2) ctx.scale(-1, 1);
      beast(K, ['griffin', 'lion', 'bird'][k % 3], bcs[(k + 1) % 4]);
      ctx.restore();
    }
    // ---- main zone: ground undulation
    const gl = [];
    for (let x = -20; x <= TW + 20; x += 16) gl.push([x, GROUND + 6 + Math.sin(x * 0.011) * 3 + Math.sin(x * 0.037) * 1.5]);
    K.stem(gl, COL.green, false, 3);
    K.stem(gl.map(([x, y]) => [x, y + 5]), COL.buff, false, 3);
    // tufts / small plants
    for (const x of [640, 900, 1210, 1460, 2080, 2250]) {
      for (let i = -1; i <= 1; i++) K.rows(ln([[x + i * 6, GROUND + 4], [x + i * 9, GROUND - 14], [x + i * 14, GROUND - 22]]), i ? COL.green : COL.greenD, 1, 2, 2.6);
    }
    // ---- Norman knights galloping (behind the pelican)
    const KA = { horse: COL.yellow, legNear: COL.yellow, legFar: COL.terra, mane: COL.blueD, cloth: COL.terraL, hauberk: COL.blueL, ring: COL.blueD, hose: COL.blueD, helm: COL.blueD, shield: { field: COL.terra, rim: COL.yellow }, device: 'wyvern', pennon: COL.terra, pennon2: COL.yellow };
    const KB = { horse: COL.blueL, legNear: COL.blueL, legFar: COL.terraL, mane: COL.terra, cloth: COL.yellow, hauberk: COL.terra, ring: COL.yellow, hose: COL.green, helm: COL.greenD, shield: { field: COL.green, rim: COL.yellow }, device: 'cross', pennon: COL.yellow, pennon2: COL.blueD, girth: COL.blueD };
    const KC = { horse: COL.terra, legNear: COL.terra, legFar: COL.green, mane: COL.yellow, cloth: COL.blueL, hauberk: COL.green, ring: COL.terraD, hose: COL.terra, helm: COL.terraD, shield: { field: COL.blueL, rim: COL.terra }, device: 'dots', pennon: COL.blueL, pennon2: COL.terra };
    const rider = (x, y, c) => { ctx.save(); ctx.translate(x, y); ctx.scale(1.1, 1.1); horseKnight(kit(ctx, 1 / 1.1), c); ctx.restore(); };
    rider(-10, GROUND - 22, KC);
    rider(185, GROUND - 6, KA);
    rider(378, GROUND + 2, KB);
    // ---- trees as scene dividers
    const TC = { trunk: COL.terra, branch: COL.terra, branch2: COL.green, leaf: COL.green, leaf2: COL.blueL, leaf3: COL.yellow };
    ctx.save(); ctx.translate(2140, GROUND); tree(K, TC, 1); ctx.restore();
    ctx.save(); ctx.translate(-40, GROUND); tree(K, { ...TC, branch: COL.blueD, trunk: COL.blueD, branch2: COL.terraL }, 0.95); ctx.restore();
    // ---- the English shield wall (seen at the end)
    const HC = [
      { hauberk: COL.green, ring: COL.yellow, hose: COL.terra, hoseFar: COL.blueD, helm: COL.blueD, shield: { field: COL.yellow, rim: COL.terra }, device: 'dots' },
      { hauberk: COL.terraL, ring: COL.blueD, hose: COL.blueL, hoseFar: COL.green, helm: COL.greenD, shield: { field: COL.blueL, rim: COL.yellow }, device: 'cross' },
      { hauberk: COL.blueL, ring: COL.terra, hose: COL.yellow, hoseFar: COL.terra, helm: COL.terraD, shield: { field: COL.terra, rim: COL.yellow }, device: 'wyvern' },
    ];
    [2300, 2390, 2480, 2570].forEach((x, i) => {
      ctx.save(); ctx.translate(x, GROUND); ctx.scale(-1, 1); housecarl(K, HC[i % 3]); ctx.restore();
    });
    // ---- the static part of the inscription
    const pre = layoutText('ET · FRANCI · HIC · PELICANVS ·', 140, TXT_TOP, CAP);
    drawGlyphItems(ctx, pre.items, COL.bk);
    const post0 = layoutText('PISCEM · PORTAT', pre.x1 + CAP * 0.05, TXT_TOP, CAP);
    const post1 = layoutText('SAGITTAS · CAPIT', pre.x1 + CAP * 0.05, TXT_TOP, CAP);
    const tail = layoutText('· ET · ANGLI', Math.max(post0.x1, post1.x1) + CAP * 0.5, TXT_TOP, CAP);
    drawGlyphItems(ctx, tail.items, COL.bk);
    return { c, post0, post1 };
  }
  function makeSprite(w, h, ox, oy, fn) {
    const c = C.make(w, h), x = c.getContext('2d');
    x.translate(ox, oy);
    x.lineJoin = 'round';
    fn(x);
    return { c, ox, oy };
  }
  function bakeText(post0, post1) {
    // dashes for the changing words, with order info
    const old = [], neu = [], oldDots = [], newDots = [];
    for (const it of post0.items) {
      if (it.dot) { oldDots.push(it.dot); continue; }
      for (const d of glyphDashes(it)) old.push(d);
    }
    for (const it of post1.items) {
      if (it.dot) { newDots.push({ p: it.dot, at: neu.length }); continue; }
      for (const d of glyphDashes(it)) neu.push(d);
    }
    const x0 = Math.min(post0.items[0].x0, post1.items[0].x0) - 20, x1 = Math.max(post0.x1, post1.x1) + 20;
    const spr = (ds, dots) => {
      const c = C.make(x1 - x0, CAP + 50), x = c.getContext('2d');
      x.translate(-x0, -(TXT_TOP - 20));
      drawDashes(x, ds, COL.bk, 3);
      const K = kit(x, 1);
      for (const d of dots) K.knot(d[0], d[1], 4.2, COL.bk);
      return c;
    };
    const oldSpr = spr(old, oldDots), newSpr = spr(neu, newDots.map((d) => d.p));
    return { old, neu, oldDots, newDots, oldSpr, newSpr, sx: x0, sy: TXT_TOP - 20, x0: post0.items[0].x0, x1: post0.x1, nx0: post1.items[0].x0, nx1: post1.x1 };
  }
  function bakeCaption() {
    const str = '此处鹈鹕接住了箭';
    const size = 40, w = 352, h = 62;
    const c = C.make(w, h), x = c.getContext('2d');
    x.font = `900 ${size}px ${PEL.T.FONTS.serif}`;
    x.textBaseline = 'middle';
    x.fillStyle = COL.terra;
    x.fillText(str, 8, h / 2 + 1);
    // satin stitch texture: short diagonal threads with highlights
    x.globalCompositeOperation = 'source-atop';
    for (let i = -h, k = 0; i < w; i += 2.2, k++) {
      x.strokeStyle = k % 2 ? 'rgba(255,214,180,0.42)' : 'rgba(60,20,10,0.32)';
      x.lineWidth = 1.1;
      x.beginPath(); x.moveTo(i, h); x.lineTo(i + h * 0.7, 0); x.stroke();
    }
    x.globalCompositeOperation = 'destination-over';
    x.fillStyle = 'rgba(70,40,20,0.35)';
    x.font = `900 ${size}px ${PEL.T.FONTS.serif}`;
    x.fillText(str, 9.4, h / 2 + 3);
    return { c, w, h };
  }

  // =========================================================== timeline ===
  const K_ = M.keys;
  function pelPose(t, start) {
    const o = { tAbs: start + t, fish: 'fresh' };
    o.beakOpen = K_(t, [[2.45, 0], [2.82, 1], [4.32, 1], [4.62, 0.12], [6.32, 0.12], [6.5, 0.95, E.outQuad], [6.78, 0.95], [7.05, 0]]);
    let nod = 0, sag = 0, squint = false;
    let caught = 0;
    for (const tk of THUNK) {
      const d = t - tk;
      if (d >= 0) { caught++; nod += 0.08 * Math.exp(-d * 9) * Math.sin(d * 34); sag += 0.3 * Math.exp(-d * 7); if (d < 0.14) squint = true; }
    }
    const spitGone = t > 6.62;
    o.headTilt = K_(t, [[2.3, 0], [2.82, -0.42], [4.32, -0.42], [4.72, 0], [6.25, 0], [6.45, -0.16], [6.62, 0.2, E.outQuad], [6.95, 0.04], [7.3, 0]]) + nod;
    o.neck = K_(t, [[2.3, 0], [2.82, 0.55], [4.32, 0.55], [4.75, 0.14], [6.28, 0.14], [6.45, 0.02], [6.62, 0.55, E.outQuad], [7.0, 0.15], [7.6, 0]]);
    o.pouch = 0.6 + (spitGone ? 0 : caught * 0.05) + sag;
    const look = K_(t, [[0.75, [0, 0]], [1.3, [1, -0.4]], [2.2, [0.8, -1]], [2.6, [0.5, -1]], [4.4, [0.5, -1]], [4.9, [0.2, -1]], [6.0, [0.5, -0.8]], [6.3, [1, 0.3]], [6.9, [1, 0.5]], [7.3, [0, 0]]]);
    o.look = look;
    let eye = 'open';
    if (t > 1.55 && t < 2.55) eye = 'wide';
    if (squint) eye = 'half';
    if (t > 4.5 && t < 5.1) eye = 'happy';
    if (t > 6.56 && t < 6.74) eye = 'closed';
    if (t > 7.25 && t < 7.95) eye = 'happy';
    o.eye = eye;
    if (t > 6.95 && t < 7.65) {
      o.hand = K_(t, [[6.95, [114, -224]], [7.12, [106, -254]], [7.22, [101, -236]], [7.34, [108, -252]], [7.44, [101, -236]], [7.65, [114, -224]]]);
    }
    if (t >= 7.2 && t < 8.0) o.bell = 1 - (t - 7.2) / 0.8;
    return o;
  }
  function archerPose(t, i) {
    if (t < 0.6 + i * 0.05) return 'ready';
    if (t < 1.2) return 'draw';
    if (t < 1.95 + i * 0.07) return 'loosed';
    if (t < 4.45 + i * 0.08) return 'watch';
    return 'gape' + i;
  }

  // head-local → rig-local
  const headPt = (HC, tilt, p) => { const c = Math.cos(tilt), s = Math.sin(tilt); return [HC[0] + p[0] * c - p[1] * s, HC[1] + p[0] * s + p[1] * c]; };
  const jawY = (x) => (x < 26 ? M.lerp(22, 12, x / 26) : x < 90 ? M.lerp(12, 30, (x - 26) / 64) : M.lerp(30, 48, (x - 90) / 66));
  const INFO_CACHE = new Map();
  function pelInfo(t, start) {
    const key = Math.round(t * 1000);
    let v = INFO_CACHE.get(key);
    if (!v) {
      const o = pelPose(t, start);
      const { info } = PEL.pelican.parts(o);
      v = { HC: info.headCenter, tilt: (o.headTilt || 0) + (o.lean || 0) * 0.5 };
      INFO_CACHE.set(key, v);
    }
    return v;
  }
  // arrow launch point (screen) and flight
  function launchPt(a, t) {
    const S = pan(a.tr);
    if (a.src === 'm') {
      const g = archerGeom('draw');
      return [ARCH_X[a.i] - g.B[0] - S, GROUND + g.B[1]];
    }
    const g = archerGeom('draw');
    return [BA_X[a.i] - g.B[0] * BA_S - S, BA_Y + g.B[1] * BA_S];
  }
  function arrivalPt(a, start) {
    const pi = pelInfo(a.ta, start);
    const loc = a.tipL;
    const r = headPt(pi.HC, pi.tilt, loc);
    return [PEL.ANCHOR.x + r[0], PEL.ANCHOR.y + r[1]];
  }
  function flight(a, t, start) {
    const P0 = launchPt(a, t), P1 = arrivalPt(a, start);
    const u = M.clamp((t - a.tr) / (a.ta - a.tr));
    const x = M.lerp(P0[0], P1[0], u), y = M.lerp(P0[1], P1[1], u) - a.apex * 4 * u * (1 - u);
    const dx = P1[0] - P0[0], dy = P1[1] - P0[1] - a.apex * 4 * (1 - 2 * u);
    return { x, y, ang: Math.atan2(dy, dx), u };
  }

  PEL.scene({
    id: 'bayeux',
    year: 1066,
    place: '诺曼征服 · 贝叶挂毯',
    placeEn: 'Norman Conquest · Bayeux Tapestry',
    fresh: 68,
    hudDark: true,
    transitionIn: 'wipe',
    init() {
      const tp = bakeTapestry();
      TAP = tp.c;
      TXT = bakeText(tp.post0, tp.post1);
      CAPT = bakeCaption();
      // archer sprites (facing left = mirrored)
      SPR = { main: [], border: [] };
      const poses = ['ready', 'draw', 'loosed', 'watch', 'gape'];
      ARCH_C.forEach((c, i) => {
        const set = {};
        for (const p of poses) {
          const pn = p === 'gape' ? 'gape' + i : p;
          set[pn] = makeSprite(330, 400, 165, 370, (x) => { x.scale(-1, 1); archerFig(kit(x, 1), pn, c); });
        }
        SPR.main.push(set);
      });
      for (let v = 0; v < 2; v++) {
        const set = {};
        for (const p of ['ready', 'draw', 'loosed', 'watch']) {
          set[p] = makeSprite(170, 190, 85, 176, (x) => { x.scale(-BA_S, BA_S); archerFig(kit(x, 1 / BA_S), p, ARCH_C[v ? 1 : 3]); });
        }
        SPR.border.push(set);
      }
    },
    render(ctx, t) {
      const PR = window.__prof;
      let pt = PR ? performance.now() : 0;
      const lap = (k) => { if (PR) { ctx.getImageData(0, 0, 1, 1); const n = performance.now(); PR[k] = (PR[k] || 0) + n - pt; pt = n; } };
      const start = this.start;
      const S = pan(t);
      ctx.drawImage(TAP, -S, 0);
      lap('tap');
      const K = kit(ctx, 1);
      ctx.lineJoin = 'round';

      // ---------------- the changing inscription (tapestry space)
      ctx.save();
      ctx.translate(-S, 0);
      const T0 = 4.8, T1 = 5.3, T2 = 5.38, T3 = 6.05, T4 = 6.45;
      const xN = M.lerp(TXT.x1 + 10, TXT.x0 - 14, E.inOutSine(M.inv(T0, T1, t)));
      // old words, unpicked right→left
      const keep = [], curls = [];
      if (t < T0) ctx.drawImage(TXT.oldSpr, TXT.sx, TXT.sy);
      else if (t < T1 + 0.4) {
        let i = 0;
        for (const d of TXT.old) {
          const dx = (d[0] + d[2]) / 2 - xN;
          if (dx < 0) keep.push(d);
          else if (dx < 110 && (i++ % 2 === 0)) curls.push([d, dx]);
        }
        drawDashes(ctx, keep, COL.bk, 3);
        for (const p of TXT.oldDots) if (p[0] < xN) K.knot(p[0], p[1], 4.2, COL.bk);
      }
      // flying unpicked fragments
      if (curls.length) {
        const fl = [];
        for (const [d, dx] of curls) {
          const k = dx / 110, h = PEL.hash(Math.round(d[0] * 7), Math.round(d[1] * 3));
          const ox = (h - 0.5) * 90 * k + k * 40, oy = -k * 60 - h * 50 * k + k * k * 110;
          const a = (h - 0.5) * 6 * k;
          const mx = (d[0] + d[2]) / 2 + ox, my = (d[1] + d[3]) / 2 + oy;
          const vx = (d[2] - d[0]) / 2, vy = (d[3] - d[1]) / 2, c = Math.cos(a), s = Math.sin(a);
          if (k < 0.95) fl.push([mx - vx * c + vy * s, my - vx * s - vy * c, mx + vx * c - vy * s, my + vx * s + vy * c]);
        }
        ctx.globalAlpha = 0.9;
        drawDashes(ctx, fl, COL.bk, 2.6);
        ctx.globalAlpha = 1;
      }
      // new words, stitched left→right
      let nShown = 0, needleAt = null;
      if (t >= T3) ctx.drawImage(TXT.newSpr, TXT.sx, TXT.sy);
      else if (t > T2) {
        nShown = Math.floor(TXT.neu.length * M.clamp((t - T2) / (T3 - T2)));
        drawDashes(ctx, TXT.neu.slice(0, nShown), COL.bk, 3);
        for (const nd of TXT.newDots) if (nShown > nd.at) K.knot(nd.p[0], nd.p[1], 4.2, COL.bk);
        if (nShown > 0 && nShown < TXT.neu.length) { const d = TXT.neu[nShown - 1]; needleAt = [d[2], d[3]]; }
      }
      // Chinese caption (stitched, revealed by the needle)
      const capX = (TXT.nx0 + TXT.nx1) / 2 - CAPT.w / 2, capY = TXT_TOP + CAP + 10;
      let capK = 0;
      if (t > T3) {
        capK = M.clamp((t - T3) / (T4 - T3 - 0.05));
        const vw = CAPT.w * capK;
        if (vw > 1) ctx.drawImage(CAPT.c, 0, 0, vw, CAPT.h, capX, capY, vw, CAPT.h);
      }
      ctx.restore();

      lap('text');
      // ---------------- archers (tapestry space)
      for (let i = 0; i < 4; i++) {
        const sp = SPR.main[i][archerPose(t, i)];
        ctx.drawImage(sp.c, ARCH_X[i] - S - sp.ox, GROUND - sp.oy);
      }
      for (let i = 0; i < 6; i++) {
        const p = t < 0.62 + i * 0.03 ? 'ready' : t < 1.25 ? 'draw' : t < 2.1 + i * 0.05 ? 'loosed' : 'watch';
        const sp = SPR.border[i % 2][p];
        ctx.drawImage(sp.c, BA_X[i] - S - sp.ox, BA_Y - sp.oy);
      }

      // ---------------- arrow bundle at the archers' feet
      const tLand = (k) => 6.92 + k * 0.012;
      const slot = (k) => {
        const off = (k - 4.5) * 5.6;
        return { tip: [BUNDLE_X + off * 1.5 - S, GROUND - 98 + Math.abs(k - 4.5) * 1.5], ang: -PI / 2 - (k - 4.5) * 0.04 };
      };
      const landed = ARROWS.filter((a, k) => t >= tLand(k));
      if (landed.length) {
        ARROWS.forEach((a, k) => {
          if (t < tLand(k)) return;
          const s = slot(k);
          const b = M.pulse(t, tLand(k) + 0.05, 0.08) * 6;
          drawArrowK(K, [s.tip[0], s.tip[1] - b], s.ang, ALEN);
        });
        if (t > 7.0) {
          const bx = BUNDLE_X - S, by = GROUND - 44;
          const band = [[bx - 34, by - 6], [bx + 34, by - 6], [bx + 34, by + 6], [bx - 34, by + 6]];
          K.laid(band, COL.yellow, 1.57);
          K.stem(band, COL.terraD, true, 2.6);
          K.knot(bx + 2, by, 4, COL.terra);
        }
      }

      lap('archers+bundle');
      // ---------------- pelican
      const o = pelPose(t, start);
      let pouchW = null;
      const lodged = (ctx2, hx) => {
        for (const a of ARROWS) {
          if (t < a.ta || t >= 6.6) continue;
          const pi = pelInfo(a.ta, start);
          const fl = flight(a, a.ta - 0.0001, start);
          // arrival direction → head-local tail angle at the moment of the catch
          const tailArr = fl.ang + PI - pi.tilt;
          const d = t - a.ta;
          let dA = tailArr - a.fan;
          while (dA > PI) dA -= 2 * PI;
          while (dA < -PI) dA += 2 * PI;
          let ang = a.fan + dA * Math.exp(-d * 8) * Math.cos(d * 30);
          for (const tk of THUNK) if (tk > a.ta && t > tk) ang += 0.06 * Math.exp(-(t - tk) * 7) * Math.sin((t - tk) * 40);
          const tip = headPt(hx.HC, hx.tilt, a.tipL);
          const ta = ang + hx.tilt;
          drawArrowK(kit(ctx2, 1), tip, ta + PI, ALEN * a.len);
        }
      };
      stitchPelican(ctx, o, {
        front: (c2, hx) => {
          if (!hx.pouchPts || t < THUNK[0] - 0.05 || t >= 6.6) return;
          // arrows bristle out of the mouth; the heads stay hidden inside the pouch
          c2.save();
          c2.beginPath();
          c2.rect(-600, -700, 1400, 1000);
          const pp = hx.pouchPts;
          c2.moveTo(pp[0][0], pp[0][1]);
          for (let i = 1; i < pp.length; i++) c2.lineTo(pp[i][0], pp[i][1]);
          c2.closePath();
          c2.clip('evenodd');
          lodged(c2, hx);
          c2.restore();
          pouchW = hx.pouchPts;
        },
      });
      lap('pelican');

      // ---------------- arrows in flight
      for (const a of ARROWS) {
        if (t < a.tr || t >= a.ta) continue;
        const f = flight(a, t, start);
        const sc = a.src === 'b' ? M.lerp(BA_S, 1, M.smooth(0, 0.6, f.u)) : 1;
        if (f.u > 0.8 && pouchW) {
          // the last stretch disappears into the pouch
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, W, H);
          ctx.moveTo(PEL.ANCHOR.x + pouchW[0][0], PEL.ANCHOR.y + pouchW[0][1]);
          for (let i = 1; i < pouchW.length; i++) ctx.lineTo(PEL.ANCHOR.x + pouchW[i][0], PEL.ANCHOR.y + pouchW[i][1]);
          ctx.closePath();
          ctx.clip('evenodd');
          drawArrowK(K, [f.x, f.y], f.ang, ALEN * sc);
          ctx.restore();
        } else drawArrowK(K, [f.x, f.y], f.ang, ALEN * sc);
      }
      // ---------------- spat arrows flying to the bundle
      if (t >= 6.6) {
        ARROWS.forEach((a, k) => {
          if (t >= tLand(k)) return;
          const pi = pelInfo(6.599, start);
          const fl = flight(a, a.ta - 0.0001, start);
          void fl;
          const r = headPt(pi.HC, pi.tilt, a.tipL);
          const p0 = [PEL.ANCHOR.x + r[0], PEL.ANCHOR.y + r[1]];
          const a0 = a.fan + pi.tilt + PI;
          const s = slot(k);
          const u = E.inOutQuad(M.clamp((t - 6.6) / (tLand(k) - 6.6)));
          const x = M.lerp(p0[0], s.tip[0], u), y = M.lerp(p0[1], s.tip[1], u) - 150 * 4 * u * (1 - u);
          let da = s.ang - a0;
          while (da > PI) da -= 2 * PI;
          while (da < -PI) da += 2 * PI;
          drawArrowK(K, [x, y], a0 + da * u, ALEN);
        });
      }

      // ---------------- the needle
      let nd = null;
      if (t > 4.62 && t < 6.85) {
        const bob = Math.abs(Math.sin(t * 46)) * 9;
        if (t < T0) {
          const u = E.outCubic(M.inv(4.62, T0, t));
          nd = { x: M.lerp(TXT.x1 + 300, TXT.x1 + 10, u) - S, y: M.lerp(-60, TXT_TOP + 30, u), a: -1.0 };
        } else if (t < T1) nd = { x: xN - S, y: TXT_TOP + 30 - bob, a: -1.05 + 0.15 * Math.sin(t * 23) };
        else if (t < T2) nd = { x: TXT.x0 - 14 - S, y: TXT_TOP + 30, a: -1.05 };
        else if (needleAt) nd = { x: needleAt[0] - S, y: needleAt[1] - bob * 0.6, a: -1.15 };
        else if (t < T3 + 0.02) nd = { x: TXT.nx1 - S, y: TXT_TOP + 40, a: -1.1 };
        else if (t < T4) nd = { x: capX + CAPT.w * capK - S, y: capY + 30 - bob * 0.5, a: -1.2 };
        else { const u = E.inCubic(M.inv(T4, 6.85, t)); nd = { x: capX + CAPT.w - S + u * 260, y: capY + 30 - u * 420, a: -1.2 }; }
      }
      lap('arrows');
      if (nd) drawNeedle(ctx, nd, t, t < T1);
      // ---------------- light: gentle museum vignette
      const vx = W * (0.5 + 0.04 * Math.sin(t * 0.5)), vy = H * (0.47 + 0.02 * Math.sin(t * 0.37 + 1));
      const g = ctx.createRadialGradient(vx, vy, H * 0.35, vx, vy + H * 0.05, H * 1.05);
      g.addColorStop(0, 'rgba(60,40,15,0)');
      g.addColorStop(1, 'rgba(60,40,15,0.28)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      lap('needle+vig');
    },
    cues: [
      { t: 1.2, sfx: 'pluck' },
      { t: 2.4, sfx: 'arrow' },
      { t: 3.0, sfx: 'thunk' }, { t: 3.4, sfx: 'thunk' }, { t: 3.8, sfx: 'thunk' }, { t: 4.2, sfx: 'thunk' },
      { t: 4.5, sfx: 'ooh', gain: 0.5 },
      { t: 4.8, sfx: 'scratch' }, { t: 5.4, sfx: 'scratch', gain: 0.7 },
      { t: 6.6, sfx: 'pop' },
      { t: 7.2, sfx: 'bell' },
    ],
  });

  // a steel needle with a trailing wool thread (a real object on the cloth)
  function drawNeedle(ctx, nd, t, unpick) {
    const L = 205, a = nd.a; // a = angle from tip to eye
    const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
    const eye = [nd.x + dx * (L - 12), nd.y + dy * (L - 12)];
    // thread: from the cloth up through the eye and away to the top-right
    const thread = [];
    const back = unpick ? [nd.x + 40, nd.y + 6] : [nd.x - 18, nd.y + 4];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const p = [M.lerp(back[0], eye[0], u), M.lerp(back[1], eye[1], u) + Math.sin(u * PI) * 26];
      if (unpick) p[1] += Math.sin(u * 40 + t * 20) * 3 * (1 - u);
      thread.push(p);
    }
    const tail = [];
    for (let i = 0; i <= 30; i++) {
      const u = i / 30;
      tail.push([eye[0] + u * 380 + Math.sin(u * 5 + t * 3) * 14, eye[1] - u * 300 + Math.sin(u * 3.4 + t * 2.4) * 18 + u * u * 40]);
    }
    const wool = (pts, w) => {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      C.path(ctx, pts, false);
      ctx.strokeStyle = 'rgba(40,25,10,0.25)'; ctx.lineWidth = w + 2; ctx.save(); ctx.translate(4, 6); ctx.stroke(); ctx.restore();
      C.path(ctx, pts, false);
      ctx.strokeStyle = shade(COL.bk, 0.8); ctx.lineWidth = w; ctx.stroke();
      ctx.setLineDash([2.5, 3.5]);
      ctx.strokeStyle = shade(COL.blueD, 1.25); ctx.lineWidth = w * 0.4; ctx.stroke();
      ctx.setLineDash([]);
    };
    wool(tail, 3.8);
    // needle body
    ctx.save();
    const body = [];
    const wid = (u) => Math.min(1, u * 5) * 3.6 + (u > 0.86 ? Math.sin(((u - 0.86) / 0.14) * PI) * 1.6 : 0);
    for (let i = 0; i <= 24; i++) { const u = i / 24, w = wid(u); body.push([nd.x + dx * L * u + nx * w, nd.y + dy * L * u + ny * w]); }
    for (let i = 24; i >= 0; i--) { const u = i / 24, w = wid(u); body.push([nd.x + dx * L * u - nx * w, nd.y + dy * L * u - ny * w]); }
    ctx.shadowColor = 'rgba(40,25,10,0.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetX = 12; ctx.shadowOffsetY = 16;
    const gr = ctx.createLinearGradient(nd.x + nx * 4, nd.y + ny * 4, nd.x - nx * 4, nd.y - ny * 4);
    gr.addColorStop(0, '#5d6068'); gr.addColorStop(0.45, '#f4f2ec'); gr.addColorStop(0.6, '#b9bbbf'); gr.addColorStop(1, '#4a4d55');
    C.path(ctx, body, true);
    ctx.fillStyle = gr; ctx.fill();
    ctx.restore();
    // the eye
    const e0 = [nd.x + dx * (L - 22), nd.y + dy * (L - 22)], e1 = [nd.x + dx * (L - 7), nd.y + dy * (L - 7)];
    ctx.strokeStyle = 'rgba(60,45,30,0.9)'; ctx.lineWidth = 2;
    C.path(ctx, [e0, e1], false); ctx.stroke();
    wool(thread, 3.6);
  }
})();
