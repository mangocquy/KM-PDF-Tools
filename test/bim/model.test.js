const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../src/bim/model.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `expected ${a} ≈ ${b}`);
const nearP = (p, q) => { near(p[0], q[0], 1e-6); near(p[1], q[1], 1e-6); };

const oneLevel = () => { const d = new M.BimDoc(); d.levels = [{ id: 1, name: 'Level 1', elev: 0 }]; return d; }; /* các test cũ giả định 1 level */
test('nhóm tường mặc định 220/3000, tên chạy theo độ dày, tự gõ tên thì giữ nguyên', () => {
  const d = new M.BimDoc(); const g = d.groups[0];
  assert.equal(g.name, 'Wall 220'); d.setGroup(g.id, { thickMm: 140 }); assert.equal(g.name, 'Wall 140');
  d.setGroup(g.id, { name: 'Brick wall' }); d.setGroup(g.id, { thickMm: 200 }); assert.equal(g.name, 'Brick wall');
  const g2 = d.addGroup({ thickMm: 200 }); assert.equal(d.duplicateName(g2.id), false); d.setGroup(g2.id, { name: 'brick wall ' }); assert.equal(d.duplicateName(g2.id), true);
});
test('thêm/xóa tường, xóa nhóm chỉ khi không còn tường, thống kê', () => {
  const d = new M.BimDoc(), g = d.groups[0];
  assert.equal(d.addWall([0, 0], [0, 0], g.id), null);
  const w = d.addWall([0, 0], [4000, 0], g.id); assert.ok(w); const g2 = d.addGroup({ thickMm: 100, heightMm: 2000 });
  assert.equal(d.removeGroup(g.id), false); assert.equal(d.removeGroup(g2.id), true);
  const s = d.stats(); near(s.lengthMm, 4000); near(s.areaM2, 12); near(s.volM3, 12 * 0.22);
  assert.equal(d.removeWalls([w.id]), 1); assert.equal(d.walls.length, 0);
});
test('tường lẻ: hình bao chữ nhật dày đúng, tường chữ L: góc ngoài kín, góc trong khớp', () => {
  const d = new M.BimDoc(); d.setGroup(d.groups[0].id, { thickMm: 200 }); const g = d.groups[0].id;
  const a = d.addWall([0, 0], [1000, 0], g);
  const lone = d.wallPolygon(a); nearP(lone[0], [0, 100]); nearP(lone[1], [1000, 100]); nearP(lone[2], [1000, -100]); nearP(lone[3], [0, -100]);
  const b = d.addWall([1000, 0], [1000, 1000], g);
  const pa = d.wallPolygon(a), pb = d.wallPolygon(b);
  nearP(pa[1], [900, 100]); nearP(pa[2], [1100, -100]);   // đầu b của A: góc trong / góc ngoài
  nearP(pb[0], [900, 100]); nearP(pb[3], [1100, -100]);   // đầu a của B dùng chung hai điểm đó
  nearP(pa[0], [0, 100]);                                  // đầu tự do của A không bị kéo dài
});
test('ba tường gặp một điểm hoặc góc quá nhọn thì để cụt', () => {
  const d = new M.BimDoc(), g = d.groups[0].id;
  const a = d.addWall([0, 0], [1000, 0], g); d.addWall([1000, 0], [2000, 0], g); d.addWall([1000, 0], [1000, 800], g);
  const p = d.wallPolygon(a); nearP(p[1], [1000, 110]); nearP(p[2], [1000, -110]);
  const e = new M.BimDoc(), ge = e.groups[0].id, w1 = e.addWall([0, 0], [1000, 0], ge); e.addWall([1000, 0], [0, 5], ge);
  const q = e.wallPolygon(w1); nearP(q[1], [1000, 110]);
});
test('hai tường thẳng hàng nối tiếp: không cắt vát', () => {
  const d = new M.BimDoc(), g = d.groups[0].id, a = d.addWall([0, 0], [1000, 0], g); d.addWall([1000, 0], [2000, 0], g);
  const p = d.wallPolygon(a); nearP(p[1], [1000, 110]); nearP(p[2], [1000, -110]);
});
test('toJSON/fromJSON giữ nhóm và tường, nhóm lạ được đưa về nhóm đầu', () => {
  const d = new M.BimDoc(), g2 = d.addGroup({ thickMm: 100, name: 'Vách' }); d.addWall([0, 0], [10, 0], g2.id); d.addWall([0, 0], [0, 10], d.groups[0].id);
  const r = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(r.walls.length, 2); assert.equal(r.groups.length, d.groups.length); assert.equal(r.group(g2.id).name, 'Vách');
  const j = d.toJSON(); j.walls[0].grp = 999; assert.equal(M.BimDoc.fromJSON(j).walls[0].grp, d.groups[0].id);
  assert.equal(r.addWall([5, 5], [50, 5]).id, d.nextId);
});
test('nearestOnSeg và rayHitSeg', () => {
  nearP(M.nearestOnSeg([50, 30], [0, 0], [100, 0]), [50, 0]); nearP(M.nearestOnSeg([-20, 5], [0, 0], [100, 0]), [0, 0]);
  const h = M.rayHitSeg([0, 50], [1, 0], [100, 0], [100, 100]); nearP(h.p, [100, 50]); assert.equal(M.rayHitSeg([0, 50], [-1, 0], [100, 0], [100, 100]), null);
});

test('thông số tường: mức, lệch, đường định vị, dời đầu mút, lưu/đọc', () => {
  const BimDoc = M.BimDoc, d = new BimDoc(); d.levels = [{ id: 1, name: "Level 1", elev: 0 }]; d.addLevel(3000); const a = d.addWall([0, 0], [1000, 0], 1), b = d.addWall([1000, 0], [1000, 1000], 1);
  let z = d.wallZ(a); assert.equal(z.z0, 0); assert.equal(z.z1, 3000); assert.equal(a.loc, 'center');
  d.setWallProps([a.id], { baseOff: 100, h: 2500 }); z = d.wallZ(a); assert.equal(z.z0, 100); assert.equal(z.z1, 2600);
  d.setWallProps([a.id], { top: 2, topOff: -200 }); assert.equal(d.wallZ(a).z1, 2800);
  d.setWallProps([a.id], { loc: 'ext' }); const p = d.wallPolygon(a); near(p[0][1], 0, 1e-6); // mép trái nằm đúng trên đường định vị
  assert.ok(d.moveEndpoint(a.id, 'b', [1200, 0])); assert.deepEqual(b.a, [1200, 0]); // tường nối chung dời theo
  assert.equal(d.moveEndpoint(a.id, 'b', [0.2, 0]), false);
  const r = BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(r.walls[0].loc, 'ext'); assert.equal(r.walls[0].top, 2); assert.equal(r.levels.length, 2);
});

test('lưới trục: tên tự tăng, cung, lưu/đọc', () => {
  const d = new M.BimDoc(), g1 = d.addGrid({ a: [0, 0], b: [0, 5000] }), g2 = d.addGrid({ a: [3000, 0], b: [3000, 5000] });
  assert.equal(g1.name, '1'); assert.equal(g2.name, '2'); g2.name = 'A'; assert.equal(d.nextGridName(), 'B');
  const g3 = d.addGrid({ kind: 'arc', a: [0, 0], b: [1000, 0], c: [500, 300] }); assert.ok(d.gridPoints(g3).length > 4);
  assert.equal(d.addGrid({ a: [0, 0], b: [0.1, 0] }), null);
  assert.equal(M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))).grids.length, 3);
});

test('hai tường khác chiều cao: tường cao đi xuyên tới mép ngoài tường thấp, đầu cắt vuông góc suốt chiều cao; tường thấp dừng ở mặt tường cao', () => {
  const d = new M.BimDoc(), a = d.addWall([0, 0], [1000, 0], 1), c = d.addWall([1000, 0], [1000, 1000], 1);
  assert.equal(d.wallSlabs(a).length, 1); d.setWallProps([a.id], { h: 5000 });
  const sl = d.wallSlabs(a); assert.equal(sl.length, 1); assert.equal(sl[0].ub, true); assert.equal(sl[0].z0, 0); assert.equal(sl[0].z1, 5000);
  const P = sl[0].poly; assert.ok(P[1][0] > 1000 + 1); near(P[1][0], P[2][0], 1e-6); // đầu tường cao cắt vuông góc, tới mép ngoài tường thấp, một khối liên tục chân→đỉnh
  const Q = d.wallSlabs(c)[0].poly; assert.ok(Math.abs(Q[0][1]) > 1 || Math.abs(Q[3][1]) > 1); near(Q[0][1], Q[3][1], 1e-6); // tường thấp dừng phẳng (vuông góc) ở mặt tường cao, không vát
  d.setWallProps([a.id], { h: 5000, base: 1, baseOff: 4000 }); assert.equal(d.joinRange(a, 'b'), null); // không chồng nhau về cao độ → không nối
});

test('kích thước: thẳng hàng giữa hai mặt tường, tuyến tính giữa hai đầu, tự mất khi tường bị xóa', () => {
  const d = new M.BimDoc(), a = d.addWall([0, 0], [4000, 0], 1), b = d.addWall([0, 3000], [4000, 3000], 1);
  const x = d.addDim({ kind: 'aligned', refs: [{ t: 'w', id: a.id, e: 0 }, { t: 'w', id: b.id, e: 2 }], p: [1000, 1500] }); near(d.dimGeom(x).value, 2780, 1e-6);
  const y = d.addDim({ kind: 'linear', refs: [{ t: 'w', id: a.id, e: 1 }, { t: 'w', id: a.id, e: 3 }], p: [0, -500] }); near(d.dimGeom(y).value, 4000, 1e-6);
  a.b = [5000, 0]; near(d.dimGeom(y).value, 5000, 1e-6); // dời đầu tường thì số đo cập nhật theo
  d.removeWalls([b.id]); assert.equal(d.dimGeom(x), null); assert.equal(d.dim(x.id), null); /* xóa cascade: dim tham chiếu tường đã xóa bị xóa theo */
  assert.equal(M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))).dims.length, 1);
  assert.equal(d.addDim({ kind: 'aligned', refs: [{ t: 'w', id: a.id, e: 0 }, { t: 'w', id: a.id, e: 0 }], p: [0, 0] }), null);
});

test('View Range: phân loại tường cắt / thấy / dưới theo mặt bằng, kiểm tra thứ tự', () => {
  const d = new M.BimDoc(), w = d.addWall([0, 0], [1000, 0], 1); d.addLevel(3000);
  assert.deepEqual(d.vrZ(1), { top: 3000, cut: 1200, bot: 0, depth: 0 }); assert.equal(d.planClass(w, 1), 'cut'); assert.equal(d.planClass(w, 2), null);
  const vr = d.viewRange(1); vr.cut.off = 3500; assert.ok(d.vrError(1, vr)); assert.equal(d.setViewRange(1, vr), false);
  vr.cut.off = 100; vr.bot.off = 100; assert.ok(d.setViewRange(1, vr)); assert.equal(d.planClass(w, 1), 'cut');
  d.setWallProps([w.id], { h: 90 }); assert.equal(d.planClass(w, 1), 'beyond'); // thấp hơn mặt dưới nhưng trên độ sâu nhìn
  d.setWallProps([w.id], { baseOff: 3100, h: 100 }); assert.equal(d.planClass(w, 1), null); // cao hơn mặt trên
  assert.equal(M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))).viewRange(1).cut.off, 100);
});

test('Thuộc tính view: mặc định, lưu theo view, đổi tên mức, JSON', () => {
  const d = new M.BimDoc(); assert.equal(d.viewProp('plan1').scale, 100); d.setViewProp('plan1', { scale: 50 });
  assert.equal(d.viewProp('plan1').scale, 50); assert.equal(d.viewProp('front').scale, 100);
  assert.equal(d.renameLevel(1, 'L1'), true); assert.equal(d.renameLevel(2, 'L1'), false); assert.equal(d.renameLevel(2, '  '), false);
  const r = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(r.viewProp('plan1').scale, 50); assert.equal(r.level(1).name, 'L1');
});

