/* Toposolid (Revit 2026): giao diện + công cụ. Lõi hình học: bim/topo.js; dữ liệu: floor sub 'topo' có f.tin / f.subs / f.excav / f.contour.
   Mọi thao tác đi qua commit() ⇒ Undo/Redo một bước. Móc vào bim-app.js qua window.__bimCtx. */
(function () {
  'use strict';
  const X = window.__bimCtx; if (!X) return;
  const { S, esc, toast, CMD, HK, canvas } = X, D = () => X.doc(), TP = window.KMBim && window.KMBim.topo;
  const cur = () => { const k = S.esel; if (!k || k[0] !== 'f') return null; const f = D().floor(+k.slice(1)); return f && f.sub === 'topo' ? f : null; };
  const need = () => { const f = cur(); if (!f) toast('Select a toposolid first.', 'err'); return f; };
  const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
  function ask(msg, def) { const v = window.prompt(msg, def); return v === null ? null : v; }
  function dlg(title, body, ok) {
    const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<div class="dlg" style="min-width:0;width:420px"><div class="dh">' + esc(title) + '<button class="x" data-a="x">✕</button></div><div class="db">' + body + '</div><div class="df"><button class="btn" data-a="ok">OK</button><button class="btn ghost" data-a="x">Cancel</button></div></div>';
    document.body.appendChild(m); m.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') m.remove(); });
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'x') return m.remove(); if (ok(m) !== false) m.remove(); }); return m;
  }
  const q = (m, k) => m.querySelector('[data-k="' + k + '"]');
  /* ---- chọn điểm gần nhất (mm) ---- */
  function pickPt(f, g, e) {
    const t = D().topoTin(f), g2 = X.groundAt({ clientX: e.clientX + 10, clientY: e.clientY }), mmpx = g2 ? Math.hypot(g2[0] - g[0], g2[1] - g[1]) / 10 : 30, R = Math.max(60, 9 * mmpx);
    let b = -1, bd = R; t.pts.forEach((p, i) => { const d = Math.hypot(p[0] - g[0], p[1] - g[1]); if (d < bd) { bd = d; b = i; } }); return b;
  }
  const surfZ = (f, x, y) => { const m = D().topoMesh(f), z = TP.elevationAt(m, x, y); return z === null || z === undefined ? D().floorZ(f).z1 : z; };
  const topLoop = (f) => [f.pts];
  function addPt(f, x, y, z) {
    let ix = -1; X.commit(() => { const t = D().topoTin(f); ix = TP.addPoint(t, topLoop(f), x, y, z, { base: D().floorZ(f).z1 }); D()._tm && D()._tm.delete(f.id); }); if (ix < 0) toast('The point is outside the toposolid boundary.', 'err'); return ix;
  }
  /* ---- công cụ chuột ---- */
  function onDown(e) {
    const t = S.tool; if (e.button !== 0 || !['topoPt', 'topoSub', 'topoSplit', 'topoSupp', 'topoSubdiv', 'topoExc', 'topoDel'].includes(t)) return;
    e.stopImmediatePropagation(); e.preventDefault(); const g = X.groundAt(e); if (!g) return; const f = t === 'topoSubdiv' || t === 'topoExc' || t === 'topoSupp' || true ? (cur() || D().floor(S.topoEdit)) : null;
    if (t === 'topoExc') { return excPick(f, g); }
    if (!f) { toast('Select a toposolid first.', 'err'); X.setTool('select'); return; } S.topoEdit = f.id;
    if (t === 'topoPt') { const z = S.topoAbs === null || S.topoAbs === undefined ? null : S.topoAbs; addPt(f, g[0], g[1], z); S.esel = 'f' + f.id; X.renderAll(); return; }
    if (t === 'topoDel') { const i = pickPt(f, g, e); if (i < 0) return toast('Click a point to delete.', 'err'); if (D().topoTin(f).pts[i][3] === 1) return toast('Boundary points cannot be deleted.', 'err'); X.commit(() => { TP.removePoint(D().topoTin(f), i); D()._tm && D()._tm.delete(f.id); }); S.topoA = null; X.renderAll(); toast('Point deleted.', 'ok'); return; }
    if (t === 'topoSub') { const i = pickPt(f, g, e); if (i < 0) return; const p = D().topoTin(f).pts[i]; const v = ask('Elevation of this point (mm, absolute). Start with + or − for a change relative to the current elevation:', Math.round(p[2])); if (v === null) return; const s = String(v).trim(), n = num(s); if (n === null) return toast('Invalid value.', 'err'); const z = /^[+−-]/.test(s) && s.length > 1 && String(Math.round(p[2])) !== s ? p[2] + n : n; X.commit(() => { D().topoTin(f).pts[i][2] = z; }); X.renderAll(); return; }
    if (t === 'topoSplit') { const tin = D().topoTin(f); let i = pickPt(f, g, e); if (i < 0) { i = addPt(f, g[0], g[1], null); if (i < 0) return; } if (S.topoA === undefined || S.topoA === null) { S.topoA = i; toast('Pick the end point of the split line.', 'ok'); X.renderAll(); return; } const a = S.topoA; S.topoA = null; if (a === i) return; X.commit(() => { TP.addSplit(D().topoTin(f), a, i); D()._tm && D()._tm.delete(f.id); }); X.renderAll(); return; }
    if (t === 'topoSupp') { const w = S.hoverW !== null ? D().wall(S.hoverW) : null; if (!w) return toast('Click a wall to use it as a support.', 'err'); const z = D().wallZ(w).z1; let a, b; X.commit(() => { a = TP.addPoint(D().topoTin(f), topLoop(f), w.a[0], w.a[1], z, { base: D().floorZ(f).z1 }); b = TP.addPoint(D().topoTin(f), topLoop(f), w.b[0], w.b[1], z, { base: D().floorZ(f).z1 }); if (a >= 0 && b >= 0) TP.addSplit(D().topoTin(f), a, b); }); if (a < 0 || b < 0) toast('The wall is not fully inside the toposolid.', 'err'); X.renderAll(); return; }
    if (t === 'topoSubdiv') { S.topoSd = S.topoSd || []; const first = S.topoSd[0]; if (S.topoSd.length >= 3 && first && Math.hypot(first[0] - g[0], first[1] - g[1]) < 250) return finishSub(f); S.topoSd.push(g); X.redraw(); X.renderAll(); }
  }
  function finishSub(f) {
    const pts = S.topoSd; S.topoSd = null; if (!pts || pts.length < 3) return;
    if (!pts.every((p) => TP.inPoly(p[0], p[1], f.pts))) { toast('A sub-division must lie inside the toposolid.', 'err'); return; }
    X.commit(() => { f.subs = f.subs || []; f.subs.push({ id: (f.subs.reduce((m, s) => Math.max(m, s.id), 0)) + 1, pts: pts.map((p) => [p[0], p[1]]), color: '#c9a66b' }); }); toast('Sub-division created (' + (TP.polyArea(pts) / 1e6).toFixed(2).replace('-', '') + ' m²).', 'ok'); X.setTool('select'); X.renderAll();
  }
  function excPick(f, g) {
    f = f || D().floor(S.topoEdit); if (!f) { toast('Select a toposolid first.', 'err'); return; }
    const hit = D().floors.find((o) => o.id !== f.id && o.sub !== 'topo' && o.sub !== 'ceiling' && TP.inPoly(g[0], g[1], o.pts)); if (!hit) { toast('Click a floor / mass / site element that overlaps the toposolid.', 'err'); return; }
    const k = 'f' + hit.id; X.commit(() => { f.excav = f.excav || []; const i = f.excav.indexOf(k); if (S.topoUnex) { if (i >= 0) f.excav.splice(i, 1); } else if (i < 0) f.excav.push(k); }); const M = D().topoMetrics(f); toast((S.topoUnex ? 'Unexcavated. ' : 'Excavated. ') + 'Excavation volume: ' + M.excavation.toFixed(2) + ' m³', 'ok'); X.renderAll();
  }
  canvas.addEventListener('pointerdown', onDown, true);
  document.addEventListener('keydown', (e) => { if (!['topoSubdiv'].includes(S.tool) || e.target.closest('input,textarea,select')) return; if (e.key === 'Enter' && S.topoSd && S.topoSd.length >= 3) { const f = cur() || D().floor(S.topoEdit); if (f) finishSub(f); } else if (e.key === 'Escape') { S.topoSd = null; X.setTool('select'); } else if (e.key === 'Delete' && S.tool === 'topoSub') { const f = cur(); if (f) { /* xoá điểm: dùng nút Delete trên điểm đang chọn */ } } }, true);
  /* ---- lệnh ---- */
  const start = (tool) => { const f = need(); if (!f) return; S.topoEdit = f.id; S.topoA = null; S.topoSd = null; S.topoUnex = false; if (S.view !== 'plan') X.setView('plan'); X.setTool(tool); X.renderAll(); };
  CMD.topoSketch = () => { const f = need(); if (!f) return; if (S.view !== 'plan') X.setView('plan'); X.setTool('select'); toast('Drag the boundary corner grips of the toposolid (Undo supported).', 'ok'); };
  CMD.topoSubEl = () => start('topoSub');
  CMD.topoAddPt = () => { S.topoAbs = null; start('topoPt'); };
  CMD.topoAddPtAbs = () => { const v = ask('Absolute elevation of the new points (mm):', '0'); if (v === null) return; const n = num(v); if (n === null) return toast('Invalid value.', 'err'); S.topoAbs = n; start('topoPt'); };
  CMD.topoAddSplit = () => start('topoSplit');
  CMD.topoDelPt = () => start('topoDel');
  CMD.topoPick = () => start('topoSupp');
  CMD.topoSubdiv = () => start('topoSubdiv');
  CMD.topoExc = () => start('topoExc');
  CMD.topoUnexc = () => { start('topoExc'); S.topoUnex = true; };
  CMD.topoReset = () => { const f = need(); if (!f) return; X.commit(() => { const top = D().floorZ(f).z1; f.tin = TP.init([f.pts], top); f.tin.top0 = top; D()._tm && D()._tm.delete(f.id); }); toast('Shape reset to flat.', 'ok'); X.renderAll(); };
  CMD.topoSimplify = () => {
    const f = need(); if (!f) return; const n0 = D().topoTin(f).pts.length;
    dlg('Simplify Toposolid', '<div style="padding:6px 0">Keep this percentage of the interior points (boundary corners and split-line ends are always kept):</div><div style="padding:6px 0"><input data-k="pct" type="number" min="1" max="100" value="50" style="width:80px"> %</div><div style="color:#667">Current points: ' + n0 + '</div>', (m) => {
      const pct = num(q(m, 'pct').value); if (pct === null) return false; let n1 = 0; X.commit(() => { const t = D().topoTin(f), s = TP.simplify(t, topLoop(f), pct, { base: D().floorZ(f).z1 }); t.pts = s.pts; t.splits = s.splits; n1 = t.pts.length; D()._tm && D()._tm.delete(f.id); }); toast('Simplified: ' + n0 + ' → ' + n1 + ' points.', 'ok'); X.renderAll();
    });
  };
  CMD.topoClearSub = () => { const f = need(); if (!f || !(f.subs || []).length) return toast('No sub-divisions.', 'err'); X.commit(() => { f.subs = []; }); X.renderAll(); };
  /* nhập CSV / DXF */
  function importFile(kind) {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = kind === 'csv' ? '.csv,.txt,.xyz' : '.dxf'; inp.onchange = () => {
      const file = inp.files[0]; if (!file) return; const rd = new FileReader(); rd.onload = () => {
        const lv = D().level(S.planLevel), orig = X.projOrigin ? X.projOrigin() : [0, 0];
        dlg('Create Toposolid from ' + (kind === 'csv' ? 'CSV' : 'CAD (DXF)'), '<table style="width:100%"><tr><td>Units</td><td><select data-k="unit"><option value="m">m</option><option value="mm">mm</option><option value="ft">ft</option>' + (kind === 'dxf' ? '<option value="cm">cm</option>' : '') + '</select></td></tr><tr><td>Origin</td><td><select data-k="org"><option value="int">Internal Origin</option><option value="pbp">Project Base Point</option><option value="sp">Survey Point</option></select></td></tr><tr><td>Offset X, Y (mm)</td><td><input data-k="ox" type="number" value="0" style="width:90px"> <input data-k="oy" type="number" value="0" style="width:90px"></td></tr><tr><td>Thickness (mm)</td><td><input data-k="th" type="number" value="1500" style="width:90px"></td></tr></table>', (m) => {
          const o = { unit: q(m, 'unit').value, ox: -(num(q(m, 'ox').value) || 0), oy: -(num(q(m, 'oy').value) || 0) }, pts = (kind === 'csv' ? TP.parseCSV : TP.parseDXF)(String(rd.result), o); if (pts.length < 3) { toast('Fewer than 3 valid points were found in the file.', 'err'); return false; }
          if (kind === 'dxf') pts.forEach((p) => { p[0] += o.ox; p[1] += o.oy; });
          const res = TP.fromPoints(pts), th = num(q(m, 'th').value) || 1500; let f = null, zmin = Math.min(...pts.map((p) => p[2]));
          X.commit(() => { f = D().addFloor(res.loops[0], { base: S.planLevel, sub: 'topo', thick: th, off: Math.round(zmin - lv.elev), color: '#8aa968' }); if (f) { f.tin = res.tin; f.tin.top0 = D().floorZ(f).z1; } });
          if (!f) { toast('The points do not form a valid boundary.', 'err'); return false; } S.esel = 'f' + f.id; X.renderAll(); X.fit && X.fit(); toast('Toposolid created from ' + pts.length + ' points.', 'ok');
        });
      }; rd.readAsText(file);
    }; inp.click();
  }
  CMD.topoCsv = () => importFile('csv'); CMD.topoCad = () => importFile('dxf');
  /* gợi ý trạng thái + vẽ sub-division đang phác */
  const H = { topoPt: 'Add Point: click on the toposolid · Esc: done', topoSub: 'Modify Sub Elements: click a point to change its elevation · Esc: done', topoSplit: 'Add Split Line: click the start, then the end · Esc: done', topoSupp: 'Pick Supports: click a wall · Esc: done', topoSubdiv: 'Sub-divide: click the boundary; click the first point or press Enter to finish · Esc: cancel', topoExc: 'Excavate: click a floor / mass that cuts the toposolid · Esc: done' };
  X.topoHint = (t) => H[t] || null;
  /* thông số Properties */
  X.topoProps = (f) => { const M = D().topoMetrics(f), n = (v) => (Math.round(v * 100) / 100).toLocaleString('en-US'); return { slope: M.slope === null ? '' : n(M.slope) + '°', perimeter: n(M.perimeter / 1000) + ' m', area: n(M.area) + ' m²', volume: n(M.volume) + ' m³', excavation: n(M.excavation) + ' m³', top: M.top === null ? '&lt;varies&gt;' : n(M.top) + ' mm', bottom: n(M.bottom) + ' mm', thickness: n(M.thickness) + ' mm', pts: D().topoTin(f).pts.length, subs: (f.subs || []).length }; };
  window.__bimTopo = { cur, addPt, importFile };
})();
