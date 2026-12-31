/* Mặt tường dạng B-rep (kiểu Revit) — logic thuần, không đụng three.js.
   Một mặt tường là MỘT đa giác (vòng biên ngoài + các vòng biên trong cho cửa/lỗ mở), không chia thành mảnh.
   loops(pieces): pieces = các hình thang trong mặt phẳng (t, z) = [{ ta, tb, zb:[b0,b1], zt:[t0,t1], roof }].
   Hợp các hình thang → bỏ các cạnh chung (hai chiều ngược nhau triệt tiêu) → nối cạnh còn lại thành vòng khép kín.
   Trả về [{ outer:[{t,z,roof}], holes:[[{t,z,roof}], ...] }] (outer ngược chiều kim đồng hồ, holes cùng chiều kim đồng hồ). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.KMBim = root.KMBim || {}; root.KMBim.wallface = api; }
})(typeof self !== 'undefined' ? self : this, function () {
  const R = (v) => Math.round(v * 100) / 100, key = (t, z) => R(t) + ',' + R(z);
  const area = (L) => { let a = 0; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length]; a += p.t * q.z - q.t * p.z; } return a / 2; };
  function inside(L, t, z) { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const a = L[i], b = L[j]; if ((a.z > z) !== (b.z > z) && t < (b.t - a.t) * (z - a.z) / (b.z - a.z) + a.t) c = !c; } return c; }
  function loops(pcs, opt) {
    const ts = [...new Set(pcs.flatMap((p) => [R(p.ta), R(p.tb)]))].sort((a, b) => a - b), roofV = new Set(), E = [];
    for (const p of pcs) {
      const q = [[p.ta, p.zb[0]], [p.tb, p.zb[1]], [p.tb, p.zt[1]], [p.ta, p.zt[0]]];
      for (let k = 0; k < 4; k++) {
        const a = q[k], b = q[(k + 1) % 4], top = k === 2 && p.roof, pts = [a];
        if (Math.abs(a[0] - b[0]) > 1e-6) { const lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]), mid = ts.filter((t) => t > lo + 0.005 && t < hi - 0.005); if (b[0] < a[0]) mid.reverse(); for (const t of mid) pts.push([t, a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0])]); }
        pts.push(b); if (top) for (const v of pts) roofV.add(key(v[0], v[1]));
        for (let i = 0; i + 1 < pts.length; i++) E.push([pts[i], pts[i + 1]]);
      }
    }
    /* cạnh đứng: tách tại mọi z của các đỉnh cùng t */
    const zAt = new Map(); for (const [a, b] of E) for (const v of [a, b]) { const k = R(v[0]); if (!zAt.has(k)) zAt.set(k, new Set()); zAt.get(k).add(R(v[1])); }
    const E2 = []; for (const [a, b] of E) {
      if (Math.abs(R(a[0]) - R(b[0])) > 0) { E2.push([a, b]); continue; }
      const zs = [...zAt.get(R(a[0]))].filter((z) => z > Math.min(a[1], b[1]) + 0.005 && z < Math.max(a[1], b[1]) - 0.005).sort((x, y) => x - y); if (b[1] < a[1]) zs.reverse();
      const pts = [a, ...zs.map((z) => [a[0], z]), b]; for (let i = 0; i + 1 < pts.length; i++) E2.push([pts[i], pts[i + 1]]);
    }
    /* triệt tiêu các cặp cạnh ngược chiều */
    const live = []; const cnt = new Map();
    for (const e of E2) { const ka = key(e[0][0], e[0][1]), kb = key(e[1][0], e[1][1]); if (ka === kb) continue; const rk = kb + '>' + ka, arr = cnt.get(rk); if (arr && arr.length) { arr.pop(); continue; } const fk = ka + '>' + kb; if (!cnt.has(fk)) cnt.set(fk, []); const rec = { a: e[0], b: e[1], ka, kb, fk, dead: false }; cnt.get(fk).push(rec); live.push(rec); }
    const rem = live.filter((r) => { const arr = cnt.get(r.fk); return arr && arr.includes(r); });
    const out = new Map(); for (const r of rem) { if (!out.has(r.ka)) out.set(r.ka, []); out.get(r.ka).push(r); }
    const L = [];
    for (const r0 of rem) {
      if (r0.dead) continue; const loop = []; let r = r0, guard = 0;
      while (r && !r.dead && guard++ < 100000) { r.dead = true; loop.push({ t: r.a[0], z: r.a[1], roof: roofV.has(r.ka) }); if (r.kb === r0.ka) break; const nx = (out.get(r.kb) || []).filter((x) => !x.dead); if (!nx.length) { r = null; break; } let best = nx[0]; if (nx.length > 1) { const d0 = [r.b[0] - r.a[0], r.b[1] - r.a[1]]; let bs = -1e9; for (const x of nx) { const d1 = [x.b[0] - x.a[0], x.b[1] - x.a[1]], s = Math.atan2(d0[0] * d1[1] - d0[1] * d1[0], d0[0] * d1[0] + d0[1] * d1[1]); if (s > bs) { bs = s; best = x; } } } r = best; }
      if (r && loop.length >= 3) L.push(loop);
    }
    /* bỏ đỉnh thẳng hàng (trừ đỉnh mái dốc — hình 3D có thể gãy ở đó; tường cong giữ nguyên để mặt cong đủ đỉnh) */
    if (!(opt && opt.keep)) for (const lp of L) { let ch = true; while (ch && lp.length > 3) { ch = false; for (let i = 0; i < lp.length; i++) { const p = lp[(i + lp.length - 1) % lp.length], c = lp[i], n = lp[(i + 1) % lp.length]; if (c.roof) continue; const cr = (c.t - p.t) * (n.z - c.z) - (c.z - p.z) * (n.t - c.t), dt = (c.t - p.t) * (n.t - c.t) + (c.z - p.z) * (n.z - c.z); if (Math.abs(cr) < 1e-6 * (Math.hypot(c.t - p.t, c.z - p.z) + 1) && dt > 0) { lp.splice(i, 1); ch = true; break; } } } }
    const outers = L.filter((l) => area(l) > 0).map((l) => ({ outer: l, holes: [] })), holes = L.filter((l) => area(l) < 0);
    for (const h of holes) { const o = outers.find((x) => inside(x.outer, h[0].t, h[0].z)) || outers.find((x) => inside(x.outer, (h[0].t + h[1].t) / 2, (h[0].z + h[1].z) / 2)); if (o) o.holes.push(h); }
    return outers;
  }
  return { loops, area };
});
