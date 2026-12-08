/* S5 — Score the doors (v2, 5 beats).
   Entrance/b0 (step 2): four criterion liquids flood over S4, paper follows. Under the Pay chip, Defence and Academia
       drop in and play tug of war over a Saaty ruler; the knot lands on 5 ("strong"). The 5 flies into a Pay card whose
       four door bars grow to the local scores (NUM.local.Pay.w); the other three criteria flash their cards.
   b1 (step 5): the cards collapse into criterion jugs filled to their weights, goal card + branches, tanks rise next
       to the doors.
   b2: the jugs pour one after another (jet thickness = weight x local score); the Defence tank stacks layer by layer
       while the weighted sum appears term by term (NUM.defence_sum); crown on the winner.
   b3 (step 6): the tree shrinks to a strip (AHP result); a real 2-D TOPSIS plot: x = distance to the best (d+),
       y = distance to the worst (d-), ideal corner top-left, worst corner bottom-right; doors drop in as dots;
       Defence's d+ / d- drawn as dashed gaps; closeness = d- / (d+ + d-) and the TOPSIS ranking; stamp "Same winner."
   b4 (step 5, surprise): the tree comes back; a Life slider is dragged 16 % -> 25 %; jugs re-level, tanks slosh,
       the crown jumps when the lead flips; Defence falls to third.
   Everything visible is a pure function of timeline time T (canvas + DOM redrawn from a master proxy and ambient). */
