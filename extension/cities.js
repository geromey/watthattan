// Page to choose a city. The last one chosen has the focus: Enter opens it. The arrow keys move to the other one.
'use strict';
const cities = [...document.querySelectorAll('main a')], LAST = 'last-city';
for (const city of cities) city.addEventListener('click', () => localStorage.setItem(LAST, city.id));
(document.getElementById(localStorage.getItem(LAST)) ?? cities[0]).focus({ focusVisible: true });
addEventListener('keydown', ({ key }) => {
  const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[key];
  if (step) cities.at((cities.indexOf(document.activeElement) + step) % cities.length).focus({ focusVisible: true });
});
