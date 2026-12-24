// Waits for the game to finish loading, then reports the graphics card and the Bluetooth status.
(async () => {
  const t0 = performance.now();
  while (!(window.__fw && window.__fw.shown) && performance.now() - t0 < 45000) await new Promise(r => setTimeout(r, 300));
  const fw = window.__fw; let ad = null;
  try { const a = await navigator.gpu.requestAdapter({powerPreference:'high-performance'}); ad = a && (a.info.vendor + ' ' + a.info.architecture + ' ' + a.info.description); } catch (e) { ad = String(e); }
  let bt = 'missing'; if (navigator.bluetooth) bt = 'API present, adapter available: ' + await navigator.bluetooth.getAvailability();
  const s = fw ? fw.stats() : {};
  return JSON.stringify({ shown: fw && fw.shown, ms: Math.round(performance.now() - t0), state: fw && fw.ctx.rider.state, webgpu: s.webgpu, tier: s.tier, adapter: ad, bluetooth: bt });
})()
