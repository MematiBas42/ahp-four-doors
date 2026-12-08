/* S0 — Four doors. Deniz bounces in on graduation day, tosses the cap (confetti), four career doors drop from the sky
   with thuds and swinging signs, Deniz looks left and right. Surprise: a coin flip lands ON ITS EDGE and wobbles;
   Deniz shrugs; one big "?" cracks into many small ones (AHP: many small questions).
   innerHTML below only ever receives markup authored in this file. */
(() => {
  const INK = '#1E1B18', FLOOR = 714;
  const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const sm = (a, b, x) => { const t = seg(x, a, b); return t * t * (3 - 2 * t); };
  const io = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  const o3 = (x) => 1 - Math.pow(1 - x, 3);
  const wrap = (v, m) => ((v % m) + m) % m;
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------------------------------------------------------------- timing (scene-local seconds)
  const J0 = 0.25, JA = 0.78, JL = 1.16;                 // jump in from below, apex, landing
  const KICK = 1.25, HL0 = 1.4;
  const ARM0 = 1.72, CAP0 = 1.9, CAPA = 2.38, CAPL = 2.86; // cap toss
  const CONF0 = CAPA - 0.04;
  const B0 = 4.9;
  const FALL = 0.42, DROP = [5.35, 5.85, 6.35, 6.85];    // door impacts
  const HL1 = 7.05, Q = [7.35, 7.6, 7.85];
  const B1 = 8.9;
  const POP = 9.35, FL0 = 9.86;                          // coin appears, coin launched
  const HL2 = 12.15, SHRUG = 12.35, BIGQ = 13.7, BURST = 14.75;
  const B2 = 16.0;

  // ---------------------------------------------------------------- coin physics (pure functions of time)
  const R = 44, TH = 14, LX = 1016, LCY = 818 - R, AP = 160, G = 2300, NFLIP = 8, PSI0 = 22, PSI1 = 52;
  const armAngle = (t) => {          // Deniz's right arm during the flick (degrees, svg rotation around the shoulder)
    if (t < 9.05) return 0;
    if (t < 9.45) return -40 * io(seg(t, 9.05, 9.45));
    if (t < 9.7) return -40;
    if (t < 9.8) return -40 + 12 * io(seg(t, 9.7, 9.8));
    if (t < 9.92) return -28 - 50 * o3(seg(t, 9.8, 9.92));
    if (t < 10.15) return -78;
    if (t < 10.65) return -78 * (1 - io(seg(t, 10.15, 10.65)));
    return 0;
  };
  const handAt = (a) => { const r = a * Math.PI / 180;
    return { x: 840 + 154 + 20 * Math.cos(r) - 104 * Math.sin(r), y: 318 + 186 + 20 * Math.sin(r) + 104 * Math.cos(r) }; };
  const inHand = (t) => { const h = handAt(armAngle(t)); return { x: h.x, y: h.y - (13 + 0.8 * R - 8) }; };
  const P0 = inHand(FL0);
  const TUP = Math.sqrt(2 * (P0.y - AP) / G), TDN = Math.sqrt(2 * (LCY - AP) / G), TF = TUP + TDN, VY0 = G * TUP;
  const LAND = FL0 + TF;
  const V1 = 0.2 * G * TDN, HOP = 2 * V1 / G;
  const backOut = gsap.parseEase('back.out(2.2)');
  // coin pose: centre x/y, in-plane tilt rot (deg, about the contact point), flip phi (about the horizontal axis),
  // yaw psi (about the vertical axis, shows the rim), pop scale s, height above the floor h
  const coinAt = (t) => {
    if (t < POP) return { show: false };
    if (t < FL0) { const p = inHand(t); return { show: true, x: p.x, y: p.y, s: 0.8 * backOut(seg(t, POP, POP + 0.35)), rot: 0, phi: 0, psi: PSI0, h: 999 }; }
    const u = t - FL0;
    if (u < TF) {
      const x = lerp(P0.x, LX, u / TF), y = P0.y - VY0 * u + 0.5 * G * u * u;
      return { show: true, x, y, s: 0.8 + 0.2 * o3(seg(u, 0, 0.35)), rot: 0, phi: NFLIP * Math.PI * u / TF, psi: PSI0, h: LCY - y };
    }
    const w = u - TF;
    const hop = w < HOP ? V1 * w - 0.5 * G * w * w : 0;
    const env = Math.exp(-1.55 * w);
    return { show: true, x: LX, y: LCY - hop, s: 1, rot: 17 * env * Math.sin(2 * Math.PI * 1.35 * w), phi: 0,
      psi: lerp(PSI0, PSI1, o3(seg(w, 0, 0.7))) + 10 * env * Math.sin(2 * Math.PI * 2.6 * w), h: hop };
  };

  // ---------------------------------------------------------------- paper texture (seeded, cached)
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

  Deck.scene({ step: 0,
    id: 'doors', title: 'Four doors', speaker: 'Furkan', music: 'act1', hud: 'dark',
    holds: [2.5, 4.5, 9],
    notes: [
      'This is Deniz. Deniz just graduated in mechanical engineering, here in İzmir.',
      'And Deniz has four doors to choose from: defence, automotive, energy and academia. Every door looks good. So which one?',
      'Flipping a coin is not engineering. The real problem: this is one huge question, with many reasons pulling in different directions. The Analytic Hierarchy Process, AHP, breaks it into small questions a person can actually answer.',
    ],
    build(root, k) {
      const { gsap } = k;
      const tl = gsap.timeline({ paused: true });
      const L = Art.LAYOUT;
      const css = k.el('style', '', root);
      css.textContent = `
        .s-doors .bg { left: 0; top: 0; width: 1920px; height: 1080px; background-color: var(--paper);
          background-image: radial-gradient(ellipse 70% 60% at 30% 22%, rgba(255,255,255,.4), transparent 70%),
            radial-gradient(ellipse 60% 50% at 80% 92%, rgba(150,120,80,.08), transparent 70%), url(${paperTex(k)});
          background-size: 1920px 1080px, 1920px 1080px, 320px 320px; }
        .s-doors .floor { left: 0; top: ${FLOOR}px; width: 1920px; height: ${1080 - FLOOR}px;
          background: linear-gradient(180deg, rgba(120,95,60,.11), rgba(120,95,60,.03) 55%, rgba(120,95,60,0)); }
        .s-doors .floor::before { content: ''; position: absolute; left: 0; right: 0; top: -1px; height: 3px; background: rgba(30,27,24,.10); }
        .s-doors .cam { left: 0; top: 0; width: 1920px; height: 1080px; }
        .s-doors .cam > * { position: absolute; }
        .s-doors .hanger { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
        .s-doors .blob { border-radius: 50%; background: radial-gradient(closest-side, rgba(30,27,24,.26), rgba(30,27,24,.12) 60%, rgba(30,27,24,0)); }
        .s-doors .qw { left: 0; top: 0; width: 0; height: 0; }
        .s-doors .qm { position: absolute; left: 0; top: 0; font: italic 700 84px/1 var(--display);
          font-variation-settings: 'SOFT' 100, 'WONK' 1, 'opsz' 144; color: ${INK}; }
        .s-doors .qm.big { font-size: 230px; }
        .s-doors .qm.small { font-size: 58px; }
        .s-doors .coin { left: 0; top: 0; width: 200px; height: 200px; transform-origin: 100px ${100 + R}px; }
        .s-doors .coin .amb { position: absolute; inset: 0; transform-origin: 100px ${100 + R}px; }
        .s-doors .coin svg { width: 100%; height: 100%; overflow: visible; display: block; }
      `;

      // ---------------------------------------------------------------- world
      k.el('div', 'bg', root);
      const cam = k.el('div', 'cam', root);
      k.el('div', 'floor', cam);

      // doors (hidden above the frame) + floor shadows + hanging signs on chains
      const doors = NUM.alternatives.map((alt, i) => {
        const x = L.doors.x[i], w = L.doors.w;
        const blob = k.el('div', 'blob', cam);
        Object.assign(blob.style, { left: x - 30 + 'px', top: FLOOR - 16 + 'px', width: w + 60 + 'px', height: '34px' });
        const d = Art.door(k, cam, { alt, x, y: L.doors.y, w, h: L.doors.h });
        const sw = d.sign.offsetWidth, sh = d.sign.offsetHeight, nail = 16 + sh + 30;
        const hang = k.el('div', 'hanger', d.el), sway = k.el('div', 'hanger', hang);
        hang.style.transformOrigin = sway.style.transformOrigin = `50% ${-nail}px`;
        k.svg(`<svg viewBox="0 0 ${w} ${L.doors.h}">
            <path d="M${w / 2} ${-nail}L${(w / 2 - sw * 0.34).toFixed(1)} ${-(16 + sh) + 6}M${w / 2} ${-nail}L${(w / 2 + sw * 0.34).toFixed(1)} ${-(16 + sh) + 6}"
              stroke="${INK}" stroke-width="4.5" stroke-dasharray="0.1 8" stroke-linecap="round" fill="none"/>
            <circle cx="${w / 2}" cy="${-nail}" r="7" fill="${INK}"/><circle cx="${w / 2 - 2}" cy="${-nail - 2}" r="2.2" fill="#fff" opacity=".5"/>
          </svg>`, sway);
        sway.appendChild(d.sign);
        gsap.set(d.el, { y: -1000, transformOrigin: '50% 100%' });
        gsap.set(blob, { autoAlpha: 0, scaleX: 0.4 });
        const blades = d.icon.querySelector('.blades');
        return { ...d, blob, hang, sway, blades, x, w };
      });

      // Deniz + own floor shadow (the built-in one would fly with the jump)
      const dshadow = k.el('div', 'blob', cam);
      Object.assign(dshadow.style, { left: 960 - 95 + 'px', top: FLOOR - 15 + 'px', width: '190px', height: '28px' });
      const coinShadow = k.el('div', 'blob', cam);
      Object.assign(coinShadow.style, { left: LX - 70 + 'px', top: LCY + R - 11 + 'px', width: '140px', height: '22px', opacity: 0 });
      const g = Art.graduate(k, cam, { x: L.deniz.x, y: L.deniz.y, s: L.deniz.s });
      g.shadow.setAttribute('opacity', '0');
      g.svg.style.transformOrigin = '50% 97%';
      const O = g.origins;
      gsap.set(g.armL, { svgOrigin: O.armL }); gsap.set(g.armR, { svgOrigin: O.armR });
      gsap.set(g.head, { svgOrigin: O.head }); gsap.set(g.cap, { svgOrigin: O.cap });
      gsap.set(g.el, { y: 820, scaleX: 0.88, scaleY: 1.16 });
      gsap.set(dshadow, { autoAlpha: 0, scale: 0.3 });
      const MOUTH = { smile: 'M108 140 Q120 150 132 140', big: 'M104 137 Q120 160 136 137', flat: 'M110 144 Q120 140 130 144' };

      // the coin (in front of Deniz): a disc with a visible rim, drawn from its pose every frame
      const coin = k.el('div', 'coin', cam);
      coin.innerHTML = `<div class="amb"><svg viewBox="-100 -100 200 200">
          <ellipse class="cb" fill="#A8761E" stroke="${INK}" stroke-width="5"/>
          <path class="cq" fill="#A8761E"/>
          <path class="ce" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
          <path class="cr" fill="none" stroke="#7E5512" stroke-width="2.5" stroke-dasharray="2 5" opacity=".8"/>
          <g class="front"><circle r="${R}" fill="#E8B04B" stroke="${INK}" stroke-width="5" vector-effect="non-scaling-stroke"/>
            <circle r="${R - 12}" fill="none" stroke="#B9852A" stroke-width="3.5" vector-effect="non-scaling-stroke"/>
            <text y="19" text-anchor="middle" style="font: 700 56px Fraunces" fill="#8E6418">1</text>
            <path d="M-34 -22A40 40 0 0 1 -14 -40" stroke="#fff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round" fill="none"/></g>
          <g class="back" style="display:none"><circle r="${R}" fill="#D49A35" stroke="${INK}" stroke-width="5" vector-effect="non-scaling-stroke"/>
            <path d="m0-26 7.6 15.4 17 2.5-12.3 12 2.9 16.9L0 12.8l-15.2 8 2.9-16.9-12.3-12 17-2.5z" fill="#9C6C1C"/></g>
        </svg></div>`; // authored markup only
      const coinAmb = coin.querySelector('.amb');
      const cB = coin.querySelector('.cb'), cQ = coin.querySelector('.cq'), cE = coin.querySelector('.ce'), cR = coin.querySelector('.cr');
      const coinFront = coin.querySelector('.front'), coinBack = coin.querySelector('.back');
      const f1 = (v) => v.toFixed(1);
      const setCoin = (t) => {
        const c = coinAt(t);
        coin.style.display = c.show ? '' : 'none';
        if (!c.show) { coinShadow.style.opacity = 0; return; }
        coin.style.transform = `translate(${f1(c.x - 100)}px,${f1(c.y - 100)}px) rotate(${c.rot.toFixed(2)}deg) scale(${c.s.toFixed(3)})`;
        const psi = c.psi * Math.PI / 180, cp = Math.cos(c.phi);
        const a = R * Math.cos(psi), bb = R * Math.max(0.04, Math.abs(cp));
        const dx = TH * Math.sin(psi), dy = -TH * Math.sin(c.phi);
        cB.setAttribute('cx', f1(dx)); cB.setAttribute('cy', f1(dy)); cB.setAttribute('rx', f1(a)); cB.setAttribute('ry', f1(bb));
        const L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, q = Math.sqrt(a * a * nx * nx + bb * bb * ny * ny) || 1;
        const px = a * a * nx / q, py = bb * bb * ny / q;
        cQ.setAttribute('d', `M${f1(px)} ${f1(py)}L${f1(px + dx)} ${f1(py + dy)}L${f1(-px + dx)} ${f1(-py + dy)}L${f1(-px)} ${f1(-py)}Z`);
        cE.setAttribute('d', `M${f1(px)} ${f1(py)}L${f1(px + dx)} ${f1(py + dy)}M${f1(-px)} ${f1(-py)}L${f1(-px + dx)} ${f1(-py + dy)}`);
        // milled edge hint along the rim
        cR.setAttribute('d', `M${f1(px + dx * 0.5)} ${f1(py + dy * 0.5)}A${f1(a)} ${f1(bb)} 0 0 1 ${f1(-px + dx * 0.5)} ${f1(-py + dy * 0.5)}`);
        const sf = `scale(${Math.cos(psi).toFixed(4)},${Math.max(0.04, Math.abs(cp)).toFixed(4)})`;
        coinFront.setAttribute('transform', sf); coinBack.setAttribute('transform', sf);
        coinFront.style.display = cp >= 0 ? '' : 'none'; coinBack.style.display = cp >= 0 ? 'none' : '';
        const near = t >= FL0 ? Kit.clamp(1 - c.h / 560) : 0;
        coinShadow.style.opacity = (near * near).toFixed(3);
        coinShadow.style.transform = `translateX(${f1(c.x - LX)}px) scale(${(0.45 + 0.55 * near).toFixed(3)})`;
      };

      // question marks: three small ones (b1), one big one that bursts into eight (b2)
      const mkQ = (x, y, cls) => { const w = k.el('div', 'qw', cam); w.style.left = x + 'px'; w.style.top = y + 'px';
        const q = k.el('div', 'qm ' + cls, w, '?'); gsap.set(q, { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 0, autoAlpha: 0 }); return { w, q }; };
      const q3 = [[868, 330], [1052, 300], [962, 252]].map(([x, y]) => mkQ(x, y, ''));
      const bigQ = mkQ(960, 262, 'big');
      const ARC = Array.from({ length: 8 }, (_, j) => { const a = (-152 + j * 124 / 7) * Math.PI / 180; return [960 + 172 * Math.cos(a), 478 + 205 * Math.sin(a)]; });
      const smallQ = ARC.map(() => mkQ(960, 262, 'small'));

      // canvas: dust puffs (door impacts) + confetti (cap toss); a pure function of timeline time
      const cv = k.canvas(cam); const ctx = cv.getContext('2d');
      const RD = k.rng(3410);
      const dust = [];
      doors.forEach((d, i) => { for (let j = 0; j < 22; j++) { const side = j % 2 ? 1 : -1;
        dust.push({ t0: DROP[i], x: d.x + d.w / 2 + side * (d.w / 2 + 6 - RD() * 30), y: FLOOR - 4 - RD() * 10, vx: side * (180 + 520 * RD()),
          vy: -(30 + 150 * RD()), r0: 5 + 7 * RD(), gr: 16 + 22 * RD(), life: 0.7 + 0.5 * RD(), a: 0.18 + 0.2 * RD() }); } });
      const CONF_COL = [...Object.values(Art.ALT).map((a) => a.c), Art.GOLD, '#3FA7D6', '#E07A9B'];
      const RC = k.rng(1907);
      const conf = Array.from({ length: 110 }, () => { const a = -Math.PI / 2 + (RC() - 0.5) * 2.6, v = 380 + 900 * RC();
        return { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.9 - 120, d: RC() * 0.08, w: 9 + 9 * RC(), h: 5 + 5 * RC(), col: CONF_COL[(RC() * CONF_COL.length) | 0],
          r0: RC() * 6.28, wr: (RC() - 0.5) * 14, f: 5 + 9 * RC(), ph: RC() * 6.28, sw: 14 + 26 * RC(), fade: 1.55 + 0.4 * RC() }; });
      const CX0 = 960, CY0 = 318 + 80 - 290, KD = 3.3, GC = 1450;
      const draw = (T) => {
        ctx.clearRect(0, 0, k.W, k.H);
        for (const p of dust) {
          const u = T - p.t0; if (u < 0 || u > p.life) continue;
          const e = (1 - Math.exp(-4.2 * u)) / 4.2;
          const x = p.x + p.vx * e, y = p.y + p.vy * e, r = p.r0 + p.gr * Math.sqrt(u);
          ctx.fillStyle = `rgba(150,128,96,${(p.a * (1 - u / p.life)).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
        }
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

      // text
      const KI = Kit.headline(k, root, 'Meet Deniz', { x: 124, y: 52, cls: 'kicker', width: 600 });
      const H0 = Kit.headline(k, root, 'Graduation day.', { x: 118, y: 82, size: 104, width: 1200 });
      const H1 = Kit.headline(k, root, 'Four doors. *One first job.*', { x: 118, y: 74, size: 70, width: 1400 });
      const H2 = Kit.headline(k, root, 'Too big to decide *in one go.*', { x: 118, y: 74, size: 70, width: 1400 });
      gsap.set([...KI.words, ...H0.words, ...H1.words, ...H2.words], { yPercent: 115 });

      tl.call(k.source(''), null, 0.01);

      // ================================================================ b0: graduation day
      // jump in from below the frame (stretch up, squash on landing)
      tl.to(g.el, { y: -170, duration: JA - J0, ease: 'power2.out' }, J0);
      tl.to(g.el, { scaleX: 1, scaleY: 1, duration: JA - J0, ease: 'power1.out' }, J0);
      tl.to(g.el, { y: 0, duration: JL - JA, ease: 'power2.in' }, JA);
      tl.to(g.el, { scaleX: 0.93, scaleY: 1.08, duration: JL - JA - 0.12, ease: 'power1.in' }, JA + 0.12);
      tl.to(g.el, { scaleX: 1.2, scaleY: 0.8, duration: 0.07, ease: 'power2.out' }, JL);
      tl.to(g.el, { scaleX: 1, scaleY: 1, duration: 0.6, ease: 'elastic.out(1, 0.45)' }, JL + 0.07);
      tl.to(g.armL, { rotation: 38, duration: 0.35, ease: 'power2.out' }, J0 + 0.1);
      tl.to(g.armR, { rotation: -38, duration: 0.35, ease: 'power2.out' }, J0 + 0.1);
      tl.to(g.armL, { rotation: 0, duration: 0.45, ease: 'back.out(2)' }, JL);
      tl.to(g.armR, { rotation: 0, duration: 0.45, ease: 'back.out(2)' }, JL);
      tl.to(dshadow, { autoAlpha: 0.55, scale: 0.55, duration: JA - J0, ease: 'power1.in' }, J0 + 0.1);
      tl.to(dshadow, { autoAlpha: 1, scale: 1, duration: JL - JA, ease: 'power2.in' }, JA);
      tl.call(k.sfx('whoosh', { gain: 0.55, rate: 1.2 }), null, J0);
      tl.call(k.sfx('thud', { gain: 0.8 }), null, JL - 0.02);
      tl.call(k.sfx('boing', { gain: 0.35, rate: 1.1 }), null, JL + 0.03);
      Kit.rise(tl, KI.words, KICK, { dur: 0.8 });
      Kit.rise(tl, H0.words, HL0, { dur: 1.0, stagger: 0.07 });
      // cap toss: arm swings up, cap spins up, confetti, Deniz reaches up and the cap lands back on the head
      tl.to(g.armR, { rotation: -165, duration: CAP0 - ARM0, ease: 'power2.out' }, ARM0);
      tl.to(g.cap, { y: -290, rotation: -200, duration: CAPA - CAP0, ease: 'power2.out' }, CAP0);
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
      tl.to(g.mouth, { attr: { d: MOUTH.big }, duration: 0.25, ease: 'power2.out' }, CAP0);
      // happy hop
      tl.to(g.el, { y: -34, duration: 0.2, ease: 'power2.out' }, CAPL + 0.2);
      tl.to(g.el, { y: 0, duration: 0.2, ease: 'power2.in' }, CAPL + 0.4);
      tl.to(g.el, { scaleX: 1.08, scaleY: 0.92, duration: 0.06 }, CAPL + 0.6);
      tl.to(g.el, { scaleX: 1, scaleY: 1, duration: 0.4, ease: 'back.out(3)' }, CAPL + 0.66);
      tl.to(dshadow, { scale: 0.85, duration: 0.2, ease: 'power2.out' }, CAPL + 0.2);
      tl.to(dshadow, { scale: 1, duration: 0.2, ease: 'power2.in' }, CAPL + 0.4);
      tl.to(g.armL, { rotation: 55, duration: 0.25, ease: 'power2.out' }, CAPL + 0.15);
      tl.to(g.armL, { rotation: 0, duration: 0.5, ease: 'back.out(1.6)' }, CAPL + 0.75);
      tl.to(g.mouth, { attr: { d: MOUTH.smile }, duration: 0.4, ease: 'power2.inOut' }, CAPL + 1.0);
      tl.call(k.sfx('whoosh', { gain: 0.45, rate: 1.5 }), null, CAP0);
      tl.call(k.sfx('pop', { gain: 0.6 }), null, CONF0);
      tl.call(k.sfx('shimmer', { gain: 0.45 }), null, CONF0 + 0.02);
      tl.call(k.sfx('tick', { gain: 0.5 }), null, CAPL);
      const fx = { t: 0 };
      tl.to(fx, { t: B2, duration: B2, ease: 'none', onUpdate: () => draw(fx.t) }, 0);
      tl.addLabel('b0', B0);

      // ================================================================ b1: four doors drop from the sky
      Kit.sink(tl, KI.words, B0 + 0.05, { dur: 0.4 });
      Kit.sink(tl, H0.words, B0 + 0.08, { dur: 0.45 });
      doors.forEach((d, i) => {
        const T = DROP[i];
        tl.to(d.el, { y: 0, duration: FALL, ease: 'power2.in' }, T - FALL);
        tl.to(d.blob, { autoAlpha: 1, scaleX: 1, duration: FALL, ease: 'power2.in' }, T - FALL);
        tl.to(d.el, { scaleX: 1.07, scaleY: 0.88, duration: 0.07, ease: 'power2.out' }, T);
        tl.to(d.el, { scaleX: 1, scaleY: 1, duration: 0.55, ease: 'elastic.out(1, 0.4)' }, T + 0.07);
        tl.call(k.sfx('whoosh', { gain: 0.3, rate: 1.4 + i * 0.05 }), null, T - FALL);
        tl.call(k.sfx('thud', { gain: 0.9, rate: 1 - i * 0.04 }), null, T - 0.01);
        Kit.shake(tl, cam, T, 7, 0.24, 5);
      });
      // the signs swing on their chains after each impact (damped)
      const swing = { t: DROP[0] };
      const setSwing = (t) => doors.forEach((d, i) => { const u = t - DROP[i];
        const a = u <= 0 ? 0 : (i % 2 ? 1 : -1) * 15 * Math.exp(-2.4 * u) * Math.sin(2 * Math.PI * 1.25 * u);
        d.hang.style.transform = `rotate(${a.toFixed(3)}deg)`; });
      tl.to(swing, { t: DROP[3] + 3.2, duration: DROP[3] + 3.2 - DROP[0], ease: 'none', onUpdate: () => setSwing(swing.t) }, DROP[0]);
      // Deniz: startle hop at the first thud, then looks at each door as it lands
      tl.to(g.el, { y: -20, duration: 0.12, ease: 'power2.out' }, DROP[0] + 0.02);
      tl.to(g.el, { y: 0, duration: 0.16, ease: 'power2.in' }, DROP[0] + 0.14);
      tl.to(g.eyes, { x: -6, y: -3, duration: 0.3, ease: 'power2.inOut' }, B0 + 0.05);
      tl.to(g.head, { rotation: -7, duration: 0.4, ease: 'power2.inOut' }, B0 + 0.05);
      tl.to(g.eyes, { x: 6, y: -2, duration: 0.3, ease: 'power2.inOut' }, DROP[2] - 0.35);
      tl.to(g.head, { rotation: 7, duration: 0.45, ease: 'power2.inOut' }, DROP[2] - 0.35);
      tl.to(g.eyes, { x: 0, y: 0, duration: 0.3, ease: 'power2.inOut' }, DROP[3] + 0.3);
      tl.to(g.head, { rotation: 0, duration: 0.4, ease: 'power2.inOut' }, DROP[3] + 0.3);
      // indecision: quick glances, three question marks pop
      tl.to(g.eyes, { x: -6, duration: 0.16, ease: 'power2.inOut' }, Q[0] - 0.05);
      tl.to(g.eyes, { x: 6, duration: 0.18, ease: 'power2.inOut' }, Q[1] - 0.05);
      tl.to(g.eyes, { x: 0, y: -3, duration: 0.2, ease: 'power2.inOut' }, Q[2]);
      tl.to(g.head, { rotation: 6, duration: 0.35, ease: 'back.out(2)' }, Q[2]);
      tl.to(g.mouth, { attr: { d: MOUTH.flat }, duration: 0.25 }, Q[0]);
      q3.forEach(({ q }, i) => {
        tl.fromTo(q, { scale: 0, rotation: -40, autoAlpha: 1 }, { scale: 1, rotation: [-12, 10, -2][i], autoAlpha: 1, duration: 0.45, ease: 'back.out(3)', immediateRender: false }, Q[i]);
        tl.call(k.sfx('pop', { gain: 0.5, rate: 1 + i * 0.12 }), null, Q[i]);
      });
      Kit.rise(tl, H1.words, HL1, { dur: 1.0, stagger: 0.06 });
      tl.addLabel('b1', B1);

      // ================================================================ b2: the coin flip lands on its edge
      Kit.sink(tl, H1.words, B1 + 0.05, { dur: 0.45 });
      tl.to(q3.map((o) => o.q), { scale: 0, autoAlpha: 0, duration: 0.25, ease: 'power2.in', stagger: 0.05 }, B1 + 0.05);
      tl.to(g.head, { rotation: 0, duration: 0.35, ease: 'power2.inOut' }, B1 + 0.1);
      tl.to(g.mouth, { attr: { d: MOUTH.smile }, duration: 0.3 }, B1 + 0.15);
      // arm + coin are one pure function of time (the coin sits on the hand until the flick)
      const flick = { t: 9.0 };
      tl.to(flick, { t: 10.7, duration: 1.7, ease: 'none', onUpdate: () => gsap.set(g.armR, { rotation: armAngle(flick.t) }) }, 9.0);
      const cf = { t: POP - 0.05 };
      tl.to(cf, { t: LAND + 4.2, duration: LAND + 4.25 - POP, ease: 'none', onUpdate: () => setCoin(cf.t) }, POP - 0.05);
      tl.call(k.sfx('pop', { gain: 0.45, rate: 1.3 }), null, POP);
      tl.call(k.sfx('click', { gain: 0.6 }), null, FL0 - 0.04);
      tl.call(k.sfx('whistle', { gain: 0.3, rate: 1.6 }), null, FL0 + 0.05);
      tl.call(k.sfx('click', { gain: 0.9, rate: 0.8 }), null, LAND - 0.01);
      tl.call(k.sfx('boing', { gain: 0.55, rate: 1.25 }), null, LAND + 0.05);
      [0.75, 1.1, 1.45].forEach((d, i) => tl.call(k.sfx('tick', { gain: 0.35 - i * 0.08, rate: 1.4 }), null, LAND + d));
      // eyes follow the coin
      tl.to(g.eyes, { x: 5, y: 2, duration: 0.25, ease: 'power2.inOut' }, POP);
      tl.to(g.eyes, { x: 2, y: -7, duration: 0.35, ease: 'power2.out' }, FL0 + 0.05);
      tl.to(g.eyes, { x: 3, y: 5, duration: 0.45, ease: 'power2.in' }, FL0 + TUP);
      tl.to(g.head, { rotation: 5, y: 3, duration: 0.5, ease: 'power2.out' }, LAND + 0.1);
      tl.to(g.mouth, { attr: { d: MOUTH.flat }, duration: 0.25 }, LAND + 0.25);
      // the shrug (arms out, palms up, head sinks between the shoulders, twice)
      tl.to(g.armL, { rotation: 62, duration: 0.3, ease: 'back.out(2)' }, SHRUG);
      tl.to(g.armR, { rotation: -62, duration: 0.3, ease: 'back.out(2)' }, SHRUG);
      tl.to(g.head, { y: 9, rotation: 7, duration: 0.3, ease: 'back.out(2)' }, SHRUG);
      tl.to(g.eyes, { x: 0, y: -2, duration: 0.25 }, SHRUG);
      [[0.42, 50, 3], [0.6, 62, 9], [0.8, 52, 4], [0.98, 62, 9]].forEach(([d, a, hy]) => {
        tl.to(g.armL, { rotation: a, duration: 0.16, ease: 'sine.inOut' }, SHRUG + d);
        tl.to(g.armR, { rotation: -a, duration: 0.16, ease: 'sine.inOut' }, SHRUG + d);
        tl.to(g.head, { y: hy, duration: 0.16, ease: 'sine.inOut' }, SHRUG + d);
      });
      tl.to(g.armL, { rotation: 0, duration: 0.5, ease: 'power2.inOut' }, SHRUG + 1.35);
      tl.to(g.armR, { rotation: 0, duration: 0.5, ease: 'power2.inOut' }, SHRUG + 1.35);
      tl.to(g.head, { y: 0, rotation: 0, duration: 0.5, ease: 'power2.inOut' }, SHRUG + 1.35);
      tl.call(k.sfx('drop', { gain: 0.35, rate: 1.2 }), null, SHRUG);
      Kit.rise(tl, H2.words, HL2, { dur: 1.0, stagger: 0.06 });
      // one big question... cracks into many small ones
      tl.to(g.eyes, { x: 0, y: -7, duration: 0.3, ease: 'power2.inOut' }, BIGQ);
      tl.fromTo(bigQ.q, { scale: 0, rotation: -30, autoAlpha: 1 }, { scale: 1, rotation: -4, autoAlpha: 1, duration: 0.6, ease: 'back.out(2.2)', immediateRender: false }, BIGQ);
      tl.call(k.sfx('pop', { gain: 0.7, rate: 0.8 }), null, BIGQ);
      for (let i = 0; i < 6; i++) tl.to(bigQ.q, { rotation: i % 2 ? -7 : 3, x: i % 2 ? -5 : 5, duration: 0.07, ease: 'sine.inOut' }, BURST - 0.5 + i * 0.07);
      tl.to(bigQ.q, { scale: 1.12, duration: 0.42, ease: 'power2.in' }, BURST - 0.45);
      tl.to(bigQ.q, { scale: 1.5, autoAlpha: 0, x: 0, rotation: 0, duration: 0.25, ease: 'power2.out' }, BURST);
      tl.call(k.sfx('crack', { gain: 0.7 }), null, BURST - 0.02);
      tl.call(k.sfx('pop', { gain: 0.5, rate: 1.4 }), null, BURST + 0.05);
      tl.call(k.source('Saaty, 1980'), null, BURST);
      smallQ.forEach(({ q }, j) => {
        const [x, y] = ARC[j];
        tl.fromTo(q, { x: 0, y: 0, scale: 0.4, rotation: 0, autoAlpha: 0 },
          { x: x - 960, y: y - 262, scale: 1, rotation: (j % 2 ? 1 : -1) * (8 + (j * 5) % 9), autoAlpha: 1, duration: 0.8, ease: 'expo.out', immediateRender: false }, BURST + j * 0.025);
        tl.call(k.sfx('tick', { gain: 0.25, rate: 1.2 + j * 0.06 }), null, BURST + 0.25 + j * 0.06);
      });
      tl.to(g.eyes, { y: 0, duration: 0.35, ease: 'power2.inOut' }, BURST + 0.6);
      tl.to(g.mouth, { attr: { d: MOUTH.smile }, duration: 0.35 }, BURST + 0.5);
      tl.addLabel('b2', B2);

      // initial deterministic state
      draw(0); setCoin(0); setSwing(0);

      // ---------------------------------------------------------------- ambient life
      const blink = (t) => { const a = wrap(t, 3.9), b = wrap(t + 1.6, 7.3); const c = Math.min(Math.abs(a - 0.08), Math.abs(b - 0.08));
        return c < 0.08 ? 0.12 + 0.88 * (c / 0.08) : 1; };
      return {
        tl,
        ambient(t) {
          const T = tl.time();
          g.svg.style.transform = `scale(${(1 - 0.006 * Math.sin(t * 2.2)).toFixed(4)},${(1 + 0.012 * Math.sin(t * 2.2)).toFixed(4)})`;
          const bl = blink(t); g.eyes.forEach((e) => e.setAttribute('ry', (7 * bl).toFixed(2)));
          g.tassel.setAttribute('transform', `rotate(${(5 * Math.sin(t * 1.7) + 2 * Math.sin(t * 3.1)).toFixed(2)} 168 86)`);
          doors.forEach((d, i) => { d.sway.style.transform = `rotate(${(0.9 * Math.sin(t * 1.05 + i * 1.7)).toFixed(3)}deg)`; });
          const bl2 = doors[2].blades; if (bl2) bl2.setAttribute('transform', `rotate(${wrap(t * 95, 360).toFixed(1)} 50 38)`);
          q3.forEach((o, i) => { o.w.style.transform = `translateY(${(5 * Math.sin(t * 2 + i * 2.1)).toFixed(2)}px)`; });
          smallQ.forEach((o, i) => { o.w.style.transform = `translateY(${(4 * Math.sin(t * 1.6 + i * 0.9)).toFixed(2)}px)`; });
          // the coin keeps trembling on its edge, never quite deciding
          const amp = sm(LAND + 3.0, LAND + 4.0, T);
          coinAmb.style.transform = `rotate(${(amp * (1.6 * Math.sin(t * 2.6) + 0.6 * Math.sin(t * 5.3))).toFixed(3)}deg)`;
        },
      };
    },
  });
})();
