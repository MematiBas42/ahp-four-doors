/* S3 — iterate. Power iteration as a machine.
   The filled pairwise matrix from S2 (same Art.matrix, same place, same size) becomes a machine while the camera pulls
   back: a gear-shaped iris covers S2, a casing, hopper, gears, chimney and an output chute assemble around the table.
   Four equal bars (25 % each) dive into the hopper; the machine multiplies (row flashes = A·x) and normalises (/ Σ),
   the bars tumble out of the chute with new heights (history[k]). Round 1 jumps, rounds 2-4 loop faster and barely
   move (Δ 0.22 → 0.012 → 0.0005 → 0.00005), then the padlock clicks and Learning gets its big number.
   Every visible state is render(t) of timeline time t (seekable both ways). */
(() => {
  const NUMS = window.NUM;
  const CRITS = NUMS.criteria;                       // Pay, Learning, Stability, Life
  const HIST = NUMS.power_iteration.history;         // start + 4 rounds
  const DEL = NUMS.power_iteration.deltas;           // one per round
  const WFIN = NUMS.criteria_weights;
  const AM = NUMS.criteria_matrix;
  const NR = DEL.length;
  const FR = NUMS.first_round;                       // {x0, Ax, sum, x1}: the worked round
  const INK = Art.INK, PAPER = '#F3EEE4', OK = Art.OK, GOLD = Art.GOLD;
  const LEARN_DARK = '#1F6890';                      // Learning blue, darkened for text contrast on paper
  const iL = CRITS.indexOf('Learning');

  const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const lerp = (a, b, u) => a + (b - a) * u;
  const E = (n) => gsap.parseEase(n);
  const eIO1 = E('power1.inOut'), eIO2 = E('power2.inOut'), eO2 = E('power2.out'), eI2 = E('power2.in'),
    eO3 = E('power3.out'), eExpo = E('expo.out'), eBack = E('back.out(1.4)'), eBack2 = E('back.out(2.2)'), eBack3 = E('back.out(1.7)');
  const bez = (a, b, c, u) => ({ x: (1 - u) * (1 - u) * a.x + 2 * u * (1 - u) * b.x + u * u * c.x,
    y: (1 - u) * (1 - u) * a.y + 2 * u * (1 - u) * b.y + u * u * c.y });
  const fmtCell = (v) => (v >= 1 ? String(Math.round(v)) : '1/' + Math.round(1 / v));
  // 0.22076 → 0.22, 0.01215 → 0.012, 0.00052 → 0.0005, 0.00005 → 0.00005
  const fmtD = (d) => d.toFixed(Math.max(0, -Math.floor(Math.log10(d)) + (d >= 0.01 ? 1 : 0)));
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const tint = (h, a) => hex(h).map((v) => 255 + (v - 255) * a);
  const mix = (h, a) => `rgb(${tint(h, a).map((v) => Math.round(v)).join(',')})`;

  // ---------------------------------------------------------------- geometry (stage px; world = stage at rest)
  const CELL = 130, HD = Math.round(CELL * 0.8), MSZ0 = HD + 4 * CELL;     // 624: S2's matrix size
  const SEAM = { x: 1080, y: 250 };                                         // S2's matrix position
  const MS = 0.75, MX = 1180, MY = 330, MSZ = MSZ0 * MS;                    // matrix inside the machine
  const MCX = MX + MSZ / 2, MCY = MY + MSZ / 2;
  const CAS = { x: MX - 34, y: MY - 34, w: MSZ + 68, h: MSZ + 68 };
  const HX = MCX, HY = 150;                                                 // hopper mouth
  const CA = { x: 1196, y: 650 }, CB = { x: 1046, y: 738 };                 // chute axis: inside → mouth
  const CLEN = Math.hypot(CB.x - CA.x, CB.y - CA.y);
  const CD = { x: (CB.x - CA.x) / CLEN, y: (CB.y - CA.y) / CLEN };
  const CANG = Math.atan2(CD.y, CD.x) * 180 / Math.PI;
  const TH_C = Math.atan2(CD.x, -CD.y) * 180 / Math.PI;                    // bar rotation: top leads down the chute
  const GA = { x: 1706, y: 388, r: 96, n: 12 }, GB = { x: 1722, y: 528, r: 60, n: 8 };
  const CH = { x: 1636, y: 222 };                                           // chimney top
  const CAM0 = { s: 1 / MS, x: SEAM.x - MX / MS, y: SEAM.y - MY / MS };     // camera: matrix exactly where S2 left it
  const SX = [260, 450, 640, 830], BY = 900, BW = 120, PXU = 1000;          // bar slots, baseline, px per unit weight
  const DISP = { x: CAS.x, y: 856, w: CAS.w, h: 96 };
  const CARD = { x: 112, y: 202 };                                         // worked-row card (left, above the bars)

  // ---------------------------------------------------------------- timing (scene-local seconds)
  const TGROW = 2.85, TLAB = TGROW + 0.5;
  const B0 = 5.0;
  const F = [0, 1, 0.5, 0.36, 0.28];         // speed factor per round (round 1 slow, then faster and faster)
  const RL = 5.3;                            // base length of one round
  const STG = 0.1;                           // base stagger between bars
  const P = { antic: 0.3, fly: 1.15, drop: 1.45, cr0: 1.5, cr1: 3.0, out: 3.0, chute: 3.4, land: 4.3 };
  // round 1 is the worked example: its multiply/normalise phase is stretched (raw s since RS[1] → canonical u)
  const WA = 3.6, WB = 1.6;                  // raw length of the multiply and the normalise phase in round 1
  const WK = [[0, 0], [1.8, 1.8], [1.8 + WA, 2.6], [1.8 + WA + WB, 3.0]];
  const W1 = (x) => {                        // raw → canonical
    for (let j = 1; j < WK.length; j++) if (x < WK[j][0]) return lerp(WK[j - 1][1], WK[j][1], (x - WK[j - 1][0]) / (WK[j][0] - WK[j - 1][0]));
    return x - WK[3][0] + WK[3][1];
  };
  const IW1 = (u) => {                       // canonical → raw
    for (let j = 1; j < WK.length; j++) if (u < WK[j][1]) return lerp(WK[j - 1][0], WK[j][0], (u - WK[j - 1][1]) / (WK[j][1] - WK[j - 1][1]));
    return u - WK[3][1] + WK[3][0];
  };
  const uR = (r, x) => (r === 1 ? W1(x) : x);                    // x = (t - RS[r]) / F[r]
  const atR = (r, u) => RS[r] + (r === 1 ? IW1(u) : u) * F[r];  // scene time of canonical u in round r
  const EXT1 = IW1(RL) - RL;
  // worked-row beats (raw s since RS[1])
  const TCARD = 1.6, TT = [2.2, 2.85, 3.5, 4.15], TEQ = 4.85, TL2A = 5.55, TL2B = 5.85;
  const TR0 = IW1(P.land) + STG * iL + 0.12, TR1 = TR0 + 0.8;   // Learning (index 1) lands, then rises to x1
  const RS = [0];
  RS[1] = B0 + 0.5;
  const B1 = RS[1] + RL * F[1] + EXT1 + 0.45;
  RS[2] = B1 + 0.35;
  for (let r = 3; r <= NR; r++) RS[r] = RS[r - 1] + RL * F[r - 1] + 0.05;
  const TLOCK = RS[NR] + RL * F[NR] + 0.1;
  const B2 = TLOCK + 2.2;
  const rel = (d) => DEL[d] / DEL[0];
  const AMP = [0, ...DEL.map((d, j) => 10 * Math.pow(rel(j), 0.33))];             // machine shake per round
  const WOB = [0, ...DEL.map((d, j) => 0.012 + 0.2 * Math.pow(rel(j), 0.42))];     // landing wobble per round

  // gear outline (polygon with trapezoid teeth), centred at 0 0
  const gearD = (R, n, depth = 0.2) => {
    let d = '';
    const ri = R * (1 - depth);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2, s = (Math.PI * 2) / n;
      [[0, ri], [0.14, R], [0.36, R], [0.5, ri], [0.75, ri]].forEach(([f, r], q) => {
        const x = Math.cos(a + f * s) * r, y = Math.sin(a + f * s) * r;
        d += (j + q ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
      });
    }
    return d + 'Z';
  };
  const gearPts = (cx, cy, R, rot, n = 14) => {
    const pts = [], s = (Math.PI * 2) / n;
    for (let j = 0; j < n; j++) {
      const a = rot + j * s;
      [[0, 0.86], [0.12, 1], [0.38, 1], [0.5, 0.86], [0.75, 0.86]].forEach(([f, r]) =>
        pts.push([(cx + Math.cos(a + f * s) * R * r).toFixed(1), (cy + Math.sin(a + f * s) * R * r).toFixed(1)]));
    }
    return pts;
  };

  Deck.scene({ step: 3,
    id: 'iterate', title: 'Power iteration', speaker: 'Furkan', music: 'act2', hud: 'dark',
    holds: [9, 5, 8],
    notes: [
      'Now we turn this table into weights. AHP uses the principal eigenvector, and we find it numerically with the power method. Start with equal weights: twenty-five percent each.',
      'One round, by hand: the learning row times the current weights gives two point seven five. Divide by the total of all rows, five point eight four, and learning becomes forty-seven percent. Multiply, normalise, repeat.',
      'Repeat. The changes shrink fast. After four rounds the weights are stable: learning forty-eight percent, pay twenty-seven, life sixteen, stability nine.',
    ],
    build(root, k) {
      const tl = gsap.timeline({ paused: true });
      const css = k.el('style', '', root);
      css.textContent = `
        .s-iterate .bg { left: 0; top: 0; width: 1920px; height: 1080px; background-color: ${PAPER};
          background-image: radial-gradient(ellipse 70% 60% at 28% 22%, rgba(255,255,255,.45), transparent 70%),
            linear-gradient(rgba(30,27,24,.045) 2px, transparent 2px), linear-gradient(90deg, rgba(30,27,24,.045) 2px, transparent 2px);
          background-size: 1920px 1080px, 48px 48px, 48px 48px; }
        .s-iterate .world { left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 0 0; will-change: transform; }
        .s-iterate .world > *, .s-iterate .mach > *, .s-iterate .barsL > * { position: absolute; }
        .s-iterate .mach, .s-iterate .barsL { left: 0; top: 0; width: 1920px; height: 1080px; }
        .s-iterate .mach { transform-origin: ${MCX}px ${CAS.y + CAS.h}px; }
        .s-iterate .anc { left: 0; top: 0; width: 0; height: 0; transform-origin: 0 0; }
        .s-iterate .bar { position: absolute; left: ${-BW / 2}px; width: ${BW}px; border: 5px solid ${INK};
          border-radius: 14px 14px 4px 4px; box-shadow: inset 14px 0 0 rgba(255,255,255,.28), inset 0 -10px 0 rgba(0,0,0,.08); }
        .s-iterate .ghost { width: ${BW}px; margin-left: ${-BW / 2}px; border: 4px dashed rgba(30,27,24,.42);
          border-radius: 14px 14px 4px 4px; }
        .s-iterate .shelf { left: 150px; top: ${BY}px; width: 800px; height: 8px; margin-top: -1px; border-radius: 4px;
          background: ${INK}; transform-origin: 0 50%; }
        .s-iterate .slot { top: ${BY + 16}px; width: 190px; margin-left: -95px; display: flex; flex-direction: column;
          align-items: center; gap: 4px; font: 700 19px/1 var(--mono); letter-spacing: .12em; text-transform: uppercase;
          color: #4A443D; transform-origin: 50% 0; }
        .s-iterate .lab { left: 0; top: 0; font: 700 36px/1 var(--mono); color: ${INK}; white-space: nowrap;
          transform-origin: 50% 100%; letter-spacing: -.02em; }
        .s-iterate .bignum { left: 0; top: 0; font: 700 168px/0.9 var(--display); font-variation-settings: 'SOFT' 30, 'opsz' 144;
          letter-spacing: -.04em; color: ${LEARN_DARK}; white-space: nowrap; transform-origin: 50% 100%; }
        .s-iterate .bignum small { font-size: .5em; letter-spacing: 0; margin-left: .06em; }
        .s-iterate .kick { left: 120px; top: 62px; }
        .s-iterate .eqt { font: 700 31px 'JetBrains Mono', monospace; }
        .s-iterate .dt { font: 700 36px 'JetBrains Mono', monospace; }
        .s-iterate .rowhi { border: 7px solid ${Art.CRIT.Learning.c}; border-radius: 16px; z-index: 3; pointer-events: none;
          box-shadow: 0 0 0 4px rgba(255,255,255,.7), 0 0 26px rgba(46,134,193,.45); }
        .s-iterate .card { left: ${CARD.x}px; top: ${CARD.y}px; padding: 24px 30px 16px; background: #FFFDF8; border: 5px solid ${INK};
          border-radius: 20px; box-shadow: 10px 12px 0 rgba(30,27,24,.14); transform-origin: 100% 50%; white-space: nowrap;
          font: 700 36px/1.42 var(--mono); color: ${INK}; letter-spacing: -.01em; }
        .s-iterate .card .ln { display: block; height: 51px; }
        .s-iterate .card .tm { display: inline-block; white-space: pre; transform-origin: 50% 60%; }
        .s-iterate .card .v { color: ${LEARN_DARK}; }
        .s-iterate .card .op { color: #8A847A; }
        .s-iterate .card .res { color: ${LEARN_DARK}; background: ${mix(Art.CRIT.Learning.c, 0.2)}; border-radius: 8px; padding: 0 6px; margin: 0 -6px; }
        .s-iterate .card .pc { color: #fff; background: ${LEARN_DARK}; border-radius: 9px; padding: 0 10px; margin-left: 2px; }
        .s-iterate .card .tag { position: absolute; left: 22px; top: -21px; display: flex; align-items: center; gap: 8px;
          padding: 4px 14px 4px 8px; border-radius: 99px; background: ${INK}; color: ${PAPER};
          font: 700 17px/1 var(--mono); letter-spacing: .14em; text-transform: uppercase; }
      `;

      // ---------------------------------------------------------------- layers
      const bg = k.el('div', 'bg', root);
      const ringSvg = k.svg(`<svg viewBox="0 0 1920 1080"><path class="ring" fill="none" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/></svg>`, root);
      const ring = ringSvg.querySelector('.ring');
      const world = k.el('div', 'world', root);
      const barsL = k.el('div', 'barsL', world);
      const mach = k.el('div', 'mach', world);

      // shelf, slots (icon + name), ghosts, bars, labels
      const shelf = k.el('div', 'shelf', barsL);
      const slots = CRITS.map((c, i) => {
        const d = k.el('div', 'slot', barsL, Art.icon(Art.CRIT[c].icon, Art.CRIT[c].c, 58) + `<span>${c}</span>`);
        d.style.left = SX[i] + 'px';
        return d;
      });
      const ghosts = CRITS.map((c, i) => { const g = k.el('div', 'ghost', barsL); g.style.left = SX[i] + 'px'; return g; });
      const bars = CRITS.map((c) => {
        const anc = k.el('div', 'anc', barsL);
        const b = k.el('div', 'bar', anc);
        b.style.background = `linear-gradient(180deg, ${mix(Art.CRIT[c].c, 0.78)} 0%, ${Art.CRIT[c].c} 55%)`;
        return { anc, b };
      });
      const labs = CRITS.map(() => k.el('div', 'lab', barsL));
      const big = k.el('div', 'bignum', barsL, `${Math.round(WFIN[iL] * 100)}<small> %</small>`);

      // the machine (one SVG; drawn back to front: gears, chute, chimney, steam, hopper, casing, display)
      const svg = k.svg(`
        <svg viewBox="0 0 1920 1080">
          <defs>
            <pattern id="it-hz" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="11" height="22" fill="${GOLD}"/><rect x="11" width="11" height="22" fill="${INK}"/></pattern>
          </defs>
          <g class="gearA"><g class="gA"><g class="gAa">
            <path d="${gearD(GA.r, GA.n)}" fill="#A99B85" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
            <circle r="${GA.r * 0.46}" fill="#C7BBA6" stroke="${INK}" stroke-width="5"/>
            <circle r="14" fill="${INK}"/><path d="M${-GA.r * 0.4} 0H${GA.r * 0.4}M0 ${-GA.r * 0.4}V${GA.r * 0.4}" stroke="${INK}" stroke-width="7"/>
          </g></g></g>
          <g class="gearB"><g class="gB"><g class="gBa">
            <path d="${gearD(GB.r, GB.n, 0.24)}" fill="${GOLD}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
            <circle r="${GB.r * 0.36}" fill="#F3D79A" stroke="${INK}" stroke-width="5"/><circle r="9" fill="${INK}"/>
          </g></g></g>
          <g class="chute"><g class="chuteIn">
            <path d="M-10 -52H${CLEN.toFixed(1)}V52H-10Z" fill="#B9AE9A" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
            <path d="M6 -32H${(CLEN - 34).toFixed(1)}" stroke="rgba(255,255,255,.42)" stroke-width="9" stroke-linecap="round"/>
            <rect x="${(CLEN - 30).toFixed(1)}" y="-60" width="34" height="120" rx="7" fill="url(#it-hz)" stroke="${INK}" stroke-width="5"/>
          </g></g>
          <g class="chim">
            <rect x="${CH.x - 20}" y="${CH.y}" width="40" height="${CAS.y - CH.y + 8}" fill="#A99B85" stroke="${INK}" stroke-width="5"/>
            <rect x="${CH.x - 30}" y="${CH.y - 14}" width="60" height="18" rx="5" fill="${INK}"/>
          </g>
          <g class="steam">${Array.from({ length: 4 * NR }, () => '<circle r="0" fill="#FFFDF8" stroke="rgba(30,27,24,.28)" stroke-width="3"/>').join('')}</g>
          <g class="hopper">
            <path d="M1164 ${HY} L1664 ${HY} L1524 ${CAS.y + 6} L1304 ${CAS.y + 6} Z" fill="#CFC5B3" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
            <path d="M1196 ${HY + 18} L1258 ${HY + 18}" stroke="rgba(255,255,255,.5)" stroke-width="8" stroke-linecap="round"/>
            <rect x="${CAS.x}" y="${HY - 14}" width="${CAS.w}" height="22" rx="11" fill="${INK}"/>
            <rect x="${HX - 146}" y="${HY + 38}" width="292" height="62" rx="12" fill="${INK}"/>
            <text class="eqt" x="${HX}" y="${HY + 80}" text-anchor="middle" fill="${PAPER}"><tspan>x ← </tspan><tspan class="mul">A·x</tspan><tspan> </tspan><tspan class="nrm">/ Σ</tspan></text>
          </g>
          <rect class="cshadow" x="${CAS.x + 12}" y="${CAS.y + 16}" width="${CAS.w}" height="${CAS.h}" rx="26" fill="rgba(30,27,24,.16)"/>
          <g class="casing">
            <rect x="${CAS.x}" y="${CAS.y}" width="${CAS.w}" height="${CAS.h}" rx="26" fill="#DDD4C4" stroke="${INK}" stroke-width="6"/>
            ${[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => `<circle cx="${a > 0 ? CAS.x + 17 : CAS.x + CAS.w - 17}" cy="${b > 0 ? CAS.y + 17 : CAS.y + CAS.h - 17}" r="6.5" fill="#8E826F" stroke="${INK}" stroke-width="3"/>`).join('')}
          </g>
          <g class="disp">
            <rect x="${DISP.x + 8}" y="${DISP.y + 10}" width="${DISP.w}" height="${DISP.h}" rx="18" fill="rgba(30,27,24,.16)"/>
            <rect class="dbox" x="${DISP.x}" y="${DISP.y}" width="${DISP.w}" height="${DISP.h}" rx="18" fill="${INK}" stroke="${INK}" stroke-width="6"/>
            <text class="dt kT" x="${DISP.x + 30}" y="${DISP.y + 61}" fill="${PAPER}">k = 0</text>
            <text class="dt dT" x="${DISP.x + 184}" y="${DISP.y + 61}" fill="${GOLD}">Δ = –</text>
            <g class="lock" transform="translate(${DISP.x + DISP.w - 52} ${DISP.y + 52})">
              <path class="shackle" d="M-14 0V-14A14 14 0 0 1 14 -14V0" fill="none" stroke="#8A847A" stroke-width="7"/>
              <rect class="lbody" x="-21" y="-4" width="42" height="32" rx="7" fill="#8A847A"/>
              <circle cx="0" cy="10" r="4.5" fill="${INK}"/>
            </g>
          </g>
        </svg>`, mach);
      const Q = (s) => svg.querySelector(s), QQ = (s) => [...svg.querySelectorAll(s)];
      const gearA = Q('.gearA'), gA = Q('.gA'), gAa = Q('.gAa'), gearB = Q('.gearB'), gB = Q('.gB'), gBa = Q('.gBa');
      const chuteIn = Q('.chuteIn'), chim = Q('.chim'), steam = QQ('.steam circle'), hopper = Q('.hopper');
      const tMul = Q('.mul'), tNrm = Q('.nrm'), cshadow = Q('.cshadow'), casing = Q('.casing'), disp = Q('.disp');
      const kT = Q('.kT'), dT = Q('.dT'), dbox = Q('.dbox'), shackle = Q('.shackle'), lbody = Q('.lbody');

      // the matrix, exactly as S2 leaves it (Art.matrix, cell 130), shrunk inside the machine by the camera
      const mtx = Art.matrix(k, mach, { x: MX, y: MY, cell: CELL });
      Object.assign(mtx.el.style, { transformOrigin: '0 0', transform: `scale(${MS})` });
      mtx.cells.forEach((row, i) => row.forEach((c, j) => { c.textContent = fmtCell(AM[i][j]); }));
      const cellBg = mtx.cells.map((row) => row.map(() => '')), cellTf = mtx.cells.map((row) => row.map(() => ''));
      // worked round: outline around the Learning row (header icon + 4 cells), shakes with the machine
      const rowHi = k.el('div', 'rowhi', mach);
      Object.assign(rowHi.style, { left: MX - 12 + 'px', top: MY + (HD + CELL * iL) * MS - 12 + 'px',
        width: MSZ + 24 + 'px', height: CELL * MS + 24 + 'px' });

      // text
      const kick = k.el('div', 'kicker kick', root, 'Power method');
      const H0 = Kit.headline(k, root, 'Turn the table into weights.', { x: 120, y: 96, size: 66, width: 980 });
      const H1 = Kit.headline(k, root, 'Multiply, normalise, repeat.', { x: 120, y: 96, size: 66, width: 980 });
      const H2 = Kit.headline(k, root, 'Four rounds. The weights *stop moving.*', { x: 120, y: 96, size: 66, width: 980 });
      gsap.set([...H0.words, ...H1.words, ...H2.words], { yPercent: 115 });

      // worked-row card: Learning row · current weights = Ax[L], then Ax[L] / Σ = x1[L]
      const w0 = FR.x0[iL].toFixed(2), axL = FR.Ax[iL].toFixed(2), sumS = FR.sum.toFixed(2);
      const card = k.el('div', 'card', world);
      card.innerHTML = `<span class="tag">${Art.icon(Art.CRIT.Learning.icon, Art.CRIT.Learning.c, 26)}Learning row · round 1</span>`
        + '<span class="ln">' + AM[iL].map((v, j) => `<span class="tm">${j ? '<span class="op"> + </span>' : ''}<span class="v">${fmtCell(v)}</span><span class="op">·</span>${w0}</span>`).join('')
        + `<span class="tm"><span class="op"> = </span><span class="res">${axL}</span></span></span>`
        + `<span class="ln"><span class="tm"><span class="res">${axL}</span></span><span class="tm"><span class="op"> / </span>${sumS}<span class="op"> = </span></span><span class="tm"><span class="pc">${Art.pct(FR.x1[iL])}</span></span></span>`;
      const cTerms = [...card.querySelectorAll('.tm')];     // 0-3 terms, 4 "= 2.75", 5 "2.75", 6 "/ 5.84 =", 7 "47 %"
      const cTimes = [...TT, TEQ, TL2A, TL2B, TR0 + 0.3];
      // dotted leader: card → Learning row
      const LD0 = { x: 1052, y: 300 }, LD1 = { x: 1138, y: 318 }, LD2 = { x: 1160, y: MY + (HD + CELL * (iL + 0.5)) * MS };
      const ldSvg = k.svg(`<svg viewBox="0 0 1920 1080" style="left:0;top:0;width:1920px;height:1080px;pointer-events:none">${
        Array.from({ length: 9 }, (_, j) => { const q = bez(LD0, LD1, LD2, j / 8); return `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${j === 8 ? 8 : 5.5}" fill="${LEARN_DARK}" opacity="0"/>`; }).join('')}</svg>`, world);
      const ldDots = [...ldSvg.querySelectorAll('circle')];

      // ---------------------------------------------------------------- state functions
      function barState(i, t) {
        let r = 0;
        for (let rr = 1; rr <= NR; rr++) if (t >= RS[rr] + STG * i * F[rr]) r = rr;
        const st = { x: SX[i], y: BY, rot: 0, sx: 1, sy: 1, s: 1, h: HIST[0][i] * PXU, vis: true, r, u: 0 };
        if (r === 0) {
          const g = eBack(seg(t, TGROW + i * 0.12, TGROW + i * 0.12 + 0.75));
          st.h = HIST[0][i] * PXU * g; st.vis = g > 0.002;
          return st;
        }
        const u = uR(r, (t - RS[r]) / F[r] - STG * i); st.u = u;
        const hOld = HIST[r - 1][i] * PXU, hNew = HIST[r][i] * PXU;
        // worked round: Learning comes out at its old height and rises to x1 while the card shows it
        const rise = r === 1 && i === iL ? eO3(seg(t - RS[1], TR0, TR1)) : 1;
        st.h = u < P.out ? hOld : lerp(hOld, hNew, rise); st.rise = rise;
        if (u < P.antic) {                                   // anticipation: squash
          const w = Math.sin(Math.PI * u / P.antic); st.sy = 1 - 0.16 * w; st.sx = 1 + 0.1 * w;
        } else if (u < P.fly) {                              // arc up and dive top-first into the hopper
          const p = seg(u, P.antic, P.fly), e = eIO1(p);
          const p2 = { x: HX + (i - 1.5) * 46, y: HY + 8 }, p1 = { x: lerp(SX[i], p2.x, 0.6), y: -60 };
          const q = bez({ x: SX[i], y: BY }, p1, p2, e);
          st.x = q.x; st.y = q.y; st.rot = 180 * eIO2(p); st.s = lerp(1, 0.4, eO2(p));
          const w = Math.sin(Math.PI * Math.min(1, p * 2.2)); st.sy = 1 + 0.14 * w; st.sx = 1 - 0.07 * w;
        } else if (u < P.drop) {
          const p = seg(u, P.fly, P.drop);
          st.x = HX + (i - 1.5) * 46; st.y = HY + 8 + 170 * eI2(p); st.rot = 180; st.s = 0.4;
        } else if (u < P.out) {
          st.vis = false;
        } else if (u < P.chute) {                            // slide down the chute, top first
          const p = seg(u, P.out, P.chute), L = st.h * 0.4;
          st.x = lerp(CA.x - CD.x * L, CB.x + CD.x * 26, p); st.y = lerp(CA.y - CD.y * L, CB.y + CD.y * 26, p);
          st.rot = TH_C; st.s = 0.4;
        } else if (u < P.land) {                             // tumble back to the slot
          const p = seg(u, P.chute, P.land);
          const p0 = { x: CB.x + CD.x * 26, y: CB.y + CD.y * 26 }, p2 = { x: SX[i], y: BY };
          const q = bez(p0, { x: (p0.x + SX[i]) / 2 + 30, y: 470 }, p2, p);
          st.x = q.x; st.y = q.y; st.rot = TH_C * (1 - eBack(p)); st.s = lerp(0.4, 1, eO2(p));
        } else {                                             // land: squash, decaying wobble (less each round)
          const tau = (u - P.land) * F[r];
          const w = WOB[r] * Math.exp(-5 * tau) * Math.cos(15 * tau);
          st.sy = 1 - w; st.sx = 1 + 0.6 * w;
        }
        return st;
      }

      const machAt = (t) => {   // shake, gear spin, row flash, normalise flash for the current round
        let dx = 0, dy = 0, rot = 0, spin = 0, nrm = 0, mul = 0;
        const rows = [0, 0, 0, 0], pops = [0, 0, 0, 0];
        spin += 200 * eIO2(seg(t, 1.2, 2.7));
        for (let r = 1; r <= NR; r++) {
          const x = (t - RS[r]) / F[r], u = uR(r, x);
          spin += (r === 1 ? 420 : 260) * eIO2(seg(u, P.cr0 - 0.1, P.cr1 + 0.15));
          if (r === 1) {
            // worked round: a low rumble plus one clank per multiplied term, Learning row held lit
            let a = 2.2 * Math.sin(Math.PI * seg(x, P.cr0, WK[3][0] + 0.2));
            [...TT, TEQ].forEach((tp, j) => { if (x > tp - 0.02) a += (j < 4 ? 7 : 10) * Math.exp(-7 * (x - tp + 0.02)); });
            dx += a * Math.sin(t * 61); dy += a * 0.55 * Math.sin(t * 47 + 1.3); rot += a * 0.06 * Math.sin(t * 37);
            rows[iL] = seg(x, 1.4, 1.75) * (1 - seg(t, B1 + 0.02, B1 + 0.4));
            TT.forEach((tp, j) => { pops[j] = Math.max(0, Math.sin(Math.PI * seg(x, tp - 0.05, tp + 0.4))); });
            if (x > 1.45 && x < WK[2][0]) mul = 1;
          } else {
            if (u > P.cr0 && u < P.cr1 + 0.25) {
              const env = Math.sin(Math.PI * seg(u, P.cr0, P.cr1 + 0.25)), a = AMP[r] * env;
              dx += a * Math.sin(t * 61); dy += a * 0.55 * Math.sin(t * 47 + 1.3); rot += a * 0.06 * Math.sin(t * 37);
            }
            for (let i = 0; i < 4; i++) { const f = 1 - Math.abs(u - (1.66 + i * 0.25)) / 0.2; rows[i] = Math.max(rows[i], f); mul = Math.max(mul, f); }
          }
          nrm = Math.max(nrm, 1 - Math.abs(u - 2.72) / 0.22);
          // clank on the hopper when the bars drop in
          if (u > 1.42) dy += 3 * Math.exp(-12 * (u - 1.42)) * Math.min(1, AMP[r] / 4);
        }
        rows.forEach((v, i) => { rows[i] = Math.max(0, v); });
        return { dx, dy, rot, spin, rows, pops, mul, nrm: Math.max(0, nrm) };
      };

      const roundsOut = (t) => { let n = 0; for (let r = 1; r <= NR; r++) if (t >= atR(r, P.out)) n = r; return n; };

      // ---------------------------------------------------------------- render(t): every visible state
      let lastK = -1;
      function render(t) {
        // iris: a gear-shaped opening spins out from the matrix and covers S2
        const ip = seg(t, 0, 1.15);
        if (ip >= 1) { bg.style.clipPath = 'none'; ring.setAttribute('d', ''); } else {
          const pts = gearPts(SEAM.x + MSZ0 / 2, SEAM.y + MSZ0 / 2, lerp(330, 1850, eIO2(ip)), 1.2 * eIO2(ip));
          bg.style.clipPath = `polygon(${pts.map(([x, y]) => `${x}px ${y}px`).join(',')})`;
          ring.setAttribute('d', 'M' + pts.map(([x, y]) => `${x} ${y}`).join('L') + 'Z');
          ring.setAttribute('opacity', seg(t, 0, 0.15).toFixed(3));
        }
        // camera pull back
        const c = eIO2(seg(t, 0.2, 2.3));
        world.style.transform = `translate(${lerp(CAM0.x, 0, c).toFixed(2)}px,${lerp(CAM0.y, 0, c).toFixed(2)}px) scale(${lerp(CAM0.s, 1, c).toFixed(4)})`;

        // machine assembly
        const cp = seg(t, 0.55, 1.15), cs = lerp(0.9, 1, eBack(cp));
        casing.setAttribute('transform', `translate(${MCX} ${MCY}) scale(${cs.toFixed(4)}) translate(${-MCX} ${-MCY})`);
        casing.setAttribute('opacity', seg(t, 0.55, 0.7).toFixed(3));
        cshadow.setAttribute('opacity', seg(t, 0.8, 1.2).toFixed(3));
        const hp = seg(t, 0.85, 1.35);
        hopper.setAttribute('transform', `translate(0 ${(-560 * (1 - eBack3(hp))).toFixed(1)})`);
        hopper.setAttribute('opacity', hp > 0 ? 1 : 0);
        const ga = eBack2(seg(t, 1.25, 1.75)), gb = eBack2(seg(t, 1.4, 1.9));
        const M = machAt(t);
        gearA.setAttribute('transform', `translate(${GA.x} ${GA.y}) scale(${ga.toFixed(4)})`);
        gearB.setAttribute('transform', `translate(${GB.x} ${GB.y}) scale(${gb.toFixed(4)})`);
        gA.setAttribute('transform', `rotate(${M.spin.toFixed(2)})`);
        gB.setAttribute('transform', `rotate(${(-M.spin * GA.r / GB.r + 14).toFixed(2)})`);
        const chp = eBack2(seg(t, 1.5, 1.95));
        chim.setAttribute('transform', `translate(0 ${CAS.y + 8}) scale(1 ${chp.toFixed(4)}) translate(0 ${-(CAS.y + 8)})`);
        const cu = eExpo(seg(t, 1.6, 2.2));
        chuteIn.setAttribute('transform', `translate(${CA.x} ${CA.y}) rotate(${CANG.toFixed(2)}) scale(${Math.max(0.001, cu).toFixed(4)} 1)`);
        const dp = seg(t, 1.85, 2.45);
        disp.setAttribute('transform', `translate(0 ${(70 * (1 - eO3(dp))).toFixed(1)})`);
        disp.setAttribute('opacity', seg(t, 1.85, 2.1).toFixed(3));
        mach.style.transform = `translate(${M.dx.toFixed(2)}px,${M.dy.toFixed(2)}px) rotate(${M.rot.toFixed(3)}deg)`;

        // matrix rows flash while multiplying, all cells flash teal while normalising;
        // worked round: Learning row held lit, each cell pops as its term is written on the card
        const worked = t < RS[2];
        mtx.cells.forEach((row, i) => row.forEach((cell, j) => {
          const pop = worked && i === iL ? M.pops[j] : 0;
          const a = worked && i === iL ? M.rows[i] * (0.36 + 0.42 * pop) : M.rows[i] * 0.62;
          let c = a > 0.01 ? tint(Art.CRIT[CRITS[i]].c, a) : [255, 255, 255];
          if (M.nrm > 0.01) { const q = tint(OK, 0.35 * M.nrm), w = Math.min(1, M.nrm * 3); c = c.map((v, n) => v + (q[n] - v) * w); }
          const col = `rgb(${c.map((v) => Math.round(v)).join(',')})`;
          if (cellBg[i][j] !== col) { cellBg[i][j] = col; cell.style.background = col; }
          const tf = pop > 0.001 ? `scale(${(1 + 0.16 * pop).toFixed(4)})` : '';
          if (cellTf[i][j] !== tf) { cellTf[i][j] = tf; cell.style.transform = tf; cell.style.zIndex = tf ? 2 : ''; }
        }));
        const rowA = worked ? M.rows[iL] : 0;
        rowHi.style.opacity = rowA.toFixed(3);
        rowHi.style.transform = `scale(${lerp(1.06, 1, eBack(Math.min(1, rowA))).toFixed(4)})`;
        const mulOn = M.mul > 0.05, nrmOn = M.nrm > 0.05;
        tMul.setAttribute('fill', mulOn ? GOLD : PAPER); tNrm.setAttribute('fill', nrmOn ? '#7FD8CF' : PAPER);

        // steam: puffs per round from the chimney
        for (let r = 1; r <= NR; r++) for (let j = 0; j < 4; j++) {
          const c0 = steam[(r - 1) * 4 + j];
          const age = t - (RS[r] + (P.cr0 + j * 0.35) * F[r]);
          if (age <= 0 || age >= 1.5 || (j === 3 && r > 1)) { c0.setAttribute('r', 0); continue; }
          const a = age / 1.5;
          c0.setAttribute('cx', (CH.x + 14 * Math.sin(age * 3 + j) + a * 60).toFixed(1));
          c0.setAttribute('cy', (CH.y - 26 - 84 * eO2(a)).toFixed(1));
          c0.setAttribute('r', (10 + 22 * a).toFixed(1));
          c0.setAttribute('opacity', ((1 - a) * 0.9).toFixed(3));
        }

        // shelf + slots
        shelf.style.transform = `scaleX(${eExpo(seg(t, 2.3, 2.9)).toFixed(4)})`;
        slots.forEach((s, i) => { const p = eBack2(seg(t, 2.45 + i * 0.1, 2.95 + i * 0.1)); s.style.transform = `scale(${p.toFixed(4)})`; s.style.opacity = p > 0 ? 1 : 0; });

        // bars, ghosts, labels
        const locked = t >= TLOCK;
        for (let i = 0; i < 4; i++) {
          const b = barState(i, t);
          const { anc, b: bar } = bars[i];
          anc.style.display = b.vis ? '' : 'none';
          if (b.vis) {
            anc.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px) rotate(${b.rot.toFixed(2)}deg) scale(${(b.s * b.sx).toFixed(4)},${(b.s * b.sy).toFixed(4)})`;
            bar.style.height = Math.max(0, b.h).toFixed(1) + 'px'; bar.style.top = (-Math.max(0, b.h)).toFixed(1) + 'px';
          }
          // ghost of the previous height while the bar is away
          const g = ghosts[i];
          if (b.r > 0) {
            const go = seg(b.u, P.antic, P.antic + 0.2) * (1 - seg(b.u, P.land, P.land + 0.7));
            g.style.opacity = go.toFixed(3); const gh = HIST[b.r - 1][i] * PXU;
            g.style.height = gh + 'px'; g.style.top = (BY - gh) + 'px';
          } else g.style.opacity = 0;
          // value label above the bar
          let v, op, sc;
          if (b.r === 0) {
            const p = seg(t, TLAB + i * 0.12, TLAB + i * 0.12 + 0.5); v = HIST[0][i]; op = seg(p, 0, 0.3); sc = lerp(0.5, 1, eBack2(p));
          } else if (b.u < P.land) {
            v = HIST[b.r - 1][i]; op = 1 - seg(b.u, 0.1, 0.32); sc = 1;
          } else {
            const p = seg(b.u, P.land, P.land + 0.5); v = lerp(HIST[b.r - 1][i], HIST[b.r][i], b.rise ?? 1); op = seg(p, 0, 0.25); sc = lerp(0.55, 1, eBack2(p));
          }
          if (i === iL) op *= 1 - seg(t, TLOCK + 0.32, TLOCK + 0.5);
          const lab = labs[i], txt = Art.pct(v);
          if (lab.textContent !== txt) lab.textContent = txt;
          const hv = b.r === 0 ? b.h * b.sy : b.u >= P.land ? b.h * b.sy : b.u < P.antic ? b.h * b.sy : HIST[b.r - 1][i] * PXU;
          const top = BY - hv - 16;
          lab.style.opacity = op.toFixed(3);
          lab.style.transform = `translate(${SX[i]}px,${top.toFixed(1)}px) translate(-50%,-100%) scale(${sc.toFixed(4)})`;
        }
        // big number on Learning once the machine locks
        const bp = seg(t, TLOCK + 0.3, TLOCK + 1.0);
        big.style.opacity = seg(bp, 0, 0.2).toFixed(3);
        big.style.transform = `translate(${SX[iL]}px,${BY - WFIN[iL] * PXU - 22}px) translate(-50%,-100%) scale(${lerp(0.22, 1, eBack(bp)).toFixed(4)})`;

        // worked-row card: slides in when the Learning row lights up, builds term by term, leaves with round 2
        const x1r = t - RS[1];
        const cin = eO3(seg(x1r, TCARD, TCARD + 0.45)), cout = seg(t, B1 + 0.02, B1 + 0.4);
        card.style.opacity = (seg(x1r, TCARD, TCARD + 0.2) * (1 - cout)).toFixed(3);
        card.style.visibility = x1r > TCARD && cout < 1 ? 'visible' : 'hidden';
        card.style.transform = `translate(${(-40 * (1 - cin) - 30 * eI2(cout)).toFixed(1)}px,0) scale(${lerp(0.92, 1, cin).toFixed(4)})`;
        ldDots.forEach((d, j) => d.setAttribute('opacity', (seg(x1r, TCARD + 0.25 + j * 0.04, TCARD + 0.4 + j * 0.04) * (1 - cout)).toFixed(3)));
        cTerms.forEach((el, j) => {
          const p = seg(x1r, cTimes[j], cTimes[j] + (j === 7 ? 0.5 : 0.38));
          el.style.opacity = seg(p, 0, 0.3).toFixed(3);
          el.style.transform = p >= 1 ? 'none' : `translate(0,${(16 * (1 - eO3(p))).toFixed(1)}px) scale(${lerp(j >= 4 ? 0.4 : 0.7, 1, (j === 7 ? eBack2 : eBack)(p)).toFixed(4)})`;
        });

        // display: k counter and Δ
        const n = roundsOut(t);
        if (n !== lastK) {
          lastK = n;
          kT.textContent = `k = ${n}`;
          dT.textContent = n ? `Δ = ${fmtD(DEL[n - 1])}` : 'Δ = –';
        }
        const tick = n ? seg(t, atR(n, P.out), atR(n, P.out) + 0.3) : 1;
        const ts = 1 + 0.18 * Math.sin(Math.PI * tick);
        kT.setAttribute('transform', `translate(${DISP.x + 30} ${DISP.y + 48}) scale(${ts.toFixed(3)}) translate(${-(DISP.x + 30)} ${-(DISP.y + 48)})`);
        dT.setAttribute('transform', `translate(${DISP.x + 184} ${DISP.y + 48}) scale(${ts.toFixed(3)}) translate(${-(DISP.x + 184)} ${-(DISP.y + 48)})`);
        // the lock
        const lp = seg(t, TLOCK, TLOCK + 0.16);
        shackle.setAttribute('transform', `translate(0 ${(-16 * (1 - eI2(lp))).toFixed(2)})`);
        const lc = locked ? OK : '#8A847A';
        shackle.setAttribute('stroke', lc); lbody.setAttribute('fill', lc);
        dbox.setAttribute('stroke', locked ? OK : INK);
        dT.setAttribute('fill', locked ? '#7FD8CF' : GOLD);
      }

      const pr = { t: 0 };
      tl.to(pr, { t: B2, duration: B2, ease: 'none', onUpdate: () => render(pr.t) }, 0);
      render(0);

      // ---------------------------------------------------------------- text, sources, sounds
      tl.call(k.source(''), null, 0.01);
      tl.fromTo(kick, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out' }, 0.95);
      Kit.rise(tl, H0.words, 1.15, { dur: 1.0, stagger: 0.06 });
      tl.call(k.source('Saaty, 1980'), null, 1.2);
      tl.call(k.sfx('whoosh', { gain: 0.6, rate: 0.8 }), null, 0.05);
      tl.call(k.sfx('pop', { gain: 0.5, rate: 0.9 }), null, 0.62);
      tl.call(k.sfx('thud', { gain: 0.75 }), null, 1.1);
      tl.call(k.sfx('click', { gain: 0.6 }), null, 1.3);
      tl.call(k.sfx('click', { gain: 0.5, rate: 1.2 }), null, 1.45);
      tl.call(k.sfx('whoosh', { gain: 0.35, rate: 1.4 }), null, 1.6);
      tl.call(k.sfx('tick', { gain: 0.45 }), null, 1.9);
      tl.call(k.sfx('scribble', { gain: 0.3 }), null, 2.3);
      CRITS.forEach((c, i) => tl.call(k.sfx('pop', { gain: 0.5, rate: 0.9 + i * 0.12 }), null, TGROW + i * 0.12 + 0.1));
      tl.addLabel('b0', B0);

      Kit.sink(tl, H0.words, B0 + 0.02, { dur: 0.4 });
      Kit.rise(tl, H1.words, B0 + 0.3, { dur: 1.0, stagger: 0.06 });
      for (let r = 1; r <= NR; r++) {
        const at = (u) => atR(r, u), g = r === 1 ? 1 : 0.75 - r * 0.08;
        tl.call(k.sfx('whoosh', { gain: 0.55 * g, rate: 1 + r * 0.15 }), null, at(0.35));
        if (r === 1) CRITS.forEach((c, i) => tl.call(k.sfx('thud', { gain: 0.45, rate: 1.2 + i * 0.1 }), null, at(1.42 + STG * i)));
        else tl.call(k.sfx('thud', { gain: 0.4, rate: 1.3 }), null, at(1.45));
        if (r <= 2) tl.call(k.sfx('hum', { gain: r === 1 ? 0.55 : 0.35 }), null, at(P.cr0));
        tl.call(k.sfx('slam', { gain: 0.25 + 0.5 * Math.min(1, AMP[r] / 10), rate: 1.1 }), null, at(P.cr0 + 0.08));
        if (r === 1) tl.call(k.sfx('crack', { gain: 0.25 }), null, at(P.cr0 + 0.9));
        tl.call(k.sfx('pop', { gain: 0.55 * g, rate: 1.1 }), null, at(P.chute - 0.15));
        tl.call(k.sfx('tick', { gain: 0.5, rate: 1 + r * 0.1 }), null, at(P.out));
        if (r === 1) CRITS.forEach((c, i) => tl.call(k.sfx('tick', { gain: 0.4, rate: 0.9 + i * 0.12 }), null, at(P.land + STG * i)));
        else tl.call(k.sfx('tick', { gain: 0.35, rate: 1.3 }), null, at(P.land + STG * 3));
        if (r === 1) tl.call(k.source('Saaty, 1980 · Own calculation'), null, at(P.out));
      }
      // worked row: one tick per term, a pop for the row sum, scribble for the division, rise + pop for 47 %
      const R1 = RS[1];
      tl.call(k.sfx('whoosh', { gain: 0.35, rate: 1.5 }), null, R1 + TCARD);
      TT.forEach((tp, j) => tl.call(k.sfx('tick', { gain: 0.55, rate: 0.95 + j * 0.12 }), null, R1 + tp));
      tl.call(k.sfx('pop', { gain: 0.6, rate: 1.0 }), null, R1 + TEQ);
      tl.call(k.sfx('scribble', { gain: 0.3, rate: 1.1 }), null, R1 + TL2A);
      tl.call(k.sfx('rise', { gain: 0.4, rate: 1.3 }), null, R1 + TR0);
      tl.call(k.sfx('pop', { gain: 0.65, rate: 1.25 }), null, R1 + TR0 + 0.32);
      tl.addLabel('b1', B1);

      Kit.sink(tl, H1.words, B1 + 0.02, { dur: 0.4 });
      Kit.rise(tl, H2.words, B1 + 0.3, { dur: 1.0, stagger: 0.06 });
      tl.call(k.sfx('click', { gain: 0.95, rate: 0.85 }), null, TLOCK + 0.14);
      tl.call(k.sfx('stamp', { gain: 0.4, rate: 1.3 }), null, TLOCK + 0.16);
      tl.call(k.sfx('shimmer', { gain: 0.5 }), null, TLOCK + 0.35);
      tl.addLabel('b2', B2);

      // ---------------------------------------------------------------- ambient: gears idle, lock glints
      return {
        tl,
        ambient(at) {
          const T = tl.time();
          const idle = at * 9;
          gAa.setAttribute('transform', `rotate(${idle.toFixed(2)})`);
          gBa.setAttribute('transform', `rotate(${(-idle * GA.r / GB.r).toFixed(2)})`);
          lbody.setAttribute('opacity', T >= TLOCK ? (0.85 + 0.15 * Math.sin(at * 3)).toFixed(3) : 1);
        },
      };
    },
  });
})();
