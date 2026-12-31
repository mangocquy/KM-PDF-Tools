/* Toposolid: lõi hình học thuần JS (chạy được trong node). Đơn vị mm.
   Trạng thái địa hình: tin = { pts: [[x,y,z,flag]], splits: [[i,j]] } — flag 1 = đỉnh biên (góc đường bao, không xóa/simplify được); đường bao là polygon mặt bằng riêng (loops: [vòng ngoài, ...lỗ]).
   Lưới tam giác: Delaunay (Bowyer–Watson) trên đỉnh + điểm phụ rải dọc biên và đường gãy (Steiner) nên cạnh tam giác bám đường gãy/biên (xấp xỉ, không phải CDT chính xác). */
(function (root) {
  'use strict';
  const EPS = 1e-9;
  const polyArea = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const inLoops = (x, y, loops) => inPoly(x, y, loops[0]) && !loops.slice(1).some((h) => inPoly(x, y, h));
  /* ---- Delaunay ---- */
  function delaunay(P) {
    const n = P.length; if (n < 3) return [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const d = Math.max(x1 - x0, y1 - y0, 1) * 20, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, V = P.map((p) => [p[0], p[1]]); V.push([cx - d, cy - d], [cx, cy + d], [cx + d, cy - d]);
    const cc = (a, b, c) => { const A = V[a], B = V[b], C = V[c], ax = A[0] - C[0], ay = A[1] - C[1], bx = B[0] - C[0], by = B[1] - C[1], D = 2 * (ax * by - ay * bx); if (Math.abs(D) < EPS) return null; const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, ux = (by * a2 - ay * b2) / D, uy = (ax * b2 - bx * a2) / D; return { x: C[0] + ux, y: C[1] + uy, r2: ux * ux + uy * uy }; };
    let T = [{ v: [n, n + 1, n + 2], c: cc(n, n + 1, n + 2) }];
    for (let i = 0; i < n; i++) {
      const px = V[i][0], py = V[i][1], bad = [], keep = []; for (const t of T) { const c = t.c; if (c && (px - c.x) ** 2 + (py - c.y) ** 2 < c.r2 * (1 - 1e-12)) bad.push(t); else keep.push(t); }
      const edges = new Map(); for (const t of bad) for (let k = 0; k < 3; k++) { const a = t.v[k], b = t.v[(k + 1) % 3], key = a < b ? a + '_' + b : b + '_' + a; edges.set(key, edges.has(key) ? null : [a, b]); }
      T = keep; for (const e of edges.values()) { if (!e) continue; const c = cc(e[0], e[1], i); if (c) T.push({ v: [e[0], e[1], i], c }); }
    }
    return T.filter((t) => t.v.every((q) => q < n)).map((t) => t.v);
  }
  /* ---- dựng lưới ---- */
  function build(loops, tin, opts) {
    opts = opts || {}; const pts = tin.pts, V = [], key = new Map(); const add = (x, y, z) => { const k = Math.round(x * 4) + '_' + Math.round(y * 4); if (key.has(k)) return key.get(k); V.push([x, y, z]); key.set(k, V.length - 1); return V.length - 1; };
    for (const p of pts) add(p[0], p[1], p[2]);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const l of loops) for (const p of l) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const sp = opts.spacing || Math.max(250, Math.hypot(x1 - x0, y1 - y0) / 60);
    /* z trên biên: nội suy tuyến tính giữa hai đỉnh biên liền kề (theo điểm cùng toạ độ trong pts) */
    const zAt = (p) => { for (const q of pts) if (Math.abs(q[0] - p[0]) < 0.5 && Math.abs(q[1] - p[1]) < 0.5) return q[2]; return null; };
    const seg = (a, b, za, zb) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / sp)); for (let k = 1; k < n; k++) { const t = k / n; add(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, za + (zb - za) * t); } };
    for (const l of loops) for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], za = zAt(a), zb = zAt(b); add(a[0], a[1], za === null ? (opts.base || 0) : za); seg(a, b, za === null ? (opts.base || 0) : za, zb === null ? (opts.base || 0) : zb); }
    for (const s of tin.splits || []) { const a = pts[s[0]], b = pts[s[1]]; if (a && b) seg(a, b, a[2], b[2]); }
    const P = V.map((v) => [v[0], v[1]]), tri = delaunay(P).filter((t) => { const a = V[t[0]], b = V[t[1]], c = V[t[2]], cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3; return inLoops(cx, cy, loops) && Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) > 1e-6; });
    return { V, T: tri };
  }
  /* ---- truy vấn ---- */
  function elevationAt(m, x, y) {
    for (const t of m.T) { const a = m.V[t[0]], b = m.V[t[1]], c = m.V[t[2]], d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < EPS) continue; const l1 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, l2 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d, l3 = 1 - l1 - l2; if (l1 >= -1e-7 && l2 >= -1e-7 && l3 >= -1e-7) return l1 * a[2] + l2 * b[2] + l3 * c[2]; }
    return null;
  }
  const surfaceArea = (m) => m.T.reduce((s, t) => { const a = m.V[t[0]], b = m.V[t[1]], c = m.V[t[2]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return s + 0.5 * Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); }, 0);
  const planArea = (m) => m.T.reduce((s, t) => { const a = m.V[t[0]], b = m.V[t[1]], c = m.V[t[2]]; return s + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; }, 0);
  function zRange(m) { let lo = Infinity, hi = -Infinity; for (const v of m.V) { lo = Math.min(lo, v[2]); hi = Math.max(hi, v[2]); } return [lo, hi]; }
  /* khối đặc: đáy song song mặt trên, dày `thick` (theo phương đứng) ⇒ thể tích = diện tích chiếu × thick; trả m³ */
  const volume = (m, thick) => planArea(m) * thick / 1e9;
  /* đường đồng mức: cắt tam giác bởi các mặt z = k*step; trả [{z, segs:[[[x,y],[x,y]]]}] */
  function contours(m, step) {
    const [lo, hi] = zRange(m), out = new Map(); if (!(step > 0) || !isFinite(lo)) return [];
    for (const t of m.T) { const P = t.map((i) => m.V[i]), zmin = Math.min(P[0][2], P[1][2], P[2][2]), zmax = Math.max(P[0][2], P[1][2], P[2][2]); if (zmax - zmin < 1e-6) continue;
      for (let k = Math.ceil((zmin + 1e-6) / step); k * step < zmax - 1e-6; k++) { const z = k * step, q = []; for (let e = 0; e < 3; e++) { const a = P[e], b = P[(e + 1) % 3]; if ((a[2] < z) !== (b[2] < z)) { const f = (z - a[2]) / (b[2] - a[2]); q.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } } if (q.length === 2) { if (!out.has(z)) out.set(z, []); out.get(z).push(q); } } }
    return [...out.entries()].sort((a, b) => a[0] - b[0]).map(([z, segs]) => ({ z, segs }));
  }
  /* thể tích đất bị đào bởi một khối lăng trụ (poly mặt bằng, đáy zb): tích phân lưới ô ~`cell` mm của max(0, ztop - max(zb, ztop - thick)) trong poly */
  function excavation(m, poly, zb, thick, cell) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of poly) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    cell = cell || Math.max(50, Math.max(x1 - x0, y1 - y0) / 120); let v = 0; for (let x = x0 + cell / 2; x < x1; x += cell) for (let y = y0 + cell / 2; y < y1; y += cell) { if (!inPoly(x, y, poly)) continue; const z = elevationAt(m, x, y); if (z === null) continue; const lo = Math.max(zb, z - thick); if (z > lo) v += (z - lo) * cell * cell; }
    return v / 1e9;
  }
  /* ---- chỉnh sửa trạng thái ---- */
  const clone = (t) => ({ pts: t.pts.map((p) => p.slice()), splits: t.splits.map((s) => s.slice()) });
  const init = (loops, z) => ({ pts: loops.flatMap((l) => l.map((p) => [p[0], p[1], z, 1])), splits: [] });
  function addPoint(tin, loops, x, y, z, opts) { if (!inLoops(x, y, loops)) return -1; const m = build(loops, tin, opts); if (z === null || z === undefined) { z = elevationAt(m, x, y); if (z === null) return -1; } for (let i = 0; i < tin.pts.length; i++) if (Math.hypot(tin.pts[i][0] - x, tin.pts[i][1] - y) < 1) { tin.pts[i][2] = z; return i; } tin.pts.push([x, y, z, 0]); return tin.pts.length - 1; }
  function addSplit(tin, i, j) { if (i === j || !tin.pts[i] || !tin.pts[j]) return false; if (tin.splits.some((s) => (s[0] === i && s[1] === j) || (s[0] === j && s[1] === i))) return false; tin.splits.push([i, j]); return true; }
  /* xóa một điểm trong (không xóa điểm biên); các đường gãy dùng điểm đó bị bỏ, chỉ số các điểm sau tự dồn lại */
  function removePoint(tin, i) { const p = tin.pts[i]; if (!p || p[3] === 1) return false; tin.pts.splice(i, 1); tin.splits = tin.splits.filter((q) => q[0] !== i && q[1] !== i).map((q) => [q[0] > i ? q[0] - 1 : q[0], q[1] > i ? q[1] - 1 : q[1]]); return true; }
  function reset(tin, loops, z) { const n = init(loops, z); tin.pts = n.pts; tin.splits = []; }
  /* giảm điểm: giữ `pct`% số đỉnh trong (không biên, không đầu mút đường gãy) bằng cách bỏ dần điểm có sai số đứng nhỏ nhất */
  function simplify(tin, loops, pct, opts) {
    const t = clone(tin), fixed = new Set(); t.pts.forEach((p, i) => { if (p[3] === 1) fixed.add(i); }); for (const s of t.splits) { fixed.add(s[0]); fixed.add(s[1]); }
    const idx = t.pts.map((_, i) => i).filter((i) => !fixed.has(i)), target = Math.max(0, Math.round(idx.length * Math.max(1, Math.min(100, pct)) / 100)); let alive = new Set(idx);
    const err = (i, ts) => { const m = build(loops, { pts: ts.pts.filter((_, k) => k !== i), splits: [] }, opts); const z = elevationAt(m, ts.pts[i][0], ts.pts[i][1]); return z === null ? Infinity : Math.abs(z - ts.pts[i][2]); };
    while (alive.size > target) { let best = -1, be = Infinity; for (const i of alive) { const e = err(i, t); if (e < be) { be = e; best = i; } } if (best < 0) break; alive.delete(best); t.pts[best] = null; t.pts = t.pts; const map = []; let c = 0; const np = []; t.pts.forEach((p, k) => { if (p) { map[k] = c++; np.push(p); } }); t.splits = t.splits.map((s) => [map[s[0]], map[s[1]]]); const rem = [...alive].map((k) => map[k]); t.pts = np; alive = new Set(rem); }
    return t;
  }
  /* ---- nhập dữ liệu ---- */
  const UNIT = { mm: 1, cm: 10, m: 1000, ft: 304.8 };
  function parseCSV(text, o) { o = o || {}; const k = UNIT[o.unit || 'm'] || 1000, ox = o.ox || 0, oy = o.oy || 0, oz = o.oz || 0, pts = []; for (const line of String(text).split(/\r?\n/)) { const f = line.trim().split(/[\s,;\t]+/).map(parseFloat); if (f.length >= 3 && f.slice(0, 3).every(isFinite)) pts.push([f[0] * k - ox, f[1] * k - oy, f[2] * k - oz]); } return pts; }
  function hull(P) { const p = P.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); } for (const q of p.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } lo.pop(); up.pop(); return lo.concat(up); }
  /* DXF tối thiểu: POINT, LINE, LWPOLYLINE (cao độ nhóm 38), POLYLINE/VERTEX, 3DFACE → danh sách điểm [x,y,z] (mm * unit) */
  function parseDXF(text, o) {
    o = o || {}; const k = UNIT[o.unit || 'm'] || 1000, L = String(text).split(/\r?\n/), pts = []; let i = 0, ent = null, cur = null; const flush = () => { if (!cur) return; if (ent === 'POINT' && cur.x !== undefined) pts.push([cur.x, cur.y, cur.z || 0]); else if (ent === 'LINE') { if (cur.x !== undefined) pts.push([cur.x, cur.y, cur.z || 0]); if (cur.x1 !== undefined) pts.push([cur.x1, cur.y1, cur.z1 || 0]); } else if (ent === 'VERTEX' && cur.x !== undefined) pts.push([cur.x, cur.y, cur.z || 0]); else if (ent === 'LWPOLYLINE' || ent === '3DFACE') for (const v of cur.list || []) pts.push([v[0], v[1], ent === 'LWPOLYLINE' ? (cur.elev || 0) : (v[2] || 0)]); cur = null; };
    for (; i + 1 < L.length; i += 2) { const c = parseInt(L[i], 10), v = L[i + 1].trim(); if (c === 0) { flush(); ent = v; cur = ['POINT', 'LINE', 'VERTEX', 'LWPOLYLINE', '3DFACE'].includes(v) ? { list: [] } : null; continue; } if (!cur) continue; const f = parseFloat(v);
      if (ent === 'LWPOLYLINE') { if (c === 38) cur.elev = f; else if (c === 10) cur.list.push([f, 0]); else if (c === 20 && cur.list.length) cur.list[cur.list.length - 1][1] = f; } else if (ent === '3DFACE') { const n = c % 10, q = Math.floor(c / 10); if (q >= 1 && q <= 3 && n <= 3) { cur.list[n] = cur.list[n] || [0, 0, 0]; cur.list[n][q - 1] = f; } } else { if (c === 10) cur.x = f; else if (c === 20) cur.y = f; else if (c === 30) cur.z = f; else if (c === 11) cur.x1 = f; else if (c === 21) cur.y1 = f; else if (c === 31) cur.z1 = f; } }
    flush(); return pts.map((p) => [p[0] * k, p[1] * k, p[2] * k]);
  }
  /* từ cloud điểm: biên = bao lồi; đỉnh biên lấy z của điểm gần nhất cùng toạ độ */
  function fromPoints(P) { const H = hull(P), zOf = (h) => { let b = null, bd = Infinity; for (const p of P) { const d = Math.hypot(p[0] - h[0], p[1] - h[1]); if (d < bd) { bd = d; b = p; } } return b[2]; }, loops = [H], pts = H.map((h) => [h[0], h[1], zOf(h), 1]); for (const p of P) if (!pts.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1)) pts.push([p[0], p[1], p[2], 0]); return { loops, tin: { pts, splits: [] } }; }
  const metrics = (loops, tin, thick, opts) => { const m = build(loops, tin, opts), [lo, hi] = zRange(m), per = loops.reduce((s, l) => s + l.reduce((a, p, i) => a + Math.hypot(l[(i + 1) % l.length][0] - p[0], l[(i + 1) % l.length][1] - p[1]), 0), 0);
    return { perimeter: per, area: planArea(m) / 1e6, surfaceArea: surfaceArea(m) / 1e6, volume: volume(m, thick), top: hi - lo < 1 ? lo : null, topMin: lo, topMax: hi, bottom: lo - thick, thickness: thick, mesh: m }; };
  const api = { delaunay, build, elevationAt, surfaceArea, planArea, volume, contours, excavation, init, addPoint, addSplit, removePoint, reset, simplify, parseCSV, parseDXF, hull, fromPoints, metrics, polyArea, inPoly, inLoops, clone };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.KMBim = root.KMBim || {}).topo = api;
})(typeof window !== 'undefined' ? window : globalThis);
