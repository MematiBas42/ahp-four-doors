/* S1 — The tree (AHP hierarchy).
   Entrance starts from the S0 composition (four doors at LAYOUT.doors, no Deniz); the camera pulls back (dot grid),
   the doors crouch, hop, shrink and land in the bottom row of a hierarchy (LAYOUT.tree); the goal card drops in on two
   strings and swings. b1: ink branches grow from the goal, the four criterion chips pop in on the middle level.
   b2: 16 thin lines in criterion colours weave a net from every criterion to every door; small "questions" flow down.
   window.AHPTree.build() returns the finished tree (S1's end frame); S2 rebuilds it to start seamlessly.
   All markup assigned via innerHTML below is authored in this file (no user input). */
(() => {
  const INK = '#1E1B18';

  function build(k, root, id) {
    const { gsap } = k;
    const A = window.Art, T = A.LAYOUT.tree, D = A.LAYOUT.doors, NUM = window.NUM;
    const S = '.s-' + id;
    const css = k.el('style', '', root);
    css.textContent = `
      ${S} .tr-bg { left:0; top:0; width:1920px; height:1080px; background: var(--paper); }
      ${S} .tr-grid { left:-480px; top:-270px; width:2880px; height:1620px; transform-origin:50% 50%;
        background-image: radial-gradient(circle, rgba(30,27,24,.13) 2.4px, transparent 2.9px); background-size:48px 48px; }
      ${S} .tr-kick { left:120px; top:112px; font-size:22px; }
      ${S} .tr-goal { left:575px; top:110px; width:770px; height:120px; }
      ${S} .tr-goal .str { position:absolute; top:-150px; width:5px; height:152px; background:${INK}; border-radius:3px; }
      ${S} .tr-goal .face { position:absolute; inset:0; background:#FFFDF8; border:5px solid ${INK}; border-radius:24px;
        box-shadow: 8px 9px 0 rgba(30,27,24,.88); display:flex; align-items:center; gap:22px; padding:0 28px 0 20px; }
      ${S} .tr-goal .face svg { flex:none; display:block; }
      ${S} .tr-goal .tx b { display:block; font:600 17px/1 var(--mono); letter-spacing:.2em; color:#9A4E1E; margin-bottom:9px; text-transform:uppercase; }
      ${S} .tr-goal .tx span { display:block; font:600 50px/1 var(--display); font-variation-settings:'SOFT' 50,'opsz' 96;
        letter-spacing:-.015em; color:${INK}; white-space:nowrap; }
      ${S} .tr-flow { left:0; top:480px; width:1920px; height:140px; pointer-events:none; }
    `;
    const bg = k.el('div', 'tr-bg', root);
    const grid = k.el('div', 'tr-grid', root);
    const kick = k.el('div', 'kicker tr-kick', root, 'Step 1 · Hierarchy');

    // ---- connection art: 4 branches goal -> criteria, 16 lines criteria -> doors
    const GOALB = 230, CHIP_T = T.critY - 38, CHIP_B = T.critY + 30, DOOR_T = T.doorY - T.doorH / 2 + 12;
    const branchD = T.critX.map((x) => `M960 ${GOALB}C960 ${GOALB + 120} ${x} ${CHIP_T - 110} ${x} ${CHIP_T + 6}`);
    const lines = [];
    NUM.criteria.forEach((c, i) => NUM.alternatives.forEach((a, j) => {
      lines.push({ i, j, x0: T.critX[i] + (j - 1.5) * 18, y0: CHIP_B, x1: T.doorX[j] + (i - 1.5) * 28, y1: DOOR_T, c: A.CRIT[c].c });
    }));
    const svg = k.svg(`<svg viewBox="0 0 1920 1080">
        <g class="branches" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round">
          ${branchD.map((d) => `<path d="${d}"/>`).join('')}</g>
        <circle class="hub" cx="960" cy="${GOALB + 2}" r="9" fill="${INK}"/>
        <g class="net" fill="none" stroke-width="4" stroke-linecap="round">
          ${lines.map((l) => `<path d="M${l.x0.toFixed(1)} ${l.y0}L${l.x1.toFixed(1)} ${l.y1}" stroke="${l.c}"/>`).join('')}</g>
      </svg>`, root);
    const branches = [...svg.querySelectorAll('.branches path')], hub = svg.querySelector('.hub');
    const netPaths = [...svg.querySelectorAll('.net path')];
    lines.forEach((l, n) => { l.el = netPaths[n]; });

    // flowing "questions" along the net (ambient); canvas sits between the net and the doors
    const flowC = k.el('canvas', 'tr-flow', root); flowC.width = 1920; flowC.height = 140;
    const fx = flowC.getContext('2d');
    const R = k.rng(341), ph = lines.map(() => R());
    let drawn = false;
    const flow = (at, a) => {
      if (!(a > 0.001)) { if (drawn) { fx.clearRect(0, 0, 1920, 140); drawn = false; } return; }
      fx.clearRect(0, 0, 1920, 140); drawn = true;
      lines.forEach((l, n) => {
        for (let q = 0; q < 2; q++) {
          const u = ((at * 0.3 + ph[n] + q * 0.5) % 1 + 1) % 1;
          const x = l.x0 + (l.x1 - l.x0) * u, y = l.y0 + (l.y1 - l.y0) * u - 480;
          const al = a * Math.sin(Math.PI * u);
          fx.globalAlpha = al; fx.fillStyle = l.c; fx.beginPath(); fx.arc(x, y, 6, 0, 6.2832); fx.fill();
          fx.lineWidth = 2; fx.strokeStyle = INK; fx.stroke();
        }
      });
      fx.globalAlpha = 1;
    };

    // ---- doors: created at the S0 positions; their resting (tree) transform is set here (origin bottom centre)
    const sc = T.doorW / D.w;
    const doors = NUM.alternatives.map((alt, i) => {
      const d = A.door(k, root, { alt, x: D.x[i], y: D.y, w: D.w, h: D.h });
      d.alt = alt;
      d.dx = T.doorX[i] - (D.x[i] + D.w / 2);
      d.dy = (T.doorY + T.doorH / 2) - (D.y + D.h);
      gsap.set(d.el, { transformOrigin: '50% 100%', x: d.dx, y: d.dy, scale: sc });
      // name plate moves below the door so the lines can reach the door tops
      gsap.set(d.sign, { xPercent: -50, x: 0, bottom: -80, scale: 1.34, transformOrigin: '50% 0%' });
      return d;
    });
    const blades = (doors.find((d) => d.alt === 'Energy') || doors[2]).icon.querySelector('.blades');

    // ---- criteria chips (centred on LAYOUT.tree.critX / critY)
    const chips = NUM.criteria.map((c, i) => {
      const el = A.chip(k, root, { crit: c, x: T.critX[i], y: T.critY, size: 52 });
      gsap.set(el, { xPercent: -50, yPercent: -50 });
      return el;
    });

    // ---- goal card hanging on two strings
    const goal = k.el('div', 'tr-goal', root);
    goal.innerHTML = `<div class="str" style="left:120px"></div><div class="str" style="right:120px"></div>
      <div class="face"><svg viewBox="0 0 100 100" width="76" height="76">
        <circle cx="50" cy="50" r="44" fill="${A.GOLD}" stroke="${INK}" stroke-width="5"/>
        <path d="m50 22 8.2 16.6 18.3 2.7-13.3 12.9 3.1 18.2L50 63.8l-16.3 8.6 3.1-18.2-13.3-12.9 18.3-2.7z" fill="#fff" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
      </svg><div class="tx"><b>The goal</b><span>Deniz’s best first job</span></div></div>`;
    gsap.set(goal, { transformOrigin: '50% -110px' });

    const head = Kit.headline(k, root, 'One big question becomes *many small ones.*', { x: 120, y: 922, size: 56, width: 1680, align: 'center' });

    return { bg, grid, kick, svg, branches, hub, lines, doors, chips, goal, head, sc, flow, blades };
  }
  window.AHPTree = { build };

  /* v2 definition card: kicker "AHP · Analytic Hierarchy Process" + three pictogram steps
     (compare in pairs -> get weights -> score the options). Centred under the door row (y 892..1020). */
  function buildDefCard(k, root, id) {
    const { gsap } = k;
    const A = window.Art, NUM = window.NUM, S = '.s-' + id;
    const css = k.el('style', '', root);
    css.textContent = `
      ${S} .tr-def { left:960px; top:894px; display:flex; flex-direction:column; align-items:center; gap:12px;
        padding:14px 40px 16px; background:#FFFDF8; border:4px solid ${INK}; border-radius:22px; white-space:nowrap;
        box-shadow: 7px 8px 0 rgba(30,27,24,.85); transform-origin:50% 100%; }
      ${S} .tr-def .kk { font:600 22px/1 var(--mono); letter-spacing:.14em; text-transform:uppercase; color:#9A4E1E; }
      ${S} .tr-def .kk b { color:${INK}; font-weight:800; }
      ${S} .tr-def .row { display:flex; align-items:center; gap:16px; }
      ${S} .tr-def .stp { position:relative; display:flex; align-items:center; gap:12px; font:600 28px/1 var(--text); color:${INK}; }
      ${S} .tr-def .ico { position:relative; width:56px; height:56px; flex:none; }
      ${S} .tr-def .ico svg { position:absolute; inset:0; width:56px; height:56px; overflow:visible; }
      ${S} .tr-def .ph { position:absolute; left:0; top:0; width:56px; height:56px; border-radius:50%; border:3px dashed rgba(30,27,24,.45);
        display:flex; align-items:center; justify-content:center; font:700 24px/1 var(--mono); color:rgba(30,27,24,.55); box-sizing:border-box; }
      ${S} .tr-def .ar { width:46px; height:22px; flex:none; transform-origin:0% 50%; }
    `;
    const el = k.el('div', 'tr-def', root);
    gsap.set(el, { xPercent: -50 });
    const kk = k.el('div', 'kk', el);
    const kb = k.el('b', '', kk); kb.textContent = 'AHP';
    const kt = k.el('span', '', kk); kt.textContent = '\u00a0· Analytic Hierarchy Process';
    const kkAll = k.split(kb, 'chars').concat(k.split(kt, 'chars'));
    kkAll.forEach((c) => { c.style.display = 'inline-block'; c.style.whiteSpace = 'pre'; });
    const row = k.el('div', 'row', el);

    const CC = (c) => A.CRIT[c].c;
    const w = NUM.criteria_weights, wmax = Math.max(...w);
    const ICONS = [
      // balance: Learning (left) outweighs Pay (right)
      `<svg viewBox="0 0 60 60"><path d="M22 55h16l-8-17z" fill="#fff" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
        <g class="beam"><path d="M6 38H54" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="12" cy="28.5" r="8" fill="${CC('Learning')}" stroke="${INK}" stroke-width="3.5"/>
        <circle cx="48" cy="28.5" r="8" fill="${CC('Pay')}" stroke="${INK}" stroke-width="3.5"/></g></svg>`,
      // four bars in criterion colours (heights = criteria weights)
      `<svg viewBox="0 0 60 60"><path d="M3 55H57" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
        ${NUM.criteria.map((c, i) => `<rect class="bar" data-h="${(46 * w[i] / wmax).toFixed(1)}" x="${6 + i * 13}" y="31" width="10" height="24"
          fill="${CC(c)}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`).join('')}</svg>`,
      // podium with a star: the options get a score and a ranking
      `<svg viewBox="0 0 60 60"><g fill="#fff" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round">
        <path d="M4 40h16v15H4z"/><path d="M20 30h20v25H20z"/><path d="M40 45h16v10H40z"/></g>
        <path class="star" d="m30 5 3.5 7 7.7 1.1-5.6 5.4 1.3 7.7L30 22.6l-6.9 3.6 1.3-7.7-5.6-5.4 7.7-1.1z" fill="${A.GOLD}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`,
    ];
    const LABELS = ['compare in pairs', 'get weights', 'score the options'];
    const steps = [], arrows = [];
    LABELS.forEach((lab, n) => {
      if (n) {
        const a = k.el('div', 'ar', row);
        a.innerHTML = `<svg viewBox="0 0 46 22" width="46" height="22"><path d="M3 11H40M31 3l10 8-10 8" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        arrows.push(a);
      }
      const s = k.el('div', 'stp', row);
      const box = k.el('div', 'ico', s);
      const ph = k.el('div', 'ph', box, String(n + 1));
      const ico = k.el('div', '', box); ico.style.cssText = 'position:absolute;inset:0';
      ico.innerHTML = ICONS[n];
      const h = Kit.headline(k, s, lab, { x: 0, y: 0, width: 400 });
      Object.assign(h.el.style, { position: 'relative', left: 'auto', top: 'auto', width: 'auto', font: '600 28px/1.1 var(--text)', letterSpacing: '0' });
      const st = { ph, ico, words: h.words };
      if (n === 0) {
        const beam = ico.querySelector('.beam');
        gsap.set(beam, { svgOrigin: '30 38', rotation: 0 });
        st.anim = (tl, t) => {
          tl.fromTo(beam, { rotation: 0 }, { rotation: -11, duration: 0.9, ease: 'elastic.out(1,0.45)' }, t + 0.1);
        };
      } else if (n === 1) {
        const bars = [...ico.querySelectorAll('.bar')];
        st.anim = (tl, t) => bars.forEach((b, i) => {
          const hh = +b.dataset.h;
          tl.fromTo(b, { attr: { y: 31, height: 24 } }, { attr: { y: 55 - hh, height: hh }, duration: 0.7, ease: 'back.out(1.8)' }, t + 0.05 + i * 0.05);
        });
      } else {
        const star = ico.querySelector('.star');
        gsap.set(star, { svgOrigin: '30 15', scale: 1, rotation: 0 });
        st.anim = (tl, t) => {
          tl.fromTo(star, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.6, ease: 'back.out(2.6)' }, t + 0.1);
        };
      }
      steps.push(st);
    });
    return { el, kk: kkAll, steps, arrows, ph: steps.map((s) => s.ph) };
  }

  Deck.scene({ step: 1,
    id: 'tree', title: 'The hierarchy', speaker: 'Furkan', music: 'act1', hud: 'dark',
    // slot 34 s (v2): plays 15.0 + 3.0 + 3.2 = 21.2 s, holds 12.8 s -> 34.0 s
    // b0 is long on purpose: the AHP card, its three steps and the goal appear when the note says them (~2.6 words/s)
    holds: [3.0, 5.0, 4.8],
    notes: [
      'Our tool is AHP, the Analytic Hierarchy Process, from Thomas Saaty. Three moves: compare things in pairs, turn the answers into weights, then score the options. First, draw the problem as a hierarchy. At the top: the goal, the best first job for Deniz.',
      'In the middle: what Deniz actually cares about. Pay, learning, stability, and life, meaning the city and the hours.',
      'At the bottom: the four doors. Instead of one impossible question, we now have small ones along these lines.',
    ],
    build(root, k) {
      const { gsap } = k;
      const tl = gsap.timeline({ paused: true });
      const P = build(k, root, 'tree');

      // ------------------------------------------------------------ entrance: S0 doors hop into the tree
      tl.fromTo(P.bg, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power1.inOut' }, 0);
      tl.fromTo(P.grid, { opacity: 0, scale: 1.45 }, { opacity: 1, scale: 1, duration: 2.6, ease: 'power2.inOut' }, 0.05);
      tl.call(k.source(''), null, 0.01);
      const kc = k.split(P.kick, 'chars');
      // "First, draw the problem as a hierarchy." (~10 s into the note)
      tl.fromTo(kc, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out', stagger: 0.02 }, 10.05);
      tl.call(k.sfx('tick', { gain: 0.3, rate: 1.1 }), null, 10.05);

      // ---- v2: AHP definition card (bottom, under the door row; gone by b1). Not part of AHPTree (S2 never sees it).
      const DEF = buildDefCard(k, root, 'tree');
      tl.fromTo(DEF.el, { autoAlpha: 0, y: 70, scale: 0.86 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.8, ease: 'expo.out' }, 0.95);
      tl.fromTo(DEF.kk, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out', stagger: 0.014 }, 1.15);
      tl.fromTo(DEF.ph, { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: 'back.out(2.4)', stagger: 0.09 }, 1.45);
      tl.call(k.sfx('pop', { gain: 0.4, rate: 0.85 }), null, 1.0);
      // three moves, each when it is said: pairs ~5.0 s, weights ~6.8 s, score ~8.7 s
      [5.0, 6.8, 8.7].forEach((t, n) => {
        const s = DEF.steps[n];
        if (n) tl.fromTo(DEF.arrows[n - 1], { autoAlpha: 0, scaleX: 0 }, { autoAlpha: 1, scaleX: 1, duration: 0.35, ease: 'power3.out' }, t - 0.2);
        tl.fromTo(s.ph, { autoAlpha: 1, scale: 1 }, { autoAlpha: 0, scale: 0.3, duration: 0.18, ease: 'power2.in', immediateRender: false }, t);
        tl.fromTo(s.ico, { autoAlpha: 0, scale: 0.2, rotation: -14 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.6, ease: 'back.out(2.6)' }, t + 0.08);
        tl.fromTo(s.words, { yPercent: 115 }, { yPercent: 0, duration: 0.7, ease: 'expo.out', stagger: 0.05 }, t + 0.12);
        tl.call(k.sfx('pop', { gain: 0.45, rate: 1 + n * 0.14 }), null, t + 0.08);
        s.anim(tl, t + 0.25);
      });

      const ORDER = [0, 3, 1, 2];               // outer doors hop first
      P.doors.forEach((d, i) => {
        const t = 0.45 + ORDER.indexOf(i) * 0.13;
        const o = { p: 0, sq: 0 };
        const arc = 170 + 40 * (i % 2);
        const apply = () => {
          const p = o.p, e = p * p * (3 - 2 * p);
          const s = 1 + (P.sc - 1) * Math.min(1, p * 1.15);
          gsap.set(d.el, { x: d.dx * e, y: d.dy * p - arc * 4 * p * (1 - p), scaleX: s * (1 + 0.12 * o.sq), scaleY: s * (1 - 0.12 * o.sq),
            rotation: (d.dx > 0 ? 1 : -1) * 8 * Math.sin(Math.PI * p) });
        };
        d.o = o; d.apply = apply;
        apply();
        tl.to(o, { sq: 1, duration: 0.18, ease: 'power2.out', onUpdate: apply }, t);           // anticipation: crouch
        tl.to(o, { sq: -0.8, duration: 0.14, ease: 'power2.in', onUpdate: apply }, t + 0.18);   // stretch on take-off
        tl.to(o, { p: 1, duration: 0.64, ease: 'power1.inOut', onUpdate: apply }, t + 0.22);    // flight + shrink
        tl.to(o, { sq: 0, duration: 0.3, ease: 'sine.inOut', onUpdate: apply }, t + 0.44);
        tl.to(o, { sq: 1.3, duration: 0.07, ease: 'power2.out', onUpdate: apply }, t + 0.86);   // landing squash
        tl.to(o, { sq: 0, duration: 0.65, ease: 'elastic.out(1,0.38)', onUpdate: apply }, t + 0.93);
        // name plate ducks away on take-off and pops back in under the landed door
        tl.fromTo(d.sign, { bottom: 416, scale: 1, autoAlpha: 1 }, { scale: 0.2, autoAlpha: 0, duration: 0.16, ease: 'power2.in' }, t + 0.16);
        tl.set(d.sign, { bottom: -80 }, t + 0.4);
        tl.to(d.sign, { scale: 1.34, autoAlpha: 1, duration: 0.5, ease: 'back.out(2.6)' }, t + 0.98);
        tl.call(k.sfx('thud', { gain: 0.55, rate: 1.15 + i * 0.07 }), null, t + 0.86);
      });
      tl.call(k.sfx('whoosh', { gain: 0.6, rate: 0.95 }), null, 0.62);

      // goal card drops in on its strings, bounces, swings out ("At the top: the goal", ~12.9 s)
      const G = 12.85;
      tl.fromTo(P.goal, { y: -440 }, { y: 0, duration: 1.15, ease: 'elastic.out(0.85,0.42)' }, G);
      tl.fromTo(P.goal, { rotation: 0 }, { rotation: 3.2, duration: 0.3, ease: 'power1.out' }, G + 0.3);
      tl.to(P.goal, { rotation: -2.0, duration: 0.42, ease: 'sine.inOut' }, G + 0.6);
      tl.to(P.goal, { rotation: 1.1, duration: 0.4, ease: 'sine.inOut' }, G + 1.02);
      tl.to(P.goal, { rotation: -0.45, duration: 0.36, ease: 'sine.inOut' }, G + 1.42);
      tl.to(P.goal, { rotation: 0, duration: 0.3, ease: 'sine.out' }, G + 1.78);
      tl.call(k.sfx('drop', { gain: 0.45 }), null, G);
      tl.call(k.sfx('boing', { gain: 0.4, rate: 0.9 }), null, G + 0.23);
      tl.call(k.source('Saaty, 1980'), null, 3.4);              // "... from Thomas Saaty."
      const B0 = G + 2.15;                                        // 15.0
      tl.addLabel('b0', B0);

      // ------------------------------------------------------------ b1: branches grow, criteria pop in
      P.branches.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
      // the AHP card shrinks away: the tree (and the b1 headline) need the space
      tl.to(DEF.el, { autoAlpha: 0, scale: 0.6, y: 50, duration: 0.45, ease: 'power3.in' }, B0 + 0.05);
      tl.fromTo(P.hub, { attr: { r: 0 } }, { attr: { r: 9 }, duration: 0.3, ease: 'back.out(3)' }, B0 + 0.05);
      tl.to(P.goal, { y: -10, duration: 0.14, ease: 'power2.out' }, B0 + 0.05);
      tl.to(P.goal, { y: 0, duration: 0.5, ease: 'back.out(3)' }, B0 + 0.19);
      tl.to(P.branches, { strokeDashoffset: 0, duration: 0.62, ease: 'power2.inOut', stagger: 0.1 }, B0 + 0.12);
      tl.call(k.sfx('scribble', { gain: 0.35 }), null, B0 + 0.15);
      P.chips.forEach((c, i) => {
        const t = B0 + 0.62 + i * 0.13;
        tl.fromTo(c, { scale: 0.15, autoAlpha: 0, rotation: (i % 2 ? 9 : -9) }, { scale: 1, autoAlpha: 1, rotation: 0, duration: 0.6, ease: 'back.out(2.4)' }, t);
        tl.call(k.sfx('pop', { gain: 0.5, rate: 0.9 + i * 0.12 }), null, t + 0.02);
      });
      const H1 = Kit.headline(k, root, 'Goal, criteria, *options.*', { x: 120, y: 922, size: 56, width: 1680, align: 'center' });
      gsap.set(H1.words, { yPercent: 115 });
      Kit.rise(tl, H1.words, B0 + 0.9, { dur: 0.9, stagger: 0.07 });
      const B1 = B0 + 3.0;
      tl.addLabel('b1', B1);

      // ------------------------------------------------------------ b2: the net (16 lines, criterion colours)
      Kit.sink(tl, H1.words, B1 + 0.05, { dur: 0.45 });
      tl.to(P.kick, { opacity: 0, duration: 0.4 }, B1 + 0.05);
      P.lines.forEach((l) => { const L = l.el.getTotalLength(); l.el.style.strokeDasharray = L; l.el.style.strokeDashoffset = L; });
      P.lines.forEach((l) => tl.to(l.el, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.inOut' }, B1 + 0.2 + l.i * 0.24 + l.j * 0.06));
      P.chips.forEach((c, i) => {
        const t = B1 + 0.16 + i * 0.24;
        tl.to(c, { scale: 1.12, duration: 0.12, ease: 'power2.out' }, t);
        tl.to(c, { scale: 1, duration: 0.45, ease: 'back.out(3)' }, t + 0.12);
        tl.call(k.sfx('tick', { gain: 0.35, rate: 1 + i * 0.1 }), null, t);
      });
      // each door gives a little bounce when its last line arrives
      P.doors.forEach((d, j) => {
        const t = B1 + 0.2 + 3 * 0.24 + j * 0.06 + 0.66;
        tl.to(d.o, { sq: 0.75, duration: 0.08, ease: 'power2.out', onUpdate: d.apply }, t);
        tl.to(d.o, { sq: 0, duration: 0.55, ease: 'elastic.out(1,0.4)', onUpdate: d.apply }, t + 0.08);
        tl.call(k.sfx('tick', { gain: 0.3, rate: 1.4 + j * 0.08 }), null, t);
      });
      gsap.set(P.head.words, { yPercent: 115 });
      Kit.rise(tl, P.head.words, B1 + 0.9, { dur: 1.0, stagger: 0.06 });
      const B2 = B1 + 3.2;
      tl.addLabel('b2', B2);

      // ------------------------------------------------------------ ambient: turbine spins, questions flow down the net
      return {
        tl,
        ambient(at) {
          if (P.blades) gsap.set(P.blades, { rotation: at * 50, svgOrigin: '50 38' });
          P.flow(at, Kit.smooth(B2 - 1.1, B2, tl.time()));
        },
      };
    },
  });
})();
