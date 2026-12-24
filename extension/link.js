// Bluetooth link for accessories: selection in Chrome, listening, then automatic reconnection after a dropout.
(() => {
  'use strict';
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // listen(server) subscribes to the readings; lost() is called on every dropout. Returns the selected device.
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
  window.__watthattan.linkError = (error) => (error.name === 'NotFoundError' ? 'No device selected' : `Failed: ${error.message}`);
})();
