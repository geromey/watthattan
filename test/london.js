// Run in the London game: rides with a fake Kickr, then checks speed, cadence, buttons, brakes, city map and recording.
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), W = window.__watthattan, L = window.LDN, b = L.bike, out = { ok: {} }, { ok } = out, TAU = 2 * Math.PI;
  const btn = (name) => [...document.querySelectorAll('#watthattan button')].find((x) => x.name === name), hud = () => document.getElementById('watthattan-hud').innerText.replace(/\s+/g, ' ');
  const until = async (f, s) => { for (let i = 0; i < s * 20 && !f(); i++) await wait(50); return !!f(); };
  const writes = [];
  class Char extends EventTarget { emit(a) { this.value = new DataView(new Uint8Array(a).buffer); this.dispatchEvent(new Event('characteristicvaluechanged')); } async startNotifications() { return this; } async writeValueWithResponse(d) { const v = [...new Uint8Array(d.buffer)]; writes.push(v); setTimeout(() => this.emit([0x80, v[0], 1]), 20); } }
  const data = new Char(), ctl = new Char(), keys = new Char(), gears = new Char(), dev = new EventTarget(); dev.name = 'KICKR TEST';
  dev.gatt = { connect: async () => ({ getPrimaryService: async () => ({ getCharacteristic: async (id) => (id === 0x2ad2 ? data : id === 0x2ad9 ? ctl : /^a026e03a/.test(id) ? gears : keys) }) }) };
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async () => dev } });
  let watts = 0, rpm = 0;
  const beat = setInterval(() => data.emit([0x44, 0, 0, 0, (rpm * 2) & 255, (rpm * 2) >> 8, watts & 255, watts >> 8]), 250);
  const start = async (speed = 0) => { L.go(51.5025, -0.1262, 0); L.fly = null; await wait(100); b.v = W.state.speed = speed; }; // Whitehall, a clear street
  const send = (bit, on) => { const n = 1 << bit; keys.emit([n & 255, n >> 8, on ? 0x81 : 1]); }, press = async (bit, ms) => { send(bit, true); await wait(ms); send(bit, false); };
  W.settings.virtual = false;

  L.traffic.clear(); L.traffic.density = 0; // no car in the way
  await start(); btn('trainer').click(); await wait(800); ok.connected = W.state.message === 'KICKR TEST' && W.state.mode === 'trainer';
  await wait(700); ok.still = b.v === 0; // no watts, no motion

  // speed: that of the same bike on a flat road, computed here on its own
  watts = 200; rpm = 90; await until(() => W.state.watts === 200, 2); await start();
  let v = 0, t = performance.now(), gap = 0, frames = 0; const t0 = t, seen = [];
  await wait(1500); const c0 = b.crank; let turned = 0, before = b.crank; const c1 = performance.now();
  v = b.v; t = performance.now();
  while (performance.now() - t0 < 9500) {
    await new Promise(requestAnimationFrame); const now = performance.now(), n = 20; frames++;
    for (let i = 0; i < n; i++) v += ((200 / Math.max(v, 1.5) - 0.24 * v * v - 85 * 9.81 * 0.005) / 85) * ((now - t) / 1000 / n);
    t = now; gap = Math.max(gap, Math.abs(v - b.v)); turned += Math.atan2(Math.sin(b.crank - before), Math.cos(b.crank - before)); before = b.crank;
  }
  const secs = (performance.now() - c1) / 1000;
  out.speed = { game: +b.v.toFixed(2), expected: +v.toFixed(2), gap: +gap.toFixed(2) }; out.rpm = +((turned / TAU / secs) * 60).toFixed(1); out.fps = Math.round(frames / secs);
  ok.speed = b.v > 5 && gap < 0.35; ok.cadence = Math.abs(out.rpm - 90) < 2;
  out.hud = hud(); ok.hud = /90 rpm 200 W/.test(out.hud) && /0\.0 % slope/.test(out.hud);

  // buttons, with the default choices
  const turn = async (bit) => { await start(5); const yaw = b.yaw; await press(bit, 600); return +((b.yaw - yaw) * 57.3).toFixed(1); };
  out.turns = [await turn(5), await turn(11)]; ok.left = out.turns[0] < -3; ok.right = out.turns[1] > 3;
  await start(5); send(8, true); await wait(500); const up = b.camPitch; send(8, false); await wait(1800); const level = b.camPitch; send(7, true); await wait(500); const low = b.camPitch; send(7, false); out.looks = [up, level, low].map((x) => +x.toFixed(2));
  ok.look = up > 0.2 && Math.abs(level) < 0.1 && low < -0.2;
  await start(5); let high = 0; const watch = setInterval(() => { high = Math.max(high, b.y); }, 10); await press(1, 100); await wait(700); clearInterval(watch); out.hop = +high.toFixed(2); ok.hop = high > 0.3;
  const acts = [], { bell } = L.sound; L.sound.bell = function (...a) { acts.push('bell'); return bell.apply(this, a); };
  const view = b.view; await press(2, 800); await wait(100); ok.view = b.view !== view && !acts.length; await press(2, 800); await wait(100); ok.viewBack = b.view === view;
  await press(2, 100); await wait(200); ok.bell = acts.length === 1; delete L.sound.bell; if (L.sound.bell !== bell) L.sound.bell = bell;

  // coasting without watts slows down gently, then stops without creeping; brakes: harder as they are held
  await start(6); watts = 0; rpm = 0; await until(() => W.state.watts === 0, 2); const c = b.v; await wait(1500); out.coasting = [+c.toFixed(2), +b.v.toFixed(2)]; ok.coasting = c - b.v > 0.4 && c - b.v < 1;
  await start(0.83); const slow = performance.now(); ok.stops = await until(() => b.v === 0, 5); out.stop = +((performance.now() - slow) / 1000).toFixed(1); ok.stops &&= out.stop > 0.4 && out.stop < 1.5; // from 3 km/h
  await start(6); send(0, true); await wait(250); const soft = b.v; await wait(1000); const hard = b.v; send(0, false); out.brake = [+soft.toFixed(2), +hard.toFixed(2)]; ok.brake = soft < 5.9 && soft > 3 && hard < 0.3 && hard >= 0;
  send(6, true); await wait(2600); const back = b.v; send(6, false); await wait(900); out.reverse = [+back.toFixed(2), +b.v.toFixed(2)]; ok.reverse = back < -0.5 && Math.abs(b.v) < 0.05;
  // a car stops the bike: it must not get its speed back without pedaling
  await start(6); await wait(150); b.v *= 0.3; await wait(600); out.hit = +b.v.toFixed(2); ok.hit = b.v < 1.9;
  // wall: straight into the nearest one, at speed; the ride must not go through nor bounce for ever
  watts = 200; rpm = 90; await until(() => W.state.watts === 200, 2); await start(6); b.yaw += Math.PI / 2; let bump = 0, last = b.v; const p0 = { x: b.pos.x, z: b.pos.z };
  for (const end = performance.now() + 5000; performance.now() < end;) { await new Promise(requestAnimationFrame); bump = Math.max(bump, last - b.v); last = b.v; } out.wall = { bump: +bump.toFixed(2), speed: +b.v.toFixed(2), metres: +Math.hypot(b.pos.x - p0.x, b.pos.z - p0.z).toFixed(1) }; ok.wall = bump > 2.5;

  // city map and back, with the bike's button only
  await start(3); const long = () => press(1, 800); await long(); ok.map = await until(() => L.mode === 'aloft', 3); await wait(2000); const waiting = b.v; await long(); ok.mapBack = await until(() => L.mode === 'ride', 3); out.aloft = +waiting.toFixed(2);
  // position and recording
  await start(); await wait(1500); const [lat, lon] = W.toLatLon(b.pos.x, b.pos.z); out.at = [lat, lon]; ok.place = Math.abs(lat - 51.5025) < 0.0004 && Math.abs(lon + 0.1262) < 0.0004;
  W.ride.finish(); await wait(3500); ok.recorded = W.ride.duration >= 2 && W.ride.points.at(-1)[6] === 200; W.ride.finish(); ok.fit = String.fromCharCode(...W.ride.fit().subarray(8, 12)) === '.FIT';
  ok.commands = writes[0][0] === 0 && writes[1][0] === 7 && writes.filter((x) => x[0] === 0x11).every((x) => x[3] === 0 && x[4] === 0);
  // nothing of the game under the ⚙ button, nor under the sign
  const rect = (e) => e.getBoundingClientRect(), hits = (p, q) => p.left < q.right && p.right > q.left && p.top < q.bottom && p.bottom > q.top;
  await wait(1500); const gear = rect(document.querySelector('#watthattan-hud button')), sign = rect(document.querySelector('#watthattan-hud .wh-middle')), top = [...document.querySelectorAll('#ui .top button')].map(rect), toast = document.querySelector('#ui .toast');
  ok.gearClear = top.length > 0 && top.every((r) => !hits(r, gear)); ok.toastClear = !!toast && toast.getBoundingClientRect().top >= sign.bottom; ok.signClear = top.every((r) => !hits(r, sign));
  // stop, then disconnection: the keyboard rides again
  dev.dispatchEvent(new Event('gattserverdisconnected')); clearInterval(beat); await start(); L.K.go = true; await wait(1200); L.K.go = false; ok.keyboard = b.v > 2 && W.state.mode === 'off';
  delete navigator.bluetooth; W.menu.show(true); out.failed = Object.keys(ok).filter((k) => !ok[k]);
  return JSON.stringify(out);
})()
