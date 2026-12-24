// Turns the avatar's cranks and legs with the rider's own. The game turns them from its speed, 74 rpm at most.
// The cadence gives the pace. Power pedals, which date each crank turn, also give the position once aligned.
// After a stop the feet may be anywhere, even after pedaling backwards: the next turn dated by the pedals tells again.
(() => {
  'use strict';
  const W = window.__watthattan;
  const TAU = 2 * Math.PI, wrap = (a) => a - TAU * Math.round(a / TAU);
  // The game's cranks, in the bike's axes (meters): angle 0 with the right pedal in front, a quarter turn with it at the bottom.
  const CENTER = [0, 0.295, 0.12], ARM = 0.17, PEDAL = 0.166, CHAIN = [0, 0.2014, 0.9795], LINK = 0.0254, COG = 0.072;
  const contact = (s, a) => [s * PEDAL, CENTER[1] - s * Math.sin(a) * ARM, CENTER[2] - s * Math.cos(a) * ARM];
  const ankle = (s, a) => 0.185 - 0.11 * Math.cos(a + (s * Math.PI) / 2 - 1.35); // the game's foot angle at half effort
  const FRESH = 3, WRAPPED = 50, SETTLING = 60; // seconds: turn too old to give a position; the sensor's 64 s clock may have wrapped around; delay still being learned

  // Places a sensor's last turn on the computer's clock. Messages arrive late by a varying delay: the shortest one seen counts.
  function tracker() {
    let last = null, sensor = 0, lag = Infinity, heard = 0, at = null;
    return {
      add({ turns, time }, now) {
        now /= 1000;
        const more = last ? (turns - last.turns) & 0xffff : 0;
        if (last && !more) return;
        if (more) {
          if (now - heard > WRAPPED || more > 250) lag = Infinity;        // long stop, or a sensor that started again
          const passed = ((time - last.time) & 0xffff) / 1024;
          sensor += passed; lag = Math.min(lag + passed * 0.0001, now - sensor); // the two clocks drift apart slowly
          at = sensor + lag;
        }
        last = { turns, time }; heard = now;
      },
      since: (now) => (at === null || now / 1000 - at > FRESH ? null : now / 1000 - at), // seconds since the last turn
      forget() { at = null; }, // the position waits for the next turn
      reset() { last = at = null; lag = Infinity; },
      get lag() { return lag; },
    };
  }

  let active = false, source = null, rate = 0, phase = 0; // rate in rad/s; phase: angle shown
  let offset = 0;  // angle shown minus the game's; fades out when the game takes over again
  let aligned = null; // last alignment: { track, lag, rate, at }
  let body = null; // the game's last frame matrix
  const feet = [-1, 1].map((s) => ({ s, from: null, to: null, turn: 0 })); // left, right: where the game's pedals are, where they go
  const turned = () => active || Math.abs(offset) > 1e-3;

  // from: { rpm, track } while the rider's cadence is known, otherwise null; track: only with pedals that date their turns
  function step(dt, now, from) {
    listen();
    active = !!from; source = from;
    if (!from) { offset *= Math.exp(-dt / 0.25); if (!turned()) offset = 0; rate = 0; return; }
    rate += ((from.rpm * TAU) / 60 - rate) * (1 - Math.exp(-dt / 0.2));
    if (!from.rpm) from.track?.forget();
    const since = from.track?.since(now) ?? null;
    if (aligned && (aligned.track !== from.track || now - aligned.at > SETTLING * 1000)) aligned = null;
    if (aligned && from.track.lag < aligned.lag) { // a shorter delay was seen since: the alignment must not move with it
      W.settings.pedalAngle = wrap(W.settings.pedalAngle + aligned.rate * (from.track.lag - aligned.lag)); aligned.lag = from.track.lag; W.save();
    }
    let pull = 0; // catches up with the sensor smoothly, never backwards; aims at the angle of this frame, once advanced
    if (since !== null) pull = Math.max(-0.35 * rate, Math.min(0.35 * rate, wrap(since * from.rpm * TAU / 60 + (W.settings.pedalAngle ?? 0) - phase - rate * dt) / 0.5));
    phase = wrap(phase + (rate + pull) * dt);
  }

  // Called when the rider's right foot is at the bottom. Remembered: the pedals date each turn at the same angle.
  function align() {
    const { rpm, track } = source ?? {}, now = performance.now(), since = track?.since(now) ?? null, pace = (rpm * TAU) / 60;
    if (since === null) return; // no pedals, or no turn yet
    W.settings.pedalAngle = wrap(Math.PI / 2 - since * pace);
    aligned = { track, lag: track.lag, rate: pace, at: now };
    W.save();
  }

  // The game's sounds of chain and freewheel follow these two values
  let rider = null;
  function listen() {
    const found = W.game.rider;
    if (!found || found === rider) return;
    rider = found;
    let { crank, pedalling } = rider;
    Object.defineProperty(rider, 'crank', { configurable: true, enumerable: true, get: () => (turned() ? phase : crank), set: (v) => { crank = v; } });
    Object.defineProperty(rider, 'pedalling', { configurable: true, enumerable: true, get: () => (active ? rate > 1 : pedalling), set: (v) => { pedalling = v; } });
  }

  // Takes the angle of the game's cranks, returns the one to show.
  function follow(game) {
    if (active) offset = wrap(phase - game); else phase = wrap(game + offset);
    return turned() ? phase : game;
  }

  // --- Parts of the bike: matrices of 16 values, by columns ---
  const along = (m, k, axis) => m[k] * body[axis] + m[k + 1] * body[axis + 1] + m[k + 2] * body[axis + 2];
  const tilt = (m) => -Math.atan2(along(m, 4, 8), along(m, 4, 4)); // angle of a part around the bike's x axis
  const placed = ([x, y, z], a) => { // in the bike's axes, turned by -a around x
    const c = Math.cos(a), s = Math.sin(a), e = [...body];
    for (let i = 0; i < 3; i++) { e[4 + i] = body[4 + i] * c - body[8 + i] * s; e[8 + i] = body[4 + i] * s + body[8 + i] * c; e[12 + i] += body[i] * x + body[4 + i] * y + body[8 + i] * z; }
    return { elements: e };
  };
  function move(part, matrix) {
    if (part === 'frame') { body = [...matrix.elements]; return matrix; }
    if (!body) return matrix;
    if (part === 'crank') {
      const game = tilt(matrix.elements);
      follow(game);
      if (!turned()) return matrix;
      for (const foot of feet) { foot.from = contact(foot.s, game); foot.to = contact(foot.s, phase); }
      const c = Math.cos(phase), s = Math.sin(phase), [, y, z] = CENTER;
      return placed([0, y - (y * c + z * s), z - (z * c - y * s)], phase);
    }
    if (!turned()) return matrix;
    if (part === 'chain') { const slip = (((phase * COG) % LINK) + LINK) % LINK; return placed(CHAIN.map((v) => v * slip), 0); }
    const foot = part === 'pedalR' ? feet[1] : part === 'pedalL' ? feet[0] : null;
    if (!foot?.to) return matrix;
    const angle = ankle(foot.s, phase); foot.turn = angle - tilt(matrix.elements);
    return placed(foot.to, angle);
  }

  W.crank = { tracker, step, align, follow, move, feet, get rate() { return active ? rate : null; }, // null: the game sets the pace
    get turned() { return turned() && !!feet[0].to; }, get angle() { return phase; } };
})();
