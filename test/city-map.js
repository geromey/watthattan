// À exécuter dans la page du jeu, à l'adresse normale : vérifie l'ouverture du plan et le retour au vélo.
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), c = window.__fw.ctx, K = window.__watthattan, log = [], t0 = performance.now();
  const at = () => +((performance.now() - t0) / 1000).toFixed(1), h = () => Math.round(c.camera.position.y);
  for (const e of ['map.open', 'map.fly', 'map.pick']) c.bus.on(e, (d) => log.push([at(), e, d?.phase ?? '']));
  const st = (l) => log.push([at(), l, c.rider.state, h()]);
  const until = async (f, s) => { for (let i = 0; i < s * 4 && !f(); i++) await wait(250); };
  const key = (code) => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code, bubbles: true })); };
  st('depart');
  // faux vélo : seulement les boutons
  class Char extends EventTarget { emit(b) { this.value = new DataView(new Uint8Array(b).buffer); this.dispatchEvent(new Event('characteristicvaluechanged')); } async startNotifications() { return this; } async writeValueWithResponse(d) { const b = new Uint8Array(d.buffer)[0]; setTimeout(() => this.emit([0x80, b, 1]), 20); } }
  const data = new Char(), ctl = new Char(), keys = new Char(), gears = new Char(), dev = new EventTarget(); dev.name = 'KICKR TEST';
  dev.gatt = { connect: async () => ({ getPrimaryService: async () => ({ getCharacteristic: async (id) => (id === 0x2ad2 ? data : id === 0x2ad9 ? ctl : /^a026e03a/.test(id) ? gears : keys) }) }) };
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async () => dev } });
  [...document.querySelectorAll('#watthattan button')].find((b) => b.textContent === 'Connecter').click(); await wait(600); log.push([K.state.mode, K.state.message]);
  key('Enter'); await until(() => c.rider.state === 'riding', 25); await wait(1500); st('sur le velo');
  const long = async () => { keys.emit([2, 0, 0x81]); await wait(800); keys.emit([2, 0, 1]); };
  const low = h(); await long(); await until(() => h() > low + 200, 8); st('appui long : plan'); const up = h();
  await wait(6000); st("plan stable"); await long(); await until(() => c.rider.state === "riding" && h() < low + 20, 25); st('appui long : retour');
  delete navigator.bluetooth; return JSON.stringify({ ok: up > low + 200 && h() < low + 20, log });
})()
