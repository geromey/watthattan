// The rider's settings, kept by the game's site and shared with the other city through shared.js.
(() => {
  'use strict';
  const W = window.__watthattan, KEY = 'watthattan';
  const settings = { weight: 75, climb: 100, simWatts: 150, units: 'km', virtual: false, realGear: '34×14', buttons: {} };
  let own = {};
  try { own = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  Object.assign(settings, own);
  const copy = () => JSON.parse(JSON.stringify(settings));
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {} };

  // Only what changed is shared: a city opened for the first time must not send its defaults to the other one.
  let known = copy();
  const share = (changes) => { if (Object.keys(changes).length) dispatchEvent(new CustomEvent('watthattan-change', { detail: JSON.stringify(changes) })); };
  function save() {
    const now = copy(), changes = Object.fromEntries(Object.entries(now).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(known[key])));
    known = now;
    store(); share(changes);
  }

  const loaded = new Promise((resolve) => {
    addEventListener('watthattan-shared', ({ detail }) => {
      const { settings: common, cities } = JSON.parse(detail);
      W.cities = cities; // address of the page to choose a city
      Object.assign(settings, common);
      known = copy(); store();
      share(Object.fromEntries(Object.entries(own).filter(([key]) => !(key in common)))); // settings made before they were shared
      resolve();
    }, { once: true });
    setTimeout(resolve, 1000); // without shared.js, as in the tests
  });
  dispatchEvent(new CustomEvent('watthattan-ask'));

  Object.assign(W, { settings, save, loaded });
})();
