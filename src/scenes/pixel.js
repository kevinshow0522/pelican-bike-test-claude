// ============================================================================
// pixel — 1987 · an ORIGINAL 8-bit console game, "PELICAN DELIVERY".
// Everything is drawn into a 480×270 canvas in a 16-colour sunset palette,
// on integer pixels only (cached art is quantized to the palette), then
// blown up 4× nearest-neighbour with CRT scanlines + vignette.
// The pelican sprite is generated from the rig by 4×4 majority vote (no AA),
// then outlined / shaded by hand-written pixel rules; wheels are pixel-drawn.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const LW = 480, LH = 270, SC = 4, GY = 210, AX = 205;
  const HEX = ['#120d24', '#2e1f4f', '#5b2f6d', '#a53d68', '#e56450', '#f6a04d', '#ffd77a', '#fff6dc',
    '#74cde0', '#2f78b0', '#1c3f70', '#8c4a2f', '#c97c48', '#6f6a86', '#b8b2cc', '#6cbf4e'];
  const RGB = HEX.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const K = {};
  const RF = { willReadFrequently: true };
  let START = 177.6;

  // ------------------------------------------------------------ timing ----
  // grabbing the power-up pauses the game for exactly one pedal cycle (1.2 s),
  // so after the pause the crank is back in phase with the film.
  const FZ0 = 3.6, FZ1 = 4.8;
  const gT = (t) => (t < FZ0 ? t : t < FZ1 ? FZ0 : t - (FZ1 - FZ0));
  const SPEED = 100; // world px per game-second
  const DXK = [[0.7, 0], [1.8, 10], [3.0, 4], [5.4, 26], [7.7, 0]];
  const dxAt = (g) => Math.round(M.keys(g, DXK, E.inOutSine));
  const JUMPS = [[0.6, 1.8, 40], [2.0, 2.4, 14], [2.4, 3.0, 30], [3.25, 3.95, 26], [5.4, 5.85, 14]];
  function jumpY(g) {
    for (const [a, b, h] of JUMPS) if (g > a && g < b) { const u = (g - a) / (b - a); return Math.round(-4 * h * u * (1 - u)); }
    return 0;
  }
  const camAt = (g) => Math.round(SPEED * g);
  const pWX = (g) => camAt(g) + AX + dxAt(g); // player (rig origin) in world px

  // ------------------------------------------------------- pixel helpers ---
  function nearest(r, g, b) {
    let best = 0, bd = 1e9;
    for (let i = 0; i < 16; i++) {
      const [R, G2, B] = RGB[i], d = (r - R) * (r - R) * 0.9 + (g - G2) * (g - G2) * 1.2 + (b - B) * (b - B) * 0.7;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  // snap a freely drawn canvas to the palette with hard alpha
  function quantize(c) {
    const x = c.getContext('2d', RF), img = x.getImageData(0, 0, c.width, c.height), d = img.data;
    for (let k = 0; k < d.length; k += 4) {
      if (d[k + 3] < 128) { d[k + 3] = 0; continue; }
      const i = nearest(d[k], d[k + 1], d[k + 2]);
      d[k] = RGB[i][0]; d[k + 1] = RGB[i][1]; d[k + 2] = RGB[i][2]; d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  // ASCII pixel art: '.' transparent, hex digit = palette index
  function art(rows, flipX) {
    const h = rows.length, w = rows[0].length, c = C.make(w, h), x = c.getContext('2d', RF);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const ch = rows[j][flipX ? w - 1 - i : i];
      if (ch === '.' || ch === ' ') continue;
      x.fillStyle = HEX[parseInt(ch, 16)];
      x.fillRect(i, j, 1, 1);
    }
    return c;
  }
  const px = (x, X, Y, w, h, ci) => { x.fillStyle = HEX[ci]; x.fillRect(X | 0, Y | 0, w, h); };
  // hard-edged text (pixel font on an 8 px grid, or a CJK font for the dialog)
  const txtCache = new Map();
  function text(str, font, size, ci, shadow) {
    const key = str + '|' + font + size + ci + (shadow ? 's' : '');
    if (txtCache.has(key)) return txtCache.get(key);
    const f = `${size}px ${T.FONTS[font] || font}`;
    const m = C.make(4, 4).getContext('2d', RF);
    m.font = f;
    const w = Math.ceil(m.measureText(str).width) + 3, h = Math.ceil(size * 1.4) + 2;
    const c = C.make(w, h), x = c.getContext('2d', RF);
    x.font = f;
    x.textBaseline = 'top';
    x.fillStyle = '#fff';
    x.fillText(str, 1, 1);
    const img = x.getImageData(0, 0, w, h), d = img.data;
    const on = new Uint8Array(w * h);
    for (let k = 0; k < w * h; k++) on[k] = d[k * 4 + 3] > 120 ? 1 : 0;
    for (let k = 0; k < w * h; k++) {
      const X = k % w, Y = (k / w) | 0;
      let ci2 = -1;
      if (on[k]) ci2 = ci;
      else if (shadow && X > 0 && Y > 0 && on[k - w - 1]) ci2 = 0;
      if (ci2 < 0) { d[k * 4 + 3] = 0; continue; }
      d[k * 4] = RGB[ci2][0]; d[k * 4 + 1] = RGB[ci2][1]; d[k * 4 + 2] = RGB[ci2][2]; d[k * 4 + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    txtCache.set(key, c);
    return c;
  }
  function drawText(L, str, X, Y, o = {}) {
    const c = text(str, o.font || 'pixel', o.size || 8, o.ci == null ? 7 : o.ci, o.shadow !== false);
    const xx = o.align === 'center' ? Math.round(X - c.width / 2) : o.align === 'right' ? Math.round(X - c.width) : Math.round(X);
    L.drawImage(c, xx - 1, Math.round(Y) - 1);
    return c.width;
  }

  // ------------------------------------------------- the pelican sprite ---
  const SPW = 150, SPH = 124, SOX = 60, SOY = 116; // sprite size; rig origin inside it
  const ROLE_PAL = {
    body: 7, bodyShade: 14, tail: 14, wing: 14, wingtip: 1, featherLine: 13, neck: 7, head: 7, crest: 6,
    beak: 6, beakLine: 5, beakTip: 5, pouch: 5, pouchLine: 12, thigh: 7, thighFar: 14, leg: 5, legFar: 4, foot: 5, footFar: 4,
    eyeWhite: 7, pupil: 0, glint: 7, lid: 7, eyeLine: 0, frame: 3, crank: 13, crankFar: 2, pedal: 0, pedalFar: 0,
    chainring: 13, chain: 2, bar: 13, saddle: 1, bell: 6, fish: 15,
  };
  const GROUP = {
    body: 'W', bodyShade: 'W', tail: 'W', neck: 'W', head: 'W', crest: 'W', thigh: 'W', wing: 'G', wingtip: 'G', featherLine: 'G',
    beak: 'B', beakLine: 'B', beakTip: 'B', pouch: 'P', pouchLine: 'P', fish: 'F', leg: 'L', foot: 'L', legFar: 'L', footFar: 'L', thighFar: 'L',
    eyeWhite: 'E', pupil: 'E', glint: 'E', lid: 'E', eyeLine: 'E',
  };
  const SKIP = { tire: 1, rim: 1, spoke: 1, hub: 1, glass: 1, glassRim: 1 };
  const THIN = { featherLine: 1, beakLine: 1, pouchLine: 1 };
  const INNER = { W: 1, B: 1, P: 1, G: 1, F: 1 };
  const FLASH = { 7: 6, 14: 8, 5: 4, 6: 7, 3: 9 };
  function buildPelican(opts) {
    const S = 4, hi = C.make(SPW * S, SPH * S), hx = hi.getContext('2d', RF);
    const { parts, info } = PEL.pelican.parts(opts);
    hx.translate(SOX * S, SOY * S);
    hx.lineCap = 'round';
    hx.lineJoin = 'round';
    const idOf = new Map(), roles = [0];
    let id = 0;
    for (const p of parts) {
      if (SKIP[p.role]) continue;
      id++;
      const r = (id * 7 + 3) & 255, g = (250 - id * 5) & 255, b = (id * 53 + 11) & 255;
      idOf.set((r << 16) | (g << 8) | b, id);
      roles[id] = p.role;
      const col = `rgb(${r},${g},${b})`;
      if (p.fill) { C.path(hx, p.pts, true); hx.fillStyle = col; hx.fill(); }
      else { C.path(hx, p.pts, !!p.closed); hx.strokeStyle = col; hx.lineWidth = THIN[p.role] ? p.w * 1.6 : Math.max(p.w, 4.6); hx.stroke(); }
    }
    const d = hx.getImageData(0, 0, SPW * S, SPH * S).data;
    const N = SPW * SPH, idm = new Int16Array(N), cnt = new Int16Array(id + 2);
    for (let y = 0; y < SPH; y++) for (let x = 0; x < SPW; x++) {
      let opq = 0, best = 0, bc = 0;
      cnt.fill(0);
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
        const k = ((y * S + j) * SPW * S + (x * S + i)) * 4;
        if (d[k + 3] < 128) continue;
        opq++;
        if (d[k + 3] === 255) {
          const v = idOf.get((d[k] << 16) | (d[k + 1] << 8) | d[k + 2]);
          if (v) { cnt[v]++; if (cnt[v] > bc || (cnt[v] === bc && v > best)) { bc = cnt[v]; best = v; } }
        }
      }
      idm[y * SPW + x] = opq >= 7 ? (best || -1) : 0;
    }
    for (let pass = 0; pass < 3; pass++) for (let k = 0; k < N; k++) if (idm[k] === -1) {
      for (const nb of [k - 1, k + 1, k - SPW, k + SPW]) if (nb >= 0 && nb < N && idm[nb] > 0) { idm[k] = idm[nb]; break; }
    }
    for (let k = 0; k < N; k++) if (idm[k] < 0) idm[k] = 0;
    const grp = (k) => (k >= 0 && k < N && idm[k] > 0 ? GROUP[roles[idm[k]]] || 'K' : null);
    const out = new Int8Array(N).fill(-1);
    for (let k = 0; k < N; k++) {
      if (!idm[k]) continue;
      const role = roles[idm[k]], g = grp(k);
      let c = ROLE_PAL[role] != null ? ROLE_PAL[role] : 13;
      let line = false;
      if (INNER[g]) for (const nb of [k - 1, k + 1, k - SPW, k + SPW]) {
        const g2 = grp(nb);
        if (g2 && g2 !== g && INNER[g2] && idm[nb] < idm[k]) line = true;
      }
      if (line) c = 1;
      else {
        const up = grp(k - SPW), dn = grp(k + SPW);
        if (g === 'W' && dn !== 'W' && c === 7) c = 14;
        else if (g === 'B' && up !== 'B') c = 7;
        else if (g === 'P' && dn !== 'P') c = 4;
        else if (g === 'G' && dn !== 'G' && c === 14) c = 13;
        else if (role === 'frame' && up !== 'K') c = 4;
      }
      out[k] = c;
    }
    // the eye: a clean 2×2 white with a 1-px pupil (unless closed)
    const ex = Math.round(SOX + info.eye[0] / 4), ey = Math.round(SOY + info.eye[1] / 4);
    if (opts.eye !== 'closed' && opts.eye !== 'happy') {
      out[ey * SPW + ex] = 0; out[ey * SPW + ex - 1] = 7; out[(ey - 1) * SPW + ex] = 7; out[(ey - 1) * SPW + ex - 1] = 7;
    } else {
      out[ey * SPW + ex] = 0; out[ey * SPW + ex - 1] = 0; out[(ey - 1) * SPW + ex] = 7; out[(ey - 1) * SPW + ex - 1] = 7;
    }
    // outer outline
    for (let k = 0; k < N; k++) {
      if (out[k] >= 0) continue;
      const x = k % SPW;
      if ((x > 0 && out[k - 1] >= 0) || (x < SPW - 1 && out[k + 1] >= 0) || (k >= SPW && out[k - SPW] >= 0) || (k + SPW < N && out[k + SPW] >= 0)) out[k] = -2;
    }
    const mk = (flash) => {
      const c = C.make(SPW, SPH), x = c.getContext('2d', RF);
      // wheels first (behind the bird + frame)
      x.drawImage(wheels(opts.frame, info), 0, 0);
      const img = x.getImageData(0, 0, SPW, SPH), dd = img.data;
      for (let k = 0; k < N; k++) {
        let ci = out[k] === -2 ? 0 : out[k];
        if (ci < 0) continue;
        if (flash && FLASH[ci] != null) ci = FLASH[ci];
        dd[k * 4] = RGB[ci][0]; dd[k * 4 + 1] = RGB[ci][1]; dd[k * 4 + 2] = RGB[ci][2]; dd[k * 4 + 3] = 255;
      }
      x.putImageData(img, 0, 0);
      return c;
    };
    return { n: mk(false), f: mk(true), info };
  }
  // pixel wheels: dark tyre, light rim, 4 spokes turned by the crank frame
  function wheels(frame, info) {
    const c = C.make(SPW, SPH), x = c.getContext('2d', RF);
    const img = x.createImageData(SPW, SPH), d = img.data;
    const set = (i, j, ci) => { const k = (j * SPW + i) * 4; d[k] = RGB[ci][0]; d[k + 1] = RGB[ci][1]; d[k + 2] = RGB[ci][2]; d[k + 3] = 255; };
    const a0 = (frame * Math.PI) / 6;
    for (const hub of [info.bike.rearHub, info.bike.frontHub]) {
      const cx = SOX + hub[0] / 4, cy = SOY + hub[1] / 4, R = 19.6;
      for (let j = Math.floor(cy - R - 1); j <= cy + R + 1; j++) for (let i = Math.floor(cx - R - 1); i <= cx + R + 1; i++) {
        const dx = i + 0.5 - cx, dy = j + 0.5 - cy, r = Math.hypot(dx, dy);
        if (r >= R) continue;
        if (r >= 17.3) { set(i, j, r > 18.6 ? 0 : 1); continue; }
        if (r >= 16.1) { set(i, j, 14); continue; }
        if (r >= 15.3) { set(i, j, 0); continue; }
        if (r < 1.8) { set(i, j, 14); continue; }
        let on = false;
        for (let m = 0; m < 4; m++) {
          const a = a0 + (m * Math.PI) / 2;
          if (Math.abs(-Math.sin(a) * dx + Math.cos(a) * dy) < 0.6) on = true;
        }
        if (on) set(i, j, 13);
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  // outline any opaque art with the palette's ink (P0)
  function outline(c) {
    const x = c.getContext('2d', RF), w = c.width, h = c.height, img = x.getImageData(0, 0, w, h), d = img.data;
    const op = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] === 255 && !(d[(j * w + i) * 4] === RGB[0][0] && d[(j * w + i) * 4 + 2] === RGB[0][2]);
    const add = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if (d[(j * w + i) * 4 + 3]) continue;
      if (op(i - 1, j) || op(i + 1, j) || op(i, j - 1) || op(i, j + 1)) add.push(j * w + i);
    }
    for (const k of add) { d[k * 4] = RGB[0][0]; d[k * 4 + 1] = RGB[0][1]; d[k * 4 + 2] = RGB[0][2]; d[k * 4 + 3] = 255; }
    x.putImageData(img, 0, 0);
    return c;
  }
  const sprite = (w, h, fn, ol = true) => { const c = C.make(w, h), x = c.getContext('2d', RF); fn(x); quantize(c); return ol ? outline(c) : c; };

  // ---------------------------------------------------------- the world ---
  function buildSky() {
    const c = C.make(LW, 152), x = c.getContext('2d', RF);
    const bands = [[0, 1], [38, 2], [70, 3], [98, 4], [122, 5], [140, 6]];
    for (let y = 0; y < 152; y++) {
      let ci = 1, nx = null, dist = 99;
      for (let b = 0; b < bands.length; b++) if (y >= bands[b][0]) { ci = bands[b][1]; nx = bands[b + 1]; }
      if (nx) dist = nx[0] - y;
      for (let i = 0; i < LW; i++) {
        let cc = ci;
        // ordered dither into the next band
        if (dist <= 4 && ((i + y) % 2 === 0) && (dist <= 2 || (i % 4 === 0))) cc = nx[1];
        x.fillStyle = HEX[cc];
        x.fillRect(i, y, 1, 1);
      }
    }
    // stars in the violet top
    const r = PEL.rng(7);
    for (let i = 0; i < 40; i++) px(x, r() * LW, r() * 34, 1, 1, r() < 0.3 ? 6 : 14);
    // the setting sun, striped like every 1987 sunset
    const sx = 336, sy = 150, R = 36;
    for (let j = sy - R; j < sy; j++) for (let i = sx - R - 6; i <= sx + R + 6; i++) {
      const d = Math.hypot(i + 0.5 - sx, j + 0.5 - sy);
      const rowFromBottom = sy - j;
      const gap = [3, 4, 8, 9, 14, 20].includes(rowFromBottom) || (rowFromBottom < 13 && rowFromBottom % 5 === 3);
      if (d < R && !gap) px(x, i, j, 1, 1, d < R - 3 && j < sy - 18 ? 7 : 6);
      else if (d >= R && d < R + 5 && (i + j) % 2 === 0) px(x, i, j, 1, 1, 6);
    }
    return c;
  }
  function buildSea() {
    const c = C.make(LW, 60), x = c.getContext('2d', RF), r = PEL.rng(9);
    for (let j = 0; j < 60; j++) {
      px(x, 0, j, LW, 1, j < 3 ? 8 : j < 26 ? 9 : 10);
      if (j > 22 && j < 30 && j % 2 === 0) for (let i = j % 4; i < LW; i += 4) px(x, i, j, 1, 1, 9);
    }
    for (let i = 0; i < 150; i++) { const j = 4 + Math.floor(r() * 40); px(x, r() * LW, j, 2 + Math.floor(r() * 5), 1, j < 24 ? 8 : 9); }
    return c;
  }
  // far headland with the lighthouse + an island (parallax 0.12)
  function buildFar() {
    const c = C.make(640, 120), x = c.getContext('2d', RF);
    x.translate(0, 40);
    // headland rocks (y=0 ↔ screen 100)
    x.fillStyle = HEX[2];
    x.beginPath(); x.moveTo(-10, 80); x.lineTo(-10, 40); x.lineTo(20, 34); x.lineTo(46, 26); x.lineTo(96, 24); x.lineTo(128, 32); x.lineTo(160, 44); x.lineTo(190, 52); x.lineTo(210, 80); x.fill();
    x.fillStyle = HEX[1];
    x.beginPath(); x.moveTo(60, 80); x.lineTo(96, 24); x.lineTo(128, 32); x.lineTo(160, 44); x.lineTo(190, 52); x.lineTo(210, 80); x.fill();
    // keeper's cottage
    px(x, 104, 16, 18, 10, 2); px(x, 104, 16, 18, 2, 1);
    x.fillStyle = HEX[1]; x.beginPath(); x.moveTo(102, 16); x.lineTo(113, 8); x.lineTo(124, 16); x.fill();
    px(x, 108, 19, 3, 3, 6); px(x, 116, 19, 3, 3, 6);
    // lighthouse: white tower, red bands, lit lantern
    x.fillStyle = HEX[7];
    x.beginPath(); x.moveTo(74, 25); x.lineTo(76, -18); x.lineTo(86, -18); x.lineTo(88, 25); x.fill();
    px(x, 75, 12, 13, 5, 3); px(x, 76, -2, 10, 5, 3);
    px(x, 74, -20, 14, 3, 0); px(x, 77, -27, 8, 7, 6); px(x, 76, -28, 10, 2, 0); px(x, 78, -32, 6, 4, 0);
    px(x, 86, 0, 2, 25, 14);
    // island far right
    x.fillStyle = HEX[2];
    x.beginPath(); x.moveTo(470, 54); x.lineTo(500, 44); x.lineTo(540, 46); x.lineTo(580, 54); x.fill();
    quantize(c);
    K.lamp = [81, 16];
    return c;
  }
  // the seaside town at dusk (parallax 0.3)
  function buildTown() {
    const w = 820, h = 100, c = C.make(w, h), x = c.getContext('2d', RF), r = PEL.rng(1987);
    // y = h ↔ screen 190
    let X = -10;
    while (X < w) {
      const bw = r.int(18, 40), bh = r.int(22, 56), y0 = h - bh;
      const church = r() < 0.08;
      px(x, X, y0, bw, bh, 2);
      px(x, X + bw - 2, y0, 2, bh, 3); // sunset rim light on the sun side
      if (r() < 0.6) { // gable
        x.fillStyle = HEX[1];
        x.beginPath(); x.moveTo(X - 2, y0 + 1); x.lineTo(X + bw / 2, y0 - r.int(8, 14)); x.lineTo(X + bw + 2, y0 + 1); x.fill();
      } else { px(x, X - 1, y0 - 2, bw + 2, 3, 1); px(x, X + 4, y0 - 7, 4, 6, 1); }
      if (church) {
        px(x, X + bw / 2 - 5, y0 - 34, 10, 34, 2); px(x, X + bw / 2 + 3, y0 - 34, 2, 34, 3);
        x.fillStyle = HEX[1]; x.beginPath(); x.moveTo(X + bw / 2 - 6, y0 - 34); x.lineTo(X + bw / 2, y0 - 50); x.lineTo(X + bw / 2 + 6, y0 - 34); x.fill();
        px(x, X + bw / 2 - 2, y0 - 28, 4, 5, 6);
      }
      for (let wy = y0 + 5; wy < h - 6; wy += 8) for (let wx = X + 3; wx < X + bw - 5; wx += 7) {
        const k = r();
        if (k < 0.45) px(x, wx, wy, 3, 4, k < 0.15 ? 5 : 6);
        else px(x, wx, wy, 3, 4, 1);
      }
      X += bw + r.int(-2, 6);
    }
    px(x, 0, h - 5, w, 5, 1);
    for (let i = 0; i < w; i += 6) px(x, i, h - 5, 4, 1, 2);
    quantize(c);
    return c;
  }
  // the promenade: railing, lamps, palms, benches (parallax 0.6)
  function buildMid() {
    const w = 1140, h = 80, c = C.make(w, h), x = c.getContext('2d', RF), r = PEL.rng(55);
    // y = h ↔ screen 210 (top of the ground)
    px(x, 0, h - 14, w, 14, 13);
    for (let i = 0; i < w; i += 12) { px(x, i, h - 14, 1, 14, 1); px(x, i + 1, h - 14, 10, 1, 14); }
    px(x, 0, h - 8, w, 1, 1);
    // railing
    px(x, 0, h - 26, w, 2, 14); px(x, 0, h - 24, w, 1, 1);
    for (let i = 0; i < w; i += 8) px(x, i, h - 24, 1, 10, 1);
    for (let i = 3; i < w; i += 8) px(x, i, h - 20, 2, 2, 13);
    let X = 20;
    while (X < w) {
      const k = r();
      if (k < 0.45) { // street lamp
        px(x, X, h - 66, 2, 52, 1); px(x, X - 2, h - 18, 6, 4, 1);
        px(x, X - 4, h - 70, 10, 2, 0); px(x, X - 3, h - 68, 8, 5, 6); px(x, X - 2, h - 67, 6, 3, 7); px(x, X - 3, h - 63, 8, 1, 0);
        for (let a = 0; a < 18; a++) { const ang = (a / 18) * M.TAU; const xx = Math.round(X + 1 + Math.cos(ang) * 8), yy = Math.round(h - 66 + Math.sin(ang) * 6); if ((xx + yy) % 2 === 0) px(x, xx, yy, 1, 1, 6); }
      } else if (k < 0.8) { // palm, back-lit
        const hh = r.int(48, 64), lean = r.range(-0.25, 0.25);
        for (let j = 0; j < hh; j++) { const xx = X + Math.round(Math.sin(j / hh * 1.6) * lean * 18); px(x, xx, h - 14 - j, 3, 1, j % 3 ? 1 : 2); }
        const tx = X + Math.round(Math.sin(1.6) * lean * 18) + 1, ty = h - 14 - hh;
        for (const [dx, dy, L] of [[-1, 0.2, 14], [1, 0.25, 15], [-1, -0.5, 10], [1, -0.45, 11], [0.3, -1, 8], [-0.6, 0.7, 10], [0.7, 0.8, 9]]) {
          for (let s = 0; s < L; s++) { const xx = Math.round(tx + dx * s), yy = Math.round(ty + dy * s + (s * s) / (L * 1.6)); px(x, xx, yy, 2, 2, 1); }
        }
        px(x, tx - 1, ty, 3, 3, 11);
      } else { // bench
        px(x, X, h - 22, 16, 2, 11); px(x, X, h - 19, 16, 2, 12); px(x, X + 1, h - 17, 2, 3, 1); px(x, X + 13, h - 17, 2, 3, 1);
      }
      X += r.int(44, 90);
    }
    quantize(c);
    return c;
  }
  function buildClouds() {
    const r = PEL.rng(31), out = [];
    for (let k = 0; k < 5; k++) {
      const w = r.int(40, 80), h = r.int(10, 18);
      out.push(sprite(w + 4, h + 4, (x) => {
        for (let i = 0; i < 7; i++) {
          const cx = 4 + r() * (w - 8), cy = h * 0.55 + r.range(-2, 2), rr = r.range(h * 0.35, h * 0.62);
          x.fillStyle = HEX[3]; x.beginPath(); x.arc(cx, cy, rr, 0, M.TAU); x.fill();
        }
        // sunset light on the undersides
        x.globalCompositeOperation = 'source-atop';
        x.fillStyle = HEX[4]; x.fillRect(0, h * 0.62, w + 4, 3);
        x.fillStyle = HEX[6]; x.fillRect(0, h * 0.62 + 3, w + 4, 6);
        x.fillStyle = HEX[2]; x.fillRect(0, 0, w + 4, h * 0.3);
      }, false));
    }
    return out;
  }
  // tiles
  function buildTiles() {
    const r = PEL.rng(3);
    const top = sprite(16, 16, (x) => {
      px(x, 0, 0, 16, 1, 7); px(x, 0, 1, 16, 2, 14); px(x, 0, 3, 16, 1, 13); px(x, 0, 4, 16, 1, 0);
      px(x, 0, 5, 16, 11, 11);
      for (let j = 0; j < 3; j++) {
        const off = j % 2 ? 4 : 0;
        for (let i = -8; i < 16; i += 8) { px(x, i + off, 5 + j * 4, 7, 3, 12); px(x, i + off, 5 + j * 4, 7, 1, 5); }
      }
    }, false);
    const stone = [0, 1].map((v) => sprite(16, 16, (x) => {
      px(x, 0, 0, 16, 16, 1);
      for (const [a, b, w, h] of v ? [[0, 0, 9, 7], [10, 0, 6, 7], [0, 8, 5, 8], [6, 8, 10, 8]] : [[0, 0, 6, 8], [7, 0, 9, 8], [0, 9, 10, 7], [11, 9, 5, 7]]) {
        px(x, a, b, w, h, 13); px(x, a, b, w, 1, 14); px(x, a, b, 1, h, 14);
        if (r() < 0.4) px(x, a + 2 + r.int(0, w - 4), b + 2 + r.int(0, h - 4), 1, 2, 1);
      }
      if (v) { px(x, 1, 7, 3, 1, 15); px(x, 2, 6, 1, 1, 15); }
    }, false));
    const plank = sprite(16, 8, (x) => {
      px(x, 0, 0, 16, 1, 0); px(x, 0, 1, 16, 1, 6); px(x, 0, 2, 16, 3, 12); px(x, 0, 5, 16, 1, 11); px(x, 0, 6, 16, 1, 1); px(x, 15, 1, 1, 5, 11);
      px(x, 4, 3, 1, 1, 11); px(x, 11, 2, 1, 1, 11);
    }, false);
    const slab = (n) => sprite(n * 16, 10, (x) => {
      px(x, 0, 0, n * 16, 8, 13); px(x, 0, 0, n * 16, 2, 14); px(x, 0, 7, n * 16, 1, 1);
      for (let i = 16; i < n * 16; i += 16) px(x, i, 2, 1, 5, 1);
      for (let i = 2; i < n * 16 - 2; i += r.int(5, 11)) px(x, i, 0, r.int(2, 4), 1, 15);
      px(x, 5, 8, 1, 2, 15); px(x, n * 16 - 9, 8, 1, 2, 15);
    }, true);
    return { top, stone, plank, slab3: slab(3), slab4: slab(4) };
  }
  function buildCoins() {
    return [1, 0.62, 0.16, -0.62].map((sx) => sprite(14, 10, (x) => {
      x.translate(7, 5);
      x.scale(sx || 0.16, 1);
      x.fillStyle = HEX[6];
      x.beginPath(); x.ellipse(-1, 0, 4.6, 3.2, 0, 0, M.TAU); x.fill();
      x.beginPath(); x.moveTo(2.5, 0); x.lineTo(6.2, -3.2); x.lineTo(6.2, 3.2); x.fill();
      x.fillStyle = HEX[5]; x.fillRect(-5, 1, 8, 2);
      if (Math.abs(sx) > 0.5) { x.fillStyle = HEX[0]; x.fillRect(-4, -1.5, 1.2, 1.2); x.fillStyle = HEX[7]; x.fillRect(-2, -2.6, 3, 1); }
    }));
  }
  const CRAB = [
    ['..00........00..', '.0440......0440.', '.04450....05440.', '..0440.00.0440..', '...0..0770..0...', '....04444440....', '...0455445540...', '..044444444440..', '...0444444440...', '..0.0.0..0.0.0..', '.0..0..0..0..0..'],
    ['..00........00..', '.0440......0440.', '.04450....05440.', '..0440.00.0440..', '...0..0770..0...', '....04444440....', '...0455445540...', '..044444444440..', '...0444444440...', '...0.0.00.0.0...', '...0..0..0..0...'],
    ['................', '................', '................', '................', '................', '................', '................', '.00..........00.', '0440000000000440', '0455445544554450', '.00000000000000.'],
  ];
  function buildGull() {
    return [0, 1].map((f) => sprite(44, 26, (x) => {
      x.translate(1, 1);
      x.scale(1.8, 1.8);
      x.fillStyle = HEX[14];
      if (f === 0) { x.beginPath(); x.moveTo(9, 7); x.lineTo(4, 1); x.lineTo(1, 0); x.lineTo(8, 4); x.lineTo(14, 6); x.fill(); x.beginPath(); x.moveTo(12, 7); x.lineTo(18, 1); x.lineTo(22, 0); x.lineTo(15, 5); x.fill(); }
      else { x.beginPath(); x.moveTo(9, 7); x.lineTo(3, 12); x.lineTo(1, 13); x.lineTo(8, 9); x.fill(); x.beginPath(); x.moveTo(13, 7); x.lineTo(19, 12); x.lineTo(22, 13); x.lineTo(15, 8); x.fill(); }
      x.fillStyle = HEX[7]; x.beginPath(); x.ellipse(11, 7.5, 7, 2.6, 0, 0, M.TAU); x.fill();
      x.beginPath(); x.arc(4.5, 6.5, 2.4, 0, M.TAU); x.fill();
      x.fillStyle = HEX[5]; x.fillRect(0, 6, 2.5, 1.4);
      x.fillStyle = HEX[13]; x.fillRect(16, 6, 3, 3);
      x.fillStyle = HEX[0]; x.fillRect(4, 5.2, 1, 1);
      x.fillStyle = HEX[4]; x.fillRect(4, 8, 1.2, 1);
    }));
  }
  function buildCan() {
    return sprite(11, 16, (x) => {
      px(x, 4, 1, 2, 2, 13); px(x, 3, 3, 5, 2, 14);
      px(x, 2, 5, 7, 10, 8); px(x, 3, 5, 1, 10, 7); px(x, 7, 5, 1, 10, 9);
      px(x, 2, 8, 7, 4, 7); px(x, 5, 8, 1, 4, 15); px(x, 4, 9, 3, 2, 15);
      px(x, 6, 1, 3, 1, 8);
    });
  }
  function buildSign(lit) {
    return sprite(96, 56, (x) => {
      px(x, 14, 22, 4, 34, 11); px(x, 14, 22, 1, 34, 12); px(x, 78, 22, 4, 34, 11); px(x, 78, 22, 1, 34, 12);
      px(x, 2, 10, 92, 26, 12);
      for (let j = 13; j < 34; j += 5) px(x, 3, j, 90, 1, 11);
      px(x, 2, 10, 92, 1, 6);
      // parcel on top
      px(x, 40, 1, 16, 9, 12); px(x, 40, 1, 16, 2, 5); px(x, 47, 1, 2, 9, 6);
      // lanterns
      for (const lx of [0, 88]) { px(x, lx + 3, 36, 1, 3, 0); px(x, lx + 1, 39, 6, 7, lit ? 6 : 2); px(x, lx + 2, 40, 4, 5, lit ? 7 : 1); }
      const a = text('DELIVERY', 'pixel', 8, 7, false), b = text('CHECKPOINT', 'pixel', 8, 6, false);
      x.drawImage(a, 48 - Math.round(a.width / 2), 13);
      x.drawImage(b, 48 - Math.round(b.width / 2), 24);
    });
  }
  const NOTE = ['..00', '..070', '..0.0', '..0..', '000..', '0770.', '000..'];
  const BANG = ['.000.', '07470', '07470', '07470', '07770', '07470', '.000.'];

  // ------------------------------------------------------------- level ----
  const LV = {};
  function buildLevel() {
    const c = pWX(1.2);
    LV.pitL = Math.floor((c - 16) / 16) * 16;
    LV.pitR = LV.pitL + 32;
    LV.coins = [0.95, 1.2, 1.45, 2.62, 2.78].map((g) => ({ g, x: pWX(g) + 58, y: GY + jumpY(g) - 92 }));
    LV.crabX = pWX(2.4) + 30 - 8;
    LV.can = { x: pWX(3.6) + 56, y: GY + jumpY(3.6) - 96 };
    LV.plat1 = { x: LV.pitL - 16, y: 118 };
    LV.plat2 = { x: pWX(3.0) + 170, y: 136 };
    LV.sign = pWX(5.4) + 44;
    LV.boardL = Math.ceil((LV.sign + 70) / 16) * 16;
    LV.boardR = LV.boardL + 1200;
  }
  const crab1X = (g) => LV.crabX + Math.max(0, 2.4 - g) * 10;

  function water(L, sx, y0, w, g) {
    const ph = Math.floor(g * 6);
    px(L, sx, y0, w, LH - y0, 10);
    px(L, sx, y0 + 1, w, 3, 9);
    for (let i = 0; i < w; i++) if (((sx + i + ph) & 7) < 4) px(L, sx + i, y0, 1, 1, 8);
    for (let i = 0; i < w; i += 5) if (PEL.hash(sx + i + 999, ph >> 1, 3) < 0.3) px(L, sx + i, y0 + 6 + ((i * 7) % 20), 3, 1, 9);
  }
  function drawWorld(L, t) {
    const g = gT(t), cam = camAt(g);
    const fr = Math.floor(g * 8);
    L.drawImage(K.sky, 0, 0);
    L.drawImage(K.sea, 0, 150);
    // glitter on the sea under the sun
    for (let j = 152; j < 190; j += 2) {
      const span = 34 - (j - 150) * 0.35;
      for (let n = 0; n < 2; n++) {
        const h = PEL.hash(j, fr >> 1, n);
        px(L, 336 - span + h * span * 2, j, 2 + Math.floor(h * 5), 1, h < 0.5 ? 6 : 7);
      }
    }
    // drifting clouds (sunset lit from below)
    const cy = [22, 48, 66, 34, 84];
    K.clouds.forEach((cl, i) => {
      const X = Math.round((((i * 137 + 60 - g * (2 + i) - cam * 0.05) % 640) + 640) % 640) - 110;
      L.drawImage(cl, X, cy[i]);
    });
    // background gulls
    for (let i = 0; i < 3; i++) {
      const X = Math.round((((520 - g * (14 + i * 5) - i * 170 - cam * 0.08) % 600) + 600) % 600) - 60;
      const Y = Math.round(58 + i * 16 + Math.sin(g * 2 + i) * 3);
      const f = (Math.floor(g * 5 + i) & 1);
      if (f) { px(L, X, Y, 2, 1, 1); px(L, X + 2, Y + 1, 2, 1, 1); px(L, X + 4, Y, 2, 1, 1); }
      else { px(L, X, Y + 1, 1, 1, 1); px(L, X + 1, Y, 2, 1, 1); px(L, X + 3, Y + 1, 1, 1, 1); px(L, X + 4, Y, 2, 1, 1); px(L, X + 6, Y + 1, 1, 1, 1); }
    }
    // headland + lighthouse, and its turning beam (dithered light)
    const fx = -Math.round(cam * 0.12) - 20;
    L.drawImage(K.far, fx, 60);
    const ph = g * 1.7, cb = Math.cos(ph), dir = cb > 0 ? 1 : -1, len = Math.round(150 * Math.abs(cb));
    const lx = fx + K.lamp[0], ly = 60 + K.lamp[1];
    if (Math.abs(cb) > 0.12) for (let i = 4; i < len; i++) {
      const hh = Math.floor(1 + i * 0.09);
      for (let yy = -hh; yy <= hh; yy++) { const X = lx + dir * i, Y = ly + yy; if (((X + Y) & 1) === 0 && Y < 150) px(L, X, Y, 1, 1, i < 30 ? 7 : 6); }
    }
    if (Math.abs(cb) > 0.9) px(L, lx - 2, ly - 2, 5, 5, 7);
    L.drawImage(K.town, -Math.round(cam * 0.3) - 10, 90);
    L.drawImage(K.mid, -Math.round(cam * 0.6) - 20, 130);
    // floating stone ledges with decor coins and a pacing crab
    L.drawImage(K.tiles.slab4, LV.plat1.x - cam, LV.plat1.y);
    for (let i = 0; i < 3; i++) L.drawImage(K.coins[(fr + i) & 3], LV.plat1.x - cam + 10 + i * 18, LV.plat1.y - 13 + (((fr >> 1) + i) & 1));
    L.drawImage(K.tiles.slab3, LV.plat2.x - cam, LV.plat2.y);
    const c2 = Math.round(LV.plat2.x + 16 + Math.sin(g * 1.3) * 14) - cam;
    L.drawImage(K.crab[(fr >> 1) & 1], c2, LV.plat2.y - 11);
    // delivery checkpoint
    const reached = t >= 6.6;
    L.drawImage(K.sign[reached && Math.floor(t * 5) % 2 === 0 ? 1 : 0], LV.sign - cam - 48, GY - 56);
    // ground: promenade bricks over sea-wall stone, a water pit, then a boardwalk
    for (let col = Math.floor(cam / 16) * 16 - 16; col < cam + LW + 16; col += 16) {
      const sx = col - cam;
      if (col >= LV.pitL && col < LV.pitR) {
        px(L, sx, GY, 16, 16, 1);
        px(L, sx, GY, 16, 2, 0);
        water(L, sx, GY + 16, 16, g);
      } else if (col >= LV.boardL && col < LV.boardR) {
        px(L, sx, GY + 8, 16, 8, 10);
        water(L, sx, GY + 14, 16, g);
        L.drawImage(K.tiles.plank, sx, GY);
        if (((col - LV.boardL) / 16) % 3 === 0) { px(L, sx + 5, GY + 7, 4, LH, 11); px(L, sx + 5, GY + 7, 1, LH, 12); px(L, sx + 4, GY + 20, 6, 1, 1); }
      } else {
        L.drawImage(K.tiles.top, sx, GY);
        for (let r = 1; r < 4; r++) L.drawImage(K.tiles.stone[PEL.hash(col, r, 5) < 0.75 ? 0 : 1], sx, GY + r * 16);
      }
    }
    px(L, LV.pitL - cam - 1, GY, 1, LH - GY, 0);
    px(L, LV.pitR - cam, GY, 1, LH - GY, 0);
    px(L, LV.boardL - cam - 1, GY, 1, LH - GY, 0);
    // fish coins along the jumps
    LV.coins.forEach((c, i) => {
      const sx = c.x - cam, sy = c.y;
      if (g < c.g) L.drawImage(K.coins[(fr + i) & 3], sx - 7, sy - 5 + ((fr >> 2) & 1));
      else if (g < c.g + 0.55) {
        const k = (g - c.g) / 0.55;
        drawText(L, '100', sx, sy - 10 - k * 14, { align: 'center', ci: 6 });
        if (k < 0.35) { px(L, sx - 5, sy, 3, 1, 7); px(L, sx + 3, sy, 3, 1, 7); px(L, sx, sy - 5, 1, 3, 7); px(L, sx, sy + 3, 1, 3, 7); }
      }
    });
    // the air-freshener power-up, sparkling
    if (g < FZ0) {
      const sx = LV.can.x - cam, sy = LV.can.y + Math.round(Math.sin(g * 4) * 2);
      L.drawImage(K.can, sx - 5, sy - 8);
      for (let i = 0; i < 3; i++) {
        const a = g * 3 + (i * M.TAU) / 3, X = Math.round(sx + Math.cos(a) * 10), Y = Math.round(sy + Math.sin(a) * 9);
        if (((fr + i) & 1) === 0) { px(L, X - 1, Y, 3, 1, 7); px(L, X, Y - 1, 1, 3, 7); } else px(L, X, Y, 1, 1, 6);
      }
    }
    // the crab: walks in, gets stomped, flips off the screen
    if (g < 2.4) L.drawImage(K.crab[(fr >> 1) & 1], Math.round(crab1X(g)) - cam, GY - 11);
    else if (g < 2.62) {
      L.drawImage(K.crab[2], LV.crabX - cam, GY - 11);
      drawText(L, '200', LV.crabX - cam + 8, GY - 26 - (g - 2.4) * 40, { align: 'center', ci: 7 });
    } else if (g < 3.6) {
      const u = g - 2.62, Y = Math.round(GY - 12 - 70 * u + 260 * u * u);
      L.save();
      L.translate(LV.crabX - cam + 6 - Math.round(u * 20), Y);
      L.scale(1, -1);
      L.drawImage(K.crab[0], 0, -11);
      L.restore();
    }
    drawPelican(L, t, g);
    // the seagull goes for the fish
    if (t > 4.8 && t < 6.4) {
      const tgt = [AX + dxAt(gT(5.4)) + 50, GY - 98];
      const p = t < 5.4 ? M.keys(t, [[4.8, [500, 22]], [5.4, tgt]], E.inQuad) : M.keys(t, [[5.4, tgt], [6.4, [-40, 26]]], E.outQuad);
      const f = t > 5.1 && t < 5.5 ? 0 : Math.floor(t * 11) & 1;
      L.drawImage(K.gull[f], Math.round(p[0]) - 8, Math.round(p[1]) - 13);
      if (t > 5.42 && t < 5.75) drawText(L, '?', Math.round(p[0]) + 6, Math.round(p[1]) - 18, { ci: 7 });
    }
    if (t > 5.45 && t < 7.4) { // a lost feather
      const u = t - 5.45, X = Math.round(AX + 40 - u * 10 + Math.sin(u * 5) * 6), Y = Math.round(GY - 100 + u * 50);
      px(L, X, Y, 1, 5, 7); px(L, X + 1, Y + 1, 1, 3, 14); px(L, X, Y + 5, 1, 1, 13);
    }
    // stage clear
    if (t >= 6.6 && t < 7.8) {
      const r = PEL.rng(66);
      for (let i = 0; i < 26; i++) {
        const u = t - 6.6, X = Math.round(LV.sign - cam + r.range(-50, 50) + Math.sin(u * 4 + i) * 4), Y = Math.round(GY - 60 - r.range(10, 40) + u * r.range(40, 90));
        px(L, X, Y, 2, 2, [6, 4, 8, 15, 7, 3][i % 6]);
      }
    }
    // HUD (8 px grid)
    const nC = LV.coins.filter((c) => g >= c.g).length;
    const bonus = t >= 6.6 ? Math.min(5000, Math.floor((t - 6.6) * 8) * 500) : 0;
    const score = 6000 + nC * 100 + (g >= 2.4 ? 200 : 0) + (g >= FZ0 ? 1000 : 0) + bonus;
    const time = Math.max(0, 39 - Math.max(0, Math.floor(g)));
    drawText(L, `SCORE ${String(score).padStart(6, '0')}  FISH×1  1987  TIME ${String(time).padStart(3, '0')}`, 16, 10, { ci: 7 });
    // item-get dialog while the game is paused
    if (t >= FZ0 + 0.04 && t < FZ1 - 0.06) {
      px(L, 120, 44, 240, 54, 0); px(L, 121, 45, 238, 52, 7); px(L, 122, 46, 236, 50, 10);
      L.drawImage(K.can, 132, 60);
      const s1 = T.typed('获得：空气清新剂', t, FZ0 + 0.1, 24), s2 = T.typed('鱼的新鲜度', t, FZ0 + 0.5, 24);
      if (s1) drawText(L, s1, 152, 50, { font: 'fun', size: 16, ci: 7 });
      if (s2) { const w = drawText(L, s2, 152, 72, { font: 'fun', size: 16, ci: 7 }); if (t > FZ0 + 0.75) drawText(L, '+0.5%', 152 + w + 4, 76, { ci: 6 }); }
      if (t > FZ0 + 0.85 && Math.floor(t * 4) % 2 === 0) { px(L, 346, 88, 7, 1, 6); px(L, 347, 89, 5, 1, 6); px(L, 348, 90, 3, 1, 6); px(L, 349, 91, 1, 1, 6); }
    }
    if (t >= 6.6 && t < 9.05) {
      const s = T.typed('STAGE 1987 CLEAR!', t, 6.6, 40);
      drawText(L, s, 104, 52, { size: 16, ci: 6 });
      if (t >= 7.35) drawText(L, 'NEXT: 2025', 240, 78, { size: 16, ci: 7, align: 'center' });
    }
  }
  function drawPelican(L, t, g) {
    const crank = PEL.crankAt(START + g);
    const k = Math.floor((((crank % M.TAU) + M.TAU) % M.TAU) / (M.TAU / 3)) % 3;
    const frozen = t >= FZ0 && t < FZ1;
    const pose = t > 5.15 && t < 5.8 ? 'duck' : frozen || (t > 6.6 && t < 7.0) || (t > 7.2 && t < 7.6) ? 'happy' : 'ride';
    const S = K.pel[pose][k];
    const sx = AX + dxAt(g) - SOX, sy = GY + jumpY(g) - SOY;
    L.drawImage(frozen && Math.floor(t * 12) % 2 === 0 ? S.f : S.n, sx, sy);
    const P = (pt) => [Math.round(sx + SOX + pt[0] / 4), Math.round(sy + SOY + pt[1] / 4)];
    // stink (it is a 6000-year-old fish) — sparkles instead while the freshener works
    const pc = P(S.info.pouchCenter);
    if (frozen) {
      for (let i = 0; i < 4; i++) {
        const a = t * 5 + i * 1.6, X = pc[0] + Math.round(Math.cos(a) * 16), Y = pc[1] - 8 + Math.round(Math.sin(a) * 8);
        if (((Math.floor(t * 10) + i) & 1) === 0) { px(L, X - 1, Y, 3, 1, 7); px(L, X, Y - 1, 1, 3, 7); } else px(L, X, Y, 1, 1, 6);
      }
    } else if (t < FZ0 || t > 4.95) {
      for (let s = 0; s < 3; s++) {
        const bx = pc[0] - 10 + s * 9;
        for (let j = 0; j < 7; j++) {
          const yy = pc[1] - 14 - j - ((Math.floor(g * 8) + s * 3) % 4);
          const xx = bx + Math.round(Math.sin((j + g * 8 + s) * 0.9) * 1.5);
          if (j !== 3) px(L, xx, yy, 1, 1, 15);
        }
      }
    }
    // the bell, rung in 8 bits
    if (t > 7.2 && t < 7.75) {
      const b = P(S.info.bike.bell), u = t - 7.2, on = Math.floor(u * 12) % 2 === 0;
      px(L, b[0] - 1, b[1] - 3, 3, 1, on ? 7 : 6); px(L, b[0], b[1] - 4, 1, 3, on ? 7 : 6);
      for (const [dx, dy] of [[-6, -6], [6, -7], [8, 0]]) if (on) px(L, b[0] + dx, b[1] + dy, 1, 1, 7); else { px(L, b[0] + dx - 1, b[1] + dy, 3, 1, 6); px(L, b[0] + dx, b[1] + dy - 1, 1, 3, 6); }
      L.drawImage(K.note, b[0] + 6, Math.round(b[1] - 14 - u * 24));
    }
    if (t > 4.95 && t < 5.22) {
      const h = P(S.info.headCenter);
      L.drawImage(K.bang, h[0] - 2, h[1] - 22);
    }
  }

  // ------------------------------------------------------------- scene ----
  PEL.scene({
    id: 'pixel',
    year: 1987,
    place: '8-bit 游戏时代',
    placeEn: 'The 8-bit Era',
    fresh: 1,
    hudDark: false,
    transitionIn: 'pixel',
    init() {
      K.sky = buildSky();
      K.sea = buildSea();
      K.far = buildFar();
      K.town = buildTown();
      K.mid = buildMid();
      K.clouds = buildClouds();
      K.tiles = buildTiles();
      K.coins = buildCoins();
      K.crab = CRAB.map((r) => art(r));
      K.gull = buildGull();
      K.can = buildCan();
      K.sign = [buildSign(false), buildSign(true)];
      K.note = art(NOTE);
      K.bang = art(BANG);
      K.pel = {};
      const poses = { ride: {}, duck: { lean: 0.5, headTilt: 0.35, eye: 'closed' }, happy: { eye: 'happy' } };
      for (const [name, o] of Object.entries(poses)) {
        K.pel[name] = [0, 1, 2].map((k) => buildPelican({ ...o, crank: ((k + 0.5) * M.TAU) / 3, frame: k, fish: 'stinky', pouch: 0.62 }));
      }
      buildLevel();
      K.lc = C.make(LW, LH);
      K.lx = K.lc.getContext('2d', RF);
      // CRT: scanlines on every low-res row + vignette
      K.crt = C.make(LW * SC, LH * SC);
      const x = K.crt.getContext('2d', RF);
      for (let y = 0; y < LH; y++) { x.fillStyle = 'rgba(0,0,0,0.26)'; x.fillRect(0, y * SC + 3, LW * SC, 1); x.fillStyle = 'rgba(0,0,0,0.07)'; x.fillRect(0, y * SC + 2, LW * SC, 1); }
      const v = x.createRadialGradient(960, 540, 420, 960, 540, 1180);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)');
      x.fillStyle = v; x.fillRect(0, 0, LW * SC, LH * SC);
    },
    render(ctx, t) {
      START = this.start;
      const L = K.lx;
      L.setTransform(1, 0, 0, 1, 0, 0);
      L.imageSmoothingEnabled = false;
      drawWorld(L, t);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(K.lc, 0, 0, LW * SC, LH * SC);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(K.crt, 0, 0);
      ctx.restore();
    },
    cues: [
      { t: 0.6, sfx: 'jump8' },
      { t: 0.95, sfx: 'coin', gain: 0.7 },
      { t: 1.2, sfx: 'coin', gain: 0.7 },
      { t: 1.45, sfx: 'coin', gain: 0.7 },
      { t: 2.0, sfx: 'jump8', gain: 0.5 },
      { t: 2.4, sfx: 'stomp8' },
      { t: 2.62, sfx: 'coin', gain: 0.7 },
      { t: 2.78, sfx: 'coin', gain: 0.7 },
      { t: 3.25, sfx: 'jump8', gain: 0.6 },
      { t: 3.6, sfx: 'powerup8' },
      { t: 5.25, sfx: 'whoosh', gain: 0.6 },
      { t: 6.6, sfx: 'chime' },
      { t: 7.2, sfx: 'bell' },
    ],
  });
})();
