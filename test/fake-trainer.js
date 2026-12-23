// À exécuter dans la page du jeu, ouverte avec ?ride=1 : remplace le Bluetooth par un faux home trainer, puis contrôle toute la chaîne.
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), K = window.__watthattan, out = { ok: {} };
  const t0 = performance.now();
  while (!window.__fw?.shown && performance.now() - t0 < 30000) await wait(300);
  const rd = window.__fw.ctx.rider, box = document.getElementById('watthattan');
  const btn = (t) => [...box.querySelectorAll('button')].find((b) => b.textContent === t);
  const start = { x: rd.at.x, z: rd.at.z, yaw: rd.yaw }; // rue libre, pour les essais de frein
  const kmh = () => +(rd.speed * 3.6).toFixed(1);
  // simulation
  K.settings.simWatts = 200; btn('Simuler').click(); await wait(9000);
  out.sim200 = { jeu: kmh(), cible: +(K.state.speed * 3.6).toFixed(1) }; out.ok.sim = Math.abs(out.sim200.jeu - out.sim200.cible) < 2 && out.sim200.jeu > 15;
  btn('Arrêter').click(); await wait(500); out.ok.arret = K.state.trigger === 0 && K.state.mode === 'off';
  // faux FTMS : drapeaux 0x0044 = vitesse, cadence, puissance
  let watts = 250; const writes = [];
  class Char extends EventTarget { emit(bytes) { this.value = new DataView(new Uint8Array(bytes).buffer); this.dispatchEvent(new Event('characteristicvaluechanged')); } async startNotifications() { return this; } async writeValueWithResponse(d) { const b = [...new Uint8Array(d.buffer)]; writes.push(b); setTimeout(() => this.emit([0x80, b[0], 1]), 20); } }
  const data = new Char(), ctl = new Char(), keys = new Char(), gears = new Char(), dev = new EventTarget(); dev.name = 'KICKR TEST';
  dev.gatt = { connect: async () => ({ getPrimaryService: async () => ({ getCharacteristic: async (id) => (id === 0x2ad2 ? data : id === 0x2ad9 ? ctl : /^a026e03a/.test(id) ? gears : keys) }) }) };
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async () => dev } });
  const beat = setInterval(() => data.emit([0x44, 0, 0, 0, 170, 0, watts & 255, watts >> 8]), 250);
  btn('Connecter').click(); await wait(800);
  out.lu = { watts: K.state.watts, cadence: K.state.cadence, message: K.state.message }; out.ok.lecture = K.state.watts === 250 && K.state.cadence === 85;
  // boutons : trames relevées sur le vrai vélo
  const pad = () => navigator.getGamepads()[0];
  await wait(4000);
  const turn = async (press, release) => { const yaw = rd.yaw; keys.emit(press); await wait(600); const text = box.innerText, axis = pad().axes[0]; keys.emit(release); await wait(100); return { deg: +(Math.atan2(Math.sin(rd.yaw - yaw), Math.cos(rd.yaw - yaw)) * 57.3).toFixed(1), axis, apres: pad().axes[0], text }; };
  const L = await turn([0x20, 0, 0x81], [0x20, 0, 0x01]); await wait(400); const R = await turn([0, 8, 0x81], [0, 8, 0x01]);
  out.virages = [L.deg, R.deg]; out.ok.gauche = L.axis === -1 && L.apres === 0 && L.deg < -3 && L.text.includes('· intérieur gauche'); out.ok.droite = R.axis === 1 && R.apres === 0 && R.deg > 3;
  await wait(400); const L2 = await turn([4, 0, 0x81], [4, 0, 1]); await wait(400); const R2 = await turn([0x80, 0, 0x81], [0x80, 0, 1]);
  out.viragesArriere = [L2.deg, R2.deg]; out.ok.arriereGauche = L2.axis === -1 && L2.deg < -3; out.ok.arriereDroit = R2.axis === 1 && R2.deg > 3;
  const bus = window.__fw.ctx.bus, seen = []; for (const e of ['trick', 'bell', 'view']) bus.on(e, (d) => seen.push(e === 'trick' ? d.trick : e));
  const press = async (id, ms) => { seen.length = 0; keys.emit([id & 255, id >> 8, 0x81]); await wait(ms); keys.emit([id & 255, id >> 8, 1]); await wait(700); return [...seen]; };
  const FL = 2, FR = 0x100; await wait(500);
  out.appuis = { sautCourt: await press(FR, 150), vueLong: await press(FR, 800), vueRetour: await press(FR, 800), sonnetteCourt: await press(FL, 150) };
  out.ok.saut = out.appuis.sautCourt.includes('hop'); out.ok.vue = out.appuis.vueLong.includes('view') && !out.appuis.vueLong.includes('hop'); out.ok.sonnette = out.appuis.sonnetteCourt.includes('bell');
  for (const [n, id] of [['freinGauche', 1], ['freinDroit', 0x40]]) { window.__fw.ctx.bus.send('jump', { ...start }); await wait(4000); const v = kmh(); keys.emit([id, 0, 0x81]); await wait(900); const w = kmh(); keys.emit([id, 0, 0x01]); out[n] = [v, w]; out.ok[n] = v > 5 && w < v * 0.6 && pad().buttons[6].value === 0; }
  keys.emit([0xff, 0x0f, 0x81, 1, 1, 0, 0, 3, 1, 1, 1, 0, 0, 0x83]); out.ok.etatComplet = pad().buttons[6].value > 0 && pad().axes[0] > 0; keys.emit([0xff, 0x0f, 1, 1, 1, 0, 0, 3, 1, 1, 1, 0, 0, 3]);
  window.__fw.ctx.bus.send('jump', { x: 2200.21, z: -8470.72, yaw: 2.07 }); await wait(9000);
  const grades = writes.filter((b) => b[0] === 0x11).map((b) => new DataView(new Uint8Array(b).buffer).getInt16(3, true) / 100);
  out.debut = writes.slice(0, 2); out.pentes = grades; out.ok.controle = writes[0]?.[0] === 0 && writes[1]?.[0] === 7; out.ok.pente = Math.max(...grades) > 4 && Math.max(...grades) < 15;
  out.enCote = kmh(); out.ok.avance = out.enCote > 5;
  clearInterval(beat); await wait(4000); out.ok.silence = K.state.watts === 0 && K.state.trigger === 0;
  dev.dispatchEvent(new Event('gattserverdisconnected')); await wait(400); out.ok.deconnexion = K.state.mode === 'off'; out.panneau = box.innerText;
  delete navigator.bluetooth;
  return JSON.stringify(out);
})()
