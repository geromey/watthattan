// Standard Bluetooth heart rate sensor (service 180D): chest strap, armband or watch that broadcasts heart rate.
(() => {
  'use strict';
  const W = window.__watthattan;
  const SERVICE = 0x180d, MEASURE = 0x2a37;
  const SILENCE = 5000; // ms
  let name = '', bpm = null, at = -Infinity;

  // Byte 0: bit 0 = 16-bit value; bits 1 and 2 = skin contact (2: lost).
  function parseHeartRate(view) {
    const flags = view.getUint8(0), value = flags & 1 ? view.getUint16(1, true) : view.getUint8(1);
    return value === 0 || ((flags >> 1) & 3) === 2 ? null : value;
  }

  async function listen(server) {
    const measure = await (await server.getPrimaryService(SERVICE)).getCharacteristic(MEASURE);
    measure.addEventListener('characteristicvaluechanged', ({ target }) => { bpm = parseHeartRate(target.value); at = performance.now(); });
    await measure.startNotifications();
  }

  // Returns a message for the menu on failure.
  async function connect() {
    try {
      const device = await W.link({ filters: [{ services: [SERVICE] }] }, listen, () => { bpm = null; });
      name = device.name || 'connected';
      return '';
    } catch (error) {
      return W.linkError(error);
    }
  }

  W.heart = {
    connect, parseHeartRate,
    get name() { return name; },
    get connected() { return !!name; },
    get bpm() { return performance.now() - at < SILENCE ? bpm : null; }, // null: no recent reading
  };
})();
