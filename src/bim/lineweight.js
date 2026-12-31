/* Độ dày nét theo tỉ lệ view (kiểu Revit: Object Styles > Line Weights). Logic thuần.
   Nét là kích thước GIẤY (mm): px trên màn hình = mm * (px / mm giấy), nên zoom vào thì nét dày ra đúng như bản in. */
(function (root) {
  'use strict';
  const SCALES = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000];
  /* 16 số nét (pen) -> bề dày giấy mm tại tỉ lệ 1:100 */
  const BASE = [0.09, 0.13, 0.18, 0.25, 0.35, 0.5, 0.7, 1.0, 1.4, 2.0, 2.5, 3.0, 4.0, 5.0, 6.0, 8.0];
  /* hệ số theo tỉ lệ: tỉ lệ nhỏ (bản vẽ chi tiết) nét dày hơn, tỉ lệ lớn (tổng thể) nét mảnh hơn */
  const FACT = { 1: 2.0, 2: 1.8, 5: 1.5, 10: 1.3, 20: 1.15, 25: 1.1, 50: 1.0, 100: 1.0, 200: 0.85, 500: 0.7, 1000: 0.6, 2000: 0.5, 5000: 0.45 };
  const factor = (N) => {
    N = +N > 0 ? +N : 100; if (FACT[N]) return FACT[N]; if (N <= 1) return FACT[1]; if (N >= 5000) return FACT[5000];
    let lo = 1, hi = 5000; for (const s of SCALES) { if (s <= N) lo = s; if (s >= N) { hi = s; break; } }
    const t = (Math.log(N) - Math.log(lo)) / (Math.log(hi) - Math.log(lo)); return FACT[lo] + (FACT[hi] - FACT[lo]) * t;
  };
  /* bề dày giấy (mm) của số nét pen (1..16) tại tỉ lệ 1:N */
  const mm = (pen, N) => BASE[Math.max(1, Math.min(16, Math.round(pen))) - 1] * factor(N);
  /* nét -> px màn hình; ppm = px trên 1 mm giấy (= N / mmPerPx); thin = Thin Lines (luôn 1 px); tối thiểu 1 px như Revit */
  const px = (pen, N, ppm, thin) => thin ? 1 : Math.max(1, Math.min(60, mm(pen, N) * ppm));
  /* nhãn + danh sách chọn tỉ lệ; giá trị hiện tại ngoài danh sách (Custom) vẫn được hiện */
  const label = (N) => '1 : ' + (+N);
  const options = (cur) => { const l = SCALES.map((s) => [s, label(s)]); if (+cur > 0 && !SCALES.includes(+cur)) l.push([+cur, label(cur) + ' (Custom)']); l.sort((a, b) => a[0] - b[0]); l.push(['custom', 'Custom...']); return l; };
  const PENS = { cut: 6, proj: 3, det: 2, tick: 5 };
  const api = { SCALES, BASE, factor, mm, px, label, options, PENS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.KMBim = root.KMBim || {}).lineweight = api;
})(typeof window !== 'undefined' ? window : globalThis);
