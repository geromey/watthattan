// Compteur affiché dans le jeu : vitesse et, avec un capteur, fréquence cardiaque.
(() => {
  'use strict';
  const W = window.__watthattan;

  function build() {
    const box = document.createElement('div');
    box.id = 'watthattan-compteur';
    box.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:2147483646;display:none;gap:36px;align-items:baseline;padding:4px 26px 8px;border-radius:18px;background:#111a;color:#fff;font:600 64px/1.1 system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap;pointer-events:none';
    const value = (unit, color) => {
      const line = box.appendChild(document.createElement('div')), number = line.appendChild(document.createElement('span'));
      const label = line.appendChild(document.createElement('span'));
      label.textContent = ` ${unit}`;
      label.style.cssText = `font-size:24px;color:${color}`;
      return { line, number };
    };
    const speed = value('km/h', '#ccc'), heart = value('♥ bpm', '#ff5a6e');
    document.body.append(box);
    setInterval(() => {
      const rider = window.__fw?.ctx?.rider;
      box.style.display = rider?.state === 'riding' ? 'flex' : 'none';
      speed.number.textContent = (Math.max(0, rider?.speed || 0) * 3.6).toFixed(1).replace('.', ',');
      heart.line.style.display = W.heart.connected ? '' : 'none';
      heart.number.textContent = W.heart.bpm ?? '--';
    }, 250);
  }
  if (document.body) build(); else addEventListener('DOMContentLoaded', build);
})();
