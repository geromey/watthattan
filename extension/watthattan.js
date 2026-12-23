// Relie un home trainer FTMS à Bike Around NYC : watts -> manette simulée, pente -> résistance.
(() => {
  'use strict';
  const W = window.__watthattan; // rempli par les autres fichiers de l'extension
  const FTMS = 0x1826, BIKE_DATA = 0x2ad2, CONTROL = 0x2ad9;
  // Boutons du Kickr Bike Shift : canal propre à Wahoo, relevé sur le vélo le 23 décembre 2026.
  const WAHOO = 'a026ee0d-0a7d-4ab3-97fa-f1500f9feb8b', BUTTONS = 'a026e03c-0a7d-4ab3-97fa-f1500f9feb8b', GEARS = 'a026e03a-0a7d-4ab3-97fa-f1500f9feb8b';
  const NAMES = {
    0: 'frein gauche', 1: 'avant gauche', 2: 'arrière gauche', 5: 'intérieur gauche',
    6: 'frein droit', 7: 'arrière droit', 8: 'avant droit', 11: 'intérieur droit',
  };
  // Affectation : numéros des boutons du vélo pour chaque action du jeu.
  const BRAKE = [0, 6], LEFT = [5, 2, 'L.gauche'], RIGHT = [11, 7, 'L.droite'];
  // Boutons avant : appui court ou long -> bouton de manette du jeu (0 saut, 3 vue, 13 sonnette) ou touche.
  // Le plan passe par le clavier : en ville, le jeu ne l'ouvre pas avec une manette.
  const TAPS = { 1: { short: 13, long: 'KeyM' }, 8: { short: 0, long: 3 } };
  // Zwift Play : action dès l'appui. Les palettes et la croix gauche-droite sont traitées à part.
  const PLAY = { 'R.A': 0, 'R.côté': 0, 'R.Y': 3, 'L.haut': 3, 'R.Z': 13, 'L.côté': 13, 'R.B': 'KeyM', 'L.bas': 'KeyM' };
  const LONG = 600, PULSE = 150; // ms
  const G = 9.81, CRR = 0.005, AIR = 0.24; // AIR = 0,5 x 1,2 kg/m3 x CdA de 0,4 m2
  const BIKE_KG = 10, GAME_TOP = 11.18; // vitesse du jeu (m/s) gâchette à fond, sur le plat
  const MAX_LEAD = 2.5; // avance maximale (m/s) du calcul sur le jeu, par exemple contre un mur

  const settings = { weight: 75, climb: 100, simWatts: 150, rings: '', cogs: '' };
  try { Object.assign(settings, JSON.parse(localStorage.getItem('watthattan') || '{}')); } catch {}
  const save = () => { try { localStorage.setItem('watthattan', JSON.stringify(settings)); } catch {} };

  const s = { mode: 'off', watts: 0, cadence: 0, dataAt: 0, speed: 0, slope: 0, trigger: 0, sentGrade: null, gear: null, message: 'Non connecté' };
  const bike = { watts: 0, cadence: 0 }; // dernières valeurs du home trainer
  let control = null;
  const held = new Map(); // bouton -> heure de l'appui
  const longDone = new Set(), pulses = new Map(); // appuis longs déjà traités ; bouton de manette -> fin de l'impulsion

  // --- Protocole FTMS ---
  function parseBikeData(view) {
    const flags = view.getUint16(0, true), out = {};
    let i = 2;
    if (!(flags & 1)) i += 2;                                            // vitesse
    if (flags & 2) i += 2;                                               // vitesse moyenne
    if (flags & 4) { out.cadence = view.getUint16(i, true) / 2; i += 2; }
    if (flags & 8) i += 2;                                               // cadence moyenne
    if (flags & 16) i += 3;                                              // distance
    if (flags & 32) i += 2;                                              // résistance
    if (flags & 64) out.watts = view.getInt16(i, true);
    return out;
  }

  function act(action) {
    if (typeof action === 'number') pulses.set(action, performance.now() + PULSE);
    else setTimeout(() => { // hors du calcul de l'image en cours
      for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { code: action, bubbles: true, cancelable: true }));
    });
  }

  function release(bit) {
    longPresses(); // un appui long peut se terminer entre deux images
    if (held.has(bit) && TAPS[bit] && !longDone.has(bit)) act(TAPS[bit].short);
    held.delete(bit);
    longDone.delete(bit);
  }

  function longPresses() {
    for (const [bit, since] of held) {
      if (!TAPS[bit] || longDone.has(bit) || performance.now() - since < LONG) continue;
      longDone.add(bit);
      act(TAPS[bit].long);
    }
  }

  // Un masque de 16 bits désigne les boutons, puis un octet par bouton donne son état (bit 7 = appuyé).
  function readButtons(view) {
    const mask = view.getUint16(0, true);
    for (let bit = 0, i = 2; bit < 16 && i < view.byteLength; bit++) {
      if (!(mask & (1 << bit))) continue;
      if (!(view.getUint8(i++) & 0x80)) release(bit);
      else if (!held.has(bit)) held.set(bit, performance.now());
    }
  }

  // Braquet : si le bit 0 du masque est à 1, suivent plateau et pignon (depuis 0, du plus facile au plus dur), puis leurs nombres.
  function readGear(view) {
    if (!(view.getUint8(0) & 1) || view.byteLength < 6) return;
    const [front, rear, fronts, rears] = [2, 3, 4, 5].map((i) => view.getUint8(i));
    if (front < fronts && rear < rears) s.gear = { front: front + 1, fronts, rear: rear + 1, rears };
  }

  // Les boutons sont en tout ou rien : l'action monte progressivement tant qu'on appuie.
  const ramp = (bits, from, seconds) => {
    const since = Math.min(...bits.map((bit) => held.get(bit) ?? Infinity)); // le premier bouton appuyé compte
    return since === Infinity ? 0 : Math.min(1, from + ((1 - from) * (performance.now() - since)) / 1000 / seconds);
  };

  function gradeCommand(percent) {
    const view = new DataView(new ArrayBuffer(7));
    view.setUint8(0, 0x11);
    view.setInt16(1, 0, true);                                           // vent
    view.setInt16(3, Math.round(percent * 100), true);
    view.setUint8(5, Math.round(CRR * 10000));
    view.setUint8(6, Math.round(AIR * 100));
    return view;
  }

  // Envoie une commande et attend la réponse du home trainer.
  function command(data) {
    const target = control;
    return new Promise((resolve, reject) => {
      const code = new DataView(data.buffer).getUint8(0);
      const end = (error) => {
        clearTimeout(timer);
        target.removeEventListener('characteristicvaluechanged', answer);
        error ? reject(error) : resolve();
      };
      const answer = ({ target: { value } }) => {
        if (value.getUint8(0) !== 0x80 || value.getUint8(1) !== code) return;
        const result = value.getUint8(2);
        end(result === 1 ? null : new Error(`commande ${code} refusée (${result})`));
      };
      const timer = setTimeout(() => end(new Error(`commande ${code} sans réponse`)), 3000);
      target.addEventListener('characteristicvaluechanged', answer);
      target.writeValueWithResponse(data).catch(end);
    });
  }

  async function connect() {
    try {
      s.message = 'Connexion…';
      const device = await navigator.bluetooth.requestDevice({ filters: [{ services: [FTMS] }, { namePrefix: 'KICKR' }], optionalServices: [FTMS, WAHOO] });
      device.addEventListener('gattserverdisconnected', () => {
        control = null;
        for (const bit of held.keys()) if (typeof bit === 'number') held.delete(bit); // garder les boutons des manettes
        longDone.clear(); pulses.clear(); bike.watts = bike.cadence = 0;
        Object.assign(s, { mode: 'off', watts: 0, cadence: 0, gear: null, message: 'Connexion perdue' });
        W.menu.show(true);
      }, { once: true });
      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(FTMS);
      const data = await service.getCharacteristic(BIKE_DATA);
      data.addEventListener('characteristicvaluechanged', ({ target }) => {
        Object.assign(bike, parseBikeData(target.value));
        s.dataAt = performance.now();
      });
      await data.startNotifications();
      Object.assign(s, { mode: 'trainer', watts: 0, message: device.name || 'Home trainer' });
      try {
        control = await service.getCharacteristic(CONTROL);
        await control.startNotifications();
        await command(new Uint8Array([0x00])); // prendre le contrôle
        await command(new Uint8Array([0x07])); // démarrer
        s.sentGrade = null;
        sendGrade();
      } catch (error) {
        control = null;
        s.message += ` — sans résistance : ${error.message}`;
      }
      for (const [id, read, name] of [[BUTTONS, readButtons, 'boutons'], [GEARS, readGear, 'braquet']]) {
        try {
          const channel = await (await server.getPrimaryService(WAHOO)).getCharacteristic(id);
          channel.addEventListener('characteristicvaluechanged', ({ target }) => read(target.value));
          await channel.startNotifications();
        } catch {
          s.message += ` — sans ${name}`;
        }
      }
    } catch (error) {
      s.message = error.name === 'NotFoundError' ? 'Aucun appareil choisi' : `Échec : ${error.message}`;
    }
  }

  async function sendGrade() {
    while (control) {
      const grade = Math.max(-10, Math.min(20, s.slope * settings.climb));
      if (s.sentGrade === null || Math.abs(grade - s.sentGrade) >= 0.1) {
        try { await command(gradeCommand(grade)); s.sentGrade = grade; } catch (error) { console.warn('WattHattan :', error.message); }
      }
      await new Promise((r) => setTimeout(r, 1000));
    }
  }

  W.press = (id) => { held.set(id, performance.now()); if (id in PLAY) act(PLAY[id]); };
  W.release = (id) => held.delete(id);
  const pedalling = () => s.mode !== 'off' || W.power.connected; // un capteur de puissance seul suffit pour rouler

  // --- Manette simulée, fusionnée avec une vraie manette si elle existe ---
  const realPads = navigator.getGamepads.bind(navigator);
  navigator.getGamepads = () => {
    const pads = [...realPads()];
    if (!pedalling() && !W.controllers.count) return pads;
    const real = pads.find((p) => p?.connected && p.mapping === 'standard');
    const buttons = Array.from({ length: 17 }, (_, i) => real?.buttons[i] ?? { pressed: false, touched: false, value: 0 });
    const pedal = Math.max(buttons[7].value, s.trigger), brake = Math.max(buttons[6].value, ramp(BRAKE, 0.2, 0.6), W.controllers.brake);
    buttons[7] = { pressed: pedal > 0, touched: pedal > 0, value: pedal };
    buttons[6] = { pressed: brake > 0, touched: brake > 0, value: brake };
    longPresses();
    for (const [index, end] of pulses) if (performance.now() < end) buttons[index] = { pressed: true, touched: true, value: 1 };
    const axes = real ? [...real.axes] : [0, 0, 0, 0];
    axes[0] = Math.max(-1, Math.min(1, axes[0] + W.controllers.steer + ramp(RIGHT, 0.4, 0.5) - ramp(LEFT, 0.4, 0.5)));
    return [{ id: 'WattHattan', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes, buttons }];
  };

  // --- Watts -> vitesse -> gâchette ---
  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    const ctx = window.__fw?.ctx, rider = ctx?.rider;
    if (s.mode === 'sim') s.watts = settings.simWatts;
    else { // les pédales passent avant le vélo ; si elles se taisent, le vélo prend le relais
      const silent = s.mode === 'off' || now - s.dataAt > 3000;
      const source = W.power.fresh ? W.power : silent ? { watts: 0, cadence: 0 } : bike;
      s.watts = source.watts; s.cadence = source.cadence;
    }
    if (rider?.state === 'riding') {
      W.map.moveTo(rider.at.x, rider.at.z, rider.yaw);
      if (s.mode !== 'sim' && pedalling() && !ctx.clock.paused) W.ride.record(dt, rider.at, rider.speed, s.watts, s.cadence, W.heart.bpm);
    }
    if (!pedalling() || rider?.state !== 'riding' || ctx.clock.paused) {
      s.trigger = 0; s.slope = 0; s.speed = Math.max(0, rider?.speed || 0);
      return;
    }
    s.slope += (Math.tan(rider.pitch || 0) - s.slope) * Math.min(1, dt / 0.5); // lisse les trottoirs
    const mass = settings.weight + BIKE_KG, angle = Math.atan(s.slope), v = s.speed;
    const push = Math.max(0, s.watts) / Math.max(v, 1.5) - AIR * v * v - mass * G * (CRR * Math.cos(angle) + Math.sin(angle));
    s.speed = Math.max(0, Math.min(v + (push / mass) * dt, Math.max(0, rider.speed) + MAX_LEAD));
    if (rider.braking > 0.05) s.speed = Math.max(0, Math.min(s.speed, rider.speed));
    const wanted = (s.speed / GAME_TOP - 0.3) / 0.7 + 0.35 * (s.speed - rider.speed);
    s.trigger = s.watts > 0 && s.speed > 0.3 ? Math.max(0.06, Math.min(1, wanted)) : 0;
  }
  requestAnimationFrame(tick);

  // --- Fin de sortie : fichier FIT à déposer sur Strava ---
  function download() {
    const url = URL.createObjectURL(new Blob([W.ride.fit()], { type: 'application/octet-stream' }));
    Object.assign(document.createElement('a'), { href: url, download: W.ride.fileName }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  // --- Menu des réglages : ouvert au départ, il se ferme quand on commence à rouler ---
  let open = true, rolled = false;
  W.menu = { show: (value) => { open = value; if (value) rolled = false; }, toggle: () => { open = !open; rolled = true; } };
  function panel() {
    const box = document.createElement('div');
    box.id = 'watthattan';
    box.style.cssText = 'position:fixed;top:calc(60px + clamp(13px,1.05vw,34px)*10.3);right:14px;z-index:2147483647;width:17em;padding:.8em 1em;border-radius:.7em;background:#10141ceb;color:#fff;font:clamp(13px,.8vw,26px)/1.5 system-ui,sans-serif';
    const add = (tag, props, parent = box) => parent.appendChild(Object.assign(document.createElement(tag), props));
    add('div', { textContent: 'WattHattan' }).style.cssText = 'font-size:1.2em;font-weight:600';
    const status = add('div', {});
    status.style.cssText = 'opacity:.8;white-space:pre-line';
    const button = (text, onclick) => {
      const b = add('button', { textContent: text, type: 'button', onclick: () => { onclick(); b.blur(); } });
      b.style.cssText = 'margin:.45em .45em .3em 0;padding:.3em .6em;cursor:pointer;color:#111;background:#fff;border:0;border-radius:6px;font:inherit';
      return b;
    };
    const link = button('Connecter', connect);
    const sim = button('Simuler', () => {
      if (s.mode === 'trainer') return;
      s.mode = s.mode === 'sim' ? 'off' : 'sim';
      Object.assign(s, { watts: 0, cadence: 0, message: s.mode === 'sim' ? 'Mode simulé' : 'Non connecté' });
    });
    let note = '';
    const heart = button('Cardio', async () => { note = await W.heart.connect(); });
    const power = button('Puissance', async () => { note = await W.power.connect(); });
    const play = button('Zwift Play', async () => { note = await W.controllers.connect(); });
    button('Carte', async () => { note = await W.map.open(); });
    const finish = button('Terminer la sortie', () => { W.ride.finish(); download(); note = 'Fichier FIT dans Téléchargements'; });
    const again = button('Dernier FIT', download);
    const row = (label, key, props, width) => {
      const line = add('label', { textContent: label });
      line.style.cssText = 'display:flex;justify-content:space-between;align-items:center';
      const input = add('input', { ...props, value: settings[key] }, line);
      input.style.cssText = `width:${width};color:#111;background:#fff;border:0;border-radius:4px;padding:1px 4px;font:inherit`;
      return input;
    };
    const field = (label, key, min, max) => {
      const input = row(label, key, { type: 'number', min, max }, '4.8em');
      input.onchange = () => {
        const value = Number(input.value);
        if (input.value !== '' && value >= min && value <= max) { settings[key] = value; save(); }
        input.value = settings[key];
      };
    };
    field('Poids (kg)', 'weight', 30, 200);
    field('Côtes ressenties (%)', 'climb', 0, 100);
    field('Watts simulés', 'simWatts', 0, 1000);
    const parts = [['Plateaux (dents)', 'rings', 'fronts'], ['Pignons (dents)', 'cogs', 'rears']].map(([label, key, count]) => {
      const input = row(label, key, { type: 'text' }, '8.5em');
      input.onchange = () => { settings[key] = input.value.trim(); save(); };
      return () => { // orange si le nombre de valeurs ne correspond pas au vélo
        const wanted = s.gear?.[count], found = settings[key].match(/\d+/g)?.length ?? 0;
        input.placeholder = wanted ? `${wanted} valeurs` : '';
        input.style.background = wanted && found && found !== wanted ? '#ffc36b' : '#fff';
      };
    });
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'click', 'keydown', 'keyup']) box.addEventListener(type, (e) => e.stopPropagation());
    document.body.append(box);
    setInterval(() => {
      const rider = window.__fw?.ctx?.rider;
      if (!rolled && pedalling() && s.watts > 0 && rider?.speed > 1) { rolled = true; open = false; }
      box.style.display = open ? '' : 'none';
      for (const check of parts) check();
      status.textContent = (rider ? s.message : 'Jeu en cours de chargement…') + [...held.keys()].map((bit) => ` · ${NAMES[bit] ?? bit}`).join('');
      for (const [label, device] of [['Cardio', W.heart], ['Puissance', W.power], ['Zwift Play', W.controllers]]) if (device.name) status.textContent += `\n${label} : ${device.name}`;
      if (note) status.textContent += `\n${note}`;
      finish.style.display = W.ride.duration > 1 ? '' : 'none';
      again.style.display = W.ride.hasLast ? '' : 'none';
      heart.style.display = W.heart.connected ? 'none' : '';
      power.style.display = W.power.connected ? 'none' : '';
      play.style.display = W.controllers.count > 1 ? 'none' : '';
      link.style.display = s.mode === 'trainer' ? 'none' : '';
      sim.style.display = s.mode === 'trainer' ? 'none' : '';
      sim.textContent = s.mode === 'sim' ? 'Arrêter' : 'Simuler';
    }, 250);
  }
  if (document.body) panel(); else addEventListener('DOMContentLoaded', panel);
  Object.assign(W, { state: s, settings, parseBikeData, gradeCommand });
})();
