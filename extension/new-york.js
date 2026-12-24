// What the other files need from Bike Around NYC. The London game has the same in london.js.
(() => {
  'use strict';
  const ctx = () => window.__fw?.ctx;
  window.__watthattan.game = {
    city: 'New York', center: [-73.984, 40.7549],
    get rider() { return ctx()?.rider; }, // undefined while the game loads
    get paused() { return !!ctx()?.clock.paused; },
    get shown() { return !!window.__fw?.shown; },
  };
})();
