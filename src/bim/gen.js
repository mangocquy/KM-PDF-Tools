/* Generative Design trong trình duyệt (thuần JS, chạy được trong node): sinh nhiều phương án (outcomes) từ biến, ràng buộc và mục tiêu, có hạt giống (seed) nên lặp lại được.
   3 bài toán: layout (chia mặt bằng thành phòng), area (phân bổ diện tích theo bảng chỉ tiêu), daylight (bố trí cửa sổ trên một mặt tường). Mọi số đo bằng mm. */
(function (root) {
  'use strict';
  const rng = (seed) => { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const PROBLEMS = {
    layout: { name: 'Floor layout (split a footprint into rooms)', vars: [['rooms', 'Number of rooms', 2, 8]], cons: [['minArea', 'Minimum room area (m²)', 6]], goals: [['balance', 'Even room areas', 1], ['short', 'Short partition length', 1], ['access', 'Rooms touching the facade', 1]] },
    area: { name: 'Area allocation (units with target areas)', vars: [['corridor', 'Corridor width (mm)', 1000, 2000]], cons: [['tol', 'Area tolerance (%)', 10]], goals: [['err', 'Match target areas', 1], ['circ', 'Small circulation share', 1]] },
    daylight: { name: 'Daylight (windows on a facade wall)', vars: [['count', 'Number of windows', 1, 6], ['width', 'Window width (mm)', 600, 2400], ['sill', 'Sill height (mm)', 600, 1100]], cons: [['pier', 'Min solid pier (mm)', 300]], goals: [['ratio', 'Glazing ratio near target', 1], ['even', 'Even spacing', 1]] },
  };
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  /* chia hình chữ nhật r={x0,y0,x1,y1} thành n phòng bằng cắt nhị phân ngẫu nhiên */
  function split(r, n, R, out, walls) {
    if (n <= 1) { out.push(r); return; } const w = r.x1 - r.x0, h = r.y1 - r.y0, vert = w >= h ? R() < 0.85 : R() < 0.15, n1 = Math.max(1, Math.min(n - 1, Math.round(n * (0.35 + 0.3 * R()))));
    const f = 0.5 + (n1 / n - 0.5) * 0.7 + (R() - 0.5) * 0.12;
    if (vert) { const x = r.x0 + w * f; walls.push([[x, r.y0], [x, r.y1]]); split({ x0: r.x0, y0: r.y0, x1: x, y1: r.y1 }, n1, R, out, walls); split({ x0: x, y0: r.y0, x1: r.x1, y1: r.y1 }, n - n1, R, out, walls); }
    else { const y = r.y0 + h * f; walls.push([[r.x0, y], [r.x1, y]]); split({ x0: r.x0, y0: r.y0, x1: r.x1, y1: y }, n1, R, out, walls); split({ x0: r.x0, y0: y, x1: r.x1, y1: r.y1 }, n - n1, R, out, walls); }
  }
  const area = (r) => (r.x1 - r.x0) * (r.y1 - r.y0) / 1e6;
  function genLayout(P, R) {
    const W = P.W, D = P.D, n = Math.round(P.vars.rooms[0] + R() * (P.vars.rooms[1] - P.vars.rooms[0])), rooms = [], walls = []; split({ x0: 0, y0: 0, x1: W, y1: D }, n, R, rooms, walls);
    const ar = rooms.map(area), min = Math.min(...ar); if (min < P.cons.minArea) return null;
    const mean = ar.reduce((a, b) => a + b, 0) / ar.length, sd = Math.sqrt(ar.reduce((a, b) => a + (b - mean) ** 2, 0) / ar.length), len = walls.reduce((a, w) => a + Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]), 0);
    const touch = rooms.filter((r) => r.x0 <= 1 || r.y0 <= 1 || r.x1 >= W - 1 || r.y1 >= D - 1).length / rooms.length;
    return { vars: { rooms: n }, plan: { rooms, walls }, metrics: { 'Rooms': n, 'Min area m²': +min.toFixed(1), 'Area spread': +(sd / mean).toFixed(3), 'Partition m': +(len / 1000).toFixed(1), 'Facade access': +touch.toFixed(2) },
      goals: { balance: clamp01(1 - sd / mean * 2), short: clamp01(1 - len / (2 * (W + D) * 1.2)), access: touch } };
  }
  function genArea(P, R) {
    const T = P.targets, W = P.W, D = P.D, cw = P.vars.corridor[0] + R() * (P.vars.corridor[1] - P.vars.corridor[0]), uh = D - cw, tot = T.reduce((a, b) => a + b, 0), rooms = [], walls = []; if (uh < 2000) return null;
    const jit = T.map((t) => t * (0.9 + 0.2 * R())), js = jit.reduce((a, b) => a + b, 0); let x = 0;
    jit.forEach((t, i) => { const w = W * t / js, r = { x0: x, y0: cw, x1: x + w, y1: D }; rooms.push(r); x += w; if (i < jit.length - 1) walls.push([[x, cw], [x, D]]); });
    walls.push([[0, cw], [W, cw]]);
    const ar = rooms.map(area), errs = ar.map((a, i) => Math.abs(a - T[i]) / T[i]), maxErr = Math.max(...errs); if (maxErr * 100 > P.cons.tol) return null; const circ = cw * W / 1e6 / (W * D / 1e6);
    return { vars: { corridor: Math.round(cw) }, plan: { rooms, walls }, metrics: { 'Units': T.length, 'Max area error %': +(maxErr * 100).toFixed(1), 'Corridor mm': Math.round(cw), 'Circulation %': +(circ * 100).toFixed(1) }, goals: { err: clamp01(1 - maxErr * 5), circ: clamp01(1 - circ * 2) } };
  }
  function genDay(P, R) {
    const L = P.L, H = P.H, V = P.vars, n = Math.round(V.count[0] + R() * (V.count[1] - V.count[0])), w = Math.round(V.width[0] + R() * (V.width[1] - V.width[0])), sill = Math.round(V.sill[0] + R() * (V.sill[1] - V.sill[0])), wh = Math.min(P.winH, H - sill - 200);
    const free = L - n * w, gap = free / (n + 1); if (gap < P.cons.pier || wh < 400) return null; const ops = []; for (let i = 0; i < n; i++) ops.push({ t: Math.round(gap * (i + 1) + w * i + w / 2), w, h: wh, sill });
    const ratio = n * w * wh / (L * H);
    return { vars: { count: n, width: w, sill }, plan: { windows: ops }, metrics: { Windows: n, 'Width mm': w, 'Sill mm': sill, 'Glazing %': +(ratio * 100).toFixed(1), 'Pier mm': Math.round(gap) }, goals: { ratio: clamp01(1 - Math.abs(ratio - P.targetRatio) / P.targetRatio), even: clamp01(gap / (w + 1) > 0.3 ? 1 : gap / (w * 0.3)) } };
  }
  /* sinh tối đa `count` phương án hợp lệ; weights: {goal: w}; trả về mảng đã xếp theo điểm giảm dần */
  function run(kind, P, opts) {
    opts = opts || {}; const count = opts.count || 24, seed = opts.seed || 1, W = opts.weights || {}, g = { layout: genLayout, area: genArea, daylight: genDay }[kind]; if (!g) throw new Error('Unknown problem: ' + kind);
    const out = []; let tries = 0; for (let k = 0; k < count * 40 && out.length < count; k++) { tries++; const R = rng(seed * 100003 + k * 7919 + 17), o = g(P, R); if (!o) continue; o.seed = seed * 100003 + k * 7919 + 17; out.push(o); }
    const keys = Object.keys(PROBLEMS[kind].goals.reduce((m, q) => (m[q[0]] = 1, m), {})); for (const o of out) { let s = 0, ws = 0; for (const key of keys) { const w = W[key] === undefined ? 1 : W[key]; s += w * (o.goals[key] || 0); ws += w; } o.score = ws ? +(s / ws).toFixed(4) : 0; }
    out.sort((a, b) => b.score - a.score); out.forEach((o, i) => { o.id = i + 1; }); out.tries = tries; return out;
  }
  const api = { PROBLEMS, run, rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.KMBim = root.KMBim || {}).gen = api;
})(typeof window !== 'undefined' ? window : globalThis);
