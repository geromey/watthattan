// Game position -> latitude and longitude. The game uses UTM meters (zone 18, WGS84)
// from its origin (40.7233, -74.0003): x points east, z points south.
(() => {
  'use strict';
  const EAST = 584427.569, NORTH = 4508522.032;                          // game origin in UTM
  const F = 1 / 298.257223563, N = F / (2 - F), K0 = 0.9996, LON0 = -75; // flattening, scale, central meridian
  const R = (6378137 / (1 + N)) * (1 + N ** 2 / 4 + N ** 4 / 64) * K0;
  // Krüger series, inverse projection: far better than millimeter accuracy here.
  const BETA = [N / 2 - (2 / 3) * N ** 2 + (37 / 96) * N ** 3, N ** 2 / 48 + N ** 3 / 15, (17 / 480) * N ** 3];
  const DELTA = [2 * N - (2 / 3) * N ** 2 - 2 * N ** 3, (7 / 3) * N ** 2 - (8 / 5) * N ** 3, (56 / 15) * N ** 3];

  function toLatLon(x, z) {
    const north = (NORTH - z) / R, east = (EAST + x - 500000) / R;
    let xi = north, eta = east;
    BETA.forEach((b, i) => {
      const k = 2 * (i + 1);
      xi -= b * Math.sin(k * north) * Math.cosh(k * east);
      eta -= b * Math.cos(k * north) * Math.sinh(k * east);
    });
    const chi = Math.asin(Math.sin(xi) / Math.cosh(eta));
    const lat = DELTA.reduce((sum, d, i) => sum + d * Math.sin(2 * (i + 1) * chi), chi);
    return [(lat * 180) / Math.PI, LON0 + (Math.atan2(Math.sinh(eta), Math.cos(xi)) * 180) / Math.PI];
  }

  window.__watthattan = { toLatLon };
})();
