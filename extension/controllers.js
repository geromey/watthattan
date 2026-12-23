// Manettes Zwift Play. Chacune se connecte à part ; un micrologiciel récent peut envoyer les deux côtés à la fois.
(() => {
  'use strict';
  const W = window.__watthattan;
  const SERVICES = [0xfc82, '00000001-19ca-4651-86e5-fa29dcdd09d1']; // récent, puis ancien
  const channel = (n) => `0000000${n}-19ca-4651-86e5-fa29dcdd09d1`; // 2 : boutons, 3 : envoi, 4 : réponses
  const OLD = 0x07, NEW = 0x23;
  const DEAD = 0.1; // jeu des palettes ignoré
  const LEFT = ['haut', 'gauche', 'droite', 'bas'], RIGHT = ['Y', 'Z', 'A', 'B'];
  const NEW_BITS = { 'L.gauche': 0, 'L.haut': 1, 'L.droite': 2, 'L.bas': 3, 'R.A': 4, 'R.B': 5, 'R.Y': 6, 'R.Z': 7, 'L.côté': 8, 'R.côté': 12 };
  const pads = new Map(); // appareil -> { boutons appuyés, palettes L et R de -100 à 100 }
  let count = 0;

  // Champs protobuf : [numéro, valeur], où une valeur est un nombre ou une suite d'octets.
  function* fields(bytes) {
    let i = 0;
    const varint = () => { let value = 0, scale = 1, byte; do { byte = bytes[i++]; value += (byte & 127) * scale; scale *= 128; } while (byte & 128 && i < bytes.length); return value; };
    while (i < bytes.length) {
      const key = varint(), kind = key & 7;
      if (kind === 0) yield [key >> 3, varint()];
      else if (kind === 2) { const size = varint(); yield [key >> 3, bytes.subarray(i, i += size)]; } else return;
    }
  }
  const signed = (n) => (n % 2 ? -(n + 1) / 2 : n / 2);

  // Renvoie { buttons, L, R } ou null si le message ne parle pas des boutons. Dans les deux formats, 0 = appuyé.
  function parsePad(bytes) {
    const type = bytes[0], body = bytes.subarray(1), out = { buttons: new Set(), L: 0, R: 0 };
    if (type === OLD) {
      const f = new Map(fields(body)), side = f.get(1) === 0 ? 'R' : 'L';
      (side === 'R' ? RIGHT : LEFT).forEach((name, i) => { if (f.get(i + 2) === 0) out.buttons.add(`${side}.${name}`); });
      if (f.get(6) === 0) out.buttons.add(`${side}.côté`);
      out[side] = signed(f.get(8) ?? 0);
      return out;
    }
    if (type !== NEW) return null;
    for (const [number, value] of fields(body)) {
      if (number === 1) for (const [name, bit] of Object.entries(NEW_BITS)) { if (!(Math.floor(value / 2 ** bit) % 2)) out.buttons.add(name); }
      if (number === 3) { const f = new Map(fields(value)), side = ['L', 'R'][f.get(1) ?? 0]; if (side) out[side] = signed(f.get(2) ?? 0); }
    }
    return out;
  }

  function update(device, next) {
    const before = pads.get(device)?.buttons ?? new Set();
    pads.set(device, next);
    for (const id of next.buttons) if (!before.has(id)) W.press(id);
    for (const id of before) if (!next.buttons.has(id)) W.release(id);
  }
  const idle = () => ({ buttons: new Set(), L: 0, R: 0 });

  async function listen(server, device) {
    let service;
    for (const id of SERVICES) { try { service = await server.getPrimaryService(id); break; } catch {} }
    if (!service) throw new Error('service Zwift absent');
    const events = await service.getCharacteristic(channel(2)), answers = await service.getCharacteristic(channel(4));
    const read = ({ target: { value } }) => { const pad = parsePad(new Uint8Array(value.buffer, value.byteOffset, value.byteLength)); if (pad) update(device, pad); };
    for (const c of [events, answers]) { c.addEventListener('characteristicvaluechanged', read); await c.startNotifications(); }
    await (await service.getCharacteristic(channel(3))).writeValueWithoutResponse(new TextEncoder().encode('RideOn')); // salut attendu par les manettes
  }

  async function connect() {
    try {
      await W.link({ filters: [{ namePrefix: 'Zwift Play' }, { namePrefix: 'Zwift Ride' }], optionalServices: SERVICES }, listen, (device) => update(device, idle()));
      count++;
      return '';
    } catch (error) {
      return W.linkError('Zwift Play', error);
    }
  }

  // Course utile d'une palette, de 0 à 1
  const travel = (value) => Math.max(0, Math.min(1, (value / 100 - DEAD) / (1 - DEAD)));
  const most = (pick) => Math.max(0, ...[...pads.values()].map((pad) => travel(pick(pad))));

  W.controllers = {
    connect, parsePad,
    get count() { return count; },
    get name() { return count ? `${count} manette${count > 1 ? 's' : ''}` : ''; },
    get steer() { return most((p) => p.R) - most((p) => -p.L); },        // palette vers l'extérieur
    get brake() { return Math.max(most((p) => p.L), most((p) => -p.R)); }, // palette vers l'intérieur
  };
})();
