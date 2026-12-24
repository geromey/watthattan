// Virtual shifting, for a trainer without gears: changes its resistance as if the chain moved.
(() => {
  'use strict';
  const W = window.__watthattan;
  // Chainring teeth divided by sprocket teeth, from easiest to hardest: the range of a road bike, in small steps.
  const RATIOS = [0.75, 0.87, 0.99, 1.11, 1.23, 1.38, 1.53, 1.68, 1.86, 2.04, 2.22, 2.4, 2.61, 2.82, 3.03, 3.24, 3.49, 3.74, 3.99, 4.24, 4.54, 4.84, 5.14, 5.49];
  const REAL = 34 / 14;
  let index = 11;

  // The gear the chain really sits on, such as "34×14". null if it cannot be read.
  function realRatio(text) {
    const [ring, cog, more] = (String(text ?? '').match(/\d+/g) ?? []).map(Number);
    return ring >= 20 && ring <= 70 && cog >= 9 && cog <= 60 && more === undefined ? ring / cog : null;
  }

  // The rider must feel the road through the virtual gear, but the trainer applies its force to the wheel, through the
  // real gear: scale the force by one over the other, then express it as the slope that gives that force.
  const virtualGrade = (force, newtons, rolling, ratio, real) => ((force * ratio) / real / newtons - rolling) * 100;

  W.gears = {
    RATIOS, realRatio, virtualGrade,
    get active() { return !!W.settings.virtual && W.trainer.controllable && !W.trainer.hasGears; },
    get current() { return this.active ? { virtual: index + 1, count: RATIOS.length, ratio: RATIOS[index] } : null; },
    grade: (force, newtons, rolling) => virtualGrade(force, newtons, rolling, RATIOS[index], realRatio(W.settings.realGear) ?? REAL),
    shift(step) {
      if (!W.gears.active) return;
      index = Math.max(0, Math.min(RATIOS.length - 1, index + step));
      W.trainer.refresh(); // do not wait for the next slope command
    },
  };
})();
