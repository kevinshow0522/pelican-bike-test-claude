// ============================================================================
// DUNHUANG · 750 · Tang mural, Mogao Caves
// A long mural panned by the camera: Thousand-Buddhas band, valance, deep
// blue-green sky with 祥云 and falling flowers, floating self-playing
// instruments. The pelican is painted like the apsaras: iron-wire outline,
// mineral colours with red 晕染, halo, silk 披帛, golden dharma-wheel bike on a
// cloud. Aged plaster (cracks, soot, flaking, salt) lies over everything.
// ============================================================================
(function () {
  const { M, E, G, C, T } = PEL;
  const W = 1920, H = 1080, TAU = Math.PI * 2;
  const INK = '#2a1b15';
  const COL = {
    bg: '#22505a', bg2: '#2c6457', mal: '#3f8b6c', malL: '#79b495', azu: '#2f5c8c', azuL: '#6488b4',
    cin: '#b4412b', ver: '#c9572f', och: '#c08a45', ear: '#7f3522', lead: '#ebe1c6', yel: '#e8d8b0',
    skin: '#3d2c28', gold: '#c9a24c', goldL: '#f0d98c', goldD: '#8c6a2a', pink: '#d48a74',
  };
  const MW = 5500; // mural length

  // ----------------------------------------------------------- timing ------
  // pedal time: pedals hard (×1.5) 1.4–5.4, stops while towed, back by 8.1;
  // total phase change = 0 so the crank meets the global crank again.
  const Si = (x) => x * x * x - (x * x * x * x) / 2; // ∫ smoothstep
  function tau(t) {
    if (t <= 1.0) return t;
    if (t <= 1.4) { const x = (t - 1.0) / 0.4; return 1.0 + 0.4 * (x + 0.5 * Si(x)); }
    if (t <= 5.4) return 1.5 + 1.5 * (t - 1.4);
    if (t <= 5.8) { const x = (t - 5.4) / 0.4; return 7.5 + 0.6 * (x - Si(x)); }
    if (t <= 7.5) return 7.8;
    if (t <= 8.1) { const x = (t - 7.5) / 0.6; return 7.8 + 0.6 * Si(x); }
    return t;
  }
  let PAN = null; // camera pan table
  const panAt = (t) => {
    const f = M.clamp((t + 1) / 0.01, 0, PAN.length - 1.001), i = Math.floor(f);
    return PAN[i] + (PAN[i + 1] - PAN[i]) * (f - i);
  };
  const tow = (t) => M.smooth(5.75, 6.3, t) * (1 - M.smooth(7.45, 8.4, t)); // 0..1 soaring

  // ------------------------------------------------------- paint helpers ---
  // mineral fill + red 晕染 at the edges + iron-wire outline
  function paint(x, pts, col, o = {}) {
    C.path(x, pts, true);
    x.fillStyle = col;
    x.fill();
    if (o.shade !== false) {
      x.save();
      x.clip();
      const sc = o.shadeCol || 'rgba(176,72,52,';
      const sw = o.sw || 1;
      x.lineJoin = 'round';
      x.strokeStyle = sc + '0.16)'; x.lineWidth = 26 * sw; x.stroke();
      x.strokeStyle = sc + '0.2)'; x.lineWidth = 12 * sw; x.stroke();
      x.restore();
    }
    if (o.line !== false) {
      x.strokeStyle = o.ink || INK;
      x.lineWidth = o.lw || 2.1;
      x.lineJoin = 'round';
      x.stroke();
    }
  }
  function wire(x, pts, w = 1.8, col = INK, closed = false) {
    C.path(x, pts, closed);
    x.strokeStyle = col;
    x.lineWidth = w;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.stroke();
  }
  // a ribbon (披帛) along a centreline; two-tone where it twists
  function ribbon(x, line, w0, w1, cA, cB, phase, freq = 0.035) {
    const n = line.length;
    const tube = G.tube(line, (u) => M.lerp(w0, w1, u) * (0.55 + 0.45 * Math.abs(Math.cos(u * n * freq * 6 + phase))));
    const L = tube.slice(0, n), Rr = tube.slice(n).reverse();
    for (let i = 0; i < n - 1; i++) {
      const tw = Math.cos((i + 0.5) * freq * 6 + phase);
      C.path(x, [L[i], L[i + 1], Rr[i + 1], Rr[i]], true);
      x.fillStyle = tw > 0 ? cA : cB;
      x.fill();
      x.strokeStyle = tw > 0 ? cA : cB;
      x.lineWidth = 1;
      x.stroke();
    }
    wire(x, L, 1.5);
    wire(x, Rr, 1.5);
    wire(x, [L[n - 1], Rr[n - 1]], 1.5);
  }
  // 祥云: a cluster of curls with colour bands and a curling tail
  function cloud(x, cx, cy, s, pal, tail = -1, seed = 1) {
    const r = PEL.rng(seed);
    const curls = [];
    const n = 4 + r.int(0, 2);
    for (let i = 0; i < n; i++) curls.push([cx + (i - (n - 1) / 2) * 34 * s + r.range(-6, 6) * s, cy - Math.sin((i / (n - 1)) * Math.PI) * 22 * s + r.range(-4, 4) * s, (20 + r.range(0, 12)) * s]);
    // tail
    const tl = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24; tl.push([cx + tail * (n * 17 * s + u * 220 * s), cy + 10 * s - Math.sin(u * 5.5) * 14 * s * (1 - u) - u * 26 * s]); }
    const bands = pal || [COL.lead, COL.malL, COL.mal];
    bands.forEach((c, k) => {
      const ww = (k === 0 ? 1 : 1 - k * 0.28);
      x.fillStyle = c;
      for (let j = 0; j < 1; j++) C.fill(x, G.tube(tl, (u) => (30 * s * (1 - u) + 2) * (k === 0 ? 1 : 1 - k * 0.32)), c);
      for (const [px, py, pr] of curls) C.fill(x, G.circle(px, py, pr * ww, 24), c);
      C.fill(x, G.ellipse(cx, cy + 6 * s, (n * 17 + 12) * s * ww, 16 * s * ww, 0, 30), c);
    });
    // spiral curls in ink
    for (const [px, py, pr] of curls) {
      const sp = [];
      for (let i = 0; i <= 26; i++) { const a = i * 0.36, rr = pr * 0.85 * (1 - i / 32); sp.push([px + Math.cos(a + Math.PI) * rr, py + Math.sin(a + Math.PI) * rr]); }
      wire(x, sp, 1.6);
      wire(x, G.circle(px, py, pr, 24).slice(12, 25), 1.6);
    }
    wire(x, G.tube(tl, (u) => 30 * s * (1 - u) + 2), 1.5, INK, true);
  }
  function flower(x, cx, cy, s, c1, c2, rot) {
    for (let i = 0; i < 5; i++) {
      const a = rot + (i / 5) * TAU;
      const p = G.ellipse(cx + Math.cos(a) * 7 * s, cy + Math.sin(a) * 7 * s, 7 * s, 4.2 * s, a, 10);
      paint(x, p, c1, { shade: false, lw: 1.2 });
    }
    paint(x, G.circle(cx, cy, 3.6 * s, 10), c2, { shade: false, lw: 1.1 });
  }
  function noiseCanvas(w, h, sc, oct, seed) {
    const c = C.make(w, h), q = c.getContext('2d');
    const img = q.createImageData(w, h), d = img.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const v = PEL.fbm(i * sc, j * sc, oct, seed), k = (j * w + i) * 4;
      d[k] = d[k + 1] = d[k + 2] = Math.round(M.clamp((v - 0.5) * 2.4 + 0.5) * 255);
      d[k + 3] = 255;
    }
    q.putImageData(img, 0, 0);
    return c;
  }

  let S = null;
  // ------------------------------------------------------------- mural -----
  function buildMural() {
    const mu = C.make(MW, H), x = mu.getContext('2d');
    const r = PEL.rng(750);
    // deep blue-green ground, brushed in patches
    const g = x.createLinearGradient(0, 180, 0, H);
    g.addColorStop(0, '#1d4651'); g.addColorStop(0.55, COL.bg); g.addColorStop(1, '#2a5a50');
    x.fillStyle = g;
    x.fillRect(0, 0, MW, H);
    for (let i = 0; i < 700; i++) {
      const px = r() * MW, py = 190 + r() * 800, l = r.range(60, 260), a = r.range(-0.3, 0.3);
      x.strokeStyle = r() < 0.5 ? `rgba(60,120,105,${r.range(0.05, 0.13)})` : `rgba(28,60,92,${r.range(0.05, 0.14)})`;
      x.lineWidth = r.range(14, 46);
      x.lineCap = 'round';
      C.path(x, [[px, py], [px + Math.cos(a) * l, py + Math.sin(a) * l]], false);
      x.stroke();
    }
    const nz = noiseCanvas(MW / 20, 54, 0.08, 4, 9);
    x.save(); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = 0.28; x.drawImage(nz, 0, 0, MW, H); x.restore();
    // ---- Thousand Buddhas band (top)
    x.fillStyle = '#6e2e20';
    x.fillRect(0, 0, MW, 152);
    const cw = 62, cols = [COL.mal, COL.azu, COL.cin, COL.och, COL.malL];
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < MW / cw + 1; i++) {
        const cx = i * cw + cw / 2 + (row ? cw / 2 : 0), cy = 8 + row * 74;
        const k = (i + row * 2) % 5;
        x.fillStyle = 'rgba(20,10,6,0.35)';
        x.fillRect(cx - cw / 2 + 1, cy - 4, cw - 2, 72);
        paint(x, G.ellipse(cx, cy + 40, 22, 30, 0, 24), cols[k], { sw: 0.4, lw: 1.2 });
        paint(x, G.ellipse(cx, cy + 40, 15, 23, 0, 20), cols[(k + 2) % 5], { sw: 0.3, lw: 1 });
        paint(x, G.circle(cx, cy + 18, 11, 18), cols[(k + 3) % 5], { sw: 0.3, lw: 1 });
        paint(x, G.spline([[cx - 16, cy + 64], [cx - 12, cy + 42], [cx, cy + 30], [cx + 12, cy + 42], [cx + 16, cy + 64]], 4, true), cols[(k + 1) % 5] === COL.och ? COL.cin : cols[(k + 4) % 5], { sw: 0.3, lw: 1.1 });
        paint(x, G.ellipse(cx, cy + 66, 18, 4, 0, 14), COL.cin, { shade: false, lw: 1 });
        paint(x, G.circle(cx, cy + 20, 6.5, 12), COL.skin, { shade: false, lw: 1 });
        paint(x, G.circle(cx, cy + 12, 3.5, 8), '#1c1a22', { shade: false, lw: 0.8 });
        x.fillStyle = 'rgba(235,225,200,0.8)';
        x.fillRect(cx - 0.6, cy + 17, 1.3, 5);
      }
    }
    // ---- valance (垂幔) band
    x.fillStyle = COL.cin; x.fillRect(0, 150, MW, 12);
    x.fillStyle = COL.lead;
    for (let i = 0; i < MW; i += 14) { x.beginPath(); x.arc(i, 156, 2, 0, TAU); x.fill(); }
    wire(x, [[0, 150], [MW, 150]], 1.6); wire(x, [[0, 162], [MW, 162]], 1.6);
    const vc = [COL.mal, COL.azu, COL.och, COL.lead];
    for (let i = 0; i < MW / 46 + 1; i++) {
      const px = i * 46;
      paint(x, [[px, 162], [px + 46, 162], [px + 23, 196]], vc[i % 4], { sw: 0.35, lw: 1.3 });
      paint(x, [[px + 10, 162], [px + 36, 162], [px + 23, 182]], vc[(i + 2) % 4], { shade: false, lw: 1 });
      wire(x, [[px, 162], [px, 186]], 1.2);
      paint(x, G.circle(px, 190, 3.5, 8), COL.gold, { shade: false, lw: 1 });
    }
    // ---- dado (bottom) + border
    x.fillStyle = '#6d3a26'; x.fillRect(0, 962, MW, H - 962);
    for (const [y, c, h] of [[950, COL.lead, 5], [955, COL.mal, 4], [959, COL.cin, 4]]) { x.fillStyle = c; x.fillRect(0, y, MW, h); }
    wire(x, [[0, 950], [MW, 950]], 1.5); wire(x, [[0, 963], [MW, 963]], 1.5);
    for (let i = 0; i < MW / 90; i++) { // faint scroll on the dado
      const px = i * 90 + 30;
      wire(x, G.spline([[px, 1010], [px + 20, 990], [px + 40, 1008], [px + 58, 1030], [px + 80, 1010]], 6), 1.4, 'rgba(225,200,160,0.35)');
    }
    // ---- clouds, flowers, instruments in the sky
    const cp = [[COL.lead, COL.malL, COL.mal], [COL.lead, COL.pink, COL.cin], [COL.lead, COL.azuL, COL.azu]];
    for (let i = 0; i < 26; i++) {
      const px = 150 + i * 200 + r.range(-50, 50), py = r() < 0.5 ? r.range(240, 330) : r.range(860, 925);
      cloud(x, px, py, r.range(0.5, 0.9), cp[i % 3], r() < 0.5 ? -1 : 1, 40 + i);
    }
    for (let i = 0; i < 260; i++) {
      const px = r() * MW, py = r.range(210, 940);
      const c = [[COL.lead, COL.cin], [COL.pink, COL.och], [COL.malL, COL.cin], [COL.azuL, COL.lead]][i % 4];
      flower(x, px, py, r.range(0.6, 1.1), c[0], c[1], r() * TAU);
      if (i % 3 === 0) wire(x, G.quad([px, py], [px + 10, py + 12], [px + 4, py + 22], 6), 1.1);
    }
    for (let i = 0; i < 6; i++) instrument(x, 700 + i * 760, 280 + (i % 2) * 70, i % 3, r);
    return mu;
  }
  // self-playing instruments with ribbons (不鼓自鸣)
  function instrument(x, cx, cy, kind, r) {
    const rib = [];
    for (let i = 0; i <= 30; i++) { const u = i / 30; rib.push([cx - 30 - u * 170, cy + 10 + Math.sin(u * 7) * 16 + u * 30]); }
    ribbon(x, rib, 9, 3, COL.cin, COL.mal, 1, 0.05);
    if (kind === 0) { // waist drum
      paint(x, G.spline([[cx - 40, cy - 16], [cx, cy - 8], [cx + 40, cy - 16], [cx + 40, cy + 16], [cx, cy + 8], [cx - 40, cy + 16]], 5, true), COL.cin);
      paint(x, G.ellipse(cx - 40, cy, 6, 16, 0, 14), COL.lead, { shade: false });
      paint(x, G.ellipse(cx + 40, cy, 6, 16, 0, 14), COL.lead, { shade: false });
      for (let k = -2; k <= 2; k++) wire(x, [[cx - 38, cy + k * 6], [cx + 38, cy + k * 6]], 0.9, COL.gold);
    } else if (kind === 1) { // pipa
      paint(x, G.spline([[cx - 34, cy], [cx - 26, cy - 20], [cx, cy - 22], [cx + 18, cy - 8], [cx + 18, cy + 8], [cx, cy + 22], [cx - 26, cy + 20]], 6, true), COL.och, { shadeCol: 'rgba(120,50,20,' });
      paint(x, [[cx + 14, cy - 5], [cx + 70, cy - 9], [cx + 72, cy - 2], [cx + 14, cy + 5]], COL.ear, { shade: false });
      paint(x, [[cx + 70, cy - 9], [cx + 86, cy - 18], [cx + 90, cy - 12], [cx + 72, cy - 2]], COL.ear, { shade: false });
      for (let k = -1; k <= 2; k++) wire(x, [[cx - 22, cy + k * 3], [cx + 70, cy - 5 + k * 1.5]], 0.8, COL.lead);
      paint(x, G.ellipse(cx - 6, cy - 9, 5, 2, 0.3, 8), INK, { shade: false, line: false });
    } else { // flute + bell
      paint(x, G.tube([[cx - 60, cy + 10], [cx + 60, cy - 10]], 9), COL.mal, { shade: false });
      for (let k = 0; k < 6; k++) { x.fillStyle = INK; x.beginPath(); x.arc(cx - 30 + k * 12, cy + 5 - k * 2, 1.8, 0, TAU); x.fill(); }
      paint(x, G.spline([[cx + 50, cy - 40], [cx + 64, cy - 52], [cx + 78, cy - 40], [cx + 80, cy - 22], [cx + 48, cy - 22]], 5, true), COL.gold, { shadeCol: 'rgba(120,80,20,' });
    }
    void r;
  }
  // ---------------------------------------------------- aged plaster -------
  function buildAging() {
    const ag = C.make(MW, H), x = ag.getContext('2d');
    const r = PEL.rng(1234);
    // soot from lamps: darkening at the top
    const sg = x.createLinearGradient(0, 0, 0, 380);
    sg.addColorStop(0, 'rgba(22,12,8,0.62)'); sg.addColorStop(0.5, 'rgba(22,12,8,0.22)'); sg.addColorStop(1, 'rgba(22,12,8,0)');
    x.fillStyle = sg; x.fillRect(0, 0, MW, 380);
    const nz = noiseCanvas(MW / 16, 68, 0.11, 4, 31);
    const nc = C.make(nz.width, nz.height), nq = nc.getContext('2d');
    nq.drawImage(nz, 0, 0);
    nq.globalCompositeOperation = 'source-in';
    nq.fillStyle = 'rgba(40,22,12,1)'; nq.fillRect(0, 0, nc.width, nc.height);
    // stains / soot blotches modulated by noise
    x.save(); x.globalAlpha = 0.16; x.drawImage(nc, 0, 0, MW, H); x.restore();
    for (let i = 0; i < 70; i++) {
      const px = r() * MW, py = r() < 0.6 ? r.range(0, 260) : r.range(260, H), rr = r.range(40, 160);
      const gr = x.createRadialGradient(px, py, 0, px, py, rr);
      const c = r() < 0.7 ? '40,24,14' : '215,200,165';
      gr.addColorStop(0, `rgba(${c},${r.range(0.06, 0.16)})`); gr.addColorStop(1, `rgba(${c},0)`);
      x.fillStyle = gr; x.fillRect(px - rr, py - rr, rr * 2, rr * 2);
    }
    // salt efflorescence near the bottom
    const bg = x.createLinearGradient(0, 860, 0, H);
    bg.addColorStop(0, 'rgba(225,210,180,0)'); bg.addColorStop(1, 'rgba(225,210,180,0.22)');
    x.fillStyle = bg; x.fillRect(0, 860, MW, H - 860);
    // fine crack network
    for (let i = 0; i < 190; i++) {
      let px = r() * MW, py = r() * H, a = r() * TAU;
      const pts = [[px, py]];
      const n = r.int(6, 22);
      for (let k = 0; k < n; k++) { a += r.range(-0.7, 0.7); px += Math.cos(a) * r.range(6, 18); py += Math.sin(a) * r.range(6, 18); pts.push([px, py]); }
      wire(x, pts.map(([p, q]) => [p + 0.8, q + 0.8]), 1.1, 'rgba(240,225,195,0.22)');
      wire(x, pts, r.range(0.6, 1.3), 'rgba(28,16,10,0.55)');
    }
    // flaked patches showing coarse earth plaster (with straw)
    const flakes = [];
    for (let i = 0; i < 22; i++) {
      const band = r();
      const py = band < 0.4 ? r.range(10, 190) : band < 0.85 ? r.range(975, 1075) : r.range(215, 290);
      flakes.push([r() * MW, py, r.range(8, band < 0.85 ? 34 : 18)]);
    }
    for (const [px, py, rr] of flakes) {
      const poly = G.wobble(G.circle(px, py, rr, 26).map(([a, b]) => [a + (a - px) * 0.4, b]), rr * 0.35, px, 0.05);
      x.save();
      x.translate(3, 3); C.fill(x, poly, 'rgba(20,10,5,0.45)'); x.restore();
      C.fill(x, poly, '#8f7050');
      x.save(); C.path(x, poly, true); x.clip();
      for (let k = 0; k < rr * 3; k++) {
        const qx = px + r.range(-rr * 1.4, rr * 1.4), qy = py + r.range(-rr, rr), a = r() * TAU, l = r.range(3, 10);
        x.strokeStyle = r() < 0.5 ? 'rgba(70,48,28,0.55)' : 'rgba(215,190,140,0.6)';
        x.lineWidth = 0.8;
        C.path(x, [[qx, qy], [qx + Math.cos(a) * l, qy + Math.sin(a) * l]], false); x.stroke();
      }
      x.restore();
      wire(x, poly, 1.0, 'rgba(235,220,190,0.5)', true);
    }
    // pigment pits
    for (let i = 0; i < 3000; i++) { x.fillStyle = r() < 0.5 ? 'rgba(235,220,190,0.35)' : 'rgba(25,15,10,0.35)'; x.fillRect(r() * MW, r() * H, r.range(0.6, 2), r.range(0.6, 2)); }
    return ag;
  }

  // ======================================================= the pelican ======
  const PAL = {
    body: COL.yel, neck: COL.yel, head: COL.yel, tail: '#e0cfa3', wing: '#e6d6ae', wingtip: '#2d3b40',
    thigh: COL.yel, thighFar: '#d4c193', crest: COL.lead, beak: COL.och, beakTip: COL.ver, pouch: '#d9844c',
    leg: COL.ver, legFar: '#9c4229', foot: COL.ver, footFar: '#9c4229', saddle: COL.mal, pedal: COL.gold,
    pedalFar: COL.goldD, bell: COL.gold, fish: '#4f88a2', eyeWhite: COL.lead, pupil: INK, lid: COL.yel, glint: '#fff',
  };
  const LINEC = { frame: COL.ver, bar: COL.gold, crank: COL.gold, crankFar: COL.goldD, chain: COL.goldD, chainring: COL.gold, saddle: COL.gold, featherLine: 'rgba(150,92,62,0.85)', beakLine: '#7d4220', pouchLine: '#8a4624', eyeLine: INK };
  const SHADED = new Set(['body', 'neck', 'head', 'tail', 'wing', 'thigh', 'thighFar', 'pouch', 'beak', 'crest']);
  function dharmaWheel(x, cx, cy, R, ang) {
    // rim
    C.path(x, G.circle(cx, cy, R - 1, 60), true);
    x.fillStyle = COL.gold; x.fill();
    x.save(); x.globalCompositeOperation = 'destination-out';
    C.fill(x, G.circle(cx, cy, R - 12, 60), '#000');
    x.restore();
    wire(x, G.circle(cx, cy, R - 1, 60), 2, INK, true);
    wire(x, G.circle(cx, cy, R - 12, 60), 1.8, INK, true);
    wire(x, G.circle(cx, cy, R - 6.5, 60), 0.9, COL.goldD, true);
    for (let i = 0; i < 16; i++) { // rotating jewels on the rim
      const a = ang + (i / 16) * TAU;
      C.fill(x, G.circle(cx + Math.cos(a) * (R - 6.5), cy + Math.sin(a) * (R - 6.5), 2.4, 8), i % 2 ? COL.cin : COL.azu);
    }
    // eight spokes (Dharma wheel)
    for (let k = 0; k < 8; k++) {
      const a = ang + (k / 8) * TAU, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
      const P = (r, w) => [cx + d[0] * r + n[0] * w, cy + d[1] * r + n[1] * w];
      paint(x, [P(R * 0.3, -3), P(R * 0.55, -6.5), P(R - 12, -2.5), P(R - 12, 2.5), P(R * 0.55, 6.5), P(R * 0.3, 3)], COL.gold, { shadeCol: 'rgba(130,80,20,', sw: 0.25, lw: 1.5 });
      C.fill(x, G.circle(P(R * 0.55, 0)[0], P(R * 0.55, 0)[1], 2, 6), COL.cin);
    }
    // jewelled hub with lotus petals
    for (let k = 0; k < 8; k++) {
      const a = ang + (k / 8) * TAU + 0.39;
      paint(x, G.ellipse(cx + Math.cos(a) * R * 0.22, cy + Math.sin(a) * R * 0.22, R * 0.11, R * 0.06, a, 10), COL.mal, { shade: false, lw: 1.1 });
    }
    paint(x, G.circle(cx, cy, R * 0.17, 20), COL.cin, { sw: 0.3, lw: 1.6 });
    paint(x, G.circle(cx, cy, R * 0.09, 14), COL.azu, { shade: false, lw: 1.2 });
    C.fill(x, G.circle(cx - R * 0.05, cy - R * 0.05, 2.2, 8), '#fff8e0');
    // gold-leaf glint (light from upper left; does not rotate)
    wire(x, G.ellipse(cx, cy, R - 6.5, R - 6.5, 0, 20, Math.PI * 1.1, Math.PI * 1.45), 2.4, COL.goldL);
  }
  function halo(x, c) {
    const rings = [[78, COL.och], [72, COL.mal], [62, COL.cin], [52, COL.azu], [43, COL.lead], [35, COL.malL]];
    for (const [r, col] of rings) paint(x, G.circle(c[0], c[1], r, 60), col, { shade: false, lw: 1.5 });
    for (let k = 0; k < 20; k++) { // flame-petals in the red band
      const a = (k / 20) * TAU, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
      paint(x, [[c[0] + d[0] * 53, c[1] + d[1] * 53], [c[0] + d[0] * 58 + n[0] * 5, c[1] + d[1] * 58 + n[1] * 5], [c[0] + d[0] * 61.5, c[1] + d[1] * 61.5], [c[0] + d[0] * 58 - n[0] * 5, c[1] + d[1] * 58 - n[1] * 5]], COL.ver, { shade: false, lw: 0.9 });
    }
    C.fill(x, G.circle(c[0], c[1], 75, 60).concat(G.circle(c[0], c[1], 73.5, 60).reverse()), COL.goldL);
  }
  function lotusDeco(x, pts) {
    const L = G.length(pts);
    if (L < 50) return;
    const rs = G.resample(pts, 15);
    for (let i = 1; i < rs.length - 1; i++) {
      const [a, b] = rs[i], [c, d] = rs[i + 1];
      const ang = Math.atan2(d - b, c - a) + (i % 2 ? 0.7 : -0.7);
      paint(x, G.ellipse(a, b, 4.2, 2, ang, 8), i % 2 ? COL.malL : COL.azuL, { shade: false, lw: 0.8 });
      C.fill(x, G.circle((a + c) / 2, (b + d) / 2, 1.3, 6), COL.goldL);
    }
  }
  // the 披帛 around the neck: two streaming ribbons, analytic waves
  function neckRibbon(t, A, k, len, amp, ph, towK) {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40, s = u * len;
      const wv = Math.sin(s * (0.016 + 0.01 * towK) - t * (5 + 4 * towK) + ph) * amp * Math.pow(u, 0.7) * (1 - 0.4 * towK);
      pts.push([A[0] - s, A[1] + s * (0.32 - 0.26 * towK) * k + wv]);
    }
    return pts;
  }
  function drawMuralPelican(x, o, t, towK) {
    const { parts, info } = PEL.pelican.parts(o);
    x.save();
    x.translate(o.x, o.y);
    if (o.rot) x.rotate(o.rot);
    x.lineJoin = 'round';
    x.lineCap = 'round';
    const Sd = info.bike.saddle, lean = o.lean || 0;
    const U = (p) => G.rotAround([[p[0] + Sd[0], p[1] + Sd[1]]], Sd[0] + 24, Sd[1] - 12, lean)[0];
    halo(x, info.headCenter);
    const A = U([70, -88]);
    ribbon(x, neckRibbon(t, A, 1.0, 430, 34, 0, towK), 15, 5, COL.mal, COL.cin, t * 3);
    let wheels = false;
    for (const p of parts) {
      const r = p.role;
      if (r === 'tire' || r === 'rim' || r === 'spoke' || (r === 'hub' && G.bounds(p.pts).w > 12)) {
        if (!wheels) {
          wheels = true;
          const bg = info.bike;
          dharmaWheel(x, bg.rearHub[0], bg.rearHub[1], bg.Rr, info.wheel * (bg.Rf / bg.Rr));
          dharmaWheel(x, bg.frontHub[0], bg.frontHub[1], bg.Rf, info.wheel);
        }
        continue;
      }
      if (r === 'bodyShade') {
        // silk scarf over the neck + front ribbon
        ribbon(x, neckRibbon(t, U([66, -92]), 0.55, 340, 28, 2.2, towK), 13, 4, COL.azu, COL.ver, t * 3 + 1);
        paint(x, G.tube(G.spline([U([56, -82]), U([84, -76]), U([112, -94])], 6), 15), COL.mal, { sw: 0.4, lw: 1.6 });
        wire(x, G.spline([U([58, -80]), U([84, -74]), U([110, -92])], 6), 1, COL.goldL);
        continue;
      }
      if (r === 'hub') { paint(x, p.pts, COL.gold, { shade: false, lw: 1.2 }); continue; }
      if (p.fill) {
        const col = PAL[r] || COL.lead;
        if (r === 'pouch') x.globalAlpha = 0.8;
        paint(x, p.pts, col, { shade: SHADED.has(r), lw: r === 'glint' ? 0 : 2.1, line: !p.noOutline });
        x.globalAlpha = 1;
        if (r === 'fish') for (let i = 0; i < 4; i++) { const b = G.bounds(p.pts); if (b.w > 60) wire(x, G.ellipse(b.x0 + 30 + i * 14, (b.y0 + b.y1) / 2, 5, 5, 0, 6, -1.2, 1.2), 1, INK); }
      } else if (p.line) {
        const col = LINEC[r] || INK;
        const w = p.w * (r === 'frame' ? 1.05 : 1);
        if (r === 'chain') { x.setLineDash([3, 3]); wire(x, p.pts, 2.4, COL.goldD); x.setLineDash([]); continue; }
        if (r === 'featherLine' || r === 'beakLine' || r === 'pouchLine' || r === 'eyeLine') { wire(x, p.pts, r === 'eyeLine' ? 2.6 : 1.6, col); continue; }
        wire(x, p.pts, w + 3.6, INK, !!p.closed);
        wire(x, p.pts, w, col, !!p.closed);
        if (r === 'frame') { wire(x, p.pts, 1, COL.goldL, !!p.closed); lotusDeco(x, p.pts); }
      }
    }
    // feather scales on the folded wing (iron-wire)
    {
      const [r0, r1] = info.wingAxis, wl = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]) || 1;
      const wd = [(r1[0] - r0[0]) / wl, (r1[1] - r0[1]) / wl], wn = [-wd[1], wd[0]], rot = Math.atan2(wd[1], wd[0]);
      for (let rr = 0; rr < 3; rr++) for (let k = 0; k < 5 - rr; k++) {
        const xx = 0.1 + k * 0.09 + rr * 0.04, vv = -8 + rr * 12;
        const c = [r0[0] + wd[0] * xx * wl + wn[0] * vv, r0[1] + wd[1] * xx * wl + wn[1] * vv];
        wire(x, G.ellipse(c[0], c[1], 7, 6, rot, 8, 0.2, Math.PI - 0.2), 1.1, 'rgba(150,92,62,0.9)');
      }
    }
    x.restore();
    return info;
  }

  // =========================================================== apsara ======
  const APS = 1.45;
  function drawApsara(x, X, Y, t, st) {
    x.save();
    x.translate(X, Y);
    x.rotate(st.rot || 0);
    x.scale(APS, APS);
    const sway = Math.sin(t * 1.6) * 0.04;
    const laugh = st.laugh || 0;
    const shake = laugh * Math.sin(t * 40) * 1.5;
    // far ribbon (behind body): free, or towing the pelican
    if (!st.towLine) {
      const rb = [];
      for (let i = 0; i <= 44; i++) { const u = i / 44, s = u * 600; rb.push([40 - s, 30 - s * 0.34 + Math.sin(s * 0.012 - t * 3.2) * 40 * u]); }
      ribbon(x, rb, 13, 4, COL.cin, COL.mal, t * 3, 0.04);
    }
    // high ribbon arcing over her head and streaming behind
    const rh = [];
    for (let i = 0; i <= 50; i++) { const u = i / 50, s = u * 760; rh.push([66 - s * 1.0, -60 - Math.sin(u * Math.PI * 0.9) * 120 + Math.sin(s * 0.011 - t * 2.8 + 1) * 40 * u + u * 60]); }
    ribbon(x, rh, 12, 4, COL.azu, COL.malL, t * 3 + 2, 0.035);
    // pipa behind her back (反弹琵琶): body near the shoulders, neck toward her feet
    x.save();
    x.translate(34, -86 + shake);
    x.rotate(-0.12 + sway);
    paint(x, G.spline([[-30, 0], [-20, -20], [6, -24], [30, -12], [36, 4], [24, 20], [-4, 24], [-24, 16]], 6, true), COL.och, { shadeCol: 'rgba(120,50,20,', sw: 0.6 });
    paint(x, [[-28, -3], [-112, -12], [-112, -4], [-28, 6]], COL.ear, { shade: false, lw: 1.5 });
    paint(x, [[-112, -12], [-128, -26], [-134, -20], [-112, -4]], COL.ear, { shade: false, lw: 1.5 });
    for (let k = 0; k < 4; k++) wire(x, [[22, -6 + k * 4], [-112, -10 + k * 2]], 0.8, COL.lead);
    paint(x, G.ellipse(4, 10, 5, 2, 0.2, 8), INK, { shade: false, line: false });
    paint(x, G.ellipse(4, -12, 5, 2, -0.2, 8), INK, { shade: false, line: false });
    x.restore();
    // far arm reaching back to the pipa neck
    paint(x, G.tube(G.spline([[58, -42], [26, -60], [-4, -86 + shake]], 6), (u) => 14 - 4 * u), COL.skin, { shadeCol: 'rgba(110,60,50,', sw: 0.4 });
    paint(x, G.circle(-6, -88 + shake, 6, 10), COL.skin, { shade: false, lw: 1.4 });
    // skirt (long, cinnabar with malachite hem), feet trailing
    const fl = (k) => Math.sin(t * 3 + k) * 6;
    const skirt = G.spline([[10, -14], [-40, -24], [-100, -32 + fl(1)], [-160, -36 + fl(2)], [-196, -30 + fl(3)], [-206, -14 + fl(3)], [-160, 2 + fl(2)], [-100, 16 + fl(1)], [-40, 22], [8, 14]], 6, true);
    paint(x, G.transform(skirt, -6, 4, 1.04), COL.mal, { sw: 0.6 });
    paint(x, skirt, COL.cin, { sw: 1 });
    for (let k = 0; k < 4; k++) wire(x, G.quad([-20 - k * 10, -18 + k * 2], [-90 - k * 14, -14 + k * 9 + fl(1)], [-170 - k * 6, -16 + k * 10 + fl(2)], 10), 1.3, 'rgba(236,200,150,0.55)');
    for (let k = 0; k < 14; k++) C.fill(x, G.circle(-20 - (k % 7) * 22, -14 + Math.floor(k / 7) * 16 + (k % 2) * 4 + fl(1) * 0.5, 1.6, 6), COL.goldL);
    for (let k = 0; k < 3; k++) { const bx = -150 - k * 22, by = 6 + fl(2) - k * 4; paint(x, G.spline([[bx + 10, by - 6], [bx - 6, by + 8 + Math.sin(t * 4 + k) * 4], [bx - 22, by + 4], [bx - 8, by - 4]], 4, true), k % 2 ? COL.azu : COL.mal, { shade: false, lw: 1.3 }); }
    for (const [fx, fy] of [[-210, -32 + fl(3)], [-222, -12 + fl(3)]]) paint(x, G.spline([[fx + 14, fy - 5], [fx - 8, fy - 6], [fx - 20, fy - 1], [fx - 8, fy + 4], [fx + 14, fy + 5]], 4, true), COL.skin, { shade: false, lw: 1.5 });
    // waist sash
    paint(x, G.tube(G.spline([[6, -18], [12, -2], [6, 16]], 5), 11), COL.mal, { shade: false, lw: 1.4 });
    // torso (oxidised lead-white skin), necklace
    const torso = G.spline([[8, -16], [30, -36], [54, -52], [72, -50], [78, -38], [62, -20], [38, 0], [10, 14]], 6, true);
    paint(x, torso, COL.skin, { shadeCol: 'rgba(120,60,48,', sw: 0.5 });
    wire(x, G.quad([62, -50], [64, -36], [76, -40], 8), 1.4, COL.gold);
    for (let k = 0; k < 4; k++) C.fill(x, G.circle(62 + k * 4, -46 + k * 3, 2, 6), k % 2 ? COL.cin : COL.azu);
    wire(x, G.quad([40, -34], [48, -26], [60, -28], 8), 1.1, 'rgba(230,215,190,0.55)');
    // head (looking back toward the pelican, i.e. to the left-down)
    x.save();
    x.translate(84, -70 + shake);
    x.rotate(-0.25 - laugh * 0.25 + sway);
    paint(x, G.circle(-6, -22, 12, 16), '#1c1a24', { shade: false, lw: 1.6 }); // bun
    paint(x, G.ellipse(0, 0, 15, 18, 0.2, 24), COL.skin, { shadeCol: 'rgba(120,60,48,', sw: 0.3 });
    paint(x, G.spline([[-14, -8], [-8, -18], [4, -20], [14, -12], [6, -10], [-6, -6]], 5, true), '#1c1a24', { shade: false, lw: 1.4 });
    // jewelled crown
    paint(x, [[-10, -18], [-6, -30], [0, -20], [6, -32], [10, -18]], COL.gold, { shade: false, lw: 1.3 });
    C.fill(x, G.circle(0, -24, 2.4, 6), COL.cin);
    // face: white highlights of the "small-face" style (白鼻梁)
    if (laugh > 0.3) { wire(x, G.ellipse(7, -2, 4, 2.6, 0, 8, Math.PI, TAU), 1.4); wire(x, G.ellipse(-3, -3, 3.4, 2.4, 0, 8, Math.PI, TAU), 1.3); }
    else { wire(x, [[3, -3], [11, -1]], 1.4); wire(x, [[-6, -4], [-1, -3]], 1.2); }
    wire(x, [[9, -7], [14, 4]], 1.6, 'rgba(235,225,200,0.85)');
    wire(x, G.quad([0, -9], [6, -11], [12, -8], 6), 1.2, 'rgba(235,225,200,0.75)');
    C.fill(x, laugh > 0.3 ? G.ellipse(8, 10, 3.4, 2.6, 0, 8) : G.ellipse(8, 9, 2.6, 1.2, 0, 8), laugh > 0.3 ? '#5a1a14' : COL.cin);
    C.fill(x, G.circle(-12, 4, 2.6, 8), COL.gold); // earring
    x.restore();
    // near arm raised behind the head, plucking the pipa
    paint(x, G.tube(G.spline([[70, -44], [80, -82], [58, -100 + shake]], 6), (u) => 14 - 4 * u), COL.skin, { shadeCol: 'rgba(110,60,50,', sw: 0.4 });
    paint(x, G.circle(54, -100 + shake, 6, 10), COL.skin, { shade: false, lw: 1.4 });
    wire(x, G.ellipse(76, -70, 6, 3, 1.2, 10), 2, COL.gold, true); // armlet
    x.restore();
  }

  // ======================================================== cartouche ======
  function cartouche(x, cx, cy, cols, prog, a) {
    if (a <= 0.001) return;
    const n = Math.max(...cols.map((s) => s.length));
    const w = cols.length * 48 + 26, h = n * 44 + 30;
    x.save();
    x.globalAlpha = a;
    C.fill(x, [[cx - w / 2, cy], [cx + w / 2, cy], [cx + w / 2, cy + h], [cx - w / 2, cy + h]], '#e6dbbd');
    x.save();
    x.globalAlpha = a * 0.5;
    x.drawImage(S.paper, cx - w / 2, cy, w, h);
    x.restore();
    wire(x, [[cx - w / 2, cy], [cx + w / 2, cy], [cx + w / 2, cy + h], [cx - w / 2, cy + h]], 2.2, COL.cin, true);
    wire(x, [[cx - w / 2 + 5, cy + 5], [cx + w / 2 - 5, cy + 5], [cx + w / 2 - 5, cy + h - 5], [cx - w / 2 + 5, cy + h - 5]], 1, COL.cin, true);
    let k = 0;
    cols.forEach((s, ci) => {
      const px = cx + w / 2 - 37 - ci * 48;
      [...s].forEach((ch, i) => {
        const v = M.clamp(prog - k);
        k++;
        if (v <= 0) return;
        T.draw(x, ch, px, cy + 16 + i * 44, { size: 40, font: 'brush', color: '#241510', align: 'center', base: 'top', alpha: v });
      });
    });
    x.restore();
  }

  // =========================================================== render ======
  function render(ctx, t) {
    const pan = panAt(t);
    const towK = tow(t);
    ctx.drawImage(S.mural, pan, 0, W, H, 0, 0, W, H);
    // pelican placement
    const K = M.keys;
    const px = 820 + 60 * towK, py = 840 - 110 * towK + Math.sin(t * 3) * 6 * towK;
    const hard = M.smooth(1.0, 1.4, t) * (1 - M.smooth(5.3, 5.7, t));
    const o = {
      x: px, y: py, rot: -0.07 * towK, crank: PEL.crankAt(this.start + tau(t)), fish: 'fresh',
      lean: 0.14 * hard - 0.05 * towK, neck: 0.25 * hard + 0.5 * towK,
      headTilt: K(t, [[2.3, 0], [2.6, -0.2], [3.9, -0.2], [4.2, 0.05], [5.3, 0.05], [5.6, -0.15], [7.9, -0.1], [8.6, 0]]),
      eye: t < 1.2 ? 'open' : t < 2.4 ? 'angry' : t < 4.0 ? 'wide' : t < 5.4 ? 'half' : t < 5.9 ? 'wide' : t < 8.2 ? 'happy' : 'open',
      look: t > 2.4 && t < 4.0 ? [1, -1] : [0, 0],
      beakOpen: K(t, [[4.15, 0], [4.3, 0.25], [4.45, 0.05], [4.6, 0.22], [4.8, 0], [7.15, 0], [7.25, 0.18], [7.5, 0]]),
      bell: t > 7.2 && t < 7.8 ? 1 - (t - 7.2) / 0.6 : 0,
    };
    // apsara
    let ax, ay, arot = 0;
    if (t < 1.7) { const k = E.outCubic(M.inv(0.4, 1.7, t)); ax = M.lerp(2350, 1450, k); ay = M.lerp(230, 335, k); }
    else { ax = 1450 + Math.sin(t * 1.3) * 16; ay = 335 + Math.sin(t * 1.7) * 10; }
    const fly = M.smooth(5.8, 6.4, t), leave = E.inCubic(M.inv(7.6, 8.8, t));
    ax += 120 * fly + 900 * leave; ay += -20 * fly - 240 * leave; arot = -0.26 - 0.06 * fly - 0.12 * leave;
    const laugh = M.smooth(5.15, 5.3, t) * (1 - M.smooth(5.8, 6.0, t));
    // cloud vehicle under the pelican
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(o.rot);
    const ct = [];
    for (let i = 0; i <= 30; i++) { const u = i / 30; ct.push([-150 - u * (440 + 120 * towK), 40 - u * 30 + Math.sin(u * 6 - t * 4) * 12 * u]); }
    C.fill(ctx, G.tube(ct, (u) => 56 * (1 - u) + 3), COL.lead);
    C.fill(ctx, G.tube(ct.map(([a, b]) => [a, b + 4]), (u) => 40 * (1 - u) + 2), COL.malL);
    C.fill(ctx, G.tube(ct.map(([a, b]) => [a, b + 7]), (u) => 22 * (1 - u) + 1), COL.mal);
    wire(ctx, G.tube(ct, (u) => 56 * (1 - u) + 3), 1.6, INK, true);
    const curls = [[-200, 34, 22], [-150, 20, 30], [-84, 30, 26], [-24, 14, 38], [62, 26, 30], [128, 12, 40], [214, 30, 26]];
    paint(ctx, G.ellipse(0, 40, 250, 26, 0, 40), COL.lead, { shadeCol: 'rgba(60,130,110,', sw: 0.5, lw: 1.6 });
    for (const [cx, cy, r] of curls) {
      paint(ctx, G.circle(cx, cy + 6, r, 30), COL.mal, { shade: false, lw: 1.7 });
      C.fill(ctx, G.circle(cx + r * 0.08, cy + 6 + r * 0.06, r * 0.8, 26), COL.malL);
      C.fill(ctx, G.circle(cx + r * 0.14, cy + 6 + r * 0.1, r * 0.6, 22), COL.lead);
    }
    for (const [cx, cy, r] of curls) {
      const sp = [];
      for (let i = 0; i <= 26; i++) { const a = i * 0.36 + t * 0.6, rr = r * 0.85 * (1 - i / 32); sp.push([cx + Math.cos(a + Math.PI) * rr, cy + 6 + Math.sin(a + Math.PI) * rr]); }
      wire(ctx, sp, 1.5);
      wire(ctx, G.circle(cx, cy + 6, r, 26).slice(13, 27), 1.7);
    }
    ctx.restore();
    // background petals drifting (faster while soaring)
    const petal = (i, front) => {
      const h1 = PEL.hash(i, 1, front ? 77 : 55), h2 = PEL.hash(i, 2, front ? 77 : 55);
      const sp = 40 + 520 * towK + h1 * 60;
      const xx = ((h1 * 2300 - pan * (front ? 0.5 : 0.15) - t * sp) % 2300 + 2300) % 2300 - 190;
      const yy = 230 + ((h2 * 700 + t * (22 + h1 * 20)) % 700) + Math.sin(t * 2 + i) * 14;
      const c = [[COL.lead, COL.cin], [COL.pink, COL.och], [COL.malL, COL.cin], [COL.azuL, COL.lead]][i % 4];
      flower(ctx, xx, yy, front ? 1.0 : 0.75, c[0], c[1], t * (1 + h2) + i);
    };
    for (let i = 0; i < 16; i++) petal(i, false);
    // the apsara + her ribbon (tow line in her local coords)
    let towLine = null;
    const tie = E.inOutCubic(M.inv(5.4, 5.8, t)) * (1 - E.inOutCubic(M.inv(7.5, 7.9, t)));
    if (tie > 0.001) {
      const grip = PEL.pelican.toScreen(o, [118, -224]);
      const s = APS, ca = Math.cos(-arot), sa = Math.sin(-arot);
      const gl = [((grip[0] - ax) * ca - (grip[1] - ay) * sa) / s, ((grip[0] - ax) * sa + (grip[1] - ay) * ca) / s];
      const A = [40, 30];
      towLine = [];
      for (let i = 0; i <= 44; i++) {
        const u = i / 44, sFree = u * 640;
        const free = [A[0] - sFree * 0.94, A[1] - sFree * 0.34 + Math.sin(sFree * 0.012 - t * 3.2) * 40 * u];
        const taut = [M.lerp(A[0], gl[0], u) + Math.sin(u * Math.PI) * 30, M.lerp(A[1], gl[1], u) + Math.sin(u * Math.PI) * 40 + Math.sin(u * 14 - t * 9) * 6 * Math.sin(u * Math.PI)];
        towLine.push(M.mix2(free, taut, tie));
      }
    }
    drawApsara(ctx, ax, ay, t, { laugh, rot: arot, towLine });
    // the pelican
    const info = drawMuralPelican(ctx, o, t, towK);
    if (towLine) { // her ribbon tied to the handlebar, over the pelican
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(arot); ctx.scale(APS, APS);
      ribbon(ctx, towLine, 11, 7, COL.cin, COL.mal, t * 4, 0.04);
      ctx.restore();
      const g = PEL.pelican.toScreen(o, [118, -224]);
      paint(ctx, G.ellipse(g[0] + 4, g[1] - 4, 9, 6, 0.5, 12), COL.cin, { shade: false, lw: 1.6 });
    }
    // sweat drops while pedalling hard
    if (hard > 0.05 && t < 5.4) {
      const hc = PEL.pelican.toScreen(o, info.headCenter);
      for (let k = 0; k < 4; k++) {
        const p = (((t * 1.8 + k / 4) % 1) + 1) % 1;
        const dx = -30 - 110 * p, dy = -40 - 70 * p + 160 * p * p;
        const a = Math.atan2(-70 + 320 * p, -110);
        const d = G.spline([[0, -9], [5, 2], [0, 7], [-5, 2]], 4, true);
        paint(ctx, G.transform(d, hc[0] + dx, hc[1] + dy, 1 - p * 0.3, a - Math.PI / 2), '#e8f0ec', { shadeCol: 'rgba(80,130,170,', sw: 0.2, lw: 1.4 });
      }
    }
    for (let i = 0; i < 12; i++) petal(i + 40, true);
    // cartouches (榜题)
    cartouche(ctx, Math.min(ax + 300, 1790), ay - 110, ['汝既能飞', '何故骑车'], (t - 2.4) * 10, M.smooth(2.3, 2.5, t) * (1 - M.smooth(5.6, 5.9, t)));
    cartouche(ctx, 700, 190, ['骑手守则', '须骑行配送'], (t - 4.2) * 10, M.smooth(4.1, 4.3, t) * (1 - M.smooth(5.7, 6.0, t)));
    // aged plaster over everything, cave lamp falloff
    ctx.drawImage(S.aging, pan, 0, W, H, 0, 0, W, H);
    ctx.drawImage(S.vig, 0, 0);
  }

  PEL.scene({
    id: 'dunhuang',
    year: 750,
    place: '唐 · 敦煌莫高窟壁画',
    placeEn: 'Tang Dynasty · Mogao Caves, Dunhuang',
    fresh: 76,
    transitionIn: 'wipe',
    init() {
      S = {};
      PAN = [];
      let acc = 0;
      for (let i = 0; i <= 1200; i++) { const t = -1 + i * 0.01; PAN.push(acc); acc += (230 + 520 * tow(t)) * 0.01; }
      const p0 = PAN[40]; // t = -0.6 → pan 0
      for (let i = 0; i < PAN.length; i++) PAN[i] = PAN[i] - p0 + 20;
      S.mural = buildMural();
      S.aging = buildAging();
      S.paper = C.grain(120, 260, '#e6dbbd', 14, 3, 3);
      const v = C.make(W, H), vx = v.getContext('2d');
      C.vignette(vx, 0.55, '20,10,4', 0.5);
      const lg = vx.createLinearGradient(0, 0, 0, H);
      lg.addColorStop(0, 'rgba(255,190,110,0.06)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
      vx.fillStyle = lg; vx.fillRect(0, 0, W, H);
      S.vig = v;
    },
    render,
    cues: [
      { t: 1.2, sfx: 'swish', gain: 0.5 },
      { t: 2.4, sfx: 'pluck' },
      { t: 4.2, sfx: 'pluck', gain: 0.7 },
      { t: 5.4, sfx: 'chime' },
      { t: 6.0, sfx: 'whoosh' },
      { t: 7.2, sfx: 'bell' },
    ],
  });
})();
