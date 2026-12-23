// Affichage de course : puissance, cadence et cardio à gauche, sortie au centre, pente et braquet à droite, réglages derrière ⚙.
(() => {
  'use strict';
  const W = window.__watthattan;
  const PANEL = 'background:#10141cb8;color:#fff;border-radius:.6em;padding:.45em .9em .55em';
  const decimal = (value, digits) => value.toFixed(digits).replace('.', ',');
  const clock = (s) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n, i) => (i ? String(n).padStart(2, '0') : n)).join(':').replace(/^0:/, '');
  const slopeColor = (percent) => ['#fff', '#7ddc6f', '#ffd23f', '#ff9130', '#ff4d4d'][[0.5, 3, 6, 9].filter((limit) => percent >= limit).length];
  const teeth = (text) => (String(text ?? '').match(/\d+/g) ?? []).map(Number);

  // Braquet en dents si les réglages correspondent au vélo (« 50×11 »), sinon en position (« 2–13 »).
  function gearText({ front, fronts, rear, rears }, { rings, cogs }) {
    const chainrings = teeth(rings).sort((a, b) => a - b), cassette = teeth(cogs).sort((a, b) => b - a); // du plus facile au plus dur
    if (chainrings.length !== fronts || cassette.length !== rears) return { text: `${front}–${rear}`, detail: `plateau ${front}/${fronts} · pignon ${rear}/${rears}` };
    const ring = chainrings[front - 1], cog = cassette[rear - 1];
    return { text: `${ring}×${cog}`, detail: `rapport ${decimal(ring / cog, 2)}` };
  }

  function build() {
    const add = (parent, tag, style, text = '') => { const e = document.createElement(tag); e.style.cssText = style; e.textContent = text; parent.append(e); return e; };
    const box = add(document.body, 'div', 'position:fixed;inset:0;z-index:2147483646;pointer-events:none;font:600 clamp(13px,1.05vw,34px)/1.15 system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap');
    box.id = 'watthattan-compteur';
    const live = add(box, 'div', ''); // masqué hors du vélo
    // Une valeur et son unité, sur une ligne ou l'une sous l'autre
    const value = (parent, unit, size, under = false) => {
      const cell = add(parent, 'div', under ? `text-align:center;min-width:${size * 1.65}em` : ''), number = add(cell, 'span', `font-size:${size}em;display:${under ? 'block' : 'inline'}`);
      return { cell, number, unit: add(cell, 'span', `font-size:${under ? 0.75 : 1}em;color:#b9c2cf`, under ? unit : ` ${unit}`) };
    };

    const left = add(live, 'div', `position:absolute;top:.8em;left:.8em;min-width:12em;${PANEL}`);
    const watts = value(left, 'W', 3.4);
    const body = add(left, 'div', 'display:flex;gap:1.4em;border-top:1px solid #fff3;margin-top:.2em;padding-top:.3em');
    const cadence = value(body, 'tr/min', 1.7), heart = value(body, '♥', 1.7);
    heart.unit.style.color = '#ff5a6e';

    const middle = add(live, 'div', `position:absolute;top:.8em;left:50%;transform:translateX(-50%);display:flex;gap:.9em;align-items:flex-end;${PANEL}`);
    const speed = value(middle, 'km/h', 2.8, true), distance = value(middle, 'km', 1.8, true), climb = value(middle, 'm D+', 1.8, true), time = value(middle, 'durée', 1.8, true);

    // En haut à droite, le jeu place « Pause » (de 20 à 53 px) : rester dessous.
    const right = add(live, 'div', `position:absolute;top:60px;right:4em;min-width:8em;text-align:right;${PANEL}`);
    const slope = value(right, '%', 2.4);
    const gearBox = add(right, 'div', 'border-top:1px solid #fff3;margin-top:.2em;padding-top:.3em');
    const gear = add(gearBox, 'div', 'font-size:2em'), bars = add(gearBox, 'div', 'display:flex;gap:.16em;align-items:flex-end;justify-content:flex-end;height:1.7em;margin:.2em 0'), detail = add(gearBox, 'div', 'font-size:.75em;color:#b9c2cf');
    let drawn = '';
    const showGear = (g) => {
      gearBox.style.display = g ? '' : 'none';
      if (!g) return;
      const { text, detail: more } = gearText(g, W.settings), key = JSON.stringify([g, text]);
      if (key === drawn) return;
      drawn = key; gear.textContent = text; detail.textContent = more;
      bars.replaceChildren();
      const bar = (on, height, gap) => add(bars, 'i', `width:.38em;height:${height}%;border-radius:.1em;background:${on ? '#ffb300' : '#ffffff59'};margin-right:${gap}`);
      for (let i = 1; i <= g.fronts; i++) bar(i === g.front, 55 + (45 * i) / g.fronts, i === g.fronts ? '.5em' : 0); // petit puis grand plateau
      for (let i = 1; i <= g.rears; i++) bar(i === g.rear, 100 - (65 * (i - 1)) / Math.max(1, g.rears - 1), 0);          // grand puis petit pignon
    };

    const menu = add(box, 'button', 'position:absolute;top:60px;right:.45em;width:1.6em;height:1.6em;padding:0;border:0;border-radius:50%;background:#10141cb8;color:#fff;font-size:1.7em;line-height:1;cursor:pointer;pointer-events:auto', '⚙');
    menu.type = 'button'; menu.title = 'Réglages'; menu.setAttribute('aria-label', 'Réglages');
    menu.onclick = () => { W.menu.toggle(); menu.blur(); };
    for (const type of ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup']) menu.addEventListener(type, (e) => e.stopPropagation());

    setInterval(() => {
      const rider = window.__fw?.ctx?.rider, { state } = W, percent = state.slope * 100;
      live.style.display = rider?.state === 'riding' ? '' : 'none';
      watts.number.textContent = Math.round(state.watts);
      cadence.number.textContent = Math.round(state.cadence);
      heart.cell.style.display = W.heart.connected ? '' : 'none';
      heart.number.textContent = W.heart.bpm ?? '--';
      speed.number.textContent = decimal(Math.max(0, rider?.speed || 0) * 3.6, 1);
      distance.number.textContent = decimal(W.ride.distance / 1000, 2);
      climb.number.textContent = W.ride.ascent;
      time.number.textContent = clock(W.ride.duration);
      slope.number.textContent = decimal(percent, 1).replace(/^-0,0$/, '0,0');
      slope.number.style.color = slopeColor(percent);
      showGear(state.gear);
    }, 250);
  }
  if (document.body) build(); else addEventListener('DOMContentLoaded', build);
  W.gearText = gearText;
})();