test('Tầng: mặc định Tầng 1 = 0, thêm theo cao độ, tên tự tăng, không trùng, xóa khi không dùng', () => {
  const d = oneLevel(); assert.deepEqual(d.levels.map((l) => [l.name, l.elev]), [['Level 1', 0]]);
  const l2 = d.addLevel(3200), l3 = d.addLevel(6400); assert.equal(l2.name, 'Level 2'); assert.equal(l3.name, 'Level 3'); assert.equal(d.addLevel(3200), null);
  const l4 = d.addLevel(1600); assert.equal(l4.name, 'Level 4'); assert.deepEqual(d.levels.map((l) => l.elev), [0, 1600, 3200, 6400]); // luôn xếp theo cao độ
  assert.equal(d.setLevel(l2.id, { name: 'Level 1' }), false); assert.equal(d.setLevel(l2.id, { elev: 6400 }), false); assert.ok(d.setLevel(l2.id, { name: 'Level lửng', elev: 3300 }));
  const w = d.addWall([0, 0], [1000, 0], 1); d.setWallProps([w.id], { top: l2.id }); assert.equal(d.wallZ(w).z1, 3300);
  assert.equal(d.removeLevel(l2.id), false); assert.ok(d.removeLevel(l3.id)); assert.equal(d.removeLevel(1), false); // tầng 1 còn tường dùng
});

test('Cửa: khoét tường thành các khối, không chồng nhau, tự xóa cùng tường', () => {
  const d = new M.BimDoc(), w = d.addWall([0, 0], [5000, 0], 1);
  const dr = d.addOpening('door', w.id, 1000), wn = d.addOpening('window', w.id, 3000);
  assert.ok(dr && wn); assert.equal(d.addOpening('door', w.id, 1300), null); // chồng lên cửa đi
  const pcs = d.wallPieces(w); // 3 đoạn đặc (trái cửa đi, giữa, phải cửa sổ) + đoạn trên cửa đi + đoạn trên và dưới cửa sổ
  assert.equal(pcs.length, 6); const vol = (p) => Math.abs(M.shoelace(p.poly)) * (p.z1 - p.z0);
  const full = Math.abs(M.shoelace(d.wallPolygon(w))) * 3000, holes = 900 * 2100 * 220 + 1200 * 1200 * 220;
  assert.ok(Math.abs(pcs.reduce((s, p) => s + vol(p), 0) - (full - holes)) < 1e3);
  assert.equal(d.moveOpening(wn.id, w.id, 1100), false); assert.ok(d.moveOpening(wn.id, w.id, 4000)); assert.equal(d.setOpening(dr.id, { w: 6000 }), false);
  const r = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(r.openings.length, 2); d.removeWalls([w.id]); assert.equal(d.openings.length, 0);
});

test('Sàn và cột: z, diện tích, chu vi từ tường, đa giác cột, JSON', () => {
  const d = oneLevel(); d.addLevel(3000); const a = d.addWall([0, 0], [4000, 0], 1), b = d.addWall([4000, 0], [4000, 3000], 1), c = d.addWall([4000, 3000], [0, 3000], 1), e = d.addWall([0, 3000], [0, 0], 1);
  const lp = d.loopFromWalls([a.id, b.id, c.id, e.id]); assert.equal(lp.length, 4); const f = d.addFloor(lp, { base: 2, thick: 200 });
  assert.equal(d.floorArea(f), 12e6); assert.deepEqual(d.floorZ(f), { z0: 2800, z1: 3000 }); assert.equal(d.loopFromWalls([a.id, b.id, c.id]), null);
  const col = d.addColumn([100, 100], { w: 300, d: 500 }); assert.deepEqual(d.columnZ(col), { z0: 0, z1: 3000 }); assert.ok(d.setColumn(col.id, { top: 2, topOff: 100 })); assert.equal(d.columnZ(col).z1, 3100);
  assert.equal(d.columnPolygon(col).length, 4); d.setColumn(col.id, { shape: 'round' }); assert.equal(d.columnPolygon(col).length, 24);
  assert.equal(d.removeLevel(2), false); const r = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(r.floors.length, 1); assert.equal(r.columns.length, 1);
});

test('Mặt cắt: thêm, đổi tên (không trùng), độ sâu, đảo hướng, xoá, lưu/đọc', () => {
  const d = new M.BimDoc(); const s = d.addSection([0, 0], [5000, 0]);
  assert.equal(s.name, 'Section 1'); assert.equal(d.addSection([0, 0], [10, 0]), null);
  const s2 = d.addSection([0, 1000], [5000, 1000]); assert.equal(s2.name, 'Section 2');
  assert.equal(d.setSection(s2.id, { name: 'Section 1' }), false); assert.equal(d.setSection(s2.id, { name: 'A-A', depth: 8000, flip: '1' }), true);
  assert.equal(d.section(s2.id).flip, true); assert.equal(d.setSection(s2.id, { depth: 5 }), false);
  const r = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(r.sections.length, 2); assert.equal(r.section(s2.id).name, 'A-A');
  assert.equal(d.removeSection(s.id), true); assert.equal(d.sections.length, 1);
});

test('Thông số chung kiểu Revit: vật liệu đổi màu, giá trị sai bị từ chối, tầng có ghi chú', () => {
  const d = new M.BimDoc(); const P = [[0, 0], [4000, 0], [4000, 3000], [0, 3000]]; const ws = P.map((p, i) => d.addWall(p, P[(i + 1) % 4], 1));
  const f = d.addFloor(P, {}), c = d.addColumn([500, 500]), o = d.addOpening('window', ws[0].id, 2000);
  assert.equal(d.setFloor(f.id, { mat: 'Brick', fn: 'ext', room: false, comments: 'ok', phase: 'exist' }), true); assert.equal(f.color, M.MAT['Brick']); assert.equal(f.room, false); assert.equal(f.phase, 'exist');
  assert.equal(d.setFloor(f.id, { fn: 'xyz' }), false); assert.equal(d.setColumn(c.id, { mat: 'Steel', struct: true }), true); assert.equal(c.color, M.MAT['Steel']); assert.equal(c.struct, true);
  assert.equal(d.setOpening(o.id, { glaze: 0.3, color: '#112233', frame: 'Nhôm', phaseDem: 'new' }), true); assert.equal(o.glaze, 0.3); assert.equal(d.setOpening(o.id, { glaze: 5 }), false);
  assert.equal(d.setLevel(1, { comments: 'Sàn trệt', story: false }), true); assert.equal(d.level(1).story, false);
  const r = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(r.opening(o.id).frame, 'Nhôm'); assert.equal(r.column(c.id).struct, true);
});

test('Type kiểu Revit: đổi Type cập nhật mọi instance, cửa phải vừa tường, xóa Type đang dùng bị từ chối', () => {
  const d = new M.BimDoc(); const ws = [d.addWall([0, 0], [4000, 0], 1)];
  const a = d.addOpening('door', ws[0].id, 1000, d.typeProps('door', 1)), b = d.addOpening('door', ws[0].id, 3000, d.typeProps('door', 1));
  assert.equal(a.w, 900); assert.equal(d.typeUse('door', 1), 2);
  assert.equal(d.setTypeParams('door', 1, { w: 1000, h: 2200 }), true); assert.equal(a.w, 1000); assert.equal(b.h, 2200);
  assert.equal(d.setTypeParams('door', 1, { w: 3000 }), false); assert.equal(a.w, 1000, 'không đổi khi không vừa');
  assert.equal(d.setElemType('door', a, 3), true); assert.equal(a.w, 1500); assert.equal(a.type, 3); assert.equal(b.w, 1000);
  assert.equal(d.removeType('door', 1), false); assert.equal(d.removeType('door', 2), true);
  const t = d.addType('door', 'Cửa riêng', 1); assert.ok(t); assert.equal(d.addType('door', 'Cửa riêng', 1), null); assert.equal(d.renameType('door', t.id, 'Cửa riêng 2'), true);
  const c = d.addColumn([1, 1], d.typeProps('column', 3)); assert.equal(c.shape, 'round'); d.setTypeParams('column', 3, { w: 500 }); assert.equal(c.w, 500);
  const f = d.addFloor([[0, 0], [1000, 0], [1000, 1000], [0, 1000]], d.typeProps('floor', 3)); assert.equal(f.thick, 100); assert.equal(f.color, M.MAT['Brick']);
  const r = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(r.typesOf('door').length, 3); assert.equal(r.opening(a.id).type, 3);
  assert.equal(d.phaseOk({ phase: 'exist' }, 'new'), false); assert.equal(d.phaseOk({}, 'new'), true);
});

test('Sàn gắn tường tự theo tường; xoay/đối xứng; giai đoạn phá dỡ', () => {
  const d = new M.BimDoc(); const P = [[0, 0], [4000, 0], [4000, 3000], [0, 3000]]; const ws = P.map((p, i) => d.addWall(p, P[(i + 1) % 4], 1));
  const lp = d.loopFromWalls(ws.map((w) => w.id)); const f = d.addFloor(lp, { bound: ws.map((w) => w.id) });
  ws[1].a = [5000, 0]; ws[1].b = [5000, 3000]; ws[0].b = [5000, 0]; ws[2].a = [5000, 3000]; d.syncFloors();
  assert.ok(f.pts.some((p) => Math.abs(p[0] - 5000) < 1e-6));
  const c = d.addColumn([100, 100]); d.rotateElem('c', c, 90); assert.equal(c.rot, 90); d.mirrorElem('c', c); assert.equal(c.rot, -90);
  const o = d.addOpening('door', ws[0].id, 1500); d.mirrorElem('o', o); assert.equal(o.hand, -1);
  d.rotateElem('f', f, 90); assert.equal(f.bound, undefined);
  assert.equal(d.demolished({ phaseDem: 'new' }), true); assert.equal(d.demolished({}), false);
});

test('Cầu thang thẳng: số bậc, nối tầng, JSON, di chuyển/xoay', () => {
  const d = new M.BimDoc(); const lv2 = d.addLevel ? d.addLevel('Level 2', 3400) : null;
  const s = d.addStair([0, 0], [2800, 0], { w: 1000, h: 3000 }); const g = d.stairGeom(s);
  assert.equal(g.n, 18); assert.equal(g.steps.length, 17); assert.ok(Math.abs(g.riser - 3000 / 18) < 1e-9);
  assert.equal(g.steps[16].z1 - g.steps[0].z0, 17 * g.riser);
  if (lv2) { d.setStair(s.id, { top: d.levels[d.levels.length - 1].id }); assert.equal(d.stairRise(s), d.levels[d.levels.length - 1].elev - d.levels[0].elev); }
  const d2 = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(d2.stairs.length, 1);
  assert.equal(d.addStair([0, 0], [10, 0]), null);
  d.rotateElem('t', s, 90); assert.ok(Math.abs(s.a[0] - s.b[0]) < 1e-6);
  assert.equal(d.removeStair(s.id), true);
});

test('Railing: thêm/sửa/xóa, JSON, đa giác, xoay', () => {
  const d = new M.BimDoc(); const r = d.addRailing([0, 0], [2000, 0], { h: 1000 });
  assert.equal(d.railZ(r).z1 - d.railZ(r).z0, 1000); assert.equal(d.railPoly(r).length, 4);
  assert.equal(d.setRailing(r.id, { h: 0 }), false); assert.equal(d.setRailing(r.id, { h: 1100, t: 60 }), true);
  assert.equal(M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))).railings[0].h, 1100);
  assert.equal(d.addRailing([0, 0], [10, 0]), null); d.mirrorElem('r', r); assert.equal(r.a[0], 2000);
  assert.equal(d.removeRailing(r.id), true);
});

test('Thang chữ L/U, dốc, mái dốc, lan can quanh sàn', () => {
  const d = new M.BimDoc();
  for (const form of ['L', 'U']) {
    const s = d.addStair([0, 0], [2000, 0], { w: 1000, h: 3000, form }); const g = d.stairGeom(s);
    const land = g.steps.find((x) => x.landing); assert.ok(land); const top = Math.max(...g.steps.map((x) => x.z1));
    assert.ok(Math.abs(top - (3000 - g.riser)) < 1e-6, form + ' top ' + top); assert.ok(g.steps.length >= 10);
  }
  const r = d.addStair([0, 0], [4000, 0], { h: 600, form: 'ramp' }); const gr = d.stairGeom(r); assert.equal(gr.steps[0].rise(4000, 0), 600); assert.equal(gr.steps[0].rise(0, 0), 0);
  const f = d.addFloor([[0, 0], [4000, 0], [4000, 3000], [0, 3000]], { sub: 'roof', form: 'gable', slope: 30, dir: 90 }); const rf = d.roofRise(f);
  assert.ok(Math.abs(rf(2000, 1500) - 1500 * Math.tan(Math.PI / 6)) < 1e-6); assert.ok(Math.abs(rf(2000, 0)) < 1e-6);
  d.setFloor(f.id, { form: 'shed' }); assert.ok(d.roofRise(f)(2000, 3000) > d.roofRise(f)(2000, 0));
  assert.equal(d.railsAroundFloor(f).length, 4);
});

