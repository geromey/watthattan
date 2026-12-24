// Connects an FTMS trainer to Bike Around NYC: watts -> simulated gamepad, slope -> resistance.
(() => {
  'use strict';
  const W = window.__watthattan; // filled in by the other extension files
  const FTMS = 0x1826, BIKE_DATA = 0x2ad2, CONTROL = 0x2ad9;
  // Kickr Bike Shift buttons: Wahoo's own channel, recorded on the bike on December 23, 2026.
  const WAHOO = 'a026ee0d-0a7d-4ab3-97fa-f1500f9feb8b', BUTTONS = 'a026e03c-0a7d-4ab3-97fa-f1500f9feb8b', GEARS = 'a026e03a-0a7d-4ab3-97fa-f1500f9feb8b';
  const G = 9.81, CRR = 0.005, AIR = 0.24; // AIR = 0.5 x 1.2 kg/m3 x CdA of 0.4 m2
  const BIKE_KG = 10, GAME_TOP = 11.18; // game speed (m/s) at full trigger, on the flat
  const MAX_LEAD = 2.5; // how far (m/s) the computed speed may lead the game, for example against a wall

  const settings = { weight: 75, climb: 100, simWatts: 150, rings: '', cogs: '', units: 'km', virtual: false, realGear: '34×14', buttons: {} };
  try { Object.assign(settings, JSON.parse(localStorage.getItem('watthattan') || '{}')); } catch {}
  const save = () => { try { localStorage.setItem('watthattan', JSON.stringify(settings)); } catch {} };

  const s = { mode: 'off', watts: 0, cadence: 0, dataAt: 0, speed: 0, slope: 0, trigger: 0, sentGrade: null, gear: null, device: '', message: 'Not connected' };
  const bike = { watts: 0, cadence: 0, paced: false }; // latest trainer values; paced: it reports a cadence
  let control = null;
  let sentAir = AIR, wake = () => {}, changed = false; // changed: the resistance must be sent again without waiting

  // --- FTMS protocol ---
  function parseBikeData(view) {
    const flags = view.getUint16(0, true), out = {};
    let i = 2;
    if (!(flags & 1)) i += 2;                                            // speed
    if (flags & 2) i += 2;                                               // average speed
    if (flags & 4) { out.cadence = view.getUint16(i, true) / 2; i += 2; }
    if (flags & 8) i += 2;                                               // average cadence
    if (flags & 16) i += 3;                                              // distance
    if (flags & 32) i += 2;                                              // resistance
    if (flags & 64) out.watts = view.getInt16(i, true);
    return out;
  }

  // A 16-bit mask names the buttons, then one byte per button gives its state (bit 7 = pressed).
  function readButtons(view) {
    const mask = view.getUint16(0, true);
    for (let bit = 0, i = 2; bit < 16 && i < view.byteLength; bit++) {
      if (!(mask & (1 << bit))) continue;
      if (!(view.getUint8(i++) & 0x80)) W.release(bit);
      else W.press(bit);
    }
  }

  // Gear: if bit 0 of the mask is set, chainring and sprocket follow (from 0, easiest to hardest), then how many of each.
  function readGear(view) {
    if (!(view.getUint8(0) & 1) || view.byteLength < 6) return;
    const [front, rear, fronts, rears] = [2, 3, 4, 5].map((i) => view.getUint8(i));
    if (front < fronts && rear < rears) s.gear = { front: front + 1, fronts, rear: rear + 1, rears };
  }

  function gradeCommand(percent, air = AIR) {
    const view = new DataView(new ArrayBuffer(7));
    view.setUint8(0, 0x11);
    view.setInt16(1, 0, true);                                           // wind
    view.setInt16(3, Math.round(percent * 100), true);
    view.setUint8(5, Math.round(CRR * 10000));
    view.setUint8(6, Math.round(air * 100));
    return view;
  }

  // Sends a command and waits for the trainer's reply.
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
        end(result === 1 ? null : new Error(`command ${code} rejected (${result})`));
      };
      const timer = setTimeout(() => end(new Error(`no reply to command ${code}`)), 3000);
      target.addEventListener('characteristicvaluechanged', answer);
      target.writeValueWithResponse(data).catch(end);
    });
  }

  const gearedBike = () => !!s.gear || /^KICKR BIKE/.test(s.device); // the gear arrives a moment after the connection
  const mass = () => settings.weight + BIKE_KG;
  // Force (N) that holds the rider back: air, tires and slope
  const roadForce = (slope, v) => { const angle = Math.atan(slope); return AIR * v * v + mass() * G * (CRR * Math.cos(angle) + Math.sin(angle)); };

  async function connect() {
    try {
      s.message = 'Connecting…';
      const device = await navigator.bluetooth.requestDevice({ filters: [{ services: [FTMS] }, { namePrefix: 'KICKR' }], optionalServices: [FTMS, WAHOO] });
      device.addEventListener('gattserverdisconnected', () => {
        control = null;
        wake(); W.buttons.dropBike(); Object.assign(bike, { watts: 0, cadence: 0, paced: false });
        Object.assign(s, { mode: 'off', watts: 0, cadence: 0, gear: null, message: 'Connection lost' });
        W.menu.show(true);
      }, { once: true });
      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(FTMS);
      const data = await service.getCharacteristic(BIKE_DATA);
      data.addEventListener('characteristicvaluechanged', ({ target }) => {
        const reading = parseBikeData(target.value);
        Object.assign(bike, reading);
        if ('cadence' in reading) bike.paced = true;
        s.dataAt = performance.now();
      });
      await data.startNotifications();
      Object.assign(s, { mode: 'trainer', watts: 0, device: device.name || '', message: device.name || 'Trainer' });
      try {
        control = await service.getCharacteristic(CONTROL);
        await control.startNotifications();
        await command(new Uint8Array([0x00])); // take control
        await command(new Uint8Array([0x07])); // start
        s.sentGrade = null;
        sendGrade();
      } catch (error) {
        control = null;
        s.message += ` — no resistance: ${error.message}`;
      }
      for (const [id, read, name] of [[BUTTONS, readButtons, 'buttons'], [GEARS, readGear, 'gear']]) {
        try {
          const channel = await (await server.getPrimaryService(WAHOO)).getCharacteristic(id);
          channel.addEventListener('characteristicvaluechanged', ({ target }) => read(target.value));
          await channel.startNotifications();
        } catch {
          if (gearedBike()) s.message += ` — no ${name}`; // a plain trainer has neither
        }
      }
    } catch (error) {
      s.message = error.name === 'NotFoundError' ? 'No device selected' : `Failed: ${error.message}`;
    }
  }

  async function sendGrade() {
    while (control) {
      changed = false;
      // With a virtual gear, the slope already includes the air drag at the game's speed: the trainer must not add its own.
      const slope = (s.slope * settings.climb) / 100, virtual = W.gears.active, air = virtual ? 0 : AIR;
      const grade = Math.max(-10, Math.min(20, virtual ? W.gears.grade(roadForce(slope, s.speed), mass() * G, CRR) : slope * 100));
      if (s.sentGrade === null || air !== sentAir || Math.abs(grade - s.sentGrade) >= 0.1) {
        try { await command(gradeCommand(grade, air)); s.sentGrade = grade; sentAir = air; } catch (error) { console.warn('WattHattan:', error.message); }
      }
      if (!changed) await new Promise((r) => { wake = r; setTimeout(r, 1000); });
    }
  }

  const pedalling = () => s.mode !== 'off' || W.power.connected; // a power meter alone is enough to ride

  // --- Simulated gamepad, merged with a real one if present ---
  const realPads = navigator.getGamepads.bind(navigator);
  navigator.getGamepads = () => {
    const pads = [...realPads()];
    if (!pedalling() && !W.controllers.count) return pads;
    const real = pads.find((p) => p?.connected && p.mapping === 'standard');
    const buttons = Array.from({ length: 17 }, (_, i) => real?.buttons[i] ?? { pressed: false, touched: false, value: 0 });
    const pedal = Math.max(buttons[7].value, s.trigger), brake = Math.max(buttons[6].value, W.buttons.level('brake', 0.2, 0.6), W.controllers.brake);
    buttons[7] = { pressed: pedal > 0, touched: pedal > 0, value: pedal };
    buttons[6] = { pressed: brake > 0, touched: brake > 0, value: brake };
    W.buttons.longPresses();
    for (const index of buttons.keys()) if (W.buttons.pulsing(index)) buttons[index] = { pressed: true, touched: true, value: 1 };
    const axes = real ? [...real.axes] : [0, 0, 0, 0];
    axes[0] = Math.max(-1, Math.min(1, axes[0] + W.controllers.steer + W.buttons.level('right', 0.4, 0.5) - W.buttons.level('left', 0.4, 0.5)));
    axes[3] = Math.max(-1, Math.min(1, axes[3] + W.buttons.level('lookDown', 0.5, 1) - W.buttons.level('lookUp', 0.5, 1)));
    return [{ id: 'WattHattan', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes, buttons }];
  };

  // --- Watts -> speed -> trigger ---
  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const passed = Math.max(0, (now - last) / 1000), dt = Math.min(0.1, passed);
    last = now;
    const ctx = window.__fw?.ctx, rider = ctx?.rider;
    let turning = null; // whose cadence the avatar follows; none in simulation: the game turns the legs
    if (s.mode === 'sim') s.watts = settings.simWatts;
    else { // the pedals take priority over the bike; if they go silent, the bike takes over
      const silent = s.mode === 'off' || now - s.dataAt > 3000;
      const source = W.power.fresh ? W.power : silent ? { watts: 0, cadence: 0 } : bike;
      s.watts = source.watts; s.cadence = source.cadence;
      const track = W.power.fresh ? W.power.track : null; // only the pedals tell where the feet are
      if ((W.power.fresh ? track : bike.paced) && pedalling() && rider?.state === 'riding') turning = { rpm: s.cadence, track };
    }
    if (!ctx?.clock.paused) W.crank.step(Math.min(0.5, passed), now, turning); // a slow frame must not hold the feet back
    if (rider?.state === 'riding') {
      W.map.moveTo(rider.at.x, rider.at.z, rider.yaw);
      if (s.mode !== 'sim' && pedalling() && !ctx.clock.paused) W.ride.record(dt, rider.at, rider.speed, s.watts, s.cadence, W.heart.bpm);
    }
    if (!pedalling() || rider?.state !== 'riding' || ctx.clock.paused) {
      s.trigger = 0; s.slope = 0; s.speed = Math.max(0, rider?.speed || 0);
      return;
    }
    s.slope += (Math.tan(rider.pitch || 0) - s.slope) * Math.min(1, dt / 0.5); // smooths out curbs
    const v = s.speed, push = Math.max(0, s.watts) / Math.max(v, 1.5) - roadForce(s.slope, v);
    s.speed = Math.max(0, Math.min(v + (push / mass()) * dt, Math.max(0, rider.speed) + MAX_LEAD));
    if (rider.braking > 0.05) s.speed = Math.max(0, Math.min(s.speed, rider.speed));
    const wanted = (s.speed / GAME_TOP - 0.3) / 0.7 + 0.35 * (s.speed - rider.speed);
    s.trigger = s.watts > 0 && s.speed > 0.3 ? Math.max(0.06, Math.min(1, wanted)) : 0;
  }
  requestAnimationFrame(tick);

  // --- End of ride: FIT file to upload to Strava ---
  function download() {
    const url = URL.createObjectURL(new Blob([W.ride.fit()], { type: 'application/octet-stream' }));
    Object.assign(document.createElement('a'), { href: url, download: W.ride.fileName }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function simulate() {
    if (s.mode === 'trainer') return;
    s.mode = s.mode === 'sim' ? 'off' : 'sim';
    Object.assign(s, { watts: 0, cadence: 0, message: s.mode === 'sim' ? 'Simulation mode' : 'Not connected' });
  }

  W.trainer = {
    connect, simulate,
    refresh: () => { changed = true; wake(); },
    get controllable() { return s.mode === 'trainer' && !!control; },
    get hasGears() { return s.mode === 'trainer' && gearedBike(); },
  };
  Object.assign(W, { state: s, settings, save, download, pedalling, parseBikeData, gradeCommand });
})();
