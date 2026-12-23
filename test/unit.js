// Contrôles sans navigateur : node test/unit.js [fichier.fit]. Écrit au besoin la sortie d'essai pour la relire avec un autre outil.
const fs = require('fs'), path = require('path'), assert = require('assert');
const store = new Map();
let clock = 1_800_000_000_000; // ms
global.window = globalThis;
global.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
global.addEventListener = () => {};
Date.now = () => clock;
const load = (...files) => files.forEach((f) => (0, eval)(fs.readFileSync(path.join(__dirname, '../extension', f), 'utf8')));
load('geo.js', 'fit.js', 'ride.js', 'heart.js');
global.document = {};
load('hud.js');

// Cardio : 8 bits, 16 bits, contact perdu, valeur nulle
const heart = (...bytes) => __watthattan.heart.parseHeartRate(new DataView(new Uint8Array(bytes).buffer));
assert.deepEqual([heart(0x06, 142), heart(0x10, 71, 0, 4), heart(0x01, 0x2c, 1), heart(0x04, 90), heart(0, 0)], [142, 71, 300, null, null]);

// Points de référence calculés avec pyproj (EPSG:32618), en mètres du jeu
for (const [lat, lon, x, z] of [[40.7233, -74.0003, 0, 0], [40.7579, -73.9855, 1205.5338, -3855.1804], [40.70212, -74.01725, -1405.1916, 2367.2743], [40.8489, -73.94, 4924.0765, -14002.3525]]) {
  const [a, b] = __watthattan.toLatLon(x, z);
  assert(Math.abs(a - lat) < 2e-8 && Math.abs(b - lon) < 2e-8, `${a}, ${b} au lieu de ${lat}, ${lon}`);
}

// Braquet : en dents si les réglages correspondent au vélo, dans n'importe quel ordre
const hardest = { front: 2, fronts: 2, rear: 3, rears: 3 };
assert.equal(__watthattan.gearText(hardest, { rings: '50/34', cogs: '11 13 15' }).text, '50×11');
assert.equal(__watthattan.gearText({ ...hardest, front: 1, rear: 1 }, { rings: '34, 50', cogs: '15-13-11' }).text, '34×15');
assert.equal(__watthattan.gearText(hardest, { rings: '50', cogs: '' }).text, '2–3');

const roll = (seconds, watts, from = 0, bpm = null, speed = 5) => { for (let i = 0; i < seconds * 10; i++) { clock += 100; const s = from + i / 10; __watthattan.ride.record(0.1, { x: 5 * s, y: 10 + 5 * Math.sin(s / 60), z: 0 }, speed, watts, watts ? 85 : 0, bpm); } };
let { ride } = __watthattan;
roll(5, 0); assert.equal(ride.points.length, 0, 'rien avant le premier coup de pédale');
roll(120, 200); roll(60, 0, 120, null, 0); roll(60, 100, 120, 150);
assert(Math.abs(ride.distance - 900) < 1); assert(Math.abs(ride.duration - 180) <= 2, `${ride.duration} s`); // les deux bouts de chaque période comptent
ride.save(); load('ride.js'); ({ ride } = __watthattan);
assert(Math.abs(ride.distance - 900) < 1, 'sortie gardée après un rechargement');
ride.finish(); assert.equal(ride.duration, 0); assert(ride.hasLast);
const file = ride.fit();
assert.equal(String.fromCharCode(...file.subarray(8, 12)), '.FIT');
if (process.argv[2]) fs.writeFileSync(process.argv[2], file);
roll(30, 150); ride.save(); clock += 7 * 3600_000; load('ride.js'); ({ ride } = __watthattan);
assert.equal(ride.duration, 0, 'une vieille sortie est rangée'); assert.equal(JSON.parse(store.get('watthattan-derniere')).length, 31);
console.log('ok', ride.fileName, file.length, 'octets');
