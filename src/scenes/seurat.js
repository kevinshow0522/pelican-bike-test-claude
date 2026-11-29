// ============================================================================
// 1884 · Seurat — Un dimanche après-midi à l'Île de la Grande Jatte
// Everything (lawn, river, figures, the pelican and its penny-farthing) is a
// field of small pure-colour dabs. A hidden "source painting" is composed with
// soft flat shapes, then converted to dots by a divisionist rule (local colour
// + sunlight orange in the lights + ultramarine/violet in the shadows +
// complementary accents). Static layers are dotted once in init(); animated
// things are re-dotted every frame from small offscreen sources, on lattices
// that are fixed in each element's own frame (so the dots never shimmer).
// ============================================================================
(function () {
  const { M, E, G, C } = PEL;
  const W = 1920, H = 1080, TAU = Math.PI * 2;

  // ----------------------------------------------------------------- timing
  // pedal-time: rides, brakes hard at 2.9–3.1, stands still, resumes at 7.5.
  // Lost time = 4.8 s = 4 pedal revolutions, so the crank is back in phase.
  const V = 180; // ground speed px/s (near layer)
  function P(t) {
    if (t <= 2.9) return t;
    if (t <= 3.1) { const u = t - 2.9; return 2.9 + u - (u * u) / 0.4; }
    if (t <= 7.5) return 3.0;
    if (t <= 8.1) { const u = t - 7.5; return 3.0 + (u * u) / 1.2; }
    return 3.3 + (t - 8.1);
  }
  const D = (t) => V * (P(t) + 0.6); // 0 at t=-0.6
  const FN = 1.0, FM = 0.6, FF = 0.25; // parallax factors near/mid/far
  const DMAX = V * 6.05;
  const NEAR_W = Math.ceil(W + DMAX * FN) + 16, MID_W = Math.ceil(W + DMAX * FM) + 16, FAR_W = Math.ceil(W + DMAX * FF) + 16;
  const FAR_H = 380, MID_H = 830;
  const DSTOP = D(5); // scroll while stopped
  const PRIMER = '#e8dfc6';

  // ---------------------------------------------------------------- colour
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (mx + mn) / 2;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    h = (((h % 360) + 360) % 360) / 360;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
  }
  // Seurat's limited palette: pure pigments, each mixed only with white.
  //  vermilion, orange, chrome yellow, lemon, yellow-green, emerald, viridian,
  //  cerulean, cobalt, ultramarine, violet, carmine/rose
  // Dots are chosen by perceived VALUE (luma), not HSL lightness: within one
  // area every dot has nearly the same value and only the hue vibrates.
  const HUES = [8, 26, 44, 60, 86, 134, 160, 188, 210, 234, 262, 334];
  const NH = HUES.length, NL = 15;
  const NP = NH * NL * 2 + 6, WHITE0 = NH * NL * 2;
  const PR = new Uint8Array(NP), PG = new Uint8Array(NP), PB = new Uint8Array(NP);
  const luma = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const YLUT = new Uint8Array(NH * 2 * 64);
  for (let hi = 0; hi < NH; hi++)
    for (let si = 0; si < 2; si++) {
      const ys = [];
      for (let li = 0; li < NL; li++) {
        const L = 0.05 + (li / (NL - 1)) * 0.9;
        let sat = si ? 0.38 : 0.82;
        if (L < 0.15) sat *= 0.8;
        const [r, g, b] = hsl2rgb(HUES[hi], sat, L);
        const k = (hi * NL + li) * 2 + si;
        PR[k] = r; PG[k] = g; PB[k] = b;
        ys.push(luma(r, g, b));
      }
      for (let q = 0; q < 64; q++) {
        const y = q / 63;
        let bi = 0, bd = 9;
        ys.forEach((v, i) => { if (Math.abs(v - y) < bd) { bd = Math.abs(v - y); bi = i; } });
        YLUT[(hi * 2 + si) * 64 + q] = bi;
      }
    }
  [[251, 248, 238], [248, 237, 208], [238, 228, 244], [249, 226, 222], [228, 238, 247], [247, 240, 196]].forEach((c, i) => {
    PR[WHITE0 + i] = c[0]; PG[WHITE0 + i] = c[1]; PB[WHITE0 + i] = c[2];
  });
  const HUEBIN = new Uint8Array(360);
  for (let h = 0; h < 360; h++) {
    let bi = 0, bd = 999;
    for (let i = 0; i < NH; i++) {
      let d = Math.abs(h - HUES[i]);
      if (d > 180) d = 360 - d;
      if (d < bd) { bd = d; bi = i; }
    }
    HUEBIN[h] = bi;
  }
  // hue, saturation, target luma → palette index
  function quant(h, s, Y) {
    h = ((Math.round(h) % 360) + 360) % 360;
    if (Y >= 0.9) {
      if (s < 0.1) return WHITE0;
      if (h < 25 || h > 320) return WHITE0 + 3;
      if (h < 75) return WHITE0 + (h < 52 ? 1 : 5);
      if (h < 200) return WHITE0;
      if (h < 250) return WHITE0 + 4;
      return WHITE0 + 2;
    }
    const hb = HUEBIN[h], si = s >= 0.5 ? 0 : 1;
    const q = Math.max(0, Math.min(63, Math.round(Y * 63)));
    return (hb * NL + YLUT[(hb * 2 + si) * 64 + q]) * 2 + si;
  }
  // divisionist decomposition: for each source colour, 16 "slots" of pure
  // colours whose optical mixture approximates it. A dot keeps its slot for life.
  const SU = new Float32Array(16), SV = new Float32Array(16);
  {
    const r = PEL.rng(1884), idx = [...Array(16).keys()];
    for (let i = 15; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    for (let k = 0; k < 16; k++) { SU[k] = (idx[k] + 0.5) / 16; SV[k] = r() * 2 - 1; }
  }
  const slotCache = new Uint16Array(32768 * 16), slotDone = new Uint8Array(32768);
  function buildSlots(key) {
    const r = (((key >> 10) & 31) << 3) + 4, g = (((key >> 5) & 31) << 3) + 4, b = ((key & 31) << 3) + 4;
    const [h, s] = rgb2hsl(r, g, b);
    const Y = luma(r, g, b);
    const cool = h > 180 && h < 300 && s > 0.18;
    const green = h > 60 && h < 180 && s > 0.15;
    const pW = 0.2 * M.smooth(0.36, 0.72, Y) * (cool ? 0.35 : 1);
    const pC = 0.07 + 0.15 * (1 - M.smooth(0.18, 0.55, Y));
    const pK = s > 0.16 ? 0.06 : 0;
    const pN = 0.13;
    const neutral = s < 0.12;
    for (let k = 0; k < 16; k++) {
      const u = SU[k], v = SV[k];
      let H2, S2, Y2;
      if (u < pW) { // sunlight: chrome yellow / orange
        H2 = Y > 0.6 ? 46 + 6 * v : 28 + 5 * v; S2 = 0.85; Y2 = Y + 0.05 + 0.03 * v;
      } else if (u < pW + pC) { // shadow: ultramarine / violet (cerulean in greens)
        H2 = v > 0 ? 234 : 262;
        if (green && v > 0.45) H2 = 206;
        S2 = Y < 0.45 ? 0.4 : 0.62; Y2 = Y - 0.03 + 0.03 * v;
      } else if (u < pW + pC + pK) { // complementary contrast
        H2 = h + 180; S2 = Y < 0.45 ? 0.42 : 0.66; Y2 = Y + 0.02 * v;
      } else if (u < pW + pC + pK + pN) { // neighbouring hue
        H2 = h + (v > 0 ? 34 : -30); S2 = Math.min(1, s * 1.2 + 0.05); Y2 = Y + 0.04 * v;
      } else { // local colour, intensified
        H2 = h + 12 * v; S2 = Math.min(1, s * 1.3 + 0.08); Y2 = Y + 0.065 * v;
      }
      if (neutral && u >= pW + pC) {
        if (Y > 0.82) {
          const warm = r > b + 4, coolw = b > r + 4;
          const set = warm ? [0, 1, 5, 1, 3] : coolw ? [0, 4, 2, 4, 0] : [0, 1, 4, 2, 3];
          slotCache[key * 16 + k] = WHITE0 + set[k % set.length];
          continue;
        }
        H2 = v > 0 ? 30 : 230; S2 = 0.36;
      }
      slotCache[key * 16 + k] = quant(H2, S2, M.clamp(Y2, 0.02, 0.98));
    }
    slotDone[key] = 1;
  }
  function slotBase(r, g, b) {
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    if (!slotDone[key]) buildSlots(key);
    return key << 4;
  }

  // ------------------------------------------------------ dot rasteriser ----
  // software stamping of anti-aliased elliptic dabs into an RGBA buffer —
  // ~4x faster than canvas arcs, and identical for static and moving dots.
  function Buf(w, h) {
    this.w = w; this.h = h;
    this.img = new ImageData(w, h);
    this.d = this.img.data;
    this.u = new Uint32Array(this.d.buffer);
    this.reset();
  }
  Buf.prototype.reset = function () { this.x0 = this.w; this.y0 = this.h; this.x1 = -1; this.y1 = -1; };
  function stamp(B, x, y, r, asp, ca, sa, R, Gc, Bc) {
    const w = B.w, h = B.h;
    const ext = r + 1;
    let x0 = Math.floor(x - ext), x1 = Math.ceil(x + ext), y0 = Math.floor(y - ext), y1 = Math.ceil(y + ext);
    if (x1 < 0 || y1 < 0 || x0 >= w || y0 >= h) return;
    if (x0 < 0) x0 = 0;
    if (y0 < 0) y0 = 0;
    if (x1 >= w) x1 = w - 1;
    if (y1 >= h) y1 = h - 1;
    if (x0 < B.x0) B.x0 = x0;
    if (y0 < B.y0) B.y0 = y0;
    if (x1 > B.x1) B.x1 = x1;
    if (y1 > B.y1) B.y1 = y1;
    const d = B.d, u32 = B.u;
    const rb = r * asp, ia = 1 / r, ib = 1 / rb;
    const e = 0.5 / rb, in2 = (1 - e) * (1 - e), out2 = (1 + e) * (1 + e), e1 = 1 + e;
    const solid = ((255 << 24) | (Bc << 16) | (Gc << 8) | R) >>> 0;
    for (let py = y0; py <= y1; py++) {
      const dy = py + 0.5 - y;
      let o = py * w + x0;
      for (let px = x0; px <= x1; px++, o++) {
        const dx = px + 0.5 - x;
        const uu = (dx * ca + dy * sa) * ia, vv = (dy * ca - dx * sa) * ib;
        const q = uu * uu + vv * vv;
        if (q >= out2) continue;
        if (q <= in2) { u32[o] = solid; continue; }
        const a = (e1 - Math.sqrt(q)) * rb;
        const o4 = o << 2, da = d[o4 + 3] * 0.00392156862745098;
        const oa = a + da * (1 - a);
        const k1 = a / oa, k2 = 1 - k1;
        d[o4] = R * k1 + d[o4] * k2;
        d[o4 + 1] = Gc * k1 + d[o4 + 1] * k2;
        d[o4 + 2] = Bc * k1 + d[o4 + 2] * k2;
        d[o4 + 3] = oa * 255;
      }
    }
  }
  let DYN = null, DYNC = null;
  function flush(ctx, B, can) {
    if (B.x1 < B.x0) return;
    const x0 = B.x0, y0 = B.y0, w = B.x1 - B.x0 + 1, h = B.y1 - B.y0 + 1;
    const cx = can.getContext('2d');
    cx.putImageData(B.img, 0, 0, x0, y0, w, h);
    ctx.drawImage(can, x0, y0, w, h, x0, y0, w, h);
    for (let y = y0; y < y0 + h; y++) B.u.fill(0, y * B.w + x0, y * B.w + x0 + w);
    B.reset();
  }

  // ------------------------------------------------------------- lattices ---
  // stride 11: x y r slot cos sin aspect h1 h2 h3 h4
  const LS = 11;
  const PASSES = [
    { sp: 5.6, jit: 0.32, r0: 2.9, r1: 3.6, off: 0 }, // underpainting dabs (plain colour)
    { sp: 5.0, jit: 0.45, r0: 2.0, r1: 2.85, off: 0 }, // divided colour
    { sp: 5.0, jit: 0.45, r0: 1.7, r1: 2.5, off: 0.5 }, // divided colour
  ];
  const FINE = [
    { sp: 3.2, jit: 0.3, r0: 1.7, r1: 2.1, off: 0 },
    { sp: 2.6, jit: 0.4, r0: 1.1, r1: 1.55, off: 0 },
    { sp: 2.6, jit: 0.4, r0: 1.0, r1: 1.4, off: 0.5 },
  ];
  function lattice(w, h, ps, seed, filt) {
    const rng = PEL.rng(seed), out = [];
    const sy = ps.sp * 0.866;
    const rows = Math.ceil(h / sy) + 2, cols = Math.ceil(w / ps.sp) + 2;
    for (let j = -1; j < rows; j++)
      for (let i = -1; i < cols; i++) {
        const x = (i + (j & 1) * 0.5 + ps.off) * ps.sp + (rng() - 0.5) * 2 * ps.jit * ps.sp;
        const y = (j + ps.off) * sy + (rng() - 0.5) * 2 * ps.jit * ps.sp;
        const r = ps.r0 + (ps.r1 - ps.r0) * rng(), a = rng() * Math.PI, asp = 0.68 + 0.32 * rng();
        const slot = (rng() * 16) | 0, h1 = rng(), h2 = rng(), h3 = rng(), h4 = rng();
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        if (filt && !filt(x, y)) continue;
        out.push(x, y, r, slot, Math.cos(a), Math.sin(a), asp, h1, h2, h3, h4);
      }
    return new Float32Array(out);
  }

  // A re-dotted element: a small offscreen source in the element's own frame.
  const DSP = [0, 0];
  function Sprite(x0, y0, w, h, sc, seed, passes, filt) {
    this.x0 = x0; this.y0 = y0; this.w = w; this.h = h; this.sc = sc;
    this.sw = Math.ceil(w * sc) + 1; this.sh = Math.ceil(h * sc) + 1;
    this.can = C.make(this.sw, this.sh);
    this.ctx = this.can.getContext('2d', { willReadFrequently: true });
    this.lat = (passes || PASSES).map((ps, i) => lattice(w, h, ps, seed * 7 + i * 131, filt));
  }
  Sprite.prototype.begin = function () {
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, this.sw, this.sh);
    c.setTransform(this.sc, 0, 0, this.sc, -this.x0 * this.sc, -this.y0 * this.sc);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    return c;
  };
  // m = [a,b,c,d,e,f] element-local → screen. disp(L,i,x,y,arg) writes DSP.
  Sprite.prototype.dots = function (B, m, disp, arg, passMask) {
    const img = this.ctx.getImageData(0, 0, this.sw, this.sh), d = img.data;
    const sw = this.sw, sh = this.sh, sc = this.sc, X0 = this.x0, Y0 = this.y0;
    const a = m[0], b = m[1], c = m[2], dd = m[3], e = m[4], f = m[5];
    const ms = Math.hypot(a, b);
    for (let p = 0; p < this.lat.length; p++) {
      if (passMask && !(passMask & (1 << p))) continue;
      const L = this.lat[p], n = L.length;
      for (let i = 0; i < n; i += LS) {
        const lx = L[i], ly = L[i + 1];
        const sx = (lx * sc) | 0, sy = (ly * sc) | 0;
        if (sx >= sw || sy >= sh) continue;
        const o = (sy * sw + sx) << 2;
        if (d[o + 3] < 128) continue;
        let R = d[o], Gc = d[o + 1], Bc = d[o + 2];
        if (p > 0) {
          const pi = slotCache[slotBase(R, Gc, Bc) + L[i + 3]];
          R = PR[pi]; Gc = PG[pi]; Bc = PB[pi];
        }
        const x = lx + X0, y = ly + Y0;
        let X = a * x + c * y + e, Y = b * x + dd * y + f;
        if (disp) {
          disp(L, i, x, y, arg);
          X += DSP[0]; Y += DSP[1];
        }
        stamp(B, X, Y, L[i + 2] * ms, L[i + 6], L[i + 4], L[i + 5], R, Gc, Bc);
      }
    }
  };
  const mat = (x, y, s = 1, rot = 0, flip = false) => {
    const c = Math.cos(rot) * s, sn = Math.sin(rot) * s, fx = flip ? -1 : 1;
    return [c * fx, sn * fx, -sn, c, x, y];
  };

  // dot a whole static layer (init only)
  function dotLayer(src, seed, primer) {
    const w = src.width, h = src.height;
    const sd = src.getContext('2d').getImageData(0, 0, w, h).data;
    const B = new Buf(w, h);
    if (primer) {
      const [r, g, b] = primer;
      B.u.fill(((255 << 24) | (b << 16) | (g << 8) | r) >>> 0);
    }
    PASSES.forEach((ps, p) => {
      const rng = PEL.rng(seed + p * 977);
      const sy = ps.sp * 0.866;
      const rows = Math.ceil(h / sy) + 1, cols = Math.ceil(w / ps.sp) + 1;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const x = (i + (j & 1) * 0.5 + ps.off) * ps.sp + (rng() - 0.5) * 2 * ps.jit * ps.sp;
          const y = (j + ps.off) * sy + (rng() - 0.5) * 2 * ps.jit * ps.sp;
          const r = ps.r0 + (ps.r1 - ps.r0) * rng(), an = rng() * Math.PI, asp = 0.68 + 0.32 * rng();
          const slot = (rng() * 16) | 0;
          const xi = x | 0, yi = y | 0;
          if (xi < 0 || yi < 0 || xi >= w || yi >= h) continue;
          const o = (yi * w + xi) << 2;
          if (sd[o + 3] < 128) continue;
          let R = sd[o], Gc = sd[o + 1], Bc = sd[o + 2];
          if (p > 0) {
            const pi = slotCache[slotBase(R, Gc, Bc) + slot];
            R = PR[pi]; Gc = PG[pi]; Bc = PB[pi];
          }
          stamp(B, x, y, r, asp, Math.cos(an), Math.sin(an), R, Gc, Bc);
        }
    });
    const out = C.make(w, h);
    out.getContext('2d').putImageData(B.img, 0, 0);
    return out;
  }

  // ------------------------------------------------------- paint helpers ---
  function fillP(c, pts, col) { C.path(c, pts, true); c.fillStyle = col; c.fill(); }
  function strokeP(c, pts, col, w, closed) {
    C.path(c, pts, !!closed);
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.stroke();
  }
  function ell(c, x, y, rx, ry, rot, col) {
    c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); c.fillStyle = col; c.fill();
  }
  function blob(cx, cy, rx, ry, seed, rough = 0.3, n = 44, rot = 0) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const k = 1 + rough * (PEL.fbm(Math.cos(a) * 1.3 + seed, Math.sin(a) * 1.3 + seed * 0.7, 3, seed | 0) - 0.5) * 2;
      const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
      pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
    }
    return pts;
  }
  function lin(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([k, col]) => g.addColorStop(k, col));
    return g;
  }
  const tubeP = (line, w0, w1) => G.tube(line, (u) => w0 + (w1 - w0) * u);

  // =========================================================== FIGURES =====
  // all figures: local origin at the feet, facing LEFT, up = -y
  function halo(c, pts, col, w) { strokeP(c, pts, col, w, true); }
  function haloFigures(c) {
    const col = 'rgba(214,224,140,0.85)';
    c.save(); c.translate(LADY_X, LADY_Y);
    halo(c, LADY_SKIRT, col, 7); halo(c, LADY_BODICE, col, 7);
    halo(c, G.ellipse(-8, -500, 30, 34, 0, 20), col, 8);
    c.restore();
    c.save(); c.translate(GENT_X, GENT_Y);
    halo(c, GENT_COAT, col, 7);
    halo(c, G.ellipse(-8, -500, 28, 32, 0, 20), col, 8);
    c.restore();
  }
  // Seurat's "balayé": a crisscross of short strokes under the dots
  function balaye(c, x0, y0, w, h, n, seed, cols, len = 14, lw = 3) {
    const r = PEL.rng(seed);
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * w, y = y0 + r() * h;
      const a = (r() < 0.5 ? -0.7 : 0.7) + (r() - 0.5) * 0.5;
      const l = len * (0.6 + r() * 0.8);
      c.strokeStyle = cols[(r() * cols.length) | 0];
      c.lineWidth = lw;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
  }

  // ---- the lady with the monkey (static body: no arms, no parasol) ----
  const LADY_SKIRT = G.spline([[-30, -300], [-40, -232], [-54, -140], [-66, -60], [-76, -6], [-52, 2], [10, 3], [80, 2], [108, -4], [102, -44], [94, -120], [96, -176], [110, -214], [132, -246], [134, -268], [104, -290], [40, -302]], 6, true);
  const LADY_BODICE = G.spline([[-30, -300], [-38, -336], [-52, -374], [-48, -404], [-30, -428], [-8, -440], [20, -436], [32, -410], [30, -360], [36, -302]], 6, true);
  function paintLadyBody(c) {
    // skirt in shade: deep ultramarine-violet with a warm rim on the sunlit back
    fillP(c, LADY_SKIRT, '#2c2a5c');
    c.save(); C.path(c, LADY_SKIRT, true); c.clip();
    c.fillStyle = lin(c, -80, 0, 140, 0, [[0, 'rgba(70,60,120,0.6)'], [0.45, 'rgba(30,30,80,0)'], [1, 'rgba(160,80,70,0.55)']]);
    c.fillRect(-90, -320, 240, 330);
    // overskirt drape (apron) a shade lighter, falling in folds
    fillP(c, G.spline([[-34, -296], [-50, -200], [-40, -150], [10, -128], [60, -150], [96, -180], [100, -230], [60, -280]], 6, true), '#3b3470');
    strokeP(c, G.quad([-44, -170], [20, -132], [96, -182], 10), '#24224c', 4);
    strokeP(c, G.quad([-60, -80], [0, -60], [96, -70], 10), '#25234e', 3);
    // bustle top catches the light
    fillP(c, G.spline([[60, -292], [110, -272], [134, -258], [122, -240], [80, -262]], 5, true), '#6a4a78');
    // hem shadow
    c.fillStyle = 'rgba(20,18,50,0.6)'; c.fillRect(-90, -24, 240, 30);
    c.restore();
    // bodice
    fillP(c, LADY_BODICE, '#252350');
    c.save(); C.path(c, LADY_BODICE, true); c.clip();
    c.fillStyle = lin(c, -50, -420, 40, -320, [[0, 'rgba(110,90,140,0.5)'], [1, 'rgba(20,20,60,0)']]);
    c.fillRect(-60, -450, 110, 160);
    c.restore();
    // white collar + neck
    fillP(c, [[-12, -438], [10, -440], [12, -452], [-12, -450]], '#e8e2ee');
    fillP(c, [[-10, -446], [8, -448], [6, -474], [-8, -472]], '#b77c62');
    // head in profile: face toward the left
    fillP(c, G.spline([[-6, -524], [-24, -518], [-30, -504], [-36, -494], [-30, -488], [-30, -480], [-24, -472], [-8, -468], [10, -476], [18, -496], [12, -518]], 6, true), '#c48a6c');
    // shaded cheek / jaw
    fillP(c, G.spline([[-2, -500], [10, -500], [14, -484], [0, -472], [-14, -476]], 5, true), '#a26a58');
    ell(c, -18, -500, 2.6, 2, 0, '#2a1a26'); // eye
    // hair chignon at the back
    fillP(c, G.spline([[-14, -522], [6, -528], [24, -514], [26, -494], [14, -486], [12, -506], [-6, -516]], 5, true), '#3c2834');
    ell(c, 22, -500, 11, 12, 0, '#3c2834');
    // small hat with a flower and a feather
    fillP(c, G.spline([[-26, -520], [-18, -538], [8, -546], [26, -536], [22, -524], [-6, -526]], 5, true), '#2a2446');
    ell(c, -14, -540, 7, 6, 0, '#e2763a');
    ell(c, -6, -544, 5, 5, 0, '#f2b04a');
    strokeP(c, G.quad([4, -544], [24, -566], [40, -552], 8), '#5a4a7a', 5);
  }
  // ---- the gentleman: top hat (dynamic), frock coat, cane ----
  const GENT_COAT = G.spline([[-30, -462], [-40, -420], [-42, -330], [-46, -240], [-36, -226], [10, -224], [46, -230], [40, -300], [34, -400], [26, -458], [0, -468]], 6, true);
  function paintGentBody(c) {
    const legs = [tubeP([[-12, -236], [-18, -120], [-22, -6]], 30, 24), tubeP([[14, -236], [16, -120], [20, -6]], 30, 24)];
    legs.forEach((l, i) => fillP(c, l, i ? '#262448' : '#2e2c56'));
    ell(c, -28, -4, 22, 7, 0, '#1c1a30');
    ell(c, 24, -4, 20, 7, 0, '#1c1a30');
    fillP(c, GENT_COAT, '#1f1d42');
    c.save(); C.path(c, GENT_COAT, true); c.clip();
    c.fillStyle = lin(c, -46, 0, 46, 0, [[0, 'rgba(90,70,130,0.55)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(150,80,60,0.45)']]);
    c.fillRect(-50, -470, 100, 250);
    strokeP(c, [[-34, -330], [-6, -332]], '#2c2a58', 3);
    c.restore();
    // collar, shirt front, cravat
    fillP(c, [[-16, -460], [6, -466], [4, -478], [-16, -474]], '#efe8f0');
    fillP(c, [[-26, -452], [-12, -458], [-14, -420], [-28, -424]], '#e6dde8');
    // head
    fillP(c, G.spline([[-6, -530], [-22, -524], [-28, -510], [-34, -500], [-28, -494], [-28, -484], [-20, -472], [-4, -468], [12, -478], [16, -500], [10, -526]], 6, true), '#b27a5e');
    fillP(c, G.spline([[-26, -490], [-14, -492], [-10, -478], [-24, -474]], 4, true), '#4a3036'); // beard/moustache
    ell(c, -16, -506, 2.4, 1.8, 0, '#22182a');
    fillP(c, [[-30, -487], [-41, -486], [-41, -482], [-30, -483]], '#8a5a44'); // cigar
    ell(c, -42, -484, 2.2, 2.2, 0, '#f06a3a');
    // near arm resting on the cane
    fillP(c, tubeP(G.spline([[-6, -452], [-26, -380], [-50, -300]], 8), 24, 18), '#262450');
    ell(c, -54, -294, 9, 8, 0, '#b27a5e');
    strokeP(c, [[-58, -292], [-94, -2]], '#2a1e2a', 6);
    ell(c, -58, -296, 6, 5, 0, '#c8a060');
  }
  function paintGentDyn(c, tip) {
    // top hat: lifts and tips forward, held by the far hand
    const lift = tip * 34, tilt = -tip * 0.38;
    c.save();
    c.translate(-26, -528 - lift);
    c.rotate(tilt);
    fillP(c, [[-14, 0], [62, 0], [64, -6], [-16, -6]], '#1a1834');
    fillP(c, [[-6, -4], [54, -4], [52, -96], [-2, -96]], '#1d1b3c');
    fillP(c, [[-6, -4], [54, -4], [54, -16], [-6, -16]], '#3a2a4a');
    fillP(c, [[-4, -90], [18, -92], [16, -40], [-4, -36]], '#4a4478');
    c.restore();
    if (tip > 0.02) {
      // far arm rising to the brim
      const hand = [-22 + 4 * tip, -520 - lift * 0.9];
      const sh = [14, -452];
      const el = [M.lerp(20, 6, tip), M.lerp(-380, -470, tip)];
      fillP(c, tubeP(G.spline([sh, el, hand], 8), 22, 16), '#24224a');
      ell(c, hand[0], hand[1], 8, 7, 0, '#b27a5e');
    }
  }
  // ---- the lady's animated parts: arms, parasol, fan ----
  function paintParasol(c, cx, cy, rot, open) {
    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    const rx = 120 * open, ry = 54;
    const dome = G.ellipse(0, 0, rx, ry, 0, 30, Math.PI, TAU);
    const rim = [];
    for (let i = 0; i <= 8; i++) { const x = rx - (i / 8) * rx * 2; rim.push([x, 4 + (i % 2 ? 10 : 0)]); }
    const shape = dome.concat(rim);
    fillP(c, shape, '#3a2448');
    c.save(); C.path(c, shape, true); c.clip();
    c.fillStyle = lin(c, -rx, -ry, rx * 0.6, 10, [[0, 'rgba(230,140,80,0.8)'], [0.45, 'rgba(150,70,90,0.35)'], [1, 'rgba(30,20,60,0)']]);
    c.fillRect(-rx - 4, -ry - 4, rx * 2 + 8, ry + 20);
    for (let i = 1; i < 8; i++) strokeP(c, [[0, -ry], [rx - (i / 8) * rx * 2, 6]], 'rgba(30,18,40,0.8)', 2.5);
    c.restore();
    strokeP(c, [[0, -ry], [0, -ry - 16]], '#2a1830', 4);
    c.restore();
  }
  function paintLadyDyn(c, s) {
    // parasol + far arm
    const sh = [8, -428];
    paintParasol(c, s.pcx, s.pcy, s.prot, 1);
    strokeP(c, [[s.phx, s.phy], [s.pcx + Math.sin(s.prot) * 0, s.pcy]], '#2a1828', 4);
    fillP(c, tubeP(G.spline([sh, [M.lerp(sh[0], s.fhx, 0.5) + 10, M.lerp(sh[1], s.fhy, 0.5) + 16], [s.fhx, s.fhy]], 8), 20, 14), '#2a2856');
    ell(c, s.fhx, s.fhy, 8, 7, 0, '#c48a6c');
    if (s.fan > 0.02) {
      c.save();
      c.translate(s.fhx - 4, s.fhy - 4);
      c.rotate(-1.9 + s.fanA);
      const fr = 36 * s.fan;
      const fanPts = [[0, 0]].concat(G.ellipse(0, 0, fr, fr, 0, 14, -0.85, 0.85));
      fillP(c, fanPts, '#f1c88a');
      for (let i = -2; i <= 2; i++) strokeP(c, [[0, 0], [Math.cos(i * 0.38) * fr, Math.sin(i * 0.38) * fr]], '#b8603a', 2.2);
      strokeP(c, G.ellipse(0, 0, fr, fr, 0, 14, -0.85, 0.85), '#d8783a', 4);
      c.restore();
    }
    // near arm
    const nsh = [-12, -430];
    const el = [M.lerp(nsh[0], s.nhx, 0.45) + 8, M.lerp(nsh[1], s.nhy, 0.5) + 22];
    fillP(c, tubeP(G.spline([nsh, el, [s.nhx, s.nhy]], 8), 22, 15), '#302e62');
    ell(c, s.nhx, s.nhy, 8.5, 7.5, 0, '#c48a6c');
  }

  // ---- the monkey (joint skeleton; poses blended) ----
  const MPOSE = {
    sit: { hip: [6, -16], chest: [-6, -46], head: [-16, -68], hf: [-18, -4], hb: [-8, -4], ff: [-12, 0], fb: [10, 0], tail: [[30, -10], [56, -20], [58, -50], [46, -62]], up: 0 },
    alert: { hip: [6, -20], chest: [-2, -58], head: [-10, -84], hf: [-26, -54], hb: [-8, -26], ff: [-8, 0], fb: [12, 0], tail: [[26, -40], [34, -76], [26, -106], [16, -110]], up: 0.6 },
    crouch: { hip: [12, -14], chest: [-12, -30], head: [-30, -42], hf: [-30, -2], hb: [-16, -2], ff: [2, 0], fb: [18, 0], tail: [[36, -22], [54, -44], [50, -66], [40, -70]], up: 0.5 },
    leap: { hip: [16, -30], chest: [-18, -42], head: [-40, -54], hf: [-60, -62], hb: [-54, -46], ff: [40, -20], fb: [48, -12], tail: [[44, -36], [72, -46], [96, -38], [108, -30]], up: 0.4 },
    hang: { hip: [-4, -8], chest: [-22, -40], head: [-30, -58], hf: [-44, -76], hb: [-40, -78], ff: [4, 8], fb: [14, 4], tail: [[14, -4], [32, 10], [50, 6], [60, -6]], up: 0.3 },
    fly: { hip: [10, -30], chest: [-14, -46], head: [-30, -60], hf: [-44, -80], hb: [10, -78], ff: [38, -4], fb: [-8, -4], tail: [[34, -42], [58, -60], [76, -46], [80, -30]], up: 0.2 },
    cradle: { hip: [8, -10], chest: [-4, -30], head: [-12, -52], hf: [-40, -40], hb: [-16, -16], ff: [-6, 0], fb: [12, -2], tail: [[22, 4], [12, 16], [-4, 14], [-10, 6]], up: 0 },
    reach: { hip: [8, -10], chest: [-6, -32], head: [-16, -54], hf: [-58, -52], hb: [-16, -16], ff: [-6, 0], fb: [12, -2], tail: [[22, 4], [14, 18], [0, 18], [-8, 10]], up: 0.25 },
  };
  function lerpPose(a, b, k) {
    const o = {};
    for (const key in a) {
      const va = a[key], vb = b[key];
      if (typeof va === 'number') o[key] = va + (vb - va) * k;
      else if (typeof va[0] === 'number') o[key] = [va[0] + (vb[0] - va[0]) * k, va[1] + (vb[1] - va[1]) * k];
      else o[key] = va.map((p, i) => [p[0] + (vb[i][0] - p[0]) * k, p[1] + (vb[i][1] - p[1]) * k]);
    }
    return o;
  }
  function paintMonkey(c, p) {
    const fur = '#4a2a22', furL = '#6e3e2c', face = '#c08862', dark = '#22161c';
    // tail
    fillP(c, G.tube(G.spline([p.hip].concat(p.tail), 6), (u) => 7.5 - 4.5 * u), fur);
    // back limbs
    const knee = (h, f, s) => [(h[0] + f[0]) / 2 + s, (h[1] + f[1]) / 2 - 8];
    fillP(c, tubeP(G.spline([p.hip, knee(p.hip, p.fb, 10), p.fb], 6), 11, 7), '#3e2420');
    fillP(c, tubeP(G.spline([p.chest, [(p.chest[0] + p.hb[0]) / 2 + 4, (p.chest[1] + p.hb[1]) / 2], p.hb], 6), 8, 6), '#3e2420');
    // body
    fillP(c, tubeP([p.hip, M.mix2(p.hip, p.chest, 0.5), p.chest], 30, 26), fur);
    ell(c, M.mix2(p.hip, p.chest, 0.45)[0] - 5, M.mix2(p.hip, p.chest, 0.45)[1] + 2, 9, 12, Math.atan2(p.chest[1] - p.hip[1], p.chest[0] - p.hip[0]), furL);
    // front limbs
    fillP(c, tubeP(G.spline([p.hip, knee(p.hip, p.ff, 8), p.ff], 6), 12, 8), fur);
    ell(c, p.ff[0] - 3, p.ff[1], 7, 3.5, 0, dark);
    fillP(c, tubeP(G.spline([p.chest, [(p.chest[0] + p.hf[0]) / 2 + 3, (p.chest[1] + p.hf[1]) / 2 + 4], p.hf], 6), 9, 6), fur);
    ell(c, p.hf[0], p.hf[1], 5, 4, 0, '#8a5a40');
    // head: dark cap, light face mask, muzzle pointing left (and up)
    const [hx, hy] = p.head, up = p.up;
    ell(c, hx, hy, 16, 15, 0, fur);
    ell(c, hx + 6, hy - 6, 6, 6, 0, furL); // ear
    ell(c, hx - 9, hy + 1 - up * 3, 10, 9, -up * 0.6, face);
    ell(c, hx - 17, hy + 4 - up * 6, 6, 5, -up * 0.6, '#d8a07a');
    ell(c, hx - 11, hy - 3 - up * 4, 2.6, 2.6, 0, dark);
    // collar
    ell(c, M.mix2(p.chest, p.head, 0.35)[0], M.mix2(p.chest, p.head, 0.35)[1], 6, 4, 0, '#e8b440');
  }
  // ---- the pug (faces right, sniffing) ----
  function paintDog(c, sniff, look) {
    const col = '#1d1b30', lit = '#463c62';
    for (const [x0, x1] of [[-20, -24], [-6, -4], [16, 18], [26, 30]]) fillP(c, tubeP([[x0, -16], [x1, 0]], 8, 7), col);
    ell(c, 0, -22, 30, 15, 0, col);
    ell(c, -4, -30, 22, 6, 0, lit);
    fillP(c, G.tube(G.spline([[-26, -26], [-38, -36], [-30, -46], [-22, -40]], 6), (u) => 6 - 2 * u), col);
    const hx = 32 + look * -2, hy = -20 + sniff * 9 - look * 10;
    ell(c, hx, hy, 13, 12, 0, col);
    ell(c, hx + 10, hy + 3, 7, 6, 0, '#2a2438');
    ell(c, hx - 4, hy - 9, 5, 7, -0.6, col); // ear
    ell(c, hx + 4, hy - 4, 1.8, 1.8, 0, '#e8d8c0');
    ell(c, hx - 8, hy + 2, 3.5, 9, 0.3, '#e0503a'); // ribbon
  }
  // ---- boats ----
  function paintSail(c, k, sway) {
    // hull with a dark waterline, mast, mainsail and jib, a reflection below
    fillP(c, G.ellipse(0, 18 * k, 26 * k, 10 * k, 0, 16), '#a9c6d2');
    fillP(c, [[-36 * k, -4 * k], [38 * k, -4 * k], [28 * k, 4 * k], [-28 * k, 4 * k]], '#3c3a62');
    c.save();
    c.rotate(sway);
    strokeP(c, [[0, -4 * k], [0, -96 * k]], '#6a5a6a', 2.5 * k);
    const main = [[2 * k, -92 * k], [2 * k, -8 * k], [40 * k, -10 * k]];
    fillP(c, main, '#f7efdf');
    fillP(c, [[2 * k, -92 * k], [2 * k, -8 * k], [14 * k, -10 * k], [10 * k, -60 * k]], '#e6dcec');
    fillP(c, [[-2 * k, -80 * k], [-2 * k, -10 * k], [-28 * k, -10 * k]], '#f3e7cf');
    c.restore();
  }
  function paintSculler(c, ph) {
    const s = Math.sin(ph), cs = Math.cos(ph);
    fillP(c, G.ellipse(0, 8, 58, 5, 0, 16), '#9fc0cc');
    fillP(c, [[-64, -3], [64, -3], [56, 3], [-58, 3]], '#c8763e');
    // rower leaning with the stroke
    const lean = s * 0.45;
    const hip = [0, -4];
    const sh = [hip[0] - Math.sin(lean) * 22, hip[1] - Math.cos(lean) * 22];
    fillP(c, tubeP([hip, sh], 14, 12), '#f4ece0');
    ell(c, sh[0] - 2, sh[1] - 8, 6, 6, 0, '#c88a62');
    ell(c, sh[0] - 1, sh[1] - 13, 7, 3, 0, '#e2a040');
    // oars: sweep with the stroke
    const ow = [sh[0] - 4, sh[1] + 6];
    for (const side of [-1, 1]) {
      const tip = [ow[0] - 10 + cs * 26 * side * 0.4 - 36, ow[1] + 14 + (s > 0 ? 2 : -3)];
      strokeP(c, [ow, tip], '#7a5a3a', 2.5);
    }
  }

  // ============================================================ LAYERS =====
  function paintFar(c, w, h) {
    c.fillStyle = lin(c, 0, 0, 0, 140, [[0, '#f1e8cd'], [0.6, '#dfe6dc'], [1, '#cfe0e2']]);
    c.fillRect(0, 0, w, 150);
    // distant shore: hazy trees, villas, a chimney of Courbevoie
    const shore = (x) => 168 + 4 * Math.sin(x * 0.01);
    for (let x = -40; x < w + 40; x += 34 + PEL.hash(x, 3) * 30) {
      const hh = 34 + PEL.hash(x, 4) * 46;
      fillP(c, blob(x, shore(x) - hh * 0.5, 30 + PEL.hash(x, 5) * 26, hh * 0.62, x * 0.01, 0.3, 30), PEL.hash(x, 6) > 0.5 ? '#7fa58e' : '#8aac8c');
      ell(c, x - 8, shore(x) - hh * 0.75, 18, 10, 0, '#a9c79c');
    }
    const houses = [180, 420, 610, 905, 1240, 1470, 1720, 1990];
    houses.forEach((hx, i) => {
      const hw = 46 + (i % 3) * 18, hh = 26 + (i % 2) * 12, by = shore(hx) - 2;
      fillP(c, [[hx, by], [hx + hw, by], [hx + hw, by - hh], [hx, by - hh]], i % 2 ? '#eadcbc' : '#f0e4c8');
      fillP(c, [[hx - 4, by - hh], [hx + hw + 4, by - hh], [hx + hw - 8, by - hh - 14], [hx + 8, by - hh - 14]], i % 3 ? '#c9805c' : '#b9706a');
      for (let k = 0; k < 3; k++) fillP(c, [[hx + 8 + k * 14, by - 8], [hx + 14 + k * 14, by - 8], [hx + 14 + k * 14, by - 18], [hx + 8 + k * 14, by - 18]], '#7d84a0');
    });
    // factory chimney with a soft plume
    fillP(c, [[1100, 170], [1112, 170], [1108, 86], [1103, 86]], '#b08a7a');
    for (let k = 0; k < 6; k++) ell(c, 1112 + k * 22, 78 - k * 6, 14 + k * 4, 8 + k * 2, 0, k < 2 ? '#d8d2cc' : '#e4e0d6');
    // the Seine
    c.fillStyle = lin(c, 0, 172, 0, h, [[0, '#5d8ca6'], [0.18, '#6f9fba'], [0.6, '#8fbad0'], [1, '#a2c8d2']]);
    c.fillRect(0, 172, w, h - 172);
    // reflections of the far bank (dark, green-blue) and of the houses (light)
    for (let x = -40; x < w + 40; x += 26) {
      const hh = 14 + PEL.hash(x, 9) * 22;
      ell(c, x, 182 + hh * 0.4, 18 + PEL.hash(x, 8) * 10, hh * 0.5, 0, PEL.hash(x, 7) > 0.5 ? '#4f7d8a' : '#5a8890');
    }
    houses.forEach((hx, i) => ell(c, hx + 26, 196, 22, 12, 0, '#c9d8d4'));
    // ripples: horizontal strokes of light and of deeper blue
    const r = PEL.rng(11);
    for (let i = 0; i < 900; i++) {
      const y = 200 + r() * (h - 200), x = r() * w;
      const len = 12 + r() * 40;
      const dk = r() < 0.45;
      strokeP(c, [[x, y], [x + len, y + (r() - 0.5) * 2]], dk ? 'rgba(70,110,160,0.55)' : 'rgba(214,232,232,0.6)', 2 + r() * 2);
    }
    // the steamboat at anchor, left
    fillP(c, [[160, 236], [300, 236], [286, 250], [172, 250]], '#efe6d8');
    fillP(c, [[176, 236], [270, 236], [262, 226], [184, 226]], '#d9cfc8');
    fillP(c, [[228, 226], [240, 226], [240, 196], [228, 196]], '#3e3654');
    for (let k = 0; k < 5; k++) ell(c, 246 + k * 18, 186 - k * 8, 10 + k * 3, 6 + k * 2, 0, '#e2dcd8');
    ell(c, 230, 258, 60, 6, 0, '#c4d6dc');
  }

  function bankY(x) { return 346 + 6 * Math.sin(x * 0.004) + 3 * Math.sin(x * 0.017); }
  const MID_TREES = [
    { x: 150, y: 612, w: 34 }, { x: 470, y: 654, w: 40 }, { x: 1120, y: 576, w: 36 }, { x: 2160, y: 600, w: 38 }, { x: 2470, y: 560, w: 30 },
  ];
  function paintTree(c, x, y, w, top, seed, lean) {
    lean = lean || 0;
    const tr = [[x - w * 0.62, y + 4], [x - w * 0.46, y - 30], [x - w * 0.36 + lean * 0.5, (y + top) / 2], [x - w * 0.3 + lean, top], [x + w * 0.3 + lean, top], [x + w * 0.34 + lean * 0.5, (y + top) / 2], [x + w * 0.44, y - 30], [x + w * 0.66, y + 4]];
    fillP(c, tr, '#2c2a48');
    c.save(); C.path(c, tr, true); c.clip();
    c.fillStyle = lin(c, x - w, 0, x + w, 0, [[0, 'rgba(190,110,70,0.75)'], [0.32, 'rgba(90,60,80,0.2)'], [0.7, 'rgba(20,20,50,0)'], [1, 'rgba(40,40,100,0.5)']]);
    c.fillRect(x - w * 2, top, w * 4 + Math.abs(lean), y - top + 10);
    const r = PEL.rng(seed);
    for (let i = 0; i < 14; i++) {
      const yy = top + r() * (y - top);
      strokeP(c, [[x - w * 0.4 + (lean * (y - yy)) / (y - top), yy], [x + w * 0.1 + (lean * (y - yy)) / (y - top), yy + 6]], 'rgba(20,18,40,0.6)', 2);
    }
    c.restore();
    // a few branches up into the canopy
    strokeP(c, G.quad([x + lean, top + 40], [x + lean - w * 1.4, top - 10], [x + lean - w * 2.4, top - 60], 8), '#2c2a48', w * 0.3);
    strokeP(c, G.quad([x + lean, top + 20], [x + lean + w * 1.2, top - 20], [x + lean + w * 2.2, top - 50], 8), '#2c2a48', w * 0.26);
  }
  function paintCanopy(c, x, rx, bottom, seed) {
    const r = PEL.rng(seed);
    const masses = [];
    for (let i = 0; i < 8; i++) {
      const bx = x + (r() - 0.5) * rx * 1.7, by = bottom - 50 - r() * 150, brx = rx * (0.32 + r() * 0.3), bry = 46 + r() * 50;
      masses.push([bx, by, brx, bry, seed + i * 3.1]);
    }
    // body of foliage
    masses.forEach(([bx, by, brx, bry, sd]) => fillP(c, blob(bx, by, brx, bry, sd, 0.38), '#28503a'));
    c.save();
    C.path(c, [].concat(...masses.map(([bx, by, brx, bry, sd]) => blob(bx, by, brx, bry, sd, 0.38))), true);
    // modelling: shadowed undersides (blue-violet), lit upper-left lobes
    masses.forEach(([bx, by, brx, bry, sd], i) => {
      fillP(c, blob(bx + brx * 0.2, by + bry * 0.45, brx * 0.8, bry * 0.4, sd + 7, 0.4), 'rgba(22,48,50,0.75)');
      fillP(c, blob(bx - brx * 0.25, by - bry * 0.3, brx * 0.55, bry * 0.42, sd + 11, 0.45), i % 2 ? 'rgba(96,140,64,0.9)' : 'rgba(84,128,58,0.9)');
      fillP(c, blob(bx - brx * 0.4, by - bry * 0.5, brx * 0.28, bry * 0.2, sd + 13, 0.5), 'rgba(170,190,90,0.85)');
    });
    // leaf clusters: small dabs of varied greens
    for (let i = 0; i < 260; i++) {
      const m = masses[(r() * masses.length) | 0];
      const a = r() * TAU, rr = Math.sqrt(r());
      const px = m[0] + Math.cos(a) * m[2] * rr * 0.95, py = m[1] + Math.sin(a) * m[3] * rr * 0.95;
      const lit = (m[1] - py) / m[3] + (m[0] - px) / m[2];
      const col = lit > 0.5 ? (r() < 0.5 ? '#86ac50' : '#a8c060') : lit > -0.3 ? (r() < 0.5 ? '#3c6c40' : '#4a7a44') : (r() < 0.5 ? '#1f3c34' : '#243c48');
      ell(c, px, py, 6 + r() * 9, 4 + r() * 6, r() * 3, col);
    }
    // sky glimpses through the leaves
    for (let i = 0; i < 5; i++) {
      const m = masses[(r() * masses.length) | 0];
      ell(c, m[0] + (r() - 0.5) * m[2], m[1] - m[3] * 0.35 * r(), 6 + r() * 8, 4 + r() * 5, 0, '#e4e6cc');
    }
    c.restore();
  }
  // small distant figures (silhouettes with a lit side)
  function smallFigure(c, x, y, h, dress, top, opts = {}) {
    const k = h / 100;
    const skirt = opts.skirt !== false;
    if (skirt) fillP(c, [[x - 18 * k, y], [x + 18 * k + (opts.bustle ? 12 * k : 0), y], [x + 12 * k + (opts.bustle ? 14 * k : 0), y - 46 * k], [x + 6 * k, y - 58 * k], [x - 8 * k, y - 58 * k]], dress);
    else {
      fillP(c, tubeP([[x - 4 * k, y - 50 * k], [x - 6 * k, y]], 9 * k, 7 * k), dress);
      fillP(c, tubeP([[x + 4 * k, y - 50 * k], [x + 6 * k, y]], 9 * k, 7 * k), dress);
    }
    fillP(c, [[x - 9 * k, y - 50 * k], [x + 9 * k, y - 50 * k], [x + 8 * k, y - 80 * k], [x - 8 * k, y - 80 * k]], top);
    ell(c, x, y - 88 * k, 7 * k, 8 * k, 0, opts.skin || '#c89070');
    if (opts.hat) fillP(c, [[x - 6 * k, y - 94 * k], [x + 6 * k, y - 94 * k], [x + 6 * k, y - 112 * k], [x - 6 * k, y - 112 * k]], opts.hat);
    if (opts.cap) ell(c, x, y - 95 * k, 11 * k, 4 * k, 0, opts.cap);
    if (opts.parasol) {
      strokeP(c, [[x - 4 * k, y - 70 * k], [x - 4 * k, y - 120 * k]], '#3a2a3a', 2);
      fillP(c, G.ellipse(x - 4 * k, y - 118 * k, 30 * k, 16 * k, 0, 16, Math.PI, TAU), opts.parasol);
    }
    ell(c, x + 10 * k, y + 2 * k, 26 * k, 4 * k, 0, 'rgba(60,100,60,0.5)');
  }
  function paintMid(c, w, h) {
    // sunlit lawn, lighter with distance
    const bank = [];
    for (let x = -10; x <= w + 10; x += 10) bank.push([x, bankY(x)]);
    const lawn = bank.concat([[w + 10, h], [-10, h]]);
    c.fillStyle = lin(c, 0, 340, 0, h, [[0, '#c9d47a'], [0.25, '#b8cc60'], [0.6, '#a3be4f'], [1, '#8fb04a']]);
    fillP(c, lawn, c.fillStyle);
    c.save(); C.path(c, lawn, true); c.clip();
    // bright grassy rim along the water
    strokeP(c, bank, '#e2dc8a', 6);
    // patches of warmer/cooler grass
    const r = PEL.rng(77);
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = 360 + r() * (h - 360);
      fillP(c, blob(x, y, 40 + r() * 90, 8 + r() * 16, i * 1.7, 0.35), r() > 0.5 ? 'rgba(220,214,110,0.45)' : 'rgba(110,160,70,0.4)');
    }
    c.lineCap = 'round';
    balaye(c, 0, 340, w, h - 340, 30000, 5, ['rgba(236,226,120,0.3)', 'rgba(120,170,70,0.3)', 'rgba(250,200,110,0.22)', 'rgba(90,140,80,0.25)'], 14, 3);
    // cast shadows of the trees: long cool pools stretching right
    MID_TREES.forEach((tr, i) => {
      fillP(c, blob(tr.x + 140, tr.y + 6, 220, 26, i * 5.3, 0.25), 'rgba(56,104,70,0.85)');
      fillP(c, blob(tr.x + 40, tr.y + 2, 90, 14, i * 2.1, 0.3), 'rgba(44,88,64,0.9)');
    });
    // big shadow band crossing the middle distance (from trees outside the picture)
    fillP(c, blob(760, 600, 520, 46, 9.1, 0.2, 60), 'rgba(58,110,72,0.85)');
    fillP(c, blob(1700, 640, 380, 34, 4.4, 0.25), 'rgba(60,112,74,0.8)');
    c.restore();
    // trees: trunks and canopy
    MID_TREES.forEach((tr, i) => {
      paintTree(c, tr.x, tr.y, tr.w, 60, 300 + i, (i % 2 ? 1 : -1) * 10);
    });
    MID_TREES.forEach((tr, i) => paintCanopy(c, tr.x + (i % 2 ? 20 : -20), 240, 150 + (i % 3) * 24, 40 + i * 13));
    // --- figures of the middle distance ---
    // fisherwoman on the bank with a long rod over the water
    smallFigure(c, 240, 362, 62, '#3a3470', '#c86a4a', { bustle: true, hat: '#4a3a5a' });
    strokeP(c, [[232, 316], [120, 270]], '#5a4040', 1.6);
    // nurse seated, back to us (white cap, red shawl)
    ell(c, 330, 478, 26, 14, 0, '#384a6a');
    fillP(c, [[316, 476], [344, 476], [340, 446], [320, 446]], '#c8483a');
    ell(c, 330, 438, 9, 10, 0, '#f4f0ea');
    // two soldiers in red trousers
    smallFigure(c, 1780, 404, 66, '#d8503c', '#3c4a8a', { skirt: false, cap: '#d8503c' });
    smallFigure(c, 1806, 406, 68, '#d8503c', '#3c4a8a', { skirt: false, cap: '#d8503c' });
    // woman seated with an orange parasol
    ell(c, 1650, 454, 30, 12, 0, '#4c3a72');
    fillP(c, [[1640, 450], [1660, 450], [1658, 420], [1642, 420]], '#4c3a72');
    ell(c, 1650, 412, 7, 8, 0, '#c89070');
    fillP(c, G.ellipse(1658, 402, 30, 16, -0.3, 16, Math.PI, TAU), '#e88a3a');
    // strolling couple
    smallFigure(c, 1900, 446, 92, '#2c2a5a', '#2c2a5a', { bustle: true, parasol: '#3a2a52', hat: '#2a2a4a' });
    smallFigure(c, 1936, 448, 100, '#2a2844', '#262444', { skirt: false, hat: '#1c1a30' });
    // horn player
    smallFigure(c, 2290, 408, 70, '#2c2a48', '#2c2a48', { skirt: false, hat: '#2a2440' });
    strokeP(c, [[2282, 344], [2262, 340]], '#e8c050', 3);
    // mother with parasol and child, far right
    smallFigure(c, 2420, 482, 112, '#5a2a52', '#5a2a52', { bustle: true, parasol: '#f0c8a0', hat: '#3a2a3a' });
    smallFigure(c, 2450, 484, 58, '#f6f0e6', '#f6f0e6', { hat: '#e8c070' });
    // orange dog bounding across the grass
    ell(c, 2060, 512, 22, 9, -0.1, '#d8783a');
    ell(c, 2084, 504, 8, 7, 0, '#d8783a');
    fillP(c, G.tube([[2040, 510], [2022, 500]], 4), '#d8783a');
    for (const [a, b] of [[2046, 2036], [2054, 2060], [2070, 2080], [2076, 2092]]) strokeP(c, [[a, 516], [b, 526]], '#c06a34', 3);
    // the seated group in the shade (boatman reclining, woman with fan, top hat)
    const gy = 664;
    ell(c, 660, gy + 4, 170, 18, 0, 'rgba(40,80,60,0.6)');
    fillP(c, tubeP([[560, gy - 6], [640, gy - 4]], 16, 14), '#2e2c52'); // boatman legs
    fillP(c, tubeP([[640, gy - 8], [690, gy - 26]], 30, 24), '#f2ebdf'); // sleeveless shirt
    ell(c, 698, gy - 44, 10, 11, 0, '#c4805e');
    ell(c, 700, gy - 54, 12, 5, 0, '#e8c46a'); // cap
    strokeP(c, [[688, gy - 40], [676, gy - 30]], '#e8e0d0', 3); // pipe
    fillP(c, tubeP([[690, gy - 30], [684, gy - 6]], 10, 8), '#c4805e'); // arm propped
    fillP(c, [[730, gy], [800, gy], [786, gy - 40], [770, gy - 56], [752, gy - 56], [744, gy - 30]], '#3a2c62'); // seated woman
    fillP(c, [[752, gy - 56], [774, gy - 56], [772, gy - 86], [756, gy - 86]], '#3a2c62');
    ell(c, 764, gy - 96, 9, 10, 0, '#c89070');
    fillP(c, [[750, gy - 104], [778, gy - 104], [770, gy - 112], [756, gy - 112]], '#2a2440');
    fillP(c, [[748, gy - 74], [728, gy - 90], [736, gy - 64]], '#f08a5a'); // fan
    fillP(c, [[820, gy], [866, gy], [860, gy - 30], [870, gy - 60], [850, gy - 92], [828, gy - 90], [824, gy - 50]], '#22203e'); // top-hat man seated
    ell(c, 842, gy - 102, 9, 10, 0, '#b27a5e');
    fillP(c, [[830, gy - 108], [854, gy - 108], [852, gy - 140], [832, gy - 140]], '#1a1830');
    strokeP(c, [[870, gy - 40], [920, gy - 4]], '#3a2a2a', 3);
    // mother with a parasol and the girl in white (standing in the sun)
    smallFigure(c, 960, 590, 168, '#41306a', '#41306a', { bustle: true, parasol: '#e9884a', hat: '#2c2442' });
    const gx = 1006, gyy = 594;
    fillP(c, [[gx - 20, gyy], [gx + 22, gyy], [gx + 12, gyy - 50], [gx - 10, gyy - 50]], '#f8f2e6');
    fillP(c, [[gx + 4, gyy], [gx + 22, gyy], [gx + 12, gyy - 50]], '#dcd2ea');
    fillP(c, [[gx - 8, gyy - 48], [gx + 10, gyy - 48], [gx + 8, gyy - 74], [gx - 8, gyy - 74]], '#f6f0e4');
    ell(c, gx, gyy - 82, 8, 9, 0, '#d09878');
    ell(c, gx, gyy - 90, 14, 4, 0, '#ecc878');
    ell(c, gx, gyy - 52, 11, 3, 0, '#e8743a'); // sash
    ell(c, gx + 6, gyy + 2, 30, 4, 0, 'rgba(70,110,70,0.6)');
  }

  function groundY(x) { return 716 + 16 * Math.sin(x * 0.0021 + 1) + 8 * Math.sin(x * 0.0068); }
  const LADY_X = 1560 + Math.round(DSTOP), LADY_Y = 836;
  const GENT_X = LADY_X + 182, GENT_Y = 828;
  const DOG_X = LADY_X - 262, DOG_Y = 846;
  const MONKEY_X = LADY_X - 152, MONKEY_Y = 838;
  function paintNear(c, w, h) {
    const edge = [];
    for (let x = -10; x <= w + 10; x += 10) edge.push([x, groundY(x)]);
    const ground = edge.concat([[w + 10, h], [-10, h]]);
    c.fillStyle = lin(c, 0, 690, 0, h, [[0, '#4b7a4c'], [0.3, '#3d6c4a'], [1, '#2f5a46']]);
    fillP(c, ground, c.fillStyle);
    c.save(); C.path(c, ground, true); c.clip();
    // the lit edge where the shade begins (Seurat's contrast halo)
    strokeP(c, edge, 'rgba(120,150,80,0.9)', 10);
    const r = PEL.rng(33);
    for (let i = 0; i < 120; i++) {
      const x = r() * w, y = 730 + r() * 350;
      fillP(c, blob(x, y, 30 + r() * 80, 6 + r() * 12, i * 0.9, 0.35), r() > 0.5 ? 'rgba(80,120,90,0.5)' : 'rgba(40,80,70,0.5)');
    }
    // dapples of sunlight through the leaves
    [[520, 980, 120], [1240, 1010, 90], [1900, 940, 70], [2620, 990, 130], [80, 900, 60], [2950, 920, 80]].forEach(([x, y, rx], i) => {
      fillP(c, blob(x, y, rx, rx * 0.16, i * 3.3, 0.3), '#8dad52');
      fillP(c, blob(x - rx * 0.2, y - 2, rx * 0.5, rx * 0.07, i * 1.3, 0.3), '#b4c461');
    });
    c.lineCap = 'round';
    balaye(c, 0, 700, w, 380, 26000, 4, ['rgba(110,150,90,0.35)', 'rgba(30,70,70,0.35)', 'rgba(70,110,60,0.35)', 'rgba(60,60,110,0.25)'], 16, 3.5);
    // shadow pools under the figures
    ell(c, LADY_X + 30, LADY_Y + 4, 140, 12, 0, 'rgba(30,50,60,0.7)');
    ell(c, GENT_X + 10, GENT_Y + 4, 80, 9, 0, 'rgba(30,50,60,0.7)');
    c.restore();
    // near tree trunks
    paintTree(c, 240, 900, 64, -60, 901, 18);
    paintTree(c, 2905, 910, 70, -60, 902, -14);
    paintCanopy(c, 260, 300, 150, 501);
    paintCanopy(c, 2905, 320, 160, 502);
    // the lady and the gentleman — a light halo only where they meet the sunlit lawn
    c.save();
    C.path(c, edge.map(([x, y]) => [x, y - 8]).concat([[w + 10, -10], [-10, -10]]), true);
    c.clip();
    haloFigures(c);
    c.restore();
    c.save(); c.translate(GENT_X, GENT_Y); paintGentBody(c); c.restore();
    c.save(); c.translate(LADY_X, LADY_Y); paintLadyBody(c); c.restore();
  }

  // ------------------------------------------------------------- border ----
  function makeBorder(far, mid, near) {
    // composite the source at the gag moment to learn the colours next to the edge
    const comp = C.make(W, H), cx = comp.getContext('2d');
    cx.fillStyle = PRIMER; cx.fillRect(0, 0, W, H);
    const d0 = DSTOP;
    cx.drawImage(far, -Math.round(d0 * FF), 0);
    cx.drawImage(mid, -Math.round(d0 * FM), 0);
    cx.drawImage(near, -Math.round(d0 * FN), 0);
    const sd = cx.getImageData(0, 0, W, H).data;
    const bw = 26;
    const src = C.make(W, H), sx = src.getContext('2d');
    const sdat = sx.createImageData(W, H), dd = sdat.data;
    // average colour of a strip just inside the border, as a function of position
    const avg = (x0, y0, x1, y1) => {
      let r = 0, g = 0, b = 0, n = 0;
      for (let y = y0; y < y1; y += 3) for (let x = x0; x < x1; x += 3) {
        const o = (y * W + x) * 4; r += sd[o]; g += sd[o + 1]; b += sd[o + 2]; n++;
      }
      return [r / n, g / n, b / n];
    };
    const comple = ([r, g, b]) => {
      const [h, s, l] = rgb2hsl(r, g, b);
      const [cr, cg, cb] = hsl2rgb(h + 180, Math.min(0.7, s + 0.3), M.clamp(0.6 - l * 0.35, 0.3, 0.5));
      return [cr * 0.45 + 38 * 0.55, cg * 0.45 + 40 * 0.55, cb * 0.45 + 118 * 0.55];
    };
    const put = (x, y, c) => { const o = (y * W + x) * 4; dd[o] = c[0]; dd[o + 1] = c[1]; dd[o + 2] = c[2]; dd[o + 3] = 255; };
    for (let y = 0; y < H; y += 2) {
      const cl = comple(avg(bw, Math.max(bw, y - 20), bw + 60, Math.min(H - bw, y + 20)));
      const cr = comple(avg(W - bw - 60, Math.max(bw, y - 20), W - bw, Math.min(H - bw, y + 20)));
      for (let yy = y; yy < y + 2; yy++) for (let x = 0; x < bw; x++) { put(x, yy, cl); put(W - 1 - x, yy, cr); }
    }
    for (let x = bw; x < W - bw; x += 2) {
      const ct = comple(avg(Math.max(bw, x - 30), bw, Math.min(W - bw, x + 30), bw + 50));
      const cb = comple(avg(Math.max(bw, x - 30), H - bw - 50, Math.min(W - bw, x + 30), H - bw));
      for (let xx = x; xx < x + 2; xx++) for (let y = 0; y < bw; y++) { put(xx, y, ct); put(xx, H - 1 - y, cb); }
    }
    sx.putImageData(sdat, 0, 0);
    // a band of deep blue at the very outside, as Seurat's painted frame
    sx.fillStyle = 'rgba(40,40,110,0.55)';
    sx.fillRect(0, 0, W, 7); sx.fillRect(0, H - 7, W, 7); sx.fillRect(0, 0, 7, H); sx.fillRect(W - 7, 0, 7, H);
    return dotLayer(src, 4242, null);
  }

  // ===================================================== THE PELICAN =======
  const BACK_ROLES = new Set(['thighFar', 'legFar', 'footFar']);
  const BIKE_ROLES = new Set(['crankFar', 'pedalFar', 'frame', 'bar', 'saddle', 'crank', 'pedal', 'hub', 'bell', 'wood']);
  const SKIP_ROLES = new Set(['tire', 'rim', 'spoke', 'disc', 'discLine']);
  const PAL = {
    body: '#f4ede0', bodyShade: '#c6bcdc', tail: '#e2d8cc', wing: '#ebe2d4', wingtip: '#38366a', featherLine: '#b4a8d0',
    neck: '#f6f0e4', head: '#f7f1e6', crest: '#efe0c4',
    beak: '#f2a03c', beakLine: '#c0582a', beakTip: '#e2542c', pouch: '#e8903e', pouchLine: '#a8482a',
    thigh: '#e9e0d2', thighFar: '#b4a8cc', leg: '#ef8a38', legFar: '#b45e3a', foot: '#ef8a38', footFar: '#b45e3a',
    eyeWhite: '#fff8e6', pupil: '#1c1a3c', glint: '#ffffff', lid: '#efe6d8', eyeLine: '#1c1a3c',
    fish: '#8eb4d8',
    frame: '#2e2a58', bar: '#3a3660', saddle: '#6a3a2c', crank: '#3a3858', crankFar: '#2a2848', pedal: '#3a3858', pedalFar: '#2a2848', hub: '#8a8aa8', bell: '#e0b448',
  };
  function drawPart(c, p, col) {
    c.globalAlpha = p.alpha != null ? p.alpha : 1;
    if (p.fill) { C.path(c, p.pts, true); c.fillStyle = col; c.fill(); }
    else if (p.line) { C.path(c, p.pts, !!p.closed); c.strokeStyle = col; c.lineWidth = p.w; c.stroke(); }
    c.globalAlpha = 1;
  }
  let S = null; // sprites, built in init
  function birdSources(o) {
    const { parts, info } = PEL.pelican.parts(o);
    const cb = S.pBack.begin(), ck = S.pBike.begin(), cm = S.pMain.begin();
    for (const p of parts) {
      if (SKIP_ROLES.has(p.role)) continue;
      const col = PAL[p.role] || '#f0f';
      if (BACK_ROLES.has(p.role)) drawPart(cb, p, col);
      else if (BIKE_ROLES.has(p.role)) {
        drawPart(ck, p, col);
        if (p.line && (p.role === 'frame' || p.role === 'bar')) {
          // sunlit top edge of the enamel tube
          ck.save(); ck.translate(-1.5, -2.6);
          C.path(ck, p.pts, false); ck.strokeStyle = '#9a5e48'; ck.lineWidth = p.w * 0.34; ck.stroke();
          ck.restore();
        }
      } else if (p.role === 'pouch') {
        // a translucent pouch: the silver-blue fish shows through it
        cm.globalAlpha = 0.6; C.path(cm, p.pts, true); cm.fillStyle = col; cm.fill(); cm.globalAlpha = 1;
      } else if (p.role === 'fish' && p.pts.length === 4) {
        // the tail sticking out of the beak, a little larger so it reads
        const r0 = p.pts[0];
        fillP(cm, p.pts.map(([x, y]) => [r0[0] + (x - r0[0]) * 1.45, r0[1] + (y - r0[1]) * 1.45]), '#7aa6d0');
      } else if (p.role === 'beakLine' || p.role === 'pouchLine') {
        C.path(cm, p.pts, false); cm.strokeStyle = col; cm.lineWidth = p.w * 2.2; cm.stroke();
      } else {
        drawPart(cm, p, col);
        if (p.role === 'fish' && p.pts.length > 8) {
          const b = G.bounds(p.pts);
          ell(cm, b.x0 + b.w * 0.55, b.y0 + b.h * 0.38, b.w * 0.32, b.h * 0.16, 0, '#d6e6f2');
        }
      }
    }
    // sunlight from the upper left, lilac / blue shadow to the lower right
    cm.globalCompositeOperation = 'source-atop';
    cm.fillStyle = lin(cm, -60, -560, 260, -170, [[0, 'rgba(255,214,140,0.32)'], [0.45, 'rgba(255,236,200,0)'], [1, 'rgba(110,100,210,0.42)']]);
    cm.fillRect(S.pMain.x0, S.pMain.y0, S.pMain.w, S.pMain.h);
    cm.globalCompositeOperation = 'source-over';
    cb.globalCompositeOperation = 'source-atop';
    cb.fillStyle = 'rgba(90,80,170,0.35)';
    cb.fillRect(S.pBack.x0, S.pBack.y0, S.pBack.w, S.pBack.h);
    cb.globalCompositeOperation = 'source-over';
    return { parts, info };
  }
  function eyeSource(parts, ex, ey) {
    const sp = S.eye;
    sp.x0 = Math.round(ex) - 18; sp.y0 = Math.round(ey) - 18;
    const c = sp.begin();
    for (const p of parts) {
      if (p.role === 'head' || p.role === 'eyeWhite' || p.role === 'pupil' || p.role === 'glint' || p.role === 'lid' || p.role === 'eyeLine' || p.role === 'crest') drawPart(c, p, PAL[p.role]);
    }
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = lin(c, sp.x0, sp.y0, sp.x0 + 36, sp.y0 + 36, [[0, 'rgba(255,214,140,0.25)'], [1, 'rgba(120,110,210,0.3)']]);
    c.fillRect(sp.x0, sp.y0, 36, 36);
    c.globalCompositeOperation = 'source-over';
  }
  // procedural wheel: rubber tyre, steel rim and wire spokes, all dots that turn with the wheel
  function wheelDots(B, m, hub, R, tw, ang, ns, seed) {
    const a = m[0], b = m[1], c = m[2], dd = m[3], e = m[4], f = m[5];
    const P2 = (x, y) => [a * x + c * y + e, b * x + dd * y + f];
    const [hx, hy] = hub;
    const steel = slotBase(176, 182, 206), rubber = slotBase(52, 42, 70), rubberL = slotBase(104, 64, 70), rimS = slotBase(150, 156, 184);
    // spokes
    for (let s = 0; s < ns; s++) {
      const an = ang + (s / ns) * TAU, ca = Math.cos(an), sa = Math.sin(an);
      let k = 0;
      for (let rr = 9; rr < R - tw - 2; rr += 3.6, k++) {
        const pi = slotCache[steel + ((s * 7 + k * 5) & 15)];
        const [X, Y] = P2(hx + ca * rr, hy + sa * rr);
        stamp(B, X, Y, 1.15, 0.9, ca, sa, PR[pi], PG[pi], PB[pi]);
      }
    }
    // rim
    const nr = Math.round((TAU * R) / 3.2);
    for (let j = 0; j < nr; j++) {
      const an = ang + (j / nr) * TAU, rr = R - tw - 1.5;
      const pi = slotCache[rimS + ((j * 3) & 15)];
      const [X, Y] = P2(hx + Math.cos(an) * rr, hy + Math.sin(an) * rr);
      stamp(B, X, Y, 1.5, 0.85, -Math.sin(an), Math.cos(an), PR[pi], PG[pi], PB[pi]);
    }
    // tyre: two rows of dabs, lit on the upper left
    const nt = Math.round((TAU * R) / 3.3);
    for (let row = 0; row < 2; row++) {
      const rr = R - tw * (row ? 0.72 : 0.3);
      for (let j = 0; j < nt; j++) {
        const an = ang + ((j + row * 0.5) / nt) * TAU, ca = Math.cos(an), sa = Math.sin(an);
        const lit = Math.max(0, -(ca * 0.7 + sa * 0.7)); // world-space light from up-left (approx, wheel not rotated by m)
        const base = lit > 0.45 ? rubberL : rubber;
        const pi = slotCache[base + ((j * 11 + row * 3) & 15)];
        const [X, Y] = P2(hx + ca * rr, hy + sa * rr);
        stamp(B, X, Y, tw > 8 ? 2.5 : 2.1, 0.8, -sa, ca, PR[pi], PG[pi], PB[pi]);
      }
    }
  }
  // the scatter: braking hard, the bird's dots fly on by inertia, then drift back
  const SC = { t: 0, th: 0 };
  function scatterDisp(L, i, x, y, arg) {
    const t = SC.t;
    if (t < 2.98 || t >= 6.02) { DSP[0] = 0; DSP[1] = 0; return; }
    const h1 = L[i + 7], h2 = L[i + 8], h3 = L[i + 9], h4 = L[i + 10];
    const tau = t - 2.98;
    const out = 1 - Math.exp(-tau * 2.6);
    const hi = M.clamp((-y - 120) / 400, 0, 1); // upper dots fly further (header over the bars)
    const fx = 60 + 300 * h1 * (0.55 + 0.6 * hi) + (arg || 0);
    const fy = -40 - 120 * h2 * hi + 70 * (h3 - 0.5) - 30 * h1;
    let dx = fx * out + 10 * Math.sin(tau * 2.3 + h3 * TAU) * out;
    let dy = fy * out + 9 * Math.cos(tau * 1.9 + h4 * TAU) * out + 16 * Math.max(0, tau - 0.6) * (0.4 + h2);
    const r0 = 4.2 + 0.78 * h4;
    const back = E.inOutCubic(M.clamp((t - r0) / 1.0));
    DSP[0] = dx * (1 - back);
    DSP[1] = dy * (1 - back);
  }
  const LOOSE = { amp: 0 };
  const MK = 1.25; // the monkey is painted a little larger than life so it reads
  function looseDisp(L, i) {
    const a = LOOSE.amp;
    DSP[0] = (L[i + 7] - 0.5) * 2 * a + (L[i + 9] - 0.5) * a * 0.6;
    DSP[1] = (L[i + 8] - 0.5) * 2 * a;
  }

  // ======================================================== the gag ========
  function pelicanPose(t) {
    const o = { bike: 'penny', fish: 'fresh', x: 0, y: 0, s: 1 };
    o.crank = PEL.crankAt(SCENE.start + P(t));
    o.eye = 'open';
    o.look = [0.2, 0];
    if (t > 1.6 && t < 2.4) o.look = [0.6, 0.4];
    if (t >= 2.4 && t < 3.0) { o.eye = 'wide'; o.look = [1, 0.9]; }
    if (t >= 5.6 && t < 6.7) { o.eye = 'half'; o.look = [0.3, 0.2]; }
    if (t >= 6.7 && t < 6.85) o.blink = 1;
    if (t >= 6.85 && t < 8.6) o.look = [0.7, 0.2];
    o.lean = 0.12 * M.smooth(2.88, 3.0, t) * (1 - M.smooth(4.4, 5.6, t));
    o.bell = t > 7.2 && t < 7.9 ? 1 - (t - 7.2) / 0.7 : 0;
    o.wing = 0.14 * M.pulse(t, 7.18, 0.14);
    o.headTilt = 0.07 * Math.sin((t - 5.8) * 26) * M.pulse(t, 6.05, 0.3);
    o.beakOpen = 0.12 * M.pulse(t, 2.92, 0.1);
    return o;
  }
  function bikePitch(t) {
    if (t < 2.95) return 0;
    if (t < 3.12) return 0.11 * E.outQuad((t - 2.95) / 0.17);
    return 0.11 * (1 - E.outBounce(M.clamp((t - 3.12) / 0.6)));
  }
  const PIV = [92, 0]; // front-wheel contact: the pivot of the pitch
  function rigMat(th) {
    // screen = A + R(th) * (p - PIV) + PIV, A = (820, 840)
    const c = Math.cos(th), s = Math.sin(th);
    const ex = 820 + PIV[0] - (c * PIV[0] - s * PIV[1]);
    const ey = 840 + PIV[1] - (s * PIV[0] + c * PIV[1]);
    return [c, s, -s, c, ex, ey];
  }
  const apply = (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];

  function ladyState(t, ox, oy) {
    const s = {};
    // near arm: holding the leash → startled → cradling the monkey
    const hold = [-96, -332], startle = [-84, -372], cradle = [-74, -352];
    let nh = hold;
    if (t >= 2.4) nh = M.mix2(hold, startle, E.outCubic(M.inv(2.4, 2.7, t)));
    if (t >= 3.55) nh = M.mix2(startle, cradle, E.inOutCubic(M.inv(3.55, 3.85, t)));
    s.nhx = nh[0]; s.nhy = nh[1];
    // far arm + parasol
    const jolt = E.outCubic(M.inv(3.8, 4.1, t));
    s.prot = 0.14 - 0.12 * jolt + (t > 3.8 ? 0.32 * Math.sin((t - 3.8) * 11) * Math.exp(-(t - 3.8) * 3.2) : 0);
    const hand = M.mix2([-26, -396], [4, -412], jolt);
    s.phx = hand[0]; s.phy = hand[1];
    const L = 230;
    s.pcx = hand[0] + Math.sin(s.prot) * L; s.pcy = hand[1] - Math.cos(s.prot) * L;
    s.fan = M.smooth(4.1, 4.35, t) * (1 - M.smooth(6.0, 6.3, t));
    s.fanA = s.fan > 0 ? 0.4 * Math.sin((t - 4.1) * 30) : 0;
    const fanHand = [-56, -452];
    const fh = M.mix2([-26, -396], fanHand, s.fan);
    s.fhx = s.fan > 0.01 ? fh[0] : hand[0];
    s.fhy = s.fan > 0.01 ? fh[1] : hand[1];
    return s;
  }

  // ------------------------------------------------------------ monkey -----
  function monkeyState(t, nearOff, info, m, lady) {
    // returns { pose, x, y, rot, flip, loose, front }
    const groundX = MONKEY_X - nearOff, groundY = MONKEY_Y;
    if (t < 2.4) {
      let pose = MPOSE.sit;
      if (t > 1.2) pose = lerpPose(MPOSE.sit, MPOSE.alert, E.outBack(M.inv(1.2, 1.4, t)));
      if (t > 2.0) pose = lerpPose(MPOSE.alert, MPOSE.crouch, E.inOutCubic(M.inv(2.0, 2.35, t)));
      // a small hop of surprise when it spots the fish
      const hop = -14 * Math.sin(Math.PI * M.inv(1.2, 1.45, t));
      return { pose, x: groundX, y: groundY + hop, rot: 0, loose: 0, front: false };
    }
    const tail = apply(m, info.fishTailPt);
    const hang = [tail[0] + 44 * MK, tail[1] + 76 * MK];
    if (t < 2.86) {
      const u = M.inv(2.4, 2.86, t);
      const sx = MONKEY_X - Math.round(D(2.4)), sy = groundY;
      const x = M.lerp(sx, hang[0], u), y = M.lerp(sy, hang[1], u) - 190 * 4 * u * (1 - u);
      const pose = lerpPose(MPOSE.leap, MPOSE.hang, M.smooth(0.7, 1, u));
      return { pose, x, y, rot: -0.35 * (1 - u), loose: 0, front: true };
    }
    if (t < 3.0) {
      const sw = Math.sin((t - 2.86) * 20) * 0.12;
      return { pose: MPOSE.hang, x: hang[0], y: hang[1], rot: sw, loose: 0, front: true };
    }
    const dst = [lady[0] - 84, lady[1] - 352];
    if (t < 3.82) {
      const u = M.inv(3.0, 3.82, t);
      const k = E.inOutSine(u);
      const x = M.lerp(hang[0], dst[0], k), y = M.lerp(hang[1], dst[1], k) - 170 * Math.sin(Math.PI * u);
      const pose = lerpPose(MPOSE.fly, MPOSE.cradle, M.smooth(0.75, 1, u));
      return { pose, x, y, rot: -TAU * E.inOutSine(u), loose: 8 * Math.sin(Math.PI * u), front: true };
    }
    let pose = MPOSE.cradle;
    if (t > 6.2) pose = lerpPose(MPOSE.cradle, MPOSE.reach, E.inOutCubic(M.inv(6.2, 6.6, t)) * (1 - E.inOutCubic(M.inv(8.0, 8.5, t))));
    return { pose, x: dst[0], y: dst[1] + 2 * Math.sin(t * 3), rot: 0, loose: 0, front: false };
  }

  // Seurat's butterflies: a few dabs that flutter over the lawn
  const BUTTERFLIES = [
    { x: 720, y: 470, col: [236, 132, 52], ph: 0 },
    { x: 1560, y: 520, col: [248, 240, 220], ph: 2.1 },
    { x: 2290, y: 560, col: [240, 176, 60], ph: 4.4 },
  ];
  function butterflies(B, t, dm) {
    for (const b of BUTTERFLIES) {
      const x = b.x - dm + 46 * Math.sin(0.8 * t + b.ph) + 14 * Math.sin(2.3 * t + b.ph * 2);
      const y = b.y + 22 * Math.sin(1.3 * t + b.ph) + 7 * Math.sin(3.7 * t);
      const flap = 0.35 + 0.65 * Math.abs(Math.sin(t * 15 + b.ph));
      const base = slotBase(b.col[0], b.col[1], b.col[2]);
      let k = 0;
      for (const side of [-1, 1])
        for (const [dx, dy] of [[4, -3], [7, -1], [5, 2], [3, 4]]) {
          const pi = slotCache[base + ((k++ * 7) & 15)];
          stamp(B, x + side * dx * flap, y + dy, 1.9, 0.85, 1, 0, PR[pi], PG[pi], PB[pi]);
        }
      stamp(B, x, y, 1.5, 0.6, 0, 1, 40, 30, 50);
    }
  }

  // ======================================================== the scene ======
  let FAR = null, MID = null, NEAR = null, BORDER = null;
  const SCENE = {
    id: 'seurat',
    year: 1884,
    place: '点彩派 · 大碗岛的星期天下午',
    placeEn: 'Pointillism · A Sunday on La Grande Jatte',
    fresh: 24,
    hudDark: false,
    transitionIn: 'wipe',
    cues: [
      { t: 1.2, sfx: 'pop', gain: 0.35 },
      { t: 2.4, sfx: 'boing' },
      { t: 3.0, sfx: 'sparkle' },
      { t: 3.0, sfx: 'whoosh', gain: 0.5 },
      { t: 3.82, sfx: 'pop', gain: 0.5 },
      { t: 4.2, sfx: 'sparkle' },
      { t: 4.8, sfx: 'swish', gain: 0.35 },
      { t: 7.2, sfx: 'bell' },
    ],
    init() {
      const t0 = performance.now();
      // static layers: paint the hidden source, then divide it into dots
      const far = C.make(FAR_W, FAR_H), mid = C.make(MID_W, MID_H), near = C.make(NEAR_W, H);
      paintFar(far.getContext('2d'), FAR_W, FAR_H);
      paintMid(mid.getContext('2d'), MID_W, MID_H);
      paintNear(near.getContext('2d'), NEAR_W, H);
      FAR = dotLayer(far, 101, [232, 223, 198]);
      MID = dotLayer(mid, 202, null);
      NEAR = dotLayer(near, 303, null);
      BORDER = makeBorder(far, mid, near);
      // re-dotted sprites
      S = {
        pBack: new Sprite(10, -350, 170, 250, 0.5, 11),
        pBike: new Sprite(-220, -360, 400, 380, 0.5, 12),
        pMain: new Sprite(-120, -590, 490, 500, 0.5, 13),
        eye: new Sprite(0, 0, 36, 36, 1, 14, FINE, (x, y) => (x - 18) * (x - 18) + (y - 18) * (y - 18) < 15 * 15),
        monkey: new Sprite(-150, -170, 310, 216, 0.5, 15),
        dog: new Sprite(-60, -64, 124, 70, 0.5, 16),
        ladyDyn: new Sprite(-200, -720, 400, 480, 0.5, 17),
        gentDyn: new Sprite(-70, -680, 140, 250, 0.5, 18),
        sailA: new Sprite(-46, -100, 96, 132, 0.5, 19),
        sailB: new Sprite(-46, -100, 96, 132, 0.5, 20),
        scull: new Sprite(-80, -40, 160, 56, 0.5, 21),
      };
      DYN = new Buf(W, H);
      DYNC = C.make(W, H);
      SCENE._init = performance.now() - t0;
    },
    render(ctx, t) {
      const dn = Math.round(D(t) * FN), dm = Math.round(D(t) * FM), df = Math.round(D(t) * FF);
      ctx.save();
      ctx.fillStyle = PRIMER;
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(FAR, df, 0, W, FAR_H, 0, 0, W, FAR_H);
      // boats on the Seine (far layer coordinates)
      {
        const sa = S.sailA, c1 = sa.begin();
        paintSail(c1, 1, 0.04 * Math.sin(t * 1.3));
        sa.dots(DYN, mat(760 + 7 * t - df, 288 + 1.5 * Math.sin(t * 1.7)));
        const sb = S.sailB, c2 = sb.begin();
        paintSail(c2, 0.62, 0.05 * Math.sin(t * 1.1 + 1));
        sb.dots(DYN, mat(1480 + 4 * t - df, 236 + Math.sin(t * 1.4 + 2)));
        const sc = S.scull, c3 = sc.begin();
        paintSculler(c3, t * 5.2);
        sc.dots(DYN, mat(2030 - 30 * t - df, 318, 1, 0, true));
        flush(ctx, DYN, DYNC);
      }
      ctx.drawImage(MID, dm, 0, W, MID_H, 0, 0, W, MID_H);
      butterflies(DYN, t, dm);
      flush(ctx, DYN, DYNC);
      ctx.drawImage(NEAR, dn, 0, W, H, 0, 0, W, H);

      // ---- pelican geometry for this frame ----
      const o = pelicanPose(t);
      const th = bikePitch(t);
      const m = rigMat(th);
      const { parts, info } = birdSources(o);
      const ft = info.fishTail || [[330, -440]];
      info.fishTailPt = ft.reduce((a, p) => [a[0] + p[0] / ft.length, a[1] + p[1] / ft.length], [0, 0]);

      // ---- the gentleman tips his hat ----
      const tip = E.inOutCubic(M.inv(4.6, 4.95, t)) * (1 - E.inOutCubic(M.inv(5.5, 5.9, t)));
      const gx = GENT_X - dn, gy = GENT_Y;
      { const c = S.gentDyn.begin(); paintGentDyn(c, tip); S.gentDyn.dots(DYN, mat(gx, gy)); }
      // ---- the lady: arms, parasol, fan ----
      const lx = LADY_X - dn, ly = LADY_Y;
      const ls = ladyState(t, lx, ly);
      { const c = S.ladyDyn.begin(); paintLadyDyn(c, ls); S.ladyDyn.dots(DYN, mat(lx, ly)); }
      // ---- monkey state + the leash ----
      const ms = monkeyState(t, dn, info, m, [lx, ly]);
      {
        const hand = [lx + ls.nhx, ly + ls.nhy];
        let end, sag;
        if (t < 2.4) { const cl = M.mix2(ms.pose.chest, ms.pose.head, 0.35); end = [ms.x + cl[0] * MK, ms.y + cl[1] * MK]; sag = 30; }
        else {
          const k = Math.min(1, (t - 2.4) / 0.5);
          const swing = Math.sin((t - 2.4) * 7) * Math.exp(-(t - 2.4) * 1.6) * 40;
          end = [hand[0] - 30 + swing, hand[1] + 150 * k + 60];
          sag = 10;
        }
        const ctrl = [(hand[0] + end[0]) / 2, Math.max(hand[1], end[1]) + sag];
        const line = G.quad(hand, ctrl, end, 40);
        const lead = slotBase(80, 52, 60);
        let k = 0;
        for (const p of G.resample(line, 3.0)) {
          const pi = slotCache[lead + ((k++ * 5) & 15)];
          stamp(DYN, p[0], p[1], 1.35, 0.9, 1, 0, PR[pi], PG[pi], PB[pi]);
        }
      }
      // ---- the pug: sniffing the monkey, then watching it fly ----
      {
        const c = S.dog.begin();
        const look = M.smooth(2.4, 2.6, t) * (1 - M.smooth(4.4, 5.0, t));
        const sniff = (1 - look) * (0.5 + 0.5 * Math.sin(t * 9));
        paintDog(c, sniff, look);
        S.dog.dots(DYN, mat(DOG_X - dn, DOG_Y));
      }
      const drawMonkey = () => {
        const c = S.monkey.begin();
        c.scale(MK, MK);
        paintMonkey(c, ms.pose);
        LOOSE.amp = ms.loose;
        S.monkey.dots(DYN, mat(ms.x, ms.y, 1, ms.rot), ms.loose > 0.3 ? looseDisp : null);
      };
      if (!ms.front) drawMonkey();
      // ---- the pelican and its penny-farthing ----
      SC.t = t;
      S.pBack.dots(DYN, m, scatterDisp, 0);
      const bg = info.bike;
      wheelDots(DYN, m, bg.rearHub, bg.Rr, 7, info.wheel * (bg.Rf / bg.Rr), 14, 1);
      wheelDots(DYN, m, bg.frontHub, bg.Rf, 9, info.wheel, 30, 2);
      S.pBike.dots(DYN, m);
      S.pMain.dots(DYN, m, scatterDisp, 0);
      eyeSource(parts, info.eye[0], info.eye[1]);
      S.eye.dots(DYN, m, scatterDisp, 0);
      if (ms.front) drawMonkey();
      flush(ctx, DYN, DYNC);
      ctx.drawImage(BORDER, 0, 0);
      ctx.restore();
    },
  };
  PEL.scene(SCENE);
})();
