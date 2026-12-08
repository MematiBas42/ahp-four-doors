/* ME341 AHP deck engine — beat-driven scenes on a fixed 1920x1080 stage.
 *
 * Scene contract (scenes/sNN_*.js):
 *   Deck.scene({
 *     id, title, speaker, music, hud: 'light'|'dark',
 *     notes: [string per beat],            // beat 0 = after entrance
 *     holds: [seconds per beat]            // only used by auto/render mode (default 3)
 *     build(root, k) -> { tl, ambient?(t, k), dispose?() }
 *   })
 *   tl: paused GSAP timeline. Labels 'b0','b1',... mark the END of each beat.
 *       0 -> 'b0' is the entrance (the transition from the previous scene happens here).
 *   ambient(t): called every frame with seconds since the scene was entered (deterministic).
 *   Sounds: tl.call(k.sfx('slam'), null, time)  — fires only when playing forward.
 */
(() => {
  const W = 1920, H = 1080;
  const defs = [];
  const qs = new URLSearchParams(location.search);
  const RENDER = qs.has('render');
  if (RENDER) document.documentElement.classList.add('render');
  const stage = document.getElementById('stage');
  const layer = document.getElementById('scenes');
  const hud = { n: document.getElementById('hud-n'), src: document.getElementById('hud-src'),
                notes: document.getElementById('notes'), bar: document.getElementById('hud-bar') };
  let cur = null, prev = null, dir = 1, clock0 = performance.now() / 1000;
  const chan = 'BroadcastChannel' in window ? new BroadcastChannel('me341-deck') : null;

  // ---------- stage fit
  function fit() {
    const s = Math.min(innerWidth / W, innerHeight / H);
    stage.style.transform = `translate(${(innerWidth - W * s) / 2}px, ${(innerHeight - H * s) / 2}px) scale(${s})`;
    Deck.scale = s;
  }
  addEventListener('resize', fit);

  // ---------- seeded RNG
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ---------- kit passed to scenes
  function makeKit(root, def) {
    const k = {
      W, H, gsap, rng,
      $: (s) => root.querySelector(s),
      $$: (s) => [...root.querySelectorAll(s)],
      el(tag, cls, parent = root, html = '') {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (html) e.innerHTML = html;
        parent.appendChild(e);
        return e;
      },
      svg(markup, parent = root, cls = '') {
        const d = document.createElement('div');
        d.className = 'svgwrap ' + cls;
        d.innerHTML = markup.trim(); // markup comes only from our own scene files
        parent.appendChild(d);
        return d.firstElementChild;
      },
      img: (name) => `assets/img/${name}`,
      sfx: (name, o = {}) => () => Audio2.sfx(name, o),
      // source/hud callbacks are re-derived from timeline time (see deriveHud), so they survive seeking backwards
      source: (text) => { const f = () => {}; f.__src = text; return f; },
      hud: (mode) => { const f = () => {}; f.__hud = mode; return f; },
      // step tracker marker (0 = hidden, 1..6 = active step, 7 = all done); also re-derived from timeline time
      step: (n) => { const f = () => {}; f.__step = n; return f; },
      canvas(parent = root, cls = 'fx') {
        const c = document.createElement('canvas');
        c.width = W; c.height = H; c.className = cls;
        parent.appendChild(c);
        return c;
      },
      // split text of an element into word/char spans (keeps spaces)
      split(elm, mode = 'chars') {
        const text = elm.textContent; elm.textContent = '';
        const out = [];
        for (const w of text.split(/(\s+)/)) {
          if (/^\s+$/.test(w)) { elm.appendChild(document.createTextNode(w)); continue; }
          const ws = document.createElement('span'); ws.className = 'w'; elm.appendChild(ws);
          if (mode === 'words') { ws.textContent = w; out.push(ws); continue; }
          for (const ch of w) { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; ws.appendChild(c); out.push(c); }
        }
        return out;
      },
      // stage-space rect of an element (unscaled 1920x1080 coordinates)
      rect(elm) {
        const r = elm.getBoundingClientRect(), s = stage.getBoundingClientRect(), f = W / s.width;
        return { x: (r.left - s.left) * f, y: (r.top - s.top) * f, w: r.width * f, h: r.height * f };
      },
    };
    return k;
  }

  // ---------- step tracker (top right): which AHP step we are in
  const STEPS = ['Hierarchy', 'Compare', 'Weights', 'Consistency', 'Score', 'TOPSIS check'];
  const stepsEl = document.getElementById('steps');
  if (stepsEl) STEPS.forEach((n, i) => { const e = document.createElement('span'); e.className = 'st'; e.innerHTML = `<i>${i + 1}</i>${n}`; stepsEl.appendChild(e); });
  let shownStep = -1;
  function setStep(n) {
    if (!stepsEl || n === shownStep) return;
    shownStep = n;
    stepsEl.classList.toggle('on', n > 0);
    [...stepsEl.children].forEach((e, i) => { e.classList.toggle('done', i + 1 < n); e.classList.toggle('cur', i + 1 === n); });
  }

  let shownSrc = null;
  function setSource(t) {
    if (t === shownSrc) return;
    shownSrc = t;
    hud.src.classList.remove('on');
    if (!t) { if (RENDER) hud.src.textContent = ''; return; }
    if (RENDER) { hud.src.textContent = t; hud.src.classList.add('on'); return; }
    setTimeout(() => { if (shownSrc === t) { hud.src.textContent = t; hud.src.classList.add('on'); } }, 160);
  }
  // HUD source line + HUD colour = last marker callback at or before the current timeline time
  function deriveHud(s) {
    if (!s) return;
    if (!s.marks) {
      const abs = (c) => { let x = c.startTime(), p = c.parent; while (p && p !== s.tl) { x = p.startTime() + x / (p.timeScale() || 1); p = p.parent; } return x; };
      s.marks = s.tl.getChildren(true, true, false).filter((c) => c.vars && c.vars.onComplete && (c.vars.onComplete.__src !== undefined || c.vars.onComplete.__hud || c.vars.onComplete.__step !== undefined))
        .map((c) => ({ t: abs(c), src: c.vars.onComplete.__src, hud: c.vars.onComplete.__hud, step: c.vars.onComplete.__step })).sort((a, b) => a.t - b.t);
    }
    const tt = s.tl.time() + 1e-4;
    let src = '', mode = s.def.hud || 'dark', step = s.def.step ?? 0;
    for (const m of s.marks) { if (m.t > tt) break; if (m.src !== undefined) src = m.src; if (m.hud) mode = m.hud; if (m.step !== undefined) step = m.step; }
    setSource(src);
    setStep(step);
    stage.dataset.hud = mode;
  }

  // ---------- scene lifecycle
  function mount(i) {
    const def = defs[i];
    const root = document.createElement('section');
    root.className = 'scene s-' + def.id;
    layer.appendChild(root);
    const k = makeKit(root, def);
    const inst = def.build(root, k) || {};
    const tl = inst.tl || gsap.timeline({ paused: true });
    tl.pause();
    const labels = Object.keys(tl.labels).filter((l) => /^b\d+$/.test(l)).sort((a, b) => a.slice(1) - b.slice(1));
    return { i, def, root, k, inst, tl, labels, beat: -1, t0: now() };
  }
  function unmount(s) {
    if (!s) return;
    s.tl.kill(); s.inst.dispose && s.inst.dispose();
    s.root.remove();
  }
  const now = () => (RENDER ? Deck.rclock : performance.now() / 1000);

  function enter(i, atEnd = false) {
    if (i < 0 || i >= defs.length) return;
    if (prev) unmount(prev);
    prev = cur;
    cur = mount(i);
    stage.dataset.hud = cur.def.hud || 'dark';
    setSource('');
    Audio2.music(cur.def.music);
    if (atEnd) {
      unmount(prev); prev = null;
      cur.beat = cur.labels.length - 1;
      cur.tl.seek(cur.labels[cur.beat] || cur.tl.duration(), true);
      sync();
      return;
    }
    cur.beat = 0;
    const p = prev;
    cur.tw = cur.tl.tweenTo('b0', { ease: 'none', onComplete: () => { if (p && p === prev) { unmount(prev); prev = null; } } });
    sync();
  }

  function next() {
    dir = 1;
    if (!cur) return enter(0);
    if (cur.tw && cur.tw.isActive()) { cur.tw.timeScale(3); return; } // impatient click: finish the beat 3x faster
    if (cur.beat < cur.labels.length - 1) {
      cur.beat++;
      cur.tw = cur.tl.tweenTo(cur.labels[cur.beat], { ease: 'none' });
      sync();
    } else enter(cur.i + 1);
  }
  function back() {
    dir = -1;
    if (!cur) return;
    if (cur.beat > 0) {
      cur.beat--;
      cur.tw = cur.tl.tweenTo(cur.labels[cur.beat], { ease: 'none' });
      cur.tw.timeScale(2.4);
      sync();
    } else if (cur.i > 0) enter(cur.i - 1, true);
  }
  function go(i, beat = 0) {
    dir = 1;
    if (prev) { unmount(prev); prev = null; }
    unmount(cur); cur = null;
    cur = mount(i);
    stage.dataset.hud = cur.def.hud || 'dark';
    Audio2.music(cur.def.music);
    cur.beat = Math.min(beat, cur.labels.length - 1);
    cur.tl.seek(cur.labels[cur.beat], true);
    sync();
  }

  function sync() {
    if (!cur) return;
    hud.n.textContent = String(cur.i).padStart(2, '0') + ' / ' + String(defs.length - 1).padStart(2, '0');
    hud.bar.style.setProperty('--p', (cur.i + (cur.beat + 1) / Math.max(1, cur.labels.length)) / defs.length);
    const note = (cur.def.notes || [])[cur.beat] || '';
    hud.notes.innerHTML = `<b>${cur.def.speaker || ''} · ${cur.def.title} · beat ${cur.beat}</b>${note}`;
    if (!RENDER) history.replaceState(null, '', `#${cur.i}.${cur.beat}`);
    if (chan) chan.postMessage({ type: 'state', i: cur.i, beat: cur.beat, n: defs.length, title: cur.def.title,
      speaker: cur.def.speaker, note, nextNote: (cur.def.notes || [])[cur.beat + 1] || (defs[cur.i + 1] ? '→ ' + defs[cur.i + 1].title : 'end'),
      t0: clock0 });
  }

  // ---------- ambient ticker
  gsap.ticker.add(() => {
    if (RENDER) return;
    deriveHud(cur);
    const t = now();
    if (prev && prev.inst.ambient) prev.inst.ambient(t - prev.t0, prev.k);
    if (cur && cur.inst.ambient) cur.inst.ambient(t - cur.t0, cur.k);
  });

  // ---------- keys
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const key = e.key;
    if (['ArrowRight', ' ', 'PageDown', 'Enter'].includes(key)) { e.preventDefault(); Audio2.unlock(); next(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(key)) { e.preventDefault(); back(); }
    else if (key === 'n' || key === 'N') document.body.classList.toggle('show-notes');
    else if (key === 'f' || key === 'F') (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
    else if (key === 'b' || key === 'B') document.body.classList.toggle('black');
    else if (key === 'm' || key === 'M') Audio2.toggleMute();
    else if (key === 'p' || key === 'P') window.open('presenter.html', 'me341-presenter', 'width=1100,height=700');
    else if (key === 'g' || key === 'G') { const v = prompt('Scene number'); if (v !== null && !isNaN(+v)) go(+v); }
  });
  stage.addEventListener('click', () => { Audio2.unlock(); next(); });
  if (chan) chan.onmessage = (m) => { const d = m.data; if (d.type === 'cmd') ({ next, back, sync })[d.cmd]?.(); if (d.type === 'hello') sync(); };

  // ---------- render / auto mode: deterministic global timeline
  function plan() {
    const segs = []; let t = 0;
    defs.forEach((def, i) => {
      const nb = def._nb;
      for (let b = 0; b < nb; b++) {
        segs.push({ i, b, start: t, play: def._dur[b], hold: (def.holds || [])[b] ?? 3 });
        t += def._dur[b] + ((def.holds || [])[b] ?? 3);
      }
    });
    return { segs, total: t };
  }
  const Deck = {
    W, H, scale: 1, rclock: 0, defs, RENDER,
    get dir() { return dir; },
    scene(def) { defs.push(def); },
    start() {
      fit();
      // measure beat durations once (needed for render plan)
      defs.forEach((def, i) => {
        const s = mount(i);
        def._nb = s.labels.length;
        def._dur = s.labels.map((l, b) => s.tl.labels[l] - (b ? s.tl.labels[s.labels[b - 1]] : 0));
        unmount(s);
      });
      if (RENDER) return;
      const m = location.hash.match(/^#(\d+)\.(\d+)$/);
      if (m) go(+m[1], +m[2]); else enter(0);
    },
    next, back, go,
    plan,
    // Seek the whole show to global time T (render mode). Mounts scenes as needed.
    seekGlobal(T) {
      const { segs } = plan();
      let seg = segs[0];
      for (const s of segs) if (s.start <= T) seg = s; else break;
      Deck.rclock = T;
      if (!cur || cur.i !== seg.i) {
        // keep previous scene under the new one during its entrance
        if (prev) unmount(prev);
        prev = cur; cur = mount(seg.i); cur.t0 = segs.find((s) => s.i === seg.i).start;
        stage.dataset.hud = cur.def.hud || 'dark';
        Audio2.music(cur.def.music, T);
      }
      const local = (seg.b ? cur.tl.labels[cur.labels[seg.b - 1]] : 0) + Math.min(T - seg.start, seg.play);
      cur.beat = seg.b;
      cur.tl.seek(local, false);
      if (seg.b > 0 && prev) { unmount(prev); prev = null; }
      if (prev && prev.inst.ambient) prev.inst.ambient(T - prev.t0, prev.k);
      if (cur.inst.ambient) cur.inst.ambient(T - cur.t0, cur.k);
      deriveHud(cur);
      hud.n.textContent = String(cur.i).padStart(2, '0') + ' / ' + String(defs.length - 1).padStart(2, '0');
      hud.bar.style.setProperty('--p', (cur.i + (seg.b + Math.min(1, (T - seg.start) / Math.max(0.01, seg.play))) / Math.max(1, cur.labels.length)) / defs.length);
      return { i: seg.i, b: seg.b };
    },
  };
  window.Deck = Deck;
})();
