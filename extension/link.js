// Liaison Bluetooth des accessoires : choix dans Chrome, écoute, puis reprise automatique après une coupure.
(() => {
  'use strict';
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // listen(serveur) s'abonne aux mesures ; lost() est appelé à chaque coupure. Renvoie l'appareil choisi.
  window.__watthattan.link = async (request, listen, lost) => {
    const device = await navigator.bluetooth.requestDevice(request);
    const open = async () => {
      try { await listen(await device.gatt.connect(), device); } catch (error) { device.gatt.disconnect?.(); throw error; }
    };
    await open();
    let retrying = false;
    device.addEventListener('gattserverdisconnected', async () => {
      lost(device);
      if (retrying) return;
      retrying = true;
      for (let delay = 3000; retrying; delay = Math.min(15000, delay * 1.5)) {
        await wait(delay);
        try { await open(); retrying = false; } catch {}
      }
    });
    return device;
  };
  window.__watthattan.linkError = (name, error) => (error.name === 'NotFoundError' ? `${name} : aucun appareil choisi` : `${name}, échec : ${error.message}`);
})();
