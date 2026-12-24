// Run in the game page, opened with ?ride=1, on a PC with two screens. First run: rides with a fake
// trainer. After a real click on "Open map", second run: checks the map, finishes the ride and downloads
// the FIT file. Leaves the map open.
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), W = window.__watthattan, c = window.__fw.ctx;
  const out = window.__test ??= { ok: {} };
  const btn = (t) => [...document.querySelectorAll('#watthattan button')].find((b) => b.name === t);
  const fps = async (s) => { let n = 0, on = true; const f = () => { n++; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); await wait(s * 1000); on = false; return Math.round(n / s); };
  if (!window.__beat) {
    class Char extends EventTarget { emit(b) { this.value = new DataView(new Uint8Array(b).buffer); this.dispatchEvent(new Event('characteristicvaluechanged')); } async startNotifications() { return this; } async writeValueWithResponse(d) { const b = new Uint8Array(d.buffer)[0]; setTimeout(() => this.emit([0x80, b, 1]), 20); } }
    const data = new Char(), ctl = new Char(), keys = new Char(), gears = new Char(), dev = new EventTarget(); dev.name = 'KICKR TEST';
    dev.gatt = { connect: async () => ({ getPrimaryService: async () => ({ getCharacteristic: async (id) => (id === 0x2ad2 ? data : id === 0x2ad9 ? ctl : /^a026e03a/.test(id) ? gears : keys) }) }) };
    Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async (o) => (o.filters[0].services[0] === 0x180d ? belt : dev) } });
    // heart rate strap: alternates between 140 and 141 bpm
    const pulse = new Char(), belt = new EventTarget(); belt.name = 'HEART TEST'; let beats = 0;
    belt.gatt = { connect: async () => ({ getPrimaryService: async () => ({ getCharacteristic: async () => { out.heartConnections = (out.heartConnections ?? 0) + 1; return pulse; } }) }) };
    window.__belt = belt; setInterval(() => pulse.emit([0x06, 140 + (beats++ % 2)]), 1000);
    let watts = 0;
    window.__beat = setInterval(() => data.emit([0x44, 0, 0, 0, 170, 0, watts & 255, watts >> 8]), 250);
    btn('trainer').click(); btn('heart').click(); await wait(2500); out.ok.waits = W.ride.duration === 0;
    watts = 200; await wait(4000); out.fpsWithoutMap = await fps(4);
    // frames recorded on the real bike: full state (large chainring, 3rd sprocket), then the hardest gear
    const gear = () => document.getElementById('watthattan-hud').innerText;
    gears.emit([7, 0, 1, 2, 2, 13, 0, 0, 0, 0, 0, 0]); await wait(400); out.ok.gearPosition = gear().includes('2–3') && document.querySelector('#watthattan .wh-teeth').style.display === '';
    gears.emit([2, 0, 0x5a, 5]); await wait(300); out.ok.gearBrake = gear().includes('2–3'); // pressing the brake changes nothing
    Object.assign(W.settings, { rings: '50 34', cogs: '29 26 23 21 19 17 16 15 14 13 12 11 10' });
    gears.emit([1, 0, 1, 12, 2, 13]); await wait(400); out.ok.gearTeeth = gear().includes('50×10');
    out.ok.menuClosed = document.getElementById('watthattan').style.display === 'none';
    W.menu.toggle(); await wait(400); out.ok.menuOpen = btn('map').getBoundingClientRect().width > 0;
    return 'ready';
  }
  const screens = (await window.getScreenDetails()).screens.map((s) => [s.label, s.availLeft, s.availTop, s.availWidth, s.availHeight, s.isPrimary]);
  await wait(4000);
  const m = W.map, win = m.window; if (!win) return JSON.stringify({ map: 'closed', menu: document.getElementById('watthattan').innerText });
  out.screens = screens; out.game = [screenX, screenY]; out.map = win && [win.screenX, win.screenY, win.outerWidth, win.outerHeight];
  const on = (x, y) => screens.findIndex(([, l, t, w, h]) => x >= l - 10 && x < l + w && y >= t - 10 && y < t + h);
  out.ok.fullScreen = win.outerWidth >= win.screen.availWidth - 20 && win.outerHeight >= win.screen.availHeight - 20; out.ok.mapLoaded = m.view.map?.areTilesLoaded() === true && !!m.view.map.getSource('track');
  out.ok.otherScreen = !!win && on(screenX + 100, screenY + 100) !== on(win.screenX + 100, win.screenY + 100);
  const errors = []; m.view.map?.on('error', (e) => errors.push(String(e.error?.message ?? e)));
  const a = { ...m.view.me }; out.fpsWithMap = await fps(4); const b = { ...m.view.me };
  const course = Math.atan2(b.x - a.x, a.z - b.z), gap = Math.atan2(Math.sin(course - b.yaw), Math.cos(course - b.yaw)) * 57.3;
  out.position = W.toLatLon(b.x, b.z).map((v) => +v.toFixed(5)); out.altitude = +c.rider.at.y.toFixed(1); out.directionGap = +gap.toFixed(1);
  out.ok.direction = Math.abs(gap) < 20; out.ok.track = m.view.trail.flat().length > 5; out.ok.notPaused = !c.clock.paused;
  W.menu.toggle(); await wait(300);
  const hud = document.getElementById('watthattan-hud'), shown = hud.innerText.replace(/\s+/g, ' '); out.hud = shown;
  out.ok.speed = Math.abs(parseFloat(shown.match(/(\d+\.\d) ?km\/h/)[1]) - c.rider.speed * 3.6) < 2; out.ok.heart = /14[01] ?♥/.test(shown) && btn('heart').style.display === 'none' && /HEART TEST · 14[01] bpm/.test(document.getElementById('watthattan').textContent); out.ok.power = /200 ?W/.test(shown) && /85 ?rpm/.test(shown);
  const choose = async (value) => { btn(value).click(); await wait(400); };
  await choose('mi'); out.hudMiles = hud.innerText.replace(/\s+/g, ' ');
  out.ok.miles = Math.abs(parseFloat(out.hudMiles.match(/(\d+\.\d) ?mph/)[1]) - c.rider.speed * 2.23694) < 2 && /\d\.\d\d ?mi/.test(out.hudMiles) && /ft gain/.test(out.hudMiles); await choose('km');
  out.mapErrors = errors; out.ok.noError = !errors.length;
  out.ride = [W.ride.duration, Math.round(W.ride.distance)]; out.menu = document.getElementById('watthattan').innerText;
  out.ok.recorded = W.ride.duration > 14 && W.ride.distance > 30;
  btn('finish').click(); await wait(300); out.ok.newRide = W.ride.distance < 10 && W.ride.hasLast; out.file = W.ride.fileName;
  // strap dropped: dashes, then automatic reconnection
  window.__belt.dispatchEvent(new Event('gattserverdisconnected')); out.ok.heartLost = W.heart.bpm === null;
  clearInterval(window.__beat); await wait(5000); out.ok.heartBack = out.heartConnections === 2 && W.heart.bpm >= 140;
  out.menuEnd = document.getElementById('watthattan').innerText.split('\n').slice(0, 9);
  return JSON.stringify(out);
})()
