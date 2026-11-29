# 《鹈鹕骑车六千年》 Scene Production Guide

A ~2:45 film, 1920×1080, drawn 100% in code (HTML Canvas 2D), rendered frame-by-frame to MP4.
No image files, no external assets, no network. Everything you draw is procedural.

## The story (shared by every scene)
Around 4000 BC a cave-dweller paints a fish on a rock wall — that painting is an **order: 鱼 ×1**.
A pelican, the world's first delivery rider (外卖骑手), scoops up a fish and sets off on a bicycle.
It then rides through 6,000 years of art history. In every era it gets **delayed by a small, witty
interaction with that era's people/art**, and the fish in its pouch gets less fresh. In 2026 it finally
delivers to a museum… where the original cave painting hangs; the painted caveman reaches out, takes the
(now fossilised) fish and paints a 4-star review on the rock: "鱼有点不新鲜". Running motifs:
- The **bike bell "叮铃"** rings once in every scene (add a `bell` cue).
- The **fish in the pouch** (its tail sticks out of the beak tip). It is the parcel. Never lose it for good.
- **Delivery-rider culture** jokes: 在路上了 / 马上到 / 超时 / 好评 — light touch, not every scene.
- Humor is **deadpan and logical**: the gag should come out of the era's real history/art conventions.

## THE QUALITY BAR (most important)
The client's words: **"整个场景要细节精美，场景精美，并且鹈鹕和场景风格的融合度接近完美"** —
every scene must be exquisitely detailed and beautiful, and the pelican must blend with the scene's
art style *near-perfectly*.

That means:
1. **The pelican is re-made in the era's medium**, never a clean cartoon pasted on a background.
   Mosaic → it is made of tesserae with grout. Black-figure → black slip with incised lines showing clay.
   Embroidery → laid wool threads + stem-stitch outlines. Woodblock → flat inks, keyline, wood grain,
   bokashi gradients, slight misregistration. Pointillism → dots. Pixel → pixels in the scene palette.
   Same palette, same line quality, same texture, same lighting, same "imperfections" as the scene.
   The viewer should believe the original artist painted the pelican.
2. **Materials**: surfaces need real texture: plaster cracks & flaking, paper fibres & foxing, linen weave,
   silk ageing, stone grain, gold leaf glints, film grain. Build heavy textures once in `init()` (offscreen
   canvases) and reuse them every frame.
3. **Detail & authenticity**: populate scenes with era-correct elements, compositions and conventions
   (registers, borders, cartouches, inscriptions, seals, ornaments). Do research from memory of the real
   artworks; get the iconography right. Avoid empty backgrounds.
4. **Life**: secondary motion everywhere — clouds drifting, ribbons fluttering, figures reacting, subtle
   camera moves, parallax. The gag must *read* clearly at a glance (clear staging, clear silhouettes, timing).
5. **Polish**: anti-aliasing is fine, but nothing should look like default vector clip-art. Check crops at
   100% scale. Fix any z-order bugs, popping, flicker, or misaligned parts.

## Technical contract

### Files
- You own only your scene files: `src/scenes/<id>.js`. **Do not edit** `src/core.js`, `src/pelican.js`,
  `src/main.js`, `index.html`, or other scenes. If you find a bug in shared code, work around it locally and
  mention it in your final report.
- Each file calls `PEL.scene({...})` once.

```js
PEL.scene({
  id: 'sumer',                 // must match the timeline id
  year: -2600,                 // HUD year (negative = BC)
  place: '苏美尔 · 乌尔军旗',     // HUD title (Chinese)
  placeEn: 'Sumer · Standard of Ur',
  fresh: 97,                   // fish freshness shown in the HUD pill (number % or a string)
  hudDark: false,              // true if your background is light (HUD switches to dark text)
  transitionIn: 'wipe',        // how THIS scene enters: wipe|fade|flash|iris|irisIn|pixel|tv|ink|cut
  init(env) { /* build textures/caches once. env = {W,H,rng} */ },
  render(ctx, t) { /* draw the full 1920x1080 frame for LOCAL time t */ },
  cues: [ { t: 3.6, sfx: 'chisel' }, ... ],   // LOCAL times of sound effects (see list below)
});
```
- Scene length: **4 bars = 9.6 s** (tempo 100 BPM, beat = 0.6 s, bar = 2.4 s). Place important actions on
  beats where possible (t = 0.6·k) — the music will hit them.
