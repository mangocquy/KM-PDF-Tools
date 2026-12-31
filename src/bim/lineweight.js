/* Bảng độ dày nét kiểu Revit (Manage > Additional Settings > Line Weights). Logic thuần.
   Model Line Weights: 16 số nét x từng tỉ lệ view (mm giấy); Perspective và Annotation không phụ thuộc tỉ lệ.
   px màn hình = mm giấy * (px / mm giấy) nên zoom vào thì nét dày ra đúng như bản in. */
(function (root) {
  'use strict';
  const SCALES = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000];
  const DEF = { scales: [10, 20, 50, 100, 200, 500], model: {"10": [0.08, 0.15, 0.3, 0.5, 0.9, 1.0, 1.3, 2.0, 2.5, 3.5, 4.5, 6.0, 7.0, 8.0, 9.0, 10.0], "20": [0.08, 0.15, 0.3, 0.5, 0.7, 0.9, 1.0, 1.3, 2.0, 2.5, 3.5, 4.5, 6.0, 7.0, 8.0, 9.0], "50": [0.1, 0.18, 0.35, 0.5, 0.7, 1.0, 1.4, 2.0, 2.8, 3.0, 3.5, 4.0, 5.0, 6.0, 7.0, 8.0], "100": [0.1, 0.15, 0.18, 0.35, 0.5, 1.0, 1.4, 1.4, 2.0, 2.8, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0], "200": [0.1, 0.15, 0.18, 0.25, 0.35, 0.5, 0.7, 1.0, 1.4, 2.0, 2.8, 3.0, 4.0, 5.0, 6.0, 7.0], "500": [0.1, 0.1, 0.15, 0.18, 0.25, 0.35, 0.5, 0.7, 1.0, 1.4, 2.0, 2.8, 3.0, 4.0, 5.0, 6.0]}, persp: [0.1, 0.18, 0.25, 0.35, 0.5, 0.7, 1.0, 1.4, 2.0, 2.8, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0], annot: [0.1, 0.18, 0.25, 0.35, 0.5, 0.7, 1.0, 1.4, 2.0, 2.8, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0] };
  const defaults = () => JSON.parse(JSON.stringify(DEF));
  /* bảng cũ (mảng phẳng) hoặc thiếu → bảng mặc định kiểu Revit */
  const norm = (t) => (t && t.scales && t.model && !Array.isArray(t.model) && Array.isArray(t.annot)) ? t : DEF;
  const clampPen = (p) => Math.max(1, Math.min(16, Math.round(p)));
  /* bề dày giấy (mm) của số nét pen (1..16) tại tỉ lệ 1:N: lấy cột gần nhất, giữa hai cột thì nội suy theo log(N) */
  function mm(pen, N, tbl) {
    tbl = norm(tbl); const cols = tbl.scales.slice().sort((a, b) => a - b), i = clampPen(pen) - 1; N = +N > 0 ? +N : 100;
    const v = (s) => tbl.model[s][i]; if (!cols.length) return 0.5; if (N <= cols[0]) return v(cols[0]); if (N >= cols[cols.length - 1]) return v(cols[cols.length - 1]);
    let lo = cols[0], hi = cols[cols.length - 1]; for (const s of cols) { if (s <= N) lo = s; if (s >= N) { hi = s; break; } }
    if (lo === hi) return v(lo); const t = (Math.log(N) - Math.log(lo)) / (Math.log(hi) - Math.log(lo)); return v(lo) + (v(hi) - v(lo)) * t;
  }
  const annotMm = (pen, tbl) => norm(tbl).annot[clampPen(pen) - 1];
  const perspMm = (pen, tbl) => norm(tbl).persp[clampPen(pen) - 1];
  const fit = (m, ppm, thin) => thin ? 1 : Math.max(1, Math.min(60, m * ppm));
  /* ppm = px trên 1 mm giấy (= N / mmPerPx); thin = Thin Lines (luôn 1 px); tối thiểu 1 px như Revit */
  const px = (pen, N, ppm, thin, tbl) => fit(mm(pen, N, tbl), ppm, thin);
  const annotPx = (pen, ppm, thin, tbl) => fit(annotMm(pen, tbl), ppm, thin);
  const label = (N) => '1 : ' + (+N);
  const options = (cur) => { const l = SCALES.map((s) => [s, label(s)]); if (+cur > 0 && !SCALES.includes(+cur)) l.push([+cur, label(cur) + ' (Custom)']); l.sort((a, b) => a[0] - b[0]); l.push(['custom', 'Custom...']); return l; };
  /* số nét mặc định theo Object Styles của Revit: tường cắt 4, hình chiếu 1; nét chú thích: dim 2, tick 4 */
  const PENS = { cut: 4, proj: 1, det: 2, tick: 4 };
  const api = { SCALES, DEF, norm, defaults, mm, annotMm, perspMm, px, annotPx, label, options, PENS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.KMBim = root.KMBim || {}).lineweight = api;
})(typeof window !== 'undefined' ? window : globalThis);
