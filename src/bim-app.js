/* BIM tool 3D - giao diện ribbon + khung nhìn 3D (three.js) + công cụ Tường. Đơn vị mm, mặt bằng (x, y); 3D: x → x, y → -z, cao → y */
(function () {
  'use strict';
  const T = window.THREE, MD = window.KMBim.model, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtM = (mm) => (doc.mng && doc.mng.units.length.touched ? doc.fmtLen(mm) : (mm / 1000).toFixed(2).replace('.', ',') + ' m'), f2 = (v) => v.toFixed(2).replace('.', ',');
  const MM = 0.001;
  const ICONS = {
    brush: '<path d="M4 20c3 0 4-1 4-3l9-11 3 3-11 9c-2 1-3 2-5 2zM15 5l3 3"/>',
    align: '<path d="M4 3v18"/><path d="M8 6h12v4H8zM8 14h7v4H8z"/>', split: '<path d="M3 12h6M15 12h6"/><path d="M12 4v16M9 9l3 3-3 3" stroke-dasharray="2 2"/>',
    cut: '<circle cx="7" cy="17" r="2.5"/><circle cx="17" cy="17" r="2.5"/><path d="M8.5 15L16 4M15.5 15L8 4"/>', pin: '<path d="M9 3h6l-1 6 3 3H7l3-3zM12 12v9"/>', scale: '<path d="M4 20V9h11v11zM15 9l5-5M15 4h5v5"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', ruler: '<path d="M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2"/>', match: '<path d="M4 5h8v6H4zM12 13h8v6h-8zM8 11v3h4"/>', similar: '<rect x="4" y="4" width="9" height="9"/><path d="M16 10h4v10H10v-4"/>', attach: '<path d="M4 20h16M7 20V10M17 20V10M5 10h14M12 3v7M9 6l3-3 3 3"/>', detach: '<path d="M4 20h16M7 20V10M17 20V10M5 10h14M12 3v7M9 7l3 3 3-3"/>', profile: '<path d="M4 18V8l5-4 6 3 5 3v8zM4 8l5 3 6-4M9 11v7"/>', cope: '<path d="M3 8h12v8H3zM15 5h6v14h-6zM9 8v8"/>', activate: '<path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="3"/>',
    join: '<path d="M4 8h9v9H4zM11 5h9v9h-9z"/><path d="M11 8v6"/>', unjoin: '<path d="M3 9h8v8H3zM13 5h8v8h-8z"/><path d="M10 4l4 16"/>', switch: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    select: '<path d="M6 3l12 9-5 1 3 6-3 1.5-3-6-4 3z"/>', wall: '<path d="M3 17l9-5 9 5-9 5z"/><path d="M3 17V9l9-5 9 5v8"/><path d="M12 12v10"/>', door: '<path d="M6 21V4h9v17"/><path d="M4 21h16"/><circle cx="12.5" cy="13" r=".8"/><path d="M15 4l4 2v15"/>',
    window: '<rect x="5" y="4" width="14" height="16" rx="1"/><path d="M12 4v16M5 12h14"/>', column: '<rect x="8" y="3" width="8" height="18" rx="1"/><path d="M6 21h12M6 3h12"/>', beam: '<rect x="3" y="9" width="18" height="6" rx="1"/><path d="M7 9v6M17 9v6"/>',
    floor: '<path d="M3 15l9-5 9 5-9 5z"/><path d="M3 18l9 5 9-5"/>', roof: '<path d="M3 14l9-9 9 9"/><path d="M6 12v8h12v-8"/>', stair: '<path d="M4 20h4v-4h4v-4h4V8h4"/><path d="M4 20h16"/>',
    paste: '<rect x="6" y="5" width="12" height="16" rx="1"/><path d="M9 5V3h6v2M9 11h6M9 15h6"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6"/>', move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', rotate: '<path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M20 4v4h-4"/>',
    cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>', plan: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 12h8V4M12 16v4M16 12h4"/>', elev: '<path d="M4 20V10l8-6 8 6v10z"/><path d="M9 20v-6h6v6"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><rect x="9" y="9" width="6" height="6"/>', grid: '<path d="M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16"/>', edges: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4" stroke-dasharray="2 2"/>', wire: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
    snapgrid: '<path d="M4 4h16v16H4zM12 4v16M4 12h16"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/>', snapwall: '<path d="M3 20h18M3 20V9h8v11"/><rect x="14" y="14" width="6" height="6"/><circle cx="14" cy="14" r="2" fill="currentColor"/>', ortho: '<path d="M5 5v14h14"/><path d="M5 19l5-5"/><path d="M5 5l3 3M19 19l-3-3" stroke-dasharray="2 2"/>',
    new: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M12 11v6M9 14h6"/>', open: '<path d="M3 7h6l2 2h10v10H3z"/>', save: '<path d="M5 3h12l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>', image: '<rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5-4 4 3 4-5 5 5"/>',
    thin: '<path d="M4 6h16" stroke-width="1"/><path d="M4 11h16" stroke-width="2"/><path d="M4 17h16" stroke-width="3.4"/>',
    undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h11a5 5 0 0 1 0 10h-3" transform="translate(0 -4)"/>', redo: '<path d="M15 7l5 5-5 5"/><path d="M20 12H9a5 5 0 0 0 0 10h3" transform="translate(0 -4)"/>'
  };
  Object.assign(ICONS, {
    component: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><circle cx="12" cy="12" r="2.5"/>', ceiling: '<path d="M3 6h18v3H3z"/><path d="M6 9v4M12 9v4M18 9v4M4 13h16" stroke-dasharray="2 2"/>', curtain: '<path d="M4 4h16v16H4zM9 4v16M14 4v16M4 9h16M4 14h16"/>', curtgrid: '<path d="M4 4h16v16H4z"/><path d="M12 4v16M4 12h16" stroke-dasharray="3 2"/>', mullion: '<path d="M9 3v18M15 3v18"/><path d="M5 12h14"/>',
    railing: '<path d="M3 8h18M3 13h18M5 8v12M12 8v12M19 8v12"/>', ramp: '<path d="M3 19h18L3 8z"/><path d="M8 14l3 0"/>', text3d: '<path d="M5 6h10M10 6v12"/><path d="M15 9l5 0M17.5 9v9" opacity=".6"/>', mline: '<path d="M4 18L20 6"/><circle cx="4" cy="18" r="1.6" fill="currentColor"/><circle cx="20" cy="6" r="1.6" fill="currentColor"/>', group: '<rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 2"/><rect x="8" y="8" width="8" height="8"/>',
    room: '<rect x="4" y="5" width="16" height="14"/><path d="M9 12h6M12 9v6"/>', roomsep: '<rect x="4" y="5" width="16" height="14"/><path d="M12 5v14" stroke-dasharray="3 2"/>', tag: '<path d="M4 12l8-8h8v8l-8 8z"/><circle cx="16" cy="8" r="1.4"/>', area: '<rect x="4" y="5" width="16" height="14" stroke-dasharray="3 2"/><path d="M8 15l4-6 4 6z"/>', areabnd: '<path d="M4 18V6h16" stroke-dasharray="3 2"/><path d="M4 18h16V6"/>',
    byface: '<path d="M4 8l8-4 8 4v10l-8 3-8-3z"/><rect x="9" y="10" width="6" height="6"/>', shaft: '<path d="M6 4h12v16H6z"/><path d="M6 4l12 16M18 4L6 20"/>', wallop: '<path d="M3 20h18M5 20V6h14v14"/><rect x="9" y="10" width="6" height="10"/>', vertical: '<path d="M5 4h14v16H5z"/><path d="M9 8h6v8H9z"/>', dormer: '<path d="M3 20l9-14 9 14z"/><rect x="9" y="12" width="6" height="8"/>',
    level: '<path d="M3 12h18"/><path d="M3 12l-1 -3M21 12l1 -3" opacity=".0"/><circle cx="6" cy="8" r="2.5"/><path d="M3 15h18" stroke-dasharray="4 2"/>', axis: '<path d="M10 7.5V22M17 7.5V22M7.5 10H22M7.5 17H22"/><circle cx="10" cy="5.2" r="2.3"/><circle cx="17" cy="5.2" r="2.3"/><circle cx="5.2" cy="10" r="2.3"/><circle cx="5.2" cy="17" r="2.3"/>', wp: '<path d="M4 15l8-4 8 4-8 4z"/><path d="M12 11V4"/>', wpshow: '<path d="M4 15l8-4 8 4-8 4z"/><circle cx="12" cy="7" r="2.5"/>', refplane: '<path d="M4 15l8-4 8 4-8 4z" stroke-dasharray="3 2"/><path d="M12 3v8"/>', viewer: '<rect x="4" y="6" width="16" height="12" rx="1"/><circle cx="12" cy="12" r="3"/>',
    line: '<path d="M4 19L20 5"/><circle cx="4" cy="19" r="1.5" fill="currentColor"/><circle cx="20" cy="5" r="1.5" fill="currentColor"/>', rect: '<rect x="4" y="6" width="16" height="12"/>', polygon: '<path d="M12 3l8 6-3 11H7L4 9z"/>', circle: '<circle cx="12" cy="12" r="8"/>', arc: '<path d="M4 18A10 10 0 0 1 20 18"/>', lock: '<rect x="6" y="11" width="12" height="9" rx="1"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>', mirror: '<path d="M12 3v18" stroke-dasharray="3 2"/><path d="M8 7L3 12l5 5zM16 7l5 5-5 5z"/>', trim: '<path d="M4 20V10h10"/><path d="M20 4v10H10" />',
    props: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 9h16M9 9v11"/><path d="M12 13h5M12 16h5"/>', pdf: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>', dim: '<path d="M4 8v8M20 8v8M4 12h16"/><path d="M7 10l-3 2 3 2M17 10l3 2-3 2"/>', textn: '<path d="M6 6h12M12 6v13"/>'
  });
  (function splitters() {
    const cfg = [['splL', 'props', 1, 290], ['splR', 'browser', -1, 250]];
    for (const [sid, pid, dir, def] of cfg) {
      const sp = document.getElementById(sid), pn = document.getElementById(pid); if (!sp || !pn) continue;
      let k = 'kmbim.w.' + pid; try { const w = +localStorage.getItem(k); if (w >= 180 && w <= 700) pn.style.width = w + 'px'; } catch (e) {}
      const fire = () => window.dispatchEvent(new Event('resize'));
      sp.addEventListener('pointerdown', (e) => {
        e.preventDefault(); sp.setPointerCapture(e.pointerId); sp.classList.add('on');
        const x0 = e.clientX, w0 = pn.getBoundingClientRect().width;
        const mv = (ev) => { const w = Math.max(180, Math.min(700, w0 + dir * (ev.clientX - x0))); pn.style.width = w + 'px'; fire(); };
        const up = () => { sp.classList.remove('on'); sp.removeEventListener('pointermove', mv); sp.removeEventListener('pointerup', up); try { localStorage.setItem(k, String(Math.round(pn.getBoundingClientRect().width))); } catch (e) {} };
        sp.addEventListener('pointermove', mv); sp.addEventListener('pointerup', up);
      });
      sp.addEventListener('dblclick', () => { pn.style.width = def + 'px'; try { localStorage.removeItem(k); } catch (e) {} fire(); });
    }
  })();
  function injectIcons(root) { for (const b of $$('[data-ico]', root)) { if (b.querySelector('svg')) continue; const k = b.dataset.ico, ci = window.KMIcons && window.KMIcons[k]; if (ci) b.insertAdjacentHTML('afterbegin', '<svg class="cic" viewBox="0 0 32 32" aria-hidden="true">' + ci + '</svg>'); else if (ICONS[k]) b.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[k] + '</svg>'); } }
  injectIcons();

  /* ---------- trạng thái ---------- */
  let doc = new MD.BimDoc();
  const HK = { rebuild: [], props: [], render: [], loaded: [] }; const runHK = (k, ...a) => { for (const f of HK[k]) { try { f(...a); } catch (e) { console.error(e); } } }; /* móc cho bim-manage.js (tab Manage) */
  const S = { dsx: [], ceilDef: { off: 2600, type: 'plain' }, massOn: true, bw: true, hk: [], hst: 0, iso: null, sgap: 500, mirCopy: true, tk: null, msr: null, esel: null, hoverE: null, es: [], lsx: [], fshape: 'rect', fp: null, og: null, odef: { door: { w: 900, h: 2100, sill: 0 }, window: { w: 1200, h: 1200, sill: 900 } }, fdef: { thick: 150, off: 0 }, fsub: null, sdef: { w: 1100, riser: 170, h: 3000, form: 'straight', flip: 0 }, stp: null, rdef: { h: 900, t: 50 }, rp: null, sp: null, rprev: null, np: null, mp: null, cmp: { kind: 'bed', rot: 0 }, t3: { text: '3D Text', size: 400, thick: 80 }, mlp: null, rfp: null, showRefs: true, gp: null, mgs: null, jp: null, fhp: null, shname: 'Shaft', gdx: 3000, gdy: 0, shp: null, cup: null, owallop: false, offd: 500, arr: { mode: 'lin', n: 3, dx: 1000, dy: 0, ang: 90, cx: 0, cy: 0 }, cdef: { w: 400, d: 400, shape: 'rect', h: 3000 }, planLevel: 1, clip: null, dkind: 'aligned', dr: null, dsel: null, dhover: null, curRaw: null, persp3d: false, hoverW: null, hoverG: null, gshape: 'line', gp: null, gsel: null, shape: 'line', sides: 6, sp: null, chain: true, tool: 'select', sel: [], draft: null, view: '3d', thin: true, snapGrid: false, snapWall: true, ortho: false, showGrid: false, showEdges: true, wire: false, gridMm: 500, cur: null, undo: [], redo: [], num: '', curP: null, snap: null };
  S.cur = doc.groups[0].id;
  const snapshot = () => JSON.stringify(doc.toJSON());
  function pushUndo() { S.undo.push(snapshot()); if (S.undo.length > 80) S.undo.shift(); S.redo = []; }
  function syncDefs() {
    S.otype = S.otype || { door: 1, window: 1 }; S.ctype = S.ctype || 1; S.ftype = S.ftype || 1;
    for (const k of ['door', 'window']) { if (!doc.typeOf(k, S.otype[k])) S.otype[k] = doc.typesOf(k)[0].id; const p = doc.typeOf(k, S.otype[k]).p; S.odef[k].w = p.w; S.odef[k].h = p.h; }
    if (!doc.typeOf('column', S.ctype)) S.ctype = doc.typesOf('column')[0].id; const cp = doc.typeOf('column', S.ctype).p; S.cdef.shape = cp.shape; S.cdef.w = cp.w; S.cdef.d = cp.d;
    if (!doc.typeOf('floor', S.ftype)) S.ftype = doc.typesOf('floor')[0].id; S.fdef.thick = doc.typeOf('floor', S.ftype).p.thick;
  }
  function restore(json) { doc = MD.BimDoc.fromJSON(JSON.parse(json)); syncDefs(); S.sel = S.sel.filter((id) => doc.wall(id)); if (!doc.group(S.cur)) S.cur = doc.groups[0].id; if (S.gsel && !doc.grid(S.gsel)) S.gsel = null; if (!doc.levels.some((l) => l.id === S.planLevel)) S.planLevel = doc.levels[0].id; if (S.lsel && !doc.levels.some((l) => l.id === S.lsel)) S.lsel = null; if ((/^sec:/.test(S.view) && !doc.section(+S.view.slice(4))) || (/^sheet:/.test(S.view) && !doc.sheet(+S.view.slice(6)))) { S.view = 'plan'; vecSync(); } if (S.vpSel && !(curSheet() && curSheet().views.some((v) => v.id === S.vpSel))) S.vpSel = null; if (S.esel && !elemOf(S.esel)) S.esel = null; }
  function undo() { endDraft(); if (!S.undo.length) return; S.redo.push(snapshot()); restore(S.undo.pop()); changed(); }
  function redo() { endDraft(); if (!S.redo.length) return; S.undo.push(snapshot()); restore(S.redo.pop()); changed(); }
  const badIdSet = () => new Set(doc.badOpenings().map((o) => o.id));
  /* sau khi sửa tường: cửa đi/cửa sổ nào mới bị rơi ra ngoài tường (hoặc đè chỗ giao tường) thì báo lỗi kiểu Revit */
  function guardOpenings(before) {
    const nb = doc.badOpenings().filter((o) => !before.has(o.id)); if (!nb.length || document.getElementById('opWarn')) return;
    const groups = {}; for (const o of nb) { const k = (o.kind === 'window' ? 'Window' : 'Door') + ' ' + Math.round(o.w) + ' x ' + Math.round(o.h) + ' mm'; groups[k] = (groups[k] || 0) + 1; }
    const msg = Object.keys(groups).map((k) => k + (groups[k] > 1 ? ' (×' + groups[k] + ')' : '')).join('<br>');
    const m = document.createElement('div'); m.id = 'opWarn'; m.className = 'modal';
    m.innerHTML = '<div class="dlg" style="min-width:0;width:430px"><div class="dh">Warning - cannot be ignored</div><div class="db" style="display:block;padding:12px 14px"><div style="border:1px solid var(--line);border-radius:4px;padding:8px 10px;font-size:12px;line-height:1.6;background:#fff"><b>The door/window is not within the wall.</b><br>Instance(s) not cutting anything:<br>' + msg + '</div></div><div class="df"><button class="btn" data-op="del">Delete Instance(s)</button><button class="btn ghost" data-op="cancel">Cancel</button></div></div>';
    document.body.appendChild(m);
    const done = (del) => { m.remove(); if (del) { for (const o of nb) doc.removeOpening(o.id); S.sel = S.sel.slice(); changed(); toast('Deleted ' + nb.length + ' door/window instance(s) that were not within a wall.'); } else if (S.undo.length) { restore(S.undo.pop()); changed(); toast('Change cancelled: the door/window would not be within the wall.', 'err'); } };
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-op]'); if (b) done(b.dataset.op === 'del'); });
    m.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') done(false); });
    m.tabIndex = -1; m.focus();
  }
  function commit(fn) {
    const b0 = badIdSet(), pins = doc.pinKeys().length ? doc.pinState() : null, pre = pins ? snapshot() : null; const nd0 = doc.dims.length, nw0 = doc.walls.length; pushUndo(); fn(); const ndGone = nw0 > doc.walls.length ? nd0 - doc.dims.length : 0; if (doc.locks && doc.locks.length) doc.enforceLocks(); if (doc.dims.some((d) => d.lock)) doc.enforceDimLocks(); if (doc.dims && doc.dims.some((x) => x.aln)) doc.enforceDimAlign();
    if (pins) { const bad = doc.pinViolations(pins); if (bad.length) { restore(pre); S.undo.pop(); changed(); toast('The object is pinned and cannot be edited/deleted/moved. Unpin it first (Modify ▸ Unpin).', 'err'); return; } }
    changed(); guardOpenings(b0); 
  }
  function changed() { rebuild(); renderAll(); }
  /* tiếng cảnh báo kiểu Windows, tạo bằng WebAudio nên không cần file âm thanh */
  let audioCtx = null, lastBump = 0;
  function bump() {
    try { const now = Date.now(); if (now - lastBump < 150) return; lastBump = now; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; audioCtx = audioCtx || new AC(); if (audioCtx.state === 'suspended') audioCtx.resume();
      const t0 = audioCtx.currentTime; /* giống âm cảnh báo Windows (Exclamation): chuông 2 hoà âm, tắt dần ~0.5s */
      for (const [f, v] of [[1175, 0.16], [1568, 0.09], [784, 0.1]]) { const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5); o.connect(g); g.connect(audioCtx.destination); o.start(t0); o.stop(t0 + 0.52); } } catch (e) { /* trình duyệt chặn âm thanh: bỏ qua */ }
  }
  function toast(msg, kind) { if (kind === 'err' || kind === 'warn') bump(); const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = msg; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 4200); }

  /* ---------- three.js ---------- */
  const vp = $('#vp'), canvas = $('#gl');
  let renderer = null;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: (window.devicePixelRatio || 1) >= 2, preserveDrawingBuffer: true }); } catch (e) { renderer = null; }
  if (!renderer) { $('#noGl').hidden = false; }
  const scene = new T.Scene(); scene.background = new T.Color(0xffffff);
  const hemi = new T.HemisphereLight(0xdfe8ff, 0x3a4252, 0.85); scene.add(hemi); const sun = new T.DirectionalLight(0xffffff, 0.85); sun.position.set(6, 12, 8); scene.add(sun);
  const persp = new T.PerspectiveCamera(45, 1, 0.1, 3000), ortho = new T.OrthographicCamera(-1, 1, 1, -1, -500, 1500);
  let cam = persp;
  const gridGroup = new T.Group(); { const g1 = new T.GridHelper(400, 400, 0xe3e6ec, 0xeceef3), g2 = new T.GridHelper(400, 40, 0xc3c9d4, 0xc3c9d4); g2.position.y = 0.001; gridGroup.add(g1, g2);
    const ax = new T.Group(), mk = (c, a, b) => { const g = new T.BufferGeometry().setFromPoints([new T.Vector3(...a), new T.Vector3(...b)]); return new T.Line(g, new T.LineBasicMaterial({ color: c })); };
    ax.add(mk(0xe5484d, [0, 0.002, 0], [3, 0.002, 0]), mk(0x46c37b, [0, 0.002, 0], [0, 0.002, -3]), mk(0x4c8dff, [0, 0, 0], [0, 3, 0])); gridGroup.add(ax); }
  scene.add(gridGroup);
  const wallsGroup = new T.Group(), ghostGroup = new T.Group(), gridsGroup = new T.Group(), knifeGroup = new T.Group(), scopeGroup = new T.Group(); scene.add(wallsGroup, ghostGroup, gridsGroup, knifeGroup); const scopeScene = new T.Scene(); scopeScene.add(scopeGroup); const levelGroup = new T.Group(); scene.add(levelGroup);
  const V = { tx: 0, ty: 0, tz: 0, yaw: -0.65, pitch: 0.55, dist: 16, half: 7 };
  /* Graphic Display Options (kiểu Revit): logic thuần ở bim/gdo.js; ở đây chỉ đổi tham số đã suy ra thành đối tượng three.js */
  const GD = window.KMBim.gdo; let gdoMemo = null, gdoLast = null, sceneR = 10;
  const camAz = () => 180 - V.yaw * 180 / Math.PI; /* góc phương vị của camera theo cùng quy ước với Mặt Trời (0 = phía Bắc) */
  const gdoG = () => { if (!gdoMemo) gdoMemo = GD.normalize(doc.viewProp(vkey())); return gdoMemo; };
  const gdoD = () => GD.derive(gdoG(), { style: styleOf(), is3d: S.view === '3d', dist: V.dist, radius: sceneR, camYaw: camAz(), dpr: window.devicePixelRatio || 1, hasLights: false });
  const VIEWS = new Proxy({ '3d': '{3D}', plan: 'Plan', front: 'Front elevation', right: 'Right elevation', back: 'Rear elevation', left: 'Left elevation', bottom: 'Bottom' }, { get: (t, k) => (k === '3d' && doc && doc.viewProps && doc.viewProps['3d'] && doc.viewProps['3d'].name ? doc.viewProps['3d'].name : k in t ? t[k] : /^sec:/.test(k) ? (doc.section(+k.slice(4)) || {}).name : /^sheet:/.test(k) ? (doc.sheet(+k.slice(6)) || {}).name : /^sch:/.test(k) ? (doc.schedule(+k.slice(4)) || {}).name : undefined) });
  const ODIR = { plan: [[0, 100, 0], [0, 0, -1]], front: [[0, 0, 100], [0, 1, 0]], back: [[0, 0, -100], [0, 1, 0]], right: [[100, 0, 0], [0, 1, 0]], left: [[-100, 0, 0], [0, 1, 0]], bottom: [[0, -100, 0], [0, 0, -1]] };
  let dirty = true; const redraw = () => { dirty = true; };
  function size() { return [Math.max(1, vp.clientWidth), Math.max(1, vp.clientHeight)]; }
  /* near/far bám sát mô hình: dải độ sâu hẹp thì nét cạnh nằm sát mặt không bị che chập chờn (z-fighting) → nét đứng không còn mất */
  let depthBox = new T.Box3(), depthN = '';
  function fitDepth(c, px, py, pz) {
    const sig = wallsGroup.children.length + ':' + scopeGroup.children.length + ':' + levelGroup.children.length + ':' + gridsGroup.children.length;
    if (sig !== depthN) { depthN = sig; depthBox = new T.Box3().setFromObject(wallsGroup); for (const g of [scopeGroup, levelGroup, gridsGroup]) if (g.children.length) depthBox.union(new T.Box3().setFromObject(g)); }
    /* không cắt nét ở xa/gần: gộp thêm khối scope + các Level (tính mới mỗi khung hình, rẻ) và nới dải độ sâu rộng */
    const bx = depthBox.clone(); for (const sb of doc.scopes || []) { bx.expandByPoint(new T.Vector3(sb.x0 * MM, (sb.z0 || 0) * MM, -sb.y1 * MM)); bx.expandByPoint(new T.Vector3(sb.x1 * MM, ((sb.z0 || 0) + sb.h) * MM, -sb.y0 * MM)); }
    for (const l of doc.levels || []) { const r = doc.levelRect(l.id); bx.expandByPoint(new T.Vector3(r[0] * MM, l.elev * MM, -r[3] * MM)); bx.expandByPoint(new T.Vector3(r[2] * MM, l.elev * MM, -r[1] * MM)); }
    if (bx.isEmpty()) { if (c.isOrthographicCamera) { c.near = -300; c.far = 600; } return; }
    const ctr = bx.getCenter(new T.Vector3()), R = bx.getSize(new T.Vector3()).length() / 2 + 2, d = Math.hypot(px - ctr.x, py - ctr.y, pz - ctr.z); if (c.isOrthographicCamera) { c.near = d - R * 1.5 - 5; c.far = d + R * 1.5 + 5; } else { c.near = Math.max(0.05, d - R * 1.5 - 5); c.far = d + R * 4 + 50; }
  }
  function placeCamera() {
    if (isVec()) return;
    const [w, h] = size(), asp = w / h;
    if (S.view === '3d') {
      const cp = Math.cos(V.pitch), upY = cp < 0 ? -1 : 1, px = V.tx + V.dist * cp * Math.sin(V.yaw), py = V.ty + V.dist * Math.sin(V.pitch), pz = V.tz + V.dist * cp * Math.cos(V.yaw);
      if (S.persp3d) { persp.aspect = asp; persp.up.set(0, upY, 0); persp.position.set(px, py, pz); persp.lookAt(V.tx, V.ty, V.tz); fitDepth(persp, px, py, pz); persp.updateProjectionMatrix(); persp.updateMatrixWorld(); cam = persp; }
      else { // 3D trực giao (mặc định, như Revit): cùng khung nhìn với phối cảnh tại tâm, không có điểm tụ
        const half = V.dist * Math.tan((persp.fov * Math.PI / 180) / 2); ortho.left = -half * asp; ortho.right = half * asp; ortho.top = half; ortho.bottom = -half; ortho.up.set(0, upY, 0);
        ortho.position.set(px, py, pz); fitDepth(ortho, px, py, pz); ortho.lookAt(V.tx, V.ty, V.tz); ortho.updateProjectionMatrix(); ortho.updateMatrixWorld(); cam = ortho;
      }
    } else {
      const [off, up] = ODIR[S.view]; ortho.near = -500; ortho.far = 1500; ortho.left = -V.half * asp; ortho.right = V.half * asp; ortho.top = V.half; ortho.bottom = -V.half; ortho.up.set(up[0], up[1], up[2]);
      ortho.position.set(V.tx + off[0], V.ty + off[1], V.tz + off[2]); ortho.lookAt(V.tx, V.ty, V.tz); ortho.updateProjectionMatrix(); ortho.updateMatrixWorld(); cam = ortho;
    }
  }
  function resize() { if (!renderer) return; const [w, h] = size(); renderer.setPixelRatio(gdoLast ? gdoLast.pixelRatio : Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); redraw(); }
  function applyCropClip() { /* vùng cắt view: GL (lưới, nền) cũng bị cắt theo khung */
    let pl = [];
    if (S.view === 'plan') { const cr = doc.crop(S.planLevel); if (cr.on) { const r = doc.cropRect(S.planLevel); pl = [new T.Plane(new T.Vector3(1, 0, 0), -r[0] * MM), new T.Plane(new T.Vector3(-1, 0, 0), r[2] * MM), new T.Plane(new T.Vector3(0, 0, -1), -r[1] * MM), new T.Plane(new T.Vector3(0, 0, 1), r[3] * MM)]; } }
    else if (S.view === '3d') { const sb = doc.scope(doc.crop('3d').scope); if (sb) pl = [new T.Plane(new T.Vector3(1, 0, 0), -sb.x0 * MM), new T.Plane(new T.Vector3(-1, 0, 0), sb.x1 * MM), new T.Plane(new T.Vector3(0, 0, -1), -sb.y0 * MM), new T.Plane(new T.Vector3(0, 0, 1), sb.y1 * MM), new T.Plane(new T.Vector3(0, 1, 0), -(sb.z0 || 0) * MM), new T.Plane(new T.Vector3(0, -1, 0), ((sb.z0 || 0) + sb.h) * MM)]; }
    if (S.view === '3d') {
      const v3 = doc.viewProp('3d'), bx = (b) => [new T.Plane(new T.Vector3(1, 0, 0), -b.x0 * MM), new T.Plane(new T.Vector3(-1, 0, 0), b.x1 * MM), new T.Plane(new T.Vector3(0, 0, -1), -b.y0 * MM), new T.Plane(new T.Vector3(0, 0, 1), b.y1 * MM), new T.Plane(new T.Vector3(0, 1, 0), -b.z0 * MM), new T.Plane(new T.Vector3(0, -1, 0), b.z1 * MM)];
      if (v3.sec && v3.sec.on) pl = pl.concat(bx(v3.sec));
      if (v3.farOn && cam) { const d = new T.Vector3(); cam.getWorldDirection(d); pl.push(new T.Plane(d.clone().negate(), v3.farOff * MM + d.dot(cam.position))); }
    }
    if (pl.length || (renderer.clippingPlanes && renderer.clippingPlanes.length)) renderer.clippingPlanes = pl;
  }

  /* Crop View 3D (như Revit): khung chữ nhật nằm trên mặt phẳng nhìn, gắn với mô hình tại điểm neo → phóng to/thu nhỏ thì khung co giãn theo; cropOn: chỉ thấy phần trong khung; cropShow: hiện khung */
  const crop3El = document.createElement('div'); crop3El.id = 'crop3d'; crop3El.style.cssText = 'position:absolute;display:none;border:1.5px solid #000;pointer-events:none;box-sizing:border-box;z-index:3'; vp.appendChild(crop3El);
  function crop3Px() {
    const v = doc.viewProp('3d'); if (S.view !== '3d' || !cam || !v.cropRect || !v.cropAnchor) return null; const [w, h] = size(), e = cam.matrixWorld.elements, r = new T.Vector3(e[0], e[1], e[2]), u = new T.Vector3(e[4], e[5], e[6]), a = new T.Vector3(v.cropAnchor[0], v.cropAnchor[1], v.cropAnchor[2]);
    const pr = (du, dv) => { const q = a.clone().addScaledVector(r, du).addScaledVector(u, dv).project(cam); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; }, A = pr(v.cropRect[0], v.cropRect[3]), B = pr(v.cropRect[2], v.cropRect[1]); return [A[0], A[1], B[0], B[1]];
  }
  function crop3Default() {
    placeCamera(); const bx = new T.Box3().setFromObject(wallsGroup); if (bx.isEmpty()) return { cropAnchor: [V.tx, V.ty, V.tz], cropRect: [-6, -4, 6, 4] };
    const c = bx.getCenter(new T.Vector3()), e = cam.matrixWorld.elements, r = new T.Vector3(e[0], e[1], e[2]), u = new T.Vector3(e[4], e[5], e[6]); let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const x of [bx.min.x, bx.max.x]) for (const y of [bx.min.y, bx.max.y]) for (const z of [bx.min.z, bx.max.z]) { const d = new T.Vector3(x, y, z).sub(c), a = d.dot(r), b = d.dot(u); u0 = Math.min(u0, a); u1 = Math.max(u1, a); v0 = Math.min(v0, b); v1 = Math.max(v1, b); }
    const mx = (u1 - u0) * 0.06 + 0.3, my = (v1 - v0) * 0.06 + 0.3; return { cropAnchor: [c.x, c.y, c.z], cropRect: [u0 - mx, v0 - my, u1 + mx, v1 + my] };
  }
  function updateCrop3() {
    const v = doc.viewProp('3d'), q = S.view === '3d' && v.cropShow ? crop3Px() : null; if (!q) { crop3El.style.display = 'none'; return; }
    const cr = canvas.getBoundingClientRect(), pr = vp.getBoundingClientRect(); crop3El.style.display = 'block'; crop3El.style.left = (cr.left - pr.left + Math.min(q[0], q[2])) + 'px'; crop3El.style.top = (cr.top - pr.top + Math.min(q[1], q[3])) + 'px'; crop3El.style.width = Math.abs(q[2] - q[0]) + 'px'; crop3El.style.height = Math.abs(q[3] - q[1]) + 'px';
  }
  function crop3GripAt(e) {
    if (S.view !== '3d' || S.tool !== 'select') return null; const v = doc.viewProp('3d'); if (!v.cropShow || !v.cropRect) return null; placeCamera(); const q = crop3Px(), rc = canvas.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top, tol = 7;
    const x0 = Math.min(q[0], q[2]), x1 = Math.max(q[0], q[2]), y0 = Math.min(q[1], q[3]), y1 = Math.max(q[1], q[3]), inX = x >= x0 - tol && x <= x1 + tol, inY = y >= y0 - tol && y <= y1 + tol;
    const c = [[Math.abs(x - x0), 'l', inY], [Math.abs(x - x1), 'r', inY], [Math.abs(y - y0), 't', inX], [Math.abs(y - y1), 'b', inX]].filter((t) => t[0] <= tol && t[2]).sort((a, b) => a[0] - b[0])[0]; return c ? { e: c[1] } : null;
  }
  function startCrop3Drag(g, e) {
    try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
    const v = doc.viewProp('3d'), r0 = v.cropRect.slice(), el = cam.matrixWorld.elements, rv = new T.Vector3(el[0], el[1], el[2]), a = new T.Vector3(v.cropAnchor[0], v.cropAnchor[1], v.cropAnchor[2]), pa = a.clone().project(cam), pb = a.clone().addScaledVector(rv, 1).project(cam), k = Math.max(1e-6, Math.abs(pb.x - pa.x) / 2 * size()[0]), sx = e.clientX, sy = e.clientY; let pushed = false;
    const mv = (ev) => { const dx = (ev.clientX - sx) / k, dy = -(ev.clientY - sy) / k, r = r0.slice(); if (g.e === 'l') r[0] += dx; else if (g.e === 'r') r[2] += dx; else if (g.e === 't') r[3] += dy; else r[1] += dy; if (r[2] - r[0] < 0.3 || r[3] - r[1] < 0.3) return; if (!pushed) { pushed = true; S.undo.push(snapshot()); S.redo = []; } doc.setViewProp('3d', { cropRect: r }); redraw(); };
    const up = () => { canvas.removeEventListener('pointermove', mv); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); if (pushed) changed(); };
    canvas.addEventListener('pointermove', mv); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }
  /* Khi đang zoom / xoay / pan: tạm dừng vẽ lại bản đồ bóng (bước nặng nhất của đổ bóng, vẽ cả cảnh thêm 1–6 lần mỗi khung hình) — dùng lại bản đồ bóng của khung hình trước; dừng thao tác ~0,2 s thì bật lại và vẽ bóng mới đầy đủ */
  /* Đang zoom / pan / xoay: tạm tắt nét dày + nét phác + viền silhouette + halo, bóng đổ (cast) và Ambient Shadows để máy nhẹ; ~0,2 s sau khi dừng thì bật lại */
  let shLastMk = '', navMove = false, shReady = false, shTimer = 0;
  function navApply(on) {
    if (!renderer) return;
    wallsGroup.traverse((o) => { if (o.userData && o.userData.sil) o.visible = !on; else if (on && o.userData && o.userData.clone) o.visible = false; });
    if (haloEl) haloEl.style.display = on ? 'none' : '';
    const d = gdoLast;
    if (on) { renderer.shadowMap.enabled = false; groundSh.visible = false; }
    else { renderer.shadowMap.enabled = !!(d && d.castShadows); renderer.shadowMap.needsUpdate = true; groundSh.visible = !!(d && (d.castShadows || d.ambientShadows)); }
  }
  function shRestore() { shTimer = 0; if (navMove) { navMove = false; navApply(false); } dirty = true; }
  try { S.navPause = localStorage.getItem('kmbim.navpause') !== '0'; } catch (e) { S.navPause = true; }
  function shadowPause() {
    if (!renderer || S.navPause === false) return; const mk = V.tx + ',' + V.ty + ',' + V.tz + ',' + V.yaw + ',' + V.pitch + ',' + V.dist + ',' + V.half;
    if (mk !== shLastMk) { shLastMk = mk; if (!navMove && shReady && S.view === '3d') { navMove = true; navApply(true); } if (navMove) { if (shTimer) clearTimeout(shTimer); shTimer = setTimeout(shRestore, 220); } }
    else if (!navMove) shReady = true;
  }
  function loop() { requestAnimationFrame(loop); if (!renderer || !dirty) return; dirty = false; gdoMemo = null; shadowPause(); smTune(); placeCamera(); if (headlight) sun.position.copy(cam.position); else if (gdoLast && gdoLast.sunRelActive) placeSun(); silUniforms(); applyCropClip(); thickEdges3d(); updateHalo(); if (S.view === '3d') { const ee = document.getElementById('camEye'), tt = document.getElementById('camTgt'); if (ee && document.activeElement !== ee) ee.value = Math.round((V.ty + V.dist * Math.sin(V.pitch)) / MM); if (tt && document.activeElement !== tt) tt.value = Math.round(V.ty / MM); } const c3 = S.view === '3d' && doc.viewProp('3d').cropOn ? crop3Px() : null;
    if (c3) { const [, H] = size(), x0 = Math.min(c3[0], c3[2]), x1 = Math.max(c3[0], c3[2]), y0 = Math.min(c3[1], c3[3]), y1 = Math.max(c3[1], c3[3]); renderer.setScissorTest(false); renderer.setClearColor(scene.background && scene.background.isColor ? scene.background : 0xffffff, 1); renderer.clear(); renderer.setScissor(x0, H - y1, Math.max(1, x1 - x0), Math.max(1, y1 - y0)); renderer.setScissorTest(true); }
    silUpdate(); renderer.render(scene, cam); aoRender(); if (S.view === '3d' && scopeGroup.children.length) { const ac = renderer.autoClear; renderer.clippingPlanes = []; renderer.autoClear = false; renderer.render(scopeScene, cam); renderer.autoClear = ac; } if (c3) renderer.setScissorTest(false); updateOverlay(); updateCrop3(); }
  new ResizeObserver(resize).observe(vp);

  function bbox() {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, hmax = 0, any = false; const add = (q) => { if (!q || !Number.isFinite(q[0]) || !Number.isFinite(q[1])) return; any = true; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); };
    for (const w of doc.walls.filter(ph)) { add(w.a); add(w.b); hmax = Math.max(hmax, doc.wallZ(w).z1); }
    for (const f of doc.floors) { f.pts.forEach(add); hmax = Math.max(hmax, doc.floorZ(f).z1); } for (const c of doc.columns) { add(c.p); hmax = Math.max(hmax, doc.columnZ(c).z1); }
    for (const t of doc.curtains) { add(t.a); add(t.b); hmax = Math.max(hmax, doc.curtainZ(t).z1); } for (const c of doc.comps) add(c.p); for (const s2 of doc.stairs) { add(s2.a); add(s2.b); } for (const r of doc.railings) { add(r.a); add(r.b); }
    for (const u of doc.unders) { if (u.kind === 'img') { add(u.p); add([u.p[0] + u.w, u.p[1] + u.h]); } else if (u.bb) { add([u.bb[0] + u.p[0], u.bb[1] + u.p[1]]); add([u.bb[2] + u.p[0], u.bb[3] + u.p[1]]); } }
    return any ? { x0, y0, x1, y1, hmax: hmax || 3000 } : { x0: -5000, y0: -5000, x1: 5000, y1: 5000, hmax: 3000 };
  }
  function fit() {
    if (isVec()) { vecRender(true); return; }
    const b = Object.assign({}, bbox()); if (S.view === '3d') for (const sb of doc.scopes) if (doc.scopeVisible(sb.id, '3d')) { b.x0 = Math.min(b.x0, sb.x0); b.y0 = Math.min(b.y0, sb.y0); b.x1 = Math.max(b.x1, sb.x1); b.y1 = Math.max(b.y1, sb.y1); b.hmax = Math.max(b.hmax, (sb.z0 || 0) + sb.h); } /* 3D: khung nhìn mặc định ôm cả khối hộp scope */
    const cx = (b.x0 + b.x1) / 2 * MM, cy = (b.y0 + b.y1) / 2 * MM, ex = Math.max((b.x1 - b.x0) * MM, 3), ey = Math.max((b.y1 - b.y0) * MM, 3), hh = b.hmax * MM, [w, h] = size(), asp = w / h;
    V.tx = cx; V.tz = -cy; V.ty = S.view === '3d' || S.view === 'plan' ? 0 : hh / 2;
    if (S.view === '3d') {
      V.dist = Math.max(ex, ey, hh) * 1.9 + 4;
      /* vừa khít khung làm việc: thu/phóng dist sao cho cả 8 góc khối bao nằm gọn trong màn hình (lề 4%) */
      let zlo = 0; for (const sb of doc.scopes) if (doc.scopeVisible(sb.id, '3d')) zlo = Math.min(zlo, sb.z0 || 0); V.ty = 0; /* Target Elevation mặc định = 0 */
      {
        const X = [b.x0 * MM, b.x1 * MM], Z = [-b.y1 * MM, -b.y0 * MM], Y = [zlo * MM, hh], mx = w * 0.04, my = h * 0.04;
        const fits = (d) => { V.dist = d; placeCamera(); for (const x of X) for (const y of Y) for (const z of Z) { const q = new T.Vector3(x, y, z).project(cam), px = (q.x + 1) / 2 * w, py = (1 - q.y) / 2 * h; if (!(px >= mx && px <= w - mx && py >= my && py <= h - my)) return false; } return true; };
        let lo = 0.5, hi = V.dist * 4 + 50; for (let i = 0; i < 4 && !fits(hi); i++) hi *= 3; for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (fits(m)) hi = m; else lo = m; } V.dist = hi;
      }
    }
    else { const ww = S.view === 'plan' || S.view === 'bottom' ? ex : (S.view === 'front' || S.view === 'back' ? ex : ey), hh2 = S.view === 'plan' || S.view === 'bottom' ? ey : hh; V.half = Math.max(hh2 / 2, ww / 2 / asp) * 1.25 + 0.5; }
    redraw();
  }
  /* mặt bằng: vật thể nằm hẳn trên mặt phẳng cắt (mái, tầng trên…) không được "che" việc chọn/hover tường của tầng đang xem */
  { const _add = wallsGroup.add.bind(wallsGroup); wallsGroup.add = function (...os) { for (const o of os) if (o && o.isMesh && !o._pk) { o._pk = 1; const base = o.raycast.bind(o); o.raycast = function (rc, hits) { if (S.view === 'plan') { const lv = doc.level(S.planLevel); if (lv && o.position.y / MM >= doc.vrZ(S.planLevel).cut - 1) return; } base(rc, hits); }; } return _add(...os); }; }
  let hidC = null; const hidSet = () => { if (hidC && hidC.doc === doc && hidC.st === S.hst) return hidC; const set = new Set(), walls = new Set(); for (const k of (S.iso || S.hk || [])) { const e = doc.elemOf(k); if (e) { set.add(e); if (k[0] === 'w') walls.add(e.id); } } for (const o of doc.openings) if (walls.has(o.wall)) set.add(o); hidC = { doc, st: S.hst, set }; return hidC; };
  /* ẩn vĩnh viễn theo view: vp.hid = [khoá phần tử]; vp.reveal = soi phần tử ẩn (Reveal Hidden Elements) — logic thuần ở bim/viewdisplay.js */
  let permC = null; const permSet = () => { const vp = doc.viewProp(vkey()), h = vp.hid || [], key = h.join(',') + '|' + S.hst; if (permC && permC.doc === doc && permC.key === key) return permC.set; const set = new Set(), walls = new Set(); for (const k of h) { const e = doc.elemOf(k); if (e) { set.add(e); if (k[0] === 'w') walls.add(e.id); } } for (const o of doc.openings) if (walls.has(o.wall)) set.add(o); permC = { doc, key, set }; return set; };
  const hidOk = (e) => { const vp = doc.viewProp(vkey()); if (vp.hid && vp.hid.length && permSet().has(e)) return !!vp.reveal; if (!S.iso && !(S.hk && S.hk.length)) return true; const h = hidSet().set.has(e); return S.iso ? h : !h; };
  const ph = (e) => { if (e && e.sub === 'mass' && S.massOn === false) return false; const vp = doc.viewProp(vkey()); return doc.phaseOk(e, vp.phaseFilter, vp.phase) && hidOk(e); };
  const isSec = () => /^sec:/.test(S.view), curSec = () => (isSec() ? doc.section(+S.view.slice(4)) : null), isSheet = () => /^sheet:/.test(S.view), curSheet = () => (isSheet() ? doc.sheet(+S.view.slice(6)) : null), isSch = () => /^sch:/.test(S.view), curSch = () => (isSch() ? doc.schedule(+S.view.slice(4)) : null), isVec = () => isSec() || isSheet() || isSch();

  /* ===== chọn cạnh làm tham chiếu dim trong mặt cắt/mặt đứng (như Revit: rê chuột thấy cạnh sáng lên, bấm 2 cạnh song song, bấm vị trí đặt) ===== */
  function edgesOfItems(items) {
    const out = [], add = (a, b) => { const du = Math.abs(a[0] - b[0]), dz = Math.abs(a[1] - b[1]); if (du < 1e-6 && dz > 1) out.push({ o: 'v', a: [a[0], Math.min(a[1], b[1])], b: [a[0], Math.max(a[1], b[1])] }); else if (dz < 1e-6 && du > 1) out.push({ o: 'h', a: [Math.min(a[0], b[0]), a[1]], b: [Math.max(a[0], b[0]), a[1]] }); };
    for (const it of items) { if (it.k === 'poly') { const n = it.pts.length; for (let i = 0; i < (it.open ? n - 1 : n); i++) add(it.pts[i], it.pts[(i + 1) % n]); } else if (it.k === 'line' && !it.sd && it.lw !== 'grid') add(it.a, it.b); }
    return out;
  }
  function edgePick(edges, q, tol, o) {
    let best = null, bd = tol, bp = null;
    for (const g of edges) { if (o && g.o !== o) continue; const dx = g.b[0] - g.a[0], dz = g.b[1] - g.a[1], L2 = dx * dx + dz * dz, t = L2 ? Math.max(0, Math.min(1, ((q[0] - g.a[0]) * dx + (q[1] - g.a[1]) * dz) / L2)) : 0, pt = [g.a[0] + dx * t, g.a[1] + dz * t], d = Math.hypot(pt[0] - q[0], pt[1] - q[1]); if (d < bd) { bd = d; best = g; bp = pt; } }
    return best ? { o: best.o, val: best.o === 'h' ? best.a[1] : best.a[0], pt: bp, g: best } : null;
  }
  /* 2 cạnh song song + điểm đặt → dim (cạnh ngang 'h' → dim đứng 'v'; cạnh đứng → dim ngang) */
  function edgeDim(r1, r2, c) { return r1.o === 'h' ? { k: 'v', a: [r1.pt[0], r1.val], b: [r2.pt[0], r2.val], p: c[0] } : { k: 'h', a: [r1.val, r1.pt[1]], b: [r2.val, r2.pt[1]], p: c[1] }; }
  const DR = (typeof KMBim !== 'undefined' && KMBim.draw) || null;
  function sheetRender(fitIt) {
    const box = $('#vec'), sh = curSheet(); if (!sh || !DR) return; const r = DR.sheetSvg(doc, sh, { sel: S.vpSel });
    if (fitIt || !S.vv || S.vv.id !== S.view) S.vv = { id: S.view, x: -10, y: -10, w: r.W + 20, h: r.H + 20 };
    box.style.background = '#6b7078';
    box.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + S.vv.x.toFixed(2) + ' ' + S.vv.y.toFixed(2) + ' ' + S.vv.w.toFixed(2) + ' ' + S.vv.h.toFixed(2) + '" preserveAspectRatio="xMidYMid meet"><defs>' + r.defs + '</defs><rect x="0" y="0" width="' + r.W + '" height="' + r.H + '" fill="#fff"/>' + r.g + '</svg>';
  }
  const CSV = (rows) => rows.map((r) => r.map((c) => '"' + String(c === undefined ? '' : c).replace(/"/g, '""') + '"').join(';')).join('\r\n');
  function schedRender() {
    const box = $('#vec'), sc = curSch(); box.style.background = '#fff'; box.style.overflow = 'auto'; S.vv = null; if (!sc) { box.innerHTML = ''; return; }
    const d = doc.scheduleData(sc.cat), num = (v) => typeof v === 'number';
    box.innerHTML = '<div class="schw"><div class="schh"><b>' + esc(sc.name) + '</b><span class="sp"></span><button class="btn" data-schact="csv">Export CSV</button><button class="btn" data-schact="print">In</button><button class="btn" data-schact="del">Delete schedule</button></div><table class="sch"><thead><tr>' + d.cols.map((c) => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' + (d.rows.length ? d.rows.map((r) => '<tr>' + r.map((c) => '<td' + (num(c) ? ' class="n"' : '') + '>' + esc(c === undefined ? '' : String(c).replace('.', ',')) + '</td>').join('') + '</tr>').join('') : '<tr><td colspan="' + d.cols.length + '" class="emp">There are no objects of this kind yet.</td></tr>') + '</tbody>' + (d.tot && d.rows.length ? '<tfoot><tr>' + d.tot.map((c) => '<td class="n"><b>' + esc(String(c).replace('.', ',')) + '</b></td>').join('') + '</tr></tfoot>' : '') + '</table></div>';
  }
  function vecRender(fitIt) {
    if (isSch()) return schedRender();
    $('#vec').style.overflow = 'hidden';
    if (isSheet()) return sheetRender(fitIt);
    $('#vec').style.background = '#fff';
    const box = $('#vec'), sec = curSec(); if (!sec || !DR) return;
    const N = doc.viewProp(vkey()).scale || 100, sc = DR.render(doc, { kind: 'section', section: S.sdPrev ? Object.assign({}, sec, { dims: (sec.dims || []).concat([S.sdPrev]) }) : sec, flip: sec.flip }, { viewProp: doc.viewProp(vkey()), scale: N }), o = DR.toSvgGroup(sc, N);
    { const sn = []; for (const it of sc.items) { if (it.k === 'poly') for (const q of it.pts) sn.push(q); else if (it.k === 'line' && it.lw !== 'level' && it.lw !== 'grid' && !it.sd) { sn.push(it.a, it.b); } } S.secMap = { minU: sc.bounds.minU, maxV: sc.bounds.maxV, N, ed: edgesOfItems(sc.items) }; }
    if (fitIt || !S.vv || S.vv.id !== S.view) S.vv = { id: S.view, x: -12, y: -12, w: o.w + 24, h: o.h + 24 };
    S.vecSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + S.vv.x.toFixed(2) + ' ' + S.vv.y.toFixed(2) + ' ' + S.vv.w.toFixed(2) + ' ' + S.vv.h.toFixed(2) + '" preserveAspectRatio="xMidYMid meet"><defs>' + o.defs + '</defs><g>' + o.g + '</g>' + secCropFrame(o) + '<text x="0" y="' + (o.h + 8).toFixed(1) + '" font-size="4" font-family="Arial,sans-serif" font-weight="bold">' + esc(sec.name) + '</text><text x="0" y="' + (o.h + 12.5).toFixed(1) + '" font-size="2.6" font-family="Arial,sans-serif">Scale 1 : ' + N + '</text></svg>';
    box.innerHTML = S.vecSvg; secMarkSel(box);
    if (S.secMap && S.tool === 'dim') { const svg = box.querySelector('svg'), M = S.secMap, X = (u) => ((u - M.minU) / M.N).toFixed(2), Y = (z) => ((M.maxV - z) / M.N).toFixed(2), hl = (g, c) => '<line x1="' + X(g.a[0]) + '" y1="' + Y(g.a[1]) + '" x2="' + X(g.b[0]) + '" y2="' + Y(g.b[1]) + '" stroke="' + c + '" stroke-opacity=".55" stroke-width="1.4" pointer-events="none"/>'; let h = ''; if (S.sdHov) h += hl(S.sdHov, '#2f6bff'); if (S.sdr && S.sdr.sid === S.view) for (const q of S.sdr.pts) h += hl(q.g, '#2f6bff'); if (svg && h) svg.insertAdjacentHTML('beforeend', h); }
  }
  function vecSync() {
    const on = isVec(), box = $('#vec'); box.hidden = !on; for (const id of ['#gl', '#planSvg', '#bubbles', '#dimSvg']) $(id).style.visibility = on ? 'hidden' : '';
    if (on) { S.esel = null; S.sel = []; if (!isSheet()) S.vpSel = null; vecRender(false); } else $('#vec').style.overflow = 'hidden';
  }

  /* ===== Section: chọn đối tượng, Crop Region ===== */
  const secSelKeys = () => { const k = new Set(); for (const id of S.sel || []) k.add('w' + id); if (S.esel) k.add(S.esel); for (const q of S.es || []) k.add(q); return k; };
  function secMarkSel(box) { const ks = secSelKeys(); if (!ks.size) return; for (const el of box.querySelectorAll('[data-src]')) if (ks.has(el.dataset.src)) el.classList.add('esel'); }
  function secCropFrame(o) {
    const vp = doc.viewProp(vkey()); if (vp.cropOn === false || vp.cropShow === false) return ''; const w = o.w, h = o.h, hs = 2.2, f = (n) => n.toFixed(2);
    const hd = (k, x, y, cur) => '<rect data-crop="' + k + '" x="' + f(x - hs / 2) + '" y="' + f(y - hs / 2) + '" width="' + hs + '" height="' + hs + '" style="cursor:' + cur + '" fill="#fff" stroke="#3f66c8" stroke-width=".3"/>';
    return '<g class="crop-g"><rect x="0" y="0" width="' + f(w) + '" height="' + f(h) + '" fill="none" stroke="#000" stroke-width=".12" stroke-dasharray="none" pointer-events="none"/>' + hd('l', 0, h / 2, 'ew-resize') + hd('r', w, h / 2, 'ew-resize') + hd('t', w / 2, 0, 'ns-resize') + hd('b', w / 2, h, 'ns-resize') + '</g>';
  }
  function secPickEl(key, add) {
    if (!key) return; if (key[0] === 'w') { const id = +key.slice(1); if (!doc.wall(id)) return; setSel(add ? (S.sel.includes(id) ? S.sel.filter((q) => q !== id) : S.sel.concat([id])) : [id]); }
    else { if (!elemOf(key)) return; setE(key); }
    vecRender(false);
  }
  document.addEventListener('keydown', (e) => { /* Tab: chọn lần lượt các đối tượng chồng nhau tại vị trí con trỏ trong section (như Revit) */
    if (e.key !== 'Tab' || !isSec() || S.tool !== 'select' || e.target.closest('input,textarea,select') || !S.vecPt) return; e.preventDefault();
    const els = document.elementsFromPoint(S.vecPt[0], S.vecPt[1]).filter((q) => q.dataset && q.dataset.src), keys = []; for (const q of els) if (!keys.includes(q.dataset.src)) keys.push(q.dataset.src); if (!keys.length) return;
    const cur = secSelKeys(), i = keys.findIndex((k) => cur.has(k)), nx = keys[(i + (e.shiftKey ? keys.length - 1 : 1) + (i < 0 ? 0 : 0)) % keys.length]; secPickEl(i < 0 ? keys[0] : nx, false); toast('Selected ' + (i < 0 ? keys[0] : nx) + (keys.length > 1 ? ' (Tab: next of ' + keys.length + ')' : ''), 'ok');
  });
  (function vecEvents() {
    const box = $('#vec'); let pan = null;
    const svg = () => box.querySelector('svg'), vb = () => S.vv, apply = () => { const s = svg(); if (s && S.vv) s.setAttribute('viewBox', S.vv.x + ' ' + S.vv.y + ' ' + S.vv.w + ' ' + S.vv.h); };
    const toDoc = (e) => { const s = svg(), r = s.getBoundingClientRect(), v = vb(), k = Math.min(r.width / v.w, r.height / v.h), ox = (r.width - v.w * k) / 2, oy = (r.height - v.h * k) / 2; return { k, x: v.x + (e.clientX - r.left - ox) / k, y: v.y + (e.clientY - r.top - oy) / k }; };
    box.addEventListener('dblclick', (e) => { const x = e.target.closest('[data-sdim]'); if (!x || !isSec()) return; const sc2 = curSec(), id = +x.dataset.sdim, dd = (sc2.dims || []).find((q) => q.id === id); if (!dd) return; const t = window.prompt('Replace the dimension text (empty = measured value):', dd.txt || ''); if (t === null) return; commit(() => doc.setViewDim('sec', sc2.id, id, { txt: t })); vecRender(false); });
    box.addEventListener('wheel', (e) => { if (!S.vv) return; e.preventDefault(); const p = toDoc(e), f = e.deltaY < 0 ? 0.85 : 1 / 0.85; S.vv.x = p.x - (p.x - S.vv.x) * f; S.vv.y = p.y - (p.y - S.vv.y) * f; S.vv.w *= f; S.vv.h *= f; apply(); }, { passive: false });
    const secUZ = (e) => { const p = toDoc(e), M = S.secMap; return [M.minU + p.x * M.N, M.maxV - p.y * M.N]; };
    let drag = null, sdrag = null;
    box.addEventListener('pointerdown', (e) => {
      if (!S.vv || e.button !== 0 && e.button !== 1) return;
      if (isSec() && S.secMap && e.button === 0) {
        const ch = e.target.closest('[data-crop]'); if (ch) { const k = ch.dataset.crop, vp0 = doc.viewProp(vkey()), ci = Object.assign({ l: 0, r: 0, t: 0, b: 0 }, vp0.cropIns), p0 = toDoc(e), N = vp0.scale || 100; let pushed = false; box.setPointerCapture(e.pointerId); e.preventDefault();
          const mv = (ev) => { const p = toDoc(ev), dx = p.x - p0.x, dy = p.y - p0.y, n = Object.assign({}, ci); if (k === 'l') n.l = ci.l + dx * N; else if (k === 'r') n.r = ci.r - dx * N; else if (k === 't') n.t = ci.t + dy * N; else n.b = ci.b - dy * N; const bb = S.secMap; if (!pushed) { if (Math.hypot(dx, dy) < 0.2) return; pushed = true; S.undo.push(snapshot()); S.redo = []; } doc.setViewProp(vkey(), { cropIns: n, cropOn: true }); const w0 = S.vv.x, h0 = S.vv.y; vecRender(false); if (k === 'l') S.vv.x = w0 - (n.l - (S.cropLast ? S.cropLast.l : ci.l)) / N; if (k === 't') S.vv.y = h0 - (n.t - (S.cropLast ? S.cropLast.t : ci.t)) / N; S.cropLast = n; apply(); void bb; };
          const up = () => { box.removeEventListener('pointermove', mv); box.removeEventListener('pointerup', up); S.cropLast = null; if (pushed) { changed(); renderProps(); } }; S.cropLast = null; box.addEventListener('pointermove', mv); box.addEventListener('pointerup', up); return; }
        if (S.tool === 'select') { const el = e.target.closest('[data-src]'); if (el && !e.target.closest('[data-sdim]')) { secPickEl(el.dataset.src, e.shiftKey || e.ctrlKey); return; } if (!e.target.closest('[data-sdim]') && (S.sel.length || S.esel || (S.es || []).length || S.sdsel)) { S.sel = []; S.esel = null; S.es = []; S.sdsel = null; renderAll(); vecRender(false); } }
        const sd = e.target.closest('[data-sdim]'); if (sd && S.tool !== 'dim') { S.sdsel = +sd.dataset.sdim; const dd = (curSec().dims || []).find((q) => q.id === S.sdsel); if (dd) { sdrag = { id: dd.id, p0: dd.p, moved: false }; box.setPointerCapture(e.pointerId); } vecRender(false); return; }
        if (S.tool === 'dim') {
          e.preventDefault(); const q = secUZ(e), M = S.secMap, r = S.sdr = S.sdr && S.sdr.sid === S.view ? S.sdr : { sid: S.view, pts: [] };
          if (r.pts.length < 2) { const h = edgePick(M.ed, q, 9 / toDoc(e).k * M.N, r.pts[0] && r.pts[0].o); if (!h) { toast(r.pts.length ? 'Dimension: pick an edge parallel to the first one.' : 'Dimension: hover over an edge and click to pick it.', 'err'); return; } r.pts.push(h); toast(r.pts.length === 1 ? 'Dimension: pick a second, parallel edge.' : 'Dimension: click where to place the dimension line.'); S.sdHov = null; vecRender(false); return; }
          const dm = edgeDim(r.pts[0], r.pts[1], q); S.sdr = null; S.sdPrev = null; S.sdHov = null; const sec = curSec(); let nd = null; commit(() => { nd = doc.addSectionDim(sec.id, dm); }); toast(nd ? 'Dimension placed.' : 'The two edges coincide.', nd ? undefined : 'err'); vecRender(false); return;
        }
      }
      if (isSheet() && e.button === 0 && S.tool === 'select') {
        const el = e.target.closest('[data-vp]'), id = el ? +el.dataset.vp : null; if (id !== S.vpSel) { S.vpSel = id; sheetRender(false); renderProps(); }
        if (el) { const vp = curSheet().views.find((v) => v.id === id), p = toDoc(e); drag = { id, ox: vp.x, oy: vp.y, sx: p.x, sy: p.y, nx: vp.x, ny: vp.y, moved: false }; box.setPointerCapture(e.pointerId); return; }
      }
      pan = { x: e.clientX, y: e.clientY, v: Object.assign({}, S.vv), k: toDoc(e).k }; box.classList.add('pan'); box.setPointerCapture(e.pointerId); });
    box.addEventListener('pointermove', (e) => { S.vecPt = [e.clientX, e.clientY]; if (isSec() && S.secMap && S.tool === 'dim' && !pan) { const q = secUZ(e), M = S.secMap, r = S.sdr && S.sdr.sid === S.view ? S.sdr : null, n = r ? r.pts.length : 0; if (n < 2) { const h = edgePick(M.ed, q, 9 / toDoc(e).k * M.N, n ? r.pts[0].o : undefined); S.sdHov = h ? h.g : null; S.sdPrev = n === 1 && h && h.val !== r.pts[0].val ? Object.assign({ id: 0 }, edgeDim(r.pts[0], h, q)) : null; if (S.sdPrev) S.sdPrev.p = S.sdPrev.k === 'v' ? Math.min(S.sdPrev.a[0], S.sdPrev.b[0]) - 600 : Math.min(S.sdPrev.a[1], S.sdPrev.b[1]) - 600; } else { S.sdHov = null; S.sdPrev = Object.assign({ id: 0 }, edgeDim(r.pts[0], r.pts[1], q)); } vecRender(false); return; } if (sdrag && isSec() && S.secMap) { const sc2 = curSec(), dd = (sc2.dims || []).find((q) => q.id === sdrag.id), pp = toDoc(e), M = S.secMap; if (dd) { dd.p = dd.k === 'v' ? M.minU + pp.x * M.N : M.maxV - pp.y * M.N; sdrag.moved = true; vecRender(false); } return; } if (drag) { const p = toDoc(e); drag.nx = Math.round((drag.ox + p.x - drag.sx) * 2) / 2; drag.ny = Math.round((drag.oy + p.y - drag.sy) * 2) / 2; drag.moved = true; const g = box.querySelector('[data-vp="' + drag.id + '"]'); if (g) g.setAttribute('transform', 'translate(' + drag.nx + ',' + drag.ny + ')'); return; } if (!pan) return; S.vv.x = pan.v.x - (e.clientX - pan.x) / pan.k; S.vv.y = pan.v.y - (e.clientY - pan.y) / pan.k; apply(); });
    box.addEventListener('pointerup', () => { if (sdrag) { const g = sdrag; sdrag = null; const sc2 = curSec(), dd = sc2 && (sc2.dims || []).find((q) => q.id === g.id); if (dd && g.moved) { const np = dd.p; dd.p = g.p0; commit(() => doc.setViewDim('sec', sc2.id, g.id, { p: np })); } vecRender(false); return; } if (drag) { const d = drag; drag = null; if (d.moved) commit(() => doc.setViewport(curSheet().id, d.id, { x: d.nx, y: d.ny })); return; } pan = null; box.classList.remove('pan'); });
  })();
  /* ---------- tab view (kiểu Revit): mỗi view mở là một tab, nhớ camera ---------- */
  S.tabs = []; S.tab = 0;
  const tabKeyEq = (t, v, lv, cp) => t.view === v && (v !== 'plan' || (t.lv === lv && !!t.cp === !!cp));
  const viewOk = (v) => !((/^sec:/.test(v) && !doc.section(+v.slice(4))) || (/^sheet:/.test(v) && !doc.sheet(+v.slice(6))) || (/^sch:/.test(v) && !doc.schedule(+v.slice(4))));
  function tabSave() { const t = S.tabs[S.tab]; if (!t || t.view !== S.view) return; t.cam = Object.assign({}, V); t.vv = S.vv ? Object.assign({}, S.vv) : null; if (S.view === 'plan') t.lv = S.planLevel; }
  function pruneTabs() {
    const act = S.tabs[S.tab]; if (act && act.view === S.view && S.view === 'plan') act.lv = S.planLevel;
    const seen = [], list = (act ? [act] : []).concat(S.tabs.filter((t) => t !== act));
    for (const t of list) { if (!viewOk(t.view)) continue; if (!doc.levels.some((l) => l.id === t.lv)) t.lv = doc.levels[0].id; if (seen.some((q) => tabKeyEq(q, t.view, t.lv, t.cp))) continue; seen.push(t); }
    S.tabs = S.tabs.filter((t) => seen.includes(t)); let i = S.tabs.findIndex((t) => tabKeyEq(t, S.view, S.planLevel, S.cpv));
    if (i < 0) { S.tabs.push({ view: S.view, lv: S.planLevel, cam: null, vv: null }); i = S.tabs.length - 1; } S.tab = i;
  }
  function tabLabel(t) { const base = VIEWS[t.view] || t.view; if (t.view === '3d') { const n = doc.viewProp('3d').name; return n || base; } if (t.view !== 'plan') return base; const l = doc.levels.find((q) => q.id === t.lv); return l ? l.name + (t.cp ? ' (ceiling)' : '') : base; } /* tên tab = tên trong Project Browser */
  function pinPlanTab() { /* tab Mặt bằng luôn là tab đầu tiên và không đóng được */
    /* mỗi view có tab riêng (mỗi Level một tab mặt bằng); không ghim, chỉ đảm bảo luôn còn ít nhất một tab */
    if (!S.tabs.length) { S.tabs = [{ view: S.view || 'plan', lv: S.planLevel || doc.levels[0].id, cam: null, vv: null }]; S.tab = 0; }
  }
  function renderTabs() {
    const el = $('#vtabs'); if (!el) return; pinPlanTab();
    el.innerHTML = S.tabs.map((t, i) => '<div class="vt' + (i === S.tab ? ' on' : '') + '" data-vt="' + i + '" title="' + esc(tabLabel(t)) + '"><span class="vtl">' + esc(tabLabel(t)) + '</span>' + '<span class="vtx" data-vtx="' + i + '" title="Close tab">×</span>' + '</div>').join('');
    const on = el.querySelector('.vt.on'); if (on && on.scrollIntoView) { const l = on.offsetLeft, r = l + on.offsetWidth; if (l < el.scrollLeft) el.scrollLeft = l; else if (r > el.scrollLeft + el.clientWidth) el.scrollLeft = r - el.clientWidth; }
  }
  function closeTab(i) {
    if (S.tabs.length <= 1) return toast('At least one view must stay open.', 'err'); tabSave(); const wasAct = i === S.tab, t = S.tabs[i]; S.tabs.splice(i, 1);
    if (!wasAct) { S.tab = S.tabs.indexOf(S.tabs.find((q) => q.view === S.view && (S.view !== 'plan' || q.lv === S.planLevel))); renderTabs(); return; }
    const n = S.tabs[Math.min(i, S.tabs.length - 1)]; S.tab = -1; setView(n.view, false, n.view === 'plan' ? n.lv : 0);
  }
  function setView(v, noFit, lv, cp) {
    if (!viewOk(v)) v = 'plan'; const lvl = lv || S.planLevel; cp = v === 'plan' && (cp === undefined ? !!(S.view === 'plan' && S.cpv) : !!cp); tabSave(); const same = S.view === v && (v !== 'plan' || (S.planLevel === lvl && !!S.cpv === cp)) && S.tabs[S.tab] && S.tabs[S.tab].view === v;
    let idx = S.tabs.findIndex((t) => tabKeyEq(t, v, lvl, cp)), fresh = false; if (idx < 0) { S.tabs.push({ view: v, lv: lvl, cp, cam: null, vv: null }); idx = S.tabs.length - 1; fresh = true; }
    S.tab = idx; const t = S.tabs[idx]; S.view = v; S.cpv = cp; if (lv) S.planLevel = lv; else if (v === 'plan' && !fresh) S.planLevel = t.lv;
    if (!fresh && !same && t.cam) { Object.assign(V, t.cam); S.vv = t.vv; noFit = true; }
    if (v === '3d' && !t.fit3) { t.fit3 = 1; noFit = false; } /* lần đầu mở tab 3D: khung nhìn ôm cả khối hộp scope */
    vecSync(); if (!noFit) fit(); rebuild(); syncView(); renderBrowser(); renderProps(); renderTabs(); redraw();
  }

  /* ---------- dựng khối tường ---------- */
  function disposeGroup(g) { for (const c of g.children.slice()) { g.remove(c); c.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } }
  function prism(poly, hMm, color, opts) {
    const sh = new T.Shape(poly.map((p) => new T.Vector2(p[0] * MM, p[1] * MM))), geo = new T.ExtrudeGeometry(sh, { depth: hMm * MM, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
    const litH = S.view === '3d' && styleOf() === 'hidden' && !S.wire && gdoD().castShadows && !(opts && opts.transparent), mat = litH ? new T.MeshLambertMaterial({ color: 0xffffff }) : (toonStyle() && !(opts && opts.transparent)) ? toonMat({ color: S.bw ? 0xffffff : color }) : S.bw && !(S.view === '3d' && styleOf() === 'consistent') ? new T.MeshBasicMaterial(Object.assign({ color: (opts && opts.transparent) ? 0xb8b8b8 : 0xffffff, wireframe: false }, S.wire ? { colorWrite: false, depthWrite: false } : {}, opts || {})) : new T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.92, metalness: 0, wireframe: false }, S.wire ? { colorWrite: false, depthWrite: false } : {}, opts || {}));
    return { geo, mesh: new T.Mesh(geo, mat) };
  }
  /* ---------- lưới trục: đường nét đứt + bong bóng tên ở hai đầu ---------- */
  let bubs = [];
  /* mặt phẳng Level trong 3D: trong suốt; chỉ khi chọn vào mặt phẳng mới hiện xanh, giới hạn theo scope box của Level (kéo cạnh scope box để dài ra / co lại) */
  function rebuildLevelPlanes() {
    disposeGroup(levelGroup); if (S.view !== '3d' || !vis('levels')) return;
    for (const l of doc.levels) {
      const r = doc.levelRect(l.id), m = new T.Mesh(new T.PlaneGeometry((r[2] - r[0]) * MM, (r[3] - r[1]) * MM), new T.MeshBasicMaterial({ color: 0x7f9fe6, opacity: 0.5, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.rotation.x = -Math.PI / 2; m.position.set((r[0] + r[2]) / 2 * MM, l.elev * MM + 0.002, -(r[1] + r[3]) / 2 * MM); m.visible = S.lsel === l.id; m.userData.lvl = l.id; m.renderOrder = 4; levelGroup.add(m);
    }
  }
  /* Level trong 3D: với mỗi Level chỉ hiện 2 cạnh XA camera của khung (2 cạnh gần camera ẩn), nét đứt, đầu mỗi nét có "đầu Level" (tên + cốt). Bấm nét hoặc đầu Level → hiện mặt phẳng Level */
  function level3dEdges(l) {
    placeCamera(); const r = doc.levelRect(l.id), c = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]], cp = cam.position, cx = cp.x / MM, cy = -cp.z / MM, out = [];
    const es = c.map((a, i) => { const b = c[(i + 1) % 4], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return { a, b, d: Math.hypot(m[0] - cx, m[1] - cy) }; }).sort((x, y) => y.d - x.d).slice(0, 2);
    const far = es[0].a === es[1].b ? es[0].a : es[1].a === es[0].b ? es[0].b : null;
    for (const e of es) { /* đầu Level ở mút ngoài (không phải góc chung phía xa) */ const end = far && Math.hypot(e.a[0] - far[0], e.a[1] - far[1]) < 1 ? e.b : e.a, oth = end === e.a ? e.b : e.a; out.push({ a: oth, b: end, p0: proj3(oth[0], oth[1], l.elev), p1: proj3(end[0], end[1], l.elev) }); }
    return out;
  }
  /* chọn nhiều Level (3D): S.lsx = danh sách, S.lsel = Level chính; chỉ có hiệu lực khi S.lsel nằm trong S.lsx */
  function lvOn(id) { return S.lsel === id || (!!S.lsel && S.lsx.includes(S.lsel) && S.lsx.includes(id)); }
  const lvMulti = () => (S.lsel && S.lsx.includes(S.lsel) && S.lsx.length > 1 ? S.lsx.slice() : null);
  function boxLevels(r, window_) {
    if (S.view !== '3d' || !vis('levels')) return []; const out = [];
    for (const l of doc.levels) { const ed = level3dEdges(l); if (!ed.length) continue; const inR = (q) => q[0] >= r[0] && q[0] <= r[2] && q[1] >= r[1] && q[1] <= r[3];
      if (window_ ? ed.every((e) => inR(e.p0) && inR(e.p1)) : ed.some((e) => segHitsRect(e.p0, e.p1, r))) out.push(l.id); }
    return out;
  }
  /* hộp scope ôm khít công trình (nét chấm xanh lá, như Revit): các Level nằm gọn trong hộp này */
  function levelLines3d() {
    let h = ''; for (const l of doc.levels) {
      const on = lvOn(l.id); h += '<g class="lv lv3' + (on ? ' sel' : '') + '" data-lvl="' + l.id + '">';
      for (const e of level3dEdges(l)) { const [x0, y0] = e.p0, [x1, y1] = e.p1, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
        h += '<line x1="' + x0.toFixed(1) + '" y1="' + y0.toFixed(1) + '" x2="' + x1.toFixed(1) + '" y2="' + y1.toFixed(1) + '"/><g class="lhd"><line class="lh" x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + (x1 + ux * 26).toFixed(1) + '" y2="' + (y1 + uy * 26).toFixed(1) + '" style="stroke-dasharray:none"/><path d="M' + (x1 + ux * 26).toFixed(1) + ' ' + (y1 + uy * 26).toFixed(1) + 'l' + (-uy * 5 + ux * 5).toFixed(1) + ' ' + (ux * 5 + uy * 5).toFixed(1) + 'l' + (-uy * -10).toFixed(1) + ' ' + (ux * -10).toFixed(1) + 'z"/><text x="' + (x1 + ux * 34).toFixed(1) + '" y="' + (y1 + uy * 34 + 4).toFixed(1) + '" text-anchor="' + (ux >= 0 ? 'start' : 'end') + '">' + esc(l.name) + '  ' + (l.elev >= 0 ? '+' : '-') + (Math.abs(l.elev) / 1000).toFixed(3) + '</text></g>'; }
      h += '</g>'; }
    return h;
  }
  function pickShaft3d(e) { /* Shaft ẩn khi không chọn: bấm vào mép lỗ trên bề mặt vật bị cắt (sàn/mái) để chọn */
    if (S.view !== '3d' || !vis('shafts')) return null; const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = 7; placeCamera();
    const dseg = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
    for (const f of doc.floors) { const hs = doc.holeObjs(f).filter((o) => !o.floor && doc.shaft(o.id) && !doc.shaft(o.id).floor); if (!hs.length) continue; const z1 = doc.floorZ(f).z1, rr = f.sub === 'roof' ? (f.form === 'fp' ? (q) => doc.roofHeightAt(f, q[0], q[1]) : (doc.roofRise(f) ? (q) => doc.roofRise(f)(q[0], q[1]) : () => 0)) : () => 0;
      for (const o of hs) { const n = o.pts.length, P = o.pts.map((q) => proj3(q[0], q[1], z1 + rr(q))); for (let i = 0; i < n; i++) { const d = dseg(P[i], P[(i + 1) % n]); if (d < bd) { bd = d; best = 'g' + o.id; } } } }
    return best;
  }
  function pickLevelLine3d(e) { /* bấm gần nét Level (≤7px) hoặc đầu Level */
    if (S.view !== '3d' || !vis('levels')) return 0; const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = 0, bd = 7;
    for (const l of doc.levels) for (const ed of level3dEdges(l)) { const [x0, y0] = ed.p0, [x1, y1] = ed.p1, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, ex = x1 + ux * 90, ey = y1 + uy * 90, ddx = ex - x0, ddy = ey - y0, L2 = ddx * ddx + ddy * ddy || 1, u = Math.max(0, Math.min(1, ((x - x0) * ddx + (y - y0) * ddy) / L2)), d = Math.hypot(x - (x0 + ddx * u), y - (y0 + ddy * u)); if (d < bd) { bd = d; best = l.id; } }
    return best;
  }
  function pickLevel3d(e) { if (S.view !== '3d') return 0; placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); const h = raycaster.intersectObjects(levelGroup.children, false)[0]; return h ? h.object.userData.lvl : 0; }
  function selectLevel3d(id) { const sc = doc.levelScope(id, true); S.esel = null; S.sel = []; S.gsel = null; S.dsel = null; S.mgs = null; S.lsel = id; S.scse = -1; S.scsel = sc ? sc.id : null; rebuild(); renderAll(); }
  function rebuildScopes() { /* hộp phạm vi hiện trong 3D bằng khung nét đứt xanh lá */
    disposeGroup(scopeGroup);
    for (const sb of doc.scopes) {
      if (!doc.scopeVisible(sb.id, '3d') && S.scsel !== sb.id) continue; const x0 = sb.x0 * MM, x1 = sb.x1 * MM, z0 = -sb.y1 * MM, z1 = -sb.y0 * MM, yb = (sb.z0 || 0) * MM, y1 = ((sb.z0 || 0) + sb.h) * MM, c = [[x0, yb, z1], [x1, yb, z1], [x1, yb, z0], [x0, yb, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], ed = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]], pts = [];
      for (const [a, b] of ed) pts.push(new T.Vector3(...c[a]), new T.Vector3(...c[b]));
      const ln = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineDashedMaterial({ color: 0x003bbd, dashSize: 0.12, gapSize: 0.22, clippingPlanes: [] })); ln.computeLineDistances(); ln.userData.scopeLn = 1; ln.material.visible = false; scopeGroup.add(ln);
      /* chỉ CẠNH được rê/chọn mới sáng (như Revit) — không tô cả hộp */
      const edL = (k, lvl) => { if (k < 0 || k > 11) return; const [a, b] = ed[k], hl = new T.LineSegments(new T.BufferGeometry().setFromPoints([new T.Vector3(...c[a]), new T.Vector3(...c[b])]), new T.LineBasicMaterial({ visible: false })); hl.userData.hl = lvl; scopeGroup.add(hl); };
      if (S.scsel === sb.id && S.scse >= 0) edL(S.scse, 1);
      if (S.hoverS === sb.id && S.hoverSE >= 0 && S.hoverSE !== (S.scsel === sb.id ? S.scse : -2)) edL(S.hoverSE, 2);
    }
  }
  function rebuildGrids() {
    rebuildScopes();
    disposeGroup(gridsGroup); for (const b of bubs) b.el.remove(); bubs = []; const host = $('#bubbles');
    if (vis('grids')) for (const g of doc.grids) {
      const on = S.gsel === g.id, pts = doc.gridPoints(g).map((q) => new T.Vector3(q[0] * MM, 0.004, -q[1] * MM)), ln = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineDashedMaterial({ color: on ? 0x6aa6ff : 0xe0566e, dashSize: 0.5, gapSize: 0.12 }));
      ln.computeLineDistances(); ln.userData.gid = g.id; ln.userData.on = on; gridsGroup.add(ln);
      [['a', g.bub[0]], ['b', g.bub[1]]].forEach(([end, vis]) => { if (!vis) return; const el = document.createElement('div'); el.className = 'bub' + (on ? ' on' : ''); el.textContent = g.name; el.dataset.gid = g.id; host.appendChild(el); bubs.push({ el, g, end }); });
    }
  }
  function updateBubbles() {
    for (const b of bubs) {
      const pts = doc.gridPoints(b.g), P = b.end === 'a' ? pts[0] : pts[pts.length - 1], Q = b.end === 'a' ? pts[1] : pts[pts.length - 2], sp = proj3(P[0], P[1], 0), sq = proj3(Q[0], Q[1], 0);
      let dx = sp[0] - sq[0], dy = sp[1] - sq[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
      const off = (S.ann ? S.ann.bub : 22) * 0.75; b.el.style.left = sp[0] + dx * off + 'px'; b.el.style.top = sp[1] + dy * off + 'px';
      { const cr = S.view === 'plan' ? doc.crop(S.planLevel) : null; b.el.style.display = cr && cr.on && cr.annot && !doc.inRect(doc.annotRect(S.planLevel), P) ? 'none' : ''; }
    }
  }
  function hitGrid(e) { // chọn lưới trục bằng cách bấm gần đường (≤7px)
    placeCamera(); const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = 7;
    for (const g of doc.grids) { const pts = doc.gridPoints(g).map((q) => proj3(q[0], q[1], 0)); for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)), d = Math.hypot(x - (a[0] + dx * u), y - (a[1] + dy * u)); if (d < bd) { bd = d; best = g.id; } } }
    return best;
  }
  /* ---------- rê chuột vào vật thể: sáng các cạnh để báo đang trỏ vào vật thể đó ---------- */
  const HOVER_EDGE = 0x5b86f0, HOVER_GRID = 0x22c7ff;

  /* ===== HALO: cách tô sáng thống nhất cho mọi đường (rê chuột / chọn) =====
     nét gốc giữ nguyên màu; thêm một nét xanh trong suốt, dày gấp 3, vẽ đè lên; hết rê/chọn thì mất */
  const haloEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); haloEl.id = 'haloSvg'; $('#planSvg').after(haloEl);
  let haloLast = '';
  /* 3D: nút Line Weights bật (S.thin = false) → nét cạnh dày ~2 px (vẽ thêm 2 bản dịch ≤1 px theo màn hình; Thin Lines → 1 px như cũ) */
  function thickEdges3d() {
    if (navMove) return;
    const d = gdoD(), thick = S.view === '3d' && !S.thin, sk = d.sketch.on, on = thick || sk, [, h] = size(); if (!on && !wallsGroup.userData.thk) { applyFog(d); return; } wallsGroup.userData.thk = on;
    const wpp = 2 * V.dist * Math.tan((persp.fov * Math.PI / 180) / 2) / Math.max(1, h), b = camBasis(), amt = d.sketch.jitterPx * wpp, ext = d.sketch.extPx * wpp; let n = 0;
    for (const c of wallsGroup.children.slice()) {
      if (!c.isLineSegments || c.userData.clone || (!c.userData.ekey && c.userData.wid === undefined)) continue; n++;
      if (!c.userData.cl) { if (!on) continue; c.userData.cl = [0, 1, 2, 3].map(() => { const q = new T.LineSegments(c.geometry, c.material); q.userData.clone = 1; q.raycast = () => {}; wallsGroup.add(q); return q; }); }
      const j = (k) => (((n * 7919 + k * 104729) % 1000) / 1000 - 0.5) * 2; /* lệch giả ngẫu nhiên cố định theo từng đối tượng */
      c.userData.cl.forEach((q, i) => {
        q.visible = c.visible && (i < 2 ? thick : sk); q.rotation.copy(c.rotation); q.scale.copy(c.scale); q.position.copy(c.position);
        if (i < 2) q.position.addScaledVector(i ? b.u : b.r, wpp * 0.9); else { if (sk) q.geometry = sketchGeo(c, ext); q.position.addScaledVector(b.r, j(i) * amt).addScaledVector(b.u, j(i + 5) * amt); }
      });
    }
    applyFog(d);
  }
  /* Sketchy Lines · Extension: mỗi đoạn thẳng được kéo dài quá hai đầu một đoạn ngẫu nhiên cố định (≈ 0,4–1,3 × Extension px) */
  const hash01 = (k) => ((Math.imul(k + 1, 2654435761) >>> 0) % 1000) / 1000;
  function sketchGeo(c, e) {
    const src = c.geometry, sc = Math.max(1e-6, Math.abs(c.scale.x)), eo = e / sc; if (eo < 1e-7 || src.index || !src.attributes.position) return src;
    const u = c.userData, cur = u.skg; if (cur && cur.src === src && Math.abs(cur.e - eo) <= cur.e * 0.2) return cur.geo;
    const P = src.attributes.position.array, n = P.length / 3, out = new Float32Array(P.length);
    for (let i = 0; i + 1 < n; i += 2) {
      const o = i * 3, dx = P[o + 3] - P[o], dy = P[o + 4] - P[o + 1], dz = P[o + 5] - P[o + 2], L = Math.hypot(dx, dy, dz) || 1, e1 = eo * (0.4 + 0.9 * hash01(i)) / L, e2 = eo * (0.4 + 0.9 * hash01(i + 7777)) / L;
      out[o] = P[o] - dx * e1; out[o + 1] = P[o + 1] - dy * e1; out[o + 2] = P[o + 2] - dz * e1; out[o + 3] = P[o + 3] + dx * e2; out[o + 4] = P[o + 4] + dy * e2; out[o + 5] = P[o + 5] + dz * e2;
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(out, 3)); if (cur && cur.geo !== src) cur.geo.dispose(); u.skg = { src, e: eo, geo }; return geo;
  }
  /* Depth Cueing: sương mù cùng màu nền, bắt đầu / kết thúc theo % chiều sâu mô hình trước camera; Fade Limit = mức nét còn lại ở xa nhất */
  function applyFog(d) {
    const f = d.fog; if (!f.on) { if (scene.fog) scene.fog = null; return; }
    const col = new T.Color(d.fogColor); if (!scene.fog || !scene.fog.isFog) scene.fog = new T.Fog(col, f.near, f.far); scene.fog.color.copy(col); scene.fog.near = f.near; scene.fog.far = f.far;
  }
  /* Silhouettes: viền đen ngoài cùng của vật thể (khối vỏ đảo mặt, đẩy ra theo pháp tuyến đã làm mượt, độ dày cố định theo pixel) */
  let silMat = null;
  function silShader() {
    if (silMat) return silMat;
    silMat = new T.ShaderMaterial({ side: T.BackSide, uniforms: { uPx: { value: 1 }, uVp: { value: new T.Vector2(1, 1) }, uCol: { value: new T.Color(0x000000) } },
      vertexShader: 'attribute vec3 snorm; uniform float uPx; uniform vec2 uVp; void main(){ vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vec2 nn = (projectionMatrix * vec4(normalize(normalMatrix * snorm), 0.0)).xy; float L = length(nn); if (L > 1e-6) nn /= L; p.xy += nn * uPx * 2.0 / uVp * p.w; gl_Position = p; }',
      fragmentShader: 'uniform vec3 uCol; void main(){ gl_FragColor = vec4(uCol, 1.0); }' });
    return silMat;
  }
  function smoothNormals(geo) {
    if (geo.userData.snorm) return geo.userData.snorm; const P = geo.attributes.position, N = geo.attributes.normal; if (!P || !N) return null;
    const mp = new Map(), key = (i) => Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4);
    for (let i = 0; i < P.count; i++) { const k = key(i); let a = mp.get(k); if (!a) { a = [0, 0, 0]; mp.set(k, a); } a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); }
    const out = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const a = mp.get(key(i)), L = Math.hypot(a[0], a[1], a[2]) || 1; out[i * 3] = a[0] / L; out[i * 3 + 1] = a[1] / L; out[i * 3 + 2] = a[2] / L; }
    const at = new T.BufferAttribute(out, 3); geo.userData.snorm = at; return at;
  }
  function applySilhouettes() {
    const d = gdoLast; if (!d || d.silPx <= 0 || S.view !== '3d') return;
    for (const c of wallsGroup.children.slice()) {
      if (!c.isMesh || !c.geometry || c.userData.sil || c.userData.clone || !c.material || c.material.colorWrite === false || c.material.transparent) continue; /* vật thể trong suốt: không viền (vỏ đen sẽ lộ qua mặt kính) */
      const sn = smoothNormals(c.geometry); if (!sn) continue; c.geometry.setAttribute('snorm', sn);
      const hl = new T.Mesh(c.geometry, silShader()); hl.userData.sil = 1; hl.raycast = () => {}; hl.castShadow = false; hl.receiveShadow = false; c.add(hl);
    }
  }
  function silUniforms() { if (!silMat) return; const [w, h] = size(); silMat.uniforms.uVp.value.set(w, h); silMat.uniforms.uPx.value = gdoLast ? gdoLast.silPx : 0; }
  function updateHalo() {
    if (navMove) return;
    const [w, h] = size(); let d = ''; const A = new T.Vector3(), B = new T.Vector3(), pr = (v) => { v.project(cam); return v.z > 1 || v.z < -1 ? null : [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
    /* 3D: halo chỉ vẽ phần cạnh nhìn thấy (cạnh nằm sau mặt tường / khối khác bị che thì không vẽ): bắn tia từ camera tới 6 điểm giữa của mỗi đoạn */
    const rc = new T.Raycaster(), dir = new T.Vector3(), O = new T.Vector3(), M = new T.Vector3(), C0 = new T.Vector3(), C1 = new T.Vector3(); let occ = null, budget = 500;
    const occluders = () => occ || (occ = wallsGroup.children.filter((o) => o.isMesh && o.visible && o.material && !o.material.transparent && o.material.colorWrite !== false));
    const seen = (P) => { let tP; if (cam.isOrthographicCamera) { cam.getWorldDirection(dir); O.copy(P).addScaledVector(dir, -20); tP = 20; } else { O.copy(cam.position); dir.copy(P).sub(O); tP = dir.length(); dir.divideScalar(tP || 1); } rc.set(O, dir); rc.near = 0; rc.far = Math.max(0, tP - (0.012 + tP * 0.0005)); return rc.intersectObjects(occluders(), false).length === 0; };
    const seg = (P, Q) => { const p = pr(P.clone()), q = pr(Q.clone()); if (p && q) d += 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + 'L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); };
    const run = (c, lvl) => { if (!c.geometry || !c.geometry.attributes.position) return; c.updateMatrixWorld(true); const pos = c.geometry.attributes.position, step = c.isLineSegments ? 2 : 1, n = pos.count, chk = c.isLineSegments && c.parent === wallsGroup && S.view === '3d'; for (let i = 0; i + 1 < n; i += step) { A.fromBufferAttribute(pos, i).applyMatrix4(c.matrixWorld); B.fromBufferAttribute(pos, i + 1).applyMatrix4(c.matrixWorld);
      if (chk && budget-- > 0) { const K = 16; let st = -1; for (let k = 0; k <= K; k++) { const ok = k < K && seen(M.lerpVectors(A, B, (k + 0.25) / K)) && seen(M.lerpVectors(A, B, (k + 0.75) / K)); if (ok && st < 0) st = k; if (!ok && st >= 0) { if (k - st >= 2 || (st === 0 && k === K)) seg(C0.lerpVectors(A, B, st / K), C1.lerpVectors(A, B, k / K)); st = -1; } /* mảnh ngắn hơn 1/8 đoạn chỉ là đầu mút lọt qua khe: bỏ */ } continue; }
      const p = pr(A), q = pr(B); if (p && q) d += 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + 'L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); } };
    let hv = '', on = '';
    if (!isVec()) for (const [g, skip] of [[wallsGroup, S.view === 'plan'], [gridsGroup, false], [scopeGroup, false]]) { if (skip) continue; for (const c of g.children) { if (!c.userData.hl) continue; d = ''; run(c); if (c.userData.hl === 2) hv += d; else on += d; } }
    let sl = ''; if (!isVec() && S.view === '3d') for (const c of scopeGroup.children) if (c.userData.scopeLn) { d = ''; run(c); sl += d; }
    const key = hv + '|' + on + '|' + sl; if (key === haloLast) return; haloLast = key;
    haloEl.innerHTML = (sl ? '<path class="scopeln" d="' + sl + '"/>' : '') + (on ? '<path class="halo sel" d="' + on + '"/>' : '') + (hv ? '<path class="halo hv" d="' + hv + '"/>' : '');
  }
  /* SVG (mặt bằng, mặt đứng, Level…): nhân đôi các nét của phần tử .hv/.sel thành halo dày gấp 3 */
  function haloSvgPost(root) {
    const SK = 'text,.hit,.pf,.lh,.lhd,.sga,.sgb,.rmf,.arf';
    for (const g of root.querySelectorAll('.hv,.sel')) {
      if (g.closest('.lhd') || g.classList.contains('pw') && g.classList.contains('sel') && !g.classList.contains('hv')) continue; /* tường đã chọn: nét chuyển xanh như Revit, không halo */ const lvl = g.classList.contains('hv') ? 'hv' : 'sel';
      for (const e of g.querySelectorAll('path,line,polyline,polygon,rect,circle,ellipse')) {
        if (e.matches(SK) || e.closest('.lhd,.sga') || e.classList.contains('halo')) continue; const cs = getComputedStyle(e); if (!cs.stroke || cs.stroke === 'none' || cs.strokeOpacity === '0') continue;
        const hl = e.cloneNode(false); hl.setAttribute('class', 'halo ' + lvl); hl.removeAttribute('id'); hl.removeAttribute('style'); hl.style.cssText = 'fill:none;stroke-dasharray:none;stroke-width:' + (lvl === 'hv' ? Math.max(5, (parseFloat(cs.strokeWidth) || 1) * 5) : Math.max(3, (parseFloat(cs.strokeWidth) || 1) * 3)) + 'px'; e.after(hl);
      }
    }
  }
  /* Reveal Hidden Elements: phần tử ẩn vĩnh viễn hiện bán trong suốt màu magenta để chọn và Unhide */
  function markRevealGhosts() {
    const vp = doc.viewProp(vkey()); if (!vp.reveal || !(vp.hid || []).length) return; const hs = new Set(vp.hid), ws = new Set((vp.hid || []).filter((k) => k[0] === 'w').map((k) => +k.slice(1)));
    for (const c of wallsGroup.children) { if (!c.isMesh) continue; const u = c.userData, on = (u.key && hs.has(u.key)) || (u.id !== undefined && !u.key && ws.has(u.id)); if (!on || !c.material) continue; c.material = c.material.clone(); if (c.material.color) c.material.color.set(0xff00ff); c.material.transparent = true; c.material.opacity = 0.4; c.material.depthWrite = false; }
  }
  function applyHover() {
    for (const c of wallsGroup.children) {
      if (c.isMesh) { const hv = c.userData.key ? S.hoverE === c.userData.key : S.hoverW !== null && c.userData.id === S.hoverW; if (!c.userData.on && c.material.emissive) c.material.emissive.setHex(hv ? 0x0a3a55 : 0x000000); continue; }
      let hv, on; if (c.userData.ekey) { hv = S.hoverE === c.userData.ekey; on = esOn(c.userData.ekey); } else if (c.userData.wid !== undefined) { hv = S.hoverW === c.userData.wid; on = S.sel.includes(c.userData.wid); } else continue;
      c.material.color.setHex(edgeBase()); c.visible = edgesOn() || hv || on; c.userData.hl = hv ? 2 : on ? 1 : 0; /* nét gốc giữ nguyên màu; halo xanh trong suốt vẽ đè (updateHalo) */
      if (c.userData.twin) c.userData.twin.visible = false;
    }
    for (const c of gridsGroup.children) { const hv = S.hoverG !== null && c.userData.gid === S.hoverG; c.material.color.setHex(0xe0566e); c.userData.hl = hv ? 2 : c.userData.on ? 1 : 0; }
    for (const b of bubs) b.el.classList.toggle('hv', S.hoverG === b.g.id);
    redraw();
  }
  /* trong mặt bằng, cửa đi / cửa sổ chọn bằng hình 2D (vì khối cửa nằm dưới đoạn tường phía trên cửa) */
  const pinPoly = (p, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  function noteHit(n, raw, tol) {
    const ps = n.pts.length ? n.pts : [n.p], d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (ps.some((q) => d2(q, raw) <= tol)) return true;
    if (['tag', 'spath', 'tread'].includes(n.kind) && d2(n.p, raw) <= tol * 4) return true;
    const seg = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((raw[0] - a[0]) * dx + (raw[1] - a[1]) * dy) / L2)); return Math.hypot(raw[0] - a[0] - dx * u, raw[1] - a[1] - dy * u) <= tol; };
    if (n.kind === 'dline' || n.kind === 'insul') return ps.length > 1 && seg(ps[0], ps[1]);
    if (n.kind === 'region' || n.kind === 'cloud') { for (let i = 0; i < ps.length; i++) if (seg(ps[i], ps[(i + 1) % ps.length])) return true; return false; }
    if (['symbol', 'dcomp', 'keynote', 'vref', 'legend'].includes(n.kind)) return d2(n.p, raw) <= tol * 3;
    return false;
  }
  function hit2d(e) {
    if (S.view !== 'plan') return null; const raw = groundAt(e); if (!raw) return null; if (cropOut(e)) return null; placeCamera();
    for (const o of doc.openings.filter(ph)) { if (!vis(o.kind === 'door' ? 'doors' : 'windows')) continue; const g = doc.openingGeom(o); if (!g) continue; const dx = (raw[0] - g.c[0]) * g.u[0] + (raw[1] - g.c[1]) * g.u[1], dy = (raw[0] - g.c[0]) * g.n[0] + (raw[1] - g.c[1]) * g.n[1], hi = Math.max(g.eL, g.eR) + 60, lo = Math.min(g.eL, g.eR) - 60; if (Math.abs(dx) <= o.w / 2 + 30 && dy >= (o.kind === 'door' ? lo - o.w : lo) && dy <= (o.kind === 'door' ? hi + o.w : hi)) { if (o.kind === 'door' || (dy >= lo && dy <= hi)) return 'o' + o.id; } }
    if (vis('sections')) { const tol = mmPerPx(raw) * 7; for (const s of doc.sections) { const ab = [s.b[0] - s.a[0], s.b[1] - s.a[1]], L2 = ab[0] * ab[0] + ab[1] * ab[1], t = Math.max(0, Math.min(1, ((raw[0] - s.a[0]) * ab[0] + (raw[1] - s.a[1]) * ab[1]) / (L2 || 1))), d = Math.hypot(raw[0] - s.a[0] - ab[0] * t, raw[1] - s.a[1] - ab[1] * t); if (d <= tol) return 's' + s.id; } }
    const pin = (p, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    { const tol = mmPerPx(raw) * 7, seg = (a, b) => { const ab = [b[0] - a[0], b[1] - a[1]], L2 = ab[0] * ab[0] + ab[1] * ab[1], t = Math.max(0, Math.min(1, ((raw[0] - a[0]) * ab[0] + (raw[1] - a[1]) * ab[1]) / (L2 || 1))); return Math.hypot(raw[0] - a[0] - ab[0] * t, raw[1] - a[1] - ab[1] * t); };
      if (vis('unders')) for (const u of doc.unders) if (u.base === S.planLevel) { const bb = u.kind === 'img' ? [u.p[0], u.p[1], u.p[0] + u.w, u.p[1] + u.h] : u.bb; if (bb && raw[0] >= bb[0] + u.p[0] * (u.kind === 'img' ? 0 : 1) && raw[0] <= bb[2] + u.p[0] * (u.kind === 'img' ? 0 : 1) && raw[1] >= bb[1] + u.p[1] * (u.kind === 'img' ? 0 : 1) && raw[1] <= bb[3] + u.p[1] * (u.kind === 'img' ? 0 : 1)) return 'u' + u.id; }
      if (vis('curtains')) for (const t of doc.curtains) if (t.base === S.planLevel && seg(t.a, t.b) <= tol) return 'v' + t.id;
      if (vis('shafts')) for (const s of doc.shafts) { const a = doc.level(s.base).elev, b = doc.level(s.top).elev, z = doc.level(S.planLevel).elev; if (z >= Math.min(a, b) - 1 && z <= Math.max(a, b) + 1 && pinPoly(raw, s.pts)) return 'g' + s.id; }
      if (vis('mlines')) for (const m of doc.mlines) if (m.base === S.planLevel && seg(m.a, m.b) <= tol) return 'l' + m.id;
      if (S.showRefs) for (const r of doc.refs) if (r.base === S.planLevel && seg(r.a, r.b) <= tol) return 'p' + r.id;
      if (vis('t3d')) for (const t of doc.texts3d) if (t.base === S.planLevel && pinPoly(raw, t3dOutline(t))) return 'x' + t.id;
      if (vis('comps')) for (const c of doc.comps) if (c.base === S.planLevel && pinPoly(raw, doc.compOutline(c))) return 'k' + c.id; }
    if (vis('notes')) { const tol = mmPerPx(raw) * 12; for (const n of doc.notes) { if (n.base !== S.planLevel) continue; const ps = n.pts.length ? n.pts : [n.p]; if (noteHit(n, raw, tol)) return 'n' + n.id; } }
    if (S.cpv) for (const f of doc.floors) if (f.sub === 'ceiling' && f.base === S.planLevel && ph(f) && pin(raw, f.pts)) return 'f' + f.id;
    if (vis('rooms')) for (const r of doc.rooms.filter(rmOn)) if (pin(raw, r.pts)) return 'm' + r.id;
    if (vis('areas')) for (const r of doc.areas.filter(rmOn)) if (pin(raw, r.pts)) return 'a' + r.id;
    { const tol = mmPerPx(raw) * 6; for (const s of doc.seps) { if (s.base !== S.planLevel) continue; const ab = [s.b[0] - s.a[0], s.b[1] - s.a[1]], L2 = ab[0] * ab[0] + ab[1] * ab[1], t = Math.max(0, Math.min(1, ((raw[0] - s.a[0]) * ab[0] + (raw[1] - s.a[1]) * ab[1]) / (L2 || 1))); if (Math.hypot(raw[0] - s.a[0] - ab[0] * t, raw[1] - s.a[1] - ab[1] * t) <= tol) return 'q' + s.id; } }
    return null;
  }
  /* con trỏ có biểu tượng phụ cho các lệnh Modify: mũi tên + huy hiệu nhỏ ở góc dưới phải */
  const MODG = {
    copy: 'M5 5h8v8H5zM3 11V3h8',
    align: 'M3 2v12M3 5h10M3 8h6M3 11h8',
    rotate: 'M13 8a5 5 0 1 1-2-4M11 1v3h3',
    mirror: 'M8 1v14M2 12L6 4v8zM14 12L10 4v8z',
    offset: 'M2 4h12M2 8h12M2 12h12M5 1v14',
    trim: 'M2 14V4h6M2 8h12',
    split: 'M3 3l10 10M13 3L3 13',
    array: 'M2 2h4v4H2zM10 2h4v4h-4zM2 10h4v4H2zM10 10h4v4h-4z',
    paste: 'M4 3h8v11H4zM6 1h4v3H6z',
    join: 'M6 10l4-4M4 8a3 3 0 0 1 0-4l1-1a3 3 0 0 1 4 0M12 8a3 3 0 0 1 0 4l-1 1a3 3 0 0 1-4 0',
    measure: 'M1 11L11 1l4 4L5 15zM4 8l2 2M7 5l2 2M10 2l2 2'
  };
  const MODT = { copy: 'copy', align: 'align', mirpick: 'mirror', mirdraw: 'mirror', offset: 'offset', trim: 'trim', trimm: 'trim', split: 'split', splitg: 'split', array: 'array', paste: 'paste', joingeo: 'join', unjoingeo: 'join', jswitch: 'join', wjoin: 'join', measure: 'measure', rotate: 'rotate' };
  const _curCache = {};
  /* con trỏ khi vẽ (toàn app): dấu thập + hình nhỏ bên cạnh cho biết đang vẽ hình gì (chữ nhật / tròn / cung / đa giác); vẽ đường thẳng thì chỉ dấu thập */
  const _dcCache = {};
  function drawCursor(kind) {
    if (_dcCache[kind]) return _dcCache[kind];
    const st = (d) => '<g fill="none"><path ' + d + ' stroke="#fff" stroke-width="3.2"/><path ' + d + ' stroke="#111" stroke-width="1.3"/></g>';
    const ic = { rect: st('d="M22 22h13v9H22z"'), circle: st('d="M28.5 21.5a5.5 5.5 0 1 0 .01 0z"'), arc: st('d="M22 32a7.5 7.5 0 0 1 13-7"'), poly: st('d="M28.5 21l6.5 5-2.5 7h-8l-2.5-7z"') }[kind] || '';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><path d="M12 2V22M2 12H22" stroke="#fff" stroke-width="3.4"/><path d="M12 2V22M2 12H22" stroke="#111" stroke-width="1.3"/>' + ic + '</svg>';
    return (_dcCache[kind] = 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '") 12 12, crosshair');
  }
  const DRAW_T = new Set(['wallcut', 'wall', 'grid', 'floor', 'column', 'stair', 'railing', 'shaft', 'curtain', 'mline', 'ref', 'sep', 'room', 'area', 'ceilplace', 'rooffp', 'level', 'section', 'scope', 'dim', 'text', 't3d']);
  const SKK = { rect: 'rect', circle: 'circle', arc: 'arc', arcce: 'arc', arctan: 'arc', ellipse: 'circle', pellipse: 'arc', polygon: 'poly', cpolygon: 'poly', poly: 'poly' }; /* hình phác → biểu tượng nhỏ cạnh dấu thập (line = chỉ dấu thập) */
  function drawKind() {
    const t = S.tool; if (!(DRAW_T.has(t) || NOTE_T[t] || POLY_N[t])) return null;
    if (t === 'rooffp') { const R = S.rf; if (!R || R.mode === 'sel') return null; return SKK[R.mode] || 'line'; }
    if (t === 'wall') return SKK[S.shape] || 'line';
    if (t === 'floor') return SKK[S.fshape] || 'line';
    if (t === 'wallcut') { if (!S.wc || S.wc.step !== 'draw') return null; return SKK[S.wc.mode] || 'line'; }
    if (t === 'grid') return S.gshape === 'arc' ? 'arc' : 'line';
    if (t === 'shaft') return 'rect'; if (POLY_N[t]) return 'poly';
    return 'line';
  }
  /* lệnh Dimension: con trỏ mũi tên kèm biểu tượng dim nhỏ ở cạnh */
  const DIM_CUR = 'url("data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2240%22%20height%3D%2240%22%20viewBox%3D%220%200%2040%2040%22%3E%3Cpath%20d%3D%22M3%202v19l5-5%204%209%203-1.5-4-8.5h7z%22%20fill%3D%22%23fff%22%20stroke%3D%22%23111%22%20stroke-width%3D%221.3%22%20stroke-linejoin%3D%22round%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%231d4fd8%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D%22M18%2024v10M36%2024v10M18%2029h18%22%2F%3E%3Cpath%20d%3D%22M21%2026.5l-3%202.5%203%202.5M33%2026.5l3%202.5-3%202.5%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E") 3 2, crosshair';
  const drawCur = () => { if (S.tool === 'dim') return DIM_CUR; const k = drawKind(); return k ? drawCursor(k) : null; };
  function toolCursor(t) {
    const g = MODG[MODT[t]]; if (!g) return null; if (_curCache[t]) return _curCache[t];
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><path d="M3 2v19l5-5 4 9 3-1.5-4-8.5h7z" fill="#fff" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/><circle cx="29" cy="29" r="9.5" fill="#1f6feb" stroke="#fff" stroke-width="1.5"/><g transform="translate(21 21)" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="' + g + '"/></g></svg>';
    return (_curCache[t] = 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '") 3 2, default');
  }
  /* con trỏ di chuyển (4 mũi tên) bằng SVG — thay bàn tay / move mặc định */
  const MOVE_CUR = 'url("data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2228%22%20height%3D%2228%22%20viewBox%3D%220%200%2028%2028%22%3E%3Cg%20fill%3D%22%23fff%22%20stroke%3D%22%23111%22%20stroke-width%3D%221.3%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M14%202l4%205h-3v6h6v-3l5%204-5%204v-3h-6v6h3l-4%205-4-5h3v-6H7v3l-5-4%205-4v3h6V7h-3z%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E") 14 14, move';
  const KNIFE = 'url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%2732%27 height=%2732%27 viewBox=%270 0 32 32%27><path d=%27M2 30 L6 18 L22 4 L28 10 L14 26 Z%27 fill=%27%23e8eef9%27 stroke=%27%23101722%27 stroke-width=%271.6%27 stroke-linejoin=%27round%27/><path d=%27M6 18 L14 26%27 stroke=%27%23101722%27 stroke-width=%271.6%27/><path d=%27M20 6 L26 12 L30 8 L24 2 Z%27 fill=%27%23c77d3a%27 stroke=%27%23101722%27 stroke-width=%271.4%27/></svg>") 3 29, crosshair';
  /* 3D: khung đường cắt vuông góc trên tiết diện tường tại điểm chuột (công cụ Tách) */
  function knife3d() {
    disposeGroup(knifeGroup); if (S.view !== '3d' || !(S.tool === 'split' || S.tool === 'splitg') || S.hoverW === null || !S.pvP) { redraw(); return; }
    const w = doc.wall(S.hoverW); if (!w) { redraw(); return; } const L = doc.length(w), t = doc.tOnWall(w, S.pvP), g = S.tool === 'splitg' ? S.sgap / 2 : 0, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], E = doc.edges(w), z = doc.wallZ(w);
    const bad = t - g < 50 || t + g > L - 50 || doc.openingsOf(w.id).some((o) => o.t + o.w / 2 > t - g && o.t - o.w / 2 < t + g), col = bad ? 0xff6b6b : 0x22c7ff, ext = 60;
    const P = (tt, d, zz) => new T.Vector3((w.a[0] + u[0] * tt + n[0] * d) * MM, zz * MM + 0.002, -(w.a[1] + u[1] * tt + n[1] * d) * MM);
    for (const tt of g ? [t - g, t + g] : [t]) { const pts = [P(tt, -E.eR - ext, z.z0), P(tt, E.eL + ext, z.z0), P(tt, E.eL + ext, z.z1), P(tt, -E.eR - ext, z.z1), P(tt, -E.eR - ext, z.z0)]; const ln = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: col, depthTest: false })); ln.renderOrder = 10; knifeGroup.add(ln); }
    redraw();
  }
  /* mặt bằng: tường mỏng khó nhắm → nếu không trúng mặt tường thì lấy tường gần nhất trong ~6 px (vùng bắt chuột rộng hơn nét vẽ) */
  const pgDist = (p, P) => { let m = Infinity; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0; m = Math.min(m, Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t)); } return m; };
  function planNearWall(e) {
    if (S.view !== 'plan') return null; const raw = groundAt(e); if (!raw) return null; const q = proj3(raw[0], raw[1], 0), q2 = proj3(raw[0] + 1000, raw[1], 0), mpp = 1000 / Math.max(1e-6, Math.hypot(q2[0] - q[0], q2[1] - q[1])), tol = 6 * mpp; let best = null, bd = tol;
    const z = doc.vrZ(S.planLevel); for (const w of doc.walls.filter(ph)) { if (!vis('walls') || !doc.planClass(w, S.planLevel, z)) continue; const d = pgDist(raw, doc.wallPolygon(w)); if (d < bd) { bd = d; best = w.id; } }
    return best;
  }
  function updateHover(e) {
    let w = null, g = null, el = null, sc = 0, se = -1, cr = '';
    if (e && !nav && !selBox && !zd && !gd && S.tool === 'select') { sc = hitScope(e); se = S.view === '3d' ? scEdgeHit : -1; const cg = cropGripAt(e); cr = cg ? cg.k + cg.e : ''; }
    if (e && !nav && !selBox && !zd && !gd && !cropOut(e) && S.tool !== 'dim') {
      placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); const hit = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh), false)[0];
      if (hit) { if (hit.object.userData.key) el = hit.object.userData.key; else w = hit.object.userData.id; } else { g = hitGrid(e); if (g === null && S.tool === 'select') { const nw = planNearWall(e); if (nw !== null) w = nw; } }
      { const k2 = S.view === 'plan' ? hit2d(e) : null; if (k2) { el = k2; w = null; g = null; } }
    }
    if (sc && (w !== null || g !== null || el)) sc = 0; if (!sc) se = -1; if (cr && cr[0] === 's') { sc = S.scsel; se = -1; }
    if (w === S.hoverW && g === S.hoverG && el === S.hoverE && sc === (S.hoverS || 0) && se === (S.hoverSE === undefined ? -1 : S.hoverSE) && cr === (S.hoverC || '')) { const dc = drawCur(); if (dc && canvas.style.cursor !== dc) canvas.style.cursor = dc; return; }
    const scChg = sc !== (S.hoverS || 0) || se !== (S.hoverSE === undefined ? -1 : S.hoverSE); S.hoverSE = se; S.hoverW = w; S.hoverG = g; S.hoverE = el; S.hoverS = sc; S.hoverC = cr; if (scChg && S.view === '3d') rebuildScopes(); applyHover();
    canvas.style.cursor = S.tool === 'move' ? MOVE_CUR : drawCur() ? drawCur() : toolCursor(S.tool) ? toolCursor(S.tool) : ((S.tool === 'split' || S.tool === 'splitg') && w !== null) ? KNIFE : (w !== null || g !== null || el !== null) ? MOVE_CUR : (drawCur() || 'default');
  }
  canvas.addEventListener('pointerleave', () => { if (S.hoverW !== null || S.hoverG !== null || S.hoverE || S.hoverS) { S.hoverW = null; S.hoverG = null; S.hoverE = null; S.hoverS = 0; S.hoverC = ''; applyHover(); } });
  $('#bubbles').addEventListener('pointerover', (e) => { const b = e.target.closest('.bub'); if (b && S.tool === 'select') { S.hoverW = null; S.hoverG = +b.dataset.gid; applyHover(); } });
  $('#bubbles').addEventListener('pointerout', (e) => { if (e.target.closest('.bub') && S.hoverG !== null) { S.hoverG = null; applyHover(); } });
  /* snap đường dim vào đường dim song song gần đó (Revit: đường gióng nét đứt + khóa căn hàng) */
  function dimAlignSnap(dd, raw) {
    const c = doc.dimAlignCand(dd, 10 * mmPerPx(raw)); if (!c) { S.dal = null; return raw; }
    const p = [raw[0] + c.u[0] * c.diff, raw[1] + c.u[1] * c.diff], e0 = 600; S.dal = { a: [c.u[0] * c.c + c.n[0] * (c.lo - e0), c.u[1] * c.c + c.n[1] * (c.lo - e0)], b: [c.u[0] * c.c + c.n[0] * (c.hi + e0), c.u[1] * c.c + c.n[1] * (c.hi + e0)] }; return p;
  }
  /* chọn nhiều đối tượng gồm cả dim: S.dsx chỉ còn hiệu lực khi phần chọn chưa đổi kể từ lúc đặt (selSig) */
  const selSig = () => JSON.stringify([S.sel, S.es, S.esel, S.gsel, S.dsel, S.lsel, S.mgs]);
  const dimMulti = () => (S.dsx && S.dsx.length && S.dsxSig === selSig() ? S.dsx.filter((id) => doc.dim(id)) : []);
  const setDimMulti = (ids) => { S.dsx = ids.slice(); S.dsxSig = selSig(); };
  function selectDim(id) { S.esel = null; S.lsel = null; S.sel = []; S.gsel = null; S.dsel = id; rebuild(); renderAll(); }
  /* ---------- kích thước (annotate): chọn cạnh tham chiếu — rê chuột vào cạnh nào cạnh đó sáng lên ---------- */
  const sameRef = (a, b) => a && b && a.t === b.t && a.id === b.id && (a.e || 0) === (b.e || 0);
  function dimCands() {
    const out = []; for (const w of doc.walls.filter(ph)) {
      if (w.bulge) { const F = doc.arcFaces(w); if (F && (S.dkind === 'radial' || S.dkind === 'diameter')) { const n = Math.max(8, Math.ceil(Math.abs(F.sw) / (Math.PI / 36))); for (const [e, r] of [[20, F.rl], [21, F.rc], [22, F.rr]]) for (let i = 0; i < n; i++) out.push({ ref: { t: 'w', id: w.id, e }, a: doc.arcPt(F, r, i / n), b: doc.arcPt(F, r, (i + 1) / n) }); } continue; }
      if (S.dkind === 'radial' || S.dkind === 'diameter') continue;
      const P = doc.wallPolygon(w); for (let i = 0; i < 4; i++) out.push({ ref: { t: 'w', id: w.id, e: i }, a: P[i], b: P[(i + 1) % 4] });
      const g = doc.group(w.grp), px = g.thickMm / (mmPerPx([w.a[0], w.a[1]]) || 1); if (S.view !== 'plan' || px < 8) continue; /* thu nhỏ: chỉ 2 mặt tường; phóng to: thêm tim tường + từng lớp */
      out.push({ ref: { t: 'w', id: w.id, e: 4 }, a: w.a, b: w.b });
      if (px >= 24) { const n = doc.layersOf(g).length; for (let i = 0; i < n - 1; i++) { const R = { t: 'w', id: w.id, e: 10 + i }, q = doc.refLine(R); if (q) out.push({ ref: R, a: q.a, b: q.b }); } }
    }
    if (S.dkind === 'radial' || S.dkind === 'diameter') return out;
    for (const g of doc.grids) if (g.kind === 'line') out.push({ ref: { t: 'g', id: g.id }, a: g.a, b: g.b });
    if (S.dpick !== 'wall' && S.dkind !== 'angular') for (const o of doc.openings) { const w = doc.wall(o.wall); if (!w || !ph(w)) continue; for (const e of [0, 1, 2]) { const R = { t: 'o', id: o.id, e }, q = doc.refLine(R); if (q) out.push({ ref: R, a: q.a, b: q.b }); } }
    /* đã chọn tham chiếu đầu: chỉ còn các đường song song với nó (đã chọn trục dọc thì bỏ trục ngang và ngược lại) */
    if (S.dr && S.dr.refs && S.dr.refs.length >= 1 && !S.dr.entire && S.dkind !== 'angular') { const q0 = doc.refLine(S.dr.refs[0]); if (q0) { const dx = q0.b[0] - q0.a[0], dy = q0.b[1] - q0.a[1], l0 = Math.hypot(dx, dy); if (l0 > 1) return out.filter((c) => { const ex = c.b[0] - c.a[0], ey = c.b[1] - c.a[1], l1 = Math.hypot(ex, ey); return l1 < 1 || Math.abs(dx * ey - dy * ex) / (l0 * l1) < 0.02; }); } }
    return out;
  }
  const dimViewKey = () => S.planLevel + (S.cpv ? 'c' : 'p'), dimHere = (d) => (d.vw ? d.vw === dimViewKey() : d.lv == null || (d.lv === S.planLevel && !S.cpv)), dimOpts = (refs, p) => ({ vw: dimViewKey(), kind: ['angular', 'linear', 'radial', 'diameter'].includes(S.dkind) ? S.dkind : 'aligned', refs, p, tk: S.dtk, eq: S.deq, n: S.dr && S.dr.n });
  function updateDimHover(e) {
    placeCamera(); const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = 9;
    for (const c of dimCands()) { if (S.dpick === 'wall' && c.ref.t !== 'w') continue; const a = proj3(c.a[0], c.a[1], 0), b = proj3(c.b[0], c.b[1], 0), dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)); let d = Math.hypot(x - (a[0] + dx * u), y - (a[1] + dy * u)); const pref = S.dprefer === 'center' ? (c.ref.t === 'w' && c.ref.e === 4) : S.dprefer === 'core' ? (c.ref.t === 'w' && c.ref.e >= 10 && c.ref.e < 20) : (c.ref.t === 'w' && (c.ref.e === 0 || c.ref.e === 2)); if (pref) d -= 3; if (c.ref.t === 'o' && c.ref.e !== 0) d += 2; if (d < bd) { bd = d; best = c.ref; } }
    if (!sameRef(best, S.dhover) || (best === null) !== (S.dhover === null)) { S.dhover = best; redraw(); }
  }
  /* mặt phẳng làm việc (work plane) = level đang vẽ (+ offset của mái) — nét footprint/phác thảo trong 3D nằm đúng mặt phẳng này */
  const workZ = () => { if (S.view !== '3d') return 0; const R = S.rf, lv = doc.level(R && !R.fs ? R.base : S.planLevel); return lv ? lv.elev + (R && !R.fs ? +R.off || 0 : 0) : 0; };
  const fsZ = (q) => { const F = S.rf && S.rf.fs; return F ? (F.c - F.n[0] * q[0] - F.n[1] * q[1]) / F.n[2] : workZ(); };
  const sp2 = (q) => proj3(q[0], q[1], fsZ(q));
  /* Tỷ lệ view kiểu Revit: chữ và nét ghi chú có kích thước cố định trên giấy (mm), nên khi tỷ lệ đổi (1:50 → 1:200) hay thu phóng thì chữ / nét đổi theo */
  /* kiểu đo dim tạm của tường: theo từng tường (chấm xanh) hoặc mặc định ở Manage > Additional Settings > Annotations > Temporary Dimensions */
  const tdMode = (id) => (S.tdRef || {})[id] || ((doc.mng && doc.mng.tdWall) === 'center' ? 'center' : undefined);
  const mvT = () => (window.__bimMultiText ? window.__bimMultiText() : 'Varies');
  const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function annot() {
    let a = { fs: 12, lwc: 1, lwp: 1.1, lwd: 1, lwt: 1.6, bub: 22 }; for (let i = 1; i <= 16; i++) a['lwm' + i] = 1;
    if (S.view !== '3d') { placeCamera(); const N = doc.viewProp(vkey()).scale || 100, ppm = N / mmPerPx([0, 0]), LW = window.KMBim.lineweight, P = LW.PENS, LWT = LW.norm(doc.mng && doc.mng.lineWeights), w = (pen) => LW.px(pen, N, ppm, S.thin, LWT); a = { fs: clampN(ppm * 3, 7, 72), lwc: w(P.cut), lwp: w(P.proj), lwd: LW.annotPx(P.det, ppm, S.thin, LWT), lwt: LW.annotPx(P.tick, ppm, S.thin, LWT), bub: clampN(ppm * 6, 16, 110) }; for (let i = 1; i <= 16; i++) a['lwm' + i] = w(i); }
    const r = document.documentElement.style, o = S.ann || {}; for (const k of Object.keys(a)) if (o[k] !== a[k]) r.setProperty('--' + k, a[k].toFixed(2) + (k === 'fs' || k === 'bub' ? 'px' : '')); S.ann = a; return a;
  }
  /* nét đứt báo hai đường dim thẳng hàng + ổ khóa căn hàng (bấm để khóa / mở khóa) */
  function dimAlignSvg() {
    const K = S.ann.fs / 12, f = (v) => v.toFixed(1); let h = '';
    if (S.dal) { const a = sp2(S.dal.a), b = sp2(S.dal.b); h += '<line class="daln" x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '"/>'; }
    const sd = S.dsel && S.tool === 'select' ? doc.dim(S.dsel) : null, L = sd && doc.dimLine(sd); if (!L) return h;
    for (const o of doc.dims) { if (o === sd || !dimHere(o)) continue; const M = doc.dimLine(o); if (!M || Math.abs(M.u[0] * L.u[0] + M.u[1] * L.u[1]) < 0.9995) continue; if (Math.abs(o.p[0] * L.u[0] + o.p[1] * L.u[1] - L.c) > 0.5) continue;
      const sg = M.n[0] * L.n[0] + M.n[1] * L.n[1] >= 0 ? 1 : -1, ms = [M.lo * sg, M.hi * sg], lo = Math.min(L.lo, ms[0], ms[1]), hi = Math.max(L.hi, ms[0], ms[1]), P = (t) => sp2([L.u[0] * L.c + L.n[0] * t, L.u[1] * L.c + L.n[1] * t]), a = P(lo - 300), b = P(hi + 300), q = P(hi + 300), locked = sd.aln === o.id || o.aln === sd.id, c = locked ? '#c0392b' : '#2457d6', k2 = 4.5 * K, lx = q[0], ly = q[1];
      h += '<line class="daln" x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '"/><g class="dxaln" data-daln="' + o.id + '" style="pointer-events:all;cursor:pointer"><title>' + (locked ? 'Alignment locked: click to unlock' : 'Click to lock the alignment of these dimensions') + '</title><rect x="' + f(lx - 7 * K) + '" y="' + f(ly - 7 * K) + '" width="' + f(14 * K) + '" height="' + f(14 * K) + '" fill="#fff" stroke="none"/><rect x="' + f(lx - k2) + '" y="' + f(ly - 0.5 * K) + '" width="' + f(2 * k2) + '" height="' + f(5 * K) + '" rx="' + f(K) + '" fill="' + (locked ? c : '#fff') + '" stroke="' + c + '" stroke-width="1.2"/><path d="M' + f(lx - 3 * K) + ' ' + f(ly - 0.5 * K) + 'v' + f(-2 * K) + 'a' + f(3 * K) + ' ' + f(3 * K) + ' 0 0 1 ' + f(6 * K) + ' 0' + (locked ? 'v' + f(2 * K) : '') + '" fill="none" stroke="' + c + '" stroke-width="1.2"/></g>'; }
    return h;
  }

  /* ===== dim trong mặt đứng (front/back/left/right): điểm [u,z] trên mặt phẳng nhìn; vẽ phủ lên khung 3D ===== */
  const isElev = () => S.view === 'front' || S.view === 'back' || S.view === 'left' || S.view === 'right';
  const eAxis = () => { const f = DR.ELEV[S.view]; return [f[1], -f[0]]; };
  const ePt = (u, z) => { const r = eAxis(); return proj3(r[0] * u, r[1] * u, z); };
  const ePx = () => { placeCamera(); const a = ePt(0, 0), b = ePt(1000, 0); return Math.max(1e-6, Math.hypot(b[0] - a[0], b[1] - a[1]) / 1000); };
  function eInv(e) { placeCamera(); const r0 = canvas.getBoundingClientRect(), sx = e.clientX - r0.left, sy = e.clientY - r0.top, s0 = ePt(0, 0), su = ePt(1000, 0), sz = ePt(0, 1000), m = [[(su[0] - s0[0]) / 1000, (sz[0] - s0[0]) / 1000], [(su[1] - s0[1]) / 1000, (sz[1] - s0[1]) / 1000]], det = m[0][0] * m[1][1] - m[0][1] * m[1][0]; if (Math.abs(det) < 1e-12) return null; const dx = sx - s0[0], dy = sy - s0[1]; return [(m[1][1] * dx - m[0][1] * dy) / det, (-m[1][0] * dx + m[0][0] * dy) / det]; }
  function elevEdges() {
    const r = eAxis(), E = []; let mn = Infinity, mx = -Infinity;
    for (const w of doc.walls) { const z = doc.wallZ(w), u0 = w.a[0] * r[0] + w.a[1] * r[1], u1 = w.b[0] * r[0] + w.b[1] * r[1], a = Math.min(u0, u1), b = Math.max(u0, u1); mn = Math.min(mn, a); mx = Math.max(mx, b); if (b - a > 1) { E.push({ o: 'h', a: [a, z.z0], b: [b, z.z0] }, { o: 'h', a: [a, z.z1], b: [b, z.z1] }); } E.push({ o: 'v', a: [a, z.z0], b: [a, z.z1] }, { o: 'v', a: [b, z.z0], b: [b, z.z1] }); }
    if (isFinite(mn)) for (const l of doc.levels) E.push({ o: 'h', a: [mn - 2000, l.elev], b: [mx + 2000, l.elev] });
    return E.filter((g) => Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) > 1);
  }
  function elevPrev(e) {
    const q = eInv(e); if (!q) return; const r = S.edr && S.edr.view === S.view ? S.edr : null, n = r ? r.pts.length : 0, tol = 9 / ePx();
    if (n < 2) { const h = edgePick(elevEdges(), q, tol, n ? r.pts[0].o : undefined); S.edHov = h ? h.g : null; S.edPrev = n === 1 && h && h.val !== r.pts[0].val ? Object.assign({ id: 0 }, edgeDim(r.pts[0], h, q)) : null; if (S.edPrev) S.edPrev.p = S.edPrev.k === 'v' ? Math.min(S.edPrev.a[0], S.edPrev.b[0]) - 600 : Math.min(S.edPrev.a[1], S.edPrev.b[1]) - 600; }
    else { S.edHov = null; S.edPrev = Object.assign({ id: 0 }, edgeDim(r.pts[0], r.pts[1], q)); }
  }
  function elevDimMove(e) { elevPrev(e); redraw(); }
  function elevDimClick(e) {
    const q = eInv(e); if (!q) return; const r = S.edr = S.edr && S.edr.view === S.view ? S.edr : { view: S.view, pts: [] };
    if (r.pts.length < 2) { const h = edgePick(elevEdges(), q, 9 / ePx(), r.pts[0] && r.pts[0].o); if (!h) { toast(r.pts.length ? 'Dimension: pick an edge parallel to the first one.' : 'Dimension: hover over an edge and click to pick it.', 'err'); return; } r.pts.push(h); toast(r.pts.length === 1 ? 'Dimension: pick a second, parallel edge.' : 'Dimension: click where to place the dimension line.'); elevPrev(e); redraw(); return; }
    const dm = edgeDim(r.pts[0], r.pts[1], q), view = S.view; S.edr = null; S.edPrev = null; S.edHov = null; let nd = null; commit(() => { nd = doc.addElevDim(view, dm); }); toast(nd ? 'Dimension placed.' : 'The two edges coincide.', nd ? undefined : 'err'); redraw();
  }
  function elevDimsSvg() {
    const L = ((doc.edims || {})[S.view] || []).slice(); if (S.edPrev) L.push(S.edPrev); let hlt = ''; { placeCamera(); const f1 = (v) => v.toFixed(1), hl = (g) => { const a = ePt(g.a[0], g.a[1]), b = ePt(g.b[0], g.b[1]); return '<line x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '" style="stroke:#2f6bff;stroke-opacity:.55;stroke-width:4px;pointer-events:none"/>'; }; if (S.tool === 'dim') { if (S.edHov) hlt += hl(S.edHov); if (S.edr && S.edr.view === S.view) for (const q of S.edr.pts) hlt += hl(q.g); } } if (!L.length) return hlt; placeCamera(); const N = 4 / ePx() / 1, items = []; DR.secDims(items, L, N); const f1 = (v) => v.toFixed(1); let h = '';
    for (const it of items) {
      const sel = it.sd && it.sd === S.edsel ? ' style="stroke:#2f6bff;fill:#2f6bff"' : '';
      if (it.k === 'line') { const a = ePt(it.a[0], it.a[1]), b = ePt(it.b[0], it.b[1]); h += '<line' + (it.sd ? ' data-edim="' + it.sd + '" style="pointer-events:stroke;cursor:pointer;stroke-width:var(--lwd,1)' + (it.sd === S.edsel ? ';stroke:#2f6bff' : '') + '"' : '') + ' x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '"/>'; }
      else if (it.k === 'text') { const q = ePt(it.p[0], it.p[1]), fs = S.ann.fs, v = it.dimTxt === 'v', tx = v ? q[0] - DIM_TG * fs : q[0], ty = v ? q[1] : q[1] - DIM_TG * fs; h += '<text' + (it.sd ? ' data-edim="' + it.sd + '"' : '') + ' transform="translate(' + f1(tx) + ' ' + f1(ty) + ') rotate(' + (v ? -90 : 0) + ') scale(0.8 1)" text-anchor="middle" style="font-size:' + fs + 'px;fill:' + (it.sd && it.sd === S.edsel ? '#2f6bff' : '#171c26') + ';pointer-events:' + (it.sd ? 'all' : 'none') + ';cursor:pointer">' + esc(it.s) + '</text>'; }
    }
    return hlt + h;
  }
  (function elevDimEvents() {
    const el = $('#dimSvg'); let dr = null;
    el.addEventListener('pointerdown', (e) => {
      const x = e.target.closest('[data-edim]'); if (!x || !isElev() || e.button !== 0 || S.tool === 'dim') return; e.stopPropagation(); e.preventDefault();
      const id = +x.dataset.edim, d = ((doc.edims || {})[S.view] || []).find((q) => q.id === id); if (!d) return; S.edsel = id; dr = { id, p0: d.p, view: S.view, moved: false }; el.setPointerCapture(e.pointerId); redraw();
    });
    el.addEventListener('pointermove', (e) => { if (!dr) return; const d = ((doc.edims || {})[dr.view] || []).find((q) => q.id === dr.id), q = eInv(e); if (!d || !q) return; d.p = d.k === 'v' ? q[0] : q[1]; dr.moved = true; redraw(); });
    el.addEventListener('pointerup', () => { if (!dr) return; const g = dr; dr = null; if (!g.moved) return; const d = ((doc.edims || {})[g.view] || []).find((q) => q.id === g.id); if (!d) return; const np = d.p; d.p = g.p0; commit(() => doc.setViewDim('elev', g.view, g.id, { p: np })); redraw(); });
    el.addEventListener('dblclick', (e) => { const x = e.target.closest('[data-edim]'); if (!x || !isElev()) return; const id = +x.dataset.edim, d = ((doc.edims || {})[S.view] || []).find((q) => q.id === id); if (!d) return; const t = window.prompt('Replace the dimension text (empty = measured value):', d.txt || ''); if (t === null) return; commit(() => doc.setViewDim('elev', S.view, id, { txt: t })); redraw(); });
  })();
  const DIM_TG = (typeof KMBim !== 'undefined' && KMBim.draw && KMBim.draw.DIM_TG) || 0.4; /* khoảng cách chữ dim → đường dim (nền chữ) / cỡ chữ: dùng chung mặt bằng, mặt cắt, mặt đứng */
  function dimSvg(d, cls) {
    const g = doc.dimGeom(d); if (!g) return ''; const K = S.ann.fs / 12, f = (v) => v.toFixed(1), ln = (a, b, c) => '<line' + (c ? ' class="' + c + '"' : '') + ' x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '"/>', head = '<g class="dim ' + (cls || '') + '"' + (d.id ? ' data-did="' + d.id + '"' : '') + '>';
    const tick = (q, u, n) => { if (d.tk === 'dot') return '<circle cx="' + f(q[0]) + '" cy="' + f(q[1]) + '" r="' + f(2.6 * K) + '"/>'; if (d.tk === 'arrow') return ''; const t = [(u[0] + n[0]) * 5 * K, (u[1] + n[1]) * 5 * K]; return ln([q[0] - t[0], q[1] - t[1]], [q[0] + t[0], q[1] + t[1]], 'tk'); };
    const arrow = (q, u, n, dir) => { const L = 9 * K, w = 2.6 * K, b = [q[0] + u[0] * L * dir, q[1] + u[1] * L * dir]; return '<polygon points="' + f(q[0]) + ',' + f(q[1]) + ' ' + f(b[0] + n[0] * w) + ',' + f(b[1] + n[1] * w) + ' ' + f(b[0] - n[0] * w) + ',' + f(b[1] - n[1] * w) + '"/>'; };
    const ext = (e, q) => ln(e, q, 'ext');
    /* đường gióng kiểu Revit: rút ngắn đầu gần vật thể (Witness Line Gap to Element) và vươn qua đường dim một đoạn; điểm bắt thật vẫn là đường gốc */
    const extG = (e, q) => { const l = Math.hypot(q[0] - e[0], q[1] - e[1]); if (l < 1) return ext(e, q); const v = [(q[0] - e[0]) / l, (q[1] - e[1]) / l], gp = Math.min(5 * K, l * 0.4), xt = 5 * K; return ln([e[0] + v[0] * gp, e[1] + v[1] * gp], [q[0] + v[0] * xt, q[1] + v[1] * xt], 'ext'); };
    if (g.radial) {
      const sO = sp2(g.O), sQ = sp2(g.q2), sS = sp2(g.q1), L2 = Math.hypot(sQ[0] - sS[0], sQ[1] - sS[1]) || 1; let w = [(sQ[0] - sS[0]) / L2, (sQ[1] - sS[1]) / L2]; if (w[0] < -1e-6 || (Math.abs(w[0]) <= 1e-6 && w[1] > 0)) w = [-w[0], -w[1]]; const nn = [-w[1], w[0]], k = 6 * K; let ang = Math.atan2(w[1], w[0]) * 180 / Math.PI;
      let h2 = head + ln(sS, sQ, 'hit') + ln(sS, sQ, 'dl') + ln([sO[0] - k, sO[1]], [sO[0] + k, sO[1]], 'dl') + ln([sO[0], sO[1] - k], [sO[0], sO[1] + k], 'dl') + arrow(sQ, w, nn, -1); if (g.diameter) h2 += arrow(sS, w, nn, 1);
      const pp = sp2(d.p), outside = Math.hypot(pp[0] - sO[0], pp[1] - sO[1]) > Math.hypot(sQ[0] - sO[0], sQ[1] - sO[1]) + 2; if (outside && !g.diameter) h2 += ln(sQ, pp, 'ext');
      const mx = (sS[0] + sQ[0]) / 2 - nn[0] * DIM_TG * 12 * K, my = (sS[1] + sQ[1]) / 2 - nn[1] * DIM_TG * 12 * K; return h2 + '<text transform="translate(' + f(mx) + ' ' + f(my) + ') rotate(' + f(ang) + ') scale(0.8 1)" text-anchor="middle">' + esc(doc.dimLabel(d, g.value, 1)) + '</text></g>';
    }
    if (g.angular) {
      const O = sp2(g.O), pts = []; for (let i = 0; i <= 24; i++) { const a = g.a0 + g.sw * i / 24; pts.push(sp2([g.O[0] + Math.cos(a) * g.r, g.O[1] + Math.sin(a) * g.r])); }
      const s1 = sp2(g.q1), s2 = sp2(g.q2), x1 = sp2(g.e1), x2 = sp2(g.e2), am = g.a0 + g.sw / 2, tp = sp2([g.O[0] + Math.cos(am) * g.r, g.O[1] + Math.sin(am) * g.r]), dv = [tp[0] - O[0], tp[1] - O[1]], dl = Math.hypot(dv[0], dv[1]) || 1;
      return head + '<polyline class="hit" fill="none" points="' + pts.map((q) => f(q[0]) + ',' + f(q[1])).join(' ') + '"/>' + ext(x1, s1) + ext(x2, s2) + '<polyline class="dl" fill="none" points="' + pts.map((q) => f(q[0]) + ',' + f(q[1])).join(' ') + '"/>'
        + '<text transform="translate(' + f(tp[0] + dv[0] / dl * 12 * K) + ' ' + f(tp[1] + dv[1] / dl * 12 * K) + ') scale(0.8 1)" text-anchor="middle">' + esc(doc.dimLabel(d, g.value, 1)) + '</text></g>';
    }
    const P = g.pts.map((p) => ({ q: sp2(p.q), e: sp2(p.e) })), s1 = P[0].q, s2 = P[P.length - 1].q, L = Math.hypot(s2[0] - s1[0], s2[1] - s1[1]) || 1, u = [(s2[0] - s1[0]) / L, (s2[1] - s1[1]) / L], n = [-u[1], u[0]];
    let h = head + ln(s1, s2, 'hit'); for (const p of P) h += extG(p.e, p.q); const xl = 5 * K; h += ln([s1[0] - u[0] * xl, s1[1] - u[1] * xl], [s2[0] + u[0] * xl, s2[1] + u[1] * xl], 'dl'); /* phần thừa của đường dim vượt qua tick hai đầu (Dimension Line Extension) */ P.forEach((p, i) => { h += tick(p.q, u, n); if (d.tk === 'arrow') h += arrow(p.q, u, n, i === 0 ? 1 : i === P.length - 1 ? -1 : 0) || ''; });
    if (d.tk === 'arrow') for (let i = 1; i < P.length - 1; i++) h += arrow(P[i].q, u, n, -1);
    const sg = g.segs; sg.forEach((x, i) => { const a = sp2(x.a), b = sp2(x.b), lx = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let uu = [(b[0] - a[0]) / lx, (b[1] - a[1]) / lx]; if (uu[0] < -1e-6 || (Math.abs(uu[0]) <= 1e-6 && uu[1] > 0)) uu = [-uu[0], -uu[1]]; const nn = [-uu[1], uu[0]]; let ang = Math.atan2(uu[1], uu[0]) * 180 / Math.PI; const alt = lx < 30 * K ? (i % 2 ? 1 : -1) * 8 * K : 0, mx = (a[0] + b[0]) / 2 + nn[0] * -DIM_TG * 12 * K + uu[0] * alt, my = (a[1] + b[1]) / 2 + nn[1] * -DIM_TG * 12 * K + uu[1] * alt; h += '<text transform="translate(' + f(mx) + ' ' + f(my) + ') rotate(' + f(ang) + ') scale(0.8 1)" text-anchor="middle">' + esc(doc.dimLabel(d, x.value, sg.length)) + '</text>'; });
    if (/sel/.test(cls || '') && d.id && P.length > 2) P.forEach((p, i) => { const ri = g.pts[i].ri; if (ri === undefined) return; const o = i === 0 ? -1 : 1, bx = p.q[0] + n[0] * 0 + u[0] * 0, by = p.q[1]; const ox = p.q[0] - (p.e[0] - p.q[0]) * 0, dxv = p.q[0] - p.e[0], dyv = p.q[1] - p.e[1], dl = Math.hypot(dxv, dyv) || 1, cx = p.q[0] + dxv / dl * 12 * K, cy = p.q[1] + dyv / dl * 12 * K; void o; void bx; void by; void ox;
      h += '<g class="dxdel" data-dx="' + ri + '" style="pointer-events:all;cursor:pointer"><title>Delete this reference from the dimension</title><circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(5.5 * K) + '" fill="#fff" stroke="#c0392b" stroke-width="1"/><path d="M' + f(cx - 2.6 * K) + ' ' + f(cy - 2.6 * K) + 'L' + f(cx + 2.6 * K) + ' ' + f(cy + 2.6 * K) + 'M' + f(cx + 2.6 * K) + ' ' + f(cy - 2.6 * K) + 'L' + f(cx - 2.6 * K) + ' ' + f(cy + 2.6 * K) + '" stroke="#c0392b" stroke-width="1.3" fill="none"/></g>'; });
    if (/sel/.test(cls || '') && d.id && P.length >= 2) { P.forEach((p, i) => { const ri = g.pts[i].ri; if (ri !== undefined) h += '<circle class="dxgrip" data-dg="' + ri + '" cx="' + f(p.e[0]) + '" cy="' + f(p.e[1]) + '" r="' + f(2.6 * K) + '" fill="#3f66c8" stroke="#fff" stroke-width="1" style="pointer-events:all;cursor:crosshair"><title>Drag to another edge to change the reference</title></circle>'; });
      if (sg.length >= 2) { const m = [(s1[0] + s2[0]) / 2 - n[0] * 22 * K, (s1[1] + s2[1]) / 2 - n[1] * 22 * K]; h += '<g class="dxeq" data-deq="' + d.id + '" style="pointer-events:all;cursor:pointer"><title>Equality (EQ)</title><rect x="' + f(m[0] - 10 * K) + '" y="' + f(m[1] - 6 * K) + '" width="' + f(20 * K) + '" height="' + f(12 * K) + '" rx="' + f(2 * K) + '" fill="' + (d.eq ? '#2457d6' : '#fff') + '" stroke="#2457d6" stroke-width="1"/><text x="' + f(m[0]) + '" y="' + f(m[1] + 3.5 * K) + '" text-anchor="middle" style="font:bold ' + f(9 * K) + 'px sans-serif;fill:' + (d.eq ? '#fff' : '#2457d6') + ';stroke:none">EQ</text></g>'; } }
    if (/sel/.test(cls || '') && d.id && d.kind !== 'angular') { const lx = s2[0] + u[0] * 16 * K, ly = s2[1] + u[1] * 16 * K, c = d.lock ? '#c0392b' : '#2457d6', k2 = 4.5 * K;
      h += '<g class="dxlock" data-dlock="' + d.id + '" style="pointer-events:all;cursor:pointer"><title>' + (d.lock ? 'Locked: click to unlock' : 'Click to lock this dimension') + '</title><rect x="' + f(lx - 6 * K) + '" y="' + f(ly - 6 * K) + '" width="' + f(12 * K) + '" height="' + f(12 * K) + '" fill="#fff" stroke="none"/><rect x="' + f(lx - k2) + '" y="' + f(ly - 0.5 * K) + '" width="' + f(2 * k2) + '" height="' + f(5 * K) + '" rx="' + f(K) + '" fill="' + (d.lock ? c : '#fff') + '" stroke="' + c + '" stroke-width="1.2"/><path d="M' + f(lx - 3 * K) + ' ' + f(ly - 0.5 * K) + 'v' + f(-2 * K) + 'a' + f(3 * K) + ' ' + f(3 * K) + ' 0 0 1 ' + f(6 * K) + ' 0' + (d.lock ? 'v' + f(2 * K) : '') + '" fill="none" stroke="' + c + '" stroke-width="1.2"/></g>'; }
    return h + '</g>';
  }
  /* ---------- bản vẽ 2D: mặt bằng vẽ bằng nét trắng theo View Range (nét đậm ở chỗ bị cắt), mặt đứng có ẩn nét khuất + đường mức ---------- */
  let planHtmlLast = '';
  const fx = (q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1);
  const elemOf = (k) => (!k ? null : k[0] === 'P' ? doc.partOf(k) : k[0] === 'f' ? doc.floor(+k.slice(1)) : k[0] === 'c' ? doc.column(+k.slice(1)) : k[0] === 't' ? doc.stair(+k.slice(1)) : k[0] === 'r' ? doc.railing(+k.slice(1)) : k[0] === 'm' ? doc.room(+k.slice(1)) : k[0] === 'a' ? doc.area(+k.slice(1)) : k[0] === 'q' ? doc.sep(+k.slice(1)) : k[0] === 'n' ? doc.note(+k.slice(1)) : k[0] === 'k' ? doc.comp(+k.slice(1)) : k[0] === 'g' ? doc.shaft(+k.slice(1)) : k[0] === 'h' ? doc.wcut(+k.slice(1)) : k[0] === 'u' ? doc.under(+k.slice(1)) : k[0] === 'v' ? doc.curtain(+k.slice(1)) : k[0] === 'l' ? doc.mline(+k.slice(1)) : k[0] === 'p' ? doc.refplane(+k.slice(1)) : k[0] === 'x' ? doc.t3d(+k.slice(1)) : k[0] === 'o' ? doc.opening(+k.slice(1)) : k[0] === 's' ? doc.section(+k.slice(1)) : null);
  const eCls = (k) => (esOn(k) ? ' sel' : '') + (S.hoverE === k ? ' hv' : '') + (() => { const E = elemOf(k); return E && doc.demolished(E) ? ' dem' : ''; })();
  const NOTE_T = { ntext: ['text', 1], ntag: ['tag', 1], nelev: ['elev', 1], ncoord: ['coord', 1], nslope: ['slope', 1], nrad: ['rad', 2], ndia: ['dia', 2], nang: ['ang', 3], narc: ['arc', 3],
    ndline: ['dline', 2], ninsul: ['insul', 2], nsym: ['symbol', 1], ndcomp: ['dcomp', 1], nvref: ['vref', 1], nkey: ['keynote', 1], nlegend: ['legend', 1],
    ntagmat: ['tag', 1], ntagroom: ['tag', 1], ntagarea: ['tag', 1], ntagmulti: ['tag', 1], ntread: ['tread', 1], nspath: ['spath', 1] };
  const TAGMODE = { ntagmat: 'mat', ntagmulti: 'multi' }, TAGREQ = { ntagroom: 'm', ntagarea: 'a', ntread: 't', nspath: 't' }, POLY_N = { nregion: 'region', ncloud: 'cloud' };
  S.nvar = null; S.rg = null;
  function noteSvg(n, cls) {
    const K = S.ann.fs / 12, f1 = (v) => v.toFixed(1), Pq = (p) => sp2(p), txt = (q, s, dx, dy, anc) => '<text class="nt" x="' + f1(q[0] + (dx || 0) * K) + '" y="' + f1(q[1] + (dy || 0) * K) + '" text-anchor="' + (anc || 'start') + '" style="font-size:' + f1(S.ann.fs * 0.5) + 'px">' + esc(s) + '</text>', ln = (a, b, c) => '<path class="' + (c || 'nl') + '" d="M' + fx(a) + 'L' + fx(b) + '"/>';
    const T = doc.noteText(n); let h = '';
    const arc = (c, r, a0, d) => { const pts = []; for (let i = 0; i <= 28; i++) { const a = a0 + d * i / 28; pts.push(Pq([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)])); } return '<path class="nl" d="M' + pts.map(fx).join('L') + '"/>'; };
    if (n.kind === 'text') h = txt(Pq(n.p), T, 0, 4, 'start');
    else if (n.kind === 'tag') { const c = doc.elemCenter(n.target); if (!c) return ''; h = ln(Pq(c), Pq(n.p)) + '<circle class="nd" cx="' + f1(Pq(c)[0]) + '" cy="' + f1(Pq(c)[1]) + '" r="' + f1(2.5 * K) + '"/>' + txt(Pq(n.p), T, 3, -3, 'start'); }
    else if (n.kind === 'elev' || n.kind === 'coord' || n.kind === 'slope') { const q = Pq(n.p), r = 4 * K; h = '<circle class="nl" cx="' + f1(q[0]) + '" cy="' + f1(q[1]) + '" r="' + f1(r) + '"/>' + ln([q[0] - r * 1.6, q[1]], [q[0] + r * 1.6, q[1]]) + ln([q[0], q[1] - r * 1.6], [q[0], q[1] + r * 1.6]) + txt(q, T, 8, -6, 'start'); }
    else if (n.kind === 'rad' || n.kind === 'dia') { const c = n.pts[0], a = n.pts[1]; if (!a) return ''; const q0 = Pq(n.kind === 'dia' ? [2 * c[0] - a[0], 2 * c[1] - a[1]] : c), q1 = Pq(a), L = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1, u = [(q1[0] - q0[0]) / L, (q1[1] - q0[1]) / L], hd = (e, sg) => ln(e, [e[0] - sg * u[0] * 7 * K + u[1] * 3 * K, e[1] - sg * u[1] * 7 * K - u[0] * 3 * K]) + ln(e, [e[0] - sg * u[0] * 7 * K - u[1] * 3 * K, e[1] - sg * u[1] * 7 * K + u[0] * 3 * K]); h = ln(q0, q1) + hd(q1, 1) + (n.kind === 'dia' ? hd(q0, -1) : '<circle class="nd" cx="' + f1(q0[0]) + '" cy="' + f1(q0[1]) + '" r="' + f1(2 * K) + '"/>') + txt([(q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2], T, 4, -5, 'start'); }
    else if (n.kind === 'ang' || n.kind === 'arc') {
      const c = n.pts[0], a = n.pts[1], b = n.pts[2]; if (!a) return ''; if (!b) return ln(Pq(c), Pq(a), 'nl dash');
      const a0 = Math.atan2(a[1] - c[1], a[0] - c[0]), a1 = Math.atan2(b[1] - c[1], b[0] - c[0]), d = ((a1 - a0 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI, ra = Math.hypot(a[0] - c[0], a[1] - c[1]), rb = Math.hypot(b[0] - c[0], b[1] - c[1]), r = n.kind === 'arc' ? ra : Math.min(ra, rb) * 0.6, mid = a0 + d / 2;
      h = ln(Pq(c), Pq(a), 'nl dash') + ln(Pq(c), Pq(b), 'nl dash') + arc(c, r, a0, d) + txt(Pq([c[0] + r * 1.12 * Math.cos(mid), c[1] + r * 1.12 * Math.sin(mid)]), T, 0, 4, 'middle');
    }
    else if (n.kind === 'dline') { if (n.pts.length < 2) return ''; const ls = n.ls && ((doc.mng && doc.mng.lineStyles) || []).find((q) => q.name === n.ls); h = '<path class="nl"' + (ls ? ' style="stroke:' + ls.color + ';stroke-width:var(--lwm' + ls.w + ',1);stroke-dasharray:' + window.__bimCtx.mg.dashOf(ls.pat) + '"' : '') + ' d="M' + fx(Pq(n.pts[0])) + 'L' + fx(Pq(n.pts[1])) + '"/>'; }
    else if (n.kind === 'insul') {
      if (n.pts.length < 2) return ''; const a = n.pts[0], b = n.pts[1], Ln = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Ln < 1) return '';
      const u = [(b[0] - a[0]) / Ln, (b[1] - a[1]) / Ln], nn = [-u[1], u[0]], w = n.w || 100, r = w / 2, pitch = w * 0.9, N = Math.max(1, Math.floor(Ln / pitch)), pp = [];
      for (let i = 0; i <= N * 16; i++) { const th = i / 16 * 2 * Math.PI, x = pitch * th / (2 * Math.PI) - r * Math.sin(th), y = -r * Math.cos(th); pp.push(Pq([a[0] + u[0] * x + nn[0] * y, a[1] + u[1] * x + nn[1] * y])); }
      h = '<path class="nl" d="M' + pp.map(fx).join('L') + '"/>' + '<path class="nl" d="M' + fx(Pq([a[0] - nn[0] * r, a[1] - nn[1] * r])) + 'L' + fx(Pq([a[0] + nn[0] * r, a[1] + nn[1] * r])) + 'M' + fx(Pq([a[0] + u[0] * N * pitch - nn[0] * r, a[1] + u[1] * N * pitch - nn[1] * r])) + 'L' + fx(Pq([a[0] + u[0] * N * pitch + nn[0] * r, a[1] + u[1] * N * pitch + nn[1] * r])) + '"/>';
    }
    else if (n.kind === 'region') {
      if (n.pts.length < 3) return ''; const P = n.pts.map(Pq), sp = mmPerPx(n.pts[0]) * 7 * K; let hd = ''; for (const [u, v] of MD.hatchLines(n.pts, 45, sp)) hd += 'M' + fx(Pq(u)) + 'L' + fx(Pq(v));
      h = '<path class="nrg" d="M' + P.map(fx).join('L') + 'Z"/>' + (hd ? '<path class="nl nrh" d="' + hd + '"/>' : '');
    }
    else if (n.kind === 'cloud') {
      if (n.pts.length < 3) return ''; const P = n.pts.map(Pq), sg = MD.shoelace(n.pts) > 0 ? 1 : -1, ar = 16 * K; let d = 'M' + fx(P[0]);
      for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], Ln = Math.hypot(B[0] - A[0], B[1] - A[1]); if (Ln < 1) continue; const m = Math.max(1, Math.round(Ln / ar)), u = [(B[0] - A[0]) / Ln, (B[1] - A[1]) / Ln], nn = [u[1] * sg, -u[0] * sg], bl = Ln / m * 0.5; for (let k = 0; k < m; k++) { const s0 = Ln * k / m, s1 = Ln * (k + 1) / m, mid = (s0 + s1) / 2; d += 'Q' + fx([A[0] + u[0] * mid + nn[0] * bl * 1.3, A[1] + u[1] * mid + nn[1] * bl * 1.3]) + ' ' + fx([A[0] + u[0] * s1, A[1] + u[1] * s1]); } }
      const rv = n.rev && window.__bimRevInfo ? window.__bimRevInfo(n.rev) : null, sh = rv ? rv.show : 'Cloud and Tag';
      h = (sh === 'None' || sh === 'Tag' ? '' : '<path class="nl ncl" d="' + d + 'Z"/>') + (rv && sh !== 'None' && sh !== 'Cloud' ? txt([P[0][0], P[0][1] - 4], '△ ' + rv.label, 0, 0) : '');
    }
    else if (n.kind === 'dcomp') {
      const q = n.p, w = n.w || 50, hh = n.h || 100, c = [[q[0] - w / 2, q[1] - hh / 2], [q[0] + w / 2, q[1] - hh / 2], [q[0] + w / 2, q[1] + hh / 2], [q[0] - w / 2, q[1] + hh / 2]].map(Pq), body = 'M' + c.map(fx).join('L') + 'Z';
      h = '<path class="nl' + (n.sym === 'steel' ? ' nsolid' : '') + '" d="' + body + (n.sym === 'timber' ? 'M' + fx(c[0]) + 'L' + fx(c[2]) + 'M' + fx(c[1]) + 'L' + fx(c[3]) : '') + '"/>' + (n.sym === 'block' ? '<circle class="nd" cx="' + f1((c[0][0] + c[2][0]) / 2) + '" cy="' + f1((c[0][1] + c[2][1]) / 2) + '" r="' + f1(Math.hypot(c[2][0] - c[0][0], c[2][1] - c[0][1]) * 0.08) + '"/>' : '');
    }
    else if (n.kind === 'symbol') {
      const q = Pq(n.p), r = 14 * K;
      if (n.sym === 'north') h = '<circle class="nl" cx="' + f1(q[0]) + '" cy="' + f1(q[1]) + '" r="' + f1(r) + '"/><path class="nl nsolid" d="M' + fx([q[0], q[1] - r * 1.5]) + 'L' + fx([q[0] - r * 0.45, q[1] + r * 0.7]) + 'L' + fx([q[0], q[1] + r * 0.25]) + 'L' + fx([q[0] + r * 0.45, q[1] + r * 0.7]) + 'Z"/>' + txt([q[0], q[1] - r * 1.65], 'N', 0, 0, 'middle');
      else if (n.sym === 'cl') h = '<path class="nl dash" d="M' + fx([q[0] - r * 2.2, q[1]]) + 'L' + fx([q[0] + r * 2.2, q[1]]) + '"/>' + txt([q[0], q[1] - 4 * K], 'CL', 0, 0, 'middle');
      else h = '<path class="nl" d="M' + fx([q[0], q[1] - r]) + 'L' + fx([q[0] + r * 0.9, q[1] + r * 0.6]) + 'L' + fx([q[0] - r * 0.9, q[1] + r * 0.6]) + 'Z"/>' + txt([q[0], q[1] + r * 0.3], n.text || '1', 0, 0, 'middle');
    }
    else if (n.kind === 'keynote' || n.kind === 'vref') {
      const q = Pq(n.p), tx = (n.kind === 'vref' ? '↗ ' : '') + T, wpx = tx.length * S.ann.fs * 0.28 + 8 * K; h = '<path class="nl" d="M' + fx([q[0] - 3 * K, q[1] - 8 * K]) + 'L' + fx([q[0] + wpx, q[1] - 8 * K]) + 'L' + fx([q[0] + wpx, q[1] + 5 * K]) + 'L' + fx([q[0] - 3 * K, q[1] + 5 * K]) + 'Z"/>' + txt(q, tx, 0, 0, 'start');
    }
    else if (n.kind === 'spath') {
      const s = doc.stair(+n.target.slice(1)); if (!s) return ''; const g = doc.stairGeom(s), pl = g.line.map(Pq), e1 = pl[pl.length - 1], e0 = pl[pl.length - 2], Ld = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]) || 1, u = [(e1[0] - e0[0]) / Ld, (e1[1] - e0[1]) / Ld], hd = 7 * K;
      h = '<path class="nl" d="M' + pl.map(fx).join('L') + '"/><circle class="nd" cx="' + f1(pl[0][0]) + '" cy="' + f1(pl[0][1]) + '" r="' + f1(2.5 * K) + '"/><path class="nl nsolid" d="M' + fx(e1) + 'L' + fx([e1[0] - u[0] * hd + u[1] * hd * 0.4, e1[1] - u[1] * hd - u[0] * hd * 0.4]) + 'L' + fx([e1[0] - u[0] * hd - u[1] * hd * 0.4, e1[1] - u[1] * hd + u[0] * hd * 0.4]) + 'Z"/>' + txt(pl[0], T + ' ' + g.n, 4, -5, 'start');
    }
    else if (n.kind === 'tread') {
      const s = doc.stair(+n.target.slice(1)); if (!s) return ''; const g = doc.stairGeom(s); if (g.form === 'ramp') return ''; let k = 0;
      for (const st of g.steps) { if (st.landing) continue; k++; const c = st.poly.reduce((o, p) => [o[0] + p[0] / st.poly.length, o[1] + p[1] / st.poly.length], [0, 0]); h += txt(Pq(c), String(k), 0, 3, 'middle'); }
    }
    else if (n.kind === 'legend') {
      const q = Pq(n.p), rs = doc.rooms.filter((r) => r.base === n.base), rh = 9 * K; h = txt(q, T, 0, 0, 'start');
      rs.forEach((r, i) => { const y = q[1] + (i + 1) * rh; h += '<rect class="nl" x="' + f1(q[0]) + '" y="' + f1(y - 6 * K) + '" width="' + f1(9 * K) + '" height="' + f1(6.5 * K) + '" style="fill:' + esc(r.color) + '"/>' + txt([q[0], y], r.name + ' — ' + (doc.polyArea(r.pts) / 1e6).toFixed(1) + ' m²', 12, 0, 'start'); });
      if (!rs.length) h += txt(q, '(no rooms on this level)', 0, rh, 'start');
    }
    return '<g class="nte' + (cls || '') + '">' + h + '</g>';
  }
  function notesSvg() {
    let h = ''; if (vis('notes')) for (const n of doc.notes) if (n.base === S.planLevel) h += noteSvg(n, eCls('n' + n.id));
    if (POLY_N[S.tool] && S.rg && S.rg.length && S.curP) h += noteSvg({ kind: S.rg.length + 1 < 3 ? 'dline' : POLY_N[S.tool], base: S.planLevel, pts: S.rg.concat([S.curP]), p: S.curP, text: '' }, ' ghostn');
    const NT = NOTE_T[S.tool]; if (NT && S.np && S.np.length && S.curP && NT[0] !== 'tag') { const need = NT[1], pts = S.np.concat([S.curP]); h += noteSvg({ kind: pts.length < need ? 'rad' : NT[0], base: S.planLevel, pts, p: S.curP, text: '' }, ' ghostn'); }
    return h;
  }
  const T3C = new Map();
  function t3dRects(t) {
    const key = t.text + '|' + t.size; if (T3C.has(key)) return T3C.get(key); const R = 28, cv = document.createElement('canvas'), cx = cv.getContext('2d'); cx.font = 'bold ' + R + 'px Arial,sans-serif'; const wpx = Math.max(4, Math.ceil(cx.measureText(t.text).width) + 4); cv.width = wpx; cv.height = Math.ceil(R * 1.4);
    cx.font = 'bold ' + R + 'px Arial,sans-serif'; cx.fillStyle = '#000'; cx.textBaseline = 'alphabetic'; cx.fillText(t.text, 2, R); const dt = cx.getImageData(0, 0, cv.width, cv.height).data, sc = t.size / R, rects = [];
    for (let y = 0; y < cv.height; y++) { let x = 0; while (x < cv.width) { if (dt[(y * cv.width + x) * 4 + 3] > 110) { let x1 = x; while (x1 < cv.width && dt[(y * cv.width + x1) * 4 + 3] > 110) x1++; rects.push({ x0: x * sc, x1: x1 * sc, z0: (R - y - 1) * sc, z1: (R - y) * sc }); x = x1; } else x++; } }
    const r = { rects, w: wpx * sc, h: cv.height * sc }; T3C.set(key, r); return r;
  }
  const t3dFrame = (t) => { const a = (t.rot || 0) * Math.PI / 180, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]]; return { u, n, W: (p, x, y) => [p[0] + u[0] * x + n[0] * y, p[1] + u[1] * x + n[1] * y] }; };
  const t3dOutline = (t) => { const r = t3dRects(t), F = t3dFrame(t); return [F.W(t.p, 0, -t.thick / 2), F.W(t.p, r.w, -t.thick / 2), F.W(t.p, r.w, t.thick / 2 + 60), F.W(t.p, 0, t.thick / 2 + 60)]; };
  function mergedBoxGeo(list) { const pos = []; for (const b of list) { const g = new T.BoxGeometry(b.sx * MM, b.sy * MM, b.sz * MM); g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(b.cx * MM, b.cy * MM, b.cz * MM), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), b.ry || 0), new T.Vector3(1, 1, 1))); const ng = g.toNonIndexed(); for (const v of ng.attributes.position.array) pos.push(v); g.dispose(); ng.dispose(); } const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.computeVertexNormals(); return out; }
  function modelPlanSvg(under) {
    let h = ''; const on = (e) => e.base === S.planLevel && ph(e);
    if (under) {
      for (const u of doc.unders) { if (u.base !== S.planLevel || !vis('unders')) continue; const k = 'u' + u.id, p0 = sp2(u.p), p1 = sp2([u.p[0] + u.w, u.p[1]]), p2 = sp2([u.p[0], u.p[1] + u.h]);
        if (u.kind === 'img') h += '<g class="und' + eCls(k) + '" opacity="' + u.opacity + '"><image href="' + u.data + '" width="1" height="1" preserveAspectRatio="none" transform="matrix(' + [p1[0] - p0[0], p1[1] - p0[1], p0[0] - p2[0], p0[1] - p2[1], p2[0], p2[1]].map((v) => v.toFixed(3)).join(' ') + ')"/><path class="ufr" d="M' + [p0, p1, [p1[0] + p2[0] - p0[0], p1[1] + p2[1] - p0[1]], p2].map(fx).join('L') + 'Z"/></g>';
        else h += '<g class="und cad' + eCls(k) + '" opacity="' + u.opacity + '"><path d="' + u.lines.map((pl) => 'M' + pl.map((q) => fx(sp2([q[0] + u.p[0], q[1] + u.p[1]]))).join('L')).join('') + '"/></g>'; }
      if (S.showRefs) for (const r of doc.refs) if (r.base === S.planLevel) h += '<g class="refl' + eCls('p' + r.id) + '"><path d="M' + fx(sp2(r.a)) + 'L' + fx(sp2(r.b)) + '"/><text x="' + sp2(r.a)[0].toFixed(1) + '" y="' + (sp2(r.a)[1] - 4).toFixed(1) + '">' + esc(r.name) + '</text></g>'; return h; }
    if (S.tool === 'mgroup' || (S.tool === 'select' && S.mgs)) { const keys = S.tool === 'mgroup' ? (S.gp || []) : (doc.mgroup(S.mgs) || { members: [] }).members; for (const k of keys) { if (k[0] === 'w') { const w = doc.wall(+k.slice(1)); if (w) { const a = sp2(w.a), b = sp2(w.b); h += '<g class="gpl"><path d="M' + fx(a) + 'L' + fx(b) + '"/></g>'; } } else { const c = doc.elemCenter(k); if (c) { const q = sp2(c); h += '<g class="gpl"><circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + (S.ann.fs * 0.6).toFixed(1) + '"/></g>'; } } } }
    if (vis('shafts')) for (const s of doc.shafts) { const a = doc.level(s.base).elev, b = doc.level(s.top).elev, z = doc.level(S.planLevel).elev; if (z < Math.min(a, b) - 1 || z > Math.max(a, b) + 1) continue; const P = s.pts.map(sp2), q = P.map(fx).join('L'); h += '<g class="shf' + eCls('g' + s.id) + '"><path d="M' + q + 'Z' + P.map((p, i) => (i < 2 ? 'M' + fx(p) + 'L' + fx(P[(i + 2) % P.length]) : '')).join('') + '"/></g>'; }
    if (vis('curtains')) for (const t of doc.curtains.filter(on)) { const cb = doc.curtainBoxes(t), n = [-cb.u[1], cb.u[0]], pp = (s, d) => sp2([t.a[0] + cb.u[0] * s + n[0] * d, t.a[1] + cb.u[1] * s + n[1] * d]); let d = 'M' + fx(pp(0, -50)) + 'L' + fx(pp(cb.L, -50)) + 'M' + fx(pp(0, 50)) + 'L' + fx(pp(cb.L, 50)); if (t.mull) for (const b of cb.boxes) if (!b.glass && b.s1 - b.s0 < cb.L) { const s = (b.s0 + b.s1) / 2; d += 'M' + fx(pp(s, -50)) + 'L' + fx(pp(s, 50)); } h += '<g class="cur' + eCls('v' + t.id) + '"><path d="' + d + '"/></g>'; }
    if ((S.tool === 'face' || S.tool === 'dormer') && S.curP) { const hf = openHostAt(S.curRaw || S.curP); if (hf) h += '<g class="shf"><path d="M' + hf.pts.map(sp2).map(fx).join('L') + 'Z" style="stroke:#06b6d4;stroke-width:3;fill:none"/></g>'; }
    if (S.tool === 'shaft' && S.shp && S.curP) { const a = S.shp, b = S.curP; let P = [a, [b[0], a[1]], b, [a[0], b[1]]]; if (S.shm === 'polygon' || S.shm === 'circle' || S.shm === 'ellipse') { const sp = S.shpts || [], need = S.shm === 'ellipse' ? 3 : 2, sh = shapePoints(S.shm, sp.slice(0, need - 1).concat(sp.length < need - 1 ? [b] : []), b); P = sh && sh.points.length > 1 ? sh.points : [a, b]; } h += '<g class="shf"><path d="M' + P.map(sp2).map(fx).join('L') + 'Z"/></g>'; }
    if (S.tool === 'curtain' && S.cup && S.curP) h += '<g class="cur"><path d="M' + fx(sp2(S.cup)) + 'L' + fx(sp2(S.curP)) + '"/></g>';
    if (vis('comps')) for (const c of doc.comps.filter(on)) h += '<g class="cmp' + eCls('k' + c.id) + '"><path class="pl" style="' + (isShd() ? 'fill:' + c.color + ';fill-opacity:.35' : 'fill:none') + '" d="M' + doc.compOutline(c).map(sp2).map(fx).join('L') + 'Z' + doc.compParts(c).map((q) => 'M' + q.poly.map(sp2).map(fx).join('L') + 'Z').join('') + '"/></g>';
    if (vis('mlines')) for (const m of doc.mlines.filter(on)) h += '<g class="mln' + eCls('l' + m.id) + '"><path d="M' + fx(sp2(m.a)) + 'L' + fx(sp2(m.b)) + '" style="stroke:' + mlStyleCss(m, eCls('l' + m.id)) + '"/></g>';
    if (vis('t3d')) for (const t of doc.texts3d.filter(on)) { const o = t3dOutline(t), q = sp2(t.p), K = S.ann.fs * 0.9; h += '<g class="t3d' + eCls('x' + t.id) + '"><path d="M' + o.map(sp2).map(fx).join('L') + 'Z"/><text transform="translate(' + q[0].toFixed(1) + ' ' + (q[1] - 3).toFixed(1) + ') rotate(' + (-(t.rot || 0)).toFixed(1) + ')" style="font-size:' + K.toFixed(1) + 'px">' + esc(t.text) + '</text></g>'; }
    if (S.tool === 'comp' && S.curP) { const g = S.cmp.kind === 'fam' ? { kind: 'fam', fam: S.cmp.fam, ftype: S.cmp.ftype, fp: {}, p: S.curP, rot: S.cmp.rot } : { p: S.curP, rot: S.cmp.rot, w: doc.COMP_DEF(S.cmp.kind).w, d: doc.COMP_DEF(S.cmp.kind).d }; h += '<g class="cmp ghostok"><path class="pl" d="M' + doc.compOutline(g).map(sp2).map(fx).join('L') + 'Z"/></g>'; }
    if (DKCFG[S.tool] && S.curP) h += dkPreviewHtml(S.tool);
    return h;
  }
  const rmOn = (r) => r.base === S.planLevel && ph(r);
  function roomsFill() {
    let h = '';
    if (vis('rooms')) for (const r of doc.rooms.filter(rmOn)) h += '<g class="rm' + eCls('m' + r.id) + '"><path class="rmf" style="fill:' + r.color + '" d="M' + r.pts.map(sp2).map(fx).join('L') + 'Z"/></g>';
    if (vis('areas')) for (const r of doc.areas.filter(rmOn)) h += '<g class="ar' + eCls('a' + r.id) + '"><path class="arf" d="M' + r.pts.map(sp2).map(fx).join('L') + 'Z"/></g>';
    for (const s of doc.seps) if (s.base === S.planLevel) h += '<g class="sepl' + eCls('q' + s.id) + '"><path d="M' + fx(sp2(s.a)) + 'L' + fx(sp2(s.b)) + '"/></g>';
    return h;
  }
  function roomsText() {
    let h = ''; const tx = (p, lines) => { const q = sp2(p); return lines.map((t, i) => '<text class="' + t[1] + '" x="' + q[0].toFixed(1) + '" y="' + (q[1] + (i - (lines.length - 1) / 2) * 13 + 4).toFixed(1) + '" text-anchor="middle">' + esc(t[0]) + '</text>').join(''); };
    if (vis('rooms')) for (const r of doc.rooms.filter(rmOn)) if (r.tag) h += '<g class="rmt">' + tx(doc.labelPoint(r.pts), [[r.name, 'b'], ['(' + r.num + ')', ''], [f2(doc.polyArea(r.pts) / 1e6) + ' m²', '']]) + '</g>';
    if (vis('areas')) for (const r of doc.areas.filter(rmOn)) if (r.tag) h += '<g class="rmt art">' + tx(doc.labelPoint(r.pts), [[(r.name || r.scheme), 'b'], [f2(doc.polyArea(r.pts) / 1e6) + ' m²', '']]) + '</g>';
    if (S.rprev && (S.tool === 'room' || S.tool === 'area' || S.tool === 'ceilplace')) h += '<g class="pw proj ghostok"><path class="pl" d="M' + S.rprev.map(sp2).map(fx).join('L') + 'Z"/></g>';
    return h + notesSvg();
  }
  /* tường cong trên mặt bằng: vẽ bằng cung SVG thật (lệnh A), không chia đoạn */
  function arcPlanPath(w) {
    const F = doc.arcFaces(w); if (!F) return null; const f = (q) => q[0].toFixed(2) + ' ' + q[1].toFixed(2), at = (r, t) => sp2(doc.arcPt(F, r, t)), C = sp2(F.c);
    const p0 = at(F.rl, 0), pm = at(F.rl, 0.5), p1 = at(F.rl, 1), cr = (pm[0] - p0[0]) * (p1[1] - pm[1]) - (pm[1] - p0[1]) * (p1[0] - pm[0]), sw = cr > 0 ? 1 : 0;
    const R = (r) => Math.hypot(at(r, 0)[0] - C[0], at(r, 0)[1] - C[1]), n = Math.max(1, Math.ceil(Math.abs(F.sw) / (Math.PI / 3)) /* mỗi lệnh A ≤ 60°: nửa vòng tròn đi một lệnh A rất nhạy với sai số làm tròn, tâm cung bị lệch vài px */);
    /* cung từ f=0→1 (hoặc 1→0 khi rev) ở bán kính r; không có lệnh M đầu */
    if (F.ell) { /* elip: đường liền dạng polyline mịn theo mức zoom (số mốc tự tăng khi phóng to) */
      const N = doc.arcSteps(F), pl = (r, rev) => { let d = ''; for (let i = 1; i <= N; i++) d += 'L' + f(at(r, rev ? 1 - i / N : i / N)); return d; }, e0 = at(F.rl, 0), e1 = at(F.rl, 1), g0 = at(F.rr, 0), g1 = at(F.rr, 1);
      let ln = 'M' + f(e0) + pl(F.rl, false) + 'M' + f(g0) + pl(F.rr, false); if (!doc.capJoined(w, 'a')) ln += 'M' + f(e0) + 'L' + f(g0); if (!doc.capJoined(w, 'b')) ln += 'M' + f(e1) + 'L' + f(g1);
      return { fill: 'M' + f(e0) + pl(F.rl, false) + 'L' + f(g1) + pl(F.rr, true) + 'Z', line: ln, mark: '' };
    }
    const run = (r, rev) => { const Rr = R(r).toFixed(3); let d = ''; for (let i = 1; i <= n; i++) { const t = rev ? 1 - i / n : i / n; d += 'A' + Rr + ' ' + Rr + ' 0 0 ' + (rev ? 1 - sw : sw) + ' ' + f(at(r, t)); } return d; };
    const q0 = at(F.rr, 0), q1 = at(F.rr, 1);
    const fill = 'M' + f(p0) + run(F.rl, false) + 'L' + f(q1) + run(F.rr, true) + 'Z';
    let line = 'M' + f(p0) + run(F.rl, false) + 'M' + f(q0) + run(F.rr, false); if (!doc.capJoined(w, 'a')) line += 'M' + f(p0) + 'L' + f(q0); if (!doc.capJoined(w, 'b')) line += 'M' + f(p1) + 'L' + f(q1);
    const k = 7, mark = '<path class="acm" d="M' + f([C[0] - k, C[1]]) + 'L' + f([C[0] + k, C[1]]) + 'M' + f([C[0], C[1] - k]) + 'L' + f([C[0], C[1] + k]) + '"/>';
    return { fill, line, mark };
  }
  function planUnderlay() {
    const up = doc.viewProp('plan' + S.planLevel); let b = +up.ulBase;
    if (!b && S.rf && S.tool === 'rooffp') { /* Revit: đang vẽ mái ở tầng trên → tạm hiện tầng dưới làm underlay để bắt điểm vào tường tầng dưới */ const cur = doc.level(S.planLevel), lo = cur ? doc.levels.filter((l) => l.elev < cur.elev).sort((x, y) => y.elev - x.elev)[0] : null; if (lo) b = lo.id; }
    if (!b || b === S.planLevel || !doc.level(b) || !vis('walls')) return '';
    let d = ''; for (const w of doc.walls) { if (w.base !== b || !ph(w)) continue; d += 'M' + doc.wallPolygon(w).map(sp2).map(fx).join('L') + 'Z'; }
    return d ? '<g class="ulw' + (up.ulDir === 'up' ? ' up' : '') + '"><path d="' + d + '"/></g>' : '';
  }
  function topoPlan(f, sp2) {
    if (f.tin === undefined && !(f.subs || []).length && S.topoEdit !== f.id) return ''; let h = '';
    try {
      const sel = S.esel === 'f' + f.id || S.topoEdit === f.id, C = doc.topoContours(f), t = doc.topoTin(f);
      for (const c of C) { const d = c.segs.map(([a, b]) => 'M' + fx(sp2(a)) + 'L' + fx(sp2(b))).join(''); if (d) h += '<path style="fill:none;stroke:' + (c.primary ? '#7a5a2e' : '#a98d5e') + ';stroke-width:' + (c.primary ? 1.1 : 0.5) + '" d="' + d + '"/>'; }
      for (const sd of f.subs || []) h += '<path style="fill:' + sd.color + ';fill-opacity:.45;stroke:#8a6b2e;stroke-width:1.2" d="M' + sd.pts.map(sp2).map(fx).join('L') + 'Z"/>';
      if (S.tool === 'topoSubdiv' && S.topoSd && S.topoSd.length) h += '<path style="fill:none;stroke:#3f66c8;stroke-width:1.5;stroke-dasharray:5 3" d="M' + S.topoSd.map(sp2).map(fx).join('L') + (S.curP ? 'L' + fx(sp2(S.curP)) : '') + '"/>';
      if (sel || S.tool === 'topoPt' || S.tool === 'topoSplit' || S.tool === 'topoSub' || S.tool === 'topoDel') {
        for (const [i, j] of t.splits) { const a = t.pts[i], b = t.pts[j]; if (a && b) h += '<path style="fill:none;stroke:#c0392b;stroke-width:1.4;stroke-dasharray:6 3" d="M' + fx(sp2([a[0], a[1], a[2]])) + 'L' + fx(sp2([b[0], b[1], b[2]])) + '"/>'; }
        t.pts.forEach((p, i) => { const q = sp2([p[0], p[1]]); h += '<g class="topo-pt" data-ti="' + i + '"><circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + (p[3] === 1 ? 4 : 5) + '" style="fill:' + (p[3] === 1 ? '#fff' : '#3f66c8') + ';stroke:#1b2d63;stroke-width:1"/></g>'; });
      }
    } catch (e) { /* bỏ qua */ }
    return h;
  }
  function planUnder(z) {
    let h = ''; if (!vis('floors')) return h;
    for (const f of doc.floors.filter(ph)) { if (S.cpv ? f.sub !== 'ceiling' || f.base !== S.planLevel : f.sub === 'ceiling') continue; if (S.cpv) { const gl = f.cty ? doc.ceilGridLines(f) : []; h += '<g class="pw proj' + eCls('f' + f.id) + '"><path class="pl" style="fill:#e9e6df;fill-opacity:.55;stroke:#7d7a70;stroke-dasharray:8 3" d="M' + f.pts.map(sp2).map(fx).join('L') + 'Z"/>' + (gl.length ? '<path style="fill:none;stroke:#9a968a;stroke-width:.6" d="' + gl.map(([a, b]) => 'M' + fx(sp2(a)) + 'L' + fx(sp2(b))).join('') + '"/>' : '') + '</g>'; continue; } let c = doc.classZ(doc.floorZv(f), S.planLevel, z); if (c === 'beyond') c = 'proj'; if (!c && f.base === S.planLevel && (f.sub === 'topo' || f.sub === 'prop')) c = 'proj'; const sst = f.sub === 'topo' ? ' style="fill:#8aa968;fill-opacity:.28;stroke:#5c7a45"' : f.sub === 'prop' ? ' style="fill:none;stroke:#d9453f;stroke-width:1.6;stroke-dasharray:10 3 2 3"' : f.sub === 'mass' ? ' style="fill:#9ec8e6;fill-opacity:.3;stroke:#4d86b0"' : ''; if (c) { h += '<g class="pw ' + c + eCls('f' + f.id) + '"><path class="pl"' + sst + ' d="M' + f.pts.map(sp2).map(fx).join('L') + 'Z"/>'; if (f.sub === 'topo') h += topoPlan(f, sp2);
      if (f.sub === 'roof' && f.form === 'fp') { const F = doc.roofFacets(f); if (F && F.facets) for (const fc of F.facets) h += '<path class="pl" d="M' + fc.poly.map(sp2).map(fx).join('L') + 'Z"/>'; } /* đường sống mái / diềm / máng nước */
      h += '</g>'; } }
    return h;
  }
  /* ký hiệu cửa trong mặt bằng: khoét nền chỗ cửa, hai mép cửa, cửa sổ có 4 nét, cửa đi có cánh và cung mở */
  function openSym(o, g, cls, extra) {
    const pt = (b, du, dn) => sp2([b[0] + g.u[0] * du + g.n[0] * dn, b[1] + g.u[1] * du + g.n[1] * dn]), hi = Math.max(g.eL, g.eR), lo = Math.min(g.eL, g.eR), pf = (q) => fx(q), ln = (p, q) => 'M' + pf(p) + 'L' + pf(q);
    const F = g.arc, aP = F ? (f, dn) => sp2(doc.arcPt(F, F.sw >= 0 ? F.r - dn : F.r + dn, f)) : null, aLn = F ? (dn, a, b) => { const k = Math.max(2, Math.ceil(Math.abs(F.sw) * (b - a) / (Math.PI / 36))), o2 = []; for (let i = 0; i <= k; i++) o2.push(aP(a + (b - a) * i / k, dn)); return 'M' + o2.map(pf).join('L'); } : null; /* tường cong: mọi nét chạy theo cung, má cửa hướng tâm */
    const cov = F ? '<path class="ocov" d="' + aLn(hi + 3, g.f0, g.f1) + 'L' + aLn(lo - 3, g.f1, g.f0).slice(1) + 'Z"/>' : '<path class="ocov" d="M' + [pt(g.p0, 0, hi + 3), pt(g.p1, 0, hi + 3), pt(g.p1, 0, lo - 3), pt(g.p0, 0, lo - 3)].map(pf).join('L') + 'Z"/>';
    let d = F ? ln(aP(g.f0, lo), aP(g.f0, hi)) + ln(aP(g.f1, lo), aP(g.f1, hi)) : ln(pt(g.p0, 0, lo), pt(g.p0, 0, hi)) + ln(pt(g.p1, 0, lo), pt(g.p1, 0, hi)), arc = '';
    if (o.kind === 'window' && o.open) { /* lỗ mở: chỉ có má */ } else if (o.kind === 'window') { const t = hi - lo; for (const dn of (doc.viewProp(vkey()).detail === 'coarse' ? [lo, hi] : [lo, hi, (lo + hi) / 2 - t / 6, (lo + hi) / 2 + t / 6])) d += F ? aLn(dn, g.f0, g.f1) : ln(pt(g.p0, 0, dn), pt(g.p1, 0, dn)); }
    else {
      const A0 = F ? doc.arcPt(F, F.r, g.f0) : g.p0, A1 = F ? doc.arcPt(F, F.r, g.f1) : g.p1, hg = o.hand >= 0 ? A0 : A1, ot = o.hand >= 0 ? A1 : A0, sd = o.swing >= 0 ? 1 : -1, H = pt(hg, 0, 0), Ee = pt(hg, 0, sd * o.w), O = pt(ot, 0, 0), r = Math.hypot(Ee[0] - H[0], Ee[1] - H[1]), cr = (Ee[0] - H[0]) * (O[1] - H[1]) - (Ee[1] - H[1]) * (O[0] - H[0]);
      d += ln(H, Ee); arc = '<path class="pl arc" d="M' + pf(Ee) + 'A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 0 ' + (cr > 0 ? 1 : 0) + ' ' + pf(O) + '"/>';
    }
    return { cov, sym: '<g class="pw ' + cls + ' opn' + (extra || '') + '"><path class="pl" d="' + d + '"/>' + arc + '</g>' };
  }
  function planOver(z) {
    let h = '', cov = '', sym = '';
    if (vis('railings')) for (const r of doc.railings.filter(ph)) {
      const cls = doc.classZ(doc.railZ(r), S.planLevel, z); if (!cls || cls === 'beyond') continue; const P = doc.railPoly(r).map(sp2).map(fx).join('L');
      h += '<g class="pw ' + (cls === 'cut' ? 'cut' : cls) + eCls('r' + r.id) + (doc.demolished(r) ? ' dem' : '') + '"><path class="pf" style="fill:' + r.color + ';fill-opacity:.85" d="M' + P + 'Z"/><path class="pl" d="M' + P + 'Z"/></g>';
    }
    if (vis('stairs')) for (const s of doc.stairs.filter(ph)) {
      const cls = doc.classZ(doc.stairZ(s), S.planLevel, z); if (!cls || cls === 'beyond') continue; const g = doc.stairGeom(s), Q = (p) => fx(sp2(p));
      h += '<g class="pw ' + (cls === 'cut' ? 'proj' : cls) + eCls('t' + s.id) + (doc.demolished(s) ? ' dem' : '') + '"><path class="pf" style="fill:' + s.color + ';fill-opacity:' + (isShd() ? '.5' : '0') + '" d="' + g.steps.map((st) => 'M' + st.poly.map(Q).join('L') + 'Z').join('') + '"/><path class="pl" d="' + (g.form === 'ramp' ? 'M' + g.outline.map(Q).join('L') + 'Z' : g.steps.map((st) => 'M' + st.poly.map(Q).join('L') + 'Z').join('')) + 'M' + g.line.map(Q).join('L') + '"/></g>';
    }
    if (vis('columns')) for (const c of doc.columns.filter(ph)) {
      const cls = doc.classZ(doc.columnZ(c), S.planLevel, z); if (!cls) continue; const P = doc.columnPolygon(c).map(sp2).map(fx).join('L'), fill = isShd() ? ' style="fill:' + c.color + ';fill-opacity:.85"' : '';
      h += '<g class="pw ' + cls + eCls('c' + c.id) + '">' + (cls === 'cut' ? '<path class="pf"' + fill + ' d="M' + P + 'Z"/>' : '') + '<path class="pl" d="M' + P + 'Z"/></g>';
    }
    for (const o of doc.openings.filter(ph)) {
      if (!vis(o.kind === 'door' ? 'doors' : 'windows')) continue; const w = doc.wall(o.wall), g = doc.openingGeom(o), wc = w && doc.planClass(w, S.planLevel, z); if (!g || !wc) continue;
      const r = openSym(o, g, wc === 'beyond' ? 'beyond' : 'proj', eCls('o' + o.id)); cov += r.cov; sym += r.sym;
    }
    if ((S.tool === 'door' || S.tool === 'window') && S.og) {
      const k = S.tool, o = Object.assign({ id: 0, kind: k, wall: S.og.w.id, t: S.og.t, hand: S.ohand || 1, swing: S.og.swing }, odefOf(k)), L = doc.length(S.og.w); o.t = Math.max(o.w / 2, Math.min(L - o.w / 2, o.t));
      const g = doc.openingGeom(o), ok = doc._openFits(o, o.t, 0); if (g) { const r = openSym(o, g, 'proj', ok ? ' ghostok' : ' ghostbad'); cov += r.cov; sym += r.sym; }
    }
    if (S.view === 'plan' && (doc.locks || []).length && (S.tool === 'align' || S.tool === 'select')) for (const m of lockMarks()) { const q = sp2(m.p); h += '<g transform="translate(' + fx(q) + ')" style="pointer-events:none"><rect x="-7" y="-1" width="14" height="10" rx="2" fill="#2563eb" stroke="#fff" stroke-width="1"/><path d="M-4 -1v-3a4 4 0 0 1 8 0v3" fill="none" stroke="#2563eb" stroke-width="2"/></g>'; }
    if (S.tool === 'align' && S.view === 'plan') { const ln = (c, col, da) => '<path d="M' + fx(sp2(c.a)) + 'L' + fx(sp2(c.b)) + '" style="fill:none;stroke:' + col + ';stroke-width:3.5;stroke-dasharray:' + da + ';vector-effect:non-scaling-stroke"/>'; if (S.alr) h += '<g>' + ln(S.alr, '#ffb020', 'none') + '</g>'; if (S.alh && !(S.alr && alKey(S.alr) === alKey(S.alh))) h += '<g>' + ln(S.alh, '#4ade80', '8 5') + '</g>'; }
    if (S.tool === 'column' && S.curP) { const P = doc.columnPolygon(Object.assign({ p: S.curP, rot: 0 }, S.cdef)).map(sp2).map(fx).join('L'); h += '<g class="pw proj ghostok"><path class="pl" d="M' + P + 'Z"/></g>'; }
    if (S.tool === 'railing' && S.rp && S.curP) { const pv = doc.railPoly({ a: S.rp, b: S.curP, t: S.rdef.t }); h += '<g class="pw proj ghostok"><path class="pl" d="M' + pv.map(sp2).map(fx).join('L') + 'Z"/></g>'; }
    if (S.tool === 'stair' && S.stp && S.curP) { const a0 = S.stp, b0 = S.curP; if (Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) > 50) { const g = doc.stairGeom({ a: a0, b: b0, w: S.sdef.w, base: S.planLevel, baseOff: 0, top: 'unc', h: S.sdef.h, riser: S.sdef.riser, form: S.sdef.form, flip: S.sdef.flip }); h += '<g class="pw proj ghostok"><path class="pl" d="' + g.steps.map((st) => 'M' + st.poly.map(sp2).map(fx).join('L') + 'Z').join('') + '"/></g>'; } }
    if (S.tool === 'rooffp') h += rfSvg();
    h += wcPlanOutlines(); if (S.wc) h += wcPlanSvg();
    if ((S.tool === 'face' || S.tool === 'dormer') && S.fsHp && S.view === 'plan') h += '<path d="M' + S.fsHp.map(sp2).map(fx).join('L') + 'Z" style="fill:rgba(34,197,94,.35);stroke:#16a34a;stroke-width:1.6;vector-effect:non-scaling-stroke;pointer-events:none"/>';
    if (S.tool === 'floor' && S.fp && S.fp.length && S.curP) {
      const pts = S.fshape === 'rect' ? (() => { const a0 = S.fp[0], b0 = S.curP; return [[a0[0], a0[1]], [b0[0], a0[1]], [b0[0], b0[1]], [a0[0], b0[1]]]; })() : isShp(S.fshape) && S.fshape !== 'rect' ? ((skPoints(S.fshape, S.fp, S.curP) || { points: S.fp }).points) : S.fp.concat([S.curP]);
      h += '<g class="pw proj ghostok"><path class="pl" d="M' + pts.map(sp2).map(fx).join('L') + (S.fshape === 'rect' || pts.length > 2 ? 'Z' : '') + '"/></g>';
    }
    if ((S.tool === 'move' || S.tool === 'copy') && S.emv && S.curP) { const a = sp2(S.emv.base), b = sp2(S.curP); h += '<g class="sec ghostok"><path class="sl" d="M' + fx(a) + 'L' + fx(b) + '"/></g>'; }
    if (vis('sections')) {
      const arrow = mmPerPx([0, 0]) * 16, one = (s, cls) => {
        const a = s.flip ? s.b : s.a, b = s.flip ? s.a : s.b, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], f = [-r[1], r[0]], P = (p) => fx(sp2(p));
        const tri = (e) => 'M' + P(e) + 'L' + P([e[0] + f[0] * arrow - r[0] * arrow * 0.35, e[1] + f[1] * arrow - r[1] * arrow * 0.35]) + 'L' + P([e[0] + f[0] * arrow + r[0] * arrow * 0.35, e[1] + f[1] * arrow + r[1] * arrow * 0.35]) + 'Z';
        const m = sp2([(a[0] + b[0]) / 2 - f[0] * arrow * 0.9, (a[1] + b[1]) / 2 - f[1] * arrow * 0.9]);
        return '<g class="sec ' + cls + '"><path class="sl" d="M' + P(a) + 'L' + P(b) + '"/><path class="sa" d="' + tri(a) + tri(b) + '"/><path class="sl" style="stroke-dasharray:none" d="M' + P(a) + 'L' + P([a[0] + f[0] * arrow, a[1] + f[1] * arrow]) + 'M' + P(b) + 'L' + P([b[0] + f[0] * arrow, b[1] + f[1] * arrow]) + '"/><text x="' + m[0].toFixed(1) + '" y="' + m[1].toFixed(1) + '">' + esc(s.name) + '</text></g>';
      };
      for (const s of doc.sections) h += one(s, eCls('s' + s.id).trim());
      if (S.tool === 'section' && S.secp && S.curP) h += one({ a: S.secp, b: S.curP, name: '', flip: false }, 'ghostok');
    }
    if (S.view === 'plan' && (S.tool === 'split' || S.tool === 'splitg') && S.pvP && S.hoverW !== null) { /* xem trước đường cắt (dao) */
      const w = doc.wall(S.hoverW); if (w) { const L = doc.length(w), t = doc.tOnWall(w, S.pvP), g = S.tool === 'splitg' ? S.sgap / 2 : 0, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], E = doc.edges(w), ext = Math.max(Math.abs(E.eL), Math.abs(E.eR)) + 180;
        const bad = t - g < 50 || t + g > L - 50 || doc.openingsOf(w.id).some((o) => o.t + o.w / 2 > t - g && o.t - o.w / 2 < t + g), at = (tt, d) => sp2([w.a[0] + u[0] * tt + n[0] * d, w.a[1] + u[1] * tt + n[1] * d]);
        const ln = (tt) => 'M' + fx(at(tt, -ext)) + 'L' + fx(at(tt, ext)); h += '<g class="knife' + (bad ? ' bad' : '') + '"><path d="' + (g ? ln(t - g) + ln(t + g) : ln(t)) + '"/>' + (g ? '<path class="kg" d="M' + [at(t - g, -E.eR), at(t + g, -E.eR), at(t + g, E.eL), at(t - g, E.eL)].map(fx).join('L') + 'Z"/>' : '') + '</g>'; } }
    if (S.view === 'plan' && S.tool === 'trim' && S.mp && S.pvP && S.hoverW !== null && S.hoverW !== S.mp.id) { /* xem trước nối góc: hai tường sau khi cắt/kéo tới giao điểm */
      const A = doc.wall(S.mp.id), B = doc.wall(S.hoverW); if (A && B) { const bk = [A.a.slice(), A.b.slice(), B.a.slice(), B.b.slice()]; let ok = false, PA = null, PB = null; try { ok = doc.trimCorner(A.id, S.mp.p, B.id, S.pvP); if (ok) { PA = doc.wallPolygon(A).map(sp2); PB = doc.wallPolygon(B).map(sp2); } } finally { A.a = bk[0]; A.b = bk[1]; B.a = bk[2]; B.b = bk[3]; }
        if (ok) for (const P of [PA, PB]) h += '<g class="trpv"><path d="M' + P.map(fx).join('L') + 'Z"/></g>'; else h += '<g class="trpv bad"><path d="M' + doc.wallPolygon(B).map(sp2).map(fx).join('L') + 'Z"/></g>'; } }
    if (S.view === 'plan') { /* ghim 📌 và đường đo */
      for (const k of doc.pinKeys()) { const e = doc.elemOf(k); if (!e || (e.base != null && e.base !== S.planLevel) || !hidOk(e)) continue; const c = doc.elemCenter(k); if (!c) continue; const q = sp2(c); h += '<text class="pin" x="' + q[0].toFixed(1) + '" y="' + q[1].toFixed(1) + '" text-anchor="middle">📌</text>'; }
      if (S.msr || (S.tool === 'measure' && S.tk)) { const A = S.msr ? S.msr.a : S.tk, B = S.msr ? S.msr.b : (S.curP || A), qa = sp2(A), qb = sp2(B); h += '<g class="msr"><path d="M' + fx(qa) + 'L' + fx(qb) + '"/><circle cx="' + qa[0].toFixed(1) + '" cy="' + qa[1].toFixed(1) + '" r="3"/><circle cx="' + qb[0].toFixed(1) + '" cy="' + qb[1].toFixed(1) + '" r="3"/><text x="' + ((qa[0] + qb[0]) / 2).toFixed(1) + '" y="' + ((qa[1] + qb[1]) / 2 - 6).toFixed(1) + '" text-anchor="middle">' + Math.round(Math.hypot(B[0] - A[0], B[1] - A[1])) + '</text></g>'; }
    }
    return h + cov + sym;
  }
  /* ---------- Extents: vùng cắt view, cắt ghi chú, hộp phạm vi ---------- */
  function scRect(r) { const a = sp2([r[0], r[1]]), b = sp2([r[2], r[3]]); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }
  const rectEl = (r, cls) => { const q = scRect(r); return '<rect class="' + cls + '" x="' + q[0].toFixed(1) + '" y="' + q[1].toFixed(1) + '" width="' + (q[2] - q[0]).toFixed(1) + '" height="' + (q[3] - q[1]).toFixed(1) + '"/>'; };
  const clipEl = (id, r) => { const q = scRect(r); return '<clipPath id="' + id + '"><rect x="' + q[0].toFixed(1) + '" y="' + q[1].toFixed(1) + '" width="' + (q[2] - q[0]).toFixed(1) + '" height="' + (q[3] - q[1]).toFixed(1) + '"/></clipPath>'; };
  function cropSvg(lv) {
    let h = '';
    for (const sb of doc.scopes) { if (!doc.scopeVisible(sb.id, 'plan' + lv)) continue; const r = [sb.x0, sb.y0, sb.x1, sb.y1], q = scRect(r); h += '<g class="scp' + (S.scsel === sb.id ? ' sel' : '') + (S.hoverS === sb.id ? ' hv' : '') + '">' + rectEl(r, 'scb') + '<text x="' + (q[0] + 6).toFixed(1) + '" y="' + (q[1] + 14).toFixed(1) + '">' + esc(sb.name) + '</text>'; if (S.scsel === sb.id) { const mx = (q[0] + q[2]) / 2, my = (q[1] + q[3]) / 2; for (const [x, y, dx, dy] of [[q[0], my, -1, 0], [q[2], my, 1, 0], [mx, q[1], 0, -1], [mx, q[3], 0, 1]]) { const ax = x + dx * 4, ay = y + dy * 4, f = (u, v) => (ax + dx * u - dy * v).toFixed(1) + ' ' + (ay + dy * u + dx * v).toFixed(1); h += '<path class="sga" d="M' + f(7, 0) + 'L' + f(-4, 7) + 'L' + f(-4, -7) + 'Z"/>'; } } h += '</g>'; }
    if (S.tool === 'scope' && S.scp && S.curP) h += '<g class="scp ghost">' + rectEl([S.scp[0], S.scp[1], S.curP[0], S.curP[1]], 'scb') + '</g>';
    const cr = doc.crop(lv);
    if (cr.on && cr.show) {
      const r = doc.cropRect(lv), q = scRect(r), mx = (q[0] + q[2]) / 2, my = (q[1] + q[3]) / 2; h += '<g class="crp' + (cr.scope ? ' lock' : '') + (S.hoverC && S.hoverC[0] !== 's' ? ' hv' : '') + '">' + rectEl(r, 'crb');
      if (cr.annot) h += rectEl(doc.annotRect(lv), 'acb');
      if (!cr.scope) for (const [x, y] of [[q[0], my], [q[2], my], [mx, q[1]], [mx, q[3]]]) h += '<circle class="crg" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="5"/>';
      h += '</g>';
    }
    return h;
  }
  /* cạnh khung cắt gần con trỏ (≤7px): {k:'c'|'a', e:'l'|'r'|'t'|'b'}; 'c' = khung cắt view (không kéo được khi gắn hộp phạm vi), 'a' = khung cắt ghi chú (kéo để đổi lề) */
  /* chọn hộp phạm vi: bấm gần cạnh (≤7px) trong Mặt bằng hoặc 3D */
  let scEdgeHit = -1; /* cạnh scope box (0–11) mà hitScope vừa trúng, 3D */
  function hitScope(e) {
    if ((S.view !== 'plan' && S.view !== '3d') || S.tool !== 'select') return 0; placeCamera(); const rc = canvas.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top; let best = 0, bd = 10; scEdgeHit = -1;
    const seg = (a, b) => { const ab = [b[0] - a[0], b[1] - a[1]], L2 = ab[0] * ab[0] + ab[1] * ab[1] || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * ab[0] + (y - a[1]) * ab[1]) / L2)); return Math.hypot(x - a[0] - ab[0] * t, y - a[1] - ab[1] * t); };
    let wallFirst = false; if (S.view === 'plan' && !S.scsel) { setNdc(e); raycaster.setFromCamera(ndc, cam); wallFirst = !!hit2d(e) || !!raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh), false)[0]; } /* tường / cấu kiện nằm trên cạnh scope box: ưu tiên chọn tường */
    for (const sb of doc.scopes) {
      if (!doc.scopeVisible(sb.id, S.view === '3d' ? '3d' : 'plan' + S.planLevel)) continue; const zb = sb.z0 || 0, zs = S.view === '3d' ? [zb, zb + sb.h] : [0], C = (z) => [[sb.x0, sb.y0], [sb.x1, sb.y0], [sb.x1, sb.y1], [sb.x0, sb.y1]].map((q) => proj3(q[0], q[1], z));
      if (!wallFirst) for (const z of zs) { const c = C(z); for (let i = 0; i < 4; i++) { const d = seg(c[i], c[(i + 1) % 4]); if (d < bd) { bd = d; best = sb.id; scEdgeHit = (z === zb ? 0 : 4) + i; } } }
      if (zs.length === 2) { const c0 = C(zb), c1 = C(zb + sb.h); for (let i = 0; i < 4; i++) { const d = seg(c0[i], c1[i]); if (d < bd) { bd = d; best = sb.id; scEdgeHit = 8 + i; } } }
    }
    if (!best && S.view === 'plan') { /* bấm vào trong hộp (không trúng tường/cấu kiện) → chọn hộp nhỏ nhất chứa điểm; bỏ qua hộp mặc định quá lớn */
      const raw = groundAt(e); if (raw && !hit2d(e)) { setNdc(e); raycaster.setFromCamera(ndc, cam); const wh = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh), false)[0]; let ba = Infinity;
        if (!wh) for (const sb of doc.scopes) { if (sb.x1 - sb.x0 > 50000 || !doc.scopeVisible(sb.id, 'plan' + S.planLevel) || !doc.inRect([sb.x0, sb.y0, sb.x1, sb.y1], raw)) continue; const a = (sb.x1 - sb.x0) * (sb.y1 - sb.y0); if (a < ba) { ba = a; best = sb.id; } } }
    }
    return best;
  }
  function cropGripAt(e) {
    if (S.view !== 'plan' || S.tool !== 'select') return null; const lv = S.planLevel, cr = doc.crop(lv), sbx = S.scsel ? doc.scope(S.scsel) : null; if ((!cr.on || !cr.show) && !sbx) return null;
    placeCamera(); const rc = canvas.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top, tol = 7;
    const test = (r, k) => {
      const q = scRect(r), inX = x >= q[0] - tol && x <= q[2] + tol, inY = y >= q[1] - tol && y <= q[3] + tol, c = [[Math.abs(x - q[0]), 'l', inY], [Math.abs(x - q[2]), 'r', inY], [Math.abs(y - q[1]), 't', inX], [Math.abs(y - q[3]), 'b', inX]].filter((v) => v[0] <= tol && v[2]).sort((a, b) => a[0] - b[0])[0];
      return c ? { k, e: c[1] } : null;
    };
    return (sbx && test([sbx.x0, sbx.y0, sbx.x1, sbx.y1], 's')) || (cr.on && cr.show && ((!cr.scope && test(doc.cropRect(lv), 'c')) || (cr.annot && test(doc.annotRect(lv), 'a')))) || null;
  }
  function startCropDrag(g, e) {
    const lv = S.planLevel; let pushed = false; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
    const sn = (v) => Math.round(v / 50) * 50, mvH = (ev) => {
      const p = groundAt(ev); if (!p) return; const sbx = g.k === 's' ? doc.scope(S.scsel) : null; if (g.k === 's' && !sbx) return; const r = sbx ? [sbx.x0, sbx.y0, sbx.x1, sbx.y1] : doc.cropRect(lv); let patch;
      if (g.k === 's' && sbx.par) { const pa = doc.scope(sbx.par); if (!pa) return; const d = { l: sn(p[0]) - pa.x0, r: pa.x1 - sn(p[0]), t: pa.y1 - sn(p[1]), b: sn(p[1]) - pa.y0 }[g.e]; if (!pushed) { pushed = true; S.undo.push(snapshot()); S.redo = []; } doc.setScopeInset(sbx.id, d); redraw(); return; }
      if (g.k === 's') { const i = { l: 0, r: 2, t: 3, b: 1 }[g.e]; r[i] = sn(i % 2 ? p[1] : p[0]); if (!pushed) { pushed = true; S.undo.push(snapshot()); S.redo = []; } doc.setScopeRect(sbx.id, r); redraw(); return; }
      if (g.k === 'c') { const i = { l: 0, r: 2, t: 3, b: 1 }[g.e]; r[i] = sn(i % 2 ? p[1] : p[0]); patch = { rect: r }; } else { patch = { am: Math.max(0, sn({ l: r[0] - p[0], r: p[0] - r[2], t: p[1] - r[3], b: r[1] - p[1] }[g.e])) }; }
      if (!pushed) { pushed = true; S.undo.push(snapshot()); S.redo = []; } doc.setCrop(lv, patch); redraw();
    }, upH = () => { canvas.removeEventListener('pointermove', mvH); canvas.removeEventListener('pointerup', upH); canvas.removeEventListener('pointercancel', upH); S.crd = null; if (pushed) changed(); };
    S.crd = g; canvas.addEventListener('pointermove', mvH); canvas.addEventListener('pointerup', upH); canvas.addEventListener('pointercancel', upH);
  }
  const cropOut = (e) => { if (S.view !== 'plan') return false; const cr = doc.crop(S.planLevel); if (!cr.on) return false; const raw = groundAt(e); return !!raw && !doc.inRect(doc.cropRect(S.planLevel), raw); };
  /* Bóng đổ trên mặt bằng: chiếu khối tường theo tia Mặt Trời xuống cao độ của Level đang xem (hull lồi của chân tường + đỉnh tường đã dịch) */
  function planShadows() {
    if (S.view !== 'plan' || S.wire || !vis('walls')) return ''; const g = gdoG(); if (g.shadows !== '1') return ''; /* mặt bằng: chỉ khi người dùng tự bật Cast Shadows */
    const d = gdoD(), lv = doc.level(S.planLevel); if (!lv) return ''; const L0 = lv.elev, az = (g.sunAz + (g.sunRel ? 180 : 0)) * Math.PI / 180, tn = Math.tan(Math.max(1, g.sunAlt) * Math.PI / 180);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const hull = (P) => { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const lo = [], up = []; for (const p of P) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (const p of P.slice().reverse()) { while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } lo.pop(); up.pop(); return lo.concat(up); };
    let paths = '';
    for (const w of doc.walls.filter(ph)) {
      const z = doc.wallZ(w), hh = z.z1 - Math.max(z.z0, L0); if (z.z1 <= L0 || hh <= 0) continue; const k = hh / tn, dx = -Math.sin(az) * k, dy = -Math.cos(az) * k, raw = doc.wallPolygon(w);
      const P = raw.concat(raw.map((q) => [q[0] + dx, q[1] + dy])), H = hull(P); if (H.length < 3) continue;
      paths += 'M' + H.map(sp2).map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z';
    }
    return paths ? '<path class="pshadow" style="fill:' + d.shadowColor + ';fill-opacity:' + Math.max(0.15, d.shadowOpacity).toFixed(2) + ';stroke:none;pointer-events:none" d="' + paths + '"/>' : '';
  }
  function updatePlanSvg() {
    annot(); const el = $('#planSvg'); let h = '';
    if (S.view === 'plan') {
      placeCamera(); const z = doc.vrZ(S.planLevel), rank = { beyond: 0, proj: 1, cut: 2 }, items = [];
      if (vis('walls')) for (const w of doc.walls.filter(ph)) { const c = doc.planClass(w, S.planLevel, z); if (c) items.push([c, w]); }
      h += planUnderlay() + planUnder(z) + roomsFill() + planShadows() + modelPlanSvg(true);
      items.sort((a, b) => rank[a[0]] - rank[b[0]]);
      const cm = new Map(items.map(([c0, w0]) => [w0.id, c0]));
      for (const [c, w] of items) {
        const arcW = w.bulge ? arcPlanPath(w) : null, P = doc.wallPolygon(w).map(sp2), f = (q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1), cls = 'pw ' + c + (doc.demolished(w) ? ' dem' : '') + (S.sel.includes(w.id) ? ' sel' : '') + (S.hoverW === w.id ? ' hv' : '');
        const raw = doc.wallPolygon(w); let sg = [[raw[0], raw[1]], [raw[3], raw[2]]]; if (c === 'cut' || !doc.isJoined(w, 'b')) sg.push([raw[1], raw[2]]); if (c === 'cut' || !doc.isJoined(w, 'a')) sg.push([raw[0], raw[3]]); // hai mặt tường + đầu tường (chỉ khi không nối góc)
        let P2 = null, sillD = ''; const gp = c === 'cut' && !arcW ? wcPlanGaps(w, z.cut) : null;
        if (gp && gp.gaps.length) { /* khoét khe lỗ mở tại mặt phẳng cắt */
          const Lw = doc.length(w) || 1, ux = (w.b[0] - w.a[0]) / Lw, uy = (w.b[1] - w.a[1]) / Lw, tp = (q) => (q[0] - w.a[0]) * ux + (q[1] - w.a[1]) * uy, lerp = (a, b, t) => { const ta = tp(a), tb = tp(b), k = Math.abs(tb - ta) < 1e-6 ? 0 : (t - ta) / (tb - ta); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
          const t0 = Math.min(tp(raw[0]), tp(raw[3])), t1 = Math.max(tp(raw[1]), tp(raw[2])); let cur = t0; const rng = []; for (const [ga, gb] of gp.gaps) { if (ga > cur + 1) rng.push([cur, Math.min(ga, t1)]); cur = Math.max(cur, gb); } if (cur < t1 - 1) rng.push([cur, t1]);
          const F1 = (t) => lerp(raw[0], raw[1], t), F2 = (t) => lerp(raw[3], raw[2], t), segs = [], polys = [];
          for (const [ra, rb] of rng) { polys.push([F1(ra), F1(rb), F2(rb), F2(ra)]); segs.push([F1(ra), F1(rb)], [F2(ra), F2(rb)]); if (ra > t0 + 1) segs.push([F1(ra), F2(ra)]); if (rb < t1 - 1) segs.push([F1(rb), F2(rb)]); }
          if ((c === 'cut' || !doc.isJoined(w, 'a')) && rng.length && rng[0][0] <= t0 + 1) segs.push([raw[0], raw[3]]); if ((c === 'cut' || !doc.isJoined(w, 'b')) && rng.length && rng[rng.length - 1][1] >= t1 - 1) segs.push([raw[1], raw[2]]);
          sg = segs; P2 = polys.map((q) => q.map(sp2));
          for (const [ga, gb] of gp.sill) sillD += 'M' + f(sp2(F1(ga))) + 'L' + f(sp2(F1(gb))) + 'M' + f(sp2(F2(ga))) + 'L' + f(sp2(F2(gb)));
        }
        const pv = doc.joinsOf('w' + w.id).filter((o) => o.key[0] === 'w' && cm.get(+o.key.slice(1)) === c).map((o) => ({ poly: doc.wallPolygon(doc.wall(+o.key.slice(1))), z0: -1e9, z1: 1e9 }));
        const kept = pv.length ? MD.outsideSegs3(sg.map(([u, v]) => [[u[0], u[1], 0], [v[0], v[1], 0]]), pv).map(([u, v]) => [u, v]) : sg; // tường giao/chồng nhau: bỏ nét nằm trong tường kia
        let kept2 = kept; if (c === 'cut' && !arcW && !w.bulge) { /* mặt cắt = khối đặc hợp nhất: bỏ mọi nét trong lòng khối / cạnh chung giữa các tường (kể cả tường khác chiều cao) */
          const oth = []; for (const [c2, w2] of items) if (c2 === 'cut' && w2 !== w && !w2.bulge) oth.push({ id: w2.id, poly: doc.wallPolygon(w2) }); if (oth.length) kept2 = MD.unionBoundarySegs(kept, raw, w.id, oth); }
        const d = arcW ? arcW.line : kept2.map(([u, v]) => 'M' + f(sp2(u)) + 'L' + f(sp2(v))).join('');
        let lay = ''; const dl = doc.viewProp(vkey()).detail || 'coarse', pvm = w.parts ? (doc.viewProp('plan').partsVis || 'orig') : 'orig'; if (c === 'cut' && (dl !== 'coarse' || pvm !== 'orig')) { // các lớp của tường (lớp hoàn thiện, lõi...) theo đúng độ dày; Mịn: thêm mẫu gạch vật liệu
          const lg = doc.layerGeom(w, dl === 'fine'); if (lg.lines.length || lg.fills.length) {
            if (isShd() || pvm !== 'orig') for (const q of lg.fills) lay += '<path style="fill:' + q.color + ';fill-opacity:1;stroke:none" d="M' + q.poly.map(sp2).map(f).join('L') + 'Z"/>';
            if (dl === 'fine') { const mpp = mmPerPx([w.a[0], w.a[1]]); for (const q of lg.fills) { const cp = doc.matCut(q.mat), pp = MD.PATTERNS[cp.pat]; if (!pp) continue; if (pp.solid) { lay += '<path class="pl ly" style="fill:' + cp.color + ';stroke:none;opacity:.85" d="M' + q.poly.map((c) => f(sp2(c))).join('L') + 'Z"/>'; continue; } let hd = ''; for (const [ang, spc] of pp) { if (spc / mpp < 4) continue; for (const [u, v] of MD.hatchLines(q.poly, ang, spc)) hd += 'M' + f(sp2(u)) + 'L' + f(sp2(v)); } if (hd) lay += '<path class="pl ly" style="stroke-width:.6;opacity:.75;stroke:' + cp.color + '" d="' + hd + '"/>'; } }
            const pw = doc.joinsOf('w' + w.id).filter((o) => o.key[0] === 'w').map((o) => doc.wall(+o.key.slice(1))).filter(Boolean); for (const e2 of ['a', 'b']) { const j2 = doc._join(w, e2); if (j2 && j2.other && !pw.includes(j2.other)) pw.push(j2.other); } const pw2 = pw.filter((o) => cm.get(o.id) === c); /* dọn layer theo ưu tiên chức năng (Structure cắt xuyên Finish…) như Revit */
            const ls = !w.bulge && pw2.length ? doc.layerLinesJoined(w, lg, pw2) : pv.length ? MD.outsideSegs3(lg.lines.map(([u, v]) => [[u[0], u[1], 0], [v[0], v[1], 0]]), pv).map(([u, v]) => [u, v]) : lg.lines; lay += '<path class="pl ly" style="stroke-width:1" d="' + ls.map(([u, v]) => 'M' + f(sp2(u)) + 'L' + f(sp2(v))).join('') + '"/>'; } }
        const ovm = (doc.viewProp(vkey()).ov || {})['w' + w.id], ovs = ovm ? ' style="--ovc:' + esc(ovm.color) + (ovm.w > 0 ? ';--ovw:' + ovm.w : '') + '"' : '';
        h += '<g class="' + cls + (ovm ? ' ov' + (ovm.w > 0 ? ' ovw' : '') : '') + (w.pin ? ' pn' : '') + '"' + ovs + '>' + (c === 'cut' ? '<path class="pf"' + (pvm === 'parts' ? ' style="fill:none"' : isShd() ? ' style="fill:' + doc.group(w.grp).color + ';fill-opacity:1"' : '') + ' d="' + (arcW ? arcW.fill : P2 ? P2.map((q) => 'M' + q.map(f).join('L') + 'Z').join('') : 'M' + P.map(f).join('L') + 'Z') + '"/>' : '') + lay + '<path class="pl" d="' + d + '"/>' + (sillD ? '<path class="pl" style="stroke-width:.7;opacity:.85" d="' + sillD + '"/>' : '') + (arcW && (S.sel.includes(w.id) || S.hoverW === w.id) ? arcW.mark : '') + '</g>';
      }
      { const dmv = doc.viewProp('plan').displayModel; h = '<g class="mdl' + (dmv === 'half' ? ' dm-half' : dmv === 'none' ? ' dm-none' : '') + '">' + h + modelPlanSvg(false) + '</g>'; } let hAnn = roomsText(); h += planOver(z);
      { const cr = doc.crop(S.planLevel); let defs = '';
        if (cr.on) { defs += clipEl('crpM', doc.cropRect(S.planLevel)); h = '<g clip-path="url(#crpM)">' + h + '</g>'; if (cr.annot) { defs += clipEl('crpA', doc.annotRect(S.planLevel)); hAnn = '<g clip-path="url(#crpA)">' + hAnn + '</g>'; } }
        h = (defs ? '<defs>' + defs + '</defs>' : '') + h + hAnn + cropSvg(S.planLevel); }
    } else if (S.view === '3d') {
      if (vis('levels')) h += levelLines3d();
      if (S.tool === 'rooffp' && S.rf && S.rf.fs) h += rfSvg();
      h += wcOutlines(); if (S.wc) h += wcSvg();
    } else if (S.view !== '3d') {
      placeCamera(); const [w] = size();
      if (vis('levels') && S.view !== 'bottom') h += levelElevSvg(w);
    }
    if (S.tool === 'level' && S.lghost != null && S.view !== 'plan' && S.view !== '3d') { const [w] = size(), y = proj3(0, 0, S.lghost)[1]; h += '<g class="lv ghost"><line x1="0" y1="' + y.toFixed(1) + '" x2="' + w + '" y2="' + y.toFixed(1) + '"/><text x="' + (w - 8) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="end">' + (S.lghost >= 0 ? '+' : '-') + (Math.abs(S.lghost) / 1000).toFixed(3) + '</text></g>'; }
    if (h !== planHtmlLast) { planHtmlLast = h; el.innerHTML = h; haloSvgPost(el); }
  }
  /* kích thước tạm (Temporary Dimensions): chọn 1 tường → hiện chiều dài + khoảng cách tới tường/lưới song song; bấm số để sửa, tường tự đổi theo; mũi tên đôi đảo mặt trong/ngoài */
  let tdLast = '';
  const tdFmt = (v) => (Math.round(v * 10) / 10).toFixed(1);
  /* chữ kích thước tạm kiểu Revit: xoay theo đường dim, luôn nằm phía trên (dim ngang) / bên trái (dim dọc); nút ⊢⊣ bên cạnh để đổi thành dim cố định */
  const tdAng = (a, b) => { let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; if (dx < -1e-3 || (Math.abs(dx) <= 1e-3 && dy > 0)) { dx = -dx; dy = -dy; } return { dx, dy, r: Math.atan2(dy, dx) * 180 / Math.PI }; };
  const tdLab = (p, v, k, extra, a, b, cls) => { let x = p[0], y = p[1], rot = ''; if (a && b) { const A = tdAng(a, b); x += A.dy * 9; y -= A.dx * 9; rot = ' rotate(' + A.r.toFixed(1) + 'deg)'; } return '<button class="tdv' + (cls ? ' ' + cls : '') + '"' + (k ? ' data-td="' + k + '"' : '') + ' ' + (extra || '') + ' style="left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px' + (rot ? ';transform:translate(-50%,-50%)' + rot : '') + '"><span class="tdw">' + (typeof v === 'string' ? v : tdFmt(v)) + '</span></button>'; };
  const tdPerm = (p, a, b, key, v) => { const A = a && b ? tdAng(a, b) : { dx: 1, dy: 0 }, vert = Math.abs(A.dy) > 0.7, x = vert ? p[0] + 14 : p[0] + 7 * tdFmt(v).length / 2 + 16, y = vert ? p[1] : p[1] - 9; return '<button class="tdperm" data-perm="' + key + '" title="Convert to a permanent dimension" style="left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px"><svg viewBox="0 0 18 10" width="18" height="10"><path d="M1.5 0.5V9.5M16.5 0.5V9.5M1.5 5H16.5" fill="none" stroke="#2457d6" stroke-width="1.4"/></svg></button>'; };
  function updateTemp() {
    const el = $('#tdim'); if (!el || S.tdEdit) return; let html = '';
    if (S.view === 'plan' && S.tool === 'select' && S.sel.length === 1 && !S.draft && !mv && !S.gdMv) {
      const w = doc.wall(S.sel[0]), z = doc.vrZ(S.planLevel), T = w && !w.bulge && doc.planClass(w, S.planLevel, z) ? doc.tempDimsWall(w.id, S.planLevel, z, mmPerPx([(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2]) * 40, (S.tdEnd || {})[w.id], tdMode(w.id)) : null;
      if (T) {
        placeCamera(); const sp = (q) => proj3(q[0], q[1], 0), mid = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], px = mmPerPx(mid), th = doc.group(w.grp).thickMm, e = doc.edges(w), ln = (a, b, c) => '<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '" class="' + (c || '') + '"/>', lab = (p, v, k, extra) => '<button class="tdv" data-td="' + k + '" ' + (extra || '') + ' style="left:' + p[0].toFixed(0) + 'px;top:' + p[1].toFixed(0) + 'px"><span class="tdw">' + tdFmt(v) + '</span></button>';
        let svg = '', btn = ''; const off = (T.n[0] * (e.eL + px * 34)), offy = (T.n[1] * (e.eL + px * 34)); // đường kích thước chiều dài nằm phía mặt ngoài (+pháp tuyến)
        const A = sp([w.a[0] + T.n[0] * e.eL, w.a[1] + T.n[1] * e.eL]), B = sp([w.b[0] + T.n[0] * e.eL, w.b[1] + T.n[1] * e.eL]), A2 = sp([w.a[0] + off, w.a[1] + offy]), B2 = sp([w.b[0] + off, w.b[1] + offy]);
        if (T.len) {
        svg += ln(A, A2, 'ext') + ln(B, B2, 'ext') + ln(A2, B2, 'dl') + '<circle cx="' + A2[0].toFixed(1) + '" cy="' + A2[1].toFixed(1) + '" r="3"/><circle cx="' + B2[0].toFixed(1) + '" cy="' + B2[1].toFixed(1) + '" r="3"/>';
        { const m = [(A2[0] + B2[0]) / 2, (A2[1] + B2[1]) / 2]; btn += tdLab(m, T.len.value, 'len', '', A2, B2) + tdPerm(m, A2, B2, 'len', T.len.value); }
        }
        for (const d of T.perp) { const q0 = sp(d.p0), q1 = sp(d.p1); if (d.t < 0 || d.t > d.L) { const ef = tdMode(w.id) === 'center' ? 0 : (d.side > 0 ? e.eL : e.eR), E0 = d.t < 0 ? w.a : w.b, e0 = sp([E0[0] + T.n[0] * ef, E0[1] + T.n[1] * ef]); svg += ln(e0, q0, 'ext'); } { const c = Math.max(d.r0, Math.min(d.r1, d.t)); if (Math.abs(c - d.t) > 1) svg += ln(sp([d.a[0] + d.u[0] * c + d.n[0] * d.fc, d.a[1] + d.u[1] * c + d.n[1] * d.fc]), q1, 'ext'); } svg += ln(q0, q1, 'dl') + '<circle cx="' + q0[0].toFixed(1) + '" cy="' + q0[1].toFixed(1) + '" r="3"/><circle cx="' + q1[0].toFixed(1) + '" cy="' + q1[1].toFixed(1) + '" r="3"/>'; btn += '<button class="tdot" data-td="tdref" title="Click to switch the reference of the temporary dimension (wall face / centerline)" style="left:' + q0[0].toFixed(0) + 'px;top:' + q0[1].toFixed(0) + 'px"></button>'; { const m = [(q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2]; btn += tdLab(m, d.value, 'gap', 'data-side="' + d.side + '"', q0, q1) + tdPerm(m, q0, q1, 'gap' + d.side, d.value); } }
        for (const d of T.axes || []) { const q0 = sp(d.p0), q1 = sp(d.p1); svg += ln(q0, q1, 'dl') + '<circle cx="' + q0[0].toFixed(1) + '" cy="' + q0[1].toFixed(1) + '" r="3"/><circle cx="' + q1[0].toFixed(1) + '" cy="' + q1[1].toFixed(1) + '" r="3"/>'; { const m = [(q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2]; btn += tdLab(m, d.value, 'axis', 'data-axis="' + d.axis + '" title="Moves the wall along the ' + d.axis.toUpperCase() + ' axis only"', q0, q1) + tdPerm(m, q0, q1, 'ax' + d.axis, d.value); } }
        if (T.perp.length && !T.axes.length) { const Eb = sp([mid[0] + T.n[0] * (e.eR - px * 14), mid[1] + T.n[1] * (e.eR - px * 14)]); btn += '<button class="tdf" data-td="tdend" title="Move the dimensions to the other end of the wall (auto / start / end)" style="left:' + Eb[0].toFixed(0) + 'px;top:' + Eb[1].toFixed(0) + 'px"><svg viewBox="-10 -10 20 20" width="18" height="18"><path d="M-7 -3H7M3 -7L7 -3L3 1M7 4H-7M-3 0L-7 4L-3 8" fill="none" stroke="#6aa6ff" stroke-width="1.8"/></svg></button>'; }
        const F = sp([mid[0] + T.n[0] * (e.eL + px * 14), mid[1] + T.n[1] * (e.eL + px * 14)]), ang = Math.atan2(sp([mid[0] + T.n[0] * 100, mid[1] + T.n[1] * 100])[1] - sp(mid)[1], sp([mid[0] + T.n[0] * 100, mid[1] + T.n[1] * 100])[0] - sp(mid)[0]) * 180 / Math.PI;
        btn += '<button class="tdf" data-td="flip" title="Flip the wall\'s interior / exterior faces (the exterior is the side with the arrow)" style="left:' + F[0].toFixed(0) + 'px;top:' + F[1].toFixed(0) + 'px"><svg viewBox="-10 -10 20 20" width="18" height="18" style="transform:rotate(' + (ang + 90).toFixed(0) + 'deg)"><path d="M0 -8V8M-4 -4L0 -8L4 -4M-4 4L0 8L4 4" fill="none" stroke="#6aa6ff" stroke-width="1.8"/></svg></button>';
        html = '<svg>' + svg + '</svg>' + btn;
      }
    }
    if (S.view === 'plan' && S.tool === 'select' && S.sel.length === 1 && !S.draft && !mv && !S.gdMv) { /* tường cong: bán kính tạm + nút mũi tên đổi mặt trong/ngoài */
      const w = doc.wall(S.sel[0]), F = w && w.bulge ? doc.arcFaces(w) : null; if (F) {
        placeCamera(); const sp = (q) => proj3(q[0], q[1], 0), C = sp(F.c), q = F.sw > 0 ? 0.3 : 0.3, Pr = sp(doc.arcPt(F, F.r, q)), px = mmPerPx(F.c), ln = (a, b, c) => '<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '" class="' + c + '"/>';
        const svg = ln(C, Pr, 'dl') + '<circle cx="' + C[0].toFixed(1) + '" cy="' + C[1].toFixed(1) + '" r="3"/><circle cx="' + Pr[0].toFixed(1) + '" cy="' + Pr[1].toFixed(1) + '" r="3"/>', lm = [(C[0] + Pr[0]) / 2, (C[1] + Pr[1]) / 2];
        const rOut = Math.max(F.rl, F.rr) + px * 14, Bp = sp(doc.arcPt(F, rOut, 0.5)), Bq = sp(doc.arcPt(F, rOut + 100, 0.5)), ang = Math.atan2(Bq[1] - Bp[1], Bq[0] - Bp[0]) * 180 / Math.PI;
        html = '<svg>' + svg + '</svg>' + tdLab(lm, F.r, 'rad', 'title="Radius (click to edit)"', C, Pr)
          + '<button class="tdf" data-td="flip" title="Flip the wall\'s interior / exterior faces" style="left:' + Bp[0].toFixed(0) + 'px;top:' + Bp[1].toFixed(0) + 'px"><svg viewBox="-10 -10 20 20" width="18" height="18" style="transform:rotate(' + (ang + 90).toFixed(0) + 'deg)"><path d="M0 -8V8M-4 -4L0 -8L4 -4M-4 4L0 8L4 4" fill="none" stroke="#6aa6ff" stroke-width="1.8"/></svg></button>';
      }
    }
    if ((S.tool === 'split' || S.tool === 'splitg') && S.hoverW !== null && S.pvP && (S.view === 'plan' || S.view === '3d') && !S.tdEdit) { /* kích thước tạm chạy theo đường cắt: từ đầu a và đến đầu b */
      const w = doc.wall(S.hoverW); if (w) { placeCamera(); const L = doc.length(w), t = doc.tOnWall(w, S.pvP), g = S.tool === 'splitg' ? S.sgap / 2 : 0, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], E = doc.edges(w), mid = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], px = mmPerPx(mid), z0 = S.view === '3d' ? doc.wallZ(w).z0 : 0, d0 = E.eL + px * 26;
        const P = (tt, d) => proj3(w.a[0] + u[0] * tt + n[0] * d, w.a[1] + u[1] * tt + n[1] * d, z0), ln = (p, q, c) => '<line x1="' + p[0].toFixed(1) + '" y1="' + p[1].toFixed(1) + '" x2="' + q[0].toFixed(1) + '" y2="' + q[1].toFixed(1) + '" class="' + c + '"/>', dot = (p) => '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3"/>';
        let svg = '', lb = ''; const seg = (t0, t1) => { if (t1 - t0 < 1) return; const A0 = P(t0, E.eL), B0 = P(t1, E.eL), A1 = P(t0, d0), B1 = P(t1, d0), m = [(A1[0] + B1[0]) / 2, (A1[1] + B1[1]) / 2]; svg += ln(A0, A1, 'ext') + ln(B0, B1, 'ext') + ln(A1, B1, 'dl') + dot(A1) + dot(B1); lb += tdLab(m, t1 - t0, '', '', A1, B1, 'ro'); };
        seg(0, Math.max(0, t - g)); seg(Math.min(L, t + g), L);
        html = '<svg>' + svg + '</svg>' + lb; }
    }
    if (!html && S.view === 'plan' && S.curP && !S.tdEdit && (DRAW_TOOLS.has(S.tool) || S.gdMv || (mv && mv.moved))) html = previewDimsHtml(S.gdMv ? S.gripRef : (mv && mv.moved ? mv.base : lineRef()), S.curP);
    if (!html && S.view === 'plan' && !S.tdEdit && S.tool === 'select') { const ok = S.od ? S.od.id : (S.esel && S.esel[0] === 'o' ? +S.esel.slice(1) : null); if (ok) html = openingDimsHtml(doc.opening(ok)); }
    if (!html && S.view === 'plan' && !S.tdEdit && S.tool === 'select' && S.esel && S.esel[0] === 's') { const sc = doc.section(+S.esel.slice(1)); if (sc) { const a = sc.flip ? sc.b : sc.a, b = sc.flip ? sc.a : sc.b, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], px = mmPerPx([0, 0]), spp = (v) => proj3(v[0], v[1], 0), q = spp([mid[0] + f[0] * px * 34, mid[1] + f[1] * px * 34]), q0 = spp(mid), ang = Math.atan2(q[1] - q0[1], q[0] - q0[0]) * 180 / Math.PI; html = '<button class="tdf" data-secflip="1" title="Flip the section: look toward the other side of the cut line" style="left:' + q[0].toFixed(0) + 'px;top:' + q[1].toFixed(0) + 'px"><svg viewBox="-10 -10 20 20" width="18" height="18" style="transform:rotate(' + (ang + 90).toFixed(0) + 'deg)"><path d="M0 -8V8M-4 -4L0 -8L4 -4M-4 4L0 8L4 4" fill="none" stroke="#6aa6ff" stroke-width="1.8"/></svg></button>'; } }
    if (!html && !S.tdEdit && S.tool === 'select' && S.esel && (S.esel[0] === 'g' || S.esel[0] === 'h') && !S.sel.length) html = openingGenHtml();
    if (!html && projView() && !S.tdEdit && S.tool === 'select' && S.esel && S.esel[0] === 'o') html = openingDims3Html(doc.opening(+S.esel.slice(1)));
    if (S.axG && S.gdMv && (S.view === 'plan' || S.view === '3d')) { /* đường tim (trục) hiện tại của tường khi đang kéo dọc trục */
      placeCamera(); const A = S.axG, zz = S.view === '3d' && S.sel.length === 1 && doc.wall(S.sel[0]) ? doc.wallZ(doc.wall(S.sel[0])).z0 : 0, R = S.view === '3d' ? 12000 : 60000, sp = (q) => proj3(q[0], q[1], zz), P0 = sp([A.o[0] - A.d[0] * R, A.o[1] - A.d[1] * R]), P1 = sp([A.o[0] + A.d[0] * R, A.o[1] + A.d[1] * R]), l = (c) => '<line x1="' + P0[0].toFixed(1) + '" y1="' + P0[1].toFixed(1) + '" x2="' + P1[0].toFixed(1) + '" y2="' + P1[1].toFixed(1) + '" class="' + c + '"/>', g = l('aclh') + l('acl');
      html = html ? html.replace('<svg>', '<svg>' + g) : '<svg>' + g + '</svg>';
    }
    html = html.replace(/<circle cx="(-?[\d.]+)" cy="(-?[\d.]+)" r="3"\/>/g, (m, x, y) => '<line class="tkm" x1="' + (+x - 4.5) + '" y1="' + (+y + 4.5) + '" x2="' + (+x + 4.5) + '" y2="' + (+y - 4.5) + '"/>'); /* đầu đường dim tạm: tick xiên như Revit */
    if (html !== tdLast) { tdLast = html; el.innerHTML = html; }
  }
  const DRAW_TOOLS = new Set(['wall', 'grid', 'mline', 'ref', 'railing', 'stair', 'sep', 'section', 'curtain', 'shaft', 'floor', 'column', 'comp', 't3d', 'measure', 'face', 'dormer', 'mgroup', 'cgrid', 'cmull', 'move', 'copy', 'rooffp'].concat(Object.keys(NOTE_T)));
  /* kích thước tạm khi vẽ: chiều dài đoạn đang vẽ + khoảng cách từ con trỏ tới vật thể gần nhất */
  function previewDimsHtml(ref, p) {
    let svg = '', btn = ''; const f = (v) => v.toFixed(1), ln = (a, b, c) => '<line x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '" class="' + c + '"/>', dot = (a) => '<circle cx="' + f(a[0]) + '" cy="' + f(a[1]) + '" r="3"/>', lab = (a, v, p0, p1) => tdLab(a, v, '', '', p0, p1, 'ro');
    if (ref && MD.dist(ref, p) > 1) {
      const arc = angleArcHtml(ref, p); svg += arc.replace(/^<svg>|<\/svg>$/g, '');
      const A = toScreen(ref), B = toScreen(p), len = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (len > 30) {
        const ux = (B[0] - A[0]) / len, uy = (B[1] - A[1]) / len, rx = B[0] >= A[0] ? 1 : -1; let nx = -uy, ny = ux; const dr = nx * rx; if (Math.abs(dr) > 1e-3 ? dr > 0 : ny < 0) { nx = -nx; ny = -ny; }
        const o = 34, A2 = [A[0] + nx * o, A[1] + ny * o], B2 = [B[0] + nx * o, B[1] + ny * o];
        svg += ln(A, [A[0] + nx * (o + 6), A[1] + ny * (o + 6)], 'ext') + ln(B, [B[0] + nx * (o + 6), B[1] + ny * (o + 6)], 'ext') + ln(A2, B2, 'dl') + dot(A2) + dot(B2);
        btn += lab([(A2[0] + B2[0]) / 2, (A2[1] + B2[1]) / 2], MD.dist(ref, p), A2, B2);
      }
    }
    /* vật thể gần nhất (tường, lưới trục, mặt phẳng tham chiếu), bỏ các đoạn nối với điểm đầu đang vẽ */
    const lim = 400 * mmPerPx(p); let best = null, bd = lim;
    const segs = doc.walls.concat(doc.grids.filter((g) => g.kind === 'line')).concat(doc.refs.filter((r) => r.base === S.planLevel));
    const exw = (S.exclude || []).concat(mv && mv.selW ? mv.selW : []);
    for (const w of segs) {
      if (exw.includes(w.id) && doc.walls.includes(w)) continue;
      if (ref && (MD.dist(w.a, ref) < 1 || MD.dist(w.b, ref) < 1)) continue;
      const q = MD.nearestOnSeg(p, w.a, w.b), d = MD.dist(q, p); if (d > 1 && d < bd) { bd = d; best = q; }
    }
    if (best) { const P = toScreen(p), Q = toScreen(best); svg += ln(P, Q, 'dl') + dot(P) + dot(Q); btn += lab([(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2], bd); }
    return svg || btn ? '<svg>' + svg + '</svg>' + btn : '';
  }
  /* cung góc kiểu Revit: đường ngang tham chiếu từ điểm đầu + cung + số độ */
  function angleArcHtml(a, b) {
    const A = toScreen(a), B = toScreen(b), len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 14) return '';
    const th = Math.atan2(B[1] - A[1], B[0] - A[0]), r0 = B[0] >= A[0] ? 0 : Math.PI, r = Math.min(54, len * 0.6), d = ((th - r0 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    const deg = Math.abs(d) * 180 / Math.PI, f = (v) => v.toFixed(1), P = (ang, rad) => [A[0] + Math.cos(ang) * rad, A[1] + Math.sin(ang) * rad];
    const s0 = P(r0, r), s1 = P(th, r), tl = P(r0 + d / 2, r + 14), hx = A[0] + (r0 === 0 ? 1 : -1) * Math.max(r + 22, Math.min(len, 120));
    const txt = (Math.abs(deg - Math.round(deg)) < 0.005 ? String(Math.round(deg)) : deg.toFixed(2)) + '°';
    const wa = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, m45 = ((wa % 45) + 45) % 45, on45 = Math.min(m45, 45 - m45) < 0.05, ux = Math.cos(th), uy = Math.sin(th), K = 4000;
    const clp = 'x1="' + f(A[0] - ux * K) + '" y1="' + f(A[1] - uy * K) + '" x2="' + f(A[0] + ux * K) + '" y2="' + f(A[1] + uy * K) + '"', cl = on45 ? '<line ' + clp + ' class="aclh"/><line ' + clp + ' class="acl"/>' : '';
    return '<svg>' + cl + '<line x1="' + f(A[0]) + '" y1="' + f(A[1]) + '" x2="' + f(hx) + '" y2="' + f(A[1]) + '" class="aref"/>'
      + (deg > 0.01 ? '<path class="aarc" d="M' + f(s0[0]) + ' ' + f(s0[1]) + ' A' + f(r) + ' ' + f(r) + ' 0 0 ' + (d > 0 ? 1 : 0) + ' ' + f(s1[0]) + ' ' + f(s1[1]) + '"/>' : '')
      + '<text x="' + f(tl[0]) + '" y="' + f(tl[1]) + '" class="atxt" text-anchor="middle" dominant-baseline="middle">' + txt + '</text></svg>';
  }
  /* nút ⊢⊣ cạnh kích thước tạm: đổi thành kích thước cố định (đối tượng khóa vào các cạnh/tim tham chiếu) */
  $('#tdim').addEventListener('click', (e) => {
    if (e.target.closest('[data-secflip]')) { e.stopPropagation(); CMD.secflip(); return; }
    const fl = e.target.closest('[data-oflip]'); if (fl) { e.stopPropagation(); const oo = S.esel && S.esel[0] === 'o' ? doc.opening(+S.esel.slice(1)) : null; if (oo) { const k = fl.dataset.oflip; commit(() => doc.setOpening(oo.id, { [k]: -(oo[k] || 1) })); } return; }
    const b = e.target.closest('[data-perm]'); if (!b) return; e.stopPropagation(); const key = b.dataset.perm; let refs = null, p = null;
    if (key[0] === 'o') { const o = S.esel && S.esel[0] === 'o' ? doc.opening(+S.esel.slice(1)) : null; if (o) openingDimsHtml(o); const Q = S.opSegs && S.opSegs[key[1]]; if (Q) { refs = Q.refs; const t = (Q.t0 + Q.t1) / 2, w = doc.wall(S.opSegs.w); if (w) p = [w.a[0] + S.opSegs.u[0] * t + S.opSegs.n[0] * (S.opSegs.h + 500), w.a[1] + S.opSegs.u[1] * t + S.opSegs.n[1] * (S.opSegs.h + 500)]; } }
    else if (S.sel.length === 1) { const id = S.sel[0], w = doc.wall(id), T = w && doc.tempDimsWall(id, S.planLevel, doc.vrZ(S.planLevel), undefined, undefined, tdMode(id));
      if (T && key[0] === 'a' && key[1] === 'x' || T && key === 'axy') { const ax = key[2], d = (T.axes || []).find((x) => x.axis === ax); if (d) { refs = [{ t: 'w', id, e: d.eSel }, { t: 'pt', p: d.pt }]; p = d.pt.slice(); const nd0 = (() => { let r = null; commit(() => { r = doc.addDim({ kind: 'linear', ax: ax === 'x' ? 0 : 1, refs, p }); }); return r; })(); toast(nd0 ? 'Permanent dimension created.' : 'Cannot create the dimension here.', nd0 ? 'ok' : 'err'); return; } }
      else
      if (T && key === 'len') { const eL = doc.edges(w).eL; refs = [{ t: 'w', id, e: 3 }, { t: 'w', id, e: 1 }]; p = [(w.a[0] + w.b[0]) / 2 + T.n[0] * (eL + 600), (w.a[1] + w.b[1]) / 2 + T.n[1] * (eL + 600)]; }
      else if (T) { const d = T.perp.find((x) => x.side === +key.slice(3)); if (d && d.tgt.t !== 'pt') { refs = [{ t: 'w', id, e: d.eSel }, d.tgt.t === 'g' ? { t: 'g', id: d.tgt.id } : { t: 'w', id: d.tgt.id, e: d.tgt.e }]; p = [(d.p0[0] + d.p1[0]) / 2 + T.u[0] * 300, (d.p0[1] + d.p1[1]) / 2 + T.u[1] * 300]; } } }
    if (!refs || !p) return toast('Cannot create the dimension.', 'err'); let nd = null; commit(() => { nd = doc.addDim({ kind: 'aligned', refs, p, vw: dimViewKey() }); }); toast(nd ? 'Permanent dimension created.' : 'Cannot create the dimension here.', nd ? 'ok' : 'err');
  });
  /* sửa số trên dim của cửa (mặt bằng / 3D / mặt đứng / mặt cắt): l, r = khoảng cách ngang tới vật cản; sill = cao độ bệ; head = khoảng từ đỉnh cửa tới đỉnh tường; h = chiều cao cửa */
  $('#tdim').addEventListener('click', (e) => {
    const b = e.target.closest('[data-o3]'); if (!b || S.tdEdit) return; const o = S.esel && S.esel[0] === 'o' ? doc.opening(+S.esel.slice(1)) : null; if (!o) return; e.stopPropagation(); const key = b.dataset.o3; const og = doc.openingGeom(o), degK = og && og.arc && !og.arc.ell && (key === 'l' || key === 'r') ? og.arc.r : 0;
    S.tdEdit = true; b.outerHTML = '<span class="tdv ed" style="left:' + b.style.left + ';top:' + b.style.top + '"><input type="text" value="' + parseFloat(b.textContent) + '"></span>'; const inp = $('#tdim input'); inp.focus(); inp.select();
    const end = (apply) => { if (!S.tdEdit) return; let v = parseFloat(String(inp.value).replace(',', '.')); if (degK) v = v * Math.PI / 180 * degK; S.tdEdit = false; tdLast = null;
      if (apply && v >= 0 && isFinite(v)) { const w = doc.wall(o.wall), wz = w && doc.wallZ(w); let ok = false;
        if (w) { const L = doc.length(w), tl = o.t - o.w / 2, tr = o.t + o.w / 2; let lb = 0, rb = L;
          for (const z of doc.openZones(w.id)) { if (z[1] <= tl + 0.5) lb = Math.max(lb, z[1]); if (z[0] >= tr - 0.5) rb = Math.min(rb, z[0]); }
          for (const x of doc.openingsOf(w.id)) { if (x.id === o.id) continue; if (x.t + x.w / 2 <= tl + 0.5) lb = Math.max(lb, x.t + x.w / 2); if (x.t - x.w / 2 >= tr - 0.5) rb = Math.min(rb, x.t - x.w / 2); }
          commit(() => { if (key === 'l') ok = doc.moveOpening(o.id, w.id, lb + v + o.w / 2); else if (key === 'r') ok = doc.moveOpening(o.id, w.id, rb - v - o.w / 2); else if (key === 'sill') ok = doc.setOpening(o.id, { sill: v }); else if (key === 'head') ok = doc.setOpening(o.id, { sill: wz.z1 - v - o.h - wz.z0 }); else if (key === 'h') ok = doc.setOpening(o.id, { h: v }); }); }
        if (!ok) toast('Cannot set this value (collision or out of the wall).', 'err'); rebuild(); renderProps(); }
      redraw(); updateTemp(); };
    inp.addEventListener('keydown', (ev) => { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); end(true); } else if (ev.key === 'Escape') { ev.preventDefault(); end(false); } });
    inp.addEventListener('blur', () => end(false));
  });
  $('#tdim').addEventListener('click', (e) => {
    const b = e.target.closest('[data-td]'); if (!b || !S.sel.length) return; const k = b.dataset.td, id = S.sel[0];
    if (k === 'tdref') { S.tdRef = S.tdRef || {}; S.tdRef[id] = tdMode(id) === 'center' ? 'face' : 'center'; tdLast = null; toast(S.tdRef[id] === 'center' ? 'Temporary dimensions: measuring to wall centerlines.' : 'Temporary dimensions: measuring to wall faces.'); updateTemp(); return; }
    if (k === 'tdend') { S.tdEnd = S.tdEnd || {}; const c = S.tdEnd[id]; S.tdEnd[id] = c === 'a' ? 'b' : c === 'b' ? undefined : 'a'; tdLast = null; updateTemp(); return; }
    if (k === 'flip') { commit(() => doc.flipWall(id)); toast('Flipped the interior / exterior sides of the wall.'); return; }
    const old = b.textContent; S.tdEdit = true; b.outerHTML = '<span class="tdv ed" style="left:' + b.style.left + ';top:' + b.style.top + '"><input type="text" value="' + parseFloat(old) + '" data-k="' + k + '" data-side="' + (b.dataset.side || '') + '" data-axis="' + (b.dataset.axis || '') + '"></span>';
    const inp = $('#tdim input'); inp.focus(); inp.select();
    const end = (apply) => { if (!S.tdEdit) return; const v = parseFloat(String(inp.value).replace(',', '.')); S.tdEdit = false; tdLast = null; if (apply && v >= 0 && isFinite(v)) { const side = +inp.dataset.side, z = doc.vrZ(S.planLevel); let ok = false; const run = () => { ok = k === 'rad' ? doc.setArcRadius(id, v) : k === 'len' ? doc.setWallLength(id, v) : k === 'axis' ? doc.setWallAxisGap(id, inp.dataset.axis, v, S.planLevel, z) : doc.setWallGap(id, side, v, S.planLevel, z, tdMode(id)); return ok; }; const snap = snapshot(); const t = run(); restore(snap); if (t) { commit(run); if (k !== 'rad') S.sel = []; renderAll(); } else toast('Cannot modify: the wall would shrink, the door no longer fits or the value is invalid.', 'err'); } redraw(); };
    inp.addEventListener('keydown', (ev) => { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); end(true); } else if (ev.key === 'Escape') { ev.preventDefault(); end(false); } });
    inp.addEventListener('blur', () => end(false));
  });
  let dimHtmlLast = '';
  function updateDims() {
    annot(); const el = $('#dimSvg'); let h = '';
    if (S.view === 'plan') {
      placeCamera(); const dm0 = dimMulti(); if (vis('dims')) for (const d of doc.dims) if (dimHere(d)) h += dimSvg(d, S.dsel === d.id || dm0.includes(d.id) ? 'sel' : ''); if (vis('dims')) h += dimAlignSvg();
      if (S.tool === 'dim') {
        const cands = dimCands(), seg = (ref, c) => cands.filter((x) => sameRef(x.ref, ref)).map((k) => { const a = sp2(k.a), b = sp2(k.b); return '<line class="' + c + '" x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '"/>'; }).join('');
        const refs = S.dr ? S.dr.refs : []; for (const r of refs) h += seg(r, 'pk'); const wallHv = S.dpick === 'wall' && S.dkind !== 'angular' && S.dhover && S.dhover.t === 'w' && !(S.dr && S.dr.entire);
        if (wallHv) for (let i = 0; i < 4; i++) h += seg({ t: 'w', id: S.dhover.id, e: i }, 'hv'); else if (S.dhover && (S.dkind === 'angular' ? refs.length < 2 : !(S.dr && S.dr.entire)) && !refs.some((r) => sameRef(r, S.dhover))) h += seg(S.dhover, 'hv');
        if ((refs.length >= 2 || (refs.length === 1 && (S.dkind === 'radial' || S.dkind === 'diameter'))) && S.curRaw) h += dimSvg(dimOpts(refs, S.curRaw), 'prev');
      }
    }
    if (isElev()) h += elevDimsSvg();
    if (S.view === 'plan') { const cr = doc.crop(S.planLevel); if (cr.on && cr.annot && h) h = '<defs>' + clipEl('crpD', doc.annotRect(S.planLevel)) + '</defs><g clip-path="url(#crpD)">' + h + '</g>'; }
    if (h !== dimHtmlLast) { dimHtmlLast = h; el.innerHTML = h; }
  }
  $('#dimSvg').addEventListener('pointerdown', (e) => { const x = e.target.closest('[data-daln]'); if (!x || e.button !== 0) return; e.stopPropagation(); e.preventDefault(); const d = doc.dim(S.dsel), oid = +x.dataset.daln; if (!d) return; const locked = d.aln === oid || (doc.dim(oid) && doc.dim(oid).aln === d.id); let ok = false; commit(() => { ok = doc.dimAlignLock(d.id, oid, !locked); }); toast(!ok ? 'Cannot lock the alignment.' : locked ? 'Dimension alignment unlocked.' : 'Dimension alignment locked: the dimension lines now move together.', ok ? 'ok' : 'err'); redraw(); }, true);
  $('#dimSvg').addEventListener('pointerdown', (e) => { const x = e.target.closest('[data-dlock]'); if (!x || e.button !== 0) return; e.stopPropagation(); e.preventDefault(); const d = doc.dim(+x.dataset.dlock); if (!d) return; let ok = false; commit(() => { ok = doc.dimLockSet(d.id, !d.lock); }); if (!ok) toast('This dimension cannot be locked.', 'err'); else toast(d.lock ? 'Dimension locked: the first reference stays fixed, the others keep their distance.' : 'Dimension unlocked.', 'ok'); redraw(); renderProps(); }, true);
  $('#dimSvg').addEventListener('pointerdown', (e) => { const x = e.target.closest('[data-deq]'); if (!x || e.button !== 0) return; e.stopPropagation(); e.preventDefault(); const d = doc.dim(+x.dataset.deq); if (!d) return; commit(() => { if (d.eq) delete d.eq; else d.eq = true; }); redraw(); renderProps(); }, true);
  /* kéo chấm xanh ở đầu đường gióng sang cạnh khác để đổi tham chiếu */
  $('#dimSvg').addEventListener('pointerdown', (e) => {
    const x = e.target.closest('[data-dg]'); if (!x || e.button !== 0) return; e.stopPropagation(); e.preventDefault(); const d = doc.dim(S.dsel); if (!d) return; const ri = +x.dataset.dg, keep = d.refs[ri]; let cur = null, moved = false;
    const pick = (ev) => { const raw = groundAt(ev); if (!raw) return null; const k0 = [S.dkind, S.dpick]; S.dkind = 'aligned'; S.dpick = 'ref'; let best = null, bd = 1e9; try { for (const c of dimCands()) { const dd = MD.dist(MD.nearestOnSeg(raw, c.a, c.b), raw); if (dd < bd) { bd = dd; best = c.ref; } } } finally { [S.dkind, S.dpick] = k0; } return best && bd < 600 ? best : null; };
    const mv2 = (ev) => { const c = pick(ev); if (!c || sameRef(c, d.refs[ri])) return; const old = d.refs[ri]; d.refs[ri] = c; if (!doc.dimGeom(d)) { d.refs[ri] = old; return; } cur = c; moved = true; redraw(); };
    const up = () => { window.removeEventListener('pointermove', mv2); window.removeEventListener('pointerup', up); if (moved && cur) { const fin = d.refs[ri]; d.refs[ri] = keep; commit(() => { d.refs[ri] = fin; if (d.lock) doc.dimLockSet(d.id, true); }); renderProps(); } };
    window.addEventListener('pointermove', mv2); window.addEventListener('pointerup', up);
  }, true);
  /* Revit: bấm dấu × trên đường gióng của dim đang chọn để bỏ bớt một nhánh đo */
  $('#dimSvg').addEventListener('pointerdown', (e) => { const x = e.target.closest('[data-dx]'); if (!x || e.button !== 0) return; e.stopPropagation(); e.preventDefault(); const d = doc.dim(S.dsel); if (!d || d.refs.length <= 2) return; const ri = +x.dataset.dx; let ok = false; commit(() => { const keep = d.refs.slice(); keep.splice(ri, 1); const old = d.refs; d.refs = keep; if (!doc.dimGeom(d)) d.refs = old; else ok = true; }); if (!ok) toast('Cannot remove this reference.', 'err'); redraw(); renderProps(); }, true);
  /* Tab khi đang đặt dim: đổi ưu tiên tham chiếu giữa mặt tường và tim tường (như Revit) */
  document.addEventListener('keydown', (e) => { if (e.key !== 'Tab' || S.tool !== 'dim' || e.target.closest('input,textarea,select')) return; e.preventDefault(); S.dprefer = { face: 'center', center: 'core' }[S.dprefer || 'face'] || 'face'; toast('Dimension reference: ' + { face: 'wall faces', center: 'wall centerlines', core: 'layer boundaries (core)' }[S.dprefer] + ' (Tab to switch; zoom in to see layer lines)', 'ok'); const sel = $('#optDpref'); if (sel) sel.value = S.dprefer; S.dhover = null; redraw(); });
  $('#dimSvg').addEventListener('pointerdown', (e) => { const g = e.target.closest('[data-did]'); if (!g || e.button !== 0 || S.tool !== 'select') return; e.stopPropagation(); e.preventDefault(); const id = +g.dataset.did, dmu = dimMulti();
    if (dmu.includes(id) && (dmu.length > 1 || S.sel.length || S.es.length)) { /* kéo một dim đang nằm trong vùng chọn nhiều: dời cả nhóm (tường, phần tử, dim) cùng một vectơ */
      const b0 = groundAt(e); if (!b0) return; const snap0 = snapshot(), sigs = doc.dimSigs(), dp0 = new Map(doc.dims.map((x) => [x.id, x.p && x.p.slice()])), wids = S.sel.slice(), keys = S.es.filter((k) => k[0] !== 'o'); let mvd = false;
      const mv3 = (ev) => { const raw = groundAt(ev); if (!raw) return; let dd = [raw[0] - b0[0], raw[1] - b0[1]]; if (S.snapGrid) dd = [Math.round(dd[0] / S.gridMm) * S.gridMm, Math.round(dd[1] / S.gridMm) * S.gridMm]; if (Math.hypot(dd[0], dd[1]) < 1 && !mvd) return; mvd = true; restore(snap0);
        for (const wid of wids) { const w = doc.wall(wid); if (w) { w.a = [w.a[0] + dd[0], w.a[1] + dd[1]]; w.b = [w.b[0] + dd[0], w.b[1] + dd[1]]; } } for (const k of keys) elemMoveRun(k, dd, false)();
        doc.followDims(sigs); for (const did of dmu) { const o = dp0.get(did), x = doc.dim(did); if (o && x) x.p = [o[0] + dd[0], o[1] + dd[1]]; } rebuild(); redraw(); };
      const up3 = () => { window.removeEventListener('pointermove', mv3); window.removeEventListener('pointerup', up3); if (mvd) { S.undo.push(snap0); if (S.undo.length > 80) S.undo.shift(); S.redo = []; changed(); renderAll(); } };
      window.addEventListener('pointermove', mv3); window.addEventListener('pointerup', up3); return; }
    selectDim(id); const d = doc.dim(id); let moved = false;
    const mv2 = (ev) => { const raw = groundAt(ev); if (!raw || !d) return; if (!moved) { pushUndo(); moved = true; } d.p = dimAlignSnap(Object.assign({}, d, { p: [raw[0], raw[1]] }), [raw[0], raw[1]]); doc.syncDimAlign(d.id); redraw(); };
    const up = () => { window.removeEventListener('pointermove', mv2); window.removeEventListener('pointerup', up); S.dal = null; if (moved) { changed(); } redraw(); };
    window.addEventListener('pointermove', mv2); window.addEventListener('pointerup', up); });
  function selectGrid(id) { S.esel = null; S.lsel = null; S.sel = []; S.dsel = null; S.gsel = id; rebuild(); renderAll(); }
  /* ---------- Visual Style (kiểu hiển thị) giống Revit: Wireframe · Hidden Line · Shaded · Consistent Colors · Textures · Realistic ---------- */
  const VSTYLES = [['wire', 'Wireframe'], ['hidden', 'Hidden Line'], ['shaded', 'Shaded'], ['consistent', 'Consistent Colors'], ['textures', 'Textures'], ['realistic', 'Realistic']];
  const vsName = () => (VSTYLES.find((x) => x[0] === styleOf()) || VSTYLES[1])[1];
  const isShd = () => { const t = styleOf(); return t === 'shaded' || t === 'textures' || t === 'realistic'; }; /* các kiểu có tô màu vật liệu */
  const edgesOn = () => { const t = styleOf(); if (t === 'wire' || t === 'hidden' || S.view !== '3d') return true; const ve = doc.viewProp(vkey()).edges; if (ve !== undefined) return !!ve; return t === 'realistic' ? false : S.showEdges; }; /* Wireframe: luôn hiện cạnh thật · Realistic: không vẽ cạnh */
  const VSI = { wire: '<path d="M3 6l5-3 5 3v5l-5 3-5-3zM3 6l5 3 5-3M8 9v5" fill="none" stroke="#333" stroke-width="1"/>', hidden: '<path d="M3 6l5-3 5 3v5l-5 3-5-3zM3 6l5 3 5-3M8 9v5" fill="#fff" stroke="#333" stroke-width="1"/>', shaded: '<path d="M3 6l5-3 5 3-5 3z" fill="#9cc5ef"/><path d="M3 6l5 3v5l-5-3z" fill="#4f8fd6"/><path d="M13 6l-5 3v5l5-3z" fill="#2e6db4"/><path d="M3 6l5-3 5 3v5l-5 3-5-3zM3 6l5 3 5-3M8 9v5" fill="none" stroke="#1f3b66" stroke-width=".8"/>', consistent: '<path d="M3 6l5-3 5 3-5 3z" fill="#5a9ae0"/><path d="M3 6l5 3v5l-5-3z" fill="#5a9ae0"/><path d="M13 6l-5 3v5l5-3z" fill="#5a9ae0"/><path d="M3 6l5-3 5 3v5l-5 3-5-3zM3 6l5 3 5-3M8 9v5" fill="none" stroke="#fff" stroke-width=".8"/>', textures: '<path d="M3 6l5-3 5 3-5 3z" fill="#d9b48a"/><path d="M3 6l5 3v5l-5-3z" fill="#b5835a"/><path d="M13 6l-5 3v5l5-3z" fill="#9a6a44"/><path d="M5.5 7.5l5-3M4 8l3 1.8M4 10l3 1.8M12 8l-3 1.8M12 10l-3 1.8" stroke="#7a5230" stroke-width=".6" fill="none"/>', realistic: '<path d="M3 6l5-3 5 3-5 3z" fill="#e9c9a6"/><path d="M3 6l5 3v5l-5-3z" fill="#b9603a"/><path d="M13 6l-5 3v5l5-3z" fill="#7d3f25"/><path d="M5 5.2l3-1.4" stroke="#fff" stroke-width="1.2" opacity=".85"/><ellipse cx="8" cy="14.6" rx="5" ry="1" fill="#000" opacity=".18"/>' };
  const vsIco = (k) => '<svg viewBox="0 0 16 16" width="16" height="16">' + VSI[k] + '</svg>';
  /* textures thủ tục cho vật liệu (gạch, gỗ, đá, bê tông, gạch men, kim loại, vữa) */
  const texCache = new Map();
  function texKind(name) {
    const m = doc.material(name), t = ((m ? m.cls : '') + ' ' + name).toLowerCase();
    if (/brick|masonry|block/.test(t)) return 'brick'; if (/tile|ceramic/.test(t)) return 'tile'; if (/wood|timber|parquet|plywood/.test(t)) return 'wood'; if (/concrete/.test(t)) return 'concrete';
    if (/stone|granite|marble/.test(t)) return 'stone'; if (/metal|steel|alumin/.test(t)) return 'metal'; return 'plaster';
  }
  function matTex(name, color) {
    const kind = texKind(name), key = kind + color; if (texCache.has(key)) return texCache.get(key);
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); let sd = 12345; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    const base = new T.Color(color), sh = (k) => base.clone().multiplyScalar(k).getStyle();
    const SZ = { brick: [0.88, 0.6], tile: [1.2, 1.2], wood: [1, 1], concrete: [1.6, 1.6], stone: [1.6, 1.6], metal: [1, 1], plaster: [1, 1] }[kind];
    g.fillStyle = sh(1); g.fillRect(0, 0, 256, 256);
    const noise = (n, a) => { for (let i = 0; i < n; i++) { const k = 1 + (rnd() - 0.5) * a; g.fillStyle = sh(k); g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2); } };
    if (kind === 'brick') { for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { const x = c * 64 + (r % 2 ? 32 : 0), y = r * 32; g.fillStyle = sh(0.88 + rnd() * 0.22); g.fillRect(x + 1.5, y + 1.5, 61, 29); } g.strokeStyle = 'rgba(235,228,214,.95)'; g.lineWidth = 3; for (let r = 0; r <= 8; r++) { g.beginPath(); g.moveTo(0, r * 32); g.lineTo(256, r * 32); g.stroke(); } for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { const x = c * 64 + (r % 2 ? 32 : 0); g.beginPath(); g.moveTo(x, r * 32); g.lineTo(x, r * 32 + 32); g.stroke(); } noise(500, 0.25); }
    else if (kind === 'tile') { g.fillStyle = sh(1.05); g.fillRect(0, 0, 256, 256); for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { g.fillStyle = sh(0.95 + rnd() * 0.1); g.fillRect(c * 128 + 3, r * 128 + 3, 122, 122); } g.strokeStyle = 'rgba(120,120,115,.85)'; g.lineWidth = 3; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 256); g.moveTo(0, i * 128); g.lineTo(256, i * 128); g.stroke(); } noise(250, 0.08); }
    else if (kind === 'wood') { for (let r = 0; r < 4; r++) { g.fillStyle = sh(0.88 + rnd() * 0.2); g.fillRect(0, r * 64, 256, 64); for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(70,40,15,' + (0.08 + rnd() * 0.14) + ')'; g.lineWidth = 0.8 + rnd(); const y = r * 64 + rnd() * 64; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + (rnd() - 0.5) * 6, 170, y + (rnd() - 0.5) * 6, 256, y); g.stroke(); } g.fillStyle = 'rgba(40,22,8,.55)'; g.fillRect(0, r * 64, 256, 1.5); g.fillRect(rnd() * 256, r * 64, 1.5, 64); } }
    else if (kind === 'concrete') { noise(3000, 0.22); for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(70,70,70,' + rnd() * 0.18 + ')'; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 0, 7); g.fill(); } }
    else if (kind === 'stone') { noise(1200, 0.12); for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(90,90,95,' + (0.15 + rnd() * 0.25) + ')'; g.lineWidth = 0.6 + rnd() * 1.4; let x = rnd() * 256, y = rnd() * 256; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) { x += (rnd() - 0.3) * 50; y += (rnd() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); } }
    else if (kind === 'metal') { for (let y = 0; y < 256; y += 2) { g.fillStyle = sh(0.9 + rnd() * 0.2); g.fillRect(0, y, 256, 2); } }
    else { noise(1800, 0.06); }
    const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(1 / SZ[0], 1 / SZ[1]); tx.anisotropy = 4; if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; const out = { tx, kind }; texCache.set(key, out); return out;
  }
  let curMat = null; /* vật liệu của khối đang dựng (dùng chọn texture) */
  const matOfColor = (c) => { const k = new T.Color(c).getHexString(); const m = doc.materials.find((q) => new T.Color(doc.matShade(q.name)).getHexString() === k); return m ? m.name : null; };
  let skyTx = null;
  function skyTex() { if (skyTx) return skyTx; const cv = document.createElement('canvas'); cv.width = 2; cv.height = 256; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#6f9ee0'); gr.addColorStop(0.55, '#b9d4f2'); gr.addColorStop(1, '#eef3f8'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); skyTx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) skyTx.colorSpace = T.SRGBColorSpace; return skyTx; }
  const groundSh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShadowMaterial({ opacity: 0.3 })); groundSh.rotation.x = -Math.PI / 2; groundSh.receiveShadow = true; groundSh.raycast = () => {}; groundSh.userData.noPick = 1; groundSh.visible = false; groundSh.renderOrder = -1; scene.add(groundSh); scene.add(sun.target); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  /* ----- Background: None / Sky / Gradient / Solid Color / Image ----- */
  const bgTexCache = new Map(); let bgImgSrc = '', bgImgTex = null;
  const hexMix = (a, b, t) => { const A = new T.Color(a), B = new T.Color(b); return '#' + A.lerp(B, t).getHexString(); };
  function gradTex(stops) { const key = stops.join(); if (bgTexCache.has(key)) return bgTexCache.get(key); const cv = document.createElement('canvas'); cv.width = 2; cv.height = 256; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; bgTexCache.set(key, tx); return tx; }
  /* ảnh nền: "Cover" lấp đầy khung (cắt phần thừa), "Stretch" kéo giãn */
  function fitBgImage() {
    if (!bgImgTex || !bgImgTex.image || !gdoLast) return; const im = bgImgTex.image, iw = im.naturalWidth || im.width || 1, ih = im.naturalHeight || im.height || 1, [w, h] = size(), ar = (w / h) / (iw / ih);
    if (gdoLast.bg.fit === 'cover') { if (ar > 1) { bgImgTex.repeat.set(1, 1 / ar); bgImgTex.offset.set(0, (1 - 1 / ar) / 2); } else { bgImgTex.repeat.set(ar, 1); bgImgTex.offset.set((1 - ar) / 2, 0); } } else { bgImgTex.repeat.set(1, 1); bgImgTex.offset.set(0, 0); }
    bgImgTex.needsUpdate = true;
  }
  function bgOf(b) {
    if (b.type === 'sky') return gradTex([b.top, hexMix(b.top, b.hor, 0.6), b.hor]);
    if (b.type === 'gradient') return gradTex([b.top, b.hor, b.gnd]);
    if (b.type === 'solid') return new T.Color(b.solid);
    if (b.type === 'image' && b.img) {
      if (bgImgSrc !== b.img) { bgImgSrc = b.img; const im = new Image(); const tx = new T.Texture(im); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; tx.wrapS = tx.wrapT = T.ClampToEdgeWrapping; bgImgTex = tx; im.onload = () => { tx.needsUpdate = true; fitBgImage(); redraw(); }; im.src = b.img; }
      fitBgImage(); return bgImgTex;
    }
    return new T.Color(0xffffff);
  }
  /* ----- Mặt Trời + Ambient Shadows (xấp xỉ: 5 đèn "bầu trời" mờ có bóng, đỉnh đầu + 4 hướng xiên) ----- */
  let headlight = false, ambSh = null; const sceneC = new T.Vector3();
  function placeSun() {
    const d = gdoLast; if (!d) return;
    if (headlight) { sun.target.position.set(0, 0, 0); sun.position.copy(cam.position); }
    else if (d.sunCustom) { const g = gdoG(), az = (g.sunAz + (g.sunRel ? camAz() : 0)) * Math.PI / 180, al = g.sunAlt * Math.PI / 180, k = sceneR * 3 + 10; sun.target.position.copy(sceneC); sun.position.set(sceneC.x + Math.cos(al) * Math.sin(az) * k, sceneC.y + Math.sin(al) * k, sceneC.z - Math.cos(al) * Math.cos(az) * k); }
    else { sun.target.position.set(0, 0, 0); sun.position.set(6, 12, 8); }
    sun.target.updateMatrixWorld();
  }
  /* Consistent Colors: đèn chính đi theo camera (màu đồng nhất), nên bóng do một Mặt Trời riêng cường độ 0 tạo ra — chỉ hiện trên mặt hứng bóng, không đổi sắc độ các mặt */
  let shSunL = null; function shadowSun() { if (!shSunL) { shSunL = new T.DirectionalLight(0xffffff, 0); shSunL.shadow.mapSize.set(2048, 2048); shSunL.shadow.bias = -0.0005; shSunL.shadow.normalBias = 0.03; scene.add(shSunL, shSunL.target); } return shSunL; }
  function ambientLights(on, c, r) {
    if (on && !ambSh) { ambSh = []; for (const [az, al, it] of [[0, 88, 0.16], [0, 55, 0.07], [90, 55, 0.07], [180, 55, 0.07], [270, 55, 0.07]]) { const l = new T.DirectionalLight(0xffffff, it); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.userData.def = [az, al]; scene.add(l, l.target); ambSh.push(l); } }
    if (!ambSh) return; const k = r * 3 + 10;
    for (const l of ambSh) { l.visible = on; if (!on) continue; const [az, al] = l.userData.def, a = az * Math.PI / 180, e = al * Math.PI / 180; l.target.position.copy(c); l.target.updateMatrixWorld(); l.position.set(c.x + Math.cos(e) * Math.sin(a) * k, c.y + Math.sin(e) * k, c.z - Math.cos(e) * Math.cos(a) * k); const sc = l.shadow.camera; sc.left = sc.bottom = -r * 1.25; sc.right = sc.top = r * 1.25; sc.near = 0.1; sc.far = r * 8 + 30; sc.updateProjectionMatrix(); }
  }
  /* Ambient Shadows = Ambient Occlusion (SSAO): chỗ hai mặt giao nhau / sát chân tường tối mềm dần, không có hướng nắng.
     Vẽ độ sâu cảnh (chỉ khối đặc) vào texture → shader lấy mẫu bán cầu quanh pháp tuyến → làm mờ có xét độ sâu → nhân vào ảnh đã vẽ. */
  let aoR = null;
  function aoInit() {
    if (aoR) return aoR;
    const mk = () => new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true });
    const common = 'uniform sampler2D tDepth; uniform mat4 pInv; uniform mat4 proj; uniform vec2 res; uniform float rad; varying vec2 vUv;\n#include <packing>\nfloat rdD(vec2 uv){ return unpackRGBAToDepth(texture2D(tDepth, uv)); }\nvec3 vp(vec2 uv){ float d = rdD(uv); vec4 p = pInv * vec4(uv * 2. - 1., d * 2. - 1., 1.); return p.xyz / p.w; }\n';
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
    const u = () => ({ tDepth: { value: null }, pInv: { value: new T.Matrix4() }, proj: { value: new T.Matrix4() }, res: { value: new T.Vector2(1, 1) }, rad: { value: 1 }, tAo: { value: null }, strength: { value: 0.8 } });
    const aoMat = new T.ShaderMaterial({ uniforms: u(), vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: common + `
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        float d = rdD(vUv); if (d > 0.9999) { gl_FragColor = vec4(1.); return; }
        vec3 P = vp(vUv); vec2 px = 1. / res;
        vec3 ax = vp(vUv + vec2(px.x, 0.)) - P, bx = P - vp(vUv - vec2(px.x, 0.)); if (abs(ax.z) > abs(bx.z)) ax = bx;
        vec3 ay = vp(vUv + vec2(0., px.y)) - P, by = P - vp(vUv - vec2(0., px.y)); if (abs(ay.z) > abs(by.z)) ay = by;
        vec3 N = normalize(cross(ax, ay)); if (N.z < 0.) N = -N;
        vec3 T0 = normalize(abs(N.x) < 0.9 ? cross(N, vec3(1., 0., 0.)) : cross(N, vec3(0., 1., 0.))); vec3 B0 = cross(N, T0);
        float ang = (mod(gl_FragCoord.x, 4.) * 4. + mod(gl_FragCoord.y, 4.)) / 16. * 6.2831853, occ = 0.; /* xoay đều theo ô 4×4 → khi làm mờ 5×5 nhiễu triệt tiêu */
        for (int i = 0; i < 20; i++) {
          float fi = float(i), a = ang + fi * 2.3999632, r = sqrt((fi + 0.5) / 20.), sc = mix(0.15, 1., (fi + 1.) / 20.);
          vec3 l = vec3(r * cos(a), r * sin(a), sqrt(max(0., 1. - r * r)));
          vec3 sp = P + (T0 * l.x + B0 * l.y + N * l.z) * rad * sc;
          vec4 q = proj * vec4(sp, 1.); vec2 uv = q.xy / q.w * 0.5 + 0.5;
          if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) continue;
          if (rdD(uv) > 0.9999) continue;
          vec3 S = vp(uv);
          float rc = smoothstep(0., 1., rad / max(1e-4, abs(P.z - S.z)));
          occ += (S.z > sp.z + 0.02 * rad ? 1. : 0.) * rc;
        }
        gl_FragColor = vec4(vec3(1. - occ / 20.), 1.);
      }` });
    const cpMat = new T.ShaderMaterial({ uniforms: u(), vertexShader: vs, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
      fragmentShader: common + `
      uniform sampler2D tAo; uniform float strength;
      void main(){
        float d = rdD(vUv); if (d > 0.9999) { gl_FragColor = vec4(1.); return; }
        float z0 = vp(vUv).z, sum = 0., wsum = 0.; vec2 px = 1. / res;
        for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) {
          vec2 uv = vUv + vec2(float(i), float(j)) * px; if (rdD(uv) > 0.9999) continue;
          float w = abs(vp(uv).z - z0) < 0.04 * rad ? 1. : 0.; sum += texture2D(tAo, uv).r * w; wsum += w;
        }
        float ao = wsum > 0. ? sum / wsum : 1.;
        gl_FragColor = vec4(vec3(1. - strength * (1. - ao)), 1.);
      }` });
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), aoMat); quad.frustumCulled = false; const qs = new T.Scene(); qs.add(quad);
    aoR = { depthRT: mk(), aoRT: mk(), depthMat: new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), aoMat, cpMat, quad, qs, qcam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), v2: new T.Vector2(), col: new T.Color() };
    return aoR;
  }
  function aoRender() {
    if (!renderer || navMove || S.view !== '3d' || S.wire || !gdoLast || !gdoLast.ambientShadows) return;
    const R = aoInit(), d = gdoLast, db = renderer.getDrawingBufferSize(R.v2), W = Math.max(2, db.x | 0), H = Math.max(2, db.y | 0);
    if (R.depthRT.width !== W || R.depthRT.height !== H) { R.depthRT.setSize(W, H); R.aoRT.setSize(W, H); }
    const hid = []; scene.traverse((o) => { if (o.visible && (o.isLine || o.isLineSegments || o.isPoints || o.isSprite || (o.isMesh && o !== groundSh && ((o.userData && o.userData.sil) || (o.material && o.material.transparent && !(o.material.opacity >= 1)))))) { hid.push(o); o.visible = false; } });
    const sct = renderer.getScissorTest(), shE = renderer.shadowMap.enabled, ac = renderer.autoClear, cc = renderer.getClearColor(R.col).getHex(), ca = renderer.getClearAlpha(), bg = scene.background;
    renderer.setScissorTest(false); renderer.shadowMap.enabled = false; renderer.autoClear = true; scene.background = null; renderer.setClearColor(0xffffff, 1);
    scene.overrideMaterial = R.depthMat; renderer.setRenderTarget(R.depthRT); renderer.render(scene, cam); scene.overrideMaterial = null; scene.background = bg;
    for (const o of hid) o.visible = true;
    const rad = Math.min(1.6, Math.max(0.45, sceneR * 0.1)), set = (m) => { const un = m.uniforms; un.tDepth.value = R.depthRT.texture; un.pInv.value.copy(cam.projectionMatrixInverse); un.proj.value.copy(cam.projectionMatrix); un.res.value.set(W, H); un.rad.value = rad; };
    set(R.aoMat); set(R.cpMat); R.cpMat.uniforms.tAo.value = R.aoRT.texture; R.cpMat.uniforms.strength.value = Math.min(1, 0.8 * Math.max(0.2, d.shadowF));
    R.quad.material = R.aoMat; renderer.setRenderTarget(R.aoRT); renderer.render(R.qs, R.qcam);
    renderer.setRenderTarget(null); renderer.setScissorTest(sct); renderer.shadowMap.enabled = shE; renderer.autoClear = false; renderer.setClearColor(cc, ca);
    R.quad.material = R.cpMat; renderer.render(R.qs, R.qcam); renderer.autoClear = ac;
  }
  function applyLighting() {
    gdoMemo = null; const st = styleOf(), is3 = S.view === '3d', raw = doc.viewProp(vkey()), g = gdoG();
    const bb = new T.Box3().setFromObject(wallsGroup), ok = !bb.isEmpty(), c = ok ? bb.getCenter(new T.Vector3()) : new T.Vector3(), r = ok ? Math.max(3, bb.getBoundingSphere(new T.Sphere()).radius) : 10; sceneR = r; sceneC.copy(c);
    const d = gdoD(); d.sunCustom = raw.sunAz !== undefined || raw.sunAlt !== undefined || d.castShadows || g.sunRel || d.ambientShadows; headlight = is3 && st === 'consistent'; d.sunRelActive = !!(g.sunRel && d.sunCustom && !headlight); gdoLast = d;
    scene.background = bgOf(d.bg);
    const shadows = d.castShadows, amb = d.ambientShadows, anyS = shadows; /* Ambient Shadows là SSAO (aoRender), không dùng bản đồ bóng */
    hemi.intensity = (headlight ? 0.8 : st === 'realistic' ? 0.7 : st === 'hidden' ? 0.95 : 0.85) * d.ambF * 1; sun.intensity = d.sunOn ? (headlight ? 0.55 : st === 'realistic' ? 1.05 : st === 'hidden' ? 14 : 0.85) * d.sunF : 0;
    if (toonStyle()) { hemi.color.set(0xffffff); hemi.groundColor.set(0xffffff); hemi.intensity = 0.69 * d.ambF * 1; sun.intensity = d.sunOn ? 2.45 * d.sunF : 0; } else if (is3 && st === 'hidden') { hemi.color.set(0xffffff); hemi.groundColor.set(0xffffff); } else { hemi.color.set(0xdfe8ff); hemi.groundColor.set(0x3a4252); }
    placeSun(); sun.castShadow = shadows && !headlight; { const l = shadowSun(); l.visible = headlight && shadows; l.castShadow = headlight && shadows; if (l.visible) { const al = g.sunAlt * Math.PI / 180, az = (g.sunAz + (g.sunRel ? camAz() : 0)) * Math.PI / 180, k = r * 3 + 10; l.target.position.copy(c); l.target.updateMatrixWorld(); l.position.set(c.x + Math.cos(al) * Math.sin(az) * k, c.y + Math.sin(al) * k, c.z - Math.cos(al) * Math.cos(az) * k); const q = l.shadow.camera; q.left = q.bottom = -r * 1.6; q.right = q.top = r * 1.6; q.near = 0.1; q.far = r * 8 + 30; q.updateProjectionMatrix(); } } const sc = sun.shadow.camera; sc.left = sc.bottom = -r * 1.6; sc.right = sc.top = r * 1.6; sc.near = 0.1; sc.far = r * 8 + 30; sc.updateProjectionMatrix();
    ambientLights(false, c, r);
    if (renderer) {
      renderer.shadowMap.needsUpdate = true; renderer.shadowMap.enabled = anyS; renderer.shadowMap.type = T.PCFSoftShadowMap; if (sun.shadow.intensity !== undefined) sun.shadow.intensity = Math.max(0, Math.min(1, d.shadowF));
      renderer.toneMapping = d.manualExposure ? T.LinearToneMapping : T.NoToneMapping; renderer.toneMappingExposure = d.exposure;
      if (renderer.getPixelRatio() !== d.pixelRatio) { renderer.setPixelRatio(d.pixelRatio); const [w, h] = size(); renderer.setSize(w, h, false); }
    }
    canvas.style.filter = d.cssFilter;
    /* mặt phẳng hứng bóng dự phòng (chỉ hứng bóng, không chọn / bắt điểm được): đặt ở Level thấp nhất, rộng đủ phủ mô hình + vùng bóng đổ dài theo độ cao Mặt Trời */
    { const lv = (doc.levels || []).map((l) => l.elev * MM), y0 = (lv.length ? Math.min(...lv) : 0) - 0.003, el = Math.max(8, g.sunAlt) * Math.PI / 180, bh = ok ? Math.max(0.5, bb.max.y - y0) : 3, reach = Math.min(400, bh / Math.tan(el)), ext = Math.max(ok ? bb.max.x - bb.min.x : 10, ok ? bb.max.z - bb.min.z : 10) + 2 * reach + 20;
      groundSh.material.opacity = d.shadowOpacity; groundSh.material.color.set(d.shadowColor); groundSh.visible = anyS || amb; groundSh.position.set(c.x, y0, c.z); groundSh.scale.set(ext, ext, 1); }
    wallsGroup.traverse((o) => { if (o.isMesh && !o.userData.sil) { o.castShadow = anyS; o.receiveShadow = anyS; } });
  }
  const styleOf = () => (S.wire ? 'wire' : (doc.viewProp(vkey()).style || 'hidden'));
  const edgeBase = () => { if (S.bw) return 0x000000; const s = styleOf(); return s === 'shaded' || s === 'consistent' ? 0x1b1f27 : 0x2a303b; };
  /* chế độ đen trắng: đổi màu vật liệu sang thang xám (giữ độ sáng tương đối) */
  function bwCol(c) { if (!S.bw) return c; const k = new T.Color(c), l = 0.299 * k.r + 0.587 * k.g + 0.114 * k.b, g = Math.max(0.78, Math.min(1, 0.75 + 0.25 * l)); return new T.Color(g, g, g); }
  const CATS = [['walls', 'Wall'], ['floors', 'Floor'], ['columns', 'Column'], ['stairs', 'Stairs'], ['railings', 'Railing'], ['rooms', 'Room'], ['areas', 'Area'], ['notes', 'Annotate'], ['comps', 'Component'], ['shafts', 'Shaft'], ['unders', 'Image/CAD underlay'], ['curtains', 'Curtain wall'], ['mlines', 'Model line'], ['t3d', '3D Text'], ['doors', 'Door'], ['windows', 'Window'], ['grids', 'Grid'], ['dims', 'Dimension'], ['levels', 'Elevation (Level)'], ['sections', 'Section']];
  const vis = (cat) => { const v = doc.viewProp(vkey()).vis; return !v || v[cat] !== false; };
  function bandGeo(shp, hMm, cuts) {
    if (!cuts || !cuts.length) { const g = new T.ExtrudeGeometry(shp, { depth: hMm * MM, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; }
    const eds = [0].concat(cuts, [hMm]), P = [], N = [], U = [];
    for (let i = 0; i + 1 < eds.length; i++) { const g = new T.ExtrudeGeometry(shp, { depth: (eds[i + 1] - eds[i]) * MM, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, eds[i] * MM, 0); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); g.dispose(); }
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); out.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return out;
  }
  /* tường có Profile: đỉnh/đáy của mảnh xiên theo vị trí dọc tường */
  function pieceRise(sl, w) {
    const L = doc.length(w) || 1, ux = (w.b[0] - w.a[0]) / L, uy = (w.b[1] - w.a[1]) / L, dt = (sl.tb - sl.ta) || 1, r = () => 0;
    const rf = sl.zt ? doc.wallRoofFn(w) : null, zw0 = doc.wallZ(w).z0;
    r.prof = rf ? (x, y) => { const q = Math.max(0, Math.min(1, (((x - w.a[0]) * ux + (y - w.a[1]) * uy) - sl.ta) / dt)); return [zw0 + rf(x, y) - sl.z1, sl.zb[0] + (sl.zb[1] - sl.zb[0]) * q - sl.z0]; } : (x, y) => { const q = Math.max(0, Math.min(1, (((x - w.a[0]) * ux + (y - w.a[1]) * uy) - sl.ta) / dt)); return [sl.zt[0] + (sl.zt[1] - sl.zt[0]) * q - sl.z1, sl.zb[0] + (sl.zb[1] - sl.zb[0]) * q - sl.z0]; };
    return r;
  }
  function prismGeo(poly, hMm, rise, holes, cuts) { const shp = new T.Shape(poly.map((p) => new T.Vector2(p[0] * MM, p[1] * MM))); for (const h of holes || []) shp.holes.push(new T.Path(h.map((p) => new T.Vector2(p[0] * MM, p[1] * MM)))); const geo = bandGeo(shp, hMm, cuts); if (rise && rise.prof) { const ps = geo.attributes.position, H = hMm * MM; for (let i = 0; i < ps.count; i++) { const d = rise.prof(ps.getX(i) / MM, -ps.getZ(i) / MM), fr = H > 0 ? Math.max(0, Math.min(1, ps.getY(i) / H)) : 0; ps.setY(i, ps.getY(i) + (d[1] + (d[0] - d[1]) * fr) * MM); } geo.computeVertexNormals(); } else if (rise) { const ps = geo.attributes.position; for (let i = 0; i < ps.count; i++) ps.setY(i, ps.getY(i) + rise(ps.getX(i) / MM, -ps.getZ(i) / MM) * MM); geo.computeVertexNormals(); } return geo; }
  /* Tô 2 tông: chỗ có nắng = màu nguyên bản, chỗ không có nắng / bị che = tối đi (~50%) — như Revit */
  let toonGM = null; const toonMat = (o) => { if (!toonGM) { toonGM = new T.DataTexture(new Uint8Array([0, 255]), 2, 1, T.RedFormat); toonGM.minFilter = toonGM.magFilter = T.NearestFilter; toonGM.generateMipmaps = false; toonGM.needsUpdate = true; } return new T.MeshToonMaterial(Object.assign({ gradientMap: toonGM }, o)); };
  const toonStyle = () => S.view === '3d' && !S.wire && ['shaded', 'textures', 'realistic'].includes(styleOf());
  function solidMat(color) {
    const st = styleOf(), flat = S.view !== '3d';
    if (st === 'wire') return new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    let m;
    if (!flat && (st === 'textures' || st === 'realistic')) { /* Textures/Realistic luôn dùng màu thật, không theo chế độ trắng đen */
      const nm = curMat || matOfColor(color), tt = nm ? matTex(nm, doc.matShade(nm, color)) : null, gl = nm ? doc.matGloss(nm) : 0.3, mt = tt && tt.kind === 'metal' ? 0.55 * gl : 0;
      m = toonMat({ color: tt ? 0xffffff : bwCol(color), map: tt ? tt.tx : null });
    } else if (!flat && st === 'consistent') m = new T.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0 }); /* Consistent Colors: luôn màu vật liệu thật (không theo chế độ trắng đen), đổ sáng theo hướng nhìn nên mỗi mặt giữ một sắc độ */
    else if (!flat && st === 'hidden' && gdoD().castShadows) m = new T.MeshLambertMaterial({ color: 0xffffff }); /* Hidden Line + Cast Shadows: mặt quay lưng Mặt Trời / nằm trong bóng tối hơn mặt được chiếu */
    else if (!flat && st === 'shaded') m = toonMat({ color: S.bw ? 0xffffff : bwCol(color) });
    else m = (st === 'hidden' || S.bw) ? new T.MeshBasicMaterial({ color: 0xffffff }) : new T.MeshStandardMaterial({ color: bwCol(color), roughness: 0.92, metalness: 0 });
    { const op = gdoD().opacity; if (op < 1) { m.transparent = true; m.opacity = op; m.depthWrite = false; } }
    m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; return m;
  }
  /* mỗi khối: một mesh (để chọn / che nét khuất) + các cạnh; mud / eud: userData của mesh và của cạnh */
  let joinVolCache = new Map(), slabCache = new Map();
  function joinEdges(eg, key, z0, own) {
    if (!key || !doc.joins.length) return eg; let vols = joinVolCache.get(key); if (!vols) { vols = doc.joinedVolumes(key); joinVolCache.set(key, vols); } if (!vols.length) return eg;
    const P = eg.attributes.position, segs = []; for (let i = 0; i + 1 < P.count; i += 2) segs.push([[P.getX(i) / MM, -P.getZ(i) / MM, P.getY(i) / MM + z0], [P.getX(i + 1) / MM, -P.getZ(i + 1) / MM, P.getY(i + 1) / MM + z0]]);
    const keep = MD.outsideSegs3(segs, vols), pos = []; if (own) for (const sg of MD.outsideSegs3(MD.intersectSegs(own.poly, own.z0, own.z1, vols, key), vols.map((v) => Object.assign({}, v, { incl: false })))) keep.push(sg); for (const [a, b] of keep) pos.push(a[0] * MM, (a[2] - z0) * MM, -a[1] * MM, b[0] * MM, (b[2] - z0) * MM, -b[1] * MM);
    eg.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); return g;
  }
  /* đầu tường đã nối với tường khác (góc vát / chữ T): bỏ nét ngang trên mặt đầu tường (đường chéo ở mặt trên và mặt dưới) — giống Revit */
  /* tường gắn mái dốc: chỉ giữ nét song song hoặc vuông góc với tường (và nét đứng); bỏ nét chéo do chia mảnh / vát góc / đường hông cắt qua */
  function orthoEdges(eg, w, z0) {
    const L = doc.length(w) || 1, ux = (w.b[0] - w.a[0]) / L, uy = (w.b[1] - w.a[1]) / L, A = eg.attributes.position, pos = []; let cut = 0;
    for (let i = 0; i + 1 < A.count; i += 2) {
      const dx = (A.getX(i + 1) - A.getX(i)) / MM, dy = -(A.getZ(i + 1) - A.getZ(i)) / MM, l = Math.hypot(dx, dy);
      if (l > 1) { const c = Math.abs((dx * ux + dy * uy) / l), s2 = Math.abs((-dx * uy + dy * ux) / l); if (c < 0.999 && s2 < 0.999) { cut++; continue; } }
      pos.push(A.getX(i), A.getY(i), A.getZ(i), A.getX(i + 1), A.getY(i + 1), A.getZ(i + 1));
    }
    if (!cut) return eg; eg.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); return g;
  }
  /* tường cong có cửa: các nét hướng tâm trên mặt trên / mặt dưới tại ranh giới giữa hai mảnh cùng chạm mặt đó chỉ là đường nối nội bộ → bỏ */
  function arcPieceSeams(eg, wid, z0, z1) {
    const w = doc.wall(wid); if (!w || !w.bulge) return eg; const F = doc.arcFaces(w); if (!F) return eg; const pcs = doc.wallPieces(w).filter((q) => q.fa !== undefined); if (pcs.length < 2) return eg;
    const zz = doc.wallZ(w), drop = [], bs = new Set(pcs.flatMap((q) => [+q.fa.toFixed(6), +q.fb.toFixed(6)]));
    for (const f of bs) { if (f <= 1e-6 || f >= 1 - 1e-6) continue; for (const z of [z0, z1]) { const A = pcs.filter((q) => Math.abs(q.fb - f) < 1e-6 && Math.abs((z === z0 ? q.z0 : q.z1) - z) < 0.5), B = pcs.filter((q) => Math.abs(q.fa - f) < 1e-6 && Math.abs((z === z0 ? q.z0 : q.z1) - z) < 0.5); if (A.length && B.length) drop.push([doc.arcPt(F, F.rl, f), doc.arcPt(F, F.rr, f), z]); } }
    if (!drop.length) return eg; void zz; const nr = (p, q) => Math.abs(p[0] - q[0]) < 1 && Math.abs(p[1] - q[1]) < 1, A0 = eg.attributes.position, pos = []; let cut = 0;
    for (let i = 0; i + 1 < A0.count; i += 2) { const a = [A0.getX(i) / MM, -A0.getZ(i) / MM, A0.getY(i) / MM + z0], b = [A0.getX(i + 1) / MM, -A0.getZ(i + 1) / MM, A0.getY(i + 1) / MM + z0];
      if (Math.abs(a[2] - b[2]) < 0.5 && drop.some(([p, q, z]) => Math.abs(a[2] - z) < 0.5 && ((nr(a, p) && nr(b, q)) || (nr(a, q) && nr(b, p))))) { cut++; continue; } pos.push(A0.getX(i), A0.getY(i), A0.getZ(i), A0.getX(i + 1), A0.getY(i + 1), A0.getZ(i + 1)); }
    if (!cut) return eg; eg.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); return g;
  }
  function seamEdges(eg, wid, z0) {
    const w = doc.wall(wid); if (w && w.bulge) { /* tường cong: bỏ mọi nét ở đầu tường đã nối với tường khác (nét đứng + nét ngang) */
      const F = doc.arcFaces(w); if (!F) return eg; const caps = []; for (const [end, f] of [['a', 0], ['b', 1]]) if (doc.capJoined(w, end)) caps.push([doc.arcPt(F, F.rl, f), doc.arcPt(F, F.rr, f)]);
      if (!caps.length) return eg; const nr = (p, q) => Math.abs(p[0] - q[0]) < 1 && Math.abs(p[1] - q[1]) < 1, A = eg.attributes.position, pos = []; let cut = 0;
      for (let i = 0; i + 1 < A.count; i += 2) { const a = [A.getX(i) / MM, -A.getZ(i) / MM], b = [A.getX(i + 1) / MM, -A.getZ(i + 1) / MM]; if (caps.some(([p, q]) => (nr(a, p) || nr(a, q)) && (nr(b, p) || nr(b, q)))) { cut++; continue; } pos.push(A.getX(i), A.getY(i), A.getZ(i), A.getX(i + 1), A.getY(i + 1), A.getZ(i + 1)); }
      if (!cut) return eg; eg.dispose(); const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); return g2;
    }
    if (w && w.sm && !w.bulge) { /* chuỗi tường trơn (ellipse): bỏ nét đứng và nét ngang ở mối nối với tường cùng chuỗi */
      const P0 = doc.wallPolygon(w), cs = []; for (const [end, i1, i2] of [['a', 0, 3], ['b', 1, 2]]) { const Pe = w[end]; if (doc.walls.some((o) => o !== w && o.sm === w.sm && (MD.same ? MD.same(o.a, Pe) || MD.same(o.b, Pe) : (Math.hypot(o.a[0] - Pe[0], o.a[1] - Pe[1]) < 0.5 || Math.hypot(o.b[0] - Pe[0], o.b[1] - Pe[1]) < 0.5)))) cs.push([P0[i1], P0[i2]]); }
      if (cs.length) { const nr = (p, q) => Math.abs(p[0] - q[0]) < 1 && Math.abs(p[1] - q[1]) < 1, A0 = eg.attributes.position, pos0 = []; let cut0 = 0;
        for (let i = 0; i + 1 < A0.count; i += 2) { const a = [A0.getX(i) / MM, -A0.getZ(i) / MM], b = [A0.getX(i + 1) / MM, -A0.getZ(i + 1) / MM]; if (cs.some(([p, q]) => (nr(a, p) || nr(a, q)) && (nr(b, p) || nr(b, q)))) { cut0++; continue; } pos0.push(A0.getX(i), A0.getY(i), A0.getZ(i), A0.getX(i + 1), A0.getY(i + 1), A0.getZ(i + 1)); }
        if (cut0) { eg.dispose(); eg = new T.BufferGeometry(); eg.setAttribute('position', new T.Float32BufferAttribute(pos0, 3)); } }
    }
    if (!w || !(doc.isJoined(w, 'a') || doc.isJoined(w, 'b'))) return eg;
    const P = doc.wallPolygon(w), ends = [], mit = (e) => { const j = doc._join(w, e); return !!j && (!j.kind || !!w.attTop); }; /* tường gắn mái: mọi đầu đã nối đều bỏ nét chéo/ngang ở mặt đầu, chỉ còn nét đứng ở góc */ /* chỉ bỏ nét ở đầu vát góc; đầu đi xuyên / dừng ở mặt tường kia vẫn còn mặt đầu lộ ra nên giữ nét */ if (mit('a')) ends.push([P[3], P[0]]); if (mit('b')) ends.push([P[1], P[2]]); if (!ends.length) return eg;
    const near = (p, q) => Math.abs(p[0] - q[0]) < 1 && Math.abs(p[1] - q[1]) < 1, onCap = (r, p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], L2 = dx * dx + dy * dy || 1, t = ((r[0] - p[0]) * dx + (r[1] - p[1]) * dy) / L2; return t > -0.001 && t < 1.001 && Math.hypot(r[0] - p[0] - dx * t, r[1] - p[1] - dy * t) < 1; }, A = eg.attributes.position, pos = []; let cut = 0;
    for (let i = 0; i + 1 < A.count; i += 2) {
      const a = [A.getX(i) / MM, -A.getZ(i) / MM, A.getY(i) / MM + z0], b = [A.getX(i + 1) / MM, -A.getZ(i + 1) / MM, A.getY(i + 1) / MM + z0];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1 && ends.some(([p, q]) => onCap(a, p, q) && onCap(b, p, q))) { cut++; continue; } /* mọi nét nằm trên đường vát (kể cả đỉnh xiên theo mái, nét bị chia nhỏ) đều bỏ; nét đứng ở góc vẫn giữ */
      pos.push(A.getX(i), A.getY(i), A.getZ(i), A.getX(i + 1), A.getY(i + 1), A.getZ(i + 1));
    }
    if (!cut) return eg; eg.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); return g;
  }
  /* hai mặt nằm trên cùng một mặt phẳng và liền nhau (tường này đi tới mép ngoài tường kia, hoặc hai tường thẳng hàng) thì nét đứng ở chỗ nối biến mất — chỉ còn nét ở chỗ các mặt thật sự giao nhau */
  function coplanarEdges(eg, eud, poly, z0, z1) {
    const wid = eud && eud.wid, w = wid && doc.wall(wid); if (!w || w.bulge || !poly) return eg;
    const un = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1], hide = [];
    for (const o of doc.walls) {
      if (o === w || o.bulge) continue; let sl = slabCache.get(o.id); if (!sl) { sl = doc.wallSlabs(o); slabCache.set(o.id, sl); }
      for (const q of sl) { const lo = Math.max(z0, q.z0), hi = Math.min(z1, q.z1); if (hi - lo < 0.5) continue;
        for (let i = 0; i < poly.length; i++) { const p = poly[i], dW = [un(p, poly[(i + poly.length - 1) % poly.length]), un(p, poly[(i + 1) % poly.length])];
          for (let j = 0; j < q.poly.length; j++) { const c = q.poly[j]; if (Math.abs(c[0] - p[0]) > 1 || Math.abs(c[1] - p[1]) > 1) continue; const dO = [un(c, q.poly[(j + q.poly.length - 1) % q.poly.length]), un(c, q.poly[(j + 1) % q.poly.length])];
            for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) if (dot(dW[a], dO[b]) < -0.9995 && dot(dW[1 - a], dO[1 - b]) > 0.9995) hide.push([p[0], p[1], lo, hi]); } } }
    }
    if (!hide.length) return eg;
    const A = eg.attributes.position, pos = [], push = (a, b) => pos.push(a[0] * MM, (a[2] - z0) * MM, -a[1] * MM, b[0] * MM, (b[2] - z0) * MM, -b[1] * MM); let cut = 0;
    for (let i = 0; i + 1 < A.count; i += 2) {
      const a = [A.getX(i) / MM, -A.getZ(i) / MM, A.getY(i) / MM + z0], b = [A.getX(i + 1) / MM, -A.getZ(i + 1) / MM, A.getY(i + 1) / MM + z0];
      if (Math.abs(a[0] - b[0]) > 0.5 || Math.abs(a[1] - b[1]) > 0.5) { push(a, b); continue; }
      let pieces = [[Math.min(a[2], b[2]), Math.max(a[2], b[2])]];
      for (const h of hide) if (Math.abs(h[0] - a[0]) <= 1 && Math.abs(h[1] - a[1]) <= 1) { const nx = []; for (const [u, v] of pieces) { if (h[3] <= u + 0.01 || h[2] >= v - 0.01) { nx.push([u, v]); continue; } cut++; if (h[2] > u + 0.5) nx.push([u, h[2]]); if (h[3] < v - 0.5) nx.push([h[3], v]); } pieces = nx; }
      for (const [u, v] of pieces) push([a[0], a[1], u], [a[0], a[1], v]);
    }
    if (!cut) return eg; eg.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); return g;
  }
  function flatEdges(eg, fv, z0) {
    const P = eg.attributes.position, segs = []; for (let i = 0; i + 1 < P.count; i += 2) segs.push([[P.getX(i) / MM, -P.getZ(i) / MM, P.getY(i) / MM + z0], [P.getX(i + 1) / MM, -P.getZ(i + 1) / MM, P.getY(i + 1) / MM + z0]]);
    const keep = MD.flatFilterSegs(segs, fv.vols, fv.u), pos = []; for (const [a, b] of keep) pos.push(a[0] * MM, (a[2] - z0) * MM, -a[1] * MM, b[0] * MM, (b[2] - z0) * MM, -b[1] * MM);
    eg.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); return g;
  }
  /* nét bao nhìn thấy (silhouette) của mặt cong: đường đứng tại điểm mà mặt bắt đầu quay lưng khỏi camera; tính lại mỗi khung hình */
  const silList = [], on0 = () => false;
  function silAdd(poly, z0, z1, em, on) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(poly.length * 6), 3)); g.setDrawRange(0, 0); const ln = new T.LineSegments(g, em); ln.frustumCulled = false; ln.renderOrder = 1; wallsGroup.add(ln); silList.push({ poly, z0, z1, ln, on }); }
  /* chuỗi tường trơn (ellipse): một nét bao cho cả chuỗi, tính trên vòng ngoài */
  function smoothSil(wid, z0, z1, em, on) {
    const w = doc.wall(wid); if (!w || !w.sm || w.bulge) return; const key = w.sm + '|' + z0 + '|' + z1; if (silList.some((e) => e.key === key && e.ln.parent === wallsGroup)) return;
    const ch = doc.walls.filter((o) => o.sm === w.sm && !o.bulge).sort((p, q) => p.id - q.id), R1 = [], R2 = []; for (const o of ch) { const P = doc.wallPolygon(o); R1.push(P[0]); R2.push(P[3]); }
    const ar = (R) => { let a = 0; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a); };
    if (ch.length < 8) return; silAdd(ar(R1) >= ar(R2) ? R1 : R2, z0, z1, em, on); silList[silList.length - 1].key = key;
  }
  function silUpdate() {
    if (S.view !== '3d') return; const cx = cam.position.x / MM, cy = -cam.position.z / MM, vis0 = edgesOn(), orth = !!cam.isOrthographicCamera, wd = cam.getWorldDirection(new T.Vector3()), dx = -wd.x, dy = wd.z; /* hướng nhìn (ngang) → camera trực giao: đường bao song song, không phụ thuộc vị trí camera */
    for (let k = silList.length - 1; k >= 0; k--) {
      const e = silList[k]; if (e.ln.parent !== wallsGroup) { silList.splice(k, 1); continue; }
      const P = e.poly, n = P.length, pos = e.ln.geometry.attributes.position; let ar = 0; for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; ar += p[0] * q[1] - q[0] * p[1]; } const sg = ar >= 0 ? 1 : -1; let m = 0;
      const nrm = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / L * sg, -(q[0] - p[0]) / L * sg]; };
      for (let i = 0; i < n && (vis0 || e.on); i++) {
        const v = P[i], pv = P[(i + n - 1) % n], nx = P[(i + 1) % n], n1 = nrm(pv, v), n2 = nrm(v, nx), turn = n1[0] * n2[0] + n1[1] * n2[1]; if (turn < Math.cos(25 * Math.PI / 180)) continue; /* góc gấp đã có nét thường */
        if (((v[0] - pv[0]) * (nx[1] - v[1]) - (v[1] - pv[1]) * (nx[0] - v[0])) * sg <= 0) continue; /* chỉ mặt lồi (ngoài cùng); mặt lõm bên trong không tạo nét bao */ const f1 = orth ? n1[0] * -dx + n1[1] * -dy : n1[0] * (cx - v[0]) + n1[1] * (cy - v[1]), f2 = orth ? n2[0] * -dx + n2[1] * -dy : n2[0] * (cx - v[0]) + n2[1] * (cy - v[1]); if (f1 * f2 >= 0) continue;
        const ox = (n1[0] + n2[0]) / 2 * 4, oy = (n1[1] + n2[1]) / 2 * 4; /* đẩy nét ra ngoài 4 mm để không bị mặt tường che (z-fighting) */ pos.setXYZ(m++, (v[0] + ox) * MM, e.z0 * MM + 0.003, -(v[1] + oy) * MM); pos.setXYZ(m++, (v[0] + ox) * MM, e.z1 * MM, -(v[1] + oy) * MM);
      }
      pos.needsUpdate = true; e.ln.geometry.setDrawRange(0, m); e.ln.visible = m > 0;
    }
  }
  const SEL_BLUE = 0x7ea6ee;
  /* Toposolid: mặt trên theo lưới TIN, đáy song song, thành bên + đường đồng mức 3D */
  function topoMesh3D(f, z, k) {
    let M; try { M = doc.topoMetrics(f); } catch (e) { return false; } const m = M.mesh; if (!m || !m.T.length) return false; const th = f.thick || 1500, on = esOn(k), pos = [], idx = [];
    const V = (p, dz) => [p[0] * MM, (p[2] - (dz || 0)) * MM, -p[1] * MM]; m.V.forEach((p) => pos.push(...V(p, 0))); const n0 = m.V.length; m.V.forEach((p) => pos.push(...V(p, th)));
    for (const t of m.T) { idx.push(t[0], t[2], t[1]); idx.push(n0 + t[0], n0 + t[1], n0 + t[2]); }
    const ec = new Map(); for (const t of m.T) for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3], key = a < b ? a + '_' + b : b + '_' + a; const e = ec.get(key); if (e) e.n++; else ec.set(key, { a, b, n: 1 }); }
    for (const e of ec.values()) if (e.n === 1) idx.push(e.a, e.b, n0 + e.b, e.a, n0 + e.b, n0 + e.a);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const mat = solidMat(f.color); mat.side = T.DoubleSide; if (on) { if (mat.color) mat.color.set(SEL_BLUE); mat.transparent = true; mat.opacity = 0.82; } const mesh = new T.Mesh(geo, mat); Object.assign(mesh.userData, { key: k, on }); wallsGroup.add(mesh);
    const cp = []; const C = doc.topoContours(f); for (const c of C) for (const [a, b] of c.segs) cp.push(a[0] * MM, c.z * MM + 0.004, -a[1] * MM, b[0] * MM, c.z * MM + 0.004, -b[1] * MM);
    if (cp.length) { const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(cp, 3)); const cl = new T.LineSegments(cg, new T.LineBasicMaterial({ color: 0x5c4a2e })); cl.raycast = () => {}; wallsGroup.add(cl); }
    const eg = []; for (const e of ec.values()) if (e.n === 1) { eg.push(...V(m.V[e.a], 0), ...V(m.V[e.b], 0), ...V(m.V[e.a], th), ...V(m.V[e.b], th), ...V(m.V[e.a], 0), ...V(m.V[e.a], th)); }
    if (eg.length) { const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(eg, 3)); const l2 = new T.LineSegments(g2, new T.LineBasicMaterial({ color: on ? 0x6aa6ff : edgeBase() })); l2.raycast = () => {}; wallsGroup.add(l2); }
    return true;
  }
  /* Tường bị chia nhiều khối (do cửa/lỗ đục): phình mỗi khối ~0,4 mm để các khối chồng nhẹ lên nhau → không còn khe hở li ti (T-junction) hiện thành nét khi xoay góc nhìn; tường nhìn như 1 khối đặc. Chỉ áp cho mặt tô, nét cạnh vẫn tính từ hình gốc. */
  function inflateGeo(geo, e) {
    const g = geo.clone(), P = g.attributes.position; g.computeBoundingBox(); const c = g.boundingBox.getCenter(new T.Vector3());
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, x + (x > c.x + 1e-9 ? e : x < c.x - 1e-9 ? -e : 0), y + (y > c.y + 1e-9 ? e : y < c.y - 1e-9 ? -e : 0), z + (z > c.z + 1e-9 ? e : z < c.z - 1e-9 ? -e : 0)); }
    P.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
  function addSolid(poly, z0, z1, color, mud, eud, on, rise, holes, fv, cuts) {
    const geo = prismGeo(poly, z1 - z0, rise, holes, cuts), mesh = new T.Mesh(fv ? inflateGeo(geo, 0.4 * MM) : geo, solidMat(color)); mesh.position.y = z0 * MM; Object.assign(mesh.userData, mud, { on });
    if (on) { const mm = mesh.material; if (mm.color) mm.color.set(SEL_BLUE); if (mm.emissive) mm.emissive.set(0x1c3f8a); if (fv) { mm.transparent = false; mm.opacity = 1; } else { mm.transparent = true; mm.opacity = 0.82; } } /* chọn đối tượng → tô xanh kiểu Revit (hơi trong) cho mọi loại đối tượng */ wallsGroup.add(mesh);
    const em = new T.LineBasicMaterial({ color: on ? 0x6aa6ff : edgeBase() }); if (styleOf() === 'wire' && S.view !== '3d') em.depthTest = false;
    let eg0 = new T.EdgesGeometry(geo, 25); if (fv) eg0 = flatEdges(eg0, fv, z0); let eg1 = joinEdges(eg0, eud && (eud.ekey || (eud.wid ? 'w' + eud.wid : null)), z0, { poly, z0, z1 }); if (eud && eud.wid) { eg1 = seamEdges(eg1, eud.wid, z0); eg1 = arcPieceSeams(eg1, eud.wid, z0, z1); eg1 = coplanarEdges(eg1, eud, poly, z0, z1); { const ww = doc.wall(eud.wid); if (ww && ww.attTop) eg1 = orthoEdges(eg1, ww, z0); } } const ed = new T.LineSegments(eg1, em); ed.visible = edgesOn() || !!on; Object.assign(ed.userData, eud); ed.position.y = z0 * MM + 0.003; /* nâng nét 3 mm: nét chân tường nằm đúng mép dưới mặt tường nên bị khoét thành chấm */ wallsGroup.add(ed); if (poly.length >= 8 && !on0(on)) silAdd(poly, z0, z1, em, on); else if (eud && eud.wid && !on0(on)) smoothSil(eud.wid, z0, z1, em, on); return mesh;
  }
  /* Tường dạng B-rep (kiểu Revit): mỗi mặt tường là MỘT đa giác (vòng ngoài + vòng trong cho cửa/lỗ), tam giác hoá một lần với đỉnh dùng chung;
     nét vẽ lấy từ cạnh của vòng biên, không từ lưới tam giác → không có đường nối mảnh, không có khe hở T-junction. Trả về null nếu tường không hợp (tường cong, nối góc đổi theo cao độ…) → dùng cách chia mảnh cũ. */
  function addWallFaces(w, pcs, color, on) {
    const WF = window.KMBim.wallface; if (!WF || pcs.length < 2) return null; const arc = !!w.bulge, slabs = doc.wallSlabs(w); if (!slabs.length) return null;
    const L = doc.length(w) || 1, ux = (w.b[0] - w.a[0]) / L, uy = (w.b[1] - w.a[1]) / L, pr = (p) => (p[0] - w.a[0]) * ux + (p[1] - w.a[1]) * uy, zw = doc.wallZ(w), rf = doc.wallRoofFn(w), z0 = zw.z0;
    const at = (p0, p1, t) => { const t0 = pr(p0), t1 = pr(p1); t = Math.max(Math.min(t0, t1), Math.min(Math.max(t0, t1), t)); const f = (t - t0) / ((t1 - t0) || 1); return [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f]; };
    const AF = arc ? doc.arcFaces(w) : null, AE = arc ? doc.arcEnds(w) : null; if (arc && !AF) return null;
    /* ánh xạ (t, mặt trước/sau) → điểm mặt bằng; tường cong: theo cung, đầu cung có thể lệch do nối góc */
    const maps = (si) => {
      if (!arc) { const P = slabs[si].poly; return { FA: (t) => at(P[0], P[1], t), FB: (t) => at(P[3], P[2], t) }; }
      const eA = AE && slabs.ua !== false, eB = AE && slabs.ub !== false, d0 = Math.min(1, ...pcs.filter((q) => q.fa < 1e-9).map((q) => q.fb)), d1 = Math.max(0, ...pcs.filter((q) => q.fb > 1 - 1e-9).map((q) => q.fa));
      const mp = (f, l0, l1) => { f = Math.max(0, Math.min(1, f)); if (eA && f < d0) return l0 + (d0 - l0) * (f / d0); if (eB && f > d1) return d1 + (l1 - d1) * ((f - d1) / (1 - d1)); return f; };
      return { FA: (t) => doc.arcPt(AF, AF.rl, mp(t / L, AE ? AE.l0 : 0, AE ? AE.l1 : 1)), FB: (t) => doc.arcPt(AF, AF.rr, mp(t / L, AE ? AE.r0 : 0, AE ? AE.r1 : 1)) };
    };
    const dd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), groups = slabs.map(() => []), step = arc ? Math.PI / 90 : 0;
    for (const q of pcs) {
      if (arc && q.zt) return null; const zm = (q.z0 + q.z1) / 2; const si = slabs.findIndex((s) => zm >= s.z0 - 0.5 && zm <= s.z1 + 0.5); if (si < 0) return null; const { FA, FB } = maps(si);
      const ta = arc ? q.fa * L : q.ta !== undefined ? q.ta : Math.min(pr(q.poly[0]), pr(q.poly[3])), tb = arc ? q.fb * L : q.tb !== undefined ? q.tb : Math.max(pr(q.poly[1]), pr(q.poly[2])), n2 = q.poly.length / 2 - 1;
      if (arc ? (dd(FA(ta), q.poly[0]) > 2 || dd(FA(tb), q.poly[n2]) > 2 || dd(FB(tb), q.poly[n2 + 1]) > 2 || dd(FB(ta), q.poly[q.poly.length - 1]) > 2) : (dd(FA(ta), q.poly[0]) > 1 || dd(FA(tb), q.poly[1]) > 1 || dd(FB(tb), q.poly[2]) > 1 || dd(FB(ta), q.poly[3]) > 1)) return null;
      const it = { ta, tb, zb: q.zb ? q.zb.slice() : [q.z0, q.z0], zt: q.zt ? q.zt.slice() : [q.z1, q.z1], roof: !!(q.zt && rf) };
      if (arc) { const n = Math.max(1, Math.ceil(Math.abs(AF.sw) * (q.fb - q.fa) / step)); for (let i = 0; i < n; i++) groups[si].push(Object.assign({}, it, { ta: ta + (tb - ta) * i / n, tb: ta + (tb - ta) * (i + 1) / n })); } else groups[si].push(it);
    }
    const pos = [], nor = [], uvs = [];
    const V3 = (p, z) => [p[0] * MM, (z - z0) * MM, -p[1] * MM], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const tri = (a, b, c, ex, ua, ub, uc) => { let n = crs(sub(b, a), sub(c, a)); const l = Math.hypot(n[0], n[1], n[2]); if (l < 1e-12) return; if (n[0] * ex[0] + n[1] * ex[1] + n[2] * ex[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; n = [-n[0], -n[1], -n[2]]; } n = [n[0] / l, n[1] / l, n[2] / l]; for (const [v, u] of [[a, ua], [b, ub], [c, uc]]) { pos.push(v[0], v[1], v[2]); nor.push(n[0], n[1], n[2]); uvs.push(u[0], u[1]); } };
    const tMin = Math.min(...pcs.map((q) => arc ? q.fa * L : (q.ta !== undefined ? q.ta : Math.min(pr(q.poly[0]), pr(q.poly[3]))))), tMax = Math.max(...pcs.map((q) => arc ? q.fb * L : (q.tb !== undefined ? q.tb : Math.max(pr(q.poly[1]), pr(q.poly[2]))))), atEnd = (t) => w.sm && (Math.abs(t - tMin) < 0.01 || Math.abs(t - tMax) < 0.01); /* chuỗi tường trơn: đầu nối giữa hai nửa không có nét */
    const lines = [], seg = (a, b) => { if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 1e-9) lines.push(a[0], a[1], a[2], b[0], b[1], b[2]); };
    for (let si = 0; si < slabs.length; si++) {
      const { FA, FB } = maps(si), items = groups[si]; if (!items.length) continue; const comps = WF.loops(items, { keep: arc }); if (!comps.length) continue;
      for (const c of comps) {
        const loopsAll = [c.outer, ...c.holes], FF = [], BB = [];
        for (const lp of loopsAll) { FF.push([]); BB.push([]); const k = FF.length - 1; for (const v of lp) { const fp = FA(v.t), bp = FB(v.t); let zf = v.z, zb = v.z; if (v.roof && rf) { const a = z0 + rf(fp[0], fp[1]), b = z0 + rf(bp[0], bp[1]); if (isFinite(a)) zf = a; if (isFinite(b)) zb = b; } FF[k].push(V3(fp, zf)); BB[k].push(V3(bp, zb)); } }
        const all = loopsAll.flat(), tris = T.ShapeUtils.triangulateShape(c.outer.map((v) => new T.Vector2(v.t, v.z)), c.holes.map((h) => h.map((v) => new T.Vector2(v.t, v.z)))), Ff = FF.flat(), Bf = BB.flat();
        const uvF = (v) => [v.t * MM, v.z * MM];
        if (!arc) for (const [i, j, k] of tris) { const ex = [0, 1, 2].reduce((s0, m) => { const q = [i, j, k][m], d = sub(Ff[q], Bf[q]); return [s0[0] + d[0], s0[1] + d[1], s0[2] + d[2]]; }, [0, 0, 0]); tri(Ff[i], Ff[j], Ff[k], ex, uvF(all[i]), uvF(all[j]), uvF(all[k])); tri(Bf[i], Bf[j], Bf[k], [-ex[0], -ex[1], -ex[2]], uvF(all[i]), uvF(all[j]), uvF(all[k])); }
        loopsAll.forEach((lp, k) => {
          const n = lp.length; for (let i = 0; i < n; i++) {
            const j = (i + 1) % n, a = lp[i], b = lp[j], dt = b.t - a.t, dz = b.z - a.z, fi = FF[k][i], fj = FF[k][j], bi = BB[k][i], bj = BB[k][j], len = Math.hypot(dt, dz) * MM, tm = (a.t + b.t) / 2, tg = (() => { const p = FA(tm - 2), q = FA(tm + 2), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; })(), ex = [tg[0] * dz, -dt, -tg[1] * dz];
            tri(fi, fj, bj, ex, [0, 0], [len, 0], [len, 1]); tri(fi, bj, bi, ex, [0, 0], [len, 1], [0, 1]); const endEdge = Math.abs(dt) < 1e-9 && atEnd(a.t); if (!endEdge) { seg(fi, fj); seg(bi, bj); }
            const h = (A) => { const p = A[(i + n - 1) % n], c0 = A[i], q = A[j], d1 = sub(c0, p), d2 = sub(q, c0), l1 = Math.hypot(...d1), l2 = Math.hypot(...d2); if (l1 < 1e-9 || l2 < 1e-9) return false; return (d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2]) / (l1 * l2) < Math.cos((arc ? 20 : 3) * Math.PI / 180); };
            /* nét xuyên bề dày chỉ ở đỉnh thật sự gấp góc (đỉnh nằm giữa cạnh thẳng / cung trơn không có nét) */
            if ((h(FF[k]) || h(BB[k])) && !atEnd(a.t)) seg(FF[k][i], BB[k][i]);
          }
        });
      }
      if (arc) { /* mặt cong: chia theo từng dải ≤2° (chia tam giác theo dải để mặt không bị cắt thành dây cung); mỗi cạnh đứng của dải chứa mọi đỉnh z lân cận → không nứt T-junction */
        const RR = (v) => Math.round(v * 100) / 100, zs = new Map(); const addZ = (t, z, roof) => { const k = RR(t); if (!zs.has(k)) zs.set(k, new Map()); const m = zs.get(k), zk = RR(z); if (!m.has(zk) || roof) m.set(zk, { z, roof: !!roof }); };
        for (const it of items) { addZ(it.ta, it.zb[0]); addZ(it.tb, it.zb[1]); addZ(it.ta, it.zt[0], it.roof); addZ(it.tb, it.zt[1], it.roof); }
        const pt3 = (F, t, v) => { const fp = F(t); let z = v.z; if (v.roof && rf) { const a = z0 + rf(fp[0], fp[1]); if (isFinite(a)) z = a; } return V3(fp, z); };
        for (const it of items) {
          const sideZ = (t, lo, hi) => [...zs.get(RR(t)).values()].filter((v) => v.z > lo + 0.01 && v.z < hi - 0.01).sort((a, b) => a.z - b.z);
          const poly = [{ t: it.ta, z: it.zb[0] }, ...sideZ(it.ta, it.zb[0], it.zt[0]).map((v) => ({ t: it.ta, z: v.z, roof: v.roof })), { t: it.ta, z: it.zt[0], roof: it.roof }, { t: it.tb, z: it.zt[1], roof: it.roof }, ...sideZ(it.tb, it.zb[1], it.zt[1]).reverse().map((v) => ({ t: it.tb, z: v.z, roof: v.roof })), { t: it.tb, z: it.zb[1] }];
          const idx = T.ShapeUtils.triangulateShape(poly.map((v) => new T.Vector2(v.t, v.z)), []);
          for (const [i, j, k] of idx) { const q = [i, j, k], Fp = q.map((m) => pt3(FA, poly[m].t, poly[m])), Bp = q.map((m) => pt3(FB, poly[m].t, poly[m])), ex = [0, 1, 2].reduce((s0, m) => { const d = sub(Fp[m], Bp[m]); return [s0[0] + d[0], s0[1] + d[1], s0[2] + d[2]]; }, [0, 0, 0]), uu = q.map((m) => [poly[m].t * MM, poly[m].z * MM]);
            tri(Fp[0], Fp[1], Fp[2], ex, uu[0], uu[1], uu[2]); tri(Bp[0], Bp[1], Bp[2], [-ex[0], -ex[1], -ex[2]], uu[0], uu[1], uu[2]); }
        }
      }
    }
    if (!pos.length) return null;
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    const mesh = new T.Mesh(geo, solidMat(color)); mesh.position.y = z0 * MM; Object.assign(mesh.userData, { id: w.id }, { on });
    if (on) { const mm = mesh.material; if (mm.color) mm.color.set(SEL_BLUE); if (mm.emissive) mm.emissive.set(0x1c3f8a); mm.transparent = true; mm.opacity = 0.82; } wallsGroup.add(mesh);
    const em = new T.LineBasicMaterial({ color: on ? 0x6aa6ff : edgeBase() }); if (styleOf() === 'wire' && S.view !== '3d') em.depthTest = false;
    let eg0 = new T.BufferGeometry(); eg0.setAttribute('position', new T.Float32BufferAttribute(lines, 3)); const zt1 = Math.max(...pcs.map((q) => q.z1)); eg0 = joinEdges(eg0, 'w' + w.id, z0, { poly: slabs[0].poly, z0, z1: zt1 });
    const ed = new T.LineSegments(eg0, em); ed.visible = edgesOn() || !!on; Object.assign(ed.userData, { wid: w.id }); ed.position.y = z0 * MM + 0.003; wallsGroup.add(ed);
    if (arc && !on0(on)) { for (const q of pcs) if (q.poly.length >= 8) silAdd(q.poly, q.z0, q.z1, em, on); if (w.sm) smoothSil(w.id, z0, zt1, em, on); }
    return mesh;
  }
  /* tường gắn đỉnh vào mái dốc: vẽ đường giao giữa mặt tường và mặt dưới mái (cả hai mặt tường) */
  function roofContactLines(w, on) {
    const rf = doc.wallRoofFn(w), rt = rf && doc.wallRoofTop(w); if (!rt) return; const L = doc.length(w), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], P = doc.wallPolygon(w), zw0 = doc.wallZ(w).z0, pr = (q) => (q[0] - w.a[0]) * u[0] + (q[1] - w.a[1]) * u[1];
    const faces = [[P[0], P[1]], [P[3], P[2]]], pos = [];
    for (const [a, b] of faces) { const t0 = pr(a), t1 = pr(b), ts = rt.map((q) => q[0] * L).filter((t) => t > Math.min(t0, t1) + 1 && t < Math.max(t0, t1) - 1); ts.push(t0, t1); ts.sort((x, y) => x - y);
      const at = (t) => { const k = (t - t0) / ((t1 - t0) || 1), x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k; return [x * MM, (zw0 + rf(x, y)) * MM - 0.005, -y * MM]; };
      for (let i = 0; i + 1 < ts.length; i++) { const p0 = at(ts[i]), p1 = at(ts[i + 1]); pos.push(...p0, ...p1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); const em = new T.LineBasicMaterial({ color: on ? 0x6aa6ff : edgeBase() }); if (styleOf() === 'wire' && S.view !== '3d') em.depthTest = false;
    const ln = new T.LineSegments(g, em); ln.visible = edgesOn() || !!on; ln.userData.wid = w.id; wallsGroup.add(ln);
  }
  function rebuild() { rebuild0(); runHK('rebuild'); }
  function rebuild0() {
    gdoMemo = null; doc.syncFloors(); joinVolCache = new Map(); slabCache = new Map();
    disposeGroup(wallsGroup);
    if (vis('walls')) for (const w of doc.walls.filter(ph)) {
      const g = doc.group(w.grp), on = S.sel.includes(w.id), pm = w.parts ? (doc.viewProp('3d').partsVis || 'orig') : 'orig';
      if (pm !== 'orig') for (const pt of doc.wallParts(w)) { const pk = pt.key, pcol = doc.matShade(pt.mat); curMat = pt.mat; for (const q of doc.partPolys(pt)) addSolid(q.poly, q.z0, q.z1, pcol, { key: pk }, { ekey: pk }, esOn(pk)); } /* Parts Visibility: Show Parts / Show Both */
      if (pm === 'parts') continue; /* Show Parts: ẩn phần tử gốc */
      const pcs = doc.wallPieces(w), L0 = doc.length(w) || 1, fv = pcs.length > 1 ? { vols: pcs, u: [(w.b[0] - w.a[0]) / L0, (w.b[1] - w.a[1]) / L0] } : null;
      const wmn = doc.groupMat(g), wtr = doc.matTransp(wmn), wgl = doc.matGloss(wmn); curMat = wmn; const bwm = !window.__bimNoBrep && pcs.length > 1 ? addWallFaces(w, pcs, doc.wallColor3(g), on) : null; if (bwm) { if (bwm.material && pm === 'both') { bwm.material.polygonOffsetFactor = 3; bwm.material.polygonOffsetUnits = 3; } if (bwm.material && !S.bw && styleOf() !== 'hidden' && styleOf() !== 'wire') { if (wtr > 0) { bwm.material.transparent = true; bwm.material.opacity = 1 - wtr * 0.85; bwm.material.depthWrite = false; } if ('roughness' in bwm.material) bwm.material.roughness = 1 - 0.7 * wgl; } } else for (const sl of pcs) { const wm = addSolid(sl.poly, sl.z0, sl.z1, doc.wallColor3(g), { id: w.id }, { wid: w.id }, on, sl.zt ? pieceRise(sl, w) : undefined, undefined, fv, fv && !w.bulge ? [...new Set(pcs.flatMap((q) => [q.z0, q.z1]).filter((z) => z > sl.z0 + 0.5 && z < sl.z1 - 0.5))].sort((a, b) => a - b).map((z) => z - sl.z0) : null); if (wm && wm.material && pm === 'both') { wm.material.polygonOffsetFactor = 3; wm.material.polygonOffsetUnits = 3; } /* Show Both: phần tử gốc lùi ra sau để khỏi chớp hình với Part */ if (wm && wm.material && !S.bw && styleOf() !== 'hidden' && styleOf() !== 'wire') { if (wtr > 0) { wm.material.transparent = true; wm.material.opacity = 1 - wtr * 0.85; wm.material.depthWrite = false; } if ('roughness' in wm.material) wm.material.roughness = 1 - 0.7 * wgl; } } roofContactLines(w, on); // chỗ giao tường vát góc, phần nhô ngoài chỗ giao cắt vuông góc, có khoét cửa
    }
    curMat = null; if (vis('floors')) for (const f of doc.floors.filter(ph)) { curMat = f.mat || null; const z = doc.floorZ(f), k = 'f' + f.id; if (f.form === 'fp' && roofFpMesh(f, k)) continue; if (f.sub === 'topo' && doc.topoShaped(f) && topoMesh3D(f, z, k)) continue; addSolid(f.pts, z.z0, z.z1, f.color, { key: k }, { ekey: k }, esOn(k), doc.roofRise(f), doc.holesFor(f)); if (f.sub === 'ceiling' && f.cty) { const gl = doc.ceilGridLines(f), gp = []; for (const [a, b] of gl) gp.push(a[0] * MM, (z.z0 - 1) * MM, -a[1] * MM, b[0] * MM, (z.z0 - 1) * MM, -b[1] * MM); if (gp.length) { const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); const gs = new T.LineSegments(gg, new T.LineBasicMaterial({ color: 0x8a867a })); gs.raycast = () => {}; wallsGroup.add(gs); } } }
    curMat = null; if (vis('railings')) for (const r of doc.railings.filter(ph)) { const z = doc.railZ(r), k = 'r' + r.id; addSolid(doc.railPoly(r), z.z0, z.z1, r.color, { key: k }, { ekey: k }, esOn(k)); }
    if (vis('curtains')) for (const t of doc.curtains.filter(ph)) {
      const k = 'v' + t.id, cb = doc.curtainBoxes(t), ry = Math.atan2(cb.u[1], cb.u[0]), mk = (b) => { const s = (b.s0 + b.s1) / 2; return { cx: t.a[0] + cb.u[0] * s, cy: (b.z0 + b.z1) / 2, cz: -(t.a[1] + cb.u[1] * s), sx: b.s1 - b.s0, sy: b.z1 - b.z0, sz: b.d, ry }; };
      const gl = cb.boxes.filter((b) => b.glass), ml = cb.boxes.filter((b) => !b.glass);
      if (gl.length) { const m = new T.Mesh(mergedBoxGeo(gl.map(mk)), solidMat(esOn(k) ? '#7ea6ee' : t.color)); if (m.material.color && isShd()) { m.material.transparent = true; m.material.opacity = t.glaze; m.material.depthWrite = false; } m.userData.key = k; m.userData.on = esOn(k); wallsGroup.add(m); }
      if (ml.length) { const m = new T.Mesh(mergedBoxGeo(ml.map(mk)), solidMat(esOn(k) ? '#7ea6ee' : t.mcolor)); m.userData.key = k; m.userData.on = esOn(k); wallsGroup.add(m); }
    }
    if (vis('comps')) for (const c of doc.comps.filter(ph)) { const k = 'k' + c.id; for (const q of doc.compParts(c)) addSolid(q.poly, q.z0, q.z1, q.color, { key: k }, { ekey: k }, esOn(k)); }
    if (vis('shafts') && S.view === '3d') for (const s of doc.shafts) { /* Shaft: hộp xuyên tầng — nét mờ khi không chọn; chọn thì hiện khối xanh chạy suốt, mặt đỉnh tô đặc */
      if (s.floor || !s.pts || s.pts.length < 3) continue; const k = 'g' + s.id, on = esOn(k); if (!on) continue; const zz = doc.shaftZ(s), n = s.pts.length, pos = [], V = (q, z) => [q[0] * MM, z * MM, -q[1] * MM];
      for (let i = 0; i < n; i++) { const a = s.pts[i], b = s.pts[(i + 1) % n]; pos.push(...V(a, zz.z0), ...V(b, zz.z0), ...V(a, zz.z1), ...V(b, zz.z1), ...V(a, zz.z0), ...V(a, zz.z1)); }
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); const lm = new T.LineBasicMaterial({ color: on ? 0x2f6bff : 0x8fa3c8, transparent: true, opacity: on ? 1 : 0.55 }); lm.depthTest = !on; const ls = new T.LineSegments(lg, lm); ls.renderOrder = 30; ls.raycast = () => {}; ls.userData.shaftBox = s.id; wallsGroup.add(ls);
      if (on) { const sh = new T.Shape(s.pts.map((q) => new T.Vector2(q[0] * MM, q[1] * MM))), fg = new T.ExtrudeGeometry(sh, { depth: (zz.z1 - zz.z0) * MM, bevelEnabled: false }), fm = new T.MeshBasicMaterial({ color: 0x3d6fe0, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }), bx = new T.Mesh(fg, fm); bx.rotation.x = -Math.PI / 2; bx.position.y = zz.z0 * MM; bx.renderOrder = 29; bx.raycast = () => {}; wallsGroup.add(bx); } /* khối đặc xanh trong suốt như Revit; mũi tên kéo Z là #zgripT/#zgripB đặt giữa mặt đỉnh/đáy */
    }
    if (vis('mlines')) for (const m of doc.mlines.filter(ph)) { const k = 'l' + m.id, z = doc.mlineZ(m) * MM, g = new T.BufferGeometry().setFromPoints([new T.Vector3(m.a[0] * MM, z, -m.a[1] * MM), new T.Vector3(m.b[0] * MM, z, -m.b[1] * MM)]), ln = new T.Line(g, new T.LineBasicMaterial({ color: esOn(k) ? 0x6aa6ff : m.color })); ln.userData.ekey = k; wallsGroup.add(ln); }
    if (vis('t3d')) for (const t of doc.texts3d.filter(ph)) {
      const k = 'x' + t.id, r = t3dRects(t), F = t3dFrame(t), z0 = doc.level(t.base).elev + (t.baseOff || 0), ry = Math.atan2(F.u[1], F.u[0]), list = [];
      for (const q of r.rects) { const c = F.W(t.p, (q.x0 + q.x1) / 2, 0); list.push({ cx: c[0], cy: z0 + (q.z0 + q.z1) / 2, cz: -c[1], sx: q.x1 - q.x0, sy: q.z1 - q.z0, sz: t.thick, ry }); }
      if (!list.length) continue; const geo = mergedBoxGeo(list), mesh = new T.Mesh(geo, solidMat(esOn(k) ? '#7ea6ee' : t.color)); mesh.userData.key = k; mesh.userData.on = esOn(k); wallsGroup.add(mesh);
    }
    if (vis('stairs')) for (const s of doc.stairs.filter(ph)) { const k = 't' + s.id; for (const st of doc.stairGeom(s).steps) addSolid(st.poly, st.z0, st.z1, s.color, { key: k }, { ekey: k }, esOn(k), st.rise); }
    if (vis('columns')) for (const c of doc.columns.filter(ph)) { const z = doc.columnZ(c), k = 'c' + c.id; addSolid(doc.columnPolygon(c), z.z0, z.z1, c.color, { key: k }, { ekey: k }, esOn(k)); }
    for (const o of doc.openings.filter(ph)) {
      if (!vis(o.kind === 'door' ? 'doors' : 'windows')) continue; const g = doc.openingGeom(o); if (!g) continue; const k = 'o' + o.id, hw = o.kind === 'door' ? 22 : 12;
      if (o.open) continue;
      const poly = [[g.p0[0] + g.n[0] * hw, g.p0[1] + g.n[1] * hw], [g.p1[0] + g.n[0] * hw, g.p1[1] + g.n[1] * hw], [g.p1[0] - g.n[0] * hw, g.p1[1] - g.n[1] * hw], [g.p0[0] - g.n[0] * hw, g.p0[1] - g.n[1] * hw]];
      if (o.fam && doc.family(o.fam)) { for (const q of doc.openingFamParts(o)) { const m2 = addSolid(q.poly, q.z0, q.z1, q.color || '#999', { key: k }, { ekey: k }, esOn(k)); if (q.glass && m2.material.color && isShd()) { m2.material.transparent = true; m2.material.opacity = 0.45; m2.material.depthWrite = false; } } continue; }
      const m = addSolid(poly, g.z0, g.z1, o.color || (o.kind === 'door' ? '#8a6a4a' : '#8fb8d8'), { key: k }, { ekey: k }, esOn(k)); if (o.kind === 'window' && m.material.color && isShd()) { m.material.transparent = true; m.material.opacity = o.glaze === undefined ? 0.5 : o.glaze; m.material.depthWrite = false; }
    }
    markRevealGhosts();
    curMat = null; rebuildLevelPlanes(); gridGroup.visible = S.showGrid; wallsGroup.visible = S.view !== 'plan'; rebuildGrids(); applyLighting(); applySilhouettes(); applyHover(); redraw(); if (isVec()) vecRender(false);
  }
  function ghostSegs(list, lines) {
    disposeGroup(ghostGroup);
    for (const q of lines || []) { const ln = new T.Line(new T.BufferGeometry().setFromPoints(q.map((c) => new T.Vector3(c[0] * MM, 0.006, -c[1] * MM))), new T.LineDashedMaterial({ color: 0xe0566e, dashSize: 0.5, gapSize: 0.12 })); ln.computeLineDistances(); ghostGroup.add(ln); }
    for (const [a, b, gid] of list || []) {
      const g = doc.group(gid || S.cur), h = g.thickMm / 2;
      const L = MD.dist(a, b); if (L < 1) continue; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]];
      const poly = [[a[0] + n[0] * h, a[1] + n[1] * h], [b[0] + n[0] * h, b[1] + n[1] * h], [b[0] - n[0] * h, b[1] - n[1] * h], [a[0] - n[0] * h, a[1] - n[1] * h]];
      const gm = prism(poly, g.heightMm, g.color, { transparent: true, opacity: 0.55 }).mesh; ghostGroup.add(gm);
      const ge = new T.LineSegments(new T.EdgesGeometry(gm.geometry), new T.LineBasicMaterial({ color: S.bw ? 0x000000 : 0x2f6fdf })); ge.position.copy(gm.position); ge.rotation.copy(gm.rotation); ge.scale.copy(gm.scale); ghostGroup.add(ge);
    }
    redraw();
  }
  function ghost(a, b) { ghostSegs(a && b ? [[a, b]] : []); }
  /* preview cửa đi / cửa sổ trong 3D & mặt đứng: khối bán trong suốt bám theo con trỏ trên tường */
  function ghostOpening() {
    disposeGroup(ghostGroup); const og = S.og; if (!og || S.view === 'plan' || isVec() || !(S.tool === 'door' || S.tool === 'window')) { redraw(); return; }
    const k = S.tool, o = Object.assign({ id: 0, kind: k, wall: og.w.id, t: og.t, hand: S.ohand || 1, swing: og.swing }, odefOf(k)), L = doc.length(og.w); o.t = Math.max(o.w / 2, Math.min(L - o.w / 2, o.t));
    const g = doc.openingGeom(o); if (!g) { redraw(); return; } const ok = doc._openFits(o, o.t, 0), hw = Math.max(Math.abs(g.eL), Math.abs(g.eR)) + 20, col = ok ? 0x46c37b : 0xe5484d;
    const poly = [[g.p0[0] + g.n[0] * hw, g.p0[1] + g.n[1] * hw], [g.p1[0] + g.n[0] * hw, g.p1[1] + g.n[1] * hw], [g.p1[0] - g.n[0] * hw, g.p1[1] - g.n[1] * hw], [g.p0[0] - g.n[0] * hw, g.p0[1] - g.n[1] * hw]];
    const m = prism(poly, g.z1 - g.z0, col, { transparent: true, opacity: 0.55, depthWrite: false, wireframe: false }).mesh; m.position.y = g.z0 * MM; m.renderOrder = 5; ghostGroup.add(m);
    const ed = new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: ok ? 0xbff5d3 : 0xffb3b6, depthTest: false })); ed.position.copy(m.position); ed.renderOrder = 6; ghostGroup.add(ed); redraw();
  }
  function previewGrid() {
    disposeGroup(ghostGroup); if (!S.gp || !S.curP) { redraw(); return; }
    const pts = S.gshape === 'arc' && S.gp.length >= 2 ? arcPts(S.gp[0], S.gp[1], S.curP).points : [S.gp[0], S.gp.length >= 2 ? S.gp[1] : S.curP];
    const ln = new T.Line(new T.BufferGeometry().setFromPoints(pts.map((q) => new T.Vector3(q[0] * MM, 0.006, -q[1] * MM))), new T.LineDashedMaterial({ color: 0xe0566e, dashSize: 0.5, gapSize: 0.12 })); ln.computeLineDistances(); ghostGroup.add(ln); redraw();
  }
  /* ---------- hộp thoại Phạm vi nhìn (View Range) ---------- */
  function openViewRange() {
    if (S.view !== 'plan') { toast('View range applies to Plan views only.', 'err'); return; }
    const lv = S.planLevel, vr = doc.viewRange(lv), old = document.getElementById('vrModal'); if (old) old.remove();
    const opts = (sel) => '<option value="assoc"' + (sel === 'assoc' ? ' selected' : '') + '>Associated level (' + esc(doc.level(lv).name) + ')</option>' + doc.levels.map((l) => '<option value="' + l.id + '"' + (String(sel) === String(l.id) ? ' selected' : '') + '>' + esc(l.name) + ' (' + l.elev + ')</option>').join('');
    const m = document.createElement('div'); m.id = 'vrModal'; m.className = 'modal';
    const nxEl = (() => { const up = doc.levels.filter((l) => l.elev > doc.level(lv).elev).sort((x, y) => x.elev - y.elev)[0]; return up ? up.elev : doc.level(lv).elev + 3600; })();
    const row = (t, k, hasLv) => '<tr><td>' + t + '</td><td>' + (hasLv ? '<select data-k="' + k + '.lv">' + opts(vr[k].lv) + '</select>' : '<select disabled><option>Associated level (' + esc(doc.level(lv).name) + ')</option></select>') + '</td><td class="o">Offset:</td><td><input type="number" step="50" data-k="' + k + '.off" value="' + vr[k].off + '"></td></tr>';
    m.innerHTML = '<div class="dlg vrdlg"><div class="dh">View Range<button class="x" data-vr="cancel">✕</button></div><div class="db"><fieldset class="vrleft" id="vrLeft"><legend>Sample View Range</legend><div class="vrkey"><b>Key</b>' + VR_KEY.map((t) => '<div>' + t + '</div>').join('') + '</div><div class="vrsvg" id="vrSvg"></div></fieldset><div class="vrf">'
      + '<fieldset><legend>Primary Range</legend><table>' + row('Top:', 'top', 1) + row('Cut plane:', 'cut', 0) + row('Bottom:', 'bot', 1) + '</table></fieldset>'
      + '<fieldset><legend>View Depth</legend><table>' + row('Level:', 'depth', 1) + '</table></fieldset>'
      + '<p class="vrerr" id="vrErr"></p></div></div><div class="df"><button class="btn ghost" data-vr="hide" id="vrHide">Hide &gt;&gt;</button><span style="flex:1"></span><button class="btn" data-vr="ok">OK</button><button class="btn ghost" data-vr="cancel">Cancel</button><button class="btn ghost" data-vr="apply">Apply</button></div></div>';
    document.body.appendChild(m);
    const read = () => { const o = JSON.parse(JSON.stringify(vr)); for (const el of $$('[data-k]', m)) { const [a, b] = el.dataset.k.split('.'); o[a][b] = b === 'off' ? (parseFloat(el.value) || 0) : (el.value === 'assoc' ? 'assoc' : +el.value); } return o; };
    const apply = () => { const o = read(), err = doc.vrError(lv, o); $('#vrErr', m).textContent = err; if (err) return false; pushUndo(); doc.setViewRange(lv, o); changed(); return true; };
    const draw = () => { const o = read(), err = doc.vrError(lv, o); $('#vrErr', m).textContent = err; if (!err) $('#vrSvg', m).innerHTML = vrSketch(doc.vrZ(lv, o), doc.level(lv).elev, nxEl); };
    draw(); m.addEventListener('input', draw); m.addEventListener('change', draw);
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-vr]'); if (!b) { if (e.target === m) m.remove(); return; } const a = b.dataset.vr; if (a === 'hide') { const lf = $('#vrLeft', m), hid = lf.style.display === 'none'; lf.style.display = hid ? '' : 'none'; b.innerHTML = hid ? 'Hide &gt;&gt;' : '&lt;&lt; Show'; } else if (a === 'cancel') m.remove(); else if (a === 'apply') apply(); else if (a === 'ok' && apply()) m.remove(); });
  }
  function openDepthClip() {
    if (S.view !== 'plan') return toast('Depth clipping applies to Plan views.', 'err'); const lv = S.planLevel, c = doc.crop(lv);
    askForm('Depth Clipping — ' + doc.level(lv).name, [{ k: 'dc', label: 'Type', type: 'select', value: c.dc, options: [['none', 'No clip'], ['line', 'Clip with line'], ['noline', 'Clip without line']] }, { k: 'off', label: 'Far clip: distance below the cut plane (mm)', value: c.dcOff, step: 100 }], (v) => commit(() => doc.setCrop(lv, { dc: v.dc, dcOff: Number.isFinite(v.off) ? v.off : c.dcOff })));
  }
  function viewList() { /* các view để đặt hiển thị hộp phạm vi: [khóa, loại, tên] */
    const L = [['3d', '3D View', '{3D}']]; for (const l of doc.levels) L.push(['plan' + l.id, 'Floor Plan', l.name + ' - Architecture']);
    for (const v of ['front', 'right', 'back', 'left']) L.push([v, 'Elevation', VIEWS[v]]); for (const sc of doc.sections) L.push(['sec:' + sc.id, 'Section', sc.name]); return L;
  }
  function openScopeVis(id) {
    const sb = doc.scope(id); if (!sb) return; const old = document.getElementById('svModal'); if (old) old.remove(); const m = document.createElement('div'); m.id = 'svModal'; m.className = 'modal';
    const rows = viewList().map(([k, ty, nm]) => '<tr><td>' + esc(ty) + '</td><td>' + esc(nm) + '</td><td>Visible</td><td><select data-svk="' + esc(k) + '">' + [['', 'None'], ['show', 'Visible'], ['hide', 'Hidden']].map(([v, l]) => '<option value="' + v + '"' + ((sb.vis[k] || '') === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></td></tr>').join('');
    m.innerHTML = '<div class="dlg" style="min-width:0;width:600px"><div class="dh">Scope Box Views Visible — ' + esc(sb.name) + '<button class="x" data-sv="x">✕</button></div><div class="db" style="display:block"><p style="font-size:12px;margin:0 0 8px">The scope box appears automatically in the 3D view and in views that cut through it. The Override column changes how the box (and levels linked to it) is displayed in each view.</p><div style="max-height:320px;overflow:auto"><table class="svt" style="width:100%"><tr><th>View Type</th><th>View Name</th><th>Automatic visibility</th><th>Override</th></tr>' + rows + '</table></div></div><div class="df"><button class="btn" data-sv="ok">OK</button><button class="btn ghost" data-sv="x">Cancel</button></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-sv]'); if (!b) { if (e.target === m) m.remove(); return; } if (b.dataset.sv === 'ok') { commit(() => { for (const el of m.querySelectorAll('[data-svk]')) doc.setScopeVis(id, el.dataset.svk, el.value); }); } m.remove(); });
    m.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') m.remove(); });
  }
  function openScopes() {
    const old = document.getElementById('scModal'); if (old) old.remove(); const m = document.createElement('div'); m.id = 'scModal'; m.className = 'modal';
    const body = () => (doc.scopes.length ? '<table style="width:100%"><tr><th align="left">Name</th><th>Cao (mm)</th><th>Width × length</th><th></th></tr>' + doc.scopes.map((x) => '<tr><td style="padding:4px"><input type="text" data-scn="' + x.id + '" value="' + esc(x.name) + '" style="width:100%"></td><td style="padding:4px"><input type="number" data-sch="' + x.id + '" min="100" step="100" value="' + x.h + '" style="width:80px"></td><td style="padding:4px;font-size:11px;white-space:nowrap">' + ((x.x1 - x.x0) / 1000).toFixed(1) + ' × ' + ((x.y1 - x.y0) / 1000).toFixed(1) + ' m</td><td style="padding:4px;white-space:nowrap"><button class="btn ghost" data-scv="' + x.id + '">Views Visible…</button> <button class="btn ghost" data-scd="' + x.id + '">Delete</button></td></tr>').join('') + '</table>' : '<p style="padding:6px">There is no scope box yet. Use View ▸ Scope Box to draw one.</p>');
    m.innerHTML = '<div class="dlg" style="min-width:0;width:600px"><div class="dh">Scope Box<button class="x" data-sc="x">✕</button></div><div class="db" style="display:block" id="scBody">' + body() + '</div><div class="df"><button class="btn" data-sc="x">Close</button></div></div>';
    document.body.appendChild(m); const refresh = () => { const b = $('#scBody', m); if (b) b.innerHTML = body(); };
    m.addEventListener('change', (e) => { const t = e.target.closest('[data-scn],[data-sch]'); if (!t) return; let ok = true; commit(() => { ok = t.dataset.scn ? doc.renameScope(+t.dataset.scn, t.value) : doc.setScopeH(+t.dataset.sch, t.value); }); if (!ok) toast(t.dataset.scn ? 'Empty or duplicate name.' : 'Minimum height is 100 mm.', 'err'); refresh(); });
    m.addEventListener('click', (e) => { const v = e.target.closest('[data-scv]'); if (v) { openScopeVis(+v.dataset.scv); return; } const d = e.target.closest('[data-scd]'); if (d) { commit(() => doc.removeScope(+d.dataset.scd)); refresh(); return; } if (e.target === m || e.target.closest('[data-sc=x]')) m.remove(); });
    m.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') m.remove(); });
  }
  function applyExtent(t) {
    const k = t.dataset.ex, lv = S.planLevel, p = {};
    if (k === 'scope3') { commit(() => doc.setCrop('3d', { scope: +t.value })); return; }
    if (k === 'scope') { p.scope = +t.value; if (!p.scope) p.rect = doc.cropRect(lv); } else if (k === 'am') p.am = parseFloat(t.value) || 0; else p[k] = t.checked;
    commit(() => doc.setCrop(lv, p));
  }
  function openVV() {
    const old = document.getElementById('vvModal'); if (old) old.remove(); const m = document.createElement('div'); m.id = 'vvModal'; m.className = 'modal';
    const body = () => CATS.map(([k, l]) => '<label class="vvrow"><input type="checkbox" data-cat="' + k + '"' + (vis(k) ? ' checked' : '') + '> ' + esc(l) + '</label>').join('');
    m.innerHTML = '<div class="dlg"><div class="dh">Show / hide categories — ' + esc(S.view === 'plan' ? 'Plan' : VIEWS[S.view]) + '<button class="x" data-vv="close">✕</button></div><div class="db" style="display:block"><div id="vvList">' + body() + '</div><p class="vrerr" style="color:#9aa7bd">Applies only to the open view.</p></div><div class="df"><button class="btn" data-vv="close">Close</button></div></div>';
    document.body.appendChild(m);
    m.addEventListener('change', (e) => { const c = e.target.closest('[data-cat]'); if (!c) return; commit(() => { const v = Object.assign({}, doc.viewProp(vkey()).vis); v[c.dataset.cat] = c.checked; doc.setViewProp(vkey(), { vis: v }); }); });
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-vv=close]')) m.remove(); });
  }
  /* hình mặt cắt minh họa View Range: 4 đường đứt đỏ (1 Top, 2 Cut plane, 3 Bottom, 4 View depth) đặt đúng theo giá trị đang nhập; 5 Primary Range, 6 View Depth, 7 View Range */
  function vrSketch(zz, e, nx) {
    const zmax = Math.max(zz.top, nx) + 350, zmin = Math.min(zz.depth, e) - 500, Y = (z) => +(8 + (zmax - z) / (zmax - zmin) * 204).toFixed(1), c = (n, x, y) => '<circle cx="' + x + '" cy="' + y + '" r="7" fill="#fff" stroke="#333" stroke-width="1"/><text x="' + x + '" y="' + (y + 3.2) + '" text-anchor="middle" font-size="9" fill="#222">' + n + '</text>';
    const yT = Y(zz.top), yC = Y(zz.cut), yB = Y(zz.bot), yD = Y(zz.depth), yE = Y(e), yN = Y(nx), ly = [yT, yC, yB, yD]; for (let i = 1; i < 4; i++) if (ly[i] - ly[i - 1] < 15) ly[i] = ly[i - 1] + 15;
    const R = (x, y0, y1, w, f, o) => '<rect x="' + x + '" y="' + Math.min(y0, y1) + '" width="' + w + '" height="' + Math.max(0.5, Math.abs(y1 - y0)) + '" fill="' + f + '"' + (o ? ' opacity="' + o + '"' : '') + '/>';
    let h = '<svg viewBox="0 0 300 220" xmlns="http://www.w3.org/2000/svg">' + R(0, 0, 220, 300, '#f4f6fa') + R(58, yT, yB, 212, '#9cc4ec', 0.35) + R(58, yB, yD, 212, '#f2b96b', 0.3);
    h += R(58, yE, yE + 22, 212, '#e3d7a8') + R(58, yN, yN - 22, 212, '#d5d8de') + R(58, yE, yN, 16, '#eceff4') + '<rect x="58" y="' + yN + '" width="16" height="' + (yE - yN) + '" fill="none" stroke="#555" stroke-width=".8"/>';
    const wz = (z) => Y(e + z); h += R(58, wz(2100), wz(900), 16, '#9fc7ea', 0.9) + '<rect x="58" y="' + wz(2100) + '" width="16" height="' + (wz(900) - wz(2100)) + '" fill="none" stroke="#335" stroke-width=".8"/>';
    h += R(120, wz(750), wz(700), 70, '#8a6a4a') + R(128, wz(700), yE, 4, '#6b5238') + R(178, wz(700), yE, 4, '#6b5238') + R(196, wz(1100), wz(450), 6, '#bfc7d4');
    h += '<g stroke="#e0364e" stroke-width="1" stroke-dasharray="5 3">';
    for (const y of [yT, yC, yB, yD]) h += '<line x1="30" y1="' + y + '" x2="268" y2="' + y + '"/>'; h += '</g>';
    for (let i = 0; i < 4; i++) h += c(i + 1, 284, ly[i]);
    const ar = (x, y0, y1, col, n) => '<g stroke="' + col + '" stroke-width="2" fill="' + col + '"><line x1="' + x + '" y1="' + (y0 + 3) + '" x2="' + x + '" y2="' + (y1 - 3) + '"/><path d="M' + (x - 4) + ' ' + (y0 + 7) + ' L' + x + ' ' + (y0 + 1) + ' L' + (x + 4) + ' ' + (y0 + 7) + 'Z M' + (x - 4) + ' ' + (y1 - 7) + ' L' + x + ' ' + (y1 - 1) + ' L' + (x + 4) + ' ' + (y1 - 7) + 'Z" stroke="none"/></g>' + c(n, x, (y0 + y1) / 2);
    h += ar(46, yT, yB, '#4a8ed6', 5) + ar(46, yB, Math.max(yD, yB + 16), '#ee8a3a', 6) + ar(16, yT, Math.max(yD, yB + 16), '#86c46a', 7);
    return h + '</svg>';
  }
  const VR_KEY = ['1: Primary Range Top', '2: Primary Range Cut plane', '3: Primary Range Bottom', '4: View Depth Level', '5: Primary Range', '6: View Depth', '7: View Range'];
  /* ---------- Di chuyển / Sao chép / Dán ---------- */
  let mv = null; const WPROPS = ['base', 'baseOff', 'top', 'topOff', 'h', 'loc', 'room', 'struct', 'comments', 'mark', 'phase', 'phaseDem'];
  const near2 = (p, q) => Math.abs(p[0] - q[0]) <= 2 && Math.abs(p[1] - q[1]) <= 2;
  /* kéo cửa đi / cửa sổ dọc theo tường (và sang tường khác) trong mặt bằng */
  /* điểm gần nhất trên tim tường (thẳng hoặc cung) và phía của p so với hướng trái a→b */
  function wallNear(w, p) {
    if (w.bulge) { const A = doc.arcInfo(w); if (A) { const L = doc.length(w), t = Math.max(0, Math.min(L, doc.tOnWall(w, p))), q = doc.arcPt(A, A.r, t / L); if (A.ell) { const u = doc.arcAt(A, t / L).u; return { q, t, side: ((p[0] - q[0]) * -u[1] + (p[1] - q[1]) * u[0]) >= 0 ? 1 : -1 }; } const inside = MD.dist(p, A.c) < A.r; return { q, t, side: (A.sw >= 0 ? inside : !inside) ? 1 : -1 }; } }
    const q = MD.nearestOnSeg(p, w.a, w.b), L = doc.length(w), n = [-(w.b[1] - w.a[1]) / L, (w.b[0] - w.a[0]) / L]; return { q, t: doc.tOnWall(w, p), side: ((p[0] - w.a[0]) * n[0] + (p[1] - w.a[1]) * n[1]) >= 0 ? 1 : -1 };
  }
  function wallAtPoint(raw) {
    let best = null; for (const w of doc.walls.filter(ph)) { const L = doc.length(w), r = wallNear(w, raw), dn = MD.dist(raw, r.q); if (r.t > 0 && r.t < L && dn <= doc.group(w.grp).thickMm / 2 + 200 && (!best || dn < best.dn)) best = { w, t: r.t, dn }; }
    return best;
  }
  /* điểm (X,Y) dưới con trỏ khi kéo cửa: mặt bằng → mặt phẳng sàn; 3D → điểm chạm trên mặt tường (rồi mặt phẳng đứng của tường chủ), không phụ thuộc cao độ nhìn */
  function odPoint(e, o) {
    if (!projView()) return groundAt(e);
    placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam);
    /* ưu tiên mặt phẳng đứng của tường chủ (con trỏ đang ở trên lỗ cửa nên tia xuyên qua tường chủ, không được nhảy sang tường phía sau); chỉ khi ra ngoài đầu tường mới lấy điểm chạm trên tường khác */
    const w = o && doc.wall(o.wall); if (w) { const L = doc.length(w) || 1, nx = -(w.b[1] - w.a[1]) / L, ny = (w.b[0] - w.a[0]) / L, pl = new T.Plane(new T.Vector3(nx, 0, -ny), -(nx * w.a[0] + ny * w.a[1]) * MM), t = new T.Vector3();
      if (raycaster.ray.intersectPlane(pl, t)) { const q = [t.x / MM, -t.z / MM], s2 = doc.tOnWall(w, q); if (s2 > 0 && s2 < L) return q; } }
    const hh = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh && c.userData.id !== undefined), false)[0];
    return hh ? [hh.point.x / MM, -hh.point.z / MM] : null;
  }
  function startOd(id, e) {
    const o = doc.opening(id); if (!o) return; const raw = odPoint(e, o), hit = raw ? wallAtPoint(raw) : null; pushUndo();
    S.od = { id, moved: false, b0: badIdSet(), off: hit && hit.w.id === o.wall ? hit.t - o.t : 0 }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
  }
  function updateOd(e) {
    const d = S.od, o = d && doc.opening(d.id), raw = o && odPoint(e, o); if (!o || !raw) return; const hit = wallAtPoint(raw); if (!hit) return;
    let t = hit.t - (hit.w.id === o.wall ? d.off : 0); if (S.snapGrid) t = Math.round(t / S.gridMm) * S.gridMm;
    if (hit.w.id === o.wall && Math.abs(t - o.t) < 0.5) return; if (doc.moveOpening(d.id, hit.w.id, t)) { d.moved = true; rebuild(); renderProps(); redraw(); }
  }
  /* kéo thả phần tử rời (component, cột, cầu thang, lan can, tường kính, chữ 3D, ...) bằng nhấp giữ và kéo; có nhãn dim tạm Δx / Δy theo con trỏ */
  function showEdLab(e, d) {
    const host = $('#tdim').parentElement, r = canvas.getBoundingClientRect(); let el = $('#edLab'); if (!el) { el = document.createElement('div'); el.id = 'edLab'; el.className = 'edlab'; host.appendChild(el); }
    const f = (v) => Math.round(v); el.textContent = 'Δx ' + f(d[0]) + '  Δy ' + f(d[1]) + '  (' + f(Math.hypot(d[0], d[1])) + ')'; el.style.left = (e.clientX - r.left + 16) + 'px'; el.style.top = (e.clientY - r.top + 16) + 'px';
  }
  function hideEdLab() { const el = $('#edLab'); if (el) el.remove(); }
  function startEd(key, e) {
    const base = groundAt(e); if (!base) return false; if (S.esel !== key) setE(key); pushUndo();
    S.ed = { key, base, snap0: S.undo[S.undo.length - 1], moved: false, b0: badIdSet() }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ } return true;
  }
  function updateEd(e) {
    const m = S.ed, raw = m && groundAt(e); if (!raw) return; let d = [raw[0] - m.base[0], raw[1] - m.base[1]];
    if (S.snapGrid) d = [Math.round(d[0] / S.gridMm) * S.gridMm, Math.round(d[1] / S.gridMm) * S.gridMm]; if (e.shiftKey) { if (Math.abs(d[0]) >= Math.abs(d[1])) d[1] = 0; else d[0] = 0; }
    restore(m.snap0); const ok = elemMoveRun(m.key, d, false)(); m.moved = Math.hypot(d[0], d[1]) >= 1; m.d = d; if (ok === false) return; rebuild(); renderProps(); showEdLab(e, d); redraw();
  }
  function endEd(e) {
    const m = S.ed; S.ed = null; try { canvas.releasePointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
    if (!m.moved) { restore(m.snap0); S.undo.pop(); rebuild(); } else { S.redo = []; changed(); guardOpenings(m.b0); } renderAll(); redraw();
  }
  function endOd(e) {
    const d = S.od; S.od = null; try { canvas.releasePointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
    if (!d.moved) S.undo.pop(); else { S.redo = []; changed(); guardOpenings(d.b0); } redraw();
  }
  /* kích thước tạm của cửa: khoảng cách hai bên tới vật cản gần nhất (đầu tường, chỗ giao tường, cửa khác) */
  function openingDimsHtml(o) {
    if (!o) return ''; const w = doc.wall(o.wall), g = doc.openingGeom(o); if (!w || !g) return ''; const L = doc.length(w), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
    const tl = o.t - o.w / 2, tr = o.t + o.w / 2; let lb = 0, rb = L, lr = { t: 'w', id: w.id, e: 3 }, rr = { t: 'w', id: w.id, e: 1 };
    const zref = (z, t) => { if (z[2] === undefined) return null; let best = null, bd = 1e9; for (const e of [0, 2]) { const q = doc.refLine({ t: 'w', id: z[2], e }); if (!q) continue; const m = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2], d = Math.abs((m[0] - w.a[0]) * u[0] + (m[1] - w.a[1]) * u[1] - t); if (d < bd) { bd = d; best = { t: 'w', id: z[2], e }; } } return bd < 3 ? best : null; };
    for (const z of doc.openZones(w.id)) { if (z[1] <= tl + 0.5 && z[1] >= lb) { lb = z[1]; lr = zref(z, z[1]); } if (z[0] >= tr - 0.5 && z[0] <= rb) { rb = z[0]; rr = zref(z, z[0]); } }
    for (const x of doc.openingsOf(w.id)) { if (x.id === o.id) continue; if (x.t + x.w / 2 <= tl + 0.5 && x.t + x.w / 2 >= lb) { lb = x.t + x.w / 2; lr = { t: 'o', id: x.id, e: 2 }; } if (x.t - x.w / 2 >= tr - 0.5 && x.t - x.w / 2 <= rb) { rb = x.t - x.w / 2; rr = { t: 'o', id: x.id, e: 1 }; } }
    S.opSegs = { l: lr && { refs: [lr, { t: 'o', id: o.id, e: 1 }], t0: lb, t1: tl }, r: rr && { refs: [{ t: 'o', id: o.id, e: 2 }, rr], t0: tr, t1: rb }, w: w.id, n: g.n, h: doc.group(w.grp).thickMm / 2, u };
    const Fa = g.arc, wp = (t) => Fa ? doc.arcPt(Fa, Fa.r, t / L) : [w.a[0] + u[0] * t, w.a[1] + u[1] * t], wn = (t) => { if (!Fa) return g.n; return doc.arcAt(Fa, t / L).n; }; /* kích thước tạm của cửa trên tường cong: đo bằng ĐỘ, đường dim là cung đồng tâm nằm phía ngoài, gióng hướng tâm (như Revit) */ /* tường cong: điểm và pháp tuyến (trái) theo chiều dài cung */
    placeCamera(); const P = (t) => toScreen(wp(t)), c0 = P(o.t), cn = toScreen([wp(o.t)[0] + g.n[0] * 100, wp(o.t)[1] + g.n[1] * 100]);
    let nx = cn[0] - c0[0], ny = cn[1] - c0[1]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl; const off = 40, f = (v) => v.toFixed(1);
    let svg = '', btn = ''; const NS = (t) => { const q = wp(t), m = wn(t), c = toScreen(q), d = toScreen([q[0] + m[0] * 100, q[1] + m[1] * 100]); let x = d[0] - c[0], y = d[1] - c[1]; const l = Math.hypot(x, y) || 1; return [x / l, y / l]; }; const seg = (t0, t1, key) => { if (t1 - t0 < 1) return; const A = P(t0), B = P(t1), nA = NS(t0), nB = NS(t1), A2 = [A[0] + nA[0] * off, A[1] + nA[1] * off], B2 = [B[0] + nB[0] * off, B[1] + nB[1] * off], ln = (a, b, c) => '<line x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '" class="' + c + '"/>', dot = (a) => '<circle cx="' + f(a[0]) + '" cy="' + f(a[1]) + '" r="3"/>';
      svg += ln(A, [A[0] + nA[0] * (off + 6), A[1] + nA[1] * (off + 6)], 'ext') + ln(B, [B[0] + nB[0] * (off + 6), B[1] + nB[1] * (off + 6)], 'ext'); let m = [(A2[0] + B2[0]) / 2, (A2[1] + B2[1]) / 2];
      if (Fa) { const k = Math.max(2, Math.ceil(Math.abs(Fa.sw) * (t1 - t0) / L / (Math.PI / 36))), pts = []; for (let i = 0; i <= k; i++) { const t = t0 + (t1 - t0) * i / k, c = P(t), q = NS(t); pts.push([c[0] + q[0] * off, c[1] + q[1] * off]); } svg += '<polyline points="' + pts.map((q) => f(q[0]) + ',' + f(q[1])).join(' ') + '" class="dl" fill="none"/>'; m = pts[Math.floor(k / 2)]; } else svg += ln(A2, B2, 'dl');
      svg += dot(A2) + dot(B2); btn += tdLab(m, Fa && !Fa.ell ? ((t1 - t0) / Fa.r * 180 / Math.PI).toFixed(2) + '°' : Math.round(t1 - t0), '', 'data-o3="' + key + '"', A, B, Fa ? 'ro' : '') + ((key === 'l' ? lr : rr) ? tdPerm(m, A, B, 'o' + key, t1 - t0) : ''); };
    seg(lb, tl, 'l'); seg(tr, rb, 'r');
    /* nút lật cửa như Revit: ⇆ đổi bản lề (hand), ⇅ đổi chiều mở (facing); đặt ở phía ngoài tường, đối diện đường dim */
    if (o.kind === 'door') { const pxmm = nl / 100, half = doc.group(w.grp).thickMm / 2, p1 = P(o.t + 100), ul = Math.hypot(p1[0] - c0[0], p1[1] - c0[1]) || 1, ux = (p1[0] - c0[0]) / ul, uy = (p1[1] - c0[1]) / ul, d = half * pxmm + 26, bx = c0[0] - nx * d, by = c0[1] - ny * d;
      const fb = (k, x, y, ttl, path) => '<button class="tdflip" data-oflip="' + k + '" title="' + ttl + '" style="left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px"><svg viewBox="0 0 20 20" width="16" height="16"><path d="' + path + '" fill="none" stroke="#1d4fd8" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg></button>';
      const hp = Math.abs(ux) > Math.abs(uy) ? 'M3 7h14M13 3l4 4-4 4M17 13H3M7 9l-4 4 4 4' : 'M7 3v14M3 7l4-4 4 4M13 17V3M9 13l4 4 4-4';
      btn += fb('hand', bx + ux * 13, by + uy * 13, 'Flip hand (hinge side)', Math.abs(ux) > Math.abs(uy) ? 'M3 7h14M13 3l4 4-4 4M17 13H3M7 9l-4 4 4 4' : 'M7 3v14M3 7l4-4 4 4M13 17V3M9 13l4 4 4-4') + fb('swing', bx - ux * 13, by - uy * 13, 'Flip facing (opening side)', Math.abs(ux) > Math.abs(uy) ? 'M7 3v14M3 7l4-4 4 4M13 17V3M9 13l4 4 4-4' : 'M3 7h14M13 3l4 4-4 4M17 13H3M7 9l-4 4 4 4'); void hp; }
    return svg || btn ? '<svg>' + svg + '</svg>' + btn : '';
  }
  /* ===== lỗ mở các loại (lỗ mở sàn/mái/shaft/theo mặt/đứng/dormer + lỗ mở tường): khi chọn đều hiện kích thước tạm + 4 mũi tên co kéo, cùng một kiểu ===== */
  const triBtn = (side, x, y, ang) => '<button class="tdarr" data-opa="' + side + '" title="Drag to resize the opening" style="left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px;transform:translate(-50%,-50%) rotate(' + ang.toFixed(0) + 'deg)"><svg viewBox="0 0 20 20" width="18" height="18"><path d="M10 2L18 16L2 16Z" fill="#3f66c8" stroke="#fff" stroke-width="1.2"/></svg></button>';
  function opnFrame() { /* khung của lỗ mở đang chọn: hàm đổi tọa độ cục bộ (u,v) → màn hình, hộp bao, khóa kích thước */
    const k = S.esel; if (typeof k !== 'string' || S.tool !== 'select' || (S.view !== 'plan' && S.view !== '3d')) return null;
    if (k[0] === 'g') {
      const sh = doc.shaft(+k.slice(1)); if (!sh || !sh.pts || sh.pts.length < 3) return null; const zz = doc.shaftZ(sh), z = S.view === '3d' ? zz.z1 : 0, xs = sh.pts.map((q) => q[0]), ys = sh.pts.map((q) => q[1]);
      return { kind: 'g', o: sh, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), z, P: (u, v) => proj3(u, v, z), au: [1, 0], av: [0, 1] };
    }
    if (k[0] === 'h' && S.view === 'plan') {
      const c = doc.wcut(+k.slice(1)), W = c && doc.wall(c.wall); if (!W) return null; const f = wcFrame(W), ts = c.pts.map((q) => q[0]);
      return { kind: 'h', o: c, W, f, x0: Math.min(...ts), x1: Math.max(...ts), P: (t, n) => { const l = wcLoc(W, f, t, n); return proj3(l[0], l[1], 0); } };
    }
    return null;
  }
  function openingGenHtml() {
    const F = opnFrame(); if (!F) return ''; placeCamera(); const f1 = (v) => v.toFixed(1), ln = (a, b, c) => '<line x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '" class="' + c + '"/>', dot = (a) => '<circle cx="' + f1(a[0]) + '" cy="' + f1(a[1]) + '" r="3"/>';
    let svg = '', btn = ''; const dim = (A, B, A0, B0, val, key) => { svg += ln(A0, A, 'ext') + ln(B0, B, 'ext') + ln(A, B, 'dl') + dot(A) + dot(B); btn += tdLab([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], val, '', 'data-opd="' + key + '"', A, B); };
    const mm = mmPerPx([F.kind === 'g' ? (F.x0 + F.x1) / 2 : 0, F.kind === 'g' ? (F.y0 + F.y1) / 2 : 0]), off = 34 * mm;
    if (F.kind === 'g') {
      const { x0, x1, y0, y1, P } = F, yb = y0 - off, xr = x1 + off;
      dim(P(x0, yb), P(x1, yb), P(x0, y0), P(x1, y0), x1 - x0, 'w'); dim(P(xr, y0), P(xr, y1), P(x1, y0), P(x1, y1), y1 - y0, 'd');
      const m = [P((x0 + x1) / 2, (y0 + y1) / 2)][0], g = (u, v, dx, dy) => { const A = P(u, v), B = P(u + dx * 100, v + dy * 100); let ex = B[0] - A[0], ey = B[1] - A[1]; const L = Math.hypot(ex, ey) || 1; ex /= L; ey /= L; return [A[0] + ex * 16, A[1] + ey * 16, Math.atan2(ey, ex) * 180 / Math.PI + 90]; };
      for (const [side, u, v, dx, dy] of [['L', x0, (y0 + y1) / 2, -1, 0], ['R', x1, (y0 + y1) / 2, 1, 0], ['B', (x0 + x1) / 2, y0, 0, -1], ['T', (x0 + x1) / 2, y1, 0, 1]]) { const q = g(u, v, dx, dy); btn += triBtn(side, q[0], q[1], q[2]); } void m;
    } else {
      const { x0, x1, W, f, P } = F, n = (doc.group(W.grp).thickMm / 2) + off, tl = P(x0, 0), tr = P(x1, 0); void tl; void tr;
      dim(P(x0, n), P(x1, n), P(x0, 0), P(x1, 0), x1 - x0, 'w'); if (x0 > 0.5) dim(P(0, n), P(x0, n), P(0, 0), P(x0, 0), x0, 'left'); if (f.L - x1 > 0.5) dim(P(x1, n), P(f.L, n), P(x1, 0), P(f.L, 0), f.L - x1, 'right');
      for (const [side, t, dt] of [['L', x0, -1], ['R', x1, 1]]) { const A = P(t, 0), B = P(t + dt * 100, 0); let ex = B[0] - A[0], ey = B[1] - A[1]; const L = Math.hypot(ex, ey) || 1; ex /= L; ey /= L; btn += triBtn(side, A[0] + ex * 16, A[1] + ey * 16, Math.atan2(ey, ex) * 180 / Math.PI + 90); }
    }
    return '<svg>' + svg + '</svg>' + btn;
  }
  /* đặt lại cạnh / kích thước của lỗ mở: shaft co giãn theo hộp bao, lỗ mở tường theo phương dọc tường */
  function opnSet(F, key, val) {
    if (!(val >= 0) || !isFinite(val)) return;
    if (F.kind === 'g') { const sc = (ax, from, to, lo, hi) => { for (const p of F.o.pts) p[ax] = hi - lo < 1e-6 ? p[ax] : from + (p[ax] - lo) * (to - from) / (hi - lo); };
      if (key === 'w') { if (val < 20) return; sc(0, F.x0, F.x0 + val, F.x0, F.x1); } else if (key === 'd') { if (val < 20) return; sc(1, F.y0, F.y0 + val, F.y0, F.y1); }
      else if (key === 'L') { if (F.x1 - val < 20) return; sc(0, val, F.x1, F.x0, F.x1); } else if (key === 'R') { if (val - F.x0 < 20) return; sc(0, F.x0, val, F.x0, F.x1); } else if (key === 'B') { if (F.y1 - val < 20) return; sc(1, val, F.y1, F.y0, F.y1); } else if (key === 'T') { if (val - F.y0 < 20) return; sc(1, F.y0, val, F.y0, F.y1); } return; }
    const c = F.o, sc0 = (from, to) => { for (const p of c.pts) p[0] = F.x1 - F.x0 < 1e-6 ? p[0] : from + (p[0] - F.x0) * (to - from) / (F.x1 - F.x0); };
    if (key === 'w' || key === 'left' || key === 'right') wcSetDim(c, key === 'w' ? 'width' : key, val); else if (key === 'L') { if (F.x1 - val < 20) return; sc0(Math.max(0, val), F.x1); } else if (key === 'R') { if (val - F.x0 < 20) return; sc0(F.x0, Math.min(F.f.L, val)); }
  }
  function opnPoint(e, F) { /* điểm (u,v) dưới con trỏ: Plan = mặt đất; 3D = mặt ngang tại cao độ đỉnh lỗ mở */
    if (S.view === 'plan') { const g = groundAt(e); if (!g) return null; return F.kind === 'g' ? g : [F.f.arc ? doc.tOnWall(F.W, g) : (g[0] - F.W.a[0]) * F.f.u[0] + (g[1] - F.W.a[1]) * F.f.u[1]]; }
    placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); const t = new T.Vector3(); return raycaster.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -F.z * MM), t) ? [t.x / MM, -t.z / MM] : null;
  }
  { const td = $('#tdim');
    td.addEventListener('click', (e) => {
      const b = e.target.closest('[data-opd]'); if (!b || S.tdEdit) return; const F = opnFrame(); if (!F) return; const key = b.dataset.opd; S.tdEdit = true;
      b.outerHTML = '<span class="tdv ed" style="left:' + b.style.left + ';top:' + b.style.top + '"><input type="text" value="' + parseFloat(b.textContent) + '"></span>'; const inp = td.querySelector('input'); inp.focus(); inp.select();
      let fin = false; const end = (ok) => { if (fin) return; fin = true; const v = parseFloat(String(inp.value).replace(',', '.')); S.tdEdit = false; tdLast = null; if (ok && isFinite(v)) { pushUndo(); const F2 = opnFrame(); if (F2) opnSet(F2, key, v); changed(); } else updateTemp(); };
      inp.addEventListener('keydown', (ev) => { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); end(true); } else if (ev.key === 'Escape') { ev.preventDefault(); end(false); } }); inp.addEventListener('blur', () => end(false));
    });
    td.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-opa]'); if (!b || e.button !== 0) return; const F = opnFrame(); if (!F) return; e.stopPropagation(); e.preventDefault(); const side = b.dataset.opa; let pushed = false;
      const mvh = (ev) => { const F2 = opnFrame(); if (!F2) return; const q = opnPoint(ev, F2); if (!q) return; if (!pushed) { pushUndo(); pushed = true; } const sn = (v) => Math.round(v / 10) * 10, val = F2.kind === 'g' ? sn(side === 'L' || side === 'R' ? q[0] : q[1]) : sn(q[0]); opnSet(F2, side, val); changed(); };
      const up = () => { window.removeEventListener('pointermove', mvh); window.removeEventListener('pointerup', up); }; window.addEventListener('pointermove', mvh); window.addEventListener('pointerup', up);
    });
  }
  /* kích thước tạm của cửa/cửa sổ trong 3D: khoảng cách ngang tới đầu tường/cửa bên cạnh, chiều cao ô cửa, cao độ ngưỡng và phần từ đỉnh ô cửa lên đỉnh tường */
  function openingDims3Html(o) {
    if (!o) return ''; const w = doc.wall(o.wall), g = doc.openingGeom(o); if (!w || !g) return ''; const L = doc.length(w), tl = o.t - o.w / 2, tr = o.t + o.w / 2, wz = doc.wallZ(w); let lb = 0, rb = L;
    for (const z of doc.openZones(w.id)) { if (z[1] <= tl + 0.5) lb = Math.max(lb, z[1]); if (z[0] >= tr - 0.5) rb = Math.min(rb, z[0]); }
    for (const x of doc.openingsOf(w.id)) { if (x.id === o.id) continue; if (x.t + x.w / 2 <= tl + 0.5) lb = Math.max(lb, x.t + x.w / 2); if (x.t - x.w / 2 >= tr - 0.5) rb = Math.min(rb, x.t - x.w / 2); }
    placeCamera(); const f = (v) => v.toFixed(1), off = g.eL + 80, at = (t, z, d) => proj3(w.a[0] + g.u[0] * t + g.n[0] * (d === undefined ? off : d), w.a[1] + g.u[1] * t + g.n[1] * (d === undefined ? off : d), z);
    const ln = (a, b, c) => '<line x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '" class="' + c + '"/>', dot = (a) => '<circle cx="' + f(a[0]) + '" cy="' + f(a[1]) + '" r="3"/>', lab = (a, b, v, k) => tdLab([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v, '', 'data-o3="' + k + '"', a, b, '');
    let svg = '', btn = ''; const dim = (A, B, v, k) => { if (v < 1) return; svg += ln(A, B, 'dl') + dot(A) + dot(B); btn += lab(A, B, v, k); };
    const zh = g.z1, zs = g.z0; /* ngang: đo ở cao độ đỉnh ô cửa, nằm trên mặt ngoài tường */
    dim(at(lb, zh), at(tl, zh), tl - lb, 'l'); dim(at(tr, zh), at(rb, zh), rb - tr, 'r');
    dim(at(tl, zs), at(tl, zh), zh - zs, 'h'); if (zs - wz.z0 > 1) dim(at(tl, wz.z0), at(tl, zs), zs - wz.z0, 'sill'); dim(at(tl, zh), at(tl, wz.z1), wz.z1 - zh, 'head');
    return '<svg>' + svg + '</svg>' + btn;
  }
  function startMove(base, copy, mode) {
    const selW = new Set(S.sel), ends = [], pts = [], g = S.gsel ? doc.grid(S.gsel) : null;
    for (const w of doc.walls.filter(ph)) if (selW.has(w.id)) { ends.push([w, 'a'], [w, 'b']); pts.push(w.a.slice(), w.b.slice()); }
    if (!copy) for (const o of doc.walls.filter(ph)) if (!selW.has(o.id)) for (const e of ['a', 'b']) if (pts.some((q) => near2(q, o[e]))) ends.push([o, e]);
    const gends = g ? ['a', 'b'].concat(g.kind === 'arc' ? ['c'] : []).map((e) => [g, e]) : []; if (g) pts.push(g.a.slice(), g.b.slice());
    if (!ends.length && !gends.length) return null;
    const moving = new Set(ends.map((x) => x[0])), targets = []; for (const o of doc.walls.filter(ph)) if (!moving.has(o)) targets.push(o.a, o.b); for (const o of doc.grids) if (o !== g && o.kind === 'line') targets.push(o.a, o.b);
    let n = null, c0 = 0, cands = [];
    const single = S.sel.length === 1 && !g ? doc.wall(S.sel[0]) : (g && !S.sel.length && g.kind === 'line' ? g : null);
    if (single) { const L = MD.dist(single.a, single.b), u = [(single.b[0] - single.a[0]) / L, (single.b[1] - single.a[1]) / L]; n = [-u[1], u[0]]; c0 = single.a[0] * n[0] + single.a[1] * n[1]; cands = targets.map((q) => q[0] * n[0] + q[1] * n[1]); }
    if (!copy) pushUndo();
    const arc0 = new Map(); for (const [o] of ends) if (o.bulge) arc0.set(o, { a: o.a.slice(), b: o.b.slice(), bulge: o.bulge });
    const hosts = new Map(); if (!copy) for (const [o, e] of ends) if (!selW.has(o.id) && !o.bulge && !o.sme && !hosts.has(o)) { const L0 = MD.dist(o.a, o.b); if (L0 < 1) continue; hosts.set(o, { a: o.a.slice(), u: [(o.b[0] - o.a[0]) / L0, (o.b[1] - o.a[1]) / L0], items: doc.openings.filter((q) => q.wall === o.id).map((q) => [q, q.t]), cuts: (doc.wcuts || []).filter((c) => c.wall === o.id).map((c) => [c, c.pts.map((q) => q.slice())]) }); }
    mv = { dsx: dimMulti(), sigs: doc.dimSigs(), dp0: new Map((doc.dims || []).map((x) => [x.id, [x.p && x.p.slice(), x.refs.map((r) => r.t === 'pt' ? r.p.slice() : null)]])), hosts, b0: badIdSet(), arc0, mode, copy, base, ends, gends, orig: ends.concat(gends).map(([o, e]) => o[e].slice()), pts, targets, n, c0, cands, delta: [0, 0], moved: false, selW: S.sel.slice(), selG: S.gsel };
    return mv;
  }
  function moveConstrain(d, e, raw) {
    const m = mv, tol = 10 * mmPerPx(raw), g = S.gridMm, free = e.altKey;
    if (m.n && !e.shiftKey) {
      let t = d[0] * m.n[0] + d[1] * m.n[1];
      if (!free) { let best = null, bd = tol; for (const c of m.cands) { const dd = Math.abs(c - (m.c0 + t)); if (dd <= bd) { bd = dd; best = c; } } if (best !== null) t = best - m.c0; else if (S.snapGrid) t = Math.round((m.c0 + t) / g) * g - m.c0; }
      return [m.n[0] * t, m.n[1] * t];
    }
    if (e.shiftKey) { if (Math.abs(d[0]) >= Math.abs(d[1])) d = [d[0], 0]; else d = [0, d[1]]; }
    if (!free) {
      let best = null, bd = tol; for (const P of m.pts) for (const Q of m.targets) { const dd = Math.hypot(P[0] + d[0] - Q[0], P[1] + d[1] - Q[1]); if (dd <= bd) { bd = dd; best = [Q[0] - P[0], Q[1] - P[1]]; } }
      if (best) return best; if (S.snapGrid) return [Math.round(d[0] / g) * g, Math.round(d[1] / g) * g];
      const q = angRound(d[0], d[1], raw); if (q) return q;
    }
    return d;
  }
  function applyMoveLive(d) {
    const m = mv, list = m.ends.concat(m.gends); const old = list.map(([o, e]) => o[e]), oldB = [...m.arc0.keys()].map((o) => o.bulge);
    const edit = [...m.arc0.keys()].some((o) => !m.ends.some(([q, e]) => q === o && e === 'a') || !m.ends.some(([q, e]) => q === o && e === 'b')); // chỉ kéo một đầu của tường cong: giữ tâm, đổi độ dài cung
    if (edit) {
      const ref = [...m.arc0.keys()][0], tgt = [m.orig[0][0] + d[0], m.orig[0][1] + d[1]], res = [];
      for (const [o, e] of m.ends) { const sn = m.arc0.get(o) || m.arc0.get(ref), r = doc.arcRetarget(sn, m.arc0.has(o) ? e : 'a', tgt); if (!r) return false; res.push(r); }
      m.ends.forEach(([o, e], i) => { o[e] = res[i].pt; if (m.arc0.has(o)) o.bulge = res[i].bulge; });
    } else list.forEach(([o, e], i) => { o[e] = [m.orig[i][0] + d[0], m.orig[i][1] + d[1]]; });
    for (const [o, h] of m.hosts) { const dd = (o.a[0] - h.a[0]) * h.u[0] + (o.a[1] - h.a[1]) * h.u[1]; for (const [q, t0] of h.items) q.t = t0 - dd; for (const [c, p0] of h.cuts) c.pts = p0.map((q) => [q[0] - dd, q[1]]); } /* tường nối bị kéo đầu a: cửa / lỗ mở giữ nguyên vị trí thực */
    if (m.ends.some(([o]) => MD.dist(o.a, o.b) < 1)) { list.forEach(([o, e], i) => { o[e] = old[i]; }); [...m.arc0.keys()].forEach((o, i) => { o.bulge = oldB[i]; }); return false; } // không cho tường co dưới 1 mm
    for (const x of doc.dims || []) { const o = m.dp0.get(x.id); if (o) { x.p = o[0]; x.refs.forEach((r, i) => { if (o[1][i]) r.p = o[1][i].slice(); }); } } doc.followDims(m.sigs); for (const id of m.dsx) { const o = m.dp0.get(id), x = doc.dim(id); if (o && x && o[0]) x.p = [o[0][0] + d[0], o[0][1] + d[1]]; }
    rebuild(); renderProps(); redraw(); return true;
  }
  function previewCopy(d, srcWalls, srcGrids) { ghostSegs(srcWalls.map((w) => [[w.a[0] + d[0], w.a[1] + d[1]], [w.b[0] + d[0], w.b[1] + d[1]], w.grp]), srcGrids.map((g) => doc.gridPoints(g).map((q) => [q[0] + d[0], q[1] + d[1]]))); }
  function updateMove(e) {
    const raw = moveRaw(e); if (!raw || !mv) return; const m = mv; let d = moveConstrain([raw[0] - m.base[0], raw[1] - m.base[1]], e, raw);
    if (m.copy) { m.delta = d; previewCopy(d, m.selW.map((id) => doc.wall(id)).filter(Boolean), m.selG ? [doc.grid(m.selG)] : []); m.moved = Math.hypot(d[0], d[1]) >= 1; }
    else if (applyMoveLive(d)) { m.delta = d; m.moved = Math.hypot(d[0], d[1]) >= 1; }
    S.curP = [m.base[0] + m.delta[0], m.base[1] + m.delta[1]]; if (S.view !== 'plan') showEdLab(e, m.delta); redraw();
  }
  function cancelMove() { if (!mv) return; const m = mv; mv = null; if (!m.copy) { m.ends.concat(m.gends).forEach(([o, e], i) => { o[e] = m.orig[i]; }); for (const [o, sn] of m.arc0) o.bulge = sn.bulge; S.undo.pop(); } ghost(null); S.curP = null; rebuild(); renderAll(); }
  function cloneObjects(walls, grids, d) {
    const nw = [], ng = [];
    for (const w of walls) { const c = doc.addWall([w.a[0] + d[0], w.a[1] + d[1]], [w.b[0] + d[0], w.b[1] + d[1]], w.grp); if (c) { for (const k of WPROPS) c[k] = w[k]; nw.push(c.id); } }
    for (const g of grids) { const c = doc.addGrid({ kind: g.kind, a: [g.a[0] + d[0], g.a[1] + d[1]], b: [g.b[0] + d[0], g.b[1] + d[1]], c: g.c ? [g.c[0] + d[0], g.c[1] + d[1]] : null }); if (c) { c.bub = g.bub.slice(); ng.push(c.id); } }
    return { nw, ng };
  }
  function finishMove(select) {
    const m = mv; if (!m) return; mv = null; ghost(null); S.curP = null;
    if (!m.moved) { if (!m.copy) { m.ends.concat(m.gends).forEach(([o, e], i) => { o[e] = m.orig[i]; }); for (const [o, sn] of m.arc0) o.bulge = sn.bulge; S.undo.pop(); } rebuild(); renderAll(); return; }
    if (m.copy) {
      pushUndo(); const r = cloneObjects(m.selW.map((id) => doc.wall(id)).filter(Boolean), m.selG ? [doc.grid(m.selG)] : [], m.delta);
      if (select !== false) { S.sel = r.nw; S.gsel = r.ng.length && !r.nw.length ? r.ng[0] : null; }
      changed(); return;
    }
    S.redo = []; changed(); guardOpenings(m.b0);
  }
  function elemOp(rot) {
    const k = S.esel; if (!k) return; const E = elemOf(k), kind = k[0]; if (!E) return; if (rot && kind === 'o') return toast('Doors always follow the wall; use Mirror to change the hinge side.', 'err');
    const deg = parseFloat(($('#rotAng') || {}).value); commit(() => { if (rot) doc.rotateElem(kind, E, Number.isFinite(deg) ? deg : 90); else doc.mirrorElem(kind, E); });
  }
  function elemMoveRun(key, d, copy) {
    const k = key[0], id = +key.slice(1), sh = (p) => [p[0] + d[0], p[1] + d[1]], clone = (o) => { const c = JSON.parse(JSON.stringify(o)); for (const x of ['id', 'p', 'pts', 'wall', 't', 'kind']) delete c[x]; return c; };
    const run = () => {
      if (k === 'u') { const t = doc.under(id); if (!t) return false; if (copy) return doc.addUnder(t.kind, clone(t)); t.p = sh(t.p); return true; }
      if (k === 'v') { const t = doc.curtain(id); if (!t) return false; if (copy) return doc.addCurtain(sh(t.a), sh(t.b), clone(t)); t.a = sh(t.a); t.b = sh(t.b); return true; }
      if (k === 'g') { const t = doc.shaft(id); if (!t) return false; if (copy) return doc.addShaft(t.pts.map(sh), clone(t)); t.pts = t.pts.map(sh); return true; }
      if (k === 'k') { const c = doc.comp(id); if (!c) return false; if (copy) return doc.addComp(c.kind, sh(c.p), clone(c)); c.p = sh(c.p); return true; }
      if (k === 'x') { const t = doc.t3d(id); if (!t) return false; if (copy) return doc.addText3d(sh(t.p), t.text, clone(t)); t.p = sh(t.p); return true; }
      if (k === 'l') { const m = doc.mline(id); if (!m) return false; if (copy) return doc.addMLine(sh(m.a), sh(m.b), clone(m)); m.a = sh(m.a); m.b = sh(m.b); return true; }
      if (k === 'p') { const r = doc.refplane(id); if (!r) return false; if (copy) return doc.addRef(sh(r.a), sh(r.b), r.name); r.a = sh(r.a); r.b = sh(r.b); return true; }
      if (k === 'n') { const n = doc.note(id); if (!n) return false; if (copy) return doc.addNote(n.kind, Object.assign(JSON.parse(JSON.stringify(n)), { base: n.base, p: sh(n.p), pts: n.pts.map(sh) })); n.p = sh(n.p); n.pts = n.pts.map(sh); return true; }
      if (k === 'r') { const r = doc.railing(id); if (!r) return false; if (copy) return doc.addRailing(sh(r.a), sh(r.b), clone(r)); r.a = sh(r.a); r.b = sh(r.b); return true; }
      if (k === 't') { const s = doc.stair(id); if (!s) return false; if (copy) return doc.addStair(sh(s.a), sh(s.b), clone(s)); s.a = sh(s.a); s.b = sh(s.b); return true; }
      if (k === 'c') { const c = doc.column(id); if (!c) return false; if (copy) return doc.addColumn(sh(c.p), clone(c)); c.p = sh(c.p); return true; }
      if (k === 'f') { const f = doc.floor(id); if (!f) return false; if (copy) return doc.addFloor(f.pts.map(sh), clone(f)); f.pts = f.pts.map(sh); return true; }
      if (k === 's') { const s = doc.section(id); if (!s) return false; if (copy) return doc.addSection(sh(s.a), sh(s.b), { depth: s.depth, flip: s.flip }); s.a = sh(s.a); s.b = sh(s.b); return true; }
      const o = doc.opening(id), g = o && doc.openingGeom(o); if (!g) return false; const c = sh(g.c); let best = null;
      for (const w of doc.walls) { const L = doc.length(w), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], t = (c[0] - w.a[0]) * u[0] + (c[1] - w.a[1]) * u[1], dn = Math.abs(-(c[0] - w.a[0]) * u[1] + (c[1] - w.a[1]) * u[0]); if (t > 0 && t < L && dn <= doc.group(w.grp).thickMm / 2 + 150 && (!best || dn < best.dn)) best = { w, t, dn }; }
      if (!best) return false; if (copy) return doc.addOpening(o.kind, best.w.id, best.t, clone(o)) && true; return doc.moveOpening(id, best.w.id, best.t);
    };
    return run;
  }
  function moveElemUI(key, d, copy) {
    const run = elemMoveRun(key, d, copy);
    const snap = snapshot(), ok = run(); restore(snap); if (!ok) { toast('Cannot do this (the door must be on a wall with enough room).', 'err'); S.emv = null; redraw(); return; }
    const sg = copy ? null : doc.dimSigs(); commit(() => { const r = run(); if (sg) doc.followDims(sg); return r; }); S.esel = null; S.emv = null; renderAll();
  }
  /* ---------- Clipboard đa đối tượng (kiểu Revit): Copy / Cut + Paste, Aligned to Selected Levels / Same Place / Picked Level ---------- */
  const lvSorted = () => doc.levels.slice().sort((a, b) => a.elev - b.elev);
  const lvIdx = (id) => lvSorted().findIndex((l) => l.id === id);
  function lvShiftId(id, k) { if (typeof id !== 'number') return id; const L = lvSorted(), i = L.findIndex((l) => l.id === id); if (i < 0) return id; return L[i + k] ? L[i + k].id : null; }
  function shiftLevels(o, k) { if (!k || !o || typeof o !== 'object') return true; let ok = true; for (const f of ['base', 'top']) if (typeof o[f] === 'number') { const n = lvShiftId(o[f], k); if (n === null) ok = false; else o[f] = n; } return ok; }
  function clipKeys() { const m = esMulti(); return m || (S.esel && S.esel[0] !== 'P' && elemOf(S.esel) ? [S.esel] : []); }
  function hasSelection() { return S.sel.length > 0 || !!S.gsel || clipKeys().length > 0 || !!(S.dsel && doc.dim(S.dsel)); }
  const keyPt = (k) => { const E = elemOf(k); if (!E) return null; return E.p || E.a || (E.pts && E.pts.length ? doc._centroid(E.pts) : null); };
  function keyOutline(k, d) { const E = elemOf(k); if (!E) return null; const sh = (q) => [q[0] + d[0], q[1] + d[1]]; if (E.pts && E.pts.length > 1) return E.pts.concat([E.pts[0]]).map(sh); if (E.a && E.b) return [sh(E.a), sh(E.b)]; if (E.p) return [[-250, -250], [250, -250], [250, 250], [-250, 250], [-250, -250]].map((q) => sh([E.p[0] + q[0], E.p[1] + q[1]])); return null; }
  function copyToClip(cut) {
    if (!hasSelection()) return toast('Select objects before copying (Ctrl+C).', 'err');
    if (!S.sel.length && !S.gsel && !clipKeys().length) { const ids = dimMulti().length ? dimMulti() : [S.dsel], cl = ids.map((id) => doc.dim(id)).filter(Boolean).map((x) => { const o = JSON.parse(JSON.stringify(x)); delete o.id; return o; }); if (cl.length) { S.clipD = cl; S.clip = null; toast(cl.length + ' dimension(s) copied: switch view and use Paste ▸ Aligned to Current View.'); return; } }
    S.clipD = null;
    const walls = S.sel.map((id) => doc.wall(id)).filter(Boolean).map((w) => JSON.parse(JSON.stringify(w))), grids = S.gsel ? [JSON.parse(JSON.stringify(doc.grid(S.gsel)))] : [], keys = clipKeys().filter((k) => elemOf(k)), pts = [], lvs = [];
    for (const w of walls) { pts.push(w.a, w.b); lvs.push(lvIdx(w.base)); } for (const g of grids) pts.push(g.a, g.b);
    for (const k of keys) { const q = keyPt(k); if (q) pts.push(q); const b = elemOf(k).base; if (typeof b === 'number') lvs.push(lvIdx(b)); }
    if (!pts.length) return toast('Nothing to copy.', 'err'); const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), lv = lvs.filter((x) => x >= 0).length ? Math.min(...lvs.filter((x) => x >= 0)) : lvIdx(S.planLevel);
    const dimsC = S.view === 'plan' ? dimMulti().map((id) => doc.dim(id)).filter(Boolean).map((x) => JSON.parse(JSON.stringify(x))) : []; S.clip = { dims: dimsC, walls, grids, keys, ref: [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], cut: cut === true, lv };
    const n = walls.length + grids.length + keys.length; toast((cut === true ? 'Cut ' : 'Copied ') + n + ' objects. ' + (cut === true ? 'Paste to move them (the originals are removed on paste).' : 'Ctrl+V or the Paste menu to paste.'), 'ok');
  }
  function startPaste() { if (S.clipD && !S.clip) return pasteSame(); if (!S.clip) return toast('Clipboard is empty. Select objects, then Ctrl+C.', 'err'); setTool('paste'); }
  function removeElemKey(k) { const id = +k.slice(1), c = k[0]; if (c === 'f') doc.removeFloor(id); else if (c === 'c') doc.removeColumn(id); else if (c === 't') doc.removeStair(id); else if (c === 'r') doc.removeRailing(id); else if (c === 'm') doc.removeRoom(id); else if (c === 'a') doc.removeArea(id); else if (c === 'n') doc.removeNote(id); else if (c === 'k') doc.removeComp(id); else if (c === 'g') doc.removeShaft(id); else if (c === 'u') doc.removeUnder(id); else if (c === 'v') doc.removeCurtain(id); else if (c === 'l') doc.removeMLine(id); else if (c === 'p') doc.removeRef(id); else if (c === 'x') doc.removeText3d(id); else if (c === 's') doc.removeSection(id); else if (c === 'o') doc.removeOpening(id); }
  /* targets: [[d, levelShift], ...]; trả về số vật thể đã dán */
  function pasteRun(targets) {
    const c = S.clip; if (!c) return toast('Clipboard is empty.', 'err');
    for (const [, lk] of targets) { if (!lk) continue; const bad = c.walls.some((w) => lvShiftId(w.base, lk) === null || (typeof w.top === 'number' && lvShiftId(w.top, lk) === null)) || c.keys.some((k) => { const E = elemOf(k); return E && ((typeof E.base === 'number' && lvShiftId(E.base, lk) === null) || (typeof E.top === 'number' && lvShiftId(E.top, lk) === null)); }); if (bad) return toast('Cannot paste: there is no level at that offset for some objects.', 'err'); }
    pushUndo(); let n = 0; const newKeys = [], newWalls = [];
    for (const [d, lk] of targets) {
      const r = cloneObjects(c.walls, c.grids, d); for (const id of r.nw) { const w = doc.wall(id); if (w) { shiftLevels(w, lk); newWalls.push(id); n++; } } n += r.ng.length;
      for (const dm of c.dims || []) { const nd = JSON.parse(JSON.stringify(dm)); delete nd.id; let okd = true; nd.refs = nd.refs.map((rf) => { if (rf.t === 'pt') return Object.assign({}, rf, { p: [rf.p[0] + d[0], rf.p[1] + d[1]] }); const wi = c.walls.findIndex((w) => w.id === rf.id); if (wi < 0 || r.nw.length !== c.walls.length) { okd = false; return rf; } return Object.assign({}, rf, { id: r.nw[wi] }); }); if (!okd) continue; if (nd.p) nd.p = [nd.p[0] + d[0], nd.p[1] + d[1]]; delete nd.lock; delete nd.aln; if (doc.addDim(nd)) n++; }
      for (const k of c.keys) { if (!elemOf(k)) continue; const o = elemMoveRun(k, d, true)(); if (o) { n++; if (typeof o === 'object') { shiftLevels(o, lk); if (o.id !== undefined) newKeys.push(k[0] + o.id); } } }
    }
    if (c.cut) { const ids = c.walls.map((w) => w.id).filter((id) => doc.wall(id) && !newWalls.includes(id)); if (ids.length) doc.removeWalls(ids); for (const g of c.grids) if (doc.grid(g.id)) doc.removeGrid(g.id); for (const k of c.keys) removeElemKey(k); S.clip = null; }
    S.sel = newWalls; S.gsel = null; S.es = []; S.esel = null; if (!newWalls.length && newKeys.length) { S.es = newKeys.length > 1 ? newKeys : []; S.esel = newKeys[newKeys.length - 1]; if (newKeys.length > 1) S.es = newKeys; }
    ghost(null); changed(); toast('Pasted ' + n + ' objects.', 'ok'); return n;
  }
  function pasteAt(p) { const c = S.clip; if (!c) return; pasteRun([[[p[0] - c.ref[0], p[1] - c.ref[1]], 0]]); if (!S.clip) setTool('select'); }
  function previewPaste(p) { const c = S.clip, d = [p[0] - c.ref[0], p[1] - c.ref[1]], lines = c.grids.map((g) => doc.gridPoints(g).map((q) => [q[0] + d[0], q[1] + d[1]])); for (const k of c.keys) { const o = keyOutline(k, d); if (o) lines.push(o); } ghostSegs(c.walls.map((w) => [[w.a[0] + d[0], w.a[1] + d[1]], [w.b[0] + d[0], w.b[1] + d[1]], w.grp]), lines); }
  function levelDialog(multi, title, cb) {
    const old = document.getElementById('plModal'); if (old) old.remove(); const m = document.createElement('div'); m.id = 'plModal'; m.className = 'modal';
    const rows = lvSorted().reverse().map((l) => '<label style="display:block;padding:3px 0;font-size:13px"><input type="' + (multi ? 'checkbox' : 'radio') + '" name="plv" value="' + l.id + '"> ' + esc(l.name) + ' <span style="color:#7a859c">(' + (l.elev >= 0 ? '+' : '-') + (Math.abs(l.elev) / 1000).toFixed(3) + ' m)</span></label>').join('');
    m.innerHTML = '<div class="dlg" style="min-width:0;width:360px"><div class="dh">' + esc(title) + '<button class="x" data-pl="x">✕</button></div><div class="db" style="display:block"><div style="max-height:260px;overflow:auto">' + rows + '</div><div style="text-align:right;margin-top:10px"><button class="pbtn" data-pl="ok">OK</button> <button class="pbtn" data-pl="x">Cancel</button></div></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-pl]'); if (!b) { if (e.target === m) m.remove(); return; } if (b.dataset.pl === 'ok') { const ids = [...m.querySelectorAll('input:checked')].map((x) => +x.value); if (!ids.length) return toast('Select a level.', 'err'); m.remove(); cb(ids); return; } m.remove(); });
    m.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') m.remove(); });
  }
  const pasteNeed = () => { if (S.clip || S.clipD) return true; toast('Clipboard is empty. Select objects, then Ctrl+C.', 'err'); return false; };
  function pasteSame() { if (!pasteNeed()) return; if (S.clipD && !S.clip) { if (S.view !== 'plan') return toast('Dimensions can be pasted into a plan view.', 'err'); let n = 0; commit(() => { for (const x of S.clipD) if (doc.addDim(Object.assign({}, x, { vw: dimViewKey() }))) n++; }); toast(n + ' dimension(s) pasted into this view.'); renderAll(); return; } pasteRun([[[0, 0], 0]]); }
  function pasteViews() {
    if (!(S.clipD && !S.clip)) return toast('Aligned to Selected Views works for view-specific elements (copy a dimension first).', 'err');
    const rows = []; for (const l of doc.levels.slice().sort((a, b) => a.elev - b.elev)) for (const [k, nm] of [['p', 'Floor Plan'], ['c', 'Ceiling Plan']]) rows.push({ k: l.id + k, label: l.name + ' — ' + nm, type: 'select', options: [['0', 'No'], ['1', 'Yes']], value: '0' });
    askForm('Paste Aligned to Selected Views', rows, (v) => { let n = 0; commit(() => { for (const k of Object.keys(v)) if (v[k] === '1') for (const x of S.clipD) if (doc.addDim(Object.assign({}, x, { vw: k }))) n++; }); toast(n + ' dimension(s) pasted.'); renderAll(); });
  }
  function pasteLevels(multi) { if (!pasteNeed()) return; levelDialog(multi, multi ? 'Select Levels' : 'Select Level', (ids) => { const c = S.clip; if (!c) return; pasteRun(ids.map((id) => [[0, 0], lvIdx(id) - c.lv])); }); }
  /* ---------- dạng vẽ: chữ nhật, đa giác, hình tròn, cung (xấp xỉ bằng các đoạn tường thẳng) ---------- */
  const ang = (c, p) => Math.atan2(p[1] - c[1], p[0] - c[0]);
  function ringPts(c, r, a0, n) { const out = []; for (let i = 0; i < n; i++) { const t = a0 + 2 * Math.PI * i / n; out.push([c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]); } return out; }
  const arcPts = (a, b, c) => MD.arcPoints(a, b, c);
  function shapePoints(shape, pts, cur) {
    const a = pts[0];
    if (shape === 'rect') return { points: [a, [cur[0], a[1]], cur, [a[0], cur[1]]], closed: true };
    if (shape === 'polygon' || shape === 'circle') { const r = MD.dist(a, cur); if (r < 1) return null; return { points: ringPts(a, r, ang(a, cur), shape === 'circle' ? 144 : S.sides), closed: true, circle: shape === 'circle' ? { c: a.slice(), r, a0: 0 } : null }; }
    if (shape === 'arc') { if (pts.length < 2) return { points: [a, cur], closed: false }; const sh = arcPts(a, pts[1], cur); sh.arc = { a: a.slice(), b: pts[1].slice(), via: cur.slice() }; return sh; }
    if (shape === 'cpolygon') { const r = MD.dist(a, cur), n = S.sides; if (r < 1) return null; return { points: ringPts(a, r / Math.cos(Math.PI / n), ang(a, cur) - Math.PI / n, n), closed: true }; }
    if (shape === 'arcce') {
      if (pts.length < 2) return { points: [a, cur], closed: false };
      const s0 = pts[1], r = MD.dist(a, s0), a0 = ang(a, s0); if (r < 1 || MD.dist(a, cur) < 1) return { points: [a, s0], closed: false };
      let sw = (ang(a, cur) - a0) % (2 * Math.PI); if (sw < 0) sw += 2 * Math.PI; if (sw < 0.01) return { points: [s0, s0.slice()], closed: false };
      const pt = (t) => [a[0] + r * Math.cos(a0 + t), a[1] + r * Math.sin(a0 + t)], e1 = pt(sw), via = pt(sw / 2), sh = arcPts(s0, e1, via); sh.arc = { a: s0.slice(), b: e1, via }; return sh;
    }
    if (shape === 'arctan') {
      const t = tanAt(a), d = [cur[0] - a[0], cur[1] - a[1]]; if (!t || MD.dist(a, cur) < 1) return { points: [a, cur], closed: false };
      const nrm = [-t[1], t[0]], dn = d[0] * nrm[0] + d[1] * nrm[1]; if (Math.abs(dn) < 1) return { points: [a, cur], closed: false };
      const r = (d[0] * d[0] + d[1] * d[1]) / (2 * dn), c = [a[0] + nrm[0] * r, a[1] + nrm[1] * r], a0 = ang(c, a);
      let sw = (ang(c, cur) - a0) % (2 * Math.PI); if (r > 0) { if (sw < 0) sw += 2 * Math.PI; } else if (sw > 0) sw -= 2 * Math.PI;
      const R = Math.abs(r), via = [c[0] + R * Math.cos(a0 + sw / 2), c[1] + R * Math.sin(a0 + sw / 2)], sh = arcPts(a, cur, via); sh.arc = { a: a.slice(), b: cur.slice(), via }; return sh;
    }
    if (shape === 'ellipse' || shape === 'pellipse') {
      if (pts.length < 2) return { points: [a, cur], closed: false };
      const p1 = pts[1]; let c = a, ra, u, h;
      if (shape === 'ellipse') { ra = MD.dist(a, p1); u = [(p1[0] - a[0]) / (ra || 1), (p1[1] - a[1]) / (ra || 1)]; }
      else { c = [(a[0] + p1[0]) / 2, (a[1] + p1[1]) / 2]; ra = MD.dist(a, p1) / 2; u = [(p1[0] - a[0]) / (2 * ra || 1), (p1[1] - a[1]) / (2 * ra || 1)]; }
      if (ra < 1) return null; const v = [-u[1], u[0]], rel = [cur[0] - c[0], cur[1] - c[1]]; h = rel[0] * v[0] + rel[1] * v[1]; const rb = Math.abs(h); if (rb < 1) return { points: [a, p1], closed: false };
      const sg = h < 0 ? -1 : 1, full = shape === 'ellipse', n = 64, out = [];
      for (let i = 0; i < (full ? n : n + 1); i++) { const t = full ? 2 * Math.PI * i / n : Math.PI * i / n, x = ra * Math.cos(t), y = (full ? 1 : sg) * rb * Math.sin(t); out.push([c[0] + u[0] * x + v[0] * y, c[1] + u[1] * x + v[1] * y]); }
      if (!full) out.reverse(); return { points: out, closed: full, smooth: true, ell: { c: c.slice(), u, v, ra, rb, sg: full ? 1 : sg } };
    }
    return null;
  }
  /* số lần click của mỗi hình phác (bộ Draw dùng chung) */
  const SHP_N = { rect: 2, polygon: 2, cpolygon: 2, circle: 2, arc: 3, arcce: 3, ellipse: 3, pellipse: 3, arctan: 2 };
  const SHINT = { cpolygon: ['Click the center', 'Click the midpoint of an edge (sets the apothem)'], arcce: ['Click the center', 'Click the arc start (sets the radius)', 'Click the arc end (sweep counter-clockwise)'], arctan: ['Click an endpoint of an existing wall', 'Click the arc end'], ellipse: ['Click the center', 'Click the end of the first semi-axis', 'Click the second semi-axis'], pellipse: ['Click the first end of the main axis', 'Click the other end of the main axis', 'Click to set the height'] };
  const isShp = (k) => Object.prototype.hasOwnProperty.call(SHP_N, k), shpNeed = (k) => SHP_N[k] || 2;
  /* hướng tiếp tuyến tại điểm đầu mút của tường/cung có sẵn (Tangent End Arc) */
  function tanAt(p) {
    let best = null, bd = 250;
    for (const w of doc.walls) { for (const [e, o] of [[w.a, w.b], [w.b, w.a]]) { const d = MD.dist(e, p); if (d < bd) { const L = MD.dist(e, o); if (L > 1) { bd = d; best = [(e[0] - o[0]) / L, (e[1] - o[1]) / L]; } } } }
    return best;
  }
  /* bộ công cụ vẽ phác CHUNG (Line, Rectangle, Polygon, Circle, Arc) cho mọi lệnh phác: tường, sàn, mái, lỗ mở, lỗ mở tường */
  const DKS = {}, DKCFG = {}; /* trạng thái và cấu hình của bộ Draw chuẩn (xem dkReg) */
  const SK = [['Line', 'line', 'Line: click each point; click the first point to close'], ['Rectangle', 'rect', 'Rectangle: click two opposite corners'], ['Polygon', 'polygon', 'Polygon: click the center, then a vertex (number of sides in the options bar)'], ['Circle', 'circle', 'Circle: click the center, then the radius'], ['Arc', 'arc', 'Arc: click the start, the end, then a point on the arc']];
  const skBtns = (f) => SK.map(([label, k, title]) => Object.assign({ label, ico: 'dw_' + k, title }, f(k)));
  function skPoints(mode, sp, cur) { const sh = shapePoints(mode, sp, cur); if (!sh) return null; if (mode === 'circle') sh.points = ringPts(sp[0], MD.dist(sp[0], cur), 0, 48); return sh; }
  const sidesLab = () => '<label>Number of sides <input id="optSides" type="number" min="3" max="64" step="1" value="' + S.sides + '"></label>';
  /* tùy chọn đặt tường (bảng Properties khi chọn công cụ Wall, giống Revit): Base Constraint, Top Constraint, Offset, Room Bounding... */
  const wallBaseLv = () => (S.wbase && doc.level(S.wbase) ? S.wbase : S.view === 'plan' && doc.level(S.planLevel) ? S.planLevel : 1);
  function wallTopSel() {
    const b = doc.level(wallBaseLv()), L0 = b ? b.elev : 0;
    if (S.wtop === 'unc') return 'unc';
    if (S.wtop !== undefined && doc.level(S.wtop) && doc.level(S.wtop).elev > L0 + 1) return S.wtop;
    const up = doc.levels.filter((l) => l.elev > L0 + 1).sort((x, y) => x.elev - y.elev)[0]; return up ? up.id : 'unc';
  }
  function applyWallOpts(w) {
    if (!w) return; if (S.wloc && S.wloc !== 'center') w.loc = S.wloc; if (S.wjoin === 'no') w.noJoin = true;
    w.base = wallBaseLv(); w.baseOff = S.wbo || 0; const t = wallTopSel(); if (t === 'unc') { w.top = 'unc'; } else { w.top = t; w.topOff = S.wto || 0; }
    if (S.wroom === false) w.room = false; if (S.wstruct) w.struct = true; if (S.wcomm) w.comments = S.wcomm;
  }
  function wallPlaceProps(g) {
    const bl = wallBaseLv(), top = wallTopSel(), unc = top === 'unc', lvO = doc.levels.map((l) => [l.id, l.name]);
    const wsel = (k, opts, val, dis) => '<select data-wo="' + k + '"' + (dis ? ' disabled' : '') + '>' + opts.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
    const wnum = (k, v, dis) => '<input type="number" data-wo="' + k + '" step="10" value="' + v + '"' + (dis ? ' disabled' : '') + '>';
    const dimr = (l, v) => '<tr class="dimr"><td class="pl">' + l + '</td><td class="pv ro">' + v + '</td></tr>';
    const dchk = (on) => '<input type="checkbox" disabled' + (on ? ' checked' : '') + '>';
    let h = '<div class="ptype"><div class="pico"><svg viewBox="0 0 24 24">' + ICONS.wall + '</svg></div><div class="psel"><div class="pk">Basic Wall</div><select id="curGrp">' + doc.groups.map((x) => '<option value="' + x.id + '"' + (x.id === g.id ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></div></div>'
      + '<div class="pnew"><span>New Walls</span><button class="btn" id="editType" data-gid="' + g.id + '" title="Edit wall type: layers, materials, thickness">Edit Type</button></div>';
    h += psec('Constraints', prow('Location Line', wsel('loc', Object.keys(MD.LOC).map((k) => [k, MD.LOC[k]]), S.wloc || 'center'))
      + prow('Base Constraint', wsel('base', lvO, bl)) + prow('Base Offset', wnum('bo', S.wbo || 0))
      + dimr('Base is Attached', dchk(false)) + dimr('Base Extension Distance', '0.0')
      + prow('Top Constraint', wsel('top', [['unc', 'Unconnected']].concat(lvO.filter((x) => doc.level(x[0]).elev > doc.level(bl).elev + 1).map((x) => [x[0], 'Up to level: ' + x[1]])), top))
      + (unc ? prow('Unconnected Height', wnum('h', g.heightMm)) : dimr('Unconnected Height', g.heightMm + '.0')) + (unc ? dimr('Top Offset', '0.0') : prow('Top Offset', wnum('to', S.wto || 0)))
      + dimr('Top is Attached', dchk(false)) + dimr('Top Extension Distance', '0.0')
      + prow('Room Bounding', '<input type="checkbox" data-wo="room"' + (S.wroom === false ? '' : ' checked') + '>') + dimr('Related to Mass', dchk(false)));
    h += psec('Cross-Section Definition', prow('Cross-Section', 'Vertical'));
    h += psec('Structural', prow('Structural', '<input type="checkbox" data-wo="struct"' + (S.wstruct ? ' checked' : '') + '>') + dimr('Structural Usage', 'Non-bearing'));
    h += psec('Dimensions', dimr('Area', '') + dimr('Volume', ''));
    h += psec('Identity Data', prow('Image', '') + prow('Comments', '<input type="text" data-wo="comm" value="' + esc(S.wcomm || '') + '">') + dimr('Mark', ''));
    h += psec('IFC Parameters', prow('Export to IFC', 'By Type') + prow('Export to IFC As', '') + prow('IFC Predefined Type', '') + dimr('IfcGUID', ''));
    return h;
  }
  const shapeSegs = (sh) => { const out = [], n = sh.points.length; for (let i = 0; i < (sh.closed ? n : n - 1); i++) out.push([sh.points[i], sh.points[(i + 1) % n]]); return out; };
  function previewShape() { const sh = S.sp && S.curP ? shapePoints(S.shape, S.sp, S.curP) : null; ghostSegs(sh ? shapeSegs(sh) : []); }
  /* tạo tường mới theo các tùy chọn ở thanh Options: đường định vị, độ lệch, trạng thái nối */
  function newWall(a, b) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); let A = a, B = b; if (S.woff && L > 1) { const n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; A = [a[0] + n[0] * S.woff, a[1] + n[1] * S.woff]; B = [b[0] + n[0] * S.woff, b[1] + n[1] * S.woff]; }
    const w = doc.addWall(A, B, S.cur); applyWallOpts(w); return w;
  }
  function createShape(sh) {
    commit(() => {
      const fin = applyWallOpts;
      if (sh.circle) for (const w of doc.addCircleWalls(sh.circle.c, sh.circle.r, sh.circle.a0, S.cur)) fin(w);
      else if (sh.arc) fin(doc.addArcWall(sh.arc.a, sh.arc.b, sh.arc.via, S.cur));
      else if (sh.smooth && sh.ell) { const E = sh.ell, rot = Math.atan2(E.u[1], E.u[0]); for (const w of doc.addEllipseWalls(E.c, E.ra, E.rb, rot, S.cur, sh.closed ? undefined : 0, sh.closed ? undefined : E.sg * Math.PI)) fin(w); } /* elip = thực thể tham số liên tục (không băm đoạn thẳng) */
      else for (const [a, b] of shapeSegs(sh)) newWall(a, b);
      S.sel = [];
    });
  }
  function shapeLabel() {
    if (mv && mv.moved) return 'Δ ' + fmtM(Math.hypot(mv.delta[0], mv.delta[1]));
    if (S.tool === 'grid' && S.gp && S.curP && S.gshape === 'line' && S.gp.length === 1) return fmtM(MD.dist(S.gp[0], S.curP));
    if (!S.sp || !S.curP) return ''; const a = S.sp[0];
    if (S.shape === 'rect') return fmtM(Math.abs(S.curP[0] - a[0])) + ' × ' + fmtM(Math.abs(S.curP[1] - a[1]));
    if (S.shape === 'polygon' || S.shape === 'circle' || S.shape === 'cpolygon') return 'R = ' + fmtM(MD.dist(a, S.curP));
    return '';
  }

  /* ---------- chọn điểm trên mặt phẳng ---------- */
  const raycaster = new T.Raycaster(), ndc = new T.Vector2(), PLANE = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function setNdc(ev) { const r = canvas.getBoundingClientRect(); ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); }
  function groundAt(ev) { placeCamera(); setNdc(ev); raycaster.setFromCamera(ndc, cam); PLANE.constant = -workZ() * MM; const t = new T.Vector3(); if (!raycaster.ray.intersectPlane(PLANE, t)) return null; return [t.x / MM, -t.z / MM]; }
  /* điểm dưới con trỏ: Mặt bằng = giao mặt phẳng nền; 3D = điểm trúng vật thể (nếu có), không thì mặt phẳng nền */
  /* Move/Copy trong 3D: điểm gốc lấy ở chỗ trúng vật thể (độ cao h); điểm đích là giao tia với mặt phẳng NGANG cao h → độ dời ngang đúng như trong mặt bằng */
  function planeAt(ev, yMm) { placeCamera(); setNdc(ev); raycaster.setFromCamera(ndc, cam); const t = new T.Vector3(); return raycaster.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -yMm * MM), t) ? [t.x / MM, -t.z / MM] : null; }
  function moveBaseAt(ev) { placeCamera(); setNdc(ev); raycaster.setFromCamera(ndc, cam); const hit = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh), false)[0]; if (hit) return { p: [hit.point.x / MM, -hit.point.z / MM], h: hit.point.y / MM }; const g = groundAt(ev); return g ? { p: g, h: 0 } : null; }
  const moveRaw = (ev) => (S.view === '3d' ? planeAt(ev, S.mvY || 0) : groundAt(ev));
  const mvOv = new T.Group(); mvOv.renderOrder = 40; scene.add(mvOv);
  function drawMvLine() {
    disposeGroup(mvOv); if (!(S.view === '3d' && S.emv && S.curP && (S.tool === 'move' || S.tool === 'copy'))) { redraw(); return; }
    const y = (S.mvY || 0) * MM, a = S.emv.base, b = S.curP, g = new T.BufferGeometry().setFromPoints([new T.Vector3(a[0] * MM, y, -a[1] * MM), new T.Vector3(b[0] * MM, y, -b[1] * MM)]);
    const ln = new T.Line(g, new T.LineDashedMaterial({ color: 0x2f6fdf, dashSize: 0.1, gapSize: 0.06, depthTest: false })); ln.computeLineDistances(); ln.renderOrder = 43; mvOv.add(ln); redraw();
  }
  function pointAt(ev) { if (S.view === '3d') { placeCamera(); setNdc(ev); raycaster.setFromCamera(ndc, cam); const hit = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh), false)[0]; if (hit) return [hit.point.x / MM, -hit.point.z / MM]; } return groundAt(ev); }
  /* các view chiếu 3D (3D, 4 mặt đứng, mặt cắt) dùng chung cách làm việc với cửa: kéo thả + sửa số trên dim */
  const projView = () => S.view === '3d' || S.view === 'front' || S.view === 'back' || S.view === 'left' || S.view === 'right' || String(S.view).startsWith('sec:');
  const view2or3 = () => S.view === 'plan' || S.view === '3d';
  function mmPerPx(p) { const [, h] = size(); if (cam === ortho) return (2 * V.half / h) / MM; const d = cam.position.distanceTo(new T.Vector3(p[0] * MM, 0, -p[1] * MM)); return (2 * d * Math.tan((persp.fov * Math.PI / 180) / 2) / h) / MM; }
  function toScreen(p) { placeCamera(); const v = new T.Vector3(p[0] * MM, 0, -p[1] * MM).project(cam), [w, h] = size(); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }
  /* điểm đầu đang chờ của mọi lệnh vẽ đoạn thẳng: dùng làm gốc để khóa góc/hiện góc */
  function lineRef() {
    if (S.draft) return S.draft.last; const t = S.tool; if (DKCFG[t]) return dkRef(t);
    if (t === 'grid') return S.gshape === 'line' && S.gp && S.gp.length === 1 ? S.gp[0] : null;
    if (t === 'section') return S.secp || null; if (t === 'sep') return S.sp || null; if (t === 'railing') return S.rp || null; if (t === 'stair') return S.stp || null;
    if (t === 'rooffp') return S.rf && S.rf.mode === 'line' && S.rf.p0 && S.view === 'plan' && !S.rf.fs ? S.rf.p0 : null;
    if (t === 'mline') return S.mlp || null; if (t === 'ref') return S.rfp || null; if (t === 'curtain') return S.cup || null; if (t === 'measure') return S.tk || null;
    if (t === 'move' || t === 'copy') return S.emv ? S.emv.base : null; if (t === 'floor') return S.fp && S.fshape === 'poly' ? S.fp[S.fp.length - 1] : null;
    return null;
  }
  /* góc nhảy 1° + hút từ tính về 0/45/90/135... (giữ nguyên chiều dài); trả về null nếu độ dài ~0 */
  function angRound(dx, dy, raw) {
    const L = Math.hypot(dx, dy); if (L < 1e-6) return null;
    let ad = Math.round(Math.atan2(dy, dx) * 180 / Math.PI); const n45 = Math.round(ad / 45) * 45, lpx = L / mmPerPx(raw), tolD = Math.max(2.5, Math.min(8, Math.atan(20 / Math.max(lpx, 1)) * 180 / Math.PI)); if (Math.abs(ad - n45) <= tolD) ad = n45;
    const a = ad * Math.PI / 180; return [Math.cos(a) * L, Math.sin(a) * L];
  }
  /* điểm gần nhất trên tim tường (thẳng hoặc cong) */
  function nearestOnWall(w, p) {
    const A = w.bulge ? doc.arcInfo(w) : null; if (!A) return MD.nearestOnSeg(p, w.a, w.b); const TP = 2 * Math.PI, nm = (x) => ((x % TP) + TP) % TP, t = nm(Math.atan2(p[1] - A.c[1], p[0] - A.c[0]) - A.a0), f = A.sw > 0 ? t / A.sw : nm(-t) / -A.sw;
    if (f >= 0 && f <= 1 && Math.hypot(p[0] - A.c[0], p[1] - A.c[1]) > 1e-6) return [A.c[0] + A.r * Math.cos(A.a0 + A.sw * f), A.c[1] + A.r * Math.sin(A.a0 + A.sw * f)];
    return MD.dist(p, w.a) <= MD.dist(p, w.b) ? w.a.slice() : w.b.slice();
  }
  function snapPlan(ev, raw) { const r = snapTrack(ev, raw, snapPlanB(ev, raw)); S.trk = r.trk || null; return r; }
  function snapPlanB(ev, raw) { const r = snapPlan0(ev, raw); const sn = doc.mng && doc.mng.snaps; if (!sn) return r; if (sn.off) return { p: raw, kind: 'none' }; if (r.kind === 'end' && !sn.end) return { p: raw, kind: 'none' }; if (r.kind === 'center' && !sn.cen) return { p: raw, kind: 'none' }; if (r.kind === 'line' && !sn.near) return { p: raw, kind: 'none' }; if (r.kind === 'grid' && !sn.grid) return { p: raw, kind: 'none' };
    if (r.kind === 'none' && !ev.altKey && sn.dim && sn.dim.length) { const ref = lineRef() || S.gripRef || null; if (ref) { const mp = mmPerPx(raw), steps = sn.dim.slice().sort((a, b) => a - b), st = steps.find((x) => x >= 6 * mp) || steps[steps.length - 1], dx = r.p[0] - ref[0], dy = r.p[1] - ref[1], L = Math.hypot(dx, dy); if (L > st / 2 && st > 0) { const L2 = Math.round(L / st) * st, k = L2 / L; return { p: [ref[0] + dx * k, ref[1] + dy * k], kind: 'none' }; } } } return r; }
  /* đường dóng (tracking): từ các điểm đã có (đầu mút tường/lưới, điểm đang vẽ) kéo đường ngang/dọc; con trỏ gần đường nào thì bám vào, gần cả hai thì bám vào giao điểm */
  function snapTrack(ev, raw, r) {
    if (ev.altKey || S.snapTrk === false || S.view !== 'plan' || (r.kind !== 'none' && r.kind !== 'grid')) return r;
    const sn = doc.mng && doc.mng.snaps; if (sn && sn.off) return r;
    const tol = 8 * mmPerPx(raw), ex = S.exclude || [], pts = [];
    for (const w of doc.walls) if (!ex.includes(w.id)) pts.push(w.a, w.b);
    for (const g of doc.grids) if (g.kind === 'line') pts.push(g.a, g.b);
    for (const q of doc.refs) if (q.base === S.planLevel) pts.push(q.a, q.b);
    for (const arr of [S.fp, S.sp, S.gp]) if (Array.isArray(arr)) pts.push(...arr);
    if (S.draft) pts.push(S.draft.first, S.draft.last); if (S.rf && S.rf.lines) for (const l of S.rf.lines) pts.push(l.a, l.b);
    const ref = lineRef() || S.gripRef || null; if (ref) pts.push(ref);
    let vx = null, hy = null, vq = null, hq = null, dv = tol, dh = tol; const p = r.p;
    for (const q of pts) { if (!q) continue; const a = Math.abs(q[0] - p[0]), b = Math.abs(q[1] - p[1]); if (a <= dv && b > tol) { dv = a; vx = q[0]; vq = q; } if (b <= dh && a > tol) { dh = b; hy = q[1]; hq = q; } }
    if (vx === null && hy === null) return r;
    const np = [vx !== null ? vx : p[0], hy !== null ? hy : p[1]], trk = [];
    if (vx !== null) trk.push([vq, np]); if (hy !== null) trk.push([hq, np]);
    return { p: np, kind: r.kind === 'grid' ? 'none' : r.kind, trk };
  }
  function snapPlan0(ev, raw) {
    if (ev.altKey) return { p: raw, kind: 'none' };
    const tol = 10 * mmPerPx(raw), ref = lineRef() || S.gripRef || null, ex = S.exclude || [], free = !(S.ortho !== !!ev.shiftKey), g = S.gridMm;
    const segs = doc.walls.filter((w) => !ex.includes(w.id)).concat(doc.grids.filter((g) => g.kind === 'line')).concat(doc.refs.filter((r) => r.base === S.planLevel)), ends = [], cens = []; for (const w of segs) { ends.push(w.a, w.b); if (w.bulge) { const A = doc.arcInfo(w); if (A) cens.push(A.c); } } if (S.draft) ends.push(S.draft.first);
    let p = raw;
    if (ref && !free) {
      const dx = p[0] - ref[0], dy = p[1] - ref[1], horiz = Math.abs(dx) >= Math.abs(dy), dir = horiz ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy) || 1];
      p = horiz ? [p[0], ref[1]] : [ref[0], p[1]]; const tp = (p[0] - ref[0]) * dir[0] + (p[1] - ref[1]) * dir[1];
      if (S.snapWall) {
        let best = null, bd = tol * 1.2;
        for (const q of ends) { const ax = (q[0] - ref[0]) * dir[0] + (q[1] - ref[1]) * dir[1], pp = Math.abs((q[0] - ref[0]) * -dir[1] + (q[1] - ref[1]) * dir[0]); if (ax > tol * 0.3 && pp <= tol && Math.abs(ax - tp) <= bd) { bd = Math.abs(ax - tp); best = [ref[0] + dir[0] * ax, ref[1] + dir[1] * ax]; } }
        if (best) return { p: best, kind: 'end' };
        bd = tol * 1.2;
        for (const w of segs) { const h = MD.rayHitSeg(ref, dir, w.a, w.b); if (h && h.t > tol * 0.3 && Math.abs(h.t - tp) <= bd) { bd = Math.abs(h.t - tp); best = h.p; } }
        if (best) return { p: best, kind: 'line' };
      }
      if (S.snapGrid) { const q = horiz ? [Math.round(p[0] / g) * g, p[1]] : [p[0], Math.round(p[1] / g) * g]; if (MD.dist(q, ref) > 1) return { p: q, kind: 'grid' }; }
      return { p, kind: 'none' };
    }
    if (S.snapWall) {
      let best = null, bd = tol; for (const q of ends) { const d = MD.dist(q, p); if (d <= bd) { bd = d; best = q; } } if (best) return { p: best.slice(), kind: 'end' };
      for (const q of cens) if (MD.dist(q, p) <= tol) return { p: q.slice(), kind: 'center' };
      /* chân đường vuông góc từ điểm gốc xuống tường khác: đoạn đang vẽ/kéo vuông góc 90° với tường đó */
      if (ref) { let pb = null, pd = tol * 1.5; for (const w of segs) { const L = MD.dist(w.a, w.b); if (L < 1) continue; const ux = (w.b[0] - w.a[0]) / L, uy = (w.b[1] - w.a[1]) / L, t = (ref[0] - w.a[0]) * ux + (ref[1] - w.a[1]) * uy; if (t < -1 || t > L + 1) continue; const q = [w.a[0] + ux * t, w.a[1] + uy * t]; if (MD.dist(q, ref) < tol * 0.3) continue; const d = MD.dist(q, p); if (d <= pd) { pd = d; pb = q; } } if (pb) return { p: pb, kind: 'line' }; }
      bd = tol; for (const w of segs) { const q = nearestOnWall(w, p), d = MD.dist(q, p); if (d <= bd) { bd = d; best = q; } } if (best) return { p: best, kind: 'line' };
    }
    if (ref) { const q = angRound(p[0] - ref[0], p[1] - ref[1], raw); if (q) return { p: [ref[0] + q[0], ref[1] + q[1]], kind: 'none' }; }
    if (S.snapGrid) return { p: [Math.round(p[0] / g) * g, Math.round(p[1] / g) * g], kind: 'grid' };
    return { p, kind: 'none' };
  }

  /* ---------- vẽ tường ---------- */
  function startDraft(p) { pushUndo(); S.draft = { first: p, last: p, added: 0 }; S.num = ''; renderAll(); }
  function endDraft() {
    dkReset();
    if (S.rp || S.stp || S.sp || S.np || S.mp || dkBusy() || S.rfp || S.shp || S.cup || S.fhp || S.alr || S.al3 || S.emv || S.tk || S.msr) { S.tk = null; S.msr = null; S.alr = null; S.alh = null; if (S.emv) { S.emv = null; S.curP = null; disposeGroup(mvOv); } if (S.al3 || S.al3h) { S.al3 = null; S.al3h = null; S.al3k = null; clearAl3(); renderAll(); } S.shp = null; S.cup = null; S.fhp = null; S.jp = null; S.mlp = null; S.msp = null; S.mfirst = null; S.mlLast = null; S.rfp = null; S.shp = null; S.cup = null; S.fhp = null; if (S.tool !== 'mgroup') S.gp = null; S.rp = null; S.stp = null; S.sp = null; S.np = null; if (S.mp) { S.mp = null; S.sel = []; rebuild(); renderAll(); } redraw(); }
    if (S.sp) { S.sp = null; ghost(null); hideMarks(); renderAll(); }
    if (mv) { cancelMove(); }
    if (S.dr) { S.dr = null; S.dhover = null; renderAll(); redraw(); }
    if (S.gp) { S.gp = null; S.gripRef = null; ghost(null); hideMarks(); renderAll(); }
    if (S.rg) { S.rg = null; redraw(); }
    if (S.fp) { S.fp = null; S.gripRef = null; hideMarks(); renderAll(); redraw(); }
    if (!S.draft) return; const d = S.draft; S.draft = null; S.num = ''; if (!d.added) S.undo.pop(); // chưa vẽ đoạn nào thì bỏ bước hoàn tác thừa
    ghost(null); hideMarks(); renderAll();
  }
  function addSeg(p) {
    const d = S.draft; if (!d || MD.dist(d.last, p) < 1) return;
    const w = newWall(d.last, p); if (!w) return; d.last = p; d.added++; S.sel = []; rebuild(); renderAll();
  }
  function placeTyped() {
    const d = S.draft, len = parseFloat(String(S.num).replace(',', '.')); if (!d || !(len > 0)) return;
    const c = S.curP || [d.last[0] + 1, d.last[1]], L = MD.dist(d.last, c), u = L > 1e-6 ? [(c[0] - d.last[0]) / L, (c[1] - d.last[1]) / L] : [1, 0];
    S.num = ''; addSeg([d.last[0] + u[0] * len, d.last[1] + u[1] * len]); if (!S.chain) endDraft(); else ghost(d.last, null);
  }

  /* ---------- lớp phủ: dấu bắt điểm, nhãn kích thước ---------- */
  function hideMarks() { $('#snapMark').hidden = true; $('#dimLbl').hidden = true; }
  /* mũi tên kéo ở giữa 6 mặt hộp phạm vi trong 3D: ↔ dọc trục X / Y / Z (đỉnh, đáy) */
  const FACES = [['x0', 0, 0], ['x1', 0, 1], ['y0', 1, 0], ['y1', 1, 1], ['zt', 2, 1], ['zb', 2, 0]];
  const faceC = (sb, k) => { const zb = sb.z0 || 0, c = [(sb.x0 + sb.x1) / 2, (sb.y0 + sb.y1) / 2, zb + sb.h / 2]; if (k === 'x0') c[0] = sb.x0; else if (k === 'x1') c[0] = sb.x1; else if (k === 'y0') c[1] = sb.y0; else if (k === 'y1') c[1] = sb.y1; else if (k === 'zt') c[2] = zb + sb.h; else c[2] = zb; return c; };
  let scgHost = null;
  function updateScopeGrips() {
    const sb = S.scsel && S.tool === 'select' && S.view === '3d' ? doc.scope(S.scsel) : null;
    if (!sb) { if (scgHost) scgHost.hidden = true; return; }
    if (!scgHost) { scgHost = document.createElement('div'); scgHost.id = 'scgrips'; $('#gripA').parentNode.appendChild(scgHost); for (const [k] of FACES) { const b = document.createElement('div'); b.className = 'scg'; b.dataset.face = k; b.title = 'Drag to resize the scope box'; b.innerHTML = '<svg viewBox="0 0 30 16" width="30" height="16"><path d="M1 8L12 1.5V14.5Z" style="fill:#3f66c8;stroke:#fff;stroke-width:1.2px"/><path d="M29 8L18 1.5V14.5Z" style="fill:#3f66c8;stroke:#fff;stroke-width:1.2px"/></svg>'; scgHost.appendChild(b); } scgHost.addEventListener('pointerdown', startScopeFace); }
    scgHost.hidden = false; placeCamera();
    for (const b of scgHost.children) {
      b.style.display = sb.par && b.dataset.face[0] === 'z' ? 'none' : '';
      const k = b.dataset.face, ax = FACES.find((f) => f[0] === k)[1], c = faceC(sb, k), p0 = proj3(c[0], c[1], c[2]), d = [0, 0, 0]; d[ax] = 1000; const p1 = proj3(c[0] + d[0], c[1] + d[1], c[2] + d[2]);
      b.style.left = p0[0] + 'px'; b.style.top = p0[1] + 'px'; b.style.transform = 'rotate(' + (Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) * 180 / Math.PI).toFixed(1) + 'deg)';
    }
  }
  /* mái theo chu vi trong 3D: mũi tên ↕ ở đỉnh mỗi mặt dốc, kéo lên/xuống để chỉnh độ dốc trực tiếp (như Revit); giá trị ghi vào cạnh định nghĩa dốc nên Edit Footprint hiện đúng số đã chỉnh */
  let rgHost = null;
  function roofGripData(f) {
    const F = doc.roofFacets(f); if (!F) return []; const z1 = doc.floorZ(f).z1, out = [];
    for (const fc of F.facets) { const A = fc.pl; if (A.e === undefined) continue; const hs = fc.poly.map((q) => A.h0 + A.t * (A.n[0] * q[0] + A.n[1] * q[1] + A.k)), hm = Math.max(...hs), top = fc.poly.filter((q, i) => hs[i] >= hm - 1); const x = top.reduce((a, q) => a + q[0], 0) / top.length, y = top.reduce((a, q) => a + q[1], 0) / top.length, dist = A.n[0] * x + A.n[1] * y + A.k; if (dist < 1) continue; out.push({ x, y, z: z1 + hm, dist, t: A.t, ei: doc.roofEdgeAt(f, A.e), h0: A.h0 }); }
    return out;
  }
  function updateRoofGrips() {
    const f = S.tool === 'select' && S.view === '3d' && S.esel && S.esel[0] === 'f' ? doc.floor(+S.esel.slice(1)) : null, ok = false && f; /* 3D: chỉ còn 1 điểm kéo ở đỉnh mái (zgripR), không còn tay nắm riêng từng cạnh */
    if (!ok) { if (rgHost) rgHost.hidden = true; return; }
    if (!rgHost) { rgHost = document.createElement('div'); rgHost.id = 'rfgrips'; $('#gripA').parentNode.appendChild(rgHost); rgHost.addEventListener('pointerdown', startRoofGrip); }
    if (S.rfGrab) return; rgHost.hidden = false; placeCamera(); const G = roofGripData(f); while (rgHost.children.length > G.length) rgHost.lastChild.remove(); while (rgHost.children.length < G.length) { const b = document.createElement('div'); b.className = 'rfh'; b.textContent = '⬍'; rgHost.appendChild(b); }
    G.forEach((g, i) => { const b = rgHost.children[i], p = proj3(g.x, g.y, g.z); b.style.left = p[0] + 'px'; b.style.top = p[1] + 'px'; b.dataset.ei = g.ei; b.dataset.sl = Math.round(Math.atan(g.t) * 180 / Math.PI * 10) / 10 + '°'; b.title = 'Drag up/down to change the slope'; });
  }
  function startRoofGrip(e) {
    const b = e.target.closest('.rfh'); if (!b || e.button !== 0) return; const f = doc.floor(+S.esel.slice(1)); if (!f) return; e.stopPropagation(); e.preventDefault();
    const ei = +b.dataset.ei, g = roofGripData(f).find((q) => q.ei === ei); if (!g) return; placeCamera(); const p0 = proj3(g.x, g.y, g.z), p1 = proj3(g.x, g.y, g.z + 1000), pxPerMm = Math.abs(p0[1] - p1[1]) / 1000; if (!(pxPerMm > 0)) return;
    const sy = e.clientY, t0 = g.t; let pushed = false; S.rfGrab = true; b.setPointerCapture(e.pointerId);
    const mvH = (ev) => {
      const dz = -(ev.clientY - sy) / pxPerMm, deg = Math.max(1, Math.min(80, Math.atan(Math.max(0.0175, t0 + dz / g.dist)) * 180 / Math.PI)); if (!pushed && Math.abs(dz) < 20) return;
      if (!pushed) { pushed = true; S.undo.push(snapshot()); S.redo = []; } if (doc.setRoofEdgeSlope(f.id, ei, deg)) { b.dataset.sl = (Math.round(deg * 2) / 2) + '°'; rebuild(); b.style.top = (proj3(g.x, g.y, g.z)[1]) + 'px'; }
    }, upH = () => { b.removeEventListener('pointermove', mvH); b.removeEventListener('pointerup', upH); b.removeEventListener('pointercancel', upH); S.rfGrab = false; if (pushed) changed(); else renderAll(); };
    b.addEventListener('pointermove', mvH); b.addEventListener('pointerup', upH); b.addEventListener('pointercancel', upH);
  }
  function startScopeFace(e) {
    const b = e.target.closest('.scg'); if (!b || e.button !== 0) return; const sb = doc.scope(S.scsel); if (!sb) return; e.stopPropagation(); e.preventDefault();
    const k = b.dataset.face, ax = FACES.find((f) => f[0] === k)[1], c = faceC(sb, k); placeCamera(); const d = [0, 0, 0]; d[ax] = 1000; const p0 = proj3(c[0], c[1], c[2]), p1 = proj3(c[0] + d[0], c[1] + d[1], c[2] + d[2]), dir = [p1[0] - p0[0], p1[1] - p0[1]], L2 = dir[0] * dir[0] + dir[1] * dir[1] || 1;
    const o = { x0: sb.x0, y0: sb.y0, x1: sb.x1, y1: sb.y1, z0: sb.z0 || 0, h: sb.h, inset: sb.inset }, sx = e.clientX, sy = e.clientY; let pushed = false; b.setPointerCapture(e.pointerId);
    const mvH = (ev) => {
      const t = Math.round(((ev.clientX - sx) * dir[0] + (ev.clientY - sy) * dir[1]) / L2 * 1000 / 100) * 100; if (!pushed && t === 0) return; if (!pushed) { pushed = true; S.undo.push(snapshot()); S.redo = []; }
      if (sb.par) { if (k[0] === 'z') return; const d = o.inset + (k === 'x1' || k === 'y1' ? -t : t); if (!doc.setScopeInset(sb.id, d)) return; rebuildScopes(); rebuildLevelPlanes(); redraw(); return; }
      const r = [o.x0, o.y0, o.x1, o.y1]; let ok = true;
      if (k === 'x0') r[0] = o.x0 + t; else if (k === 'x1') r[2] = o.x1 + t; else if (k === 'y0') r[1] = o.y0 + t; else if (k === 'y1') r[3] = o.y1 + t;
      if (k[0] === 'x' || k[0] === 'y') { if (!doc.setScopeRect(sb.id, r)) ok = false; } else if (k === 'zt') ok = doc.setScopeZ(sb.id, o.z0, o.h + t); else ok = doc.setScopeZ(sb.id, o.z0 + t, o.h - t);
      if (ok) { rebuildScopes(); rebuildLevelPlanes(); redraw(); }
    }, upH = () => { b.removeEventListener('pointermove', mvH); b.removeEventListener('pointerup', upH); b.removeEventListener('pointercancel', upH); if (pushed) { changed(); } };
    b.addEventListener('pointermove', mvH); b.addEventListener('pointerup', upH); b.addEventListener('pointercancel', upH);
  }
  function angTxt(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.hypot(dx, dy) < 1) return '';
    const t = Math.abs(Math.atan2(dy, dx) * 180 / Math.PI), h = Math.round(t > 90 ? 180 - t : t), v = 90 - h;
    return '  ∠ ' + h + '° to horizontal · ' + v + '° to vertical';
  }
  function updateOverlay() {
    if (isVec()) { for (const el of document.querySelectorAll('.grip,.zgrip,#scgrips,#rfgrips')) el.hidden = true; return; } /* mặt cắt / sheet: không hiện tay nắm của mô hình 3D */
    updateScopeGrips(); updateRoofGrips();
    updatePlanSvg(); updateDims(); updateTemp(); const mk = $('#snapMark'), lb = $('#dimLbl');
    const one = S.tool === 'select' && S.sel.length === 1 ? doc.wall(S.sel[0]) : null;
    const zT = $('#zgripT'), zB = $('#zgripB'), zw = one && S.view !== 'plan' ? one : null, zs = !zw && S.view === '3d' && S.tool === 'select' && typeof S.esel === 'string' && S.esel[0] === 'g' && !S.sel.length ? doc.shaft(+S.esel.slice(1)) : null, zsh = zs && !zs.floor && zs.pts ? zs : null; zT.hidden = zB.hidden = !(zw || zsh);
    if (zsh) { const zz = doc.shaftZ(zsh), c = doc._centroid(zsh.pts), t = proj3(c[0], c[1], zz.z1), b = proj3(c[0], c[1], zz.z0); zT.style.left = t[0] + 'px'; zT.style.top = t[1] + 'px'; zB.style.left = b[0] + 'px'; zB.style.top = b[1] + 'px'; } zT.classList.toggle('zsh', !!zsh); zB.classList.toggle('zsh', !!zsh);
    if (zw) { const z = doc.wallZ(zw), mx = (zw.a[0] + zw.b[0]) / 2, my = (zw.a[1] + zw.b[1]) / 2, t = proj3(mx, my, z.z1), b = proj3(mx, my, z.z0); zT.style.left = t[0] + 'px'; zT.style.top = (t[1] - 12) + 'px'; zB.style.left = b[0] + 'px'; zB.style.top = (b[1] + 12) + 'px'; }
    { const zR = $('#zgripR'), ef = S.tool === 'select' && S.view !== 'plan' && typeof S.esel === 'string' && S.esel[0] === 'f' && !S.sel.length ? doc.floor(+S.esel.slice(1)) : null; zR.hidden = !ef; /* mũi tên kéo lên/xuống của mái, sàn: chỉ đổi cao độ Z */
      if (ef) { const rp = roofApex(ef), c = rp ? rp.p : doc._centroid(ef.pts), z = doc.floorZv(ef).z1, q = proj3(c[0], c[1], z); zR.style.left = q[0] + 'px'; zR.style.top = Math.max(18, Math.min(size()[1] - 18, q[1] - 16)) + 'px'; } }
    const gone = S.tool === 'select' && S.gsel ? doc.grid(S.gsel) : null, tgt = one || gone; updateBubbles();
    for (const [el, end] of [[gripA, 'a'], [gripB, 'b']]) { el.hidden = !tgt; if (tgt) { const c = proj3(tgt[end][0], tgt[end][1], one ? doc.wallZ(one).z0 : 0); el.style.left = c[0] + 'px'; el.style.top = c[1] + 'px'; } }
    { let ts = $('#trkSvg'); if (!ts) { ts = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ts.id = 'trkSvg'; ts.setAttribute('style', 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'); $('#dimSvg').after(ts); }
      let h = ''; if (S.view === 'plan' && S.tool !== 'select' && S.trk && S.curP) for (const [q, e2] of S.trk) { const A = toScreen(q), B = toScreen(e2), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, ex = dx / L * 24, ey = dy / L * 24; h += '<line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + (B[0] + ex) + '" y2="' + (B[1] + ey) + '" stroke="#16a34a" stroke-width="1" stroke-dasharray="5 4"/><circle cx="' + A[0] + '" cy="' + A[1] + '" r="3" fill="none" stroke="#16a34a"/>'; }
      ts.innerHTML = h; }
    if ((S.tool === 'wall' || S.tool === 'grid') && S.curP && S.snap) { const s = toScreen(S.curP); mk.hidden = false; mk.className = S.snap.kind === 'none' ? 'grid' : S.snap.kind; mk.style.left = s[0] + 'px'; mk.style.top = s[1] + 'px'; } else mk.hidden = true;
    const dkl = dkLabel(), sl = dkl ? null : shapeLabel(); if (dkl && S.curP) { const c = toScreen(S.curP); lb.hidden = false; lb.style.left = (c[0] + 20) + 'px'; lb.style.top = (c[1] + 20) + 'px'; lb.textContent = dkl; } else if (sl) { const c = toScreen(S.curP); lb.hidden = false; lb.style.left = c[0] + 'px'; lb.style.top = (c[1] - 6) + 'px'; lb.textContent = sl; } else if (S.draft && S.curP) { const b = toScreen(S.curP); lb.hidden = false; lb.style.left = (b[0] + 150) + 'px'; lb.style.top = (b[1] + 30) + 'px'; lb.textContent = S.num ? 'Input: ' + S.num + ' mm' : (angTxt(S.draft.last, S.curP).trim() || fmtM(MD.dist(S.draft.last, S.curP))); } else lb.hidden = true;
  }

  /* ---------- chuột / bàn phím trên khung nhìn ---------- */
  let nav = null;
  const camBasis = () => { const e = cam.matrixWorld.elements; return { r: new T.Vector3(e[0], e[1], e[2]), u: new T.Vector3(e[4], e[5], e[6]) }; };
  canvas.addEventListener('contextmenu', (e) => { /* Level trong mặt đứng: Reset / Maximize 3D Extents */
    if (!lvIsElev() || S.tool !== 'select') return; const hq = lvHitAt(e), lv = (hq && doc.level(hq.id)) || pickLevel(e); if (!lv) return;
    const reset = () => commit(() => { doc.resetLevelExt3(lv.id); for (const v of ['front', 'back', 'left', 'right']) doc.setLevelExt2(lv.id, v, null); }), maxi = () => commit(() => { doc.maximizeLevelExt3(lv.id); doc.setLevelExt2(lv.id, S.view, null); });
    showCtx(e.clientX, e.clientY, [{ label: 'Reset to 3D Extents', fn: () => { reset(); renderAll(); } }, { label: 'Maximize 3D Extents', fn: () => { maxi(); renderAll(); } }]);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => { const t = e.target; if (t && t.closest && t.closest('input,textarea,select,[contenteditable="true"]')) return; e.preventDefault(); }, true); // chặn menu chuột phải của trình duyệt trong toàn app (ô nhập liệu vẫn giữ để dán/chép)
  $('#vec').addEventListener('contextmenu', (e) => { e.preventDefault(); const its = []; if (isSheet() && S.vpSel) its.push({ label: 'Remove the viewport from the sheet', hint: 'Del', fn: delSel }, '-'); its.push(...viewItems()); if (anyHidden()) its.push('-', { label: 'Show hidden elements again', fn: () => commit(() => doc.setViewProp(vkey(), { vis: {} })) }); showCtx(e.clientX, e.clientY, its); });
  canvas.addEventListener('pointerdown', (e) => {
    canvas.focus({ preventScroll: true }); const nb = e.button === 1 || e.button === 2 || (e.button === 0 && e.altKey);
    if (nb) { nav = { x: e.clientX, y: e.clientY, moved: false, mode: S.view === '3d' && !(e.button === 1 || e.shiftKey) ? 'orbit' : 'pan', btn: e.button }; canvas.setPointerCapture(e.pointerId); e.preventDefault(); return; }
    if (e.button !== 0) return;
    { const g3 = crop3GripAt(e); if (g3) { startCrop3Drag(g3, e); e.preventDefault(); return; } }
    { const cg = cropGripAt(e); if (cg) { startCropDrag(cg, e); e.preventDefault(); return; } }
    if (S.tool === 'select' && (S.view === 'plan' || S.view === '3d')) {
      const hs = hitScope(e);
      if (hs) { S.scse = S.view === '3d' ? scEdgeHit : -1; S.scsel = hs; S.sel = []; S.esel = null; S.gsel = null; S.dsel = null; S.mgs = null; S.lsel = null; rebuild(); renderAll(); e.preventDefault(); return; }
      if (S.scsel) { S.scsel = null; if (S.view === '3d') S.lsel = null; rebuild(); renderProps(); }
    }
    if (S.tool === 'scope') {
      const raw = groundAt(e); if (!raw) return; S.gripRef = null; const sn = snapPlan(e, raw);
      if (!S.scp) { S.scp = sn.p; redraw(); return; }
      const a = S.scp; S.scp = null; let ns = null; commit(() => { ns = doc.addScope(a, sn.p); }); if (!ns) return toast('Scope box too small (minimum 200 mm).', 'err');
      toast('Created ' + ns.name + '. Esc to finish; assign the box to a view in Properties ▸ Extents ▸ Scope Box.', 'ok'); return;
    }
    if ((S.tool === 'move' || S.tool === 'copy') && S.esel && S.view === '3d') {
      if (!S.emv) { const b = moveBaseAt(e); if (!b) return; S.mvY = b.h; S.emv = { base: b.p }; S.curP = b.p; drawMvLine(); toast('Click the destination point (Shift: lock axis · Esc: cancel).'); return; }
      let q = planeAt(e, S.mvY || 0); if (!q) return; let d = [q[0] - S.emv.base[0], q[1] - S.emv.base[1]]; if (e.shiftKey) d = Math.abs(d[0]) >= Math.abs(d[1]) ? [d[0], 0] : [0, d[1]];
      const cp = S.tool === 'copy'; S.emv = null; S.curP = null; disposeGroup(mvOv); moveElemUI(S.esel, d, cp); return;
    }
    if ((S.tool === 'move' || S.tool === 'copy') && S.esel && S.view === 'plan') {
      const raw = groundAt(e); if (!raw) return; S.gripRef = S.emv ? S.emv.base : null; const sn = snapPlan(e, raw);
      if (!S.emv) { S.emv = { base: sn.p }; redraw(); return; }
      const d = [sn.p[0] - S.emv.base[0], sn.p[1] - S.emv.base[1]], cp = S.tool === 'copy'; S.emv = null; moveElemUI(S.esel, d, cp); return;
    }
    if (S.tool === 'section') {
      const raw = groundAt(e); if (!raw) return; S.gripRef = S.secp || null; const sn = snapPlan(e, raw);
      if (!S.secp) { S.secp = sn.p; redraw(); return; }
      const a = S.secp; S.secp = null; if (MD.dist(a, sn.p) < 200) { redraw(); return toast('The cut line is too short.', 'err'); }
      let ns; commit(() => { ns = doc.addSection(a, sn.p); }); toast('Created ' + ns.name + '. Esc to finish; open the section by selecting it in the Project Browser.', 'ok'); return;
    }
    if (S.tool === 'level') {
      if (S.view === 'plan' || S.view === '3d') return toast('Draw level elevations in Elevation (Front / Right / Rear / Left).', 'err');
      const lvOpt = () => (S.lvMk === false ? { plan: false } : { floor: S.lvFp !== false, ceil: S.lvCp !== false });
      let z = levelZ(e); if (z === null) return;
      if (S.lvMode === 'pick') { const ref = pickLevel(e); if (!ref) return toast('Pick Lines: click an existing level line.', 'err'); const off = Math.abs(+S.lvOff || 0); if (!off) return toast('Pick Lines: enter an Offset (mm) first.', 'err'); const zc = zAt(e, 0, 0); z = ref.elev + (zc !== null && zc < ref.elev ? -off : off); }
      const ex = doc.levels.find((l) => Math.abs(l.elev - z) < 1);
      if (ex) return toast('Already has an elevation ' + z + ' mm (' + ex.name + ').', 'err');
      let nl; commit(() => { nl = doc.addLevel(z, null, lvOpt()); }); S.lnum = ''; S.lsel = null; renderAll(); toast('Created ' + nl.name + ' at +' + (z / 1000).toFixed(3) + ' m', 'ok'); return;
    }
    if (S.tool === 'door' || S.tool === 'window') {
      S.og = S.view === 'plan' ? (wallUnder(e) || S.og) : wallUnder(e); if (!S.og) return toast('Hover over a wall and click to place ' + (S.tool === 'door' ? 'door' : 'window') + '.', 'err');
      const k = S.tool, og = S.og; pushUndo(); const o = S.ofam ? doc.addFamOpening(S.ofam.fam, S.ofam.ftype, og.w.id, og.t, { hand: S.ohand || 1, swing: og.swing }) : doc.addOpening(k, og.w.id, og.t, Object.assign({ hand: S.ohand || 1, swing: og.swing }, S.odef[k], doc.typeProps(k, S.otype[k]), S.owallop && k === 'window' ? { open: true, sill: 0 } : {})); if (!o) { S.undo.pop(); return toast('Not enough room on the wall or overlaps another door.', 'err'); } changed(); return;
    }
    if (S.tool === 'comp' || S.tool === 't3d') {
      if (S.view !== 'plan') return toast('Place in Plan.', 'err'); const raw = groundAt(e); if (!raw) return; const sn = snapPlan(e, raw);
      commit(() => { if (S.tool === 'comp') { if (S.cmp.kind === 'fam') doc.addFamComp(S.cmp.fam, S.cmp.ftype, sn.p, { base: S.planLevel, rot: S.cmp.rot }); else doc.addComp(S.cmp.kind, sn.p, { base: S.planLevel, rot: S.cmp.rot }); } else doc.addText3d(sn.p, S.t3.text, { base: S.planLevel, size: S.t3.size, thick: S.t3.thick }); }); return;
    }
    if (S.tool === 'wjoin') { wjoinTool(e); return; }
    if (S.tool === 'joingeo' || S.tool === 'unjoingeo' || S.tool === 'jswitch') { joinTool(e); return; }
    if (S.tool === 'cgrid' || S.tool === 'cmull') {
      if (S.view !== 'plan') return toast('Work in Plan.', 'err'); const key = hit2d(e), raw = groundAt(e); if (!key || key[0] !== 'v' || !raw) return toast('Click a curtain wall.', 'err');
      const t = doc.curtain(+key.slice(1)), L = MD.dist(t.a, t.b), s = ((raw[0] - t.a[0]) * (t.b[0] - t.a[0]) + (raw[1] - t.a[1]) * (t.b[1] - t.a[1])) / L; let ok = false;
      commit(() => { ok = S.tool === 'cgrid' ? doc.addCurtainCut(t.id, 'u', s) : doc.toggleCurtainMull(t.id, s); }); if (!ok) toast(S.tool === 'cgrid' ? 'Too close to an existing mullion.' : 'Click near a mullion (within 400 mm).', 'err'); return;
    }
    if (S.tool === 'face' || S.tool === 'dormer') {
      if (S.view === '3d') { const F = fsFace(e); if (!F) return toast(S.tool === 'dormer' ? 'Hover a roof face (it turns green) and click it.' : 'Hover a floor / ceiling / roof face (it turns green) and click it.', 'err'); openStart(S.tool === 'dormer' ? 'dormer' : (S.fkind || 'face'), F.host, F.face); return; }
      if (S.view !== 'plan') return toast('Pick the face in 3D or Plan.', 'err'); const raw = groundAt(e); if (!raw) return; const sn = snapPlan(e, raw);
      { const r = planFaceAt(raw); if (!r || (S.tool === 'dormer' && r.host.sub !== 'roof')) return toast(S.tool === 'dormer' ? 'Hover a roof face (it turns green) and click it.' : 'Hover a floor / ceiling / roof face (it turns green) and click it.', 'err'); S.fsHp = null; openStart(S.tool === 'dormer' ? 'dormer' : (S.fkind || 'face'), r.host, r.face); return; }
      return;
    }
    if (S.tool === 'mgroup') {
      if (S.view !== 'plan') return toast('Select an object in Plan.', 'err'); const wu = wallUnder(e), key = hit2d(e) || (wu ? 'w' + wu.w.id : null); if (!key) return;
      if (doc.mgroupOf(key)) return toast('The object already belongs to a group.', 'err'); S.gp = S.gp || []; S.gp = S.gp.includes(key) ? S.gp.filter((x) => x !== key) : S.gp.concat(key); redraw(); renderAll(); return;
    }
    if (S.tool === 'shaft' || S.tool === 'curtain') {
      if (S.view !== 'plan') return toast('Draw in Plan.', 'err'); const raw = groundAt(e); if (!raw) return; const sn = snapPlan(e, raw), key = S.tool === 'shaft' ? 'shp' : 'cup';
      if (S.tool === 'shaft' && (S.shm === 'polygon' || S.shm === 'circle' || S.shm === 'ellipse')) {
        if (!S.shp) S.shpts = []; S.shpts = S.shpts || []; const need = S.shm === 'ellipse' ? 3 : 2; S.shpts.push(sn.p.slice()); S.shp = S.shpts[0]; if (S.shpts.length < need) { redraw(); return; }
        const sh = shapePoints(S.shm, S.shpts.slice(0, need - 1), sn.p); S.shpts = []; S.shp = null; let ok2 = false;
        if (sh && sh.points.length > 2) commit(() => { ok2 = !!doc.addShaft(sh.points, { base: S.planLevel, top: S.planLevel, name: S.shname }); }); if (!ok2) toast('Too small.', 'err'); redraw(); return;
      }
      if (!S[key]) { S[key] = sn.p; redraw(); return; } const a0 = S[key]; S[key] = null; let ok = false;
      commit(() => { ok = S.tool === 'shaft' ? !!doc.addShaft([a0, [sn.p[0], a0[1]], sn.p, [a0[0], sn.p[1]]], { base: S.planLevel, top: S.planLevel, name: S.shname }) : !!doc.addCurtain(a0, sn.p, { base: S.planLevel }); }); if (!ok) toast('Too small.', 'err'); return;
    }
    if (DKCFG[S.tool]) { dkClick(S.tool, e); return; }
    if (S.tool === 'align') {
      if (S.view === '3d') {
        const f = faceAt(e); if (!f) return toast('Hover over a face (wall, floor, column...) and click.', 'err'); if (S.al3 && Math.abs(f.n[0] * S.al3.n[0] + f.n[1] * S.al3.n[1] + f.n[2] * S.al3.n[2]) < 0.9995) return toast('Pick a face parallel to the reference face.', 'err');
        if (!S.al3) { S.al3 = f; drawAl3(); toast('Reference face selected. Click the face to move so that it is coplanar.'); return; }
        const ref = al3Desc(S.al3); let res = null; commit(() => { res = doc.align3(ref, al3Desc(f)); }); if (!S.alMulti) S.al3 = null; S.al3h = null; al3Cache = null; drawAl3();
        if (!res.ok) toast({ par: 'The two faces must be parallel.', fit: 'Cannot move: the wall would shrink or the door no longer fits.', slope: 'Sloped faces are not supported.', type: 'This element type cannot be aligned by face yet.', mid: 'Only the top/bottom face of a wall or column can be aligned.', neg: 'Cannot move: the element would have zero or negative height.', none: 'Could not align.' }[res.err] || 'Could not align.', 'err'); return;
      }
      if (!view2or3()) return toast('Use this tool in Plan.', 'err'); { const lk = lockAt(e); if (lk) { commit(() => { doc.removeAlignLock(lk.tgt); }); toast('Alignment unlocked.'); return; } } const c = alignPick(e); if (!c) return toast('Hover close to a line (wall face, grid, floor edge, column edge...) and click. Tab: switch to another line.', 'err');
      if (!S.alr) { S.alr = c; S.alh = null; redraw(); toast('Reference line selected. Click the line to move so that it coincides.'); return; }
      let res = null; const ref = S.alr; commit(() => { res = doc.alignApply(ref, c); if (res.ok && S.alLock) doc.addAlignLock(ref, c, S.planLevel, doc.vrZ(S.planLevel), S.alPref || 'face'); }); if (!S.alMulti) S.alr = null; S.alh = null;
      if (!res.ok) toast({ par: 'The two lines must be parallel.', same: 'Select a line of another element.', fit: 'Cannot move: the wall/floor would shrink or the door no longer fits.', none: 'Could not align.' }[res.err] || 'Could not align.', 'err'); redraw(); return;
    }
    if (S.tool === 'offset' || S.tool === 'split' || S.tool === 'trim') {
      if (!view2or3()) return toast('Use this tool in Plan or 3D.', 'err'); const raw = pointAt(e); if (!raw) return; const og = wallUnder(e), w = og && og.w; if (!w) return toast('Hover over a wall and click.', 'err');
      if (S.tool === 'offset') { const L = doc.length(w), side = ((raw[0] - w.a[0]) * -(w.b[1] - w.a[1]) + (raw[1] - w.a[1]) * (w.b[0] - w.a[0])) / L >= 0 ? 1 : -1; commit(() => { doc.offsetWall(w.id, side * S.offd); }); return; }
      if (S.tool === 'split') { let ok = false; commit(() => { ok = !!doc.splitWall(w.id, raw); }); if (!ok) toast('Cannot split here (too close to the end or inside a door).', 'err'); return; }
      if (!S.mp) { S.mp = { id: w.id, p: raw }; S.sel = [w.id]; rebuild(); renderAll(); toast(S.tool === 'align' ? 'Click the wall to align to the wall just selected.' : 'Click the second wall (the side to keep).'); return; }
      const m = S.mp; S.mp = null; S.sel = []; let ok = false; commit(() => { ok = S.tool === 'align' ? doc.alignWall(m.id, w.id) : doc.trimCorner(m.id, m.p, w.id, raw); }); if (!ok) toast(S.tool === 'align' ? 'The two walls must be parallel.' : 'The two walls are parallel or cannot be joined (the door no longer fits).', 'err'); S.pvP = null; return;
    }
    if (MT2.includes(S.tool)) { tool2Click(e); return; }
    if (NOTE_T[S.tool]) {
      if (S.view !== 'plan') return toast('Place annotations in Plan.', 'err'); const raw = groundAt(e); if (!raw) return; const sn = snapPlan(e, raw), [kind, need] = NOTE_T[S.tool];
      if (kind === 'tag' || kind === 'tread' || kind === 'spath') { let key = hit2d(e) || S.hoverE || (S.hoverW ? 'w' + S.hoverW : null); const rq = TAGREQ[S.tool]; if (!key || key[0] === 'w' || rq === 't') { const sa = doc.stairs.find((s) => s.base === S.planLevel && doc.stairGeom(s).steps.some((st) => pinPoly(raw, st.poly))); if (sa && (rq === 't' || !key)) key = 't' + sa.id; } if (!key || key[0] === 'n' || !doc.elemCenter(key) || (rq && key[0] !== rq)) return toast(rq === 'm' ? 'Hover over a room and click.' : rq === 'a' ? 'Hover over an area and click.' : rq === 't' ? 'Hover over a stair and click.' : 'Hover over the object to tag (door, wall, column, floor, room...).', 'err'); const off = mmPerPx(raw) * 36, c0 = doc.elemCenter(key); commit(() => { doc.addNote(kind, { base: S.planLevel, target: key, mode: TAGMODE[S.tool] || '', p: kind === 'tag' ? [raw[0] + off, raw[1] - off] : c0 }); }); return; }
      S.np = (S.np || []).concat([sn.p]);
      if (S.np.length >= need) { const pts = S.np; S.np = null; let n; commit(() => { const ex = S.nvar && S.nvar.tool === S.tool ? S.nvar.props : {}; n = doc.addNote(kind, Object.assign(kind === 'text' || need === 1 ? { base: S.planLevel, p: pts[0] } : { base: S.planLevel, pts, p: pts[0] }, kind === 'insul' ? { w: 100 } : {}, ex)); }); if (kind === 'text' && n) { const id = n.id; setTool('select'); S.esel = 'n' + id; renderAll(); renderProps(); } return; }
      redraw(); return;
    }
    if (POLY_N[S.tool]) {
      if (S.view !== 'plan') return toast('Place annotations in Plan.', 'err'); const raw = groundAt(e); if (!raw) return; const sn = snapPlan(e, raw), kd = POLY_N[S.tool];
      if (S.rg && S.rg.length >= 3) { const s0 = toScreen(S.rg[0]), s1 = toScreen(sn.p); if (Math.hypot(s0[0] - s1[0], s0[1] - s1[1]) < 12) { const pts = S.rg; S.rg = null; commit(() => { doc.addNote(kd, Object.assign({ base: S.planLevel, pts, p: pts[0] }, kd === 'cloud' && window.__bimCurRev ? { rev: window.__bimCurRev() } : {})); }); return; } }
      S.rg = (S.rg || []).concat([sn.p]); redraw(); return;
    }
    if (S.tool === 'ceilplace') {
      if (S.view !== 'plan') return toast('Place the ceiling in a plan view.', 'err'); const raw = groundAt(e); if (!raw) return; const pts = doc.faceAt(S.planLevel, raw, true); if (!pts) return toast('No closed region found: the walls around it must form a closed loop (or use Sketch Ceiling).', 'err'); S.fsub = 'ceiling'; finishFloor(pts); S.rprev = null; redraw(); return;
    }
    if (S.tool === 'room' || S.tool === 'area') {
      if (S.view !== 'plan') return toast('Place in Plan.', 'err'); const raw = groundAt(e); if (!raw) return; let r = null; commit(() => { r = S.tool === 'room' ? doc.addRoomAt(raw, S.planLevel) : doc.addAreaAt(raw, S.planLevel); }); if (!r) toast('No closed region found: check that the walls form a closed loop (or use Room Separator).', 'err'); return;
    }
    if (S.tool === 'railing') {
      if (S.view !== 'plan') return toast('Draw railings in Plan.', 'err'); const raw = groundAt(e); if (!raw) return; const sn = snapPlan(e, raw);
      if (!S.rp) { S.rp = sn.p; redraw(); return; } const a0 = S.rp; let ok = false; commit(() => { ok = !!doc.addRailing(a0, sn.p, Object.assign({ base: S.planLevel }, S.rdef)); }); if (ok) S.rp = sn.p; else toast('Railing segment is too short.', 'err'); return;
    }
    if (S.tool === 'stair') {
      if (S.view !== 'plan') return toast('Draw stairs in Plan.', 'err'); const raw = groundAt(e); if (!raw) return; const sn = snapPlan(e, raw);
      if (!S.stp) { S.stp = sn.p; redraw(); return; } const a0 = S.stp; S.stp = null; let ok = false; commit(() => { ok = !!doc.addStair(a0, sn.p, Object.assign({ base: S.planLevel }, S.sdef)); }); if (!ok) toast('Stair run is too short.', 'err'); return;
    }
    if (S.tool === 'column') { const raw = groundAt(e); if (!raw) return; const sn = snapPlan(e, raw), base = S.view === 'plan' ? S.planLevel : doc.levels[0].id; commit(() => { doc.addColumn(sn.p, Object.assign({}, S.cdef, doc.typeProps('column', S.ctype), { base })); }); return; }
    if (S.tool === 'rooffp') { rfClick(e); return; }
    if (S.tool === 'floor') {
      if (S.view !== 'plan') return toast('Draw floors in Plan.', 'err'); const raw = groundAt(e); if (!raw) return; const sn = snapPlan(e, raw); S.curP = sn.p;
      if (S.fshape === 'rect') { if (!S.fp) { S.fp = [sn.p]; S.gripRef = null; syncTools(); redraw(); return; } const a0 = S.fp[0], b0 = sn.p; S.fp = null; S.gripRef = null; finishFloor([[a0[0], a0[1]], [b0[0], a0[1]], [b0[0], b0[1]], [a0[0], b0[1]]]); return; }
      if (isShp(S.fshape) && S.fshape !== 'rect') { S.fp = S.fp || []; if (S.fp.length + 1 < shpNeed(S.fshape)) { S.fp.push(sn.p); S.gripRef = sn.p; syncTools(); redraw(); return; } const sh = skPoints(S.fshape, S.fp, sn.p); S.fp = null; S.gripRef = null; if (sh && sh.points.length >= 3) finishFloor(sh.points.map((q) => q.slice())); else redraw(); return; }
      const first = S.fp && S.fp[0]; if (S.fp && S.fp.length >= 3) { const s0 = toScreen(first), s1 = toScreen(sn.p); if (Math.hypot(s0[0] - s1[0], s0[1] - s1[1]) < 12) { const pts = S.fp; S.fp = null; S.gripRef = null; finishFloor(pts); return; } }
      S.fp = (S.fp || []).concat([sn.p]); S.gripRef = sn.p; syncTools(); redraw(); return;
    }
    if (S.tool === 'select' && S.view !== 'plan' && S.view !== '3d') { if (S.lsel && e.button === 0) { const hq = lvHitAt(e); if (hq && lvAction(e, hq)) return; } const lv = pickLevel(e); if (lv) { S.esel = null; S.sel = []; S.gsel = null; S.dsel = null; S.lsel = lv.id; rebuild(); renderAll(); startLevelDrag(e, lv); return; } }
    if (S.tool === 'move' || S.tool === 'copy') {
      if (S.view === 'front' || S.view === 'back' || S.view === 'left' || S.view === 'right' || S.view === 'bottom') return toast('Move / copy in Plan or 3D.', 'err');
      if (!hasSelection()) { pickWall(e); if (hasSelection()) syncTools(); return; }
      let raw; if (S.view === '3d' && !mv) { const b = moveBaseAt(e); if (!b) return; S.mvY = b.h; raw = b.p; } else raw = moveRaw(e); if (!raw) return;
      if (!mv) { const sn = snapPlan(e, raw); S.curP = sn.p; if (!startMove(sn.p, S.tool === 'copy' || e.ctrlKey || e.metaKey, 'tool')) return toast('Select a wall or grid to move.', 'err'); syncTools(); redraw(); return; }
      updateMove(e); const wasCopy = mv.copy; finishMove(false); if (S.tool === 'move') { setSel([]); } else if (wasCopy) { renderAll(); } return;
    }
    if (S.tool === 'attach') { attachPick(e); return; }
    if (S.tool === 'wallcut') { wcClick(e); return; }
    if (S.tool === 'paste') { const raw = groundAt(e); if (!raw || !S.clip) return; pasteAt(snapPlan(e, raw).p); return; }
    if (S.tool === 'dim') {
      if (S.view !== 'plan') { if (isElev()) elevDimClick(e); return; } const refs = S.dr ? S.dr.refs : [], ang = S.dkind === 'angular', rad = S.dkind === 'radial' || S.dkind === 'diameter'; updateDimHover(e); const h = S.dhover;
      const done = S.dr && ((rad && refs.length >= 1) || S.dr.entire || (ang && refs.length >= 2) || (refs.length >= 2 && (!h || refs.some((r) => sameRef(r, h)))));
      if (!done) {
        if (!h || refs.some((r) => sameRef(r, h))) return; S.curRaw = groundAt(e);
        if (S.dpick === 'wall' && !ang && !rad && h.t === 'w') { const rr = doc.wallDimRefs(h.id, { openings: S.dopen || 'centers', walls: S.dwalls !== false }); const w0 = doc.wall(h.id), L0 = doc.length(w0) || 1; S.dr = { refs: rr, entire: true, n: [(w0.b[0] - w0.a[0]) / L0, (w0.b[1] - w0.a[1]) / L0] }; } else S.dr = { refs: refs.concat([h]) };
        syncTools(); redraw(); return;
      }
      let raw = groundAt(e); if (!raw) return; if (refs.length >= 2 && !ang && !rad) raw = dimAlignSnap(dimOpts(refs, raw), raw); S.dal = null; pushUndo(); const d = doc.addDim(dimOpts(refs, raw));
      S.dr = null; S.dhover = null; if (!d) { S.undo.pop(); toast(rad ? 'Cannot measure: pick a curved wall.' : ang ? 'Cannot measure the angle: the two edges are parallel.' : 'Cannot measure: the edges coincide or the distance is 0.', 'err'); renderAll(); redraw(); return; } changed(); redraw(); return;
    }
    if (S.tool === 'grid') {
      if (S.gshape === 'pick') { placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); const hit = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh), false)[0]; if (!hit) return toast('Click a wall to use its centerline as a grid.', 'err'); const w = doc.wall(hit.object.userData.id); commit(() => doc.addGrid({ a: w.a, b: w.b })); return; }
      const raw = groundAt(e); if (!raw) return toast('Draw grid in "Plan" or "3D".', 'err');
      S.gripRef = S.gshape === 'line' && S.gp && S.gp.length === 1 ? S.gp[0] : null; const sn = snapPlan(e, raw), need = S.gshape === 'arc' ? 3 : 2; S.curP = sn.p; S.snap = sn; S.gp = S.gp || [];
      if (S.gp.length + 1 >= need) { const pts = S.gp.concat([sn.p]); S.gp = null; S.gripRef = null; ghost(null); commit(() => { doc.addGrid(need === 3 ? { kind: 'arc', a: pts[0], b: pts[1], c: pts[2] } : { a: pts[0], b: pts[1] }); }); }
      else { S.gp.push(sn.p); previewGrid(); syncTools(); }
      redraw(); return;
    }
    if (S.tool === 'wall') {
      const raw = groundAt(e); if (!raw) return toast('Draw wall in "Plan" or "3D" (cannot be drawn in elevation).', 'err');
      if (S.shape !== 'line') {
        const sn = snapPlan(e, raw), need = shpNeed(S.shape); S.curP = sn.p; S.snap = sn; S.sp = S.sp || [];
        if (S.sp.length + 1 >= need) { const sh = shapePoints(S.shape, S.sp, sn.p); S.sp = null; ghost(null); if (sh) createShape(sh); else renderAll(); }
        else { S.sp.push(sn.p); previewShape(); syncTools(); }
        redraw(); return;
      }
      const sn = snapPlan(e, raw); if (!S.draft) startDraft(sn.p); else { addSeg(sn.p); if (!S.chain) { endDraft(); S.curP = sn.p; return; } }
      S.curP = sn.p; S.snap = sn; if (S.draft) ghost(S.draft.last, S.curP); redraw(); return;
    }
    placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); let hh = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh), false)[0], hitW = hh && hh.object.userData.id !== undefined ? hh.object.userData.id : (!hh && S.tool === 'select' ? planNearWall(e) : null), hitG = hh ? null : hitGrid(e);
    const hitO = S.tool === 'select' ? (S.view === 'plan' ? hit2d(e) : projView() ? (() => { const pk = pickAt(e); return pk && pk.k && 'okctrvxu'.includes(pk.k[0]) ? pk.k : null; })() : null) : null; const hitE0 = hitO && typeof hitO === 'string' && 'kctrvxu'.includes(hitO[0]) ? hitO : null; if (hitE0 && projView()) hitW = null; selBox = { x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY, moved: false, ev: e, hitW, hitG, hitO: hitO && hitO[0] === 'o' ? hitO : null, hitE: hitO && typeof hitO === 'string' && 'kctrvxu'.includes(hitO[0]) && hitO[0] !== 'o' ? hitO : null }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
  });
  /* ---------- quét chọn: trái→phải = chỉ chọn vật nằm trọn trong ô; phải→trái = chọn mọi vật chạm ô ---------- */
  let selBox = null; const sbEl = $('#selBox');
  /* ---------- kéo mọi vật thể đang chọn: ấn giữ + di chuyển tới vị trí cần đặt, nhả chuột để kết thúc (3D và Plan) ---------- */
  let sd = null; const SD_KEYS = 'fctrmankguvlx';
  const sdKeyOk = (k) => !!k && k.length > 1 && SD_KEYS.includes(k[0]) && esOn(k);
  const sdKey = (e) => {
    if (S.view !== 'plan' && S.view !== '3d') return null; const k2 = S.view === 'plan' ? hit2d(e) : null; if (sdKeyOk(k2)) return { key: k2 };
    placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); const h = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh), false)[0]; const k = h && h.object.userData.key;
    return sdKeyOk(k) ? { key: k, pt: h.point.clone() } : null;
  };
  function sdPoint(e) {
    if (S.view === 'plan') return groundAt(e);
    placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); const n = sd.n, nv = new T.Vector3(n[0], n[2], -n[1]), pl = new T.Plane().setFromNormalAndCoplanarPoint(nv, sd.pt), t = new T.Vector3();
    return raycaster.ray.intersectPlane(pl, t) ? [t.x / MM, -t.z / MM] : null;
  }
  /* kéo đỉnh của lỗ mở đang chọn (3D); hình chữ nhật giữ vuông góc */
  let wcg = null;
  function wcGripAt(e) { const k = S.esel; if (S.view !== '3d' || !k || k[0] !== 'h') return null; const c = doc.wcut(+k.slice(1)), W = c && doc.wall(c.wall); if (!W) return null; const f = wcFrame(W), r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; placeCamera(); for (const g of wcArrows(c, W, f)) if (Math.hypot(g.c[0] - mx, g.c[1] - my) < 12) return { c, W, f, side: g.side }; for (let i = 0; i < c.pts.length; i++) { const a = wcScr(W, f, c.pts[i]); if (Math.hypot(a[0] - mx, a[1] - my) < 9) return { c, W, f, i }; } const sp = c.pts.map((q) => wcScr(W, f, q)); let ins = false; for (let i = 0, j = sp.length - 1; i < sp.length; j = i++) if ((sp[i][1] > my) !== (sp[j][1] > my) && mx < (sp[j][0] - sp[i][0]) * (my - sp[i][1]) / (sp[j][1] - sp[i][1]) + sp[i][0]) ins = !ins; if (ins) return { c, W, f, move: true }; return null; }
  canvas.addEventListener('pointerdown', (e) => { if (e.button !== 0 || S.tool !== 'select') return; if (wcDimEdit(e)) { e.stopImmediatePropagation(); e.preventDefault(); return; } const g = wcGripAt(e); if (!g) return; e.stopImmediatePropagation(); e.preventDefault(); pushUndo(); wcg = g; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); }, true);
  canvas.addEventListener('pointermove', (e) => {
    if (!wcg) { const g = wcGripAt(e); if (g) canvas.style.cursor = MOVE_CUR; return; } e.stopImmediatePropagation(); const { c, W, f, i, side } = wcg; placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam);
    const t = wcHit(W, f); if (!t) return;
    if (wcg.move) { const [ux, uz] = wcUV(W, f, t); if (!wcg.p0) { wcg.p0 = [ux, uz]; wcg.o = c.pts.map((p) => p.slice()); } const ts = wcg.o.map((p) => p[0]), vs = wcg.o.map((p) => p[1]); let dt = Math.round((ux - wcg.p0[0]) / 10) * 10, dv = Math.round((uz - wcg.p0[1]) / 10) * 10; dt = Math.max(-Math.min(...ts), Math.min(f.L - Math.max(...ts), dt)); dv = Math.max(-Math.min(...vs), Math.min(f.H - Math.max(...vs), dv)); c.pts.forEach((p, j) => { p[0] = wcg.o[j][0] + dt; p[1] = wcg.o[j][1] + dv; }); changed(); return; }
    const uv = wcUV(W, f, t), q = [Math.max(0, Math.min(f.L, Math.round(uv[0] / 10) * 10)), Math.max(0, Math.min(f.H, Math.round(uv[1] / 10) * 10))], old = side ? null : c.pts[i].slice();
    if (side) { const ax = side === 'L' || side === 'R' ? 0 : 1, ex = c.pts.map((p) => p[ax]), lowSide = side === 'L' || side === 'B', tgt = lowSide ? Math.min(...ex) : Math.max(...ex), oth = lowSide ? Math.max(...ex) : Math.min(...ex), nv = q[ax]; if (Math.abs(nv - oth) >= 20) for (const p of c.pts) if (Math.abs(p[ax] - tgt) < 0.5) p[ax] = nv; changed(); return; }
    if (c.pts.length === 4 && c.pts.every((p, j) => { const n = c.pts[(j + 1) % 4]; return Math.abs(p[0] - n[0]) < 0.5 || Math.abs(p[1] - n[1]) < 0.5; })) { for (const p of c.pts) { if (Math.abs(p[0] - old[0]) < 0.5) p[0] = q[0]; if (Math.abs(p[1] - old[1]) < 0.5) p[1] = q[1]; } } else c.pts[i] = q;
    changed();
  }, true);
  const wcgEnd = (e) => { if (!wcg) return; wcg = null; try { canvas.releasePointerCapture(e.pointerId); } catch (x) { /* */ } renderAll(); };
  canvas.addEventListener('pointerup', wcgEnd, true); canvas.addEventListener('pointercancel', wcgEnd, true);
  canvas.addEventListener('pointerdown', (e) => {
    sd = null; if (e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || S.tool !== 'select' || (S.view !== 'plan' && S.view !== '3d')) return;
    const r = sdKey(e); if (!r) return; let n = [0, 0, 1];
    if (r.key[0] === 'g') { const sh = doc.shaft(+r.key.slice(1)), host = sh && sh.floor ? doc.floor(sh.floor) : null, eff = host ? doc.holeObjs(host).find((o) => o.id === sh.id) : null; if (eff && eff.fn) n = eff.fn; }
    sd = { dsx: dimMulti(), dp0: new Map(doc.dims.map((x) => [x.id, x.p && x.p.slice()])), sigs: doc.dimSigs(), key: r.key, keys: esMulti() || [r.key], snap0: snapshot(), n, pt: r.pt || null, x0: e.clientX, y0: e.clientY, moved: false, p0: null, d: [0, 0] };
    if (S.view === '3d' && !sd.pt) sd = null;
  }, true);
  canvas.addEventListener('pointermove', (e) => {
    if (!sd) return; if (!sd.moved) { if (Math.hypot(e.clientX - sd.x0, e.clientY - sd.y0) < 5) return; sd.moved = true; sd.p0 = sdPoint(e); selBox = null; sbEl.hidden = true; }
    e.stopImmediatePropagation(); const q = sdPoint(e); if (!q || !sd.p0) return; const d = [q[0] - sd.p0[0], q[1] - sd.p0[1]]; sd.d = d;
    restore(sd.snap0); let ok = true; for (const k of sd.keys) ok = elemMoveRun(k, d, false)() && ok; doc.followDims(sd.sigs); for (const id of sd.dsx) { const o = sd.dp0.get(id), x = doc.dim(id); if (o && x) x.p = [o[0] + d[0], o[1] + d[1]]; } sd.ok = ok; rebuild(); renderAll(); redraw();
    const lb = $('#dimLbl'); if (lb) { const r = canvas.getBoundingClientRect(); lb.hidden = false; lb.style.left = (e.clientX - r.left + 14) + 'px'; lb.style.top = (e.clientY - r.top - 10) + 'px'; lb.textContent = fmtM(Math.hypot(d[0], d[1])); }
  }, true);
  const sdEnd = (e) => {
    if (!sd) return; const d = sd; sd = null; const lb = $('#dimLbl'); if (lb) lb.hidden = true; if (!d.moved) return; e.stopImmediatePropagation(); selBox = null; sbEl.hidden = true; try { canvas.releasePointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
    if (!d.ok || Math.hypot(d.d[0], d.d[1]) < 0.5) { restore(d.snap0); if (!d.ok) toast('Cannot place the object there.', 'err'); rebuild(); renderAll(); return; }
    S.undo.push(d.snap0); if (S.undo.length > 80) S.undo.shift(); S.redo = []; if (d.keys.length > 1) { S.es = d.keys.slice(); } S.esel = d.key; changed();
  };
  canvas.addEventListener('pointerup', sdEnd, true); canvas.addEventListener('pointercancel', sdEnd, true);
  function proj3(x, y, z) { const v = new T.Vector3(x * MM, z * MM, -y * MM).project(cam), [w, h] = size(); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }
  function segHitsRect(p, q, r) { // đoạn pq cắt hoặc nằm trong hình chữ nhật r = [x0,y0,x1,y1]
    const inR = (a) => a[0] >= r[0] && a[0] <= r[2] && a[1] >= r[1] && a[1] <= r[3]; if (inR(p) || inR(q)) return true;
    let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1];
    for (const [pp, qq] of [[-dx, p[0] - r[0]], [dx, r[2] - p[0]], [-dy, p[1] - r[1]], [dy, r[3] - p[1]]]) { if (pp === 0) { if (qq < 0) return false; } else { const t = qq / pp; if (pp < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } } }
    return true;
  }
  /* quét chọn cả các vật thể khác tường (sàn, mái, cột, cầu thang…) theo hộp bao chiếu lên màn hình */
  function boxElems(r, window_) {
    placeCamera(); const seen = new Map(), v = new T.Vector3();
    for (const c of wallsGroup.children) { if (!c.isMesh || !c.visible) continue; const k = c.userData.key; if (!k || !(SD_KEYS + 'o').includes(k[0]) || k.length < 2) continue; const g = c.geometry; if (!g.boundingBox) g.computeBoundingBox(); c.updateMatrixWorld(true); const bb = seen.get(k) || { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
      for (let i = 0; i < 8; i++) { v.set(i & 1 ? g.boundingBox.max.x : g.boundingBox.min.x, i & 2 ? g.boundingBox.max.y : g.boundingBox.min.y, i & 4 ? g.boundingBox.max.z : g.boundingBox.min.z).applyMatrix4(c.matrixWorld); const q = proj3(v.x / MM, -v.z / MM, v.y / MM); bb.x0 = Math.min(bb.x0, q[0]); bb.x1 = Math.max(bb.x1, q[0]); bb.y0 = Math.min(bb.y0, q[1]); bb.y1 = Math.max(bb.y1, q[1]); } seen.set(k, bb); }
    const out = []; for (const [k, b] of seen) { const inside = b.x0 >= r[0] && b.x1 <= r[2] && b.y0 >= r[1] && b.y1 <= r[3], touch = b.x1 >= r[0] && b.x0 <= r[2] && b.y1 >= r[1] && b.y0 <= r[3]; if (window_ ? inside : touch) out.push(k); }
    return out;
  }
  function boxSelect(r, window_) {
    placeCamera(); const out = [];
    for (const w of doc.walls.filter(ph)) {
      const poly = doc.wallPolygon(w), zz = doc.wallZ(w), pts = [];
      for (const z of [zz.z0, zz.z1]) for (const c of poly) pts.push(proj3(c[0], c[1], z));
      const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
      if (window_) { if (Math.min(...xs) >= r[0] && Math.max(...xs) <= r[2] && Math.min(...ys) >= r[1] && Math.max(...ys) <= r[3]) out.push(w.id); continue; }
      const E = []; if (poly.length !== 4) { const n = poly.length; for (let i = 0; i < n; i++) E.push([pts[i], pts[(i + 1) % n]], [pts[n + i], pts[n + (i + 1) % n]]); } else for (let i = 0; i < 4; i++) { E.push([pts[i], pts[(i + 1) % 4]], [pts[4 + i], pts[4 + (i + 1) % 4]], [pts[i], pts[4 + i]]); }
      if (E.some(([p, q]) => segHitsRect(p, q, r))) out.push(w.id);
    }
    return out;
  }
  /* ---------- kéo điểm đầu / điểm cuối của tường đang chọn (các tường nối chung điểm đó dời theo) ---------- */
  $('#bubbles').addEventListener('pointerdown', (e) => { const b = e.target.closest('.bub'); if (!b || e.button !== 0 || S.tool !== 'select') return; e.stopPropagation(); e.preventDefault(); selectGrid(+b.dataset.gid); });
  const gripA = $('#gripA'), gripB = $('#gripB'); let gd = null;
  for (const [el, end] of [[gripA, 'a'], [gripB, 'b']]) {
    el.addEventListener('pointerdown', (e) => {
      const isG = !!S.gsel; if (e.button !== 0 || (!isG && S.sel.length !== 1)) return; e.stopPropagation(); e.preventDefault(); el.setPointerCapture(e.pointerId);
      const list = isG ? [[doc.grid(S.gsel), end]] : [[doc.wall(S.sel[0]), end]] /* như Revit: chỉ kéo đầu của tường đang chọn, tường nối cùng tâm giữ nguyên (mối nối tự ngắt) */, w = list[0][0]; gd = { end, id: w.id, moved: false, list, isG, b0: badIdSet(), ax: (() => { const o = w[end === 'a' ? 'b' : 'a'], L = MD.dist(o, w[end]); if (!(L > 1) || w.bulge) return null; const d = [(w[end][0] - o[0]) / L, (w[end][1] - o[1]) / L]; return Math.abs(d[0]) < 0.0087 || Math.abs(d[1]) < 0.0087 ? null : { o: o.slice(), d }; })(), snap: w.bulge ? { a: w.a.slice(), b: w.b.slice(), bulge: w.bulge } : null, arcH: (!isG && w.bulge) ? { L0: doc.length(w), ops: doc.openingsOf(w.id).map((q) => [q, q.t]), cuts: (doc.wcuts || []).filter((c) => c.wall === w.id).map((c) => [c, JSON.stringify(c.pts)]), last: { a: w.a.slice(), b: w.b.slice(), bulge: w.bulge, dL: 0 } } : null, ot: (!isG && !w.bulge && !w.sme && end === 'a') ? { a0: w.a.slice(), u0: (() => { const L0 = MD.dist(w.a, w.b) || 1; return [(w.b[0] - w.a[0]) / L0, (w.b[1] - w.a[1]) / L0]; })(), ops: doc.openingsOf(w.id).map((o) => [o, o.t]), cuts: (doc.wcuts || []).filter((c) => c.wall === w.id).map((c) => [c, JSON.stringify(c.pts)]) } : null }; S.exclude = isG ? [] : list.map((x) => x[0].id); S.gripRef = w[end === 'a' ? 'b' : 'a'].slice(); pushUndo();
    });
    el.addEventListener('pointermove', (e) => {
      if (!gd || gd.end !== end) return; const raw = groundAt(e); if (!raw) return; let sn = snapPlan(e, raw); const other = gd.list[0][0][end === 'a' ? 'b' : 'a'];
      if (gd.ax && !e.altKey) { /* tường chéo: hút con trỏ về trục hiện tại của tường để kéo dài/ngắn thẳng hàng; vẫn bám giao điểm với tường khác trên trục */
        const A = gd.ax, rx = raw[0] - A.o[0], ry = raw[1] - A.o[1], t = rx * A.d[0] + ry * A.d[1], dp = Math.abs(rx * -A.d[1] + ry * A.d[0]), tolA = 16 * mmPerPx(raw);
        if (dp <= tolA) { let q = [A.o[0] + A.d[0] * t, A.o[1] + A.d[1] * t], kind = 'line', bd = tolA; for (const o2 of doc.walls) { if (gd.list.some((x) => x[0] === o2)) continue; for (const pe of [o2.a, o2.b]) { const tt = (pe[0] - A.o[0]) * A.d[0] + (pe[1] - A.o[1]) * A.d[1], pp = Math.abs((pe[0] - A.o[0]) * -A.d[1] + (pe[1] - A.o[1]) * A.d[0]); if (pp <= tolA && Math.abs(tt - t) <= bd) { bd = Math.abs(tt - t); q = [A.o[0] + A.d[0] * tt, A.o[1] + A.d[1] * tt]; kind = 'end'; } } if (kind === 'line') { const h = MD.rayHitSeg(A.o, A.d, o2.a, o2.b); if (h && h.t > 1 && Math.abs(h.t - t) <= bd) { bd = Math.abs(h.t - t); q = h.p; } } } sn = { p: q, kind }; S.axG = A; } else S.axG = null;
      } else S.axG = null;
      if (MD.dist(other, sn.p) < 1) return; let ap = sn.p; if (gd.snap) { const r = doc.arcRetarget(gd.snap, end, sn.p); if (!r) return; ap = r.pt; gd.list[0][0].bulge = r.bulge; } /* tường cong: giữ tâm + bán kính, chỉ đổi độ dài cung */ if (!gd.isG && !gd.snap) { const cl = doc.clampEndpoint(gd.list[0][0].id, end, ap); if (cl.clamped) { ap = cl.p; sn = { p: ap, kind: sn.kind }; toast('Wall cannot be shorter than the door/window/opening on it.', 'err'); } } gd.moved = true; S.gdMv = true; S.curP = ap; for (const [o, en] of gd.list) o[en] = ap.slice(); if (gd.ot) { const dd = (ap[0] - gd.ot.a0[0]) * gd.ot.u0[0] + (ap[1] - gd.ot.a0[1]) * gd.ot.u0[1]; for (const [o, t0] of gd.ot.ops) o.t = t0 - dd; for (const [c, j] of gd.ot.cuts) c.pts = JSON.parse(j).map((q) => [q[0] - dd, q[1]]); } if (gd.arcH) { const w = gd.list[0][0], H = gd.arcH, L1 = doc.length(w), dL = end === 'a' ? L1 - H.L0 : 0; const put = (d) => { for (const [q, t0] of H.ops) q.t = t0 + d; for (const [c, j] of H.cuts) c.pts = JSON.parse(j).map((q) => [q[0] + d, q[1]]); };
        put(dL); const okA = H.ops.every(([q]) => q.t - q.w / 2 >= -0.5 && q.t + q.w / 2 <= L1 + 0.5) && H.cuts.every(([c]) => { const xs = c.pts.map((q) => q[0]); return Math.min(...xs) >= -0.5 && Math.max(...xs) <= L1 + 0.5; });
        if (!okA) { w.a = H.last.a.slice(); w.b = H.last.b.slice(); w.bulge = H.last.bulge; put(H.last.dL); toast('Wall cannot be shorter than the door/window/opening on it.', 'err'); rebuild(); renderProps(); redraw(); return; } H.last = { a: w.a.slice(), b: w.b.slice(), bulge: w.bulge, dL }; } /* tường cong: cửa bám theo chiều dài cung, chặn khi chạm cửa */ /* cửa/cửa sổ giữ nguyên vị trí thật khi kéo đầu a */ S.snap = sn; rebuild(); renderProps(); redraw();
      const lb = $('#dimLbl'), c = proj3(sn.p[0], sn.p[1], gd.isG ? 0 : doc.wallZ(gd.list[0][0]).z0); lb.hidden = false; lb.style.left = c[0] + 'px'; lb.style.top = (c[1] - 6) + 'px'; lb.textContent = fmtM(MD.dist(other, sn.p)); $('#stPos').textContent = 'X: ' + f2(sn.p[0] / 1000) + '  Y: ' + f2(sn.p[1] / 1000);
    });
    const done = (e) => { if (!gd) return; const g = gd; gd = null; S.exclude = null; S.gripRef = null; S.gdMv = false; S.curP = null; S.axG = null; try { el.releasePointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ } $('#dimLbl').hidden = true; if (!g.moved) S.undo.pop(); else { S.redo = []; changed(); (() => { if (!g.isG) { const n = doc.enforceHosted(g.id); if (n) toast('Deleted ' + n + ' door/window/opening that no longer fit.'); } })(), guardOpenings(g.b0); } };
    el.addEventListener('pointerup', done); el.addEventListener('pointercancel', done);
  }
  /* ---------- kéo mũi tên lên/xuống để đổi cao độ đỉnh (▲) hoặc chân (▼) của tường ---------- */
  let zd = null;
  const zPlane = new T.Plane(), zv = new T.Vector3(), zp = new T.Vector3();
  function zAt(e, mx, my) { // cao độ (mm) của tia chuột trên mặt phẳng đứng đi qua giữa tường, quay mặt về phía camera
    placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); cam.getWorldDirection(zv); zv.y = 0; if (zv.lengthSq() < 1e-9) return null; zv.normalize();
    zPlane.setFromNormalAndCoplanarPoint(zv, zp.set(mx * MM, 0, -my * MM)); const hit = new T.Vector3(); return raycaster.ray.intersectPlane(zPlane, hit) ? hit.y / MM : null;
  }
  function wallUnder(e) {
    let p = null;
    if (S.view === 'plan') p = groundAt(e); else { placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); const hit = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh && c.userData.id !== undefined), false)[0]; if (hit) p = [hit.point.x / MM, -hit.point.z / MM]; }
    if (!p) return null; let best = null, bd = 1e9;
    for (const w of doc.walls.filter(ph)) { const q = wallNear(w, p).q, d = MD.dist(p, q), { eL, eR } = doc.edges(w), tol = Math.max(Math.abs(eL), Math.abs(eR)) + 120; if (d < tol && d < bd) { bd = d; best = w; } }
    if (!best) return null; const nr = wallNear(best, p);
    return { w: best, t: nr.t, swing: nr.side };
  }
  function finishFloor(pts, bound) { if (S.fsub === 'area') { commit(() => { doc.addArea(pts, { base: S.planLevel }); }); return; } let f; commit(() => { f = doc.addFloor(pts, Object.assign({ base: S.planLevel, off: S.fdef.off }, doc.typeProps('floor', S.ftype), S.fsub === 'topo' ? { sub: 'topo', thick: 1500, off: 0, color: '#8aa968' } : S.fsub === 'mass' ? { sub: 'mass', thick: 3000, off: 3000, color: '#9ec8e6' } : S.fsub === 'prop' ? { sub: 'prop', thick: 10, off: 0, color: '#d9453f' } : S.fsub === 'ceiling' ? { sub: 'ceiling', thick: (MD.CEIL_TYPES.find((t) => t.id === S.ceilDef.type) || MD.CEIL_TYPES[0]).thick, off: S.ceilDef.off, color: (MD.CEIL_TYPES.find((t) => t.id === S.ceilDef.type) || MD.CEIL_TYPES[0]).color, cty: S.ceilDef.type } : S.fsub === 'roof' ? { sub: 'roof', thick: 150, off: 3000, color: '#b5654a' } : {}, bound ? { bound } : {})); }); if (!f) toast('Invalid floor boundary (needs ≥ 3 points with an area).', 'err'); }

  /* ===== Level trong mặt đứng (kiểu Revit): 2D/3D extents, đầu ký hiệu 2 phía, Elbow, ổ khóa căn hàng ===== */
  const lvIsElev = () => S.view === 'front' || S.view === 'back' || S.view === 'left' || S.view === 'right';
  const lvAx = (v) => (v === 'front' || v === 'back' ? 0 : 1);
  const lvPt = (v, u, z) => (lvAx(v) === 0 ? proj3(u, 0, z) : proj3(0, u, z));
  function lvEnds(l, v) {
    const ax = lvAx(v), rr = doc.levelRect(l.id), e2 = doc.levelExt2(l, v), u0 = e2 ? e2[0] : (ax === 0 ? rr[0] : rr[1]), u1 = e2 ? e2[1] : (ax === 0 ? rr[2] : rr[3]), x0 = lvPt(v, u0, l.elev)[0], x1 = lvPt(v, u1, l.elev)[0];
    return x0 <= x1 ? { uL: u0, uR: u1, xa: x0, xb: x1, is2: !!e2 } : { uL: u1, uR: u0, xa: x1, xb: x0, is2: !!e2 };
  }
  const lvU = (v, z, sx) => { const a = lvPt(v, 0, z)[0], b = lvPt(v, 1000, z)[0]; return Math.abs(b - a) < 1e-9 ? 0 : (sx - a) / (b - a) * 1000; };
  /* các Level có đầu cùng phía trùng nhau (nhóm căn hàng) */
  function lvGroup(l, v, side) { const E = lvEnds(l, v), u = side === 'l' ? E.uL : E.uR; return doc.levels.filter((q) => { const F = lvEnds(q, v); return F.is2 === E.is2 && Math.abs((side === 'l' ? F.uL : F.uR) - u) < 1; }); }
  function levelElevSvg(w) {
    const v = S.view, T = doc.lvType, f1 = (n) => n.toFixed(1), fs = ((S.ann && S.ann.fs) || 12) * (T.ts || 2.5) / 2.5, R = Math.max(6, fs * 0.8); let h = ''; S.lvHit = [];
    const dash = { dashdot: '14 4 2 4', solid: 'none', dash: '10 5' }[T.pat] || '14 4 2 4';
    for (const l of doc.levels) {
      const E = lvEnds(l, v), y = proj3(0, 0, l.elev)[1], sel = S.lsel === l.id, sty = (sel ? '' : (T.col ? 'stroke:' + T.col + ';' : '')) + 'stroke-dasharray:' + dash + ';stroke-width:' + Math.max(1, T.lw * 0.6).toFixed(1);
      const lab = (T.showName ? esc(l.name) : '') + (T.showName && T.showElev ? '  ' : '') + (T.showElev ? (l.elev >= 0 ? '+' : '-') + (Math.abs(l.elev) / 1000).toFixed(3) : '');
      h += '<g class="lv' + (sel ? ' sel' : '') + '"><line style="' + sty + '" x1="' + f1(E.xa) + '" y1="' + f1(y) + '" x2="' + f1(E.xb) + '" y2="' + f1(y) + '"/>';
      for (const sd of ['l', 'r']) {
        if (!doc.levelHead(l, sd) || T.sym === 'none') continue; const dir = sd === 'r' ? 1 : -1, ex = sd === 'r' ? E.xb : E.xa, eb = (l.elb && l.elb[v] && l.elb[v][sd]) || null; let hx = ex, hy = y;
        if (eb) { const u = sd === 'r' ? E.uR : E.uL, p = lvPt(v, u + eb[0], l.elev + eb[1]); hx = p[0]; hy = proj3(0, 0, l.elev + eb[1])[1]; h += '<polyline style="stroke-dasharray:none;' + (!sel && T.col ? 'stroke:' + T.col : '') + '" fill="none" points="' + f1(ex) + ',' + f1(y) + ' ' + f1(ex + dir * 10) + ',' + f1(y) + ' ' + f1(hx - dir * 10) + ',' + f1(hy) + ' ' + f1(hx) + ',' + f1(hy) + '"/>'; }
        { const tw = lab.length * fs * 0.55 + 2 * R + 14; if (!eb) { if (sd === 'r') hx = Math.min(hx, w - tw); else hx = Math.max(hx, tw); } } /* đầu nằm ngoài khung nhìn: bám mép để vẫn thấy tên Level */
        h += '<circle style="stroke-dasharray:none;fill:none;' + (!sel && T.col ? 'stroke:' + T.col : '') + '" cx="' + f1(hx + dir * R) + '" cy="' + f1(hy) + '" r="' + f1(R) + '"/><text style="font-size:' + f1(fs) + 'px" x="' + f1(hx + dir * (2 * R + 4)) + '" y="' + f1(hy + fs * 0.35) + '" text-anchor="' + (sd === 'r' ? 'start' : 'end') + '">' + lab + '</text>';
        if (sel && eb) S.lvHit.push({ k: 'elgrip', side: sd, id: l.id, x: hx, y: hy, r: 7 });
      }
      if (sel) {
        for (const sd of ['l', 'r']) {
          const dir = sd === 'r' ? 1 : -1, ex = sd === 'r' ? E.xb : E.xa, on = doc.levelHead(l, sd), eb = l.elb && l.elb[v] && l.elb[v][sd], grp = lvGroup(l, v, sd), lk = grp.length > 1;
          h += '<circle class="lgrip" cx="' + f1(ex) + '" cy="' + f1(y) + '" r="5" style="fill:#3f66c8;stroke:#fff;stroke-width:1.5;stroke-dasharray:none"/>'; S.lvHit.push({ k: 'grip', side: sd, id: l.id, x: ex, y, r: 8 });
          const yy = y + 20, c = (n) => ex + dir * n;
          h += '<text class="lctl" style="font-size:10px;fill:#3f66c8;stroke:none;stroke-dasharray:none" x="' + f1(c(14)) + '" y="' + f1(yy + 3.5) + '" text-anchor="middle" data-t="dim">' + (E.is2 ? '2D' : '3D') + '</text>'; S.lvHit.push({ k: 'dim', side: sd, id: l.id, x: c(14), y: yy, r: 9 });
          h += '<rect x="' + f1(c(34) - 5) + '" y="' + f1(yy - 5) + '" width="10" height="10" style="fill:#fff;stroke:#3f66c8;stroke-dasharray:none"/>' + (on ? '<path d="M' + f1(c(34) - 3) + ' ' + f1(yy) + 'l2.5 3 4-6" style="fill:none;stroke:#3f66c8;stroke-dasharray:none;stroke-width:1.6"/>' : ''); S.lvHit.push({ k: 'chk', side: sd, id: l.id, x: c(34), y: yy, r: 7 });
          if (on) { h += '<path d="M' + f1(c(52) - 6) + ' ' + f1(yy + 4) + 'l4 0 4 -8 4 0" style="fill:none;stroke:' + (eb ? '#e07000' : '#3f66c8') + ';stroke-dasharray:none;stroke-width:1.5"/>'; S.lvHit.push({ k: 'elb', side: sd, id: l.id, x: c(52), y: yy, r: 8 }); }
          if (lk) { const lx = c(70); h += '<g style="stroke:#3f66c8;stroke-dasharray:none;fill:' + (l.lkOff ? 'none' : '#3f66c8') + '"><rect x="' + f1(lx - 4) + '" y="' + f1(yy - 2) + '" width="8" height="6"/><path style="fill:none;stroke-width:1.4" d="M' + f1(lx - 2.5) + ' ' + f1(yy - 2) + 'v-2.5a2.5 2.5 0 0 1 5 0' + (l.lkOff ? '' : 'v2.5') + '"/></g>'; S.lvHit.push({ k: 'lock', side: sd, id: l.id, x: lx, y: yy, r: 8 }); }
        }
        const gs = [['l', 'L'], ['r', 'R']].map(([sd]) => lvGroup(l, v, sd)); for (const [i, sd] of ['l', 'r'].entries()) { const g = gs[i]; if (g.length > 1 && !l.lkOff) { const xs = g.map((q) => { const F = lvEnds(q, v); return sd === 'l' ? F.xa : F.xb; }), ys = g.map((q) => proj3(0, 0, q.elev)[1]); h += '<line style="stroke:#3f66c8;stroke-dasharray:4 3;stroke-width:1" x1="' + f1(xs[0]) + '" y1="' + f1(Math.min(...ys) - 14) + '" x2="' + f1(xs[0]) + '" y2="' + f1(Math.max(...ys) + 14) + '"/>'; } }
      }
      h += '</g>';
    }
    return h;
  }
  /* bấm vào điều khiển Level đang chọn (grip, 2D/3D, ô đầu ký hiệu, Elbow, ổ khóa) */
  function lvHitAt(e) { if (!S.lvHit || !S.lvHit.length || !lvIsElev()) return null; const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = 1e9; for (const q of S.lvHit) { const d = Math.hypot(q.x - x, q.y - y); if (d <= q.r && d < bd) { bd = d; best = q; } } return best; }
  function lvAction(e, q) {
    const v = S.view, l = doc.level(q.id); if (!l) return false;
    if (q.k === 'dim') { const E = lvEnds(l, v); commit(() => { if (E.is2) doc.setLevelExt2(l.id, v, null); else doc.setLevelExt2(l.id, v, Math.min(E.uL, E.uR), Math.max(E.uL, E.uR)); }); renderAll(); return true; }
    if (q.k === 'chk') { commit(() => doc.setLevelHead(l.id, q.side, !doc.levelHead(l, q.side))); renderAll(); return true; }
    if (q.k === 'lock') { commit(() => doc.setLevelLock(l.id, !!l.lkOff)); renderAll(); return true; }
    if (q.k === 'elb') { const has = l.elb && l.elb[v] && l.elb[v][q.side]; commit(() => doc.setLevelElbow(l.id, v, q.side, has ? null : [0, 400])); renderAll(); return true; }
    if (q.k === 'grip') { lvGripDrag(e, l, q.side); return true; }
    if (q.k === 'elgrip') { lvElbowDrag(e, l, q.side); return true; }
    return false;
  }
  function lvGripDrag(e, l0, side) {
    const v = S.view, E0 = lvEnds(l0, v), u0 = side === 'l' ? E0.uL : E0.uR, grp = l0.lkOff ? [l0] : lvGroup(l0, v, side), is2 = E0.is2; let pushed = false; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
    const mv = (ev) => {
      const r = canvas.getBoundingClientRect(); placeCamera(); let u = lvU(v, l0.elev, ev.clientX - r.left); const tol = 8 * mmPerPx([0, 0]); let snapped = false;
      for (const q of doc.levels) { if (grp.includes(q)) continue; const F = lvEnds(q, v); for (const c of [F.uL, F.uR]) if (Math.abs(c - u) < tol) { u = c; snapped = true; } }
      if (!snapped) u = Math.round(u / 10) * 10; if (Math.abs(u - u0) < 1 && !pushed) return;
      if (!pushed) { pushed = true; S.undo.push(snapshot()); S.redo = []; }
      const starts = grp.map((q) => lvEnds(q, v)); grp.forEach((q, i) => { const E = starts[i]; if (is2) { const pr = { L: E.uL, R: E.uR }; pr[side.toUpperCase()] = u; doc.setLevelExt2(q.id, v, Math.min(pr.L, pr.R), Math.max(pr.L, pr.R)); } else doc.setLevelExt3(q.id, lvAx(v), (side === 'l') === (E.uL <= E.uR), u); });
      rebuild(); redraw();
    };
    const up = () => { canvas.removeEventListener('pointermove', mv); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); if (pushed) changed(); };
    canvas.addEventListener('pointermove', mv); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }
  function lvElbowDrag(e, l, side) {
    const v = S.view; let pushed = false; const o = l.elb[v][side].slice(), sx = e.clientX, sy = e.clientY; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
    const E = lvEnds(l, v), dirx = (side === 'r') === (E.uL <= E.uR) ? 1 : -1, mm = mmPerPx([0, 0]);
    const mv = (ev) => { if (!pushed && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 3) return; if (!pushed) { pushed = true; S.undo.push(snapshot()); S.redo = []; } const sg = lvPt(v, 1000, 0)[0] - lvPt(v, 0, 0)[0] >= 0 ? 1 : -1; doc.setLevelElbow(l.id, v, side, [Math.round((o[0] + (ev.clientX - sx) * mm * sg) / 10) * 10, Math.round((o[1] - (ev.clientY - sy) * mm) / 10) * 10]); rebuild(); redraw(); };
    const up = () => { canvas.removeEventListener('pointermove', mv); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); if (pushed) changed(); void dirx; };
    canvas.addEventListener('pointermove', mv); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }

  function levelTypeHtml(l) {
    const T = doc.lvType, op = (v, lab, cur) => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + lab + '</option>', el = lvIsElev();
    return psec('Extents / Heads', prow('Head at left end', '<input type="checkbox" data-lh="l"' + (doc.levelHead(l, 'l') ? ' checked' : '') + '>') + prow('Head at right end', '<input type="checkbox" data-lh="r"' + (doc.levelHead(l, 'r') ? ' checked' : '') + '>') + prow('Alignment lock', '<input type="checkbox" data-lh="lk"' + (l.lkOff ? '' : ' checked') + '>') + prow('3D extents', l.e3 ? 'Custom' : 'Default', 'ro'))
      + '<div class="pnew"><button class="btn" data-lvcmd="max3d" title="Maximize 3D Extents: stretch this level\'s 3D extents to the whole model">Maximize 3D Extents</button><button class="btn" data-lvcmd="reset3d" title="Reset to 3D Extents: clear the custom 3D extents and this level\'s 2D extents in every view">Reset to 3D Extents</button>' + (el ? '<button class="btn" data-lvcmd="prop" title="Propagate Extents: copy this level\'s extents, heads and elbows from this view to parallel views">Propagate Extents…</button>' : '') + '</div>'
      + psec('Type Properties (all levels)', prow('Symbol', '<select data-lt="sym">' + op('circle', 'Level Head - Circle', T.sym) + op('none', '<None>', T.sym) + '</select>') + prow('Line Weight', '<input type="number" min="1" max="16" step="1" data-lt="lw" value="' + T.lw + '">') + prow('Line Pattern', '<select data-lt="pat">' + op('dashdot', 'Dash dot', T.pat) + op('solid', 'Solid', T.pat) + op('dash', 'Dash', T.pat) + '</select>') + prow('Color', '<input type="color" data-lt="col" value="' + (T.col || '#7fa6d8') + '">') + prow('Text Size (mm)', '<input type="number" min="1" max="10" step="0.5" data-lt="ts" value="' + T.ts + '">') + prow('Show Elevation', '<input type="checkbox" data-lt="showElev"' + (T.showElev ? ' checked' : '') + '>') + prow('Show Level Name', '<input type="checkbox" data-lt="showName"' + (T.showName ? ' checked' : '') + '>'));
  }
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t || !t.closest || !t.closest('#props')) return;
    if (t.dataset.lt) { const k = t.dataset.lt, val = t.type === 'checkbox' ? t.checked : t.value; let ok = false; commit(() => { ok = doc.setLevelType({ [k]: val }); }); if (!ok) toast('Invalid value.', 'err'); renderAll(); }
    else if (t.dataset.lh && S.lsel) { const k = t.dataset.lh; commit(() => { if (k === 'lk') doc.setLevelLock(S.lsel, t.checked); else doc.setLevelHead(S.lsel, k, t.checked); }); renderAll(); }
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('#props [data-lvcmd]'); if (!b || !S.lsel) return; const l = doc.level(S.lsel); if (!l) return;
    if (b.dataset.lvcmd === 'max3d') { commit(() => { doc.maximizeLevelExt3(l.id); for (const v of ['front', 'back', 'left', 'right']) doc.setLevelExt2(l.id, v, null); }); renderAll(); toast('Maximized 3D extents.', 'ok'); return; }
    if (b.dataset.lvcmd === 'reset3d') { commit(() => { doc.resetLevelExt3(l.id); for (const v of ['front', 'back', 'left', 'right']) doc.setLevelExt2(l.id, v, null); }); renderAll(); toast('Reset to 3D extents.', 'ok'); return; }
    if (b.dataset.lvcmd === 'prop') {
      const from = S.view, par = ['front', 'back', 'left', 'right'].filter((v) => v !== from && lvAx(v) === lvAx(from)); if (!par.length) return toast('No parallel views.', 'err');
      const ids = lvMulti() || [l.id]; askForm('Propagate Datum Extents', par.map((v) => ({ k: v, label: VIEWS[v] || v, type: 'select', options: [['1', 'Yes'], ['0', 'No']], value: '1' })), (r) => { const to = par.filter((v) => r[v] === '1'); let n = 0; commit(() => { n = doc.propagateLevelExt(ids, from, to); }); renderAll(); toast('Propagated to ' + to.length + ' view(s).', 'ok'); });
    }
  });
  function levelZ(e) { const z = zAt(e, 0, 0); return z === null ? null : Math.round(z / 50) * 50; }
  /* kéo thả Level lên/xuống trong mặt đứng: Level là một mặt phẳng, mọi vật thể có chân/đỉnh theo Level sẽ đi theo */
  function startLevelDrag(e, lv) {
    const id = lv.id, y0s = e.clientY; let pushed = false; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
    const mv = (ev) => { if (!pushed && Math.abs(ev.clientY - y0s) < 3) return; const r = canvas.getBoundingClientRect(), y = ev.clientY - r.top; placeCamera(); const a = proj3(0, 0, 0)[1], b = proj3(0, 0, 1000)[1]; if (Math.abs(a - b) < 1e-6) return; let z = Math.round(((a - y) / (a - b) * 1000) / 10) * 10; for (const q of doc.levels) if (q.id !== id && Math.abs(q.elev - z) < 30) return;
      if (!pushed) { pushed = true; S.undo.push(snapshot()); S.redo = []; } if (doc.setLevel(id, { elev: z })) { rebuild(); renderProps(); redraw(); } };
    const up = () => { canvas.removeEventListener('pointermove', mv); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); if (pushed) changed(); };
    canvas.addEventListener('pointermove', mv); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }
  function pickLevel(e) { const r = canvas.getBoundingClientRect(), y = e.clientY - r.top; placeCamera(); return doc.levels.find((l) => Math.abs(proj3(0, 0, l.elev)[1] - y) < 6) || null; }
  function zSnap(v) { let best = Math.round(v / 10) * 10; for (const l of doc.levels) if (Math.abs(l.elev - v) < 80) best = l.elev; return best; }
  for (const [el, which] of [[$('#zgripT'), 'top'], [$('#zgripB'), 'bot']]) {
    el.addEventListener('pointerdown', (e) => {
      const sh = !S.sel.length && typeof S.esel === 'string' && S.esel[0] === 'g' ? doc.shaft(+S.esel.slice(1)) : null;
      if (e.button === 0 && sh && !sh.floor && sh.pts) { e.stopPropagation(); e.preventDefault(); el.setPointerCapture(e.pointerId); const c = doc._centroid(sh.pts), zz = doc.shaftZ(sh), h0 = zAt(e, c[0], c[1]); if (h0 === null) return; zd = { shaft: sh.id, which, mx: c[0], my: c[1], off: h0 - (which === 'top' ? zz.z1 : zz.z0), moved: false }; pushUndo(); return; }
      if (e.button !== 0 || S.sel.length !== 1) return; e.stopPropagation(); e.preventDefault(); el.setPointerCapture(e.pointerId);
      const w = doc.wall(S.sel[0]), mx = (w.a[0] + w.b[0]) / 2, my = (w.a[1] + w.b[1]) / 2, zz = doc.wallZ(w), h0 = zAt(e, mx, my); if (h0 === null) return;
      zd = { id: w.id, which, mx, my, off: h0 - (which === 'top' ? zz.z1 : zz.z0), z1: zz.z1, moved: false }; pushUndo();
    });
    el.addEventListener('pointermove', (e) => {
      if (zd && zd.shaft && zd.which === which) { const sh = doc.shaft(zd.shaft), h = zAt(e, zd.mx, zd.my); if (!sh || h === null) return; const v = zSnap(h - zd.off), zz = doc.shaftZ(sh), bt = which === 'top' ? sh.top : sh.base;
        if (which === 'top') { if (v - zz.z0 < 10) return; sh.topOff = v - doc.level(sh.top).elev; } else { if (zz.z1 - v < 10) return; sh.baseOff = v - doc.level(sh.base).elev; } void bt;
        zd.moved = true; rebuild(); renderProps(); redraw(); const lb = $('#dimLbl'), z2 = doc.shaftZ(sh), c = proj3(zd.mx, zd.my, which === 'top' ? z2.z1 : z2.z0); lb.hidden = false; lb.style.left = c[0] + 'px'; lb.style.top = (c[1] - (which === 'top' ? 40 : -20)) + 'px'; lb.textContent = (which === 'top' ? 'Top ' : 'Base ') + Math.round(which === 'top' ? z2.z1 : z2.z0) + ' mm'; return; }
      if (!zd || zd.which !== which || zd.shaft) return; const w = doc.wall(zd.id), h = zAt(e, zd.mx, zd.my); if (h === null) return; const v = zSnap(h - zd.off), zz = doc.wallZ(w);
      if (which === 'top') { if (v - zz.z0 < 10) return; if (w.top === 'unc') w.h = v - zz.z0; else w.topOff = v - doc.level(w.top).elev; }
      else { if (zd.z1 - v < 10) return; w.baseOff = v - doc.level(w.base).elev; if (w.top === 'unc') w.h = zd.z1 - v; } // kéo chân: giữ nguyên cao độ đỉnh
      zd.moved = true; rebuild(); renderProps(); redraw();
      const lb = $('#dimLbl'), z = doc.wallZ(w), c = proj3(zd.mx, zd.my, which === 'top' ? z.z1 : z.z0); lb.hidden = false; lb.style.left = c[0] + 'px'; lb.style.top = (c[1] - (which === 'top' ? 30 : -6)) + 'px'; lb.textContent = (which === 'top' ? 'Top ' : 'Foot ') + Math.round(which === 'top' ? z.z1 : z.z0) + ' mm · cao ' + Math.round(z.z1 - z.z0) + ' mm';
    });
    const zdone = (e) => { if (!zd) return; const g = zd; zd = null; try { el.releasePointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ } $('#dimLbl').hidden = true; if (!g.moved) S.undo.pop(); else { S.redo = []; changed(); } };
    el.addEventListener('pointerup', zdone); el.addEventListener('pointercancel', zdone);
  }
  /* đỉnh mái: điểm cao nhất (x,y) và độ cao so với mặt trên mép mái. Mái phẳng / sàn: null */
  function roofApex(f) {
    if (!f || f.sub !== 'roof') return null; let hm = 0, cand = [];
    const add = (q, h) => { if (h > hm + 1) { hm = h; cand = [q.slice()]; } else if (h > 1 && Math.abs(h - hm) <= 1) cand.push(q.slice()); };
    if (f.form === 'fp') { const F = doc.roofFacets(f); if (!F || !F.facets) return null; for (const fc of F.facets) for (const q of fc.poly) add(q, doc.roofHeightAt(f, q[0], q[1])); }
    else { const r = doc.roofRise(f); if (!r) return null; for (const q of f.pts) add(q, r(q[0], q[1])); const c = doc._centroid(f.pts); add(c, r(c[0], c[1])); }
    if (!(hm > 1) || !cand.length) return null; let A = cand[0], B = cand[0], d = -1; /* nóc mái: lấy điểm GIỮA đoạn đỉnh (hai đầu xa nhau nhất) */
    for (const p of cand) for (const q of cand) { const e = Math.hypot(p[0] - q[0], p[1] - q[1]); if (e > d) { d = e; A = p; B = q; } }
    return { p: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], hm };
  }
  { const el = $('#zgripR'); let rd = null;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || typeof S.esel !== 'string' || S.esel[0] !== 'f') return; const f = doc.floor(+S.esel.slice(1)); if (!f) return; e.stopPropagation(); e.preventDefault(); el.setPointerCapture(e.pointerId);
      const ap = roofApex(f), c = ap ? ap.p : doc._centroid(f.pts), top = doc.floorZv(f).z1, h0 = zAt(e, c[0], c[1]); if (h0 === null) return;
      /* mái dốc: kéo đỉnh = đổi độ dốc (chân mái cố định ở mặt phẳng Level); sàn/trần/mái phẳng: đổi Base Offset (chỉ Z) */
      rd = { id: f.id, c, top, off0: f.off || 0, d0: h0 - top, moved: false, slope: !!ap, hm0: ap ? ap.hm : 0, base: doc.floorZ(f).z1, sl0: f.edges ? f.edges.map((x) => x.slope) : null, sl: f.slope, ar: f.arrow ? f.arrow.slope : null }; pushUndo();
    });
    el.addEventListener('pointermove', (e) => {
      if (!rd) return; const f = doc.floor(rd.id), h = zAt(e, rd.c[0], rd.c[1]); if (!f || h === null) return; const v = zSnap(h - rd.d0);
      if (rd.slope) { const rise = v - rd.base; if (rise < 50) return; const k = rise / rd.hm0, sc = (d) => Math.max(1, Math.min(80, Math.round(Math.atan(Math.tan(d * Math.PI / 180) * k) * 1800 / Math.PI) / 10));
        if (f.form === 'fp') { f.edges.forEach((ed, i) => { if (ed.def && rd.sl0[i] > 0) ed.slope = sc(rd.sl0[i]); }); if (f.arrow && rd.ar > 0) f.arrow.slope = sc(rd.ar); f.slope = sc(rd.sl || 30); } else f.slope = sc(rd.sl);
        rd.moved = true; rebuild(); renderProps(); redraw(); const lb = $('#dimLbl'), q = proj3(rd.c[0], rd.c[1], doc.floorZv(f).z1); lb.hidden = false; lb.style.left = q[0] + 'px'; lb.style.top = (q[1] - 40) + 'px'; lb.textContent = 'Slope ' + (f.form === 'fp' ? Math.max(...f.edges.filter((x) => x.def).map((x) => x.slope), f.arrow ? f.arrow.slope : 0) : f.slope) + '° · ridge ' + Math.round(doc.floorZv(f).z1) + ' mm'; return; }
      const nf = Math.round(rd.off0 + (v - rd.top)); if (nf === (f.off || 0)) return;
      f.off = nf; rd.moved = true; rebuild(); renderProps(); redraw(); const lb = $('#dimLbl'), q = proj3(rd.c[0], rd.c[1], doc.floorZv(f).z1); lb.hidden = false; lb.style.left = q[0] + 'px'; lb.style.top = (q[1] - 40) + 'px'; lb.textContent = 'Offset ' + nf + ' mm · top ' + Math.round(doc.floorZv(f).z1) + ' mm (Z only)';
    });
    const done = (e) => { if (!rd) return; const g = rd; rd = null; try { el.releasePointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ } $('#dimLbl').hidden = true; if (!g.moved) S.undo.pop(); else { S.redo = []; changed(); } };
    el.addEventListener('pointerup', done); el.addEventListener('pointercancel', done); }
  function boxEnd(e) {
    const b = selBox; selBox = null; sbEl.hidden = true; try { canvas.releasePointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
    if (!b) return false; if (!b.moved) { pickWall(b.ev); return true; }
    const cr = canvas.getBoundingClientRect(), x0 = Math.min(b.x0, b.x1) - cr.left, x1 = Math.max(b.x0, b.x1) - cr.left, y0 = Math.min(b.y0, b.y1) - cr.top, y1 = Math.max(b.y0, b.y1) - cr.top;
    const ids = boxSelect([x0, y0, x1, y1], b.x1 >= b.x0), add = e.ctrlKey || e.metaKey || e.shiftKey;
    const keys = boxElems([x0, y0, x1, y1], b.x1 >= b.x0), prevE = add ? (S.esel && S.es.includes(S.esel) ? S.es.slice() : (S.esel ? [S.esel] : [])) : [];
    const lids = boxLevels([x0, y0, x1, y1], b.x1 >= b.x0), prevL = add ? (lvMulti() || (S.lsel ? [S.lsel] : [])) : [];
    const prevD = add ? dimMulti().concat(S.dsel ? [S.dsel] : []) : [], boxD = S.view === 'plan' && vis('dims') ? doc.dims.filter((d) => dimHere(d)).filter((d) => { const g = doc.dimGeom(d); if (!g || !g.pts || !g.pts.length) return false; const P = g.pts.map((q) => sp2(q.q)), xs = P.map((q) => q[0]), ys = P.map((q) => q[1]), bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys); return b.x1 >= b.x0 ? bx0 >= x0 && bx1 <= x1 && by0 >= y0 && by1 <= y1 : bx1 >= x0 && bx0 <= x1 && by1 >= y0 && by0 <= y1; }).map((d) => d.id) : [];
    setSel(add ? Array.from(new Set(S.sel.concat(ids))) : ids);
    if (lids.length || prevL.length) { S.lsx = Array.from(new Set(prevL.concat(lids))); S.lsel = S.lsx.length ? S.lsx[S.lsx.length - 1] : null; S.scsel = null; rebuild(); renderAll(); }
    if (keys.length || prevE.length) { S.es = Array.from(new Set(prevE.concat(keys))); S.esel = S.es.length ? S.es[S.es.length - 1] : null; rebuild(); renderAll(); }
    { const allD = Array.from(new Set(prevD.concat(boxD))); if (allD.length) { S.dsel = allD.length === 1 && !ids.length && !keys.length && !prevE.length ? allD[0] : null; setDimMulti(allD); renderAll(); } }
    return true;
  }
  /* các đường căn chỉnh gần con trỏ (gần nhất trước); Tab đổi sang đường kế tiếp */
  function alignList(e) {
    const raw = pointAt(e); if (!raw) return []; const tol = mmPerPx(raw) * 9, z = doc.vrZ(S.planLevel), list = [];
    for (const c of doc.alignCands(S.planLevel, z, S.alPref || 'face')) { const dx = c.b[0] - c.a[0], dy = c.b[1] - c.a[1], L2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((raw[0] - c.a[0]) * dx + (raw[1] - c.a[1]) * dy) / L2)), d = Math.hypot(raw[0] - c.a[0] - dx * t, raw[1] - c.a[1] - dy * t); if (d <= tol) list.push({ c, d }); }
    return list.sort((x, y) => x.d - y.d).map((x) => x.c);
  }
  /* ===== Align trong 3D: chọn MẶT (cụm tam giác đồng phẳng liền nhau của một khối) — rê chuột: viền sáng; bấm mặt gốc: tô xanh; rê mặt cần căn: viền xanh; bấm: về cùng mặt phẳng ===== */
  const alOv = new T.Group(); alOv.renderOrder = 40; scene.add(alOv);
  let al3Cache = null;
  function clearAl3() { disposeGroup(alOv); al3Cache = null; }
  function faceAt(e) {
    if (cropOut(e)) return null; placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam);
    const hit = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh && c.visible), false)[0]; if (!hit || hit.faceIndex == null) return null;
    const obj = hit.object, ud = obj.userData || {}, key = ud.key || (ud.id ? 'w' + ud.id : null); if (!key) return null;
    if (al3Cache && al3Cache.obj === obj && al3Cache.tris.has(hit.faceIndex)) return al3Cache.face;
    const geo = obj.geometry, pos = geo.attributes.position, idx = geo.index, nT = idx ? idx.count / 3 : pos.count / 3; obj.updateMatrixWorld(true);
    const V = (k) => new T.Vector3().fromBufferAttribute(pos, k).applyMatrix4(obj.matrixWorld), vi = (t, j) => (idx ? idx.getX(t * 3 + j) : t * 3 + j);
    const info = (t) => { const a = V(vi(t, 0)), b = V(vi(t, 1)), c = V(vi(t, 2)), n = new T.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)); const ar = n.length(); if (ar < 1e-12) return null; n.divideScalar(ar); return { a, b, c, n, d: n.dot(a) }; };
    const h0 = info(hit.faceIndex); if (!h0) return null; const cand = new Map(), q = (v) => Math.round(v.x * 2000) + ',' + Math.round(v.y * 2000) + ',' + Math.round(v.z * 2000), byV = new Map();
    for (let t = 0; t < nT; t++) { const f = info(t); if (!f || f.n.dot(h0.n) < 0.9999 || Math.abs(f.d - h0.d) > 0.0004) continue; cand.set(t, f); for (const v of [f.a, f.b, f.c]) { const k = q(v); if (!byV.has(k)) byV.set(k, []); byV.get(k).push(t); } }
    const comp = new Set([hit.faceIndex]), stack = [hit.faceIndex]; while (stack.length) { const t = stack.pop(), f = cand.get(t); for (const v of [f.a, f.b, f.c]) for (const u of byV.get(q(v)) || []) if (!comp.has(u)) { comp.add(u); stack.push(u); } }
    const ec = new Map(), eKey = (u, v) => { const a = q(u), b = q(v); return a < b ? a + '|' + b : b + '|' + a; };
    for (const t of comp) { const f = cand.get(t); for (const [u, v] of [[f.a, f.b], [f.b, f.c], [f.c, f.a]]) { const k = eKey(u, v), r = ec.get(k); if (r) r.n++; else ec.set(k, { n: 1, u, v }); } }
    const segs = [...ec.values()].filter((r) => r.n === 1).map((r) => [r.u, r.v]), tris = [...comp].map((t) => { const f = cand.get(t); return [f.a, f.b, f.c]; }), toM = (v) => [v.x / MM, -v.z / MM, v.y / MM];
    const face = { key, obj, segs, tris, n: [h0.n.x, -h0.n.z, h0.n.y], p: toM(h0.a) }; face.c = face.n[0] * face.p[0] + face.n[1] * face.p[1] + face.n[2] * face.p[2];
    al3Cache = { obj, tris: comp, face }; return face;
  }
  function drawAl3() {
    disposeGroup(alOv); const add = (f, col, fillOp, lineCol) => {
      if (!f) return; const lp = []; for (const [u, v] of f.segs) lp.push(u.x, u.y, u.z, v.x, v.y, v.z);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); const ln = new T.LineSegments(g, new T.LineBasicMaterial({ color: lineCol || col, depthTest: false, transparent: true })); ln.renderOrder = 42; alOv.add(ln);
      if (fillOp > 0) { const tp = []; for (const [a, b, c] of f.tris) tp.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(tp, 3)); const m = new T.Mesh(g2, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: fillOp, depthTest: false, depthWrite: false, side: T.DoubleSide })); m.renderOrder = 41; alOv.add(m); }
    };
    if (S.al3) add(S.al3, 0x2f6fdf, 0.55, 0x1d4ed8);
    if (S.al3h && !(S.al3 && S.al3h.obj === S.al3.obj && Math.abs(S.al3h.c - S.al3.c) < 1e-6 && S.al3h.n.every((x, i) => Math.abs(x - S.al3.n[i]) < 1e-6))) add(S.al3h, S.al3 ? 0x2f6fdf : 0xffb020, S.al3 ? 0.12 : 0.18, S.al3 ? 0x1d4ed8 : 0xff9500);
    redraw();
  }
  const al3Desc = (f) => ({ key: f.key, n: f.n, p: f.p, c: f.c });
  const alKey = (c) => c.t + c.id + ':' + c.i;
  /* ổ khóa căn chỉnh: vị trí giữa đường bị khóa; bấm vào ổ khóa (khi dùng Align) để mở khóa */
  function lockMarks() { const out = []; for (const l of doc.locks || []) { const ln = doc.lockLines(l); if (ln) out.push({ tgt: ln.tgt, p: [(ln.tgt.a[0] + ln.tgt.b[0]) / 2, (ln.tgt.a[1] + ln.tgt.b[1]) / 2] }); } return out; }
  function lockAt(e) { if (!(doc.locks || []).length) return null; const raw = pointAt(e); if (!raw) return null; const tol = mmPerPx(raw) * 11; return lockMarks().find((m) => Math.hypot(m.p[0] - raw[0], m.p[1] - raw[1]) <= tol) || null; }
  function alignPick(e) { const l = alignList(e); if (!l.length) return null; return l[(S.alTab || 0) % l.length]; }
  canvas.addEventListener('pointermove', (e) => {
    if (S.od && !nav) { updateOd(e); return; }
    if (S.ed && !nav) { updateEd(e); return; }
    if (mv && !nav) { updateMove(e); return; }
    if (S.tool === 'align' && S.view === '3d' && !nav) { let f = faceAt(e); if (f && S.al3 && Math.abs(f.n[0] * S.al3.n[0] + f.n[1] * S.al3.n[1] + f.n[2] * S.al3.n[2]) < 0.9995) f = null; /* chỉ mặt song song với mặt gốc (cùng hướng XY / XZ / YZ) mới sáng */ const k = f ? f.obj.uuid + ':' + f.c.toFixed(3) + f.n.map((x) => x.toFixed(3)).join() : ''; if (k !== S.al3k) { S.al3k = k; S.al3h = f; drawAl3(); } return; }
    if (S.tool === 'align' && view2or3() && !nav) { const l = alignList(e), k = l.length ? alKey(l[0]) : ''; if (k !== S.alK) { S.alK = k; S.alTab = 0; } const h = l.length ? l[(S.alTab || 0) % l.length] : null; if ((h ? alKey(h) : '') !== (S.alh ? alKey(S.alh) : '')) { S.alh = h; redraw(); } }
    if (S.tool === 'paste' && S.clip && !nav) { const raw = groundAt(e); if (raw) { S.curP = snapPlan(e, raw).p; previewPaste(S.curP); } }
    if (selBox && !selBox.moved && Math.hypot(e.clientX - selBox.x0, e.clientY - selBox.y0) >= 5) selBox.moved = true;
    if (selBox && selBox.moved && selBox.hitE && !selBox.hitO && !mv && !S.od && !S.ed && !selBox.noDrag && doc.elemOf(selBox.hitE)) { const b = selBox, key = b.hitE; selBox = null; sbEl.hidden = true; if (startEd(key, b.ev)) { updateEd(e); return; } }
    if (selBox && selBox.moved && selBox.hitO && !mv && !S.od && !selBox.noDrag) { const b = selBox, key = b.hitO; selBox = null; sbEl.hidden = true; if (S.esel !== key) setE(key); startOd(+key.slice(1), b.ev); updateOd(e); return; }
    if (selBox && selBox.moved && (selBox.hitW !== null || selBox.hitG !== null) && !mv && !selBox.noDrag) { // kéo từ trên vật thể → di chuyển (giữ Ctrl: sao chép)
      const b = selBox, ev = b.ev; selBox = null; sbEl.hidden = true;
      if (b.hitW !== null && !S.sel.includes(b.hitW)) setSel([b.hitW]); else if (b.hitG !== null && S.gsel !== b.hitG) selectGrid(b.hitG);
      const rawB = groundAt(ev); if (rawB && startMove(rawB, ev.ctrlKey || ev.metaKey, 'drag')) { updateMove(e); return; }
    }
    if (selBox) {
      selBox.x1 = e.clientX; selBox.y1 = e.clientY; if (!selBox.moved && Math.hypot(selBox.x1 - selBox.x0, selBox.y1 - selBox.y0) < 5) return; selBox.moved = true;
      const cr = canvas.getBoundingClientRect(), wnd = selBox.x1 >= selBox.x0; sbEl.hidden = false; sbEl.className = wnd ? 'win' : 'cross';
      sbEl.style.left = Math.min(selBox.x0, selBox.x1) - cr.left + 'px'; sbEl.style.top = Math.min(selBox.y0, selBox.y1) - cr.top + 'px'; sbEl.style.width = Math.abs(selBox.x1 - selBox.x0) + 'px'; sbEl.style.height = Math.abs(selBox.y1 - selBox.y0) + 'px'; return;
    }
    if (nav) {
      const dx = e.clientX - nav.x, dy = e.clientY - nav.y; if (!nav.moved && Math.hypot(dx, dy) < 4) return; nav.moved = true; nav.x = e.clientX; nav.y = e.clientY;
      const [, h] = size();
      if (nav.mode === 'orbit') { const inv = Math.cos(V.pitch) < 0 ? -1 : 1; /* quay tự do 360°: nhìn từ dưới lên, lật qua đỉnh; khi lộn ngược thì đảo chiều kéo ngang cho tự nhiên */ V.yaw -= dx * 0.006 * inv; V.pitch += dy * 0.006; const TP = Math.PI * 2; V.pitch = ((V.pitch + Math.PI) % TP + TP) % TP - Math.PI; if (Math.abs(Math.cos(V.pitch)) < 0.002) V.pitch += V.pitch >= 0 ? -0.004 : 0.004; }
      else if (S.view === '3d') { const s = 2 * V.dist * Math.tan((persp.fov * Math.PI / 180) / 2) / h, r = [Math.cos(V.yaw), -Math.sin(V.yaw)], f = [-Math.sin(V.yaw), -Math.cos(V.yaw)]; V.tx += -r[0] * dx * s + f[0] * dy * s; V.tz += -r[1] * dx * s + f[1] * dy * s; }
      else { placeCamera(); const b = camBasis(), s = 2 * V.half / h; V.tx += -b.r.x * dx * s + b.u.x * dy * s; V.ty += -b.r.y * dx * s + b.u.y * dy * s; V.tz += -b.r.z * dx * s + b.u.z * dy * s; if (S.view === 'plan') V.ty = 0; }
      redraw(); return;
    }
    if (S.tool === 'dim' && isElev()) { elevDimMove(e); return; }
    if (S.tool === 'dim') { updateDimHover(e); if (S.dr && (S.dr.refs.length >= 2 || ((S.dkind === 'radial' || S.dkind === 'diameter') && S.dr.refs.length >= 1))) { { const raw0 = groundAt(e); const rr = S.dr.refs; S.curRaw = raw0 && rr.length >= 2 && S.dkind !== 'angular' ? dimAlignSnap(dimOpts(rr, raw0), raw0) : (S.dal = null, raw0); } redraw(); } }
    if (S.tool === 'wallcut' && S.wc && S.wc.step === 'draw') { S.wc.cur = S.view === 'plan' ? wcPlanT(e) : wcPoint(e); redraw(); } updateHover(e); if ((S.tool === 'trim' && S.mp) || S.tool === 'split' || S.tool === 'splitg') { S.pvP = pointAt(e); redraw(); knife3d(); }
    if (S.tool === 'level' && S.view !== 'plan' && S.view !== '3d') { S.lghost = levelZ(e); if (S.lvMode === 'pick') { const ref = pickLevel(e), off = Math.abs(+S.lvOff || 0), zc = zAt(e, 0, 0); S.lghost = ref && off ? ref.elev + (zc !== null && zc < ref.elev ? -off : off) : null; } redraw(); }
    if (S.tool === 'door' || S.tool === 'window') { S.og = wallUnder(e); const r = S.og; $('#stSnap').innerHTML = r ? '<b>Wall ' + r.w.id + '</b>' : ''; ghostOpening(); redraw(); }
    if ((S.tool === 'move' || S.tool === 'copy') && S.esel && S.view === '3d' && S.emv && !nav) { let q = planeAt(e, S.mvY || 0); if (q) { if (e.shiftKey) { const dx = q[0] - S.emv.base[0], dy = q[1] - S.emv.base[1]; q = Math.abs(dx) >= Math.abs(dy) ? [q[0], S.emv.base[1]] : [S.emv.base[0], q[1]]; } S.curP = q; drawMvLine(); } }
    if ((S.tool === 'move' || S.tool === 'copy') && S.esel && S.view === 'plan') { const rw = groundAt(e); if (rw) { S.gripRef = S.emv ? S.emv.base : null; const sn = snapPlan(e, rw); S.curP = sn.p; S.snap = sn; redraw(); } }
    if (S.tool === 'scope') { const rw = groundAt(e); if (rw) { S.gripRef = null; const sn = snapPlan(e, rw); S.curP = sn.p; S.snap = sn; redraw(); } }
    if (S.tool === 'select' && S.view === '3d' && !nav) { const g3 = crop3GripAt(e); if (g3) { canvas.style.cursor = g3.e === 'l' || g3.e === 'r' ? 'ew-resize' : 'ns-resize'; S.cr3 = true; } else if (S.cr3) { S.cr3 = false; canvas.style.cursor = 'default'; } }
    if (S.tool === 'select' && S.view === 'plan' && !nav && !S.crd) { const cg = cropGripAt(e); if (cg) { canvas.style.cursor = cg.e === 'l' || cg.e === 'r' ? 'ew-resize' : 'ns-resize'; S.crCur = true; } else if (S.crCur) { S.crCur = false; canvas.style.cursor = 'default'; } }
    if (S.tool === 'section') { const rw = groundAt(e); if (rw) { S.gripRef = S.secp || null; const sn = snapPlan(e, rw); S.curP = sn.p; S.snap = sn; redraw(); } }
    if (S.view === '3d' && S.rf && S.rf.fs && S.tool === 'rooffp') { const q = fsPoint(e); canvas.style.cursor = drawCur() || 'default'; if (q) { S.curP = q; S.curRaw = q; S.snap = null; redraw(); } return; }
    if (S.view === '3d' && (S.tool === 'face' || S.tool === 'dormer') && !S.rf) { fsHover(e); return; }
    if (S.view === 'plan' && (S.tool === 'face' || S.tool === 'dormer') && !S.rf) { const rw = groundAt(e), r = rw && planFaceAt(rw), ok = r && (S.tool !== 'dormer' || r.host.sub === 'roof'); S.fsHp = ok ? r.poly : null; canvas.style.cursor = ok ? 'pointer' : 'default'; redraw(); return; }
    if ((S.tool === 'rooffp' || S.tool === 'column' || S.tool === 'floor' || S.tool === 'stair' || S.tool === 'railing' || S.tool === 'sep' || NOTE_T[S.tool] || POLY_N[S.tool] || ['comp', 't3d', 'mline', 'ref', 'shaft', 'curtain', 'mgroup', 'cgrid', 'cmull', 'face', 'dormer'].includes(S.tool)) && S.view !== 'level') { const rw = groundAt(e); if (rw) { if (S.tool === 'floor') S.gripRef = S.fp && S.fshape === 'poly' ? S.fp[S.fp.length - 1] : null; const sn = S.tool === 'rooffp' ? rfSnap(e, rw) : snapPlan(e, rw); S.curP = sn.p; S.curRaw = rw; S.snap = sn; redraw(); } }
    if ((S.tool === 'room' || S.tool === 'area' || S.tool === 'ceilplace') && S.view === 'plan') { const rw = groundAt(e); const pv = rw ? doc.faceAt(S.planLevel, rw, S.tool !== 'area') : null; if (JSON.stringify(pv) !== JSON.stringify(S.rprev)) { S.rprev = pv; redraw(); } }
    const raw = groundAt(e); if (raw) $('#stPos').textContent = 'X: ' + f2(raw[0] / 1000) + '  Y: ' + f2(raw[1] / 1000);
    if (S.tool === 'grid' && raw) { S.gripRef = S.gshape === 'line' && S.gp && S.gp.length === 1 ? S.gp[0] : null; const sn = snapPlan(e, raw); S.curP = sn.p; S.snap = sn; if (S.gp) previewGrid(); redraw(); }
    if (S.tool === 'wall' && raw) { const sn = snapPlan(e, raw); S.curP = sn.p; S.snap = sn; $('#stSnap').innerHTML = sn.kind === 'end' ? '<b>End point</b>' : sn.kind === 'center' ? '<b>Center</b>' : sn.kind === 'line' ? '<b>Wall body</b>' : sn.kind === 'grid' ? 'Grid' : ''; if (S.draft) ghost(S.draft.last, S.curP); else if (S.sp) previewShape(); redraw(); }
  });
  canvas.addEventListener('pointerup', (e) => { hideEdLab(); if (S.ed) { endEd(e); return; } if (S.od) { endOd(e); return; } if (mv && mv.mode === 'drag') { try { canvas.releasePointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ } finishMove(true); return; } if (selBox) { boxEnd(e); return; } if (!nav) return; const n = nav; nav = null; try { canvas.releasePointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ } if (n.btn === 2 && !n.moved) { openCtx(e); return; } if (n.btn === 2 && !n.moved && (S.draft || S.sp || S.gp || S.dr || mv)) endDraft(); });
  canvas.addEventListener('dblclick', () => { if (S.draft) endDraft(); if (S.tool === 'select' && S.esel && S.esel[0] === 's') setView('sec:' + S.esel.slice(1)); });
  function smPlanPath(w) {
    const { eL, eR } = doc.edges(w), K = doc.smK || 4, f = (q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1), Lp = doc.smPts(w, eL, K).map(sp2), Rp = doc.smPts(w, eR, K).map(sp2), nb = (end) => doc.walls.some((o) => o !== w && o.sm === w.sm && (Math.hypot(o.a[0] - w[end][0], o.a[1] - w[end][1]) < 0.5 || Math.hypot(o.b[0] - w[end][0], o.b[1] - w[end][1]) < 0.5));
    const pl = (A) => 'M' + A.map(f).join('L'); let line = pl(Lp) + pl(Rp); if (!nb('a')) line += 'M' + f(Lp[0]) + 'L' + f(Rp[0]); if (!nb('b')) line += 'M' + f(Lp[K]) + 'L' + f(Rp[K]);
    return { fill: 'M' + Lp.concat(Rp.slice().reverse()).map(f).join('L') + 'Z', line, mark: '' };
  }
  /* tường ellipse trơn: số mốc chia mỗi đoạn theo mức zoom (mỗi mảnh ≲ 5 px) → luôn nhìn như đường cong thật */
  function smTune() {
    let mx = 0; for (const w of doc.walls) if (w.bulge) { if (w.sme) mx = Math.max(mx, w.sme.ra, w.sme.rb); else { const A = doc.arcInfo(w); if (A) mx = Math.max(mx, A.r); } } if (!mx) return;
    const h = size()[1], half = S.view === '3d' ? V.dist * Math.tan((persp.fov * Math.PI / 180) / 2) : V.half, pxm = h / (2 * Math.max(1e-6, half)), k = Math.ceil(4 * (Math.PI * mx / 1000 * pxm / 5) / 90);
    let K = 4; while (K < k && K < 64) K *= 2; if (K !== (doc.smK || 4)) { doc.smK = K; rebuild(); renderAll(); }
  }
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault(); const f = Math.exp(Math.max(-300, Math.min(300, e.deltaY)) * 0.0015); placeCamera();
    if (S.view === '3d') { const g = groundAt(e); V.dist = Math.max(0.5, Math.min(900, V.dist * f)); if (g) { V.tx += (g[0] * MM - V.tx) * (1 - f); V.tz += (-g[1] * MM - V.tz) * (1 - f); } }
    else { setNdc(e); const [w, h] = size(), b = camBasis(), ox = ndc.x * V.half * (w / h), oy = ndc.y * V.half; V.tx += (b.r.x * ox + b.u.x * oy) * (1 - f); V.ty += (b.r.y * ox + b.u.y * oy) * (1 - f); V.tz += (b.r.z * ox + b.u.z * oy) * (1 - f); if (S.view === 'plan') V.ty = 0; V.half = Math.max(0.2, Math.min(600, V.half * f)); }
    redraw(); smTune();
  }, { passive: false });
  function pickWall(e) {
    if (cropOut(e)) return; placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); const hit = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh), false)[0], add = e.ctrlKey || e.metaKey || e.shiftKey;
    const ek = hit2d(e) || pickShaft3d(e) || pickWcut(e) || (hit && hit.object.userData.key);
    if (e.altKey) { const key = ek || (hit && hit.object.userData.id ? 'w' + hit.object.userData.id : null), g = key && doc.mgroupOf(key); if (g) { selectMGroup(g.id); return; } }
    if (ek && add && ek[0] !== 'P') { const base = S.esel && S.es.includes(S.esel) ? S.es : (S.esel ? [S.esel] : []); S.es = base.includes(ek) ? base.filter((x) => x !== ek) : base.concat(ek); S.esel = S.es.length ? S.es[S.es.length - 1] : null; S.mgs = null; S.lsel = null; S.gsel = null; S.dsel = null; rebuild(); renderAll(); return; }
    if (ek) { setE(ek); return; }
    if (!hit) { const gid = hitGrid(e); if (gid) { selectGrid(gid); return; } { const lv3 = pickLevelLine3d(e); if (lv3 && add) { const base = lvMulti() || (S.lsel ? [S.lsel] : []); S.lsx = base.includes(lv3) ? base.filter((x) => x !== lv3) : base.concat(lv3); S.lsel = S.lsx.length ? S.lsx[S.lsx.length - 1] : null; S.scsel = null; S.esel = null; S.sel = []; rebuild(); renderAll(); return; } if (lv3) { S.lsx = []; selectLevel3d(lv3); return; } } if (!add) setSel([]); return; }
    const id = hit.object.userData.id; { const ch = chainIds(id); const pe = add && S.esel && S.es.length ? [S.es.slice(), S.esel] : null; setSel(add ? (S.sel.includes(id) ? S.sel.filter((x) => !ch.includes(x)) : S.sel.concat(ch)) : ch); if (pe) { S.es = pe[0]; S.esel = pe[1]; rebuild(); renderAll(); } }
  }
  const JNAME = { w: 'Wall', c: 'Column', f: 'Floor/Ceiling/Roof' };
  const jname = (k) => (JNAME[k[0]] || k[0]) + ' ' + k.slice(1);
  function pickJoinKey(e) {
    placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); const hits = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh), false);
    for (const h of hits) { const u = h.object.userData; if (u.key && 'cf'.includes(u.key[0])) return u.key; if (u.id && !u.key) return 'w' + u.id; } return null;
  }
  function joinMark(k) { if (k[0] === 'w') { S.esel = null; S.sel = [+k.slice(1)]; } else { S.sel = []; S.esel = k; } rebuild(); renderAll(); }
  /* Wall Joins (kiểu Revit): bấm vào chỗ hai tường gặp nhau ở đầu mút → bảng chọn Butt / Miter / Square off, đổi thứ tự (Previous/Next), Disallow / Allow Join */
  function wjClose() { const x = document.getElementById('wjPanel'); if (x) x.remove(); S.wj = null; }
  function wjoinTool(e) {
    if (S.view !== 'plan') return toast('Wall Joins: use a plan view.', 'err'); const raw = groundAt(e); if (!raw) return; const tol = 28 * mmPerPx(raw); let best = null;
    for (const w of doc.walls.filter(ph)) for (const end of ['a', 'b']) { const c = doc.cornerOther(w, end); if (!c) continue; const d = Math.hypot(w[end][0] - raw[0], w[end][1] - raw[1]); if (d < tol && (!best || d < best.d)) best = { d, id: w.id, end }; }
    if (!best) return toast('Click near a spot where two wall ends meet.', 'err');
    S.sel = [best.id]; S.wj = { id: best.id, end: best.end }; wjPanel(e.clientX, e.clientY); rebuild(); renderAll();
  }
  function wjPanel(x, y) {
    const j = S.wj; if (!j) return; const w = doc.wall(j.id); if (!w) return wjClose(); const ty = doc.wallJoinType(j.id, j.end), kind = ty === 'thru' ? 'butt' : ty, none = ty === 'none';
    let el = document.getElementById('wjPanel'); if (!el) { el = document.createElement('div'); el.id = 'wjPanel'; el.style.cssText = 'position:fixed;z-index:9999;background:#fff;border:1px solid #8a94a6;box-shadow:0 4px 14px rgba(0,0,0,.25);padding:8px 10px;font:12px sans-serif;min-width:230px'; document.body.appendChild(el); el.style.left = Math.min(window.innerWidth - 260, x + 12) + 'px'; el.style.top = Math.min(window.innerHeight - 200, y + 12) + 'px'; }
    const rb = (v, l) => '<label style="display:block;margin:2px 0;' + (none ? 'opacity:.45' : '') + '"><input type="radio" name="wjk" data-wjk="' + v + '"' + (kind === v ? ' checked' : '') + (none ? ' disabled' : '') + '> ' + l + '</label>';
    el.innerHTML = '<div style="font-weight:600;margin-bottom:4px">Wall Joins<span style="float:right;cursor:pointer" data-wjx="1">✕</span></div>' + rb('butt', 'Butt') + rb('mitre', 'Miter') + rb('square', 'Square off')
      + '<div style="margin:5px 0"><button class="btn ghost" data-wjn="prev"' + (kind !== 'butt' ? ' disabled' : '') + '>◀ Previous</button> <button class="btn ghost" data-wjn="next"' + (kind !== 'butt' ? ' disabled' : '') + '>Next ▶</button></div>'
      + '<button class="btn ghost" data-wjn="' + (none ? 'allow' : 'disallow') + '">' + (none ? 'Allow Join' : 'Disallow Join') + '</button>';
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('#wjPanel'); if (!el || !S.wj) return; if (e.target.closest('[data-wjx]')) { wjClose(); return; }
    const j = S.wj, k = e.target.closest('[data-wjk]'), n = e.target.closest('[data-wjn]'), ty = doc.wallJoinType(j.id, j.end); let to = null;
    if (k) to = k.dataset.wjk; else if (n) { const a = n.dataset.wjn; if (a === 'disallow') to = 'none'; else if (a === 'allow') to = 'mitre'; else if (ty === 'butt' || ty === 'thru') to = ty === 'butt' ? 'thru' : 'butt'; }
    if (!to) return; commit(() => doc.setWallJoin(j.id, j.end, to)); rebuild(); renderAll(); wjPanel();
  });
  function joinTool(e) {
    const k = pickJoinKey(e); if (!k) return toast('Click a wall, column or floor/ceiling/roof.', 'err');
    if (!S.jp) {
      if (S.tool === 'unjoingeo') { const js = doc.joinsOf(k); if (!js.length) return toast(jname(k) + ' is not joined to any element.', 'err'); if (js.length === 1) { commit(() => doc.removeJoin(k, js[0].key)); toast('Unjoined ' + jname(k) + ' – ' + jname(js[0].key) + '.', 'ok'); return; } }
      S.jp = k; joinMark(k); toast(S.tool === 'joingeo' ? 'Select the second element to join (the shared volume belongs to the first element).' : S.tool === 'jswitch' ? 'Select an element joined to it to change the order.' : jname(k) + ' joined to several elements – select the element to unjoin.', 'ok'); return;
    }
    const a = S.jp; if (k === a) return; S.jp = null; let ok = false, msg = '';
    commit(() => { if (S.tool === 'joingeo') { ok = !!doc.addJoin(a, k); msg = ok ? 'Joined ' + jname(a) + ' with ' + jname(k) + '.' : 'Cannot join: the two elements must overlap or touch (and not already be joined).'; } else if (S.tool === 'unjoingeo') { ok = doc.removeJoin(a, k); msg = ok ? 'Unjoined.' : 'These two elements are not joined.'; } else { ok = doc.switchJoin(a, k); msg = ok ? 'Join order switched: ' + jname(k) + ' priority.' : 'These two elements are not joined.'; } });
    toast(msg, ok ? 'ok' : 'err'); S.sel = []; S.esel = null; rebuild(); renderAll();
  }
  function joinSec(key) {
    const js = doc.joinsOf(key); if (!js.length) return psec('Join geometry', prow('Status', 'Not joined', 'ro') + '<tr><td colspan="2" class="pv" style="padding:4px 8px;opacity:.7">Use Modify ▸ Join Geometry to join with walls/columns/floors.</td></tr>');
    return psec('Join geometry', js.map((j) => prow(jname(j.key), (j.dominant ? 'Priority' : 'Cut') + ' <button class="btn" data-jact="switch" data-ja="' + key + '" data-jb="' + j.key + '">Change</button> <button class="btn" data-jact="unjoin" data-ja="' + key + '" data-jb="' + j.key + '">Unjoin</button>', 'ro')).join(''));
  }
  /* ---------- menu chuột phải (kiểu Revit) ---------- */
  let ctxEl = null;
  function closeCtx() { if (ctxEl) { ctxEl.remove(); ctxEl = null; } }
  function showCtx(x, y, items) {
    closeCtx(); const el = document.createElement('div'); el.className = 'ctxm';
    const build = (its, host) => { for (const it of its) { if (it === '-') { const d = document.createElement('div'); d.className = 'cs'; host.appendChild(d); continue; }
      const d = document.createElement('div'); d.className = 'ci' + (it.off ? ' off' : '') + (it.sub ? ' hs' : ''); d.innerHTML = '<span class="cl">' + esc(it.label) + '</span>' + (it.hint ? '<span class="ch">' + esc(it.hint) + '</span>' : '') + (it.sub ? '<span class="ca">▸</span>' : '');
      if (it.sub) { const sm = document.createElement('div'); sm.className = 'ctxm sub'; build(it.sub, sm); d.appendChild(sm); } else if (!it.off) d.addEventListener('click', (ev) => { ev.stopPropagation(); closeCtx(); try { it.fn(); } catch (x2) { toast('Error: ' + x2.message, 'err'); } });
      host.appendChild(d); } };
    build(items, el); document.body.appendChild(el); const r = el.getBoundingClientRect(); el.style.left = Math.max(2, Math.min(x, innerWidth - r.width - 4)) + 'px'; el.style.top = Math.max(2, Math.min(y, innerHeight - r.height - 4)) + 'px';
    if (x + r.width * 2 > innerWidth) el.classList.add('flip'); ctxEl = el;
  }
  document.addEventListener('pointerdown', (e) => { if (ctxEl && !e.target.closest('.ctxm')) closeCtx(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ctxEl) { closeCtx(); e.stopPropagation(); } }, true);
  window.addEventListener('blur', closeCtx); window.addEventListener('resize', closeCtx);
  const toolLabel = (t) => { for (const tab of RIB) for (const pn of tab.panels || []) for (const b of pn.btns || []) if (b.tool === t && b.label) return b.label; return ({ wall: 'Wall', door: 'Door', window: 'Window', column: 'Column', floor: 'Floor' })[t] || t; };
  const CAT_OF = { w: 'walls', f: 'floors', c: 'columns', t: 'stairs', r: 'railings', m: 'rooms', a: 'areas', n: 'notes', k: 'comps', g: 'shafts', u: 'unders', v: 'curtains', l: 'mlines', x: 't3d', s: 'sections' };
  const catName = (c) => (CATS.find((q) => q[0] === c) || [c, c])[1];
  function zoomBy(f) { if (isVec()) { fit(); return; } if (S.view === '3d') V.dist = Math.max(0.5, Math.min(900, V.dist * f)); else V.half = Math.max(0.2, Math.min(600, V.half * f)); redraw(); }
  function zoomTo(cx, cy, ext) { if (isVec()) return; V.tx = cx * MM; V.tz = -cy * MM; if (S.view === '3d') V.dist = Math.max(3, ext * MM * 2.4); else { V.half = Math.max(1.5, ext * MM * 0.8); if (S.view === 'plan') V.ty = 0; } redraw(); }
  function zoomSel() { const pts = []; for (const id of S.sel) { const w = doc.wall(id); if (w) pts.push(w.a, w.b); } if (S.esel) { const c = doc.elemCenter(S.esel); if (c) pts.push(c); } if (S.gsel) { const g = doc.grid(S.gsel); if (g) pts.push(g.a, g.b); } if (!pts.length) return fit(); const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); zoomTo((x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0, y1 - y0, 3000)); }
  function hideCat(cat) { const vp = doc.viewProp(vkey()); commit(() => doc.setViewProp(vkey(), { vis: Object.assign({}, vp.vis, { [cat]: false }) })); }
  const anyHidden = () => { const v = doc.viewProp(vkey()).vis; return !!v && Object.values(v).some((x) => x === false); };
  const SIMILAR = { c: 'column', t: 'stair', r: 'railing', k: 'comp', v: 'curtain', x: 't3d', l: 'mline', g: 'shaft', m: 'room', f: 'floor' };
  function createSimilar(key) {
    if (!key) { const w = doc.wall(S.sel[0]); if (!w) return; S.cur = w.grp; setTool('wall'); return; }
    const k = key[0], E = elemOf(key); if (k === 'o') { setTool(E.kind === 'door' ? 'door' : 'window'); if (E.fam) S.ofam = { fam: E.fam, ftype: E.ftype }; return; } const t = SIMILAR[k]; if (!t) return toast('Not supported yet "Create Similar" for this type.', 'err');
    const sub = k === 'f' ? E.sub : null; setTool(t); if (k === 'k') { S.cmp.kind = E.kind; if (E.kind === 'fam') { S.cmp.fam = E.fam; S.cmp.ftype = E.ftype; } } if (sub) S.fsub = sub; renderAll();
  }
  function pickAt(e) {
    if (cropOut(e)) return null; placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); const hit = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh), false)[0], ek = hit2d(e) || (hit && hit.object.userData.key);
    if (ek) return { k: ek }; if (hit && hit.object.userData.id) return { w: hit.object.userData.id }; const gid = hitGrid(e); return gid ? { g: gid } : null;
  }
  const hasSel = () => S.sel.length > 0 || !!S.esel || !!S.gsel;
  function viewItems() {
    const vs = [['plan', 'Plan'], ['3d', '3D'], ['front', 'Front elevation'], ['back', 'Rear elevation'], ['left', 'Left elevation'], ['right', 'Right elevation']];
    return [{ label: 'Zoom out (2×)', fn: () => zoomBy(2) }, { label: 'Zoom in (2×)', fn: () => zoomBy(0.5) }, { label: 'Fit', hint: 'ZF', fn: fit }, '-', { label: 'Switch view', sub: vs.map(([v, l]) => ({ label: l, fn: () => { setView(v); } })) }];
  }
  function emptyItems() {
    const its = [], busy = S.tool !== 'select' || S.draft || S.fp || S.rp || S.stp || S.sp || S.np || S.mp || dkBusy() || S.rfp || S.shp || S.cup || S.fhp || S.gp || S.jp;
    if (busy) { its.push({ label: 'Finish', hint: 'Enter', fn: () => { endDraft(); renderAll(); } }, { label: 'Cancel', hint: 'Esc', fn: () => { endDraft(); setTool('select'); renderAll(); } }, '-'); }
    if (S.lastTool && S.lastTool !== S.tool) its.push({ label: 'Repeat "' + toolLabel(S.lastTool) + '"', fn: () => setTool(S.lastTool) });
    const rec = (S.recent || []).filter((t) => t !== S.lastTool).slice(0, 7); if (rec.length) its.push({ label: 'Recent commands', sub: rec.map((t) => ({ label: toolLabel(t), fn: () => setTool(t) })) });
    if (its.length && its[its.length - 1] !== '-') its.push('-');
    its.push({ label: 'Undo', hint: 'Ctrl+Z', off: !S.undo.length, fn: undo }, { label: 'Redo', hint: 'Ctrl+Y', off: !S.redo.length, fn: redo }, { label: 'Paste', hint: 'Ctrl+V', off: !S.clip, fn: startPaste }, '-');
    its.push(...viewItems(), '-');
    its.push({ label: (S.showGrid ? 'Hide' : 'Show') + ' background grid', fn: () => { S.showGrid = !S.showGrid; rebuild(); renderAll(); } }, { label: (S.showEdges ? 'Hide' : 'Show') + ' edges', fn: () => { S.showEdges = !S.showEdges; rebuild(); renderAll(); } });
    if (anyHidden()) its.push({ label: 'Show hidden elements again', fn: () => commit(() => doc.setViewProp(vkey(), { vis: {} })) });
    its.push('-', { label: 'View properties', fn: () => { S.esel = null; S.sel = []; S.gsel = null; S.dsel = null; S.mgs = null; rebuild(); renderAll(); } });
    return its;
  }
  function selItems() {
    const its = [], one = S.esel ? S.esel : null, key = one || (S.sel.length ? 'w' + S.sel[0] : S.gsel ? 'g#' : null), mg = one ? doc.mgroupOf(one) : S.sel.length === 1 ? doc.mgroupOf('w' + S.sel[0]) : null;
    if (S.gsel) { its.push({ label: 'Delete grids', hint: 'Del', fn: delSel }, { label: 'Zoom to grids', fn: zoomSel }, '-', ...viewItems()); return its; }
    const isW = S.sel.length > 0, tools = S.view === 'plan' || S.view === '3d';
    its.push({ label: 'Deselect', hint: 'Esc', fn: () => { setSel([]); } }, '-');
    if (one && one[0] === 's') its.push({ label: 'Flip Section', fn: () => CMD.secflip() }, { label: 'Open section view', hint: 'Dbl-click', fn: () => setView('sec:' + one.slice(1)) }, '-');
    if (isW) {
      const w = doc.wall(S.sel[0]);
      its.push({ label: 'Select all objects of the same kind', sub: [{ label: 'In current view', fn: () => setSel(doc.walls.filter((q) => q.grp === w.grp && (S.view !== 'plan' || q.base === S.planLevel) && ph(q)).map((q) => q.id)) }, { label: 'In the whole project', fn: () => setSel(doc.walls.filter((q) => q.grp === w.grp).map((q) => q.id)) }] });
    }
    its.push({ label: 'Create Similar', fn: () => createSimilar(isW ? null : one) });
    const cats = []; if (isW) cats.push('walls'); else if (one) cats.push(one[0] === 'o' ? (elemOf(one).kind === 'door' ? 'doors' : 'windows') : CAT_OF[one[0]]);
    if (cats[0]) its.push({ label: 'Hide in view', sub: [{ label: 'Category "' + catName(cats[0]) + '"', fn: () => { const c = cats[0]; setSel([]); hideCat(c); } }] });
    if (mg) its.push({ label: 'Select group "' + mg.name + '"', fn: () => selectMGroup(mg.id) }, { label: 'Ungroup', fn: () => commit(() => doc.removeMGroup(mg.id)) });
    its.push('-');
    if (tools) {
      its.push({ label: 'Move', hint: 'MV', fn: CMD.moveTool }, { label: 'Copy', hint: 'CO', fn: CMD.copyTool });
      if (isW || (one && one[0] !== 'o')) its.push({ label: 'Rotate', hint: 'RO', fn: CMD.wrot });
      if (isW || one) its.push({ label: 'Mirror', sub: [{ label: 'Along vertical axis', fn: CMD.wmirv }, { label: 'Along horizontal axis', fn: CMD.wmirh }] });
      if (isW) its.push({ label: 'Edit wall', sub: [{ label: 'Align', hint: 'AL', fn: CMD.aligntool }, { label: 'Offset', hint: 'OF', fn: CMD.offsettool }, { label: 'Split at point', hint: 'SL', fn: CMD.splittool }, { label: 'Cut / join corner', hint: 'TR', fn: CMD.trimtool }, { label: 'Array', fn: CMD.arraytool }] });
      if (isW || (one && 'cf'.includes(one[0]))) its.push({ label: 'Join geometry', sub: [{ label: 'Join', fn: CMD.joingeo }, { label: 'Unjoin', fn: CMD.unjoingeo }, { label: 'Switch join order', fn: CMD.jswitch }] });
      its.push('-');
    }
    if (isW) its.push({ label: 'Copy to clipboard', hint: 'Ctrl+C', fn: () => copyToClip() }); its.push({ label: 'Paste', hint: 'Ctrl+V', off: !S.clip, fn: startPaste });
    if (one && one[0] === 's') its.push({ label: 'Open section view', fn: () => setView('sec:' + one.slice(1)) });
    its.push('-', { label: 'Delete', hint: 'Del', fn: delSel }, '-', { label: 'Zoom to selection', fn: zoomSel });
    return its;
  }
  function openCtx(e) {
    const busy = S.tool !== 'select' || S.draft || S.fp || S.rp || S.stp || S.sp || S.np || S.mp || dkBusy() || S.rfp || S.shp || S.cup || S.fhp || S.gp || S.jp;
    if (busy) { showCtx(e.clientX, e.clientY, emptyItems()); return; }
    const t = (S.view === 'plan' || S.view === '3d') ? pickAt(e) : null;
    if (t) { if (t.k) { if (S.esel !== t.k) setE(t.k); } else if (t.w) { if (!S.sel.includes(t.w) || S.esel) setSel(S.sel.includes(t.w) ? S.sel : [t.w]); } else if (t.g) { if (S.gsel !== t.g) selectGrid(t.g); } showCtx(e.clientX, e.clientY, selItems()); return; }
    showCtx(e.clientX, e.clientY, emptyItems());
  }
  (() => {
    const el = $('#vtabs'); if (!el) return;
    el.addEventListener('click', (e) => { const x = e.target.closest('[data-vtx]'); if (x) { closeTab(+x.dataset.vtx); return; } const t = e.target.closest('[data-vt]'); if (!t) return; const i = +t.dataset.vt; if (i === S.tab) return; const q = S.tabs[i]; if (q) setView(q.view, false, q.view === 'plan' ? q.lv : 0); });
    el.addEventListener('auxclick', (e) => { if (e.button !== 1) return; const t = e.target.closest('[data-vt]'); if (t) { e.preventDefault(); closeTab(+t.dataset.vt); } });
    el.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });
    el.addEventListener('wheel', (e) => { el.scrollLeft += e.deltaY; });
    el.addEventListener('contextmenu', (e) => { e.preventDefault(); const t = e.target.closest('[data-vt]'); if (!t) return; const i = +t.dataset.vt;
      showCtx(e.clientX, e.clientY, [{ label: 'Close', off: S.tabs.length <= 1, fn: () => closeTab(i) }, { label: 'Close other tabs', off: S.tabs.length < 2, fn: () => { const q = S.tabs[i]; tabSave(); S.tabs = S.tabs.filter((x, j) => j === i); S.tab = S.tabs.indexOf(q); setView(q.view, false, q.view === 'plan' ? q.lv : 0); } }, { label: 'Close tabs to the right', off: i >= S.tabs.length - 1, fn: () => { const q = S.tabs[S.tab]; S.tabs.splice(i + 1); if (S.tab > i) { S.tab = i; setView(S.tabs[i].view, false, S.tabs[i].view === 'plan' ? S.tabs[i].lv : 0); } else renderTabs(); } }]); });
  })();
  function selectMGroup(id) { S.esel = null; S.lsel = null; S.sel = []; S.gsel = null; S.dsel = null; S.mgs = id; rebuild(); renderAll(); }
  const memberOk = (k) => k[0] === 'w' ? !!doc.wall(+k.slice(1)) : !!elemOf(k);
  function groupMove(gid, d, copy) {
    const g = doc.mgroup(gid); if (!g) return; const sh = (p) => [p[0] + d[0], p[1] + d[1]], mem = g.members.filter(memberOk), wids = mem.filter((k) => k[0] === 'w').map((k) => +k.slice(1)), wset = new Set(wids); let ng = null;
    commit(() => {
      const out = [];
      if (copy) { for (const w of doc.copyWallsXf(wids, sh)) out.push('w' + w.id); } else for (const id of wids) { const w = doc.wall(id); w.a = sh(w.a); w.b = sh(w.b); out.push('w' + id); }
      for (const k of mem) { if (k[0] === 'w') continue; if (k[0] === 'o') { const o = doc.opening(+k.slice(1)); if (o && wset.has(o.wall)) continue; } const r = elemMoveRun(k, d, copy)(); if (r) out.push(copy && r.id ? k[0] + r.id : k); }
      if (copy) { ng = doc.addMGroup(out, g.name + ' (copy)'); }
    });
    if (copy && ng) S.mgs = ng.id; renderAll();
  }
  /* chọn nhiều vật thể (ngoài tường): S.es = danh sách khoá, S.esel = vật thể chính (hiện Properties) */
  function esOn(k) { return S.esel === k || (!!S.esel && S.es.includes(S.esel) && S.es.includes(k)); }
  const esMulti = () => (S.esel && S.es.includes(S.esel) && S.es.length > 1 ? S.es.slice() : null);
  function setE(k) { S.es = []; S.mgs = null; S.esel = k; S.lsel = null; S.sel = []; S.gsel = null; S.dsel = null; rebuild(); renderAll(); }
  /* chuỗi tường trơn (ellipse) là MỘT đối tượng: chọn một đoạn thì chọn cả chuỗi */
  const chainIds = (id) => { const w = doc.wall(id); return w && w.sm ? doc.walls.filter((o) => o.sm === w.sm).map((o) => o.id) : [id]; };
  function setSel(ids) { ids = [...new Set(ids.flatMap(chainIds))]; S.es = []; S.scsel = null; S.mgs = null; S.esel = null; S.lsel = null; S.sel = ids; S.gsel = null; S.dsel = null; rebuild(); renderAll(); }
  document.addEventListener('keydown', (e) => {
    const tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'SELECT' || tg === 'TEXTAREA') return;
    const k = e.key, ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && (k === 'z' || k === 'Z')) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if (ctrl && (k === 'y' || k === 'Y')) { e.preventDefault(); redo(); return; }
    if (ctrl && (k === 'c' || k === 'C')) { e.preventDefault(); copyToClip(); return; }
    if (ctrl && (k === 'x' || k === 'X')) { e.preventDefault(); if (hasSelection()) copyToClip(true); return; }
    if (ctrl && (k === 'v' || k === 'V')) { e.preventDefault(); startPaste(); return; }
    if (ctrl && (k === 'a' || k === 'A')) { e.preventDefault(); if (S.view !== 'plan' && S.view !== '3d' && !/^sec:/.test(S.view)) return; S.esel = null; S.gsel = null; S.dsel = null; S.lsel = null; S.sel = doc.walls.map((w) => w.id); setDimMulti(S.view === 'plan' ? doc.dims.map((d) => d.id) : []); rebuild(); renderAll(); toast('Selected ' + S.sel.length + ' wall(s)' + (S.view === 'plan' ? ' and ' + doc.dims.length + ' dimension(s)' : '') + '.', 'ok'); return; }
    if (ctrl) return;
    if (S.tool === 'level' && S.view !== 'plan' && S.view !== '3d' && S.lvMode !== 'pick' && !e.target.closest('input,textarea,select')) {
      if (/^[0-9.\-]$/.test(k)) { S.lnum = (S.lnum || '') + k; $('#stHint').textContent = 'Level elevation (mm): ' + S.lnum + '  — Enter to create, Backspace to edit'; e.preventDefault(); return; }
      if (k === 'Backspace' && S.lnum) { S.lnum = S.lnum.slice(0, -1); $('#stHint').textContent = 'Level elevation (mm): ' + S.lnum; e.preventDefault(); return; }
      if (k === 'Enter' && S.lnum) { const z = Math.round(parseFloat(S.lnum)); S.lnum = ''; e.preventDefault(); if (!Number.isFinite(z)) return toast('Invalid elevation.', 'err'); if (doc.levels.some((l) => Math.abs(l.elev - z) < 1)) return toast('Already has an elevation ' + z + ' mm.', 'err'); let nl; commit(() => { nl = doc.addLevel(z, null, S.lvMk === false ? { plan: false } : { floor: S.lvFp !== false, ceil: S.lvCp !== false }); }); renderAll(); toast('Created ' + nl.name + ' at +' + (z / 1000).toFixed(3) + ' m', 'ok'); return; }
    }
    if (DKCFG[S.tool] && dkKey(e)) { e.preventDefault(); return; }
    if (S.tool === 'mgroup' && k === 'Enter') { e.preventDefault(); CMD.mgmake(); return; }
    if (POLY_N[S.tool] && S.rg && k === 'Enter') { e.preventDefault(); if (S.rg.length >= 3) { const pts = S.rg; S.rg = null; commit(() => { doc.addNote(POLY_N[S.tool], Object.assign({ base: S.planLevel, pts, p: pts[0] }, POLY_N[S.tool] === 'cloud' && window.__bimCurRev ? { rev: window.__bimCurRev() } : {})); }); } return; }
    if (S.tool === 'floor' && S.fp && S.fshape === 'poly' && k === 'Enter') { e.preventDefault(); if (S.fp.length >= 3) { const pts = S.fp; S.fp = null; S.gripRef = null; finishFloor(pts); } return; }
    if (S.tool === 'align' && k === 'Tab') { e.preventDefault(); S.alTab = (S.alTab || 0) + 1; const l = S.alh ? [S.alh] : []; S.alK = null; redraw(); toast('Tab: hover again to select the next line.'); return; }
    if ((S.tool === 'door' || S.tool === 'window') && k === ' ') { e.preventDefault(); S.ohand = -(S.ohand || 1); redraw(); return; }
    if (k === 'Enter' && S.tool === 'dim' && S.dr && S.dr.refs.length >= 2 && S.curRaw) { e.preventDefault(); pushUndo(); const d = doc.addDim(dimOpts(S.dr.refs, S.curRaw)); S.dr = null; S.dhover = null; if (!d) { S.undo.pop(); toast('Cannot measure here.', 'err'); } else changed(); renderAll(); redraw(); return; }
    if (S.tool === 'rooffp' && S.rf && k === 'Escape') { e.preventDefault(); rfEsc(); return; }
    if ((S.sp || S.gp || S.dr || mv || S.fp || S.rp || S.stp || S.sp || S.np || S.mp || dkBusy() || S.rfp || S.shp || S.cup || S.fhp || S.alr || S.tk || S.msr) && k === 'Escape') { e.preventDefault(); endDraft(); return; }
    if (S.draft) {
      if (/^[0-9.,]$/.test(k)) { S.num += k; redraw(); e.preventDefault(); return; }
      if (k === 'Backspace') { S.num = S.num.slice(0, -1); redraw(); e.preventDefault(); return; }
      if (k === 'Enter') { e.preventDefault(); if (S.num) placeTyped(); else endDraft(); return; }
      if (k === 'Escape') { e.preventDefault(); if (S.num) { S.num = ''; redraw(); } else endDraft(); return; }
    }
    if (k === 'Escape') { if (S.tool !== 'select') setTool('select'); else if (S.sel.length || S.scsel) setSel([]); return; }
    if (S.tool === 'rooffp' && S.rf && (k === 'Delete' || k === 'Backspace')) { e.preventDefault(); rfDelete(); return; }
    if (k === 'Delete') { delSel(); return; }
    if (k.length !== 1 || e.altKey) return; const lk = k.toLowerCase(), now = Date.now();
    /* phím tắt kiểu Revit: hai chữ bấm liền nhau (GR = lưới trục, WA = tường, ZF = vừa khung, SL = chọn); chữ đơn: V, W, F */
    const SEQ = { ma: () => CMD.mtypetool(), pn: () => CMD.pinsel(), up: () => CMD.unpinsel(), eh: () => CMD.hidesel(), hi: () => CMD.isosel(), hr: () => CMD.hidereset(), me: () => CMD.measuretool(), sc: () => CMD.scalesel(), tl: () => CMD.thin(), cm: () => CMD.comptool(), rp: () => CMD.reftool(), al: () => CMD.aligntool(), of: () => CMD.offsettool(), sl: () => CMD.splittool(), tr: () => CMD.trimtool(), ro: () => CMD.wrot(), tx: () => CMD.ntext(), tg: () => CMD.ntag(), rm: () => CMD.roomtool(), ar: () => CMD.areatool(), rl: () => CMD.railtool(), st: () => CMD.stairtool(), mv: () => CMD.moveTool(), co: () => CMD.copyTool(), di: () => { S.dkind = 'aligned'; setTool('dim'); }, gr: () => setTool('grid'), vv: () => openVV(), dr: () => setTool('door'), wn: () => setTool('window'), cl: () => setTool('column'), fl: () => setTool('floor'), ll: () => CMD.leveltool(), wa: () => setTool('wall'), zf: fit, sl: () => setTool('select') };
    if (seqKey && now - seqAt < 1200 && SEQ[seqKey + lk]) { const fn = SEQ[seqKey + lk]; seqKey = ''; e.preventDefault(); fn(); return; }
    seqKey = lk; seqAt = now;
    if (lk === 'v') setTool('select'); else if (lk === 'w') setTool('wall'); else if (lk === 'f') fit();
  });
  let seqKey = '', seqAt = 0;

  /* ---------- lệnh ---------- */
  async function loadPdfLib() {
    if (window.pdfjsLib) return window.pdfjsLib; let L = null; for (let i = 0; i < 200 && !(L = (parent && parent.__KMLIB)); i++) await new Promise((r) => setTimeout(r, 25)); if (!L) throw new Error('PDF reading library is not available (only in the full web build).');
    await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = L.pdf; sc.onload = res; sc.onerror = () => rej(new Error('Could not load pdf.js')); document.head.appendChild(sc); });
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = L.worker; return window.pdfjsLib;
  }
  function pickFile(accept, cb) { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => { const f = i.files[0]; if (f) cb(f); }; i.click(); }
  const odefOf = (k) => { if (S.ofam && doc.family(S.ofam.fam)) { const sz = doc._famOpenSize({ wall: 0, fam: S.ofam.fam, ftype: S.ofam.ftype, fp: {} }); return { w: sz.w, h: sz.h, sill: sz.sill }; } return S.odef[k]; };
  function setTool(t) { if (S.edr || S.edPrev || S.edHov) { S.edr = null; S.edPrev = null; S.edHov = null; } if (S.sdr || S.sdPrev || S.sdHov) { S.sdr = null; S.sdPrev = null; S.sdHov = null; if (isSec()) setTimeout(() => vecRender(false), 0); } if (t !== 'wjoin') wjClose(); if (t !== 'wallcut') S.wc = null; if (t !== 'face' && t !== 'dormer') S.fsHp = null; if (S.fsH && t !== 'face' && t !== 'dormer') clearFs(); S.ofam = null; if (S.rf && t !== 'rooffp') S.rf = null; if (t === 'grid' && S.view !== 'plan') { toast('Grids can only be drawn in Plan.', 'err'); return; } if (t === 'level' && (S.view === 'plan' || S.view === '3d')) { toast('Elevation can only be drawn in Elevation or Section.', 'err'); return; } disposeGroup(knifeGroup); if ((S.tool === 'door' || S.tool === 'window') && !(t === 'door' || t === 'window')) { S.og = null; disposeGroup(ghostGroup); } if (t !== 'select') { S.lastTool = t; S.recent = [t].concat((S.recent || []).filter((x) => x !== t)).slice(0, 8); } S.owallop = false; if (S.tool !== t) endDraft(); S.tool = t; S.emv = null; if (t !== 'select' && t !== 'move' && t !== 'copy' && t !== 'pickhost') S.esel = null; if (t !== 'floor') S.fp = null; if (t !== 'floor') S.fsub = null; if (t !== 'sep') S.sp = null; S.np = null; S.rg = null; S.mp = null; S.alr = null; S.alh = null; S.al3 = null; S.al3h = null; S.al3k = null; clearAl3(); disposeGroup(mvOv); S.emv = null; S.alTab = 0; S.mlp = null; S.rfp = null; S.rprev = null; if (t !== 'stair') S.stp = null; if (t !== 'railing') S.rp = null; S.og = null; S.cprev = null; if (t !== 'level') S.lghost = null; if (t !== 'wall' && t !== 'grid') { ghost(null); hideMarks(); S.snap = null; } if (S.tool !== 'paste' && t === 'paste') { S.curP = null; } if (t !== 'select' && t !== 'move' && t !== 'copy') { S.gsel = null; S.dsel = null; } if (t !== 'section') S.secp = null; if (t !== 'scope') S.scp = null; if ((t === 'section' || t === 'scope') && S.view !== 'plan') setView('plan'); canvas.style.cursor = t === 'move' ? 'move' : toolCursor(t) || (['rooffp', 'wall', 'grid', 'dim', 'move', 'copy', 'paste', 'door', 'window', 'column', 'floor', 'section', 'scope'].includes(t) ? 'crosshair' : 'default'); if (t === 'grid' || t === 'dim' || t === 'door' || t === 'window' || t === 'column') { S.sel = []; rebuild(); } if ((t === 'floor' || (t === 'dim' && !isSec() && !isElev())) && S.view !== 'plan') setView('plan'); syncTools(); renderAll(); }

  /* ===== Opening → Wall (Revit Wall Opening): chọn tường (hover sáng) → vẽ tự do trên mặt tường → Finish ===== */
  const WCV = { rect: 'Rectangle', line: 'Line', circle: 'Circle', polygon: 'Polygon', arc: 'Arc', ellipse: 'Ellipse: click the center, the end of one axis, then the other axis', pellipse: 'Partial Ellipse' };
  function wcStart() {
    if (S.view !== '3d' && S.view !== 'plan') setView('3d'); S.esel = null; S.sel = []; setTool('wallcut'); S.wc = { step: 'pick', wall: null, pts: [], loops: [], mode: 'rect', cur: null }; syncTools(); renderAll();
  }
  function wcFrame(w) { const L = doc.length(w), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], z = doc.wallZ(w); return { L, u, z0: z.z0, H: z.z1 - z.z0, arc: w.bulge ? doc.arcFaces(w) : null }; }
  /* vị trí mặt bằng của điểm t (dọc tim tường, tường cong: theo chiều dài cung) lệch d về phía trái; tia chiếu vào mặt tường (cong: hình trụ) → điểm 3D; điểm 3D → [t, z] */
  const wcLoc = (w, f, t, d) => f.arc ? doc.arcPt(f.arc, f.arc.sw >= 0 ? f.arc.r - d : f.arc.r + d, t / f.L) : [w.a[0] + f.u[0] * t - f.u[1] * d, w.a[1] + f.u[1] * t + f.u[0] * d];
  const wcXYZ = (w, f, q) => { const l = wcLoc(w, f, q[0], 0); return [l[0], l[1], f.z0 + q[1]]; };
  function wcHit(W, f) {
    const t = new T.Vector3(); if (!f.arc) { const pl = new T.Plane(new T.Vector3(-f.u[1], 0, -f.u[0]), 0); pl.constant = -pl.normal.dot(new T.Vector3(W.a[0] * MM, 0, -W.a[1] * MM)); return raycaster.ray.intersectPlane(pl, t) ? t : null; }
    if (f.arc.ell) { /* tường elip: đi dọc tia trong mặt bằng, tìm chỗ tia cắt đường tim elip (đổi dấu hàm ẩn) rồi chia đôi */
      const E = f.arc.ell, o = raycaster.ray.origin, d = raycaster.ray.direction, ox = o.x / MM, oy = -o.z / MM, dx = d.x, dy = -d.z, A = Math.hypot(dx, dy); if (A < 1e-9) return null;
      const g = (s) => { const x = ox + dx * s - E.c[0], y = oy + dy * s - E.c[1], a = x * E.u[0] + y * E.u[1], b = x * E.v[0] + y * E.v[1]; return (a / E.ra) ** 2 + (b / E.rb) ** 2 - 1; };
      const sMax = (Math.hypot(ox - E.c[0], oy - E.c[1]) + 2 * Math.max(E.ra, E.rb)) / A, N = 1200; let s0 = 0, g0 = g(0);
      for (let i = 1; i <= N; i++) { const s1 = sMax * i / N, g1 = g(s1); if ((g0 < 0) !== (g1 < 0)) { let lo = s0, hi = s1; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if ((g(lo) < 0) === (g(m) < 0)) lo = m; else hi = m; } const sv = (lo + hi) / 2, px = ox + dx * sv, py = oy + dy * sv, tt = doc.tOnWall(W, [px, py]), ll = wcLoc(W, f, tt, 0); if (Math.hypot(ll[0] - px, ll[1] - py) < 2000) { t.set(px * MM, (o.y / MM + d.y * sv) * MM, -py * MM); return t; } } s0 = s1; g0 = g1; }
      return null;
    }
    const o = raycaster.ray.origin, d = raycaster.ray.direction, C = f.arc.c, ox = o.x / MM - C[0], oy = -o.z / MM - C[1], dx = d.x, dy = -d.z, A = dx * dx + dy * dy; if (A < 1e-12) return null;
    const B = 2 * (ox * dx + oy * dy), D = B * B - 4 * A * (ox * ox + oy * oy - f.arc.r * f.arc.r); if (D < 0) return null; const sq = Math.sqrt(D), cand = [(-B - sq) / (2 * A), (-B + sq) / (2 * A)].filter((x) => x > 0).sort((x, y) => x - y);
    for (const sv of cand) { const px = o.x / MM + d.x * sv, py = -o.z / MM + dy * sv, tt = doc.tOnWall(W, [px, py]), ll = wcLoc(W, f, tt, 0); if (Math.hypot(ll[0] - px, ll[1] - py) < 2000) { t.set(px * MM, (o.y / MM + d.y * sv) * MM, -py * MM); return t; } } return null;
  }
  const wcUV = (W, f, v) => [f.arc ? doc.tOnWall(W, [v.x / MM, -v.z / MM]) : ((v.x / MM - W.a[0]) * f.u[0] + (-v.z / MM - W.a[1]) * f.u[1]), v.y / MM - f.z0];
  const wcScr = (w, f, q) => { const P = wcXYZ(w, f, q); return proj3(P[0], P[1], P[2]); };
  function wcPoint(e) {
    const W = S.wc && doc.wall(S.wc.wall); if (!W) return null; const f = wcFrame(W); placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam);
    const t = wcHit(W, f); if (!t) return null;
    let q = wcUV(W, f, t);
    q = [Math.max(0, Math.min(f.L, Math.round(q[0] / 10) * 10)), Math.max(0, Math.min(f.H, Math.round(q[1] / 10) * 10))];
    const sc = wcScr(W, f, q), cand = [[0, 0], [f.L, 0], [0, f.H], [f.L, f.H]]; for (const l of S.wc.loops) cand.push(...l); cand.push(...S.wc.pts);
    for (const c of cand) { const d = wcScr(W, f, c); if (Math.hypot(d[0] - sc[0], d[1] - sc[1]) < 9) return c.slice(); }
    for (const c of S.wc.pts) { if (Math.abs(wcScr(W, f, [c[0], q[1]])[0] - sc[0]) < 5 && Math.abs(c[0] - q[0]) < f.L) { /* thẳng đứng cùng điểm trước */ if (Math.hypot(wcScr(W, f, [c[0], q[1]])[0] - sc[0], 0) < 5) q[0] = c[0]; } if (Math.abs(wcScr(W, f, [q[0], c[1]])[1] - sc[1]) < 5) q[1] = c[1]; }
    return q;
  }
  function wcPlanT(e) { const W = S.wc && doc.wall(S.wc.wall); const g = groundAt(e); if (!W || !g) return null; const L = doc.length(W); return Math.max(0, Math.min(L, Math.round(doc.tOnWall(W, g) / 10) * 10)); }
  function wcPlanSvg() {
    const C = S.wc; let h = ''; const W = C && C.step === 'draw' ? doc.wall(C.wall) : null; if (W) { const f = wcFrame(W), P = (t, d) => { const l = wcLoc(W, f, t, d); return proj3(l[0], l[1], 0); }, th = doc.group(W.grp).thickMm / 2 + 120;
      const seg = (t) => { const A = P(t, -th), B = P(t, th); return 'M' + A[0].toFixed(1) + ' ' + A[1].toFixed(1) + 'L' + B[0].toFixed(1) + ' ' + B[1].toFixed(1); };
      if (C.pa !== null && C.pa !== undefined) { const t = C.cur === null || C.cur === undefined ? C.pa : C.cur, a = Math.min(C.pa, t), b = Math.max(C.pa, t); h += '<path d="' + seg(a) + seg(b) + '" stroke="#e8317a" stroke-width="2" fill="none"/>'; const A = P(a, 0), B = P(b, 0); h += '<path d="M' + A[0].toFixed(1) + ' ' + A[1].toFixed(1) + 'L' + B[0].toFixed(1) + ' ' + B[1].toFixed(1) + '" stroke="#2f6fdf" stroke-width="3" opacity=".6" fill="none"/><text x="' + ((A[0] + B[0]) / 2).toFixed(1) + '" y="' + (((A[1] + B[1]) / 2) - 8).toFixed(1) + '" fill="#2f6fdf" font-size="12" text-anchor="middle">' + Math.round(b - a) + '</text>'; } }
    return h;
  }
  /* lỗ mở tường trên mặt bằng: mặt phẳng cắt (view range) cắt qua lỗ → tường bị khoét thành khe (nét cắt ở hai má), phần bệ dưới lỗ hiện nét thấy */
  function wcPlanGaps(w, zAbs) {
    const out = { gaps: [], sill: [] }; if (!w || w.bulge) return out; const cs = (doc.wcuts || []).filter((c) => c.wall === w.id); if (!cs.length) return out; const zc = zAbs - doc.wallZ(w).z0;
    for (const c of cs) {
      const P = doc.cutPts(c), xs = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] <= zc) !== (b[1] <= zc)) xs.push(a[0] + (b[0] - a[0]) * (zc - a[1]) / (b[1] - a[1])); }
      xs.sort((x, y) => x - y); const vmin = Math.min(...P.map((q) => q[1]));
      for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 1) { out.gaps.push([xs[i], xs[i + 1]]); if (vmin > 1) out.sill.push([xs[i], xs[i + 1]]); }
    }
    out.gaps.sort((x, y) => x[0] - y[0]); return out;
  }
  function wcPlanOutlines() { let h = ''; for (const c of doc.wcuts || []) { const W = doc.wall(c.wall); if (!W) continue; const f = wcFrame(W), th = doc.group(W.grp).thickMm / 2, ts = c.pts.map((q) => q[0]), a = Math.min(...ts), b = Math.max(...ts), P = (t, d) => { const l = wcLoc(W, f, t, d); return proj3(l[0], l[1], 0); }, sel = S.esel === 'h' + c.id; if (sel) for (const t of [a, b]) { const A = P(t, -th), B = P(t, th); h += '<path d="M' + A[0].toFixed(1) + ' ' + A[1].toFixed(1) + 'L' + B[0].toFixed(1) + ' ' + B[1].toFixed(1) + '" stroke="' + (sel ? '#1f4fc2' : '#7a8') + '" stroke-width="' + (sel ? 2.5 : 1.2) + '" fill="none"/>'; } } return h; }
  function wcShape(a, b) {
    if (S.wc.mode === 'rect') return [a, [b[0], a[1]], b, [a[0], b[1]]];
    if (S.wc.mode === 'polygon') return ringPts(a, Math.hypot(b[0] - a[0], b[1] - a[1]), Math.atan2(b[1] - a[1], b[0] - a[0]), S.sides);
    const r = Math.hypot(b[0] - a[0], b[1] - a[1]), n = 48, out = []; for (let i = 0; i < n; i++) { const k = i / n * Math.PI * 2; out.push([a[0] + r * Math.cos(k), a[1] + r * Math.sin(k)]); } return out;
  }
  function wcClick(e) {
    const C = S.wc; if (!C) return;
    if (C.step === 'pick') { if (S.hoverW === null || !doc.wall(S.hoverW)) return toast('Hover a wall (drawn with the Wall tool) and click it.', 'err'); C.wall = S.hoverW; { const W0 = doc.wall(C.wall); let pp = null; if (S.view === 'plan') pp = groundAt(e); else { const f0 = wcFrame(W0); placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); const v0 = wcHit(W0, f0); if (v0) pp = [v0.x / MM, -v0.z / MM]; } if (pp && doc._chainClosed(W0)) commit(() => { C.wall = doc.focusChain(C.wall, pp); }); } C.step = 'draw'; C.pa = null; S.sel = [C.wall]; S.hoverW = null; syncTools(); rebuild(); renderAll(); return; }
    if (S.view === 'plan') { const t = wcPlanT(e); if (t === null) return; if (C.pa === null || C.pa === undefined) { C.pa = t; redraw(); return; } if (Math.abs(t - C.pa) < 20) return; const a = Math.min(C.pa, t), b = Math.max(C.pa, t), H = wcFrame(doc.wall(C.wall)).H; let cut = null; commit(() => { cut = doc.addWallCut(C.wall, [[a, 0], [b, 0], [b, Math.min(2000, H)], [a, Math.min(2000, H)]]); }); setTool('select'); if (cut) { setE('h' + cut.id); toast('Wall opening created (door-size, 2000 high). Open 3D and select it to edit the shape.', 'ok'); } return; }
    const q = wcPoint(e); if (!q) return; const f = wcFrame(doc.wall(C.wall));
    if (C.mode === 'line') { if (C.pts.length >= 3) { const a = wcScr(doc.wall(C.wall), f, C.pts[0]), b = wcScr(doc.wall(C.wall), f, q); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 9) { C.loops.push(C.pts); C.pts = []; redraw(); return; } } if (C.pts.length && C.pts[C.pts.length - 1][0] === q[0] && C.pts[C.pts.length - 1][1] === q[1]) return; C.pts.push(q); }
    else if (C.mode === 'arc' || C.mode === 'ellipse' || C.mode === 'pellipse') { if (C.pts.length < 2) { if (!C.pts.length || Math.hypot(C.pts[0][0] - q[0], C.pts[0][1] - q[1]) > 5) C.pts.push(q); } else { const sh = shapePoints(C.mode, C.pts, q); if (sh && sh.points.length > 2 && Math.abs(shoelaceA(sh.points)) >= 1) C.loops.push(sh.points); C.pts = []; } }
    else { if (!C.pts.length) C.pts = [q]; else { const lp = wcShape(C.pts[0], q); if (Math.abs(shoelaceA(lp)) < 1) return; C.loops.push(lp); C.pts = []; } }
    redraw();
  }
  const shoelaceA = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], r = P[(i + 1) % P.length]; a += p[0] * r[1] - r[0] * p[1]; } return a / 2; };
  function wcFinish() {
    const C = S.wc; if (!C) return; if (C.step !== 'draw') return toast('Pick a wall first.', 'err'); if (C.mode === 'line' && C.pts.length >= 3) { C.loops.push(C.pts); C.pts = []; }
    if (!C.loops.length) return toast('Sketch a closed shape on the wall first (Line / Rectangle / Polygon / Circle / Arc).', 'err');
    let n = 0; commit(() => { for (const l of C.loops) if (doc.addWallCut(C.wall, l)) n++; }); const wid = C.wall; setTool('select'); setSel([wid]); if (n) toast(n + ' wall opening' + (n > 1 ? 's' : '') + ' created.', 'ok'); else toast('The opening lies in the wall corner (the joined area of two walls). Sketch it away from the corner.', 'err');
  }
  function wcSvg() {
    const C = S.wc; if (!C || C.step !== 'draw') return ''; const W = doc.wall(C.wall); if (!W) return ''; const f = wcFrame(W), P = (q) => wcScr(W, f, q), F = (q) => { const a = P(q); return a[0].toFixed(1) + ' ' + a[1].toFixed(1); }; let h = '';
    const lab = (a, b) => { const A = P(a), B = P(b), d = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])); return d > 0 && Math.hypot(A[0] - B[0], A[1] - B[1]) > 30 ? '<text x="' + ((A[0] + B[0]) / 2).toFixed(1) + '" y="' + (((A[1] + B[1]) / 2) - 5).toFixed(1) + '" fill="#2f6fdf" font-size="11" text-anchor="middle">' + d + '</text>' : ''; };
    for (const l of C.loops) h += '<path d="M' + l.map(F).join('L') + 'Z" fill="rgba(60,120,255,.18)" stroke="#e8317a" stroke-width="2"/>';
    let pts = C.pts.slice(); if (C.cur && pts.length) { if (C.mode === 'line') pts.push(C.cur); }
    if (C.mode === 'line' && pts.length > 1) { h += '<path d="M' + pts.map(F).join('L') + '" fill="none" stroke="#e8317a" stroke-width="2"/>'; for (let i = 0; i + 1 < pts.length; i++) h += lab(pts[i], pts[i + 1]); }
    if ((C.mode === 'arc' || C.mode === 'ellipse' || C.mode === 'pellipse') && C.pts.length && C.cur) { const sh = shapePoints(C.mode, C.pts, C.cur); if (sh) h += '<path d="M' + sh.points.map(F).join('L') + (C.pts.length >= 2 ? 'Z' : '') + '" fill="rgba(60,120,255,.12)" stroke="#e8317a" stroke-width="2"/>'; }
    if (C.mode !== 'line' && C.mode !== 'arc' && C.mode !== 'ellipse' && C.mode !== 'pellipse' && C.pts.length && C.cur) { const lp = wcShape(C.pts[0], C.cur); h += '<path d="M' + lp.map(F).join('L') + 'Z" fill="rgba(60,120,255,.12)" stroke="#e8317a" stroke-width="2"/>'; if (C.mode === 'rect') for (let i = 0; i < 4; i++) h += lab(lp[i], lp[(i + 1) % 4]); }
    for (const q of C.pts) { const a = P(q); h += '<circle cx="' + a[0].toFixed(1) + '" cy="' + a[1].toFixed(1) + '" r="3.5" fill="#e8317a"/>'; }
    return h;
  }
  function wcOutlines() { /* viền các lỗ mở trên tường (luôn hiện trong 3D để chọn / nhận biết) */
    let h = ''; for (const c of doc.wcuts || []) { const W = doc.wall(c.wall); if (!W) continue; const f = wcFrame(W), sel = S.esel === 'h' + c.id, th = doc.group(W.grp).thickMm / 2, col = sel ? '#1f4fc2' : '#7a8', sw = sel ? 2.5 : 1, da = sel ? '' : '4 3'; /* lỗ mở = KHỐI bằng đúng bề dày tường: viền mặt trước + mặt sau + các cạnh nối */
      const sc = (q, d) => { const l = wcLoc(W, f, q[0], d), a = proj3(l[0], l[1], f.z0 + q[1]); return a; }, ln = (d) => 'M' + c.pts.map((q) => { const a = sc(q, d); return a[0].toFixed(1) + ' ' + a[1].toFixed(1); }).join('L') + 'Z', st = Math.max(1, Math.ceil(c.pts.length / 12));
      let ed = ''; c.pts.forEach((q, i) => { if (i % st) return; const a = sc(q, -th), b = sc(q, th); ed += 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'L' + b[0].toFixed(1) + ' ' + b[1].toFixed(1); });
      if (sel) h += '<path d="' + ln(-th) + ln(th) + ed + '" style="fill:rgba(110,140,225,.55);fill-rule:nonzero;stroke:#3f66c8;stroke-width:1.6" stroke-linejoin="round"/>'; /* như lỗ mở mái: lúc thường chỉ thấy cạnh thật của khối khoét (nét liền), chọn thì tô xanh như mọi element; không vẽ nét đứt riêng */ if (sel) for (const q of c.pts) { const a = wcScr(W, f, q); h += '<circle cx="' + a[0].toFixed(1) + '" cy="' + a[1].toFixed(1) + '" r="5" fill="#fff" stroke="#1f4fc2" stroke-width="2"/>'; } if (sel) { h += wcDimSvg(c, W, f); } if (sel) for (const g of wcArrows(c, W, f)) { const tri = g.tri.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'); h += '<path d="M' + tri + 'Z" style="fill:#3f66c8;stroke:#fff;stroke-width:1.2"/>'; } } return h;
  }
  /* 4 mũi tên co kéo (trái / phải / dưới / trên) ở giữa mỗi cạnh khung bao của lỗ mở */
  function wcArrows(c, W, f) {
    const ts = c.pts.map((q) => q[0]), vs = c.pts.map((q) => q[1]), t0 = Math.min(...ts), t1 = Math.max(...ts), v0 = Math.min(...vs), v1 = Math.max(...vs), tm = (t0 + t1) / 2, vm = (v0 + v1) / 2, out = [];
    for (const [side, q, d] of [['L', [t0, vm], [-1, 0]], ['R', [t1, vm], [1, 0]], ['B', [tm, v0], [0, -1]], ['T', [tm, v1], [0, 1]]]) {
      const A = wcScr(W, f, q), B = wcScr(W, f, [q[0] + d[0] * 100, q[1] + d[1] * 100]); let dx = B[0] - A[0], dy = B[1] - A[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L; const cx = A[0] + dx * 14, cy = A[1] + dy * 14, nx = -dy, ny = dx;
      out.push({ side, c: [cx, cy], tri: [[cx + dx * 8, cy + dy * 8], [cx - dx * 6 + nx * 8, cy - dy * 6 + ny * 8], [cx - dx * 6 - nx * 8, cy - dy * 6 - ny * 8]] }); }
    return out;
  }
  /* kích thước tạm (xanh) của lỗ mở đang chọn: bấm vào số để gõ giá trị */
  function wcDims(c, W, f) {
    const ts = c.pts.map((q) => q[0]), vs = c.pts.map((q) => q[1]), t0 = Math.min(...ts), t1 = Math.max(...ts), v0 = Math.min(...vs), v1 = Math.max(...vs), o2 = v0 - 750, out = []; /* một chuỗi kích thước thẳng hàng: trái | rộng | phải cùng một hàng; bệ | cao cùng một cột */
    out.push({ k: 'width', a: [t0, o2], b: [t1, o2], val: t1 - t0, e: [[t0, v0], [t1, v0]] });
    if (t0 > 0.5) out.push({ k: 'left', a: [0, o2], b: [t0, o2], val: t0, e: [[0, v0], [t0, v0]] });
    if (f.L - t1 > 0.5) out.push({ k: 'right', a: [t1, o2], b: [f.L, o2], val: f.L - t1, e: [[t1, v0], [f.L, v0]] });
    out.push({ k: 'height', a: [t0 - 750, v0], b: [t0 - 750, v1], val: v1 - v0, e: [[t0, v0], [t0, v1]] });
    if (v0 > 0.5) out.push({ k: 'bot', a: [t0 - 750, 0], b: [t0 - 750, v0], val: v0, e: [[t0, 0], [t0, v0]] });
    for (const d of out) { const A = wcScr(W, f, d.a), B = wcScr(W, f, d.b); d.A = A; d.B = B; d.m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; d.ea = wcScr(W, f, d.e[0]); d.eb = wcScr(W, f, d.e[1]); } return out;
  }
  function wcDimSvg(c, W, f) {
    let h = ''; const F = (q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1);
    for (const d of wcDims(c, W, f)) { const dx = d.B[0] - d.A[0], dy = d.B[1] - d.A[1]; let ang = Math.atan2(dy, dx) * 180 / Math.PI; if (ang > 90 || ang < -90) ang += 180; const wa = wcScr(W, f, [d.e[0][0], d.a[1]]), wb = wcScr(W, f, [d.e[1][0], d.a[1]]);
      h += '<path d="M' + F(d.A) + 'L' + F(d.B) + 'M' + F(d.ea) + 'L' + F(d.A) + 'M' + F(d.eb) + 'L' + F(d.B) + '" fill="none" stroke="#6f93d8" stroke-width="1"/><circle cx="' + d.A[0].toFixed(1) + '" cy="' + d.A[1].toFixed(1) + '" r="3" fill="#6f93d8"/><circle cx="' + d.B[0].toFixed(1) + '" cy="' + d.B[1].toFixed(1) + '" r="3" fill="#6f93d8"/><text transform="translate(' + d.m[0].toFixed(1) + ' ' + (d.m[1] - 4).toFixed(1) + ') rotate(' + ang.toFixed(1) + ')" fill="#1f4fc2" font-size="12" text-anchor="middle">' + (doc.mng.units.length.touched ? doc.fmtLen(d.val) : Math.round(d.val * 10) / 10) + '</text>'; }
    return h;
  }
  function wcSetDim(c, k, val) {
    const L = wcFrame(doc.wall(c.wall)), ts = c.pts.map((q) => q[0]), vs = c.pts.map((q) => q[1]), t0 = Math.min(...ts), t1 = Math.max(...ts), v0 = Math.min(...vs), v1 = Math.max(...vs); if (!(val >= 0)) return;
    const mv = (dt, dv) => { for (const p of c.pts) { p[0] += dt; p[1] += dv; } }, sc = (ax, from, to) => { const lo = ax === 0 ? t0 : v0, hi = ax === 0 ? t1 : v1; for (const p of c.pts) p[ax] = hi - lo < 1e-6 ? p[ax] : from + (p[ax] - lo) * (to - from) / (hi - lo); };
    if (k === 'width') { if (val < 20) return; sc(0, t0, t0 + val); } else if (k === 'height') { if (val < 20) return; sc(1, v0, v0 + val); } else if (k === 'left') mv(val - t0, 0); else if (k === 'right') mv((L.L - val) - t1, 0); else if (k === 'bot') mv(0, val - v0); else if (k === 'base') { if (v1 - val < 20) return; sc(1, val, v1); } else if (k === 'top') { if (val - v0 < 20) return; sc(1, v0, val); } else if (k === 'start') mv(val - t0, 0);
    for (const p of c.pts) { p[0] = Math.max(0, Math.min(L.L, p[0])); p[1] = Math.max(0, Math.min(L.H, p[1])); }
  }
  function wcDimEdit(e) {
    const k = S.esel; if (S.view !== '3d' || !k || k[0] !== 'h') return false; const c = doc.wcut(+k.slice(1)), W = c && doc.wall(c.wall); if (!W) return false; const f = wcFrame(W), r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; placeCamera();
    const d = wcDims(c, W, f).find((q) => Math.hypot(q.m[0] - mx, q.m[1] - my) < 22); if (!d) return false;
    const inp = document.createElement('input'); inp.type = 'number'; inp.value = Math.round(d.val * 10) / 10; inp.style.cssText = 'position:fixed;z-index:99999;width:84px;font:12px sans-serif;border:2px solid #1f4fc2;padding:1px 3px;left:' + (r.left + d.m[0] - 42) + 'px;top:' + (r.top + d.m[1] - 12) + 'px'; document.body.appendChild(inp); setTimeout(() => { inp.focus(); inp.select(); }, 60);
    let fin = false; const end = (ok) => { if (fin) return; fin = true; const v = parseFloat(inp.value); inp.remove(); if (ok && isFinite(v)) { pushUndo(); wcSetDim(c, d.k, v); changed(); } };
    inp.addEventListener('keydown', (ev) => { ev.stopPropagation(); if (ev.key === 'Enter') end(true); else if (ev.key === 'Escape') end(false); }); inp.addEventListener('blur', () => end(true)); return true;
  }
  function pickWcut(e) { if (S.view !== '3d' || !(doc.wcuts || []).length) return null; const r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; placeCamera(); let best = null, bd = 7; for (const c of doc.wcuts) { const W = doc.wall(c.wall); if (!W) continue; const f = wcFrame(W); for (let i = 0; i < c.pts.length; i++) { const A = wcScr(W, f, c.pts[i]), B = wcScr(W, f, c.pts[(i + 1) % c.pts.length]), dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((mx - A[0]) * dx + (my - A[1]) * dy) / L2)), d = Math.hypot(mx - A[0] - dx * t, my - A[1] - dy * t); if (d < bd) { bd = d; best = 'h' + c.id; } } } return best; }
  function createSimilarSel() {
    if (S.sel.length === 1 && doc.wall(S.sel[0])) { const w = doc.wall(S.sel[0]); S.cur = w.grp; setTool('wall'); toast('Create Similar: draw a wall of the same type "' + doc.group(w.grp).name + '".'); return; }
    const k = S.esel; if (k && k[0] === 'o') { const o = doc.openings.find((q) => q.id === +k.slice(1)); if (o) { setTool(o.kind === 'door' ? 'door' : 'window'); toast('Create Similar: place ' + (o.kind === 'door' ? 'door' : 'window') + '.'); return; } }
    if (k && k[0] === 'f') { setTool('floor'); return; } if (k && k[0] === 'c') { setTool('column'); return; }
    toast('Select a wall, door, floor or column, then click Create Similar.', 'err');
  }
  function delSel() { const lm = lvMulti(); if (lm) { const bad = lm.filter((id) => doc.levelUsed(id)), ok = lm.filter((id) => !doc.levelUsed(id)).slice(0, Math.max(0, doc.levels.length - 1)); S.lsel = null; S.lsx = []; if (ok.length) commit(() => ok.forEach((id) => doc.removeLevel(id))); if (bad.length || ok.length < lm.length) toast((bad.length ? 'Levels in use by walls were kept. ' : '') + 'At least one level must remain.', 'err'); renderAll(); if (!esMulti() && !S.esel) return; } const ms = esMulti(); if (ms) { S.es = []; for (const k of ms) { S.esel = k; delSelOne(); } S.esel = null; if (S.sel.length) { delSelOne(); return; } renderAll(); return; } delSelOne(); }
  function delSelOne() { if (isElev() && S.edsel && ((doc.edims || {})[S.view] || []).some((d) => d.id === S.edsel)) { const id = S.edsel, v = S.view; S.edsel = null; commit(() => doc.removeElevDim(v, id)); redraw(); return; } if (isSec() && S.sdsel && curSec() && (curSec().dims || []).some((d) => d.id === S.sdsel)) { const id = S.sdsel, sid = curSec().id; S.sdsel = null; commit(() => doc.removeSectionDim(sid, id)); vecRender(false); return; } if (S.esel && S.esel[0] === 'P') { CMD.revertparts(); return; } if (S.scsel && doc.scope(S.scsel)) { const id = S.scsel; S.scsel = null; commit(() => doc.removeScope(id)); toast('Scope box deleted.', 'ok'); return; } if (isSheet() && S.vpSel) { const id = S.vpSel; S.vpSel = null; commit(() => doc.removeViewport(curSheet().id, id)); return; } if (S.esel) { const k = S.esel, id = +k.slice(1); S.esel = null; commit(() => { if (k[0] === 'f') doc.removeFloor(id); else if (k[0] === 'c') doc.removeColumn(id); else if (k[0] === 't') doc.removeStair(id); else if (k[0] === 'r') doc.removeRailing(id); else if (k[0] === 'm') doc.removeRoom(id); else if (k[0] === 'a') doc.removeArea(id); else if (k[0] === 'q') doc.removeSep(id); else if (k[0] === 'n') doc.removeNote(id); else if (k[0] === 'k') doc.removeComp(id); else if (k[0] === 'g') doc.removeShaft(id); else if (k[0] === 'h') doc.removeWallCut(id); else if (k[0] === 'u') doc.removeUnder(id); else if (k[0] === 'v') doc.removeCurtain(id); else if (k[0] === 'l') doc.removeMLine(id); else if (k[0] === 'p') doc.removeRef(id); else if (k[0] === 'x') doc.removeText3d(id); else if (k[0] === 's') doc.removeSection(id); else doc.removeOpening(id); }); return; } if (S.lsel) { const id = S.lsel, l = doc.level(id); if (doc.levels.length <= 1) return toast('At least one level must remain.', 'err'); if (doc.levelUsed(id)) return toast(l.name + ' is in use by walls; move the walls to another level before deleting.', 'err'); S.lsel = null; commit(() => doc.removeLevel(id)); return; } if (S.dsel) { const id = S.dsel; S.dsel = null; commit(() => doc.removeDim(id)); return; } { const dm = dimMulti(); if (dm.length && !S.sel.length && !S.es.length) { S.dsx = []; commit(() => dm.forEach((id) => doc.removeDim(id))); renderAll(); return; } } if (S.gsel) { const id = S.gsel; S.gsel = null; commit(() => doc.removeGrid(id)); return; } if (!S.sel.length) return; const ids = S.sel.slice(); S.sel = []; commit(() => doc.removeWalls(ids)); }
  function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function newGroupFrom(cur) { const n = doc.groups.length, c = doc.group(cur) || doc.groups[0]; return doc.addGroup({ thickMm: c.thickMm, heightMm: c.heightMm, name: 'Wall ' + c.thickMm + ' (' + (n + 1) + ')', layers: JSON.parse(JSON.stringify(c.layers)), core: c.core.slice(), wrapIns: c.wrapIns, wrapEnd: c.wrapEnd, func: c.func }); }
  /* ===== Sửa loại tường (Edit Type) + Cấu tạo lớp (Edit Assembly) kiểu Revit ===== */
  const WRAPI = [['none', 'No wrap'], ['ext', 'Wrap outside'], ['int', 'Wrap inside'], ['both', 'Wrap both sides']], WRAPE = [['none', 'None'], ['ext', 'Exterior side'], ['int', 'Interior side']];
  const optList = (list, cur) => list.map(([v, l]) => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + esc(l) + '</option>').join('');
  function openWallType(gid0) {
    const old = document.getElementById('wtModal'); if (old) old.remove(); let gid = gid0; const m = document.createElement('div'); m.id = 'wtModal'; m.className = 'modal';
    const mats = (g) => { const L = g.layers, c = g.core, st = L.find((l) => l.struct) || L.slice(c[0], c[1]).find((l) => l.thick > 0) || L[0]; return st ? st.mat : ''; };
    function draw() {
      if (m.contains(document.activeElement)) document.activeElement.blur();
      const g = doc.group(gid), tr = (l, v) => '<tr><td class="tl">' + l + '</td><td class="tv">' + v + '</td></tr>', hd = (t) => '<tr class="th"><td colspan="2">' + t + '</td></tr>';
      m.innerHTML = '<div class="dlg" style="width:560px;min-width:0"><div class="dh">Type properties<button class="x" data-wt="close">✕</button></div><div class="db" style="display:block">'
        + '<table class="wtt"><tr><td class="tl">Family:</td><td><select disabled><option>Basic Wall</option></select></td><td></td></tr><tr><td class="tl">Type:</td><td><select data-wt="sel">' + doc.groups.map((x) => '<option value="' + x.id + '"' + (x.id === gid ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></td><td><button class="btn" data-wt="dup">Duplicate…</button> <button class="btn" data-wt="ren">Rename…</button></td></tr></table>'
        + '<div class="wtbox"><table class="wtp">' + hd('Construction') + tr('Layer assembly (Structure)', '<button class="btn" data-wt="edit">Edit…</button> <span class="mut">' + g.layers.length + ' layer</span>') + tr('Wrap at doors / openings', '<select data-wf="wrapIns">' + optList(WRAPI, g.wrapIns || 'none') + '</select>') + tr('Wrap at wall ends', '<select data-wf="wrapEnd">' + optList(WRAPE, g.wrapEnd || 'none') + '</select>') + tr('Width', '<span class="ro">' + g.thickMm + '</span>') + tr('Function', '<select data-wf="func">' + optList(Object.entries(MD.WALL_FN), g.func || 'ext') + '</select>')
        + hd('Graphics') + tr('Fill color at coarse level (plan)', '<input type="color" data-wf="color" value="' + g.color + '">') + hd('Materials (Materials and Finishes)') + tr('Structural material', '<button class="matb" data-wt="mat"><span class="msw" style="background:' + doc.matShade(mats(g)) + '"></span>' + esc(mats(g)) + '<span class="mdots">…</span></button>') + hd('Identity (Identity Data)') + tr('Type name', '<input type="text" data-wf="name" value="' + esc(g.name) + '">') + tr('Default height (mm)', '<input type="number" data-wf="heightMm" min="1" step="50" value="' + g.heightMm + '">') + tr('Assembly Code', '<select data-wf="ac"><option value="">&lt;none&gt;</option>' + (window.__bimAssemblyCodes ? window.__bimAssemblyCodes() : []).map((r) => '<option value="' + esc(r[0]) + '"' + (r[0] === g.ac ? ' selected' : '') + '>' + esc(r[0] + ' - ' + r[1]) + '</option>').join('') + '</select>') + tr('Assembly Description', '<span class="ro">' + esc(((window.__bimAssemblyCodes ? window.__bimAssemblyCodes() : []).find((r) => r[0] === g.ac) || [0, ''])[1]) + '</span>') + tr('Walls in use', doc.walls.filter((w) => w.grp === gid).length) + '</table></div>'
        + '<p class="vrerr" style="color:#9aa7bd">Changing type parameters updates all walls of the same type.</p></div><div class="df"><button class="btn" data-wt="close">Close</button></div></div>';
    }
    document.body.appendChild(m); draw();
    m.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.wt === 'sel') { gid = +t.value; draw(); return; } const k = t.dataset.wf; if (!k) return;
      if (k === 'name') { const v = t.value.trim(); if (!v) { draw(); return; } commit(() => doc.setGroup(gid, { name: v })); if (doc.duplicateName(gid)) toast('The type name duplicates another type, use a different name.', 'err'); }
      else if (k === 'heightMm') { const v = parseFloat(String(t.value).replace(',', '.')); if (!(v > 0)) { draw(); return; } commit(() => doc.setGroup(gid, { heightMm: v })); }
      else commit(() => doc.setGroup(gid, { [k]: t.value })); draw();
    });
    m.addEventListener('click', (e) => {
      if (e.target === m || e.target.closest('[data-wt=close]')) { m.remove(); renderAll(); return; } const a = e.target.closest('[data-wt]'); if (!a) return;
      if (a.dataset.wt === 'edit') openAssembly(gid, () => draw());
      if (a.dataset.wt === 'mat') { const g = doc.group(gid), L = g.layers, c = g.core, st = L.find((l) => l.struct) || L.slice(c[0], c[1]).find((l) => l.thick > 0) || L[0]; openMaterialBrowser({ pick: st.mat, done: (nm) => { if (nm && nm !== st.mat) commit(() => { const nl = L.map((l) => Object.assign({}, l)); nl[L.indexOf(st)].mat = nm; doc.setLayers(gid, nl, c.slice()); }); draw(); } }); }
      if (a.dataset.wt === 'dup') { const nm = window.prompt('New wall type name:', doc.group(gid).name + ' (2)'); if (!nm || !nm.trim()) return; let g; commit(() => { g = newGroupFrom(gid); doc.setGroup(g.id, { name: nm.trim() }); }); if (doc.duplicateName(g.id)) toast('The type name duplicates another type, rename it.', 'err'); gid = g.id; draw(); }
      if (a.dataset.wt === 'ren') { const nm = window.prompt('Rename wall type:', doc.group(gid).name); if (!nm || !nm.trim()) return; commit(() => doc.setGroup(gid, { name: nm.trim() })); draw(); }
    });
  }
  /* ===== Material Browser (như Revit): danh sách vật liệu dự án + Identity / Graphics / Appearance ===== */
  function patSvg(pat, col, w, h) {
    const P = MD.PATTERNS[pat], c = col || '#000'; let b = '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '"><rect width="' + w + '" height="' + h + '" fill="#fff" stroke="#8892a6"/>';
    if (P && P.solid) b += '<rect width="' + w + '" height="' + h + '" fill="' + c + '"/>';
    else if (P) for (const [ang, sp] of P) for (const [u, v] of MD.hatchLines([[0, 0], [w, 0], [w, h], [0, h]], ang, sp / 5)) b += '<line x1="' + u[0].toFixed(1) + '" y1="' + u[1].toFixed(1) + '" x2="' + v[0].toFixed(1) + '" y2="' + v[1].toFixed(1) + '" stroke="' + c + '" stroke-width="1"/>';
    return b + '</svg>';
  }
  function openMaterialBrowser(opt) {
    opt = opt || {}; const old = document.getElementById('matModal'); if (old) old.remove(); const snap0 = snapshot(), renames = []; let busy = false;
    const m = document.createElement('div'); m.id = 'matModal'; m.className = 'modal'; m.style.zIndex = 70;
    const st = { sel: opt.pick && doc.material(opt.pick) ? opt.pick : doc.materials[0].name, q: '', flt: 'all', tab: 'id' };
    const sw = (n) => { const x = doc.material(n); return '<span class="msw" style="background:' + doc.matShade(n) + (doc.matTransp(n) > 0 ? ';opacity:' + (1 - doc.matTransp(n) * 0.7).toFixed(2) : '') + '">' + (x && x.cut.pat !== 'None' ? '' : '') + '</span>'; };
    function draw() {
      if (m.contains(document.activeElement)) document.activeElement.blur();
      if (!doc.material(st.sel)) st.sel = doc.materials[0].name; const x = doc.material(st.sel), q = st.q.toLowerCase();
      const list = doc.materials.filter((y) => (!q || y.name.toLowerCase().includes(q) || y.cls.toLowerCase().includes(q)) && (st.flt === 'all' || doc.matUsage(y.name) > 0)).sort((a, b) => a.name.localeCompare(b.name));
      const tr = (l, v) => '<tr><td class="tl">' + l + '</td><td>' + v + '</td></tr>', tx = (k, v) => '<input type="text" data-mf="' + k + '" value="' + esc(v) + '">', hd = (t) => '<div class="mh">' + t + '</div>';
      const pc = (k, v, dis) => '<input type="color" data-mf="' + k + '" value="' + v + '"' + (dis ? ' disabled' : '') + '>', rg = (k, v, dis) => '<input type="range" min="0" max="100" step="1" data-mf="' + k + '" value="' + Math.round(v * 100) + '"' + (dis ? ' disabled' : '') + '> <span class="mut">' + Math.round(v * 100) + '</span>';
      const patSel = (k, v) => '<select data-mf="' + k + '">' + optList(Object.keys(MD.PATTERNS).map((p) => [p, p]), v) + '</select>';
      let body = '';
      if (st.tab === 'id') body = hd('Descriptive Information') + '<table class="mt">' + tr('Name', tx('name', x.name)) + tr('Description', tx('desc', x.desc)) + tr('Class', '<select data-mf="cls">' + optList(MD.MAT_CLASS.concat(MD.MAT_CLASS.includes(x.cls) ? [] : [x.cls]).map((p) => [p, p]), x.cls) + '</select>') + tr('Comments', tx('comments', x.comments)) + tr('Keywords', tx('keywords', x.keywords)) + '</table>'
        + hd('Product Information') + '<table class="mt">' + tr('Manufacturer', tx('mfr', x.mfr)) + tr('Model', tx('model', x.model)) + tr('Cost', tx('cost', x.cost)) + tr('URL', tx('url', x.url)) + '</table>' + hd('Revit Annotation Information') + '<table class="mt">' + tr('Keynote', tx('keynote', x.keynote)) + tr('Mark', tx('mark', x.mark)) + '</table>';
      else if (st.tab === 'gr') body = hd('Shading') + '<table class="mt">' + tr('Use Render Appearance for Shading', '<input type="checkbox" data-mf="useRender"' + (x.useRender ? ' checked' : '') + '>') + tr('Color', pc('shade.color', x.shade.color, x.useRender)) + tr('Transparency (0-100)', rg('shade.transp', x.shade.transp, x.useRender)) + '</table>'
        + hd('Surface Pattern') + '<table class="mt">' + tr('Foreground pattern', patSel('surf.pat', x.surf.pat)) + tr('Foreground color', pc('surf.color', x.surf.color)) + '<tr><td></td><td>' + patSvg(x.surf.pat, x.surf.color, 150, 44) + '</td></tr></table>'
        + hd('Cut Pattern (plan / section)') + '<table class="mt">' + tr('Foreground pattern', patSel('cut.pat', x.cut.pat)) + tr('Foreground color', pc('cut.color', x.cut.color)) + '<tr><td></td><td>' + patSvg(x.cut.pat, x.cut.color, 150, 44) + '</td></tr></table>';
      else body = hd('Render Appearance') + '<table class="mt">' + tr('Color', pc('app.color', x.app.color)) + tr('Gloss (0-100)', rg('app.gloss', x.app.gloss)) + tr('Transparency (0-100)', rg('app.transp', x.app.transp)) + '</table>'
        + '<div class="mprev" style="background:radial-gradient(circle at 35% 30%,#fff ' + Math.round(x.app.gloss * 18) + '%,' + x.app.color + ' ' + (35 + Math.round(x.app.gloss * 20)) + '%,#0007 130%);opacity:' + (1 - x.app.transp * 0.8).toFixed(2) + '"></div><p class="mut" style="font-size:11px">Color, gloss and transparency are used by the 3D view (shaded / realistic). Physical and Thermal assets are not available in this version.</p>';
      m.innerHTML = '<div class="dlg" style="width:820px;min-width:0"><div class="dh">Material Browser - ' + esc(x.name) + '<button class="x" data-mb="cancel">✕</button></div><div class="db" style="display:flex;gap:12px;align-items:stretch"><div class="mbl"><input type="search" data-mq placeholder="Search" value="' + esc(st.q) + '"><select data-mflt><option value="all"' + (st.flt === 'all' ? ' selected' : '') + '>Project Materials: All</option><option value="used"' + (st.flt === 'used' ? ' selected' : '') + '>Project Materials: Used in project</option></select>'
        + '<div class="mls">' + list.map((y) => '<div class="mrow' + (y.name === st.sel ? ' on' : '') + '" data-mn="' + esc(y.name) + '">' + sw(y.name) + '<span class="mname">' + esc(y.name) + '</span><span class="mut">' + doc.matUsage(y.name) + '</span></div>').join('') + (list.length ? '' : '<div class="mut" style="padding:8px">No material found</div>') + '</div>'
        + '<div class="mbb"><button class="btn" data-mb="new" title="New material">New</button><button class="btn" data-mb="dup" title="Duplicate the selected material">Duplicate</button><button class="btn" data-mb="del" title="Delete the selected material (only if it is not used)">Delete</button></div></div>'
        + '<div class="mbr"><div class="mtabs">' + [['id', 'Identity'], ['gr', 'Graphics'], ['ap', 'Appearance']].map(([k, t]) => '<button class="' + (st.tab === k ? 'on' : '') + '" data-mt="' + k + '">' + t + '</button>').join('') + '</div><div class="mbody">' + body + '</div></div></div>'
        + '<div class="df"><span class="mut" style="flex:1">' + (opt.pick !== undefined ? 'Selected: <b>' + esc(st.sel) + '</b>' : '') + '</span><button class="btn" data-mb="ok">OK</button><button class="btn ghost" data-mb="cancel">Cancel</button><button class="btn ghost" data-mb="apply">Apply</button></div></div>';
      const ls = $('.mls', m); if (ls && st.keep) ls.scrollTop = st.keep;
    }
    const finish = (ok) => {
      if (busy) return; busy = true; m.remove();
      if (ok) { if (snapshot() !== snap0) { S.undo.push(snap0); if (S.undo.length > 80) S.undo.shift(); S.redo = []; } } else restore(snap0);
      renderAll(); if (opt.done) opt.done(ok ? st.sel : null, ok ? renames : []);
    };
    document.body.appendChild(m); draw();
    m.addEventListener('input', (e) => { if (e.target.dataset.mq !== undefined) { st.q = e.target.value; const p = e.target.selectionStart; draw(); const i = $('[data-mq]', m); i.focus(); i.setSelectionRange(p, p); } });
    m.addEventListener('change', (e) => {
      const t = e.target; if (t.dataset.mflt !== undefined) { st.flt = t.value; draw(); return; } const k = t.dataset.mf; if (!k) return; const x = doc.material(st.sel); if (!x) return;
      if (k === 'name') { const v = t.value.trim(); if (v !== x.name) { if (!v || !doc.matRename(x.name, v)) toast(v ? 'A material with this name already exists.' : 'The name cannot be empty.', 'err'); else { renames.push([st.sel, v]); st.sel = v; } } draw(); return; }
      let val = t.type === 'checkbox' ? t.checked : t.type === 'range' ? (+t.value) / 100 : t.value, patch = {};
      if (k.includes('.')) { const [a, b] = k.split('.'); patch[a] = { [b]: val }; } else patch[k] = val;
      if (!doc.matSet(st.sel, patch)) toast('Invalid value.', 'err'); draw();
    });
    m.addEventListener('click', (e) => {
      const ls = $('.mls', m), keep = () => { st.keep = ls ? ls.scrollTop : 0; };
      const r = e.target.closest('[data-mn]'); if (r) { keep(); st.sel = r.dataset.mn; draw(); return; } const tb = e.target.closest('[data-mt]'); if (tb) { st.tab = tb.dataset.mt; draw(); return; }
      if (e.target === m) { finish(false); return; } const a = e.target.closest('[data-mb]'); if (!a) return; const k = a.dataset.mb;
      if (k === 'cancel') return finish(false); if (k === 'ok') return finish(true); if (k === 'apply') { S.undo.length && 0; renderAll(); toast('Applied.'); return; }
      if (k === 'new' || k === 'dup') { const base = k === 'dup' ? st.sel : null; let n = (base || 'New Material') + (base ? ' (2)' : ''), i = 2; while (doc.material(n)) n = (base || 'New Material') + ' (' + (++i) + ')'; const mm = doc.matAdd(n, base); if (mm) { st.sel = mm.name; st.q = ''; st.keep = 1e6; draw(); const l = $('.mls', m); if (l) l.scrollTop = st.keep = Math.max(0, ($('.mrow.on', m) || {}).offsetTop - 80 || 0); } return; }
      if (k === 'del') { if (doc.matUsage(st.sel) > 0) return toast('The material is used in the project, assign another material first.', 'err'); if (!doc.matDelete(st.sel)) return toast('Cannot delete this material.', 'err'); draw(); }
    });
  }
  function openAssembly(gid, done) {
    const old = document.getElementById('asmModal'); if (old) old.remove(); const g0 = doc.group(gid), m = document.createElement('div'); m.id = 'asmModal'; m.className = 'modal'; m.style.zIndex = 60;
    const d = { layers: JSON.parse(JSON.stringify(g0.layers)), core: g0.core.slice(), wrapIns: g0.wrapIns || 'none', wrapEnd: g0.wrapEnd || 'none', sample: g0.heightMm, sel: -1, prev: true };
    const items = () => { const it = [], n = d.layers.length; let p0 = false, p1 = false; for (let i = 0; i < n; i++) { if (!p0 && i >= d.core[0]) { it.push({ b: 0 }); p0 = true; } if (!p1 && i >= d.core[1]) { it.push({ b: 1 }); p1 = true; } it.push({ i }); } if (!p0) it.push({ b: 0 }); if (!p1) it.push({ b: 1 }); return it; };
    const apply = (it) => { const L = [], c = [0, 0]; let seen = 0; for (const x of it) { if (x.b === 0) c[0] = L.length; else if (x.b === 1) c[1] = L.length; else L.push(d.layers[x.i]); } d.layers = L; d.core = c; };
    const total = () => d.layers.reduce((a, l) => a + (+l.thick || 0), 0), fmt = (v) => (Math.round(v * 100) / 100).toString();
    function preview() {
      const T = total(); if (!(T > 0)) return ''; const W = 240, k = Math.min(W / T, 1.2), H = 150; let x = 10, out = '<svg viewBox="0 0 ' + (W + 20) + ' ' + (H + 40) + '" width="100%"><text x="10" y="12" fill="#9aa7bd" font-size="10">Exterior side</text><text x="' + (W + 10) + '" y="12" fill="#9aa7bd" font-size="10" text-anchor="end">Interior side</text>';
      d.layers.forEach((l, i) => { const w = l.thick * k; if (w <= 0) return; const inCore = i >= d.core[0] && i < d.core[1]; out += '<rect x="' + x.toFixed(1) + '" y="20" width="' + w.toFixed(1) + '" height="' + H + '" fill="' + doc.matShade(l.mat, '#999') + '" stroke="#111" stroke-width="' + (inCore ? 1.6 : 0.8) + '"/>'; if (w > 14) out += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H + 34) + '" fill="#cdd6e6" font-size="9" text-anchor="middle">' + fmt(l.thick) + '</text>'; x += w; });
      return out + '</svg><p class="mut" style="margin:2px 0 0;font-size:11px">Cross-section of the wall drawn to true thickness scale. Bold line = core.</p>';
    }
    function draw() {
      if (m.contains(document.activeElement)) document.activeElement.blur();
      const it = items(), matOpts = (cur) => Object.keys(MD.WMATS).map((n) => '<option' + (n === cur ? ' selected' : '') + '>' + esc(n) + '</option>').join(''), core = (i) => i >= d.core[0] && i < d.core[1];
      let rows = '', no = 0; it.forEach((x, di) => {
        const on = di === d.sel ? ' on' : '';
        if (x.b !== undefined) { rows += '<tr class="bd' + on + '" data-row="' + di + '"><td></td><td colspan="2"><b>Core boundary</b></td><td class="r">' + (x.b === 0 ? 'Outer layers ↑' : 'Inner layers ↓') + '</td><td colspan="3">0</td></tr>'; return; }
        const l = d.layers[x.i], c = core(x.i), ro = '';
        rows += '<tr class="' + on + (c ? ' core' : '') + '" data-row="' + di + '"><td>' + (++no) + '</td><td><select data-lf="fn" data-li="' + x.i + '">' + optList(Object.entries(MD.LAYER_FN), l.fn) + '</select></td><td><button class="matb" data-matb="' + x.i + '" title="Open the Material Browser"><span class="msw" style="background:' + doc.matShade(l.mat) + '"></span>' + esc(l.mat) + '<span class="mdots">…</span></button></td><td><input type="number" min="0" step="1" data-lf="thick" data-li="' + x.i + '" value="' + l.thick + '"></td>'
          + '<td class="c"><input type="checkbox" data-lf="wraps" data-li="' + x.i + '"' + (l.wraps ? ' checked' : '') + (c ? ' disabled' : '') + '></td><td class="c"><input type="checkbox" data-lf="struct" data-li="' + x.i + '"' + (l.struct ? ' checked' : '') + (c ? '' : ' disabled') + '></td><td class="c"><input type="checkbox" data-lf="variable" data-li="' + x.i + '"' + (l.variable ? ' checked' : '') + '></td></tr>';
      });
      const si = d.sel >= 0 ? it[d.sel] : null, isL = si && si.b === undefined, pos = d.sel;
      m.innerHTML = '<div class="dlg" style="width:' + (d.prev ? 900 : 700) + 'px;min-width:0"><div class="dh">Layer assembly (Edit Assembly) — ' + esc(g0.name) + '<button class="x" data-as="cancel">✕</button></div><div class="db" style="display:block"><div class="asw"><div class="asl">'
        + '<div class="ash"><span>Family: Basic Wall</span><span>Total thickness: <b>' + fmt(total()) + '</b> mm</span><label>Sample height <input type="number" data-as="sample" value="' + d.sample + '" style="width:70px"> mm</label></div>'
        + '<div class="mut cc">EXTERIOR SIDE</div><table class="asm"><tr><th></th><th>Function</th><th>Material</th><th>Thickness (mm)</th><th>Wrap</th><th>Structural material</th><th>Change</th></tr>' + rows + '</table><div class="mut cc">INTERIOR SIDE</div>'
        + '<div class="asb"><button class="btn" data-as="ins">Add layer</button><button class="btn" data-as="dupl"' + (isL ? '' : ' disabled') + '>Duplicate</button><button class="btn" data-as="del"' + (isL && d.layers.length > 1 ? '' : ' disabled') + '>Delete</button><button class="btn" data-as="up"' + (isL && pos > 0 ? '' : ' disabled') + '>Up</button><button class="btn" data-as="down"' + (isL && pos < it.length - 1 ? '' : ' disabled') + '>Down</button></div>'
        + '<div class="asd"><b>Default wrapping</b><label>At doors: <select data-as="wi">' + optList(WRAPI, d.wrapIns) + '</select></label><label>At wall ends: <select data-as="we">' + optList(WRAPE, d.wrapEnd) + '</select></label></div></div>'
        + (d.prev ? '<div class="asp">' + preview() + '</div>' : '') + '</div><p class="vrerr" id="asErr"></p></div><div class="df"><button class="btn ghost" data-as="prev">' + (d.prev ? '<< Hide preview' : 'Preview >>') + '</button><span style="flex:1"></span><button class="btn" data-as="ok">OK</button><button class="btn ghost" data-as="cancel">Cancel</button></div></div>';
    }
    document.body.appendChild(m); draw();
    m.addEventListener('change', (e) => {
      const t = e.target, k = t.dataset.lf;
      if (k) { const l = d.layers[+t.dataset.li]; if (k === 'thick') l.thick = parseFloat(String(t.value).replace(',', '.')) || 0; else if (k === 'fn' || k === 'mat') l[k] = t.value; else { l[k] = t.checked; if (k === 'struct' && t.checked) d.layers.forEach((o) => { if (o !== l) o.struct = false; }); } draw(); return; }
      if (t.dataset.as === 'sample') d.sample = parseFloat(t.value) || d.sample; else if (t.dataset.as === 'wi') d.wrapIns = t.value; else if (t.dataset.as === 'we') d.wrapEnd = t.value;
    });
    m.addEventListener('click', (e) => {
      const mb = e.target.closest('[data-matb]'); if (mb) { const li = +mb.dataset.matb, l0 = d.layers[li]; openMaterialBrowser({ pick: l0.mat, done: (nm, rn) => { for (const [o, n2] of rn) d.layers.forEach((y) => { if (y.mat === o) y.mat = n2; }); if (nm) l0.mat = nm; draw(); } }); return; }
      const row = e.target.closest('[data-row]'); if (row && !e.target.closest('input,select')) { d.sel = +row.dataset.row; draw(); return; }
      const a = e.target.closest('[data-as]'); if (e.target === m) return; if (!a || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return; const k = a.dataset.as, it = items(), si = d.sel >= 0 ? it[d.sel] : null, nl = () => ({ fn: 'struct', mat: 'Concrete', thick: 10, wraps: false, struct: false, variable: false });
      if (k === 'cancel') { m.remove(); return; } if (k === 'prev') { d.prev = !d.prev; draw(); return; }
      if (k === 'ins') { let at, region; if (!si) { at = d.core[1]; region = 'core'; } else if (si.b === 0) { at = d.core[0]; region = 'above'; } else if (si.b === 1) { at = d.core[1]; region = 'below'; } else { at = si.i + 1; region = si.i < d.core[0] ? 'above' : si.i < d.core[1] ? 'core' : 'below'; } d.layers.splice(at, 0, nl()); if (region === 'above') { d.core[0]++; d.core[1]++; } else if (region === 'core') d.core[1]++; d.sel = items().findIndex((x) => x.i === at); draw(); return; }
      if (k === 'dupl' && si && si.b === undefined) { const i = si.i, region = i < d.core[0] ? 'above' : i < d.core[1] ? 'core' : 'below'; d.layers.splice(i + 1, 0, Object.assign(JSON.parse(JSON.stringify(d.layers[i])), { struct: false })); if (region === 'above') { d.core[0]++; d.core[1]++; } else if (region === 'core') d.core[1]++; d.sel = items().findIndex((x) => x.i === i + 1); draw(); return; }
      if (k === 'del' && si && si.b === undefined && d.layers.length > 1) { const i = si.i; d.layers.splice(i, 1); if (i < d.core[0]) { d.core[0]--; d.core[1]--; } else if (i < d.core[1]) d.core[1]--; d.sel = -1; draw(); return; }
      if ((k === 'up' || k === 'down') && si && si.b === undefined) { const j = d.sel + (k === 'up' ? -1 : 1); if (j < 0 || j >= it.length) return; const t = it[d.sel]; it[d.sel] = it[j]; it[j] = t; apply(it); d.sel = j; draw(); return; }
      if (k === 'ok') {
        const err = $('#asErr', m), core = d.core.slice(), L = d.layers; if (!L.some((l, i) => i >= core[0] && i < core[1] && l.thick > 0)) { err.textContent = 'The core must have at least one layer with thickness > 0.'; return; }
        const run = () => doc.setLayers(gid, L, core) && (doc.setGroup(gid, { wrapIns: d.wrapIns, wrapEnd: d.wrapEnd }), true), snap = snapshot(), ok = run(); restore(snap);
        if (!ok) { err.textContent = 'Invalid construction: layers (except membranes) must have thickness > 0 and total thickness ≥ 1 mm.'; return; }
        commit(run); m.remove(); if (done) done(); return;
      }
    });
  }
  const CMD = {
    wjoin: () => { wjClose(); setTool('wjoin'); toast('Wall Joins: click a corner where two walls meet.'); }, wallcut: () => wcStart(), select: () => setTool('select'), flipHand: () => { S.ohand = -(S.ohand || 1); redraw(); }, sectiontool: () => setTool('section'), scopetool: () => setTool('scope'), scopes: () => openScopes(), depthclip: () => openDepthClip(), erot: () => elemOp(true), secflip: () => { const k = S.esel; if (!k || k[0] !== 's') return toast('Select a section line, then click Flip Section.', 'err'); const sc = doc.section(+k.slice(1)); if (!sc) return; commit(() => doc.setSection(sc.id, { flip: !sc.flip })); toast('Flipped the section: now looking to the ' + (sc.flip ? 'right' : 'left') + ' of the cut line.'); }, railFloor: () => { const k = S.esel; if (!k || k[0] !== 'f') return toast('Select a floor, then click Railing around floor.', 'err'); const f = doc.floor(+k.slice(1)); commit(() => { doc.railsAroundFloor(f, S.rdef); }); }, stairL: () => { S.sdef.form = 'L'; setTool('stair'); }, stairU: () => { S.sdef.form = 'U'; setTool('stair'); }, rampTool: () => { S.sdef.form = 'ramp'; setTool('stair'); }, comptool: () => setTool('comp'), joingeo: () => setTool('joingeo'), unjoingeo: () => setTool('unjoingeo'), jswitch: () => setTool('jswitch'), inspdf: () => pickFile('.pdf,application/pdf', async (f) => { try { toast('Reading PDF…', 'ok'); const lib = await loadPdfLib(), buf = await f.arrayBuffer(), pdf = await lib.getDocument({ data: buf }).promise, pg = await pdf.getPage(1), v1 = pg.getViewport({ scale: 1 }), sc = Math.min(3, 3000 / v1.width), vp = pg.getViewport({ scale: sc }), cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height); const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); await pg.render({ canvasContext: cx, viewport: vp }).promise; const data = cv.toDataURL('image/jpeg', 0.88), w = v1.width * 25.4 / 72, h = v1.height * 25.4 / 72; commit(() => { const u = doc.addUnder('img', { name: f.name + ' (tr.1)', data, w, h, base: S.planLevel }); S.esel = 'u' + u.id; }); setView('plan'); toast('Inserted page 1 of the PDF at paper size (1:1). Multiply Width/Height by the drawing scale (e.g. 100 for 1:100) in properties.', 'ok'); } catch (x) { toast('Could not insert PDF: ' + x.message, 'err'); } }), cgridtool: () => setTool('cgrid'), cmulltool: () => setTool('cmull'), facetool: () => { S.fkind = 'face'; setTool('face'); }, dormertool: () => setTool('dormer'), verttool: () => { S.fkind = 'vert'; setTool('face'); renderAll(); }, grouptool: () => { setTool('mgroup'); S.gp = []; renderAll(); }, mgmake: () => { const keys = (S.gp || []).filter(memberOk); if (keys.length < 2) return toast('Select at least 2 objects (click each one), then Enter.', 'err'); let g; commit(() => { g = doc.addMGroup(keys); }); if (!g) return toast('Could not create the group.', 'err'); S.gp = null; setTool('select'); selectMGroup(g.id); toast('Created ' + g.name + ' (' + g.members.length + ' objects). Alt+click a member to select the group again.', 'ok'); }, insimg: () => pickFile('.png,.jpg,.jpeg,.gif,.webp,.bmp', (f) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const w = 10000, h = w * im.naturalHeight / im.naturalWidth; commit(() => { const u = doc.addUnder('img', { name: f.name, data: r.result, w, h, base: S.planLevel }); S.esel = 'u' + u.id; }); setView('plan'); toast('Image inserted (10 m wide) — adjust Width/Height in properties to the correct scale.', 'ok'); }; im.onerror = () => toast('Could not read the image.', 'err'); im.src = r.result; }; r.readAsDataURL(f); }), inscad: () => pickFile('.dxf,.dwg', (f) => { if (/\.dwg$/i.test(f.name)) return toast('DWG is a closed format — save as DXF (text) and insert again.', 'err'); const r = new FileReader(); r.onload = () => { const lines = MD.parseDxf(r.result); if (!lines.length) return toast('No objects could be read (only LINE, POLYLINE, CIRCLE, ARC in text DXF are supported).', 'err'); commit(() => { const u = doc.addUnder('cad', { name: f.name, lines, base: S.planLevel }); S.esel = 'u' + u.id; }); setView('plan'); toast('CAD inserted: ' + lines.length + ' objects.', 'ok'); }; r.readAsText(f); }), shafttool: () => openStart('shaft'), curtaintool: () => setTool('curtain'), wallopen: () => wcStart(), t3dtool: () => setTool('t3d'), mlinetool: () => setTool('mline'), reftool: () => setTool('ref'), wpshow: () => { S.showRefs = !S.showRefs; redraw(); }, aligntool: () => setTool('align'), offsettool: () => setTool('offset'), splittool: () => setTool('split'), trimtool: () => setTool('trim'), arraytool: () => setTool('array'),
    wrot: () => { const deg = parseFloat(($('#rotAng') || {}).value); if (S.sel.length) { commit(() => { doc.rotateWalls(S.sel, Number.isFinite(deg) ? deg : 90); }); } else if (S.esel) elemOp(true); else toast('Select the wall or object to rotate.', 'err'); },
    wmirv: () => { if (S.sel.length) commit(() => { doc.mirrorWalls(S.sel, 'v'); }); else if (S.esel) elemOp(false); else toast('Select the wall or object to mirror.', 'err'); },
    wmirh: () => { if (S.sel.length) commit(() => { doc.mirrorWalls(S.sel, 'h'); }); else toast('Select the wall to mirror horizontally.', 'err'); },
    arrayApply: () => {
      const A = S.arr, n = Math.max(2, A.n | 0);
      if (S.sel.length) { const ids = S.sel.slice(), c = A.mode === 'rad' ? [A.cx, A.cy] : null; commit(() => { for (let i = 1; i < n; i++) { if (A.mode === 'lin') doc.copyWallsXf(ids, (p) => [p[0] + A.dx * i, p[1] + A.dy * i]); else { const a = A.ang * i * Math.PI / 180, co = Math.cos(a), si = Math.sin(a); doc.copyWallsXf(ids, (p) => [c[0] + (p[0] - c[0]) * co - (p[1] - c[1]) * si, c[1] + (p[0] - c[0]) * si + (p[1] - c[1]) * co]); } } }); }
      else if (S.esel) { if (A.mode !== 'lin') return toast('Radial array applies to walls only. Use Linear array for columns, floors, stairs...', 'err'); const k = S.esel; commit(() => { for (let i = 1; i < n; i++) moveElemUI(k, [A.dx * i, A.dy * i], true); }); }
      else toast('Select the wall or object to array.', 'err');
    },
    roomtool: () => setTool('room'), ntext: () => setTool('ntext'), ntag: () => setTool('ntag'), nelev: () => setTool('nelev'), ncoord: () => setTool('ncoord'), nslope: () => setTool('nslope'), nrad: () => setTool('nrad'), ndia: () => setTool('ndia'), nang: () => setTool('nang'), narc: () => setTool('narc'), areatool: () => setTool('area'), septool: () => setTool('sep'), areabnd: () => { S.fsub = 'area'; setTool('floor'); syncTools(); renderProps(); }, tagrooms: () => { commit(() => { for (const r of doc.rooms) if (r.base === S.planLevel) r.tag = true; for (const r of doc.areas) if (r.base === S.planLevel) r.tag = true; }); }, stairtool: () => { S.sdef.form = 'straight'; setTool('stair'); }, railtool: () => setTool('railing'), roofTool: () => { S.fsub = 'roof'; setTool('floor'); syncTools(); renderProps(); }, ceilTool: () => { S.fsub = 'ceiling'; if (S.view === 'plan' && !S.cpv) { setView('plan', true, S.planLevel, true); toast('Switched to the Ceiling Plan of this level (ceilings are placed there).'); } setTool('ceilplace'); syncTools(); renderProps(); }, ceilAuto: () => { S.fsub = 'ceiling'; if (S.view === 'plan' && !S.cpv) setView('plan', true, S.planLevel, true); setTool('ceilplace'); syncTools(); renderProps(); }, ceilSketch: () => { S.fsub = 'ceiling'; if (S.view === 'plan' && !S.cpv) setView('plan', true, S.planLevel, true); openStart('ceiling', null, null); }, topoTool: () => { S.fsub = 'topo'; setTool('floor'); syncTools(); renderProps(); }, massTool: () => { S.fsub = 'mass'; setTool('floor'); syncTools(); renderProps(); }, propTool: () => { S.fsub = 'prop'; setTool('floor'); syncTools(); renderProps(); }, siteComp: () => sampleGo('Cay_xanh'), parkComp: () => sampleGo('O_do_xe'), emir: () => elemOp(false), newsheet: () => { let sh; commit(() => { sh = doc.addSheet({ project: doc.name }); }); S.bTab = 'sheets'; setView('sheet:' + sh.id); toast('Created ' + sh.number + '. Choose a view in the Properties panel, then click Place on sheet.', 'ok'); }, doortool: () => setTool('door'), windowtool: () => setTool('window'), columntool: () => setTool('column'), floortool: () => { S.fsub = null; setTool('floor'); }, floorFromWalls: () => { const lp = doc.loopFromWalls(S.sel); if (!lp) return toast('Select walls forming a closed loop (joined end to end), then click From walls.', 'err'); S.fp = null; finishFloor(lp, S.sel.slice()); }, leveltool: () => { if (S.view === 'plan' || S.view === '3d') setView('front'); setTool('level'); }, moveTool: () => { if (!hasSelection() && !S.esel) toast('Select objects first, then click Move (MV).', 'err'); setTool('move'); }, copyTool: () => { if (!hasSelection() && !S.esel) toast('Select objects first, then click Copy (CO).', 'err'); setTool('copy'); }, paste: startPaste,
    mtypetool: () => { endDraft(); setTool('mtype'); toast('Match Type: click the source object, then the objects to change to the same type.'); }, trimmtool: () => { endDraft(); setTool('trimm'); toast('Multiple trim: click the boundary wall, then click the walls to trim/extend to it.'); }, splitgtool: () => { endDraft(); setTool('splitg'); }, measuretool: () => { endDraft(); setTool('measure'); toast('Measure: click the first point, then the second point.'); },
    mirpicktool: () => { if (!S.sel.length) return toast('Select the wall to mirror first, then click this button again.', 'err'); setTool('mirpick'); toast('Click the wall to use as the mirror axis.'); }, mirdrawtool: () => { if (!S.sel.length) return toast('Select the wall to mirror first, then click this button again.', 'err'); setTool('mirdraw'); toast('Click two points to draw the mirror axis.'); },
    pinsel: () => { const k = selOrWarn('Select the object to pin.'); if (!k) return; let n = 0; commit(() => { n = doc.setPin(k, true); }); toast(n ? 'Pinned ' + n + ' objects: cannot be moved/edited/deleted until unpinned.' : 'The object is already pinned.', n ? 'ok' : ''); },
    unpinsel: () => { const k = selOrWarn('Select the object to unpin.'); if (!k) return; let n = 0; commit(() => { n = doc.setPin(k, false); }); toast(n ? 'Unpinned ' + n + ' objects.' : 'The object is not pinned.', n ? 'ok' : ''); },
    hidesel: () => { const k = selOrWarn('Select the object to hide.'); if (!k) return; S.iso = null; S.hk = Array.from(new Set(S.hk.concat(k))); S.hst++; setSel([]); S.esel = null; rebuild(); renderAll(); toast('Temporarily hidden ' + k.length + ' objects. Use "Restore hidden/isolated" to show again.'); },
    isosel: () => { const k = selOrWarn('Select the object to isolate.'); if (!k) return; S.hk = []; S.iso = k.slice(); S.hst++; rebuild(); renderAll(); toast('Isolate ' + k.length + ' objects: other objects are temporarily hidden.'); },
    hideinview: () => { const k = selOrWarn('Select the object(s) to hide in this view.'); if (!k) return; const vp = doc.viewProp(vkey()); commit(() => doc.setViewProp(vkey(), { hid: Array.from(new Set((vp.hid || []).concat(k))) })); S.hst++; setSel([]); S.esel = null; S.es = []; rebuild(); renderAll(); toast('Hidden in this view: ' + k.length + ' object(s). Use Reveal Hidden Elements to see and unhide them.', 'ok'); },
    hidecatinview: () => { const k = selOrWarn('Select an object: its whole category is hidden in this view.'); if (!k) return; const CATS = { w: 'walls', o: null, f: 'floors', c: 'columns', t: 'stairs', r: 'railings', k: 'comps', v: 'curtains' }; const cats = new Set(); for (const x of k) { const e = doc.elemOf(x); const c = x[0] === 'o' ? (e && e.kind === 'door' ? 'doors' : 'windows') : CATS[x[0]]; if (c) cats.add(c); } if (!cats.size) return toast('This category cannot be hidden here.', 'err'); const vp = doc.viewProp(vkey()), v = Object.assign({}, vp.vis); for (const c of cats) v[c] = false; commit(() => doc.setViewProp(vkey(), { vis: v })); S.hst++; setSel([]); S.esel = null; rebuild(); renderAll(); toast('Category hidden in this view: ' + [...cats].join(', ') + '.', 'ok'); },
    revealhid: () => { const vp = doc.viewProp(vkey()); commit(() => doc.setViewProp(vkey(), { reveal: !vp.reveal })); S.hst++; rebuild(); renderAll(); toast(!vp.reveal ? 'Reveal Hidden Elements: hidden elements appear in magenta. Select them and click Unhide in View.' : 'Reveal Hidden Elements off.', 'ok'); },
    unhideinview: () => { const k = selOrWarn('Turn on Reveal Hidden Elements, select the element(s), then Unhide in View.'); if (!k) return; const vp = doc.viewProp(vkey()), h = (vp.hid || []).filter((x) => !k.includes(x)); if (h.length === (vp.hid || []).length) return toast('The selection is not hidden in this view.', 'err'); commit(() => doc.setViewProp(vkey(), { hid: h })); S.hst++; rebuild(); renderAll(); toast('Unhidden.', 'ok'); },
    applytemp: () => { if (!S.iso && !(S.hk && S.hk.length)) return toast('There is no temporary hide/isolate to apply.', 'err'); const vp = doc.viewProp(vkey()), VD = window.KMBim.viewdisplay, all = []; const add = (arr, p) => { for (const e of arr) all.push({ id: p + e.id, category: p }); }; add(doc.walls, 'w'); add(doc.openings, 'o'); add(doc.floors, 'f'); add(doc.columns, 'c'); add(doc.stairs, 't'); add(doc.railings, 'r'); add(doc.comps || [], 'k'); add(doc.curtains || [], 'v'); let v = { display: VD.normalize({ hiddenElementIds: vp.hid || [] }) }; v = VD.ops.setTemp(v, S.iso ? 'isolateElement' : 'hideElement', S.iso || S.hk, []); v = VD.ops.applyTemp(v, all); commit(() => doc.setViewProp(vkey(), { hid: v.display.hiddenElementIds })); S.hk = []; S.iso = null; S.hst++; rebuild(); renderAll(); toast('Applied: the temporary hide/isolate is now permanent in this view.', 'ok'); },
    tvptoggle: () => { if (!S.tvp) { S.tvp = JSON.stringify(doc.viewProp(vkey())); S.tvpKey = vkey(); renderVcb(); toast('Temporary View Properties on: changes to style, detail level, etc. are temporary. Click again to restore or apply.', 'ok'); return; } askForm('Temporary View Properties', [{ k: 'a', label: 'Action', type: 'select', options: [['restore', 'Restore View Properties (discard temporary changes)'], ['apply', 'Apply Temporary Properties to View (keep changes)']], value: 'restore' }], (v) => { const key = S.tvpKey, snap = JSON.parse(S.tvp); S.tvp = null; if (v.a === 'restore') { const cur = doc.viewProp(key); const patch = {}; for (const k of Object.keys(cur)) if (!(k in snap)) patch[k] = undefined; Object.assign(patch, snap); commit(() => doc.setViewProp(key, patch)); rebuild(); } renderAll(); toast(v.a === 'restore' ? 'View properties restored.' : 'Temporary properties applied to the view.', 'ok'); }); },
    hidereset: () => { if (!S.iso && !S.hk.length) return toast('Nothing is temporarily hidden.'); S.hk = []; S.iso = null; S.hst++; rebuild(); renderAll(); toast('All elements are shown again.', 'ok'); },
    scalesel: () => { const k = selOrWarn('Select the wall/column/component to scale.'); if (!k) return; if (!view2or3()) return toast('Scale in Plan or 3D.', 'err'); askForm('Scale', [{ k: 'f', label: 'Factor (1 = unchanged; 2 = double)', value: 1, step: 0.05 }, { k: 'o', label: 'Scale center', type: 'select', value: 'c', options: [['c', 'Selection center'], ['z', 'Origin (0,0)']] }], (v) => { let c = [0, 0]; if (v.o === 'c') { const ps = k.map((q) => doc.elemCenter(q)).filter(Boolean); if (ps.length) c = [ps.reduce((a, q) => a + q[0], 0) / ps.length, ps.reduce((a, q) => a + q[1], 0) / ps.length]; } let ok = false; commit(() => { ok = doc.scaleElems(k, c, v.f); }); if (!ok) toast('Cannot scale (invalid factor or the door no longer fits).', 'err'); }); },
    wprofile: () => openWallProfile(), wresetprof: () => { const ws = S.sel.map((i) => doc.wall(i)).filter((x) => x && x.prof); if (!ws.length) return toast('The selected wall has no custom profile.', 'err'); commit(() => { for (const x of ws) doc.setWallProfile(x.id, null); }); toast('Profile reset to the rectangle.'); },
    attachtop: () => attachDlg('top'), attachbase: () => attachDlg('base'),
    detachtop: () => { if (!S.sel.length) return toast('Select the wall to detach.', 'err'); let n = 0; commit(() => { n = doc.attachWalls(S.sel, 'top', null); }); toast(n ? 'Detached the top.' : 'The wall top is not attached.', n ? 'ok' : ''); },
    detachbase: () => { if (!S.sel.length) return toast('Select the wall to detach.', 'err'); let n = 0; commit(() => { n = doc.attachWalls(S.sel, 'base', null); }); toast(n ? 'Detached the base.' : 'The wall base is not attached.', n ? 'ok' : ''); },
    pickhost: () => { if (!(S.esel && S.esel[0] === 'o')) return toast('Select a door or window first.', 'err'); if (S.view !== 'plan') setView('plan'); S.phId = +S.esel.slice(1); setTool('pickhost'); },
    detachwalls: () => { if (!S.sel.length) return toast('Select the wall to detach.', 'err'); let n = 0; commit(() => { n = doc.attachWalls(S.sel, 'top', null) + doc.attachWalls(S.sel, 'base', null); }); toast(n ? 'Detached top/base.' : 'The wall is not attached.', n ? 'ok' : ''); },
    overrides: () => { const k = selOrWarn('Select the wall whose graphics to override in this view.'); if (!k) return; const vk = vkey(), cur = ((doc.viewProp(vk).ov || {})[k[0]]) || {}; askForm('Graphic overrides — ' + k.length + ' objects (this view only)', [{ k: 'color', label: 'Line/fill color', type: 'color', value: cur.color || '#ff8a3d' }, { k: 'w', label: 'Line weight (px, 0 = keep)', value: cur.w || 0, step: 0.5 }, { k: 'clear', label: 'Action', type: 'select', value: 'set', options: [['set', 'Apply override'], ['clear', 'Clear overrides']] }], (v) => { commit(() => { doc.setOverride(vk, k, v.clear === 'clear' ? null : { color: v.color, w: v.w }); }); }); },
    clipcopy: copyToClip, clipcut: () => { if (!hasSelection()) return toast('Select an object, then click Cut.', 'err'); copyToClip(true); }, pastesame: pasteSame, pasteviews: pasteViews, pastelv: () => pasteLevels(true), pastepick: () => pasteLevels(false), createsimilar: createSimilarSel,
    createparts: () => { const ids = S.sel.length ? S.sel.slice() : S.esel && S.esel[0] === 'P' ? [+S.esel.slice(1).split('.')[0]] : []; if (!ids.length) return toast('Select the wall(s), then click Create Parts.', 'err'); let n = 0; commit(() => { n = doc.createParts(ids); }); toast(n ? n + ' wall(s) divided into parts by layer. Set Parts Visibility to Show Parts or Show Both in View Properties.' : 'Nothing to divide: the wall already has parts, or it is a curved wall (not supported yet).', n ? 'ok' : 'err'); },
    revertparts: () => { const ids = S.sel.length ? S.sel.slice() : S.esel && S.esel[0] === 'P' ? [+S.esel.slice(1).split('.')[0]] : []; if (!ids.length) return toast('Select the wall or part to revert.', 'err'); let n = 0; if (S.esel && S.esel[0] === 'P') { S.esel = null; setSel(ids); } commit(() => { n = doc.revertParts(ids); }); toast(n ? 'Reverted to the original wall.' : 'This wall has no parts.', n ? 'ok' : 'err'); }, wall: () => setTool('wall'), gridtool: () => setTool('grid'), delete: delSel, undo, redo, fit,
    mgLineWeights: () => {
      const LW = window.KMBim.lineweight, old = document.getElementById('lwModal'); if (old) old.remove();
      const T = JSON.parse(JSON.stringify(LW.norm(doc.mng && doc.mng.lineWeights))); let tab = 'model';
      const m = document.createElement('div'); m.id = 'lwModal'; m.className = 'modal';
      const cell = (g, i, v) => '<td><input data-lw="' + g + '" data-i="' + i + '" value="' + v.toFixed(4) + ' mm" style="width:100%;box-sizing:border-box;border:0;background:transparent;font-size:12px;padding:1px 3px"></td>';
      const draw = () => {
        const sc = T.scales.slice().sort((x, y) => x - y); let h;
        if (tab === 'model') h = '<p style="font-size:12px;margin:0 0 8px">Model line weights control line widths for objects like walls and windows in orthographic views. They depend on view scale. There are 16 model line weights. Each can be given a size for each view scale. Click on a cell to change line width.</p><div style="display:flex;gap:10px"><div style="max-height:380px;overflow:auto;flex:1"><table class="lwt" style="border-collapse:collapse;font-size:12px"><tr><th></th>' + sc.map((n) => '<th>1 : ' + n + '</th>').join('') + '</tr>' + Array.from({ length: 16 }, (_, i) => '<tr><th>' + (i + 1) + '</th>' + sc.map((n) => cell('m' + n, i, T.model[n][i])).join('') + '</tr>').join('') + '</table></div><div style="display:flex;flex-direction:column;gap:6px"><button class="btn" data-lwb="add">Add...</button><button class="btn ghost" data-lwb="del">Delete</button></div></div>';
        else { const k = tab === 'persp' ? 'persp' : 'annot'; h = '<p style="font-size:12px;margin:0 0 8px">' + (tab === 'persp' ? 'Perspective model line weights control line widths for objects like walls and windows in perspective views.' : 'Annotation line weights control line widths for objects like sections and dimensions. They are independent of view scale and projection method.') + ' There are 16 line weights. Click on a cell to change line width.</p><div style="max-height:380px;overflow:auto"><table class="lwt" style="border-collapse:collapse;font-size:12px">' + Array.from({ length: 16 }, (_, i) => '<tr><th>' + (i + 1) + '</th>' + cell(k, i, T[k][i]) + '</tr>').join('') + '</table></div>'; }
        m.querySelector('.db').innerHTML = h; for (const b of m.querySelectorAll('[data-lwt]')) b.classList.toggle('on', b.dataset.lwt === tab);
      };
      m.innerHTML = '<div class="dlg" style="min-width:0;width:760px"><div class="dh">Line Weights<button class="x" data-lwb="x">✕</button></div><div style="display:flex;gap:2px;padding:6px 10px 0"><button class="btn ghost" data-lwt="model">Model Line Weights</button><button class="btn ghost" data-lwt="persp">Perspective Line Weights</button><button class="btn ghost" data-lwt="annot">Annotation Line Weights</button></div><div class="db" style="display:block"></div><div class="df"><button class="btn" data-lwb="ok">OK</button><button class="btn ghost" data-lwb="x">Cancel</button><button class="btn ghost" data-lwb="apply">Apply</button></div></div>';
      document.body.appendChild(m); draw();
      const apply = () => { commit(() => { doc.mng.lineWeights = JSON.parse(JSON.stringify(T)); }); planHtmlLast = ''; dirty = true; redraw(); };
      m.addEventListener('change', (e) => { const t = e.target; if (!t.dataset || !t.dataset.lw) return; const v = parseFloat(String(t.value).replace(',', '.')), i = +t.dataset.i, g = t.dataset.lw; if (!(v > 0 && v <= 50)) { toast('Line width must be between 0 and 50 mm.', 'err'); return draw(); } if (/^m\d/.test(g)) T.model[g.slice(1)][i] = v; else T[g][i] = v; draw(); });
      m.addEventListener('click', (e) => {
        const tb = e.target.closest('[data-lwt]'); if (tb) { tab = tb.dataset.lwt; return draw(); }
        const b = e.target.closest('[data-lwb]'); if (!b) { if (e.target === m) m.remove(); return; }
        const op = b.dataset.lwb;
        if (op === 'add') { const n = parseFloat(prompt('New view scale  1 :', '25')); if (!(n >= 1) || T.scales.includes(n)) return n ? toast('Invalid or duplicate scale.', 'err') : 0; const sc = T.scales.slice().sort((x, y) => x - y), ref = sc.reduce((a, s) => Math.abs(Math.log(s / n)) < Math.abs(Math.log(a / n)) ? s : a, sc[0]); T.scales.push(n); T.model[n] = T.model[ref].slice(); return draw(); }
        if (op === 'del') { if (T.scales.length <= 1) return toast('At least one scale column is required.', 'err'); const n = parseFloat(prompt('Delete the column of scale  1 :', String(T.scales.slice().sort((x, y) => x - y)[0]))); if (!T.scales.includes(n)) return; T.scales = T.scales.filter((s) => s !== n); delete T.model[n]; return draw(); }
        if (op === 'ok') { apply(); m.remove(); } else if (op === 'apply') { apply(); toast('Line weights applied.', 'ok'); } else m.remove();
      });
    },
    thin: () => { S.thin = !S.thin; planHtmlLast = ''; dirty = true; syncTools(); redraw(); toast(S.thin ? 'Thin lines: all lines have the same thin weight.' : 'Line weights on: cut walls show bold lines.'); },
    v3d: () => setView('3d'), vplan: () => setView('plan'), vfront: () => setView('front'), vright: () => setView('right'), vback: () => setView('back'), vleft: () => setView('left'),
    lang: () => { if (window.KMI18n) { KMI18n.toggle(); KMI18n.btn(); } },
    grid: () => toggle('showGrid'), edges: () => toggle('showEdges'), wire: () => toggle('wire'), persp: () => toggle('persp3d'), viewrange: openViewRange, vv: openVV, snapGrid: () => toggle('snapGrid'), snapWall: () => toggle('snapWall'), ortho: () => toggle('ortho'),
    open: () => $('#fileIn').click(), loadfam: () => $('#famIn').click(), famlib: () => famLibDialog(), newfam: () => openFamilyEditor(null),
    editfam: () => { const E = S.esel && S.esel[0] === 'k' ? elemOf(S.esel) : null; if (E && E.kind === 'fam') return openFamilyEditor(E.fam); const names = doc.familyNames(); if (names.length === 1) return openFamilyEditor(names[0]); toast(names.length ? 'Select a family component first, or double-click a family in Project Browser ▸ Families.' : 'No family in the project. Use Load Family or Sample Families.', 'err'); },
    save: () => download((doc.name || 'bim') + '.kbm', new Blob([JSON.stringify(Object.assign({ kbm: 1 }, doc.toJSON()), null, 1)], { type: 'application/json' })),
    png: () => { if (isSheet()) { exportSheet('svg'); return; } if (isSec()) { const sc = curSec(), o = DR.toSvg(DR.render(doc, { kind: 'section', section: sc, flip: sc.flip }, { viewProp: doc.viewProp(vkey()) }), doc.viewProp(vkey()).scale || 100); download(sc.name + '.svg', new Blob([o.svg], { type: 'image/svg+xml' })); return; } if (!renderer) return; dirty = true; placeCamera(); renderer.render(scene, cam); canvas.toBlob((b) => b && download((doc.name || 'bim') + '.png', b), 'image/png'); },
    new: () => { if (doc.walls.length && !window.confirm('Create a new project? Unsaved walls will be lost.')) return; endDraft(); doc = new MD.BimDoc(); S.sel = []; S.tabs = []; S.cur = doc.groups[0].id; S.undo = []; S.redo = []; changed(); fit(); runHK('loaded'); },
    addgroup: () => { let g; commit(() => { g = newGroupFrom(S.cur); }); S.cur = g.id; renderAll(); setTool('wall'); }
  };
  function toggle(k) { S[k] = !S[k]; if (k === 'wire' || k === 'showEdges' || k === 'showGrid') rebuild(); syncTools(); redraw(); }
  $('#famIn').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const r = new FileReader(); r.onload = () => openKbfText(r.result, f.name); r.readAsText(f); });
  $('#fileIn').addEventListener('change', (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const r = new FileReader(); r.onload = () => { try { const raw = JSON.parse(r.result); if (raw && raw.kbf !== undefined && raw.family) { openKbfText(r.result, f.name); return; } const d = MD.BimDoc.fromJSON(raw); endDraft(); doc = d; S.sel = []; S.tabs = []; S.cur = doc.groups[0].id; S.undo = []; S.redo = []; changed(); fit(); runHK('loaded'); toast('Opened ' + f.name, 'ok'); } catch (x) { toast('Could not read the file: ' + x.message, 'err'); } };
    r.readAsText(f);
  });
  document.addEventListener('click', (e) => { const fe0 = e.target.closest('#props [data-fedit]'); if (fe0) { openFamilyEditor(fe0.dataset.fedit); return; } const jb = e.target.closest('[data-jact]'); if (jb) { const a = jb.dataset.ja, b = jb.dataset.jb; commit(() => { if (jb.dataset.jact === 'unjoin') doc.removeJoin(a, b); else doc.switchJoin(a, b); }); return; } if (e.target.closest('[data-cgreset]') && S.esel && S.esel[0] === 'v') { const id = +S.esel.slice(1); commit(() => doc.resetCurtainGrid(id)); return; } const ga = e.target.closest('[data-gact]'); if (ga) { const a = ga.dataset.gact, g = doc.mgroup(S.mgs); if (a === 'make') { CMD.mgmake(); return; } if (!g) return; if (a === 'move' || a === 'copy') groupMove(g.id, [S.gdx, S.gdy], a === 'copy'); else if (a === 'ungroup') { commit(() => doc.removeMGroup(g.id)); S.mgs = null; renderAll(); } else if (a === 'del') { const mem = g.members.filter(memberOk); commit(() => { for (const k of mem) doc.removeKey(k); doc.removeMGroup(g.id); }); S.mgs = null; S.esel = null; S.sel = []; renderAll(); } return; } const te = e.target.closest('[data-tyedit]'); if (te) { const c = te.dataset.tyedit; openTypeDlg(c, +te.dataset.tyid || (c === 'column' ? S.ctype : c === 'floor' ? S.ftype : S.otype[c])); return; } { if (e.target.closest('[data-arapply]')) { CMD.arrayApply(); return; } const ns = e.target.closest('[data-newsch]'); if (ns) { let sc; commit(() => { sc = doc.addSchedule(ns.dataset.newsch); }); setView('sch:' + sc.id); return; } const sa = e.target.closest('[data-schact]'); if (sa) { const sc = curSch(); if (!sc) return; const act = sa.dataset.schact; if (act === 'del') { commit(() => doc.removeSchedule(sc.id)); setView('plan'); } else if (act === 'csv') { const d = doc.scheduleData(sc.cat), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + CSV([d.cols].concat(d.rows, d.tot ? [d.tot] : []))], { type: 'text/csv' })); a.download = sc.name + '.csv'; a.click(); } else window.print(); return; } }
    if (e.target.closest('[data-newsheet]')) { CMD.newsheet(); return; } const sa = e.target.closest('[data-shact]'); if (sa) { shAct(sa.dataset.shact); return; } const so = e.target.closest('[data-secopen]'); if (so) { setView('sec:' + so.dataset.secopen); return; } const dk = e.target.closest('[data-dkind]'); if (dk && !dk.disabled) { endDraft(); S.dkind = dk.dataset.dkind; if (S.tool !== 'dim') setTool('dim'); else renderAll(); return; } const fs2 = e.target.closest('[data-fshape]'); if (fs2 && !fs2.disabled) { endDraft(); S.fshape = fs2.dataset.fshape; if (S.tool !== 'floor') setTool('floor'); else renderAll(); return; } const gs = e.target.closest('[data-gshape]'); if (gs && !gs.disabled) { endDraft(); S.gshape = gs.dataset.gshape; if (S.tool !== 'grid') setTool('grid'); else renderAll(); return; } const ms = e.target.closest('[data-dkshape]'); if (ms && !ms.disabled) { const [did, dk] = ms.dataset.dkshape.split(':'); endDraft(); dkOf(did).shape = dk; if (S.tool !== did) setTool(did); else { renderAll(); syncRibbon(); syncTools(); } return; } const sh = e.target.closest('[data-shape]'); if (sh && !sh.disabled) { setShape(sh.dataset.shape); return; } const b = e.target.closest('[data-cmd]'); if (b && !b.disabled && CMD[b.dataset.cmd]) { CMD[b.dataset.cmd](); return; } const v = e.target.closest('.vctl [data-view]'); if (v) setView(v.dataset.view); });


  /* ===== Công cụ bổ sung của tab Sửa đổi: khớp kiểu, cắt nhiều, tách khe, đo, đối xứng theo trục, ghim, ẩn/cô lập, ghi đè, tỷ lệ, gắn đỉnh/đáy ===== */
  const MT2 = ['mtype', 'trimm', 'splitg', 'measure', 'mirpick', 'mirdraw'];
  const selKeys = () => S.sel.map((i) => 'w' + i).concat(S.esel && doc.elemOf(S.esel) ? [S.esel] : []);
  const pickKey = (e) => { const og = wallUnder(e); if (og && og.w) return 'w' + og.w.id; const k = hit2d(e) || S.hoverE; return k && doc.elemOf(k) ? k : null; };
  function askForm(title, rows, ok) {
    const old = document.getElementById('askModal'); if (old) old.remove(); const m = document.createElement('div'); m.id = 'askModal'; m.className = 'modal';
    const fld = (r) => r.type === 'select' ? '<select data-k="' + r.k + '">' + r.options.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(r.value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>' : '<input data-k="' + r.k + '" type="' + (r.type || 'number') + '" value="' + esc(r.value) + '"' + (r.step ? ' step="' + r.step + '"' : '') + '>';
    m.innerHTML = '<div class="dlg" style="min-width:0;width:380px"><div class="dh">' + esc(title) + '<button class="x" data-ask="x">✕</button></div><div class="db" style="display:block"><table style="width:100%">' + rows.map((r) => '<tr><td style="padding:4px;font-size:12px;width:46%">' + esc(r.label) + '</td><td style="padding:4px">' + fld(r) + '</td></tr>').join('') + '</table></div><div class="df"><button class="btn" data-ask="ok">OK</button><button class="btn ghost" data-ask="x">Cancel</button></div></div>';
    document.body.appendChild(m); const first = m.querySelector('input,select'); if (first) first.focus();
    const done = (go) => { if (go) { const v = {}; for (const el of m.querySelectorAll('[data-k]')) v[el.dataset.k] = el.type === 'number' ? parseFloat(el.value) : el.value; m.remove(); ok(v); } else m.remove(); };
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-ask]'); if (b) done(b.dataset.ask === 'ok'); else if (e.target === m) done(false); });
    m.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); done(true); } else if (e.key === 'Escape') done(false); });
  }
  function tool2Click(e) {
    if (!view2or3()) return toast('Use this tool in Plan or 3D.', 'err'); const raw = pointAt(e); if (!raw) return; const t = S.tool;
    if (t === 'mtype') { const k = pickKey(e); if (!k) return toast('Hover over an object and click.', 'err'); if (!S.tk) { S.tk = k; S.sel = k[0] === 'w' ? [+k.slice(1)] : []; rebuild(); renderAll(); return toast('Source object selected. Click the objects of the same kind to change to this type (Esc to finish).'); } let ok = false; const src = S.tk; commit(() => { ok = doc.matchType(src, k); }); if (!ok && k !== src) toast('The two objects must be of the same kind (wall–wall, door–door, column–column...).', 'err'); return; }
    if (t === 'trimm' || t === 'splitg') { const og = wallUnder(e), w = og && og.w; if (!w) return toast('Hover over a wall and click.', 'err');
      if (t === 'splitg') { let ok = false; commit(() => { ok = !!doc.splitWallGap(w.id, raw, S.sgap); }); if (!ok) toast('Cannot split a gap here (too close to the end or the gap touches a door).', 'err'); return; }
      if (!S.tk) { S.tk = w.id; S.sel = [w.id]; rebuild(); renderAll(); return toast('Boundary wall selected. Click the walls to trim/extend to it (the side of the click point is kept). Esc to finish.'); }
      let ok = false; const b = S.tk; commit(() => { ok = doc.trimToWall(b, w.id, raw); }); if (!ok) toast('Cannot trim: the two walls are parallel or the door no longer fits.', 'err'); S.sel = [b]; return; }
    if (t === 'measure') { const sn = snapPlan(e, raw); if (!S.tk) { S.tk = sn.p; S.msr = null; redraw(); return; } const a = S.tk, b = sn.p; S.tk = null; S.msr = { a, b }; const dx = b[0] - a[0], dy = b[1] - a[1]; toast('Distance ' + Math.round(Math.hypot(dx, dy)) + ' mm  (ΔX ' + Math.round(dx) + ', ΔY ' + Math.round(dy) + ', angle ' + (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1) + '°)', 'ok'); redraw(); return; }
    if (t === 'mirpick' || t === 'mirdraw') { const ids = S.sel.slice(); if (!ids.length) return toast('Select the wall to mirror first (Modify → select wall), then use this tool.', 'err'); let a, b;
      if (t === 'mirpick') { const og = wallUnder(e), w = og && og.w; if (!w) return toast('Click the wall to use as the mirror axis.', 'err'); a = w.a; b = w.b; } else { const sn = snapPlan(e, raw); if (!S.tk) { S.tk = sn.p; redraw(); return; } a = S.tk; b = sn.p; S.tk = null; }
      let ok = false; commit(() => { ok = !!doc.mirrorWallsAxis(ids, a, b, S.mirCopy !== false); }); if (!ok) toast('Could not mirror.', 'err'); renderAll(); }
  }
  /* ===== Edit Profile: sửa hình dạng tường trong mặt đứng (đỉnh / đáy là đường gãy khúc dọc tường) ===== */
  function openWallProfile() {
    const ws = S.sel.map((i) => doc.wall(i)).filter(Boolean); if (ws.length !== 1) return toast('Select one wall, then click Edit Profile.', 'err');
    const w = ws[0], L = doc.length(w), P0 = w.prof || doc.wallProfileDefault(w); if (w.bulge) return toast('Edit Profile only works on straight walls.', 'err');
    let top = P0.top.map(([f, z]) => [f * L, z]), bot = P0.bot.map(([f, z]) => [f * L, z]), sel = null;
    const zw = doc.wallZ(w), H = zw.z1 - zw.z0, old = document.getElementById('wpModal'); if (old) old.remove();
    const m = document.createElement('div'); m.id = 'wpModal'; m.className = 'modal';
    m.innerHTML = '<div class="dlg" style="min-width:0;width:860px"><div class="dh">Edit Profile — Wall ' + w.id + '<button class="x" data-wp="x">✕</button></div><div class="db" style="display:block"><svg id="wpSvg" width="830" height="360" style="background:#fff;border:1px solid #98a1b3;touch-action:none"></svg>'
      + '<p style="font-size:12px;margin:6px 0">Drag a green dot to reshape the top / bottom edge · double-click an edge to add a point · right-click a point (or select it, Delete) to remove it · Shift: free (no snapping)</p>'
      + '<div style="display:flex;gap:10px;align-items:center;font-size:12px"><span>Selected point:</span><label>Along wall (mm) <input id="wpU" type="number" step="10" style="width:90px" disabled></label><label>Height above base (mm) <input id="wpZ" type="number" step="10" style="width:90px" disabled></label><span style="flex:1"></span><button class="btn" data-wp="reset">Reset Profile</button><button class="btn" data-wp="ok">✓ Finish</button><button class="btn ghost" data-wp="x">✕ Cancel</button></div></div></div>';
    document.body.appendChild(m); const svg = m.querySelector('#wpSvg'), NS = 'http://www.w3.org/2000/svg';
    const all = () => top.concat(bot), zmaxF = () => Math.max(H, ...all().map((q) => q[1])), zminF = () => Math.min(0, ...all().map((q) => q[1]));
    const sc = () => { const zr = zmaxF() - zminF() + 1200, k = Math.min(790 / L, 320 / zr); return { k, ox: 20 + (790 - L * k) / 2, oy: 340 - 600 * k + zminF() * k * 0 }; };
    const X = (u) => sc().ox + u * sc().k, Y = (z) => 340 - (z - zminF() + 300) * sc().k;
    const inv = (px, py) => ({ u: (px - sc().ox) / sc().k, z: (340 - py) / sc().k + zminF() - 300 });
    const el = (t, a, par) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); (par || svg).appendChild(n); return n; };
    const pts = (arr) => arr.map((q) => X(q[0]) + ',' + Y(q[1])).join(' ');
    function draw() {
      svg.innerHTML = ''; const poly = top.concat(bot.slice().reverse());
      el('rect', { x: X(0), y: Y(H), width: L * sc().k, height: H * sc().k, fill: 'none', stroke: '#98a1b3', 'stroke-dasharray': '5 4' });
      el('polygon', { points: pts(poly), fill: '#cfe0ff', stroke: 'none' });
      for (const o of doc.openingsOf(w.id)) el('rect', { x: X(o.t - o.w / 2), y: Y(o.sill + o.h), width: o.w * sc().k, height: o.h * sc().k, fill: '#fff', stroke: '#6b7690', 'stroke-width': 1 });
      el('line', { x1: X(0), y1: Y(0), x2: X(L), y2: Y(0), stroke: '#2e7d32', 'stroke-width': 1, 'stroke-dasharray': '2 3' });
      el('polyline', { points: pts(top), fill: 'none', stroke: '#1f9d2f', 'stroke-width': 2.5 }); el('polyline', { points: pts(bot), fill: 'none', stroke: '#1f9d2f', 'stroke-width': 2.5 });
      for (const [arr, nm] of [[top, 't'], [bot, 'b']]) arr.forEach((q, i) => { const on = sel && sel[0] === nm && sel[1] === i, c = el('circle', { cx: X(q[0]), cy: Y(q[1]), r: on ? 7 : 5.5, fill: on ? '#ffb020' : '#1f9d2f', stroke: '#fff', 'stroke-width': 1.5 }); c.dataset.k = nm; c.dataset.i = i; c.style.cursor = 'move'; });
      const t = el('text', { x: 10, y: 16, 'font-size': 12, fill: '#333f55' }); t.textContent = 'Wall length ' + Math.round(L) + ' mm · base ' + Math.round(zw.z0) + ' mm · dashed = original rectangle (' + Math.round(H) + ' mm)';
      const q = sel ? (sel[0] === 't' ? top : bot)[sel[1]] : null, iu = m.querySelector('#wpU'), iz = m.querySelector('#wpZ'); iu.disabled = iz.disabled = !q; if (q) { iu.value = Math.round(q[0]); iz.value = Math.round(q[1]); const arr = sel[0] === 't' ? top : bot; iu.disabled = sel[1] === 0 || sel[1] === arr.length - 1; }
    }
    const pos = (e) => { const r = svg.getBoundingClientRect(); return inv(e.clientX - r.left, e.clientY - r.top); };
    const snap = (v, e) => (e && e.shiftKey ? v : Math.round(v / 10) * 10);
    let drag = null;
    svg.addEventListener('pointerdown', (e) => { const c = e.target.closest('circle'); if (!c || e.button !== 0) return; sel = [c.dataset.k, +c.dataset.i]; drag = sel.slice(); svg.setPointerCapture(e.pointerId); draw(); });
    svg.addEventListener('pointermove', (e) => { if (!drag) return; const arr = drag[0] === 't' ? top : bot, i = drag[1], p = pos(e); arr[i][1] = snap(p.z, e); if (i > 0 && i < arr.length - 1) arr[i][0] = Math.max(arr[i - 1][0], Math.min(arr[i + 1][0], snap(p.u, e))); draw(); });
    svg.addEventListener('pointerup', () => { drag = null; });
    svg.addEventListener('contextmenu', (e) => { const c = e.target.closest('circle'); if (!c) return; e.preventDefault(); const arr = c.dataset.k === 't' ? top : bot, i = +c.dataset.i; if (i > 0 && i < arr.length - 1) { arr.splice(i, 1); sel = null; draw(); } });
    svg.addEventListener('dblclick', (e) => {
      const p = pos(e), r = svg.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; let best = null;
      for (const [arr, nm] of [[top, 't'], [bot, 'b']]) for (let i = 0; i + 1 < arr.length; i++) { const x0 = X(arr[i][0]), y0 = Y(arr[i][1]), x1 = X(arr[i + 1][0]), y1 = Y(arr[i + 1][1]), dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / l2)), d = Math.hypot(px - x0 - dx * t, py - y0 - dy * t); if (d < 9 && (!best || d < best.d)) best = { d, nm, arr, i, t }; }
      if (!best) return; const a = best.arr[best.i], b = best.arr[best.i + 1], u = snap(a[0] + (b[0] - a[0]) * best.t, e), z = Math.round(a[1] + (b[1] - a[1]) * ((u - a[0]) / ((b[0] - a[0]) || 1))); best.arr.splice(best.i + 1, 0, [Math.max(a[0], Math.min(b[0], u)), z]); sel = [best.nm, best.i + 1]; draw();
    });
    const onKey = (e) => { if (e.key === 'Delete' && sel) { const arr = sel[0] === 't' ? top : bot; if (sel[1] > 0 && sel[1] < arr.length - 1) { arr.splice(sel[1], 1); sel = null; draw(); } e.stopPropagation(); e.preventDefault(); } else if (e.key === 'Escape') close(); };
    const close = () => { document.removeEventListener('keydown', onKey, true); m.remove(); };
    document.addEventListener('keydown', onKey, true);
    m.addEventListener('change', (e) => { if (!sel || !(e.target.id === 'wpU' || e.target.id === 'wpZ')) return; const arr = sel[0] === 't' ? top : bot, q = arr[sel[1]], v = parseFloat(e.target.value); if (!Number.isFinite(v)) return draw(); if (e.target.id === 'wpZ') q[1] = v; else if (sel[1] > 0 && sel[1] < arr.length - 1) q[0] = Math.max(arr[sel[1] - 1][0], Math.min(arr[sel[1] + 1][0], v)); draw(); });
    m.addEventListener('click', (e) => {
      const a = e.target.closest('[data-wp]'); if (!a) return; const k = a.dataset.wp;
      if (k === 'x') close(); else if (k === 'reset') { const D = doc.wallProfileDefault(w); top = D.top.map(([f, z]) => [f * L, z]); bot = D.bot.map(([f, z]) => [f * L, z]); sel = null; draw(); }
      else if (k === 'ok') { const P = { top: top.map(([u, z]) => [u / L, z]), bot: bot.map(([u, z]) => [u / L, z]) }; if (!doc.profValid(P)) return toast('The top edge must stay above the bottom edge everywhere.', 'err'); commit(() => { doc.setWallProfile(w.id, P); }); close(); toast(w.prof ? 'Wall profile updated.' : 'Profile equals the original rectangle: reset.'); }
    });
    draw();
  }
  /* Attach Top / Attach Base kiểu Revit: chọn tường → bấm lệnh → rê chuột (mái/sàn/trần sáng lên) → bấm chọn → tường nối từ sàn tới mặt dưới mái */
  function attachDlg(kind) {
    if (!S.sel.length) return toast('Select the wall to attach ' + (kind === 'top' ? 'top' : 'bottom') + ' first.', 'err');
    if (!doc.floors.length) return toast('There is no floor, ceiling or roof to attach to. Draw one first.', 'err');
    S.attK = kind; setTool('attach'); renderAll();
  }
  function attachPick(e) {
    const walls = S.sel.slice(); if (!walls.length) { toast('Select the wall first.', 'err'); setTool('select'); return; }
    placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); const hit = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh && c.userData.key && c.userData.key[0] === 'f'), false)[0];
    let key = hit && hit.object.userData.key; if (!key && S.view === 'plan') { const k2 = hit2d(e); if (k2 && k2[0] === 'f') key = k2; }
    const f = key && doc.floor(+key.slice(1)); if (!f) return toast('Click a roof, floor or ceiling to attach to.', 'err');
    const kind = S.attK || 'top'; let n = 0; commit(() => { n = doc.attachWalls(walls, kind, f.id); }); S.sel = walls.filter((id) => doc.wall(id)); setTool('select'); rebuild(); renderAll();
    toast(n ? 'Attached ' + n + ' walls' + (kind === 'top' && f.sub === 'roof' ? ': the wall runs from its base up to the underside of the roof (follows the roof when its slope changes).' : '.') : 'Could not attach.', n ? 'ok' : 'err');
  }
  const selOrWarn = (m) => { const k = selKeys(); if (!k.length) { toast(m || 'Select an object first.', 'err'); return null; } return k; };
  const props = $('#props');
  /* ---------- ribbon kiểu Revit ---------- */
  const so = (label, ico) => ({ label, ico, soon: true });
  /* các nút của ribbon dùng lại trong menu thả xuống */
  const I = {
    wall: { label: 'Wall', ico: 'wall', cmd: 'wall', tool: 'wall', title: 'Draw wall (WA or W)' },
    door: { label: 'Door', ico: 'door', cmd: 'doortool', tool: 'door', title: 'Place door on wall (DR). Space: flip hinge side' },
    window: { label: 'Window', ico: 'window', cmd: 'windowtool', tool: 'window', title: 'Place window on wall (WN)' },
    comp: { label: 'Component', ico: 'component', cmd: 'comptool', tool: 'comp', title: 'Place a component: bed, sofa, table, chair, cabinet, plumbing fixture... (CM)' },
    column: { label: 'Column', ico: 'column', cmd: 'columntool', tool: 'column', title: 'Place column (CL)' },
    roof: { label: 'Roof', ico: 'roof', cmd: 'roofFp', title: 'Roof by Footprint: draw the boundary, set which edges define slope (or a Slope Arrow), then Finish' },
    roofQ: { label: 'Flat roof (quick)', ico: 'roof', cmd: 'roofTool', title: 'Flat roof drawn like a floor (rectangle / polygon)' },
    ceil: { label: 'Ceiling', ico: 'ceiling', cmd: 'ceilTool', title: 'Ceiling (drawn like a floor, default height 2600 mm above the level)' },
    floor: { label: 'Floor', ico: 'floor', cmd: 'floortool', tool: 'floor', title: 'Draw floor (FL)' },
    floorW: { label: 'Floor from walls', ico: 'wall', cmd: 'floorFromWalls', title: 'Create a floor from the selected wall loop' },
    curtain: { label: 'Curtain wall', ico: 'curtain', cmd: 'curtaintool', tool: 'curtain', title: 'Curtain wall with grids & mullions' },
    cgrid: { label: 'Curtain grid', ico: 'curtgrid', cmd: 'cgridtool', tool: 'cgrid', title: 'Add a mullion to the curtain wall' },
    cmull: { label: 'Mullion', ico: 'mullion', cmd: 'cmulltool', tool: 'cmull', title: 'Remove/restore mullion' },
    rail: { label: 'Railing', ico: 'railing', cmd: 'railtool', tool: 'railing', title: 'Draw railing (RL): click consecutive points, Esc to finish' },
    railF: { label: 'Railing along floor', ico: 'railing', cmd: 'railFloor', title: 'Select a floor: create a railing around the floor edge' },
    ramp: { label: 'Ramp', ico: 'ramp', cmd: 'rampTool', title: 'Ramp: click the ramp foot, then the ramp top' },
    stair: { label: 'Straight stair', ico: 'stair', cmd: 'stairtool', tool: 'stair', title: 'Straight stair (ST): click the foot, then the end of the run' },
    stairL: { label: 'L-shaped stair', ico: 'stair', cmd: 'stairL', title: 'L-shaped stair with landing' },
    stairU: { label: 'U-shaped stair', ico: 'stair', cmd: 'stairU', title: 'U-shaped stair with landing' },
    room: { label: 'Room', ico: 'room', cmd: 'roomtool', tool: 'room', title: 'Create room: click a closed region between walls (RM)' },
    roomSep: { label: 'Room separator', ico: 'roomsep', cmd: 'septool', tool: 'sep', title: 'Line that divides space when the room has no walls' },
    roomTag: { label: 'Room tag', ico: 'tagroom', cmd: 'tagrooms', title: 'Show tags for all rooms/areas of the current level' },
    area: { label: 'Area', ico: 'area', cmd: 'areatool', tool: 'area', title: 'Create an area along wall centerlines: click a closed region (AR)' },
    areaB: { label: 'Area boundary', ico: 'areabnd', cmd: 'areabnd', title: 'Draw a freeform area boundary (polygon)' },
    shaft: { label: 'Shaft', ico: 'shaft', cmd: 'shafttool', tool: 'shaft', title: 'Shaft: cut a hole through floors (stair/service shaft)' },
    byFace: { label: 'By face', ico: 'byface', cmd: 'facetool', tool: 'face', title: 'Opening that cuts a single floor/ceiling/roof' },
    wallOp: { label: 'Opening in wall', ico: 'm_wallop', cmd: 'wallcut', title: 'Wall Opening: pick a wall (hover lights it), sketch a free shape on its face, Finish' },
    vert: { label: 'Vertical opening', ico: 'vertical', cmd: 'verttool', title: 'Single-level vertical opening' },
    dormer: { label: 'Sloped roof opening', ico: 'dormer', cmd: 'dormertool', tool: 'dormer', title: 'Opening on a sloped roof' },
    ref: { label: 'Reference plane', ico: 'refplane', cmd: 'reftool', tool: 'ref', title: 'Draw reference line/plane (RP)' },
    wpShow: { label: 'Show planes', ico: 'wpshow', cmd: 'wpshow', title: 'Show/hide reference planes' },
    dimA: { label: 'Aligned', ico: 'm_dim', dkind: 'aligned', title: 'Aligned dimension: click 2 edges (wall face, grid) then click the placement position (DI)' },
    dimL: { label: 'Linear', ico: 'dimLi', dkind: 'linear', title: 'Horizontal / vertical dimension between 2 edges, click the placement position' },
    dimAng: { label: 'Angle', ico: 'dimAn', dkind: 'angular', title: 'Angular dimension: click 2 non-parallel edges (wall faces), then click the position of the arc' },
    dimAng3: { label: 'Angle (points)', ico: 'dimAn3', cmd: 'nang', tool: 'nang', title: 'Measure an angle from 3 free points: vertex, then 2 points on the 2 edges' },
    dimR: { label: 'Radial', ico: 'dimRa', dkind: 'radial', title: 'Radial dimension: click a curved wall (face or centerline), then click the position of the text' },
    dimD: { label: 'Diameter', ico: 'dimDi', dkind: 'diameter', title: 'Diameter dimension: click a curved wall (face or centerline), then click the position of the text' },
    dimArc: { label: 'Arc length', ico: 'dimAr', cmd: 'narc', tool: 'narc', title: 'Arc length: center, start point, end point' },
    elevP: { label: 'Point elevation', ico: 'spotEl', cmd: 'nelev', tool: 'nelev', title: 'Spot elevation at point' },
    coordP: { label: 'Point coordinates', ico: 'spotCo', cmd: 'ncoord', tool: 'ncoord', title: 'Spot coordinate at point' },
    slopeP: { label: 'Spot slope', ico: 'spotSl', cmd: 'nslope', tool: 'nslope', title: 'Slope annotation (sloped roof, stair, ramp)' },
    mirV: { label: 'Mirror vertical', ico: 'm_mirror', cmd: 'wmirv', title: 'Mirror about a vertical axis through the selection center' },
    mirH: { label: 'Mirror horizontal', ico: 'm_mirror', cmd: 'wmirh', title: 'Mirror about a horizontal axis through the selection center (walls)' },
    join: { label: 'Join', ico: 'm_join', cmd: 'joingeo', tool: 'joingeo', title: 'Join Geometry: join two overlapping/touching elements (walls, columns, floors) to merge lines and materials' },
    unjoin: { label: 'Unjoin', ico: 'unjoin', cmd: 'unjoingeo', tool: 'unjoingeo', title: 'Unjoin Geometry: remove the join' },
    jsw: { label: 'Reorder', ico: 'switch', cmd: 'jswitch', tool: 'jswitch', title: 'Switch Join Order: change which element keeps the shared volume' },
    vFront: { label: 'Front elevation', ico: 'elev', cmd: 'vfront', view: 'front' }, vRight: { label: 'Right elevation', ico: 'elev', cmd: 'vright', view: 'right' }, vBack: { label: 'Rear elevation', ico: 'elev', cmd: 'vback', view: 'back' }, vLeft: { label: 'Left elevation', ico: 'elev', cmd: 'vleft', view: 'left' },
    cpy: { label: 'Copy', ico: 'm_copyelem', cmd: 'copyTool', tool: 'copy', title: 'Copy (CO). Or hold Ctrl while dragging' }, clip: { label: 'Copy to clipboard', ico: 'm_copy', cmd: 'clipcopy', title: 'Ctrl+C' }, paste: { label: 'Paste', ico: 'm_paste', cmd: 'paste', title: 'Ctrl+V' }
  };
  const SH = (label, ico, k, title) => ({ label, ico, shape: k, title });
  const MENUS = {
    wattach: [{ label: 'Attach Top', ico: 'm_atop', cmd: 'attachtop' }, { label: 'Attach Base', ico: 'm_abase', cmd: 'attachbase' }],
    wdetach: [{ label: 'Detach Top', ico: 'm_detach', cmd: 'detachtop' }, { label: 'Detach Base', ico: 'm_detach', cmd: 'detachbase' }, { label: 'Detach Top and Base', ico: 'm_detach', cmd: 'detachwalls' }],
    mgAdd: [{ label: 'Line Styles', ico: 'mg_objstyle', cmd: 'mgLineStyles' }, { label: 'Line Weights', ico: 'mg_objstyle', cmd: 'mgLineWeights' }, { label: 'Line Patterns', ico: 'mg_objstyle', cmd: 'mgLinePatterns' }, { label: 'Sheet Issues/Revisions', ico: 'mg_info', cmd: 'mgRevisions' }, { label: 'Fill Patterns', ico: 'mg_decal', cmd: 'mgFillPatterns' }, { label: 'Annotations', ico: 'mg_info', cmd: 'mgAnnotations' }, { label: 'Halftone / Underlay', ico: 'mg_addset', cmd: 'mgHalftone' }, { label: 'Sun Settings', ico: 'mg_addset', cmd: 'mgSunSettings' }, { label: 'Material Assets', ico: 'mg_decal', cmd: 'mgMaterialAssets' }, { label: 'Analysis Display Styles', ico: 'mg_addset', cmd: 'mgAnalysisStyles' }, { label: 'Detail Level', ico: 'mg_addset', cmd: 'mgDetailLevel' }, { label: 'Assembly Code', ico: 'mg_params', cmd: 'mgAssemblyCode' }, { label: 'Multiple Values Indication', ico: 'mg_params', cmd: 'mgMultiVal' }],

    mgCoord: [{ label: 'Acquire Coordinates', ico: 'mg_coord', cmd: 'mgCoordAcquire' }, { label: 'Publish Coordinates', ico: 'mg_coord', cmd: 'mgCoordPublish' }, { label: 'Specify Coordinates at Point', ico: 'mg_coord', cmd: 'mgCoordSpecify' }, { label: 'Report Shared Coordinates', ico: 'mg_coord', cmd: 'mgCoordReport' }, { label: 'Reset Shared Coordinates', ico: 'mg_coord', cmd: 'mgCoordReset' }],
    mgPos: [{ label: 'Rotate True North', ico: 'mg_pos', cmd: 'mgRotTrue' }, { label: 'Rotate Project North', ico: 'mg_pos', cmd: 'mgRotProject' }, { label: 'Relocate Project', ico: 'mg_pos', cmd: 'mgRelocate' }, { label: 'Mirror Project', ico: 'mg_pos', cmd: 'mgMirror' }, { label: 'Reset Shared Coordinates', ico: 'mg_coord', cmd: 'mgCoordReset' }],
    wall: [SH('Wall by line', 'line', 'line', 'Draw walls along straight lines, click each point'), SH('Rectangular wall', 'rect', 'rect', 'Click two opposite corners'), SH('Polygon wall', 'polygon', 'polygon', 'Click the center, then a vertex; set the number of sides in the options bar'), SH('Circular wall', 'circle', 'circle', 'Click the center, then the radius'), SH('Arc wall', 'arc', 'arc', 'Click the start point, end point, then a point on the arc')],
    paste: [{ label: 'Paste from Clipboard', ico: 'm_paste', cmd: 'paste', title: 'Paste from Clipboard (Ctrl+V): click to place' }, { label: 'Aligned to Selected Levels', ico: 'm_paste', cmd: 'pastelv', title: 'Paste at the same location on each level you tick' }, { label: 'Aligned to Selected Views', ico: 'm_paste', cmd: 'pasteviews', title: 'Paste the copied dimensions into the plan views you choose (view-specific elements only)' }, { label: 'Aligned to Current View', ico: 'm_paste', cmd: 'pastesame', title: 'Paste into the current view at the original position (dimensions: becomes a new dimension of this view)' }, { label: 'Aligned to Same Place', ico: 'm_paste', cmd: 'pastesame', title: 'Paste at exactly the original location' }, { label: 'Aligned to Picked Level', ico: 'm_paste', cmd: 'pastepick', title: 'Paste at the same location on one level you choose' }],
    roof: [I.roof, I.roofQ], floor: [I.floor, I.floorW], curtain: [I.curtain, I.cgrid, I.cmull], rail: [I.rail, I.railF], stair: [I.stair, I.stairL, I.stairU],
    room: [I.room, I.roomSep, I.roomTag], area: [I.area, I.areaB], open: [I.shaft, I.byFace, I.wallOp, I.vert, I.dormer], ref: [I.ref, I.wpShow],
    dim: [I.dimA, I.dimL, I.dimAng, I.dimAng3, I.dimR, I.dimD, I.dimArc], pt: [I.elevP, I.coordP, I.slopeP], mir: [I.mirV, I.mirH, { label: 'Mirror — pick axis', ico: 'm_mirror', cmd: 'mirpicktool', tool: 'mirpick', title: 'Select a wall first, then click the wall to use as the mirror axis' }, { label: 'Mirror — draw axis', ico: 'mirror', cmd: 'mirdrawtool', tool: 'mirdraw', title: 'Select a wall first, then click 2 points to draw the axis' }], join: [I.join, I.unjoin, I.jsw], elev: [I.vFront, I.vRight, I.vBack, I.vLeft], cpy: [I.cpy, I.clip, I.paste]
  };
  Object.assign(ICONS, {
    dimAl: '<path d="M4 17L17 4"/><path d="M4 12v5h5"/><path d="M17 4h-1M20 7v1"/><path d="M6 20L20 6" stroke-dasharray="2 2"/>', dimLi: '<path d="M4 7v10M20 7v10M4 12h16"/><path d="M7 10l-3 2 3 2M17 10l3 2-3 2"/>',
    dimAn: '<path d="M4 19h16M4 19L16 5"/><path d="M12 19a8 8 0 0 0-2.4-5.7"/><path d="M13 16l-1 3 3 0"/>', dimAn3: '<path d="M4 19h16M4 19L17 7"/><circle cx="4" cy="19" r="1.5"/><circle cx="20" cy="19" r="1.5"/><circle cx="17" cy="7" r="1.5"/><path d="M11 19a7 7 0 0 0-2-4.5"/>',
    dimRa: '<circle cx="12" cy="12" r="8"/><path d="M12 12L18 6.5"/><circle cx="12" cy="12" r="1.2"/><path d="M15.5 6.5h2.5v2.5"/>', dimDi: '<circle cx="12" cy="12" r="8"/><path d="M5 17.5L19 6.5"/><path d="M5 14.5v3h3M19 9.5v-3h-3"/>',
    dimAr: '<path d="M4 17A9 9 0 0 1 20 17"/><path d="M4 21h0M4 14v7M20 14v7"/><path d="M7 11l-3 3M17 11l3 3"/>',
    dline: '<path d="M4 19L20 5"/><circle cx="4" cy="19" r="1.4"/><circle cx="20" cy="5" r="1.4"/>', region: '<path d="M5 6h14v12H5z"/><path d="M5 14l6-8M5 18L15 6M9 18l10-12M15 18l4-5"/>', dcomp: '<rect x="6" y="4" width="12" height="16"/><path d="M6 4l12 16M18 4L6 20"/>',
    cloud: '<path d="M6 18a3 3 0 0 1-1-5.8 4 4 0 0 1 7-2.2 4 4 0 0 1 6.4 3.2A2.8 2.8 0 0 1 18 18z"/>', insul: '<path d="M3 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0"/><path d="M3 8v8M21 8v8"/>',
    spell: '<path d="M3 17l4-10 4 10M4.5 13h5"/><path d="M13 15l3 3 6-7"/>', findrep: '<circle cx="10" cy="10" r="5"/><path d="M14 14l6 6M8 10h4"/>', tagall: '<path d="M3 12l7-7h6v6l-7 7z"/><path d="M12 19l8-8V5"/>',
    tagmat: '<path d="M4 12l8-8h8v8l-8 8z"/><path d="M12 7l5 5M9 10l5 5"/>', tagmulti: '<path d="M4 12l8-8h8v8l-8 8z"/><path d="M14 8v4M12 10h4"/>', tagroom: '<rect x="4" y="6" width="16" height="12"/><path d="M8 12h8M12 9v6"/>',
    tagarea: '<rect x="4" y="6" width="16" height="12" stroke-dasharray="3 2"/><path d="M8 12h8"/>', vref: '<path d="M6 4h8l4 4v12H6z"/><path d="M10 16l4-4M11 12h3v3"/>', tread: '<path d="M4 20h5v-5h5v-5h6V5"/><circle cx="7" cy="17" r="1"/><circle cx="12" cy="12" r="1"/>',
    keynote: '<path d="M7 5h10l4 7-4 7H7l-4-7z"/><path d="M9 12h6"/>', legend: '<rect x="4" y="4" width="16" height="16"/><path d="M4 10h16M10 4v16"/>', symbol: '<circle cx="12" cy="12" r="8"/><path d="M12 5l3 9-3-2-3 2z"/>', spath: '<path d="M5 19L19 5"/><path d="M12 5h7v7"/>'
  });
  const KEYNOTES = [['03 30 00', 'Cast-in-place concrete'], ['04 20 00', 'Unit masonry'], ['05 12 00', 'Structural steel framing'], ['06 10 00', 'Rough carpentry'], ['07 21 00', 'Thermal insulation'], ['08 11 00', 'Metal doors and frames'], ['08 51 00', 'Metal windows'], ['09 29 00', 'Gypsum board'], ['09 30 00', 'Tiling'], ['09 91 00', 'Painting']];
  const G = (b, menu) => Object.assign({}, b, { menu });
  const RIB = [
    { id: 'arch', label: 'Architecture', panels: [
      { label: 'Select', btns: [{ label: 'Modify', ico: 'm_modify', cmd: 'select', tool: 'select', big: true, title: 'Modify / select objects (V)' }], foot: 'Select ▾' },
      { label: 'Clipboard', btns: [{ label: 'Paste', ico: 'm_paste', cmd: 'paste', menu: 'paste', title: 'Paste (Ctrl+V)' }] },
      { label: 'Build', btns: [G(I.wall, 'wall'), I.door, I.window, I.comp, I.column, G(I.roof, 'roof'), I.ceil, G(I.floor, 'floor'), G(I.curtain, 'curtain')] },
      { label: 'Circulation', btns: [G(I.rail, 'rail'), I.ramp, G(Object.assign({}, I.stair, { label: 'Stairs' }), 'stair')] },
      { label: 'Model', btns: [{ label: '3D Text', ico: 'text3d', cmd: 't3dtool', tool: 't3d', title: '3D extruded text' }, { label: 'Model line', ico: 'mline', cmd: 'mlinetool', tool: 'mline', title: '3D model line' }, { label: 'Model group', ico: 'm_group', cmd: 'grouptool', tool: 'mgroup', title: 'Group objects (click each object, Enter)' }] },
      { label: 'Rooms & Areas', btns: [G(I.room, 'room'), G(I.area, 'area')] },
      { label: 'Opening', btns: [{ label: 'By Face', ico: 'o_byface', cmd: 'facetool', tool: 'face', big: true, title: 'By Face: pick a floor / ceiling / roof, then sketch the opening; it cuts that element only' }, { label: 'Shaft', ico: 'o_shaft', cmd: 'shafttool', big: true, title: 'Shaft: sketch an opening that cuts through all floors / roofs between the base and top level' }, { label: 'Wall', ico: 'o_wall', cmd: 'wallcut', big: true, title: 'Wall: cut a rectangular opening in a wall (no door / window)' }, { label: 'Vertical', ico: 'o_vertical', cmd: 'verttool', big: true, title: 'Vertical: pick a floor / ceiling / roof, then sketch a vertical cut through it' }, { label: 'Dormer', ico: 'o_dormer', cmd: 'dormertool', tool: 'dormer', big: true, title: 'Dormer: pick a roof, then sketch the opening cut through the roof' }] },
      { label: 'Datum', btns: [{ label: 'Elevation', ico: 'level', cmd: 'leveltool', tool: 'level', title: 'Draw level elevations in Elevation (LL)' }, { label: 'Grid', ico: 'axis', cmd: 'gridtool', tool: 'grid', title: 'Draw grid (GR)' }] },
      { label: 'Work plane', btns: [G(Object.assign({}, I.ref, { label: 'Plane' }), 'ref')] }
    ] },
    { id: 'struct', label: 'Structure', panels: [
      { label: 'Select', btns: [{ label: 'Modify', ico: 'm_modify', cmd: 'select', tool: 'select', big: true }] },
      { label: 'Structure', btns: [so('Structural column', 'column'), so('Beam', 'beam'), so('Brace', 'mline'), so('Foundation', 'floor'), so('Structural floor', 'floor'), so('Structural wall', 'wall')] }
    ] },
    { id: 'insert', label: 'Insert', panels: [{ label: 'Input', btns: [{ label: 'Link PDF', ico: 'pdf', cmd: 'inspdf', title: 'Insert page 1 of a PDF as the plan underlay' }, { label: 'Link CAD', ico: 'linkcad', cmd: 'inscad', title: 'Insert a CAD underlay from a DXF file' }, { label: 'Image', ico: 'image', cmd: 'insimg', title: 'Insert an underlay image (PNG/JPG) into the plan' }] }, { label: 'Family', btns: [{ label: 'Load Family', ico: 'loadfam', cmd: 'loadfam', title: 'Load a family file (.kbf) into the project' }, { label: 'Sample Families', ico: 'component', cmd: 'famlib', title: 'Load a sample family: desk, chair, column, light, door, window' }, { label: 'New Family', ico: 'new', cmd: 'newfam', title: 'Create a new family (parameters, types, parametric geometry)' }, { label: 'Edit Family', ico: 'component', cmd: 'editfam', title: 'Edit the family of the selected component' }] }] },
    { id: 'annot', label: 'Annotate', panels: [{ label: 'Select', btns: [{ label: 'Modify', ico: 'm_modify', cmd: 'select', tool: 'select', big: true }] },
      { label: 'Dimension', btns: [Object.assign({}, I.dimA, { label: 'Aligned' }), Object.assign({}, I.dimL, { label: 'Linear' }), Object.assign({}, I.dimAng, { label: 'Angular' }), Object.assign({}, I.dimAng3, { label: 'Angle (points)' }), Object.assign({}, I.dimR, { label: 'Radial' }), Object.assign({}, I.dimD, { label: 'Diameter' }), Object.assign({}, I.dimArc, { label: 'Arc Length' }), Object.assign({}, I.elevP, { label: 'Spot Elevation' }), Object.assign({}, I.coordP, { label: 'Spot Coordinate' }), Object.assign({}, I.slopeP, { label: 'Spot Slope' })] },
      { label: 'Detail', btns: [{ label: 'Detail Line', ico: 'dline', cmd: 'ndline', tool: 'ndline', title: 'Detail Line: 2D line that exists only in this view' }, { label: 'Region', ico: 'region', cmd: 'nregion', tool: 'nregion', title: 'Filled Region: closed boundary with a hatch pattern' }, { label: 'Component', ico: 'dcomp', cmd: 'ndcomp', tool: 'ndcomp', title: 'Detail Component: 2D detail block (timber, steel plate, concrete block)' }, { label: 'Revision Cloud', ico: 'cloud', cmd: 'ncloud', tool: 'ncloud', title: 'Revision Cloud: closed cloud outline around a changed area' }, { label: 'Insulation', ico: 'insul', cmd: 'ninsul', tool: 'ninsul', title: 'Insulation: batting symbol along a line' }] },
      { label: 'Text', btns: [{ label: 'Text', ico: 'textn', cmd: 'ntext', tool: 'ntext', big: true, title: 'Place note text (TX)' }, { label: 'Check Spelling', ico: 'spell', cmd: 'nspell', title: 'Check spelling (basic): repeated words, double spaces, capitalization' }, { label: 'Find/ Replace', ico: 'findrep', cmd: 'nfind', title: 'Find / replace text in notes, room names and sheet names' }] },
      { label: 'Tag', btns: [{ label: 'Tag by Category', ico: 'tag', cmd: 'ntag', tool: 'ntag', title: 'Tag by Category: tag a door, window, wall, column, floor, room... (TG)' }, { label: 'Tag All', ico: 'tagall', cmd: 'ntagall', title: 'Tag All Not Tagged: tag every object of the chosen categories in this view' },
        { stack: [{ label: 'Multi-Category', ico: 'tagmulti', cmd: 'ntagmulti', tool: 'ntagmulti', title: 'Multi-Category Tag: tag any object with Category: Name' }, { label: 'Material Tag', ico: 'tagmat', cmd: 'ntagmat', tool: 'ntagmat', title: 'Material Tag: tag the material of a wall, floor or column' }] },
        { stack: [{ label: 'Area Tag', ico: 'tagarea', cmd: 'ntagarea', tool: 'ntagarea', title: 'Area Tag: tag an area' }, { label: 'Room Tag', ico: 'tagroom', cmd: 'ntagroom', tool: 'ntagroom', title: 'Room Tag: tag a room (name and number)' }] },
        { stack: [{ label: 'View Reference', ico: 'vref', cmd: 'nvref', title: 'View Reference: reference to another view / sheet' }, { label: 'Tread Number', ico: 'tread', cmd: 'ntread', tool: 'ntread', title: 'Tread Number: number the treads of a stair' }] }] },
      { label: 'Keynote', btns: [{ label: 'Keynote', ico: 'keynote', cmd: 'nkey', big: true, title: 'Keynote: place a keynote (code + description) from the keynote list' }] },
      { label: 'Color Fill', btns: [{ label: 'Color Fill Legend', ico: 'legend', cmd: 'nlegend', tool: 'nlegend', title: 'Color Fill Legend: list of rooms with their fill color and area' }] },
      { label: 'Symbol', btns: [{ label: 'Symbol', ico: 'symbol', cmd: 'nsym', big: true, title: 'Symbol: north arrow, center line, revision triangle' }, { label: 'Stair Path', ico: 'spath', cmd: 'nspath', tool: 'nspath', title: 'Stair Path: arrow showing the up direction of a stair' }] }
    ] },
    { id: 'analyze', label: 'Analyze', panels: [
      { label: 'Select', foot: 'Select ▾', btns: [{ label: 'Modify', ico: 'm_modify', cmd: 'select', tool: 'select', big: true, title: 'Modify / select objects (V)' }] },
      { label: 'Structural Analytical Model ▾', btns: [{ label: 'Member', ico: 'an_member', soon: true, big: true, title: 'Member: not available yet' }, { label: 'Panel', ico: 'an_panel', soon: true, big: true, title: 'Panel: not available yet' }, { label: 'Link', ico: 'an_link', soon: true, big: true, title: 'Link: not available yet' }, { label: 'Boundary Conditions', ico: 'an_bound', soon: true, big: true, title: 'Boundary Conditions: not available yet' }, { label: 'Loads', ico: 'an_loads', soon: true, big: true, title: 'Loads: not available yet' }] },
      { label: 'Analytical Automation', btns: [{ label: 'Analytical Automation', ico: 'an_auto', soon: true, big: true, title: 'Analytical Automation: not available yet' }] },
      { label: 'Spaces ▾', btns: [{ label: 'Space', ico: 'an_space', soon: true, big: true, title: 'Space: not available yet' }, { label: 'Space Separator', ico: 'an_sepr', soon: true, big: true, title: 'Space Separator: not available yet' }, { label: 'Space Tag', ico: 'an_stag', soon: true, big: true, title: 'Space Tag: not available yet' }, { label: 'Space Naming', ico: 'an_naming', soon: true, big: true, title: 'Space Naming: not available yet' }] },
      { label: 'Zoning', btns: [{ label: 'By Sketch', ico: 'an_sketch', soon: true, big: true, title: 'By Sketch: not available yet' }, { label: 'By Space', ico: 'an_byspace', soon: true, big: true, title: 'By Space: not available yet' }] },
      { label: 'Reports & Schedules', cls: 'wide', btns: [{ label: 'Panel Schedules', ico: 'an_panelsch', soon: true, big: true, title: 'Panel Schedules: not available yet' }, { label: 'Schedule/ Quantities', ico: 'an_sched', soon: true, big: true, title: 'Schedule/ Quantities: not available yet' }, { label: 'Duct Pressure Loss Report', ico: 'an_duct', soon: true, big: true, title: 'Duct Pressure Loss Report: not available yet' }, { label: 'Pipe Pressure Loss Report', ico: 'an_pipe', soon: true, big: true, title: 'Pipe Pressure Loss Report: not available yet' }] },
      { label: 'Check Systems', btns: [{ label: 'Check Duct Systems', ico: 'an_chkduct', soon: true, big: true, title: 'Check Duct Systems: not available yet' }, { label: 'Check Pipe Systems', ico: 'an_chkpipe', soon: true, big: true, title: 'Check Pipe Systems: not available yet' }, { label: 'Check Circuits', ico: 'an_chkcirc', soon: true, big: true, title: 'Check Circuits: not available yet' }, { label: 'Show Disconnections', ico: 'an_discon', soon: true, big: true, title: 'Show Disconnections: not available yet' }] },
      { label: 'Energy Optimization', btns: [{ label: 'Energy Optimization', ico: 'an_energy', soon: true, big: true, title: 'Energy Optimization: not available yet' }] },
      { label: 'Carbon Insights', btns: [{ label: 'Analyze', ico: 'an_carbon', soon: true, big: true, title: 'Analyze: not available yet' }, { label: 'View', ico: 'an_carbonv', soon: true, big: true, title: 'View: not available yet' }] },
      { label: 'Work Plane', btns: [{ label: 'Set', ico: 'an_set', soon: true, big: true, title: 'Set: not available yet' }] },
      { label: 'Structural Analysis', btns: [{ label: 'Results Manager', ico: 'an_results', soon: true, big: true, title: 'Results Manager: not available yet' }, { label: 'Results Explorer', ico: 'an_explorer', soon: true, big: true, title: 'Results Explorer: not available yet' }] }
    ] },
    { id: 'massing', label: 'Massing & Site', panels: [
      { label: 'Select', foot: 'Select ▾', btns: [{ label: 'Modify', ico: 'm_modify', cmd: 'select', tool: 'select', big: true, title: 'Modify / select objects (V)' }] },
      { label: 'Conceptual Mass', btns: [{ label: 'Show Mass by View Settings', ico: 'ms_show', cmd: 'showMass', tg: 'massOn', big: true, title: 'Show Mass by View Settings: show / hide the Mass blocks in the model (all views)' }, { label: 'In-Place Mass', ico: 'ms_inplace', cmd: 'massTool', big: true, title: 'In-Place Mass: sketch the footprint → a mass block (default height 3000 mm)' }, { label: 'Place Mass', ico: 'ms_place', cmd: 'placeMass', big: true, title: 'Place Mass: place a Mass family (box, choose the type in Properties) — like loading an .rfa Mass family' }, { label: '3D Sketch', ico: 'ms_3dsketch', cmd: 'sketch3d', big: true, title: '3D Sketch: draw model lines in the model as a frame / guide for masses' }] },
      { label: 'Model by Face', btns: [{ label: 'Curtain System', ico: 'mf_curtain', cmd: 'mbf_curtain', tool: 'mbf', big: true, title: 'Curtain System by Face: click a face of a Mass (top face for Floor / Roof / Toposolid, side face for Wall / Curtain System)' }, { label: 'Roof', ico: 'mf_roof', cmd: 'mbf_roof', tool: 'mbf', big: true, title: 'Roof by Face: click a face of a Mass (top face for Floor / Roof / Toposolid, side face for Wall / Curtain System)' }, { label: 'Wall', ico: 'mf_wall', cmd: 'mbf_wall', tool: 'mbf', big: true, title: 'Wall by Face: click a face of a Mass (top face for Floor / Roof / Toposolid, side face for Wall / Curtain System)' }, { label: 'Floor', ico: 'mf_floor', cmd: 'mbf_floor', tool: 'mbf', big: true, title: 'Floor by Face: click a face of a Mass (top face for Floor / Roof / Toposolid, side face for Wall / Curtain System)' }, { label: 'Toposolid', ico: 'mf_topo', cmd: 'mbf_topo', tool: 'mbf', big: true, title: 'Toposolid by Face: click a face of a Mass (top face for Floor / Roof / Toposolid, side face for Wall / Curtain System)' }] },
      { label: 'Model Site ▾', btns: [{ label: 'Toposolid', ico: 'ms_topo', cmd: 'topoTool', big: true, title: 'Toposolid: sketch a closed boundary → a ground block with thickness (default 1500 mm below the level)' }, { label: 'From CSV', ico: 'ms_topo', cmd: 'topoCsv', title: 'Create a toposolid from a CSV file of X, Y, Z points' }, { label: 'From CAD (DXF)', ico: 'ms_topo', cmd: 'topoCad', title: 'Create a toposolid from DXF points / contour polylines' }, { label: 'Site Component', ico: 'ms_site', cmd: 'siteComp', big: true, title: 'Site Component: place a tree (family Cay_xanh) on the site' }, { label: 'Parking Component', ico: 'ms_parking', cmd: 'parkComp', big: true, title: 'Parking Component: place a parking bay (family O_do_xe)' }, { label: 'Property Line', ico: 'ms_prop', cmd: 'propTool', big: true, title: 'Property Line: sketch the lot boundary (red dashed outline, area shown in Properties)' }, { label: 'Label Contours', ico: 'ms_label', cmd: 'labelCont', tool: 'lcont', big: true, title: 'Label Contours: click two points to draw a line across a toposolid; the contour elevation is written at the middle' }] },
      { label: 'Analysis', btns: [{ label: 'Graded Region', ico: 'ms_graded', cmd: 'gradedRegion', big: true, title: 'Graded Region: select a toposolid, click here → a copy 300 mm lower; change its Offset, Properties shows Cut / Fill volume' }] }
    ] },
    { id: 'mod', label: 'Modify', panels: [
      { label: 'Select', btns: [{ label: 'Modify', ico: 'm_modify', cmd: 'select', tool: 'select', big: true, title: 'Modify / select objects (V)' }], foot: 'Select ▾' },
      { label: 'Properties', btns: [{ label: 'Properties', ico: 'm_properties', cmd: 'togprops', big: true, title: 'Show / hide the Properties panel' }] },
      { label: 'Clipboard', btns: [{ label: 'Paste', ico: 'm_paste', cmd: 'paste', big: true, menu: 'paste', title: 'Paste (Ctrl+V)' }, { stack: [{ label: 'Cut', ico: 'm_cut', cmd: 'clipcut', title: 'Cut: copy to clipboard, then delete (Ctrl+X)', ic: true }, { label: 'Copy to clipboard', ico: 'm_copy', cmd: 'clipcopy', title: 'Copy to clipboard (Ctrl+C)', ic: true }, { label: 'Match Type', ico: 'match', cmd: 'mtypetool', tool: 'mtype', title: 'Match Type (MA): click the source object, then the objects of the same kind to change to the same type', ic: true }] }] },
      { label: 'Geometry', btns: [{ stack: [so('Cope', 'm_cope'), so('Cut', 'm_cutgeom'), G(Object.assign({}, I.join, { ico: 'm_join' }), 'join')] }, { stack: [{ label: 'Wall Joins', ico: 'm_join', cmd: 'wjoin', tool: 'wjoin', title: 'Wall Joins: click a corner where two walls meet to change the join (Butt / Miter / Square off, order, Disallow Join)', ic: true }] }] },
      { label: 'Controls', btns: [Object.assign(so('Activate', 'm_activate'), { big: true })] },
      { label: 'Modify', btns: [
        { stack: [{ label: 'Align', ico: 'm_align', cmd: 'aligntool', tool: 'align', title: 'Align (AL): face-face, center-center; move walls, columns, floors, grids to coincide with the reference line', ic: true }, { label: 'Move', ico: 'm_move', cmd: 'moveTool', tool: 'move', title: 'Move (MV)', ic: true }] },
        { stack: [{ label: 'Offset', ico: 'm_offset', cmd: 'offsettool', tool: 'offset', title: 'Offset (OF): create a copy of the wall at a distance', ic: true }, Object.assign({}, I.cpy, { ico: 'm_copyelem', ic: true })] },
        { stack: [G({ label: 'Mirror — Pick Axis', ico: 'm_mirror', cmd: 'mirpicktool', tool: 'mirpick', title: 'Mirror — Pick Axis (MM): select walls first, then click the wall to use as the mirror axis', ic: true }, 'mir'), { label: 'Rotate', ico: 'm_rotate', cmd: 'wrot', title: 'Rotate the selected objects by the angle in the box on the right (RO)', ic: true }] },
        { stack: [{ label: 'Mirror — Draw Axis', ico: 'm_mirrordraw', cmd: 'mirdrawtool', tool: 'mirdraw', title: 'Mirror — Draw Axis (DM): select walls first, then click 2 points for the axis', ic: true }, { label: 'Trim/Extend to Corner', ico: 'm_cornertrim', cmd: 'trimtool', tool: 'trim', title: 'Trim/Extend to Corner (TR): extend two walls to their intersection', ic: true }] },
        { stack: [{ label: 'Trim/Extend Single Element', ico: 'm_trimsingle', soon: true, title: 'Trim/Extend Single Element: not available yet', ic: true }, { label: 'Split Element', ico: 'm_split', cmd: 'splittool', tool: 'split', title: 'Split Element (SL): split a wall at a point', ic: true }, { label: 'Array', ico: 'm_array', cmd: 'arraytool', tool: 'array', title: 'Linear or radial array (AR)', ic: true }] },
        { stack: [{ label: 'Trim/Extend Multiple Elements', ico: 'm_multitrim', cmd: 'trimmtool', tool: 'trimm', title: 'Trim/Extend Multiple Elements: select the boundary wall, then click several walls to trim/extend to it', ic: true }, { label: 'Split with Gap', ico: 'm_splitgap', cmd: 'splitgtool', tool: 'splitg', title: 'Split with Gap: split a wall leaving a gap (distance in the box on the left)', ic: true }, { label: 'Scale', ico: 'm_scale', cmd: 'scalesel', title: 'Scale the positions of the selected objects', ic: true }] },
        { stack: [{ label: 'Pin', ico: 'm_pin', cmd: 'pinsel', title: 'Pin: prevent moving/editing/deleting (PN)', ic: true }, { label: 'Unpin', ico: 'm_unpin', cmd: 'unpinsel', title: 'Unpin (UP)', ic: true }, { label: 'Delete', ico: 'm_delete', cmd: 'delete', title: 'Delete', ic: true }] },
        { html: '<div class="gsz"><label>Angle <input id="rotAng" type="number" value="90" step="15" style="width:52px">°</label></div>' }] },
      { label: 'View', cls: 'ico', btns: [{ label: 'Temporary hide', ico: 'm_temphide', cmd: 'hidesel', title: 'Temporarily hide the selected objects (EH)', ic: true }, { label: 'Isolate', ico: 'm_isolate', cmd: 'isosel', title: 'Show only the selected objects (HI)', ic: true }, { label: 'Restore hidden/isolated', ico: 'm_restore', cmd: 'hidereset', title: 'Reveal all (HR)', ic: true }, { label: 'Hide in View', ico: 'm_temphide', cmd: 'hideinview', title: 'Hide the selected elements permanently in this view', ic: true }, { label: 'Hide Category in View', ico: 'm_temphide', cmd: 'hidecatinview', title: 'Hide the whole category of the selected element in this view', ic: true }, { label: 'Reveal Hidden Elements', ico: 'm_restore', cmd: 'revealhid', title: 'Show elements hidden in this view (magenta) so you can select and unhide them', ic: true }, { label: 'Unhide in View', ico: 'm_restore', cmd: 'unhideinview', title: 'Unhide the selected elements', ic: true }, { label: 'Apply Hide/Isolate to View', ico: 'm_isolate', cmd: 'applytemp', title: 'Make the temporary hide/isolate permanent in this view', ic: true }, { label: 'Graphic overrides', ico: 'm_gfx', cmd: 'overrides', title: 'Change the line color/weight of the selected objects, in this view only', ic: true }] },
      { label: 'Measure', btns: [{ stack: [{ label: 'Measure Between Two References', ico: 'm_measure', cmd: 'measuretool', tool: 'measure', title: 'Measure distance between two points (ME)', ic: true }, G(Object.assign({}, I.dimA, { label: 'Aligned Dimension', ico: 'm_dimalign', ic: true }), 'dim')] }] },
      { label: 'Create', cls: 'ico', btns: [{ label: 'Create Similar', ico: 'm_similar', cmd: 'createsimilar', title: 'Select an object, then click: switch to the drawing tool of its kind/type', ic: true }, { label: 'Create group', ico: 'm_creategroup', cmd: 'grouptool', tool: 'mgroup', title: 'Group objects into a model group', ic: true }, { label: 'Create Parts', ico: 'wall', cmd: 'createparts', title: 'Divide the selected wall(s) into parts by layer (Edit Assembly). Show them with View Properties > Parts Visibility', ic: true }, { label: 'Revert Original', ico: 'wall', cmd: 'revertparts', title: 'Remove the parts and restore the original wall', ic: true }] },
      { label: 'Edit wall', btns: [{ label: 'Opening in wall', ico: 'm_wallop', cmd: 'wallcut', title: 'Wall Opening: pick a wall, sketch a free shape on its face, Finish' }, { label: 'Attach top', ico: 'm_atop', cmd: 'attachtop', title: 'Attach the selected wall tops to the underside of a floor/ceiling/roof' }, { label: 'Attach base', ico: 'm_abase', cmd: 'attachbase', title: 'Attach the wall base to the top of the floor' }, { label: 'Detach', ico: 'm_detach', cmd: 'detachwalls', title: 'Detach top/base' }, { label: 'Edit profile', ico: 'm_profile', cmd: 'wprofile', title: 'Edit the wall shape in elevation (select one wall first)' }] }
    ] },
    { id: 'view', label: 'View', panels: [
      { label: 'Select', btns: [{ label: 'Modify', ico: 'm_modify', cmd: 'select', tool: 'select', big: true, title: 'Modify: return to the standard selection (Esc)' }] },
      { label: 'View direction', btns: [{ label: '3D', ico: 'cube', cmd: 'v3d', view: '3d' }, { label: 'Plan', ico: 'plan', cmd: 'vplan', view: 'plan' }, G(Object.assign({}, I.vFront, { label: 'Elevation' }), 'elev')] },
      { label: 'Graphics', cls: 'wide', btns: [{ label: 'View Templates', ico: 'vtpl', cmd: 'vtplManage', big: true, menu: 'vtpl', title: 'View Templates: apply a template to this view, create a template from this view, or manage the templates' }, { label: 'Visibility/ Graphics', ico: 'edges', cmd: 'vv', big: true, title: 'Visibility/Graphics (VV): show / hide model categories in this view' }, { label: 'Filters', ico: 'vfilter', soon: true, big: true, title: 'Filters: not available yet' }, { label: 'Thin Lines', ico: 'thin', cmd: 'thin', tg: 'thin', big: true, title: 'Thin Lines (TL): draw every line with the same thin weight' }, { stack: [{ label: 'Show Hidden Lines', ico: 'vhid', cmd: 'showHidden', title: 'Show Hidden Lines: see through the model (wireframe) in this view' }, { label: 'Remove Hidden Lines', ico: 'vrmh', cmd: 'removeHidden', title: 'Remove Hidden Lines: back to the Hidden Line style' }, { label: 'Cut Profile', ico: 'vcut', soon: true, title: 'Cut Profile: not available yet' }] }] },
      { label: 'Presentation', btns: [{ label: 'Render', ico: 'vrender', cmd: 'vrender', big: true, title: 'Render: export the 3D view as a large PNG image (local, no cloud)' }, { label: 'Cloud Rendering', ico: 'vcloud', soon: true, big: true, title: 'Cloud Rendering: needs an Autodesk cloud account, not available' }, { label: 'Twinmotion', ico: 'vtwin', soon: true, big: true, title: 'Twinmotion: not available' }] },
      { label: 'Create', cls: 'wide', btns: [{ label: '3D View', ico: 'cube', cmd: 'v3d', big: true, menu: 'v3dm', view: '3d', title: '3D View: default 3D view / camera (perspective)' }, { label: 'Section', ico: 'section', cmd: 'sectiontool', tool: 'section', big: true, title: 'Section: draw a section line in Plan (2 clicks). Double-click the cut line to open the view.' }, { label: 'Callout', ico: 'vcallout', soon: true, big: true, title: 'Callout: not available yet' }, { label: 'Plan Views', ico: 'plan', cmd: 'vplanPick', big: true, menu: 'vplanm', title: 'Plan Views: open the floor plan of a level' }, G(Object.assign({}, I.vFront, { label: 'Elevation', big: true }), 'elev'), { label: 'Drafting View', ico: 'vdraft', soon: true, big: true, title: 'Drafting View: not available yet' }, { label: 'Duplicate View', ico: 'vdup', soon: true, big: true, title: 'Duplicate View: not available yet' }, { label: 'Legends', ico: 'legend', cmd: 'vlegends', big: true, title: 'Legends: show the Legends list in the Project Browser' }, { label: 'Schedules', ico: 'an_sched', cmd: 'vschedPick', big: true, menu: 'vschm', title: 'Schedules: create a schedule / quantities view' }, { label: 'Scope Box', ico: 'scopebox', cmd: 'scopetool', tool: 'scope', big: true, title: 'Scope Box: draw a rectangle with 2 clicks; assign it to a view in Properties ▸ Extents to crop the view to that box' }] },
      { label: 'Sheet Composition', cls: 'wide', btns: [{ label: 'Sheet', ico: 'sheet', cmd: 'newsheet', big: true, title: 'Sheet: create a new sheet (title block, place views on the sheet)' }, { label: 'View', ico: 'vsview', cmd: 'vsPlace', big: true, title: 'View: place a view on a sheet' }, { label: 'Title Block', ico: 'vtblock', cmd: 'vsTitle', big: true, title: 'Title Block: edit the title block of a sheet (Properties panel)' }, { label: 'Revisions', ico: 'vrev', soon: true, big: true, title: 'Revisions: not available yet' }, { label: 'Guide Grid', ico: 'vguide', soon: true, big: true, title: 'Guide Grid: not available yet' }, { label: 'Matchline', ico: 'vmatch', soon: true, big: true, title: 'Matchline: not available yet' }, { label: 'View Reference', ico: 'vref', cmd: 'nvref', tool: 'nvref', big: true, title: 'View Reference: reference to another view / sheet' }, { label: 'Viewports', ico: 'vvports', cmd: 'vsOpenVp', big: true, title: 'Viewports: open the view of the selected viewport on the sheet' }] },
      { label: 'Windows', cls: 'wide', btns: [{ label: 'Switch Windows', ico: 'vswitch', cmd: 'vwSwitch', big: true, title: 'Switch Windows: go to the next open view (Ctrl+Tab)' }, { label: 'Close Inactive', ico: 'vclose', cmd: 'vwCloseInactive', big: true, title: 'Close Inactive: close all open views except the current one' }, { label: 'Tab Views', ico: 'vtabs', cmd: 'vwTabs', big: true, title: 'Tab Views: show the view tabs' }, { label: 'Tile Views', ico: 'vtile', soon: true, big: true, title: 'Tile Views: not available yet' }, { label: 'User Interface', ico: 'vui', cmd: 'vwUI', big: true, menu: 'vuim', title: 'User Interface: show / hide Project Browser, Properties, Status Bar, View tabs' }, { label: 'Canvas Theme', ico: 'vtheme', cmd: 'vwTheme', big: true, menu: 'vthemem', title: 'Canvas Theme: background of the 3D view (White / Gray / Sky)' }] },
      { label: 'Display', btns: [{ label: 'Fit', ico: 'fit', cmd: 'fit', title: 'Zoom to fit all (F)' }, { label: 'Grid', ico: 'grid', cmd: 'grid', tg: 'showGrid' }, { label: 'Edges', ico: 'edges', cmd: 'edges', tg: 'showEdges' }, { label: 'View range', ico: 'plan', cmd: 'viewrange', title: 'View Range of the plan' }, { label: 'Perspective', ico: 'cube', cmd: 'persp', tg: 'persp3d', title: 'On: 3D perspective. Off: 3D orthographic (default)' }] },
      { label: 'Snaps', btns: [{ label: 'Snap grid', ico: 'snapgrid', cmd: 'snapGrid', tg: 'snapGrid' }, { label: 'Snap walls', ico: 'snapwall', cmd: 'snapWall', tg: 'snapWall', title: 'Snap to the ends and body of drawn walls' }, { label: 'Lock 0°/90°', ico: 'ortho', cmd: 'ortho', tg: 'ortho', title: 'Lock horizontal/vertical when drawing. Off by default: free angle in 1° steps (hold Shift to lock 0°/90° temporarily)' }, { html: '<div class="gsz"><label>Grid <select id="gridSel"><option value="100">100 mm</option><option value="250">250 mm</option><option value="500" selected>500 mm</option><option value="1000">1000 mm</option></select></label></div>' }] }
    ] },
    { id: 'mng', label: 'Manage', panels: [
      { label: 'Select', btns: [{ label: 'Modify', ico: 'm_modify', cmd: 'select', tool: 'select', big: true, title: 'Modify: cancel the running command and return to the standard selection (Esc)' }] },
      { label: 'Settings', btns: [
        { label: 'Materials', ico: 'material', cmd: 'materials', big: true, title: 'Materials: Identity, Graphics (shading, surface / cut patterns) and Appearance' },
        { stack: [{ label: 'Object Styles', ico: 'mg_objstyle', cmd: 'mgObjStyles', title: 'Object Styles: line weight, color, pattern and material per category (Projection / Cut)', ic: true }, { label: 'Snaps', ico: 'mg_snaps', cmd: 'mgSnaps', title: 'Snaps: endpoints, midpoints, nearest, work plane grid, quadrants, intersections, tangents, perpendicular, centers; dimension / angular snap steps', ic: true }, { label: 'Project Information', ico: 'mg_info', cmd: 'mgProjInfo', title: 'Project Information: name, number, address, client, issue date... shown on sheet title blocks', ic: true }] },
        { label: 'Parameters Service', ico: 'mg_cloud', cmd: 'mgParamService', big: true, title: 'Parameters Service: cloud parameter library' },
        { stack: [{ label: 'Project Parameters', ico: 'mg_params', cmd: 'mgProjParams', title: 'Project Parameters: parameters of this file, assigned to categories (Type / Instance)', ic: true }, { label: 'Shared Parameters', ico: 'mg_shared', cmd: 'mgSharedParams', title: 'Shared Parameters: parameters stored in an external .txt file (Revit format)', ic: true }, { label: 'Global Parameters', ico: 'mg_global', cmd: 'mgGlobalParams', title: 'Global Parameters: project-level variables (with formulas) that drive dimensions', ic: true }] },
        { stack: [{ label: 'Transfer Project Standards', ico: 'mg_transfer', cmd: 'mgTransfer', title: 'Transfer Project Standards: copy settings from another project file', ic: true }, { label: 'Purge Unused', ico: 'mg_purge', cmd: 'mgPurge', title: 'Purge Unused: delete families, types, materials and styles that are not used', ic: true }, { label: 'Project Units', ico: 'mg_units', cmd: 'mgUnits', title: 'Project Units: display units, rounding and symbols per discipline', ic: true }] },
        { stack: [{ label: 'Structural Settings', ico: 'mg_struct', cmd: 'mgStructSettings', title: 'Structural Settings: rebar cover, load cases / combinations, analytical model', ic: true }, { label: 'MEP Settings', ico: 'mg_mep', cmd: 'mgMepSettings', title: 'MEP Settings: duct / pipe calculation, angles, wire sizes, voltage definitions, load classifications', ic: true }, { label: 'Panel Schedule Templates', ico: 'mg_panel', cmd: 'mgPanelTpl', title: 'Panel Schedule Templates: Branch Panel / Switchboard / Data Panel layouts', ic: true }] },
        { label: 'Additional Settings', ico: 'mg_addset', cmd: 'mgAddSettings', big: true, menu: 'mgAdd', title: 'Additional Settings: Line Weights, Line Styles, Line Patterns, Fill Patterns, Halftone / Underlay, tags, Assembly Code' }
      ] },
      { label: 'Project Location', btns: [{ stack: [{ label: 'Location', ico: 'mg_loc', cmd: 'mgLocation', title: 'Location: city / latitude / longitude for sun and weather' }, { label: 'Coordinates', ico: 'mg_coord', cmd: 'mgCoordinates', menu: 'mgCoord', ic: true, title: 'Coordinates: Acquire / Publish / Specify Coordinates at Point / Reset Shared Coordinates' }, { label: 'Position', ico: 'mg_pos', cmd: 'mgPosition', menu: 'mgPos', ic: true, title: 'Position: Rotate True North, Rotate Project North, Relocate Project' }] }] },
      { label: 'Design Options', btns: [{ label: 'Design Options', ico: 'mg_dopt', cmd: 'mgDesignOptions', big: true, title: 'Design Options: create option sets and options; the model outside them is the Main Model' }, { html: '<div class="stk"><select id="mgDoSel" class="mgsel" title="Active design option (Main Model = no option)"></select><button class="bb ic" data-cmd="mgDoAdd" data-ico="mg_addto" title="Add to Set: add the selected elements to the active option">Add to Set</button><button class="bb ic" data-cmd="mgDoEdit" data-ico="mg_pick" title="Pick to Edit: select the elements of the active option">Pick to Edit</button></div>' }] },
      { label: 'Generative Design', btns: [{ label: 'Create Study', ico: 'mg_gen', cmd: 'mgGenStudy', title: 'Generative Design: Create Study', big: true }, { label: 'Explore Outcomes', ico: 'mg_explore', cmd: 'mgGenExplore', title: 'Generative Design: Explore Outcomes', big: true }] },
      { label: 'Manage Project', btns: [{ label: 'Manage Links', ico: 'mg_links', cmd: 'mgLinks', title: 'Manage Links: Revit / CAD / IFC / PDF-image links: Reload, Reload From, Unload, Remove', big: true }, { label: 'Decal Types', ico: 'mg_decal', cmd: 'mgDecalTypes', title: 'Decal Types: create images that can be placed on flat surfaces (Architecture > Component > Place a Decal)', big: true }, { label: 'Starting View', ico: 'mg_start', cmd: 'mgStartView', title: 'Starting View: the view or sheet that opens first', big: true }] },
      { label: 'Phasing', btns: [{ label: 'Phases', ico: 'mg_phases', cmd: 'mgPhases', title: 'Phases: Phases, Phase Filters and Graphic Overrides', big: true }] },
      { label: 'Selection', btns: [{ stack: [{ label: 'Save', ico: 'mg_selsave', cmd: 'mgSelSave', title: 'Save Selection: store the selected elements under a name', ic: true }, { label: 'Load', ico: 'mg_selload', cmd: 'mgSelLoad', title: 'Load Selection: select a saved set', ic: true }, { label: 'Edit', ico: 'mg_seledit', cmd: 'mgSelEdit', title: 'Edit Selection: rename, delete, add or remove elements of a saved set', ic: true }] }] },
      { label: 'Inquiry', btns: [{ stack: [{ label: 'IDs of Selection', ico: 'mg_ids', cmd: 'mgIds', title: 'IDs of Selection: list the element IDs of the selected elements', ic: true }, { label: 'Select by ID', ico: 'mg_selid', cmd: 'mgSelById', title: 'Select by ID: type one or several element IDs (w12, o3, f1...) then Show / Select', ic: true }, { label: 'Warnings', ico: 'mg_warn', cmd: 'mgWarnings', title: 'Warnings: list model warnings (overlapping walls / openings...) and jump to them', ic: true }] }] },
      { label: 'Project', btns: [{ label: 'New', ico: 'new', cmd: 'new' }, { label: 'Open', ico: 'open', cmd: 'open' }, { label: 'Save', ico: 'save', cmd: 'save' }, { label: 'Export image', ico: 'image', cmd: 'png', title: 'Export the current view as an image (PNG)' }] },
      { label: 'Group', btns: [{ label: 'Wall group', ico: 'wall', cmd: 'addgroup', title: 'Add a new wall group (thickness, height, color)' }] },
      { label: 'Export', btns: [{ label: 'Export IFC', ico: 'ifc', cmd: 'exportifc', big: true, title: 'Export the model to an IFC4 file (.ifc)' }] }
    ] }
  ];
  function setShape(k) { if (S.shape === k && S.tool === 'wall') { syncTools(); return; } endDraft(); S.shape = k; if (S.tool !== 'wall') setTool('wall'); else renderAll(); syncRibbon(); syncTools(); }
  const CTX_SEL = { label: 'Select', foot: 'Select ▾', btns: [{ label: 'Modify', ico: 'm_modify', cmd: 'select', tool: 'select', big: true }] };
  const CTX = {
    place: { label: 'Modify | Place Wall', panels: [CTX_SEL, { label: 'Draw', btns: [...skBtns((k) => ({ shape: k }))] }] },
    oplace: { label: 'Modify | Place Door', panels: [CTX_SEL, { label: 'Place', btns: [{ label: 'Flip hinge', ico: 'door', cmd: 'flipHand', title: 'Flip hinge side (Space)' }] }] },
    cplace: { label: 'Modify | Place Column', panels: [CTX_SEL] },
    fplace: { label: 'Modify | Draw Floor', panels: [CTX_SEL, { label: 'Draw', btns: [...skBtns((k) => ({ fshape: k === 'line' ? 'poly' : k })), { label: 'From walls', ico: 'wall', cmd: 'floorFromWalls', title: 'Create a floor from the selected wall loop' }] }] },
    wcut: { label: 'Modify | Create Wall Opening Sketch', panels: [{ label: 'Mode', btns: [{ label: 'Finish', ico: 'rfcheck', cmd: 'wcfinish', big: true, title: 'Finish and cut the wall' }, { label: 'Cancel', ico: 'rfx', cmd: 'wccancel', big: true, title: 'Discard (Esc)' }] }, { label: 'Draw', btns: [...skBtns((k) => ({ cmd: 'wc' + k }))] }] },
    ofp: { label: 'Modify | Create Opening Boundary', panels: [{ label: 'Mode', btns: [{ label: 'Finish', ico: 'rfcheck', cmd: 'rffinish', big: true, title: 'Finish the sketch and create the opening' }, { label: 'Cancel', ico: 'rfx', cmd: 'rfcancel', big: true, title: 'Discard the sketch' }] }, { label: 'Select', btns: [{ label: 'Modify', ico: 'select', rfm: 'sel', title: 'Select sketch lines' }, { label: 'Delete', ico: 'm_delete', cmd: 'rfdel', title: 'Delete the selected sketch lines (Delete)' }] }, { label: 'Draw', btns: [...skBtns((k) => ({ rfm: k })), { label: 'Pick Walls', ico: 'wall', rfm: 'walls', title: 'Boundary Line: click a wall edge' }] }] },
    rfp: { label: 'Modify | Create Roof Footprint', panels: [{ label: 'Mode', btns: [{ label: 'Finish', ico: 'rfcheck', cmd: 'rffinish', big: true, title: 'Finish the sketch and create the roof' }, { label: 'Cancel', ico: 'rfx', cmd: 'rfcancel', big: true, title: 'Discard the sketch' }] }, { label: 'Select', btns: [{ label: 'Modify', ico: 'select', rfm: 'sel', title: 'Select sketch lines (click, Shift to add); change Defines slope / slope' }, { label: 'Delete', ico: 'm_delete', cmd: 'rfdel', title: 'Delete the selected sketch lines (Delete)' }] }, { label: 'Draw', btns: [...skBtns((k) => ({ rfm: k })), { label: 'Pick Walls', ico: 'wall', rfm: 'walls', title: 'Boundary Line: click a wall — the line is placed on the clicked face, offset by the Overhang' }, { label: 'Slope Arrow', ico: 'rfarrow', rfm: 'arrow', title: 'Slope Arrow: click the tail (low), then the head (high); set the slope in Properties' }] }] },
    esel: { label: 'Modify | Component', panels: [CTX_SEL, { label: 'Edit', btns: [{ label: 'Delete', ico: 'm_delete', cmd: 'delete', title: 'Delete' }, { label: 'Move', ico: 'm_move', cmd: 'moveTool', tool: 'move', title: 'Move (MV): click the base point, then the destination point (in Plan)' }, { label: 'Copy', ico: 'm_copyelem', cmd: 'copyTool', tool: 'copy', title: 'Copy (CO): click the base point, then the destination point' }, { label: 'Xoay 90°', ico: 'rotate', cmd: 'erot', title: 'Rotate 90° about the center (columns, floors, sections)' }, { label: 'Flip Section', ico: 'mirror', cmd: 'secflip', title: 'Flip the section: look the other way (Revit: click the flip arrows next to the section line)' }, { label: 'Floor railing', ico: 'railing', cmd: 'railFloor', title: 'Select a floor: create a railing around the floor edge' }, { label: 'Mirror', ico: 'mirror', cmd: 'emir', title: 'Mirror (flip door hinge side, flip section view direction, flip floor/column)' }] }] },
    dplace: { label: 'Modify | Place Dimensions', panels: [CTX_SEL, { label: 'Dimension', btns: [{ label: 'Aligned', ico: 'dimAl', dkind: 'aligned', title: 'Click 2 edges, then click the placement position' }, { label: 'Linear', ico: 'dimLi', dkind: 'linear', title: 'Horizontal / vertical between edges' }, { label: 'Angular', ico: 'dimAn', dkind: 'angular', title: 'Angle between 2 edges' }] }] },
    dsel: { label: 'Modify | Dimension', panels: [CTX_SEL, { label: 'Edit', btns: [{ label: 'Delete', ico: 'm_delete', cmd: 'delete', title: 'Delete dimension (Delete)' }] }] },
    mlplace: { label: 'Modify | Place Lines', get panels() { return [CTX_SEL, dkPanel('mline'), { label: 'Line Style', btns: [{ html: '<div class="gsz"><label>Line Style: <select id="mlStyle">' + mlStyleOpts() + '</select></label></div>' }] }]; } },
    sepplace: { label: 'Modify | Place Room Separation', get panels() { return [CTX_SEL, dkPanel('sep')]; } },
    gplace: { label: 'Modify | Place Grid', panels: [CTX_SEL, { label: 'Draw', btns: [{ label: 'Line', ico: 'line', gshape: 'line', title: 'Click the start point, then the end point' }, { label: 'Arc', ico: 'arc', gshape: 'arc', title: 'Click the start point, end point, then a point on the arc' }, { label: 'Select line', ico: 'pick', gshape: 'pick', title: 'Click a wall to create a grid along its centerline' }, so('Multi-segment', 'mline')] }] },
    gsel: { label: 'Modify | Grid', panels: [CTX_SEL, { label: 'Edit', btns: [{ label: 'Delete', ico: 'm_delete', cmd: 'delete', title: 'Delete grid (Delete)' }, { label: 'Move', ico: 'm_move', cmd: 'moveTool', tool: 'move', title: 'Move (MV)' }, { label: 'Copy', ico: 'm_copyelem', cmd: 'copyTool', tool: 'copy', title: 'Copy (CO)' }, { label: 'Copy to clipboard', ico: 'm_copy', cmd: 'clipcopy', title: 'Ctrl+C' }, { label: 'Paste', ico: 'm_paste', cmd: 'paste', title: 'Ctrl+V' }] }] },
    sel: { label: 'Modify | Walls', panels: [CTX_SEL, { label: 'Edit', btns: [{ label: 'Delete', ico: 'm_delete', cmd: 'delete', title: 'Delete the selected walls (Delete)' }, { label: 'Move', ico: 'm_move', cmd: 'moveTool', tool: 'move', title: 'Move (MV): click the base point, then the destination point. Or drag the object directly' }, G(I.cpy, 'cpy'), { label: 'Rotate', ico: 'm_rotate', cmd: 'wrot', title: 'Rotate the selected walls by the angle on the Modify tab (default 90°)' }, { label: 'Mirror', ico: 'm_mirror', cmd: 'wmirv', title: 'Mirror vertical' }, { label: 'Cut / join', ico: 'm_cornertrim', cmd: 'trimtool', tool: 'trim', title: 'Join corner' }, { label: 'Align', ico: 'm_align', cmd: 'aligntool', tool: 'align' }, { label: 'Array', ico: 'm_array', cmd: 'arraytool', tool: 'array' }] }, { label: 'Mode', btns: [{ label: 'Edit Profile', ico: 'm_profile', cmd: 'wprofile', big: true, title: 'Edit the wall shape in elevation: drag the top / bottom edge points (select one wall first)' }, { label: 'Reset Profile', ico: 'm_resetprof', cmd: 'wresetprof', big: true, title: 'Return the wall to its original rectangular profile' }] }, { label: 'Modify Wall', btns: [{ label: 'Wall Opening', ico: 'm_wallop', cmd: 'wallcut', big: true, title: 'Cut a rectangular opening in the wall (no door / window)' }, { label: 'Attach Top', ico: 'm_atop', cmd: 'attachtop', big: true, title: 'Attach the selected wall tops to the underside of a floor / ceiling / roof' }, { label: 'Attach Base', ico: 'm_abase', cmd: 'attachbase', big: true, title: 'Attach the wall base to the top of a floor' }, { label: 'Detach', ico: 'm_detach', cmd: 'detachwalls', big: true, title: 'Detach the wall top / base from the floor / roof' }] }] },
  };
  function btnHtml(b) {
    if (b.html) return b.html;
    if (b.stack) return '<div class="stk">' + b.stack.map(btnHtml).join('') + '</div>';
    const at = [b.cmd ? 'data-cmd="' + b.cmd + '"' : '', b.tool ? 'data-tool="' + b.tool + '"' : '', b.tg ? 'data-tg="' + b.tg + '"' : '', b.view ? 'data-view="' + b.view + '"' : '', b.shape ? 'data-shape="' + b.shape + '"' : '', b.gshape ? 'data-gshape="' + b.gshape + '"' : '', b.dkshape ? 'data-dkshape="' + b.dkshape + '"' : '', b.dkind ? 'data-dkind="' + b.dkind + '"' : '', b.fshape ? 'data-fshape="' + b.fshape + '"' : '', b.rfm ? 'data-rfm="' + b.rfm + '"' : '', 'data-ico="' + b.ico + '"', b.soon ? 'disabled' : ''].filter(Boolean).join(' ');
    return '<button class="bb' + (b.big ? ' big' : '') + (b.ic ? ' ic' : '') + (b.soon ? ' soon' : '') + (b.tg ? ' tg' : '') + '" ' + at + ' title="' + esc(b.soon ? b.label + ' — coming soon' : (b.title || b.label)) + '"' + (b.menu ? ' data-menu="' + b.menu + '"' : '') + '>' + esc(b.label) + (b.menu ? '<i class="ar" title="More options">▾</i>' : '') + '</button>';
  }
  let rmenu = null; const closeRMenu = () => { if (rmenu) { rmenu.remove(); rmenu = null; } };
  document.addEventListener('click', (e) => {
    const ar = e.target.closest('#ribbon .bb .ar'); if (ar) { e.stopPropagation(); e.preventDefault(); const bt = ar.closest('.bb'), key = bt.dataset.menu, was = rmenu && rmenu.dataset.k === key; closeRMenu(); if (was || !MENUS[key]) return;
      const m = document.createElement('div'); m.className = 'rmenu'; m.dataset.k = key; m.innerHTML = MENUS[key].map(btnHtml).join(''); document.body.appendChild(m); injectIcons(m); syncTools();
      const r = bt.getBoundingClientRect(); m.style.left = Math.max(2, Math.min(r.left, innerWidth - m.offsetWidth - 4)) + 'px'; m.style.top = (r.bottom + 2) + 'px'; rmenu = m; return; }
    if (rmenu && !e.target.closest('.rmenu')) closeRMenu();
  }, true);
  document.addEventListener('click', (e) => { if (rmenu && e.target.closest('.rmenu .bb')) setTimeout(closeRMenu, 0); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && rmenu) { closeRMenu(); e.stopPropagation(); } }, true);
  window.addEventListener('blur', closeRMenu); window.addEventListener('resize', closeRMenu);
  const panelHtml = (p) => '<div class="rp' + (p.cls ? ' ' + p.cls : '') + '"><div class="rb">' + p.btns.map(btnHtml).join('') + '</div><div class="rl">' + esc(p.label) + (p.foot ? ' ▾' : '') + '</div></div>';
  function buildRibbon() {
    $('#rtabs').innerHTML = RIB.map((t) => '<button class="rt" data-rt="' + t.id + '">' + esc(t.label) + '</button>').join('') + '<button class="rt ctx" data-rt="ctx" hidden></button>';
    $('#ribbon').innerHTML = RIB.map((t) => '<div class="rtab" data-rtab="' + t.id + '">' + t.panels.map(panelHtml).join('') + '</div>').join('') + '<div class="rtab" data-rtab="ctx"></div>';
    injectIcons($('#ribbon')); showTab('arch');
    $('#gridSel').addEventListener('change', (e) => { S.gridMm = +e.target.value; });
  }
  S.rt = 'arch'; S.prevRt = 'arch'; S.ctx = null;
  /* ribbon luôn nằm trọn trong chiều rộng màn hình: thu gọn dần từng panel (nút xếp 3 hàng có chữ → chỉ còn biểu tượng) */
  let fitQ = 0;
  function fitRibbon() {
    const rb = $('#ribbon'), pane = rb && rb.querySelector('.rtab.on'); if (!pane || !rb.clientWidth) return;
    const ps = [...pane.querySelectorAll('.rp')]; for (const q of ps) q.removeAttribute('data-pl');
    if (pane.scrollHeight > rb.clientHeight + 2 && !fitRibbon.lk) { fitRibbon.lk = 1; setTimeout(() => { lockRibbonH(); fitRibbon.lk = 0; }, 0); } const over = () => pane.scrollWidth > rb.clientWidth + 1; if (!over()) return;
    const info = ps.map((q) => ({ q, w: q.offsetWidth, n: q.querySelectorAll('.bb').length })).sort((x, y) => y.w - x.w), top = info.reduce((m, i) => (i.n > m.n ? i : m), info[0]); // panel chính (nhiều nút nhất) giữ chữ lâu nhất
    const many = info.filter((i) => i.n >= 3 && i !== top).concat(top.n >= 3 ? [top] : []), few = info.filter((i) => i.n < 3);
    for (const [lv, grp] of [[1, many], [1, few], [2, many], [2, few]]) for (const i of grp) { i.q.dataset.pl = lv; if (!over()) return; }
  }
  /* chiều cao ribbon tự co theo nội dung cao nhất của mọi tab (nhãn panel luôn hiện đủ, không nhảy khi đổi tab) */
  function lockRibbonH() {
    const rb = $('#ribbon'); if (!rb) return; rb.style.height = 'auto'; rb.style.maxHeight = 'none'; rb.style.minHeight = '0'; let mx = 0; const tabs = $$('.rtab'), cur = tabs.find((x) => x.classList.contains('on'));
    for (const t of tabs) { const was = t.classList.contains('on'); t.classList.add('on'); for (const o of tabs) if (o !== t) o.classList.remove('on'); mx = Math.max(mx, rb.scrollHeight); if (!was) t.classList.remove('on'); }
    for (const t of tabs) t.classList.toggle('on', t === cur); const h = Math.max(90, mx + 2); rb.style.height = h + 'px'; rb.style.minHeight = h + 'px'; rb.style.maxHeight = h + 'px';
  }
  window.addEventListener('load', () => setTimeout(lockRibbonH, 300)); window.addEventListener('resize', () => { clearTimeout(lockRibbonH.t); lockRibbonH.t = setTimeout(lockRibbonH, 200); });
  const fitSoon = () => { if (fitQ) return; fitQ = requestAnimationFrame(() => { fitQ = 0; fitRibbon(); }); };
  (() => { const rb = $('#ribbon'); if (!rb) return; new MutationObserver(fitSoon).observe(rb, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); new ResizeObserver(fitSoon).observe(rb); window.addEventListener('resize', fitSoon); fitSoon(); })();
  function showTab(id) { S.rt = id; for (const x of $$('.rt')) x.classList.toggle('on', x.dataset.rt === id); for (const x of $$('.rtab')) x.classList.toggle('on', x.dataset.rtab === id); }
  $('#rtabs').addEventListener('click', (e) => { const t = e.target.closest('.rt'); if (t) showTab(t.dataset.rt); });
  /* ---------- tab ngữ cảnh như Revit: Select + các panel chuẩn của tab Modify + panel riêng của lệnh ---------- */
  const modCtx = () => {
    CTX.malign = { label: 'Modify | Align', get panels() { const o = (v, l) => '<option value="' + v + '"' + ((S.alPref || 'face') === v ? ' selected' : '') + '>' + l + '</option>'; return [CTX_SEL, ...MODSTD(), { label: 'Align', cls: 'wide', btns: [{ html: '<div class="ropt"><label class="ck"><input type="checkbox" id="optAlMulti"' + (S.alMulti ? ' checked' : '') + '> Multiple Alignment</label><label class="ck"><input type="checkbox" id="optAlLock"' + (S.alLock ? ' checked' : '') + '> Lock</label></div><div class="ropt"><label>Prefer: <select id="optAlPref">' + o('face', 'Wall faces') + o('center', 'Wall centerlines') + o('coreface', 'Faces of core') + o('corecenter', 'Center of core') + '</select></label><label>Pattern: <select disabled><option>Entire Surface</option></select></label></div>' }] }]; } };
    CTX.cplace = { label: 'Modify | Place', get panels() { return [CTX_SEL, ...MODSTD()]; } };
    /* chọn tường / cửa đi / cửa sổ: tab ngữ cảnh giữ đủ panel của Modify rồi thêm panel riêng, như Revit */
    CTX.sel = { label: 'Modify | Walls', get panels() { return [CTX_SEL, ...MODSTD(), { label: 'Mode', btns: [{ label: 'Edit Profile', ico: 'm_profile', cmd: 'wprofile', big: true, title: 'Edit the wall shape in elevation: drag the top / bottom edge points (select one wall first)' }, { label: 'Reset Profile', ico: 'm_resetprof', cmd: 'wresetprof', big: true, title: 'Return the wall to its original rectangular profile' }] }, { label: 'Modify Wall', btns: [{ label: 'Wall Opening', ico: 'm_wallop', cmd: 'wallcut', big: true, title: 'Cut a rectangular opening in the wall (no door / window)' }, { label: 'Attach', ico: 'm_atop', cmd: 'attachtop', menu: 'wattach', big: true, title: 'Attach Top / Base: attach the selected wall to a floor / ceiling / roof' }, { label: 'Detach', ico: 'm_detach', cmd: 'detachwalls', menu: 'wdetach', big: true, title: 'Detach Top / Base: release the wall from the floor / roof' }] }]; } };
    const hostCtx = (lab) => ({ label: 'Modify | ' + lab, get panels() { return [CTX_SEL, ...MODSTD(), { label: 'Mode', btns: [{ label: 'Edit Family', ico: 'component', soon: true, big: true, title: 'Edit Family: not available yet' }] }, { label: 'Host', btns: [{ label: 'Pick New Host', ico: 'pickhost', cmd: 'pickhost', tool: 'pickhost', big: true, title: 'Pick New Host: click another wall to move the ' + lab.toLowerCase().slice(0, -1) + ' onto it' }] }]; } });
    CTX.dorsel = hostCtx('Doors'); CTX.winsel = hostCtx('Windows');
    /* các loại đối tượng khác: cùng bộ panel Modify, thêm panel riêng của loại đó */
    const elCtx = (lab, extra) => ({ label: 'Modify | ' + lab, get panels() { return [CTX_SEL, ...MODSTD(), ...(extra ? extra() : [])]; } });
    CTX.esel = elCtx('Component'); CTX.colsel = elCtx('Columns'); CTX.stairsel = elCtx('Stairs'); CTX.railsel = elCtx('Railings'); CTX.roomsel = elCtx('Rooms'); CTX.areasel = elCtx('Areas');
    CTX.ceilsel = elCtx('Ceilings'); CTX.toposel = elCtx('Toposolid', () => [
      { label: 'Mode', btns: [{ label: 'Edit Sketch', ico: 'select', cmd: 'topoSketch', big: true, title: 'Edit the toposolid boundary sketch' }] },
      { label: 'Shape Editing', btns: [{ label: 'Modify Sub Elements', ico: 'select', cmd: 'topoSubEl', big: true, title: 'Click a point and change its elevation' }, { label: 'Add Point', ico: 'ms_topo', cmd: 'topoAddPt', title: 'Add a point on the surface (elevation along the surface)' }, { label: 'Add Point (Absolute)', ico: 'ms_topo', cmd: 'topoAddPtAbs', title: 'Add points at an absolute elevation' }, { label: 'Add Split Line', ico: 'wall', cmd: 'topoAddSplit', title: 'Add a split line between two points' }, { label: 'Delete Point', ico: 'select', cmd: 'topoDelPt', title: 'Click a point to delete it (boundary points cannot be deleted)' }, { label: 'Pick Supports', ico: 'wall', cmd: 'topoPick', title: 'Use a wall as a support: its ends take the wall top elevation' }, { label: 'Reset Shape', ico: 'undo', cmd: 'topoReset', title: 'Reset the surface to flat' }] },
      { label: 'Toposolid Shaping', btns: [{ label: 'Sub-divide', ico: 'ms_topo', cmd: 'topoSubdiv', title: 'Create a sub-division region' }, { label: 'Simplify Toposolid', ico: 'ms_topo', cmd: 'topoSimplify', title: 'Reduce the number of points' }, { label: 'Excavate', ico: 'ms_topo', cmd: 'topoExc', title: 'Excavate with a floor / mass' }, { label: 'Unexcavate', ico: 'ms_topo', cmd: 'topoUnexc', title: 'Remove an excavation' }] }
    ]); CTX.masssel = elCtx('Mass');
    CTX.flrsel = elCtx('Floors', () => [{ label: 'Create', btns: [{ label: 'Railing', ico: 'railing', cmd: 'railFloor', big: true, title: 'Floor railing: create a railing around the edge of the selected floor' }] }]);
    CTX.rsel = elCtx('Roofs', () => [{ label: 'Mode', btns: [{ label: 'Edit Footprint', ico: 'roof', cmd: 'editroof', big: true, title: 'Edit the roof boundary, which edges define slope, and the slope arrow' }] }]);
    window.__eselMode = (k) => { const c = k[0]; if (c === 'o') { const o = doc.opening(+k.slice(1)); return o ? (o.kind === 'door' ? 'dorsel' : 'winsel') : 'esel'; } if (c === 'f') { const f = doc.floor(+k.slice(1)), b = f && f.sub; return b === 'roof' ? 'rsel' : b === 'ceiling' ? 'ceilsel' : b === 'topo' ? 'toposel' : b === 'mass' ? 'masssel' : b ? 'esel' : 'flrsel'; } return { c: 'colsel', t: 'stairsel', r: 'railsel', m: 'roomsel', a: 'areasel' }[c] || 'esel'; };
    CTX.msplit = { label: 'Modify | Split', get panels() { return [CTX_SEL, ...MODSTD(), { label: 'Adjustments', btns: [{ html: '<div class="ropt"><label class="ck"><input type="checkbox" disabled> Delete Inner Segment</label></div>' }] }]; } };
    CTX.msplitg = { label: 'Modify | Split Elements With Gap', get panels() { return [CTX_SEL, ...MODSTD(), { label: 'Constraints', btns: [{ html: '<div class="ropt"><label>Joint Gap: <input data-sgap="1" type="number" step="10" min="1" value="' + S.sgap + '"></label></div>' }] }]; } };
  };
  const MODSTD = () => RIB.find((t) => t.id === 'mod').panels.filter((p) => ['Properties', 'Clipboard', 'Geometry', 'Controls', 'Modify', 'View', 'Measure', 'Create'].includes(p.label));
  modCtx();
  (() => {
    const std = MODSTD(), soon = (label, ico, big, title) => ({ label, ico, soon: true, big, title });
    const mode = (lab) => ({ label: 'Mode', btns: [{ label: 'Load Family', ico: 'loadfam', cmd: 'loadfam', big: true, title: 'Load Family: load a family file (.kbf) into the project' }, Object.assign(soon('Model In-place', 'component', true), { title: 'Model In-place: not available yet' })] });
    const IC = (b) => '<g fill="none" stroke="#36485f" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + b + '</g>', BL = '#3f66c8';
    Object.assign(window.KMIcons, {
      arcSER: IC('<path d="M5 24A14 14 0 0 1 27 24"/>') + '<circle cx="5" cy="24" r="2" fill="' + BL + '"/><circle cx="27" cy="24" r="2" fill="' + BL + '"/><circle cx="16" cy="10" r="2" fill="' + BL + '"/>',
      arcCE: IC('<path d="M6 22A12 12 0 0 1 26 22" stroke-dasharray="2 2"/><path d="M16 22L6 22M16 22L26 22"/>') + '<circle cx="16" cy="22" r="2" fill="' + BL + '"/>',
      arcTan: IC('<path d="M4 24H14A9 9 0 0 0 23 15"/>') + '<circle cx="23" cy="15" r="2" fill="' + BL + '"/>',
      arcFil: IC('<path d="M6 26V12A8 8 0 0 1 14 4H27" stroke-dasharray="2 2"/><path d="M6 26V14Q6 6 14 6H26"/>'),
      ellipse: IC('<ellipse cx="16" cy="16" rx="12" ry="8" stroke-dasharray="2 2"/>') + '<circle cx="16" cy="16" r="2" fill="' + BL + '"/>',
      pellipse: IC('<path d="M5 20A12 8 0 0 1 27 12" stroke-dasharray="2 2"/>') + '<circle cx="5" cy="20" r="2" fill="' + BL + '"/><circle cx="27" cy="12" r="2" fill="' + BL + '"/>',
      spline: IC('<path d="M4 22C10 4 14 28 20 14S26 8 28 10" stroke-dasharray="2 2"/>') + '<circle cx="4" cy="22" r="2" fill="' + BL + '"/><circle cx="28" cy="10" r="2" fill="' + BL + '"/>',
      picklines: IC('<path d="M4 26L26 8" stroke-dasharray="3 2"/>') + '<path d="M18 16l8 3-3 2 4 5-2 2-5-4-2 3z" fill="#fff" stroke="#222" stroke-width="1"/>',
      pickfaces: '<rect x="6" y="10" width="14" height="14" fill="#7fc47f" stroke="#2f7a2f" stroke-width="1.5"/><path d="M18 16l8 3-3 2 4 5-2 2-5-4-2 3z" fill="#fff" stroke="#222" stroke-width="1"/>',
      cpolygon: IC('<path d="M16 3L28 12L23 27H9L4 12z" stroke-dasharray="2 2"/><circle cx="16" cy="16" r="11" stroke-width="1"/>'),
      pickhost: '<rect x="3" y="20" width="26" height="6" fill="#dfe3ea" stroke="#36485f" stroke-width="1.4"/><rect x="8" y="5" width="9" height="15" fill="#e8c28a" stroke="#8a5d00" stroke-width="1.3"/><circle cx="15" cy="13" r="1" fill="#8a5d00"/><path d="M20 8h7M24 5l3 3-3 3" fill="none" stroke="#3f66c8" stroke-width="1.8"/>',
      joinA: '<rect x="3" y="5" width="20" height="14" rx="2" fill="#4a78d6" stroke="#2b4f9e" stroke-width="1.5"/><rect x="9" y="13" width="20" height="14" rx="2" fill="#6f98e8" stroke="#2b4f9e" stroke-width="1.5"/>',
      joinAL: '<rect x="3" y="5" width="20" height="14" rx="2" fill="#4a78d6" stroke="#2b4f9e" stroke-width="1.5"/><rect x="9" y="13" width="20" height="14" rx="2" fill="#6f98e8" stroke="#2b4f9e" stroke-width="1.5"/><rect x="17" y="18" width="11" height="9" rx="1.5" fill="#f2b632" stroke="#8a5d00"/>'
    });

    /* Bộ icon Draw chuẩn (nét xanh đen, điểm điều khiển xanh dương, nét phụ xám) — dùng chung cho mọi bảng Draw */
    const DW = (b) => '<g fill="none" stroke="#1f2a44" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + b + '</g>', GD = (b) => '<g fill="none" stroke="#9aa7bd" stroke-width="1.1" stroke-dasharray="2.5 2" stroke-linecap="round">' + b + '</g>', DT = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 2.3) + '" fill="#3f7be0" stroke="#2b55b0" stroke-width="1"/>', FL = '#eef1f6';
    const dws = {
      dw_line: DW('<path d="M6 26L26 6"/>') + DT(6, 26) + DT(26, 6),
      dw_rect: DW('<rect x="6" y="8" width="20" height="16" fill="' + FL + '"/>') + DT(6, 8) + DT(26, 8) + DT(6, 24) + DT(26, 24),
      dw_polygon: GD('<circle cx="16" cy="17" r="11.5"/>') + DW('<path d="M16 6.5L26 14.1L22.1 26.4H9.9L6 14.1z" fill="' + FL + '"/>') + DT(16, 17) + DT(16, 6.5, 2) + DT(26, 14.1, 2) + DT(22.1, 26.4, 2) + DT(9.9, 26.4, 2) + DT(6, 14.1, 2),
      dw_cpolygon: DW('<path d="M16 6L26.5 13.6L22.5 26H9.5L5.5 13.6z" fill="' + FL + '"/>') + DT(16, 17) + DT(24.5, 19.8, 1.8) + DT(22.5, 26, 2.1),
      dw_circle: DW('<circle cx="16" cy="16" r="10.5" fill="' + FL + '"/>') + DT(16, 16) + DT(23.4, 23.4),
      dw_arc: DW('<path d="M6 27A22 22 0 0 1 26 6"/>') + DT(6, 27) + DT(26, 6) + DT(10.4, 15.4),
      dw_arcce: DW('<path d="M7 27A19 19 0 0 1 26 8"/>') + '<g fill="none" stroke="#9aa7bd" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 27H11M13.5 24.8L11 27L13.5 29.2M24 25L15 15M15 18.2V15H18.2"/></g>' + DT(7, 27) + DT(26, 8) + DT(26, 27),
      dw_arctan: GD('<path d="M7 6.5H27M7 6.5V19"/>') + DW('<path d="M7 27V19C7 11 11 6.5 16 6.5C20 6.5 23 8.5 25 12"/>') + DT(7, 19) + DT(16, 6.5) + DT(25, 12),
      dw_fillet: GD('<path d="M7 7H17V18H7z"/>') + DW('<path d="M7 27V18Q7 7 17 7H27"/>') + DT(7, 18) + DT(17, 7),
      dw_spline: '<path d="M6 26L7.5 9.5M26 8L24.5 24.5" stroke="#3f7be0" stroke-width="1.4" fill="none"/>' + DW('<path d="M6 26C6 8 13 6 16 14C19 22 25 24 26 8"/>') + DT(6, 26, 2) + DT(26, 8, 2) + DT(7.5, 9.5, 2) + DT(24.5, 24.5, 2),
      dw_ellipse: DW('<ellipse cx="16" cy="16" rx="12" ry="8" fill="' + FL + '"/>') + '<g stroke="#9aa7bd" stroke-width="1"><path d="M4 16H28M16 8V24"/></g>' + DT(16, 16) + DT(4, 16, 2) + DT(28, 16, 2) + DT(16, 8, 2) + DT(16, 24, 2),
      dw_pellipse: DW('<path d="M10 6C22 6 26 11 26 16C26 21 22 26 10 26"/>') + DT(10, 6) + DT(26, 16) + DT(10, 26),
      dw_pick: '<path d="M7 26L25 7" stroke="#1fa971" stroke-width="2" stroke-linecap="round"/><circle cx="7" cy="26" r="2.3" fill="#1fa971"/><circle cx="25" cy="7" r="2.3" fill="#1fa971"/><path d="M15 16V28L18.2 25.2L20.6 30L23 28.8L20.7 24.2H25.5z" fill="#f2811d" stroke="#1f2a44" stroke-width="1.2" stroke-linejoin="round"/>',
      dw_pickfaces: '<path d="M5 11L15 6V23L5 28z" fill="#d5dbe6" stroke="#8a96ab" stroke-width="1.4" stroke-linejoin="round"/><path d="M5 28L15 23L27 28L17 33" fill="none"/><path d="M15 23L27 26" stroke="#8a96ab" stroke-width="1.4" fill="none"/><path d="M19 12V24L21.8 21.6L24 26L26 25L24 21H28z" fill="#fff" stroke="#1f2a44" stroke-width="1.2" stroke-linejoin="round"/>'
    };
    Object.assign(window.KMIcons, dws);
    const GALDEF = [
      [['Line', 'dw_line', 'line', 'Line: click each point; click the first point to close'], ['Start-End-Radius Arc', 'dw_arc', 'arc', 'Start-End-Radius Arc: click start, end, then a point on the arc'], ['Ellipse', 'dw_ellipse', 'ellipse']],
      [['Rectangle', 'dw_rect', 'rect', 'Rectangle: click two opposite corners'], ['Center-ends Arc', 'dw_arcce', 'arcce'], ['Partial Ellipse', 'dw_pellipse', 'pellipse']],
      [['Inscribed Polygon', 'dw_polygon', 'polygon', 'Inscribed Polygon: click the center, then a vertex'], ['Tangent End Arc', 'dw_arctan', 'arctan'], ['Pick Lines', 'dw_pick', 'pick']],
      [['Circumscribed Polygon', 'dw_cpolygon', 'cpolygon'], ['Fillet Arc', 'dw_fillet', 'arcfil'], ['Pick Faces', 'dw_pickfaces', 'pickfaces']],
      [['Circle', 'dw_circle', 'circle', 'Circle: click the center, then the radius'], ['Spline', 'dw_spline', 'spline']]];
    /* Bảng Draw dùng chung cho MỌI lệnh vẽ: m[key] = thuộc tính nút (shape / fshape / rfm / cmd / gshape…); thiếu → nút xám */
    const galPanel = (m, extra) => ({ label: 'Draw', cls: 'gal', btns: (extra ? [extra] : []).concat(GALDEF.map((col) => ({ stack: col.map(([label, ico, key, title]) => { const x = m[key]; return x ? Object.assign({ label, ico, title: title || label, ic: true }, x) : { label, ico, soon: true, title: label + ': not available yet', ic: true }; }) })), [{ html: '<div class="galar"><i>▲</i><i>▼</i><i>▾</i></div>' }]) });
    const KS = ['line', 'rect', 'polygon', 'circle', 'arc'], KS2 = KS.concat(['cpolygon', 'arcce', 'arctan', 'ellipse', 'pellipse']), mk = (f) => Object.fromEntries(KS.map((k) => [k, f(k)])), mk2 = (f) => Object.fromEntries(KS2.map((k) => [k, f(k)]));
    CTX.place.panels = [CTX_SEL, ...std,
      galPanel(mk2((k) => ({ shape: k }))),
      { label: 'Placement', btns: [soon('Place By Room', 'room', true, 'Place walls by room boundary: not available yet'), soon('Place By Segment', 'wall', true, 'Place walls by segment: not available yet')] },
      { label: 'Join', cls: 'joinp', btns: [{ stack: [{ label: 'Auto Join', ico: 'joinA', cmd: 'wjoinA', title: 'Auto Join: walls join automatically where they meet (Join Status: Allow)' }, soon('Auto Join & Lock', 'joinAL', false, 'Auto Join & Lock: not available yet')] }] }];
    CTX.oplace = { label: 'Modify | Place Door', panels: [CTX_SEL, ...std, mode()] };
    CTX.ceilctx = { label: 'Modify | Place Ceiling', panels: [CTX_SEL, ...std, { label: 'Ceiling', btns: [{ label: 'Automatic Ceiling', ico: 'ceiling', cmd: 'ceilAuto', big: true, title: 'Automatic Ceiling: click inside a closed room (walls) to create the ceiling there' }, { label: 'Sketch Ceiling', ico: 'ceiling', cmd: 'ceilSketch', big: true, title: 'Sketch Ceiling: draw the ceiling boundary yourself' }] }] };
    CTX.wplace = { label: 'Modify | Place Window', panels: [CTX_SEL, ...std, mode()] };
    CTX.compl = { label: 'Modify | Place Component', panels: [CTX_SEL, ...std, mode()] };
    CTX.colpl = { label: 'Modify | Place Column', panels: [CTX_SEL, ...std, mode()] };
    const old = CTX.rfp.panels, fin = old.find((q) => q.label === 'Mode'), del = old.find((q) => q.label === 'Select').btns[1], drawOld = old.find((q) => q.label === 'Draw').btns;
    const sh = drawOld.filter((b) => b.rfm && !['walls', 'arrow'].includes(b.rfm)).map((b) => Object.assign({}, b, { ic: true })), pick = drawOld.find((b) => b.rfm === 'walls'), arr = drawOld.find((b) => b.rfm === 'arrow');
    CTX.rfp.panels = [{ label: 'Select', btns: [{ label: 'Modify', ico: 'm_modify', rfm: 'sel', big: true, title: 'Select sketch lines (click, Shift to add); change Defines slope / slope' }, { label: 'Delete', ico: 'm_delete', cmd: 'rfdel', ic: true, title: 'Delete the selected sketch lines (Delete)' }] }, ...std,
      fin,
      { label: 'Draw', btns: [{ stack: [Object.assign({}, sh[0], { label: 'Boundary Line', ic: false, title: 'Boundary Line: draw the roof outline with the shape on the right' }), Object.assign({}, arr, { ico: 'rfarrow' })] }, { stack: sh.slice(0, 3) }, { stack: sh.slice(3).concat([Object.assign({}, pick, { ic: true })]) }] },
      { label: 'Work Plane', btns: [soon('Set', 'wpset', true, 'Set work plane: not available yet'), soon('Show', 'wpshow', true, 'Show work plane: not available yet'), Object.assign({}, I.ref, { label: 'Ref Plane', big: true }), soon('Viewer', 'wpviewer', true, 'Viewer: not available yet')] },
      { label: 'Tools', btns: [soon('Align Eaves', 'm_align', true, 'Align Eaves: not available yet'), { stack: [soon('Adjust Height', 'm_move', false), soon('Adjust Overhang', 'm_move', false)] }] }];
    CTX.fplace.panels = [CTX_SEL, galPanel(Object.assign(mk2((k) => ({ fshape: k === 'line' ? 'poly' : k })), { pick: { cmd: 'floorFromWalls', label: 'Pick Walls', title: 'Pick Walls: create a floor from the selected wall loop' } }))];
    CTX.cplace = { label: 'Modify | Place', get panels() { return S.tool === 'shaft' ? [CTX_SEL, ...MODSTD(), galPanel(Object.fromEntries(['rect', 'polygon', 'circle', 'ellipse'].map((k) => [k, { cmd: 'shm' + k }])))] : [CTX_SEL, ...MODSTD()]; } };
    CTX.wcut.panels = [CTX.wcut.panels[0], galPanel(Object.fromEntries(['line', 'rect', 'polygon', 'circle', 'arc', 'ellipse', 'pellipse'].map((k) => [k, { cmd: 'wc' + k }])))];
    CTX.ofp.panels = [CTX.ofp.panels[0], CTX.ofp.panels[1], galPanel(Object.assign(mk2((k) => ({ rfm: k })), { pick: { rfm: 'walls', label: 'Pick Walls', title: 'Pick Walls: click a wall edge' } }))];
    { const dr = CTX.rfp.panels.findIndex((q) => q.label === 'Draw'), arrB = CTX.rfp.panels[dr].btns[0].stack[1]; CTX.rfp.panels[dr] = galPanel(Object.assign(mk2((k) => ({ rfm: k })), { pick: { rfm: 'walls', label: 'Pick Walls', title: 'Pick Walls: click a wall edge' } }), { stack: [arrB] }); }
    CTX.gplace.panels = [CTX_SEL, galPanel({ line: { gshape: 'line', title: 'Line: click the start point, then the end point' }, arc: { gshape: 'arc', title: 'Arc: click the start point, end point, then a point on the arc' }, pick: { gshape: 'pick', title: 'Pick Lines: click a wall to create a grid along its centerline' } })];
    void del; void drawOld;
  })();
  /* Modify: các công cụ này vẫn ở trong tab Modify (nút sáng), chỉ có thanh Options; Align / Split / Split with Gap mở tab ngữ cảnh 'Modify | …' như Revit */
  const MODSTAY = new Set(['offset', 'mirpick', 'mirdraw', 'mtype', 'trim', 'trimm', 'array', 'measure', 'move', 'copy', 'joingeo', 'unjoingeo', 'jswitch', 'wjoin']);
  function modToolOpts() {
    const t = S.tool, ck = (a, l, on, dis) => '<label class="ck"><input type="' + a + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '> ' + l + '</label>';
    if (t === 'offset') return '<label class="ck"><input type="radio" name="offm" disabled> Graphical</label><label class="ck"><input type="radio" name="offm" checked> Numerical</label><label>Offset: <input data-offd="1" type="number" step="10" min="1" value="' + S.offd + '"> mm</label>' + ck('checkbox', 'Copy', true, true);
    if (t === 'mirpick' || t === 'mirdraw') return '<label class="ck"><input type="checkbox" data-mircopy="1"' + (S.mirCopy !== false ? ' checked' : '') + '> Copy</label>';
    if (t === 'measure') return '<label>Total Length: <input disabled size="8"></label>' + ck('checkbox', 'Chain', false, true);
    if (t === 'move' || t === 'copy') return ck('checkbox', 'Constrain', false, true) + ck('checkbox', 'Disjoin', false, true) + (t === 'copy' ? ck('checkbox', 'Multiple', true, true) : '');
    if (t === 'array') return ck('checkbox', 'Group And Associate', false, true);
    return '';
  }
  const CPL = { mline: 'Place Model Line', ref: 'Place Reference Plane', t3d: 'Place 3D Text', mgroup: 'Create Group', shaft: 'Create Shaft Opening Sketch', face: 'Opening by Face', dormer: 'Dormer Opening', curtain: 'Place Curtain Wall', cgrid: 'Place Curtain Grid', cmull: 'Place Mullion', mbf: 'Model by Face', lcont: 'Label Contours', room: 'Place Room', area: 'Place Area', sep: 'Place Room Separation', stair: 'Create Stair', railing: 'Create Railing Path', comp: 'Place Component' };
  const ctxLabel = (mode) => (mode === 'ofp' && S.rf && S.rf.open && S.rf.open.kind === 'ceiling' ? 'Modify | Create Ceiling Boundary' : mode === 'cplace' && CPL[S.tool] ? 'Modify | ' + CPL[S.tool] : CTX[mode].label);
  function syncRibbon() {
    const MODCTX = { align: 'malign', split: 'msplit', splitg: 'msplitg' }, mode = MODCTX[S.tool] || (S.tool === 'wallcut' && S.wc && S.wc.step === 'draw' && S.view === '3d' ? 'wcut' : S.tool === 'rooffp' && S.rf ? (S.rf.open ? 'ofp' : 'rfp') : S.tool === 'wall' ? 'place' : S.tool === 'mline' ? 'mlplace' : S.tool === 'sep' ? 'sepplace' : S.tool === 'ceilplace' ? 'ceilctx' : S.tool === 'door' ? 'oplace' : S.tool === 'window' ? 'wplace' : S.tool === 'comp' ? 'compl' : S.tool === 'column' ? 'colpl' : S.tool === 'stair' || S.tool === 'stair' || S.tool === 'railing' || S.tool === 'room' || S.tool === 'area' || S.tool === 'sep' || NOTE_T[S.tool] || POLY_N[S.tool] || ['comp', 't3d', 'mline', 'ref', 'level', 'shaft', 'curtain', 'mgroup', 'cgrid', 'cmull', 'face', 'dormer', 'mbf', 'lcont'].includes(S.tool) ? 'cplace' : S.tool === 'floor' ? 'fplace' : S.esel ? window.__eselMode(S.esel) : S.tool === 'grid' ? 'gplace' : S.tool === 'dim' ? 'dplace' : S.dsel ? 'dsel' : S.gsel ? 'gsel' : (S.sel.length ? 'sel' : null)), tab = $('.rt.ctx'), pane = $('.rtab[data-rtab=ctx]');
    if (!mode && MODSTAY.has(S.tool) && S.rt !== 'mod') showTab('mod');
    if (mode !== S.ctx) {
      if (mode) { tab.hidden = false; tab.textContent = ctxLabel(mode); pane.innerHTML = CTX[mode].panels.map(panelHtml).join(''); injectIcons(pane); for (const b of $$('.rtab[data-rtab=ctx] [data-tool]')) b.classList.toggle('on', b.dataset.tool === S.tool); if (!S.ctx && S.rt !== 'ctx') S.prevRt = S.rt; showTab('ctx'); }
      else { tab.hidden = true; if (S.rt === 'ctx') showTab(S.prevRt || 'arch'); }
      S.ctx = mode;
    }
    const ob = $('#optbar');
    if (mode) {
      const lab = '<b class="obl">' + esc(ctxLabel(mode)) + '</b>';
      if (DKCFG[S.tool]) {
        ob.innerHTML = lab + dkOptionsHtml(S.tool);
      } else if (S.tool === 'wall') {
        const g = doc.group(S.cur), opt = (v, l, cur) => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + l + '</option>';
        ob.innerHTML = lab + '<label>Level: <select id="optLvl">' + doc.levels.map((x) => '<option value="' + x.id + '"' + (x.id === S.planLevel ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>'
          + '<label>Height: <select disabled><option>Unconnected</option></select><input id="optH" type="number" min="1" step="50" value="' + g.heightMm + '"> mm</label>'
          + '<label>Location Line: <select id="optLoc">' + Object.keys(MD.LOC).map((k) => opt(k, esc(MD.LOC[k]), S.wloc || 'center')).join('') + '</select></label>'
          + (S.shape === 'line' ? '<label class="ck"><input type="checkbox" id="optChain"' + (S.chain ? ' checked' : '') + '> Chain</label>' : '') + ((S.shape === 'polygon' || S.shape === 'cpolygon') ? '<label>Number of sides: <input id="optSides" type="number" min="3" max="64" value="' + S.sides + '"></label>' : '')
          + '<label>Offset: <input id="optOff" type="number" step="10" value="' + (S.woff || 0) + '"> mm</label><label class="ck"><input type="checkbox" disabled> Radius:</label><input disabled value="1000" size="5">'
          + '<label>Join Status: <select id="optJoin">' + opt('yes', 'Allow', S.wjoin || 'yes') + opt('no', 'Disallow', S.wjoin || 'yes') + '</select></label>';
      } else if (S.tool === 'dim') {
        const op = (v, l, cur) => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + l + '</option>', ang = S.dkind === 'angular' || S.dkind === 'radial' || S.dkind === 'diameter';
        ob.innerHTML = lab + '<label>Type <select id="optDtk">' + op('diag', 'Diagonal 3 mm', S.dtk || 'diag') + op('arrow', 'Arrow filled 3 mm', S.dtk || 'diag') + op('dot', 'Dot', S.dtk || 'diag') + '</select></label>'
          + (ang ? '' : '<label>Pick <select id="optDpick">' + op('ref', 'Individual References', S.dpick || 'ref') + op('wall', 'Entire Walls', S.dpick || 'ref') + '</select></label>'
            + '<label>Prefer <select id="optDpref">' + op('face', 'Wall faces', S.dprefer || 'face') + op('center', 'Wall centerlines', S.dprefer || 'face') + op('core', 'Layer boundaries (core)', S.dprefer || 'face') + '</select></label>'
            + (S.dpick === 'wall' ? '<label>Openings <select id="optDopen">' + op('centers', 'Centers', S.dopen || 'centers') + op('widths', 'Widths', S.dopen || 'centers') + op('none', 'None', S.dopen || 'centers') + '</select></label><label class="ck"><input type="checkbox" id="optDwalls"' + (S.dwalls !== false ? ' checked' : '') + '> Intersecting walls</label>' : '')
            + '<label class="ck"><input type="checkbox" id="optDeq"' + (S.deq ? ' checked' : '') + '> EQ</label>');
      } else if (S.tool === 'rooffp' && S.rf) {
        const R = S.rf, selL = R.sel.map((i) => R.lines[i]).filter(Boolean), dv = selL.length ? selL.every((l) => l.def) : R.def;
        const rfSd = (R.mode === 'polygon' || R.mode === 'cpolygon') ? sidesLab() : '';
        if (R.open) ob.innerHTML = rfSd + lab + '<label>Offset <input id="optRfOv" type="number" step="50" value="' + R.ov + '"> mm</label><label class="ck"><input type="checkbox" id="optRfExt"' + (R.ext ? ' checked' : '') + '> Extend to wall core</label>' + (R.mode === 'polygon' ? sidesLab() : '');
        else ob.innerHTML = rfSd + lab + '<label class="ck"><input type="checkbox" id="optRfDef"' + (dv ? ' checked' : '') + '> Defines slope</label><label>Slope <input id="optRfSlope" type="number" min="1" max="79" step="1" value="' + (selL.length ? selL[0].slope : R.slope) + '" style="width:52px">°</label><label>Offset <input id="optRfOv" type="number" step="50" value="' + R.ov + '"> mm</label><label class="ck"><input type="checkbox" id="optRfExt"' + (R.ext ? ' checked' : '') + '> Extend to wall core</label>' + (R.mode === 'polygon' ? sidesLab() : '');
      } else if (S.tool === 'ceilplace' || (S.tool === 'floor' && S.fsub === 'ceiling' && S.fshape !== 'polygon' && S.fshape !== 'cpolygon')) ob.innerHTML = lab + '<label>Type: <select id="optCeilType">' + MD.CEIL_TYPES.map((t) => '<option value="' + t.id + '"' + (t.id === S.ceilDef.type ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</select></label><label>Height Offset from Level: <input id="optCeilOff" type="number" step="50" value="' + S.ceilDef.off + '"> mm</label>';
      else if (S.tool === 'floor' && (S.fshape === 'polygon' || S.fshape === 'cpolygon')) ob.innerHTML = lab + sidesLab();
      else if (S.tool === 'wallcut' && S.wc && S.wc.mode === 'polygon') ob.innerHTML = lab + sidesLab();
      else if (S.tool === 'level') ob.innerHTML = lab + '<label><input type="checkbox" id="optLvMk"' + (S.lvMk !== false ? ' checked' : '') + '> Make Plan View</label>' + (S.lvMk !== false ? '<label><input type="checkbox" id="optLvFp"' + (S.lvFp !== false ? ' checked' : '') + '> Floor Plan</label><label><input type="checkbox" id="optLvCp"' + (S.lvCp !== false ? ' checked' : '') + '> Ceiling Plan</label>' : '') + '<label>Create: <select id="optLvMode"><option value="draw"' + (S.lvMode !== 'pick' ? ' selected' : '') + '>Draw (click height / type value + Enter)</option><option value="pick"' + (S.lvMode === 'pick' ? ' selected' : '') + '>Pick Lines</option></select></label>' + (S.lvMode === 'pick' ? '<label>Offset: <input id="optLvOff" type="number" step="100" value="' + (S.lvOff || 0) + '" style="width:70px"> mm</label>' : '') + '<span class="obh">' + (S.lvMode === "pick" ? 'Click an existing level line; the new level is placed at the offset on the side of the cursor.' : 'Click at the height, or type the elevation in mm and press Enter.') + '</span>';
      else if (S.tool === 'align') ob.innerHTML = lab + ((doc.locks || []).length ? '<button class="pbtn" id="optAlUnlock" type="button">Remove ' + doc.locks.length + ' lock(s)</button>' : '') + '<span class="obh">Click the reference line, then the line to move (Tab: switch line · Esc: cancel)</span>';
      else ob.innerHTML = lab + modToolOpts();
      ob.hidden = false;
    } else { ob.hidden = false; ob.innerHTML = '<b class="obl idle">Modify</b>' + modToolOpts(); } // luôn giữ thanh Options để khung làm việc không bị nhảy
    for (const b of $$('[data-rfm]')) b.classList.toggle('on', !!S.rf && b.dataset.rfm === S.rf.mode);
    resize();
  }
  { const sv = (e) => { const t = e.target; if (t.id === 'optAlPref') { S.alPref = t.value; S.alr = null; S.alh = null; renderAll(); } else if (t.id === 'optAlMulti') S.alMulti = t.checked; else if (t.id === 'optAlLock') S.alLock = t.checked; else if (t.dataset && t.dataset.offd) { const v = parseFloat(t.value); if (Number.isFinite(v) && v > 0) S.offd = v; } else if (t.dataset && t.dataset.mircopy) S.mirCopy = t.checked; else if (t.dataset && t.dataset.sgap) { const v = parseFloat(t.value); if (Number.isFinite(v) && v > 0) S.sgap = v; } };
    document.addEventListener('change', (e) => { if (e.target.closest && e.target.closest('.rtab[data-rtab=ctx]')) sv(e); }); }
  $('#optbar').addEventListener('change', (e) => { if (e.target.id === 'optCeilType') { S.ceilDef.type = e.target.value; renderProps(); return; } if (e.target.id === 'optCeilOff') { const v = parseFloat(e.target.value); if (Number.isFinite(v)) S.ceilDef.off = v; renderProps(); return; } if (e.target.id === 'optLvl') { S.planLevel = +e.target.value; rebuild(); renderAll(); redraw(); } });
  $('#optbar').addEventListener('change', (e) => { const t = e.target; if (t.id === 'optLvMk') { S.lvMk = t.checked; syncRibbon(); } else if (t.id === 'optLvFp') S.lvFp = t.checked; else if (t.id === 'optLvCp') S.lvCp = t.checked; else if (t.id === 'optLvMode') { S.lvMode = t.value; S.lghost = null; syncRibbon(); } else if (t.id === 'optLvOff') S.lvOff = parseFloat(t.value) || 0; });
  $('#optbar').addEventListener('click', (e) => { if (e.target.id === 'optAlUnlock') { commit(() => { doc.locks = []; }); toast('All alignment locks removed.'); syncRibbon(); } });
  $('#optbar').addEventListener('change', (e) => {
    const t = e.target; if (t.id === 'optDtk') S.dtk = t.value; else if (t.id === 'optDpick') { S.dpick = t.value; S.dr = null; renderAll(); } else if (t.id === 'optDpref') S.dprefer = t.value; else if (t.id === 'optDopen') S.dopen = t.value; else if (t.id === 'optDwalls') S.dwalls = t.checked; else if (t.id === 'optDeq') S.deq = t.checked; else if (t.id === 'optGrp') { S.cur = +t.value; renderAll(); } else if (t.id === 'optChain') S.chain = t.checked; else if (t.id === 'optLoc') S.wloc = t.value; else if (t.id === 'optOff') S.woff = parseFloat(String(t.value).replace(',', '.')) || 0; else if (t.id === 'optJoin') S.wjoin = t.value; else if (t.id === 'optAlPref') { S.alPref = t.value; S.alr = null; S.alh = null; renderAll(); } else if (t.id === 'optAlMulti') S.alMulti = t.checked; else if (t.id === 'optAlLock') S.alLock = t.checked; else if (t.id === 'optSides') { S.sides = Math.max(3, Math.min(64, Math.round(+t.value) || 6)); t.value = S.sides; syncTools(); }
    else if (t.id === 'optH') { const v = parseFloat(String(t.value).replace(',', '.')); if (v > 0) commit(() => doc.setGroup(S.cur, { heightMm: v })); else t.value = doc.group(S.cur).heightMm; }
  });

  /* ---------- đồng bộ giao diện ---------- */
  function syncTools() {
    document.body.classList.toggle('bw', !!S.bw);
    { const w = !!S.bw; if (hemi.userData.bw !== w) { hemi.userData.bw = w; hemi.color.set(w ? 0xffffff : 0xdfe8ff); hemi.groundColor.set(w ? 0xbfbfbf : 0x3a4252); hemi.intensity = w ? 1.15 : 0.85; sun.intensity = w ? 0.55 : 0.85; dirty = true; } }
    if ((S.tool === 'grid' && S.view !== 'plan') || (S.tool === 'level' && (S.view === 'plan' || S.view === '3d'))) { setTool('select'); return; }
    for (const b of $$('[data-tool=grid]')) { b.disabled = S.view !== 'plan'; b.title = S.view !== 'plan' ? 'Grids can only be drawn in Plan' : 'Draw grid (GR)'; }
    for (const b of $$('[data-tool=level]')) { const off = S.view === 'plan' || S.view === '3d'; b.disabled = off; b.title = off ? 'Elevation can only be drawn in Elevation / Section' : 'Draw level elevations in Elevation (LL)'; }
    for (const b of $$('[data-tool]')) b.classList.toggle('on', b.dataset.tool === S.tool);
    for (const b of $$('[data-tg]')) b.classList.toggle('on', !!S[b.dataset.tg]);
    for (const b of $$('[data-cmd=thin]')) b.classList.toggle('on', !S.thin);
    for (const b of $$('[data-dkind]')) b.classList.toggle('on', S.tool === 'dim' && b.dataset.dkind === S.dkind);
    $('#dimSvg').classList.toggle('pick', S.tool === 'select');
    for (const b of $$('[data-gshape]')) b.classList.toggle('on', b.dataset.gshape === S.gshape);
    for (const b of $$('[data-shape]')) b.classList.toggle('on', b.dataset.shape === S.shape);
    for (const b of $$('[data-dkshape]')) b.classList.toggle('on', b.dataset.dkshape === S.tool + ':' + dkOf(S.tool).shape);
    for (const b of $$('[data-fshape]')) b.classList.toggle('on', b.dataset.fshape === S.fshape);
    for (const b of $$('[data-rfm]')) b.classList.toggle('on', !!S.rf && b.dataset.rfm === S.rf.mode);
    for (const b of $$('.rp.gal [data-cmd^=shm]')) b.classList.toggle('on', b.dataset.cmd === 'shm' + (S.shm || 'rect'));
    for (const b of $$('.rp.gal [data-cmd^=wc]')) b.classList.toggle('on', !!S.wc && b.dataset.cmd === 'wc' + S.wc.mode);
    $('#stHint').textContent = S.tool === 'wall' && S.shape !== 'line' ? (SHINT[S.shape] ? SHINT[S.shape][S.sp ? Math.min(S.sp.length, 2) : 0] + ' · Esc / right-click: cancel' : { rect: S.sp ? 'Click the opposite corner' : 'Click the first corner of the rectangle', polygon: S.sp ? 'Click a vertex (sets radius and direction)' : 'Click the polygon center (' + S.sides + ' sides)', circle: S.sp ? 'Click to choose the radius' : 'Click the circle center', arc: S.sp ? (S.sp.length === 1 ? 'Click the arc end point' : 'Click a point on the arc') : 'Click the arc start point' }[S.shape] + ' · Esc / right-click: cancel') : S.tool === 'wall' ? (S.draft ? 'Click the next point · type a number (mm) + Enter to set exact length · Enter / right-click / Esc to finish · Angle snaps every 1° · Shift: lock 0°/90°' : 'Click to set the wall start point · Alt: snapping off') : 'Click to select a wall · Ctrl/Shift: add to selection · Delete: delete · right-drag: orbit · middle-drag: pan';
    $('#hint').textContent = S.tool === 'move' ? 'MOVE' : S.tool === 'copy' ? 'COPY' : S.tool === 'paste' ? 'PASTE' : S.tool === 'dim' ? 'PLACE DIMENSION' : S.tool === 'wall' ? 'PLACE WALL' : S.tool === 'grid' ? 'PLACE GRID' : '';
    if (S.tool === 'move' || S.tool === 'copy') $('#stHint').textContent = (!hasSelection() ? 'Click the object to ' + (S.tool === 'move' ? 'move' : 'copy') : mv ? 'Click the destination point · Shift: lock axis · Alt: snapping off' : 'Click the origin point') + ' · Esc / right-click: cancel';
    if (S.tool === 'wallcut' && S.wc) $('#stHint').textContent = S.wc.step === 'pick' ? 'Wall Opening: hover a wall (it lights up) and click it · Esc: cancel' : (S.view === 'plan' ? 'Click point A then point B along the wall: a door-size opening (0 → 2000 mm) is created · Esc: cancel' : 'Sketch the opening on the wall face (' + WCV[S.wc.mode] + ') · Finish ✓ to cut · Esc: cancel');
    if (S.tool === 'attach') $('#stHint').textContent = 'Attach ' + (S.attK === 'base' ? 'Base' : 'Top') + ': hover a roof / floor / ceiling (it lights up) and click it · Esc: cancel';
    if (S.tool === 'paste') $('#stHint').textContent = 'Click to paste (can paste many times) · Esc: done';
    if (S.tool === 'dim') $('#stHint').textContent = (S.dr ? (S.dr.entire || S.dkind === 'radial' || S.dkind === 'diameter' || S.dkind === 'angular' && S.dr.refs.length >= 2 ? 'Click the position of the dimension line' : S.dr.refs.length === 1 ? 'Click the next edge' : S.dkind === 'angular' ? 'Click the second edge' : 'Click more edges to extend the chain, or click an empty spot to place the dimension line (Enter)') : S.dpick === 'wall' ? 'Hover over a wall and click: its ends, openings and joining walls are dimensioned together' : S.dkind === 'radial' || S.dkind === 'diameter' ? 'Hover over a curved wall and click on its face or centerline' : S.dkind === 'angular' ? 'Click the first edge' : 'Hover over an edge (it highlights) and click to pick the first edge') + ' · Esc / right-click: cancel';
    if (S.tool === 'mbf') $('#stHint').textContent = { wall: 'Wall by Face: click a side face of a Mass (nearest edge) · Esc: done', curtain: 'Curtain System by Face: click a side face of a Mass · Esc: done', floor: 'Floor by Face: click a Mass (top face) · Esc: done', roof: 'Roof by Face: click a Mass (top face) · Esc: done', topo: 'Toposolid by Face: click a Mass (top face) · Esc: done' }[S.mbf] || '';
    if (S.tool === 'pickhost') $('#stHint').textContent = 'Pick New Host: click the wall that should host the door / window · Esc: cancel';
    if (window.__bimCtx && window.__bimCtx.topoHint && window.__bimCtx.topoHint(S.tool)) $('#stHint').textContent = window.__bimCtx.topoHint(S.tool);
    if (S.tool === 'lcont') $('#stHint').textContent = S.lcA ? 'Click the end of the line across the toposolid · Esc: cancel' : 'Label Contours: click the start of a line across a toposolid · Esc: done';
    if (S.tool === 'door' || S.tool === 'window') $('#stHint').textContent = 'Hover over a wall (green mark = can place, red = not enough room), click to place · Space: flip hinge · Esc: done';
    if (S.tool === 'ceilplace') $('#stHint').textContent = 'Automatic Ceiling: hover inside a closed room (outline shows) and click to place the ceiling · Esc: done';
    if (S.tool === 'column') $('#stHint').textContent = 'Click to place a column (snaps like drawing walls) · Esc: done';
    if (DKCFG[S.tool]) $('#stHint').textContent = dkHint(S.tool);
    if (S.tool === 'floor') $('#stHint').textContent = (SHINT[S.fshape] ? SHINT[S.fshape][S.fp ? Math.min(S.fp.length, 2) : 0] : S.fshape === 'rect' ? (S.fp ? 'Click the opposite corner' : 'Click the first corner of the floor') : S.fshape === 'polygon' || S.fshape === 'circle' ? (S.fp ? 'Click a point (sets the radius)' : 'Click the center') : S.fshape === 'arc' ? (S.fp ? (S.fp.length > 1 ? 'Click a point on the arc' : 'Click the end point') : 'Click the start point') : S.fp ? 'Click the next vertices · Enter or click the first vertex again to close' : 'Click the first vertex of the floor') + ' · Esc: cancel';
    if (S.tool === 'level') $('#stHint').textContent = 'Move the mouse to the required height and click to place the new level (snaps to 50 mm) · Esc: done';
    if (S.tool === 'grid') $('#stHint').textContent = (S.gshape === 'pick' ? 'Click a wall to create a grid along the centerline' : S.gshape === 'arc' ? (S.gp ? (S.gp.length === 1 ? 'Click the arc end point' : 'Click a point on the arc') : 'Click the arc start point') : S.gp ? 'Click the grid end point' : 'Click the grid start point') + ' · Esc / right-click: cancel';
    { const rp = $('[data-cmd=wresetprof]'); if (rp) rp.disabled = !S.sel.some((i) => { const x = doc.wall(i); return x && x.prof; }); } $('#docName').textContent = doc.name; $('[data-cmd=undo]').disabled = !S.undo.length; $('[data-cmd=redo]').disabled = !S.redo.length;
  }
  function syncView() { syncTools(); renderVcb(); for (const b of $$('[data-view]')) b.classList.toggle('on', b.dataset.view === S.view); $('#stView').textContent = isSheet() ? (curSheet() ? curSheet().number + ' – ' + curSheet().name : '') : isSec() ? (curSec() ? curSec().name : '') : S.view === 'plan' ? (S.cpv ? 'Ceiling Plan — ' : 'Plan — ') + doc.level(S.planLevel).name : VIEWS[S.view]; }
  const prow = (l, v, cls) => '<tr><td class="pl">' + l + '</td><td class="pv' + (cls ? ' ' + cls : '') + '">' + v + '</td></tr>';
  /* mục mẹ co/giãn như Revit; với view: chỉ Graphics mở sẵn, các mục còn lại thu gọn */
  S.pc = {}; let pvMode = false; const PV_COL = ['Underlay', 'Extents', 'Identity Data', 'Phasing', 'View to Sheet Positioning'];
  const psec = (title, rows, attr) => { const pk = (pvMode && S.view === '3d' ? '3|' : '') + title, col = S.pc[pk] !== undefined ? S.pc[pk] : false; return '<div class="psec' + (col ? ' pcol' : '') + '"' + (attr || '') + ' data-pt="' + pk + '"><div class="ph"><span>' + title + '</span><span class="car">' + (col ? '▾' : '▴') + '</span></div>' + (col ? '' : '<table class="pt">' + rows + '</table>') + '</div>'; };
  function typeBar(selId, curId, many) {
    return '<div class="ptype"><div class="pico"><svg viewBox="0 0 24 24">' + ICONS.wall + '</svg></div><div class="psel"><div class="pk">Wall</div><select id="' + selId + '">' + (many ? '<option value="">— multiple groups, choose to merge —</option>' : '') + doc.groups.map((g) => '<option value="' + g.id + '"' + (g.id === curId && !many ? ' selected' : '') + '>' + esc(g.name) + '</option>').join('') + '</select>' + (many ? '' : '<button class="btn" id="editType" data-gid="' + curId + '" title="Edit wall type: layers, materials, thickness">Edit type…</button>') + '</div></div>';
  }
  function typeRows(g) {
    return psec('Type parameters (wall group)', prow('Group name', '<input type="text" class="gn" value="' + esc(g.name) + '">') + prow('Thickness (mm)', '<input type="number" class="gt" min="1" step="10" value="' + g.thickMm + '">') + prow('Height (mm)', '<input type="number" class="gh" min="1" step="50" value="' + g.heightMm + '">') + prow('Color', '<input type="color" class="gc" value="' + g.color + '">'), ' data-g="' + g.id + '"');
  }
  const vkey = () => (S.view === 'plan' ? 'plan' : S.view);
  function props3d() {
    const vp3 = doc.viewProp('3d'), sc = (k, opts, val, dis) => '<select data-v3="' + k + '"' + (dis ? ' disabled' : '') + '>' + opts.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
    const ck = (k, v, dis) => '<input type="checkbox" data-v3="' + k + '"' + (v ? ' checked' : '') + (dis ? ' disabled' : '') + '>', btn = (id, dis) => '<button class="pbtn" id="' + id + '"' + (dis ? ' disabled' : '') + '>Edit...</button>';
    const cp = Math.cos(V.pitch), eye = Math.round((V.ty + V.dist * Math.sin(V.pitch)) / MM), tgt = Math.round(V.ty / MM), nm = VIEWS['3d'];
    return '<div class="ptype"><div class="pico"><svg viewBox="0 0 24 24">' + ICONS.cube + '</svg></div><div class="psel"><div class="pk">View type</div><b>3D View</b></div></div><div class="pcount">3D View: ' + esc(nm) + '</div>'
      + psec('Graphics', prow('View Scale', sc('scale', window.KMBim.lineweight.options(vp3.scale), vp3.scale)) + prow('Scale Value  1:', vp3.scale, 'ro dis')
        + prow('Detail Level', sc('detail', [['coarse', 'Coarse'], ['medium', 'Medium'], ['fine', 'Fine']], vp3.detail)) + prow('Parts Visibility', sc('partsVis', [['orig', 'Show Original'], ['parts', 'Show Parts'], ['both', 'Show Both']], vp3.partsVis))
        + prow('Visibility/Graphics Overrides', '<button class="pbtn" id="vvEdit">Edit...</button>') + prow('Graphic Display Options', btn('gdoEdit'))
        + prow('Discipline', sc('discipline', [['Architecture', 'Architecture'], ['Structure', 'Structure'], ['Coordination', 'Coordination']], vp3.discipline)) + prow('Show Hidden Lines', sc('hiddenLines', [['disc', 'By Discipline'], ['none', 'None'], ['all', 'All']], vp3.hiddenLines))
        + prow('Default Analysis Display Style', sc('analysis', [['none', 'None']].concat(((doc.mng && doc.mng.analysisStyles) || []).map((q) => [q.id, q.name])), vp3.analysis || 'none')) + prow('Sun Path', ck('sun', false, true)))
      + psec('Extents', prow('Crop View', ck('crop', vp3.cropOn)) + prow('Crop Region Visible', ck('cropShow', vp3.cropShow)) + prow('Annotation Crop', ck('annot', false, true))
        + prow('Far Clip Active', ck('farOn', vp3.farOn)) + prow('Far Clip Offset', '<input type="number" data-v3="farOff" step="1000" min="1" value="' + vp3.farOff + '"' + (vp3.farOn ? '' : ' disabled') + '>')
        + prow('Scope Box', '<select data-ex="scope3"><option value="0">None</option>' + doc.scopes.map((x) => '<option value="' + x.id + '"' + (x.id === doc.crop('3d').scope ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select>')
        + prow('Section Box', ck('secOn', !!(vp3.sec && vp3.sec.on)) + (vp3.sec && vp3.sec.on ? ' <button class="pbtn" id="secEdit">Edit...</button>' : '')))
      + psec('Camera', prow('Rendering Settings', btn('rndEdit', true)) + prow('Locked Orientation', ck('lock', false, true)) + prow('Projection Mode', sc('proj', [['ortho', 'Orthographic'], ['persp', 'Perspective']], S.persp3d ? 'persp' : 'ortho'))
        + prow('Eye Elevation', '<input type="number" id="camEye" data-v3="eye" step="100" value="' + eye + '">') + prow('Target Elevation', '<input type="number" id="camTgt" data-v3="tgt" step="100" value="' + tgt + '">') + prow('Camera Position', 'Adjusting', 'ro dis'))
      + psec('Identity Data', prow('View Template', '&lt;None&gt;', 'ro') + prow('View Name', '<input type="text" data-v3="name" value="' + esc(nm) + '">') + prow('Dependency', 'Independent', 'ro dis') + prow('Title on Sheet', '<input type="text" data-v3="titleOnSheet" value="' + esc(vp3.titleOnSheet) + '">'))
      + psec('Phasing', prow('Phase Filter', sc('phaseFilter', doc.mng.phaseFilters.map((f) => [f.id, f.name]), vp3.phaseFilter)) + prow('Phase', sc('phase', doc.mng.phases.map((q) => [q.id, q.name]), vp3.phase || 'new')))
      + psec('View to Sheet Positioning', prow('Saved Position', '&lt;None&gt;', 'ro') + prow('View Anchor', '', 'ro dis'));
  }

  function propsView() {
    const plan = S.view === 'plan', vk = vkey(), vp = doc.viewProp(vk), lvN = doc.level(S.planLevel).name, nm = plan ? lvN : VIEWS[S.view], up = doc.viewProp('plan' + S.planLevel);
    const sc = (k, opts, val, dis) => '<select data-vp="' + k + '"' + (dis ? ' disabled' : '') + '>' + opts.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
    const ck = (k, v, dis) => '<input type="checkbox" data-vp="' + k + '"' + (v ? ' checked' : '') + (dis ? ' disabled' : '') + '>', btn = (id, dis) => '<button class="pbtn" id="' + id + '"' + (dis ? ' disabled' : '') + '>Edit...</button>';
    const key = plan ? 'plan:' + S.planLevel : S.view, sh = doc.sheets.find((s) => s.views.some((v) => v.view === key));
    const cr = doc.crop(S.planLevel), exc = (k, v, dis) => '<input type="checkbox" data-ex="' + k + '"' + (v ? ' checked' : '') + (dis ? ' disabled' : '') + '>', dcN = { none: 'No clip', line: 'Clip, with line', noline: 'Clip, no line' };
    const ulB = +up.ulBase, ulUp = ulB && doc.level(ulB) ? doc.levels.filter((l) => l.elev > doc.level(ulB).elev).sort((x, y) => x.elev - y.elev)[0] : null;
    let h = '<div class="ptype"><div class="pico"><svg viewBox="0 0 24 24">' + ICONS[plan ? 'plan' : 'elev'] + '</svg></div><div class="psel"><div class="pk">' + (plan ? 'Floor Plan' : isSec() ? 'Section' : 'Elevation') + '</div><b>' + (plan ? 'Architectural Plan' : isSec() ? 'Building Section' : 'Building Elevation') + '</b></div></div><div class="pcount">' + (plan ? 'Floor Plan: ' : isSec() ? 'Section: ' : 'Elevation: ') + esc(nm) + '</div>';
    h += psec('Graphics', prow('View Scale', sc('scale', window.KMBim.lineweight.options(vp.scale), vp.scale)) + prow('Scale Value  1:', vp.scale, 'ro dis')
      + prow('Display Model', sc('displayModel', [['normal', 'Normal'], ['none', 'Do not display'], ['half', 'Halftone']], vp.displayModel)) + prow('Detail Level', sc('detail', [['coarse', 'Coarse'], ['medium', 'Medium'], ['fine', 'Fine']], vp.detail || 'coarse'))
      + prow('Parts Visibility', sc('partsVis', [['orig', 'Show Original'], ['parts', 'Show Parts'], ['both', 'Show Both']], vp.partsVis)) + prow('Detail Number', '<input type="text" data-vp="detailNum" value="' + esc(vp.detailNum) + '">')
      + prow('Rotation on Sheet', sc('rot', [['none', 'None'], ['cw', '90° Clockwise'], ['ccw', '90° Counterclockwise']], vp.rot))
      + prow('Visibility/Graphics Overrides', btn('vvEdit')) + prow('Graphic Display Options', btn('gdoEdit'))
      + prow('Orientation', plan ? 'By Scope Box' : sc('orient', [['project', 'Project North'], ['true', 'True North']], vp.orient), plan ? 'ro dis' : '') + (plan ? prow('Wall Join Display', sc('wjd', [['all', 'Clean all wall joins'], ['same', 'Clean same type wall joins']], vp.wjd)) : '')
      + prow('Discipline', sc('discipline', [['Architecture', 'Architectural'], ['Structure', 'Structural'], ['Coordination', 'Coordination']], vp.discipline)) + prow('Show Hidden Lines', sc('hiddenLines', [['disc', 'By Discipline'], ['none', 'None'], ['all', 'All']], vp.hiddenLines))
      + prow('Color Scheme Location', sc('csLoc', [['bg', 'Background'], ['fg', 'Foreground']], vp.csLoc)) + prow('Color Scheme', '&lt;none&gt;', 'ro dis') + prow('System Color Schemes', btn('csEdit', true))
      + prow('Default Analysis Display Style', sc('analysis', [['none', 'None']].concat(((doc.mng && doc.mng.analysisStyles) || []).map((q) => [q.id, q.name])), vp.analysis || 'none', true)) + prow('Sun Path', ck('sun', vp.sun)));
    if (plan) h += psec('Underlay', prow('Range: Base Level', sc('ulBase', [[0, 'None']].concat(doc.levels.filter((l) => l.id !== S.planLevel).map((l) => [l.id, l.name])), ulB)) + prow('Range: Top Level', ulB ? (ulUp ? esc(ulUp.name) : 'Unbounded') : 'None', 'ro dis') + prow('Underlay Orientation', sc('ulDir', [['down', 'Look down'], ['up', 'Look up']], up.ulDir, !ulB)));
    if (plan) h += psec('Extents', prow('Crop View', exc('on', cr.on)) + prow('Crop Region Visible', exc('show', cr.show, !cr.on)) + prow('Annotation Crop', exc('annot', cr.annot, !cr.on))
      + prow('View Range', btn('exVR')) + prow('Associated Level', esc(lvN), 'ro dis')
      + prow('Scope Box', '<select data-ex="scope"><option value="0">None</option>' + doc.scopes.map((x) => '<option value="' + x.id + '"' + (x.id === cr.scope ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select>')
      + prow('Depth Clipping', '<button class="pbtn" id="exDC">' + dcN[cr.dc] + (cr.dc !== 'none' ? ' · ' + cr.dcOff + ' mm' : '') + '</button>'));
    else if (isSec()) h += psec('Extents', prow('Crop View', ck('secCrop', vp.cropOn !== false)) + prow('Crop Region Visible', ck('secCropShow', vp.cropShow !== false, vp.cropOn === false)) + prow('Annotation Crop', ck('annot', false, true)) + prow('Scope Box', 'Whole model', 'ro dis') + prow('Far Clip Active', ck('farOn', false, true)));
    else h += psec('Extents', prow('Crop View', ck('crop', false, true)) + prow('Crop Region Visible', ck('cropShow', false, true)) + prow('Annotation Crop', ck('annot', false, true)) + prow('Scope Box', 'Whole model', 'ro dis') + prow('Far Clip Active', ck('farOn', false, true)));
    h += psec('Identity Data', prow('View Template', '&lt;None&gt;', 'ro') + prow('View Name', plan ? '<input type="text" data-vp="name" value="' + esc(lvN) + '">' : esc(nm), plan ? '' : 'ro') + prow('Dependency', 'Independent', 'ro dis') + prow('Title on Sheet', '<input type="text" data-vp="titleOnSheet" value="' + esc(vp.titleOnSheet) + '">')
      + prow('Sheet Collection', '&lt;None&gt;', 'ro dis') + prow('Sheet Number', sh ? esc(sh.number) : '---', 'ro dis') + prow('Sheet Name', sh ? esc(sh.name) : '---', 'ro dis') + prow('View notes', '<input type="text" data-vp="comments" value="' + esc(vp.comments) + '">'));
    h += psec('Phasing', prow('Phase Filter', sc('phaseFilter', doc.mng.phaseFilters.map((f) => [f.id, f.name]), vp.phaseFilter)) + prow('Phase', sc('phase', doc.mng.phases.map((q) => [q.id, q.name]), vp.phase || 'new')));
    h += psec('View to Sheet Positioning', prow('Saved Position', sc('savedPos', [['none', '&lt;None&gt;']], vp.savedPos || 'none')));
    return h;
  }
  function secDefault() { const b = bbox(), sp = (lo, hi) => { const m = (hi - lo) * 0.15; let a = lo + m, c = hi - m; if (c - a < 2000) { const mid = (lo + hi) / 2; a = mid - 1000; c = mid + 1000; } return [Math.round(a), Math.round(c)]; }, X = sp(b.x0, b.x1), Y = sp(b.y0, b.y1); return { on: true, x0: X[0], y0: Y[0], x1: X[1], y1: Y[1], z0: -500, z1: Math.round(b.hmax + 500) }; }
  function openSecBox() {
    const sb = doc.viewProp('3d').sec; if (!sb) return;
    askForm('Section Box (mm)', [{ k: 'x0', label: 'Min X', value: sb.x0, step: 100 }, { k: 'x1', label: 'Max X', value: sb.x1, step: 100 }, { k: 'y0', label: 'Min Y', value: sb.y0, step: 100 }, { k: 'y1', label: 'Max Y', value: sb.y1, step: 100 }, { k: 'z0', label: 'Bottom elevation', value: sb.z0, step: 100 }, { k: 'z1', label: 'Top elevation', value: sb.z1, step: 100 }], (v) => {
      if (!(v.x1 - v.x0 >= 200 && v.y1 - v.y0 >= 200 && v.z1 - v.z0 >= 200)) return toast('Section box too small (minimum 200 mm).', 'err');
      commit(() => doc.setViewProp('3d', { sec: Object.assign({ on: true }, v) })); redraw(); renderProps();
    });
  }
  function setVisualStyle(v) {
    if (v === 'wire') { S.wire = true; rebuild(); syncTools(); redraw(); renderAll(); return; }
    S.wire = false; commit(() => doc.setViewProp(vkey(), { style: v }));
  }
  /* ===== Graphic Display Options (bố cục và hành vi như Revit; logic ở bim/gdo.js) ===== */
  function openGDO() {
    const old = document.getElementById('gdoModal'); if (old) old.remove();
    const raw = doc.viewProp(vkey()), g0 = GD.normalize(raw), is3 = S.view === '3d', st0 = S.wire ? 'wire' : styleOf(), cast0 = GD.castOn(g0, st0);
    const f = Object.assign({}, g0, { style: st0, edges: st0 === 'realistic' ? !!raw.edges : !!S.showEdges, cast: cast0, bw: !!S.bw, navPause: S.navPause !== false }); let init = JSON.stringify(f);
    const opt = (list, cur) => list.map((o) => '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('');
    const sel = (k, list) => '<select data-g="' + k + '">' + opt(list, f[k]) + '</select>';
    const ck = (k, label) => '<label class="gck"><input type="checkbox" data-g="' + k + '"> ' + label + '</label>';
    const sl = (k, label, min, max, step) => '<div class="gdrow"><label>' + label + '</label><input type="range" data-g="' + k + '" min="' + min + '" max="' + max + '" step="' + (step || 1) + '"><input type="number" class="gnum" data-g="' + k + '" min="' + min + '" max="' + max + '" step="' + (step || 1) + '"></div>';
    const sec = (id, title, body) => '<div class="gsec" data-sec="' + id + '"><div class="gsh" data-tog="' + id + '"><span class="car">▾</span> ' + title + '</div><div class="gsb">' + body + '</div></div>';
    const col = (k, label, fors) => '<div class="gdrow" data-bgfor="' + fors + '"><label>' + label + '</label><input type="color" data-g="' + k + '"></div>';
    const html = '<div class="dlg gdo"><div class="dh">Graphic Display Options<button class="x" data-gx="cancel">✕</button></div><div class="db gdob">'
      + sec('md', 'Model Display', '<div class="gdrow"><label>Style:</label>' + sel('style', VSTYLES) + '</div>' + ck('edges', 'Show Edges') + ck('smooth', 'Smooth lines with anti-aliasing') + sl('transp', 'Transparency:', 0, 100) + '<div class="gdrow"><label>Silhouettes:</label>' + sel('sil', GD.SILHOUETTES) + '</div><div class="gdrow"><label>Color mode (KM):</label><select data-g="bw"><option value="1">Black &amp; white</option><option value="0">Color</option></select></div>' + ck('navPause', 'Pause edges / shadows / ambient while zooming, panning, orbiting (KM)'))
      + sec('sh', 'Shadows', ck('cast', 'Cast Shadows') + ck('ambShadow', 'Show Ambient Shadows') + '<div class="gdrow"><label>Shadow color:</label><input type="color" data-g="shColor"></div>' + sl('shOpacity', 'Shadow opacity (%):', 0, 90))
      + sec('sk', 'Sketchy Lines', ck('sketchy', 'Enable Sketchy Lines') + sl('sketchJit', 'Jitter:', 0, 10) + sl('sketchExt', 'Extension:', 0, 10))
      + sec('dc', 'Depth Cueing', ck('dcShow', 'Show Depth') + '<div class="gcap">Fade Start/End Location:</div><div class="gdual"><input type="number" class="gnum" data-g="dcStart" min="0" max="100"><div class="gdr"><div class="gdt"></div><input type="range" data-g="dcStart" min="0" max="100"><input type="range" data-g="dcEnd" min="0" max="100"></div><input type="number" class="gnum" data-g="dcEnd" min="0" max="100"></div><div class="gnf"><span>Near</span><span>Far</span></div>' + sl('dcLimit', 'Fade Limit (%):', 0, 100) + '<div class="gnf"><span>Light</span><span>Dark</span></div>')
      + sec('lt', 'Lighting', '<div class="gdrow"><label>Scheme:</label>' + sel('scheme', GD.SCHEMES) + '</div><div class="gdrow"><label>Sun Setting:</label><button class="btn gbtn" data-gb="sun"></button></div><div class="gdrow"><label>Artificial Lights:</label><button class="btn gbtn" data-gb="art">Artificial Lights...</button></div>' + sl('sunPct', 'Sun:', 0, 100) + sl('ambPct', 'Ambient Light:', 0, 100) + sl('shPct', 'Shadows:', 0, 100))
      + sec('rl', 'Realistic', '<div class="gdrow"><label>Exposure:</label><label class="gck"><input type="radio" name="gexp" data-g="expMode" value="auto"> Automatic</label><label class="gck"><input type="radio" name="gexp" data-g="expMode" value="manual"> Manual</label></div>' + sl('expVal', 'Value:', 0, 21, 0.25) + '<div class="gnf"><span>Brighter</span><span>Darker</span></div><div class="gdrow"><label>Image:</label><button class="btn gbtn" data-gb="cc">Color Correction ...</button></div><div class="gdrow"><label>RPC:</label>' + sel('rpc', GD.RPC) + '</div>')
      + sec('bg', 'Background', '<div class="gdrow"><label>Background:</label>' + sel('bgType', GD.BACKGROUNDS) + '</div>' + col('bgTop', 'Sky color:', 'sky gradient') + col('bgHor', 'Horizon color:', 'sky gradient') + col('bgGnd', 'Ground color:', 'gradient') + col('bgSolid', 'Color:', 'solid') + '<div class="gdrow" data-bgfor="image"><label>Image:</label><button class="btn gbtn" data-gb="img">Choose image...</button><input type="file" accept="image/*" hidden data-gfile></div><div class="gdrow" data-bgfor="image"><label>Fit:</label><select data-g="bgFit"><option value="cover">Cover (crop)</option><option value="stretch">Stretch</option></select></div>')
      + '</div><div class="gfoot"><button class="btn" data-gx="tpl">Save as View Template...</button><a href="#" data-gx="help">How do these settings affect view graphics?</a></div><div class="df"><span style="flex:1"></span><button class="btn pri" data-gx="ok">OK</button><button class="btn" data-gx="cancel">Cancel</button><button class="btn" data-gx="apply">Apply</button></div></div>';
    const m = document.createElement('div'); m.id = 'gdoModal'; m.className = 'modal'; m.innerHTML = html; document.body.appendChild(m);
    const why = { wire: 'Not available in the Wireframe visual style', none3: 'Only available in 3D views', depth: 'Depth Cueing is available for Wireframe and Hidden Line styles in 3D views', light: 'Lighting is available for Shaded, Consistent Colors, Textures and Realistic styles in 3D views', real: 'Only available in the Realistic visual style', edges: 'Edges are always shown in Wireframe and Hidden Line styles' };
    const sync = (active) => {
      const av = GD.availability(f.style, is3, false), dis = { edges: !av.showEdges, smooth: !av.smooth, transp: !av.transp, sil: !av.sil, cast: !av.cast, ambShadow: !av.ambient, shColor: !(av.cast || av.ambient), shOpacity: !(av.cast || av.ambient), sketchy: !av.sketchy, sketchJit: !(av.sketchy && f.sketchy), sketchExt: !(av.sketchy && f.sketchy), dcShow: !av.depthShow, dcStart: !(av.depthShow && f.dcShow), dcEnd: !(av.depthShow && f.dcShow), dcLimit: !(av.depthShow && f.dcShow), scheme: !av.lighting, sunPct: !av.lighting, ambPct: !av.lighting, shPct: !av.lighting, expMode: !av.realisticEdit, expVal: !(av.realisticEdit && f.expMode === 'manual'), rpc: !av.realisticEdit, bgType: !av.background, bgTop: !av.background, bgHor: !av.background, bgGnd: !av.background, bgSolid: !av.background, bgFit: !av.background },
        reason = { edges: why.edges, transp: why.wire, sil: why.wire, cast: is3 ? why.wire : why.none3, ambShadow: is3 ? why.wire : why.none3, dcShow: why.depth, dcStart: why.depth, dcEnd: why.depth, dcLimit: why.depth, scheme: why.light, sunPct: why.light, ambPct: why.light, shPct: why.light, expMode: why.none3, expVal: why.none3, rpc: why.none3, bgType: why.none3 };
      for (const el of m.querySelectorAll('[data-g]')) {
        const k = el.dataset.g; if (el === active) { /* đang gõ: giữ nguyên giá trị */ } else if (el.type === 'checkbox') el.checked = !!f[k]; else if (el.type === 'radio') el.checked = f[k] === el.value; else if (k === 'bw') el.value = f.bw ? '1' : '0'; else el.value = f[k];
        const d = !!dis[k]; el.disabled = d; el.title = d ? (reason[k] || '') : ''; const lab = el.closest('.gck, .gdrow'); if (lab) lab.classList.toggle('off', d);
      }
      const set = (sel2, d, t) => { const b = m.querySelector(sel2); b.disabled = d; b.title = d ? t : ''; };
      set('[data-gb=sun]', !av.lighting, why.light); set('[data-gb=art]', !av.artificial, av.lighting ? 'There are no artificial lighting fixtures in the model' : why.light); set('[data-gb=cc]', !av.realisticEdit, why.none3); set('[data-gb=img]', !av.background, why.none3);
      m.querySelector('[data-gb=sun]').textContent = '<' + f.sunName + '>';
      for (const r of m.querySelectorAll('[data-bgfor]')) r.style.display = r.dataset.bgfor.split(' ').includes(f.bgType) ? '' : 'none';
      const lo = Math.min(f.dcStart, f.dcEnd), hi = Math.max(f.dcStart, f.dcEnd), tr = m.querySelector('.gdt'); tr.style.left = lo + '%'; tr.style.width = (hi - lo) + '%';
      for (const [id, off] of [['md', false], ['sh', !av.cast], ['sk', false], ['dc', !av.depthShow], ['lt', !av.lighting], ['rl', !av.realisticEdit], ['bg', !av.background]]) m.querySelector('[data-sec=' + id + ']').classList.toggle('off', off);
      m.querySelector('[data-gx=apply]').disabled = JSON.stringify(f) === init;
    };
    const readEl = (el) => (el.type === 'checkbox' ? el.checked : el.type === 'radio' ? el.value : el.type === 'number' || el.type === 'range' ? parseFloat(el.value) : el.value);
    m.addEventListener('input', (e) => { const el = e.target, k = el.dataset && el.dataset.g; if (!k) return; let v = readEl(el); if (el.type === 'radio' && !el.checked) return; if (k === 'bw') v = el.value === '1'; if ((el.type === 'number' || el.type === 'range') && !isFinite(v)) return; f[k] = v; if (k === 'dcStart' && f.dcStart > f.dcEnd) f.dcEnd = f.dcStart; if (k === 'dcEnd' && f.dcEnd < f.dcStart) f.dcStart = f.dcEnd; sync(el); });
    m.addEventListener('change', (e) => { const el = e.target; if (el.dataset && el.dataset.gfile !== undefined && el.files && el.files[0]) { const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 1920 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); f.bgImg = cv.toDataURL('image/jpeg', 0.85); sync(); toast('Background image loaded (' + im.width + '×' + im.height + ').', 'ok'); }; im.src = fr.result; }; fr.readAsDataURL(el.files[0]); } });
    const close = () => m.remove();
    const doApply = () => {
      const p = GD.patchFrom(f); p.shadows = f.cast === cast0 ? g0.shadows : (f.cast ? '1' : '0'); p.edges = f.edges;
      for (const k of Object.keys(p)) if (raw[k] === undefined && JSON.stringify(p[k]) === JSON.stringify(GD.DEFAULTS[k])) delete p[k]; /* giữ nguyên khoá chưa từng đặt (ví dụ hướng Mặt Trời mặc định) */
      S.navPause = f.navPause !== false; try { localStorage.setItem('kmbim.navpause', S.navPause ? '1' : '0'); } catch (e) { /* không lưu được */ }
      S.bw = !!f.bw; S.wire = f.style === 'wire'; if (f.style !== 'wire') p.style = f.style; if (f.style !== 'realistic') S.showEdges = !!f.edges;
      commit(() => doc.setViewProp(vkey(), p)); rebuild(); syncTools(); redraw(); renderProps(); init = JSON.stringify(f); sync();
    };
    m.addEventListener('click', (e) => {
      const gx = e.target.closest('[data-gx]'), tg = e.target.closest('[data-tog]'), gb = e.target.closest('[data-gb]');
      if (tg) { const sc = tg.parentElement; sc.classList.toggle('shut'); tg.querySelector('.car').textContent = sc.classList.contains('shut') ? '▸' : '▾'; return; }
      if (gb && !gb.disabled) {
        const b = gb.dataset.gb;
        if (b === 'sun') askForm('Sun Settings', [{ k: 'name', label: 'Settings', type: 'select', options: GD.SUN_PRESETS, value: f.sunName }, { k: 'az', label: 'Azimuth (° from North)', value: f.sunAz }, { k: 'alt', label: 'Altitude (°)', value: f.sunAlt }, { k: 'rel', label: 'Azimuth is', type: 'select', options: [['0', 'Fixed'], ['1', 'Relative to view']], value: f.sunRel ? '1' : '0' }], (v) => { f.sunName = v.name; if (isFinite(v.az)) f.sunAz = Math.max(-360, Math.min(360, v.az)); if (isFinite(v.alt)) f.sunAlt = Math.max(1, Math.min(90, v.alt)); f.sunRel = v.rel === '1'; sync(); });
        else if (b === 'cc') askForm('Color Correction', [{ k: 'h', label: 'Highlights (0–1)', value: f.ccH, step: 0.05 }, { k: 's', label: 'Shadows (0–1)', value: f.ccS, step: 0.05 }, { k: 'sat', label: 'Saturation (0–2)', value: f.ccSat, step: 0.05 }], (v) => { if (isFinite(v.h)) f.ccH = Math.max(0, Math.min(1, v.h)); if (isFinite(v.s)) f.ccS = Math.max(0, Math.min(1, v.s)); if (isFinite(v.sat)) f.ccSat = Math.max(0, Math.min(2, v.sat)); sync(); });
        else if (b === 'img') m.querySelector('[data-gfile]').click();
        return;
      }
      if (!gx) return; const a = gx.dataset.gx;
      if (a === 'ok') { if (JSON.stringify(f) !== init) doApply(); close(); } else if (a === 'cancel') close(); else if (a === 'apply') doApply();
      else if (a === 'tpl') { doApply(); close(); CMD.vtplCreate(); }
      else if (a === 'help') { e.preventDefault(); vModal('gdoHelp', 'How do these settings affect view graphics?', '<p style="font-size:12px;line-height:1.5">The settings apply to the current view only. Some options depend on the Visual Style: Wireframe has no transparency, silhouettes, shadows or lighting; Depth Cueing is for Wireframe and Hidden Line; Lighting, Exposure and Background are for 3D views (the Realistic group can be edited in any style but only takes effect when Style = Realistic).</p><p style="font-size:12px;line-height:1.5">Ambient Shadows is an approximation (soft shadows from five sky lights). Silhouettes are skipped on transparent objects. RPC and artificial lights have no effect yet because the model has no such objects.</p>'); }
    });
    m.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
    sync(); m.querySelector('[data-g=style]').focus();
  }
  function showVsMenu(btn) {
    const old = document.getElementById('vsMenu'); if (old) { old.remove(); return; } const cur = styleOf(), m = document.createElement('div'); m.id = 'vsMenu'; m.className = 'vsmenu';
    m.innerHTML = '<div class="vsi" data-vsm="gdo"><svg viewBox="0 0 16 16" width="16" height="16"><rect x="2" y="2" width="12" height="12" rx="1.5" fill="#fff" stroke="#555"/><path d="M4 6h8M4 9h8M4 12h5" stroke="#4f8fd6"/></svg>Graphic Display Options...</div><div class="vss"></div>'
      + VSTYLES.map(([k, l]) => '<div class="vsi' + (k === cur ? ' on' : '') + '" data-vsm="' + k + '">' + vsIco(k) + l + '</div>').join('');
    document.body.appendChild(m); const r = btn.getBoundingClientRect(); m.style.left = r.left + 'px'; m.style.top = Math.max(4, r.top - m.offsetHeight - 2) + 'px';
    const close = (e) => { if (e && m.contains(e.target)) return; m.remove(); document.removeEventListener('pointerdown', close, true); };
    setTimeout(() => document.addEventListener('pointerdown', close, true), 0);
    m.addEventListener('click', (e) => { const it = e.target.closest('[data-vsm]'); if (!it) return; m.remove(); document.removeEventListener('pointerdown', close, true); if (it.dataset.vsm === 'gdo') openGDO(); else setVisualStyle(it.dataset.vsm); });
  }
  function openShowGrids() {
    askForm('Show Grids', [{ k: 'bg', label: 'Show background grid', type: 'select', options: [['1', 'Yes'], ['0', 'No']], value: S.showGrid ? '1' : '0' }, { k: 'step', label: 'Snap grid step (mm)', value: S.gridMm, step: 50 }], (v) => {
      S.showGrid = v.bg === '1'; if (v.step >= 1) S.gridMm = v.step; rebuild(); syncTools(); redraw(); renderProps();
    });
  }
  function apply3d(t) {
    const k = t.dataset.v3, val = t.type === 'checkbox' ? t.checked : t.value;
    if (k === 'proj') { S.persp3d = val === 'persp'; syncTools(); redraw(); return; }
    if (k === 'eye') { const e = parseFloat(val); if (!Number.isFinite(e)) return renderProps(); V.pitch = Math.max(-1.45, Math.min(1.45, Math.asin(Math.max(-1, Math.min(1, (e * MM - V.ty) / V.dist))))); redraw(); return; }
    if (k === 'tgt') { const e = parseFloat(val); if (!Number.isFinite(e)) return renderProps(); V.ty = e * MM; redraw(); return; }
    if (k === 'name') { const n = String(val).trim(); if (!n) { toast('Empty view name.', 'err'); return renderProps(); } commit(() => doc.setViewProp('3d', { name: n })); renderAll(); return; }
    if (k === 'secOn') { if (val) { commit(() => doc.setViewProp('3d', { sec: secDefault() })); redraw(); renderProps(); openSecBox(); } else { const sb = doc.viewProp('3d').sec; commit(() => doc.setViewProp('3d', { sec: sb ? Object.assign({}, sb, { on: false }) : null })); redraw(); renderProps(); } return; }
    if (k === 'crop' || k === 'cropShow') { const patch = { [k === 'crop' ? 'cropOn' : 'cropShow']: !!val }; if (!doc.viewProp('3d').cropRect) Object.assign(patch, crop3Default()); commit(() => doc.setViewProp('3d', patch)); redraw(); renderProps(); return; }
    if (k === 'farOn') { commit(() => doc.setViewProp('3d', { farOn: !!val })); redraw(); renderProps(); return; }
    if (k === 'farOff') { const v = parseFloat(val); if (!(v >= 1)) return renderProps(); commit(() => doc.setViewProp('3d', { farOff: v })); redraw(); return; }
    commit(() => doc.setViewProp('3d', { [k]: k === 'scale' ? +val : val }));
  }
  function applyViewProp(t) {
    const k = t.dataset.vp;
    if (k === 'showGrid' || k === 'showEdges') { S[k] = t.checked; rebuild(); syncTools(); redraw(); return; }
    if (k === 'style') { setVisualStyle(t.value); return; }
    if (k === 'model') { S.wire = t.value === 'wire'; rebuild(); syncTools(); redraw(); return; }
    if (k === 'gridMm') { const v = parseFloat(t.value); if (v >= 1) S.gridMm = v; else t.value = S.gridMm; return; }
    if (k === 'level') { S.planLevel = +t.value; rebuild(); renderAll(); redraw(); return; }
    if (k === 'name') { const nm = t.value.trim(); if (!nm || doc.levels.some((l) => l.id !== S.planLevel && l.name === nm)) { toast('Empty or duplicate view name.', 'err'); return renderProps(); } commit(() => doc.renameLevel(S.planLevel, nm)); return; }
    if (k === 'ulBase' || k === 'ulDir') { commit(() => doc.setViewProp('plan' + S.planLevel, { [k]: k === 'ulBase' ? +t.value : t.value })); redraw(); renderProps(); return; }
    if (k === 'sun') { commit(() => doc.setViewProp(vkey(), { sun: t.checked })); return; }
    if (k === 'secCrop' || k === 'secCropShow') { commit(() => doc.setViewProp(vkey(), k === 'secCrop' ? { cropOn: t.checked } : { cropShow: t.checked })); vecRender(false); renderProps(); return; }
    if (k === 'scale' && t.value === 'custom') { askForm('Custom Scale', [{ k: 'n', label: 'Scale  1 :', value: doc.viewProp(vkey()).scale, step: 1 }], (v) => { if (!(v.n >= 1 && v.n <= 100000)) { toast('Scale must be between 1 and 100000.', 'err'); vcbLast = ''; renderVcb(); renderProps(); return; } commit(() => doc.setViewProp(vkey(), { scale: Math.round(v.n * 1000) / 1000 })); redraw(); renderProps(); vcbLast = ''; renderVcb(); }); vcbLast = ''; renderVcb(); return; }
    commit(() => { const pv = { [k]: k === 'scale' ? +t.value : t.value }; if (k === 'scale' && window.__bimDetailFor) pv.detail = window.__bimDetailFor(+t.value); doc.setViewProp(vkey(), pv); }); if (k === 'displayModel' || k === 'scale') redraw();
  }
  const etype = (name, ico, sub) => '<div class="ptype"><div class="pico"><svg viewBox="0 0 24 24">' + (ICONS[ico] || ICONS.wall) + '</svg></div><div class="psel"><div class="pk">' + name + '</div><b>' + esc(sub || name) + '</b></div></div>';
  function applyElemProp(t) {
    const k = S.esel; if (!k) return; const id = +k.slice(1), f = t.dataset.ep; let v = t.type === 'number' ? parseFloat(String(t.value).replace(',', '.')) : t.type === 'checkbox' ? t.checked : t.value; if (t.type === 'number' && !Number.isFinite(v)) return renderProps();
    const runK = (k) => { const id = +k.slice(1); return ((k[0] === 'k' || k[0] === 'o') && (f === 'ftype' || f.startsWith('fi:')) ? (k[0] === 'o' ? (f === 'ftype' ? doc.setOpenFamType(id, v) : doc.setOpenFamInst(id, f.slice(3), v)) : f === 'ftype' ? doc.setFamType(id, v) : doc.setFamInst(id, f.slice(3), v)) : f === 'type' ? doc.setElemType(k[0] === 'c' ? 'column' : k[0] === 'f' ? 'floor' : elemOf(k).kind, elemOf(k), +v) : k[0] === 's' ? doc.setSection(id, { [f]: v }) : k[0] === 'f' ? doc.setFloor(id, { [f]: v }) : k[0] === 't' ? doc.setStair(id, { [f]: v }) : k[0] === 'r' ? doc.setRailing(id, { [f]: v }) : k[0] === 'n' ? doc.setNote(id, { [f]: v }) : k[0] === 'k' ? doc.setComp(id, { [f]: v }) : k[0] === 'g' ? doc.setShaft(id, { [f]: v }) : k[0] === 'u' ? doc.setUnder(id, { [f]: v }) : k[0] === 'v' ? doc.setCurtain(id, { [f]: v }) : k[0] === 'l' ? doc.setMLine(id, { [f]: v }) : k[0] === 'p' ? doc.setRef(id, { [f]: v }) : k[0] === 'x' ? doc.setText3d(id, { [f]: v }) : k[0] === 'm' ? doc.setRoom(id, { [f]: v }) : k[0] === 'a' ? doc.setArea(id, { [f]: v }) : k[0] === 'c' ? doc.setColumn(id, { [f]: v }) : doc.setOpening(id, { [f]: v })); }, run = () => { const ms = esMulti(), ks = ms && f !== 't' && f !== 'mark' && ms.includes(k) && ms.every((x) => x[0] === k[0]) ? ms : [k]; let all = true; for (const kk of ks) if (!runK(kk)) all = false; return all; }, snap = snapshot(), ok = run(); restore(snap);
    if (!ok) { toast('Invalid value or not enough room on the wall.', 'err'); return renderProps(); } commit(run);
  }
  function extraSecs(E, k) {
    const pk = (f, v) => '<input type="checkbox" data-ep="' + f + '"' + (v ? ' checked' : '') + '>', ps = (f, opts, val) => '<select data-ep="' + f + '">' + opts.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>', pt = (f, v) => '<input type="text" data-ep="' + f + '" value="' + esc(v || '') + '">';
    const mats = Object.keys(MD.MAT).map((m) => [m, m]), matSel = () => ps('mat', [['', '— choose color —']].concat(mats), E.mat || ''), m2 = (v) => f2(v / 1e6), m3 = (v) => f2(v / 1e9);
    let h = '';
    if (k === 'f') {
      const per = E.pts.reduce((s, p, i) => s + MD.dist(p, E.pts[(i + 1) % E.pts.length]), 0), z = doc.floorZ(E);
      h += psec('Material & Function', prow('Material', matSel()) + prow('Function', ps('fn', [['int', 'Furniture'], ['ext', 'Exterior']], E.fn || 'int')) + prow('Room Bounding', pk('room', E.room !== false)) + prow('Structure', pk('struct', !!E.struct)))
        + psec('Dimensions (calculated)', prow('Perimeter', fmtM(per), 'ro') + prow('Volume', m3(doc.floorArea(E) * E.thick) + ' m³', 'ro') + prow('Top face elevation (mm)', Math.round(z.z1), 'ro') + prow('Bottom face elevation (mm)', Math.round(z.z0), 'ro'));
    } else if (k === 'c') {
      const z = doc.columnZ(E), ar = E.shape === 'round' ? Math.PI * E.w * E.w / 4 : E.w * E.d;
      h += psec('Material & Structure', prow('Material', matSel()) + prow('Structure', pk('struct', !!E.struct)))
        + psec('Dimensions (calculated)', prow('Section', m2(ar) + ' m²', 'ro') + prow('Actual height (mm)', Math.round(z.z1 - z.z0), 'ro') + prow('Volume', m3(ar * (z.z1 - z.z0)) + ' m³', 'ro') + prow('Base / top elevation (mm)', Math.round(z.z0) + ' / ' + Math.round(z.z1), 'ro'));
    } else if (k === 'o') {
      if (!E.fam || !doc.family(E.fam)) return '';
      const w = doc.wall(E.wall), g = doc.openingGeom(E);
      h += psec('Material & Finish', prow('Frame/sash color', '<input type="color" data-ep="color" value="' + (E.color || (E.kind === 'door' ? '#8a6a4a' : '#8fb8d8')) + '">') + prow('Framing type', pt('frame', E.frame)) + (E.kind === 'door' ? prow('Fire-rated', pt('fire', E.fire)) : prow('Glass transparency (0.05–1)', '<input type="number" data-ep="glaze" step="0.05" min="0.05" max="1" value="' + (E.glaze === undefined ? 0.5 : E.glaze) + '">')))
        + psec('Dimensions (calculated)', prow('Door head elevation (mm)', g ? Math.round(g.z1) : '', 'ro') + prow('Area', m2(E.w * E.h) + ' m²', 'ro') + prow('Absolute threshold elevation (mm)', g ? Math.round(g.z0) : '', 'ro') + prow('Host wall thickness', w ? doc.group(w.grp).thickMm + ' mm' : '', 'ro'));
    }
    return h + psec('Identity Data (additional)', prow('Comments', pt('comments', E.comments))) + psec('Phase', prow('Phase Created', ps('phase', [['new', 'New construction'], ['exist', 'Existing']], E.phase || 'new')) + prow('Phase Demolished', ps('phaseDem', [['none', 'None'], ['new', 'New construction'], ['exist', 'Existing']], E.phaseDem || 'none')));
  }
  const TYSUM = { door: (p) => p.w + ' × ' + p.h, window: (p) => p.w + ' × ' + p.h, column: (p) => (p.shape === 'round' ? 'Round Ø' + p.w : 'Rectangle ' + p.w + ' × ' + p.d), floor: (p) => 'Thickness ' + p.thick };
  function tyRows(cat, id) {
    const T = doc.typeOf(cat, id); return prow('Type', '<select data-typl="' + cat + '">' + doc.typesOf(cat).map((t) => '<option value="' + t.id + '"' + (t.id === id ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</select>') + prow('Type dimensions', T ? TYSUM[cat](T.p) : '', 'ro') + '<tr><td colspan="2"><button class="btn" data-tyedit="' + cat + '" style="width:100%">Edit Type…</button></td></tr>';
  }
  function tyElem(cat, E) {
    return psec('Type', '<tr><td class="pl">Type</td><td class="pv"><select data-ep="type">' + (E.type ? '' : '<option value="" selected>— custom —</option>') + doc.typesOf(cat).map((t) => '<option value="' + t.id + '"' + (t.id === E.type ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</select></td></tr><tr><td colspan="2"><button class="btn" data-tyedit="' + cat + '" data-tyid="' + (E.type || '') + '" style="width:100%">Edit Type…</button></td></tr><tr><td class="pl">Objects of the same Type</td><td class="pv ro">' + (E.type ? doc.typeUse(cat, E.type) : 1) + '</td></tr>');
  }
  function openTypeDlg(cat, id) {
    const old = document.getElementById('tyModal'); if (old) old.remove(); const m = document.createElement('div'); m.id = 'tyModal'; m.className = 'modal'; let cur = id || doc.typesOf(cat)[0].id;
    const nin = (k, v, st) => '<input type="number" data-tyf="' + k + '" step="' + (st || 10) + '" value="' + v + '">', tin = (k, v) => '<input type="text" data-tyf="' + k + '" value="' + esc(v || '') + '">', sel = (k, opts, v) => '<select data-tyf="' + k + '">' + opts.map(([a, b]) => '<option value="' + a + '"' + (String(a) === String(v) ? ' selected' : '') + '>' + esc(b) + '</option>').join('') + '</select>';
    const matOpts = [['', '— by color —']].concat(Object.keys(MD.MAT).map((x) => [x, x]));
    function rows(T) {
      const p = T.p;
      if (cat === 'door') return prow('Width (mm)', nin('w', p.w, 50)) + prow('Cao (mm)', nin('h', p.h, 50)) + prow('Frame/sash color', '<input type="color" data-tyf="color" value="' + p.color + '">') + prow('Framing type', tin('frame', p.frame)) + prow('Fire-rated', tin('fire', p.fire));
      if (cat === 'window') return prow('Width (mm)', nin('w', p.w, 50)) + prow('Cao (mm)', nin('h', p.h, 50)) + prow('Frame color', '<input type="color" data-tyf="color" value="' + p.color + '">') + prow('Framing type', tin('frame', p.frame)) + prow('Glass transparency (0.05–1)', nin('glaze', p.glaze, 0.05));
      if (cat === 'column') return prow('Shape', sel('shape', [['rect', 'Rectangle'], ['round', 'Round']], p.shape)) + prow(p.shape === 'round' ? 'Diameter (mm)' : 'Width (mm)', nin('w', p.w, 50)) + prow('Depth (mm)', nin('d', p.d, 50)) + prow('Material', sel('mat', matOpts, p.mat));
      return prow('Thickness (mm)', nin('thick', p.thick)) + prow('Material', sel('mat', matOpts, p.mat)) + prow('Function', sel('fn', [['int', 'Furniture'], ['ext', 'Exterior']], p.fn));
    }
    function draw() {
      const T = doc.typeOf(cat, cur) || doc.typesOf(cat)[0]; cur = T.id;
      m.innerHTML = '<div class="dlg" style="width:470px"><div class="dh">Type parameters — ' + MD.TYPE_LABEL[cat] + '<button class="x" data-ty="close">✕</button></div><div class="db" style="display:block"><table class="pt">' + prow('Type', sel('__sel', doc.typesOf(cat).map((t) => [t.id, t.name]), cur)) + prow('Name', tin('__name', T.name)) + rows(T) + prow('Objects in use', doc.typeUse(cat, cur), 'ro') + '</table><div style="padding:8px;display:flex;gap:6px"><button class="btn" data-ty="dup">Duplicate</button><button class="btn ghost" data-ty="del">Delete Type</button></div><p class="vrerr" style="color:#9aa7bd">Changing Type parameters updates all objects of the same Type.</p></div><div class="df"><button class="btn" data-ty="close">Close</button></div></div>';
    }
    document.body.appendChild(m); draw();
    const attempt = (run) => { const snap = snapshot(), ok = run(); restore(snap); if (!ok) { toast('Invalid value, duplicate name, or the door no longer fits the wall.', 'err'); draw(); return; } commit(run); draw(); };
    m.addEventListener('change', (e) => {
      const t = e.target, k = t.dataset.tyf; if (!k) return;
      if (k === '__sel') { cur = +t.value; draw(); return; }
      if (k === '__name') return attempt(() => doc.renameType(cat, cur, t.value));
      attempt(() => doc.setTypeParams(cat, cur, { [k]: t.value }));
    });
    m.addEventListener('click', (e) => {
      if (e.target === m || e.target.closest('[data-ty=close]')) { m.remove(); return; }
      const a = e.target.closest('[data-ty]'); if (!a) return;
      if (a.dataset.ty === 'dup') { const T = doc.typeOf(cat, cur); let n = 2, nm; do { nm = T.name + ' (' + n++ + ')'; } while (doc.typesOf(cat).some((x) => x.name === nm)); let nt; commit(() => { nt = doc.addType(cat, nm, cur); }); if (nt) cur = nt.id; draw(); }
      if (a.dataset.ty === 'del') { const id0 = cur; const snap = snapshot(), ok = doc.removeType(cat, id0); restore(snap); if (!ok) { toast('Cannot delete: the Type is in use or is the last Type.', 'err'); return; } commit(() => doc.removeType(cat, id0)); cur = doc.typesOf(cat)[0].id; draw(); }
    });
    m.addEventListener('close', () => m.remove());
  }
  function shVpName(key) { const r = DR.sceneForView(doc, key); return r ? r.name : key; }
  function viewChoices() { const o = []; for (const l of doc.levels) o.push(['plan:' + l.id, 'Plan – ' + l.name]); for (const v of ['front', 'right', 'back', 'left']) o.push([v, VIEWS[v]]); for (const x of doc.sections) o.push(['sec:' + x.id, x.name]); return o; }
  function renderSheetProps() {
    const sh = curSheet(); if (!sh) return; const i = (k, v) => '<input type="text" data-sh="' + k + '" value="' + esc(v) + '">', sl = (k, opts, val) => '<select data-sh="' + k + '">' + opts.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
    let h = etype('Sheet', 'plan', sh.number + ' – ' + sh.name) + psec('Identity', prow('Number', i('number', sh.number)) + prow('Sheet name', i('name', sh.name)) + prow('Paper size', sl('size', Object.keys(MD.SHEET_SIZES).map((k) => [k, k + ' (' + MD.SHEET_SIZES[k][0] + ' × ' + MD.SHEET_SIZES[k][1] + ')']), sh.size)) + prow('Paper orientation', sl('orient', [['landscape', 'Landscape'], ['portrait', 'Vertical']], sh.orient)))
      + psec('Title block', prow('Project', i('project', sh.project)) + prow('Client', i('client', sh.client)) + prow('Drawn by', i('drawnBy', sh.drawnBy)) + prow('Date', i('date', sh.date)));
    const ch = viewChoices(); h += psec('Place view on sheet', '<tr><td colspan="2"><select id="shView" style="width:100%">' + ch.map(([v, l]) => '<option value="' + v + '">' + esc(l) + (doc.viewUsedOnSheet(v) ? ' (placed)' : '') + '</option>').join('') + '</select></td></tr><tr><td colspan="2"><button class="btn" data-shact="addview" style="width:100%">Place on sheet</button></td></tr>');
    h += psec('Views on sheet (' + sh.views.length + ')', sh.views.map((v, n) => '<tr><td class="pl">' + (n + 1) + '. ' + esc(shVpName(v.view)) + (S.vpSel === v.id ? ' ◀' : '') + '</td><td class="pv"><select data-vps="' + v.id + '.scale">' + [20, 50, 75, 100, 150, 200, 500].concat([20, 50, 75, 100, 150, 200, 500].includes(v.scale) ? [] : [v.scale]).map((x) => '<option value="' + x + '"' + (x === v.scale ? ' selected' : '') + '>1 : ' + x + '</option>').join('') + '</select> <button class="btn" data-shact="rmvp:' + v.id + '" title="Remove from sheet">✕</button></td></tr>').join('') || '<tr><td colspan="2" class="bnote">There are no views yet. Drag a view on the sheet to move it; Delete to remove the selected view.</td></tr>');
    h += psec('Export', '<tr><td colspan="2"><button class="btn" data-shact="print" style="width:100%">Print / Save PDF</button></td></tr><tr><td><button class="btn" data-shact="svg" style="width:100%">SVG</button></td><td><button class="btn" data-shact="png" style="width:100%">PNG</button></td></tr><tr><td colspan="2"><button class="btn" data-shact="delsheet" style="width:100%">Delete sheet</button></td></tr>');
    props.innerHTML = h;
  }
  function exportSheet(kind) {
    const sh = curSheet(); if (!sh) return; const svg = DR.sheetToSvg(doc, sh), [W, H] = doc.sheetSize(sh), name = (sh.number + ' ' + sh.name).replace(/[^\p{L}\p{N} ._-]/gu, '');
    if (kind === 'svg') { download(name + '.svg', new Blob([svg], { type: 'image/svg+xml' })); return; }
    if (kind === 'png') {
      const dpi = Math.max(W, H) > 700 ? 100 : 150, cw = Math.round(W / 25.4 * dpi), ch = Math.round(H / 25.4 * dpi), im = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      im.onload = () => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch); g.drawImage(im, 0, 0, cw, ch); URL.revokeObjectURL(url); c.toBlob((b) => b && download(name + '.png', b), 'image/png'); };
      im.onerror = () => toast('Could not render the PNG image, export SVG instead.', 'err'); im.src = url; return;
    }
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f); const d = f.contentDocument; d.open();
    d.write('<!doctype html><html><head><meta charset="utf-8"><title>' + esc(name) + '</title><style>@page{size:' + W + 'mm ' + H + 'mm;margin:0}html,body{margin:0;padding:0}svg{display:block}</style></head><body>' + svg + '<\/body><\/html>'); d.close();
    setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (x) { toast('Could not open the print dialog, export SVG instead.', 'err'); } setTimeout(() => f.remove(), 3000); }, 300);
  }
  function addViewportUI() {
    const sh = curSheet(), sel = $('#shView'); if (!sh || !sel) return; const key = sel.value, r = DR.sceneForView(doc, key); if (!r) return toast('The view no longer exists.', 'err');
    const q = DR.toSvgGroup(r.scene, r.scale), [W, H] = doc.sheetSize(sh), boxes = DR.sheetSvg(doc, sh, { clean: true }).boxes, w = Math.max(q.w, 40), h = q.h + 13; let pos = null;
    for (let y = 14; y + h <= H - 12 && !pos; y += 5) for (let x = 24; x + w <= W - 12 && !pos; x += 5) { if (!boxes.some((b) => x < b.x + b.w + 4 && x + w + 4 > b.x && y < b.y + b.h + 4 && y + h + 4 > b.y) && !(x + w > W - 10 - 184 && y + h > H - 10 - 60)) pos = [x, y]; }
    if (!pos) { pos = [25, 15]; toast('The sheet has no free space and the views overlap — drag a view or change the scale / paper size.', 'err'); }
    let vp; commit(() => { vp = doc.addViewport(sh.id, key, pos[0], pos[1], r.scale); }); S.vpSel = vp.id; renderAll(); vecRender(false);
  }
  function shAct(a) {
    const sh = curSheet(); if (!sh) return;
    if (a === 'addview') return addViewportUI(); if (a === 'print' || a === 'svg' || a === 'png') return exportSheet(a);
    if (a === 'delsheet') { const id = sh.id; commit(() => doc.removeSheet(id)); setView('plan'); return; }
    if (a.startsWith('rmvp:')) { const id = +a.slice(5); if (S.vpSel === id) S.vpSel = null; commit(() => doc.removeViewport(sh.id, id)); }
  }
  /* hộp thoại "Select Export As IFC Entity" (giống Revit): cây entity IFC4X3 có tìm kiếm, bên phải là Predefined Type */
  function openIfcPicker(keys) {
    const old = document.getElementById('ifcModal'); if (old) old.remove(); keys = keys.filter((k) => doc.ifcEl(k)); if (!keys.length) return;
    const I = keys.map((k) => doc.ifcInfo(k)), same = (f) => I.every((x) => f(x) === f(I[0])), N = MD.IFC_NODES;
    const st = { sel: same((x) => x.as) ? I[0].as : '', pre: same((x) => x.pre) ? I[0].pre : '', q: '', open: new Set(['IfcProduct', 'IfcTypeProduct', 'IfcGroup']) };
    const curDef = same((x) => x.def.as) ? I[0].def.as : I[0].def.as, shown = () => st.sel || curDef;
    const reveal = (cls) => { const n = N.find((x) => x.name === cls && !x.head); for (let p = n && n.parent; p; p = p.parent) st.open.add(p.name + (p.head ? '#h' : '')); };
    const key = (n) => n.name + (n.head ? '#h' : ''); st.open = new Set(['IfcProduct#h', 'IfcTypeProduct#h', 'IfcGroup#h']); reveal(shown());
    const m = document.createElement('div'); m.id = 'ifcModal'; m.className = 'modal'; m.style.zIndex = 70;
    function draw() {
      const q = st.q.trim().toLowerCase(), kids = N.map((n, i) => { let j = i + 1; while (j < N.length && N[j].depth > n.depth) j++; return j; }), ok = N.map((n, i) => !q || N.slice(i, kids[i]).some((x) => x.name.toLowerCase().includes(q)));
      let rows = '', skip = -1;
      N.forEach((n, i) => { if (skip >= 0 && n.depth > skip) return; skip = -1; if (!ok[i]) return; const hasKids = kids[i] > i + 1, open = q ? true : st.open.has(key(n)), isSel = !n.head && !n.abs && n.name === (st.sel || curDef);
        rows += '<div class="ifr' + (n.head ? ' ifh' : '') + (isSel ? ' on' : '') + '" style="padding-left:' + (6 + n.depth * 16) + 'px" data-n="' + esc(key(n)) + '">'
          + (hasKids ? '<span class="ifc" data-tg="' + esc(key(n)) + '">' + (open ? '▾' : '▸') + '</span>' : '<span class="ifc"></span>')
          + (n.head || n.abs ? '' : '<input type="radio" name="ifcc" value="' + n.name + '"' + (isSel ? ' checked' : '') + '>') + '<span class="ifn' + (q && n.name.toLowerCase().includes(q) ? ' hit' : '') + '">' + n.name + '</span>' + (n.x3 && !n.abs ? '<span class="ifx" title="Only exists in IFC4X3">4X3</span>' : '') + '</div>';
        if (hasKids && !open) skip = n.depth; });
      const eff = shown(), list = MD.IFC_CLASSES[eff] || ['NOTDEFINED'], rs = MD.ifcResolve(eff), dp = st.sel ? 'NOTDEFINED' : I[0].def.pre;
      let note = ''; if (rs.fallback) note = 'Will be written to the file as <b>IfcBuildingElementProxy</b> (a class that cannot stand alone as a model element).'; else if (rs.via) note = rs.via + ' is a type class: the element will be written as <b>' + rs.cls + '</b>.'; else if (rs.x3) note = 'This class only exists in IFC4X3: the file will be written as IFC4X3_ADD2.';
      const pr = [['', 'By Type (' + (st.sel ? 'NOTDEFINED' : dp) + ')']].concat(list.map((v) => [v, v]));
      m.innerHTML = '<div class="dlg ifd"><div class="dh">Select Export As IFC Entity</div><div class="ifs"><label>IFC Schema version</label><select disabled><option>IFC4X3</option></select><label>Search</label><input type="text" id="ifQ" value="' + esc(st.q) + '" spellcheck="false"></div>'
        + '<div class="ifb"><button data-ia="exp">Expand All</button><button data-ia="col">Collapse All</button></div><div class="ifm"><div class="ift">' + (rows || '<div class="mut" style="padding:8px">No matching IFC entity.</div>') + '</div>'
        + '<div class="ifp"><div class="mh">Predefined Type — ' + esc(eff) + '</div>' + pr.map(([v, l]) => '<label class="ifpr"><input type="radio" name="ifcp" value="' + v + '"' + (v === st.pre ? ' checked' : '') + '> ' + esc(l) + '</label>').join('') + (note ? '<div class="ifnote">' + note + '</div>' : '') + '</div></div>'
        + '<div class="df"><span class="mut" style="margin-right:auto">' + (keys.length > 1 ? keys.length + ' elements selected' : '') + '</span><button data-ia="reset">Reset</button><button data-ia="ok" class="pri">OK</button><button data-ia="cancel">Cancel</button></div></div>';
      const qi = m.querySelector('#ifQ'); if (st.focusQ) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); } const sel = m.querySelector('.ifr.on'); if (sel && !st.noScroll) sel.scrollIntoView({ block: 'center' }); st.noScroll = true;
    }
    m.addEventListener('input', (e) => { if (e.target.id === 'ifQ') { st.q = e.target.value; st.focusQ = true; draw(); } });
    m.addEventListener('click', (e) => {
      const t = e.target, tg = t.closest('[data-tg]'); if (tg) { const k = tg.dataset.tg; st.open.has(k) ? st.open.delete(k) : st.open.add(k); st.focusQ = false; return draw(); }
      const ia = t.closest('[data-ia]'); if (ia) { const a = ia.dataset.ia;
        if (a === 'cancel') return m.remove(); if (a === 'exp') { for (const n of N) st.open.add(key(n)); st.focusQ = false; return draw(); } if (a === 'col') { st.open = new Set(); st.focusQ = false; return draw(); }
        if (a === 'reset') { st.sel = ''; st.pre = ''; st.focusQ = false; return draw(); }
        if (a === 'ok') { const snap = snapshot(); let ok = true; for (const k of keys) if (!doc.ifcSet(k, { as: st.sel, pre: st.pre })) ok = false; restore(snap); if (!ok) { toast('This value is not valid for the selected IFC class.', 'err'); return; } const sel = st.sel, pre = st.pre; m.remove(); commit(() => { for (const k of keys) doc.ifcSet(k, { as: sel, pre }); }); return; } }
      const row = t.closest('.ifr'); if (row && !t.closest('[data-tg]')) { const nm = row.dataset.n; if (nm.endsWith('#h')) return; const n = N.find((x) => x.name === nm && !x.head); if (n && !n.abs) { if (st.sel !== n.name) { st.sel = n.name; if (st.pre && !(MD.IFC_CLASSES[n.name] || []).includes(st.pre)) st.pre = ''; } st.focusQ = false; draw(); } return; }
      const pr = t.closest('.ifpr'); if (pr) { st.pre = pr.querySelector('input').value; st.focusQ = false; draw(); }
    });
    m.addEventListener('dblclick', (e) => { if (e.target.closest('.ifr') && !e.target.closest('[data-tg]')) { const b = m.querySelector('[data-ia=ok]'); if (b) b.click(); } });
    m.addEventListener('mousedown', (e) => { if (e.target === m) m.remove(); }); document.body.appendChild(m); draw();
  }
  /* nhóm tham số IFC (như Revit: IFC Parameters) cho wall / cửa / sàn / cột / thang / lan can / phòng / đồ rời / vách kính */
  function ifcSec(keys) {
    keys = keys.filter((k) => doc.ifcEl(k)); if (!keys.length) return ''; const I = keys.map((k) => doc.ifcInfo(k)), one = keys.length === 1, same = (f) => I.every((x) => f(x) === f(I[0])), kd = keys.join(' ');
    const sel = (a, opts, v) => '<select data-ifc="' + a + '" data-ik="' + kd + '">' + opts.map(([o, l]) => '<option value="' + o + '"' + (String(o) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
    const d0 = I[0].def, asV = same((x) => x.as) ? I[0].as : '__mixed', preV = same((x) => x.pre) ? I[0].pre : '__mixed', curAs = same((x) => x.effAs) ? I[0].effAs : d0.as;
    return psec('IFC Parameters', prow('Export to IFC', sel('exp', [['type', 'By Type'], ['yes', 'Yes'], ['no', 'No']], same((x) => x.exp) ? I[0].exp : '__mixed'))
      + prow('Export to IFC As', '<button class="matb" data-ifcpick="' + kd + '" title="Choose the IFC entity this element is exported as">' + esc(asV === '__mixed' ? '*' + mvT() + '*' : asV || 'By Type (' + d0.as + ')') + '<span class="mdots">…</span></button>')
      + prow('IFC Predefined Type', sel('pre', [['', 'By Type (' + (same((x) => x.effPre) ? I[0].effPre : '…') + ')']].concat(preV === '__mixed' ? [['__mixed', '*' + mvT() + '*']] : []).concat((MD.IFC_CLASSES[curAs] || []).map((c) => [c, c])), preV))
      + prow('IfcGUID', one ? '<input type="text" data-ifc="guid" data-ik="' + kd + '" value="' + esc(I[0].guid) + '" spellcheck="false" title="22-character IFC GUID. Clear the box to regenerate it automatically."' + (I[0].custom ? ' style="font-style:italic"' : '') + '>' : '*varies*', one ? '' : 'ro'));
  }
  function renderProps() { renderProps0(); runHK('props'); }
  function renderProps0() {
    syncDefs();
    if (isSheet()) { renderSheetProps(); return; }
    if (S.tool === 'select' && S.esel && S.esel[0] === 'h' && doc.wcut(+S.esel.slice(1))) {
      const c = doc.wcut(+S.esel.slice(1)), ts = c.pts.map((q) => q[0]), vs = c.pts.map((q) => q[1]), W = doc.wall(c.wall);
      const lv = W ? doc.level(W.base !== undefined ? W.base : S.planLevel) : null, ni = (k, v) => '<input type="number" data-wc="' + k + '" step="10" value="' + Math.round(v * 10) / 10 + '">';
      $('#props').innerHTML = etype('Rectangular Straight Wall Opening', 'shaft', 'Wall Openings (1)') + psec('Constraints', prow('Top Offset', ni('top', Math.max(...vs))) + prow('Base Offset', ni('base', Math.min(...vs))) + prow('Unconnected Height', Math.round((Math.max(...vs) - Math.min(...vs)) * 10) / 10, 'ro') + prow('Base Constraint', esc(lv ? lv.name : ''), 'ro') + prow('Top Constraint', 'Up to level: ' + esc(lv ? lv.name : ''), 'ro'))
        + psec('Dimensions', prow('Start along wall (mm)', ni('start', Math.min(...ts))) + prow('Width (mm)', ni('width', Math.max(...ts) - Math.min(...ts))) + prow('Host wall', 'Wall ' + c.wall, 'ro'))
        + psec('Phasing', prow('Phase Created', 'New Construction', 'ro') + prow('Phase Demolished', 'None', 'ro')) + '<p class="hintp">Drag the arrows / grips in 3D, or click a blue dimension to type. Del: delete.</p>';
      for (const inp of $('#props').querySelectorAll('input[data-wc]')) inp.addEventListener('change', () => { const v = parseFloat(inp.value); if (!isFinite(v)) return; pushUndo(); wcSetDim(c, inp.dataset.wc, v); changed(); });
      return;
    }
    if (S.scsel && !S.lsel && S.tool === 'select' && doc.scope(S.scsel)) {
      const sb = doc.scope(S.scsel), ni = (k, v, st) => '<input type="number" data-sc="' + k + '" step="' + (st || 100) + '" value="' + v + '">';
      $('#props').innerHTML = etype('Scope Box', 'plan', 'Scope Boxes (1)') + psec('Extents', prow('Views Visible', '<button class="pbtn" id="scvv">Edit...</button>') + (sb.par ? '' : prow('Base elevation (mm)', ni('z0', sb.z0 || 0)) + prow('Height (mm)', ni('h', sb.h))) + (sb.par ? prow('Outer box', esc((doc.scope(sb.par) || {}).name || '?'), 'ro') + prow('Offset from outer box (mm)', ni('inset', sb.inset)) : prow('Inner box', '<button class="pbtn" id="scinner">Add inner box</button>')))
        + (sb.par ? psec('Position & size (mm)', prow('Base elevation (mm)', String(sb.z0) + ' (same as outer)', 'ro') + prow('Height (mm)', String(sb.h) + ' (same as outer)', 'ro') + prow('Width × length', ((sb.x1 - sb.x0) / 1000).toFixed(2) + ' × ' + ((sb.y1 - sb.y0) / 1000).toFixed(2) + ' m', 'ro')) : psec('Position & size (mm)', prow('Min X', ni('x0', sb.x0)) + prow('Min Y', ni('y0', sb.y0)) + prow('Max X', ni('x1', sb.x1)) + prow('Max Y', ni('y1', sb.y1)) + prow('Width × length', ((sb.x1 - sb.x0) / 1000).toFixed(2) + ' × ' + ((sb.y1 - sb.y0) / 1000).toFixed(2) + ' m', 'ro')))
        + psec('Identity Data', prow('Name', '<input type="text" data-sc="name" value="' + esc(sb.name) + '">')) + '<p class="hintp">Drag the dot at the middle of each edge in Plan (or the arrows in 3D) to resize the box. An inner box keeps the same distance from the 4 side faces of its outer box; its height stays the same as the outer box. Del: delete box. Esc: deselect.</p>';
      return;
    }
    if (isSch()) { const sc = curSch(); $('#props').innerHTML = sc ? etype('Schedule', 'area', sc.name) + psec('Information', prow('Kind', esc(doc.constructor.SCHED_NAME ? sc.cat : sc.cat), 'ro') + prow('Name', '<input type="text" data-schname value="' + esc(sc.name) + '">')) : ''; return; }
    let h = '';
    const gx = S.tool === 'select' && S.gsel ? doc.grid(S.gsel) : null, gtype = (n) => '<div class="ptype"><div class="pico"><svg viewBox="0 0 24 24">' + ICONS.axis + '</svg></div><div class="psel"><div class="pk">Grid</div><b>' + n + '</b></div></div>';
    const dx2 = S.tool === 'select' && S.dsel ? doc.dim(S.dsel) : null, dtype = (n) => '<div class="ptype"><div class="pico"><svg viewBox="0 0 24 24">' + ICONS.dim + '</svg></div><div class="psel"><div class="pk">Dimension</div><b>' + n + '</b></div></div>';
    if (S.tool === 'mgroup') {
      h += etype('Model group', 'group', 'Creating') + psec('Selected', prow('Number of objects', String((S.gp || []).length), 'ro')) + '<p class="hintp">Click each object (wall, door, component, floor…) in Plan to add/remove. Enter or the button below to create the group.</p><div style="padding:6px 10px"><button class="btn" data-gact="make">Create group</button></div>';
    } else if (S.tool === 'select' && S.mgs && doc.mgroup(S.mgs) && !S.esel && !S.sel.length && !gx && !dx2) {
      const g = doc.mgroup(S.mgs), mem = g.members.filter(memberOk), cnt = {}; for (const k of mem) cnt[k[0]] = (cnt[k[0]] || 0) + 1;
      const NM = { w: 'Wall', o: 'Door', f: 'Floor/Ceiling/Roof', c: 'Column', t: 'Stairs', r: 'Railing', m: 'Room', k: 'Component', l: 'Model line', x: '3D Text', v: 'Curtain wall', g: 'Shaft', n: 'Notes', a: 'Area', u: 'Underlay', p: 'Ref. plane', q: 'Separator line', s: 'Section' };
      h += etype('Model group', 'group', esc(g.name)) + psec('Information', prow('Name', '<input type="text" data-gname value="' + esc(g.name) + '">') + prow('Number of objects', String(mem.length), 'ro') + Object.keys(cnt).map((c) => prow(NM[c] || c, String(cnt[c]), 'ro')).join(''))
        + psec('Move / Copy', prow('Δ X (mm)', '<input type="number" data-gd="gdx" step="100" value="' + S.gdx + '">') + prow('Δ Y (mm)', '<input type="number" data-gd="gdy" step="100" value="' + S.gdy + '">')) + '<div style="padding:6px 10px;display:flex;gap:6px;flex-wrap:wrap"><button class="btn" data-gact="move">Move</button><button class="btn" data-gact="copy">Copy</button><button class="btn" data-gact="ungroup">Ungroup</button><button class="btn" data-gact="del">Delete whole group</button></div><p class="hintp">Alt+click a member to select the whole group.</p>';
    } else if (S.tool === 'dim') {
      const kn = { aligned: 'Aligned', linear: 'Linear (horizontal / vertical)', angular: 'Angular', radial: 'Radial', diameter: 'Diameter' }[S.dkind] || 'Aligned', rn = S.dr ? S.dr.refs.length : 0;
      h += dtype(kn.split(' ')[0]) + psec('Placing', prow('Kind', kn, 'ro') + prow('Pick', S.dkind === 'angular' || S.dkind === 'radial' || S.dkind === 'diameter' ? 'Individual References' : S.dpick === 'wall' ? 'Entire Walls' : 'Individual References', 'ro') + prow('Selected', rn + ' edge(s)', 'ro') + prow('Number of dimensions', doc.dims.length, 'ro')) + '<p class="hintp">Individual References: click edge after edge (a chain), then click an empty spot (or Enter) to place the dimension line. Entire Walls: click a wall to dimension its ends, openings and joining walls at once. Prefer decides whether the wall face or the centerline wins when both are under the cursor. Angular: click 2 non-parallel edges.</p>';
    } else if (dx2) {
      const gm = doc.dimGeom(dx2);
      const dkn = (k) => ({ linear: 'Linear', angular: 'Angular', radial: 'Radial', diameter: 'Diameter' }[k] || 'Aligned'), tkOpt = (v, l) => '<option value="' + v + '"' + ((dx2.tk || 'diag') === v ? ' selected' : '') + '>' + l + '</option>', refName = (r) => r.t === 'g' ? 'Grid ' + esc((doc.grid(r.id) || {}).name || '?') : r.t === 'o' ? 'Opening ' + r.id : 'Wall ' + r.id;
      h += dtype(dkn(dx2.kind)) + psec('Dimension', prow('Kind', dkn(dx2.kind), 'ro') + prow(dx2.kind === 'angular' ? 'Value (°)' : dx2.kind === 'radial' ? 'Radius (mm)' : dx2.kind === 'diameter' ? 'Diameter (mm)' : 'Total (mm)', gm ? (dx2.kind === 'angular' ? gm.value.toFixed(1) : Math.round(gm.value)) : '—', 'ro') + prow('Segments', gm && gm.segs ? gm.segs.length || 1 : '—', 'ro') + prow('References', dx2.refs.map(refName).join(' ↔ '), 'ro'))
        + psec('Graphics', prow('Tick mark', '<select data-dp="tk">' + tkOpt('diag', 'Diagonal 3 mm') + tkOpt('arrow', 'Arrow filled 3 mm') + tkOpt('dot', 'Dot') + '</select>') + (dx2.kind === 'angular' || dx2.kind === 'radial' || dx2.kind === 'diameter' ? '' : prow('Equality display', '<input type="checkbox" data-dp="eq"' + (dx2.eq ? ' checked' : '') + '>')))
        + (false ? '' : psec('Lock', prow('Locked', '<input type="checkbox" data-dp="lock"' + (dx2.lock ? ' checked' : '') + '>') + (dx2.kind === 'angular' || dx2.kind === 'radial' || dx2.kind === 'diameter' ? '' : prow('Fixed reference', '<select data-dp="lockm"' + (dx2.lock ? '' : ' disabled') + '>' + dx2.refs.map((r, i) => '<option value="' + i + '"' + ((dx2.lock ? dx2.lock.m || 0 : 0) === i ? ' selected' : '') + '>' + (i + 1) + '. ' + refName(r) + '</option>').join('') + '</select>'))))
        + psec('Text', prow('Prefix', '<input type="text" data-dp="pre" value="' + esc(dx2.pre || '') + '">') + prow('Suffix', '<input type="text" data-dp="suf" value="' + esc(dx2.suf || '') + '">') + (gm && gm.segs && gm.segs.length > 1 ? '' : prow('Replace with text', '<input type="text" data-dp="txt" value="' + esc(dx2.txt || '') + '">'))) + '<p class="hintp">Drag the dimension line to move it. Dimensions belong to one view only: Ctrl+C, open another view, then Paste ▸ Aligned to Current View.</p>';
    } else if (S.tool === 'level') {
      h += '<div class="ptype"><div class="pico"><svg viewBox="0 0 24 24">' + ICONS.level + '</svg></div><div class="psel"><div class="pk">Level elevation</div><b>Placing</b></div></div>' + psec('Placing', prow('Next name', esc(doc.nextLevelName()), 'ro') + prow('Number of existing levels', doc.levels.length, 'ro')) + '<p class="hintp">Switch to Elevation, move the mouse to the required height and click. New levels are named Level 2, 3, 4… automatically. Select a level line to rename / change elevation; Delete to remove.</p>';
    } else if (S.tool === 'select' && S.lsel && doc.levels.some((l) => l.id === S.lsel)) {
      const l = doc.level(S.lsel);
      h += '<div class="ptype"><div class="pico"><svg viewBox="0 0 24 24">' + ICONS.level + '</svg></div><div class="psel"><div class="pk">Level elevation</div><b>' + esc(l.name) + '</b></div></div>' + psec('Identity', prow('Name', '<input type="text" data-lp="name" value="' + esc(l.name) + '">') + prow('Elevation (mm)', '<input type="number" data-lp="elev" step="50" value="' + l.elev + '">') + prow('Objects using this level', doc.levelUsed(l.id), 'ro') + prow('Building story', '<input type="checkbox" data-lp="story"' + (l.story !== false ? ' checked' : '') + '>') + prow('Notes', '<input type="text" data-lp="comments" value="' + esc(l.comments || '') + '">') + prow('Height to next level (mm)', (() => { const i = doc.levels.indexOf(l), n = doc.levels[i + 1]; return n ? n.elev - l.elev : '—'; })(), 'ro')) + levelTypeHtml(l) + '<p class="hintp">Walls that reference this level through Base Level / Top Level follow when the elevation changes. It can only be deleted when no wall uses it.</p>';
    } else if (S.tool === 'door' || S.tool === 'window') {
      const k = S.tool, d = S.odef[k], inp = (f, v) => '<input type="number" data-od="' + k + '.' + f + '" step="50" min="1" value="' + v + '">';
      h += etype(k === 'door' ? 'Door' : 'Window', k, 'Placing') + psec('Placing', tyRows(k, S.otype[k]) + prow('Threshold elevation (mm)', inp('sill', d.sill)) + prow('Hinge', (S.ohand || 1) < 0 ? 'Right side' : 'Left side', 'ro')) + '<p class="hintp">Hover over a wall: mark <b style="color:#6ee7a0">xanh</b> can be placed, <b style="color:#ff6b6b">red</b> not enough room. The door opens toward the side of the mouse. Space flips the hinge. After placing, select the door to edit its position and size.</p>';
    } else if (S.tool === 'face' || S.tool === 'dormer') {
      const nm = S.tool === 'dormer' ? 'Dormer' : S.fkind === 'vert' ? 'Vertical' : 'By Face';
      h += etype(nm, 'shaft', 'Pick host') + psec('Drawing', prow('Step', S.tool === 'dormer' ? 'Click a roof' : 'Click a floor / ceiling / roof', 'ro')) + '<p class="hintp">The opening cuts only the element you pick (not other floors). After picking, sketch the boundary with Line / Rectangle / Pick Walls, then Finish ✓.</p>';
    } else if (S.tool === 'wjoin') {
      h += etype('Wall Joins', 'join', S.wj ? 'Corner selected' : 'Select a corner') + '<p class="hintp">Click a spot where two wall ends meet. A small panel offers Butt, Miter, Square off, Previous/Next (which wall runs through) and Disallow Join.</p>';
    } else if (S.tool === 'joingeo' || S.tool === 'unjoingeo' || S.tool === 'jswitch') {
      const T3 = { joingeo: ['Join geometry', 'Click the first element (it keeps the shared volume), then the second element (it is cut). The two elements must overlap or touch. The lines inside the joint disappear in plan, elevation, section and 3D.'], unjoingeo: ['Unjoin', 'Click a joined element: if it is joined to one other element it is unjoined at once, if to several click the element to unjoin.'], jswitch: ['Switch join order', 'Click two joined elements to change which one has priority.'] }[S.tool];
      h += etype(T3[0], 'join', S.jp ? 'Selected ' + jname(S.jp) : 'Select element') + '<p class="hintp">' + T3[1] + '</p>';
    } else if (S.tool === 'cgrid' || S.tool === 'cmull') {
      h += etype('Curtain wall', 'curtain', S.tool === 'cgrid' ? 'Curtain grid' : 'Mullion') + '<p class="hintp">' + (S.tool === 'cgrid' ? 'Click on a curtain wall in Plan to add a mullion at that position.' : 'Click near a mullion to remove/restore it.') + ' Add horizontal grids in the curtain wall properties.</p>';
    } else if (S.tool === 'shaft') {
      h += etype('Shaft', 'shaft', 'Drawing') + psec('Drawing', prow('Bottom level', esc(doc.level(S.planLevel).name), 'ro')) + '<p class="hintp">Click 2 opposite corners of the shaft rectangle (or pick Circle, Polygon or Ellipse in the Draw panel); the shaft cuts the floor of the current level. Change the top level in properties to cut through several levels.</p>';
    } else if (S.tool === 'curtain') {
      h += etype('Curtain wall', 'curtain', 'Drawing') + psec('Drawing', prow('Level', esc(doc.level(S.planLevel).name), 'ro')) + '<p class="hintp">Click 2 points to draw a curtain wall (3000 high, 1500×1000 grid; edit in properties).</p>';
    } else if (S.tool === 'comp') {
      h += etype('Component', 'component', 'Placing') + psec('Placing', (S.cmp.kind === 'fam' ? prow('Family', esc(S.cmp.fam), 'ro') + prow('Type', '<select data-cmp="ftype">' + (doc.family(S.cmp.fam) ? doc.family(S.cmp.fam).types : []).map((t) => '<option value="' + esc(t.name) + '"' + (t.name === S.cmp.ftype ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</select>') : prow('Kind', '<select data-cmp="kind">' + Object.keys(MD.COMP_LIB).map((k) => '<option value="' + k + '"' + (S.cmp.kind === k ? ' selected' : '') + '>' + esc(MD.COMP_LIB[k].name) + '</option>').join('') + '</select>')) + prow('Rotate (degrees)', '<input type="number" data-cmp="rot" step="15" value="' + S.cmp.rot + '">') + prow('Level', esc(doc.level(S.planLevel).name), 'ro')) + '<p class="hintp">Click to place. You can change the size in properties after placing. Esc to finish.</p>';
    } else if (S.tool === 't3d') {
      h += etype('3D Text', 'text3d', 'Placing') + psec('Placing', prow('Text', '<input type="text" data-t3="text" value="' + esc(S.t3.text) + '">') + prow('Text height (mm)', '<input type="number" data-t3="size" step="50" value="' + S.t3.size + '">') + prow('Thickness (mm)', '<input type="number" data-t3="thick" step="10" value="' + S.t3.thick + '">')) + '<p class="hintp">Click to place 3D text (the click point is the start of the text line).</p>';
    } else if (S.tool === 'mline') {
      h += etype('Model Lines', 'mline', 'New Lines') + psec('Constraints', prow('Work Plane', 'Level : ' + esc(doc.level(S.planLevel).name), 'ro') + prow('Moves With Nearby Elements', '<input type="checkbox" disabled>')) + psec('Graphics', prow('Line Style', '<select id="mlStyleP">' + mlStyleOpts() + '</select>') + prow('Detail Line', '<input type="checkbox" disabled>'));
    } else if (S.tool === 'ref') {
      h += etype(S.tool === 'ref' ? 'Reference plane' : 'Model line', S.tool === 'ref' ? 'axis' : 'mline', 'Drawing') + psec('Drawing', prow('Level', esc(doc.level(S.planLevel).name), 'ro')) + '<p class="hintp">' + (S.tool === 'ref' ? 'Click 2 points to draw a reference line (used to align modeling).' : 'Click consecutive points to draw a model line (3D line). Esc to finish.') + '</p>';
    } else if (S.tool === 'array') {
      const A = S.arr, inp = (f, v, st) => '<input type="number" data-ar="' + f + '" step="' + (st || 10) + '" value="' + v + '">';
      h += etype('Array', 'copy', 'Multiple copy') + psec('Type', prow('Shape', '<select data-ar="mode"><option value="lin"' + (A.mode === 'lin' ? ' selected' : '') + '>Linear</option><option value="rad"' + (A.mode === 'rad' ? ' selected' : '') + '>Rotate about center</option></select>') + prow('Total count (including the original)', inp('n', A.n, 1)))
        + (A.mode === 'lin' ? psec('Step (mm)', prow('By X', inp('dx', A.dx)) + prow('By Y', inp('dy', A.dy))) : psec('Rotate', prow('Angle per step (degrees)', inp('ang', A.ang, 5)) + prow('Center X (mm)', inp('cx', A.cx)) + prow('Center Y (mm)', inp('cy', A.cy)))) + '<div class="vvrow" style="padding:8px"><button class="btn" data-arapply="1">Apply to the selected objects</button></div><p class="hintp">Select the wall or object first, then click Apply. For rotate, walls/doors are copied along.</p>';
    } else if (['mtype', 'trimm', 'splitg', 'measure', 'mirpick', 'mirdraw'].includes(S.tool)) {
      const HT2 = { mtype: 'Click the source object, then click the objects of the same kind to change to the same type (walls change group/type; doors, columns... copy type parameters). Positions stay the same.', trimm: 'Click the boundary wall once, then click several walls: each wall is trimmed or extended to the centerline of the boundary wall, keeping the side of the click point.', splitg: 'Click on a wall at the split point; the two wall ends pull back by half the gap on each side.', measure: 'Click two points (with snapping) to measure distance, ΔX, ΔY and angle.', mirpick: 'The selected walls are mirrored about the centerline of the wall you clicked.', mirdraw: 'The selected walls are mirrored about the line through the two points you clicked.' };
      h += etype('Modify', 'trim', { mtype: 'Match Type', trimm: 'Multiple trim', splitg: 'Split with gap', measure: 'Measure distance', mirpick: 'Mirror — pick axis', mirdraw: 'Mirror — draw axis' }[S.tool]) + (S.tool === 'splitg' ? psec('Split with gap', prow('Gap (mm)', '<input type="number" data-sgap="1" step="10" value="' + S.sgap + '">')) : '') + ((S.tool === 'mirpick' || S.tool === 'mirdraw') ? psec('Mirror', prow('Keep original (copy)', '<input type="checkbox" data-mircopy="1"' + (S.mirCopy !== false ? ' checked' : '') + '>')) : '') + '<p class="hintp">' + HT2[S.tool] + ' Esc to finish.</p>';
    } else if (S.tool === 'align' || S.tool === 'offset' || S.tool === 'split' || S.tool === 'trim') {
      const HT = { align: 'Click the reference line (wall face, wall centerline, grid, reference plane, floor edge, column edge/center), then click the line to move so that it coincides. The two lines must be parallel. Tab: switch to next line; Multiple align: keep the reference line.', offset: 'Click a wall (on the side where the copy should be created). Distance from the box below.', split: 'Click on a wall where it should be split into two walls (not inside a door).', trim: 'Click the first wall, then the second wall: both extend/trim to the centerline intersection (the end near the click moves).' };
      h += etype('Edit wall', 'trim', { align: 'Align', offset: 'Offset', split: 'Split wall', trim: 'Cut / join corner' }[S.tool]) + (S.tool === 'offset' ? psec('Offset', prow('Distance (mm)', '<input type="number" data-offd="1" step="10" value="' + S.offd + '">')) : '') + '<p class="hintp">' + HT[S.tool] + ' Esc to finish.</p>';
    } else if (NOTE_T[S.tool] || POLY_N[S.tool]) {
      const HINT = { ndline: 'Click 2 points to draw a detail line (a 2D line that exists only in this view).', ninsul: 'Click the start and end of the insulation run (batting symbol).', nregion: 'Click each corner of the filled region; click the first point (or Enter) to close.', ncloud: 'Click each corner of the revision cloud; click the first point (or Enter) to close.', nsym: 'Click to place the symbol.', ndcomp: 'Click to place the detail component.', nvref: 'Click to place the view reference.', nkey: 'Click to place the keynote.', nlegend: 'Click to place the room color legend (list of rooms with their color and area).', ntagmat: 'Hover over a wall, floor or column and click: the tag shows its material.', ntagroom: 'Hover over a room and click to place the room tag.', ntagarea: 'Hover over an area and click to place the area tag.', ntagmulti: 'Hover over any object and click: the tag shows Category: Name.', ntread: 'Click a stair to number its treads.', nspath: 'Click a stair to draw its up-direction path.', ntext: 'Click to place text, then edit the content in the properties panel.', ntag: 'Hover over a door, wall, column, floor, room... and click to place the tag (the leader is drawn automatically).', nelev: 'Click the point to annotate the elevation (taken from the floor surface below that point).', ncoord: 'Click the point to annotate the coordinates.', nslope: 'Click on a sloped roof / stair / ramp to annotate the slope.', nrad: 'Click the center, then a point on the circle.', ndia: 'Click the center, then a point on the circle.', nang: 'Click the corner vertex, then a point on the first edge, then the second edge.', narc: 'Click the center, arc start point, arc end point.' };
      h += etype('Annotate', 'textn', 'Placing') + psec('Placing', prow('Level', esc(doc.level(S.planLevel).name), 'ro')) + '<p class="hintp">' + HINT[S.tool] + ' Esc to finish.</p>';
    } else if (S.tool === 'ceilplace') {
      h += etype('Ceiling', 'ceiling', 'Automatic Ceiling') + psec('Placing', prow('Level', esc(doc.level(S.planLevel).name), 'ro') + prow('Type', esc((MD.CEIL_TYPES.find((t) => t.id === S.ceilDef.type) || {}).name || '') , 'ro') + prow('Height offset', S.ceilDef.off + ' mm', 'ro')) + '<p class="hintp">Hover inside a closed region between walls (a preview outline shows) and click to create the ceiling. Use Sketch Ceiling to draw the boundary yourself. Esc to finish.</p>';
    } else if (S.tool === 'room' || S.tool === 'area' || S.tool === 'sep') {
      h += etype(S.tool === 'room' ? 'Room' : S.tool === 'area' ? 'Area' : 'Room separation line', S.tool === 'room' ? 'room' : S.tool === 'area' ? 'area' : 'mline', 'Placing') + psec('Placing', prow('Level', esc(doc.level(S.planLevel).name), 'ro')) + '<p class="hintp">' + (S.tool === 'sep' ? 'Click 2 points to draw a room separation line (use when a room has no closed walls around it).' : 'Hover inside a closed region between walls (a preview outline shows) and click to create. ' + (S.tool === 'room' ? 'Rooms are inset from the wall edge and update automatically when walls change.' : 'Area is measured to the wall centerline.')) + '</p>';
    } else if (S.tool === 'railing') {
      const rd = S.rdef, inp = (f, v) => '<input type="number" data-rd="' + f + '" step="10" min="1" value="' + v + '">';
      h += etype('Railing', 'railing', 'Drawing') + psec('Drawing', prow('Level', esc(doc.level(S.planLevel).name), 'ro') + prow('Height (mm)', inp('h', rd.h)) + prow('Thickness (mm)', inp('t', rd.t))) + '<p class="hintp">Click each point to join consecutive railing segments; Esc to finish.</p>';
    } else if (S.tool === 'stair') {
      const sd = S.sdef, inp = (f, v) => '<input type="number" data-sd="' + f + '" step="10" min="1" value="' + v + '">';
      h += etype('Stairs', 'stair', 'Drawing') + psec('Drawing', prow('Base level', esc(doc.level(S.planLevel).name), 'ro') + prow('Type', '<select data-sd="form">' + [['straight', 'Straight'], ['L', 'L-shape'], ['U', 'U-shape'], ['ramp', 'Ramp']].map(([v, l]) => '<option value="' + v + '"' + (sd.form === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>') + prow('Turn toward', '<select data-sd="flip"><option value="0"' + (sd.flip ? '' : ' selected') + '>Left side</option><option value="1"' + (sd.flip ? ' selected' : '') + '>Right side</option></select>') + prow('Stair run width (mm)', inp('w', sd.w)) + prow('Riser height (mm)', inp('riser', sd.riser)) + prow('Clear height (mm)', inp('h', sd.h))) + '<p class="hintp">Click the stair foot point, then the end point of the run (upward direction). After placing, select the stair to link it to the top level.</p>';
    } else if (S.tool === 'column') {
      const c = S.cdef, inp = (f, v, dis) => '<input type="number" data-cd="' + f + '" step="50" min="1" value="' + v + '"' + (dis ? ' disabled' : '') + '>';
      h += etype('Column', 'column', 'Placing') + psec('Placing', tyRows('column', S.ctype) + prow('Height (mm)', inp('h', c.h))) + '<p class="hintp">Click to place a column at the snap point. The column is placed on the level of the plan being viewed (or Level 1 when placed from 3D).</p>';
    } else if (S.tool === 'rooffp' && S.rf) {
      h += S.rf && S.rf.open ? rfOpenProps() : rfProps();
    } else if (S.tool === 'floor') {
      h += etype({ ceiling: 'Ceiling', roof: 'Roof', topo: 'Toposolid', mass: 'Mass', prop: 'Property Line' }[S.fsub] || 'Floor', S.fsub === 'ceiling' ? 'ceiling' : S.fsub === 'roof' ? 'roof' : 'floor', 'Drawing') + psec('Drawing', prow('Shape', { rect: 'Rectangle', poly: 'Line', polygon: 'Polygon', circle: 'Circle', arc: 'Arc' }[S.fshape] || 'Line', 'ro') + prow('Level', esc(doc.level(S.planLevel).name), 'ro') + tyRows('floor', S.ftype) + prow('Floor face offset (mm)', '<input type="number" data-fd="off" step="10" value="' + S.fdef.off + '">')) + '<p class="hintp">The floor sits below the level (floor top = level elevation + offset). You can select walls forming a closed loop and click <b>From walls</b> on the Modify tab.</p>';
    } else if (S.tool === 'select' && S.esel && S.esel[0] === 'P' && doc.partOf(S.esel)) {
      const Pt = doc.partOf(S.esel), wP = doc.wall(Pt.wid), gP = doc.group(wP.grp), nP = doc.wallParts(wP).length;
      h += etype('Part', 'wall', 'Part ' + S.esel.slice(1)) + psec('Identity Data', prow('Part of', 'Wall ' + wP.id + ' (' + esc(gP.name) + ')', 'ro') + prow('Layer', (Pt.i + 1) + ' · ' + esc(MD.LAYER_FN[Pt.fn] || Pt.fn), 'ro') + prow('Parts in this wall', nP, 'ro'))
        + psec('Materials and Finishes', prow('Material', '<button class="matb" data-pmat="' + S.esel + '"><span class="msw" style="background:' + doc.matShade(Pt.mat) + '"></span>' + esc(Pt.mat) + '<span class="mdots">…</span></button>'))
        + psec('Dimensions', prow('Length', fmtM(Pt.len), 'ro') + prow('Thickness (mm)', f2(Pt.thick), 'ro') + prow('Area', f2(Pt.area / 1e6) + ' m²', 'ro') + prow('Volume', f2(Pt.vol / 1e9) + ' m³', 'ro'))
        + psec('Parts', '<tr><td colspan="2"><button class="pbtn" data-pact="revert" data-pw="' + wP.id + '">Revert Original</button></td></tr>');
    } else if (S.tool === 'select' && S.esel && elemOf(S.esel)) {
      const k = S.esel[0], E = elemOf(S.esel), lvl = doc.levels.map((l) => [l.id, l.name + ' (' + l.elev + ' mm)']), ps = (f, opts, val) => '<select data-ep="' + f + '">' + opts.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
      const pn = (f, v, step) => '<input type="number" data-ep="' + f + '" step="' + (step || 10) + '" value="' + (Math.round(v * 100) / 100) + '">', pt = (f, v) => '<input type="text" data-ep="' + f + '" value="' + esc(v) + '">', pc = (f, v) => '<input type="color" data-ep="' + f + '" value="' + v + '">';
      if (k === 's') {
        h += etype('Section', 'elev', E.name) + psec('Identity', prow('View name', pt('name', E.name))) + psec('Extents', prow('Length (mm)', f2(MD.dist(E.a, E.b)), 'ro') + prow('View depth (mm)', pn('depth', E.depth, 500)) + prow('View direction', ps('flip', [[0, 'Looking toward the left of the cut line'], [1, 'Looking toward the right of the cut line']], E.flip ? 1 : 0))) + '<div class="vvrow" style="padding:8px"><button class="btn" data-secopen="' + E.id + '">Open section view</button></div>';
      } else if (k === 'u') {
        h += etype(E.kind === 'img' ? 'Image' : 'Link CAD', E.kind === 'img' ? 'image' : 'mline', E.name) + psec('Constraints', prow('Name', pt('name', E.name)) + prow('Level', ps('base', lvl, E.base)) + prow('Origin X (mm)', pn('px', E.p[0], 1)) + prow('Origin Y (mm)', pn('py', E.p[1], 1)))
          + psec('Display', (E.kind === 'img' ? prow('Width (mm)', pn('w', E.w, 100)) + prow('Cao (mm)', pn('h', E.h, 100)) : prow('Number of lines', String(E.lines.length), 'ro')) + prow('Transparency (0-1)', pn('opacity', E.opacity, 0.05))) + '<p class="hintp">' + (E.kind === 'img' ? 'Adjust Width/Height to match the drawing scale (for example measure a known dimension).' : 'DXF is read in mm; offset with Origin X/Y.') + '</p>';
      } else if (k === 'g') {
        h += etype('Shaft', 'shaft', E.name) + psec('Constraints', prow('Name', pt('name', E.name)) + prow('Bottom level', ps('base', lvl, E.base)) + prow('Base offset (mm)', pn('baseOff', E.baseOff || 0)) + prow('Top level', ps('top', lvl, E.top)) + prow('Top offset (mm)', pn('topOff', E.topOff || 0)) + prow('Area (m²)', f2(Math.abs(MD.shoelace(E.pts)) / 1e6), 'ro')) + '<p class="hintp">The shaft is a box opening: it cuts the floors, roofs and walls inside its height (bottom level + offset to top level + offset). Select it to see the box.</p>';
      } else if (k === 'v') {
        h += etype('Curtain wall', 'curtain', 'Curtain wall ' + E.id) + psec('Constraints', prow('Level', ps('base', lvl, E.base)) + prow('Height offset (mm)', pn('baseOff', E.baseOff)) + prow('Cao (mm)', pn('h', E.h, 100)) + prow('Length (mm)', f2(MD.dist(E.a, E.b)), 'ro'))
          + psec('Grid & mullions', prow('Horizontal spacing (mm)', pn('spU', E.spU, 50)) + prow('Vertical spacing (mm)', pn('spV', E.spV, 50)) + prow('Number of mullions', String(doc.curtainGrid(E).us.length - (E.rm || []).length), 'ro') + prow('Add horizontal grid (mm)', '<input type="number" data-cgv="1" step="100" placeholder="elevation from base">') + prow('Grid', '<button class="btn" data-cgreset="1">Reset grid</button>', 'ro') + prow('With mullions', ps('mull', [[1, 'Yes'], [0, 'None']], E.mull ? 1 : 0)) + prow('Mullion width (mm)', pn('mw', E.mw, 5)) + prow('Mullion depth (mm)', pn('md', E.md, 10)))
          + psec('Material', prow('Glass color', pc('color', E.color)) + prow('Transparency (0-1)', pn('glaze', E.glaze, 0.05)) + prow('Mullion color', pc('mcolor', E.mcolor)) + prow('Mark', pt('mark', E.mark)));
      } else if (k === 'k' && E.kind === 'fam') {
        h += famCompProps(E, { pn, ps, pt, lvl });
      } else if (k === 'k') {
        const L = MD.COMP_LIB[E.kind] || { name: E.kind };
        h += etype('Component', 'component', L.name + ' ' + E.id) + psec('Constraints', prow('Level', ps('base', lvl, E.base)) + prow('Height offset (mm)', pn('baseOff', E.baseOff)) + prow('Rotate (degrees)', pn('rot', E.rot, 15)) + prow('Position X (mm)', pn('px', E.p[0], 1)) + prow('Position Y (mm)', pn('py', E.p[1], 1)))
          + psec('Dimension', prow('Width (mm)', pn('w', E.w, 50)) + prow('Depth (mm)', pn('d', E.d, 50)) + prow('Cao (mm)', pn('h', E.h, 50))) + psec('Identity', prow('Kind', esc(L.name), 'ro') + prow('Color', pc('color', E.color)) + prow('Mark', pt('mark', E.mark)));
      } else if (k === 'l') {
        h += etype('Model line', 'mline', 'Line ' + E.id) + psec('Information', prow('Level', ps('base', lvl, E.base)) + prow('Offset elevation (mm)', pn('off', E.off, 50)) + prow('Length (mm)', f2(MD.dist(E.a, E.b)), 'ro') + prow('Line Style', esc(E.style || '<Lines>'), 'ro') + prow('Color', pc('color', E.color)));
      } else if (k === 'p') {
        h += etype('Reference plane', 'axis', E.name) + psec('Information', prow('Name', pt('name', E.name)) + prow('Length (mm)', f2(MD.dist(E.a, E.b)), 'ro'));
      } else if (k === 'x') {
        h += etype('3D Text', 'text3d', E.text) + psec('Content', prow('Text', pt('text', E.text)) + prow('Text height (mm)', pn('size', E.size, 50)) + prow('Thickness (mm)', pn('thick', E.thick, 10)) + prow('Color', pc('color', E.color))) + psec('Position', prow('Level', ps('base', lvl, E.base)) + prow('Height offset (mm)', pn('baseOff', E.baseOff)) + prow('Rotate (degrees)', pn('rot', E.rot, 15)) + prow('X (mm)', pn('px', E.p[0], 1)) + prow('Y (mm)', pn('py', E.p[1], 1)));
      } else if (k === 'n') {
        const NAMES = { text: 'Text', tag: 'Tag', elev: 'Point elevation', coord: 'Point coordinates', slope: 'Spot slope', rad: 'Radius', dia: 'Diameter', ang: 'Angle', arc: 'Arc length', dline: 'Detail line', insul: 'Insulation', region: 'Filled region', cloud: 'Revision cloud', dcomp: 'Detail component', symbol: 'Symbol', vref: 'View reference', keynote: 'Keynote', spath: 'Stair path', tread: 'Tread numbers', legend: 'Color fill legend' };
        h += etype(NAMES[E.kind], E.kind === 'text' ? 'textn' : E.kind === 'tag' ? 'tag' : 'dim', NAMES[E.kind] + ' ' + E.id) + psec('Content', (['text', 'keynote', 'vref', 'legend'].includes(E.kind) ? prow('Text', '<input type="text" data-ep="text" value="' + esc(E.text) + '">') : E.kind === 'tag' ? prow('Attach to', E.target, 'ro') + prow('Custom text', '<input type="text" data-ep="text" placeholder="(automatic)" value="' + esc(E.text) + '">') : prow('Value (calculated)', esc(doc.noteText(E)), 'ro')) + prow('Level', ps('base', lvl, E.base))) + (E.kind === 'cloud' && window.__bimRevList ? psec('Identity Data', prow('Revision', '<select data-ep="rev">' + window.__bimRevList().map((r) => '<option value="' + r.id + '"' + (r.id === E.rev ? ' selected' : '') + '>' + esc(r.label + ' - ' + r.desc) + '</option>').join('') + '</select>')) : '') + (E.kind === 'dline' ? psec('Graphics', prow('Line Style', '<select data-ep="ls"><option value="">&lt;default&gt;</option>' + ((doc.mng && doc.mng.lineStyles) || []).map((q) => '<option' + (q.name === E.ls ? ' selected' : '') + '>' + esc(q.name) + '</option>').join('') + '</select>')) : '');
      } else if (k === 'q') {
        h += etype('Room separation line', 'mline', 'Split ' + E.id) + psec('Information', prow('Level', esc(doc.level(E.base).name), 'ro') + prow('Length (mm)', f2(MD.dist(E.a, E.b)), 'ro')) + '<p class="hintp">This line divides space when rooms are detected automatically. Press Delete to remove.</p>';
      } else if (k === 'm') {
        h += etype('Room', 'room', E.name + ' ' + E.num) + psec('Identity', prow('Name', pt('name', E.name)) + prow('Number', pt('num', E.num)) + prow('Function', pt('fn', E.fn)) + prow('Part', pt('dept', E.dept)) + prow('Finish', pt('finish', E.finish)) + prow('Mark', pt('mark', E.mark)) + prow('Color', pc('color', E.color)))
          + psec('Constraints', prow('Level', ps('base', lvl, E.base)) + prow('Limit height (mm)', pn('h', E.h, 50)) + prow('Show tags', '<input type="checkbox" data-ep="tag"' + (E.tag ? ' checked' : '') + '>'))
          + psec('Dimensions (calculated)', prow('Area', f2(doc.polyArea(E.pts) / 1e6) + ' m²', 'ro') + prow('Perimeter', fmtM(doc.polyPerim(E.pts)), 'ro') + prow('Volume', f2(doc.polyArea(E.pts) * E.h / 1e9) + ' m³', 'ro') + prow('Update from walls', E.seed ? 'Yes' : 'None (freehand)', 'ro'));
      } else if (k === 'a') {
        h += etype('Area', 'area', (E.name || 'Area') + ' ' + E.id) + psec('Identity', prow('Name', pt('name', E.name)) + prow('Diagram', ps('scheme', [['Gross area', 'Gross area (Gross)'], ['Usable area', 'Usable area (Net)'], ['Leased area', 'Rentable area']], E.scheme)) + prow('Mark', pt('mark', E.mark)))
          + psec('Constraints', prow('Level', ps('base', lvl, E.base)) + prow('Show tags', '<input type="checkbox" data-ep="tag"' + (E.tag ? ' checked' : '') + '>')) + psec('Dimensions (calculated)', prow('Area', f2(doc.polyArea(E.pts) / 1e6) + ' m²', 'ro') + prow('Perimeter', fmtM(doc.polyPerim(E.pts)), 'ro'));
      } else if (k === 'r') {
        h += etype('Railing', 'railing', 'Railing ' + E.id) + psec('Constraints', prow('Base level', ps('base', lvl, E.base)) + prow('Base offset (mm)', pn('baseOff', E.baseOff)))
          + psec('Dimension', prow('Height (mm)', pn('h', E.h, 50)) + prow('Thickness (mm)', pn('t', E.t, 5)) + prow('Length (mm)', f2(MD.dist(E.a, E.b)), 'ro')) + psec('Identity', prow('Color', pc('color', E.color)) + prow('Mark', pt('mark', E.mark)));
      } else if (k === 't') {
        const g = doc.stairGeom(E);
        h += etype(E.form === 'ramp' ? 'Ramp' : 'Stairs', 'stair', (E.form === 'ramp' ? 'Ramp ' : 'Stairs ') + E.id) + psec('Type', prow('Stair type', ps('form', [['straight', 'Straight'], ['L', 'L-shape'], ['U', 'U-shape'], ['ramp', 'Ramp']], E.form || 'straight')) + prow('Turn toward', ps('flip', [[0, 'Left side'], [1, 'Right side']], E.flip ? 1 : 0))) + psec('Constraints', prow('Base level', ps('base', lvl, E.base)) + prow('Base offset (mm)', pn('baseOff', E.baseOff)) + prow('Top level', ps('top', [['unc', 'Not joined (clear height)']].concat(lvl), E.top)) + prow('Clear height (mm)', '<input type="number" data-ep="h" step="50" value="' + E.h + '"' + (E.top !== 'unc' ? ' disabled' : '') + '>'))
          + psec('Dimension', prow('Stair run width (mm)', pn('w', E.w, 50)) + prow('Target riser height (mm)', pn('riser', E.riser, 5)) + prow('Number of treads (calculated)', g.n, 'ro') + prow('Actual riser height (mm)', f2(g.riser), 'ro') + prow('Tread width (mm)', f2(g.tread), 'ro') + prow('Run length (mm)', f2(g.L), 'ro') + prow('Total height (mm)', f2(doc.stairRise(E)), 'ro')) + psec('Identity', prow('Color', pc('color', E.color)) + prow('Mark', pt('mark', E.mark)));
      } else if (k === 'f') {
        if (E.sub === 'roof') h += roofRevitProps(E, { pn, ps, pt, pc, lvl }); else h += (E.sub === 'roof' && E.form === 'fp' ? rfFpInfo(E) : E.sub === 'roof' ? psec('Roof shape', prow('Roof type', ps('form', [['flat', 'Flat'], ['shed', 'Shed (single slope)'], ['gable', 'Gable (A-shape)'], ['hip', 'Four-slope (hip)']], E.form || 'flat')) + prow('Slope (degrees)', pn('slope', E.slope || 0, 1)) + prow('Slope direction (degrees, 0 = +X)', pn('dir', E.dir || 0, 15))) : '') + etype(E.sub === 'ceiling' ? 'Ceiling' : E.sub === 'roof' ? 'Roof' : 'Floor', E.sub === 'ceiling' ? 'ceiling' : E.sub === 'roof' ? 'roof' : 'floor', (E.sub === 'ceiling' ? 'Ceiling ' : E.sub === 'roof' ? 'Roof ' : 'Floor ') + E.id) + psec('Constraints', prow('Level', ps('base', lvl, E.base)) + prow('Floor face offset (mm)', pn('off', E.off))) + (E.sub === 'ceiling' ? psec('Ceiling type', prow('Type', ps('cty', MD.CEIL_TYPES.map((t) => [t.id, t.name]), E.cty || 'plain'))) : tyElem('floor', E)) + psec('Dimension', prow('Thickness (mm) — by Type', E.thick, 'ro') + prow('Area', f2(doc.floorArea(E) / 1e6) + ' m²', 'ro') + prow('Number of vertices', E.pts.length, 'ro')) + psec('Identity', prow('Color', pc('color', E.color)) + prow('Mark', pt('mark', E.mark)));
      } else if (k === 'c') {
        h += etype('Column', 'column', 'Column ' + E.id) + psec('Constraints', prow('Base level', ps('base', lvl, E.base)) + prow('Base offset (mm)', pn('baseOff', E.baseOff)) + prow('Top level', ps('top', [['unc', 'Not joined (clear height)']].concat(lvl), E.top)) + prow('Clear height (mm)', '<input type="number" data-ep="h" step="50" value="' + E.h + '"' + (E.top !== 'unc' ? ' disabled' : '') + '>') + prow('Top offset (mm)', '<input type="number" data-ep="topOff" step="10" value="' + E.topOff + '"' + (E.top === 'unc' ? ' disabled' : '') + '>'))
          + psec('Dimension', prow('Shape — by Type', E.shape === 'round' ? 'Round' : 'Rectangle', 'ro') + prow(E.shape === 'round' ? 'Diameter (mm)' : 'Width (mm)', E.w, 'ro') + prow('Depth (mm)', E.d, 'ro') + prow('Rotate (degrees)', pn('rot', E.rot, 5)) + prow('Position X (mm)', pn('px', E.p[0], 1)) + prow('Position Y (mm)', pn('py', E.p[1], 1))) + psec('Identity', prow('Color', pc('color', E.color)) + prow('Mark', pt('mark', E.mark)));
      } else {
        const FO = E.fam && doc.family(E.fam), dor = E.kind === 'door', ow = doc.wall(E.wall), og = doc.openingGeom(E), lvn = (doc.level(ow && ow.base !== undefined ? ow.base : S.planLevel) || {}).name || '', m2 = (v) => f2(v / 1e6);
        /* nhóm và tên tham số theo Revit: Constraints / Construction / Materials and Finishes / Dimensions / Identity Data / Phasing / IFC Parameters */
        h += etype(dor ? 'Door' : 'Window', E.kind, (dor ? 'Door ' : 'Window ') + E.id) + psec('Constraints', prow('Level', esc(lvn), 'ro') + prow('Sill Height', FO ? E.sill : pn('sill', E.sill, 50), FO ? 'ro' : '') + prow('Host wall', 'Wall ' + E.wall, 'ro') + prow('Position along wall (mm)', pn('t', E.t, 10)))
          + (dor ? psec('Construction', prow('Swing Angle', '90.00°', 'ro') + prow('Hinge', ps('hand', [[1, 'Left side'], [-1, 'Right side']], E.hand)) + prow('Opens toward', ps('swing', [[1, 'Left side of wall'], [-1, 'Right side of wall']], E.swing))) : '')
          + (FO ? famOpenProps(E, { pn, ps, pt }) : tyElem(E.kind, E)
            + psec('Materials and Finishes', prow('Frame Material', '<input type="color" data-ep="color" value="' + (E.color || (dor ? '#8a6a4a' : '#8fb8d8')) + '">') + prow('Framing type', pt('frame', E.frame)) + (dor ? prow('Fire-rated', pt('fire', E.fire)) : prow('Glass transparency (0.05–1)', '<input type="number" data-ep="glaze" step="0.05" min="0.05" max="1" value="' + (E.glaze === undefined ? 0.5 : E.glaze) + '">')))
            + psec('Dimensions', prow('Rough Width', E.w, 'ro') + prow('Rough Height', E.h, 'ro') + prow('Area', m2(E.w * E.h) + ' m²', 'ro') + prow('Head Height', og ? Math.round(og.z1) : '', 'ro') + prow('Absolute threshold elevation (mm)', og ? Math.round(og.z0) : '', 'ro') + prow('Host wall thickness', ow ? doc.group(ow.grp).thickMm + ' mm' : '', 'ro')))
          + psec('Identity Data', prow('Comments', pt('comments', E.comments)) + prow('Mark', pt('mark', E.mark)))
          + psec('Phasing', prow('Phase Created', ps('phase', [['new', 'New construction'], ['exist', 'Existing']], E.phase || 'new')) + prow('Phase Demolished', ps('phaseDem', [['none', 'None'], ['new', 'New construction'], ['exist', 'Existing']], E.phaseDem || 'none')));
      }
      if (k === 'f' && E.sub === 'topo' && window.__bimCtx.topoProps) { const P = window.__bimCtx.topoProps(E); h += psec('Dimensions', prow('Slope', P.slope, 'ro') + prow('Perimeter', P.perimeter, 'ro') + prow('Area', P.area, 'ro') + prow('Volume', P.volume, 'ro') + prow('Excavation Volume', P.excavation, 'ro') + prow('Elevation at Top', P.top, 'ro') + prow('Elevation at Bottom', P.bottom, 'ro') + prow('Thickness', P.thickness, 'ro') + prow('Shape points', P.pts, 'ro') + prow('Sub-divisions', P.subs, 'ro')); }
      if (k === 'f' && E.graded) { const src = doc.floor(E.src), ar = Math.abs(E.pts.reduce((t, q, i) => { const r = E.pts[(i + 1) % E.pts.length]; return t + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2 / 1e6, d = src ? (src.off - E.off) / 1000 : 0, vol = ar * d; h += psec('Graded Region (cut / fill)', prow('Source toposolid', src ? 'Toposolid ' + src.id : '(deleted)', 'ro') + prow('Area', f2(ar) + ' m²', 'ro') + prow('Cut (m³)', f2(Math.max(0, vol)), 'ro') + prow('Fill (m³)', f2(Math.max(0, -vol)), 'ro') + prow('Net cut / fill (m³)', f2(vol), 'ro')); }
      const isRoofE = k === 'f' && E.sub === 'roof'; if ('cf'.includes(k) && !isRoofE) h += joinSec(S.esel);
      if ('ofctrmkv'.includes(k)) h += ifcSec([S.esel]);
      if (!'strmaqnklpxgvu'.includes(k) && !isRoofE) h += extraSecs(E, k);
    } else if (S.tool === 'grid') {
      h += gtype('Grid (being placed)') + psec('Identity', prow('Next name', esc(doc.nextGridName()), 'ro') + prow('Number of grids placed', doc.grids.length, 'ro')) + '<p class="hintp">Names auto-increment 1, 2, 3… or A, B, C… After placing, select a grid to rename it or drag its start / end points.</p>';
    } else if (gx) {
      const pts = doc.gridPoints(gx), len = pts.reduce((a, q, i) => (i ? a + MD.dist(pts[i - 1], q) : 0), 0), ni = (k, v) => '<input type="number" data-gp="' + k + '" step="1" value="' + (Math.round(v * 100) / 100) + '">';
      h += gtype(esc(gx.name)) + psec('Identity', prow('Name', '<input type="text" data-gp="name" value="' + esc(gx.name) + '">') + prow('Bubble at start', '<input type="checkbox" data-gp="bubA"' + (gx.bub[0] ? ' checked' : '') + '>') + prow('Bubble at end', '<input type="checkbox" data-gp="bubB"' + (gx.bub[1] ? ' checked' : '') + '>'))
        + psec('Dimension', prow('Shape', gx.kind === 'arc' ? 'Arc' : 'Straight line', 'ro') + prow('Length', fmtM(len), 'ro') + prow('Start point X (mm)', ni('sx', gx.a[0])) + prow('Start point Y (mm)', ni('sy', gx.a[1])) + prow('End point X (mm)', ni('ex', gx.b[0])) + prow('End point Y (mm)', ni('ey', gx.b[1])));
    } else if (S.tool === 'wall') {
      h += wallPlaceProps(doc.group(S.cur));
    } else if (S.sel.length) {
      const ws = S.sel.map((id) => doc.wall(id)), st = doc.stats(S.sel), gs = Array.from(new Set(ws.map((w) => w.grp))), one = ws.length === 1 ? ws[0] : null, g = gs.length === 1 ? doc.group(gs[0]) : null;
      const cm = (f) => { const v = ws.map(f); return v.every((x) => x === v[0]) ? v[0] : undefined; }; // giá trị chung, nhiều giá trị khác nhau → undefined
      const sel = (k, opts, val) => '<select data-p="' + k + '">' + (val === undefined ? '<option value="" selected>*' + mvT() + '*</option>' : '') + opts.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
      const num = (k, val, dis, step) => '<input type="number" data-p="' + k + '" step="' + (step || 10) + '"' + (dis ? ' disabled' : '') + (val === undefined ? ' placeholder="*' + mvT() + '*"' : ' value="' + (Math.round(val * 100) / 100) + '"') + '>';
      const txt = (k, val) => '<input type="text" data-p="' + k + '"' + (val === undefined ? ' placeholder="*' + mvT() + '*"' : ' value="' + esc(val) + '"') + '>';
      const chk = (k, val) => '<input type="checkbox" data-p="' + k + '"' + (val ? ' checked' : '') + '>';
      const lv = doc.levels.map((l) => [l.id, l.name + ' (' + l.elev + ' mm)']), top = cm((w) => w.top), anyUnc = ws.some((w) => w.top === 'unc'), anyLvl = ws.some((w) => w.top !== 'unc');
      const hOf = (w) => (w.h > 0 ? w.h : doc.group(w.grp).heightMm);
      const dimr = (l, v) => '<tr class="dimr"><td class="pl">' + l + '</td><td class="pv ro">' + v + '</td></tr>', dchk = (on) => '<input type="checkbox" disabled' + (on ? ' checked' : '') + '>';
      const gOpts = doc.groups.map((x) => '<option value="' + x.id + '"' + (g && x.id === g.id ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('');
      h += '<div class="ptype"><div class="pico"><svg viewBox="0 0 24 24">' + ICONS.wall + '</svg></div><div class="psel"><div class="pk">Basic Wall</div><select id="selGrp">' + (g ? '' : '<option value="" selected>*' + mvT() + '* (choose to merge)</option>') + gOpts + '</select></div></div>'
        + '<div class="pnew"><span>Walls (' + S.sel.length + ')</span>' + (g ? '<button class="btn" id="editType" data-gid="' + g.id + '" title="Edit wall type: layers, materials, thickness">Edit Type</button>' : '') + '</div>';
      const aT = cm((w) => !!w.attTop), aB = cm((w) => !!w.attBase);
      h += psec('Constraints', prow('Location Line', sel('loc', Object.keys(MD.LOC).map((k) => [k, MD.LOC[k]]), cm((w) => w.loc)))
        + prow('Base Constraint', sel('base', lv, cm((w) => w.base))) + prow('Base Offset', num('baseOff', cm((w) => w.baseOff)))
        + dimr('Base is Attached', dchk(aB)) + dimr('Base Extension Distance', '0.0')
        + prow('Top Constraint', sel('top', [['unc', 'Unconnected']].concat(lv.map((x) => [x[0], 'Up to level: ' + x[1].replace(/ \(.*$/, '')])), top))
        + (anyUnc ? prow('Unconnected Height', num('h', cm(hOf), false, 50)) : dimr('Unconnected Height', f2(cm((w) => doc.wallH(w)) || 0)))
        + (anyLvl ? prow('Top Offset', num('topOff', cm((w) => w.topOff))) : dimr('Top Offset', '0.0'))
        + dimr('Top is Attached', dchk(aT)) + dimr('Top Extension Distance', '0.0')
        + prow('Room Bounding', chk('room', cm((w) => w.room))) + dimr('Related to Mass', dchk(false)));
      h += psec('Cross-Section Definition', prow('Cross-Section', 'Vertical'));
      h += psec('Structural', prow('Structural', chk('struct', cm((w) => w.struct))) + dimr('Structural Usage', ws.every((w) => w.struct) ? 'Bearing' : ws.some((w) => w.struct) ? '*' + mvT() + '*' : 'Non-bearing'));
      h += psec('Dimensions', dimr('Length', f2(st.lengthMm)) + dimr('Area', f2(st.areaM2) + ' m²') + dimr('Volume', f2(st.volM3) + ' m³'));
      h += psec('Identity Data', prow('Image', '') + prow('Comments', txt('comments', cm((w) => w.comments))) + prow('Mark', txt('mark', cm((w) => w.mark))));
      h += psec('Phasing', prow('Phase Created', sel('phase', doc.mng.phases.map((q) => [q.id, q.name]).reverse(), cm((w) => w.phase))) + prow('Phase Demolished', sel('phaseDem', [['none', 'None']].concat(doc.mng.phases.map((q) => [q.id, q.name]).reverse()), cm((w) => w.phaseDem))));
      h += ifcSec(S.sel.map((i) => 'w' + i));
    } else {
      const st = doc.stats(), plan = S.view === 'plan', vk = vkey(), vp = doc.viewProp(vk), lvN = doc.level(S.planLevel).name;
      const vsel = (k, opts, val) => '<select data-vp="' + k + '">' + opts.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
      const vchk = (k, val) => '<input type="checkbox" data-vp="' + k + '"' + (val ? ' checked' : '') + '>';
      pvMode = true; try { if (S.view === '3d') h += props3d(); else h += propsView(); } finally { pvMode = false; }
    }
    props.innerHTML = h;
  }
  /* ---------- Trình duyệt dự án: 7 mục (Views, Legends, Schedules, Sheets, Families, Groups, Links) ---------- */
  const BT = [
    ['views', 'View direction (Views)', '<rect x="4" y="4" width="16" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="8" y="8" width="8" height="8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 1.5"/>'],
    ['legends', 'Legends', '<rect x="4" y="4" width="16" height="16" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 9h16M4 14h16M10 4v16" stroke="currentColor" stroke-width="1.3" fill="none"/>'],
    ['schedules', 'Schedules', '<rect x="3" y="5" width="18" height="14" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 10h18M3 14.5h18M9 5v14M15 5v14" stroke="currentColor" stroke-width="1.2" fill="none"/>'],
    ['sheets', 'Sheets', '<path d="M6 3h9l4 4v14H6z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M15 3v4h4M9 12h7M9 16h7" stroke="currentColor" stroke-width="1.3" fill="none"/>'],
    ['families', 'Families', '<rect x="4" y="4" width="16" height="16" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 10h10V4M14 10v10" stroke="currentColor" stroke-width="1.4" fill="none"/>'],
    ['groups', 'Groups', '<rect x="9" y="3" width="11" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="4" y="9" width="11" height="12" rx="1.5" fill="#1a2030" stroke="currentColor" stroke-width="1.5"/>'],
    ['links', 'Links', '<path d="M10 14l4-4M8.5 11.5l-2 2a3.2 3.2 0 004.5 4.5l2-2M15.5 12.5l2-2A3.2 3.2 0 0013 6l-2 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'],
  ];
  S.bTab = 'views'; S.bq = ''; S.bOpen = {};
  const nd = (k, label, ch, o) => Object.assign({ k, label, ch: ch || [] }, o || {});
  function browserTree(tab) {
    const empty = (k, l) => nd(k, l, [], { dim: 1 });
    if (tab === 'views') {
      const plans = doc.levels.filter((l) => l.fp !== false).sort((x, y) => x.elev - y.elev).map((l) => nd('pl' + l.id, esc(l.name), [], { leaf: 1, on: S.view === 'plan' && S.planLevel === l.id && !S.cpv, attr: 'data-v="plan" data-lv="' + l.id + '" data-cp="0"', txt: l.name })); /* mỗi Level có đúng một mặt bằng */
      const elev = ['front', 'right', 'back', 'left'].map((v) => nd('e' + v, VIEWS[v], [], { leaf: 1, on: S.view === v, attr: 'data-v="' + v + '"', txt: VIEWS[v] }));
      const lvs = doc.levels.slice().sort((x, y) => x.elev - y.elev), per = (pre, suf) => lvs.map((l) => empty(pre + l.id, esc(l.name) + ' - ' + suf)); /* mục chưa có view thật: làm mờ */
      const grp = (k, label, kids) => nd(k, label, kids, { dim: 1 });
      const sections = doc.sections.length ? [nd('sc', 'Sections (Working Section)', doc.sections.map((s) => nd('sc' + s.id, esc(s.name), [], { leaf: 1, on: S.view === 'sec:' + s.id, attr: 'data-v="sec:' + s.id + '"', txt: s.name })), { open: 1 })] : [];
      const disc = (k, label, subs) => nd(k, label, subs.map((x) => grp(k + x[0], x[1], per(k + x[0] + '_', x[2]))), { dim: 1 });
      return [nd('vroot', 'Views (Discipline)', [
        nd('arch', 'Architectural', [nd('fp', 'Floor Plans (Architectural Plan)', plans, { open: 1 }), grp('fps', 'Floor Plans (Site Plan)', [empty('site', 'Site')]), nd('cp', 'Ceiling Plans (Architectural Ceiling Plan)', doc.levels.filter((l) => l.cp !== false).sort((x, y) => x.elev - y.elev).map((l) => nd('cpl' + l.id, esc(l.name), [], { leaf: 1, on: S.view === 'plan' && S.planLevel === l.id && !!S.cpv, attr: 'data-v="plan" data-lv="' + l.id + '" data-cp="1"', txt: l.name })), { open: 1 }), nd('el', 'Elevations (Building Elevation)', elev, { open: 1 })].concat(sections), { open: 1 }),
        nd('coor', 'Coordination', [grp('fpw', 'Floor Plans (Working Plan)', per('fpw_', 'Working')), nd('v3', '3D Views', [nd('v3d', esc(doc.viewProp('3d').name || '{3D}'), [], { leaf: 1, on: S.view === '3d', attr: 'data-v="3d"', txt: '3D' })], { open: 1 })], { open: 1 }),
        disc('ele', 'Electrical', [['a', 'Floor Plans (Lighting Plan)', 'Lighting'], ['b', 'Floor Plans (Power Plan)', 'Power'], ['c', 'Ceiling Plans (Electrical Ceiling Plan)', 'Lighting']]),
        disc('mec', 'Mechanical', [['a', 'Floor Plans (Mechanical Plan)', 'Mechanical'], ['b', 'Ceiling Plans (Mechanical Ceiling Plan)', 'Mechanical']]),
        disc('plu', 'Plumbing', [['a', 'Floor Plans (Plumbing Plan)', 'Plumbing']]),
        disc('str', 'Structural', [['a', 'Structural Plans', 'Structural']])], { open: 1 })];
    }
    if (tab === 'legends') return [nd('lroot', 'Legends', [empty('l1', 'Symbols'), empty('l2', 'Text and Dimensions')], { open: 1 })];
    if (tab === 'schedules') return [nd('sroot', 'Schedules / Quantities', Object.keys(MD.SCHED_NAME).map((c) => nd('sn' + c, '＋ ' + esc(MD.SCHED_NAME[c]), [], { leaf: 1, attr: 'data-newsch="' + c + '"', txt: MD.SCHED_NAME[c] })).concat(doc.schedules.map((s) => nd('sc' + s.id, esc(s.name), [], { leaf: 1, on: S.view === 'sch:' + s.id, attr: 'data-v="sch:' + s.id + '"', txt: s.name }))), { open: 1 })];
    if (tab === 'sheets') return [nd('shroot', 'Sheets (all)', [nd('shnew', '＋ Create new sheet', [], { leaf: 1, attr: 'data-newsheet="1"', txt: 'Create a new sheet' })].concat(doc.sheets.map((s) => nd('sh' + s.id, esc(s.number + ' – ' + s.name), [], { leaf: 1, on: S.view === 'sheet:' + s.id, attr: 'data-v="sheet:' + s.id + '"', txt: s.number + ' ' + s.name }))), { open: 1 })];
    if (tab === 'families') {
      const gs = doc.groups.map((g) => { const ws = doc.walls.filter((w) => w.grp === g.id); return nd('g' + g.id, '<span class="sw" style="background:' + g.color + '"></span>' + esc(g.name) + ' <span class="pill">' + ws.length + '</span>', ws.map((w) => nd('w' + w.id, 'Wall ' + w.id + ' · ' + fmtM(doc.length(w)), [], { leaf: 1, on: S.sel.includes(w.id), attr: 'data-w="' + w.id + '"', txt: 'Wall ' + w.id })), { open: 1, txt: g.name }); });
      const gr = doc.grids.map((g) => nd('gr' + g.id, 'Grid ' + esc(g.name), [], { leaf: 1, on: S.gsel === g.id, attr: 'data-gr="' + g.id + '"', txt: 'Grid ' + g.name }));
      const famNode = (name) => { const f = doc.family(name); return nd('ff' + name, esc(name) + ' <span class="pill">' + doc.familyUses(name) + '</span>', f.types.map((t) => nd('ft' + name + '|' + t.name, esc(t.name), [], { leaf: 1, attr: 'data-ftype="' + esc(name) + '" data-ftn="' + esc(t.name) + '" title="Click to place"', txt: t.name })).concat([nd('fe' + name, '✎ Edit family…', [], { leaf: 1, attr: 'data-fedit="' + esc(name) + '"', txt: 'Edit family ' + name })]), { txt: name, open: 1 }); };
      const cats = ['Floor', 'Roof', 'Ceiling', 'Stairs', 'Railing', 'Room', 'Curtain wall'].map((c, i) => empty('c' + i, c)).concat(Object.keys(FM.CATEGORIES).map((c) => { const ns = doc.familyNames().filter((n) => doc.family(n).category === c); return nd('fc' + c, c + ' <span class="pill">' + ns.length + '</span>', ns.map(famNode), { txt: c, dim: !ns.length, open: ns.length ? 1 : 0 }); }));
      return [nd('froot', 'Families', [nd('fw', 'Wall <span class="pill">' + doc.walls.length + '</span>', [nd('fwb', 'Basic wall', gs, { open: 1 })], { open: 1, txt: 'Wall' }), nd('fgr', 'Grid <span class="pill">' + doc.grids.length + '</span>', gr, { txt: 'Grid', dim: !gr.length }), nd('fdm', 'Dimension <span class="pill">' + doc.dims.length + '</span>', [], { txt: 'Dimension', dim: 1 })].concat(cats), { open: 1 })];
    }
    if (tab === 'groups') return [nd('grroot', 'Groups', [empty('gd', 'Detail'), empty('gm', 'Model')], { open: 1 })];
    return [nd('lkroot', 'Links', [empty('k1', 'Link Revit'), empty('k2', 'Link CAD'), empty('k3', 'Link PDF')], { open: 1 })];
  }
  let openMap = {};
  const openDef = (k) => !!openMap[k];
  const bReal = (n) => (n.leaf ? !!n.attr : n.ch.some(bReal)); /* mục có thành phần thật thì chữ đen, chưa có gì thì xám (tự đổi khi có nội dung) */
  function bRender(n, d, q) {
    openMap[n.k] = n.open; n.dim = !bReal(n);
    const txt = (n.txt || n.label).replace(/<[^>]+>/g, '').toLowerCase();
    let kids = n.ch.map((c) => bRender(c, d + 1, q)).join('');
    const hit = q && txt.includes(q);
    if (q && !kids && !hit) return '';
    const open = q ? true : n.k in S.bOpen ? S.bOpen[n.k] : !!n.open;
    const pad = 'style="padding-left:' + (8 + d * 16) + 'px"';
    if (n.leaf) return '<div class="bl' + (n.on ? ' on' : '') + '" ' + pad + ' ' + n.attr + '>' + n.label + '</div>';
    const exp = n.ch.length ? '<span class="tg" data-tg="' + n.k + '">' + (open ? '−' : '+') + '</span>' : '<span class="tg none"></span>';
    return '<div class="bn' + (n.dim ? ' dim' : '') + '" ' + pad + '>' + exp + '<span>' + n.label + '</span></div>' + (open ? kids || (n.note ? '<div class="bnote" style="padding-left:' + (24 + d * 16) + 'px">' + n.note + '</div>' : '') : '');
  }
  function renderBrowser() {
    const b = $('#browser');
    if (!b.firstChild) {
      b.innerHTML = '<h4 id="bTitle"></h4><div id="bTabs">' + BT.map((t) => '<button data-bt="' + t[0] + '" title="' + t[1] + '"><svg viewBox="0 0 24 24">' + t[2] + '</svg></button>').join('') + '</div><div class="bsearch"><input type="text" id="bq" placeholder="Search"></div><div class="bhead" id="bHead"></div><div id="bTree" class="tree"></div>';
      $('#bq').addEventListener('input', (e) => { S.bq = e.target.value.trim().toLowerCase(); renderBrowser(); });
    }
    $('#bTitle').textContent = 'Project Browser - ' + doc.name;
    for (const x of $$('#bTabs [data-bt]')) x.classList.toggle('on', x.dataset.bt === S.bTab);
    openMap = {}; const tr = browserTree(S.bTab); $('#bHead').textContent = BT.find((t) => t[0] === S.bTab)[1];
    $('#bTree').innerHTML = tr.map((n) => bRender(n, 0, S.bq)).join('') || '<div class="bnote" style="padding:10px">No results.</div>';
  }
  /* thanh điều khiển view (View Control Bar) dưới khung vẽ: tỷ lệ, mức chi tiết, kiểu hiển thị */
  let vcbLast = '';
  function renderVcb() {
    const el = $('#vcb'); if (!el) return; if (isSheet()) { el.hidden = true; return; } el.hidden = false; const vp = doc.viewProp(vkey()), is3 = S.view === '3d', opt = (list, cur) => list.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + l + '</option>').join('');
    const h = '<label title="View scale (same as Properties tab)">Scale <select data-vc="scale"' + (is3 ? ' disabled' : '') + '>' + (is3 ? '<option>—</option>' : opt(window.KMBim.lineweight.options(vp.scale), vp.scale)) + '</select></label>'
      + '<label title="Coarse: wall is a single block · Medium: wall layers are visible · Fine: layers and material hatch patterns are visible">Detail level <select data-vc="detail">' + opt([['coarse', 'Coarse'], ['medium', 'Medium'], ['fine', 'Fine']], vp.detail || 'coarse') + '</select></label>'
      + '<button class="vsb' + (vp.reveal ? ' on' : '') + '" data-vcmd="revealhid" title="Reveal Hidden Elements"><span>Reveal Hidden</span></button><button class="vsb" data-vcmd="hidereset" title="Reset Temporary Hide/Isolate"><span>Reset Hide</span></button><button class="vsb' + (S.tvp ? ' on' : '') + '" data-vcmd="tvptoggle" title="Temporary View Properties"><span>Temp Props</span></button>'
      + '<button class="vsb" data-vsbtn="1" title="Visual Style: Wireframe · Hidden Line · Shaded · Consistent Colors · Textures · Realistic">' + vsIco(styleOf()) + '<span>' + vsName() + '</span><i>▾</i></button>';
    if (h !== vcbLast) { vcbLast = h; el.innerHTML = h; }
  }
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-vsbtn]'); if (b) showVsMenu(b); });
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-vcmd]'); if (b && CMD[b.dataset.vcmd]) CMD[b.dataset.vcmd](); });
  document.addEventListener('change', (e) => { const t = e.target; if (t && t.dataset && t.dataset.vc && t.closest('#vcb')) applyViewProp({ dataset: { vp: t.dataset.vc }, value: t.value }); });
  function renderAll() { runHK('render'); pruneTabs(); renderTabs(); renderProps(); renderBrowser(); syncTools(); syncView(); syncRibbon(); renderVcb(); }
  $('#browser').addEventListener('click', (e) => {
    const bt = e.target.closest('[data-bt]'); if (bt) { S.bTab = bt.dataset.bt; return renderBrowser(); }
    const tg = e.target.closest('[data-tg]'); if (tg) { const k = tg.dataset.tg; S.bOpen[k] = !(k in S.bOpen ? S.bOpen[k] : openDef(k)); return renderBrowser(); }
    const v = e.target.closest('[data-v]'); if (v) return setView(v.dataset.v, false, v.dataset.lv ? +v.dataset.lv : 0, v.dataset.cp === '1');
    const w = e.target.closest('[data-w]'); if (w) { setTool('select'); setSel([+w.dataset.w]); return; }
    const gr = e.target.closest('[data-gr]'); if (gr) { setTool('select'); selectGrid(+gr.dataset.gr); return; }
    const ft = e.target.closest('[data-ftype]'); if (ft) return famPlace(ft.dataset.ftype, ft.dataset.ftn);
    const fe = e.target.closest('[data-fedit]'); if (fe) return openFamilyEditor(fe.dataset.fedit);
  });
  /* đổi tên view ngay trong Project Browser: bấm đúp (hoặc F2 khi đang chọn) */
  function browserRename(el) {
    const v = el.dataset.v; if (v !== 'plan' && v !== '3d') return; const lv = el.dataset.lv ? +el.dataset.lv : 0, cur = v === 'plan' ? (doc.levels.find((l) => l.id === lv) || {}).name : (doc.viewProp('3d').name || '{3D}'); if (cur === undefined) return;
    const inp = document.createElement('input'); inp.type = 'text'; inp.value = cur; inp.style.cssText = 'width:140px;font:inherit;padding:0 3px;border:1px solid #3f6fb5'; el.textContent = ''; el.appendChild(inp); inp.focus(); inp.select(); let fin = false;
    const end = (ok) => { if (fin) return; fin = true; const n = inp.value.trim(); if (ok && n && n !== cur) { if (v === 'plan') { if (!commit(() => doc.renameLevel(lv, n)) && doc.levels.some((l) => l.id !== lv && l.name === n)) toast('Duplicate view name.', 'err'); } else commit(() => doc.setViewProp('3d', { name: n })); } renderAll(); };
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') end(true); else if (e.key === 'Escape') end(false); }); inp.addEventListener('blur', () => end(true)); inp.addEventListener('click', (e) => e.stopPropagation()); inp.addEventListener('dblclick', (e) => e.stopPropagation());
  }
  let bLast = { k: '', t: 0 }; /* nhận bấm đúp tự làm (DOM của browser được vẽ lại sau mỗi lần bấm nên sự kiện dblclick không đến) */
  $('#browser').addEventListener('click', (e) => { const v = e.target.closest('[data-v]'); if (!v || e.target.tagName === 'INPUT') return; const k = v.dataset.v + ':' + (v.dataset.lv || ''), now = Date.now(); if (bLast.k === k && now - bLast.t < 450) { bLast = { k: '', t: 0 }; setTimeout(() => { const el = document.querySelector('#browser [data-v="' + v.dataset.v + '"]' + (v.dataset.lv ? '[data-lv="' + v.dataset.lv + '"]' : '')); if (el) browserRename(el); }, 0); } else bLast = { k, t: now }; });
  document.addEventListener('keydown', (e) => { if (e.key === 'F2' && !/INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) { const el = document.querySelector('#browser [data-v].on, #browser [data-v].sel'); if (el) { e.preventDefault(); browserRename(el); } } });
  /* chuột phải trong Project Browser (menu như Revit) */
  $('#browser').addEventListener('contextmenu', (e) => {
    e.preventDefault(); const v = e.target.closest('[data-v]'); const x = e.clientX, y = e.clientY, soon = (label, extra) => Object.assign({ label, off: true }, extra || {});
    const expand = (on) => { for (const k of Object.keys(openMap)) S.bOpen[k] = on; renderBrowser(); };
    const tail = [{ label: 'Properties', hint: S.noProps ? '' : '✓', fn: () => { S.noProps = !S.noProps; $('#props').style.display = S.noProps ? 'none' : ''; const sp = $('#splL'); if (sp) sp.style.display = S.noProps ? 'none' : ''; window.dispatchEvent(new Event('resize')); } }, soon('Save to New File...'), '-', { label: 'Expand All', fn: () => expand(true) }, { label: 'Collapse All', fn: () => expand(false) }, '-', soon('Show View Placement on Sheet Status Icons')];
    if (!v) return showCtx(x, y, tail);
    const dv = v.dataset.v, lv = v.dataset.lv ? +v.dataset.lv : 0, isPlan = dv === 'plan', vs = isPlan ? 'plan:' + lv : dv, ren = isPlan || dv === '3d', onSheets = doc.sheets.filter((sh) => sh.views.some((q) => q.view === vs)), real = !/^sheet:/.test(dv);
    const open = () => setView(dv, false, lv), tabI = S.tabs.findIndex((t) => (isPlan ? t.view === 'plan' && t.lv === lv : t.view === dv));
    showCtx(x, y, [
      { label: 'Open', fn: open },
      onSheets.length ? { label: 'Open Sheet', sub: onSheets.map((sh) => ({ label: sh.number + ' – ' + sh.name, fn: () => setView('sheet:' + sh.id) })) } : soon('Open Sheet'),
      { label: 'Close', off: tabI < 0 || S.tabs.length <= 1, fn: () => closeTab(tabI) },
      soon('Find Referring Views...'), '-',
      soon('Apply Template Properties...'), soon('Create View Template From View...'), '-',
      soon('Move Aligned to Sheet...'), soon('Remove From Sheet'), '-',
      Object.assign(soon('Duplicate View'), { sub: undefined }), soon('Convert to independent view'), soon('Apply Dependent Views...'),
      { label: 'Save to Project as Image...', off: !real, fn: () => { open(); setTimeout(() => { try { renderAll(); canvas.toBlob((b) => b && download((isPlan ? (doc.levels.find((l) => l.id === lv) || {}).name : dv) + '.png', b)); } catch (x2) { toast('Cannot export image.', 'err'); } }, 150); } },
      soon('Delete'), soon('Copy to Clipboard'), { label: 'Rename...', off: !ren, hint: 'F2', fn: () => { open(); setTimeout(() => { const el = document.querySelector('#browser [data-v="' + dv + '"]' + (lv ? '[data-lv="' + lv + '"]' : '')); if (el) browserRename(el); }, 60); } }, soon('Select All Instances'), '-'].concat(tail));
  });
  function applyGridProp(t) {
    const g = doc.grid(S.gsel); if (!g) return; const k = t.dataset.gp;
    if (k === 'name') { const v = t.value.trim(); if (!v || doc.gridNameTaken(g.id, v)) { toast(v ? 'Grid name "' + v + '" already exists.' : 'Name must not be empty.', 'err'); return renderProps(); } commit(() => { g.name = v; }); return; }
    if (k === 'bubA' || k === 'bubB') { commit(() => { g.bub[k === 'bubA' ? 0 : 1] = t.checked; }); return; }
    const v = parseFloat(String(t.value).replace(',', '.')); if (!Number.isFinite(v)) return renderProps();
    const end = k[0] === 's' ? 'a' : 'b', q = g[end].slice(); q[k[1] === 'x' ? 0 : 1] = v; if (MD.dist(q, g[end === 'a' ? 'b' : 'a']) < 1) { toast('Grid is too short (under 1 mm).', 'err'); return renderProps(); }
    commit(() => { g[end] = q; });
  }
  function applyProp(t) {
    const k = t.dataset.p, ids = S.sel.slice(); if (!ids.length) return;
    if (['sx', 'sy', 'ex', 'ey'].includes(k)) {
      const w = doc.wall(ids[0]), v = parseFloat(String(t.value).replace(',', '.')); if (!Number.isFinite(v)) return renderProps();
      const end = k[0] === 's' ? 'a' : 'b'; let p = w[end].slice(); p[k[1] === 'x' ? 0 : 1] = v;
      let ok = true; const b0 = badIdSet(); { const cl = doc.clampEndpoint(w.id, end, p); if (cl.clamped) { p = cl.p; toast('Wall cannot be shorter than the door/window/opening on it.', 'err'); } } pushUndo(); ok = doc.moveEndpoint(w.id, end, p); if (!ok) { S.undo.pop(); toast('Wall is too short (under 1 mm).', 'err'); return renderProps(); } changed(); doc.enforceHosted(w.id), guardOpenings(b0); return;
    }
    let v;
    if (t.type === 'checkbox') v = t.checked; else if (t.type === 'number') { v = parseFloat(String(t.value).replace(',', '.')); if (!Number.isFinite(v) || (k === 'h' && !(v > 0))) return renderProps(); } else v = t.value;
    if (t.tagName === 'SELECT' && t.value === '') return;
    commit(() => doc.setWallProps(ids, { [k]: v }));
  }
  function gid(e) { return +e.target.closest('[data-g]').dataset.g; }
  props.addEventListener('change', (e) => {
    const t = e.target, c = t.classList;
    if (t.dataset.rfo && S.rf && S.rf.open) { S.rf.open[t.dataset.rfo] = +t.value; renderProps(); return; }
    if (t.dataset.wo) {
      const k = t.dataset.wo, nv = parseFloat(String(t.value).replace(',', '.')) || 0;
      if (k === 'loc') S.wloc = t.value; else if (k === 'base') S.wbase = +t.value; else if (k === 'bo') S.wbo = nv; else if (k === 'top') S.wtop = t.value === 'unc' ? 'unc' : +t.value; else if (k === 'to') S.wto = nv;
      else if (k === 'room') S.wroom = t.checked; else if (k === 'struct') S.wstruct = t.checked; else if (k === 'comm') S.wcomm = t.value;
      else if (k === 'h') { if (nv > 0) commit(() => doc.setGroup(S.cur, { heightMm: nv })); }
      renderAll(); return;
    }
    if (t.dataset.ifc) {
      const a = t.dataset.ifc, keys = t.dataset.ik.split(' '), v = t.value; if (v === '__mixed') return renderProps(); let ok = true;
      const snap = snapshot(); for (const k of keys) { if (!doc.ifcSet(k, { [a]: v })) ok = false; } restore(snap);
      if (!ok) { toast(a === 'guid' ? 'Invalid IfcGUID: it must be 22 characters (0-9 A-Z a-z _ $) and start with 0-3.' : 'This value is not valid for the selected IFC class.', 'err'); return renderProps(); }
      commit(() => { for (const k of keys) doc.ifcSet(k, { [a]: v }); }); return;
    }
    if (t.dataset.sh || t.dataset.vps) {
      const sh = curSheet(); if (!sh) return; const sid = sh.id; let run;
      if (t.dataset.sh) { const k = t.dataset.sh; run = () => doc.setSheet(sid, { [k]: t.value }); } else { const [vid, k] = t.dataset.vps.split('.'); run = () => doc.setViewport(sid, +vid, { [k]: t.value }); }
      const snap = snapshot(), ok = run(); restore(snap); if (!ok) { toast('Invalid or duplicate value.', 'err'); return renderProps(); } commit(run); return;
    }
    if (t.id === 'curGrp') { S.cur = +t.value; renderAll(); return; }
    if (t.id === 'selGrp') { if (t.value) commit(() => doc.setWallsGroup(S.sel, +t.value)); return; }
    if (t.dataset.dp) { const d = doc.dim(S.dsel), k = t.dataset.dp; if (!d) return; if (k === 'lock' || k === 'lockm') { let ok = false; commit(() => { ok = k === 'lock' ? doc.dimLockSet(d.id, t.checked) : doc.dimLockSet(d.id, true, +t.value); }); if (!ok) toast('This dimension cannot be locked.', 'err'); renderProps(); redraw(); return; } commit(() => { if (k === 'eq') { if (t.checked) d.eq = true; else delete d.eq; } else if (t.value === '' || (k === 'tk' && t.value === 'diag')) delete d[k]; else d[k] = t.value; }); return; }
    if (t.dataset.lp) { const id = S.lsel, k = t.dataset.lp, p = k === 'elev' ? { elev: parseFloat(t.value) } : k === 'story' ? { story: t.checked } : k === 'comments' ? { comments: t.value } : { name: t.value }; if (!doc.levels.some((l) => l.id === id)) return; const snap = snapshot(); const ok = doc.setLevel(id, p); if (!ok) { restore(snap); toast('Empty / duplicate name, or the elevation duplicates another level.', 'err'); return renderProps(); } restore(snap); commit(() => doc.setLevel(id, p)); return; }
    if (t.dataset.typl) { const c = t.dataset.typl, v = +t.value; if (c === 'column') S.ctype = v; else if (c === 'floor') S.ftype = v; else S.otype[c] = v; syncDefs(); renderProps(); redraw(); return; }
    if (t.dataset.od) { const [kk, ff] = t.dataset.od.split('.'), v = parseFloat(t.value); if (v >= 0 && (ff === 'sill' || v > 0)) S.odef[kk][ff] = v; else t.value = S.odef[kk][ff]; return; }
    if (t.dataset.cd) { const ff = t.dataset.cd; if (ff === 'shape') S.cdef.shape = t.value; else { const v = parseFloat(t.value); if (v > 0) S.cdef[ff] = v; } renderProps(); redraw(); return; }
    if (t.hasAttribute('data-schname')) { const sc = curSch(); if (sc && t.value.trim()) commit(() => { sc.name = t.value.trim(); }); return; }
    if (t.dataset.cgv && S.esel && S.esel[0] === 'v') { const v = parseFloat(t.value), id = +S.esel.slice(1); t.value = ''; if (Number.isFinite(v)) { let ok = false; commit(() => { ok = doc.addCurtainCut(id, 'v', v); }); if (!ok) toast('The elevation must be within the curtain wall height and at least 50 mm from other grid lines.', 'err'); } return; }
    if (t.dataset.gname !== undefined) { const g = doc.mgroup(S.mgs); if (g) commit(() => doc.setMGroup(g.id, { name: t.value })); return; }
    if (t.dataset.gd) { const v = parseFloat(t.value); if (Number.isFinite(v)) S[t.dataset.gd] = v; return; }
    if (t.dataset.cmp) { const k = t.dataset.cmp; if (k === 'kind') { S.cmp.kind = t.value; redraw(); } else if (k === 'ftype') { S.cmp.ftype = t.value; redraw(); } else { const v = parseFloat(t.value); if (Number.isFinite(v)) S.cmp.rot = v; redraw(); } return; }
    if (t.dataset.t3) { const k = t.dataset.t3; if (k === 'text') { if (t.value.trim()) S.t3.text = t.value; } else { const v = parseFloat(t.value); if (Number.isFinite(v) && v > 0) S.t3[k] = v; } return; }
    if (t.dataset.sgap) { const v = parseFloat(t.value); if (Number.isFinite(v) && v > 0) S.sgap = v; return; }
    if (t.dataset.mircopy) { S.mirCopy = t.checked; return; }
    if (t.dataset.offd) { const v = parseFloat(t.value); if (Number.isFinite(v) && v > 0) S.offd = v; return; }
    if (t.dataset.ar) { const k = t.dataset.ar; if (k === 'mode') { S.arr.mode = t.value; renderProps(); } else { const v = parseFloat(t.value); if (Number.isFinite(v)) S.arr[k] = k === 'n' ? Math.max(2, Math.round(v)) : v; } return; }
    if (t.dataset.rd) { const v = parseFloat(t.value); if (Number.isFinite(v) && v > 0) S.rdef[t.dataset.rd] = v; return; }
    if (t.dataset.sd === 'form') { S.sdef.form = t.value; redraw(); return; }
    if (t.dataset.sd === 'flip') { S.sdef.flip = +t.value; redraw(); return; }
    if (t.dataset.sd) { const v = parseFloat(t.value); if (Number.isFinite(v) && v > 0) S.sdef[t.dataset.sd] = v; return; }
    if (t.dataset.rf) { rfProp(t); return; }
    if (t.dataset.fd) { const v = parseFloat(t.value); if (Number.isFinite(v) && (t.dataset.fd !== 'thick' || v > 0)) S.fdef[t.dataset.fd] = v; return; }
    if (t.dataset.ep) { applyElemProp(t); return; }
    if (t.dataset.sc) { const id = S.scsel, sb = doc.scope(id); if (!sb) return; const k = t.dataset.sc; let ok = true;
      commit(() => { if (k === 'name') ok = doc.renameScope(id, t.value); else if (k === 'inset') ok = doc.setScopeInset(id, t.value); else if (k === 'h') ok = doc.setScopeH(id, t.value); else if (k === 'z0') ok = doc.setScopeZ(id, t.value, sb.h); else { const r = [sb.x0, sb.y0, sb.x1, sb.y1]; r[['x0', 'y0', 'x1', 'y1'].indexOf(k)] = parseFloat(t.value); ok = doc.setScopeRect(id, r); } });
      if (!ok) toast('Invalid value (duplicate name, height < 100 or box smaller than 200 mm).', 'err'); return; }
    if (t.dataset.v3) { apply3d(t); return; }
    if (t.dataset.ex) { applyExtent(t); return; }
    if (t.dataset.vp) { applyViewProp(t); return; }
    if (t.dataset.vr2) { const lv = S.planLevel, o = doc.viewRange(lv); for (const el of $$('[data-vr2]', props)) { const [k, f] = el.dataset.vr2.split('.'); o[k][f] = f === 'off' ? (parseFloat(el.value) || 0) : (el.value === 'assoc' ? 'assoc' : +el.value); } const err = doc.vrError(lv, o); if (err) { $('#vrErr2').textContent = err; return; } commit(() => doc.setViewRange(lv, o)); return; }
    if (t.dataset.wj && S.sel.length === 1) { const id = S.sel[0]; commit(() => doc.setWallJoin(id, t.dataset.wj, t.value)); return; }
    if (t.dataset.p) { applyProp(t); return; }
    if (t.dataset.gp) { applyGridProp(t); return; }
    if (!t.closest('[data-g]')) return; const id = gid(e);
    if (c.contains('gc')) commit(() => doc.setGroup(id, { color: t.value }));
    else if (c.contains('gn')) { const v = t.value.trim(); if (!v) { t.value = doc.group(id).name; return; } commit(() => doc.setGroup(id, { name: v })); if (doc.duplicateName(id)) toast('Group name "' + v + '" duplicates another group. Use a different name (e.g. Brick wall, Concrete wall) to tell them apart.', 'err'); }
    else if (c.contains('gt') || c.contains('gh')) { const v = parseFloat(String(t.value).replace(',', '.')); if (!(v > 0)) { t.value = c.contains('gt') ? doc.group(id).thickMm : doc.group(id).heightMm; return; } commit(() => doc.setGroup(id, c.contains('gt') ? { thickMm: v } : { heightMm: v })); if (doc.duplicateName(id)) toast('Group name "' + doc.group(id).name + '" duplicates another group. Use a different name to tell them apart.', 'err'); }
  });
  props.addEventListener('click', (e) => {
    { const ph = e.target.closest('.psec > .ph'); if (ph) { const ps = ph.parentNode, k = ps.dataset.pt; S.pc[k] = !ps.classList.contains('pcol'); renderProps(); return; } }
    const t = e.target; if (t.id === 'vrEdit' || t.id === 'exVR') { openViewRange(); return; } if (t.id === 'exDC') { openDepthClip(); return; } if (t.id === 'exSC') { openScopes(); return; } if (t.id === 'scvv') { openScopeVis(S.scsel); return; } if (t.id === 'scinner') { let ns = null; commit(() => { ns = doc.addInnerScope(S.scsel, 1500); }); if (ns) { S.scsel = ns.id; rebuild(); renderAll(); toast('Inner box added: its 4 side faces are 1500 mm inside the outer box (height same as outer). Drag a side face (or edit the offset) to change the spacing.', 'ok'); } return; } if (t.id === 'vvEdit') { openVV(); return; } if (t.id === 'gdoEdit') { openGDO(); return; } if (t.id === 'sgEdit') { openShowGrids(); return; } if (t.id === 'secEdit') { openSecBox(); return; } if (t.id === 'addGrp') { let g; commit(() => { g = newGroupFrom(S.cur); }); S.cur = g.id; renderAll(); return; }
    { const ip = t.closest && t.closest('[data-ifcpick]'); if (ip) return openIfcPicker(ip.dataset.ifcpick.split(' ')); }
    { const pm = t.closest && t.closest('[data-pmat]'); if (pm) { const pk = pm.dataset.pmat, P0 = doc.partOf(pk); if (P0) openMaterialBrowser({ pick: P0.mat, done: (nm) => { if (nm && nm !== P0.mat) commit(() => doc.setPartMat(pk, nm)); else renderProps(); } }); return; }
      const pa = t.closest && t.closest('[data-pact]'); if (pa) { const wid = +pa.dataset.pw; S.esel = null; setSel([wid]); commit(() => doc.revertParts([wid])); toast('Reverted to the original wall.', 'ok'); return; } }
    if (t.id === 'editType') return openWallType(+t.dataset.gid);
    if (t.id === 'selDel') return delSel();
    if (t.id === 'delGrp') { const id = S.cur; if (doc.groups.length <= 1) return toast('At least one wall group must remain', 'err'); if (doc.groupUsed(id)) return toast('This group still has walls; move the walls to another group before deleting', 'err'); commit(() => doc.removeGroup(id)); if (!doc.group(S.cur)) S.cur = doc.groups[0].id; renderAll(); return; }
  });


  /* ---------- Annotate: lệnh bổ sung (giống tab Annotate của Revit) ---------- */
  for (const k of ['ndline', 'ninsul', 'nregion', 'ncloud', 'ntagmat', 'ntagroom', 'ntagarea', 'ntagmulti', 'ntread', 'nspath', 'nlegend']) CMD[k] = () => setTool(k);
  CMD.exportifc = () => { const KI = window.KMBim && window.KMBim.ifc; if (!KI) return toast('The IFC exporter is not available.', 'err'); const r = KI.exportIfc(doc, { fileName: (doc.name || 'model').replace(/[^\w\-. ]+/g, '_') }), n = Object.values(r.stats).reduce((a, b) => a + b, 0); if (!n) return toast('No element is set to export to IFC.', 'err'); download((doc.name || 'model').replace(/[^\w\-. ]+/g, '_') + '.ifc', new Blob([r.text], { type: 'application/x-step' })); toast('Exported IFC4 with ' + n + ' elements (' + Object.entries(r.stats).map(([k2, v2]) => v2 + ' ' + k2.replace('Ifc', '')).join(', ') + ').'); };
  CMD.materials = () => openMaterialBrowser({});
  CMD.togprops = () => { const pn = $('#props'), sp = $('#splL'); if (!pn) return; const h = pn.style.display !== 'none'; pn.style.display = h ? 'none' : ''; if (sp) sp.style.display = h ? 'none' : ''; toast(h ? 'Properties hidden' : 'Properties shown'); window.dispatchEvent(new Event('resize')); };
  CMD.nsym = () => askForm('Symbol', [{ k: 'sym', label: 'Symbol', type: 'select', options: [['north', 'North arrow'], ['cl', 'Center line (CL)'], ['rev', 'Revision triangle']], value: 'north' }], (v) => { S.nvar = { tool: 'nsym', props: { sym: v.sym, text: v.sym === 'rev' ? '1' : '' } }; setTool('nsym'); });
  CMD.ndcomp = () => askForm('Detail Component', [{ k: 'c', label: 'Component', type: 'select', options: [['t1', 'Timber 50 × 100'], ['t2', 'Timber 50 × 150'], ['s1', 'Steel plate 10 × 100'], ['b1', 'Concrete block 200 × 200']], value: 't1' }], (v) => { const D = { t1: ['timber', 50, 100], t2: ['timber', 50, 150], s1: ['steel', 10, 100], b1: ['block', 200, 200] }[v.c]; S.nvar = { tool: 'ndcomp', props: { sym: D[0], w: D[1], h: D[2] } }; setTool('ndcomp'); });
  CMD.nkey = () => askForm('Keynote', [{ k: 'k', label: 'Keynote', type: 'select', options: KEYNOTES.map((x, i) => [i, x[0] + ' — ' + x[1]]), value: 0 }, { k: 'custom', label: 'Custom text (optional)', type: 'text', value: '' }], (v) => { const kn = KEYNOTES[+v.k] || KEYNOTES[0]; S.nvar = { tool: 'nkey', props: { text: v.custom.trim() || kn[0] + ' ' + kn[1] } }; setTool('nkey'); });
  CMD.nvref = () => {
    const opts = doc.levels.map((l) => ['plan:' + l.id, 'Plan – ' + l.name]).concat(['front', 'right', 'back', 'left'].map((k) => [k, VIEWS[k] || k]), doc.sections.map((s) => ['sec:' + s.id, s.name]));
    askForm('View Reference', [{ k: 'v', label: 'Referenced view', type: 'select', options: opts, value: opts[0][0] }], (v) => { const sh = doc.sheets.find((s) => s.views.some((q) => q.view === v.v)), nm = (opts.find((o) => o[0] === v.v) || [0, v.v])[1]; S.nvar = { tool: 'nvref', props: { text: nm + ' / ' + (sh ? sh.number : '—') } }; setTool('nvref'); });
  };
  CMD.ntagall = () => {
    if (S.view !== 'plan') return toast('Tag All works in Plan.', 'err');
    askForm('Tag All Not Tagged', [{ k: 'c', label: 'Category', type: 'select', options: [['all', 'All categories'], ['o', 'Doors & windows'], ['w', 'Walls'], ['m', 'Rooms'], ['a', 'Areas'], ['c', 'Columns'], ['f', 'Floors'], ['t', 'Stairs']], value: 'o' }], (v) => { let n = 0; commit(() => { n = doc.tagAll(S.planLevel, v.c === 'all' ? ['o', 'w', 'm', 'a', 'c', 'f', 't'] : [v.c]); }); toast(n ? 'Added ' + n + ' tags.' : 'Nothing to tag: every object already has a tag.', n ? 'ok' : 'err'); });
  };
  CMD.nfind = () => askForm('Find / Replace', [{ k: 'q', label: 'Find', type: 'text', value: '' }, { k: 'r', label: 'Replace with', type: 'text', value: '' }, { k: 'cs', label: 'Match case', type: 'select', options: [['0', 'No'], ['1', 'Yes']], value: '0' }, { k: 'act', label: 'Action', type: 'select', options: [['find', 'Find (count)'], ['rep', 'Replace all']], value: 'find' }], (v) => {
    if (!v.q) return toast('Enter the text to find.', 'err'); const cs = v.cs === '1';
    if (v.act === 'find') { const r = doc.findText(v.q, cs); toast(r.length ? r.length + ' match(es): ' + r.slice(0, 4).map((x) => x.where + ' “' + x.text + '”').join('; ') + (r.length > 4 ? '…' : '') : 'No match found.', r.length ? 'ok' : 'err'); return; }
    let n = 0; commit(() => { n = doc.replaceText(v.q, v.r, cs); }); toast(n ? 'Replaced ' + n + ' occurrence(s).' : 'No match found.', n ? 'ok' : 'err'); renderAll();
  });
  CMD.nspell = () => {
    const iss = doc.spellIssues(); if (!iss.length) return toast('No problems found (basic check: repeated words, double spaces, capitalization, extra spaces).', 'ok');
    const old = document.getElementById('spellModal'); if (old) old.remove(); const m = document.createElement('div'); m.id = 'spellModal'; m.className = 'modal';
    m.innerHTML = '<div class="dlg" style="min-width:0;width:460px"><div class="dh">Check Spelling<button class="x" data-sp="x">✕</button></div><div class="db" style="display:block"><p style="font-size:12px;margin:0 0 6px">' + iss.length + ' problem(s) found (basic check, not a dictionary):</p><div style="max-height:260px;overflow:auto;font-size:12px">' + iss.slice(0, 40).map((x) => '<div style="padding:3px 0;border-bottom:1px solid #d9dee8"><b>' + esc(x.where) + '</b> — ' + esc(x.issue) + '<br><span style="color:#5c6780">“' + esc(x.text) + '”</span></div>').join('') + '</div></div><div class="df"><button class="btn" data-sp="fix">Fix all</button><button class="btn ghost" data-sp="x">Close</button></div></div>';
    document.body.appendChild(m); m.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') m.remove(); });
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-sp]'); if (!b && e.target !== m) return; if (b && b.dataset.sp === 'fix') { let n = 0; commit(() => { n = doc.spellFix(); }); toast('Fixed ' + n + ' text(s).', 'ok'); renderAll(); } m.remove(); });
  };
  /* ===================== FAMILY (.kbf): nạp, thư viện mẫu, đặt, trình soạn thảo ===================== */
  const FM = window.KMBim.family;
  const famFmt = (v) => (typeof v === 'number' ? String(Math.round(v * 1000) / 1000) : String(v));
  /* nạp một family vào project; trùng tên thì hỏi ghi đè (instance sẵn có đi theo bản mới) */
  function loadFamilyUI(fam, quiet) {
    const exists = !!doc.family(fam.name); if (exists && !window.confirm('Family "' + fam.name + '" already exists in this project. Replace it? (existing instances follow the new version)')) return null;
    let out = null; commit(() => { out = doc.loadFamily(fam, { replace: exists }); }); if (!out || !out.ok) { toast('Cannot load family: ' + ((out && out.msg) || 'invalid'), 'err'); return null; }
    if (!quiet) toast((out.replaced ? 'Updated family ' : 'Loaded family ') + out.name + ' (' + fam.types.length + ' types). Project Browser ▸ Families: pick a type to place it.', 'ok'); return out.name;
  }
  function openKbfText(text, fname) { let fam; try { fam = FM.parseFile(text); } catch (e) { return toast((fname ? fname + ': ' : '') + e.message, 'err'); } loadFamilyUI(fam); S.bTab = 'families'; renderAll(); }
  function sampleGo(name) { if (S.view !== 'plan' && S.view !== '3d') setView('plan'); if (!doc.family(name)) { const f = FM.SAMPLES().find((x) => x.name === name); if (!f || !loadFamilyUI(f, true)) return; } famPlace(name); }
  function famPlace(name, ftype) {
    const f = doc.family(name); if (!f) return; const t = f.types.some((q) => q.name === ftype) ? ftype : f.types[0].name;
    if (FM.CATEGORIES[f.category].host === 'wall') { if (S.view !== 'plan' && S.view !== '3d') setView('plan'); setTool(f.category === 'Doors' ? 'door' : 'window'); S.ofam = { fam: name, ftype: t }; renderAll(); return toast('Hover over a wall and click to place ' + name + ' – ' + t + '. Esc to finish.', 'ok'); }
    S.cmp = Object.assign(S.cmp || {}, { kind: 'fam', fam: name, ftype: t, rot: (S.cmp && S.cmp.rot) || 0 }); setTool('comp'); S.cmp.kind = 'fam'; S.cmp.fam = name; S.cmp.ftype = t; renderAll(); toast('Click in Plan to place ' + name + ' – ' + t + '. Esc to finish.');
  }
  function famLibDialog() {
    const old = document.getElementById('famLibModal'); if (old) old.remove(); const m = document.createElement('div'); m.id = 'famLibModal'; m.className = 'modal'; m.style.zIndex = 70; const samples = FM.SAMPLES();
    m.innerHTML = '<div class="dlg" style="width:560px"><div class="dh">Sample family library<button class="x" data-fl="close">✕</button></div><div class="db" style="display:block"><table class="fe-t"><tr><th>Family</th><th>Category</th><th>Types</th><th></th></tr>'
      + samples.map((f, i) => '<tr><td><b>' + esc(f.name) + '</b><div class="fe-n">' + esc(f.note) + '</div></td><td>' + esc(f.category) + '</td><td>' + f.types.length + '</td><td><button class="pbtn" data-fl="' + i + '">' + (doc.family(f.name) ? 'Reload' : 'Load') + '</button></td></tr>').join('') + '</table></div></div>';
    document.body.appendChild(m); m.addEventListener('click', (e) => { const b = e.target.closest('[data-fl]'); if (e.target === m || (b && b.dataset.fl === 'close')) return m.remove(); if (b) { loadFamilyUI(samples[+b.dataset.fl]); m.remove(); } });
  }
  function famOpenProps(E, H) {
    const f = doc.family(E.fam), b = doc.famOpenBuild(E), fv = (v) => (typeof v === 'boolean' ? (v ? 'Yes' : 'No') : typeof v === 'number' ? famFmt(v) : esc(v));
    const inst = f.params.filter((p) => p.inst && p.name !== 'Wall_Thick' && p.name !== 'Sill'), typ = f.params.filter((p) => !p.inst);
    const ctl = (p) => { const cur = b.vals[p.name], f2 = 'fi:' + p.name; if (p.formula) return fv(cur); if (p.kind === 'yesno') return '<input type="checkbox" data-ep="' + f2 + '"' + (cur ? ' checked' : '') + '>'; if (p.kind === 'material') return '<select data-ep="' + f2 + '">' + doc.materials.map((m) => '<option' + (m.name === cur ? ' selected' : '') + ' value="' + esc(m.name) + '">' + esc(m.name) + '</option>').join('') + '</select>'; if (p.kind === 'text') return H.pt(f2, cur); return H.pn(f2, cur, 10); };
    return psec('Family', prow('Family', esc(E.fam), 'ro') + prow('Type', H.ps('ftype', f.types.map((t) => [t.name, t.name]), E.ftype)) + prow('', '<button class="pbtn" data-fedit="' + esc(E.fam) + '">✎ Edit family…</button>'))
      + (inst.length ? psec('Instance parameters', inst.map((p) => prow(esc(p.name), ctl(p))).join('')) : '') + (typ.length ? psec('Type parameters (edit in family)', typ.map((p) => prow(esc(p.name), fv(b.vals[p.name]), 'ro')).join('')) : '');
  }
  /* thuộc tính của một instance family: Type, tham số instance (sửa được), tham số type (xem), kích thước */
  function famCompProps(E, H) {
    const f = doc.family(E.fam), b = doc.famBuild(E), fv = (v) => (typeof v === 'boolean' ? (v ? 'Yes' : 'No') : typeof v === 'number' ? famFmt(v) : esc(v));
    if (!f) return etype('Component', 'component', E.fam) + psec('Family', prow('Family', esc(E.fam) + ' (missing from project)', 'ro'));
    const inst = f.params.filter((p) => p.inst), typ = f.params.filter((p) => !p.inst);
    const ctl = (p) => { const cur = b.vals[p.name], f2 = 'fi:' + p.name; if (p.formula) return fv(cur) + ' <span class="fe-n">= ' + esc(p.formula) + '</span>'; if (p.kind === 'yesno') return '<input type="checkbox" data-ep="' + f2 + '"' + (cur ? ' checked' : '') + '>'; if (p.kind === 'material') return '<select data-ep="' + f2 + '">' + doc.materials.map((m) => '<option' + (m.name === cur ? ' selected' : '') + ' value="' + esc(m.name) + '">' + esc(m.name) + '</option>').join('') + '</select>'; if (p.kind === 'text') return H.pt(f2, cur); return H.pn(f2, cur, p.kind === 'angle' ? 5 : 10); };
    return etype('Component', 'component', E.fam + ' – ' + E.ftype)
      + psec('Constraints', prow('Level', H.ps('base', H.lvl, E.base)) + prow('Height offset (mm)', H.pn('baseOff', E.baseOff)) + prow('Rotate (degrees)', H.pn('rot', E.rot, 15)) + prow('Position X (mm)', H.pn('px', E.p[0], 1)) + prow('Position Y (mm)', H.pn('py', E.p[1], 1)))
      + psec('Family', prow('Family', esc(E.fam), 'ro') + prow('Category', esc(f.category), 'ro') + prow('Type', H.ps('ftype', f.types.map((t) => [t.name, t.name]), E.ftype)) + prow('', '<button class="pbtn" data-fedit="' + esc(E.fam) + '">✎ Edit family…</button>'))
      + (inst.length ? psec('Instance parameters', inst.map((p) => prow(esc(p.name), ctl(p))).join('')) : '')
      + (typ.length ? psec('Type parameters (edit in family)', typ.map((p) => prow(esc(p.name), fv(b.vals[p.name]), 'ro')).join('')) : '')
      + psec('Dimensions', prow('Width (mm)', famFmt(b.bbox.w), 'ro') + prow('Depth (mm)', famFmt(b.bbox.d), 'ro') + prow('Height (mm)', famFmt(b.bbox.h), 'ro'))
      + (b.errors.length ? psec('Warnings', b.errors.map((x) => prow('⚠', esc(x), 'ro')).join('')) : '') + psec('Identity', prow('Mark', H.pt('mark', E.mark)));
  }
  /* ---- trình soạn thảo family ---- */
  const FE = { m: null, fam: null, orig: null, tab: 'params', gsel: 0, type: '', inst: {}, dirty: false, rd: null };
  const feGet = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), FE.fam);
  function feSet(path, v) { const ks = path.split('.'), last = ks.pop(), o = ks.reduce((q, k) => q[k], FE.fam); if (v === undefined) delete o[last]; else o[last] = v; FE.dirty = true; }
  function feRenameParam(oldN, newN) {
    const re = new RegExp('\\b' + oldN + '\\b', 'g'), sub = (s) => (typeof s === 'string' ? s.replace(re, newN) : s);
    for (const p of FE.fam.params) if (p.formula) p.formula = sub(p.formula);
    for (const g of FE.fam.geom) { for (const k of ['x0', 'x1', 'y0', 'y1', 'z0', 'z1', 'cx', 'cy', 'r', 'vis']) if (g[k] !== undefined) g[k] = sub(g[k]); if (g.color === oldN) g.color = newN; if (g.pts) g.pts = g.pts.map((q) => [sub(q[0]), sub(q[1])]); }
    for (const t of FE.fam.types) if (oldN in t.v) { t.v[newN] = t.v[oldN]; delete t.v[oldN]; } if (FE.inst[oldN] !== undefined) { FE.inst[newN] = FE.inst[oldN]; delete FE.inst[oldN]; }
  }
  const feNewFam = () => FM.makeFamily({ name: 'Family_1', category: 'Furniture', params: [{ name: 'Width', kind: 'length', value: 600 }, { name: 'Depth', kind: 'length', value: 600 }, { name: 'Height', kind: 'length', value: 800 }],
    types: [{ name: 'Type 1', v: {} }], geom: [{ id: 'g1', name: 'Block', shape: 'box', x0: '-Width / 2', x1: 'Width / 2', y0: '-Depth / 2', y1: 'Depth / 2', z0: '0', z1: 'Height', color: '#b8b0a4' }] });
  function openFamilyEditor(name) {
    const old = document.getElementById('famModal'); if (old) { feClose(true); }
    const src = name ? doc.family(name) : null; if (name && !src) return toast('Family not found.', 'err');
    FE.fam = src ? JSON.parse(JSON.stringify(src)) : feNewFam(); FE.orig = src ? src.name : null; FE.tab = 'params'; FE.gsel = 0; FE.type = FE.fam.types[0].name; FE.inst = {}; FE.dirty = false;
    const m = document.createElement('div'); m.id = 'famModal'; m.className = 'modal'; m.style.zIndex = 70; document.body.appendChild(m); FE.m = m; feRender(); feInitPreview();
    m.addEventListener('click', feClick); m.addEventListener('input', feInput); m.addEventListener('change', feChange);
  }
  function feClose(force) { if (!FE.m) return; if (!force && FE.dirty && !window.confirm('Close the family editor without loading the changes into the project?')) return; if (FE.rd) { FE.rd.cancelled = true; try { FE.rd.renderer.dispose(); } catch (e) { /* bỏ qua */ } FE.rd = null; } FE.m.remove(); FE.m = null; }
  const feKindOpts = (cur) => FM.PKIND.map((k) => '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + k + '</option>').join('');
  function feValInput(path, p, val, ph) {
    if (p.kind === 'yesno') return '<input type="checkbox" data-fe="' + path + '" data-t="b"' + (val ? ' checked' : '') + '>';
    return '<input type="' + (p.kind === 'text' || p.kind === 'material' ? 'text' : 'number') + '" step="any" data-fe="' + path + '" data-t="' + (p.kind === 'text' || p.kind === 'material' ? 's' : 'n') + '" value="' + esc(val === undefined ? '' : famFmt(val)) + '"' + (ph !== undefined ? ' placeholder="' + esc(famFmt(ph)) + '"' : '') + '>';
  }
  function feTabHtml() {
    const f = FE.fam;
    if (FE.tab === 'params') return '<table class="fe-t"><tr><th>Name</th><th>Kind</th><th>Instance</th><th>Value</th><th>Formula</th><th></th></tr>' + f.params.map((p, i) => '<tr><td><input type="text" data-fe="params.' + i + '.name" data-t="id" value="' + esc(p.name) + '"></td><td><select data-fe="params.' + i + '.kind" data-t="s" data-re="1">' + feKindOpts(p.kind) + '</select></td><td><input type="checkbox" data-fe="params.' + i + '.inst" data-t="b"' + (p.inst ? ' checked' : '') + ' title="Instance parameter: each placed object has its own value. Unchecked = type parameter."></td><td>' + feValInput('params.' + i + '.value', p, p.value) + '</td><td><input type="text" data-fe="params.' + i + '.formula" data-t="s" value="' + esc(p.formula || '') + '" placeholder="e.g. Width / 2"></td><td><button class="pbtn" data-fa="delParam" data-i="' + i + '">✕</button></td></tr>').join('') + '</table><button class="pbtn" data-fa="addParam" style="width:auto;margin-top:6px">＋ Add parameter</button><p class="fe-n">Formulas: + − * / ^ %, min, max, abs, round, roundup, sqrt, sin, cos (degrees), if(cond, a, b), and / or / not, comparisons. Parameter names: letters, digits, underscore.</p>';
    if (FE.tab === 'types') {
      const tp = f.params.filter((p) => !p.inst && !p.formula);
      return '<table class="fe-t"><tr><th>Type name</th>' + tp.map((p) => '<th>' + esc(p.name) + '</th>').join('') + '<th></th></tr>' + f.types.map((t, i) => '<tr><td><input type="text" data-fe="types.' + i + '.name" data-t="s" value="' + esc(t.name) + '"></td>' + tp.map((p) => '<td>' + feValInput('types.' + i + '.v.' + p.name, p, t.v[p.name], p.value) + '</td>').join('') + '<td style="white-space:nowrap"><button class="pbtn" data-fa="dupType" data-i="' + i + '" title="Duplicate">⧉</button> <button class="pbtn" data-fa="delType" data-i="' + i + '">✕</button></td></tr>').join('') + '</table><button class="pbtn" data-fa="addType" style="width:auto;margin-top:6px">＋ Add type</button><p class="fe-n">Leave a cell empty to use the default value from the Parameters tab. Only type parameters without a formula appear here.</p>';
    }
    if (FE.tab === 'geom') {
      const g = f.geom[FE.gsel], list = f.geom.map((q, i) => '<div class="fe-g' + (i === FE.gsel ? ' on' : '') + '" data-fa="selGeom" data-i="' + i + '">' + ({ box: '▭', cyl: '◯', prism: '⬠' }[q.shape] || '·') + ' ' + esc(q.name || q.id) + '</div>').join('');
      let form = '<p class="fe-n">No solid. Add one below.</p>';
      if (g) {
        const P = 'geom.' + FE.gsel + '.', fld = (k, lab) => '<label>' + lab + '<input type="text" data-fe="' + P + k + '" data-t="s" value="' + esc(g[k]) + '"></label>';
        form = '<label>Name<input type="text" data-fe="' + P + 'name" data-t="s" value="' + esc(g.name) + '"></label>';
        if (g.shape === 'box') form += '<div class="fe-grid">' + fld('x0', 'X min') + fld('x1', 'X max') + fld('y0', 'Y min') + fld('y1', 'Y max') + fld('z0', 'Z bottom') + fld('z1', 'Z top') + '</div>';
        else if (g.shape === 'cyl') form += '<div class="fe-grid">' + fld('cx', 'Center X') + fld('cy', 'Center Y') + fld('r', 'Radius') + fld('z0', 'Z bottom') + fld('z1', 'Z top') + '<label>Segments<input type="number" min="6" max="48" data-fe="' + P + 'seg" data-t="n" value="' + (g.seg || 20) + '"></label></div>';
        else form += '<div class="fe-grid">' + fld('z0', 'Z bottom') + fld('z1', 'Z top') + '</div><table class="fe-t"><tr><th>#</th><th>X</th><th>Y</th><th></th></tr>' + (g.pts || []).map((q, i) => '<tr><td>' + (i + 1) + '</td><td><input type="text" data-fe="' + P + 'pts.' + i + '.0" data-t="s" value="' + esc(q[0]) + '"></td><td><input type="text" data-fe="' + P + 'pts.' + i + '.1" data-t="s" value="' + esc(q[1]) + '"></td><td><button class="pbtn" data-fa="delPt" data-i="' + i + '">✕</button></td></tr>').join('') + '</table><button class="pbtn" data-fa="addPt" style="width:auto">＋ Point</button>';
        const hex = /^#[0-9a-fA-F]{6}$/.test(g.color) ? g.color : '#b8b0a4';
        form += '<div class="fe-grid"><label>Color / material<input type="text" data-fe="' + P + 'color" data-t="s" value="' + esc(g.color) + '" placeholder="#aabbcc or a material parameter"></label><label>Pick color<input type="color" data-fe="' + P + 'color" data-t="s" data-re="1" value="' + hex + '"></label></div><label>Visible when (yes/no formula, empty = always)<input type="text" data-fe="' + P + 'vis" data-t="s" value="' + esc(g.vis || '') + '" placeholder="e.g. Has_Drawer"></label><button class="pbtn" data-fa="delGeom" style="width:auto;margin-top:6px">Delete this solid</button>';
      }
      return '<div class="fe-gw"><div class="fe-gl">' + list + '<button class="pbtn" data-fa="addGeom" data-s="box">＋ Box</button><button class="pbtn" data-fa="addGeom" data-s="cyl">＋ Cylinder</button><button class="pbtn" data-fa="addGeom" data-s="prism">＋ Prism</button></div><div class="fe-gf">' + form + '</div></div><p class="fe-n">Coordinates in mm: X across (centered), Y depth (centered), Z up from the floor / insertion level. Any field can be a number or a formula using parameters.</p>';
    }
    const host = FM.CATEGORIES[f.category].host;
    return '<label>Family name<input type="text" data-fe="name" data-t="s" value="' + esc(f.name) + '"></label><label>Category<select data-fe="category" data-t="s" data-re="1">' + Object.keys(FM.CATEGORIES).map((c) => '<option value="' + c + '"' + (c === f.category ? ' selected' : '') + '>' + c + ' – ' + FM.CATEGORIES[c].label + '</option>').join('') + '</select></label><label>Note<input type="text" data-fe="note" data-t="s" value="' + esc(f.note || '') + '"></label><p class="fe-n">Host: <b>' + (host === 'wall' ? 'wall-based (door / window: cuts an opening using Width / Height / Sill)' : 'free-standing (placed on a level)') + '</b>. File extension: .kbf</p>';
  }
  function feErrors() { const e = FM.validate(FE.fam); if (!e.length) { try { const b = FM.build(FE.fam, FE.type, FE.inst); for (const x of b.errors) e.push(x); } catch (x) { e.push(x.message); } } return e; }
  function feRender() {
    const f = FE.fam, m = FE.m; if (!m) return; if (!f.types.some((t) => t.name === FE.type)) FE.type = f.types[0].name;
    const ip = f.params.filter((p) => p.inst && !p.formula);
    const sel = m.querySelector('.fe-body'), sc = sel ? sel.scrollTop : 0, err = feErrors();
    m.innerHTML = '<div class="dlg fe"><div class="dh">Family Editor – ' + esc(f.name) + '<span class="fe-n" style="margin-left:12px;font-weight:400">' + esc(f.category) + '</span><button class="x" data-fa="close">✕</button></div><div class="fe-main"><div class="fe-left"><div class="fe-tabs">' + [['params', 'Parameters'], ['types', 'Types'], ['geom', 'Geometry'], ['info', 'Info']].map(([k, l]) => '<button data-fa="tab" data-k="' + k + '"' + (FE.tab === k ? ' class="on"' : '') + '>' + l + '</button>').join('') + '</div><div class="fe-body">' + feTabHtml() + '</div></div>'
      + '<div class="fe-right"><canvas id="feCv" width="520" height="400"></canvas><div class="fe-prev"><label>Preview type <select data-fe-prev="type">' + f.types.map((t) => '<option' + (t.name === FE.type ? ' selected' : '') + ' value="' + esc(t.name) + '">' + esc(t.name) + '</option>').join('') + '</select></label>' + ip.map((p) => '<label>' + esc(p.name) + ' ' + (p.kind === 'yesno' ? '<input type="checkbox" data-fe-prev="' + esc(p.name) + '"' + ((FE.inst[p.name] === undefined ? p.value : FE.inst[p.name]) ? ' checked' : '') + '>' : '<input type="' + (p.kind === 'text' || p.kind === 'material' ? 'text' : 'number') + '" step="any" data-fe-prev="' + esc(p.name) + '" value="' + esc(famFmt(FE.inst[p.name] === undefined ? p.value : FE.inst[p.name])) + '" style="width:90px">') + '</label>').join('') + '</div><div class="fe-err" id="feErr">' + (err.length ? err.map((x) => '<div>⚠ ' + esc(x) + '</div>').join('') : '<div class="ok">✓ Family is valid</div>') + '</div></div></div>'
      + '<div class="fe-foot"><button class="pbtn" data-fa="save">Save .kbf file</button><button class="pbtn" data-fa="load">Load into project</button><button class="pbtn" data-fa="loadclose">Load &amp; close</button><button class="pbtn" data-fa="close">Close</button></div></div>';
    const nb = m.querySelector('.fe-body'); if (nb) nb.scrollTop = sc; feInitPreview();
  }
  function feRefresh() { const el = FE.m && FE.m.querySelector('#feErr'); if (el) { const err = feErrors(); el.innerHTML = err.length ? err.map((x) => '<div>⚠ ' + esc(x) + '</div>').join('') : '<div class="ok">✓ Family is valid</div>'; } feDrawPreview(); }
  function feInput(e) {
    const t = e.target, pv = t.dataset.fePrev; if (pv !== undefined) return;
    const path = t.dataset.fe; if (!path || t.dataset.re === '1' || t.type === 'checkbox') return; feApply(t); FE.m.querySelector('.dh').firstChild.textContent = 'Family Editor – ' + FE.fam.name; clearTimeout(FE.tm); FE.tm = setTimeout(feRefresh, 120);
  }
  function feApply(t) {
    const path = t.dataset.fe, ty = t.dataset.t; let v = t.value;
    if (ty === 'n') { if (v === '' && path.includes('.v.')) { feSet(path, undefined); return; } const n = parseFloat(v); if (!Number.isFinite(n)) return; v = n; } else if (ty === 'b') v = t.checked;
    else if (ty === 'id') { const oldN = feGet(path); v = String(v).replace(/\s+/g, '_').replace(/[^A-Za-z0-9_]/g, ''); if (!v) return; if (oldN !== v) { feSet(path, v); feRenameParam(oldN, v); return; } }
    if (path.endsWith('.value') && path.startsWith('params.')) { const p = feGet(path.replace(/\.value$/, '')); try { v = FM.coerce(p.kind, v); } catch (x) { return; } }
    feSet(path, v);
  }
  function feChange(e) {
    const t = e.target, pv = t.dataset.fePrev; if (pv !== undefined) { if (pv === 'type') FE.type = t.value; else { const p = FE.fam.params.find((q) => q.name === pv); try { FE.inst[pv] = FM.coerce(p.kind, t.type === 'checkbox' ? t.checked : t.value); } catch (x) { /* bỏ qua */ } } feRefresh(); return; }
    if (!t.dataset.fe) return; feApply(t); if (t.dataset.re === '1' || t.type === 'checkbox' || t.dataset.t === 'id') feRender(); else feRefresh();
  }
  function feClick(e) {
    const b = e.target.closest('[data-fa]'); if (e.target === FE.m) return; if (!b) return; const a = b.dataset.fa, i = +b.dataset.i, f = FE.fam;
    if (a === 'close') { feClose(false); return; }
    if (a === 'tab') { FE.tab = b.dataset.k; return feRender(); }
    if (a === 'selGeom') { FE.gsel = i; return feRender(); }
    if (a === 'save') { const err = FM.validate(f); if (err.length) return toast('Cannot save: ' + err[0], 'err'); download(f.name + '.kbf', new Blob([FM.serialize(f)], { type: 'application/json' })); FE.dirty = false; return toast('Saved ' + f.name + '.kbf', 'ok'); }
    if (a === 'load' || a === 'loadclose') { const err = FM.validate(f); if (err.length) return toast('Cannot load: ' + err[0], 'err'); feLoad(); if (a === 'loadclose') feClose(true); else feRender(); return; }
    if (a === 'addParam') { let n = 1; while (f.params.some((p) => p.name === 'Param' + n)) n++; f.params.push(FM.normParam({ name: 'Param' + n, kind: 'length', value: 100 })); }
    else if (a === 'delParam') { const nm = f.params[i].name; f.params.splice(i, 1); for (const t of f.types) delete t.v[nm]; }
    else if (a === 'addType') { let n = f.types.length + 1; while (f.types.some((t) => t.name === 'Type ' + n)) n++; f.types.push({ name: 'Type ' + n, v: {} }); }
    else if (a === 'dupType') { const t = JSON.parse(JSON.stringify(f.types[i])); t.name += ' copy'; while (f.types.some((q) => q.name === t.name)) t.name += '_'; f.types.splice(i + 1, 0, t); }
    else if (a === 'delType') { if (f.types.length < 2) return toast('A family needs at least one type.', 'err'); f.types.splice(i, 1); }
    else if (a === 'addGeom') { const s = b.dataset.s, n = f.geom.length + 1; f.geom.push(FM.normGeom(s === 'cyl' ? { shape: 'cyl', name: 'Cylinder', cx: '0', cy: '0', r: '100', z0: '0', z1: '100' } : s === 'prism' ? { shape: 'prism', name: 'Prism', z0: '0', z1: '100', pts: [['-100', '-100'], ['100', '-100'], ['0', '100']] } : { shape: 'box', name: 'Box', x0: '-100', x1: '100', y0: '-100', y1: '100', z0: '0', z1: '100' })); f.geom[f.geom.length - 1].id = 'g' + Date.now().toString(36) + n; FE.gsel = f.geom.length - 1; }
    else if (a === 'delGeom') { f.geom.splice(FE.gsel, 1); FE.gsel = Math.max(0, FE.gsel - 1); }
    else if (a === 'addPt') { const g = f.geom[FE.gsel]; g.pts.push(['0', '0']); }
    else if (a === 'delPt') { const g = f.geom[FE.gsel]; if (g.pts.length > 3) g.pts.splice(i, 1); else return toast('A prism needs at least 3 points.', 'err'); }
    FE.dirty = true; feRender();
  }
  function feLoad() {
    const f = JSON.parse(JSON.stringify(FE.fam)); let name = null;
    if (FE.orig && doc.family(FE.orig)) { let r = null; commit(() => { r = doc.updateFamily(FE.orig, f); }); if (!r.ok) { if (r.err === 'exists') return toast('Another family already uses the name "' + f.name + '".', 'err'); return toast('Cannot load: ' + (r.msg || r.err), 'err'); } name = r.name; toast('Family ' + name + ' updated in the project (existing instances follow).', 'ok'); }
    else name = loadFamilyUI(f); if (!name) return; FE.orig = name; FE.dirty = false; S.bTab = 'families'; renderAll();
  }
  /* ---- xem trước 3D (renderer riêng, xoay bằng kéo chuột, zoom bằng lăn chuột) ---- */
  function feInitPreview() {
    const cv = FE.m && FE.m.querySelector('#feCv'); if (!cv) return; if (FE.rd) { FE.rd.cancelled = true; try { FE.rd.renderer.dispose(); } catch (e) { /* bỏ qua */ } }
    const renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); renderer.setSize(cv.width, cv.height, false); renderer.setClearColor(0xf1f3f8);
    const sc = new T.Scene(); sc.add(new T.HemisphereLight(0xffffff, 0x8a8f9a, 0.95)); const dl = new T.DirectionalLight(0xffffff, 0.55); dl.position.set(2, 4, 3); sc.add(dl);
    const grid = new T.GridHelper(4, 16, 0x9aa3b5, 0xcbd1de); sc.add(grid); const grp = new T.Group(); sc.add(grp); const cam = new T.PerspectiveCamera(35, cv.width / cv.height, 0.01, 100);
    const rd = { renderer, sc, grp, cam, yaw: FE.rd ? FE.rd.yaw : 0.75, pitch: FE.rd ? FE.rd.pitch : 0.45, dist: FE.rd ? FE.rd.dist : 0, ctr: new T.Vector3(), cancelled: false }; FE.rd = rd;
    let drag = null; cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointerup', () => { drag = null; });
    cv.addEventListener('pointermove', (e) => { if (!drag) return; rd.yaw -= (e.clientX - drag.x) * 0.008; rd.pitch = Math.max(-1.4, Math.min(1.4, rd.pitch + (e.clientY - drag.y) * 0.008)); drag = { x: e.clientX, y: e.clientY }; feShot(); });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); rd.dist *= e.deltaY > 0 ? 1.1 : 0.9; feShot(); }, { passive: false }); feDrawPreview(true);
  }
  function feShot() { const rd = FE.rd; if (!rd) return; const d = rd.dist; rd.cam.position.set(rd.ctr.x + d * Math.cos(rd.pitch) * Math.sin(rd.yaw), rd.ctr.y + d * Math.sin(rd.pitch), rd.ctr.z + d * Math.cos(rd.pitch) * Math.cos(rd.yaw)); rd.cam.lookAt(rd.ctr); rd.renderer.render(rd.sc, rd.cam); }
  function feDrawPreview(fit) {
    const rd = FE.rd; if (!rd) return; for (const c of rd.grp.children.slice()) { rd.grp.remove(c); c.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
    let b; try { b = FM.build(FE.fam, FE.type, FE.inst); } catch (e) { feShot(); return; }
    const root = new T.Group(); root.rotation.x = -Math.PI / 2; root.scale.setScalar(MM); rd.grp.add(root);
    for (const s of b.solids) {
      const shp = new T.Shape(s.poly.map((p) => new T.Vector2(p[0], p[1]))), geo = new T.ExtrudeGeometry(shp, { depth: s.z1 - s.z0, bevelEnabled: false }), col = s.color || (s.mat ? doc.matShade(s.mat, '#b8b0a4') : '#b8b0a4');
      const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ color: col, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })); mesh.position.z = s.z0; root.add(mesh);
      const ln = new T.LineSegments(new T.EdgesGeometry(geo, 30), new T.LineBasicMaterial({ color: 0x222222 })); ln.position.z = s.z0; root.add(ln);
    }
    const bb = b.bbox, h = Math.max(bb.w, bb.d, bb.h) * MM; rd.ctr.set((bb.x0 + bb.x1) / 2 * MM, (bb.z0 + bb.z1) / 2 * MM, -(bb.y0 + bb.y1) / 2 * MM);
    if (fit || !rd.dist) rd.dist = Math.max(0.8, h * 2.6); const g = rd.sc.children.find((c) => c.isGridHelper); if (g) g.scale.setScalar(Math.max(1, Math.ceil(h * 2 / 4))); feShot();
  }
  /* ====================== MÁI THEO CHU VI (Roof by Footprint — phác thảo kiểu Revit) ====================== */
  Object.assign(ICONS, { rfcheck: '<path d="M4 12.5l5 5L20 6.5" stroke="#2e9e4f" stroke-width="3"/>', rfx: '<path d="M5 5l14 14M19 5L5 19" stroke="#d33" stroke-width="3"/>', rfarrow: '<path d="M4 20L19 5"/><path d="M11 5h8v8"/>', rfslope: '<path d="M3 19h18L3 7z"/>' });
  const RF_COL = '#c026d3', RF_SEL = '#2563eb';
  /* ===== Nhóm Opening (như Revit): By Face / Shaft / Wall / Vertical / Dormer. Chọn host (sàn/mái) rồi PHÁC THẢO biên lỗ bằng Line / Rectangle / Pick Walls, Finish ✓ ===== */
  function openHostAt(raw) { const fl = doc.floors.filter((f) => f.base === S.planLevel && ph(f) && pinPoly(raw, f.pts) && (S.tool !== 'dormer' || f.sub === 'roof')); return fl.find((x) => x.sub === 'roof') || fl[0] || null; }
  /* ---- Opening by Face (Revit): rê chuột -> mặt xanh; bấm mặt -> phác thảo ngay trên mặt đó (3D) ---- */
  function fsFace(e) {
    const f = faceAt(e); if (!f || f.key[0] !== 'f') return null; const host = doc.floor(+f.key.slice(1)); if (!host || Math.abs(f.n[2]) < 0.05) return null;
    if (S.tool === 'dormer' && host.sub !== 'roof') return null; return { face: f, host };
  }
  function drawFs() {
    disposeGroup(alOv); const F = S.fsH; if (!F) { redraw(); return; }
    const lp = []; for (const [u, v] of F.segs) lp.push(u.x, u.y, u.z, v.x, v.y, v.z); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(lp, 3));
    const ln = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x16a34a, depthTest: false, transparent: true })); ln.renderOrder = 42; alOv.add(ln);
    const tp = []; for (const [a, b, c] of F.tris) tp.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(tp, 3));
    const m = new T.Mesh(g2, new T.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.35, depthTest: false, depthWrite: false, side: T.DoubleSide })); m.renderOrder = 41; alOv.add(m); redraw();
  }
  function clearFs() { S.fsH = null; disposeGroup(alOv); al3Cache = null; }
  function fsHover(e) {
    const r = fsFace(e), f = r && r.face, o = S.fsH; if (!f && !o) return; if (f && o && f.obj === o.obj && Math.abs(f.c - o.c) < 1e-6 && f.n.every((x, i) => Math.abs(x - o.n[i]) < 1e-6)) return;
    S.fsH = f || null; drawFs(); canvas.style.cursor = f ? 'pointer' : (toolCursor(S.tool) || 'crosshair');
  }
  /* hình chữ nhật nằm TRONG mặt: cạnh u nằm ngang theo mặt, cạnh v theo hướng dốc (chiếu xuống mặt bằng ra hình bình hành/chữ nhật co theo dốc) */
  function fsAxes() { const n = S.rf.fs.n, h = Math.hypot(n[0], n[1]); const u = h < 1e-6 ? [1, 0, 0] : [-n[1] / h, n[0] / h, 0]; return { u, v: [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]] }; }
  function fsRect(a, p) {
    const A = fsAxes(), n = S.rf.fs.n, dx = p[0] - a[0], dy = p[1] - a[1], dz = (-n[0] * dx - n[1] * dy) / n[2], s = dx * A.u[0] + dy * A.u[1] + dz * A.u[2], t = dx * A.v[0] + dy * A.v[1] + dz * A.v[2];
    return [a.slice(), [a[0] + s * A.u[0], a[1] + s * A.u[1]], [a[0] + s * A.u[0] + t * A.v[0], a[1] + s * A.u[1] + t * A.v[1]], [a[0] + t * A.v[0], a[1] + t * A.v[1]]];
  }
  const fsLen = (a, b) => { const F = S.rf && S.rf.fs, dx = b[0] - a[0], dy = b[1] - a[1], dz = F ? (-F.n[0] * dx - F.n[1] * dy) / F.n[2] : 0; return Math.hypot(dx, dy, dz); };
  /* kích thước tạm (xanh) như Revit: dây kích thước song song cạnh, số đo thật theo mặt */
  function fsDim(a, b, off) {
    const A = sp2(a), B = sp2(b), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); if (L < 18) return ''; const ux = dx / L, uy = dy / L, nx = -uy * off, ny = ux * off, F = (x, y) => x.toFixed(1) + ' ' + y.toFixed(1);
    let ang = Math.atan2(dy, dx) * 180 / Math.PI; if (ang > 90 || ang < -90) ang += 180; const mx = (A[0] + B[0]) / 2 + nx, my = (A[1] + B[1]) / 2 + ny, col = '#2f6fdf';
    return '<path d="M' + F(A[0] + nx, A[1] + ny) + 'L' + F(B[0] + nx, B[1] + ny) + 'M' + F(A[0], A[1]) + 'L' + F(A[0] + nx * 1.15, A[1] + ny * 1.15) + 'M' + F(B[0], B[1]) + 'L' + F(B[0] + nx * 1.15, B[1] + ny * 1.15) + '" style="fill:none;stroke:' + col + ';stroke-width:1;vector-effect:non-scaling-stroke"/><circle cx="' + A[0].toFixed(1) + '" cy="' + A[1].toFixed(1) + '" r="3.2" fill="#6f93d8"/><circle cx="' + B[0].toFixed(1) + '" cy="' + B[1].toFixed(1) + '" r="3.2" fill="#6f93d8"/><text transform="translate(' + F(mx + nx * 0.25, my + ny * 0.25) + ') rotate(' + ang.toFixed(1) + ')" text-anchor="middle" style="fill:' + col + ';font:600 11px Segoe UI,Arial,sans-serif">' + f2(fsLen(a, b)) + '</text>';
  }
  /* Plan: giống 3D — rê chuột tô xanh mặt host (mặt mái dưới con trỏ), bấm để vào phác thảo trên mặt đó */
  function planFaceAt(raw) {
    const host = openHostAt(raw); if (!host) return null; let n = [0, 0, 1], poly = host.pts;
    if (host.sub === 'roof' && host.form === 'fp') { const F = doc.roofFacets(host); const fc = F && F.facets && F.facets.find((x) => pinPoly(raw, x.poly)); if (fc && fc.pl) { const nz = 1 / Math.sqrt(1 + fc.pl.t * fc.pl.t); n = [-fc.pl.t * fc.pl.n[0] * nz, -fc.pl.t * fc.pl.n[1] * nz, nz]; poly = fc.poly; } }
    return { host, face: { n, c: 0, key: 'f' + host.id }, poly };
  }
  function fsPoint(e) { const F = S.rf && S.rf.fs; if (!F) return null; placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); const pl = new T.Plane(new T.Vector3(F.n[0], F.n[2], -F.n[1]), -F.c * MM), t = new T.Vector3(); if (!raycaster.ray.intersectPlane(pl, t)) return null; return [t.x / MM, -t.z / MM]; }
  function openStart(kind, host, face) {
    if (!face && S.view !== 'plan') setView('plan'); S.esel = null; S.sel = []; S.fsH = null; clearFs(); rfNew(null); setTool('rooffp'); const R = S.rf; if (face) R.fs = { n: face.n.slice(), c: face.c, key: face.key }; const up = doc.levels.filter((l) => l.elev > doc.level(S.planLevel).elev + 1).sort((x, y) => x.elev - y.elev)[0];
    const NM = { shaft: 'Shaft', face: 'Opening by face', vert: 'Vertical opening', dormer: 'Roof opening', ceiling: 'Ceiling' };
    R.open = { kind, name: NM[kind], host: host ? host.id : null, hostBase: host ? host.base : S.planLevel, base: S.planLevel, top: up ? up.id : S.planLevel }; R.mode = 'rect'; R.def = false;
    syncRibbon(); renderProps(); renderAll(); toast(NM[kind] + ': sketch the boundary (Line / Rectangle / Pick Walls), then Finish ✓.', 'ok');
  }
  function rfFinishOpen() {
    const R = S.rf, O = R.open, lp = doc.roofLoop(R.lines.map((l) => ({ a: l.a, b: l.b })));
    if (!lp) return toast('The boundary must be one closed loop (lines that touch). Check for gaps, branches or duplicate lines.', 'err');
    if (O.kind === 'ceiling') { S.fsub = 'ceiling'; S.rf = null; clearFs(); finishFloor(lp.pts); setTool('ceilplace'); renderAll(); toast('Ceiling created.', 'ok'); return; }
    let sh = null; commit(() => { sh = doc.addShaft(lp.pts, O.kind === 'shaft' ? { base: O.base, top: O.top, name: O.name } : Object.assign({ floor: O.host, base: O.hostBase, top: O.hostBase, name: O.name }, R.fs && O.kind === 'face' ? { fn: R.fs.n.slice() } : {})); });
    if (!sh) return toast('The opening is too small.', 'err'); S.rf = null; clearFs(); setTool('select'); S.esel = 'g' + sh.id; rebuild(); renderAll(); toast(O.name + ' created.', 'ok');
  }
  function rfOpenProps() {
    const R = S.rf, O = R.open, lv = (sel) => doc.levels.map((l) => '<option value="' + l.id + '"' + (l.id === sel ? ' selected' : '') + '>' + esc(l.name) + ' (' + l.elev + ' mm)</option>').join('');
    if (O.kind === 'ceiling') return etype('Ceiling', 'ceiling', 'Ceiling — Sketch boundary') + psec('Constraints', prow('Level', esc(doc.level(S.planLevel).name), 'ro') + prow('Type', esc((MD.CEIL_TYPES.find((t) => t.id === S.ceilDef.type) || {}).name || ''), 'ro') + prow('Height offset', S.ceilDef.off + ' mm', 'ro')) + psec('Sketch', prow('Boundary lines', R.lines.length, 'ro')) + '<p class="hintp">Draw a closed boundary with Line / Rectangle / Pick Walls and the other Draw shapes (corners and wall edges snap). ✓ Finish creates the ceiling, ✕ Cancel discards it. Type and Height Offset are in the option bar of Place Ceiling.</p>';
    const NM = { shaft: 'Shaft', face: 'Opening by face', vert: 'Vertical opening', dormer: 'Dormer opening' };
    const host = O.host && doc.floor(O.host); let h = etype('Opening', 'shaft', NM[O.kind] + ' — Sketch');
    h += O.kind === 'shaft' ? psec('Constraints', prow('Base Constraint', '<select data-rfo="base">' + lv(O.base) + '</select>') + prow('Top Constraint', '<select data-rfo="top">' + lv(O.top) + '</select>')) : psec('Constraints', prow('Host', host ? esc((host.sub === 'roof' ? 'Roof ' : 'Floor ') + host.id) : '—', 'ro') + prow('Cut', O.kind === 'dormer' ? 'Through the roof' : O.kind === 'face' ? 'Perpendicular to the host face' : 'Vertical through the host', 'ro'));
    h += psec('Sketch', prow('Boundary lines', R.lines.length, 'ro'));
    return h + '<p class="hintp">Draw a closed boundary with Line / Rectangle / Pick Walls (the Offset field pushes the line out of the picked wall or the rectangle). ✓ Finish creates the opening, ✕ Cancel discards it.</p>';
  }
  function rfNew(f) {
    const lv = S.planLevel; S.rf = { id: f ? f.id : null, lines: [], arrow: null, mode: 'line', p0: null, first: null, sel: [], selArrow: false, ov: 0, ext: false, def: true, slope: 30, base: lv, off: 0, thick: 150, color: '#b5654a', fn: null };
    if (f) { const R = S.rf; R.base = f.base; R.off = f.off; R.thick = f.thick; R.color = f.color; R.slope = f.slope > 0 ? f.slope : 30; R.mode = 'sel';
      const n = f.pts.length; for (let i = 0; i < n; i++) { const ed = f.edges && f.edges[i]; R.lines.push({ a: f.pts[i].slice(), b: f.pts[(i + 1) % n].slice(), def: f.form === 'fp' ? !!(ed && ed.def) : f.form === 'hip', slope: ed && ed.slope > 0 ? ed.slope : R.slope, off: (ed && ed.off) || 0 }); }
      if (f.arrow) { const c = doc._centroid(f.pts); R.arrow = { a: [c[0] + f.arrow.a[0], c[1] + f.arrow.a[1]], b: [c[0] + f.arrow.b[0], c[1] + f.arrow.b[1]], slope: f.arrow.slope, h0: f.arrow.h0 || 0 }; } }
  }
  /* Revit "Lowest Level Notice": vẽ mái trên level thấp nhất → hỏi có chuyển lên level trên (mặc định level kế tiếp) không */
  function roofLowestAsk(go) {
    const lvs = lvSorted(), cur = lvs.find((l) => l.id === S.planLevel); if (lvs.length < 2 || !cur || cur.id !== lvs[0].id) return go();
    const old = document.getElementById('lowModal'); if (old) old.remove(); const m = document.createElement('div'); m.id = 'lowModal'; m.className = 'modal';
    m.innerHTML = '<div class="dlg" style="min-width:0;width:420px"><div class="dh">Lowest Level Notice<button class="x" data-lw="no">✕</button></div><div class="db" style="display:block"><p style="margin:4px 0 10px;font-size:13px">You have created the Roof on the lowest level. Would you like to move it to:</p><div style="display:flex;align-items:center;gap:6px;margin-bottom:12px"><select id="lowSel" style="flex:1">' + lvs.map((l, i) => '<option value="' + l.id + '"' + (i === 1 ? ' selected' : '') + '>' + esc(l.name) + '</option>').join('') + '</select><span>?</span></div><div style="display:flex;justify-content:center;gap:40px;margin-top:4px"><button class="btn" data-lw="yes" style="min-width:120px;padding:7px 0">Yes</button><button class="btn" data-lw="no" style="min-width:120px;padding:7px 0">No</button></div></div></div>';
    document.body.appendChild(m); const done = (yes) => { const id = +m.querySelector('#lowSel').value; m.remove(); if (!yes) return; if (id !== S.planLevel) setView('plan', false, id); go(); };
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-lw]'); if (b) done(b.dataset.lw === 'yes'); });
    m.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') done(false); else if (e.key === 'Enter') done(true); }); const sel = m.querySelector('#lowSel'); sel.focus();
  }
  function rfStart(f) {
    if (!f && !S.rfSkip) { roofLowestAsk(() => { S.rfSkip = true; try { rfStart(null); } finally { S.rfSkip = false; } }); return; }
    if (S.view !== 'plan') setView('plan'); S.esel = null; S.sel = []; rfNew(f || null); setTool('rooffp'); S.rf.mode = f ? 'sel' : 'line'; syncRibbon(); renderProps(); renderAll();
    toast(f ? 'Editing roof footprint. Finish ✓ to apply, ✕ to cancel.' : 'Roof by Footprint: draw the boundary (Line / Rectangle / Pick Walls), set "Defines slope" per edge, then Finish ✓.', 'ok');
  }
  function rfCancel(quiet) { if (!S.rf) return; const R0 = S.rf; S.rf = null; clearFs(); if (S.tool === 'rooffp') setTool('select'); if (!quiet) toast(R0 && R0.open ? 'Opening sketch cancelled.' : 'Roof sketch cancelled.'); renderAll(); }
  /* Revit: vẽ xong mái, nếu bên dưới có tường thì hỏi "Would you like to attach the highlighted walls to the roof?" (tường được tô sáng) */
  function attachAsk(f) {
    let skip = null; try { skip = localStorage.getItem('kmNoAttachAsk'); } catch (e) { /* bỏ qua */ }
    const rz0 = doc.floorZ(f).z0, lvs = doc.levels.slice().sort((a, b) => a.elev - b.elev), bi = lvs.findIndex((l) => l.id === f.base), below = bi > 0 ? lvs[bi - 1].id : null;
    const near = (q) => { for (let i = 0; i < f.pts.length; i++) { const a = f.pts[i], b = f.pts[(i + 1) % f.pts.length], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2)); if (Math.hypot(q[0] - a[0] - dx * t, q[1] - a[1] - dy * t) < 200) return true; } return false; };
    const inside = (q) => pinPoly(q, f.pts) || near(q);
    const ids = doc.walls.filter((w) => { if (w.attTop === f.id || w.bulge) return false; const z = doc.wallZ(w); if (!(z.z0 < rz0 - 1)) return false; if (!(z.z1 >= rz0 - 1 || w.top === f.base || w.base === below)) return false; return inside(w.a) && inside(w.b) && inside([(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2]); }).map((w) => w.id);
    if (!ids.length || skip) return;
    S.sel = ids; S.esel = null; rebuild(); renderAll();
    const old = document.getElementById('attMsg'); if (old) old.remove(); const m = document.createElement('div'); m.id = 'attMsg'; m.className = 'modal';
    m.innerHTML = '<div class="dlg" style="min-width:0;width:420px"><div class="dh">Attaching to Roof<button class="x" data-at="no">✕</button></div><div class="db" style="display:block"><p style="margin:10px 4px;color:#2a5bd7;font-size:14px">Would you like to attach the highlighted walls to the roof?</p></div><div class="df" style="justify-content:space-between"><label style="font-size:12px"><input type="checkbox" id="atSkip"> Do not show me this message again</label><span><button class="btn" data-at="yes">Attach</button> <button class="btn ghost" data-at="no">Don\'t attach</button></span></div></div>';
    document.body.appendChild(m);
    const done = (yes) => { const sk = m.querySelector('#atSkip').checked; if (sk) { try { localStorage.setItem('kmNoAttachAsk', '1'); } catch (e) { /* bỏ qua */ } } m.remove(); if (yes) { let n = 0; commit(() => { n = doc.attachWalls(ids, 'top', f.id); }); toast('Attached ' + n + ' wall(s) to the roof.', 'ok'); } S.sel = []; rebuild(); renderAll(); };
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-at]'); if (b) done(b.dataset.at === 'yes'); });
    m.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') done(false); });
    const bt = m.querySelector('[data-at=yes]'); if (bt) bt.focus();
  }
  function rfFinish() {
    const R = S.rf; if (!R) return; if (R.open) return rfFinishOpen(); const lines = R.lines.map((l) => ({ a: l.a, b: l.b, def: l.def, slope: l.slope, off: l.off }));
    if (!R.lines.length && !R.arrow) return toast('Draw the roof boundary first.', 'err');
    if (!doc.roofLoop(lines)) return toast('The boundary must be a single closed loop (lines that touch or nearly touch). Check for gaps, branches or duplicate lines.', 'err');
    const base = R.base, c0 = null; let f = null, ok = true;
    commit(() => {
      let arrow = null; if (R.arrow) { const lp = doc.roofLoop(lines), c = doc._centroid(lp.pts); arrow = { a: [R.arrow.a[0] - c[0], R.arrow.a[1] - c[1]], b: [R.arrow.b[0] - c[0], R.arrow.b[1] - c[1]], slope: R.arrow.slope, h0: R.arrow.h0 || 0 }; }
      if (R.id) { ok = doc.setRoofFootprint(R.id, lines, { arrow }); f = doc.floor(R.id); if (ok && f) { f.base = base; f.off = R.off; f.thick = R.thick; f.color = R.color; f.slope = R.slope; if (!arrow) delete f.arrow; } }
      else { f = doc.addRoofFootprint(lines, { base, off: R.off, thick: R.thick, color: R.color, slope: R.slope }); if (f && arrow) f.arrow = arrow; ok = !!f; }
    });
    if (!ok || !f) return toast('Could not create the roof from this sketch.', 'err');
    const wasNew = !R.id; S.rf = null; setTool('select'); S.esel = 'f' + f.id; rebuild(); renderAll(); if (wasNew) attachAsk(f); toast('Roof created: ' + (doc.roofFacets(f).facets.length || 'flat') + (doc.roofFacets(f).facets.length ? ' sloped faces.' : ' (no edge defines a slope).'), 'ok');
  }
  /* điểm trên đường thẳng gần nhất → khoảng cách màn hình tới đoạn */
  function rfScreenDist(p, a, b) { const P = toScreen(p), A = toScreen(a), B = toScreen(b), dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / L2)); return Math.hypot(P[0] - (A[0] + dx * t), P[1] - (A[1] + dy * t)); }
  function rfWallLine(w, p, ovIn) {
    const L = doc.length(w), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], { eL, eR } = doc.edges(w), g = doc.group(w.grp), core = doc.corePos(g), side = ((p[0] - w.a[0]) * n[0] + (p[1] - w.a[1]) * n[1]) >= 0 ? 1 : -1, ov = ovIn !== undefined ? ovIn : (S.rf.ov || 0);
    let off; if (S.rf.ext) off = side > 0 ? eL - core.e0 + ov : eL - core.e1 - ov; else off = side > 0 ? eL + ov : eR - ov;
    return { a: [w.a[0] + n[0] * off, w.a[1] + n[1] * off], b: [w.b[0] + n[0] * off, w.b[1] + n[1] * off], wall: w.id, side };
  }
  /* Pick Walls: đường offset mới tự kéo dài / cắt bớt để giao với các đường đã chọn trước (góc khép kín khi chọn đủ các cạnh) */
  function rfJoin(idx) {
    const R = S.rf, Ln = R.lines[idx]; if (!Ln) return; const D = 1500 + 2 * Math.abs(R.ov || 0);
    const dir = (q) => { const d = [q.b[0] - q.a[0], q.b[1] - q.a[1]], L = Math.hypot(d[0], d[1]) || 1; return [d[0] / L, d[1] / L]; };
    for (let i = 0; i < R.lines.length; i++) {
      if (i === idx) continue; const M = R.lines[i]; if (M.wall === undefined) continue; const u = dir(Ln), v = dir(M), cr = u[0] * v[1] - u[1] * v[0]; if (Math.abs(cr) < 1e-3) continue;
      const dx = M.a[0] - Ln.a[0], dy = M.a[1] - Ln.a[1], t = (dx * v[1] - dy * v[0]) / cr, X = [Ln.a[0] + u[0] * t, Ln.a[1] + u[1] * t];
      const kL = MD.dist(Ln.a, X) <= MD.dist(Ln.b, X) ? 'a' : 'b', kM = MD.dist(M.a, X) <= MD.dist(M.b, X) ? 'a' : 'b';
      if (MD.dist(Ln[kL], X) > D || MD.dist(M[kM], X) > D) continue;
      const oL = Ln[kL].slice(), oM = M[kM].slice(), uL = dir(Ln), uM = dir(M); Ln[kL] = X.slice(); M[kM] = X.slice();
      const nl = dir(Ln), nm = dir(M); if (MD.dist(Ln.a, Ln.b) < 1 || MD.dist(M.a, M.b) < 1 || nl[0] * uL[0] + nl[1] * uL[1] < 0 || nm[0] * uM[0] + nm[1] * uM[1] < 0) { Ln[kL] = oL; M[kM] = oM; }
    }
  }
  /* hình chữ nhật Rectangle: nới ra (Offset dương) hoặc thu vào (âm) đúng giá trị Offset ở cả 4 cạnh so với hai điểm bấm */
  function rfRectPts(a, p) {
    const ov = S.rf ? S.rf.ov || 0 : 0; let x0 = Math.min(a[0], p[0]) - ov, x1 = Math.max(a[0], p[0]) + ov, y0 = Math.min(a[1], p[1]) - ov, y1 = Math.max(a[1], p[1]) + ov;
    if (x1 - x0 < 1 || y1 - y0 < 1) return null; return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  }
  /* Offset cho mọi chế độ vẽ: vòng khép kín vẽ bằng Line được nới ra ngoài (dương) / thu vào (âm) đúng giá trị Offset, góc nối bằng giao điểm */
  function rfOffsetLoop(i0) {
    const R = S.rf, ov = R.ov || 0; if (!ov) return; const L = R.lines.slice(i0), n = L.length; if (n < 3) return;
    const pts = L.map((l) => l.a.slice()), A = pts.reduce((t, q, i) => { const r = pts[(i + 1) % n]; return t + q[0] * r[1] - r[0] * q[1]; }, 0) / 2, sg = A > 0 ? 1 : -1; /* CCW: pháp tuyến ngoài = bên phải */
    const off = L.map((l) => { const dx = l.b[0] - l.a[0], dy = l.b[1] - l.a[1], d = Math.hypot(dx, dy) || 1, nx = dy / d * sg, ny = -dx / d * sg; return { a: [l.a[0] + nx * ov, l.a[1] + ny * ov], u: [dx / d, dy / d] }; });
    const V = []; for (let i = 0; i < n; i++) { const P = off[(i + n - 1) % n], Q = off[i], cr = P.u[0] * Q.u[1] - P.u[1] * Q.u[0]; if (Math.abs(cr) < 1e-6) { V.push(Q.a.slice()); continue; } const t = ((Q.a[0] - P.a[0]) * Q.u[1] - (Q.a[1] - P.a[1]) * Q.u[0]) / cr; V.push([P.a[0] + P.u[0] * t, P.a[1] + P.u[1] * t]); }
    const B = V.reduce((t, q, i) => { const r = V[(i + 1) % n]; return t + q[0] * r[1] - r[0] * q[1]; }, 0) / 2; if (!(Math.abs(B) > 1) || (B > 0) !== (A > 0)) return toast('The offset is larger than the sketch.', 'err');
    for (let i = 0; i < n; i++) { L[i].a = V[i].slice(); L[i].b = V[(i + 1) % n].slice(); }
  }
  function rfWallAt(p) { let best = null, bd = 1e9; for (const w of doc.walls.filter(ph)) { if (w.bulge) continue; const q = MD.nearestOnSeg(p, w.a, w.b), d = MD.dist(p, q), { eL, eR } = doc.edges(w), tol = Math.max(Math.abs(eL), Math.abs(eR)) + 150; if (d < tol && d < bd) { bd = d; best = w; } } return best; }
  function rfPick(p, add) {
    const R = S.rf; let bi = -1, bd = 9; R.lines.forEach((l, i) => { const d = rfScreenDist(p, l.a, l.b); if (d < bd) { bd = d; bi = i; } });
    let ar = false; if (R.arrow) { const d = rfScreenDist(p, R.arrow.a, R.arrow.b); if (d < bd) { bd = d; ar = true; bi = -1; } }
    if (!add) { R.sel = []; R.selArrow = false; } if (ar) R.selArrow = !add || !R.selArrow; else if (bi >= 0) { const k = R.sel.indexOf(bi); if (k >= 0 && add) R.sel.splice(k, 1); else if (k < 0) R.sel.push(bi); }
    syncRibbon(); renderProps(); redraw();
  }
  function rfClick(e) {
    const R = S.rf; if (!R) return; if (R.noClick) { R.noClick = false; return; } let raw, p; if (R.fs && S.view === '3d') { raw = fsPoint(e); if (!raw) return; p = raw; S.curP = p; } else { if (S.view !== 'plan') return toast('Sketch the roof in Plan.', 'err'); raw = groundAt(e); if (!raw) return; const sn = rfSnap(e, raw); p = sn.p; S.curP = p; }
    const mk = (a, b) => ({ a: a.slice(), b: b.slice(), def: R.open ? false : R.def, slope: R.slope, off: 0 });
    if (R.mode === 'sel') { rfPick(p, e.shiftKey || e.ctrlKey); return; }
    if (R.mode === 'line') {
      if (!R.p0) { R.p0 = p; R.first = p; R.loopStart = R.lines.length; redraw(); return; } if (MD.dist(R.p0, p) < 1) return; R.lines.push(mk(R.p0, p));
      if (R.first && R.lines.length - (R.loopStart || 0) >= 2) { const s0 = R.fs ? sp2(R.first) : toScreen(R.first), s1 = R.fs ? sp2(p) : toScreen(p); if (Math.hypot(s0[0] - s1[0], s0[1] - s1[1]) < 12) { R.lines[R.lines.length - 1].b = R.first.slice(); rfOffsetLoop(R.loopStart || 0); R.p0 = null; R.first = null; renderProps(); redraw(); return; } }
      R.p0 = p; renderProps(); redraw(); return;
    }
    if (R.mode === 'rect') {
      if (!R.p0) { R.p0 = p; redraw(); return; } const a = R.p0; if (Math.abs(a[0] - p[0]) < 1 || Math.abs(a[1] - p[1]) < 1) return; R.p0 = null;
      const c = R.fs ? fsRect(a, p) : rfRectPts(a, p); if (!c) return toast('The offset is larger than the rectangle.', 'err'); for (let i = 0; i < 4; i++) R.lines.push(mk(c[i], c[(i + 1) % 4])); renderProps(); redraw(); return;
    }
    if (isShp(R.mode) && R.mode !== 'rect') {
      R.sp = R.sp || []; if (R.sp.length + 1 < shpNeed(R.mode)) { if (!R.sp.length || MD.dist(R.sp[R.sp.length - 1], p) > 1) R.sp.push(p); redraw(); return; }
      const sh = skPoints(R.mode, R.sp, p); R.sp = null; if (!sh || sh.points.length < 2) { redraw(); return; } const P = sh.points, n = P.length, i0 = R.lines.length;
      for (let i = 0; i + 1 < n; i++) R.lines.push(mk(P[i], P[i + 1])); if (sh.closed) { R.lines.push(mk(P[n - 1], P[0])); rfOffsetLoop(i0); }
      renderProps(); redraw(); return;
    }
    if (R.mode === 'walls') {
      const w = rfWallAt(raw); if (!w) return toast('Hover over a wall edge and click it to offset a roof line from it.', 'err'); const l = rfWallLine(w, raw);
      if (R.lines.some((q) => MD.dist(q.a, l.a) < 2 && MD.dist(q.b, l.b) < 2)) return; R.lines.push(Object.assign(mk(l.a, l.b), { wall: w.id })); rfJoin(R.lines.length - 1); renderProps(); redraw(); return;
    }
    if (R.mode === 'arrow') {
      if (!R.p0) { R.p0 = p; redraw(); return; } if (MD.dist(R.p0, p) < 50) return; R.arrow = { a: R.p0.slice(), b: p.slice(), slope: R.slope, h0: 0 }; R.p0 = null; R.mode = 'sel'; R.selArrow = true; R.sel = []; syncRibbon(); renderProps(); redraw(); return;
    }
  }
  function rfEsc() {
    const R = S.rf; if (!R) return; if (R.p0 || (R.sp && R.sp.length)) { R.p0 = null; R.first = null; R.sp = null; redraw(); return; }
    if (R.mode !== 'sel') { R.mode = 'sel'; syncRibbon(); renderProps(); redraw(); return; }
    R.sel = []; R.selArrow = false; syncRibbon(); renderProps(); redraw();
  }
  function rfDelete() { const R = S.rf; if (!R) return; if (R.selArrow) { R.arrow = null; R.selArrow = false; } R.lines = R.lines.filter((_, i) => !R.sel.includes(i)); R.sel = []; syncRibbon(); renderProps(); redraw(); }
  /* lớp phủ SVG của phác thảo */
  function rfSvg() {
    const R = S.rf; if (!R) return ''; let h = ''; const ln = (a, b, col, w, da, op) => '<path d="M' + fx(sp2(a)) + 'L' + fx(sp2(b)) + '" style="fill:none;stroke:' + col + ';stroke-width:' + w + ';' + (op ? 'opacity:' + op + ';' : '') + (da ? 'stroke-dasharray:' + da + ';' : '') + 'vector-effect:non-scaling-stroke;stroke-linecap:round"/>';
    const sel = (i) => R.sel.includes(i);
    R.lines.forEach((l, i) => {
      h += ln(l.a, l.b, sel(i) ? RF_SEL : RF_COL, sel(i) ? 2 : 1.2);
      if (l.def) { const m = [(l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2], q = sp2(m), A = sp2(l.a), B = sp2(l.b), ex = B[0] - A[0], ey = B[1] - A[1], el = Math.hypot(ex, ey) || 1, tx = ex / el, ty = ey / el, cx = (R.cx !== undefined ? R.cx : null);
        /* hướng "ra ngoài" = phía xa tâm chu vi; biểu tượng độ dốc là MỘT loại duy nhất, không xoay theo cạnh (luôn đáy nằm ngang) */ const ctr = sp2(rfCenter()), sgn = ((q[0] - ctr[0]) * -ty + (q[1] - ctr[1]) * tx) >= 0 ? 1 : -1, nx = -ty * sgn, ny = tx * sgn, col = sel(i) ? RF_SEL : RF_COL, hw = 12, hh = 10, dd = 8 + Math.abs(nx) * hw + Math.abs(ny) * hh, ax = q[0] + nx * dd, ay = q[1] + ny * dd, F = (x, y) => x.toFixed(1) + ' ' + y.toFixed(1);
        h += '<path d="M' + F(ax - hw, ay + hh / 2) + 'L' + F(ax + hw, ay + hh / 2) + 'L' + F(ax + hw, ay - hh / 2) + 'Z" style="fill:' + (sel(i) ? 'rgba(37,99,235,.15)' : 'none') + ';stroke:' + col + ';stroke-width:1.4;vector-effect:non-scaling-stroke;stroke-linejoin:round"/>';
        if (sel(i)) h += '<text x="' + (ax + nx * (hw + 12)).toFixed(1) + '" y="' + (ay + ny * (hh + 6) + 4).toFixed(1) + '" text-anchor="middle" style="font:11px sans-serif;fill:' + RF_SEL + ';paint-order:stroke;stroke:#fff;stroke-width:3px">' + (Math.round(l.slope * 100) / 100) + '°</text>'; }
      h += '<circle cx="' + sp2(l.a)[0].toFixed(1) + '" cy="' + sp2(l.a)[1].toFixed(1) + '" r="1.8" fill="' + RF_COL + '"/>';
    });
    if (R.open) { const ctr = sp2(rfCenter()); const dd = (a, b) => { const A = sp2(a), B = sp2(b), mx = (A[0] + B[0]) / 2 - ctr[0], my = (A[1] + B[1]) / 2 - ctr[1], nx = -(B[1] - A[1]), ny = B[0] - A[0]; return (mx * nx + my * ny) >= 0 ? 16 : -16; }; for (const l of R.lines) h += fsDim(l.a, l.b, dd(l.a, l.b));
      if (S.curP && R.p0 && R.mode === 'line') h += fsDim(R.p0, S.curP, 16);
      if (S.curP && R.p0 && R.mode === 'rect') { const c = R.fs ? fsRect(R.p0, S.curP) : [[R.p0[0], R.p0[1]], [S.curP[0], R.p0[1]], [S.curP[0], S.curP[1]], [R.p0[0], S.curP[1]]]; h += fsDim(c[0], c[1], -16) + fsDim(c[1], c[2], 16); } }
    if (R.arrow) { const a = R.arrow.a, b = R.arrow.b, col = R.selArrow ? RF_SEL : '#0e7490', A = sp2(a), B = sp2(b), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L; h += ln(a, b, col, R.selArrow ? 2 : 1.2) + '<path d="M' + B[0] + ' ' + B[1] + 'L' + (B[0] - ux * 14 - uy * 6) + ' ' + (B[1] - uy * 14 + ux * 6) + 'L' + (B[0] - ux * 14 + uy * 6) + ' ' + (B[1] - uy * 14 - ux * 6) + 'Z" fill="' + col + '"/>'; }
    if (S.curP) {
      if (R.mode === 'line' && R.p0) h += ln(R.p0, S.curP, RF_COL, 1.5, '6 4');
      if (isShp(R.mode) && R.mode !== 'rect' && R.sp && R.sp.length) { const sh = skPoints(R.mode, R.sp, S.curP); if (sh) { const P = sh.points; for (let i = 0; i + 1 < P.length; i++) h += ln(P[i], P[i + 1], RF_COL, 1.5, '6 4'); if (sh.closed) h += ln(P[P.length - 1], P[0], RF_COL, 1.5, '6 4'); } }
      if (R.mode === 'arrow' && R.p0) h += ln(R.p0, S.curP, '#0e7490', 1.5, '6 4');
      if (R.mode === 'rect' && R.p0) { const a = R.p0, b = S.curP, c0 = [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]], c = (R.fs ? fsRect(a, b) : rfRectPts(a, b)) || c0; if (R.ov) for (let i = 0; i < 4; i++) h += ln(c0[i], c0[(i + 1) % 4], '#9aa3b5', 1, '3 4'); for (let i = 0; i < 4; i++) h += ln(c[i], c[(i + 1) % 4], RF_COL, 1.5, '6 4'); }
      if (R.mode === 'walls') { const rp = S.curRaw || S.curP, w = rfWallAt(rp); if (w) { const e0 = rfWallLine(w, rp, 0), l = rfWallLine(w, rp); /* chỉ NÉT cạnh tường phát sáng (không tô mặt tường), đường offset sẽ tạo ra hiện nét đứt */ h += ln(e0.a, e0.b, '#22d3ee', 7, '', 0.35) + ln(e0.a, e0.b, '#06b6d4', 2.4); if (MD.dist(e0.a, l.a) > 1) h += ln(l.a, l.b, '#16a34a', 1.4, '8 5'); } }
    }
    return '<g style="pointer-events:none">' + h + '</g>' + (rfDrag || R.mode !== 'sel' ? snapMarkSvg(S.snap) : '');
  }
  const rfCenter = () => { const R = S.rf, pts = R.lines.flatMap((l) => [l.a, l.b]); if (!pts.length) return [0, 0]; return [pts.reduce((m, p) => m + p[0], 0) / pts.length, pts.reduce((m, p) => m + p[1], 0) / pts.length]; };
  const norm2 = (v) => { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; };
  /* thuộc tính trong chế độ phác thảo */
  function rfProps() {
    const R = S.rf, lvl = doc.levels.map((l) => '<option value="' + l.id + '"' + (l.id === R.base ? ' selected' : '') + '>' + esc(l.name) + ' (' + l.elev + ' mm)</option>').join(''), n = (k, v, st) => '<input type="number" data-rf="' + k + '" step="' + (st || 10) + '" value="' + (Math.round(v * 100) / 100) + '">';
    const selL0 = R.sel.map((i) => R.lines[i]).filter(Boolean); let h = '';
    if (selL0.length) { const l0 = selL0[0], d0 = selL0.every((l) => l.def); h += etype('Sketch', 'roof', '<Sketch> (' + selL0.length + ')') + psec('Constraints', prow('Defines Roof Slope', '<input type="checkbox" data-rf="seldef"' + (d0 ? ' checked' : '') + '>') + prow('Offset From Roof Base (mm)', n('seloff', l0.off || 0))) + psec('Dimensions', prow('Slope (°)', n('selslope', l0.slope, 1)) + prow('Slope (%)', f2(Math.tan(l0.slope * Math.PI / 180) * 100) + ' %', 'ro') + prow('Length (mm)', f2(MD.dist(l0.a, l0.b)), 'ro')); }
    else if (R.selArrow && R.arrow) h += etype('Sketch', 'roof', 'Slope Arrow') + psec('Constraints', prow('Offset at tail (mm)', n('arh0', R.arrow.h0 || 0))) + psec('Dimensions', prow('Slope (°)', n('arslope', R.arrow.slope, 1)) + prow('Length (mm)', f2(MD.dist(R.arrow.a, R.arrow.b)), 'ro'));
    h += etype('Roof', 'roof', R.id ? 'Edit Footprint' : 'Roof by Footprint') + psec('Constraints', prow('Base level', '<select data-rf="base">' + lvl + '</select>') + prow('Eave height offset (mm)', n('off', R.off)) + prow('Cutoff level', 'None', 'ro'))
      + psec('Construction', prow('Roof thickness (mm)', n('thick', R.thick)) + prow('Default slope (°)', n('slope', R.slope, 1)) + prow('Color', '<input type="color" data-rf="color" value="' + R.color + '">'));
    const nd = R.lines.filter((l) => l.def).length; h += psec('Sketch', prow('Boundary lines', R.lines.length, 'ro') + prow('Lines defining slope', nd, 'ro') + prow('Slope arrow', R.arrow ? 'Yes' : 'No', 'ro'));
    return h + '<p class="hintp">Modify mode: click a line (Shift = add) to change <b>Defines slope</b> / slope. Delete removes the selection. Esc leaves the draw tool. ✓ Finish creates the roof.</p>';
  }
  /* đổi độ dốc mặc định: các cạnh đang dùng độ dốc mặc định cũ (chưa chỉnh riêng) đổi theo → hình khối thay đổi ngay */
  function rfDefSlope(v) { const R = S.rf, old = R.slope; for (const l of R.lines) if (Math.abs((+l.slope || 0) - old) < 1e-6) l.slope = v; R.slope = v; }
  function rfProp(t) {
    const R = S.rf; if (!R) return; const k = t.dataset.rf, v = t.type === 'checkbox' ? t.checked : t.value, num = parseFloat(String(v).replace(',', '.'));
    if (k === 'base') R.base = +v; else if (k === 'color') R.color = v; else if (k === 'off' && Number.isFinite(num)) R.off = num; else if (k === 'thick' && num > 0) R.thick = num; else if (k === 'slope' && num > 0 && num < 80) { rfDefSlope(num); }
    else if (k === 'seldef') R.sel.forEach((i) => { if (R.lines[i]) R.lines[i].def = !!v; }); else if (k === 'selslope' && num > 0 && num < 80) R.sel.forEach((i) => { if (R.lines[i]) R.lines[i].slope = num; }); else if (k === 'seloff' && Number.isFinite(num)) R.sel.forEach((i) => { if (R.lines[i]) R.lines[i].off = num; });
    else if (k === 'arslope' && R.arrow && num > 0 && num < 80) R.arrow.slope = num; else if (k === 'arh0' && R.arrow && Number.isFinite(num)) R.arrow.h0 = num;
    syncRibbon(); renderProps(); redraw();
  }
  /* hình 3D của mái theo chu vi: các mặt phẳng dốc + đáy song song + thành mép mái */
  const polyArea2 = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; a += P[i][0] * q[1] - q[0] * P[i][1]; } return a / 2; };
  /* cắt đa giác bằng nửa mặt phẳng bên trái (left=true) / bên phải cạnh a→b */
  function clipHalf(P, a, b, left) {
    const sd = (q) => ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) * (left ? 1 : -1), out = [];
    for (let i = 0; i < P.length; i++) { const c = P[i], d = P[(i + 1) % P.length], sc = sd(c), sdd = sd(d); if (sc >= 0) out.push(c); if ((sc > 0 && sdd < 0) || (sc < 0 && sdd > 0)) { const t = sc / (sc - sdd); out.push([c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t]); } }
    return out;
  }
  function roofFpMesh(f, k) {
    const F = doc.roofFacets(f); if (!F || !F.facets.length) return false; const z = doc.floorZ(f), th = f.thick, P = F.P, n = P.length, pos = [], put = (a, b, c, out, tg) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, fl = nx * out[0] + ny * out[1] + nz * out[2] < 0, q = fl ? [a, c, b] : [a, b, c]; for (const p of q) (tg || pos).push(p[0] * MM, p[2] * MM, -p[1] * MM); };
    const hTop = (A, x, y) => th + A.h0 + A.t * (A.n[0] * x + A.n[1] * y + A.k), dz = (A) => th * Math.sqrt(1 + A.t * A.t);
    const hObjs = doc.holeObjs(f).filter((o) => o.pts && o.pts.length >= 3), holes = hObjs.map((o) => (polyArea2(o.pts) < 0 ? o.pts.slice().reverse() : o.pts)), hTris = [];
    /* lỗ By Face cắt VUÔNG GÓC với mặt host: mặt dưới của lỗ dịch theo -pháp tuyến × bề dày */
    const shiftOf = (o) => (o.fn ? [-th * o.fn[0], -th * o.fn[1]] : [0, 0]), holesB = holes.map((H, hi) => { const sh = shiftOf(hObjs[hi]); return H.map((q) => [q[0] + sh[0], q[1] + sh[1]]); }), triOf = (HH) => { const out = []; for (const H of HH) { const tr = T.ShapeUtils.triangulateShape(H.map((q) => new T.Vector2(q[0], q[1])), []); for (const t of tr) out.push(t.map((i2) => H[i2])); } return out; }, hTrisT = triOf(holes), hTrisB = triOf(holesB);
    const piecesOf = (V0, hT) => { let pcs = [V0]; for (const tr of hT) { const t = polyArea2(tr) < 0 ? tr.slice().reverse() : tr; const nx = []; for (const P0 of pcs) { let rem = P0; for (let e = 0; e < 3 && rem.length >= 3; e++) { const a = t[e], b = t[(e + 1) % 3], outs = clipHalf(rem, a, b, false); if (outs.length >= 3 && Math.abs(polyArea2(outs)) > 1) nx.push(outs); rem = clipHalf(rem, a, b, true); } } pcs = nx; } return pcs; };
    for (const fc of F.facets) { const A = fc.pl; for (const V of piecesOf(fc.poly, hTrisT)) for (let i = 1; i + 1 < V.length; i++) { const t3 = [V[0], V[i], V[i + 1]]; put(...t3.map((p) => [p[0], p[1], hTop(A, p[0], p[1])]), [0, 0, 1]); } for (const V of piecesOf(fc.poly, hTrisB)) for (let i = 1; i + 1 < V.length; i++) { const t3 = [V[0], V[i], V[i + 1]]; put(...t3.map((p) => [p[0], p[1], hTop(A, p[0], p[1]) - dz(A)]), [0, 0, -1]); } }
    const top = (x, y) => { let m = Infinity, A0 = null; for (const A of F.planes) { const h = hTop(A, x, y); if (h < m) { m = h; A0 = A; } } return [m, m - dz(A0)]; };
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], ts = [0, L]; for (const fc of F.facets) for (const q of fc.poly) { const t = (q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1], off = Math.abs((q[0] - a[0]) * d[1] - (q[1] - a[1]) * d[0]); if (off < 2 && t > 1 && t < L - 1) ts.push(t); } ts.sort((x, y) => x - y);
      const out = [d[1], -d[0], 0]; for (let j = 0; j + 1 < ts.length; j++) { if (ts[j + 1] - ts[j] < 1) continue; const p0 = [a[0] + d[0] * ts[j], a[1] + d[1] * ts[j]], p1 = [a[0] + d[0] * ts[j + 1], a[1] + d[1] * ts[j + 1]], h0 = top(p0[0], p0[1]), h1 = top(p1[0], p1[1]); put([p0[0], p0[1], h0[1]], [p1[0], p1[1], h1[1]], [p1[0], p1[1], h1[0]], out); put([p0[0], p0[1], h0[1]], [p1[0], p1[1], h1[0]], [p0[0], p0[1], h0[0]], out); } }
    const jambs = [];
    /* cạnh lỗ đi qua nóc/đường chéo (ranh giới các mặt mái) thì chia tại giao điểm: mỗi đoạn có mặt trên phẳng, thành lỗ bám đúng mặt mái */
    const splitEdge = (a, b) => { const ts = [0, 1], dx = b[0] - a[0], dy = b[1] - a[1];
      for (const fc of F.facets) for (let i = 0; i < fc.poly.length; i++) { const c = fc.poly[i], d = fc.poly[(i + 1) % fc.poly.length], ex = d[0] - c[0], ey = d[1] - c[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue; const t = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / den, u = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / den; if (t > 0.001 && t < 0.999 && u >= -0.001 && u <= 1.001) ts.push(t); }
      ts.sort((x, y) => x - y); const out = []; for (let i = 0; i + 1 < ts.length; i++) { if (ts[i + 1] - ts[i] < 1e-4) continue; out.push([[a[0] + dx * ts[i], a[1] + dy * ts[i]], [a[0] + dx * ts[i + 1], a[1] + dy * ts[i + 1]]]); } return out; };
    holes.forEach((H, hi) => { const jp = []; jambs.push(jp); for (let i = 0; i < H.length; i++) { const a = H[i], b = H[(i + 1) % H.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1 || !pinPoly([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], P)) continue; for (const [a1, b1] of splitEdge(a, b)) { const a = a1, b = b1, ha = top(a[0], a[1]), hb = top(b[0], b[1]), out = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L, 0], fn = hObjs[hi].fn, sh = shiftOf(hObjs[hi]), a2 = [a[0] + sh[0], a[1] + sh[1], fn ? ha[0] - th * fn[2] : ha[1]], b2 = [b[0] + sh[0], b[1] + sh[1], fn ? hb[0] - th * fn[2] : hb[1]]; put(a2, b2, [b[0], b[1], hb[0]], out, jp); put(a2, [b[0], b[1], hb[0]], [a[0], a[1], ha[0]], out, jp); } } });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); const on = esOn(k), mesh = new T.Mesh(geo, solidMat(f.color)); mesh.position.y = z.z0 * MM; Object.assign(mesh.userData, { key: k, on });
    if (on) { const mm = mesh.material; if (mm.color) mm.color.set(SEL_BLUE); if (mm.emissive) mm.emissive.set(0x1c3f8a); mm.transparent = true; mm.opacity = 0.82; } wallsGroup.add(mesh);
    const em = new T.LineBasicMaterial({ color: on ? 0x6aa6ff : edgeBase() }); if (styleOf() === 'wire' && S.view !== '3d') em.depthTest = false; let eg = new T.EdgesGeometry(geo, 8);
    if (holes.length) { /* bỏ các nét thừa do chia mặt mái quanh lỗ: chỉ giữ nét nằm trên biên lỗ hoặc biên mặt mái */
      const ep = eg.attributes.position, keep = [], onB = (q, poly) => { for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if (MD.dist(MD.nearestOnSeg(q, a, b), q) < 3) return true; } return false; };
      for (let i = 0; i + 1 < ep.count; i += 2) { const A = [ep.getX(i), ep.getY(i), ep.getZ(i)], B = [ep.getX(i + 1), ep.getY(i + 1), ep.getZ(i + 1)]; const allB = (poly) => [0.04, 0.3, 0.7, 0.96].every((t) => onB([(A[0] + (B[0] - A[0]) * t) / MM, -(A[2] + (B[2] - A[2]) * t) / MM], poly)); let ok = holes.some(allB) || allB(P); if (!ok) for (const fc of F.facets) if (allB(fc.poly)) { ok = true; break; } if (ok) keep.push(...A, ...B); }
      eg.dispose(); eg = new T.BufferGeometry(); eg.setAttribute('position', new T.Float32BufferAttribute(keep, 3)); }
    const ed = new T.LineSegments(eg, em); ed.visible = edgesOn() || !!on; ed.userData.ekey = k; ed.position.y = z.z0 * MM + 0.003; wallsGroup.add(ed);
    /* thành lỗ mở = vật thể riêng, chọn được (xóa thì mái liền lại) */
    hObjs.forEach((o, hi) => { const jp = jambs[hi]; if (!jp.length) return; const ok = 'g' + o.id, sel = esOn(ok), jg = new T.BufferGeometry(); jg.setAttribute('position', new T.Float32BufferAttribute(jp, 3)); jg.computeVertexNormals(); const jm = new T.Mesh(jg, solidMat(sel ? SEL_BLUE : f.color)); jm.position.y = z.z0 * MM; Object.assign(jm.userData, { key: ok, on: sel }); wallsGroup.add(jm);
      const je = new T.LineSegments(new T.EdgesGeometry(jg, 8), new T.LineBasicMaterial({ color: sel ? 0x2f6fdf : edgeBase() })); je.userData.ekey = ok; je.position.y = z.z0 * MM + 0.003; je.visible = edgesOn() || sel; wallsGroup.add(je); });
    return true;
  }
  /* nạp mái cũ vào phác thảo để sửa; mái không phải kiểu chu vi được chuyển sang dạng chu vi */
  function roofEditSel() { const f = S.esel && S.esel[0] === 'f' ? doc.floor(+S.esel.slice(1)) : null; if (!f || f.sub !== 'roof') return toast('Select a roof, then click Edit Footprint.', 'err'); rfStart(f); }
  /* thuộc tính mái đúng cấu trúc Revit: Constraints / Construction / Dimensions / Identity Data / Phasing (+ IFC Parameters thêm ở ngoài) */
  function roofRevitProps(E, H) {
    const { pn, ps, pt, pc, lvl } = H, F = E.form === 'fp' ? doc.roofFacets(E) : null; let mx = E.form === 'fp' ? 0 : (E.slope || 0), hi = 0, area = 0, vol = 0;
    if (F) { for (const A of F.planes) mx = Math.max(mx, Math.atan(A.t) * 180 / Math.PI); { const nt = doc.roofNet(E); area = nt.area; vol = nt.vol; } for (const fc of F.facets) { for (const q of fc.poly) hi = Math.max(hi, doc.roofHeightAt(E, q[0], q[1])); } }
    else { area = doc.floorArea(E); vol = area * E.thick; }
    const m2 = (v) => f2(v / 1e6) + ' m²', m3 = (v) => f2(v / 1e9) + ' m³', pk = '<input type="checkbox" data-ep="room"' + (E.room !== false ? ' checked' : '') + '>', dis = '<input type="checkbox" disabled>';
    let h = (E.form !== 'fp' ? psec('Roof shape', prow('Roof type', ps('form', [['flat', 'Flat'], ['shed', 'Shed (single slope)'], ['gable', 'Gable (A-shape)'], ['hip', 'Four-slope (hip)']], E.form || 'flat')) + prow('Slope (degrees)', pn('slope', E.slope || 0, 1)) + prow('Slope direction (degrees, 0 = +X)', pn('dir', E.dir || 0, 15))) : '')
      + etype('Basic Roof', 'roof', 'Generic - ' + Math.round(E.thick) + 'mm') + '<div class="psel1">Roofs (1)</div>'
      + psec('Constraints', prow('Base Level', ps('base', lvl, E.base)) + prow('Room Bounding', pk) + prow('Related to Mass', dis, 'dis') + prow('Base Offset From Level', pn('off', E.off)) + prow('Cutoff Level', 'None', 'ro') + prow('Cutoff Offset', '0.0', 'ro dis'))
      + psec('Construction', prow('Rafter Cut', 'Plumb Cut', 'ro') + prow('Fascia Depth', '0.0', 'ro dis') + prow('Maximum Ridge Height', f2(hi + E.thick), 'ro dis'))
      + psec('Dimensions', prow('Slope', f2(mx) + '°', 'ro') + prow('Thickness', f2(E.thick), 'ro dis') + prow('Volume', m3(vol), 'ro dis') + prow('Area', m2(area), 'ro dis'));
    const keep = pvMode; pvMode = true; try { h += psec('Identity Data', prow('Color', pc('color', E.color)) + prow('Mark', pt('mark', E.mark))) + psec('Phasing', prow('Phase Created', 'New Construction', 'ro') + prow('Phase Demolished', 'None', 'ro')); } finally { pvMode = keep; }
    return h;
  }
  function rfFpInfo(E) {
    const F = E.form === 'fp' ? doc.roofFacets(E) : null, n = F ? F.facets.length : 0; let mx = 0, hi = 0; if (F) { for (const A of F.planes) mx = Math.max(mx, Math.atan(A.t) * 180 / Math.PI); for (const fc of F.facets) for (const q of fc.poly) hi = Math.max(hi, doc.roofHeightAt(E, q[0], q[1])); }
    return psec('Roof shape', prow('Roof by', E.form === 'fp' ? 'Footprint' : 'Quick roof (' + esc(E.form || 'flat') + ')', 'ro') + prow('Sloped faces', n, 'ro') + prow('Max slope (°)', f2(mx), 'ro') + prow('Ridge rise above eave (mm)', Math.round(hi), 'ro') + prow('', '<button class="pbtn" id="rfEdit">Edit Footprint…</button>'));
  }
  document.addEventListener('click', (e) => { if (e.target.closest('#rfEdit')) roofEditSel(); });
  $('#optbar').addEventListener('change', (e) => {
    const t = e.target, R = S.rf; if (!R || !t.id || t.id.indexOf('optRf') !== 0) return; const num = parseFloat(String(t.value).replace(',', '.')), sl = R.sel.map((i) => R.lines[i]).filter(Boolean);
    if (t.id === 'optRfDef') { if (sl.length) sl.forEach((l) => { l.def = t.checked; }); else R.def = t.checked; } else if (t.id === 'optRfSlope' && num > 0 && num < 80) { if (sl.length) sl.forEach((l) => { l.slope = num; }); else rfDefSlope(num); }
    else if (t.id === 'optRfOv' && Number.isFinite(num)) R.ov = num; else if (t.id === 'optRfExt') R.ext = t.checked; syncRibbon(); renderProps(); redraw();
  });
  CMD.wcfinish = wcFinish; CMD.wccancel = () => setTool('select'); for (const k of ['rect', 'polygon', 'circle', 'ellipse']) CMD['shm' + k] = () => { S.shm = k; S.shpts = []; S.shp = null; syncRibbon(); syncTools(); redraw(); };
  for (const k of ['line', 'rect', 'polygon', 'circle', 'arc', 'ellipse', 'pellipse']) CMD['wc' + k] = () => { if (S.wc) { S.wc.mode = k; S.wc.pts = []; syncRibbon(); syncTools(); redraw(); } };
  CMD.wjoinA = () => { S.wjoin = 'yes'; syncRibbon(); toast('Auto Join: Join Status = Allow'); };
  /* ===== Massing & Site: Show Mass, Place Mass, 3D Sketch, Model by Face, Label Contours, Graded Region ===== */
  CMD.showMass = () => { S.massOn = S.massOn === false; rebuild(); renderAll(); syncTools(); redraw(); toast(S.massOn ? 'Mass shown.' : 'Mass hidden.'); };
  CMD.placeMass = () => sampleGo('Khoi_Mass');
  CMD.sketch3d = () => setTool('mline');
  for (const k of ['wall', 'curtain', 'floor', 'roof', 'topo']) CMD['mbf_' + k] = () => { S.mbf = k; if (S.view !== 'plan' && S.view !== '3d') setView('plan'); if (!doc.floors.some((f) => f.sub === 'mass')) toast('There is no Mass yet. Create one with In-Place Mass or Place Mass first.', 'err'); setTool('mbf'); };
  CMD.labelCont = () => { S.lcA = null; if (S.view !== 'plan') setView('plan'); setTool('lcont'); };
  CMD.gradedRegion = () => {
    const k = S.esel, f = k && k[0] === 'f' ? doc.floor(+k.slice(1)) : null; if (!f || f.sub !== 'topo') return toast('Select a Toposolid first (Modify), then click Graded Region.', 'err');
    let g; commit(() => { g = doc.addFloor(f.pts.map((q) => q.slice()), { base: f.base, off: f.off - 300, thick: f.thick, sub: 'topo', color: '#c9a24a', graded: true, src: f.id }); }); if (g) { S.esel = 'f' + g.id; renderAll(); toast('Graded Region created 300 mm below the original. Change its Offset; Properties shows the Cut / Fill volume.', 'ok'); }
  };
  function mbfPick(e) {
    let m = null, pt = null;
    if (S.view === 'plan') { const raw = groundAt(e); if (!raw) return; pt = raw; const ms = doc.floors.filter((f) => f.sub === 'mass' && f.base === S.planLevel && ph(f)); m = ms.filter((f) => pinPoly(raw, f.pts)).pop(); if (!m) { let bd = 12 * mmPerPx(raw); for (const f of ms) for (let i = 0; i < f.pts.length; i++) { const d = MD.dist(MD.nearestOnSeg(raw, f.pts[i], f.pts[(i + 1) % f.pts.length]), raw); if (d < bd) { bd = d; m = f; } } } }
    else { placeCamera(); setNdc(e); raycaster.setFromCamera(ndc, cam); const h = raycaster.intersectObjects(wallsGroup.children.filter((c) => c.isMesh), false)[0], key = h && h.object.userData.key; if (key && key[0] === 'f') { const f = doc.floor(+key.slice(1)); if (f && f.sub === 'mass') { m = f; pt = [h.point.x / MM, -h.point.z / MM]; } } }
    if (!m) return toast('Click on a Mass.', 'err');
    const z = doc.floorZv(m), lv = doc.level(m.base), kind = S.mbf, P = m.pts;
    if (kind === 'wall' || kind === 'curtain') {
      let best = null, bd = 1e18; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], q = MD.nearestOnSeg(pt, a, b), d = MD.dist(q, pt); if (d < bd && MD.dist(a, b) > 1) { bd = d; best = [a, b]; } } if (!best) return;
      let made = null; commit(() => { if (kind === 'wall') { const w = doc.addWall(best[0], best[1], S.cur); if (w) { applyWallOpts(w); w.base = m.base; w.baseOff = z.z0 - lv.elev; w.top = 'unc'; w.h = z.z1 - z.z0; made = w; } } else made = doc.addCurtain(best[0], best[1], { base: m.base, baseOff: z.z0 - lv.elev, h: z.z1 - z.z0 }); });
      toast(made ? (kind === 'wall' ? 'Wall' : 'Curtain System') + ' created on the Mass face (' + Math.round(z.z1 - z.z0) + ' mm high).' : 'Could not create (edge too short).', made ? 'ok' : 'err'); return;
    }
    const off = z.z1 - lv.elev, pr = kind === 'floor' ? Object.assign({ base: m.base, off }, doc.typeProps('floor', S.ftype)) : kind === 'roof' ? { base: m.base, off, sub: 'roof', thick: 150, color: '#b5654a' } : { base: m.base, off, sub: 'topo', thick: 1500, color: '#8aa968' };
    let f; commit(() => { f = doc.addFloor(P.map((q) => q.slice()), pr); }); toast(f ? ({ floor: 'Floor', roof: 'Roof', topo: 'Toposolid' }[kind]) + ' created on the top face of the Mass.' : 'Could not create.', f ? 'ok' : 'err');
  }
  function lcontPick(e) {
    const raw = groundAt(e); if (!raw) return; if (!S.lcA) { S.lcA = raw; syncTools(); return; }
    const A = S.lcA, B = raw; S.lcA = null; syncTools(); let n = 0, mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    commit(() => { for (const f of doc.floors) { if (f.sub !== 'topo' || !ph(f)) continue; let hit = false; for (let i = 0; i <= 24 && !hit; i++) hit = pinPoly([A[0] + (B[0] - A[0]) * i / 24, A[1] + (B[1] - A[1]) * i / 24], f.pts); if (!hit) continue; const zt = doc.floorZv(f).z1, tx = (zt >= 0 ? '+' : '−') + (Math.abs(zt) / 1000).toFixed(2); doc.addNote('text', { p: mid.slice(), base: S.planLevel, text: tx }); n++; mid = [mid[0], mid[1] - 400]; } });
    toast(n ? 'Labelled ' + n + ' contour(s).' : 'The line does not cross any toposolid.', n ? 'ok' : 'err');
  }
  function hostPick(e) {
    const o = doc.opening(S.phId), w = S.hoverW !== null ? doc.wall(S.hoverW) : null, g = groundAt(e); if (!o) { setTool('select'); return; }
    if (!w || !g) return toast('Click a wall to host the ' + (o.kind === 'door' ? 'door' : 'window') + '.', 'err');
    const t = doc.tOnWall(w, g); let ok = false; commit(() => { ok = doc.moveOpening(o.id, w.id, t); });
    if (!ok) { toast('The wall is too short or already occupied there.', 'err'); return; }
    const k = 'o' + o.id; setTool('select'); S.esel = k; S.sel = []; renderAll(); toast('Host changed.', 'ok');
  }
  canvas.addEventListener('pointerdown', (e) => { if (e.button === 0 && S.tool === 'pickhost') { e.stopImmediatePropagation(); e.preventDefault(); hostPick(e); return; } if (e.button !== 0 || (S.tool !== 'mbf' && S.tool !== 'lcont')) return; e.stopImmediatePropagation(); e.preventDefault(); if (S.tool === 'mbf') mbfPick(e); else lcontPick(e); }, true);
  CMD.roofFp = () => rfStart(null); CMD.editroof = roofEditSel; CMD.rffinish = rfFinish; CMD.rfcancel = () => rfCancel(false); CMD.rfdel = rfDelete;
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-rfm]'); if (b && S.rf) { S.rf.mode = b.dataset.rfm; S.rf.p0 = null; S.rf.first = null; S.rf.sp = null; syncRibbon(); renderProps(); redraw(); } });
  /* bắt điểm khi phác thảo mái: góc + cạnh mặt tường, đầu mút nét đã vẽ; sau đó mới tới snap thường */
  function rfSnap(e, raw) {
    const sn = snapPlan(e, raw); if (e.altKey) return sn; const tol = 12 * mmPerPx(raw), R = S.rf, near = tol * 6, segs = [], ends = [], cens = [];
    for (const w of doc.walls.filter(ph)) { if (w.bulge) { const A = doc.arcInfo(w); if (A) cens.push(A.c); continue; } const P = doc.wallPolygon(w); for (let i = 0; i < P.length; i++) { ends.push(P[i]); segs.push([P[i], P[(i + 1) % P.length]]); } }
    if (R) for (const l of R.lines) { ends.push(l.a, l.b); segs.push([l.a, l.b]); }
    for (const c of doc.columns.filter(ph)) cens.push(c.p);
    const pick = (arr, kind) => { let best = null, bd = tol; for (const q of arr) { const d = MD.dist(q, raw); if (d < bd) { bd = d; best = q; } } return best ? { p: best.slice(), kind } : null; };
    let r = pick(ends, 'end'); if (r) return r;
    const near2 = segs.filter(([a, b]) => MD.dist(MD.nearestOnSeg(raw, a, b), raw) < near); // chỉ xét đoạn gần con trỏ
    const ints = []; for (let i = 0; i < near2.length; i++) for (let j = i + 1; j < near2.length; j++) { const h = segInt(near2[i], near2[j]); if (h) ints.push(h); }
    r = pick(ints, 'int'); if (r) return r;
    r = pick(near2.map(([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), 'mid'); if (r) return r;
    r = pick(cens, 'cen'); if (r) return r;
    let eb = null, bd = tol; for (const [a, b] of near2) { const q = MD.nearestOnSeg(raw, a, b), d = MD.dist(q, raw); if (d < bd) { bd = d; eb = q; } }
    if (eb) return { p: eb.slice(), kind: 'line' }; return sn;
  }
  function segInt(s1, s2) { const [p, p2] = s1, [q, q2] = s2, r = [p2[0] - p[0], p2[1] - p[1]], t = [q2[0] - q[0], q2[1] - q[1]], den = r[0] * t[1] - r[1] * t[0]; if (Math.abs(den) < 1e-9) return null; const u = ((q[0] - p[0]) * t[1] - (q[1] - p[1]) * t[0]) / den, v = ((q[0] - p[0]) * r[1] - (q[1] - p[1]) * r[0]) / den; if (u < -1e-6 || u > 1 + 1e-6 || v < -1e-6 || v > 1 + 1e-6) return null; if ((u < 1e-6 || u > 1 - 1e-6) && (v < 1e-6 || v > 1 - 1e-6)) return null; return [p[0] + r[0] * u, p[1] + r[1] * u]; }
  /* biểu tượng bắt điểm kiểu AutoCAD: góc = vuông, giữa = tam giác, tâm = tròn, giao điểm = hình thoi */
  function snapMarkSvg(sn) {
    if (!sn || !S.curP) return ''; const q = sp2(S.curP), x = q[0], y = q[1], st = 'fill:none;stroke:#16c60c;stroke-width:2;vector-effect:non-scaling-stroke', lab = { end: 'Endpoint', mid: 'Midpoint', cen: 'Center', int: 'Intersection' }[sn.kind]; if (!lab) return '';
    const sh = sn.kind === 'end' ? '<rect x="' + (x - 6) + '" y="' + (y - 6) + '" width="12" height="12" style="' + st + '"/>' : sn.kind === 'mid' ? '<path d="M' + x + ' ' + (y - 7) + 'L' + (x + 7) + ' ' + (y + 6) + 'L' + (x - 7) + ' ' + (y + 6) + 'Z" style="' + st + '"/>' : sn.kind === 'cen' ? '<circle cx="' + x + '" cy="' + y + '" r="6.5" style="' + st + '"/>' : '<path d="M' + x + ' ' + (y - 8) + 'L' + (x + 6) + ' ' + y + 'L' + x + ' ' + (y + 8) + 'L' + (x - 6) + ' ' + y + 'Z" style="' + st + '"/>';
    return '<g style="pointer-events:none">' + sh + '<text x="' + (x + 12) + '" y="' + (y - 10) + '" style="font:11px sans-serif;fill:#0b6b05;paint-order:stroke;stroke:#fff;stroke-width:3px">' + lab + '</text></g>';
  }
  /* kéo (di chuyển) nét footprint đang chọn: nét đơn → tịnh tiến vuông góc, hai nét kề co giãn theo; nhiều nét / mũi tên dốc → tịnh tiến */
  let rfDrag = null;
  function rfApplyDrag(delta) {
    const R = S.rf, o = rfDrag.orig, L = R.lines; const sel = rfDrag.sel;
    if (sel.length === 1 && !rfDrag.arrow) {
      const i = sel[0], l0 = o.lines[i], d = norm2([l0.b[0] - l0.a[0], l0.b[1] - l0.a[1]]), n = [-d[1], d[0]], k = delta[0] * n[0] + delta[1] * n[1], a2 = [l0.a[0] + n[0] * k, l0.a[1] + n[1] * k], b2 = [l0.b[0] + n[0] * k, l0.b[1] + n[1] * k];
      L[i].a = a2; L[i].b = b2;
      o.lines.forEach((q, j) => { if (j === i) return; for (const end of ['a', 'b']) { const pt = q[end]; for (const [oe, ne] of [[l0.a, a2], [l0.b, b2]]) if (MD.dist(pt, oe) < 1) { const other = end === 'a' ? q.b : q.a, dq = norm2([pt[0] - other[0], pt[1] - other[1]]), h = lineHit(other, dq, a2, d); L[j][end] = h && MD.dist(h, ne) < 1e6 ? h : [pt[0] + n[0] * k, pt[1] + n[1] * k]; } } });
      return;
    }
    const moved = []; sel.forEach((i) => moved.push(o.lines[i].a, o.lines[i].b));
    L.forEach((l, j) => { const q = o.lines[j], sj = sel.includes(j); for (const end of ['a', 'b']) { const hit = sj || moved.some((m) => MD.dist(m, q[end]) < 1); l[end] = hit ? [q[end][0] + delta[0], q[end][1] + delta[1]] : q[end].slice(); } });
    if (rfDrag.arrow && o.arrow) { R.arrow.a = [o.arrow.a[0] + delta[0], o.arrow.a[1] + delta[1]]; R.arrow.b = [o.arrow.b[0] + delta[0], o.arrow.b[1] + delta[1]]; }
  }
  const lineHit = (p1, d1, p2, d2) => { const den = d1[0] * d2[1] - d1[1] * d2[0]; if (Math.abs(den) < 1e-6) return null; const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den; return [p1[0] + d1[0] * t, p1[1] + d1[1] * t]; };
  function rfOverSel(raw) { const R = S.rf; if (!R || R.mode !== 'sel') return false; if (R.sel.some((i) => R.lines[i] && rfScreenDist(raw, R.lines[i].a, R.lines[i].b) < 7)) return true; return !!(R.selArrow && R.arrow && rfScreenDist(raw, R.arrow.a, R.arrow.b) < 7); }
  /* Chế độ Modify trong sketch: bấm giữ lên nét (đã chọn hoặc chưa) để chọn và kéo; Ctrl/Shift+bấm thêm bớt; kéo trên vùng trống để quét chọn (trái→phải: nằm trọn; phải→trái: chạm) */
  const rfPt = (e) => { const R = S.rf; if (R.fs && S.view === '3d') { const q = fsPoint(e); return q ? { raw: q, p: q } : null; } if (S.view !== 'plan') return null; const raw = groundAt(e); if (!raw) return null; return { raw, p: rfSnap(e, raw).p }; };
  const rfNear = (raw) => { const R = S.rf; let bi = -1, bd = 9, ar = false; R.lines.forEach((l, i) => { const d = rfScreenDist(raw, l.a, l.b); if (d < bd) { bd = d; bi = i; } }); if (R.arrow && rfScreenDist(raw, R.arrow.a, R.arrow.b) < bd) { ar = true; bi = -1; } return { bi, ar }; };
  let rfBox = null;
  canvas.addEventListener('pointerdown', (e) => {
    const R = S.rf; if (S.tool !== 'rooffp' || !R || R.mode !== 'sel' || e.button !== 0) return; const add = e.shiftKey || e.ctrlKey, pt = rfPt(e); if (!pt) return; const { bi, ar } = rfNear(pt.raw);
    if (bi >= 0 || ar) { if (add) return; /* Ctrl/Shift + bấm: để rfClick thêm/bớt */
      if (!(ar ? R.selArrow : R.sel.includes(bi))) { R.sel = ar ? [] : [bi]; R.selArrow = ar; syncRibbon(); renderProps(); redraw(); }
      e.stopImmediatePropagation(); e.preventDefault(); rfDrag = { start: pt.p, sel: R.sel.slice(), arrow: R.selArrow, orig: JSON.parse(JSON.stringify({ lines: R.lines, arrow: R.arrow })), moved: false, hit: { bi, ar } }; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'move'; return; }
    e.stopImmediatePropagation(); e.preventDefault(); rfBox = { x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY, moved: false, add }; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  }, true);
  canvas.addEventListener('pointermove', (e) => {
    const R = S.rf; if (S.tool !== 'rooffp' || !R) return;
    if (rfBox) { e.stopImmediatePropagation(); rfBox.x1 = e.clientX; rfBox.y1 = e.clientY; if (!rfBox.moved && Math.hypot(rfBox.x1 - rfBox.x0, rfBox.y1 - rfBox.y0) < 5) return; rfBox.moved = true; const cr = canvas.getBoundingClientRect(), wnd = rfBox.x1 >= rfBox.x0; sbEl.hidden = false; sbEl.className = wnd ? 'win' : 'cross'; sbEl.style.left = Math.min(rfBox.x0, rfBox.x1) - cr.left + 'px'; sbEl.style.top = Math.min(rfBox.y0, rfBox.y1) - cr.top + 'px'; sbEl.style.width = Math.abs(rfBox.x1 - rfBox.x0) + 'px'; sbEl.style.height = Math.abs(rfBox.y1 - rfBox.y0) + 'px'; return; }
    if (rfDrag) { e.stopImmediatePropagation(); const pt = rfPt(e); if (!pt) return; const dl = [pt.p[0] - rfDrag.start[0], pt.p[1] - rfDrag.start[1]]; if (Math.hypot(dl[0], dl[1]) > 1 || rfDrag.moved) { rfDrag.moved = true; rfApplyDrag(dl); renderProps(); redraw(); } return; }
    if (R.fs && S.view === '3d') return; const raw = groundAt(e); if (!raw) return;
    canvas.style.cursor = rfOverSel(raw) ? MOVE_CUR : (R.mode === 'walls' ? 'default' : (drawCur() || toolCursor(S.tool) || (R.mode === 'sel' ? 'default' : 'crosshair')));
  }, true);
  const rfDragEnd = (e) => {
    if (rfBox) { const b = rfBox; rfBox = null; sbEl.hidden = true; try { canvas.releasePointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ } const R = S.rf; if (!R) return;
      if (!b.moved) { if (!b.add) { R.sel = []; R.selArrow = false; syncRibbon(); renderProps(); redraw(); } R.noClick = true; setTimeout(() => { if (S.rf) S.rf.noClick = false; }, 0); return; }
      const cr = canvas.getBoundingClientRect(), r = [Math.min(b.x0, b.x1) - cr.left, Math.min(b.y0, b.y1) - cr.top, Math.max(b.x0, b.x1) - cr.left, Math.max(b.y0, b.y1) - cr.top], wnd = b.x1 >= b.x0, inR = (q) => q[0] >= r[0] && q[0] <= r[2] && q[1] >= r[1] && q[1] <= r[3], hit = (a, c) => { const A = sp2(a), C = sp2(c); return wnd ? inR(A) && inR(C) : segHitsRect(A, C, r); };
      const ids = []; R.lines.forEach((l, i) => { if (hit(l.a, l.b)) ids.push(i); }); const arH = !!(R.arrow && hit(R.arrow.a, R.arrow.b));
      R.sel = b.add ? Array.from(new Set(R.sel.concat(ids))) : ids; R.selArrow = b.add ? (R.selArrow || arH) : arH; R.noClick = true; setTimeout(() => { if (S.rf) S.rf.noClick = false; }, 0); syncRibbon(); renderProps(); redraw(); return; }
    if (!rfDrag) return; const mv = rfDrag.moved, hh = rfDrag.hit; if (!mv && hh && S.rf.sel.length + (S.rf.selArrow ? 1 : 0) > 1) { S.rf.sel = hh.ar ? [] : [hh.bi]; S.rf.selArrow = hh.ar; } rfDrag = null; if (mv) { S.rf.noClick = true; setTimeout(() => { if (S.rf) S.rf.noClick = false; }, 0); } else { S.rf.noClick = true; setTimeout(() => { if (S.rf) S.rf.noClick = false; }, 0); } syncRibbon(); renderProps(); redraw();
  };
  canvas.addEventListener('pointerup', rfDragEnd, true); canvas.addEventListener('pointercancel', rfDragEnd, true);
  /* ===== Tab View kiểu Revit: Graphics · Presentation · Create · Sheet Composition · Windows ===== */
  Object.assign(ICONS, {
    vtpl: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 8h8M8 12h8M8 16h5"/>', vfilter: '<path d="M4 5h16l-6 8v6l-4-2v-4z"/>',
    vhid: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z" stroke-dasharray="3 2"/><path d="M4 8l8 4 8-4M12 12v8"/>', vrmh: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4"/>', vcut: '<path d="M4 18c4-10 8 4 16-8"/><path d="M4 21h16"/>',
    vrender: '<rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="9" cy="10" r="2"/><path d="M3 17l5-4 4 3 3-2 6 4"/>', vcloud: '<path d="M7 18a4 4 0 0 1-.5-8 5 5 0 0 1 9.6-1A4.5 4.5 0 0 1 17 18z"/>', vtwin: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M8 12h8M12 8v8"/>',
    vcallout: '<rect x="4" y="4" width="11" height="11" stroke-dasharray="3 2"/><path d="M15 15l5 5M16 20h4v-4"/>', vdraft: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 7l3 3"/>', vdup: '<rect x="4" y="4" width="11" height="11" rx="1"/><rect x="9" y="9" width="11" height="11" rx="1"/>',
    vsview: '<rect x="3" y="3" width="18" height="18"/><rect x="7" y="7" width="7" height="6"/><path d="M7 16h10"/>', vtblock: '<rect x="3" y="3" width="18" height="18"/><path d="M13 21v-5h8M13 18.5h8"/>', vrev: '<path d="M12 4l9 16H3z"/><path d="M12 10v5"/>',
    vguide: '<path d="M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16" stroke-dasharray="2 2"/>', vmatch: '<path d="M4 12h16" stroke-dasharray="4 2"/><path d="M8 6v12M16 6v12"/>', vvports: '<rect x="3" y="3" width="18" height="18"/><rect x="6" y="6" width="9" height="8" stroke-dasharray="2 1.5"/>',
    vswitch: '<rect x="3" y="5" width="12" height="10" rx="1"/><rect x="9" y="9" width="12" height="10" rx="1"/>', vclose: '<rect x="3" y="5" width="14" height="12" rx="1"/><path d="M9 9l6 6M15 9l-6 6" transform="translate(2 1)"/>', vtabs: '<path d="M3 8h6V5h6v3h6v11H3z"/>',
    vtile: '<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/>', vui: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 9h18M9 9v11"/>', vtheme: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
    vcam: '<rect x="3" y="7" width="13" height="10" rx="1"/><path d="M16 11l5-3v8l-5-3z"/>', vwalk: '<circle cx="12" cy="5" r="2"/><path d="M12 8v6l-3 6M12 14l3 6M8 11l4-2 4 2"/>', vcheck: '<path d="M5 12l5 5 9-10"/>'
  });
  const vTpls = () => (doc.mng.viewTpls = doc.mng.viewTpls || []);
  const TPL_KEYS = ['style', 'scale', 'detail', 'displayModel', 'vis', 'bg', 'shadows', 'hiddenLines', 'discipline', 'phaseFilter', 'phase', 'farOn', 'farOff', 'sun'];
  const vModal = (id, title, body, foot) => { const old = document.getElementById(id); if (old) old.remove(); const m = document.createElement('div'); m.id = id; m.className = 'modal'; m.innerHTML = '<div class="dlg" style="min-width:0;width:460px"><div class="dh">' + esc(title) + '<button class="x" data-vx="1">✕</button></div><div class="db" style="display:block;max-height:60vh;overflow:auto">' + body + '</div><div class="df">' + (foot || '') + '<button class="btn" data-vx="1">Close</button></div></div>'; document.body.appendChild(m); m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-vx]')) m.remove(); }); return m; };
  const tplProps = () => { const p = doc.viewProp(vkey()), o = {}; for (const k of TPL_KEYS) if (p[k] !== undefined && p[k] !== null) o[k] = JSON.parse(JSON.stringify(p[k])); return o; };
  const tplApply = (t) => { if (isSheet() || isSch()) return toast('Open a plan, 3D, elevation or section view first.', 'err'); commit(() => doc.setViewProp(vkey(), JSON.parse(JSON.stringify(t.props)))); toast('Applied template "' + t.name + '" to this view.', 'ok'); };
  function tplManage() {
    const list = vTpls(), body = () => list.length ? '<table style="width:100%">' + list.map((t) => '<tr><td style="padding:4px"><b>' + esc(t.name) + '</b><br><span style="color:#8a94a6;font-size:11px">' + Object.keys(t.props).length + ' properties</span></td><td style="padding:4px;text-align:right;white-space:nowrap"><button class="btn" data-ta="apply" data-id="' + t.id + '">Apply</button> <button class="btn" data-ta="ren" data-id="' + t.id + '">Rename</button> <button class="btn" data-ta="del" data-id="' + t.id + '">Delete</button></td></tr>').join('') + '</table>' : '<p style="color:#8a94a6">No view templates yet. Use Create Template From Current View.</p>';
    const m = vModal('vtplModal', 'Manage View Templates', '<div id="vtplBody">' + body() + '</div>', '<button class="btn" data-ta="new">Create from current view</button>');
    const re = () => { m.querySelector('#vtplBody').innerHTML = body(); };
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-ta]'); if (!b) return; const t = list.find((q) => String(q.id) === b.dataset.id), a = b.dataset.ta;
      if (a === 'apply' && t) { tplApply(t); m.remove(); } else if (a === 'del' && t) { commit(() => { list.splice(list.indexOf(t), 1); }); re(); } else if (a === 'ren' && t) { const n = window.prompt('Template name', t.name); if (n && n.trim()) { commit(() => { t.name = n.trim(); }); re(); } } else if (a === 'new') { m.remove(); CMD.vtplCreate(); } });
  }
  const tplPick = (title, cb) => { const list = vTpls(); if (!list.length) return toast('There is no view template yet. Use Create Template From Current View first.', 'err'); askForm(title, [{ k: 't', label: 'Template', type: 'select', options: list.map((t) => [t.id, t.name]), value: list[0].id }], (v) => { const t = list.find((q) => String(q.id) === String(v.t)); if (t) cb(t); }); };
  /* đặt view lên sheet: dùng cùng thuật toán tìm chỗ trống như nút "Place on sheet" */
  function placeOnSheet(sh, key) {
    const r = DR.sceneForView(doc, key); if (!r) return toast('The view cannot be placed on a sheet.', 'err');
    const q = DR.toSvgGroup(r.scene, r.scale), [W, H] = doc.sheetSize(sh), boxes = DR.sheetSvg(doc, sh, { clean: true }).boxes, w = Math.max(q.w, 40), h = q.h + 13; let pos = null;
    for (let y = 14; y + h <= H - 12 && !pos; y += 5) for (let x = 24; x + w <= W - 12 && !pos; x += 5) { if (!boxes.some((b) => x < b.x + b.w + 4 && x + w + 4 > b.x && y < b.y + b.h + 4 && y + h + 4 > b.y) && !(x + w > W - 10 - 184 && y + h > H - 10 - 60)) pos = [x, y]; }
    if (!pos) { pos = [25, 15]; toast('The sheet has no free space — drag the view or change the scale / paper size.', 'err'); }
    let vp; commit(() => { vp = doc.addViewport(sh.id, key, pos[0], pos[1], r.scale); }); if (!isSheet() || curSheet().id !== sh.id) setView('sheet:' + sh.id); S.vpSel = vp.id; renderAll(); vecRender(false); renderProps();
  }
  const pickSheet = (cb) => { if (isSheet()) return cb(curSheet()); if (!doc.sheets.length) return toast('There is no sheet yet. Use Sheet to create one.', 'err'); askForm('Sheet', [{ k: 's', label: 'Sheet', type: 'select', options: doc.sheets.map((x) => [x.id, x.number + ' – ' + x.name]), value: doc.sheets[0].id }], (v) => { const x = doc.sheet(+v.s); if (x) cb(x); }); };
  const tabGo = (n) => { const t = S.tabs[n]; if (!t) return; tabSave(); S.tab = -1; setView(t.view, false, t.view === 'plan' ? t.lv : 0); };
  Object.assign(MENUS, {
    vtpl: [{ label: 'Apply Template Properties...', ico: 'vtpl', cmd: 'vtplApply' }, { label: 'Create Template From Current View...', ico: 'vtpl', cmd: 'vtplCreate' }, { label: 'Manage View Templates...', ico: 'vtpl', cmd: 'vtplManage' }],
    v3dm: [{ label: '3D View', ico: 'cube', cmd: 'v3d' }, { label: 'Camera (perspective)', ico: 'vcam', cmd: 'vCamera' }, { label: 'Walkthrough', ico: 'vwalk', soon: true }],
    vplanm: [{ label: 'Floor Plan...', ico: 'plan', cmd: 'vplanPick' }, { label: 'Structural Plan', ico: 'plan', soon: true }, { label: 'Ceiling Plan', ico: 'plan', soon: true }, { label: 'Area Plan', ico: 'plan', soon: true }],
    vschm: Object.keys(MD.SCHED_NAME).map((c) => ({ label: MD.SCHED_NAME[c], ico: 'an_sched', cmd: 'vsch_' + c })),
    vuim: [{ label: 'Project Browser', ico: 'vui', cmd: 'vuBrowser' }, { label: 'Properties', ico: 'vui', cmd: 'vuProps' }, { label: 'Status Bar', ico: 'vui', cmd: 'vuStatus' }, { label: 'View Tabs', ico: 'vtabs', cmd: 'vuTabs' }],
    vthemem: [{ label: 'White', ico: 'vtheme', cmd: 'vthWhite' }, { label: 'Light Gray', ico: 'vtheme', cmd: 'vthGray' }, { label: 'Sky', ico: 'vtheme', cmd: 'vthSky' }]
  });
  const themeSet = (bg, nm) => { if (S.view !== '3d') setView('3d'); commit(() => doc.setViewProp('3d', { bg })); toast('3D canvas: ' + nm + '.', 'ok'); };
  Object.assign(CMD, {
    vtplManage: tplManage,
    vtplCreate: () => { if (isSheet() || isSch()) return toast('Open a plan, 3D, elevation or section view first.', 'err'); askForm('Create View Template', [{ k: 'name', label: 'Name', type: 'text', value: 'Template ' + (vTpls().length + 1) }], (v) => { const nm = (v.name || '').trim() || 'Template ' + (vTpls().length + 1); commit(() => { vTpls().push({ id: Date.now(), name: nm, props: tplProps() }); }); toast('Created view template "' + nm + '" from the current view.', 'ok'); }); },
    vtplApply: () => tplPick('Apply Template Properties', tplApply),
    showHidden: () => { if (isVec()) return toast('Open a plan, 3D or elevation view first.', 'err'); commit(() => doc.setViewProp(vkey(), { style: 'wire', hiddenLines: 'all' })); S.wire = true; syncTools(); redraw(); toast('Show Hidden Lines: wireframe on in this view.', 'ok'); },
    removeHidden: () => { if (isVec()) return toast('Open a plan, 3D or elevation view first.', 'err'); S.wire = false; commit(() => doc.setViewProp(vkey(), { style: 'hidden', hiddenLines: 'disc' })); syncTools(); redraw(); toast('Remove Hidden Lines: Hidden Line style in this view.', 'ok'); },
    vrender: () => { if (!renderer) return toast('3D is not available on this device.', 'err'); if (S.view !== '3d') setView('3d'); setTimeout(() => { const cv = renderer.domElement, a = cv.width / cv.height, W = 2400, pr = renderer.getPixelRatio(), sz = renderer.getSize(new T.Vector2()); const back = () => { renderer.setPixelRatio(pr); renderer.setSize(sz.x, sz.y, false); resize(); }; try { renderer.setPixelRatio(1); renderer.setSize(W, Math.round(W / a), false); redraw(); requestAnimationFrame(() => requestAnimationFrame(() => { cv.toBlob((b) => { back(); if (b) { download((doc.viewProp('3d').name || '3D') + '-render.png', b); toast('Rendered the 3D view to PNG (' + W + ' px wide).', 'ok'); } else toast('Render failed.', 'err'); }); })); } catch (er) { back(); toast('Render failed: ' + er.message, 'err'); } }, 80); },
    vCamera: () => { S.persp3d = true; if (S.view !== '3d') setView('3d'); syncTools(); renderAll(); toast('Perspective 3D view (camera) is on. Turn it off with Perspective in Display.', 'ok'); },
    vplanPick: () => { askForm('Floor Plan', [{ k: 'l', label: 'Level', type: 'select', options: doc.levels.map((l) => [l.id, l.name]), value: S.planLevel }], (v) => setView('plan', false, +v.l)); },
    vlegends: () => { S.bTab = 'legends'; renderBrowser(); toast('Legends: see the Legends list in the Project Browser. Place one with Annotate ▸ Legend.', 'ok'); },
    vschedPick: () => askForm('Schedule', [{ k: 'c', label: 'Category', type: 'select', options: Object.keys(MD.SCHED_NAME).map((c) => [c, MD.SCHED_NAME[c]]), value: 'rooms' }], (v) => { let sc; commit(() => { sc = doc.addSchedule(v.c); }); S.bTab = 'schedules'; setView('sch:' + sc.id); }),
    vsPlace: () => pickSheet((sh) => { const ch = viewChoices(); askForm('Place View on Sheet ' + sh.number, [{ k: 'v', label: 'View', type: 'select', options: ch.map(([v, l]) => [v, l + (doc.viewUsedOnSheet(v) ? ' (placed)' : '')]), value: ch[0][0] }], (v) => placeOnSheet(sh, v.v)); }),
    vsTitle: () => pickSheet((sh) => { if (!isSheet() || curSheet().id !== sh.id) setView('sheet:' + sh.id); if (S.noProps) { S.noProps = false; $('#props').style.display = ''; } renderProps(); toast('Edit the title block fields in the Properties panel (Project, Client, Drawn by, Date).', 'ok'); }),
    vsOpenVp: () => { const sh = curSheet(); if (!sh) return toast('Open a sheet and select a viewport first.', 'err'); const vp = sh.views.find((q) => q.id === S.vpSel); if (!vp) return toast('Click a viewport on the sheet first.', 'err'); const m = /^plan:(\d+)$/.exec(vp.view); if (m) setView('plan', false, +m[1]); else setView(vp.view); },
    vwSwitch: () => { if (S.tabs.length < 2) return toast('Only one view is open.', 'err'); tabGo((S.tab + 1) % S.tabs.length); },
    vwCloseInactive: () => { if (S.tabs.length < 2) return toast('There are no inactive views.', 'err'); tabSave(); const act = S.tabs[S.tab], n = S.tabs.length - 1; S.tabs = [act]; S.tab = 0; renderTabs(); toast('Closed ' + n + ' inactive view' + (n > 1 ? 's' : '') + '.', 'ok'); },
    vwTabs: () => { const el = $('#vtabs'); if (el) el.style.display = ''; S.noTabs = false; renderTabs(); toast('View tabs are shown (tabbed windows).', 'ok'); },
    vuBrowser: () => { const b = $('#browser'), sp = $('#splR'), off = b.style.display !== 'none'; b.style.display = off ? 'none' : ''; if (sp) sp.style.display = off ? 'none' : ''; resize(); },
    vuProps: () => { S.noProps = !S.noProps; $('#props').style.display = S.noProps ? 'none' : ''; const sp = $('#splL'); if (sp) sp.style.display = S.noProps ? 'none' : ''; resize(); },
    vuStatus: () => { const f = document.querySelector('footer.status'); if (f) f.style.display = f.style.display === 'none' ? '' : 'none'; resize(); },
    vuTabs: () => { const el = $('#vtabs'); if (el) el.style.display = el.style.display === 'none' ? '' : 'none'; resize(); },
    vwUI: () => toast('Use the ▾ arrow to show / hide Project Browser, Properties, Status Bar and View tabs.'),
    vwTheme: () => toast('Use the ▾ arrow to choose the 3D canvas color: White, Light Gray or Sky.'),
    vthWhite: () => themeSet('white', 'white'), vthGray: () => themeSet('gray', 'light gray'), vthSky: () => themeSet('sky', 'sky')
  });
  for (const c of Object.keys(MD.SCHED_NAME)) CMD['vsch_' + c] = () => { let sc; commit(() => { sc = doc.addSchedule(c); }); S.bTab = 'schedules'; setView('sch:' + sc.id); };

  /* ===== Model Line: bộ Draw chung (Line/Rectangle/Polygon/Circle/Arc), Chain, Offset, Radius, Line Style ===== */
  function mlStyleOpts() { return '<option value="">&lt;Lines&gt;</option>' + doc.mng.lineStyles.map((x) => '<option value="' + esc(x.name) + '"' + (S.mstyle === x.name ? ' selected' : '') + '>' + esc(x.name) + '</option>').join(''); }
  function mlStyleCss(m, cls) {
    const st = m.style && doc.mng.lineStyles.find((x) => x.name === m.style); if (!st) return m.color;
    const pat = doc.mng.linePatterns.find((x) => x.id === st.pat), da = pat && pat.segs && pat.segs.length ? pat.segs.map((x) => x[1] * 2).join(' ') : 'none';
    return st.color + ';stroke-dasharray:' + da + (/ sel| hv/.test(cls || '') ? '' : ';stroke-width:' + (1 + st.w * 0.5));
  }
  function mlProps() { const st = S.mstyle && doc.mng.lineStyles.find((x) => x.name === S.mstyle); return Object.assign({ base: S.planLevel }, st ? { style: st.name, color: st.color } : {}); }
  /* ===== BỘ DRAW CHUẨN (Draw kit) — đặc tả 13 công cụ: Line, Rectangle, Inscribed/Circumscribed Polygon, Circle,
     Start-End-Radius Arc, Center-ends Arc, Tangent End Arc, Fillet Arc, Spline, Ellipse, Partial Ellipse, Pick Lines.
     Mỗi hình = máy trạng thái click → (preview rubber-band) → COMMIT ra các "thực thể chuẩn":
       {type:'line',a,b} · {type:'rect',points} · {type:'polygon',n,points} · {type:'circle',c,r} · {type:'arc',c,r,a0,sw,a,b,via}
       {type:'ellipse',c,a,b,rot} · {type:'pellipse',c,a,b,rot,sg} · {type:'spline',pts}
     Tool chỉ đăng ký dkReg(id, {cls, add(a,b), find(id), list(), radius, chain, shapes}); bộ Draw lo toàn bộ phần còn lại.
     Phím: số + Enter = khóa độ dài/bán kính · Enter/Esc = chốt Spline · Esc = hủy · Space = đổi chiều cung tâm-điểm đầu-điểm cuối. ===== */
  const dkReg = (id, cfg) => { DKCFG[id] = cfg; };
  const DKSH = [['Line', 'line', 'Line'], ['Rectangle', 'rect', 'Rectangle'], ['Inscribed Polygon', 'polygon', 'Inscribed Polygon'], ['Circumscribed Polygon', 'cpolygon', 'Circumscribed Polygon'], ['Circle', 'circle', 'Circle'],
    ['Start-End-Radius Arc', 'arc', 'Start-End-Radius Arc'], ['Center-ends Arc', 'arcce', 'Center-ends Arc'], ['Tangent End Arc', 'arctan', 'Tangent End Arc'], ['Fillet Arc', 'fillet', 'Fillet Arc'], ['Spline', 'spline', 'Spline'],
    ['Ellipse', 'ellipse', 'Ellipse'], ['Partial Ellipse', 'pellipse', 'Partial Ellipse'], ['Pick Lines', 'pick', 'Pick Lines']];
  const DKNEED = { rect: 2, polygon: 2, cpolygon: 2, circle: 2, arc: 3, arcce: 3, arctan: 2, ellipse: 3, pellipse: 3 };
  const DKHINT = {
    line: ['Click the line start point (type a length + Enter to lock it).', 'Click the next point (click the first point to close, Esc to finish).'],
    rect: ['Click the first corner.', 'Click the opposite corner.'], polygon: ['Click the center.', 'Click a vertex (sets radius and rotation; type a radius + Enter).'],
    cpolygon: ['Click the center.', 'Click the midpoint of an edge (sets the apothem; type a value + Enter).'], circle: ['Click the center.', 'Click a point on the circle (type a radius + Enter).'],
    arc: ['Click the arc start point.', 'Click the arc end point.', 'Move to set the radius / curve side, then click.'], arcce: ['Click the arc center.', 'Click the arc start (sets the radius).', 'Click the arc end (Space = reverse direction).'],
    arctan: ['Click an endpoint of an existing line to continue tangentially.', 'Click the arc end point.'], fillet: ['Click the first line.', 'Click the second line.', 'Move to set the fillet radius, then click.'],
    spline: ['Click the first control point.', 'Click the next control point (Enter or Esc to finish).'], ellipse: ['Click the center.', 'Click the end of the first semi-axis.', 'Click to set the second semi-axis.'],
    pellipse: ['Click the first end of the main axis.', 'Click the other end of the main axis.', 'Click to set the height / side.'], pick: ['Hover over a line, edge or axis and click to pick it (Offset sets the distance).']
  };
  function dkOf(id) { return DKS[id] || (DKS[id] = { shape: 'line', chain: !DKCFG[id] || DKCFG[id].chain !== false, off: 0, radOn: false, rad: 1000, sides: 6, pts: null, last: null, first: null, lastId: null, num: '', flip: false, tan: null, f1: null, f2: null }); }
  function dkBusy() { for (const k of Object.keys(DKS)) { const q = DKS[k]; if (q.pts || q.last || q.f1) return true; } return false; }
  const dkRef = (id) => (DKS[id] && DKS[id].last) || null;
  function dkReset(id) { for (const k of id ? [id] : Object.keys(DKS)) { const q = DKS[k]; if (q) { q.pts = null; q.last = null; q.first = null; q.lastId = null; q.num = ''; q.tan = null; q.f1 = null; q.f2 = null; } } }
  const dkShapes = (id) => (DKCFG[id].shapes || DKSH.map((x) => x[1]));
  const dkDrawBtns = (id) => { const all = DKSH.filter((x) => dkShapes(id).includes(x[1])), cols = []; all.forEach(([label, k, title], i) => { (cols[i % 5] = cols[i % 5] || { stack: [] }).stack.push({ label, ico: 'dw_' + k, title, dkshape: id + ':' + k, ic: true }); }); return cols.concat([{ html: '<div class="galar"><i>▲</i><i>▼</i><i>▾</i></div>' }]); };
  const dkPanel = (id) => ({ label: 'Draw', cls: 'gal', btns: dkDrawBtns(id) });
  Object.assign(ICONS, { dkfillet: '<path d="M4 4v10a6 6 0 0 0 6 6h10"/><path d="M4 4h0M20 20h0" stroke-linecap="round"/>' });
  function dkOptionsHtml(id) {
    const q = dkOf(id), c = DKCFG[id], sh = q.shape, at = (k) => 'data-dko="' + id + ':' + k + '"';
    const radOk = c.radius && ((sh === 'line' && q.chain) || sh === 'arc' || sh === 'fillet');
    return (sh === 'line' && c.chain !== false && dkShapes(id).includes('line') ? '<label class="ck"><input type="checkbox" ' + at('chain') + (q.chain ? ' checked' : '') + '> Chain</label>' : '')
      + ((sh === 'polygon' || sh === 'cpolygon') ? '<label>Sides: <input ' + at('sides') + ' type="number" min="3" max="64" value="' + q.sides + '"></label>' : '')
      + '<label>Offset: <input ' + at('off') + ' type="number" step="10" value="' + q.off + '"> mm</label>'
      + '<label class="ck"><input type="checkbox" ' + at('radOn') + (radOk ? '' : ' disabled') + (q.radOn && radOk ? ' checked' : '') + '> Radius:</label><input ' + at('rad') + ' type="number" step="50" min="1" size="5" value="' + q.rad + '"' + (radOk ? '' : ' disabled') + '>'
      + (sh === 'pick' ? '<label class="ck" title="Lock to the source line (needs the constraint system, not available yet)"><input type="checkbox" disabled> Lock</label>' : '');
  }
  function dkHint(id) { const q = dkOf(id), h = DKHINT[q.shape] || [''], n = q.shape === 'line' ? (q.last ? 1 : 0) : q.shape === 'fillet' ? (q.f2 ? 2 : q.f1 ? 1 : 0) : (q.pts || []).length; return h[Math.min(n, h.length - 1)]; }
  /* ---- hình học ---- */
  const TAU = 2 * Math.PI, dkNorm = (x) => ((x % TAU) + TAU) % TAU, dkUnit = (a, b) => { const L = MD.dist(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  function dkArc(C, r, a0, sw) { const at = (t) => [C[0] + r * Math.cos(t), C[1] + r * Math.sin(t)]; return { type: 'arc', c: C, r, a0, sw, a: at(a0), b: at(a0 + sw), via: at(a0 + sw / 2) }; }
  function dkPoly(n, C, R, th0) { const o = []; for (let k = 0; k < n; k++) o.push([C[0] + R * Math.cos(th0 + k * TAU / n), C[1] + R * Math.sin(th0 + k * TAU / n)]); return o; }
  function dkSpline(P, N) { /* Catmull-Rom đi qua mọi điểm điều khiển */ if (P.length < 2) return P.slice(); const Q = [P[0]].concat(P, [P[P.length - 1]]), out = [P[0]]; for (let i = 1; i < Q.length - 2; i++) { const p0 = Q[i - 1], p1 = Q[i], p2 = Q[i + 1], p3 = Q[i + 2]; for (let j = 1; j <= N; j++) { const t = j / N, t2 = t * t, t3 = t2 * t, f = (k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3); out.push([f(0), f(1)]); } } return out; }
  function dkInt(a1, b1, a2, b2) { const r = [b1[0] - a1[0], b1[1] - a1[1]], s = [b2[0] - a2[0], b2[1] - a2[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-9) return null; const t = ((a2[0] - a1[0]) * s[1] - (a2[1] - a1[1]) * s[0]) / den; return [a1[0] + r[0] * t, a1[1] + r[1] * t]; }
  /* fillet giữa hai đường thẳng (a,b mỗi đường): trả về điểm tiếp xúc, đầu mút cần cắt và cung; R=0 → chỉ trả giao điểm/giới hạn */
  function dkFilletGeom(L1, L2, R, cur) {
    const I = dkInt(L1.a, L1.b, L2.a, L2.b); if (!I) return { err: 'parallel' };
    const e1 = MD.dist(L1.a, I) <= MD.dist(L1.b, I) ? 'a' : 'b', e2 = MD.dist(L2.a, I) <= MD.dist(L2.b, I) ? 'a' : 'b', f1 = e1 === 'a' ? L1.b : L1.a, f2 = e2 === 'a' ? L2.b : L2.a;
    if (MD.dist(I, f1) < 1 || MD.dist(I, f2) < 1) return { err: 'degenerate' }; const v1 = dkUnit(I, f1), v2 = dkUnit(I, f2), th = Math.acos(Math.max(-1, Math.min(1, v1[0] * v2[0] + v1[1] * v2[1])));
    if (!(th > 0.05 && th < Math.PI - 0.05)) return { err: 'angle' }; const tmax = Math.min(MD.dist(I, f1), MD.dist(I, f2)), rmax = tmax * Math.tan(th / 2); let ux = v1[0] + v2[0], uy = v1[1] + v2[1]; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
    let r = R; if (!(r > 0)) { const dc = cur ? (cur[0] - I[0]) * ux + (cur[1] - I[1]) * uy : 0; r = dc * Math.sin(th / 2); } if (!(r >= 1)) return { err: 'radius', I, e1, e2 }; if (r > rmax + 0.5) return { err: 'big', I, e1, e2, rmax };
    const t = r / Math.tan(th / 2), T1 = [I[0] + v1[0] * t, I[1] + v1[1] * t], T2 = [I[0] + v2[0] * t, I[1] + v2[1] * t], dc2 = r / Math.sin(th / 2), C = [I[0] + ux * dc2, I[1] + uy * dc2];
    const a1 = Math.atan2(T1[1] - C[1], T1[0] - C[0]), a2 = Math.atan2(T2[1] - C[1], T2[0] - C[0]); let sw = a2 - a1; while (sw > Math.PI) sw -= TAU; while (sw < -Math.PI) sw += TAU;
    return { I, e1, e2, T1, T2, arc: dkArc(C, r, a1, sw), r, rmax };
  }
  /* ---- nguồn nét để Pick Lines / Fillet / Tangent: nét của chính tool + tường + lưới + mặt phẳng tham chiếu + sàn ---- */
  function dkSources(id) {
    const out = [], add = (a, b, kind, obj) => { if (a && b && MD.dist(a, b) > 1) out.push({ a, b, kind, obj }); }, c = DKCFG[id];
    if (c.list) for (const o of c.list()) add(o.a, o.b, 'own', o);
    for (const w of doc.walls.filter(ph)) { if (w.bulge) continue; const P = doc.wallPolygon(w); for (let i = 0; i < P.length; i++) add(P[i], P[(i + 1) % P.length], 'wall'); add(w.a, w.b, 'wall'); }
    for (const g of doc.grids) if (g.kind === 'line') add(g.a, g.b, 'grid'); for (const r of doc.refs.filter((x) => x.base === S.planLevel)) add(r.a, r.b, 'ref');
    for (const m of doc.mlines.filter(ph)) if (!(c.list && id === 'mline')) add(m.a, m.b, 'mline'); for (const m of doc.seps.filter(ph)) if (!(c.list && id === 'sep')) add(m.a, m.b, 'sep');
    for (const f of doc.floors.filter(ph)) { const P = f.pts; if (P && P.length > 2) for (let i = 0; i < P.length; i++) add(P[i], P[(i + 1) % P.length], 'floor'); }
    return out;
  }
  function dkHover(id, raw, own) {
    if (!raw) return null; const tol = 12 * mmPerPx(raw); let best = null, bd = tol; for (const s of dkSources(id)) { if (own && s.kind !== 'own') continue; const q = MD.nearestOnSeg(raw, s.a, s.b), d = MD.dist(q, raw); if (d < bd) { bd = d; best = s; } } return best;
  }
  function dkTan(id, p) {
    let best = null, bd = 250; for (const s of dkSources(id)) if (s.kind === 'own') for (const [e, o] of [[s.a, s.b], [s.b, s.a]]) { const d = MD.dist(e, p); if (d < bd) { bd = d; best = dkUnit(o, e); } }
    return best || tanAt(p);
  }
  /* ---- tính hình: trả {ents, guide} (ents = thực thể chuẩn khi đủ điểm; guide = nét phụ khi chưa đủ) ---- */
  function dkGeom(id, q, cur) {
    const sh = q.shape, P = q.pts || [], a = P[0], n = Math.max(3, q.sides | 0), none = { ents: [], guide: a ? [[a, cur]] : [] };
    if (sh === 'rect') { if (!a) return none; if (Math.abs(cur[0] - a[0]) < 1 || Math.abs(cur[1] - a[1]) < 1) return none; return { ents: [{ type: 'rect', points: [a, [cur[0], a[1]], cur, [a[0], cur[1]]] }], guide: [] }; }
    if (sh === 'polygon') { const R = MD.dist(a, cur); if (!a || R < 1) return none; return { ents: [{ type: 'polygon', n, points: dkPoly(n, a, R, ang(a, cur)) }], guide: [[a, cur]] }; }
    if (sh === 'cpolygon') { const r = MD.dist(a, cur); if (!a || r < 1) return none; const phi = ang(a, cur); return { ents: [{ type: 'polygon', n, points: dkPoly(n, a, r / Math.cos(Math.PI / n), phi + Math.PI / n) }], guide: [[a, cur]] }; }
    if (sh === 'circle') { const R = MD.dist(a, cur); if (!a || R < 1) return none; return { ents: [{ type: 'circle', c: a, r: R }], guide: [[a, cur]] }; }
    if (sh === 'arc') {
      if (P.length < 2) return none; const A = P[0], B = P[1], c = MD.dist(A, B); if (c < 1) return none; const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], nr = [-(B[1] - A[1]) / c, (B[0] - A[0]) / c]; let h = (cur[0] - M[0]) * nr[0] + (cur[1] - M[1]) * nr[1]; const sg = h >= 0 ? 1 : -1;
      if (q.radOn) { const R0 = Math.max(q.rad, c / 2 + 0.01); h = sg * (R0 - Math.sqrt(R0 * R0 - c * c / 4)); }
      if (Math.abs(h) < 1) return { ents: [{ type: 'line', a: A, b: B }], guide: [] };
      const R = (c * c / 4 + h * h) / (2 * Math.abs(h)), apex = [M[0] + nr[0] * h, M[1] + nr[1] * h], C = [apex[0] - nr[0] * sg * R, apex[1] - nr[1] * sg * R], a0 = ang(C, A), a1 = ang(C, B), av = ang(C, apex); let sw = dkNorm(a1 - a0); if (dkNorm(av - a0) > sw) sw -= TAU;
      return { ents: [dkArc(C, R, a0, sw)], guide: [] };
    }
    if (sh === 'arcce') {
      if (P.length < 2) return { ents: [], guide: a ? [[a, cur]] : [] }; const S0 = P[1], r = MD.dist(a, S0), a0 = ang(a, S0); if (r < 1 || MD.dist(a, cur) < 1) return { ents: [], guide: [[a, S0]] };
      let sw = dkNorm(ang(a, cur) - a0); if (sw < 0.01) return { ents: [], guide: [[a, S0]] }; if (q.flip) sw -= TAU; return { ents: [dkArc(a, r, a0, sw)], guide: [[a, S0], [a, cur]] };
    }
    if (sh === 'arctan') {
      if (!a || !q.tan) return none; const t = q.tan, nr = [-t[1], t[0]], d = [cur[0] - a[0], cur[1] - a[1]], dn = d[0] * nr[0] + d[1] * nr[1]; if (MD.dist(a, cur) < 1) return none; if (Math.abs(dn) < 1) return { ents: [{ type: 'line', a, b: cur }], guide: [] };
      const r = (d[0] * d[0] + d[1] * d[1]) / (2 * dn), C = [a[0] + nr[0] * r, a[1] + nr[1] * r], a0 = ang(C, a); let sw = dkNorm(ang(C, cur) - a0); if (r < 0) sw -= TAU; return { ents: [dkArc(C, Math.abs(r), a0, sw)], guide: [] };
    }
    if (sh === 'spline') { const ctrl = P.concat([cur]); return { ents: P.length >= 1 ? [{ type: 'spline', pts: ctrl }] : [], guide: [] }; }
    if (sh === 'ellipse') {
      if (P.length < 2) return { ents: [], guide: a ? [[a, cur]] : [] }; const p1 = P[1], ra = MD.dist(a, p1); if (ra < 1) return none; const u = dkUnit(a, p1), v = [-u[1], u[0]], b = Math.abs((cur[0] - a[0]) * v[0] + (cur[1] - a[1]) * v[1]);
      if (b < 1) return { ents: [], guide: [[a, p1]] }; return { ents: [{ type: 'ellipse', c: a, a: ra, b, rot: Math.atan2(u[1], u[0]) }], guide: [[a, p1]] };
    }
    if (sh === 'pellipse') {
      if (P.length < 2) return { ents: [], guide: a ? [[a, cur]] : [] }; const A = P[0], B = P[1], L = MD.dist(A, B); if (L < 1) return none; const C = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], u = dkUnit(A, B), v = [-u[1], u[0]], h = (cur[0] - C[0]) * v[0] + (cur[1] - C[1]) * v[1];
      if (Math.abs(h) < 1) return { ents: [], guide: [[A, B]] }; return { ents: [{ type: 'pellipse', c: C, a: L / 2, b: Math.abs(h), rot: Math.atan2(u[1], u[0]), sg: h >= 0 ? 1 : -1 }], guide: [[A, B]] };
    }
    return none;
  }
  /* thực thể chuẩn → đa tuyến (điểm + đóng/mở) */
  function dkEntPts(en) {
    if (en.type === 'line') return { pts: [en.a, en.b], closed: false };
    if (en.type === 'rect' || en.type === 'polygon') return { pts: en.points, closed: true };
    if (en.type === 'circle') return { pts: dkPoly(48, en.c, en.r, 0), closed: true };
    if (en.type === 'arc') { const n = Math.max(6, Math.ceil(Math.abs(en.sw) / (Math.PI / 36))), o = []; for (let i = 0; i <= n; i++) o.push(i === 0 ? en.a : i === n ? en.b : [en.c[0] + en.r * Math.cos(en.a0 + en.sw * i / n), en.c[1] + en.r * Math.sin(en.a0 + en.sw * i / n)]); return { pts: o, closed: false }; }
    if (en.type === 'ellipse' || en.type === 'pellipse') {
      const cs = Math.cos(en.rot), sn = Math.sin(en.rot), full = en.type === 'ellipse', N = 64, o = [];
      for (let i = 0; i < (full ? N : N + 1); i++) { const t = full ? TAU * i / N : Math.PI * i / N, x = full ? en.a * Math.cos(t) : -en.a * Math.cos(t), y = (full ? 1 : en.sg) * en.b * Math.sin(t); o.push([en.c[0] + x * cs - y * sn, en.c[1] + x * sn + y * cs]); }
      return { pts: o, closed: full };
    }
    if (en.type === 'spline') return { pts: dkSpline(en.pts, 12), closed: false };
    return { pts: [], closed: false };
  }
  /* offset: đa tuyến kín → offset góc nhọn (miter) ra phía ngoài khi Offset > 0; đa tuyến hở → dịch từng đoạn về bên trái hướng vẽ */
  function dkOffsetPoly(pts, off, closed) {
    if (!off) return pts.map((p) => p.slice()); const n = pts.length;
    if (!closed) { const o = []; for (let i = 0; i < n - 1; i++) { const [A, B] = dkOffsetSeg(pts[i], pts[i + 1], off); if (i === 0) o.push(A); else { const prevB = o[o.length - 1], I = dkInt(dkOffsetSeg(pts[i - 1], pts[i], off)[0], prevB, A, B); o.push(I && MD.dist(I, pts[i]) < Math.abs(off) * 4 ? I : A); } if (i === n - 2) o.push(B); } return o; }
    let ar = 0; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; ar += p[0] * q[1] - q[0] * p[1]; } const s = ar > 0 ? -1 : 1; /* phía ngoài */
    const E = []; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], L = MD.dist(p, q) || 1, nr = [-(q[1] - p[1]) / L * s, (q[0] - p[0]) / L * s]; E.push([[p[0] + nr[0] * off, p[1] + nr[1] * off], [q[0] + nr[0] * off, q[1] + nr[1] * off]]); }
    return pts.map((p, i) => { const e0 = E[(i + n - 1) % n], e1 = E[i], I = dkInt(e0[0], e0[1], e1[0], e1[1]); return I && MD.dist(I, p) < Math.abs(off) * 6 ? I : e1[0]; });
  }
  function dkEntSegs(id, en) { const { pts, closed } = dkEntPts(en), P = dkOffsetPoly(pts, dkOf(id).off, closed), o = []; for (let i = 0; i < (closed ? P.length : P.length - 1); i++) { if (MD.dist(P[i], P[(i + 1) % P.length]) > 0.5) o.push([P[i], P[(i + 1) % P.length]]); } return o; }
  function dkOffsetSeg(a, b, off) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!off || L < 1) return [a, b]; const n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; return [[a[0] + n[0] * off, a[1] + n[1] * off], [b[0] + n[0] * off, b[1] + n[1] * off]]; }
  const dkAdd = (id, a, b) => { const [A, B] = dkOffsetSeg(a, b, dkOf(id).off); return DKCFG[id].add(A, B); };
  /* ---- Line + Chain + Radius (bo góc giữa hai đoạn liên tiếp) ---- */
  function dkSeg(id, a, b) {
    const q = dkOf(id), c = DKCFG[id], r = c.radius && q.radOn && q.chain && !q.off ? q.rad : 0, prev = q.lastId && c.find ? c.find(q.lastId) : null; let start = a;
    if (r > 0 && prev) { const f = dkFilletGeom({ a: prev.a, b: prev.b }, { a: a, b: b }, r); if (f && !f.err) { prev.b = f.T1; for (const [p0, p1] of dkEntSegs0(f.arc)) c.add(p0, p1); start = f.T2; } }
    const m = r > 0 ? c.add(start, b) : dkAdd(id, start, b); q.lastId = m ? m.id : null; return m;
  }
  const dkEntSegs0 = (en) => { const { pts } = dkEntPts(en), o = []; for (let i = 0; i < pts.length - 1; i++) o.push([pts[i], pts[i + 1]]); return o; };
  function dkCommit(id, ents) { const c = DKCFG[id]; if (!ents.length) return renderAll(); commit(() => { for (const en of ents) for (const [a, b] of dkEntSegs(id, en)) c.add(a, b); }); }
  /* ---- một bước click (điểm đã snap p; raw = chuột chưa snap) ---- */
  function dkStep(id, p, raw) {
    const c = DKCFG[id], q = dkOf(id), sh = q.shape; q.num = '';
    if (sh === 'line') {
      if (!q.last) { q.last = p; q.first = p; q.lastId = null; return; } const a0 = q.last; if (MD.dist(a0, p) < 1) return; commit(() => { dkSeg(id, a0, p); });
      if (!q.chain || (q.first && MD.dist(p, q.first) < 1)) { q.last = null; q.first = null; q.lastId = null; } else q.last = p; return;
    }
    if (sh === 'pick') {
      const h = dkHover(id, raw || p); if (!h) return toast('Hover over a line, edge or axis, then click.', 'err'); const r = dkPickSeg(q, h, raw || p); commit(() => { c.add(r[0], r[1]); }); return;
    }
    if (sh === 'fillet') {
      if (!c.list) return toast('Fillet Arc is not available for this tool.', 'err');
      if (!q.f1 || !q.f2) { const h = dkHover(id, raw || p, true); if (!h) return toast('Click one of the lines you drew (not a wall or axis).', 'err'); if (!q.f1) { q.f1 = { id: h.obj.id }; q.last = p; return; } if (h.obj.id === q.f1.id) return toast('Pick a different line.', 'err'); q.f2 = { id: h.obj.id };
        if (!q.radOn) return; }
      return dkFilletCommit(id, raw || p);
    }
    if (sh === 'arctan' && !(q.pts && q.pts.length)) { const t = dkTan(id, p); if (!t) return toast('Click an endpoint of an existing line or arc to start the tangent arc.', 'err'); q.pts = [p]; q.tan = t; q.last = p; return; }
    q.pts = q.pts || [];
    if (sh === 'spline') { if (!q.pts.length || MD.dist(q.pts[q.pts.length - 1], p) > 1) q.pts.push(p); q.last = p; return; }
    if (q.pts.length + 1 >= DKNEED[sh]) { const g = dkGeom(id, q, p); q.pts = null; q.last = null; q.tan = null; dkCommit(id, g.ents); return; }
    q.pts.push(p); q.last = p;
  }
  function dkPickSeg(q, h, raw) {
    const A = h.a, B = h.b, L = MD.dist(A, B); if (!q.off) return [A, B]; const n = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L], side = ((raw[0] - A[0]) * n[0] + (raw[1] - A[1]) * n[1]) >= 0 ? 1 : -1, d = Math.abs(q.off) * side;
    return [[A[0] + n[0] * d, A[1] + n[1] * d], [B[0] + n[0] * d, B[1] + n[1] * d]];
  }
  function dkFilletCommit(id, cur) {
    const c = DKCFG[id], q = dkOf(id), o1 = c.find(q.f1.id), o2 = c.find(q.f2.id); if (!o1 || !o2) { dkReset(id); return; }
    const f = dkFilletGeom(o1, o2, q.radOn ? q.rad : 0, cur); if (f.err) { toast(f.err === 'parallel' ? 'The two lines are parallel: no fillet.' : f.err === 'big' ? 'Radius too large for these lines (max ' + Math.round(f.rmax) + ' mm).' : 'Cannot fillet these two lines.', 'err'); q.f2 = null; return; }
    commit(() => { o1[f.e1] = f.T1; o2[f.e2] = f.T2; for (const [a, b] of dkEntSegs0(f.arc)) c.add(a, b); }); dkReset(id);
  }
  function dkFinishSpline(id) { const q = dkOf(id); if (!q.pts || q.pts.length < 2) { dkReset(id); redraw(); return; } const ents = [{ type: 'spline', pts: q.pts.slice() }]; q.pts = null; q.last = null; dkCommit(id, ents); }
  function dkClick(id, e) {
    if (S.view !== 'plan') return toast('Draw in Plan.', 'err'); const raw = groundAt(e); if (!raw) return; const sn = snapPlan(e, raw); S.curP = sn.p; S.snap = sn; S.curRaw = raw; dkStep(id, sn.p, raw); redraw();
  }
  /* ---- xem trước ---- */
  function dkPreview(id) {
    const q = dkOf(id), sh = q.shape, cur = S.curP, raw = S.curRaw || cur, o = { segs: [], hi: [], guide: [] }; if (!cur) return o;
    if (sh === 'line') { if (q.last) o.segs = [dkOffsetSeg(q.last, cur, q.off)]; return o; }
    if (sh === 'pick') { const h = dkHover(id, raw); if (h) { o.hi = [[h.a, h.b]]; o.segs = [dkPickSeg(q, h, raw)]; } return o; }
    if (sh === 'fillet') {
      const c = DKCFG[id]; if (!c.list) return o; const l1 = q.f1 && c.find(q.f1.id), l2 = q.f2 && c.find(q.f2.id);
      if (l1) o.hi.push([l1.a, l1.b]); if (l2) o.hi.push([l2.a, l2.b]); if (!l2) { const h = dkHover(id, raw, true); if (h && !(l1 && h.obj.id === l1.id)) o.hi.push([h.a, h.b]); return o; }
      const f = dkFilletGeom(l1, l2, q.radOn ? q.rad : 0, raw); if (f && !f.err) o.segs = dkEntSegs0(f.arc); return o;
    }
    if (sh === 'spline') { if (!q.pts || !q.pts.length) return o; const g = dkGeom(id, q, cur); for (const en of g.ents) o.segs = dkEntSegs(id, en); return o; }
    if (!q.pts || !q.pts.length) return o; if (sh === 'arc' && q.pts.length < 2) { o.guide = [[q.pts[0], cur]]; return o; }
    S.sides = q.sides; const g = dkGeom(id, q, cur); o.guide = g.guide; for (const en of g.ents) o.segs = o.segs.concat(dkEntSegs(id, en)); return o;
  }
  function dkPreviewHtml(id) {
    const o = dkPreview(id), P = (s) => s.map(([a, b]) => '<path d="M' + fx(sp2(a)) + 'L' + fx(sp2(b)) + '"/>').join('');
    return (o.hi.length ? '<g style="pointer-events:none;stroke:#22c7ff;stroke-width:3;fill:none">' + P(o.hi) + '</g>' : '') + (o.guide.length ? '<g style="pointer-events:none;stroke:#8aa0c8;stroke-width:1;stroke-dasharray:4 3;fill:none">' + P(o.guide) + '</g>' : '') + (o.segs.length ? '<g class="' + DKCFG[id].cls + '">' + P(o.segs) + '</g>' : '');
  }
  /* ---- nhập số (độ dài / bán kính) + phím ---- */
  const dkTypedOk = (q) => (q.shape === 'line' && q.last) || ((q.shape === 'circle' || q.shape === 'polygon' || q.shape === 'cpolygon') && q.pts && q.pts.length === 1) || (q.shape === 'arc' && q.pts && q.pts.length === 2 && false);
  function dkLabel() { if (!DKCFG[S.tool]) return ''; const q = dkOf(S.tool); return q.num ? 'Input: ' + q.num + ' mm' : ''; }
  function dkKey(e) {
    const id = S.tool, q = dkOf(id), k = e.key; if (!dkBusy() && !(k === ' ' && q.shape === 'arcce')) return false;
    if (q.shape === 'spline' && q.pts && q.pts.length >= 2 && (k === 'Enter' || k === 'Escape')) { dkFinishSpline(id); redraw(); return true; }
    if (k === ' ' && q.shape === 'arcce') { q.flip = !q.flip; redraw(); return true; }
    if (!dkTypedOk(q)) return false;
    if (/^[0-9.,]$/.test(k)) { q.num += k; redraw(); return true; } if (k === 'Backspace' && q.num) { q.num = q.num.slice(0, -1); redraw(); return true; }
    if (k === 'Escape' && q.num) { q.num = ''; redraw(); return true; }
    if (k === 'Enter' && q.num) {
      const len = parseFloat(q.num.replace(',', '.')), cur = S.curRaw || S.curP, o = q.shape === 'line' ? q.last : q.pts[0]; if (!(len > 0) || !cur || MD.dist(o, cur) < 0.01) { q.num = ''; redraw(); return true; }
      const u = dkUnit(o, cur); dkStep(id, [o[0] + u[0] * len, o[1] + u[1] * len], null); S.curP = null; redraw(); return true;
    }
    return false;
  }
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t) return;
    if (t.dataset && t.dataset.dko) {
      const [id, k] = t.dataset.dko.split(':'), q = dkOf(id);
      if (k === 'chain') { q.chain = t.checked; dkReset(id); syncRibbon(); redraw(); } else if (k === 'off') { q.off = parseFloat(t.value) || 0; redraw(); } else if (k === 'radOn') q.radOn = t.checked; else if (k === 'rad') q.rad = Math.max(1, parseFloat(t.value) || 1000); else if (k === 'sides') { q.sides = Math.max(3, Math.min(64, Math.round(+t.value) || 6)); redraw(); }
      return;
    }
    if (t.id === 'mlStyle' || t.id === 'mlStyleP') { S.mstyle = t.value; for (const x of $$('#mlStyle,#mlStyleP')) x.value = t.value; }
  });
  dkReg('mline', { cls: 'mln', radius: true, add: (a, b) => doc.addMLine(a, b, mlProps()), find: (id) => doc.mline(id), list: () => doc.mlines.filter(ph) });
  dkReg('sep', { cls: 'sepl', radius: true, add: (a, b) => doc.addSep(a, b, S.planLevel), find: (id) => doc.seps.find((x) => x.id === id), list: () => doc.seps.filter(ph) });
  dkReg('ref', { cls: 'refl', shapes: ['line', 'pick'], chain: false, add: (a, b) => doc.addRef(a, b) });
  window.__bimCtx = { vkey, gdoG, redraw, askForm, wallsGroup, pickAt, toScreen: (p) => { placeCamera(); return toScreen(p); }, proj3: (x, y, z) => { placeCamera(); return proj3(x, y, z); }, gdoDbg: () => ({ gs: { sa: renderer.shadowMap.autoUpdate, frozen: navMove, v: groundSh.visible, p: groundSh.position.toArray(), sc: groundSh.scale.toArray(), op: groundSh.material.opacity, sm: renderer.shadowMap.enabled, sunc: sun.castShadow, sunI: sun.intensity, sunP: sun.position.toArray() }, d: gdoLast && { fog: gdoLast.fog, sil: gdoLast.silPx, sk: gdoLast.sketch }, fog: scene.fog && { n: scene.fog.near, f: scene.fog.far }, dist: V.dist, R: sceneR, ortho: !!cam.isOrthographicCamera, camd: cam.position.distanceTo(new T.Vector3(V.tx, V.ty, V.tz)) }), doc: () => doc, S, esc, toast, commit, changed, renderAll, renderProps, rebuild, redraw, setSel, setView, setTool, fit, CMD, HK, T, wallsGroup, proj3, groundAt, download, openMaterialBrowser, injectIcons, MM, vkey: () => vkey(), VIEWS, lvSorted: () => lvSorted(), snapPlan, setE: (k) => setE(k), canvas, camera: () => cam, placeCamera };
  window.__bim = { CMD, boxElems, famPlace, openFamilyEditor, loadFamilyUI, famLibDialog, FE, cropGripAt, scRect, proj3, dimCands, doc: () => doc, S, setTool, setView, fit, snapPlan, renderAll, rebuild, scene, gridGroup, crop3Px, apply3d, wallsGroup, renderer, camera: () => cam, V };
  buildRibbon(); renderAll(); resize(); setView('plan'); fit(); rebuild(); loop();
})();