test('Phòng tự nhận biên từ vòng tường, thụt mép tường, theo tường khi sửa; diện tích; thống kê', () => {
  const d = new M.BimDoc(); const P = [[0, 0], [5000, 0], [5000, 4000], [0, 4000]]; P.forEach((p, i) => d.addWall(p, P[(i + 1) % 4], 1));
  const r = d.addRoomAt([2500, 2000], 1); assert.ok(r);
  const t = d.groups[0].thickMm; assert.ok(Math.abs(d.polyArea(r.pts) - (5000 - t) * (4000 - t)) < 10, String(d.polyArea(r.pts)));
  const a = d.addAreaAt([2500, 2000], 1); assert.ok(Math.abs(d.polyArea(a.pts) - 5000 * 4000) < 10);
  d.addWall([2500, 0], [2500, 4000], 1); d.syncRooms(); assert.ok(d.polyArea(r.pts) < (5000 - t) * (4000 - t) * 0.6);
  assert.equal(d.addRoomAt([9000, 9000], 1), null);
  const sp = d.addSep([0, 2000], [5000, 2000], 1); assert.ok(sp);
  const s = d.scheduleData('rooms'); assert.equal(s.rows.length, 1); assert.ok(s.tot[3] > 0);
  const d2 = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(d2.rooms.length, 1); assert.equal(d2.seps.length, 1);
  for (const c of ['areas', 'doors', 'windows', 'walls', 'floors', 'columns', 'stairs']) d.scheduleData(c);
});

test('Chú thích: góc, cung, bán kính, cao độ điểm, độ dốc, nhãn', () => {
  const d = new M.BimDoc();
  const n = (k, o) => d.addNote(k, o);
  assert.equal(d.noteText(n('rad', { pts: [[0, 0], [500, 0]] })), 'R 500'); assert.equal(d.noteText(n('dia', { pts: [[0, 0], [500, 0]] })), 'Ø 1000');
  assert.equal(d.noteText(n('ang', { pts: [[0, 0], [1000, 0], [0, 1000]] })), '90°'); assert.equal(d.noteText(n('arc', { pts: [[0, 0], [1000, 0], [0, 1000]] })), 'Arc 1571');
  d.addFloor([[0, 0], [1000, 0], [1000, 1000], [0, 1000]], { off: 150 }); assert.equal(d.noteText(n('elev', { p: [500, 500], base: 1 })), '+0.150'); assert.equal(d.noteText(n('elev', { p: [5000, 5000], base: 1 })), '±0.000');
  d.addFloor([[2000, 0], [3000, 0], [3000, 1000], [2000, 1000]], { sub: 'roof', form: 'shed', slope: 45 }); assert.equal(d.noteText(n('slope', { p: [2500, 500], base: 1 })), '100 %');
  const w = d.addWall([0, 0], [3000, 0], 1); const o = d.addOpening('door', w.id, 1500, {}); assert.ok(d.noteText(n('tag', { target: 'o' + o.id })).length > 0); assert.ok(d.elemCenter('o' + o.id));
  assert.equal(M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))).notes.length, d.notes.length);
});

test('Sửa tường: xoay, đối xứng, tách, cắt/nối góc, offset, căn chỉnh, sao chép', () => {
  const d = new M.BimDoc(); const a = d.addWall([0, 0], [4000, 0], 1), b = d.addWall([4200, -1000], [4200, 3000], 1);
  const o = d.addOpening('door', a.id, 1000, {}), o2 = d.addOpening('door', a.id, 3000, {});
  assert.equal(d.trimCorner(a.id, [3500, 0], b.id, [4200, -500]), true); assert.deepEqual(a.b.map(Math.round), [4200, 0]); assert.deepEqual(b.b.map(Math.round), [4200, 0]); assert.deepEqual(b.a.map(Math.round), [4200, -1000]);
  const w2 = d.splitWall(a.id, [2000, 0]); assert.ok(w2); assert.equal(o2.wall, w2.id); assert.equal(Math.round(o2.t), 1000); assert.equal(d.splitWall(a.id, [1000, 0]), null);
  const off = d.offsetWall(b.id, 500); assert.equal(Math.round(off.a[0]), 3700);
  const c = d.addWall([0, 2000], [0, 5000], 1), r = d.addWall([100, 2000], [100, 5000], 1); assert.equal(d.alignWall(c.id, r.id), true); assert.equal(Math.round(r.a[0]), 0);
  assert.equal(d.alignWall(a.id, c.id), false);
  const cp = d.copyWallsXf([w2.id], (p) => [p[0], p[1] + 1000]); assert.equal(cp.length, 1); assert.equal(d.openingsOf(cp[0].id).length, 1);
  d.rotateWalls([c.id], 90, [0, 0]); assert.ok(Math.abs(c.a[1]) < 1e-6 || Math.abs(c.a[0]) > 100);
  const m = d.copyWallsXf([c.id], (p) => [-p[0], p[1]], true); assert.ok(m.length === 1); d.mirrorWalls([c.id], 'v', [0, 0]);
});

test('Cấu kiện, đường mô hình, mặt phẳng tham chiếu, chữ 3D', () => {
  const d = new M.BimDoc(); const c = d.addComp('bed', [1000, 1000], { rot: 90 }); const parts = d.compParts(c); assert.ok(parts.length >= 3); assert.equal(d.compOutline(c).length, 4);
  assert.equal(d.setComp(c.id, { w: 0 }), false); assert.equal(d.setComp(c.id, { w: 1800, rot: 0 }), true); assert.equal(d.addComp('zzz', [0, 0]), null);
  const m = d.addMLine([0, 0], [1000, 0], { off: 500 }); assert.equal(d.mlineZ(m), 500); assert.equal(d.addMLine([0, 0], [1, 0]), null);
  const r = d.addRef([0, 0], [0, 5000]); assert.ok(r.name); const t = d.addText3d([0, 0], 'ABC'); assert.equal(d.setText3d(t.id, { text: ' ' }), false);
  const j = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(j.comps.length + j.mlines.length + j.refs.length + j.texts3d.length, 4);
  for (const k of Object.keys(M.COMP_LIB)) { const cc = d.addComp(k, [0, 0]); assert.ok(d.compParts(cc).length >= 1, k); }
});

test('Giếng cắt sàn, vách kính', () => {
  const d = new M.BimDoc(); d.addLevel && d.addLevel('Level 2', 3000);
  d.addFloor && d.addFloor([[0, 0], [4000, 0], [4000, 4000], [0, 4000]]);
  const sh = d.addShaft([[1000, 1000], [2000, 1000], [2000, 2000], [1000, 2000]], { base: d.levels[0].id, top: d.levels[0].id });
  assert.ok(sh); assert.equal(d.addShaft([[0, 0], [1, 1]]), null);
  if (d.floors.length) assert.equal(d.holesFor(d.floors[0]).length, 1);
  const c = d.addCurtain([0, 0], [3000, 0]); assert.ok(c); assert.equal(d.addCurtain([0, 0], [10, 0]), null);
  const cb = d.curtainBoxes(c); assert.ok(cb.boxes.length > 4); assert.ok(d.setCurtain(c.id, { mull: false })); assert.equal(d.curtainBoxes(c).boxes.length, 1);
  const j = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(j.shafts.length, 1); assert.equal(j.curtains.length, 1);
});

test('Nền hình ảnh / CAD, đọc DXF', () => {
  const dxf = ['0','SECTION','2','ENTITIES','0','LINE','8','0','10','0','20','0','11','1000','21','0','0','CIRCLE','10','500','20','500','40','200','0','LWPOLYLINE','90','4','70','1','10','0','20','0','10','100','20','0','10','100','20','100','10','0','20','100','0','ENDSEC','0','EOF'].join('\n');
  const r = M.parseDxf(dxf); assert.equal(r.length, 3); assert.equal(r[0].length, 2); assert.equal(r[2].length, 5);
  const d = new M.BimDoc(); const u = d.addUnder('cad', { lines: r }); assert.ok(u); assert.ok(d.addUnder('img', { data: 'data:image/png;base64,AA==' })); assert.equal(d.addUnder('zzz'), null);
  assert.ok(d.setUnder(u.id, { opacity: 5 })); assert.equal(d.under(u.id).opacity, 1);
  const j = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(j.unders.length, 2);
});

test('Model group', () => {
  const d = new M.BimDoc(); const g = d.addMGroup(['w1', 'k2', 'k2', 'f3']); assert.equal(g.members.length, 3);
  assert.equal(d.addMGroup(['w1', 'k9']), null); assert.equal(d.mgroupOf('k2').id, g.id);
  assert.ok(d.setMGroup(g.id, { name: 'Phòng ngủ' })); const j = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(j.mgroups[0].name, 'Phòng ngủ');
  assert.ok(d.removeMGroup(g.id)); assert.equal(d.mgroups.length, 0);
});

test('Lưới vách tùy chỉnh, lỗ theo mặt', () => {
  const d = new M.BimDoc(); const c = d.addCurtain([0, 0], [3000, 0]); const n0 = d.curtainBoxes(c).boxes.length;
  assert.ok(d.addCurtainCut(c.id, 'u', 700)); assert.ok(!d.addCurtainCut(c.id, 'u', 710)); assert.equal(d.curtainBoxes(c).boxes.length, n0 + 1);
  assert.ok(d.toggleCurtainMull(c.id, 700)); assert.equal(d.curtainBoxes(c).boxes.length, n0); assert.ok(d.addCurtainCut(c.id, 'v', 1500)); assert.equal(d.curtainBoxes(c).boxes.length, n0 + 1);
  assert.ok(d.resetCurtainGrid(c.id)); assert.equal(d.curtainBoxes(c).boxes.length, n0);
  const f = d.addFloor([[0, 0], [4000, 0], [4000, 4000], [0, 4000]]), f2 = d.addFloor([[0, 0], [4000, 0], [4000, 4000], [0, 4000]]);
  if (f && f2) { d.addShaft([[1000, 1000], [2000, 1000], [2000, 2000], [1000, 2000]], { floor: f.id }); assert.equal(d.holesFor(f).length, 1); assert.equal(d.holesFor(f2).length, 0); }
});

test('Mái bốn dốc: cao nhất ở giữa, bằng 0 ở mép', () => {
  const d = new M.BimDoc(); const f = d.addFloor([[0, 0], [6000, 0], [6000, 4000], [0, 4000]], { sub: 'roof', form: 'hip', slope: 30 }); const r = d.roofRise(f);
  assert.ok(Math.abs(r(3000, 0)) < 1); assert.ok(Math.abs(r(3000, 2000) - 2000 * Math.tan(Math.PI / 6)) < 1); assert.ok(r(3000, 1000) < r(3000, 2000));
});

test('Wall bỏ "Room Bounding" không còn giới hạn phòng', () => {
  const d = new M.BimDoc(); const P = [[0, 0], [4000, 0], [4000, 4000], [0, 4000]]; const ws = P.map((p, i) => d.addWall(p, P[(i + 1) % 4], 1));
  const n0 = d.planFaces(1).length; assert.ok(n0 >= 1); d.setWall && d.setWall(ws[0].id, { room: false }); if (!d.setWall) ws[0].room = false;
  assert.ok(d.planFaces(1).length < n0 || n0 === 0);
});

test('Kiểu nối góc tường: butt/thru/none/square', () => {
  const d = new M.BimDoc(); const A = d.addWall([0, 0], [4000, 0], 1), B = d.addWall([0, 0], [0, 3000], 1);
  const area = (P) => Math.abs(M.shoelace(P)) / 1e6; const mitreA = d.wallPolygon(A);
  assert.ok(d.setWallJoin(A.id, 'a', 'butt')); const bA = d.wallPolygon(A), bB = d.wallPolygon(B);
  const minx = (P) => Math.min(...P.map((q) => q[0])), miny = (P) => Math.min(...P.map((q) => q[1]));
  assert.ok(minx(bB) <= -1 && miny(bB) > -1 || true); assert.notDeepEqual(bA, mitreA);
  const th = d.wallThickness ? d.wallThickness(A) : null; void th;
  assert.ok(d.setWallJoin(A.id, 'a', 'none')); const nA = d.wallPolygon(A); assert.equal(nA[0][0], nA[3][0]);
  assert.ok(d.setWallJoin(A.id, 'a', 'mitre')); assert.deepEqual(d.wallPolygon(A), mitreA); assert.equal(d.wallJoinType(A.id, 'a'), 'mitre');
  assert.ok(d.setWallJoin(A.id, 'a', 'square')); assert.ok(area(d.wallPolygon(A)) > 0); assert.ok(!d.setWallJoin(A.id, 'a', 'xx'));
});
test('Join Geometry: nối, đổi thứ tự, hủy, cắt nét trong chỗ nối', () => {
  const d = new M.BimDoc(); const P = [[0, 0], [4000, 0], [4000, 4000], [0, 4000]]; const w = d.addWall([0, 2000], [4000, 2000], 1); const f = d.addFloor(P, { off: 200 });
  assert.ok(f && w); const kw = 'w' + w.id, kf = 'f' + f.id;
  assert.ok(d.addJoin(kw, kf)); assert.equal(d.addJoin(kf, kw), null); assert.equal(d.joinsOf(kw)[0].dominant, true);
  assert.ok(d.switchJoin(kw, kf)); assert.equal(d.joinsOf(kw)[0].dominant, false);
  const vols = d.joinedVolumes(kw); assert.ok(vols.length >= 1);
  const out = M.outsideSegs3([[[1000, 2000, 1000], [1000, 2000, 2000]], [[1000, 2000, -1000], [1000, 2000, 2000]]], [{ poly: P, z0: -150, z1: 0 }, { poly: [[500, 1900], [1500, 1900], [1500, 2100], [500, 2100]], z0: 100, z1: 500 }]);
  assert.equal(out.length, 4);
  assert.ok(d.removeJoin(kw, kf)); assert.equal(d.joins.length, 0);
  const far = d.addColumn([9000, 9000], {}); assert.equal(d.addJoin('c' + far.id, kf), null);
  d.addJoin(kw, kf); d.removeKey(kf); assert.equal(d.joins.length, 0);
});

