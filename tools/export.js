// Export timeline + sound cues for the composer → music/cues.json
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(`http://127.0.0.1:${process.env.PEL_PORT || 8123}/index.html?capture=1`);
  await page.evaluate(() => PEL.ready);
  const data = await page.evaluate(() => ({
    timeline: PEL.slots.map((s) => ({ id: s.id, start: s.start, dur: s.dur, transitionIn: s.def.transitionIn || 'wipe', placeholder: !PEL.scenes.find((d) => d.id === s.id) })),
    cues: PEL.exportCues(),
    duration: PEL.DURATION,
  }));
  fs.writeFileSync(path.join(__dirname, '..', 'music', 'cues.json'), JSON.stringify(data, null, 1));
  console.log('scenes:', data.timeline.map((s) => s.id + (s.placeholder ? '(placeholder)' : '')).join(' '));
  console.log('cues:', data.cues.length, 'duration:', data.duration);
  await b.close();
})();
