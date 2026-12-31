/* KM BIM — bộ vẽ vector 2D (mặt bằng / mặt đứng / mặt cắt) thuần hình học, chạy được trong node để kiểm tra.
   render(doc, view, opts) -> scene { items, bounds, kind }  (đơn vị mm mô hình, v hướng lên)
   toSvgGroup(scene, N)    -> { defs, g, w, h }               (đơn vị mm trên giấy, tỷ lệ 1:N, gốc ở góc trên trái)
   Nét: cut 0.5 mm · proj 0.18 mm · thin 0.1 mm (trên giấy). */
(function (root) {
  'use strict';
  const EPS = 1e-6;
  const LW = { cut: 0.5, proj: 0.18, thin: 0.1, grid: 0.13, level: 0.1 };
  /* Revit: Text Offset ≈ 0,5 mm / Text Size 2,5–3 mm; cộng khoảng đệm dưới chữ → chân chữ cách đường dim ≈ 0,4 × cỡ chữ */
  const DIM_TG = 0.4;
  const ELEV = { front: [0, 1], back: [0, -1], right: [-1, 0], left: [1, 0] }; // hướng nhìn f (mặt bằng)

  /* cắt đa giác bởi nửa mặt phẳng d(p) >= c (Sutherland–Hodgman) */
  function clip(poly, d, c) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], dp = d(p) - c, dq = d(q) - c;
      if (dp >= -EPS) out.push(p);
      if ((dp > EPS && dq < -EPS) || (dp < -EPS && dq > EPS)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    return out.length >= 3 ? out : [];
  }
  const area = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };

  /* P trừ lỗ H: lỗ lồi → trừ chính xác theo từng cạnh; lỗ lõm → dùng hộp bao */
  function cutHole(P, H) {
    let H2 = H.slice(); if (area(H2) < 0) H2.reverse(); const n = H2.length; let convex = n >= 3;
    for (let i = 0; i < n && convex; i++) { const p = H2[i], q = H2[(i + 1) % n], r = H2[(i + 2) % n]; if ((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]) < -1e-6) convex = false; }
    if (!convex) { /* lỗ lõm: tách thành các tam giác (ear clipping) rồi trừ lần lượt từng tam giác lồi */
      const V = H2.slice(), tris = []; let guard = 0; const cr = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), inT = (p, a2, b2, c2) => cr(a2, b2, p) >= -1e-9 && cr(b2, c2, p) >= -1e-9 && cr(c2, a2, p) >= -1e-9;
      while (V.length > 3 && guard++ < 500) { let cut = false; for (let i = 0; i < V.length; i++) { const p = V[(i + V.length - 1) % V.length], q = V[i], r = V[(i + 1) % V.length]; if (cr(p, q, r) <= 1e-9) continue; if (V.some((t) => t !== p && t !== q && t !== r && inT(t, p, q, r))) continue; tris.push([p, q, r]); V.splice(i, 1); cut = true; break; } if (!cut) break; }
      if (V.length === 3) tris.push(V.slice()); let ps = [P]; for (const T of tris) { const nx = []; for (const Q of ps) for (const R of cutHole(Q, T)) nx.push(R); ps = nx; } return ps;
    }
    const out = [], nm = (i) => { const p = H2[i], q = H2[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l, p]; };
    for (let i = 0; i < n; i++) { const [ax, ay, p] = nm(i), c = ax * p[0] + ay * p[1]; let Q = clip(P, (q) => ax * q[0] + ay * q[1], c); for (let j = 0; j < i && Q.length; j++) { const [bx, by, pj] = nm(j); Q = clip(Q, (q) => -(bx * q[0] + by * q[1]), -(bx * pj[0] + by * pj[1])); } if (Q.length >= 3) out.push(Q); }
    return out;
  }
  /* gom các vật thể dạng lăng trụ: {poly, z0, z1, cls, fill} */
  function solids(doc, vis, ph) {
    const out = [];
    if (vis('walls')) for (const w of doc.walls.filter(ph)) for (const s of doc.wallPiecesFine(w)) out.push({ poly: s.poly, z0: s.z0, z1: s.z1, cls: 'wall', key: 'w' + w.id });
    if (vis('floors')) for (const f of doc.floors.filter(ph)) {
      const z = doc.floorZ(f), rise = doc.roofRise ? doc.roofRise(f) : null; let ps = [f.pts];
      for (const h of (doc.holesFor ? doc.holesFor(f) : [])) { const nx = []; for (const P of ps) for (const Q of cutHole(P, h)) nx.push(Q); ps = nx; }
      for (const P of ps) out.push({ poly: P, z0: z.z0, z1: z.z1, cls: 'floor', rise, key: 'f' + f.id });
    }
    if (vis('curtains')) for (const t of (doc.curtains || []).filter(ph)) { const cb = doc.curtainBoxes(t), n = [-cb.u[1], cb.u[0]], P = (s, d) => [t.a[0] + cb.u[0] * s + n[0] * d, t.a[1] + cb.u[1] * s + n[1] * d]; for (const b of cb.boxes) out.push({ key: 'v' + t.id, poly: [P(b.s0, -b.d / 2), P(b.s1, -b.d / 2), P(b.s1, b.d / 2), P(b.s0, b.d / 2)], z0: b.z0, z1: b.z1, cls: b.glass ? 'window' : 'col' }); }
    if (vis('comps')) for (const c of (doc.comps || []).filter(ph)) for (const q of doc.compParts(c)) out.push({ poly: q.poly, z0: q.z0, z1: q.z1, cls: 'comp', key: 'k' + c.id });
    if (vis('stairs')) for (const s of (doc.stairs || []).filter(ph)) for (const st of doc.stairGeom(s).steps) out.push({ poly: st.poly, z0: st.z0, z1: st.z1, cls: 'stair', rise: st.rise, key: 't' + s.id });
    if (vis('railings')) for (const r of (doc.railings || []).filter(ph)) { const z = doc.railZ(r); out.push({ poly: doc.railPoly(r), z0: z.z0, z1: z.z1, cls: 'rail', key: 'r' + r.id }); }
    if (vis('columns')) for (const c of doc.columns.filter(ph)) { const z = doc.columnZ(c); out.push({ poly: doc.columnPolygon(c), z0: z.z0, z1: z.z1, cls: 'col', key: 'c' + c.id }); }
    for (const o of doc.openings.filter(ph)) {
      if (!vis(o.kind === 'door' ? 'doors' : 'windows')) continue; const g = doc.openingGeom(o); if (!g) continue; const hw = o.kind === 'door' ? 22 : 12;
      const P = (a, s) => [a[0] + g.n[0] * s, a[1] + g.n[1] * s];
      out.push({ poly: [P(g.p0, hw), P(g.p1, hw), P(g.p1, -hw), P(g.p0, -hw)], z0: g.z0, z1: g.z1, cls: o.kind, key: 'o' + o.id });
    }
    return out;
  }

  /* hợp các hình chữ nhật cùng đáy z0 (tường ép theo mái bị chia thành nhiều dải bậc thang) thành đa giác viền trên bậc thang, mỗi đoạn liền kề một đa giác */
  function unionRects(R) {
    const xs = [...new Set(R.flatMap((q) => [q.a, q.b]))].sort((x, y) => x - y), seg = [];
    for (let i = 0; i + 1 < xs.length; i++) { const m = (xs[i] + xs[i + 1]) / 2; let top = null, z0 = null; for (const q of R) if (q.a <= m && q.b >= m) { top = top === null ? q.z1 : Math.max(top, q.z1); z0 = z0 === null ? q.z0 : Math.min(z0, q.z0); } if (top !== null && xs[i + 1] - xs[i] > 1e-6) seg.push({ a: xs[i], b: xs[i + 1], z0, z1: top }); }
    const runs = []; let cur = null; for (const g of seg) { if (cur && g.a <= cur[cur.length - 1].b + 0.5) { const l = cur[cur.length - 1]; if (Math.abs(l.z1 - g.z1) < 0.5 && Math.abs(l.z0 - g.z0) < 0.5) l.b = g.b; else cur.push(Object.assign({}, g)); } else { cur = [Object.assign({}, g)]; runs.push(cur); } }
    /* dải hẹp (≤150) = mẫu của mặt dốc → nối trung điểm thành đường xiên mượt; đoạn rộng = phẳng; chênh cao lớn = bậc thật */
    return runs.map((run) => {
      const W = (g) => g.b - g.a, strip = (g) => W(g) <= 150, top = [], bot = [];
      for (const g of run) { bot.push([g.a, g.z0], [g.b, g.z0]); }
      run.forEach((g, i) => {
        const pv = run[i - 1], nx = run[i + 1], m = (g.a + g.b) / 2;
        if (!strip(g)) { top.push([g.a, g.z1], [g.b, g.z1]); return; }
        const smoothL = pv && strip(pv) && Math.abs(pv.z1 - g.z1) <= 2 * Math.max(W(pv), W(g)), smoothR = nx && strip(nx) && Math.abs(nx.z1 - g.z1) <= 2 * Math.max(W(nx), W(g));
        if (!pv || !smoothL) { const sl = smoothR ? (nx.z1 - g.z1) / (((nx.a + nx.b) / 2) - m) : 0; top.push([g.a, g.z1 - sl * (m - g.a)]); }
        top.push([m, g.z1]);
        if (!nx || !smoothR) { const sl = smoothL ? (g.z1 - pv.z1) / (m - ((pv.a + pv.b) / 2)) : 0; top.push([g.b, g.z1 + sl * (g.b - m)]); }
      });
      const pts = bot.concat(top.reverse()); return { pts, a: run[0].a, b: run[run.length - 1].b, z0: Math.min(...run.map((g) => g.z0)), z1: Math.max(...run.map((g) => g.z1)) };
    });
  }
  /* mặt cắt qua mái nhiều mặt phẳng: lấy mẫu dày rồi thay đoạn chứa điểm gãy bằng giao điểm hai đường kề → góc nhọn đúng, không bị vát */
  function sharpen(P) {
    if (P.length < 5) return P; const out = [P[0]], sl = (a, b) => (b[1] - a[1]) / ((b[0] - a[0]) || 1e-9);
    for (let i = 1; i < P.length - 1; i++) {
      const a = P[i - 1], b = P[i], c = P[i + 1], s1 = sl(a, b), s2 = sl(b, c);
      if (Math.abs(s1 - s2) > 1e-3 && i >= 2 && i + 2 < P.length) { const d = P[i + 2], s0 = sl(P[i - 2], a), s3 = sl(c, d); if (Math.abs(s0 - s1) < 1e-3 && Math.abs(s2 - s3) < 1e-3) { /* kink nằm trong đoạn (b,c) */ const A = [b[0], b[1]], den = s1 - s2; if (Math.abs(den) > 1e-9) { const u = (c[1] - b[1] + s1 * b[0] - s2 * c[0]) / den; if (u >= b[0] - 1e-6 && u <= c[0] + 1e-6) { out.pop(); out.push(A); out.push([u, b[1] + s1 * (u - b[0])]); i++; continue; } } } }
      out.push(b);
    }
    out.push(P[P.length - 1]); return out;
  }
  function arcPts(H, E, O, n) { // cung quanh H từ E đến O (đi cung ngắn)
    const a0 = Math.atan2(E[1] - H[1], E[0] - H[0]); let a1 = Math.atan2(O[1] - H[1], O[0] - H[0]), d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const r = Math.hypot(E[0] - H[0], E[1] - H[1]), pts = []; for (let i = 0; i <= n; i++) { const a = a0 + d * i / n; pts.push([H[0] + r * Math.cos(a), H[1] + r * Math.sin(a)]); } return pts;
  }

  /* ---------------- mặt bằng ---------------- */
  function renderPlan(doc, lvId, vis, N, ph, detail) {
    const items = [], z = doc.vrZ(lvId), cutPolys = [];
    const add = (it) => items.push(it);
    if (vis('floors')) for (const f of doc.floors.filter(ph)) { const fz = doc.floorZv(f); const c = doc.classZ(fz, lvId, z); if (c && c !== 'beyond') { add({ k: 'poly', pts: f.pts, fill: 'none', lw: 'thin' });
      /* mái dốc: vẽ thêm đường sống mái / diềm / máng nước (cạnh các mặt phẳng mái) như Revit */
      if (f.sub === 'roof' && f.form === 'fp') { const F = doc.roofFacets(f); if (F && F.facets) for (const fc of F.facets) for (let i = 0; i < fc.poly.length; i++) { const p = fc.poly[i], q = fc.poly[(i + 1) % fc.poly.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 1) add({ k: 'line', a: [p[0], p[1]], b: [q[0], q[1]], lw: 'proj' }); } } } }
    if (vis('stairs')) for (const s of (doc.stairs || []).filter(ph)) { const zz = doc.stairZ(s), c = doc.classZ(zz, lvId, z); if (!c || c === 'beyond') continue; const g = doc.stairGeom(s); if (g.form === 'ramp') add({ k: 'poly', pts: g.outline, fill: 'none', lw: 'proj' }); else for (const st of g.steps) add({ k: 'poly', pts: st.poly, fill: 'none', lw: st.landing ? 'proj' : 'thin' }); for (let i = 0; i + 1 < g.line.length; i++) add({ k: 'line', a: g.line[i], b: g.line[i + 1], lw: 'thin' }); }
    if (vis('railings')) for (const r of (doc.railings || []).filter(ph)) { const c = doc.classZ(doc.railZ(r), lvId, z); if (c && c !== 'beyond') add({ k: 'poly', pts: doc.railPoly(r), fill: 'none', lw: 'proj' }); }
    const consider = (poly, t, cls, dem) => { const c = doc.classZ(t, lvId, z); if (c === 'cut') cutPolys.push(dem ? { pts: poly, dem: true } : poly); else if (c === 'proj') add({ k: 'poly', pts: poly, fill: 'none', lw: 'proj', dash: dem ? '1.5 1' : undefined }); };
    if (vis('walls')) for (const w of doc.walls.filter(ph)) for (const s of doc.wallPiecesFine(w)) consider(s.poly, s, 'wall', doc.demolished(w));
    if (vis('columns')) for (const c of doc.columns.filter(ph)) consider(doc.columnPolygon(c), doc.columnZ(c), 'col', doc.demolished(c));
    // viền ngoài của phần cắt: vẽ nét dày gấp đôi rồi phủ nền lên → chỉ còn viền ở biên hợp
    for (const q of cutPolys) { const p = q.pts || q; add({ k: 'poly', pts: p, fill: 'none', lw: 'cut', mul: 2, dash: q.dem ? '1.5 1' : undefined }); }
    for (const q of cutPolys) add({ k: 'poly', pts: q.pts || q, fill: q.dem ? 'white' : 'hatch', lw: null });
    for (const o of doc.openings.filter(ph)) {
      if (!vis(o.kind === 'door' ? 'doors' : 'windows')) continue; const w = doc.wall(o.wall), g = doc.openingGeom(o); if (!w || !g) continue;
      const wz = doc.wallZ(w), oz = { z0: wz.z0 + o.sill, z1: wz.z0 + o.sill + o.h }; if (doc.classZ(wz, lvId, z) !== 'cut') continue;
      const hi = Math.max(g.eL, g.eR), lo = Math.min(g.eL, g.eR), pt = (b, du, dn) => [b[0] + g.u[0] * du + g.n[0] * dn, b[1] + g.u[1] * du + g.n[1] * dn];
      add({ k: 'poly', pts: [pt(g.p0, 0, hi + 2), pt(g.p1, 0, hi + 2), pt(g.p1, 0, lo - 2), pt(g.p0, 0, lo - 2)], fill: 'white', lw: null });
      add({ k: 'line', a: pt(g.p0, 0, lo), b: pt(g.p0, 0, hi), lw: 'proj' }); add({ k: 'line', a: pt(g.p1, 0, lo), b: pt(g.p1, 0, hi), lw: 'proj' });
      if (o.kind === 'window' && o.open) { /* lỗ mở */ } else if (o.kind === 'window') { const t = hi - lo; for (const dn of (detail === 'coarse' ? [lo, hi] : [lo, hi, (lo + hi) / 2 - t / 6, (lo + hi) / 2 + t / 6])) add({ k: 'line', a: pt(g.p0, 0, dn), b: pt(g.p1, 0, dn), lw: dn === lo || dn === hi ? 'proj' : 'thin' }); }
      else {
        const hg = o.hand >= 0 ? g.p0 : g.p1, ot = o.hand >= 0 ? g.p1 : g.p0, sd = o.swing >= 0 ? 1 : -1, E = pt(hg, 0, sd * o.w);
        add({ k: 'line', a: hg, b: E, lw: 'proj' }); add({ k: 'poly', pts: arcPts(hg, E, ot, 24), fill: 'none', lw: 'thin', open: true });
      }
    }
    if (vis('grids')) for (const g of doc.grids) {
      const pts = doc.gridPoints(g); add({ k: 'poly', pts, fill: 'none', lw: 'grid', open: true, dash: '8 2 1.5 2' });
      const e = pts[0], e2 = pts[pts.length - 1], ex = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] + (a[0] - b[0]) / L, a[1] + (a[1] - b[1]) / L]; };
      add({ k: 'bubble', p: e, dir: ex(e, pts[1]), s: g.name || '' }); add({ k: 'bubble', p: e2, dir: ex(e2, pts[pts.length - 2]), s: g.name || '' });
    }
    if (vis('dims')) for (const d of doc.dims) {
      const g = doc.dimGeom(d); if (!g) continue; const tkd = (q, u, n) => { if (d.tk === 'dot') add({ k: 'line', a: [q[0] - u[0] * 0.3 * N, q[1] - u[1] * 0.3 * N], b: [q[0] + u[0] * 0.3 * N, q[1] + u[1] * 0.3 * N], lw: 'proj' }); else add({ k: 'line', a: [q[0] - (u[0] + n[0]) * 1.2 * N, q[1] - (u[1] + n[1]) * 1.2 * N], b: [q[0] + (u[0] + n[0]) * 1.2 * N, q[1] + (u[1] + n[1]) * 1.2 * N], lw: 'proj' }); };
      const ext = (e, q) => { const dx = q[0] - e[0], dy = q[1] - e[1], l = Math.hypot(dx, dy) || 1; add({ k: 'line', a: [e[0] + dx / l * Math.min(l, 1.5 * N), e[1] + dy / l * Math.min(l, 1.5 * N)], b: [q[0] + dx / l * 1.5 * N, q[1] + dy / l * 1.5 * N], lw: 'thin' }); };
      const txt = (a, b, lab, off) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]]; let ang = Math.atan2(u[1], u[0]) * 180 / Math.PI; if (ang > 90 || ang < -90) ang += 180; add({ k: 'text', p: [(a[0] + b[0]) / 2 + n[0] * off, (a[1] + b[1]) / 2 + n[1] * off], s: lab, anchor: 'middle', rot: -ang }); };
      if (g.angular) {
        const m = 24, ar = []; for (let i = 0; i <= m; i++) { const a = g.a0 + g.sw * i / m; ar.push([g.O[0] + Math.cos(a) * g.r, g.O[1] + Math.sin(a) * g.r]); } for (let i = 0; i < m; i++) add({ k: 'line', a: ar[i], b: ar[i + 1], lw: 'thin' });
        ext(g.e1, g.q1); ext(g.e2, g.q2); const am = g.a0 + g.sw / 2; add({ k: 'text', p: [g.O[0] + Math.cos(am) * (g.r + 1.6 * N), g.O[1] + Math.sin(am) * (g.r + 1.6 * N)], s: doc.dimLabel(d, g.value, 1), anchor: 'middle', rot: 0 }); continue;
      }
      if (g.radial) { add({ k: 'line', a: g.q1, b: g.q2, lw: 'thin' }); const ex2 = [g.q2[0] + g.u[0] * 0, g.q2[1]]; const kx = 0.8 * N; add({ k: 'line', a: [g.O[0] - kx, g.O[1]], b: [g.O[0] + kx, g.O[1]], lw: 'thin' }); add({ k: 'line', a: [g.O[0], g.O[1] - kx], b: [g.O[0], g.O[1] + kx], lw: 'thin' }); txt(g.q1, g.q2, doc.dimLabel(d, g.value, 1), (DIM_TG * 2.5 + 1) * N); continue; }
      g.pts.forEach((p) => ext(p.e, p.q)); add({ k: 'line', a: g.q1, b: g.q2, lw: 'thin' });
      const L0 = Math.hypot(g.q2[0] - g.q1[0], g.q2[1] - g.q1[1]) || 1, u0 = [(g.q2[0] - g.q1[0]) / L0, (g.q2[1] - g.q1[1]) / L0], n0 = [-u0[1], u0[0]]; g.pts.forEach((p) => tkd(p.q, u0, n0));
      g.segs.forEach((sg) => txt(sg.a, sg.b, doc.dimLabel(d, sg.value, g.segs.length), (DIM_TG * 2.5 + 1) * N));
    }
    return items;
  }

  /* ---------------- mặt đứng / mặt cắt ---------------- */
  function renderSide(doc, view, vis, ph, detail) {
    const items = [], sol = solids(doc, vis, ph);
    let f, r, a, L = Infinity, depthMax = Infinity, cutMode = false;
    if (view.kind === 'section') {
      const s = view.section; a = view.flip ? s.b : s.a; const b = view.flip ? s.a : s.b; L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; r = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; f = [-r[1], r[0]]; depthMax = s.depth || 20000; cutMode = true;
    } else { f = ELEV[view.name]; r = [f[1], -f[0]]; a = [0, 0]; }
    const U = (p) => (p[0] - a[0]) * r[0] + (p[1] - a[1]) * r[1], D = (p) => (p[0] - a[0]) * f[0] + (p[1] - a[1]) * f[1];
    const faces = [], caps = [];
    for (const s of sol) {
      let P = s.poly; if (cutMode) { P = clip(P, D, 0); if (P.length) P = clip(P, (p) => -D(p), -depthMax); if (P.length) P = clip(P, U, 0); if (P.length) P = clip(P, (p) => -U(p), -L); }
      if (P.length < 3) continue; const ccw = area(P) > 0;
      for (let i = 0; i < P.length; i++) {
        const p = P[i], q = P[(i + 1) % P.length], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy); if (len < 0.5) continue;
        const n = ccw ? [dy / len, -dx / len] : [-dy / len, dx / len], u1 = U(p), u2 = U(q), d1 = D(p), d2 = D(q);
        if (cutMode && Math.abs(d1) < 0.5 && Math.abs(d2) < 0.5) { caps.push({ u1: Math.min(u1, u2), u2: Math.max(u1, u2), z0: s.z0, z1: s.z1, cls: s.cls, rise: s.rise, key: s.key }); continue; }
        if (n[0] * f[0] + n[1] * f[1] >= -1e-4) continue; // mặt quay lưng
        if (Math.abs(u2 - u1) < 0.5) continue;
        if (s.rise) { const N = 8, top = [], bot = []; for (let k = 0; k <= N; k++) { const t = k / N, x = p[0] + dx * t, y = p[1] + dy * t, rr = s.rise(x, y) || 0, uu = u1 + (u2 - u1) * t; top.push([uu, s.z1 + rr]); bot.push([uu, s.z0 + rr]); } faces.push({ pts: bot.concat(top.reverse()), depth: (d1 + d2) / 2, cls: s.cls }); }
        else faces.push({ pts: [[u1, s.z0], [u2, s.z0], [u2, s.z1], [u1, s.z1]], depth: (d1 + d2) / 2, cls: s.cls, key: s.key, rc: s.cls === 'wall' ? { a: Math.min(u1, u2), b: Math.max(u1, u2), z0: s.z0, z1: s.z1 } : null });
      }
    }
    /* gộp các mặt cắt liền kề cùng vật thể (do chia mảnh quanh lỗ) để không có vạch dọc giả */
    { const g = {}, rest = []; for (const c of caps) { if (c.rise || !c.key || c.cls !== 'floor') { rest.push(c); continue; } (g[c.key + '|' + c.z0 + '|' + c.z1] = g[c.key + '|' + c.z0 + '|' + c.z1] || []).push(c); }
      caps.length = 0; for (const c of rest) caps.push(c); for (const k in g) { const A = g[k].sort((x, y) => x.u1 - y.u1); let cur = null; for (const c of A) { if (cur && c.u1 <= cur.u2 + 0.5) cur.u2 = Math.max(cur.u2, c.u2); else { cur = Object.assign({}, c); caps.push(cur); } } } }
    /* tường bị chia thành nhiều mảnh (wallPiecesFine): gộp các mặt chữ nhật liền kề cùng độ sâu/cao độ để không có vạch dọc giả */
    { const rest = [], g = {}; for (const q of faces) { if (!q.rc) { rest.push(q); continue; } (g[q.key + '|' + Math.round(q.rc.z0)] = g[q.key + '|' + Math.round(q.rc.z0)] || []).push(q); }
      faces.length = 0; for (const q of rest) faces.push(q); for (const k in g) { const dp = g[k].reduce((t, q) => t + q.depth, 0) / g[k].length; for (const u of unionRects(g[k].map((q) => q.rc))) faces.push({ pts: u.pts, depth: dp, cls: 'wall', key: g[k][0].key }); } }
    { const rest = [], g = {}; for (const c of caps) { if (c.rise || !c.key || c.cls !== 'wall') { rest.push(c); continue; } const kk = c.key + '|' + Math.round(c.z0); (g[kk] = g[kk] || []).push(c); }
      caps.length = 0; for (const c of rest) caps.push(c); for (const k in g) for (const u of unionRects(g[k].map((c) => ({ a: c.u1, b: c.u2, z0: c.z0, z1: c.z1 })))) caps.push({ u1: u.a, u2: u.b, z0: u.z0, z1: u.z1, cls: 'wall', key: g[k][0].key, pts: u.pts }); }
    faces.sort((x, y) => y.depth - x.depth);
    const fillOf = (c) => (c === 'window' ? '#cfe6f5' : 'white');
    for (const q of faces) items.push({ k: 'poly', pts: q.pts, fill: fillOf(q.cls), lw: q.cls === 'window' || q.cls === 'door' ? 'thin' : 'proj', src: q.key });
    for (const c of caps) if (c.rise) { const N = 64, top = [], bot = []; for (let k = 0; k <= N; k++) { const uu = c.u1 + (c.u2 - c.u1) * k / N, x = a[0] + r[0] * uu, y = a[1] + r[1] * uu, rr = c.rise(x, y) || 0; top.push([uu, c.z1 + rr]); bot.push([uu, c.z0 + rr]); } items.push({ k: 'poly', pts: sharpen(bot).concat(sharpen(top).reverse()), fill: 'hatch', lw: 'cut', src: c.key }); }
    const OSG = doc.constructor && doc.constructor.outsideSegs3, rectOf = (c) => c.pts || [[c.u1, c.z0], [c.u2, c.z0], [c.u2, c.z1], [c.u1, c.z1]];
    for (const c of caps) if (!c.rise && OSG && c.key && doc.joins && doc.joins.length) {
      const partners = caps.filter((o) => o !== c && o.key && !o.rise && o.key !== c.key && doc.joinOf(c.key, o.key)); if (!partners.length) continue; c.merged = true;
      const R = rectOf(c); items.push({ k: 'poly', pts: R, fill: 'hatch', lw: null, src: c.key });
      for (const [A, B] of OSG(R.map((q, i) => [[q[0], q[1], 0], [R[(i + 1) % R.length][0], R[(i + 1) % R.length][1], 0]]), partners.map((o) => ({ poly: rectOf(o), z0: -1e9, z1: 1e9 })))) items.push({ k: 'line', a: [A[0], A[1]], b: [B[0], B[1]], lw: 'cut' });
    }
    for (const c of caps) if (!c.rise && !c.merged) items.push({ k: 'poly', pts: rectOf(c), fill: c.cls === 'window' || c.cls === 'door' ? '#cfe6f5' : 'hatch', lw: 'cut', src: c.key });
    /* Medium / Fine: nét ranh giới các lớp của tường bị cắt (mặt cắt vuông góc hoặc xiên đều tính theo giao điểm với mặt phẳng cắt) */
    if (cutMode && detail && detail !== 'coarse') for (const c of caps) {
      if (c.rise || c.cls !== 'wall' || !c.key || c.key[0] !== 'w') continue; const w = doc.wall(+c.key.slice(1)); if (!w) continue; const lg = doc.layerGeom(w); if (!lg || !lg.lines) continue;
      for (const ln of lg.lines) { const p = ln[0], q = ln[1], dp = D(p), dq = D(q); if (dp * dq > 0 || Math.abs(dp - dq) < 1e-9) continue; const t = dp / (dp - dq), x = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], u = U(x); if (u <= c.u1 + 0.5 || u >= c.u2 - 0.5) continue; items.push({ k: 'line', a: [u, c.z0], b: [u, c.z1], lw: 'thin', src: c.key }); }
    }
    // bounds + đường cao độ
    let b = bounds(items); if (!b) b = { minU: 0, maxU: 1000, minV: 0, maxV: 1000 };
    if (vis('levels')) {
      const x0 = b.minU - 800, x1 = b.maxU + 800;
      for (const l of doc.levels) { items.push({ k: 'line', a: [x0, l.elev], b: [x1, l.elev], lw: 'level', dash: '10 2 1.5 2' }); items.push({ k: 'text', p: [x1 + 200, l.elev], s: l.name + '  ' + (l.elev >= 0 ? '+' : '−') + (Math.abs(l.elev) / 1000).toFixed(3), anchor: 'start' }); }
    }
    if (cutMode && vis('grids')) for (const g of doc.grids) {
      const pts = doc.gridPoints(g), p = pts[0], q = pts[pts.length - 1], dp = D(p), dq = D(q); if (dp * dq > 0 && Math.min(Math.abs(dp), Math.abs(dq)) > 1) continue; // không cắt qua mặt phẳng cắt thì bỏ
      const t = Math.abs(dp - dq) < EPS ? 0 : dp / (dp - dq), x = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], u = U(x); if (u < 0 || u > L) continue;
      const zt = Math.max(...doc.levels.map((l) => l.elev), 0) + 3000; items.push({ k: 'line', a: [u, b.minV - 500], b: [u, zt], lw: 'grid', dash: '8 2 1.5 2' }); items.push({ k: 'bubble', p: [u, zt], dir: [u, zt + 1], s: g.name || '' });
    }
    return items;
  }

  /* dim trong mặt cắt (đứng 'v' đo chênh cao, ngang 'h' đo chênh u), kích thước chữ theo tỉ lệ N */
  function secDims(items, dims, N) {
    for (const d of dims || []) {
      const v = d.k === 'v', A = v ? d.a[1] : d.a[0], B = v ? d.b[1] : d.b[0], pu = (z, u) => (v ? [u, z] : [z, u]), val = Math.abs(B - A), mid = (A + B) / 2, gap = 1.5 * N, ov = 1.5 * N, tk = 1.2 * N, sd = d.id;
      const side = Math.sign(d.p - (v ? (d.a[0] + d.b[0]) / 2 : (d.a[1] + d.b[1]) / 2)) || 1;
      const e1 = v ? [d.a[0], d.a[1]] : [d.a[0], d.a[1]], e2 = [d.b[0], d.b[1]];
      const q1 = v ? [d.p, d.a[1]] : [d.a[0], d.p], q2 = v ? [d.p, d.b[1]] : [d.b[0], d.p];
      const ext = (e, q) => { const dir = v ? [Math.sign(q[0] - e[0]) || 1, 0] : [0, Math.sign(q[1] - e[1]) || 1]; items.push({ k: 'line', a: [e[0] + dir[0] * gap, e[1] + dir[1] * gap], b: [q[0] + dir[0] * ov, q[1] + dir[1] * ov], lw: 'thin' }); };
      ext(e1, q1); ext(e2, q2);
      items.push({ k: 'line', a: q1, b: q2, lw: 'thin', sd });
      for (const q of [q1, q2]) items.push({ k: 'line', a: [q[0] - tk, q[1] - tk], b: [q[0] + tk, q[1] + tk], lw: 'cut' });
      items.push({ k: 'text', p: v ? [d.p, mid] : [mid, d.p], s: d.txt ? d.txt : String(Math.round(val)), dimTxt: d.k, sd });
    }
  }
  function bounds(items) {
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    const ex = (p) => { if (p[0] < minU) minU = p[0]; if (p[0] > maxU) maxU = p[0]; if (p[1] < minV) minV = p[1]; if (p[1] > maxV) maxV = p[1]; };
    for (const it of items) { if (it.k === 'poly') it.pts.forEach(ex); else if (it.k === 'line') { ex(it.a); ex(it.b); } else if (it.k === 'bubble') { ex(it.p); ex(it.dir); } }
    return isFinite(minU) ? { minU, maxU, minV, maxV } : null;
  }

  /* view: {kind:'plan', level} | {kind:'elev', name:'front|back|left|right'} | {kind:'section', section, flip?} */
  function render(doc, view, opts) {
    opts = opts || {}; const vp = (opts.viewProp || {}).vis || {}, vis = opts.vis || ((c) => vp[c] !== false);
    const pf = (opts.viewProp || {}).phaseFilter, vph = (opts.viewProp || {}).phase, ph = (e) => doc.phaseOk(e, pf, vph), items = view.kind === 'plan' ? renderPlan(doc, view.level || 1, vis, opts.scale || 100, ph, (opts.viewProp || {}).detail) : renderSide(doc, view, vis, ph, (opts.viewProp || {}).detail);
    let b = bounds(items) || { minU: 0, maxU: 1000, minV: 0, maxV: 1000 };
    if (view.kind === 'plan' && vis('grids')) { b = { minU: b.minU - 1500, maxU: b.maxU + 1500, minV: b.minV - 1500, maxV: b.maxV + 1500 }; }
    for (const it of items) if (it.k === 'text') { b.maxU = Math.max(b.maxU, it.p[0] + 5500); }
    if (view.kind === 'section' && view.section && view.section.dims && view.section.dims.length) { secDims(items, view.section.dims, opts.scale || 100); b = bounds(items) || b; for (const it of items) if (it.k === 'text') b.maxU = Math.max(b.maxU, it.p[0] + 5500); }
    const tips = {}; if (view.kind !== 'plan') { const tip = (k) => { try { const id = +k.slice(1), c = k[0]; if (c === 'w') { const w = doc.wall(id); return w ? 'Basic Wall: ' + ((doc.group(w.grp) || {}).name || 'Wall') : ''; } if (c === 'f') { const f = doc.floor(id); return f ? (f.sub === 'roof' ? 'Roof' : f.sub === 'ceiling' ? 'Ceiling' : 'Floor') + ' ' + id : ''; } if (c === 'o') { const o = doc.opening(id); return o ? (o.kind === 'door' ? 'Door' : 'Window') + ' ' + id : ''; } return { c: 'Column', v: 'Curtain wall', t: 'Stair', r: 'Railing', k: 'Component' }[c] + ' ' + id; } catch (e) { return ''; } }; for (const it of items) if (it.src && !tips[it.src]) tips[it.src] = tip(it.src); }
    let crop = false; if (view.kind === 'section' && opts.viewProp && opts.viewProp.cropOn !== false) { const ci = opts.viewProp.cropIns; if (ci) { b = { minU: b.minU + (ci.l || 0), maxU: b.maxU - (ci.r || 0), minV: b.minV + (ci.b || 0), maxV: b.maxV - (ci.t || 0) }; crop = true; } }
    return { kind: view.kind, items, bounds: b, crop, tips };
  }

  /* ---------------- SVG ---------------- */
  const f2 = (n) => (Math.round(n * 100) / 100).toString();
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DEFS = '<pattern id="kmhatch" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.6" height="1.6" fill="#f2f2f2"/><line x1="0" y1="0" x2="0" y2="1.6" stroke="#666" stroke-width=".12"/></pattern>';

  let cropSeq = 0;
  function toSvgGroup(scene, N, opt) {
    opt = opt || {}; const b = scene.bounds, X = (u) => (u - b.minU) / N, Y = (v) => (b.maxV - v) / N, P = (p) => f2(X(p[0])) + ',' + f2(Y(p[1]));
    let g = '';
    const fillOf = (c) => (c === 'hatch' ? 'url(#kmhatch)' : c || 'none');
    for (const it of scene.items) {
      if (it.k === 'poly') {
        const lw = it.lw ? LW[it.lw] * (it.mul || 1) : 0, d = 'M' + it.pts.map(P).join('L') + (it.open ? '' : 'Z');
        g += '<path' + (it.src ? ' data-src="' + it.src + '"' : '') + ' d="' + d + '" fill="' + fillOf(it.fill) + '"' + (lw ? ' stroke="#000" stroke-width="' + f2(lw) + '" stroke-linejoin="miter"' : ' stroke="none"') + (it.dash ? ' stroke-dasharray="' + it.dash + '"' : '') + (it.src && scene.tips && scene.tips[it.src] ? '><title>' + esc(scene.tips[it.src]) + '</title></path>' : '/>');
      } else if (it.k === 'line') g += '<line x1="' + f2(X(it.a[0])) + '" y1="' + f2(Y(it.a[1])) + '" x2="' + f2(X(it.b[0])) + '" y2="' + f2(Y(it.b[1])) + '" stroke="#000" stroke-width="' + LW[it.lw] + '"' + (it.src ? ' data-src="' + it.src + '"' : '') + (it.sd ? ' data-sdim="' + it.sd + '" style="cursor:pointer"' : '') + (it.dash ? ' stroke-dasharray="' + it.dash + '"' : '') + '/>';
      else if (it.k === 'text' && it.dimTxt) { const x = X(it.p[0]), y = Y(it.p[1]), v = it.dimTxt === 'v', tx = v ? x - DIM_TG * 2.5 : x, ty = v ? y : y - DIM_TG * 2.5; g += '<text' + (it.sd ? ' data-sdim="' + it.sd + '"' : '') + ' transform="translate(' + f2(tx) + ' ' + f2(ty) + ') rotate(' + (v ? -90 : 0) + ') scale(0.8 1)" font-size="2.5" font-family="Arial,Helvetica,sans-serif" text-anchor="middle">' + esc(it.s) + '</text>'; }
      else if (it.k === 'text') g += '<text' + (it.sd ? ' data-sdim="' + it.sd + '"' : '') + (it.rot ? ' transform="rotate(' + f2(it.rot) + ' ' + f2(X(it.p[0])) + ' ' + f2(Y(it.p[1])) + ')"' : '') + ' x="' + f2(X(it.p[0])) + '" y="' + f2(Y(it.p[1]) + 1) + '" font-size="2.5" font-family="Arial,Helvetica,sans-serif" text-anchor="' + (it.anchor || 'start') + '">' + esc(it.s) + '</text>';
      else if (it.k === 'bubble') {
        const x = X(it.p[0]), y = Y(it.p[1]), dx = X(it.dir[0]) - x, dy = Y(it.dir[1]) - y, L = Math.hypot(dx, dy) || 1, cx = x + dx / L * 3, cy = y + dy / L * 3;
        g += '<circle cx="' + f2(cx) + '" cy="' + f2(cy) + '" r="3" fill="white" stroke="#000" stroke-width="' + LW.grid + '"/><text x="' + f2(cx) + '" y="' + f2(cy + 0.9) + '" font-size="2.6" font-family="Arial,Helvetica,sans-serif" text-anchor="middle">' + esc(it.s) + '</text>';
      }
    }
    const w = (b.maxU - b.minU) / N, h = (b.maxV - b.minV) / N; let defs = DEFS;
    if (scene.crop) { const id = 'kmcrp' + (++cropSeq); defs += '<clipPath id="' + id + '"><rect x="0" y="0" width="' + f2(w) + '" height="' + f2(h) + '"/></clipPath>'; g = '<g clip-path="url(#' + id + ')">' + g + '</g>'; }
    return { defs, g, w, h };
  }

  function toSvg(scene, N, opt) { const r = toSvgGroup(scene, N, opt), pad = 5; return { w: r.w + pad * 2, h: r.h + pad * 2, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + f2(r.w + pad * 2) + ' ' + f2(r.h + pad * 2) + '" width="' + f2(r.w + pad * 2) + 'mm" height="' + f2(r.h + pad * 2) + 'mm"><defs>' + r.defs + '</defs><rect width="100%" height="100%" fill="white"/><g transform="translate(' + pad + ',' + pad + ')">' + r.g + '</g></svg>' }; }

  const VNAME = { front: 'Front elevation', back: 'Rear elevation', right: 'Right elevation', left: 'Left elevation' };
  /* khoá view → {scene, name, scale}; 'plan:<tầng>' | 'front|back|left|right' | 'sec:<id>' */
  function sceneForView(doc, key, N) {
    const vk = String(key).startsWith('plan') ? 'plan' : key, vp = doc.viewProp(vk), scale = N || vp.scale || 100, o = { viewProp: vp, scale };
    if (String(key).startsWith('plan')) { const lv = +String(key).split(':')[1] || doc.levels[0].id, l = doc.level(lv); if (!l) return null; return { scene: render(doc, { kind: 'plan', level: lv }, o), name: 'Plan – ' + l.name, scale }; }
    if (String(key).startsWith('sec:')) { const s = doc.section(+String(key).slice(4)); if (!s) return null; return { scene: render(doc, { kind: 'section', section: s, flip: s.flip }, o), name: s.name, scale }; }
    if (ELEV[key]) return { scene: render(doc, { kind: 'elev', name: key }, o), name: VNAME[key], scale };
    return null;
  }

  /* tờ bản vẽ: khung viền, các viewport, khung tên. o.sel = viewport đang chọn, o.clean = bỏ nét chọn/vùng bắt chuột (khi xuất) */
  function sheetSvg(doc, sh, o) {
    o = o || {}; const [W, H] = doc.sheetSize(sh), boxes = [], t = (x, y, s, size, extra) => '<text x="' + f2(x) + '" y="' + f2(y) + '" font-size="' + size + '" font-family="Arial,Helvetica,sans-serif"' + (extra || '') + '>' + esc(s) + '</text>';
    let g = '', defs = DEFS;
    g += '<rect x="20" y="10" width="' + (W - 30) + '" height="' + (H - 20) + '" fill="none" stroke="#000" stroke-width="0.7"/>';
    sh.views.forEach((vp, i) => {
      const r = sceneForView(doc, vp.view, vp.scale); if (!r) return; const q = toSvgGroup(r.scene, vp.scale), w = q.w, h = q.h, sel = o.sel === vp.id && !o.clean;
      boxes.push({ id: vp.id, x: vp.x, y: vp.y, w: Math.max(w, 40), h: h + 13 });
      g += '<g data-vp="' + vp.id + '" transform="translate(' + f2(vp.x) + ',' + f2(vp.y) + ')">' + (o.clean ? '' : '<rect x="-2" y="-2" width="' + f2(w + 4) + '" height="' + f2(h + 15) + '" fill="transparent"' + (sel ? ' stroke="#2f7dff" stroke-width="0.4" stroke-dasharray="2 1.5"' : '') + '/>') + q.g
        + '<line x1="0" y1="' + f2(h + 3) + '" x2="' + f2(Math.max(w, 40)) + '" y2="' + f2(h + 3) + '" stroke="#000" stroke-width="0.35"/><circle cx="4" cy="' + f2(h + 8.2) + '" r="3.5" fill="white" stroke="#000" stroke-width="0.25"/>' + t(4, h + 9.3, String(i + 1), 3, ' text-anchor="middle"') + t(10, h + 8, r.name, 3.5, ' font-weight="bold"') + t(10, h + 11.6, 'Scale 1 : ' + vp.scale, 2.5) + '</g>';
    });
    const bw = 180, bh = 56, bx = W - 10 - bw, by = H - 10 - bh, L = (x1, y1, x2, y2) => '<line x1="' + f2(bx + x1) + '" y1="' + f2(by + y1) + '" x2="' + f2(bx + x2) + '" y2="' + f2(by + y2) + '" stroke="#000" stroke-width="0.35"/>';
    g += '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" fill="white" stroke="#000" stroke-width="0.7"/>' + L(120, 0, 120, bh) + L(0, 16, 120, 16) + L(0, 36, 120, 36) + L(60, 36, 60, bh) + L(120, 18, bw, 18);
    const lab = (x, y, s) => t(bx + x, by + y, s, 2, ' fill="#555"');
    g += lab(2, 4, 'PROJECT') + t(bx + 2, by + 12, sh.project || '', 5.5, ' font-weight="bold"') + lab(2, 20, 'SHEET NAME') + t(bx + 2, by + 30, sh.name || '', 6, ' font-weight="bold"') + lab(2, 40, 'CLIENT') + t(bx + 2, by + 50, sh.client || '', 3.5) + lab(62, 40, 'DRAWN BY') + t(bx + 62, by + 50, sh.drawnBy || '', 3.5)
      + lab(122, 4, 'DATE') + t(bx + 122, by + 13, sh.date || '', 4) + lab(122, 22, 'SHEET NUMBER') + t(bx + 150, by + 46, sh.number || '', 9, ' font-weight="bold" text-anchor="middle"') + t(bx + bw - 3, by + bh - 3, sh.size, 2.5, ' text-anchor="end" fill="#555"');
    return { W, H, boxes, defs, g };
  }
  function sheetToSvg(doc, sh) { const r = sheetSvg(doc, sh, { clean: true }); return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + r.W + ' ' + r.H + '" width="' + r.W + 'mm" height="' + r.H + 'mm"><defs>' + r.defs + '</defs><rect width="' + r.W + '" height="' + r.H + '" fill="white"/>' + r.g + '</svg>'; }

  const api = { DIM_TG, secDims, render, toSvgGroup, toSvg, clip, LW, ELEV, sceneForView, sheetSvg, sheetToSvg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.KMBim = root.KMBim || {}).draw = api;
})(typeof self !== 'undefined' ? self : globalThis);