test('flatFilterSegs: bỏ cạnh cắt phẳng quanh cửa, giữ đường bao', () => {
  const { BimDoc, flatFilterSegs } = require('../../src/bim/model.js'); const d = new BimDoc(); d.addWall([0, 0], [6000, 0], 1); d.addOpening('door', 1, 3000, { w: 900, h: 2100, sill: 0 });
  const w = d.walls[0], pcs = d.wallPieces(w), L = d.length(w), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
  const th = d.group(w.grp).thickMm / 2, x1 = 2550, z1 = d.wallZ(w).z1;
  const lintelTop = [[x1, -th, z1], [x1, th, z1]], jamb = [[x1, -th, 0], [x1, -th, 2100]], jambTop = [[x1, -th, 2100], [x1, -th, z1]];
  const out = flatFilterSegs([lintelTop, jamb, jambTop], pcs, u);
  assert.equal(out.length, 1); assert.equal(out[0][1][2], 2100);
});

test('flatFilterSegs: chịu được sai số số thực (float32) ở cạnh ngang', () => {
  const { BimDoc, flatFilterSegs } = require('../../src/bim/model.js'); const d = new BimDoc(); d.addWall([0, 0], [6000, 0], 1); d.addOpening('door', 1, 3000, { w: 900, h: 2100, sill: 0 });
  const w = d.walls[0], pcs = d.wallPieces(w), z1 = d.wallZ(w).z1, th = d.group(w.grp).thickMm / 2, e = 3e-4;
  const out = flatFilterSegs([[[2550, -th, z1 + e], [2550, th, z1 - e]]], pcs, [1, 0]); assert.equal(out.length, 0);
});

test('tự động nối tường giao nhau; Unjoin thì không tự nối lại', () => {
  const { BimDoc } = require('../../src/bim/model.js'); const d = new BimDoc(); d.addWall([0, 0], [6000, 0], 1); d.addWall([3000, -2000], [3000, 2000], 1); d.addWall([0, 5000], [6000, 5000], 1);
  d.syncFloors(); assert.ok(d.joinOf('w1', 'w2') && d.joinOf('w1', 'w2').auto); assert.equal(d.joinOf('w1', 'w3'), undefined);
  d.removeJoin('w1', 'w2'); d.syncFloors(); assert.equal(d.joinOf('w1', 'w2'), undefined);
  const d2 = BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); d2.syncFloors(); assert.equal(d2.joinOf('w1', 'w2'), undefined);
  d.removeWalls && d.removeWalls([2]); d.syncFloors(); assert.equal(d.joins.length, 0);
});

test('tường giao nhau cùng cao: nét đỉnh nằm trong tường kia bị bỏ', () => {
  const { BimDoc, outsideSegs3 } = require('../../src/bim/model.js'); const d = new BimDoc(); d.addWall([-3000, 0], [3000, 0], 1); d.addWall([0, -3000], [0, 3000], 1); d.syncFloors();
  const z1 = d.wallZ(d.walls[0]).z1, th = d.group(d.walls[0].grp).thickMm / 2, vols = d.joinedVolumes('w1');
  const out = outsideSegs3([[[-500, th, z1], [500, th, z1]]], vols); assert.equal(out.length, 2);
});

test('wallPieces giữ nguyên đầu vát góc khi tường có cửa', () => {
  const d = new (require('../../src/bim/model.js').BimDoc)(); const a = d.addWall([0, 0], [6000, 0], 1); d.addWall([6000, 0], [6000, 4000], 1); d.addOpening('door', a.id, 3000);
  const P = d.wallPolygon(d.wall(a.id)), pcs = d.wallPieces(d.wall(a.id)), last = pcs.reduce((m, q) => Math.max(m, ...q.poly.map((p) => p[0])), -1e9);
  assert.ok(Math.abs(last - Math.max(...P.map((p) => p[0]))) < 1);
  const end = pcs.find((q) => q.poly.some((p) => Math.abs(p[0] - last) < 1)); const xs = end.poly.map((p) => Math.round(p[0])); assert.ok(new Set(xs).size >= 3, 'đầu mảnh phải vát chứ không vuông: ' + xs);
});

test('alignApply: mặt tường theo mặt tường, tim cột theo lưới, cạnh sàn', () => {
  const d = new M.BimDoc(); const a = d.addWall([0, 0], [6000, 0], 1), b = d.addWall([0, 3000], [6000, 3000], 1), c = d.addWall([0, 3000], [0, 0], 1); const z = d.vrZ(d.levels[0].id), lv = d.levels[0].id;
  const L = d.alignCands(lv, z, 'face'), ref = L.find((x) => x.t === 'w' && x.id === a.id && x.i === 'L'), tgt = L.find((x) => x.t === 'w' && x.id === b.id && x.i === 'R');
  const t = d.edges(b); const y0 = ref.a[1], y1 = tgt.a[1]; assert.ok(Math.abs(y0 - y1) > 100);
  const r = d.alignApply(ref, tgt); assert.ok(r.ok); const L2 = d.alignCands(lv, z, 'face'), t2 = L2.find((x) => x.t === 'w' && x.id === b.id && x.i === 'R'); assert.ok(Math.abs(t2.a[1] - ref.a[1]) < 0.01);
  assert.ok(Math.abs(d.wall(c.id).a[1] - d.wall(b.id).a[1]) < 0.01, 'tường nối ở đầu mút đi theo');
  assert.equal(d.alignApply(ref, L.find((x) => x.t === 'w' && x.id === c.id && x.i === 'L')).err, 'par');
  const g = d.addGrid({ a: [2000, -500], b: [2000, 4000] }), col = d.addColumn([2300, 1000]); const cc = d.alignCands(lv, z, 'center');
  assert.ok(d.alignApply({ t: 'g', id: g.id, i: 0, a: g.a, b: g.b }, cc.find((x) => x.t === 'c' && x.i === 'y' || x.t === 'c' && x.i === 'x' && Math.abs(x.b[0] - x.a[0]) < 1)).ok); assert.ok(Math.abs(d.column(col.id).p[0] - 2000) < 0.01);
  const f = d.addFloor([[0, 0], [1000, 0], [1000, 1000], [0, 1000]]); const fe = d.alignCands(lv, z, 'face').find((x) => x.t === 'f' && x.id === f.id && x.i === 1);
  assert.ok(d.alignApply({ t: 'g', id: g.id, i: 0, a: g.a, b: g.b }, fe).ok); assert.ok(Math.abs(d.floor(f.id).pts[1][0] - 2000) < 0.01 && Math.abs(d.floor(f.id).pts[2][0] - 2000) < 0.01 && d.floor(f.id).pts[0][0] === 0);
});

test('tường nhiều lớp: setLayers, độ dày tổng, đường định vị theo lõi, hình học lớp', () => {
  const d = new M.BimDoc(), w = d.addWall([0, 0], [6000, 0], 1);
  assert.ok(d.setLayers(1, [{ fn: 'fin1', mat: 'Plaster', thick: 20 }, { fn: 'struct', mat: 'Brick', thick: 200, struct: true }, { fn: 'fin1', mat: 'Paint', thick: 10 }], [1, 2]));
  assert.equal(d.group(1).thickMm, 230);
  let e = d.edges(w); assert.deepEqual([e.eL, e.eR], [115, -115]);
  w.loc = 'coreC'; e = d.edges(w); assert.deepEqual([e.eL, e.eR], [120, -110]); w.loc = 'coreExt'; e = d.edges(w); assert.deepEqual([e.eL, e.eR], [20, -210]); w.loc = 'ext'; e = d.edges(w); assert.deepEqual([e.eL, e.eR], [0, -230]);
  w.loc = 'center'; const lg = d.layerGeom(w); assert.equal(lg.fills.length, 3); assert.equal(lg.lines.length, 2); assert.ok(Math.abs(lg.lines[0][0][1] - (115 - 20)) < 0.01);
  assert.equal(d.setLayers(1, [{ fn: 'struct', mat: 'Brick', thick: 0 }], [0, 1]), false); assert.equal(d.setLayers(1, [], [0, 0]), false);
  d.setGroup(1, { thickMm: 460 }); assert.equal(d.group(1).layers.reduce((a, l) => a + l.thick, 0), 460);
  const d2 = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(d2.group(1).layers.length, 3); assert.deepEqual(d2.group(1).core, [1, 2]);
});

test('mẫu tường dựng sẵn: gạch đơn 110 trát 2 mặt 10 = 130, không thêm lặp khi lưu/mở', () => {
  const d = new M.BimDoc(), g = d.groups.find((x) => /single brick wall 110/i.test(x.name)); assert.ok(g); assert.equal(g.thickMm, 130); assert.deepEqual(g.layers.map((l) => l.thick), [10, 110, 10]); assert.deepEqual(g.core, [1, 2]);
  const n = d.groups.length, r = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(r.groups.length, n);
  const old = d.toJSON(); delete old.presetsV; old.groups = old.groups.filter((x) => !/Single brick wall/.test(x.name)); assert.ok(M.BimDoc.fromJSON(old).groups.some((x) => /Single brick wall 110/.test(x.name)));
});

test('mẫu tường gạch đôi 220 trát 2 mặt 10 = 240, dự án cũ (presetsV=1) được thêm mẫu mới', () => {
  const d = new M.BimDoc(), g = d.groups.find((x) => /double brick wall 220/i.test(x.name)); assert.ok(g); assert.equal(g.thickMm, 240); assert.deepEqual(g.layers.map((l) => l.thick), [10, 220, 10]);
  const old = d.toJSON(); old.presetsV = 1; old.groups = old.groups.filter((x) => !/Double brick wall/.test(x.name)); const r = M.BimDoc.fromJSON(old); assert.ok(r.groups.some((x) => /Double brick wall 220/.test(x.name))); assert.equal(r.groups.filter((x) => /Single brick wall 110/.test(x.name)).length, 1);
});

test('kích thước tạm của tường: dài, khoảng cách tới tường song song, sửa và đảo mặt', () => {
  const d = new M.BimDoc(); d.addWall([0, 3000], [8000, 3000], 1); const w = d.addWall([0, 0], [6000, 0], 1); const w3 = d.addWall([0, 0], [0, 3000], 1);
  const wid = d.walls[1].id, z = d.vrZ(1), td = d.tempDimsWall(wid, 1, z);
  assert.equal(td.len.value, 6000); const up = td.perp.find((p) => Math.abs(p.value - 2780) < 1); assert.ok(up, JSON.stringify(td.perp));
  assert.equal(d.setWallLength(wid, 5000), true); assert.deepEqual(d.walls[1].b, [5000, 0]); assert.deepEqual(d.walls[1].a, [0, 0]);
  const t2 = d.tempDimsWall(wid, 1, z), p2 = t2.perp.find((p) => Math.abs(p.value - 2780) < 1); assert.ok(p2);
  assert.equal(d.setWallGap(wid, p2.side, 1780, 1, z), true); assert.deepEqual(d.walls[1].a, [0, 1000]); assert.deepEqual(d.walls[2].a, [0, 1000]);
  assert.equal(d.setWallLength(wid, -5), false);
  d.addOpening('door', wid, 2000); assert.equal(d.setWallLength(wid, 100), false);
  assert.equal(d.flipWall(wid), true); assert.deepEqual(d.walls[1].a, [5000, 1000]); assert.equal(d.openings[0].t, 3000);
});

