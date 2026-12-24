// Run in the game page, opened with ?ride=1: fake power pedals, then a fake bike, whose cranks turn at a known angle, compared with the avatar's on screen.
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), W = window.__watthattan, out = { ok: {} }, TAU = 2 * Math.PI, c = window.__fw.ctx;
  class Char extends EventTarget { emit(b) { this.value = new DataView(new Uint8Array(b).buffer); this.dispatchEvent(new Event('characteristicvaluechanged')); } async startNotifications() { return this; } async writeValueWithResponse(d) { const code = new Uint8Array(d.buffer)[0]; setTimeout(() => this.emit([0x80, code, 1]), 20); } }
  const data = new Char(), ctl = new Char(), power = new Char(), other = new Char(), dev = new EventTarget(), pedals = new EventTarget(); dev.name = 'KICKR TEST'; pedals.name = 'ASSIOMA TEST'; let wanted = pedals;
  dev.gatt = { connect: async () => ({ getPrimaryService: async () => ({ getCharacteristic: async (id) => ({ [0x2ad2]: data, [0x2ad9]: ctl })[id] ?? other }) }) };
  pedals.gatt = { connect: async () => ({ getPrimaryService: async () => ({ getCharacteristic: async () => power }) }) };
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async () => wanted } });
  const saved = structuredClone(W.settings);
  // The rider: angle since the start, and the sensor that counts a turn at an angle of its own
  let speaks = true, rpm = 90, watts = 180, real = 0, then = performance.now(), turns = 500, at = then; const SENSOR = 2.1, u16 = (v) => [v & 255, (v >> 8) & 255];
  const rider = () => { const now = performance.now(), step = ((rpm / 60) * TAU * (now - then)) / 1000, passed = Math.floor((real + step - SENSOR) / TAU) - Math.floor((real - SENSOR) / TAU); if (passed) { turns += passed; at = now - (((real + step - SENSOR) % TAU + TAU) % TAU) / ((rpm / 60) * TAU) * 1000; } real += step; then = now; return real; };
  const motion = setInterval(rider, 5), beat = setInterval(() => { rider(); const w = u16(watts), frame = [0x23, 0, ...w, 94, ...u16(turns), ...u16(Math.round(at * 1.024))]; data.emit([0x44, 0, 0, 0, ...u16(Math.round(rpm * 2)), ...w]); if (speaks) setTimeout(() => power.emit(frame), 30 + Math.random() * 60); }, 250);
  // What is drawn: the parts returned by the extension and the skeleton sent to the graphics card
  // Compared at the time the frame stands for, whatever the time taken to draw it
  let drawn = 0; const step = W.crank.step; W.crank.step = (dt, now, from) => { drawn = now; step(dt, now, from); };
  const parts = {}, move = W.crank.move; W.crank.move = (part, m) => { const shown = move(part, m); parts[part] = [...shown.elements]; return shown; };
  const skin = c.scene.children.find((o) => o.name === 'rider').children.find((o) => o.name === 'rider.hair').userData.bones, take = skin.take, find = (name) => skin.bones.findIndex((b) => b.name === name); let samples = null;
  const near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), dot = (a, i, b, j) => a[i] * b[j] + a[i + 1] * b[j + 1] + a[i + 2] * b[j + 2];
  skin.take = function () {
    const done = take.call(skin);
    if (samples && parts.crank) {
      const { frame, crank } = parts, angle = -Math.atan2(dot(crank, 4, frame, 8), dot(crank, 4, frame, 4));
      const gaps = [['pedalR', 'ball_r'], ['pedalL', 'ball_l']].map(([pedal, ball]) => { const d = [12, 13, 14].map((i) => parts[pedal][i] - frame[i]), e = skin.bones[find(ball)].matrixWorld.elements; return Math.hypot(...[0, 4, 8].map((k, i) => d[0] * frame[k] + d[1] * frame[k + 1] + d[2] * frame[k + 2] - e[12 + i])); });
      const legs = ['r', 'l'].map((s) => { const [a, b, f] = ['thigh_', 'calf_', 'foot_'].map((n) => skin.bones[find(n + s)].matrixWorld.elements.slice(12, 15)); return [Math.hypot(...a.map((v, i) => v - b[i])), Math.hypot(...b.map((v, i) => v - f[i]))]; }).flat();
      samples.push({ t: performance.now(), angle, real: rider() - (((rpm / 60) * TAU) / 1000) * (performance.now() - drawn), gap: Math.max(...gaps), legs });
    }
    return done;
  };
  const start = { x: c.rider.at.x, z: c.rider.at.z, yaw: c.rider.yaw }, clear = () => c.bus.send('jump', { ...start }); // clear street: no obstacle, no foot down
  const watch = async (ms) => {
    samples = []; await wait(ms); const list = samples; samples = null; let swept = 0, back = 0;
    for (let i = 1; i < list.length; i++) { const d = Math.atan2(Math.sin(list[i].angle - list[i - 1].angle), Math.cos(list[i].angle - list[i - 1].angle)); swept += d; back = Math.min(back, d); }
    const late = list.map((s) => (near(s.angle, s.real) * 180) / Math.PI), spread = list[0].legs.map((_, k) => Math.max(...list.map((s) => s.legs[k])) - Math.min(...list.map((s) => s.legs[k])));
    return { frames: list.length, rpm: +((swept / TAU) * 60000 / (list.at(-1).t - list[0].t)).toFixed(1), degrees: Math.round(Math.max(...late)), median: Math.round(late.sort((a, b) => a - b)[late.length >> 1]), slowest: Math.round(Math.max(...list.slice(1).map((s, i) => s.t - list[i].t))), gap: +Math.max(...list.map((s) => s.gap)).toFixed(3), back: +back.toFixed(4), stretch: +Math.max(...spread).toFixed(4) };
  };
  const good = (r, cadence) => Math.abs(r.rpm - cadence) < 3 && r.gap < 0.04 && r.back > -1e-3 && r.stretch < 0.003;
  // A frame longer than half a turn cannot be measured: wait for the game to settle after loading
  const frame = () => new Promise((r) => requestAnimationFrame(r)); for (let calm = 0, from = performance.now(), begun = from; calm < 2000 && from - begun < 20000;) { await frame(); const now = performance.now(); calm = now - from < 150 ? calm + now - from : 0; from = now; }
  await W.power.connect();
  await wait(7000); out.before = await watch(4000); out.ok.cadence = good(out.before, 90);
  while (near(rider(), Math.PI / 2) > 0.1) await wait(2);
  W.settings.buttons = { ...W.settings.buttons, 1: ['align', 'none'] }; W.press(1); W.release(1);
  await wait(3500); out.aligned = await watch(4000); out.ok.aligned = good(out.aligned, 90) && out.aligned.degrees < 25;
  clear(); rpm = 60; await wait(5000); out.slow = await watch(4000); out.ok.slow = good(out.slow, 60) && out.slow.degrees < 25;
  clear(); rpm = 100; await wait(5000); out.fast = await watch(4000); out.ok.fast = good(out.fast, 100) && out.fast.degrees < 25;
  rpm = 0; watts = 0; await wait(4500); out.stop = await watch(1000); out.ok.stop = Math.abs(out.stop.rpm) < 1;
  clear(); real -= 2; rpm = 80; watts = 180; await wait(7000); out.backwards = await watch(3000); out.ok.backwards = good(out.backwards, 80) && out.backwards.degrees < 25; // turned backwards during the stop
  speaks = false; const angle = W.settings.pedalAngle; wanted = dev; await W.trainer.connect(); clear(); await wait(5500); out.bike = await watch(3000); W.press(1); W.release(1); out.ok.bike = good(out.bike, 80) && W.settings.pedalAngle === angle; // cadence only
  clearInterval(beat); dev.dispatchEvent(new Event('gattserverdisconnected')); await wait(2500); out.ok.released = !W.crank.turned;
  clearInterval(motion); skin.take = take; W.crank.step = step; W.crank.move = move; Object.assign(W.settings, saved); if (!('pedalAngle' in saved)) delete W.settings.pedalAngle; W.save(); delete navigator.bluetooth;
  return JSON.stringify(out);
})()
