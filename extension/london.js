// What the other files need from Boris Bikes, the London game, and how to move its bike: it does not read gamepads.
// This city is flat, so the slope is always 0.
(() => {
  'use strict';
  const LAT = 51.508, LON = -0.1281, NORTH = 111260, EAST = 111320 * Math.cos((LAT * Math.PI) / 180); // game origin, then meters per degree
  const BRAKING = 7.6, REVERSE = 1.5; // m/s2 at full brake, as in the game; seconds of braking at a standstill before backing up
  // m/s2 lost without pedaling, on top of air and tires: a heavy city bike. More below 2 m/s, to stop instead of creeping.
  const coasting = (speed) => 0.3 + Math.max(0, 1 - speed / 2);
  const LOOK = 1.5, PADS = [[0, 'hop'], [3, 'view'], [13, 'bell']]; // rad/s; gamepad button -> action of the game
  const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

  let game = null, pad = null, braking = 0;
  const rider = {
    get state() { return game.mode === 'ride' ? 'riding' : 'above'; },
    get speed() { return game.bike.v; }, get yaw() { return game.bike.yaw; }, get braking() { return braking; }, pitch: 0,
    get at() { const { x, z } = game.bike.pos; return { x, y: 0, z }; }, // leaves out the curbs, the only relief
  };
  const W = window.__watthattan = {
    toLatLon: (x, z) => [LAT - z / NORTH, LON + x / EAST],
    game: {
      city: 'London', center: [-0.1262, 51.5025],
      get rider() { return game ? rider : undefined; }, // undefined while the game loads
      get paused() { return game?.mode === 'pause'; },
      get shown() { return !!game; },
    },
  };

  function attach({ bike }) {
    const { update } = bike, { update: feel } = bike.feel;
    let driven = false, left = null, stopped = 0; // driven: the watts set the speed; left: speed after the last frame
    let effort = 0, crank = bike.crank;           // crank: the game's own angle

    bike.update = function (dt, input, notify) {
      const s = W.state, mine = { ...input };
      braking = pad?.buttons[6].value ?? 0;
      driven = !!pad && W.pedalling() && !input.go && !input.brake; // the keyboard keeps its say
      if (pad) mine.steer = clamp(input.steer + pad.axes[0], -1, 1);
      if (!driven) {
        if (braking > 0.05) mine.brake = true;
        left = null;
        update.call(this, dt, mine, notify);
        s.speed = Math.max(0, this.v);
        return;
      }
      // Slowed down since the last frame by a car, a passer-by or a new place: start again from there.
      if (left !== null && this.v < left - 0.01) s.speed = clamp(this.v, 0, s.speed);
      s.speed = Math.max(0, s.speed - (BRAKING * braking + (s.watts > 0 ? 0 : coasting(s.speed))) * dt);
      stopped = braking > 0.05 && s.speed < 0.1 ? stopped + dt : 0;
      if (stopped > REVERSE) { mine.brake = true; mine.brakeHeld = stopped; } // the game backs up, to get away from a wall
      const free = this.v >= 0 && !mine.brake; // otherwise the game finishes bouncing or backing up
      if (free) this.v = s.speed;
      update.call(this, dt, mine, notify);
      if (!free) s.speed = 0;
      else if (s.speed - this.v > dt) s.speed = Math.max(0, this.v); // more than the game's air drag: hit or scraped something
      else this.v = s.speed;
      left = this.v;
    };

    // Called by update(), before the bike and the rider are drawn.
    bike.feel.update = function (dt, input, ...rest) {
      const going = driven && W.state.watts > 0;
      if (driven) bike.effort = effort += (going - effort) * (1 - Math.exp(-4 * dt)); else effort = bike.effort;
      bike.crank = crank;
      feel.call(this, dt, driven ? { ...input, go: going, brake: input.brake || braking > 0.05 } : input, ...rest);
      crank = bike.crank;
      bike.crank = W.crank.follow(crank);
      if (W.crank.rate !== null) bike.cadence = W.crank.rate; // also drives the sound of the chain
    };
  }

  // Buttons, and looking up or down. Also runs over the city, to come back from the map.
  const down = {};
  let last = performance.now(), looking = false;
  function poll(now) {
    requestAnimationFrame(poll);
    const dt = clamp((now - last) / 1000, 0, 0.1), { bike, I: input } = game;
    last = now;
    pad = W.pedalling() || W.controllers.count ? navigator.getGamepads()[0] : null;
    for (const [i, action] of PADS) {
      const pressed = !!pad?.buttons[i].pressed;
      if (pressed && !down[i]) game.act(action);
      down[i] = pressed;
    }
    const tilt = pad?.axes[3] ?? 0; // up is negative
    if (tilt) bike.camPitch = clamp(bike.camPitch - tilt * LOOK * dt, -1, 1.1);
    if (tilt || looking) input.looking = looking = !!tilt; // the view comes back by itself once released
  }

  const starting = setInterval(() => { // once the city is loaded
    if (!window.LDN) return;
    clearInterval(starting);
    game = window.LDN;
    try { attach(game); requestAnimationFrame(poll); } catch (error) { console.warn('WattHattan:', error); }
  }, 200);

  // The game's buttons go lower than in New York, and its messages would open under the sign.
  addEventListener('DOMContentLoaded', () => W.addStyle(`
    :root { --wh-top: 74px; --wh-under: calc(clamp(13px, 1.05vw, 34px) * 10.4); }
    #ui .toast, #ui .goal { top: var(--wh-under); }
    #ui:has(.goal:not(.off)) .toast { top: calc(var(--wh-under) + 78px); }`));
})();