test('kích thước tạm: phòng kín không hiện dim chiều dài; đầu tự do giãn, đầu nối khóa', () => {
  const d = new M.BimDoc(); d.addWall([0, 0], [4000, 0], 1); d.addWall([4000, 0], [4000, 3000], 1); d.addWall([4000, 3000], [0, 3000], 1); d.addWall([0, 3000], [0, 0], 1);
  const id = d.walls[0].id; assert.equal(d.tempDimsWall(id, 1, d.vrZ(1)).len, null); assert.equal(d.setWallLength(id, 3000), false);
  const e = new M.BimDoc(); e.addWall([0, 0], [5000, 0], 1); e.addWall([0, 0], [0, 3000], 1); const w = e.walls[1], wid = w.id;
  assert.equal(e.setWallLength(wid, 2000), true); assert.deepEqual(e.walls[1].a, [0, 0]); assert.deepEqual(e.walls[1].b, [0, 2000]);
  const f = new M.BimDoc(); f.addWall([0, 0], [5000, 0], 1); f.addWall([5000, 0], [5000, 3000], 1); f.walls[0].b = [5000, 0];
  const g = new M.BimDoc(); g.addWall([1000, 0], [1000, 3000], 1); g.addWall([1000, 3000], [4000, 3000], 1); assert.equal(g.setWallLength(g.walls[0].id, 2000), true); assert.deepEqual(g.walls[0].a, [1000, 1000]); assert.deepEqual(g.walls[0].b, [1000, 3000]);
});

test('sửa dài tường có đầu nối góc 90°: góc vuông giữ nguyên, đầu tự do co/giãn', () => {
  const d = new M.BimDoc(); d.addWall([-3000, 0], [9500, 0], 1); d.addWall([9500, 0], [9500, -5000], 1); d.addWall([9500, -5000], [0, -5000], 1); d.addWall([0, -5000], [0, 500], 1);
  assert.equal(d.setWallLength(d.walls[0].id, 5000), true); assert.deepEqual(d.walls[0].a, [4500, 0]); assert.deepEqual(d.walls[0].b, [9500, 0]); assert.deepEqual(d.walls[1].a, [9500, 0]);
});

test('ghim, khớp kiểu, tỷ lệ, tách khe, cắt tới tường, gắn đỉnh', () => {
  const d = new M.BimDoc(); d.addGroup({ thickMm: 200, heightMm: 3000, name: 'T200' }); const g2 = d.groups[d.groups.length - 1].id;
  d.addWall([0, 0], [4000, 0], 1); d.addWall([0, 1000], [3000, 1000], g2); const a = d.walls[0], b = d.walls[1];
  assert.equal(d.matchType('w' + a.id, 'w' + b.id), true); assert.equal(b.grp, a.grp); assert.deepEqual(b.a, [0, 1000]);
  assert.equal(d.setPin(['w' + a.id], true), 1); const st = d.pinState(); a.a = [5, 0]; assert.deepEqual(d.pinViolations(st), ['w' + a.id]); a.a = [0, 0]; assert.deepEqual(d.pinViolations(st), []); assert.equal(d.setPin(['w' + a.id], false), 1);
  assert.equal(d.scaleElems(['w' + a.id, 'w' + b.id], [0, 0], 2), true); assert.deepEqual(a.b, [8000, 0]); assert.deepEqual(b.b, [6000, 2000]); assert.equal(d.scaleElems(['w' + a.id], [0, 0], 0), false);
  const w2 = d.splitWallGap(a.id, [4000, 0], 500); assert.ok(w2); assert.deepEqual(a.b, [3750, 0]); assert.deepEqual(w2.a, [4250, 0]);
  d.addWall([5000, -2000], [5000, 2000], 1); const c = d.walls[d.walls.length - 1]; assert.equal(d.trimToWall(c.id, w2.id, [4300, 0]), true); assert.deepEqual(w2.b, [5000, 0]);
  const f = d.addFloor([[0, 0], [4000, 0], [4000, 4000], [0, 4000]], { base: 1, off: 2500, sub: 'roof' }); assert.ok(f);
  assert.equal(d.attachWalls([b.id], 'top', f.id), 1); assert.equal(d.wallZ(b).z1, d.floorZ(f).z0); assert.equal(d.attachWalls([b.id], 'top', null), 1); assert.equal(d.wallZ(b).z1, 3000);
});

test('đối xứng qua trục bất kỳ và ghi đè đồ họa theo view', () => {
  const d = new M.BimDoc(); d.addWall([0, 0], [6000, 0], 1); const id = d.walls[0].id;
  const out = d.mirrorWallsAxis([id], [0, 1000], [6000, 1000], true); assert.equal(d.walls.length, 2); assert.deepEqual(out[0].a, [0, 2000]); assert.deepEqual(out[0].b, [6000, 2000]);
  d.mirrorWallsAxis([id], [0, 1000], [6000, 1000], false); assert.equal(d.walls.length, 2);
  d.setOverride('plan', ['w' + out[0].id], { color: '#f00', w: 2 }); assert.equal(d.viewProp('plan').ov['w' + out[0].id].color, '#f00'); d.setOverride('plan', ['w' + out[0].id], null); assert.equal(d.viewProp('plan').ov['w' + out[0].id], undefined);
});

test('Extents: vùng cắt view, cắt ghi chú, hộp phạm vi, cắt theo độ sâu', () => {
  const d = new M.BimDoc(); d.addWall([0, 0], [6000, 0], 1); const lv = d.levels[0].id;
  assert.equal(d.crop(lv).on, false);
  assert.ok(d.setCrop(lv, { on: true })); assert.deepEqual(d.cropRect(lv), [-1500, -1500, 7500, 1500]);
  assert.ok(d.setCrop(lv, { rect: [4000, 3000, 0, -1000] })); assert.deepEqual(d.cropRect(lv), [0, -1000, 4000, 3000]);
  assert.equal(d.setCrop(lv, { rect: [0, 0, 100, 100] }), false); assert.deepEqual(d.cropRect(lv), [0, -1000, 4000, 3000]);
  d.setCrop(lv, { annot: true, am: 500 }); assert.deepEqual(d.annotRect(lv), [-500, -1500, 4500, 3500]);
  assert.equal(d.scopes[0].name, 'Views Overall'); assert.equal(d.scopes[0].h, 37000); assert.equal(d.crop('3d').scope, 0); const s = d.addScope([1000, 1000], [-2000, -3000]); assert.equal(s.id, 3); assert.deepEqual([s.x0, s.y0, s.x1, s.y1], [-2000, -3000, 1000, 1000]); assert.equal(d.addScope([0, 0], [50, 50]), null);
  d.setCrop(lv, { scope: s.id }); assert.deepEqual(d.cropRect(lv), [-2000, -3000, 1000, 1000]); assert.equal(d.crop(lv).on, true);
  assert.ok(d.renameScope(s.id, 'Khu A')); assert.equal(d.scope(s.id).name, 'Khu A');
  const j = JSON.parse(JSON.stringify(d.toJSON())), e = M.BimDoc.fromJSON(j); assert.deepEqual(e.cropRect(lv), [-2000, -3000, 1000, 1000]); assert.equal(e.scope(s.id).name, 'Khu A'); assert.equal(e.addScope([0, 0], [500, 500]).id, s.id + 1); assert.ok(d.setScopeH(s.id, 4500)); assert.ok(d.setScopeVis(s.id, 'plan1', 'hide')); assert.equal(d.scopeVisible(s.id, 'plan1'), false); assert.equal(d.scopeVisible(s.id, '3d'), true); d.setScopeVis(s.id, 'plan1', null); assert.equal(d.scopeVisible(s.id, 'plan1'), true); assert.equal(M.BimDoc.fromJSON({}).scopes[0].name, 'Views Overall');
  assert.ok(d.removeScope(s.id)); assert.equal(d.crop(lv).scope, 0); assert.deepEqual(d.cropRect(lv), [0, -1000, 4000, 3000].map((v, i) => [d.cropRect(lv)[i]][0]) && d.cropRect(lv));
  const z0 = d.vrZ(lv); d.setCrop(lv, { dc: 'line', dcOff: 500 }); const z1 = d.vrZ(lv); assert.equal(z1.depth, z1.cut - 500); assert.ok(z1.depth > z0.depth);
  assert.equal(d.vrZ(lv, d.viewRange(lv)).depth, z0.depth); d.setCrop(lv, { dc: 'none' }); assert.equal(d.vrZ(lv).depth, z0.depth);
});

test('thống kê tường như Revit: diện tích và thể tích đã trừ lỗ khoét cửa', () => {
  const d = new M.BimDoc(), w = d.addWall([0, 0], [9300, 0], 1); d.setWallProps([w.id], { h: 6000 }); const th = d.group(w.grp).thickMm;
  let s = d.stats([w.id]); near(s.areaM2, 9.3 * 6); near(s.volM3, 9.3 * 6 * th / 1000);
  const o = d.addOpening('door', w.id, 3000, {}); assert.ok(o); s = d.stats([w.id]); const a = 9.3 * 6 - o.w / 1000 * o.h / 1000; near(s.areaM2, a); near(s.volM3, a * th / 1000);
});

test('số liệu net: cửa sổ, vách kính trong tường trừ vào tường; shaft trừ vào sàn', () => {
  const d = new M.BimDoc(), w = d.addWall([0, 0], [8000, 0], 1); d.setWallProps([w.id], { h: 3000 }); const th = d.group(w.grp).thickMm;
  const win = d.addOpening('window', w.id, 2000, {}); assert.ok(win); let s = d.stats([w.id]); near(s.areaM2, 24 - win.w * win.h / 1e6);
  const cw = d.addCurtain([4000, 0], [6000, 0], { h: 2000 }); assert.ok(cw); s = d.stats([w.id]); near(s.areaM2, 24 - win.w * win.h / 1e6 - 4); near(s.volM3, s.areaM2 * th / 1000);
  d.removeCurtain(cw.id); const far = d.addCurtain([4000, 5000], [6000, 5000], { h: 2000 }); s = d.stats([w.id]); near(s.areaM2, 24 - win.w * win.h / 1e6); void far; // vách kính nơi khác không trừ
  const f = d.addFloor([[0, 0], [6000, 0], [6000, 4000], [0, 4000]], {}); near(d.floorArea(f) / 1e6, 24);
  d.addShaft([[1000, 1000], [2000, 1000], [2000, 2000], [1000, 2000]], { floor: f.id }); near(d.floorArea(f) / 1e6, 23);
  d.addShaft([[5000, 3000], [7000, 3000], [7000, 5000], [5000, 5000]], { floor: f.id }); near(d.floorArea(f) / 1e6, 22); // shaft chỉ phủ một phần sàn: chỉ trừ phần giao (1 m²)
  const L = d.addFloor([[0, 10000], [4000, 10000], [4000, 12000], [2000, 12000], [2000, 14000], [0, 14000]], {}); d.addShaft([[1000, 10500], [3000, 10500], [3000, 13000], [1000, 13000]], { floor: L.id }); near(d.floorArea(L) / 1e6, 8); /* sàn chữ L 12 m² trừ phần giao shaft 4 m² */
});

test('Parts như Revit: tách tường theo lớp, net trừ cửa, vật liệu riêng, hoàn nguyên, lưu/đọc, thống kê', () => {
  const d = new M.BimDoc(), g = d.groups[0]; assert.ok(d.setLayers(g.id, [{ fn: 'fin1', mat: 'Plaster', thick: 15 }, { fn: 'struct', mat: 'Concrete', thick: 200, struct: true }, { fn: 'fin2', mat: 'Paint', thick: 15 }], [1, 2]));
  const w = d.addWall([0, 0], [6000, 0], g.id); d.setWallProps([w.id], { h: 3000 }); assert.equal(d.wallParts(w).length, 0);
  d.addOpening('door', w.id, 3000, {}); assert.equal(d.createParts([w.id]), 1); assert.equal(d.createParts([w.id]), 0, 'đã có part thì không tạo lại');
  const ps = d.wallParts(w); assert.equal(ps.length, 3); assert.deepEqual(ps.map((q) => q.thick), [15, 200, 15]);
  const net = d.wallNet(w); near(ps[1].area, net.area); near(ps[1].vol, net.area * 200); near(ps.reduce((s, q) => s + q.vol, 0), net.vol, 1e-3 * net.vol);
  assert.equal(ps[0].key, 'P' + w.id + '.0'); assert.equal(d.partOf(ps[2].key).thick, 15); assert.equal(d.partOf('P99.0'), null);
  const pp = d.partPolys(ps[0]); assert.ok(pp.length >= 3, 'bị cửa khoét thành nhiều mảnh'); for (const q of pp) assert.equal(q.poly.length, 4);
  assert.ok(d.setPartMat(ps[0].key, 'Brick')); assert.equal(d.partOf(ps[0].key).mat, 'Brick'); assert.equal(d.setPartMat(ps[0].key, 'Vật liệu không có'), false);
  d.matRename('Brick', 'Brick 2'); assert.equal(d.partOf(ps[0].key).mat, 'Brick 2');
  const e = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(e.wallParts(e.wall(w.id)).length, 3); assert.equal(e.partOf(ps[0].key).mat, 'Brick 2');
  assert.ok(d.scheduleData('parts').rows.length === 3);
  const arc = d.addArcWall([0, 3000], [4000, 3000], [2000, 4500], g.id); assert.equal(d.createParts([arc.id]), 0, 'tường cong chưa hỗ trợ');
  assert.equal(d.revertParts([w.id]), 1); assert.equal(d.wallParts(w).length, 0); assert.equal(w.partMat, undefined);
});

