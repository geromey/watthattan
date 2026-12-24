// Browser-free checks: node test/unit.js [file.fit]. Optionally writes the test ride so another tool can read it back.
const fs = require('fs'), path = require('path'), assert = require('assert');
const store = new Map();
let clock = 1_800_000_000_000; // ms
global.window = globalThis;
global.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
global.addEventListener = () => {};
Date.now = () => clock;
const load = (...files) => files.forEach((f) => (0, eval)(fs.readFileSync(path.join(__dirname, '../extension', f), 'utf8')));
load('geo.js', 'new-york.js', 'fit.js', 'ride.js', 'link.js', 'heart.js', 'power.js', 'controllers.js');
global.document = {};
load('hud.js', 'buttons.js', 'gears.js', 'crank.js', 'legs.js');

// Heart rate: 8 bits, 16 bits, contact lost, zero value
const heart = (...bytes) => __watthattan.heart.parseHeartRate(new DataView(new Uint8Array(bytes).buffer));
assert.deepEqual([heart(0x06, 142), heart(0x10, 71, 0, 4), heart(0x01, 0x2c, 1), heart(0x04, 90), heart(0, 0)], [142, 71, 300, null, null]);

// Pedals: frames recorded on Favero Assioma
const { parsePower, cadenceBetween } = __watthattan.power, frame = (hex) => parsePower(new DataView(new Uint8Array(hex.split(' ').map((b) => parseInt(b, 16))).buffer));
const [p1, p2] = ['23 00 84 00 5e 88 01 72 d8', '23 00 66 00 66 89 01 dd dc'].map(frame);
assert.deepEqual([p1.watts, p2.watts, p1.crank.turns], [132, 102, 392]); assert.equal(Math.round(cadenceBetween(p1.crank, p2.crank)), 54);
assert.equal(Math.round(cadenceBetween({ turns: 65535, time: 65000 }, { turns: 0, time: 488 })), 60, 'counters wrapped around');

// Zwift Play: old format, one controller per message; new format, both sides
const pad = (...bytes) => { const p = __watthattan.controllers.parsePad(new Uint8Array(bytes)); return p && [[...p.buttons].sort().join(), p.L, p.R]; };
assert.deepEqual(pad(7, 8, 0, 16, 1, 24, 1, 32, 0, 40, 1, 48, 1, 56, 1, 64, 0), ['R.A', 0, 0]);
assert.deepEqual(pad(7, 8, 1, 16, 1, 24, 0, 32, 1, 40, 1, 48, 0, 56, 1, 64, 199, 1), ['L.left,L.side', -100, 0]);
assert.deepEqual(pad(0x23, 8, 0xff, 0xff, 0xff, 0xff, 0x0f, 26, 5, 8, 1, 16, 200, 1), ['', 0, 100]);
assert.deepEqual(pad(0x23, 8, 0xef, 0xfd, 0xff, 0xff, 0x0f, 26, 4, 8, 0, 16, 59), ['L.side,R.A', -30, 0]);
assert.equal(pad(0x15), null);
// Frames recorded on real controllers (old format): paddles fully pressed, keep-alive, battery, status
const hex = (s) => pad(...s.split(' ').map((b) => parseInt(b, 16)));
assert.deepEqual(hex('07 08 00 10 01 18 01 20 01 28 01 30 01 38 01 40 c7 01 48 00'), ['', 0, -100]);
assert.deepEqual(hex('07 08 01 10 01 18 01 20 01 28 01 30 01 38 01 40 c8 01 48 00'), ['', 100, 0]);
assert.deepEqual(hex('07 08 01 10 01 18 01 20 01 28 01 30 01 38 01 40 00 48 00'), ['', 0, 0]);
for (const other of ['19 10 4c', '2a 08 52 12 10 12 0e 08 18 10 00 18 90 03 22 05 ff ff ff ff 1f', '52 69 64 65 4f 6e']) assert.equal(hex(other), null);

// Reference points computed with pyproj (EPSG:32618), in game meters
for (const [lat, lon, x, z] of [[40.7233, -74.0003, 0, 0], [40.7579, -73.9855, 1205.5338, -3855.1804], [40.70212, -74.01725, -1405.1916, 2367.2743], [40.8489, -73.94, 4924.0765, -14002.3525]]) {
  const [a, b] = __watthattan.toLatLon(x, z);
  assert(Math.abs(a - lat) < 2e-8 && Math.abs(b - lon) < 2e-8, `${a}, ${b} instead of ${lat}, ${lon}`);
}

// Gear: the position on the bike
assert.deepEqual(__watthattan.gearText({ front: 2, fronts: 2, rear: 13, rears: 13 }), { text: '2–13', detail: 'gear' });

