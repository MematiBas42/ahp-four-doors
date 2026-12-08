// Render-mode screenshots: node tools/shot.js <outdir> <t1,t2,...> [w]
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const [out, times, w = '960'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const p = await b.newPage({ viewport: { width: +w, height: Math.round(+w * 9 / 16) } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://127.0.0.1:8341/index.html?render', { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready.then(() => Deck.start()));
  const plan = await p.evaluate(() => { const pl = Deck.plan(); return { total: pl.total, segs: pl.segs.map(s => [s.i, s.b, +s.start.toFixed(2), +s.play.toFixed(2), s.hold]) }; });
  if (times === 'plan') { console.log(JSON.stringify(plan)); await b.close(); return; }
  // step forward through time so canvas/state is consistent (seek is deterministic anyway)
  for (const T of times.split(',').map(Number)) {
    await p.evaluate((T) => Deck.seekGlobal(T), T);
    await p.screenshot({ path: `${out}/t${String(T.toFixed(2)).padStart(7, '0')}.png` });
  }
  if (errs.length) console.log('ERRORS', errs.slice(0, 5).join('\n'));
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
