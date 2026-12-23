// Écrit une sortie au format FIT (Garmin), que Strava accepte.
(() => {
  'use strict';
  const EPOCH = 631065600; // le temps FIT commence le 31 décembre 1989
  const DEVELOPMENT = 255; // fabricant réservé aux projets sans numéro officiel
  const CYCLING = 2, VIRTUAL = 58;
  // Types FIT : code, taille, écriture, valeur « absente »
  const T = {
    enum: [0x00, 1, 'setUint8', 0xff], u8: [0x02, 1, 'setUint8', 0xff], u16: [0x84, 2, 'setUint16', 0xffff],
    s32: [0x85, 4, 'setInt32', 0x7fffffff], u32: [0x86, 4, 'setUint32', 0xffffffff],
  };
  // Message : numéro FIT, puis [champ, type, nom]. L'ordre donne le numéro local.
  const MESSAGES = {
    file: [0, [0, 'enum', 'type'], [1, 'u16', 'manufacturer'], [2, 'u16', 'product'], [4, 'u32', 'created']],
    event: [21, [253, 'u32', 'time'], [0, 'enum', 'event'], [1, 'enum', 'type']],
    record: [20, [253, 'u32', 'time'], [0, 's32', 'lat'], [1, 's32', 'lon'], [2, 'u16', 'altitude'], [5, 'u32', 'distance'], [6, 'u16', 'speed'], [7, 'u16', 'power'], [4, 'u8', 'cadence'], [3, 'u8', 'heart']],
    lap: [19, [253, 'u32', 'time'], [0, 'enum', 'event'], [1, 'enum', 'type'], [2, 'u32', 'start'], [3, 's32', 'lat'], [4, 's32', 'lon'], [7, 'u32', 'elapsed'], [8, 'u32', 'timer'], [9, 'u32', 'distance'],
      [13, 'u16', 'avgSpeed'], [14, 'u16', 'maxSpeed'], [15, 'u8', 'avgHeart'], [16, 'u8', 'maxHeart'], [17, 'u8', 'avgCadence'], [19, 'u16', 'avgPower'], [20, 'u16', 'maxPower'], [21, 'u16', 'ascent'], [22, 'u16', 'descent'], [24, 'enum', 'trigger'], [25, 'enum', 'sport'], [39, 'enum', 'subSport']],
    session: [18, [253, 'u32', 'time'], [0, 'enum', 'event'], [1, 'enum', 'type'], [2, 'u32', 'start'], [3, 's32', 'lat'], [4, 's32', 'lon'], [5, 'enum', 'sport'], [6, 'enum', 'subSport'], [7, 'u32', 'elapsed'], [8, 'u32', 'timer'], [9, 'u32', 'distance'],
      [14, 'u16', 'avgSpeed'], [15, 'u16', 'maxSpeed'], [16, 'u8', 'avgHeart'], [17, 'u8', 'maxHeart'], [18, 'u8', 'avgCadence'], [20, 'u16', 'avgPower'], [21, 'u16', 'maxPower'], [22, 'u16', 'ascent'], [23, 'u16', 'descent'], [25, 'u16', 'firstLap'], [26, 'u16', 'laps'], [28, 'enum', 'trigger']],
    activity: [34, [253, 'u32', 'time'], [0, 'u32', 'timer'], [1, 'u16', 'sessions'], [2, 'enum', 'kind'], [3, 'enum', 'event'], [4, 'enum', 'type'], [5, 'u32', 'local']],
  };
  const NAMES = Object.keys(MESSAGES);

  function crc(bytes) {
    let c = 0;
    for (const b of bytes) {
      c ^= b;
      for (let i = 0; i < 8; i++) c = c & 1 ? (c >> 1) ^ 0xa001 : c >> 1;
    }
    return c;
  }

  // Dénivelé : ignore les variations de moins de 1 m, comme les trottoirs et les sauts.
  function climbs(altitudes) {
    let ref = altitudes[0], ascent = 0, descent = 0;
    for (const altitude of altitudes) {
      if (altitude - ref >= 1) { ascent += altitude - ref; ref = altitude; }
      if (ref - altitude >= 1) { descent += ref - altitude; ref = altitude; }
    }
    return { ascent: Math.round(ascent), descent: Math.round(descent) };
  }

  // points : { time (s, Unix), lat, lon (degrés), altitude, distance (m), speed (m/s), power (W), cadence (tr/min), heart (bpm ou null) }
  // Un trou de plus de 2 s entre deux points devient une pause.
  function encodeFit(points) {
    const out = [], defined = new Set();
    const put = (type, value) => {
      const [, size, write, absent] = T[type], view = new DataView(new ArrayBuffer(size));
      view[write](0, value == null ? absent : Math.round(value), true);
      out.push(...new Uint8Array(view.buffer));
    };
    const message = (name, values) => {
      const local = NAMES.indexOf(name), [number, ...fields] = MESSAGES[name];
      if (!defined.has(name)) {
        defined.add(name);
        out.push(0x40 | local, 0, 0, number, 0, fields.length);
        for (const [field, type] of fields) out.push(field, T[type][1], T[type][0]);
      }
      out.push(local);
      for (const [, type, key] of fields) put(type, values[key]);
    };
    const degrees = (d) => (d * 2 ** 31) / 180, time = (t) => t - EPOCH;
    const timer = (t, type) => message('event', { time: time(t), event: 0, type }); // 0 départ, 1 pause, 4 fin

    const first = points[0], last = points.at(-1);
    message('file', { type: 4, manufacturer: DEVELOPMENT, product: 1, created: time(first.time) });
    timer(first.time, 0);
    let paused = 0;
    points.forEach((p, i) => {
      const before = points[i - 1];
      if (before && p.time - before.time > 2) {
        paused += p.time - before.time;
        timer(before.time, 1);
        timer(p.time, 0);
      }
      message('record', { time: time(p.time), lat: degrees(p.lat), lon: degrees(p.lon), altitude: (p.altitude + 500) * 5, distance: p.distance * 100, speed: p.speed * 1000, power: p.power, cadence: Math.min(254, p.cadence), heart: p.heart && Math.min(254, p.heart) });
    });
    timer(last.time, 4);

    const mean = (values) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);
    const most = (key) => points.reduce((max, p) => Math.max(max, p[key]), 0);
    const elapsed = last.time - first.time, moving = elapsed - paused;
    const beats = points.map((p) => p.heart).filter((h) => h != null);
    const total = {
      time: time(last.time), type: 1, start: time(first.time), lat: degrees(first.lat), lon: degrees(first.lon), sport: CYCLING, subSport: VIRTUAL,
      elapsed: elapsed * 1000, timer: moving * 1000, distance: last.distance * 100,
      avgSpeed: moving ? (last.distance / moving) * 1000 : 0, maxSpeed: most('speed') * 1000,
      avgPower: mean(points.map((p) => p.power)), maxPower: most('power'),
      avgHeart: beats.length ? Math.min(254, mean(beats)) : null, maxHeart: beats.length ? Math.min(254, most('heart')) : null,
      avgCadence: Math.min(254, mean(points.map((p) => p.cadence).filter((c) => c > 0))), ...climbs(points.map((p) => p.altitude)),
    };
    message('lap', { ...total, event: 9, trigger: 7 });
    message('session', { ...total, event: 8, trigger: 0, firstLap: 0, laps: 1 });
    message('activity', { time: total.time, timer: total.timer, sessions: 1, kind: 0, event: 26, type: 1, local: total.time - new Date(last.time * 1000).getTimezoneOffset() * 60 });

    const header = new DataView(new ArrayBuffer(14));
    header.setUint8(0, 14); header.setUint8(1, 0x10); header.setUint16(2, 2195, true); header.setUint32(4, out.length, true);
    [...'.FIT'].forEach((c, i) => header.setUint8(8 + i, c.charCodeAt(0)));
    header.setUint16(12, crc(new Uint8Array(header.buffer, 0, 12)), true);
    const file = new Uint8Array(14 + out.length + 2);
    file.set(new Uint8Array(header.buffer));
    file.set(out, 14);
    const sum = crc(file.subarray(0, -2));
    file.set([sum & 255, sum >> 8], file.length - 2);
    return file;
  }

  Object.assign(window.__watthattan, { encodeFit, climbs });
})();
