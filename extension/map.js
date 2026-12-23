// Carte de New York dans une seconde fenêtre, placée sur l'autre écran : position, direction et tracé.
(() => {
  'use strict';
  const W = window.__watthattan;
  // Affichage : MapLibre, version figée et contrôlée par son empreinte. Fond de carte : OpenFreeMap, gratuit et sans clé.
  const LIB = 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl';
  const JS_HASH = 'sha384-X6kbdejl82fAIaiA17OIV7LfhWyT6rQvwuUjE6h1+vcrMM+DMjVkzy6lgHDrNksF';
  const CSS_HASH = 'sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK';
  const STYLE = 'https://tiles.openfreemap.org/styles/bright';
  const FRAME = 100, REDRAW = 1000; // ms entre deux mises à jour de la position, puis du tracé
  const TRAIL = 4, JUMP = 60; // m : distance entre deux points du tracé ; au-delà, changement de station
  const trail = [[]]; // morceaux de tracé, en [longitude, latitude]
  let win = null, map = null, arrow = null, recenter = null, follow = true, last = null, me = null;
  let drawnAt = 0, drawn = 0, count = 0; // tracé affiché
  let busyUntil = 0; // la souris agit sur la carte : ne pas la recentrer

  const lonLat = (x, z) => W.toLatLon(x, z).reverse();
  const local = (value) => win.JSON.parse(JSON.stringify(value)); // MapLibre refuse les objets créés dans une autre fenêtre
  const line = () => local({ type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: trail.filter((part) => part.length > 1) } });

  // À appeler à chaque image du jeu, même carte fermée : le tracé reste complet.
  function moveTo(x, z, yaw) {
    me = { x, z, yaw };
    const step = last ? Math.hypot(x - last[0], z - last[1]) : Infinity;
    if (step < TRAIL) return;
    if (last && step > JUMP) trail.push([]);
    trail.at(-1).push(lonLat(x, z));
    last = [x, z];
    count++;
  }

  function update() {
    if (!map || win.closed) return;
    recenter.hidden = follow;
    const now = performance.now(), source = map.getSource('trace');
    if (source && count !== drawn && now - drawnAt >= REDRAW) { source.setData(line()); drawn = count; drawnAt = now; }
    if (!me) return;
    const here = lonLat(me.x, me.z);
    arrow.setLngLat(here).setRotation((me.yaw * 180) / Math.PI).addTo(map); // 0 = nord, sens horaire
    if (follow && now >= busyUntil && !map.isZooming()) map.jumpTo({ center: here });
  }

  // Remplit la fenêtre. Se termine quand la carte est prête à suivre le vélo.
  async function build() {
    const d = win.document;
    d.title = 'WattHattan — carte';
    d.body.replaceChildren();
    d.body.style.cssText = 'margin:0;overflow:hidden;background:#e8e6e0;font:16px/1.5 system-ui,sans-serif';
    const add = (parent, tag, props, style = '') => { const e = Object.assign(d.createElement(tag), props); e.style.cssText = style; parent.append(e); return e; };
    const info = add(d.body, 'p', { textContent: 'Chargement de la carte…' }, 'padding:20px');
    const load = (tag, props) => new Promise((resolve, reject) => add(d.head, tag, { ...props, crossOrigin: 'anonymous', onload: resolve, onerror: () => reject(new Error('carte injoignable')) }));
    try {
      if (!win.maplibregl) await Promise.all([load('link', { rel: 'stylesheet', href: `${LIB}.css`, integrity: CSS_HASH }), load('script', { src: `${LIB}.js`, integrity: JS_HASH })]);
    } catch (error) {
      info.textContent = 'Carte injoignable. Vérifie la connexion Internet, puis ferme cette fenêtre et clique encore sur Carte.';
      throw error;
    }
    const box = add(d.body, 'div', {}, 'position:fixed;inset:0');
    const { Map, Marker, NavigationControl, FullscreenControl } = win.maplibregl;
    map = new Map({
      container: box, style: STYLE, center: me ? lonLat(me.x, me.z) : [-73.984, 40.7549], zoom: 15.5, minZoom: 10, maxZoom: 19,
      dragRotate: false, pitchWithRotate: false, touchPitch: false, doubleClickZoom: false, keyboard: false, attributionControl: { compact: false },
    });
    map.touchZoomRotate.disableRotation();
    map.scrollZoom.enable({ around: 'center' });
    box.addEventListener('pointerdown', () => { busyUntil = Infinity; }, true);
    for (const type of ['pointerup', 'pointercancel']) win.addEventListener(type, () => { busyUntil = 0; }, true);
    box.addEventListener('wheel', () => { busyUntil = performance.now() + 400; }, { capture: true, passive: true });
    map.addControl(new NavigationControl({ showCompass: false })).addControl(new FullscreenControl({ container: d.documentElement }));
    map.on('dragstart', () => { follow = false; });
    map.on('load', () => {
      info.remove();
      map.addSource('trace', local({ type: 'geojson', data: line() }));
      map.addLayer(local({ id: 'trace', type: 'line', source: 'trace', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#d400ff', 'line-width': 6, 'line-opacity': 0.65 } }));
    });
    const sign = add(box, 'div', { innerHTML: '<svg width="40" height="46" viewBox="-20 -23 40 46"><path d="M0-20 14 16 0 8-14 16z" fill="#0a5cff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>' });
    arrow = new Marker({ element: sign, rotationAlignment: 'map' });
    recenter = add(d.body, 'button', { textContent: 'Recentrer', type: 'button', hidden: true, onclick: () => { follow = true; recenter.blur(); update(); } },
      'position:fixed;bottom:40px;left:50%;transform:translateX(-50%);padding:10px 20px;border:0;border-radius:10px;background:#fff;color:#111;font:600 18px system-ui,sans-serif;box-shadow:0 1px 5px #0006;cursor:pointer');
    // Les touches du jeu restent actives quand la carte a le focus.
    for (const type of ['keydown', 'keyup']) win.addEventListener(type, ({ code, key, repeat }) => { if (!/^F\d+$|^Escape$/.test(code)) window.dispatchEvent(new KeyboardEvent(type, { code, key, repeat, bubbles: true, cancelable: true })); });
  }

  // L'autre écran, s'il existe et si Chrome a l'autorisation « gestion des fenêtres ».
  async function otherScreen() {
    if (!window.getScreenDetails || !window.screen.isExtended) return null;
    const { screens, currentScreen } = await window.getScreenDetails();
    return screens.find((s) => s !== currentScreen) ?? null;
  }

  // Ouvre la carte ou la remet au premier plan. Renvoie un message pour le panneau, vide si tout va bien.
  async function open() {
    if (win && !win.closed && map) { win.focus(); return ''; }
    let target = null, note = '';
    try { target = await otherScreen(); } catch { note = 'Carte à déplacer à la main : Chrome n’a pas l’autorisation de gérer les fenêtres'; }
    const [x, y, w, h] = target ? [target.availLeft, target.availTop, target.availWidth, target.availHeight] : [window.screenX + 60, window.screenY + 60, 900, 700];
    map = null;
    win = window.open('about:blank', 'watthattan-carte', `popup,left=${x},top=${y},width=${w},height=${h}`);
    if (!win) return 'Clique encore sur Carte'; // le clic a expiré pendant la demande d'autorisation
    if (target) { win.moveTo(x, y); win.resizeTo(w, h); } // Chrome limite la taille à l'ouverture
    follow = true;
    busyUntil = 0;
    try { await build(); } catch (error) { return `Échec : ${error.message}`; }
    return note;
  }

  setInterval(update, FRAME);
  addEventListener('pagehide', () => win?.close());
  W.map = { open, moveTo, get window() { return win; }, get view() { return { map, follow, me, trail }; } };
})();
