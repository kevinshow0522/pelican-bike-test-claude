// Render still frames for review.
// node tools/preview.js --scene sumer --times 0,2.5,5,9.6 [--abs] [--out dir] [--scale 0.5] [--sheet]
// --scene loads only that scene (plus neighbours if --with-neighbours) ; times are LOCAL to scene unless --abs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const flag = (k) => args.includes('--' + k);
(async () => {
  const scene = opt('scene', null);
  const neighbours = flag('with-neighbours') || flag('abs');
  const outDir = opt('out', path.join(__dirname, '..', 'frames', 'preview'));
  const scale = parseFloat(opt('scale', '0.5'));
  const times = opt('times', '0,2,4,6,8').split(',').map(Number);
  fs.mkdirSync(outDir, { recursive: true });
  const port = process.env.PEL_PORT || 8123;
  const b = await chromium.launch({ args: ['--disable-web-security'] });
  const page = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  let only = '';
  if (scene && !neighbours) only = '&only=' + scene;
  await page.goto(`http://127.0.0.1:${port}/index.html?capture=1${only}`);
  await page.evaluate(() => PEL.ready);
  const files = [];
  for (const t of times) {
    const abs = await page.evaluate(([scene, t, isAbs]) => {
      let T = t;
      if (scene && !isAbs) { const s = PEL.slots.find((s) => s.id === scene); T = s.start + t; }
      PEL.renderAt(T);
      return T;
    }, [scene, t, flag('abs')]);
    const data = await page.evaluate((sc) => {
      const src = document.getElementById('c');
      const c = document.createElement('canvas');
      c.width = Math.round(1920 * sc); c.height = Math.round(1080 * sc);
      c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
      return c.toDataURL('image/png');
    }, scale);
    const f = path.join(outDir, `${scene || 'abs'}_${t.toFixed(2)}.png`);
    fs.writeFileSync(f, Buffer.from(data.split(',')[1], 'base64'));
    files.push(f);
  }
  if (flag('perf')) {
    const ms = await page.evaluate(([scene]) => {
      const s = PEL.slots.find((s) => s.id === scene) || PEL.slots[0];
      const N = 40, t0 = performance.now();
      for (let i = 0; i < N; i++) PEL.renderAt(s.start + 0.7 + (i / N) * (s.dur - 1.4));
      document.getElementById('c').getContext('2d').getImageData(0, 0, 1, 1);
      return ((performance.now() - t0) / N).toFixed(1);
    }, [scene]);
    console.log('avg ms/frame (excluding PNG encode):', ms);
  }
  if (flag('sheet') && files.length > 1) {
    // contact sheet via ImageMagick
    const { execSync } = require('child_process');
    const sheet = path.join(outDir, `${scene || 'abs'}_sheet.png`);
    execSync(`montage ${files.map((f) => `"${f}"`).join(' ')} -tile 2x -geometry +6+6 -background '#222' "${sheet}"`);
    console.log(sheet);
  } else files.forEach((f) => console.log(f));
  if (errors.length) console.log('PAGE ERRORS:\n' + [...new Set(errors)].join('\n'));
  await b.close();
})();
