// ============================================================================
// Timeline, transitions, HUD and the frame loop.
// ============================================================================
(function () {
  const { M, E, C, T, G } = PEL;
  const W = PEL.W, H = PEL.H;

  // [id, bars] — 100 BPM, 1 bar = 2.4 s. Order = chronology.
  PEL.TIMELINE = [
    ['cave', 6], ['sumer', 4], ['egypt', 4], ['greece', 4], ['pompeii', 4], ['dunhuang', 4], ['bayeux', 4],
    ['baimiao', 4], ['song', 4], ['shuimo', 4], ['gothic', 4], ['porcelain', 4], ['davinci', 4], ['persian', 4],
    ['dutch', 4], ['shadow', 4], ['hokusai', 4], ['seurat', 4], ['vangogh', 4], ['nouveau', 4], ['cubism', 4],
    ['silent', 4], ['surreal', 4], ['ink', 4], ['popart', 4], ['moon', 4], ['pixel', 4], ['app', 4],
    ['museum', 6], ['finale', 4],
  ];
  PEL.TAIL = 1.8; // seconds of hold after the last bar
  PEL.TR = 2.0; // transition length (centred on the boundary)
  PEL.TRANSITION = 'drift'; // reference form: adjacent panels, slow crisp seam
  const DRIFT = 400; // px/s the panel seam travels
  const SEAM_AT_BOUNDARY = 865; // seam x at the exact boundary (= pelican centre)

  const params = new URLSearchParams(location.search);
  const only = params.get('only'); // load a single scene (for previews)

  // ---------------------------------------------------------- loading ------
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src + '?v=' + Date.now();
      s.onload = res;
      s.onerror = () => rej(new Error('failed ' + src));
      document.head.appendChild(s);
    });
  }

  PEL.ready = (async () => {
    // load every font face declared by the CSS so canvas text never falls back
    await document.fonts.ready;
    const faces = [...document.fonts];
    await Promise.all(faces.map((f) => f.load().catch(() => null)));
    // scenes
    let t = 0;
    const timeline = [];
    for (const [id, bars] of PEL.TIMELINE) {
      timeline.push({ id, start: t, dur: bars * PEL.BAR, bars });
      t += bars * PEL.BAR;
    }
    PEL.DURATION = t + PEL.TAIL;
    PEL.slots = timeline;
    const ids = only ? only.split(',') : timeline.map((s) => s.id);
    for (const id of ids) {
      try {
        await loadScript(`src/scenes/${id}.js`);
      } catch (e) {
        console.warn('missing scene', id);
      }
    }
    // bind defs to slots
    for (const slot of timeline) {
      const def = PEL.scenes.find((s) => s.id === slot.id);
      slot.def = def || placeholder(slot.id);
      slot.def.start = slot.start;
      slot.def.dur = slot.dur;
    }
    for (const slot of timeline) {
      if (slot.def.init && (!only || ids.includes(slot.id))) {
        const tt = performance.now();
        slot.def.init({ W, H, rng: PEL.rng(hashStr(slot.id)) });
        slot.def._initMs = performance.now() - tt;
      }
    }
    return true;
  })();

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function placeholder(id) {
    return {
      id, year: 0, place: id, placeEn: id, hud: true,
      render(ctx, t) {
        ctx.fillStyle = '#333';
        ctx.fillRect(0, 0, W, H);
        T.draw(ctx, 'scene: ' + id, W / 2, 200, { size: 60, align: 'center', color: '#888' });
        PEL.pelican.draw(ctx, { tAbs: this.start + t });
      },
    };
  }

  // -------------------------------------------------------- buffers --------
  const main = document.getElementById('c');
  const mctx = main.getContext('2d');
  const bufA = C.make(W, H), actx = bufA.getContext('2d');
  const bufB = C.make(W, H), bctx = bufB.getContext('2d');
  const bufT = C.make(W, H), tctx = bufT.getContext('2d');

  function renderScene(ctx, slot, tLocal) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    try {
      slot.def.render(ctx, tLocal, slot.def);
    } catch (e) {
      console.error(slot.id, e);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#400';
      ctx.fillRect(0, 0, W, 60);
      T.draw(ctx, slot.id + ': ' + e.message, 20, 42, { size: 28, font: 'sans', color: '#fff' });
    }
    ctx.restore();
  }

  // ------------------------------------------------------ transitions ------
  const edgeNoise = [];
  for (let i = 0; i <= 54; i++) edgeNoise.push(PEL.fbm(i * 0.21, 0.5, 3, 77) - 0.5);

  const TRANS = {
    // new era slides in from the right behind a ragged paper edge
    wipe(ctx, A, B, p) {
      const e = E.inOutCubic(p);
      const x0 = W * 1.06 - e * (W * 1.12);
      ctx.drawImage(A, 0, 0);
      const poly = [];
      for (let i = 0; i <= 54; i++) {
        const y = (i / 54) * H;
        poly.push([x0 + edgeNoise[i] * 70 + Math.sin(i * 0.9) * 6, y]);
      }
      // shadow along the edge
      ctx.save();
      C.path(ctx, poly.concat([[W + 100, H], [W + 100, 0]]), true);
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 30;
      ctx.shadowOffsetX = -8;
      ctx.fillStyle = '#000';
      ctx.fill();
      ctx.restore();
      ctx.save();
      C.path(ctx, poly.concat([[W + 100, H], [W + 100, 0]]), true);
      ctx.clip();
      ctx.drawImage(B, 0, 0);
      ctx.restore();
    },
    fade(ctx, A, B, p) {
      ctx.drawImage(A, 0, 0);
      ctx.globalAlpha = E.inOutSine(p);
      ctx.drawImage(B, 0, 0);
      ctx.globalAlpha = 1;
    },
    flash(ctx, A, B, p) {
      ctx.drawImage(p < 0.5 ? A : B, 0, 0);
      ctx.fillStyle = `rgba(255,250,235,${M.pulse(p, 0.5, 0.5)})`;
      ctx.fillRect(0, 0, W, H);
    },
    // silent-film iris closes on the pelican, next scene opens from black
    iris(ctx, A, B, p) {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      const c = [PEL.ANCHOR.x + 60, PEL.ANCHOR.y - 260];
      if (p < 0.55) {
        const r = M.lerp(1300, 0, E.inCubic(p / 0.55));
        ctx.save();
        ctx.beginPath();
        ctx.arc(c[0], c[1], r, 0, M.TAU);
        ctx.clip();
        ctx.drawImage(A, 0, 0);
        ctx.restore();
      } else {
        ctx.globalAlpha = E.outQuad((p - 0.55) / 0.45);
        ctx.drawImage(B, 0, 0);
        ctx.globalAlpha = 1;
      }
    },
    // B opens as an iris from black (used when entering a silent film)
    irisIn(ctx, A, B, p) {
      if (p < 0.4) {
        ctx.drawImage(A, 0, 0);
        ctx.fillStyle = `rgba(0,0,0,${E.inQuad(p / 0.4)})`;
        ctx.fillRect(0, 0, W, H);
      } else {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, W, H);
        const c = [PEL.ANCHOR.x + 60, PEL.ANCHOR.y - 260];
        const r = M.lerp(0, 1300, E.inOutCubic((p - 0.4) / 0.6));
        ctx.save();
        ctx.beginPath();
        ctx.arc(c[0], c[1], r, 0, M.TAU);
        ctx.clip();
        ctx.drawImage(B, 0, 0);
        ctx.restore();
      }
    },
    pixel(ctx, A, B, p) {
      const src = p < 0.5 ? A : B;
      const k = p < 0.5 ? p / 0.5 : (1 - p) / 0.5;
      const block = Math.max(1, Math.round(E.inQuad(k) * 60));
      if (block <= 1) {
        ctx.drawImage(src, 0, 0);
        return;
      }
      const w = Math.ceil(W / block), h = Math.ceil(H / block);
      tctx.imageSmoothingEnabled = true;
      tctx.clearRect(0, 0, w, h);
      tctx.drawImage(src, 0, 0, w, h);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bufT, 0, 0, w, h, 0, 0, w * block, h * block);
      ctx.imageSmoothingEnabled = true;
    },
    // analog TV: roll + static
    tv(ctx, A, B, p) {
      const src = p < 0.5 ? A : B;
      const k = M.pulse(p, 0.5, 0.5);
      const roll = (k * k * H * 0.6) | 0;
      ctx.drawImage(src, 0, -roll);
      ctx.drawImage(src, 0, H - roll);
      C.noiseOverlay(ctx, p * 7, k * 0.9, 'source-over');
      ctx.fillStyle = `rgba(255,255,255,${k * 0.25})`;
      for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
    },
    // B bleeds in through an ink blot centred on the pelican
    ink(ctx, A, B, p) {
      ctx.drawImage(A, 0, 0);
      const c = [PEL.ANCHOR.x + 20, PEL.ANCHOR.y - 220];
      const R = E.inOutCubic(p) * 1500;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * M.TAU;
        const r = R * (0.82 + 0.3 * PEL.fbm(Math.cos(a) * 1.5 + 4, Math.sin(a) * 1.5 + 4, 3, 5));
        const x = c[0] + Math.cos(a) * r, y = c[1] + Math.sin(a) * r;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(B, 0, 0);
      ctx.restore();
    },
    cut(ctx, A, B, p) {
      ctx.drawImage(p < 0.5 ? A : B, 0, 0);
    },
  };

  // ---------------------------------------------------------- flow -------
  // "One continuous take": the next era seeps in from the direction of travel
  // through a wide, soft, organic seam (like wash soaking into paper). The seam
  // crosses the pelican around the boundary, so the bird changes medium
  // gradually from beak to tail. Flavoured seams for the pixel / TV eras.
  const SEAM_W = 660;
  const seams = {};
  function buildSeam(kind) {
    const c = C.make(SEAM_W, H), x = c.getContext('2d');
    const img = x.createImageData(SEAM_W, H), d = img.data;
    for (let j = 0; j < H; j++) {
      const warp = (PEL.fbm(j * 0.0035, 1.7, 4, 31) - 0.5) * 0.55 + (PEL.fbm(j * 0.02, 4.2, 2, 37) - 0.5) * 0.12;
      for (let i = 0; i < SEAM_W; i++) {
        let u = i / SEAM_W + warp;
        u += (PEL.fbm(i * 0.012, j * 0.012, 3, 41) - 0.5) * 0.22; // wispy fibres
        let a = M.smooth(0.18, 0.82, u);
        const k = (i + j * SEAM_W) * 4;
        d[k] = d[k + 1] = d[k + 2] = 255;
        d[k + 3] = M.clamp(a * 255, 0, 255);
      }
    }
    x.putImageData(img, 0, 0);
    if (kind === 'pixel') {
      // quantise the seam into chunky blocks with a dithered edge
      const B = 24, q = C.make(Math.ceil(SEAM_W / B), Math.ceil(H / B)), qx = q.getContext('2d');
      qx.drawImage(c, 0, 0, q.width, q.height);
      const qi = qx.getImageData(0, 0, q.width, q.height), qd = qi.data;
      for (let k = 3; k < qd.length; k += 4) {
        const n = PEL.hash(k, 9) * 0.5 + 0.25;
        qd[k] = qd[k] / 255 > n ? 255 : 0;
      }
      qx.putImageData(qi, 0, 0);
      x.clearRect(0, 0, SEAM_W, H);
      x.imageSmoothingEnabled = false;
      x.drawImage(q, 0, 0, SEAM_W, H);
    }
    if (kind === 'tv') {
      // scanline-torn seam
      const im2 = x.getImageData(0, 0, SEAM_W, H), dd = im2.data;
      for (let j = 0; j < H; j++) {
        const shift = Math.round((PEL.hash(j >> 2, 5) - 0.5) * 90);
        const row = new Uint8ClampedArray(SEAM_W);
        for (let i = 0; i < SEAM_W; i++) row[i] = dd[(i + j * SEAM_W) * 4 + 3];
        for (let i = 0; i < SEAM_W; i++) {
          const si = Math.min(SEAM_W - 1, Math.max(0, i - shift));
          dd[(i + j * SEAM_W) * 4 + 3] = (j & 3) === 0 ? row[si] * 0.6 : row[si];
        }
      }
      x.putImageData(im2, 0, 0);
    }
    return c;
  }
  const maskC = C.make(W, H), maskX = maskC.getContext('2d');
  TRANS.flow = function (ctx, A, B, p, kind) {
    const sk = kind === 'pixel' ? 'pixel' : kind === 'tv' ? 'tv' : 'soft';
    if (!seams[sk]) seams[sk] = buildSeam(sk);
    // seam travels from just off the right edge to just off the left edge
    const e = E.inOutSine(p);
    const sx = M.lerp(W + 10, -SEAM_W - 10, e);
    maskX.globalCompositeOperation = 'source-over';
    maskX.clearRect(0, 0, W, H);
    maskX.drawImage(seams[sk], sx, 0);
    maskX.fillStyle = '#fff';
    maskX.fillRect(Math.floor(sx + SEAM_W - 1), 0, W, H);
    maskX.globalCompositeOperation = 'source-in';
    maskX.drawImage(B, 0, 0);
    ctx.drawImage(A, 0, 0);
    ctx.drawImage(maskC, 0, 0);
  };

  // crisp panel seam, like two paintings butted together on one long scroll
  function drawSeam(ctx, A, B, sx) {
    ctx.drawImage(A, 0, 0);
    if (sx >= W) return;
    const x = Math.max(0, Math.round(sx));
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, 0, W - x, H);
    ctx.clip();
    ctx.drawImage(B, 0, 0);
    // soft contact shadow of the new panel's edge
    const g = ctx.createLinearGradient(x, 0, x + 26, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 26, H);
    ctx.restore();
    if (x > 0) {
      ctx.fillStyle = 'rgba(20,16,12,0.85)';
      ctx.fillRect(x - 2, 0, 3, H);
      ctx.fillStyle = 'rgba(255,246,228,0.35)';
      ctx.fillRect(x + 1, 0, 1, H);
    }
  }
  PEL.TRANS = TRANS;

  // ---------------------------------------------------------------- HUD -----
  function yearLabel(y) {
    if (y < 0) return { pre: '公元前', num: String(-y), post: '年' };
    return { pre: '公元', num: String(y), post: '年' };
  }
  function drawHUD(ctx, slot, tl, idx) {
    const d = slot.def;
    if (d.hud === false) return;
    const t0 = d.hudAt != null ? d.hudAt : 0.45;
    const a = M.smooth(t0, t0 + 0.5, tl) * (1 - M.smooth(t0 + 3.2, t0 + 3.8, tl));
    if (a <= 0.001) return;
    const prev = idx > 0 ? PEL.slots[idx - 1].def.year : d.year - 300;
    const k = E.outCubic(M.inv(t0, t0 + 1.0, tl));
    const yr = Math.round(M.lerp(prev, d.year, k));
    const lab = yearLabel(yr);
    const lift = (1 - E.outCubic(M.inv(t0, t0 + 0.6, tl))) * 26;
    const dark = d.hudDark; // dark text for light scenes
    const fg = dark ? '#1d1a16' : '#fffaf0';
    const sub = dark ? 'rgba(29,26,22,.75)' : 'rgba(255,250,240,.82)';
    const shadow = dark ? null : { color: 'rgba(0,0,0,.55)', blur: 14, y: 2 };
    ctx.save();
    ctx.globalAlpha = a;
    const x = 86 + (PEL._seamX || 0) * (slot.start <= PEL._tNow ? 1 : 0), y = H - 150 + lift;
    // frosted-glass label behind the text (legible on any art style)
    {
      ctx.font = `900 84px ${T.FONTS.serif}`;
      const yw = ctx.measureText(lab.num).width + lab.pre.length * 31 + 80;
      ctx.font = `700 38px ${T.FONTS.serif}`;
      const pw = ctx.measureText(d.place || '').width + (d.place || '').length * 3;
      ctx.font = `400 19px ${T.FONTS.serif}`;
      const ew = ctx.measureText((d.placeEn || '').toUpperCase()).width + (d.placeEn || '').length * 5;
      const bw = Math.max(yw, pw, ew) + 64, bx = x - 32, by = y - 104, bh = 252;
      tctx.clearRect(0, 0, bw + 60, bh + 60);
      tctx.drawImage(ctx.canvas, bx - 30, by - 30, bw + 60, bh + 60, 0, 0, bw + 60, bh + 60);
      ctx.save();
      PEL.roundRect(ctx, bx, by, bw, bh, 24);
      ctx.clip();
      ctx.filter = 'blur(14px)';
      ctx.drawImage(bufT, 0, 0, bw + 60, bh + 60, bx - 30, by - 30, bw + 60, bh + 60);
      ctx.filter = 'none';
      ctx.fillStyle = dark ? 'rgba(250,246,238,0.72)' : 'rgba(18,14,11,0.5)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.restore();
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.5;
      PEL.roundRect(ctx, bx + 0.75, by + 0.75, bw - 1.5, bh - 1.5, 24);
      ctx.stroke();
    }
    T.draw(ctx, lab.pre, x, y - 6, { size: 30, weight: 700, color: sub, shadow });
    const preW = lab.pre.length * 31 + 10;
    T.draw(ctx, lab.num, x + preW, y, { size: 84, weight: 900, color: fg, shadow, spacing: 2 });
    ctx.font = `900 84px ${T.FONTS.serif}`;
    ctx.letterSpacing = '2px';
    const nw = ctx.measureText(lab.num).width;
    ctx.letterSpacing = '0px';
    T.draw(ctx, lab.post, x + preW + nw + 10, y - 6, { size: 30, weight: 700, color: sub, shadow });
    ctx.fillStyle = dark ? '#b8432f' : '#e8b04a';
    ctx.fillRect(x, y + 26, 56 * E.outCubic(M.inv(t0 + 0.2, t0 + 0.9, tl)), 4);
    T.draw(ctx, d.place || '', x, y + 76, { size: 38, weight: 700, color: fg, shadow, spacing: 3 });
    T.draw(ctx, (d.placeEn || '').toUpperCase(), x, y + 114, { size: 19, weight: 400, color: sub, shadow, spacing: 5 });
    // progress rail
    const n = PEL.slots.length;
    const rx0 = W - 640, rx1 = W - 86, ry = H - 70;
    ctx.strokeStyle = dark ? 'rgba(29,26,22,.35)' : 'rgba(255,250,240,.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx0, ry);
    ctx.lineTo(rx1, ry);
    ctx.stroke();
    for (let i = 0; i < n; i++) {
      const px = M.lerp(rx0, rx1, i / (n - 1));
      ctx.fillStyle = i <= idx ? (dark ? '#b8432f' : '#e8b04a') : dark ? 'rgba(29,26,22,.35)' : 'rgba(255,250,240,.4)';
      ctx.beginPath();
      ctx.arc(px, ry, i === idx ? 6 : 3.5, 0, M.TAU);
      ctx.fill();
    }
    const px = M.lerp(rx0, rx1, (idx - 1 + k) / (n - 1));
    // tiny pelican-on-bike marker
    PEL.pelican.draw(ctx, { x: Math.max(rx0, px), y: ry - 8, s: 0.11, tAbs: slot.start + tl, fish: 'fresh' }, { palette: dark ? { body: '#1d1a16', head: '#1d1a16', neck: '#1d1a16' } : {} });
    // freshness pill
    if (d.fresh != null) {
      const fx = W - 86, fy = 70 - lift * 0.5;
      const label = typeof d.fresh === 'string' ? d.fresh : `${d.fresh}%`;
      ctx.font = `700 26px ${T.FONTS.serif}`;
      const tw = ctx.measureText('鱼的新鲜度  ' + label).width;
      const bw = tw + 120;
      ctx.fillStyle = dark ? 'rgba(255,250,240,.78)' : 'rgba(20,18,16,.55)';
      roundRect(ctx, fx - bw, fy - 34, bw, 60, 30);
      ctx.fill();
      // fish icon
      const ic = G.spline([[fx - bw + 28, fy - 4], [fx - bw + 46, fy - 16], [fx - bw + 68, fy - 6], [fx - bw + 72, fy - 4], [fx - bw + 68, fy], [fx - bw + 46, fy + 8]], 4, true);
      const fcol = typeof d.fresh === 'number' && d.fresh < 30 ? '#8fae6a' : '#7fb0d6';
      C.fill(ctx, ic, fcol);
      C.fill(ctx, [[fx - bw + 70, fy - 4], [fx - bw + 84, fy - 16], [fx - bw + 80, fy - 4], [fx - bw + 84, fy + 8]], fcol);
      T.draw(ctx, '鱼的新鲜度', fx - bw + 96, fy + 5, { size: 26, weight: 700, color: dark ? '#1d1a16' : '#fffaf0' });
      T.draw(ctx, label, fx - 28, fy + 5, { size: 26, weight: 900, color: typeof d.fresh === 'number' && d.fresh < 30 ? '#c8553d' : dark ? '#1d1a16' : '#ffe7a8', align: 'right' });
    }
    ctx.restore();
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  PEL.roundRect = roundRect;

  // ------------------------------------------------------------ frame ------
  PEL.renderAt = function (t) {
    PEL._tNow = t;
    const slots = PEL.slots;
    const half = PEL.TR / 2;
    let idx = slots.findIndex((s) => t >= s.start && t < s.start + s.dur);
    if (idx < 0) idx = t < 0 ? 0 : slots.length - 1;
    const cur = slots[idx];
    const next = slots[idx + 1];
    const prev = slots[idx - 1];
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.globalAlpha = 1;
    // inside a drifting panel seam? (the next era is a panel butted to the
    // right of the current one; the seam drifts left at DRIFT px/s and crosses
    // the pelican exactly at the scene boundary)
    let A = null, B = null, seam = W;
    const pre = (W - SEAM_AT_BOUNDARY) / DRIFT, post = SEAM_AT_BOUNDARY / DRIFT;
    if (next && t > next.start - pre) {
      A = cur; B = next;
    } else if (prev && t < cur.start + post) {
      A = prev; B = cur;
    }
    if (A) {
      seam = SEAM_AT_BOUNDARY - (t - B.start) * DRIFT;
      renderScene(actx, A, t - A.start);
      renderScene(bctx, B, t - B.start);
      drawSeam(mctx, bufA, bufB, seam);
    } else {
      renderScene(mctx, cur, t - cur.start);
    }
    PEL._seamX = A ? Math.max(0, seam) : 0;
    // HUD of the scene that owns this moment
    const hudSlot = A ? (t < B.start ? A : B) : cur;
    const hudIdx = slots.indexOf(hudSlot);
    mctx.save();
    drawHUD(mctx, hudSlot, t - hudSlot.start, hudIdx);
    mctx.restore();
    // global fade in/out
    if (t < 0.6) {
      mctx.fillStyle = `rgba(0,0,0,${1 - t / 0.6})`;
      mctx.fillRect(0, 0, W, H);
    }
    const end = PEL.DURATION;
    if (t > end - 1.2) {
      mctx.fillStyle = `rgba(0,0,0,${M.clamp((t - (end - 1.2)) / 1.2)})`;
      mctx.fillRect(0, 0, W, H);
    }
  };

  // collect sound cues (absolute seconds) for the music builder
  PEL.exportCues = function () {
    const out = [];
    for (const s of PEL.slots) {
      for (const c of s.def.cues || []) out.push({ ...c, t: +(s.start + c.t).toFixed(3), scene: s.id });
    }
    return out.sort((a, b) => a.t - b.t);
  };
  PEL.exportTimeline = () => PEL.slots.map((s) => ({ id: s.id, start: s.start, dur: s.dur, music: s.def.music || null }));

  // interactive playback when opened in a normal browser
  PEL.ready.then(() => {
    if (params.get('capture')) return;
    const t0 = parseFloat(params.get('t') || '0');
    const startWall = performance.now();
    const loop = () => {
      const t = t0 + (performance.now() - startWall) / 1000;
      PEL.renderAt(t % PEL.DURATION);
      requestAnimationFrame(loop);
    };
    loop();
  });
})();
