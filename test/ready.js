// Waits for the game to finish loading, then reports the graphics card and the Bluetooth status.
(async () => {
  const t0 = performance.now(), game = () => window.__watthattan?.game;
  while (!game()?.shown && performance.now() - t0 < 75000) await new Promise(r => setTimeout(r, 300));
  let ad = null;
  try { const a = await navigator.gpu.requestAdapter({powerPreference:'high-performance'}); ad = a && (a.info.vendor + ' ' + a.info.architecture + ' ' + a.info.description); } catch (e) { ad = String(e); }
  let bt = 'missing'; if (navigator.bluetooth) bt = 'API present, adapter available: ' + await navigator.bluetooth.getAvailability();
  return JSON.stringify({ city: game()?.city, shown: game()?.shown, ms: Math.round(performance.now() - t0), state: game()?.rider?.state, adapter: ad, bluetooth: bt });
})()
