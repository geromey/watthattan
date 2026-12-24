// Standard Bluetooth power meter (service 1818), such as Favero Assioma pedals. Replaces the bike's watts.
(() => {
  'use strict';
  const W = window.__watthattan;
  const SERVICE = 0x1818, MEASURE = 0x2a63;
  const SILENCE = 4000, STOPPED = 3000; // ms: silent sensor; crank not moving
  let track = null; // position of the crank, see crank.js
  let name = '', watts = 0, cadence = 0, at = -Infinity, crank = null, turnedAt = 0;

  // Flags (16 bits), watts, then depending on the flags: balance, torque, wheel revolutions, crank revolutions.
  function parsePower(view) {
    const flags = view.getUint16(0, true), out = { watts: view.getInt16(2, true) };
    let i = 4;
    if (flags & 1) i += 1;                                                // left/right balance
    if (flags & 4) i += 2;                                                // accumulated torque
    if (flags & 16) i += 6;                                               // wheel revolutions
    if (flags & 32) out.crank = { turns: view.getUint16(i, true), time: view.getUint16(i + 2, true) }; // time in 1/1024 s
    return out;
  }

  // Cadence between two readings; the 16-bit counters wrap around.
  function cadenceBetween(a, b) {
    const turns = (b.turns - a.turns) & 0xffff, time = (b.time - a.time) & 0xffff;
    return turns && time ? (turns * 1024 * 60) / time : 0;
  }

  function read(view) {
    const now = performance.now(), data = parsePower(view);
    watts = Math.max(0, data.watts); at = now;
    if (!data.crank) return;
    (track ??= W.crank.tracker()).add(data.crank, now);
    if (crank && data.crank.turns !== crank.turns) {
      const value = cadenceBetween(crank, data.crank);
      cadence = now - turnedAt < STOPPED && value < 250 ? value : 0;      // first turn after a stop: not reliable yet
      turnedAt = now;
    } else if (now - turnedAt > STOPPED) cadence = 0;
    crank = data.crank;
  }

  async function listen(server) {
    const measure = await (await server.getPrimaryService(SERVICE)).getCharacteristic(MEASURE);
    measure.addEventListener('characteristicvaluechanged', ({ target }) => read(target.value));
    await measure.startNotifications();
  }

  async function connect() {
    try {
      // The Kickr also offers this service: keep it out of the list.
      const device = await W.link({ filters: [{ services: [SERVICE] }], exclusionFilters: [{ namePrefix: 'KICKR' }] }, listen, () => { watts = cadence = 0; at = -Infinity; crank = null; track?.reset(); });
      name = device.name || 'connected';
      return '';
    } catch (error) {
      return W.linkError(error);
    }
  }

  W.power = {
    connect, parsePower, cadenceBetween,
    get name() { return name; },
    get connected() { return !!name; },
    get fresh() { return performance.now() - at < SILENCE; },
    get watts() { return watts; },
    get cadence() { return cadence; },
    get track() { return track; }, // null while no crank turns are received
  };
})();
