/* S2 — Tug of war (pairwise comparison, Saaty 1-9 scale, reciprocal matrix).
   Entrance: rebuilds S1's finished tree (window.AHPTree), the doors drop out, the goal card is pulled up, Learning and
   Pay chips arc down and become two icon characters holding a rope over a horizontal Saaty ruler; Stability and Life
   chips fly into the header of an empty 4x4 matrix (Art.matrix at x 1080, y 250, cell 130 — S3 starts from it).
   b1: struggle, the knot slides to Learning's "2" (overshoot, settle); the 2 pops off the ruler, flies into the cell
   (Learning row, Pay column); a mirror line appears, the mirrored cell flips like a card and shows 1/2 (surprise).
   b2: rapid montage of the remaining five pairs (values from NUM.criteria_matrix), diagonal 1s ripple in.
   All markup assigned via innerHTML / k.svg below is authored in this file (no user input). */
(() => {
  const INK = '#1E1B18';
  const hexA = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
  const fmt = (v) => (v >= 1 ? String(Math.round(v)) : '1/' + Math.round(1 / v));

  // ---- geometry (stage px)
  const CX = 550, STEP = 53.75, RY = 790;            // ruler centre, one scale step, ruler bar centre y
  const LX0 = 330, RX0 = 770, FY = 668;              // character feet (rest), floor y
  const FOLLOW = 0.62;                               // characters travel this fraction of the knot shift (stay on stage at 5)
  const ICON = 170, IS = ICON / 100;                 // character icon size
  const MX = 1080, MY = 250, MC = 130;               // matrix (shared with S3)
  const EYE_Y = { coins: 40, bulb: 42, umbrella: 38, home: 47 };
  // v2: Saaty word labels under the ruler, both sides (even numbers are in-between values)
  const WORDS = { 1: 'equal', 3: 'moderate', 5: 'strong', 7: 'very strong', 9: 'extreme' }, WFS = 23;
  const WL = [];
  for (let p = -8; p <= 8; p += 2) WL.push({ p, x: CX + p * STEP, t: WORDS[Math.abs(p) + 1] });

  Deck.scene({ step: 2,
    id: 'tug', title: 'Pairwise comparison', speaker: 'Furkan', music: 'act2', hud: 'dark',
    // slot 46 s (v2): plays 7.6 + 12.4 + 5.76 = 25.76 s, holds 20.24 s -> 46.0 s
    // b0/b1 plays are long on purpose: scale words, speech bubble, the 2, fly-in and mirror flip land when the note says them
    holds: [5.0, 8.6, 6.64],
    notes: [
      'The trick: never compare everything at once. Take two criteria and ask one question: which matters more, and by how much?',
      'For Deniz, learning is a bit more important than pay. Between equal, one, and moderate, three, that is a 2. It goes into the table, and the mirror cell fills itself: pay versus learning is one half.',
      'Six such questions fill the whole four-by-four table. Ones on the diagonal, because everything equals itself.',
    ],
    build(root, k) {
      const { gsap } = k;
      const A = window.Art, NUM = window.NUM, CR = NUM.criteria, MAT = NUM.criteria_matrix;
      const tl = gsap.timeline({ paused: true });

      // ------------------------------------------------------------ S1 end frame (seam), then our own layers on top
      const P = window.AHPTree.build(k, root, 'tug');
      gsap.set(P.kick, { opacity: 0 });

      const css = k.el('style', '', root);
      css.textContent = `
        .s-tug .tg-bub { left:0; top:0; width:100px; height:100px; border-radius:50%; background:#fff; border:5px solid ${INK};
          display:flex; align-items:center; justify-content:center; font:700 54px/1 var(--mono); color:${INK};
          box-shadow: 6px 7px 0 rgba(30,27,24,.85); }
        .s-tug .art-matrix .mc .v { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; }
        .s-tug .art-matrix .mc .gh { color:#8A847A; }
        .s-tug .tg-av { left:120px; top:200px; width:132px; height:132px; border-radius:50%; overflow:hidden; box-sizing:border-box;
          border:5px solid ${INK}; background:#FBE7BE; box-shadow: 6px 7px 0 rgba(30,27,24,.85); }
        .s-tug .tg-say { left:288px; top:214px; height:104px; display:flex; align-items:center; gap:22px; padding:0 34px;
          background:#fff; border:5px solid ${INK}; border-radius:28px; box-shadow: 6px 7px 0 rgba(30,27,24,.85);
          white-space:nowrap; font:600 36px/1 var(--text); color:${INK}; transform-origin:0% 50%; }
        .s-tug .tg-say .tail { position:absolute; left:-17px; top:36px; width:28px; height:28px; background:#fff;
          border-left:5px solid ${INK}; border-bottom:5px solid ${INK}; transform:rotate(45deg); }
        .s-tug .tg-say .q .dot { display:inline-block; width:16px; height:16px; border-radius:50%; border:3px solid ${INK};
          margin:0 8px 0 0; vertical-align:2px; }
        .s-tug .tg-say .a { display:flex; align-items:center; gap:14px; }
        .s-tug .tg-say em { font:italic 600 38px/1 var(--display); font-variation-settings:'SOFT' 100,'WONK' 1,'opsz' 144; color:#9A4E1E; }
        .s-tug .tg-say .ar { font:700 36px/1 var(--text); }
        .s-tug .tg-say .two { display:flex; align-items:center; justify-content:center; width:62px; height:62px; border-radius:50%;
          border:4px solid ${INK}; font:700 36px/1 var(--mono); background:${hexA(A.CRIT.Learning.c, 0.3)}; }
      `;

      // ------------------------------------------------------------ tug-of-war art (one stage SVG, drawn by draw())
      const rulerTicks = [], rulerNums = [];
      for (let p = -8; p <= 8; p++) {
        const x = CX + p * STEP, major = p % 2 === 0;
        rulerTicks.push(`<line x1="${x}" x2="${x}" y1="${RY - (major ? 11 : 6)}" y2="${RY + (major ? 11 : 6)}" stroke="${INK}" stroke-width="${major ? 4 : 3}" stroke-linecap="round"/>`);
        if (major) rulerNums.push(`<text class="rn" data-p="${p}" x="${x}" y="${RY + 60}" text-anchor="middle" style="font:700 30px 'JetBrains Mono'" fill="${INK}">${Math.abs(p) + 1}</text>`);
      }
      const persona = (c, side) => {
        const ic = A.CRIT[c].icon, ey = EYE_Y[ic];
        return `<g class="pz" data-c="${c}"><g transform="translate(${-ICON / 2} ${-ICON - 62}) scale(${IS})">${A.ICON[ic](A.CRIT[c].c)}
          ${[40, 60].map((ex) => `<g class="eye" data-cx="${ex}" data-cy="${ey}"><circle cx="${ex}" cy="${ey}" r="7.5" fill="#fff" stroke="${INK}" stroke-width="3"/>
            <circle class="pu" cx="${ex + side * 2}" cy="${ey}" r="3.8" fill="${INK}"/></g>`).join('')}</g></g>`;
      };
      const label = (c) => {
        const w = c.length * 16 + 64;
        return `<g class="lb"><rect x="${-w / 2}" y="-24" width="${w}" height="48" rx="24" fill="#fff" stroke="${INK}" stroke-width="4"/>
          <circle cx="${-w / 2 + 24}" cy="0" r="9" fill="${A.CRIT[c].c}" stroke="${INK}" stroke-width="3"/>
          <text x="${12}" y="10" text-anchor="middle" style="font:700 27px 'Inter Tight'" fill="${INK}">${c}</text></g>`;
      };
      const side = (s) => `<g class="side${s}">
          <ellipse class="sh" cx="0" cy="${FY + 4}" rx="62" ry="9" fill="rgba(30,27,24,.16)"/>
          <g class="body">
            <g stroke="${INK}" stroke-width="8" stroke-linecap="round" fill="none"><path d="M-14 -66L-20 -6"/><path d="M14 -66L20 -6"/></g>
            <ellipse cx="-24" cy="-4" rx="16" ry="7" fill="${INK}"/><ellipse cx="24" cy="-4" rx="16" ry="7" fill="${INK}"/>
            ${CR.map((c) => persona(c, s === 'L' ? 1 : -1)).join('')}
            <path class="arm" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
            <circle class="hand" r="11" fill="#fff" stroke="${INK}" stroke-width="4"/>
          </g>
          <g class="labs">${CR.map(label).join('')}</g></g>`;
      const tug = k.svg(`<svg viewBox="0 0 1920 1080">
          <g class="ruler">
            <rect x="${CX - 8 * STEP - 34}" y="${RY - 20}" width="${16 * STEP + 68}" height="40" rx="20" fill="#fff"/>
            <rect class="tintL" x="${CX - 8 * STEP - 32}" y="${RY - 18}" width="${8 * STEP + 32}" height="36" rx="18" fill="#fff"/>
            <rect class="tintR" x="${CX}" y="${RY - 18}" width="${8 * STEP + 32}" height="36" rx="18" fill="#fff"/>
            <rect x="${CX - 8 * STEP - 34}" y="${RY - 20}" width="${16 * STEP + 68}" height="40" rx="20" fill="none" stroke="${INK}" stroke-width="4"/>
            ${rulerTicks.join('')}${rulerNums.join('')}
            ${WL.map((w) => `<text class="wl" data-p="${w.p}" x="${w.x}" y="${RY + 94}" text-anchor="middle" style="font:italic 500 ${WFS}px 'Inter Tight'" fill="#4A443D">${
              w.t.includes(' ') ? w.t.split(' ').map((s, n) => `<tspan x="${w.x}" dy="${n ? WFS + 1 : 0}">${s}</tspan>`).join('') : w.t}</text>`).join('')}
            <circle class="hit" cx="${CX}" cy="${RY}" r="0" fill="none" stroke="${INK}" stroke-width="4"/>
          </g>
          <g class="ptr"><path class="ptrl" stroke="${INK}" stroke-width="3" stroke-dasharray="4 8" stroke-linecap="round" fill="none"/>
            <path class="ptrt" fill="${INK}"/></g>
          <path class="rope0" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/>
          <path class="rope1" fill="none" stroke="#D9B27A" stroke-width="8" stroke-linecap="round"/>
          <path class="rope2" fill="none" stroke="#A9814E" stroke-width="3" stroke-dasharray="7 9" stroke-linecap="round"/>
          ${side('L')}${side('R')}
          <g class="knot"><circle r="18" fill="#fff" stroke="${INK}" stroke-width="5"/><circle r="7" fill="${INK}"/></g>
        </svg>`, root);
      const Q = (s) => tug.querySelector(s), QQ = (s) => [...tug.querySelectorAll(s)];
      const ruler = Q('.ruler'), tintL = Q('.tintL'), tintR = Q('.tintR'), hit = Q('.hit');
      const ptrl = Q('.ptrl'), ptrt = Q('.ptrt'), ropes = [Q('.rope0'), Q('.rope1'), Q('.rope2')], knot = Q('.knot');
      const SD = ['L', 'R'].map((s) => {
        const g = Q('.side' + s);
        return { g, sh: g.querySelector('.sh'), body: g.querySelector('.body'), arm: g.querySelector('.arm'), hand: g.querySelector('.hand'),
          labsG: g.querySelector('.labs'), pz: [...g.querySelectorAll('.pz')], lb: [...g.querySelectorAll('.lb')],
          eyes: [...g.querySelectorAll('.eye')], dir: s === 'L' ? 1 : -1 };
      });

      // tug state (tweened by tl) + idle (from ambient)
      const st = { k: 0, aL: -10, aR: 10, pL: 0, pR: 0, rope: 0, knot: 0, live: 0 };
      const amb = { t: 0 };
      const rot = (x, y, a) => { const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [x * c - y * s, x * s + y * c]; };
      const draw = () => {
        const at = amb.t, kk = st.k + 3 * Math.sin(at * 2.3) * st.live;
        const hands = [];
        SD.forEach((S, n) => {
          const fx = (n ? RX0 : LX0) + kk * FOLLOW, a = n ? st.aR : st.aL, p = n ? st.pR : st.pL;
          const br = 1 + 0.018 * Math.sin(at * 2.1 + n * 1.3) * st.live;
          S.body.setAttribute('transform', `translate(${fx.toFixed(1)} ${FY}) rotate(${a.toFixed(2)}) scale(${(p / Math.sqrt(br)).toFixed(4)} ${(p * br).toFixed(4)})`);
          S.sh.setAttribute('cx', fx.toFixed(1)); S.sh.setAttribute('rx', (62 * Math.max(0, p)).toFixed(1));
          S.labsG.setAttribute('transform', `translate(${fx.toFixed(1)} ${FY + 50}) scale(${Math.max(0, p).toFixed(3)})`);
          const d = S.dir, sx = d * 40, sy = -122, hx = d * 108, hy = -104;
          S.arm.setAttribute('d', `M${sx} ${sy}Q${d * 80} ${sy + 14} ${hx} ${hy}`);
          S.hand.setAttribute('cx', hx); S.hand.setAttribute('cy', hy);
          const [wx, wy] = rot(hx * p, hy * p, a);
          hands.push([fx + wx, FY + wy]);
        });
        const [h0, h1] = hands, kx = CX + kk;
        const u = (kx - h0[0]) / Math.max(1, h1[0] - h0[0]), ky = h0[1] + (h1[1] - h0[1]) * u + 4;
        const r = st.rope, e0 = [kx + (h0[0] - kx) * r, ky + (h0[1] - ky) * r], e1 = [kx + (h1[0] - kx) * r, ky + (h1[1] - ky) * r];
        const d = `M${e0[0].toFixed(1)} ${e0[1].toFixed(1)}Q${kx.toFixed(1)} ${(ky + 8).toFixed(1)} ${e1[0].toFixed(1)} ${e1[1].toFixed(1)}`;
        ropes.forEach((rp) => { rp.setAttribute('d', d); rp.style.opacity = r > 0.01 ? 1 : 0; });
        knot.setAttribute('transform', `translate(${kx.toFixed(1)} ${(ky + 4).toFixed(1)}) scale(${st.knot.toFixed(3)})`);
        ptrl.setAttribute('d', `M${kx.toFixed(1)} ${(ky + 26).toFixed(1)}V${RY - 34}`);
        ptrt.setAttribute('d', `M${(kx - 13).toFixed(1)} ${RY - 34}h26l-13 16z`);
        ptrl.style.opacity = ptrt.style.opacity = st.knot;
        // eyes blink (deterministic)
        const ph = ((at % 3.9) + 3.9) % 3.9, bl = ph < 0.13 ? 0.15 : 1;
        SD.forEach((S, n) => S.eyes.forEach((e) => {
          const cx = +e.dataset.cx, cy = +e.dataset.cy, b = n ? (((at + 1.7) % 3.9) < 0.13 ? 0.15 : 1) : bl;
          e.setAttribute('transform', `translate(${cx} ${cy}) scale(1 ${b}) translate(${-cx} ${-cy})`);
        }));
      };
      const upd = { onUpdate: draw };

      // persona visibility per side (set via tl.set so it reverses cleanly)
      const showP = (n, ci, t) => {
        SD[n].pz.forEach((g, i) => tl.set(g, { autoAlpha: i === ci ? 1 : 0 }, t));
        SD[n].lb.forEach((g, i) => tl.set(g, { autoAlpha: i === ci ? 1 : 0 }, t));
        tl.set(n ? tintR : tintL, { attr: { fill: hexA(A.CRIT[CR[ci]].c, 0.32) } }, t);
      };
      const initP = (n, ci) => {
        SD[n].pz.forEach((g, i) => gsap.set(g, { autoAlpha: i === ci ? 1 : 0 }));
        SD[n].lb.forEach((g, i) => gsap.set(g, { autoAlpha: i === ci ? 1 : 0 }));
        gsap.set(n ? tintR : tintL, { attr: { fill: hexA(A.CRIT[CR[ci]].c, 0.32) } });
      };
      const iL = CR.indexOf('Learning'), iP = CR.indexOf('Pay');
      initP(0, iL); initP(1, iP);

      // ------------------------------------------------------------ the matrix (shared look with S3)
      const M = A.matrix(k, root, { x: MX, y: MY, cell: MC });
      const cellC = (i, j) => [MX + M.head + j * MC + MC / 2, MY + M.head + i * MC + MC / 2];
      const V = []; // V[i][j] = { b: final span, a: ghost span }
      M.cells.forEach((row, i) => {
        V.push(row.map((c, j) => {
          const b = k.el('span', 'v', c); b.textContent = fmt(MAT[i][j]);
          const a = k.el('span', 'v gh', c); a.textContent = MAT[i][j] < 1 ? fmt(1 / MAT[i][j]) : '';
          gsap.set([a, b], { autoAlpha: 0 });
          return { a, b };
        }));
      });
      gsap.set(M.cells.flat(), { transformPerspective: 700 });
      const over = k.svg(`<svg viewBox="0 0 1920 1080">
          <path class="mir" d="M${MX + M.head - 18} ${MY + M.head - 18}L${MX + M.head + 4 * MC + 18} ${MY + M.head + 4 * MC + 18}" stroke="${INK}" stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round" fill="none"/>
          <path class="arr" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
          <path class="arrh" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
          <circle class="ring" fill="none" stroke="${INK}" stroke-width="4"/>
        </svg>`, root);
      const mir = over.querySelector('.mir'), arr = over.querySelector('.arr'), arrh = over.querySelector('.arrh'), ring = over.querySelector('.ring');
      gsap.set(mir, { opacity: 0 });

      // value bubbles (one per question)
      const mkBub = (txt) => { const b = k.el('div', 'tg-bub', root, txt); gsap.set(b, { xPercent: -50, yPercent: -50, x: CX, y: RY - 90, scale: 0, autoAlpha: 0 }); return b; };

      // headlines
      const HL = (txt) => { const h = Kit.headline(k, root, txt, { x: 120, y: 92, size: 64, width: 1700 }); gsap.set(h.words, { yPercent: 115 }); return h; };
      const H0 = HL('Compare just *two things* at a time.');
      const H1 = HL('Learning wins slightly. *That’s a 2.*');
      const H2 = HL('Six questions fill *the table.*');

      // v2: Deniz (avatar crop of Art.graduate) asks the question in a speech bubble
      const av = k.el('div', 'tg-av', root);
      const den = A.graduate(k, av, { x: -30, y: -20, s: 0.75 });
      const say = k.el('div', 'tg-say', root);
      k.el('div', 'tail', say);
      const sq = k.el('div', 'q', say);
      const sqWords = [['Learning', 'Learning'], ['vs', null], ['Pay?', 'Pay']].map(([w, c]) => {
        const s = k.el('span', '', sq); s.style.display = 'inline-block'; s.style.marginRight = '10px';
        if (c) { const d = k.el('i', 'dot', s); d.style.background = A.CRIT[c].c; }
        s.appendChild(document.createTextNode(w));
        return s;
      });
      const sa = k.el('div', 'a', say);
      const saMore = k.el('em', '', sa); saMore.textContent = 'A bit more';
      const saAr = k.el('span', 'ar', sa); saAr.textContent = '→';
      const saTwo = k.el('span', 'two', sa); saTwo.textContent = fmt(MAT[CR.indexOf('Learning')][CR.indexOf('Pay')]);
      gsap.set(av, { transformOrigin: '50% 50%' });
      gsap.set([av, say, saMore, saAr, saTwo, ...sqWords], { autoAlpha: 0 });
      // word labels + numbers on the ruler (looked up by scale position p)
      const WLel = QQ('.wl'), RNel = QQ('.rn');
      const wlAt = (p) => WLel.find((e) => +e.dataset.p === p), rnAt = (p) => RNel.find((e) => +e.dataset.p === p);
      WLel.forEach((e) => gsap.set(e, { svgOrigin: `${e.getAttribute('x')} ${RY + 86}`, opacity: 0, y: 0, scale: 1 }));
      RNel.forEach((e) => gsap.set(e, { svgOrigin: `${e.getAttribute('x')} ${RY + 50}`, scale: 1 }));
      const pulseScale = (els, t, col) => {
        tl.fromTo(els, { scale: 1 }, { scale: 1.3, duration: 0.16, ease: 'power2.out', immediateRender: false }, t);
        tl.to(els, { scale: 1, duration: 0.55, ease: 'back.out(3)' }, t + 0.16);
        if (col) {
          tl.fromTo(els, { fill: '#4A443D' }, { fill: col, duration: 0.2, immediateRender: false }, t);
          tl.fromTo(els, { fontWeight: 500 }, { fontWeight: 800, duration: 0.01, immediateRender: false }, t);
        }
      };

      // ------------------------------------------------------------ question helpers
      const pairInfo = (L, R) => {
        const a = MAT[L][R], winL = a >= 1, v = winL ? a : 1 / a;
        return { L, R, v, winL, kT: (winL ? -1 : 1) * (v - 1) * STEP,
          cell: winL ? [L, R] : [R, L], mirror: winL ? [R, L] : [L, R], wc: CR[winL ? L : R], lc: CR[winL ? R : L] };
      };
      const pulseHeads = (i, j, t) => {
        [M.rowHeads[i], M.colHeads[j]].forEach((h) => {
          tl.to(h, { scale: 1.3, duration: 0.1, ease: 'power2.out' }, t);
          tl.to(h, { scale: 1, duration: 0.45, ease: 'back.out(3)' }, t + 0.1);
        });
      };
      const land = (q, t) => {
        const [i, j] = q.cell, c = M.cells[i][j];
        tl.fromTo(V[i][j].b, { autoAlpha: 0, scale: 1.7 }, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'back.out(2.4)', immediateRender: false }, t);
        tl.set(c, { backgroundColor: hexA(A.CRIT[q.wc].c, 0.5) }, t);
        tl.to(c, { backgroundColor: '#ffffff', duration: 0.9, ease: 'power1.in' }, t + 0.15);
        pulseHeads(i, j, t);
      };
      const flip = (q, t, ghost) => {
        const [i, j] = q.mirror, c = M.cells[i][j];
        tl.to(c, { rotationY: 90, duration: ghost ? 0.18 : 0.12, ease: 'power2.in' }, t);
        if (ghost) tl.set(V[i][j].a, { autoAlpha: 0 }, t + 0.18);
        const t2 = t + (ghost ? 0.18 : 0.12);
        tl.set(V[i][j].b, { autoAlpha: 1 }, t2);
        tl.set(c, { backgroundColor: hexA(A.CRIT[q.lc].c, 0.45) }, t2);
        tl.fromTo(c, { rotationY: -90 }, { rotationY: 0, duration: ghost ? 0.45 : 0.28, ease: 'back.out(1.8)', immediateRender: false }, t2);
        tl.to(c, { backgroundColor: '#ffffff', duration: 0.9, ease: 'power1.in' }, t2 + 0.25);
        pulseHeads(i, j, t2);
        return t2;
      };
      const fly = (bub, q, t0, dur) => {
        const sx = CX + q.kT, sy = RY - 92, [ex, ey] = cellC(...q.cell);
        const cx = (sx + ex) / 2 + 40, cy = Math.min(sy, ey) - 240;
        const o = { p: 0 };
        const set = () => {
          const p = o.p, m = 1 - p;
          gsap.set(bub, { x: m * m * sx + 2 * m * p * cx + p * p * ex, y: m * m * sy + 2 * m * p * cy + p * p * ey,
            rotation: 16 * Math.sin(Math.PI * p), scale: 1.15 - 0.45 * p });
        };
        tl.to(o, { p: 1, duration: dur, ease: 'power2.inOut', onUpdate: set }, t0);
        tl.set(bub, { autoAlpha: 0 }, t0 + dur);
      };

      // ------------------------------------------------------------ entrance: the tree lets go of two criteria
      draw();
      Kit.sink(tl, P.head.words, 0.0, { dur: 0.4 });
      tl.to([...P.svg.querySelectorAll('.branches, .net, .hub')], { opacity: 0, duration: 0.35, ease: 'power1.in' }, 0.05);
      P.doors.forEach((d, i) => {
        tl.to(d.el, { y: d.dy + 820, rotation: (i % 2 ? 9 : -9), duration: 0.6, ease: 'power3.in' }, 0.1 + i * 0.06);
      });
      tl.to(P.goal, { y: -560, duration: 0.6, ease: 'back.in(1.5)' }, 0.12);
      tl.call(k.sfx('whoosh', { gain: 0.6, rate: 1.1 }), null, 0.15);
      tl.call(k.source('Saaty, 1980'), null, 0.02);
      // Learning -> left character, Pay -> right character (arcs), Stability/Life -> matrix headers
      const T = A.LAYOUT.tree;
      const toChar = (ci, x) => {
        const c = P.chips[ci], dx = x - T.critX[ci], dy = FY - ICON / 2 - 62 - T.critY;
        tl.to(c, { x: dx, duration: 0.85, ease: 'power2.inOut' }, 0.3);
        tl.to(c, { y: -120, duration: 0.42, ease: 'power2.out' }, 0.3);
        tl.to(c, { y: dy, duration: 0.43, ease: 'power2.in' }, 0.72);
        tl.to(c, { scale: 1.35, autoAlpha: 0, duration: 0.2, ease: 'power1.in' }, 1.1);
      };
      toChar(iL, LX0); toChar(iP, RX0);
      tl.call(k.sfx('whoosh', { gain: 0.45, rate: 1.3 }), null, 0.35);
      ['Stability', 'Life'].forEach((cn, q) => {
        const ci = CR.indexOf(cn), c = P.chips[ci], [hx] = cellC(0, ci);
        tl.to(c, { x: hx - T.critX[ci], y: MY + M.head / 2 - T.critY, scale: 0.6, duration: 0.6, ease: 'power3.inOut' }, 0.25 + q * 0.08);
        tl.to(c, { autoAlpha: 0, duration: 0.15 }, 0.78 + q * 0.08);
      });
      tl.fromTo([...M.colHeads, ...M.rowHeads], { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.5, ease: 'back.out(2.6)', stagger: 0.05 }, 0.8);
      M.cells.forEach((row, i) => row.forEach((c, j) => {
        tl.fromTo(c, { scale: 0.2, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.45, ease: 'back.out(2)' }, 0.92 + (i + j) * 0.05);
      }));
      tl.call(k.sfx('pop', { gain: 0.45, rate: 1.1 }), null, 1.0);
      tl.call(k.sfx('tick', { gain: 0.35, rate: 1.3 }), null, 1.3);
      // characters pop out of the chips
      tl.to(st, { pL: 1, duration: 0.5, ease: 'back.out(2.2)', ...upd }, 1.1);
      tl.to(st, { pR: 1, duration: 0.5, ease: 'back.out(2.2)', ...upd }, 1.16);
      tl.call(k.sfx('boing', { gain: 0.4, rate: 1.1 }), null, 1.12);
      // ruler rises, rope pulled taut from the knot
      tl.fromTo(ruler, { y: 360 }, { y: 0, duration: 0.85, ease: 'expo.out' }, 0.75);
      tl.to(st, { knot: 1, duration: 0.4, ease: 'back.out(3)', ...upd }, 1.45);
      tl.to(st, { rope: 1, duration: 0.45, ease: 'power3.out', ...upd }, 1.5);
      tl.to(st, { live: 1, duration: 0.8, ease: 'none', ...upd }, 1.8);
      tl.call(k.sfx('flap', { gain: 0.4 }), null, 1.5);
      Kit.rise(tl, H0.words, 1.55, { dur: 0.9, stagger: 0.06 });
      // "... and by how much?" (~6.4 s): the scale words ripple out from "equal" to both "extreme" ends
      const RIP = 6.4;
      WL.forEach((w) => {
        const t = RIP + (Math.abs(w.p) / 2) * 0.16, e = wlAt(w.p);
        tl.fromTo(e, { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: 0.5, ease: 'back.out(2.2)' }, t);
      });
      [0, 1, 2, 3, 4].forEach((n) => tl.call(k.sfx('tick', { gain: 0.3, rate: 1 + n * 0.12 }), null, RIP + n * 0.16));
      const B0 = 7.6;
      tl.addLabel('b0', B0);

      // ------------------------------------------------------------ b1: Learning vs Pay = 2, the mirror flips to 1/2
      const q0 = pairInfo(iL, iP);
      Kit.sink(tl, H0.words, B0 + 0.05, { dur: 0.4 });
      pulseHeads(iL, iP, B0 + 0.1);
      tl.to(st, { aL: -17, aR: 17, duration: 0.4, ease: 'power2.out', ...upd }, B0 + 0.1);
      [9, -8, 7, -5].forEach((v, n) => tl.to(st, { k: v, duration: 0.15, ease: 'sine.inOut', ...upd }, B0 + 0.12 + n * 0.15));
      tl.call(k.sfx('rise', { gain: 0.35 }), null, B0 + 0.1);
      const PULL = B0 + 0.8;
      tl.to(st, { k: q0.kT, duration: 0.8, ease: 'back.out(2.2)', ...upd }, PULL);
      tl.to(st, { aL: -25, duration: 0.5, ease: 'power2.out', ...upd }, PULL);
      tl.to(st, { aR: -5, duration: 0.6, ease: 'back.out(2)', ...upd }, PULL + 0.05);
      tl.call(k.sfx('whoosh', { gain: 0.6, rate: 0.9 }), null, PULL);
      tl.call(k.sfx('tick', { gain: 0.55 }), null, PULL + 0.35);
      // v2 speech bubble: "For Deniz" -> avatar; "learning ... pay" -> question; "a bit more" (knot settled) -> answer
      tl.fromTo(av, { autoAlpha: 0, scale: 0, rotation: -25 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.6, ease: 'back.out(2.4)' }, B0 + 0.2);
      tl.fromTo(say, { autoAlpha: 0, scale: 0.3 }, { autoAlpha: 1, scale: 1, duration: 0.55, ease: 'back.out(1.9)' }, B0 + 0.42);
      tl.fromTo(sqWords, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'expo.out', stagger: 0.12 }, B0 + 0.55);
      tl.call(k.sfx('pop', { gain: 0.45, rate: 0.9 }), null, B0 + 0.22);
      tl.fromTo(saMore, { autoAlpha: 0, x: -18 }, { autoAlpha: 1, x: 0, duration: 0.55, ease: 'expo.out' }, B0 + 1.85);
      tl.call(k.sfx('tick', { gain: 0.4, rate: 1.2 }), null, B0 + 1.85);
      // "Between equal, one, and moderate, three" -> those labels light up on the Learning side
      pulseScale([wlAt(0)], B0 + 4.0, INK); pulseScale([rnAt(0)], B0 + 4.0);
      pulseScale([wlAt(-2)], B0 + 5.2, INK); pulseScale([rnAt(-2)], B0 + 5.2);
      tl.call(k.sfx('tick', { gain: 0.45, rate: 1.0 }), null, B0 + 4.0);
      tl.call(k.sfx('tick', { gain: 0.45, rate: 1.25 }), null, B0 + 5.2);
      // "that is a 2": the 2 pops off the ruler and the bubble completes "-> 2"
      const T2 = B0 + 6.5;
      Kit.rise(tl, H1.words, T2 + 0.1, { dur: 0.9, stagger: 0.06 });
      tl.fromTo(hit, { attr: { r: 0, cx: CX + q0.kT }, opacity: 1 }, { attr: { r: 46 }, opacity: 0, duration: 0.5, ease: 'expo.out', immediateRender: false }, T2);
      const bub0 = mkBub(fmt(q0.v));
      tl.set(bub0, { x: CX + q0.kT, y: RY - 92 }, T2);
      tl.to(bub0, { autoAlpha: 1, scale: 1.15, duration: 0.35, ease: 'back.out(3)' }, T2);
      tl.fromTo(saAr, { autoAlpha: 0, x: -14 }, { autoAlpha: 1, x: 0, duration: 0.35, ease: 'expo.out' }, T2);
      tl.fromTo(saTwo, { autoAlpha: 0, scale: 0.2 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(3)' }, T2 + 0.1);
      tl.call(k.sfx('pop', { gain: 0.6 }), null, T2 + 0.02);
      // "It goes into the table"
      const TF = B0 + 7.7;
      fly(bub0, q0, TF, 0.6);
      tl.call(k.sfx('whoosh', { gain: 0.35, rate: 1.4 }), null, TF);
      land(q0, TF + 0.6);
      tl.call(k.sfx('thud', { gain: 0.45, rate: 1.2 }), null, TF + 0.6);
      // mirror line + arrow across the diagonal, ghost 2, card flip -> 1/2
      const [ax, ay] = cellC(...q0.cell), [bx, by] = cellC(...q0.mirror);
      const s0 = [ax + 30, ay + 36], e0 = [bx + 38, by + 30], c0 = [bx + 70, ay + 70];
      arr.setAttribute('d', `M${s0[0]} ${s0[1]}Q${c0[0]} ${c0[1]} ${e0[0]} ${e0[1]}`);
      const ang = Math.atan2(e0[1] - c0[1], e0[0] - c0[0]), hl = 18;
      const hp = (da) => `${(e0[0] - hl * Math.cos(ang + da)).toFixed(1)} ${(e0[1] - hl * Math.sin(ang + da)).toFixed(1)}`;
      arrh.setAttribute('d', `M${hp(0.55)}L${e0[0]} ${e0[1]}L${hp(-0.55)}`);
      gsap.set(arrh, { opacity: 0 });
      // "and the mirror cell fills itself: pay versus learning is one half"
      const TM = B0 + 9.7;
      tl.to(mir, { opacity: 0.6, duration: 0.3 }, TM);
      Kit.draw(tl, mir, TM, 0.45, 'power2.out');
      Kit.draw(tl, arr, TM + 0.15, 0.4, 'power2.inOut');
      tl.to(arrh, { opacity: 1, duration: 0.1 }, TM + 0.5);
      tl.call(k.sfx('scribble', { gain: 0.3 }), null, TM + 0.1);
      tl.fromTo(V[q0.mirror[0]][q0.mirror[1]].a, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.25, ease: 'back.out(2)', immediateRender: false }, TM + 0.5);
      const TFL = B0 + 11.3;
      const tf = flip(q0, TFL, true);
      tl.call(k.sfx('flap', { gain: 0.7, rate: 1.1 }), null, TFL);
      tl.call(k.sfx('shimmer', { gain: 0.4 }), null, tf);
      tl.fromTo(ring, { attr: { cx: bx, cy: by, r: 40 }, opacity: 1 }, { attr: { r: 120 }, opacity: 0, duration: 0.6, ease: 'expo.out', immediateRender: false }, tf + 0.05);
      tl.set(ring, { opacity: 0 }, 0);
      tl.to([mir, arr, arrh], { opacity: 0, duration: 0.4 }, TFL + 0.6);
      const B1 = B0 + 12.4;
      tl.addLabel('b1', B1);

      // ------------------------------------------------------------ b2: five more tugs (montage), diagonal 1s
      Kit.sink(tl, H1.words, B1 + 0.05, { dur: 0.4 });
      Kit.rise(tl, H2.words, B1 + 0.35, { dur: 0.9, stagger: 0.06 });
      // the speech bubble and Deniz step aside for the montage; highlighted scale words calm down
      tl.to(say, { autoAlpha: 0, scale: 0.4, duration: 0.3, ease: 'power2.in' }, B1 + 0.05);
      tl.to(av, { autoAlpha: 0, scale: 0, rotation: 20, duration: 0.35, ease: 'back.in(1.8)' }, B1 + 0.12);
      tl.fromTo([wlAt(0), wlAt(-2)], { fill: INK }, { fill: '#4A443D', duration: 0.4, immediateRender: false }, B1 + 0.1);
      tl.fromTo([wlAt(0), wlAt(-2)], { fontWeight: 800 }, { fontWeight: 500, duration: 0.01, immediateRender: false }, B1 + 0.3);
      const PAIRS = [];
      for (let i = 0; i < CR.length; i++) for (let j = i + 1; j < CR.length; j++) if (!(i === iP && j === iL) && !(i === iL && j === iP)) PAIRS.push([i, j]);
      const M0 = B1 + 0.15, DT = 0.74;
      let curL = iL, curR = iP;
      PAIRS.forEach(([L, R], n) => {
        const t = M0 + n * DT, q = pairInfo(L, R);
        // swap the characters that change
        [[0, L, curL, 'pL'], [1, R, curR, 'pR']].forEach(([sd, ci, cur, key]) => {
          if (ci === cur) return;
          tl.to(st, { [key]: 0, duration: 0.1, ease: 'power2.in', ...upd }, t);
          showP(sd, ci, t + 0.1);
          tl.to(st, { [key]: 1, duration: 0.26, ease: 'back.out(2.4)', ...upd }, t + 0.1);
        });
        curL = L; curR = R;
        tl.to(st, { k: 0, aL: -12, aR: 12, duration: 0.16, ease: 'power2.inOut', ...upd }, t);
        tl.call(k.sfx('pop', { gain: 0.35, rate: 1.3 + n * 0.05 }), null, t + 0.1);
        // the pull
        tl.to(st, { k: q.kT, duration: 0.3, ease: 'back.out(1.8)', ...upd }, t + 0.2);
        tl.to(st, { aL: q.winL ? -24 : -4, aR: q.winL ? 4 : 24, duration: 0.3, ease: 'power2.out', ...upd }, t + 0.2);
        tl.call(k.sfx('tick', { gain: 0.45, rate: 0.9 + q.v * 0.08 }), null, t + 0.36);
        tl.fromTo(hit, { attr: { r: 0, cx: CX + q.kT }, opacity: 1 }, { attr: { r: 40 }, opacity: 0, duration: 0.4, ease: 'expo.out', immediateRender: false }, t + 0.4);
        const bub = mkBub(fmt(q.v));
        tl.set(bub, { x: CX + q.kT, y: RY - 92 }, t + 0.38);
        tl.to(bub, { autoAlpha: 1, scale: 1.15, duration: 0.14, ease: 'back.out(3)' }, t + 0.38);
        fly(bub, q, t + 0.48, 0.34);
        land(q, t + 0.82);
        tl.call(k.sfx('pop', { gain: 0.45, rate: 1 + n * 0.08 }), null, t + 0.82);
        flip(q, t + 0.9, false);
        tl.call(k.sfx('flap', { gain: 0.3, rate: 1.3 }), null, t + 0.9);
      });
      const D0 = M0 + (PAIRS.length - 1) * DT + 1.25;
      // relax, then ones ripple down the diagonal
      tl.to(st, { k: 0, aL: -10, aR: 10, duration: 0.6, ease: 'power2.inOut', ...upd }, D0 - 0.1);
      tl.set(mir, { strokeDashoffset: () => mir.getTotalLength() }, D0 - 0.01);
      tl.to(mir, { opacity: 0.6, duration: 0.2 }, D0);
      tl.to(mir, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.out' }, D0);
      for (let i = 0; i < CR.length; i++) {
        const t = D0 + 0.12 + i * 0.12;
        tl.fromTo(V[i][i].b, { autoAlpha: 0, scale: 0.3 }, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'back.out(2.6)', immediateRender: false }, t);
        tl.set(M.cells[i][i], { backgroundColor: 'rgba(30,27,24,.14)' }, t);
        tl.to(M.cells[i][i], { backgroundColor: '#ffffff', duration: 0.6, ease: 'power1.in' }, t + 0.1);
        tl.call(k.sfx('tick', { gain: 0.4, rate: 1.2 + i * 0.12 }), null, t);
      }
      tl.to(mir, { opacity: 0, duration: 0.4 }, D0 + 0.85);
      const B2 = D0 + 1.4;
      tl.addLabel('b2', B2);

      return {
        tl,
        ambient(at) {
          amb.t = at; draw();
          const bp = ((at + 0.8) % 3.3 + 3.3) % 3.3;            // Deniz avatar blinks (pure function of time)
          den.eyes.forEach((e) => e.setAttribute('ry', bp < 0.12 ? 1.2 : 7));
          if (P.blades) gsap.set(P.blades, { rotation: at * 50, svgOrigin: '50 38' });
          P.flow(at, 1 - Kit.smooth(0, 0.3, tl.time()));
        },
      };
    },
  });
})();
