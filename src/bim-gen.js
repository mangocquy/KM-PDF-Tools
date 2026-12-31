/* Manage > Generative Design: Create Study / Explore Outcomes (chạy trong trình duyệt, không cần cloud). Logic sinh phương án ở bim/gen.js. */
(function () {
  'use strict';
  const X = window.__bimCtx; if (!X || !X.mgModal) return; const G = (window.KMBim || {}).gen; if (!G) return;
  const { S, esc, toast, CMD } = X, D = () => X.doc(), modal = X.mgModal, run = X.mgRun;
  const st = () => (D().mng.gen = D().mng.gen || { studies: [], seq: 0, cur: 0 });
  const n = (v, d) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : d);
  const fld = (k, lab, v, w) => '<label class="mgf">' + esc(lab) + ' <input data-k="' + k + '" value="' + esc(v) + '" style="width:' + (w || 70) + 'px"></label>';
  function wallInfo() { const d = D(), w = S.sel.length ? d.wall(S.sel[0]) : null; if (!w) return null; const z = d.wallZ ? d.wallZ(w) : null; return { id: w.id, L: Math.round(d.length(w)), H: z ? Math.round(z.z1 - z.z0) : 3000 }; }
  function formFor(kind) {
    const wi = wallInfo(), P = G.PROBLEMS[kind];
    const goals = P.goals.map((q) => '<label class="mgf">' + esc(q[1]) + ' <input type="range" min="0" max="2" step="0.5" value="1" data-g="' + q[0] + '"></label>').join('<br>');
    let f;
    if (kind === 'layout') f = fld('W', 'Footprint width (m)', 12) + fld('D', 'depth (m)', 8) + '<br>' + fld('rmin', 'Rooms min', 3, 40) + fld('rmax', 'max', 6, 40) + fld('minArea', 'Min room area (m²)', 8, 50);
    else if (kind === 'area') f = fld('W', 'Footprint width (m)', 12) + fld('D', 'depth (m)', 8) + '<br>' + fld('targets', 'Target areas m² (comma separated)', '20, 15, 25, 18', 160) + '<br>' + fld('cmin', 'Corridor min (mm)', 1000, 50) + fld('cmax', 'max', 1800, 50) + fld('tol', 'Area tolerance %', 25, 40);
    else f = (wi ? '<p>Target wall: <b>w' + wi.id + '</b> (' + wi.L + ' mm long, ' + wi.H + ' mm high)</p>' : '<p class="mut">Select a wall first (Daylight places windows on the selected wall).</p>') + fld('winH', 'Window height (mm)', 1500, 60) + fld('target', 'Target glazing ratio %', 25, 40) + '<br>' + fld('cmin', 'Windows min', 1, 40) + fld('cmax', 'max', 5, 40) + fld('wmin', 'Width min', 600, 50) + fld('wmax', 'max', 2000, 50) + '<br>' + fld('smin', 'Sill min', 600, 50) + fld('smax', 'max', 1100, 50) + fld('pier', 'Min pier (mm)', 300, 50);
    return f + '<br><b>Goals (weight)</b><br>' + goals + '<br>' + fld('count', 'Outcomes to generate', 24, 50) + fld('seed', 'Seed', 1, 50) + fld('ox', 'Origin X (m)', 0, 50) + (kind === 'daylight' ? '' : fld('oy', 'Y (m)', 0, 50));
  }
  function readP(kind, el) {
    const v = (k) => (el.querySelector('[data-k=' + k + ']') || {}).value, wts = {}; el.querySelectorAll('[data-g]').forEach((r) => { wts[r.dataset.g] = n(r.value, 1); });
    const base = { opts: { count: Math.max(4, Math.min(60, Math.round(n(v('count'), 24)))), seed: Math.round(n(v('seed'), 1)), weights: wts }, org: [n(v('ox'), 0) * 1000, n(v('oy'), 0) * 1000] };
    if (kind === 'layout') return Object.assign(base, { P: { W: n(v('W'), 12) * 1000, D: n(v('D'), 8) * 1000, vars: { rooms: [Math.round(n(v('rmin'), 3)), Math.round(n(v('rmax'), 6))] }, cons: { minArea: n(v('minArea'), 8) } } });
    if (kind === 'area') { const T = String(v('targets')).split(/[,\s;]+/).map(parseFloat).filter((x) => x > 0); if (!T.length) return null; return Object.assign(base, { P: { W: n(v('W'), 12) * 1000, D: n(v('D'), 8) * 1000, targets: T, vars: { corridor: [n(v('cmin'), 1000), n(v('cmax'), 1800)] }, cons: { tol: n(v('tol'), 25) } } }); }
    const wi = wallInfo(); if (!wi) return null; return Object.assign(base, { wall: wi.id, P: { L: wi.L, H: wi.H, winH: n(v('winH'), 1500), targetRatio: n(v('target'), 25) / 100, vars: { count: [Math.round(n(v('cmin'), 1)), Math.round(n(v('cmax'), 5))], width: [n(v('wmin'), 600), n(v('wmax'), 2000)], sill: [n(v('smin'), 600), n(v('smax'), 1100)] }, cons: { pier: n(v('pier'), 300) } } });
  }
  CMD.mgGenStudy = () => {
    let kind = 'layout'; const opts = Object.keys(G.PROBLEMS).map((k) => '<option value="' + k + '">' + esc(G.PROBLEMS[k].name) + '</option>').join('');
    modal('Create Study', '<p>Problem: <select data-k="kind">' + opts + '</select></p><div id="gnForm">' + formFor(kind) + '</div><p class="mut">Variables, constraints and goals generate a ranked list of outcomes. Open Explore Outcomes to compare and apply one.</p>',
      { w: 600, id: 'gn', btns: [['Generate', 'go'], ['Cancel', 'x']], change: (e, api) => { if (e.target.dataset.k === 'kind') { kind = e.target.value; api.$('#gnForm').innerHTML = formFor(kind); } },
        on: (a, api) => { if (a !== 'go') return; const r = readP(kind, api.el); if (!r) { toast(kind === 'daylight' ? 'Select a wall first.' : 'Enter at least one target area.', 'err'); return false; }
          const out = G.run(kind, r.P, r.opts); if (!out.length) { toast('No outcome satisfies the constraints. Relax the constraints or widen the variable ranges.', 'err'); return false; }
          let sid = 0; run(() => { const g = st(); sid = ++g.seq; g.studies.push({ id: sid, name: 'Study ' + sid + ' — ' + G.PROBLEMS[kind].name.split(' (')[0], kind, P: r.P, org: r.org, wall: r.wall || 0, outcomes: out.slice(0, r.opts.count), weights: r.opts.weights }); g.cur = sid; });
          api.close(); toast(out.length + ' outcome(s) generated.', 'ok'); CMD.mgGenExplore(); return false; } });
  };
  function draw(cv, o, study) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.lineWidth = 1.5;
    if (study.kind === 'daylight') { const L = study.P.L, hh = study.P.H, sc = Math.min((W - 16) / L, (H - 16) / hh); c.strokeStyle = '#333'; c.strokeRect(8, H - 8 - hh * sc, L * sc, hh * sc); c.fillStyle = '#8cc4ee'; for (const w of o.plan.windows) c.fillRect(8 + (w.t - w.w / 2) * sc, H - 8 - (w.sill + w.h) * sc, w.w * sc, w.h * sc); return; }
    const sc = Math.min((W - 16) / study.P.W, (H - 16) / study.P.D), X0 = 8, Y0 = 8; c.strokeStyle = '#333'; c.strokeRect(X0, Y0, study.P.W * sc, study.P.D * sc); c.strokeStyle = '#2f6fdf'; c.fillStyle = 'rgba(47,111,223,.07)';
    for (const r of o.plan.rooms) c.fillRect(X0 + r.x0 * sc, Y0 + r.y0 * sc, (r.x1 - r.x0) * sc, (r.y1 - r.y0) * sc); for (const w of o.plan.walls) { c.beginPath(); c.moveTo(X0 + w[0][0] * sc, Y0 + w[0][1] * sc); c.lineTo(X0 + w[1][0] * sc, Y0 + w[1][1] * sc); c.stroke(); }
  }
  function apply(study, o, replace) {
    const d = D(); let made = 0;
    if (study.kind === 'daylight') { const w = d.wall(study.wall); if (!w) return -1; if (replace) for (const x of d.openingsOf(w.id).filter((q) => q.kind === 'window')) d.removeOpening(x.id); for (const q of o.plan.windows) if (d.addOpening('window', w.id, q.t, { w: q.w, h: q.h, sill: q.sill })) made++; return made; }
    const [ox, oy] = study.org, W = study.P.W, Dp = study.P.D, grp = (d.groups[0] || {}).id || 1, P = (p) => [p[0] + ox, p[1] + oy];
    const segs = [[[0, 0], [W, 0]], [[W, 0], [W, Dp]], [[W, Dp], [0, Dp]], [[0, Dp], [0, 0]]].concat(o.plan.walls); for (const sg of segs) if (d.addWall(P(sg[0]), P(sg[1]), grp)) made++; return made;
  }
  CMD.mgGenExplore = () => {
    const g = st(); if (!g.studies.length) { toast('No study yet. Use Create Study first.', 'err'); return CMD.mgGenStudy(); }
    let sid = g.cur && g.studies.find((q) => q.id === g.cur) ? g.cur : g.studies[g.studies.length - 1].id, sel = 1, sortK = 'Score', minS = 0;
    const study = () => g.studies.find((q) => q.id === sid), list = () => { const s = study(), arr = s.outcomes.filter((o) => o.score >= minS); if (sortK !== 'Score') arr.sort((a, b) => (a.metrics[sortK] - b.metrics[sortK])); return arr; };
    const body = () => { const s = study(), keys = Object.keys(s.outcomes[0].metrics), L = list(), o = s.outcomes.find((q) => q.id === sel) || L[0];
      return '<p>Study <select data-k="study">' + g.studies.map((q) => '<option value="' + q.id + '"' + (q.id === sid ? ' selected' : '') + '>' + esc(q.name) + '</option>').join('') + '</select> Sort by <select data-k="sort">' + ['Score'].concat(keys).map((k) => '<option' + (k === sortK ? ' selected' : '') + '>' + esc(k) + '</option>').join('') + '</select> Min score <input type="range" min="0" max="1" step="0.05" value="' + minS + '" data-k="min"> <b>' + minS.toFixed(2) + '</b> — ' + L.length + ' of ' + s.outcomes.length + '</p>'
        + '<div style="display:flex;gap:10px"><div style="flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-height:340px;overflow:auto">' + L.map((q) => '<div class="mgli' + (o && q.id === o.id ? ' on' : '') + '" data-mga="o:' + q.id + '" style="padding:3px;text-align:center"><canvas data-oc="' + q.id + '" width="150" height="100"></canvas><div>Option #' + q.id + ' · ' + q.score.toFixed(2) + '</div></div>').join('') + '</div>'
        + '<div style="width:230px">' + (o ? '<b>Option #' + o.id + '</b> (score ' + o.score.toFixed(2) + ')<table class="mgt">' + Object.entries(o.metrics).map(([k, v]) => '<tr><td>' + esc(k) + '</td><td>' + v + '</td></tr>').join('') + '</table>' + Object.entries(o.goals).map(([k, v]) => '<div>' + esc(k) + ' <span style="display:inline-block;height:6px;width:' + Math.round(v * 100) + 'px;background:#2f6fdf"></span> ' + v.toFixed(2) + '</div>').join('') + '<canvas data-oc="big" width="220" height="150" style="margin-top:6px;border:1px solid #ccc"></canvas>' : '') + '</div></div>'
        + (s.kind === 'daylight' ? '<label class="mgchk"><input type="checkbox" data-k="repl" checked> Replace existing windows on the wall</label>' : ''); };
    const paint = (api) => { const s = study(); api.$$('canvas[data-oc]').forEach((cv) => { const id = cv.dataset.oc, o = s.outcomes.find((q) => q.id === (id === 'big' ? sel : +id)); if (o) draw(cv, o, s); }); };
    const redraw = (api) => { api.set(body()); paint(api); };
    modal('Explore Outcomes', body(), { w: 760, h: 560, id: 'gx', btns: [['Create Model / Apply Outcome', 'apply'], ['Delete Study', 'del'], ['Close', 'x']], init: (api) => paint(api),
      change: (e, api) => { const k = e.target.dataset.k; if (k === 'study') { sid = +e.target.value; g.cur = sid; sel = 1; redraw(api); } else if (k === 'sort') { sortK = e.target.value; redraw(api); } },
      input: (e, api) => { if (e.target.dataset.k === 'min') { minS = parseFloat(e.target.value); redraw(api); } },
      on: (a, api) => { if (a.startsWith('o:')) { sel = +a.slice(2); redraw(api); return false; }
        if (a === 'del') { if (!window.confirm('Delete this study and its outcomes?')) return false; run(() => { g.studies = g.studies.filter((q) => q.id !== sid); g.cur = 0; }); api.close(); return false; }
        if (a === 'apply') { const s = study(), o = s.outcomes.find((q) => q.id === sel); if (!o) return false; const rp = (api.$('[data-k=repl]') || {}).checked; let made = 0; run(() => { made = apply(s, o, rp); }); if (made < 0) { toast('The target wall no longer exists.', 'err'); return false; } toast('Applied Option #' + o.id + ': ' + made + ' element(s) created. Ctrl+Z undoes it.', 'ok'); return false; } } });
  };
})();