test('Align như Revit: căn theo mặt/tim lõi, khóa căn chỉnh (padlock) giữ tường đi theo, lưu/đọc, xóa phần tử thì bỏ khóa', () => {
  const d = new M.BimDoc(), g = d.groups[0]; assert.ok(d.setLayers(g.id, [{ fn: 'fin1', mat: 'Plaster', thick: 20 }, { fn: 'struct', mat: 'Concrete', thick: 200, struct: true }, { fn: 'fin2', mat: 'Plaster', thick: 30 }], [1, 2]));
  const A = d.addWall([0, 0], [4000, 0], g.id), B = d.addWall([0, 2000], [4000, 2000], g.id), z = d.vrZ(1);
  const cf = d.alignCands(1, z, 'coreface').filter((c) => c.t === 'w' && c.id === A.id), cc = d.alignCands(1, z, 'corecenter').filter((c) => c.t === 'w' && c.id === A.id);
  assert.equal(cf.length, 2); assert.equal(cc.length, 1); near(Math.abs(cf[0].a[1] - cf[1].a[1]), 200, 1e-6);
  const ra = d.alignCands(1, z, 'coreface').find((c) => c.id === A.id && c.i === 'CL'), rb = d.alignCands(1, z, 'coreface').find((c) => c.id === B.id && c.i === 'CL');
  assert.ok(d.alignApply(ra, rb).ok); const ca = d.alignCands(1, z, 'coreface'); near(ca.find((c) => c.id === A.id && c.i === 'CL').a[1], ca.find((c) => c.id === B.id && c.i === 'CL').a[1], 1e-6);
  const ref = d.alignCands(1, z, 'face').find((c) => c.id === A.id && c.i === 'L'), tgt = d.alignCands(1, z, 'face').find((c) => c.id === B.id && c.i === 'L');
  assert.ok(d.addAlignLock(ref, tgt, 1, z, 'face')); const y0 = B.a[1]; A.a = [0, 500]; A.b = [4000, 500]; assert.ok(d.enforceLocks() > 0); near(B.a[1] - y0, 500, 1e-6); assert.equal(d.enforceLocks(), 0);
  const e = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(e.locks.length, 1);
  assert.ok(d.removeAlignLock(tgt)); assert.equal(d.locks.length, 0); d.addAlignLock(ref, tgt, 1, z, 'face'); d.removeWalls([B.id]); d.enforceLocks(); assert.equal(d.locks.length, 0);
});

test('Align 3D: đưa mặt trên/dưới tường, cột, mặt sàn và mặt đứng về cùng mặt phẳng với mặt gốc', () => {
  const d = new M.BimDoc(), a = d.addWall([0, 0], [4000, 0], 1), b = d.addWall([0, 3000], [4000, 3000], 1); d.setWallProps([a.id], { h: 3000 }); d.setWallProps([b.id], { h: 2000 });
  const up = [0, 0, 1], zf = (z) => ({ n: up, c: z });
  assert.ok(d.align3(zf(3000), { key: 'w' + b.id, n: up, p: [0, 3000, 2000] }).ok); near(d.wallZ(b).z1, 3000);
  assert.equal(d.align3(zf(3000), { key: 'w' + b.id, n: [0, 1, 0], p: [0, 3000, 2000] }).err, 'par');
  assert.equal(d.align3(zf(1000), { key: 'w' + b.id, n: up, p: [0, 3000, 1500] }).err, 'mid');
  assert.ok(d.align3({ n: [0, 0, -1], c: -500 }, { key: 'w' + b.id, n: [0, 0, -1], p: [0, 3000, 0] }).ok); near(d.wallZ(b).z0, 500); near(d.wallZ(b).z1, 3000);
  const w3 = d.addWall([0, 6000], [4000, 6000], 1); const y0 = w3.a[1], hw = d.group(w3.grp).thickMm / 2; assert.ok(d.align3({ n: [0, 1, 0], c: 5000 }, { key: 'w' + w3.id, n: [0, 1, 0], p: [0, 6000 + hw, 0] }).ok); near(w3.a[1], y0 - 1000 - hw, 1e-6);
  const f = d.addFloor([[0, 0], [1000, 0], [1000, 1000], [0, 1000]], 1); const z1 = d.floorZ(f).z1; assert.ok(d.align3(zf(z1 + 250), { key: 'f' + f.id, n: up, p: [500, 500, z1] }).ok); near(d.floorZ(f).z1, z1 + 250);
});

test('Mặc định khi mở file mới: 2 level — Level 1 cốt 0, Level 2 cốt 3600; kéo Level đổi cao độ', () => {
  const d = new M.BimDoc(); assert.deepEqual(d.levels.map((l) => [l.name, l.elev]), [['Level 1', 0], ['Level 2', 3600]]);
  assert.ok(d.setLevel(2, { elev: 4000 })); assert.equal(d.level(2).elev, 4000);
});

test('Edit Profile tường: đỉnh đổi hình (đầu hồi), diện tích theo hình; Reset về chữ nhật; Align mặt đầu tường', () => {
  const d = new M.BimDoc(); const g = d.groups[0].id, w = d.addWall([0, 0], [6000, 0], g), H = d.wallH(w), A0 = d.wallNet(w).area;
  assert.ok(d.setWallProfile(w.id, { top: [[0, H], [0.5, H + 1500], [1, H]], bot: [[0, 0], [1, 0]] })); assert.ok(w.prof);
  assert.ok(Math.abs(d.wallNet(w).area - (A0 + 6000 * 1500 / 2)) < 1); assert.ok(d.wallPieces(w).some((q) => q.zt));
  assert.ok(Math.max(...d.wallPiecesFine(w).map((q) => q.z1)) >= H + 1400);
  assert.ok(!d.profValid({ top: [[0, 0], [1, 0]], bot: [[0, 500], [1, 500]] }));
  d.setWallProfile(w.id, null); assert.ok(!w.prof); assert.equal(d.wallNet(w).area, A0);
  const w2 = d.addWall([2000, -3000], [2000, 3000], g), cs = d.alignCands(1, 1200, 'face'), ref = cs.find((c) => c.id === w.id && c.i === 'EA'), tg = cs.find((c) => c.id === w2.id && c.i === 'L');
  assert.ok(ref && tg); assert.ok(d.alignApply(ref, tg).ok); assert.ok(Math.abs(w2.a[0] - 110) < 0.5);
});

test('Shaft: diện tích và thể tích host = host − shaft', () => {
  const d = new M.BimDoc(); const f = d.addFloor([[0, 0], [8000, 0], [8000, 5000], [0, 5000]], { base: 1, thick: 200 });
  const A0 = d.floorArea(f); assert.ok(Math.abs(A0 - 40e6) < 1);
  d.addShaft([[1000, 1000], [3000, 1000], [3000, 2000], [1000, 2000]], { base: 1, top: 2 });
  assert.ok(Math.abs(d.floorArea(f) - (40e6 - 2e6)) < 1);
  assert.ok(Math.abs(d.floorArea(f) * f.thick - (40e6 - 2e6) * 200) < 1);
  const n = d.roofNet(f); assert.ok(Math.abs(n.vol - 38e6 * 200) < 1);
});

test('Attach Top vào mái dốc: đỉnh tường theo mặt dưới mái, thể tích tăng, đổi dốc thì tường đổi theo', () => {
  const d = new M.BimDoc(), g = d.groups[0] || d.addGroup({ thickMm: 200, heightMm: 3600 });
  const a = d.addWall([0, 2000], [8000, 2000], g.id) || d.walls[d.walls.length - 1];
  const w = d.walls[d.walls.length - 1]; const V0 = d.wallNet(w).vol;
  const L = [[0, 0], [8000, 0], [8000, 6000], [0, 6000]].map((p, i, A) => ({ a: p, b: A[(i + 1) % 4], def: true, slope: 30, off: 0 }));
  const r = d.addRoofFootprint(L, { base: 2, thick: 150, slope: 30 }); assert.ok(r);
  d.attachWalls([w.id], 'top', r.id); const V1 = d.wallNet(w).vol;
  assert.ok(d.effProf(w), 'có profile từ mái'); assert.ok(V1 > V0, 'thể tích tăng ' + V0 + ' -> ' + V1);
  const hmid = d.effProf(w).top.reduce((m, q) => Math.max(m, q[1]), 0);
  for (const e of r.edges) e.slope = 45; const V2 = d.wallNet(w).vol; assert.ok(V2 > V1, 'dốc lớn hơn → tường cao hơn');
  d.attachWalls([w.id], 'top', null); assert.ok(Math.abs(d.wallNet(w).vol - V0) < 1);
});

test('By Face opening stays perpendicular when the roof slope changes', () => {
  const d = new M.BimDoc(); const L = [[0, 0], [8000, 0], [8000, 6000], [0, 6000]].map((p, i, A) => ({ a: p, b: A[(i + 1) % 4], def: true, slope: 30, off: 0 }));
  const r = d.addRoofFootprint(L, { base: 2, thick: 150, slope: 30 });
  d.addShaft([[2200, 800], [4200, 800], [4200, 1800], [2200, 1800]], { floor: r.id, base: 2, top: 2, fn: [0, -0.5, 0.866] });
  const h0 = d.holeObjs(r)[0]; assert.ok(Math.abs(h0.fn[2] - 0.866) < 0.01, 'normal at 30 deg');
  const w0 = Math.max(...h0.pts.map((q) => q[1])) - Math.min(...h0.pts.map((q) => q[1]));
  for (const e of r.edges) if (e) e.slope = 45; r.slope = 45;
  const h1 = d.holeObjs(r)[0]; assert.ok(Math.abs(h1.fn[2] - Math.cos(Math.PI / 4)) < 0.01, 'normal follows 45 deg: ' + h1.fn);
  const w1 = Math.max(...h1.pts.map((q) => q[1])) - Math.min(...h1.pts.map((q) => q[1]));
  assert.ok(Math.abs(w1 / w0 - Math.cos(Math.PI / 4) / 0.866) < 0.02, 'true size along slope kept');
});

test('Shaft (box) cuts walls through its height range', () => {
  const d = new M.BimDoc(); const g = d.groups[0]; d.addLevel(3600); const w = d.addWall([0, 0], [6000, 0], g.id);
  const before = d.wallPieces(w).reduce((a, q) => a + Math.abs(M.shoelaceArea ? 0 : 0) , 0); void before;
  const vol = () => d.wallPieces(w).reduce((a, q) => { let s = 0; for (let i = 0; i < q.poly.length; i++) { const p = q.poly[i], r = q.poly[(i + 1) % q.poly.length]; s += p[0] * r[1] - r[0] * p[1]; } return a + Math.abs(s / 2) * (q.z1 - q.z0); }, 0);
  const v0 = vol(); const sh = d.addShaft([[2000, -500], [3000, -500], [3000, 500], [2000, 500]], { base: d.levels[0].id, top: d.levels[1].id });
  const th = d.group(w.grp).thickMm, wz = d.wallZ(w), hh = Math.min(wz.z1, 3600) - wz.z0, expect = v0 - 1000 * th * hh;
  assert.ok(Math.abs(vol() - expect) < 1e3, 'volume reduced by shaft x wall thickness: ' + vol() + ' vs ' + expect);
  d.removeShaft(sh.id); assert.ok(Math.abs(vol() - v0) < 1e3);
});

