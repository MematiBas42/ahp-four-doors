/* Shared art for the ME341 AHP deck: palette, the graduate (Deniz), four doors, criterion icons.
 * innerHTML here only ever receives markup authored in this file (no user input).
 * Every scene uses these so the cast looks identical across scenes. Pure DOM/SVG builders; no animation here.
 * Animate the returned parts with GSAP inside your scene timeline. For SVG parts use `svgOrigin: "x y"`
 * (coordinates in the part's own viewBox) for rotations, e.g. arms rotate around the shoulder.
 */
(() => {
  const INK = '#1E1B18';
  const ALT = {               // the four doors (colour = this career path everywhere in the deck)
    Defence:    { c: '#2E4A7D', hi: '#5B7BB5', icon: 'shield' },
    Automotive: { c: '#C8423A', hi: '#E8736A', icon: 'car' },
    Energy:     { c: '#2A9D6F', hi: '#5CCB9C', icon: 'turbine' },
    Academia:   { c: '#7A4FA3', hi: '#A784CC', icon: 'book' },
  };
  const CRIT = {              // the four criteria (colour = this criterion everywhere in the deck)
    Pay:       { c: '#E8B04B', icon: 'coins' },
    Learning:  { c: '#3FA7D6', icon: 'bulb' },
    Stability: { c: '#8C7B6B', icon: 'umbrella' },
    Life:      { c: '#E07A9B', icon: 'home' },
  };
  const OK = '#1F8A84', ALARM = '#D7352B', GOLD = '#E8B04B', SKIN = '#F2C9A0', GOWN = '#26303F';

  /* Icons: viewBox 0 0 100 100, fill = colour, ink outline. Returns SVG markup (string). */
  const ICON = {
    coins: (c) => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round" fill="${c}">
      <path d="M20 66v12c0 5.5 13.4 10 30 10s30-4.5 30-10V66"/><ellipse cx="50" cy="66" rx="30" ry="10"/>
      <path d="M20 46v12c0 5.5 13.4 10 30 10s30-4.5 30-10V46"/><ellipse cx="50" cy="46" rx="30" ry="10"/>
      <path d="M20 26v12c0 5.5 13.4 10 30 10s30-4.5 30-10V26"/><ellipse cx="50" cy="26" rx="30" ry="10"/></g>`,
    bulb: (c) => `<g stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <path fill="${c}" d="M50 12c-16 0-28 12-28 27 0 10 5 16 10 21 3 3 5 7 5 11v4h26v-4c0-4 2-8 5-11 5-5 10-11 10-21 0-15-12-27-28-27z"/>
      <path fill="none" d="M38 84h24M42 92h16"/><path fill="none" stroke="#fff" stroke-opacity=".7" d="M36 36c1-7 6-12 12-13"/></g>`,
    umbrella: (c) => `<g stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <path fill="${c}" d="M10 52a40 40 0 0 1 80 0c-6-6-14-6-20 0-6-6-14-6-20 0-6-6-14-6-20 0-6-6-14-6-20 0z"/>
      <path fill="none" d="M50 52v30c0 8-12 8-12 0M50 12v-2"/></g>`,
    home: (c) => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round">
      <path fill="${c}" d="M16 50 50 20l34 30v38H16z"/>
      <path fill="#fff" d="M50 78s-14-8-14-17c0-5 4-8 8-8 3 0 5 2 6 4 1-2 3-4 6-4 4 0 8 3 8 8 0 9-14 17-14 17z"/></g>`,
    shield: (c) => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round">
      <path fill="${c}" d="M50 10 84 22v26c0 21-15 35-34 42C31 83 16 69 16 48V22z"/>
      <path fill="#fff" d="m50 30 5.9 12 13.1 1.9-9.5 9.3 2.3 13.1L50 60.1l-11.8 6.2 2.3-13.1-9.5-9.3 13.1-1.9z"/></g>`,
    car: (c) => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round">
      <path fill="${c}" d="M8 68v-10c0-5 3-8 8-8h6l11-16c2-3 5-4 8-4h20c3 0 6 1 8 4l11 16h4c5 0 8 3 8 8v10z"/>
      <path fill="#fff" d="M36 48l7-10h11v10zM62 48V38h4l6 10z"/>
      <circle fill="#fff" cx="28" cy="70" r="10"/><circle fill="#fff" cx="72" cy="70" r="10"/></g>`,
    // blades in their own group (class "blades", centre 50 38) so scenes can spin them with svgOrigin "50 38"
    turbine: (c) => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round">
      <path fill="#fff" d="M46 92 48.5 40h3L54 92z"/>
      <g class="blades" fill="${c}"><path d="M50 38c-4-10-3-24 0-32 3 8 4 22 0 32z"/>
      <path d="M50 38c-4-10-3-24 0-32 3 8 4 22 0 32z" transform="rotate(120 50 38)"/>
      <path d="M50 38c-4-10-3-24 0-32 3 8 4 22 0 32z" transform="rotate(240 50 38)"/></g>
      <circle fill="#fff" cx="50" cy="38" r="6"/></g>`,
    book: (c) => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round">
      <path fill="${c}" d="M50 28c-10-6-25-7-38-4v54c13-3 28-2 38 4 10-6 25-7 38-4V24c-13-3-28-2-38 4z"/>
      <path fill="none" d="M50 28v54"/><path fill="none" stroke="#fff" stroke-opacity=".75" stroke-linecap="round" d="M22 38c8-1 15 0 20 3M22 50c8-1 15 0 20 3M58 41c5-3 12-4 20-3M58 53c5-3 12-4 20-3"/></g>`,
  };
  const icon = (name, color, size = 100) =>
    `<svg viewBox="0 0 100 100" width="${size}" height="${size}" style="overflow:visible">${ICON[name](color)}</svg>`;

  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement('style'); s.id = 'art-css';
    s.textContent = `
    .art-grad { position:absolute; width:240px; height:400px; transform-origin:50% 100%; will-change:transform; }
    .art-grad svg { width:100%; height:100%; overflow:visible; display:block; }
    .art-door { position:absolute; perspective:1400px; }
    .art-door .frame { position:absolute; inset:0; border-radius:14px 14px 4px 4px; background:${INK}; }
    .art-door .light { position:absolute; inset:10px 10px 0 10px; border-radius:8px 8px 0 0;
      background: radial-gradient(ellipse at 50% 75%, #FFF6D8 0%, #FFE08A 45%, #F2B544 100%); }
    .art-door .leaf { position:absolute; inset:10px 10px 0 10px; border-radius:8px 8px 0 0; transform-origin:0% 50%;
      transform-style:preserve-3d; backface-visibility:hidden; box-shadow: inset 0 0 0 4px rgba(0,0,0,.18); }
    .art-door .leaf .panel { position:absolute; left:14%; right:14%; border-radius:6px; border:4px solid rgba(0,0,0,.22); }
    .art-door .leaf .knob { position:absolute; right:9%; top:54%; width:20px; height:20px; border-radius:50%; background:${GOLD};
      border:4px solid ${INK}; }
    .art-door .leaf .ico { position:absolute; left:50%; top:30%; transform:translate(-50%,-50%); }
    .art-door .sign { position:absolute; left:50%; bottom:calc(100% + 16px); transform:translateX(-50%); white-space:nowrap;
      font:700 30px/1 var(--text); letter-spacing:.04em; color:#fff; padding:12px 22px 11px; border-radius:10px; background:${INK}; }
    .art-door .step { position:absolute; left:-14px; right:-14px; bottom:-14px; height:14px; border-radius:4px; background:#C9BFAE; }
    .art-chip { position:absolute; display:flex; align-items:center; gap:14px; padding:10px 22px 10px 12px; border-radius:999px;
      background:#fff; border:4px solid ${INK}; font:700 30px/1 var(--text); color:${INK}; white-space:nowrap; }
    `;
    document.head.appendChild(s);
  }

  /* The graduate, Deniz. Box 240x400 (scale with o.s). Returns parts:
     el (wrapper div, position it with x/y, origin bottom centre), svg, body, head, eyes[], mouth, cap, tassel,
     armL, armR (rotate with svgOrigin "84 184" / "156 184"), legs. */
  function graduate(k, parent, o = {}) {
    css();
    const el = k.el('div', 'art-grad', parent);
    const s = o.s ?? 1;
    Object.assign(el.style, { left: (o.x ?? 840) + 'px', top: (o.y ?? 560) + 'px', width: 240 * s + 'px', height: 400 * s + 'px' });
    el.innerHTML = `<svg viewBox="0 0 240 400">
      <ellipse class="shadow" cx="120" cy="392" rx="78" ry="9" fill="rgba(30,27,24,.16)"/>
      <g class="legs" fill="${INK}"><rect x="94" y="320" width="18" height="64" rx="8"/><rect x="128" y="320" width="18" height="64" rx="8"/>
        <ellipse cx="98" cy="386" rx="20" ry="9"/><ellipse cx="142" cy="386" rx="20" ry="9"/></g>
      <g class="armL"><path d="M86 186 Q58 236 66 284" fill="none" stroke="${GOWN}" stroke-width="24" stroke-linecap="round"/>
        <circle cx="66" cy="290" r="13" fill="${SKIN}" stroke="${INK}" stroke-width="4"/></g>
      <g class="armR"><path d="M154 186 Q182 236 174 284" fill="none" stroke="${GOWN}" stroke-width="24" stroke-linecap="round"/>
        <circle cx="174" cy="290" r="13" fill="${SKIN}" stroke="${INK}" stroke-width="4"/></g>
      <g class="body"><path d="M82 178 Q120 160 158 178 L184 334 Q120 350 56 334 Z" fill="${GOWN}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <path d="M102 172 L120 222 L138 172" fill="none" stroke="${GOLD}" stroke-width="10" stroke-linejoin="round"/></g>
      <g class="head">
        <rect x="108" y="150" width="24" height="26" rx="8" fill="${SKIN}" stroke="${INK}" stroke-width="4"/>
        <circle cx="120" cy="118" r="46" fill="${SKIN}" stroke="${INK}" stroke-width="5"/>
        <path d="M76 110c2-26 22-40 44-40s42 14 44 40c-10-10-26-14-44-14s-34 4-44 14z" fill="#4A2E1E"/>
        <circle cx="96" cy="134" r="8" fill="#F29C8F" opacity=".55"/><circle cx="144" cy="134" r="8" fill="#F29C8F" opacity=".55"/>
        <ellipse class="eye" cx="104" cy="120" rx="5.5" ry="7" fill="${INK}"/><ellipse class="eye" cx="136" cy="120" rx="5.5" ry="7" fill="${INK}"/>
        <path class="mouth" d="M108 140 Q120 150 132 140" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
        <g class="cap"><path d="M88 86 v16 q32 12 64 0 v-16" fill="${INK}"/>
          <path d="M60 80 L120 58 L180 80 L120 102 Z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
          <g class="tassel"><path d="M120 80 L168 86 L170 112" fill="none" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/>
            <path d="M163 110 h14 l-3 18 h-8z" fill="${GOLD}"/></g>
          <circle cx="120" cy="80" r="4" fill="${GOLD}"/></g>
      </g></svg>`;
    const q = (c) => el.querySelector(c);
    return { el, svg: q('svg'), body: q('.body'), head: q('.head'), eyes: [...el.querySelectorAll('.eye')], mouth: q('.mouth'),
      cap: q('.cap'), tassel: q('.tassel'), armL: q('.armL'), armR: q('.armR'), legs: q('.legs'), shadow: q('.shadow'),
      origins: { armL: '86 186', armR: '154 186', head: '120 170', cap: '120 80', tassel: '168 86', body: '120 340' } };
  }

  /* A door for one career path. o: { alt, x, y, w=250, h=400, sign=true }.
     Returns { el, frame, light, leaf, sign, icon }. Open it with gsap.to(leaf, { rotationY: -75 }). */
  function door(k, parent, o) {
    css();
    const a = ALT[o.alt], w = o.w ?? 250, h = o.h ?? 400;
    const el = k.el('div', 'art-door', parent);
    Object.assign(el.style, { left: o.x + 'px', top: o.y + 'px', width: w + 'px', height: h + 'px' });
    k.el('div', 'step', el);
    const frame = k.el('div', 'frame', el);
    const light = k.el('div', 'light', el);
    const leaf = k.el('div', 'leaf', el);
    leaf.style.background = `linear-gradient(180deg, ${a.hi} 0%, ${a.c} 60%)`;
    const p1 = k.el('div', 'panel', leaf); Object.assign(p1.style, { top: '8%', height: '40%' });
    const p2 = k.el('div', 'panel', leaf); Object.assign(p2.style, { top: '56%', height: '36%' });
    k.el('div', 'knob', leaf);
    const ic = k.el('div', 'ico', leaf); ic.innerHTML = icon(a.icon, '#fff', Math.round(w * 0.44));
    let sign = null;
    if (o.sign !== false) { sign = k.el('div', 'sign', el); sign.textContent = o.label || o.alt; sign.style.background = a.c; }
    return { el, frame, light, leaf, sign, icon: ic };
  }

  /* Criterion chip: rounded pill with icon + name. o: { crit, x, y, size=56 }. */
  function chip(k, parent, o) {
    css();
    const c = CRIT[o.crit];
    const el = k.el('div', 'art-chip', parent);
    Object.assign(el.style, { left: o.x + 'px', top: o.y + 'px' });
    el.innerHTML = icon(c.icon, c.c, o.size ?? 56) + `<span>${o.label || o.crit}</span>`;
    return el;
  }

  /* Pairwise matrix grid (used by S2 tug-of-war and S3 power iteration: same look at the seam).
     o: { x, y, cell=120, order=NUM.criteria }. Header row/col show criterion icons.
     Returns { el, cells (4x4 array of divs, text set by caller), rowHeads[], colHeads[] }. */
  function matrix(k, parent, o = {}) {
    css();
    const order = o.order || window.NUM.criteria, n = order.length, c = o.cell ?? 120, hd = Math.round(c * 0.8);
    const el = k.el('div', 'art-matrix', parent);
    Object.assign(el.style, { left: (o.x ?? 1000) + 'px', top: (o.y ?? 260) + 'px', width: hd + n * c + 'px', height: hd + n * c + 'px' });
    const cells = [], rowHeads = [], colHeads = [];
    for (let j = 0; j < n; j++) {
      const h = k.el('div', 'mh', el); h.innerHTML = icon(CRIT[order[j]].icon, CRIT[order[j]].c, Math.round(hd * 0.62));
      Object.assign(h.style, { left: hd + j * c + 'px', top: 0, width: c + 'px', height: hd + 'px' }); colHeads.push(h);
    }
    for (let i = 0; i < n; i++) {
      const h = k.el('div', 'mh', el); h.innerHTML = icon(CRIT[order[i]].icon, CRIT[order[i]].c, Math.round(hd * 0.62));
      Object.assign(h.style, { left: 0, top: hd + i * c + 'px', width: hd + 'px', height: c + 'px' }); rowHeads.push(h);
      const row = [];
      for (let j = 0; j < n; j++) {
        const d = k.el('div', 'mc', el);
        Object.assign(d.style, { left: hd + j * c + 'px', top: hd + i * c + 'px', width: c + 'px', height: c + 'px',
          fontSize: Math.round(c * 0.36) + 'px' });
        row.push(d);
      }
      cells.push(row);
    }
    return { el, cells, rowHeads, colHeads, cell: c, head: hd };
  }
  // matrix CSS (appended once)
  const mcss = document.createElement('style');
  mcss.textContent = `.art-matrix { position:absolute; }
    .art-matrix .mh { position:absolute; display:flex; align-items:center; justify-content:center; }
    .art-matrix .mc { position:absolute; display:flex; align-items:center; justify-content:center; background:#fff;
      border:3px solid ${INK}; margin:-1.5px 0 0 -1.5px; font-family:var(--mono); font-weight:700; color:${INK}; }`;
  document.head.appendChild(mcss);

  /* Canonical layouts so seams line up between scenes (stage pixels, 1920x1080). */
  const LAYOUT = {
    // S0 and S6: four doors in a row, Deniz standing in the centre gap
    doors: { y: 300, w: 250, h: 400, x: [170, 500, 1170, 1500] },   // order = NUM.alternatives
    deniz: { x: 840, y: 318, s: 1 },                                  // wrapper top-left, 240x400 box
    // S1 and S5: hierarchy (goal -> criteria -> doors), centres
    tree: { goal: { x: 960, y: 170 }, critY: 470, critX: [330, 750, 1170, 1590], doorY: 700, doorX: [330, 750, 1170, 1590],
            doorW: 150, doorH: 240 },
  };

  const pct = (v, d = 0) => (v * 100).toFixed(d) + ' %';
  window.Art = { INK, ALT, CRIT, OK, ALARM, GOLD, SKIN, GOWN, ICON, icon, graduate, door, chip, matrix, pct, LAYOUT };
})();
