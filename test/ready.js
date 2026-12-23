// Attend la fin du chargement du jeu, puis indique la carte graphique et l'état du Bluetooth.
(async () => {
  const t0 = performance.now();
  while (!(window.__fw && window.__fw.shown) && performance.now() - t0 < 45000) await new Promise(r => setTimeout(r, 300));
  const fw = window.__fw; let ad = null;
  try { const a = await navigator.gpu.requestAdapter({powerPreference:'high-performance'}); ad = a && (a.info.vendor + ' ' + a.info.architecture + ' ' + a.info.description); } catch (e) { ad = String(e); }
  let bt = 'absent'; if (navigator.bluetooth) bt = 'api presente, adaptateur disponible: ' + await navigator.bluetooth.getAvailability();
  const s = fw ? fw.stats() : {};
  return JSON.stringify({ shown: fw && fw.shown, ms: Math.round(performance.now() - t0), etat: fw && fw.ctx.rider.state, webgpu: s.webgpu, tier: s.tier, adaptateur: ad, bluetooth: bt });
})()
