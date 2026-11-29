// ============================================================================
// Scene: finale — 2026 · 下一单 (Next Order)
// The modern pelican gets a new order: Mars, 2126. Deadpan close-up, sigh,
// fishbowl helmet, rocket boosters, 3·2·1, lift-off through the gallery
// skylight and the clouds into space, towards a red Mars. End card.
// ============================================================================
(function () {
  const { M, E, G, C } = PEL;
  const W = 1920, H = 1080;

  // ------------------------------------------------------------ tokens ----
  const UIF = '"Inter", "WenQuanYi Zen Hei", sans-serif';
  const INK = '#1C1B19', INK2 = '#6B665E', INK3 = '#A39D93';
  const ACC = '#FFC300', ACC_D = '#E9B000', RED = '#E5484D', LINE = '#ECE8E1', SOFT = '#F5F3EF';
  const OUT = '#2A2621';

  // -------------------------------------------------------- UI helpers ----
  const rr = (ctx, x, y, w, h, r) => PEL.roundRect(ctx, x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
  function txt(ctx, s, x, y, size, color, o = {}) {
    const wt = o.weight || 400;
    ctx.font = `${wt} ${size}px ${o.font ? PEL.T.FONTS[o.font] || o.font : UIF}`;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.base || 'alphabetic';
    ctx.letterSpacing = (o.spacing || 0) + 'px';
    if (o.halo) {
      ctx.strokeStyle = o.halo;
      ctx.lineWidth = o.haloW || 4;
      ctx.lineJoin = 'round';
      ctx.strokeText(s, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
    if (wt >= 600 && !o.noFake && !o.font) {
      ctx.strokeStyle = color;
      ctx.lineWidth = size * (wt >= 800 ? 0.05 : 0.035);
      ctx.lineJoin = 'round';
      ctx.strokeText(s, x, y);
    }
    const w = ctx.measureText(s).width;
    ctx.letterSpacing = '0px';
    return w;
  }
  function tw(ctx, s, size, wt = 400, font = UIF, sp = 0) {
    ctx.font = `${wt} ${size}px ${font}`;
    ctx.letterSpacing = sp + 'px';
    const w = ctx.measureText(s).width;
    ctx.letterSpacing = '0px';
    return w;
  }
  const shadowCache = new Map();
  function shadowSprite(w, h, r, blur, alpha) {
    w = Math.round(w); h = Math.round(h);
    const key = w + ',' + h + ',' + r + ',' + blur + ',' + alpha;
    let c = shadowCache.get(key);
    if (!c) {
      const pad = Math.ceil(blur * 1.6) + 2;
      c = C.make(w + pad * 2, h + pad * 2);
      const x = c.getContext('2d');
      x.shadowColor = `rgba(46,36,14,${alpha})`;
      x.shadowBlur = blur;
      x.shadowOffsetX = 20000;
      x.fillStyle = '#000';
      rr(x, pad - 20000, pad, w, h, r);
      x.fill();
      c.pad = pad;
      shadowCache.set(key, c);
    }
    return c;
  }
  function elev(ctx, x, y, w, h, r, k = 1) {
    const a = shadowSprite(w, h, r, 34, 0.13 * k), b = shadowSprite(w, h, r, 7, 0.09 * k);
    ctx.drawImage(a, x - a.pad, y - a.pad + 12);
    ctx.drawImage(b, x - b.pad, y - b.pad + 2);
  }
  function card(ctx, x, y, w, h, r, fill = '#fff', k = 1) {
    elev(ctx, x, y, w, h, r, k);
    rr(ctx, x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function logo(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    rr(ctx, 0, 0, size, size, size * 0.28);
    ctx.fillStyle = ACC;
    ctx.fill();
    ctx.translate(size / 2, size / 2);
    const k = size / 60;
    ctx.scale(k, k);
    ctx.fillStyle = INK;
    C.path(ctx, G.spline([[-20, 0], [-6, -11], [10, -6], [16, 0], [10, 6], [-6, 9]], 5, true));
    ctx.fill();
    C.path(ctx, [[14, 0], [26, -11], [23, 0], [26, 11]]);
    ctx.fill();
    ctx.fillStyle = ACC;
    ctx.beginPath();
    ctx.arc(-11, -2, 2.4, 0, M.TAU);
    ctx.fill();
    ctx.restore();
  }

  // ------------------------------------------------- modern pelican -------
  // Same flat-vector look as the app scene (one crisp silhouette outline,
  // thin inner lines, UI elevation shadow) + hooks for rocket parts.
  const MPAL = Object.assign({}, PEL.pelican.PALETTE, {
    helmet: ACC, box: ACC, boxLid: '#EDB300', boxLogo: INK,
    boosterBody: '#F4F1EA', boosterBand: ACC, boosterShade: '#DCD6CB', nozzle: '#4B4845', fin: RED, finShade: '#B8363A', glassRim: '#EEF2F6',
  });
  const NO_SIL = new Set(['spoke', 'rim', 'glint', 'featherLine', 'beakLine', 'pouchLine', 'eyeLine', 'chain', 'bodyShade', 'lid', 'pupil', 'eyeWhite', 'helmetStripe', 'helmetVisor', 'boxLogo', 'discLine', 'light', 'glass', 'boosterBand', 'boosterShade', 'finShade', 'glassHi']);
  const INNER = new Set(['wing', 'wingtip', 'beak', 'pouch', 'thigh', 'box', 'boxLid', 'helmet', 'battery', 'eyeWhite', 'fish', 'saddle', 'pedal', 'foot', 'beakTip', 'boosterBody', 'nozzle', 'fin']);
  let silBuf = null;
  function modernPelican(ctx, o, st = {}) {
    let { parts, info } = PEL.pelican.parts(o);
    if (st.mutate) parts = st.mutate(parts, info);
    const pal = st.palette ? Object.assign({}, MPAL, st.palette) : MPAL;
    const x = o.x != null ? o.x : PEL.ANCHOR.x, y = o.y != null ? o.y : PEL.ANCHOR.y, s = o.s != null ? o.s : 1;
    const ow = st.ow != null ? st.ow : 3;
    const outline = st.outline || OUT;
    const skip = st.skip ? new Set(st.skip) : null;
    const xf = (c, ox = 0, oy = 0) => {
      c.translate(x - ox, y - oy);
      if (o.rot) c.rotate(o.rot);
      c.scale(o.flip ? -s : s, s);
      c.lineJoin = 'round';
      c.lineCap = 'round';
    };
    const sil = (c) => {
      c.fillStyle = outline;
      c.strokeStyle = outline;
      for (const p of parts) {
        if (NO_SIL.has(p.role) || p.noOutline || (skip && skip.has(p.role))) continue;
        C.path(c, p.pts, p.fill ? true : !!p.closed);
        if (p.fill) {
          c.lineWidth = ow * 2;
          c.fill();
          c.stroke();
        } else {
          c.lineWidth = p.w + ow * 2;
          c.stroke();
        }
      }
    };
    ctx.save();
    ctx.globalAlpha *= st.alpha != null ? st.alpha : 1;
    if (st.under) {
      ctx.save();
      xf(ctx);
      st.under(ctx, info);
      ctx.restore();
    }
    if (st.shadow) {
      const pad = 70, bx0 = -360 * s - pad, by0 = -620 * s - pad;
      const bw = Math.ceil(720 * s + pad * 2), bh = Math.ceil(680 * s + pad * 2);
      if (!silBuf || silBuf.width < bw || silBuf.height < bh) silBuf = C.make(Math.max(bw, 1000), Math.max(bh, 1000));
      const sc = silBuf.getContext('2d');
      sc.setTransform(1, 0, 0, 1, 0, 0);
      sc.clearRect(0, 0, bw, bh);
      sc.save();
      sc.translate(-bx0, -by0);
      xf(sc, x, y);
      sil(sc);
      sc.restore();
      ctx.save();
      ctx.shadowColor = `rgba(46,36,14,${0.16 * st.shadow})`;
      ctx.shadowBlur = 30 * Math.min(1, s * 1.2);
      ctx.shadowOffsetY = 12 * Math.min(1, s);
      ctx.drawImage(silBuf, 0, 0, bw, bh, x + bx0, y + by0, bw, bh);
      ctx.restore();
    } else {
      ctx.save();
      xf(ctx);
      sil(ctx);
      ctx.restore();
    }
    ctx.save();
    xf(ctx);
    const base = ctx.globalAlpha;
    for (const p of parts) {
      if (skip && skip.has(p.role)) continue;
      const col = p.color || pal[p.role] || '#f0f';
      ctx.globalAlpha = base * (p.alpha != null ? p.alpha : 1);
      if (p.fill) {
        C.path(ctx, p.pts, true);
        ctx.fillStyle = col;
        ctx.fill();
        if (INNER.has(p.role)) {
          ctx.globalAlpha = base;
          ctx.strokeStyle = outline;
          ctx.lineWidth = ow * 0.7;
          ctx.stroke();
        }
      } else {
        C.path(ctx, p.pts, !!p.closed);
        ctx.strokeStyle = col;
        ctx.lineWidth = p.w;
        ctx.stroke();
      }
    }
    if (st.over) st.over(ctx, info);
    ctx.restore();
    ctx.restore();
    return info;
  }

  // ------------------------------------------------- rocket parts ---------
  const NOZ_A = [-336, -222], NOZ_B = [-318, -132];
  function capsule(x0, x1, cy, r, n = 10) {
    // body from x0 (back) to x1 (front), rounded nose at x1
    const pts = [[x0, cy - r], [x1 - r, cy - r]];
    for (let i = 0; i <= n; i++) {
      const a = -Math.PI / 2 + (i / n) * Math.PI;
      pts.push([x1 - r + Math.cos(a) * r * 1.6, cy + Math.sin(a) * r]);
    }
    pts.push([x0, cy + r]);
    return pts;
  }
  const scaleAbout = (pts, ox, oy, kx, ky = kx) => pts.map(([x, y]) => [ox + (x - ox) * kx, oy + (y - oy) * ky]);
  function rocketParts(kA, kB, kF) {
    const pre = [], mid = [], front = [];
    if (kA > 0) {
      const ox = -196, oy = -222, sc = (p) => scaleAbout(p, ox, oy, kA);
      pre.push({ role: 'fin', pts: sc([[-296, -244], [-330, -300], [-306, -300], [-252, -244]]), fill: true });
      pre.push({ role: 'boosterBody', pts: sc(capsule(-310, -150, -222, 24)), fill: true });
      pre.push({ role: 'boosterShade', pts: sc([[-310, -208], [-160, -208], [-156, -200], [-310, -198]]), fill: true });
      pre.push({ role: 'boosterBand', pts: sc([[-284, -246], [-270, -246], [-270, -198], [-284, -198]]), fill: true });
      pre.push({ role: 'boosterBand', pts: sc([[-236, -246], [-226, -246], [-226, -198], [-236, -198]]), fill: true });
      pre.push({ role: 'nozzle', pts: sc([[-310, -236], [-338, -246], [-338, -198], [-310, -208]]), fill: true });
      pre.push({ role: 'fin', pts: sc([[-296, -200], [-330, -150], [-306, -150], [-252, -200]]), fill: true });
    }
    if (kB > 0) {
      const ox = -200, oy = -132, sc = (p) => scaleAbout(p, ox, oy, kB);
      mid.push({ role: 'boosterBody', pts: sc(capsule(-296, -196, -132, 15)), fill: true });
      mid.push({ role: 'boosterBand', pts: sc([[-262, -147], [-252, -147], [-252, -117], [-262, -117]]), fill: true });
      mid.push({ role: 'nozzle', pts: sc([[-296, -141], [-318, -149], [-318, -115], [-296, -123]]), fill: true });
      mid.push({ role: 'fin', pts: sc([[-286, -120], [-306, -92], [-290, -92], [-258, -120]]), fill: true });
    }
    if (kF > 0) {
      const ox = 112, oy = -150, sc = (p) => scaleAbout(p, ox, oy, kF);
      front.push({ role: 'fin', pts: sc([[108, -168], [150, -150], [158, -120], [114, -136]]), fill: true });
      front.push({ role: 'fin', pts: sc([[100, -196], [124, -206], [138, -196], [112, -186]]), fill: true });
    }
    return { pre, mid, front };
  }
  function bubbleParts(info, o, k, drop) {
    // a fishbowl helmet around head + beak, in head-local coords
    const HC = info.headCenter;
    const tilt = (o.headTilt || 0) + (o.lean || 0) * 0.5;
    const H = (pts) => G.transform(pts, HC[0], HC[1] - drop, k, tilt);
    return [
      { role: 'glass', pts: H(G.circle(70, 14, 146, 56)), fill: true, alpha: 0.26 },
      { role: 'glassRim', pts: H(G.circle(70, 14, 146, 64)), line: true, w: 7, closed: true },
      { role: 'glassHi', pts: H(G.ellipse(70, 14, 128, 128, 0, 16, Math.PI * 1.08, Math.PI * 1.42).concat(G.ellipse(70, 14, 114, 114, 0, 16, Math.PI * 1.42, Math.PI * 1.08))), fill: true, alpha: 0.85 },
      { role: 'glassHi', pts: H(G.circle(-12, -84, 8, 12)), fill: true, alpha: 0.85 },
    ];
  }
  function mutateFor(st) {
    return (parts, info) => {
      const r = rocketParts(st.kA || 0, st.kB || 0, st.kF || 0);
      const out = [];
      let didTire = false, didBox = false, didNeck = false;
      for (const p of parts) {
        if (!didTire && p.role === 'tire') { out.push(...r.mid); didTire = true; }
        if (!didBox && p.role === 'box') { out.push(...r.pre); didBox = true; }
        if (!didNeck && p.role === 'neck') { out.push(...r.front); didNeck = true; }
        out.push(p);
      }
      if (st.bubble > 0) out.push(...bubbleParts(info, st.o, st.bubble, st.bubbleDrop || 0));
      return out;
    };
  }
  const PALX = { glass: '#CFE8FF', glassHi: '#FFFFFF' };
  function flame(ctx, nx, ny, len, wd, t, seed) {
    if (len <= 1) return;
    const f = 0.82 + 0.18 * PEL.noise(t * 26, seed, 3) + 0.08 * Math.sin(t * 90 + seed);
    const L = len * f;
    const layer = (k, col, a) => {
      const l = L * k, w = wd * (0.55 + 0.45 * k);
      const wob = (PEL.noise(t * 18, seed + k * 7, 5) - 0.5) * w * 0.6;
      C.path(ctx, G.spline([[nx + 2, ny - w], [nx - l * 0.35, ny - w * 1.15], [nx - l * 0.75, ny - w * 0.5 + wob], [nx - l, ny + wob * 1.5], [nx - l * 0.75, ny + w * 0.5 + wob], [nx - l * 0.35, ny + w * 1.15], [nx + 2, ny + w]], 5, false));
      ctx.globalAlpha = a;
      ctx.fillStyle = col;
      ctx.fill();
    };
    ctx.save();
    const g = ctx.createRadialGradient(nx - L * 0.2, ny, 0, nx - L * 0.2, ny, L * 0.9);
    g.addColorStop(0, 'rgba(255,190,80,0.55)');
    g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(nx - L * 0.2, ny, L * 0.9, 0, M.TAU);
    ctx.fill();
    layer(1, '#FF7A2A', 0.95);
    layer(0.72, '#FFC300', 1);
    layer(0.42, '#FFF6D8', 1);
    ctx.restore();
  }

  // ----------------------------------------------------------- caches -----
  let gallery, galleryBlur, notif, notifBlur, mars, earth, nebula, starFar, clouds = [];
  const STARS = [];
  const G_OFF_END = -360, G_V = 240;
  function galleryOffset(t) {
    if (t >= 1.1) return G_OFF_END;
    if (t >= 0.6) return G_OFF_END + (G_V * (1.1 - t) * (1.1 - t)) / 1.0;
    return G_OFF_END + G_V * 0.25 + G_V * (0.6 - t);
  }
  function crankFor(t, start) {
    const w = M.TAU / PEL.PEDAL_PERIOD;
    if (t < 0.6) return PEL.crankAt(start + t);
    const tau = Math.min(t - 0.6, 0.5);
    return PEL.crankAt(start + 0.6) + w * (tau - (tau * tau) / 1.0);
  }

  function buildGallery() {
    const GW = 2320;
    gallery = C.make(GW, H);
    const x = gallery.getContext('2d');
    const R = PEL.rng(2026);
    const S = (sx) => sx - G_OFF_END; // screen x (at rest) → canvas x
    // wall
    const wall = x.createLinearGradient(0, 0, 0, 720);
    wall.addColorStop(0, '#EFE5D5');
    wall.addColorStop(0.55, '#F4EBDD');
    wall.addColorStop(1, '#E9DCC6');
    x.fillStyle = wall;
    x.fillRect(0, 0, GW, 720);
    // plaster grain
    const gr = C.grain(512, 512, '#808080', 10, 5, 3);
    x.save();
    x.globalAlpha = 0.07;
    x.globalCompositeOperation = 'overlay';
    for (let yy = 0; yy < 720; yy += 512) for (let xx = 0; xx < GW; xx += 512) x.drawImage(gr, xx, yy);
    x.restore();
    // ceiling band + track lighting
    x.fillStyle = '#E4D8C4';
    x.fillRect(0, 0, GW, 34);
    x.fillStyle = '#D6C8B0';
    x.fillRect(0, 34, GW, 3);
    x.fillStyle = '#3A3632';
    x.fillRect(0, 52, GW, 7);
    const spots = [S(240), S(470), S(980), S(1420), S(1700), S(2000)];
    for (const sx of spots) {
      // faint beam
      const bm = x.createLinearGradient(sx, 70, sx + 60, 420);
      bm.addColorStop(0, 'rgba(255,248,226,0.22)');
      bm.addColorStop(1, 'rgba(255,248,226,0)');
      x.fillStyle = bm;
      C.path(x, [[sx - 4, 80], [sx + 14, 80], [sx + 190, 470], [sx - 120, 470]]);
      x.fill();
      // light pool on the wall
      const g = x.createRadialGradient(sx, 260, 10, sx, 300, 380);
      g.addColorStop(0, 'rgba(255,246,222,0.75)');
      g.addColorStop(0.5, 'rgba(255,240,210,0.25)');
      g.addColorStop(1, 'rgba(255,240,210,0)');
      x.fillStyle = g;
      x.beginPath();
      x.ellipse(sx, 330, 300, 360, 0, 0, M.TAU);
      x.fill();
      // can
      x.save();
      x.translate(sx, 60);
      x.rotate(0.35);
      x.fillStyle = '#3A3632';
      rr(x, -9, 0, 18, 34, 6);
      x.fill();
      x.fillStyle = '#FFF4D6';
      x.fillRect(-7, 31, 14, 3);
      x.restore();
    }
    // the cave painting (now famous) in a frame
    const fx = S(150), fy = 168, fw = 450, fh = 300;
    // same rock slab as the museum scene (shared renderer), final state with the 4-star review
    if (!(PEL.museumSlab && PEL.museumSlab(x, fx - 40, fy - 24, 0.5, 14))) {
      x.save();
      x.shadowColor = 'rgba(60,40,10,0.28)';
      x.shadowBlur = 26;
      x.shadowOffsetY = 12;
      x.fillStyle = '#2E2925';
      x.fillRect(fx - 16, fy - 16, fw + 32, fh + 32);
      x.restore();
      x.fillStyle = '#F7F1E6';
      x.fillRect(fx - 4, fy - 4, fw + 8, fh + 8);
      const rock = C.grain(fw, fh, '#CFAE82', 22, 11, 2.2);
      x.drawImage(rock, fx, fy);
      x.save();
      x.beginPath();
      x.rect(fx, fy, fw, fh);
      x.clip();
      const brush = (pts, w, col) => C.brush(x, G.spline(pts.map(([a, b]) => [fx + a, fy + b]), 6), w, col, { taper: 0.2, seed: R() * 50, rough: 0.4 });
      const och = '#A8441E';
      // caveman
      x.fillStyle = och;
      x.beginPath(); x.ellipse(fx + 110, fy + 92, 13, 15, 0, 0, M.TAU); x.fill();
      brush([[110, 106], [106, 150], [102, 196]], 12, och);
      brush([[108, 122], [140, 112], [168, 122]], 8, och);
      brush([[106, 124], [84, 140], [76, 166]], 8, och);
      brush([[102, 194], [86, 230], [78, 262]], 9, och);
      brush([[102, 194], [120, 230], [130, 262]], 9, och);
      // the (delivered) fish he holds
      x.fillStyle = '#6E5B4C';
      C.path(x, G.spline([[fx + 168, fy + 122], [fx + 186, fy + 110], [fx + 214, fy + 116], [fx + 224, fy + 122], [fx + 212, fy + 130], [fx + 186, fy + 133]], 5, true));
      x.fill();
      C.path(x, [[fx + 220, fy + 122], [fx + 238, fy + 108], [fx + 233, fy + 122], [fx + 238, fy + 136]]);
      x.fill();
      // ★★★★☆ painted review
      for (let i = 0; i < 5; i++) {
        const cx = fx + 270 + i * 34, cy = fy + 76;
        const star = [];
        for (let k = 0; k < 10; k++) {
          const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 6 : 14;
          star.push([cx + Math.cos(a) * r + (R() - 0.5) * 2, cy + Math.sin(a) * r + (R() - 0.5) * 2]);
        }
        C.path(x, star);
        if (i < 4) { x.fillStyle = och; x.fill(); } else { x.strokeStyle = och; x.lineWidth = 3; x.stroke(); }
      }
      txt(x, '鱼有点不新鲜', fx + 270, fy + 138, 30, och, { font: 'brush' });
      // weathering
      x.globalAlpha = 0.25;
      for (let k = 0; k < 40; k++) { x.fillStyle = R() < 0.5 ? '#E8D2AE' : '#8E6B48'; x.beginPath(); x.arc(fx + R() * fw, fy + R() * fh, R.range(1, 5), 0, M.TAU); x.fill(); }
      x.globalAlpha = 1;
      x.restore();
    }
    // placard
    const px = fx + fw + 40, py = fy + fh - 70;
    x.fillStyle = 'rgba(80,60,30,0.12)';
    x.fillRect(px + 3, py + 4, 150, 78);
    x.fillStyle = '#FBF8F2';
    x.fillRect(px, py, 150, 78);
    txt(x, '《已送达》', px + 14, py + 26, 16, '#3A342D', { font: 'serif', weight: 700 });
    txt(x, '岩画 · 阿杰尔高原', px + 14, py + 48, 12, '#6B6358', { font: 'serif' });
    txt(x, '约公元前4000年', px + 14, py + 66, 11, '#8C8478', { font: 'serif' });
    // right side: framed wave print + plinth with amphora
    const wx = S(1300), wy = 210;
    x.save();
    x.shadowColor = 'rgba(60,40,10,0.25)';
    x.shadowBlur = 20;
    x.shadowOffsetY = 10;
    x.fillStyle = '#C9B08A';
    x.fillRect(wx - 12, wy - 12, 284, 204);
    x.restore();
    x.fillStyle = '#F3EAD6';
    x.fillRect(wx, wy, 260, 180);
    x.fillStyle = '#E7D8B8';
    x.fillRect(wx + 18, wy + 18, 224, 144);
    x.save();
    x.beginPath(); x.rect(wx + 18, wy + 18, 224, 144); x.clip();
    x.fillStyle = '#2F5D8A';
    C.path(x, G.spline([[wx + 18, wy + 162], [wx + 30, wy + 110], [wx + 70, wy + 64], [wx + 130, wy + 54], [wx + 170, wy + 76], [wx + 140, wy + 84], [wx + 110, wy + 76], [wx + 92, wy + 100], [wx + 110, wy + 130], [wx + 242, wy + 150], [wx + 242, wy + 162]], 6, true));
    x.fill();
    x.fillStyle = '#F6F0E2';
    for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(wx + 132 + k * 6, wy + 60 + Math.sin(k) * 3, 4, 0, M.TAU); x.fill(); }
    x.beginPath(); x.moveTo(wx + 190, wy + 120); x.lineTo(wx + 204, wy + 96); x.lineTo(wx + 218, wy + 120); x.fill();
    x.restore();
    // plinth + black-figure amphora
    const ax = S(1680);
    x.fillStyle = '#F6F1E8';
    x.fillRect(ax - 70, 470, 140, 290);
    x.fillStyle = '#E5DCCD';
    x.fillRect(ax + 40, 470, 30, 290);
    x.fillStyle = '#D8734A';
    C.path(x, G.spline([[ax - 12, 330], [ax + 12, 330], [ax + 14, 350], [ax + 44, 390], [ax + 36, 440], [ax + 12, 470], [ax - 12, 470], [ax - 36, 440], [ax - 44, 390], [ax - 14, 350]], 6, true));
    x.fill();
    x.fillStyle = '#2A2621';
    x.fillRect(ax - 42, 384, 84, 28);
    x.strokeStyle = '#2A2621';
    x.lineWidth = 4;
    x.beginPath(); x.moveTo(ax - 14, 346); x.quadraticCurveTo(ax - 44, 340, ax - 38, 384); x.stroke();
    x.beginPath(); x.moveTo(ax + 14, 346); x.quadraticCurveTo(ax + 44, 340, ax + 38, 384); x.stroke();
    // baseboard + floor
    x.fillStyle = '#D9CBB3';
    x.fillRect(0, 712, GW, 10);
    // oak plank floor — same material as the museum scene
    const fl = x.createLinearGradient(0, 722, 0, H);
    fl.addColorStop(0, '#b89a72');
    fl.addColorStop(1, '#d2b893');
    x.fillStyle = fl;
    x.fillRect(0, 722, GW, H - 722);
    {
      const r = PEL.rng(9);
      let yy = 722, row = 0;
      while (yy < H) {
        const ph = 10 + row * 4.2;
        x.fillStyle = `rgba(80,50,20,${0.06 + r() * 0.07})`;
        x.fillRect(0, yy, GW, ph);
        for (let gx = 0; gx < GW; gx += 6) {
          x.fillStyle = `rgba(90,60,30,${r() * 0.06})`;
          x.fillRect(gx, yy + r() * ph, 6 + r() * 30, 1);
        }
        let jx = r() * 300;
        while (jx < GW) { x.fillStyle = 'rgba(60,35,15,0.35)'; x.fillRect(jx, yy, 2, ph); jx += 260 + r() * 420; }
        x.fillStyle = 'rgba(60,35,15,0.3)';
        x.fillRect(0, yy + ph - 1, GW, 1.2);
        yy += ph; row++;
      }
    }
    // soft reflections of the light pools on the varnished floor
    for (const sx of spots) {
      const g = x.createRadialGradient(sx, 780, 4, sx, 780, 240);
      g.addColorStop(0, 'rgba(255,240,215,0.28)');
      g.addColorStop(1, 'rgba(255,240,215,0)');
      x.fillStyle = g;
      x.beginPath();
      x.ellipse(sx, 790, 240, 50, 0, 0, M.TAU);
      x.fill();
    }
    // stanchions + velvet rope in front of the painting
    const posts = [S(170), S(590)];
    x.strokeStyle = '#8E1F2B';
    x.lineWidth = 7;
    x.beginPath();
    x.moveTo(posts[0], 662);
    x.quadraticCurveTo((posts[0] + posts[1]) / 2, 712, posts[1], 662);
    x.stroke();
    for (const sx of posts) {
      x.fillStyle = 'rgba(60,40,10,0.18)';
      x.beginPath(); x.ellipse(sx, 772, 30, 7, 0, 0, M.TAU); x.fill();
      x.fillStyle = '#B8963E';
      x.fillRect(sx - 4, 660, 8, 108);
      x.beginPath(); x.ellipse(sx, 768, 22, 6, 0, 0, M.TAU); x.fill();
      x.beginPath(); x.arc(sx, 656, 8, 0, M.TAU); x.fill();
    }
    // bench
    const bx = S(1330);
    x.fillStyle = 'rgba(60,40,10,0.16)';
    x.beginPath(); x.ellipse(bx + 160, 802, 190, 12, 0, 0, M.TAU); x.fill();
    x.fillStyle = '#A97C52';
    rr(x, bx, 720, 320, 24, 6);
    x.fill();
    x.fillStyle = '#8C6440';
    x.fillRect(bx + 24, 744, 14, 56);
    x.fillRect(bx + 282, 744, 14, 56);
    galleryBlur = C.make(GW / 2, H / 2);
    const bxx = galleryBlur.getContext('2d');
    bxx.filter = 'blur(7px)';
    bxx.drawImage(gallery, 0, 0, GW / 2, H / 2);
  }

  const NC = { w: 640, h: 380 };
  function buildNotif() {
    notif = C.make(NC.w + 120, NC.h + 120);
    const x = notif.getContext('2d');
    x.translate(60, 50);
    const w = NC.w, h = NC.h;
    card(x, 0, 0, w, h, 34, 'rgba(255,255,255,0.98)', 1.6);
    logo(x, 30, 28, 44);
    txt(x, '鹈鹕外卖', 88, 58, 19, INK2, { weight: 600 });
    txt(x, '现在', w - 30, 58, 16, INK3, { align: 'right' });
    txt(x, '您有新的订单', 30, 130, 40, INK, { weight: 800 });
    // details
    const row = (iy, icon, a, b) => {
      x.save();
      x.translate(46, iy - 7);
      icon(x);
      x.restore();
      let xx = 76;
      xx += txt(x, a, xx, iy, 24, INK, { weight: 600 });
      if (b) txt(x, b, xx, iy, 24, INK2, { weight: 400 });
    };
    row(186, (c) => {
      const g = c.createRadialGradient(-4, -4, 1, 0, 0, 13);
      g.addColorStop(0, '#F09A62'); g.addColorStop(1, '#B8471F');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 12, 0, M.TAU); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 1.8; c.stroke();
      c.fillStyle = 'rgba(90,30,10,0.4)'; c.beginPath(); c.arc(4, 3, 3, 0, M.TAU); c.fill();
    }, '火星 · 乌托邦平原', '');
    row(232, (c) => {
      c.strokeStyle = INK; c.lineWidth = 2.2;
      rr(c, -11, -10, 22, 21, 5); c.stroke();
      c.beginPath(); c.moveTo(-11, -3); c.lineTo(11, -3); c.stroke();
    }, '公元 2126 年', ' · 鱼 × 1');
    row(278, (c) => {
      c.strokeStyle = INK; c.lineWidth = 2.2;
      c.beginPath(); c.arc(0, 0, 11, 0, M.TAU); c.stroke();
      c.beginPath(); c.moveTo(0, -6); c.lineTo(0, 0); c.lineTo(5, 3); c.stroke();
    }, '预计送达：', '');
    const mx = 76 + tw(x, '预计送达：', 24, 600);
    rr(x, mx - 4, 250, 72, 38, 10);
    x.fillStyle = ACC;
    x.fill();
    txt(x, '马上', mx + 8, 278, 24, INK, { weight: 800 });
    // buttons
    rr(x, 30, 304, (w - 76) / 2, 54, 27);
    x.fillStyle = SOFT;
    x.fill();
    txt(x, '拒绝', 30 + (w - 76) / 4, 339, 21, '#C6C0B6', { weight: 600, align: 'center' });
    x.strokeStyle = '#C6C0B6';
    x.lineWidth = 2;
    x.beginPath(); x.moveTo(30 + (w - 76) / 4 - 26, 332); x.lineTo(30 + (w - 76) / 4 + 26, 332); x.stroke();
    rr(x, 46 + (w - 76) / 2, 304, (w - 76) / 2, 54, 27);
    x.fillStyle = INK;
    x.fill();
    txt(x, '接单', 46 + (w - 76) * 0.75, 339, 21, '#fff', { weight: 700, align: 'center' });
    notifBlur = C.make(notif.width / 2, notif.height / 2);
    const b = notifBlur.getContext('2d');
    b.filter = 'blur(5px)';
    b.drawImage(notif, 0, 0, notif.width / 2, notif.height / 2);
  }

  const MARS_R = 300;
  function buildMars() {
    const pad = 80, N = MARS_R * 2 + pad * 2;
    mars = C.make(N, N);
    const x = mars.getContext('2d');
    const cx = N / 2, cy = N / 2;
    // outer atmosphere glow
    const glow = x.createRadialGradient(cx, cy, MARS_R * 0.9, cx, cy, MARS_R + pad);
    glow.addColorStop(0, 'rgba(255,140,90,0.35)');
    glow.addColorStop(0.25, 'rgba(255,120,80,0.12)');
    glow.addColorStop(1, 'rgba(255,120,80,0)');
    x.fillStyle = glow;
    x.fillRect(0, 0, N, N);
    const R0 = MARS_R, D = R0 * 2;
    const img = x.createImageData(D, D), d = img.data;
    const L = [-0.62, -0.42, 0.66];
    const ln = Math.hypot(...L);
    L[0] /= ln; L[1] /= ln; L[2] /= ln;
    const rng = PEL.rng(4);
    const craters = [];
    for (let k = 0; k < 46; k++) craters.push([rng.range(-1.6, 1.6), rng.range(-1.2, 1.2), Math.pow(rng(), 3) * 0.11 + 0.01]);
    for (let j = 0; j < D; j++) {
      for (let i = 0; i < D; i++) {
        const nx = (i + 0.5 - R0) / R0, ny = (j + 0.5 - R0) / R0;
        const r2 = nx * nx + ny * ny;
        if (r2 > 1) continue;
        const nz = Math.sqrt(1 - r2);
        const lon = Math.atan2(nx, nz) + 0.3, lat = Math.asin(-ny * 0.98 + 0.02);
        // albedo
        const a = PEL.fbm(lon * 1.5 + 5, lat * 1.9, 5, 3);
        const dark = M.smooth(0.5, 0.62, a + (PEL.fbm(lon * 4, lat * 4, 3, 9) - 0.5) * 0.12);
        let r = M.lerp(214, 120, dark), g = M.lerp(112, 54, dark), b = M.lerp(66, 32, dark);
        // Valles Marineris
        const vm = Math.abs(lat + 0.12 + Math.sin(lon * 2.2 + 0.5) * 0.06 + (PEL.fbm(lon * 7, 1, 3, 2) - 0.5) * 0.07);
        if (lon > -0.8 && lon < 1.0) {
          const wdt = 0.012 + 0.022 * PEL.noise(lon * 5, 4, 3) * M.smooth(-0.8, 0.2, lon);
          const k = (1 - M.smooth(wdt * 0.4, wdt, vm)) * M.smooth(-0.8, -0.45, lon) * (1 - M.smooth(0.7, 1.0, lon)) * 0.8;
          r = M.lerp(r, 110, k); g = M.lerp(g, 46, k); b = M.lerp(b, 30, k);
        }
        // craters
        let rim = 0;
        for (const [clo, cla, cr] of craters) {
          const dl = (lon - clo) * Math.cos(lat), dd = Math.hypot(dl, lat - cla);
          if (dd < cr * 1.25) {
            const u = dd / cr;
            if (u < 0.85) { r *= 0.95; g *= 0.94; b *= 0.94; }
            if (u > 0.75 && u < 1.15) rim += (1 - Math.abs(u - 0.95) / 0.2) * (dl < 0 ? 1 : -0.5) * 0.09;
          }
        }
        // polar cap
        const cap = M.smooth(1.05, 1.15, lat + (PEL.fbm(lon * 3, 7, 3, 4) - 0.5) * 0.15);
        r = M.lerp(r, 250, cap); g = M.lerp(g, 240, cap); b = M.lerp(b, 232, cap);
        // lighting
        const lam = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
        const sh = 0.1 + 0.98 * Math.pow(lam, 0.85) + rim * lam;
        const fres = Math.pow(1 - nz, 3);
        const o = (j * D + i) * 4;
        d[o] = M.clamp(r * sh + fres * 120 * lam + 6, 0, 255);
        d[o + 1] = M.clamp(g * sh + fres * 60 * lam + 3, 0, 255);
        d[o + 2] = M.clamp(b * sh + fres * 40 * lam + 8, 0, 255);
        d[o + 3] = 255 * M.clamp((1 - Math.sqrt(r2)) * R0 * 1.2);
      }
    }
    const tmp = C.make(D, D);
    tmp.getContext('2d').putImageData(img, 0, 0);
    x.drawImage(tmp, pad, pad);
    // thin lit rim
    x.strokeStyle = 'rgba(255,190,150,0.35)';
    x.lineWidth = 3;
    x.beginPath();
    x.arc(cx, cy, R0 - 1, Math.PI * 0.75, Math.PI * 1.65);
    x.stroke();
  }

  const EARTH = { R: 2600, cx: 700, w: W, h: 980, top: 150 };
  function buildEarth() {
    const { w, h, top, R, cx } = EARTH;
    const cy = top + R;
    earth = C.make(w, h);
    const x = earth.getContext('2d');
    // atmosphere: one smooth radial falloff around the limb
    const g = x.createRadialGradient(cx, cy, R - 40, cx, cy, R + 110);
    g.addColorStop(0, 'rgba(150,210,255,0)');
    g.addColorStop(0.27, 'rgba(175,225,255,0.95)');
    g.addColorStop(0.4, 'rgba(100,170,255,0.5)');
    g.addColorStop(0.65, 'rgba(60,110,230,0.16)');
    g.addColorStop(1, 'rgba(40,80,200,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    const hw = w / 2, hh = h / 2;
    const img = x.createImageData(hw, hh), d = img.data;
    for (let j = 0; j < hh; j++) {
      for (let i = 0; i < hw; i++) {
        const X = i * 2 + 1, Y = j * 2 + 1;
        const dx = X - cx, dy = Y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > R + 1) continue;
        const depth = Math.max(0, R - dist);
        const th = Math.atan2(dx, -dy);
        const v = Math.sqrt(depth) * 0.13, u = th * 14;
        const landN = PEL.fbm(u * 0.7 + 3, v * 0.9, 5, 12);
        const land = M.smooth(0.55, 0.58, landN);
        const coast = M.smooth(0.5, 0.55, landN) * (1 - land);
        const arid = M.smooth(0.45, 0.6, PEL.fbm(u * 1.4, v * 1.4 + 9, 4, 13));
        let r = M.lerp(10, 30, coast), gg = M.lerp(52, 110, coast), b = M.lerp(118, 175, coast);
        const lr = M.lerp(78, 196, arid), lg = M.lerp(112, 168, arid), lb = M.lerp(62, 112, arid);
        r = M.lerp(r, lr, land); gg = M.lerp(gg, lg, land); b = M.lerp(b, lb, land);
        const cl = M.smooth(0.52, 0.78, PEL.fbm(u * 1.1 + 7, v * 2.6, 6, 44)) * 0.95;
        r = M.lerp(r, 246, cl); gg = M.lerp(gg, 249, cl); b = M.lerp(b, 252, cl);
        // day/night with a soft terminator
        const day = M.smooth(0.27, 0.14, th + (PEL.noise(v * 2, 3, 2) - 0.5) * 0.02);
        const haze = 1 - M.smooth(0, 70, depth);
        r = M.lerp(r, 150, haze * 0.7 * day); gg = M.lerp(gg, 205, haze * 0.7 * day); b = M.lerp(b, 255, haze * 0.7 * day);
        const k = 0.07 + 0.93 * day;
        r *= k; gg *= k; b *= k;
        if (day < 0.5 && land > 0.5) {
          const city = PEL.hash(i, j, 3) > 0.975 - 0.03 * M.smooth(0.6, 0.75, PEL.fbm(u * 3, v * 3, 3, 8));
          if (city) { const c = (1 - day * 2) * (0.6 + 0.4 * PEL.hash(i, j, 4)); r += 230 * c; gg += 170 * c; b += 80 * c; }
        }
        const o = (j * hw + i) * 4;
        d[o] = M.clamp(r, 0, 255); d[o + 1] = M.clamp(gg, 0, 255); d[o + 2] = M.clamp(b, 0, 255);
        d[o + 3] = 255 * M.clamp((R - dist) / 2.5 + 0.5);
      }
    }
    const tmp = C.make(hw, hh);
    tmp.getContext('2d').putImageData(img, 0, 0);
    x.imageSmoothingQuality = 'high';
    x.drawImage(tmp, 0, 0, w, h);
    x.strokeStyle = 'rgba(215,240,255,0.85)';
    x.lineWidth = 2;
    x.beginPath();
    x.arc(cx, cy, R, -Math.PI / 2 - 0.4, -Math.PI / 2 + 0.25);
    x.stroke();
  }

  function buildSpace() {
    // nebula wash
    const nw = 480, nh = 270;
    const n = C.make(nw, nh), nx = n.getContext('2d');
    const img = nx.createImageData(nw, nh), d = img.data;
    for (let j = 0; j < nh; j++) {
      for (let i = 0; i < nw; i++) {
        const u = i / nw, v = j / nh;
        const f1 = PEL.fbm(u * 3, v * 3, 5, 61), f2 = PEL.fbm(u * 4 + 9, v * 4, 5, 62), f3 = PEL.fbm(u * 2.5, v * 2.5 + 4, 4, 63);
        const purple = M.smooth(0.45, 0.75, f1) * M.smooth(0.9, 0.2, Math.hypot(u - 0.3, v - 0.25));
        const teal = M.smooth(0.5, 0.78, f2) * M.smooth(0.8, 0.1, Math.hypot(u - 0.65, v - 0.7));
        const warm = M.smooth(0.5, 0.8, f3) * M.smooth(0.7, 0.05, Math.hypot(u - 0.88, v - 0.2));
        const band = Math.exp(-Math.pow(v - (0.85 - u * 0.75), 2) / 0.05);
        const dust = M.smooth(0.55, 0.75, PEL.fbm(u * 9, v * 9, 4, 64)) * band;
        const o = (j * nw + i) * 4;
        const pk = purple * (0.35 + 0.65 * band), tk = teal * (0.4 + 0.6 * band), wk = warm;
        d[o] = 6 + pk * 48 + tk * 6 + wk * 70 + band * 14 + dust * 22;
        d[o + 1] = 8 + pk * 18 + tk * 44 + wk * 34 + band * 16 + dust * 20;
        d[o + 2] = 20 + pk * 70 + tk * 62 + wk * 22 + band * 26 + dust * 22;
        d[o + 3] = 255;
      }
    }
    nx.putImageData(img, 0, 0);
    nebula = C.make(W, H);
    const bx = nebula.getContext('2d');
    bx.imageSmoothingQuality = 'high';
    bx.filter = 'blur(6px)';
    bx.drawImage(n, -20, -20, W + 40, H + 40);
    bx.filter = 'none';
    // far stars baked in
    starFar = C.make(W + 200, H + 200);
    const sx = starFar.getContext('2d');
    const R = PEL.rng(1234);
    for (let k = 0; k < 1800; k++) {
      const a = Math.pow(R(), 2.2) * 0.8 + 0.1;
      sx.fillStyle = `rgba(${R() < 0.2 ? '255,220,200' : R() < 0.3 ? '200,220,255' : '255,255,255'},${a})`;
      const s = R() < 0.95 ? 1 : 1.8;
      sx.fillRect(R() * (W + 200), R() * (H + 200), s, s);
    }
    for (let k = 0; k < 170; k++) STARS.push({ x: R() * (W + 300), y: R() * (H + 300), r: R.range(0.8, 2.4), ph: R() * M.TAU, f: R.range(1.2, 4), z: R.range(0.3, 1), warm: R() < 0.25 });
    // flat-vector clouds for the ascent
    for (let k = 0; k < 4; k++) {
      const cw = 700, ch = 300;
      const c = C.make(cw, ch), x = c.getContext('2d');
      const RR = PEL.rng(300 + k);
      const blobs = [];
      for (let i = 0; i < 9; i++) blobs.push([RR.range(120, cw - 120), RR.range(130, 200), RR.range(50, 110)]);
      x.fillStyle = '#DDEAF5';
      for (const [bx2, by, r] of blobs) { x.beginPath(); x.arc(bx2, by + 14, r, 0, M.TAU); x.fill(); }
      x.fillStyle = '#FFFFFF';
      for (const [bx2, by, r] of blobs) { x.beginPath(); x.arc(bx2, by, r, 0, M.TAU); x.fill(); }
      x.globalCompositeOperation = 'destination-out';
      x.fillRect(0, 232, cw, ch);
      clouds.push(c);
    }
  }

  // ---------------------------------------------------------- timings -----
  const T_NOTIF = 0.6, T_CLOSE = 1.8, T_WIDE = 3.0, T_HELM = 3.3, T_BOOST = 3.6, T_BELL = 3.9, T_COUNT = 4.2, T_IGN = 5.1, T_SPACE = 5.92, T_CARD = 6.6;
  const alt = (t) => (t < 5.2 ? 0 : 10400 * (t - 5.2) * (t - 5.2));

  function pelOpts(t, start) {
    const o = { tAbs: start + t, crank: crankFor(t, start), helmet: 'delivery', bike: 'ebike', box: true, fish: null, eye: 'open', look: [0, 0] };
    if (t > T_NOTIF + 0.1) {
      const k = M.smooth(T_NOTIF + 0.1, T_NOTIF + 0.4, t);
      o.look = [0.8 * k, -0.5 * k];
      o.headTilt = -0.06 * k;
    }
    if (t >= T_WIDE) {
      // sigh
      const s = M.pulse(t, 3.17, 0.22);
      o.lean = 0.07 * s;
      o.headTilt = 0.16 * s;
      o.eye = t < 3.38 ? 'closed' : 'half';
      o.look = [0.3, 0];
      o.wing = 0;
      if (t > T_BELL - 0.25 && t < T_BELL + 0.5) {
        o.bell = Math.max(0, 1 - (t - T_BELL) / 0.5) * (t > T_BELL ? 1 : 0);
      }
      if (t > 4.15) { o.eye = 'open'; o.look = [0.6, -0.2]; }
    }
    return o;
  }

  // ------------------------------------------------------- shot: wide -----
  function drawWide(ctx, t, start) {
    const A = alt(t);
    const shake = t > 4.6 && t < 5.9 ? (t < T_IGN ? 2 : 7 * Math.max(0.25, 1 - (t - T_IGN) / 0.8)) : 0;
    const shx = shake * (PEL.noise(t * 40, 1, 7) - 0.5) * 2, shy = shake * (PEL.noise(t * 40, 2, 7) - 0.5) * 2;
    ctx.save();
    ctx.translate(shx, shy);
    // sky above the building (visible once the camera rises)
    if (A > 0) drawSky(ctx, t, A);
    if (A < H + 600) {
      ctx.save();
      ctx.translate(0, A);
      ctx.drawImage(gallery, galleryOffset(t), 0);
      // dust motes drifting in the light
      ctx.fillStyle = 'rgba(255,250,235,0.75)';
      for (let i = 0; i < 36; i++) {
        const bx = galleryOffset(t) + 300 + PEL.hash(i, 41) * 2000 + Math.sin(t * 0.7 + i) * 14;
        const by = 120 + ((PEL.hash(i, 42) * 420 - t * 9 + 600) % 420) + Math.cos(t * 0.9 + i * 2) * 6;
        const tw = 0.4 + 0.6 * Math.sin(t * 2 + i * 1.7) ** 2;
        ctx.globalAlpha = tw * 0.7;
        ctx.beginPath(); ctx.arc(bx, by, 1.3 + PEL.hash(i, 43) * 1.4, 0, M.TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // the skylight / roof above the gallery
      if (A > 0) drawRoof(ctx, t);
      // floor smoke
      drawSmoke(ctx, t);
      ctx.restore();
    }
    // pelican
    const o = pelOpts(t, start);
    const k = M.smooth(T_IGN, T_IGN + 0.4, t);
    const lift = E.inOutCubic(M.inv(T_IGN + 0.02, 5.5, t));
    o.x = PEL.ANCHOR.x + lift * 80 + (t > 4.6 && t < T_IGN ? (PEL.noise(t * 50, 3) - 0.5) * 3 : 0);
    o.y = PEL.ANCHOR.y - lift * 250;
    o.rot = -0.78 * E.inOutSine(M.inv(T_IGN + 0.02, 5.5, t));
    o.s = 1 - 0.18 * lift;
    if (t > T_IGN) { o.eye = 'wide'; o.look = [0.6, -0.4]; o.neck = 0.25 * k; }
    // contact shadow (on the floor, follows the gallery down)
    if (A < 300) {
      const sa = (1 - lift) * 0.9;
      const sg = ctx.createRadialGradient(PEL.ANCHOR.x, 842 + A, 0, PEL.ANCHOR.x, 842 + A, 240);
      sg.addColorStop(0, `rgba(60,45,20,${0.24 * sa})`);
      sg.addColorStop(1, 'rgba(60,45,20,0)');
      ctx.save();
      ctx.translate(0, (842 + A) * (1 - 0.07));
      ctx.scale(1, 0.07);
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(PEL.ANCHOR.x, 842 + A, 240, 0, M.TAU);
      ctx.fill();
      ctx.restore();
    }
    drawRocketPelican(ctx, t, o, 1);
    // bell ring
    if (t > T_BELL && t < T_BELL + 0.7) {
      const bk = M.inv(T_BELL, T_BELL + 0.7, t);
      const bp = PEL.pelican.toScreen(o, [100, -240]);
      ctx.save();
      ctx.globalAlpha = Math.min(1, bk * 8) * (1 - M.smooth(0.6, 1, bk));
      ctx.strokeStyle = ACC_D;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(bp[0], bp[1], 18 + i * 12 + bk * 16, -1.2, -0.3);
        ctx.stroke();
      }
      txt(ctx, '叮铃', bp[0] + 30, bp[1] - 40, 24, INK, { weight: 800 });
      ctx.restore();
    }
    // sigh puff
    if (t > T_WIDE && t < 3.55) {
      const k2 = M.inv(T_WIDE + 0.02, 3.55, t);
      const bp = PEL.pelican.toScreen(o, [118, -366]);
      ctx.save();
      ctx.globalAlpha = Math.min(1, k2 * 6) * (1 - M.smooth(0.55, 1, k2));
      const px = bp[0] + 20 + k2 * 60, py = bp[1] + 30 + k2 * 40;
      const sc = 0.5 + k2 * 0.7;
      ctx.translate(px, py);
      ctx.scale(sc, sc);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 2.5;
      C.path(ctx, G.spline([[-30, 6], [-26, -12], [-8, -20], [10, -16], [28, -18], [38, -2], [26, 14], [0, 16], [-20, 16]], 5, true));
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(42,38,33,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-44, 0); ctx.lineTo(-56, -2); ctx.moveTo(-42, 12); ctx.lineTo(-52, 16); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    // UI overlays (screen space)
    drawNotif(ctx, t);
    drawAccepted(ctx, t);
    drawCountdown(ctx, t);
  }
  function drawRocketPelican(ctx, t, o, detail) {
    const kA = E.outBack(M.inv(T_BOOST, T_BOOST + 0.28, t), 2.2);
    const kB = E.outBack(M.inv(T_BOOST + 0.07, T_BOOST + 0.35, t), 2.2);
    const kF = E.outBack(M.inv(T_BOOST + 0.14, T_BOOST + 0.42, t), 2.4);
    const hk = M.inv(T_HELM - 0.12, T_HELM + 0.18, t);
    const bubble = hk > 0 ? 0.92 + 0.08 * E.outBack(hk, 3) : 0;
    const drop = hk > 0 ? (1 - E.outBounce(Math.min(1, hk * 1.15))) * 340 : 0;
    // flames
    let fl = 0;
    if (t > 4.55 && t < T_IGN) fl = 28 + 14 * Math.sin(t * 50);
    if (t >= T_IGN) fl = M.lerp(60, 240, E.outCubic(M.inv(T_IGN, T_IGN + 0.25, t)));
    const st = {
      kA, kB, kF, bubble, bubbleDrop: drop, o,
      shadow: detail && t < T_IGN + 0.3 ? 1 : 0,
      ow: o.s < 0.25 ? 1.2 / o.s : 3,
      palette: PALX,
      skip: o.s < 0.25 ? ['spoke', 'featherLine', 'chain', 'pouchLine', 'beakLine'] : null,
      under: fl > 0 ? (c) => {
        flame(c, NOZ_A[0] * (kA > 0 ? 1 : 0) - 4, NOZ_A[1], fl * kA, 22, t, 1);
        flame(c, NOZ_B[0] - 2, NOZ_B[1], fl * 0.75 * kB, 15, t, 2);
      } : null,
    };
    st.mutate = mutateFor(st);
    return modernPelican(ctx, o, st);
  }
  function drawRoof(ctx, t) {
    // a glass skylight with steel mullions above the gallery (world y < 0)
    ctx.save();
    ctx.fillStyle = '#E4D8C4';
    ctx.fillRect(0, -40, W, 40);
    ctx.fillStyle = 'rgba(200,225,245,0.35)';
    ctx.fillRect(0, -560, W, 520);
    ctx.strokeStyle = '#5E5953';
    ctx.lineWidth = 8;
    for (let x = -100; x < W + 100; x += 190) {
      ctx.beginPath(); ctx.moveTo(x, -40); ctx.lineTo(x + 60, -560); ctx.stroke();
    }
    ctx.lineWidth = 6;
    for (const y of [-40, -210, -390, -560]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // shattered pane where the rocket went through
    const k = M.inv(5.42, 5.75, t);
    if (k > 0) {
      ctx.fillStyle = 'rgba(210,235,255,0.9)';
      ctx.strokeStyle = 'rgba(120,150,180,0.8)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 26; i++) {
        const a = PEL.hash(i, 1) * M.TAU, sp = 200 + PEL.hash(i, 2) * 700;
        const px = 1000 + Math.cos(a) * sp * k, py = -300 + Math.sin(a) * sp * k * 0.6 + 900 * k * k;
        const r = 8 + PEL.hash(i, 3) * 16;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a + k * 9 * (PEL.hash(i, 4) - 0.5));
        C.path(ctx, [[-r, -r * 0.3], [r * 0.8, -r * 0.6], [r * 0.2, r]]);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function drawSky(ctx, t, A) {
    const k1 = M.smooth(500, 2600, A), k2 = M.smooth(2600, 5200, A);
    const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
    const top = mix(mix([150, 205, 245], [52, 110, 196], k1), [10, 16, 44], k2);
    const bot = mix(mix([226, 241, 251], [128, 186, 238], k1), [30, 60, 120], k2);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgb(${top})`);
    g.addColorStop(1, `rgb(${bot})`);
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, W + 40, H + 40);
    // stars fading in high up
    const sa = M.smooth(3800, 5600, A);
    if (sa > 0) {
      ctx.globalAlpha = sa;
      ctx.drawImage(starFar, -100, -100 + ((A * 0.05) % 200));
      ctx.globalAlpha = 1;
    }
    // clouds rushing past (parallax)
    for (let i = 0; i < 14; i++) {
      const depth = 0.55 + PEL.hash(i, 9) * 1.1;
      const y = -900 - PEL.hash(i, 7) * 3400 + A * depth * 0.8;
      if (y < -400 || y > H + 50) continue;
      const x = PEL.hash(i, 5) * (W + 400) - 400;
      const sc = 0.6 + depth * 0.7;
      ctx.save();
      ctx.globalAlpha = M.clamp(1.4 - depth * 0.5) * (1 - k2 * 0.8);
      ctx.translate(x, y);
      ctx.scale(sc, sc * (1 + depth * 0.25));
      ctx.drawImage(clouds[i % 4], 0, 0);
      ctx.restore();
    }
    // speed lines
    ctx.strokeStyle = `rgba(255,255,255,${0.35 * (1 - k2 * 0.5)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const x = PEL.hash(i, 21) * W;
      const y = ((PEL.hash(i, 22) * H + A * 1.6) % (H + 300)) - 150;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 90 + PEL.hash(i, 23) * 120);
      ctx.stroke();
    }
  }
  function drawSmoke(ctx, t) {
    if (t < 4.5) return;
    ctx.save();
    for (let i = 0; i < 44; i++) {
      const t0 = 4.55 + (i < 8 ? i * 0.07 : T_IGN - 4.55 + (i - 8) * 0.018);
      if (t < t0) continue;
      const age = t - t0;
      const side = PEL.hash(i, 1) < 0.5 ? -1 : 1;
      const sp = i < 8 ? 40 : 300 + PEL.hash(i, 2) * 700;
      const x = PEL.ANCHOR.x - 260 + side * sp * (1 - Math.exp(-age * 2.2)) * 0.9 + (PEL.hash(i, 3) - 0.5) * 120;
      const y = 840 - (PEL.hash(i, 4) * 220) * (1 - Math.exp(-age * 2)) - age * 40;
      const r = (i < 8 ? 30 : 90 + PEL.hash(i, 5) * 130) * (0.35 + 0.65 * (1 - Math.exp(-age * 3)));
      ctx.globalAlpha = M.clamp(1.2 - age * 0.5);
      ctx.fillStyle = '#E4DDD2';
      ctx.beginPath(); ctx.arc(x, y + r * 0.18, r, 0, M.TAU); ctx.fill();
      ctx.fillStyle = '#FBF8F3';
      ctx.beginPath(); ctx.arc(x, y, r, 0, M.TAU); ctx.fill();
    }
    ctx.restore();
  }
  function drawNotif(ctx, t) {
    if (t < T_NOTIF || t > T_CLOSE) return;
    const k = E.outBack(M.inv(T_NOTIF, T_NOTIF + 0.38, t), 1.5);
    const a = M.clamp(M.inv(T_NOTIF, T_NOTIF + 0.15, t));
    const x = 1150, y = 96 + (1 - k) * -60;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x + NC.w / 2, y + NC.h / 2);
    ctx.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k);
    ctx.drawImage(notif, -NC.w / 2 - 60, -NC.h / 2 - 50);
    // pulse on the 接单 button
    const pk = ((t - T_NOTIF - 0.4) % 0.6 + 0.6) % 0.6 / 0.6;
    if (t > T_NOTIF + 0.4) {
      ctx.strokeStyle = `rgba(28,27,25,${(1 - pk) * 0.4})`;
      ctx.lineWidth = 3;
      const bw = (NC.w - 76) / 2;
      rr(ctx, -NC.w / 2 + 46 + bw - pk * 8, -NC.h / 2 + 304 - pk * 8, bw + pk * 16, 54 + pk * 16, 27 + pk * 8);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawAccepted(ctx, t) {
    const k = E.outBack(M.inv(T_WIDE + 0.05, T_WIDE + 0.4, t), 1.6) * (1 - M.smooth(4.5, 4.8, t));
    if (k <= 0.001) return;
    const w = 470, h = 70, x = 1390, y = M.lerp(-90, 40, k);
    ctx.save();
    card(ctx, x, y, w, h, 35);
    ctx.beginPath(); ctx.arc(x + 36, y + 35, 18, 0, M.TAU); ctx.fillStyle = '#2BB673'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 28, y + 35); ctx.lineTo(x + 34, y + 41); ctx.lineTo(x + 45, y + 29); ctx.stroke();
    txt(ctx, '已接单', x + 66, y + 44, 22, INK, { weight: 800 });
    txt(ctx, '火星 · 乌托邦平原 · 鱼 × 1', x + 150, y + 43, 17, INK2, { weight: 500 });
    ctx.restore();
  }
  function drawCountdown(ctx, t) {
    if (t < T_COUNT - 0.05 || t > T_IGN + 0.25) return;
    const n = t < 4.5 ? 3 : t < 4.8 ? 2 : t < T_IGN ? 1 : 0;
    const t0 = n === 3 ? T_COUNT : n === 2 ? 4.5 : n === 1 ? 4.8 : T_IGN;
    const k = E.outBack(M.inv(t0, t0 + 0.16, t), 2.4);
    const cx = 380, cy = 360;
    const fade = n === 0 ? 1 - E.inQuad(M.inv(T_IGN + 0.02, T_IGN + 0.22, t)) : 1;
    ctx.save();
    ctx.globalAlpha = fade * M.clamp(M.inv(T_COUNT - 0.05, T_COUNT + 0.05, t));
    // ring
    ctx.translate(cx, cy);
    ctx.save();
    ctx.shadowColor = 'rgba(46,36,14,0.2)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 10;
    ctx.beginPath(); ctx.arc(0, 0, 112, 0, M.TAU); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.restore();
    const prog = M.clamp((t - T_COUNT) / (T_IGN - T_COUNT));
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.strokeStyle = LINE;
    ctx.beginPath(); ctx.arc(0, 0, 92, 0, M.TAU); ctx.stroke();
    ctx.strokeStyle = n === 0 ? RED : ACC;
    ctx.beginPath(); ctx.arc(0, 0, 92, -Math.PI / 2, -Math.PI / 2 + M.TAU * prog); ctx.stroke();
    const pop = n === 0 ? 1 + 0.5 * M.inv(T_IGN, T_IGN + 0.22, t) : 1;
    ctx.scale((0.6 + 0.4 * k) * pop, (0.6 + 0.4 * k) * pop);
    if (n > 0) txt(ctx, String(n), 0, 40, 116, INK, { weight: 800, align: 'center', noFake: true });
    else txt(ctx, '出发', 0, 22, 62, RED, { weight: 800, align: 'center' });
    ctx.restore();
  }

  // --------------------------------------------------- shot: close-up -----
  function drawClose(ctx, t, start) {
    const tl = t - T_CLOSE;
    // soft-focus gallery behind (scaled up)
    ctx.save();
    ctx.drawImage(galleryBlur, 0, 0, galleryBlur.width, galleryBlur.height, -1500, -1150, galleryBlur.width * 2 * 2.3, galleryBlur.height * 2 * 2.3);
    ctx.restore();
    // the notification, out of focus, top right
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.drawImage(notifBlur, 1340, -40, notifBlur.width * 2.4, notifBlur.height * 2.4);
    ctx.restore();
    // vignette for intimacy
    // warm bokeh from the track lights
    for (let i = 0; i < 9; i++) {
      const bx = 120 + PEL.hash(i, 31) * 1700 - tl * 12, by = 40 + PEL.hash(i, 32) * 380;
      const br = 30 + PEL.hash(i, 33) * 60;
      const bg = ctx.createRadialGradient(bx, by, br * 0.6, bx, by, br);
      bg.addColorStop(0, 'rgba(255,240,205,0.22)');
      bg.addColorStop(0.85, 'rgba(255,240,205,0.16)');
      bg.addColorStop(1, 'rgba(255,240,205,0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, M.TAU); ctx.fill();
    }
    C.vignette(ctx, 0.3, '60,40,20', 0.35);
    // tiny push-in during the stare
    const s = 2.9 * (1 + 0.05 * E.inOutSine(M.clamp(tl / 1.2)));
    const HCx = 690, HCy = 610;
    const o = { crank: crankFor(t, start), helmet: 'delivery', bike: 'ebike', box: true, fish: null, eye: 'half', look: [0.25, 0.05], s };
    // twitch tics + micro jitter
    const tic = Math.max(M.pulse(t, 2.14, 0.045), M.pulse(t, 2.27, 0.04) * 0.9, M.pulse(t, 2.58, 0.05) * 0.8);
    o.blink = 0.55 + 0.4 * tic;
    o.headTilt = 0.02 * tic + (t > 2.75 ? 0.06 * M.smooth(2.75, 3.0, t) : 0);
    o.x = HCx - 74 * o.s + (tic > 0.1 ? (PEL.noise(t * 80, 4) - 0.5) * 6 : 0);
    o.y = HCy + 396 * o.s;
    if (t > 2.8) { o.eye = 'closed'; }
    const info = modernPelican(ctx, o, { ow: 3 });
    const eye = PEL.pelican.toScreen(o, info.eye);
    // twitch marks
    if (tic > 0.15) {
      ctx.save();
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.globalAlpha = tic;
      for (const [a, r0] of [[-2.2, 46], [-1.75, 50], [-1.3, 46]]) {
        ctx.beginPath();
        ctx.moveTo(eye[0] + Math.cos(a) * r0, eye[1] + Math.sin(a) * r0);
        ctx.lineTo(eye[0] + Math.cos(a) * (r0 + 18), eye[1] + Math.sin(a) * (r0 + 18));
        ctx.stroke();
      }
      ctx.restore();
    }
    // the single sweat drop
    const dk = M.inv(2.36, 2.98, t);
    if (dk > 0) {
      const p0 = PEL.pelican.toScreen(o, [74 - 15, -396 + 4]);
      const slide = E.inQuad(M.inv(0.18, 1, dk));
      const px = p0[0] - slide * 14, py = p0[1] + slide * 120;
      const pop = E.outBack(Math.min(1, dk * 4), 2.5);
      const stretch = 1 + slide * 0.25;
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(pop * 1.35, pop * 1.35 * stretch);
      const drop = G.spline([[0, -26], [9, -6], [12, 6], [6, 14], [-6, 14], [-12, 6], [-9, -6]], 5, true);
      C.path(ctx, drop);
      ctx.fillStyle = '#A9DDF7';
      ctx.fill();
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(-4, 2, 3, 5.5, 0.3, 0, M.TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  // ------------------------------------------------------ shot: space -----
  function marsPos(t) {
    const k = E.inOutCubic(M.inv(T_SPACE, 7.2, t));
    return { x: M.lerp(1740, 1770, k), y: M.lerp(250, 175, k), r: M.lerp(150, 300, k) + (t - T_SPACE) * 3 };
  }
  function drawSpace(ctx, t, start) {
    const ts = t - T_SPACE;
    ctx.fillStyle = '#05070F';
    ctx.fillRect(0, 0, W, H);
    // nebula with slow drift
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.drawImage(nebula, -ts * 6, -ts * 3, W + 40, H + 30);
    ctx.restore();
    ctx.drawImage(starFar, -60 - ts * 9, -40 - ts * 5);
    // twinkling stars with depth
    for (const s of STARS) {
      const x = ((s.x - ts * 28 * s.z) % (W + 300) + W + 300) % (W + 300) - 150;
      const y = ((s.y - ts * 14 * s.z + (1 - Math.exp(-ts * 2)) * 260 * s.z) % (H + 300) + H + 300) % (H + 300) - 150;
      const tw0 = 0.55 + 0.45 * Math.sin(t * s.f + s.ph);
      ctx.globalAlpha = tw0 * (0.5 + 0.5 * s.z);
      ctx.fillStyle = s.warm ? '#FFE3C4' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x, y, s.r * (0.7 + 0.3 * tw0), 0, M.TAU);
      ctx.fill();
      if (s.r > 2.1) {
        ctx.globalAlpha *= 0.6;
        ctx.fillRect(x - s.r * 4 * tw0, y - 0.6, s.r * 8 * tw0, 1.2);
        ctx.fillRect(x - 0.6, y - s.r * 4 * tw0, 1.2, s.r * 8 * tw0);
      }
    }
    ctx.globalAlpha = 1;
    // Earth sinking away
    const ey = M.lerp(470, 1200, E.inOutCubic(M.inv(T_SPACE + 0.1, 7.4, t)));
    if (ey < H + 60) ctx.drawImage(earth, 0, ey - EARTH.top);
    // Mars
    const mp = marsPos(t);
    const sc = mp.r / MARS_R;
    ctx.save();
    ctx.translate(mp.x, mp.y);
    ctx.rotate(ts * 0.01);
    ctx.drawImage(mars, -mars.width / 2 * sc, -mars.height / 2 * sc, mars.width * sc, mars.height * sc);
    ctx.restore();
    // the rocket pelican, shrinking toward Mars
    const k = E.outCubic(M.inv(T_SPACE, 7.0, t));
    const late = M.clamp((t - 7.0) / 4.4);
    const px = M.lerp(860, 1432, k) + late * 62, py = M.lerp(730, 596, k) - late * 50;
    const s = Math.exp(M.lerp(Math.log(0.62), Math.log(0.092), k)) * (1 - late * 0.16);
    const rot = M.lerp(-0.8, -0.86, k);
    // exhaust trail
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const trail = [];
    for (let i = 0; i <= 24; i++) {
      const tt = t - i * 0.05;
      if (tt < T_SPACE) break;
      const kk = E.outCubic(M.inv(T_SPACE, 7.0, tt)), ll = M.clamp((tt - 7.0) / 4.4);
      trail.push([M.lerp(860, 1432, kk) + ll * 62, M.lerp(730, 596, kk) - ll * 50]);
    }
    const nozzle = (q) => { const c = Math.cos(rot), sn = Math.sin(rot); return [q[0] + (-330 * c + 222 * sn) * s, q[1] + (-330 * sn - 222 * c) * s]; };
    for (let i = 1; i < trail.length; i++) {
      const a = nozzle(trail[i - 1]), b = nozzle(trail[i]);
      ctx.strokeStyle = `rgba(255,190,90,${0.5 * (1 - i / trail.length)})`;
      ctx.lineWidth = Math.max(1.2, 30 * s * (1 - i / trail.length));
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    ctx.restore();
    const o = { x: px, y: py, s, rot, tAbs: start + t, crank: crankFor(t, start) + t * 3, wheel: t * 9, helmet: 'delivery', bike: 'ebike', box: true, fish: null, eye: 'half', look: [0.5, -0.3] };
    drawRocketPelican(ctx, t, o, 0);
    // end card
    drawEndCard(ctx, t);
  }

  function drawEndCard(ctx, t) {
    if (t < T_CARD) return;
    const CX = 830;
    // gentle dark scrim for legibility
    const sk = M.smooth(T_CARD, T_CARD + 0.8, t);
    const g = ctx.createRadialGradient(CX, 520, 100, CX, 520, 900);
    g.addColorStop(0, `rgba(5,7,15,${0.45 * sk})`);
    g.addColorStop(1, 'rgba(5,7,15,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // title — brush reveal, character by character
    const title = '鹈鹕骑车六千年';
    const size = 168;
    ctx.save();
    ctx.font = `400 ${size}px ${PEL.T.FONTS.brush}`;
    ctx.letterSpacing = '6px';
    const tw0 = ctx.measureText(title).width;
    ctx.letterSpacing = '0px';
    const chars = [...title];
    let xx = CX - tw0 / 2;
    for (let i = 0; i < chars.length; i++) {
      ctx.font = `400 ${size}px ${PEL.T.FONTS.brush}`;
      const cw = ctx.measureText(chars[i]).width + 6;
      const k = E.outCubic(M.inv(T_CARD + 0.1 + i * 0.09, T_CARD + 0.55 + i * 0.09, t));
      if (k > 0) {
        ctx.save();
        ctx.globalAlpha = k;
        ctx.beginPath();
        ctx.rect(xx - 10, 230, (cw + 20) * Math.min(1, k * 1.3), 260);
        ctx.clip();
        const gg = ctx.createLinearGradient(0, 300, 0, 440);
        gg.addColorStop(0, '#FFF8E8');
        gg.addColorStop(1, '#F3C96E');
        ctx.shadowColor = 'rgba(255,190,100,0.45)';
        ctx.shadowBlur = 34;
        ctx.fillStyle = gg;
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(chars[i], xx, 430 + (1 - k) * 14);
        ctx.restore();
      }
      xx += cw;
    }
    ctx.restore();
    // subtitle
    const ks = E.outCubic(M.inv(7.35, 7.95, t));
    if (ks > 0) {
      ctx.save();
      ctx.globalAlpha = ks;
      txt(ctx, '一份迟到了六千年的外卖', CX, 512 + (1 - ks) * 10, 40, 'rgba(255,246,228,0.9)', { font: 'serif', weight: 400, align: 'center', spacing: 12 });
      ctx.restore();
    }
    // divider with a fish
    const kd = E.inOutCubic(M.inv(7.7, 8.3, t));
    if (kd > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(243,201,110,0.6)';
      ctx.lineWidth = 1.5;
      const half = 300 * kd;
      ctx.beginPath(); ctx.moveTo(CX - 34, 566); ctx.lineTo(CX - 34 - half, 566); ctx.moveTo(CX + 34, 566); ctx.lineTo(CX + 34 + half, 566); ctx.stroke();
      ctx.globalAlpha = kd;
      ctx.fillStyle = '#F3C96E';
      ctx.translate(CX, 566);
      C.path(ctx, G.spline([[-20, 0], [-6, -9], [10, -5], [15, 0], [10, 5], [-6, 8]], 5, true));
      ctx.fill();
      C.path(ctx, [[13, 0], [24, -9], [21, 0], [24, 9]]);
      ctx.fill();
      ctx.restore();
    }
    // stats row with count-up
    const kst = M.inv(7.95, 8.75, t);
    if (kst > 0) {
      const a = E.outCubic(Math.min(1, kst * 2));
      const cu = E.outCubic(kst);
      const items = [['配送时长', String(Math.round(6026 * cu)), ' 年'], ['准时率', '0', '%'], ['好评率', String(Math.round(80 * cu)), '%']];
      ctx.save();
      ctx.globalAlpha = a;
      // measure
      const parts = items.map(([l, v, u]) => {
        const wl = tw(ctx, l + ' ', 26, 500), wv = tw(ctx, '6026', 40, 800), wu = tw(ctx, u, 26, 600);
        return { l, v, u, wl, wv: l === '配送时长' ? wv : tw(ctx, l === '准时率' ? '0' : '80', 40, 800), wu };
      });
      const sep = 64;
      const total = parts.reduce((s, p) => s + p.wl + p.wv + p.wu, 0) + sep * 2;
      let x = CX - total / 2;
      const y = 648 + (1 - a) * 10;
      parts.forEach((p, i) => {
        txt(ctx, p.l + ' ', x, y, 26, 'rgba(255,246,228,0.72)', { weight: 500 });
        x += p.wl;
        txt(ctx, p.v, x + (i === 0 ? p.wv - tw(ctx, p.v, 40, 800) : 0), y + 2, 40, i === 1 ? '#FF7A7E' : ACC, { weight: 800, noFake: true });
        x += p.wv;
        txt(ctx, p.u, x, y, 26, 'rgba(255,246,228,0.85)', { weight: 600 });
        x += p.wu;
        if (i < 2) {
          ctx.fillStyle = 'rgba(255,246,228,0.3)';
          ctx.fillRect(x + sep / 2 - 1, y - 30, 2, 36);
          x += sep;
        }
      });
      ctx.restore();
    }
    // next order line
    const kn = E.outCubic(M.inv(8.5, 9.1, t));
    if (kn > 0) {
      ctx.save();
      ctx.globalAlpha = kn;
      const s1 = '下一单：火星 · 2126', s2 = '（未完待续）';
      const w1 = tw(ctx, s1, 26, 500), w2 = tw(ctx, s2, 26, 400);
      const x0 = CX - (w1 + w2 + 34) / 2;
      const pk = 0.5 + 0.5 * Math.sin(t * 6);
      ctx.fillStyle = `rgba(229,72,77,${0.25 + pk * 0.25})`;
      ctx.beginPath(); ctx.arc(x0 + 9, 731, 9 + pk * 3, 0, M.TAU); ctx.fill();
      ctx.fillStyle = '#E5484D';
      ctx.beginPath(); ctx.arc(x0 + 9, 731, 6, 0, M.TAU); ctx.fill();
      txt(ctx, s1, x0 + 34, 740, 26, 'rgba(255,246,228,0.9)', { weight: 500 });
      txt(ctx, s2, x0 + 34 + w1, 740, 26, 'rgba(255,246,228,0.55)');
      ctx.restore();
    }
    // credits
    const kc = E.outCubic(M.inv(9.0, 9.6, t));
    if (kc > 0) {
      ctx.save();
      ctx.globalAlpha = kc;
      txt(ctx, '故事 · 画面 · 音乐：Claude ｜ 纯代码绘制，零素材', W / 2, 1010, 19, 'rgba(255,246,228,0.5)', { align: 'center', spacing: 4 });
      ctx.restore();
    }
  }

  // ------------------------------------------------------------- scene ----
  PEL.scene({
    id: 'finale',
    year: 2026,
    place: '下一单',
    placeEn: 'Next Order',
    hud: false,
    transitionIn: 'flash',
    init() {
      buildGallery();
      buildNotif();
      buildMars();
      buildEarth();
      buildSpace();
    },
    render(ctx, t) {
      const start = this.start;
      ctx.save();
      if (t < T_CLOSE || (t >= T_WIDE && t < T_SPACE)) drawWide(ctx, t, start);
      else if (t < T_WIDE) drawClose(ctx, t, start);
      else drawSpace(ctx, t, start);
      // quick dip from the ascent into space
      if (t > T_SPACE - 0.1 && t < T_SPACE + 0.2) {
        const k = t < T_SPACE ? M.inv(T_SPACE - 0.1, T_SPACE, t) : 1 - M.inv(T_SPACE, T_SPACE + 0.2, t);
        ctx.fillStyle = `rgba(5,7,15,${k * 0.85})`;
        ctx.fillRect(0, 0, W, H);
      }
      // ignition flash
      if (t > T_IGN - 0.02 && t < T_IGN + 0.25) {
        ctx.fillStyle = `rgba(255,244,214,${0.55 * (1 - M.inv(T_IGN, T_IGN + 0.25, t))})`;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    },
    cues: [
      { t: 0.6, sfx: 'ding' },
      { t: 2.14, sfx: 'pluck', gain: 0.3 },
      { t: 2.4, sfx: 'pluck', gain: 0.2 },
      { t: 3.05, sfx: 'swish', gain: 0.3 },
      { t: 3.3, sfx: 'pop' },
      { t: 3.6, sfx: 'clang' },
      { t: 3.9, sfx: 'bell' },
      { t: 4.2, sfx: 'beep', gain: 0.6 },
      { t: 4.5, sfx: 'beep', gain: 0.6 },
      { t: 4.8, sfx: 'beep', gain: 0.6 },
      { t: 5.1, sfx: 'rocket' },
      { t: 5.45, sfx: 'crash', gain: 0.35 },
      { t: 5.5, sfx: 'whoosh' },
      { t: 6.7, sfx: 'chime', gain: 0.7 },
      { t: 8.0, sfx: 'sparkle', gain: 0.4 },
    ],
  });
})();
