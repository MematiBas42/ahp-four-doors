/* S6 — End. A door-shaped opening in the previous scene widens into the S0 composition (same doors, same Deniz).
   Defence and Energy (the two winners, depending on priorities) open a crack with warm light; their glow see-saws
   gently (sensitivity). Deniz looks from one to the other, smiles, tosses the cap again (callback) and it lands on
   Deniz's head. innerHTML below only ever receives markup authored in this file. */
(() => {
  const INK = '#1E1B18', FLOOR = 714;
  const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const sm = (a, b, x) => { const t = seg(x, a, b); return t * t * (3 - 2 * t); };
  const wrap = (v, m) => ((v % m) + m) % m;
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------------------------------------------------------------- timing (scene-local seconds)
  const IR0 = 0.1, IR1 = 0.65, IX0 = 0.8, IX1 = 1.75;      // iris: slit opens to a door, then widens to the stage
  const OPEN = [1.95, 2.35];                                // Defence, Energy open a crack
  const LOOK = [2.05, 3.05];
  const B0 = 4.4;
  const HL = 4.6, ARM0 = 5.1, CAP0 = 5.28, CAPA = 5.7, CAPL = 6.1;
  const CONF0 = CAPA - 0.04, ENDL = 7.0;
  const B1 = 8.8;
  const LEAF = -34;
  const WIN = ['Defence', 'Energy'];

  // ---------------------------------------------------------------- paper texture (seeded, cached; same as S0)
  let TEX = null;
  const paperTex = (k) => {
    if (TEX) return TEX;
    const c = document.createElement('canvas'); c.width = c.height = 320; const g = c.getContext('2d'); const r = k.rng(341);
    for (let i = 0; i < 3200; i++) { g.fillStyle = `rgba(${90 + r() * 40 | 0},${70 + r() * 30 | 0},${50 + r() * 20 | 0},${0.035 + r() * 0.07})`; g.fillRect(r() * 320, r() * 320, 1 + r() * 1.5, 1 + r() * 1.5); }
    g.lineWidth = 0.8;
    for (let i = 0; i < 150; i++) {
      const x = r() * 320, y = r() * 320, a = r() * 6.28, l = 6 + r() * 16;
      g.strokeStyle = `rgba(110,90,60,${0.04 + r() * 0.06})`; g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a + 0.5) * l * 0.6, y + Math.sin(a + 0.5) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,250,${0.15 + r() * 0.2})`; g.fillRect(r() * 320, r() * 320, 1, 1); }
    return (TEX = c.toDataURL());
  };

  Deck.scene({ step: 7,
    id: 'end', title: 'AHP shows why', speaker: 'Furkan', music: 'end', hud: 'dark',
    holds: [2.7, 10.5],
    notes: [
      'So, back to Deniz and the four doors.',
      'AHP did not pick a job for Deniz. It turned a feeling into numbers you can check: consistent, transparent, and honest about how sensitive the answer is. Thank you.',
    ],
    build(root, k) {
      const { gsap } = k;
      const tl = gsap.timeline({ paused: true });
      const L = Art.LAYOUT;
      const css = k.el('style', '', root);
      css.textContent = `
        .s-end .iris { left: 0; top: 0; width: 1920px; height: 1080px; overflow: hidden; }
        .s-end .world { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 960px 560px; }
        .s-end .world > * { position: absolute; }
        .s-end .bg { left: 0; top: 0; width: 1920px; height: 1080px; background-color: var(--paper);
          background-image: radial-gradient(ellipse 70% 60% at 30% 22%, rgba(255,255,255,.4), transparent 70%),
            radial-gradient(ellipse 60% 50% at 80% 92%, rgba(150,120,80,.08), transparent 70%), url(${paperTex(k)});
          background-size: 1920px 1080px, 1920px 1080px, 320px 320px; }
        .s-end .floor { left: 0; top: ${FLOOR}px; width: 1920px; height: ${1080 - FLOOR}px;
          background: linear-gradient(180deg, rgba(120,95,60,.11), rgba(120,95,60,.03) 55%, rgba(120,95,60,0)); }
        .s-end .floor::before { content: ''; position: absolute; left: 0; right: 0; top: -1px; height: 3px; background: rgba(30,27,24,.10); }
        .s-end .hanger { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
        .s-end .blob { border-radius: 50%; background: radial-gradient(closest-side, rgba(30,27,24,.26), rgba(30,27,24,.12) 60%, rgba(30,27,24,0)); }
        .s-end .halo, .s-end .spill { pointer-events: none; }
        .s-end .halo > i, .s-end .spill > i { position: absolute; inset: 0; }
        .s-end .halo > i { background: radial-gradient(ellipse 50% 50% at 50% 58%, rgba(255,200,96,.8), rgba(255,210,120,.34) 52%, rgba(255,214,130,0) 75%); }
        .s-end .spill > i { background: linear-gradient(180deg, rgba(255,200,100,.62), rgba(255,214,130,.22) 55%, rgba(255,214,130,0));
          clip-path: polygon(74px 0, 252px 0, 560px 100%, 20px 100%); }
        .s-end .iframe { left: 0; top: 0; border: 12px solid ${INK}; border-bottom: 0; box-sizing: border-box; pointer-events: none; }
        .s-end .endline { font: 600 40px/1.1 var(--text); color: #4A443D; letter-spacing: .01em; }
        .s-end .endline .ty { font: italic 600 48px/1.1 var(--display); font-variation-settings: 'SOFT' 100, 'WONK' 1, 'opsz' 144; color: ${INK}; }
      `;

      // ---------------------------------------------------------------- the world (inside the door-shaped iris)
      const iris = k.el('div', 'iris', root);
      const world = k.el('div', 'world', iris);
      k.el('div', 'bg', world);
      k.el('div', 'floor', world);
      const doors = NUM.alternatives.map((alt, i) => {
        const x = L.doors.x[i], w = L.doors.w, win = WIN.includes(alt);
        let halo = null, spill = null;
        if (win) {
          halo = k.el('div', 'halo', world, '<i></i>');
          Object.assign(halo.style, { left: x - 150 + 'px', top: L.doors.y - 120 + 'px', width: w + 300 + 'px', height: L.doors.h + 240 + 'px' });
          spill = k.el('div', 'spill', world, '<i></i>');
          Object.assign(spill.style, { left: x - 20 + 'px', top: FLOOR + 'px', width: w + 320 + 'px', height: '300px', transformOrigin: '30% 0' });
          gsap.set([halo, spill], { autoAlpha: 0 });
        }
        const blob = k.el('div', 'blob', world);
        Object.assign(blob.style, { left: x - 30 + 'px', top: FLOOR - 16 + 'px', width: w + 60 + 'px', height: '34px' });
        const d = Art.door(k, world, { alt, x, y: L.doors.y, w, h: L.doors.h });
        const sw = d.sign.offsetWidth, sh = d.sign.offsetHeight, nail = 16 + sh + 30;
        const hang = k.el('div', 'hanger', d.el), sway = k.el('div', 'hanger', hang);
        hang.style.transformOrigin = sway.style.transformOrigin = `50% ${-nail}px`;
        k.svg(`<svg viewBox="0 0 ${w} ${L.doors.h}">
            <path d="M${w / 2} ${-nail}L${(w / 2 - sw * 0.34).toFixed(1)} ${-(16 + sh) + 6}M${w / 2} ${-nail}L${(w / 2 + sw * 0.34).toFixed(1)} ${-(16 + sh) + 6}"
              stroke="${INK}" stroke-width="4.5" stroke-dasharray="0.1 8" stroke-linecap="round" fill="none"/>
            <circle cx="${w / 2}" cy="${-nail}" r="7" fill="${INK}"/><circle cx="${w / 2 - 2}" cy="${-nail - 2}" r="2.2" fill="#fff" opacity=".5"/>
          </svg>`, sway);
        sway.appendChild(d.sign);
        return { ...d, alt, x, w, win, halo, spill, sway, blades: d.icon.querySelector('.blades') };
      });
      const dshadow = k.el('div', 'blob', world);
      Object.assign(dshadow.style, { left: 960 - 95 + 'px', top: FLOOR - 15 + 'px', width: '190px', height: '28px' });
      const g = Art.graduate(k, world, { x: L.deniz.x, y: L.deniz.y, s: L.deniz.s });
      g.shadow.setAttribute('opacity', '0');
      g.svg.style.transformOrigin = '50% 97%';
      const O = g.origins;
      // origins set once (re-sending svgOrigin to a rotated element makes GSAP shift it)
      gsap.set(g.armL, { svgOrigin: O.armL }); gsap.set(g.armR, { svgOrigin: O.armR });
      gsap.set(g.head, { svgOrigin: O.head }); gsap.set(g.cap, { svgOrigin: O.cap });
      const MOUTH = { smile: 'M108 140 Q120 150 132 140', big: 'M104 137 Q120 160 136 137' };

      // canvas: confetti burst (timeline) + a gentle confetti drizzle after the last beat (ambient)
      const cv = k.canvas(world); const ctx = cv.getContext('2d');
      const CONF_COL = [...Object.values(Art.ALT).map((a) => a.c), Art.GOLD, '#3FA7D6', '#E07A9B'];
      const RC = k.rng(4040);
      const conf = Array.from({ length: 120 }, () => { const a = -Math.PI / 2 + (RC() - 0.5) * 2.7, v = 380 + 920 * RC();
        return { vx: Math.cos(a) * v * 1.1, vy: Math.sin(a) * v * 0.5 - 60, d: RC() * 0.08, w: 9 + 9 * RC(), h: 5 + 5 * RC(), col: CONF_COL[(RC() * CONF_COL.length) | 0],
          r0: RC() * 6.28, wr: (RC() - 0.5) * 14, f: 5 + 9 * RC(), ph: RC() * 6.28, sw: 14 + 26 * RC(), fade: 1.55 + 0.4 * RC() }; });
      const CX0 = 960, CY0 = 318 + 80 - 150, KD = 3.3, GC = 1450;
      const drawBurst = (T) => {
        ctx.clearRect(0, 0, k.W, k.H);
        for (const c of conf) {
          const u = T - CONF0 - c.d; if (u < 0) continue;
          const a = 1 - sm(c.fade, c.fade + 0.45, u); if (a <= 0) continue;
          const ek = Math.exp(-KD * u);
          const x = CX0 + c.vx * (1 - ek) / KD + c.sw * Math.sin(c.ph + u * c.f * 0.5) * Math.min(1, u * 1.5);
          const y = CY0 + GC * u / KD + (c.vy - GC / KD) * (1 - ek) / KD;
          ctx.save(); ctx.translate(x, y); ctx.rotate(c.r0 + c.wr * u); ctx.scale(Math.cos(c.ph + c.f * u), 1);
          ctx.globalAlpha = a * Math.min(1, u * 12); ctx.fillStyle = c.col; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); ctx.restore();
        }
      };
      const cv2 = k.canvas(world); const ctx2 = cv2.getContext('2d');
      const RZ = k.rng(77);
      const drizzle = Array.from({ length: 46 }, () => ({ x: RZ() * 1920, y: RZ() * 1300, v: 55 + 70 * RZ(), w: 8 + 7 * RZ(), h: 4 + 4 * RZ(),
        col: CONF_COL[(RZ() * CONF_COL.length) | 0], f: 1.5 + 3 * RZ(), ph: RZ() * 6.28, sw: 18 + 30 * RZ(), wr: (RZ() - 0.5) * 2 }));

      // text
      const H = Kit.headline(k, root, 'AHP doesn’t choose for you. It shows *{free}why{/}*.', { x: 118, y: 74, size: 68, width: 1700 });
      const E = Kit.headline(k, root, 'Furkan Şahin · ME341 · {ty}Thank you{/}', { x: 360, y: 905, width: 1200, align: 'center', cls: 'endline' });
      gsap.set([...H.words, ...E.words], { yPercent: 115 });

      // door-shaped iris frame (drawn over the previous scene during the entrance)
      const ifr = k.el('div', 'iframe', root);
      const DR = { x0: 960 - L.doors.w / 2, x1: 960 + L.doors.w / 2, y0: L.doors.y, y1: FLOOR };
      const ir = { a: 0, b: 0 };
      const setIris = () => {
        const eb = ir.b, w = L.doors.w * ir.a;
        const x0 = lerp(960 - w / 2, -40, eb), x1 = lerp(960 + w / 2, 1960, eb), y0 = lerp(DR.y0, -40, eb), y1 = lerp(DR.y1, 1120, eb);
        const r = Math.min(lerp(L.doors.w / 2, 0, eb), (x1 - x0) / 2);
        if (eb >= 1) iris.style.clipPath = 'none';
        else if (ir.a <= 0) iris.style.clipPath = 'inset(50% 50% 50% 50%)';
        else iris.style.clipPath = `inset(${y0.toFixed(1)}px ${(1920 - x1).toFixed(1)}px ${(1080 - y1).toFixed(1)}px ${x0.toFixed(1)}px round ${r.toFixed(1)}px ${r.toFixed(1)}px 0px 0px)`;
        ifr.style.display = ir.a > 0 && eb < 1 ? '' : 'none';
        Object.assign(ifr.style, { left: (x0 - 12).toFixed(1) + 'px', top: (y0 - 12).toFixed(1) + 'px', width: (x1 - x0 + 24).toFixed(1) + 'px',
          height: (y1 - y0 + 12).toFixed(1) + 'px', borderRadius: `${(r + 12).toFixed(1)}px ${(r + 12).toFixed(1)}px 0 0`, opacity: (1 - sm(0.55, 0.95, eb)).toFixed(3) });
      };

      tl.call(k.source(''), null, 0.01);

      // ================================================================ b0: back to Deniz and the four doors
      tl.to(ir, { a: 1, duration: IR1 - IR0, ease: 'power3.out', onUpdate: setIris }, IR0);
      tl.to(ir, { b: 1, duration: IX1 - IX0, ease: 'power3.inOut', onUpdate: setIris }, IX0);
      tl.fromTo(world, { scale: 1.16 }, { scale: 1, duration: IX1 - IX0, ease: 'power3.inOut', immediateRender: false }, IX0);
      gsap.set(world, { scale: 1.16 });
      tl.call(k.sfx('whoosh', { gain: 0.45, rate: 0.9 }), null, IR0);
      tl.call(k.sfx('swell', { gain: 0.5 }), null, IX0);
      // the two possible winners open a crack: warm light spills out
      doors.filter((d) => d.win).forEach((d, j) => {
        const T = OPEN[j];
        tl.to(d.leaf, { rotationY: LEAF - 5, duration: 0.75, ease: 'power2.out' }, T);
        tl.to(d.leaf, { rotationY: LEAF, duration: 0.6, ease: 'sine.inOut' }, T + 0.75);
        tl.to(d.halo, { autoAlpha: 1, duration: 0.9, ease: 'power2.out' }, T + 0.05);
        tl.fromTo(d.spill, { autoAlpha: 0, scaleY: 0.3 }, { autoAlpha: 1, scaleY: 1, duration: 0.9, ease: 'power2.out', immediateRender: false }, T + 0.05);
        tl.call(k.sfx('shimmer', { gain: 0.45, rate: 1 + j * 0.12 }), null, T);
      });
      // Deniz looks from one to the other
      tl.to(g.eyes, { x: -6, y: -2, duration: 0.3, ease: 'power2.inOut' }, LOOK[0]);
      tl.to(g.head, { rotation: -8, duration: 0.45, ease: 'power2.inOut' }, LOOK[0]);
      tl.to(g.eyes, { x: 6, y: -2, duration: 0.3, ease: 'power2.inOut' }, LOOK[1]);
      tl.to(g.head, { rotation: 8, duration: 0.5, ease: 'power2.inOut' }, LOOK[1]);
      tl.to(g.eyes, { x: -6, duration: 0.22, ease: 'power2.inOut' }, LOOK[1] + 0.9);
      tl.to(g.head, { rotation: -4, duration: 0.35, ease: 'power2.inOut' }, LOOK[1] + 0.9);
      tl.addLabel('b0', B0);

      // ================================================================ b1: AHP shows why — cap toss callback
      tl.to(g.eyes, { x: 0, y: 0, duration: 0.3, ease: 'power2.inOut' }, B0 + 0.1);
      tl.to(g.head, { rotation: 0, duration: 0.4, ease: 'back.out(2)' }, B0 + 0.1);
      tl.to(g.mouth, { attr: { d: MOUTH.big }, duration: 0.3, ease: 'power2.out' }, B0 + 0.2);
      Kit.rise(tl, H.words, HL, { dur: 1.0, stagger: 0.06 });
      tl.call(k.sfx('pop', { gain: 0.35, rate: 1.3 }), null, HL + 0.45);
      // anticipation dip, arm up, cap spins up, confetti, Deniz reaches up, cap lands on the head
      tl.to(g.el, { scaleX: 1.06, scaleY: 0.93, duration: 0.18, ease: 'power2.out' }, ARM0 - 0.2);
      tl.to(g.el, { scaleX: 1, scaleY: 1, duration: 0.3, ease: 'back.out(2)' }, CAP0 - 0.05);
      tl.to(g.armR, { rotation: -165, duration: CAP0 - ARM0, ease: 'power2.out' }, ARM0);
      tl.to(g.cap, { y: -150, rotation: -200, duration: CAPA - CAP0, ease: 'power2.out' }, CAP0);
      tl.to(g.cap, { y: 0, rotation: -360, duration: CAPL - CAPA, ease: 'power2.in' }, CAPA);
      tl.to(g.cap, { y: -14, duration: 0.1, ease: 'power2.out' }, CAPL);
      tl.to(g.cap, { y: 0, duration: 0.14, ease: 'power2.in' }, CAPL + 0.1);
      tl.to(g.armR, { rotation: -20, duration: 0.35, ease: 'power2.inOut' }, CAP0 + 0.15);
      tl.to(g.armR, { rotation: -150, duration: 0.25, ease: 'power2.out' }, CAPL - 0.3);
      tl.to(g.armR, { rotation: 0, duration: 0.5, ease: 'back.out(1.6)' }, CAPL + 0.12);
      tl.to(g.eyes, { y: -7, duration: 0.3, ease: 'power2.out' }, CAP0);
      tl.to(g.eyes, { y: 0, duration: 0.3, ease: 'power2.inOut' }, CAPL - 0.15);
      tl.to(g.head, { scaleY: 0.93, duration: 0.07, ease: 'power2.out' }, CAPL);
      tl.to(g.head, { scaleY: 1, duration: 0.4, ease: 'back.out(3)' }, CAPL + 0.07);
      tl.to(g.el, { y: -34, duration: 0.2, ease: 'power2.out' }, CAPL + 0.2);
      tl.to(g.el, { y: 0, duration: 0.2, ease: 'power2.in' }, CAPL + 0.4);
      tl.to(g.el, { scaleX: 1.08, scaleY: 0.92, duration: 0.06 }, CAPL + 0.6);
      tl.to(g.el, { scaleX: 1, scaleY: 1, duration: 0.4, ease: 'back.out(3)' }, CAPL + 0.66);
      tl.to(dshadow, { scale: 0.85, duration: 0.2, ease: 'power2.out' }, CAPL + 0.2);
      tl.to(dshadow, { scale: 1, duration: 0.2, ease: 'power2.in' }, CAPL + 0.4);
      tl.to(g.armL, { rotation: 55, duration: 0.25, ease: 'power2.out' }, CAPL + 0.15);
      tl.to(g.armL, { rotation: 0, duration: 0.5, ease: 'back.out(1.6)' }, CAPL + 0.75);
      tl.to(g.mouth, { attr: { d: MOUTH.smile }, duration: 0.5, ease: 'power2.inOut' }, CAPL + 1.4);
      tl.call(k.sfx('whoosh', { gain: 0.45, rate: 1.5 }), null, CAP0);
      tl.call(k.sfx('pop', { gain: 0.6 }), null, CONF0);
      tl.call(k.sfx('shimmer', { gain: 0.5 }), null, CONF0 + 0.02);
      tl.call(k.sfx('tick', { gain: 0.5 }), null, CAPL);
      tl.call(k.sfx('boing', { gain: 0.3, rate: 1.2 }), null, CAPL + 0.6);
      const fx = { t: CONF0 - 0.1 };
      tl.to(fx, { t: B1, duration: B1 - CONF0 + 0.1, ease: 'none', onUpdate: () => drawBurst(fx.t) }, CONF0 - 0.1);
      Kit.rise(tl, E.words, ENDL, { dur: 0.9, stagger: 0.05 });
      tl.addLabel('b1', B1);

      // initial deterministic state
      setIris(); drawBurst(0);

      // ---------------------------------------------------------------- ambient life
      const blink = (t) => { const a = wrap(t, 3.9), b = wrap(t + 1.6, 7.3); const c = Math.min(Math.abs(a - 0.08), Math.abs(b - 0.08));
        return c < 0.08 ? 0.12 + 0.88 * (c / 0.08) : 1; };
      const wins = doors.filter((d) => d.win);
      return {
        tl,
        ambient(t) {
          const T = tl.time();
          g.svg.style.transform = `scale(${(1 - 0.006 * Math.sin(t * 2.2)).toFixed(4)},${(1 + 0.012 * Math.sin(t * 2.2)).toFixed(4)})`;
          const bl = blink(t); g.eyes.forEach((e) => e.setAttribute('ry', (7 * bl).toFixed(2)));
          g.tassel.setAttribute('transform', `rotate(${(5 * Math.sin(t * 1.7) + 2 * Math.sin(t * 3.1)).toFixed(2)} 168 86)`);
          doors.forEach((d, i) => { d.sway.style.transform = `rotate(${(0.9 * Math.sin(t * 1.05 + i * 1.7)).toFixed(3)}deg)`; });
          doors.forEach((d) => { if (d.blades) d.blades.setAttribute('transform', `rotate(${wrap(t * 95, 360).toFixed(1)} 50 38)`); });
          // the two lights see-saw: which one wins depends on the priorities
          const s = Math.sin(t * 0.9);
          wins.forEach((d, j) => { const v = (0.78 + 0.22 * (j ? -s : s)).toFixed(3); d.halo.firstChild.style.opacity = v; d.spill.firstChild.style.opacity = v; });
          // gentle confetti drizzle once the thank-you is up
          const a = sm(B1 - 0.6, B1 + 0.6, T);
          ctx2.clearRect(0, 0, k.W, k.H);
          if (a > 0) for (const c of drizzle) {
            const y = wrap(c.y + c.v * t, 1300) - 110, x = c.x + c.sw * Math.sin(c.ph + t * c.f * 0.4);
            ctx2.save(); ctx2.translate(x, y); ctx2.rotate(c.ph + c.wr * t); ctx2.scale(Math.cos(c.ph + c.f * t), 1);
            ctx2.globalAlpha = 0.75 * a; ctx2.fillStyle = c.col; ctx2.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); ctx2.restore();
          }
        },
      };
    },
  });
})();