// Units: kilometers by default, miles on request, always with a decimal point
const shown = (units) => [['speed', 10], ['distance', 16093.44], ['ascent', 100]].map(([kind, value]) => __watthattan.measure(kind, value, units).join(' '));
assert.deepEqual(shown('km'), ['36.0 km/h', '16.09 km', '100 m gain']); assert.deepEqual(shown(undefined), shown('km'));
assert.deepEqual(shown('mi'), ['22.4 mph', '10.00 mi', '328 ft gain']);

// Virtual shifting: nothing changes in the real gear, twice the ratio asks for twice the force
const { virtualGrade, realRatio, RATIOS } = __watthattan.gears, newtons = 85 * 9.81, uphill = newtons * (0.05 + 0.005);
assert(Math.abs(virtualGrade(uphill, newtons, 0.005, 2.5, 2.5) - 5) < 1e-9); assert(Math.abs(virtualGrade(uphill, newtons, 0.005, 5, 2.5) - 10.5) < 1e-9);
assert.deepEqual([realRatio('34×14'), realRatio('14x34'), realRatio('34'), realRatio('')], [34 / 14, null, null, null]);
assert(RATIOS.length === 24 && RATIOS.every((r, i) => !i || r > RATIOS[i - 1]));

// Buttons: press on release if there is a long press, at once otherwise; virtual gears within bounds
const W = __watthattan, sent = [], wait = (ms) => { now += ms; }; let now = 1000;
performance.now = () => now;
Object.assign(W, { settings: { virtual: true, realGear: '34×14' }, save() {}, trainer: { controllable: true, hasGears: false, refresh: () => sent.push('refresh') } });
const hold = (id, ms) => { W.press(id); wait(ms); W.buttons.longPresses(); const up = W.buttons.level('lookUp', 0.5, 1); W.release(id); return up; };
assert.equal(hold('L.up', 100), 0); assert.equal(W.gears.current.virtual, 13); assert.deepEqual(sent, ['refresh']);
W.press('L.up'); wait(700); W.buttons.longPresses(); assert.equal(W.buttons.level('lookUp', 0.5, 1), 0.5); wait(1000); assert.equal(W.buttons.level('lookUp', 0.5, 1), 1); W.release('L.up');
assert.equal(W.gears.current.virtual, 13, 'a long press does not shift'); assert.equal(W.buttons.level('lookUp', 0.5, 1), 0);
W.press('L.up'); W.release('L.up', true); assert.equal(W.gears.current.virtual, 13, 'a lost controller does not shift');
for (let i = 0; i < 30; i++) hold('L.down', 50); assert.equal(W.gears.current.virtual, 1); for (let i = 0; i < 30; i++) hold('L.up', 50); assert.equal(W.gears.current.virtual, 24);
assert.equal(W.gearText(W.gears.current).detail, 'ratio 5.49');
W.press('R.A'); assert(W.buttons.pulsing(0)); W.release('R.A'); W.buttons.set('R.A', ['bell', 'none']); W.press('R.A'); assert(W.buttons.pulsing(13)); W.release('R.A');
W.press(1); assert.deepEqual(W.buttons.pressed, ['front left']); W.press(6); assert(W.buttons.level('brake', 0.2, 0.6) >= 0.2); W.buttons.dropBike(); assert.deepEqual(W.buttons.pressed, []);
W.buttons.reset(W.buttons.DEVICES[1]); assert.deepEqual(W.buttons.binding('R.A'), ['hop', 'none']); assert.deepEqual(W.buttons.binding(3), ['none', 'none']);
W.settings.buttons = { 1: ['gone', 'view'] }; assert.deepEqual(W.buttons.binding(1), ['hop', 'view'], 'an unknown action falls back to the default');
assert(W.buttons.DEVICES.every((d) => Object.keys(d.buttons).every((id) => W.buttons.DEFAULTS[id]))); assert(![3, 4, 9, 10].some((bit) => bit in W.buttons.DEVICES[0].buttons));
W.trainer.hasGears = true; assert.equal(W.gears.active, false, 'never with a bike that has gears');

