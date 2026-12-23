// À exécuter dans la page du jeu, ouverte avec ?ride=1, sur un PC à deux écrans. Première exécution : roule avec un faux
// home trainer. Après un vrai clic sur « Carte », seconde exécution : contrôle la carte, termine la sortie et télécharge
// le fichier FIT. Laisse la carte ouverte.
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), W = window.__watthattan, c = window.__fw.ctx;
  const out = window.__essai ??= { ok: {} };
  const btn = (t) => [...document.querySelectorAll('#watthattan button')].find((b) => b.textContent === t);
  const fps = async (s) => { let n = 0, on = true; const f = () => { n++; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); await wait(s * 1000); on = false; return Math.round(n / s); };
  if (!window.__beat) {
    class Char extends EventTarget { emit(b) { this.value = new DataView(new Uint8Array(b).buffer); this.dispatchEvent(new Event('characteristicvaluechanged')); } async startNotifications() { return this; } async writeValueWithResponse(d) { const b = new Uint8Array(d.buffer)[0]; setTimeout(() => this.emit([0x80, b, 1]), 20); } }
    const data = new Char(), ctl = new Char(), keys = new Char(), dev = new EventTarget(); dev.name = 'KICKR TEST';
    dev.gatt = { connect: async () => ({ getPrimaryService: async () => ({ getCharacteristic: async (id) => (id === 0x2ad2 ? data : id === 0x2ad9 ? ctl : keys) }) }) };
    Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async (o) => (o.filters[0].services[0] === 0x180d ? belt : dev) } });
    // ceinture cardio : 140 puis 141 bpm, en alternance
    const pulse = new Char(), belt = new EventTarget(); belt.name = 'CARDIO TEST'; let beats = 0;
    belt.gatt = { connect: async () => ({ getPrimaryService: async () => ({ getCharacteristic: async () => { out.cardioConnexions = (out.cardioConnexions ?? 0) + 1; return pulse; } }) }) };
    window.__belt = belt; setInterval(() => pulse.emit([0x06, 140 + (beats++ % 2)]), 1000);
    let watts = 0;
    window.__beat = setInterval(() => data.emit([0x44, 0, 0, 0, 170, 0, watts & 255, watts >> 8]), 250);
    btn('Connecter').click(); btn('Cardio').click(); await wait(2500); out.ok.attend = W.ride.duration === 0;
    watts = 200; await wait(4000); out.fpsSansCarte = await fps(4);
    return 'prêt';
  }
  const screens = (await window.getScreenDetails()).screens.map((s) => [s.label, s.availLeft, s.availTop, s.availWidth, s.availHeight, s.isPrimary]);
  await wait(4000);
  const m = W.map, win = m.window; if (!win) return JSON.stringify({ carte: 'fermée', panneau: document.getElementById('watthattan').innerText });
  out.ecrans = screens; out.jeu = [screenX, screenY]; out.carte = win && [win.screenX, win.screenY, win.outerWidth, win.outerHeight];
  const on = (x, y) => screens.findIndex(([, l, t, w, h]) => x >= l - 10 && x < l + w && y >= t - 10 && y < t + h);
  out.ok.pleinEcran = win.outerWidth >= win.screen.availWidth - 20 && win.outerHeight >= win.screen.availHeight - 20; out.ok.carteChargee = m.view.map?.areTilesLoaded() === true && !!m.view.map.getSource('trace');
  out.ok.autreEcran = !!win && on(screenX + 100, screenY + 100) !== on(win.screenX + 100, win.screenY + 100);
  const errors = []; m.view.map?.on('error', (e) => errors.push(String(e.error?.message ?? e)));
  const a = { ...m.view.me }; out.fpsAvecCarte = await fps(4); const b = { ...m.view.me };
  const course = Math.atan2(b.x - a.x, a.z - b.z), gap = Math.atan2(Math.sin(course - b.yaw), Math.cos(course - b.yaw)) * 57.3;
  out.position = W.toLatLon(b.x, b.z).map((v) => +v.toFixed(5)); out.altitude = +c.rider.at.y.toFixed(1); out.ecartDirection = +gap.toFixed(1);
  out.ok.direction = Math.abs(gap) < 20; out.ok.trace = m.view.trail.flat().length > 5; out.ok.pasEnPause = !c.clock.paused;
  const hud = document.getElementById('watthattan-compteur'), shown = hud.innerText.replace(/\s+/g, ' '); out.compteur = shown;
  out.ok.vitesse = Math.abs(parseFloat(shown.replace(',', '.')) - c.rider.speed * 3.6) < 2; out.ok.cardio = /14[01] ♥ bpm/.test(shown) && btn('Cardio').style.display === 'none';
  out.erreursCarte = errors; out.ok.sansErreur = !errors.length;
  out.sortie = [W.ride.duration, Math.round(W.ride.distance)]; out.panneau = document.getElementById('watthattan').innerText;
  out.ok.enregistre = W.ride.duration > 14 && W.ride.distance > 30;
  btn('Terminer la sortie').click(); await wait(300); out.ok.nouvelle = W.ride.distance < 10 && W.ride.hasLast; out.fichier = W.ride.fileName;
  // ceinture coupée : tirets, puis reprise automatique
  window.__belt.dispatchEvent(new Event('gattserverdisconnected')); out.ok.cardioCoupe = W.heart.bpm === null;
  clearInterval(window.__beat); await wait(5000); out.ok.cardioRepris = out.cardioConnexions === 2 && W.heart.bpm >= 140;
  out.note = document.getElementById('watthattan').innerText.split('\n').slice(2, 5);
  return JSON.stringify(out);
})()
