// Scene seams: frames around every scene entrance -> renders/seams/seam_<i>.png (one strip per transition).
// Usage: node tools/seams.js [fromScene=1] [toScene=11]
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { execFileSync } = require('child_process');
const fs = require('fs');
const [a = '1', z = '11'] = process.argv.slice(2);
const OUT = __dirname + '/../renders/seams';
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://127.0.0.1:8341/index.html?render');
  await p.evaluate(() => document.fonts.ready.then(() => Deck.start()));
  const segs = await p.evaluate(() => Deck.plan().segs);
  for (let i = +a; i <= +z; i++) {
    const s = segs.find((x) => x.i === i && x.b === 0); if (!s) continue;
    const ts = [-1.0, 0.0, 0.3, 0.6, 0.9, 1.3, 1.8, s.play].map((d) => s.start + d);
    // play forward from 2 s before so the previous scene is in its true final state
    for (let T = s.start - 2; T < s.start - 1.0; T += 0.25) await p.evaluate((T) => Deck.seekGlobal(T), T);
    const files = [];
    for (const T of ts) { await p.evaluate((T) => Deck.seekGlobal(T), T); const f = `${OUT}/_${i}_${files.length}.png`; await p.screenshot({ path: f }); files.push(f); }
    execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
fs=sys.argv[2:]; ims=[Image.open(f) for f in fs]; w,h=ims[0].size
s=Image.new('RGB',(w*4,h*2)); [s.paste(im,((k%4)*w,(k//4)*h)) for k,im in enumerate(ims)]; s.save(sys.argv[1])`, `${OUT}/seam_${i}.png`, ...files]);
    files.forEach((f) => fs.unlinkSync(f));
    console.log('seam', i, ts.map((t) => (t - s.start).toFixed(1)).join(','));
  }
  if (errs.length) console.log('ERRORS', [...new Set(errs)].join('\n'));
  await b.close();
})();
