// ============================================================================
// The pelican-on-a-bicycle rig. One skeleton, many art styles.
// PEL.pelican.parts(o) → ordered list of parts {role, pts, fill|line, w}
// PEL.pelican.draw(ctx, o, style) → renders with a style (palette/outline/wobble)
// Local coordinates: ground y=0 (wheels touch it), facing right, up is −y.
// ============================================================================
(function () {
  const { G, M } = PEL;
  const P = (PEL.pelican = {});

  // ---------------------------------------------------------------- bikes ---
  // each returns frame geometry + where the pelican attaches
  function bikeGeom(type) {
    if (type === 'penny') {
      return {
        type, rearHub: [-158, -40], frontHub: [92, -150], Rr: 40, Rf: 150,
        bb: [92, -150], crankLen: 30, saddle: [42, -306], grip: [128, -318], bell: [104, -330], legScale: 1.13,
      };
    }
    // safety layout (also used for stone / solid / ebike / sun variants)
    return {
      type, rearHub: [-122, -78], frontHub: [122, -78], Rr: 78, Rf: 78,
      bb: [-8, -72], crankLen: 32, saddle: [-50, -210], grip: [114, -224], bell: [100, -233],
    };
  }

  function wheelParts(parts, hub, R, ang, type, spokes, front) {
    const [cx, cy] = hub;
    if (type === 'stone' || type === 'solid') {
      parts.push({ role: 'disc', pts: G.circle(cx, cy, R, 44), fill: true });
      if (type === 'solid') {
        // three planks + clamps, rotating
        for (const k of [-1, 1]) {
          const a = ang, c = Math.cos(a), s = Math.sin(a), off = k * R * 0.34;
          const half = Math.sqrt(R * R - off * off) * 0.98;
          parts.push({ role: 'discLine', pts: [[cx - s * off - c * half, cy + c * off - s * half], [cx - s * off + c * half, cy + c * off + s * half]], line: true, w: 3 });
        }
        const a2 = ang + Math.PI / 2;
        parts.push({ role: 'discLine', pts: [[cx + Math.cos(a2) * R * 0.7, cy + Math.sin(a2) * R * 0.7], [cx - Math.cos(a2) * R * 0.7, cy - Math.sin(a2) * R * 0.7]], line: true, w: 7 });
      } else {
        // stone: chiselled marks rotate with the wheel
        for (let i = 0; i < 5; i++) {
          const a = ang + i * 1.3, r1 = R * (0.35 + 0.1 * (i % 2)), r2 = r1 + R * 0.25;
          parts.push({ role: 'discLine', pts: [[cx + Math.cos(a) * r1, cy + Math.sin(a) * r1], [cx + Math.cos(a + 0.15) * r2, cy + Math.sin(a + 0.15) * r2]], line: true, w: 3 });
        }
      }
      parts.push({ role: 'hub', pts: G.circle(cx, cy, R * 0.14, 16), fill: true });
      return;
    }
    const tireW = type === 'ebike' ? 15 : type === 'penny' && !front ? 7 : 9;
    parts.push({ role: 'tire', pts: G.circle(cx, cy, R - tireW / 2, 56), line: true, w: tireW, closed: true });
    parts.push({ role: 'rim', pts: G.circle(cx, cy, R - tireW - 1.5, 56), line: true, w: 2.5, closed: true });
    const n = spokes || (R > 100 ? 28 : 16);
    for (let i = 0; i < n; i++) {
      const a = ang + (i / n) * M.TAU;
      parts.push({ role: 'spoke', pts: [[cx + Math.cos(a) * 5, cy + Math.sin(a) * 5], [cx + Math.cos(a) * (R - tireW - 2), cy + Math.sin(a) * (R - tireW - 2)]], line: true, w: 1.4 });
    }
    parts.push({ role: 'hub', pts: G.circle(cx, cy, 7, 14), fill: true });
  }

  function bikeParts(o, bg, crank, wheel, layer) {
    const parts = [];
    const t = bg.type;
    if (layer === 'back') {
      // far crank + pedal
      const fa = crank + Math.PI;
      const fp = [bg.bb[0] + Math.cos(fa) * bg.crankLen, bg.bb[1] + Math.sin(fa) * bg.crankLen];
      parts.push({ role: 'crankFar', pts: [bg.bb, fp], line: true, w: 6 });
      parts.push({ role: 'pedalFar', pts: rectPts(fp[0], fp[1], 22, 6), fill: true });
      return parts;
    }
    if (layer === 'wheels') {
      wheelParts(parts, bg.rearHub, bg.Rr, wheel * (bg.Rf / bg.Rr), t, o.spokes, false);
      wheelParts(parts, bg.frontHub, bg.Rf, wheel, t, o.spokes, true);
      return parts;
    }
    if (layer === 'frame') {
      const fw = t === 'ebike' ? 13 : t === 'stone' ? 10 : 9;
      const role = t === 'stone' || t === 'solid' ? 'wood' : 'frame';
      if (t === 'penny') {
        // curved backbone from head down to the little rear wheel
        const head = [86, -300];
        const spine = G.cubic([96, -320], [40, -330], [-110, -200], bg.rearHub, 18);
        parts.push({ role, pts: spine, line: true, w: 10 });
        parts.push({ role, pts: [[96, -322], bg.frontHub], line: true, w: 9 }); // fork
        parts.push({ role: 'bar', pts: [[96, -322], [100, -332], [128, -320]], line: true, w: 6 });
        parts.push({ role: 'saddle', pts: saddlePts(bg.saddle[0], bg.saddle[1] + 4), fill: true });
        parts.push({ role: 'saddle', pts: [[bg.saddle[0] - 6, bg.saddle[1] + 6], [bg.saddle[0] - 14, bg.saddle[1] + 22]], line: true, w: 5 });
        void head;
      } else {
        const R = bg.rearHub, F = bg.frontHub, B = bg.bb;
        const seatTop = [-44, -194], headTop = [96, -204], headBot = [104, -168], ttRear = [-40, -180];
        if (o.box && t !== 'stone' && t !== 'solid') {
          // rear rack
          parts.push({ role: 'rack', pts: [[-150, -170], [-60, -170]], line: true, w: 5 });
          parts.push({ role: 'rack', pts: [[-140, -170], R], line: true, w: 4 });
          parts.push({ role: 'rack', pts: [[-70, -170], [-44, -150]], line: true, w: 4 });
        }
        parts.push({ role, pts: [R, B], line: true, w: fw - 2 }); // chain stay
        parts.push({ role, pts: [R, ttRear], line: true, w: fw - 2 }); // seat stay
        parts.push({ role, pts: [B, [-46, -200]], line: true, w: fw }); // seat tube
        parts.push({ role, pts: [ttRear, headTop], line: true, w: fw }); // top tube
        parts.push({ role, pts: [B, headBot], line: true, w: fw + (t === 'ebike' ? 6 : 1) }); // down tube
        parts.push({ role, pts: [headTop, headBot], line: true, w: fw + 3 }); // head tube
        parts.push({ role, pts: [headBot, F], line: true, w: fw - 1 }); // fork
        if (t === 'ebike') {
          parts.push({ role: 'battery', pts: G.tube([[6, -88], [86, -150]], 22), fill: true });
          parts.push({ role: 'light', pts: G.circle(112, -196, 9, 14), fill: true });
        }
        // handlebar stem + bar
        parts.push({ role: 'bar', pts: [headTop, [90, -228], [104, -232], [118, -224]], line: true, w: 6 });
        parts.push({ role: 'saddle', pts: [[-46, -200], seatTop, [-48, -206]], line: true, w: 6 });
        parts.push({ role: 'saddle', pts: saddlePts(bg.saddle[0], bg.saddle[1]), fill: true });
        // chainring + chain
        if (t !== 'stone' && t !== 'solid') {
          parts.push({ role: 'chainring', pts: G.circle(B[0], B[1], 17, 20), line: true, w: 3, closed: true });
          parts.push({ role: 'chain', pts: [[B[0], B[1] - 17], [R[0], R[1] - 8]], line: true, w: 2 });
          parts.push({ role: 'chain', pts: [[B[0], B[1] + 17], [R[0], R[1] + 8]], line: true, w: 2 });
        }
      }
      return parts;
    }
    if (layer === 'front') {
      const p = [bg.bb[0] + Math.cos(crank) * bg.crankLen, bg.bb[1] + Math.sin(crank) * bg.crankLen];
      parts.push({ role: 'crank', pts: [bg.bb, p], line: true, w: 7 });
      parts.push({ role: 'pedal', pts: rectPts(p[0], p[1], 24, 7), fill: true });
      parts.push({ role: 'hub', pts: G.circle(bg.bb[0], bg.bb[1], 5, 10), fill: true });
      // bell
      const b = bg.bell, wig = Math.sin((o.bell || 0) * 40) * (o.bell || 0) * 0.5;
      const bell = G.transform(G.ellipse(0, 0, 8, 7, 0, 14, Math.PI, M.TAU).concat([[8, 1], [-8, 1]]), b[0], b[1], 1, wig);
      parts.push({ role: 'bell', pts: bell, fill: true });
      return parts;
    }
    return parts;
  }
  function rectPts(cx, cy, w, h) {
    return [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
  }
  function saddlePts(x, y) {
    return G.spline([[x - 30, y - 2], [x - 10, y - 8], [x + 20, y - 5], [x + 28, y], [x + 8, y + 6], [x - 24, y + 6]], 5, true);
  }

  // -------------------------------------------------------------- legs ------
  function ik(h, a, L1, L2) {
    let dx = a[0] - h[0], dy = a[1] - h[1];
    let d = Math.hypot(dx, dy);
    d = M.clamp(d, Math.abs(L1 - L2) + 1, L1 + L2 - 0.5);
    const ang = Math.atan2(dy, dx);
    const b = Math.acos(M.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const k1 = [h[0] + Math.cos(ang - b) * L1, h[1] + Math.sin(ang - b) * L1];
    const k2 = [h[0] + Math.cos(ang + b) * L1, h[1] + Math.sin(ang + b) * L1];
    return k1[0] > k2[0] ? k1 : k2; // knee forward
  }
  function legParts(hip, foot, far, scale = 1) {
    const L1 = 86 * scale, L2 = 96 * scale;
    const knee = ik(hip, foot, L1, L2);
    const sfx = far ? 'Far' : '';
    const ankle = foot;
    const parts = [];
    // orange leg: upper (tibia) + lower (tarsus)
    const mid = M.mix2(hip, knee, 0.35);
    parts.push({ role: 'leg' + sfx, pts: G.tube([mid, knee], (u) => 15 - u * 3), fill: true });
    parts.push({ role: 'leg' + sfx, pts: G.tube([knee, ankle], (u) => 12 - u * 3), fill: true });
    parts.push({ role: 'leg' + sfx, pts: G.circle(knee[0], knee[1], 7.5, 12), fill: true });
    // feathered "trousers" that blend into the belly
    const tip = M.mix2(hip, knee, 0.48);
    const ang = Math.atan2(knee[1] - hip[1], knee[0] - hip[0]);
    const nx = -Math.sin(ang), ny = Math.cos(ang);
    const thigh = G.spline([
      [hip[0] - nx * 22 - Math.cos(ang) * 14, hip[1] - ny * 22 - Math.sin(ang) * 14],
      [M.mix2(hip, tip, 0.5)[0] - nx * 19, M.mix2(hip, tip, 0.5)[1] - ny * 19],
      [tip[0] - nx * 9, tip[1] - ny * 9],
      [tip[0] + Math.cos(ang) * 6, tip[1] + Math.sin(ang) * 6],
      [tip[0] + nx * 9, tip[1] + ny * 9],
      [M.mix2(hip, tip, 0.5)[0] + nx * 19, M.mix2(hip, tip, 0.5)[1] + ny * 19],
      [hip[0] + nx * 22 - Math.cos(ang) * 14, hip[1] + ny * 22 - Math.sin(ang) * 14],
    ], 5, true);
    parts.push({ role: 'thigh' + sfx, pts: thigh, fill: true });
    // webbed foot resting on the pedal, toes forward
    const fx = ankle[0], fy = ankle[1];
    const web = [[fx - 6, fy - 3], [fx + 30, fy - 2], [fx + 34, fy + 3], [fx + 22, fy + 6], [fx + 10, fy + 4], [fx - 8, fy + 4]];
    parts.push({ role: 'foot' + sfx, pts: web, fill: true });
    return { parts, knee };
  }

  // ------------------------------------------------------------ pelican -----
  // all pelican coordinates are defined relative to the saddle-top point S
  function pelicanParts(o, bg, crank) {
    const S = bg.saddle;
    const lean = o.lean || 0;
    // body pivot = hip, lean rotates whole upper body around it
    const hipN = [S[0] + 24, S[1] - 12];
    const tr = (pts) => G.transform(pts.map(([x, y]) => [x + S[0], y + S[1]]), 0, 0, 1, 0).map((p) => p);
    const rotU = (pts) => (lean ? G.rotAround(pts, hipN[0], hipN[1], lean) : pts);
    const U = (pts) => rotU(tr(pts));
    const out = { back: [], mid: [], front: [], head: [] };

    // far leg → far pedal
    const fa = crank + Math.PI;
    const farFoot = [bg.bb[0] + Math.cos(fa) * bg.crankLen - 2, bg.bb[1] + Math.sin(fa) * bg.crankLen - 7];
    const farHip = [S[0] + 32, S[1] - 16];
    out.back.push(...legParts(farHip, farFoot, true, bg.legScale || 1).parts);

    // neck (S-curve) up to the head
    const stretch = o.neck || 0; // 0..1 neck extension
    const neckTop = [114, -172 - stretch * 60];
    const neckLine = G.cubic([84, -84], [128, -110 - stretch * 10], [80, -140 - stretch * 40], neckTop, 20);
    out.mid.push({ role: 'neck', pts: U(G.tube(neckLine, (u) => 52 - 20 * u)), fill: true });

    // tail + body
    out.mid.push({ role: 'tail', pts: U(G.spline([[-56, -78], [-92, -86], [-114, -88], [-106, -66], [-84, -52], [-58, -40]], 5, true)), fill: true });
    const body = U(G.ellipse(22, -56, 96, 60, -0.14, 48));
    out.mid.push({ role: 'body', pts: body, fill: true });
    // belly shade (soft lower half), clipped visually by drawing inside body
    out.mid.push({ role: 'bodyShade', pts: U(G.ellipse(30, -34, 78, 30, -0.1, 36, 0.05, Math.PI - 0.15)), fill: true, noOutline: true });

    // near leg
    const nearFoot = o.footDown
      ? M.mix2([bg.bb[0] + Math.cos(crank) * bg.crankLen - 2, bg.bb[1] + Math.sin(crank) * bg.crankLen - 7], [30, -4], o.footDown)
      : [bg.bb[0] + Math.cos(crank) * bg.crankLen - 2, bg.bb[1] + Math.sin(crank) * bg.crankLen - 7];
    const legN = legParts(hipN, nearFoot, false, bg.legScale || 1);
    out.front.push(...legN.parts);

    // ONE wing, half-opened. A bird has no hand: the wing's leading edge
    // (humerus → forearm → wrist) reaches from the shoulder to the handlebar,
    // the broad covert area still lies along the flank, and the black primaries
    // fan out from the wrist and curl over the grip. Never draw a separate arm.
    const sh = U([[84, -86]])[0];
    const raise = o.wing || 0;
    const wave = Math.sin(o.wingWave || 0) * 0.35;
    const up = [sh[0] + Math.cos(-1.25 + wave) * 120, sh[1] + Math.sin(-1.25 + wave) * 120];
    const handTarget = o.hand || M.mix2(bg.grip, up, raise);
    const wdx = handTarget[0] - sh[0], wdy = handTarget[1] - sh[1];
    const wL = Math.hypot(wdx, wdy) || 1;
    const d = [wdx / wL, wdy / wL];
    const n = [-d[1], d[0]]; // trailing side (rotates continuously with the wing)
    const along = (p, a, b) => [p[0] + d[0] * a + n[0] * b, p[1] + d[1] * a + n[1] * b];
    const W1 = along(handTarget, -4, -11); // wrist, leading side (rests on the grip)
    const W2 = along(handTarget, -8, 13); // wrist, trailing side
    const E1 = along(M.mix2(sh, W1, 0.46), 0, -13); // gentle bulge of the leading edge
    const T1 = along(M.mix2(sh, W1, 0.6), 0, 30); // forearm underside
    const T0 = along(M.mix2(sh, W1, 0.22), 0, 44);
    const down = M.smooth(-0.1, 0.6, n[1]); // 1 when the wing hangs forward-down to the bar
    const cov = (pts) => U(pts);
    const wingOutline = [
      cov([[92, -100]])[0], E1, W1, W2, T1, T0,
      cov([[64, -50]])[0], cov([[40, -38]])[0], cov([[-14, -30]])[0], cov([[-66, -40]])[0],
      cov([[-104, -52]])[0], cov([[-70, -70]])[0], cov([[-30, -88]])[0], cov([[30, -101]])[0],
    ];
    out.front.push({ role: 'wing', pts: G.spline(wingOutline, 6, true), fill: true });
    // black secondaries/tertials showing at the rear of the flank (scalloped, pointed tip)
    {
      const path = G.spline([cov([[34, -37]])[0], cov([[-14, -31]])[0], cov([[-66, -41]])[0], cov([[-104, -52]])[0]], 8);
      const m = path.length, top = [], bot = [];
      for (let i = 0; i < m; i++) {
        const u = i / (m - 1);
        const a = path[Math.max(0, i - 1)], b = path[Math.min(m - 1, i + 1)];
        let tx = b[0] - a[0], ty = b[1] - a[1];
        const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
        const nx = -ty, ny = tx; // inward (path runs front→rear, so this points up into the wing)
        const th = 13 * M.smooth(0, 0.55, u) * (1 - M.smooth(0.82, 1, u)) + 1.2 * (1 - u);
        const sc = 4.5 * Math.abs(Math.sin(Math.PI * u * 5)) * M.smooth(0.1, 0.4, u) * (1 - M.smooth(0.85, 1, u));
        top.push([path[i][0] + nx * th, path[i][1] + ny * th]);
        bot.push([path[i][0] - nx * sc, path[i][1] - ny * sc]);
      }
      out.front.push({ role: 'wingtip', pts: top.concat(bot.reverse()), fill: true });
    }
    // covert rows on the flank
    for (let i = 0; i < 3; i++) {
      const y0 = -74 + i * 12;
      out.front.push({ role: 'featherLine', pts: U(G.quad([34 - i * 8, y0 - 12], [-14 - i * 6, y0 - 2], [-52 - i * 8, y0 + 8], 6)), line: true, w: 2 });
    }
    // primaries: four long black feathers fanning from the wrist, the front ones
    // curling down over the handlebar (trailing → leading, leading drawn on top)
    const ang = Math.atan2(d[1], d[0]);
    // closed fan: long, nearly parallel, overlapping blades that rest on the bar
    // and droop a little past it (no curling round the bar = no "fingers")
    const PRIM = [[0.5, 40, 0.92], [0.32, 48, 0.68], [0.14, 54, 0.44], [-0.04, 56, 0.2]];
    PRIM.forEach(([a0, len, base]) => {
      const b0 = M.mix2(W1, W2, base);
      const droop = 0.22 * down + 0.06;
      const line = [];
      for (let k = 0; k <= 8; k++) {
        const u = k / 8, a = ang + a0 + droop * u * u;
        const r = len * u;
        line.push([b0[0] - d[0] * 10 + Math.cos(a) * r, b0[1] - d[1] * 10 + Math.sin(a) * r]);
      }
      out.front.push({ role: 'wingtip', pts: G.tube(line, (u) => 15 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.82)), 0.55) + 0.8), fill: true });
    });

    // head group in head-local coords, origin at head centre
    const HC = U([[neckTop[0] + 10, neckTop[1] - 14]])[0];
    const tilt = (o.headTilt || 0) + lean * 0.5;
    const H = (pts) => G.transform(pts, HC[0], HC[1], 1, tilt);
    const sag = 26 + 44 * (o.pouch == null ? (o.fish ? 0.6 : 0.15) : o.pouch);
    const open = (o.beakOpen || 0) * 0.42;
    const upperRot = (pts) => G.rotAround(pts, 20, 2, -open);

    // fish (drawn before pouch so the pouch skin sits over its body)
    if (o.fish) {
      const fy = 30 + sag * 0.55;
      const fishBody = G.spline([[54, fy], [92, fy - 13], [138, fy - 6], [152, fy], [138, fy + 8], [92, fy + 12]], 6, true);
      const tail = [[150, fy], [176, fy - 16], [170, fy], [178, fy + 15]];
      out.head.push({ role: 'fish', pts: H(tail), fill: true });
      out.head.push({ role: 'fish', pts: H(fishBody), fill: true });
      out.fishBody = H(fishBody);
      out.fishTail = H(tail);
    }
    // pouch: lower jaw + sagging skin
    const pouch = G.spline([[6, 22], [26, 12], [90, 30], [156, 48], [150, 56], [118, 30 + sag * 0.85], [64, 30 + sag], [18, 34 + sag * 0.5]], 6, true);
    out.head.push({ role: 'pouch', pts: H(pouch), fill: true, alpha: o.fish ? 0.8 : 1 });
    out.head.push({ role: 'pouchLine', pts: H(G.quad([30, 22 + sag * 0.3], [90, 30 + sag * 0.7], [140, 52], 8)), line: true, w: 2 });
    // crest + head
    out.head.push({ role: 'crest', pts: H(G.spline([[-18, -20], [-36, -30], [-30, -18], [-46, -16], [-26, -6], [-12, -8]], 4, true)), fill: true });
    out.head.push({ role: 'head', pts: H(G.ellipse(0, 0, 34, 28, -0.12, 36)), fill: true });
    // helmets that sit on the crown go before the beak
    if (o.helmet === 'delivery') {
      const dome = G.ellipse(-2, -4, 38, 32, -0.12, 30, Math.PI + 0.1, M.TAU + 0.15);
      out.head.push({ role: 'helmet', pts: H(dome), fill: true });
      out.head.push({ role: 'helmetStripe', pts: H(G.ellipse(-2, -4, 38, 32, -0.12, 20, Math.PI * 1.35, Math.PI * 1.65).concat(G.ellipse(-2, -4, 26, 22, -0.12, 20, Math.PI * 1.65, Math.PI * 1.35))), fill: true });
      out.head.push({ role: 'helmetVisor', pts: H([[24, -14], [44, -12], [40, -6], [22, -8]]), fill: true });
    }
    // upper mandible (hinged)
    const beak = upperRot(G.spline([[18, -16], [70, -8], [130, 16], [168, 36], [178, 44], [170, 54], [158, 48], [110, 30], [56, 16], [22, 10]], 5, true));
    out.head.push({ role: 'beak', pts: H(beak), fill: true });
    out.head.push({ role: 'beakLine', pts: H(upperRot(G.quad([26, -8], [100, 6], [164, 38], 10))), line: true, w: 2 });
    out.head.push({ role: 'beakTip', pts: H(upperRot(G.spline([[164, 36], [178, 44], [170, 54], [160, 46]], 4, true))), fill: true });
    // eye
    const eye = o.eye || 'open';
    const E = [12, -6];
    const lk = o.look || [0, 0];
    const blink = o.blink || 0;
    if (eye === 'closed' || eye === 'happy' || blink > 0.9) {
      const arc = eye === 'happy' ? G.ellipse(E[0], E[1] + 3, 8, 6, 0, 10, Math.PI, M.TAU) : G.ellipse(E[0], E[1], 8, 4, 0, 10, 0, Math.PI);
      out.head.push({ role: 'eyeLine', pts: H(arc), line: true, w: 3 });
    } else {
      const r = eye === 'wide' ? 11 : 8.5;
      out.head.push({ role: 'eyeWhite', pts: H(G.circle(E[0], E[1], r, 18)), fill: true });
      let pdx = lk[0] * 3, pdy = lk[1] * 3;
      if (eye === 'roll') { pdx = -2; pdy = -5.5; }
      const pr = eye === 'wide' ? 3.6 : 5;
      out.head.push({ role: 'pupil', pts: H(G.circle(E[0] + 1.5 + pdx, E[1] + pdy, pr, 14)), fill: true });
      out.head.push({ role: 'glint', pts: H(G.circle(E[0] + 3 + pdx, E[1] - 2 + pdy, 1.6, 8)), fill: true, noOutline: true });
      // eyelids
      let lid = 0;
      if (eye === 'half') lid = 0.55;
      if (eye === 'roll') lid = 0.25;
      lid = Math.max(lid, blink);
      if (lid > 0) {
        const lidPts = G.ellipse(E[0], E[1], r + 2, r + 2, 0, 14, Math.PI, M.TAU).concat([[E[0] + r + 2, E[1] - (r + 2) + (r + 2) * 2 * lid], [E[0] - r - 2, E[1] - (r + 2) + (r + 2) * 2 * lid]]);
        out.head.push({ role: 'lid', pts: H(lidPts), fill: true });
      }
      if (eye === 'angry') out.head.push({ role: 'eyeLine', pts: H([[E[0] - 11, E[1] - 14], [E[0] + 11, E[1] - 8]]), line: true, w: 3.5 });
    }
    if (o.helmet === 'wreath') {
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * 1.05 + (i / 8) * Math.PI * 0.95;
        const cx = Math.cos(a) * 34, cy = Math.sin(a) * 28 - 2;
        out.head.push({ role: 'leaf', pts: H(G.ellipse(cx, cy, 10, 4.5, a + 1.2, 10)), fill: true });
      }
    }
    if (o.helmet === 'space') {
      out.head.push({ role: 'glass', pts: H(G.circle(40, 6, 92, 40)), fill: true, alpha: 0.18 });
      out.head.push({ role: 'glassRim', pts: H(G.circle(40, 6, 92, 48)), line: true, w: 4, closed: true });
      out.head.push({ role: 'glint', pts: H(G.ellipse(0, -52, 26, 10, -0.5, 14)), fill: true, alpha: 0.6, noOutline: true });
    }
    out.headCenter = HC;
    out.beakTip = H(upperRot([[172, 46]]))[0];
    out.pouchCenter = H([[90, 30 + sag * 0.6]])[0];
    out.eye = H([E])[0];
    out.hand = handTarget;
    return out;
  }

  // ------------------------------------------------------------- public -----
  P.parts = function (o = {}) {
    const bg = bikeGeom(o.bike || 'safety');
    const crank = o.crank != null ? o.crank : PEL.crankAt(o.tAbs || 0);
    const wheel = o.wheel != null ? o.wheel : crank * (bg.type === 'penny' ? 1 : 2.1);
    const pel = pelicanParts(o, bg, crank);
    let list = [];
    list = list.concat(pel.back);
    list = list.concat(bikeParts(o, bg, crank, wheel, 'back'));
    list = list.concat(bikeParts(o, bg, crank, wheel, 'wheels'));
    if (o.box) {
      list.push({ role: 'box', pts: [[-196, -268], [-92, -268], [-92, -172], [-196, -172]], fill: true });
      list.push({ role: 'boxLid', pts: [[-200, -274], [-88, -274], [-88, -256], [-200, -256]], fill: true });
      list.push({ role: 'boxLogo', pts: G.spline([[-170, -220], [-150, -232], [-126, -224], [-114, -220], [-126, -214], [-150, -208]], 4, true), fill: true });
      list.push({ role: 'boxLogo', pts: [[-116, -220], [-104, -230], [-106, -220], [-104, -210]], fill: true });
    }
    list = list.concat(bikeParts(o, bg, crank, wheel, 'frame'));
    list = list.concat(pel.mid);
    list = list.concat(pel.front);
    list = list.concat(bikeParts(o, bg, crank, wheel, 'front'));
    list = list.concat(pel.head);
    const info = { ...pel, bike: bg, crank, wheel };
    // Background-only pass for panning transitions: push every pelican
    // point far off-canvas so each scene's own renderer draws it nowhere.
    if (PEL.HIDE_PELICAN) {
      const OFF = 200000;
      const mv = (q) => (Array.isArray(q) && typeof q[0] === 'number' ? [q[0] + OFF, q[1]] : q);
      for (const pt of list) pt.pts = pt.pts.map(mv);
      for (const k of Object.keys(info)) {
        const v = info[k];
        if (Array.isArray(v) && typeof v[0] === 'number') info[k] = mv(v);
        else if (Array.isArray(v) && Array.isArray(v[0])) info[k] = v.map(mv);
      }
    }
    return { parts: list, info };
  };

  // default natural palette
  P.PALETTE = {
    body: '#f7f2e8', bodyShade: '#e4dccd', tail: '#ece5d7', wing: '#ece4d4', wingtip: '#2e2c2b', featherLine: '#cfc6b4',
    neck: '#f7f2e8', head: '#f7f2e8', crest: '#efe6d3',
    beak: '#f4b844', beakLine: '#cf8a2a', beakTip: '#e0752a', pouch: '#f7c96e', pouchLine: '#dd9f45',
    thigh: '#efe8da', thighFar: '#cfc7b8', leg: '#f08a3c', legFar: '#c9692b', foot: '#f08a3c', footFar: '#c9692b',
    eyeWhite: '#fffbe8', pupil: '#16130f', glint: '#ffffff', lid: '#f2ecdf', eyeLine: '#16130f',
    frame: '#c9413a', wood: '#8a5a33', tire: '#252322', rim: '#c8c8c8', spoke: '#a9a9a9', hub: '#555', disc: '#9b8b74', discLine: '#6d5f4c',
    crank: '#555', crankFar: '#333', pedal: '#333', pedalFar: '#222', chainring: '#777', chain: '#555', bar: '#666', saddle: '#4a3224', bell: '#e3c35a',
    fish: '#86aac4', helmet: '#f7c600', helmetStripe: '#222', helmetVisor: '#333', leaf: '#5d8a3a', glass: '#cfe8ff', glassRim: '#dfe6ee',
    rack: '#555', box: '#f7c600', boxLid: '#e2b400', boxLogo: '#222', battery: '#333', light: '#fff6c0',
  };

  // style: { palette:{}, outline:'#000'|null, outlineW:3, wobble:0, boil:0(seed), alpha:1,
  //          lineScale:1, only:[roles] | skip:[roles], fillOverride:'#000' (silhouette),
  //          partHook:(ctx,part,color)=>bool  (return true if you drew it yourself) }
  P.draw = function (ctx, o = {}, style = {}) {
    const { parts, info } = P.parts(o);
    const pal = { ...P.PALETTE, ...(style.palette || {}) };
    const x = o.x != null ? o.x : PEL.ANCHOR.x;
    const y = o.y != null ? o.y : PEL.ANCHOR.y;
    const s = o.s != null ? o.s : PEL.ANCHOR.s;
    ctx.save();
    ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale(o.flip ? -s : s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const ow = (style.outlineW != null ? style.outlineW : 3) / Math.max(0.3, s) * (style.outlineAbs ? 1 : s);
    for (const p of parts) {
      if (style.only && !style.only.includes(p.role)) continue;
      if (style.skip && style.skip.includes(p.role)) continue;
      let pts = p.pts;
      if (style.wobble) pts = G.wobble(G.resample(pts, 6), style.wobble, style.boil || 0, style.wobbleFreq || 0.05);
      const color = style.fillOverride || pal[p.role] || '#f0f';
      if (style.partHook && style.partHook(ctx, p, color, pts)) continue;
      ctx.globalAlpha = (p.alpha != null ? p.alpha : 1) * (style.alpha != null ? style.alpha : 1);
      if (p.fill) {
        PEL.C.path(ctx, pts, true);
        ctx.fillStyle = color;
        ctx.fill();
        if (style.outline && !p.noOutline) {
          ctx.strokeStyle = style.outline;
          ctx.lineWidth = ow;
          ctx.stroke();
        }
      } else if (p.line) {
        const w = p.w * (style.lineScale || 1);
        if (style.outline && style.outlineLines && !p.noOutline) {
          PEL.C.path(ctx, pts, !!p.closed);
          ctx.strokeStyle = style.outline;
          ctx.lineWidth = w + ow * 2;
          ctx.stroke();
        }
        PEL.C.path(ctx, pts, !!p.closed);
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    return info;
  };

  // transform a rig-local point to screen coords for the given placement
  P.toScreen = function (o, pt) {
    const x = o.x != null ? o.x : PEL.ANCHOR.x, y = o.y != null ? o.y : PEL.ANCHOR.y, s = o.s != null ? o.s : PEL.ANCHOR.s;
    let px = pt[0] * (o.flip ? -1 : 1) * s, py = pt[1] * s;
    if (o.rot) {
      const c = Math.cos(o.rot), sn = Math.sin(o.rot);
      [px, py] = [px * c - py * sn, px * sn + py * c];
    }
    return [x + px, y + py];
  };
})();
