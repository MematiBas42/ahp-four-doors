/* Audio: one-shot SFX + looping music beds with crossfade (Web Audio).
 * In render mode nothing plays; events are logged to window.__audioLog for offline mixing. */
(() => {
  const RENDER = new URLSearchParams(location.search).has('render');
  const SFX = ['screech', 'sparks', 'whoosh', 'thud', 'slam', 'stamp', 'splash', 'bubbles', 'flap', 'pop',
    'tick', 'whistle', 'crack', 'rise', 'drop', 'swell', 'scribble', 'rewind', 'click', 'boing', 'hum', 'shimmer'];
  const MUSIC = ['act1', 'act2', 'act3', 'end'];
  let ctx = null, master, musicBus, sfxBus, muted = false, curMusic = null, curName = null;
  const buf = {};
  window.__audioLog = [];

  async function load(name, dir) {
    if (buf[name] !== undefined) return buf[name];
    buf[name] = null;
    try {
      const r = await fetch(`assets/audio/${dir}/${name}.ogg`);
      if (!r.ok) return null;
      buf[name] = await ctx.decodeAudioData(await r.arrayBuffer());
    } catch (e) { buf[name] = null; }
    return buf[name];
  }
  function unlock() {
    if (RENDER || ctx) { if (ctx && ctx.state === 'suspended') ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.32; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.85; sfxBus.connect(master);
    SFX.forEach((n) => load(n, 'sfx')); MUSIC.forEach((n) => load(n, 'music'));
    if (curName) { const n = curName; curName = null; music(n); }
  }
  function sfx(name, o = {}) {
    if (RENDER) { window.__audioLog.push({ t: window.Deck.rclock, type: 'sfx', name, gain: o.gain ?? 1, rate: o.rate ?? 1 }); return; }
    if (!ctx || muted || (window.Deck && window.Deck.dir < 0)) return;
    const b = buf[name]; if (!b) return;
    const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = o.rate ?? 1;
    const g = ctx.createGain(); g.gain.value = o.gain ?? 1;
    s.connect(g); g.connect(sfxBus); s.start();
  }
  function music(name, T) {
    if (RENDER) { window.__audioLog.push({ t: T ?? window.Deck.rclock, type: 'music', name }); return; }
    if (name === curName) return;
    curName = name;
    if (!ctx) return;
    const t = ctx.currentTime;
    if (curMusic) { const m = curMusic; m.g.gain.setTargetAtTime(0, t, 0.8); setTimeout(() => m.s.stop(), 5000); curMusic = null; }
    if (!name) return;
    const start = () => {
      const b = buf[name]; if (!b || curName !== name) return;
      const s = ctx.createBufferSource(); s.buffer = b; s.loop = true;
      const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, 1.2);
      s.connect(g); g.connect(musicBus); s.start(); curMusic = { s, g };
    };
    buf[name] ? start() : load(name, 'music').then(start);
  }
  function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.9; }
  window.Audio2 = { unlock, sfx, music, toggleMute };
})();
