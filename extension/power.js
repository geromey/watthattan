// Capteur de puissance Bluetooth standard (service 1818), comme les pédales Favero Assioma. Remplace les watts du vélo.
(() => {
  'use strict';
  const W = window.__watthattan;
  const SERVICE = 0x1818, MEASURE = 0x2a63;
  const SILENCE = 4000, STOPPED = 3000; // ms : capteur muet ; manivelle immobile
  let name = '', watts = 0, cadence = 0, at = -Infinity, crank = null, turnedAt = 0;

  // Drapeaux (16 bits), watts, puis selon les drapeaux : équilibre, couple, tours de roue, tours de manivelle.
  function parsePower(view) {
    const flags = view.getUint16(0, true), out = { watts: view.getInt16(2, true) };
    let i = 4;
    if (flags & 1) i += 1;                                                // équilibre gauche-droite
    if (flags & 4) i += 2;                                                // couple cumulé
    if (flags & 16) i += 6;                                               // tours de roue
    if (flags & 32) out.crank = { turns: view.getUint16(i, true), time: view.getUint16(i + 2, true) }; // temps en 1/1024 s
    return out;
  }

  // Cadence entre deux mesures ; les compteurs de 16 bits repartent à zéro.
  function cadenceBetween(a, b) {
    const turns = (b.turns - a.turns) & 0xffff, time = (b.time - a.time) & 0xffff;
    return turns && time ? (turns * 1024 * 60) / time : 0;
  }

  function read(view) {
    const now = performance.now(), data = parsePower(view);
    watts = Math.max(0, data.watts); at = now;
    if (!data.crank) return;
    if (crank && data.crank.turns !== crank.turns) {
      const value = cadenceBetween(crank, data.crank);
      cadence = now - turnedAt < STOPPED && value < 250 ? value : 0;      // premier tour après un arrêt : pas encore fiable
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
      // Le Kickr propose aussi ce service : l'écarter de la liste.
      const device = await W.link({ filters: [{ services: [SERVICE] }], exclusionFilters: [{ namePrefix: 'KICKR' }] }, listen, () => { watts = cadence = 0; at = -Infinity; crank = null; });
      name = device.name || 'connecté';
      return '';
    } catch (error) {
      return W.linkError('Puissance', error);
    }
  }

  W.power = {
    connect, parsePower, cadenceBetween,
    get name() { return name; },
    get connected() { return !!name; },
    get fresh() { return performance.now() - at < SILENCE; },
    get watts() { return watts; },
    get cadence() { return cadence; },
  };
})();
