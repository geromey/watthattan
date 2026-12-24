// Records the ride, one point per second, and keeps it if the page reloads.
(() => {
  'use strict';
  const W = window.__watthattan;
  const STALE = 6 * 3600; // s: after a stop this long, an unfinished ride is archived and a new one starts
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } };
  const write = (key, points) => { try { localStorage.setItem(key, JSON.stringify(points)); } catch (error) { console.warn('WattHattan:', error.message); } };
  const CURRENT = 'watthattan-ride', LAST = 'watthattan-last-ride';
  // Rides saved before 0.9.0 used French names: move them over once.
  for (const [old, key] of [['watthattan-sortie', CURRENT], ['watthattan-derniere', LAST]]) {
    try { const saved = localStorage.getItem(old); if (saved) { localStorage.setItem(key, saved); localStorage.removeItem(old); } } catch {}
  }

  // A point: [Unix time (s), x, z, altitude, distance (m), speed (m/s), watts, cadence, heart rate or null]
  let points = read(CURRENT), distance = points.at(-1)?.[4] ?? 0, joules = 0, seconds = 0, savedAt = 0;
  const now = () => Math.floor(Date.now() / 1000), round = (v, k) => Math.round(v * k) / k;

  function archive() {
    write(LAST, points);
    points = []; distance = joules = seconds = 0;
    write(CURRENT, points);
  }
  if (points.length && now() - points.at(-1)[0] > STALE) archive();

  W.ride = {
    // Call on every frame, only while riding with the trainer.
    record(dt, { x, y, z }, speed, watts, cadence, heart = null) {
      if (!(watts > 0) && (!points.length || speed < 0.3)) return; // waits for the first pedal stroke; pauses when stopped
      distance += Math.max(0, speed) * dt; joules += watts * dt; seconds += dt;
      const time = now();
      if (time <= (points.at(-1)?.[0] ?? 0)) return;
      points.push([time, round(x, 10), round(z, 10), round(y, 10), round(distance, 10), round(Math.max(0, speed), 100), Math.round(seconds ? joules / seconds : watts), Math.round(cadence), heart]);
      joules = seconds = 0;
      if (time - savedAt >= 15) { savedAt = time; write(CURRENT, points); }
    },
    save: () => { if (points.length) write(CURRENT, points); },
    get points() { return points; },
    get distance() { return distance; },
    get duration() { return points.length; }, // one point per second ridden
    get ascent() { return points.length ? W.climbs(points.map((p) => p[3])).ascent : 0; },
    get hasLast() { return read(LAST).length > 1; },
    finish() { archive(); },
    fit() { // FIT file of the last finished ride
      const last = read(LAST);
      return W.encodeFit(last.map(([time, x, z, altitude, d, speed, power, cadence, heart]) => {
        const [lat, lon] = W.toLatLon(x, z);
        return { time, lat, lon, altitude, distance: d, speed, power, cadence, heart };
      }));
    },
    get fileName() {
      const d = new Date((read(LAST)[0]?.[0] ?? 0) * 1000), two = (n) => String(n).padStart(2, '0');
      return `watthattan-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}-${two(d.getMinutes())}.fit`;
    },
  };
  addEventListener('pagehide', W.ride.save);
})();
