// ============================================================================
// 2026 · 国家博物馆 · 撒哈拉岩画特展 (6 bars)
// The cave painting now hangs in a museum (finally: a precise address!).
// The caveman has been sitting in the painting waiting for 6,000 years.
// The pelican arrives, a painted arm reaches out of the rock and takes the
// (fossilised) fish, then paints a 4-star review: "鱼有点不新鲜".
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = PEL.W, H = PEL.H;
  const FLOOR_Y = 792;
  const STOP = 2.4, GO = 12.0; // stopped for 9.6 s = 8 pedal revolutions → crank stays in phase
  // exhibit: crop of the cave rock (world coords of the cave scene)
  const CROP = { x: 380, y: 300, w: 1000, h: 620 };
  const EX = { x: 990, y: 104, k: 0.72 }; // museum-world placement + scale
  const ZC = [1180, 470]; // zoom centre (screen)
  const RA = () => PEL.rockart;
  let wall, floor, exhibitCanvas, exCtx, paintLayer, plCtx, rockMask, vignetteC;
  const PEL_STYLE = { outline: '#2b2620', outlineW: 3, palette: { fish: '#9aa58a' } };

  function camX(t) {
    if (t < 0) return Math.max(-1300, -1000 + 420 * t);
    if (t < STOP) return M.lerp(-1000, 0, E.outCubic(t / STOP));
    if (t < GO) return 0;
    const tt = t - GO; // accelerate away: 300 px/s after 1.2 s
    return tt < 1.2 ? (300 * tt * tt) / 2.4 : 180 + 300 * (tt - 1.2);
  }
  function zoom(t) {
    return M.keys(t, [[3.6, 1], [4.6, 1.42], [10.9, 1.42], [12.0, 1]], E.inOutCubic);
  }
  // museum-world → screen
  function S(t) {
    const cx = camX(t), z = zoom(t);
    return {
      cx, z,
      x: (wx) => (wx - cx - ZC[0]) * z + ZC[0],
      y: (wy) => (wy - ZC[1]) * z + ZC[1],
      apply(ctx) {
        ctx.translate(ZC[0], ZC[1]);
        ctx.scale(z, z);
        ctx.translate(-ZC[0] - cx, -ZC[1]);
      },
    };
  }

  // ------------------------------------------------------------ statics ----
  function buildWall() {
    const w = 4200, h = H, c = C.make(w, h), x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, FLOOR_Y);
    g.addColorStop(0, '#e9e4db');
    g.addColorStop(0.5, '#f2eee7');
    g.addColorStop(1, '#ebe5dc');
    x.fillStyle = g;
    x.fillRect(0, 0, w, FLOOR_Y);
    // plaster micro texture
    const r = PEL.rng(5);
    for (let i = 0; i < 26000; i++) {
      x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.05)';
      x.fillRect(r() * w, r() * FLOOR_Y, 2, 2);
    }
    // ceiling band + track rail
    x.fillStyle = '#d9d3c9';
    x.fillRect(0, 0, w, 46);
    x.fillStyle = '#2d2a27';
    x.fillRect(0, 46, w, 6);
    // baseboard
    x.fillStyle = '#d6cfc3';
    x.fillRect(0, FLOOR_Y - 14, w, 14);
    x.fillStyle = 'rgba(0,0,0,0.12)';
    x.fillRect(0, FLOOR_Y - 14, w, 2);
    return c;
  }
  function buildFloor() {
    const w = 4200, h = H - FLOOR_Y, c = C.make(w, h), x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#b89a72');
    g.addColorStop(1, '#d2b893');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    const r = PEL.rng(9);
    // planks: horizontal boards (side view) with staggered joints and grain
    let y = 0, row = 0;
    while (y < h) {
      const ph = 10 + row * 4.2;
      x.fillStyle = `rgba(80,50,20,${0.06 + r() * 0.07})`;
      x.fillRect(0, y, w, ph);
      for (let gx = 0; gx < w; gx += 6) {
        x.fillStyle = `rgba(90,60,30,${r() * 0.06})`;
        x.fillRect(gx, y + r() * ph, 6 + r() * 30, 1);
      }
      let jx = r() * 300;
      while (jx < w) {
        x.fillStyle = 'rgba(60,35,15,0.35)';
        x.fillRect(jx, y, 2, ph);
        jx += 260 + r() * 420;
      }
      x.fillStyle = 'rgba(60,35,15,0.3)';
      x.fillRect(0, y + ph - 1, w, 1.2);
      y += ph;
      row++;
    }
    return c;
  }
  // small framed artworks from earlier eras (easter eggs), drawn in museum world coords
  function drawGallery(x) {
    // exhibition title on the wall
    T.draw(x, '撒哈拉岩画特展', -1180, 330, { size: 88, font: 'serif', weight: 900, color: '#2b2620' });
    T.draw(x, 'ROCK ART OF THE SAHARA · c. 4000 BC', -1176, 380, { size: 22, font: 'serif', weight: 700, color: '#8a7f72', spacing: 6 });
    x.fillStyle = '#b8432f';
    x.fillRect(-1176, 404, 80, 5);
    T.draw(x, '六千年前，有人在岩壁上画下了一条鱼。', -1176, 460, { size: 26, font: 'serif', color: '#5d554c' });
    T.draw(x, '学者们至今不知道它的含义。', -1176, 500, { size: 26, font: 'serif', color: '#5d554c' });
    // framed wave print
    frame(x, -560, 190, 300, 210, '#1d1b19', () => {
      x.fillStyle = '#efe6d2';
      x.fillRect(-560, 190, 300, 210);
      C.fill(x, G.spline([[-560, 400], [-540, 320], [-480, 250], [-410, 240], [-370, 270], [-400, 300], [-430, 290], [-450, 320], [-420, 380], [-300, 400]], 6, true), '#22406b');
      C.fill(x, G.spline([[-480, 252], [-420, 236], [-380, 262], [-400, 276], [-430, 262]], 5, true), '#f4efe2');
      C.fill(x, [[-330, 400], [-300, 352], [-270, 400]], '#e9e4db');
      C.fill(x, [[-316, 376], [-300, 352], [-284, 376]], '#22406b');
    });
    label(x, -400, 440, '神奈川冲浪里（仿）');
    // amphora on a plinth
    x.fillStyle = '#f6f3ee';
    x.fillRect(20, 560, 200, 232);
    x.fillStyle = 'rgba(0,0,0,0.06)';
    x.fillRect(20, 560, 200, 8);
    const amph = G.spline([[96, 300], [144, 300], [140, 330], [176, 380], [184, 450], [160, 520], [134, 556], [106, 556], [80, 520], [56, 450], [64, 380], [100, 330]], 6, true);
    C.fill(x, amph, '#c8642c');
    x.save();
    C.path(x, amph);
    x.clip();
    x.fillStyle = '#16120f';
    x.fillRect(40, 300, 170, 56);
    x.fillRect(40, 470, 170, 100);
    C.fill(x, G.ellipse(118, 420, 26, 18, 0, 16), '#16120f');
    x.restore();
    C.stroke(x, G.quad([82, 340], [56, 360], [72, 390], 8), '#16120f', 6);
    C.stroke(x, G.quad([158, 340], [184, 360], [168, 390], 8), '#16120f', 6);
    label(x, 120, 610, '黑绘双耳瓶（复制品）');
    // pointillist canvas
    frame(x, 380, 220, 230, 170, '#b08a4a', () => {
      const r = PEL.rng(4);
      for (let i = 0; i < 900; i++) {
        const px = 380 + r() * 230, py = 220 + r() * 170;
        const col = py < 260 ? r.pick(['#9fc3d9', '#c7d9e6', '#e6d9b0']) : py < 300 ? r.pick(['#6f9fbf', '#e0d49a', '#8db7cf']) : r.pick(['#5e8f3a', '#86b04a', '#e9b44c', '#3e6a2e']);
        x.fillStyle = col;
        x.beginPath();
        x.arc(px, py, 2.6, 0, M.TAU);
        x.fill();
      }
    });
    label(x, 495, 430, '大碗岛（局部）');
    // pixel piece far right
    frame(x, 2150, 230, 200, 200, '#1d1b19', () => {
      x.fillStyle = '#1a1c3a';
      x.fillRect(2150, 230, 200, 200);
      const px = [[0, 0, 0, 1, 1, 0, 0, 0], [0, 0, 1, 1, 1, 1, 1, 1], [0, 1, 1, 1, 1, 0, 0, 0], [1, 1, 1, 1, 0, 0, 0, 0], [0, 1, 1, 1, 0, 0, 0, 0], [0, 0, 1, 0, 1, 0, 0, 0], [0, 1, 0, 1, 0, 1, 0, 0], [0, 0, 1, 0, 1, 0, 0, 0]];
      px.forEach((row, j) => row.forEach((v, i) => {
        if (v) {
          x.fillStyle = j > 4 ? '#ffd23f' : '#f4f4f4';
          x.fillRect(2186 + i * 16, 266 + j * 16, 16, 16);
        }
      }));
    });
    label(x, 2250, 470, '8-bit 鹈鹕（1987）');
  }
  function frame(x, fx, fy, fw, fh, col, inner) {
    x.save();
    x.shadowColor = 'rgba(40,30,20,0.28)';
    x.shadowBlur = 24;
    x.shadowOffsetY = 12;
    x.fillStyle = col;
    x.fillRect(fx - 16, fy - 16, fw + 32, fh + 32);
    x.restore();
    x.fillStyle = '#f7f4ee';
    x.fillRect(fx - 6, fy - 6, fw + 12, fh + 12);
    x.save();
    x.beginPath();
    x.rect(fx, fy, fw, fh);
    x.clip();
    inner();
    x.restore();
  }
  function label(x, cx, y, str) {
    T.draw(x, str, cx, y, { size: 18, font: 'serif', color: '#6d655b', align: 'center' });
  }

  // rock-slab mask in exhibit-local (crop) coords
  function slabPoly() {
    const pts = [];
    const r = PEL.rng(77);
    const n = 40;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * M.TAU;
      const jag = PEL.fbm(i * 0.4, 1, 3, 12);
      const rx = CROP.w / 2 - 6 - jag * 70 - r() * 14, ry = CROP.h / 2 - 6 - jag * 60 - r() * 14;
      const sq = 0.5; // squarish ellipse
      const c = Math.cos(a), s = Math.sin(a);
      pts.push([CROP.w / 2 + Math.sign(c) * Math.pow(Math.abs(c), sq) * rx, CROP.h / 2 + Math.sign(s) * Math.pow(Math.abs(s), sq) * ry]);
    }
    return pts;
  }

  function fossil(x, cx, cy, s, rot) {
    const P = (pts) => G.transform(pts, cx, cy, s, rot);
    C.fill(x, P(G.spline([[-60, 0], [-20, -26], [36, -20], [62, 0], [36, 20], [-20, 26]], 6, true)), '#a59d90');
    C.fill(x, P([[-56, 0], [-92, -26], [-80, 0], [-92, 26]]), '#a59d90');
    C.stroke(x, P(G.spline([[-60, 0], [-20, -26], [36, -20], [62, 0], [36, 20], [-20, 26]], 6, true)), '#5f584f', 3 * s, true);
    C.stroke(x, P([[-50, 0], [50, 0]]), '#5f584f', 3 * s);
    for (let i = 0; i < 7; i++) {
      const xx = -40 + i * 12;
      C.stroke(x, P(G.quad([xx, 0], [xx - 3, -10], [xx + 2, -18 + Math.abs(i - 3) * 2], 4)), '#5f584f', 2 * s);
      C.stroke(x, P(G.quad([xx, 0], [xx - 3, 10], [xx + 2, 18 - Math.abs(i - 3) * 2], 4)), '#5f584f', 2 * s);
    }
    C.fill(x, P(G.circle(44, -4, 5, 8)), '#5f584f');
    // stone speckle
    for (let i = 0; i < 14; i++) {
      const p = P([[-50 + PEL.hash(i, 1) * 100, -14 + PEL.hash(i, 2) * 28]])[0];
      C.fill(x, G.circle(p[0], p[1], 1.5 * s, 5), 'rgba(80,70,60,0.5)');
    }
  }

  function person(x, px, py, o) {
    // flat modern visitor: o = {coat, hair, skin, face: 1|-1, phone, h}
    const h = o.h || 1;
    const f = o.face || 1;
    const skin = o.skin || '#e9c4a0';
    x.save();
    x.translate(px, py);
    x.scale(h, h);
    // legs + shoes
    C.fill(x, [[-15, -10], [-4, -10], [-3, -118], [-17, -118]], o.legs || '#2b2c34');
    C.fill(x, [[4, -10], [15, -10], [17, -118], [3, -118]], o.legs || '#24252c');
    C.fill(x, G.spline([[-22, 0], [-2, 0], [-2, -11], [-18, -12]], 3, true), '#1d1b19');
    C.fill(x, G.spline([[2, 0], [24 * (f > 0 ? 1 : 0.8), 0], [20, -11], [4, -12]], 3, true), '#1d1b19');
    // back arm
    C.fill(x, G.tube([[-14 * f, -222], [-22 * f, -170], [-18 * f, -128]], 13), shade(o.coat, -18));
    // coat
    C.fill(x, G.spline([[-28, -108], [-25, -214], [-14, -238], [0, -242], [14, -238], [25, -214], [28, -108]], 6, true), o.coat);
    C.fill(x, [[-28, -108], [28, -108], [28, -116], [-28, -116]], shade(o.coat, -14));
    C.fill(x, [[-6, -240], [6, -240], [0, -214]], '#f4efe6');
    C.stroke(x, [[0, -214], [0, -120]], shade(o.coat, -22), 2);
    // neck + head
    C.fill(x, G.tube([[0, -238], [0, -256]], 15), skin);
    C.fill(x, G.ellipse(3 * f, -280, 21, 25, 0, 24), skin);
    C.fill(x, G.ellipse(18 * f, -278, 4, 6, 0, 8), skin);
    C.fill(x, G.spline([[-20 * f, -268], [-22 * f, -296], [-4 * f, -308], [16 * f, -304], [24 * f, -290], [8 * f, -294], [-10 * f, -282]], 5, true), o.hair || '#2b2420');
    C.fill(x, G.circle(12 * f, -282, 2.4, 6), '#1d1b19');
    // front arm (or phone arm)
    if (o.phone) {
      C.fill(x, G.tube([[12 * f, -224], [30 * f, -252], [26 * f, -282]], 13), o.coat);
      C.fill(x, G.circle(26 * f, -286, 7, 8), skin);
      x.fillStyle = '#1d1b19';
      PEL.roundRect(x, f > 0 ? 20 : -34, -312, 14, 26, 3);
      x.fill();
      if (o.flash > 0) {
        const g = x.createRadialGradient(28 * f, -300, 0, 28 * f, -300, 140 * o.flash);
        g.addColorStop(0, `rgba(255,255,255,${o.flash})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g;
        x.fillRect(-170, -450, 340, 300);
      }
    } else {
      C.fill(x, G.tube([[12 * f, -222], [20 * f, -170], [16 * f, -126]], 13), o.coat);
      C.fill(x, G.circle(16 * f, -122, 7, 8), skin);
    }
    if (o.bubble) bubble(x, 40 * f, -330, o.bubble, o.bubbleA, f < 0, 22);
    x.restore();
  }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const c = (v) => Math.max(0, Math.min(255, v + amt));
    return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
  }
  function bubble(x, bx, by, str, a, left, size = 30) {
    if (!a) return;
    x.save();
    x.globalAlpha *= a;
    x.font = `700 ${size}px ${T.FONTS.sans}`;
    const w = x.measureText(str).width + 44, h = size + 30;
    const ox = left ? bx - w : bx;
    const s = 0.8 + 0.2 * E.outBack(Math.min(1, a));
    x.translate(bx, by);
    x.scale(s, s);
    x.translate(-bx, -by);
    x.shadowColor = 'rgba(40,30,20,0.25)';
    x.shadowBlur = 18;
    x.shadowOffsetY = 6;
    x.fillStyle = '#fffdf8';
    PEL.roundRect(x, ox, by - h, w, h, h / 2);
    x.fill();
    x.shadowColor = 'transparent';
    C.fill(x, left ? [[bx - 30, by - 4], [bx - 6, by + 16], [bx - 50, by - 4]] : [[bx + 30, by - 4], [bx + 6, by + 16], [bx + 50, by - 4]], '#fffdf8');
    T.draw(x, str, ox + 22, by - 16, { size, font: 'sans', weight: 700, color: '#2b2620' });
    x.restore();
  }

  function star(cx, cy, r) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * M.TAU, rr = i % 2 ? r * 0.45 : r;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    return pts;
  }

  // renders the living rock painting at museum-local time t into exhibitCanvas
  // painted fish skeleton (the delivered fossil, now part of the painting)
  function boneFish(x, ra, fx, fy, k, sc) {
    const S = (px, py) => [fx + px * sc, fy + py * sc];
    C.brush(x, [S(-90 * k, 0), S(90 * k, 0)], 12 * sc, ra.COL.red, { taper: 0.15, seed: 2 });
    for (let i = 0; i < 7; i++) {
      const xx = -66 + i * 21, hh = (34 - Math.abs(i - 3) * 4) * k;
      C.brush(x, [S(xx + 6, -hh), S(xx, 0), S(xx + 6, hh)], 7 * sc, ra.COL.red, { taper: 0.25, seed: 3 + i });
    }
    C.fill(x, G.ellipse(...S(104 * k, 0), 22 * k * sc, 18 * k * sc, 0, 12), ra.COL.red);
    C.fill(x, G.circle(...S(110 * k, -4), 5 * k * sc, 8), ra.COL.white);
    C.brush(x, [S(-90, 0), S(-128, -34 * k), S(-122, 0), S(-128, 34 * k), S(-90, 0)], 9 * sc, ra.COL.red, { taper: 0.15, seed: 9 });
  }
  // two-segment arm IK in RA.human's angle convention (0 = straight down, x = sin, y = cos)
  function armIK(sh, target, l) {
    const dx = target[0] - sh[0], dy = target[1] - sh[1];
    const d = Math.min(Math.hypot(dx, dy), 2 * l * 0.999);
    const phi = Math.atan2(dx, dy), b = Math.acos(d / (2 * l));
    return [phi - b, 2 * b];
  }

  // the pelican lifts its head to hold the fish up to the painting
  function pelPose(t) {
    return {
      neck: M.keys(t, [[4.4, 0], [5.0, 1], [5.9, 1], [6.4, 0]]),
      headTilt: M.keys(t, [[4.4, 0], [5.0, -0.35], [5.9, -0.35], [6.4, 0]]),
      beakOpen: M.keys(t, [[5.0, 0], [5.3, 0.9], [5.8, 0.9], [6.1, 0]]),
    };
  }

  // renders the living rock painting at museum-local time t into exhibitCanvas.
  // beak = the pelican's beak tip in ROCK coordinates (only needed during the handover)
  function renderExhibit(ra, t, beak) {
    exCtx.setTransform(1, 0, 0, 1, 0, 0);
    exCtx.clearRect(0, 0, CROP.w, CROP.h);
    exCtx.drawImage(ra.rock, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, CROP.w, CROP.h);
    plCtx.setTransform(1, 0, 0, 1, 0, 0);
    plCtx.clearRect(0, 0, CROP.w, CROP.h);
    plCtx.save();
    plCtx.translate(-CROP.x, -CROP.y);
    // the order: fish + tally (as painted 6000 years ago)
    const fishOutline = G.transform(G.spline([[-60, 0], [-16, -32], [40, -22], [70, 0], [40, 22], [-16, 32]], 8, true), 980, 520, 1.6);
    const tailOutline = G.transform([[-56, 0], [-96, -30], [-84, 0], [-96, 30], [-56, 0]], 980, 520, 1.6);
    C.brush(plCtx, fishOutline, 10, ra.COL.red, { taper: 0.18, seed: 5, rough: 0.35 });
    C.brush(plCtx, tailOutline, 10, ra.COL.red, { taper: 0.18, seed: 6, rough: 0.35 });
    C.fill(plCtx, G.circle(1052, 512, 7, 8), ra.COL.red);
    C.brush(plCtx, [[1170, 460], [1166, 580]], 14, ra.COL.red, { taper: 0.18, seed: 7, rough: 0.35 });
    // the caveman: sitting & waiting → jumps up when the bell rings
    const SC = 2.1, HOME = 760, ARM = 26 * SC;
    const up = E.outBack(M.inv(2.8, 3.4, t));
    const turn = M.smooth(3.9, 4.3, t);
    const sitPose = { ll: [1.45, -1.6], rl: [1.25, -1.45], la: [2.0, 1.2], ra: [-0.4, -0.3] };
    const standPose = { ll: [0.18, -0.05], rl: [-0.18, 0.05], la: [0.4, 0.3], ra: [-0.4, -0.3] };
    const pose = {};
    for (const k of ['ll', 'rl', 'la', 'ra']) pose[k] = [M.lerp(sitPose[k][0], standPose[k][0], up), M.lerp(sitPose[k][1], standPose[k][1], up)];
    // walk over to the pelican's beak, take the fish, walk back home (no stretching arms)
    const tgt = beak || [HOME - 260, 660];
    const stopX = M.clamp(tgt[0] + 0.62 * ARM + 11 * SC, 470, HOME - 40);
    const outK = E.inOutSine(M.inv(4.4, 5.2, t)), backK = E.inOutSine(M.inv(5.6, 6.4, t));
    const cx = M.lerp(M.lerp(HOME, stopX, outK), HOME, backK);
    const walking = (t > 4.4 && t < 5.2) || (t > 5.6 && t < 6.4);
    const ph = (HOME - cx) / 34; // stride phase follows distance travelled
    let hipY = M.lerp(800, 690, up);
    if (walking) {
      const sw = Math.sin(ph);
      pose.ll = [0.05 + 0.42 * sw, -0.05 - 0.35 * Math.max(0, Math.sin(ph + 1.3))];
      pose.rl = [-0.05 - 0.42 * sw, -0.05 - 0.35 * Math.max(0, -Math.sin(ph + 1.3))];
      pose.la = [0.35 - 0.3 * sw, 0.25];
      pose.ra = [-0.35 - 0.3 * sw, -0.25];
      hipY -= 7 * Math.abs(Math.cos(ph));
    }
    // reach for the fish with ONE normal-length arm (IK), crouching a little if needed
    const reach = M.keys(t, [[5.05, 0], [5.3, 1], [5.5, 1], [5.75, 0]], E.inOutCubic);
    if (reach > 0) {
      const sh0 = [cx - 11 * SC, hipY - 58 * SC];
      const need = Math.max(0, Math.hypot(tgt[0] - sh0[0], tgt[1] - sh0[1]) - 2 * ARM * 0.95);
      hipY += need * 0.9 * reach;
      pose.ll = [M.lerp(pose.ll[0], 0.5, reach * Math.min(1, need / 40)), M.lerp(pose.ll[1], -0.9, reach * Math.min(1, need / 40))];
      pose.rl = [M.lerp(pose.rl[0], -0.2, reach * Math.min(1, need / 40)), M.lerp(pose.rl[1], -0.6, reach * Math.min(1, need / 40))];
      const sh = [cx - 11 * SC, hipY - 58 * SC];
      const ik = armIK(sh, tgt, ARM);
      pose.ra = [M.lerp(pose.ra[0], ik[0], reach), M.lerp(pose.ra[1], ik[1], reach)];
    }
    const holding = t >= 5.5;
    if (holding && reach < 1) {
      const hold = [-0.95, -1.1]; // forearm raised, carrying the fish
      const k = 1 - reach;
      pose.ra = [M.lerp(pose.ra[0], hold[0], k), M.lerp(pose.ra[1], hold[1], k)];
    }
    // left arm paints the review stars once he is home again
    const paintArm = t > 6.5 && t < 9.4;
    if (paintArm) pose.la = [2.2 + Math.sin(t * 10) * 0.25, 0.2];
    pose.headX = walking && t < 5.6 ? -6 : M.lerp(0, -6, turn) * (t < 6.4 ? 1 : 0.4);
    const cm = ra.human(plCtx, cx, hipY, SC, pose, { decor: true, feather: true, cloth: ra.COL.yellow });
    // eye: wide when the pelican arrives
    if (t > 3.0 && t < 5.0) C.fill(plCtx, G.circle(cm.head[0] - 6, cm.head[1] - 4, 6, 10), ra.COL.white);
    // the delivered fossil becomes a painted fish skeleton in his hand
    if (holding) {
      const k = E.outBack(M.inv(5.5, 5.8, t));
      boneFish(plCtx, ra, cm.handR[0] - 10, cm.handR[1] - 6, Math.max(0.2, k), 0.55);
    }
    // the review: four stars painted on the rock (+ an unfinished fifth)
    for (let i = 0; i < 5; i++) {
      const t0 = 6.6 + i * 0.6;
      const k = i < 4 ? E.inOutQuad(M.inv(t0, t0 + 0.45, t)) : 0.35 * E.inOutQuad(M.inv(t0, t0 + 0.3, t));
      if (k <= 0) continue;
      const st = star(1010 + i * 68, 470, 28);
      C.brush(plCtx, G.partial(st, k), 8, ra.COL.red, { taper: 0.1, seed: 30 + i, rough: 0.3 });
      if (i < 4 && k >= 1) C.fill(plCtx, star(1010 + i * 68, 470, 20), ra.COL.red);
    }
    plCtx.restore();
    // flake + absorb (offset into the cave's erosion map)
    const lx = plCtx;
    lx.save();
    lx.globalCompositeOperation = 'destination-out';
    lx.globalAlpha = 0.7;
    lx.drawImage(ra.erosion, -CROP.x, -CROP.y);
    lx.globalCompositeOperation = 'source-atop';
    lx.globalAlpha = 0.3;
    lx.drawImage(ra.rock, -CROP.x, -CROP.y);
    lx.restore();
    exCtx.globalAlpha = 0.9;
    exCtx.globalCompositeOperation = 'multiply';
    exCtx.drawImage(paintLayer, 0, 0);
    exCtx.globalCompositeOperation = 'source-over';
    exCtx.globalAlpha = 0.35;
    exCtx.drawImage(paintLayer, 0, 0);
    exCtx.globalCompositeOperation = 'lighten';
    exCtx.globalAlpha = 0.5;
    exCtx.drawImage(paintLayer, 0, 0);
    exCtx.globalCompositeOperation = 'source-over';
    exCtx.globalAlpha = 1;
    return { reach, hipY, cx };
  }
  // places the slab (with shadow + bevel) at (x, y) with scale k
  function placeSlab(ctx, X, Y, K) {
    if (!rockMask) rockMask = slabPoly();
    ctx.save();
    ctx.translate(X, Y);
    ctx.scale(K, K);
    ctx.save();
    ctx.shadowColor = 'rgba(40,25,10,0.45)';
    ctx.shadowBlur = 50;
    ctx.shadowOffsetX = 10;
    ctx.shadowOffsetY = 26;
    C.fill(ctx, rockMask, '#8a5a36');
    ctx.restore();
    ctx.save();
    C.path(ctx, rockMask);
    ctx.clip();
    ctx.drawImage(exhibitCanvas, 0, 0);
    // edge bevel
    ctx.lineWidth = 26;
    ctx.strokeStyle = 'rgba(70,35,15,0.35)';
    C.path(ctx, rockMask);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }
  // shared with the finale: draw the exhibit in its final state
  PEL.museumSlab = function (ctx, x, y, k, t = 14) {
    const ra = RA();
    if (!ra || !ra.rock || !exhibitCanvas) return false;
    renderExhibit(ra, t);
    placeSlab(ctx, x, y, k);
    return true;
  };

  // ----------------------------------------------------------------- scene --
  PEL.scene({
    id: 'museum',
    year: 2026,
    place: '国家博物馆 · 撒哈拉岩画特展',
    placeEn: 'National Museum · Rock Art of the Sahara',
    fresh: '已化石',
    hudDark: true,
    transitionIn: 'fade',
    cues: [
      { t: 2.55, sfx: 'bell' }, { t: 3.0, sfx: 'ooh', gain: 0.35 }, { t: 4.3, sfx: 'pop', gain: 0.5 }, { t: 4.9, sfx: 'sparkle' },
      { t: 5.6, sfx: 'pop' }, { t: 6.2, sfx: 'swish' }, { t: 9.0, sfx: 'ding' }, { t: 10.85, sfx: 'pop', gain: 0.4 },
      { t: 12.0, sfx: 'chime' }, { t: 12.6, sfx: 'bell', gain: 0.7 },
    ],
    init() {
      wall = buildWall();
      floor = buildFloor();
      const wx = wall.getContext('2d');
      wx.save();
      wx.translate(1300, 0); // wall canvas x=0 ↔ museum world x=-1300
      drawGallery(wx);
      wx.restore();
      exhibitCanvas = C.make(CROP.w, CROP.h);
      exCtx = exhibitCanvas.getContext('2d');
      paintLayer = C.make(CROP.w, CROP.h);
      plCtx = paintLayer.getContext('2d');
      vignetteC = null;
    },
    render(ctx, t) {
      const ra = RA();
      const s = S(t);
      const tAbs = this.start + t;
      // ---------------- room
      ctx.fillStyle = '#e9e4db';
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      s.apply(ctx);
      ctx.drawImage(wall, -1300, 0);
      ctx.drawImage(floor, -1300, FLOOR_Y);
      // spotlights (cones + pools)
      for (const lx of [-900, -410, 120, 495, 1370, 2250]) {
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';
        const g = ctx.createRadialGradient(lx, 420, 20, lx, 420, 420);
        g.addColorStop(0, 'rgba(255,236,200,0.9)');
        g.addColorStop(1, 'rgba(255,236,200,0)');
        ctx.fillStyle = g;
        ctx.fillRect(lx - 450, 52, 900, FLOOR_Y - 52);
        ctx.restore();
        ctx.fillStyle = '#2d2a27';
        ctx.fillRect(lx - 14, 50, 28, 14);
        ctx.save();
        ctx.translate(lx, 66);
        ctx.rotate(0.15);
        ctx.fillStyle = '#3a3633';
        PEL.roundRect(ctx, -16, 0, 32, 46, 8);
        ctx.fill();
        ctx.restore();
      }
      // ---------------- the exhibit: rock slab with living paint
      if (ra && ra.rock) {
        const pz = pelPose(t);
        const bo = { x: PEL.ANCHOR.x + s.cx, y: PEL.ANCHOR.y, s: 1, bike: 'ebike', helmet: 'delivery', crank: 0, ...pz };
        const btW = PEL.pelican.toScreen(bo, PEL.pelican.parts(bo).info.beakTip);
        const beakRock = [CROP.x + (btW[0] + 14 - EX.x) / EX.k, CROP.y + (btW[1] + 18 - EX.y) / EX.k];
        renderExhibit(ra, t, beakRock);
        placeSlab(ctx, EX.x, EX.y, EX.k);
        // a little paint-dust as the fossil crosses into the painting
        const sp = M.pulse(t, 5.55, 0.25);
        if (sp > 0) {
          for (let i = 0; i < 14; i++) {
            const a = PEL.hash(i, 7) * M.TAU, r = 10 + 46 * PEL.hash(i, 8) * (0.4 + 0.6 * M.inv(5.3, 5.8, t));
            ctx.fillStyle = `rgba(255,214,150,${0.75 * sp})`;
            ctx.beginPath();
            ctx.arc(btW[0] + 14 + Math.cos(a) * r, btW[1] + 18 + Math.sin(a) * r, 2.4, 0, M.TAU);
            ctx.fill();
          }
        }
      }
      // museum label (title flips 《订单》 → 《已送达》)
      const flip = M.inv(10.9, 11.3, t);
      ctx.fillStyle = '#fbf9f5';
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.12)';
      ctx.shadowBlur = 10;
      ctx.fillRect(1742, 300, 160, 196);
      ctx.restore();
      const title = flip < 0.5 ? '《订单》' : '《已送达》';
      ctx.save();
      ctx.translate(1822, 336);
      ctx.scale(1, Math.abs(Math.cos(flip * Math.PI)));
      T.draw(ctx, title, 0, 10, { size: 26, font: 'serif', weight: 900, color: '#2b2620', align: 'center' });
      ctx.restore();
      ctx.fillStyle = '#b8432f';
      ctx.fillRect(1758, 362, 30, 3);
      T.draw(ctx, '岩画', 1758, 392, { size: 15, font: 'serif', color: '#6d655b' });
      T.draw(ctx, '约公元前 4000 年', 1758, 414, { size: 15, font: 'serif', color: '#6d655b' });
      T.draw(ctx, '撒哈拉 · 阿杰尔高原', 1758, 436, { size: 15, font: 'serif', color: '#6d655b' });
      T.draw(ctx, flip < 0.5 ? '画中人物似乎' : '画中人物似乎', 1758, 464, { size: 15, font: 'serif', weight: 700, color: '#2b2620' });
      T.draw(ctx, flip < 0.5 ? '在等待着什么。' : '比较满意。', 1758, 484, { size: 15, font: 'serif', weight: 700, color: '#2b2620' });
      // stanchions + rope in front of the exhibit
      for (const px of [960, 1700]) {
        ctx.fillStyle = '#b08a3c';
        ctx.fillRect(px - 5, FLOOR_Y - 150, 10, 150);
        C.fill(ctx, G.ellipse(px, FLOOR_Y - 154, 11, 11, 0, 12), '#c9a24c');
        C.fill(ctx, G.ellipse(px, FLOOR_Y + 2, 30, 8, 0, 16), '#8f6e2c');
      }
      C.stroke(ctx, G.quad([960, FLOOR_Y - 140], [1330, FLOOR_Y - 60], [1700, FLOOR_Y - 140], 24), '#8e1f24', 12);
      // visitors + guard
      const shh = M.smooth(2.9, 3.1, t) * (1 - M.smooth(4.0, 4.3, t));
      const flash = M.pulse(t, 10.9, 0.12);
      person(ctx, 330, FLOOR_Y + 44, { coat: '#3d5a80', hair: '#2b2420', face: t > 2.7 ? 1 : -1, h: 1.6, bubble: '嘘——', bubbleA: shh });
      person(ctx, 2080, FLOOR_Y + 48, { coat: '#c8553d', hair: '#6b3e26', skin: '#d9a77c', face: t > 2.8 ? -1 : 1, h: 1.55, phone: t > 9.8 && t < 11.6, flash });
      person(ctx, -640, FLOOR_Y + 40, { coat: '#e0b44c', hair: '#1d1b19', face: -1, h: 1.5 });
      ctx.restore();

      // ---------------- the pelican (modern form)
      const stopped = t > STOP && t < GO;
      const crank = t <= STOP ? PEL.crankAt(tAbs) : t < GO ? PEL.crankAt(this.start + STOP) : PEL.crankAt(tAbs - (GO - STOP));
      const z = s.z;
      const px = (PEL.ANCHOR.x - ZC[0]) * z + ZC[0], py = (PEL.ANCHOR.y - ZC[1]) * z + ZC[1];
      const handed = t > 5.15;
      const salute = M.smooth(10.1, 10.4, t) * (1 - M.smooth(11.3, 11.6, t));
      const opts = {
        x: px, y: py, s: z, crank,
        bike: 'ebike', box: true, helmet: 'delivery',
        fish: handed ? null : 'stink',
        pouch: handed ? 0.15 : 0.55,
        footDown: stopped ? M.smooth(STOP, STOP + 0.3, t) * (1 - M.smooth(GO - 0.3, GO, t)) : 0,
        bell: t > 2.55 && t < 3.1 ? 1 - M.inv(2.55, 3.1, t) : t > 12.6 && t < 13.1 ? 1 - M.inv(12.6, 13.1, t) : 0,
        ...pelPose(t),
        eye: t > 4.3 && t < 4.9 ? 'wide' : t > 9.2 && t < 10.0 ? 'half' : t > 12.1 && t < 12.9 ? 'happy' : 'open',
        look: t > 3.8 && t < 9.0 ? [0.8, -0.4] : [0, 0],
        wing: salute,
        wingWave: 0,
        lean: stopped ? -0.04 : 0,
      };
      // soft contact shadow
      const sg = ctx.createRadialGradient(px, py + 4, 10, px, py + 4, 260 * z);
      sg.addColorStop(0, 'rgba(60,40,20,0.28)');
      sg.addColorStop(1, 'rgba(60,40,20,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(px, py + 4, 260 * z, 30 * z, 0, 0, M.TAU);
      ctx.fill();
      PEL.pelican.draw(ctx, opts, PEL_STYLE);
      // fossil leaving the pouch
      if (t > 5.15 && t < 5.5) {
        const info = PEL.pelican.parts({ ...opts }).info;
        const bt = PEL.pelican.toScreen(opts, info.beakTip);
        fossil(ctx, bt[0] + 10, bt[1] + 20, 0.75 * z, 0.2);
      }
      // speech bubbles
      const hb = PEL.pelican.toScreen(opts, [60, -440]);
      bubble(ctx, hb[0], hb[1], '您好，您的外卖到了！', M.smooth(3.1, 3.35, t) * (1 - M.smooth(4.3, 4.5, t)), true, 34);
      bubble(ctx, hb[0], hb[1], '谢谢！下次一定准时！', M.smooth(10.15, 10.4, t) * (1 - M.smooth(11.5, 11.7, t)), true, 34);

      // ---------------- UI overlays
      // review caption
      const cap = M.smooth(9.0, 9.3, t) * (1 - M.smooth(10.6, 10.9, t));
      if (cap > 0) {
        ctx.save();
        ctx.globalAlpha = cap;
        const cw = 760, cx0 = (W - cw) / 2, cy0 = H - 210;
        ctx.fillStyle = 'rgba(28,24,20,0.82)';
        PEL.roundRect(ctx, cx0, cy0, cw, 130, 26);
        ctx.fill();
        T.draw(ctx, '顾客评价', cx0 + 40, cy0 + 52, { size: 26, font: 'sans', weight: 700, color: '#c9c0b4' });
        for (let i = 0; i < 5; i++) {
          const k = E.outBack(M.inv(9.1 + i * 0.08, 9.35 + i * 0.08, t));
          C.fill(ctx, G.transform(star(0, 0, 17), cx0 + 180 + i * 42, cy0 + 42, k), i < 4 ? '#FFC300' : '#5a524a');
        }
        T.draw(ctx, '“鱼有点不新鲜。”', cx0 + 40, cy0 + 104, { size: 36, font: 'sans', weight: 700, color: '#fffaf0' });
        T.draw(ctx, '—— 岩画里的人', cx0 + cw - 40, cy0 + 104, { size: 24, font: 'sans', color: '#c9c0b4', align: 'right' });
        ctx.restore();
      }
      // delivered badge
      const db = E.outBack(M.inv(12.0, 12.4, t)) * (1 - E.inCubic(M.inv(13.6, 14.0, t)));
      if (db > 0.01) {
        const bw = 640, bx0 = (W - bw) / 2, by0 = M.lerp(-160, 54, db);
        ctx.save();
        ctx.shadowColor = 'rgba(40,30,20,0.3)';
        ctx.shadowBlur = 36;
        ctx.shadowOffsetY = 12;
        ctx.fillStyle = '#fffdf8';
        PEL.roundRect(ctx, bx0, by0, bw, 150, 28);
        ctx.fill();
        ctx.restore();
        C.fill(ctx, G.circle(bx0 + 76, by0 + 75, 42, 28), '#2fb36a');
        C.stroke(ctx, [[bx0 + 56, by0 + 76], [bx0 + 71, by0 + 92], [bx0 + 98, by0 + 60]], '#fff', 9);
        T.draw(ctx, '订单已送达', bx0 + 140, by0 + 62, { size: 38, font: 'sans', weight: 700, color: '#1d1a16' });
        T.draw(ctx, '配送用时：6025 年 11 个月 3 天', bx0 + 140, by0 + 102, { size: 24, font: 'sans', color: '#6b625a' });
        T.draw(ctx, '鱼的状态：已化石', bx0 + 140, by0 + 132, { size: 24, font: 'sans', color: '#6b625a' });
      }
      // gentle gallery vignette
      C.vignette(ctx, 0.18, '60,40,20', 0.55);
    },
  });
})();