- `render(ctx, t)` is called with LOCAL time `t` that ranges from about **−0.6 to 10.2** (scenes overlap
  during the 1-second transitions). Always paint the whole frame (opaque).
- **Purity**: render must be a pure function of `t`. No state carried between frames, no `Math.random()`
  in render. Use `PEL.rng(seed)` (create inside render with a fixed seed when needed), `PEL.hash(x,y,z)`,
  `PEL.noise`, `PEL.fbm`. Particles = analytic functions of t.
- **Performance**: aim for ≤ 60 ms per frame (`--perf` flag below). Cache static layers in `init`.
  getImageData per frame only on small regions.
- Always leave the context clean (save/restore). The engine resets transforms between scenes.

### The anchor rule (makes the transitions magical)
Transitions wipe across the screen **through the pelican**: half of it in the old era's style, half in the
new. So at the scene boundaries the pelican must be in exactly the same place and pose in every scene:
- For local `t ∈ [−0.6, 0.7]` and `t ∈ [8.9, 10.2]`: draw the pelican at `PEL.ANCHOR` (x=820, y=840
  ground line, scale 1), facing right, `crank = PEL.crankAt(this.start + t)` (pass `tAbs: this.start + t`),
  normal open eye, fish in pouch, wing on the handlebar, bike of normal size (variant types allowed).
- The ground line of your scene at those moments should be near y = 840 under the wheels.
- Between those windows you are free: stop the bike, move the camera, zoom, change pose, etc. Ease back
  to the anchor by t = 8.9. (If you stop pedalling for a while, the crank will be out of phase with the
  global crank. Fix: hold still for a multiple of 1.2 s, or blend `crank` back smoothly before 8.9.)
- The world scrolls past the pelican (parallax) to suggest it is riding; wheels spin via the rig.

### HUD (drawn by the engine on top of your scene)
- From local t≈0.45 to ≈4.2 the engine shows the year/place card at the **bottom-left (≈900×330 px)**, a
  progress rail at the bottom-right (≈600×60 px), and the "鱼的新鲜度" pill at the **top-right
  (≈420×70 px)**. Don't put critical gag content there in that time window.

### The pelican rig — `src/pelican.js`
```js
const info = PEL.pelican.draw(ctx, opts, style);   // draw; returns info (key points)
const { parts, info } = PEL.pelican.parts(opts);   // just geometry, in rig-local coords
PEL.pelican.toScreen(opts, [x,y])                   // rig-local point → screen
```
Rig-local coordinates: ground y=0, up is −y, facing right, the whole bike+bird is ~430 px wide and ~470 px
tall at scale 1 (wheels touch y=0 from x≈−200 to x≈200, head/beak top ≈ y −420, beak tip ≈ x +290).

