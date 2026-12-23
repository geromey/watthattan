// Capteur cardiaque Bluetooth standard (service 180D) : ceinture, brassard ou montre qui diffuse le cardio.
(() => {
  'use strict';
  const W = window.__watthattan;
  const SERVICE = 0x180d, MEASURE = 0x2a37;
  const SILENCE = 5000, RETRY = 3000; // ms
  let device = null, bpm = null, at = 0, retrying = false;

  // Octet 0 : bit 0 = valeur sur 16 bits ; bits 1 et 2 = contact avec la peau (2 : perdu).
  function parseHeartRate(view) {
    const flags = view.getUint8(0), value = flags & 1 ? view.getUint16(1, true) : view.getUint8(1);
    return value === 0 || ((flags >> 1) & 3) === 2 ? null : value;
  }

  async function listen() {
    const measure = await (await (await device.gatt.connect()).getPrimaryService(SERVICE)).getCharacteristic(MEASURE);
    measure.addEventListener('characteristicvaluechanged', ({ target }) => { bpm = parseHeartRate(target.value); at = performance.now(); });
    await measure.startNotifications();
  }

  // Une ceinture se coupe souvent : la reprendre sans rien demander.
  async function reconnect() {
    bpm = null;
    if (retrying) return;
    retrying = true;
    while (retrying) {
      await new Promise((r) => setTimeout(r, RETRY));
      try { await listen(); retrying = false; } catch {}
    }
  }

  // Renvoie un message pour le panneau.
  async function connect() {
    try {
      const chosen = await navigator.bluetooth.requestDevice({ filters: [{ services: [SERVICE] }] });
      device = chosen;
      await listen();
      chosen.addEventListener('gattserverdisconnected', reconnect);
      return `Cardio : ${chosen.name || 'connecté'}`;
    } catch (error) {
      device = null;
      return error.name === 'NotFoundError' ? 'Aucun cardio choisi' : `Échec du cardio : ${error.message}`;
    }
  }

  W.heart = {
    connect, parseHeartRate,
    get connected() { return !!device; },
    get bpm() { return performance.now() - at < SILENCE ? bpm : null; }, // null : pas de mesure récente
  };
})();