// Pedaling: a rider whose crank passes the pedals' sensor at an angle the extension does not know
{
  const { crank, legs } = W;
  const near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), track = crank.tracker(), DT = 1 / 60, SENSOR = 2.1; let real = 0, seconds = 0, turns = 65530, at = 60, sent = 0; now = 5000;
  const from = { rpm: 0, track }, ride = (length, rpm) => { let worst = 0; for (let t = 0; t < length; t += DT) {
    const before = Math.floor((real - SENSOR) / (2 * Math.PI)); real += (rpm / 60) * 2 * Math.PI * DT; seconds += DT; now += DT * 1000; from.rpm = Math.round(rpm * 2) / 2;
    if (Math.floor((real - SENSOR) / (2 * Math.PI)) > before) { turns = (turns + 1) & 0xffff; at = seconds + 60 - ((((real - SENSOR) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / ((rpm / 60) * 2 * Math.PI); }
    if (seconds - sent > 0.25) { sent = seconds; track.add({ turns, time: Math.round(at * 1024) & 0xffff }, now + 40 + 60 * Math.abs(Math.sin(seconds * 7))); }
    crank.step(DT, now, from); worst = Math.max(worst, near(crank.angle, real)); } return worst; };
  ride(10, 85); while (near(real, Math.PI / 2) > 0.08) ride(DT, 85);
  crank.align(); ride(10, 85); assert(ride(30, 85.2) < 0.35, 'stays with the rider'); ride(8, 60); assert(ride(20, 60) < 0.35, 'and at another cadence');
  ride(2, 0); const stopped = crank.angle; ride(1, 0); assert(near(stopped, crank.angle) < 1e-2, 'stops with the rider'); real -= 2; ride(12, 95); assert(ride(20, 95) < 0.4, 'found again after pedaling backwards');
  const saved = W.settings.pedalAngle; crank.step(DT, now, { rpm: 90, track: null }); crank.align(); assert.equal(W.settings.pedalAngle, saved, 'a cadence alone has no position');
  // Exact turns at 90 rpm, 20 frames per second: the avatar must not be ahead by a frame, 27 degrees here
  { let t = 0; const exact = { rpm: 90, track: { since: () => t % (60 / 90), lag: 0 } }; W.settings.pedalAngle = 0; for (; t < 15; t += 0.05) crank.step(0.05, t * 1000, exact); assert(near(crank.angle, ((t - 0.05) * 90 * 2 * Math.PI) / 60) < 0.02, 'in step even with slow frames'); W.settings.pedalAngle = saved; }
  // Parts and feet: from the game's angle to the rider's
  const c = Math.cos(0.4), s = Math.sin(0.4), world = [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 100, 5, -300, 1], spun = (a) => { const [r1, r2] = [Math.cos(a), Math.sin(a)], e = [...world]; for (let i = 0; i < 3; i++) { e[4 + i] = world[4 + i] * r1 - world[8 + i] * r2; e[8 + i] = world[4 + i] * r2 + world[8 + i] * r1; } return { elements: e }; };
  crank.move('frame', { elements: world }); const shown = crank.move('crank', spun(0.7)).elements; spun(crank.angle).elements.slice(0, 12).forEach((v, i) => assert(Math.abs(v - shown[i]) < 1e-9)); assert(crank.turned);
  crank.move('pedalR', spun(0.1)); crank.move('pedalL', spun(0.1));
  const bones = [['thigh', 0.9, 0.45], ['calf', 0.62, 0.05], ['foot', 0.27, 0.16], ['ball', 0.145, 0.055]].map(([name, y, z]) => ({ name: `${name}_r`, y, z })), [{ from: old, to }] = crank.feet.slice(1), size = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), flat = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const leg = bones.map(({ name, y, z }) => (name === 'ball_r' ? [...flat, ...old] : [...flat, 0.15, y, z])), moved = legs.pedal(leg, bones, [crank.feet[1]]), spot = (list, i) => list[i].slice(9);
  assert(size(spot(moved, 3), to) < 1e-6, 'the foot is on the pedal'); for (const i of [1, 2, 3]) assert(Math.abs(size(spot(moved, i), spot(moved, i - 1)) - size(spot(leg, i), spot(leg, i - 1))) < 1e-6, 'the leg keeps its length');
  const ground = leg.map((m, i) => (i === 3 ? [...flat, 0.3, 0.03, 0.1] : m)); assert.deepEqual(legs.pedal(ground, bones, [crank.feet[1]]), ground, 'a foot on the ground stays there');
  for (let i = 0; i < 300; i++) crank.step(DT, now, null); const own = spun(0.7); crank.move('frame', { elements: world }); assert.equal(crank.move('crank', own), own, 'without a cadence, the game pedals'); assert(!crank.turned);
}

const roll = (seconds, watts, from = 0, bpm = null, speed = 5) => { for (let i = 0; i < seconds * 10; i++) { clock += 100; const s = from + i / 10; __watthattan.ride.record(0.1, { x: 5 * s, y: 10 + 5 * Math.sin(s / 60), z: 0 }, speed, watts, watts ? 85 : 0, bpm); } };
let { ride } = __watthattan;
roll(5, 0); assert.equal(ride.points.length, 0, 'nothing before the first pedal stroke');
roll(120, 200); roll(60, 0, 120, null, 0); roll(60, 100, 120, 150);
assert(Math.abs(ride.distance - 900) < 1); assert(Math.abs(ride.duration - 180) <= 2, `${ride.duration} s`); // both ends of each period count
ride.save(); load('ride.js'); ({ ride } = __watthattan);
assert(Math.abs(ride.distance - 900) < 1, 'ride kept after a reload');
ride.finish(); assert.equal(ride.duration, 0); assert(ride.hasLast);
const file = ride.fit(), name = ride.fileName;
assert.equal(String.fromCharCode(...file.subarray(8, 12)), '.FIT');
if (process.argv[2]) fs.writeFileSync(process.argv[2], file);
roll(30, 150); ride.save(); clock += 7 * 3600_000; load('ride.js'); ({ ride } = __watthattan);
assert.equal(ride.duration, 0, 'an old ride is archived'); assert.equal(JSON.parse(store.get('watthattan-last-ride')).length, 31);
store.set('watthattan-derniere', store.get('watthattan-last-ride')); store.delete('watthattan-last-ride'); load('ride.js');
assert(__watthattan.ride.hasLast && !store.has('watthattan-derniere'), 'a ride saved before 0.9.0 is moved over');

// Settings: what the other city shared wins, only changes are sent, and older settings of this site are passed on
{
  const listeners = {}, sent = [];
  global.CustomEvent = class { constructor(type, { detail } = {}) { Object.assign(this, { type, detail }); } };
  global.addEventListener = (type, f) => { listeners[type] = f; }; global.dispatchEvent = (e) => { if (e.type === 'watthattan-change') sent.push(JSON.parse(e.detail)); };
  store.set('watthattan', JSON.stringify({ weight: 60, climb: 50 })); load('settings.js');
  const { settings } = __watthattan;
  assert.deepEqual([settings.weight, settings.climb, settings.units], [60, 50, 'km']);
  listeners['watthattan-shared']({ detail: JSON.stringify({ settings: { weight: 82 }, cities: 'page' }) });
  assert.deepEqual([settings.weight, settings.climb, __watthattan.cities], [82, 50, 'page']); assert.deepEqual(sent, [{ climb: 50 }]);
  settings.units = 'mi'; (settings.buttons ??= {})[1] = ['bell', 'none']; __watthattan.save(); __watthattan.save();
  assert.deepEqual(sent.slice(1), [{ units: 'mi', buttons: { 1: ['bell', 'none'] } }]);
}

// London: origin, then the street the game picks for Elizabeth Tower
const timer = global.setInterval; let attach, frame60;
global.setInterval = (f) => { attach = f; }; global.requestAnimationFrame = (f) => { frame60 = f; }; load('london.js'); global.setInterval = timer;
{
  const [a, b] = __watthattan.toLatLon(0, 0), [c, d] = __watthattan.toLatLon(244.48812, 785.57476);
  assert(Math.abs(a - 51.508) + Math.abs(b + 0.1281) < 1e-9); assert(Math.abs(c - 51.5007) < 4e-4 && Math.abs(d + 0.1246) < 4e-4);
  assert.equal(__watthattan.game.rider, undefined);
  // Without pedaling, on a fake bike at 60 frames per second: a gentle slowdown, then a stop without creeping
  const bike = { v: 0, crank: 0, update() {}, feel: { update() {} } }, buttons = Array.from({ length: 17 }, () => ({ value: 0, pressed: false }));
  global.LDN = { bike, I: {}, mode: 'ride', act() {} }; Object.defineProperty(global, 'navigator', { configurable: true, value: { getGamepads: () => [{ buttons, axes: [0, 0, 0, 0] }] } });
  const L = __watthattan; Object.assign(L, { pedalling: () => true, state: { watts: 0, speed: 0 } }); attach(); assert(frame60, 'attached to the game'); frame60(now + 16);
  const coast = (kmh, watts = 0) => { let t = 0; L.state.watts = watts; bike.v = L.state.speed = kmh / 3.6; bike.update(0, { steer: 0 }); for (; t < 30 && bike.v > 0; t += 1 / 60) { const v = L.state.speed; L.state.speed = Math.max(0, v - ((0.24 * v * v) / 85 + 9.81 * 0.005) / 60); bike.update(1 / 60, { steer: 0 }); } return t; };
  const stops = [20, 3].map((kmh) => coast(kmh)); assert(stops[0] > 9 && stops[0] < 15, `${stops[0]} s from 20 km/h`); assert(stops[1] > 0.4 && stops[1] < 1.2, `${stops[1]} s from 3 km/h`);
  assert(coast(3, 100) > 10, 'nothing more is lost while pedaling');
}
console.log('ok', name, file.length, 'bytes');
process.exit(0); // legs.js keeps waiting for the city
