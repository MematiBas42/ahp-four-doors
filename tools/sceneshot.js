// Scene-local frames + contact sheet.
// Usage: node tools/sceneshot.js <outdir> <sceneIndex> [step=0.5] [width=960]
//   Captures the scene from its entrance (prev scene underneath) to the end of its last beat (incl. holds),
//   every <step> seconds, then writes <outdir>/sheet.png (labelled grid) and prints beat boundaries.
//   Requires the static server: python3 -m http.server 8341 --bind 127.0.0.1 (in the project root).
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { execFileSync } = require('child_process');
const fs = require('fs');
const [out, si, step = '0.5', w = '960'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  for (const f of fs.readdirSync(out)) if (f.endsWith('.png')) fs.unlinkSync(`${out}/${f}`);
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const p = await b.newPage({ viewport: { width: +w, height: Math.round(+w * 9 / 16) } });
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); });
  await p.goto('http://127.0.0.1:8341/index.html?render', { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready.then(() => Deck.start()));
  const segs = await p.evaluate((si) => Deck.plan().segs.filter((s) => s.i === +si), si);
  if (!segs.length) { console.log('no such scene'); await b.close(); return; }
  const t0 = segs[0].start, t1 = segs[segs.length - 1].start + segs[segs.length - 1].play + segs[segs.length - 1].hold;
  console.log('beats (local s):', segs.map((s) => `b${s.b} ${(s.start - t0).toFixed(2)}→${(s.start - t0 + s.play).toFixed(2)} hold ${s.hold}`).join(' | '));
  // warm-up: seek a bit before the scene so the previous scene is mounted (entrance overlap)
  await p.evaluate((T) => Deck.seekGlobal(T), Math.max(0, t0 - 0.05));
  const frames = [];
  for (let T = t0; T <= t1 + 1e-6; T += +step) {
    await p.evaluate((T) => Deck.seekGlobal(T), T);
    const f = `${out}/f${String(Math.round((T - t0) * 100)).padStart(5, '0')}.png`;
    await p.screenshot({ path: f }); frames.push([f, (T - t0).toFixed(1)]);
  }
  if (errs.length) console.log('ERRORS\n' + [...new Set(errs)].slice(0, 8).join('\n'));
  await b.close();
  execFileSync('python3', ['-I', '-c', `
import sys,json
from PIL import Image, ImageDraw
fr=json.loads(sys.argv[1]); ims=[Image.open(f) for f,_ in fr]; w,h=ims[0].size; cols=4; sc=0.5
tw,th=int(w*sc),int(h*sc); rows=(len(ims)+cols-1)//cols
s=Image.new('RGB',(cols*tw,rows*(th+18)),'black'); d=ImageDraw.Draw(s)
for i,(im,(f,t)) in enumerate(zip(ims,fr)):
    x,y=(i%cols)*tw,(i//cols)*(th+18); s.paste(im.resize((tw,th)),(x,y+18)); d.text((x+4,y+3),'t='+t,fill='yellow')
s.save(sys.argv[2])`, JSON.stringify(frames), `${out}/sheet.png`]);
  console.log('frames', frames.length, '->', `${out}/sheet.png`);
})().catch((e) => { console.error(e.message); process.exit(1); });
