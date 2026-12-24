// Menu behind ⚙: devices drawn as the stations of a subway line, then the ride and the settings.
(() => {
  'use strict';
  const W = window.__watthattan;
  const STYLE = `
    #watthattan { --line: #fccc0a; color-scheme: dark; --hud: clamp(13px, 1.05vw, 34px); --top: max(60px + var(--hud) * 2.65 + 10px, var(--hud) * 7.5); position: fixed; top: var(--top); right: 14px; z-index: 2147483647; box-sizing: border-box; width: 25em; max-height: calc(100vh - var(--top) - 14px); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #666 transparent; padding: 1em 1.2em 1.2em; border-top: 3px solid #fff; border-radius: 0 0 6px 6px; background: #0b0b0df5; color: #fff; font: 400 clamp(14px, .8vw, 26px)/1.3 "Helvetica Neue", Helvetica, Arial, sans-serif; }
    #watthattan * { box-sizing: border-box; }
    #watthattan h2 { all: unset; display: block; font-size: 1.5em; font-weight: 700; letter-spacing: -.02em; }
    #watthattan h3 { all: unset; display: block; margin-top: .9em; padding-top: .9em; border-top: 1px solid #ffffff2e; font-size: 1.1em; font-weight: 700; }
    #watthattan .wh-row { display: flex; align-items: center; justify-content: space-between; gap: 1em; min-height: 2.9em; }
    #watthattan .wh-text { flex: 1; min-width: 0; }
    #watthattan .wh-name { font-weight: 700; }
    #watthattan .wh-status { color: #c0c4ca; font-size: .92em; overflow-wrap: anywhere; }
    #watthattan .wh-status:empty { display: none; }
    #watthattan .wh-stop { position: relative; min-height: 3.4em; padding-left: 2.1em; }
    #watthattan .wh-stop::before { content: ""; position: absolute; left: .5em; top: 0; bottom: 0; width: .36em; background: #4b4e54; }
    #watthattan .wh-stop.wh-first::before { top: 50%; }
    #watthattan .wh-stop.wh-last::before { bottom: 50%; }
    #watthattan .wh-stop::after { content: ""; display: grid; place-items: center; font-weight: 700; line-height: 1; position: absolute; left: .68em; top: 50%; width: 1.25em; height: 1.25em; transform: translate(-50%, -50%); border: .2em solid #8b8f96; border-radius: 50%; background: #0b0b0d; }
    #watthattan .wh-stop[data-state=on]::before { background: var(--line); }
    #watthattan .wh-stop[data-state=on]::after { content: "✓"; border-color: var(--line); background: var(--line); color: #0b0b0d; }
    #watthattan .wh-stop[data-state=busy]::after { border-color: var(--line); animation: watthattan-wait 1s ease-in-out infinite alternate; }
    #watthattan .wh-stop[data-state=warn]::after { content: "!"; border-color: #ff6319; background: #ff6319; color: #0b0b0d; }
    #watthattan .wh-stop[data-state=warn] .wh-status { color: #ff9a66; }
    #watthattan button { all: unset; flex: none; box-sizing: border-box; min-height: 2.3em; padding: .45em .95em; border-radius: 4px; background: #34373c; color: #fff; font-weight: 700; text-align: center; cursor: pointer; }
    #watthattan button:hover { background: #4b4e54; }
    #watthattan button.wh-main { background: var(--line); color: #0b0b0d; }
    #watthattan button.wh-main:hover { background: #ffe066; }
    #watthattan button:disabled { opacity: .55; cursor: default; }
    #watthattan .wh-choice { display: flex; padding: 2px; border-radius: 6px; background: #26282c; }
    #watthattan .wh-choice button { background: none; min-height: 2em; padding: .3em .8em; }
    #watthattan .wh-choice button[aria-pressed=true] { background: #fff; color: #0b0b0d; }
    #watthattan input[type=text] { all: unset; box-sizing: border-box; width: 4.6em; height: 2.2em; padding: 0 .6em; border: 1px solid #6d7178; border-radius: 4px; background: #1c1e21; color: #fff; text-align: right; cursor: text; }
    #watthattan .wh-teeth { flex-wrap: wrap; gap: .3em 1em; padding: .35em 0; }
    #watthattan .wh-teeth input[type=text] { width: 100%; text-align: left; }
    #watthattan .wh-wrong .wh-status { color: #ff9a66; }
    #watthattan .wh-wrong input[type=text] { border-color: #ff6319; }
    #watthattan input::placeholder { color: #9a9ea5; }
    #watthattan input[type=range] { flex: 1; max-width: 9em; margin: 0; accent-color: var(--line); cursor: pointer; }
    #watthattan .wh-switch { position: relative; width: 3.2em; min-height: 1.8em; padding: 0; border-radius: 1em; }
    #watthattan .wh-switch::after { content: ""; position: absolute; top: .25em; left: .25em; width: 1.3em; height: 1.3em; border-radius: 50%; background: #fff; transition: left .12s; }
    #watthattan .wh-switch[aria-checked=true] { background: var(--line); }
    #watthattan .wh-switch[aria-checked=true]::after { left: 1.65em; background: #0b0b0d; }
    #watthattan .wh-top { display: flex; align-items: center; gap: .8em; }
    #watthattan .wh-hint { margin: .7em 0; color: #c0c4ca; font-size: .92em; }
    #watthattan .wh-keys { display: grid; grid-template-columns: 1fr 7.8em 7.8em; gap: .4em; align-items: center; margin: .9em 0 1em; }
    #watthattan .wh-hint + .wh-choice button { flex: 1; }
    #watthattan .wh-keys .wh-head { color: #c0c4ca; font-size: .92em; }
    #watthattan .wh-key { padding: .3em 0 .3em .5em; border-left: .3em solid transparent; font-weight: 700; white-space: nowrap; }
    #watthattan .wh-key.wh-lit { border-color: var(--line); color: var(--line); }
    #watthattan select { box-sizing: border-box; width: 100%; height: 2.2em; padding: 0 .3em; border: 1px solid #6d7178; border-radius: 4px; background: #1c1e21; color: #fff; font: inherit; cursor: pointer; }
    #watthattan .wh-amount { display: flex; align-items: center; gap: .5em; }
    #watthattan .wh-amount span { min-width: 1.4em; color: #c0c4ca; }
    #watthattan output { min-width: 3em; text-align: right; font-variant-numeric: tabular-nums; }
    #watthattan :is(button, input, select):focus-visible { outline: 2px solid var(--line); outline-offset: 2px; }
    @keyframes watthattan-wait { to { border-color: #4b4e54; } }
    @media (prefers-reduced-motion: reduce) { #watthattan .wh-stop::after { animation: none !important; } #watthattan .wh-switch::after { transition: none; } }`;

  // Open at first, closes once the ride begins.
  let open = true, rolled = false;
  W.menu = { show: (value) => { open = value; if (value) rolled = false; }, toggle: () => { open = !open; rolled = true; }, get open() { return open; } };

  // One station per device. status() returns [state, text]: "on", "off" or "warn" (lost or failed).
  const reading = (device, value, unit) => (value === null ? ['warn', `${device.name} · no signal`] : ['on', `${device.name} · ${value} ${unit}`]);
  const DEVICES = [
    {
      key: 'trainer', name: 'Trainer', connect: () => W.trainer.connect(), done: () => W.state.mode === 'trainer',
      status() {
        const { mode, message } = W.state, text = [window.__fw?.ctx?.rider ? message : 'Game loading…', ...W.buttons.pressed].join(' · ');
        return [/lost|Failed|— no/.test(message) ? 'warn' : mode === 'trainer' ? 'on' : 'off', text];
      },
    },
    { key: 'power', name: 'Power pedals', connect: () => W.power.connect(), done: () => W.power.connected, status: () => W.power.connected && reading(W.power, W.power.fresh ? Math.round(W.power.watts) : null, 'W') },
    { key: 'heart', name: 'Heart rate', connect: () => W.heart.connect(), done: () => W.heart.connected, status: () => W.heart.connected && reading(W.heart, W.heart.bpm, 'bpm') },
    { key: 'play', name: 'Zwift Play', connect: () => W.controllers.connect(), done: () => W.controllers.count > 1, status: () => W.controllers.count > 0 && ['on', W.controllers.name] },
  ];

  function build() {
    W.addStyle(STYLE);
    const { settings } = W, box = document.createElement('div');
    box.id = 'watthattan';
    const add = (parent, tag, props = {}) => parent.appendChild(Object.assign(document.createElement(tag), props));
    const set = (node, text) => { if (node.textContent !== text) node.textContent = text; };
    // The name identifies the button in the tests. blur() gives the keys back to the game.
    const button = (parent, name, textContent, action, className = '') => add(parent, 'button', { type: 'button', name, textContent, className, onclick: ({ currentTarget }) => { currentTarget.blur(); action(); } });
    const home = add(box, 'div'), page = add(box, 'div'); // main menu, and the page that maps the buttons
    const line = (name, className = '', about = '') => {
      const row = add(home, 'div', { className: `wh-row ${className}` }), text = add(row, 'div', { className: 'wh-text' });
      add(text, 'div', { className: 'wh-name', textContent: name });
      return { row, status: add(text, 'div', { className: 'wh-status', textContent: about }) };
    };

    add(home, 'h2', { textContent: 'WattHattan' });
    const stops = DEVICES.map((device, i) => {
      const { row, status } = line(device.name, `wh-stop ${i === 0 ? 'wh-first' : ''} ${i === DEVICES.length - 1 ? 'wh-last' : ''}`);
      let busy = false, note = '';
      status.setAttribute('role', 'status');
      const link = button(row, device.key, 'Connect', async () => {
        busy = true; note = ''; update();
        try { note = (await device.connect()) || ''; } finally { busy = false; update(); }
      }, i === 0 ? 'wh-main' : '');
      link.setAttribute('aria-label', `Connect: ${device.name}`);
      const update = () => {
        const [state, text] = device.status() || [note.startsWith('Failed') ? 'warn' : 'off', note || 'Not connected'];
        row.dataset.state = busy ? 'busy' : state;
        set(status, busy ? 'Connecting…' : note && text !== note ? `${text} · ${note}` : text);
        set(link, device.key === 'play' && W.controllers.count === 1 ? 'Add second' : 'Connect');
        link.disabled = busy;
        link.style.display = device.done() ? 'none' : '';
      };
      return update;
    });

    // Text fields, because type="number" follows the browser's language and may show a comma.
    const field = (parent, label, key, min, max, unit) => {
      const amount = add(parent, 'div', { className: 'wh-amount' }), input = add(amount, 'input', { type: 'text', inputMode: 'decimal', value: settings[key], ariaLabel: label });
      add(amount, 'span', { textContent: unit });
      input.onchange = () => {
        const text = input.value.trim(), value = Number(text.replace(',', '.'));
        if (text !== '' && value >= min && value <= max) { settings[key] = value; W.save(); }
        input.value = settings[key];
      };
    };

    const noTrainer = line('No trainer?');
    field(noTrainer.row, 'Simulated watts', 'simWatts', 0, 1000, 'W');
    const sim = button(noTrainer.row, 'simulate', 'Simulate', W.trainer.simulate);

    add(home, 'h3', { textContent: 'Ride' });
    const ride = line('Recording');
    const last = button(ride.row, 'last', 'Last FIT', W.download);
    let saved = false;
    const finish = button(ride.row, 'finish', 'Finish ride', () => { W.ride.finish(); W.download(); saved = true; }, 'wh-main');
    const map = line('Map');
    let mapNote = '';
    button(map.row, 'map', 'Open map', async () => { mapNote = await W.map.open(); });

    add(home, 'h3', { textContent: 'Settings' });
    button(line('Buttons', '', 'Kickr Bike Shift and Zwift Play').row, 'buttons', 'Change', () => { pickDevice(); show(page); });
    const choice = add(line('Units').row, 'div', { className: 'wh-choice' });
    const units = [['km', 'Kilometers'], ['mi', 'Miles']].map(([value, text]) => [value, button(choice, value, text, () => { settings.units = value; W.save(); showUnits(); })]);
    const showUnits = () => { for (const [value, b] of units) b.setAttribute('aria-pressed', (settings.units === 'mi' ? 'mi' : 'km') === value); };
    showUnits();
    field(line('Weight').row, 'Weight in kilograms', 'weight', 30, 200, 'kg');
    const hills = line('Hill feel').row;
    const slider = add(hills, 'input', { type: 'range', min: 0, max: 100, step: 1, value: settings.climb, ariaLabel: 'Hill feel in percent' });
    const percent = add(hills, 'output', { textContent: `${settings.climb}%` });
    slider.oninput = () => { settings.climb = Number(slider.value); percent.textContent = `${slider.value}%`; };
    slider.onchange = () => { W.save(); slider.blur(); };

    // Virtual shifting: only for a trainer without gears of its own
    const shifting = line('Virtual shifting');
    const toggle = button(shifting.row, 'virtual', '', () => { settings.virtual = !settings.virtual; W.save(); W.trainer.refresh(); updateShifting(); }, 'wh-switch');
    toggle.setAttribute('role', 'switch'); toggle.setAttribute('aria-label', 'Virtual shifting');
    const realGear = line('Real gear'), realInput = add(realGear.row, 'input', { type: 'text', value: settings.realGear, placeholder: '34×14', ariaLabel: 'Real gear: chainring and sprocket teeth' });
    realInput.onchange = () => { settings.realGear = realInput.value.trim(); W.save(); W.trainer.refresh(); updateShifting(); };
    const updateShifting = () => {
      const { hasGears, controllable } = W.trainer, connected = W.state.mode === 'trainer', gear = W.gears.current, known = W.gears.realRatio(settings.realGear);
      toggle.setAttribute('aria-checked', !!settings.virtual && !hasGears);
      toggle.disabled = hasGears;
      set(shifting.status, hasGears ? 'Not needed: this bike has its own gears'
        : !settings.virtual ? 'For a trainer without gears'
        : gear ? `Gear ${gear.virtual} of ${gear.count}`
        : connected && !controllable ? 'This trainer does not accept resistance commands' : 'Starts once the trainer is connected');
      realGear.row.style.display = settings.virtual && !hasGears ? '' : 'none';
      realGear.row.classList.toggle('wh-wrong', !known);
      set(realGear.status, known ? 'Chainring × sprocket in use' : 'Enter two numbers, such as 34×14');
    };

    const teeth = [['Chainring teeth', 'rings', 'fronts', '50 34'], ['Sprocket teeth', 'cogs', 'rears', '11 12 13 …']].map(([label, key, count, example]) => {
      const { row, status } = line(label, 'wh-teeth');
      const input = add(row, 'input', { type: 'text', value: settings[key], placeholder: example, ariaLabel: label });
      input.onchange = () => { settings[key] = input.value.trim(); W.save(); };
      return () => { // only for a bike that reports its gear; the number of values must match
        row.style.display = W.state.gear ? '' : 'none';
        const wanted = W.state.gear?.[count], found = settings[key].match(/\d+/g)?.length ?? 0, wrong = !!wanted && !!found && found !== wanted;
        row.classList.toggle('wh-wrong', wrong);
        set(status, wrong ? `The bike has ${wanted}, you entered ${found}` : '');
      };
    });

    // Second page: one line per button, with what a press and a long press do
    const top = add(page, 'div', { className: 'wh-top' });
    button(top, 'back', '‹ Back', () => show(home));
    add(top, 'h2', { textContent: 'Buttons' });
    add(page, 'div', { className: 'wh-hint', textContent: 'Press a button to find its line. Looking, steering and braking last as long as you hold it. Gears need virtual shifting. Align pedals, for power pedals: press it while pedaling, when your right foot is at the bottom.' });
    const tabs = add(page, 'div', { className: 'wh-choice' }), table = add(page, 'div', { className: 'wh-keys' });
    let device = W.buttons.DEVICES[0], keys = [];
    const tabButtons = W.buttons.DEVICES.map((d) => [d, button(tabs, d.key, d.name, () => showDevice(d))]);
    const showDevice = (chosen) => {
      device = chosen;
      for (const [d, b] of tabButtons) b.setAttribute('aria-pressed', d === device);
      table.replaceChildren();
      for (const textContent of ['Button', 'Press', 'Long press']) add(table, 'div', { className: 'wh-head', textContent });
      keys = Object.entries(device.buttons).map(([id, name]) => {
        const label = add(table, 'div', { className: 'wh-key', textContent: name });
        const selects = ['press', 'long press'].map((when, i) => {
          const select = add(table, 'select', { name: `${id} ${when}`, ariaLabel: `${name}, ${when}` });
          for (const [value, action] of Object.entries(W.buttons.ACTIONS)) add(select, 'option', { value, textContent: action.label });
          select.value = W.buttons.binding(id)[i];
          select.onchange = () => { W.buttons.set(id, selects.map((s) => s.value)); select.blur(); };
          return select;
        });
        return () => label.classList.toggle('wh-lit', W.buttons.recent(id));
      });
    };
    const pickDevice = () => showDevice(W.buttons.DEVICES[W.controllers.count && !W.trainer.hasGears ? 1 : 0]);
    button(page, 'reset', 'Reset these buttons', () => { W.buttons.reset(device); showDevice(device); });
    const show = (shown) => { for (const part of [home, page]) part.style.display = part === shown ? '' : 'none'; box.scrollTop = 0; };
    pickDevice(); show(home);

    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'click', 'keydown', 'keyup']) box.addEventListener(type, (e) => e.stopPropagation());
    document.body.append(box);
    setInterval(() => {
      const rider = window.__fw?.ctx?.rider, recording = W.ride.duration > 1;
      if (!rolled && W.pedalling() && W.state.watts > 0 && rider?.speed > 1) { rolled = true; open = false; }
      box.style.display = open ? '' : 'none';
      for (const update of [...stops, ...teeth, ...keys, updateShifting]) update();
      noTrainer.row.style.display = W.state.mode === 'trainer' ? 'none' : '';
      set(sim, W.state.mode === 'sim' ? 'Stop' : 'Simulate');
      if (recording) saved = false;
      set(ride.status, recording ? `${W.measure('distance', W.ride.distance, settings.units).join(' ')} · ${W.clock(W.ride.duration)}` : saved ? 'FIT file saved to Downloads' : 'Starts when you pedal');
      finish.style.display = recording ? '' : 'none';
      if (open) last.style.display = W.ride.hasLast ? '' : 'none'; // reads the whole saved ride: only when visible
      set(map.status, mapNote || 'Opens on your second screen');
    }, 250);
  }
  if (document.body) build(); else addEventListener('DOMContentLoaded', build);
})();
