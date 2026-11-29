// ============================================================================
// 鹈鹕骑车六千年 — core engine
// Everything is a pure function of time t. No per-frame state may accumulate,
// so any frame can be rendered in any order (needed for previews + transitions).
// ============================================================================
(function () {
  const PEL = (window.PEL = {});
  PEL.W = 1920;
  PEL.H = 1080;
  PEL.BPM = 100;
  PEL.BEAT = 60 / PEL.BPM; // 0.6 s
  PEL.BAR = PEL.BEAT * 4; // 2.4 s
  PEL.FPS = 30;

  // Where the pelican must be at every scene boundary (local t in [-0.6,0.6] and
  // [dur-0.6, dur+0.6]). Local rig coords: ground y = 0, up is negative.
  PEL.ANCHOR = { x: 820, y: 840, s: 1 };
  // One pedal revolution every 2 beats, so feet hit the bottom on the beat.
  PEL.PEDAL_PERIOD = PEL.BEAT * 2;
  PEL.crankAt = (tAbs) => (tAbs / PEL.PEDAL_PERIOD) * Math.PI * 2;

  // ---------------------------------------------------------------- math ----
  const M = (PEL.M = {});
  M.clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  M.lerp = (a, b, t) => a + (b - a) * t;
  M.inv = (a, b, x) => M.clamp((x - a) / (b - a));
  M.smooth = (a, b, x) => {
    const t = M.inv(a, b, x);
    return t * t * (3 - 2 * t);
  };
  M.mix2 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  M.TAU = Math.PI * 2;
  // easing
  const E = (PEL.E = {});
  E.linear = (t) => t;
  E.inQuad = (t) => t * t;
  E.outQuad = (t) => 1 - (1 - t) * (1 - t);
  E.inOutQuad = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  E.inCubic = (t) => t * t * t;
  E.outCubic = (t) => 1 - Math.pow(1 - t, 3);
  E.inOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  E.inOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
  E.outBack = (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
  E.inBack = (t, s = 1.70158) => (s + 1) * t * t * t - s * t * t;
  E.outElastic = (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
  };
  E.outBounce = (t) => {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  };
  // tween helper: value at time t between keyframes [[t0,v0],[t1,v1],...]
  // each segment eased with ease fn (default inOutCubic). Values may be numbers or arrays.
  M.keys = (t, frames, ease = E.inOutCubic) => {
    if (t <= frames[0][0]) return frames[0][1];
    for (let i = 0; i < frames.length - 1; i++) {
      const [t0, v0, e0] = frames[i];
      const [t1, v1] = frames[i + 1];
      if (t <= t1) {
        const k = (e0 || ease)((t - t0) / (t1 - t0 || 1));
        if (Array.isArray(v0)) return v0.map((a, j) => a + (v1[j] - a) * k);
        return v0 + (v1 - v0) * k;
      }
    }
    return frames[frames.length - 1][1];
  };
  // a short impulse 0→1→0 around time c with half-width w
  M.pulse = (t, c, w) => {
    const d = Math.abs(t - c) / w;
    return d >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * d);
  };

  // ----------------------------------------------------------- random -------
  PEL.rng = function (seed) {
    let a = seed >>> 0 || 1;
    const r = function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.range = (a, b) => a + (b - a) * r();
    r.int = (a, b) => Math.floor(a + (b - a + 1) * r());
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    r.gauss = () => {
      let u = 0, v = 0;
      while (u === 0) u = r();
      while (v === 0) v = r();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    return r;
  };
  // stateless hash → [0,1)
  PEL.hash = function (x, y = 0, z = 0) {
    let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  };
  // 2D value noise + fbm (deterministic)
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  PEL.noise = function (x, y = 0, seed = 0) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const h = (i, j) => PEL.hash(xi + i, yi + j, seed);
    const u = fade(xf), v = fade(yf);
    const a = h(0, 0), b = h(1, 0), c = h(0, 1), d = h(1, 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  PEL.fbm = function (x, y = 0, oct = 4, seed = 0) {
    let s = 0, amp = 0.5, f = 1, n = 0;
    for (let i = 0; i < oct; i++) {
      s += amp * PEL.noise(x * f, y * f, seed + i * 17);
      n += amp;
      amp *= 0.5;
      f *= 2.03;
    }
    return s / n;
  };

  // ---------------------------------------------------------- geometry ------
  const G = (PEL.G = {});
  G.ellipse = (cx, cy, rx, ry, rot = 0, n = 40, a0 = 0, a1 = M.TAU) => {
    const pts = [], c = Math.cos(rot), s = Math.sin(rot);
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
      pts.push([cx + x * c - y * s, cy + x * s + y * c]);
    }
    return pts;
  };
  G.circle = (cx, cy, r, n = 40) => G.ellipse(cx, cy, r, r, 0, n);
  G.cubic = (p0, p1, p2, p3, n = 16) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([
        u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
      ]);
    }
    return pts;
  };
  G.quad = (p0, p1, p2, n = 12) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]);
    }
    return pts;
  };
  // Catmull-Rom through points (open or closed)
  G.spline = (ctrl, n = 8, closed = false) => {
    const pts = [], L = ctrl.length;
    const get = (i) => (closed ? ctrl[(i + L) % L] : ctrl[Math.max(0, Math.min(L - 1, i))]);
    const segs = closed ? L : L - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        pts.push([
          0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
        ]);
      }
    }
    if (!closed) pts.push(ctrl[L - 1].slice());
    else pts.push(pts[0].slice());
    return pts;
  };
  // tube polygon along a centerline with width function w(u) (u in 0..1)
  G.tube = (line, w) => {
    const L = [], R = [], n = line.length;
    for (let i = 0; i < n; i++) {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1];
      const d = Math.hypot(dx, dy) || 1;
      dx /= d; dy /= d;
      const ww = (typeof w === 'function' ? w(i / (n - 1)) : w) / 2;
      L.push([line[i][0] - dy * ww, line[i][1] + dx * ww]);
      R.push([line[i][0] + dy * ww, line[i][1] - dx * ww]);
    }
    return L.concat(R.reverse());
  };
  G.transform = (pts, tx, ty, s = 1, rot = 0, ox = 0, oy = 0) => {
    const c = Math.cos(rot), sn = Math.sin(rot);
    return pts.map(([x, y]) => {
      x -= ox; y -= oy;
      return [tx + (x * c - y * sn) * s, ty + (x * sn + y * c) * s];
    });
  };
  G.rotAround = (pts, cx, cy, rot) => G.transform(pts, cx, cy, 1, rot, cx, cy);
  G.bounds = (pts) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of pts) {
      if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y;
    }
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
  };
  // resample polyline at roughly equal spacing
  G.resample = (pts, step) => {
    const out = [pts[0].slice()];
    let carry = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let pos = step - carry;
      while (pos <= d) {
        const k = pos / d;
        out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
        pos += step;
      }
      carry = d - (pos - step);
    }
    return out;
  };
  G.length = (pts) => {
    let s = 0;
    for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return s;
  };
  // first fraction k (0..1) of a polyline (for "drawing on" strokes)
  G.partial = (pts, k) => {
    if (k >= 1) return pts;
    if (k <= 0) return [pts[0]];
    const total = G.length(pts) * k;
    const out = [pts[0]];
    let s = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (s + d >= total) {
        const r = (total - s) / d;
        out.push([a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r]);
        return out;
      }
      out.push(b);
      s += d;
    }
    return out;
  };
  // hand-drawn wobble: displace each point by smooth noise. `seed` lets lines "boil".
  G.wobble = (pts, amp, seed = 0, freq = 0.02) =>
    pts.map(([x, y], i) => [
      x + (PEL.noise(x * freq + 3.1, y * freq, seed) - 0.5) * 2 * amp,
      y + (PEL.noise(x * freq, y * freq + 7.7, seed + 99) - 0.5) * 2 * amp,
    ]);
  G.pointInPoly = (x, y, poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };

  // ------------------------------------------------------------ canvas ------
  const C = (PEL.C = {});
  C.make = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };
  C.path = (ctx, pts, closed = true) => {
    ctx.beginPath();
    if (!pts.length) return;
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (closed) ctx.closePath();
  };
  C.fill = (ctx, pts, color) => {
    C.path(ctx, pts, true);
    ctx.fillStyle = color;
    ctx.fill();
  };
  C.stroke = (ctx, pts, color, width = 2, closed = false, cap = 'round') => {
    C.path(ctx, pts, closed);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = cap;
    ctx.lineJoin = 'round';
    ctx.stroke();
  };
  // brush stroke with tapered ends and pressure noise (filled polygon)
  C.brush = (ctx, line, width, color, opts = {}) => {
    const { taper = 0.25, seed = 0, rough = 0.25 } = opts;
    if (line.length < 2) return;
    const poly = G.tube(line, (u) => {
      const t = Math.min(1, u / taper, (1 - u) / taper);
      const p = 0.75 + rough * (PEL.noise(u * 6, seed) - 0.5) * 2;
      return width * Math.max(0.05, Math.sqrt(Math.max(0, t))) * p;
    });
    C.fill(ctx, poly, color);
  };
  // paper / grain texture canvas
  C.grain = (w, h, base, amount = 18, seed = 1, scale = 1) => {
    const c = C.make(w, h), x = c.getContext('2d');
    x.fillStyle = base;
    x.fillRect(0, 0, w, h);
    const img = x.getImageData(0, 0, w, h), d = img.data;
    const r = PEL.rng(seed);
    for (let i = 0; i < d.length; i += 4) {
      const p = i / 4, px = p % w, py = (p / w) | 0;
      const n = (PEL.fbm(px * 0.01 * scale, py * 0.01 * scale, 3, seed) - 0.5) * amount * 2 + (r() - 0.5) * amount * 0.8;
      d[i] = M.clamp(d[i] + n, 0, 255);
      d[i + 1] = M.clamp(d[i + 1] + n, 0, 255);
      d[i + 2] = M.clamp(d[i + 2] + n * 0.9, 0, 255);
    }
    x.putImageData(img, 0, 0);
    return c;
  };
  // overlay film-like noise (cheap): pre-baked tiles reused with random offset
  let noiseTiles = null;
  C.noiseOverlay = (ctx, t, alpha = 0.08, comp = 'overlay') => {
    if (!noiseTiles) {
      noiseTiles = [];
      for (let k = 0; k < 6; k++) {
        const c = C.make(512, 512), x = c.getContext('2d');
        const img = x.createImageData(512, 512), d = img.data, r = PEL.rng(1000 + k);
        for (let i = 0; i < d.length; i += 4) {
          const v = (r() * 255) | 0;
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = 255;
        }
        x.putImageData(img, 0, 0);
        noiseTiles.push(c);
      }
    }
    const f = Math.floor(t * 24);
    const tile = noiseTiles[((f % noiseTiles.length) + noiseTiles.length) % noiseTiles.length];
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = comp;
    const ox = -Math.floor(PEL.hash(f, 1) * 512), oy = -Math.floor(PEL.hash(f, 2) * 512);
    for (let y = oy; y < PEL.H; y += 512) for (let x = ox; x < PEL.W; x += 512) ctx.drawImage(tile, x, y);
    ctx.restore();
  };
  C.vignette = (ctx, strength = 0.5, color = '0,0,0', inner = 0.45) => {
    const g = ctx.createRadialGradient(PEL.W / 2, PEL.H / 2, PEL.H * inner, PEL.W / 2, PEL.H / 2, PEL.H * 1.05);
    g.addColorStop(0, `rgba(${color},0)`);
    g.addColorStop(1, `rgba(${color},${strength})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, PEL.W, PEL.H);
  };

  // -------------------------------------------------------------- text ------
  const T = (PEL.T = {});
  T.FONTS = {
    serif: '"Noto Serif SC", serif',
    brush: '"Ma Shan Zheng", "Noto Serif SC", serif',
    cang: '"Long Cang", "Ma Shan Zheng", serif',
    fun: '"ZCOOL KuaiLe", "Noto Serif SC", sans-serif',
    bold: '"ZCOOL QingKe HuangYou", "Noto Serif SC", sans-serif',
    pixel: '"Press Start 2P", monospace',
    sans: '"WenQuanYi Zen Hei", sans-serif',
  };
  T.draw = (ctx, str, x, y, o = {}) => {
    const { size = 40, font = 'serif', weight = 400, color = '#fff', align = 'left', base = 'alphabetic', alpha = 1, stroke = null, strokeW = 0, shadow = null, spacing = 0 } = o;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = `${weight} ${size}px ${T.FONTS[font] || font}`;
    ctx.textAlign = align;
    ctx.textBaseline = base;
    if (spacing) ctx.letterSpacing = spacing + 'px';
    if (shadow) {
      ctx.shadowColor = shadow.color || 'rgba(0,0,0,.5)';
      ctx.shadowBlur = shadow.blur || 8;
      ctx.shadowOffsetX = shadow.x || 0;
      ctx.shadowOffsetY = shadow.y || 2;
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = strokeW;
      ctx.lineJoin = 'round';
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
    ctx.restore();
  };
  // vertical Chinese text column (top→bottom)
  T.vertical = (ctx, str, x, y, o = {}) => {
    const size = o.size || 40, gap = o.gap || size * 1.1;
    [...str].forEach((ch, i) => T.draw(ctx, ch, x, y + i * gap, { ...o, align: 'center', base: 'top' }));
  };
  // typewriter: number of characters visible at time t
  T.typed = (str, t, t0, cps = 14) => [...str].slice(0, Math.max(0, Math.floor((t - t0) * cps))).join('');

  // ------------------------------------------------------------ scenes ------
  PEL.scenes = [];
  // register a scene; start/dur computed from bars in main.js timeline
  PEL.scene = (def) => {
    PEL.scenes.push(def);
  };
})();
