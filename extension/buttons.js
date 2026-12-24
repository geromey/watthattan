// Buttons of the Kickr Bike Shift and the Zwift Play controllers: what a press and a long press do. Changed in the menu.
(() => {
  'use strict';
  const W = window.__watthattan;
  const LONG = 600, PULSE = 150; // ms
  // pad: button of the game's gamepad; key: keyboard key; gear: virtual shifting; hold: acts for as long as it is held.
  // The city map goes through the keyboard: at street level, the game does not open it from a gamepad.
  const ACTIONS = {
    none: { label: 'Nothing' },
    left: { label: 'Steer left', hold: true }, right: { label: 'Steer right', hold: true }, brake: { label: 'Brake', hold: true },
    lookUp: { label: 'Look up', hold: true }, lookDown: { label: 'Look down', hold: true },
    gearUp: { label: 'Gear up', gear: 1 }, gearDown: { label: 'Gear down', gear: -1 },
    hop: { label: 'Hop', pad: 0 }, view: { label: 'Change view', pad: 3 }, bell: { label: 'Bell', pad: 13 }, map: { label: 'City map', key: 'KeyM' },
    align: { label: 'Align pedals', legs: true },
  };
  // Bike buttons are numbered by their bit. Its four shift levers are left out: they change the bike's own gears.
  const DEVICES = [
    { key: 'bike', name: 'Kickr Bike Shift', buttons: { 1: 'Front left', 2: 'Rear left', 5: 'Inner left', 8: 'Front right', 7: 'Rear right', 11: 'Inner right' } },
    { key: 'play', name: 'Zwift Play', buttons: { 'L.up': 'Up', 'L.down': 'Down', 'L.left': 'Left', 'L.right': 'Right', 'L.side': 'Left side', 'R.Y': 'Y', 'R.Z': 'Z', 'R.A': 'A', 'R.B': 'B', 'R.side': 'Right side' } },
  ];
  const DEFAULTS = { // [press, long press]
    1: ['hop', 'map'], 2: ['bell', 'view'], 5: ['left', 'none'], 8: ['lookUp', 'none'], 7: ['lookDown', 'none'], 11: ['right', 'none'],
    'L.up': ['gearUp', 'lookUp'], 'L.down': ['gearDown', 'lookDown'], 'L.left': ['left', 'none'], 'L.right': ['right', 'none'], 'L.side': ['bell', 'none'],
    'R.Y': ['view', 'none'], 'R.Z': ['bell', 'none'], 'R.A': ['hop', 'none'], 'R.B': ['map', 'none'], 'R.side': ['hop', 'none'],
  };
  const BRAKES = { 0: 'Left brake', 6: 'Right brake' }; // always brake

  const held = new Map();   // button -> { at: time pressed, longAt: time the long press began }
  const pulses = new Map(); // gamepad button -> end of the pulse
  let latest = { id: null, at: -Infinity };

  const binding = (id) => {
    if (id in BRAKES) return ['brake', 'none'];
    const chosen = W.settings.buttons?.[id];
    return [0, 1].map((i) => (chosen?.[i] in ACTIONS ? chosen[i] : DEFAULTS[id]?.[i] ?? 'none'));
  };

  function fire(name) {
    const { pad, key, gear, legs } = ACTIONS[name];
    if (pad !== undefined) pulses.set(pad, performance.now() + PULSE);
    if (gear) W.gears.shift(gear);
    if (legs) W.crank.align();
    if (key) setTimeout(() => { // outside the current frame's computation
      for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { code: key, bubbles: true, cancelable: true }));
    });
  }

  function longPresses() {
    const now = performance.now();
    for (const [id, state] of held) {
      const [, long] = binding(id);
      if (state.longAt || long === 'none' || now - state.at < LONG) continue;
      state.longAt = now;
      fire(long);
    }
  }

  // Without a long press, the action starts at once. Otherwise it waits for the release, to tell the two apart.
  function press(id) {
    if (held.has(id)) return;
    const [short, long] = binding(id);
    held.set(id, { at: performance.now(), longAt: 0 });
    latest = { id, at: performance.now() };
    if (long === 'none') fire(short);
  }

  function release(id, lost = false) {
    longPresses(); // a long press can end between two frames
    const state = held.get(id), [short, long] = binding(id);
    held.delete(id);
    if (state && !lost && !state.longAt && long !== 'none') fire(short);
  }

  // Buttons are on/off: a held action ramps up from `from` to 1. The first button pressed counts.
  function level(action, from, seconds) {
    const now = performance.now();
    return Math.max(0, ...[...held].map(([id, { at, longAt }]) => (binding(id)[longAt ? 1 : 0] === action ? Math.min(1, from + ((1 - from) * (now - (longAt || at))) / 1000 / seconds) : 0)));
  }

  Object.assign(W, { press, release });
  W.buttons = {
    ACTIONS, DEVICES, DEFAULTS, binding, level, longPresses,
    set(id, choice) { (W.settings.buttons ??= {})[id] = choice; W.save(); },
    reset(device) { for (const id of Object.keys(device.buttons)) delete W.settings.buttons?.[id]; W.save(); },
    pulsing: (pad) => performance.now() < (pulses.get(pad) ?? 0),
    recent: (id) => [...held.keys()].some((other) => String(other) === id) || (String(latest.id) === id && performance.now() - latest.at < 500),
    get pressed() { return [...held.keys()].filter((id) => typeof id === 'number').map((id) => (BRAKES[id] ?? DEVICES[0].buttons[id] ?? String(id)).toLowerCase()); },
    dropBike() { for (const id of [...held.keys()]) if (typeof id === 'number') held.delete(id); pulses.clear(); }, // keeps the controller buttons
  };
})();