`opts`: `x, y, s` (placement; default = PEL.ANCHOR), `flip`, `rot`,
`tAbs` (absolute time → crank) or `crank` (radians), `wheel` (radians, default from crank),
`bike`: `'safety' | 'penny' | 'stone' | 'solid' | 'ebike'`, `spokes` (count), `box` (delivery box),
`lean` (body tilt, radians), `neck` (0..1 stretch), `headTilt` (radians), `beakOpen` (0..1),
`pouch` (0..1 sag), `fish` (`null|'fresh'|...` any truthy shows a fish; colour via palette `fish`),
`eye`: `'open'|'closed'|'happy'|'half'|'wide'|'angry'|'roll'`, `look: [dx,dy]` (−1..1), `blink` (0..1),
`wing` (0..1 raise the near wing from the handlebar), `wingWave` (phase), `hand: [x,y]` (explicit rig-local
target for the wing's wrist, e.g. to grab something), `footDown` (0..1), `bell` (0..1 bell wiggle),
**Anatomy rule: a bird has no hand.** The whole near wing swings forward from the shoulder and lies over
the handlebar; nothing stays folded on the flank. The rig emits ONE `wing` outline (a complete wing shape,
scalloped trailing edge), ONE `wingtip` (black primaries past the bar), 3× `featherLine` (covert rows along
the wing). `info.wingAxis = [root, tip]` lets a scene lay out its own wing patterns along the wing.
Never draw a separate arm, fingers or a hand.
`helmet`: `'delivery'|'space'|'wreath'`.

`info` returns rig-local points: `headCenter, beakTip, pouchCenter, eye, hand, fishBody, fishTail, bike`.

`parts`: ordered back→front list of `{role, pts:[[x,y],...], fill:true | line:true, w, closed, alpha}`.
Roles: `thighFar legFar footFar crankFar pedalFar tire rim spoke hub disc discLine rack box boxLid boxLogo
frame wood battery light chain chainring saddle bar neck tail body bodyShade leg thigh foot wing wingtip
featherLine crank pedal bell fish pouch pouchLine crest head helmet helmetStripe helmetVisor beak beakLine
beakTip eyeWhite pupil glint lid eyeLine leaf glass glassRim`.

`style` for `draw()`: `palette` (role→colour overrides), `outline` (colour) + `outlineW`, `outlineLines`
(also outline stroked lines), `wobble` (px hand-drawn jitter) + `boil` (seed; change it ~8×/s for line
boil) + `wobbleFreq`, `lineScale`, `only`/`skip` (role lists), `fillOverride` (one colour = silhouette),
`alpha`, and `partHook(ctx, part, color, pts) => true` to draw any part yourself (it is called inside the
rig's transform, so pts are in rig-local coords).

**For true style fusion you will usually write your own renderer over `parts()`**: e.g. fill each part
with tesserae, hatch it, stitch it, sample dots from it, render to a low-res canvas, add incised lines,
add bokashi gradients, etc. You may also redraw/replace specific parts (e.g. Egyptian eye, dharma-wheel
spokes, sun-disc wheels) as long as the overall silhouette & pose stay recognisably the same pelican.

### Helpers in `src/core.js` (namespace `PEL`)
- `PEL.M`: `clamp lerp inv smooth mix2 keys(t, [[t0,v0],[t1,v1],...], ease) pulse(t,c,w) TAU`
- `PEL.E`: easings `linear inQuad outQuad inOutQuad inCubic outCubic inOutCubic inOutSine outBack inBack outElastic outBounce`
- `PEL.G`: geometry on point arrays: `ellipse circle cubic quad spline(ctrl,n,closed) tube(line,w) transform rotAround bounds resample length partial(pts,k) wobble pointInPoly`
- `PEL.C`: canvas: `make(w,h) path fill stroke brush(ctx,line,width,color,{taper,seed,rough}) grain(w,h,base,amount,seed,scale) noiseOverlay(ctx,t,alpha,comp) vignette(ctx,strength,color,inner)`
- `PEL.T`: text: `draw(ctx,str,x,y,{size,font,weight,color,align,base,alpha,stroke,strokeW,shadow,spacing}) vertical(...) typed(str,t,t0,cps)`; fonts (`font:` key) → `serif` Noto Serif SC (400/700/900), `brush` Ma Shan Zheng (楷/行书 brush), `cang` Long Cang (草书-ish), `fun` ZCOOL KuaiLe (playful), `bold` ZCOOL QingKe HuangYou (heavy display), `pixel` Press Start 2P (Latin only), `sans` WenQuanYi Zen Hei. You may also use generic CSS fonts like `serif`/`monospace` for Latin/Greek text.
- `PEL.rng(seed)` (with `.range .int .pick .gauss`), `PEL.hash`, `PEL.noise(x,y,seed)`, `PEL.fbm(x,y,oct,seed)`
- `PEL.ANCHOR`, `PEL.crankAt(tAbs)`, `PEL.BEAT`, `PEL.BAR`, `PEL.W`, `PEL.H`, `PEL.roundRect(ctx,x,y,w,h,r)`
- Inside `render`, `this.start` is the scene's absolute start time.

### Sound cue names (`cues`) — the composer will synthesize these at your times
`bell` (bike bell, once per scene!) · `whoosh` · `swish` · `pop` · `boing` · `slide_up` · `slide_down` ·
`thud` · `crash` (many small pieces) · `clang` · `chisel` · `scratch` (pen/quill) · `stamp` (seal/thump) ·
`splash` · `wave` · `coin` · `jump8` · `stomp8` · `powerup8` · `whistle` · `buzz` (flies) · `beep`
(Apollo Quindar tone) · `static` · `ding` (phone notification) · `chime` · `sparkle` · `gong` · `pluck` ·
`arrow` (arrow flight) · `thunk` (arrow hits) · `honk` (pelican) · `ooh` (small crowd) · `cheer` ·
`flap` · `sip` · `rocket`. Add optional `{ t, sfx, gain: 0.5 }`.

### Previewing (you can SEE your frames with the Read tool)
A static server already runs on http://127.0.0.1:8123 (if not: `python3 tools/server.py 8123 &`).
```bash
cd /home/user/pelican
node tools/preview.js --scene <id> --times 0.8,2.4,4.8,7.2,9.0 --scale 0.5 --sheet   # contact sheet
node tools/preview.js --scene <id> --times 4.8 --scale 1                              # one full-res frame
node tools/preview.js --scene <id> --times 1 --perf                                   # ms per frame
node tools/preview.js --abs --times 24.0,24.2 --scale 0.5    # absolute time (whole film, all scenes)
```
Output PNGs go to `frames/preview/` (use `--out <dir>` to use your own folder, recommended:
`frames/<id>/`). Look at them with the Read tool. Iterate many times: a scene is not done until a
critical art director would be happy with every frame. Check: anchor frames at t≈0 and t≈9.6,
the gag beats, full-res crops of the pelican, and transitions (with `--abs`, around the boundary).
Page errors are printed after the file list — fix them all.

## Scene list (absolute order; 100 BPM; each 4 bars = 9.6 s unless noted)
| id | era | absolute start (s) |
|---|---|---|
| cave (6 bars) | c. 4000 BC rock art | 0.0 |
| sumer | 2600 BC Standard of Ur | 14.4 |
| egypt | 1250 BC tomb painting | 24.0 |
| greece | 520 BC black-figure amphora | 33.6 |
| pompeii | AD 79 Pompeii fresco | 43.2 |
| dunhuang | AD 750 Dunhuang murals | 52.8 |
| bayeux | 1066 Bayeux Tapestry | 62.4 |
| baimiao | 1085 Northern Song baimiao fine-line drawing (Li Gonglin) | 72.0 |
| song | 1113 千里江山图 blue-green landscape | 81.6 |
| shuimo | 1200 Southern Song ink-wash landscape (Ma Yuan / Xia Gui) | 91.2 |
| gothic | 1320 Gothic illuminated manuscript | 100.8 |
| porcelain | 1420 Ming blue-and-white porcelain | 110.4 |
| davinci | 1490 Leonardo's notebooks | 120.0 |
| persian | 1590 Persian miniature | 129.6 |
| dutch | 1650 Dutch still life | 139.2 |
| shadow | 1780 Chinese shadow puppetry | 148.8 |
| hokusai | 1831 The Great Wave | 158.4 |
| seurat | 1884 La Grande Jatte | 168.0 |
| vangogh | 1889 The Starry Night | 177.6 |
| nouveau | 1896 Art Nouveau bicycle poster | 187.2 |
| cubism | 1912 Analytic Cubism | 196.8 |
| silent | 1925 silent film | 206.4 |
| surreal | 1931 Surrealism (melting clocks) | 216.0 |
| ink | 1935 Qi Baishi ink freehand | 225.6 |
| popart | 1963 Pop Art comic | 235.2 |
| moon | 1969 Apollo TV broadcast | 244.8 |
| pixel | 1987 8-bit game | 254.4 |
| app | 2025 delivery app | 264.0 |
| museum (6 bars) | 2026 museum - delivery | 273.6 |
| finale | Mars order + end card | 288.0 |

Film ends at 297.6 s (+1.8 s tail).

**Transitions (new):** every boundary now uses one engine transition, a 2.0 s soft organic seam that sweeps right→left ('one continuous take'), centred on the boundary. Scenes are therefore rendered for local t in [−1.0, dur+1.0]: make sure render() is safe there (use positive modulo ((x % 1) + 1) % 1, never negative radii). The anchor rule still applies at t in [−0.6, 0.7] and [8.9, 10.2].

Fish freshness by scene: cave 100 · sumer 97 · egypt 91 · greece 84 · pompeii 80 · dunhuang 76 · bayeux 68 · baimiao 64 · song 60 · shuimo 58 · gothic 55 · porcelain 52 · davinci 49 · persian 46 · dutch 43 · shadow 40 · hokusai 37 · seurat 24 · vangogh 21 · nouveau 18 · cubism 13 · silent 9 · surreal 8 · ink 7 · popart 6 · moon 3 · pixel 1 · app '0.01%' · museum '已化石'.
