/* KM BIM — xuất file IFC4 hoặc IFC4X3 (STEP, .ifc): dự án, địa điểm, công trình, tầng, và các element có hình khối đùn (extruded).
   exportIfc(doc, opts) -> chuỗi nội dung file. Chỉ xuất element có "Export to IFC" bật; lớp/kiểu IFC và IfcGUID lấy từ doc.ifcInfo(key). */
(function (root) {
  'use strict';
  const M = (root.KMBim && root.KMBim.model) || (typeof require !== 'undefined' ? require('./model.js') : null);
  /* chuỗi IFC: nháy đơn nhân đôi, ký tự ngoài ASCII mã hoá \X2\....\X0\ */
  function enc(s) {
    let o = ''; for (const ch of String(s === undefined || s === null ? '' : s)) {
      const c = ch.codePointAt(0); if (ch === "'") o += "''"; else if (ch === '\\') o += '\\\\'; else if (c < 32) continue; else if (c < 127) o += ch;
      else { const u = c > 0xffff ? [0xd800 + ((c - 0x10000) >> 10), 0xdc00 + ((c - 0x10000) & 1023)] : [c]; o += u.map((x) => '\\X2\\' + x.toString(16).toUpperCase().padStart(4, '0') + '\\X0\\').join(''); }
    } return "'" + o + "'";
  }
  const f = (v) => { v = Math.abs(v) < 1e-9 ? 0 : v; const s = String(+v.toFixed(4)); return s.includes('.') || s.includes('e') ? s : s + '.'; };
  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
  function cleanPoly(p) { const o = []; for (const q of p || []) { const l = o[o.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.01) o.push([q[0], q[1]]); } if (o.length > 1 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 0.01) o.pop(); return o.length >= 3 && Math.abs(area(o)) > 1 ? (area(o) < 0 ? o.reverse() : o) : null; }

  function exportIfc(doc, opts) {
    opts = opts || {}; const lines = []; let n = 0; const add = (s) => { lines.push('#' + (++n) + '=' + s + ';'); return n; }, R = (i) => '#' + i, L = (a) => '(' + a.map((i) => '#' + i).join(',') + ')';
    const uid = doc.uid || 'kmbim', G = (k) => "'" + M.guidFrom(uid + '|' + k) + "'", now = opts.now || Math.floor(Date.now() / 1000);
    const pt3 = (x, y, z) => add('IFCCARTESIANPOINT((' + f(x) + ',' + f(y) + ',' + f(z) + '))'), dir3 = (x, y, z) => add('IFCDIRECTION((' + f(x) + ',' + f(y) + ',' + f(z) + '))');
    const ax3 = (x, y, z) => add('IFCAXIS2PLACEMENT3D(' + R(pt3(x, y, z)) + ',$,$)');
    const origin = pt3(0, 0, 0), world = add('IFCAXIS2PLACEMENT3D(' + R(origin) + ',$,$)'), up = dir3(0, 0, 1);
    const units = add('IFCUNITASSIGNMENT(' + L([add('IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)'), add('IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)'), add('IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)'), add('IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)')]) + ')');
    const ctx = add('IFCGEOMETRICREPRESENTATIONCONTEXT($,\'Model\',3,1.E-05,' + R(world) + ',$)'), sub = add('IFCGEOMETRICREPRESENTATIONSUBCONTEXT(\'Body\',\'Model\',*,*,*,*,' + R(ctx) + ',$,.MODEL_VIEW.,$)');
    const per = add("IFCPERSON($,'KM','BIM',$,$,$,$,$)"), org = add("IFCORGANIZATION($,'KM PDF Tools',$,$,$)"), po = add('IFCPERSONANDORGANIZATION(' + R(per) + ',' + R(org) + ',$)'), app = add("IFCAPPLICATION(" + R(org) + ",'1.0','KM BIM tool','KMBIM')");
    const oh = add('IFCOWNERHISTORY(' + R(po) + ',' + R(app) + ',$,.NOCHANGE.,$,$,$,' + now + ')');
    const project = add('IFCPROJECT(' + G('project') + ',' + R(oh) + ',' + enc(doc.name || 'BIM Project') + ',$,$,$,$,' + L([ctx]) + ',' + R(units) + ')');
    const plSite = add('IFCLOCALPLACEMENT($,' + R(world) + ')'), site = add('IFCSITE(' + G('site') + ',' + R(oh) + ",'Site',$,$," + R(plSite) + ',$,$,.ELEMENT.,$,$,$,$,$)');
    const plB = add('IFCLOCALPLACEMENT(' + R(plSite) + ',' + R(world) + ')'), bld = add('IFCBUILDING(' + G('building') + ',' + R(oh) + ',' + enc(doc.name || 'Building') + ',$,$,' + R(plB) + ',$,$,.ELEMENT.,$,$,$)');
    const stor = {}; for (const lv of doc.levels) { const pl = add('IFCLOCALPLACEMENT(' + R(plB) + ',' + R(ax3(0, 0, lv.elev)) + ')'); stor[lv.id] = { lv, pl, id: add('IFCBUILDINGSTOREY(' + G('level' + lv.id) + ',' + R(oh) + ',' + enc(lv.name) + ',$,$,' + R(pl) + ',$,$,.ELEMENT.,' + f(lv.elev) + ')'), els: [], spaces: [] }; }
    add('IFCRELAGGREGATES(' + G('agg-p') + ',' + R(oh) + ',$,$,' + R(project) + ',' + L([site]) + ')'); add('IFCRELAGGREGATES(' + G('agg-s') + ',' + R(oh) + ',$,$,' + R(site) + ',' + L([bld]) + ')');
    add('IFCRELAGGREGATES(' + G('agg-b') + ',' + R(oh) + ',$,$,' + R(bld) + ',' + L(Object.values(stor).map((s) => s.id)) + ')');
    const mats = {}, matOf = (name) => mats[name] || (mats[name] = add('IFCMATERIAL(' + enc(name) + ')'));
    const solid2 = (poly, zRel, h) => { const p = cleanPoly(poly); if (!p || !(h > 0.5)) return null; const pts = p.concat([p[0]]).map((q) => add('IFCCARTESIANPOINT((' + f(q[0]) + ',' + f(q[1]) + '))')), pl = add('IFCPOLYLINE(' + L(pts) + ')'); return add('IFCEXTRUDEDAREASOLID(' + R(add('IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,' + R(pl) + ')')) + ',' + R(ax3(0, 0, zRel)) + ',' + R(up) + ',' + f(h) + ')'); };
    const shape = (solids) => { const s = solids.filter(Boolean); return s.length ? add('IFCPRODUCTDEFINITIONSHAPE($,$,' + L([add('IFCSHAPEREPRESENTATION(' + R(sub) + ",'Body','SweptSolid'," + L(s) + ')')]) + ')') : null; };
    const place = (lvId) => add('IFCLOCALPLACEMENT(' + R((stor[lvId] || Object.values(stor)[0]).pl) + ',' + R(world) + ')');
    const ex = (lvId, polys) => { const S = stor[lvId] || Object.values(stor)[0], e = S.lv.elev; return shape(polys.map((q) => solid2(q.poly, q.z0 - e, q.z1 - q.z0))); };
    const made = {}, stats = {};
    const prop = (name, kind, val) => add('IFCPROPERTYSINGLEVALUE(' + enc(name) + ',$,' + kind + '(' + val + '),$)');
    const pset = (key, name, props, target) => { if (!props.length) return; const ps = add('IFCPROPERTYSET(' + G(key + '|' + name) + ',' + R(oh) + ',' + enc(name) + ',$,' + L(props) + ')'); add('IFCRELDEFINESBYPROPERTIES(' + G(key + '|rel|' + name) + ',' + R(oh) + ',$,$,' + L([target]) + ',' + R(ps) + ')'); };
    const matRel = (key, target, name) => { if (name && doc.material(name)) add('IFCRELASSOCIATESMATERIAL(' + G(key + '|mat') + ',' + R(oh) + ',$,$,' + L([target]) + ',' + R(matOf(name)) + ')'); };
    let needX3 = false;
    /* lớp thực sự ghi ra file (xxxType → xxx; cổng/kết cấu/nhóm → IfcBuildingElementProxy) + nhận biết lớp/giá trị chỉ có ở IFC4X3 */
    const resolve = (info) => { const r = M.ifcResolve ? M.ifcResolve(info.effAs) : { cls: info.effAs, kind: 'el' }, nd = (M.IFC_NODES || []).find((q) => q.name === r.cls && !q.head);
      let pre = r.fallback ? 'NOTDEFINED' : info.effPre; if (r.fallback) stats.fallback = (stats.fallback || 0) + 1; if (r.x3 || (nd && nd.x3pre.includes(pre))) needX3 = true; return { cls: r.cls, kind: r.kind, pre, nd }; };
    const generic = (res, key, name, tag, pl, ds) => { const lay = (res.nd && res.nd.lay) || 'TP'; let tail = ''; for (const ch of lay) tail += ',' + (ch === 'T' ? enc(tag || '') : ch === 'P' ? '.' + res.pre + '.' : '$');
      return add(res.cls.toUpperCase() + '(' + G(key) + ',' + R(oh) + ',' + enc(name) + ',$,' + (res.pre === 'USERDEFINED' ? enc(name) : '$') + ',' + R(pl) + ',' + (ds ? R(ds) : '$') + tail + ')'); };
    const b2 = (v) => (v ? '.T.' : '.F.');
    for (const { key, el } of doc.ifcElements()) {
      const info = doc.ifcInfo(key); if (!info.on) continue; const res = resolve(info), k = key[0]; let id = null, lvId = el.base, polys = null, name = '', tag = el.mark || '';
      if (k === 'w') { const g = doc.group(el.grp); lvId = el.base; name = g ? g.name : 'Wall'; polys = doc.wallSlabs(el).map((q) => ({ poly: q.poly, z0: q.z0, z1: q.z1 })); }
      else if (k === 'o') { const w = doc.wall(el.wall), g = doc.openingGeom(el); if (!w || !g) continue; lvId = w.base; name = (el.kind === 'door' ? 'Door ' : 'Window ') + el.id; const hw = el.kind === 'door' ? 25 : 40, u = g.u, nn = g.n; polys = [{ poly: [[g.p0[0] + nn[0] * hw, g.p0[1] + nn[1] * hw], [g.p1[0] + nn[0] * hw, g.p1[1] + nn[1] * hw], [g.p1[0] - nn[0] * hw, g.p1[1] - nn[1] * hw], [g.p0[0] - nn[0] * hw, g.p0[1] - nn[1] * hw]], z0: g.z0, z1: g.z1 }]; void u; }
      else if (k === 'f') { const z = doc.floorZ(el); name = el.sub === 'roof' ? 'Roof ' + el.id : 'Floor ' + el.id; polys = [{ poly: el.pts, z0: z.z0, z1: z.z1 }]; }
      else if (k === 'c') { const z = doc.columnZ(el); name = 'Column ' + el.id; polys = [{ poly: doc.columnPolygon(el), z0: z.z0, z1: z.z1 }]; }
      else if (k === 't') { name = (el.form === 'ramp' ? 'Ramp ' : 'Stair ') + el.id; polys = doc.stairGeom(el).steps.map((q) => ({ poly: q.poly, z0: q.z0, z1: q.z1 })); }
      else if (k === 'r') { const z = doc.railZ(el); name = 'Railing ' + el.id; polys = [{ poly: doc.railPoly(el), z0: z.z0, z1: z.z1 }]; }
      else if (k === 'm') { const e = doc.level(el.base).elev; name = el.name || 'Room'; polys = [{ poly: el.pts, z0: e, z1: e + (el.h || 2700) }]; tag = el.num || ''; }
      else if (k === 'k') { name = (el.kind || 'Component') + ' ' + el.id; polys = doc.compParts(el).map((q) => ({ poly: q.poly, z0: q.z0, z1: q.z1 })); }
      else if (k === 'v') { const cb = doc.curtainBoxes(el), nn = [-cb.u[1], cb.u[0]]; name = 'Curtain wall ' + el.id; polys = cb.boxes.map((b) => { const P = (s, o) => [el.a[0] + cb.u[0] * s + nn[0] * o, el.a[1] + cb.u[1] * s + nn[1] * o], d = (b.d || 50) / 2; return { poly: [P(b.s0, -d), P(b.s1, -d), P(b.s1, d), P(b.s0, d)], z0: b.z0, z1: b.z1 }; }); }
      if (!polys) continue; if (!stor[lvId]) lvId = doc.levels[0].id; const pl = place(lvId), ds = ex(lvId, polys);
      if (res.cls === 'IfcDoor' || res.cls === 'IfcWindow') { const g = k === 'o' ? doc.openingGeom(el) : null, bb = polys[0], xs = bb.poly.map((q) => q[0]), ys = bb.poly.map((q) => q[1]), H = el.h || (bb.z1 - bb.z0), W = el.w || Math.max(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys)); id = add(res.cls.toUpperCase() + '(' + G(key) + ',' + R(oh) + ',' + enc(name) + ',$,' + (res.pre === 'USERDEFINED' ? enc(name) : '$') + ',' + R(pl) + ',' + (ds ? R(ds) : '$') + ',' + enc(tag) + ',' + f(H) + ',' + f(W) + ',.' + res.pre + '.,.NOTDEFINED.,$)'); void g; }
      else if (res.cls === 'IfcSpace') id = add('IFCSPACE(' + G(key) + ',' + R(oh) + ',' + enc(name) + ',$,' + (res.pre === 'USERDEFINED' ? enc(name) : '$') + ',' + R(pl) + ',' + (ds ? R(ds) : '$') + ',' + enc(el.fn || '') + ',.ELEMENT.,.' + res.pre + '.,$)');
      if (id === null) id = generic(res, key, name, tag, pl, ds);
      made[key] = id; stats[res.cls] = (stats[res.cls] || 0) + 1; (res.cls === 'IfcSpace' ? stor[lvId].spaces : stor[lvId].els).push(id);
      if (k === 'w') { const g = doc.group(el.grp); matRel(key, id, g ? doc.groupMat(g) : ''); pset(key, 'Pset_WallCommon', [prop('IsExternal', 'IFCBOOLEAN', b2(g && g.func === 'ext')), prop('LoadBearing', 'IFCBOOLEAN', b2(el.struct)), prop('Reference', 'IFCIDENTIFIER', enc(name))], id); }
      if (k === 'o') pset(key, el.kind === 'door' ? 'Pset_DoorCommon' : 'Pset_WindowCommon', [prop('FireRating', 'IFCLABEL', enc(el.fire || '')), prop('Reference', 'IFCIDENTIFIER', enc(name))], id);
      if (k === 'f' || k === 'c') { matRel(key, id, el.mat); }
      if (el.comments) pset(key, 'Pset_KMNotes', [prop('Comments', 'IFCTEXT', enc(el.comments))], id);
    }
    /* cửa/cửa sổ: khoét lỗ trên tường chủ và gắn cửa vào lỗ */
    for (const o of doc.openings) {
      const ko = 'o' + o.id, kw = 'w' + o.wall; if (!made[kw]) continue; const g = doc.openingGeom(o), w = doc.wall(o.wall); if (!g || !w) continue; const lvId = stor[w.base] ? w.base : doc.levels[0].id, e = stor[lvId].lv.elev, ho = g.eL + 30, hi = g.eR + 30, nn = g.n;
      const poly = [[g.p0[0] + nn[0] * ho, g.p0[1] + nn[1] * ho], [g.p1[0] + nn[0] * ho, g.p1[1] + nn[1] * ho], [g.p1[0] - nn[0] * hi, g.p1[1] - nn[1] * hi], [g.p0[0] - nn[0] * hi, g.p0[1] - nn[1] * hi]], s = solid2(poly, g.z0 - e, g.z1 - g.z0); if (!s) continue;
      const op = add('IFCOPENINGELEMENT(' + G(ko + '|void') + ',' + R(oh) + ",'Opening',$,$," + R(place(lvId)) + ',' + R(shape([s])) + ',$,.OPENING.)');
      add('IFCRELVOIDSELEMENT(' + G(ko + '|rv') + ',' + R(oh) + ',$,$,' + R(made[kw]) + ',' + R(op) + ')'); if (made[ko]) add('IFCRELFILLSELEMENT(' + G(ko + '|rf') + ',' + R(oh) + ',$,$,' + R(op) + ',' + R(made[ko]) + ')');
    }
    for (const S of Object.values(stor)) { if (S.els.length) add('IFCRELCONTAINEDINSPATIALSTRUCTURE(' + G('cont' + S.lv.id) + ',' + R(oh) + ',$,$,' + L(S.els) + ',' + R(S.id) + ')'); if (S.spaces.length) add('IFCRELAGGREGATES(' + G('spc' + S.lv.id) + ',' + R(oh) + ',$,$,' + R(S.id) + ',' + L(S.spaces) + ')'); }
    const d = new Date(now * 1000).toISOString().slice(0, 19);
    const head = 'ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION((\'ViewDefinition [CoordinationView]\'),\'2;1\');\nFILE_NAME(' + enc((opts.fileName || 'model') + '.ifc') + ',\'' + d + '\',(\'KM BIM\'),(\'KM PDF Tools\'),\'KM BIM tool\',\'KM BIM tool\',\'\');\nFILE_SCHEMA((\'' + (needX3 ? 'IFC4X3_ADD2' : 'IFC4') + '\'));\nENDSEC;\nDATA;\n';
    return { text: head + lines.join('\n') + '\nENDSEC;\nEND-ISO-10303-21;\n', stats, count: n };
  }
  const api = { exportIfc, enc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.KMBim = root.KMBim || {}).ifc = api;
})(typeof self !== 'undefined' ? self : globalThis);
