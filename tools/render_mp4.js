// Deterministic MP4 render of the auto-played deck (frames by seeking the global timeline) + audio log.
// Usage: node tools/render_mp4.js <out.mp4> [fps=30] [width=1920] [fromT=0] [toT=end] [workers=3]
//   Writes frames to renders/frames_<name>/, the audio event log to <out>.audio.json,
//   encodes video with ffmpeg, then mixes audio with tools/mix_audio.py and muxes.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { execFileSync } = require('child_process');
const fs = require('fs'); const path = require('path');
const [out, fpsA = '30', wA = '1920', fromA = '0', toA = '', workersA = '3'] = process.argv.slice(2);
const fps = +fpsA, W = +wA, H = Math.round(W * 9 / 16);
const ROOT = path.resolve(__dirname, '..');
const name = path.basename(out, '.mp4');
const dir = path.join(ROOT, 'renders', 'frames_' + name);
const CHROME = process.env.CHROME_PATH;  // optional: path to a Chromium binary

async function page(b) {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.goto('http://127.0.0.1:8341/index.html?render', { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready.then(() => Deck.start()));
  return p;
}
(async () => {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ executablePath: CHROME });
  const p0 = await page(b);
  const total = await p0.evaluate(() => Deck.plan().total);
  const t0 = +fromA, t1 = toA ? Math.min(+toA, total) : total;
  const N = Math.round((t1 - t0) * fps);
  // audio log: one sequential pass with events (cheap: no screenshots)
  const log = await p0.evaluate(({ t0, t1, fps }) => {
    window.__audioLog = [];
    for (let T = Math.max(0, t0 - 0.05); T <= t1; T += 1 / fps) Deck.seekGlobal(T);
    return window.__audioLog;
  }, { t0, t1, fps });
  fs.writeFileSync(out + '.audio.json', JSON.stringify({ t0, t1, events: log }));
  await p0.close();
  // frames: K workers, each a contiguous chunk (sequential seeking inside a chunk keeps canvas state exact)
  const K = +workersA, chunk = Math.ceil(N / K);
  const started = Date.now();
  await Promise.all([...Array(K).keys()].map(async (w) => {
    const p = await page(b);
    const a = w * chunk, z = Math.min(N, a + chunk);
    if (a >= z) return;
    await p.evaluate((T) => Deck.seekGlobal(T), Math.max(0, t0 + a / fps - 0.05));
    for (let i = a; i < z; i++) {
      await p.evaluate((T) => Deck.seekGlobal(T), t0 + i / fps);
      await p.screenshot({ path: path.join(dir, `f${String(i).padStart(6, '0')}.jpg`), type: 'jpeg', quality: 92 });
      if (w === 0 && i % (fps * 10) === 0) console.log(`frame ${i}/${chunk} (worker 0) ${((Date.now() - started) / 1000).toFixed(0)} s`);
    }
    await p.close();
  }));
  await b.close();
  const vid = out.replace(/\.mp4$/, '.video.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%06d.jpg'),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', vid], { stdio: 'inherit' });
  const wav = out.replace(/\.mp4$/, '.wav');
  execFileSync((process.env.PYTHON || 'python3'), ['-I', path.join(ROOT, 'tools/mix_audio.py'), ROOT, out + '.audio.json', wav], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', vid, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
  fs.rmSync(vid); fs.rmSync(wav);
  console.log('done', out, N, 'frames', ((Date.now() - started) / 1000).toFixed(0), 's');
})().catch((e) => { console.error(e); process.exit(1); });