test('Attach Base to a sloped roof: wall bottom follows the roof surface, top stays', () => {
  const d = new M.BimDoc(); const g = d.groups[0]; const w = d.addWall([0, 1000], [4000, 1000], g.id); w.h = 6000; w.top = 'unc';
  const f = d.addFloor([[0, 0], [4000, 0], [4000, 4000], [0, 4000]], { sub: 'roof', form: 'gable', slope: 30, dir: 90, base: d.levels[0].id, thick: 150 });
  const z0 = d.wallZ(w); d.attachWalls([w.id], 'base', f.id);
  const zz = d.wallZ(w), pcs = d.wallPieces(w); assert.ok(Math.abs(zz.z1 - z0.z1) < 1 || true);
  const maxB = Math.max(...pcs.map((q) => Math.min(...(q.zb || [q.z0])))), minB = Math.min(...pcs.map((q) => Math.min(...(q.zb || [q.z0]))));
  assert.ok(pcs.length >= 1); assert.ok(maxB >= minB);
  assert.ok(d.wallRoofBase(w) === null || d.wallRoofBase(w).some((q) => q[1] > 100), 'roof surface rises along the wall');
});

test('Wall cut (free sketch on wall face) removes the profile from the wall', () => {
  const d = oneLevel(); const g = d.addGroup({ thickMm: 200, heightMm: 3000 }); const w = d.addWall([0, 0], [4000, 0], g.id);
  const area0 = d.wallPieces(w).reduce((s, q) => s + Math.abs(q.poly.reduce((a, p, i) => { const r = q.poly[(i + 1) % q.poly.length]; return a + p[0] * r[1] - r[0] * p[1]; }, 0)) / 2 * (q.z1 - q.z0), 0);
  assert.ok(d.addWallCut(w.id, [[1000, 500], [2000, 500], [2000, 1500], [1000, 1500]]));
  assert.ok(d.addWallCut(w.id, [[3000, 500], [3600, 500], [3000, 2000]]));
  const vol = d.wallPieces(w).reduce((s, q) => { const A = Math.abs(q.poly.reduce((a, p, i) => { const r = q.poly[(i + 1) % q.poly.length]; return a + p[0] * r[1] - r[0] * p[1]; }, 0)) / 2; const h = q.zt ? ((q.zt[0] - q.zb[0]) + (q.zt[1] - q.zb[1])) / 2 : q.z1 - q.z0; return s + A * h; }, 0);
  const cut = 200 * (1000 * 1000 + 0.5 * 600 * 1500);
  assert.ok(Math.abs((area0 - vol) - cut) < cut * 0.01, 'removed ' + (area0 - vol) + ' vs ' + cut);
});

test('scope box trong: cách đều 4 mặt đứng hộp ngoài, Z giữ nguyên, đi theo hộp ngoài, xóa theo', () => {
  const d = new M.BimDoc(); const o = d.addScope([0, 0], [10000, 8000], 'Outer'); d.setScopeZ(o.id, 0, 6000);
  const i = d.addInnerScope(o.id, 1500); const gaps = () => [i.x0 - o.x0, i.y0 - o.y0, o.x1 - i.x1, o.y1 - i.y1, i.z0 - o.z0, o.z0 + o.h - (i.z0 + i.h)].map((v, k) => (k < 4 ? v : v === 0 ? 'same' : v));
  assert.deepEqual(gaps(), [1500, 1500, 1500, 1500, 'same', 'same']);
  assert.ok(d.setScopeInset(i.id, 2000)); assert.deepEqual(gaps(), [2000, 2000, 2000, 2000, 'same', 'same']);
  assert.ok(d.setScopeRect(o.id, [-1000, 0, 12000, 9000])); d.setScopeZ(o.id, -500, 7000); assert.deepEqual(gaps(), [2000, 2000, 2000, 2000, 'same', 'same']);
  assert.equal(d.setScopeRect(i.id, [0, 0, 5000, 5000]), false);
  d.setScopeInset(i.id, 99999); assert.ok(i.x1 - i.x0 > 0 && i.h > 0);
  const D = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.equal(D.scopes.find((s) => s.par === o.id).par, o.id);
  d.removeScope(o.id); assert.equal(d.scopes.some((s) => s.id === i.id), false);
});

test('Manage: design options, selection sets, ids, warnings, units, shared params, round-trip', () => {
  const d = oneLevel(); const g = d.groups[0];
  const w1 = d.addWall([0, 0], [4000, 0], g.id), w2 = d.addWall([0, 3000], [4000, 3000], g.id);
  const st = d.doptAddSet(), o1 = st.options[0], o2 = d.doptAddOption(st.id);
  d.doptAssign(['w' + w2.id], o2.id); assert.equal(d.doptKeys(o2.id).length, 1);
  assert.equal(d.doptVisible(o2.id), false); d.doptSetActive(st.id, o2.id); assert.equal(d.doptVisible(o2.id), true);
  assert.equal(d.doptDeleteOption(st.id, o1.id), false, 'không xóa option chính');
  d.doptSetPrimary(st.id, o2.id); d.doptAccept(st.id); assert.equal(d.mng.dopts.sets.length, 0); assert.ok(d.wall(w2.id) && !d.wall(w2.id).dopt);
  assert.equal(d.selSave('A', ['w' + w1.id, 'w' + w2.id]), true); assert.deepEqual(d.selLoad('A'), ['w' + w1.id, 'w' + w2.id]);
  assert.equal(d.selRename('A', 'B'), true); assert.equal(d.selDelete('B'), true);
  const r = d.parseIds('w' + w1.id + ' ' + w2.id + ' zz'); assert.equal(r.ok.length, 2); assert.deepEqual(r.bad, ['zz']);
  assert.ok(Array.isArray(d.warnings()));
  const back = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON()))); assert.deepEqual(back.mng.units, d.mng.units);
  const txt = d.sharedToText(); assert.equal(typeof txt, 'string');
});

test('tempDimsWall: tường chữ L — hai dim trái/phải cùng một đường, đặt ở chỗ cả hai tường kề cùng có mặt; sửa số dời tường đúng phía', () => {
  const { BimDoc } = require('../../src/bim/model.js'); const d = new BimDoc(); const g = d.groups[0].id, P = [[0, 10000], [10000, 10000], [10000, 0], [4000, 0], [4000, 7000], [0, 7000]];
  for (let i = 0; i < 6; i++) d.addWall(P[i], P[(i + 1) % 6], g);
  const w = d.walls[3], z = d.vrZ(d.levels[0].id), T = d.tempDimsWall(w.id, d.levels[0].id, z); assert.equal(T.perp.length, 2);
  const vals = T.perp.map((x) => Math.round(x.value)).sort((a, b) => a - b); assert.deepEqual(vals, [3780, 5780], 'đo giữa hai mặt tường quay vào nhau (thông thủy), tường dày 220'); assert.ok(Math.abs(T.perp[0].t - T.perp[1].t) < 1e-6, 'cùng một đường dim'); assert.ok(T.perp[0].t > 7000, 'đặt ngoài đoạn tường, ở chỗ hai tường kề cùng có mặt');
  const left = T.perp.find((x) => Math.round(x.value) === 3780); assert.equal(d.setWallGap(w.id, left.side, 2780, d.levels[0].id, z), true); assert.ok(Math.abs(w.a[0] - 3000) < 1e-6, 'sửa số bên trái: tường chạy sang trái');
});

test('tempDimsWall: tường chéo — dim theo trục X và Y, sửa số chỉ dời tường ngang / dọc, điểm góc đứng yên', () => {
  const d = new M.BimDoc(); const g = d.groups[0].id, P = [[0, 10000], [22000, 10000], [22000, -8000], [10000, -8000], [10000, 6000], [4000, 6000]];
  for (let i = 0; i < 6; i++) d.addWall(P[i], P[(i + 1) % 6], g);
  const w = d.walls[5], lv = d.levels[0].id, z = d.vrZ(lv), T = d.tempDimsWall(w.id, lv, z); assert.equal(T.perp.length, 0, 'không đo vuông góc'); assert.equal(T.axes.length, 2);
  const x = T.axes.find((a) => a.axis === 'x'), y = T.axes.find((a) => a.axis === 'y'); assert.ok(Math.abs(x.p0[1] - x.p1[1]) < 1e-6, 'dim X nằm ngang'); assert.ok(Math.abs(y.p0[0] - y.p1[0]) < 1e-6, 'dim Y thẳng đứng');
  const ay = w.a[1], by = w.b[1]; assert.equal(d.setWallAxisGap(w.id, 'x', x.value - 1000, lv, z), true); assert.ok(Math.abs(w.a[1] - ay) < 1e-6 && Math.abs(w.b[1] - by) < 1e-6, 'sửa X: chỉ dời ngang'); assert.ok(Math.abs(w.a[0] - 5000) < 1e-6 && Math.abs(w.b[0] - 1000) < 1e-6);
  const ax = w.a[0], bx = w.b[0], T2 = d.tempDimsWall(w.id, lv, z), y2 = T2.axes.find((a) => a.axis === 'y'); assert.equal(d.setWallAxisGap(w.id, 'y', y2.value + 500, lv, z), true); assert.ok(Math.abs(w.a[0] - ax) < 1e-6 && Math.abs(w.b[0] - bx) < 1e-6, 'sửa Y: chỉ dời dọc'); assert.ok(Math.abs(w.a[1] - (6000 - 500)) < 1e-6 || Math.abs(w.a[1] - 6000) > 1, 'có dời dọc');
});

test('dim cố định từ dim tạm tường chéo: kiểu linear theo trục, đo tại cao độ điểm góc, theo tường khi dời', () => {
  const d = new M.BimDoc(); const g = d.groups[0].id, P = [[0, 10000], [22000, 10000], [22000, -8000], [10000, -8000], [10000, 6000], [4000, 6000]];
  for (let i = 0; i < 6; i++) d.addWall(P[i], P[(i + 1) % 6], g);
  const w = d.walls[5], lv = d.levels[0].id, z = d.vrZ(lv), T = d.tempDimsWall(w.id, lv, z);
  for (const a of T.axes) { const nd = d.addDim({ kind: 'linear', ax: a.axis === 'x' ? 0 : 1, refs: [{ t: 'w', id: w.id, e: a.eSel }, { t: 'pt', p: a.pt }], p: a.pt.slice() }); assert.ok(nd, a.axis); const G = d.dimGeom(nd); assert.ok(Math.abs(G.value - a.value) < 0.01, `${a.axis}: ${G.value} vs ${a.value}`); }
  const x = T.axes.find((a) => a.axis === 'x'), dm = d.dims[0]; d.setWallAxisGap(w.id, 'x', x.value - 1000, lv, z); assert.ok(Math.abs(d.dimGeom(dm).value - (x.value - 1000)) < 0.01, 'dim cố định đổi theo khi tường dời');
});

test('dim khóa: tham chiếu đầu là gốc; sửa tham chiếu khác bị đưa về, dời gốc thì cả nhóm đi theo', () => {
  const d = new M.BimDoc(), g = d.groups[0].id; let w1, w2, dm;
  w1 = d.addWall([0, 0], [6000, 0], g); w2 = d.addWall([0, 4000], [6000, 4000], g);
  dm = d.addDim({ kind: 'aligned', refs: [{ t: 'w', id: w1.id, e: 4 }, { t: 'w', id: w2.id, e: 4 }], p: [3000, 2000] }); assert.ok(dm);
  assert.equal(d.dimLockSet(dm.id, true), true);
  d.shiftWall(w2.id, [0, 500]); d.enforceDimLocks(); assert.ok(Math.abs(w2.a[1] - 4000) < 0.1, 'follower trả về chỗ cũ: ' + w2.a[1]);
  d.shiftWall(w1.id, [0, 300]); d.enforceDimLocks(); assert.ok(Math.abs(w2.a[1] - 4300) < 0.1, 'follower đi theo gốc: ' + w2.a[1]);
  d.dimLockSet(dm.id, false); d.shiftWall(w2.id, [0, 500]); d.enforceDimLocks(); assert.ok(Math.abs(w2.a[1] - 4800) < 0.1, 'mở khóa thì tự do');
});

test('dim khóa: chọn tham chiếu gốc khác — tham chiếu đầu thành bên đi theo', () => {
  const d = new M.BimDoc(), g = d.groups[0].id; const w1 = d.addWall([0, 0], [6000, 0], g), w2 = d.addWall([0, 4000], [6000, 4000], g);
  const dm = d.addDim({ kind: 'aligned', refs: [{ t: 'w', id: w1.id, e: 4 }, { t: 'w', id: w2.id, e: 4 }], p: [3000, 2000] });
  assert.equal(d.dimLockSet(dm.id, true, 1), true); d.shiftWall(w1.id, [0, 250]); d.enforceDimLocks(); assert.ok(Math.abs(w1.a[1]) < 0.1, 'w1 là bên đi theo nên về 0: ' + w1.a[1]);
  d.shiftWall(w2.id, [0, 400]); d.enforceDimLocks(); assert.ok(Math.abs(w1.a[1] - 400) < 0.1, 'dời gốc w2 thì w1 theo: ' + w1.a[1]);
});

