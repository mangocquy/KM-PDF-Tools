/* Vị trí Mặt Trời (NOAA): azimuth tính từ Bắc theo chiều kim đồng hồ, altitude so với đường chân trời. Logic thuần. */
(function (root) {
  'use strict';
  const R = Math.PI / 180;
  const doy = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5);
  /* lat/lon độ; tz = giờ lệch UTC; (y,m,d) ngày; min = phút trong ngày theo giờ địa phương */
  function pos(lat, lon, tz, y, m, d, min) {
    const n = doy(y, m, d), g = 2 * Math.PI / 365 * (n - 1 + (min / 60 - 12) / 24);
    const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const tst = min + eq + 4 * lon - 60 * tz, ha = (tst / 4 - 180) * R, la = lat * R;
    const sinAlt = Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha), alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
    let az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(la) - Math.tan(dec) * Math.cos(la)) / R + 180; az = (az % 360 + 360) % 360;
    return { az, alt: alt / R };
  }
  const api = { pos, doy };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.KMBim = root.KMBim || {}).solar = api;
})(typeof window !== 'undefined' ? window : globalThis);
