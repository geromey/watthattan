// Run in the game page, opened with ?ride=1: rides with fake Favero pedals and fake Zwift Play controllers, without a trainer.
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), W = window.__watthattan, out = { ok: {} }, c = window.__fw.ctx, rd = c.rider;
  const btn = (t) => [...document.querySelectorAll('#watthattan button')].find((b) => b.name === t), hud = () => document.getElementById('watthattan-hud').innerText.replace(/\s+/g, ' ');
  const start = { x: rd.at.x, z: rd.at.z, yaw: rd.yaw }, kmh = () => +(rd.speed * 3.6).toFixed(1), pad = () => navigator.getGamepads()[0];
  class Char extends EventTarget { emit(b) { this.value = new DataView(new Uint8Array(b).buffer); this.dispatchEvent(new Event('characteristicvaluechanged')); } async startNotifications() { return this; } async writeValueWithoutResponse(d) { this.sent = new TextDecoder().decode(d); } }
  const fake = (name, chars) => { const d = new EventTarget(); d.name = name; d.gatt = { connects: 0, connect: async () => { d.gatt.connects++; return { getPrimaryService: async () => ({ getCharacteristic: async (id) => chars[typeof id === 'string' ? id.slice(0, 8) : id] }) }; } }; return d; };
  const pedal = new Char(), left = { '00000002': new Char(), '00000003': new Char(), '00000004': new Char() }, right = { '00000002': new Char(), '00000003': new Char(), '00000004': new Char() };
  const assioma = fake('ASSIOMA TEST', { 0x2a63: pedal }), queue = [assioma, fake('Zwift Play', left), fake('Zwift Play', right)]; const asked = [];
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async (o) => { asked.push(o); return queue.shift(); } } });
  // steering must work without a bike
  const zero = W.power.connected;
  let watts = 200, turns = 0, time = 0;
  const beat = setInterval(() => { turns = (turns + 1) & 0xffff; time = (time + 683) & 0xffff; pedal.emit([0x23, 0, watts & 255, watts >> 8, 94, turns & 255, turns >> 8, time & 255, time >> 8]); }, 667); // 90 rpm
  btn('power').click(); await wait(300); btn('play').click(); await wait(300); btn('play').click(); await wait(7000);
  out.hud = hud(); out.ok.watts = !zero && /200 ?W/.test(out.hud) && /(89|90) ?rpm/.test(out.hud); out.ok.moving = kmh() > 10;
  out.ok.greeting = left['00000003'].sent === 'RideOn' && right['00000003'].sent === 'RideOn'; out.ok.kickrExcluded = asked[0].exclusionFilters[0].namePrefix === 'KICKR';
  out.ok.menu = /ASSIOMA TEST · 200 W/.test(document.getElementById('watthattan').textContent) && /2 controllers/.test(document.getElementById('watthattan').textContent);
  W.menu.toggle(); btn('buttons').click(); await wait(300); out.ok.buttonsPage = document.querySelectorAll('#watthattan select').length === 20 && document.querySelector('#watthattan .wh-keys').getBoundingClientRect().height > 200; W.menu.toggle();
  // The ⚙ button must not cover a game button, such as "Pause".
  W.menu.toggle(); await wait(400); const sign = document.querySelector('#watthattan-hud .wh-sign'), menuBox = document.getElementById('watthattan').getBoundingClientRect();
  out.ok.menuClear = [...sign.children].every((part) => { const r = part.getBoundingClientRect(); return r.bottom <= menuBox.top || r.right <= menuBox.left; }) && menuBox.height > 200 && menuBox.bottom <= innerHeight; W.menu.toggle();
  const texts = [...document.querySelectorAll('button')], gear = texts.find((b) => b.textContent === '⚙').getBoundingClientRect();
  const others = texts.filter((b) => b.textContent !== '⚙' && !b.closest("#watthattan")).map((b) => ({ text: b.textContent.trim().slice(0, 20), r: b.getBoundingClientRect() })).filter((b) => b.r.width);
  out.underSettings = others.filter(({ r }) => r.left < gear.right && r.right > gear.left && r.top < gear.bottom && r.bottom > gear.top).map((b) => b.text);
  const box = (r) => [r.left, r.top, r.right, r.bottom].map(Math.round);
  out.settings = [box(gear), innerWidth, innerHeight]; out.gameButtons = others.map((b) => [b.text, box(b.r)]); out.ok.settingsClear = others.some((b) => /pause/i.test(b.text)) && !out.underSettings.length;
  out.ok.recorded = W.ride.duration > 3 && W.ride.points.at(-1)[6] === 200;
  // old-format messages: side, four buttons, side button, power button, paddle
  const zig = (n) => { const z = n < 0 ? -2 * n - 1 : 2 * n; return z > 127 ? [(z & 127) | 128, z >> 7] : [z]; };
  const msg = (side, on = [], paddle = 0) => [7, 8, side === 'R' ? 0 : 1, ...[2, 3, 4, 5, 6, 7].flatMap((f) => [f << 3, on.includes(f) ? 0 : 1]), 64, ...zig(paddle)];
  const send = (side, ...a) => (side === 'R' ? right : left)['00000002'].emit(msg(side, ...a));
  const turn = async (side, ...a) => { c.bus.send('jump', { ...start }); await wait(2500); const yaw = rd.yaw; send(side, ...a); await wait(700); const axis = pad().axes[0]; send(side); await wait(100); return { deg: +(Math.atan2(Math.sin(rd.yaw - yaw), Math.cos(rd.yaw - yaw)) * 57.3).toFixed(1), axis: +axis.toFixed(2), after: pad().axes[0] }; };
  const PL = await turn('L', [], -100), PR = await turn('R', [], 100), half = await turn('R', [], 55), DL = await turn('L', [3]), DR = await turn('L', [4]);
  Object.assign(out, { PL, PR, half, DL, DR });
  out.ok.leftPaddle = PL.axis === -1 && PL.deg < -3 && PL.after === 0; out.ok.rightPaddle = PR.axis === 1 && PR.deg > 3; out.ok.gradual = half.axis === 0.5;
  out.ok.dpad = DL.axis === -1 && DL.deg < -3 && DR.axis === 1 && DR.deg > 3;
  const seen = []; for (const e of ['trick', 'bell', 'view']) c.bus.on(e, (d) => seen.push(e === 'trick' ? d.trick : e));
  const press = async (side, f) => { seen.length = 0; send(side, [f]); await wait(150); send(side); await wait(900); return [...seen]; };
  out.presses = { A: await press('R', 4), rightSide: await press('R', 6), Y: await press('R', 2), Z: await press('R', 3), leftSide: await press('L', 6) };
  out.ok.hop = out.presses.A.includes('hop') && out.presses.rightSide.includes('hop'); out.ok.view = out.presses.Y.includes('view'); out.ok.bell = out.presses.Z.includes('bell') && out.presses.leftSide.includes('bell');
  // Up held: looks up, then comes back. Then a button changed in the menu.
  const gaze = () => { const q = c.camera.quaternion; return 2 * (q.w * q.x - q.y * q.z); };
  const look = async (f) => { const before = gaze(); send('L', [f]); await wait(1600); const after = gaze(); send('L'); await wait(3500); return +(after - before).toFixed(2); };
  c.bus.send('jump', { ...start }); await wait(1500); out.looks = [await look(2), await look(5)]; out.ok.look = out.looks[0] > 0.15 && out.looks[1] < -0.15;
  const select = document.querySelector('#watthattan select[name="R.A press"]'), choose = (value) => { select.value = value; select.dispatchEvent(new Event('change')); };
  choose('bell'); out.remapped = await press('R', 4); choose('hop'); out.ok.remap = out.remapped.includes('bell') && !out.remapped.includes('hop') && JSON.parse(localStorage.getItem('watthattan')).buttons['R.A'][0] === 'hop';
  const brake = async (side, value) => { c.bus.send('jump', { ...start }); await wait(3500); const v = kmh(); send(side, [], value); await wait(900); const w = kmh(); send(side); return [v, w]; };
  out.brakes = [await brake('L', 100), await brake('R', -100)]; out.ok.brakes = out.brakes.every(([v, w]) => v > 5 && w < v * 0.6) && pad().buttons[6].value === 0;
  // pedals dropped: zero watts, then automatic reconnection
  assioma.dispatchEvent(new Event('gattserverdisconnected')); await wait(300); await wait(4000); out.ok.reconnected = asked.length === 3 && assioma.gatt.connects === 2 && W.power.watts === 200;
  clearInterval(beat); await wait(5000); out.ok.silent = W.state.watts === 0;
  delete navigator.bluetooth;
  return JSON.stringify(out);
})()
