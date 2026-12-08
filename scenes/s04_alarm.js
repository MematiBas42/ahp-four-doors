/* S4 — alarm. The consistency ratio.
   A notebook page ("FIRST DRAFT") swings in over the machine. Three criteria chips form a rock-paper-scissors loop:
   Learning > Pay > Life > Learning (arrows with rotated ">" badges). A spark chases round the loop faster and faster,
   the arrows heat up red, a CR gauge swings past the 0.10 line, the beacon flashes, the page shakes: CR = 0.26.
   Then the Life → Learning arrow flips, the loop opens into a clean ranking (Learning > Pay > Life), the needle drops
   into the teal zone: CR = 0.005 with a check mark. Every visible state is render(t) of timeline time t. */
(() => {
  const NUMS = window.NUM;
  const BAD = NUMS.bad_cr, GOOD = NUMS.criteria_cr;
  const LIMIT = 0.10;                 // Saaty's rule: CR < 0.10
  const VMAX = 0.30;                  // gauge full scale
  const INK = Art.INK, OK = Art.OK, ALARM = Art.ALARM, PAPER = '#F3EEE4';
  const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const lerp = (a, b, u) => a + (b - a) * u;
  const E = (n) => gsap.parseEase(n);
  const eIO2 = E('power2.inOut'), eIO3 = E('power3.inOut'), eO2 = E('power2.out'), eI2 = E('power2.in'), eO3 = E('power3.out'),
    eExpo = E('expo.out'), eBack = E('back.out(1.4)'), eBack2 = E('back.out(2.2)'), eSwing = E('back.out(2.6)'), eBounce = E('bounce.out');
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mixC = (a, b, u) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * u)).join(',')})`; };
  const fmtCR = (v) => (v >= 0.01 ? v.toFixed(2) : v.toFixed(3));   // 0.2629 → 0.26, 0.0054 → 0.005
  const bez = (a, c, b, u) => ({ x: (1 - u) * (1 - u) * a.x + 2 * u * (1 - u) * c.x + u * u * b.x,
    y: (1 - u) * (1 - u) * a.y + 2 * u * (1 - u) * c.y + u * u * b.y });
  const bezT = (a, c, b, u) => ({ x: 2 * (1 - u) * (c.x - a.x) + 2 * u * (b.x - c.x), y: 2 * (1 - u) * (c.y - a.y) + 2 * u * (b.y - c.y) });

  // ---------------------------------------------------------------- layout
  const NAMES = ['Learning', 'Pay', 'Life'];
  const TRI = { Learning: { x: 590, y: 440 }, Pay: { x: 900, y: 810 }, Life: { x: 280, y: 810 } };
  const COL = { Learning: { x: 600, y: 370 }, Pay: { x: 600, y: 620 }, Life: { x: 600, y: 870 } };
  const TRI_DX = 330;                 // in b0 the triangle sits centre stage; it moves left when the gauge arrives
  const CS = 1.25;                    // chip scale
  // arrows: geometric from → to (loop direction). Arrow 2 is drawn Life → Learning; after the fix it points the other way.
  const ARR = [['Learning', 'Pay'], ['Pay', 'Life'], ['Life', 'Learning']];
  const BULGE_T = [44, 44, 44], BULGE_C = [0, 0, 330];
  const G = { x: 1400, y: 640, R: 290 };          // gauge centre / radius

  // ---------------------------------------------------------------- timing
  const PAGE = 0.9;                                 // page lands
  const CHIP = [1.45, 1.7, 1.95];                   // Learning, Pay, Life pop
  const ADRAW = [2.35, 3.05, 4.0];                  // arrows draw in sync with the note
  const B0 = 5.1;
  const GIN = B0 + 0.3;                             // gauge slides in (after the triangle has made room)
  const C0 = B0 + 0.3, TA = B0 + 2.75;              // chase start, alarm (needle crosses into red)
  const NS = B0 + 2.2;                              // needle swing start
  const B1 = B0 + 4.4;
  const FL0 = B1 + 0.3, FL1 = B1 + 1.05;            // arrow flip
  const TF = B1 + 0.75;                             // alarm off
  const RK0 = B1 + 1.15, RK1 = B1 + 2.35;           // loop opens into the ranking
  const ND = B1 + 1.35;                             // needle drop
  const CK = B1 + 2.5;                              // check mark
  const B2 = B1 + 4.2;

  const chaseLaps = (t) => { const u = Math.max(0, Math.min(t, TA + 0.25) - C0); return 0.45 * u + 0.62 * u * u; };
  const needleV = (t) => {
    if (t < NS) return 0;
    if (t < ND) return BAD * eSwing(seg(t, NS, NS + 1.25));
    return lerp(BAD, GOOD, eBounce(seg(t, ND, ND + 1.15)));
  };
  const angOf = (v) => 180 + 180 * Math.min(1.08, Math.max(0, v / VMAX));     // degrees, screen coords

  Deck.scene({ step: 4,
    id: 'alarm', title: 'Consistency ratio', speaker: 'Furkan', music: 'act2', hud: 'dark',
    holds: [5, 6.3, 5],
    notes: [
      'People are not always consistent. In a first draft, Deniz said learning beats pay, pay beats life… and then life beats learning. That\'s rock, paper, scissors.',
      'AHP measures this. From the largest eigenvalue we get the consistency ratio. Above zero point one means: go back and think again. This draft scored zero point two six.',
      'Deniz fixed one answer, learning matters more than life after all, and the ratio dropped to zero point zero zero five. Now the weights can be trusted.',
    ],
    build(root, k) {
      const tl = gsap.timeline({ paused: true });
      const css = k.el('style', '', root);
      css.textContent = `
        .s-alarm { perspective: 2600px; perspective-origin: 0% 50%; }
        .s-alarm .page { left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 0 50%; backface-visibility: hidden;
          background-color: #F6F1E6;
          background-image: radial-gradient(ellipse 70% 60% at 30% 25%, rgba(255,255,255,.5), transparent 70%),
            linear-gradient(90deg, transparent 150px, rgba(215,53,43,.38) 150px, rgba(215,53,43,.38) 153px, transparent 153px),
            repeating-linear-gradient(180deg, transparent 0 52px, rgba(63,120,190,.17) 52px 54px);
          background-size: 1920px 1080px, 1920px 1080px, 1920px 54px; background-position: 0 0, 0 0, 0 22px; }
        .s-alarm .page .hole { position: absolute; left: 44px; width: 40px; height: 40px; border-radius: 50%;
          background: #D9D0BF; box-shadow: inset 3px 4px 0 rgba(30,27,24,.18); }
        .s-alarm .page .shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(30,20,10,.05), rgba(30,20,10,.5)); }
        .s-alarm .cam { left: 0; top: 0; width: 1920px; height: 1080px; }
        .s-alarm .cam > * { position: absolute; }
        .s-alarm .cw { left: 0; top: 0; }
        .s-alarm .cw .art-chip { left: 0 !important; top: 0 !important; }
        .s-alarm .kick { left: 200px; top: 70px; white-space: nowrap; }
        .s-alarm .kick .strike { position: absolute; left: -6px; right: -6px; top: 50%; height: 4px; margin-top: -2px; background: ${INK};
          transform-origin: 0 50%; }
        .s-alarm .kick2 { left: 380px; top: 70px; color: ${OK}; }
        .s-alarm .crnum { left: 0; top: 0; white-space: nowrap; font: 700 150px/0.9 var(--display);
          font-variation-settings: 'SOFT' 30, 'opsz' 144; letter-spacing: -.035em; font-variant-numeric: tabular-nums; }
        .s-alarm .crnum .k { font-size: 84px; color: ${INK}; letter-spacing: -.01em; margin-right: .18em; }
        .s-alarm .vig { left: 0; top: 0; width: 1920px; height: 1080px; pointer-events: none; opacity: 0;
          background: radial-gradient(ellipse at 50% 50%, transparent 45%, rgba(215,53,43,.38) 100%); }
        .s-alarm .ok { color: ${OK}; }
        .s-alarm .glab { font: 700 28px 'JetBrains Mono', monospace; }
        .s-alarm .badge { font: 800 46px 'Inter Tight', sans-serif; }
      `;

      // ---------------------------------------------------------------- page (the entrance)
      const page = k.el('div', 'page', root);
      [250, 540, 830].forEach((y) => { const h = k.el('div', 'hole', page); h.style.top = (y - 20) + 'px'; });
      const shade = k.el('div', 'shade', page);
      const cam = k.el('div', 'cam', root);
      gsap.set(cam, { x: 0, y: 0 });      // same transform before and after the shake (exact reverse seeking)
      const vig = k.el('div', 'vig', root);

      // ---------------------------------------------------------------- arrows + comet (SVG)
      const arrSvg = k.svg(`
        <svg viewBox="0 0 1920 1080">
          <defs><radialGradient id="al-glow"><stop offset="0" stop-color="#FFE7B0"/><stop offset=".35" stop-color="#FF8A3D" stop-opacity=".9"/>
            <stop offset="1" stop-color="${ALARM}" stop-opacity="0"/></radialGradient></defs>
          ${ARR.map(() => `<g class="arr">
            <path class="line" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
            <path class="hot" fill="none" stroke="${ALARM}" stroke-width="7" stroke-linecap="round" stroke-dasharray="18 22" opacity="0"/>
            <path class="head" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round" d="M0 0L-30 -16L-24 0L-30 16Z"/>
            <g class="badge"><circle r="34" fill="#FFFDF8" stroke="${INK}" stroke-width="5"/>
              <text class="badge" x="2" y="1" text-anchor="middle" dominant-baseline="central" fill="${INK}">&gt;</text></g>
          </g>`).join('')}
          <g class="comet">${Array.from({ length: 9 }, (_, j) => `<circle r="${(22 - j * 2).toFixed(0)}" fill="url(#al-glow)" opacity="${(1 - j / 9).toFixed(2)}"/>`).join('')}
            <circle class="core" r="8" fill="#FFF6DD"/></g>
        </svg>`, cam);
      const arrs = [...arrSvg.querySelectorAll('.arr')].map((g) => ({ g, line: g.querySelector('.line'), hot: g.querySelector('.hot'),
        head: g.querySelector('.head'), badge: g.querySelector('g.badge'), bc: g.querySelector('g.badge circle'), bt: g.querySelector('g.badge text') }));
      const comet = arrSvg.querySelector('.comet'), cometC = [...comet.querySelectorAll('circle')];

      // ---------------------------------------------------------------- chips (wrapper = tl position, chip = ambient bob)
      const chips = {};
      NAMES.forEach((n) => {
        const cw = k.el('div', 'cw', cam);
        const el = Art.chip(k, cw, { crit: n, x: 0, y: 0, size: 56 });
        chips[n] = { cw, el, w: el.offsetWidth * CS, h: el.offsetHeight * CS, w0: el.offsetWidth, h0: el.offsetHeight };
      });

      // ---------------------------------------------------------------- gauge (SVG) + beacon
      const arcP = (v0, v1, r) => {
        const a0 = angOf(v0) * Math.PI / 180, a1 = angOf(v1) * Math.PI / 180;
        return `M${(G.x + r * Math.cos(a0)).toFixed(1)} ${(G.y + r * Math.sin(a0)).toFixed(1)}A${r} ${r} 0 0 1 ${(G.x + r * Math.cos(a1)).toFixed(1)} ${(G.y + r * Math.sin(a1)).toFixed(1)}`;
      };
      const pol = (v, r) => { const a = angOf(v) * Math.PI / 180; return { x: G.x + r * Math.cos(a), y: G.y + r * Math.sin(a) }; };
      const ticks = [];
      for (let v = 0; v <= VMAX + 1e-9; v += 0.02) { const a = pol(v, G.R - 34), b = pol(v, G.R - (Math.round(v * 100) % 10 ? 52 : 64)); ticks.push(`M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`); }
      const thA = pol(LIMIT, G.R - 70), thB = pol(LIMIT, G.R + 44), thL = pol(LIMIT, G.R + 80), zL = pol(0, G.R + 48);
      const BC = { x: G.x, y: G.y - G.R - 92 };     // beacon
      const gaugeSvg = k.svg(`
        <svg viewBox="0 0 1920 1080"><g class="gauge">
          <path d="M${G.x - G.R - 52} ${G.y + 36}A${G.R + 52} ${G.R + 52} 0 0 1 ${G.x + G.R + 52} ${G.y + 36}Z" fill="rgba(30,27,24,.14)" transform="translate(10 12)"/>
          <path d="M${G.x - G.R - 52} ${G.y + 36}A${G.R + 52} ${G.R + 52} 0 0 1 ${G.x + G.R + 52} ${G.y + 36}Z" fill="#FFFDF8" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
          <path d="${arcP(0, LIMIT, G.R)}" fill="none" stroke="${OK}" stroke-width="42"/>
          <path d="${arcP(LIMIT, VMAX, G.R)}" fill="none" stroke="${ALARM}" stroke-width="42"/>
          <path d="${arcP(0, VMAX, G.R + 21)}" fill="none" stroke="${INK}" stroke-width="5"/>
          <path d="${arcP(0, VMAX, G.R - 21)}" fill="none" stroke="${INK}" stroke-width="5"/>
          <path d="${ticks.join('')}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
          <path d="M${thA.x.toFixed(1)} ${thA.y.toFixed(1)}L${thB.x.toFixed(1)} ${thB.y.toFixed(1)}" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 13"/>
          <text class="glab" x="${thL.x.toFixed(1)}" y="${thL.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" fill="${INK}">0.10</text>
          <text class="glab" x="${(zL.x - 4).toFixed(1)}" y="${(zL.y + 4).toFixed(1)}" text-anchor="end" dominant-baseline="central" fill="${INK}">0</text>
          <g class="needle"><g class="needleJ">
            <path d="M${G.x - 26} ${G.y}L${G.x} ${G.y - 13}L${G.x + G.R - 46} ${G.y - 3}L${G.x + G.R - 30} ${G.y}L${G.x + G.R - 46} ${G.y + 3}L${G.x} ${G.y + 13}Z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
          </g></g>
          <circle cx="${G.x}" cy="${G.y}" r="26" fill="${INK}"/><circle cx="${G.x}" cy="${G.y}" r="10" fill="#FFFDF8"/>
          <g class="beacon">
            <g class="rays" opacity="0"><path d="M${BC.x} ${BC.y}L${BC.x + 330} ${BC.y - 70}L${BC.x + 330} ${BC.y + 70}Z" fill="${ALARM}" opacity=".22"/>
              <path d="M${BC.x} ${BC.y}L${BC.x - 330} ${BC.y - 70}L${BC.x - 330} ${BC.y + 70}Z" fill="${ALARM}" opacity=".22"/></g>
            <rect x="${BC.x - 70}" y="${BC.y + 30}" width="140" height="24" rx="6" fill="${INK}"/>
            <path class="dome" d="M${BC.x - 52} ${BC.y + 32}V${BC.y}A52 52 0 0 1 ${BC.x + 52} ${BC.y}V${BC.y + 32}Z" fill="#E7D3CC" stroke="${INK}" stroke-width="6"/>
            <path class="glow" d="M${BC.x - 52} ${BC.y + 32}V${BC.y}A52 52 0 0 1 ${BC.x + 52} ${BC.y}V${BC.y + 32}Z" fill="#FF6A55" stroke="${INK}" stroke-width="6" opacity="0"/>
            <path d="M${BC.x - 30} ${BC.y - 8}A32 32 0 0 1 ${BC.x - 6} ${BC.y - 32}" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="8" stroke-linecap="round"/>
            <path class="check" d="M${BC.x - 22} ${BC.y + 4}L${BC.x - 5} ${BC.y + 20}L${BC.x + 26} ${BC.y - 16}" fill="none" stroke="#FFFDF8" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
          </g>
        </g></svg>`, cam);
      const gauge = gaugeSvg.querySelector('.gauge'), needle = gaugeSvg.querySelector('.needle'), needleJ = gaugeSvg.querySelector('.needleJ');
      const dome = gaugeSvg.querySelector('.dome'), glow = gaugeSvg.querySelector('.glow'), rays = gaugeSvg.querySelector('.rays');
      const check = gaugeSvg.querySelector('.check');
      const CKL = 22 + 17 * Math.SQRT2 + 31 * Math.SQRT2 + 10;
      check.style.strokeDasharray = CKL;

      // the big number
      const crnum = k.el('div', 'crnum', cam, '<span class="k">CR =</span><span class="v"></span>');
      const crv = crnum.querySelector('.v');

      // text
      const kick = k.el('div', 'kicker kick', cam, 'First draft');
      const strike = k.el('div', 'strike', kick);
      const kick2 = k.el('div', 'kicker kick2', cam, 'Fixed');
      const H0 = Kit.headline(k, cam, 'What if the answers contradict each other?', { x: 200, y: 104, size: 64, width: 900 });
      const H1 = Kit.headline(k, cam, 'AHP *catches* it.', { x: 200, y: 104, size: 64, width: 900 });
      const H2 = Kit.headline(k, cam, 'Fix one answer. {ok}Consistent.{/}', { x: 200, y: 104, size: 64, width: 900 });
      gsap.set([...H0.words, ...H1.words, ...H2.words], { yPercent: 115 });

      // ---------------------------------------------------------------- geometry per frame
      const chipPos = (n, t) => {
        const u = eIO3(seg(t, RK0, RK1)), dx = TRI_DX * (1 - eIO3(seg(t, B0, B0 + 0.7)));
        return { x: lerp(TRI[n].x + dx, COL[n].x, u), y: lerp(TRI[n].y, COL[n].y, u) };
      };
      const trim = (c, toward, n, extra = 14) => {   // point on the chip outline (ellipse) towards `toward`
        const dx = toward.x - c.x, dy = toward.y - c.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
        const a = chips[n].w / 2 + extra, b = chips[n].h / 2 + extra;
        const r = 1 / Math.sqrt((ux / a) ** 2 + (uy / b) ** 2);
        return { x: c.x + ux * r, y: c.y + uy * r };
      };
      const arrowGeom = (j, t) => {
        const [fa, fb] = ARR[j], A = chipPos(fa, t), B = chipPos(fb, t);
        const u = eIO3(seg(t, RK0, RK1)), bulge = lerp(BULGE_T[j], BULGE_C[j], u);
        const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1;
        const C = { x: (A.x + B.x) / 2 + (dy / L) * bulge, y: (A.y + B.y) / 2 + (-dx / L) * bulge };
        const p0 = trim(A, C, fa), p1 = trim(B, C, fb, 22);
        return { p0, c: C, p1 };
      };

      // ---------------------------------------------------------------- render(t)
      let lastTxt = '';
      function render(t) {
        // page swings in from the hinge on the left, bounces once on the desk
        const pp = seg(t, 0, PAGE);
        const ang = pp < 1 ? -96 * (1 - eI2(pp)) : 5 * Math.sin(Math.PI * seg(t, PAGE, PAGE + 0.32)) * (1 - seg(t, PAGE, PAGE + 0.32));
        page.style.transform = `rotateY(${ang.toFixed(3)}deg)`;
        shade.style.opacity = (1 - eI2(pp)).toFixed(3);

        // chips
        NAMES.forEach((n, i) => {
          const p = seg(t, CHIP[i], CHIP[i] + 0.55), c = chipPos(n, t), ch = chips[n];
          const s = eBack2(p);
          ch.cw.style.transform = `translate(${(c.x - ch.w0 / 2).toFixed(1)}px,${(c.y - ch.h0 / 2).toFixed(1)}px) scale(${(s * CS).toFixed(4)})`;
          ch.cw.style.transformOrigin = `${ch.w0 / 2}px ${ch.h0 / 2}px`;
          ch.cw.style.opacity = p > 0 ? 1 : 0;
        });

        // arrows
        const heat = seg(t, C0 + 0.4, TA) * (1 - seg(t, TF, TF + 0.5));
        const flip = eIO3(seg(t, FL0, FL1));
        const laps = chaseLaps(t);
        arrs.forEach((a, j) => {
          const g = arrowGeom(j, t);
          const d = `M${g.p0.x.toFixed(1)} ${g.p0.y.toFixed(1)}Q${g.c.x.toFixed(1)} ${g.c.y.toFixed(1)} ${g.p1.x.toFixed(1)} ${g.p1.y.toFixed(1)}`;
          a.line.setAttribute('d', d); a.hot.setAttribute('d', d);
          const dp = seg(t, ADRAW[j], ADRAW[j] + (j === 2 ? 0.75 : 0.5));
          const len = a.line.getTotalLength();
          if (dp < 1) { a.line.style.strokeDasharray = `${len} ${len + 10}`; a.line.style.strokeDashoffset = (len * (1 - eIO2(dp))).toFixed(1); }
          else { a.line.style.strokeDasharray = 'none'; a.line.style.strokeDashoffset = 0; }
          a.line.style.opacity = dp > 0 ? 1 : 0;
          const flipped = j === 2 ? flip : 0;          // only the Life → Learning arrow turns round
          const isFix = j === 2 ? Math.sin(Math.PI * seg(t, FL0, FL1 + 0.5)) : 0;
          const col = isFix > 0.01 ? mixC(INK, OK, isFix) : mixC(INK, ALARM, heat);
          a.line.setAttribute('stroke', col);
          // red dashes race along the hot arrows
          a.hot.setAttribute('opacity', (heat * 0.9).toFixed(3));
          a.hot.style.strokeDashoffset = (-laps * 260).toFixed(1);
          // head: at p1 for the loop direction, slides to p0 when flipped
          const hp = eBack2(seg(t, ADRAW[j] + 0.38, ADRAW[j] + 0.7));
          const endU = flipped < 0.5 ? 1 : 0, hs = hp * Math.abs(1 - 2 * flipped);
          const P = bez(g.p0, g.c, g.p1, endU), T = bezT(g.p0, g.c, g.p1, endU);
          const hang = Math.atan2(T.y, T.x) * 180 / Math.PI + (endU ? 0 : 180);
          a.head.setAttribute('transform', `translate(${P.x.toFixed(1)} ${P.y.toFixed(1)}) rotate(${hang.toFixed(2)}) scale(${hs.toFixed(4)})`);
          a.head.setAttribute('fill', col); a.head.setAttribute('stroke', col);
          // badge ">" at the middle, rotated along the arrow; flips 180° with a spin
          const bp = eBack2(seg(t, ADRAW[j] + 0.45, ADRAW[j] + 0.85));
          const M = bez(g.p0, g.c, g.p1, 0.5), MT = bezT(g.p0, g.c, g.p1, 0.5);
          const bang = Math.atan2(MT.y, MT.x) * 180 / Math.PI + 180 * flipped;
          const pulse = 1 + 0.22 * Math.sin(Math.PI * seg(t, FL0, FL1)) * (j === 2 ? 1 : 0);
          a.badge.setAttribute('transform', `translate(${M.x.toFixed(1)} ${M.y.toFixed(1)}) rotate(${bang.toFixed(2)}) scale(${(bp * pulse).toFixed(4)})`);
          a.bc.setAttribute('stroke', col); a.bt.setAttribute('fill', col);
        });

        // comet chases the loop: Learning → Pay → Life → Learning
        const cv = seg(t, C0, C0 + 0.3) * (1 - seg(t, TA - 0.05, TA + 0.2));
        comet.setAttribute('opacity', cv.toFixed(3));
        if (cv > 0) {
          const speed = 0.45 + 1.24 * Math.max(0, Math.min(t, TA + 0.25) - C0);
          const geo = arrs.map((a, j) => arrowGeom(j, t));
          cometC.forEach((c, q) => {
            const ph = laps - q * 0.011 * speed, f = ((ph % 1) + 1) % 1, s3 = f * 3, j = Math.min(2, Math.floor(s3));
            const P = bez(geo[j].p0, geo[j].c, geo[j].p1, s3 - j);
            c.setAttribute('cx', P.x.toFixed(1)); c.setAttribute('cy', P.y.toFixed(1));
          });
        }

        // gauge slides in, needle, number
        const gp = seg(t, GIN, GIN + 0.9);
        gauge.setAttribute('transform', `translate(${(720 * (1 - eO3(gp))).toFixed(1)} 0)`);
        gauge.setAttribute('opacity', seg(gp, 0, 0.25).toFixed(3));
        const v = needleV(t);
        needle.setAttribute('transform', `rotate(${angOf(v).toFixed(2)} ${G.x} ${G.y})`);
        const shown = Math.min(v, BAD);
        const txt = fmtCR(t >= ND + 1.15 ? GOOD : shown);
        if (txt !== lastTxt) { lastTxt = txt; crv.textContent = txt; }
        crv.style.color = shown > LIMIT ? ALARM : OK;
        const np = seg(t, NS, NS + 0.5), nf = seg(t, ND, ND + 0.4);
        crnum.style.opacity = seg(np, 0, 0.3).toFixed(3);
        const sq = 1 + 0.08 * Math.sin(Math.PI * seg(t, TA, TA + 0.3)) + 0.06 * Math.sin(Math.PI * nf);
        crnum.style.transform = `translate(${G.x}px,${G.y + 70}px) translate(-50%,0) scale(${(lerp(0.6, 1, eBack(np)) * sq).toFixed(4)})`;

        // beacon base colour (flashing is ambient)
        const alarm = t >= TA && t < TF, fixed = t >= TF;
        dome.setAttribute('fill', fixed ? OK : alarm ? '#A8271F' : '#E7D3CC');
        check.style.strokeDashoffset = (CKL * (1 - eO3(seg(t, CK, CK + 0.4)))).toFixed(1);
        check.setAttribute('opacity', t >= CK ? 1 : 0);

        // kicker: FIRST DRAFT gets struck through, FIXED appears
        strike.style.transform = `scaleX(${eO3(seg(t, FL0 + 0.1, FL0 + 0.45)).toFixed(4)})`;
        const kp = seg(t, FL0 + 0.35, FL0 + 0.8);
        kick2.style.opacity = kp.toFixed(3);
        kick2.style.transform = `translateY(${(12 * (1 - eO3(kp))).toFixed(1)}px)`;
      }

      const pr = { t: 0 };
      tl.to(pr, { t: B2, duration: B2, ease: 'none', onUpdate: () => render(pr.t) }, 0);
      render(0);

      // ---------------------------------------------------------------- text, shake, sources, sounds
      tl.fromTo(kick, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out' }, 1.0);
      Kit.rise(tl, H0.words, 1.15, { dur: 1.0, stagger: 0.05 });
      tl.call(k.source(''), null, 0.01);
      tl.call(k.source('Saaty, 1980'), null, 1.2);
      tl.call(k.sfx('flap', { gain: 0.8, rate: 0.9 }), null, PAGE - 0.08);
      tl.call(k.sfx('whoosh', { gain: 0.45, rate: 1.1 }), null, 0.15);
      NAMES.forEach((n, i) => tl.call(k.sfx('pop', { gain: 0.55, rate: 1 + i * 0.12 }), null, CHIP[i] + 0.05));
      ADRAW.forEach((a, j) => tl.call(k.sfx('scribble', { gain: j === 2 ? 0.55 : 0.4, rate: 1 + j * 0.1 }), null, a));
      tl.call(k.sfx('boing', { gain: 0.4 }), null, ADRAW[2] + 0.8);
      tl.addLabel('b0', B0);

      Kit.sink(tl, H0.words, B0 + 0.02, { dur: 0.4 });
      Kit.rise(tl, H1.words, B0 + 0.35, { dur: 1.0, stagger: 0.06 });
      tl.call(k.sfx('whoosh', { gain: 0.6 }), null, GIN);
      tl.call(k.sfx('rise', { gain: 0.6 }), null, C0);
      tl.call(k.sfx('whistle', { gain: 0.3, rate: 1.3 }), null, NS + 0.1);
      tl.call(k.sfx('slam', { gain: 0.85 }), null, TA);
      tl.call(k.sfx('crack', { gain: 0.5 }), null, TA + 0.02);
      tl.call(k.sfx('hum', { gain: 0.5, rate: 1.4 }), null, TA + 0.1);
      Kit.shake(tl, cam, TA, 16, 0.6, 10);
      tl.addLabel('b1', B1);

      Kit.sink(tl, H1.words, B1 + 0.02, { dur: 0.4 });
      Kit.rise(tl, H2.words.slice(0, -1), B1 + 0.3, { dur: 1.0, stagger: 0.06 });
      Kit.rise(tl, H2.words.slice(-1), ND + 0.75, { dur: 1.0 });
      tl.call(k.sfx('flap', { gain: 0.7, rate: 1.2 }), null, FL0 + 0.1);
      tl.call(k.sfx('scribble', { gain: 0.35 }), null, FL0 + 0.15);
      tl.call(k.sfx('whoosh', { gain: 0.55, rate: 0.9 }), null, RK0 + 0.05);
      tl.call(k.sfx('drop', { gain: 0.6 }), null, ND);
      tl.call(k.sfx('thud', { gain: 0.5 }), null, ND + 0.42);
      tl.call(k.sfx('stamp', { gain: 0.5, rate: 1.2 }), null, CK);
      tl.call(k.sfx('shimmer', { gain: 0.55 }), null, CK + 0.05);
      tl.addLabel('b2', B2);

      // ---------------------------------------------------------------- ambient: beacon flashes while the alarm is on,
      // red vignette pulses, needle trembles, chips bob gently
      return {
        tl,
        ambient(at) {
          const T = tl.time();
          const on = seg(T, TA, TA + 0.15) * (1 - seg(T, TF - 0.1, TF + 0.2));
          const flash = 0.5 + 0.5 * Math.sin(at * 13);
          glow.setAttribute('opacity', (on * flash).toFixed(3));
          rays.setAttribute('opacity', on.toFixed(3));
          rays.setAttribute('transform', `rotate(${((at * 240) % 360).toFixed(1)} ${BC.x} ${BC.y})`);
          vig.style.opacity = (on * (0.35 + 0.65 * flash)).toFixed(3);
          const jit = (T >= NS ? 1 : 0) * (on ? 1.6 : 0.35) * Math.sin(at * 31) * Math.sin(at * 7.3);
          needleJ.setAttribute('transform', `rotate(${jit.toFixed(3)} ${G.x} ${G.y})`);
          NAMES.forEach((n, i) => {
            const shiver = on * 2.5 * Math.sin(at * 40 + i * 2);
            chips[n].el.style.transform = `translate(${shiver.toFixed(2)}px,${(4 * Math.sin(at * 1.6 + i * 2.1)).toFixed(2)}px)`;
            chips[n].el.style.boxShadow = on ? `0 0 0 ${(6 * flash).toFixed(1)}px rgba(215,53,43,.35)` : 'none';
          });
        },
      };
    },
  });
})();
