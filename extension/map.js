// Map of the city in a second window, placed on the other screen: position, direction and track.
(() => {
  'use strict';
  const W = window.__watthattan;
  // Rendering: MapLibre, pinned version checked by its hash. Base map: OpenFreeMap, free and keyless.
  // Two servers for the same files: Chrome keeps a stuck connection for 30 s, so asking the same one again is useless.
  const LIBS = ['https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl', 'https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl'];
  const JS_HASH = 'sha384-X6kbdejl82fAIaiA17OIV7LfhWyT6rQvwuUjE6h1+vcrMM+DMjVkzy6lgHDrNksF';
  const CSS_HASH = 'sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK';
  const STYLE = 'https://tiles.openfreemap.org/styles/bright';
  const FRAME = 100, REDRAW = 1000; // ms between two updates of the position, then of the track
  const TRAIL = 4, JUMP = 60; // m: distance between two track points; beyond JUMP, the rider changed station
  const trail = [[]]; // track pieces, as [longitude, latitude]
  const PATIENCE = 8000, PAUSE = 2000, TRIES = 3; // ms: longest wait for the library, then rest before asking again; tries in all
  let win = null, map = null, arrow = null, recenter = null, follow = true, last = null, me = null;
  let drawnAt = 0, drawn = 0, count = 0; // track on display
  let built = null, builds = 0, ready = false; // document of the last map built, and count: a newer one stops the older
  let busyUntil = 0; // the mouse is acting on the map: do not recenter it

  const lonLat = (x, z) => W.toLatLon(x, z).reverse();
  const local = (value) => win.JSON.parse(JSON.stringify(value)); // MapLibre rejects objects created in another window
  const line = () => local({ type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: trail.filter((part) => part.length > 1) } });

  // Call on every game frame, even with the map closed: the track stays complete.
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
    if (win && !win.closed && built && win.document !== built) build().catch((error) => console.warn('WattHattan:', error.message)); // Chrome emptied the window
    if (!map || win.closed) return;
    recenter.hidden = follow;
    const now = performance.now(), source = map.getSource('track');
    if (source && count !== drawn && now - drawnAt >= REDRAW) { source.setData(line()); drawn = count; drawnAt = now; }
    if (!me) return;
    const here = lonLat(me.x, me.z);
    arrow.setLngLat(here).setRotation((me.yaw * 180) / Math.PI).addTo(map); // 0 = north, clockwise
    if (follow && now >= busyUntil && !map.isZooming()) map.jumpTo({ center: here });
  }

  // Fills the window. Resolves when the map is ready to follow the bike.
  async function build() {
    const d = built = win.document, turn = ++builds, over = () => turn !== builds || win.closed || win.document !== d;
    map = null; ready = false;
    d.title = 'WattHattan — map';
    d.body.replaceChildren();
    d.body.style.cssText = 'margin:0;overflow:hidden;background:#e8e6e0;font:16px/1.5 system-ui,sans-serif';
    const add = (parent, tag, props, style = '') => { const e = Object.assign(d.createElement(tag), props); e.style.cssText = style; parent.append(e); return e; };
    const info = add(d.body, 'p', { textContent: 'Loading map…' }, 'position:fixed;inset:0;z-index:1;display:grid;place-content:center;margin:0;padding:1em;text-align:center;font-size:28px;color:#111;pointer-events:none');
    const load = (tag, props) => new Promise((resolve, reject) => add(d.head, tag, { ...props, crossOrigin: 'anonymous', onload: resolve, onerror: () => reject(new Error('map unreachable')) }));
    // A download may hang without any error: do not wait for it for ever.
    const library = (address) => Promise.race([
      Promise.all([load('link', { rel: 'stylesheet', href: `${address}.css`, integrity: CSS_HASH }), load('script', { src: `${address}.js`, integrity: JS_HASH })]),
      new Promise((_, reject) => setTimeout(() => reject(new Error('the map does not answer')), PATIENCE)),
    ]);
    for (let n = 1; ; n++) {
      try { await library(LIBS[(n - 1) % LIBS.length]); break; } catch (error) {
        if (over()) return;
        d.head.querySelectorAll('link, script').forEach((e) => e.remove());
        if (n === TRIES) {
          info.textContent = 'Map unreachable. Check the Internet connection, then click Open map again.';
          throw error;
        }
        info.textContent = `Loading map… (try ${n + 1} of ${TRIES})`;
        await new Promise((resolve) => setTimeout(resolve, PAUSE));
        if (over()) return;
      }
    }
    if (over()) return;
    setTimeout(() => { if (!over() && info.isConnected) info.textContent = 'The map is slow to load. Check the Internet connection, or click Open map again.'; }, 2 * PATIENCE);
    const box = add(d.body, 'div', {}, 'position:fixed;inset:0');
    const { Map, Marker, NavigationControl, FullscreenControl } = win.maplibregl;
    map = new Map({
      container: box, style: STYLE, center: me ? lonLat(me.x, me.z) : W.game.center, zoom: 15.5, minZoom: 10, maxZoom: 19,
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
      info.remove(); ready = true;
      map.addSource('track', local({ type: 'geojson', data: line() }));
      map.addLayer(local({ id: 'track', type: 'line', source: 'track', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#d400ff', 'line-width': 6, 'line-opacity': 0.65 } }));
    });
    const sign = add(box, 'div', { innerHTML: '<svg width="40" height="46" viewBox="-20 -23 40 46"><path d="M0-20 14 16 0 8-14 16z" fill="#0a5cff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>' });
    arrow = new Marker({ element: sign, rotationAlignment: 'map' });
    recenter = add(d.body, 'button', { textContent: 'Recenter', type: 'button', hidden: true, onclick: () => { follow = true; recenter.blur(); update(); } },
      'position:fixed;bottom:40px;left:50%;transform:translateX(-50%);padding:10px 20px;border:0;border-radius:10px;background:#fff;color:#111;font:600 18px system-ui,sans-serif;box-shadow:0 1px 5px #0006;cursor:pointer');
    // The game keys keep working while the map has focus.
    for (const type of ['keydown', 'keyup']) win.addEventListener(type, ({ code, key, repeat }) => { if (!over() && !/^F\d+$|^Escape$/.test(code)) window.dispatchEvent(new KeyboardEvent(type, { code, key, repeat, bubbles: true, cancelable: true })); });
  }

  // The other screen, if there is one and Chrome has the "window management" permission.
  async function otherScreen() {
    if (!window.getScreenDetails || !window.screen.isExtended) return null;
    const { screens, currentScreen } = await window.getScreenDetails();
    return screens.find((s) => s !== currentScreen) ?? null;
  }

  // Opens the map or brings it back to the front. Returns a message for the menu, empty if all went well.
  async function open() {
    if (win && !win.closed && ready) { win.focus(); return ''; }
    let target = null, note = '';
    try { target = await otherScreen(); } catch { note = 'Move the map by hand: Chrome is not allowed to manage windows'; }
    const [x, y, w, h] = target ? [target.availLeft, target.availTop, target.availWidth, target.availHeight] : [window.screenX + 60, window.screenY + 60, 900, 700];
    map = null;
    win = window.open('about:blank', 'watthattan-map', `popup,left=${x},top=${y},width=${w},height=${h}`);
    if (!win) return 'Click Open map again'; // the click expired during the permission request
    if (target) { win.moveTo(x, y); win.resizeTo(w, h); } // Chrome limits the size on opening
    follow = true;
    busyUntil = 0;
    try { await build(); } catch (error) { return `Failed: ${error.message}`; }
    return note;
  }

  setInterval(update, FRAME);
  addEventListener('pagehide', () => win?.close());
  W.map = { open, moveTo, get window() { return win; }, get view() { return { map, follow, me, trail }; } };
})();
