// Capteur cardiaque Bluetooth standard (service 180D) : ceinture, brassard ou montre qui diffuse le cardio.
(() => {
  'use strict';
  const W = window.__watthattan;
  const SERVICE = 0x180d, MEASURE = 0x2a37;
  const SILENCE = 5000; // ms
  let name = '', bpm = null, at = -Infinity;

  // Octet 0 : bit 0 = valeur sur 16 bits ; bits 1 et 2 = contact avec la peau (2 : perdu).
  function parseHeartRate(view) {
    const flags = view.getUint8(0), value = flags & 1 ? view.getUint16(1, true) : view.getUint8(1);
    return value === 0 || ((flags >> 1) & 3) === 2 ? null : value;
  }

  async function listen(server) {
    const measure = await (await server.getPrimaryService(SERVICE)).getCharacteristic(MEASURE);
    measure.addEventListener('characteristicvaluechanged', ({ target }) => { bpm = parseHeartRate(target.value); at = performance.now(); });
    await measure.startNotifications();
  }

  // Renvoie un message pour le menu en cas d'échec.
  async function connect() {
    try {
      const device = await W.link({ filters: [{ services: [SERVICE] }] }, listen, () => { bpm = null; });
      name = device.name || 'connecté';
      return '';
    } catch (error) {
      return W.linkError('Cardio', error);
    }
  }

  W.heart = {
    connect, parseHeartRate,
    get name() { return name; },
    get connected() { return !!name; },
    get bpm() { return performance.now() - at < SILENCE ? bpm : null; }, // null : pas de mesure récente
  };
})();
