// ============================================================================
// 清 · 皮影戏 (1780). A Qing village shadow-puppet stage: a lamp-lit cloth screen (亮子)
// in a carved wooden frame, audience heads silhouetted below. Everything touching the screen
// is composited with 'multiply' = lamp light × dyed translucent donkey hide × cloth.
// The pelican is a jointed hide puppet on rods (签子). A 关公-style general on a red horse
// blocks the road; the pelican's front wheel knocks his (detachable!) head off, and the
// puppeteer's hand refits the wrong one: the troupe's spare pelican head.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = PEL.W, H = PEL.H, TAU = Math.PI * 2, PI = Math.PI;
  const SX0 = 150, SX1 = 1770, SY0 = 150, SY1 = 872, SW = SX1 - SX0, SH = SY1 - SY0;
  const GY = 840;
  // dyed hide, as transmission colours
  const D = {
    hide: '#f3d9a0', hide2: '#e3b56c', red: '#c8381c', red2: '#9a2412', green: '#2c7c46', green2: '#1f5c37',
    yellow: '#e8ad2a', orange: '#f08a2a', orange2: '#c8641e', black: '#2c190d', teal: '#36887a', edge: '#2a1409',
  };
  const LAMPS = [[560, 600, 780], [1010, 500, 860], [1470, 610, 780]];
  const q12 = (t) => Math.floor(t * 12) / 12;
  // integral of smoothstep, for the "stop pedalling" time warp (loses exactly 6.0 s = 5 crank turns)
  const I = (t, a, b) => {
    if (t <= a) return 0;
    if (t >= b) return t - (a + b) / 2;
    const u = (t - a) / (b - a);
    return (b - a) * (u * u * u - (u * u * u * u) / 2);
  };
  const warp = (t) => t - I(t, 1.0, 1.5) + I(t, 7.0, 7.5);
  const HIT = { x: 1110, y: 641, rot: -0.45 };
  let XHIT = 1250;
  const SG = 1.12, GX = 1540;
  let LITC, FRAME, PAV, FAR, GSTRIP, HAND, BAN1, BAN2, OFF, OFFX, PUFF;
  let HEADS = [];
  const PW = 1400;

  // ---------------------------------------------------------------- cutwork helpers
  function inPoly(poly, x, y) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  const inside = (p, x, y, m) => inPoly(p, x, y) && inPoly(p, x + m, y) && inPoly(p, x - m, y) && inPoly(p, x, y + m) && inPoly(p, x, y - m);
  function hCircle(c, x, y, r, ccw) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU, !!ccw); c.closePath(); }
  function hPoly(c, pts) { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }
  function hEll(c, x, y, rx, ry, a) { c.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * rx); c.ellipse(x, y, rx, ry, a, 0, TAU); c.closePath(); }
  const dia = (x, y, r) => [[x, y - r], [x + r, y], [x, y + r], [x - r, y]];
  // crescent (feather scale) opening toward local −y, rotated by a
  function hCres(c, x, y, r, a) {
    const ca = Math.cos(a), sa = Math.sin(a), P = (lx, ly) => [x + lx * ca - ly * sa, y + lx * sa + ly * ca];
    const pts = [];
    for (let k = 0; k <= 8; k++) { const u = (k / 8) * PI; pts.push(P(Math.cos(u) * r, Math.sin(u) * r)); }
    for (let k = 8; k >= 0; k--) { const u = (k / 8) * PI; pts.push(P(Math.cos(u) * r * 0.7, Math.sin(u) * r * 0.5 - r * 0.04)); }
    hPoly(c, pts);
  }
  function hFlower(c, x, y, r, a = 0) {
    for (let k = 0; k < 5; k++) { const b = a + (k * TAU) / 5; hEll(c, x + Math.cos(b) * r * 0.58, y + Math.sin(b) * r * 0.58, r * 0.42, r * 0.24, b); }
  }
  function hCoin(c, x, y, r) { hCircle(c, x, y, r); hPoly(c, [[x - r * 0.38, y - r * 0.38], [x + r * 0.38, y - r * 0.38], [x + r * 0.38, y + r * 0.38], [x - r * 0.38, y + r * 0.38]]); }
  // tile a cut pattern inside poly, in a frame (origin o, angle a)
  function tile(c, poly, o, a, sx, sy, m, fn) {
    const ca = Math.cos(a), sa = Math.sin(a);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [px, py] of poly) {
      const dx = px - o[0], dy = py - o[1], lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca;
      if (lx < x0) x0 = lx; if (lx > x1) x1 = lx; if (ly < y0) y0 = ly; if (ly > y1) y1 = ly;
    }
    for (let j = Math.floor(y0 / sy); j <= Math.ceil(y1 / sy); j++) {
      const off = j & 1 ? sx / 2 : 0;
      for (let i = Math.floor((x0 - off) / sx); i <= Math.ceil((x1 - off) / sx); i++) {
        const lx = i * sx + off, ly = j * sy, X = o[0] + lx * ca - ly * sa, Y = o[1] + lx * sa + ly * ca;
        if (inside(poly, X, Y, m)) fn(c, X, Y, a);
      }
    }
  }
  function alongDots(c, line, d, r, offs = [0], skip = 1) {
    const pts = G.resample(line, d);
    for (let i = skip; i < pts.length - skip; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(ang), ny = Math.cos(ang);
      for (const o of offs) hCircle(c, pts[i][0] + nx * o, pts[i][1] + ny * o, r);
    }
  }
  const midline = (tb) => { const n = tb.length / 2, o = []; for (let i = 0; i < n; i++) o.push([(tb[i][0] + tb[tb.length - 1 - i][0]) / 2, (tb[i][1] + tb[tb.length - 1 - i][1]) / 2]); return o; };
  const centroid = (p) => { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } return [x / p.length, y / p.length]; };
  const shrink = (p, k, ky = k) => { const c = centroid(p); return p.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * ky]); };
  // one hide piece: dyed fill with evenodd cut-outs, a dark cut edge
  function piece(c, pts, dye, holes, ew = 2.3) {
    if (holes) {
      c.save();
      C.path(c, pts, true);
      c.clip();
      const b = G.bounds(pts);
      c.beginPath();
      c.rect(b.x0 - 3, b.y0 - 3, b.w + 6, b.h + 6);
      holes(c);
      c.fillStyle = dye;
      c.fill('evenodd');
      c.restore();
    } else {
      C.path(c, pts, true);
      c.fillStyle = dye;
      c.fill();
    }
    if (ew) { C.path(c, pts, true); c.strokeStyle = D.edge; c.lineWidth = ew; c.stroke(); }
  }
  function rivet(c, x, y, r = 4.2) {
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = D.edge; c.lineWidth = 1.7; c.stroke();
    c.beginPath(); c.arc(x, y, 1.6, 0, TAU); c.fillStyle = D.edge; c.fill();
  }
  // control rod (签子): sharp & dark where it touches the hide, softer as it leaves the screen
  function rod(c, x0, y0, x1, y1, w = 4.6) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(34,20,10,0.95)'); g.addColorStop(0.4, 'rgba(46,30,16,0.62)'); g.addColorStop(1, 'rgba(60,40,24,0.3)');
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(60,40,24,0.10)'; c.lineWidth = w * 3.6;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = g; c.lineWidth = w;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.beginPath(); c.arc(x0, y0, 3.4, 0, TAU); c.fillStyle = D.edge; c.fill();
  }
  const signed = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; };

  // ------------------------------------------------------------ pelican puppet
  const HEADROLES = new Set(['pouch', 'pouchLine', 'crest', 'head', 'beak', 'beakLine', 'beakTip', 'eyeWhite', 'pupil', 'lid', 'eyeLine']);
  function wheel(c, P, ang) {
    const b = G.bounds(P), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, R0 = b.w / 2;
    const Ro = R0 + 6.5, Ri = R0 - 9;
    c.beginPath();
    c.moveTo(cx + Ro, cy); c.arc(cx, cy, Ro, 0, TAU, false); c.closePath();
    c.moveTo(cx + Ri, cy); c.arc(cx, cy, Ri, 0, TAU, true); c.closePath();
    const rr = (Ro + Ri) / 2;
    for (let i = 0; i < 24; i++) { const a = ang + (i / 24) * TAU; hCircle(c, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, i % 2 ? 1.6 : 2.6, true); }
    for (let i = 0; i < 8; i++) {
      const a = ang + (i / 8) * TAU + 0.2, ca = Math.cos(a), sa = Math.sin(a);
      const Q = (u, v) => [cx + ca * u - sa * v, cy + sa * u + ca * v];
      hPoly(c, [Q(9, -3.4), Q(Ri + 2, -2.4), Q(Ri + 2, 2.4), Q(9, 3.4)]);
      // a little cut diamond in each spoke
      const m = Q(Ri * 0.6, 0);
      const d = dia(m[0], m[1], 1.8);
      hPoly(c, [d[0], d[3], d[2], d[1]]);
    }
    c.moveTo(cx + 11, cy); c.arc(cx, cy, 11, 0, TAU, false); c.closePath();
    for (let k = 0; k < 5; k++) { const a = ang + (k * TAU) / 5; const x = cx + Math.cos(a) * 6.5, y = cy + Math.sin(a) * 6.5; c.moveTo(x + 2.2, y); c.arc(x, y, 2.2, 0, TAU, true); c.closePath(); }
    c.fillStyle = D.black;
    c.fill('nonzero');
    c.strokeStyle = D.edge; c.lineWidth = 1.8;
    c.beginPath(); c.arc(cx, cy, Ro, 0, TAU); c.stroke();
    c.beginPath(); c.arc(cx, cy, Ri, 0, TAU); c.stroke();
    rivet(c, cx, cy, 3);
  }
  function frameStrips(c, parts) {
    const tubes = [];
    for (const p of parts) if (p.role === 'frame') { let tb = G.tube(p.pts, p.w + 6); if (signed(tb) < 0) tb = tb.slice().reverse(); tubes.push({ tb, line: p.pts }); }
    c.beginPath();
    for (const { tb } of tubes) hPoly(c, tb);
    for (const { line } of tubes) {
      const L = G.length(line);
      if (L < 70) continue;
      const pts = G.resample(line, 12);
      for (let i = 2; i < pts.length - 2; i++) hCircle(c, pts[i][0], pts[i][1], i % 3 === 0 ? 2.6 : 1.7, true);
    }
    c.fillStyle = D.red2;
    c.fill('nonzero');
    c.strokeStyle = D.edge; c.lineWidth = 2;
    for (const { tb } of tubes) { C.path(c, tb, true); c.stroke(); }
  }
  function pelPieces(c, parts, info, o, only) {
    const lean = o.lean || 0, S = info.bike.saddle;
    const hip = [S[0] + 24, S[1] - 12];
    const HC = info.headCenter, tilt = (o.headTilt || 0) + lean * 0.5;
    let nWing = 0, nTip = 0, frameDone = false;
    const knees = [];
    const wingA = lean + 2.93;
    for (const p of parts) {
      const r = p.role, P = p.pts;
      if (only && !only.has(r)) continue;
      switch (r) {
        case 'tail': piece(c, P, D.hide2, (h) => tile(h, P, hip, lean - 0.2, 13, 7, 3.5, (hh, x, y, a) => hEll(hh, x, y, 5, 1.4, a))); break;
        case 'body': piece(c, P, D.hide, (h) => {
          tile(h, P, hip, lean - 0.14, 15, 10.5, 7.5, (hh, x, y, a) => hCres(hh, x, y, 5.6, a));
        }); break;
        case 'neck': { const ml = midline(P); piece(c, P, D.hide, (h) => alongDots(h, ml, 10, 2.1, [-8, 0, 8])); break; }
        case 'thigh': case 'thighFar': piece(c, P, r === 'thigh' ? D.hide : D.hide2, (h) => tile(h, P, hip, lean, 11, 8, 4.5, (hh, x, y, a) => hCres(hh, x, y, 4, a))); break;
        case 'leg': case 'legFar': {
          const dye = r === 'leg' ? D.orange : D.orange2;
          if (P.length <= 4) { const ml = midline(P), w0 = Math.hypot(P[0][0] - P[3][0], P[0][1] - P[3][1]); const tb = G.tube(ml, (u) => w0 + 7 - 3 * u); piece(c, tb, dye, (h) => alongDots(h, ml, 9, 1.9), 1.8); }
          else { piece(c, P, dye, null, 1.8); const b = G.bounds(P); knees.push([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]); }
          break;
        }
        case 'foot': case 'footFar': piece(c, P.map(([x, y], i) => [x + (i === 0 || i === 5 ? -3 : 0), y + (y > centroid(P)[1] ? 2.5 : -2.5)]), r === 'foot' ? D.orange : D.orange2, null, 1.8); break;
        case 'crank': case 'crankFar': piece(c, G.tube(P, p.w + 3), D.black, null, 1.4); break;
        case 'pedal': case 'pedalFar': { const b = G.bounds(P); piece(c, P, D.black, (h) => hCircle(h, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 1.8), 1.4); break; }
        case 'tire': wheel(c, P, info.wheel); break;
        case 'rim': case 'spoke': case 'hub': case 'featherLine': case 'bodyShade': case 'glint': break;
        case 'chainring': {
          const b = G.bounds(P), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
          piece(c, G.circle(cx, cy, 20, 24), D.yellow, (h) => { hPoly(h, [[cx - 6, cy - 6], [cx + 6, cy - 6], [cx + 6, cy + 6], [cx - 6, cy + 6]]); for (let k = 0; k < 8; k++) { const a = info.crank + (k * TAU) / 8; hCircle(h, cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, 2); } }, 1.8);
          break;
        }
        case 'chain': c.strokeStyle = D.edge; c.lineWidth = 1.6; C.path(c, P, false); c.stroke(); break;
        case 'frame': if (!frameDone) { frameDone = true; frameStrips(c, parts); } break;
        case 'bar': piece(c, G.tube(P, p.w + 3), D.black, null, 1.3); break;
        case 'saddle':
          if (p.fill) piece(c, P, D.black, (h) => alongDots(h, [[S[0] - 22, S[1] - 1], [S[0] + 20, S[1] - 1]], 8, 1.6, [0], 0), 1.4);
          else piece(c, G.tube(P, p.w + 2), D.black, null, 1.3);
          break;
        case 'bell': piece(c, P, D.yellow, null, 1.5); break;
        case 'wing':
          if (nWing++ === 0) {
            piece(c, P, D.green, (h) => {
              tile(h, P, hip, wingA, 22, 9, 4.5, (hh, x, y, a) => hEll(hh, x, y, 8, 2.1, a));
            });
          } else { const ml = midline(P); piece(c, G.tube(ml, (u) => 34 - 16 * u), D.green, (h) => alongDots(h, ml, 9, 2, [0], 1), 2); }
          break;
        case 'wingtip':
          if (nTip++ === 0) piece(c, P, D.black, (h) => tile(h, P, hip, wingA, 14, 6, 2.6, (hh, x, y, a) => hEll(hh, x, y, 5.5, 0.9, a)));
          else piece(c, P, D.black, null, 1.3);
          break;
        case 'fish':
          if (P.length <= 5) piece(c, P, D.teal, (h) => { const b = G.bounds(P); for (let k = 0; k < 3; k++) hEll(h, b.x0 + b.w * 0.62, b.y0 + b.h * (0.3 + k * 0.2), b.w * 0.22, 1.1, tilt - 0.1 + k * 0.1); }, 1.8);
          else {
            const b = G.bounds(P);
            piece(c, P, D.teal, (h) => {
              tile(h, P, HC, tilt, 9, 6.5, 3.4, (hh, x, y, a) => { if (x > b.x0 + 20) hCres(hh, x, y, 3.3, a - PI / 2); });
              hCircle(h, b.x0 + 11, (b.y0 + b.y1) / 2 - 2, 3);
            }, 2);
            // gill line, cut-edged
            c.strokeStyle = D.edge; c.lineWidth = 1.4; c.beginPath(); c.arc(b.x0 + 18, (b.y0 + b.y1) / 2, b.h * 0.42, -1.1, 1.1); c.stroke();
          }
          break;
        case 'pouch': piece(c, P, D.orange, (h) => tile(h, P, HC, tilt, 11, 6, 4, (hh, x, y) => hPoly(hh, dia(x, y, 4))), 2.2); break;
        case 'pouchLine': c.strokeStyle = D.edge; c.lineWidth = 1.6; C.path(c, P, false); c.stroke(); break;
        case 'crest': piece(c, P, D.red, (h) => tile(h, P, HC, tilt + 0.3, 9, 5, 2.4, (hh, x, y, a) => hEll(hh, x, y, 4, 1, a))); break;
        case 'head': {
          // 空脸: a hollow face, only the cut outline of hide remains
          const inner = shrink(P, 0.74, 0.7);
          piece(c, P, D.hide, (h) => { hPoly(h, inner); }, 2.4);
          break;
        }
        case 'beak': {
          const bl = parts.find((q) => q.role === 'beakLine');
          piece(c, P, D.yellow, (h) => { if (bl) alongDots(h, bl.pts, 9, 1.8, [-5.5], 1); });
          break;
        }
        case 'beakLine': piece(c, G.tube(P, 3.4), D.red, null, 0); break;
        case 'beakTip': piece(c, P, D.red, null, 1.6); break;
        case 'eyeWhite': c.strokeStyle = D.edge; c.lineWidth = 2.2; C.path(c, P, true); c.stroke(); break;
        case 'pupil': { const b = G.bounds(P), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; piece(c, P, D.black, (h) => hCircle(h, cx + 1.4, cy - 1.8, 1.4), 0); break; }
        case 'lid': piece(c, P, D.hide2, null, 1.6); break;
        case 'eyeLine': c.strokeStyle = D.black; c.lineWidth = 3; C.path(c, P, false); c.stroke(); break;
        default: if (p.fill) piece(c, P, D.hide2, null, 1.6);
      }
    }
    return knees;
  }
  function toDev(m, x, y) { const p = m.transformPoint(new DOMPoint(x, y)); return [p.x, p.y]; }
  function fromDev(inv, p) { const q = inv.transformPoint(new DOMPoint(p[0], p[1])); return [q.x, q.y]; }
  function drawPelican(c, o) {
    const { parts, info } = PEL.pelican.parts(o);
    const BASE = c.getTransform();
    c.save();
    c.translate(o.x, o.y);
    if (o.rot) c.rotate(o.rot);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const knees = pelPieces(c, parts, info, o);
    // rivets (线钉) at every joint
    const S = info.bike.saddle, lean = o.lean || 0, hip = [S[0] + 24, S[1] - 12];
    const U = (x, y) => { const p = [x + S[0], y + S[1]]; if (!lean) return p; return G.rotAround([p], hip[0], hip[1], lean)[0]; };
    const sh = U(84, -86), raise = o.wing || 0, hand = info.hand;
    const el = M.mix2(sh, hand, 0.5); el[1] -= 22 * (1 - raise) + 10; el[0] += 8;
    const bb = info.bike.bb, cr = info.crank, cl = info.bike.crankLen;
    for (const p of [hip, [S[0] + 32, S[1] - 16], sh, el, U(84, -88), U(114, -172 - (o.neck || 0) * 60), bb, [bb[0] + Math.cos(cr) * cl, bb[1] + Math.sin(cr) * cl], [-44, -194], [96, -204], [104, -168], ...knees]) rivet(c, p[0], p[1]);
    const m = c.getTransform();
    const rodA = toDev(m, ...U(100, -122)), rodB = toDev(m, hand[0], hand[1]);
    c.restore();
    // rods, in the caller's space
    c.save();
    c.setTransform(BASE);
    const inv = BASE.inverse();
    const a = fromDev(inv, rodA), b = fromDev(inv, rodB);
    rod(c, a[0], a[1], a[0] - 170, 1010, 5);
    rod(c, b[0], b[1], b[0] + 70, 1010, 4.2);
    c.restore();
    return info;
  }
  // spare pelican head (from the troupe's head-book), drawn in head-local coords (origin = neck joint)
  function pelHead(c, opts, s = 0.86) {
    const o = { crank: 0, fish: null, pouch: 0.22, ...opts };
    const { parts, info } = PEL.pelican.parts(o);
    const HC = info.headCenter;
    c.save();
    c.scale(s, s);
    c.translate(-(HC[0] - 10), -(HC[1] + 14));
    pelPieces(c, parts, info, o, HEADROLES);
    rivet(c, HC[0] - 10, HC[1] + 14, 4.5);
    c.restore();
  }

  // ------------------------------------------------------------ the general (关公 on 赤兔)
  const HORSE = G.spline([[-128, -196], [-70, -212], [10, -206], [66, -222], [112, -276], [150, -322], [176, -338], [196, -330], [214, -300], [240, -270], [236, -256], [210, -254], [180, -268], [150, -246], [128, -200], [110, -160], [60, -132], [-50, -134], [-110, -148], [-136, -176]], 4, true);
  const MANE_L = G.spline([[66, -218], [100, -258], [134, -300], [168, -336]], 6);
  const TORSO = G.spline([[-30, -252], [38, -252], [50, -290], [44, -330], [30, -354], [-6, -362], [-30, -348], [-40, -300]], 4, true);
  const SKIRT = [[-36, -254], [42, -254], [60, -208], [54, -164], [-46, -162], [-56, -206]];
  const FACE = G.spline([[-20, -48], [14, -50], [22, -42], [24, -34], [34, -22], [26, -18], [28, -12], [22, -8], [22, -1], [10, 5], [-6, 6], [-20, 0], [-25, -22]], 3, true);
  const HELM = G.spline([[-26, -44], [-30, -62], [-16, -80], [4, -86], [20, -74], [27, -54], [24, -44]], 4, true);
  function hleg(c, top, a1, a2, L1, L2, dye) {
    const k = [top[0] + Math.sin(a1) * L1, top[1] + Math.cos(a1) * L1];
    const f = [k[0] + Math.sin(a2) * L2, k[1] + Math.cos(a2) * L2];
    piece(c, G.tube([top, k], (u) => 30 - 12 * u), dye, (h) => alongDots(h, [top, k], 11, 2.1, [0], 1), 2);
    piece(c, G.tube([k, f], (u) => 15 - 4 * u), dye, null, 1.8);
    const ang = a2;
    const Q = (u, v) => [f[0] + Math.cos(ang) * u + Math.sin(ang) * v, f[1] - Math.sin(ang) * u + Math.cos(ang) * v];
    piece(c, [Q(-8, -4), Q(8, -4), Q(12, 9), Q(-9, 9)], D.black, null, 1.4);
    rivet(c, top[0], top[1], 5); rivet(c, k[0], k[1]);
  }
  function genHead(c, t, sw) {
    // pheasant plumes (翎子)
    for (let k = 0; k < 2; k++) {
      const base = [-6, -82];
      const line0 = G.cubic(base, [-46 - k * 12, -196 - k * 6], [-150 - k * 18, -222 + k * 14], [-222 - k * 10, -150 + k * 30], 24);
      const L = G.rotAround(line0, base[0], base[1], sw * (1 + k * 0.4) + k * 0.06);
      const tb = G.tube(L, (u) => 10 - 7 * u);
      piece(c, tb, D.hide2, (h) => { for (let i = 2; i < L.length - 2; i += 2) hCircle(h, L[i][0], L[i][1], 1.5); }, 1.5);
      c.strokeStyle = D.black; c.lineWidth = 2.6;
      c.beginPath();
      for (let i = 1; i < L.length - 1; i += 3) {
        const p = L[i], q = L[i + 1], ang = Math.atan2(q[1] - p[1], q[0] - p[0]), w = (10 - (7 * i) / L.length) / 2 + 0.5;
        c.moveTo(p[0] - Math.sin(ang) * w, p[1] + Math.cos(ang) * w); c.lineTo(p[0] + Math.sin(ang) * w, p[1] - Math.cos(ang) * w);
      }
      c.stroke();
    }
    // neck flap (护项)
    piece(c, [[-20, -48], [-40, -30], [-42, -2], [-26, 4], [-14, -30]], D.black, (h) => { hCircle(h, -30, -24, 2); hCircle(h, -32, -12, 2); hCircle(h, -24, -36, 1.6); }, 1.6);
    // red face (红脸), cut phoenix eye with a pupil left in, brow, nostril, ear scroll
    piece(c, FACE, D.red, (h) => {
      hEll(h, 13, -34, 7.6, 2, -0.22); hCircle(h, 15.5, -34.6, 1.7);
      hEll(h, 11, -42.5, 9.5, 1.5, -0.32); hCircle(h, 27, -19.5, 1.3);
      hCres(h, -10, -24, 5.5, -PI / 2); hEll(h, 20, -12, 4, 0.9, 0.1);
    }, 2);
    // helmet + brim band + pompoms (绒球)
    piece(c, HELM, D.yellow, (h) => { for (let i = 0; i < 5; i++) hCircle(h, -18 + i * 9, -55, 1.9); hFlower(h, -2, -70, 7); hCoin(h, 14, -64, 3.4); }, 2);
    piece(c, [[-29, -51], [27, -51], [27, -42], [-29, -42]], D.black, (h) => { for (let i = 0; i < 6; i++) hPoly(h, dia(-24 + i * 9.6, -46.5, 2.6)); }, 1.4);
    piece(c, G.tube([[-4, -84], [-4, -110]], 4.5), D.black, null, 1.2);
    for (const [x, y, r] of [[-4, -112, 6], [-25, -64, 6.5], [21, -66, 6.5], [-4, -92, 5]]) piece(c, G.circle(x, y, r, 14), D.red, (h) => hCircle(h, x, y, r * 0.36), 1.4);
    // long five-strand beard (五绺长髯)
    for (let k = 0; k < 5; k++) {
      const x0 = -6 + k * 7, y0 = -4 + Math.abs(k - 2) * 1.5, len = 66 + (2 - Math.abs(k - 2)) * 18;
      const bend = Math.sin(t * 2.2 + k) * 3 + sw * 50;
      piece(c, G.tube(G.quad([x0, y0], [x0 + 6, y0 + len * 0.5], [x0 - 12 + bend, y0 + len], 10), (u) => 7 - 5.5 * u), D.black, null, 1);
    }
  }
  function drawGeneral(c, g, t) {
    const BASE = c.getTransform();
    const tq = q12(t);
    const rec = {};
    c.save();
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.translate(g.x, GY + g.bob);
    c.scale(-SG, SG);
    if (g.rear) { c.translate(-95, 0); c.rotate(g.rear); c.translate(95, 0); }
    const ph = g.gal;
    const legA = (front, far) => {
      if (ph == null) return front ? (far ? [-0.08, 0.05] : [0.07, -0.03]) : far ? [-0.28, 0.3] : [-0.15, 0.2];
      const p = ph + (far ? 1.3 : 0) + (front ? 0 : 2.4), s = Math.sin(p);
      return front ? [0.55 * s, 0.55 * s - 0.9 * Math.max(0, Math.sin(p + 1.3))] : [-0.15 + 0.45 * s, 0.25 + 0.7 * Math.max(0, Math.sin(p + 1.0))];
    };
    // far legs (darker hide behind the body)
    let a = legA(false, true); hleg(c, [-80, -162], a[0], a[1], 76, 76, D.red2);
    a = legA(true, true); hleg(c, [96, -152], a[0], a[1], 70, 72, D.red2);
    // tail
    const tailA = Math.sin(t * 3.1) * 0.05 + (ph != null ? 0.18 : 0);
    const TAIL = G.rotAround(G.spline([[-124, -198], [-162, -198], [-190, -160], [-198, -96], [-182, -52], [-166, -94], [-156, -140], [-136, -172]], 4, true), -128, -190, tailA);
    piece(c, TAIL, D.black, (h) => tile(h, TAIL, [-160, -140], 1.25 + tailA, 7, 22, 2.2, (hh, x, y, an) => hEll(hh, x, y, 9, 1, an)));
    // horse body (赤兔), plum-blossom cutwork
    piece(c, HORSE, D.red, (h) => {
      tile(h, HORSE, [0, -172], 0, 30, 25, 11, (hh, x, y) => { if (x < 120) hFlower(hh, x, y, 7, x * 0.1); });
      alongDots(h, MANE_L.map(([x, y]) => [x + 14, y + 12]), 9, 1.8, [0], 1);
      hEll(h, 199, -304, 7, 3.4, 0.3); hCircle(h, 201, -304, 2); // eye with pupil
      hCircle(h, 232, -266, 2.2);
      hEll(h, 222, -257, 9, 1, 0.1);
      hCres(h, 150, -264, 9, -2.2); hCres(h, 132, -232, 8, -2.4);
    }, 2.4);
    piece(c, [[166, -330], [168, -360], [184, -334]], D.red, (h) => hEll(h, 171, -340, 1.4, 6, 0.1), 1.8);
    // mane
    const ML = G.resample(MANE_L, 7), mw = Math.sin(t * 3.3) * 3 + (ph != null ? 8 : 0);
    for (let i = 1; i < ML.length; i++) {
      const p = ML[i], L = 16 + (i % 3) * 7 + Math.sin(i * 1.7) * 4;
      piece(c, G.tube(G.quad([p[0] + 4, p[1] + 4], [p[0] - 8, p[1] - 8], [p[0] - L - mw, p[1] - L * 0.2 + 6], 6), (u) => 7 - 6 * u), D.black, null, 1);
    }
    piece(c, G.tube(MANE_L, 9), D.black, null, 1.2);
    // bridle
    c.strokeStyle = D.black; c.lineWidth = 4;
    C.path(c, [[178, -334], [186, -296], [232, -262]], false); c.stroke();
    C.path(c, [[186, -296], [204, -262]], false); c.stroke();
    // saddle cloth (鞍鞯) + saddle
    const CLOTH = G.spline([[-66, -206], [52, -210], [62, -172], [48, -138], [-58, -136], [-72, -170]], 4, true);
    piece(c, CLOTH, D.green, (h) => {
      const inner = shrink(CLOTH, 0.86, 0.8), inner2 = shrink(CLOTH, 0.82, 0.74);
      hPoly(h, inner); hPoly(h, inner2);
      tile(h, inner2, [0, -172], 0, 22, 17, 8, (hh, x, y) => hCoin(hh, x, y, 5.5));
    });
    piece(c, [[-48, -204], [36, -206], [32, -222], [14, -214], [-30, -214], [-46, -228]], D.black, (h) => alongDots(h, [[-36, -210], [26, -211]], 8, 1.6, [0], 0), 1.6);
    // near legs
    a = legA(false, false); hleg(c, [-94, -166], a[0], a[1], 76, 76, D.red);
    a = legA(true, false); hleg(c, [84, -154], a[0], a[1], 70, 72, D.red);
    // breast strap + red tassel (红缨)
    piece(c, G.tube([[62, -198], [126, -214]], 7), D.yellow, (h) => alongDots(h, [[62, -198], [126, -214]], 8, 1.4, [0], 1), 1.2);
    const ts = Math.sin(t * 4) * 3;
    piece(c, [[122, -214], [140, -212], [146 + ts, -168], [116 + ts, -166]], D.red, (h) => { for (let k = 0; k < 5; k++) hEll(h, 124 + k * 5 + ts * 0.5, -186, 1, 13, 0.05); }, 1.5);
    piece(c, G.circle(131, -214, 8, 14), D.red2, (h) => hFlower(h, 131, -214, 6), 1.4);
    rec.horse = toDev(c.getTransform(), -10, -176);

    // ---- rider (leans around the hip)
    c.save();
    c.translate(-2, -236); c.rotate(g.lean || 0); c.translate(2, 236);
    // back flags (靠旗)
    const B = [-26, -344];
    for (let k = 3; k >= 0; k--) {
      const an = -PI / 2 - 0.34 - k * 0.27 + Math.sin(t * 2.4 + k * 0.9) * 0.03 + (g.flag || 0);
      const dx = Math.cos(an), dy = Math.sin(an), nx = -dy, ny = dx;
      const P = (u, v) => [B[0] + dx * u - nx * v, B[1] + dy * u - ny * v];
      const tri = [P(36, 0), P(180, 0), P(42, 56)];
      piece(c, tri, D.yellow, (h) => {
        hPoly(h, shrink(tri, 0.8)); hPoly(h, shrink(tri, 0.72));
        tile(h, shrink(tri, 0.66), centroid(tri), an, 13, 9, 3, (hh, x, y, aa) => hCres(hh, x, y, 4.2, aa));
      }, 1.8);
      piece(c, G.tube([P(0, 0), P(192, 0)], 5), D.black, null, 1);
      const tp = P(198, 0);
      piece(c, G.circle(tp[0], tp[1], 6.5, 12), D.red, (h) => hCircle(h, tp[0], tp[1], 2.2), 1.2);
    }
    // skirt armour, fringe
    piece(c, SKIRT, D.green2, (h) => tile(h, SKIRT, [0, -210], 0, 12, 8.5, 5, (hh, x, y) => hCres(hh, x, y, 4.4, 0)));
    piece(c, G.tube([[-48, -160], [56, -162]], 16), D.red, (h) => { for (let k = 0; k < 15; k++) hEll(h, -44 + k * 7, -159, 1.1, 6, 0); }, 1.6);
    // leg + boot (厚底靴)
    piece(c, G.tube([[-2, -236], [52, -216]], (u) => 34 - 8 * u), D.green2, (h) => alongDots(h, [[-2, -236], [52, -216]], 10, 1.8, [-6, 6], 1), 2);
    piece(c, G.tube([[52, -216], [50, -158]], (u) => 26 - 6 * u), D.green2, null, 2);
    piece(c, [[34, -176], [62, -178], [64, -152], [92, -150], [96, -136], [32, -134]], D.black, (h) => { hPoly(h, [[36, -143], [93, -143], [94, -139], [35, -139]]); hCres(h, 48, -162, 6, 0); hCircle(h, 76, -146, 1.6); }, 1.6);
    rivet(c, 52, -216, 5);
    // torso (green robe over armour), belt, mirror (护心镜)
    piece(c, TORSO, D.green, (h) => tile(h, TORSO, [0, -300], 0, 11, 8, 4.5, (hh, x, y) => hCres(hh, x, y, 4.2, 0)));
    piece(c, G.tube([[-38, -256], [48, -256]], 13), D.yellow, (h) => alongDots(h, [[-38, -256], [48, -256]], 8, 1.7, [0], 1), 1.6);
    piece(c, G.circle(24, -310, 16, 24), D.yellow, (h) => { hCoin(h, 24, -310, 8); for (let k = 0; k < 8; k++) hCircle(h, 24 + Math.cos(k * 0.785) * 12.5, -310 + Math.sin(k * 0.785) * 12.5, 1.5); }, 1.8);
    // the head (or what is on the neck right now)
    c.save();
    c.translate(8, -360);
    c.rotate((g.nod || 0) + (g.wob || 0));
    rec.N = toDev(c.getTransform(), 0, 0);
    rec.neck = toDev(c.getTransform(), -2, 10);
    if (g.head === 'gen') genHead(c, t, (g.nod || 0) * 0.6 + Math.sin(t * 1.7) * 0.03);
    else if (g.head === 'pel') pelHead(c, g.pel || {}, 1);
    else { piece(c, G.tube([[0, 8], [0, -6]], 14), D.green, null, 1.6); rivet(c, 0, -2, 4.5); }
    c.restore();
    // weapon arm + 青龙偃月刀
    const shp = [10, -344];
    c.save();
    c.translate(shp[0], shp[1]); c.rotate((g.wa || 0) * 0.45); c.translate(-shp[0], -shp[1]);
    const el = [50, -300], hand = [86, -318];
    const wa = (g.wa || 0) * 0.55, dx = Math.sin(wa), dy = -Math.cos(wa), nx = Math.cos(wa), ny = Math.sin(wa);
    const Wp = (u, v) => [hand[0] + dx * u + nx * v, hand[1] + dy * u + ny * v];
    piece(c, G.tube([Wp(-150, 0), Wp(204, 0)], 6.5), D.black, (h) => { for (let u = -130; u < 190; u += 30) hCircle(h, ...Wp(u, 0), 1.3); }, 1.2);
    for (const u of [-150, -40, 190]) piece(c, G.tube([Wp(u - 4, 0), Wp(u + 6, 0)], 10), D.yellow, null, 1.2);
    piece(c, [Wp(-150, -5), Wp(-182, 0), Wp(-150, 5)], D.black, null, 1);
    const BL = G.spline([[196, 0], [214, 26], [250, 44], [292, 42], [316, 20], [300, 24], [272, 16], [244, 4], [222, -8], [204, -10]].map(([u, v]) => Wp(u, v)), 4, true);
    piece(c, BL, D.hide, (h) => {
      tile(h, BL, Wp(250, 20), wa, 11, 8, 4.5, (hh, x, y, aa) => hCres(hh, x, y, 4, aa + 0.3));
      hCoin(h, ...Wp(214, 6), 4.5);
    }, 2.2);
    piece(c, [Wp(188, -5), Wp(164, -30), Wp(150, -22), Wp(150, -8), Wp(178, 2)], D.red, (h) => { for (let k = 0; k < 4; k++) hEll(h, ...Wp(166 + k * 2, -16 + k * 3), 9, 1, wa + 0.7); }, 1.5);
    // arm
    piece(c, G.tube([shp, el], (u) => 28 - 6 * u), D.green, (h) => tile(h, G.tube([shp, el], 22), shp, 0, 9, 7, 3.2, (hh, x, y) => hCres(hh, x, y, 3.4, 0)), 2);
    piece(c, G.tube([el, hand], (u) => 22 - 6 * u), D.green, (h) => alongDots(h, [el, hand], 8, 1.7, [0], 1), 2);
    piece(c, G.tube([[hand[0] - 14, hand[1] + 4], [hand[0] - 6, hand[1] + 1]], 16), D.yellow, null, 1.4);
    piece(c, G.circle(hand[0], hand[1], 10, 16), D.red, (h) => { for (let k = 0; k < 3; k++) hEll(h, hand[0] + 2, hand[1] - 5 + k * 4.5, 5, 0.9, 0); }, 1.8);
    // shoulder guard (吞口, a lion mask)
    piece(c, G.circle(shp[0], shp[1], 17, 24), D.yellow, (h) => { hEll(h, shp[0] - 6, shp[1] - 4, 3.4, 2, 0.3); hEll(h, shp[0] + 6, shp[1] - 4, 3.4, 2, -0.3); hCres(h, shp[0], shp[1] + 3, 7, PI); for (let k = 0; k < 10; k++) hCircle(h, shp[0] + Math.cos(k * 0.628) * 13.5, shp[1] + Math.sin(k * 0.628) * 13.5, 1.4); }, 1.8);
    rivet(c, shp[0], shp[1], 3.5); rivet(c, el[0], el[1]);
    rec.hand = toDev(c.getTransform(), hand[0], hand[1]);
    c.restore();
    c.restore(); // rider
    c.restore();
    // rods
    c.save();
    c.setTransform(BASE);
    const inv = BASE.inverse();
    const n = fromDev(inv, rec.neck), hd = fromDev(inv, rec.hand), hs = fromDev(inv, rec.horse);
    rod(c, hs[0], hs[1], hs[0] + 120, 1010, 5.5);
    rod(c, n[0], n[1], n[0] + 210, 1010, 5);
    rod(c, hd[0], hd[1], hd[0] + 140, 1010, 4.2);
    c.restore();
    void tq;
    return { N: fromDev(inv, rec.N) };
  }
  // a head on its own (flying off / carried on a rod), facing left, origin = neck joint
  function looseHead(c, kind, x, y, rot, t, pel) {
    c.save();
    c.translate(x, y); c.rotate(rot); c.scale(-SG, SG);
    c.lineJoin = 'round'; c.lineCap = 'round';
    if (kind === 'gen') genHead(c, t, 0); else pelHead(c, pel || {}, 1);
    c.restore();
  }
  // draw something slightly OFF the screen: blurred, greyed, paler (rendered at half res)
  function offScreen(ctx, blur, grey, alpha, bx, by, bw, bh, fn) {
    if (blur < 0.4 && grey < 0.05) { ctx.save(); ctx.globalAlpha = alpha; fn(ctx); ctx.restore(); return; }
    bx = Math.floor(bx); by = Math.floor(by); bw = Math.ceil(bw); bh = Math.ceil(bh);
    const k = 0.5, w = Math.ceil(bw * k), h = Math.ceil(bh * k);
    OFFX.setTransform(1, 0, 0, 1, 0, 0);
    OFFX.globalCompositeOperation = 'source-over';
    OFFX.fillStyle = '#fff';
    OFFX.fillRect(0, 0, w + 2, h + 2);
    OFFX.setTransform(k, 0, 0, k, -bx * k, -by * k);
    OFFX.globalCompositeOperation = 'multiply';
    fn(OFFX);
    OFFX.setTransform(1, 0, 0, 1, 0, 0);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.filter = `blur(${blur.toFixed(1)}px) grayscale(${grey.toFixed(2)})`;
    ctx.drawImage(OFF, 0, 0, w, h, bx, by, bw, bh);
    ctx.restore();
  }

  // ------------------------------------------------------------ static bakes
  function bakeLit() {
    const c = C.make(SW, SH), x = c.getContext('2d');
    x.fillStyle = '#6a3e1c'; x.fillRect(0, 0, SW, SH);
    x.globalCompositeOperation = 'lighter';
    for (const [lx, ly, r] of LAMPS) {
      const g = x.createRadialGradient(lx - SX0, ly - SY0, 0, lx - SX0, ly - SY0, r);
      g.addColorStop(0, 'rgba(255,206,140,0.78)'); g.addColorStop(0.45, 'rgba(206,140,72,0.42)'); g.addColorStop(1, 'rgba(120,60,20,0)');
      x.fillStyle = g; x.fillRect(0, 0, SW, SH);
    }
    x.globalCompositeOperation = 'multiply';
    // falloff toward the frame + a cooler, dimmer top
    const v = x.createRadialGradient(SW / 2, SH * 0.62, SH * 0.35, SW / 2, SH * 0.62, SW * 0.62);
    v.addColorStop(0, '#ffffff'); v.addColorStop(1, '#9a6a44');
    x.fillStyle = v; x.fillRect(0, 0, SW, SH);
    const tg = x.createLinearGradient(0, 0, 0, SH * 0.45);
    tg.addColorStop(0, '#b88a62'); tg.addColorStop(1, '#ffffff');
    x.fillStyle = tg; x.fillRect(0, 0, SW, SH * 0.45);
    // cloth weave
    const wv = C.make(48, 48), wx = wv.getContext('2d'), r = PEL.rng(31);
    wx.fillStyle = '#fff'; wx.fillRect(0, 0, 48, 48);
    for (let i = 0; i < 48; i += 3) {
      wx.fillStyle = `rgba(120,86,56,${0.05 + r() * 0.08})`; wx.fillRect(0, i, 48, 1.2);
      wx.fillStyle = `rgba(120,86,56,${0.04 + r() * 0.07})`; wx.fillRect(i, 0, 1.1, 48);
    }
    x.fillStyle = x.createPattern(wv, 'repeat'); x.fillRect(0, 0, SW, SH);
    // slubs, stains, two sewn seams
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(130,96,64,${0.05 + r() * 0.08})`; x.fillRect(r() * SW, r() * SH, 6 + r() * 30, 1.2); }
    for (let i = 0; i < 7; i++) {
      const sx = r() * SW, sy = r() * SH, rr = 40 + r() * 120;
      const g = x.createRadialGradient(sx, sy, rr * 0.6, sx, sy, rr);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.85, 'rgba(170,120,76,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
    }
    for (const sx of [470, 1110]) {
      x.fillStyle = 'rgba(150,110,72,0.35)'; x.fillRect(sx, 0, 4, SH);
      x.fillStyle = 'rgba(110,76,48,0.5)';
      for (let y = 4; y < SH; y += 9) x.fillRect(sx + 6, y, 1.4, 4);
    }
    return c;
  }
  function bakeFrame() {
    const c = C.make(W, H), x = c.getContext('2d'), r = PEL.rng(5);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#3e1a0c'); g.addColorStop(0.5, '#2e140a'); g.addColorStop(1, '#1a0b05');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // grain
    for (let i = 0; i < 900; i++) {
      x.strokeStyle = `rgba(${r() < 0.5 ? '0,0,0' : '120,60,30'},${0.08 + r() * 0.12})`; x.lineWidth = 0.6 + r() * 1.4;
      const y = r() * H, X = r() * W;
      x.beginPath();
      if (X < SX0 || X > SX1) { x.moveTo(X, y); x.bezierCurveTo(X + 3, y + 60, X - 3, y + 120, X, y + 180 + r() * 200); }
      else { x.moveTo(X, y); x.bezierCurveTo(X + 80, y + 2, X + 160, y - 2, X + 240 + r() * 300, y); }
      x.stroke();
    }
    // warm spill from the screen onto the inner edges
    x.save(); x.filter = 'blur(24px)'; x.strokeStyle = 'rgba(255,170,90,0.5)'; x.lineWidth = 60; x.strokeRect(SX0, SY0, SW, SH); x.restore();
    const gold = '#c99a45', goldD = '#7a5420';
    // top lintel: meander band (回纹)
    x.fillStyle = '#561a0e'; x.fillRect(0, 14, W, 44);
    x.strokeStyle = gold; x.lineWidth = 3; x.lineJoin = 'miter';
    for (let X = 4; X < W; X += 40) {
      x.beginPath(); x.moveTo(X, 52); x.lineTo(X, 20); x.lineTo(X + 34, 20); x.lineTo(X + 34, 46); x.lineTo(X + 10, 46); x.lineTo(X + 10, 28); x.lineTo(X + 26, 28); x.lineTo(X + 26, 38); x.lineTo(X + 18, 38); x.stroke();
      x.beginPath(); x.moveTo(X, 52); x.lineTo(X + 40, 52); x.stroke();
    }
    x.fillStyle = gold; x.fillRect(0, 8, W, 3); x.fillRect(0, 60, W, 3);
    // carved cloud scrolls (relief) along the lintel
    for (let X = 60; X < W; X += 150) {
      if (X > 700 && X < 1220) continue;
      for (const [col, dx, dy] of [['rgba(0,0,0,0.55)', 2, 2], ['rgba(214,160,80,0.55)', -1, -1]]) {
        x.strokeStyle = col; x.lineWidth = 4;
        x.beginPath(); x.arc(X + dx, 104 + dy, 16, PI * 0.2, PI * 1.9); x.stroke();
        x.beginPath(); x.arc(X + 44 + dx, 104 + dy, 16, PI * 1.2, PI * 2.9); x.stroke();
        x.beginPath(); x.moveTo(X - 40 + dx, 120 + dy); x.bezierCurveTo(X - 10 + dx, 132 + dy, X + 60 + dx, 80 + dy, X + 100 + dx, 118 + dy); x.stroke();
      }
    }
    // central plaque 灯影千秋 with red silk swags
    for (const s of [-1, 1]) {
      x.fillStyle = '#8c1a10';
      x.beginPath(); x.moveTo(960 + s * 180, 24); x.bezierCurveTo(960 + s * 260, 120, 960 + s * 420, 120, 960 + s * 560, 24); x.lineTo(960 + s * 560, 44); x.bezierCurveTo(960 + s * 420, 150, 960 + s * 260, 150, 960 + s * 180, 44); x.fill();
      x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 2;
      for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(960 + s * (200 + k * 20), 40); x.bezierCurveTo(960 + s * 270, 118 + k * 6, 960 + s * 410, 118 + k * 6, 960 + s * (540 - k * 20), 40); x.stroke(); }
      x.fillStyle = '#a8231a'; x.beginPath(); x.arc(960 + s * 560, 40, 16, 0, TAU); x.fill();
      x.fillStyle = '#d9a94a'; for (let k = 0; k < 7; k++) x.fillRect(960 + s * 560 - 9 + k * 3, 52, 1.6, 26);
    }
    x.fillStyle = '#120806'; x.fillRect(780, 26, 360, 108);
    x.strokeStyle = gold; x.lineWidth = 5; x.strokeRect(786, 32, 348, 96);
    x.lineWidth = 1.5; x.strokeRect(796, 42, 328, 76);
    T.draw(x, '灯影千秋', 960, 82, { size: 66, font: 'brush', color: '#e0b25a', align: 'center', base: 'middle', spacing: 8 });
    // side pillars + couplet (上联 right, 下联 left)
    for (const [cx, text] of [[75, '双手对舞百万兵'], [1845, '一口道尽千古事']]) {
      const pg = x.createLinearGradient(cx - 70, 0, cx + 70, 0);
      pg.addColorStop(0, '#2a0c06'); pg.addColorStop(0.25, '#6e1c10'); pg.addColorStop(0.6, '#5a160c'); pg.addColorStop(1, '#260a05');
      x.fillStyle = pg; x.fillRect(cx - 70, 150, 140, 760);
      x.fillStyle = '#100705'; x.fillRect(cx - 44, 214, 88, 630);
      x.strokeStyle = gold; x.lineWidth = 3; x.strokeRect(cx - 40, 218, 80, 622);
      T.vertical(x, text, cx, 246, { size: 60, gap: 84, font: 'serif', weight: 900, color: '#d8a748' });
      x.fillStyle = gold;
      for (let y = 160; y < 900; y += 14) { x.beginPath(); x.arc(cx + (cx < 960 ? 66 : -66), y, 2.6, 0, TAU); x.fill(); }
    }
    // bottom sill: lotus petals + gold beads
    x.fillStyle = '#4c140c'; x.fillRect(0, SY1, W, 90);
    x.fillStyle = gold; x.fillRect(0, SY1 + 2, W, 3); x.fillRect(0, SY1 + 84, W, 3);
    for (let X = 0; X < W; X += 46) {
      for (const [col, d] of [['rgba(0,0,0,0.5)', 2], ['rgba(210,150,70,0.6)', -1]]) {
        x.strokeStyle = col; x.lineWidth = 3;
        x.beginPath(); x.moveTo(X + d, SY1 + 78 + d); x.bezierCurveTo(X + 4 + d, SY1 + 20 + d, X + 42 + d, SY1 + 20 + d, X + 46 + d, SY1 + 78 + d); x.stroke();
        x.beginPath(); x.moveTo(X + 23 + d, SY1 + 70 + d); x.lineTo(X + 23 + d, SY1 + 40 + d); x.stroke();
      }
    }
    // cut the window
    x.globalCompositeOperation = 'destination-out';
    x.fillRect(SX0, SY0, SW, SH);
    x.globalCompositeOperation = 'source-over';
    // inner gold bead moulding
    x.strokeStyle = goldD; x.lineWidth = 6; x.strokeRect(SX0 - 3, SY0 - 3, SW + 6, SH + 6);
    x.strokeStyle = gold; x.lineWidth = 2; x.strokeRect(SX0 - 5, SY0 - 5, SW + 10, SH + 10);
    // hanging fretwork (挂落) along the top of the window, and carved corner brackets (雀替)
    const v = C.make(SW, 70), vx = v.getContext('2d');
    vx.fillStyle = '#2e1409'; vx.fillRect(0, 0, SW, 46);
    for (let X = 0; X < SW; X += 60) { vx.beginPath(); vx.arc(X + 30, 46, 16, 0, PI); vx.fill(); }
    vx.globalCompositeOperation = 'destination-out';
    for (let X = 0; X < SW; X += 60) {
      vx.fillRect(X + 6, 8, 21, 12); vx.fillRect(X + 33, 8, 21, 12);
      vx.fillRect(X + 6, 26, 12, 14); vx.fillRect(X + 24, 26, 12, 14); vx.fillRect(X + 42, 26, 12, 14);
      vx.beginPath(); vx.arc(X + 30, 48, 8, 0, TAU); vx.fill();
      vx.beginPath(); vx.arc(X, 50, 4, 0, TAU); vx.fill();
    }
    vx.globalCompositeOperation = 'source-over';
    vx.fillStyle = 'rgba(210,150,70,0.5)'; vx.fillRect(0, 0, SW, 2);
    x.drawImage(v, SX0, SY0);
    for (const s of [1, -1]) {
      const X0 = s > 0 ? SX0 : SX1;
      const br = C.make(260, 260), bx = br.getContext('2d');
      bx.fillStyle = '#2e1409';
      bx.beginPath(); bx.moveTo(0, 0); bx.lineTo(240, 0); bx.bezierCurveTo(200, 30, 150, 20, 120, 50); bx.bezierCurveTo(80, 90, 70, 150, 40, 170); bx.bezierCurveTo(20, 190, 10, 220, 0, 250); bx.closePath(); bx.fill();
      bx.globalCompositeOperation = 'destination-out';
      for (const [cx, cy, rr] of [[60, 50, 22], [130, 26, 12], [36, 120, 12], [92, 80, 8], [180, 14, 7], [20, 190, 6]]) {
        bx.beginPath(); bx.arc(cx, cy, rr, 0, TAU); bx.fill();
        bx.globalCompositeOperation = 'source-over'; bx.fillStyle = '#2e1409'; bx.beginPath(); bx.arc(cx + rr * 0.3, cy + rr * 0.2, rr * 0.45, 0, TAU); bx.fill(); bx.globalCompositeOperation = 'destination-out';
      }
      bx.globalCompositeOperation = 'source-over';
      x.save(); x.translate(X0, SY0 + 40); x.scale(s, 1); x.drawImage(br, 0, 0); x.restore();
    }
    return c;
  }
  function bakePavilion() {
    const c = C.make(440, 600), x = c.getContext('2d');
    x.globalCompositeOperation = 'multiply';
    x.lineJoin = 'round'; x.lineCap = 'round';
    x.translate(30, 30);
    // platform + steps
    const PL = [[6, 500], [374, 500], [384, 560], [-4, 560]];
    piece(x, PL, D.hide2, (h) => { for (let row = 0; row < 3; row++) for (let i = 0; i < 16; i++) { const X = 4 + i * 24 + (row % 2) * 12, Y = 508 + row * 17; if (X > 0 && X < 370) h.rect(X, Y, 18, 9); } });
    piece(x, [[140, 560], [240, 560], [232, 538], [148, 538]], D.black, (h) => { h.rect(152, 546, 76, 2); h.rect(156, 553, 68, 2); }, 1.6);
    // columns
    for (const cx of [48, 332]) {
      piece(x, [[cx - 10, 296], [cx + 10, 296], [cx + 10, 492], [cx - 10, 492]], D.red, (h) => { for (let y = 310; y < 486; y += 13) hCircle(h, cx, y, 2); }, 2);
      piece(x, [[cx - 16, 488], [cx + 16, 488], [cx + 13, 502], [cx - 13, 502]], D.black, (h) => hFlower(h, cx, 495, 6), 1.5);
    }
    // balustrade
    const BAL = [[58, 436], [322, 436], [322, 496], [58, 496]];
    piece(x, BAL, D.yellow, (h) => { for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) { const X = 64 + i * 23.5, Y = 446 + j * 24; if (j === 0) { h.rect(X, Y, 9, 16); h.rect(X + 11, Y + 5, 8, 6); } else { h.rect(X + 2, Y, 16, 9); hCircle(h, X + 10, Y + 15, 2); } } });
    piece(x, [[52, 428], [328, 428], [328, 438], [52, 438]], D.red2, null, 1.6);
    // lintel with coins, fretwork 挂落
    piece(x, [[18, 280], [362, 280], [362, 302], [18, 302]], D.red, (h) => { for (let X = 34; X < 356; X += 28) hCoin(h, X, 291, 7); });
    const GL = [[58, 302], [322, 302], [322, 322], [300, 332], [80, 332], [58, 322]];
    piece(x, GL, D.green, (h) => { for (let i = 0; i < 26; i++) { const X = 63 + i * 10; h.rect(X, 306, 6, 6); if (i % 2) h.rect(X, 315, 6, 8); } });
    // brackets 斗拱
    for (let i = 0; i < 8; i++) { const X = 26 + i * 46; piece(x, [[X, 262], [X + 26, 262], [X + 21, 281], [X + 5, 281]], D.yellow, (h) => hCircle(h, X + 13, 270, 3), 1.5); }
    // lower roof with upturned eaves, tile slits and tile-ends (瓦当)
    const RF = G.spline([[-16, 222], [12, 242], [44, 262], [190, 266], [336, 262], [368, 242], [396, 222], [372, 230], [322, 188], [58, 188], [8, 230]], 4, true);
    piece(x, RF, D.green, (h) => { for (let X = 50; X < 336; X += 11) h.rect(X, 196, 2.4, 48); for (let X = 46; X < 340; X += 16) hCircle(h, X, 255, 4); }, 2.4);
    piece(x, G.tube([[60, 188], [320, 188]], 8), D.red, null, 1.4);
    // upper storey with lattice windows, upper roof, ridge with 鸱吻, gourd finial
    piece(x, [[92, 148], [288, 148], [288, 190], [92, 190]], D.red, (h) => { for (let i = 0; i < 9; i++) { const X = 100 + i * 21; h.rect(X, 155, 14, 13); hPoly(h, dia(X + 7, 179, 5)); } });
    const RF2 = G.spline([[34, 120], [62, 134], [108, 152], [272, 152], [318, 134], [346, 120], [326, 126], [272, 88], [108, 88], [54, 126]], 4, true);
    piece(x, RF2, D.green, (h) => { for (let X = 100; X < 282; X += 11) h.rect(X, 96, 2.4, 46); for (let X = 98; X < 286; X += 16) hCircle(h, X, 145, 3.6); }, 2.4);
    piece(x, [[98, 78], [282, 78], [282, 90], [98, 90]], D.red, (h) => { for (let X = 108; X < 278; X += 12) hCircle(h, X, 84, 2); }, 1.6);
    for (const s of [-1, 1]) {
      const X = 190 + s * 94;
      piece(x, [[X, 90], [X + s * 6, 62], [X + s * 22, 54], [X + s * 26, 66], [X + s * 14, 70], [X + s * 12, 82]], D.yellow, (h) => hCircle(h, X + s * 16, 62, 2.4), 1.5);
    }
    piece(x, G.circle(190, 66, 12, 18), D.yellow, (h) => hFlower(h, 190, 66, 8), 1.6);
    piece(x, G.circle(190, 46, 8, 14), D.yellow, (h) => hCircle(h, 190, 46, 3), 1.6);
    piece(x, G.tube([[190, 38], [190, 18]], 4), D.black, null, 1);
    // plaque 长亭 (cut characters)
    piece(x, [[166, 322], [214, 322], [214, 392], [166, 392]], D.black, null, 2);
    x.globalCompositeOperation = 'destination-out';
    x.font = `900 26px ${PEL.T.FONTS.serif}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('长', 190, 342); x.fillText('亭', 190, 372);
    x.globalCompositeOperation = 'multiply';
    return c;
  }
  function bakeFar() {
    const FW = 2400, FH = 640, k = 0.5;
    const c = C.make(FW * k, FH * k), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, FW * k, FH * k);
    x.scale(k, k);
    x.globalCompositeOperation = 'multiply';
    // soft hills
    piece(x, G.spline([[0, 640], [0, 520], [300, 470], [600, 520], [900, 450], [1200, 510], [1500, 470], [1900, 520], [2400, 480], [2400, 640]], 6), D.green2, null, 0);
    // pagoda
    for (let i = 0; i < 7; i++) {
      const w = 150 - i * 15, y = 500 - i * 56;
      piece(x, [[420 - w / 2, y], [420 + w / 2, y], [420 + w / 2 - 8, y - 40], [420 - w / 2 + 8, y - 40]], D.hide2, null, 0);
      piece(x, [[420 - w / 2 - 30, y - 34], [420 + w / 2 + 30, y - 34], [420 + w / 2, y - 56], [420 - w / 2, y - 56]], D.green, null, 0);
    }
    // city wall + gate tower (城楼)
    piece(x, [[1150, 640], [1150, 400], [2400, 400], [2400, 640]], D.hide2, (h) => { for (let X = 1160; X < 2400; X += 40) h.rect(X, 400, 20, 22); h.moveTo(1760, 640); h.lineTo(1760, 520); h.arc(1850, 520, 90, PI, 0); h.lineTo(1940, 640); h.closePath(); }, 0);
    piece(x, [[1700, 400], [2000, 400], [1980, 300], [1720, 300]], D.red, null, 0);
    piece(x, [[1640, 310], [2060, 310], [2000, 250], [1700, 250]], D.green, null, 0);
    piece(x, [[1740, 252], [1960, 252], [1950, 200], [1750, 200]], D.red, null, 0);
    piece(x, [[1690, 208], [2010, 208], [1950, 150], [1750, 150]], D.green, null, 0);
    // round trees
    for (const [tx, ty, rr] of [[800, 470, 70], [960, 490, 55], [1060, 470, 66], [2260, 380, 60]]) {
      piece(x, [[tx - 8, 640], [tx + 8, 640], [tx + 5, ty], [tx - 5, ty]], D.black, null, 0);
      piece(x, G.circle(tx, ty - rr * 0.5, rr, 20), D.green, null, 0);
    }
    const b = C.make(FW * k, FH * k), bx = b.getContext('2d');
    bx.fillStyle = '#fff'; bx.fillRect(0, 0, FW * k, FH * k);
    bx.filter = 'blur(6px) grayscale(0.65)';
    bx.drawImage(c, 0, 0);
    return b;
  }
  function bakeGround() {
    const c = C.make(PW, 64), x = c.getContext('2d'), r = PEL.rng(41);
    x.globalCompositeOperation = 'multiply';
    x.lineJoin = 'round';
    const feats = [];
    for (let X = 30; X < PW; X += 70 + r() * 120) feats.push({ X, k: r() < 0.6 ? 'grass' : r() < 0.6 ? 'flower' : 'rock', s: 0.7 + r() * 0.6 });
    const drawAll = (ox) => {
      for (const f of feats) {
        const X = f.X + ox, s = f.s;
        if (f.k === 'grass') {
          for (let i = -2; i <= 2; i++) { const a = i * 0.3; piece(x, G.tube([[X + i * 3, 26], [X + i * 3 + Math.sin(a) * 26 * s, 26 - Math.cos(a) * 24 * s]], (u) => 5 - 4 * u), D.green, null, 1); }
        } else if (f.k === 'flower') {
          piece(x, G.tube([[X, 26], [X + 4, 6]], 2.5), D.green, null, 0.8);
          piece(x, G.circle(X + 4, 4, 6 * s, 10), D.red, (h) => hFlower(h, X + 4, 4, 5 * s), 1.2);
        } else piece(x, G.spline([[X - 16 * s, 26], [X - 10 * s, 14], [X + 4, 10], [X + 16 * s, 18], [X + 20 * s, 26]], 3, true), D.black, (h) => hCres(h, X, 20, 4, 0), 1.2);
      }
    };
    drawAll(0); drawAll(-PW); drawAll(PW);
    // the road strip itself
    const band = [[-10, 22], [PW + 10, 22], [PW + 10, 70], [-10, 70]];
    piece(x, band, D.hide2, (h) => {
      for (let X = 0; X < PW; X += 20) hCres(h, X + 10, 34, 6, 0);
      for (let X = 0; X < PW; X += 10) hCircle(h, X + 5, 48, 1.6);
    }, 0);
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = D.edge; x.fillRect(0, 21, PW, 2.4);
    return c;
  }
  function bakeBanner(text, dye) {
    const ch = [...text], n = ch.length, cs = 64, step = 70;
    const w = 140, top = 84, bodyH = n * step + 24, h = top + bodyH + 70;
    const c = C.make(w, h), x = c.getContext('2d');
    const cx = w / 2, yb = top + bodyH;
    const shape = G.spline([[12, top], [6, 58], [26, 36], [46, 48], [70, 8], [94, 48], [114, 36], [134, 58], [128, top]], 4).concat([[128, yb], [cx, yb + 34], [12, yb]]);
    C.path(x, shape, true); x.fillStyle = dye; x.fill();
    x.strokeStyle = D.edge; x.lineWidth = 3; x.stroke();
    // tassels
    x.fillStyle = dye;
    for (let k = 0; k < 7; k++) { const X = cx - 30 + k * 10; x.fillRect(X, yb + 24 - Math.abs(k - 3) * 6, 4, 46 - Math.abs(k - 3) * 6); }
    x.globalCompositeOperation = 'destination-out';
    x.font = `${cs}px ${PEL.T.FONTS.brush}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    ch.forEach((s, i) => x.fillText(s, cx + (s === '！' || s === '。' ? 6 : 0), top + 14 + step * i + step / 2));
    x.lineWidth = 2.2; x.strokeRect(22, top + 6, w - 44, bodyH - 12);
    for (let y = top + 10; y < yb - 6; y += 10) { x.beginPath(); x.arc(16, y, 1.8, 0, TAU); x.arc(w - 16, y, 1.8, 0, TAU); x.fill(); }
    x.beginPath(); x.arc(cx, 50, 12, 0, TAU); x.fill();
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = dye; x.fillRect(cx - 5, 45, 10, 10);
    x.globalCompositeOperation = 'destination-out';
    for (const s of [-1, 1]) { x.beginPath(); x.arc(cx + s * 34, 62, 5, 0, TAU); x.fill(); }
    x.globalCompositeOperation = 'source-over';
    return c;
  }
  function bakeHand() {
    const c = C.make(360, 460), x = c.getContext('2d');
    const s = C.make(360, 460), sx = s.getContext('2d');
    sx.fillStyle = '#4a3a30';
    sx.translate(180, 120);
    // forearm + fist pinching a rod; a thumb and two knuckles show
    sx.beginPath(); sx.moveTo(-54, 340); sx.bezierCurveTo(-48, 220, -56, 140, -46, 70); sx.lineTo(50, 64); sx.bezierCurveTo(58, 140, 52, 230, 60, 340); sx.closePath(); sx.fill();
    sx.fillRect(-66, 210, 136, 140);
    sx.beginPath(); sx.ellipse(0, 36, 56, 52, 0, 0, TAU); sx.fill();
    for (let k = 0; k < 4; k++) { sx.beginPath(); sx.ellipse(-40 + k * 25, -2 + Math.abs(k - 1.2) * 7, 13, 21, -0.1, 0, TAU); sx.fill(); }
    sx.beginPath(); sx.ellipse(44, -20, 11, 34, 0.45, 0, TAU); sx.fill();
    x.filter = 'blur(6px)';
    x.drawImage(s, 0, 0);
    return c;
  }
  function bakeHead(kind) {
    const c = C.make(300, 300), x = c.getContext('2d');
    const shape = (dy, sc) => {
      x.save(); x.translate(150, 170 + dy); x.scale(sc, sc);
      x.beginPath();
      x.moveTo(128, 130); x.ellipse(0, 130, 128, 70, 0, 0, TAU);
      x.rect(-24, 40, 48, 70);
      x.moveTo(44, 0); x.ellipse(0, 0, 44, 54, 0, 0, TAU);
      if (kind === 'cap') { x.moveTo(-47, -18); x.ellipse(0, -18, 47, 40, 0, PI, TAU); x.closePath(); x.moveTo(8, -58); x.arc(0, -58, 8, 0, TAU); }
      if (kind === 'bun') { x.moveTo(24, -50); x.arc(0, -50, 24, 0, TAU); x.moveTo(-44, -56); x.lineTo(46, -60); x.lineTo(46, -55); x.lineTo(-44, -51); }
      if (kind === 'hat') { x.moveTo(-100, -4); x.lineTo(0, -74); x.lineTo(100, -4); x.lineTo(96, 4); x.lineTo(-96, 4); }
      if (kind === 'child') { x.moveTo(-6, -50); x.lineTo(4, -86); x.lineTo(10, -48); }
      if (kind === 'pipe') { x.moveTo(36, 10); x.lineTo(116, -40); x.lineTo(118, -36); x.lineTo(40, 16); x.rect(110, -56, 12, 16); }
      if (kind === 'fan') { x.moveTo(110, -52); x.arc(76, -52, 34, 0, TAU); x.rect(56, -20, 6, 50); }
      x.fill();
      x.restore();
    };
    x.fillStyle = '#7e4e26'; shape(0, 1);
    x.fillStyle = '#0b0604'; shape(3.5, 0.985);
    return c;
  }

  // ------------------------------------------------------------ choreography
  function pelPose(t, start) {
    const o = { tAbs: start + warp(t), fish: 'old', x: 820, y: GY, rot: 0, headTilt: 0 };
    const tq = q12(t);
    const env = M.smooth(0.7, 1.1, t) * (1 - M.smooth(8.3, 8.9, t));
    o.y -= env * 2.5 * Math.abs(Math.sin(tq * 5.2));
    o.headTilt = env * 0.03 * Math.sin(tq * 4.1);
    if (t > 1.1 && t < 2.3) { o.eye = 'wide'; o.lean = -0.07 * M.smooth(1.1, 1.3, t) * (1 - M.smooth(2.0, 2.3, t)); o.look = [0.8, -0.2]; }
    if (t >= 2.3 && t < 3.55) { o.eye = 'half'; o.beakOpen = 0.4 * M.pulse(t, 2.5, 0.14) + 0.3 * M.pulse(t, 2.78, 0.12); o.look = [1, 0]; }
    if (t >= 3.55 && t < 4.45) {
      const k = M.keys(tq, [[3.55, [820, GY, 0]], [3.7, [786, GY + 6, 0.05]], [3.85, [888, GY - 8, -0.08]], [4.05, [790, GY + 6, 0.05]], [4.2, [884, GY - 8, -0.08]], [4.4, [842, GY + 12, 0.06]]], E.inOutQuad);
      o.x = k[0]; o.y = k[1]; o.rot = k[2];
      o.eye = 'angry'; o.beakOpen = 0.6 * M.pulse(tq, 3.85, 0.1) + 0.6 * M.pulse(tq, 4.2, 0.1); o.wing = 0.5 * M.pulse(tq, 3.85, 0.12) + 0.5 * M.pulse(tq, 4.2, 0.12);
    }
    if (t >= 4.45 && t < 5.5) {
      if (t < 4.8) { const u = E.outQuad(M.inv(4.45, 4.8, t)); o.x = M.lerp(842, HIT.x, u); o.y = M.lerp(GY + 12, HIT.y, u); o.rot = M.lerp(0.06, HIT.rot, u); }
      else if (t < 5.22) { const u = M.inv(4.8, 5.22, t); o.x = M.lerp(HIT.x, 820, E.inOutQuad(u)); o.y = M.lerp(HIT.y, GY, E.inQuad(u)); o.rot = M.lerp(HIT.rot, 0.04, u); }
      else { const u = M.inv(5.22, 5.5, t); o.y = GY - 16 * Math.sin(PI * u); o.rot = 0.04 * (1 - u); }
      o.eye = t < 4.8 ? 'angry' : 'wide'; o.wing = t < 5.0 ? 0.6 : 0; o.beakOpen = t < 4.8 ? 0.3 : 0;
    }
    if (t >= 5.5 && t < 6.65) {
      o.eye = t < 5.95 ? 'wide' : 'half'; o.look = [1, -0.4];
      o.headTilt += 0.1 * M.smooth(5.55, 5.8, t) * (1 - M.smooth(6.4, 6.65, t));
      o.blink = M.pulse(t, 6.1, 0.09) > 0.3 ? 1 : 0;
    }
    if (t > 6.95 && t < 7.75) {
      o.hand = M.keys(t, [[6.95, [114, -224]], [7.1, [106, -254]], [7.22, [100, -236]], [7.32, [108, -252]], [7.42, [100, -236]], [7.75, [114, -224]]]);
      o.bell = M.clamp(1 - (t - 7.2) / 0.7) * (t > 7.2 ? 1 : 0);
      o.eye = 'happy';
    }
    return o;
  }
  function genState(t) {
    const tq = q12(t);
    const g = { x: GX, bob: 0, rear: 0, wa: -0.15, gal: null, lean: 0, head: 'gen', wob: 0, nod: 0, flag: 0, blur: 0, fade: 1, grow: 1, pel: {} };
    if (t < 1.25) {
      const u = M.clamp((tq - 0.35) / 0.85);
      g.x = M.lerp(2280, GX, E.outCubic(u));
      if (u < 1) { g.gal = tq * 13; g.bob = -7 * Math.abs(Math.sin(tq * 13)); }
    }
    g.rear = -0.1 * M.pulse(t, 1.38, 0.28);
    g.nod = 0.07 * Math.sin(tq * 20) * M.pulse(t, 1.75, 0.5);
    g.wa = -0.15 + 0.35 * M.pulse(t, 1.7, 0.5);
    if (t >= 3.5 && t < 4.82) {
      const k = M.keys(tq, [[3.5, [GX, -0.15, 0]], [3.7, [1420, 1.0, 0.12]], [3.85, [1480, -0.5, -0.04]], [4.05, [1404, 1.1, 0.12]], [4.2, [1470, -0.4, -0.04]], [4.5, [1450, -0.9, -0.06]], [4.8, [XHIT, 0.5, 0]]], E.inOutQuad);
      g.x = k[0]; g.wa = k[1]; g.lean = k[2];
      g.flag = -k[2] * 0.6;
      if (tq > 4.5) { g.gal = tq * 16; }
    }
    if (t >= 4.82 && t < 5.5) {
      const u = M.inv(4.82, 5.25, t);
      g.x = M.lerp(XHIT, GX, E.outCubic(u)); g.wa = M.lerp(0.5, -0.25, u);
      g.rear = 0.07 * M.pulse(t, 5.0, 0.18);
    }
    if (t >= 4.8 && t < 5.4) g.head = 'none';
    else if (t >= 5.4 && t < 6.6) g.head = 'pel';
    if (t >= 5.4 && t < 6.6) {
      g.wob = 0.5 * Math.exp(-(t - 5.4) * 4.5) * Math.sin((t - 5.4) * 24);
      g.pel = { eye: 'open', look: [1, -0.2], blink: M.pulse(t, 6.1, 0.09) > 0.3 ? 1 : 0 };
      g.wa = M.lerp(-0.25, 2.0, M.smooth(5.5, 5.85, t));
    }
    if (t >= 6.6) g.wob = 0.22 * Math.exp(-(t - 6.6) * 6) * Math.sin((t - 6.6) * 26);
    if (t > 6.6 && t < 7.6) g.wa = M.lerp(2.0, -0.15, M.smooth(6.62, 6.95, t));
    if (t >= 7.1) { g.wa = -0.15 - 0.5 * M.smooth(7.1, 7.35, t); g.nod = 0.16 * M.pulse(t, 7.45, 0.22); }
    const ex = M.smooth(7.6, 8.5, t);
    g.blur = ex * 16; g.fade = 1 - ex * 0.98; g.grow = 1 + ex * 0.16; g.x += ex * 70;
    return g;
  }
  // the puppeteer's hand: refit 5.0→5.4 (wrong head), swap 6.15→6.6
  function handState(t, N) {
    const out = [];
    const carry = (t0, t1, kind) => {
      if (t < t0 || t > t1 + 0.45) return;
      let hp, fist, head = null;
      if (t <= t1) { const u = E.outCubic(M.inv(t0, t1, t)); hp = [N[0] - 110 * (1 - u), N[1] - 430 * (1 - u)]; head = kind; }
      else { const u = E.inCubic(M.inv(t1, t1 + 0.45, t)); hp = [N[0] - 90 * u, N[1] - 580 * u]; }
      fist = [hp[0] - 104, hp[1] - 196];
      out.push({ hp, fist, head });
    };
    carry(5.0, 5.4, 'pel');
    carry(6.15, 6.6, 'gen');
    return out;
  }

  PEL.scene({
    id: 'shadow',
    year: 1780,
    place: '清 · 皮影戏',
    placeEn: 'Qing Dynasty · Shadow Puppetry',
    fresh: 40,
    hudDark: false,
    transitionIn: 'fade',
    init() {
      LITC = bakeLit();
      FRAME = bakeFrame();
      PAV = bakePavilion();
      FAR = bakeFar();
      GSTRIP = bakeGround();
      HAND = bakeHand();
      BAN1 = bakeBanner('来者何人！', D.red2);
      BAN2 = bakeBanner('送外卖的。', D.green2);
      OFF = C.make(1000, 600);
      OFFX = OFF.getContext('2d');
      PUFF = C.make(64, 64);
      const px = PUFF.getContext('2d'), pg = px.createRadialGradient(32, 32, 0, 32, 32, 32);
      pg.addColorStop(0, 'rgba(255,236,200,1)'); pg.addColorStop(1, 'rgba(255,236,200,0)');
      px.fillStyle = pg; px.fillRect(0, 0, 64, 64);
      const kinds = ['cap', 'bun', 'hat', 'pipe', 'plain', 'child', 'fan'];
      const sprites = {};
      for (const k of kinds) sprites[k] = bakeHead(k);
      HEADS = [['cap', 70, 1004, 1.05], ['bun', 222, 1012, 0.92], ['hat', 372, 996, 1.0], ['pipe', 540, 1010, 1.0], ['plain', 700, 1020, 1.08], ['cap', 862, 1006, 0.98], ['bun', 1010, 1016, 0.94], ['child', 1150, 960, 0.72], ['cap', 1150, 1040, 1.06], ['hat', 1318, 1000, 1.02], ['plain', 1480, 1012, 0.96], ['fan', 1630, 1004, 1.0], ['cap', 1800, 1010, 1.06]].map(([k, x, y, s], i) => ({ k, x, y, s, c: sprites[k], i }));
      // where the general's head must be when the wheel hits it
      const a = HIT.rot, p = [122 + 78 * Math.cos(-0.6), -78 + 78 * Math.sin(-0.6)];
      const ry = p[0] * Math.sin(a) + p[1] * Math.cos(a);
      HIT.y = Math.round(GY - 390 * SG - ry);
      const hx = HIT.x + p[0] * Math.cos(a) - p[1] * Math.sin(a);
      XHIT = Math.round(hx + 20 + 8 * SG);
    },
    render(ctx, t) {
      const st = this.start;
      const scroll = 520 * warp(t), farS = 60 * warp(t);
      // gongs & cymbals / the pop: the whole stage shudders
      let shx = 0, shy = 0;
      for (const [t0, A] of [[3.6, 7], [4.8, 4]]) if (t > t0 && t < t0 + 0.45) { const d = t - t0; shx += A * Math.exp(-d * 9) * Math.sin(d * 70); shy += A * 0.4 * Math.exp(-d * 9) * Math.cos(d * 60); }
      ctx.save();
      ctx.fillStyle = '#140805'; ctx.fillRect(0, 0, W, H);
      ctx.translate(shx, shy);
      // ---- the lit screen
      ctx.drawImage(LITC, SX0, SY0);
      ctx.save();
      ctx.beginPath(); ctx.rect(SX0, SY0, SW, SH); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      const flare = t > 3.6 ? 0.28 * Math.exp(-(t - 3.6) * 5) : 0;
      LAMPS.forEach(([lx, ly, r], i) => {
        const a = 0.07 + 0.06 * PEL.noise(t * 7 + i * 3, i * 5) + 0.025 * Math.sin(t * 19 + i * 2) + flare;
        const ox = 8 * (PEL.noise(t * 3, i + 9) - 0.5), oy = 6 * (PEL.noise(t * 3, i + 19) - 0.5);
        const g = ctx.createRadialGradient(lx + ox, ly + oy, 0, lx + ox, ly + oy, r * 0.75);
        g.addColorStop(0, `rgba(255,196,120,${Math.max(0, a).toFixed(3)})`); g.addColorStop(1, 'rgba(255,196,120,0)');
        ctx.fillStyle = g; ctx.fillRect(lx - r * 0.78, ly - r * 0.78, r * 1.56, r * 1.56);
      });
      // ---- everything pressed to (or near) the screen: multiply
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.5;
      ctx.drawImage(FAR, SX0 - 260 - farS, SY1 - 640 + 10, FAR.width * 2, FAR.height * 2);
      ctx.globalAlpha = 1;
      // pavilion + swinging lanterns
      ctx.drawImage(PAV, 150, GY - 590);
      for (const [lx, ph] of [[164, 0], [576, 1.7]]) {
        const sw = Math.sin(t * 2.2 + ph) * 0.08;
        ctx.save(); ctx.translate(lx, GY - 560 + 252); ctx.rotate(sw);
        ctx.strokeStyle = D.edge; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.stroke();
        piece(ctx, G.ellipse(0, 40, 13, 17, 0, 18), D.red, (h) => { for (let k = -1; k <= 1; k++) h.rect(-1 + k * 6, 27, 2, 26); }, 1.6);
        piece(ctx, [[-8, 22], [8, 22], [8, 26], [-8, 26]], D.yellow, null, 1);
        piece(ctx, [[-8, 54], [8, 54], [6, 76], [-6, 76]], D.yellow, (h) => { for (let k = 0; k < 3; k++) h.rect(-4 + k * 3.4, 60, 1.2, 14); }, 1);
        ctx.restore();
      }
      // road strip
      const off = ((scroll % PW) + PW) % PW;
      for (let x = SX0 - off; x < SX1; x += PW) ctx.drawImage(GSTRIP, x, GY - 22);
      // ---- the general
      const g = genState(t);
      let N = [g.x - 8 * SG, GY - 360 * SG];
      if (g.blur > 0.3) {
        const bw = 900 * g.grow, bh = 820 * g.grow;
        const cx = g.x, cy = GY - 300;
        offScreen(ctx, g.blur, M.clamp(g.blur / 10), g.fade, cx - bw / 2, cy - bh / 2 - 60, bw, bh, (c) => {
          c.save(); c.translate(cx, GY); c.scale(g.grow, g.grow); c.translate(-cx, -GY);
          drawGeneral(c, g, t); c.restore();
        });
      } else N = drawGeneral(ctx, g, t).N;
      // the knocked-off head: flies, leaves the screen plane, blurs and falls
      if (t >= 4.8 && t < 5.7) {
        const u = t - 4.8, x0 = XHIT - 8 * SG, y0 = GY - 360 * SG;
        const hx = x0 + 430 * u, hy = y0 - 640 * u + 2000 * u * u, rot = -9 * u;
        const bl = M.smooth(0.12, 0.45, u) * 12;
        offScreen(ctx, bl, M.smooth(0.12, 0.45, u) * 0.8, 1 - M.smooth(0.3, 0.8, u) * 0.6, hx - 260, hy - 260, 520, 420, (c) => looseHead(c, 'gen', hx, hy, rot, t));
      }
      // the spare pelican head, plucked off at 6.6
      if (t >= 6.6 && t < 7.3) {
        const u = t - 6.6, hx = N[0] - 60 * u, hy = N[1] - 300 * u + 1900 * u * u, rot = 5 * u;
        const bl = M.smooth(0.05, 0.35, u) * 12;
        offScreen(ctx, bl, M.smooth(0.05, 0.35, u) * 0.8, 1 - M.smooth(0.25, 0.6, u) * 0.6, hx - 260, hy - 160, 420, 320, (c) => looseHead(c, 'pel', hx, hy, rot, t, { eye: 'closed' }));
      }
      // the puppeteer's hand + rod, carrying a head
      for (const hs of handState(t, N)) {
        if (hs.head) looseHead(ctx, hs.head, hs.hp[0], hs.hp[1], 0.05, t, { eye: 'open', look: [1, -0.2] });
        // the puppeteer reaches down from above the screen
        rod(ctx, hs.hp[0] - 2, hs.hp[1] - 6, hs.fist[0] + 4, hs.fist[1] + 22, 4.4);
        ctx.save(); ctx.globalAlpha = 0.9; ctx.translate(hs.fist[0], hs.fist[1]); ctx.scale(1.12, -1.12); ctx.drawImage(HAND, -180, -150); ctx.restore();
      }
      // ---- banners (vertical text, cut out of the hide) on rods
      const banner = (img, cx, top, t0, t1) => {
        if (t < t0 || t > t1 + 0.5) return;
        const tq = q12(t);
        let dy = (1 - E.outBack(M.clamp((tq - t0) / 0.3))) * 760, rot = Math.sin(t * 2.6) * 0.012;
        if (t > t1) { const v = (t - t1) / 0.4; dy += v * v * 900; rot += v * 0.25; }
        ctx.save(); ctx.translate(cx, top + dy); ctx.rotate(rot);
        ctx.drawImage(img, -img.width / 2, 0);
        const bt = ctx.getTransform().transformPoint(new DOMPoint(0, img.height - 30));
        ctx.restore();
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); rod(ctx, bt.x, bt.y, bt.x + 40, 1020, 4.4); ctx.restore();
      };
      banner(BAN1, 1188, 166, 1.2, 3.5);
      banner(BAN2, 600, 166, 2.4, 3.5);
      // ---- the pelican puppet
      drawPelican(ctx, pelPose(t, st));
      ctx.restore(); // screen clip + multiply
      // ---- the carved stage + audience (in front of the screen)
      ctx.drawImage(FRAME, 0, 0);
      // pipe smoke, backlit
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const pipe = HEADS[3], bx = pipe.x + (116 - 0) * pipe.s, by = pipe.y + (-48) * pipe.s;
      for (let i = 0; i < 7; i++) {
        const a = (((t * 0.32 + i / 7) % 1) + 1) % 1;
        const px = bx + Math.sin(a * 5 + i) * 18 + a * 40, py = by - a * 300, rr = 12 + a * 60;
        ctx.globalAlpha = 0.16 * (1 - a) * Math.min(1, a * 6);
        ctx.drawImage(PUFF, px - rr, py - rr, rr * 2, rr * 2);
      }
      ctx.restore();
      for (const hd of HEADS) {
        let dy = Math.sin(t * 0.8 + hd.i * 1.7) * 1.5;
        dy -= 9 * M.pulse(t, 3.72, 0.16) + 5 * M.pulse(t, 4.9, 0.14);
        if (hd.i % 3 === 0) dy -= 3.5 * Math.abs(Math.sin((t - 5.4) * 13)) * M.smooth(5.4, 5.6, t) * (1 - M.smooth(6.6, 7.0, t));
        const dx = Math.sin(t * 0.6 + hd.i) * 2;
        if (hd.k === 'child') {
          const up = M.smooth(4.85, 5.0, t) * (1 - M.smooth(6.5, 6.8, t));
          if (up > 0) {
            const sx = hd.x + 20, sy = hd.y + 40 + dy, ang = -1.2 + Math.sin(t * 9) * 0.06;
            const ex = sx + Math.cos(ang) * 90 * up, ey = sy + Math.sin(ang) * 90 * up;
            ctx.strokeStyle = '#7e4e26'; ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey - 1.5); ctx.stroke();
            ctx.strokeStyle = '#0b0604'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey + 1); ctx.stroke();
          }
        }
        ctx.drawImage(hd.c, hd.x - 150 * hd.s + dx, hd.y - 170 * hd.s + dy, 300 * hd.s, 300 * hd.s);
      }
      ctx.restore();
      C.noiseOverlay(ctx, t, 0.035);
    },
    cues: [
      { t: 1.2, sfx: 'gong' },
      { t: 3.6, sfx: 'clang' },
      { t: 4.5, sfx: 'whoosh', gain: 0.5 },
      { t: 4.8, sfx: 'pop' },
      { t: 5.4, sfx: 'boing' },
      { t: 6.6, sfx: 'gong' },
      { t: 7.2, sfx: 'bell' },
    ],
  });
})();
