// Display while riding, in the style of a New York subway sign: effort on the left, speed and ride in the center, slope and gear on the right. Menu behind ⚙.
(() => {
  'use strict';
  const W = window.__watthattan;
  // Speed comes in m/s, distance and elevation gain in meters; each becomes [text, unit] in the system chosen in the menu.
  const UNITS = {
    km: { speed: [3.6, 'km/h'], distance: [1 / 1000, 'km'], ascent: [1, 'm gain'] },
    mi: { speed: [3600 / 1609.344, 'mph'], distance: [1 / 1609.344, 'mi'], ascent: [1 / 0.3048, 'ft gain'] },
  };
  const DIGITS = { speed: 1, distance: 2, ascent: 0 };
  const measure = (kind, value, units) => { const [factor, unit] = (UNITS[units] ?? UNITS.km)[kind]; return [(value * factor).toFixed(DIGITS[kind]), unit]; };
  const clock = (s) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n, i) => (i ? String(n).padStart(2, '0') : n)).join(':').replace(/^0:/, '');
  const slopeColor = (percent) => ['#fff', '#7ddc6f', '#ffd23f', '#ff9130', '#ff4d4d'][[0.5, 3, 6, 9].filter((limit) => percent >= limit).length];
  const teeth = (text) => (String(text ?? '').match(/\d+/g) ?? []).map(Number);

  // Gear in teeth if the settings match the bike ("50×11"), otherwise as a position ("2–13").
  function gearText({ front, fronts, rear, rears, virtual, ratio }, { rings, cogs }) {
    if (virtual) return { text: String(virtual), detail: `ratio ${ratio.toFixed(2)}` };
    const chainrings = teeth(rings).sort((a, b) => a - b), cassette = teeth(cogs).sort((a, b) => b - a); // easiest to hardest
    if (chainrings.length !== fronts || cassette.length !== rears) return { text: `${front}–${rear}`, detail: 'gear' };
    const ring = chainrings[front - 1], cog = cassette[rear - 1];
    return { text: `${ring}×${cog}`, detail: `ratio ${(ring / cog).toFixed(2)}` };
  }

  const STYLE = `
    #watthattan-hud { position: fixed; inset: 0; z-index: 2147483646; pointer-events: none; font: 700 clamp(13px, 1.05vw, 34px)/1 "Helvetica Neue", Helvetica, Arial, sans-serif; font-variant-numeric: tabular-nums; white-space: nowrap; color: #fff; }
    #watthattan-hud * { box-sizing: border-box; }
    #watthattan-hud .wh-sign { position: absolute; top: .8em; inset-inline: 0; display: grid; grid-template-columns: 1fr auto 1fr; align-items: start; }
    #watthattan-hud .wh-part { display: flex; align-items: flex-end; gap: 1.5em; height: 5.9em; padding: 0 1.4em .75em; background: #0b0b0ddb; border-top: .16em solid #fff; }
    #watthattan-hud .wh-left { justify-self: end; border-bottom-left-radius: .4em; }
    #watthattan-hud .wh-right { justify-self: start; border-bottom-right-radius: .4em; }
    #watthattan-hud .wh-middle { flex-direction: column; align-items: center; justify-content: space-between; gap: 0; height: 9em; padding: .75em 1.4em .85em; background: #0b0b0df0; border-radius: 0 0 .4em .4em; }
    #watthattan-hud .wh-cell { text-align: center; }
    #watthattan-hud .wh-number { display: block; font-size: 2.1em; letter-spacing: -.02em; }
    #watthattan-hud .wh-unit { display: block; margin-top: .3em; font-size: .85em; font-weight: 500; color: #c9ccd1; }
    #watthattan-hud .wh-watts .wh-number { font-size: 3.3em; min-width: 3ch; }
    #watthattan-hud .wh-speed .wh-number { font-size: 4em; min-width: 4ch; }
    #watthattan-hud .wh-count .wh-number { min-width: 3ch; }
    #watthattan-hud .wh-slope .wh-number { min-width: 4.4ch; }
    #watthattan-hud .wh-heart .wh-unit { color: #ff6b6b; }
    #watthattan-hud .wh-trip { display: flex; gap: 1.4em; }
    #watthattan-hud .wh-trip .wh-number, #watthattan-hud .wh-trip .wh-unit { display: inline; margin: 0; letter-spacing: 0; }
    #watthattan-hud .wh-trip .wh-number { font-size: 1.3em; }
    #watthattan-hud .wh-group { display: flex; align-items: flex-end; gap: .7em; }
    #watthattan-hud svg { width: 3.4em; height: 2.1em; margin-bottom: 1.1em; }
    #watthattan-hud .wh-bars { display: flex; gap: .16em; align-items: flex-end; height: 2.1em; margin-bottom: 1.1em; }
    #watthattan-hud .wh-bars i { width: .32em; border-radius: .06em; background: #ffffff57; }
    #watthattan-hud .wh-bars i.wh-on { background: #fccc0a; }
    #watthattan-hud .wh-bars i.wh-last { margin-right: .45em; }
    #watthattan-hud .wh-virtual { gap: .1em; }
    #watthattan-hud .wh-virtual i { width: .2em; }
    #watthattan-hud button { all: unset; position: absolute; top: 60px; right: 14px; width: 1.55em; height: 1.55em; border-radius: 50%; background: #0b0b0ddb; color: #fff; font-size: 1.7em; font-weight: 400; line-height: 1.55em; text-align: center; cursor: pointer; pointer-events: auto; }
    #watthattan-hud button:hover { background: #33353a; }
    #watthattan-hud button[aria-expanded=true] { background: #fff; color: #0b0b0d; }
    #watthattan-hud button:focus-visible { outline: 3px solid #fccc0a; outline-offset: 2px; }`;

  // Style sheet for the display or the menu, whatever the game's page allows inline.
  function addStyle(css) { const sheet = new CSSStyleSheet(); sheet.replaceSync(css); document.adoptedStyleSheets.push(sheet); }

  function build() {
    addStyle(STYLE);
    const add = (parent, tag, className = '', text = '') => { const e = document.createElement(tag); e.className = className; e.textContent = text; parent.append(e); return e; };
    const box = add(document.body, 'div');
    box.id = 'watthattan-hud';
    const sign = add(box, 'div', 'wh-sign'); // hidden when off the bike
    const value = (parent, unit, className = '') => {
      const cell = add(parent, 'div', `wh-cell ${className}`), number = add(cell, 'span', 'wh-number');
      cell.append(' ');
      return { cell, number, unit: add(cell, 'span', 'wh-unit', unit) };
    };

    // The most useful values sit next to the speed: a missing sensor leaves no hole.
    const left = add(sign, 'div', 'wh-part wh-left'), middle = add(sign, 'div', 'wh-part wh-middle'), right = add(sign, 'div', 'wh-part wh-right');
    const heart = value(left, '♥ bpm', 'wh-count wh-heart'), cadence = value(left, 'rpm', 'wh-count'), watts = value(left, 'W', 'wh-watts');
    const speed = value(middle, 'km/h', 'wh-speed'), trip = add(middle, 'div', 'wh-trip');
    const distance = value(trip, 'km'), climb = value(trip, 'm gain'), time = value(trip, 'time');

    const slopeBox = add(right, 'div', 'wh-group'), slope = value(slopeBox, '% slope', 'wh-slope');
    slopeBox.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 34 21" aria-hidden="true"><path/></svg>');
    const hill = slopeBox.querySelector('path');
    const showSlope = (percent) => {
      const rise = Math.min(18, Math.abs(percent) * 1.5), [start, end] = percent > 0 ? [0, rise] : [rise, 0];
      slope.number.textContent = percent.toFixed(1).replace(/^-0\.0$/, '0.0');
      hill.setAttribute('d', `M0 21V${19 - start}L34 ${19 - end}V21z`);
      hill.setAttribute('fill', slopeColor(percent));
    };

    const gearBox = add(right, 'div', 'wh-group'), gear = value(gearBox, 'gear'), bars = add(gearBox, 'div', 'wh-bars');
    let drawn = '';
    const showGear = (g) => {
      gearBox.style.display = g ? '' : 'none';
      if (!g) return;
      const { text, detail } = gearText(g, W.settings), key = JSON.stringify([g, text]);
      if (key === drawn) return;
      drawn = key; gear.number.textContent = text; gear.unit.textContent = detail;
      bars.replaceChildren();
      const bar = (on, height, last) => { add(bars, 'i', `${on ? 'wh-on' : ''} ${last ? 'wh-last' : ''}`).style.height = `${height}%`; };
      bars.classList.toggle('wh-virtual', !!g.virtual);
      for (let i = 1; i <= g.count; i++) bar(i === g.virtual, 30 + (70 * i) / g.count);                       // virtual gears, easiest to hardest
      for (let i = 1; i <= g.fronts; i++) bar(i === g.front, 55 + (45 * i) / g.fronts, i === g.fronts);     // small then large chainring
      for (let i = 1; i <= g.rears; i++) bar(i === g.rear, 100 - (65 * (i - 1)) / Math.max(1, g.rears - 1)); // large then small sprocket
    };

    // The game puts "Pause" at the top right (from 20 to 53 px): the button stays below it.
    const menu = add(box, 'button', '', '⚙');
    menu.type = 'button'; menu.title = 'Settings'; menu.setAttribute('aria-label', 'Settings');
    menu.onclick = () => { W.menu.toggle(); menu.blur(); };
    for (const type of ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup']) menu.addEventListener(type, (e) => e.stopPropagation());

    setInterval(() => {
      const rider = window.__fw?.ctx?.rider, { state } = W;
      sign.style.display = rider?.state === 'riding' ? '' : 'none';
      menu.setAttribute('aria-expanded', W.menu.open);
      watts.number.textContent = Math.round(state.watts);
      cadence.number.textContent = Math.round(state.cadence);
      heart.cell.style.display = W.heart.connected ? '' : 'none';
      heart.number.textContent = W.heart.bpm ?? '--';
      for (const [cell, kind, amount] of [[speed, 'speed', Math.max(0, rider?.speed || 0)], [distance, 'distance', W.ride.distance], [climb, 'ascent', W.ride.ascent]]) {
        [cell.number.textContent, cell.unit.textContent] = measure(kind, amount, W.settings.units);
      }
      time.number.textContent = clock(W.ride.duration);
      showSlope(state.slope * 100);
      showGear(state.gear ?? W.gears.current);
    }, 250);
  }
  if (document.body) build(); else addEventListener('DOMContentLoaded', build);
  Object.assign(W, { gearText, measure, clock, addStyle });
})();
