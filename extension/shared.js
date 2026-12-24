// Shares the settings between the cities: each game's site has its own storage, the extension's is common to both.
// Runs beside the page, where the extension's storage is available, and talks to settings.js through events.
(() => {
  'use strict';
  const send = async () => {
    const { settings = {} } = await chrome.storage.local.get('settings');
    dispatchEvent(new CustomEvent('watthattan-shared', { detail: JSON.stringify({ settings, cities: chrome.runtime.getURL('cities.html') }) }));
  };
  let queue = Promise.resolve(); // one change at a time
  addEventListener('watthattan-ask', send);
  addEventListener('watthattan-change', ({ detail }) => {
    queue = queue.then(async () => {
      const { settings = {} } = await chrome.storage.local.get('settings');
      await chrome.storage.local.set({ settings: { ...settings, ...JSON.parse(detail) } });
    }).catch((error) => console.warn('WattHattan:', error.message));
  });
  send();
})();
