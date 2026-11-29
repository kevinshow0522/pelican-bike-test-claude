// Render the film to MP4: parallel workers each render a frame range into a segment, then concat + mux audio.
// node tools/render.js [--fps 30] [--workers 3] [--from 0] [--to <sec>] [--out out/film.mp4] [--audio music/score.wav] [--crf 16]
const { chromium } = require('playwright');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.join(__dirname, '..');
const fps = +opt('fps', 30), workers = +opt('workers', 3), crf = opt('crf', '16');
const out = path.resolve(ROOT, opt('out', 'out/film.mp4'));
const audio = opt('audio', 'music/score.wav');
const port = process.env.PEL_PORT || 8123;

async function renderRange(id, f0, f1, segPath) {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/index.html?capture=1`);
  await page.evaluate(() => PEL.ready);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-pix_fmt', 'yuv420p', '-tune', 'animation', segPath], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    const b64 = await page.evaluate((t) => { PEL.renderAt(t); return document.getElementById('c').toDataURL('image/png').slice(22); }, f / fps);
    const buf = Buffer.from(b64, 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - f0) % 150 === 0) console.log(`[w${id}] frame ${f}/${f1} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await b.close();
  if (errs.length) console.log(`[w${id}] page errors:`, [...new Set(errs)].slice(0, 5));
}

(async () => {
  const dur = await (async () => {
    const b = await chromium.launch(); const p = await b.newPage();
    await p.goto(`http://127.0.0.1:${port}/index.html?capture=1`); await p.evaluate(() => PEL.ready);
    const d = await p.evaluate(() => PEL.DURATION); await b.close(); return d;
  })();
  const from = +opt('from', 0), to = +opt('to', dur);
  const F0 = Math.round(from * fps), F1 = Math.round(to * fps);
  const tmp = path.join(ROOT, 'out', 'segs');
  fs.mkdirSync(tmp, { recursive: true });
  const per = Math.ceil((F1 - F0) / workers);
  const segs = [];
  const jobs = [];
  for (let w = 0; w < workers; w++) {
    const a = F0 + w * per, b = Math.min(F1, a + per);
    if (a >= b) break;
    const seg = path.join(tmp, `seg_${w}.mp4`);
    segs.push(seg);
    jobs.push(renderRange(w, a, b, seg));
  }
  const T = Date.now();
  await Promise.all(jobs);
  console.log(`frames done in ${((Date.now() - T) / 1000).toFixed(0)}s`);
  const list = path.join(tmp, 'list.txt');
  fs.writeFileSync(list, segs.map((s) => `file '${s}'`).join('\n'));
  const silent = out.replace(/\.mp4$/, '_video.mp4');
  execSync(`ffmpeg -y -loglevel error -f concat -safe 0 -i "${list}" -c copy "${silent}"`);
  if (audio && fs.existsSync(path.resolve(ROOT, audio))) {
    execSync(`ffmpeg -y -loglevel error -i "${silent}" -ss ${from} -t ${to - from} -i "${path.resolve(ROOT, audio)}" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart "${out}"`);
  } else fs.copyFileSync(silent, out);
  console.log('wrote', out);
})();