(() => {
  const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const sm = (a, b, x) => { const t = seg(x, a, b); return t * t * (3 - 2 * t); };
  const io2 = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const o2 = (t) => 1 - (1 - t) * (1 - t);
  const o3 = (t) => 1 - Math.pow(1 - t, 3);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const mix = (hex, to, t) => { const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
    const c = (s) => Math.round(lerp((a >> s) & 255, (b >> s) & 255, t)); return `rgb(${c(16)},${c(8)},${c(0)})`; };
  const f2 = (v) => v.toFixed(2);

  const N = window.NUM, A = window.Art;
  const INK = A.INK, GOLD = A.GOLD, PAPER = '#F3EEE4', MUTE = '#6B655C';
  const CRIT = N.criteria, ALTS = N.alternatives, NC = CRIT.length, NA = ALTS.length;
  const LOC = CRIT.map((c) => N.local[c].w);                 // LOC[c][a]
  const W0 = N.criteria_weights, WF = N.flip_demo.weights;
  const LIFE = CRIT.indexOf(N.flip_demo.criterion);
  const L0 = W0[LIFE], L1 = WF[LIFE], LFLIP = N.sensitivity.Life.at;
  // weights / global priorities as a function of the Life weight (others rescaled proportionally), pinned to NUM at both ends
  const wModel = (L) => W0.map((w, i) => (i === LIFE ? L : w * (1 - L) / (1 - L0)));
  const gModel = (L) => { const w = wModel(L); return ALTS.map((_, a) => w.reduce((s, wc, c) => s + wc * LOC[c][a], 0)); };
  const gm0 = gModel(L0), gm1 = gModel(L1), wm1 = wModel(L1);
  const wAt = (L) => { const u = (L - L0) / (L1 - L0), m = wModel(L); return m.map((v, c) => v + (WF[c] - wm1[c]) * u); };
  const gAt = (L) => { const u = (L - L0) / (L1 - L0), m = gModel(L);
    return m.map((v, a) => v + lerp(N.global[a] - gm0[a], N.flip_demo.global[a] - gm1[a], u)); };
  const rankOf = (g) => { const o = g.map((v, a) => [v, a]).sort((x, y) => y[0] - x[0]); const r = []; o.forEach(([, a], i) => (r[a] = i + 1)); return r; };
  const WIN0 = ALTS.indexOf(N.ranking[0]), WIN1 = ALTS.indexOf(N.flip_demo.ranking[0]);

  // worked examples from NUM
  const AE = N.alt_example, EXC = CRIT.indexOf(AE.criterion), EXV = AE.value;
  const EXA = ALTS.indexOf(AE.pair[0]), EXB = ALTS.indexOf(AE.pair[1]);
  const SAATY = { 1: 'equal', 3: 'moderate', 5: 'strong', 7: 'very strong', 9: 'extreme' };
  const DS = N.defence_sum, DSA = ALTS.indexOf('Defence');
  const DP = N.topsis_detail.d_plus, DM = N.topsis_detail.d_minus, CC = N.topsis;

  // ---------------------------------------------------------------- layout (stage px)
  const LT = A.LAYOUT.tree;
  const CX = LT.critX;                        // jug centres
  const DX = LT.doorX;                        // column centres (door + tank)
  const TX = DX.map((x) => x + 69);           // tank centres
  const DOORX = DX.map((x) => x - 84);        // door centres
  const JUG_TOP = 312, JUG_BOT = 438, JUG_FULL = 0.55, JUG_H = 124, ROSE = 440;
  const TANK_TOP = 600, TANK_BOT = 900, T_IN = 894, T_FULL = 0.32, T_S = 280 / T_FULL;
  const DOOR_W = 120, DOOR_H = 190, DOOR_TOP = TANK_BOT - DOOR_H, FLOOR = TANK_BOT;
  const SL_Y = 196, SL_X0 = 600, SL_X1 = 1560, SL_MIN = 0.10, SL_MAX = 0.30;
  const xOfL = (L) => SL_X0 + (L - SL_MIN) / (SL_MAX - SL_MIN) * (SL_X1 - SL_X0);
  const CHIP_Y = 238;
  // b0 tug between the two example doors (they stand at their final tree positions)
  const DIR = Math.sign(DOORX[EXB] - DOORX[EXA]) || 1;   // +1: EXB is to the right of EXA
  const RC = (DOORX[EXA] + DOORX[EXB]) / 2, SP = 50, RY = 858, ROPE_Y = FLOOR - 87;
  const rx = (v, side) => RC + side * (v - 1) * SP;      // side -DIR = towards EXA
  const KXV = rx(EXV, -DIR);
  const CHIP_TUG_Y = 430;
  // b0 local-score cards (one under each criterion chip)
  const CARD_Y = 306, CARD_W = 300, CARD_H = 214, BAR_BASE = 170, BAR_S = 340;
  const barX = (i) => 45 + i * 70;
  // b3 TOPSIS plot (equal scale on both axes, nice ticks)
  const nice = (mx) => { const raw = mx / 5, mag = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / mag;
    const st = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag; return { step: st, top: Math.ceil(mx * 1.03 / st) * st }; };
  const AX = nice(Math.max(...DP, ...DM));
  const PX0 = 330, PY0 = 935, PLEN = 660, PS = PLEN / AX.top;
  const px = (d) => PX0 + d * PS, py = (d) => PY0 - d * PS;
  const PX1 = px(AX.top), PY1 = py(AX.top);
  // b3 strip: the whole tree layer scaled down into the top-right column
  const STRIP_S = 0.36, STRIP_X = 1240, STRIP_Y = 250;
  const STX = STRIP_X - 170 * STRIP_S, STY = STRIP_Y - 560 * STRIP_S;
  const RP_X = 1240, ROW_Y = 566, ROW_H = 74, BAR_X = 1478, BAR_MAX = 250;

  // ---------------------------------------------------------------- timing (scene-local seconds)
  const FLOOD = 1.05;
  // b0
  const PAYCHIP = 1.35;
  const others = ALTS.map((_, a) => a).filter((a) => a !== EXA && a !== EXB);
  const DROP = ALTS.map((_, a) => (a === EXA ? 1.7 : a === EXB ? 1.85 : 9.55 + others.indexOf(a) * 0.15));
  const ROPE = 2.55, RULER = 2.8, QUEST = 3.2, PULL0 = 5.0, PULL1 = 6.6, ANS = 6.75;
  const CHIPFLY = 8.25, FLY0 = 8.35, FLY1 = 9.15, TUG_OUT = 8.5;
  const otherC = CRIT.map((_, c) => c).filter((c) => c !== EXC);
  const CARD_IN = CRIT.map((_, c) => (c === EXC ? 9.05 : 13.0 + otherC.indexOf(c) * 0.42));
  const CHIP_IN = CRIT.map((_, c) => (c === EXC ? PAYCHIP : CARD_IN[c] - 0.12));
  const BAR_IN = (c, i) => (c === EXC ? CARD_IN[c] + 0.25 + i * 0.14 : CARD_IN[c] + 0.2 + i * 0.06);
  const BAR_D = (c) => (c === EXC ? 0.75 : 0.5);
  const HL = { [EXA]: 11.4, [EXB]: 12.4 };
  const B0 = 15.0;
  // b1
  const CARD_OUT = B0 + 0.1, JUGIN = B0 + 0.35, JUGFILL = B0 + 0.9, TANKIN = B0 + 1.3;
  const B1 = B0 + 5.5;
  // b2
  const OPEN_C = CRIT.map((_, c) => B1 + 0.7 + c * 1.4), ARR_C = OPEN_C.map((t) => t + 0.55);
  const FE_C = ARR_C.map((t) => t + 1.2), TERM_C = ARR_C.map((t) => t + 0.45);
  const FILL1 = FE_C[NC - 1], TOT = FILL1 + 0.15, CROWN_IN = FILL1 + 0.35, EQ_IN = B1 + 0.35;
  const B2 = B1 + 10.5;
  // b3
  const SHR0 = B2 + 0.15, SHR1 = B2 + 1.35, AX0 = B2 + 1.3, STAR = B2 + 4.4, SKULL = B2 + 7.4;
  const dotOrder = ALTS.map((_, a) => a).sort((x, y) => CC[x] - CC[y]);      // worst first, winner last
  const DOT_T = ALTS.map((_, a) => B2 + 8.8 + dotOrder.indexOf(a) * 0.32);
  const LINES = B2 + 10.5, FORM = B2 + 11.9, ROW0 = B2 + 12.6, STAMP = B2 + 14.3;
  const B3 = B2 + 15.2;
  // b4
  const GROW0 = B3 + 0.1, GROW1 = B3 + 1.1;
  const SLIDER = B3 + 1.2, CUR_IN = B3 + 1.9, GRAB = B3 + 2.65, D0 = B3 + 2.85, D1 = B3 + 7.05, REL = B3 + 7.25;
  const B4 = B3 + 9.75;
  const dragEase = gsap.parseEase('sine.inOut'), backOut = gsap.parseEase('back.out(1.5)'), bounceOut = gsap.parseEase('bounce.out');
  const LAt = (T) => lerp(L0, L1, dragEase(seg(T, D0, D1)));

  // rank-change events during the drag (scan the deterministic L(T))
  const EVENTS = []; let TJ = D1;
  (() => {
    let prev = rankOf(gAt(LAt(D0)));
    for (let T = D0; T <= D1 + 1e-6; T += 0.004) {
      const r = rankOf(gAt(LAt(T)));
      r.forEach((v, a) => { if (v !== prev[a]) EVENTS.push({ a, t: T, from: prev[a], to: v }); });
      if (r[WIN1] === 1 && prev[WIN1] !== 1 && TJ === D1) TJ = T;
      prev = r;
    }
  })();
  const TFLIP2 = (EVENTS.find((e) => e.a === WIN0 && e.to === 3) || { t: D1 }).t;

  Deck.scene({ step: 2,
    id: 'pour', title: 'Score the doors', speaker: 'Furkan', music: 'act3', hud: 'dark',
    holds: [5.5, 2.5, 3.5, 5.5, 6.5],
    notes: [
      'The doors get the same treatment. Under each criterion, Deniz compares the doors in pairs. For pay, defence versus academia is a five, strong. That gives every door a local score: for pay, defence thirty-seven percent, academia eight. Same for learning, stability and life.',
      "Now we combine. Each criterion's weight is poured down to the doors, in proportion to their local scores.",
      'Mathematically it is just a weighted sum: for defence, weight times score, four times, about zero point two nine. Defence first, energy twenty-seven, academia twenty-six, automotive eighteen.',
      'To double-check, we use a second method, TOPSIS. It asks: how far is each door from an ideal door, and from the worst possible door? Close to the best and far from the worst wins. Defence again, then energy, academia and automotive: the same order.',
      'And here is the surprise. If Deniz gives life a bit more weight, from sixteen to twenty-five percent, the winner changes: energy first, academia second, defence third. The lead already flips at about twenty-three percent.',
    ],
    build(root, k) {
      // all innerHTML in this file is markup authored here (no user input)
      const tl = gsap.timeline({ paused: true });
      gsap.set(root, { x: 0, y: 0 });
      const css = k.el('style', '', root);
      css.textContent = `
        .s-pour .flood { left: 0; top: 0; width: 1920px; height: 1080px; }
        .s-pour .paper { background: radial-gradient(ellipse 70% 60% at 30% 22%, rgba(255,255,255,.42), transparent 70%),
          radial-gradient(ellipse 60% 50% at 80% 95%, rgba(150,120,80,.08), transparent 70%), ${PAPER}; }
        .s-pour .tree { left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 0 0; }
        .s-pour .tree > * { position: absolute; }
        .s-pour .goal { left: 960px; top: 142px; padding: 12px 26px 13px; border-radius: 14px; background: ${INK}; color: #FFF8EE;
          font: 700 28px/1 var(--text); white-space: nowrap; box-shadow: 0 8px 0 rgba(30,27,24,.15); }
        .s-pour .art-chip.small { font-size: 26px; padding: 7px 18px 7px 9px; gap: 10px; box-shadow: 0 6px 0 rgba(30,27,24,.12); transform-origin: 50% 60%; }
        .s-pour .art-door { transform-origin: 50% 100%; }
        .s-pour .wlab { font: 700 34px/1 var(--mono); color: ${INK}; letter-spacing: -.02em; white-space: nowrap; }
        .s-pour .tlab { width: 300px; text-align: center; }
        .s-pour .tlab .nm { display: inline-flex; align-items: center; gap: 10px; font: 700 27px/1 var(--text); letter-spacing: .01em; }
        .s-pour .tlab .bd { display: inline-flex; width: 36px; height: 36px; border-radius: 50%; align-items: center; justify-content: center;
          font: 800 21px/1 var(--mono); background: ${INK}; color: #fff; border: 3px solid ${INK}; }
        .s-pour .tlab .bd.gold { background: ${GOLD}; color: ${INK}; }
        .s-pour .tlab .val { display: block; margin-top: 6px; font: 800 42px/1 var(--mono); color: ${INK}; letter-spacing: -.03em; }
        .s-pour .crown { left: 0; top: 0; width: 96px; height: 72px; transform-origin: 50% 100%; }
        .s-pour .crown svg { display: block; overflow: visible; }
        .s-pour .card { width: ${CARD_W}px; height: ${CARD_H}px; border-radius: 18px; background: rgba(255,255,255,.94); border: 4px solid ${INK};
          box-shadow: 0 8px 0 rgba(30,27,24,.12); transform-origin: 50% 0; }
        .s-pour .card > * { position: absolute; }
        .s-pour .card .bar { width: 42px; border: 3px solid ${INK}; border-bottom: none; border-radius: 7px 7px 0 0; }
        .s-pour .card .base { left: 14px; width: 264px; top: ${BAR_BASE - 2}px; height: 4px; border-radius: 2px; background: ${INK}; }
        .s-pour .card .ci { top: ${BAR_BASE + 6}px; width: 30px; height: 30px; }
        .s-pour .card .ci svg { display: block; }
        .s-pour .card .cl { width: 76px; text-align: center; font: 700 21px/1 var(--mono); color: ${INK}; letter-spacing: -.03em; white-space: nowrap; transform-origin: 50% 100%; }
        .s-pour .card .cl.hl { font-weight: 800; }
        .s-pour .q { left: ${RC}px; top: 560px; transform: translateX(-50%); font: 700 46px/1 var(--text); white-space: nowrap; color: ${INK}; }
        .s-pour .rn { top: ${RY + 14}px; width: 40px; margin-left: -20px; text-align: center; font: 700 24px/1 var(--mono); color: ${INK}; }
        .s-pour .rw { top: ${RY + 46}px; font: 600 21px/1 var(--text); color: ${MUTE}; white-space: nowrap; transform: translateX(-50%); transform-origin: 50% 0; }
        .s-pour .rw.on { color: ${INK}; font-weight: 800; }
        .s-pour .ans { left: 0; top: 0; width: 84px; height: 84px; border-radius: 50%; background: ${INK}; color: #fff; display: flex;
          align-items: center; justify-content: center; font: 800 54px/1 var(--mono); border: 5px solid ${A.CRIT[AE.criterion].c};
          box-shadow: 0 8px 0 rgba(30,27,24,.15); }
        .s-pour .eq { left: 960px; top: 136px; display: flex; align-items: center; gap: 12px; padding: 12px 24px 30px; border-radius: 18px;
          background: rgba(255,255,255,.94); border: 4px solid ${INK}; box-shadow: 0 8px 0 rgba(30,27,24,.12); white-space: nowrap;
          font: 700 32px/1 var(--mono); color: ${INK}; letter-spacing: -.03em; }
        .s-pour .eq > span { display: inline-block; position: relative; }
        .s-pour .eq .en { font: 800 30px/1 var(--text); letter-spacing: 0; color: ${A.ALT.Defence.c}; }
        .s-pour .eq .ei svg { display: block; }
        .s-pour .eq .t { padding: 8px 8px 6px; border-radius: 8px; background: #F7F2E9; border-bottom: 6px solid; }
        .s-pour .eq .t b { font-weight: 800; }
        .s-pour .eq .cap { position: absolute; left: 50%; top: 100%; margin-top: 5px; transform: translateX(-50%); font: 600 18px/1 var(--text);
          color: ${MUTE}; letter-spacing: .02em; }
        .s-pour .eq .tot { padding: 8px 12px 8px; border-radius: 10px; background: ${A.ALT.Defence.c}; color: #fff; font-weight: 800; }
        .s-pour .axt { font: 600 27px/1 var(--text); color: ${INK}; white-space: nowrap; }
        .s-pour .axt i { font: 700 27px/1 var(--mono); font-style: normal; margin-left: 8px; }
        .s-pour .tk { font: 600 21px/1 var(--mono); color: ${MUTE}; white-space: nowrap; }
        .s-pour .mark { left: 0; top: 0; }
        .s-pour .mark svg { display: block; overflow: visible; }
        .s-pour .mkl { font: 700 24px/1 var(--text); white-space: nowrap; transform: translateX(-50%); }
        .s-pour .dot { left: 0; top: 0; width: 56px; height: 56px; border-radius: 50%; border: 4px solid ${INK}; display: flex;
          align-items: center; justify-content: center; box-shadow: 0 6px 0 rgba(30,27,24,.16); }
        .s-pour .dot svg { display: block; }
        .s-pour .dl { font: 700 27px/1 var(--text); color: ${INK}; white-space: nowrap; }
        .s-pour .dd { font: 800 25px/1 var(--mono); color: ${A.ALT.Defence.c}; white-space: nowrap; background: rgba(243,238,228,.9);
          padding: 3px 6px; border-radius: 6px; }
        .s-pour .plab { left: ${RP_X}px; font: 800 22px/1 var(--mono); letter-spacing: .14em; color: ${INK}; }
        .s-pour .plab span { color: ${MUTE}; font-weight: 600; letter-spacing: .02em; text-transform: none; font-family: var(--text); margin-left: 10px; font-size: 21px; }
        .s-pour .form { left: ${RP_X}px; top: 488px; font: 700 31px/1 var(--mono); color: ${INK}; white-space: nowrap; letter-spacing: -.03em; }
        .s-pour .row { left: ${RP_X}px; width: 620px; height: 60px; }
        .s-pour .row > * { position: absolute; }
        .s-pour .row .rd { left: 0; top: 8px; width: 44px; height: 44px; border-radius: 50%; border: 3px solid ${INK}; display: flex; align-items: center; justify-content: center; }
        .s-pour .row .rnm { left: 58px; top: 16px; font: 700 28px/1 var(--text); color: ${INK}; }
        .s-pour .row .rb { left: ${BAR_X - RP_X}px; top: 14px; height: 32px; border-radius: 6px; border: 3px solid ${INK}; }
        .s-pour .row .rv { top: 14px; font: 800 32px/1 var(--mono); color: ${INK}; letter-spacing: -.03em; }
        .s-pour .stamp { left: 1440px; top: 868px; padding: 14px 26px 16px; border: 6px solid ${A.OK}; border-radius: 16px; color: ${A.OK};
          background: rgba(243,238,228,.9); font: 800 44px/1 var(--text); letter-spacing: .02em; text-transform: uppercase; white-space: nowrap; }
        .s-pour .track { left: ${SL_X0}px; top: ${SL_Y - 7}px; width: ${SL_X1 - SL_X0}px; height: 14px; border-radius: 9px; background: #fff;
          border: 4px solid ${INK}; transform-origin: 0 50%; box-sizing: content-box; margin-left: -4px; }
        .s-pour .tfill { left: ${SL_X0}px; top: ${SL_Y - 7}px; height: 14px; border-radius: 9px 0 0 9px; background: ${A.CRIT.Life.c}; }
        .s-pour .tick { width: 4px; height: 14px; margin-left: -2px; background: ${INK}; border-radius: 2px; }
        .s-pour .tnum { font: 600 19px/1 var(--mono); color: ${MUTE}; transform: translateX(-50%); white-space: nowrap; }
        .s-pour .flipm { width: 0; height: 66px; border-left: 4px dashed ${A.ALARM}; margin-left: -2px; }
        .s-pour .flipl { font: 700 24px/1 var(--mono); color: ${A.ALARM}; white-space: nowrap; transform: translateX(-50%); }
        .s-pour .ghost { width: 18px; height: 18px; margin: -9px 0 0 -9px; border-radius: 50%; border: 4px solid ${INK}; background: ${PAPER}; }
        .s-pour .knob { top: ${SL_Y}px; box-shadow: 0 8px 0 rgba(30,27,24,.16); }
        .s-pour .knob b { font: 800 30px/1 var(--mono); letter-spacing: -.03em; margin-left: 4px; }
        .s-pour .cursor { left: 0; top: 0; width: 46px; height: 60px; }
        .s-pour .kicker { left: 122px; top: 34px; }
      `;
      const show = (el, a) => { el.style.opacity = a.toFixed(3); el.style.visibility = a > 0.002 ? 'visible' : 'hidden'; };

      // ---------------------------------------------------------------- flood entrance (4 criterion liquids, then paper)
      const floodCols = [A.CRIT.Life.c, A.CRIT.Stability.c, A.CRIT.Learning.c, A.CRIT.Pay.c];
      const floods = floodCols.map((c) => { const d = k.el('div', 'flood', root); d.style.background = c; return d; });
      const paper = k.el('div', 'flood paper', root);
      floods.push(paper); // z: Life (furthest ahead) ... Pay, paper on top
      const dripY = (x, ph) => 64 * Math.pow(Math.max(0, Math.sin(x * 0.0115 + ph)), 7) + 22 * Math.sin(x * 0.0043 + ph * 2.1) + 10 * Math.sin(x * 0.021 + ph * 3.3);
      const setFlood = (T) => {
        const done = T >= FLOOD;
        const F = lerp(-300, 1150, gsap.parseEase('power2.in')(seg(T, 0, FLOOD)));
        floods.forEach((d, i) => {
          const lead = (4 - i) * 34, ph = i * 1.37;
          if (done) { d.style.clipPath = 'none'; d.style.visibility = i === 4 ? 'visible' : 'hidden'; return; }
          d.style.visibility = 'visible';
          let p = 'polygon(0px 0px, 1920px 0px';
          for (let x = 1920; x >= 0; x -= 40) p += `, ${x}px ${(F + lead + dripY(x, ph)).toFixed(1)}px`;
          d.style.clipPath = p + ')';
        });
      };

      // ================================================================ TREE LAYER (scaled into a strip in b3)
      const tree = k.el('div', 'tree', root);
      // goal card + branches
      const goalSvg = k.svg(`<svg viewBox="0 0 1920 1080">${CX.map((x) =>
        `<path class="br" d="M960 196 C960 222 ${x} 212 ${x} 240" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".35"/>`).join('')}</svg>`, tree);
      const branches = [...goalSvg.querySelectorAll('.br')];
      const goal = k.el('div', 'goal', tree, "Deniz's best first job");
      gsap.set(goal, { xPercent: -50, y: -110, autoAlpha: 0 });

      // doors (behind the canvas)
      const doors = ALTS.map((alt, a) => A.door(k, tree, { alt, x: DOORX[a] - DOOR_W / 2, y: DOOR_TOP, w: DOOR_W, h: DOOR_H, sign: false }));
      const blades = doors[ALTS.indexOf('Energy')].icon.querySelector('.blades');

      // local-score cards (b0)
      const cards = CRIT.map((cn, c) => {
        const el = k.el('div', 'card', tree);
        el.style.left = CX[c] - CARD_W / 2 + 'px'; el.style.top = CARD_Y + 'px';
        k.el('div', 'base', el);
        const bars = [], labs = [];
        ALTS.forEach((alt, i) => {
          const b = k.el('div', 'bar', el); b.style.left = barX(i) - 21 + 'px'; b.style.background = A.ALT[alt].c; bars.push(b);
          const ic = k.el('div', 'ci', el); ic.style.left = barX(i) - 15 + 'px'; ic.innerHTML = A.icon(A.ALT[alt].icon, A.ALT[alt].c, 30);
          const l = k.el('div', 'cl', el, A.pct(LOC[c][i], 0)); l.style.left = barX(i) - 38 + 'px'; labs.push(l);
        });
        return { el, bars, labs };
      });

      // liquid canvas
      const cv = k.canvas(tree); const ctx = cv.getContext('2d');

      // chips + jug weight labels
      const chips = CRIT.map((c, i) => { const el = A.chip(k, tree, { crit: c, x: CX[i], y: CHIP_Y, size: 40 }); el.classList.add('small'); return el; });
      const wlabs = CRIT.map((c, i) => { const d = k.el('div', 'wlab', tree); d.style.left = CX[i] + 84 + 'px'; d.style.top = '344px'; return d; });

      // tank labels: rank badge + name + value
      const tlabs = ALTS.map((alt, a) => {
        const d = k.el('div', 'tlab', tree);
        d.style.left = DX[a] - 150 + 'px'; d.style.top = '922px';
        d.innerHTML = `<span class="nm"><span class="bd">1</span><span>${alt}</span></span><span class="val">0.0 %</span>`;
        d.querySelector('.nm span:last-child').style.color = A.ALT[alt].c;
        return { el: d, bd: d.querySelector('.bd'), val: d.querySelector('.val') };
      });

      // crown
      const crown = k.el('div', 'crown', tree);
      crown.innerHTML = `<svg viewBox="0 0 96 72" width="96" height="72">
        <ellipse cx="48" cy="70" rx="40" ry="5" fill="rgba(30,27,24,.18)"/>
        <path d="M10 60 L5 16 L29 36 L48 5 L67 36 L91 16 L86 60 Z" fill="${GOLD}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <rect x="8" y="54" width="80" height="12" rx="4" fill="#D69A2E" stroke="${INK}" stroke-width="4.5"/>
        <circle cx="48" cy="40" r="6" fill="${A.ALARM}" stroke="${INK}" stroke-width="3"/>
        <circle cx="5" cy="15" r="4" fill="${GOLD}" stroke="${INK}" stroke-width="3"/><circle cx="91" cy="15" r="4" fill="${GOLD}" stroke="${INK}" stroke-width="3"/>
        <circle cx="48" cy="5" r="4" fill="${GOLD}" stroke="${INK}" stroke-width="3"/>
        <path class="gl" d="M22 44 L26 28" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/></svg>`;

      // ================================================================ FX LAYER (tug rope/ruler, TOPSIS plot lines)
      const fx = k.canvas(root); const fc = fx.getContext('2d');

      // b0 tug DOM: question, ruler numbers + words, answer badge
      const q = k.el('div', 'q', root, `<span style="color:${A.ALT[AE.pair[0]].c}">${AE.pair[0]}</span> vs <span style="color:${A.ALT[AE.pair[1]].c}">${AE.pair[1]}</span>?`);
      const rnums = [];
      for (let v = 9; v >= 1; v -= 2) [-1, 1].forEach((side) => { if (v === 1 && side === 1) return;
        const n = k.el('div', 'rn', root, String(v)); n.style.left = rx(v, side) + 'px'; rnums.push({ el: n, x: rx(v, side) }); });
      const rwords = [];
      [[1, 1], [EXV, -DIR], [EXV, DIR]].forEach(([v, side]) => { const wd = k.el('div', 'rw', root, SAATY[v] || ''); wd.style.left = rx(v, side) + 'px';
        rwords.push({ el: wd, x: rx(v, side), hit: v === EXV && side === -DIR }); });
      const ans = k.el('div', 'ans', root, String(EXV));

      // b3 plot DOM
      const axX = k.el('div', 'axt', root, 'distance to the best<i>d⁺</i> →');
      axX.style.left = (PX0 + PX1) / 2 + 'px'; axX.style.top = PY0 + 46 + 'px'; axX.style.transform = 'translateX(-50%)';
      const axY = k.el('div', 'axt', root, 'distance to the worst<i>d⁻</i> →');
      axY.style.left = PX0 - 112 + 'px'; axY.style.top = (PY0 + PY1) / 2 + 'px'; axY.style.transform = 'translate(-50%, -50%) rotate(-90deg)';
      const ticks = [];
      const ntk = Math.round(AX.top / AX.step);
      for (let i = 0; i < ntk; i++) {          // top value is where the star / skull sit
        const v = i * AX.step, lab = i === 0 ? '0' : v.toFixed(AX.step < 0.1 ? 2 : 1);
        const tx = k.el('div', 'tk', root, lab); tx.style.left = px(v) + 'px'; tx.style.top = PY0 + 14 + 'px'; tx.style.transform = 'translateX(-50%)'; ticks.push(tx);
        if (i > 0) { const ty = k.el('div', 'tk', root, lab); ty.style.left = PX0 - 14 + 'px'; ty.style.top = py(v) + 'px'; ty.style.transform = 'translate(-100%, -50%)'; ticks.push(ty); }
      }
      const star = k.el('div', 'mark', root);
      star.innerHTML = `<svg viewBox="-34 -34 68 68" width="68" height="68"><path d="M0 -30 L8.8 -12.1 L28.5 -9.3 L14.3 4.6 L17.6 24.3 L0 15 L-17.6 24.3 L-14.3 4.6 L-28.5 -9.3 L-8.8 -12.1 Z"
        fill="${GOLD}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/></svg>`;
      const skull = k.el('div', 'mark', root);
      skull.innerHTML = `<svg viewBox="-30 -30 60 60" width="60" height="60"><path d="M-20 2 C-20 -16 -10 -24 0 -24 C10 -24 20 -16 20 2 C20 10 15 12 13 14 L13 22 L-13 22 L-13 14 C-15 12 -20 10 -20 2 Z"
        fill="#fff" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><circle cx="-8" cy="1" r="5.5" fill="${INK}"/><circle cx="8" cy="1" r="5.5" fill="${INK}"/>
        <path d="M-5 22 v-6 M0 22 v-6 M5 22 v-6" stroke="${INK}" stroke-width="3"/></svg>`;
      const starL = k.el('div', 'mkl', root, 'ideal door'); starL.style.left = PX0 + 'px'; starL.style.top = PY1 - 72 + 'px'; starL.style.color = '#9A6A10';
      const skullL = k.el('div', 'mkl', root, 'worst door'); skullL.style.left = PX1 + 'px'; skullL.style.top = PY0 - 76 + 'px'; skullL.style.color = A.ALARM;
      const DPOS = ALTS.map((_, a) => [px(DP[a]), py(DM[a])]);
      const dots = ALTS.map((alt) => { const d = k.el('div', 'dot', root); d.style.background = A.ALT[alt].c; d.innerHTML = A.icon(A.ALT[alt].icon, '#fff', 34); return d; });
      const dlabs = ALTS.map((alt, a) => {
        const d = k.el('div', 'dl', root, alt);
        const [x, y] = DPOS[a];
        const left = DPOS.some(([x2, y2], b) => b !== a && x2 > x && x2 - x < 190 && Math.abs(y2 - y) < 50);
        d.style.top = y - 14 + 'px';
        if (left) { d.style.left = x - 40 + 'px'; d.style.transform = 'translateX(-100%)'; } else d.style.left = x + 40 + 'px';
        return d;
      });
      const [DXp, DYp] = DPOS[DSA];
      const ddP = k.el('div', 'dd', root, `d⁺ = ${f2(DP[DSA])}`); ddP.style.left = (PX0 + DXp) / 2 + 34 + 'px'; ddP.style.top = DYp - 44 + 'px'; ddP.style.transform = 'translateX(-50%)';
      const ddM = k.el('div', 'dd', root, `d⁻ = ${f2(DM[DSA])}`); ddM.style.left = DXp + 14 + 'px'; ddM.style.top = (PY0 + DYp) / 2 + 60 + 'px';
      // right panel
      const lblAHP = k.el('div', 'plab', root, 'AHP<span>weighted sum</span>'); lblAHP.style.top = STRIP_Y - 44 + 'px';
      const lblTOP = k.el('div', 'plab', root, 'TOPSIS<span>Hwang &amp; Yoon</span>'); lblTOP.style.top = '446px';
      const form = k.el('div', 'form', root, 'closeness = d⁻ / (d⁺ + d⁻)');
      const rows = N.topsis_ranking.map((alt, r) => {
        const a = ALTS.indexOf(alt), el = k.el('div', 'row', root);
        el.style.top = ROW_Y + r * ROW_H + 'px';
        el.innerHTML = `<div class="rd" style="background:${A.ALT[alt].c}">${A.icon(A.ALT[alt].icon, '#fff', 26)}</div><div class="rnm">${alt}</div>
          <div class="rb" style="background:${A.ALT[alt].c}"></div><div class="rv">${f2(CC[a])}</div>`;
        return { el, a, bar: el.querySelector('.rb'), val: el.querySelector('.rv') };
      });
      const stamp = k.el('div', 'stamp', root, 'Same winner.');
      gsap.set(stamp, { autoAlpha: 0, rotation: -7, scale: 2.4, transformOrigin: '50% 50%' });

      // b2 weighted-sum card
      const eq = k.el('div', 'eq', root);
      const ops = [];
      let eqHtml = `<span class="ei">${A.icon(A.ALT.Defence.icon, A.ALT.Defence.c, 44)}</span><span class="en">Defence</span><span class="op">=</span>`;
      CRIT.forEach((cn, c) => {
        if (c) eqHtml += `<span class="op pl">+</span>`;
        eqHtml += `<span class="t" style="border-bottom-color:${A.CRIT[cn].c}"><b>${f2(DS.w[c])}</b>·${f2(DS.s[c])}${c ? '' : '<span class="cap">weight · score</span>'}</span>`;
      });
      eqHtml += `<span class="op ap">≈</span><span class="tot">${f2(DS.total)}</span>`;
      eq.innerHTML = eqHtml;
      const eqTerms = [...eq.querySelectorAll('.t')], eqPlus = [...eq.querySelectorAll('.pl')];
      const eqAp = eq.querySelector('.ap'), eqTot = eq.querySelector('.tot');
      ops.push(...eqPlus);

      // ---------------------------------------------------------------- slider (b4)
      const track = k.el('div', 'track', root);
      const tfill = k.el('div', 'tfill', root);
      const sliderBits = [];
      for (let v = 0.10; v <= 0.3001; v += 0.05) {
        const t = k.el('div', 'tick', root); t.style.left = xOfL(v) + 'px'; t.style.top = SL_Y + 14 + 'px'; sliderBits.push(t);
      }
      [[SL_MIN, SL_X0 - 62], [SL_MAX, SL_X1 + 62]].forEach(([v, x]) => { const n = k.el('div', 'tnum', root, A.pct(v, 0)); n.style.left = x + 'px'; n.style.top = SL_Y - 10 + 'px'; sliderBits.push(n); });
      const flipm = k.el('div', 'flipm', root); flipm.style.left = xOfL(LFLIP) + 'px'; flipm.style.top = SL_Y - 33 + 'px';
      const flipl = k.el('div', 'flipl', root, 'lead flips ≈ ' + A.pct(LFLIP, 0)); flipl.style.left = xOfL(LFLIP) + 'px'; flipl.style.top = SL_Y - 64 + 'px';
      const ghost = k.el('div', 'ghost', root); ghost.style.left = xOfL(L0) + 'px'; ghost.style.top = SL_Y + 'px';
      const knob = A.chip(k, root, { crit: 'Life', x: 0, y: SL_Y, size: 44, label: `Life <b>${A.pct(L0, 0)}</b>` });
      knob.classList.add('knob'); const knobV = knob.querySelector('b');
      gsap.set(knob, { xPercent: -50, yPercent: -50, scale: 0 });
      const cursor = k.el('div', 'cursor', root);
      cursor.innerHTML = `<svg viewBox="0 0 46 60" width="46" height="60" style="overflow:visible">
        <path d="M4 3 L4 47 L15 37 L23 56 L32 52 L24 34 L40 34 Z" fill="#fff" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/></svg>`;

      // kickers + headlines
      const kicks = ['Local scores', 'Synthesis', 'Second method · TOPSIS', 'Sensitivity'].map((t) => k.el('div', 'kicker', root, t));
      const KICK = [[1.0, B0 + 0.05], [B0 + 0.3, B2 + 0.05], [B2 + 0.35, B3 + 0.05], [B3 + 0.4, 1e9]];
      const H0 = Kit.headline(k, root, 'The doors get the *same treatment.*', { x: 120, y: 60, size: 58, width: 940 });
      const H1 = Kit.headline(k, root, 'Pour the weights *down the tree.*', { x: 120, y: 60, size: 58, width: 940 });
      const H2 = Kit.headline(k, root, 'Defence wins, *narrowly.*', { x: 120, y: 60, size: 58, width: 940 });
      const H3 = Kit.headline(k, root, 'TOPSIS: *closest to best,* farthest from worst.', { x: 120, y: 60, size: 50, width: 950 });
      const H4 = Kit.headline(k, root, 'Value life a bit more: *Energy wins.*', { x: 120, y: 60, size: 58, width: 950 });
      gsap.set([...H0.words, ...H1.words, ...H2.words, ...H3.words, ...H4.words], { yPercent: 115 });

      // ---------------------------------------------------------------- deterministic state functions
      const jugA = (T) => 1 - sm(B2 + 0.05, B2 + 0.6, T) * (1 - sm(B3 + 0.5, B3 + 1.1, T));
      const stripF = (T) => io2(seg(T, SHR0, SHR1)) * (1 - io2(seg(T, GROW0, GROW1)));
      const plotOut = (T) => 1 - sm(B3 + 0.05, B3 + 0.55, T);
      const jugScale = (c, T) => backOut(seg(T, JUGIN + c * 0.12, JUGIN + c * 0.12 + 0.55));
      const jugFill = (c, T) => o3(seg(T, JUGFILL + c * 0.15, JUGFILL + c * 0.15 + 1.25));
      const tankRise = (a, T) => (1 - backOut(seg(T, TANKIN + a * 0.12, TANKIN + a * 0.12 + 0.7))) * 520;
      const flowP = (c, T) => sm(ARR_C[c], FE_C[c], T);                 // share of the jug's weight delivered (one jug after another)
      const front = (c, T) => o2(seg(T, OPEN_C[c], ARR_C[c] - 0.08));   // jet front along its arc
      const drop = (c, T) => seg(T, ARR_C[c] - 0.08, ARR_C[c]);         // vertical part inside the tank
      const jetAlpha = (c, T) => jugA(T) * (0.92 - 0.5 * sm(FE_C[c] + 0.05, FE_C[c] + 0.7, T) + 0.5 * sm(D0 - 0.5, D0, T) - 0.5 * sm(REL + 0.4, REL + 1.6, T));
      const slosh = (T) => {
        const e = sm(D0, D0 + 0.6, T) * (T < D1 ? 1 : Math.exp(-2.1 * (T - D1)));
        return e * Math.sin(7.5 * (T - D0));
      };
      const fillSlosh = (T) => (T < OPEN_C[0] ? 0 : sm(OPEN_C[0], OPEN_C[0] + 0.5, T) * (T < FILL1 ? 1 : Math.exp(-2.4 * (T - FILL1))));
      const jugSloshIn = (c, T) => { const u = T - (JUGFILL + c * 0.15); return u < 0 ? 0 : Math.exp(-2.2 * u) * Math.sin(9 * u); };
      // b0 tug
      const dropY = (a, T) => -(FLOOR + 80) * (1 - bounceOut(seg(T, DROP[a], DROP[a] + 0.8)));
      const pullEnv = (T) => Math.sin(Math.PI * seg(T, PULL0 - 0.05, PULL1 + 0.3));
      const antic = (T) => Math.sin(Math.PI * seg(T, PULL0 - 0.7, PULL0));
      const wob = (T) => (T > PULL1 ? Math.exp(-3.2 * (T - PULL1)) * Math.sin(10 * (T - PULL1)) : 0);
      const doorPose = (a, T) => {
        let dx = 0, rot = 0, sy = 1;
        const dy = dropY(a, T);
        const land = seg(T, DROP[a] + 0.8, DROP[a] + 1.05); if (land > 0 && land < 1) sy = 1 - 0.07 * Math.sin(Math.PI * land);
        if (a === EXA) rot = -DIR * (9 * pullEnv(T) + 3 * wob(T)) + DIR * 3 * antic(T);
        if (a === EXB) { rot = -DIR * (11 * pullEnv(T) + 4 * wob(T)) + DIR * 4 * antic(T); dx = -DIR * 22 * pullEnv(T); }
        return { dx, dy, rot, sy };
      };
      const anchor = (a, T) => {
        const p = doorPose(a, T), th = p.rot * Math.PI / 180, ox = (a === EXA ? DIR : -DIR) * (DOOR_W / 2 - 4), oy = -87;
        return [DOORX[a] + p.dx + ox * Math.cos(th) - oy * Math.sin(th), FLOOR + p.dy + ox * Math.sin(th) + oy * Math.cos(th)];
      };
      const knotX = (T) => {
        const p = backOut(seg(T, PULL0, PULL1));
        const strug = 7 * Math.sin(37 * (T - PULL0)) * Math.sin(Math.PI * seg(T, PULL0, PULL1));
        return lerp(RC, KXV, p) + DIR * 28 * antic(T) + strug;
      };
      const tugA = (T) => 1 - sm(TUG_OUT, TUG_OUT + 0.7, T);

      // jet geometry (cubic from rose hole to tank mouth, then vertical to the surface)
      const jetPts = (c, a, dy) => {
        const x0 = CX[c] + (a - 1.5) * 9, y0 = ROSE + 14;
        const x3 = TX[a] + (c - 1.5) * 25, y3 = TANK_TOP + 6 + dy;
        const P = [[x0, y0], [x0 + 0.55 * (x3 - x0), y0 + 10], [x3, y3 - 86], [x3, y3]];
        const pts = [];
        for (let i = 0; i <= 28; i++) {
          const t = i / 28, u = 1 - t;
          pts.push([u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0],
            u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1]]);
        }
        return pts;
      };
      const jugPath = (cx) => {
        const p = new Path2D();
        p.moveTo(cx - 72, JUG_TOP); p.lineTo(cx - 72, 396); p.quadraticCurveTo(cx - 72, 420, cx - 48, 428);
        p.lineTo(cx - 15, 440); p.lineTo(cx + 15, 440); p.lineTo(cx + 48, 428); p.quadraticCurveTo(cx + 72, 420, cx + 72, 396);
        p.lineTo(cx + 72, JUG_TOP);
        return p;
      };
      const rr = (x, y, w, h, r) => { const p = new Path2D(); p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w, y + h - r);
        p.quadraticCurveTo(x + w, y + h, x + w - r, y + h); p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r); p.closePath(); return p; };
      const resetCtx = (c) => { c.lineCap = 'butt'; c.lineJoin = 'miter'; c.setLineDash([]); c.lineDashOffset = 0; c.globalAlpha = 1; };
      const arrow = (c, x0, y0, x1, y1, lw, col, head) => {
        c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        if (head) { const an = Math.atan2(y1 - y0, x1 - x0); c.beginPath(); c.moveTo(x1 + Math.cos(an) * 6, y1 + Math.sin(an) * 6);
          c.lineTo(x1 - Math.cos(an - 0.5) * 18, y1 - Math.sin(an - 0.5) * 18); c.lineTo(x1 - Math.cos(an + 0.5) * 18, y1 - Math.sin(an + 0.5) * 18); c.closePath(); c.fill(); }
      };

      // ---------------------------------------------------------------- b0 + b3 overlay canvas
      const drawFx = (T, at) => {
        fc.clearRect(0, 0, k.W, k.H); resetCtx(fc);
        // ---- tug (b0)
        const ta = tugA(T);
        if (ta > 0.002 && T > RULER - 0.1) {
          fc.globalAlpha = ta;
          // ruler (grows from the centre)
          const rp = o3(seg(T, RULER, RULER + 0.7)), half = 8 * SP * rp;
          if (rp > 0) {
            fc.strokeStyle = INK; fc.lineCap = 'round'; fc.lineWidth = 5;
            fc.beginPath(); fc.moveTo(RC - half, RY); fc.lineTo(RC + half, RY); fc.stroke();
            for (let v = 1; v <= 9; v++) [-1, 1].forEach((s) => {
              const x = rx(v, s); if (Math.abs(x - RC) > half + 0.5) return;
              fc.lineWidth = v % 2 ? 4 : 3; fc.beginPath(); fc.moveTo(x, RY - (v % 2 ? 12 : 7)); fc.lineTo(x, RY + (v % 2 ? 6 : 3)); fc.stroke();
            });
          }
          // rope from door to door, knot pennant on it
          const rpp = o2(seg(T, ROPE, ROPE + 0.6));
          if (rpp > 0) {
            const P0 = anchor(EXA, T), P1 = anchor(EXB, T);
            const ten = sm(PULL0 - 0.7, PULL0 - 0.35, T) * (1 - 0.6 * sm(PULL1 + 0.2, PULL1 + 0.8, T));
            const sag = 30 - 26 * ten;
            const C = [(P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2 + sag];
            const qp = (t) => [(1 - t) * (1 - t) * P0[0] + 2 * t * (1 - t) * C[0] + t * t * P1[0], (1 - t) * (1 - t) * P0[1] + 2 * t * (1 - t) * C[1] + t * t * P1[1]];
            const path = new Path2D(); const n = Math.max(1, Math.round(rpp * 40));
            path.moveTo(P0[0], P0[1]); for (let i = 1; i <= n; i++) { const p = qp(i / 40); path.lineTo(p[0], p[1]); }
            fc.lineCap = 'round'; fc.lineJoin = 'round';
            fc.strokeStyle = INK; fc.lineWidth = 11; fc.stroke(path);
            fc.strokeStyle = '#D9B47A'; fc.lineWidth = 6; fc.stroke(path);
            fc.setLineDash([5, 9]); fc.strokeStyle = 'rgba(30,27,24,.55)'; fc.lineWidth = 6; fc.lineDashOffset = -(knotX(T) - RC) * 0.5; fc.stroke(path); fc.setLineDash([]);
            const ka = seg(T, ROPE + 0.4, ROPE + 0.6);
            if (ka > 0) {
              const kx = knotX(T), tt = (kx - P0[0]) / (P1[0] - P0[0]), ky = qp(Math.min(1, Math.max(0, tt)))[1];
              fc.globalAlpha = ta * ka;
              // pointer to the ruler after the answer
              const pa = sm(ANS - 0.1, ANS + 0.3, T);
              if (pa > 0) { fc.setLineDash([6, 7]); fc.strokeStyle = rgba(INK, 0.7 * pa); fc.lineWidth = 3; fc.beginPath(); fc.moveTo(kx, ky + 34); fc.lineTo(kx, RY - 16); fc.stroke(); fc.setLineDash([]); }
              const swing = 0.25 * Math.sin(9 * (T - PULL0)) * Math.exp(-2 * Math.max(0, T - PULL1)) * seg(T, PULL0, PULL0 + 0.2) + 0.05 * Math.sin(2.1 * at);
              fc.save(); fc.translate(kx, ky); fc.rotate(swing);
              fc.beginPath(); fc.moveTo(-12, 0); fc.lineTo(12, 0); fc.lineTo(0, 34); fc.closePath();
              fc.fillStyle = A.ALARM; fc.fill(); fc.strokeStyle = INK; fc.lineWidth = 4; fc.lineJoin = 'round'; fc.stroke();
              fc.beginPath(); fc.arc(0, 0, 11, 0, 6.283); fc.fillStyle = GOLD; fc.fill(); fc.stroke();
              fc.restore();
            }
          }
          fc.globalAlpha = 1;
        }
        // ---- TOPSIS plot (b3)
        const po = plotOut(T);
        if (T > AX0 - 0.05 && po > 0.002) {
          fc.globalAlpha = po;
          const ax = o3(seg(T, AX0, AX0 + 0.9)), ay = o3(seg(T, AX0 + 0.15, AX0 + 1.05));
          // grid
          const ga = seg(T, AX0 + 0.5, AX0 + 1.1) * po;
          fc.strokeStyle = rgba(INK, 0.09 * ga / Math.max(po, 1e-3)); fc.lineWidth = 2;
          for (let i = 1; i <= ntk; i++) { const v = i * AX.step;
            fc.beginPath(); fc.moveTo(PX0, py(v)); fc.lineTo(PX1, py(v)); fc.stroke();
            fc.beginPath(); fc.moveTo(px(v), PY0); fc.lineTo(px(v), PY1); fc.stroke(); }
          // tick marks
          fc.strokeStyle = rgba(INK, ga / Math.max(po, 1e-3)); fc.lineWidth = 3;
          for (let i = 1; i <= ntk; i++) { const v = i * AX.step;
            fc.beginPath(); fc.moveTo(px(v), PY0); fc.lineTo(px(v), PY0 + 9); fc.stroke();
            fc.beginPath(); fc.moveTo(PX0 - 9, py(v)); fc.lineTo(PX0, py(v)); fc.stroke(); }
          // closeness rays from the origin (iso-closeness lines: d- / (d+ + d-) is constant along a ray)
          const ra = sm(FORM + 0.3, FORM + 1.0, T);
          if (ra > 0) {
            ALTS.forEach((alt, a) => {
              const [x, y] = DPOS[a], dx = x - PX0, dy = PY0 - y;
              const s = Math.min((PX1 - PX0) / dx, (PY0 - PY1) / dy) * ra;
              fc.strokeStyle = rgba(A.ALT[alt].c, 0.32); fc.lineWidth = 3; fc.setLineDash([2, 8]); fc.lineCap = 'round';
              fc.beginPath(); fc.moveTo(PX0, PY0); fc.lineTo(PX0 + dx * s, PY0 - dy * s); fc.stroke(); fc.setLineDash([]);
            });
          }
          // axes with arrow heads
          if (ax > 0) arrow(fc, PX0, PY0, lerp(PX0, PX1 + 40, ax), PY0, 5, INK, ax > 0.6);
          if (ay > 0) arrow(fc, PX0, PY0, PX0, lerp(PY0, PY1 - 40, ay), 5, INK, ay > 0.6);
          // Defence: dashed gaps to the 'best' line (x = 0) and to the 'worst' line (y = 0)
          const lp = o2(seg(T, LINES, LINES + 0.6)), lm = o2(seg(T, LINES + 0.35, LINES + 0.95));
          const col = A.ALT.Defence.c;
          fc.setLineDash([12, 9]); fc.lineCap = 'butt';
          if (lp > 0) { fc.strokeStyle = col; fc.lineWidth = 4; fc.beginPath(); fc.moveTo(DXp - 30, DYp); fc.lineTo(lerp(DXp - 30, PX0 + 4, lp), DYp); fc.stroke(); }
          if (lm > 0) { fc.strokeStyle = col; fc.lineWidth = 4; fc.beginPath(); fc.moveTo(DXp, DYp + 30); fc.lineTo(DXp, lerp(DYp + 30, PY0 - 4, lm)); fc.stroke(); }
          fc.setLineDash([]);
          fc.globalAlpha = 1;
        }
      };

      let lastAt = 0;
      const render = (T) => {
        const at = lastAt;
        setFlood(T);
        const L = LAt(T), w = wAt(L), g = gAt(L);
        const ranks = rankOf(g);
        const jA = jugA(T);
        // tree layer camera: full size, or shrunk into the top-right strip during b3
        const sf = stripF(T);
        goalSvg.parentElement.style.visibility = T > B0 + 0.65 && T < B2 ? 'visible' : 'hidden';
        tree.style.transform = `translate(${(STX * sf).toFixed(2)}px, ${(STY * sf).toFixed(2)}px) scale(${lerp(1, STRIP_S, sf).toFixed(4)})`;

        ctx.clearRect(0, 0, k.W, k.H);
        // reset sticky canvas state so a frame never depends on what was drawn before (seek safety)
        resetCtx(ctx);
        const sl = slosh(T), fs = fillSlosh(T);

        // ---------- tanks: back glass + stratified liquid
        const dys = ALTS.map((_, a) => tankRise(a, T));
        const surf = [];                      // surface function per tank
        ALTS.forEach((alt, a) => {
          const tx = TX[a], dy = dys[a], col = A.ALT[alt].c;
          if (dy > 470) { surf.push(null); return; }
          ctx.save(); ctx.translate(0, dy);
          const body = rr(tx - 75, TANK_TOP, 150, TANK_BOT - TANK_TOP, 18);
          ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(body);
          ctx.fillStyle = rgba(col, 0.07); ctx.fill(body);
          const hs = CRIT.map((_, c) => flowP(c, T) * w[c] * LOC[c][a] * T_S);
          const Ht = hs.reduce((s, v) => s + v, 0);
          const amp = 1.3 + 2.2 * fs + 5 * Math.abs(sl);
          const tilt = sl * (0.05 + 0.0042 * Math.abs(N.global[a] - N.flip_demo.global[a]) * T_S) * (a % 2 ? -1 : 1);
          const wave = (x, fr) => fr * (amp * (0.6 * Math.sin(0.075 * x + 2.6 * at + a) + 0.4 * Math.sin(0.16 * x - 3.3 * at + 2 * a)) + tilt * (x - tx));
          surf.push((x) => T_IN + dy - Ht + wave(x, 1));
          ctx.save(); ctx.clip(rr(tx - 70, TANK_TOP + 4, 140, T_IN - TANK_TOP - 4, 13));
          let cum = 0;
          CRIT.forEach((cn, c) => {
            if (hs[c] < 0.25) return;
            const lo = cum, hi = cum + hs[c]; cum = hi;
            const fl = Ht > 0 ? lo / Ht : 0, fh = Ht > 0 ? hi / Ht : 0;
            ctx.beginPath();
            for (let x = tx - 72; x <= tx + 72.1; x += 6) ctx.lineTo(x, T_IN - hi + wave(x, fh));
            for (let x = tx + 72; x >= tx - 72.1; x -= 6) ctx.lineTo(x, T_IN - lo + wave(x, fl) + (c === 0 ? 4 : 0.6));
            ctx.closePath();
            ctx.fillStyle = A.CRIT[cn].c; ctx.fill();
          });
          cum = 0;
          CRIT.forEach((cn, c) => {
            if (hs[c] < 0.25) return; cum += hs[c];
            const top = c === NC - 1 || hs.slice(c + 1).every((v) => v < 0.25);
            ctx.beginPath();
            for (let x = tx - 72; x <= tx + 72.1; x += 6) ctx.lineTo(x, T_IN - cum + wave(x, Ht > 0 ? cum / Ht : 0));
            ctx.strokeStyle = top ? 'rgba(255,255,255,.75)' : 'rgba(30,27,24,.22)'; ctx.lineWidth = top ? 3 : 1.5; ctx.stroke();
          });
          ctx.restore();
          const ga = sm(D0, D0 + 0.5, T);
          if (ga > 0) {
            const y = T_IN - N.global[a] * T_S;
            ctx.setLineDash([8, 7]); ctx.strokeStyle = rgba(INK, 0.55 * ga); ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(tx - 70, y); ctx.lineTo(tx + 70, y); ctx.stroke(); ctx.setLineDash([]);
          }
          ctx.restore();
        });

        // ---------- jets
        CRIT.forEach((cn, c) => {
          const f = front(c, T); if (f <= 0) return;
          const ja = jetAlpha(c, T); if (ja <= 0.003) return;
          const col = A.CRIT[cn].c;
          ALTS.forEach((_, a) => {
            const s = surf[a]; if (!s) return;
            const pts = jetPts(c, a, dys[a]);
            const n = Math.max(1, Math.round(f * 28));
            const lw = 2 + 112 * w[c] * LOC[c][a];
            const path = new Path2D();
            path.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i <= n; i++) path.lineTo(pts[i][0], pts[i][1]);
            const d = drop(c, T);
            const xe = pts[28][0], ye = pts[28][1], ys = Math.max(ye, s(xe));
            if (d > 0) path.lineTo(xe, lerp(ye, ys, d));
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.strokeStyle = rgba(INK, 0.18 * ja); ctx.lineWidth = lw + 3; ctx.stroke(path);
            ctx.globalAlpha = ja; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(path);
            ctx.setLineDash([9, 24]); ctx.lineDashOffset = -at * 240 - a * 7 - c * 13;
            ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = Math.max(1, lw * 0.32); ctx.stroke(path);
            ctx.setLineDash([]); ctx.globalAlpha = 1;
            if (d >= 1 && ja > 0.2) {
              const R = k.rng(31 + c * 7 + a * 53);
              for (let qq = 0; qq < 4; qq++) {
                const ph = (at * (1.6 + R() * 0.8) + R()) % 1, dir = R() < 0.5 ? -1 : 1, v = 0.35 + R() * 0.65;
                const x = xe + dir * (6 + 26 * v) * ph, y = ys - (60 * v * ph - 70 * ph * ph);
                ctx.fillStyle = rgba(col, (1 - ph) * ja); ctx.beginPath(); ctx.arc(x, Math.min(y, ys), 2 + lw * 0.12, 0, 6.283); ctx.fill();
              }
              ctx.strokeStyle = `rgba(255,255,255,${0.6 * ja})`; ctx.lineWidth = 2;
              const rp = (at * 2.2 + c * 0.3 + a * 0.17) % 1;
              ctx.beginPath(); ctx.ellipse(xe, ys + 2, 4 + lw * 0.6 + 16 * rp, 2 + 3 * rp, 0, 0, 6.283); ctx.globalAlpha = 1 - rp; ctx.stroke(); ctx.globalAlpha = 1;
            }
          });
        });

        // ---------- tanks: front glass, rim, base, gauge (+ gold glow on Defence while its sum is written)
        const glow = sm(EQ_IN, EQ_IN + 0.4, T) * (1 - sm(TOT + 0.8, TOT + 1.5, T));
        ALTS.forEach((alt, a) => {
          const tx = TX[a], dy = dys[a], col = A.ALT[alt].c;
          if (dy > 470) return;
          ctx.save(); ctx.translate(0, dy);
          if (a === DSA && glow > 0) {
            ctx.strokeStyle = rgba(GOLD, 0.85 * glow); ctx.lineWidth = 10 + 3 * Math.sin(4 * at);
            ctx.stroke(rr(tx - 86, TANK_TOP - 14, 172, TANK_BOT - TANK_TOP + 30, 24));
          }
          const body = rr(tx - 75, TANK_TOP, 150, TANK_BOT - TANK_TOP, 18);
          ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(tx - 60, TANK_TOP + 14, 12, T_IN - TANK_TOP - 30);
          ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(tx - 42, TANK_TOP + 14, 5, T_IN - TANK_TOP - 30);
          ctx.strokeStyle = rgba(INK, 0.55); ctx.lineWidth = 2.5;
          for (let v = 0.05; v < T_FULL - 0.001; v += 0.05) { const y = T_IN - v * T_S; ctx.beginPath(); ctx.moveTo(tx + 70, y); ctx.lineTo(tx + (Math.round(v * 100) % 10 ? 60 : 54), y); ctx.stroke(); }
          ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(body);
          const rim = rr(tx - 84, TANK_TOP - 8, 168, 14, 5); ctx.fillStyle = col; ctx.fill(rim); ctx.lineWidth = 4; ctx.stroke(rim);
          const base = rr(tx - 86, TANK_BOT - 2, 172, 16, 5); ctx.fillStyle = col; ctx.fill(base); ctx.stroke(base);
          ctx.restore();
        });

        // ---------- lead line (dashed, at the leader's level, across all tanks)
        const la = sm(FILL1 + 0.15, FILL1 + 0.8, T);
        if (la > 0) {
          const gmax = Math.max(...g), y = T_IN - gmax * T_S;
          const x0 = TX[0] - 92, x1 = lerp(x0, TX[NA - 1] + 92, o3(seg(T, FILL1 + 0.15, FILL1 + 1.0)));
          ctx.setLineDash([14, 10]); ctx.strokeStyle = rgba(INK, 0.7 * la); ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]);
        }

        // ---------- jugs (fade out while the tree is a strip)
        ctx.globalAlpha = jA;
        if (jA > 0.003) CRIT.forEach((cn, c) => {
          const s = jugScale(c, T); if (s <= 0.002) return;
          const cx = CX[c], col = A.CRIT[cn].c;
          ctx.save(); ctx.translate(cx, 390); ctx.scale(s, s); ctx.translate(-cx, -390);
          const jp = jugPath(cx);
          ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(jp);
          const qf = jugFill(c, T), lvl = JUG_BOT - w[c] * qf / JUG_FULL * JUG_H;
          if (qf > 0) {
            ctx.save(); ctx.clip(jp);
            const jt = 0.16 * jugSloshIn(c, T) + sl * 0.09 * (c % 2 ? 1 : -1);
            const jamp = 1.2 + 2.5 * Math.abs(sl) + 3 * Math.abs(jugSloshIn(c, T));
            ctx.beginPath();
            for (let x = cx - 76; x <= cx + 76.1; x += 6) ctx.lineTo(x, lvl + jamp * Math.sin(0.09 * x + 2.4 * at + c) + jt * (x - cx));
            ctx.lineTo(cx + 76, 470); ctx.lineTo(cx - 76, 470); ctx.closePath();
            const gr = ctx.createLinearGradient(0, lvl, 0, 450); gr.addColorStop(0, mix(col, '#FFFFFF', 0.25)); gr.addColorStop(1, col);
            ctx.fillStyle = gr; ctx.fill();
            ctx.beginPath();
            for (let x = cx - 76; x <= cx + 76.1; x += 6) ctx.lineTo(x, lvl + jamp * Math.sin(0.09 * x + 2.4 * at + c) + jt * (x - cx));
            ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.stroke();
            ctx.restore();
          }
          ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(cx - 58, JUG_TOP + 12, 10, 76);
          ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(jp);
          const lip = rr(cx - 82, JUG_TOP - 6, 164, 12, 5); ctx.fillStyle = col; ctx.fill(lip); ctx.lineWidth = 4; ctx.stroke(lip);
          ctx.beginPath(); ctx.moveTo(cx - 22, ROSE); ctx.lineTo(cx + 22, ROSE); ctx.arc(cx, ROSE, 22, 0, Math.PI); ctx.closePath();
          ctx.fillStyle = INK; ctx.fill();
          const ho = seg(T, OPEN_C[c] - 0.1, OPEN_C[c]);
          ctx.fillStyle = mix(col, '#FFFFFF', 0.2);
          for (let h = 0; h < 4; h++) { ctx.beginPath(); ctx.arc(cx + (h - 1.5) * 9, ROSE + 12, 1.2 + 2.3 * ho, 0, 6.283); ctx.fill(); }
          ctx.restore();
        });
        ctx.globalAlpha = 1;

        // ---------- overlay canvas (tug, plot)
        drawFx(T, at);

        // ---------- DOM: doors
        doors.forEach((d, a) => {
          const p = doorPose(a, T);
          d.el.style.visibility = T > DROP[a] ? 'visible' : 'hidden';
          d.el.style.transform = `translate(${p.dx.toFixed(1)}px, ${p.dy.toFixed(1)}px) rotate(${p.rot.toFixed(2)}deg) scaleY(${p.sy.toFixed(3)})`;
          const open = a === WIN0 ? sm(CROWN_IN + 0.5, CROWN_IN + 1.0, T) * (1 - sm(TJ - 0.1, TJ + 0.25, T))
            : a === WIN1 ? sm(TJ + 0.85, TJ + 1.4, T) : 0;
          d.leaf.style.transform = `rotateY(${(-34 * open).toFixed(2)}deg)`;
        });
        // chips: the example chip starts above the tug, then flies to its column
        CRIT.forEach((_, c) => {
          let sc = backOut(seg(T, CHIP_IN[c], CHIP_IN[c] + 0.55)), dx = 0, dy = 0;
          if (c === EXC) { const u = io2(seg(T, CHIPFLY, CHIPFLY + 0.8)); dx = (RC - CX[c]) * (1 - u); dy = (CHIP_TUG_Y - CHIP_Y) * (1 - u); sc *= lerp(1.6, 1, u); }
          chips[c].style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) translateX(-50%) scale(${sc.toFixed(3)})`;
          show(chips[c], sc > 0.002 ? jA : 0);
        });
        // local-score cards
        cards.forEach((cd, c) => {
          const pop = backOut(seg(T, CARD_IN[c], CARD_IN[c] + 0.5)), out = sm(CARD_OUT, CARD_OUT + 0.45, T);
          cd.el.style.transform = `scale(${(Math.max(0, pop) * (1 - 0.45 * out)).toFixed(3)})`;
          show(cd.el, seg(T, CARD_IN[c], CARD_IN[c] + 0.12) * (1 - out));
          ALTS.forEach((_, i) => {
            const gr = o3(seg(T, BAR_IN(c, i), BAR_IN(c, i) + BAR_D(c))), h = LOC[c][i] * BAR_S * gr;
            cd.bars[i].style.top = BAR_BASE - h + 'px'; cd.bars[i].style.height = h.toFixed(1) + 'px';
            cd.bars[i].style.visibility = h > 3 ? 'visible' : 'hidden';
            const l = cd.labs[i]; l.style.top = (BAR_BASE - h - 27).toFixed(1) + 'px'; l.style.opacity = gr.toFixed(3);
            const ht = c === EXC && HL[i] !== undefined ? HL[i] : null;
            const pu = ht === null ? 0 : Math.sin(Math.PI * seg(T, ht, ht + 0.55));
            l.style.transform = `scale(${(1 + 0.5 * pu).toFixed(3)})`;
            l.classList.toggle('hl', ht !== null && T >= ht);
            l.style.color = ht !== null && T >= ht ? A.ALT[ALTS[i]].c : '';
          });
        });
        CRIT.forEach((_, c) => {
          const qf = jugFill(c, T);
          wlabs[c].textContent = A.pct(w[c] * qf, 0);
          wlabs[c].style.opacity = (seg(T, JUGFILL + c * 0.15, JUGFILL + c * 0.15 + 0.25) * jA).toFixed(3);
          wlabs[c].style.transform = `scale(${(1 + 0.12 * Math.abs(Math.sin(Math.PI * seg(T, D0, D1))) * (c === LIFE ? 1.6 : 0.6)).toFixed(3)})`;
        });
        ALTS.forEach((_, a) => {
          const lab = tlabs[a];
          const gv = CRIT.reduce((s, c, ci) => s + flowP(ci, T) * w[ci] * LOC[ci][a], 0);
          lab.val.textContent = A.pct(gv, 1);
          lab.val.style.opacity = seg(T, ARR_C[0] - 0.1, ARR_C[0] + 0.3);
          lab.el.style.opacity = seg(T, DROP[a] + 0.45, DROP[a] + 0.85);
          const tp = sm(TANKIN + a * 0.12, TANKIN + a * 0.12 + 0.7, T);
          lab.el.style.transform = `translateX(${(-84 * (1 - tp)).toFixed(1)}px)`;
          const pop = backOut(seg(T, FILL1 + 0.1 + a * 0.08, FILL1 + 0.5 + a * 0.08));
          let sx = 1;
          for (const e of EVENTS) if (e.a === a) { const u = seg(T, e.t - 0.14, e.t + 0.14); if (u > 0 && u < 1) sx = Math.abs(Math.cos(Math.PI * u)); }
          lab.bd.style.transform = `scale(${(pop * sx).toFixed(3)}, ${pop.toFixed(3)})`;
          lab.bd.textContent = String(ranks[a]);
          lab.bd.classList.toggle('gold', ranks[a] === 1);
          const fell = a === WIN0 && T >= D0 && ranks[a] >= 3;
          lab.bd.style.background = fell ? A.ALARM : ''; lab.bd.style.borderColor = fell ? A.ALARM : '';
          lab.bd.style.display = pop > 0.001 ? '' : 'none';
        });
        // crown: drop onto the winner, jump at the flip, squash on landing
        {
          let x = DOORX[WIN0], y, r = 0, sx = 1, sy = 1;
          const ud = seg(T, CROWN_IN, CROWN_IN + 0.7); y = -460 * (1 - bounceOut(ud));
          const uj = seg(T, TJ, TJ + 0.8);
          if (uj > 0) { const e = io2(uj); x = lerp(DOORX[WIN0], DOORX[WIN1], e); y = -330 * Math.sin(Math.PI * uj); r = 360 * e; }
          const ul = seg(T, TJ + 0.8, TJ + 1.15);
          if (ul > 0 && ul < 1) { const k2 = Math.sin(Math.PI * ul) * (1 - ul * 0.3); sy = 1 - 0.24 * k2; sx = 1 + 0.16 * k2; }
          if (uj > 0 && uj < 1) { sy = 1 + 0.08 * Math.sin(Math.PI * uj); sx = 1 - 0.06 * Math.sin(Math.PI * uj); }
          crown.style.visibility = T >= CROWN_IN ? 'visible' : 'hidden';
          crown.style.transform = `translate(${(x - 48).toFixed(1)}px, ${(DOOR_TOP - 70 + y).toFixed(1)}px) rotate(${r.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
        }

        // ---------- DOM: tug texts + answer badge
        {
          const ta = tugA(T);
          q.style.transform = `translateX(-50%) translateY(${(14 * (1 - o3(seg(T, QUEST, QUEST + 0.5)))).toFixed(1)}px)`;
          show(q, seg(T, QUEST, QUEST + 0.35) * ta);
          const half = 8 * SP * o3(seg(T, RULER, RULER + 0.7));
          rnums.forEach((n) => show(n.el, (Math.abs(n.x - RC) <= half + 0.5 ? 1 : 0) * seg(T, RULER + 0.2, RULER + 0.6) * ta));
          rwords.forEach((wd) => {
            const on = wd.hit && T >= ANS;
            wd.el.classList.toggle('on', on);
            const pu = wd.hit ? Math.sin(Math.PI * seg(T, ANS, ANS + 0.5)) : 0;
            wd.el.style.transform = `translateX(-50%) scale(${(1 + 0.45 * pu).toFixed(3)})`;
            show(wd.el, seg(T, RULER + 0.5, RULER + 0.9) * ta);
          });
          const pop = backOut(seg(T, ANS, ANS + 0.45)), u = io2(seg(T, FLY0, FLY1));
          const x = lerp(KXV, CX[EXC], u), y = lerp(ROPE_Y - 104, CARD_Y + 90, u) - 150 * Math.sin(Math.PI * u), s = pop * lerp(1, 0.5, u);
          ans.style.transform = `translate(${(x - 42).toFixed(1)}px, ${(y - 42).toFixed(1)}px) scale(${s.toFixed(3)})`;
          show(ans, (T >= ANS ? 1 : 0) * (1 - seg(T, FLY1 - 0.15, FLY1 + 0.02)));
        }

        // ---------- DOM: TOPSIS plot + panel
        {
          const po = plotOut(T);
          show(axX, seg(T, AX0 + 0.7, AX0 + 1.2) * po); show(axY, seg(T, AX0 + 0.9, AX0 + 1.4) * po);
          ticks.forEach((tk) => show(tk, seg(T, AX0 + 0.6, AX0 + 1.1) * po));
          const sp = backOut(seg(T, STAR, STAR + 0.6));
          star.style.transform = `translate(${PX0 - 34}px, ${PY1 - 34}px) scale(${sp.toFixed(3)}) rotate(${(-140 * (1 - sp) + 8 * Math.sin(1.6 * lastAt)).toFixed(1)}deg)`;
          show(star, (sp > 0.002 ? 1 : 0) * po);
          show(starL, seg(T, STAR + 0.25, STAR + 0.6) * po);
          const kp = backOut(seg(T, SKULL, SKULL + 0.55));
          skull.style.transform = `translate(${PX1 - 30}px, ${PY0 - 30}px) scale(${kp.toFixed(3)}) rotate(${(-12 * Math.sin(Math.PI * seg(T, SKULL + 0.4, SKULL + 1.2)) * Math.exp(-2 * seg(T, SKULL + 0.4, SKULL + 1.6))).toFixed(1)}deg)`;
          show(skull, (kp > 0.002 ? 1 : 0) * po);
          show(skullL, seg(T, SKULL + 0.25, SKULL + 0.6) * po);
          ALTS.forEach((_, a) => {
            const [x, y] = DPOS[a], u = seg(T, DOT_T[a], DOT_T[a] + 0.75);
            const yy = lerp(-420, 0, bounceOut(u)), land = seg(T, DOT_T[a] + 0.27, DOT_T[a] + 0.5);
            const sq = land > 0 && land < 1 ? Math.sin(Math.PI * land) : 0;
            dots[a].style.transform = `translate(${(x - 28).toFixed(1)}px, ${(y - 28 + yy).toFixed(1)}px) scale(${(1 + 0.18 * sq).toFixed(3)}, ${(1 - 0.18 * sq).toFixed(3)})`;
            show(dots[a], (T > DOT_T[a] ? 1 : 0) * po);
            show(dlabs[a], seg(T, DOT_T[a] + 0.5, DOT_T[a] + 0.8) * po);
          });
          show(ddP, seg(T, LINES + 0.45, LINES + 0.75) * po); show(ddM, seg(T, LINES + 0.8, LINES + 1.1) * po);
          show(lblAHP, seg(T, SHR1 - 0.3, SHR1 + 0.1) * po);
          show(lblTOP, seg(T, FORM - 0.3, FORM) * po);
          form.style.transform = `translateY(${(16 * (1 - o3(seg(T, FORM, FORM + 0.5)))).toFixed(1)}px)`;
          show(form, seg(T, FORM, FORM + 0.35) * po);
          rows.forEach((rw, r) => {
            const t0 = ROW0 + r * 0.32, u = o3(seg(T, t0, t0 + 0.6));
            rw.el.style.transform = `translateX(${(40 * (1 - o3(seg(T, t0, t0 + 0.45)))).toFixed(1)}px)`;
            show(rw.el, seg(T, t0, t0 + 0.25) * po);
            const bw = BAR_MAX * CC[rw.a] / Math.max(...CC) * u;
            rw.bar.style.width = bw.toFixed(1) + 'px';
            rw.val.style.left = (BAR_X - RP_X + bw + 14).toFixed(1) + 'px';
            rw.val.textContent = f2(CC[rw.a] * u);
          });
        }

        // ---------- DOM: weighted-sum card
        {
          const ein = backOut(seg(T, EQ_IN, EQ_IN + 0.55)), eout = sm(B2 + 0.05, B2 + 0.45, T);
          eq.style.transform = `translateX(-50%) translateY(${(-30 * (1 - o3(seg(T, EQ_IN, EQ_IN + 0.5))) - 30 * eout).toFixed(1)}px) scale(${(0.9 + 0.1 * ein).toFixed(3)})`;
          show(eq, seg(T, EQ_IN, EQ_IN + 0.25) * (1 - eout));
          eqTerms.forEach((el, c) => {
            const u = seg(T, TERM_C[c], TERM_C[c] + 0.35);
            el.style.transform = `translateY(${(18 * (1 - o3(u))).toFixed(1)}px) scale(${(1 + 0.12 * Math.sin(Math.PI * seg(T, TERM_C[c] + 0.1, TERM_C[c] + 0.6))).toFixed(3)})`;
            el.style.opacity = (0.12 + 0.88 * u).toFixed(3);
            if (c) eqPlus[c - 1].style.opacity = (0.12 + 0.88 * u).toFixed(3);
          });
          const tu = seg(T, TOT, TOT + 0.35);
          eqAp.style.opacity = (0.12 + 0.88 * tu).toFixed(3);
          eqTot.style.opacity = (0.12 + 0.88 * tu).toFixed(3);
          eqTot.style.transform = `scale(${(1 + 0.3 * Math.sin(Math.PI * seg(T, TOT, TOT + 0.5))).toFixed(3)})`;
        }

        // ---------- kickers
        kicks.forEach((kk, i) => {
          const [a, b] = KICK[i], u = seg(T, a, a + 0.6), v = seg(T, b, b + 0.35);
          kk.style.transform = `translateY(${(10 * (1 - o3(u)) - 10 * v).toFixed(1)}px)`;
          show(kk, u * (1 - v));
        });

        // ---------- slider
        {
          const kx = xOfL(L);
          knob.style.left = kx + 'px';
          knobV.textContent = A.pct(L, 0);
          tfill.style.width = Math.max(0, kx - SL_X0) + 'px';
          const fp = seg(T, TJ - 0.05, TJ + 0.6);
          const pulse = fp > 0 && fp < 1 ? 1 + 0.35 * Math.sin(Math.PI * fp) : 1;
          flipl.style.transform = `translateX(-50%) scale(${pulse.toFixed(3)})`;
          const cin = o3(seg(T, CUR_IN, GRAB - 0.05)), cout = io2(seg(T, REL + 0.1, REL + 0.8));
          const tx0 = xOfL(L0) + 24, ty0 = SL_Y + 6;
          let cx = lerp(1880, tx0, cin), cy = lerp(720, ty0, cin);
          if (T >= GRAB - 0.05) { cx = kx + 24; cy = SL_Y + 6; }
          cx = lerp(cx, 1960, cout); cy = lerp(cy, 640, cout);
          const press = sm(GRAB - 0.1, GRAB + 0.05, T) * (1 - sm(REL - 0.05, REL + 0.1, T));
          cursor.style.visibility = T > CUR_IN && cout < 1 ? 'visible' : 'hidden';
          cursor.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px) scale(${(1 - 0.12 * press).toFixed(3)})`;
          knob.style.filter = press > 0.01 ? `brightness(${(1 - 0.06 * press).toFixed(3)})` : '';
        }
      };

      // ---------------------------------------------------------------- timeline
      const M = { T: 0 };
      tl.to(M, { T: B4, duration: B4, ease: 'none', onUpdate: () => render(M.T) }, 0);

      // ===== b0: entrance + doors compared under Pay (step 2)
      tl.call(k.step(2), null, 0);
      tl.call(k.sfx('whoosh', { gain: 0.6, rate: 0.85 }), null, 0.05);
      tl.call(k.sfx('splash', { gain: 0.7 }), null, 0.45);
      tl.call(k.source(''), null, 0.01);
      Kit.rise(tl, H0.words, 1.15, { dur: 1.0, stagger: 0.06 });
      tl.call(k.source('Saaty, 1980'), null, 1.3);
      tl.call(k.sfx('pop', { gain: 0.5 }), null, PAYCHIP + 0.05);
      [EXA, EXB].forEach((a, i) => tl.call(k.sfx('thud', { gain: 0.5, rate: 0.95 + i * 0.1 }), null, DROP[a] + 0.3));
      tl.call(k.sfx('whoosh', { gain: 0.35, rate: 1.4 }), null, ROPE);
      tl.call(k.sfx('tick', { gain: 0.4 }), null, RULER + 0.2);
      tl.call(k.sfx('rise', { gain: 0.45 }), null, PULL0 - 0.2);
      tl.call(k.sfx('whoosh', { gain: 0.55, rate: 0.9 }), null, PULL0 + 0.1);
      tl.call(k.sfx('thud', { gain: 0.6 }), null, ANS - 0.05);
      tl.call(k.sfx('pop', { gain: 0.6, rate: 1.1 }), null, ANS + 0.05);
      tl.call(k.sfx('whoosh', { gain: 0.4, rate: 1.3 }), null, FLY0);
      tl.call(k.sfx('pop', { gain: 0.5 }), null, CARD_IN[EXC]);
      ALTS.forEach((_, i) => tl.call(k.sfx('tick', { gain: 0.35, rate: 1 + i * 0.12 }), null, BAR_IN(EXC, i) + 0.1));
      others.forEach((a, i) => tl.call(k.sfx('thud', { gain: 0.4, rate: 1.05 + i * 0.1 }), null, DROP[a] + 0.3));
      otherC.forEach((c, i) => tl.call(k.sfx('pop', { gain: 0.45, rate: 1.1 + i * 0.12 }), null, CARD_IN[c]));
      tl.addLabel('b0', B0);

      // ===== b1: build jugs + tanks (step 5)
      tl.call(k.step(5), null, B0 + 0.05);
      Kit.sink(tl, H0.words, B0 + 0.05, { dur: 0.45 });
      Kit.rise(tl, H1.words, B0 + 0.45, { dur: 1.0, stagger: 0.06 });
      tl.call(k.sfx('whoosh', { gain: 0.4, rate: 1.1 }), null, B0 + 0.1);
      tl.to(goal, { y: 0, duration: 0.8, ease: 'back.out(1.4)' }, B0 + 0.4);
      tl.to(goal, { autoAlpha: 1, duration: 0.3, ease: 'power2.out' }, B0 + 0.4);
      tl.call(k.sfx('thud', { gain: 0.45 }), null, B0 + 0.75);
      Kit.draw(tl, branches, B0 + 0.7, 0.6, 'power2.out', 0.06);
      CRIT.forEach((_, i) => tl.call(k.sfx('pop', { gain: 0.4, rate: 0.9 + i * 0.1 }), null, JUGIN + 0.1 + i * 0.12));
      tl.call(k.sfx('bubbles', { gain: 0.45 }), null, JUGFILL + 0.1);
      ALTS.forEach((_, a) => tl.call(k.sfx('thud', { gain: 0.35, rate: 1 + a * 0.07 }), null, TANKIN + 0.3 + a * 0.12));
      tl.addLabel('b1', B1);

      // ===== b2: pour + weighted sum
      Kit.sink(tl, H1.words, B1 + 0.05, { dur: 0.45 });
      tl.to(goal, { y: -240, duration: 0.55, ease: 'power3.in' }, B1 + 0.05);
      tl.to(goal, { autoAlpha: 0, duration: 0.2 }, B1 + 0.4);
      tl.to(branches, { opacity: 0, duration: 0.35 }, B1 + 0.05);
      tl.call(k.source('Own calculation'), null, B1 + 0.3);
      tl.call(k.sfx('pop', { gain: 0.45 }), null, EQ_IN + 0.05);
      CRIT.forEach((_, c) => { tl.call(k.sfx('pop', { gain: 0.45, rate: 1.2 + c * 0.08 }), null, OPEN_C[c] - 0.08);
        tl.call(k.sfx('splash', { gain: 0.4, rate: 1 + c * 0.1 }), null, ARR_C[c]);
        tl.call(k.sfx('bubbles', { gain: 0.3, rate: 0.9 + c * 0.08 }), null, ARR_C[c] + 0.3);
        tl.call(k.sfx('click', { gain: 0.45, rate: 1 + c * 0.1 }), null, TERM_C[c]); });
      tl.call(k.sfx('tick', { gain: 0.55 }), null, TOT);
      Kit.rise(tl, H2.words, CROWN_IN + 0.5, { dur: 1.0, stagger: 0.07 });
      tl.call(k.sfx('thud', { gain: 0.6 }), null, CROWN_IN + 0.33);
      tl.call(k.sfx('shimmer', { gain: 0.5 }), null, CROWN_IN + 0.4);
      ALTS.forEach((_, a) => tl.call(k.sfx('tick', { gain: 0.4, rate: 1 + a * 0.1 }), null, FILL1 + 0.15 + a * 0.08));
      tl.addLabel('b2', B2);

      // ===== b3: TOPSIS check (step 6)
      tl.call(k.step(6), null, B2 + 0.05);
      Kit.sink(tl, H2.words, B2 + 0.05, { dur: 0.45 });
      tl.call(k.sfx('whoosh', { gain: 0.55, rate: 0.9 }), null, SHR0);
      tl.call(k.source('Hwang & Yoon, 1981'), null, B2 + 0.5);
      Kit.rise(tl, H3.words, B2 + 0.8, { dur: 1.0, stagger: 0.05 });
      tl.call(k.sfx('scribble', { gain: 0.4 }), null, AX0);
      tl.call(k.sfx('shimmer', { gain: 0.55 }), null, STAR + 0.1);
      tl.call(k.sfx('drop', { gain: 0.45 }), null, SKULL + 0.1);
      ALTS.forEach((_, a) => tl.call(k.sfx('thud', { gain: 0.45, rate: 0.9 + dotOrder.indexOf(a) * 0.1 }), null, DOT_T[a] + 0.27));
      tl.call(k.sfx('scribble', { gain: 0.35, rate: 1.2 }), null, LINES);
      tl.call(k.sfx('pop', { gain: 0.5 }), null, FORM);
      rows.forEach((_, r) => tl.call(k.sfx('tick', { gain: 0.4, rate: 1.2 - r * 0.08 }), null, ROW0 + r * 0.32));
      tl.fromTo(stamp, { autoAlpha: 0, scale: 2.4 }, { autoAlpha: 1, scale: 1, duration: 0.26, ease: 'power4.in', immediateRender: false }, STAMP - 0.26);
      tl.to(stamp, { scale: 0.95, duration: 0.05 }, STAMP);
      tl.to(stamp, { scale: 1, duration: 0.45, ease: 'back.out(3)' }, STAMP + 0.05);
      tl.call(k.sfx('stamp', { gain: 0.85 }), null, STAMP - 0.02);
      Kit.shake(tl, root, STAMP, 7, 0.3, 6);
      tl.addLabel('b3', B3);

      // ===== b4: the slider (step 5)
      tl.call(k.step(5), null, B3 + 0.05);
      Kit.sink(tl, H3.words, B3 + 0.05, { dur: 0.45 });
      tl.to(stamp, { autoAlpha: 0, y: -40, rotation: -12, duration: 0.45, ease: 'power2.in' }, B3 + 0.05);
      tl.call(k.sfx('whoosh', { gain: 0.5, rate: 1.1 }), null, GROW0);
      tl.call(k.source('Own calculation'), null, B3 + 0.2);
      tl.fromTo(track, { scaleX: 0, autoAlpha: 1 }, { scaleX: 1, autoAlpha: 1, duration: 0.75, ease: 'expo.out', immediateRender: false }, SLIDER);
      gsap.set(track, { autoAlpha: 0 });
      gsap.set([tfill, ...sliderBits, flipm, flipl, ghost], { autoAlpha: 0 });
      tl.to(tfill, { autoAlpha: 1, duration: 0.3 }, SLIDER + 0.3);
      tl.to(sliderBits, { autoAlpha: 1, duration: 0.4, stagger: 0.04 }, SLIDER + 0.25);
      tl.to(ghost, { autoAlpha: 1, duration: 0.3 }, SLIDER + 0.4);
      tl.to([flipm, flipl], { autoAlpha: 1, duration: 0.5 }, SLIDER + 0.55);
      tl.to(knob, { scale: 1, duration: 0.6, ease: 'back.out(1.8)' }, SLIDER + 0.3);
      tl.call(k.sfx('whoosh', { gain: 0.45, rate: 1.2 }), null, SLIDER);
      tl.call(k.sfx('pop', { gain: 0.5 }), null, SLIDER + 0.35);
      tl.call(k.sfx('click', { gain: 0.6 }), null, GRAB);
      tl.call(k.sfx('rise', { gain: 0.5 }), null, D0 + 0.1);
      tl.call(k.sfx('whoosh', { gain: 0.7 }), null, TJ);
      tl.call(k.sfx('swell', { gain: 0.5 }), null, TJ + 0.1);
      tl.call(k.sfx('boing', { gain: 0.5 }), null, TJ + 0.8);
      tl.call(k.sfx('flap', { gain: 0.45 }), null, TFLIP2);
      tl.call(k.sfx('click', { gain: 0.4, rate: 0.8 }), null, REL);
      Kit.rise(tl, H4.words, TJ + 0.35, { dur: 1.0, stagger: 0.06 });
      tl.addLabel('b4', B4);

      render(0);

      return {
        tl,
        ambient(at) {
          lastAt = at;
          render(tl.time());
          if (blades) blades.setAttribute('transform', `rotate(${((at * 60) % 360).toFixed(1)} 50 38)`);
        },
      };
    },
  });
})();
