// À exécuter dans la page du jeu, ouverte avec ?ride=1 : roule avec de fausses pédales Favero et de fausses manettes Zwift Play, sans home trainer.
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), W = window.__watthattan, out = { ok: {} }, c = window.__fw.ctx, rd = c.rider;
  const btn = (t) => [...document.querySelectorAll('#watthattan button')].find((b) => b.textContent === t), hud = () => document.getElementById('watthattan-compteur').innerText.replace(/\s+/g, ' ');
  const start = { x: rd.at.x, z: rd.at.z, yaw: rd.yaw }, kmh = () => +(rd.speed * 3.6).toFixed(1), pad = () => navigator.getGamepads()[0];
  class Char extends EventTarget { emit(b) { this.value = new DataView(new Uint8Array(b).buffer); this.dispatchEvent(new Event('characteristicvaluechanged')); } async startNotifications() { return this; } async writeValueWithoutResponse(d) { this.sent = new TextDecoder().decode(d); } }
  const fake = (name, chars) => { const d = new EventTarget(); d.name = name; d.gatt = { connects: 0, connect: async () => { d.gatt.connects++; return { getPrimaryService: async () => ({ getCharacteristic: async (id) => chars[typeof id === 'string' ? id.slice(0, 8) : id] }) }; } }; return d; };
  const pedal = new Char(), left = { '00000002': new Char(), '00000003': new Char(), '00000004': new Char() }, right = { '00000002': new Char(), '00000003': new Char(), '00000004': new Char() };
  const assioma = fake('ASSIOMA TEST', { 0x2a63: pedal }), queue = [assioma, fake('Zwift Play', left), fake('Zwift Play', right)]; const asked = [];
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async (o) => { asked.push(o); return queue.shift(); } } });
  // manettes d'abord : la direction doit marcher sans vélo
  const zero = W.power.connected;
  let watts = 200, turns = 0, time = 0;
  const beat = setInterval(() => { turns = (turns + 1) & 0xffff; time = (time + 683) & 0xffff; pedal.emit([0x23, 0, watts & 255, watts >> 8, 94, turns & 255, turns >> 8, time & 255, time >> 8]); }, 667); // 90 tr/min
  btn('Puissance').click(); await wait(300); btn('Zwift Play').click(); await wait(300); btn('Zwift Play').click(); await wait(7000);
  out.hud = hud(); out.ok.watts = !zero && /200 ?W/.test(out.hud) && /(89|90) ?tr/.test(out.hud); out.ok.avance = kmh() > 10;
  out.ok.salut = left['00000003'].sent === 'RideOn' && right['00000003'].sent === 'RideOn'; out.ok.kickrEcarte = asked[0].exclusionFilters[0].namePrefix === 'KICKR';
  out.ok.menu = /Puissance : ASSIOMA TEST/.test(document.getElementById('watthattan').textContent) && /2 manettes/.test(document.getElementById('watthattan').textContent);
  // Le bouton ⚙ ne doit pas recouvrir un bouton du jeu, comme « Pause ».
  const texts = [...document.querySelectorAll('button')], gear = texts.find((b) => b.textContent === '⚙').getBoundingClientRect();
  const others = texts.filter((b) => b.textContent !== '⚙' && !b.closest("#watthattan")).map((b) => ({ texte: b.textContent.trim().slice(0, 20), r: b.getBoundingClientRect() })).filter((b) => b.r.width);
  out.sousReglages = others.filter(({ r }) => r.left < gear.right && r.right > gear.left && r.top < gear.bottom && r.bottom > gear.top).map((b) => b.texte);
  const box = (r) => [r.left, r.top, r.right, r.bottom].map(Math.round);
  out.reglages = [box(gear), innerWidth, innerHeight]; out.boutonsDuJeu = others.map((b) => [b.texte, box(b.r)]); out.ok.reglagesDegages = others.some((b) => /pause/i.test(b.texte)) && !out.sousReglages.length;
  out.ok.enregistre = W.ride.duration > 3 && W.ride.points.at(-1)[6] === 200;
  // messages de l'ancien format : côté, quatre boutons, côté de la manette, marche, palette
  const zig = (n) => { const z = n < 0 ? -2 * n - 1 : 2 * n; return z > 127 ? [(z & 127) | 128, z >> 7] : [z]; };
  const msg = (side, on = [], paddle = 0) => [7, 8, side === 'R' ? 0 : 1, ...[2, 3, 4, 5, 6, 7].flatMap((f) => [f << 3, on.includes(f) ? 0 : 1]), 64, ...zig(paddle)];
  const send = (side, ...a) => (side === 'R' ? right : left)['00000002'].emit(msg(side, ...a));
  const turn = async (side, ...a) => { c.bus.send('jump', { ...start }); await wait(2500); const yaw = rd.yaw; send(side, ...a); await wait(700); const axis = pad().axes[0]; send(side); await wait(100); return { deg: +(Math.atan2(Math.sin(rd.yaw - yaw), Math.cos(rd.yaw - yaw)) * 57.3).toFixed(1), axis: +axis.toFixed(2), apres: pad().axes[0] }; };
  const PL = await turn('L', [], -100), PR = await turn('R', [], 100), half = await turn('R', [], 55), DL = await turn('L', [3]), DR = await turn('L', [4]);
  Object.assign(out, { PL, PR, half, DL, DR });
  out.ok.paletteGauche = PL.axis === -1 && PL.deg < -3 && PL.apres === 0; out.ok.paletteDroite = PR.axis === 1 && PR.deg > 3; out.ok.progressive = half.axis === 0.5;
  out.ok.croix = DL.axis === -1 && DL.deg < -3 && DR.axis === 1 && DR.deg > 3;
  const seen = []; for (const e of ['trick', 'bell', 'view']) c.bus.on(e, (d) => seen.push(e === 'trick' ? d.trick : e));
  const press = async (side, f) => { seen.length = 0; send(side, [f]); await wait(150); send(side); await wait(900); return [...seen]; };
  out.appuis = { A: await press('R', 4), coteDroit: await press('R', 6), Y: await press('R', 2), haut: await press('L', 2), Z: await press('R', 3), coteGauche: await press('L', 6) };
  out.ok.saut = out.appuis.A.includes('hop') && out.appuis.coteDroit.includes('hop'); out.ok.vue = out.appuis.Y.includes('view') && out.appuis.haut.includes('view'); out.ok.sonnette = out.appuis.Z.includes('bell') && out.appuis.coteGauche.includes('bell');
  const brake = async (side, value) => { c.bus.send('jump', { ...start }); await wait(3500); const v = kmh(); send(side, [], value); await wait(900); const w = kmh(); send(side); return [v, w]; };
  out.freins = [await brake('L', 100), await brake('R', -100)]; out.ok.freins = out.freins.every(([v, w]) => v > 5 && w < v * 0.6) && pad().buttons[6].value === 0;
  // pédales coupées : zéro watt, puis reprise automatique
  assioma.dispatchEvent(new Event('gattserverdisconnected')); await wait(300); await wait(4000); out.ok.reprise = asked.length === 3 && assioma.gatt.connects === 2 && W.power.watts === 200;
  clearInterval(beat); await wait(5000); out.ok.silence = W.state.watts === 0;
  delete navigator.bluetooth;
  return JSON.stringify(out);
})()