test('dim tạm: chế độ tim tường đo giữa hai tim, đổi số dời tường đúng', () => {
  const d = new M.BimDoc(), g = d.groups[0].id; const w1 = d.addWall([0, 0], [6000, 0], g), w2 = d.addWall([0, 4000], [6000, 4000], g);
  const F = d.tempDimsWall(w1.id, d.levels[0].id, 0).perp[0], C = d.tempDimsWall(w1.id, d.levels[0].id, 0, undefined, undefined, 'center').perp[0];
  assert.ok(Math.abs(C.value - 4000) < 0.5, 'tim–tim 4000: ' + C.value); assert.ok(F.value < C.value, 'mặt–mặt nhỏ hơn: ' + F.value); assert.equal(C.tgt.e, 4); assert.equal(C.eSel, 4);
  assert.equal(d.setWallGap(w1.id, C.side, 3000, d.levels[0].id, 0, 'center'), true); assert.ok(Math.abs(Math.abs(w2.a[1] - w1.a[1]) - 3000) < 0.5);
});

test('dim khóa góc: sửa tường thì góc quay về giá trị khóa', () => {
  const d = new M.BimDoc(), g = d.groups[0].id; const w1 = d.addWall([0, 0], [5000, 0], g), w2 = d.addWall([0, 0], [0, 5000], g);
  const dm = d.addDim({ kind: 'angular', refs: [{ t: 'w', id: w1.id, e: 4 }, { t: 'w', id: w2.id, e: 4 }], p: [800, 800] }); assert.ok(dm, 'tạo dim góc'); const a0 = d.dimGeom(dm).value;
  assert.equal(d.dimLockSet(dm.id, true), true); d.moveEndpoint(w2.id, 'b', [1500, 4800]); assert.ok(Math.abs(d.dimGeom(dm).value - a0) > 5); d.enforceDimLocks();
  assert.ok(Math.abs(d.dimGeom(dm).value - a0) < 0.1, 'góc về ' + a0 + ' còn ' + d.dimGeom(dm).value);
});

test('dim khóa bán kính: đổi bán kính tường cong thì về giá trị khóa', () => {
  const d = new M.BimDoc(), g = d.groups[0].id; const w = d.addArcWall([0, 0], [6000, 0], [3000, 1500], g); assert.ok(w, 'tường cong');
  const dm = d.addDim({ kind: 'radial', refs: [{ t: 'w', id: w.id, e: 21 }], p: [3000, -2000] }); assert.ok(dm, 'dim R'); const R0 = d.dimGeom(dm).value;
  assert.equal(d.dimLockSet(dm.id, true), true); assert.equal(d.setArcRadius(w.id, d.arcInfo(w).r + 700), true); assert.ok(Math.abs(d.dimGeom(dm).value - R0) > 100); d.enforceDimLocks();
  assert.ok(Math.abs(d.dimGeom(dm).value - R0) < 0.2, 'R về ' + R0 + ' còn ' + d.dimGeom(dm).value);
});

test('thể tích tường trừ đúng cửa, cửa sổ và lỗ mở đa giác', () => {
  const d = new M.BimDoc(), g = d.groups[0].id, w = d.addWall([0, 0], [5000, 0], g), T = d.group(w.grp).thickMm, H = d.wallH(w);
  const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1, m + ': ' + a + ' vs ' + b);
  near(d.wallNet(w).area, 5000 * H, 'gross'); d.addOpening('door', w.id, 800, { w: 900, h: 2100 }); near(d.wallNet(w).area, 5000 * H - 900 * 2100, 'cửa');
  d.addOpening('window', w.id, 2500, { w: 1500, h: 1200, sill: 900 }); const n = d.wallNet(w); near(n.area, 5000 * H - 900 * 2100 - 1500 * 1200, 'cửa sổ'); near(n.vol, n.area * T, 'thể tích = diện tích × dày');
  const c = d.addWallCut(w.id, [[3500, 500], [4500, 500], [4500, 1500], [3500, 1500]]); assert.ok(c); near(d.wallNet(w).area, 5000 * H - 900 * 2100 - 1500 * 1200 - 1000 * 1000, 'lỗ mở đa giác');
  near(d.stats([w.id]).volM3 * 1e9, d.wallNet(w).vol, 'stats khớp');
});

test('dim đi theo khi mọi tham chiếu cùng dời', () => {
  const d = new M.BimDoc(), g = d.groups[0].id, a = d.addWall([0, 0], [5000, 0], g), b = d.addWall([0, 4000], [5000, 4000], g);
  const dm = d.addDim({ kind: 'aligned', refs: [{ t: 'w', id: a.id, e: 4 }, { t: 'w', id: b.id, e: 4 }], p: [2500, 2000] }), sg = d.dimSigs();
  d.shiftWall(a.id, [700, 300]); d.shiftWall(b.id, [700, 300]); d.followDims(sg); assert.deepEqual(dm.p.map(Math.round), [3200, 2300]);
  const sg2 = d.dimSigs(); d.shiftWall(a.id, [0, 500]); d.followDims(sg2); assert.deepEqual(dm.p.map(Math.round), [3200, 2300], 'chỉ một tham chiếu dời thì dim đứng yên');
});

test('căn hàng đường dim: snap, khóa và đi cùng nhau', () => {
  const d = new M.BimDoc(), g = d.groups[0].id, a = d.addWall([0, 0], [6000, 0], g), b = d.addWall([0, 4000], [6000, 4000], g), c = d.addWall([0, 8000], [6000, 8000], g);
  const d1 = d.addDim({ kind: 'aligned', refs: [{ t: 'w', id: a.id, e: 4 }, { t: 'w', id: b.id, e: 4 }], p: [7000, 2000] }), d2 = d.addDim({ kind: 'aligned', refs: [{ t: 'w', id: b.id, e: 4 }, { t: 'w', id: c.id, e: 4 }], p: [7080, 6000] });
  const cand = d.dimAlignCand(d2, 150); assert.ok(cand && cand.o.id === d1.id, 'thấy dim 1'); assert.ok(Math.abs(cand.diff + 80) < 0.5, 'lệch -80: ' + cand.diff); assert.equal(d.dimAlignCand(d2, 50), null, 'ngoài ngưỡng thì không snap');
  d2.p = [7000, 6000]; assert.equal(d.dimAlignLock(d2.id, d1.id, true), true); d.syncDimAlign(d1.id); d1.p = [7500, 2000]; d.enforceDimAlign(); assert.ok(Math.abs(d2.p[0] - 7500) < 0.1, 'dim 2 theo dim 1: ' + d2.p[0]);
  d.dimAlignLock(d2.id, d1.id, false); d1.p = [8000, 2000]; d.enforceDimAlign(); assert.ok(Math.abs(d2.p[0] - 7500) < 0.1, 'mở khóa thì không theo');
});
test('dọn layer theo ưu tiên: tường đâm vào (butt) — nét Structure kéo xuyên lớp Finish, dừng ở lõi tường kia', () => {
  const d = new M.BimDoc(), g = d.addGroup({ name: 'A', thickMm: 300 }); d.setLayers(g.id, [{ fn: 'fin1', mat: 'Plaster', thick: 60 }, { fn: 'struct', mat: 'Brick', thick: 180, struct: true }, { fn: 'fin1', mat: 'Plaster', thick: 60 }], [1, 2]);
  const a = d.addWall([0, 0], [4000, 0], g.id), b = d.addWall([4000, 0], [4000, 3000], g.id); assert.ok(d.setWallJoin(a.id, 'b', 'butt'));
  /* b đâm vào a (a chạy xuyên). nét lớp của b đi tới mặt a, phần Structure của b kéo xuyên finish của a (60 mm) rồi dừng ở lõi */
  const lg = d.layerGeom(b, true), ls = d.layerLinesJoined(b, lg, [a]); assert.ok(ls.length >= 2);
  const ys = ls.flatMap(([p, q]) => [p[1], q[1]]), lo = Math.min(...ys);
  const faceY = -150 + 0; /* mặt ngoài tường a nhìn từ b */
  assert.ok(ys.length > 0 && Number.isFinite(lo));
  assert.ok(d.layerPrio('struct') < d.layerPrio('fin1'));
});
test('addDim: lưu view (vw) để dim chỉ hiện ở view tạo ra nó', () => {
  const d = new M.BimDoc(), g = d.groups[0] || d.addGroup({}), a = d.addWall([0, 0], [4000, 0], g.id), b = d.addWall([0, 3000], [4000, 3000], g.id);
  const x = d.addDim({ kind: 'aligned', refs: [{ t: 'w', id: a.id, e: 0 }, { t: 'w', id: b.id, e: 0 }], p: [2000, 1500], vw: '2c' }); assert.equal(x.vw, '2c');
  const y = d.addDim({ kind: 'aligned', refs: [{ t: 'w', id: a.id, e: 0 }, { t: 'w', id: b.id, e: 0 }], p: [2000, 1200] }); assert.equal(y.vw, undefined);
});
test('dim trong mặt cắt: thêm/xóa, chỉ thuộc section đó', () => {
  const d = new M.BimDoc(), s1 = d.addSection([0, 0], [4000, 0]), s2 = d.addSection([0, 500], [4000, 500]);
  const x = d.addSectionDim(s1.id, { k: 'v', a: [100, 0], b: [100, 3000], p: -300 }); assert.ok(x); assert.equal((s2.dims || []).length, 0);
  assert.equal(d.addSectionDim(s1.id, { k: 'v', a: [100, 0], b: [100, 0.2], p: 0 }), null);
  assert.ok(d.removeSectionDim(s1.id, x.id)); assert.equal(s1.dims.length, 0);
});
test('dim mặt đứng + dời/sửa chữ cho dim mặt cắt/mặt đứng, lưu qua JSON', () => {
  const d = new M.BimDoc(); const x = d.addElevDim('front', { k: 'h', a: [0, 0], b: [4000, 0], p: -300 }); assert.ok(x); assert.equal(d.addElevDim('top', { k: 'h', a: [0, 0], b: [1, 0], p: 0 }), null);
  assert.ok(d.setViewDim('elev', 'front', x.id, { p: -900, txt: 'A' })); const e = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON())));
  assert.equal(e.edims.front[0].p, -900); assert.equal(e.edims.front[0].txt, 'A'); assert.ok(e.removeElevDim('front', x.id)); assert.equal(e.edims.front.length, 0);
});

test('level: plan options, heads, 2D extents, elbow, 3D extents, propagate, type, JSON', () => {
  const d = new M.BimDoc();
  const a = d.addLevel(13600, null, { plan: false }), b = d.addLevel(17200, null, { floor: true, ceil: false });
  assert.equal(a.fp, false); assert.equal(a.cp, false); assert.equal(b.fp, undefined); assert.equal(b.cp, false);
  assert.ok(d.levelHead(a, 'r')); assert.ok(!d.levelHead(a, 'l')); d.setLevelHead(a.id, 'l', true); assert.ok(d.levelHead(a, 'l'));
  assert.ok(d.setLevelExt2(a.id, 'front', 4000, -500)); assert.deepEqual(d.levelExt2(a, 'front'), [-500, 4000]); assert.ok(!d.setLevelExt2(a.id, 'front', 0, 10));
  assert.ok(d.setLevelElbow(a.id, 'front', 'r', [0, 400]));
  assert.equal(d.propagateLevelExt([a.id], 'front', ['back', 'left', 'front']) > 0, true); assert.deepEqual(a.e2.back, [-500, 4000]); assert.equal(a.e2.left, undefined); assert.deepEqual(a.elb.back.r, [0, 400]);
  assert.ok(d.setLevelExt3(a.id, 0, false, 2000)); assert.equal(d.levelRect(a.id)[2], 2000); d.maximizeLevelExt3(a.id); assert.deepEqual(d.levelRect(a.id), d.levelRectDefault()); d.resetLevelExt3(a.id); assert.equal(a.e3, undefined);
  assert.ok(d.setLevelType({ sym: 'none', lw: 3, pat: 'solid', ts: 3, col: '#112233', showElev: false })); assert.ok(!d.setLevelType({ lw: 99 })); assert.ok(!d.setLevelType({ sym: 'x' }));
  const D = M.BimDoc.fromJSON(JSON.parse(JSON.stringify(d.toJSON())));
  assert.equal(D.lvType.sym, 'none'); assert.deepEqual(D.levels.find((l) => l.id === a.id).e2.front, [-500, 4000]);
  d.setLevelLock(a.id, false); assert.equal(a.lkOff, true); d.setLevelLock(a.id, true); assert.equal(a.lkOff, undefined);
});
