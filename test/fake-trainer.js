// Run in the game page, opened with ?ride=1: replaces Bluetooth with a fake trainer, then checks the whole chain.
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), K = window.__watthattan, out = { ok: {} };
  const t0 = performance.now();
  while (!window.__fw?.shown && performance.now() - t0 < 30000) await wait(300);
  const rd = window.__fw.ctx.rider, box = document.getElementById('watthattan');
  const btn = (t) => [...box.querySelectorAll('button')].find((b) => b.name === t);
  const start = { x: rd.at.x, z: rd.at.z, yaw: rd.yaw }; // clear street, for the brake tests
  const kmh = () => +(rd.speed * 3.6).toFixed(1);
  K.settings.virtual = false; // simulation
  K.settings.simWatts = 200; btn('simulate').click(); await wait(9000);
  out.sim200 = { game: kmh(), target: +(K.state.speed * 3.6).toFixed(1) }; out.ok.sim = Math.abs(out.sim200.game - out.sim200.target) < 2 && out.sim200.game > 15;
  btn('simulate').click(); await wait(500); out.ok.stop = K.state.trigger === 0 && K.state.mode === 'off';
  // fake FTMS: flags 0x0044 = speed, cadence, power
  let watts = 250; const writes = [];
  class Char extends EventTarget { emit(bytes) { this.value = new DataView(new Uint8Array(bytes).buffer); this.dispatchEvent(new Event('characteristicvaluechanged')); } async startNotifications() { return this; } async writeValueWithResponse(d) { const b = [...new Uint8Array(d.buffer)]; writes.push(b); setTimeout(() => this.emit([0x80, b[0], 1]), 20); } }
  const data = new Char(), ctl = new Char(), keys = new Char(), gears = new Char(), dev = new EventTarget(); dev.name = 'KICKR TEST';
  dev.gatt = { connect: async () => ({ getPrimaryService: async () => ({ getCharacteristic: async (id) => (id === 0x2ad2 ? data : id === 0x2ad9 ? ctl : /^a026e03a/.test(id) ? gears : keys) }) }) };
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async () => dev } });
  const beat = setInterval(() => data.emit([0x44, 0, 0, 0, 170, 0, watts & 255, watts >> 8]), 250);
  btn('trainer').click(); await wait(800);
  out.received = { watts: K.state.watts, cadence: K.state.cadence, message: K.state.message }; out.ok.reading = K.state.watts === 250 && K.state.cadence === 85;
  // buttons: frames recorded on the real bike
  const pad = () => navigator.getGamepads()[0];
  await wait(4000);
  const turn = async (press, release) => { const yaw = rd.yaw; keys.emit(press); await wait(600); const text = box.innerText, axis = pad().axes[0]; keys.emit(release); await wait(100); return { deg: +(Math.atan2(Math.sin(rd.yaw - yaw), Math.cos(rd.yaw - yaw)) * 57.3).toFixed(1), axis, after: pad().axes[0], text }; };
  const L = await turn([0x20, 0, 0x81], [0x20, 0, 0x01]); await wait(400); const R = await turn([0, 8, 0x81], [0, 8, 0x01]);
  out.turns = [L.deg, R.deg]; out.ok.left = L.axis === -1 && L.after === 0 && L.deg < -3 && L.text.includes('· inner left'); out.ok.right = R.axis === 1 && R.after === 0 && R.deg > 3;
  const look = async (press, release) => { keys.emit(press); await wait(600); const axis = pad().axes[3]; keys.emit(release); await wait(100); return [axis, pad().axes[3]]; };
  await wait(400); out.looks = [await look([0, 1, 0x81], [0, 1, 1]), await look([0x80, 0, 0x81], [0x80, 0, 1])];
  out.ok.lookUp = out.looks[0][0] < -0.4 && out.looks[0][1] === 0; out.ok.lookDown = out.looks[1][0] > 0.4 && out.looks[1][1] === 0;
  const bus = window.__fw.ctx.bus, seen = []; for (const e of ['trick', 'bell', 'view']) bus.on(e, (d) => seen.push(e === 'trick' ? d.trick : e));
  const press = async (id, ms) => { seen.length = 0; keys.emit([id & 255, id >> 8, 0x81]); await wait(ms); keys.emit([id & 255, id >> 8, 1]); await wait(700); return [...seen]; };
  const FL = 2, RL = 4; await wait(500);
  out.presses = { hopShort: await press(FL, 150), viewLong: await press(RL, 800), viewBack: await press(RL, 800), bellShort: await press(RL, 150) };
  out.ok.hop = out.presses.hopShort.includes('hop'); out.ok.view = out.presses.viewLong.includes('view') && !out.presses.viewLong.includes('bell'); out.ok.bell = out.presses.bellShort.includes('bell');
  for (const [n, id] of [['leftBrake', 1], ['rightBrake', 0x40]]) { window.__fw.ctx.bus.send('jump', { ...start }); await wait(4000); const v = kmh(); keys.emit([id, 0, 0x81]); await wait(900); const w = kmh(); keys.emit([id, 0, 0x01]); out[n] = [v, w]; out.ok[n] = v > 5 && w < v * 0.6 && pad().buttons[6].value === 0; }
  keys.emit([0xff, 0x0f, 0x81, 1, 1, 0, 0, 3, 1, 1, 1, 0, 0, 0x83]); out.ok.fullState = pad().buttons[6].value > 0 && pad().axes[0] > 0; keys.emit([0xff, 0x0f, 1, 1, 1, 0, 0, 3, 1, 1, 1, 0, 0, 3]);
  window.__fw.ctx.bus.send('jump', { x: 2200.21, z: -8470.72, yaw: 2.07 }); await wait(9000);
  const grades = writes.filter((b) => b[0] === 0x11).map((b) => new DataView(new Uint8Array(b).buffer).getInt16(3, true) / 100);
  out.start = writes.slice(0, 2); out.slopes = grades; out.ok.control = writes[0]?.[0] === 0 && writes[1]?.[0] === 7; out.ok.slope = Math.max(...grades) > 4 && Math.max(...grades) < 15;
  out.uphill = kmh(); out.ok.moving = out.uphill > 5;
  clearInterval(beat); await wait(4000); out.ok.silent = K.state.watts === 0 && K.state.trigger === 0;
  dev.dispatchEvent(new Event('gattserverdisconnected')); await wait(400); out.ok.disconnect = K.state.mode === 'off'; out.menu = box.innerText;
  // plain FTMS trainer, without Wahoo's channel: resistance works, no gear anywhere, no warning
  const gearShown = () => document.querySelector('#watthattan-hud .wh-bars').parentElement.style.display !== 'none';
  const plain = new EventTarget(); plain.name = 'TRAINER TEST'; writes.length = 0;
  plain.gatt = { connect: async () => ({ getPrimaryService: async (id) => { if (id !== 0x1826) throw new Error('no such service'); return { getCharacteristic: async (c) => (c === 0x2ad2 ? data : ctl) }; } }) };
  navigator.bluetooth.requestDevice = async () => plain; btn('trainer').click(); await wait(1500);
  out.plain = { message: K.state.message, dot: box.querySelector('.wh-stop').dataset.state, commands: writes.map((b) => b[0]), gear: gearShown() };
  out.ok.plainTrainer = out.plain.message === 'TRAINER TEST' && out.plain.dot === 'on' && out.plain.commands.includes(0x11) && !out.plain.gear;
  // virtual shifting: the switch, then Up and Down of a Zwift Play, change the slope sent; the trainer's own air drag is turned off
  const commands = () => writes.filter((b) => b[0] === 0x11), last = () => { const b = commands().at(-1); return { slope: new DataView(new Uint8Array(b).buffer).getInt16(3, true) / 100, air: b[6] }; };
  const tap = async (id, times) => { for (let i = 0; i < times; i++) { K.press(id); await wait(60); K.release(id); await wait(60); } }, gearNumber = () => document.querySelector('#watthattan-hud .wh-bars').parentElement.innerText.trim().split(/\s/)[0];
  window.__fw.ctx.bus.send('jump', { ...start }); await wait(2500); const without = last(); btn('virtual').click(); await wait(1500); const middle = last(), shown = [gearShown(), gearNumber()];
  await tap('L.up', 12); await wait(900); const hard = last(), top = gearNumber(); await tap('L.down', 23); await wait(900); const easy = last(), bottom = gearNumber();
  btn('virtual').click(); await wait(1200); const off = last();
  out.virtual = { without, middle, hard, easy, off, shown, top, bottom };
  out.ok.virtualShown = shown[0] && shown[1] === '12' && top === '24' && bottom === '1' && !gearShown();
  out.ok.virtualResistance = hard.slope > middle.slope + 0.3 && middle.slope > easy.slope + 0.1 && hard.air === 0 && easy.air === 0; out.ok.virtualOff = without.air === 24 && off.air === 24;
  plain.dispatchEvent(new Event('gattserverdisconnected'));
  delete navigator.bluetooth;
  return JSON.stringify(out);
})()
