// Gives the rider's cadence, computed in crank.js, to what the game draws: cranks, chain and pedals, then the feet and legs.
// Skeleton: one matrix per bone in the bike's axes, as 12 values (three columns of the rotation, then the place), in meters.
(() => {
  'use strict';
  const W = window.__watthattan;
  const mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], minus = (a, b) => plus(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  // Rotations: 9 values, by columns
  const turn = (m, p) => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2], m[1] * p[0] + m[4] * p[1] + m[7] * p[2], m[2] * p[0] + m[5] * p[1] + m[8] * p[2]];
  const times = (a, b) => [...turn(a, b.slice(0, 3)), ...turn(a, b.slice(3, 6)), ...turn(a, b.slice(6, 9))];
  const back = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]; // inverse
  const tilt = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; }; // around the bike's x axis
  const frame = (along, side) => { const a = unit(along), b = unit(minus(side, a.map((v) => v * dot(side, a)))); return [...a, ...b, ...cross(a, b)]; };
  const carry = (along, side, toAlong, toSide) => times(frame(toAlong, toSide), back(frame(along, side))); // turns the first pair of directions into the second

  // Feet: { s, from, to, turn } per side, left then right. Carries each foot from the game's pedal to the rider's, and bends the leg to follow.
  function pedal(given, bones, feet) {
    const out = [...given], turns = (i) => given[i].slice(0, 9), place = (i) => given[i].slice(9);
    for (const { s, from, to, turn: more } of feet) {
      const [a, b, c, toes] = ['thigh', 'calf', 'foot', 'ball'].map((name) => bones.findIndex((bone) => bone.name === `${name}_${s > 0 ? 'r' : 'l'}`)), [hip, knee, foot, ball] = [a, b, c, toes].map(place);
      const on = step(0.12, 0.04, Math.hypot(...minus(ball, from))); // off the pedal: a foot on the ground stays there
      if (!on) continue;
      const roll = tilt(-more * on), goal = blend(foot, plus(to, turn(tilt(-more), minus(foot, from))), on);
      const upper = Math.hypot(...minus(knee, hip)), lower = Math.hypot(...minus(foot, knee)), way = minus(goal, hip), far = Math.min(Math.hypot(...way), (upper + lower) * 0.998), u = unit(way);
      const bend = minus(knee, blend(hip, foot, 0.5)), side = unit(minus(bend, u.map((v) => v * dot(bend, u)))), cos = Math.min(1, Math.max(-1, (upper * upper + far * far - lower * lower) / (2 * upper * far)));
      const joint = plus(plus(hip, u, upper * cos), side, upper * Math.sqrt(1 - cos * cos)), end = plus(hip, u, far);
      out[a] = [...times(carry(minus(knee, hip), bend, minus(joint, hip), side), turns(a)), ...hip];
      out[b] = [...times(carry(minus(foot, knee), bend, minus(end, joint), side), turns(b)), ...joint];
      out[c] = [...times(roll, turns(c)), ...end];
      out[toes] = [...times(roll, turns(toes)), ...plus(end, turn(roll, minus(ball, foot)))];
    }
    return out;
  }

  // --- In the game ---
  function attach() {
    const { scene, props } = window.__fw.ctx, skin = scene.children.find((o) => o.name === 'rider')?.children.find((o) => o.name === 'rider.hair')?.userData.bones;
    if (!skin) throw new Error('the rider was not found');
    const parts = Object.getPrototypeOf(props.moving('watthattan.parts', [], 1)), { set } = parts, { take } = skin; // an empty part, for its class
    parts.set = function (row, matrix, ...look) { return set.call(this, row, this.name.startsWith('bike.') ? W.crank.move(this.name.slice(5), matrix) : matrix, ...look); };
    skin.take = function () { // the skeleton passes through here on its way to the graphics card
      if (W.crank.turned) {
        const given = skin.bones.map(({ matrixWorld: { elements: e } }) => [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14]]);
        pedal(given, skin.bones, W.crank.feet).forEach((m, i) => { const e = skin.bones[i].matrixWorld.elements; if (m !== given[i]) for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) e[k * 4 + j] = m[k * 3 + j]; });
      }
      return take.call(skin);
    };
  }
  const starting = setInterval(() => { // once the city is displayed
    if (!window.__fw?.shown) return;
    clearInterval(starting);
    try { attach(); } catch (error) { console.warn('WattHattan:', error); }
  }, 500);

  W.legs = { pedal };
})();
