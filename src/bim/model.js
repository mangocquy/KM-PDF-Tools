/* BIM tool 3D - mô hình dữ liệu (đơn vị mm, mặt bằng x/y; không phụ thuộc giao diện nên chạy được trong node để test) */
(function (root) {
  'use strict';
  const FAM = (root.KMBim && root.KMBim.family) || (typeof require !== 'undefined' ? require('./family.js') : null);
  const TOPO = (root.KMBim && root.KMBim.topo) || (typeof require !== 'undefined' ? require('./topo.js') : null);
  const HOST = (root.KMBim && root.KMBim.hosted) || (typeof require !== 'undefined' ? require('./hosted.js') : null);
  const VERSION = 1, JOIN_TOL = 2;
  const PALETTE = ['#c9a27e', '#7fb3a6', '#a58fd1', '#d98c6a', '#6f9bd1'];
  const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  const same = (p, q) => dist(p, q) <= JOIN_TOL;

  const DEF_VR = { top: { lv: 'assoc', off: 3000 }, cut: { off: 1200 }, bot: { lv: 'assoc', off: 0 }, depth: { lv: 'assoc', off: 0 } };
  const LOC = { center: 'Wall centerline', coreC: 'Core centerline', ext: 'Finish face: exterior', int: 'Finish face: interior', coreExt: 'Core face: exterior', coreInt: 'Core face: interior' };
  /* ---- cấu tạo tường nhiều lớp (như Edit Assembly của Revit): lớp xếp từ phía NGOÀI vào phía TRONG; lõi nằm giữa hai ranh giới lõi ---- */
  const WMATS = { 'Concrete': '#b9a98f', 'Brick': '#c97b5a', 'Plaster': '#d9d2c3', 'Paint': '#f4f1e8', 'Wall tile': '#8fb0c2', 'Gypsum board': '#e6e3dc', 'Insulation': '#e8d27a', 'Air gap': '#dcebf2', 'Waterproof membrane': '#33363f', 'Wood': '#a9743f', 'Granite': '#8d8d93', 'Glass': '#8fb8d8', 'Steel': '#7f8a99' };
  const LAYER_FN = { struct: 'Structure [1]', subst: 'Substrate [2]', therm: 'Insulation / Air gap [3]', memb: 'Waterproof membrane', fin1: 'Finish 1 [4]', fin2: 'Finish 2 [5]' };
  /* mẫu gạch (hatch) của vật liệu ở mức chi tiết Mịn: [góc độ, bước mm] */
  const HATCH = { 'Brick': [45, 70], 'Concrete': [45, 110], 'Wood': [0, 60], 'Insulation': [45, 45], 'Steel': [45, 35], 'Granite': [-45, 90], 'Wall tile': [-45, 50] };
  /* các đoạn song song góc ang, bước sp, cắt vào đa giác lồi poly */
  function hatchLines(poly, ang, sp) {
    const a = ang * Math.PI / 180, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], pr = poly.map((p) => p[0] * n[0] + p[1] * n[1]), lo = Math.min(...pr), hi = Math.max(...pr), out = [];
    for (let c = Math.ceil(lo / sp) * sp; c < hi; c += sp) { const hit = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], e0 = pr[i], e1 = pr[(i + 1) % poly.length]; if ((e0 - c) * (e1 - c) < 0) { const t = (c - e0) / (e1 - e0); hit.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } if (hit.length >= 2) out.push([hit[0], hit[1]]); }
    return out;
  }
  const WALL_PRESETS = [
    { name: 'Single brick wall 110 + 10 plaster both sides (130)', color: '#c97b5a', heightMm: 3000, func: 'int', layers: [{ fn: 'fin1', mat: 'Plaster', thick: 10 }, { fn: 'struct', mat: 'Brick', thick: 110, struct: true }, { fn: 'fin1', mat: 'Plaster', thick: 10 }], core: [1, 2] },
    { name: 'Double brick wall 220 + 10 plaster both sides (240)', color: '#b5654a', heightMm: 3000, func: 'ext', layers: [{ fn: 'fin1', mat: 'Plaster', thick: 10 }, { fn: 'struct', mat: 'Brick', thick: 220, struct: true }, { fn: 'fin1', mat: 'Plaster', thick: 10 }], core: [1, 2] },
  ];
  const PRESET_V = 2;
  const WALL_FN = { ext: 'Exterior', int: 'Furniture', found: 'Foundation', retain: 'Retaining wall', soffit: 'Eaves', core: 'Core - shaft' };
  const WALL_DEF = () => ({ base: 1, baseOff: 0, top: 'unc', topOff: 0, h: null, loc: 'center', room: true, struct: false, comments: '', mark: '', phase: 'new', phaseDem: 'none' });
  class BimDoc {
    constructor() { this.mng = defaultMng(); this.lvType = { sym: 'circle', pat: 'dashdot', lw: 1, ts: 2.5, col: '', showElev: true, showName: true }; this.groups = []; this.walls = []; this.nextId = 1; this.groupSeq = 0; this.name = 'BIM Project'; this.levels = [{ id: 1, name: 'Level 1', elev: 0 }, { id: 2, name: 'Level 2', elev: 3600 }]; this.grids = []; this.gridSeq = 0; this.dims = []; this.dimSeq = 0; this.viewRanges = {}; this.viewProps = {}; this.crops = { '3d': { scope: 0 } }; this.scopes = [{ id: 1, name: 'Views Overall', x0: -30000, y0: -30000, x1: 50000, y1: 40000, z0: 0, h: 37000, vis: {} }]; this.scopeSeq = 1; this.openings = []; this.floors = []; this.columns = []; this.sections = []; this.sheets = []; this.types = defaultTypes(); this.materials = defaultMaterials(); this.ifc = {}; this.uid = newUid(); this.stairs = []; this.railings = []; this.rooms = []; this.areas = []; this.seps = []; this.schedules = []; this.notes = []; this.comps = []; this.mlines = []; this.refs = []; this.locks = []; this.families = {}; this.texts3d = []; this.shafts = []; this.wcuts = []; this.unders = []; this.mgroups = []; this.joins = []; this.joinOff = []; this.curtains = []; this.eseq = { open: 0, floor: 0, col: 0, sec: 0, sheet: 0, stair: 0, rail: 0, room: 0, area: 0, sep: 0, sched: 0, note: 0, comp: 0, mline: 0, ref: 0, t3d: 0, shaft: 0, curt: 0, und: 0, mgrp: 0 }; this.addGroup(); this.addPresets(); this.presetsV = PRESET_V; this.addInnerScope(1, 3000, 'Grids and Levels'); }
    level(id) { return this.levels.find((l) => l.id === id) || this.levels[0]; }
    /* cao độ chân/đỉnh thực của tường (mm): chân = mức + lệch chân; đỉnh = chiều cao tự do hoặc mức đỉnh + lệch đỉnh */
    wallZ(w) {
      const z0 = this.level(w.base).elev + (w.baseOff || 0), g = this.group(w.grp);
      let z1 = w.top === 'unc' || !w.top ? z0 + (w.h > 0 ? w.h : g.heightMm) : this.level(w.top).elev + (w.topOff || 0);
      let z0b = z0; const fa = w.attBase && this.floors.find((f) => f.id === w.attBase), ft = w.attTop && this.floors.find((f) => f.id === w.attTop);
      if (fa) z0b = this.floorZ(fa).z1; if (ft) z1 = this.floorZ(ft).z0; /* gắn đáy lên mặt sàn, gắn đỉnh vào mặt dưới sàn/trần/mái */
      if (!(z1 - z0b >= 1)) z1 = z0b + 1; return { z0: z0b, z1 };
    }
    wallH(w) { const z = this.wallZ(w); return z.z1 - z.z0; }
    /* hai mép của tường theo pháp tuyến trái của đường định vị: [mép trái, mép phải] */
    /* cạnh hai mặt tường so với đường định vị: eL (phía ngoài, +pháp tuyến) và eR (phía trong); phụ thuộc cấu tạo lớp và đường định vị (tim, mặt, lõi) */
    edges(w) { const g = this.group(w.grp), T = g.thickMm, c = this.corePos(g), p = w.loc === 'ext' ? 0 : w.loc === 'int' ? T : w.loc === 'coreC' ? (c.e0 + c.e1) / 2 : w.loc === 'coreExt' ? c.e0 : w.loc === 'coreInt' ? c.e1 : T / 2; return { eL: p, eR: p - T }; }
    /* đảm bảo nhóm có danh sách lớp (dữ liệu cũ chỉ có thickMm) */
    layersOf(g) { if (!g.layers || !g.layers.length) g.layers = [{ fn: 'struct', mat: 'Concrete', thick: g.thickMm, wraps: false, struct: true, variable: false }]; if (!g.core || g.core.length !== 2) g.core = [0, g.layers.length]; return g.layers; }
    /* khoảng cách từ mặt ngoài tới hai ranh giới lõi */
    corePos(g) { const L = this.layersOf(g); let e0 = 0, e1 = 0; L.forEach((l, i) => { if (i < g.core[0]) e0 += l.thick; if (i < g.core[1]) e1 += l.thick; }); return { e0, e1, T: g.thickMm }; }
    /* thay toàn bộ cấu tạo lớp của nhóm; kiểm tra hợp lệ, độ dày tổng cập nhật; false nếu sai */
    setLayers(id, layers, core) {
      const g = this.group(id); if (!g || !Array.isArray(layers) || !layers.length) return false;
      const L = layers.map((l) => ({ fn: LAYER_FN[l.fn] ? l.fn : 'struct', mat: String(l.mat || 'Concrete'), thick: +l.thick, wraps: !!l.wraps, struct: !!l.struct, variable: !!l.variable }));
      if (L.some((l) => !(l.thick >= 0) || !isFinite(l.thick)) || L.some((l) => l.fn !== 'memb' && l.thick <= 0)) return false;
      const T = L.reduce((a, l) => a + l.thick, 0); if (!(T >= 1)) return false; const c = (core || [0, L.length]).map((x) => Math.max(0, Math.min(L.length, Math.round(x)))); if (c[1] < c[0]) return false;
      const oldT = g.thickMm; g.layers = L; g.core = c; g.thickMm = Math.round(T * 100) / 100;
      if (g.thickMm !== oldT && g.nameCustom === false && /^Wall/.test(g.name || '')) g.name = 'Wall ' + g.thickMm; return true;
    }
    /* hình học các lớp trên mặt bằng: fills (đa giác từng lớp) và lines (ranh giới giữa các lớp, đã cắt ở chỗ cửa) */
    layerGeom(w, single) {
      const g = this.group(w.grp), L = this.layersOf(g), T = g.thickMm, P = this.wallPolygon(w), lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], fills = [], lines = [];
      if ((L.length < 2 && !single) || !(T > 0)) return { fills, lines };
      if (w.bulge) { const F = this.arcFaces(w); if (!F) return { fills, lines }; const n = this.arcSteps(F), sg = F.rl > F.rr ? -1 : 1; let acc2 = 0; const ring = (r0, r1) => { const A = [], B = []; for (let i = 0; i <= n; i++) { A.push(this.arcPt(F, r0, i / n)); B.push(this.arcPt(F, r1, i / n)); } return A.concat(B.reverse()); };
        for (let i = 0; i < L.length; i++) { const r0 = F.rl + sg * acc2, r1 = r0 + sg * L[i].thick; acc2 += L[i].thick; if (L[i].thick > 0) fills.push({ poly: ring(r0, r1), color: this.matShade(L[i].mat), mat: L[i].mat, i }); if (i < L.length - 1) { const pts = []; for (let k = 0; k <= n; k++) pts.push(this.arcPt(F, r1, k / n)); for (let k = 0; k < n; k++) lines.push([pts[k], pts[k + 1]]); } }
        return { fills, lines }; } const len = this.length(w), u = [(w.b[0] - w.a[0]) / len, (w.b[1] - w.a[1]) / len], ops = this.openingsOf(w.id).map((o) => [o.t - o.w / 2, o.t + o.w / 2]).sort((x, y) => x[0] - y[0]);
      let acc = 0; for (let i = 0; i < L.length; i++) {
        const f0 = acc / T; acc += L[i].thick; const f1 = acc / T; if (L[i].thick > 0) fills.push({ poly: [lerp(P[0], P[3], f0), lerp(P[1], P[2], f0), lerp(P[1], P[2], f1), lerp(P[0], P[3], f1)], color: this.matShade(L[i].mat), mat: L[i].mat, i });
        if (i < L.length - 1 && f1 > 1e-6 && f1 < 1 - 1e-6) { const A = lerp(P[0], P[3], f1), B = lerp(P[1], P[2], f1), pr = (q) => (q[0] - w.a[0]) * u[0] + (q[1] - w.a[1]) * u[1], t0 = pr(A), t1 = pr(B), at = (t) => lerp(A, B, (t - t0) / ((t1 - t0) || 1)); let cur = t0; for (const [o0, o1] of ops) { if (o0 > cur + 0.5) lines.push([at(cur), at(Math.min(o0, t1)), i]); cur = Math.max(cur, o1); } if (t1 > cur + 0.5) lines.push([at(cur), B, i]); }
      }
      return { fills, lines };
    }
    /* ưu tiên dọn layer khi hai tường nối nhau (kiểu Revit): số nhỏ = ưu tiên cao; layer ưu tiên cao cắt xuyên các layer ưu tiên thấp hơn, gặp layer bằng hoặc cao hơn thì dừng (hợp nhất, không có nét) */
    layerPrio(fn) { return { struct: 1, subst: 2, therm: 3, fin1: 4, fin2: 5, memb: 6 }[fn] || 4; }
    /* nét ranh giới layer của tường w sau khi dọn với các tường nối (peers = mảng tường). lg = layerGeom(w) (lines có chỉ số ranh giới i).
       - phần nét nằm trong tường kia: giữ nếu ưu tiên của nét < ưu tiên layer của tường kia, ngược lại bỏ
       - nét chạm mặt tường kia ở đầu mút (tường đâm vào) được kéo xuyên qua các layer ưu tiên thấp hơn, dừng ở layer bằng/cao hơn */
    layerLinesJoined(w, lg, peers) {
      const L = this.layersOf(this.group(w.grp)), prio = (i) => Math.min(this.layerPrio(L[i].fn), this.layerPrio(L[i + 1].fn)), out = []; let segs = lg.lines.map(([a, b, i]) => ({ a, b, p: i === undefined ? 0 : prio(i) }));
      for (const o of peers) {
        if (!o || o === w || o.bulge || w.bulge) continue; const PO = this.wallPolygon(o), lo = this.layersOf(this.group(o.grp)), lgo = this.layerGeom(o, true), fills = lgo.fills, qOf = (pt) => { for (const f of fills) if (pip(pt, f.poly)) return this.layerPrio(lo[f.i].fn); return lo.length ? this.layerPrio(lo[0].fn) : 4; };
        const crossings = (a, b) => { const ts = [0, 1], d = [b[0] - a[0], b[1] - a[1]]; const edges = (P) => P.map((q, k) => [q, P[(k + 1) % P.length]]); for (const [c, e] of edges(PO).concat(...fills.map((f) => edges(f.poly)))) { const r = [e[0] - c[0], e[1] - c[1]], den = d[0] * r[1] - d[1] * r[0]; if (Math.abs(den) < 1e-9) continue; const t = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den, u = ((c[0] - a[0]) * d[1] - (c[1] - a[1]) * d[0]) / den; if (t > 1e-6 && t < 1 - 1e-6 && u >= -1e-6 && u <= 1 + 1e-6) ts.push(t); } return ts.sort((x, y) => x - y); };
        const next = []; for (const sg of segs) {
          let a = sg.a, b = sg.b; const onFace = (q) => { const P = PO, n = P.length; for (let k = 0; k < n; k++) { const c = P[k], e = P[(k + 1) % n], r = [e[0] - c[0], e[1] - c[1]], rl = Math.hypot(r[0], r[1]) || 1, t = ((q[0] - c[0]) * r[0] + (q[1] - c[1]) * r[1]) / (rl * rl), dd = Math.abs((q[0] - c[0]) * r[1] - (q[1] - c[1]) * r[0]) / rl; if (dd < 1.5 && t > -0.001 && t < 1.001) return true; } return false; };
          /* đầu mút chạm mặt tường kia → kéo dài vào trong tường kia (cho tới mặt xa) để xét ưu tiên */
          const bt = ['a', 'b'].filter((e) => { const j = this._join(w, e); return j && j.kind === 'butt' && j.other === o; }), ext = (from, to) => { if (!bt.length || !bt.some((e) => dist(from, w[e]) < dist(to, w[e])) || !onFace(from) || pip(mid2(from, to), PO)) return null; const d = [from[0] - to[0], from[1] - to[1]], dl = Math.hypot(d[0], d[1]) || 1, u = [d[0] / dl, d[1] / dl]; let far = 0; for (const q of PO) far = Math.max(far, Math.abs((q[0] - from[0]) * u[0] + (q[1] - from[1]) * u[1])); const tip = [from[0] + u[0] * (far + 1), from[1] + u[1] * (far + 1)]; return { from, tip }; };
          const mid2 = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; const pieces = [];
          const eb = ext(b, a), ea = ext(a, b); if (eb) pieces.push({ a: b, b: eb.tip, ext: true }); if (ea) pieces.push({ a: a, b: ea.tip, ext: true, rev: true });
          pieces.push({ a, b, ext: false });
          for (const pc of pieces) { const ts = crossings(pc.a, pc.b); let dead = false; for (let k = 0; k + 1 < ts.length; k++) { const t0 = ts[k], t1 = ts[k + 1]; if (t1 - t0 < 1e-6) continue; const A = [pc.a[0] + (pc.b[0] - pc.a[0]) * t0, pc.a[1] + (pc.b[1] - pc.a[1]) * t0], B = [pc.a[0] + (pc.b[0] - pc.a[0]) * t1, pc.a[1] + (pc.b[1] - pc.a[1]) * t1], m = mid2(A, B), inside = pip(m, PO);
            if (!inside) { if (!pc.ext) next.push({ a: A, b: B, p: sg.p }); else if (!dead) { /* đoạn kéo dài ngoài tường kia: bỏ */ } continue; }
            if (dead) continue; if (sg.p < qOf(m)) next.push({ a: A, b: B, p: sg.p }); else if (pc.ext) dead = true; } }
        }
        segs = next;
      }
      for (const sg of segs) out.push([sg.a, sg.b]); return out;
    }
    /* ---- nhóm tường: tên, màu, dày, cao. Tên dạng "Tường 220" tự chạy theo độ dày cho tới khi người dùng tự gõ tên ---- */
    addGroup(o) {
      const n = this.groups.length, g = Object.assign({ thickMm: 220, heightMm: 3000, color: PALETTE[n % PALETTE.length], nameCustom: false }, o || {});
      if (!g.name) g.name = 'Wall ' + g.thickMm; g.id = ++this.groupSeq; this.groups.push(g); return g;
    }
    /* thư viện mẫu tường dựng sẵn (như danh sách Type của Revit); chỉ thêm mẫu chưa có tên trùng */
    addPresets() {
      for (const P of WALL_PRESETS) {
        if (this.groups.some((g) => g.name === P.name)) continue; const T = P.layers.reduce((a, l) => a + l.thick, 0), g = this.addGroup({ name: P.name, nameCustom: true, heightMm: P.heightMm || 3000, thickMm: T, color: P.color, func: P.func || 'int' });
        this.setLayers(g.id, P.layers, P.core);
      }
    }
    group(id) { const g = this.groups.find((x) => x.id === id) || null; if (g && !g.layers) this.layersOf(g); return g; }
    setGroup(id, patch) {
      const g = this.group(id); if (!g) return; const oldT = g.thickMm;
      if (patch.name !== undefined) g.nameCustom = true;
      Object.assign(g, patch); if (patch.thickMm && patch.thickMm !== oldT && g.layers && g.layers.length) { const L = g.layers, f = patch.thickMm / (L.reduce((a, l) => a + l.thick, 0) || 1); for (const l of L) l.thick = Math.round(l.thick * f * 100) / 100; }
      if (patch.thickMm && patch.thickMm !== oldT && patch.name === undefined) {
        const m = /\d+(?:[.,]\d+)?/.exec(g.name || '');
        const auto = g.nameCustom === false && m && /^Wall/.test(g.name);
        if (auto) g.name = 'Wall ' + patch.thickMm;
      }
    }
    groupUsed(id) { return this.walls.some((w) => w.grp === id); }
    removeGroup(id) { if (this.groups.length <= 1 || this.groupUsed(id)) return false; this.groups = this.groups.filter((g) => g.id !== id); return true; }
    duplicateName(id) { const g = this.group(id); if (!g) return false; const k = (s) => String(s).trim().toLowerCase(); return this.groups.some((o) => o.id !== id && k(o.name) === k(g.name)); }
    /* ---- tường: đoạn thẳng a→b (đường tim) thuộc một nhóm ---- */
    addWall(a, b, grp) {
      if (dist(a, b) < 1) return null;
      const g = this.group(grp) || this.groups[0], w = Object.assign({ id: this.nextId++, a: [a[0], a[1]], b: [b[0], b[1]], grp: g.id }, WALL_DEF(), { base: this.levels[0].id }); this.walls.push(w); return w;
    }
    wall(id) { return this.walls.find((w) => w.id === id) || null; }
    removeWalls(ids) { const s = new Set(ids); const n = this.walls.length; this._dropHostedRefs(s, new Set(this.openings.filter((o) => s.has(o.wall)).map((o) => o.id)), new Set((this.wcuts || []).filter((c) => s.has(c.wall)).map((c) => c.id))); this.walls = this.walls.filter((w) => !s.has(w.id)); this.openings = this.openings.filter((o) => !s.has(o.wall)); this.wcuts = (this.wcuts || []).filter((c) => !s.has(c.wall)); return n - this.walls.length; }
    /* sửa thông số thể hiện của các tường (patch: base, baseOff, top, topOff, h, loc, room, struct, comments, mark, phase, phaseDem) */
    setWallProps(ids, patch) {
      const set = new Set(ids), P = {}; const num = (v) => (Number.isFinite(+v) ? +v : 0);
      for (const k of Object.keys(patch)) {
        const v = patch[k];
        if (k === 'base') P.base = this.level(+v).id; else if (k === 'top') P.top = v === 'unc' ? 'unc' : this.level(+v).id;
        else if (k === 'baseOff' || k === 'topOff') P[k] = num(v); else if (k === 'h') P.h = +v > 0 ? +v : null;
        else if (k === 'loc') P.loc = LOC[v] ? v : 'center'; else if (k === 'room' || k === 'struct') P[k] = !!v;
        else if (k === 'comments' || k === 'mark' || k === 'phase' || k === 'phaseDem') P[k] = String(v);
      }
      for (const w of this.walls) if (set.has(w.id)) Object.assign(w, P);
    }
    /* ---- lưới trục: đoạn thẳng (a→b) hoặc cung đi qua 3 điểm (a, b, c nằm trên cung); tên tự tăng 1,2,3 / A,B,C ---- */
    nextGridName() {
      const last = this.grids.length ? this.grids[this.grids.length - 1].name : null; if (last === null) return '1';
      let n = last; for (let i = 0; i < 5000; i++) { n = incName(n); if (!this.grids.some((g) => g.name === n)) return n; } return String(this.gridSeq + 1);
    }
    addGrid(o) {
      if (dist(o.a, o.b) < 1) return null; const g = { id: ++this.gridSeq, kind: o.kind === 'arc' ? 'arc' : 'line', name: o.name || this.nextGridName(), a: o.a.slice(), b: o.b.slice(), bub: [false, true] };
      if (g.kind === 'arc') g.c = o.c.slice(); this.grids.push(g); this.fitGridToBox(g); return g;
    }
    /* khung bao "Grids and Levels" điều khiển phạm vi lưới trục: đường thẳng được kéo dài/cắt đúng theo hộp (giữ hướng a→b) */
    fitGridToBox(g) {
      const bx = this.levelBox(); if (!bx || g.kind !== 'line') return false; const dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1]; let t0 = -Infinity, t1 = Infinity;
      for (const [o, d, lo, hi] of [[g.a[0], dx, bx.x0, bx.x1], [g.a[1], dy, bx.y0, bx.y1]]) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return false; } else { let u = (lo - o) / d, v = (hi - o) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); } }
      if (!(t1 - t0 > 1e-6) || !Number.isFinite(t0) || !Number.isFinite(t1)) return false;
      const A = [Math.round(g.a[0] + dx * t0), Math.round(g.a[1] + dy * t0)], B = [Math.round(g.a[0] + dx * t1), Math.round(g.a[1] + dy * t1)]; if (dist(A, B) < 1) return false; g.a = A; g.b = B; return true;
    }
    fitGridsToBox() { for (const g of this.grids) this.fitGridToBox(g); }
    grid(id) { return this.grids.find((g) => g.id === id) || null; }
    removeGrid(id) { const n = this.grids.length; this.grids = this.grids.filter((g) => g.id !== id); return n - this.grids.length; }
    gridNameTaken(id, name) { return this.grids.some((g) => g.id !== id && g.name === name); }
    gridPoints(g) { return g.kind === 'arc' ? arcPoints(g.a, g.b, g.c).points : [g.a, g.b]; }
    /* ---- phạm vi nhìn (View Range) của mặt bằng theo từng mức: mặt trên, mặt cắt, mặt dưới, độ sâu nhìn; lv 'assoc' = mức của chính mặt bằng ---- */
    viewRange(lvId) { const d = JSON.parse(JSON.stringify(DEF_VR)), v = this.viewRanges[lvId]; if (v) for (const k of Object.keys(d)) if (v[k]) Object.assign(d[k], v[k]); return d; }
    vrZ(lvId, vr) {
      vr = vr || this.viewRange(lvId); const at = (o) => (o.lv === 'assoc' || o.lv === undefined ? this.level(lvId).elev : this.level(+o.lv).elev) + (+o.off || 0);
      const z = { top: at(vr.top), cut: this.level(lvId).elev + (+vr.cut.off || 0), bot: at(vr.bot), depth: at(vr.depth) }, c = arguments[1] ? null : this.crops[lvId];
      if (c && (c.dc === 'line' || c.dc === 'noline')) z.depth = Math.max(z.depth, z.cut - Math.max(0, +c.dcOff || 0)); // cắt theo độ sâu (Depth Clipping): mặt xa = mặt cắt − khoảng cách
      return z;
    }
    /* ---- Extents: vùng cắt view (Crop), cắt ghi chú (Annotation Crop), hộp phạm vi (Scope Box), cắt theo độ sâu (Depth Clipping) — lưu theo từng mặt bằng ---- */
    crop(lvId) { return Object.assign({ on: false, show: true, annot: false, am: 300, rect: null, scope: 0, dc: 'none', dcOff: 2000 }, this.crops[lvId]); }
    defaultCropRect() {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const add = (p) => { if (!p) return; x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); };
      for (const w of this.walls) { add(w.a); add(w.b); } for (const g of this.grids) for (const q of this.gridPoints(g)) add(q); for (const f of this.floors) for (const q of (f.pts || [])) add(q);
      if (!Number.isFinite(x0)) return [-2000, -2000, 12000, 8000]; const m = 1500; return [Math.round(x0 - m), Math.round(y0 - m), Math.round(x1 + m), Math.round(y1 + m)];
    }
    scope(id) { return this.scopes.find((s) => s.id === id) || null; }
    cropRect(lvId) { const c = this.crop(lvId), s = c.scope ? this.scope(c.scope) : null; if (s) return [s.x0, s.y0, s.x1, s.y1]; return c.rect ? c.rect.slice() : this.defaultCropRect(); }
    annotRect(lvId) { const r = this.cropRect(lvId), m = Math.max(0, +this.crop(lvId).am || 0); return [r[0] - m, r[1] - m, r[2] + m, r[3] + m]; }
    setCrop(lvId, p) {
      const c = Object.assign({}, this.crop(lvId), p); if (c.scope && !this.scope(c.scope)) c.scope = 0;
      if (p.scope && lvId !== '3d') c.on = true; if (c.on && !c.rect) c.rect = this.defaultCropRect();
      if (p.rect) { const r = p.rect.map(Number); if (r.some((v) => !Number.isFinite(v))) return false; const q = [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])]; if (q[2] - q[0] < 200 || q[3] - q[1] < 200) return false; c.rect = q; }
      if (!['none', 'line', 'noline'].includes(c.dc)) c.dc = 'none'; c.dcOff = Math.max(0, +c.dcOff || 0); c.am = Math.max(0, +c.am || 0);
      this.crops[lvId] = c; return true;
    }
    /* điểm / hộp nằm trong vùng cắt? (rect = [x0,y0,x1,y1]) */
    inRect(r, p) { return p[0] >= r[0] && p[0] <= r[2] && p[1] >= r[1] && p[1] <= r[3]; }
    addScope(a, b, name) {
      const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]); if (x1 - x0 < 200 || y1 - y0 < 200) return null;
      const id = ++this.scopeSeq, s = { id, name: name || 'Scope Box ' + id, x0: Math.round(x0), y0: Math.round(y0), x1: Math.round(x1), y1: Math.round(y1), z0: 0, h: 3000, vis: {} }; this.scopes.push(s); return s;
    }
    /* hộp trong (scope box con): cách đều 4 mặt đứng (X, Y) của hộp ngoài (par) một khoảng inset (mm); trục Z giữ nguyên như hộp ngoài */
    _scopeInsetMax(p) { return Math.max(100, Math.floor(Math.min(p.x1 - p.x0, p.y1 - p.y0) / 2) - 100); }
    _syncScope(s) { const p = s.par ? this.scope(s.par) : null; if (!p) return; s.inset = Math.round(Math.max(100, Math.min(this._scopeInsetMax(p), +s.inset || 100))); const d = s.inset; s.x0 = p.x0 + d; s.y0 = p.y0 + d; s.x1 = p.x1 - d; s.y1 = p.y1 - d; s.z0 = p.z0 || 0; s.h = p.h; /* trục Z: không thụt, cùng cao độ với hộp ngoài */ }
    _syncKids(id) { for (const s of this.scopes) if (s.par === id) { this._syncScope(s); this._syncKids(s.id); } this.fitGridsToBox(); }
    addInnerScope(parentId, inset, name) { const p = this.scope(parentId); if (!p || p.lv) return null; const id = ++this.scopeSeq, s = { id, name: name || 'Scope Box ' + id, x0: 0, y0: 0, x1: 0, y1: 0, z0: 0, h: 3000, vis: {}, par: parentId, inset: +inset || 1500 }; this.scopes.push(s); this._syncScope(s); return s; }
    setScopeInset(id, d) { const s = this.scope(id); d = +d; if (!s || !s.par || !Number.isFinite(d)) return false; s.inset = d; this._syncScope(s); this._syncKids(id); return true; }
    removeScope(id) { const n = this.scopes.length; for (const k of this.scopes.filter((s) => s.par === id)) this.removeScope(k.id); this.scopes = this.scopes.filter((s) => s.id !== id); for (const k of Object.keys(this.crops)) if (this.crops[k].scope === id) { this.crops[k] = Object.assign({}, this.crops[k], { scope: 0, rect: null }); } return n !== this.scopes.length; }
    setScopeRect(id, r) { const sb = this.scope(id); if (!sb || sb.par) return false; r = r.map(Number); if (r.some((v) => !Number.isFinite(v))) return false; const q = [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])]; if (q[2] - q[0] < 200 || q[3] - q[1] < 200) return false; [sb.x0, sb.y0, sb.x1, sb.y1] = q.map(Math.round); this._syncKids(id); return true; }
    setScopeZ(id, z0, h) { const sb = this.scope(id); z0 = +z0; h = +h; if (!sb || sb.par || !Number.isFinite(z0) || !(h >= 100)) return false; sb.z0 = Math.round(z0); sb.h = Math.round(h); this._syncKids(id); return true; }
    setScopeH(id, h) { const s = this.scope(id); h = +h; if (!s || s.par || !(h >= 100)) return false; s.h = Math.round(h); this._syncKids(id); return true; }
    /* 'show' | 'hide' | undefined: ghi đè hiển thị hộp trong từng view (khóa view: '3d', 'plan'+tầng, 'front'..., 'sec:id') */
    setScopeVis(id, viewKey, ov) { const s = this.scope(id); if (!s) return false; if (ov === 'show' || ov === 'hide') s.vis[viewKey] = ov; else delete s.vis[viewKey]; return true; }
    scopeVisible(id, viewKey) { const s = this.scope(id); return !!s && !s.lv && s.vis[viewKey] !== 'hide'; } /* hộp của Level (s.lv) chỉ hiện khi chọn mặt phẳng Level */
    /* mặt phẳng Level: giới hạn (scope box riêng của Level) quyết định phần mặt phẳng trải rộng */
    levelRectDefault() {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const add = (p) => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); };
      for (const w of this.walls) { add(w.a); add(w.b); } for (const f of this.floors) for (const p of f.pts || []) add(p); if (!Number.isFinite(x0)) { x0 = 0; y0 = 0; x1 = 9000; y1 = 6000; }
      x0 -= 1500; y0 -= 1500; x1 += 1500; y1 += 1500; const W = Math.max(7000, x1 - x0), H = Math.max(5000, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; return [cx - W / 2, cy - H / 2, cx + W / 2, cy + H / 2].map(Math.round);
    }
    /* Level/Grid bám vào hộp trong (scope box con): phạm vi X, Y của Level lấy theo hộp này */
    levelBox() { return this.scopes.find((x) => x.par && !x.lv) || null; }
    levelScope(id, create) {
      { const b = this.levelBox(); if (b) return this.levels.some((x) => x.id === id) ? b : null; }
      const l = this.levels.find((x) => x.id === id); if (!l) return null; let s = l.scope ? this.scope(l.scope) : null;
      if (!s && create) { const r = this.levelRectDefault(); s = this.addScope([r[0], r[1]], [r[2], r[3]], 'Level scope - ' + l.name); if (s) { s.lv = l.id; s.z0 = l.elev - 600; s.h = 1200; l.scope = s.id; } }
      return s || null;
    }
    levelRect(id) { { const l0 = this.levels.find((x) => x.id === id); if (l0 && l0.e3) return l0.e3.slice(); } const s = this.levelScope(id, false); return s ? [s.x0, s.y0, s.x1, s.y1] : this.levelRectDefault(); }
    renameScope(id, name) { const s = this.scope(id); name = String(name || '').trim(); if (!s || !name || this.scopes.some((x) => x.id !== id && x.name === name)) return false; s.name = name; return true; }
    /* lỗi nếu thứ tự không đúng: mặt trên ≥ mặt cắt ≥ mặt dưới ≥ độ sâu nhìn */
    vrError(lvId, vr) {
      const z = this.vrZ(lvId, vr); if (z.top < z.cut) return 'The top must be at or above the cut plane.'; if (z.cut < z.bot) return 'The cut plane must be at or above the bottom.'; if (z.bot < z.depth) return 'The bottom must be at or above the view depth.'; return '';
    }
    viewProp(key) { return Object.assign({ displayModel: 'normal', detailNum: '1', rot: 'none', orient: 'project', wjd: 'all', csLoc: 'bg', sun: false, ulBase: 0, ulDir: 'down', scale: 100, detail: 'coarse', discipline: 'Architecture', phaseFilter: 'all', phase: 'new', comments: '', partsVis: 'orig', hiddenLines: 'disc', farOn: false, farOff: 304800, sec: null, titleOnSheet: '' }, this.viewProps[key]); }
    setViewProp(key, patch) { this.viewProps[key] = Object.assign({}, this.viewProps[key], patch); }
    nextLevelName() { let n = this.levels.length + 1; while (this.levels.some((l) => l.name === 'Level ' + n)) n++; return 'Level ' + n; }
    addLevel(elev, name, opt) { elev = Math.round(+elev); if (!Number.isFinite(elev) || this.levels.some((l) => Math.abs(l.elev - elev) < 1)) return null; const l = { id: Math.max(0, ...this.levels.map((x) => x.id)) + 1, name: name || this.nextLevelName(), elev }; if (opt && opt.plan === false) { l.fp = false; l.cp = false; } else if (opt) { if (opt.floor === false) l.fp = false; if (opt.ceil === false) l.cp = false; } this.levels.push(l); this.levels.sort((p, q) => p.elev - q.elev); return l; }
    setLevel(id, p) { const l = this.levels.find((x) => x.id === id); if (!l) return false; const nm = p.name === undefined ? l.name : String(p.name).trim(), el = p.elev === undefined ? l.elev : Math.round(+p.elev); if (!nm || !Number.isFinite(el) || this.levels.some((x) => x.id !== id && (x.name === nm || Math.abs(x.elev - el) < 1))) return false; l.name = nm; l.elev = el; { const sc = l.scope ? this.scope(l.scope) : null; if (sc) sc.z0 = el - 600; } this.levels.sort((a, b) => a.elev - b.elev); return applyExtra(l, p, ['comments', 'story']); }
    levelUsed(id) { return this.walls.filter((w) => w.base === id || w.top === id).length + this.floors.filter((f) => f.base === id).length + this.columns.filter((c) => c.base === id || c.top === id).length; }
    /* Level: Type Properties dùng chung (Revit Edit Type), đầu ký hiệu hai phía, phạm vi 2D theo view, Elbow theo view */
    setLevelType(p) { const t = this.lvType, ok = { sym: ['circle', 'none'], pat: ['dashdot', 'solid', 'dash'] }; if (p.sym !== undefined) { if (!ok.sym.includes(p.sym)) return false; t.sym = p.sym; } if (p.pat !== undefined) { if (!ok.pat.includes(p.pat)) return false; t.pat = p.pat; } if (p.lw !== undefined) { const v = Math.round(+p.lw); if (!(v >= 1 && v <= 16)) return false; t.lw = v; } if (p.ts !== undefined) { const v = +p.ts; if (!(v >= 1 && v <= 10)) return false; t.ts = v; } if (p.col !== undefined) { if (p.col !== '' && !/^#[0-9a-f]{6}$/i.test(p.col)) return false; t.col = p.col; } if (p.showElev !== undefined) t.showElev = !!p.showElev; if (p.showName !== undefined) t.showName = !!p.showName; return true; }
    setLevelExt3(id, ax, isMin, u) { const l = this.levels.find((x) => x.id === id); if (!l || !Number.isFinite(u)) return false; const r = this.levelRect(id).slice(); r[ax + (isMin ? 0 : 2)] = Math.round(u); if (r[2] - r[0] < 100 || r[3] - r[1] < 100) return false; l.e3 = r; return true; }
    maximizeLevelExt3(id) { const l = this.levels.find((x) => x.id === id); if (!l) return false; l.e3 = this.levelRectDefault(); return true; }
    resetLevelExt3(id) { const l = this.levels.find((x) => x.id === id); if (!l) return false; delete l.e3; return true; }
    setLevelLock(id, on) { const l = this.levels.find((x) => x.id === id); if (!l) return false; if (on) delete l.lkOff; else l.lkOff = true; return true; }
    /* Propagate Extents: chép phạm vi 2D của các Level từ view này sang các view song song */
    propagateLevelExt(ids, from, to) { const par = (a, b) => (a === 'front' || a === 'back') === (b === 'front' || b === 'back'); let n = 0; for (const id of ids) { const l = this.levels.find((x) => x.id === id); if (!l) continue; const e = l.e2 && l.e2[from], eb = l.elb && l.elb[from]; for (const v of to) { if (v === from || !par(from, v)) continue; if (e) { (l.e2 = l.e2 || {})[v] = e.slice(); n++; } else if (l.e2 && l.e2[v]) { delete l.e2[v]; n++; } if (eb) { (l.elb = l.elb || {})[v] = JSON.parse(JSON.stringify(eb)); n++; } else if (l.elb && l.elb[v]) { delete l.elb[v]; n++; } } } return n; }
    setLevelHead(id, side, on) { const l = this.levels.find((x) => x.id === id); if (!l || (side !== 'l' && side !== 'r')) return false; l['h' + side] = !!on; return true; }
    levelHead(l, side) { return side === 'r' ? l.hr !== false : l.hl === true; }
    levelExt2(l, view) { return (l.e2 && l.e2[view]) || null; }
    setLevelExt2(id, view, a, b) { const l = this.levels.find((x) => x.id === id); if (!l) return false; if (a === null) { if (l.e2) { delete l.e2[view]; if (!Object.keys(l.e2).length) delete l.e2; } return true; } if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b - a) < 100) return false; (l.e2 = l.e2 || {})[view] = [Math.min(a, b), Math.max(a, b)]; return true; }
    setLevelElbow(id, view, side, off) { const l = this.levels.find((x) => x.id === id); if (!l || (side !== 'l' && side !== 'r')) return false; if (!off) { if (l.elb && l.elb[view]) { delete l.elb[view][side]; if (!Object.keys(l.elb[view]).length) delete l.elb[view]; if (!Object.keys(l.elb).length) delete l.elb; } return true; } if (!Number.isFinite(off[0]) || !Number.isFinite(off[1])) return false; ((l.elb = l.elb || {})[view] = l.elb[view] || {})[side] = [Math.round(off[0]), Math.round(off[1])]; return true; }
    removeLevel(id) { if (this.levels.length <= 1 || this.levelUsed(id) || !this.levels.some((l) => l.id === id)) return false; this.levels = this.levels.filter((l) => l.id !== id); delete this.viewRanges[id]; delete this.viewProps['plan' + id]; return true; }
    renameLevel(id, name) { name = String(name || '').trim(); if (!name || this.levels.some((l) => l.id !== id && l.name === name)) return false; this.level(id).name = name; return true; }
    setViewRange(lvId, vr) { if (this.vrError(lvId, vr)) return false; this.viewRanges[lvId] = JSON.parse(JSON.stringify(vr)); return true; }
    /* tường w trong mặt bằng mức lvId: 'cut' (bị mặt cắt cắt qua - nét đậm), 'proj' (thấy trong phạm vi chính), 'beyond' (thấy trong độ sâu nhìn), hoặc null (không hiện) */
    planClass(w, lvId, z) { return this.classZ(this.wallZ(w), lvId, z); }
    classZ(t, lvId, z) {
      z = z || this.vrZ(lvId); if (t.z1 <= z.depth + 0.01 || t.z0 >= z.top - 0.01) return null;
      if (t.z0 <= z.cut + 0.01 && t.z1 > z.cut + 0.01) return 'cut'; if (t.z1 > z.bot + 0.01) return 'proj'; return 'beyond';
    }
    /* đầu tường (a|b) có nối với tường khác không: dùng để bỏ nét chắn ở chỗ hai tường nối nhau trong bản vẽ 2D */
    /* tường duy nhất gặp w ở đầu end (null nếu không có hoặc có nhiều hơn một) */
    cornerOther(w, end) { const P = w[end], os = []; for (const o of this.walls) { if (o === w) continue; if (same(o.a, P)) os.push({ o, end: 'a' }); else if (same(o.b, P)) os.push({ o, end: 'b' }); } return os.length === 1 ? os[0] : null; }
    /* kiểu nối góc kiểu Revit: mitre | butt (w dừng ở mặt tường kia) | thru (w chạy xuyên, tường kia dừng ở mặt w) | square | none (không nối) */
    setWallJoin(id, end, type) {
      const w = this.wall(id); if (!w || (end !== 'a' && end !== 'b') || !['mitre', 'butt', 'thru', 'square', 'none'].includes(type)) return false;
      const k = end === 'a' ? 'jA' : 'jB', c = this.cornerOther(w, end), pair = { mitre: 'mitre', butt: 'thru', thru: 'butt', square: 'square', none: 'none' };
      const put = (x, e, t) => { const kk = e === 'a' ? 'jA' : 'jB'; if (t === 'mitre') delete x[kk]; else x[kk] = t; };
      put(w, end, type); if (c) put(c.o, c.end, pair[type]); return true;
    }
    wallJoinType(id, end) { const w = this.wall(id); return (w && w[end === 'a' ? 'jA' : 'jB']) || 'mitre'; }
    isJoined(w, end) { return !!this._join(w, end); }
    /* ---- kích thước (annotate): tham chiếu là cạnh tường (0 mặt trái, 1 đầu b, 2 mặt phải, 3 đầu a) hoặc lưới trục; số đo tự cập nhật khi tường dời ---- */
    /* dim đi theo vật thể: chụp vị trí các tham chiếu trước khi dời, sau khi dời nếu MỌI tham chiếu cùng tịnh tiến một vectơ thì đường dim (d.p) dời theo */
    /* ---- căn thẳng hàng đường dim: các dim song song có đường dim cùng một vị trí (ứng viên snap + khóa) ---- */
    dimLine(d) { if (!d || !d.p || d.kind === 'angular' || d.kind === 'radial' || d.kind === 'diameter') return null; const g = this.dimGeom(d); if (!g || !g.u) return null; const ns = g.pts.map((q) => q.q[0] * g.n[0] + q.q[1] * g.n[1]); return { u: g.u, n: g.n, c: d.p[0] * g.u[0] + d.p[1] * g.u[1], lo: Math.min(...ns), hi: Math.max(...ns) }; }
    dimAlignCand(d, tol, only) {
      const L = this.dimLine(d); if (!L) return null; let best = null;
      for (const o of this.dims || []) { if (o === d || o.id === d.id || (only && o.id !== only)) continue; const M = this.dimLine(o); if (!M || Math.abs(M.u[0] * L.u[0] + M.u[1] * L.u[1]) < 0.9995) continue; const co = o.p[0] * L.u[0] + o.p[1] * L.u[1], diff = co - L.c; if (Math.abs(diff) > tol) continue; if (!best || Math.abs(diff) < Math.abs(best.diff)) best = { o, diff, u: L.u, n: L.n, lo: Math.min(L.lo, M.lo * (M.n[0] * L.n[0] + M.n[1] * L.n[1] >= 0 ? 1 : -1), M.hi * (M.n[0] * L.n[0] + M.n[1] * L.n[1] >= 0 ? 1 : -1)), hi: Math.max(L.hi, M.lo * (M.n[0] * L.n[0] + M.n[1] * L.n[1] >= 0 ? 1 : -1), M.hi * (M.n[0] * L.n[0] + M.n[1] * L.n[1] >= 0 ? 1 : -1)), c: co }; }
      return best;
    }
    /* khóa căn hàng: d.aln = id dim mà d phải luôn cùng vị trí đường dim */
    dimAlignLock(id, otherId, on) { const d = this.dim(id), o = this.dim(otherId); if (!d || !o) return false; if (on) { const a = this.dimLine(d), b = this.dimLine(o); if (!a || !b || Math.abs(a.u[0] * b.u[0] + a.u[1] * b.u[1]) < 0.9995) return false; d.aln = otherId; this.enforceDimAlign(); } else { if (d.aln === otherId) delete d.aln; if (o.aln === id) delete o.aln; } return true; }
    dimAlignLinked(id) { const seen = new Set([id]), q = [id]; while (q.length) { const x = q.pop(); for (const d of this.dims || []) { if (seen.has(d.id)) continue; const dd = this.dim(x); if (d.aln === x || (dd && dd.aln === d.id)) { seen.add(d.id); q.push(d.id); } } } return [...seen]; }
    /* đưa các dim cùng nhóm khóa về đúng vị trí đường dim của dim `srcId` (hoặc của dim gốc d.aln) */
    syncDimAlign(srcId) { const src = this.dim(srcId), L = src && this.dimLine(src); if (!L) return 0; let n = 0; for (const id of this.dimAlignLinked(srcId)) { if (id === srcId) continue; const x = this.dim(id), M = x && this.dimLine(x); if (!M) continue; const diff = L.c - (x.p[0] * L.u[0] + x.p[1] * L.u[1]); if (Math.abs(diff) > 0.05) { x.p = [x.p[0] + L.u[0] * diff, x.p[1] + L.u[1] * diff]; n++; } } return n; }
    enforceDimAlign() { let n = 0; for (let pass = 0; pass < 3; pass++) { let any = false; for (const d of this.dims || []) { if (!d.aln) continue; const o = this.dim(d.aln); if (!o) { delete d.aln; continue; } const L = this.dimLine(d), M = this.dimLine(o); if (!L || !M) continue; const diff = o.p[0] * L.u[0] + o.p[1] * L.u[1] - L.c; if (Math.abs(diff) > 0.05) { d.p = [d.p[0] + L.u[0] * diff, d.p[1] + L.u[1] * diff]; any = true; n++; } } if (!any) break; } return n; }
    dimSigs() { const m = new Map(); for (const d of this.dims || []) { if (!d.refs) continue; const ls = d.refs.map((r) => this.refLine(r)); if (ls.every(Boolean)) m.set(d.id, { ls, p: d.p ? d.p.slice() : null }); } return m; }
    followDims(sigs) {
      let n = 0; if (!sigs) return 0;
      for (const d of this.dims || []) { const sg = sigs.get(d.id); if (!sg || !d.p || !sg.p) continue; d.p = sg.p.slice(); let v = null, ok = true, any = false;
        d.refs.forEach((r, i) => { if (!ok || r.t === 'pt') return; const q = this.refLine(r), o = sg.ls[i]; if (!q) { ok = false; return; } const va = [q.a[0] - o.a[0], q.a[1] - o.a[1]], vb = [q.b[0] - o.b[0], q.b[1] - o.b[1]]; if (Math.hypot(va[0] - vb[0], va[1] - vb[1]) > 0.5) { ok = false; return; } if (v && Math.hypot(va[0] - v[0], va[1] - v[1]) > 0.5) { ok = false; return; } v = va; any = true; });
        if (!ok || !any) { const G = this.dimGeom(d), U = G && G.u; if (U) { let vn = null, bad = false; d.refs.forEach((r, i) => { if (bad || r.t === 'pt') return; const q = this.refLine(r), o = sg.ls[i]; if (!q || !o) { bad = true; return; } const dx = o.b[0] - o.a[0], dy = o.b[1] - o.a[1], L = Math.hypot(dx, dy); if (L < 1 || Math.abs((dx * U[0] + dy * U[1]) / L) < 0.99) return; const e0 = Math.abs((o.a[0] - sg.p[0]) * U[0] + (o.a[1] - sg.p[1]) * U[1]), e1 = Math.abs((o.b[0] - sg.p[0]) * U[0] + (o.b[1] - sg.p[1]) * U[1]), k = e0 <= e1 ? 'a' : 'b', t = (q[k][0] - o[k][0]) * U[0] + (q[k][1] - o[k][1]) * U[1]; if (Math.abs(t) < 0.01) return; if (vn === null) vn = t; else if (Math.abs(vn - t) > 0.5) bad = true; }); if (!bad && vn !== null && Math.abs(vn) > 0.01) { d.p = [sg.p[0] + U[0] * vn, sg.p[1] + U[1] * vn]; for (const r of d.refs) if (r.t === 'pt') r.p = [r.p[0] + U[0] * vn, r.p[1] + U[1] * vn]; n++; } } continue; }
        if (!v || Math.hypot(v[0], v[1]) < 0.01) continue; d.p = [sg.p[0] + v[0], sg.p[1] + v[1]]; for (const r of d.refs) if (r.t === 'pt') r.p = [r.p[0] + v[0], r.p[1] + v[1]]; n++; }
      return n;
    }
    refLine(r) {
      if (!r) return null;
      if (r.t === 'g') { const g = this.grid(r.id); return g ? { a: g.a, b: g.b } : null; }
      if (r.t === 'pt') return r.p && r.p.length === 2 ? { a: r.p.slice(), b: r.p.slice() } : null; /* điểm cố định (góc tường lúc tạo dim) */
      if (r.t === 'o') { /* cửa: đường vuông góc tường tại tim (0) / mép đầu (1) / mép cuối (2) ô cửa */
        const o = this.openings.find((x) => x.id === r.id), ow = o && this.wall(o.wall); if (!ow) return null; const L = this.length(ow) || 1, u = [(ow.b[0] - ow.a[0]) / L, (ow.b[1] - ow.a[1]) / L], n = [-u[1], u[0]], h = this.group(ow.grp).thickMm / 2, t = o.t + (r.e === 1 ? -o.w / 2 : r.e === 2 ? o.w / 2 : 0), c = [ow.a[0] + u[0] * t, ow.a[1] + u[1] * t];
        return { a: [c[0] - n[0] * h, c[1] - n[1] * h], b: [c[0] + n[0] * h, c[1] + n[1] * h] };
      }
      const w = this.wall(r.id); if (!w) return null; const P = this.wallPolygon(w);
      if (r.e === 4) return { a: w.a, b: w.b }; /* đường tim tường */
      if (r.e >= 10) { /* ranh giới giữa các lớp cấu tạo: sau lớp thứ e-10 */
        const g = this.group(w.grp), L = this.layersOf(g), T = g.thickMm; let acc = 0; for (let i = 0; i <= r.e - 10 && i < L.length; i++) acc += L[i].thick; const f = acc / T; if (!(f > 0 && f < 1)) return null;
        const lp = (a, b) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; return { a: lp(P[0], P[3]), b: lp(P[1], P[2]) };
      }
      return { a: P[r.e], b: P[(r.e + 1) % 4] };
    }
    addDim(o) {
      if (!o || !o.refs || !o.refs.length || !o.p || (o.refs.length < 2 && o.kind !== 'radial' && o.kind !== 'diameter')) return null; const kind = ['aligned', 'linear', 'angular', 'radial', 'diameter'].includes(o.kind) ? o.kind : 'aligned'; if (kind === 'angular' && o.refs.length !== 2) return null; if ((kind === 'radial' || kind === 'diameter') && o.refs.length !== 1) return null;
      const d = { id: ++this.dimSeq, kind, refs: o.refs.map((r) => Object.assign({}, r)), p: o.p.slice() }; if (o.n && o.n.length === 2) d.n = o.n.slice(); for (const k of ['tk', 'pre', 'suf', 'txt', 'eq', 'ax']) if (o[k] !== undefined && o[k] !== '') d[k] = o[k]; if (o.vw) d.vw = o.vw; /* dim thuộc view nào ('<level>p' = Floor Plan, '<level>c' = Ceiling Plan) chỉ hiện ở view đó */
      
      if (!this.dimGeom(d)) { this.dimSeq--; return null; } this.dims.push(d); return d;
    }
    brokenDims() { return (this.dims || []).filter((d) => !this.dimGeom(d)); }
    dim(id) { return this.dims.find((d) => d.id === id) || null; }
    removeDim(id) { const n = this.dims.length; this.dims = this.dims.filter((d) => d.id !== id); return n - this.dims.length; }
    /* chuỗi tham chiếu khi chọn "Entire Walls": 2 đầu tường + cửa (tim hoặc 2 mép) + các tường giao vào giữa tường (2 mặt) */
    wallDimRefs(wallId, o) {
      const w = this.wall(wallId); if (!w) return []; o = o || {}; const L = this.length(w), refs = [{ t: 'w', id: w.id, e: 3 }, { t: 'w', id: w.id, e: 1 }], tw = this.group(w.grp).thickMm;
      if (o.openings !== 'none') for (const x of this.openings) if (x.wall === w.id) { if (o.openings === 'widths') refs.push({ t: 'o', id: x.id, e: 1 }, { t: 'o', id: x.id, e: 2 }); else refs.push({ t: 'o', id: x.id, e: 0 }); }
      if (o.walls !== false) for (const x of this.walls) {
        if (x.id === w.id) continue; for (const end of ['a', 'b']) {
          const P = x[end], dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], t = ((P[0] - w.a[0]) * dx + (P[1] - w.a[1]) * dy) / (L * L), q = [w.a[0] + dx * t, w.a[1] + dy * t], off = Math.hypot(P[0] - q[0], P[1] - q[1]);
          if (t > 0.002 && t < 0.998 && off <= tw / 2 + 2) { const xd = [x.b[0] - x.a[0], x.b[1] - x.a[1]], Lx = Math.hypot(xd[0], xd[1]) || 1; if (Math.abs(xd[0] * dy - xd[1] * dx) / (Lx * L) > 0.5) refs.push({ t: 'w', id: x.id, e: 0 }, { t: 'w', id: x.id, e: 2 }); }
        }
      }
      return refs;
    }
    dimLabel(d, v, n) { if (d.txt && n <= 1) return d.txt; const b = d.kind === 'angular' ? v.toFixed(1) + '°' : d.kind === 'radial' ? 'R' + Math.round(v) : d.kind === 'diameter' ? 'Ø' + Math.round(v) : this.fmtLen(v); return (d.pre || '') + (d.eq && n >= 2 ? 'EQ' : b) + (d.suf || ''); }
    _angGeom(d) {
      const L1 = this.refLine(d.refs[0]), L2 = this.refLine(d.refs[1]); if (!L1 || !L2) return null; const d1 = [L1.b[0] - L1.a[0], L1.b[1] - L1.a[1]], d2 = [L2.b[0] - L2.a[0], L2.b[1] - L2.a[1]], den = d1[0] * d2[1] - d1[1] * d2[0], l1 = Math.hypot(d1[0], d1[1]), l2 = Math.hypot(d2[0], d2[1]);
      if (l1 < 1 || l2 < 1 || Math.abs(den) / (l1 * l2) < 0.01) return null;
      const qx = L2.a[0] - L1.a[0], qy = L2.a[1] - L1.a[1], tt = (qx * d2[1] - qy * d2[0]) / den, O = [L1.a[0] + d1[0] * tt, L1.a[1] + d1[1] * tt], u1 = [d1[0] / l1, d1[1] / l1], u2 = [d2[0] / l2, d2[1] / l2], v = [d.p[0] - O[0], d.p[1] - O[1]], r = Math.hypot(v[0], v[1]); if (r < 1) return null;
      const s1 = Math.sign(v[0] * -u2[1] + v[1] * u2[0]) * Math.sign(u1[0] * -u2[1] + u1[1] * u2[0]) || 1, s2 = Math.sign(v[0] * -u1[1] + v[1] * u1[0]) * Math.sign(u2[0] * -u1[1] + u2[1] * u1[0]) || 1;
      const r1 = [u1[0] * s1, u1[1] * s1], r2 = [u2[0] * s2, u2[1] * s2], ang = Math.acos(Math.max(-1, Math.min(1, r1[0] * r2[0] + r1[1] * r2[1]))), cr = r1[0] * r2[1] - r1[1] * r2[0], a0 = Math.atan2(r1[1], r1[0]), sw = cr >= 0 ? ang : -ang;
      return { angular: true, O, r, a0, sw, value: ang * 180 / Math.PI, q1: [O[0] + r1[0] * r, O[1] + r1[1] * r], q2: [O[0] + r2[0] * r, O[1] + r2[1] * r], e1: nearestOnSeg([O[0] + r1[0] * r, O[1] + r1[1] * r], L1.a, L1.b), e2: nearestOnSeg([O[0] + r2[0] * r, O[1] + r2[1] * r], L2.a, L2.b), pts: [], segs: [] };
    }
    /* hình học kích thước: pts = các điểm trên đường kích thước (q) và chân đường gióng (e); segs = từng đoạn giữa 2 điểm liên tiếp; q1/q2/e1/e2/value = toàn chuỗi (tương thích cũ); null nếu tham chiếu mất hoặc chỉ còn 1 vị trí */
    /* bán kính của mặt tường cong mà tham chiếu r nhắm tới (e 20 mặt trái, 21 tim, 22 mặt phải) */
    arcRefR(r) { const w = r && r.t === 'w' ? this.wall(r.id) : null, F = w && this.arcFaces(w); if (!F) return null; return { F, r: r.e === 20 ? F.rl : r.e === 22 ? F.rr : F.rc }; }
    _radGeom(d) {
      const q = this.arcRefR(d.refs[0]); if (!q) return null; const O = q.F.c, v = [d.p[0] - O[0], d.p[1] - O[1]], l = Math.hypot(v[0], v[1]) || 1, u = [v[0] / l, v[1] / l], R = q.r; if (!(R > 1)) return null;
      const Q = [O[0] + u[0] * R, O[1] + u[1] * R], Q2 = [O[0] - u[0] * R, O[1] - u[1] * R];
      return { radial: true, diameter: d.kind === 'diameter', O, u, r: R, q1: d.kind === 'diameter' ? Q2 : O, q2: Q, e1: O, e2: Q, value: d.kind === 'diameter' ? 2 * R : R, pts: [], segs: [] };
    }
    dimGeom(d) {
      if (d.kind === 'radial' || d.kind === 'diameter') return this._radGeom(d);
      if (d.kind === 'angular') return this._angGeom(d);
      const Ls = d.refs.map((r) => this.refLine(r)); if (Ls.length < 2 || Ls.some((l) => !l)) return null; const mid = (L) => [(L.a[0] + L.b[0]) / 2, (L.a[1] + L.b[1]) / 2], M = Ls.map(mid); let items = [], u, n;
      if (d.kind === 'linear') {
        const m1 = M[0], m2 = M[M.length - 1], ax = d.ax === 0 || d.ax === 1 ? d.ax : (Math.abs(m2[0] - m1[0]) >= Math.abs(m2[1] - m1[1]) ? 0 : 1), ot = 1 - ax, PR = d.refs.findIndex((r) => r.t === 'pt'), PP = PR >= 0 ? Ls[PR].a : null;
        u = ax === 0 ? [0, 1] : [1, 0]; n = ax === 0 ? [1, 0] : [0, 1];
        items = Ls.map((L, i) => { let c = Math.abs(L.b[ax] - L.a[ax]) < Math.abs(L.b[ot] - L.a[ot]) * 0.02 ? L.a[ax] : M[i][ax]; if (PP && i !== PR && Math.abs(L.b[ot] - L.a[ot]) > 1e-6 && Math.abs(L.b[ax] - L.a[ax]) > 1e-6) { const tt = (PP[ot] - L.a[ot]) / (L.b[ot] - L.a[ot]); c = L.a[ax] + tt * (L.b[ax] - L.a[ax]); } /* mặt tường chéo: lấy tại cao độ của điểm góc */ return { s: c, q: ax === 0 ? [c, d.p[1]] : [d.p[0], c], L }; });
      } else {
        let dx = Ls[0].b[0] - Ls[0].a[0], dy = Ls[0].b[1] - Ls[0].a[1]; if (d.n) { dx = d.n[1]; dy = -d.n[0]; } const Ln = Math.hypot(dx, dy) || 1; u = [dx / Ln, dy / Ln]; n = [-u[1], u[0]]; /* d.n: hướng đo cố định (dim cả bức tường) */ const P1 = M[0], t = (d.p[0] - P1[0]) * u[0] + (d.p[1] - P1[1]) * u[1];
        items = Ls.map((L, i) => { const v = (M[i][0] - P1[0]) * n[0] + (M[i][1] - P1[1]) * n[1]; return { s: v, q: [P1[0] + u[0] * t + n[0] * v, P1[1] + u[1] * t + n[1] * v], L }; });
      }
      items.forEach((it, i) => { it.ri = i; }); items.sort((x, y) => x.s - y.s); const keep = []; for (const it of items) { const last = keep[keep.length - 1]; if (!last || it.s - last.s >= 1) keep.push(it); }
      if (keep.length < 2) return null; const pts = keep.map((it) => ({ q: it.q, e: nearestOnSeg(it.q, it.L.a, it.L.b), s: it.s, ri: it.ri })), segs = []; for (let i = 0; i + 1 < pts.length; i++) segs.push({ a: pts[i].q, b: pts[i + 1].q, value: pts[i + 1].s - pts[i].s });
      const f = pts[0], l = pts[pts.length - 1]; return { pts, segs, u, n, q1: f.q, q2: l.q, e1: f.e, e2: l.e, value: l.s - f.s };
    }
    /* dời đầu mút 'a'|'b' của tường tới p; các tường khác đang nối ở đúng điểm đó dời theo. Trả về false nếu tường sẽ co lại dưới 1 mm */
    endpointGroup(id, end) { const w = this.wall(id); if (!w) return []; const P = w[end], out = [[w, end]]; for (const o of this.walls) { if (o === w) continue; if (same(o.a, P)) out.push([o, 'a']); else if (same(o.b, P)) out.push([o, 'b']); } return out; }
    moveEndpoint(id, end, p) {
      const list = this.endpointGroup(id, end); for (const [o, e] of list) if (dist(o[e === 'a' ? 'b' : 'a'], p) < 1) return false;
      const arcs = list.filter(([o]) => o.bulge); if (arcs.length) { /* điểm nối có tường cong: mọi đầu mút trượt trên đường tròn của tường cong đó */
        const ref = arcs[0][0], res = new Map(); for (const [o, e] of list) { const sn = o.bulge ? { a: o.a, b: o.b, bulge: o.bulge } : { a: ref.a, b: ref.b, bulge: ref.bulge }; const r = o.bulge ? this.arcRetarget(sn, e, p) : (() => { const q = this.arcRetarget(sn, 'a', p); return q ? { pt: q.pt } : null; })(); if (!r) return false; res.set(o, r); }
        for (const [o, e] of list) { const r = res.get(o); o[e] = r.pt; if (o.bulge) o.bulge = r.bulge; } return true; }
      for (const [o, e] of list) { if (e === 'a' && !o.bulge && !o.sme) { const L0 = dist(o.a, o.b) || 1, ux = (o.b[0] - o.a[0]) / L0, uy = (o.b[1] - o.a[1]) / L0, dd = (p[0] - o.a[0]) * ux + (p[1] - o.a[1]) * uy; for (const q of this.openingsOf(o.id)) q.t -= dd; for (const c of this.wcuts || []) if (c.wall === o.id) for (const pt of c.pts) pt[0] -= dd; } o[e] = [p[0], p[1]]; } return true; /* đầu a dời thì cửa giữ nguyên vị trí thật */
    }
    setWallsGroup(ids, grp) { if (!this.group(grp)) return; for (const w of this.walls) if (ids.includes(w.id)) w.grp = grp; }
    /* ---- tường cong: lưu a, b và bulge = tan(góc quét / 4) (dấu + : ngược chiều kim đồng hồ). Tâm / bán kính / góc quét suy ra từ đó nên dời, xoay, copy tường vẫn đúng cung ---- */
    /* ---- ellipse (tường elip = nửa elip liên tục, tham số hóa): bảng chiều dài cung theo tham số, rồi mọi thứ (cửa, lỗ mở, kích thước) dùng chiều dài cung như tường cong ---- */
    ellPt(E, t, d) { /* điểm trên đường lệch d (về bên trái hướng đi) tại tham số t, kèm tiếp tuyến đơn vị theo hướng đi */
      const c = Math.cos(t), s = Math.sin(t), sd = E.dt >= 0 ? 1 : -1, tx = (-E.ra * s * E.u[0] + E.sg * E.rb * c * E.v[0]) * sd, ty = (-E.ra * s * E.u[1] + E.sg * E.rb * c * E.v[1]) * sd, l = Math.hypot(tx, ty) || 1, T = [tx / l, ty / l];
      const p = [E.c[0] + E.u[0] * E.ra * c + E.v[0] * E.sg * E.rb * s, E.c[1] + E.u[1] * E.ra * c + E.v[1] * E.sg * E.rb * s]; return { p: d ? [p[0] - T[1] * d, p[1] + T[0] * d] : p, T };
    }
    ellInfo(w) {
      const E = w.sme, key = [E.c[0], E.c[1], E.u[0], E.u[1], E.ra, E.rb, E.sg, E.t0, E.dt].join(','); this._ec = this._ec || new Map(); let A = this._ec.get(key);
      if (!A) { const N = 720, tab = new Float64Array(N + 1); let prev = this.ellPt(E, E.t0, 0).p; for (let i = 1; i <= N; i++) { const q = this.ellPt(E, E.t0 + E.dt * i / N, 0).p; tab[i] = tab[i - 1] + Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; }
        A = { ell: E, c: E.c, r: 0, a0: 0, sw: E.dt, L: tab[N], tab, N }; this._ec.set(key, A); if (this._ec.size > 64) this._ec.delete(this._ec.keys().next().value); }
      return A;
    }
    ellParam(A, f) { /* phân số chiều dài cung f → tham số t */
      const s = Math.max(0, Math.min(1, f)) * A.L, tab = A.tab; let lo = 0, hi = A.N; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (tab[mid] <= s) lo = mid; else hi = mid; }
      const seg = tab[hi] - tab[lo] || 1, k = (s - tab[lo]) / seg; return A.ell.t0 + A.ell.dt * (lo + k) / A.N;
    }
    ellNearest(A, p) { /* chiều dài cung (mm) của điểm gần p nhất trên đường elip */
      let best = 0, bd = Infinity; const N = A.N, step = 6; for (let i = 0; i <= N; i += step) { const q = this.ellPt(A.ell, A.ell.t0 + A.ell.dt * i / N, 0).p, d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < bd) { bd = d; best = i; } }
      let lo = Math.max(0, best - step), hi = Math.min(N, best + step); for (let i = lo; i <= hi; i++) { const q = this.ellPt(A.ell, A.ell.t0 + A.ell.dt * i / N, 0).p, d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < bd) { bd = d; best = i; } } return A.tab[best];
    }
    /* vị trí, tiếp tuyến theo hướng đi và pháp tuyến hướng RA NGOÀI tại phân số cung f — dùng chung cho tường tròn và elip */
    arcAt(A, f) {
      if (A.ell) { const t = this.ellParam(A, f), q = this.ellPt(A.ell, t, 0); let n = [-q.T[1], q.T[0]]; if (n[0] * (q.p[0] - A.c[0]) + n[1] * (q.p[1] - A.c[1]) < 0) n = [-n[0], -n[1]]; return { p: q.p, u: q.T, n }; }
      const th = A.a0 + A.sw * f, sg = A.sw >= 0 ? 1 : -1; return { p: [A.c[0] + A.r * Math.cos(th), A.c[1] + A.r * Math.sin(th)], u: [-Math.sin(th) * sg, Math.cos(th) * sg], n: [Math.cos(th), Math.sin(th)] };
    }
    /* tường elip: 2 nửa elip liên tục (như Revit), tham số: tâm, hai bán trục, góc xoay trục 1, góc đầu/cuối; mỗi nửa là MỘT thực thể có chiều dài cung chính xác */
    addEllipseWalls(c, ra, rb, rot, grp, startAngle, endAngle) {
      if (!(ra > 0) || !(rb > 0) || !isFinite(ra + rb + rot)) return [];
      const u = [Math.cos(rot), Math.sin(rot)], v = [-u[1], u[0]], TP = 2 * Math.PI, s0 = startAngle === undefined ? 0 : startAngle, sw = endAngle === undefined ? TP : endAngle - s0; if (!(Math.abs(sw) > 1e-6)) return [];
      const full = Math.abs(Math.abs(sw) - TP) < 1e-9, nPart = full ? 2 : Math.max(1, Math.ceil(Math.abs(sw) / Math.PI - 1e-9)), dt = sw / nPart, out = [], sm = (this.eseq = this.eseq || {}, this.eseq.sm = (this.eseq.sm || 0) + 1);
      for (let i = 0; i < nPart; i++) { const t0 = s0 + dt * i, E = { c: c.slice(), u, v, ra, rb, sg: 1, t0, dt }, a = this.ellPt(E, t0, 0).p, b = this.ellPt(E, t0 + dt, 0).p, w = this.addWall(a, b, grp); if (w) { w.bulge = 1; w.sme = E; w.sm = 700000 + sm; out.push(w); } }
      return out;
    }
    arcInfo(w) {
      if (w.sme && w.bulge) return this.ellInfo(w);
      const bu = w.bulge; if (!bu || !isFinite(bu)) return null; const c = dist(w.a, w.b); if (c < 1) return null;
      const th = 4 * Math.atan(bu), r = c / (2 * Math.sin(Math.abs(th) / 2)), u = [(w.b[0] - w.a[0]) / c, (w.b[1] - w.a[1]) / c], h = (c / 2) / Math.tan(th / 2), C = [(w.a[0] + w.b[0]) / 2 - u[1] * h, (w.a[1] + w.b[1]) / 2 + u[0] * h];
      return { c: C, r, a0: Math.atan2(w.a[1] - C[1], w.a[0] - C[0]), sw: th };
    }
    /* bán kính hai mặt (rl: mặt trái theo chiều a→b, rr: mặt phải) và tim của tường cong */
    arcFaces(w) { const A = this.arcInfo(w); if (!A) return null; const { eL, eR } = this.edges(w), T = this.group(w.grp).thickMm, pL = A.sw > 0 ? A.r - eL : A.r + eL, pR = A.sw > 0 ? A.r - eR : A.r + eR; return Object.assign({ rl: pL, rr: pR, rc: (pL + pR) / 2, T }, A); }
    /* sửa một đầu mút của tường cong: GIỮ NGUYÊN tâm và bán kính, đầu mút trượt trên đường tròn tới hướng của p, chiều cung giữ nguyên; trả {pt, bulge} hoặc null nếu cung quá ngắn / vòng kín */
    arcRetarget(snap, end, p) {
      const A = this.arcInfo(snap); if (!A) return null; const TP = 2 * Math.PI, sg = A.sw > 0 ? 1 : -1, t = Math.atan2(p[1] - A.c[1], p[0] - A.c[0]), a1 = A.a0 + A.sw;
      const s0 = end === 'a' ? t : A.a0, s1 = end === 'a' ? a1 : t, sw = sg * ((((s1 - s0) * sg) % TP + TP) % TP); if (Math.abs(sw) < 0.01 || Math.abs(sw) > TP - 0.01) return null;
      return { pt: [A.c[0] + A.r * Math.cos(t), A.c[1] + A.r * Math.sin(t)], bulge: Math.tan(sw / 4) };
    }
    /* đổi bán kính tường cong: giữ tâm, giữ góc quét; mọi cung cùng tâm + cùng bán kính (ví dụ nửa kia của hình tròn) đổi theo để hình tròn vẫn kín */
    setArcRadius(id, R) {
      const w = this.wall(id), A = w && this.arcInfo(w); if (!A || !(R >= 1) || !isFinite(R)) return false; const pts = (o, k) => { const q = o[k]; return Math.atan2(q[1] - A.c[1], q[0] - A.c[0]); };
      const grp = this.walls.filter((o) => { const B = o.bulge ? this.arcInfo(o) : null; return B && dist(B.c, A.c) < 1 && Math.abs(B.r - A.r) < 1; });
      const upd = grp.map((o) => { const a0 = pts(o, 'a'), a1 = pts(o, 'b'); return [o, [A.c[0] + R * Math.cos(a0), A.c[1] + R * Math.sin(a0)], [A.c[0] + R * Math.cos(a1), A.c[1] + R * Math.sin(a1)]]; });
      for (const [o, a, b] of upd) { o.a = a; o.b = b; } return true;
    }
    /* tiếp tuyến đơn vị của tường tại đầu end, hướng VÀO trong tường (đi ra khỏi điểm nối); tường thẳng → null */
    _tanOut(w, end) { if (!w.bulge) return null; const A = this.arcInfo(w); if (!A) return null; const sg = A.sw > 0 ? 1 : -1, th = A.a0 + (end === 'a' ? 0 : A.sw), t = [-Math.sin(th) * sg, Math.cos(th) * sg]; return end === 'a' ? t : [-t[0], -t[1]]; }
    /* phân số góc (0 = đầu a, 1 = đầu b) của bốn góc tường cong sau khi vát nối: {l0,l1,r0,r1}; mặc định 0/1 (cắt hướng tâm) */
    arcEnds(w) {
      const F = this.arcFaces(w), E = { l0: 0, l1: 1, r0: 0, r1: 1 }; if (!F) return E; const fr = (q, end) => { const sg = F.sw > 0 ? 1 : -1, ref = end === 'b' ? F.sw : 0; let d = Math.atan2(q[1] - F.c[1], q[0] - F.c[0]) - F.a0 - ref; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return (ref + d) / F.sw; }; /* góc tính quanh chính đầu mút (không bị gập ở ±π khi nửa vòng tròn) */
      const ja = this._join(w, 'a'), jb = this._join(w, 'b'); if (ja) { E.l0 = fr(ja.left, 'a'); E.r0 = fr(ja.right, 'a'); } if (jb) { E.l1 = fr(jb.right, 'b'); E.r1 = fr(jb.left, 'b'); } return E;
    }
    arcPt(A, r, f) { if (A.ell) { const q = this.ellPt(A.ell, this.ellParam(A, f), A.sw >= 0 ? A.r - r : r - A.r); return q.p; } const t = A.a0 + A.sw * f; return [A.c[0] + r * Math.cos(t), A.c[1] + r * Math.sin(t)]; }
    arcSteps(A) { const n = Math.max(2, Math.ceil(Math.abs(A.sw) / (Math.PI / 90))); return Math.round(n * (this.smK || 4) / 4); }
    /* đầu tường cong có chung điểm với tường khác (để khỏi vẽ nét đầu tường, ví dụ chỗ nối hai nửa của hình tròn) */
    capJoined(w, end) { const P = w[end]; return this.walls.some((o) => o !== w && (same(o.a, P) || same(o.b, P))); }
    addArcWall(a, b, via, grp) { const bu = bulgeFrom(a, b, via); if (bu === null) return null; const w = this.addWall(a, b, grp); if (w) w.bulge = bu; return w; }
    /* hình tròn = 2 nửa cung (bulge 1) nối nhau, không có đoạn thẳng nào */
    addCircleWalls(c, r, a0, grp) { return this.addEllipseWalls(c, r, r, a0 || 0, grp); }
    /* ---- SỐ LIỆU NET như Revit: chỗ DUY NHẤT liệt kê mọi thứ khoét tường. Loại lỗ mở mới (cửa đặc biệt, vách kính, lỗ kỹ thuật…) chỉ cần thêm vào wallCuts ---- */
    wallCuts(w) {
      const out = [], zw0 = this.wallZ(w), Lw = this.length(w);
      /* cửa / cửa sổ: chỉ tính phần thật sự nằm trong tường (không vượt đầu tường, đỉnh tường, chân tường) */
      for (const o of this.openingsOf(w.id)) { const t0 = Math.max(0, o.t - o.w / 2), t1 = Math.min(Lw, o.t + o.w / 2), z0 = Math.max(zw0.z0, zw0.z0 + (o.sill || 0)), z1 = Math.min(zw0.z1, zw0.z0 + (o.sill || 0) + o.h); out.push({ kind: o.kind, key: 'o' + o.id, area: Math.max(0, t1 - t0) * Math.max(0, z1 - z0) }); }
      /* lỗ mở tường vẽ bằng đa giác (Wall Opening): diện tích đa giác sau khi cắt theo khung tường */
      for (const c of this.wcuts || []) { if (c.wall !== w.id) continue; let q = this.cutPts(c); const clip = (P, ax, v, keepGE) => { const R = []; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], ia = keepGE ? A[ax] >= v : A[ax] <= v, ib = keepGE ? B[ax] >= v : B[ax] <= v; if (ia) R.push(A); if (ia !== ib) { const f = (v - A[ax]) / (B[ax] - A[ax]); R.push([A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]); } } return R; };
        q = clip(q, 1, zw0.z0, true); if (q.length) q = clip(q, 1, zw0.z1, false); if (q.length) q = clip(q, 0, 0, true); if (q.length) q = clip(q, 0, Lw, false); const ar = q.length >= 3 ? Math.abs(shoelace(q)) : 0; if (ar > 0) out.push({ kind: 'wallcut', key: 'h' + c.id, area: ar }); }
      if (!w.bulge) { /* vách kính nằm trong tường (thẳng hàng, trùng đoạn và cao độ) cũng khoét tường */
        const L = this.length(w), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], tol = Math.max(this.group(w.grp).thickMm / 2, 50) + 1, zw = this.wallZ(w);
        const proj = (q) => [(q[0] - w.a[0]) * u[0] + (q[1] - w.a[1]) * u[1], -(q[0] - w.a[0]) * u[1] + (q[1] - w.a[1]) * u[0]];
        for (const c of this.curtains || []) { const p = proj(c.a), q = proj(c.b); if (Math.abs(p[1]) > tol || Math.abs(q[1]) > tol) continue; const t0 = Math.max(0, Math.min(p[0], q[0])), t1 = Math.min(L, Math.max(p[0], q[0])), cz = this.curtainZ(c), h = Math.min(zw.z1, cz.z1) - Math.max(zw.z0, cz.z0); if (t1 - t0 > 1 && h > 1) out.push({ kind: 'curtain', key: 'v' + c.id, area: (t1 - t0) * h }); }
      }
      return out;
    }
    /* diện tích mặt (mm²) và thể tích (mm³) của tường sau khi trừ lỗ khoét */
    wallNet(w) { const g = this.group(w.grp), gross = this.effProf(w) ? this.profArea(w) : this.length(w) * this.wallH(w); let cut = 0; for (const c of this.wallCuts(w)) cut += c.area; cut = Math.min(cut, gross); const area = gross - cut; return { gross, cut, area, vol: area * g.thickMm }; }
    length(w) { const A = w.bulge ? this.arcInfo(w) : null; return A ? (A.ell ? A.L : A.r * Math.abs(A.sw)) : dist(w.a, w.b); }
    /* thống kê */
    stats(ids) {
      const set = ids ? new Set(ids) : null; let len = 0, area = 0, vol = 0, n = 0;
      /* như Revit: diện tích (một mặt) và thể tích đã TRỪ mọi lỗ khoét (xem wallNet) */
      for (const w of this.walls) { if (set && !set.has(w.id)) continue; const q = this.wallNet(w); len += this.length(w); area += q.area / 1e6; vol += q.vol / 1e9; n++; }
      return { count: n, lengthMm: len, areaM2: area, volM3: vol };
    }
    /* ---- hình bao mặt bằng của tường: 4 góc [aL, bL, bR, aR]; chỗ hai tường gặp nhau ở đầu mút thì cắt vát (mitre) cho kín góc ---- */
    wallPolygon(w, useA, useB) {
      if (w.bulge) { const F = this.arcFaces(w); if (F) { const E = this.arcEnds(w), l0 = useA === false ? 0 : E.l0, r0 = useA === false ? 0 : E.r0, l1 = useB === false ? 1 : E.l1, r1 = useB === false ? 1 : E.r1, n = this.arcSteps(F), P = [], Q = []; for (let i = 0; i <= n; i++) { const k = i / n; P.push(this.arcPt(F, F.rl, l0 + (l1 - l0) * k)); Q.push(this.arcPt(F, F.rr, r0 + (r1 - r0) * k)); } return P.concat(Q.reverse()); } }
      const { eL, eR } = this.edges(w), L = this.length(w), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]];
      const aL = [w.a[0] + n[0] * eL, w.a[1] + n[1] * eL], aR = [w.a[0] + n[0] * eR, w.a[1] + n[1] * eR], bL = [w.b[0] + n[0] * eL, w.b[1] + n[1] * eL], bR = [w.b[0] + n[0] * eR, w.b[1] + n[1] * eR];
      const P = { aL, aR, bL, bR }, ja = useA === false ? null : this._join(w, 'a'), jb = useB === false ? null : this._join(w, 'b');
      if (ja) { P.aL = ja.left; P.aR = ja.right; }
      if (jb) { P.bR = jb.left; P.bL = jb.right; }   // ở đầu b, "trái" theo hướng đi ra khỏi điểm nối chính là cạnh phải của tường
      return [P.aL, P.bL, P.bR, P.aR];
    }
    /* đầu mút end ('a'|'b') của w gặp đúng một tường khác ở đầu mút của nó → hai góc cắt vát; ngược lại null (cụt) */
    _join(w, end) {
      if (w.sme) return null; const P = w[end], others = [];
      for (const o of this.walls) { if (o === w) continue; if (same(o.a, P)) others.push({ o, dir: 'a' }); else if (same(o.b, P)) others.push({ o, dir: 'b' }); }
      if (others.length !== 1) return null;
      if (others[0].o.sme) return null; const o = others[0].o, oe = others[0].dir, far = oe === 'a' ? o.b : o.a, farW = end === 'a' ? w.b : w.a;
      const tgA = this._tanOut(w, end), tgB = this._tanOut(o, oe), anyArc = !!(w.bulge || o.bulge);
      const dA = tgA || norm([farW[0] - P[0], farW[1] - P[1]]), dB = tgB || norm([far[0] - P[0], far[1] - P[1]]);
      const hA = this.group(w.grp).thickMm / 2, hB = this.group(o.grp).thickMm / 2, eA = this.edges(w), eB = this.edges(o);
      const nA = [-dA[1], dA[0]], nB = [-dB[1], dB[0]];
      const loA = end === 'a' ? eA.eL : -eA.eR, roA = end === 'a' ? eA.eR : -eA.eL, loB = oe === 'a' ? eB.eL : -eB.eR, roB = oe === 'a' ? eB.eR : -eB.eL; // mép trái/phải tính theo hướng đi ra khỏi điểm nối
      let tw = w[end === 'a' ? 'jA' : 'jB'] || 'mitre', to = o[oe === 'a' ? 'jA' : 'jB'] || 'mitre';
      if (tw === 'none' || to === 'none') return null;
      if (tw === 'mitre' && to === 'mitre') {   // hai tường khác chiều cao: tường cao đi xuyên tới mép ngoài tường thấp, đầu cắt vuông góc; tường thấp dừng ở mặt tường cao (không vát góc)
        const za = this.wallZ(w), zb = this.wallZ(o);
        if (Math.min(za.z1, zb.z1) - Math.max(za.z0, zb.z0) > 0.5 && Math.abs(za.z1 - zb.z1) > 0.5) { if (za.z1 > zb.z1) { tw = 'thru'; to = 'butt'; } else { tw = 'butt'; to = 'thru'; } }
      }
      const comp = { butt: 'thru', thru: 'butt', square: 'square', mitre: 'mitre' }; if (tw === 'mitre' && to !== 'mitre') tw = comp[to]; else if (to === 'mitre' && tw !== 'mitre') to = comp[tw];
      let left, right;
      if (anyArc) { /* tường cong: chỉ nối vát góc; đường vát đi qua điểm nối theo phân giác của hai hướng tiếp tuyến, cắt hai mặt (đường thẳng hoặc đường tròn) */
        if (tw !== 'mitre') return null;
        const sm = [dA[0] + dB[0], dA[1] + dB[1]], m = Math.hypot(sm[0], sm[1]) < 0.02 ? nA : norm(sm);
        const cut = (q, off, e) => { /* điểm trên mặt của tường q (offset off tính từ tim) cắt đường vát */
          if (!q.bulge) { const d = q === w ? dA : dB, nn = [-d[1], d[0]]; return lineHit(add(P, mul(nn, off)), d, P, m); }
          const F = this.arcFaces(q), r = off, rad = this.arcPt(F, r, e === 'a' ? 0 : 1), dx = P[0] - F.c[0], dy = P[1] - F.c[1], b = dx * m[0] + dy * m[1], cc = dx * dx + dy * dy - r * r, disc = b * b - cc; if (disc < 0) return null;
          const sq = Math.sqrt(disc), c1 = [P[0] + m[0] * (-b + sq), P[1] + m[1] * (-b + sq)], c2 = [P[0] + m[0] * (-b - sq), P[1] + m[1] * (-b - sq)]; return dist(c1, rad) <= dist(c2, rad) ? c1 : c2;
        };
        const faceOff = (q, e, side) => { /* side 'l'|'r' theo hướng đi ra khỏi điểm nối */ if (!q.bulge) { const E = this.edges(q); return side === 'l' ? (e === 'a' ? E.eL : -E.eR) : (e === 'a' ? E.eR : -E.eL); } const F = this.arcFaces(q); return side === 'l' ? (e === 'a' ? F.rl : F.rr) : (e === 'a' ? F.rr : F.rl); };
        left = cut(w, faceOff(w, end, 'l'), end); right = cut(w, faceOff(w, end, 'r'), end);
        if (!left || !right) return null; const lim2 = 4 * Math.max(hA, hB) + 1; if (dist(left, P) > lim2 * 1.5 || dist(right, P) > lim2 * 1.5) return null;
        return { left, right, other: o };
      }
      if (tw === 'mitre') { left = lineHit(add(P, mul(nA, loA)), dA, add(P, mul(nB, roB)), dB); right = lineHit(add(P, mul(nA, roA)), dA, add(P, mul(nB, loB)), dB); }
      else {
        const dn = dA[0] * nB[0] + dA[1] * nB[1], offs = [loB, roB], off = tw === 'butt' ? (dn >= 0 ? Math.max(...offs) : Math.min(...offs)) : (dn * offs[0] <= dn * offs[1] ? offs[0] : offs[1]);   // butt: mặt gần của tường kia; thru/square: mép ngoài
        const X = add(P, mul(nB, off)); left = lineHit(add(P, mul(nA, loA)), dA, X, dB); right = lineHit(add(P, mul(nA, roA)), dA, X, dB);
        if (left && right && tw !== 'butt') { /* xuyên: không giới hạn góc nhọn */ }
      }
      if (!left || !right) return null;
      if (tw !== 'mitre') return { left, right, other: o, kind: tw };
      const lim = 4 * Math.max(hA, hB) + 1;
      if (dist(left, P) > lim * 1.5 || dist(right, P) > lim * 1.5) return null; // góc quá nhọn: để cụt, tránh mũi nhọn dài
      return { left, right, other: o };
    }
    /* khoảng cao độ [z0,z1] mà tường w được nối (merge) ở đầu end với tường kia: nếu hai tường có chồng nhau về cao độ thì nối trên TOÀN bộ chiều cao của w
       (tường cao hơn vẫn vát góc tiếp phía trên tường thấp → một đường giao cắt liên tục, không có nấc/nét cụt); hai tường không chồng nhau về cao độ thì không nối */
    joinRange(w, end) { const j = this._join(w, end); if (!j) return null; const a = this.wallZ(w), b = this.wallZ(j.other), lo = Math.max(a.z0, b.z0), hi = Math.min(a.z1, b.z1); return hi - lo > 0.5 ? [a.z0, a.z1] : null; }
    /* chia tường thành các khối theo chiều cao: chỗ giao với tường khác thì vát góc, phần nhô ra ngoài thì cắt vuông góc */
    wallSlabs(w) {
      const z = this.wallZ(w), ra = this.joinRange(w, 'a'), rb = this.joinRange(w, 'b'), br = [z.z0, z.z1];
      for (const r of [ra, rb]) if (r) for (const v of r) if (v > z.z0 + 0.5 && v < z.z1 - 0.5) br.push(v);
      br.sort((x, y) => x - y); const out = [];
      for (let i = 0; i + 1 < br.length; i++) {
        const lo = br[i], hi = br[i + 1]; if (hi - lo < 0.5) continue; const m = (lo + hi) / 2, ua = !!ra && m >= ra[0] && m <= ra[1], ub = !!rb && m >= rb[0] && m <= rb[1], last = out[out.length - 1];
        if (last && last.ua === ua && last.ub === ub) { last.z1 = hi; continue; }
        out.push({ z0: lo, z1: hi, ua, ub });
      }
      for (const o of out) o.poly = this.wallPolygon(w, o.ua, o.ub); return out;
    }
    toJSON() { return { stg: this.stg, mng: this.mng, ifc: this.ifc, uid: this.uid, materials: this.materials, crops: this.crops, scopes: this.scopes, scopeSeq: this.scopeSeq, types: this.types, openings: this.openings, floors: this.floors, stairs: this.stairs, railings: this.railings, rooms: this.rooms, areas: this.areas, seps: this.seps, schedules: this.schedules, notes: this.notes, comps: this.comps, mlines: this.mlines, refs: this.refs, locks: this.locks, families: this.families, texts3d: this.texts3d, shafts: this.shafts, wcuts: this.wcuts, unders: this.unders, mgroups: this.mgroups, joins: this.joins, joinOff: this.joinOff, curtains: this.curtains, columns: this.columns, sections: this.sections, edims: this.edims, edSeq: this.edSeq, lvType: this.lvType, sheets: this.sheets, eseq: this.eseq, viewProps: this.viewProps, viewRanges: this.viewRanges, dims: this.dims, dimSeq: this.dimSeq, grids: this.grids, gridSeq: this.gridSeq, version: VERSION, name: this.name, nextId: this.nextId, groupSeq: this.groupSeq, presetsV: this.presetsV, groups: this.groups, walls: this.walls, levels: this.levels }; }
    static fromJSON(data) {
      const d = new BimDoc(); if (!data) return d;
      d.groups = (data.groups && data.groups.length ? data.groups : d.groups).map((g) => JSON.parse(JSON.stringify(g))); if (data.levels && data.levels.length) d.levels = data.levels.map((l) => Object.assign({}, l)); d.walls = (data.walls || []).map((w) => Object.assign(WALL_DEF(), w, { a: w.a.slice(), b: w.b.slice() }));
      d.nextId = data.nextId || (d.walls.reduce((m, w) => Math.max(m, w.id), 0) + 1); d.groupSeq = data.groupSeq || d.groups.reduce((m, g) => Math.max(m, g.id), 0); d.presetsV = data.presetsV || 0; if (d.presetsV < PRESET_V) { d.addPresets(); d.presetsV = PRESET_V; } d.name = data.name || d.name;
      d.grids = (data.grids || []).map((g) => Object.assign({ bub: [false, true] }, g)); d.gridSeq = data.gridSeq || d.grids.reduce((m, g) => Math.max(m, g.id), 0);
      d.viewRanges = JSON.parse(JSON.stringify(data.viewRanges || {})); d.crops = JSON.parse(JSON.stringify(data.crops || {})); if (data.scopes) d.scopes = JSON.parse(JSON.stringify(data.scopes)); for (const sb of d.scopes) { if (sb.name === 'Views Inner') sb.name = 'Grids and Levels'; if (!(sb.h > 0)) sb.h = 3000; if (!Number.isFinite(sb.z0)) sb.z0 = 0; if (!sb.vis) sb.vis = {}; } if (!d.crops['3d']) d.crops['3d'] = { scope: d.scopes.length ? d.scopes[0].id : 0 }; d.scopeSeq = data.scopeSeq || d.scopes.reduce((m, x) => Math.max(m, x.id), 0); for (const sb of d.scopes) if (sb.par) d._syncScope(sb); d.viewProps = JSON.parse(JSON.stringify(data.viewProps || {})); if (data.stg) d.stg = JSON.parse(JSON.stringify(data.stg));
      d.edims = JSON.parse(JSON.stringify(data.edims || {})); d.edSeq = data.edSeq || 0; if (data.lvType) d.lvType = Object.assign(d.lvType, data.lvType);
      d.dims = (data.dims || []).map((x) => JSON.parse(JSON.stringify(x))); d.dimSeq = data.dimSeq || d.dims.reduce((m, x) => Math.max(m, x.id), 0);
      if (data.types) { const dt = defaultTypes(); for (const c of Object.keys(dt)) d.types[c] = (data.types[c] && data.types[c].length ? data.types[c] : dt[c]).map((t) => ({ id: t.id, name: t.name, p: Object.assign({}, t.p) })); }
      d.stairs = JSON.parse(JSON.stringify(data.stairs || [])); d.railings = JSON.parse(JSON.stringify(data.railings || [])); for (const k of ['rooms', 'areas', 'seps', 'schedules', 'notes', 'comps', 'mlines', 'refs', 'texts3d', 'shafts', 'wcuts', 'curtains', 'unders', 'mgroups', 'joins', 'joinOff', 'locks']) d[k] = JSON.parse(JSON.stringify(data[k] || [])); d.families = JSON.parse(JSON.stringify(data.families || {})); for (const u of d.unders) if (u.kind === 'cad') d.fitUnder(u); for (const k of ['openings', 'floors', 'columns', 'sections', 'sheets']) d[k] = JSON.parse(JSON.stringify(data[k] || [])); d.eseq = Object.assign({ open: 0, floor: 0, col: 0, sec: 0, sheet: 0, stair: 0, rail: 0, room: 0, area: 0, sep: 0, sched: 0, note: 0, comp: 0, mline: 0, ref: 0, t3d: 0, shaft: 0, curt: 0 }, data.eseq);
      if (data.mng && typeof data.mng === 'object') d.mng = Object.assign(defaultMng(), JSON.parse(JSON.stringify(data.mng)));
      d.ifc = data.ifc && typeof data.ifc === 'object' ? JSON.parse(JSON.stringify(data.ifc)) : {}; if (data.uid) d.uid = String(data.uid);
      if (Array.isArray(data.materials) && data.materials.length) d.materials = data.materials.map((m) => normMat(m)).filter(Boolean);
      for (const w of d.walls) { if (!d.group(w.grp)) w.grp = d.groups[0].id; if (!d.levels.some((l) => l.id === w.base)) w.base = d.levels[0].id; }
      return d;
    }
  }
  function incName(n) {
    if (/^\d+$/.test(n)) return String(+n + 1);
    const m = /^(.*?)(\d+)$/.exec(n); if (m) return m[1] + (+m[2] + 1);
    if (/^[A-Za-z]$/.test(n)) return n === 'Z' ? 'AA' : n === 'z' ? 'aa' : String.fromCharCode(n.charCodeAt(0) + 1);
    return n + '1';
  }
  /* cung đi qua đầu a, cuối b và điểm c nằm trên cung, lấy mẫu mỗi ≤10° */
  function arcPoints(a, b, c) {
    const d = 2 * (a[0] * (c[1] - b[1]) + c[0] * (b[1] - a[1]) + b[0] * (a[1] - c[1])); if (Math.abs(d) < 1e-6) return { points: [a, b], closed: false };
    const sq = (p) => p[0] * p[0] + p[1] * p[1], ux = (sq(a) * (c[1] - b[1]) + sq(c) * (b[1] - a[1]) + sq(b) * (a[1] - c[1])) / d, uy = (sq(a) * (b[0] - c[0]) + sq(c) * (a[0] - b[0]) + sq(b) * (c[0] - a[0])) / d, cen = [ux, uy], r = dist(cen, a);
    const TP = 2 * Math.PI, nm = (x) => { x %= TP; return x < 0 ? x + TP : x; }, ang = (q) => Math.atan2(q[1] - cen[1], q[0] - cen[0]), ta = ang(a), ccw = nm(ang(b) - ta), mid = nm(ang(c) - ta), sweep = mid <= ccw ? ccw : -(TP - ccw), n = Math.max(2, Math.ceil(Math.abs(sweep) / (Math.PI / 90))), out = [];
    for (let i = 0; i <= n; i++) { const t = ta + sweep * i / n; out.push(i === n ? b : [cen[0] + r * Math.cos(t), cen[1] + r * Math.sin(t)]); } out[0] = a;
    return { points: out, closed: false };
  }
  /* bulge (tan của 1/4 góc quét) của cung đi từ a tới b qua điểm c nằm trên cung; null nếu 3 điểm thẳng hàng */
  function bulgeFrom(a, b, c) {
    const d = 2 * (a[0] * (c[1] - b[1]) + c[0] * (b[1] - a[1]) + b[0] * (a[1] - c[1])); if (Math.abs(d) < 1e-6) return null;
    const sq = (p) => p[0] * p[0] + p[1] * p[1], cen = [(sq(a) * (c[1] - b[1]) + sq(c) * (b[1] - a[1]) + sq(b) * (a[1] - c[1])) / d, (sq(a) * (b[0] - c[0]) + sq(c) * (a[0] - b[0]) + sq(b) * (c[0] - a[0])) / d];
    const TP = 2 * Math.PI, nm = (x) => { x %= TP; return x < 0 ? x + TP : x; }, ang = (q) => Math.atan2(q[1] - cen[1], q[0] - cen[0]), ta = ang(a), ccw = nm(ang(b) - ta), mid = nm(ang(c) - ta), sweep = mid <= ccw ? ccw : -(TP - ccw);
    return Math.tan(sweep / 4);
  }
  function norm(v) { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; }
  function add(p, q) { return [p[0] + q[0], p[1] + q[1]]; }
  function mul(v, s) { return [v[0] * s, v[1] * s]; }
  function lineHit(p1, d1, p2, d2) { const den = d1[0] * d2[1] - d1[1] * d2[0]; if (Math.abs(den) < 1e-6) return null; const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den; return [p1[0] + d1[0] * t, p1[1] + d1[1] * t]; }
  /* điểm gần nhất trên đoạn a-b với p */
  function nearestOnSeg(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (L2 < 1e-9) return a.slice(); const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)); return [a[0] + dx * u, a[1] + dy * u]; }
  /* giao của tia (o, hướng d đơn vị) với đoạn a-b: trả {p, t} với t>0, hoặc null */
  function rayHitSeg(o, d, a, b) { const vx = b[0] - a[0], vy = b[1] - a[1], den = d[0] * vy - d[1] * vx; if (Math.abs(den) < 1e-9) return null; const wx = a[0] - o[0], wy = a[1] - o[1], u = (wx * d[1] - wy * d[0]) / den, t = (wx * vy - wy * vx) / den; if (u < -1e-9 || u > 1 + 1e-9 || t <= 1e-6) return null; return { p: [o[0] + d[0] * t, o[1] + d[1] * t], t }; }

  /* ---------- cấu kiện: cửa đi / cửa sổ (nằm trong tường), sàn, cột ---------- */
  const OPEN_DEF = { door: { w: 900, h: 2100, sill: 0, name: 'Door' }, window: { w: 1200, h: 1200, sill: 900, name: 'Window' } };
  const shoelace = (pts) => { let s = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
  /* hình học phụ cho diện tích net: chia đa giác đơn thành tam giác (ear clipping) và cắt đa giác bất kỳ bằng đa giác LỒI (Sutherland–Hodgman) */
  function triangulate(pts) {
    const P = pts.map((q) => q.slice()); if (shoelace(P) < 0) P.reverse(); const out = [], cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const inTri = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0; let guard = P.length * P.length + 10;
    while (P.length > 3 && guard-- > 0) { let cut = false; for (let i = 0; i < P.length; i++) { const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length]; if (cross(a, b, c) <= 1e-9) continue; if (P.some((p) => p !== a && p !== b && p !== c && inTri(p, a, b, c))) continue; out.push([a, b, c]); P.splice(i, 1); cut = true; break; } if (!cut) break; }
    if (P.length === 3) out.push(P); return out;
  }
  function clipConvex(subj, clip) {
    let out = subj.map((q) => q.slice()); const C = shoelace(clip) >= 0 ? clip : clip.slice().reverse();
    for (let i = 0; i < C.length && out.length; i++) { const a = C[i], b = C[(i + 1) % C.length], side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), inp = out; out = [];
      for (let j = 0; j < inp.length; j++) { const p = inp[j], q = inp[(j + 1) % inp.length], sp = side(p), sq = side(q); if (sp >= 0) out.push(p); if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } }
    return out.length >= 3 ? out : [];
  }
  /* nửa mặt phẳng: giữ phần nằm bên trái đoạn a→b */
  function clipHP(poly, a, b) {
    const side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), out = [];
    for (let j = 0; j < poly.length; j++) { const p = poly[j], q = poly[(j + 1) % poly.length], sp = side(p), sq = side(q); if (sp >= 0) out.push(p); if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
    return out.length >= 3 ? out : [];
  }
  /* A − tam giác T (A lồi) = các mảnh lồi nằm ngoài T */
  function subTri(A, T) {
    const C = shoelace(T) >= 0 ? T : T.slice().reverse(), res = []; let cur = A;
    for (let i = 0; i < 3 && cur.length; i++) { const a = C[i], b = C[(i + 1) % 3], o = clipHP(cur, b, a); if (o.length && Math.abs(shoelace(o)) > 1) res.push(o); cur = clipHP(cur, a, b); }
    return res;
  }
  const isConvexPoly = (P) => { let sg = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], c = P[(i + 2) % P.length], x = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(x) < 1e-6) continue; if (sg && Math.sign(x) !== sg) return false; sg = Math.sign(x); } return true; };
  Object.assign(BimDoc.prototype, {
    /* khoảng cao [z0,z1] mà Shaft quét qua (Base/Top Constraint + offset) */
    shaftZ(s) { const a = this.level(s.base).elev + (s.baseOff || 0), b = this.level(s.top).elev + (s.topOff || 0); return { z0: Math.min(a, b), z1: Math.max(a, b) }; },
    /* Shaft (hộp xuyên tầng) trừ khối của tường: mảnh tường trong khoảng cao của Shaft bị cắt theo đa giác Shaft */
    _cutShafts(pieces) {
      const sh = this.shafts.filter((s) => !s.floor && s.pts && s.pts.length >= 3); if (!sh.length) return pieces; let cur = pieces;
      for (const s of sh) { const { z0: lo, z1: hi } = this.shaftZ(s), tris = triangulate(s.pts), out = [];
        for (const q of cur) { const a = Math.max(q.z0, lo), b = Math.min(q.z1, hi); if (b - a < 0.5 || !isConvexPoly(q.poly)) { out.push(q); continue; }
          let rest = [q.poly]; for (const T of tris) { const nx = []; for (const R of rest) { const cp = clipConvex(R, T); if (cp.length < 3 || Math.abs(shoelace(cp)) < 1) nx.push(R); else nx.push(...subTri(R, T)); } rest = nx; }
          if (a - q.z0 > 0.5) out.push(Object.assign({}, q, { z0: q.z0, z1: a })); if (q.z1 - b > 0.5) out.push(Object.assign({}, q, { z0: b, z1: q.z1 }));
          for (const R of rest) out.push(Object.assign({}, q, { poly: R, z0: a, z1: b })); }
        cur = out; }
      return cur;
    },

    wcut(id) { return (this.wcuts || []).find((c) => c.id === id); },
    /* lỗ mở vẽ tự do trên mặt tường: pts = [[t (mm dọc tường từ đầu a), v (mm trên đáy tường)], ...] */
    addWallCut(wallId, pts) { const w = this.wall(wallId); if (!w || !pts || pts.length < 3 || Math.abs(shoelace(pts)) < 1) return null; if (!this.wcuts) this.wcuts = []; const lim = this.cutLimits(w), q = pts.map((p) => [Math.max(lim[0], Math.min(lim[1], p[0])), p[1]]); if (Math.abs(shoelace(q)) < 1 || Math.max(...q.map((p) => p[0])) - Math.min(...q.map((p) => p[0])) < 100) return null; const id = (this.eseq.wcut = (this.eseq.wcut || 0) + 1), c = { id, wall: wallId, pts: q }; this.wcuts.push(c); return c; },
    /* lỗ mở tường không được lấn vào vùng nối góc (phần tường vuông góc chiếm chỗ): giới hạn [lo, hi] theo t */
    cutLimits(w) { const L = this.length(w); let lo = 0, hi = L; for (const z of this.openZones(w.id)) { if (z[0] <= 1 && z[1] > lo) lo = z[1]; if (z[1] >= L - 1 && z[0] < hi) hi = z[0]; } return hi - lo > 20 ? [lo, hi] : [0, L]; },
    cutPts(c) { const w = this.wall(c.wall); if (!w) return c.pts; const [lo, hi] = this.cutLimits(w); return c.pts.map((p) => [Math.max(lo, Math.min(hi, p[0])), p[1]]); },
    removeWallCut(id) { const n = (this.wcuts || []).length; this._dropHostedRefs(new Set(), new Set(), new Set([id])); this.wcuts = (this.wcuts || []).filter((c) => c.id !== id); return n !== this.wcuts.length; },
    /* trừ các lỗ vẽ tự do khỏi các mảnh tường: cắt theo dải t, mỗi dải còn phần dưới + phần trên (đáy/đỉnh xiên tuyến tính) */
    _cutWallCuts(w, pieces) {
      const cuts = (this.wcuts || []).filter((c) => c.wall === w.id); if (!cuts.length) return pieces; const L = this.length(w); if (L < 1) return pieces; if (w.bulge) return this._cutArcCuts(w, pieces, cuts);
      const zw = this.wallZ(w), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], pr = (p) => (p[0] - w.a[0]) * u[0] + (p[1] - w.a[1]) * u[1];
      const at = (p0, p1, t) => { const t0 = pr(p0), t1 = pr(p1); const f = (t - t0) / ((t1 - t0) || 1); return [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f]; };
      const norm = (q) => { const ts = q.poly.map(pr), ta = q.ta !== undefined ? q.ta : Math.min(...ts), tb = q.tb !== undefined ? q.tb : Math.max(...ts); return { q, ta, tb, zt: q.zt || [q.z1, q.z1], zb: q.zb || [q.z0, q.z0] }; };
      const mk = (n, a, b, zt, zb) => { const Q = n.q.poly, ta0 = n.ta, tb0 = n.tb, side = (t) => [at(Q[0], Q[1], t), at(Q[3], Q[2], t)]; const A = side(a), B = side(b), poly = [A[0], B[0], B[1], A[1]], pc = Object.assign({}, n.q, { poly });
        if (Math.abs(zt[0] - zt[1]) > 0.5 || Math.abs(zb[0] - zb[1]) > 0.5) { pc.ta = a; pc.tb = b; pc.zt = zt; pc.zb = zb; pc.z0 = Math.min(zb[0], zb[1]); pc.z1 = Math.max(zt[0], zt[1]); } else { delete pc.ta; delete pc.tb; delete pc.zt; delete pc.zb; pc.z0 = zb[0]; pc.z1 = zt[0]; } return pc; };
      let cur = pieces.map(norm);
      for (const c of cuts) for (const T of triangulate(this.cutPts(c).map((p) => [p[0], zw.z0 + p[1]]))) {
        const tr = (t) => { const r = []; for (let i = 0; i < 3; i++) { const a = T[i], b = T[(i + 1) % 3]; if ((a[0] <= t && b[0] >= t) || (b[0] <= t && a[0] >= t)) { if (Math.abs(b[0] - a[0]) < 1e-9) { r.push(a[1], b[1]); } else r.push(a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0])); } } return r.length ? [Math.min(...r), Math.max(...r)] : null; };
        const tmin = Math.min(T[0][0], T[1][0], T[2][0]), tmax = Math.max(T[0][0], T[1][0], T[2][0]), br0 = [T[0][0], T[1][0], T[2][0]], out = [];
        for (const n of cur) { if (n.tb <= tmin + 0.01 || n.ta >= tmax - 0.01) { out.push(n); continue; }
          const br = [n.ta, n.tb]; for (const t of br0) if (t > n.ta + 0.01 && t < n.tb - 0.01) br.push(t); br.sort((x, y) => x - y);
          const lerp = (a, t) => a[0] + (a[1] - a[0]) * ((t - n.ta) / ((n.tb - n.ta) || 1));
          for (let i = 0; i + 1 < br.length; i++) { const a = br[i], b = br[i + 1]; if (b - a < 0.01) continue; const e = Math.min(0.001, (b - a) / 10);
            const zt = [lerp(n.zt, a), lerp(n.zt, b)], zb = [lerp(n.zb, a), lerp(n.zb, b)], mid = (a + b) / 2;
            if (mid <= tmin || mid >= tmax) { out.push(norm(mk(n, a, b, zt, zb))); continue; }
            const ra = tr(Math.max(tmin, a + e)), rb = tr(Math.min(tmax, b - e)); if (!ra || !rb) { out.push(norm(mk(n, a, b, zt, zb))); continue; }
            const cl = (v, i2) => Math.max(zb[i2], Math.min(zt[i2], v)), lo = [cl(ra[0], 0), cl(rb[0], 1)], hi = [cl(ra[1], 0), cl(rb[1], 1)];
            if (lo[0] - zb[0] > 0.5 || lo[1] - zb[1] > 0.5) out.push(norm(mk(n, a, b, lo, zb)));
            if (zt[0] - hi[0] > 0.5 || zt[1] - hi[1] > 0.5) out.push(norm(mk(n, a, b, zt, hi))); } }
        cur = out; }
      return cur.map((n) => n.q);
    },
    openingsOf(wid) { return this.openings.filter((o) => o.wall === wid).sort((a, b) => a.t - b.t); },
    opening(id) { return this.openings.find((o) => o.id === id); },
    /* vị trí t (mm tính từ đầu a của tường) của điểm p chiếu lên tường */
    tOnWall(w, p) { const L = this.length(w); if (w.bulge) { const A = this.arcInfo(w); if (A && A.ell) return this.ellNearest(A, p); if (A) { let d = Math.atan2(p[1] - A.c[1], p[0] - A.c[0]) - A.a0; const sg = A.sw >= 0 ? 1 : -1; d *= sg; d = ((d % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); const sw = Math.abs(A.sw); if (d > sw) d = d - sw < 2 * Math.PI - d ? sw : 0; return d * A.r; } } return ((p[0] - w.a[0]) * (w.b[0] - w.a[0]) + (p[1] - w.a[1]) * (w.b[1] - w.a[1])) / L; },
    /* các đoạn của tường bị chiếm bởi chỗ giao với tường khác (cửa không được nằm đè lên): [[t0, t1], ...] tính từ đầu a, mm */
    openZones(wallId) {
      const w = this.wall(wallId); if (!w) return []; const L = this.length(w); if (L < 1) return [];
      if (w.bulge) { const tw0 = this.group(w.grp).thickMm, out0 = []; for (const x of this.walls) { if (x.id === w.id || (w.sm && x.sm === w.sm) || (x.base !== undefined && w.base !== undefined && x.base !== w.base)) continue; const tx = this.group(x.grp).thickMm, near = (P, Q) => dist(P, Q) < 1; if (near(x.a, w.a) || near(x.b, w.a)) out0.push([0, tx / 2 + 1, x.id]); if (near(x.a, w.b) || near(x.b, w.b)) out0.push([L - tx / 2 - 1, L, x.id]); } void tw0; return out0; }
      const d1 = [w.b[0] - w.a[0], w.b[1] - w.a[1]], tw = this.group(w.grp).thickMm, out = [];
      for (const x of this.walls) {
        if (x.id === w.id || (x.base !== undefined && w.base !== undefined && x.base !== w.base)) continue;
        const d2 = [x.b[0] - x.a[0], x.b[1] - x.a[1]], Lx = Math.hypot(d2[0], d2[1]); if (Lx < 1) continue;
        const den = d1[0] * d2[1] - d1[1] * d2[0], sin = Math.abs(den) / (L * Lx); if (sin < 0.02) continue;
        const qx = x.a[0] - w.a[0], qy = x.a[1] - w.a[1], tf = (qx * d2[1] - qy * d2[0]) / den, sf = (qx * d1[1] - qy * d1[0]) / den;
        if (tf < -1 / L || tf > 1 + 1 / L || sf < -1 / Lx || sf > 1 + 1 / Lx) continue;
        const tx = this.group(x.grp).thickMm, cos = Math.sqrt(Math.max(0, 1 - sin * sin)), half = Math.min(L, (tx / 2 + (tw / 2) * cos) / sin), tc = tf * L; out.push([tc - half, tc + half, x.id]);
      }
      return out;
    },
    _inZone(wallId, t0, t1) { return this.openZones(wallId).some((z) => t0 < z[1] - 0.5 && t1 > z[0] + 0.5); },
    /* cửa/cửa sổ nằm ngoài tường chủ hoặc đè lên chỗ giao tường: danh sách các ô cửa không còn "cắt" được tường */
    badOpenings() { return this.openings.filter((o) => { const w = this.wall(o.wall); if (!w) return true; const L = this.length(w); return o.w > L - 1 || o.t - o.w / 2 < -0.5 || o.t + o.w / 2 > L + 0.5 || this._inZone(o.wall, o.t - o.w / 2, o.t + o.w / 2); }); },
    /* dời t về vị trí hợp lệ gần nhất (nằm trong tường, không đè chỗ giao); null nếu không có chỗ */
    _nudgeT(o, t) {
      const w = this.wall(o.wall), L = this.length(w), h = o.w / 2; let lo = [[h, L - h]];
      for (const z of this.openZones(o.wall)) { const a = z[0] - h, b = z[1] + h, nx = []; for (const [p, q] of lo) { if (a > p) nx.push([p, Math.min(q, a)]); if (b < q) nx.push([Math.max(p, b), q]); } lo = nx.filter(([p, q]) => q >= p); }
      if (!lo.length) return null; let best = null, bd = Infinity; for (const [p, q] of lo) { const c = Math.max(p, Math.min(q, t)), d = Math.abs(c - t); if (d < bd) { bd = d; best = c; } } return best;
    },
    _openFits(o, t, ignoreId) { const w = this.wall(o.wall), L = this.length(w); if (o.w > L - 1) return false; if (t - o.w / 2 < -0.5 || t + o.w / 2 > L + 0.5) return false; if (this._inZone(o.wall, t - o.w / 2, t + o.w / 2)) return false; return !this.openings.some((x) => x.wall === o.wall && x.id !== ignoreId && Math.abs(x.t - t) < (x.w + o.w) / 2 - 0.5); },
    /* ---- VÒNG KÍN (hình tròn / elip = 2 nửa nối nhau): cửa và lỗ mở đặt ở BẤT KỲ đâu. Chỗ nối (seam) là chuyện nội bộ: khi một vật sắp vắt qua seam, xoay vòng (đổi gốc) cho seam rơi vào chỗ trống ---- */
    _chainClosed(w) {
      if (!w || !w.sm || !w.bulge) return null; const ws = this.walls.filter((o) => o.sm === w.sm && o.bulge).sort((a, b) => a.id - b.id); if (ws.length !== 2) return null;
      for (const o of ws) { if (o.sme) { if (Math.abs(Math.abs(o.sme.dt) - Math.PI) > 1e-6) return null; } else { const A = this.arcInfo(o); if (!A || Math.abs(Math.abs(A.sw) - Math.PI) > 1e-6) return null; } }
      return ws;
    },
    _chainRotate(ws, theta) { /* gốc vòng dời theo chiều đi một đoạn cung theta (mm) trên nửa thứ nhất */
      const [w1, w2] = ws;
      if (w1.sme) { const A1 = this.ellInfo(w1), t0 = this.ellParam(A1, theta / A1.L), E1 = Object.assign({}, w1.sme, { t0 }), E2 = Object.assign({}, w2.sme, { t0: t0 + w1.sme.dt }); w1.sme = E1; w2.sme = E2; w1.a = this.ellPt(E1, t0, 0).p; w1.b = this.ellPt(E1, t0 + E1.dt, 0).p; w2.a = w1.b.slice(); w2.b = w1.a.slice(); }
      else { const A = this.arcInfo(w1), ph = (A.sw > 0 ? 1 : -1) * theta / A.r, cs = Math.cos(ph), sn = Math.sin(ph), rot = (q) => [A.c[0] + (q[0] - A.c[0]) * cs - (q[1] - A.c[1]) * sn, A.c[1] + (q[0] - A.c[0]) * sn + (q[1] - A.c[1]) * cs]; w1.a = rot(w1.a); w1.b = rot(w1.b); w2.a = w1.b.slice(); w2.b = w1.a.slice(); }
    },
    /* đặt một vật rộng `width` tâm ở t trên tường w: xoay vòng nếu cần; trả {wall, t} (có thể sang nửa kia) hoặc null nếu đè lên cửa khác. span>0: còn ép seam cách xa (dùng khi vẽ lỗ mở tự do) */
    _chainPlace(w, t, width, ignoreOpening, span) {
      const ws = this._chainClosed(w); if (!ws) return { wall: w.id, t };
      const [w1, w2] = ws, L1 = this.length(w1), L2 = this.length(w2), Lt = L1 + L2, H = Lt / 2, off = (x) => (x.id === w1.id ? 0 : L1), mod = (v) => ((v % Lt) + Lt) % Lt;
      const sNew = mod(off(w) + t), items = [];
      for (const o of this.openings) { if (o.id === ignoreOpening) continue; const ow = this.wall(o.wall); if (ow && (ow.id === w1.id || ow.id === w2.id)) items.push([mod(off(ow) + o.t), o.w]); }
      for (const c of this.wcuts || []) { const cw = this.wall(c.wall); if (cw && (cw.id === w1.id || cw.id === w2.id)) { const xs = c.pts.map((p) => p[0]), a = Math.min(...xs), b = Math.max(...xs); items.push([mod(off(cw) + (a + b) / 2), b - a]); } }
      const cd = (a, b) => { const d = Math.abs(a - b) % Lt; return Math.min(d, Lt - d); };
      for (const [s0, wd] of items) if (width > 0 && cd(s0, sNew) < (wd + width) / 2 - 0.5) return null;
      const inside = (th, c, wd) => { const d = mod(c - th), dd = d - Math.floor(d / H) * H; return dd - wd / 2 >= -0.5 && dd + wd / 2 <= H + 0.5; }; /* [c-wd/2, c+wd/2] nằm gọn trong một nửa tính từ th */
      const okTheta = (th, sp) => items.every(([c, wd]) => inside(th, c, wd)) && inside(th, sNew, Math.max(width, sp || 0));
      let theta = null; const cur = 0;
      if (!span && okTheta(cur, 0)) theta = 0;
      else { const pref = mod(sNew - H / 2), cands = [pref]; for (const [c, wd] of items) for (const e of [c - wd / 2, c + wd / 2]) cands.push(mod(e), mod(e - H), mod(e + 0.5), mod(e - H - 0.5)); for (let k = 1; k <= 24; k++) cands.push(mod(pref + k * H / 24), mod(pref - k * H / 24));
        const sps = span ? [span, span * 0.6, span * 0.3, 0] : [0]; outer: for (const sp of sps) { let best = null, bd = Infinity; for (const th of cands) if (okTheta(th, sp)) { const d = cd(mod(th), pref); if (d < bd) { bd = d; best = th; } } if (best !== null) { theta = best; break outer; } } }
      if (theta === null) return null;
      if (theta > H) theta -= H; /* hai seam cách nhau H: dùng seam trong [0, H) */
      if (Math.abs(theta) > 1e-6) { const items2 = []; for (const o of this.openings) { const ow = this.wall(o.wall); if (ow && (ow.id === w1.id || ow.id === w2.id)) items2.push({ ref: o, kind: 'o', s: mod(off(ow) + o.t - theta) }); }
        for (const c of this.wcuts || []) { const cw = this.wall(c.wall); if (cw && (cw.id === w1.id || cw.id === w2.id)) { const a = Math.min(...c.pts.map((p) => p[0])); items2.push({ ref: c, kind: 'c', a, s: mod(off(cw) + a - theta) }); } }
        this._chainRotate(ws, theta); const n1 = this.length(w1);
        for (const it of items2) { if (it.kind === 'o') { if (it.s < n1) { it.ref.wall = w1.id; it.ref.t = it.s; } else { it.ref.wall = w2.id; it.ref.t = it.s - n1; } } else { const base = it.s < n1 ? it.s : it.s - n1; for (const p of it.ref.pts) p[0] = p[0] - it.a + base; it.ref.wall = it.s < n1 ? w1.id : w2.id; } }
        const s2 = mod(sNew - theta); return s2 < n1 ? { wall: w1.id, t: s2 } : { wall: w2.id, t: s2 - n1 }; }
      const s2 = sNew; return s2 < L1 ? { wall: w1.id, t: s2 } : { wall: w2.id, t: s2 - L1 };
    },
    /* dùng khi chọn tường để vẽ lỗ mở tự do: xoay vòng sao cho điểm p nằm giữa một nửa, seam cách xa; trả id tường chứa p */
    focusChain(wallId, p) {
      const w = this.wall(wallId); const ws = this._chainClosed(w); if (!ws) return wallId; const t = this.tOnWall(w, p), r = this._chainPlace(w, t, 0, null, this.length(ws[0]) * 0.9); return r ? r.wall : wallId;
    },
    addOpening(kind, wallId, t, props) {
      let w = this.wall(wallId); if (!w || !OPEN_DEF[kind]) return null; const d = OPEN_DEF[kind]; { const cw = (props && props.w) || d.w, r = this._chainPlace(w, t, cw); if (!r) return null; wallId = r.wall; t = r.t; w = this.wall(wallId); } const L = this.length(w);
      const o = Object.assign({ id: 0, kind, wall: wallId, t: 0, w: d.w, h: d.h, sill: d.sill, hand: 1, swing: 1, mark: '' }, props || {}); o.t = Math.max(o.w / 2, Math.min(L - o.w / 2, t)); { const n = this._nudgeT(o, o.t); if (n === null) return null; o.t = n; }
      if (!this._openFits(o, o.t, 0)) return null; o.id = ++this.eseq.open; this.openings.push(o); return o;
    },
    moveOpening(id, wallId, t) { const o = this.opening(id); let w = this.wall(wallId); if (!o || !w) return false; { const r = this._chainPlace(w, t, o.w, id); if (!r) return false; wallId = r.wall; t = r.t; w = this.wall(wallId); } const L = this.length(w), keep = o.wall; o.wall = wallId; let tt = Math.max(o.w / 2, Math.min(L - o.w / 2, t)); const nz = this._nudgeT(o, tt); if (nz === null) { o.wall = keep; return false; } tt = nz; if (!this._openFits(o, tt, id)) { o.wall = keep; return false; } o.t = tt; return true; },
    setOpening(id, p) {
      const o = this.opening(id); if (!o) return false; const n = Object.assign({}, o); for (const k of ['w', 'h', 'sill', 't']) if (p[k] !== undefined) { n[k] = +p[k]; if (!(n[k] >= 0) || ((k === 'w' || k === 'h') && !(n[k] > 0))) return false; }
      for (const k of ['hand', 'swing']) if (p[k] !== undefined) n[k] = +p[k] < 0 ? -1 : 1; if (p.mark !== undefined) n.mark = String(p.mark);
      if (p.color) n.color = String(p.color); if (!applyExtra(n, p, ['comments', 'fire', 'frame', 'phase', 'phaseDem', 'glaze'])) return false;
      if (!this._openFits(n, n.t, id)) return false; Object.assign(o, n); return true;
    },
    removeOpening(id) { const n = this.openings.length; this._dropHostedRefs(new Set(), new Set([id]), new Set()); this.openings = this.openings.filter((o) => o.id !== id); return n !== this.openings.length; },
    /* các khối thật của tường sau khi khoét cửa: tường nguyên khối nếu không có cửa */
    /* ----- Edit Profile: hình dạng tường trong mặt đứng. w.prof = {top:[[f,z]..], bot:[[f,z]..]}; f = vị trí dọc tường 0..1, z = cao độ (mm) tính từ chân tường ----- */
    /* độ cao MẶT DƯỚI mái so với mặt dưới mép mái (mm) tại (x,y): rise − dày×(√(1+t²)−1); chưa trừ ngoài chu vi → 0 */
    roofUnder(f, x, y, F0) {
      let rise = 0, t = 0;
      if (f.form === 'fp') { const F = F0 || this.roofFacets(f); if (!F || !F.planes.length) return 0; let m = Infinity; for (const A of F.planes) { const h = A.h0 + A.t * (A.n[0] * x + A.n[1] * y + A.k); if (h < m) { m = h; t = A.t; } } rise = m; }
      else { const r = this.roofRise(f); if (!r) return 0; rise = r(x, y); t = Math.tan(Math.min(80, f.slope || 0) * Math.PI / 180); }
      rise = Math.max(0, rise); return Math.max(0, rise - f.thick * (Math.sqrt(1 + t * t) - 1));
    },
    /* tường gắn đỉnh (Attach Top) vào mái dốc: đỉnh tường = mặt dưới mái. Trả về mảng [f,z] (z tính từ chân tường) hoặc null */
    wallRoofTop(w) {
      const f = w.attTop && this.floors.find((x) => x.id === w.attTop); if (!f || f.sub !== 'roof' || w.bulge) return null; const L = this.length(w); if (!(L > 1)) return null;
      const probe = f.form === 'fp' ? (this.roofFacets(f) || {}).planes : (this.roofRise(f) ? [1] : null); if (!probe || !probe.length) return null;
      const zw = this.wallZ(w), zr = this.floorZ(f).z0, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], ts = new Set([0, L]);
      if (f.form === 'fp') { const F = this.roofFacets(f); for (const fc of F.facets) for (let i = 0; i < fc.poly.length; i++) { const p = fc.poly[i], q = fc.poly[(i + 1) % fc.poly.length], d = [q[0] - p[0], q[1] - p[1]], den = u[0] * d[1] - u[1] * d[0]; if (Math.abs(den) < 1e-9) continue; const t = ((p[0] - w.a[0]) * d[1] - (p[1] - w.a[1]) * d[0]) / den, r = ((p[0] - w.a[0]) * u[1] - (p[1] - w.a[1]) * u[0]) / den; if (t > 0.5 && t < L - 0.5 && r >= -1e-6 && r <= 1 + 1e-6) ts.add(+t.toFixed(3)); } }
      else for (let i = 1; i < 48; i++) ts.add(L * i / 48);
      const pts = [...ts].sort((a, b) => a - b).map((t) => [t / L, Math.max(0, zr + this.roofUnder(f, w.a[0] + u[0] * t, w.a[1] + u[1] * t) - zw.z0)]);
      return pts.some((q) => Math.abs(q[1] - (zw.z1 - zw.z0)) > 0.5) ? pts : null;
    },
    /* profile hiệu lực: thủ công (w.prof) hoặc do ràng buộc mái; đỉnh theo mái, đáy theo w.prof nếu có */
    /* hàm cao độ đỉnh tường theo (x,y) khi gắn vào mái dốc: mái cắt tường cả theo bề dày (nét tường đi theo đường chéo mái) */
    wallRoofFn(w) {
      const f = w.attTop && this.floors.find((x) => x.id === w.attTop); if (!f || f.sub !== 'roof' || w.bulge || !this.wallRoofTop(w)) return null;
      const F = f.form === 'fp' ? this.roofFacets(f) : null, zw = this.wallZ(w), zr = this.floorZ(f).z0; return (x, y) => Math.max(0, zr + this.roofUnder(f, x, y, F) - zw.z0);
    },
    /* tường gắn đáy (Attach Base) vào mái dốc: đáy tường chạy theo MẶT TRÊN mái, đỉnh tường giữ nguyên. Trả về [f,z] (z tính từ chân tường = mép mái) hoặc null */
    wallRoofBase(w) {
      const f = w.attBase && this.floors.find((x) => x.id === w.attBase); if (!f || f.sub !== 'roof' || w.bulge) return null; const L = this.length(w); if (!(L > 1)) return null;
      const probe = f.form === 'fp' ? (this.roofFacets(f) || {}).planes : (this.roofRise(f) ? [1] : null); if (!probe || !probe.length) return null;
      const zw = this.wallZ(w), H = zw.z1 - zw.z0, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], ts = new Set([0, L]);
      if (f.form === 'fp') { const F = this.roofFacets(f); for (const fc of F.facets) for (let i = 0; i < fc.poly.length; i++) { const p = fc.poly[i], q = fc.poly[(i + 1) % fc.poly.length], d = [q[0] - p[0], q[1] - p[1]], den = u[0] * d[1] - u[1] * d[0]; if (Math.abs(den) < 1e-9) continue; const t = ((p[0] - w.a[0]) * d[1] - (p[1] - w.a[1]) * d[0]) / den, r = ((p[0] - w.a[0]) * u[1] - (p[1] - w.a[1]) * u[0]) / den; if (t > 0.5 && t < L - 0.5 && r >= -1e-6 && r <= 1 + 1e-6) ts.add(+t.toFixed(3)); } }
      else for (let i = 1; i < 48; i++) ts.add(L * i / 48);
      const rise = f.form === 'fp' ? (x, y) => this.roofHeightAt(f, x, y) : (this.roofRise(f) || (() => 0)), inside = (x, y) => pip([x, y], f.form === 'fp' ? (this.roofFacets(f) || { P: f.pts }).P : f.pts);
      const pts = [...ts].sort((a, b) => a - b).map((t) => { const x = w.a[0] + u[0] * t, y = w.a[1] + u[1] * t; return [t / L, Math.max(0, Math.min(H - 1, inside(x, y) ? rise(x, y) : 0))]; });
      return pts.some((q) => q[1] > 0.5) ? pts : null;
    },
    effProf(w) { const rt = this.wallRoofTop(w), rb = this.wallRoofBase(w); if (!rt && !rb) return w.prof || null; const H = (() => { const z = this.wallZ(w); return z.z1 - z.z0; })(); return { top: rt || (w.prof ? w.prof.top : [[0, H], [1, H]]), bot: rb || (w.prof ? w.prof.bot : [[0, 0], [1, 0]]), roof: true }; },
    wallPieces(w) { const P = this.effProf(w), r = this._wallPiecesRaw(w); return this._cutWallCuts(w, this._cutShafts(P && this.length(w) > 1 ? this._profPieces(w, r, P) : r)); },
    profEval(pts, f) {
      const n = pts.length; if (!n) return 0; if (f <= pts[0][0]) return pts[0][1]; if (f >= pts[n - 1][0]) return pts[n - 1][1];
      for (let i = 0; i + 1 < n; i++) { const a = pts[i], b = pts[i + 1]; if (f >= a[0] && f <= b[0] && b[0] - a[0] > 1e-9) return a[1] + (b[1] - a[1]) * (f - a[0]) / (b[0] - a[0]); }
      return pts[n - 1][1];
    },
    wallProfileDefault(w) { const H = this.wallH(w); return { top: [[0, H], [1, H]], bot: [[0, 0], [1, 0]] }; },
    setWallProfile(id, prof) {
      const w = this.wall(id); if (!w) return false; if (!prof) { delete w.prof; return true; }
      const cl = (a) => a.map((q) => [Math.max(0, Math.min(1, q[0])), q[1]]).sort((x, y) => x[0] - y[0]);
      const P = { top: cl(prof.top), bot: cl(prof.bot) }; if (P.top.length < 2 || P.bot.length < 2) return false;
      for (const a of [P.top, P.bot]) { a[0][0] = 0; a[a.length - 1][0] = 1; }
      const H = this.wallH(w), flat = (a, z) => a.every((q) => Math.abs(q[1] - z) < 0.5);
      if (flat(P.top, H) && flat(P.bot, 0)) delete w.prof; else w.prof = P; return true;
    },
    profBreaks(P) { const s = new Set([0, 1]); for (const a of [P.top, P.bot]) for (const q of a) s.add(+q[0].toFixed(9)); return [...s].sort((x, y) => x - y); },
    profValid(P) { const br = this.profBreaks(P), e = 1e-7; for (let i = 0; i + 1 < br.length; i++) { if (br[i + 1] - br[i] < 1e-9) continue; for (const [f, d] of [[br[i] + e, 0], [br[i + 1] - e, 1]]) if (this.profEval(P.top, f) < this.profEval(P.bot, f) - 0.5) return false; } return true; },
    profArea(w) {
      const P = this.effProf(w), L = this.length(w), br = this.profBreaks(P), e = 1e-7; let a = 0;
      for (let i = 0; i + 1 < br.length; i++) { const f0 = br[i], f1 = br[i + 1]; if (f1 - f0 < 1e-9) continue; const h0 = Math.max(0, this.profEval(P.top, f0 + e) - this.profEval(P.bot, f0 + e)), h1 = Math.max(0, this.profEval(P.top, f1 - e) - this.profEval(P.bot, f1 - e)); a += (h0 + h1) / 2 * (f1 - f0) * L; }
      return a;
    },
    _profPieces(w, base, PP) {
      const P = PP || w.prof, L = this.length(w), zw = this.wallZ(w), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], pr = (p) => (p[0] - w.a[0]) * u[0] + (p[1] - w.a[1]) * u[1], e = 1e-7;
      const at = (p0, p1, t) => { const t0 = pr(p0), t1 = pr(p1); t = Math.max(Math.min(t0, t1), Math.min(Math.max(t0, t1), t)); const f = (t - t0) / ((t1 - t0) || 1); return [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f]; };
      let zmax = 0, zmin = 0; for (const q of P.top) zmax = Math.max(zmax, q[1]); for (const q of P.bot) zmin = Math.min(zmin, q[1]); const out = [];
      for (const q of base) {
        const qz0 = q.z0 <= zw.z0 + 0.5 ? zw.z0 + zmin : q.z0, qz1 = q.z1 >= zw.z1 - 0.5 ? zw.z0 + zmax : q.z1, Q = q.poly, ts = Q.map(pr), tmin = Math.min(...ts), tmax = Math.max(...ts), br = [tmin, tmax];
        for (const a of [P.top, P.bot]) for (const v of a) { const t = v[0] * L; if (t > tmin + 0.5 && t < tmax - 0.5) br.push(t); } br.sort((x, y) => x - y);
        for (let i = 0; i + 1 < br.length; i++) {
          const ta = br[i], tb = br[i + 1]; if (tb - ta < 0.5) continue; const fa = Math.min(1, Math.max(0, ta / L)), fb = Math.min(1, Math.max(0, tb / L));
          let T0 = Math.min(qz1, zw.z0 + this.profEval(P.top, fa + e)), T1 = Math.min(qz1, zw.z0 + this.profEval(P.top, fb - e)), B0 = Math.max(qz0, zw.z0 + this.profEval(P.bot, fa + e)), B1 = Math.max(qz0, zw.z0 + this.profEval(P.bot, fb - e));
          if (T0 - B0 <= 0.5 && T1 - B1 <= 0.5) continue; T0 = Math.max(T0, B0); T1 = Math.max(T1, B1);
          const poly = [at(Q[0], Q[1], ta), at(Q[0], Q[1], tb), at(Q[3], Q[2], tb), at(Q[3], Q[2], ta)], pc = { poly, z0: Math.min(B0, B1), z1: Math.max(T0, T1) };
          if (Math.abs(T0 - T1) > 0.5 || Math.abs(B0 - B1) > 0.5 || (P.roof && q.z1 >= zw.z1 - 0.5)) { pc.ta = ta; pc.tb = tb; pc.zt = [T0, T1]; pc.zb = [B0, B1]; } else { pc.z0 = B0; pc.z1 = T0; }
          out.push(pc);
        }
      }
      return out;
    },
    /* như wallPieces nhưng các mảnh có đỉnh/đáy xiên được chia thành các dải nhỏ (≈100 mm) để bản vẽ 2D (mặt đứng, mặt cắt) hiện đúng hình */
    wallPiecesFine(w) {
      const out = [], rf = this.wallRoofFn(w); for (const q of this.wallPieces(w)) {
        if (!q.zt) { out.push(q); continue; } const n = Math.max(1, Math.min(60, Math.ceil((q.tb - q.ta) / 100))), P = q.poly, lp = (a, b, s) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
        if (rf) { const zw0 = this.wallZ(w).z0, m = Math.max(1, Math.min(8, Math.ceil(Math.hypot(P[0][0] - P[3][0], P[0][1] - P[3][1]) / 40)));
          for (let k = 0; k < n; k++) { const s0 = k / n, s1 = (k + 1) / n, A0 = lp(P[0], P[1], s0), A1 = lp(P[0], P[1], s1), B0 = lp(P[3], P[2], s0), B1 = lp(P[3], P[2], s1);
            for (let j = 0; j < m; j++) { const r0 = j / m, r1 = (j + 1) / m, poly = [lp(A0, B0, r0), lp(A1, B1, r0), lp(A1, B1, r1), lp(A0, B0, r1)], cx = (poly[0][0] + poly[2][0]) / 2, cy = (poly[0][1] + poly[2][1]) / 2, b0 = q.zb[0] + (q.zb[1] - q.zb[0]) * (s0 + s1) / 2; out.push({ poly, z0: b0, z1: Math.max(b0 + 1, zw0 + rf(cx, cy)) }); } }
          continue; }
        for (let k = 0; k < n; k++) { const s0 = k / n, s1 = (k + 1) / n, t0 = q.zt[0] + (q.zt[1] - q.zt[0]) * s0, t1 = q.zt[0] + (q.zt[1] - q.zt[0]) * s1, b0 = q.zb[0] + (q.zb[1] - q.zb[0]) * s0, b1 = q.zb[0] + (q.zb[1] - q.zb[0]) * s1; out.push({ poly: [lp(P[0], P[1], s0), lp(P[0], P[1], s1), lp(P[3], P[2], s1), lp(P[3], P[2], s0)], z0: Math.min(b0, b1), z1: Math.max(t0, t1) }); }
      }
      return out;
    },
    /* mảnh tường cong sau khi khoét cửa: cắt theo góc (đường cắt hướng tâm), mỗi mảnh = cung trái + cung phải đảo chiều */
    _arcPieces(w, slabs, ops) {
      const F = this.arcFaces(w), L = this.length(w), out = [], zw = this.wallZ(w); if (!F) return slabs.map((s) => ({ poly: s.poly, z0: s.z0, z1: s.z1 }));
      const AE = this.arcEnds(w), sub = (f0, f1) => this._arcSub(F, f0, f1, AE, slabs.ua, slabs.ub);
      for (const sl of slabs) {
        const br = [0, 1]; for (const o of ops) br.push(Math.max(0, Math.min(1, (o.t - o.w / 2) / L)), Math.max(0, Math.min(1, (o.t + o.w / 2) / L))); br.sort((a, b) => a - b);
        for (let i = 0; i + 1 < br.length; i++) {
          const fa = br[i], fb = br[i + 1]; if ((fb - fa) * L < 0.5) continue; const mid = (fa + fb) / 2 * L, op = ops.find((o) => mid > o.t - o.w / 2 && mid < o.t + o.w / 2), poly = sub(fa, fb);
          if (!op) { out.push({ poly, z0: sl.z0, z1: sl.z1, fa, fb }); continue; }
          const oz0 = zw.z0 + op.sill, oz1 = oz0 + op.h;
          if (Math.min(sl.z1, oz0) - sl.z0 > 0.5) out.push({ poly, z0: sl.z0, z1: Math.min(sl.z1, oz0), fa, fb });
          if (sl.z1 - Math.max(sl.z0, oz1) > 0.5) out.push({ poly, z0: Math.max(sl.z0, oz1), z1: sl.z1, fa, fb });
        }
      }
      return out;
    },
    _arcSub(F, f0, f1, E, ua, ub) { const eA = E && ua !== false && f0 <= 1e-9, eB = E && ub !== false && f1 >= 1 - 1e-9, lf0 = eA ? E.l0 : f0, rf0 = eA ? E.r0 : f0, lf1 = eB ? E.l1 : f1, rf1 = eB ? E.r1 : f1, n = Math.max(1, Math.ceil(Math.abs(F.sw) * (f1 - f0) / (Math.PI / 90))), P = [], Q = []; for (let i = 0; i <= n; i++) { const k = i / n; P.push(this.arcPt(F, F.rl, lf0 + (lf1 - lf0) * k)); Q.push(this.arcPt(F, F.rr, rf0 + (rf1 - rf0) * k)); } return P.concat(Q.reverse()); },
    /* lỗ vẽ tự do trên tường cong: cắt theo dải góc hẹp, mỗi dải trừ khoảng z của lỗ (mặt cắt đứng của đa giác); dải liền kề cùng kết quả được gộp lại. Mặt cắt xiên → bậc thang (~100 mm) */
    _cutArcCuts(w, pieces, cuts) {
      const F = this.arcFaces(w), L = this.length(w), zw = this.wallZ(w); if (!F || L < 1) return pieces; let cur = pieces.map((q) => Object.assign({ fa: 0, fb: 1 }, q));
      for (const c of cuts) {
        const P = this.cutPts(c).map((p) => [p[0], zw.z0 + p[1]]), tmin = Math.min(...P.map((p) => p[0])), tmax = Math.max(...P.map((p) => p[0])), out = [];
        const ivs = (t) => { const xs = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[0] <= t) !== (b[0] <= t)) xs.push(a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0])); } xs.sort((x, y) => x - y); const r = []; for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.5) r.push([xs[i], xs[i + 1]]); return r; };
        for (const q of cur) {
          const ta = q.fa * L, tb = q.fb * L; if (tb <= tmin + 0.01 || ta >= tmax - 0.01) { out.push(q); continue; }
          const br = [ta, tb]; for (const p of P) if (p[0] > ta + 0.01 && p[0] < tb - 0.01) br.push(p[0]); const lo0 = Math.max(ta, tmin), hi0 = Math.min(tb, tmax); for (let t = lo0 + 100; t < hi0 - 1; t += 40) br.push(t); br.sort((x, y) => x - y);
          const strips = []; for (let i = 0; i + 1 < br.length; i++) { const a = br[i], b = br[i + 1]; if (b - a < 0.01) continue; const mid = (a + b) / 2, rem = []; let z = q.z0; const iv = mid > tmin && mid < tmax ? ivs(mid) : [];
            for (const [x0, x1] of iv) { if (x0 > z + 0.5) rem.push([z, Math.min(x0, q.z1)]); z = Math.max(z, x1); } if (q.z1 > z + 0.5) rem.push([z, q.z1]); const key = rem.map((r) => r[0].toFixed(0) + ':' + r[1].toFixed(0)).join('|');
            const last = strips[strips.length - 1]; if (last && last.key === key && Math.abs(last.b - a) < 0.02) last.b = b; else strips.push({ a, b, rem: rem.filter((r) => r[1] - r[0] > 0.5), key }); }
          for (const st of strips) for (const [z0, z1] of st.rem) out.push({ poly: this._arcSub(F, st.a / L, st.b / L), z0, z1, fa: st.a / L, fb: st.b / L });
        }
        cur = out;
      }
      return cur;
    },
    _wallPiecesRaw(w) {
      const slabs = this.wallSlabs(w), ops = this.openingsOf(w.id); if (w.bulge) return this._arcPieces(w, slabs, ops); if (!ops.length) return slabs.map((s) => ({ poly: s.poly, z0: s.z0, z1: s.z1 }));
      const L = this.length(w), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], pr = (p) => (p[0] - w.a[0]) * u[0] + (p[1] - w.a[1]) * u[1], zw = this.wallZ(w), out = [];
      const at = (p0, p1, t) => { const t0 = pr(p0), t1 = pr(p1); t = Math.max(Math.min(t0, t1), Math.min(Math.max(t0, t1), t)); const f = (t - t0) / ((t1 - t0) || 1); return [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f]; };
      for (const sl of slabs) {
        const P = sl.poly, ts = P.map(pr), tmin = Math.min(...ts), tmax = Math.max(...ts), br = [tmin, tmax];
        for (const o of ops) br.push(Math.max(tmin, Math.min(tmax, o.t - o.w / 2)), Math.max(tmin, Math.min(tmax, o.t + o.w / 2)));
        br.sort((a, b) => a - b);
        for (let i = 0; i + 1 < br.length; i++) {
          const ta = br[i], tb = br[i + 1]; if (tb - ta < 0.5) continue; const mid = (ta + tb) / 2, op = ops.find((o) => mid > o.t - o.w / 2 && mid < o.t + o.w / 2);
          const poly = [at(P[0], P[1], ta), at(P[0], P[1], tb), at(P[3], P[2], tb), at(P[3], P[2], ta)];
          if (!op) { out.push({ poly, z0: sl.z0, z1: sl.z1 }); continue; }
          const oz0 = zw.z0 + op.sill, oz1 = oz0 + op.h;
          if (Math.min(sl.z1, oz0) - sl.z0 > 0.5) out.push({ poly, z0: sl.z0, z1: Math.min(sl.z1, oz0) });
          if (sl.z1 - Math.max(sl.z0, oz1) > 0.5) out.push({ poly, z0: Math.max(sl.z0, oz1), z1: sl.z1 });
        }
      }
      return out;
    },
    /* hình học cửa trong mặt bằng: tâm, hướng tường u, pháp tuyến n, bề rộng, bề dày tường */
    openingGeom(o) {
      const w = this.wall(o.wall); if (!w) return null;
      if (w.bulge) { /* tường cong: tâm cửa trên cung (theo chiều dài cung t), hướng u = tiếp tuyến tại đó; khung cửa là hộp thẳng tiếp tuyến với cung */
        const F = this.arcFaces(w); if (!F) return null; const L = this.length(w), f = o.t / L, AT = this.arcAt(F, f), u = AT.u, n = [-u[1], u[0]], { eL, eR } = this.edges(w), c = AT.p, z0 = this.wallZ(w).z0 + o.sill;
        return { c, u, n, eL, eR, p0: [c[0] - u[0] * o.w / 2, c[1] - u[1] * o.w / 2], p1: [c[0] + u[0] * o.w / 2, c[1] + u[1] * o.w / 2], z0, z1: z0 + o.h, arc: F, f0: (o.t - o.w / 2) / L, f1: (o.t + o.w / 2) / L, sag: F.ell ? 0 : F.r - Math.sqrt(Math.max(0, F.r * F.r - o.w * o.w / 4)) };
      }
      const L = this.length(w), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], { eL, eR } = this.edges(w), c = [w.a[0] + u[0] * o.t, w.a[1] + u[1] * o.t], z0 = this.wallZ(w).z0 + o.sill;
      return { c, u, n, eL, eR, p0: [c[0] - u[0] * o.w / 2, c[1] - u[1] * o.w / 2], p1: [c[0] + u[0] * o.w / 2, c[1] + u[1] * o.w / 2], z0, z1: z0 + o.h };
    },
    /* ----- sàn ----- */
    floor(id) { return this.floors.find((f) => f.id === id); },
    /* khoảng cao dùng để xét View Range trong mặt bằng: mái dốc tính cả phần dốc cao lên trên */
    floorZv(f) { const z = this.floorZ(f); if (f.sub === 'roof' && f.form === 'fp') { const F = this.roofFacets(f); if (F && F.facets) { let hm = 0; for (const fc of F.facets) for (const q of fc.poly) hm = Math.max(hm, this.roofHeightAt(f, q[0], q[1])); return { z0: z.z0, z1: z.z1 + hm }; } } return z; },
    floorZ(f) { const z1 = this.level(f.base).elev + (f.off || 0); return { z0: z1 - f.thick, z1 }; },
    /* diện tích sàn/mái/trần NET (trừ phần shaft khoét xuyên qua) — như Revit */
    floorGross(f) { return Math.abs(shoelace(f.pts)); },
    floorHoleArea(f) { let a = 0; for (const h of this.holesFor(f)) for (const tri of triangulate(h)) a += Math.abs(shoelace(clipConvex(f.pts, tri))); return Math.min(a, this.floorGross(f)); },
    floorArea(f) { return this.floorGross(f) - this.floorHoleArea(f); },
    /* mái theo chu vi (dốc): diện tích mặt dốc và thể tích = (mặt dốc − phần lỗ mở/shaft) × dày; lỗ cắt xuyên theo phương đứng nên diện tích mặt dốc bị trừ = diện tích lỗ trên mặt bằng × hệ số dốc */
    roofNet(f) { const F = this.roofFacets(f); if (!F || !F.facets) { const a = this.floorArea(f); return { area: a, vol: a * f.thick }; } const hs = this.holesFor(f); let gross = 0, hole = 0;
      for (const fc of F.facets) { const k = Math.sqrt(1 + ((fc.pl && fc.pl.t) || 0) ** 2); gross += this.polyArea(fc.poly) * k; for (const h of hs) for (const tri of triangulate(h)) hole += Math.abs(shoelace(clipConvex(fc.poly, tri))) * k; }
      hole = Math.min(hole, gross); return { area: gross - hole, vol: (gross - hole) * f.thick }; },
    addFloor(pts, props) {
      if (!pts || pts.length < 3 || Math.abs(shoelace(pts)) < 1) return null; const f = Object.assign({ id: ++this.eseq.floor, pts: pts.map((p) => [p[0], p[1]]), base: this.levels[0].id, off: 0, thick: 150, color: '#8f9db3', mark: '' }, props || {}); f.id = this.eseq.floor; this.floors.push(f); return f;
    },
    /* đường lưới trần (kiểu Compound): quét đa giác theo các đường x = x0 + k·gx và y = y0 + k·gy; trả mảng đoạn [[x1,y1],[x2,y2]] */
    ceilGridLines(f) {
      const T = CEIL_TYPES.find((t) => t.id === f.cty); if (!T || !T.grid || !f.pts || f.pts.length < 3) return []; const P = f.pts, out = [], xs = P.map((q) => q[0]), ys = P.map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
      for (const ax of [0, 1]) { const g = T.grid[ax], lo = ax ? y0 : x0, hi = Math.max(...(ax ? ys : xs)), o = 1 - ax; for (let c = lo + g; c < hi - 1e-6 && out.length < 20000; c += g) { const hit = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[ax] <= c) !== (b[ax] <= c)) hit.push(a[o] + (b[o] - a[o]) * (c - a[ax]) / (b[ax] - a[ax])); } hit.sort((u, v) => u - v); for (let k = 0; k + 1 < hit.length; k += 2) out.push(ax ? [[hit[k], c], [hit[k + 1], c]] : [[c, hit[k]], [c, hit[k + 1]]]); } }
      return out;
    },
    setFloor(id, p) { const f = this.floor(id); if (!f) return false; if (p.cty !== undefined) { const T = CEIL_TYPES.find((t) => t.id === p.cty); if (!T) return false; f.cty = T.id; f.thick = T.thick; f.color = T.color; } if (p.thick !== undefined) { if (!(+p.thick > 0)) return false; f.thick = +p.thick; } if (p.off !== undefined) f.off = +p.off || 0; if (p.base !== undefined) f.base = this.level(+p.base).id; if (p.color) f.color = p.color; if (p.mark !== undefined) f.mark = String(p.mark); if (p.form !== undefined) f.form = p.form; if (p.slope !== undefined) f.slope = Math.max(0, +p.slope || 0); if (p.dir !== undefined) f.dir = +p.dir || 0; return applyExtra(f, p, ['comments', 'phase', 'phaseDem', 'room', 'struct', 'fn', 'mat']); },
    removeFloor(id) { const n = this.floors.length; this.floors = this.floors.filter((f) => f.id !== id); return n !== this.floors.length; },
    /* chu vi khép kín theo các tường đã chọn (nối đầu-cuối): trả về mảng điểm hoặc null */
    loopFromWalls(ids) {
      const ws = ids.map((i) => this.wall(i)).filter(Boolean); if (ws.length < 3) return null; const left = ws.slice(), first = left.shift(), pts = [first.a.slice(), first.b.slice()];
      while (left.length) { const last = pts[pts.length - 1], k = left.findIndex((w) => same(w.a, last) || same(w.b, last)); if (k < 0) return null; const w = left.splice(k, 1)[0]; pts.push((same(w.a, last) ? w.b : w.a).slice()); }
      if (!same(pts[0], pts[pts.length - 1])) return null; pts.pop(); return pts.length >= 3 ? pts : null;
    },
    /* ----- cột ----- */
    column(id) { return this.columns.find((c) => c.id === id); },
    columnZ(c) { const z0 = this.level(c.base).elev + (c.baseOff || 0); return { z0, z1: c.top === 'unc' || !c.top ? z0 + c.h : this.level(c.top).elev + (c.topOff || 0) }; },
    columnPolygon(c) {
      const cx = c.p[0], cy = c.p[1], r = (c.rot || 0) * Math.PI / 180, ca = Math.cos(r), sa = Math.sin(r);
      if (c.shape === 'round') { const out = [], R = c.w / 2; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; out.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); } return out; }
      return [[-c.w / 2, -c.d / 2], [c.w / 2, -c.d / 2], [c.w / 2, c.d / 2], [-c.w / 2, c.d / 2]].map(([x, y]) => [cx + x * ca - y * sa, cy + x * sa + y * ca]);
    },
    addColumn(p, props) { const c = Object.assign({ id: 0, p: [p[0], p[1]], w: 400, d: 400, shape: 'rect', rot: 0, base: this.levels[0].id, baseOff: 0, top: 'unc', topOff: 0, h: 3000, color: '#b9a98f', mark: '' }, props || {}); c.id = ++this.eseq.col; this.columns.push(c); return c; },
    setColumn(id, p) {
      const c = this.column(id); if (!c) return false; for (const k of ['w', 'd', 'h']) if (p[k] !== undefined) { if (!(+p[k] > 0)) return false; c[k] = +p[k]; }
      for (const k of ['baseOff', 'topOff', 'rot']) if (p[k] !== undefined) c[k] = +p[k] || 0; if (p.base !== undefined) c.base = this.level(+p.base).id; if (p.top !== undefined) c.top = p.top === 'unc' ? 'unc' : this.level(+p.top).id;
      if (p.shape) c.shape = p.shape === 'round' ? 'round' : 'rect'; if (p.px !== undefined) c.p[0] = +p.px; if (p.py !== undefined) c.p[1] = +p.py; if (p.color) c.color = p.color; if (p.mark !== undefined) c.mark = String(p.mark); return applyExtra(c, p, ['comments', 'phase', 'phaseDem', 'struct', 'mat']);
    },
    removeColumn(id) { const n = this.columns.length; this.columns = this.columns.filter((c) => c.id !== id); return n !== this.columns.length; },
  });
  Object.assign(BimDoc.prototype, {
    section(id) { return this.sections.find((s) => s.id === id); },
    nextSectionName() { let n = 1; const used = new Set(this.sections.map((s) => s.name)); while (used.has('Section ' + n)) n++; return 'Section ' + n; },
    addSection(a, b, o) { if (dist(a, b) < 100) return null; o = o || {}; const s = { id: ++this.eseq.sec, name: o.name || this.nextSectionName(), a: a.slice(), b: b.slice(), depth: o.depth || 10000, flip: !!o.flip }; this.sections.push(s); return s; },
    setSection(id, p) {
      const s = this.section(id); if (!s) return false;
      if (p.name !== undefined) { const n = String(p.name).trim(); if (!n || this.sections.some((x) => x.id !== id && x.name === n)) return false; s.name = n; }
      if (p.depth !== undefined) { const v = +p.depth; if (!(v >= 100)) return false; s.depth = v; }
      if (p.flip !== undefined) s.flip = p.flip === true || String(p.flip) === '1' || String(p.flip) === 'true';
      if (p.a) s.a = p.a.slice(); if (p.b) s.b = p.b.slice(); return true;
    },
    /* dim trong mặt cắt: {id,k:'v'|'h',a:[u,z],b:[u,z],p} — chỉ thuộc section này */
    addSectionDim(sid, o) { const s = this.section(sid); if (!s || !o || !o.a || !o.b || !Number.isFinite(o.p) || (o.k !== 'v' && o.k !== 'h')) return null; s.dims = s.dims || []; const d = { id: (s.dimSeq = (s.dimSeq || 0) + 1), k: o.k, a: o.a.slice(), b: o.b.slice(), p: o.p }; if (Math.abs(o.k === 'v' ? d.a[1] - d.b[1] : d.a[0] - d.b[0]) < 1) { s.dimSeq--; return null; } s.dims.push(d); return d; },
    removeSectionDim(sid, did) { const s = this.section(sid); if (!s || !s.dims) return false; const n = s.dims.length; s.dims = s.dims.filter((d) => d.id !== did); return s.dims.length !== n; },
    /* dim trong mặt đứng (view: front/back/left/right); a,b = [u,z] trong mặt phẳng nhìn */
    addElevDim(view, o) { if (!['front', 'back', 'left', 'right'].includes(view) || !o || !o.a || !o.b || !Number.isFinite(o.p) || (o.k !== 'v' && o.k !== 'h')) return null; if (Math.abs(o.k === 'v' ? o.a[1] - o.b[1] : o.a[0] - o.b[0]) < 1) return null; this.edims = this.edims || {}; const L = (this.edims[view] = this.edims[view] || []), d = { id: (this.edSeq = (this.edSeq || 0) + 1), k: o.k, a: o.a.slice(), b: o.b.slice(), p: o.p }; L.push(d); return d; },
    removeElevDim(view, id) { const L = this.edims && this.edims[view]; if (!L) return false; const n = L.length; this.edims[view] = L.filter((d) => d.id !== id); return this.edims[view].length !== n; },
    /* dời đường dim (p) hoặc đặt chữ thay thế (txt) cho dim mặt cắt / mặt đứng */
    setViewDim(kind, key, id, patch) { const L = kind === 'sec' ? (this.section(key) || {}).dims : this.edims && this.edims[key], d = (L || []).find((x) => x.id === id); if (!d) return false; if (Number.isFinite(patch.p)) d.p = patch.p; if (patch.txt !== undefined) { if (patch.txt === '') delete d.txt; else d.txt = String(patch.txt); } return true; },
    removeSection(id) { const i = this.sections.findIndex((s) => s.id === id); if (i < 0) return false; this.sections.splice(i, 1); for (const sh of this.sheets) sh.views = sh.views.filter((v) => v.view !== 'sec:' + id); delete this.viewProps['sec:' + id]; return true; }
  });
  /* thông số chung kiểu Revit: kiểm tra giá trị theo kiểu khai báo, trả về false nếu sai */
  const MAT = { 'Concrete': '#b9a98f', 'Steel': '#7f8a99', 'Wood': '#a9743f', 'Brick': '#c97b5a', 'Granite': '#8d8d93', 'Glass': '#8fb8d8' };
  const EXTRA = { comments: 's', fire: 's', frame: 's', phase: ['new', 'exist'], phaseDem: ['none', 'new', 'exist'], room: 'b', struct: 'b', story: 'b', fn: ['int', 'ext'], glaze: 'n', mat: Object.keys(MAT) };
  function applyExtra(e, p, keys) {
    for (const k of keys) {
      if (p[k] === undefined) continue; const sp = EXTRA[k], v = p[k];
      if (sp === 's') e[k] = String(v); else if (sp === 'b') e[k] = v === true || v === 'true' || v === 1 || v === '1' || v === 'on';
      else if (sp === 'n') { const n = +v; if (!(n >= 0.05 && n <= 1)) return false; e[k] = n; }
      else if (Array.isArray(sp)) { if (!sp.includes(v)) return false; e[k] = v; if (k === 'mat') e.color = MAT[v]; }
    }
    return true;
  }
  /* ---- Type (kiểu) kiểu Revit: thông số Type dùng chung cho mọi instance cùng kiểu ---- */
  const TYPE_KEYS = { door: ['w', 'h', 'color', 'frame', 'fire'], window: ['w', 'h', 'color', 'frame', 'glaze'], column: ['shape', 'w', 'd', 'mat'], floor: ['thick', 'mat', 'fn'] };
  const CEIL_TYPES = [{ id: 'plain', name: 'Basic Ceiling: Plain gypsum 20 mm', thick: 20, grid: null, color: '#e9e6df' }, { id: 'g600', name: 'Compound Ceiling: 600 x 600 acoustic tile grid', thick: 15, grid: [600, 600], color: '#f1efe9' }, { id: 'g1200', name: 'Compound Ceiling: 1200 x 600 acoustic tile grid', thick: 15, grid: [1200, 600], color: '#f1efe9' }];
  const TYPE_LABEL = { door: 'Door', window: 'Window', column: 'Column', floor: 'Floor' };
  function defaultTypes() {
    const T = (id, name, p) => ({ id, name, p });
    return {
      door: [T(1, 'Single door 900 × 2100', { w: 900, h: 2100, color: '#8a6a4a', frame: '', fire: '' }), T(2, 'Single door 800 × 2000', { w: 800, h: 2000, color: '#8a6a4a', frame: '', fire: '' }), T(3, 'Double door 1500 × 2100', { w: 1500, h: 2100, color: '#8a6a4a', frame: '', fire: '' })],
      window: [T(1, 'Window 1200 × 1200', { w: 1200, h: 1200, color: '#8fb8d8', frame: '', glaze: 0.5 }), T(2, 'Window 1500 × 1500', { w: 1500, h: 1500, color: '#8fb8d8', frame: '', glaze: 0.5 }), T(3, 'Long window 1800 × 600', { w: 1800, h: 600, color: '#8fb8d8', frame: '', glaze: 0.5 })],
      column: [T(1, 'Rectangular column 400 × 400', { shape: 'rect', w: 400, d: 400, mat: 'Concrete' }), T(2, 'Rectangular column 300 × 600', { shape: 'rect', w: 300, d: 600, mat: 'Concrete' }), T(3, 'Round column Ø400', { shape: 'round', w: 400, d: 400, mat: 'Concrete' })],
      floor: [T(1, 'Concrete slab 150', { thick: 150, mat: 'Concrete', fn: 'int' }), T(2, 'Concrete slab 200', { thick: 200, mat: 'Concrete', fn: 'int' }), T(3, 'Tile floor 100', { thick: 100, mat: 'Brick', fn: 'int' })]
    };
  }
  const FIELD_OF = { door: 'openings', window: 'openings', column: 'columns', floor: 'floors' };
  Object.assign(BimDoc.prototype, {
    typesOf(cat) { return this.types[cat] || []; },
    typeOf(cat, id) { return this.typesOf(cat).find((t) => t.id === id) || null; },
    instancesOf(cat) { const a = this[FIELD_OF[cat]] || []; return cat === 'door' || cat === 'window' ? a.filter((o) => o.kind === cat) : a; },
    typeUse(cat, id) { return this.instancesOf(cat).filter((e) => e.type === id).length; },
    /* thuộc tính (đã quy đổi màu theo vật liệu) cần ghi vào instance khi dùng type này */
    typeProps(cat, id) {
      const t = this.typeOf(cat, id); if (!t) return {}; const p = Object.assign({}, t.p); if (p.mat && MAT[p.mat] && cat !== 'door' && cat !== 'window') p.color = MAT[p.mat]; p.type = t.id; return p;
    },
    _validTypeP(cat, p) {
      for (const k of ['w', 'h', 'd', 'thick']) if (p[k] !== undefined && !(+p[k] > 0)) return false;
      if (p.glaze !== undefined && !(+p.glaze >= 0.05 && +p.glaze <= 1)) return false; if (p.mat !== undefined && p.mat !== '' && !MAT[p.mat]) return false;
      if (p.shape !== undefined && p.shape !== 'rect' && p.shape !== 'round') return false; if (p.fn !== undefined && p.fn !== 'int' && p.fn !== 'ext') return false; return true;
    },
    _cleanTypeP(cat, p) { const o = {}; for (const k of TYPE_KEYS[cat]) if (p[k] !== undefined) o[k] = ['w', 'h', 'd', 'thick', 'glaze'].includes(k) ? +p[k] : String(p[k]); return o; },
    addType(cat, name, fromId) {
      if (!TYPE_KEYS[cat]) return null; name = String(name || '').trim(); if (!name || this.typesOf(cat).some((t) => t.name === name)) return null;
      const src = this.typeOf(cat, fromId) || this.typesOf(cat)[0], t = { id: this.typesOf(cat).reduce((m, x) => Math.max(m, x.id), 0) + 1, name, p: Object.assign({}, src ? src.p : {}) }; this.types[cat].push(t); return t;
    },
    renameType(cat, id, name) { const t = this.typeOf(cat, id); name = String(name || '').trim(); if (!t || !name || this.typesOf(cat).some((x) => x.id !== id && x.name === name)) return false; t.name = name; return true; },
    removeType(cat, id) { if (!this.typeOf(cat, id) || this.typesOf(cat).length <= 1 || this.typeUse(cat, id)) return false; this.types[cat] = this.types[cat].filter((t) => t.id !== id); return true; },
    /* sửa thông số Type → cập nhật mọi instance; cửa phải còn vừa tường, nếu không thì không đổi gì */
    setTypeParams(cat, id, patch) {
      const t = this.typeOf(cat, id); if (!t) return false; const clean = this._cleanTypeP(cat, patch); if (!this._validTypeP(cat, clean)) return false;
      const np = Object.assign({}, t.p, clean), ins = this.instancesOf(cat).filter((e) => e.type === id);
      if (cat === 'door' || cat === 'window') for (const o of ins) { const n = Object.assign({}, o, { w: np.w, h: np.h }); if (!this._openFits(n, Math.max(n.w / 2, Math.min(this.length(this.wall(o.wall)) - n.w / 2, o.t)), o.id)) return false; }
      t.p = np; const pr = this.typeProps(cat, id); delete pr.type;
      for (const e of ins) { Object.assign(e, pr); if (cat === 'door' || cat === 'window') { const L = this.length(this.wall(e.wall)); e.t = Math.max(e.w / 2, Math.min(L - e.w / 2, e.t)); } }
      return true;
    },
    /* đổi kiểu của một instance (Type Selector) */
    setElemType(cat, elem, id) {
      if (!this.typeOf(cat, id)) return false; const pr = this.typeProps(cat, id);
      if (cat === 'door' || cat === 'window') { const n = Object.assign({}, elem, pr), L = this.length(this.wall(elem.wall)); n.t = Math.max(n.w / 2, Math.min(L - n.w / 2, elem.t)); if (!this._openFits(n, n.t, elem.id)) return false; Object.assign(elem, pr, { t: n.t }); return true; }
      Object.assign(elem, pr); return true;
    }
  });
  Object.assign(BimDoc.prototype, {
    /* sàn gắn với tường (bound): biên sàn tự theo tường khi tường dời */
    /* cầu thang thẳng một vế: từ a (chân) đến b (đỉnh vế), rộng w */
    stair(id) { return this.stairs.find((s) => s.id === id); },
    addStair(a, b, props) {
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 300) return null; this.eseq.stair = (this.eseq.stair || 0) + 1;
      const s = Object.assign({ id: this.eseq.stair, a: [a[0], a[1]], b: [b[0], b[1]], w: 1100, base: this.levels[0].id, baseOff: 0, top: 'unc', h: 3000, riser: 170, color: '#c9b79c', mark: '' }, props || {}); s.id = this.eseq.stair; this.stairs.push(s); return s;
    },
    setStair(id, p) {
      const s = this.stair(id); if (!s) return false;
      for (const k of ['w', 'h', 'riser']) if (p[k] !== undefined) { if (!(+p[k] > 0)) return false; s[k] = +p[k]; }
      if (p.form !== undefined) s.form = p.form; if (p.flip !== undefined) s.flip = !!+p.flip; if (p.base !== undefined) s.base = this.level(+p.base).id; if (p.top !== undefined) s.top = p.top === 'unc' ? 'unc' : this.level(+p.top).id; if (p.baseOff !== undefined) s.baseOff = +p.baseOff || 0; if (p.color) s.color = p.color; if (p.mark !== undefined) s.mark = String(p.mark);
      return applyExtra(s, p, ['comments', 'phase', 'phaseDem', 'room', 'struct', 'fn', 'mat']);
    },
    removeStair(id) { const n = this.stairs.length; this.stairs = this.stairs.filter((s) => s.id !== id); return n !== this.stairs.length; },
    stairRise(s) { const z0 = this.level(s.base).elev + (s.baseOff || 0); return s.top === 'unc' || !s.top ? s.h : this.level(s.top).elev - z0; },
    stairZ(s) { const z0 = this.level(s.base).elev + (s.baseOff || 0); return { z0, z1: z0 + this.stairRise(s) }; },
    /* hình học cầu thang: form straight | L | U | ramp. steps: các khối {poly,z0,z1}; landing nằm trong steps */
    stairGeom(s) {
      const R = this.stairRise(s), form = s.form || 'straight', n = Math.max(2, Math.round(R / (s.riser || 170))), riser = R / n, dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L = Math.hypot(dx, dy), u = [dx / L, dy / L], sg = s.flip ? -1 : 1, nn = [-u[1] * sg, u[0] * sg], hw = s.w / 2, z0 = this.level(s.base).elev + (s.baseOff || 0);
      const P = (t, o) => [s.a[0] + u[0] * t + nn[0] * o, s.a[1] + u[1] * t + nn[1] * o], steps = [], Q = (t0, t1, o0, o1) => [P(t0, o0), P(t1, o0), P(t1, o1), P(t0, o1)];
      let tread, outline, line = [P(0, 0), P(L, 0)];
      if (form === 'ramp') { tread = L; outline = Q(0, L, -hw, hw); steps.push({ poly: outline, z0: z0 - 150, z1: z0, rise: (px, py) => R * Math.max(0, Math.min(1, ((px - s.a[0]) * u[0] + (py - s.a[1]) * u[1]) / L)), ramp: true }); return { n: 1, riser: R, tread, L, u, n2: nn, steps, outline, P, form, line, R }; }
      if (form === 'straight') {
        tread = L / (n - 1); for (let k = 1; k <= n - 1; k++) steps.push({ poly: Q((k - 1) * tread, k * tread, -hw, hw), z0, z1: z0 + k * riser });
        return { n, riser, tread, L, u, n2: nn, steps, outline: Q(0, L, -hw, hw), P, form, line, R };
      }
      const n1 = Math.max(2, Math.floor(n / 2)), n2 = Math.max(0, n - n1 - 1); tread = L / (n1 - 1); for (let k = 1; k <= n1 - 1; k++) steps.push({ poly: Q((k - 1) * tread, k * tread, -hw, hw), z0, z1: z0 + k * riser });
      const zl = z0 + n1 * riser;
      if (form === 'L') {
        steps.push({ poly: Q(L, L + s.w, -hw, hw), z0, z1: zl, landing: true });
        for (let k = 1; k <= n2; k++) steps.push({ poly: [P(L, hw + (k - 1) * tread), P(L + s.w, hw + (k - 1) * tread), P(L + s.w, hw + k * tread), P(L, hw + k * tread)], z0, z1: zl + k * riser });
        outline = steps.map((x) => x.poly).reduce((a, b) => a.concat(b), []); line = [P(0, 0), P(L + hw, 0), P(L + hw, hw + n2 * tread)];
      } else {
        steps.push({ poly: Q(L, L + s.w, -hw, 3 * hw), z0, z1: zl, landing: true });
        for (let k = 1; k <= n2; k++) steps.push({ poly: [P(L - (k - 1) * tread, hw), P(L - k * tread, hw), P(L - k * tread, 3 * hw), P(L - (k - 1) * tread, 3 * hw)], z0, z1: zl + k * riser });
        outline = steps.map((x) => x.poly).reduce((a, b) => a.concat(b), []); line = [P(0, 0), P(L + hw, 0), P(L + hw, 2 * hw), P(L - n2 * tread, 2 * hw)];
      }
      return { n, riser, tread, L, u, n2: nn, steps, outline, P, form, line, R };
    },
    /* độ dốc mái: trả về hàm (x,y) → mm cộng thêm cho đỉnh/đáy; null nếu mái phẳng */
    /* ===== MÁI THEO CHU VI (Roof by Footprint kiểu Revit): chu vi + độ dốc từng cạnh (Defines slope) hoặc Slope Arrow ===== */
    /* nối các đoạn phác thảo thành vòng khép kín; đầu mút lệch nhau (≤ tol) thì lấy giao điểm hai đường thẳng. Trả {pts, edges:[{def,slope}]} hoặc null */
    roofLoop(lines, tol) {
      tol = tol || 1500; const L = (lines || []).filter((l) => l && l.a && l.b && dist(l.a, l.b) > 1).map((l) => ({ a: l.a.slice(), b: l.b.slice(), def: l.def !== false, slope: l.slope, off: +l.off || 0 })); if (L.length < 3) return null;
      const used = new Array(L.length).fill(false), order = [L[0]]; used[0] = true; let cur = L[0].b;
      for (let n = 1; n < L.length; n++) { let bi = -1, bd = Infinity, flip = false; for (let i = 0; i < L.length; i++) { if (used[i]) continue; const da = dist(cur, L[i].a), db = dist(cur, L[i].b); if (da < bd) { bd = da; bi = i; flip = false; } if (db < bd) { bd = db; bi = i; flip = true; } } if (bi < 0 || bd > tol) return null; used[bi] = true; const l = L[bi]; if (flip) { const t = l.a; l.a = l.b; l.b = t; } order.push(l); cur = l.b; }
      if (dist(cur, order[0].a) > tol) return null; const n = order.length, pts = [];
      for (let i = 0; i < n; i++) { const pr = order[(i + n - 1) % n], cu = order[i], g = dist(pr.b, cu.a); if (g < 1) { pts.push(cu.a.slice()); continue; } const d1 = norm([pr.b[0] - pr.a[0], pr.b[1] - pr.a[1]]), d2 = norm([cu.b[0] - cu.a[0], cu.b[1] - cu.a[1]]), h = lineHit(pr.a, d1, cu.a, d2); pts.push(h && dist(h, pr.b) <= tol * 3 && dist(h, cu.a) <= tol * 3 ? h : [(pr.b[0] + cu.a[0]) / 2, (pr.b[1] + cu.a[1]) / 2]); }
      if (Math.abs(shoelace(pts)) < 1) return null; return { pts, edges: order.map((l) => ({ def: l.def, slope: l.slope, off: l.off })) };
    },
    addRoofFootprint(lines, props) {
      const loop = this.roofLoop(lines, props && props.tol); if (!loop) return null; const o = Object.assign({}, props || {}); delete o.tol; const ds = +o.slope > 0 ? +o.slope : 30; delete o.slope;
      return this.addFloor(loop.pts, Object.assign({ sub: 'roof', thick: 150, off: 0, color: '#b5654a', form: 'fp', slope: ds, edges: loop.edges.map((e) => ({ def: !!e.def, slope: +e.slope > 0 ? +e.slope : ds, off: +e.off || 0 })) }, o));
    },
    /* đổi chu vi/độ dốc của mái đã có (Edit Footprint) */
    setRoofFootprint(id, lines, props) { const f = this.floor(id); if (!f || f.sub !== 'roof') return false; const loop = this.roofLoop(lines); if (!loop) return false; f.pts = loop.pts; f.form = 'fp'; const ds = f.slope > 0 ? f.slope : 30; f.edges = loop.edges.map((e) => ({ def: !!e.def, slope: +e.slope > 0 ? +e.slope : ds, off: +e.off || 0 })); if (props && props.arrow !== undefined) f.arrow = props.arrow; delete f.bound; return true; },
    /* các mặt phẳng dốc của mái theo chu vi: [{poly, tan, e (cạnh định nghĩa), n:[nx,ny] hướng dốc lên}], dùng cho dựng 3D / mặt cắt */
    /* chỉ số cạnh trong f.edges ứng với cạnh thứ i của chu vi đã chuẩn hóa chiều (dùng trong roofFacets) */
    roofEdgeAt(f, i) { const n = f.pts.length; return shoelace(f.pts) > 0 ? i : ((n - 2 - i) % n + n) % n; },
    /* kéo tay trên 3D: đặt độ dốc (độ) cho cạnh định nghĩa dốc thứ idx */
    setRoofEdgeSlope(id, idx, deg) { const f = this.floor(id); if (!f || f.form !== 'fp' || !f.edges || !f.edges[idx]) return false; deg = +deg; if (!(deg >= 1 && deg <= 80)) return false; f.edges[idx].slope = Math.round(deg * 2) / 2; return true; },
    roofFacets(f) {
      if (!f || f.sub !== 'roof' || f.form !== 'fp') return null; let P = f.pts.map((p) => p.slice()); const n = P.length, ccw = shoelace(P) > 0; if (!ccw) P = P.slice().reverse();
      const E = (i) => (ccw ? f.edges[i] : f.edges[((n - 2 - i) % n + n) % n]); const planes = [];
      if (f.arrow) { const c = this._centroid(f.pts), a = [c[0] + f.arrow.a[0], c[1] + f.arrow.a[1]], b = [c[0] + f.arrow.b[0], c[1] + f.arrow.b[1]], u = norm([b[0] - a[0], b[1] - a[1]]), t = Math.tan(Math.min(80, Math.max(0, +f.arrow.slope || 0)) * Math.PI / 180), h0 = +f.arrow.h0 || 0; if (t > 0) { /* mặt dốc theo mũi tên neo vào điểm thấp nhất của chu vi theo hướng mũi tên → mái không bao giờ chìm dưới mặt phẳng level (cao độ = level + offset ở chân dốc) */ let k = -(a[0] * u[0] + a[1] * u[1]); const mn = Math.min(...P.map((q) => u[0] * q[0] + u[1] * q[1] + k)); k -= mn; planes.push({ n: u, k, t, h0, arrow: true }); } }
      for (let i = 0; i < n; i++) { const ed = E(i); if (!ed || !ed.def) continue; const t = Math.tan(Math.min(80, Math.max(0, +ed.slope || 0)) * Math.PI / 180); if (!(t > 0)) continue; const p = P[i], q = P[(i + 1) % n], d = norm([q[0] - p[0], q[1] - p[1]]), nn = [-d[1], d[0]]; planes.push({ n: nn, k: -(p[0] * nn[0] + p[1] * nn[1]), t, h0: +ed.off || 0, e: i }); } // nn hướng vào trong (đa giác ngược chiều kim đồng hồ)
      if (!planes.length) return { facets: [], planes, P };
      // z_i(p) = h0 + t * (n·p + k)  (khoảng cách có dấu tới đường biên, nhân độ dốc); mái = min các mặt (kiểu hông) — arrow đứng một mình là một mặt phẳng
      const facets = [], clip = (poly, A, B, c) => { /* giữ nửa mặt phẳng A(p) <= B(p) */ const out = [], m = poly.length, g = (p) => (A.h0 + A.t * (A.n[0] * p[0] + A.n[1] * p[1] + A.k)) - (B.h0 + B.t * (B.n[0] * p[0] + B.n[1] * p[1] + B.k)); for (let i = 0; i < m; i++) { const p = poly[i], q = poly[(i + 1) % m], gp = g(p), gq = g(q); if (gp <= 1e-9) out.push(p); if ((gp < -1e-9 && gq > 1e-9) || (gp > 1e-9 && gq < -1e-9)) { const r = gp / (gp - gq); out.push([p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r]); } } return out; };
      for (let i = 0; i < planes.length; i++) { let poly = P.map((p) => p.slice()); for (let j = 0; j < planes.length && poly.length >= 3; j++) if (j !== i) poly = clip(poly, planes[i], planes[j]); if (poly.length >= 3 && Math.abs(shoelace(poly)) > 1) facets.push({ poly, pl: planes[i] }); }
      return { facets, planes, P };
    },
    /* cao độ mái (so với mép mái) tại điểm (x,y) theo mô hình min các mặt */
    roofHeightAt(f, x, y) { const F = this.roofFacets(f); if (!F || !F.planes.length) return 0; let m = Infinity; for (const A of F.planes) m = Math.min(m, A.h0 + A.t * (A.n[0] * x + A.n[1] * y + A.k)); return m; },
    roofRise(f) {
      if (f.sub === 'roof' && f.form === 'fp') { const F = this.roofFacets(f); return F && F.planes.length ? (x, y) => this.roofHeightAt(f, x, y) : null; }
      if (f.sub !== 'roof' || !f.form || f.form === 'flat' || !(f.slope > 0)) return null; const c = this._centroid(f.pts), a = (f.dir || 0) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), tg = Math.tan(Math.min(80, f.slope) * Math.PI / 180);
      const ds = f.pts.map((p) => (p[0] - c[0]) * ux + (p[1] - c[1]) * uy), half = Math.max(...ds.map(Math.abs)) || 1;
      if (f.form === 'hip') { const P = f.pts, n = P.length; return (x, y) => { let m = Infinity; for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, d = Math.abs((x - p[0]) * dy - (y - p[1]) * dx) / L; if (d < m) m = d; } return m * tg; }; }
      return f.form === 'shed' ? (x, y) => ((x - c[0]) * ux + (y - c[1]) * uy + half) * tg : (x, y) => (half - Math.abs((x - c[0]) * ux + (y - c[1]) * uy)) * tg;
    },
    /* lan can: đoạn thẳng a-b, cao h, dày t */
    railing(id) { return this.railings.find((r) => r.id === id); },
    addRailing(a, b, props) {
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 100) return null; this.eseq.rail = (this.eseq.rail || 0) + 1;
      const r = Object.assign({ id: this.eseq.rail, a: [a[0], a[1]], b: [b[0], b[1]], base: this.levels[0].id, baseOff: 0, h: 900, t: 50, color: '#6f7a86', mark: '' }, props || {}); r.id = this.eseq.rail; this.railings.push(r); return r;
    },
    setRailing(id, p) {
      const r = this.railing(id); if (!r) return false;
      for (const k of ['h', 't']) if (p[k] !== undefined) { if (!(+p[k] > 0)) return false; r[k] = +p[k]; }
      if (p.base !== undefined) r.base = this.level(+p.base).id; if (p.baseOff !== undefined) r.baseOff = +p.baseOff || 0; if (p.color) r.color = p.color; if (p.mark !== undefined) r.mark = String(p.mark);
      return applyExtra(r, p, ['comments', 'phase', 'phaseDem', 'room', 'struct', 'fn', 'mat']);
    },
    removeRailing(id) { const n = this.railings.length; this.railings = this.railings.filter((r) => r.id !== id); return n !== this.railings.length; },
    railZ(r) { const z0 = this.level(r.base).elev + (r.baseOff || 0); return { z0, z1: z0 + r.h }; },
    railPoly(r) { const dx = r.b[0] - r.a[0], dy = r.b[1] - r.a[1], L = Math.hypot(dx, dy) || 1, n = [-dy / L * r.t / 2, dx / L * r.t / 2]; return [[r.a[0] + n[0], r.a[1] + n[1]], [r.b[0] + n[0], r.b[1] + n[1]], [r.b[0] - n[0], r.b[1] - n[1]], [r.a[0] - n[0], r.a[1] - n[1]]]; },
    /* lan can quanh mép sàn (theo cao độ mặt sàn) */
    railsAroundFloor(f, props) { const out = [], z = this.floorZ(f); for (let i = 0; i < f.pts.length; i++) { const r = this.addRailing(f.pts[i], f.pts[(i + 1) % f.pts.length], Object.assign({ base: f.base, baseOff: (f.off || 0) }, props || {})); if (r) out.push(r); } return out; },
    syncFloors() { this.syncWallJoins(); this.syncRooms(); for (const f of this.floors) if (f.bound && f.bound.length) { const lp = this.loopFromWalls(f.bound); if (lp) f.pts = lp; } },
    demolished(e) { return !!e.phaseDem && e.phaseDem !== 'none'; },
    /* xoay quanh tâm / đối xứng qua trục dọc đi qua tâm — cho sàn, cột, cửa, mặt cắt */
    rotateElem(kind, e, deg) {
      if (kind === 'c') { e.rot = ((e.rot || 0) + deg) % 360; return true; }
      if (kind === 'f') { const c = this._centroid(e.pts), a = deg * Math.PI / 180, co = Math.cos(a), si = Math.sin(a); e.pts = e.pts.map((p) => [c[0] + (p[0] - c[0]) * co - (p[1] - c[1]) * si, c[1] + (p[0] - c[0]) * si + (p[1] - c[1]) * co]); if (e.arrow) for (const q of [e.arrow.a, e.arrow.b]) { const x = q[0], y = q[1]; q[0] = x * co - y * si; q[1] = x * si + y * co; } delete e.bound; return true; }
      if (kind === 't' || kind === 'r') { const c = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2], a = deg * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), R = (p) => [c[0] + (p[0] - c[0]) * co - (p[1] - c[1]) * si, c[1] + (p[0] - c[0]) * si + (p[1] - c[1]) * co]; e.a = R(e.a); e.b = R(e.b); return true; }
      if (kind === 's') { const c = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2], a = deg * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), R = (p) => [c[0] + (p[0] - c[0]) * co - (p[1] - c[1]) * si, c[1] + (p[0] - c[0]) * si + (p[1] - c[1]) * co]; e.a = R(e.a); e.b = R(e.b); return true; }
      return false;
    },
    mirrorElem(kind, e) {
      if (kind === 'c') { e.rot = -(e.rot || 0); return true; }
      if (kind === 'f') { const c = this._centroid(e.pts), n = e.pts.length; e.pts = e.pts.map((p) => [2 * c[0] - p[0], p[1]]).reverse(); if (e.edges && e.edges.length === n) e.edges = e.edges.map((_, k) => e.edges[(((n - 2 - k) % n) + n) % n]); if (e.arrow) for (const q of [e.arrow.a, e.arrow.b]) q[0] = -q[0]; delete e.bound; return true; }
      if (kind === 'o') { e.hand = -(e.hand || 1); return true; }
      if (kind === 's') { e.flip = !e.flip; return true; }
      if (kind === 't' || kind === 'r') { const t = e.a; e.a = e.b; e.b = t; return true; }
      return false;
    },
    _centroid(pts) { const n = pts.length; return [pts.reduce((s, p) => s + p[0], 0) / n, pts.reduce((s, p) => s + p[1], 0) / n]; },
    /* pf = bộ lọc giai đoạn của view; vph = giai đoạn của view: phần tử tạo ở giai đoạn sau view thì không hiện (view Existing ẩn phần New Construction) */
    phaseOk(e, pf, vph) {
      if (e.dopt && !this.doptVisible(e.dopt)) return false; const P = this.mng.phases.map((q) => q.id), custom = pf && !['all', 'new', 'exist'].includes(pf) || P.length > 2;
      if (!custom) { if (vph === 'exist' && (e.phase || 'new') === 'new') return false; if (!pf || pf === 'all') return true; return (e.phase || 'new') === pf; }
      const vi = vph && P.includes(vph) ? P.indexOf(vph) : P.length - 1, ei = Math.max(0, P.indexOf(e.phase || 'new')); if (ei > vi) return false;
      const di = e.phaseDem && e.phaseDem !== 'none' && P.includes(e.phaseDem) ? P.indexOf(e.phaseDem) : -1; if (di >= 0 && di < vi) return false;
      const st = di === vi ? (ei === vi ? 'temp' : 'dem') : ei === vi ? 'new' : 'exist'; const f = this.mng.phaseFilters.find((q) => q.id === (pf || 'all')) || this.mng.phaseFilters[0]; return (f.st[st] || 'show') !== 'none';
    } });
  const SHEET_SIZES = { A0: [1189, 841], A1: [841, 594], A2: [594, 420], A3: [420, 297], A4: [297, 210] };
  Object.assign(BimDoc.prototype, {
    sheet(id) { return this.sheets.find((s) => s.id === id); },
    nextSheetNumber() { let n = 101; const used = new Set(this.sheets.map((s) => s.number)); while (used.has('A-' + n)) n++; return 'A-' + n; },
    addSheet(o) {
      o = o || {}; const s = { id: ++this.eseq.sheet, number: o.number || this.nextSheetNumber(), name: o.name || 'Unnamed sheet', size: SHEET_SIZES[o.size] ? o.size : 'A1', orient: o.orient === 'portrait' ? 'portrait' : 'landscape', project: o.project || this.name || '', client: o.client || '', drawnBy: o.drawnBy || '', date: o.date || new Date().toISOString().slice(0, 10), views: [], vseq: 0 };
      this.sheets.push(s); return s;
    },
    setSheet(id, p) {
      const s = this.sheet(id); if (!s) return false;
      if (p.number !== undefined) { const n = String(p.number).trim(); if (!n || this.sheets.some((x) => x.id !== id && x.number === n)) return false; s.number = n; }
      if (p.size !== undefined) { if (!SHEET_SIZES[p.size]) return false; s.size = p.size; }
      if (p.orient !== undefined) s.orient = p.orient === 'portrait' ? 'portrait' : 'landscape';
      for (const k of ['name', 'project', 'client', 'drawnBy', 'date']) if (p[k] !== undefined) s[k] = String(p[k]);
      return true;
    },
    removeSheet(id) { const i = this.sheets.findIndex((s) => s.id === id); if (i < 0) return false; this.sheets.splice(i, 1); return true; },
    sheetSize(s) { const [w, h] = SHEET_SIZES[s.size] || SHEET_SIZES.A1; return s.orient === 'portrait' ? [h, w] : [w, h]; },
    addViewport(sid, view, x, y, scale) { const s = this.sheet(sid); if (!s || !view) return null; const v = { id: ++s.vseq, view, x: +x || 0, y: +y || 0, scale: scale > 0 ? +scale : this.viewProp(String(view).startsWith('plan') ? 'plan' : view).scale || 100 }; s.views.push(v); return v; },
    setViewport(sid, vid, p) { const s = this.sheet(sid), v = s && s.views.find((q) => q.id === vid); if (!v) return false; if (p.scale !== undefined) { const n = +p.scale; if (!(n >= 1 && n <= 5000)) return false; v.scale = n; } if (p.x !== undefined) v.x = +p.x; if (p.y !== undefined) v.y = +p.y; return true; },
    removeViewport(sid, vid) { const s = this.sheet(sid); if (!s) return false; const i = s.views.findIndex((q) => q.id === vid); if (i < 0) return false; s.views.splice(i, 1); return true; },
    viewUsedOnSheet(view) { return this.sheets.some((s) => s.views.some((v) => v.view === view)); }
  });
  /* ===== Phòng / Diện tích / Đường phân chia phòng / Bảng thống kê ===== */
  const ROOM_COL = ['#f6d6c4', '#d4e6c7', '#cfe0f2', '#f2e3b8', '#e1d0ee', '#c9ebe6', '#f3cfdc', '#dfe2c0'];
  const pip = (p, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  Object.assign(BimDoc.prototype, {
    room(id) { return this.rooms.find((r) => r.id === id); },
    area(id) { return this.areas.find((r) => r.id === id); },
    sep(id) { return this.seps.find((r) => r.id === id); },
    addSep(a, b, base) { if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 50) return null; const s = { id: (this.eseq.sep = (this.eseq.sep || 0) + 1), a: [a[0], a[1]], b: [b[0], b[1]], base: base || this.levels[0].id }; this.seps.push(s); return s; },
    removeSep(id) { const n = this.seps.length; this.seps = this.seps.filter((s) => s.id !== id); return n !== this.seps.length; },
    /* các mặt (vòng kín) của đồ thị tường + đường phân chia trên một tầng; mỗi mặt: {pts, area, hes:[{a,b,w}]} */
    planFaces(levelId) {
      const segs = []; for (const w of this.walls) if (w.base === levelId && w.room !== false) {
        const A = w.bulge ? this.arcInfo(w) : null;
        if (!A) { segs.push({ a: w.a, b: w.b, w }); continue; }
        /* tường cong / elip: chia đường tim thành các đoạn nhỏ để dùng chung thuật toán tìm vùng kín; mỗi đoạn nhớ hướng tiếp tuyến để đo bề dày về đúng phía */
        const Rm = A.ell ? Math.max(A.ell.ra, A.ell.rb) : A.r, n = A.ell ? Math.min(512, Math.max(64, Math.ceil(Math.PI / Math.sqrt(16 / Rm)))) : Math.min(512, Math.max(8, Math.ceil(Math.abs(A.sw) / Math.sqrt(16 / Rm)))); /* độ võng dây cung ≤ ~2 mm */ let prev = this.arcPt(A, A.ell ? 0 : A.r, 0);
        for (let i = 1; i <= n; i++) { const q = i === n ? w.b : this.arcPt(A, A.ell ? 0 : A.r, i / n), dir = [q[0] - prev[0], q[1] - prev[1]]; if (Math.hypot(dir[0], dir[1]) > 1e-6) segs.push({ a: prev, b: q, w, dir }); prev = q; }
      }
 for (const s of this.seps) if (s.base === levelId) segs.push({ a: s.a, b: s.b, w: null });
      const ps = segs.map(() => [0, 1]);
      for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
        const A = segs[i], B = segs[j], r = [A.a[0] === undefined ? 0 : A.b[0] - A.a[0], A.b[1] - A.a[1]], s = [B.b[0] - B.a[0], B.b[1] - B.a[1]], rxs = r[0] * s[1] - r[1] * s[0]; if (Math.abs(rxs) < 1e-9) continue;
        const qp = [B.a[0] - A.a[0], B.a[1] - A.a[1]], t = (qp[0] * s[1] - qp[1] * s[0]) / rxs, u = (qp[0] * r[1] - qp[1] * r[0]) / rxs, tl = 3 / Math.hypot(r[0], r[1]), ul = 3 / Math.hypot(s[0], s[1]);
        if (t >= -tl && t <= 1 + tl && u >= -ul && u <= 1 + ul) { ps[i].push(Math.max(0, Math.min(1, t))); ps[j].push(Math.max(0, Math.min(1, u))); }
      }
      const nodes = [], nid = (p) => { for (let i = 0; i < nodes.length; i++) if (Math.hypot(nodes[i][0] - p[0], nodes[i][1] - p[1]) < 3) return i; nodes.push([p[0], p[1]]); return nodes.length - 1; };
      const he = [], seen = new Set();
      segs.forEach((sg, i) => {
        const L = Math.hypot(sg.b[0] - sg.a[0], sg.b[1] - sg.a[1]), tt = ps[i].slice().sort((x, y) => x - y), pts = tt.map((t) => [sg.a[0] + (sg.b[0] - sg.a[0]) * t, sg.a[1] + (sg.b[1] - sg.a[1]) * t]);
        for (let k = 0; k + 1 < pts.length; k++) { if (Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]) < 3) continue; const u = nid(pts[k]), v = nid(pts[k + 1]); if (u === v) continue; const key = Math.min(u, v) + '_' + Math.max(u, v); if (seen.has(key)) continue; seen.add(key); he.push({ u, v, w: sg.w, fwd: true, dir: sg.dir }, { u: v, v: u, w: sg.w, fwd: false, dir: sg.dir }); }
      });
      const out = nodes.map(() => []); he.forEach((h, i) => out[h.u].push(i)); const ang = (i) => Math.atan2(nodes[he[i].v][1] - nodes[he[i].u][1], nodes[he[i].v][0] - nodes[he[i].u][0]); out.forEach((l) => l.sort((x, y) => ang(x) - ang(y)));
      const vis = new Array(he.length).fill(false), faces = [];
      for (let s = 0; s < he.length; s++) {
        if (vis[s]) continue; const cyc = []; let h = s, guard = 0;
        while (!vis[h] && guard++ < 10000) { vis[h] = true; cyc.push(h); const l = out[he[h].v], i = l.indexOf(h ^ 1); h = l[(i - 1 + l.length) % l.length]; }
        if (h !== s) continue;
        const st = []; for (const x of cyc) { if (st.length && st[st.length - 1] === (x ^ 1)) st.pop(); else st.push(x); } while (st.length > 1 && st[0] === (st[st.length - 1] ^ 1)) { st.shift(); st.pop(); }
        if (st.length < 3) continue; const pts = st.map((x) => nodes[he[x].u]), ar = shoelace(pts);
        if (ar > 1000) faces.push({ pts, area: ar, hes: st.map((x) => ({ a: nodes[he[x].u], b: nodes[he[x].v], w: he[x].w, fwd: he[x].fwd, dir: he[x].dir, wa: he[x].w ? he[x].w.a : null })) });
      }
      return faces;
    },
    /* biên phòng: thụt vào mép tường (inset=true) hoặc theo tim tường */
    faceAt(levelId, p, inset) {
      let best = null; for (const f of this.planFaces(levelId)) if (pip(p, f.pts) && (!best || f.area < best.area)) best = f; if (!best) return null; if (!inset) return best.pts.map((q) => [q[0], q[1]]);
      const H = best.hes, n = H.length, lines = H.map((h) => { const dx = h.b[0] - h.a[0], dy = h.b[1] - h.a[1], L = Math.hypot(dx, dy) || 1, u = [dx / L, dy / L], nn = [-u[1], u[0]]; let d = 0; if (h.w) { const e = this.edges(h.w), dr = h.dir || [h.w.b[0] - h.w.a[0], h.w.b[1] - h.w.a[1]], same = dr[0] * dx + dr[1] * dy > 0; d = same ? e.eL : -e.eR; } return { p: [h.a[0] + nn[0] * d, h.a[1] + nn[1] * d], u, n: nn, d, a: h.a }; });
      const res = []; for (let k = 0; k < n; k++) { const A = lines[(k - 1 + n) % n], B = lines[k], cr = A.u[0] * B.u[1] - A.u[1] * B.u[0]; if (Math.abs(cr) < 1e-6) { res.push([B.p[0], B.p[1]]); continue; } const t = ((B.p[0] - A.p[0]) * B.u[1] - (B.p[1] - A.p[1]) * B.u[0]) / cr; res.push([A.p[0] + A.u[0] * t, A.p[1] + A.u[1] * t]); }
      return Math.abs(shoelace(res)) > 100 ? res : best.pts.map((q) => [q[0], q[1]]);
    },
    addRoom(pts, props) { if (!pts || pts.length < 3) return null; const id = (this.eseq.room = (this.eseq.room || 0) + 1), r = Object.assign({ id, base: this.levels[0].id, pts: pts.map((p) => [p[0], p[1]]), seed: null, name: 'Room', num: String(id), mark: '', tag: true, color: ROOM_COL[(id - 1) % ROOM_COL.length], h: 2700, fn: '', dept: '', finish: '' }, props || {}); r.id = id; this.rooms.push(r); return r; },
    addRoomAt(p, levelId, props) { const pts = this.faceAt(levelId, p, true); if (!pts) return null; return this.addRoom(pts, Object.assign({ base: levelId, seed: [p[0], p[1]] }, props || {})); },
    setRoom(id, p) { const r = this.room(id); if (!r) return false; for (const k of ['name', 'num', 'mark', 'fn', 'dept', 'finish']) if (p[k] !== undefined) r[k] = String(p[k]); if (p.h !== undefined) { if (!(+p.h > 0)) return false; r.h = +p.h; } if (p.tag !== undefined) r.tag = !!p.tag; if (p.color) r.color = p.color; if (p.base !== undefined) r.base = this.level(+p.base).id; return applyExtra(r, p, ['comments', 'phase', 'phaseDem']); },
    removeRoom(id) { const n = this.rooms.length; this.rooms = this.rooms.filter((r) => r.id !== id); return n !== this.rooms.length; },
    addArea(pts, props) { if (!pts || pts.length < 3) return null; const id = (this.eseq.area = (this.eseq.area || 0) + 1), r = Object.assign({ id, base: this.levels[0].id, pts: pts.map((p) => [p[0], p[1]]), seed: null, name: '', scheme: 'Gross area', mark: '', tag: true }, props || {}); r.id = id; this.areas.push(r); return r; },
    addAreaAt(p, levelId, props) { const pts = this.faceAt(levelId, p, false); if (!pts) return null; return this.addArea(pts, Object.assign({ base: levelId, seed: [p[0], p[1]] }, props || {})); },
    setArea(id, p) { const r = this.area(id); if (!r) return false; for (const k of ['name', 'scheme', 'mark']) if (p[k] !== undefined) r[k] = String(p[k]); if (p.tag !== undefined) r.tag = !!p.tag; if (p.base !== undefined) r.base = this.level(+p.base).id; return applyExtra(r, p, ['comments', 'phase', 'phaseDem']); },
    removeArea(id) { const n = this.areas.length; this.areas = this.areas.filter((r) => r.id !== id); return n !== this.areas.length; },
    polyArea(pts) { return Math.abs(shoelace(pts)); },
    polyPerim(pts) { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; },
    /* phòng/diện tích tự cập nhật theo tường (có điểm gốc seed) */
    syncRooms() { for (const r of this.rooms) if (r.seed) { const p = this.faceAt(r.base, r.seed, true); if (p) r.pts = p; } for (const r of this.areas) if (r.seed) { const p = this.faceAt(r.base, r.seed, false); if (p) r.pts = p; } },
    centroid(pts) { let a = 0, cx = 0, cy = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], c = p[0] * q[1] - q[0] * p[1]; a += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c; } if (Math.abs(a) < 1e-6) return this._centroid(pts); return [cx / (3 * a), cy / (3 * a)]; },
    /* điểm đặt nhãn: tâm hình học nếu nằm trong, nếu không lấy điểm trong gần tâm nhất */
    labelPoint(pts) { const c = this.centroid(pts); if (pip(c, pts)) return c; const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); let best = null; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const q = [Math.min(...xs) + (Math.max(...xs) - Math.min(...xs)) * (i + 0.5) / 12, Math.min(...ys) + (Math.max(...ys) - Math.min(...ys)) * (j + 0.5) / 12]; if (pip(q, pts)) { const d = Math.hypot(q[0] - c[0], q[1] - c[1]); if (!best || d < best.d) best = { q, d }; } } return best ? best.q : c; },
    /* ---- Bảng thống kê ---- */
    schedule(id) { return this.schedules.find((s) => s.id === id); },
    addSchedule(cat, name) { const id = (this.eseq.sched = (this.eseq.sched || 0) + 1); const s = { id, cat, name: name || SCHED_NAME[cat] || cat }; this.schedules.push(s); return s; },
    removeSchedule(id) { const n = this.schedules.length; this.schedules = this.schedules.filter((s) => s.id !== id); return n !== this.schedules.length; },
    scheduleData(cat) {
      const lv = (id) => (this.level(id) || {}).name || '', m2 = (v) => Math.round(v / 1e4) / 100, m = (v) => Math.round(v / 10) / 100, m3 = (v) => Math.round(v / 1e7) / 100, rows = []; let cols = [], tot = null;
      const sum = (i) => Math.round(rows.reduce((s, r) => s + (+r[i] || 0), 0) * 100) / 100;
      if (cat === 'rooms') { cols = ['Number', 'Room name', 'Level', 'Area (m²)', 'Chu vi (m)', 'Cao (mm)', 'Function', 'Mark']; for (const r of this.rooms) rows.push([r.num, r.name, lv(r.base), m2(this.polyArea(r.pts)), m(this.polyPerim(r.pts)), r.h, r.fn, r.mark]); tot = ['', 'Total', '', sum(3), '', '', '', '']; }
      else if (cat === 'areas') { cols = ['Name', 'Area plan', 'Level', 'Area (m²)', 'Chu vi (m)', 'Mark']; for (const r of this.areas) rows.push([r.name || ('Area ' + r.id), r.scheme, lv(r.base), m2(this.polyArea(r.pts)), m(this.polyPerim(r.pts)), r.mark]); tot = ['Total', '', '', sum(3), '', '']; }
      else if (cat === 'doors' || cat === 'windows') { cols = ['Mark', 'Type', 'Width (mm)', 'Cao (mm)', 'Threshold height (mm)', 'Wall', 'Level']; for (const o of this.openings.filter((x) => x.kind === (cat === 'doors' ? 'door' : 'window'))) { const w = this.wall(o.wall), t = this.typeOf(o.kind, o.type); rows.push([o.mark || String(o.id), t ? t.name : '', o.w, o.h, o.sill, w ? 'Wall ' + w.id : '', w ? lv(w.base) : '']); } tot = ['Total: ' + rows.length, '', '', '', '', '', '']; }
      else if (cat === 'parts') { cols = ['Part', 'Host wall', 'Layer', 'Material', 'Thickness (mm)', 'Area (m²)', 'Volume (m³)']; for (const w of this.walls) for (const q of this.wallParts(w)) rows.push(['Part ' + q.key.slice(1), 'Wall ' + w.id, (q.i + 1) + ' · ' + (LAYER_FN[q.fn] || q.fn), q.mat, q.thick, m2(q.area), m3(q.vol)]); tot = ['Total', '', '', '', '', sum(5), sum(6)]; }
      else if (cat === 'walls') { cols = ['Wall', 'Kind', 'Level', 'Length (m)', 'Cao (mm)', 'Area (m²)', 'Volume (m³)']; for (const w of this.walls) { const g = this.group(w.grp), L = this.length(w), H = this.wallH(w); const q = this.wallNet(w); rows.push(['Wall ' + w.id, g.name, lv(w.base), m(L), H, m2(q.area), m3(q.vol)]); } tot = ['Total', '', '', sum(3), '', sum(5), sum(6)]; }
      else if (cat === 'floors') { cols = ['Floor / Ceiling / Roof', 'Kind', 'Level', 'Thickness (mm)', 'Area (m²)', 'Volume (m³)']; for (const f of this.floors) rows.push([(f.sub === 'ceiling' ? 'Ceiling ' : f.sub === 'roof' ? 'Roof ' : 'Floor ') + f.id, f.mat || '', lv(f.base), f.thick, m2(f.sub === 'roof' && f.form === 'fp' ? this.roofNet(f).area : this.floorArea(f)), m3(f.sub === 'roof' && f.form === 'fp' ? this.roofNet(f).vol : this.floorArea(f) * f.thick)]); tot = ['Total', '', '', '', sum(4), sum(5)]; }
      else if (cat === 'columns') { cols = ['Column', 'Shape', 'Width (mm)', 'Depth (mm)', 'Cao (mm)', 'Level']; for (const c of this.columns) { const z = this.columnZ(c); rows.push(['Column ' + c.id, c.shape === 'round' ? 'Round' : 'Rectangle', c.w, c.shape === 'round' ? c.w : c.d, Math.round(z.z1 - z.z0), lv(c.base)]); } tot = ['Total: ' + rows.length, '', '', '', '', '']; }
      else if (cat === 'stairs') { cols = ['Stairs', 'Type', 'Level', 'Number of treads', 'Riser height (mm)', 'Width (mm)', 'Cao (mm)']; for (const s of this.stairs) { const g = this.stairGeom(s); rows.push(['Stairs ' + s.id, { straight: 'Straight', L: 'L-shape', U: 'U-shape', ramp: 'Ramp' }[s.form || 'straight'], lv(s.base), g.n, Math.round(g.riser * 10) / 10, s.w, Math.round(g.R)]); } tot = ['Total: ' + rows.length, '', '', '', '', '', '']; }
      return { cols, rows, tot };
    },
  });
  /* ===== Chú thích (notes): chữ, nhãn, cao độ điểm, tọa độ, độ dốc, bán kính, đường kính, góc, chiều dài cung ===== */
  Object.assign(BimDoc.prototype, {
    note(id) { return this.notes.find((n) => n.id === id); },
    addNote(kind, props) { const id = (this.eseq.note = (this.eseq.note || 0) + 1), n = Object.assign({ id, kind, base: this.levels[0].id, p: [0, 0], pts: [], text: kind === 'text' ? 'Notes' : '', target: '' }, props || {}); n.id = id; this.notes.push(n); return n; },
    setNote(id, p) { const n = this.note(id); if (!n) return false; if (p.text !== undefined) n.text = String(p.text); if (p.base !== undefined) n.base = this.level(+p.base).id; if (p.ls !== undefined) n.ls = p.ls || undefined; if (p.rev !== undefined) n.rev = +p.rev; return true; },
    removeNote(id) { const c = this.notes.length; this.notes = this.notes.filter((n) => n.id !== id); return c !== this.notes.length; },
    spotZ(p, base) { const lv = this.level(base); let z = lv.elev; for (const f of this.floors) if (f.base === base && !f.sub && pip(p, f.pts)) z = Math.max(z, lv.elev + (f.off || 0)); return z; },
    spotSlope(p, base) {
      for (const f of this.floors) if (f.base === base && f.sub === 'roof' && pip(p, f.pts) && f.form === 'fp') { const F = this.roofFacets(f), q = F && F.facets.find((c) => pip(p, c.poly)); return q ? q.pl.t * 100 : 0; } else if (f.base === base && f.sub === 'roof' && pip(p, f.pts) && f.form && f.form !== 'flat') return Math.tan((f.slope || 0) * Math.PI / 180) * 100;
      for (const s of this.stairs) if (s.base === base) { const g = this.stairGeom(s); if (g.steps.some((st) => pip(p, st.poly))) return g.form === 'ramp' ? g.R / g.L * 100 : g.riser / g.tread * 100; }
      return 0;
    },
    /* tâm của đối tượng theo khóa (o/c/f/t/r/m/a/w) để vẽ đường dẫn nhãn */
    elemCenter(key) {
      const id = +key.slice(1), k = key[0];
      if (k === 'o') { const o = this.opening(id), g = o && this.openingGeom(o); return g ? g.c : null; }
      if (k === 'c') { const c = this.column(id); return c ? c.p : null; }
      if (k === 'f') { const f = this.floor(id); return f ? this.centroid(f.pts) : null; }
      if (k === 't') { const s = this.stair(id); return s ? [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2] : null; }
      if (k === 'r') { const r = this.railing(id); return r ? [(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2] : null; }
      if (k === 'm') { const r = this.room(id); return r ? this.labelPoint(r.pts) : null; }
      if (k === 'a') { const r = this.area(id); return r ? this.labelPoint(r.pts) : null; }
      if (k === 'w') { const w = this.wall(id); return w ? [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2] : null; }
      return null;
    },
    /* ---- ghi chú nâng cao (tab Annotate): vật liệu / loại đối tượng, Tag All, Find-Replace, kiểm tra chính tả cơ bản ---- */
    catOf(key) { const k = key[0], id = +key.slice(1); if (k === 'o') { const o = this.opening(id); return o ? (o.kind === 'door' ? 'Door' : 'Window') : '?'; } return { w: 'Wall', c: 'Column', f: 'Floor', t: 'Stairs', r: 'Railing', m: 'Room', a: 'Area' }[k] || '?'; },
    matOf(key) {
      const k = key[0], id = +key.slice(1);
      if (k === 'w') { const w = this.wall(id); if (!w) return '?'; const L = this.layersOf(this.group(w.grp)), c = L.find((l) => l.struct) || L[0]; return c ? c.mat : 'No material'; }
      const e = k === 'f' ? this.floor(id) : k === 'c' ? this.column(id) : null; if (e) return e.mat || 'No material';
      return 'No material';
    },
    tagAll(base, cats) {
      const done = new Set(this.notes.filter((n) => n.kind === 'tag' && n.base === base).map((n) => n.target)), keys = []; let cnt = 0;
      if (cats.includes('o')) for (const o of this.openings) { const w = this.wall(o.wall); if (w && w.base === base) keys.push('o' + o.id); }
      if (cats.includes('w')) for (const w of this.walls) if (w.base === base) keys.push('w' + w.id);
      if (cats.includes('m')) for (const r of this.rooms) if (r.base === base) keys.push('m' + r.id);
      if (cats.includes('a')) for (const r of this.areas) if (r.base === base) keys.push('a' + r.id);
      if (cats.includes('c')) for (const c of this.columns) if (c.base === base) keys.push('c' + c.id);
      if (cats.includes('f')) for (const f of this.floors) if (f.base === base) keys.push('f' + f.id);
      if (cats.includes('t')) for (const t of this.stairs) if (t.base === base) keys.push('t' + t.id);
      for (const k of keys) { if (done.has(k)) continue; const c = this.elemCenter(k); if (!c) continue; this.addNote('tag', { base, target: k, p: [c[0] + 400, c[1] - 400] }); cnt++; }
      return cnt;
    },
    findText(q, cs) {
      if (!q) return []; const m = (t) => (cs ? String(t).includes(q) : String(t).toLowerCase().includes(String(q).toLowerCase())), out = [];
      for (const n of this.notes) if (n.text && m(n.text)) out.push({ where: 'Note ' + n.id + ' (' + n.kind + ')', text: n.text });
      for (const r of this.rooms) if (m(r.name)) out.push({ where: 'Room ' + r.num, text: r.name });
      for (const s of this.sheets) if (m(s.name)) out.push({ where: 'Sheet ' + s.number, text: s.name });
      return out;
    },
    replaceText(q, r, cs) {
      if (!q) return 0; const re = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), cs ? 'g' : 'gi'); let c = 0; const rep = (t) => String(t).replace(re, () => { c++; return r; });
      for (const n of this.notes) if (n.text) n.text = rep(n.text);
      for (const x of this.rooms) x.name = rep(x.name);
      for (const s of this.sheets) s.name = rep(s.name);
      return c;
    },
    spellIssues() {
      const out = [], chk = (where, t) => { t = String(t || ''); if (!t.trim()) return; if (/ {2,}/.test(t)) out.push({ where, text: t, issue: 'Double space' }); if (/\b(\p{L}+)\s+\1\b/iu.test(t)) out.push({ where, text: t, issue: 'Repeated word' }); if (/^\p{Ll}/u.test(t.trim()) && t.trim().length > 3) out.push({ where, text: t, issue: 'Does not start with a capital letter' }); if (/\s$|^\s/.test(t)) out.push({ where, text: t, issue: 'Leading / trailing space' }); };
      for (const n of this.notes) if (n.text) chk('Note ' + n.id, n.text);
      for (const r of this.rooms) chk('Room ' + r.num, r.name);
      for (const s of this.sheets) chk('Sheet ' + s.number, s.name);
      return out;
    },
    spellFix() {
      let c = 0; const fx = (t) => { const o = String(t); let v = o.replace(/ {2,}/g, ' ').trim().replace(/\b(\p{L}+)(\s+\1\b)+/giu, '$1'); if (/^\p{Ll}/u.test(v) && v.length > 3) v = v[0].toUpperCase() + v.slice(1); if (v !== o) c++; return v; };
      for (const n of this.notes) if (n.text) n.text = fx(n.text);
      for (const r of this.rooms) r.name = fx(r.name);
      for (const s of this.sheets) s.name = fx(s.name);
      return c;
    },
    noteText(n) {
      const fm = (z) => (Math.abs(z) < 0.5 ? '±0.000' : (z > 0 ? '+' : '−') + (Math.abs(z) / 1000).toFixed(3));
      if (n.kind === 'text') return n.text;
      if (['dline', 'region', 'cloud', 'insul', 'dcomp', 'symbol', 'vref', 'keynote'].includes(n.kind)) return n.text || '';
      if (n.kind === 'spath') { const t = this.stair(+n.target.slice(1)); return t ? 'UP' : '?'; }
      if (n.kind === 'tread') return '';
      if (n.kind === 'legend') return n.text || 'Room legend';
      if (n.kind === 'tag') {
        if (n.text) return n.text; if (n.mode === 'mat') return this.matOf(n.target); if (n.mode === 'multi') return this.catOf(n.target) + ': ' + this.noteText({ kind: 'tag', target: n.target });
        const id = +n.target.slice(1), k = n.target[0];
        if (k === 'o') { const o = this.opening(id); if (!o) return '?'; const t = this.typeOf(o.kind, o.type); return o.mark || (t ? t.name : (o.kind === 'door' ? 'Door ' : 'Window ') + o.id); }
        if (k === 'w') { const w = this.wall(id); return w ? this.group(w.grp).name : '?'; }
        if (k === 'm') { const r = this.room(id); return r ? r.name + ' ' + r.num : '?'; }
        if (k === 'a') { const r = this.area(id); return r ? (r.name || r.scheme) : '?'; }
        const e = k === 'c' ? this.column(id) : k === 'f' ? this.floor(id) : k === 't' ? this.stair(id) : k === 'r' ? this.railing(id) : null; if (!e) return '?';
        const t = k === 'c' ? this.typeOf('column', e.type) : k === 'f' ? this.typeOf('floor', e.type) : null; return e.mark || (t ? t.name : ({ c: 'Column ', f: 'Floor ', t: 'Stairs ', r: 'Railing ' }[k] + e.id));
      }
      if (n.kind === 'elev') return fm(this.spotZ(n.p, n.base));
      if (n.kind === 'coord') return 'E ' + (n.p[0] / 1000).toFixed(3) + '  B ' + (n.p[1] / 1000).toFixed(3);
      if (n.kind === 'slope') return (Math.round(this.spotSlope(n.p, n.base) * 10) / 10) + ' %';
      const c = n.pts[0], a = n.pts[1], b = n.pts[2]; if (!c || !a) return '';
      if (n.kind === 'rad') return 'R ' + Math.round(Math.hypot(a[0] - c[0], a[1] - c[1]));
      if (n.kind === 'dia') return 'Ø ' + Math.round(2 * Math.hypot(a[0] - c[0], a[1] - c[1]));
      if (!b) return '';
      let t = Math.abs(Math.atan2(b[1] - c[1], b[0] - c[0]) - Math.atan2(a[1] - c[1], a[0] - c[0])); if (t > Math.PI) t = 2 * Math.PI - t;
      if (n.kind === 'ang') return (Math.round(t * 1800 / Math.PI) / 10) + '°';
      if (n.kind === 'arc') return 'Arc ' + Math.round(Math.hypot(a[0] - c[0], a[1] - c[1]) * t);
      return '';
    },
  });
  /* ===== Công cụ sửa tường: xoay, đối xứng, tách, cắt/nối góc, offset, căn chỉnh, sao chép biến đổi ===== */
  Object.assign(BimDoc.prototype, {
    wallsCenter(ids) { const ws = ids.map((i) => this.wall(i)).filter(Boolean); if (!ws.length) return [0, 0]; const xs = [], ys = []; for (const w of ws) { xs.push(w.a[0], w.b[0]); ys.push(w.a[1], w.b[1]); } return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; },
    rotateWalls(ids, deg, c) { const ws = ids.map((i) => this.wall(i)).filter(Boolean); if (!ws.length) return false; c = c || this.wallsCenter(ids); const a = deg * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), R = (p) => [c[0] + (p[0] - c[0]) * co - (p[1] - c[1]) * si, c[1] + (p[0] - c[0]) * si + (p[1] - c[1]) * co]; for (const w of ws) { w.a = R(w.a); w.b = R(w.b); } return true; },
    mirrorWalls(ids, axis, c) {
      const ws = ids.map((i) => this.wall(i)).filter(Boolean); if (!ws.length) return false; c = c || this.wallsCenter(ids); const M = axis === 'h' ? (p) => [p[0], 2 * c[1] - p[1]] : (p) => [2 * c[0] - p[0], p[1]];
      const set = new Set(ids); for (const w of ws) { w.a = M(w.a); w.b = M(w.b); if (w.bulge) w.bulge = -w.bulge; if (w.loc === 'ext') w.loc = 'int'; else if (w.loc === 'int') w.loc = 'ext'; } for (const o of this.openings) if (set.has(o.wall)) { o.hand = -(o.hand || 1); }
      return true;
    },
    /* tách tường tại điểm p: trả về tường mới (phần sau) hoặc null nếu không hợp lệ */
    splitWall(id, p) {
      const w = this.wall(id); if (!w) return null; const L = this.length(w), t = this.tOnWall(w, p); if (t < 50 || t > L - 50) return null;
      const ops = this.openingsOf(id); if (ops.some((o) => o.t - o.w / 2 < t && o.t + o.w / 2 > t)) return null; const wc = (this.wcuts || []).filter((c) => c.wall === id); if (wc.some((c) => { const xs = c.pts.map((q) => q[0]); return Math.min(...xs) < t && Math.max(...xs) > t; })) return null;
      const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], q = [w.a[0] + u[0] * t, w.a[1] + u[1] * t], w2 = Object.assign({}, JSON.parse(JSON.stringify(w)), { id: this.nextId++, a: q.slice(), b: w.b.slice() });
      w.b = q.slice(); this.walls.push(w2); for (const o of ops) if (o.t > t) { o.wall = w2.id; o.t -= t; } for (const c of wc) if (Math.min(...c.pts.map((q) => q[0])) >= t) { c.wall = w2.id; for (const q of c.pts) q[0] -= t; } return w2;
    },
    /* cắt/nối góc: kéo hai tường tới giao điểm tim của chúng, di chuyển đầu mút gần điểm bấm */
    trimCorner(idA, pA, idB, pB) {
      const A = this.wall(idA), B = this.wall(idB); if (!A || !B || A === B) return false; const r = [A.b[0] - A.a[0], A.b[1] - A.a[1]], s = [B.b[0] - B.a[0], B.b[1] - B.a[1]], rxs = r[0] * s[1] - r[1] * s[0]; if (Math.abs(rxs) < 1e-6 * Math.hypot(...r) * Math.hypot(...s)) return false;
      const qp = [B.a[0] - A.a[0], B.a[1] - A.a[1]], t = (qp[0] * s[1] - qp[1] * s[0]) / rxs, I = [A.a[0] + r[0] * t, A.a[1] + r[1] * t], bk = [A.a.slice(), A.b.slice(), B.a.slice(), B.b.slice()];
      const mv = (w, p) => { const L = this.length(w), ux = (w.b[0] - w.a[0]) / L, uy = (w.b[1] - w.a[1]) / L, tc = (p[0] - w.a[0]) * ux + (p[1] - w.a[1]) * uy, tI = (I[0] - w.a[0]) * ux + (I[1] - w.a[1]) * uy; if (tc < tI) w.b = I.slice(); else w.a = I.slice(); }; /* giữ phần phía điểm bấm (như Revit), đầu bên kia dời tới giao điểm */
      mv(A, pA); mv(B, pB); const ok = (w) => this.length(w) > 1 && this.openingsOf(w.id).every((o) => o.t - o.w / 2 >= -0.5 && o.t + o.w / 2 <= this.length(w) + 0.5);
      if (!ok(A) || !ok(B)) { A.a = bk[0]; A.b = bk[1]; B.a = bk[2]; B.b = bk[3]; return false; } return true;
    },
    /* offset: bản sao tường dịch vuông góc d (d>0 về bên trái hướng a→b) */
    offsetWall(id, d) { const w = this.wall(id); if (!w || !d) return null; const L = this.length(w), n = [-(w.b[1] - w.a[1]) / L * d, (w.b[0] - w.a[0]) / L * d]; const w2 = Object.assign({}, JSON.parse(JSON.stringify(w)), { id: this.nextId++, a: [w.a[0] + n[0], w.a[1] + n[1]], b: [w.b[0] + n[0], w.b[1] + n[1]] }); this.walls.push(w2); return w2; },
    /* căn chỉnh: dời tường tgt (song song) về trùng tim tường ref; các tường nối ở đầu mút đi theo */
    alignWall(refId, tgtId) {
      const R = this.wall(refId), W = this.wall(tgtId); if (!R || !W || R === W) return false; const L = this.length(R), n = [-(R.b[1] - R.a[1]) / L, (R.b[0] - R.a[0]) / L], u = [-n[1], n[0]], L2 = this.length(W), v = [(W.b[0] - W.a[0]) / L2, (W.b[1] - W.a[1]) / L2];
      if (Math.abs(v[0] * n[0] + v[1] * n[1]) > 0.02) return false; const d = (R.a[0] - W.a[0]) * n[0] + (R.a[1] - W.a[1]) * n[1]; if (Math.abs(d) < 0.01) return true;
      const oa = W.a.slice(), ob = W.b.slice(), mvp = (p) => [p[0] + n[0] * d, p[1] + n[1] * d]; W.a = mvp(W.a); W.b = mvp(W.b);
      for (const o of this.walls) { if (o === W) continue; if (Math.hypot(o.a[0] - oa[0], o.a[1] - oa[1]) < 2 || Math.hypot(o.a[0] - ob[0], o.a[1] - ob[1]) < 2) o.a = mvp(o.a); if (Math.hypot(o.b[0] - oa[0], o.b[1] - oa[1]) < 2 || Math.hypot(o.b[0] - ob[0], o.b[1] - ob[1]) < 2) o.b = mvp(o.b); }
      return true;
    },
    /* ===== Căn chỉnh kiểu Revit (Align): đường tham chiếu → đường cần dời; mặt-mặt, tim-tim, lưới, mặt phẳng tham chiếu, cạnh sàn, cạnh/tim cột ===== */
    /* mọi đường có thể căn trên mặt bằng lv: {t,id,i,kind,a,b}; pref 'face' (mặt tường, cạnh cột) hoặc 'center' (tim tường, tim cột) */
    alignCands(lv, z, pref) {
      const out = [], face = pref !== 'center' && pref !== 'corecenter', push = (c) => { if (dist(c.a, c.b) > 1) out.push(c); };
      for (const w of this.walls) {
        if (w.bulge || !this.planClass(w, lv, z)) continue; const L = this.length(w); if (L < 1) continue; const { eL, eR } = this.edges(w), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], off = (e) => ({ a: [w.a[0] + n[0] * e, w.a[1] + n[1] * e], b: [w.b[0] + n[0] * e, w.b[1] + n[1] * e] });
        if (pref === 'coreface' || pref === 'corecenter') { const c = this.corePos(this.group(w.grp)); if (pref === 'coreface') { push(Object.assign({ t: 'w', id: w.id, i: 'CL', kind: 'coreface' }, off(eL - c.e0))); push(Object.assign({ t: 'w', id: w.id, i: 'CR', kind: 'coreface' }, off(eL - c.e1))); } else push(Object.assign({ t: 'w', id: w.id, i: 'CC', kind: 'corecenter' }, off(eL - (c.e0 + c.e1) / 2))); continue; }
        if (face) { push(Object.assign({ t: 'w', id: w.id, i: 'L', kind: 'face' }, off(eL))); push(Object.assign({ t: 'w', id: w.id, i: 'R', kind: 'face' }, off(eR)));
          /* mặt đầu tường (đường vuông góc ở hai đầu) cũng chọn được để căn */ for (const [k, P] of [['EA', w.a], ['EB', w.b]]) push({ t: 'w', id: w.id, i: k, kind: 'face', a: [P[0] + n[0] * eL, P[1] + n[1] * eL], b: [P[0] + n[0] * eR, P[1] + n[1] * eR] }); } else push({ t: 'w', id: w.id, i: 'C', kind: 'center', a: w.a.slice(), b: w.b.slice() });
      }
      for (const g of this.grids) if (g.kind !== 'arc') push({ t: 'g', id: g.id, i: 0, kind: 'grid', a: g.a.slice(), b: g.b.slice() });
      for (const r of this.refs || []) push({ t: 'p', id: r.id, i: 0, kind: 'ref', a: r.a.slice(), b: r.b.slice() });
      for (const f of this.floors) { if (f.base !== lv && !this.classZ(this.floorZ(f), lv, z)) continue; f.pts.forEach((p, i) => push({ t: 'f', id: f.id, i, kind: 'edge', a: p.slice(), b: f.pts[(i + 1) % f.pts.length].slice() })); }
      for (const c of this.columns) {
        if (!this.classZ(this.columnZ(c), lv, z)) continue; const r = (c.rot || 0) * Math.PI / 180, u = [Math.cos(r), Math.sin(r)], v = [-u[1], u[0]], cx = c.p[0], cy = c.p[1];
        if (face && c.shape !== 'round') { const P = this.columnPolygon(c); P.forEach((p, i) => push({ t: 'c', id: c.id, i, kind: 'face', a: p.slice(), b: P[(i + 1) % P.length].slice() })); }
        if (!face || c.shape === 'round') { const hw = c.w * 0.75, hd = (c.shape === 'round' ? c.w : c.d) * 0.75; push({ t: 'c', id: c.id, i: 'x', kind: 'center', a: [cx - u[0] * hw, cy - u[1] * hw], b: [cx + u[0] * hw, cy + u[1] * hw] }); push({ t: 'c', id: c.id, i: 'y', kind: 'center', a: [cx - v[0] * hd, cy - v[1] * hd], b: [cx + v[0] * hd, cy + v[1] * hd] }); }
      }
      return out;
    },
    /* dời phần tử của đường tgt để đường đó trùng đường ref (tịnh tiến vuông góc, hai đường phải song song). Trả {ok, err?} */
    alignApply(ref, tgt) {
      if (!ref || !tgt) return { ok: false, err: 'none' }; if (ref.t === tgt.t && ref.id === tgt.id) return { ok: false, err: 'same' };
      const Lr = dist(ref.a, ref.b), u = [(ref.b[0] - ref.a[0]) / Lr, (ref.b[1] - ref.a[1]) / Lr], n = [-u[1], u[0]], Lt = dist(tgt.a, tgt.b), v = [(tgt.b[0] - tgt.a[0]) / Lt, (tgt.b[1] - tgt.a[1]) / Lt];
      if (Math.abs(v[0] * n[0] + v[1] * n[1]) > 0.02) return { ok: false, err: 'par' };
      const d = (ref.a[0] - tgt.a[0]) * n[0] + (ref.a[1] - tgt.a[1]) * n[1]; if (Math.abs(d) < 0.01) return { ok: true, moved: 0 }; const mv = (p) => [p[0] + n[0] * d, p[1] + n[1] * d], near = (p, q) => dist(p, q) < 2;
      if (tgt.t === 'w') {
        const W = this.wall(tgt.id); if (!W) return { ok: false, err: 'none' };
        if (tgt.i === 'EA' || tgt.i === 'EB') { /* căn MẶT ĐẦU tường: chỉ dời đầu đó (kéo dài / rút ngắn tường) */
          const k = tgt.i === 'EA' ? 'a' : 'b', bk = W[k].slice(); W[k] = mv(W[k]);
          if (!(this.length(W) > 1 && this.openingsOf(W.id).every((q) => q.t - q.w / 2 >= -0.5 && q.t + q.w / 2 <= this.length(W) + 0.5))) { W[k] = bk; return { ok: false, err: 'fit' }; }
          return { ok: true, moved: Math.abs(d) };
        }
        const oa = W.a.slice(), ob = W.b.slice(), snap = this.walls.map((o) => [o, o.a.slice(), o.b.slice()]);
        W.a = mv(W.a); W.b = mv(W.b); for (const o of this.walls) { if (o === W) continue; if (near(o.a, oa) || near(o.a, ob)) o.a = mv(o.a); if (near(o.b, oa) || near(o.b, ob)) o.b = mv(o.b); }
        const fits = (w) => this.length(w) > 1 && this.openingsOf(w.id).every((q) => q.t - q.w / 2 >= -0.5 && q.t + q.w / 2 <= this.length(w) + 0.5);
        if (!this.walls.every(fits)) { for (const [o, a, b] of snap) { o.a = a; o.b = b; } return { ok: false, err: 'fit' }; }
      } else if (tgt.t === 'g') { const g = this.grid(tgt.id); if (!g) return { ok: false, err: 'none' }; g.a = mv(g.a); g.b = mv(g.b); }
      else if (tgt.t === 'p') { const r = this.refs.find((q) => q.id === tgt.id); if (!r) return { ok: false, err: 'none' }; r.a = mv(r.a); r.b = mv(r.b); }
      else if (tgt.t === 'f') { const f = this.floor(tgt.id); if (!f) return { ok: false, err: 'none' }; const bk = f.pts.map((p) => p.slice()), j = (tgt.i + 1) % f.pts.length; f.pts[tgt.i] = mv(f.pts[tgt.i]); f.pts[j] = mv(f.pts[j]); if (Math.abs(shoelace(f.pts)) < 1) { f.pts = bk; return { ok: false, err: 'fit' }; } }
      else if (tgt.t === 'c') { const c = this.column(tgt.id); if (!c) return { ok: false, err: 'none' }; c.p = mv(c.p); }
      else return { ok: false, err: 'none' };
      return { ok: true, moved: Math.abs(d) };
    },
    /* ===== Align trong 3D: đưa MẶT của phần tử tgt về cùng mặt phẳng với mặt tham chiếu ref.
       ref = {n:[x,y,z] pháp tuyến đơn vị (hệ mô hình: x,y mặt bằng, z cao độ, mm), c: n·p của mặt}; tgt = {key, n, p:[x,y,z] một điểm trên mặt}.
       Mặt nằm ngang → đổi cao độ (đỉnh/đáy tường, đỉnh/đáy cột, mặt sàn); mặt đứng → tịnh tiến ngang tường/cột/sàn. Trả {ok, err?, moved?} */
    align3(ref, tgt) {
      if (!ref || !tgt || !tgt.key) return { ok: false, err: 'none' }; const dn = ref.n[0] * tgt.n[0] + ref.n[1] * tgt.n[1] + ref.n[2] * tgt.n[2]; if (Math.abs(dn) < 0.9995) return { ok: false, err: 'par' };
      const delta = ref.c - (ref.n[0] * tgt.p[0] + ref.n[1] * tgt.p[1] + ref.n[2] * tgt.p[2]); if (Math.abs(delta) < 0.01) return { ok: true, moved: 0 };
      let key = tgt.key; if (key[0] === 'P') key = 'w' + key.slice(1).split('.')[0]; const e = this.elemOf(key); if (!e) return { ok: false, err: 'none' };
      const horiz = Math.abs(ref.n[2]) > 0.9995, vert = Math.abs(ref.n[2]) < 0.02;
      if (!horiz && !vert) return { ok: false, err: 'slope' };
      if (vert) {
        const v = [ref.n[0] * delta, ref.n[1] * delta];
        if (key[0] === 'w') return this.shiftWall(e.id, v) ? { ok: true, moved: Math.abs(delta) } : { ok: false, err: 'fit' };
        if (key[0] === 'c') { e.p = [e.p[0] + v[0], e.p[1] + v[1]]; return { ok: true, moved: Math.abs(delta) }; }
        if (key[0] === 'f') { e.pts = e.pts.map((q) => [q[0] + v[0], q[1] + v[1]]); return { ok: true, moved: Math.abs(delta) }; }
        return { ok: false, err: 'type' };
      }
      const dz = delta * ref.n[2], zNew = tgt.p[2] + dz, up = tgt.n[2] > 0;   // mặt hướng lên = mặt trên; hướng xuống = mặt dưới
      if (key[0] === 'f') { e.off = (e.off || 0) + dz; return { ok: true, moved: Math.abs(delta) }; }
      if (key[0] === 'w' || key[0] === 'c') {
        const isW = key[0] === 'w', z = isW ? this.wallZ(e) : this.columnZ(e), tol = 2, top = up ? Math.abs(tgt.p[2] - z.z1) < tol : false, bot = !up ? Math.abs(tgt.p[2] - z.z0) < tol : false;
        if (!top && !bot) return { ok: false, err: 'mid' };
        const el = (id) => this.level(id).elev, baseOffKey = 'baseOff', baseZ = el(e.base);
        if (top) {
          if (e.top === 'unc' || !e.top) { const h = zNew - (baseZ + (e.baseOff || 0)); if (!(h >= 1)) return { ok: false, err: 'neg' }; e.h = h; } else { if (!(zNew - z.z0 >= 1)) return { ok: false, err: 'neg' }; e.topOff = zNew - el(e.top); }
        } else {
          if (!(z.z1 - zNew >= 1)) return { ok: false, err: 'neg' }; e[baseOffKey] = zNew - baseZ; if (e.top === 'unc' || !e.top) e.h = z.z1 - zNew;
        }
        return { ok: true, moved: Math.abs(delta) };
      }
      return { ok: false, err: 'type' };
    },
    /* ===== Khóa căn chỉnh (ổ khóa của Align): tường/cột/sàn... đã căn với đường tham chiếu sẽ luôn đi theo đường đó ===== */
    lkKey(c) { return c.t + c.id + ':' + c.i + ':' + c.kind; },
    addAlignLock(ref, tgt, lv, z, pref) {
      if (!ref || !tgt || (ref.t === tgt.t && ref.id === tgt.id)) return false; this.locks = this.locks || []; const m = (c) => ({ t: c.t, id: c.id, i: c.i, kind: c.kind });
      this.locks = this.locks.filter((l) => this.lkKey(l.tgt) !== this.lkKey(tgt)); this.locks.push({ ref: m(ref), tgt: m(tgt), lv, z, pref: pref || 'face' }); return true;
    },
    removeAlignLock(tgt) { const n = (this.locks || []).length; this.locks = (this.locks || []).filter((l) => this.lkKey(l.tgt) !== this.lkKey(tgt)); return n !== this.locks.length; },
    /* đường cần dời của khóa l (null nếu phần tử đã bị xóa) */
    lockLines(l) { const c = this.alignCands(l.lv, l.z, l.pref), f = (x) => c.find((q) => this.lkKey(q) === this.lkKey(x)); const r = f(l.ref), t = f(l.tgt); return r && t ? { ref: r, tgt: t } : null; },
    /* áp lại mọi khóa: đường bị khóa quay về trùng đường tham chiếu (lặp vài lượt cho chuỗi khóa); khóa mà phần tử đã bị xóa thì bỏ */
    /* Dim khóa (🔒): tham chiếu đầu tiên là gốc cố định; các tham chiếu còn lại giữ nguyên khoảng cách tới gốc — kéo/sửa chúng thì bị đưa về chỗ cũ; dời gốc thì cả nhóm đi theo */
    dimLockSet(id, on, master) {
      const d = this.dim(id); if (!d) return false;
      if (!on) { delete d.lock; return true; } const g = this.dimGeom(d); if (!g) return false; if (d.kind === 'angular' || d.kind === 'radial' || d.kind === 'diameter') { d.lock = { v: g.value }; return true; } const m = master !== undefined ? +master : (d.lock && d.lock.m) || 0, s = {}; for (const p of g.pts) s[p.ri] = p.s; if (s[m] === undefined) return false;
      const off = {}; for (const k of Object.keys(s)) off[k] = s[k] - s[m]; d.lock = { m, off }; return true;
    },
    enforceDimLocks() {
      let moved = 0;
      for (let pass = 0; pass < 3; pass++) { let any = false;
        for (const d of this.dims) { if (!d.lock) continue; const g = this.dimGeom(d); if (!g) continue;
          if (d.lock.v !== undefined) { /* góc / bán kính / đường kính khóa: đưa giá trị về lại */
            if (d.kind === 'radial' || d.kind === 'diameter') { const r0 = d.refs[0], w = r0 && r0.t === 'w' ? this.wall(r0.id) : null, A = w && this.arcInfo(w), q = this.arcRefR(r0), R = d.kind === 'diameter' ? d.lock.v / 2 : d.lock.v; if (A && q && Math.abs(q.r - R) > 0.05 && this.setArcRadius(w.id, A.r + (R - q.r))) { any = true; moved++; } }
            else if (d.kind === 'angular') { const err = g.value - d.lock.v; const r1 = d.refs[1], w = r1 && r1.t === 'w' ? this.wall(r1.id) : null; if (w && Math.abs(err) > 0.01) { const rot = (sg) => { const c = Math.cos(sg * err * Math.PI / 180), n = Math.sin(sg * err * Math.PI / 180), R = (q) => [g.O[0] + (q[0] - g.O[0]) * c - (q[1] - g.O[1]) * n, g.O[1] + (q[0] - g.O[0]) * n + (q[1] - g.O[1]) * c]; const a0 = w.a.slice(), b0 = w.b.slice(); this.moveEndpoint(w.id, 'a', R(a0)); this.moveEndpoint(w.id, 'b', R(b0)); };
              const snap = JSON.stringify(this.walls.map((x) => [x.id, x.a, x.b])), back = () => { for (const [i, a, b] of JSON.parse(snap)) { const x = this.wall(i); if (x) { x.a = a; x.b = b; } } };
              rot(1); const g2 = this.dimGeom(d); if (!g2 || Math.abs(g2.value - d.lock.v) > Math.abs(err)) { back(); rot(-1); } const g3 = this.dimGeom(d); if (g3 && Math.abs(g3.value - d.lock.v) < Math.abs(err)) { any = true; moved++; } else back(); } }
            continue; } const m = d.lock.m || 0, s = {}; for (const p of g.pts) s[p.ri] = p.s; if (s[m] === undefined) continue;
          for (const k of Object.keys(d.lock.off)) { const ri = +k; if (ri === m || s[ri] === undefined) continue; const dev = s[m] + d.lock.off[k] - s[ri]; if (Math.abs(dev) < 0.05) continue;
            const r = d.refs[ri], r0 = d.refs[m]; if (!r || (r.t === r0.t && r.id === r0.id)) continue; const v = [g.n[0] * dev, g.n[1] * dev]; let ok = false;
            if (r.t === 'w') ok = this.shiftWall(r.id, v);
            else if (r.t === 'g') { const gr = this.grid(r.id); if (gr) { gr.a = [gr.a[0] + v[0], gr.a[1] + v[1]]; gr.b = [gr.b[0] + v[0], gr.b[1] + v[1]]; if (gr.c) gr.c = [gr.c[0] + v[0], gr.c[1] + v[1]]; ok = true; } }
            else if (r.t === 'o') { const o = this.opening(r.id), w = o && this.wall(o.wall); if (w) { const L = this.length(w) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L]; ok = this.moveOpening(o.id, w.id, o.t + v[0] * u[0] + v[1] * u[1]); } }
            if (ok) { any = true; moved++; } } }
        if (!any) break; }
      return moved;
    },
    enforceLocks() {
      if (!this.locks || !this.locks.length) return 0; let moved = 0;
      for (let pass = 0; pass < 4; pass++) { let any = false;
        for (const l of this.locks) { const ln = this.lockLines(l); if (!ln) continue; const r = this.alignApply(ln.ref, ln.tgt); if (r.ok && r.moved > 0.01) { any = true; moved++; } }
        if (!any) break; }
      this.locks = this.locks.filter((l) => this.lockLines(l)); return moved;
    },
    /* ===== Kích thước tạm của tường (Temporary Dimensions): chiều dài + khoảng cách tới tường/lưới song song gần nhất ở mỗi bên ===== */
    tempDimsWall(id, lv, z, off, end, mode) {
      const w = this.wall(id); if (!w) return null; const L = this.length(w); if (L < 1) return null; const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], pr = (p) => (p[0] - w.a[0]) * u[0] + (p[1] - w.a[1]) * u[1], pn = (p) => (p[0] - w.a[0]) * n[0] + (p[1] - w.a[1]) * n[1];
      /* ứng viên: tường / lưới song song ở mỗi bên. Ưu tiên cái chồng lên chiều dài tường; bên nào thiếu thì tìm rộng ra (cả đoạn kéo dài của tường) */
      const ctr = mode === 'center', eW = ctr ? { eL: 0, eR: 0 } : this.edges(w), cand = [], add = (sd, d, r0, r1, tgt) => { const a = Math.abs(d); if (a < 1) return; cand.push({ k: sd > 0 ? 1 : -1, a, r0, r1, tgt }); };
      for (const o of this.walls) {
        if (o === w || !this.planClass(o, lv, z)) continue; const Lo = this.length(o); if (Lo < 1) continue; const vo = [(o.b[0] - o.a[0]) / Lo, (o.b[1] - o.a[1]) / Lo]; if (Math.abs(vo[0] * n[0] + vo[1] * n[1]) > 0.02) continue;
        /* dim bắt vào mặt tường quay vào nhau (khoảng hở thông thủy): mặt của tường kề hướng về tường đang chọn */
        const Po = this.wallPolygon(o), fm = [0, 2].map((e) => { const m = [(Po[e][0] + Po[(e + 1) % 4][0]) / 2, (Po[e][1] + Po[(e + 1) % 4][1]) / 2]; return { e, v: pn(m) }; }), c0 = pn(o.a), face = c0 > 0 ? (fm[0].v < fm[1].v ? fm[0] : fm[1]) : (fm[0].v > fm[1].v ? fm[0] : fm[1]);
        add(c0 > 0 ? 1 : -1, (ctr ? c0 : face.v) - (c0 > 0 ? eW.eL : eW.eR), Math.min(pr(o.a), pr(o.b)), Math.max(pr(o.a), pr(o.b)), { t: 'w', id: o.id, e: ctr ? 4 : face.e });
      }
      for (const g of this.grids) { if (g.kind === 'arc') continue; const Lg = dist(g.a, g.b), vg = [(g.b[0] - g.a[0]) / Lg, (g.b[1] - g.a[1]) / Lg]; if (Lg < 1 || Math.abs(vg[0] * n[0] + vg[1] * n[1]) > 0.02) continue; { const c0 = pn(g.a); add(c0 > 0 ? 1 : -1, c0 - (c0 > 0 ? eW.eL : eW.eR), -Infinity, Infinity, { t: 'g', id: g.id }); } }
      /* không có tường / lưới song song ở một bên (vd tường chéo): bắt vào điểm góc gần nhất của các tường khác ở bên đó, đo vuông góc với tường */
      const pts = []; for (const o of this.walls) { if (o === w || !this.planClass(o, lv, z) || [o.a, o.b].some((q) => dist(q, w.a) < 2 || dist(q, w.b) < 2)) continue; for (const q of this.wallPolygon(o)) { const c0 = pn(q), d = c0 - (c0 > 0 ? eW.eL : eW.eR); if (Math.abs(d) >= 300) pts.push({ k: c0 > 0 ? 1 : -1, a: Math.abs(d), r0: pr(q), r1: pr(q), tgt: { t: 'pt', p: q.slice() }, pt: true }); } }
      const ov = (c, lo, hi) => Math.min(hi, c.r1) - Math.max(lo, c.r0), pick = (k, lo, hi) => { let b = null; for (const c of cand) if (c.k === k && ov(c, lo, hi) >= 1 && (!b || c.a < b.a)) b = c; return b; };
      const ch = {}; for (const k of [1, -1]) ch[k] = pick(k, 0, L) || pick(k, -L, 2 * L);
      if (!ch[1] && !ch[-1]) { const bp = pts.sort((a, b) => a.a - b.a)[0]; if (bp) ch[bp.k] = bp; } /* chỉ điểm gần nhất, một dim (như Revit) */
      const mid = (lo, hi) => (Math.max(lo, -L) + Math.min(hi, 2 * L)) / 2, own = (c) => { const lo = Math.max(0, c.r0), hi = Math.min(L, c.r1); return hi - lo >= 1 ? (lo + hi) / 2 : mid(Math.max(-L, c.r0), Math.min(2 * L, c.r1)); };
      let tc = null; if ((ch[1] && ch[1].pt) || (ch[-1] && ch[-1].pt)) tc = (this.isJoined(w, 'a') && !this.isJoined(w, 'b')) ? L + (off > 0 ? off : 600) : -(off > 0 ? off : 600); /* đặt ở đầu tự do của tường */ else if (ch[1] && ch[-1]) { /* hai bên cùng nằm trên một đường kích thước: chỗ cả hai tường kề cùng có mặt */ const lo = Math.max(ch[1].r0, ch[-1].r0), hi = Math.min(ch[1].r1, ch[-1].r1), c0 = Math.max(lo, 0), c1 = Math.min(hi, L); if (c1 - c0 >= 1) tc = (c0 + c1) / 2; else if (hi - lo >= 1 && isFinite(lo + hi)) { const o = Math.min(off > 0 ? off : 600, (hi - lo) / 2); tc = lo >= L ? lo + o : hi <= 0 ? hi - o : (lo + hi) / 2; /* ngay sát đầu tường kề, như Revit */ } }
      const Pw = this.wallPolygon(w), fs = [0, 2].map((e) => ({ e, v: pn([(Pw[e][0] + Pw[(e + 1) % 4][0]) / 2, (Pw[e][1] + Pw[(e + 1) % 4][1]) / 2]) })), faceOfSel = (side) => ctr ? 4 : (side > 0 ? (fs[0].v > fs[1].v ? fs[0].e : fs[1].e) : (fs[0].v < fs[1].v ? fs[0].e : fs[1].e));
      if ((end === 'a' || end === 'b') && !(ch[1] && ch[1].pt) && !(ch[-1] && ch[-1].pt)) tc = end === 'a' ? -(off > 0 ? off : 600) : L + (off > 0 ? off : 600); /* người dùng chọn đặt dim ở đầu a / đầu b */
      const perp = [ch[1], ch[-1]].filter(Boolean).map((c) => ({ side: c.k, value: c.a, t: tc !== null ? tc : own(c), tgt: c.tgt, r0: c.r0, r1: c.r1 }));
      /* tường chéo: không đo vuông góc mà đo theo trục X và Y (tường chỉ dời ngang / dọc): từ mặt tường tới điểm góc gần nhất theo phương ngang và theo phương dọc */
      const diag = Math.abs(u[0]) > 0.02 && Math.abs(u[1]) > 0.02, axes = [];
      if (diag) {
        let bq = null; for (const q of pts.map((c) => c.tgt.p)) { const c0 = pn(q), r = c0 - (c0 > 0 ? eW.eL : eW.eR); const ed = Math.hypot(pr(q) - Math.max(0, Math.min(L, pr(q))), c0); if (!bq || ed < bq.ed) bq = { r, q, ed }; } /* điểm góc gần tường nhất (theo khoảng cách tới đoạn tường); hai dim X và Y là hai cạnh góc vuông tới điểm đó */
        const bx = bq && Math.abs(bq.r / n[0]) >= 1 ? { d: bq.r / n[0], q: bq.q } : null, by = bq && Math.abs(bq.r / n[1]) >= 1 ? { d: bq.r / n[1], q: bq.q } : null;
        const esel = bq ? faceOfSel(bq.r > 0 ? 1 : -1) : 0;
        if (bx) axes.push({ axis: 'x', eSel: esel, pt: bx.q.slice(), value: Math.abs(bx.d), sg: Math.sign(bx.d), p0: [bx.q[0] - bx.d, bx.q[1]], p1: bx.q.slice() });
        if (by) axes.push({ axis: 'y', eSel: esel, pt: by.q.slice(), value: Math.abs(by.d), sg: Math.sign(by.d), p0: [by.q[0], by.q[1] - by.d], p1: by.q.slice() });
      }
      return { axes, len: (this.isJoined(w, 'a') && this.isJoined(w, 'b')) ? null : { a: w.a.slice(), b: w.b.slice(), value: L }, perp: (diag ? [] : perp).map((d) => ({ side: d.side, value: d.value, t: d.t, p0: [w.a[0] + u[0] * d.t + n[0] * (d.side > 0 ? eW.eL : eW.eR), w.a[1] + u[1] * d.t + n[1] * (d.side > 0 ? eW.eL : eW.eR)], p1: [w.a[0] + u[0] * d.t + n[0] * ((d.side > 0 ? eW.eL : eW.eR) + d.side * d.value), w.a[1] + u[1] * d.t + n[1] * ((d.side > 0 ? eW.eL : eW.eR) + d.side * d.value)], eSel: faceOfSel(d.side), tgt: d.tgt, L, r0: d.r0, r1: d.r1, fc: (d.side > 0 ? eW.eL : eW.eR) + d.side * d.value, u, n, a: w.a.slice() })), u, n };
    },
    /* đổi chiều dài tường: đầu a đứng yên, đầu b dời; các tường nối ở b đi theo. false nếu cửa không còn đủ chỗ */
    setWallLength(id, len) {
      const w = this.wall(id); if (!w || !(len >= 1)) return false; const L = this.length(w), jA = this.isJoined(w, 'a'), jB = this.isJoined(w, 'b'); if (jA && jB) return false; const end = jB ? 'a' : 'b', fix = end === 'b' ? w.a : w.b, u = end === 'b' ? [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L] : [(w.a[0] - w.b[0]) / L, (w.a[1] - w.b[1]) / L], p = [fix[0] + u[0] * len, fix[1] + u[1] * len], snap = this.walls.map((o) => [o, o.a.slice(), o.b.slice()]), ot = this.openings.map((q) => [q, q.t]), oc = (this.wcuts || []).map((c) => [c, JSON.stringify(c.pts)]);
      if (!this.moveEndpoint(id, end, p)) return false; const fits = (x) => this.length(x) > 1 && this.openingsOf(x.id).every((q) => q.t - q.w / 2 >= -0.5 && q.t + q.w / 2 <= this.length(x) + 0.5);
      if (!this.walls.every(fits)) { for (const [o, a, b] of snap) { o.a = a; o.b = b; } for (const [q, t] of ot) q.t = t; for (const [c, j] of oc) c.pts = JSON.parse(j); return false; } return true;
    },
    /* tịnh tiến tường theo vec; tường nối ở hai đầu mút đi theo (giữ nguyên nối góc) */
    shiftWall(id, vec) {
      const W = this.wall(id); if (!W) return false; const oa = W.a.slice(), ob = W.b.slice(), mv = (p) => [p[0] + vec[0], p[1] + vec[1]], near = (p, q) => dist(p, q) < 2, snap = this.walls.map((o) => [o, o.a.slice(), o.b.slice()]);
      W.a = mv(W.a); W.b = mv(W.b); for (const o of this.walls) { if (o === W) continue; if (near(o.a, oa) || near(o.a, ob)) o.a = mv(o.a); if (near(o.b, oa) || near(o.b, ob)) o.b = mv(o.b); }
      const fits = (x) => this.length(x) > 1 && this.openingsOf(x.id).every((q) => q.t - q.w / 2 >= -0.5 && q.t + q.w / 2 <= this.length(x) + 0.5); if (!this.walls.every(fits)) { for (const [o, a, b] of snap) { o.a = a; o.b = b; } return false; } return true;
    },
    /* đổi khoảng cách từ tường tới đường song song ở phía side (±1 theo pháp tuyến) thành value: tường dời, đường kia đứng yên */
    setWallGap(id, side, value, lv, z, mode) {
      const T = this.tempDimsWall(id, lv, z, undefined, undefined, mode); if (!T) return false; const d = T.perp.find((x) => x.side === side); if (!d || !(value >= 0)) return false; const delta = value - d.value; return this.shiftWall(id, [-T.n[0] * side * delta, -T.n[1] * side * delta]);
    },
    /* tường chéo: đổi khoảng cách theo trục X hoặc Y tới điểm góc gần nhất; tường chỉ dời ngang (X) hoặc dọc (Y), điểm góc đứng yên */
    setWallAxisGap(id, axis, value, lv, z) {
      const T = this.tempDimsWall(id, lv, z); if (!T) return false; const d = (T.axes || []).find((x) => x.axis === axis); if (!d || !(value >= 0)) return false; const delta = value - d.value, v = -d.sg * delta;
      return this.shiftWall(id, axis === 'x' ? [v, 0] : [0, v]);
    },
    /* đảo mặt trong / mặt ngoài của tường: đảo hướng a↔b (mặt ngoài nằm bên trái hướng a→b); cửa giữ nguyên vị trí vật lý */
    /* ---- Ghim, khớp kiểu, tỷ lệ, tách có khe, cắt tới tường, gắn đỉnh/đáy ---- */
    elemOf(key) { const C = { w: 'walls', o: 'openings', f: 'floors', c: 'columns', k: 'comps', t: 'stairs', r: 'railings', v: 'curtains', g: 'shafts', h: 'wcuts', l: 'mlines', x: 'texts3d' }[key[0]]; return C && this[C] ? this[C].find((e) => e.id === +key.slice(1)) : null; },
    pinKeys() { const out = []; for (const [c, k] of [['walls', 'w'], ['openings', 'o'], ['floors', 'f'], ['columns', 'c'], ['comps', 'k'], ['stairs', 't'], ['railings', 'r'], ['curtains', 'v'], ['shafts', 'g'], ['wcuts', 'h'], ['mlines', 'l'], ['texts3d', 'x']]) for (const e of this[c] || []) if (e.pin) out.push(k + e.id); return out; },
    setPin(keys, on) { let n = 0; for (const k of keys) { const e = this.elemOf(k); if (e && !!e.pin !== !!on) { if (on) e.pin = true; else delete e.pin; n++; } } return n; },
    /* chụp trạng thái các phần tử đã ghim (không tính cờ ghim) để biết thao tác nào làm đổi chúng */
    pinState() { const m = new Map(); for (const k of this.pinKeys()) { const e = this.elemOf(k), c = Object.assign({}, e); delete c.pin; m.set(k, JSON.stringify(c)); } return m; },
    pinViolations(before) { const bad = []; for (const [k, js] of before) { const e = this.elemOf(k); if (!e) { bad.push(k); continue; } const c = Object.assign({}, e); delete c.pin; if (JSON.stringify(c) !== js) bad.push(k); } return bad; },
    /* khớp kiểu: dst lấy các thông số kiểu của src (cùng loại phần tử), giữ nguyên vị trí */
    matchType(srcKey, dstKey) {
      if (srcKey[0] !== dstKey[0] || srcKey === dstKey) return false; const A = this.elemOf(srcKey), B = this.elemOf(dstKey); if (!A || !B) return false;
      if (srcKey[0] === 'o' && A.kind !== B.kind) return false;
      const SKIP = new Set(['id', 'a', 'b', 'p', 'pts', 't', 'wall', 'base', 'top', 'baseOff', 'topOff', 'off', 'hand', 'swing', 'rot', 'pin', 'loc', 'jA', 'jB', 'phase', 'phaseDem', 'mark', 'comments', 'name', 'h', 'attTop', 'attBase', 'sill']);
      for (const k of Object.keys(A)) if (!SKIP.has(k)) B[k] = JSON.parse(JSON.stringify(A[k])); return true;
    },
    /* tỷ lệ: phóng/thu vị trí các phần tử quanh điểm c theo hệ số f (kích thước tiết diện giữ nguyên) */
    scaleElems(keys, c, f) {
      if (!(f > 0.01 && f < 100) || !keys.length) return false; const S2 = (p) => [c[0] + (p[0] - c[0]) * f, c[1] + (p[1] - c[1]) * f], bak = JSON.stringify(this.toJSON()); let n = 0; const wall = new Set();
      for (const k of keys) { const e = this.elemOf(k); if (!e) continue; if (k[0] === 'w') { e.a = S2(e.a); e.b = S2(e.b); wall.add(e.id); n++; } else if (e.p) { e.p = S2(e.p); n++; } else if (e.pts) { e.pts = e.pts.map(S2); if (e.arrow) for (const q of [e.arrow.a, e.arrow.b]) { q[0] *= f; q[1] *= f; } n++; } else if (e.a && e.b) { e.a = S2(e.a); e.b = S2(e.b); n++; } }
      for (const o of this.openings) if (wall.has(o.wall)) o.t *= f;
      const ok = this.walls.every((x) => this.length(x) > 1 && this.openingsOf(x.id).every((q) => q.t - q.w / 2 >= -0.5 && q.t + q.w / 2 <= this.length(x) + 0.5));
      if (!n || !ok) { const d = BimDoc.fromJSON(JSON.parse(bak)); for (const kk of Object.keys(d)) this[kk] = d[kk]; return false; } return true;
    },
    /* tách tường có khe hở gap (mm) tại điểm p */
    splitWallGap(id, p, gap) {
      const w = this.wall(id); if (!w || !(gap > 0)) return null; const L = this.length(w), t = this.tOnWall(w, p), h = gap / 2; if (t - h < 50 || t + h > L - 50) return null;
      if (this.openingsOf(id).some((o) => o.t + o.w / 2 > t - h && o.t - o.w / 2 < t + h)) return null; if ((this.wcuts || []).some((c) => { if (c.wall !== id) return false; const xs = c.pts.map((q) => q[0]); return Math.max(...xs) > t - h && Math.min(...xs) < t + h; })) return null;
      const w2 = this.splitWall(id, p); if (!w2) return null; const u = [(w.b[0] - w.a[0]) / (this.length(w) || 1), (w.b[1] - w.a[1]) / (this.length(w) || 1)], u2 = [(w2.b[0] - w2.a[0]) / this.length(w2), (w2.b[1] - w2.a[1]) / this.length(w2)];
      w.b = [w.b[0] - u[0] * h, w.b[1] - u[1] * h]; w2.a = [w2.a[0] + u2[0] * h, w2.a[1] + u2[1] * h]; for (const o of this.openingsOf(w2.id)) o.t -= h; for (const c of this.wcuts || []) if (c.wall === w2.id) for (const q of c.pts) q[0] -= h; delete w.jB; delete w2.jA; return w2;
    },
    /* cắt/kéo dài tường tgt tới đường tim của tường biên bnd; giữ phần phía điểm bấm pT */
    trimToWall(bndId, tgtId, pT) {
      const B = this.wall(bndId), T = this.wall(tgtId); if (!B || !T || B === T) return false; const r = [T.b[0] - T.a[0], T.b[1] - T.a[1]], s = [B.b[0] - B.a[0], B.b[1] - B.a[1]], rxs = r[0] * s[1] - r[1] * s[0]; if (Math.abs(rxs) < 1e-6 * Math.hypot(...r) * Math.hypot(...s)) return false;
      const qp = [B.a[0] - T.a[0], B.a[1] - T.a[1]], tI = (qp[0] * s[1] - qp[1] * s[0]) / rxs, I = [T.a[0] + r[0] * tI, T.a[1] + r[1] * tI], tc = this.tOnWall(T, pT) / (this.length(T) || 1), end = tc < tI ? 'b' : 'a';
      const bak = [T.a.slice(), T.b.slice()], bot = this.openingsOf(tgtId).map((q) => [q, q.t]); const boc = (this.wcuts || []).map((c) => [c, JSON.stringify(c.pts)]); if (!this.moveEndpoint(tgtId, end, I)) return false; const fits = (x) => this.length(x) > 1 && this.openingsOf(x.id).every((q) => q.t - q.w / 2 >= -0.5 && q.t + q.w / 2 <= this.length(x) + 0.5);
      if (!this.walls.every(fits)) { T.a = bak[0]; T.b = bak[1]; for (const [q, t] of bot) q.t = t; for (const [c, j] of boc) c.pts = JSON.parse(j); return false; } return true;
    },
    /* gắn đỉnh/đáy tường vào sàn/trần/mái (mặt phẳng ngang): kind 'top' | 'base' ; fid = null để bỏ gắn */
    attachWalls(ids, kind, fid) { let n = 0; if (fid != null && !this.floor(fid)) return 0; for (const id of ids) { const w = this.wall(id); if (!w) continue; const k = kind === 'top' ? 'attTop' : 'attBase'; if (fid == null) { if (w[k]) { delete w[k]; n++; } } else { w[k] = fid; n++; } } return n; },
    /* đối xứng tường qua trục đi qua p,q; copy=true giữ bản gốc */
    mirrorWallsAxis(ids, p, q, copy) {
      const dx = q[0] - p[0], dy = q[1] - p[1], L2 = dx * dx + dy * dy; if (L2 < 1 || !ids.length) return null;
      const fn = (a) => { const t = ((a[0] - p[0]) * dx + (a[1] - p[1]) * dy) / L2, fx = p[0] + t * dx, fy = p[1] + t * dy; return [2 * fx - a[0], 2 * fy - a[1]]; };
      const out = this.copyWallsXf(ids, fn, true); if (!copy) this.removeWalls(ids); return out;
    },
    /* ghi đè đồ họa theo view: ov = {color, w} hoặc null để xóa */
    setOverride(viewKey, keys, ov) { const vp = this.viewProps[viewKey] = Object.assign({}, this.viewProps[viewKey]); const m = Object.assign({}, vp.ov); for (const k of keys) { if (ov) m[k] = { color: ov.color, w: ov.w || 0 }; else delete m[k]; } vp.ov = m; return true; },
    /* chặn đầu tường tại mép gần nhất của cửa/lỗ mở: tường không được ngắn hơn thân cửa (chỉ tường thẳng) */
    clampEndpoint(id, end, p) {
      const w = this.wall(id); if (!w || w.bulge || w.sme) return { p, clamped: false }; const L = this.length(w); if (L < 1) return { p, clamped: false };
      const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], xs = []; let minLen = 0; for (const o of this.openingsOf(id)) { const m = (o.constrain && o.constrain.onExceed) || 'clamp'; if (m === 'clamp') xs.push([o.t - o.w / 2, o.t + o.w / 2]); else if (m === 'shift') minLen = Math.max(minLen, o.w); } for (const c of this.wcuts || []) if (c.wall === id) { const x = c.pts.map((q) => q[0]); xs.push([Math.min(...x), Math.max(...x)]); } if (!xs.length) xs.push(end === 'b' ? [0, minLen] : [L - minLen, L]); else if (minLen) xs.push(end === 'b' ? [0, minLen] : [L - minLen, L]);
      const s = (p[0] - w.a[0]) * u[0] + (p[1] - w.a[1]) * u[1];
      if (end === 'b') { const mx = Math.max(...xs.map((x) => x[1])); if (s < mx) return { p: [p[0] + u[0] * (mx - s), p[1] + u[1] * (mx - s)], clamped: true }; }
      else { const mn = Math.min(...xs.map((x) => x[0])); if (s > mn) return { p: [p[0] - u[0] * (s - mn), p[1] - u[1] * (s - mn)], clamped: true }; }
      return { p, clamped: false };
    },
    /* Host–Hosted: vị trí/góc thế giới của vật gắn tường suy diễn từ tường chủ (không lưu x,y tĩnh) */
    hostedTransform(item) { const w = this.wall(item.wall !== undefined ? item.wall : item.hostWallId); return w ? HOST.getHostedWorldTransform(w, item, this) : null; },
    /* xóa cascade dim và tag tham chiếu tới tường / cửa / wcut vừa bị xóa */
    _dropHostedRefs(wset, oset, cset) {
      const bad = (r) => (r.t === 'w' && wset.has(r.id)) || (r.t === 'o' && oset.has(r.id)) || (r.t === 'h' && cset.has(r.id)); const tg = (k) => (k[0] === 'w' && wset.has(+k.slice(1))) || (k[0] === 'o' && oset.has(+k.slice(1))) || (k[0] === 'h' && cset.has(+k.slice(1)));
      if (this.dims) this.dims = this.dims.filter((d) => !(d.refs || []).some(bad)); if (this.notes) this.notes = this.notes.filter((n) => !(n.kind === 'tag' && typeof n.target === 'string' && tg(n.target)));
    },
    /* sau khi tường đổi dài: áp constrain.onExceed của từng vật — 'shift' đẩy t vào [w/2, L-w/2] nếu đủ chỗ; 'delete' xóa vật lòi ra ngoài; 'clamp' (mặc định) không đổi. Trả về số vật đã xóa */
    enforceHosted(id) {
      const w = this.wall(id); if (!w) return 0; const L = this.length(w); let del = 0;
      for (const o of this.openingsOf(id)) { const m = (o.constrain && o.constrain.onExceed) || 'clamp', mg = (o.constrain && o.constrain.minEndMargin) || 0, lo = o.w / 2 + mg, hi = L - o.w / 2 - mg; if (o.t >= lo - 0.5 && o.t <= hi + 0.5) continue;
        if (m === 'shift' && hi >= lo) o.t = Math.max(lo, Math.min(hi, o.t)); else if (m === 'delete') { this.removeOpening(o.id); del++; } }
      return del;
    },
    /* ===== Toposolid (floor sub 'topo'): lưới địa hình TIN ===== */
    topoTin(f) {
      const top = this.floorZ(f).z1, n = f.pts.length; let t = f.tin;
      if (!t) { t = f.tin = TOPO.init([f.pts], top); t.top0 = top; return t; }
      if (t.top0 !== undefined && Math.abs(top - t.top0) > 1e-6) { const dz = top - t.top0; for (const p of t.pts) p[2] += dz; t.top0 = top; }
      const ok = t.pts.length >= n && f.pts.every((q, i) => Math.abs(t.pts[i][0] - q[0]) < 0.5 && Math.abs(t.pts[i][1] - q[1]) < 0.5 && t.pts[i][3] === 1);
      if (!ok) { /* biên đổi (Edit Sketch): góc mới lấy cao độ từ mặt cũ, giữ điểm trong biên */
        let old = null; try { old = TOPO.build([t.pts.filter((p) => p[3] === 1).map((p) => [p[0], p[1]])], t, { base: top }); } catch (e) { old = null; }
        const corners = f.pts.map((q) => { const z = old ? TOPO.elevationAt(old, q[0], q[1]) : null; return [q[0], q[1], z === null || z === undefined ? top : z, 1]; }), keep = t.pts.filter((p) => p[3] !== 1 && TOPO.inPoly(p[0], p[1], f.pts));
        t = f.tin = { pts: corners.concat(keep), splits: [], top0: top };
      }
      return t;
    },
    topoContours(f) {
      const M = this.topoMetrics(f), lo = M.topMin, hi = M.topMax, out = []; const pri = (f.contour && f.contour.primary) || 1000, sec = (f.contour && f.contour.secondary) || 200;
      if (!isFinite(lo) || hi - lo < 1) return out; const mesh = M.mesh;
      for (const c of TOPO.contours(mesh, sec)) if (c.segs.length) out.push({ z: c.z, primary: Math.abs(c.z / pri - Math.round(c.z / pri)) < 1e-6, segs: c.segs });
      return out;
    },
    topoShaped(f) { if (!f || f.sub !== 'topo' || !f.tin) return false; const t = this.topoTin(f); return t.pts.length > f.pts.length || t.pts.some((p) => Math.abs(p[2] - t.pts[0][2]) > 0.5); },
    topoMesh(f) { const t = this.topoTin(f), top = this.floorZ(f).z1, key = JSON.stringify([f.pts, t.pts, t.splits]); this._tm = this._tm || new Map(); const c = this._tm.get(f.id); if (c && c.key === key) return c.m; const m = TOPO.build([f.pts], t, { base: top }); this._tm.set(f.id, { key, m }); return m; },
    topoMetrics(f) {
      const t = this.topoTin(f), top = this.floorZ(f).z1, th = f.thick || 1500, M = TOPO.metrics([f.pts], t, th, { base: top }); let ex = 0;
      for (const k of f.excav || []) { const g = this.floor(+k.slice(1)); if (g && k[0] === 'f') ex += TOPO.excavation(M.mesh, g.pts, this.floorZ(g).z0, th); }
      let slope = null; if (M.top === null) { let mx = 0; for (const tr of M.mesh.T) { const a = M.mesh.V[tr[0]], b = M.mesh.V[tr[1]], c = M.mesh.V[tr[2]], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const h = Math.hypot(nx, ny); if (Math.abs(nz) > 1e-9) mx = Math.max(mx, h / Math.abs(nz)); } slope = Math.atan(mx) * 180 / Math.PI; }
      const subA = (f.subs || []).reduce((s, q) => s + Math.abs(TOPO.polyArea(q.pts)) / 1e6, 0);
      return Object.assign(M, { excavation: ex, netVolume: Math.max(0, M.volume - ex), slope, subArea: subA });
    },
    flipWall(id) {
      const w = this.wall(id); if (!w) return false; const L = this.length(w); [w.a, w.b] = [w.b, w.a]; if (w.bulge) w.bulge = -w.bulge; const ja = w.jA, jb = w.jB; delete w.jA; delete w.jB; if (jb) w.jA = jb; if (ja) w.jB = ja;
      for (const o of this.openingsOf(id)) { o.t = L - o.t; o.hand = -(o.hand || 1); o.swing = -(o.swing || 1); } for (const c of this.wcuts || []) if (c.wall === id) for (const pt of c.pts) pt[0] = L - pt[0]; return true;
    },
    /* sao chép tường (cùng cửa) qua phép biến đổi điểm fn; mirror=true thì đổi hướng bản lề cửa và ext/int */
    copyWallsXf(ids, fn, mirror) {
      const map = new Map(), out = []; for (const id of ids) { const w = this.wall(id); if (!w) continue; const w2 = Object.assign({}, JSON.parse(JSON.stringify(w)), { id: this.nextId++, a: fn(w.a), b: fn(w.b) }); if (mirror) { w2.loc = w.loc === 'ext' ? 'int' : w.loc === 'int' ? 'ext' : w.loc; if (w2.bulge) w2.bulge = -w2.bulge; } this.walls.push(w2); map.set(id, w2.id); out.push(w2); }
      for (const o of this.openings.slice()) if (map.has(o.wall)) this.openings.push(Object.assign({}, JSON.parse(JSON.stringify(o)), { id: (this.eseq.open = (this.eseq.open || 0) + 1), wall: map.get(o.wall), hand: mirror ? -(o.hand || 1) : o.hand }));
      return out;
    },
  });
  /* ===== Cấu kiện (đồ đạc, thiết bị), Đường mô hình, Mặt phẳng tham chiếu, Chữ 3D ===== */
  const box = (x0, y0, x1, y1, z0, z1, color) => ({ x0, y0, x1, y1, z0, z1, color });
  const COMP_LIB = {
    bed: { name: 'Double bed', w: 1600, d: 2000, h: 600, color: '#b8957a', parts: (w, d, h) => [box(-w / 2, -d / 2, w / 2, d / 2, 0, 350, '#8a6a4f'), box(-w / 2 + 40, -d / 2 + 120, w / 2 - 40, d / 2 - 20, 350, 480, '#e9e4dc'), box(-w / 2, -d / 2, w / 2, -d / 2 + 80, 0, h, '#6e523c'), box(-w / 2 + 120, -d / 2 + 160, -40, -d / 2 + 560, 480, 560, '#f6f3ee'), box(40, -d / 2 + 160, w / 2 - 120, -d / 2 + 560, 480, 560, '#f6f3ee')] },
    sofa: { name: '3-seat sofa', w: 2100, d: 900, h: 820, color: '#7c8aa0', parts: (w, d, h) => [box(-w / 2, -d / 2, w / 2, d / 2, 0, 420, '#66748a'), box(-w / 2, -d / 2, w / 2, -d / 2 + 200, 420, h), box(-w / 2, -d / 2, -w / 2 + 180, d / 2, 420, 620), box(w / 2 - 180, -d / 2, w / 2, d / 2, 420, 620)] },
    armchair: { name: 'Armchair', w: 850, d: 850, h: 820, color: '#8f7a68', parts: (w, d, h) => [box(-w / 2, -d / 2, w / 2, d / 2, 0, 420), box(-w / 2, -d / 2, w / 2, -d / 2 + 180, 420, h), box(-w / 2, -d / 2, -w / 2 + 150, d / 2, 420, 620), box(w / 2 - 150, -d / 2, w / 2, d / 2, 420, 620)] },
    dtable: { name: 'Dining table', w: 1600, d: 900, h: 750, color: '#a9825a', parts: (w, d, h) => [box(-w / 2, -d / 2, w / 2, d / 2, h - 40, h), box(-w / 2 + 40, -d / 2 + 40, -w / 2 + 100, -d / 2 + 100, 0, h - 40), box(w / 2 - 100, -d / 2 + 40, w / 2 - 40, -d / 2 + 100, 0, h - 40), box(-w / 2 + 40, d / 2 - 100, -w / 2 + 100, d / 2 - 40, 0, h - 40), box(w / 2 - 100, d / 2 - 100, w / 2 - 40, d / 2 - 40, 0, h - 40)] },
    chair: { name: 'Chair', w: 450, d: 450, h: 900, color: '#9b7b57', parts: (w, d, h) => [box(-w / 2, -d / 2, w / 2, d / 2, 420, 460), box(-w / 2, -d / 2, -w / 2 + 40, -d / 2 + 40, 0, 420), box(w / 2 - 40, -d / 2, w / 2, -d / 2 + 40, 0, 420), box(-w / 2, d / 2 - 40, -w / 2 + 40, d / 2, 0, 420), box(w / 2 - 40, d / 2 - 40, w / 2, d / 2, 0, 420), box(-w / 2, -d / 2, w / 2, -d / 2 + 40, 460, h)] },
    desk: { name: 'Desk', w: 1400, d: 650, h: 750, color: '#8d8f94', parts: (w, d, h) => [box(-w / 2, -d / 2, w / 2, d / 2, h - 35, h), box(-w / 2, -d / 2, -w / 2 + 40, d / 2, 0, h - 35), box(w / 2 - 40, -d / 2, w / 2, d / 2, 0, h - 35)] },
    wardrobe: { name: 'Wardrobe', w: 1200, d: 600, h: 2200, color: '#c4b8a6', parts: (w, d, h) => [box(-w / 2, -d / 2, w / 2, d / 2, 0, h)] },
    tvcab: { name: 'TV cabinet', w: 1800, d: 400, h: 450, color: '#6a6e76', parts: (w, d, h) => [box(-w / 2, -d / 2, w / 2, d / 2, 100, h, '#6a6e76'), box(-w / 2, -d / 2, -w / 2 + 40, d / 2, 0, 100), box(w / 2 - 40, -d / 2, w / 2, d / 2, 0, 100)] },
    toilet: { name: 'Toilet', w: 400, d: 700, h: 800, color: '#eeeeee', parts: (w, d, h) => [box(-w / 2, -d / 2, w / 2, -d / 2 + 200, 300, h), box(-w / 2 + 20, -d / 2 + 200, w / 2 - 20, d / 2, 0, 400)] },
    basin: { name: 'Washbasin', w: 600, d: 480, h: 850, color: '#eeeeee', parts: (w, d, h) => [box(-w / 2, -d / 2, w / 2, d / 2, 0, h - 150, '#cfc7bb'), box(-w / 2, -d / 2, w / 2, d / 2, h - 150, h)] },
    bathtub: { name: 'Bathtub', w: 1700, d: 750, h: 550, color: '#f2f2f2', parts: (w, d, h) => [box(-w / 2, -d / 2, w / 2, d / 2, 0, h)] },
    counter: { name: 'Kitchen cabinet', w: 2400, d: 600, h: 900, color: '#d8d2c8', parts: (w, d, h) => [box(-w / 2, -d / 2, w / 2, d / 2, 0, h - 40, '#d8d2c8'), box(-w / 2 - 10, -d / 2 - 10, w / 2 + 10, d / 2 + 10, h - 40, h, '#55585f')] },
    fridge: { name: 'Refrigerator', w: 700, d: 700, h: 1800, color: '#c9ccd2', parts: (w, d, h) => [box(-w / 2, -d / 2, w / 2, d / 2, 0, h)] },
    block: { name: 'Arbitrary mass', w: 1000, d: 1000, h: 1000, color: '#a0a8b8', parts: (w, d, h) => [box(-w / 2, -d / 2, w / 2, d / 2, 0, h)] },
  };
  Object.assign(BimDoc.prototype, {
    COMP_DEF(kind) { return COMP_LIB[kind] || COMP_LIB.block; },
    comp(id) { return this.comps.find((c) => c.id === id); },
    addComp(kind, p, props) { if (kind === 'fam') return props && props.fam ? this.addFamComp(props.fam, props.ftype, p, props) : null; const L = COMP_LIB[kind]; if (!L) return null; const id = (this.eseq.comp = (this.eseq.comp || 0) + 1), c = Object.assign({ id, kind, p: [p[0], p[1]], w: L.w, d: L.d, h: L.h, rot: 0, base: this.levels[0].id, baseOff: 0, color: L.color, mark: '' }, props || {}); c.id = id; this.comps.push(c); return c; },
    setComp(id, p) { const c = this.comp(id); if (!c) return false; for (const k of ['w', 'd', 'h']) if (p[k] !== undefined) { if (!(+p[k] > 0)) return false; c[k] = +p[k]; } if (p.rot !== undefined) c.rot = +p.rot || 0; if (p.baseOff !== undefined) c.baseOff = +p.baseOff || 0; if (p.px !== undefined) c.p[0] = +p.px || 0; if (p.py !== undefined) c.p[1] = +p.py || 0; if (p.color) c.color = p.color; if (p.mark !== undefined) c.mark = String(p.mark); if (p.base !== undefined) c.base = this.level(+p.base).id; return applyExtra(c, p, ['comments', 'phase', 'phaseDem']); },
    removeComp(id) { const n = this.comps.length; this.comps = this.comps.filter((c) => c.id !== id); return n !== this.comps.length; },
    compOutline(c) { if (c.kind === 'fam') { const b = this.famBuild(c).bbox; return this._rotBox(c, b.x0, b.y0, b.x1, b.y1); } return this._rotBox(c, -c.w / 2, -c.d / 2, c.w / 2, c.d / 2); },
    _rotBox(c, x0, y0, x1, y1) { const a = (c.rot || 0) * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), R = (x, y) => [c.p[0] + x * co - y * si, c.p[1] + x * si + y * co]; return [R(x0, y0), R(x1, y0), R(x1, y1), R(x0, y1)]; },
    compParts(c) {
      if (c.kind === 'fam') { const b = this.famBuild(c), z0 = this.level(c.base).elev + (c.baseOff || 0), a = (c.rot || 0) * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), R = (q) => [c.p[0] + q[0] * co - q[1] * si, c.p[1] + q[0] * si + q[1] * co];
        return b.solids.map((q) => ({ poly: q.poly.map(R), z0: z0 + q.z0, z1: z0 + q.z1, color: q.color || (q.mat ? this.matShade(q.mat, c.color) : c.color) })); }
      const L = COMP_LIB[c.kind]; if (!L) return []; const z0 = this.level(c.base).elev + (c.baseOff || 0); return L.parts(c.w, c.d, c.h).map((b) => ({ poly: this._rotBox(c, b.x0, b.y0, b.x1, b.y1), z0: z0 + b.z0, z1: z0 + b.z1, color: b.color || c.color })); },
    compZ(c) { const z0 = this.level(c.base).elev + (c.baseOff || 0); if (c.kind === 'fam') { const b = this.famBuild(c).bbox; return { z0: z0 + b.z0, z1: z0 + b.z1 }; } return { z0, z1: z0 + c.h }; },
    /* ===== FAMILY (file .kbf): kho family của project, instance = comp {kind:'fam', fam, ftype, fp} ===== */
    family(name) { return (this.families || {})[name] || null; },
    familyNames() { return Object.keys(this.families || {}).sort((a, b) => a.localeCompare(b)); },
    familyUses(name) { return this.comps.filter((c) => c.kind === 'fam' && c.fam === name).length + this.openings.filter((o) => o.fam === name).length; },
    /* nạp family vào project. replace=false mà đã có cùng tên → {ok:false, err:'exists'} */
    loadFamily(fam, o) {
      o = o || {}; const e = FAM.validate(fam); if (e.length) return { ok: false, err: 'invalid', msg: e[0] }; const old = this.families[fam.name];
      if (old && !o.replace) return { ok: false, err: 'exists' }; const f = JSON.parse(JSON.stringify(fam)); f.rev = (old ? (old.rev || 1) : 0) + 1; this.families[f.name] = f; this._famCache = null; return { ok: true, name: f.name, replaced: !!old };
    },
    removeFamily(name) { if (!this.families[name]) return false; if (this.familyUses(name)) return false; delete this.families[name]; this._famCache = null; return true; },
    /* sửa family đã nạp (trình soạn thảo): thay thế nội dung, đổi tên được; instance đi theo; type không còn thì lùi về type đầu */
    updateFamily(oldName, fam) {
      const e = FAM.validate(fam); if (e.length) return { ok: false, err: 'invalid', msg: e[0] }; const old = this.families[oldName]; if (!old) return { ok: false, err: 'none' };
      if (fam.name !== oldName && this.families[fam.name]) return { ok: false, err: 'exists' };
      const f = JSON.parse(JSON.stringify(fam)); f.rev = (old.rev || 1) + 1; delete this.families[oldName]; this.families[f.name] = f;
      for (const c of this.comps) if (c.kind === 'fam' && c.fam === oldName) { c.fam = f.name; if (!f.types.some((t) => t.name === c.ftype)) c.ftype = f.types[0].name; }
      for (const o of this.openings) if (o.fam === oldName) { o.fam = f.name; if (!f.types.some((t) => t.name === o.ftype)) o.ftype = f.types[0].name; }
      this._famCache = null; for (const o of this.openings) if (o.fam === f.name) this.syncFamOpening(o); return { ok: true, name: f.name };
    },
    /* kết quả dựng (có nhớ đệm) của một instance: c.fam / c.ftype / c.fp */
    famBuild(c) {
      const f = this.families[c.fam]; if (!f) return { vals: {}, solids: [], bbox: { x0: -250, y0: -250, x1: 250, y1: 250, z0: 0, z1: 500, w: 500, d: 500, h: 500 }, errors: ['Thiếu family ' + c.fam] };
      const key = c.fam + '|' + f.rev + '|' + c.ftype + '|' + JSON.stringify(c.fp || {}); if (!this._famCache) this._famCache = new Map(); let r = this._famCache.get(key);
      if (!r) { r = FAM.build(f, c.ftype, c.fp || {}); if (this._famCache.size > 400) this._famCache.clear(); this._famCache.set(key, r); } return r;
    },
    famDefaultType(name) { const f = this.families[name]; return f && f.types[0] ? f.types[0].name : ''; },
    addFamComp(famName, typeName, p, props) {
      const f = this.families[famName]; if (!f) return null; const ty = f.types.some((t) => t.name === typeName) ? typeName : f.types[0].name, id = (this.eseq.comp = (this.eseq.comp || 0) + 1);
      const c = Object.assign({ id, kind: 'fam', fam: famName, ftype: ty, fp: {}, p: [p[0], p[1]], w: 0, d: 0, h: 0, rot: 0, base: this.levels[0].id, baseOff: 0, color: '#b8b0a4', mark: '' }, props || {}); c.id = id; c.kind = 'fam'; c.fam = famName;
      if (!f.types.some((t) => t.name === c.ftype)) c.ftype = ty; if (!c.fp) c.fp = {}; const b = this.famBuild(c).bbox; c.w = b.w; c.d = b.d; c.h = b.h; this.comps.push(c); return c;
    },
    setFamType(id, typeName) { const c = this.comp(id); if (!c || c.kind !== 'fam') return false; const f = this.families[c.fam]; if (!f || !f.types.some((t) => t.name === typeName)) return false; c.ftype = typeName; const b = this.famBuild(c).bbox; c.w = b.w; c.d = b.d; c.h = b.h; return true; },
    /* ----- cửa đi / cửa sổ dạng family (host = tường): lỗ mở lấy Width/Height/Sill từ tham số family ----- */
    _openFamArgs(o) { const w = this.wall(o.wall), g = w && this.group(w.grp), fp = Object.assign({}, o.fp); const f = this.families[o.fam]; if (f && f.params.some((q) => q.name === 'Wall_Thick' && q.inst) && g) fp.Wall_Thick = g.thickMm; return { fam: o.fam, ftype: o.ftype, fp }; },
    famOpenBuild(o) { return this.famBuild(this._openFamArgs(o)); },
    _famOpenSize(o) { const b = this.famOpenBuild(o), v = b.vals; return { w: +v.Width > 0 ? +v.Width : b.bbox.w, h: +v.Height > 0 ? +v.Height : b.bbox.h, sill: +v.Sill >= 0 ? +v.Sill : 0 }; },
    addFamOpening(famName, ftype, wallId, t, props) {
      const f = this.families[famName]; if (!f) return null; const host = FAM.CATEGORIES[f.category]; if (!host || host.host !== 'wall') return null;
      const kind = f.category === 'Doors' ? 'door' : 'window', tn = f.types.some((q) => q.name === ftype) ? ftype : f.types[0].name, tmp = { wall: wallId, fam: famName, ftype: tn, fp: {} }, sz = this._famOpenSize(tmp);
      const o = this.addOpening(kind, wallId, t, Object.assign({ fam: famName, ftype: tn, fp: {} }, sz, props || {})); return o;
    },
    /* đồng bộ lỗ mở theo tham số family; false nếu không đủ chỗ (giữ nguyên) */
    syncFamOpening(o) { const sz = this._famOpenSize(o), n = Object.assign({}, o, sz); if (!this._openFits(n, n.t, o.id)) return false; Object.assign(o, sz); return true; },
    setOpenFamType(id, typeName) { const o = this.opening(id), f = o && this.families[o.fam]; if (!f || !f.types.some((t) => t.name === typeName)) return false; const keep = o.ftype; o.ftype = typeName; if (!this.syncFamOpening(o)) { o.ftype = keep; return false; } return true; },
    setOpenFamInst(id, name, value) {
      const o = this.opening(id), f = o && this.families[o.fam], pr = f && f.params.find((q) => q.name === name && q.inst); if (!pr || pr.formula || name === 'Wall_Thick') return false;
      let v; try { v = FAM.coerce(pr.kind, value); } catch (e) { return false; } const keep = o.fp; o.fp = Object.assign({}, o.fp, { [name]: v }); if (!this.syncFamOpening(o)) { o.fp = keep; return false; } return true;
    },
    /* khối 3D của family cửa trong khung tường: x dọc tường, y ngang tường, z từ ngưỡng cửa */
    openingFamParts(o) {
      const g = this.openingGeom(o); if (!g) return []; const b = this.famOpenBuild(o), P = (q) => [g.c[0] + g.u[0] * q[0] + g.n[0] * q[1], g.c[1] + g.u[1] * q[0] + g.n[1] * q[1]];
      return b.solids.map((q) => ({ poly: q.poly.map(P), z0: g.z0 + q.z0, z1: g.z0 + q.z1, color: q.color || (q.mat ? this.matShade(q.mat, o.color) : o.color), glass: /k[ií]nh|glass/i.test(q.name || '') }));
    },
    setFamInst(id, name, value) {
      const c = this.comp(id); if (!c || c.kind !== 'fam') return false; const f = this.families[c.fam], pr = f && f.params.find((q) => q.name === name && q.inst); if (!pr || pr.formula) return false;
      let v; try { v = FAM.coerce(pr.kind, value); } catch (e) { return false; } c.fp = Object.assign({}, c.fp, { [name]: v }); const b = this.famBuild(c).bbox; c.w = b.w; c.d = b.d; c.h = b.h; return true;
    },
    /* đường mô hình: đoạn 3D nằm ngang ở cao độ base + off */
    mline(id) { return this.mlines.find((c) => c.id === id); },
    addMLine(a, b, props) { if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 10) return null; const id = (this.eseq.mline = (this.eseq.mline || 0) + 1), m = Object.assign({ id, a: [a[0], a[1]], b: [b[0], b[1]], base: this.levels[0].id, off: 0, color: '#ffb454' }, props || {}); m.id = id; this.mlines.push(m); return m; },
    setMLine(id, p) { const m = this.mline(id); if (!m) return false; if (p.off !== undefined) m.off = +p.off || 0; if (p.color) m.color = p.color; if (p.base !== undefined) m.base = this.level(+p.base).id; return true; },
    removeMLine(id) { const n = this.mlines.length; this.mlines = this.mlines.filter((c) => c.id !== id); return n !== this.mlines.length; },
    mlineZ(m) { return this.level(m.base).elev + (m.off || 0); },
    refplane(id) { return this.refs.find((c) => c.id === id); },
    addRef(a, b, name) { if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 10) return null; const id = (this.eseq.ref = (this.eseq.ref || 0) + 1), r = { id, a: [a[0], a[1]], b: [b[0], b[1]], name: name || 'Plane ' + id, base: this.levels[0].id }; this.refs.push(r); return r; },
    setRef(id, p) { const r = this.refplane(id); if (!r) return false; if (p.name !== undefined) r.name = String(p.name); return true; },
    removeRef(id) { const n = this.refs.length; this.refs = this.refs.filter((c) => c.id !== id); return n !== this.refs.length; },
    t3d(id) { return this.texts3d.find((c) => c.id === id); },
    addText3d(p, text, props) { const id = (this.eseq.t3d = (this.eseq.t3d || 0) + 1), t = Object.assign({ id, p: [p[0], p[1]], text: text || '3D Text', size: 400, thick: 80, rot: 0, base: this.levels[0].id, baseOff: 0, color: '#d9dee8' }, props || {}); t.id = id; this.texts3d.push(t); return t; },
    setText3d(id, p) { const t = this.t3d(id); if (!t) return false; if (p.text !== undefined) { if (!String(p.text).trim()) return false; t.text = String(p.text); } for (const k of ['size', 'thick']) if (p[k] !== undefined) { if (!(+p[k] > 0)) return false; t[k] = +p[k]; } if (p.rot !== undefined) t.rot = +p.rot || 0; if (p.baseOff !== undefined) t.baseOff = +p.baseOff || 0; if (p.px !== undefined) t.p[0] = +p.px || 0; if (p.py !== undefined) t.p[1] = +p.py || 0; if (p.color) t.color = p.color; if (p.base !== undefined) t.base = this.level(+p.base).id; return true; },

    removeKey(key) { this.removeJoinsOf(key); const id = +key.slice(1), M = { w: 'removeWalls', o: 'removeOpening', f: 'removeFloor', c: 'removeColumn', t: 'removeStair', r: 'removeRailing', m: 'removeRoom', a: 'removeArea', q: 'removeSep', n: 'removeNote', k: 'removeComp', g: 'removeShaft', u: 'removeUnder', v: 'removeCurtain', l: 'removeMLine', p: 'removeRef', x: 'removeText3d', s: 'removeSection' }[key[0]]; if (!M || !this[M]) return false; return key[0] === 'w' ? (this.removeWalls([id]), true) : this[M](id); },
    mgroup(id) { return this.mgroups.find((c) => c.id === id); },
    mgroupOf(key) { return this.mgroups.find((g) => g.members.includes(key)); },
    addMGroup(members, name) { const m = Array.from(new Set(members || [])).filter((k) => !this.mgroupOf(k)); if (m.length < 2) return null; const id = (this.eseq.mgrp = (this.eseq.mgrp || 0) + 1), g = { id, name: name || 'Group ' + id, members: m }; this.mgroups.push(g); return g; },
    setMGroup(id, p) { const g = this.mgroup(id); if (!g) return false; if (p.name !== undefined && String(p.name).trim()) g.name = String(p.name); return true; },
    removeMGroup(id) { const n = this.mgroups.length; this.mgroups = this.mgroups.filter((c) => c.id !== id); return n !== this.mgroups.length; },
    under(id) { return this.unders.find((c) => c.id === id); },
    addUnder(kind, props) { if (kind !== 'img' && kind !== 'cad') return null; const id = (this.eseq.und = (this.eseq.und || 0) + 1), t = Object.assign({ kind, name: kind === 'img' ? 'Image ' + id : 'CAD ' + id, base: this.levels[0].id, p: [0, 0], w: 5000, h: 5000, opacity: 0.6, pin: false }, props || {}); t.id = id; if (kind === 'cad') { t.lines = t.lines || []; this.fitUnder(t); } this.unders.push(t); return t; },
    fitUnder(t) { let a = [Infinity, Infinity, -Infinity, -Infinity]; for (const pl of t.lines) for (const q of pl) { a[0] = Math.min(a[0], q[0]); a[1] = Math.min(a[1], q[1]); a[2] = Math.max(a[2], q[0]); a[3] = Math.max(a[3], q[1]); } t.bb = Number.isFinite(a[0]) ? a : null; },
    setUnder(id, p) { const t = this.under(id); if (!t) return false; if (p.name !== undefined) t.name = String(p.name); for (const k of ['w', 'h']) if (p[k] !== undefined) { if (!(+p[k] > 0)) return false; t[k] = +p[k]; } if (p.opacity !== undefined) t.opacity = Math.max(0.05, Math.min(1, +p.opacity)); if (p.px !== undefined) t.p[0] = +p.px || 0; if (p.py !== undefined) t.p[1] = +p.py || 0; if (p.base !== undefined) t.base = +p.base; if (p.pin !== undefined) t.pin = !!(+p.pin || p.pin === true); return true; },
    removeUnder(id) { const n = this.unders.length; this.unders = this.unders.filter((c) => c.id !== id); return n !== this.unders.length; },
    shaft(id) { return this.shafts.find((c) => c.id === id); },
    addShaft(pts, props) { if (!pts || pts.length < 3 || Math.abs(shoelace(pts)) < 1) return null; const id = (this.eseq.shaft = (this.eseq.shaft || 0) + 1), t = Object.assign({ name: 'Shaft ' + id, base: this.levels[0].id, top: this.levels[this.levels.length - 1].id }, props || {}); t.id = id; t.pts = pts.map((q) => [q[0], q[1]]); this.shafts.push(t); return t; },
    setShaft(id, p) { const t = this.shaft(id); if (!t) return false; if (p.name !== undefined) t.name = String(p.name); if (p.base !== undefined) t.base = +p.base; if (p.top !== undefined) t.top = +p.top; if (p.baseOff !== undefined) t.baseOff = +p.baseOff || 0; if (p.topOff !== undefined) t.topOff = +p.topOff || 0; return true; },
    removeShaft(id) { const n = this.shafts.length; this.shafts = this.shafts.filter((c) => c.id !== id); return n !== this.shafts.length; },
    /* các lỗ (đa giác) cắt vào sàn f: giếng có cao độ sàn nằm trong [mức đáy, mức đỉnh] */
    holeObjs(f) { const z = this.floorZ(f), out = []; for (const s of this.shafts) { if (s.floor) { if (s.floor === f.id) out.push(this._effShaft(s, f)); continue; } if (s.only && (f.sub || 'floor') !== s.only) continue; const sz = this.shaftZ(s), top = f.sub === 'roof' ? this.floorZv(f).z1 : z.z1; if (top >= sz.z0 - 1 && z.z0 <= sz.z1 + 1) out.push(this._effShaft(s, f)); } return out; },
    holesFor(f) { return this.holeObjs(f).map((s) => s.pts); },
    /* lỗ By Face luôn VUÔNG GÓC mặt host: đổi độ dốc mái thì pháp tuyến đổi theo, và kích thước thật của lỗ theo hướng dốc được giữ (hình chiếu mặt bằng co/giãn quanh tâm lỗ) */
    _effShaft(s, f) {
      if (!s.fn || f.form !== 'fp') return s; const F = this.roofFacets(f); if (!F || !F.facets) return s; let cx = 0, cy = 0; for (const q of s.pts) { cx += q[0]; cy += q[1]; } cx /= s.pts.length; cy /= s.pts.length;
      const fc = F.facets.find((x) => pip([cx, cy], x.poly)); if (!fc || !fc.pl) return s; const A = fc.pl, nz = 1 / Math.sqrt(1 + A.t * A.t), k = nz / (s.fn[2] || 1), d = A.n;
      const pts = s.pts.map((q) => { const dx = q[0] - cx, dy = q[1] - cy, c = dx * d[0] + dy * d[1]; return [q[0] + (k - 1) * c * d[0], q[1] + (k - 1) * c * d[1]]; });
      return Object.assign({}, s, { pts, fn: [-A.t * d[0] * nz, -A.t * d[1] * nz, nz] });
    },
    curtain(id) { return this.curtains.find((c) => c.id === id); },
    addCurtain(a, b, props) { if (dist(a, b) < 300) return null; const id = (this.eseq.curt = (this.eseq.curt || 0) + 1), t = Object.assign({ base: this.levels[0].id, baseOff: 0, h: 3000, spU: 1500, spV: 1000, mw: 50, md: 100, glaze: 0.45, color: '#8fb8d8', mcolor: '#3a3f4a', mull: true, mark: '' }, props || {}); t.id = id; t.a = [a[0], a[1]]; t.b = [b[0], b[1]]; this.curtains.push(t); return t; },
    setCurtain(id, p) { const t = this.curtain(id); if (!t) return false; for (const k of ['h', 'spU', 'spV', 'mw', 'md']) if (p[k] !== undefined) { if (!(+p[k] > 0)) return false; t[k] = +p[k]; } if (p.baseOff !== undefined) t.baseOff = +p.baseOff || 0; if (p.glaze !== undefined) t.glaze = Math.max(0, Math.min(1, +p.glaze)); if (p.mull !== undefined) t.mull = !!(+p.mull || p.mull === true); for (const k of ['color', 'mcolor', 'mark']) if (p[k] !== undefined) t[k] = String(p[k]); if (p.base !== undefined) t.base = +p.base; return true; },
    removeCurtain(id) { const n = this.curtains.length; this.curtains = this.curtains.filter((c) => c.id !== id); return n !== this.curtains.length; },
    curtainZ(t) { const z0 = this.level(t.base).elev + (t.baseOff || 0); return { z0, z1: z0 + t.h }; },
    /* hộp 3D của vách kính: kính + nẹp đứng/ngang */
    curtainGrid(t) { const L = dist(t.a, t.b), nU = Math.max(1, Math.round(L / t.spU)), nV = Math.max(1, Math.round(t.h / t.spV)), auto = (n, len) => Array.from({ length: n + 1 }, (_, i) => len * i / n); return { L, us: t.us || auto(nU, L), vs: t.vs || auto(nV, t.h) }; },
    addCurtainCut(id, axis, v) { const t = this.curtain(id); if (!t) return false; const g = this.curtainGrid(t), len = axis === 'u' ? g.L : t.h, key = axis === 'u' ? 'us' : 'vs', arr = g[key].slice(); if (!(v > 50 && v < len - 50) || arr.some((x) => Math.abs(x - v) < 50)) return false; arr.push(v); arr.sort((a, b) => a - b); t[axis === 'u' ? 'us' : 'vs'] = arr; if (axis === 'u' && !t.us) t.us = arr; if (axis === 'v' && !t.vs) t.vs = arr; if (axis === 'u' && !t.vs) t.vs = g.vs; if (axis === 'v' && !t.us) t.us = g.us; return true; },
    toggleCurtainMull(id, s) { const t = this.curtain(id); if (!t) return false; const g = this.curtainGrid(t); let best = -1, bd = 1e9; g.us.forEach((x, i) => { const d = Math.abs(x - s); if (d < bd) { bd = d; best = i; } }); if (best < 0 || bd > 400) return false; if (!t.us) { t.us = g.us; t.vs = g.vs; } const pos = Math.round(g.us[best]); t.rm = (t.rm || []); const k = t.rm.indexOf(pos); if (k >= 0) t.rm.splice(k, 1); else t.rm.push(pos); return true; },
    resetCurtainGrid(id) { const t = this.curtain(id); if (!t) return false; delete t.us; delete t.vs; delete t.rm; return true; },
    curtainBoxes(t) { const gr = this.curtainGrid(t), L = gr.L, u = [(t.b[0] - t.a[0]) / L, (t.b[1] - t.a[1]) / L], z = this.curtainZ(t), boxes = [], rm = new Set((t.rm || []).map((x) => Math.round(x))); boxes.push({ s0: 0, s1: L, z0: z.z0, z1: z.z1, d: 20, glass: true });
      if (t.mull) { for (const s of gr.us) { if (rm.has(Math.round(s))) continue; boxes.push({ s0: Math.max(0, s - t.mw / 2), s1: Math.min(L, s + t.mw / 2), z0: z.z0, z1: z.z1, d: t.md }); } for (const vv of gr.vs) { const zz = z.z0 + vv; boxes.push({ s0: 0, s1: L, z0: Math.max(z.z0, zz - t.mw / 2), z1: Math.min(z.z1, zz + t.mw / 2), d: t.md }); } } return { L, u, boxes }; },
    removeText3d(id) { const n = this.texts3d.length; this.texts3d = this.texts3d.filter((c) => c.id !== id); return n !== this.texts3d.length; },
  });
  /* đọc DXF văn bản: LINE, LWPOLYLINE, POLYLINE(+VERTEX), CIRCLE, ARC → danh sách polyline [[x,y],...] */
  function parseDxf(text) {
    const L = String(text).split(/\r?\n/), pairs = []; for (let i = 0; i + 1 < L.length; i += 2) pairs.push([parseInt(L[i].trim(), 10), L[i + 1].trim()]);
    const out = []; let i = 0, inEnt = false;
    const arcPts = (cx, cy, r, a0, a1) => { while (a1 <= a0) a1 += 360; const n = Math.max(6, Math.ceil((a1 - a0) / 10)), pts = []; for (let k = 0; k <= n; k++) { const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return pts; };
    const ent = () => { const t = pairs[i][1], d = []; i++; while (i < pairs.length && pairs[i][0] !== 0) { d.push(pairs[i]); i++; } return { t, d }; };
    while (i < pairs.length) {
      const [c, v] = pairs[i]; if (c === 0 && v === 'SECTION') { i++; if (pairs[i] && pairs[i][0] === 2) inEnt = pairs[i][1] === 'ENTITIES'; continue; } if (c === 0 && v === 'ENDSEC') { inEnt = false; i++; continue; }
      if (!inEnt || c !== 0) { i++; continue; }
      const e = ent(), g = (code) => { const r = e.d.find((q) => q[0] === code); return r ? parseFloat(r[1]) : NaN; };
      if (e.t === 'LINE') { const a = [g(10), g(20)], b = [g(11), g(21)]; if (a.concat(b).every(Number.isFinite)) out.push([a, b]); }
      else if (e.t === 'CIRCLE') { const cx = g(10), cy = g(20), r = g(40); if ([cx, cy, r].every(Number.isFinite)) out.push(arcPts(cx, cy, r, 0, 360)); }
      else if (e.t === 'ARC') { const cx = g(10), cy = g(20), r = g(40), a0 = g(50), a1 = g(51); if ([cx, cy, r, a0, a1].every(Number.isFinite)) out.push(arcPts(cx, cy, r, a0, a1)); }
      else if (e.t === 'LWPOLYLINE') { const pts = []; let x = null; for (const [cc, vv] of e.d) { if (cc === 10) x = parseFloat(vv); else if (cc === 20 && x !== null) { pts.push([x, parseFloat(vv)]); x = null; } } const closed = (g(70) | 0) & 1; if (pts.length > 1) { if (closed) pts.push(pts[0].slice()); out.push(pts); } }
      else if (e.t === 'POLYLINE') { const closed = (g(70) | 0) & 1, pts = []; while (i < pairs.length && pairs[i][1] === 'VERTEX') { const q = ent(); const vx = q.d.find((r) => r[0] === 10), vy = q.d.find((r) => r[0] === 20); if (vx && vy) pts.push([parseFloat(vx[1]), parseFloat(vy[1])]); } if (pts.length > 1) { if (closed) pts.push(pts[0].slice()); out.push(pts); } }
    }
    return out;
  }
  /* ===== hình học dùng cho Join Geometry ===== */
  function ptInPoly(p, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function distSeg(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0; return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); }
  function distPoly(p, P) { let m = Infinity; for (let i = 0; i < P.length; i++) m = Math.min(m, distSeg(p, P[i], P[(i + 1) % P.length])); return m; }
  function segT(a, b, c, d) { const r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], den = r[0] * q[1] - r[1] * q[0]; if (Math.abs(den) < 1e-9) return null; const t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return t > 0 && t < 1 && u >= 0 && u <= 1 ? t : null; }
  function polysOverlap(P, Q) { for (const p of P) if (ptInPoly(p, Q) && distPoly(p, Q) > 0.5) return true; for (const q of Q) if (ptInPoly(q, P) && distPoly(q, P) > 0.5) return true; for (let i = 0; i < P.length; i++) for (let j = 0; j < Q.length; j++) if (segT(P[i], P[(i + 1) % P.length], Q[j], Q[(j + 1) % Q.length]) !== null && segT(Q[j], Q[(j + 1) % Q.length], P[i], P[(i + 1) % P.length]) !== null) return true; const c = (X) => [X.reduce((a, q) => a + q[0], 0) / X.length, X.reduce((a, q) => a + q[1], 0) / X.length]; return ptInPoly(c(P), Q) || ptInPoly(c(Q), P); }

  /* nét giao của khối `own` (lăng trụ poly,z0,z1) với các khối nối vols: đường đứng tại chỗ hai mặt đứng cắt nhau + đường ngang tại chỗ mặt ngang của khối này cắt mặt đứng của khối kia (và ngược lại).
     Các nét này không thuộc cạnh riêng của khối nào (cạnh riêng nằm chìm trong khối kia) nên phải tính thêm. Mỗi cặp chỉ sinh một lần: chỉ khi ownKey < v.key. */
  function clipEdgeToPoly(a, b, Q) {
    const ts = [0, 1]; for (let j = 0; j < Q.length; j++) { const t = segT(a, b, Q[j], Q[(j + 1) % Q.length]); if (t !== null) ts.push(t); } ts.sort((x, y) => x - y); const out = [], at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let i = 0; i + 1 < ts.length; i++) { if (ts[i + 1] - ts[i] < 1e-7) continue; const m = at((ts[i] + ts[i + 1]) / 2); if (ptInPoly(m, Q) && distPoly(m, Q) > 0.5) out.push([at(ts[i]), at(ts[i + 1])]); }
    return out;
  }
  function intersectSegs(P, z0, z1, vols, ownKey) {
    const out = [];
    for (const v of vols) {
      if (v.key && ownKey && !(ownKey < v.key)) continue;
      const lo = Math.max(z0, v.z0), hi = Math.min(z1, v.z1); if (hi - lo < 0.5) continue; const Q = v.poly;
      for (let i = 0; i < P.length; i++) for (let j = 0; j < Q.length; j++) { const a = P[i], b = P[(i + 1) % P.length], t = segT(a, b, Q[j], Q[(j + 1) % Q.length]); if (t !== null) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; out.push([[x, y, lo], [x, y, hi]]); } }
      for (const z of [z0, z1]) if (z > v.z0 + 0.5 && z < v.z1 - 0.5) for (let j = 0; j < Q.length; j++) for (const [a, b] of clipEdgeToPoly(Q[j], Q[(j + 1) % Q.length], P)) out.push([[a[0], a[1], z], [b[0], b[1], z]]);
      for (const z of [v.z0, v.z1]) if (z > z0 + 0.5 && z < z1 - 0.5) for (let i = 0; i < P.length; i++) for (const [a, b] of clipEdgeToPoly(P[i], P[(i + 1) % P.length], Q)) out.push([[a[0], a[1], z], [b[0], b[1], z]]);
    }
    return out;
  }
  /* cắt các đoạn 3D [[x,y,z],[x,y,z]] theo các khối lăng trụ vols; giữ lại phần nằm NGOÀI mọi khối (dùng để bỏ nét bên trong chỗ nối) */
  function outsideSegs3(segs, vols) {
    const out = [];
    for (const [A, B] of segs) {
      const ts = [0, 1], dz = B[2] - A[2], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      for (const v of vols) { if (Math.abs(dz) > 1e-9) for (const zz of [v.z0, v.z1]) { const t = (zz - A[2]) / dz; if (t > 0 && t < 1) ts.push(t); } if (L > 1e-9) for (let i = 0; i < v.poly.length; i++) { const t = segT(A, B, v.poly[i], v.poly[(i + 1) % v.poly.length]); if (t !== null) ts.push(t); } }
      ts.sort((x, y) => x - y); const at = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + dz * t]; let cur = null;
      for (let i = 0; i + 1 < ts.length; i++) {
        const t0 = ts[i], t1 = ts[i + 1]; if (t1 - t0 < 1e-7) continue; const m = at((t0 + t1) / 2);
        const inside = vols.some((v) => (v.incl ? m[2] >= v.z0 - 0.5 && m[2] <= v.z1 + 0.5 : m[2] > v.z0 + 0.5 && m[2] < v.z1 - 0.5) && ptInPoly(m, v.poly) && distPoly(m, v.poly) > 0.5);
        if (inside) { cur = null; continue; } if (cur && Math.abs(cur.t1 - t0) < 1e-9) { cur.t1 = t1; cur.seg[1] = at(t1); } else { cur = { t1, seg: [at(t0), at(t1)] }; out.push(cur.seg); }
      }
    }
    return out;
  }
  /* Mặt bằng = mặt cắt ngang qua khối đặc: các tường nối/chạm nhau hợp thành MỘT khối, chỉ giữ nét BIÊN NGOÀI của hợp.
     segs: các đoạn 2D [[x,y],[x,y]] của tường A (đa giác selfPoly, mã selfId); others: [{id, poly}] các tường cùng lớp cắt.
     Bỏ: phần nằm trong tường khác; phần trùng cạnh tường khác mà hai khối nằm hai phía (cạnh trong của khối hợp);
     phần trùng cạnh cùng phía (chồng nhau) chỉ giữ ở tường có mã nhỏ hơn. */
  function unionBoundarySegs(segs, selfPoly, selfId, others) {
    const out = [], inP = (m, P) => ptInPoly(m, P);
    for (const [A, B] of segs) {
      const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); if (L < 1e-6) continue; const ux = dx / L, uy = dy / L, nx = -uy, ny = ux, ts = [0, 1];
      const mnx = Math.min(A[0], B[0]) - 1, mxx = Math.max(A[0], B[0]) + 1, mny = Math.min(A[1], B[1]) - 1, mxy = Math.max(A[1], B[1]) + 1, rel = [];
      for (const o of others) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const q of o.poly) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); } if (x1 < mnx || x0 > mxx || y1 < mny || y0 > mxy) continue; rel.push(o);
        for (let i = 0; i < o.poly.length; i++) { const t = segT(A, B, o.poly[i], o.poly[(i + 1) % o.poly.length]); if (t !== null) ts.push(t); const q = o.poly[i], tq = ((q[0] - A[0]) * ux + (q[1] - A[1]) * uy) / L, dd = Math.abs((q[0] - A[0]) * nx + (q[1] - A[1]) * ny); if (dd < 0.6 && tq > 0 && tq < 1) ts.push(tq); } }
      if (!rel.length) { out.push([A, B]); continue; }
      ts.sort((a, b) => a - b); let cur = null;
      for (let i = 0; i + 1 < ts.length; i++) {
        const t0 = ts[i], t1 = ts[i + 1]; if (t1 - t0 < 1e-7) continue; const m = [A[0] + dx * (t0 + t1) / 2, A[1] + dy * (t0 + t1) / 2]; let drop = false;
        const sA = inP([m[0] + nx * 3, m[1] + ny * 3], selfPoly) ? 1 : -1;
        for (const o of rel) {
          const d = distPoly(m, o.poly);
          if (d > 0.6) { if (inP(m, o.poly)) { drop = true; break; } continue; }
          const same = inP([m[0] + nx * 3 * sA, m[1] + ny * 3 * sA], o.poly), opp = inP([m[0] - nx * 3 * sA, m[1] - ny * 3 * sA], o.poly);
          if (opp && !same) { drop = true; break; } if (same && !opp && o.id < selfId) { drop = true; break; } if (same && opp) { drop = true; break; }
        }
        if (drop) { cur = null; continue; } const P0 = [A[0] + dx * t0, A[1] + dy * t0], P1 = [A[0] + dx * t1, A[1] + dy * t1];
        if (cur && Math.abs(cur.t1 - t0) < 1e-9) { cur.t1 = t1; cur.seg[1] = P1; } else { cur = { t1, seg: [P0, P1] }; out.push(cur.seg); }
      }
    }
    return out;
  }
  BimDoc.unionBoundarySegs = unionBoundarySegs;
  Object.assign(BimDoc.prototype, {
    /* khối của phần tử để nối: w tường, c cột, f sàn/trần/mái */
    keyVolumes(key) {
      const id = +key.slice(1), k = key[0];
      if (k === 'w') { const w = this.wall(id); return w ? this.wallPieces(w).map((q) => ({ poly: q.poly, z0: q.z0, z1: q.z1 })) : []; }
      if (k === 'c') { const c = this.column(id); if (!c) return []; const z = this.columnZ(c); return [{ poly: this.columnPolygon(c), z0: z.z0, z1: z.z1 }]; }
      if (k === 'f') { const f = this.floor(id); if (!f) return []; const z = this.floorZ(f); return [{ poly: f.pts, z0: z.z0, z1: z.z1 }]; }
      return [];
    },
    canJoinKey(key) { return 'wcf'.includes(key[0]) && this.keyVolumes(key).length > 0; },
    joinOf(ka, kb) { return this.joins.find((j) => (j.a === ka && j.b === kb) || (j.a === kb && j.b === ka)); },
    /* nối hình học: phần thể tích chung thuộc về phần tử a (chọn trước), b bị "cắt" */
    addJoin(ka, kb) {
      if (ka === kb || !this.canJoinKey(ka) || !this.canJoinKey(kb) || this.joinOf(ka, kb)) return null;
      const A = this.keyVolumes(ka), B = this.keyVolumes(kb); let ok = false;
      for (const p of A) for (const q of B) if (Math.min(p.z1, q.z1) - Math.max(p.z0, q.z0) > -1 && polysOverlap(p.poly, q.poly)) ok = true;
      if (!ok) return null; const j = { a: ka, b: kb }; this.joins.push(j); this.joinOff = this.joinOff.filter((q) => q !== this._jk(ka, kb)); return j;
    },
    _jk(ka, kb) { return ka < kb ? ka + '|' + kb : kb + '|' + ka; },
    removeJoin(ka, kb) { if (ka[0] === 'w' && kb[0] === 'w' && this.joinOf(ka, kb)) { const k = this._jk(ka, kb); if (!this.joinOff.includes(k)) this.joinOff.push(k); } const n = this.joins.length; this.joins = this.joins.filter((j) => !((j.a === ka && j.b === kb) || (j.a === kb && j.b === ka))); return n !== this.joins.length; },
    /* tự động nối các tường giao nhau / chồng nhau (như Revit): phần giao chỉ tính là một khối */
    syncWallJoins() {
      const ws = this.walls, bb = new Map(), box = (w) => { let b = bb.get(w.id); if (!b) { const t = this.group(w.grp).thickMm / 2 + 300; b = [Math.min(w.a[0], w.b[0]) - t, Math.min(w.a[1], w.b[1]) - t, Math.max(w.a[0], w.b[0]) + t, Math.max(w.a[1], w.b[1]) + t]; bb.set(w.id, b); } return b; };
      const overlap = (ka, kb) => { const A = this.keyVolumes(ka), B = this.keyVolumes(kb); for (const p of A) for (const q of B) if (Math.min(p.z1, q.z1) - Math.max(p.z0, q.z0) > -1 && polysOverlap(p.poly, q.poly)) return true; return false; };
      const alive = new Set(ws.map((w) => 'w' + w.id)); this.joins = this.joins.filter((j) => (j.a[0] !== 'w' || alive.has(j.a)) && (j.b[0] !== 'w' || alive.has(j.b)));
      this.joins = this.joins.filter((j) => !j.auto || overlap(j.a, j.b));
      for (let i = 0; i < ws.length; i++) for (let k = i + 1; k < ws.length; k++) {
        const A = ws[i], B = ws[k], a = box(A), b = box(B); if (a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1]) continue;
        if (A.noJoin || B.noJoin) continue; const ka = 'w' + A.id, kb = 'w' + B.id; if (this.joinOf(ka, kb) || this.joinOff.includes(this._jk(ka, kb))) continue; if (overlap(ka, kb)) this.joins.push({ a: ka, b: kb, auto: true });
      }
    },
    removeJoinsOf(key) { const n = this.joins.length; this.joins = this.joins.filter((j) => j.a !== key && j.b !== key); return n - this.joins.length; },
    switchJoin(ka, kb) { const j = this.joinOf(ka, kb); if (!j) return false; const t = j.a; j.a = j.b; j.b = t; return true; },
    /* các phần tử còn tồn tại đang nối với key: [{key, dominant}] (dominant = key được ưu tiên) */
    joinsOf(key) { const out = []; for (const j of this.joins) { const other = j.a === key ? j.b : j.b === key ? j.a : null; if (other && this.canJoinKey(other)) out.push({ key: other, dominant: j.a === key }); } return out; },
    /* các khối của các phần tử nối với key (để bỏ nét nằm trong chỗ nối) */
    joinedVolumes(key) { const v = [], inc = key[0] !== 'f'; for (const o of this.joinsOf(key)) for (const q of this.keyVolumes(o.key)) v.push(inc && o.key[0] !== 'f' ? Object.assign({ incl: true, key: o.key }, q) : Object.assign({ key: o.key }, q)); return v; },
  });
  /* bỏ các cạnh nằm giữa hai mảnh tường cùng phẳng (đường cắt quanh cửa): chỉ giữ đường bao thật */
  function flatFilterSegs(segs, vols, u) {
    const n = [-u[1], u[0]], eps = 2, out = [], inside = (P) => vols.some((v) => P[2] > v.z0 && P[2] < v.z1 && ptInPoly(P, v.poly));
    for (const [A, B] of segs) {
      const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(d[0], d[1], d[2]); if (L < 1e-6) continue; const dn = [d[0] / L, d[1] / L, d[2] / L]; let axis = null;
      if (Math.abs(dn[2]) > 0.9995) axis = 'z'; else if (Math.abs(dn[2]) < 2e-3) { const hl = Math.hypot(dn[0], dn[1]) || 1, hu = Math.abs(dn[0] * u[0] + dn[1] * u[1]) / hl, hn = Math.abs(dn[0] * n[0] + dn[1] * n[1]) / hl; if (hu > 0.9995) axis = 'u'; else if (hn > 0.9995) axis = 'n'; }
      if (!axis && Math.abs(dn[0] * n[0] + dn[1] * n[1]) < 2e-3 && Math.abs(dn[2]) < 0.9995 && Math.hypot(dn[0], dn[1]) > 1e-3 && Math.abs(d[0] * u[0] + d[1] * u[1]) > 1e-6) axis = 's'; /* đường chéo nằm trong mặt tường (đường cắt giữa các mảnh tường dốc đỉnh) */
      if (!axis) { out.push([A, B]); continue; }
      const ts = [0, 1];
      for (const v of vols) { if (axis === 's') { const du = d[0] * u[0] + d[1] * u[1]; for (const q of v.poly) ts.push((((q[0] - A[0]) * u[0] + (q[1] - A[1]) * u[1])) / du); } else if (axis === 'z') { for (const zz of [v.z0, v.z1]) ts.push((zz - A[2]) / d[2]); } else for (const q of v.poly) ts.push(((q[0] - A[0]) * dn[0] + (q[1] - A[1]) * dn[1]) / L); }
      const T2 = [...new Set(ts.filter((t) => t >= 0 && t <= 1).map((t) => Math.round(t * 1e7) / 1e7))].sort((x, y) => x - y), at = (t) => [A[0] + d[0] * t, A[1] + d[1] * t, A[2] + d[2] * t]; let cur = null;
      for (let i = 0; i + 1 < T2.length; i++) {
        const t0 = T2[i], t1 = T2[i + 1]; if (t1 - t0 < 1e-7) continue; const m = at((t0 + t1) / 2), e1 = axis === 's' ? [0, 0, 0] : axis === 'z' ? [u[0], u[1], 0] : axis === 'u' ? [n[0], n[1], 0] : [u[0], u[1], 0], e2 = axis === 'z' ? [n[0], n[1], 0] : axis === 's' ? [0, 0, 0] : [0, 0, 1];
        if (axis === 's') { const c3 = [n[1] * dn[2] - 0 * dn[1], 0 * dn[0] - n[0] * dn[2], n[0] * dn[1] - n[1] * dn[0]], cl = Math.hypot(c3[0], c3[1], c3[2]) || 1; e1[0] = c3[0] / cl; e1[1] = c3[1] / cl; e1[2] = c3[2] / cl; e2[0] = n[0]; e2[1] = n[1]; e2[2] = 0; }
        const hit = []; for (const s1 of [1, -1]) for (const s2 of [1, -1]) hit.push(inside([m[0] + (e1[0] * s1 + e2[0] * s2) * eps, m[1] + (e1[1] * s1 + e2[1] * s2) * eps, m[2] + (e1[2] * s1 + e2[2] * s2) * eps]));
        const cnt = hit.filter(Boolean).length, diag = hit[0] && hit[3] && !hit[1] && !hit[2] || hit[1] && hit[2] && !hit[0] && !hit[3], flat = cnt === 2 && !diag;
        if (flat) { cur = null; continue; } if (cur && Math.abs(cur.t1 - t0) < 1e-9) { cur.t1 = t1; cur.seg[1] = at(t1); } else { cur = { t1, seg: [at(t0), at(t1)] }; out.push(cur.seg); }
      }
    }
    return out;
  }

  /* ---- THƯ VIỆN VẬT LIỆU (như Material Browser của Revit): Identity / Graphics / Appearance ---- */
  /* ====== tab Manage (kiểu Revit): thiết lập chuẩn dự án, vị trí, phương án thiết kế, bộ chọn... ====== */
  const LINE_PATTERNS0 = [{ id: 'solid', name: 'Solid', segs: [], sys: true }, { id: 'dash', name: 'Dash', segs: [['d', 6], ['s', 3]], sys: true }, { id: 'dot', name: 'Dot', segs: [['d', 0.5], ['s', 3]], sys: true }, { id: 'dashdot', name: 'Dash dot', segs: [['d', 6], ['s', 3], ['d', 0.5], ['s', 3]], sys: true }, { id: 'center', name: 'Center', segs: [['d', 12], ['s', 3], ['d', 3], ['s', 3]], sys: true }, { id: 'hidden', name: 'Hidden', segs: [['d', 4], ['s', 2]], sys: true }];
  const OBJ_CATS = { model: ['Walls', 'Doors', 'Windows', 'Floors', 'Roofs', 'Columns', 'Stairs', 'Railings', 'Curtain Walls', 'Rooms', 'Generic Models', 'Shaft Openings'], annot: ['Dimensions', 'Grids', 'Levels', 'Section Marks', 'Text Notes', 'Room Tags', 'Scope Boxes', 'Reference Planes'], imported: ['Imported PDF / Image', 'Imported CAD'] };
  function defaultMng() {
    const os = {}; for (const k of Object.keys(OBJ_CATS)) for (const c of OBJ_CATS[k]) os[c] = { grp: k, projW: 1, cutW: k === 'model' ? 3 : 1, color: '#000000', pat: 'solid', mat: '' };
    os.Walls.cutW = 3; os.Doors.cutW = 2; os.Windows.cutW = 2; os.Grids.color = '#7a7a7a'; os.Levels.color = '#2a5ea3'; os['Scope Boxes'].color = '#003bbd'; os['Scope Boxes'].pat = 'dash';
    const W16 = [0.1, 0.18, 0.25, 0.35, 0.5, 0.7, 1.0, 1.4, 2.0, 2.8, 4.0, 5.6, 8.0, 11.0, 16.0, 22.0];
    return {
      info: { issueDate: 'Issue Date', status: 'Project Status', client: 'Owner', address: 'Enter address here', name: 'Project Name', number: 'Project Number', author: 'Author', building: 'Building Name', org: '', orgDesc: '' },
      params: [], shared: { file: '', groups: [] }, globals: [],
      units: { length: { unit: 'mm', dec: 0, sym: 'none' }, area: { unit: 'm2', dec: 2 }, volume: { unit: 'm3', dec: 2 }, angle: { unit: 'deg', dec: 2 }, slope: { unit: 'deg', dec: 2 }, currency: { unit: 'VND', dec: 0 }, mass: { unit: 'kg', dec: 2 } },
      snaps: { off: false, end: true, mid: true, near: true, grid: true, quad: true, inter: true, tan: true, perp: true, cen: true, dim: [], ang: 5 },
      objStyles: os, linePatterns: LINE_PATTERNS0.map((x) => JSON.parse(JSON.stringify(x))), lineWeights: null, fillPatterns: [], halftone: { brightness: 50, lineW: 1 }, tags: { callout: 'Callout Head', elev: 'Elevation Mark', section: 'Section Head' }, assemblyCode: '',
      struct: { cover: { Walls: 25, Floors: 20, Columns: 40, Footings: 50 }, hookAngle: 90, loadCases: [{ name: 'Dead', nature: 'Dead' }, { name: 'Live', nature: 'Live' }, { name: 'Wind', nature: 'Wind' }], combos: [{ name: '1.4D', expr: '1.4*Dead' }, { name: '1.2D+1.6L', expr: '1.2*Dead+1.6*Live' }], analytical: { autoDetect: true, tol: 25 } },
      mep: { duct: { calc: 'Friction', maxVel: 8 }, pipe: { calc: 'Hazen-Williams', fluid: 'Water', temp: 20 }, angles: { snapAngles: [15, 30, 45, 60, 90], useSpecific: true }, wire: { sizes: ['1.5', '2.5', '4', '6', '10', '16', '25'], material: 'Copper', insulation: 'PVC' }, voltages: [{ name: '220V 1P', min: 198, max: 242 }, { name: '380V 3P', min: 342, max: 418 }], loadClasses: [{ name: 'Lighting', demand: 100 }, { name: 'Power', demand: 80 }, { name: 'HVAC', demand: 100 }] },
      panelTpls: [{ name: 'Default Branch Panel', kind: 'Branch Panel', cols: ['Circuit', 'Description', 'Poles', 'Phase', 'Load (VA)'], rows: 42, border: true }],
      loc: { city: 'Ho Chi Minh City', lat: 10.8231, lon: 106.6297, tz: 7, by: 'city' }, coord: { survey: [0, 0, 0], base: [0, 0, 0], angle: 0, named: 'Internal' }, north: 0, trueNorth: 0,
      dopts: { sets: [], assign: {}, active: {} }, links: [], decalTypes: [], decals: [], start: '', selSets: [],
      phases: [{ id: 'exist', name: 'Existing' }, { id: 'new', name: 'New Construction' }],
      phaseFilters: [{ id: 'all', name: 'Show All', sys: true, st: { new: 'show', exist: 'show', dem: 'show', temp: 'show' } }, { id: 'new', name: 'New construction only', sys: true, st: { new: 'show', exist: 'none', dem: 'none', temp: 'show' } }, { id: 'exist', name: 'Existing only', sys: true, st: { new: 'none', exist: 'show', dem: 'show', temp: 'none' } }],
      phaseOv: { new: { color: '#000000', w: 1, pat: 'solid' }, exist: { color: '#7a7a7a', w: 1, pat: 'solid' }, dem: { color: '#d9534f', w: 1, pat: 'dash' }, temp: { color: '#e88a1a', w: 1, pat: 'dot' } },
      lineStyles: [{ name: 'Thin Lines', w: 1, color: '#000000', pat: 'solid' }, { name: 'Medium Lines', w: 3, color: '#000000', pat: 'solid' }, { name: 'Wide Lines', w: 5, color: '#000000', pat: 'solid' }, { name: 'Hidden Lines', w: 1, color: '#000000', pat: 'hidden' }, { name: 'Overhead', w: 1, color: '#000000', pat: 'dash' }]
    };
  }
  const PATTERNS = { 'None': null, 'Solid fill': { solid: true }, 'Diagonal up': [[45, 70]], 'Diagonal down': [[-45, 70]], 'Diagonal crosshatch': [[45, 70], [-45, 70]], 'Dense diagonal': [[45, 35]], 'Wide diagonal': [[45, 150]], 'Horizontal': [[0, 60]], 'Vertical': [[90, 60]], 'Grid': [[0, 80], [90, 80]],
    'Diagonal crosshatch large': [[45, 140], [-45, 140]], 'Diagonal crosshatch small': [[45, 35], [-45, 35]], 'Diagonal 30': [[30, 70]], 'Diagonal 60': [[60, 70]], 'Diagonal 135 wide': [[135, 150]], 'Horizontal dense': [[0, 30]], 'Horizontal wide': [[0, 120]], 'Vertical dense': [[90, 30]], 'Vertical wide': [[90, 120]], 'Grid dense': [[0, 40], [90, 40]], 'Grid wide': [[0, 160], [90, 160]], 'Steel': [[45, 20]], 'Brick': [[0, 75], [90, 150]], 'Block': [[0, 200], [90, 400]], 'Tile': [[0, 150], [90, 150]], 'Triangles': [[0, 100], [60, 100], [120, 100]], 'Diamond': [[30, 80], [-30, 80]], 'Herringbone': [[45, 50], [-45, 100]], 'Wood': [[0, 25]], 'Wood cross-grain': [[0, 25], [90, 300]], 'Insulation hatch': [[45, 25], [-45, 200]], 'Earth': [[45, 100], [0, 200]], 'Sand': [[30, 40], [150, 40], [90, 120]], 'Concrete hatch': [[45, 60], [20, 90], [160, 120]] };
  const MAT_CLASS = ['Generic', 'Concrete', 'Masonry', 'Metal', 'Wood', 'Glass', 'Plastic', 'Gypsum', 'Finish', 'Insulation', 'Stone', 'Tile', 'Paint', 'Air'];
  const HEX = /^#[0-9a-fA-F]{6}$/;
  function mkMat(name, cls, color, cut, o) {
    o = o || {}; return { name, cls, desc: o.desc || name, comments: '', keywords: '', mfr: '', model: '', cost: '', url: '', keynote: '', mark: '', useRender: o.useRender !== false,
      shade: { color, transp: 0 }, surf: { pat: o.surf || 'None', color: '#000000' }, cut: { pat: cut || 'None', color: '#000000' }, app: { color, gloss: o.gloss === undefined ? 0.3 : o.gloss, transp: o.transp || 0 } };
  }
  function defaultMaterials() {
    const M = [['Concrete', 'Concrete', 'Wide diagonal'], ['Brick', 'Masonry', 'Diagonal up'], ['Plaster', 'Finish', 'None'], ['Paint', 'Paint', 'None'], ['Wall tile', 'Tile', 'Grid'], ['Gypsum board', 'Gypsum', 'None'], ['Insulation', 'Insulation', 'Dense diagonal'], ['Air gap', 'Air', 'None'], ['Waterproof membrane', 'Plastic', 'Solid fill'], ['Wood', 'Wood', 'Horizontal'], ['Granite', 'Stone', 'Diagonal down'], ['Glass', 'Glass', 'None'], ['Steel', 'Metal', 'Dense diagonal']];
    const out = M.map(([n, c, p]) => mkMat(n, c, WMATS[n] || '#b9a98f', p, n === 'Glass' ? { transp: 0.6, gloss: 0.9 } : n === 'Steel' ? { gloss: 0.7 } : {}));
    out.push(mkMat('Acoustic Ceiling Tile 600 x 1200', 'Generic', '#e9e7e0', 'None'), mkMat('Aluminum', 'Metal', '#b9bec5', 'Dense diagonal', { gloss: 0.8 }), mkMat('Marble', 'Stone', '#e4e1dc', 'None', { gloss: 0.8 }), mkMat('Ceramic floor tile', 'Tile', '#c9b9a3', 'Grid'), mkMat('Soil', 'Generic', '#7a5c3c', 'Diagonal crosshatch'), mkMat('Default Wall', 'Generic', '#b9a98f', 'None'));
    out.find((m) => m.name === 'Glass').shade.transp = 0.6; return out;
  }
  function normMat(m) {
    if (!m || typeof m.name !== 'string' || !m.name.trim()) return null; const b = mkMat(m.name.trim(), m.cls || 'Generic', '#b9a98f', 'None'), c = (x, f) => (HEX.test(x) ? x : f);
    for (const k of ['desc', 'comments', 'keywords', 'mfr', 'model', 'cost', 'url', 'keynote', 'mark', 'cls']) if (m[k] !== undefined) b[k] = String(m[k]); b.useRender = m.useRender !== false;
    const sh = m.shade || {}, sf = m.surf || {}, ct = m.cut || {}, ap = m.app || {}; b.shade = { color: c(sh.color, '#b9a98f'), transp: Math.min(1, Math.max(0, +sh.transp || 0)) };
    b.surf = { pat: sf.pat in PATTERNS ? sf.pat : 'None', color: c(sf.color, '#000000') }; b.cut = { pat: ct.pat in PATTERNS ? ct.pat : 'None', color: c(ct.color, '#000000') };
    b.app = { color: c(ap.color, b.shade.color), gloss: Math.min(1, Math.max(0, ap.gloss === undefined ? 0.3 : +ap.gloss || 0)), transp: Math.min(1, Math.max(0, +ap.transp || 0)) }; return b;
  }
  Object.assign(BimDoc.prototype, {
    material(name) { return this.materials.find((m) => m.name === name) || null; },
    matNames() { return this.materials.map((m) => m.name); },
    /* màu tô khối (Shading): nếu bật "Use render appearance" thì lấy theo Appearance */
    matShade(name, fb) { const m = this.material(name); return m ? (m.useRender ? m.app.color : m.shade.color) : (fb || '#b9a98f'); },
    matTransp(name) { const m = this.material(name); return m ? (m.useRender ? m.app.transp : m.shade.transp) : 0; },
    matCut(name) { const m = this.material(name); return m ? m.cut : { pat: 'None', color: '#000000' }; },
    matSurf(name) { const m = this.material(name); return m ? m.surf : { pat: 'None', color: '#000000' }; },
    matGloss(name) { const m = this.material(name); return m ? m.app.gloss : 0.3; },
    /* vật liệu kết cấu của một nhóm tường (dùng tô màu 3D) */
    groupMat(g) { const L = this.layersOf(g), c = g.core || [0, L.length], st = L.find((l) => l.struct) || L.slice(c[0], c[1]).find((l) => l.thick > 0) || L[0]; return st ? st.mat : ''; },
    wallColor3(g) { const n = this.groupMat(g); return this.material(n) ? this.matShade(n) : g.color; },
    matUsage(name) {
      let n = 0; for (const g of this.groups) for (const l of (g.layers || [])) if (l.mat === name) n++; for (const k of ['floors', 'columns', 'stairs', 'railings']) for (const e of this[k] || []) if (e.mat === name) n++;
      for (const c of Object.keys(this.types || {})) for (const t of this.types[c]) if (t.p && t.p.mat === name) n++; return n;
    },
    matAdd(name, base) { name = String(name || '').trim(); if (!name || this.material(name)) return false; const src = base && this.material(base); const m = src ? normMat(Object.assign(JSON.parse(JSON.stringify(src)), { name })) : mkMat(name, 'Generic', '#b9a98f', 'None'); this.materials.push(m); return m; },
    matSet(name, patch) {
      const m = this.material(name); if (!m || !patch) return false; const bak = JSON.stringify(m);
      for (const k of ['desc', 'comments', 'keywords', 'mfr', 'model', 'cost', 'url', 'keynote', 'mark']) if (patch[k] !== undefined) m[k] = String(patch[k]);
      if (patch.cls !== undefined) m.cls = String(patch.cls); if (patch.useRender !== undefined) m.useRender = !!patch.useRender;
      const sub = (key, o) => { if (!o) return true; if (o.color !== undefined) { if (!HEX.test(o.color)) return false; m[key].color = o.color.toLowerCase(); } if (o.pat !== undefined) { if (!(o.pat in PATTERNS)) return false; m[key].pat = o.pat; }
        for (const f of ['transp', 'gloss']) if (o[f] !== undefined) { const v = +o[f]; if (!(v >= 0 && v <= 1)) return false; m[key][f] = v; } return true; };
      if (!(sub('shade', patch.shade) && sub('surf', patch.surf) && sub('cut', patch.cut) && sub('app', patch.app))) { Object.assign(m, JSON.parse(bak)); return false; } return true;
    },
    matRename(old, nu) {
      nu = String(nu || '').trim(); const m = this.material(old); if (!m || !nu || (nu !== old && this.material(nu))) return false; if (nu === old) return true; m.name = nu;
      for (const g of this.groups) for (const l of (g.layers || [])) if (l.mat === old) l.mat = nu; for (const w of this.walls) if (w.partMat) for (const k of Object.keys(w.partMat)) if (w.partMat[k] === old) w.partMat[k] = nu; for (const k of ['floors', 'columns', 'stairs', 'railings']) for (const e of this[k] || []) if (e.mat === old) e.mat = nu;
      for (const c of Object.keys(this.types || {})) for (const t of this.types[c]) if (t.p && t.p.mat === old) t.p.mat = nu; return true;
    },
    matDelete(name) { const i = this.materials.findIndex((m) => m.name === name); if (i < 0 || this.materials.length < 2 || this.matUsage(name) > 0) return false; this.materials.splice(i, 1); return true; }
  });

  /* ---- PARTS (Create Parts) như Revit: tách tường thành các Part theo lớp cấu tạo (Edit Assembly). Part là dữ liệu dẫn xuất từ tường gốc (w.parts = true),
     mỗi Part có diện tích/thể tích net riêng, vật liệu riêng (w.partMat[i]); khoá chọn 'P<idTường>.<chỉ số lớp>'. Tường cong chưa hỗ trợ ---- */
  Object.assign(BimDoc.prototype, {
    createParts(ids) { let n = 0; for (const id of ids) { const w = this.wall(id); if (w && !w.bulge && !w.parts) { w.parts = true; n++; } } return n; },
    revertParts(ids) { let n = 0; for (const id of ids) { const w = this.wall(id); if (w && w.parts) { delete w.parts; delete w.partMat; n++; } } return n; },
    wallParts(w) {
      if (!w || !w.parts || w.bulge) return []; const g = this.group(w.grp), L = this.layersOf(g), T = g.thickMm, net = this.wallNet(w), len = this.length(w), out = []; let acc = 0;
      L.forEach((l, i) => { if (l.thick > 0) out.push({ key: 'P' + w.id + '.' + i, wid: w.id, i, fn: l.fn, mat: (w.partMat && w.partMat[i]) || l.mat, thick: l.thick, f0: acc / T, f1: (acc + l.thick) / T, len, area: net.area, vol: net.area * l.thick }); acc += l.thick; });
      return out;
    },
    partOf(key) { const m = /^P(\d+)\.(\d+)$/.exec(key || ''); if (!m) return null; return this.wallParts(this.wall(+m[1])).find((q) => q.i === +m[2]) || null; },
    /* hình học 3D của Part: lát cắt theo bề dày của từng mảnh tường (đã khoét cửa) */
    partPolys(pt) {
      const w = this.wall(pt.wid); if (!w) return []; const lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      return this.wallPieces(w).map((q) => { const P = q.poly; return { poly: [lerp(P[0], P[3], pt.f0), lerp(P[1], P[2], pt.f0), lerp(P[1], P[2], pt.f1), lerp(P[0], P[3], pt.f1)], z0: q.z0, z1: q.z1 }; });
    },
    setPartMat(key, mat) { const m = /^P(\d+)\.(\d+)$/.exec(key || ''); const w = m && this.wall(+m[1]); if (!w || !w.parts || !this.material(mat) || !this.wallParts(w).some((q) => q.i === +m[2])) return false; w.partMat = Object.assign({}, w.partMat || {}, { [m[2]]: mat }); return true; }
  });
  /* ---- THAM SỐ IFC cho mọi element: Export to IFC / Export to IFC As / IFC Predefined Type / IfcGUID ---- */
  function newUid() { let u = ''; for (let i = 0; i < 16; i++) u += Math.floor(Math.random() * 16).toString(16); return u; }
  /*IFC-DATA-BEGIN*/
  const IFC_DATA = [
    '0|IfcProduct|ah|||',
    '1|IfcElement|a|||',
    '2|IfcBuiltElement|x|||',
    '3|IfcBeam||BEAM CORNICE DIAPHRAGM EDGEBEAM GIRDER_SEGMENT HATSTONE HOLLOWCORE JOIST LINTEL PIERCAP SPANDREL T_BEAM USERDEFINED NOTDEFINED|CORNICE DIAPHRAGM EDGEBEAM GIRDER_SEGMENT HATSTONE PIERCAP|',
    '3|IfcBearing|x|CYLINDRICAL DISK ELASTOMERIC GUIDE POT ROCKER ROLLER SPHERICAL USERDEFINED NOTDEFINED||',
    '3|IfcBuildingElementProxy||COMPLEX ELEMENT PARTIAL PROVISIONFORSPACE PROVISIONFORVOID USERDEFINED NOTDEFINED||',
    '3|IfcChimney||USERDEFINED NOTDEFINED||',
    '3|IfcColumn||COLUMN PIERSTEM PIERSTEM_SEGMENT PILASTER STANDCOLUMN USERDEFINED NOTDEFINED|PIERSTEM PIERSTEM_SEGMENT STANDCOLUMN|',
    '3|IfcCourse|x|ARMOUR BALLASTBED CORE FILTER PAVEMENT PROTECTION USERDEFINED NOTDEFINED||',
    '3|IfcCovering||CEILING CLADDING COPING FLOORING INSULATION MEMBRANE MOLDING ROOFING SKIRTINGBOARD SLEEVING TOPPING WRAPPING USERDEFINED NOTDEFINED|COPING TOPPING|',
    '3|IfcCurtainWall||USERDEFINED NOTDEFINED||',
    '3|IfcDeepFoundation|x|||',
    '4|IfcCaissonFoundation|x|CAISSON WELL USERDEFINED NOTDEFINED||',
    '4|IfcPile||BORED COHESION DRIVEN FRICTION JETGROUTING SUPPORT USERDEFINED NOTDEFINED||TP$',
    '3|IfcDoor||BOOM_BARRIER DOOR GATE TRAPDOOR TURNSTILE USERDEFINED NOTDEFINED|BOOM_BARRIER TURNSTILE|T$$P$$',
    '3|IfcEarthworksElement|x|||',
    '4|IfcEarthworksFill|x|BACKFILL COUNTERWEIGHT EMBANKMENT SLOPEFILL SUBGRADE SUBGRADEBED TRANSITIONSECTION USERDEFINED NOTDEFINED||',
    '4|IfcReinforcedSoil|x|DYNAMICALLYCOMPACTED GROUTED REPLACED ROLLERCOMPACTED SURCHARGEPRELOADED VERTICALLYDRAINED USERDEFINED NOTDEFINED||',
    '3|IfcFooting||CAISSON_FOUNDATION FOOTING_BEAM PAD_FOOTING PILE_CAP STRIP_FOOTING USERDEFINED NOTDEFINED||',
    '3|IfcKerb|x|USERDEFINED NOTDEFINED||',
    '3|IfcMember||ARCH_SEGMENT BRACE CHORD COLLAR MEMBER MULLION PLATE POST PURLIN RAFTER STAY_CABLE STIFFENING_RIB STRINGER STRUCTURALCABLE STRUT STUD SUSPENDER SUSPENSION_CABLE TIEBAR USERDEFINED NOTDEFINED|ARCH_SEGMENT STAY_CABLE STIFFENING_RIB STRUCTURALCABLE SUSPENDER SUSPENSION_CABLE TIEBAR|',
    '3|IfcMooringDevice|x|BOLLARD LINETENSIONER MAGNETICDEVICE MOORINGHOOKS VACUUMDEVICE USERDEFINED NOTDEFINED||',
    '3|IfcNavigationElement|x|BEACON BUOY USERDEFINED NOTDEFINED||',
    '3|IfcPavement|x|FLEXIBLE RIGID USERDEFINED NOTDEFINED||',
    '3|IfcPlate||BASE_PLATE COVER_PLATE CURTAIN_PANEL FLANGE_PLATE GUSSET_PLATE SHEET SPLICE_PLATE STIFFENER_PLATE WEB_PLATE USERDEFINED NOTDEFINED|BASE_PLATE COVER_PLATE FLANGE_PLATE GUSSET_PLATE SPLICE_PLATE STIFFENER_PLATE WEB_PLATE|',
    '3|IfcRail|x|BLADE CHECKRAIL GUARDRAIL RACKRAIL RAIL STOCKRAIL USERDEFINED NOTDEFINED||',
    '3|IfcRailing||BALUSTRADE FENCE GUARDRAIL HANDRAIL USERDEFINED NOTDEFINED|FENCE|',
    '3|IfcRamp||HALF_TURN_RAMP QUARTER_TURN_RAMP SPIRAL_RAMP STRAIGHT_RUN_RAMP TWO_QUARTER_TURN_RAMP TWO_STRAIGHT_RUN_RAMP USERDEFINED NOTDEFINED||',
    '3|IfcRampFlight||SPIRAL STRAIGHT USERDEFINED NOTDEFINED||',
    '3|IfcRoof||BARREL_ROOF BUTTERFLY_ROOF DOME_ROOF FLAT_ROOF FREEFORM GABLE_ROOF GAMBREL_ROOF HIPPED_GABLE_ROOF HIP_ROOF MANSARD_ROOF PAVILION_ROOF RAINBOW_ROOF SHED_ROOF USERDEFINED NOTDEFINED||',
    '3|IfcShadingDevice||AWNING JALOUSIE SHUTTER USERDEFINED NOTDEFINED||',
    '3|IfcSlab||APPROACH_SLAB BASESLAB FLOOR LANDING PAVING ROOF SIDEWALK TRACKSLAB WEARING USERDEFINED NOTDEFINED|APPROACH_SLAB PAVING SIDEWALK TRACKSLAB WEARING|',
    '3|IfcStair||CURVED_RUN_STAIR DOUBLE_RETURN_STAIR HALF_TURN_STAIR HALF_WINDING_STAIR LADDER QUARTER_TURN_STAIR QUARTER_WINDING_STAIR SPIRAL_STAIR STRAIGHT_RUN_STAIR THREE_QUARTER_TURN_STAIR THREE_QUARTER_WINDING_STAIR TWO_CURVED_RUN_STAIR TWO_QUARTER_TURN_STAIR TWO_QUARTER_WINDING_STAIR TWO_STRAIGHT_RUN_STAIR USERDEFINED NOTDEFINED|LADDER|',
    '3|IfcStairFlight||CURVED FREEFORM SPIRAL STRAIGHT WINDER USERDEFINED NOTDEFINED||T$$$$P',
    '3|IfcTrackElement|x|BLOCKINGDEVICE DERAILER FROG HALF_SET_OF_BLADES SLEEPER SPEEDREGULATOR TRACKENDOFALIGNMENT VEHICLESTOP USERDEFINED NOTDEFINED||',
    '3|IfcWall||ELEMENTEDWALL MOVABLE PARAPET PARTITIONING PLUMBINGWALL POLYGONAL RETAININGWALL SHEAR SOLIDWALL STANDARD WAVEWALL USERDEFINED NOTDEFINED|RETAININGWALL WAVEWALL|',
    '3|IfcWindow||LIGHTDOME SKYLIGHT WINDOW USERDEFINED NOTDEFINED||T$$P$$',
    '2|IfcCivilElement||||',
    '2|IfcDistributionElement||||',
    '3|IfcDistributionControlElement||||',
    '4|IfcActuator||ELECTRICACTUATOR HANDOPERATEDACTUATOR HYDRAULICACTUATOR PNEUMATICACTUATOR THERMOSTATICACTUATOR USERDEFINED NOTDEFINED||',
    '4|IfcAlarm||BELL BREAKGLASSBUTTON LIGHT MANUALPULLBOX RAILWAYCROCODILE RAILWAYDETONATOR SIREN WHISTLE USERDEFINED NOTDEFINED|RAILWAYCROCODILE RAILWAYDETONATOR|',
    '4|IfcController||FLOATING MULTIPOSITION PROGRAMMABLE PROPORTIONAL TWOPOSITION USERDEFINED NOTDEFINED||',
    '4|IfcFlowInstrument||AMMETER COMBINED FREQUENCYMETER PHASEANGLEMETER POWERFACTORMETER PRESSUREGAUGE THERMOMETER VOLTMETER VOLTMETER_PEAK VOLTMETER_RMS USERDEFINED NOTDEFINED|COMBINED VOLTMETER|',
    '4|IfcProtectiveDeviceTrippingUnit||ELECTROMAGNETIC ELECTRONIC RESIDUALCURRENT THERMAL USERDEFINED NOTDEFINED||',
    '4|IfcSensor||CO2SENSOR CONDUCTANCESENSOR CONTACTSENSOR COSENSOR EARTHQUAKESENSOR FIRESENSOR FLOWSENSOR FOREIGNOBJECTDETECTIONSENSOR FROSTSENSOR GASSENSOR HEATSENSOR HUMIDITYSENSOR IDENTIFIERSENSOR IONCONCENTRATIONSENSOR LEVELSENSOR LIGHTSENSOR MOISTURESENSOR MOVEMENTSENSOR OBSTACLESENSOR PHSENSOR PRESSURESENSOR RADIATIONSENSOR RADIOACTIVITYSENSOR RAINSENSOR SMOKESENSOR SNOWDEPTHSENSOR SOUNDSENSOR TEMPERATURESENSOR TRAINSENSOR TURNOUTCLOSURESENSOR WHEELSENSOR WINDSENSOR USERDEFINED NOTDEFINED|EARTHQUAKESENSOR FOREIGNOBJECTDETECTIONSENSOR OBSTACLESENSOR RAINSENSOR SNOWDEPTHSENSOR TRAINSENSOR TURNOUTCLOSURESENSOR WHEELSENSOR|',
    '4|IfcUnitaryControlElement||ALARMPANEL BASESTATIONCONTROLLER COMBINED CONTROLPANEL GASDETECTIONPANEL HUMIDISTAT INDICATORPANEL MIMICPANEL THERMOSTAT WEATHERSTATION USERDEFINED NOTDEFINED|BASESTATIONCONTROLLER COMBINED|',
    '3|IfcDistributionFlowElement||||',
    '4|IfcDistributionChamberElement||FORMEDDUCT INSPECTIONCHAMBER INSPECTIONPIT MANHOLE METERCHAMBER SUMP TRENCH VALVECHAMBER USERDEFINED NOTDEFINED||',
    '4|IfcEnergyConversionDevice||||',
    '5|IfcAirToAirHeatRecovery||FIXEDPLATECOUNTERFLOWEXCHANGER FIXEDPLATECROSSFLOWEXCHANGER FIXEDPLATEPARALLELFLOWEXCHANGER HEATPIPE ROTARYWHEEL RUNAROUNDCOILLOOP THERMOSIPHONCOILTYPEHEATEXCHANGERS THERMOSIPHONSEALEDTUBEHEATEXCHANGERS TWINTOWERENTHALPYRECOVERYLOOPS USERDEFINED NOTDEFINED||',
    '5|IfcBoiler||STEAM WATER USERDEFINED NOTDEFINED||',
    '5|IfcBurner||USERDEFINED NOTDEFINED||',
    '5|IfcChiller||AIRCOOLED HEATRECOVERY WATERCOOLED USERDEFINED NOTDEFINED||',
    '5|IfcCoil||DXCOOLINGCOIL ELECTRICHEATINGCOIL GASHEATINGCOIL HYDRONICCOIL STEAMHEATINGCOIL WATERCOOLINGCOIL WATERHEATINGCOIL USERDEFINED NOTDEFINED||',
    '5|IfcCondenser||AIRCOOLED EVAPORATIVECOOLED WATERCOOLED WATERCOOLEDBRAZEDPLATE WATERCOOLEDSHELLCOIL WATERCOOLEDSHELLTUBE WATERCOOLEDTUBEINTUBE USERDEFINED NOTDEFINED||',
    '5|IfcCooledBeam||ACTIVE PASSIVE USERDEFINED NOTDEFINED||',
    '5|IfcCoolingTower||MECHANICALFORCEDDRAFT MECHANICALINDUCEDDRAFT NATURALDRAFT USERDEFINED NOTDEFINED||',
    '5|IfcElectricGenerator||CHP ENGINEGENERATOR STANDALONE USERDEFINED NOTDEFINED||',
    '5|IfcElectricMotor||DC INDUCTION POLYPHASE RELUCTANCESYNCHRONOUS SYNCHRONOUS USERDEFINED NOTDEFINED||',
    '5|IfcEngine||EXTERNALCOMBUSTION INTERNALCOMBUSTION USERDEFINED NOTDEFINED||',
    '5|IfcEvaporativeCooler||DIRECTEVAPORATIVEAIRWASHER DIRECTEVAPORATIVEPACKAGEDROTARYAIRCOOLER DIRECTEVAPORATIVERANDOMMEDIAAIRCOOLER DIRECTEVAPORATIVERIGIDMEDIAAIRCOOLER DIRECTEVAPORATIVESLINGERSPACKAGEDAIRCOOLER INDIRECTDIRECTCOMBINATION INDIRECTEVAPORATIVECOOLINGTOWERORCOILCOOLER INDIRECTEVAPORATIVEPACKAGEAIRCOOLER INDIRECTEVAPORATIVEWETCOIL USERDEFINED NOTDEFINED||',
    '5|IfcEvaporator||DIRECTEXPANSION DIRECTEXPANSIONBRAZEDPLATE DIRECTEXPANSIONSHELLANDTUBE DIRECTEXPANSIONTUBEINTUBE FLOODEDSHELLANDTUBE SHELLANDCOIL USERDEFINED NOTDEFINED||',
    '5|IfcHeatExchanger||PLATE SHELLANDTUBE TURNOUTHEATING USERDEFINED NOTDEFINED|TURNOUTHEATING|',
    '5|IfcHumidifier||ADIABATICAIRWASHER ADIABATICATOMIZING ADIABATICCOMPRESSEDAIRNOZZLE ADIABATICPAN ADIABATICRIGIDMEDIA ADIABATICULTRASONIC ADIABATICWETTEDELEMENT ASSISTEDBUTANE ASSISTEDELECTRIC ASSISTEDNATURALGAS ASSISTEDPROPANE ASSISTEDSTEAM STEAMINJECTION USERDEFINED NOTDEFINED||',
    '5|IfcMotorConnection||BELTDRIVE COUPLING DIRECTDRIVE USERDEFINED NOTDEFINED||',
    '5|IfcSolarDevice||SOLARCOLLECTOR SOLARPANEL USERDEFINED NOTDEFINED||',
    '5|IfcTransformer||CHOPPER COMBINED CURRENT FREQUENCY INVERTER RECTIFIER VOLTAGE USERDEFINED NOTDEFINED|CHOPPER COMBINED|',
    '5|IfcTubeBundle||FINNED USERDEFINED NOTDEFINED||',
    '5|IfcUnitaryEquipment||AIRCONDITIONINGUNIT AIRHANDLER DEHUMIDIFIER ROOFTOPUNIT SPLITSYSTEM USERDEFINED NOTDEFINED||',
    '4|IfcFlowController||||',
    '5|IfcAirTerminalBox||CONSTANTFLOW VARIABLEFLOWPRESSUREDEPENDANT VARIABLEFLOWPRESSUREINDEPENDANT USERDEFINED NOTDEFINED||',
    '5|IfcDamper||BACKDRAFTDAMPER BALANCINGDAMPER BLASTDAMPER CONTROLDAMPER FIREDAMPER FIRESMOKEDAMPER FUMEHOODEXHAUST GRAVITYDAMPER GRAVITYRELIEFDAMPER RELIEFDAMPER SMOKEDAMPER USERDEFINED NOTDEFINED||',
    '5|IfcDistributionBoard|x|CONSUMERUNIT DISPATCHINGBOARD DISTRIBUTIONBOARD DISTRIBUTIONFRAME MOTORCONTROLCENTRE SWITCHBOARD USERDEFINED NOTDEFINED||',
    '5|IfcElectricDistributionBoard||CONSUMERUNIT DISTRIBUTIONBOARD MOTORCONTROLCENTRE SWITCHBOARD USERDEFINED NOTDEFINED||',
    '5|IfcElectricTimeControl||RELAY TIMECLOCK TIMEDELAY USERDEFINED NOTDEFINED||',
    '5|IfcFlowMeter||ENERGYMETER GASMETER OILMETER WATERMETER USERDEFINED NOTDEFINED||',
    '5|IfcProtectiveDevice||ANTI_ARCING_DEVICE CIRCUITBREAKER EARTHINGSWITCH EARTHLEAKAGECIRCUITBREAKER FUSEDISCONNECTOR RESIDUALCURRENTCIRCUITBREAKER RESIDUALCURRENTSWITCH SPARKGAP VARISTOR VOLTAGELIMITER USERDEFINED NOTDEFINED|ANTI_ARCING_DEVICE SPARKGAP VOLTAGELIMITER|',
    '5|IfcSwitchingDevice||CONTACTOR DIMMERSWITCH EMERGENCYSTOP KEYPAD MOMENTARYSWITCH RELAY SELECTORSWITCH STARTER START_AND_STOP_EQUIPMENT SWITCHDISCONNECTOR TOGGLESWITCH USERDEFINED NOTDEFINED|RELAY START_AND_STOP_EQUIPMENT|',
    '5|IfcValve||AIRRELEASE ANTIVACUUM CHANGEOVER CHECK COMMISSIONING DIVERTING DOUBLECHECK DOUBLEREGULATING DRAWOFFCOCK FAUCET FLUSHING GASCOCK GASTAP ISOLATING MIXING PRESSUREREDUCING PRESSURERELIEF REGULATING SAFETYCUTOFF STEAMTRAP STOPCOCK USERDEFINED NOTDEFINED||',
    '4|IfcFlowFitting||||',
    '5|IfcCableCarrierFitting||BEND CONNECTOR CROSS JUNCTION REDUCER TEE TRANSITION USERDEFINED NOTDEFINED|CONNECTOR JUNCTION TRANSITION|',
    '5|IfcCableFitting||CONNECTOR ENTRY EXIT FANOUT JUNCTION TRANSITION USERDEFINED NOTDEFINED|FANOUT|',
    '5|IfcDuctFitting||BEND CONNECTOR ENTRY EXIT JUNCTION OBSTRUCTION TRANSITION USERDEFINED NOTDEFINED||',
    '5|IfcJunctionBox||DATA POWER USERDEFINED NOTDEFINED||',
    '5|IfcPipeFitting||BEND CONNECTOR ENTRY EXIT JUNCTION OBSTRUCTION TRANSITION USERDEFINED NOTDEFINED||',
    '4|IfcFlowMovingDevice||||',
    '5|IfcCompressor||BOOSTER DYNAMIC HERMETIC OPENTYPE RECIPROCATING ROLLINGPISTON ROTARY ROTARYVANE SCROLL SEMIHERMETIC SINGLESCREW SINGLESTAGE TROCHOIDAL TWINSCREW WELDEDSHELLHERMETIC USERDEFINED NOTDEFINED||',
    '5|IfcFan||CENTRIFUGALAIRFOIL CENTRIFUGALBACKWARDINCLINEDCURVED CENTRIFUGALFORWARDCURVED CENTRIFUGALRADIAL PROPELLORAXIAL TUBEAXIAL VANEAXIAL USERDEFINED NOTDEFINED||',
    '5|IfcPump||CIRCULATOR ENDSUCTION SPLITCASE SUBMERSIBLEPUMP SUMPPUMP VERTICALINLINE VERTICALTURBINE USERDEFINED NOTDEFINED||',
    '4|IfcFlowSegment||||',
    '5|IfcCableCarrierSegment||CABLEBRACKET CABLELADDERSEGMENT CABLETRAYSEGMENT CABLETRUNKINGSEGMENT CATENARYWIRE CONDUITSEGMENT DROPPER USERDEFINED NOTDEFINED|CABLEBRACKET CATENARYWIRE DROPPER|',
    '5|IfcCableSegment||BUSBARSEGMENT CABLESEGMENT CONDUCTORSEGMENT CONTACTWIRESEGMENT CORESEGMENT FIBERSEGMENT FIBERTUBE OPTICALCABLESEGMENT STITCHWIRE WIREPAIRSEGMENT USERDEFINED NOTDEFINED|CONTACTWIRESEGMENT FIBERSEGMENT FIBERTUBE OPTICALCABLESEGMENT STITCHWIRE WIREPAIRSEGMENT|',
    '5|IfcConveyorSegment|x|BELTCONVEYOR BUCKETCONVEYOR CHUTECONVEYOR SCREWCONVEYOR USERDEFINED NOTDEFINED||',
    '5|IfcDuctSegment||FLEXIBLESEGMENT RIGIDSEGMENT USERDEFINED NOTDEFINED||',
    '5|IfcPipeSegment||CULVERT FLEXIBLESEGMENT GUTTER RIGIDSEGMENT SPOOL USERDEFINED NOTDEFINED||',
    '4|IfcFlowStorageDevice||||',
    '5|IfcElectricFlowStorageDevice||BATTERY CAPACITOR CAPACITORBANK COMPENSATOR HARMONICFILTER INDUCTOR INDUCTORBANK RECHARGER UPS USERDEFINED NOTDEFINED|CAPACITOR COMPENSATOR INDUCTOR RECHARGER|',
    '5|IfcTank||BASIN BREAKPRESSURE EXPANSION FEEDANDEXPANSION OILRETENTIONTRAY PRESSUREVESSEL STORAGE VESSEL USERDEFINED NOTDEFINED|OILRETENTIONTRAY|',
    '4|IfcFlowTerminal||||',
    '5|IfcAirTerminal||DIFFUSER GRILLE LOUVRE REGISTER USERDEFINED NOTDEFINED||',
    '5|IfcAudioVisualAppliance||AMPLIFIER CAMERA COMMUNICATIONTERMINAL DISPLAY MICROPHONE PLAYER PROJECTOR RECEIVER RECORDINGEQUIPMENT SPEAKER SWITCHER TELEPHONE TUNER USERDEFINED NOTDEFINED|COMMUNICATIONTERMINAL RECORDINGEQUIPMENT|',
    '5|IfcCommunicationsAppliance||ANTENNA AUTOMATON COMPUTER FAX GATEWAY INTELLIGENTPERIPHERAL IPNETWORKEQUIPMENT LINESIDEELECTRONICUNIT MODEM NETWORKAPPLIANCE NETWORKBRIDGE NETWORKHUB OPTICALLINETERMINAL OPTICALNETWORKUNIT PRINTER RADIOBLOCKCENTER REPEATER ROUTER SCANNER TELECOMMAND TELEPHONYEXCHANGE TRANSITIONCOMPONENT TRANSPONDER TRANSPORTEQUIPMENT USERDEFINED NOTDEFINED|AUTOMATON INTELLIGENTPERIPHERAL IPNETWORKEQUIPMENT LINESIDEELECTRONICUNIT OPTICALLINETERMINAL OPTICALNETWORKUNIT RADIOBLOCKCENTER TELECOMMAND TELEPHONYEXCHANGE TRANSITIONCOMPONENT TRANSPONDER TRANSPORTEQUIPMENT|',
    '5|IfcElectricAppliance||DISHWASHER ELECTRICCOOKER FREESTANDINGELECTRICHEATER FREESTANDINGFAN FREESTANDINGWATERCOOLER FREESTANDINGWATERHEATER FREEZER FRIDGE_FREEZER HANDDRYER KITCHENMACHINE MICROWAVE PHOTOCOPIER REFRIGERATOR TUMBLEDRYER VENDINGMACHINE WASHINGMACHINE USERDEFINED NOTDEFINED||',
    '5|IfcFireSuppressionTerminal||BREECHINGINLET FIREHYDRANT FIREMONITOR HOSEREEL SPRINKLER SPRINKLERDEFLECTOR USERDEFINED NOTDEFINED|FIREMONITOR|',
    '5|IfcLamp||COMPACTFLUORESCENT FLUORESCENT HALOGEN HIGHPRESSUREMERCURY HIGHPRESSURESODIUM LED METALHALIDE OLED TUNGSTENFILAMENT USERDEFINED NOTDEFINED||',
    '5|IfcLightFixture||DIRECTIONSOURCE POINTSOURCE SECURITYLIGHTING USERDEFINED NOTDEFINED||',
    '5|IfcLiquidTerminal|x|HOSEREEL LOADINGARM USERDEFINED NOTDEFINED||',
    '5|IfcMedicalDevice||AIRSTATION FEEDAIRUNIT OXYGENGENERATOR OXYGENPLANT VACUUMSTATION USERDEFINED NOTDEFINED||',
    '5|IfcMobileTelecommunicationsAppliance|x|ACCESSPOINT BASEBANDUNIT BASETRANSCEIVERSTATION E_UTRAN_NODE_B GATEWAY_GPRS_SUPPORT_NODE MASTERUNIT MOBILESWITCHINGCENTER MSCSERVER PACKETCONTROLUNIT REMOTERADIOUNIT REMOTEUNIT SERVICE_GPRS_SUPPORT_NODE SUBSCRIBERSERVER USERDEFINED NOTDEFINED||',
    '5|IfcOutlet||AUDIOVISUALOUTLET COMMUNICATIONSOUTLET DATAOUTLET POWEROUTLET TELEPHONEOUTLET USERDEFINED NOTDEFINED||',
    '5|IfcSanitaryTerminal||BATH BIDET CISTERN SANITARYFOUNTAIN SHOWER SINK TOILETPAN URINAL WASHHANDBASIN WCSEAT USERDEFINED NOTDEFINED||',
    '5|IfcSignal|x|AUDIO MIXED VISUAL USERDEFINED NOTDEFINED||',
    '5|IfcSpaceHeater||CONVECTOR RADIATOR USERDEFINED NOTDEFINED||',
    '5|IfcStackTerminal||BIRDCAGE COWL RAINWATERHOPPER USERDEFINED NOTDEFINED||',
    '5|IfcWasteTerminal||FLOORTRAP FLOORWASTE GULLYSUMP GULLYTRAP ROOFDRAIN WASTEDISPOSALUNIT WASTETRAP USERDEFINED NOTDEFINED||',
    '4|IfcFlowTreatmentDevice||||',
    '5|IfcDuctSilencer||FLATOVAL RECTANGULAR ROUND USERDEFINED NOTDEFINED||',
    '5|IfcElectricFlowTreatmentDevice|x|ELECTRONICFILTER USERDEFINED NOTDEFINED||',
    '5|IfcFilter||AIRPARTICLEFILTER COMPRESSEDAIRFILTER ODORFILTER OILFILTER STRAINER WATERFILTER USERDEFINED NOTDEFINED||',
    '5|IfcInterceptor||CYCLONIC GREASE OIL PETROL USERDEFINED NOTDEFINED||',
    '2|IfcElementAssembly||ABUTMENT ACCESSORY_ASSEMBLY ARCH BEAM_GRID BRACED_FRAME CROSS_BRACING DECK DILATATIONPANEL ENTRANCEWORKS GIRDER GRID MAST PIER PYLON RAIL_MECHANICAL_EQUIPMENT_ASSEMBLY REINFORCEMENT_UNIT RIGID_FRAME SHELTER SIGNALASSEMBLY SLAB_FIELD SUMPBUSTER SUPPORTINGASSEMBLY SUSPENSIONASSEMBLY TRACKPANEL TRACTION_SWITCHING_ASSEMBLY TRAFFIC_CALMING_DEVICE TRUSS TURNOUTPANEL USERDEFINED NOTDEFINED|ABUTMENT CROSS_BRACING DECK DILATATIONPANEL ENTRANCEWORKS GRID MAST PIER PYLON RAIL_MECHANICAL_EQUIPMENT_ASSEMBLY SHELTER SIGNALASSEMBLY SUMPBUSTER SUPPORTINGASSEMBLY SUSPENSIONASSEMBLY TRACKPANEL TRACTION_SWITCHING_ASSEMBLY TRAFFIC_CALMING_DEVICE TURNOUTPANEL|T$P',
    '2|IfcElementComponent|a|||',
    '3|IfcBuildingElementPart||APRON ARMOURUNIT INSULATION PRECASTPANEL SAFETYCAGE USERDEFINED NOTDEFINED|APRON ARMOURUNIT SAFETYCAGE|',
    '3|IfcDiscreteAccessory||ANCHORPLATE BIRDPROTECTION BRACKET CABLEARRANGER ELASTIC_CUSHION EXPANSION_JOINT_DEVICE FILLER FLASHING INSULATOR LOCK PANEL_STRENGTHENING POINTMACHINEMOUNTINGDEVICE POINT_MACHINE_LOCKING_DEVICE RAILBRACE RAILPAD RAIL_LUBRICATION RAIL_MECHANICAL_EQUIPMENT SHOE SLIDINGCHAIR SOUNDABSORPTION TENSIONINGEQUIPMENT USERDEFINED NOTDEFINED|BIRDPROTECTION CABLEARRANGER ELASTIC_CUSHION EXPANSION_JOINT_DEVICE FILLER FLASHING INSULATOR LOCK PANEL_STRENGTHENING POINTMACHINEMOUNTINGDEVICE POINT_MACHINE_LOCKING_DEVICE RAILBRACE RAILPAD RAIL_LUBRICATION RAIL_MECHANICAL_EQUIPMENT SLIDINGCHAIR SOUNDABSORPTION TENSIONINGEQUIPMENT|',
    '3|IfcFastener||GLUE MORTAR WELD USERDEFINED NOTDEFINED||',
    '3|IfcImpactProtectionDevice|x|BUMPER CRASHCUSHION DAMPINGSYSTEM FENDER USERDEFINED NOTDEFINED||',
    '3|IfcMechanicalFastener||ANCHORBOLT BOLT CHAIN COUPLER DOWEL NAIL NAILPLATE RAILFASTENING RAILJOINT RIVET ROPE SCREW SHEARCONNECTOR STAPLE STUDSHEARCONNECTOR USERDEFINED NOTDEFINED|CHAIN COUPLER RAILFASTENING RAILJOINT ROPE|T$$P',
    '3|IfcReinforcingElement|a|||T$',
    '4|IfcReinforcingBar||ANCHORING EDGE LIGATURE MAIN PUNCHING RING SHEAR SPACEBAR STUD USERDEFINED NOTDEFINED|SPACEBAR|T$$$$P$',
    '4|IfcReinforcingMesh||USERDEFINED NOTDEFINED||T$$$$$$$$$P',
    '4|IfcTendon||BAR COATED STRAND WIRE USERDEFINED NOTDEFINED||T$P$$$$$$$',
    '4|IfcTendonAnchor||COUPLER FIXED_END TENSIONING_END USERDEFINED NOTDEFINED||T$P',
    '4|IfcTendonConduit|x|COUPLER DIABOLO DUCT GROUTING_DUCT TRUMPET USERDEFINED NOTDEFINED||T$P',
    '3|IfcSign|x|MARKER MIRROR PICTORAL USERDEFINED NOTDEFINED||',
    '3|IfcVibrationDamper|x|AXIAL_YIELD BENDING_YIELD FRICTION RUBBER SHEAR_YIELD VISCOUS USERDEFINED NOTDEFINED||',
    '3|IfcVibrationIsolator||BASE COMPRESSION SPRING USERDEFINED NOTDEFINED|BASE|',
    '2|IfcFeatureElement|a|||',
    '3|IfcFeatureElementAddition|a|||',
    '4|IfcProjectionElement||BLISTER DEVIATOR USERDEFINED NOTDEFINED|BLISTER DEVIATOR|',
    '3|IfcFeatureElementSubtraction|a|||',
    '4|IfcEarthworksCut|x|BASE_EXCAVATION CUT DREDGING EXCAVATION OVEREXCAVATION PAVEMENTMILLING STEPEXCAVATION TOPSOILREMOVAL TRENCH USERDEFINED NOTDEFINED||',
    '4|IfcOpeningElement||OPENING RECESS USERDEFINED NOTDEFINED||',
    '4|IfcVoidingFeature||CHAMFER CUTOUT EDGE HOLE MITER NOTCH USERDEFINED NOTDEFINED||',
    '3|IfcSurfaceFeature||DEFECT HATCHMARKING LINEMARKING MARK NONSKIDSURFACING PAVEMENTSURFACEMARKING RUMBLESTRIP SYMBOLMARKING TAG TRANSVERSERUMBLESTRIP TREATMENT USERDEFINED NOTDEFINED|DEFECT HATCHMARKING LINEMARKING NONSKIDSURFACING PAVEMENTSURFACEMARKING RUMBLESTRIP SYMBOLMARKING TRANSVERSERUMBLESTRIP|',
    '2|IfcFurnishingElement||||',
    '3|IfcFurniture||BED CHAIR DESK FILECABINET SHELF SOFA TABLE TECHNICALCABINET USERDEFINED NOTDEFINED|TECHNICALCABINET|',
    '3|IfcSystemFurnitureElement||PANEL SUBRACK WORKSURFACE USERDEFINED NOTDEFINED|SUBRACK|',
    '2|IfcGeographicElement||SOIL_BORING_POINT TERRAIN VEGETATION USERDEFINED NOTDEFINED|SOIL_BORING_POINT VEGETATION|',
    '2|IfcGeotechnicalElement|ax|||',
    '3|IfcGeotechnicalAssembly|ax|||',
    '4|IfcBorehole|x|||',
    '4|IfcGeomodel|x|||',
    '4|IfcGeoslice|x|||',
    '3|IfcGeotechnicalStratum|x|SOLID VOID WATER USERDEFINED NOTDEFINED||',
    '2|IfcTransportationDevice|ax|||',
    '3|IfcTransportElement||CRANEWAY ELEVATOR ESCALATOR HAULINGGEAR LIFTINGGEAR MOVINGWALKWAY USERDEFINED NOTDEFINED|HAULINGGEAR|',
    '3|IfcVehicle|x|CARGO ROLLINGSTOCK VEHICLE VEHICLEAIR VEHICLEMARINE VEHICLETRACKED VEHICLEWHEELED USERDEFINED NOTDEFINED||',
    '2|IfcVirtualElement||BOUNDARY CLEARANCE PROVISIONFORVOID USERDEFINED NOTDEFINED||',
    '1|IfcLinearElement|x|||',
    '2|IfcAlignmentCant|x|||$',
    '2|IfcAlignmentHorizontal|x|||',
    '2|IfcAlignmentSegment|x|||$',
    '2|IfcAlignmentVertical|x|||',
    '1|IfcPort|a|||',
    '2|IfcDistributionPort||CABLE CABLECARRIER DUCT PIPE WIRELESS USERDEFINED NOTDEFINED|WIRELESS|$P$',
    '1|IfcPositioningElement|ax|||',
    '2|IfcGrid||IRREGULAR RADIAL RECTANGULAR TRIANGULAR USERDEFINED NOTDEFINED||$$$P',
    '2|IfcLinearPositioningElement|x|||',
    '3|IfcAlignment|x|USERDEFINED NOTDEFINED||P',
    '2|IfcReferent|x|BOUNDARY INTERSECTION KILOPOINT LANDMARK MILEPOINT POSITION REFERENCEMARKER STATION SUPERELEVATIONEVENT WIDTHEVENT USERDEFINED NOTDEFINED||P',
    '1|IfcSpatialElement|a|||$',
    '2|IfcExternalSpatialStructureElement|a|||$',
    '3|IfcExternalSpatialElement||EXTERNAL EXTERNAL_EARTH EXTERNAL_FIRE EXTERNAL_WATER USERDEFINED NOTDEFINED||$P',
    '2|IfcSpatialStructureElement|a|||$$',
    '3|IfcFacility|x|||$$',
    '4|IfcBridge|x|ARCHED CABLE_STAYED CANTILEVER CULVERT FRAMEWORK GIRDER SUSPENSION TRUSS USERDEFINED NOTDEFINED||$$P',
    '4|IfcMarineFacility|x|BARRIERBEACH BREAKWATER CANAL DRYDOCK FLOATINGDOCK HYDROLIFT JETTY LAUNCHRECOVERY MARINEDEFENCE NAVIGATIONALCHANNEL PORT QUAY REVETMENT SHIPLIFT SHIPLOCK SHIPYARD SLIPWAY WATERWAY WATERWAYSHIPLIFT USERDEFINED NOTDEFINED||$$P',
    '4|IfcRailway|x|USERDEFINED NOTDEFINED||$$P',
    '4|IfcRoad|x|USERDEFINED NOTDEFINED||$$P',
    '3|IfcFacilityPart|ax|||$$$',
    '4|IfcBridgePart|x|ABUTMENT DECK DECK_SEGMENT FOUNDATION PIER PIER_SEGMENT PYLON SUBSTRUCTURE SUPERSTRUCTURE SURFACESTRUCTURE USERDEFINED NOTDEFINED||$$$P',
    '4|IfcFacilityPartCommon|x|ABOVEGROUND BELOWGROUND JUNCTION LEVELCROSSING SEGMENT SUBSTRUCTURE SUPERSTRUCTURE TERMINAL USERDEFINED NOTDEFINED||$$$P',
    '4|IfcMarinePart|x|ABOVEWATERLINE ANCHORAGE APPROACHCHANNEL BELOWWATERLINE BERTHINGSTRUCTURE CHAMBER CILL_LEVEL COPELEVEL CORE CREST GATEHEAD GUDINGSTRUCTURE HIGHWATERLINE LANDFIELD LEEWARDSIDE LOWWATERLINE MANUFACTURING NAVIGATIONALAREA PROTECTION SHIPTRANSFER STORAGEAREA VEHICLESERVICING WATERFIELD WEATHERSIDE USERDEFINED NOTDEFINED||$$$P',
    '4|IfcRailwayPart|x|ABOVETRACK DILATIONTRACK LINESIDE LINESIDEPART PLAINTRACK SUBSTRUCTURE TRACK TRACKPART TURNOUTTRACK USERDEFINED NOTDEFINED||$$$P',
    '4|IfcRoadPart|x|BICYCLECROSSING BUS_STOP CARRIAGEWAY CENTRALISLAND CENTRALRESERVE HARDSHOULDER INTERSECTION LAYBY PARKINGBAY PASSINGBAY PEDESTRIAN_CROSSING RAILWAYCROSSING REFUGEISLAND ROADSEGMENT ROADSIDE ROADSIDEPART ROADWAYPLATEAU ROUNDABOUT SHOULDER SIDEWALK SOFTSHOULDER TOLLPLAZA TRAFFICISLAND TRAFFICLANE USERDEFINED NOTDEFINED||$$$P',
    '3|IfcSite||||$$$$$$$',
    '3|IfcSpace||BERTH EXTERNAL GFA INTERNAL PARKING SPACE USERDEFINED NOTDEFINED|BERTH|$$P$',
    '2|IfcSpatialZone||CONSTRUCTION FIRESAFETY INTERFERENCE LIGHTING OCCUPANCY RESERVATION SECURITY THERMAL TRANSPORT VENTILATION USERDEFINED NOTDEFINED|INTERFERENCE RESERVATION|$P',
    '1|IfcStructuralActivity|a|||$$',
    '2|IfcStructuralAction|a|||$$$',
    '3|IfcStructuralCurveAction||CONST DISCRETE EQUIDISTANT LINEAR PARABOLA POLYGONAL SINUS USERDEFINED NOTDEFINED||$$$$P',
    '4|IfcStructuralLinearAction||CONST DISCRETE EQUIDISTANT LINEAR PARABOLA POLYGONAL SINUS USERDEFINED NOTDEFINED||$$$$P',
    '3|IfcStructuralPointAction||||$$$',
    '3|IfcStructuralSurfaceAction||BILINEAR CONST DISCRETE ISOCONTOUR USERDEFINED NOTDEFINED||$$$$P',
    '4|IfcStructuralPlanarAction||BILINEAR CONST DISCRETE ISOCONTOUR USERDEFINED NOTDEFINED||$$$$P',
    '2|IfcStructuralReaction|a|||$$',
    '3|IfcStructuralCurveReaction||CONST DISCRETE EQUIDISTANT LINEAR PARABOLA POLYGONAL SINUS USERDEFINED NOTDEFINED||$$P',
    '3|IfcStructuralPointReaction||||$$',
    '3|IfcStructuralSurfaceReaction||BILINEAR CONST DISCRETE ISOCONTOUR USERDEFINED NOTDEFINED||$$P',
    '1|IfcStructuralItem|a|||',
    '2|IfcStructuralConnection|a|||$',
    '3|IfcStructuralCurveConnection||||$$',
    '3|IfcStructuralPointConnection||||$$',
    '3|IfcStructuralSurfaceConnection||||$',
    '2|IfcStructuralMember|a|||',
    '3|IfcStructuralCurveMember||CABLE COMPRESSION_MEMBER PIN_JOINED_MEMBER RIGID_JOINED_MEMBER TENSION_MEMBER USERDEFINED NOTDEFINED||P$',
    '4|IfcStructuralCurveMemberVarying||CABLE COMPRESSION_MEMBER PIN_JOINED_MEMBER RIGID_JOINED_MEMBER TENSION_MEMBER USERDEFINED NOTDEFINED||P$',
    '3|IfcStructuralSurfaceMember||BENDING_ELEMENT MEMBRANE_ELEMENT SHELL USERDEFINED NOTDEFINED||P$',
    '4|IfcStructuralSurfaceMemberVarying||BENDING_ELEMENT MEMBRANE_ELEMENT SHELL USERDEFINED NOTDEFINED||P$',
    '0|IfcTypeProduct|ah|||',
    '1|IfcElementType|a|||T$',
    '2|IfcBuiltElementType|x|||T$',
    '3|IfcBeamType||BEAM CORNICE DIAPHRAGM EDGEBEAM GIRDER_SEGMENT HATSTONE HOLLOWCORE JOIST LINTEL PIERCAP SPANDREL T_BEAM USERDEFINED NOTDEFINED|CORNICE DIAPHRAGM EDGEBEAM GIRDER_SEGMENT HATSTONE PIERCAP|T$P',
    '3|IfcBearingType|x|CYLINDRICAL DISK ELASTOMERIC GUIDE POT ROCKER ROLLER SPHERICAL USERDEFINED NOTDEFINED||T$P',
    '3|IfcBuildingElementProxyType||COMPLEX ELEMENT PARTIAL PROVISIONFORSPACE PROVISIONFORVOID USERDEFINED NOTDEFINED||T$P',
    '3|IfcChimneyType||USERDEFINED NOTDEFINED||T$P',
    '3|IfcColumnType||COLUMN PIERSTEM PIERSTEM_SEGMENT PILASTER STANDCOLUMN USERDEFINED NOTDEFINED|PIERSTEM PIERSTEM_SEGMENT STANDCOLUMN|T$P',
    '3|IfcCourseType|x|ARMOUR BALLASTBED CORE FILTER PAVEMENT PROTECTION USERDEFINED NOTDEFINED||T$P',
    '3|IfcCoveringType||CEILING CLADDING COPING FLOORING INSULATION MEMBRANE MOLDING ROOFING SKIRTINGBOARD SLEEVING TOPPING WRAPPING USERDEFINED NOTDEFINED|COPING TOPPING|T$P',
    '3|IfcCurtainWallType||USERDEFINED NOTDEFINED||T$P',
    '3|IfcDeepFoundationType|x|||T$',
    '4|IfcCaissonFoundationType|x|CAISSON WELL USERDEFINED NOTDEFINED||T$P',
    '4|IfcPileType||BORED COHESION DRIVEN FRICTION JETGROUTING SUPPORT USERDEFINED NOTDEFINED||T$P',
    '3|IfcDoorType||BOOM_BARRIER DOOR GATE TRAPDOOR TURNSTILE USERDEFINED NOTDEFINED|BOOM_BARRIER TURNSTILE|T$P$$$',
    '3|IfcFootingType||CAISSON_FOUNDATION FOOTING_BEAM PAD_FOOTING PILE_CAP STRIP_FOOTING USERDEFINED NOTDEFINED||T$P',
    '3|IfcKerbType|x|USERDEFINED NOTDEFINED||T$P',
    '3|IfcMemberType||ARCH_SEGMENT BRACE CHORD COLLAR MEMBER MULLION PLATE POST PURLIN RAFTER STAY_CABLE STIFFENING_RIB STRINGER STRUCTURALCABLE STRUT STUD SUSPENDER SUSPENSION_CABLE TIEBAR USERDEFINED NOTDEFINED|ARCH_SEGMENT STAY_CABLE STIFFENING_RIB STRUCTURALCABLE SUSPENDER SUSPENSION_CABLE TIEBAR|T$P',
    '3|IfcMooringDeviceType|x|BOLLARD LINETENSIONER MAGNETICDEVICE MOORINGHOOKS VACUUMDEVICE USERDEFINED NOTDEFINED||T$P',
    '3|IfcNavigationElementType|x|BEACON BUOY USERDEFINED NOTDEFINED||T$P',
    '3|IfcPavementType|x|FLEXIBLE RIGID USERDEFINED NOTDEFINED||T$P',
    '3|IfcPlateType||BASE_PLATE COVER_PLATE CURTAIN_PANEL FLANGE_PLATE GUSSET_PLATE SHEET SPLICE_PLATE STIFFENER_PLATE WEB_PLATE USERDEFINED NOTDEFINED|BASE_PLATE COVER_PLATE FLANGE_PLATE GUSSET_PLATE SPLICE_PLATE STIFFENER_PLATE WEB_PLATE|T$P',
    '3|IfcRailType|x|BLADE CHECKRAIL GUARDRAIL RACKRAIL RAIL STOCKRAIL USERDEFINED NOTDEFINED||T$P',
    '3|IfcRailingType||BALUSTRADE FENCE GUARDRAIL HANDRAIL USERDEFINED NOTDEFINED|FENCE|T$P',
    '3|IfcRampFlightType||SPIRAL STRAIGHT USERDEFINED NOTDEFINED||T$P',
    '3|IfcRampType||HALF_TURN_RAMP QUARTER_TURN_RAMP SPIRAL_RAMP STRAIGHT_RUN_RAMP TWO_QUARTER_TURN_RAMP TWO_STRAIGHT_RUN_RAMP USERDEFINED NOTDEFINED||T$P',
    '3|IfcRoofType||BARREL_ROOF BUTTERFLY_ROOF DOME_ROOF FLAT_ROOF FREEFORM GABLE_ROOF GAMBREL_ROOF HIPPED_GABLE_ROOF HIP_ROOF MANSARD_ROOF PAVILION_ROOF RAINBOW_ROOF SHED_ROOF USERDEFINED NOTDEFINED||T$P',
    '3|IfcShadingDeviceType||AWNING JALOUSIE SHUTTER USERDEFINED NOTDEFINED||T$P',
    '3|IfcSlabType||APPROACH_SLAB BASESLAB FLOOR LANDING PAVING ROOF SIDEWALK TRACKSLAB WEARING USERDEFINED NOTDEFINED|APPROACH_SLAB PAVING SIDEWALK TRACKSLAB WEARING|T$P',
    '3|IfcStairFlightType||CURVED FREEFORM SPIRAL STRAIGHT WINDER USERDEFINED NOTDEFINED||T$P',
    '3|IfcStairType||CURVED_RUN_STAIR DOUBLE_RETURN_STAIR HALF_TURN_STAIR HALF_WINDING_STAIR LADDER QUARTER_TURN_STAIR QUARTER_WINDING_STAIR SPIRAL_STAIR STRAIGHT_RUN_STAIR THREE_QUARTER_TURN_STAIR THREE_QUARTER_WINDING_STAIR TWO_CURVED_RUN_STAIR TWO_QUARTER_TURN_STAIR TWO_QUARTER_WINDING_STAIR TWO_STRAIGHT_RUN_STAIR USERDEFINED NOTDEFINED|LADDER|T$P',
    '3|IfcTrackElementType|x|BLOCKINGDEVICE DERAILER FROG HALF_SET_OF_BLADES SLEEPER SPEEDREGULATOR TRACKENDOFALIGNMENT VEHICLESTOP USERDEFINED NOTDEFINED||T$P',
    '3|IfcWallType||ELEMENTEDWALL MOVABLE PARAPET PARTITIONING PLUMBINGWALL POLYGONAL RETAININGWALL SHEAR SOLIDWALL STANDARD WAVEWALL USERDEFINED NOTDEFINED|RETAININGWALL WAVEWALL|T$P',
    '3|IfcWindowType||LIGHTDOME SKYLIGHT WINDOW USERDEFINED NOTDEFINED||T$P$$$',
    '2|IfcCivilElementType||||T$',
    '2|IfcDistributionElementType||||T$',
    '3|IfcDistributionControlElementType|a|||T$',
    '4|IfcActuatorType||ELECTRICACTUATOR HANDOPERATEDACTUATOR HYDRAULICACTUATOR PNEUMATICACTUATOR THERMOSTATICACTUATOR USERDEFINED NOTDEFINED||T$P',
    '4|IfcAlarmType||BELL BREAKGLASSBUTTON LIGHT MANUALPULLBOX RAILWAYCROCODILE RAILWAYDETONATOR SIREN WHISTLE USERDEFINED NOTDEFINED|RAILWAYCROCODILE RAILWAYDETONATOR|T$P',
    '4|IfcControllerType||FLOATING MULTIPOSITION PROGRAMMABLE PROPORTIONAL TWOPOSITION USERDEFINED NOTDEFINED||T$P',
    '4|IfcFlowInstrumentType||AMMETER COMBINED FREQUENCYMETER PHASEANGLEMETER POWERFACTORMETER PRESSUREGAUGE THERMOMETER VOLTMETER VOLTMETER_PEAK VOLTMETER_RMS USERDEFINED NOTDEFINED|COMBINED VOLTMETER|T$P',
    '4|IfcProtectiveDeviceTrippingUnitType||ELECTROMAGNETIC ELECTRONIC RESIDUALCURRENT THERMAL USERDEFINED NOTDEFINED||T$P',
    '4|IfcSensorType||CO2SENSOR CONDUCTANCESENSOR CONTACTSENSOR COSENSOR EARTHQUAKESENSOR FIRESENSOR FLOWSENSOR FOREIGNOBJECTDETECTIONSENSOR FROSTSENSOR GASSENSOR HEATSENSOR HUMIDITYSENSOR IDENTIFIERSENSOR IONCONCENTRATIONSENSOR LEVELSENSOR LIGHTSENSOR MOISTURESENSOR MOVEMENTSENSOR OBSTACLESENSOR PHSENSOR PRESSURESENSOR RADIATIONSENSOR RADIOACTIVITYSENSOR RAINSENSOR SMOKESENSOR SNOWDEPTHSENSOR SOUNDSENSOR TEMPERATURESENSOR TRAINSENSOR TURNOUTCLOSURESENSOR WHEELSENSOR WINDSENSOR USERDEFINED NOTDEFINED|EARTHQUAKESENSOR FOREIGNOBJECTDETECTIONSENSOR OBSTACLESENSOR RAINSENSOR SNOWDEPTHSENSOR TRAINSENSOR TURNOUTCLOSURESENSOR WHEELSENSOR|T$P',
    '4|IfcUnitaryControlElementType||ALARMPANEL BASESTATIONCONTROLLER COMBINED CONTROLPANEL GASDETECTIONPANEL HUMIDISTAT INDICATORPANEL MIMICPANEL THERMOSTAT WEATHERSTATION USERDEFINED NOTDEFINED|BASESTATIONCONTROLLER COMBINED|T$P',
    '3|IfcDistributionFlowElementType|a|||T$',
    '4|IfcDistributionChamberElementType||FORMEDDUCT INSPECTIONCHAMBER INSPECTIONPIT MANHOLE METERCHAMBER SUMP TRENCH VALVECHAMBER USERDEFINED NOTDEFINED||T$P',
    '4|IfcEnergyConversionDeviceType|a|||T$',
    '5|IfcAirToAirHeatRecoveryType||FIXEDPLATECOUNTERFLOWEXCHANGER FIXEDPLATECROSSFLOWEXCHANGER FIXEDPLATEPARALLELFLOWEXCHANGER HEATPIPE ROTARYWHEEL RUNAROUNDCOILLOOP THERMOSIPHONCOILTYPEHEATEXCHANGERS THERMOSIPHONSEALEDTUBEHEATEXCHANGERS TWINTOWERENTHALPYRECOVERYLOOPS USERDEFINED NOTDEFINED||T$P',
    '5|IfcBoilerType||STEAM WATER USERDEFINED NOTDEFINED||T$P',
    '5|IfcBurnerType||USERDEFINED NOTDEFINED||T$P',
    '5|IfcChillerType||AIRCOOLED HEATRECOVERY WATERCOOLED USERDEFINED NOTDEFINED||T$P',
    '5|IfcCoilType||DXCOOLINGCOIL ELECTRICHEATINGCOIL GASHEATINGCOIL HYDRONICCOIL STEAMHEATINGCOIL WATERCOOLINGCOIL WATERHEATINGCOIL USERDEFINED NOTDEFINED||T$P',
    '5|IfcCondenserType||AIRCOOLED EVAPORATIVECOOLED WATERCOOLED WATERCOOLEDBRAZEDPLATE WATERCOOLEDSHELLCOIL WATERCOOLEDSHELLTUBE WATERCOOLEDTUBEINTUBE USERDEFINED NOTDEFINED||T$P',
    '5|IfcCooledBeamType||ACTIVE PASSIVE USERDEFINED NOTDEFINED||T$P',
    '5|IfcCoolingTowerType||MECHANICALFORCEDDRAFT MECHANICALINDUCEDDRAFT NATURALDRAFT USERDEFINED NOTDEFINED||T$P',
    '5|IfcElectricGeneratorType||CHP ENGINEGENERATOR STANDALONE USERDEFINED NOTDEFINED||T$P',
    '5|IfcElectricMotorType||DC INDUCTION POLYPHASE RELUCTANCESYNCHRONOUS SYNCHRONOUS USERDEFINED NOTDEFINED||T$P',
    '5|IfcEngineType||EXTERNALCOMBUSTION INTERNALCOMBUSTION USERDEFINED NOTDEFINED||T$P',
    '5|IfcEvaporativeCoolerType||DIRECTEVAPORATIVEAIRWASHER DIRECTEVAPORATIVEPACKAGEDROTARYAIRCOOLER DIRECTEVAPORATIVERANDOMMEDIAAIRCOOLER DIRECTEVAPORATIVERIGIDMEDIAAIRCOOLER DIRECTEVAPORATIVESLINGERSPACKAGEDAIRCOOLER INDIRECTDIRECTCOMBINATION INDIRECTEVAPORATIVECOOLINGTOWERORCOILCOOLER INDIRECTEVAPORATIVEPACKAGEAIRCOOLER INDIRECTEVAPORATIVEWETCOIL USERDEFINED NOTDEFINED||T$P',
    '5|IfcEvaporatorType||DIRECTEXPANSION DIRECTEXPANSIONBRAZEDPLATE DIRECTEXPANSIONSHELLANDTUBE DIRECTEXPANSIONTUBEINTUBE FLOODEDSHELLANDTUBE SHELLANDCOIL USERDEFINED NOTDEFINED||T$P',
    '5|IfcHeatExchangerType||PLATE SHELLANDTUBE TURNOUTHEATING USERDEFINED NOTDEFINED|TURNOUTHEATING|T$P',
    '5|IfcHumidifierType||ADIABATICAIRWASHER ADIABATICATOMIZING ADIABATICCOMPRESSEDAIRNOZZLE ADIABATICPAN ADIABATICRIGIDMEDIA ADIABATICULTRASONIC ADIABATICWETTEDELEMENT ASSISTEDBUTANE ASSISTEDELECTRIC ASSISTEDNATURALGAS ASSISTEDPROPANE ASSISTEDSTEAM STEAMINJECTION USERDEFINED NOTDEFINED||T$P',
    '5|IfcMotorConnectionType||BELTDRIVE COUPLING DIRECTDRIVE USERDEFINED NOTDEFINED||T$P',
    '5|IfcSolarDeviceType||SOLARCOLLECTOR SOLARPANEL USERDEFINED NOTDEFINED||T$P',
    '5|IfcTransformerType||CHOPPER COMBINED CURRENT FREQUENCY INVERTER RECTIFIER VOLTAGE USERDEFINED NOTDEFINED|CHOPPER COMBINED|T$P',
    '5|IfcTubeBundleType||FINNED USERDEFINED NOTDEFINED||T$P',
    '5|IfcUnitaryEquipmentType||AIRCONDITIONINGUNIT AIRHANDLER DEHUMIDIFIER ROOFTOPUNIT SPLITSYSTEM USERDEFINED NOTDEFINED||T$P',
    '4|IfcFlowControllerType|a|||T$',
    '5|IfcAirTerminalBoxType||CONSTANTFLOW VARIABLEFLOWPRESSUREDEPENDANT VARIABLEFLOWPRESSUREINDEPENDANT USERDEFINED NOTDEFINED||T$P',
    '5|IfcDamperType||BACKDRAFTDAMPER BALANCINGDAMPER BLASTDAMPER CONTROLDAMPER FIREDAMPER FIRESMOKEDAMPER FUMEHOODEXHAUST GRAVITYDAMPER GRAVITYRELIEFDAMPER RELIEFDAMPER SMOKEDAMPER USERDEFINED NOTDEFINED||T$P',
    '5|IfcDistributionBoardType|x|CONSUMERUNIT DISPATCHINGBOARD DISTRIBUTIONBOARD DISTRIBUTIONFRAME MOTORCONTROLCENTRE SWITCHBOARD USERDEFINED NOTDEFINED||T$P',
    '5|IfcElectricDistributionBoardType||CONSUMERUNIT DISTRIBUTIONBOARD MOTORCONTROLCENTRE SWITCHBOARD USERDEFINED NOTDEFINED||T$P',
    '5|IfcElectricTimeControlType||RELAY TIMECLOCK TIMEDELAY USERDEFINED NOTDEFINED||T$P',
    '5|IfcFlowMeterType||ENERGYMETER GASMETER OILMETER WATERMETER USERDEFINED NOTDEFINED||T$P',
    '5|IfcProtectiveDeviceType||ANTI_ARCING_DEVICE CIRCUITBREAKER EARTHINGSWITCH EARTHLEAKAGECIRCUITBREAKER FUSEDISCONNECTOR RESIDUALCURRENTCIRCUITBREAKER RESIDUALCURRENTSWITCH SPARKGAP VARISTOR VOLTAGELIMITER USERDEFINED NOTDEFINED|ANTI_ARCING_DEVICE SPARKGAP VOLTAGELIMITER|T$P',
    '5|IfcSwitchingDeviceType||CONTACTOR DIMMERSWITCH EMERGENCYSTOP KEYPAD MOMENTARYSWITCH RELAY SELECTORSWITCH STARTER START_AND_STOP_EQUIPMENT SWITCHDISCONNECTOR TOGGLESWITCH USERDEFINED NOTDEFINED|RELAY START_AND_STOP_EQUIPMENT|T$P',
    '5|IfcValveType||AIRRELEASE ANTIVACUUM CHANGEOVER CHECK COMMISSIONING DIVERTING DOUBLECHECK DOUBLEREGULATING DRAWOFFCOCK FAUCET FLUSHING GASCOCK GASTAP ISOLATING MIXING PRESSUREREDUCING PRESSURERELIEF REGULATING SAFETYCUTOFF STEAMTRAP STOPCOCK USERDEFINED NOTDEFINED||T$P',
    '4|IfcFlowFittingType|a|||T$',
    '5|IfcCableCarrierFittingType||BEND CONNECTOR CROSS JUNCTION REDUCER TEE TRANSITION USERDEFINED NOTDEFINED|CONNECTOR JUNCTION TRANSITION|T$P',
    '5|IfcCableFittingType||CONNECTOR ENTRY EXIT FANOUT JUNCTION TRANSITION USERDEFINED NOTDEFINED|FANOUT|T$P',
    '5|IfcDuctFittingType||BEND CONNECTOR ENTRY EXIT JUNCTION OBSTRUCTION TRANSITION USERDEFINED NOTDEFINED||T$P',
    '5|IfcJunctionBoxType||DATA POWER USERDEFINED NOTDEFINED||T$P',
    '5|IfcPipeFittingType||BEND CONNECTOR ENTRY EXIT JUNCTION OBSTRUCTION TRANSITION USERDEFINED NOTDEFINED||T$P',
    '4|IfcFlowMovingDeviceType|a|||T$',
    '5|IfcCompressorType||BOOSTER DYNAMIC HERMETIC OPENTYPE RECIPROCATING ROLLINGPISTON ROTARY ROTARYVANE SCROLL SEMIHERMETIC SINGLESCREW SINGLESTAGE TROCHOIDAL TWINSCREW WELDEDSHELLHERMETIC USERDEFINED NOTDEFINED||T$P',
    '5|IfcFanType||CENTRIFUGALAIRFOIL CENTRIFUGALBACKWARDINCLINEDCURVED CENTRIFUGALFORWARDCURVED CENTRIFUGALRADIAL PROPELLORAXIAL TUBEAXIAL VANEAXIAL USERDEFINED NOTDEFINED||T$P',
    '5|IfcPumpType||CIRCULATOR ENDSUCTION SPLITCASE SUBMERSIBLEPUMP SUMPPUMP VERTICALINLINE VERTICALTURBINE USERDEFINED NOTDEFINED||T$P',
    '4|IfcFlowSegmentType|a|||T$',
    '5|IfcCableCarrierSegmentType||CABLEBRACKET CABLELADDERSEGMENT CABLETRAYSEGMENT CABLETRUNKINGSEGMENT CATENARYWIRE CONDUITSEGMENT DROPPER USERDEFINED NOTDEFINED|CABLEBRACKET CATENARYWIRE DROPPER|T$P',
    '5|IfcCableSegmentType||BUSBARSEGMENT CABLESEGMENT CONDUCTORSEGMENT CONTACTWIRESEGMENT CORESEGMENT FIBERSEGMENT FIBERTUBE OPTICALCABLESEGMENT STITCHWIRE WIREPAIRSEGMENT USERDEFINED NOTDEFINED|CONTACTWIRESEGMENT FIBERSEGMENT FIBERTUBE OPTICALCABLESEGMENT STITCHWIRE WIREPAIRSEGMENT|T$P',
    '5|IfcConveyorSegmentType|x|BELTCONVEYOR BUCKETCONVEYOR CHUTECONVEYOR SCREWCONVEYOR USERDEFINED NOTDEFINED||T$P',
    '5|IfcDuctSegmentType||FLEXIBLESEGMENT RIGIDSEGMENT USERDEFINED NOTDEFINED||T$P',
    '5|IfcPipeSegmentType||CULVERT FLEXIBLESEGMENT GUTTER RIGIDSEGMENT SPOOL USERDEFINED NOTDEFINED||T$P',
    '4|IfcFlowStorageDeviceType|a|||T$',
    '5|IfcElectricFlowStorageDeviceType||BATTERY CAPACITOR CAPACITORBANK COMPENSATOR HARMONICFILTER INDUCTOR INDUCTORBANK RECHARGER UPS USERDEFINED NOTDEFINED|CAPACITOR COMPENSATOR INDUCTOR RECHARGER|T$P',
    '5|IfcTankType||BASIN BREAKPRESSURE EXPANSION FEEDANDEXPANSION OILRETENTIONTRAY PRESSUREVESSEL STORAGE VESSEL USERDEFINED NOTDEFINED|OILRETENTIONTRAY|T$P',
    '4|IfcFlowTerminalType|a|||T$',
    '5|IfcAirTerminalType||DIFFUSER GRILLE LOUVRE REGISTER USERDEFINED NOTDEFINED||T$P',
    '5|IfcAudioVisualApplianceType||AMPLIFIER CAMERA COMMUNICATIONTERMINAL DISPLAY MICROPHONE PLAYER PROJECTOR RECEIVER RECORDINGEQUIPMENT SPEAKER SWITCHER TELEPHONE TUNER USERDEFINED NOTDEFINED|COMMUNICATIONTERMINAL RECORDINGEQUIPMENT|T$P',
    '5|IfcCommunicationsApplianceType||ANTENNA AUTOMATON COMPUTER FAX GATEWAY INTELLIGENTPERIPHERAL IPNETWORKEQUIPMENT LINESIDEELECTRONICUNIT MODEM NETWORKAPPLIANCE NETWORKBRIDGE NETWORKHUB OPTICALLINETERMINAL OPTICALNETWORKUNIT PRINTER RADIOBLOCKCENTER REPEATER ROUTER SCANNER TELECOMMAND TELEPHONYEXCHANGE TRANSITIONCOMPONENT TRANSPONDER TRANSPORTEQUIPMENT USERDEFINED NOTDEFINED|AUTOMATON INTELLIGENTPERIPHERAL IPNETWORKEQUIPMENT LINESIDEELECTRONICUNIT OPTICALLINETERMINAL OPTICALNETWORKUNIT RADIOBLOCKCENTER TELECOMMAND TELEPHONYEXCHANGE TRANSITIONCOMPONENT TRANSPONDER TRANSPORTEQUIPMENT|T$P',
    '5|IfcElectricApplianceType||DISHWASHER ELECTRICCOOKER FREESTANDINGELECTRICHEATER FREESTANDINGFAN FREESTANDINGWATERCOOLER FREESTANDINGWATERHEATER FREEZER FRIDGE_FREEZER HANDDRYER KITCHENMACHINE MICROWAVE PHOTOCOPIER REFRIGERATOR TUMBLEDRYER VENDINGMACHINE WASHINGMACHINE USERDEFINED NOTDEFINED||T$P',
    '5|IfcFireSuppressionTerminalType||BREECHINGINLET FIREHYDRANT FIREMONITOR HOSEREEL SPRINKLER SPRINKLERDEFLECTOR USERDEFINED NOTDEFINED|FIREMONITOR|T$P',
    '5|IfcLampType||COMPACTFLUORESCENT FLUORESCENT HALOGEN HIGHPRESSUREMERCURY HIGHPRESSURESODIUM LED METALHALIDE OLED TUNGSTENFILAMENT USERDEFINED NOTDEFINED||T$P',
    '5|IfcLightFixtureType||DIRECTIONSOURCE POINTSOURCE SECURITYLIGHTING USERDEFINED NOTDEFINED||T$P',
    '5|IfcLiquidTerminalType|x|HOSEREEL LOADINGARM USERDEFINED NOTDEFINED||T$P',
    '5|IfcMedicalDeviceType||AIRSTATION FEEDAIRUNIT OXYGENGENERATOR OXYGENPLANT VACUUMSTATION USERDEFINED NOTDEFINED||T$P',
    '5|IfcMobileTelecommunicationsApplianceType|x|ACCESSPOINT BASEBANDUNIT BASETRANSCEIVERSTATION E_UTRAN_NODE_B GATEWAY_GPRS_SUPPORT_NODE MASTERUNIT MOBILESWITCHINGCENTER MSCSERVER PACKETCONTROLUNIT REMOTERADIOUNIT REMOTEUNIT SERVICE_GPRS_SUPPORT_NODE SUBSCRIBERSERVER USERDEFINED NOTDEFINED||T$P',
    '5|IfcOutletType||AUDIOVISUALOUTLET COMMUNICATIONSOUTLET DATAOUTLET POWEROUTLET TELEPHONEOUTLET USERDEFINED NOTDEFINED||T$P',
    '5|IfcSanitaryTerminalType||BATH BIDET CISTERN SANITARYFOUNTAIN SHOWER SINK TOILETPAN URINAL WASHHANDBASIN WCSEAT USERDEFINED NOTDEFINED||T$P',
    '5|IfcSignalType|x|AUDIO MIXED VISUAL USERDEFINED NOTDEFINED||T$P',
    '5|IfcSpaceHeaterType||CONVECTOR RADIATOR USERDEFINED NOTDEFINED||T$P',
    '5|IfcStackTerminalType||BIRDCAGE COWL RAINWATERHOPPER USERDEFINED NOTDEFINED||T$P',
    '5|IfcWasteTerminalType||FLOORTRAP FLOORWASTE GULLYSUMP GULLYTRAP ROOFDRAIN WASTEDISPOSALUNIT WASTETRAP USERDEFINED NOTDEFINED||T$P',
    '4|IfcFlowTreatmentDeviceType|a|||T$',
    '5|IfcDuctSilencerType||FLATOVAL RECTANGULAR ROUND USERDEFINED NOTDEFINED||T$P',
    '5|IfcElectricFlowTreatmentDeviceType|x|ELECTRONICFILTER USERDEFINED NOTDEFINED||T$P',
    '5|IfcFilterType||AIRPARTICLEFILTER COMPRESSEDAIRFILTER ODORFILTER OILFILTER STRAINER WATERFILTER USERDEFINED NOTDEFINED||T$P',
    '5|IfcInterceptorType||CYCLONIC GREASE OIL PETROL USERDEFINED NOTDEFINED||T$P',
    '2|IfcElementAssemblyType||ABUTMENT ACCESSORY_ASSEMBLY ARCH BEAM_GRID BRACED_FRAME CROSS_BRACING DECK DILATATIONPANEL ENTRANCEWORKS GIRDER GRID MAST PIER PYLON RAIL_MECHANICAL_EQUIPMENT_ASSEMBLY REINFORCEMENT_UNIT RIGID_FRAME SHELTER SIGNALASSEMBLY SLAB_FIELD SUMPBUSTER SUPPORTINGASSEMBLY SUSPENSIONASSEMBLY TRACKPANEL TRACTION_SWITCHING_ASSEMBLY TRAFFIC_CALMING_DEVICE TRUSS TURNOUTPANEL USERDEFINED NOTDEFINED|ABUTMENT CROSS_BRACING DECK DILATATIONPANEL ENTRANCEWORKS GRID MAST PIER PYLON RAIL_MECHANICAL_EQUIPMENT_ASSEMBLY SHELTER SIGNALASSEMBLY SUMPBUSTER SUPPORTINGASSEMBLY SUSPENSIONASSEMBLY TRACKPANEL TRACTION_SWITCHING_ASSEMBLY TRAFFIC_CALMING_DEVICE TURNOUTPANEL|T$P',
    '2|IfcElementComponentType|a|||T$',
    '3|IfcBuildingElementPartType||APRON ARMOURUNIT INSULATION PRECASTPANEL SAFETYCAGE USERDEFINED NOTDEFINED|APRON ARMOURUNIT SAFETYCAGE|T$P',
    '3|IfcDiscreteAccessoryType||ANCHORPLATE BIRDPROTECTION BRACKET CABLEARRANGER ELASTIC_CUSHION EXPANSION_JOINT_DEVICE FILLER FLASHING INSULATOR LOCK PANEL_STRENGTHENING POINTMACHINEMOUNTINGDEVICE POINT_MACHINE_LOCKING_DEVICE RAILBRACE RAILPAD RAIL_LUBRICATION RAIL_MECHANICAL_EQUIPMENT SHOE SLIDINGCHAIR SOUNDABSORPTION TENSIONINGEQUIPMENT USERDEFINED NOTDEFINED|BIRDPROTECTION CABLEARRANGER ELASTIC_CUSHION EXPANSION_JOINT_DEVICE FILLER FLASHING INSULATOR LOCK PANEL_STRENGTHENING POINTMACHINEMOUNTINGDEVICE POINT_MACHINE_LOCKING_DEVICE RAILBRACE RAILPAD RAIL_LUBRICATION RAIL_MECHANICAL_EQUIPMENT SLIDINGCHAIR SOUNDABSORPTION TENSIONINGEQUIPMENT|T$P',
    '3|IfcFastenerType||GLUE MORTAR WELD USERDEFINED NOTDEFINED||T$P',
    '3|IfcImpactProtectionDeviceType|x|BUMPER CRASHCUSHION DAMPINGSYSTEM FENDER USERDEFINED NOTDEFINED||T$P',
    '3|IfcMechanicalFastenerType||ANCHORBOLT BOLT CHAIN COUPLER DOWEL NAIL NAILPLATE RAILFASTENING RAILJOINT RIVET ROPE SCREW SHEARCONNECTOR STAPLE STUDSHEARCONNECTOR USERDEFINED NOTDEFINED|CHAIN COUPLER RAILFASTENING RAILJOINT ROPE|T$P$$',
    '3|IfcReinforcingElementType|a|||T$',
    '4|IfcReinforcingBarType||ANCHORING EDGE LIGATURE MAIN PUNCHING RING SHEAR SPACEBAR STUD USERDEFINED NOTDEFINED|SPACEBAR|T$P$$$$$$',
    '4|IfcReinforcingMeshType||USERDEFINED NOTDEFINED||T$P$$$$$$$$$$',
    '4|IfcTendonAnchorType||COUPLER FIXED_END TENSIONING_END USERDEFINED NOTDEFINED||T$P',
    '4|IfcTendonConduitType|x|COUPLER DIABOLO DUCT GROUTING_DUCT TRUMPET USERDEFINED NOTDEFINED||T$P',
    '4|IfcTendonType||BAR COATED STRAND WIRE USERDEFINED NOTDEFINED||T$P$$$',
    '3|IfcSignType|x|MARKER MIRROR PICTORAL USERDEFINED NOTDEFINED||T$P',
    '3|IfcVibrationDamperType|x|AXIAL_YIELD BENDING_YIELD FRICTION RUBBER SHEAR_YIELD VISCOUS USERDEFINED NOTDEFINED||T$P',
    '3|IfcVibrationIsolatorType||BASE COMPRESSION SPRING USERDEFINED NOTDEFINED|BASE|T$P',
    '2|IfcFurnishingElementType||||T$',
    '3|IfcFurnitureType||BED CHAIR DESK FILECABINET SHELF SOFA TABLE TECHNICALCABINET USERDEFINED NOTDEFINED|TECHNICALCABINET|T$$P',
    '3|IfcSystemFurnitureElementType||PANEL SUBRACK WORKSURFACE USERDEFINED NOTDEFINED|SUBRACK|T$P',
    '2|IfcGeographicElementType||SOIL_BORING_POINT TERRAIN VEGETATION USERDEFINED NOTDEFINED|SOIL_BORING_POINT VEGETATION|T$P',
    '2|IfcTransportationDeviceType|ax|||T$',
    '3|IfcTransportElementType||CRANEWAY ELEVATOR ESCALATOR HAULINGGEAR LIFTINGGEAR MOVINGWALKWAY USERDEFINED NOTDEFINED|HAULINGGEAR|T$P',
    '3|IfcVehicleType|x|CARGO ROLLINGSTOCK VEHICLE VEHICLEAIR VEHICLEMARINE VEHICLETRACKED VEHICLEWHEELED USERDEFINED NOTDEFINED||T$P',
    '1|IfcSpatialElementType|a|||T$',
    '2|IfcSpatialStructureElementType|a|||T$',
    '3|IfcSpaceType||BERTH EXTERNAL GFA INTERNAL PARKING SPACE USERDEFINED NOTDEFINED|BERTH|T$P$',
    '2|IfcSpatialZoneType||CONSTRUCTION FIRESAFETY INTERFERENCE LIGHTING OCCUPANCY RESERVATION SECURITY THERMAL TRANSPORT VENTILATION USERDEFINED NOTDEFINED|INTERFERENCE RESERVATION|T$P$',
    '0|IfcGroup|ah|||',
    '1|IfcGroup||||',
    '2|IfcAsset||||$$$$$$$',
    '2|IfcInventory||ASSETINVENTORY FURNITUREINVENTORY SPACEINVENTORY USERDEFINED NOTDEFINED||$$$$',
    '2|IfcStructuralLoadGroup||LOAD_CASE LOAD_COMBINATION LOAD_GROUP USERDEFINED NOTDEFINED||$$$',
    '3|IfcStructuralLoadCase||LOAD_CASE LOAD_COMBINATION LOAD_GROUP USERDEFINED NOTDEFINED||$$$$',
    '2|IfcStructuralResultGroup||||$',
    '2|IfcSystem||||',
    '3|IfcBuildingSystem||FENESTRATION FOUNDATION LOADBEARING OUTERSHELL SHADING TRANSPORT USERDEFINED NOTDEFINED||',
    '3|IfcBuiltSystem|x|EROSIONPREVENTION FENESTRATION FOUNDATION LOADBEARING MOORING OUTERSHELL PRESTRESSING RAILWAYLINE RAILWAYTRACK REINFORCING SHADING TRACKCIRCUIT TRANSPORT USERDEFINED NOTDEFINED||',
    '3|IfcDistributionSystem||AIRCONDITIONING AUDIOVISUAL CATENARY_SYSTEM CHEMICAL CHILLEDWATER COMMUNICATION COMPRESSEDAIR CONDENSERWATER CONTROL CONVEYING DATA DISPOSAL DOMESTICCOLDWATER DOMESTICHOTWATER DRAINAGE EARTHING ELECTRICAL ELECTROACOUSTIC EXHAUST FIREPROTECTION FIXEDTRANSMISSIONNETWORK FUEL GAS HAZARDOUS HEATING LIGHTING LIGHTNINGPROTECTION MOBILENETWORK MONITORINGSYSTEM MUNICIPALSOLIDWASTE OIL OPERATIONAL OPERATIONALTELEPHONYSYSTEM OVERHEAD_CONTACTLINE_SYSTEM POWERGENERATION RAINWATER REFRIGERATION RETURN_CIRCUIT SECURITY SEWAGE SIGNAL STORMWATER TELEPHONE TV VACUUM VENT VENTILATION WASTEWATER WATERSUPPLY USERDEFINED NOTDEFINED|CATENARY_SYSTEM FIXEDTRANSMISSIONNETWORK MOBILENETWORK MONITORINGSYSTEM OPERATIONALTELEPHONYSYSTEM OVERHEAD_CONTACTLINE_SYSTEM RETURN_CIRCUIT|',
    '4|IfcDistributionCircuit||AIRCONDITIONING AUDIOVISUAL CATENARY_SYSTEM CHEMICAL CHILLEDWATER COMMUNICATION COMPRESSEDAIR CONDENSERWATER CONTROL CONVEYING DATA DISPOSAL DOMESTICCOLDWATER DOMESTICHOTWATER DRAINAGE EARTHING ELECTRICAL ELECTROACOUSTIC EXHAUST FIREPROTECTION FIXEDTRANSMISSIONNETWORK FUEL GAS HAZARDOUS HEATING LIGHTING LIGHTNINGPROTECTION MOBILENETWORK MONITORINGSYSTEM MUNICIPALSOLIDWASTE OIL OPERATIONAL OPERATIONALTELEPHONYSYSTEM OVERHEAD_CONTACTLINE_SYSTEM POWERGENERATION RAINWATER REFRIGERATION RETURN_CIRCUIT SECURITY SEWAGE SIGNAL STORMWATER TELEPHONE TV VACUUM VENT VENTILATION WASTEWATER WATERSUPPLY USERDEFINED NOTDEFINED|CATENARY_SYSTEM FIXEDTRANSMISSIONNETWORK MOBILENETWORK MONITORINGSYSTEM OPERATIONALTELEPHONYSYSTEM OVERHEAD_CONTACTLINE_SYSTEM RETURN_CIRCUIT|',
    '3|IfcStructuralAnalysisModel||IN_PLANE_LOADING_2D LOADING_3D OUT_PLANE_LOADING_2D USERDEFINED NOTDEFINED||$$$',
    '3|IfcZone||||'
  ].join('\n');
  /*IFC-DATA-END*/
  /* IFC_NODES: cây entity (như hộp thoại "Select Export As IFC Entity" của Revit); IFC_CLASSES: tên lớp chọn được → danh sách Predefined Type */
  const IFC_NODES = [], IFC_BY = {}, IFC_CLASSES = {};
  { const st = []; for (const ln of IFC_DATA.split('\n')) { const f = ln.split('|'), d = +f[0], n = { name: f[1], depth: d, abs: f[2].includes('a'), head: f[2].includes('h'), x3: f[2].includes('x'), pre: f[3] ? f[3].split(' ') : null, x3pre: f[4] ? f[4].split(' ') : [], lay: f[5], parent: null };
      st.length = d; n.parent = d ? st[d - 1] : null; st[d] = n; const root = d ? st[0].name : n.name; n.root = root; if (n.lay === '' && !n.head) n.lay = n.pre ? 'TP' : 'T';
      if (!n.head && IFC_BY[n.name] === undefined) IFC_BY[n.name] = n; if (n.head && n.name === 'IfcGroup') { /* tiêu đề nhóm, không phải lớp */ } IFC_NODES.push(n);
      if (!n.abs) IFC_CLASSES[n.name] = n.pre || ['NOTDEFINED']; } }
  for (const n of IFC_NODES) { if (n.head || n.root === 'IfcGroup') n.kind = 'other'; else { let p = n, el = false; n.feat = false; while (p) { if (p.name === 'IfcElement') el = true; if (p.name === 'IfcFeatureElement') n.feat = true; p = p.parent; } n.kind = n.root === 'IfcTypeProduct' ? 'type' : el ? 'el' : 'other'; } }
  /* lớp thực sự sẽ ghi ra file: element → chính nó; xxxType → xxx; còn lại (cổng, kết cấu, nhóm…) → IfcBuildingElementProxy */
  function ifcResolve(cls) {
    const n = IFC_BY[cls]; if (!n) return { cls: 'IfcBuildingElementProxy', fallback: true, x3: false };
    if (cls === 'IfcSpace') return { cls, kind: 'space', fallback: false, x3: false };
    if (n.kind === 'el' && n.feat) return { cls: 'IfcBuildingElementProxy', fallback: true, x3: false, from: cls }; /* feature element cần element chủ để khoét/gắn → không xuất độc lập */
    if (n.kind === 'el') return { cls, kind: 'el', fallback: false, x3: n.x3 };
    if (n.kind === 'type') { const b = cls.replace(/Type$/, ''), m = IFC_BY[b]; if (m && b === 'IfcSpace') return { cls: b, kind: 'space', fallback: false, via: cls, x3: false }; if (m && m.kind === 'el' && !m.abs) return { cls: b, kind: 'el', fallback: false, via: cls, x3: m.x3 }; }
    return { cls: 'IfcBuildingElementProxy', fallback: true, x3: false, from: cls };
  }
  const IFC_KEYS = { w: 'walls', o: 'openings', f: 'floors', c: 'columns', t: 'stairs', r: 'railings', m: 'rooms', k: 'comps', v: 'curtains' };
  /* mã hoá GUID 128-bit → 22 ký tự IFC (base-64 riêng) */
  const B64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
  function guidFrom(seed) {
    const h = (str, sd) => { let a = 0x9e3779b9 ^ sd, b = 0x85ebca6b + sd, c = 0xc2b2ae35 ^ (sd * 7), d = 0x27d4eb2f + sd; for (let i = 0; i < str.length; i++) { const k = str.charCodeAt(i); a = Math.imul(a ^ k, 597399067); b = Math.imul(b ^ k, 2869860233); c = Math.imul(c ^ k, 951274213); d = Math.imul(d ^ k, 2716044179); a ^= b >>> 15; b ^= c >>> 13; c ^= d >>> 17; d ^= a >>> 11; } a = Math.imul(a ^ (a >>> 16), 2246822507); b = Math.imul(b ^ (b >>> 13), 3266489909); return [(a ^ b) >>> 0, (b ^ c) >>> 0, (c ^ d) >>> 0, (d ^ a) >>> 0]; };
    const w = h(seed, 1); let v = 0n; for (const x of w) v = (v << 32n) | BigInt(x); let out = ''; for (let i = 0; i < 22; i++) { const bits = i === 0 ? 2n : 6n; out = B64[Number(v & 63n)] + out; v >>= 6n; } return out;
  }
  const IFC_GUID_RE = /^[0-3][0-9A-Za-z_$]{21}$/;
  Object.assign(BimDoc.prototype, {
    ifcKeyKind(key) { return IFC_KEYS[key[0]] || null; },
    ifcEl(key) { const c = IFC_KEYS[key[0]]; return c ? (this[c] || []).find((x) => x.id === +key.slice(1)) || null : null; },
    ifcDefault(key) {
      const k = key[0], e = this.ifcEl(key); if (!e) return { as: 'IfcBuildingElementProxy', pre: 'NOTDEFINED', on: false };
      if (k === 'w') return { as: 'IfcWall', pre: 'STANDARD', on: true }; if (k === 'o') return e.kind === 'door' ? { as: 'IfcDoor', pre: 'DOOR', on: true } : { as: 'IfcWindow', pre: 'WINDOW', on: true };
      if (k === 'f') { if (e.sub === 'roof') return { as: 'IfcRoof', pre: { shed: 'SHED_ROOF', gable: 'GABLE_ROOF', hip: 'HIP_ROOF' }[e.form] || 'FLAT_ROOF', on: true }; if (e.sub === 'ceiling') return { as: 'IfcCovering', pre: 'CEILING', on: true }; return { as: 'IfcSlab', pre: 'FLOOR', on: true }; }
      if (k === 'c') return { as: 'IfcColumn', pre: 'COLUMN', on: true }; if (k === 't') return e.form === 'ramp' ? { as: 'IfcRamp', pre: 'STRAIGHT_RUN_RAMP', on: true } : { as: 'IfcStair', pre: { straight: 'STRAIGHT_RUN_STAIR', L: 'QUARTER_TURN_STAIR', U: 'HALF_TURN_STAIR' }[e.form] || 'NOTDEFINED', on: true };
      if (k === 'r') return { as: 'IfcRailing', pre: 'GUARDRAIL', on: true }; if (k === 'm') return { as: 'IfcSpace', pre: 'SPACE', on: true }; if (k === 'k') return { as: 'IfcFurniture', pre: 'NOTDEFINED', on: true };
      return { as: 'IfcCurtainWall', pre: 'NOTDEFINED', on: true };
    },
    ifcGuid(key) { const o = this.ifc[key]; return o && o.guid ? o.guid : guidFrom(this.uid + '|' + key); },
    ifcInfo(key) {
      const o = this.ifc[key] || {}, d = this.ifcDefault(key), as = o.as || '', pre = o.pre || '', exp = o.exp === 'yes' || o.exp === 'no' ? o.exp : 'type', effAs = as || d.as, list = IFC_CLASSES[effAs] || ['NOTDEFINED'];
      const effPre = pre && list.includes(pre) ? pre : (as && as !== d.as ? 'NOTDEFINED' : d.pre);
      return { exp, as, pre, guid: this.ifcGuid(key), custom: !!(o.guid), effAs, effPre, on: exp === 'yes' ? true : exp === 'no' ? false : d.on, def: d };
    },
    ifcSet(key, patch) {
      if (!this.ifcEl(key) || !patch) return false; const o = Object.assign({}, this.ifc[key] || {});
      if (patch.exp !== undefined) { if (!['type', 'yes', 'no'].includes(patch.exp)) return false; o.exp = patch.exp; }
      if (patch.as !== undefined) { if (patch.as && !IFC_CLASSES[patch.as]) return false; o.as = patch.as; if (o.pre && !(IFC_CLASSES[patch.as || this.ifcDefault(key).as] || []).includes(o.pre)) o.pre = ''; }
      if (patch.pre !== undefined) { if (patch.pre && !(IFC_CLASSES[o.as || this.ifcDefault(key).as] || []).includes(patch.pre)) return false; o.pre = patch.pre; }
      if (patch.guid !== undefined) { if (patch.guid === '') delete o.guid; else if (IFC_GUID_RE.test(patch.guid)) o.guid = patch.guid; else return false; }
      if (!o.exp || o.exp === 'type') delete o.exp; if (!o.as) delete o.as; if (!o.pre) delete o.pre; if (Object.keys(o).length) this.ifc[key] = o; else delete this.ifc[key]; return true;
    },
    /* mọi element có thể xuất IFC: [{key, el}] */
    ifcElements() { const out = []; for (const k of Object.keys(IFC_KEYS)) for (const e of this[IFC_KEYS[k]] || []) out.push({ key: k + e.id, el: e }); return out; }
  });
  /* ====== Manage: phương thức trên BimDoc ====== */
  const KEY_ARR = [['walls', 'w'], ['openings', 'o'], ['floors', 'f'], ['columns', 'c'], ['comps', 'k'], ['stairs', 't'], ['railings', 'r'], ['curtains', 'v'], ['shafts', 'g'], ['wcuts', 'h'], ['mlines', 'l'], ['texts3d', 'x']];
  const KEY_NAME = { w: 'Wall', o: 'Opening', f: 'Floor', c: 'Column', k: 'Component', t: 'Stairs', r: 'Railing', v: 'Curtain wall', g: 'Shaft', h: 'Wall opening', l: 'Model line', x: '3D text' };
  const mid = () => Math.random().toString(36).slice(2, 8);
  Object.assign(BimDoc.prototype, {
    allKeys() { const out = []; for (const [c, k] of KEY_ARR) for (const e of this[c] || []) out.push(k + e.id); return out; },
    keyName(key) { return (KEY_NAME[key[0]] || 'Element') + ' ' + key.slice(1); },
    /* ----- Select by ID / IDs of Selection ----- */
    parseIds(text) { const ok = [], bad = []; for (const t of String(text || '').split(/[\s,;]+/).filter(Boolean)) { const m = /^([a-z])?(\d+)$/i.exec(t); let key = null; if (m) key = m[1] ? m[1].toLowerCase() + m[2] : 'w' + m[2]; if (key && this.elemOf(key)) ok.push(key); else bad.push(t); } return { ok, bad }; },
    /* ----- Selection sets (Save / Load / Edit) ----- */
    selSave(name, keys) { name = String(name || '').trim(); if (!name || !keys.length) return false; const S = this.mng.selSets, i = S.findIndex((x) => x.name === name); const rec = { name, keys: keys.slice() }; if (i >= 0) S[i] = rec; else S.push(rec); return true; },
    selLoad(name) { const x = this.mng.selSets.find((q) => q.name === name); return x ? x.keys.filter((k) => this.elemOf(k)) : []; },
    selDelete(name) { const n = this.mng.selSets.length; this.mng.selSets = this.mng.selSets.filter((x) => x.name !== name); return n !== this.mng.selSets.length; },
    selRename(a, b) { b = String(b || '').trim(); const x = this.mng.selSets.find((q) => q.name === a); if (!x || !b || this.mng.selSets.some((q) => q.name === b)) return false; x.name = b; return true; },
    /* ----- Design Options ----- */
    doptAddSet(name) { const D = this.mng.dopts, id = 's' + mid(), o = { id: 'o' + mid(), name: 'Option 1', primary: true }; D.sets.push({ id, name: name || 'Option Set ' + (D.sets.length + 1), options: [o] }); D.active[id] = o.id; return D.sets[D.sets.length - 1]; },
    doptAddOption(setId, name) { const st = this.mng.dopts.sets.find((s) => s.id === setId); if (!st) return null; const o = { id: 'o' + mid(), name: name || 'Option ' + (st.options.length + 1), primary: false }; st.options.push(o); return o; },
    doptSetPrimary(setId, optId) { const st = this.mng.dopts.sets.find((s) => s.id === setId); if (!st || !st.options.some((o) => o.id === optId)) return false; for (const o of st.options) o.primary = o.id === optId; return true; },
    doptDeleteOption(setId, optId) { const st = this.mng.dopts.sets.find((s) => s.id === setId); if (!st || st.options.length < 2) return false; const o = st.options.find((q) => q.id === optId); if (!o || o.primary) return false; for (const k of this.doptKeys(optId)) this.removeKey(k); st.options = st.options.filter((q) => q.id !== optId); if (this.mng.dopts.active[setId] === optId) this.mng.dopts.active[setId] = st.options.find((q) => q.primary).id; return true; },
    doptDeleteSet(setId) { const st = this.mng.dopts.sets.find((s) => s.id === setId); if (!st) return false; for (const o of st.options) for (const k of this.doptKeys(o.id)) this.removeKey(k); this.mng.dopts.sets = this.mng.dopts.sets.filter((s) => s.id !== setId); delete this.mng.dopts.active[setId]; return true; },
    doptKeys(optId) { const out = []; for (const [c, k] of KEY_ARR) for (const e of this[c] || []) if (e.dopt === optId) out.push(k + e.id); return out; },
    doptAssign(keys, optId) { let n = 0; for (const k of keys) { const e = this.elemOf(k); if (!e) continue; if (optId) e.dopt = optId; else delete e.dopt; n++; } return n; },
    doptActive(setId) { const st = this.mng.dopts.sets.find((s) => s.id === setId); if (!st) return null; const a = this.mng.dopts.active[setId]; return st.options.some((o) => o.id === a) ? a : st.options.find((o) => o.primary).id; },
    doptSetActive(setId, optId) { const st = this.mng.dopts.sets.find((s) => s.id === setId); if (!st || !st.options.some((o) => o.id === optId)) return false; this.mng.dopts.active[setId] = optId; return true; },
    doptVisible(optId) { for (const st of this.mng.dopts.sets) if (st.options.some((o) => o.id === optId)) return this.doptActive(st.id) === optId; return true; },
    /* Accept Primary: giữ phương án chính, xóa phần tử của các phương án còn lại, bỏ nhãn option */
    doptAccept(setId) { const st = this.mng.dopts.sets.find((s) => s.id === setId); if (!st) return 0; const pri = st.options.find((o) => o.primary); let n = 0; for (const o of st.options) { if (o === pri) continue; for (const k of this.doptKeys(o.id)) { this.removeKey(k); n++; } } for (const k of this.doptKeys(pri.id)) this.doptAssign([k], null); this.mng.dopts.sets = this.mng.dopts.sets.filter((s) => s.id !== setId); delete this.mng.dopts.active[setId]; return n; },
    /* ----- Purge Unused ----- */
    purgeList() {
      const out = []; const used = new Set();
      for (const m of this.materials) if (this.matUsage(m.name) === 0 && this.materials.length > 1 && m.name !== 'Default') out.push({ cat: 'Materials', id: 'm:' + m.name, name: m.name });
      for (const g of this.groups) if (!this.walls.some((w) => w.grp === g.id) && this.groups.length > 1) out.push({ cat: 'Wall types', id: 'g:' + g.id, name: g.name });
      for (const c of Object.keys(this.types || {})) for (const t of this.types[c]) { const inst = (this.openings || []).some((o) => o.ftype === t.name || o.type === t.id) || (this.columns || []).some((q) => q.type === t.id || q.ftype === t.name) || (this.comps || []).some((q) => q.ftype === t.name || q.type === t.id); if (!inst && !t.sys) out.push({ cat: 'Types (' + c + ')', id: 't:' + c + ':' + t.id, name: t.name }); }
      for (const f of Object.keys(this.families || {})) if (!(this.comps || []).some((q) => q.fam === f) && !(this.openings || []).some((o) => o.fam === f)) out.push({ cat: 'Families', id: 'f:' + f, name: f });
      for (const p of this.mng.linePatterns) if (!p.sys && !Object.values(this.mng.objStyles).some((o) => o.pat === p.id)) out.push({ cat: 'Line patterns', id: 'p:' + p.id, name: p.name });
      for (const d of this.mng.decalTypes) if (!this.mng.decals.some((x) => x.type === d.id)) out.push({ cat: 'Decal types', id: 'd:' + d.id, name: d.name });
      for (const sc of this.scopes || []) if (!sc.par && !this.scopes.some((q) => q.par === sc.id) && this.scopes.length > 1 && !Object.values(this.viewProps || {}).some((v) => v && +v.scope === sc.id)) out.push({ cat: 'Scope boxes', id: 's:' + sc.id, name: sc.name });
      return out;
    },
    purge(ids) { let n = 0; for (const id of ids) { const [k, a, b] = id.split(':'); if (k === 'm') n += this.matDelete(id.slice(2)) ? 1 : 0; else if (k === 'g') { const gid = +a; if (!this.walls.some((w) => w.grp === gid) && this.groups.length > 1) { this.groups = this.groups.filter((g) => g.id !== gid); n++; } } else if (k === 't') { const arr = this.types[a]; if (arr) { const i = arr.findIndex((t) => String(t.id) === b); if (i >= 0) { arr.splice(i, 1); n++; } } } else if (k === 'f') { const f = id.slice(2); if (this.families && this.families[f]) { delete this.families[f]; n++; } } else if (k === 'p') { const m = this.mng; const i = m.linePatterns.findIndex((p) => p.id === a); if (i >= 0 && !m.linePatterns[i].sys) { m.linePatterns.splice(i, 1); n++; } } else if (k === 'd') { this.mng.decalTypes = this.mng.decalTypes.filter((x) => x.id !== a); n++; } else if (k === 's') { this.scopes = this.scopes.filter((q) => q.id !== +a); n++; } } return n; },
    /* ----- Warnings ----- */
    warnings() {
      const W = []; const add = (type, keys, text) => W.push({ type, keys, text });
      const ws = this.walls; for (const w of ws) if (this.length(w) < 1) add('Wall length', ['w' + w.id], 'Wall has zero length.');
      for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) { const a = ws[i], b = ws[j]; if (a.bulge || b.bulge || a.grp === undefined) continue; const lv = (a.base || 1) === (b.base || 1); if (!lv) continue; const same = (MDist(a.a, b.a) < 1 && MDist(a.b, b.b) < 1) || (MDist(a.a, b.b) < 1 && MDist(a.b, b.a) < 1); if (same) add('Duplicate walls', ['w' + a.id, 'w' + b.id], 'Highlighted walls overlap. One of them may be ignored when Revit finds room boundaries. Delete one of them.'); else if (this.length(a) > 1 && this.length(b) > 1) { const ua = [(a.b[0] - a.a[0]), (a.b[1] - a.a[1])], ub = [(b.b[0] - b.a[0]), (b.b[1] - b.a[1])], cr = ua[0] * ub[1] - ua[1] * ub[0]; if (Math.abs(cr) < 1e-6 * this.length(a) * this.length(b) && DistPtLine(b.a, a.a, a.b) < 5 && OverlapLen(a, b) > 5) add('Overlapping walls', ['w' + a.id, 'w' + b.id], 'Highlighted walls overlap each other.'); } }
      for (const o of this.openings || []) { const w = this.wall(o.wall); if (!w) { add('Orphan openings', ['o' + o.id], 'Opening has no host wall.'); continue; } const L = this.length(w); if (o.t - o.w / 2 < -0.5 || o.t + o.w / 2 > L + 0.5) add('Opening outside host', ['o' + o.id], 'Opening extends beyond the host wall.'); if (o.sill + o.h > this.wallZ(w).z1 - this.wallZ(w).z0 + 0.5) add('Opening outside host', ['o' + o.id], 'Opening is higher than the host wall.'); }
      const Os = this.openings || []; for (let i = 0; i < Os.length; i++) for (let j = i + 1; j < Os.length; j++) { const a = Os[i], b = Os[j]; if (a.wall === b.wall && a.t + a.w / 2 > b.t - b.w / 2 + 0.5 && a.t - a.w / 2 < b.t + b.w / 2 - 0.5) add('Overlapping openings', ['o' + a.id, 'o' + b.id], 'Highlighted openings overlap.'); }
      for (const f of this.floors || []) if (!f.pts || f.pts.length < 3) add('Invalid floor', ['f' + f.id], 'Floor boundary has fewer than 3 points.');
      const cs = this.columns || []; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) if (cs[i].base === cs[j].base && cs[i].p && cs[j].p && MDist(cs[i].p, cs[j].p) < 5) add('Duplicate columns', ['c' + cs[i].id, 'c' + cs[j].id], 'Highlighted columns are identical instances in the same place.');
      const L = this.levels; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (Math.abs(L[i].elev - L[j].elev) < 0.5) add('Identical levels', [], 'Levels "' + L[i].name + '" and "' + L[j].name + '" have identical elevations.');
      const G = this.grids || []; for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) if (G[i].name && G[i].name === G[j].name) add('Duplicate grid names', [], 'Grids share the name "' + G[i].name + '".');
      return W;
    },
    /* ----- Transfer Project Standards ----- */
    transferList() { return [['materials', 'Materials'], ['wallTypes', 'Wall types'], ['objStyles', 'Object styles'], ['units', 'Project units'], ['snaps', 'Snaps'], ['linePatterns', 'Line patterns'], ['lineWeights', 'Line weights'], ['fillPatterns', 'Fill patterns'], ['params', 'Project parameters'], ['shared', 'Shared parameters'], ['globals', 'Global parameters'], ['info', 'Project information'], ['phases', 'Phases'], ['viewRanges', 'View ranges']]; },
    transferFrom(src, cats, mode) {
      let n = 0; const over = mode === 'overwrite', cp = (x) => JSON.parse(JSON.stringify(x)), sm = src.mng || {};
      for (const c of cats) {
        if (c === 'materials') for (const m of src.materials || []) { const i = this.materials.findIndex((q) => q.name === m.name); if (i < 0) { this.materials.push(cp(m)); n++; } else if (over) { this.materials[i] = cp(m); n++; } }
        else if (c === 'wallTypes') for (const g of src.groups || []) { const i = this.groups.findIndex((q) => q.name === g.name); if (i < 0) { const ng = cp(g); ng.id = ++this.groupSeq; this.groups.push(ng); n++; } else if (over) { const id = this.groups[i].id; this.groups[i] = Object.assign(cp(g), { id }); n++; } }
        else if (['objStyles', 'units', 'snaps', 'lineWeights', 'info', 'halftone'].includes(c) && sm[c]) { this.mng[c] = over ? cp(sm[c]) : Object.assign(cp(sm[c]), cp(this.mng[c])); n++; }
        else if (['linePatterns', 'fillPatterns', 'phases'].includes(c) && sm[c]) { for (const p of sm[c]) { const i = this.mng[c].findIndex((q) => (q.id || q.name) === (p.id || p.name)); if (i < 0) { this.mng[c].push(cp(p)); n++; } else if (over) { this.mng[c][i] = cp(p); n++; } } }
        else if (c === 'params' && sm.params) { for (const p of sm.params) { const i = this.mng.params.findIndex((q) => q.name === p.name); if (i < 0) { this.mng.params.push(cp(p)); n++; } else if (over) { this.mng.params[i] = cp(p); n++; } } }
        else if (c === 'globals' && sm.globals) { for (const p of sm.globals) { const i = this.mng.globals.findIndex((q) => q.name === p.name); if (i < 0) { this.mng.globals.push(cp(p)); n++; } else if (over) { this.mng.globals[i] = cp(p); n++; } } }
        else if (c === 'shared' && sm.shared) { this.mng.shared = over || !this.mng.shared.groups.length ? cp(sm.shared) : this.mng.shared; n++; }
        else if (c === 'viewRanges' && src.viewRanges) { for (const k of Object.keys(src.viewRanges)) if (over || !this.viewRanges[k]) { this.viewRanges[k] = cp(src.viewRanges[k]); n++; } }
      }
      return n;
    },
    /* ----- Units ----- */
    fmtLen(mm) { const u = this.mng.units.length, d = u.dec; let v = mm, s = ''; if (u.unit === 'cm') { v = mm / 10; s = u.sym === 'none' ? '' : ' cm'; } else if (u.unit === 'm') { v = mm / 1000; s = u.sym === 'none' ? '' : ' m'; } else if (u.unit === 'ft') { v = mm / 304.8; s = u.sym === 'none' ? '' : ' ft'; } else if (u.unit === 'in') { v = mm / 25.4; s = u.sym === 'none' ? '' : ' in'; } else if (u.unit === 'ftin') { const inch = Math.round(Math.abs(mm) / 25.4 * Math.pow(2, 6)) / Math.pow(2, 6), ft = Math.floor(inch / 12), r = inch - ft * 12; return (mm < 0 ? '-' : '') + ft + "' " + (Math.round(r * 100) / 100) + '"'; } else s = u.sym === 'none' ? '' : ' mm'; return (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d) + s; },
    fmtArea(mm2) { const u = this.mng.units.area, d = u.dec; const v = u.unit === 'ft2' ? mm2 / 92903.04 : u.unit === 'mm2' ? mm2 : mm2 / 1e6; return v.toFixed(d) + (u.unit === 'ft2' ? ' ft²' : u.unit === 'mm2' ? ' mm²' : ' m²'); },
    /* ----- Global parameters (có công thức) ----- */
    globalEval() { const G = this.mng.globals, vals = {}; const num = (x) => (Number.isFinite(+x) ? +x : 0); for (let pass = 0; pass < 4; pass++) for (const g of G) { if (g.formula) { try { const names = G.map((q) => q.name); const f = new Function(...names.map((n) => n.replace(/\W/g, '_')), 'return (' + g.formula.replace(/\b([A-Za-z_]\w*)\b/g, (m, id) => id.replace(/\W/g, '_')) + ')'); vals[g.name] = f(...names.map((n) => (vals[n] !== undefined ? vals[n] : num((G.find((q) => q.name === n) || {}).value)))); } catch (e) { vals[g.name] = g.value; } } else vals[g.name] = g.type === 'text' || g.type === 'yesno' ? g.value : num(g.value); } return vals; },
    /* ----- Shared parameters file (.txt chuẩn Revit) ----- */
    sharedToText() {
      const S = this.mng.shared, L = ['# This is a Revit shared parameter file.', '# Do not edit manually.', '*META\tVERSION\tMINVERSION', 'META\t2\t1', '*GROUP\tID\tNAME']; S.groups.forEach((g, i) => L.push('GROUP\t' + (i + 1) + '\t' + g.name)); L.push('*PARAM\tGUID\tNAME\tDATATYPE\tDATACATEGORY\tGROUP\tVISIBLE\tDESCRIPTION\tUSERMODIFIABLE\tHIDEWHENNOVALUE');
      S.groups.forEach((g, i) => { for (const p of g.params) L.push(['PARAM', p.guid, p.name, p.type, '', i + 1, p.visible === false ? 0 : 1, p.desc || '', p.modifiable === false ? 0 : 1, 0].join('\t')); }); return L.join('\r\n') + '\r\n';
    },
    sharedFromText(txt) {
      const gr = {}, order = []; const P = []; for (const ln of String(txt).split(/\r?\n/)) { const c = ln.split('\t'); if (c[0] === 'GROUP') { gr[c[1]] = { name: c[2], params: [] }; order.push(c[1]); } else if (c[0] === 'PARAM') P.push(c); }
      for (const c of P) if (gr[c[5]]) gr[c[5]].params.push({ guid: c[1], name: c[2], type: c[3], visible: c[6] !== '0', desc: c[7] || '', modifiable: c[8] !== '0' }); if (!order.length) return false; this.mng.shared.groups = order.map((i) => gr[i]); return true;
    }
  });
  function MDist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function DistPtLine(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / L; }
  function OverlapLen(a, b) { const dx = a.b[0] - a.a[0], dy = a.b[1] - a.a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, t = (p) => (p[0] - a.a[0]) * ux + (p[1] - a.a[1]) * uy, b0 = Math.min(t(b.a), t(b.b)), b1 = Math.max(t(b.a), t(b.b)); return Math.min(L, b1) - Math.max(0, b0); }
  BimDoc.flatFilterSegs = flatFilterSegs;
  BimDoc.outsideSegs3 = outsideSegs3; BimDoc.intersectSegs = intersectSegs;
  const SCHED_NAME = { rooms: 'Room schedule', areas: 'Area schedule', doors: 'Door schedule', windows: 'Window schedule', walls: 'Wall schedule', parts: 'Part schedule', floors: 'Floor/ceiling/roof schedule', columns: 'Column schedule', stairs: 'Stair schedule' };
  const api = { IFC_CLASSES, IFC_NODES, ifcResolve, IFC_GUID_RE, guidFrom, PATTERNS, MAT_CLASS, WALL_PRESETS, HATCH, hatchLines, WMATS, LAYER_FN, WALL_FN, flatFilterSegs, outsideSegs3, unionBoundarySegs, intersectSegs, polysOverlap, parseDxf, COMP_LIB, SCHED_NAME, TYPE_KEYS, TYPE_LABEL, CEIL_TYPES, MAT, SHEET_SIZES, OPEN_DEF, shoelace, BimDoc, LOC, arcPoints, bulgeFrom, VERSION, PALETTE, nearestOnSeg, rayHitSeg, dist };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.KMBim = root.KMBim || {}).model = api;
})(typeof self !== 'undefined' ? self : globalThis);
